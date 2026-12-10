import { NextResponse } from "next/server";

const REALTIME_MODEL = "gpt-realtime-2.1";

export async function POST() {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "OpenAI voice practice is not configured yet." },
      { status: 503 },
    );
  }

  let response: Response;
  try {
    response = await fetch("https://api.openai.com/v1/realtime/client_secrets", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        session: {
          type: "realtime",
          model: REALTIME_MODEL,
        },
      }),
      cache: "no-store",
    });
  } catch (error) {
    console.error("OpenAI client secret request could not connect", error);
    return NextResponse.json(
      { error: "We couldn't start the OpenAI call. Please try again." },
      { status: 502 },
    );
  }

  if (!response.ok) {
    console.error("OpenAI client secret request failed", response.status);
    return NextResponse.json(
      { error: "We couldn't start the OpenAI call. Please try again." },
      { status: 502 },
    );
  }

  const data: unknown = await response.json();
  const clientSecret =
    typeof data === "object" && data !== null && "value" in data
      ? (data as { value?: unknown }).value
      : undefined;

  if (typeof clientSecret !== "string" || !clientSecret.startsWith("ek_")) {
    console.error("OpenAI client secret response was missing its ephemeral value");
    return NextResponse.json(
      { error: "We couldn't start the OpenAI call. Please try again." },
      { status: 502 },
    );
  }

  return NextResponse.json(
    { clientSecret },
    { headers: { "Cache-Control": "no-store, max-age=0" } },
  );
}
