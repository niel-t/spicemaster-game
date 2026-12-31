# Spice Master Eddy — browser game

A Neon Vice-style browser game (three.js r170, plain ES modules, no build step).

## Run it
Browsers block ES modules from `file://`, so serve the folder:

```
cd browser-game
python -m http.server 8765
```
Then open http://localhost:8765

## Play online
**GitHub Pages:** https://niel-t.github.io/spicemaster-game/ (from `niel-t/spicemaster-game`, deployed by `.github/workflows/pages.yml` on every push to `main`).

GitLab Pages publishes the game on every push to `claude/neon-vice-mechanics` (and to the default branch once merged):
https://srk7630145.gitlab.io/spice-master-eddy/ — works on PC, phone and tablet, controller included.
The job lives in `.gitlab-ci.yml` at the repo root and only copies `index.html`, `js/`, `assets/` and `vendor/` (no build step).
If the project is private, Pages may be limited to project members: Settings > General > Visibility > Pages.

## Controls
| | Keyboard / mouse | Xbox controller | Touch (phone / tablet) |
|---|---|---|---|
| Move | WASD / arrows | Left stick | Left thumb (anywhere on the left half) |
| Aim (missions) | Mouse | Right stick (idle: aims where you walk) | Right thumb |
| Attack / execute downed Lampas / Maboota swing | Click / F | RT (hold to repeat) | SLAAN on the street · push the right thumb past the ring in missions |
| Interact / grab / throw · advance dialogue · skip the drive in | E / Space | A | ACTIE, or tap the dialogue box |
| Reload (again in the green window = instant, a miss jams) | R | X / LT | RELOAD |
| Switch weapon (1 melee, 2 + 3 guns) | Wheel / Tab / 1-3 | Y (D-pad ◀ ▲ ▶ for slots) | WISSEL |
| Sprint (loud in missions) | Shift | LB / L3 | SPRINT (toggle) |
| Map | M | RB | KAART |
| Inventory | I | D-pad ▼ | INV |
| Back / close windows | Esc | B | ✕ buttons |
| Restart mission | Backspace | Back | OPNIEUW |
| Pay for parking by app (levels with a paid bay) | B | - | the blue P button |
| Pause menu (resume, inventory, map, music, restart, controls) | P / Esc | Start | II |
| Music on / off | N | pause menu | pause menu |
| Menus (PC, shop, kluis, choices, title) | Mouse | D-pad / left stick + A, B back | Tap |

The game switches hints and on-screen controls to the device you used last: a controller shows `[A]`-style prompts,
touch shows the thumbsticks and buttons (auto-on for phones and tablets), and keyboard / mouse hides both again.
On phones the page can't zoom or scroll, it respects notches (safe areas) and the HUD scales down; landscape plays best.

