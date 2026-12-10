// Whisper rate limit (brief 3.3): at least 15 s apart, at most 3 a minute.
// A whisper that arrives inside the gap is dropped, not queued.
// Pure logic, no runtime imports, so `node --test` can load it.

export const COACH_LIMITS = {
  MIN_GAP_S: 15,
  MAX_PER_MINUTE: 3,
  /** How long a whisper stays on screen. */
  SHOW_MS: 4_000,
} as const;

/** Returns accept(t): true if a whisper at t (seconds) may be shown. Remembers the ones it accepts. */
export function createWhisperLimiter() {
  const shown: number[] = [];
  return function accept(t: number): boolean {
    const last = shown[shown.length - 1];
    if (last !== undefined && t - last < COACH_LIMITS.MIN_GAP_S) return false;
    const inLastMinute = shown.filter((s) => t - s < 60).length;
    if (inLastMinute >= COACH_LIMITS.MAX_PER_MINUTE) return false;
    shown.push(t);
    return true;
  };
}
