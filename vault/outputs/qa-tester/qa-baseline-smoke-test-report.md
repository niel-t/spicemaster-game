# QA baseline smoke test report

Task: [[tasks/qa-baseline-smoke-test]] · Role: [[agents/qa-tester]] · Date: 2026-12-06

## Summary
- **The game runs.** Title screen, Chapter 0, the PC, Spekbuurt (fight, active reload, jam, restart, results, exit by van), the A10 drive and the pause menu all work on desktop and on an emulated iPhone 13 (landscape and portrait).
- **Console is clean:** 0 page errors, 0 console errors, 0 failed requests in any run. The only warnings are 5 per run from WebGL / SwiftShader: 4x "GPU stall due to ReadPixels" and 1x three.js "KHR_parallel_shader_compile extension not supported". Both come from the headless software renderer (see below).
- **1 real game bug:** in phone **portrait**, Shooki's "First raid" tip covers WISSEL / RELOAD / ACTIE, and a RELOAD tap lands on "no more tips" ([bug](bugs/portrait-shooki-tip-covers-touch-buttons.md), minor).
- **2 docs / test plan bugs** that block parts of the smoke test as written:
  - `__sme.startDrive()` no longer "jumps straight into the drive", and the README's drive section (`js/drive.js`, controls, ring) is out of date ([bug](bugs/readme-drive-hook-outdated.md), minor).
  - The Kruidenbeurs doesn't appear when the mixing table is bought. Shooki's tutorial unlocks it after Chapter 0 ([bug](bugs/kruidenbeurs-hidden-until-tutorial.md), minor).
- **Not tested:** real gamepad, real audio output, the street leg of the drive (headless runs at about 2.5 fps), and clearing all 16 Lampas by hand (a forced clear hook was used instead).

| Viewport | Pass | Fail | Not tested / partial |
|---|---|---|---|
| Desktop 1280x720 | 1, 2, 3*, 4, 6 | – | 5 partial (hook-assisted, street leg not tested) |
| iPhone 13 landscape 664x390 | 1, 4, 6 | – | – |
| iPhone 13 portrait 390x664 | 1, 6 | 4 (RELOAD blocked by the tip; the rest of step 4 passes) | – |

\* Step 3 passes once the tutorial is moved on one step with a hook; see the notes.

## Environment
- Game: `browser-game/` served with `python3 -m http.server 8765`, http://localhost:8765
- Repo: branch `feature/agent-vault`, `git rev-parse --short HEAD` = **b39d0da** at report time (ids from before the 2026-12-06 history rewrite; they no longer exist) (840efd0 when the run started; the commits in between are vault-only, with no `browser-game/` changes, so the game code is the same as `main`)
- Browser: headless Chromium **158.0.8127.88** (Playwright 1.63.0, Node 22.23.5), `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader`. WebGL rendered correctly, at about **2.5 fps** (software rendering).
- Viewports (deviceScaleFactor 1):
  - Desktop 1280x720, keyboard + mouse
  - Playwright `iPhone 13` landscape: 664x390 viewport, isMobile, hasTouch, iPhone user agent, touch input
  - Playwright `iPhone 13` portrait: 390x664, same as above. This is Chromium with an iPhone profile, not real iOS Safari / WebKit.
- Scripts (in a session scratchpad, not committed; gone now): `qa/` (`desktop.js` real-input Chapter 0, `rest.js` title / Kruidenbeurs / pause, `m2.js` mission + drive, `street.js` street driving). Not committed.

## How each step was driven
- **Movement:** walking with WASD at 2.5 fps is too slow to script, so Eddy was teleported next to each target (`__sme.player.position.set`). The **interaction itself** was always the real key or tap (E / Space / F / R / Backspace / P, clicks, taps on the touch buttons, a CDP touch drag on the right thumbstick).
- **Hooks used:**
  - On phone, `__sme.talkDad/sellItem/buyTable/hireNaknik` fast-forward Chapter 0 (the desktop run did it with real input).
  - `__sme.tutorial.next()` unlocks the Kruidenbeurs.
  - `__sme.startLevel('spekbuurt')` starts the mission, with a Makarov put in `state.loadout` to test reload.
  - `__sme.mission.debugClear()` finishes the mission.
  - `__sme.startDrive()`, `__sme.driveOof()`, `__sme.oofDrive.go({...skipStreet:true})` and moving the van onto `oofDrive.PARK` cover the drive.
  - On phone, `P.invT` keeps Eddy alive after the first kill: at 2.5 fps the Lampas win every gunfight before the next scripted input.
- **Perfect reload:** the first R / RELOAD was a real key or tap. The second press has to land in a 0.21 s window, so it was sent as a `keydown` KeyR from inside the page when the reload timer was in the window. The **jam** (a miss) used two real presses or taps.

## Results per step

