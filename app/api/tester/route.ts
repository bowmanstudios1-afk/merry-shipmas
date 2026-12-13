// GET /api/tester?k=<secret>: turns on the hidden tester pass for this browser (60 days), then
// opens the home page. A wrong or missing key looks exactly like a page that doesn't exist.
import { keyMatches, sha256Hex, TESTER_COOKIE, TESTER_UI_COOKIE } from "../session/elevenlabs/tester";

const MAX_AGE = 60 * 24 * 60 * 60;

export async function GET(req: Request) {
  const url = new URL(req.url);
  const given = url.searchParams.get("k");
  if (!(await keyMatches(given))) return new Response("Not found", { status: 404 });

  const headers = new Headers({ Location: "/", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" });
  const hash = await sha256Hex(given as string);
  headers.append("Set-Cookie", `${TESTER_COOKIE}=${hash}; Path=/; Max-Age=${MAX_AGE}; HttpOnly; Secure; SameSite=Lax`);
  headers.append("Set-Cookie", `${TESTER_UI_COOKIE}=1; Path=/; Max-Age=${MAX_AGE}; Secure; SameSite=Lax`);
  return new Response(null, { status: 303, headers });
}
