# README: `__sme.startDrive()` and the Oofmobiel drive section are out of date

> **Fixed (2026-12-06):** the README's drive section now describes `js/rit.js` (street, snelweg, afrit), the real controls, pay and par; the layout table lists `js/rit.js`; and `__sme.driveNow()` jumps straight onto the snelweg. Smoke test step 5 uses it.

- **Severity:** minor (docs / test tooling; the game itself works)
- **Device + browser + input:** any. Found on desktop 1280x720, headless Chromium 158.0.8127.88 (Playwright 1.63.0), keyboard and test hooks.
- **Branch or commit:** `feature/agent-vault` @ b39d0da (game code the same as `840efd0`, no `browser-game/` changes in between) *(commit ids from before the 2026-12-06 history rewrite: they no longer exist)*

## Steps to reproduce
1. Serve `browser-game/` and open http://localhost:8765, click NEW GAME.
2. In the console run `__sme.startDrive()`, then check `__sme.oofDrive.active`.

## Expected
`browser-game/README.md` ("Oofmobiel drive") says: *"Test hook: `__sme.startDrive()` jumps straight into the drive"*.
So the drive should start and `__sme.oofDrive.active` should be `true`.

## Actual
- `__sme.startDrive()` returns `undefined` and `__sme.oofDrive.active` stays `false`. It only plans a route:
  `__sme.tripPlan` is set (`to: "Oude Kaaswijk"`) and a toast says *"ROUTE · OUDE KAASWIJK: Get in the Oofmobiel and drive east along the kade to the A10 oprit"*.
  The cause is the wrapper around `oofDrive.start` in `js/main.js` (around line 4575): a trip from home now waits for Eddy at the oprit.
  The motorway part only starts through `opritGo()` / `oofDrive.go()`.
- Other drift in the same README section:
  - The layout table lists `js/drive.js` ("The Oofmobiel drive between districts: a top-down city level…"). That file does not exist. The drive is `js/rit.js` (street, then the A10 ring road, then the afrit), not a top-down city.
  - Drive controls: the README says **E / Space honk**. The in-game hint bar says **H claxon**, and adds C cruise, +/- and B banaan (bananas).
  - "Arrive by parking in the yellow ring on the Frietwijk plaza" and "par 1:00". The game shows `par 1:15` on the A10 HUD, and the ring is at the end of afrit S100.
- Smoke test step 5 (`agents/qa-tester.md`) depends on this hook, so it can't be run as written.

## Workaround used in the smoke test
`__sme.startDrive()` (sets the route), then `__sme.driveOof()` (Eddy gets in the van), then
`__sme.oofDrive.go({ ...__sme.tripPlan.o, skipStreet: true })` to do what `opritRun()` does. After that, the van was moved onto `__sme.oofDrive.PARK` at speed 0 and the run finished (`run.over = true`).

## Proposed fix (for the lead developer / docs owner)
- Update the README: either document the new flow (`startDrive()` plans a route; `driveOof()`; drive east to the oprit) or add a real "jump into the drive" hook, e.g. `__sme.startDriveNow()` that calls `oofDrive.go({..., skipStreet: true})`.
- Replace `js/drive.js` with `js/rit.js` in the layout table and update the drive controls.
- Update smoke test step 5 in `vault/agents/qa-tester.md` to match.

## Screenshot / console output
- [desktop-07-drive-start.png](../screenshots/desktop-07-drive-start.png): the A10 phase after `oofDrive.go(...)`, with the in-game control hints at the bottom.
- Console: no errors or warnings.
