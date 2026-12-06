---
task: design-core-loop-review
role: lead-designer
date: 2026-12-06
---
# Core loop and economy review

## Summary
- The game has far outgrown its docs. The code runs 4 acts and 41 missions, 16 spices, 11 blends and about 12 PC systems. `browser-game/README.md` still describes 3 missions and 8 spices, and `docs/decisions.md` records no decisions at all.
- In the code, missions drive progress and the trade pays for it. The root README pitches a management sim with raids on the side. Nobody has written down which of the two is the core.
- The spice economy has a weak decision layer. Spice costs only 18-25% of what a client pays, so Bio grade always wins and market timing barely matters. That undercuts the pitch's "price vs quality vs quantity" (`README.md` L23).
- There are too many money sources and PC tabs, and too many of them open early. The first hour has no clear "this is how you make money".
- Priorities: (1) write down the core loop and one source of truth for its numbers, (2) make buying and blending real decisions, (3) cut the systems the first hour throws at the player.

## Current core loop
Legend: **[I]** implemented in code, **[P]** pitched or planned and not (fully) in code, **[~]** partial.

```mermaid
flowchart LR
  A[Warehouse: Dad's junk to Kaasplaats  I] --> B[Kaasdows PC: Kruidenbeurs buys, 2-day delivery  I]
  B --> C[Mengkamer: Naknikim mix 100 kg/day each  I]
  C --> D[Dagrapport: clients take orders, trust/control  I]
  C --> E[Groothandel: sell surplus, 400 kg/day  I]
  D --> F[Wilders]
  E --> F
  F --> G[Arsenal: The Russian  I]
  G --> H[Missions / raids: take a joint  I]
  H -->|new client + territory + milestone| D
  H -->|milestones open recipes, grades, features| B
  H -->|market day ends| B
  F --> I[Grow: Panden, machines, Naknikim, Loods  I]
  I --> C
  H -. heat .-> J[Lampas heat: price war, retakes, warehouse raid  I, Act 1 only]
  J -. pressure .-> D
  D -. late payers .-> K[Customer handling: negotiate, remind, collector, drop  ~ deal card + debt jobs only]
  F -. side income .-> L[Klusbord, machine trade, Nabil loans, Tryshtahn car orders, spoed deliveries  I]
  H --> M[Finale: De Gouden Molen, Gouden Mix, New Game+  I]
  B -. P .-> N[Pick vendors by price vs quality vs quantity  ~ grades exist, no real trade-off]
  C -. P .-> O[Recipes grow more complex for more money  ~ value climbs, cost share falls]
```

The day clock: one market day is either a **raid day** or a **work day** (warehouse work plus one delivery drive). You get a free rest day every 3 days (`js/economy.js` L91, L294). The Naknikim mix overnight, clients pay and prices move.

## Issues found

1. **The docs no longer match the game.**
   - **Why it matters:** every agent and collaborator reads the docs first and designs against a game that no longer exists.
   - **Evidence:**
     - `browser-game/README.md` lists `js/drive.js` and says the drive is top-down. The file is gone: `js/rit.js` L2-3 replaced it with a 3D drive.
     - The README names 3 level files. `LEVELS` in `js/mission.js` L80 has 41.
     - The README says 8 spices and 3 blends. `js/economy.js` L10-51 has 16 spices and 11 blends.
     - The README says a Naknik mixes 10 kg a day. The 2026-12-06 rescale made it 100 (`js/schaal.js`, K = M = 10).
     - The README puts Kruidenbaron at 4.000 rep. The code says 3000 (`economy.js` L138).
     - The README says Henk shows up at W 5.000. The code hint says W 50.000 (`economy.js` L160).
     - The README says a market day passes "after every outing". The code uses the raid/work/rest-day model.
     - The root `README.md` L64 still says `src/` is empty until an engine is chosen. L62-63 says `characters.md` holds The Consigliere, The Money Man and The Don, but they are not in that file.
2. **Decisions live only in code comments.**
   - **Why it matters:** settled questions get re-litigated or quietly contradicted.
   - **Evidence:**
     - `docs/decisions.md` still lists engine, perspective and platform as open, although the game ships on three.js in the browser.
     - Dozens of "Tristan 2026-11-xx" calls exist only as comments, for example the recipe unlocks (`economy.js` L37-40), the bulk scale (`schaal.js` L1-3) and rest days (L91).
     - Tone and violence are open in `README.md` L53. The game already has executions of downed Lampas and Club Monique (`browser-game/README.md` controls table and venues).
