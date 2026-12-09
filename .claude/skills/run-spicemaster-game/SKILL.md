---
name: run-spicemaster-game
description: Run, play, drive, screenshot or test Spice Master Eddy (the three.js browser game in browser-game/) headless - boot a save or a fresh game, end market days, open the Kaasdows PC tabs, start a raid, use combat debug hooks, tablet touch, and check a gameplay or balance change in the real game with no console errors.
---

# Run Spice Master Eddy

The game is plain ES modules in `browser-game/` (no build step). An agent drives it with
`.claude/skills/run-spicemaster-game/driver.mjs`: it serves `browser-game/` itself, boots it in headless
Chromium (Playwright), loads a save and runs **steps** in order: screenshots, keys, `eval` against the
`window.__sme` debug handle, end-of-day, raids, real touch taps. It exits 1 and prints the messages if the page threw.
Paths below are relative to the repo root.

## Prerequisites
Node 22, `python3` and the preinstalled Playwright + Chromium (`require('playwright')` resolves; don't
`playwright install`). Nothing to `npm install`: the repo has no package.json.

## Run (agent path)
```bash
node .claude/skills/run-spicemaster-game/driver.mjs --out /tmp/sme-shots state shot:home
```
Boots `browser-game/dev/saves/current-v2.json` (free play, day 2, W 25.000, Spekbuurt owned), prints a state line and
writes `/tmp/sme-shots/home.png`. About 25 s; every raid or PC step adds a few seconds.

Options: `--tablet` (OnePlus Pad 3, 1203x860, touch: the main platform) · `--phone` · `--hd` (deviceScaleFactor 2,
for screenshots a person will look at) · `--save <file>` / `--save fresh` (new game, Chapter 0 and the tutorial skipped)
· `--out <dir>` · `--port <n>`.

| Step | Does |
|---|---|
| `state` | `{step, day, money, rep, rank, raids, owned, naknik, raid:{alive}}` |
| `shot:NAME` | `<out>/NAME.png` |
| `wait:MS` · `key:CODE[:HOLDMS]` | e.g. `key:KeyW:1500` walks forward 1.5 s |
| `eval:JS` | expression with `S = window.__sme`; prints the JSON result |
| `day[:N]` | `S.econ.endDay()` N times (night mix, deliveries, report) |
| `pc[:TAB]` · `closepc` | Kaasdows PC: `rapport`, `meng`, `beurs`, ... (skips the boot splash) |
| `raid:LEVEL` | `S.startLevel(LEVEL)`, skips the drive-in; default `kroketkade` |
| `raidstate` | `{active, hp, alive, chasing}` |
| `tap:X,Y` | a real touch (CDP), not a mouse click |
| `repl` | more steps from stdin, one per line, `quit` ends |

### Gameplay recipes (all run as shown)
Trade loop: end two days, then read the report and the mixing screen.
```bash
node .claude/skills/run-spicemaster-game/driver.mjs --out /tmp/sme-shots state day:2 pc:rapport shot:rapport closepc pc:meng shot:meng
```
Jump to a late rank to test rank-gated mechanics (rank 3 Kruidenbaron = 14.000 rep; ranks are `RANKS` in `js/economy.js`):
```bash
node .claude/skills/run-spicemaster-game/driver.mjs --tablet --hd --out /tmp/sme-shots 'eval:(S.state.money = 500000, S.econ.ensure().rep = 14000, S.state.money)' state pc:meng shot:meng-rank3
```
Combat: arm Eddy, kill one Lampas, walk, then clear the floor to see the results screen (grade, pay bonuses):
```bash
node .claude/skills/run-spicemaster-game/driver.mjs --out /tmp/sme-shots raid:kroketkade raidstate 'eval:S.mission.debugGive("smg")' 'eval:(S.mission.debugKill(0), S.mission.debugFoes().filter(f=>f.alive).length)' key:KeyW:1500 raidstate shot:combat 'eval:S.mission.debugClear()' wait:5000 shot:results state
```
Tablet raid HUD (thumbsticks, WISSEL / RELOAD / ACTIE):
```bash
node .claude/skills/run-spicemaster-game/driver.mjs --tablet --out /tmp/sme-shots raid:spekbuurt shot:tab-raid 'eval:document.body.classList.contains("touch")'
```
Fresh game, and the REPL (for tmux: run it with `repl` and send lines):
```bash
node .claude/skills/run-spicemaster-game/driver.mjs --save fresh --out /tmp/sme-shots state shot:fresh
```
```bash
printf 'state\neval:S.state.money\nday\nquit\n' | node .claude/skills/run-spicemaster-game/driver.mjs --out /tmp/sme-shots repl
```

### Balance without a browser
```bash
cd browser-game && node tools/econ-sim.mjs
```
Imports the real `js/economy.js` and prints what each grade earns per client and blend in District 1.

Where the tuning lives (one named table each; change it, rerun the driver):
`js/economy.js` `RANKS`, `NAK_BY_RANK`, `KEY_ACCOUNTS`, `PRESSURE` (rivals), `CREDIT`, `COURIER_CUT`/`VISIT_*`, `MIX2_*`;
`js/loods.js` `MIXER_KG`; `js/arsenal.js` `WD` (weapons), `DMG`, `SHELL_CAP`;
`js/mission.js` `BOSS_HP`, `COMBO`/`BONUS` (grade and pay), `SHIELD`, `AI_TUNE` (enemy aim); levels in `js/levels/*.js`.

## Run (human path)
`cd browser-game && python3 -m http.server 8765`, open http://localhost:8765. Useless headless; use the driver.

## Gotchas
- **Controls follow the last device used** (`input.js` `setMode`): a key press flips a touch view to keyboard (desktop HUD,
  "Mouse aims" tips). The driver taps the left edge after its own key presses in `--tablet`/`--phone`; if you send `key:`
  steps on the tablet, add `tap:40,430` before a screenshot.
- **Owned levels are empty**: in the dev save Spekbuurt is already taken, so `raid:spekbuurt` has 16 foes all `alive:false`.
  Use an unowned level (`kroketkade`) for combat. `S.mission` does not expose the level id.
- **Foes are three.js objects**: `S.mission.enemies[i].userData.foe` holds `alive`, `hp`, `state`; `S.mission.debugFoes()` gives a flat summary.
- **Weapon ids are not the shop names**: the Uzi is `smg` (keys of `WD` in `js/arsenal.js`); a wrong id throws `reading 'mag'`.
- **`debugClear()` pays**: it ends the raid with results (money and `raids` go up, the joint becomes yours) and accuracy counts
  as full when nothing was fired. Use it for the results screen, not for balance numbers.
- **The PC boots a splash** ("click to skip") on the first open of a day: `pc:` dispatches the pointerdown on `#pcboot`.
- **`rankOf` is a module export** (`import('/js/economy.js')`), not on `S.econ`.
- **SwiftShader** renders 2-15 fps: give waits generously.
- **Project rule:** never screenshot The Russian (the pawnshop owner, `talkRussian`/`openShop`) outside scratch; his photo stays only in the Google doc.

## Troubleshooting
- `AssertionError ... endReadableNT` after the run: node's `fetch` keep-alive against the killed server. The driver probes with a TCP connect and calls `process.exit`; don't reintroduce `fetch` there.
- A PC screenshot shows only the Kaasdows logo: the splash wasn't skipped (see Gotchas).
- `driver: page.evaluate: TypeError ...`: your `eval:` threw in the page; the stack is printed and the exit code is 1.
