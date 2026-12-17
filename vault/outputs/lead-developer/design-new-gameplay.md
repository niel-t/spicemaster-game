# New gameplay: four designs (2026-12-17)

Four one-page designs, written by read-only design agents from the code at main 7f722f5. Nothing here is built yet. Each design ends with a first slice that can ship alone, and open questions for the human.

| # | Feature | What it adds | Size | First slice |
|---|---|---|---|---|
| 1 | Enemy variety per gang | Gang guns and one specialist each (Flessengooier, Peperspuiter, Lichtkogelman), with floor tells and counters | M | Gun swaps per gang + the Flessengooier |
| 2 | Hijack chase (kaping) | A Klusbord job: ram a rival spice truck to a stop on the A10 and load its hot crates | M | One truck, rams and swerves, the "112 gebeld" clock, no police cars |
| 3 | District favours | Two favour-givers a day per district; standing makes raw spice cheaper and unlocks a local Naknik | S-M | Lost bike, fetch, dispute, cheaper kruid venue, Perks column |
| 4 | Tegenzet (late-game gang moves) | After the finale a weekly gang move, answered with a raid, a payment or a deal within 3 days | M | Price war, bribed client, occupied Pand, with card, Wat nu? row and toast |

**Suggested order:** 1 first slice (raids are the most-played activity), then 4 first slice (the late game is still the thinnest part), then 2 and 3. Each first slice is a separate build round with one push.

**Decisions the human needs to make** are collected at the end of each design.


---

### 1 · Enemy variety per gang (gameplay audit R10)


---

## 1 · Enemy variety per gang (gameplay audit R10)

### 1. Pitch
Each gang fights its own way. The Lampas throw bottles of burning frying fat to flush you out of cover, the Noshgey pepper-spray you up close, and the Abdavissies fire flares that light you up so every smuggler knows where you are. Each threat gives a clear warning, has one good answer, and comes in slowly through the act, so the first raids of an act stay easy.

### 2. What the player sees
- **Flessengooier (Lampas).** He crouches behind a counter or rack and lifts a bottle with a burning rag (an orange flame on his hand, a *fsst* sound). A **red ring** appears on the floor where it will land, 0.9 s before it does. The bottle smashes and leaves a burning fat patch.
- **Peperspuiter (Noshgey).** A green-aproned guard runs in holding a red can at arm's length. A **red floor cone** (the sight-cone mesh, tinted red) shows the spray for 0.5 s, with a hiss. If it catches you, the screen edges go red for 3 s, a small "PEPPER" tag sits next to the hearts, and your shots spread wider.
- **Lichtkogelman (Abdavissies).** He raises a fat orange pistol overhead and calls out ("Licht!"). The flare flies slowly (12 m/s) with a red trail and lands in a **red ring of light, 6 m across**. While you stand in it, the HUD shows **MARKED** and every Abdavissie knows where you are. In a heist the flare also lights you for the stealth check.
- The first time each specialist sees you, a short banner explains him. This is the same one-off pattern as the tray shield (`R.shieldSeen`). Three new lines go into `TIPS`. On the tablet every warning is on the floor (a ring or cone) plus a sound, so it still reads under your thumbs. There is no laser and nothing in the HUD corners.

### 3. Rules and numbers
| | Lampas | Noshgey Kariot | Abdavissies |
|---|---|---|---|
| Base guns today | Makarov, sawn-off, bat | same | same (CZ only in the warehouse defence) |
| Gun upgrade | joint 6+: 1 in 5 gunmen gets an **Uzi** (`smg`, 4-round bursts) | joint 3+: Makarov → **CZ**, sawn-off → **pump** | joint 1+: Makarov → CZ; joint 4+: at most 1 **M16** per room (no wall penetration for enemy shots) |
| Specialist | Flessengooier | Peperspuiter | Lichtkogelman |
| Warning | flame on his hand 0.6 s, then a red ring 0.9 s | red cone 0.5 s, hiss | arm up and a shout 0.5 s, slow red flare |
| Effect | 1 heart on impact; the patch burns 3 s, 1 heart per second you stand in it; it also burns Lampas | no damage; aim spread ×2.5, no aim assist, 3 s | MARKED while you are in the light (8 s): no searching, `react` ×0.7; a heist counts the spot as fully lit (`litAt` = 1) |
| Range / rate | throws only when he cannot see you and your last-known spot is 4-10 m away; every 3.5 s | 3.5 m, 70° cone; every 4 s | 6-16 m; one flare alive per level; every 9 s |
| Counter | step out of the ring; shoot him during the wind-up and the bottle drops at his own feet | sidestep, or hit him during the wind-up (the existing melee counter); a flashbang | leave the light, or stand on the flare and press E/ACTIE to stamp it out (0.6 s; it hisses out in water); kill him first, as he hangs back like a `careful` gunman |
| Drop | his bottle is gone; a Makarov | a CZ (9mm: helps audit R11) | a CZ; M16 men drop 5.56 |

