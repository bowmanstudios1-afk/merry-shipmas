# PROGRESS.md


Project: **Cold-Call Sparring Partner**. Spec: docs/BRIEF.md (v4). Read at the start of every session, update at the end.
Task state lives on the Notion board (every task from brief 10.5/10.6; import file docs/notion-tasks.csv). This file keeps the deploy log, gate evidence, usage numbers and sync notes.
This file is our evidence for the 40-point progress score, so every deploy is logged.

- Live URL: https://merry-shipmas-ten.vercel.app (Vercel project `merry-shipmas`, Hobby plan)
- Repo: https://github.com/bowmanstudios1-afk/merry-shipmas (public; Vercel auto-deploys `main`)

## Task board

Phase 0 setup tasks (before the brief). From F1/X1 onwards, task state is tracked on the Notion board, not here.

| # | Task | Owner | Status | Branch |
|---|------|-------|--------|--------|
| 0 | Phase 0 setup (repo, Vercel, planning files) | Freddie | done | main |
| 0b | Xavi push test: Xavi's own commit to `main` auto-deploys on Hobby | Xavi | done 10 Dec: direct push BLOCKED; pull request + merge commit WORKS | main |
| 0c | Phone check of live URL | Freddie | pending (laptop check passed 10 Dec) | - |
| F1–F15, X1–X12 | See Notion board (36 tasks) | Fred / Xavi | Notion | fred/<id>, xavi/<id> |

### Xavi push test (task 0b)

- Test: Freddie invites Xavi as collaborator. Xavi accepts, clones, sets git user.name/user.email to his own GitHub noreply address, adds `docs/xavi-test.md` with one line, commits to `main`, pushes. We check whether Vercel deploys it or blocks it (Hobby plan).
- Result 10 Dec: direct push from Xavi to `main` is **not deployed** by Vercel on Hobby, even with a public repo. No deployment, no status, no error shown.
- Fallback, **TESTED 10 Dec, WORKS**: Xavi pushes to his own branch and opens a pull request; Freddie merges it on GitHub with **"Create a merge commit"** (not Squash, not Rebase), so the newest commit on `main` is Freddie's. PR #1 merged as 62f6abd, auto-deployed READY, Xavi's change live.
- Also proven: Xavi's blocked commit went live with Freddie's next push (4895f89). Backup route only.
- **Rule from now on:** Xavi never pushes to `main`. He pushes his feature branch and opens a pull request; Freddie merges with "Create a merge commit".

### Non-code jobs (agree in first sync)

| Job | Owner |
|-----|-------|
| Feedback gate: tests F5b (Fred) + X4b (Xavi); notes F6b; update F10b | Freddie (Xavi does X4b) |
| Landing copy (F12) and demo recording (F14) | Freddie |
| Registered on event page | Freddie: ? / Xavi: ? |
| Public updates posted on | hackathon's own update feature (brief default; confirm) |

## Deploy log

Format: `### vX.Y | YYYY-MM-DD HH:MM UK | shipped by NAME` then what changed, and a screenshot reference if visual (`docs/screenshots/vX.Y-*.png`).

### v0.0 | 2026-12-10 | shipped by Freddie
- Placeholder page live at the public URL (no login). Deployed from local via Vercel CLI; GitHub auto-deploy not connected yet.
- Planning files created: AGENTS.md, PROGRESS.md, EVALS.md, docs/LANDING_COPY.md, docs/DEMO_SCRIPT.md.

### v0.1 | 2026-12-10 | shipped by Freddie
- GitHub repo created (public) and connected to Vercel. This push (a7d4c81) auto-deployed to production: READY. Auto-deploy from `main` confirmed.

### v0.2 | 2026-12-10 | shipped by Xavi (merged by Freddie)
- First collaborator change live via pull request #1 (`docs/xavi-test.md`). Proves the two-person deploy flow on Vercel Hobby.

