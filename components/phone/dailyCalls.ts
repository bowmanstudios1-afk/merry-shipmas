// F10: this browser's own memory of today's calls, so "Call again" can say "come back tomorrow"
// instead of starting a call that will be refused. The server (Xavi's lib/limits.ts) still decides:
// if it refuses anyway, the call screen shows its friendly limit message and we remember that here.
// Days are UTC, like the server's.

/** Same as CALLS_PER_VISITOR_PER_DAY in lib/limits.ts (server-only, so not imported here). */
export const CALLS_PER_DAY = 3;

const KEY = "ccsp_calls";
type Store = { day: string; used: number; blocked: "visitor" | "site" | null };

const today = () => new Date().toISOString().slice(0, 10);

function read(): Store {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "null") as Store | null;
    if (s && s.day === today()) return s;
  } catch {}
  return { day: today(), used: 0, blocked: null };
}

function write(s: Store) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {}
}

/** A call reached "live": the server has counted it. */
export function noteCallStarted() {
  const s = read();
  write({ ...s, used: s.used + 1 });
}

/** The server refused a call for today's limits. */
export function noteRefused(reason: "visitor" | "site") {
  write({ ...read(), blocked: reason });
}

export type CallsToday = { left: number; blocked: "visitor" | "site" | null };

/** Freddie and Xavi's hidden tester pass (readable flag cookie, no secret in it): no daily limit. */
function isTester(): boolean {
  try {
    return document.cookie.split(";").some((c) => c.trim() === "ccsp_tester_ui=1");
  } catch {
    return false;
  }
}

export function callsToday(): CallsToday {
  if (isTester()) return { left: CALLS_PER_DAY, blocked: null };
  const s = read();
  const left = Math.max(0, CALLS_PER_DAY - s.used);
  return { left: s.blocked ? 0 : left, blocked: s.blocked ?? (left === 0 ? "visitor" : null) };
}