**Ramp.** The specialist count comes from the joint's order in its act (`k` in the `LAMPAS`/`NOSH`/`ABD` tables in main.js), not from rank. Rank runs ahead of the acts (T9), so it would ramp too early.
- Joints 1-2: none. That covers the District 1 tutorial raids and the opener of each act.
- Joints 3-4: one specialist. Joints 5-7: two. Joints 8+: three.
- New Game+ adds one specialist (the cap is 4). Remixes and retakes use the level's own count. The warehouse defence gets one specialist in the final wave only.
- Heists: the Abdavissie suspicion in heist.js (`h.susp`) adds a Lichtkogelman when suspicion is 2 or more. On a Nachtklus he fires only when a guard is half-alerted, so the flare comes before the alarm instead of after it.
- Specialists have the gang's normal hp (Lampas 1, Noshgey and Abdavissies 2) plus a 200-point score bonus. The pay per Lampas is unchanged.

**Paravim: no new specialist.** They already have the most variety in the game: machetes, revolvers, tray shields, bickering pairs, Wraak, 3 hp and the sandstorm. Leave them as the contrast.

### 4. How it fits
- **Reused.** Specialist picks go through `spawnEnemies`/the reset (around line 2029): a seeded pick (`rng32(hashStr(id))`) of non-boss gunmen, then `setFoeWeapon`, so no level file changes. The weapon swaps use the same faction-mapping idea as `defendActivate` (line 1444). The bottle and flare reuse the `nades` arc and `updateNades` bounce. The fat patch and flare light reuse the `nadeRing` mesh look and `particle()`. The pepper cone reuses the `updateCones` fan with `rayLen`. The new threats sit in the chase branch next to the gun's `tellOn`. MARKED writes `f.lkx`/`f.lkz` for the gang. In heists the flare plugs into `litAt` the way `levelLit` does.
- **New.** Enemy-only `WD` entries `fles`, `peper`, `flare` (`foe: true`, kept out of `SHOP_SECS`). A small `SPEC` table (wind-up, rate, range) and a `hazards[]` list for fat patches and flares.
- **Day plan and heat.** No change: a raid still takes the day. The only link to heat is the heist suspicion hook above.

### 5. Build plan
| Part | Files | Size |
|---|---|---|
| Pass act and joint `k` into mission opts | main.js, mission.js | S |
| Per-faction gun swaps and the specialist picker with its ramp | mission.js, arsenal.js | S |
| Flessengooier: arc, ring, fat patch, counter | mission.js | M |
| Peperspuiter: red cone, PEPPER state, spread | mission.js | M |
| Lichtkogelman: flare, MARKED, `litAt`, stamping it out, heist suspicion hook | mission.js, heist.js | M |
| Tips, banners, sounds | mission.js, gunaudio.js | S |

**First slice that can ship alone:** the opts plumbing, the gun swaps (Uzi, CZ/pump, CZ/M16) and the Flessengooier with the ramp. That covers all of Act 1 and fixes "same three guns" in Acts 2-3 without new behaviours there.

### 6. Risks and open questions
- **Frame cost.** Bottles and flares share one sphere geometry and material (at most 2 in flight). A patch is one additive disc (1 draw call, 3-8 s). The pepper cone costs 13 rays × about 14 steps only during its 0.5 s wind-up. The AI checks run every 0.5 s and only in chase. I estimate under 0.3 ms per frame on the tablet; this needs measuring with the fps meter on Loempialaan.
- **Flare lighting.** A real PointLight that appears and disappears changes the light count and makes every material recompile (lightpool.js header). Either reserve one light at intensity 0 for Abdavissie levels, which costs one extra light in every pixel's light loop for the whole raid, or **(recommended)** use no light and fake it with an additive floor decal plus the `litAt` rule.
- Should the player be able to pick up a flare gun (light dark rooms, mark enemies for nothing) or the pepper can? I'd say not in the first slice.
- An alternative Noshgey signature is a vape-smoke cloud (`smokeAt`) dropped when a guard is hurt, which is cheap and already built. Pepper is more personal. Which do you prefer?
- The burning fat could read as too violent next to the bat. A cold fat puddle that makes you slide is the softer option.
- I did not run the game; this design is from reading the code at 7f722f5.

