// F7: the ONE function that calls a model. Everything else in scoring is plain code.
// Model calls go through the Vercel AI Gateway, authenticated by Vercel OIDC
// (VERCEL_OIDC_TOKEN, set automatically on Vercel deployments). No API key.
import { generateText, jsonSchema, Output } from "ai";
import { PERSONA_TEXT } from "@/lib/personas/prompts";
import { PERSONAS } from "@/lib/personas";
import { formatTime, isJudgement, JUDGEMENT_SCHEMA, type Judgement, type ScoreInput } from "./scoring";

/** Picked 10 Dec from https://ai-gateway.vercel.sh/v1/models: the brief's model (4). Production runs SCORE_MODEL (see PROGRESS v1.5). */
export const MODEL = process.env.SCORE_MODEL || "openai/gpt-6-luna";
/** Same price, other provider: used only if every provider for MODEL fails. */
const FALLBACK_MODEL = "anthropic/claude-haiku-5.5";
/** USD per token, for the cost estimate logged per score. Gateway list prices, read 11 Dec 2026 from ai-gateway.vercel.sh/v1/models. */
const PRICES: Record<string, { input: number; output: number }> = {
  "google/gemini-2.5-flash-lite": { input: 0.1 / 1e6, output: 0.4 / 1e6 },
  "openai/gpt-6-luna": { input: 0.1 / 1e6, output: 0.5 / 1e6 },
  "anthropic/claude-haiku-5.5": { input: 0.1 / 1e6, output: 0.5 / 1e6 },
};
const PRICE = PRICES[MODEL] ?? { input: 0.1 / 1e6, output: 0.5 / 1e6 };

const INSTRUCTIONS = `You are a blunt, precise cold-calling coach. You read one practice cold call between a CALLER (the learner) and a small-business owner played by an AI, then judge the CALLER only.

STEP 1 - find the turning point before anything else.
Read the OWNER's lines in order and find the first OWNER line where they disengage for good: they brush the caller off ("send me an email", "not interested", "I'm hanging up", "no thanks"), turn hostile, or stop engaging, and never warm up again after it.
The CALLER line that CAUSED that is the caller line directly before it (the line the owner was reacting to). That is "lost them at".
A caller line said AFTER the owner had already disengaged did not lose them: the owner was already gone. Never pick it. Example: OWNER "Send me an email." / CALLER "Sure, I'll send you an email." - the moment is the caller line BEFORE "Send me an email", not "Sure, I'll send you an email".
Asking a question like "How much is it?" is NOT disengaging: it is interest or an objection. Look at how the caller answered it.

STEP 2 - the outcome.
- kept = true ONLY if the owner clearly agreed to a specific next step (a set day/time, a visit, a trial). Quote the caller ask the owner said yes to (not a later thank-you or goodbye) and give its time.
- Otherwise kept = false: quote the caller line from STEP 1 (the same words as turningPoint.callerLineBefore) and give its time in seconds as t (the number after "=" in that line's [time]).

STEP 3 - judge these 5 checks. Each is pass or fail. Judge each on its own; one bad moment does not fail the others.
- hook: PASS if, in a CALLER line that starts within the first 15 seconds of the call, the caller gives a specific reason to listen OR asks permission to keep going. A short permission question counts as a pass on its own: "Got a sec?", "Fair?", "Is that OK?", "Can I have 20 seconds?". FAIL only if the opening is just a greeting or small talk ("Hi, how are you today?") or a company intro with no reason and no permission ask, or if the caller's first words come after 15 seconds.
- relevance: PASS only if the caller ties the product to THIS owner's actual day or customers in concrete terms (e.g. missing calls while their hands are busy on a job). FAIL for generic benefits ("save time and money", "loads of businesses like yours use it", "you're not on the phone all day").
- objection: Take the owner's FIRST objection or pushback (busy, send an email, word of mouth, we have someone, how much is it, not interested). PASS if the caller answered it and kept the conversation going without caving. FAIL if the caller caved: offered a discount, cut the price, gave up, or agreed to "just send an email" with no booked follow-up. If the owner never objected, FAIL and quote the caller line where they should have invited one.
- question: PASS only if the caller asked at least one real question about the owner's business (how they get work, how many calls they miss, how customers book). FAIL if the only questions were "how are you", "got a sec?", "is now a good time", or "does that make sense".
- ask: PASS only if the caller asked for a specific next step with a time or form (a call on Thursday at 5:30, a visit, a trial). FAIL for "I'll send you some info", "I'll send you an email", or no ask at all.

STEP 4 - line by line. The checks already cover the hook, relevance, objection, question and ask. Now find 3 or 4 OTHER weak phrases the caller said, in call order: jargon, filler, vague claims, script-speak, over-explaining, a weak answer, a missed chance to ask. These must be different words from every quote in your checks and outcome (repeats are thrown away).
- callerLine: copy the whole CALLER line first (scratch work, never shown).
- quote: then ONLY the 3 to 12 words inside that callerLine that did the damage, copied exactly. Always a part of the line, never the whole line: leave out greetings, names and the words that were fine.
  Example: from the CALLER line "Basically it goes in your calendar, so you're not on the phone all day. Loads of plumbers use it." quote "so you're not on the phone all day" or "Loads of plumbers use it".
- One long caller line can give two or three rows if different parts of it went wrong. If the caller said only a few lines, split their longest line into its separate weak phrases. Always give at least 3.
- On a good call, pick the lines that could still be sharper and say exactly what was weak.
- why: one plain sentence, 15 words at most, on what THIS owner heard. Example: "Dave hears an agency, not someone who gets plumbers more jobs." Every why must say something different.
- rewrite: what the caller should have said instead, in the caller's own voice, about this owner's actual business. 1-2 short sentences, easy to say out loud. No placeholders like [Your Name]. Do not repeat the quoted words. Never offer a discount, deal or special offer.

Rules for every quote:
- Copy the CALLER's words EXACTLY, character for character, from one CALLER line. You may shorten it to a contiguous part of that line. Never quote the owner. Never paraphrase. Never invent words.
- For a pass, quote the caller line that earned it. For a fail, quote the caller line where it went wrong (or where it should have happened).

Rules for every rewrite:
- One or two short sentences the caller could actually say out loud on this call, specific to this owner's business. No generic sales jargon. For a pass, give an even sharper version.

Be strict, but apply the definitions above exactly as written. A score should feel earned.`;

