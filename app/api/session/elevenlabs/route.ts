// Server-only: swaps our ElevenLabs API key for a short-lived conversation token
// for one persona's private agent (brief 2.4, F11). The browser only ever sees the token.
// Endpoint: GET /v1/convai/conversation/token (same one @elevenlabs/client uses for WebRTC).
import { ELEVENLABS_AGENT_IDS } from "@/lib/personas/prompts";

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
  const agentId =
    persona === "dave" ? (process.env.ELEVENLABS_AGENT_ID ?? ELEVENLABS_AGENT_IDS.dave) : ELEVENLABS_AGENT_IDS[persona];

  const res = await fetch(
    `https://api.elevenlabs.io/v1/convai/conversation/token?agent_id=${encodeURIComponent(agentId)}`,
    { headers: { "xi-api-key": apiKey }, cache: "no-store" },
  ).catch(() => null);
  if (!res?.ok) {
    // Log the status only; never echo ElevenLabs' response to the browser.
    console.error("ElevenLabs token request failed", persona, res?.status ?? "network");
    return Response.json({ error: "Could not start the call." }, { status: 502, headers: noStore });
  }

  const { token } = (await res.json()) as { token?: string };
  if (!token) {
    return Response.json({ error: "Could not start the call." }, { status: 502, headers: noStore });
  }
  return Response.json({ token }, { headers: noStore });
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