---

## 2 · Kaping op de A10 (hijack chases on the ring road)

### 1. Pitch
Kevin texts a tip: a Lampas spice truck is on the A10 heading for its afrit. Eddy takes the Oofmobiel out, finds the truck in traffic and rams it until the driver gives up on the vluchtstrook. Then he pulls up alongside, the crates go in the back, and he gets off the ring before the police turn up. It's a short, loud drive with a clear goal, and it brings back the ramming the A10 lost when the ring road replaced the old straight snelweg.

### 2. What the player sees
- **Klusbord** row: *"Kaping: Lampas truck on the A10, S108 → S106. 8 hot crates."* The button says **Rij uit**. It starts a normal trip from home to the truck's afrit (`economy.js` `rollDay`, `doJob`).
- **On the ring**: the yellow sat-nav point and the road chevrons (`routeguide.js`) point at the truck once it is within 800 m. The trip HUD (`rit.js` `hud()`) gets a second bar: **DOELWIT Lampas Logistiek 100%**, with the distance and *"afrit S106 over 1,2 km"*.
- **The chase**: the controls are the existing pedals and steering bar (tablet) or W/A/S/D (PC). There are no new buttons. Before each dodge the truck shows a 1 s tell: brake lights before a brake-check, the indicator before a swerve.
- **The stop**: at 0% the truck pulls onto the vluchtstrook, the driver runs off over the berm, and a dashed yellow box appears beside the truck. Stop in it (under 1 m/s) and a 3 s **LADEN** ring fills, one crate per tick. Driving off early takes only the crates already loaded.
- **Police clock**: *"112 gebeld · 0:60"* in red under the bars, starting at the first hit. Off the A10 through any afrit with the clock still running counts as a clean getaway.

### 3. Rules and numbers
| | Lampas (Act 1) | Noshgey (Act 2) | Abdavissies (Act 3) |
|---|---|---|---|
| Gate | Mengmeester + `state.district1` | Noshgey nights open (`nightsOpen`) | dock nights open |
| Tipper | Kevin | Shooki | De Fluisteraar |
| Truck HP / load | 100 / 8 crates | 140 / 10 | 180 / 12 |
| Fights back | brake-check, swerve | + 1 chaser car below 50% | + 2 chasers |
| Clock | 60 s | 50 s | 45 s |
| Crate (fence now / later) | W 750 / W 1.500 on Kaasplaats | W 1.200 / 8 kg bio paprika | W 1.500 / 4 kg kardemom |

