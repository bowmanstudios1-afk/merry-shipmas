import type { PersonaId } from "@/lib/call-hooks";

// A browser-only practice hint. Never used to judge a call or enforce limits.
export const progressKey = (id: PersonaId) => "practice_" + id;

export function readProgress(raw?: string) {
  if (!raw || !/^\d{1,3}\.\d{0,3}\.\d{1,3}\.\d{13}$/.test(raw)) return null;
  const [latest, prior, best, saved] = raw.split(".").map(Number);
  const previous = raw.includes("..") ? null : prior;
  if (best > 100 || latest > best || (previous !== null && previous > best)) return null;
  return { latest, previous, best, saved };
}

export function nextProgress(raw: string | undefined, score: number) {
  const prior = readProgress(raw);
  return [score, prior?.latest, Math.max(score, prior?.best ?? 0), Date.now()].join(".");
}