/**
 * The model's output schema: the scoring schema plus a `turningPoint` field written FIRST, so the model
 * picks the moment the owner disengaged before it judges anything else. Stripped before scoring sees it.
 */
const MODEL_SCHEMA = {
  ...JUDGEMENT_SCHEMA,
  required: ["turningPoint", ...JUDGEMENT_SCHEMA.required],
  properties: {
    turningPoint: {
      type: "object",
      additionalProperties: false,
      required: ["ownerLine", "callerLineBefore"],
      properties: {
        ownerLine: {
          type: "string",
          description: "STEP 1: the first OWNER line where they disengaged for good (or agreed to a next step). Exact words.",
        },
        callerLineBefore: {
          type: "string",
          description: "The CALLER line directly BEFORE that owner line: the one that caused it. Exact words.",
        },
      },
    },
    ...JUDGEMENT_SCHEMA.properties,
  },
};

function renderPrompt(input: ScoreInput): string {
  const p = PERSONAS[input.persona];
  const lines = input.transcript
    .filter((l) => l.text.trim() !== "")
    .map((l) => `[${formatTime(l.t)} = ${Math.round(l.t * 10) / 10}s] ${l.who === "caller" ? "CALLER" : "OWNER"}: ${l.text.trim()}`)
    .join("\n");
  const ender = { persona: "the owner hung up", caller: "the caller hung up", timeout: "the 5-minute limit was reached" }[
    input.endedBy
  ];
  return `THE OWNER: ${p.name}, ${p.business}. Character notes given to the AI playing them:
${PERSONA_TEXT[input.persona]}

HOW THE CALL ENDED: ${ender}.

TRANSCRIPT (times are seconds since the call connected):
${lines}`;
}

export type JudgeMeta = { model: string; inputTokens: number; outputTokens: number; costUsd: number; ms: number };

/**
 * Asks the model for the judgement fields only. Throws on Gateway errors.
 * `retryNote` is added on the second attempt when a quote wasn't real.
 */
export async function judgeCall(input: ScoreInput, retryNote?: string): Promise<{ judgement: Judgement; meta: JudgeMeta }> {
  const started = Date.now();
  const prompt = renderPrompt(input) + (retryNote ? `\n\nIMPORTANT: ${retryNote}` : "");
  const result = await generateText({
    model: MODEL,
    instructions: INSTRUCTIONS,
    prompt,
    output: Output.object({ name: "call_judgement", schema: jsonSchema<Judgement>(MODEL_SCHEMA as never) }),
    maxOutputTokens: 2_000,
    temperature: 0,
    maxRetries: 1,
    abortSignal: AbortSignal.timeout(45_000),
    providerOptions: { gateway: { models: [FALLBACK_MODEL] } },
  });
  const raw = result.output as unknown;
  // Keep only the scoring fields; turningPoint was the model's scratch work.
  const r = raw as Judgement;
  const judgement = raw && typeof raw === "object" ? { checks: r.checks, outcome: r.outcome, lines: r.lines } : raw;
  if (!isJudgement(judgement)) throw new Error("Model returned an unexpected shape.");
  const inputTokens = result.usage.inputTokens ?? 0;
  const outputTokens = result.usage.outputTokens ?? 0;
  return {
    judgement,
    meta: {
      model: result.response.modelId || MODEL,
      inputTokens,
      outputTokens,
      costUsd: inputTokens * PRICE.input + outputTokens * PRICE.output,
      ms: Date.now() - started,
    },
  };
}