| # | Check | Desktop 1280x720 | Phone landscape (touch) | Phone portrait (touch) | Notes |
|---|---|---|---|---|---|
| 1 | Title screen loads, no console errors | **Pass** | **Pass** | **Pass** | Menu: NEW GAME / CONTROLS / MUSIC ON / LETTERTYPE AERO / CREDITS (no Continue on a fresh profile, as expected). 0 errors. |
| 2a | Talk to Freddy Sr. | **Pass** | n/a | n/a | Prompt "[E] Talk to Dad", E opens the dialogue, Space advances 9 lines, then step = `list` and toast "KEYS RECEIVED". |
| 2b | List 6 junk items | **Pass** | n/a | n/a | E at each: "[E] List for sale: Döner Grill Turbo 3000" … "Pita oven Vulkaan", 6/6, then step = `sell`. |
| 2c | PC, sell junk | **Pass** | n/a | n/a | "[E] Kaasdows XL · log in", boot screen (click to skip), Kaasplaats with 6 sell buttons, all sold for W 24.425, "ALL SOLD!", step = `hire`. |
| 2d | Buy mixing table | **Pass** | n/a | n/a | "Buy mixing table" program, W 6.000, `state.table = true`. |
| 2e | Hire Naknik | **Pass** | n/a | n/a | Naknik Uitzendbureau, cheapest hire, `naknik = 1`, step = `dad2`. |
| 3 | Kruidenbeurs opens, prices show | **Pass\*** | not in scope | not in scope | \*No Kruidenbeurs icon after Chapter 0 step 2e; Shooki's tour unlocks it later ([bug](bugs/kruidenbeurs-hidden-until-tutorial.md)). After `tutorial.next()`: title "Kruidenbeurs.kl · Spice prices, live-ish", market day 1, 3 spice rows with prices and Buy buttons. |
| 4a | Start mission (Spekbuurt) | **Pass** (hook) | **Pass** (hook) | **Pass** (hook) | Drive-in intro plays. Skipped with E (desktop) or a tap on the screen (phone). The skip label shows no key on touch ("OVERSLAAN ▸▸"), as it should. |
| 4b | Fight | **Pass** | **Pass** | **Pass** | Desktop: mouse aimed at the nearest Lampas + F, killed, score 300, 1 kill. Phone: a drag past the right thumbstick ring fires: killed, score 300. On desktop Eddy died once in an earlier run at 2.5 fps (expected, not a bug). |
| 4c | Active reload | **Pass** | **Pass** | **Fail** | R / RELOAD with 3/8 rounds starts the reload (window 0.63–0.84 s of 1.4 s), the second press at 0.70 s gives an instant reload, 8/8. A miss gives `jam = true` and "VASTGELOPEN". **Portrait:** RELOAD can't be tapped while Shooki's "First raid" tip is open; the tap lands on "no more tips" ([bug](bugs/portrait-shooki-tip-covers-touch-buttons.md)). |
| 4d | Restart (Backspace / OPNIEUW) | **Pass** | **Pass** | **Pass** | The killed Lampas is back, score 0, HP 3/3, Eddy back at the entry, and the drive-in is not replayed. |
| 4e | Finish | **Pass** (hook) | **Pass** (hook) | **Pass** (hook) | `debugClear()`: results screen "SPEKBUURT UNLOCKED", grade C, W 9.000, territory owned. CONTINUE (E / tap), then "[E] Oofmobiel · drive home", then E / ACTIE: mission ends, back on the street. Clearing all 16 Lampas by hand was not tested. |
| 5a | `__sme.startDrive()` | **Fail (docs)** | – | – | It only plans a route (`tripPlan` to Oude Kaaswijk + a toast), and `oofDrive.active` stays false ([bug](bugs/readme-drive-hook-outdated.md)). |
| 5b | Drive the street leg | **Not tested** | – | – | E at the van gives "[E] Oofmobiel · drive to Oude Kaaswijk", and Eddy gets in. At 2.5 fps W/S/A moved the van only about 0.1–0.4 m in 3 s (speed 0.9 m/s), so this can't be judged headless. |
| 5c | A10 drive + park in the ring | **Pass** (hook) | – | – | Started with `oofDrive.go({...skipStreet:true})`: phase `ring`, HUD "Kipkruidenkwartier → Oude Kaaswijk, par 1:15". W for 3 s gives 16.5 m/s (+10 m). Van moved onto the ring at speed 0, then `run.over = true` (arrived), HP 100. Steering a real park in the ring was not tested. |
| 6a | Pause menu opens | **Pass** (P) | **Pass** (II tap) | **Pass** (II tap) | VERDER / INVENTARIS / KAART / MUZIEK AAN-UIT / GRAPHICS / LETTERTYPE / BESTURING / VOLLEDIG SCHERM. |
| 6b | Graphics modes | **Pass** | **Pass** | **Pass** | Cycles ENHANCED → PS1 RETRO → SIMPEL → ENHANCED; `localStorage spiceMasterEddy.gfx` follows (`enhanced/retro/simple`). Phones start on SIMPEL. The PS1 look is visible in the screenshot. |
| 6c | Music on/off | **Pass** (state) | **Pass** (state) | **Pass** (state) | MUZIEK AAN / UIT closes the menu and saves `settings.music:false`. Whether sound actually plays was **not tested** (headless has no audio output). |
| 6d | Controls | **Pass** | **Pass** | **Pass** | BESTURING: table with 15 rows + header (keyboard / controller / touch), TERUG returns. On phones the table is taller than the screen and scrolls (`.pbox overflow:auto`); TERUG is only reachable by scrolling. |
| 7 | Phone with touch (repeat 1, 4, 6) | – | **Pass** | **Fail** (4c only) | Touch UI shows on phones (thumb zones, ACTIE, II / KAART / INV / SPRINT, plus WISSEL / RELOAD / OPNIEUW in missions). SLAAN is hidden in missions by design (README: right thumb past the ring). |
| – | Controller (Gamepad API) | **Not tested** | **Not tested** | **Not tested** | No gamepad in headless Chromium. Prompt switching was checked for keyboard ↔ touch only (keyboard input switches the touch UI off, a tap switches it back on, as designed). |

