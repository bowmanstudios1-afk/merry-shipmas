// Server-only: swaps our ElevenLabs API key for a short-lived conversation token
// for one persona's private agent (brief 2.4, F11). The browser only ever sees the token.
// Endpoint: GET /v1/convai/conversation/token (same one @elevenlabs/client uses for WebRTC).
// F4b: every token request first reserves one call against Xavi's daily limits (lib/limits.ts).
import { checkCallLimits, type CallLimitDecision } from "@/lib/limits";
import { ELEVENLABS_AGENT_IDS } from "@/lib/personas/prompts";
import { isTester } from "./tester";

export async function POST(req: Request) {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) {
    return Response.json({ error: "Voice is not set up yet." }, { status: 500, headers: noStore });
  }

  // Body: { persona: "priya" | "dave" | "margaret" }. No body means Dave, as before F11.
  const persona = await readPersona(req);
  if (persona === null) {
    return Response.json({ error: "Unknown persona." }, { status: 400, headers: noStore });
  }

  // Reserve the call before spending anything at ElevenLabs. Always forward the visitor cookie.
  // Freddie and Xavi's hidden tester pass skips the daily limits (see ./tester.ts).
  const decision: CallLimitDecision = (await isTester(req))
    ? { allowed: true, reservedSeconds: 0, remainingDailySeconds: 0 }
    : await checkCallLimits(req);
  const headers = new Headers(noStore);
  if (decision.visitorCookie) headers.append("Set-Cookie", decision.visitorCookie);
  if (!decision.allowed) {
    // The voice wire only reports "error", so the phone screen reads the reason from this
    // short-lived, readable cookie (no secrets in it) to show the right friendly screen.
    headers.append("Set-Cookie", `${REFUSAL_COOKIE}=${decision.reason}; Path=/; Max-Age=120; SameSite=Lax`);
    headers.set("Retry-After", String(decision.retryAfterSeconds));
    return Response.json(
      { error: decision.message, reason: decision.reason },
      { status: decision.reason === "configuration" ? 503 : 429, headers },
    );
  }
  headers.append("Set-Cookie", `${REFUSAL_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`);

  const agentId =
    persona === "dave" ? (process.env.ELEVENLABS_AGENT_ID ?? ELEVENLABS_AGENT_IDS.dave) : ELEVENLABS_AGENT_IDS[persona];

  const res = await fetch(
    `https://api.elevenlabs.io/v1/convai/conversation/token?agent_id=${encodeURIComponent(agentId)}`,
    { headers: { "xi-api-key": apiKey }, cache: "no-store" },
  ).catch(() => null);
  if (!res?.ok) {
    // Log the status only; never echo ElevenLabs' response to the browser.
    console.error("ElevenLabs token request failed", persona, res?.status ?? "network");
    return Response.json({ error: "Could not start the call." }, { status: 502, headers });
  }

  const { token } = (await res.json()) as { token?: string };
  if (!token) {
    return Response.json({ error: "Could not start the call." }, { status: 502, headers });
  }
  return Response.json({ token }, { headers });
}

type Id = keyof typeof ELEVENLABS_AGENT_IDS;

/** "dave" when there is no body (the old wire); null when the persona is not one of ours. */
async function readPersona(req: Request): Promise<Id | null> {
  const text = await req.text().catch(() => "");
  if (!text) return "dave";
  try {
    const { persona } = JSON.parse(text) as { persona?: unknown };
    if (persona === undefined) return "dave";
    return typeof persona === "string" && Object.hasOwn(ELEVENLABS_AGENT_IDS, persona) ? (persona as Id) : null;
  } catch {
    return null;
  }
}

const noStore = { "Cache-Control": "no-store" };
/** Read by components/phone/PhoneScreen.tsx. Values: "visitor" | "site" | "configuration". */
const REFUSAL_COOKIE = "ccsp_refusal";
