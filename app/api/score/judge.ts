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

STEP 3 - judge these 5 checks. Give each a level from 0 to 4 using its anchors below. Judge each on its own; one bad moment does not drag down the others.
The levels mean: 0 Missing (never tried), 1 Weak (tried, but it hurt or was generic), 2 OK (did it, but weakly or late), 3 Good, 4 Strong (how a pro would do it).
A real attempt is never 0. A short call is judged on what the caller actually tried, not on what there was no time for.
- hook (the opening, first 15 seconds):
  4: in a CALLER line starting within 15 s, names themselves, gives a specific reason this owner should listen, AND asks permission or acknowledges the owner is busy.
  3: within 15 s, gives a specific reason to listen OR asks permission to keep going. A short permission question counts on its own: "Got a sec?", "Fair?", "Is that OK?", "Can I have 20 seconds?".
  2: there is a reason or a permission ask, but it is vague, buried in a long ramble, or starts after 15 s.
  1: only a greeting or small talk ("Hi, how are you today?") or a company intro with no reason and no permission ask.
  0: the caller never opened the call with anything (e.g. only "hello?").
- relevance (why this matters to THIS owner):
  4: ties the product to this owner's actual day or customers in concrete, vivid terms (e.g. missing emergency calls while their hands are wet under a sink, with a number).
  3: ties it to this owner's business concretely (their customers, their jobs, their week).
  2: names their trade or type of business, but the benefit stays general ("online booking for trades").
  1: only generic benefits ("save time and money", "loads of businesses like yours use it", "grow your business", "you're not on the phone all day").
  0: never said what they offer or why it matters.
- objection (the owner's FIRST objection or pushback: busy, send an email, word of mouth, we have someone, how much is it, not interested):
  4: acknowledged it, answered it with something specific to this owner, and turned it into a question or next step. No caving.
  3: answered it and kept the conversation going without caving.
  2: kept going but brushed past it or answered it weakly, without caving.
  1: caved or fumbled: offered a discount, cut the price, gave up, agreed to "just send an email" with no booked follow-up, or ignored it and read on from a script.
  0: the owner never pushed back, or the caller said nothing after it. Quote the caller line where they should have invited or handled one.
- question (asked about the owner's business):
  4: asked a sharp, open question about how the owner's business works (how many calls they miss, how customers book) and used the answer.
  3: asked at least one real question about the owner's business.
  2: asked about the business, but it was leading, closed, or tacked on ("you'd want more customers, right?").
  1: only filler questions: "how are you", "got a sec?", "is now a good time", "does that make sense".
  0: no questions at all.
- ask (the next step):
  4: asked for a specific next step with a time AND made it easy to say yes (short, with an easy out): "ten minutes tomorrow at 8, before your first job, and if it's a no you just say so?". Quote the ask itself, never a later confirmation or goodbye.
  3: asked for a specific next step with a time or form (a call on Thursday, a visit, a trial).
  2: asked for a next step, but vague ("can we chat sometime?", "can I follow up next week?").
  1: only offered information ("I'll send you an email", "I'll send some info") or pushed a hard close ("sign up this week").
  0: no ask at all.

STEP 4 - line by line. The checks already cover the hook, relevance, objection, question and ask. Now find 3 or 4 OTHER weak phrases the caller said, in call order: jargon, filler, vague claims, script-speak, over-explaining, a weak answer, a missed chance to ask. These must be different words from every quote in your checks and outcome (repeats are thrown away).
- callerLine: copy the whole CALLER line first (scratch work, never shown).
- quote: then ONLY the 3 to 12 words inside that callerLine that did the damage, copied exactly. Always a part of the line, never the whole line: leave out greetings, names and the words that were fine.
  Example: from the CALLER line "Basically it goes in your calendar, so you're not on the phone all day. Loads of plumbers use it." quote "so you're not on the phone all day" or "Loads of plumbers use it".
- One long caller line can give two or three rows if different parts of it went wrong. If the caller said only a few lines, split their longest line into its separate weak phrases. Always give at least 3.
- A short caller line your checks or outcome already quoted can never be a row (it is thrown away). Take rows from phrases inside the caller's longest lines instead.
- On a good call, pick the lines that could still be sharper and say exactly what was weak.
- why: one plain sentence, 15 words at most, on what THIS owner heard. Example: "Dave hears an agency, not someone who gets plumbers more jobs." Every why must say something different.
- rewrite: what the caller should have said instead, in the caller's own voice, about this owner's actual business. 1-2 short sentences, easy to say out loud. No placeholders like [Your Name]. Do not repeat the quoted words. Never offer a discount, deal or special offer.

STEP 5 - best moment. Pick the caller's single best line on the call: the one that did the most good (earned attention, got the owner talking, handled a push, won the next step). On a weak call, pick the line that came closest to working.
- quote: 3 to 20 of the caller's exact words from one CALLER line.
- why: one plain sentence, 20 words at most, on why it worked on THIS owner. Be specific, not flattering.

Rules for every quote:
- Copy the CALLER's words EXACTLY, character for character, from one CALLER line. You may shorten it to a contiguous part of that line. Never quote the owner. Never paraphrase. Never invent words.
- For level 3 or 4, quote the caller line that earned it. For level 0 to 2, quote the caller line where it went wrong (or where it should have happened).

Rules for every rewrite:
- One or two short sentences the caller could actually say out loud on this call, specific to this owner's business. No generic sales jargon. For level 3 or 4, give an even sharper version.

Be honest and specific, and apply the anchors exactly as written. Give credit for real attempts: a check the caller genuinely tried is at least 1, and one done late or weakly is 2. Keep 4 for how a professional would do it. A beginner who tries everything once should land around 30-50 out of 100. The feedback stays blunt: the levels are fair, the quotes and rewrites pull no punches.`;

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
  const judgement = raw && typeof raw === "object" ? { checks: r.checks, outcome: r.outcome, lines: r.lines, best: r.best } : raw;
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