## Console errors found
None. No `pageerror`, no `console.error`, no failed requests, in any of the runs (desktop real-input Chapter 0, desktop mission/drive, desktop pause, 3x landscape, 4x portrait).
Warnings, all from the headless software renderer, **not counted as game bugs**:
- `[.WebGL-…] GL Driver Message (OpenGL, Performance, GL_CLOSE_PATH_NV, High): GPU stall due to ReadPixels` (about 4 per run, SwiftShader)
- `THREE.WebGLRenderer: KHR_parallel_shader_compile extension not supported.` (1 per run). SwiftShader lacks the extension. It may also show on some real GPUs or browsers, but it is harmless.

## Real game bugs vs headless limitations
**Game / docs bugs (reported):**
1. [portrait-shooki-tip-covers-touch-buttons](bugs/portrait-shooki-tip-covers-touch-buttons.md): minor, game (UI).
2. [readme-drive-hook-outdated](bugs/readme-drive-hook-outdated.md): minor, docs / test hook.
3. [kruidenbeurs-hidden-until-tutorial](bugs/kruidenbeurs-hidden-until-tutorial.md): minor, docs / test plan (the game's behaviour looks intended).

**Headless limitations (not bugs):**
- About 2.5 fps with SwiftShader. Driving the street, walking and fair gunfights can't be judged. Lampas AI runs on real time, so they out-shoot a script that acts once per frame.
- No gamepad and no audio output.
- iPhone emulation is Chromium with an iPhone user agent and touch, not WebKit. Safe-area insets (notch) are not emulated.

**Observations (no bug filed):**
- The interaction prompt says "Talk to Dad" while the objective and dialogue say "Freddy Sr." (and "Pa" after he returns). Probably deliberate (Eddy's point of view).
- Shooki's tip cards can stay up for a long time on desktop. They cover the bottom-left HUD and part of the PC window, but they never blocked an input on desktop.
- On phones the pause "BESTURING" table needs scrolling to reach TERUG. That is fine, but worth a look by the UI/UX designer.
- The game lowers its quality to SIMPEL on phones by itself.

## Screenshots
All at deviceScaleFactor 1 (desktop scaled to 960 px wide, 256 colours).
- [desktop-01-title.png](screenshots/desktop-01-title.png): title screen
- [desktop-02-pc-kaasplaats.png](screenshots/desktop-02-pc-kaasplaats.png): Kaasdows PC, Kaasplaats (Chapter 0)
- [desktop-03-kruidenbeurs.png](screenshots/desktop-03-kruidenbeurs.png): Kruidenbeurs with prices
- [desktop-05-mission-fight.png](screenshots/desktop-05-mission-fight.png): Spekbuurt after the drive-in, first kill
- [desktop-06-mission-results.png](screenshots/desktop-06-mission-results.png): results screen (forced clear)
- [desktop-07-drive-start.png](screenshots/desktop-07-drive-start.png): Oofmobiel on the A10 ring road
- [desktop-09-pause-gfx-ps1.png](screenshots/desktop-09-pause-gfx-ps1.png): pause menu, GRAPHICS: PS1 RETRO
- [phone-land-02-street-touch.png](screenshots/phone-land-02-street-touch.png): phone landscape, touch UI in the warehouse
- [phone-land-05-mission-fight.png](screenshots/phone-land-05-mission-fight.png): phone landscape, Spekbuurt touch HUD after the first kill
- [phone-land-08-pause.png](screenshots/phone-land-08-pause.png): phone landscape pause menu
- [phone-port-05-mission-fight.png](screenshots/phone-port-05-mission-fight.png): phone portrait, Shooki's tip covering WISSEL / RELOAD / ACTIE (bug)
- [phone-port-10-pause-controls.png](screenshots/phone-port-10-pause-controls.png): phone portrait, controls table

## Suggested follow-ups
- Lead developer: add a test hook that really jumps into the A10 drive, and fix the README drive section (bug 2). That makes smoke step 5 scriptable again.
- Update smoke test steps 3 and 5 in `agents/qa-tester.md` to the current flow (I didn't edit it, as it is outside my task).
- Re-run on a real phone (iOS Safari + Android Chrome) and with a real controller. Those are the gaps this baseline can't cover.
