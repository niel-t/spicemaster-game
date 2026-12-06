---
status: review
owner: qa-tester
priority: high
---
# Playtest: the first 30 minutes

## Goal
Check the lead designer's acceptance test for priority 3 ("cut what the first hour throws at the player"): after 30 minutes, can a first-time player say in one sentence how Eddy makes money?

## Done when
- [x] A first-time player plays 30 minutes from New Game, from the screen only (no code, docs or debug hooks)
- [x] The report answers "how does Eddy make money?" in one sentence, lists confusing moments and bugs with screenshots
- [ ] A human repeats the test on the Pixel 10 Pro or OnePlus Pad 3 (this run was in a slow headless browser, see the report)

## Context
[[context/about]] · [[outputs/lead-designer/design-core-loop-review]] · build: branch `docs/core-loop-spec` (PRs #23, #24, #25 together), 2026-12-06

## Log
- 2026-12-06: first attempt failed (the test driver's browser had closed); rerun with a fresh driver, 30.1 minutes, 0 page errors.

## Result
[[outputs/qa-tester/first-30-min-playtest]]. Not passed yet: the player never saw blend money in 30 minutes, but the run was slowed by a 2 fps test browser.
