export { CALL_CAP_SECONDS } from "./voice/callConfig.js";
import { CALL_CAP_SECONDS } from "./voice/callConfig.js";
export const CALLS_PER_VISITOR_PER_DAY = 3;

const VISITOR_COOKIE = "ccsp_visitor";
const DEFAULT_DAILY_MINUTES = 10;

type DenialReason = "visitor" | "site" | "configuration";

export type CallLimitDecision =
  | {
      allowed: true;
      visitorCookie?: string;
      reservedSeconds: number;
      remainingDailySeconds: number;
    }
  | {
      allowed: false;
      reason: DenialReason;
      message: string;
      retryAfterSeconds: number;
      visitorCookie?: string;
    };

type RedisResponse = { result?: unknown; error?: string };

const LIMIT_SCRIPT = `
local cookie_count = tonumber(redis.call("GET", KEYS[1]) or "0")
local ip_count = tonumber(redis.call("GET", KEYS[2]) or "0")
local used_seconds = tonumber(redis.call("GET", KEYS[3]) or "0")
local visitor_limit = tonumber(ARGV[1])
local daily_limit = tonumber(ARGV[2])
local reserve_seconds = tonumber(ARGV[3])
local ttl = tonumber(ARGV[4])

if math.max(cookie_count, ip_count) >= visitor_limit then
  return {0, "visitor", cookie_count, ip_count, used_seconds}
end

if used_seconds + reserve_seconds > daily_limit then
  return {0, "site", cookie_count, ip_count, used_seconds}
end

local next_cookie = redis.call("INCR", KEYS[1])
local next_ip = redis.call("INCR", KEYS[2])
local next_used = redis.call("INCRBY", KEYS[3], reserve_seconds)
redis.call("EXPIRE", KEYS[1], ttl)
redis.call("EXPIRE", KEYS[2], ttl)
redis.call("EXPIRE", KEYS[3], ttl)
return {1, "ok", next_cookie, next_ip, next_used}
`.trim();

function readCookie(request: Request, name: string) {
  const header = request.headers.get("cookie") ?? "";
  for (const part of header.split(";")) {
    const [key, ...value] = part.trim().split("=");
    if (key === name) return decodeURIComponent(value.join("="));
  }
  return undefined;
}

function visitorCookie(value: string) {
  return `${VISITOR_COOKIE}=${encodeURIComponent(value)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=31536000`;
}

function clientIp(request: Request) {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "unknown"
  );
}

async function sha256(value: string) {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function utcDay(now: Date) {
  return now.toISOString().slice(0, 10);
}

function secondsUntilTomorrow(now: Date) {
  const tomorrow = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
  return Math.max(60, Math.ceil((tomorrow - now.getTime()) / 1000));
}

function dailyLimitSeconds() {
  const raw = Number(process.env.CALL_MINUTES_PER_DAY ?? DEFAULT_DAILY_MINUTES);
  const minutes = Number.isFinite(raw) && raw > 0 ? raw : DEFAULT_DAILY_MINUTES;
  return Math.floor(minutes * 60);
}

function denyConfiguration(cookie?: string): CallLimitDecision {
  return {
    allowed: false,
    reason: "configuration",
    message: "Calls are temporarily unavailable while we protect the practice-minute budget.",
    retryAfterSeconds: 60,
    visitorCookie: cookie,
  };
}

/**
 * Atomically reserves one maximum-length call against both visitor and site-wide daily budgets.
 * The ElevenLabs session route must forward visitorCookie as a Set-Cookie response header.
 */
export async function checkCallLimits(
  request: Request,
  options: { now?: Date } = {},
): Promise<CallLimitDecision> {
  const url = (process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL)?.replace(/\/$/, "");
  const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
  const salt = process.env.LIMIT_HASH_SECRET;
  const existingVisitor = readCookie(request, VISITOR_COOKIE);
  const visitorId = existingVisitor ?? crypto.randomUUID();
  const cookie = existingVisitor ? undefined : visitorCookie(visitorId);

  if (!url || !token || !salt) return denyConfiguration(cookie);

  const now = options.now ?? new Date();
  const day = utcDay(now);
  const ttl = secondsUntilTomorrow(now) + 3600;
  const [visitorHash, ipHash] = await Promise.all([
    sha256(`${salt}:visitor:${visitorId}`),
    sha256(`${salt}:ip:${clientIp(request)}`),
  ]);
  const keys = [
    `call-limit:${day}:visitor:${visitorHash}`,
    `call-limit:${day}:ip:${ipHash}`,
    `call-limit:${day}:reserved-seconds`,
  ];

  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        "EVAL",
        LIMIT_SCRIPT,
        keys.length.toString(),
        ...keys,
        CALLS_PER_VISITOR_PER_DAY.toString(),
        dailyLimitSeconds().toString(),
        CALL_CAP_SECONDS.toString(),
        ttl.toString(),
      ]),
      cache: "no-store",
    });
  } catch (error) {
    console.error("Call limit store could not be reached", error);
    return denyConfiguration(cookie);
  }

  if (!response.ok) {
    console.error("Call limit store rejected the request", response.status);
    return denyConfiguration(cookie);
  }

  const payload = (await response.json()) as RedisResponse;
  if (!Array.isArray(payload.result) || payload.result.length < 5) {
    console.error("Call limit store returned an invalid result", payload.error ?? payload.result);
    return denyConfiguration(cookie);
  }

  const [allowed, reason, , , usedSeconds] = payload.result;
  if (allowed === 1) {
    const used = Number(usedSeconds);
    return {
      allowed: true,
      visitorCookie: cookie,
      reservedSeconds: CALL_CAP_SECONDS,
      remainingDailySeconds: Math.max(0, dailyLimitSeconds() - used),
    };
  }

  const retryAfterSeconds = secondsUntilTomorrow(now);
  if (reason === "visitor") {
    return {
      allowed: false,
      reason: "visitor",
      message: "You've used today's three practice calls. Come back tomorrow for another round.",
      retryAfterSeconds,
      visitorCookie: cookie,
    };
  }
  return {
    allowed: false,
    reason: "site",
    message: "Today's practice-minute budget has been used. Calls reopen tomorrow.",
    retryAfterSeconds,
    visitorCookie: cookie,
  };
}
