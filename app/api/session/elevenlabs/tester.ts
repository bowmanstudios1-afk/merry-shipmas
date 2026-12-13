// Hidden tester pass (13 Dec, Freddie): a secret link lets Freddie and Xavi test calls without
// the daily limits. The secret lives only in the TESTER_KEY env var; the browser only ever holds
// its SHA-256 hash in an httpOnly cookie. No TESTER_KEY set means no pass works at all.
export const TESTER_COOKIE = "ccsp_tester";
/** Readable flag (no secret in it) so the call screen stops counting calls locally. */
export const TESTER_UI_COOKIE = "ccsp_tester_ui";

export async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

function readCookie(req: Request, name: string): string | null {
  const raw = req.headers.get("cookie") ?? "";
  for (const part of raw.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return v.join("=");
  }
  return null;
}

/** Constant-time string compare for equal-length hex strings. */
function same(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function isTester(req: Request): Promise<boolean> {
  const key = process.env.TESTER_KEY;
  const got = readCookie(req, TESTER_COOKIE);
  if (!key || key.length < 32 || !got) return false;
  return same(got, await sha256Hex(key));
}

export async function keyMatches(given: string | null): Promise<boolean> {
  const key = process.env.TESTER_KEY;
  if (!key || key.length < 32 || !given) return false;
  return same(await sha256Hex(given), await sha256Hex(key));
}
