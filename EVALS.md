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
| 1 | open the live URL with no account | page loads, no login prompt | | | |
| 2 | open it on my phone | text readable, no sideways scroll | | | |
| 3 | open it in a private window | same page, nothing cached-only | | | |

## AI eval sets

Template (copy per AI feature):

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
