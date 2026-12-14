// F7 scoring logic (brief 4.1 and 4.2). Pure functions, no model call, no network.
// The model only judges (judge.ts). Everything countable is computed here:
// score, survival time, talk ratio and the coach lines.
// Only type imports here, so `node --test` can run this file directly.
import type { CallLine, EndReason, PersonaId, Whisper } from "../../../lib/call-hooks";

// ---------- Input (brief 4.1) ----------

export type ScoreInput = {
  persona: PersonaId;
  transcript: CallLine[];
  whispers: Whisper[];
  callerTalkSeconds: number;
  personaTalkSeconds: number;
  endedBy: EndReason["reason"];
  coachOn: boolean;
  /** Call length in seconds (the phone screen's timer). Optional: falls back to the last line. */
  durationSeconds?: number;
};

export const LIMITS = {
  maxBodyBytes: 64_000,
  maxLines: 300,
  maxLineChars: 1_500,
  maxTotalChars: 30_000,
  maxWhispers: 60,
  /** Calls are capped at 3:00 (F4b); 360 leaves room for older 5:00 calls. */
  maxSeconds: 360,
};

const PERSONA_IDS: PersonaId[] = ["priya", "dave", "margaret"];
const END_REASONS: EndReason["reason"][] = ["persona", "caller", "timeout"];
const WHISPER_TYPES: Whisper["type"][] = ["monologue", "silence", "price"];

export type Validation = { ok: true; input: ScoreInput } | { ok: false; error: string };

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const isSec = (v: unknown): v is number =>
  typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= LIMITS.maxSeconds;

/** Checks shape and size. Never echoes transcript text back in the error. */
export function validateInput(body: unknown): Validation {
  if (!isObj(body)) return { ok: false, error: "Body must be a JSON object." };
  const { persona, transcript, whispers, callerTalkSeconds, personaTalkSeconds, endedBy, coachOn, durationSeconds } =
    body;
  if (typeof persona !== "string" || !PERSONA_IDS.includes(persona as PersonaId))
    return { ok: false, error: "persona must be priya, dave or margaret." };
  if (!Array.isArray(transcript) || transcript.length === 0)
    return { ok: false, error: "transcript must be a non-empty array." };
  if (transcript.length > LIMITS.maxLines)
    return { ok: false, error: `transcript is too long (max ${LIMITS.maxLines} lines).` };
  let total = 0;
  const lines: CallLine[] = [];
  for (const l of transcript) {
    if (!isObj(l) || (l.who !== "caller" && l.who !== "persona") || typeof l.text !== "string" || !isSec(l.t))
      return { ok: false, error: "Each transcript line needs who (caller|persona), text and t (seconds)." };
    if (l.text.length > LIMITS.maxLineChars) return { ok: false, error: "A transcript line is too long." };
    total += l.text.length;
    lines.push({ who: l.who, text: l.text, t: l.t });
  }
  if (total > LIMITS.maxTotalChars) return { ok: false, error: "transcript is too long." };
  if (lines.every((l) => l.text.trim() === "")) return { ok: false, error: "transcript has no words." };
  const ws = whispers ?? [];
  if (!Array.isArray(ws) || ws.length > LIMITS.maxWhispers) return { ok: false, error: "whispers must be an array." };
  const wl: Whisper[] = [];
  for (const w of ws) {
    if (!isObj(w) || !WHISPER_TYPES.includes(w.type as Whisper["type"]) || !isSec(w.t))
      return { ok: false, error: "Each whisper needs type (monologue|silence|price) and t." };
    wl.push({ type: w.type as Whisper["type"], t: w.t });
  }
  if (!isSec(callerTalkSeconds) || !isSec(personaTalkSeconds))
    return { ok: false, error: "callerTalkSeconds and personaTalkSeconds must be seconds." };
  if (typeof endedBy !== "string" || !END_REASONS.includes(endedBy as EndReason["reason"]))
    return { ok: false, error: "endedBy must be persona, caller or timeout." };
  if (typeof coachOn !== "boolean") return { ok: false, error: "coachOn must be true or false." };
  if (durationSeconds !== undefined && !isSec(durationSeconds))
    return { ok: false, error: "durationSeconds must be seconds." };
  return {
    ok: true,
    input: {
      persona: persona as PersonaId,
      transcript: [...lines].sort((a, b) => a.t - b.t),
      whispers: [...wl].sort((a, b) => a.t - b.t),
      callerTalkSeconds,
      personaTalkSeconds,
      endedBy: endedBy as EndReason["reason"],
      coachOn,
      durationSeconds: durationSeconds as number | undefined,
    },
  };
}

