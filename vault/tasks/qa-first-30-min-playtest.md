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

## Review (2026-12-06, Claude for the human)
Accepted. The main finding (no blend money in 30 minutes) is fixed: Chapter 0 now has the first batch and the sale to Schmatzel (#27). Bugs fixed: the two counters, the cut-off day line and the kilo amounts (#26), the sell-all chip and the popups over Buy (#26, #19), the bike through the shop front and the holster banner (#30), the portrait (#32), money without leading zeros (#31), the guide arrow on the HUD (#26). Still open: the pawn shop door blocking the way out, the Sell button jumping after each sale, snagging on boxes and the mixing table, and no way to see how long a market day is. The last box (a human repeats the test on the Pixel or OnePlus Pad) stays open; this task is done when that's ticked.
