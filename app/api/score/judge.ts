// F7: the ONE function that calls a model. Everything else in scoring is plain code.
// Model calls go through the Vercel AI Gateway, authenticated by Vercel OIDC
// (VERCEL_OIDC_TOKEN, set automatically on Vercel deployments). No API key.
import { generateText, jsonSchema, Output } from "ai";
import { PERSONA_TEXT } from "@/lib/personas/prompts";
import { PERSONAS } from "@/lib/personas";
import { formatTime, isJudgement, JUDGEMENT_SCHEMA, type Judgement, type ScoreInput } from "./scoring";

/** Picked 10 Dec from https://ai-gateway.vercel.sh/v1/models: the brief's model (4), $0.10 in / $0.50 out per 1M tokens. */
export const MODEL = process.env.SCORE_MODEL || "openai/gpt-6-luna";
/** Same price, other provider: used only if every provider for MODEL fails. */
const FALLBACK_MODEL = "anthropic/claude-haiku-5.5";
/** USD per token, for the cost estimate logged per score. */
const PRICE = { input: 0.1 / 1e6, output: 0.5 / 1e6 };

const INSTRUCTIONS = `You are a blunt, precise cold-calling coach. You read one practice cold call between a CALLER (the learner) and a small-business owner played by an AI, then judge the CALLER only.

Judge these 5 checks. Each is pass or fail:
- hook: In their first 15 seconds, did the caller give a hook (a specific reason to listen) or ask permission to continue? "How are you today?" or a generic company intro is a fail.
- relevance: Did the caller give a reason relevant to THIS owner's business (their trade, their customers, their daily problems), not a generic benefit like "save time and money"?
- objection: When the owner raised their FIRST objection (busy, send an email, word of mouth, we have a supplier, how much, etc.), did the caller handle it without caving? Caving = giving up, offering a discount, dropping the price, or agreeing to just send an email with no follow-up. If the owner never objected, fail it and quote the caller line where they should have invited one.
- question: Did the caller ask at least one real question about the owner's business (not "how are you", not "is now a good time", not "does that make sense")?
- ask: Did the caller make a clear ask for a specific next step (a call at a set time, a visit, a trial)? "I'll send you some info" is a fail.

Then find the outcome:
- kept = true ONLY if the owner clearly agreed to a specific next step. Then quote the caller line that won it.
- Otherwise kept = false: pick the single CALLER line after which the owner went cold for good (started stonewalling, got hostile, or hung up). Usually it is the line just before the owner's tone turned, not the very last line. Give that line's time in seconds as t.

Rules for every quote:
- Copy the CALLER's words EXACTLY, character for character, from one CALLER line. You may shorten it to a contiguous part of that line. Never quote the owner. Never paraphrase. Never invent words.
- For a pass, quote the caller line that earned it. For a fail, quote the caller line where it went wrong (or where it should have happened).

Rules for every rewrite:
- One or two short sentences the caller could actually say out loud on this call, specific to this owner's business. No generic sales jargon. For a pass, give an even sharper version.

Be strict. A score should feel earned.`;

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
    output: Output.object({ name: "call_judgement", schema: jsonSchema<Judgement>(JUDGEMENT_SCHEMA as never) }),
    maxOutputTokens: 2_000,
    maxRetries: 1,
    abortSignal: AbortSignal.timeout(45_000),
    providerOptions: { gateway: { models: [FALLBACK_MODEL] } },
  });
  const judgement = result.output as unknown;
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
