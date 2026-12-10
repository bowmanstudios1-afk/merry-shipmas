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

### Feature: Dumbest OpenAI voice test, X2 (owner: Xavi)

| # | As a user I... | Expected | Desktop | Phone | Date run |
|---|----------------|----------|---------|-------|----------|
| 1 | open /test/openai without an API key | page renders; Answer fails safely without exposing a key | pass (build + route guard) | pending live UI | 2026-12-10 |
| 2 | answer with a configured key | Dave speaks first and stays in character | pending live key | pending live key | |
| 3 | hear Dave call end_call | call closes and the scoring state appears | pending live key | pending live key | |
| 4 | press Hang up or leave mid-call | WebRTC session and microphone close | pass (code review) | pending live UI | 2026-12-10 |
| 5 | inspect browser source and network response | only an ek_ ephemeral secret appears; OPENAI_API_KEY stays server-side | pass (source review) | n/a | 2026-12-10 |

Hostile-user review notes:
- Missing configuration and OpenAI network failures return a generic retryable error; upstream bodies and the server key are never returned.
- A Realtime error closes the transport so the microphone cannot remain active behind the error screen.
- The page initiates Dave's first response after WebRTC connects; the user is not left listening to silence.
- Live Dave/end_call checks remain blocked until OPENAI_API_KEY is entered locally or in Vercel. X3b adds the required public usage cap before beta publication.

## Test-off: Mon 14 Dec 16:00 (brief section 6)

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

### AI feature: Scorecard "lost them at" moment (F7, kill criterion 4)

- Agreed pass rate: 3 outsiders agree with the moment in 4 of 5 calls, by Tue 15 Dec 23:59.
- Model and cost per call: gpt-6-luna ($0.05/$0.25 per 1M tokens, unverified quality).
- Usage cap / rate limit on live URL: lib/limits.ts (3 calls per visitor per day, 150 per day site-wide).

### AI feature: Persona character stability (F6, F11, kill criterion 6)

- Agreed pass rate: 10 / 10 calls per persona stay in character.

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
