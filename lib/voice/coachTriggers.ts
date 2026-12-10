// Owned by Xavi (lib/voice/, brief 10.1) since F8 moved it here from Fred's test page.
// Coach triggers for the ElevenLabs wire (brief 3.2, exactly these 3).
// Pure logic: every input carries its own time (ms), so tests can feed a fake signal stream.
// No runtime imports, so `node --test` can load this file directly.
import type { Whisper } from "../call-hooks";

// ---- Tuning (Sunday): change one line here. ----
export const COACH = {
  /** vad_score at or above this counts as the caller speaking. */
  VAD_SPEAKING: 0.5,
  /** MONOLOGUE: caller speaking this long... */
  MONOLOGUE_MS: 15_000,
  /** ...with no pause longer than this. */
  MONOLOGUE_MAX_PAUSE_MS: 1_000,
  /** SILENCE: caller silent this long after the persona finishes speaking. */
  SILENCE_MS: 6_000,
  /** PRICE: words in the persona's reply that count as a buying signal. */
  PRICE_WORDS: /\b(price[sd]?|pricing|costs?|costing|how much|expensive|budget)\b/i,
} as const;

export type WhisperType = Whisper["type"];

export function createCoachTriggers(fire: (type: WhisperType, nowMs: number) => void) {
  /** Start of the caller's current speech run (pauses under 1 s don't break it). */
  let runStart: number | null = null;
  let lastSpeech: number | null = null;
  let monologueFired = false;
  /** When the persona last stopped speaking, if the caller hasn't spoken since. */
  let personaDoneAt: number | null = null;
  let personaSpeaking = false;

  function check(now: number) {
    // A pause over the limit ends the run.
    if (lastSpeech !== null && now - lastSpeech > COACH.MONOLOGUE_MAX_PAUSE_MS) {
      runStart = null;
      monologueFired = false;
    }
    if (runStart !== null && !monologueFired && now - runStart >= COACH.MONOLOGUE_MS) {
      monologueFired = true; // Once per run.
      fire("monologue", now);
    }
    if (personaDoneAt !== null && !personaSpeaking && now - personaDoneAt >= COACH.SILENCE_MS) {
      personaDoneAt = null; // Once per persona turn.
      fire("silence", now);
    }
  }

  return {
    /** Every vad_score from the SDK. */
    vad(score: number, now: number) {
      if (score >= COACH.VAD_SPEAKING) {
        if (lastSpeech === null || now - lastSpeech > COACH.MONOLOGUE_MAX_PAUSE_MS) {
          runStart = now;
          monologueFired = false;
        }
        lastSpeech = now;
        personaDoneAt = null; // The caller spoke, so no silence whisper.
      }
      check(now);
    },
    /** Persona started or stopped speaking. */
    persona(speaking: boolean, now: number) {
      if (personaSpeaking && !speaking) personaDoneAt = now;
      if (speaking) personaDoneAt = null;
      personaSpeaking = speaking;
      check(now);
    },
    /** The persona's full reply text (agent_response). Checked straight away. */
    agentResponse(text: string, now: number) {
      if (COACH.PRICE_WORDS.test(text)) fire("price", now);
    },
    /** Call on a short interval so timers fire even when no event arrives. */
    tick(now: number) {
      check(now);
    },
  };
}