### v0.3 | 2026-12-10 | shipped by Freddie
- F1: Next.js 16.5 + TypeScript app replaces the static placeholder (PR #2, merge commit a959682). Placeholder page with the AI notice. `@elevenlabs/react` and `@openai/agents` installed. Vercel framework preset set to Next.js via `vercel.json`. Production deploy live; checked at desktop and 375px phone width.

### v0.4 | 2026-12-10 | shipped by Freddie
- F2: `lib/call-hooks.ts` added: the 7 agreed call hooks (brief 10.2) plus the persona id type, as TypeScript types only. Frozen from merge: changes need Freddie and Xavi. No visual change.

### v0.5 | 2026-12-10 | shipped by Freddie
- F3: shared phone screen at /call/priya, /call/dave, /call/margaret (any other id is a 404). Incoming call with Answer/Decline, mic check before any session starts, mic-denied screen with fix text, Try again and Chrome/Safari/Edge help links, live screen with timer, Hang up and 5:00 auto end, reserved Coach slot, "Scoring your call..." end screen, AI and privacy notices always shown. Runs on a fake wire until the voice wire lands. Display-only persona data in lib/personas/index.ts.
- Screenshots: docs/screenshots/v0.5-{incoming,mic-denied,live,ended}-{desktop,phone}.png (before: v0.1-placeholder-phone.png, no call screen existed).

### v0.6 | 2026-12-10 | shipped by Freddie
- F4: /test/elevenlabs, the shared phone screen on a real ElevenLabs voice wire with Dave v0 (private agent, British voice, `end_call` client tool). `/api/session/elevenlabs` swaps the server-side key for a short-lived conversation token; no key reaches the browser. Dave's v0 prompt kept in `lib/personas/prompts.ts`. Page not linked anywhere (F4b adds rate limits and the public link).
- PR #5 (merge commit 28fd5e8), production deploy READY. Live token route returns 200 with the Vercel env vars; real call on Freddie's phone on the live URL passed.
- ElevenLabs Free plan: 10,000 credits/month (~800 credits per call minute, ~12 minutes). Test minutes used: 48 s over 3 calls (~678 credits). Balance after F4 tests: ~8,200 credits. 1,249 credits were already gone before any call, cause unknown.

### v0.7 | 2026-12-10 | shipped by Freddie
- F5: Coach whispers on /test/elevenlabs. Three rule triggers (monologue 15 s, silence 6 s after Dave stops, price words in Dave's reply) from vad_score, mode changes and agent_response; tuning constants at the top of `app/test/elevenlabs/coachTriggers.ts`. Shared Coach panel in `components/coach/`: one whisper at a time, 15 s gap, max 3 a minute, 4 s fade, tap to dismiss, On/Off toggle (default on), whisper log under the call after it ends.
- Fake-stream unit tests 9/9. Real call: all three whispers in one 80 s call, Dave in character. Needed `vad_score` added to Dave's client events in ElevenLabs.
- Test minutes used for F5: 3 calls, 178 s, ~1,223 credits (Starter plan).
- Screenshots: `docs/screenshots/v0.7-whisper-phone.png` (whisper at 375px), `docs/screenshots/v0.7-real-call-whisper-log.png` (log from the real call).

### v0.8 | 2026-12-10 | shipped by Freddie
- Dave now hangs up on his own reliably: ElevenLabs' built-in `end_call` tool replaces F4's client tool, and his prompt says to call it in the same turn as any goodbye. The page drops its client tool and ends the call when ElevenLabs closes it. Prompt copy in `lib/personas/prompts.ts` synced.
- Re-test: 1 call, 26 s, 189 credits; Dave hung up himself after the full goodbye line.
- Interruption checked on Freddie's phone with headphones (live URL, 2 calls, 76 s, 546 credits): works on every line except Dave's first. On laptop speakers it never works, so test-off calls use headphones.

### v0.9 | 2026-12-10 | shipped by Freddie
- F6: final persona prompts for Priya, Dave and Margaret in `lib/personas/prompts.ts` (`PERSONA_PROMPTS`: prompt + first message each, engine-neutral, ready for the test-off winner). Brief 1.2 restored word for word, with the v0.8 hang-up rule kept as an extra paragraph. Check script `lib/personas/check-prompts.mjs` passes 3/3. Priya and Margaret are not wired to any page (F11). No visual change.
- Freddie pasted the new prompt into Dave's live agent; checked through the ElevenLabs API, it matches the repo. The ~1 min Dave test call is deferred (not run yet). Test minutes used for F6: 0.

### v1.0 | 2026-12-10 | shipped by Freddie (overnight run)
- F7: scoring route `POST /api/score` and the scorecard design. The route validates the call (persona, timed transcript, whisper log, talk seconds, who ended, Coach on/off; max 300 lines / 30k chars / 64 KB, clean 400 otherwise), asks the model ONLY for the 5 checks (pass/fail, exact quote, rewrite) and the "lost them at"/"kept them" moment, checks every quote is really in the transcript (retry once, then nearest real caller line), and computes the score, survival time, talk ratio and coach lines (follow rate, help needed, recovery time, brief 4.2 "acted on" rules) in code. Never logs the transcript.
- Scorecard component `components/scorecard/Scorecard.tsx` in the exact 4.2 order, mobile first; buttons are inert until F10. 3 realistic Dave fixtures (good call, bad opener + hang-up, discount cave) and a dev-only preview at `/api/score/preview` (404 on the live site).
- Model: `openai/gpt-6-luna` through the Vercel AI Gateway with Vercel OIDC (no API key), fallback `anthropic/claude-haiku-5.5`. New dependency: `ai` (Vercel AI SDK, v7), the package the AI Gateway docs require. Estimated cost per score ~$0.001 (~0.08p); real cost pending (below).
- PR #11 (merge commit 340dc82), production deploy READY. Live checks: home 200; `/api/score/preview` 404 (dev only, as intended); `POST /api/score` with `{}` returns a clean 400; the bad-opener fixture returns 502 "Scoring is unavailable right now" in 0.7 s, the same Gateway refusal seen locally (card needed; production logs not readable from the overnight run).
- Tests: 5/5 test cases pass with the model stubbed; unit tests 7/7; build and lint pass. Real-model eval BLOCKED until the Gateway step below (EVALS.md).
- Screenshots: `docs/screenshots/v1.0-scorecard-lost-phone.png` (375px, "YOU LOST THEM AT 0:06"), `docs/screenshots/v1.0-scorecard-kept-phone.png`, `docs/screenshots/v1.0-scorecard-discount-desktop.png`.

#### FREDDIE: turn on the AI Gateway (needed before any scorecard works)
The Gateway refused the first real request: "To use free AI Gateway credit, add a credit card in the Vercel dashboard". Adding the card unlocks the free monthly credit; nothing is charged unless you buy credit.
1. Open https://vercel.com/bowman-studios/~/ai-gateway (log in as yourself).
2. Click "Add credit card" (or the banner asking for a payment method), enter your card, Save.
3. Set a budget so it can never run away: in the same AI Gateway page open "Budgets" (or Settings), add a monthly budget of $5 (about £4) for the team, and turn on the hard stop if offered. At ~0.08p a score that is thousands of scorecards.
4. Tell Claude "Gateway is on". Claude then POSTs the 3 fixtures to the live URL 3 times each, logs cost and time per score in EVALS.md, and you judge whether each "lost them at" moment is the one you would pick.

### v1.1 | 2026-12-10 | shipped by Freddie (overnight run)
- F8: one voice wire. The ElevenLabs wire, coach triggers and their unit tests moved (a move, imports only) from the test page to `lib/voice/`, which Xavi owns from now on. The phone wrapper is now `components/phone/LivePhone.tsx`. `/call/dave` runs on the real ElevenLabs wire; Priya and Margaret stay on the fake wire until F11. `/test/elevenlabs` is deleted (404). `@openai/agents` removed from package.json and the lockfile. `/call/dave` is noindex and not linked from the landing page until F4b adds limits.
- Tests: 5/5 pass (EVALS.md, F8); coach unit tests 9/9; build and lint pass. No live voice call made (0 minutes); the mic-blocked path was checked with no request to the session route.
- Screenshot: `docs/screenshots/v1.1-call-dave-phone.png` (375px).

#### FREDDIE: one real call to Dave (at home, not on school Wi-Fi)
1. On your phone, with headphones, open https://merry-shipmas-ten.vercel.app/call/dave
2. Press Answer and allow the microphone.
3. Pitch Dave badly (talk non-stop for 15+ s, or go quiet for 6 s) and check a coach whisper appears.
4. Let Dave hang up on you; check the whisper log appears after the call.
5. Tell Claude "Dave call passed" (or what went wrong), and how many seconds it took, so EVALS.md row 6 gets filled in.

### v1.3 | 2026-12-11 | shipped by Freddie
- F11: Priya and Margaret on the real ElevenLabs engine. One agent per persona, copied from Dave's (same LLM, end_call tool and settings), with their own prompt, first line and British voice (Priya "Lucy", Margaret "Catherine"). Agent IDs in `lib/personas/prompts.ts`.
- `/api/session/elevenlabs` takes `{ persona }` and fetches that persona's token; no body still means Dave, so Dave is unchanged. Unknown persona: 400. Network failure: clean 502.
- /call/priya and /call/margaret use the live phone screen. The difficulty menu marks all 3 ready, but every row still says "Opening soon" and links nowhere until F4b flips `CALLS_OPEN`.
- PR #14. Needs Xavi's one-line wire change (send the persona) merged first. Tests 4/5 (EVALS.md, F11); the 10-calls-per-persona run waits for a home network. Build and lint pass.

### v1.2 | 2026-12-10 | shipped by Freddie (overnight run)
- F9 + F12: one design pass so the whole site reads as one product. Shared colour, type and spacing tokens in `app/globals.css`; Bricolage Grotesque (headlines) and Instrument Sans (text) through `next/font`, no new dependency.
- Landing page: leads with the one-sentence identity under the headline, one "Call Dave" button (shows "Opening soon" and links nowhere until F4b flips `CALLS_OPEN`), the AI notice and the "don't use real names" note above the fold, the 3 callers as a call list (Easy Priya, Medium Dave, Hard Margaret), how it works in 3 steps, a link to this build log and the roadmap line.
- New /log page: every entry in this deploy log, newest first, read from PROGRESS.md at build time, so each new entry appears on the next deploy.
- Call screen: polished incoming, connecting, live, ended and error states; a live talk-time bar (your share vs the persona's, from the speaking state the wire already sends); mic-blocked screen with fix steps for your own browser first, then Chrome, Android, iPhone, Safari, Edge and Firefox, plus Try again. Coach card and scorecard restyled to match. All motion is off under reduced motion.
- PR #13. Tests 5/5 (EVALS.md, F9 + F12); build and lint pass. No live voice call (0 minutes).
- Screenshots: `docs/screenshots/v1.2-landing-phone.png`, `docs/screenshots/v1.2-landing-desktop.png`, `docs/screenshots/v1.2-log-phone.png`, `docs/screenshots/v1.2-live-phone.png`, `docs/screenshots/v1.2-mic-denied-phone.png` (before: `v1.2-before-landing-phone.png`).

### v1.3 | 2026-12-11 | shipped by Freddie
- F9b deploy 1: the call screen gets the dark BOWMAN look (black, off-white text, hairline frame with corner ticks, mono labels, square buttons). Archivo + IBM Plex Mono via `next/font`, loaded inside `components/phone/` so `app/layout.tsx` is untouched. No new dependency.
- The centrepiece is a particle orb (canvas, no library). Ringing: a dot-field with ring-tone waves. Connecting: dots drift in. Live: they assemble into a sphere. Persona talking: it swells, rings run outward, the surface wobbles. You talking: it tightens and spins, with spikes pulled inward. Hang up: it blows away into dust, then the scoring panel shows.
- Your loudness comes from the mic (AnalyserNode; skipped on Safari/iPhone so the call's own mic is never muted). Persona loudness is faked until lib/voice exposes it (asked Xavi). Dots capped by screen size; pauses off-screen and in hidden tabs; reduced motion shows still frames.
- Kept: transcript line, coach slot, talk-time bar, hang up, mic-blocked screen, fake wire for Priya/Margaret.
- PR #15. Tests 5/5 on the fake wire: incoming/answer/live/hang-up at 375px and 1280px; mic blocked; reduced motion (still orb, hang-up goes straight to scoring); 375x667 small phone (Answer and Hang up above the fold); 61fps headless. Build and lint pass. No live voice call (0 minutes).
- Screenshots: `docs/screenshots/v1.3-{incoming,live,dust}-{phone,desktop}.png` (before: `v1.2-live-phone.png`).

### v1.4 | 2026-12-11 | shipped by Freddie
- F9b deploy 2: the rest of the site matches the call screen. Landing, /log and the scorecard now share the black hairline frame, Archivo + IBM Plex Mono, mono index labels ("02 / 04") and square buttons.
- Landing still leads with the one-sentence identity, the AI notice and the "don't use real names" note. The hero dot-field assembles into the call orb and previews a call (you pitch: it tightens; Dave pushes back: it swells). Callers are now cards in a hairline grid. "Call Dave" still says "Opening soon" and nothing links to a call while `CALLS_OPEN` is false.
- Scorecard: the score and coach-follow rate count up once on load; everything else stays still. Pass/fail keep their green/red.
- PR #16. Tests 5/5: landing at 375px and 1280px (no sideways scroll, 0 call links, 2 "Opening soon"); /log at 375px; scorecard at 375px (count-up 60 → 100); reduced motion (still orb, score shows its final number at once). Build and lint pass.
- Screenshots: `docs/screenshots/v1.4-landing-{phone,desktop}.png`, `docs/screenshots/v1.4-landing-phone-full.png`, `docs/screenshots/v1.4-log-phone.png`, `docs/screenshots/v1.4-scorecard-phone.png` (before: `v1.2-landing-phone.png`).

### v5.0 | 2026-12-14 | shipped by Freddie (F21, PR #32) · feedback-driven update
- **Fairer, exact scores**
- Why: Freddie and testers said almost every real call scored 0 or very low (5 pass/fail checks x 20, a "Be strict" prompt), which made people quit.
- Changed: each of the 5 skills is now rated 0-4 (Missing, Weak, OK, Good, Strong); code scores skills out of 80 plus up to 20 for how far the call got, so scores are exact (e.g. 34/100). Scorecard shows a band word, "Skills X/80 · Call Y/20", level meters on each check and a green Best moment. Feedback stays blunt. Old saved cards still open with their stored score. Demo calls re-scored: 100 -> 92, 0 -> 12, 20 -> 34.
- Evals (EVALS.md, "Fair score (F21)"): ranges 12/12, order every run, spread 0, quotes real 12/12, F7 9/9, unit tests 20/20, build and lint pass. Known: discount-cave demo shows 2 Line by line rows (was 3).
- Live check: /s/demo-good 92 "Pro level", /s/demo-discount-cave 34 "Getting there", /s/demo-bad-opener 12 "Rough start", all with Best moment.

### v4.5 | 2026-12-14 | shipped by Xavi (X21, PR #39, merged by Freddie)
- **Simpler homepage, 12 rotating practice missions**
- One caller picker replaces the hover cards. Each caller has 4 missions (goal, opening line, situation); "New mission" changes it, and the next call rotates automatically in that browser. The situation is sent to the agent when the call connects; greetings, scoring, time caps and daily limits unchanged. Footer credits the founders.

### v4.4 | 2026-12-14 | shipped by Xavi (X20, PR #38, merged by Freddie)
- **A mission per caller, progress between attempts**
- Pick a caller, see a goal and reveal an opening line. The homepage shows your latest score, change and personal best per caller (numbers only, kept in a 30-day browser cookie; no transcript). Build log, founders and roadmap moved below practice. Checked at 375px and desktop.

### v4.3 | 2026-12-14 | shipped by Xavi (X18 + X19, PRs #36 and #37, merged by Freddie)
- **Scroll-driven product story and kinetic landing page**
- A scroll story walks through the call and a sample scorecard; the hero reveals on scroll and the live-call signal reacts to the pointer. Reduced-motion and phone checks.

### v4.2 | 2026-12-14 | shipped by Xavi (X15 + X17, PRs #34 and #35, merged by Freddie)
- **Sharper headline, interactive caller choice**
- Landing headline rewritten; caller cards react on hover and keyboard focus, each showing its own objection.

### v4.1 | 2026-12-14 | shipped by Xavi (X14, PR #33, merged by Freddie) · feedback-driven update
- **Microphone fix for testers on the Merry Shipmas test site**
- Why: feedback notes showed testers' mics were blocked inside the test site's embedded window.
- Changed: the site detects when it is embedded and opens the call in a new tab ("Opens in a new tab for microphone access"), styled to match the site.

### v4.0 | 2026-12-14 | shipped by Freddie (F20, PR #31) · feedback-driven update
- **No mic? see a real scored call**
- Why: 3 feedback notes (@duc-34, @mochan on v3, @victoria-2 on v1) all hit a blocked mic and never saw a scorecard.
- Changed: "No mic? See a real scored call" link on the Mic blocked / No mic screen and under the home call button, opening /s/demo-discount-cave. The 3 demo calls were re-scored with the current judge so they show Line by line (scores unchanged: 100 / 0 / 20).
- Evals: F20 tests 4/4 (desktop + 375px), F7 14/14, build and lint pass. Live check: link and Line by line confirmed on the production URL.
- Typed replies were requested again and declined: typing defeats the point of a spoken cold-call trainer.
- Merry Shipmas: posted as v4.

### v3.0 | 2026-12-14 | shipped by Freddie (F19, PR #29)
- **Scorecard line by line (+ v2.1 restyle)**
- New "Line by line" section on the scorecard: up to 4 caller lines that hurt the call, in call order, each with the time, YOU SAID, what the owner said next, WHY and TRY (a better line for that business). Same single judge call (flash-lite); code owns times, replies, order, dedupe and the cap. Rows from the same caller line share one time and one reply. Old saved scorecards and silent calls hide the section.
- Evals (EVALS.md, "Line by line (F19)"): amended pass mark 6/6 (bad-opener has only 2 caller lines, shows 2 real rows); F7 regression 9/9 moment and 9/9 check flags; 24/24 rows are the caller's real words; ~$0.0006-0.0013 and 3-7 s per score. Unit tests 14/14, build and lint pass. Known limit: WHY lines can be samey.
- Live deploy of b75a02d: Vercel READY. Not yet seen on a real live call (demo scorecards are stored pre-F19, so they hide the section).
- Screenshots: before/after in PR #29 (https://github.com/bowmanstudios1-afk/merry-shipmas/pull/29), served from branch `fred/F19-screenshots` (keep until after submission).
- Merry Shipmas: posted as v3 together with v2.1 (F18 restyle).

### v2.1 | 2026-12-13 | shipped by Freddie (F18, PR #28)
- **Scorecard restyle**
- F18 scorecard restyle (styling only, no scoring or data changes): the red/green side stripe on the checks is gone. Each check is a plain hairline-grid row with a display-font label and a small mono HIT / MISS tag (the only colour left); "YOU SAID" in grey, then "TRY" with the better line in white. The turning-point box has a thin border, a mono TURNING POINT label and a KEPT / LOST tag. Stats and coach boxes use the same padding and labels.
- Why: Freddie's note after his live F10 call: the checks "don't look polished or modern, don't fit the website".
- Tests at 375px and desktop: mostly failed call, mostly passed call, very long quote (nothing off-screen), check with no better line. Build and lint pass. Live deploy of 25f7641: Vercel READY.
- Screenshots: before/after in PR #28 (https://github.com/bowmanstudios1-afk/merry-shipmas/pull/28), served from branch `fred/F18-screenshots` (keep until after submission).
- Merry Shipmas: not posted yet; goes out as v3 together with F19 (line by line).

### v2.0 | 2026-12-13 | shipped by Freddie (F10)
- **Real calls now end on a shareable scorecard**
- The bug (Freddie's real Priya call, 13 Dec): when a call ended, the screen said "Scoring your call..." forever. Nothing ever sent the call to be scored, so every real call dead-ended.
- Now: on hang-up the call screen builds the scorecard input from the call (transcript, coach whispers, talk time, who ended it, coach on/off, length), scores it (`/api/score`), saves it (Xavi's `/api/calls`) and opens `/s/<id>`, a link anyone can open on any device for 30 days.
- If scoring or saving fails: "We couldn't finish your scorecard" with Try again. The call is kept on the page, and a retry after a failed save reuses the scorecard instead of scoring again. A call with no words says "too short to score" and offers Call again.
- `/s/[id]` now reads real saved calls from Xavi's storage; the demo links (`/s/demo-...`) still work; unknown or expired ids still get the not-found page.
- Coach: the monologue whisper says "Stop. Ask a question." (no more "him" for Priya or Margaret); a whisper stays up until the caller acts on it (stops talking, or speaks after a silence) or 8 s; the idle line now explains itself: "Quiet for now. I'll nudge you if you ramble, go silent, or discount." The test-only whisper log is gone from the public screen.
- Tests, local at 375px with storage faked and the real scoring model: (1) full Dave call lands on `/s/<id>` quoting that call; (2) the share link opens from a separate client (200, right title); (3) save failure shows Try again, retry saves without a second scoring call; (4) a call with no words shows the friendly message; (5) `/s/demo-good` still works, unknown and malformed ids give 404; (6) coach text is the same for Priya and Dave. Build, lint and the existing scoring, coach and storage tests pass. Live check with a real voice call: Freddie, after deploy.
- Freddie's note from his real call ("no way to call again without reloading"): the scorecard, the failed-scoring screen and the too-short screen now all have "Call <name> again" (a fresh call, one of today's 3) and "Try another caller" (back to the menu's callers), with "N of 3 calls left today" under it. Out of calls, the button is replaced by "You've used your 3 calls today. Come back tomorrow." The count lives in this browser only (lib/limits.ts is Xavi's and has no read-only check); the server still decides, and a refusal it sends is remembered for the rest of the day. Tests at 375px: counter shows 2 of 3 after one call; Call again opens a fresh ringing screen; 3 used shows the come-back-tomorrow line; failed save shows Try again plus both options.
- Screenshots: `docs/screenshots/v2.0-real-call-scorecard-phone.jpg`, `docs/screenshots/v2.0-call-again-phone.jpg`, `docs/screenshots/v2.0-out-of-calls-phone.jpg`, `docs/screenshots/v2.0-try-again-phone.jpg`, `docs/screenshots/v2.0-too-short-phone.jpg`.

### v1.9 | 2026-12-13 | shipped by Freddie (F10b)
- **Feedback-driven update**
- Feedback: @victoria-2's note on Merry Shipmas (13 Dec): "I chose Priya and pressed Answer, but my microphone was blocked and the call could not continue. A microphone check before Answer ... would let testers still try the conversation."
- You said the call died on a blocked mic; we changed it so the mic is checked on the ringing screen, before Answer. One line under the persona says "Mic ready", "Your browser will ask for your mic when you answer", or "Your mic is blocked: here's how to fix it" (or "No microphone found"). The check uses the browser's permission status, so it never pops a prompt on its own, and it updates live when the visitor changes the setting.
- A blocked mic no longer starts the call: Answer opens the fix steps for the visitor's own browser and a "Check again" button. No call starts and none of the 3 daily calls is used. "Check again" says "Still blocked" if nothing changed, and goes back to the ringing screen with "Mic ready" once it works. No mic at all gets its own "No microphone found" screen.
- Tests 5/5 + 1, local, 375px and 1280px, mic states simulated in the browser: (1) mic allowed: "Mic ready", Answer starts the call; (2) not asked yet: prompt line, a denied prompt shows the fix screen, no call; (3) blocked: Answer shows the fix screen, no mic request, no session request; (4) no mic device: "No microphone found", no call; (5) blocked, fixed, "Check again": back to ringing with "Mic ready", no call until Answer; (6) a browser that hides devices before permission still gets its call. Build and lint pass.
- Room left for F17 "Type instead" on the fix screen (after Xavi's X13).
- Screenshots: `docs/screenshots/v1.9-ringing-mic-blocked-phone.jpg`, `docs/screenshots/v1.9-mic-fix-phone.jpg`, `docs/screenshots/v1.9-mic-ready-phone.jpg` (before: `v1.2-mic-denied-phone.png`).

### v1.8 | 2026-12-13 | shipped by Freddie (F4b)
- **Public beta**
- Calls are open to the public. "Call Dave" and all three persona cards link to a call; the landing page says "Free public beta: 3 practice calls a day each", with the AI notice and the "don't say your real name" note right under the button.
- The session route (`app/api/session/elevenlabs/route.ts`) now reserves each call with Xavi's `lib/limits.ts` before asking ElevenLabs for a token, and always forwards the visitor cookie. Refusals return 429 (visitor or site cap) or 503 (limits not configured).
- Friendly refusal screens on the call page: "You've used your 3 calls today, come back tomorrow", "Today's calls are all used up, come back tomorrow", and "Calls are paused for a moment" when the limit store can't be reached.
- Bug fixed on the call screen: a call that failed while connecting jumped to "Call ended / Scoring your call" for a call that never happened. It now shows the error or refusal screen.
- Tests 5/5, local, 375px phone width, Upstash mocked: (1) 3 calls from one visitor are let through; (2) the 4th is refused with the visitor screen; (3) a new visitor past the site budget gets the site screen; (4) limit store down shows "Calls are paused"; (5) landing "Call Dave" links to /call/dave with both notices visible. Build and lint pass.
- Merry Shipmas user counter (`/u.js`, project `ai-cold-call-sparring-partner-f14e43`) added to every page in `app/layout.tsx`.
- Calls now hang up at 3:00 (was 5:00), to match the 180 s each call reserves against the daily budget.
- Not yet: live check. Waits on Xavi's KV_REST_API_* fallback in lib/limits.ts; until then production refuses every call with "Calls are paused".

### v1.7 | 2026-12-12 | shipped by Freddie (F10 head start, PR #18)
- Shareable scorecard page `/s/[id]` works on demo data: `/s/demo-good`, `/s/demo-bad-opener`, `/s/demo-discount-cave` (3 Dave calls scored once by the live model, stored as JSON). Same frame and type as the rest of the site, "Try the call yourself" and "Copy link" buttons, per-call link preview text ("Lost Dave at 0:41...").
- Unknown or expired links show "This scorecard has expired or doesn't exist" with a link to try a call. One loader (`components/scorecard/loadCall.ts`) is the only file to change when Xavi's storage (X5) lands; `SavedCall` type proposed to Xavi as the X5 contract.
- Not yet: a live call does not save or link to `/s/[id]` (waits on X5). Tests 5/5 (EVALS.md F10). Build and lint pass.
- Screenshots: `docs/screenshots/v1.7-share-phone.png`, `docs/screenshots/v1.7-share-desktop.png`, `docs/screenshots/v1.7-share-notfound-phone.png`.

### v1.6 | 2026-12-11 | shipped by Freddie (F7-fix, PR #17)
- Scorecard judgement fixed on `gemini-2.5-flash-lite` (no model change). `app/api/score/judge.ts`: each of the 5 checks defined precisely (e.g. "Got a sec?" in the first 15 s counts as a hook); "lost them at" is now the caller line that CAUSED the owner to disengage; the model writes that turning point first in its output (stripped before scoring); temperature 0; cost uses flash-lite's real Gateway price ($0.10 / $0.40 per 1M).
- Local eval, 9 runs: moment 9/9 (discount-cave now 0:41, was 0:50), check flags 9/9, discount-cave score 20. Unit tests 7/7. Details in EVALS.md (F7 run log).

### v1.5 | 2026-12-11 | shipped by Freddie (mission control)
- Live scoring works. The free AI Gateway credit ($5/month) does not cover `openai/gpt-6-luna`, so the Vercel env var `SCORE_MODEL` is now `google/gemini-2.5-flash-lite` in Production (no code change; redeployed). Freddie chose this over buying paid credit.
- Probed free-tier access: allowed `gpt-5-mini`, `gpt-5-nano`, `gemini-2.5-flash`, `gemini-2.5-flash-lite`, `mistral-small`; refused `gpt-6-luna`, `claude-haiku-5.5`, `claude-haiku-4.5`, `gemini-3-flash`, `deepseek-v3.2`. `gpt-5-mini` returned no output; `gemini-2.5-flash` failed 4/9 (reasoning cut the JSON off). `gemini-2.5-flash-lite`: 9/9 local, 12/12 live.
- Live: 2-4 s per scorecard; roughly $0.0005 each, paid from the free credit. Risk: free-tier rate limits under a burst of users. Fallback `claude-haiku-5.5` is not free-tier, so it only helps after paid credit. Results in EVALS.md (F7 run log).

## Pre-build checks (10 Dec)

- Claude Code (desktop app) 2.1.335, meets the 2.1.280 minimum for Opus 5.5. Mission control runs on Opus 5.5.
- Vercel MCP connected (account and team queries work). Playwright loaded the live URL at 375px phone width: page renders, only error is a missing favicon (harmless). Screenshot: `docs/screenshots/v0.1-placeholder-phone.png`.
- Decision (updated 10 Dec): no timetable. Freddie and Xavi build at random times; tasks have no due dates. Submit well before the event's hard close.
- Feedback list: public template `docs/FEEDBACK_PEOPLE.md` (IDs only); real names go in private `CLAUDE.local.md`.

## Daily sync (3 lines each)

_(Shipped / Next and owners / Blockers)_

- 13 Dec: Nebius power-up dropped, no spend; scoring stays on Gemini flash-lite (AI Gateway). F16 cut, branch fred/F16 deleted.

## Feedback gate (2/2/1)

| Step | Detail | Done |
|------|--------|------|
| Tested project 1 | name, link, notes left | |
| Tested project 2 | name, link, notes left | |
| Note received 1 | who, what they said | |
| Note received 2 | who, what they said | |
| Feedback-driven update | version, what changed, which note it answers | |

## Real people and usage

| Date | Where posted / who | Ask | Response | Usage numbers |
|------|--------------------|-----|----------|---------------|

## Demo captures

| Date | Version | File / link |
|------|---------|-------------|
- 10 Dec: Freddie upgraded ElevenLabs to Starter ($6/mo, 75 call minutes/month) so the test-off can run the full 6.1 tests. Plan: cancel renewal after the hackathon. Minute budget: ~35 test-off, the rest for the beta (behind F4b rate limits).

## Overnight run (10 Dec, Claude, approved in advance by Freddie)

Shipped (all merged with a merge commit, deploys READY, PR links on the board):
- F7 scoring route + scorecard (v1.0): https://github.com/bowmanstudios1-afk/merry-shipmas/pull/11. Live scoring returns 502 until the AI Gateway has a card (step 1 below).
- F8 one voice wire (v1.1): https://github.com/bowmanstudios1-afk/merry-shipmas/pull/12. /call/dave is on real ElevenLabs; wire now in lib/voice/ (Xavi's); test page and @openai/agents gone.
- F9 + F12 design pass (v1.2): https://github.com/bowmanstudios1-afk/merry-shipmas/pull/13. New landing, /log page, polished call screen, talk-time bar. "Call Dave" says "Opening soon" until F4b flips `CALLS_OPEN` in app/page.tsx.

Skipped: F4b, F10, F11 and all X tasks (wait on Xavi or need live voice). No live calls made (0 minutes). Board statuses untouched.

Freddie, do this in the morning:
1. AI Gateway: add a card at https://vercel.com/bowman-studios/~/ai-gateway and set a $5 monthly budget (steps in the v1.0 entry). Then tell Claude "Gateway is on" so it runs the F7 evals live.
2. At home with headphones (not school Wi-Fi): one real call at https://merry-shipmas-ten.vercel.app/call/dave (steps in the v1.1 entry).
3. Look at the new site on your phone: https://merry-shipmas-ten.vercel.app and /log.
4. Show the landing page to a stranger for 5 seconds; can they say what it is? (F12's done-when.)
5. Tick on the board when you're happy: F8, F9, F12 (F7 after step 1 works).
6. Tell Xavi: lib/voice/ is his now, and package.json gained `ai` (for scoring).