- **Your kit carries over:** whatever you walk out of a mission with (guns incl. ones taken off the Lampas, their loaded rounds,
  pocket ammo, the vest if it wasn't shot through) goes home with you and into the next mission. Backspace restores the kit you came in with.
- **De Kluis (stash):** a green locker in the warehouse (E) with 6 shelves to store and swap gear. Purchases from The Russian go
  into your hands if there is room, otherwise into the kluis.
- **Arrival:** launching a mission plays a short drive-in: the Oofmobiel pulls up, parks out front and Eddy walks to the door.
  Skip it with E / Space / click; a restart (Backspace) never replays it.
- **Mini-boss STEVEN ZEEGAAL** (Spekbuurt gym, his dojo): a 90s action-star parody. Slow, unarmed, never picks up guns,
  takes 4 hits, lazily leans out of the way of bullets, and his wrist lock twists your gun out of your hand. Enemy types are
  data-driven (`FOE_TYPES` in `js/mission.js`): give a spawn entry in a level file (`js/levels/*.js`) a 7th field `'zeegaal'` (or `{ type: 'zeegaal' }`) to place him in any level; Spekbuurt has him in the gym.
- **The longer street (js/venues.js):** the street runs further both ways. West end: **Club Monique**. Pay the bouncer Creplach W 200 for the night, then the bar (jenever W 10), the stage with Brie, Feta and Edam (lapdance W 50: a fade-out and a text card), and Jossi on a front seat, always there. East end: **Tryshtahn Auto**, a big plot and a round glass showroom with the Kaasland Kombi, the Zuidwester 911 and the golden Koninklijke Phantom. Tryshtahn always quotes Eddy double ("immigrant price"). Buying cars comes later.
- **Neon Vice arsenal:** Makarov .22 (cheap; a plain Lampas takes two hits), CZ Shadow 2 (9mm, better on every stat, double the price), Colt Python .357 (through 3 bodies), dual 9mms, Uzi, silenced MP5SD, sawn-off, pump, auto shotgun (8 shells, full auto), M16 (3-round burst, through a thin wall), knife, honkbalknuppel, machete, throwing knives. Exclusives: Golden AK-47, Golden Deagles and Katana rotate by market day; the Dual Uzis unlock after Act 2, the Jackhammer (16 shells, tighter, pierces, W 12,000) and the AWP (.338, one shot, through 3 bodies and walls, the camera reaches out along your aim) after Act 3. Attachments: Makarov suppressor, CZ suppressor, extended Uzi mag (Uzi 48, Dual Uzis 96), quick sling. Armour: kevlar vest (soft, 1 hit, repaired) or a plate carrier that comes empty and holds 4 ceramic plates (W 250 each, 2 spares in your pocket, H slots one in on a mission). Grenades (3 of each): HE, flashbang (blinds and drops everyone who sees it), smoke (blocks sight, cones and lasers). Night-vision goggles (unlock after Act 1, V toggles them) for the night missions to come.
- **Sight lines (Neon Vice):** yellow vision cones on the floor show where each guard is looking (orange while searching), cut off by walls and closed doors. Heists keep their own rule (cones only with Kevin's floor plan). A white glint on a gunman's gun means he fires within 0.3 s (the first shot of a fight also clicks); the red aim lasers are off. Switches: `SHOW_CONES` / `SHOW_TELL` / `SHOW_LASERS` in `js/mission.js`.
- **Active reload:** R starts a reload from your pocket ammo (9mm for the Makarov, shells for the sawn-off). Press R again inside the
  green window on the bar above Eddy for an instant reload; miss it and the gun jams (slower reload). An empty gun reloads by itself when you attack.
- **Ammo:** bought boxes go to your pocket. Grab (E) a Lampas gun of the calibre you hold to strip its rounds; picking up a new gun also pockets its spare rounds.
- **Sprint:** Shift. Loud: any Lampas within ~4.5 m hears your footsteps and comes looking.
- **Maboota combo:** forehand, backhand, overhead slam; press during a swing and the next hit follows on. Each swing turns Eddy to the nearest Lampas in reach and steps in. One hit floors a Lampas who hasn't seen you, one caught winding up (COUNTER!, his arm goes back with a click) or one you sprint into; anyone else reels from the first hit (dazed: no swing, no shot, sometimes drops his knife or bat) and goes down on the second or on the slam. Hit a floored Lampas again to finish him. Hits freeze a frame, thump the camera and sound heavier on a knockdown. Walking into a joint gives you 1.8 s before an unaware Lampas can spot you.
- **Fight focus:** while the threat pips show GEVECHT or BAAS (or the protester brawl, or just after a street swing), the HUD keeps hearts, weapons, the current step and the boss bar; other toasts and Shooki's tips wait and come back after the fight (`js/fightfocus.js`). The joint's opening banner shows the controls only on your first two raids.

## Layout
| Path | What |
|---|---|
| `index.html` | HUD, dialogue box, Kaasdows 95 PC window, the Russian's gun shop, title screen (HTML/CSS overlays) |
| `js/main.js` | The whole game: renderer, materials, street + warehouse, characters (painted faces), story flow, PC tabs, shop, map, district progression |
| `js/arsenal.js` | Every weapon, calibre, attachment and armour piece, ported from Neon Vice (`WD`, `CAL`, `MODS`, `ARMOUR`, kill points, body force, The Russian's catalogue and prices in Wilders) |
| `js/gunshop.js` | Pandjeshuis Spasibo: The Russian's shop as Neon Vice's catalogue (sections, stat bars, attachments, ammo, bigger stashes, vest / plate carrier, deals and exclusives per market day, sell back at 40%) |
| `js/gunaudio.js` + `assets/audio/guns.mp3` | Neon Vice's real gun recordings (CC0, Free Firearm Sound Library, see `assets/audio/CREDITS.md`): shots, reload steps, dry clicks. Falls back to the synth sounds until loaded |
| `js/mission.js` | Mission engine (Neon Vice rules): builds the chosen level on a 1 m cell grid, Lampas AI, weapons, kit, kluis, HUD, results. Only one level is in the scene at a time |
| `js/levels/*.js` | One file per mission: grid layout, rooms + floors, doors, glass, furniture, spawns (incl. boss), loot, entry point, van arrival, texts, bounds, mood lighting and unique props (`decorate`). 43 levels, registered in `LEVELS` in `js/mission.js` (Spekbuurt, Kroketkade and Uitjesbuurt are District 1); `intros.js`, `story.js`, `noshgey.js` and `docks.js` hold the dossiers, story props and the faction joints |
| `js/economy.js` | The spice economy: market days, the Kruidenbeurs (prices, news, trends), warehouse stock. main.js creates it (`econ`), shows its PC tab and calls `econ.update()` in the hub loop |
| `js/rit.js` | The Oofmobiel drive between districts, in 3D in the same world: the home street to the A10 oprit, the snelweg (ring and district motorways, trucks, roadworks, flitsers, rival rammers, the snelweg politie in `js/snelpolitie.js`), the afrit and the yellow ring. Same `start()` / `onDone()` contract as the old top-down `js/drive.js` it replaced |
| `js/vehicles.js` | Shared vehicle models: the Oofmobiel (blue T5-style van) and the eight street cars, with physically based paint, glass, rubber and chrome. Used by the hub (`car()` in main.js, the parked van), the missions (garage cars, the drive-in van) and the Oofmobiel drive |
| `js/levels/props.js` | Shared level dressing: rain, puddles, canal water, glow sprites and street furniture letters (lamps, bollards, bikes, planters, benches, bistro tables) |
| `js/characters.js` | Neon Vice-style characters for three.js: skinned low-poly models with painted faces and clothes, idle/walk poses, the cast's looks (`LOOKS`). Keeps the old `makePerson()` contract (`userData.arms/legs/head/body`). `makePerson` builds every character with it: a named look (`ps2: LOOKS.eddyJr`) or one derived from the old options by `lookFromPerson` (Lampas get tracksuits, bosses suits); `ps2: false` keeps the old capsule figure |
| `js/mocap.js` + `js/mocapclips.js` | Motion-capture walk / heavyset walk (big characters) / jog / run / idle / seated clips from the CMU mocap database (free for commercial use), played through three.js `AnimationMixer` on a tiny per-character rig and fed to `ps2c.pose()` as the base pose; the game's aim/melee/seated-arm overrides layer on top. Walk/jog/run share one gait phase driven by the distance actually travelled (no foot sliding), with lean into acceleration and banking into turns. `?mocap=0` or `localStorage['spiceMasterEddy.mocap']='0'` brings back the procedural walk |
| `tools/mocap.mjs` | Bakes CMU BVH files into `js/mocapclips.js`: retargets onto the Neon Vice skeleton (rest-direction alignment for T-pose vs A-pose), finds a seamless gait cycle or a calm still window, levels the head, starts cycles on the left heel strike. `node tools/mocap.mjs <folder with 16_15, 17_08, 16_35, 16_55, 40_10, 86_15 .bvh>` (from github.com/una-dinosauria/cmu-mocap) |
| `tools/econ-sim.mjs` | Economy balance check: imports the real numbers from `js/economy.js` and prints, for the end of District 1, what each grade earns per client and blend, which choices the biggest news swing (`NEWS_MAX`, 55%) flips, and daily trade profit against the rules before 2026-12-06. `node tools/econ-sim.mjs` |
| `js/ps2c.js` | The character builder ported from Neon Vice's `models.js`: skeleton, mesh lofting, face/body painters, `pose()`. Spice Master additions are marked |
| `js/fightfocus.js` | Trims the HUD and holds toasts / tips while a fight is on (body.fightfocus) |
| `js/meleefx.js` | Maboota sounds: swish per swing, thwack on a hit (noise through filters) |
| `dev/maboota.html` | Maboota bench: the truncheon close up and the three combo swings (`?k=` freezes the swing, `?view=game|side|top|model`); not deployed |
| `dev/characters.html` | Turntable test page for the character models (idle / walk / aim, front / top view); not deployed |
| `js/save.js` | Saving and loading: the save key, the format version (`SAVE_VER`, now 2), which state fields are saved (`registerSave(...)`; a field that isn't registered resets on reload) and the upgrades an older save runs once. main.js decides when to save and rebuilds the scene (`applySave`) |
| `dev/saves.html` + `dev/saves/*.json` | Save checks (not deployed): loads each test save (current, old district names, before the rescale, before the level engine) into the game, checks money, owned joints and kit, that every saved field survives a save + read, that it becomes v2, and that a second load applies nothing twice. Backs up and restores your own save. Hooks: `__sme.save.export()`, `.import(json)`, `.roundTrip()` |
| `js/post.js` | Neon Vice-style screen pass: HDR render, bloom on neon and lights, colour grade and vignette, PS1 retro mode. GRAPHICS in the pause menu cycles ENHANCED / PS1 RETRO / SIMPEL (saved in `spiceMasterEddy.gfx`) |
| `js/input.js` | Controller (Gamepad API) and touch input, pause menu, device-aware hints; turns both into the same key events the keyboard sends |
| `js/music.js` | Procedural upbeat WebAudio soundtrack |
| `vendor/three.module.min.js` | three.js r170 (MIT, see `three-LICENSE.txt`) |
| `js/hoekhuis.js` + `js/badkaasdorp.js` | Eddy's own house beside afrit 3 of the A9 with the flat across the street, and Badkaasdorp round it: the S108 and S109 down to the A10 (`js/ringweg.js` exits with `buiten`, `js/rit.js` `leaveBy`), the link road, the mall KAASHART, 471 row houses, all built in blocks as the van comes near. The street pattern is based on open map data: © OpenStreetMap contributors (ODbL), via Overture Maps |
| `js/balkon.js` + `assets/balkon.webp` | The neighbours on the balconies of the flat across the street: flat pictures that turn with the camera, real people only close by. `dev/balkon.html` (not deployed) draws the picture sheet again after a change to their looks |
| `js/rijstrook.js` + `js/routeguide.js` | The yellow arrows on the road and the lanes they follow: every place that can be driven hands in its lanes as lines with a direction, the network finds the way over them (turns, lane changes, roundabouts). On the A10 and its 80 roads `js/ringweg.js` `path()` does it |
| `js/rijkaart.js` | The map on a drive (KAART, M, controller Back): every afrit of the A10 with its number and district, the van, your own afrit and the route the sat-nav takes, turning round included. The drive waits while it is up |
| `js/kruising.js` | Real intersections: the ground of a street as one mesh a material, with kerbs that go round the corner into a side street, bays that stop short of it, pavement that comes forward there and zebras from kerb to kerb. `js/wijk.js` lays every district with it (measurements per district: `gridOf` in `js/stadsplan.js`), `js/main.js` and `js/roam.js` the kade and the Komijnstraat |
| `js/parkeren.js` | Parking: judges how a car stands (in the bay, crooked, on the pavement, private), paid bays (B, tap or controller B; the app then runs until you drive off), the handhaver on foot and the fines. An unpaid bay waits for the scan car. By itself it pays only in Chapter 0 |
| `js/ochtend.js` | The morning card and the calm: everything said while the day turns goes on one card (`begin`, `take`, `show`) instead of a row of toasts, and whoever wants Eddy's attention on the street by himself (a call, an encounter, a "Nieuw op je pc" card, an unasked tip, the inspector, a knack choice) asks `ok(kind)` first and waits until it has been quiet for `GAP[kind]` seconds. |
| `js/kroon.js` | De Kroon van Kaasland: the seasons after De Gouden Molen, each against the next challenger (`js/kroonwie.js`; `state.kroon.who`, plus `extra`: a second rule when one returns). 28 days, five districts with a share 0-100 (above 50 is Eddy's), a push every Maandag (`push`), a nightly step from last night's orders (`onDay`), and the answers `raid`, `kaping`, `gunst`, `cut`. Three districts at the count win the crown (`count`); a loss gives `pen` (25% less pay, no Top 10 sticker) for a season. Numbers in `KR`, districts in `DIST`, saved in `state.kroon`. While `on()`, Tegenzet makes no new moves. In week 4 `hall` opens: a raid on the challenger's own hall, and a win (`hallWon`) ends the push. |
| `js/kroonwie.js` | The challengers of De Kroon as plain data (no imports): Kemal, Hans and Conny Blokaas, the Nootmuskaat twins, Steven Zeegaal. Name, rule, colours, looks, men, posters, stall, every line they say, their truck and their hall. `nextWho(wins, end)` picks who comes next. |
| `js/levels/kroonhallen.js` | The four closing raids, one shared outside with four insides: Cash & Carry (Zaandam), Blokaas Specijeren (Almere), Pakhuis Nootmuskaat (Rotterdam), Zeegaal Studio's (Hilversum). `hall` on a level keeps it out of `state.owned`, the loot list and the hidden tins. |
| `js/kraak.js` | De Grote Kraak: one big job with Eddy's own stake. The plan on top of the Plannenbord (stake, two preparations, two Naknikim and their posts), Kevin's talk on the street, the pay-out and what comes after. Three jobs in `JOBS`; after the museum the auction and the bank return with other rounds (`alt` in their level files) and a higher stake (`after: true`). Pa's scene with the painting is `paScene`. State: `state.kraak`. |
| `js/kraakpost.js` | The Naknikim during the job: the four posts (Uitkijk, Stoppenkast, Sjouwer, Chauffeur), the two call buttons, and after the alarm the politie clock and fetching them. `js/mission.js` calls it as `M.kraak`. |
| `js/levels/veilinghal.js` | De Kruidenveiling in Aalsmeer, the hall of the first Kraak. Three flower trains ride a loop: cover for Eddy, they stop for guards and shove him. `park2` is where the Chauffeur puts the van, `dockStart` where the flower truck drops Eddy. |
| `js/levels/goudbank.js` | De Kaaslandsche Bank on the S108, the hall of the second Kraak. The vault door (40 seconds of loud drilling, or the code from the manager's briefcase), up to sixteen guards and the gold. What `decorate()` returns (`use`, `line`, `vaultSt`) is called by `js/mission.js`. |
| `js/levels/kruidmuseum.js` | The Rijkskruidmuseum in De Peperpijp, the hall of the third Kraak. `BEAMS` (gates that blink, one that sweeps), `CREAK` (boards that creak), the night watchman (`FOE_TYPES.nachtwacht` in `js/mission.js`, his round in `routes`) and the painting (`special`). `clamp`: with the alarm on the small paintings can't be taken any more. |
| `js/goudvlucht.js` | The A10 with the gold in the back and the alarm on: which afrit is open, what a shove, a guarded afrit and an arrest cost, and when the politie gives up. `js/rit.js` drives it. All the numbers are in `GOUD`. |
| `js/kroonstraat.js` | De Kroon in the street: in the district the challenger pushes (and in the ones they hold) their posters, sticker, men at the doors, a stall and vans, from `js/kroonwie.js`. `mode(district)` gives `push`, `held` or null; `recrown()` puts the crown on Eddy's vans and the warehouse, or on the challenger's vans after a loss. |
| `js/kroondam.js` | The final count on the Dam: its own set far off the map, played by `play(end, then)` before the result card, with a SKIP button. Built when it starts and freed when it ends. |
| `js/kroonding.js` | The crown itself: one shared mesh, for a head, a van roof or the warehouse sign. |
| `js/denkaas.js` | Den Kaas: when the city opens (after the finale and one season of De Kroon), Johan's call and what he says after each joint. The town itself is `WIJKEN.haag` in `js/wijk.js`. `state.haag`. |
| `js/kaaskamer.js` | De Kaaskamer: every second Donderdag a vote on one of six spice laws. Parties, odds, the pc page, the card, and `law(id)` (1 won, -1 lost, 0 not in force), which `main.js` hands to parking, police, trucks, the pawnshop and the raids. `state.kamer`. |
| `js/aanhanger.js` | The cheese trailer behind the Oofmobiel (Boer & Bord): follows the van, loses kazen on knocks and in fast bends. Two draw calls. |
| `js/kaasveningen.js` | The coast of Den Kaas: sand, sea, boulevard wall, pier, the two buildings on it, herring cart, wheel, gulls. Measures in `KUST` (`js/stadsplan.js`). |
| `js/levels/heeren.js` | De Nette Heeren, shared by the six Den Kaas raids (`achterkamertje.js`, `drogegreen.js`, `goudengraat.js`, `zoutekakker.js`, `casinodepier.js`, `witteboord.js`): looks, lines, floors. De Beller, who phones the politie, is spec `bel` in `js/specialists.js`; the clock is `polTick` in `js/mission.js`. |
| `js/scanauto.js` | The gemeente's scan car: it drives through the kade and every district, photographs Eddy's cars and fines the unpaid ones. While a fine is fresh a red BON! hangs over it and a hit with the Maboota stops it: driver Sjors, Loket 9 (Ingrid) and a chance that the fine is withdrawn, or BOA Wesley comes running. `straatleven.js` `guest()` lets it drive along in a district |
| `js/tram.js` | The trams of Oude Kaaswijk: a bed with two tracks between the wide lanes of its three streets, masts and wires, haltes, and lines 26, 5 and 13. They go up and down over the wissels at the ends, stop at the haltes and for the verkeerslichten, and brake and ring for anybody on the track. Line 26 is blue and gold once the Kaasland fonds has paid for it |
| `assets/*.jpg` | CC0 PBR textures (ambientCG) + `_n` normal maps, dialogue face photos |
| `assets/kaasland_map.jpg` + `map_labels.json` | Map shown on the PC; label boxes/dots are read from the JSON |
| `tools/build_map.py` | Rebuilds the map (upscale, territory splits, label plates) and writes `map_labels.json` |

## Story flow (Chapter 0)
Talk to Freddy Sr. → list the 6 junk items on the PC → sell them on Kaasplaats → buy a mixing table → hire a Naknik →
Freddy Sr.'s farewell → visit The Russian (pawnshop, Kipkruidenkwartier) → buy a weapon → end of Chapter 0.

## Story flow (District 1: Kipkruidenkwartier)
Drive the Oofmobiel to a territory from the map (needs a weapon). Each one is a mission; clear it and it's yours.
1. **Spekbuurt** (Mission 1): Snackpaleis Spekbuurt, a Lampas shoarma joint. Owning it opens the other two.
2. **Kroketkade** (Mission 2): a brick corner snackbar on a rainy quay jutting into the canal: the shop, a checkered kitchen, storeroom, staff room and a purple garage with its roller shutter open onto the quay. 16 Lampas, the frituurbaas in the garage.
3. **Uitjesbuurt** (Mission 3): a white brick corner snackbar with a terrace on a street of canal houses. Down the stairs: a vaulted onion cellar with a glowing oven and, behind a hidden opening, the lieutenant's gambling den. 16 Lampas.

Own all three: **KIPKRUIDENKWARTIER IS YOURS**, a W 50.000 bonus (`DISTRICT_BONUS`), and the Lampas territories on the map turn to "next" (Oude Kaaswijk; Frietwijk is the first Lampas mission).
Progress is saved per level (`state.owned`, `state.lootTaken`); old saves with `state.spekbuurt` are migrated.

To add a mission: copy a file in `js/levels/`, add it to `LEVELS` in `js/mission.js`, and launch it with `mission.enter(id)`.

## Oofmobiel drive (district transitions)
**Handling** (2026-12-08, borrowed from Redline 72's `arcade_car.gd`): every car in `js/bikes.js` steers like a bicycle model. The
front wheels turn at a steering rate (3.2 rad/s in, 4.5 back), the lock comes down with speed, yaw = speed x tan(angle) / wheelbase, capped
at what the tyres hold (grip x g / speed, less on a wet road), the tyres take a moment to build up, and the way the van travels trails its
nose by a few degrees. Per car: `handling()` from its length and name, or `k.wb / lock / mu / resp / hold`. In town the camera turns with the
car (`driveCam` in `js/main.js`, saved as `sme-drivecam`), so W is always up the screen.
(2026-12-25) `js/stuur.js` is what the driver's hands do: the lock is never more than the tyres hold at that speed, a key winds the wheel on
(a tap is a nudge, holding it a full lock), and with the hands off the wheel the van straightens up along the road (`roadDir`). `js/botsing.js` is what happens when
two cars touch: they share their speed by weight, once a crash, and then push along together. A car hit from behind on the A10 or the snelweg pulls into the next lane.
Every trip in the Oofmobiel (a raid, the day's delivery run, a drive to a district or to Schiptagat) is driven in 3D, in the
same world as the borrowed cars (`js/rit.js`, which replaced the old top-down `js/drive.js`). Pick the trip on the van map
or the PC map; that only **plans the route**. Then:
1. **De straat:** get in the van (E) and drive the home street east, through Kroketkade, to the **A10 oprit** (the yellow light and the arrow on the screen edge point the way).
2. **De snelweg:** every trip starts on the A10 ring and turns onto its district's motorway: afrit S100 of the ring for Oude Kaaswijk, the A8 for Hipsterheuvel, the A1 for the docks, the A5 for De Zandwijk, the A4 for Schiptagat. Three lanes and a vluchtstrook, trucks on the right, roadworks that close a lane, flitspalen and flitsbussen.
3. **De afrit:** take the exit on the right, up the ramp to the crossing road, turn right and park (slowly) in the **yellow ring**: the raid, the delivery or the pick-up starts. Miss the afrit and it's the next one and back; at the top, turning left takes you over the snelweg and back the other way, and at the knooppunt you can turn round for another go or go home.
- **Controls** (the hint bar shows them): W gas, S brake and reverse, A D steer, **V** camera (in town: turns with the van, or north-up; the 🎥 button on a phone), **C** cruise control (**+ / −** change it by 5 km/u; braking or a crash switches it off), **B** throw a banana, **H** claxon. Without Garage Mo's turbo the van tops out at 155 km/u.
- **Flitsers:** past one faster than 120 and it flashes: a CJIB fine, the real tariff. Sound the claxon at one instead and it's bonus Wilders (W 15, W 30 for a bus). A banana on a flitsbus lens blinds it for the rest of the trip, but its two agents may come after you. Give the snelweg politie a reason and they chase the van.
- **Hinderlaag:** past half-way a rival gang's cars ram the van. Lead them into the roadworks or a truck to wreck them: W 500 each.
- **Pay** (the day's delivery run, once per work day): W 2.500 + W 500 per wreck + an on-time bonus (par 1:15) + the claxon bonus. The CJIB takes its fines as you go. A drive that isn't the paid run only pays the claxon bonus. If the van's health hits zero, try again or go home. The best time is saved in `state.drives`.
- **Test hooks:** `__sme.startDrive()` only plans the route (as the map does); `__sme.driveNow()` plans it and goes straight onto the snelweg; `__sme.oofDrive` exposes the drive's state (`active`, `run`, `PARK`).

## Core loop (spec)
The loop every feature should feed. Settled by the team on 2026-12-06 (`docs/decisions.md`): **the game starts action-first and turns into a trading game.** Raids win the turf; trade earns the money; by the end of the game the money is the point.

**One market day** (a raid day *or* a work day, never both: `REST_EVERY` = 3 allows one rest day in three):
1. **Buy** spice on the Kruidenbeurs. It arrives in `ORDER_DAYS` = 2 days (express: next morning, +25%). Choose a grade: Lampas (×0.6 price, 1★, never moved by the news and never dearer than Standaard), Standaard (×1, 3★), Bio (×1.8, 5★).
2. **Store** it in De Loods: pallet places of `PLACE_KG` = 200 kg, `STOCK_CAP` = 2.000 kg at home, more with racking and Panden.
3. **Mix**: the Naknikim mix **one blend a night**, `PER_NAKNIK` = 100 kg each. Quality = the average stars of the spice used.
4. **Sell**: each joint you own is a client that takes its daily order from your blend stock and pays `value × qualityPay(kind, stars) × control`. Spare blend goes to the Groothandel (`WHOLESALE_KG` = 400 kg a day at `value × (0.3 + 0.08 × stars)`).
5. **Grow**: raids take joints (more clients, cheaper spice), reputation sets your rank, and rank opens bigger buys and more Naknikim.

**Where the pressure is:** mixing capacity, not price. At the end of District 1, clients want about 410 kg a day (510 kg once Slager Bram is a vaste klant) and one Naknik mixes 100 kg. The Dagrapport shows this every day, and more Naknikim and Panden are the answer.

**The decisions the loop asks for:**
- **Which grade, for which client.** Clients pay for quality their own way (`QUALITY_PAY`): loyal joints hardly pay extra, hagglers stop paying extra above 2 stars, late payers pay a fair premium, picky clients pay a lot for Bio. One blend has one quality for all its clients, so who you sell Kip to decides how you mix it (end of District 1: Kip best as Lampas + Standaard, Lams and Slager as Standaard, then Bio once it opens). A half-and-half mix needs the Mengkamer's **Spread evenly** grade setting: Cheapest first or Best first use up one grade before the next, which gives a 1★ night and then a 3★ night.
- **Raid or work today.** A raid takes the whole day and ends it. Warehouse work and delivery runs share a work day.
- **How many Naknikim** against wages and space.

**Act arc:**
| part | the player mostly | trade's share of earned Wilders (target, not yet measured) |
|---|---|---|
| Chapter 0 + District 1 | raids; learns buy → mix → sell (week one is guided) | small: raid cash and the district bonus carry it |
| Act 1 (Oude Kaaswijk) | raids and trade; Bio, trends and machines open at the end of the act | 60–70% by the end of the act, one-off bonuses left out (lead designer's proposal) |
| Acts 2–3 | trade; raids are for turf, sieges and night jobs | rising |
| finale | De Gouden Mix: saffraan makes price the real decision | most |

**PC tabs and the loop** (what opens when: `js/main.js` `LATER`/`UNLOCK`, `js/economy.js` `MILESTONES`):
| loop step | tab | opens |
|---|---|---|
| buy | Kruidenbeurs | Shooki's tour, right after Chapter 0 (talk to him outside the warehouse); at once if you skip the tour or on an old save |
| store | De Loods | with the mixing table |
| mix | Mengkamer | the tour's next step, after the Kruidenbeurs |
| sell | Dagrapport | in the tour, after the first raid |
| extra money | Klusbord, Kaasplaats | Klusbord in the tour; Kaasplaats in Chapter 0 |
| grow | Map of Kaasland, Naknik Uitzendbureau, My Wilders | Chapter 0 |
| raid (night) | Plannenbord | Kipkruidenkwartier taken |
| context | Buurten, Krant | Kipkruidenkwartier taken |
| costs | Rekeningen, Garage Mo | halfway Act 1, or an open bill / a worn van |
| side systems | Buurtkaart, Ideeënboek, Woning | halfway Act 1, or a first klusje / a first idea |
| later | Werkplaats, Inkoop · Willem, Eddy's Potjes | their story milestones |

**Where the numbers live** (one place each; change them there, then run `node tools/econ-sim.mjs`):
| what | where |
|---|---|
| bulk scale (`K` kilos, `M` money, both 10) | `js/schaal.js` |
| spices, grades, `SPICE_COST`, news swings (`NEWS_MIN`/`NEWS_MAX`), blends, clients, `QUALITY_PAY`, capacity, stock, ranks, milestones | `js/economy.js` (top of the file) |
| starter sack (300 kg for Kip Shoarma) | `js/tutorial.js` `STARTER` |
| week-one goals, daily goal pay | `js/vandaag.js` |
| which PC tab opens when | `js/main.js` `LATER` and `UNLOCK` |
| balance check (grade per client and blend, daily trade profit, the smallest news swing that flips a mix) | `tools/econ-sim.mjs` |

**Balance today** (`tools/econ-sim.mjs`, end of District 1, control 70, all orders filled): daily trade profit about W 15.600 (W 18.300 after Act 1). Lampas grade ignores the spice news (approved 2026-12-06), but never costs more than Standaard, and news swings run 30–55%. A komijn drop of 35% is enough to flip Kip from Lampas + Standaard to Standaard; with the daily drift that happens about one market day in 7.

## Spice economy (gang-wars layer, step 1 of 6)
Design: the *Gang Wars Economy* proposal (Claude Doc linked from the project). Code: `js/economy.js`, saved in `state.econ`.
- **Market days:** a market day is a raid day or a work day (`docs/decisions.md`): a raid takes the whole day and ends it, warehouse work and delivery runs share a work day, and a day with nothing done (a rest day) is allowed once every `REST_EVERY` = 3 market days. Nabil's loans run on the same clock.
- **Kruidenbeurs** (PC icon `%`; Shooki's tour opens it right after Chapter 0, or at once with the tour skipped): the spices of every open recipe (6 on the open market, the rest from the gangs) in 3 grades (Lampas ★, Standaard ★★★, Bio ★★★★★). Prices drift every day (random walk pulled back to base), news events push one spice up or down 30-55% for 2-3 days (`NEWS_MIN`/`NEWS_MAX`; Lampas grade ignores the news but is never dearer than Standaard), and the trend column shows the last 8 days. Dock spices (kurkuma, kaneel, kardemom, saffraan) come through the Abdavissies with a few kilos of supply a day.
- **Stock:** 2.000 kg in the home warehouse (pallet places of 200 kg); sell back at 70%. Lampas spice crates from missions can be unpacked into 100 kg of Lampas-grade stock (or still sold on Kaasplaats).
- **Home turf discount:** 3% per owned Kipkruidenkwartier territory, +6% once the whole district is yours.
- **Mengkamer** (PC icon `B`, step 2): pick the one blend the Naknikim mix tonight (Kip Shoarma at the start; the other recipes open with the story, see `BLENDS`/`MILESTONES`). Each Naknik mixes 100 kg per market day from stock, using grades cheapest or best first; quality = the average stars of the spices used, and a Naknik sometimes wastes a little. Blends sell to the Groothandel (up to 400 kg a day, price = value x (0.3 + 0.08 x stars)).
- **Dagrapport** (PC icon `D`, step 3): Shoarma Schmatzel and every owned Kipkruidenkwartier joint are clients that order one blend a day (Schmatzel and Spekbuurt Kip, Kroketkade Lams, Uitjesbuurt Kebab; a recipe that isn't open yet falls back to Kip). At the end of each market day the Naknikim mix first, then clients take their order from blend stock and pay value x `qualityPay(kind, stars)` x control per kg (see the core loop above). The Dagrapport also shows capacity against demand. Trust (0-100) rises with full, good orders and falls with missed or low-quality ones; under 20 a client buys from the Lampas for 2 days. Personalities: Schmatzel is loyal, Kees haggles (a deal card: 20% off, insist, or cut off), Ruud is picky, Mevrouw Ui pays a day or two late. Blend values: Kip W 35, Lams W 40, Kebab W 60 per kg.
- **Remix raids** (step 4, replayability): an owned joint can be raided again from the van map ("Drive · remix raid"); the Lampas move back in every market day. The run is rolled from a seed (level + market day, so reloading never rerolls it): non-boss Lampas swap spawn spots and weapons, some stay home, 3 loot crates sit at random spots from the level's list, and one modifier sets the night: Gewone avond, Stroomstoring (dark, x1.3), Spitsuur (whole crew, x1.5), Kassa vol (more guns, x2), Rustige avond (fewer Lampas, x0.5). Bosses and named foes keep their rooms. The grade counts only the Lampas that were there. Personal bests per level (`state.best`: score, grade, time, runs) show on the results screen and the map. `mission.enter(id, { remix: mission.remixFor(id, day) })`; test hooks `mission.debugFoes()`, `mission.debugClear()`.
- **Klusbord** (PC icon `J`, step 5): three jobs per market day, rolled from the day's seed: hit a Lampas stash (tonight's remix raid at an owned joint, bonus pay), collect a debt from a late payer (same, they pay now +25%), a spoed-order (hand over 100-200 kg of a blend at 1.6x value), a supplier deal (300 kg Standaard spice at 40% off), and once Kipkruidenkwartier is yours, scout Oude Kaaswijk (the drive). Raid jobs show on the van map pin. A daily event may roll too (Lampas price war on one blend, kermis +50% orders, Nabil's party, rain -30%). Mission results set `state.lastRaid` so the economy can match raid jobs.
- **Turf and Lampas heat** (step 6): each owned Kipkruidenkwartier joint has control 0-100 (starts at 60; +5 for a full order, -10 for a missed one, -5 a day while heat is 40+). Control sets client pay (x0.5 at 0, x1.2 at 100). Lampas heat (0-100) rises +25 per joint taken, +2 a day per joint held and +5 per remix raid, and cools 4 a day. At 40 a Lampas price war, at 60 thugs lean on a client (control -10), at 80 (or a joint at 0 control) they retake the weakest joint: no orders until you win it back with a Retake raid from the van map (heat -30). At 100 they raid the warehouse (30% of the spice gone). Tribute (W 400 per heat point) drops heat by 30. Shown in the Dagrapport and under the map.
- **Machinehandel** (step 7, under Kaasplaats): Dad's old trade. Buy shoarma machines used (two seeded offers a day) or new, hold up to 4, and sell them to client joints (grill W 14.000, pita oven 10.000, frituur 8.500, slicer 6.000). An installed machine raises that joint's daily order (+40/+20/+15/+10%), trust +10 and control +10. A haggling client with your machine can have it repossessed (trust -30). Klusbord machine-delivery jobs (once Kipkruidenkwartier is yours) pay 25% extra on arrival in Oude Kaaswijk, with Lampas heat +10.
- **Panden** (step 8, under My Wilders): buy a warehouse in a held territory (Loods Kroketkade W 60.000, Kelder Uitjesbuurt 45.000, Opslag Spekbuurt 50.000) for +1.000-1.500 kg, +1 machine slot and 2 Naknik places (W 4.500 each, they mix but give no 6-second trickle). Control there is shielded from the daily heat pressure. A Naknik on guard cuts a Lampas warehouse raid from 30% to 10% of the spice. A warehouse in a retaken territory shuts until you win it back.
- **Ranks and challenges** (step 9): reputation from client sales (W 200 = 1), raids (100, S grade 250), jobs (60) and retakes (150) sets the rank: Hulpje, Mengmeester (500), Kruidenhandelaar (5.000, a few days after the Lampas fall), Kruidenbaron (14.000, a few days after the Noshgey fall), Spice Master (30.000), shown under My Wilders and on the start menu. Every level has four challenge stars, kept forever: S grade, no guns fired, under par (60 s + 8 s per Lampas, or `par` in the level file) and no hits taken; they show on the results screen and the map. **Daily challenge:** one seeded remix per real date on one of your joints, the same for every player that day, started from the van map; the best score of the day is kept in `state.daily`.
- **NPCs and the Ideeënboek** (`js/npcs.js`): seven people in Kipkruidenkwartier give Eddy ideas, each written into the Ideeënboek (PC icon `I`) and each unlocking a system: cousin **Shooki** (after your first joint; one extra Klusbord job a day), bookkeeper **Henk Cijfer** (at W 50.000; tomorrow's price arrows on the Kruidenbeurs), **Slager Bram** (bring him 10 kg Lams Shoarma of 3+ stars; he becomes a client and at trust 70+ makes Bio 25% cheaper), **Ome Joop** on the canal bench (pages of Freddy Sr.'s notebook at the district bonus / Mengmeester, Kruidenhandelaar and Kruidenbaron: the Slagerskruiden and Shoarma Speciaal blends and the first De Gouden Mix clue), **Monteur Mo** (after your first machine sale; broken machines for scrap, fixed overnight), **De Fluisteraar** under the bridge (from market day 5; W 500 for tomorrow's news, which is rolled a day ahead) and **Kevin**, a fed-up Lampas (Lampas heat 40+; a warning in the Dagrapport, and W 3.000 makes the next retake a quiet night). Met NPCs are saved in `state.npcs`; `__sme.npcs.CAST` exposes them.
- Later: New Game+ once the game has a finale; Noshgey Kariot and Abdavissies heat once their acts exist. with a day report, machine trade, territory control and faction heat, warehouses and raids.
- Test hook: `__sme.econ` (`advance()` ends a market day and runs the mix, `buy(id, grade, kg)`, `sellBlend(id, kg)`, `deliver()`, `stockTotal()`).

## Start menu & fonts
The game opens on a start menu (Continue / New Game / Controls / Music / Credits) over a slow dusk drift along the canal street;
it works with mouse, keyboard (↑ ↓ Enter Esc), controller (D-pad, A, B) and touch. A new game starts inside the warehouse:
Freddy Sr. hands over the keys there, then walks out through the shutter.

Fonts (SIL Open Font License, vendored in `assets/fonts` with their license files, so they work offline):
**Bungee** (logo, headings, money, toasts) · **Rubik** (UI, dialogue, shop, menus) · **VT323** and **Press Start 2P** (mission HUD, pixel accents).

## Saving
The game has three save slots (`js/save.js`; keys `spiceMasterEddy.save`, `.save2`, `.save3`, the last played in `spiceMasterEddy.slot`). It autosaves the active one to `localStorage` (versioned) on every story step, purchase, sale, music toggle,
mission end and when the tab closes. Mid-mission progress is not saved (it is when the mission ends). The title screen offers
**[Enter] Continue** or **[N] New Game** (asks to confirm with J). Fields a newer build added to the save are kept untouched.

Testing hooks are exposed on `window.__sme` in the browser console, e.g. `__sme.startLevel('kroketkade')` (jump into a mission),
`__sme.own('spekbuurt', 'kroketkade', 'uitjesbuurt')` (mark territories owned) and `__sme.mission.validate()` (level reachability checks).

## Naming rules
Kaasland (never the Netherlands) · currency Wilders · the blue Oofmobiel · factions Lampas, Noshgey Kariot, Abdavissies ·
helpers are Naknikim · the PC is Kaasdows 95. Full design: the Game Bible doc on the shared Drive.