- **Offer**: at most one kaping on the board, on about 1 market day in 3 (seeded in `rollDay`). Taking it makes the day a work day (no raid), and it counts as the day's delivery drive.
- **Truck AI**: cruises at 80 km/u in the right lane. It flees at 105 km/u once Eddy is 40 m behind (20 m with Mo's tinted windows `ramen`). It takes its afrit after about 2,5 km of ring.
- **Hits**:
  - Rear hit: `(rel − 2) × 4` HP, capped at 30.
  - Side hit on the truck's rear half (PIT): ×1.5, and the truck is pushed half a lane towards the shoulder.
  - Hits are 0,6 s apart at most (the existing `crashT` gate).
  - So a stop takes about 4 to 6 good hits.
- **Van damage**: the existing `bump` rule `(rel − 2) × 1,1 × van.dmg`. Ramming into a brake-check costs ×1,5. Mo's steel plates (`staal`) apply as usual.
- **Fighting back**:
  - Brake-check: every 8 to 12 s while Eddy is within 15 m behind.
  - Swerve: into the lane Eddy is moving into.
  - Smoke from 30% down (the existing `dents.js` smoke).
- **Clock**: each hard hit on a civilian car (rel > 12) takes 10 s off. If it runs out: POLITIE ★, the crates are seized (the `luik` hidden compartment keeps them), the existing snelpolitie arrest fine for 1 star, and the trip ends.
- **Reward**:
  - Crates go in as `heist.js` hot crates `{n, day, f}` (fence now or cool down, as for a Nachtklus).
  - The van holds `floor(cargo / 150)` crates: blauw 6, with the springs (`veren`) or the Zilver 10, De Grijze Reus 20.
  - The job gives +100 rep and +10 heat with the faction.
  - Early on that is W 4.500 to 9.000 from one drive, about the same as a delivery run plus bounties.
- **Failure**:
  - The truck reaches its afrit ("Weg is ie"): faction heat +5.
  - Van at 0%: the existing `OOFMOBIEL KAPOT` + Mo's tow (`garage.js` `towFee`, ×rank).
  - **Omkeren**: the existing choice between tow and wear.
  - Dents always go home as wear (`homeDents`, 0,15 per %).

### 4. How it fits
- **What it reuses**:
  - The ring cars, rails and `bump`/`scrape` hooks in `ringweg.js` `update0`.
  - One of the six HEAVY box trucks already on the ring (`rit.js` `makeTruck`, `truck.js` livery). No new mesh.
  - The `rit.js` trip, HUD, `damage()`, `giveUp()` and `finish()`.
  - Sat-nav and chevrons (`buurt.setPoint`, `routeguide.js`).
  - `heist.js` hot crates and the fence.
  - `garage.js` tow, wear and mods.
  - `economy.js` Klusbord, `work()`, heat and rep.
- **What it fixes**: the snelweg police (`snelpolitie.js`) and the gang ambush only run on the old straight strip (`R.phase === 'ring'`, used for the A4/A6 now). The A10 (`'aring'`) has neither, so the Klusbord's "Scout Oude Kaaswijk: the Lampas will try to ram you" promises an ambush that never comes. A kaping brings ramming back to the A10.
- **Heat**: hijacks keep rivals angry after Act 1, which works against the "pressure stops after Act 1" problem (gameplay audit T5).

### 5. Build plan
| File | Change | Size |
|---|---|---|
| `kaping.js` (new) | job state, truck AI step, hit rules, clock, loading, results, `S.kaping` debug hooks; the core step works on `{s, d, v}` with no THREE | M |
| `ringweg.js` | a `target` flag on one car: fractional lane (lerped `d`), flee speed, side-hit branch (today a side touch only brakes the car), afrit exit | S-M |
| `rit.js` | pass `o.kaping`, route `bump` to it, HUD bar and clock, sat-nav on the truck, result to `onDone` | S |
| `economy.js` | `kaping` candidate, row, `DID.kaping`, finish | S |
| `heist.js` | export `addHot(n, f)` | S |
| `truck.js` | three made-up liveries (Lampas Logistiek, Oatly-ish "Haverhaven", Havenexpress Abd) | S |
| `main.js` | wiring, **Rij uit** → `driveNow` | S |

- **First slice, ships alone**: the Lampas truck only, with rear and side hits, brake-check and swerve, the clock instead of police cars, loading, and hot crates.
- **Slice 2**: the chaser cars, plus the Noshgey and Abdavissies trucks.
- **Slice 3**: real police units on the ring. This means porting the `snelpolitie.js` units from x/z to road coordinates. It's an M-L job that also brings back the A10's flitser and ambush chases.

### 6. Testing under SwiftShader (0,1 to 0,3× speed)
- **Logic**: a node script steps `kaping.js` on a fake straight road (`{s, d, v}`) through about 1.000 scripted chases. It checks hits-to-stop for each faction, flee speed against the van, clock timeouts and the crate count for each van. This runs in milliseconds with no browser.
- **In the game**:
  - Start with the skill's trip recipe, then `road:home,150`.
  - Then `eval:S.kaping.spawn(25)` puts the truck 25 m ahead in Eddy's lane, and `drive:gas,3g` rams it straight on with no steering.
  - `eval:S.kaping.hit(100)` jumps to the stop, and `eval:S.kaping.park()` puts the van in the loading box.
  - Use `gwait`, not `wait`.
  - `perf:3` before and after a spawn.
- **Feel** (the dodge timing and whether ramming is fun): only a human on the tablet or PC at real frame rates.

### 7. Risks and open questions
- **Frame cost**: no new meshes. The livery is one 512 px canvas texture. The AI is one extra branch for one car. Dents on a box truck stay cheap (boxes aren't split, per audit F1). The chasers are existing ring cars, repainted. Slice 3 adds up to 3 Kaasla meshes, the same as today's strip chase.
- **Under tablet touch steering, a PIT may be too fiddly.** Rear hits alone can still stop the truck. Is that enough?
- **The pay matters early and is nothing late** (audit T2). Should an Act 3 truck carry something money can't buy (a manifest for the story, or a Mo part)?
- **Does a hijack count as the day's delivery drive, or is it its own slot?**
- **Should the police chase (slice 3) come before slice 2?**
- **I didn't run the game for this.** Everything above is from reading the code at 7f722f5.

---

## 3 · Gunsten: favours from the district locals

### 1. Pitch
The locals in each district town stop just standing there: every day two of them have a small *gunst* (favour). Eddy fetches a part, finds a lost cat or bike, settles a shouting match between two shoarma zaken, or drives 20 kg of Kip Shoarma to a verjaardag. Each takes 1-3 minutes and pays a little money. What they really build is buurt standing, and standing opens cheaper raw spice, early warnings and, at the top, a local who joins the crew.

### 2. What the player sees
- A local with a favour has an orange **"!"** over their head and an orange ring on the minimap (the ring `minimap.js` already draws for undone npcs). Tap or [E]: one dialogue card, two big buttons ("Doe ik" / "Niet nu").
- While a favour runs, one HUD line under `planLine` shows it, e.g. *"Gunst · Fatima's oven part: Fietsenmaker Ali → back to Fatima · 1:40"*. The route arrow (`deps.route`) points to the next stop.
- **Kwijt** (lost): a 30 m search circle on the minimap and one hint line ("Poes Quinoa hates the gokhal noise. Try by the water."). The cat or bike has an [E] label ("Pak de kat").
- **Ruzie** (dispute): a three-button choice card (side A / side B / split). One line of evidence comes first, from a venue or a passer-by.
- The **Buurten** tab on the PC (`buurtrep.html`) gets a "Perks" column. When a tier changes, the toast that exists now names the new perk.

### 3. Rules and numbers
| Favour | Time | Day plan | Pay | Buurt rep | Opens at |
|---|---|---|---|---|---|
| Boodschap (today's errand, kept as is) | 75 s, one way | free | W 80 | +3 | always |
| Kwijt: cat or bike | 3 min | free | W 100 + a snack | +5 | Onbekend (≥ -25) |
| Ophalen: fetch a part from a venue and bring it back | 2 min round trip | free | W 120 | +4 | Bekend gezicht (10) |
| Ruzie: settle a dispute | ~1 min of dialogue | free | none | +6 if fair, +2 if not (and -2 with the loser's venue for the day) | Bekend gezicht |
| Feestje: 1-3×K kg of an open blend to a party door | by 22:00 (`klok.js`), by van | **marks a work day** (`gunst`) | 1.3× the blend's value | +8 | Gerespecteerd (35) |

- Each district has 2 favour-givers a day, seeded by day from its `LOCALS`. Only one favour runs at a time, and there is at most one Feestje a day across all districts.
- Gehaat or Gewantrouwd districts hand out only Ruzie ("Prove you're not a Lampas stooge").
- Rep drifts back 0.5 a day (`onDay`), so one favour every few days holds a tier. Getting from 0 to Een van ons takes about 10-12 favours plus chats and a raid there.

**Standing perks (per buurt, on top of the price bias that exists now):**
| Tier | Kruid venue (`binnen.js` spice, `wijkleven` kruid) | Rumours | Locals |
|---|---|---|---|
| Bekend gezicht (10) | 0.85 → **0.80** of base | – | Ophalen, Ruzie |
| Gerespecteerd (35) | **0.75**, 2× kg (10×K), pick 1 of the shop's 3 spices | the café also warns **one day early** of the next rival campaign (`PRESSURE` undercut/poach/spoil) on a key account in this district | Feestje |
| Een van ons (70) | **0.70** | the café also names who is poaching | **one named local applies as a Naknik** (below), and *buurtwacht*: once every 14 days the buurt cancels one review-bomb or poach day here |

**The local Naknik:** one per district, with fixed stats and a quirk: Docker Bennie (Tempo 5, "Sterk als een bakfiets"), Bakker Fatima (Mengen 5), Barista Jasper (Mengen 4, "Stiekeme proever"), Straatveger Kees (Werkethiek 5). Bennie, Fatima and Kees are in `LOCALS` already; Jasper is the Hipsterheuvel local. They show up at the Uitzendbureau the next market day with **no fee** (a normal fee is `feeOf`, about W 5-6k) and the normal W 150 a day wage. They still count against `NAK_BY_RANK`. If Eddy fires one, the buurt loses 15 rep.

### 4. How it fits
- **Reuses:** `wijkleven.js` `meet()`, `errand`/`errandDone`, `spotSale` (the Feestje takes stock the same way), `rumour()`, `used/use` (once a day), the `ENC` choice card pattern. Also `buurtrep.add/tierOf`, `deps.route`, `minimap.marks`, the `binnen.js` kruid price line, and the `sollicitanten.js` pool.
- **Extends, not duplicates, `buurtrep.js`:** no new meter. `state.buurtrep` gets `gunst: {id: count}`, `joined: {id: true}` and `wacht: {id: day}`, plus one `perks(id)` that returns `{kruidMul, kruidKg, warn, naknik}`. Peperpijp and Almere have no buurt (`REP_OF`), so they get no favours.
- **Day plan:** favours done on foot don't touch the plan, so a player can do one in the street before walking into a joint on a raid day. The Feestje uses the van and stock, so it calls `econ.work('gunst')` (new `DID` key "buurt favour"). On a raid day it is greyed out with the `raidWhy` text. It fits a work day next to loods and rit.
- **Acts:** districts open with `show()` (Hipsterheuvel at Act 1, Dokken and Zandwijk at Act 2), so their favours open with them. The home buurten (Spekbuurt, Uitjesbuurt, Kroketkade, Komijnstraat) use the same templates.
- **Heat:** a Ruzie with a gang jongen ("chase off the Lampas toll kid") adds +3 heat, the same as `ENC` toll.

### 5. Build plan
| Part | File | Size |
|---|---|---|
| Favour templates per district, giver pick, one active favour, HUD line | `wijkleven.js` | M |
| `perks()`, counters, Perks column | `buurtrep.js` | S |
| Kruid price and kg from `perks` | `binnen.js`, `wijkleven.js` | S |
| `gunst` work kind, campaign rolled a day ahead for the warning | `economy.js` | M |
| Local candidate in the pool | `sollicitanten.js`, `crew.js` | S |
| "!" sprite, cat mesh, search ring | `wijkleven.js`, `minimap.js` | S |

**First slice (ships alone):** Kwijt (bike only, reusing a `bikes.js` parked bike), Ophalen and Ruzie, plus the three kruid discount tiers and the Perks column. No economy change, no new mesh beyond the sprite.

### 6. Risks and open questions
- **Frame cost:** two "!" sprites per town (one shared texture, 2 draw calls) and one cat while it is lost (~150 triangles, no shadow, 1 call). Nothing ticks: the timer runs in the `wijkleven.update` that exists now. Ruzie and Feestje are dialogue and a route arrow only. Expected cost under 0.1 ms; the tablet needs a check.
- The early campaign warning means the economy has to roll a campaign a day ahead. Is that worth an M change, or should the café just hint at the gang's heat level?
- Locals are full-size people and Naknikim are small (scale 0.68). Should the joined local keep their own look or get the Naknik one?
- Should favours come to Peperpijp and Almere with their own buurt entries?
- At 0.70 the kruid venue undercuts the Kruidenbeurs by 30% on 100 kg a day. That is small against 1,000+ kg of demand, but it could become a daily chore loop. Should it be capped to one venue a day?
- I didn't run the game for this design. The numbers come from the code at 7f722f5.

---

## 4 · Tegenzet: the gangs strike back (after De Gouden Molen)

### 1. Pitch
What is left of the Lampas, Noshgey Kariot and Abdavissies wants a piece of Eddy's Kaasland. Once a week one gang makes a move. Eddy has 3 days to answer it with a raid, a payment or a deal, or he pays a cost. The 56-day Nalatenschap and the fonds stretch become "defend what you built".

### 2. What the player sees
- **Dinsdag morning** (Maandag already has the Krant and the bills): a line from the gang's caller (Kevin, Shooki or De Fluisteraar, as in `updateSiege`), then a toast, **TEGENZET · LAMPAS**, held until Eddy is free.
- **Dagrapport:** a card at the top, like the dispute cards. It says what happened, the cost if ignored and "2 days left", with 44 px buttons **Raid** (Wijs de weg), **Pay W x** and **Deal**.
- **Wat nu?**, first row: "Tegenzet: the Lampas undercut you in Oude Kaaswijk. 2 days left: remix a joint there, or pay W 48.000."
- **Map:** the target gets the red TAKE IT BACK pin. **Krant**, next morning: the move, or "Eddy slaat terug".
- No new HUD, on tablet or PC.

### 3. Rules and numbers
- **Grudge (wrok, 0-100)** per gang, on the old heat ladder. It starts at 30 on `state.finale` and rises 10 a week. The angriest gang moves, with the strongest move its grudge allows, never the same move twice in a row.
- **T** = yesterday's trade (as in `harbourFee`), at least W 20k; late game it is about W 75-100k.

| Move | Grudge | Ignored | Raid answer | Pay | Deal |
|---|---|---|---|---|---|
| Prijsoorlog | 40 | Key accounts in one district pay 65% for 7 days | Remix a joint there | 0.5T | 80% for 4 days |
| Haven dicht (Abd.) | 40 | Spice 1.3x for 5 days | Raid a Dokken joint | 2x harbour fee | – |
| Omgekochte klant | 60 | One account buys elsewhere 7 days, trust −15 | Raid in its district | 0.4T | 15% off 2 weeks |
| Weggekaapt | 60 | The best Naknik (named) leaves | Remix at their meeting joint | 0.3T | 2 days off, mood +30 |
| Pand bezet (Lampas) | 80 | The Pand shuts and loses 30% of its stock until raided | TAKE IT BACK remix | 0.6T | – |
| Belegering | 100 | The existing siege loss | Defend (`defendSetup`) | – | – |

- **Grudge after an answer:** a raid −40, paying −20, a deal −10. Ignoring adds nothing, so the grudge climbs on toward the siege.
- A raid answer pays the remix, plus 0.3T of their stock and +300 rep, and takes the whole day (`canRaid`). Paying or a deal takes no time.
- At most one siege every 4 weeks.
- **New Game+:** costs ×(1 + 0.25·ngp), at most ×2; grudge +5 a week per level. From NGP 2 a second gang with grudge ≥ 80 may move in the same week, at most 2 moves a week. The siege `pr` and the foe hp already scale with ngp.

**Not a chore:**
- One move a week, on a set day.
- Every move can be answered without a fight, in one tap.
- **Ontzag:** 3 raid answers in a row buy a quiet week ("De straat is stil" in the Krant).
- **"Razim regelt het"** on the Bank tab auto-pays every move at 1.25x: one switch turns the system off.
- The move, the gang and the target rotate.

### 4. How it fits
- **Reuses:**
  - `economy.js`: `e.press` (undercut, poach, block), `answerRaid`, `e.retaken`, `whShut`, `siegeResult`.
  - The other parts: the remix with `retake:true` (`main.js`), `remixFor` (`mission.js`), the Dagrapport cards, `pchelp.js todo()`, the Krant `world.note`, and the GANG scores in `top10.js` (they swell with grudge).
- **Needed changes:**
  - Today `rivals()` drops press entries once `state[f.done]` is set, and `turf()` clears `e.retaken` after Act 1. Tegenzet entries need `late:true` to survive both.
  - This also makes a bezet Pand really shut, which settles s3 E8.
- **Timing:** about 8 moves during the Nalatenschap, then it runs on. It waits while a story card or a siege is pending.

### 5. Build plan
| File | Change | Size |
|---|---|---|
| new `js/tegenzet.js` | Moves, grudge, costs, the ignore result, Ontzag, NGP scaling, the card | M |
| `economy.js` | `late` entries survive; a call from `turf()` once the finale is done | S |
| `main.js` | Deps, the caller line, the siege hook, crew removal | S |
| `pchelp.js`, `kaasweer.js`, `top10.js` | The Wat nu? row, a headline kind, the gang scores | S |

**First slice:** Prijsoorlog, Omgekochte klant and Pand bezet, with the card, the Wat nu? row and the toast. All of it is reuse. Weggekaapt, the siege, Ontzag, Razim and NGP come second.

### 6. Risks and open questions
- **Frame cost:** about none. There are no new meshes or AI; it is one call on the day roll, and the raids are existing levels.
- Are "what is left of" the beaten gangs good enough as heirs? Should Blokaas or the Paravim join?
- Is 0.3-0.6T (about half a day's trade) enough bite next to W 1M in the bank? Should an ignored move also cost Top-10 places?
- Should it start at Act 3 in New Game+?
- Does Razim's auto-pay make the system too easy to skip?
- Check that `crew.js` copes with a Naknik leaving mid-week.