3. **The father's name is inconsistent, and so is "Henk".**
   - **Why it matters:** it breaks the tone and confuses the writer.
   - **Evidence:**
     - The docs say "Eddy Sr." (`README.md` L15, `browser-game/README.md` story flow).
     - The code uses only "Freddy Sr." (`js/freddy.js`, `economy.js` L44, 47 files with zero "Eddy Sr").
     - "Henk Cijfer" is the bookkeeper (`docs/characters.md`, `js/henk.js`), but `FEAT_TEXT.repair` also names a "Werkplaats-chef Henk" (`economy.js` L71).
4. **Buying is not a real choice: Bio always wins and market timing barely matters.**
   - **Why it matters:** the PC trading loop is the original hook (`README.md` L23). If one answer is always right, the Kruidenbeurs is busywork.
   - **Evidence** (Kip Shoarma, `economy.js` L11-13, L31-34, L42, L413):
     - **Ingredient cost per kg of blend:** Lampas W 4.0, Standaard W 6.6, Bio W 11.9.
     - **Client price per kg** (value × (0.6 + 0.15 × stars)): W 26.3 for Lampas, W 36.8 for Standaard, W 47.3 for Bio.
     - **Result:** Bio costs W 5.3/kg more and earns W 10.5/kg more, and it also clears every client's minimum quality (`minQ`).
     - **Market timing:** daily drift is ±15% (L326) and news moves one spice by 25-45%. On a W 30+/kg margin that shifts blend cost by about W 1-2/kg.
     - **Exception:** saffraan in De Gouden Mix is the only place where a spice price really matters.
   - **Where the real pressure is:** Naknik capacity and grade unlocks, not price.
5. **Mixing capacity is the bottleneck, but the trade does not say so.**
   - **Why it matters:** this is the one lever the player controls, and they don't see it.
   - **Evidence:**
     - **Demand:** the 4 District-1 clients order 410 kg a day (`economy.js` L100-106 × K), plus 100 kg from Bram.
     - **Supply:** one Naknik mixes about 100 kg a day (L95), and the Groothandel takes 400 kg more (L96).
     - **The fix:** hiring Naknikim and buying Panden. That makes the binding decision "how many Naknikim", which is not the vendor trade-off the pitch describes.
6. **There are too many money sources and tabs, with no stated hierarchy.**
   - **Why it matters:** the player can't tell what the main job is, and balancing is impossible without a target income split.
   - **Evidence:**
     - **Money sources:** client orders, the Groothandel, mission cash and loot, the district bonus of W 50.000 (`main.js` L2222), the finale bonus of W 500.000 (L2152), Klusbord jobs, machine trade, Nabil's double-back loans (L3135), Tryshtahn car orders (`js/autobestel.js`), spoed deliveries (`js/spoed.js`) and drive bounties.
     - **PC screens:** Kruidenbeurs, Mengkamer, Dagrapport, Klusbord, Machinehandel, Panden, Ideeënboek, Vandaag, Plannenbord and more.
7. **The customer module from the pitch is thin.**
   - **Why it matters:** "negotiate, remind, collector, drop" (`README.md` L47) was the mid-game drama, and Phase 2 depends on it.
   - **Evidence:** personalities exist (loyal, haggler, late, picky; `economy.js` L97-104). The only choices are Kees's deal card and debt-collection raid jobs. Late payers just pay late.
8. **Pressure on the economy drops after Act 1.**
   - **Why it matters:** the threat that shapes the economy goes away right as the player gets rich.
   - **Evidence:** `checkAct1()` ends Lampas heat, retakes and raids (`main.js` L2215). The Noshgey and Abdavissies threats return only halfway through their acts (`economy.js` L61, L64, `a2nights`/`a3nights`).

## Design priorities (ranked)

### 1. Write down the core loop and keep its numbers in one place
**Problem:** issues 1, 2, 3 and 6. Nobody can tell whether a new feature fits, and the docs mislead.
- **A. A short loop spec** in `browser-game/README.md`, plus decision entries for what is already settled.
  - Pros: cheap, and fixes the drift now.
  - Cons: will drift again unless updated with every feature.
