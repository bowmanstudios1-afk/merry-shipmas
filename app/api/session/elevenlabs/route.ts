// Server-only: swaps our ElevenLabs API key for a short-lived conversation token
// for the private Dave agent (brief 2.4). The browser only ever sees the token.
// Endpoint: GET /v1/convai/conversation/token (same one @elevenlabs/client uses for WebRTC).

export async function POST() {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  const agentId = process.env.ELEVENLABS_AGENT_ID;
  if (!apiKey || !agentId) {
    return Response.json({ error: "Voice is not set up yet." }, { status: 500, headers: noStore });
  }

  const res = await fetch(
    `https://api.elevenlabs.io/v1/convai/conversation/token?agent_id=${encodeURIComponent(agentId)}`,
    { headers: { "xi-api-key": apiKey }, cache: "no-store" },
  );
  if (!res.ok) {
    // Log the status only; never echo ElevenLabs' response to the browser.
    console.error("ElevenLabs token request failed", res.status);
    return Response.json({ error: "Could not start the call." }, { status: 502, headers: noStore });
  }

  const { token } = (await res.json()) as { token?: string };
  if (!token) {
    return Response.json({ error: "Could not start the call." }, { status: 502, headers: noStore });
  }
  return Response.json({ token }, { headers: noStore });
}

const noStore = { "Cache-Control": "no-store" };
