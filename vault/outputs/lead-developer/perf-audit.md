---
task: perf-audit
role: lead-developer
date: 2026-12-07
---
# Performance audit: frame rate and stutter

Analysis only; no code was changed. All 138 modules were scanned for frame-time problems: work that runs every frame, garbage that causes GC pauses, and one-off hitches such as shader compiles, big canvas paints and GPU uploads. The top findings were re-read in the code before going in this report. Line numbers are for `main` at c95fc55+#39 (fcb2921).

## Measured (headless Chromium, software GL, 1280×720)
Absolute milliseconds from a software renderer don't mean anything. The **counts** do, and they are the same on a phone.

| Scene | Scene draw calls / frame (incl. shadow pass) | Triangles / frame | Visible meshes | Visible shadow casters | Visible skinned | Point lights in shaders / actually lit |
|---|---:|---:|---:|---:|---:|---:|
| Warehouse, start | 699 | 437k | 4,100 | 1,495 | 102 | **18 / 4** |
| Street outside | 651–688 | 441k | 4,318 | 1,597 | 134 | **18 / 4** |
| Street east | 591–615 | 528k | 4,474 | 1,660 | 160 | **18 / 4** |
| Raid (Kroketkade) | 471–495 | 132–155k | 5,032 | 1,806 | 182 | 10 / 9 |

Across the whole session:
- 37 point lights exist in the scene.
- 7 render passes per frame (scene, bright pass, 4 blur passes at quarter size, final).
- 145 shader programs, rising to 174 in a raid.
- Over one session, GPU geometries grew from 579 to 1,663 and textures from 94 to 281. Part of that is lazy building, but part is leaks (see C1–C3).
- 586–637 collision boxes, all checked one by one.

**Conclusion.** There is no single disaster. There are four structural costs:
- (1) every lit pixel loops over 14 point lights that add nothing;
- (2) a full-size shadow pass with ~1,600 casters every frame on desktop;
- (3) steady per-frame garbage and DOM/layout work, which causes periodic stutter;
- (4) one-off hitches from leaking or freshly created GPU objects in fights and from shader recompiles when entering rooms.

The existing auto-quality (`mobile.js:49`) only lowers resolution, so it can't fix any of these.

## Already good (don't redo)
- **Auto quality:** pixel ratio cap plus auto steps; phones get 'simple' post, no MSAA, a 1024 shadow map that is redrawn every other frame, and a tighter shadow box.
- **Culling:** rootCull and fastmatrix; frustum skip for characters; fixed skinned bounds; lazy `finishModel` with a 6 ms budget.
- **Batching:** merged static meshes (`mergeStatic`, street cars about 5 draws each, traffic lights, rotondes); decals as InstancedMeshes; one muzzle light driven by intensity only.
- **Change checks:** money, dayplan, prompt, hudlayout, vandaag and production board all write only on change.
- **Distance gating:** wijkleven, buurtfolk, regulars, stoep, straatleven (pooled), roam chunks (hidden past 150 m), interiors (`if (!inside) return`).
- **Prep and caching:** `compileAsync` warm-up, dents prepared in idle time, aerial map cached per session, the 10 Hz minimap, and saves only on events.

## Findings, ranked
Effort: S = under an hour, M = half a day, L = a day or more. **⚑ = inconsistency**: one module does it right and a sibling doesn't.

