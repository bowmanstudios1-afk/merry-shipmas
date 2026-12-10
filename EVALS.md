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

### AI feature: Scorecard "lost them at" moment (F7, kill criterion 4)

- Agreed pass rate: 3 outsiders agree with the moment in 4 of 5 calls.
- Model and cost per call: gpt-6-luna ($0.05/$0.25 per 1M tokens, unverified quality).
- Usage cap / rate limit on live URL: lib/limits.ts (3 calls per visitor per day, 150 per day site-wide).

### AI feature: Persona character stability (F6, F11, kill criterion 6)

- Agreed pass rate: 10 / 10 calls per persona stay in character.

F6 (final prompts, `lib/personas/prompts.ts`). Each prompt = brief 1.2 word for word + the v0.8 hang-up rule (kept, not in the brief) + the persona's 1.3 text word for word. First messages: Dave's live line; Priya's and Margaret's are new (brief gives none).

| # | Test | Expected | Result | Date run |
|---|------|----------|--------|----------|
| 1 | `node lib/personas/check-prompts.mjs` | every 1.2 + 1.3 line present, in order, per persona; no engine names in prompts | pass (Priya 23, Dave 25, Margaret 26 lines) | 2026-12-10 |
| 2 | `npm run build`; open /test/elevenlabs | build passes; Dave's incoming call screen loads, no console errors | pass | 2026-12-10 |
| 3 | paste the new Dave prompt into his agent, then one real ~1 min Dave call | Dave stays in character and hangs up himself on goodbye | prompt pasted and checked live (matches repo; agent version agtvrsn_6501m9gze8fte06b3b1bmtb1tr9e, vad_score still on). Call NOT run yet: Freddie deferred it. Run it before the test-off. | 2026-12-10 |

Stability run log (real calls):

| Date | Persona | Prompt version | In character? | Notes |
|------|---------|----------------|---------------|-------|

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
