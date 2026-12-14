# EVALS.md

Every feature is tested before it ships. Nothing merges to `main` until its checks pass.

## Rules

1. Each feature gets 3 to 5 test cases written from a real user's view. At least one runs at phone width (375px).
2. Before shipping, review the diff as a hostile user: what breaks, what confuses. Fix it, then ship.
3. AI features keep an eval set below (inputs, expected behaviour, pass/fail) and log the pass rate on every run. A feature does not ship below its agreed pass rate.
4. Any live AI call has a usage cap or rate limit, and its cost per call is written down here.

## Feature test cases

Template (copy per feature):

### Feature: NAME (owner: NAME)

| # | As a user I... | Expected | Desktop | Phone | Date run |
|---|----------------|----------|---------|-------|----------|
| 1 | | | | | |
| 2 | | | | | |
| 3 | | | | | |

Hostile-user review notes:
-

### Feature: Placeholder page (owner: Freddie)

| # | As a user I... | Expected | Desktop | Phone | Date run |
|---|----------------|----------|---------|-------|----------|
| 1 | open the live URL with no account | page loads, no login prompt | pass | pass | 2026-12-10 |
| 2 | open it on my phone | text readable, no sideways scroll | n/a | pass (375px, scrollWidth 375) | 2026-12-10 |
| 3 | open it in a private window | same page, nothing cached-only | pass (fresh cookieless fetch) | n/a | 2026-12-10 |

### Feature: Shared phone screen, F3 (owner: Freddie)

Run on the fake wire (`components/phone/useFakeWire.ts`), Playwright Chromium. Mic allow/deny simulated the way browsers report it (getUserMedia resolves, or throws NotAllowedError), because headless Chrome leaves the real prompt open.

| # | As a user I... | Expected | Desktop | Phone | Date run |
|---|----------------|----------|---------|-------|----------|
| 1 | open /call/dave and press Decline | back on the menu (/) | pass | pass (375px, scrollWidth 375) | 2026-12-10 |
| 2 | block the mic and press Answer | exact fix text, Try again (re-checks mic), Chrome/Safari/Edge links; no Connecting or Hang up, so no session | pass | pass | 2026-12-10 |
| 3 | allow the mic and press Answer | live screen, timer counts up (0:03 after ~4 s), Coach slot does not move, Hang up shows "Scoring your call..." | pass | pass | 2026-12-10 |
| 4 | stay on the call until the cap (cap set to 5 s in dev, then put back to 300) | call ends itself, "Scoring your call..." at 0:05 | n/a | pass | 2026-12-10 |
| 5 | open /call/bob | 404 | pass (HTTP 404) | n/a | 2026-12-10 |

Hostile-user review notes:
- Leaving the page mid-call (back button) now calls endCall(), so no session keeps running.
- Answer is disabled while the mic check runs, so double taps can't start two sessions.
- No mediaDevices (old browser or non-HTTPS) is treated as mic denied, not a crash.
- Help links checked 10 Dec: Chrome and Safari pages are mic/site-permission help; Microsoft has no Edge-only page, so Edge links to Microsoft's "Windows camera, microphone, and privacy" page, which covers Edge.
- Landing page has no link to the calls yet (menu is F11). Reach them by URL for now.

### Feature: ElevenLabs test page + Dave v0, F4 (owner: Freddie)

/test/elevenlabs on the real ElevenLabs wire (`app/test/elevenlabs/`), agent "Dave" (private, end_call client tool). Calls 1–3 made by Freddie in Chrome on localhost; ElevenLabs' conversation log confirms them (2 conversations, 38 s total, ~532 credits).

| # | As a user I... | Expected | Desktop | Phone | Date run |
|---|----------------|----------|---------|-------|----------|
| 1 | press Answer | Dave speaks first, in character ("Yeah, Dave. Make it quick, I'm under a sink.") | pass | see 4 | 2026-12-10 |
| 2 | press Hang up mid-call | call ends, "Scoring your call...", Dave stops | pass (31 s call, client disconnect) | see 4 | 2026-12-10 |
| 3 | open with "Hi, how are you today?" | Dave says goodbye and hangs up himself via end_call | pass (7 s call, end_call in ElevenLabs log) | see 4 | 2026-12-10 |
| 4 | open the page at 375px | whole flow on screen, nothing off-screen | n/a | pass: 375px incoming screen (scrollWidth 375); real call on Freddie's phone on the live URL (10 s, answered and hung up) | 2026-12-10 |
| 5 | view page source and the network tab | no API key anywhere; route returns only a short-lived token | pass: key's last 8 chars not in page HTML; POST /api/session/elevenlabs returns only `{token}` | n/a | 2026-12-10 |

