// F10: one finished, scored call as saved by X5 (app/api/calls/) and shown at /s/[id].
// Proposed as the X5 contract. Types only.
import type { CallLine, PersonaId, Whisper } from "@/lib/call-hooks";
import type { Scorecard } from "@/app/api/score/scoring";

export type SavedCall = {
  /** Random UUID (X5). Demo calls use "demo-..." ids. */
  id: string;
  persona: PersonaId;
  transcript: CallLine[];
  /** The whisper log: what the coach showed and when. */
  whispers: Whisper[];
  /** Exactly what POST /api/score returned in `scorecard`. */
  scorecard: Scorecard;
  /** ISO 8601. */
  createdAt: string;
  /** ISO 8601, createdAt + 30 days. After this the page says "expired". */
  expiresAt: string;
};