// ---------- What the model returns (judgement only) ----------

export const CHECK_IDS = ["hook", "relevance", "objection", "question", "ask"] as const;
export type CheckId = (typeof CHECK_IDS)[number];

export const CHECK_LABELS: Record<CheckId, string> = {
  hook: "Hook or permission in the first 15\u00a0s",
  relevance: "A reason relevant to their business",
  objection: "Handled the first objection without caving",
  question: "Asked at least one real question",
  ask: "Made a clear ask for a next step",
};

/** F21: each check is judged on a 0-4 level, not pass/fail. */
export const LEVEL_WORDS = ["Missing", "Weak", "OK", "Good", "Strong"] as const;
export type Level = 0 | 1 | 2 | 3 | 4;
/** F21: `pass` is kept for older code: a level of 3 or 4 counts as a pass. */
export const PASS_LEVEL = 3;

/** F21: the model gives a level; code derives pass. */
export type JudgedCheck = { level: Level; quote: string; rewrite: string };
/** F19: one caller line that hurt the call. The model picks it; code checks it is real. */
export type JudgedLine = { quote: string; why: string; rewrite: string };
/** F21: the caller's single best line. Dropped by code if the quote is not real. */
export type JudgedBest = { quote: string; why: string };
export type Judgement = {
  checks: Record<CheckId, JudgedCheck>;
  outcome: { kept: boolean; t: number; quote: string; rewrite: string };
  /** F19. Optional: older stubs and the silent call have none. */
  lines?: JudgedLine[];
  /** F21. Optional: the silent call has none. */
  best?: JudgedBest;
};

/** F19: at most this many "line by line" rows on the scorecard. */
export const MAX_LINES = 4;

/** JSON Schema for the model's structured output (strict: every field required). */
export const JUDGEMENT_SCHEMA = (() => {
  const check = {
    type: "object",
    additionalProperties: false,
    required: ["quote", "level", "rewrite"],
    properties: {
      quote: { type: "string", description: "The caller's exact words, copied character for character from one CALLER line." },
      level: {
        type: "integer",
        minimum: 0,
        maximum: 4,
        description: "0 Missing, 1 Weak, 2 OK, 3 Good, 4 Strong, using this check's anchors in the instructions.",
      },
      rewrite: { type: "string", description: "A better line the caller could have said instead. One or two sentences." },
    },
  };
  return {
    type: "object",
    additionalProperties: false,
    required: ["checks", "outcome", "best"],
    properties: {
      checks: {
        type: "object",
        additionalProperties: false,
        required: [...CHECK_IDS],
        properties: Object.fromEntries(CHECK_IDS.map((id) => [id, check])),
      },
      outcome: {
        type: "object",
        additionalProperties: false,
        required: ["kept", "t", "quote", "rewrite"],
        properties: {
          kept: { type: "boolean", description: "true only if the business owner agreed to a next step." },
          t: { type: "number", description: "Seconds: the time of the CALLER line where they lost the owner. 0 if kept." },
          quote: { type: "string", description: "Exact words of that CALLER line (or the line that won the next step, if kept)." },
          rewrite: { type: "string", description: "What the caller should have said at that moment." },
        },
      },
      lines: {
        type: "array",
        minItems: 3,
        maxItems: 4,
        description:
          "STEP 4: the 3 or 4 moments where the caller's words hurt the call most, in call order. Not quotes already used in checks or outcome.",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["callerLine", "quote", "why", "rewrite"],
          properties: {
            callerLine: { type: "string", description: "Scratch work, not shown: the whole CALLER line, copied exactly." },
            quote: {
              type: "string",
              description:
                "Only the 3-12 words inside callerLine that did the damage, copied exactly. Shorter than callerLine unless it is that short.",
            },
            why: { type: "string", description: "One plain sentence, 15 words at most: what this owner heard." },
            rewrite: {
              type: "string",
              description: "A better line in the caller's own voice, about this owner's business. 1-2 short sentences, easy to say out loud.",
            },
          },
        },
      },
      best: {
        type: "object",
        additionalProperties: false,
        required: ["quote", "why"],
        description: "STEP 5: the caller's single best line on this call.",
        properties: {
          quote: { type: "string", description: "The caller's exact words (3-20 words), copied character for character from one CALLER line." },
          why: { type: "string", description: "One plain sentence, 20 words at most: why it worked on this owner." },
        },
      },
    },
  } as const;
})();