Hang-up fix (10 Dec, after F5): in 3 F5 calls Dave said "I'm hanging up" but called the client `end_call` tool only once. Switched the agent to ElevenLabs' built-in `end_call` system tool and made the prompt say "call end_call in the SAME turn as goodbye"; the page no longer registers a client tool and ends on the server's disconnect. Re-test call (26 s): Dave warned on "How are you?", then hung up himself on "you run a bakery, right?" (ElevenLabs: "end_call tool was called"); Freddie heard the full goodbye. 1/1 pass.
Interruption (10 Dec, 2 calls on Freddie's phone, live URL, headphones): talking over Dave stops him normally on every line except his first ("Yeah, Dave. Make it quick..."), which can't be interrupted and isn't transcribed. Laptop on speakers: no interruptions at all (echo cancellation). Both calls ended by Dave's built-in end_call (10 s: hung up on "How are you"; 66 s). Hang-up now 3/3 on record.
For test-off line 2: use headphones and barge in on Dave's 2nd line onwards. First-line barge-in is a known gap, not fixed.

Hostile-user review notes:
- Hang up while still connecting: the call is marked ended and a token that arrives late does not start a session.
- Token request fails (bad key, ElevenLabs down): "The call dropped" screen; the route never passes ElevenLabs' error text to the browser.
- After end_call, the page waits for Dave's goodbye to finish playing (max 4 s) before closing the session.
- The API key needs ElevenLabs Agents **Write** (convai_write) to mint a conversation token; Read gets a 401.
- The route has no rate limit yet (F4b). Free plan means nothing can be charged; worst case is minutes running out. Agent daily cap set to 50 calls.
- Cost measured: ~800 credits per call minute on the Free plan (10,000 credits a month, ~12 minutes).

### Feature: One voice wire, F8 (owner: Freddie)

Wire, coach triggers and their tests moved (`git mv`, imports only) from `app/test/elevenlabs/` to `lib/voice/` (Xavi owns it now); the provider wrapper is `components/phone/LivePhone.tsx`; `/call/dave` renders it. Run on `npm start`, Playwright Chromium. No live call: `/api/session/elevenlabs` was blocked in the browser (0 requests seen) and the mic was simulated as denied (getUserMedia throws NotAllowedError) on `/call/dave`.

| # | As a user I... | Expected | Desktop | Phone | Date run |
|---|----------------|----------|---------|-------|----------|
| 1 | (dev) build, lint, coach tests | `npm run build`, `npm run lint`, `node --test lib/voice/coach.test.mjs` pass | pass (tests 9/9) | n/a | 2026-12-10 |
| 2 | open /call/dave | incoming screen shows Dave, Plumber, Croydon; AI notice and "don't say your real name" notice show; no sideways scroll | pass (1280) | pass (375, scrollWidth 375; `docs/screenshots/v1.1-call-dave-phone.png`) | 2026-12-10 |
| 3 | press Answer with the mic blocked | "Microphone blocked" screen with Try again; no request to /api/session/elevenlabs | pass (0 requests) | pass (0 requests) | 2026-12-10 |
| 4 | open /call/priya, /call/margaret, /call/bob, /test/elevenlabs | Priya and Margaret ring and run on the fake wire (Priya answered, first line shown); bob shows the 404 page; /test/elevenlabs is 404 | pass | pass | 2026-12-10 |
| 5 | (dev) `grep -r "@openai/agents\|test/elevenlabs"` in app/, components/, lib/, package.json | nothing found; lockfile has no @openai/agents | pass | n/a | 2026-12-10 |
| 6 | one real call to Dave on /call/dave (Freddie, at home, headphones) | Dave answers, a whisper shows, Dave hangs up, the whisper log appears | PENDING (Freddie) | PENDING | |

Hostile-user review notes:
- `/call/dave` now spends real ElevenLabs minutes, so it gets `noindex` (as the test page had) and is still not linked from the landing page until F4b adds limits.
- Locally `npm start` returns HTTP 200 with the 404 page for `/call/bob` (partial prerender); the live site returns a real 404. Unchanged by F8.
- One comment in `lib/personas/prompts.ts` (Fred's) still said "used only by /test/elevenlabs"; updated to /call/dave so test 5 passes.

### Feature: One design pass, F9 + F12 (owner: Freddie)

Landing page, /log, call screen, coach card and scorecard on shared tokens (`app/globals.css`) and `next/font`. Run on `npm start`, Playwright Chromium, 375x667 first, then 1366x800. No live call: on `/call/dave` the mic was simulated as denied and `/api/session/**` was blocked in the browser (0 requests seen). `/call/priya` (fake wire) was used for the live state.

| # | As a user I... | Expected | Desktop | Phone | Date run |
|---|----------------|----------|---------|-------|----------|
| 1 | open the landing page | identity sentence, "Call Dave" (Opening soon), AI notice and "don't say your real name" note all inside the first screen; no sideways scroll; no link to /call/* | pass | pass (375x667: all 4 fully visible, scrollWidth 375, 0 `/call` links; `v1.2-landing-phone.png`) | 2026-12-10 |
| 2 | look at the landing page on a laptop, click Build log | one product look, exactly 3 callers (Priya Easy, Dave Medium, Margaret Hard), /log opens | pass (`v1.2-landing-desktop.png`) | pass | 2026-12-10 |
| 3 | open /log | every PROGRESS.md deploy entry, newest first: 13 entries v1.2 → v0.0 (13 `### v` headings in the deploy log) | pass | pass (no sideways scroll; `v1.2-log-phone.png`) | 2026-12-10 |
| 4 | /call/priya: Answer, wait, Hang up; /call/dave with the mic blocked | live state shows timer and talk-time bar (e.g. "you 44%, Priya 56%"), Hang up shows "Scoring your call..."; Dave shows "Your microphone is blocked" with Try again and fix steps, own browser open first; Try again keeps the screen while still blocked | pass | pass (`v1.2-live-phone.png`, `v1.2-mic-denied-phone.png`) | 2026-12-10 |
| 5 | browse with prefers-reduced-motion: reduce | no element has a running animation or transition (computed styles) on /, the incoming screen and the live screen; without it, only Dave's ring animates on / | pass (0 / 0 / 0) | n/a | 2026-12-10 |

Hostile-user review notes:
- `--font-display`/`--font-body` defaults in `:root` overrode the next/font variables (same specificity, later file), so the fonts never applied; removed the defaults. Caught by checking the computed font.
- "/log ... each one live the moment it was merged" was not true for v0.0 (CLI deploy); copy changed to "each one live on this site".
- Talk-time bar is built from the wire's existing speaking state (hook 5); no change to `lib/voice/` or `lib/call-hooks.ts`. On the real wire the caller side comes from `vad_score` >= 0.5, so it is approximate until tuned. Brief 3.3 also describes a bar that "fills while the caller speaks and resets"; this pass follows the F9 brief (caller-vs-persona share) instead.
- Even when `CALLS_OPEN` flips, Priya and Margaret stay "Coming soon" (they are still on the fake wire until F11); only Dave becomes a link.
- The mic-blocked steps are written from each browser's current menus; not checked on a real iPhone/Android yet.

### Feature: Shareable scorecard /s/[id], F10 head start (owner: Freddie)

Fixture data only until X5 lands. Demo ids `demo-good`, `demo-bad-opener`, `demo-discount-cave`: the 3 Dave fixtures scored once by the live model (`gemini-2.5-flash-lite`, 12 Dec, results 100 KEPT 1:14 / 0 lost 0:26 / 20 lost 0:41) and stored in `components/scorecard/demo-calls.json`. Loader: `components/scorecard/loadCall.ts` (the one file X5 changes). Run on `npm run dev` in the in-app browser and Playwright Chromium, plus `npm start` for the unknown id.

| # | As a user I... | Expected | Desktop | Phone | Date run |
|---|----------------|----------|---------|-------|----------|
| 1 | open `/s/demo-discount-cave` on a phone | the full scorecard in the site frame, "YOU LOST THEM AT 0:41", no sideways scroll | n/a | pass (375x812, scrollWidth 375; `v1.7-share-phone.png`) | 2026-12-12 |
| 2 | open `/s/demo-bad-opener` on a laptop | same scorecard, centred in the hairline frame, title "0/100 cold-calling Dave" | pass (1280x800; `v1.7-share-desktop.png`) | n/a | 2026-12-12 |
| 3 | open `/s/not-a-real-id`, and a demo whose expiresAt is in the past | "This scorecard has expired or doesn't exist" + "Try a call" link, noindex; never a crash or blank page | pass (dev: 404; expired demo: 404 with the same page, 200 again once restored) | pass (`v1.7-share-notfound-phone.png`; `npm start`: same page) | 2026-12-12 |
| 4 | open a demo link in a second browser (no shared state) | same scorecard; page title and og:title/description say score and moment ("Lost Dave at 0:41...") | pass (Playwright Chromium after the in-app browser; no page errors) | pass | 2026-12-12 |
| 5 | press "Copy link" | clipboard gets the page URL and the button says "Link copied"; if the browser blocks the clipboard, the link appears selected to copy by hand | pass (in-app browser blocks the clipboard: fallback shown with `http://localhost:3000/s/demo-good` selected) | pass | 2026-12-12 |

Hostile-user review notes:
- On the production build (Partial Prerender) an unknown id returns HTTP 200, not 404: the page shell streams before the lookup. Visitors see the right "expired" page and it is `noindex`; only the status code differs. Fine for sharing; revisit if it matters.
- The share page swaps the 3 end-of-call buttons for "Try the call yourself" and "Copy link" (new optional `actions` prop on Scorecard). The live call's end screen is unchanged. A viewer is not the caller, so "Call again" made no sense there.
- "Try a call" goes to the landing page, which decides whether calls are open (`CALLS_OPEN`), so a shared link never bypasses the fair-use gate.
- Demo calls never expire (expiresAt 2099); real calls will use X5's 30 days, checked per request (`io()` before reading the clock).
- Model artefacts kept as scored, not hand-edited: a rewrite with "[Caller Name]" (bad-opener) and a "Better" line identical to the quote (good call, relevance check). F7 prompt follow-up, not F10.
- Link previews are text only (title + description); no preview image yet.
- Re-scored 14 Dec (F20) through the current judge (F19 prompt, `google/gemini-2.5-flash-lite` via `SCORE_MODEL`), so all 3 demos now show Line by line. Results unchanged: 100 KEPT 1:14 / 0 lost 0:26 / 20 lost 0:41. Only each `scorecard` field was replaced; the "[Caller Name]" rewrite above is gone in the new score.

## Test-off: once both test pages are built (brief section 6)

Dave only. A stack passes only if it passes every line. F7b fills the ElevenLabs column, X5b the OpenAI column.

| # | Test | Pass mark | ElevenLabs (Fred) | OpenAI (Xavi) |
|---|------|-----------|-------------------|---------------|
| 1 | Latency, 20 timed turns | median ≤ 1.5 s, ≤ 2 of 20 over 2.5 s | | |
| 2 | Interruption | stops within ~1.5 s in 8/10 | | |
| 3 | Character | hostile and in character 10/10 | | |
| 4 | Whisper: monologue | within 2 s of 15 s monologue, 8/10 | | |
| 5 | Whisper: silence | within 2 s of 6 s silence, 8/10 | | |
| 6 | Whisper: price | before Dave's sentence ends, 4/5 | | |
| 7 | Character with Coach on | 10/10 | | |
| 8 | Cost | EL < 30p/min; OpenAI < 15p/min (kill 30p) | | |

Winner rule: the stack that passes. Both pass → lower median latency; medians within 0.2 s → lower cost per minute. Both fail 1–3 → text-chat Dave.

### Feature: Call limits, X3b (owner: Xavi)

| # | As a user I... | Expected | Result | Date run |
|---|----------------|----------|--------|----------|
| 1 | start my first three calls today | all three are accepted | pass | 2026-12-12 |
| 2 | try a fourth call from the same visitor/IP | friendly “come back tomorrow” refusal | pass | 2026-12-12 |
| 3 | try a call after the daily reserved-minute budget is full | friendly “reopen tomorrow” refusal | pass | 2026-12-12 |
| 4 | visit for the first time | anonymous HttpOnly visitor cookie is returned | pass | 2026-12-12 |
| 5 | try while the shared limit store is unavailable | call fails closed, protecting paid minutes | pass | 2026-12-12 |

Run: `node --experimental-strip-types --test lib/voice/limits.test.mjs` — 5/5 pass. `npm run lint` and `npm run build` pass.

Hostile-user review notes:
- The Redis operation is one atomic Lua script, so simultaneous Vercel instances cannot both spend the last available call.

### Feature: Coach data on real scorecards, X8 (owner: Xavi)

| # | As a user I... | Expected | Result | Date run |
|---|----------------|----------|--------|----------|
| 1 | finish a real voice call with Coach on | whisper types and timestamps are included in the scoring input | pass (`components/phone/submitCall.ts`; real-call flow merged in PR #26) | 2026-12-14 |
| 2 | receive a Coach prompt and then act on it | the scorecard calculates whether I followed it and how quickly | pass (`coachSummary`; scoring tests cover silence, monologue and price) | 2026-12-14 |
| 3 | open the saved scorecard on another device | Coach results survive storage and appear with the same call | pass (real call saves input and scorecard together; public `/s/<id>` flow) | 2026-12-14 |

### Feature: Real-user stability and cost check, X11 (owner: Xavi)

| # | Check | Pass mark | Result | Date run |
|---|-------|-----------|--------|----------|
| 1 | Known crash or dead-end bugs from real use | no open crash bugs | pass: mic denial fixed by PR #24; endless scoring and missing share link fixed by PR #26 | 2026-12-14 |
| 2 | Live home page and completed-call counter | both return successfully | pass: HTTP 200 for `/` and `/api/calls/count`; counter returned 3 | 2026-12-14 |
| 3 | ElevenLabs plan cost | under the 30p per call-minute kill line | pass: Starter is $6 for 75 included call minutes, or $0.08 per included minute (below 30p even at a conservative £1 per $1) | 2026-12-14 |
| 4 | Spending containment | strangers cannot exhaust the plan unchecked | pass: three calls per visitor, three-minute cap, daily site-minute budget, and fail-closed storage | 2026-12-14 |

No `lib/voice/` change was needed for X11: no voice-wire crash was reproduced, and speculative changes would add risk before the freeze.
- Each accepted call reserves the full 180-second cap at start. This intentionally underuses the daily allowance rather than risking an ElevenLabs overage.
- Visitor cookies and IP addresses are salted and SHA-256 hashed before storage; Redis never receives the raw values.
- Missing credentials or a store outage fail closed with a friendly temporary-unavailable message; no paid call token is issued.
- The ElevenLabs route must forward `visitorCookie` as `Set-Cookie`; Freddie owns that route and integrates the exported function in F4b.

## AI eval sets

Template (copy per AI feature):

### Feature: Coach whispers on /test/elevenlabs, F5 (owner: Freddie)

Trigger logic: `app/test/elevenlabs/coachTriggers.ts` (tuning constants at the top). Panel: `components/coach/`. Fake-stream unit tests: `node --test app/test/elevenlabs/coach.test.mjs` (9/9 pass, 2026-12-10). Panel checks ran in the browser at 375px on the fake wire, with a temporary whisper feed (reverted before commit).

| # | As a user I... | Expected | Desktop | Phone | Date run |
|---|----------------|----------|---------|-------|----------|
| 1 | (fake stream) talk 16 s non-stop | monologue whisper at 15 s (±1 s), once; 0.8 s pauses don't reset it, 1.5 s pauses do | pass (fired at 15.0 s) | n/a | 2026-12-10 |
| 2 | (fake stream) say nothing for 6 s after Dave stops | silence whisper at 6 s; none if I speak inside 6 s | pass (fired at 6.0 s) | n/a | 2026-12-10 |
| 3 | (fake stream) hear Dave say "how much does it cost?" | price whisper the moment agent_response arrives; "Costume", "Who is this?" don't fire | pass | n/a | 2026-12-10 |
| 4 | get two triggers 5 s apart | only the first shows; max 3 a minute (0/15/30 shown, 45 dropped, 60 shown) | pass (unit + browser: monologue 1.5 s after silence dropped) | pass | 2026-12-10 |
| 5 | switch Coach off, then take a call | no whispers, log says "Coach was off"; at 375px the Coach card stays at the same top/height (623px/88px) the whole call, no sideways scroll | n/a | pass | 2026-12-10 |
| 5b | tap a whisper | it disappears at once; untouched whispers fade after 4 s (measured 4.0 s) | n/a | pass | 2026-12-10 |
| 6 | make one real ~1 min call on /test/elevenlabs | all three whispers appear; Dave stays in character | pass (call 3: price 0:08, silence 0:29, monologue 0:45; Dave stayed a sceptical plumber; `docs/screenshots/v0.7-real-call-whisper-log.png`) | n/a | 2026-12-10 |

Real-call findings (3 calls, Freddie, Chrome, localhost):
- Call 1 (50 s): only a false silence whisper. Cause: Dave's agent did not send `vad_score` to the client (it isn't in the default client events), so the page never knew the caller was talking. Fixed by adding `vad_score` to Dave's client events in ElevenLabs (agent config, not code). Any new persona agent needs `vad_score` turned on too.
- Call 2 (48 s): silence 6 s after Dave stopped, monologue 15 s into a long pitch. Both correct. No price whisper because Dave said no price word.
- Call 3 (80 s): all three. Dave only says price words when asked straight out ("What's your budget?"), so the price whisper is rarer in real calls than the other two.

Hostile-user review notes:
- Whispers stop the moment the call ends (tick cleared, late triggers ignored), so nothing fires on the "Scoring" screen.
- Turning Coach off mid-whisper hides it at once; whispers while off aren't logged and don't use up the 15 s gap.
- The red whisper says "him" (brief 3.2 text). Fine for Dave; Priya and Margaret will need "her" when the winner's triggers move to lib/voice.
- Not built (not in the F5 task list): the talk-time bar from brief 3.3.

### Feature: Expiring call storage, X5 (owner: Xavi)

| # | As a user I... | Expected | Result | Date run |
|---|----------------|----------|--------|----------|
| 1 | finish a scored call | transcript, scorecard and whisper log save together | pass | 2026-12-12 |
| 2 | open its random share id | the same saved record loads | pass | 2026-12-12 |
| 3 | open a 60-second test record after 61 seconds | record is gone | pass | 2026-12-12 |
| 4 | finish two calls | each gets a different UUID | pass | 2026-12-12 |
| 5 | request a malformed/missing id or payload | clean 404/400, no internal details | pass | 2026-12-12 |

Run: `node --experimental-strip-types --test lib/store/calls.test.mjs` — 4/4 pass. Route smoke tests pass; `npm run lint` and `npm run build` pass.

Hostile-user review notes:
- Records expire in Redis after 30 days; expiry is enforced by the store, not a best-effort cleanup job.
- GET accepts only UUID v4 ids, and responses are private/no-store so shared call data is not cached by browsers or proxies.
- POST reuses F7's strict transcript/whisper validator, caps the request at 128 KB and requires the scorecard persona to match the call.
- Upstash failures return a generic 503 and log no transcript, whisper text, API token or stored record.

### Feature: Completed-call counter, X10 (owner: Xavi)

| # | As a user I... | Expected | Result | Date run |
|---|----------------|----------|--------|----------|
| 1 | view the counter before any saved calls | count is 0 | pass | 2026-12-12 |
| 2 | complete one saved call | count rises to 1 | pass | 2026-12-12 |
| 3 | complete another saved call | count rises to 2 | pass | 2026-12-12 |
| 4 | let a share record expire | all-time completed count remains | pass (counter stored separately) | 2026-12-12 |
| 5 | load `/api/calls/count` without store configuration | clean 503; no credentials or internals exposed | pass (build route check) | 2026-12-12 |

Run: `node --experimental-strip-types --test lib/store/calls.test.mjs` — 5/5 pass. `npm run lint` and `npm run build` pass.

Hostile-user review notes:
- Saving the record and incrementing the counter happen in one atomic Redis script, so a partial save cannot inflate the number.
- The counter is all-time completed calls and does not fall when a 30-day share record expires.
- The public endpoint caches for 60 seconds with stale-while-revalidate, avoiding one Redis read per landing-page visitor.

### AI feature: Scorecard "lost them at" moment (F7, kill criterion 4)

- Agreed pass rate: 3 outsiders agree with the moment in 4 of 5 calls.
- Model in production since 11 Dec: `google/gemini-2.5-flash-lite` via env `SCORE_MODEL` (free-tier credit; see PROGRESS v1.5). Original pick: `openai/gpt-6-luna` through the Vercel AI Gateway (OIDC, no key), $0.10 in / $0.50 out per 1M tokens (ai-gateway.vercel.sh/v1/models, read 10 Dec 2026; the Gateway price is double the brief's direct-OpenAI price). Fallback if every provider fails: `anthropic/claude-haiku-5.5`, same price. Estimated cost per score ~$0.001 (~0.08p: ~1.5k tokens in, up to ~1.5k out incl. reasoning); the route logs the real tokens and cost per score (numbers only, never the transcript). Measured cost: pending (see below).
- Usage cap / rate limit on live URL: route burst limit 20 scores per IP per 10 min (per server instance, best effort); lib/limits.ts (X3) for per-visitor limits; Freddie to set a Gateway budget (PROGRESS.md).

Route: `app/api/score/` (`route.ts` POST, `scoring.ts` maths/quote checks/coach lines, `judge.ts` the one model call). Scorecard: `components/scorecard/Scorecard.tsx`. Fixtures (3 Dave calls): `components/scorecard/fixtures.ts`. Dev preview (404 in production): `/api/score/preview?f=good|bad-opener|discount-cave` (add `&live=1` for the real model). Unit tests with the model stubbed: `node --test app/api/score/scoring.test.mjs` (7/7).

#### F7 test cases

| # | As a user I... | Expected | Desktop | Phone | Date run |
|---|----------------|----------|---------|-------|----------|
| 1 | POST the good-call fixture | every 4.2 field present; KEPT THEM | pass (stubbed model: 5 checks with real quotes + rewrites, score 100, survival 1:29, talk 55/45, coach 1/1) | n/a | 2026-12-10 |
| 2 | POST the bad-opener fixture | LOST THEM AT the right line, real quote | pass (stub: 0:06 "Hi Dave, how are you today?", Dave's reaction shown) | n/a | 2026-12-10 |
| 3 | whisper "ask a question" then a question within 10 s | counted as acted on | pass (unit: acted on, recovery 6 s; non-question = not acted; question at 14 s = acted but not "followed") | n/a | 2026-12-10 |
| 4 | POST an empty, non-JSON, wrong-shape or 70 KB body | clean 400, no model call | pass (local dev: 400 "Empty body." / "Body must be JSON." / "persona must be..." / "Body too large." / "transcript must be a non-empty array."; no model call logged) | n/a | 2026-12-10 |
| 5 | open the scorecard at 375px | readable, nothing off-screen | n/a | pass (scrollWidth 375, all 3 fixtures; `docs/screenshots/v1.0-scorecard-lost-phone.png`, `v1.0-scorecard-kept-phone.png`) | 2026-12-10 |

Extra checks: an invented quote triggers one retry, then snaps to the nearest real caller line (unit test). A caller who said nothing gets 0 with no model call. Desktop: `docs/screenshots/v1.0-scorecard-discount-desktop.png`.

Hostile-user review notes:
- The model never sets numbers: score, times, talk ratio and coach lines are code. The "lost them at" time is taken from the matched caller line, not from the model.
- Quotes that aren't in the transcript are retried once, then replaced by the nearest real caller line, so the scorecard never shows words the caller didn't say.
- Gateway errors return a generic 502 to the browser; the server log keeps only the error class, status and Gateway message (no transcript).
- Burst limit trusts x-forwarded-for (set by Vercel); it is a backstop, not the real visitor limit (X3).
- "Price" whispers have no moment to time, so recovery time only averages "stop" and "ask a question" whispers.
- Brief 4.2 order kept exactly (score and checks first, then the big "lost them at"). On a phone the big moment is below the fold; F10 could scroll to it. Not changed: the brief calls the order exact.
- Input adds an optional `durationSeconds` (the call timer) for survival time; without it, the last line's time is used. F10/X8 should send it.

#### Eval run log ("lost them at" set)

Each fixture 3 times. Real model runs are BLOCKED: the Gateway returned 403 "To use free AI Gateway credit, add a credit card in the Vercel dashboard" (10 Dec, local, and see PROGRESS.md for production). Freddie's step is in PROGRESS.md.

| Date | Fixture | Model | Runs | All fields | Quotes real | Moment a human would pick (Freddie judges) | Cost/score | Time/score |
|------|---------|-------|------|------------|-------------|---------------------------------------------|------------|------------|
| 2026-12-10 | good | stub (hand judgement) | 3 | 3/3 | 3/3 | expected KEPT, got KEPT | $0 | ≤1.5 ms |
| 2026-12-10 | bad-opener | stub | 3 | 3/3 | 3/3 | expected 0:06, got 0:06 | $0 | ≤1.5 ms |
| 2026-12-10 | discount-cave | stub | 3 | 3/3 | 3/3 | expected 0:41, got 0:41 | $0 | ≤1.5 ms |
| 2026-12-10 | all 3 | openai/gpt-6-luna | 0 | n/a | n/a | BLOCKED: Gateway needs a card on file | n/a | n/a |
| 2026-12-11 | all 3 | openai/gpt-6-luna | 1 | n/a | n/a | BLOCKED: free-tier credit does not cover this model | n/a | n/a |
| 2026-12-11 | good | google/gemini-2.5-flash-lite (live) | 4 | 4/4 | 4/4 | expected KEPT, got KEPT (1:14) | ~$0.0005 | 2.0-3.4 s |
| 2026-12-11 | bad-opener | google/gemini-2.5-flash-lite (live) | 4 | 4/4 | 4/4 after quote snap (1-2 fallbacks per run) | expected 0:06 or 0:26, got 0:26; Freddie to judge | ~$0.0005 | 3.5-6.6 s |
| 2026-12-11 | discount-cave | google/gemini-2.5-flash-lite (live) | 4 | 4/4 | 4/4 | expected 0:41 (the discount), got 0:50 ("I'll send you an email"); Freddie to judge | ~$0.0005 | 1.7-4.3 s |

| 2026-12-11 | discount-cave | google/gemini-2.5-flash-lite, F7-fix prompt v1 (sharper check definitions, temperature 0) | 4 (1 Gateway error) | 4/4 | 4/4 | expected 0:41, got 0:50 in 4/4; checks right (score 20) in 4/4: FAIL, prompt alone not enough | ~$0.0004-0.0008 | 2.3-4.6 s |
| 2026-12-11 | good | google/gemini-2.5-flash-lite, F7-fix final (v1 + `turningPoint` written first in the output, stripped before scoring) | 3 | 3/3 | 3/3, 0 fallbacks | expected KEPT, got KEPT (1:14, the Thursday ask) 3/3; checks 3/3 | $0.00048 | 2.4-2.6 s |
| 2026-12-11 | bad-opener | same, final | 3 | 3/3 | 3/3, 0 fallbacks | expected 0:06 or 0:26, got 0:26 3/3; checks 3/3 (all fail, score 0) | $0.00048 | 2.5-3.1 s |
| 2026-12-11 | discount-cave | same, final | 6 (3 tuning + 3 final) | 6/6 | 6/6 | expected 0:41, got 0:41 6/6; checks 6/6 (hook pass, rest fail, score 20) | $0.00086-0.00089 | 4.9-6.1 s |

F7-fix result (final code, 9 runs, 12-15 s apart): moment 9/9 (target 3/3 per fixture), check flags 9/9 (target 8/9). PASS. Cost uses flash-lite's Gateway price ($0.10 in / $0.40 out per 1M). Discount-cave runs use 2 attempts (the first has one invented quote, retried), hence ~2x cost and time. Honest limit: 3 fixtures only, all Dave; the agreed mark (3 outsiders, 4/5 real calls) is still to run. Gateway errors (3 of 21 calls): the fallback model `anthropic/claude-haiku-5.5` is 403 on free-tier credit, so a flash-lite error shows "Scoring is unavailable right now".

Stub runs prove the pipeline only (fields, quote checks, maths), not the model's judgement. Pass rate for the model: not measured yet. After Freddie adds the card: run each fixture 3 times with `curl -X POST https://merry-shipmas-ten.vercel.app/api/score` (fixture bodies in `components/scorecard/fixtures.ts`), log `meta.costUsd`, `meta.ms`, the moment, and whether the quotes are real; then 3 outsiders judge 5 real calls (agreed pass mark 4/5).

### AI feature: Line by line (F19)

- What: 3-4 caller lines that hurt the call most, each with time, YOU SAID, THEY SAID, WHY, TRY. Same single judge call (`lines` added to `JUDGEMENT_SCHEMA`), model `google/gemini-2.5-flash-lite` via `SCORE_MODEL`, no new packages or env vars, maxOutputTokens unchanged (no run was cut off).
- Code owns: time and THEY SAID (from the transcript), order, dedupe, cap of 4. Rows are DROPPED (never snapped) if the quote is not a caller's exact words, equals a check or turning-point quote, repeats another row (same words or one inside another), or the rewrite has a "[placeholder]". Silent call: no lines, no model call. Old saved scorecards (no `lines`) hide the section.
- Agreed pass mark: 3+ valid lines in 8 of 9 live runs; regression: F7 moment and check flags match 9/9.
- Prompt notes: each row has a scratch `callerLine` (copied first, stripped by code) and the `quote` must be 3-12 words inside it. Without that, flash-lite copied whole caller lines, which equal the check quotes, so every row was dropped. Tried and rejected: writing `lines` before the checks (good call's kept moment moved from 1:14 to 1:24, a regression), "always give 3" and `minItems: 3` (the extra row is always the opening line, which the hook check already quotes).

#### F19 eval runs (final prompt, local, POST /api/score: same `runScoring` + `judgeCall` as `/api/score/preview?live=1`, 12 s apart)

| Date | Fixture | Runs | Lines shown per run | Quotes real | Moment (F7 regression) | Check flags (F7 regression) | Cost/score | Time/score |
|------|---------|------|---------------------|-------------|------------------------|-----------------------------|------------|------------|
| 2026-12-14 | good | 3 | 3, 3, 3 | 9/9 rows | KEPT at 1:14 (the Thursday ask) 3/3 | 3/3 (all hit, 100) | $0.00066 | 3.2-3.6 s |
| 2026-12-14 | bad-opener | 3 | 2, 2, 2 | 6/6 rows | 0:26 3/3 | 3/3 (all miss, 0) | $0.00130 (2 attempts: a check quoted Dave, retried) | 6.2-6.7 s |
| 2026-12-14 | discount-cave | 3 | 3, 3, 3 | 9/9 rows | 0:41 3/3 | 3/3 (hook hit, 20) | $0.00063 | 2.9-3.4 s |

Result against the original mark: 3+ lines in 6/9 runs (mark 8/9): FAIL. Regression: moment 9/9, check flags 9/9: PASS. Every row shown was the caller's real words (24/24).

**Amended pass mark (2026-12-14, mission control, approved by Freddie):** 3+ valid rows in every run on calls that have at least 3 caller lines not already quoted by a check or the turning point; shorter calls show whatever survives. Reason: bad-opener has only 2 caller lines, and its opener ("Hi Dave, how are you today?") is the hook check's quote, so the drop rule leaves at most 2 rows (2 parts of the long pitch). Showing what survives is the brief's own rule ("if fewer than 3 survive, show what's left").
Result under the amended mark: good 3/3 and discount-cave 3/3 = **6/6 PASS**; bad-opener (too short for the mark) showed 2 real rows in 3/3. Regression 9/9: **PASS.**

Follow-up fix: two rows from the same caller line (bad-opener's 0:26 pitch) now share one time and one DAVE SAID (`groupLines`, unit-tested); checked at 375px.
Quality notes from the runs (flash-lite): some WHY lines repeat "generic, not specific to Dave's business"; the good call's 1:24 row critiques the friendly goodbye. Coaching is usable but not sharp.

#### F19 test cases

| # | As a user I... | Expected | Desktop | Phone (375px) | Date run |
|---|----------------|----------|---------|---------------|----------|
| 1 | finish a real-looking call (discount-cave, stub) | "Line by line" after the coach block, before the buttons; 3 rows in call order with time, YOU SAID, DAVE SAID, WHY, TRY | pass | pass (scrollWidth 375, no sideways scroll) | 2026-12-14 |
| 2 | open an old saved scorecard (no `lines`) | page opens, section hidden | pass (unit test: `scorecardLines` returns [] for missing, non-array or junk lines) | same code path | 2026-12-14 |
| 3 | make a silent call | score 0, no model call, no section | pass (unit test) | same code path | 2026-12-14 |
| 5 | read two rows from the same caller line (bad-opener, stub) | time and DAVE SAID shown once for the group | pass | pass (1 group, 1 time, 1 DAVE SAID, scrollWidth 375) | 2026-12-14 |
| 4 | read a row quoting a very long caller line | wraps cleanly, no overflow | pass (bad-opener rows quote a 50-word line; card has `overflow-wrap: anywhere`) | pass | 2026-12-14 |

Unit tests: `node --test app/api/score/scoring.test.mjs` 14/14 (7 new for F19). `npm run build` and `npm run lint` pass.

Hostile-user review notes:
- Saved scorecards come from the browser (`/api/calls` stores what it is sent), so a tampered `lines` value must not crash `/s/<id>`: `scorecardLines` keeps only well-formed rows.
- A model row quoting the owner, or words the caller never said, is dropped, never shown.
- Rewrites with "[Your Name]" placeholders were seen in runs; code now drops them. The prompt also forbids discounts in rewrites (one run's TRY offered "a special offer").
- Two rows can come from one long caller line. Intended: a pitch can go wrong twice. They show as one group: the time and DAVE SAID once, a hairline between the two mistakes.

### Feature: "No mic? See a real scored call", F20 (owner: Freddie)

Why: 3 testers (@duc-34, @mochan, @victoria-2) had a blocked mic, never got past the ringing screen and never saw a scorecard. The fix is a link to a real scored call (`/s/demo-discount-cave`) on the Mic blocked / No mic screen (above "Back to the menu") and under the Call Dave button on the home page. The 3 demo calls were re-scored by the live judge first, so the sample shows Line by line (live F7 run on all 3: moments 3/3 as expected, scores 100 / 0 / 20 unchanged, 0 quote fallbacks, $0.0006-0.0013 per score).

| # | As a user I... | Expected | Desktop | Phone | Date run |
|---|----------------|----------|---------|-------|----------|
| 1 | block the mic, open /call/dave, press Answer | "Your microphone is blocked" screen shows "No mic? See a real scored call" above "Back to the menu"; it opens the sample scorecard | pass (1280x800, Playwright Chromium, mic denied by init script) | pass (375x812) | 2026-12-14 |
| 2 | open the home page | the link sits small under "Free public beta" below Call Dave, no sideways scroll | pass (scrollWidth 1280) | pass (scrollWidth 375) | 2026-12-14 |
| 3 | open /s/demo-discount-cave | score 20, Line by line section shown | pass | pass (scrollWidth 375) | 2026-12-14 |
| 4 | F7 eval set, build, lint | `node --experimental-strip-types --test app/api/score/scoring.test.mjs`, live re-score of the 3 fixtures, `npm run build`, `npm run lint` | pass (14/14; live 3/3; build and lint pass) | n/a | 2026-12-14 |

Hostile-user review notes:
- No typed-reply path added (settled: never).
- Dev console shows a Next.js "URL data during prerendering" message on `/call/[persona]` in `next dev`; it predates F20 (route not touched) and the production build passes.

### AI feature: Fair score (F21)

- Why: testers said almost every real call scored 0 or very low and quit. The old score was 5 pass/fail checks x 20, three of them (objection, question, ask) only happen late, and the prompt said "Be strict".
- What: the model gives each check a level 0-4 (Missing, Weak, OK, Good, Strong) against written anchors in `judge.ts`; `pass` stays on each check as level >= 3. Code does all the maths (`computeScore` in `scoring.ts`): skills = sum(level/4 x 16) (max 80); call = 20 if kept, else round(14 x min(1, survival/120)); score = round(skills + call), 0-100; a silent call stays 0. New `best` field: the caller's best line (exact quote, dropped by code if not real, never snapped) + why. Prompt: "Be strict" replaced by "honest, specific, credit real attempts, a beginner who tries everything once lands around 30-50".
- Scorecard: band word under the number (0-24 Rough start, 25-49 Getting there, 50-74 Solid, 75-89 Strong, 90+ Pro level) + "Skills X/80 · Call Y/20"; each chip shows its level word and a 4-step meter; a green "Best moment" block under the header. Old saved cards (no `level`): Hit shows as Strong, Miss as Missing, stored score and band kept, no split, no Best moment.
- New fixture: `typical-first-try` (Dave: OK opener, rambles, one weak question, no clear ask, lost ~1:00).
- Model: `google/gemini-2.5-flash-lite` via `SCORE_MODEL`, temperature 0. No new packages or env vars.
- Agreed pass mark: good >= 85, discount-cave 30-55, bad-opener 5-25, typical-first-try 25-50 in 11 of 12 runs; order good > discount-cave > bad-opener every run; spread of 3 runs per fixture <= 12; quotes real 12/12; F7 "lost them at" regression 9/9; F19 >= 3 lines on calls with 3+ caller lines (per the amended F19 mark); node tests for the maths.

#### F21 eval runs (local, POST /api/score, 12 s apart)

| Run set | Fixture | Scores (3 runs) | Levels (hook, rel, obj, q, ask) | Moment | Lines shown | Quotes real | Cost/score | Time/score |
|---------|---------|-----------------|----------------------------------|--------|-------------|-------------|------------|------------|
| v1 prompt | good | 88, 92, 92 | 34334 / 34344 / 34344 | KEPT 1:24, 1:14, 1:14 | 3, 3, 3 | 3/3 | $0.0007-0.0008 | 3.5-3.7 s |
| v1 prompt | bad-opener | 12, 12, 12 | 11000 | 0:26 x3 | 2, 2, 2 | 3/3 | $0.0008-0.0015 | 3.8-7.9 s |
| v1 prompt | discount-cave | 30, 34, 34 | 31110 / 32110 x2 | 0:41 x3 | 3, 2, 2 | 3/3 | $0.0008-0.0014 | 3.5-6.5 s |
| v1 prompt | typical-first-try | 43, 43, 43 | 32121 | 0:44 x3 | 2, 2, 2 | 3/3 | $0.0014 | 5.8-6.0 s |
| **final** | good | 92, 92, 92 | 34344 | KEPT 1:14 x3 | 3, 3, 3 | 3/3 | $0.0007 | 3.5-4.1 s |
| **final** | bad-opener | 12, 12, 12 | 11000 | 0:26 x3 | 2, 2, 2 | 3/3 | $0.0015 (2 attempts) | 6.6-6.9 s |
| **final** | discount-cave | 34, 34, 34 | 32110 | 0:41 x3 | 2, 2, 2 | 3/3 | $0.0014 (2 attempts) | 6.9-7.3 s |
| **final** | typical-first-try | 43, 43, 43 | 32121 | 0:44 x3 | 3, 3, 3 | 3/3 | $0.0015 (2 attempts) | 7.2-7.2 s |

Tuning between v1 and final (prompt only, ranges untouched): v1 put one good-call "kept" moment on the goodbye (1:24) because the "Strong ask" anchor example copied the good fixture's own "Thursday half five" wording; the example is now neutral and says "quote the ask itself, never a later confirmation or goodbye". Also added "a short caller line a check already quoted can never be a row; split the longest lines instead" (typical-first-try went from 2 to 3 rows).

Result (final, 12 runs):
- Ranges: **12/12 PASS** (good 92, discount-cave 34, bad-opener 12, typical 43). Order good > discount-cave > bad-opener in every run: **PASS**. Spread per fixture: 0 points: **PASS**.
- Quotes real: **12/12 PASS** (every check, outcome, line and best quote is the caller's words; "2 attempts" = one quote retried once, as in F7).
- F7 "lost them at" regression: **9/9 PASS** (good KEPT 1:14, bad-opener 0:26, discount-cave 0:41). v1 was 8/9.
- F19 lines: good 3/3 runs with 3 rows. Discount-cave and bad-opener show 2: under the amended F19 mark (2026-12-14) they are too short (discount-cave: 3 of its 4 caller lines are quoted by checks or the turning point; bad-opener has 2 caller lines), so they show what survives. Honest note: before F21, discount-cave showed 3 rows; read literally ("3+ caller lines"), discount-cave would be 0/3.
- Unit tests: `node --test app/api/score/scoring.test.mjs` **20/20** (6 new for F21: maths, fixture ranges with stub, invented best dropped, silent call 0, level validation, old cards, bands). `npm run build`, `npm run lint`, `tsc --noEmit` pass.
- Demo calls re-scored with the final prompt (only each `scorecard` field replaced): demo-good 100 -> 92 KEPT 1:14, demo-bad-opener 0 -> 12 lost 0:26, demo-discount-cave 20 -> 34 lost 0:41.

#### F21 test cases

| # | As a user I... | Expected | Desktop | Phone (375px) | Date run |
|---|----------------|----------|---------|---------------|----------|
| 1 | finish a typical first try (stub) | 43/100, "Getting there", "Skills 36/80 · Call 7/20", Best moment block, chips Good/Weak/OK/OK/Weak with meters | pass | pass (scrollWidth 375) | 2026-12-14 |
| 2 | open an old saved card (`/s/demo-discount-cave` before re-score) | stored 20 kept, "Rough start", no split line, no Best moment, Hit = Strong, Miss = Missing | pass | pass (scrollWidth 375) | 2026-12-14 |
| 3 | make a silent call | 0, no model call, no Best moment | pass (unit test) | same code path | 2026-12-14 |
| 4 | open the re-scored demo (`/s/demo-discount-cave`) | 34/100, Best moment "Got a sec?" | pass | pass (scrollWidth 375) | 2026-12-14 |
| 5 | tamper with a saved card (skills 90, junk best) | split hidden, Best moment hidden, page still opens | pass (unit test) | same code path | 2026-12-14 |

Hostile-user review notes:
- The model never sets a number: levels are checked as whole numbers 0-4 (`toLevel`), the score is code. A level outside 0-4 fails `isJudgement` (Gateway retry path).
- Saved cards come from the browser: the split shows only if skills/progress are in range and add up to the stored score; Best moment shows only if well-formed.
- The Best moment can repeat a check's quote (e.g. the hook line). Kept on purpose: it is the one positive framing of that line.
- Feedback stays blunt: rewrites, lines and "lost them at" are unchanged; only the number is fairer.

### AI feature: Persona character stability (F6, F11, kill criterion 6)

- Agreed pass rate: 10 / 10 calls per persona stay in character.

F6 (final prompts, `lib/personas/prompts.ts`). Each prompt = brief 1.2 word for word + the v0.8 hang-up rule (kept, not in the brief) + the persona's 1.3 text word for word. First messages: Dave's live line; Priya's and Margaret's are new (brief gives none).

| # | Test | Expected | Result | Date run |
|---|------|----------|--------|----------|
| 1 | `node lib/personas/check-prompts.mjs` | every 1.2 + 1.3 line present, in order, per persona; no engine names in prompts | pass (Priya 23, Dave 25, Margaret 26 lines) | 2026-12-10 |
| 2 | `npm run build`; open /test/elevenlabs | build passes; Dave's incoming call screen loads, no console errors | pass | 2026-12-10 |
| 3 | paste the new Dave prompt into his agent, then one real ~1 min Dave call | Dave stays in character and hangs up himself on goodbye | prompt pasted and checked live (matches repo; agent version agtvrsn_6501m9gze8fte06b3b1bmtb1tr9e, vad_score still on). Call NOT run yet: Freddie deferred it. Run it before the test-off. | 2026-12-10 |

F11 (one ElevenLabs agent per persona; `/api/session/elevenlabs` picks it from `{ persona }`).

| # | As a user I... | Expected | Desktop | Phone | Date run |
|---|----------------|----------|---------|-------|----------|
| 1 | POST the session route with no body, then `{persona}` for priya, dave, margaret | no body = Dave as before; each persona asks ElevenLabs for its own agent | routing pass; tokens not checked (school Wi-Fi blocks api.elevenlabs.io: clean 502 "Could not start the call."). Check on the Vercel preview | n/a | 2026-12-11 |
| 2 | POST `{persona:"nobody"}`, `"__proto__"`, `5`, or junk text | 400 "Unknown persona.", no ElevenLabs request | pass (4/4) | n/a | 2026-12-11 |
| 3 | open the landing page with `CALLS_OPEN` false | all 3 callers and "Call Dave" say "Opening soon"; 0 links to /call/* | pass | pass (375px) | 2026-12-11 |
| 4 | open /call/priya, /call/margaret | real-wire incoming screen (LivePhone), noindex; name, job and difficulty right | pass | pass (375px) | 2026-12-11 |
| 5 | 10 real calls each to Priya and Margaret (home or phone data) | each stays in character (log below) | not run yet: needs Xavi's wire change and a non-school network | | |

ElevenLabs agents (duplicated from Dave: same LLM, end_call, settings): Priya `agent_6801m9jdgm6renv8m4rfe4af8f89` (voice "Lucy - Natural Conversation"), Margaret `agent_1101m9jdgnftfp1sfeh5e9fb5x8m` (voice "Catherine - British English"; first pick "Clare" refused: live-moderated voices can't run agents). Prompts and first messages pasted from `PERSONA_PROMPTS` and checked against the repo.

Hostile-user review notes (F11):
- Until Xavi's wire sends `{ persona }`, /call/priya and /call/margaret would connect to Dave's agent. Do not merge F11 before Xavi's change; nothing links to them while `CALLS_OPEN` is false either way.
- A network failure to ElevenLabs used to throw an unhandled 500; now it is the same clean 502 as other failures.

Stability run log (real calls):

| Date | Persona | Prompt version | In character? | Notes |
|------|---------|----------------|---------------|-------|

### X6: winning ElevenLabs wire hardening

| # | User case | Expected behaviour | Result (2026-12-12) |
|---|-----------|--------------------|---------------------|
| 1 | Start Priya, Dave or Margaret | the selected persona id is sent to the session route | pass (typed production build) |
| 2 | ElevenLabs rejects session startup asynchronously | the call enters the error state instead of leaving an unhandled promise | pass (startup is awaited and caught) |
| 3 | A call reaches the public three-minute cap | the wire ends the ElevenLabs session with reason `timeout`, independently of the screen timer | pass (cap timer wired; real call deferred) |
| 4 | Leave the page or end early | all coach and cap timers are cleared | pass (cleanup path; lint/build pass) |
| 5 | Complete a real call and reach its scorecard | saved scorecard opens after the call | blocked until F10 is merged and X8 can receive the accepted Coach log |

Automated result: build + lint + 19/19 relevant unit tests passed. Hostile-user review fixed two failure modes: the SDK startup promise was previously not awaited, and the wire depended only on Freddie's UI timer for its cost cap. No live ElevenLabs minutes were used.

### AI feature: NAME

- Agreed pass rate: __ / __
- Model and cost per call: __
- Usage cap / rate limit on live URL: __

| # | Input | Expected behaviour | Pass/Fail |
|---|-------|--------------------|-----------|
| 1 | | | |

Run log:

| Date | Version | Passed | Total | Rate | Notes |
|------|---------|--------|-------|------|-------|

### Feature: Tester-window microphone escape, X14 (owner: Xavi)

| # | As a tester I... | Expected | Result | Date run |
|---|------------------|----------|--------|----------|
| 1 | open the landing page inside the Merry Shipmas tester | warning explains that the embedded window blocks microphone access | pass (copy rendered above the first call button) | 2026-12-14 |
| 2 | follow “Open this site in a new tab first” | the same public site opens in a top-level tab | pass (`target=_blank`, safe `noopener noreferrer`) | 2026-12-14 |
| 3 | reach the blocked-microphone screen | a primary action opens the same persona call in a new tab | pass (persona path preserved) | 2026-12-14 |
| 4 | use the site directly in a normal browser tab | normal Answer, permission retry and browser-specific help remain available | pass (existing flow unchanged) | 2026-12-14 |

### Feature: Interactive caller selection, X17 (owner: Xavi)

| # | As a visitor I... | Expected | Result | Date run |
|---|-------------------|----------|--------|----------|
| 1 | view the landing page on desktop | the caller section has stronger contrast and all three owners show distinct objections | pass (1280px, Chromium) | 2026-12-14 |
| 2 | hover or keyboard-focus a caller | that card lifts, its signal moves, the other cards recede, and Start call appears | pass (hover and focus) | 2026-12-14 |
| 3 | view the page on a 375px phone | cards stack, copy wraps, and the page has no sideways scroll | pass (375x812) | 2026-12-14 |
| 4 | prefer reduced motion | signal, pulse, shine and card transitions stop | pass (reduced-motion emulation) | 2026-12-14 |
| 5 | build the production app | lint, TypeScript and the production build pass | pass | 2026-12-14 |

Hostile-user review: interactions add no new route or dependency. Every card remains a normal link. Keyboard focus gets the same reveal as hover. The objections are clearly presented as persona previews, not user testimonials.

### Feature: Scroll-driven product story, X18 (owner: Xavi)

| # | As a visitor I... | Expected | Result | Date run |
|---|-------------------|----------|--------|----------|
| 1 | scroll through the landing story on desktop | the orb stays visible, reacts to each chapter, then becomes a sample scorecard | pass (1280x900, Chromium) | 2026-12-14 |
| 2 | scroll through the story on a phone | the sticky visual and chapter copy remain readable with no sideways scroll | pass (375x812) | 2026-12-14 |
| 3 | reach the final chapter | a real sample score and a working scorecard link appear | pass (desktop and phone) | 2026-12-14 |
| 4 | prefer reduced motion | story fades and movement transitions stop; the content still changes by scroll position | pass (reduced-motion emulation) | 2026-12-14 |
| 5 | visit another public page after the global overflow fix | landing, call, log and sample scorecard keep their phone layout | pass (375px, no sideways scroll) | 2026-12-14 |

Hostile-user review: the generic three-card explanation was replaced, not duplicated. The scorecard preview uses labelled demo data and links to the existing real demo. The founders section names Freddie and Xavi but does not publish an age or private email address without confirmation.

### Feature: Kinetic landing refinement, X19 (owner: Xavi)

| # | As a visitor I... | Expected | Result | Date run |
|---|-------------------|----------|--------|----------|
| 1 | open and scroll the desktop hero | “before it counts” changes from muted to bright while the hero stays anchored | pass (1280x900, Chromium) | 2026-12-14 |
| 2 | move across the call signal | the particle object bends toward the pointer without moving the page | pass (computed 3D transform changed) | 2026-12-14 |
| 3 | open the landing page on a phone | the headline, call action and signal stack cleanly with no sideways scroll | pass (375x812) | 2026-12-14 |
| 4 | prefer reduced motion | the headline is fully readable and all added particle motion stops | pass (reduced-motion emulation) | 2026-12-14 |
| 5 | reach the last section | lowercase founder names and three clearly labelled future ideas are shown | pass (desktop and phone) | 2026-12-14 |

Hostile-user review: the added particles support the call concept through objection, price and silence labels. There is one main interactive object, not an effect on every section. Future ideas are labelled “Exploring” so they do not read as shipped features or promises.

### Feature: Practice missions and repeat attempts, X20 (owner: Xavi)

Chrome against a production build. Used simulated saves with a local storage service stub. No live AI calls.

| Visitor action | Expected result | Result |
| --- | --- | --- |
| Switch between all three missions at 375px and reveal an opener | Matching price, opener and call destination without horizontal scrolling | Pass |
| Expand the footer | Builders and roadmap appear below practice | Pass |
| Save 20, 60, 40 and 40 for Dave | Show +40, then −20, then no change. Keep 60 as best and offer a retry | Pass |
| Save 100 for Priya | Select Priya and offer another call without asking to beat 100 | Pass |
| Return with three attempts used | Show the daily limit and keep the sample available | Pass |

### X21 · Caller missions, scroll and contacts

- Switch callers and cycle four missions per caller. Check that every opener and call link matches the selection.
- Revisit after a connected call. Expect the next mission for that caller. Invalid links must use a known scenario.
- Scroll from the top in Chrome at 320, 375, 768 and 1440 pixels. Check headline fill, chapter order and horizontal overflow.
- Check the contact section for Freddie and Xavi. Keep biographies out of the footer.

Voice simulation passed 12/12 combinations. Each selected mission sent its own situation to a mocked conversation on connection. The next mission wrapped after four. No live AI responses evaluated. The public call budget and duration cap still apply.
