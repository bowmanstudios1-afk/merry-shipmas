// F10: what happens when a call ends. Build the ScoreInput from what the call screen collected,
// score it (POST /api/score), save it (POST /api/calls, X5) and hand back the share path.
// Each step is separate so a retry never re-scores a call that already has a scorecard.
import type { CallLine, EndReason, PersonaId, Whisper } from "@/lib/call-hooks";
import { LIMITS, validateInput, type ScoreInput, type Scorecard } from "@/app/api/score/scoring";

export type CallRecord = {
  persona: PersonaId;
  lines: CallLine[];
  whispers: Whisper[];
  talk: { caller: number; persona: number };
  endedBy: EndReason["reason"];
  coachOn: boolean;
  durationSeconds: number;
};

const sec = (n: number) => Math.min(LIMITS.maxSeconds, Math.max(0, Math.round(n * 10) / 10));

/** The ScoreInput for this call, or null if there is nothing to score (no words were said). */
export function buildInput(c: CallRecord): ScoreInput | null {
  const transcript = c.lines
    .filter((l) => l.text.trim() !== "")
    .slice(0, LIMITS.maxLines)
    .map((l) => ({ who: l.who, text: l.text.slice(0, LIMITS.maxLineChars), t: sec(l.t) }));
  const v = validateInput({
    persona: c.persona,
    transcript,
    whispers: c.whispers.slice(0, LIMITS.maxWhispers).map((w) => ({ type: w.type, t: sec(w.t) })),
    callerTalkSeconds: sec(c.talk.caller),
    personaTalkSeconds: sec(c.talk.persona),
    endedBy: c.endedBy,
    coachOn: c.coachOn,
    durationSeconds: sec(c.durationSeconds),
  });
  return v.ok ? v.input : null;
}

export class StepError extends Error {}

async function post<T>(url: string, body: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new StepError("Couldn't reach the server. Check your connection.");
  }
  const data = (await res.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!res.ok || !data) throw new StepError(data?.error ?? `The server said no (${res.status}).`);
  return data;
}

export async function scoreCall(input: ScoreInput): Promise<Scorecard> {
  const data = await post<{ scorecard?: Scorecard }>("/api/score", input);
  if (!data.scorecard) throw new StepError("Scoring came back empty.");
  return data.scorecard;
}

export async function saveCall(input: ScoreInput, scorecard: Scorecard): Promise<string> {
  const data = await post<{ sharePath?: string }>("/api/calls", { input, scorecard });
  if (!data.sharePath?.startsWith("/s/")) throw new StepError("Saving came back without a link.");
  return data.sharePath;
}
