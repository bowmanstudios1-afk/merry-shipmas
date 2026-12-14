import { NextResponse, type NextRequest } from "next/server";
import { nextProgress, progressKey } from "@/lib/store/practice";
import type { Scorecard } from "@/app/api/score/scoring";
import { LIMITS, validateInput } from "@/app/api/score/scoring";
import { saveCall } from "@/lib/store/calls";

const MAX_BODY_BYTES = 128_000;

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isScorecard(value: unknown): value is Scorecard {
  if (!isObject(value)) return false;
  return (
    typeof value.score === "number" &&
    value.score >= 0 &&
    value.score <= 100 &&
    typeof value.persona === "string" &&
    Array.isArray(value.checks) &&
    isObject(value.outcome) &&
    typeof value.survivalSeconds === "number" &&
    isObject(value.talkRatio)
  );
}

export async function POST(request: NextRequest) {
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY_BYTES) return Response.json({ error: "Body too large." }, { status: 400 });

  const raw = await request.text();
  if (!raw || raw.length > MAX_BODY_BYTES) {
    return Response.json({ error: raw ? "Body too large." : "Empty body." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return Response.json({ error: "Body must be JSON." }, { status: 400 });
  }
  if (!isObject(body)) return Response.json({ error: "Body must be an object." }, { status: 400 });

  const input = validateInput(body.input);
  if (!input.ok) return Response.json({ error: input.error }, { status: 400 });
  if (!isScorecard(body.scorecard) || body.scorecard.persona !== input.input.persona) {
    return Response.json({ error: "A matching scorecard is required." }, { status: 400 });
  }

  try {
    const record = await saveCall(input.input, body.scorecard);
    const response = NextResponse.json(
      { id: record.id, sharePath: `/s/${record.id}`, expiresAt: record.expiresAt },
      { status: 201, headers: { "Cache-Control": "no-store" } },
    );
    const key = progressKey(input.input.persona);
    response.cookies.set(key, nextProgress(request.cookies.get(key)?.value, Math.round(record.scorecard.score)), {
      path: "/", sameSite: "lax", maxAge: 30 * 86400, secure: request.nextUrl.protocol === "https:",
    });
    return response;
  } catch (error) {
    console.error("Saving call failed", error instanceof Error ? error.message : "Unknown error");
    return Response.json({ error: "Could not save this call right now." }, { status: 503 });
  }
}

export { LIMITS };
