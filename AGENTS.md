# AGENTS.md

Instructions for Codex (Xavi's tool). This mirrors CLAUDE.md so both tools follow the same rules. If the two files ever disagree, CLAUDE.md wins and the difference should be raised with Freddie.

## Who is building

- Freddie (product owner) builds through Claude Code. Xavi builds through Codex. Neither of them codes by hand: you write all the code.
- Anything only a human can do (accounts, keys, clicking deploy, merging on GitHub) goes back to Xavi as numbered, click-by-click steps.

## The project

- Cold-Call Sparring Partner: a website where you cold-call an AI small-business owner, it pushes back like a real one, and you get a brutally specific scorecard.
- Full spec: docs/BRIEF.md (master build brief v4). Read it before writing code. Its DECISIONs are final. If something is missing, stop and ask Fred and Xavi.
- Stack: Next.js + TypeScript on Vercel. Voice engine: ElevenLabs Agents (@elevenlabs/react), chosen 10 Dec; the OpenAI test-off is cancelled. Xavi owns the voice wire in lib/voice/, limits (lib/limits.ts) and storage. OpenAI is used only for scoring (Fred's /api/score).

## Before you start any task

1. Read CLAUDE.md and PROGRESS.md.
2. Pull the latest `main`.
3. Ask Xavi for his next unticked X task from the Notion board. Never assume board state. Only work on X tasks (Xavi's); F tasks belong to Freddie.
4. Create a branch for that one task: `xavi/<task-id>`, e.g. `xavi/X2`.
5. Every commit message starts with the task ID, e.g. "X2: dumbest OpenAI test page".
6. When the task's done-when check passes, end your reply with the last line "TICK OFF <ID> ON THE BOARD".

## Ownership

- Work is split by feature, not by layer. Each task has one named owner.
- Xavi may edit only the folders listed for XAVI in docs/BRIEF.md section 10.1 (app/test/openai/, app/api/session/openai/, lib/voice/, app/api/calls/, lib/store/, lib/limits.ts, .env.example). Dependencies go through Freddie (package.json): list what you need in the PR description.
- Only edit the files Xavi owns. If a change needs a file that belongs to one of Freddie's features, stop and say so. Do not edit it.
- Shared files (CLAUDE.md, AGENTS.md, PROGRESS.md) may be appended to, never rewritten.

## Build rules

1. Core loop first. Nothing around it (dashboards, settings, auth polish) exists until the loop works end to end and is live.
2. One feature at a time, each shipped to the live URL before the next starts.
3. Scope filter on every feature: does it make the demo clearer or the core loop stronger? If not, it waits.
4. Cut-line (at the checkpoint Freddie calls): anything not working is cut, not deferred.
5. Realistic demo data only. Never lorem ipsum or "asdf".
6. The live URL opens for anyone, with no login wall. If accounts exist, the landing page offers a demo mode or test credentials.
7. Small diffs. No unrequested refactors, no rewriting files you were not asked to touch.

## Eval rules (must pass before merging to main)

1. Write 3 to 5 test cases from a real user's view, including a phone-width screen (375px). Run them.
2. Review your own diff as a hostile user. List what breaks or confuses, fix it.
3. AI features: add an eval set to EVALS.md (inputs, expected behaviour, pass/fail), log the pass rate, and do not ship below the agreed rate. Live AI calls must have a usage cap or rate limit.

## Shipping

- Vercel deploys automatically on every push to `main`, but on our Hobby plan it does NOT deploy commits made by Xavi (tested 10 Dec).
- So Xavi never pushes to `main`. Push the feature branch, open a pull request into `main`, and tell Freddie. Freddie merges it with "Create a merge commit" (not Squash, not Rebase), which deploys. Only open the pull request when the eval rules pass.
- Run `npm run build` before every push. If it fails, do not push.
- Every deploy gets a dated PROGRESS.md entry: version tag, what changed, who shipped it (Xavi), screenshot reference if visual.

## Secrets

- Never commit API keys. They live in Vercel environment variables and a local `.env` (already in `.gitignore`).
- Never ask Xavi to paste a key into the chat. Give him steps to enter it himself.

## Reporting

- Report in 3 lines max: what changed, where, what Xavi should click or check.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
