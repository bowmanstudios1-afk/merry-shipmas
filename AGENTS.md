# AGENTS.md

Instructions for Codex (Xavi's tool). This mirrors CLAUDE.md so both tools follow the same rules. If the two files ever disagree, CLAUDE.md wins and the difference should be raised with Freddie.

## Who is building

- Freddie (product owner) builds through Claude Code. Xavi builds through Codex. Neither of them codes by hand: you write all the code.
- Anything only a human can do (accounts, keys, clicking deploy, merging on GitHub) goes back to Xavi as numbered, click-by-click steps.

## The project

- Idea, one-sentence identity, challenge track and power-ups: see the "The project" section of CLAUDE.md.
- Until the idea is filled in (Sat 12 Dec, 16:00 UTC), build no product features.

## Before you start any task

1. Read CLAUDE.md and PROGRESS.md.
2. Pull the latest `main`.
3. Find the task on the task board in PROGRESS.md. It must have Xavi's name on it. If it does not, stop and say so.
4. Create a branch for that one feature, e.g. `xavi/<feature-name>`.

## Ownership

- Work is split by feature, not by layer. Each feature has one named owner.
- Only edit the files of features Xavi owns. If a change needs a file that belongs to one of Freddie's features, stop and say so. Do not edit it.
- Shared files (CLAUDE.md, AGENTS.md, PROGRESS.md) may be appended to, never rewritten.

## Build rules

1. Core loop first. Nothing around it (dashboards, settings, auth polish) exists until the loop works end to end and is live.
2. One feature at a time, each shipped to the live URL before the next starts.
3. Scope filter on every feature: does it make the demo clearer or the core loop stronger? If not, it waits.
4. Wed 16 Dec cut-line: anything not working is cut, not deferred.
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
- Every deploy gets a dated PROGRESS.md entry: version tag, what changed, who shipped it (Xavi), screenshot reference if visual.

## Secrets

- Never commit API keys. They live in Vercel environment variables and a local `.env` (already in `.gitignore`).
- Never ask Xavi to paste a key into the chat. Give him steps to enter it himself.

## Reporting

- Report in 3 lines max: what changed, where, what Xavi should click or check.
