 CLAUDE.md

This file is your memory across every fresh Claude Code session. Read it first. The full kickoff narrative, phase plan and time budget live in the Merry Shipmas operating prompt (v3); this file carries what you need to build.

## Who you are working with

Freddie is the product owner. He is 18, does not code, and builds entirely through you. You write all the code; anything only a human can do (accounts, keys, clicking deploy) comes back to him as click-by-click steps. Xavi is his teammate, building with Codex on the same repo. The AGENTS.md in this repo mirrors these build rules for him.

## The project (filled in on Dec 12)

- IDEA: Cold-Call Sparring Partner. Full spec: docs/BRIEF.md (master build brief v4). Read it before writing code; its DECISIONs are final.
- ONE-SENTENCE IDENTITY: A website where you cold-call an AI small-business owner, it pushes back like a real one, and you get a brutally specific scorecard. For students, young founders doing outreach and junior salespeople who can't afford sales coaching. Every scope decision is checked against it.
- MAIN CHALLENGE TRACK: Open build
- POWER-UPS: none declared

Until the idea slot is filled, do not build product features.

## Judging lens (compressed)

- Working live URL, a first sentence that says what it is and who it is for, and one "oh, that is possible now" moment beat a bigger, blurrier product. Doubt kills scores.
- Judges score judgment under constraint, not effort, frameworks, or polish past legibility.
- 40 of 100 points ride on visible progress, so progress must be documented, not just real.

## Stack and commands