/** A whole number 0-4, or null if it isn't one (a model may send 3.0 or "3"; both are fine). */
export function toLevel(v: unknown): Level | null {
  const n = typeof v === "string" && v.trim() !== "" ? Number(v) : v;
  if (typeof n !== "number" || !Number.isFinite(n)) return null;
  const r = Math.round(n);
  return r >= 0 && r <= 4 && Math.abs(n - r) < 1e-9 ? (r as Level) : null;
}

/** Loose runtime check of the model's output, in case structured output is ignored. */
export function isJudgement(v: unknown): v is Judgement {
  if (!isObj(v) || !isObj(v.checks) || !isObj(v.outcome)) return false;
  const c = v.checks;
  for (const id of CHECK_IDS) {
    const x = c[id];
    if (!isObj(x) || toLevel(x.level) === null || typeof x.quote !== "string" || typeof x.rewrite !== "string")
      return false;
  }
  const o = v.outcome;
  if (v.lines !== undefined && !Array.isArray(v.lines)) return false;
  if (v.best !== undefined && v.best !== null && !isObj(v.best)) return false;
  return typeof o.kept === "boolean" && typeof o.t === "number" && typeof o.quote === "string" && typeof o.rewrite === "string";
}

// ---------- Quote checking ----------

export const normalise = (s: string) =>
  s
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[^a-z0-9' ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const callerLines = (lines: CallLine[]) => lines.filter((l) => l.who === "caller" && l.text.trim() !== "");

/** The caller line this quote comes from, or undefined if it isn't really in the transcript. */
export function findQuote(quote: string, lines: CallLine[]): CallLine | undefined {
  const q = normalise(quote);
  if (q.length < 2) return undefined;
  return callerLines(lines).find((l) => normalise(l.text).includes(q));
}

/** Every quote the model gave that is not a real caller quote. */
export function badQuotes(j: Judgement, lines: CallLine[]): string[] {
  const bad: string[] = [];
  for (const id of CHECK_IDS) if (!findQuote(j.checks[id].quote, lines)) bad.push(id);
  if (!findQuote(j.outcome.quote, lines)) bad.push("outcome");
  return bad;
}

/** Fallback: the caller line sharing the most words with the quote; ties go to the closest time. */
export function nearestCallerLine(quote: string, lines: CallLine[], t?: number): CallLine | undefined {
  const cl = callerLines(lines);
  if (cl.length === 0) return undefined;
  const words = new Set(normalise(quote).split(" ").filter((w) => w.length > 2));
  let best = cl[0];
  let bestScore = -Infinity;
  for (const l of cl) {
    const lw = normalise(l.text).split(" ");
    const overlap = lw.filter((w) => words.has(w)).length;
    const timePenalty = t === undefined ? 0 : Math.abs(l.t - t) / 1000;
    const score = overlap - timePenalty;
    if (score > bestScore) {
      bestScore = score;
      best = l;
    }
  }
  return best;
}

// ---------- Coach lines (brief 4.2, item 5) ----------

const QUESTION_START =
  /^(what|how|who|when|where|why|which|do|does|did|are|is|was|were|would|could|can|will|have|has|should|shall|may|any|mind if)\b/;

/** "Contains a question": a question mark, or a sentence that opens like a question. */
export function isQuestion(text: string): boolean {
  if (text.includes("?")) return true;
  return text
    .split(/[.!]+/)
    .map((s) => normalise(s))
    .some((s) => QUESTION_START.test(s));
}

const DISCOUNT =
  /\b(discount\w*|(\d+|\w+)\s*(%|percent|per cent)\s*off|half (price|off)|money off|knock\w*\s+(it\s+|that\s+)?(down|off)|cheaper|lower (the )?price|reduce (the )?price|price match|free (month|trial|first)|special (deal|offer|price)|deal for you|mates rates)\b/i;

export function mentionsDiscount(text: string): boolean {
  return DISCOUNT.test(text);
}

export const COACH_WINDOWS = {
  /** Follow rate counts whispers acted on within this many seconds. */
  followWithin: 10,
  /** After "stop", the caller must stop within this many seconds. */
  stopWithin: 5,
  /** After "don't discount", no discount talk for this many seconds. */
  noDiscountFor: 30,
};

export type WhisperResult = Whisper & {
  /** Acted on at all, by the 4.2 rule for its type. */
  actedOn: boolean;
  /** Seconds from showing to acting on it. null for price (nothing to time) or not acted on. */
  recoverySeconds: number | null;
  /** Acted on within 10 s (what the follow rate counts). */
  followed: boolean;
};

/**
 * 4.2 "acted on" rules. Whisper type to coach text (brief 3.2):
 * silence = "ask a question"; monologue = "stop"; price = "don't discount".
 * Line times are when each transcript line arrived, which for the caller is
 * when they finished speaking.
 */
export function judgeWhisper(w: Whisper, lines: CallLine[]): WhisperResult {
  const after = lines.filter((l) => l.t >= w.t);
  if (w.type === "silence") {
    const next = after.find((l) => l.who === "caller" && l.text.trim() !== "");
    if (next && isQuestion(next.text)) {
      const dt = round1(next.t - w.t);
      return { ...w, actedOn: true, recoverySeconds: dt, followed: dt <= COACH_WINDOWS.followWithin };
    }
    return { ...w, actedOn: false, recoverySeconds: null, followed: false };
  }
  if (w.type === "monologue") {
    // The caller stopped when their line landed (or the persona got the turn).
    const stop = after.find((l) => l.t - w.t <= COACH_WINDOWS.stopWithin);
    if (stop) {
      const dt = round1(stop.t - w.t);
      return { ...w, actedOn: true, recoverySeconds: dt, followed: true };
    }
    return { ...w, actedOn: false, recoverySeconds: null, followed: false };
  }
  // price: "don't discount"
  const caved = after.some(
    (l) => l.who === "caller" && l.t - w.t <= COACH_WINDOWS.noDiscountFor && mentionsDiscount(l.text),
  );
  return { ...w, actedOn: !caved, recoverySeconds: null, followed: !caved };
}

export type CoachSummary = {
  shown: number;
  followed: number;
  /** followed / shown as a whole percent; null if no whispers were shown. */
  followRate: number | null;
  helpNeeded: number;
  /** Average seconds to act; null if nothing timeable was acted on. */
  recoverySeconds: number | null;
  whispers: WhisperResult[];
};

export function coachSummary(whispers: Whisper[], lines: CallLine[]): CoachSummary {
  const results = whispers.map((w) => judgeWhisper(w, lines));
  const followed = results.filter((r) => r.followed).length;
  const timed = results.filter((r) => r.recoverySeconds !== null).map((r) => r.recoverySeconds as number);
  return {
    shown: results.length,
    followed,
    followRate: results.length ? Math.round((followed / results.length) * 100) : null,
    helpNeeded: results.length,
    recoverySeconds: timed.length ? round1(timed.reduce((a, b) => a + b, 0) / timed.length) : null,
    whispers: results,
  };
}

// ---------- Final scorecard (brief 4.2) ----------

/** `level` is F21: cards saved before F21 have only `pass` (see checkLevel). */
export type ScorecardCheck = {
  id: CheckId;
  label: string;
  pass: boolean;
  level?: Level;
  quote: string;
  rewrite: string;
  t: number | null;
};

/** F21 "Best moment": a real caller quote (code-checked) and why it worked. */
export type ScorecardBest = { t: number; quote: string; why: string };

/** F19 row: the model's why/rewrite, with time and the owner's reply taken from the transcript by code. */
export type ScorecardLine = { t: number; quote: string; reply: string | null; why: string; rewrite: string };

export type Scorecard = {
  persona: PersonaId;
  score: number;
  /** F21: skills (0-80) + progress (0-20) = score. Cards saved before F21 have neither. */
  skills?: number;
  progress?: number;
  /** F21. Missing on older cards; null when there was nothing real to show. */
  best?: ScorecardBest | null;
  checks: ScorecardCheck[];
  outcome:
    | { kept: true; t: number | null; quote: string; rewrite: string }
    | { kept: false; t: number; quote: string; rewrite: string; reaction: string | null };
  survivalSeconds: number;
  talkRatio: { caller: number; persona: number };
  endedBy: EndReason["reason"];
  coach: CoachSummary | null;
  /** F19 "Line by line". Optional: scorecards saved before F19 have none. */
  lines?: ScorecardLine[];
};

const round1 = (n: number) => Math.round(n * 10) / 10;

// ---------- F21 score maths (the model gives levels; code does every number) ----------

export const SCORE_RULES = {
  /** Points per check at level 4 (5 checks = 80). */
  checkPoints: 16,
  /** Progress if the owner agreed to a next step. */
  keptPoints: 20,
  /** Most progress for a call that was lost, reached at `fullSurvivalSeconds`. */
  lostMaxPoints: 14,
  fullSurvivalSeconds: 120,
};

export function skillsPoints(levels: Level[]): number {
  return levels.reduce<number>((sum, l) => sum + (l / 4) * SCORE_RULES.checkPoints, 0);
}

export function progressPoints(kept: boolean, survivalSeconds: number): number {
  if (kept) return SCORE_RULES.keptPoints;
  const frac = Math.min(1, Math.max(0, survivalSeconds) / SCORE_RULES.fullSurvivalSeconds);
  return Math.round(SCORE_RULES.lostMaxPoints * frac);
}

/** score = round(skills + progress), 0-100. A call where the caller said nothing is 0. */
export function computeScore(levels: Level[], kept: boolean, survivalSeconds: number, silent = false) {
  if (silent) return { skills: 0, progress: 0, score: 0 };
  const skills = skillsPoints(levels);
  const progress = progressPoints(kept, survivalSeconds);
  const score = Math.min(100, Math.max(0, Math.round(skills + progress)));
  return { skills: Math.round(skills), progress, score };
}

/** A check's level, also for cards saved before F21 (Hit = Strong, Miss = Missing). */
export function checkLevel(c: Pick<ScorecardCheck, "pass"> & { level?: unknown }): Level {
  return toLevel(c.level) ?? (c.pass === true ? 4 : 0);
}

export const BANDS = [
  { min: 90, word: "Pro level" },
  { min: 75, word: "Strong" },
  { min: 50, word: "Solid" },
  { min: 25, word: "Getting there" },
  { min: 0, word: "Rough start" },
] as const;

export function scoreBand(score: number): string {
  return (BANDS.find((b) => score >= b.min) ?? BANDS[BANDS.length - 1]).word;
}

/** "Skills X/80 · Call Y/20" numbers, or null on older (or tampered) cards that can't give an honest split. */
export function scoreSplit(card: Pick<Scorecard, "score" | "skills" | "progress">): { skills: number; progress: number } | null {
  const { skills, progress, score } = card;
  if (typeof skills !== "number" || typeof progress !== "number") return null;
  if (!(skills >= 0 && skills <= 80 && progress >= 0 && progress <= 20)) return null;
  return Math.round(skills + progress) === score ? { skills, progress } : null;
}

/** The Best moment to show, or null (older cards, silent calls, junk). */
export function bestMoment(card: Pick<Scorecard, "best">): ScorecardBest | null {
  const b = card.best;
  if (!isObj(b) || typeof b.t !== "number" || typeof b.quote !== "string" || typeof b.why !== "string") return null;
  return b.quote.trim() && b.why.trim() ? { t: b.t, quote: b.quote, why: b.why } : null;
}

/** F21: keep the model's best line only if the caller really said it. No snapping: the why would no longer fit. */
export function buildBest(judged: unknown, lines: CallLine[]): ScorecardBest | null {
  if (!isObj(judged) || typeof judged.quote !== "string" || typeof judged.why !== "string") return null;
  const quote = judged.quote.trim();
  const why = judged.why.trim();
  const line = findQuote(quote, lines);
  if (!line || !why) return null;
  return { t: line.t, quote, why };
}

export function formatTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/**
 * Snaps every model quote to a real caller line (falling back to the nearest
 * one), then adds the maths. The model's times are never trusted: the line's own t is used.
 */
export function buildScorecard(input: ScoreInput, j: Judgement): Scorecard {
  const lines = input.transcript;
  const snap = (quote: string, t?: number) => {
    const line = findQuote(quote, lines) ?? nearestCallerLine(quote, lines, t);
    if (!line) return { quote: "", t: null as number | null };
    // Keep the model's exact excerpt when it is real; otherwise show the whole line.
    return { quote: findQuote(quote, lines) ? quote.trim() : line.text.trim(), t: line.t };
  };

  const checks: ScorecardCheck[] = CHECK_IDS.map((id) => {
    const c = j.checks[id];
    const s = snap(c.quote);
    const level = toLevel(c.level) ?? 0;
    return { id, label: CHECK_LABELS[id], level, pass: level >= PASS_LEVEL, quote: s.quote, rewrite: c.rewrite.trim(), t: s.t };
  });

  let outcome: Scorecard["outcome"];
  const o = snap(j.outcome.quote, j.outcome.t);
  if (j.outcome.kept) {
    outcome = { kept: true, t: o.t, quote: o.quote, rewrite: j.outcome.rewrite.trim() };
  } else {
    const t = o.t ?? 0;
    const reply = lines.find((l) => l.who === "persona" && l.t > t);
    outcome = { kept: false, t, quote: o.quote, rewrite: j.outcome.rewrite.trim(), reaction: reply?.text.trim() ?? null };
  }

  const used = [...checks.map((c) => c.quote), outcome.quote];

  const lastT = lines.length ? lines[lines.length - 1].t : 0;
  const survivalSeconds = Math.round(input.durationSeconds ?? lastT);
  const talkTotal = input.callerTalkSeconds + input.personaTalkSeconds;
  const callerPct = talkTotal > 0 ? Math.round((input.callerTalkSeconds / talkTotal) * 100) : 0;
  const silent = callerLines(lines).length === 0;
  const { skills, progress, score } = computeScore(
    checks.map((c) => c.level as Level),
    outcome.kept,
    survivalSeconds,
    silent,
  );

  return {
    persona: input.persona,
    score,
    skills,
    progress,
    best: silent ? null : buildBest(j.best, lines),
    checks,
    outcome,
    survivalSeconds,
    talkRatio: { caller: callerPct, persona: talkTotal > 0 ? 100 - callerPct : 0 },
    endedBy: input.endedBy,
    coach: input.coachOn ? coachSummary(input.whispers, lines) : null,
    lines: buildLines(j.lines, lines, used),
  };
}

/** The rows to show. Scorecards saved before F19 (or tampered with) have no usable lines: show none. */
export function scorecardLines(card: Pick<Scorecard, "lines">): ScorecardLine[] {
  if (!Array.isArray(card.lines)) return [];
  return card.lines.filter(
    (l) =>
      isObj(l) &&
      typeof l.t === "number" &&
      typeof l.quote === "string" &&
      typeof l.why === "string" &&
      typeof l.rewrite === "string" &&
      (l.reply === null || typeof l.reply === "string"),
  );
}

/** Rows from the same caller line (same time) share one time and one owner reply. Input must be sorted by time. */
export type LineGroup = { t: number; reply: string | null; rows: Pick<ScorecardLine, "quote" | "why" | "rewrite">[] };

export function groupLines(rows: ScorecardLine[]): LineGroup[] {
  const groups: LineGroup[] = [];
  for (const r of rows) {
    const last = groups[groups.length - 1];
    const row = { quote: r.quote, why: r.why, rewrite: r.rewrite };
    if (last && last.t === r.t) last.rows.push(row);
    else groups.push({ t: r.t, reply: r.reply, rows: [row] });
  }
  return groups;
}

/** The persona's next line after time t, taken from the transcript (never from the model). */
const replyAfter = (lines: CallLine[], t: number) =>
  lines.find((l) => l.who === "persona" && l.t > t && l.text.trim() !== "")?.text.trim() ?? null;

/**
 * F19 rules, all code: drop a line whose quote is not in the transcript (no snapping: the why and
 * rewrite would no longer match), drop quotes a check or the turning point already shows, drop
 * duplicates (same words, or one quote inside another) and rewrites with a "[placeholder]",
 * cap at MAX_LINES, then sort by time.
 * Two different excerpts of one long caller line may both stay: a pitch can go wrong twice.
 */
export function buildLines(judged: unknown, lines: CallLine[], usedQuotes: string[] = []): ScorecardLine[] {
  if (!Array.isArray(judged)) return [];
  const used = new Set(usedQuotes.map(normalise).filter((q) => q.length > 0));
  const kept: string[] = [];
  const out: ScorecardLine[] = [];
  for (const x of judged) {
    if (out.length >= MAX_LINES) break;
    if (!isObj(x) || typeof x.quote !== "string" || typeof x.why !== "string" || typeof x.rewrite !== "string") continue;
    const quote = x.quote.trim();
    const why = x.why.trim();
    const rewrite = x.rewrite.trim();
    // A rewrite with a placeholder ("[Your Name]") can't be said out loud as written.
    if (!why || !rewrite || /\[[^\]]*\]/.test(rewrite)) continue;
    const line = findQuote(quote, lines);
    const q = normalise(quote);
    if (!line || used.has(q) || kept.some((k) => k.includes(q) || q.includes(k))) continue;
    kept.push(q);
    out.push({ t: line.t, quote, reply: replyAfter(lines, line.t), why, rewrite });
  }
  return out.sort((a, b) => a.t - b.t);
}

