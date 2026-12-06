---
status: done
owner: qa-tester
priority: medium
---
# Run the baseline smoke test

## Goal
Run the smoke test from agents/qa-tester.md on main, on desktop and a phone viewport, and record the results as the baseline.

## Done when
- [x] outputs/qa-tester/qa-baseline-smoke-test-report.md has pass/fail per step, and every bug found has its own report

## Context
[[context/about]] · [[agents/qa-tester]]

## Log
- 2026-12-06 qa-tester: ran the smoke test in headless Chromium 158 (Playwright) on desktop 1280x720 and iPhone 13 landscape + portrait (game code = 840efd0). 0 console errors. 1 game bug (portrait tip covers RELOAD), 2 docs / test plan bugs (startDrive hook, Kruidenbeurs gating). Gamepad, audio and the street driving leg were not tested (headless).

## Result
[[outputs/qa-tester/qa-baseline-smoke-test-report]] · bugs: [[outputs/qa-tester/bugs/portrait-shooki-tip-covers-touch-buttons]] · [[outputs/qa-tester/bugs/readme-drive-hook-outdated]] · [[outputs/qa-tester/bugs/kruidenbeurs-hidden-until-tutorial]]

## Review (2026-12-06, Claude for the human)
Accepted. All three bugs are closed: the portrait tip (#19, plus the tap-to-read and open-card fixes in this review), the drive hook (#37, `__sme.driveNow()`), and the Kruidenbeurs gating (docs; the game is right). Smoke steps 3 and 5 are updated. Not covered yet, as the report says: the street leg, a real park in the ring, a full clear by hand, gamepad, audio and real phones. That's the next run, on the Pixel / OnePlus Pad.
