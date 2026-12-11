---
name: run-spicemaster-game
description: Run, play, drive, screenshot or test Spice Master Eddy (the three.js browser game in browser-game/) headless - boot a save or a fresh game, end market days, open the Kaasdows PC tabs, start a raid, use combat debug hooks, tablet touch, and check a gameplay or balance change in the real game with no console errors.
---

# Run Spice Master Eddy

The game is plain ES modules in `browser-game/` (no build step). An agent drives it with
`.claude/skills/run-spicemaster-game/driver.mjs`: it serves `browser-game/` itself, boots it in headless
Chromium (Playwright), loads a save and runs **steps** in order: screenshots, keys, `eval` against the
`window.__sme` debug handle, end-of-day, raids, real touch taps. Page errors print live as `ERROR ...` lines and again at
the end; the exit code is then 1.
Paths below are relative to the repo root.

## Prerequisites
Node 22, `python3` and the preinstalled Playwright + Chromium (`require('playwright')` resolves; don't
`playwright install`). Nothing to `npm install`: the repo has no package.json.

## Run (agent path)
```bash
node .claude/skills/run-spicemaster-game/driver.mjs --out /tmp/sme-shots state shot:home
```
Boots `browser-game/dev/saves/current-v2.json` (free play, day 2, W 25.000, Spekbuurt owned), prints a state line and
writes `/tmp/sme-shots/home.png`. Boot is about 25 s; a recipe below takes 1-4 min (longer when other browsers run).

Options: `--tablet` (OnePlus Pad 3, 1203x860, touch: the main platform) · `--phone` · `--hd` (deviceScaleFactor 2,
for screenshots a person will look at) · `--save <file>` · `--save fresh` (new game past Chapter 0 and the tutorial: W 0,
no table, no joints) · `--save none` (stays on the title screen) · `--out <dir>` · `--port <n>` · `--q <0-5>` (lock the
auto-quality step, see Gotchas; use `--q 0` for perf numbers and screenshots).

| Step | Does |
|---|---|
| `state` | `{step, day, money, rep, rank, raids, owned, naknik, raid:{alive}}` |
| `shot:NAME` | `<out>/NAME.png` |
| `wait:MS` · `key:CODE[:HOLDMS]` | e.g. `key:KeyW:1500` walks forward 1.5 s (wall time) |
| `gwait:SEC` | wait SEC **game** seconds (`window.__gt`, see Gotchas: SwiftShader runs the game at 0.1-0.3x) |
| `eval:JS` | expression with `S = window.__sme`; prints the JSON result |
| `ready` | tutorial off and a mixing table (free if W is short): both hide PC icons. The dev save sits at tutorial 1/19 |
| `day[:N]` | `S.econ.endDay()` N times (night mix, deliveries, report), then `S.econ.receive()` (the truck the clock unloads at 09:00) |
| `pc[:TAB]` · `closepc` | Kaasdows PC (skips the boot splash). TAB ids: `sell` (Kaasplaats) `shop` (Equipment) `hire` `inkoop` `beurs` `meng` `rapport` `loods` `jobs` (Klusbord) `ideas` `werk` `garage` `plan` (Plannenbord) `map` `buurt` `krant` `woning` `potjes` `tender` (Aanbestedingen) `bank` (My Wilders) `rep` `bills` (Rekeningen) `media` `wijzer`. Anything else (`report`, `tenders`) prints a `WARN` and opens an empty window |
| `cards[:go]` | close the "Nieuw op je pc" cards (they queue; only their buttons close them, a tap beside does nothing): `Later` on each, or `Laat zien` on the first. Prints the names |
| `raid:LEVEL` | `S.startLevel(LEVEL)`, skips the intro/drive-in (Escape, only while it runs); default `kroketkade` |
| `heist:ID[,KIND]` | a Nachtklus straight in (no Plannenbord, no drive): cased, night vision, bag of 3. KIND `kratten` (default) `recept` `bug` `stroom` `spook` `kas` `ruim`; `heist:blokaashal` is the Blokaas hall (paperwork) |
| `siege[:FACTION[,BAR[,TRAP]]]` | the warehouse defence: `abdavissies` (default) `lampas` `noshgey`; BAR/TRAP `front` `bay` `side`. Raises `naknik` to 3 if lower; the result goes to `raidstate.end`, not `siegeOver` (no real losses) |
| `remix:ID[,MOD]` | an owned joint's remix (`MOD`: `normaal` `stroom` `spits` `kassa` `rustig` `nacht`, default tonight's roll). An unowned ID is `S.own()`ed first |
| `raidstate` | `{active, hp, alive, chasing, remix, end}`; `end` = a heist/siege `onEnd` result |
| `arm:ID` | `debugGive(ID)`, selects its slot, adds 3 mags to `S.state.pool[cal]` (debugGive alone does neither) |
| `stick:L\|R,DX,DY[,MS]` | touch drag on the move (`L`) or aim/fire (`R`) stick, held MS; `L,0,-80` walks up. Prints Eddy's x,z |
| `exit` | `S.mission.testExit()`: leave the raid (after the results too). A raid only ends its day once it is left |
| `tap:X,Y` | a real touch (CDP), not a mouse click |
| `drive:gas\|rev,MS[,STEER]` · `steer:K,MS` | hold the #fts pedals / steering bar with real touches (PC: W/S/A/D). K -1..1, + = right. Prints `{x,z,v,gt}` before and after. Mount first: `eval:S.fiets.mount()` (own bike), `eval:S.driveOof()` (the van) |
| `goto:X,Z[,VMAX[,SEC]]` | autopilot (pedals on touch, keys on PC) to within 3 m and stop. VMAX m/s (8), gives up after SEC **game** s (90). Stuck = under 0.5 m in 4 game s: reverses 1.5 game s. Prints `why` (`arrived` `timeout` `not riding`) and a stuck log. Chain gotos for a route |
| `perf[:SEC]` | over SEC game s (5): fps, game speed, and per frame `calls`/`triangles` (every render pass: shadow and post too), plus `geometries` `textures` `programs`, pixel ratio, quality step |
| `quality:N\|auto` | `S.autoQ.lock(N)` / free it |
| `snapshot:FILE` | `writeSave()` + `S.save.export()` to `<out>/FILE` (or an absolute path): a later `--save FILE`. In a raid the write is refused and you get the last save (`fresh:false`) |
| `repl` | more steps from stdin, one per line, `quit` ends; each line ends with an `ok` line (wait for it) |

