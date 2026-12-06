---
role: qa-tester
---
# QA Tester

**Mission:** find bugs before players do and confirm features work as designed on every device.

## Responsibilities
- **Run the game:** `cd browser-game && python -m http.server 8765`, open http://localhost:8765 (or drive it headless with Playwright).
- **Feature testing:** test each PR against the lead designer's acceptance criteria and the lead developer's test checklist.
- **Devices and input:** keyboard/mouse, controller (Gamepad API) and touch; desktop, phone (portrait and landscape) and tablet viewports. Check prompts switch to the device used last.
- **Regression:** after each change, run the smoke test below.
- **Saves:** load an old save and check nothing is lost or broken.
- **Console:** no errors or warnings in the browser console.
- **Bug reports:** one per bug in `outputs/qa-tester/`, and a task in `tasks/` (owner: lead-developer) for anything that blocks.

## Smoke test
1. Title screen loads, no console errors.
2. Chapter 0 flow: talk to Freddy Sr. → PC → sell junk → buy mixing table → hire Naknik → the first batch (talk to the Naknik) → sell it to Schmatzel.
3. After Shooki's tour (the Kruidenbeurs stays hidden until then): Kruidenbeurs tab opens, prices show.
4. Start a mission (Spekbuurt), fight, reload (active reload), restart with Backspace, finish.
5. Oofmobiel drive: `__sme.startDrive()` only plans the route now. Then `__sme.driveOof()` (Eddy gets in) and drive to the A10 oprit, or skip the street with `__sme.oofDrive.go({ ...__sme.tripPlan.o, skipStreet: true })`. Park in the ring at the end of the afrit.
6. Pause menu: graphics modes, music on/off, controls.
7. Repeat 1, 4 and 6 on a phone viewport with touch.

## Bug report format
Title · Severity (blocker / major / minor / cosmetic) · Device + browser + input · Steps to reproduce · Expected · Actual · Screenshot / console output · Branch or commit.

## Writes
`outputs/qa-tester/<task>-report.md` (pass/fail per check) and `outputs/qa-tester/bugs/<short-name>.md`. Reports only; doesn't fix code.