/** A caller who said nothing gets a zero without a model call. */
export function silentCallJudgement(): Judgement {
  const fail = (rewrite: string): JudgedCheck => ({ level: 0, quote: "", rewrite });
  return {
    checks: {
      hook: fail("Hi, it's Sam. I'll be 20 seconds, then you can tell me to go away. OK?"),
      relevance: fail("Name one problem their kind of business has, in one sentence."),
      objection: fail("Fair enough. Can I ask one question before you go?"),
      question: fail("Ask how they handle that problem today."),
      ask: fail("Can I send you a two-line email and call you Friday to see if it's worth 10 minutes?"),
    },
    outcome: { kept: false, t: 0, quote: "", rewrite: "Say who you are and why you're calling in your first sentence." },
  };
}

// ---------- Pipeline (the model call is injected, so tests can stub it) ----------

export type JudgeFn<M> = (input: ScoreInput, retryNote?: string) => Promise<{ judgement: Judgement; meta: M }>;

export type ScoreRun<M> = { scorecard: Scorecard; attempts: number; quoteFallbacks: string[]; meta: M[] };

/**
 * Judge, check every quote is real, retry once if not, then build the scorecard
 * (any quote still not real falls back to the nearest caller line).
 */
export async function runScoring<M>(input: ScoreInput, judge: JudgeFn<M>): Promise<ScoreRun<M>> {
  if (callerLines(input.transcript).length === 0) {
    return { scorecard: buildScorecard(input, silentCallJudgement()), attempts: 0, quoteFallbacks: [], meta: [] };
  }
  const first = await judge(input);
  const meta = [first.meta];
  let judgement = first.judgement;
  let bad = badQuotes(judgement, input.transcript);
  let attempts = 1;
  if (bad.length > 0) {
    const second = await judge(
      input,
      `Your last answer had quotes that are not the caller's exact words (${bad.join(", ")}). Copy every quote character for character from a CALLER line.`,
    );
    meta.push(second.meta);
    attempts = 2;
    const bad2 = badQuotes(second.judgement, input.transcript);
    if (bad2.length <= bad.length) {
      judgement = second.judgement;
      bad = bad2;
    }
  }
  return { scorecard: buildScorecard(input, judgement), attempts, quoteFallbacks: bad, meta };
}