### Gameplay recipes (all run as shown)
Trade loop: tutorial off, end two days, then read the report and the mixing screen.
```bash
node .claude/skills/run-spicemaster-game/driver.mjs --out /tmp/sme-shots ready day:2 pc:rapport shot:rapport closepc pc:meng shot:meng
```
Jump to a late rank to test rank-gated mechanics (rank 3 Kruidenbaron = 24.000 rep; ranks are `RANKS` in `js/economy.js`):
```bash
node .claude/skills/run-spicemaster-game/driver.mjs --tablet --hd --out /tmp/sme-shots 'eval:(S.state.money = 500000, S.econ.ensure().rep = 24500, S.state.money)' state pc:meng shot:meng-rank3
```
Mid game (District 1 taken, rank 2, 3 Naknikim). `S.own(...)` pays the chapter bonuses and pops chapter cards and tips:
```bash
node .claude/skills/run-spicemaster-game/driver.mjs --tablet --out /tmp/sme-shots ready 'eval:(S.state.money = 600000, S.econ.ensure().rep = 7000, S.own("kroketkade","uitjesbuurt","frietwijk","sauzenbuurt","knoflooksteeg","mayonaisemarkt","loempialaan","halvekipplein","bitterbalbuurt","pindasausplein"), Object.keys(S.state.owned).length)' 'eval:(S.hireNaknik(), S.hireNaknik(), S.hireNaknik(), S.state.naknik)' day:2 state pc:meng shot:mid-meng
```
Late game (junk sold, every joint, every Loods upgrade built). `S.hireNaknik()` hires the day's cheapest candidate
(3-4 a day), up to `NAK_BY_RANK` and `S.loods.naknikCap()`, so hire again after a `day`:
```bash
node .claude/skills/run-spicemaster-game/driver.mjs --tablet --out /tmp/sme-shots ready 'eval:(S.junkDefs.forEach((d) => { S.state.listed.add(d.id); S.state.sold.add(d.id); }), S.state.money = 3000000, S.econ.ensure().rep = 15000, S.own(...Object.keys(S.LEVELS).filter((id) => !["blokaashal","warehouse"].includes(id))), Object.keys(S.state.owned).length)' 'eval:(() => { const e = S.loods.ensure(); for (const u of S.loods.UPGRADES) e.built[u.id] = true; return [Object.keys(e.built).length, S.loods.naknikCap()]; })()' 'eval:(() => { for (let i = 0; i < 4; i++) S.hireNaknik(); return S.state.naknik; })()' day 'eval:(() => { for (let i = 0; i < 4; i++) S.hireNaknik(); return S.state.naknik; })()' day state pc:loods shot:late-loods
```
Combat: arm Eddy, kill one Lampas, walk, clear the floor for the results screen (grade, pay), leave (the day ends):
```bash
node .claude/skills/run-spicemaster-game/driver.mjs --out /tmp/sme-shots raid:kroketkade arm:smg 'eval:(S.mission.debugKill(0), S.mission.debugFoes().filter(f=>f.alive).length)' key:KeyW:1500 raidstate shot:combat 'eval:S.mission.debugClear()' wait:5000 shot:results exit
```
Tablet raid with the thumbsticks (walk up, then aim right and fire; WISSEL / RELOAD / ACTIE are `tap:`s):
```bash
node .claude/skills/run-spicemaster-game/driver.mjs --tablet --out /tmp/sme-shots raid:kroketkade arm:smg stick:L,0,-80,1500 stick:R,80,0,800 raidstate shot:tab-raid
```
Fresh game made trade-ready, and the REPL (for tmux: run it with `repl` and send lines):
```bash
node .claude/skills/run-spicemaster-game/driver.mjs --save fresh --out /tmp/sme-shots ready state shot:fresh
```
```bash
printf 'state\neval:S.state.money\nday\nquit\n' | node .claude/skills/run-spicemaster-game/driver.mjs --out /tmp/sme-shots repl
```
Heist, siege and remix, then perf with the quality locked (each ~1 min on SwiftShader; one raid a market day, so `exit` between):
```bash
node .claude/skills/run-spicemaster-game/driver.mjs --tablet --q 0 --out /tmp/sme-shots heist:blokaashal raidstate shot:heist exit siege raidstate exit remix:kroketkade,spits raidstate exit perf:3
```
Ride: mount the bike, hold the pedals, then the autopilot (coordinates are the home street's):
```bash
node .claude/skills/run-spicemaster-game/driver.mjs --tablet --out /tmp/sme-shots 'eval:(S.fiets.mount(), S.fiets.riding())' drive:gas,3000 steer:1,1500 goto:8,-6.5,4,30 shot:ride
```
Long runs: start them with `setsid` (`setsid node ... repl < fifo > log 2>&1 &`); a plain background job or a tool's
shell dies at 30 min. A container restart wipes the browser profile and scratch saves alike: `snapshot:` to a durable
path often, and resume with `--save` that file.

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
- **Choices** (numbered answers) set `S.state.inPC`, not `inDialogue`, so the driver leaves them open: `key:Digit1`, `key:Digit2`
  pick, `key:Escape` takes the last (cancel) option.
- **Teleport**: `eval:S.player.position.set(X, 0, Z)`; `S.player` is Eddy (street and raid).
- **Foes are three.js objects**: `S.mission.enemies[i].userData.foe` holds `alive`, `hp`, `state`; `S.mission.debugFoes()` gives a flat summary.
- **Weapon ids are not the shop names**: the Uzi is `smg` (keys of `WD` in `js/arsenal.js`); `arm:` names a wrong id.
  Pocket ammo is `S.state.pool[cal]` (`9mm`, `12ga`, ...).
- **Don't send `key:KeyE` in a raid to skip things**: E picks up, and with a gun in hand it can throw it.
- **`debugClear()` pays**: it shows the results (money and `raids` go up, the joint becomes yours) and accuracy counts
  as full when nothing was fired. Use it for the results screen, not for balance numbers; `exit` afterwards to end the day.
- **The PC boots a splash** ("click to skip") on the first open of a day: `pc:` dispatches the pointerdown on `#pcboot`.
- **`rankOf` is a module export** (`import('/js/economy.js')`), not on `S.econ`.
- **SwiftShader** renders 2-15 fps and the game clamps a frame to 0.05 s, so game time runs at 0.1-0.3x wall time. Use
  `gwait:`, `goto:` SEC and `perf:` (game seconds), not `wait:`, for anything that must happen in the game.
- **Quality**: the auto ladder (`js/mobile.js` `createAutoQuality`) steps down every 2 s under 40 fps and at the bottom
  switches post to `simple`; `S.autoQ.force(0)` only skips one window, so at 5-40 fps it is back at step 5 in ~12 s.
  `--q N` / `quality:N` call `S.autoQ.lock(N)`, which stops the ladder (and the post drop) until `quality:auto`.
- **God mode in a raid**: `eval:(S.mission.debugP().invT = 1e9)` (`P.invT`) is the one that holds.
- **Project rule:** never screenshot The Russian (the pawnshop owner, `talkRussian`/`openShop`) outside scratch; his photo stays only in the Google doc.

## Troubleshooting
- `AssertionError ... endReadableNT` after the run: node's `fetch` keep-alive against the killed server. The driver probes with a TCP connect and calls `process.exit`; don't reintroduce `fetch` there.
- A PC screenshot shows only the Kaasdows logo: the splash wasn't skipped (see Gotchas).
- `ERROR driver: page.evaluate: TypeError ...`: your `eval:` threw in the page; the exit code is 1. In `repl` it prints
  `ERROR step ...` and goes on.
