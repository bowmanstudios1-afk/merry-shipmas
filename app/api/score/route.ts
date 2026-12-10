// F7: POST /api/score. Turns a finished call into the brief 4.2 scorecard.
// The model (judge.ts) only judges; maths, quote checks and coach lines are in scoring.ts.
// Never logs the transcript.
import { judgeCall, type JudgeMeta } from "./judge";
import { LIMITS, runScoring, validateInput } from "./scoring";

export const maxDuration = 60;

// Best-effort burst limit per server instance (the real per-visitor limits are lib/limits.ts, X3).
const WINDOW_MS = 10 * 60_000;
const MAX_PER_WINDOW = 20;
const hits = new Map<string, number[]>();
function tooMany(key: string): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5_000) hits.clear();
  return recent.length > MAX_PER_WINDOW;
}

const bad = (status: number, error: string) => Response.json({ error }, { status });

export async function POST(req: Request) {
  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > LIMITS.maxBodyBytes) return bad(400, "Body too large.");
  const raw = await req.text();
  if (raw.length === 0) return bad(400, "Empty body.");
  if (raw.length > LIMITS.maxBodyBytes) return bad(400, "Body too large.");
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return bad(400, "Body must be JSON.");
  }
  const v = validateInput(body);
  if (!v.ok) return bad(400, v.error);

  const ip = (req.headers.get("x-forwarded-for") ?? "local").split(",")[0].trim();
  if (tooMany(ip)) return bad(429, "Too many scorecards. Try again in a few minutes.");

  try {
    const run = await runScoring<JudgeMeta>(v.input, judgeCall);
    const costUsd = run.meta.reduce((a, m) => a + m.costUsd, 0);
    const ms = run.meta.reduce((a, m) => a + m.ms, 0);
    // Numbers only: no transcript, no quotes, no IP.
    console.log(
      `score ok persona=${v.input.persona} score=${run.scorecard.score} attempts=${run.attempts} fallbacks=${run.quoteFallbacks.length} model=${run.meta[0]?.model ?? "none"} cost_usd=${costUsd.toFixed(6)} ms=${ms}`,
    );
    return Response.json({
      scorecard: run.scorecard,
      meta: {
        model: run.meta[0]?.model ?? null,
        attempts: run.attempts,
        quoteFallbacks: run.quoteFallbacks,
        costUsd: Number(costUsd.toFixed(6)),
        ms,
      },
    });
  } catch (err) {
    const e = err as { name?: string; statusCode?: number; message?: string };
    // Log only the error class and status; Gateway messages can name the fix (credits, payment method).
    console.error(`score failed name=${e?.name ?? "Error"} status=${e?.statusCode ?? "?"} msg=${String(e?.message ?? "").slice(0, 200)}`);
    return bad(502, "Scoring is unavailable right now. Please try again.");
  }
}