### A. GPU cost every frame (biggest steady FPS win, mainly phones)
| # | Sev | Where | Problem | Fix | Effort |
|---|---|---|---|---|---|
| A1 | High | main.js:1199-1200, 1842, 1864, 1906-1909, 1968, 3195, 3283-3284; plus pahuis, henk, loods, potjes, woning, kaassan, winkels, kaaskorf, binnen | 18 point lights are in every lit shader while 4 are lit. They sit at intensity 0 on purpose, so the light count never changes and nothing recompiles. But each one still costs a loop step per pixel. | Replace the per-room lights with a pool of **3 "room lights"** that are always in the scene and moved to the active room, with colour and intensity set per room. Turn the decorative ones (`neon`, `pcGlow`) into emissive materials or glow sprites. Expected: about 4× fewer light evaluations per pixel. | L |
| A2 | High | main.js:209, 4218 | Desktop redraws the 2048 shadow map **every frame** with about 1,600 casters (an 80×80 m box). Phones already do every other frame. | Use the phone's every-other-frame path on desktop too, or redraw only after the player moves more than one shadow texel. Scale the box with camera zoom. | S |
| A3 | High ⚑ | main.js:1053, 1678, 3081 (whole groups set to `castShadow`); mission.js:605 (gibs); dents.js:103 (crash bits); kaasweer.js:237 (umbrellas); mission.js:188 (pot shrubs) | Thousands of small meshes cast shadows. That doubles their draws for no visible gain. | Never set `castShadow` on anything smaller than about 30 cm (limbs, clutter, coins, gibs, debris, umbrellas). Set `castShadow = false` on settled corpses. | M |
| A4 | Medium | main.js:166 vs post.js:64 | The canvas is created with `antialias: true`, but in 'enhanced' the scene goes into its own MSAA target. The canvas only receives a fullscreen quad, so its multisample buffer is wasted memory and bandwidth. | `antialias: false`. Keep MSAA only on the post target; 'simple' could get FXAA if needed. | S |
| A5 | High (phones) | aeroskin.js:6 (`glass` is `backdrop-filter: blur(8px)`), applied at 20-73; index.html:475, 489, 543; vandaag.js:91; guide.js:18; hub.js:47; balloons.js:19 | The default Aero skin keeps **5–9 `backdrop-filter` blurs over the moving 3D canvas**, re-blurred every frame by the compositor. On mobile GPUs that is one of the most expensive CSS features. Auto-quality then lowers the 3D resolution to make up for a cost that isn't in 3D. | On `body.touch` (or `pointer:coarse`), set `backdrop-filter: none` and raise the background alpha a little (it is already 0.46–0.74). Keep blur only on windows over a paused scene (PC, `.win`). | S |
| A6 | Low | main.js:4025 | When paused, the full post chain still renders every frame. | Render once when pausing, then stop until something changes. | S |

