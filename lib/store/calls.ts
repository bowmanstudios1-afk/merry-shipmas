import type { ScoreInput, Scorecard } from "@/app/api/score/scoring";

const CALL_TTL_SECONDS = 30 * 24 * 60 * 60;
const KEY_PREFIX = "saved-call:";
const COMPLETED_COUNT_KEY = "calls:completed:total";

const SAVE_AND_COUNT_SCRIPT = `
local saved = redis.call("SET", KEYS[1], ARGV[1], "EX", ARGV[2], "NX")
if not saved then return {0, 0} end
local total = redis.call("INCR", KEYS[2])
return {1, total}
`.trim();

export type StoredCall = {
  id: string;
  createdAt: string;
  expiresAt: string;
  input: ScoreInput;
  scorecard: Scorecard;
};

type RedisResponse = { result?: unknown; error?: string };

function redisConfig() {
  const url = (process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL)?.replace(/\/$/, "");
  const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
  if (!url || !token) throw new Error("Call storage is not configured");
  return { url, token };
}

async function redis(command: Array<string | number>) {
  const { url, token } = redisConfig();
  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(command),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Call storage request failed (${response.status})`);
  const payload = (await response.json()) as RedisResponse;
  if (payload.error) throw new Error("Call storage command failed");
  return payload.result;
}

export async function saveCall(
  input: ScoreInput,
  scorecard: Scorecard,
  options: { ttlSeconds?: number; now?: Date } = {},
): Promise<StoredCall> {
  const ttlSeconds = Math.max(1, Math.floor(options.ttlSeconds ?? CALL_TTL_SECONDS));
  const now = options.now ?? new Date();
  const record: StoredCall = {
    id: crypto.randomUUID(),
    createdAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + ttlSeconds * 1000).toISOString(),
    input,
    scorecard,
  };
  const result = await redis([
    "EVAL",
    SAVE_AND_COUNT_SCRIPT,
    2,
    `${KEY_PREFIX}${record.id}`,
    COMPLETED_COUNT_KEY,
    JSON.stringify(record),
    ttlSeconds,
  ]);
  if (!Array.isArray(result) || result[0] !== 1) throw new Error("Call storage could not reserve an id");
  return record;
}

export async function loadCall(id: string): Promise<StoredCall | null> {
  const result = await redis(["GET", `${KEY_PREFIX}${id}`]);
  if (result === null) return null;
  if (typeof result !== "string") throw new Error("Call storage returned invalid data");
  const parsed = JSON.parse(result) as StoredCall;
  if (parsed.id !== id) throw new Error("Call storage returned the wrong record");
  return parsed;
}

export async function completedCallCount(): Promise<number> {
  const result = await redis(["GET", COMPLETED_COUNT_KEY]);
  if (result === null) return 0;
  const count = Number(result);
  if (!Number.isSafeInteger(count) || count < 0) throw new Error("Call counter returned invalid data");
  return count;
}

export const CALL_STORAGE_TTL_SECONDS = CALL_TTL_SECONDS;