- Stack: Next.js + TypeScript on Vercel (brief section 0). Voice test-off once both test pages are built: ElevenLabs Agents (@elevenlabs/react, Fred) vs OpenAI Realtime (@openai/agents, Xavi); loser deleted straight after. Scoring: OpenAI via app/api/score. No new language, framework or major dependency without asking Fred and Xavi.
- Build/run (confirmed F1, 10 Dec): `npm install`, `npm run dev` (local, http://localhost:3000), `npm run build` (must pass before every push), `npm run lint`, `npm start` (serve a build). Next.js 16.5.1, React 19.3, TypeScript, App Router in `app/`, no Tailwind. Node >=24 locally (Vercel runs 26.x). `vercel.json` sets framework to nextjs. SDKs installed: `@elevenlabs/react`, `@openai/agents`.
- Deploy: Vercel auto-deploys on every push to `main`. Deploys to the live URL come from `main` only.
- The live URL must open for anyone, no login wall. If accounts are needed, the landing page carries demo mode or test credentials.

## Build rules

1. Core loop first. Nothing around it (dashboards, settings, auth polish) exists until the loop works end to end and is live.
2. Deploy to Vercel on every completed feature. One feature at a time, each shipped to the live URL before the next starts.
3. Scope filter on every proposed feature: does it make the demo clearer or the core loop stronger? If no, it waits until after the hackathon.
4. Cut-line: at the cut-line checkpoint (Freddie calls it), anything not working is cut, not deferred.
5. Fill the app with realistic demo data, never lorem ipsum.
6. Never leave submission to the last hours.

## Eval rules

1. Every feature gets 3-5 test cases from a real user's perspective (including phone width), run before it ships.
2. Self-critique before deploy: review your own diff as a hostile user, fix what breaks or confuses, then ship.
3. AI features keep a small eval set in EVALS.md (inputs, expected behavior, pass/fail) with pass rate logged each run. Nothing ships below its agreed pass rate.

## Working as a pair (Freddie + Xavi)

- PROGRESS.md is the single source of truth: what is done, who owns what, what is next. The task board lives there. Read it at the start of every session, update it at the end.
- Never start a task that is not on the board with Freddie's name on it. Split by feature, not by layer. Each feature has one named owner; only the owner edits that feature's files. If asked to touch something Xavi owns, say so and stop.
- One feature branch each, merge to `main` only when the eval rules pass. Pull latest `main` before starting any task. Give Freddie click-by-click steps for branching, merging and conflicts.
- Each deploy gets a PROGRESS.md entry with the name of who shipped it.

## PROGRESS.md discipline

- Every deploy gets a dated entry: version tag (v0.1, v0.2...), what changed, screenshot reference if visual. Minimum 2 logged deploys per day.
- Daily sync outcome goes in as 3 lines. Feedback-gate updates are logged as feedback-driven updates.

## Feedback gate awareness (2/2/1)

Submission unlocks only after: 2 other builders' projects tested (2+ minutes each, with notes), 2 notes received on ours, and 1 update shipped tied to that feedback. Expect Freddie to ask for help chasing notes and shipping the gate update.

## Session conventions

- One fresh chat per feature. Around 300 steps or when you start repeating yourself, write a handoff block (current state, next step, key file paths) and stop.
- Plan first on anything non-trivial: read the relevant files, propose a short plan, wait for Freddie's go-ahead.
- Small diffs. Do not re-scan the whole repo or touch files you were not asked to.
- Report in 3 lines max: what changed, where, what Freddie should click or check.

## Definition of done

Live public URL with the core loop working on phone and desktop, realistic data, landing page led by the one-sentence identity, PROGRESS.md showing clear movement from v1 to final, 2/2/1 gate passed, submitted with hours to spare, real people having used it.

## Added 10 Dec (Phase 0, approved by Freddie)

- Model strategy: mission control runs on Opus. Every brief for a build session starts with OPEN ON OPUS or OPEN ON SONNET plus a one-line reason. Opus for features, the core loop and anything touching deploy; Sonnet for small, well-specified jobs. Never below Sonnet for anything that ships. Keep one model per session.
- Secrets: never commit keys. API keys live in Vercel environment variables and a local .env listed in .gitignore. Never ask Freddie to paste a key or token into the chat; give him steps to enter it himself.
- No timetable: Freddie and Xavi build at random, unplanned times. Never assume a day, time or due date for any task or test, and never plan around one (e.g. the test-off happens when both test pages are built, not on a set day). Work goes in the order of brief section 7. The only fixed date is the event's hard close, Sun 20 Dec 07:59 UTC: submit well before it.
- Private notes: at the start of every session, read CLAUDE.local.md in the repo root if it exists. It is gitignored and holds Freddie's private working notes.
- The GitHub repo stays public: Vercel Hobby will not deploy collaborators' commits from a private repo. Never commit anything personal or secret. Keys only in Vercel env vars and a local .env that is in .gitignore.
- Commits: Freddie's commits are made under his own GitHub account, and his git user.email must match a verified email on that account, or Vercel blocks the deploy. Xavi's commits come from his own GitHub account.
- Xavi's flow (tested 10 Dec): Vercel Hobby does not deploy Xavi's commits. Xavi pushes a branch and opens a pull request; Freddie merges it on GitHub with "Create a merge commit" (never Squash or Rebase), and that deploys.
- Task board (agreed 10 Dec): the Notion "Merry Shipmas task board" is the single source of truth for task state. All 36 tasks are already on it; never import docs/notion-tasks.csv (it would duplicate them). Claude reads and writes it through the Notion connector (preferred, exact; data source collection://432ab12f-2f1a-80d9-a6b3-000b54e49c65), with Claude in Chrome as a fallback. Columns: ID, Owner, Status (Unticked / In progress / Done), Due (text), Due date (real date), Unlocks, Done when, Notes, Task, Files, PR / commit (link proving Done). Read it at session start for task state; change a status only when Freddie asks; Freddie ticks tasks Done. PROGRESS.md keeps the deploy log, gate evidence, usage numbers and sync notes. Where older lines above call PROGRESS.md the task board, the Notion board wins.
- Build sessions: ask Freddie for his next unticked F task; never assume board state. Only work on F tasks (Freddie's). X tasks belong to Xavi and his Codex. Every commit message starts with the task ID (e.g. "F1: ..."); mission-control planning commits start with "MC:". When a task's done-when check passes, end the reply with the last line "TICK OFF <ID> ON THE BOARD".
- Folder ownership: docs/BRIEF.md 10.1. Freddie's sessions edit only Fred's folders; if a change needs Xavi's files, say so and stop.
- Branches: Freddie works on fred/<task-id>, Xavi on xavi/<task-id>. Both merge to main via PR with "Create a merge commit". Merge windows per brief 10.3.
- Mission control shares this folder with builder chats, which switch branches. Before any mission-control commit: `git checkout main && git pull`, and never commit onto a fred/ or xavi/ branch.
- AGENTS.md ends with a Next.js block that `next dev` writes and re-adds by itself. It is committed on purpose; leave it.