### B. CPU every frame (GC stutter and layout)
| # | Sev | Where | Problem | Fix | Effort |
|---|---|---|---|---|---|
| B1 | High | main.js:295 `collide()`; callers: player ×2 per frame (4070/4074), each enemy (mission.js:2774), car driving **16 calls per frame** (bikes.js:335-339), ramming.js, minimap.js:61 | Every call loops over **all 586–637 collision boxes**, including the roam, wijk and rit ones that are switched off (`roam.js:223`, `rit.js:513`). The list grows during a session. A wedged player triggers up to 192 calls in one frame (main.js:4076), which is a spike. | One uniform grid (8 m cells) for static boxes and a small list for moving ones (cars). Query once per frame for the swept box, then test against that short list. Remove switched-off boxes from the grid. | M |
| B2 | High ⚑ | main.js:3880 `updateStreet` and 4105-4141 | The home street (6 cars, ~10 cyclists, 20 walkers, kids, dogs) is simulated **and animated** whenever no raid is on. That includes when Eddy is indoors, in another district, or 80 m away. The sibling systems all gate by distance: wijkleven 30 m, buurtfolk 40 m, regulars 30 m, stoep 55/95 m, straatleven hides at 100 m. About 45 module `update()` calls run per frame, and many have no gate (buurt, bfolk, imperium, markt, loods incl. 4 light fades, venues dancers, productie layout at 2.5 Hz). | One `streetVisible` flag per frame. Off: skip or tick at 5 Hz with summed dt and no animation. Only animate walkers within about 40 m. Gate venues dancers and Creplach on `inClub` or 30 m (as kaassan.js:681 does), and loods on proximity. | M |
| B3 | Medium | characters.js:386-388 `ps2Animate` (called per character per frame by every crowd and by mission.js:2775 for each living enemy, visible or not); characters.js:571-580 `applyHold` (about 8 Vector3 per armed character); mocap.js:81 (17 `.toArray()` per bone pass) | Steady garbage: roughly 50 people × 8+ allocations every frame. The GC pauses show up as regular hitches. | Scratch arrays and vectors at module level; a `switch` instead of 6 closures; skip `ps2Animate` for enemies off screen. | S |
| B4 | Medium | main.js:3842 `roadCars()` (filter + map + spread over the whole fleet, **called twice per traffic car per frame**, :3893/:3925); main.js:331 `lifeWin`; main.js:4119-4121 (naknikim `new Vector3`/`clone`); main.js:3450 (`[...walkers, ...officers.map()]`); main.js:3496; bikes.js:335-354 (~30 Vector3 per frame while driving); verkeer.js:43-50; straatleven.js:63-75; ramming.js:167; main.js:4779 `ramSweep` | Many small per-frame allocations in the traffic and driving loops. | Build each list once per frame into a reused array; use scratch vectors. | M |
| B5 | Medium | main.js:4147 (`ui.income.textContent`, no change check); main.js:4223 (`$('clock')` + `new Date()` every frame); main.js:2753-2758 (prompt: write → read `offsetWidth` → write, a forced layout every frame while a prompt shows) | DOM writes and layout every frame. Note that the money counter two lines away *does* check for changes. ⚑ | Compare before writing; update the clock once a minute; cache the prompt width per label and move it with `transform`. | S |
| B6 | Medium | guide.js:85-160 (its own rAF): `place()` reads `offsetWidth` after style writes, `getBoundingClientRect` on every PC/shop button, `getComputedStyle` ×2 plus 6 rects in `pointAt`, and `touchWords` regexes, all every frame | The tutorial (the first impression on a phone) forces several layouts per frame. | Recompute only when the target or text changes (or at 5–10 Hz); cache `touchWords` per step. | S |
| B7 | Medium | input.js:385 (a second permanent rAF): `overlay()` does up to 11 `getComputedStyle` per frame; `layoutMission` does 7 more per frame in raids; `stackLeft` alternates reads and writes. Timers that force layout: mobileui.js:185 (250 ms), aeroskin.js:107 (200 ms), hudlayout.js:140 (4 Hz), vandaag.js:125 (2.5 Hz) | Five unsynchronised loops each force style and layout at random moments: micro-stutter. ⚑ (hudlayout and vandaag already change-check their writes, but the timers still read.) | Use flags or classes for overlay state instead of `getComputedStyle`. Run everything from one throttled slot in the main tick: all reads first, then writes. Use a `ResizeObserver` for `#aeroMoney`. | M |
| B8 | Medium | mission.js:1088-1098 | The raid HUD rebuilds two `innerHTML` templates on **every shot** (about 10/s with automatics). | Build it once; update cached spans on change. | S |
| B9 | Medium | main.js:4225-4228 | The house-fade raycast is recursive into every child of each house within 45 m, every frame, and allocates a Vector3, a Set and an array. | Use one proxy box per house; skip the raycast when neither camera nor player moved; reuse objects. | S |
| B10 | Low | main.js:4171-4177 | The interaction scan calls `enabled()` and `pos()` for about 136 entries per frame; 37 `pos()` versions return a `new Vector3`. | Cache static positions and filter by squared distance first. | S |
| B11 | Low | enginesound.js:137-153, 243-256 | About 4,000 `setTargetAtTime` calls/s (7 voices × 10 params × 60 fps); voices swap with no hysteresis, and each swap builds 3–5 sources and 4 nodes. | Update at 20–30 Hz or on change past a threshold; replace a voice only when the candidate is 1.3× louder. | S |
| B12 | Low | kaasweer.js:255-281 | Rain updates 1,600 segments (38 KB upload) plus 260 splash matrices on the CPU every frame (it is already hidden indoors). | Move the fall into the vertex shader; set `splash.count = ns`. | M |
| B13 | Low | inrichten.js:90 (`JSON.stringify` per frame); woning.js:604 (`traverse` per frame at home); pchelp.js:139; rit.js:123 (ride HUD innerHTML changes almost every frame); bikes.js:312/360 | Smaller per-frame waste. | Cache or check for changes. | S |