- **B. A generated balance table:** a dev script dumps `INGREDIENTS`, `BLENDS`, `CLIENTS`, `RANKS` and `schaal.js` into a markdown file.
  - Pros: never stale.
  - Cons: needs lead-developer time, and it covers numbers, not intent.
- **C. Make the Game Bible on Drive the only source** and cut the README down to run/controls.
  - Pros: one place.
  - Cons: agents can't read Drive, and the repo loses context.
- **Recommendation: A now, then B.** State the loop as "trade funds the war, raids open the market". Set a target income split, for example trade (clients + Groothandel) as 60-70% of earned Wilders by the end of Act 1, excluding one-off bonuses. Propose about 8 `decisions.md` entries: engine/platform, 3D first-person/third-person, bulk scale K = M = 10, progressive recipe unlocks, the raid/work/rest day model, the father's name, Henk, and the tone line.
- **Acceptance:**
  - every number in the README economy section matches the code
  - `decisions.md` has dated entries the human approved
  - every PC tab maps to a box in the loop diagram, or is marked "side"

### 2. Make buying and blending real decisions
**Problem:** issue 4. Bio dominates, and price news hardly matters.
- **A. Raise the spice share of the price:** lower blend `value`, or raise spice `base`, until ingredients are 40-60% of the client price.
  - Pros: one-line change, and news events start to matter.
  - Cons: income drops everywhere, so mission rewards, Panden and machines all need a re-check.
- **B. Let clients pay for quality differently:** cheap joints pay little extra for stars and may cap the price, while picky and Noshgey clients pay a big Bio premium. Grade becomes a per-client choice.
  - Pros: adds texture and gives client personalities a mechanical role.
  - Cons: more to explain in the Dagrapport.
- **C. Add limits:** Bio only in limited daily lots, as the dock spices already are, and possibly spoilage per grade.
  - Pros: creates scarcity and fits the existing supply field.
  - Cons: Bio stays dominant, it is just rationed.
- **Recommendation: B, plus a light version of A** (spice cost at about 35-45% of the Standaard client price). B is the change that makes the pitch's "price vs quality vs quantity" true, and A makes the news ticker worth reading. Hand a balance table to the lead developer.
- **Acceptance:**
  - in a simulated 10-day run in District 1, no single grade is best for every client
  - a 40% news spike changes the cheapest-good-enough buy for at least one blend
  - daily trade profit at the end of District 1 stays within ±20% of today's, so the rest of the game's balance holds

### 3. Cut what the first hour throws at the player
**Problem:** issue 6 and part of issue 5. The early game opens many systems before the player understands the core one.
- **A. Stricter tab unlocks:** a PC tab appears only at its milestone, and the `MILESTONES`/`featOpen` system already supports this.
  - Pros: reuses existing code.
  - Cons: veterans and New Game+ may find it slow (New Game+ can skip it).
- **B. A guided "Vandaag" checklist** for days 1-5 that points at the next loop step: buy, mix, deliver, raid.
  - Pros: teaches the loop explicitly.
  - Cons: risks a tutorial feel, and the UX designer must own it.
- **C. Merge tabs:** Mengkamer + Dagrapport into one "Productie" screen, and Klusbord + Plannenbord into one job board.
  - Pros: permanently simpler.
  - Cons: big UI work, and it may clash with the 90s many-windows charm.
- **Recommendation: A + B.** Defer C until the ui-ux-designer's HUD review is done (`tasks/ux-hud-mobile-review.md`). Also surface Naknik capacity against demand in the Dagrapport ("you mix 100 kg, clients want 410").
- **Acceptance:**
  - at the end of District 1 the player has seen at most 5 PC tabs
  - a first-time playtester (qa-tester) can say in one sentence how Eddy makes money after 30 minutes
  - the Dagrapport shows capacity vs demand

## Open questions for the human
1. Is the father **Eddy Sr.** (docs) or **Freddy Sr.** (code)? Which way should we fix it?
2. Is the game **action-first** (raids are the spine and trade funds them) or **trade-first** (as the root README pitch says)? Priority 1 depends on this.
3. Is the Game Bible on Drive more up to date than the code? Should agents get a markdown export of it?
4. Are the K = M = 10 bulk scale and the W 500.000 finale bonus final, or still being tuned?
5. Where is the tone and violence line (executions, Club Monique)? Can we record it in `decisions.md`?
6. Do you want the full customer module (payment plans, debt collector, dropping accounts), or are personalities plus debt jobs enough?