### C. Spikes and leaks (the "huge drops")
| # | Sev | Where | Problem | Fix | Effort |
|---|---|---|---|---|---|
| C1 | High | mission.js:923 (removed at :2647 without dispose) | **A new `BoxGeometry` for every bullet pellet, never disposed.** That is a GPU upload in exactly the busy fight frames, and a leak for the whole session (8 shots added 13 geometries in the measurement). | Two shared tracer geometries, or a bullet pool or InstancedMesh. | S |
| C2 | High | mission.js:605 `gib()` | A new `MeshLambertMaterial` per gib chunk (8 per head pop, up to 220 kept), each casting a shadow, never disposed. | A colour-keyed material cache; `castShadow = false`; instancing. | S |
| C3 | High | mission.js:602 `casing()` (life 40 s), cap at :595 | Casings are separate meshes that live 40 s. Hundreds of draws build up, and once the shared cap of 500 is full, **new blood and sparks are silently dropped** (a visual bug too). | Instanced casings and particles (`partGeo` is already shared); casings get their own cap or become decals when they land. | M |
| C4 | High ⚑ | levels/sumaksteeg.js:95-110 | The flare `PointLight` sits in a group whose `visible` flips mid-fight, which changes the light count and recompiles every lit material (a 100 ms+ hitch). `flashL` and the strobes in frikandelhaven and speltpolder already do it right with intensity only. | Keep the light visible and drive only `intensity`; hide only the sphere. | S |
| C5 | High ⚑ | kaassan.js:410/524-525/574, kaaskorf.js:392/433, winkels.js:151/203, woning.js:173/422, binnen.js:265 (added on first entry) | Interior lights live inside groups that are hidden while you're outside, so **the first entry into each of these interiors recompiles every lit material**. `main.js:2687`, `pahuis.js:75` and `henk.js:212` keep their lights outside hidden groups for exactly this reason. | Move them out of the hidden groups (or fold them into A1's pool); otherwise `compileAsync` with the interior visible during the fade. | S–M |
| C6 | High | characters.js:658-669 `bloody()` (from mission.js:2124) | Each kill paints 10–30 splats on the character's canvas and re-uploads the texture with mipmaps. The first kill of a character also creates two full canvas copies. A multi-kill does this several times in one frame. | Take the clean copies at spawn; at most one upload per frame; ideally a blood-mask uniform with no upload at all. | M |
| C7 | Medium | mission.js:252-259 `teardown()` | Leaving a raid disposes geometry but **no materials or textures** (enemy canvases, signs, floors, `lam()` materials), so GPU memory grows with every raid. It also disposes **shared** geometry (characters `geoCache`, weapon prototypes), which then re-uploads with a hitch. | Track what each level created; dispose materials and maps too; skip shared caches. | M |
| C8 | Medium | mission.js:891 `dropItem`; main.js:3486 `coins()` (6 geometries per payout), 2560 `spiceCloud`, 3728/3747 gull splats; dents.js:99-104 (a material per crash bit, smoke puffs for as long as a wreck is visible); mission.js:408 `puff()` | Runtime geometries and materials that are never disposed, or churned per event. | One shared geometry and material per kind; pools. | S |
| C9 | Medium | dents.js:66-87 | One dent runs `computeVertexNormals()` and re-uploads the whole merged car body in the crash frame (both cars). | Normals for the moved triangles only (`moved[]` exists) plus `addUpdateRange`. | M |
| C10 | Medium | titlecity.js:143 (a canvas of about 3840×2560), kaasmap.js:87-101 (repaints everything at 3000×2000, then every quarter in one task), kaasaerial.js:70-87 (`getImageData` on a 2400×1600 mask) | Hitches of hundreds of ms on the title screen and on the first map open. | Paint once and share it; split the work over idle time (or OffscreenCanvas in a Worker); yield between quarters. | M |
| C11 | Medium | kaasmedia.js:147-169 | After the media player has been opened once, its visualiser rAF keeps drawing (up to 40 gradients per frame) **during gameplay**, because `pause()` never cancels it. | `cancelAnimationFrame` in `pause()`; stop when the canvas is hidden. | S |
| C12 | Medium | imperium.js:140 | Joint fronts and queues are built when you first come within 70 m, mid-walk (meshes plus canvas textures). | Prebuild during load or behind the `transit` cover. | S |
| C13 | Low | mission.js:2569-2573 popups; balloons.js:61 (`offsetWidth` per alert line); mission.js:270-281 `path()` (two new `Int32Array(W*H)` per path) | Small event-time costs in fights. | Pools; reuse buffers; `transform` instead of `left`/`top`. | S |
| C14 | Low | mobile.js:65 | Auto-quality only steps back up above 57 fps, so on 48/50 Hz screens quality never recovers. | Compare against the measured refresh rate. | S |

## Status
- **Done (PR #41, 2026-12-07):** A2, A4, A5, B5, C1, C2, C4, C11, plus the shadow flags on gibs, crash bits and umbrellas (part of A3). 20 shots now add 0 GPU geometries (was 30–31); street draw calls alternate ~690 / ~250.
- **Done (light pool, 2026-12-07):** A1 and, for the home areas, C5. `js/lightpool.js` turns every PointLight into a virtual one and copies the 6 most useful lit ones near Eddy into 6 real lights. Shaders in the home areas see 7 lights instead of 19, and entering the pawnshop or the joint compiles nothing new. Raids are unchanged: the pool steps aside (`mission.js` hubLights) and a raid entry still compiles the same 27 programs.
- **Done (fight drops, 2026-12-07):** C6 (blood is queued and painted for at most one character per frame: a 4-enemy multi-kill's worst frame went from 27 texture uploads / 2.2 MB to 10 / 0.5 MB), dead bodies stop being re-posed once their ragdoll settles, and the per-frame garbage in `ps2Animate` and `applyHold` (part of B3) is gone.
- **Done (raid teardown, 2026-12-07):** C7. Building the next level now frees the old one's materials, textures and skeleton bone data as well as its geometry. It keeps what other levels reuse (the van flash, nav arrow, grenade ring, session caches) and anything the rest of the scene still draws with. Over six raids (kroketkade/sumaksteeg alternating) GPU textures stay flat per level (about 610 to 680), where main climbed to 763 to 784. Found on the way: leaving a raid drops Eddy into the district street (about 3,400 geometries), and that count still creeps up a few hundred over repeat visits on both builds. That belongs to the district streets, not the teardown.
- **Item 3 measured first (2026-12-07):** B2 turned out small. Timed per frame at 4x CPU throttle, `updateStreet` costs about 3.5 to 4 ms, and the same indoors and outdoors. What actually spiked on the street was `roam.update`, the buurt streaming builder: single build steps of 120 to 136 ms (all of a buurt's parked cars in one step, a house plus its venue in one step). Fixed by splitting them: one car a step, and a venue a step of its own. The worst step is now about 50 ms, the 99th percentile went from 82–127 to 40–45 ms, and the built world is identical (per-chunk meshes, vertices, collision boxes). Still left: individual houses (`oldHouse` → `mergeStatic`, about 11 ms each, up to 40 ms) and locals (model plus texture upload, 20 to 37 ms).
- **On-device measuring (2026-12-07):** `?fps=1` shows a frame meter (`js/fpsmeter.js`): fps, average frame time, the worst frame, 1% low and frames over 33 ms for the last 5 s, plus a session line (worst, >33 ms, >100 ms, pixel ratio) that a tap resets. It is remembered per device; `?fps=0` turns it off. Headless numbers (SwiftShader, about 2 fps) cannot stand in for the tablet, so use this for before/after checks.
- **B1 measured and dropped (2026-12-07):** `collide()` costs about 0.14 ms a frame walking and 0.18 ms in a raid with every foe chasing (2 and 12 calls), about 1% of a 60 fps frame. A grid would save a fraction of that and risk changing how boxes push Eddy. Only the rare unstick search (up to 192 calls in one frame) is notable.
- **Done (streaming leftovers, 2026-12-07):** `mergeStatic` and `kit()` (js/richtex.js) bake each part straight into the merged arrays instead of building two or three throwaway geometries per box: bit-identical output (checked over 593 merges and 542 kit builds, 3.2M vertices), merge 2.3x and kit 1.6x faster. Locals built while Eddy walks (js/roam.js → js/wijkleven.js) finish in the background model queue and upload on first draw; districts behind the loading card still build them up front. A buurt's build plan gets a frame of its own. Walking into Kroketkade, per frame (streaming plus character queue): total 896–991 → 598–625 ms, p99 35–39 → 17–20 ms, worst 83–91 → 35–48 ms, frames over 16 ms 9–10 → 2–4.
- **Done (street piece, 2026-12-07):** the last 35–48 ms frame walking into a buurt was its street piece (one kit of ~180 bollards, lamps and markings). `kit()` reuses one geometry per box/cylinder size and `bake()` writes three's Vector3 matrix arithmetic out inline (kit builds now 2.2x faster than the original, still bit-identical); the bollard dome is shared; and `kit().buildSteps(k)` bakes the same mesh over k frames, so js/roam.js builds a street piece in six steps. Worst frame walking into Kroketkade (streaming plus character queue): 39–46 → 19–24 ms, none over 33 ms.
- **Platforms (2026-12-07):** the OnePlus Pad and PC come first; the phone is a test device only.

## Suggested order
1. **Quick wins (one PR, about a day): A2, A4, A5, B5, C1, C2, C4, C11, plus the shadow flags in A3.** Mostly one-liners with the biggest effect per line. A5 and A2 matter most on the Pixel and the OnePlus Pad.
2. **Hitches: C5, C6, C7, C8, C3.** These are the "huge drops" in fights and on first room entry.
3. **CPU structure: B1 (collision grid), B2 (gate the street), B3/B4 (scratch objects), B6/B7 (one read/write slot).**
4. **Light pool (A1):** the biggest steady GPU win, but it touches every interior, so do it with QA.
5. Afterwards, extend auto-quality to step down shadows (map size, then off), the light pool and crowd distance, not just resolution.

Measure each step with the same probe: scene draw calls, lit and visible lights, casters, and geometry growth over a raid. That probe (Playwright plus a wrapped `renderer.render`) should go into `dev/` as a perf smoke test.
