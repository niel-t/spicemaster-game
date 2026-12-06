# Playtest: the first 30 minutes (2026-12-06)

Task: [[tasks/qa-first-30-min-playtest]] · Build: branch `docs/core-loop-spec` (PRs #23 economy, #24 first hour, #25 spec) · Desktop 1280 × 800, keyboard and mouse.

How it was run: a Claude agent in the qa-tester role played from the title screen as a first-time player. It saw only screenshots and used only keys and clicks through a small test driver; it had no access to the code, docs or this vault. Its report is below unchanged, followed by the lead's check of it.

## Lead's check of this run (read this first)
- **The test browser ran at 2 frames per second** (software rendering in the cloud container, measured afterwards). Holding a direction for 3 seconds moved Eddy 0.8 m. The game caps movement per frame, so **"walking is very slow" and most of the snagging and the door trouble are probably the test machine, not the game.** Re-check on a real device before acting on them.
- **The player acted about once every 13 seconds** (138 inputs, 105 screenshots in 30 minutes) because every step waited for a screenshot and thought. A person does far more in 30 minutes. This run got through Chapter 0 and the start of Shooki's tour; it never reached the spice trade itself, so it says nothing yet about the PR #24 changes (week-one checklist, capacity line, fewer tabs).
- **Confirmed in the screenshots:** the "Sell all (0/6)" counter stays at 0 while items sell; Shooki's bubble and leftover toasts cover buttons; the guide arrow sits on the top-left clock bar; two step counters at once ("TUTORIAL 2/7" and "SPICE TRADE 2/21"); the Day line is cut off.
- **Confirmed in the code:** Shooki says the 300 kg starter sack is "enough for thirty kilo", and his tour says "Your Naknik mixes ten kilo a night" (`js/tutorial.js` lines 64 and 79). Both missed the ×10 bulk rescale; they should say three hundred and a hundred.
- **Still valid despite the slow browser:** the design point. Chapter 0 asks the player to sell junk, buy the table, hire a Naknik, see Dad, ride to The Russian and see Shooki before the trade is explained, and no market day passes in that time, so the money counter never moves after hiring. The player's first suggestion (show a first blend sale soon after hiring) is worth the lead designer's look.
- **The Russian's portrait is a photograph of a person**, unlike every other (cartoon) portrait. If it is a real person, make sure they are fine with it being on the public GitHub Pages site. *(Fixed 2026-12-06: replaced with a drawn portrait in the same style as the others, PR #32, and the photo was removed from the repository history.)*

## The tester's report

## In one sentence: how does Eddy make money?
So far Eddy has made money only by selling his dad's old shoarma equipment on the Kaasplaats website on the PC (W 0 to W 24.845). The game says the real business is to hire a Naknik who mixes spice blends on a mixing table, sell the blend to a buyer called Shoarma Schmatzel, and get Wilders for it. In 30 minutes I never saw a blend sold or any money come in from mixing.

## What I did, minute by minute
- 0-1: Title, then New Game. I landed straight in the warehouse with the tutorial "Shooki, Chapter 0".
- 1-3: Walked to Dad (Freddy Sr.) and talked to him. He is retiring: the Lampas are undercutting him, he hands over the keys, and tells me to sell the junk. He mentions a lost recipe, "De Gouden Mix".
- 3-8: Walked up to 6 old machines and pressed E on each to list it for sale. Walking was very slow.
- 8-11: Logged in to the Kaasdows XL PC, opened Kaasplaats and sold all 6 items to the best bids. I got W 24.845, more than the total asking price.
- 11-13: Bought the "Basis" mixing table (W 6.000). Opened Naknik Uitzendbureau and hired Sjonnie Bieslook (W 4.500, "mixes about 100 kg a market day"). Logged off with Esc. Money left: W 14.345.
- 13-16: Walked outside to Dad for a goodbye. He said the Lampas won't give up Spekbuurt and I need "protection": go see The Russian.
- 16-21: Rode the bike ("omafiets") east to Pandjeshuis Spasibo.
- 21-23: The Russian gave me a stick, the "Maboota", and showed his gun shop (I bought nothing). "END OF CHAPTER 0: You're armed. Next: take Spekbuurt from the Lampas."
- 23-27: Took about 2 minutes to get out of the pawn shop (the door). Walked back west to cousin Shooki. He gave me a starter sack of spices and explained the trade. I chose "Show me" for his tour.
- 27-30: Walked back into the warehouse to open the "Kruidenbeurs" on the PC (tutorial 2/7). Time ran out before I reached the PC.

## What the game asked me to do next, and whether it was clear
- Each step was clear: a top-left objective, a Shooki bubble with a step counter, blue arrows in the world and "[E] ..." prompts. I always knew the next action.
- What was not clear was why. For the first 25 minutes I did not understand how the business earns money. I bought a table and hired a worker, and the money counter never moved after that. The trade was only explained in one line by Shooki at about minute 26 ("Your Naknik mixes it, Shoarma Schmatzel buys it, you get Wilders").
- The story jumps from spice business to guns. Dad and The Russian push "protection" and taking Spekbuurt from the Lampas. That comes before I had sold a single gram of spice, so I wasn't sure whether this is a business game or a fighting game.
- There are two counters at the same time after Chapter 0. The objective says "TUTORIAL 1/7" and the Shooki bubble says "SPICE TRADE 1/21". The Chapter 0 bubble had counted to 20.
- The "Day 1" line is cut off: "Free: a raid, or warehouse work and deliveries · a rest day is..." I could not read the rest.
- I never got stuck for 5 minutes. I lost a lot of time to walking, collisions and the pawn shop door, not to not knowing what to do.

## The PC
- Desktop icons I saw: Wegwijzer, Naknik Uitzendbureau, Buy mixing table, Kaasplaats, Map of Kaasland, My Wilders, Mediaspeler.
- I used three: Kaasplaats (sell junk), Buy mixing table (Van Kruidenburg Wholesale), and Naknik Uitzendbureau (hire).
- The Kruidenbeurs (spice market) is next in the tutorial, but I didn't reach it, and I don't remember seeing its icon on the desktop.
- About right for the first visit: 7 icons, the tutorial points at exactly the one you need, and each window has a "Wat kan ik hier?" line. Each program did one simple thing.

## Numbers I understood and didn't
- Understood:
  - Money in Wilders ("W", dot as thousands separator). The sums added up: 24.845 - 6.000 - 4.500 = 14.345.
  - Asking price vs best bid on Kaasplaats.
  - Naknik stats Mengen/Tempo/Werkethiek as pips, with a legend.
  - "mixes about 100 kg a market day".
- Didn't understand:
  - The HUD says "1 Naknik · mixing 100 kg a market day", but money stayed at W 14.345 for 17 minutes. I don't know when or how the blend turns into money.
  - Shooki's sack is "120 kg paprika, 90 kg knoflook, 90 kg komijn", yet he says it is "enough for thirty kilo Kip Shoarma". 300 kg of spices for 30 kg seemed odd.
  - The mixing table said its starter sacks were "paprika, curry, cumin". Shooki's sack is paprika, knoflook, komijn, so I don't know whether I have one set of spices or two.
  - "market day 1", then a clock appeared after Chapter 0 ("Maandag 08:01 · day 1"). I don't know how long a market day is.
  - "Reputation comes from clients paying, raids and Klusbord jobs": I never saw a Klusbord.
  - Many guns are "LOCKED · AFTER ACT 2/3" or "after Shooki calls".
  - The HUD money shows leading zeros: "W 0014345".

## Bugs and rough edges
1. **Walking is very slow and collision is sticky.** Holding Shift+direction for 12 s moved Eddy about one shop front. I got snagged on boxes and the new mixing table, apparently bumping into something larger than the visible object. Shots: `shots/053-todad3.png`, `shots/054-todad4.png`, `shots/087-out2.png`, `shots/103-back3.png`. Before these I was walking (Shift+S/A/W) toward the objective.
2. **Pawn shop exit.** The door I walked in through was closed behind me ("[E] Open the door"). When it opened, it swung to the side and blocked the doorway, which cost me about 2 minutes. Shots: `shots/088-out3.png`, `shots/089-out4.png`.
3. **The Sell button moves after each sale.** The Kaasplaats table reflows, and with one row left the Sell button jumped left, so my click at the same spot missed. Shot: `shots/042-sold.png`. Also, the tutorial chip "Sell all (0/6)" stayed at 0/6 while I sold: `shots/041-sell1.png`.
4. **Popups cover the button you need.** When "Buy mixing table" opened, a desktop tooltip plus the leftover "ALL SOLD!" toast covered the Buy button until I moved the mouse (`shots/045-buytable.png`). The Shooki bubble covered Wim's hire button (`shots/048-naknik.png`).
5. **Bike clips through things.** While riding, Eddy appeared see-through inside the "Altijd Open" shop front. Shot: `shots/074-bike7.png`.
6. **The Russian's portrait looks like a real photo of a person**, while every other portrait is a cartoon. It stands out. Shots: `shots/079-rus1.png`, `shots/084-rus6.png` (not committed). *(Fixed 2026-12-06: replaced with a drawn portrait in the same style as the others, PR #32, and the photo was removed from the repository history.)*
7. **Odd holster banner.** "Maboota out in public: press 1 to holster" appeared inside the shop the moment he handed me the stick (`shots/084-rus6.png`).
8. **Guide arrow on top of the HUD.** In the last few minutes the blue guide arrow sat on the top-left clock/location bar instead of in the world (`shots/101-back1.png` to `shots/105-final.png`).
9. **Two counters.** "TUTORIAL 1/7" vs "SPICE TRADE 1/21", plus the truncated Day 1 text (`shots/085-postshop.png`).
10. No page errors were reported by /status during the run.

## What was fun, what was boring
- Fun:
  - Selling Dad's junk and seeing bids above the asking price.
  - Picking a Naknik from cards with silly bios ("painted bollards. All of them.").
  - The Kaasdows desktop look.
  - The street art and the NPC bubbles ("Ik heb een ballon!").
  - Riding the omafiets.
- Boring:
  - Walking. A large share of the 30 minutes went to holding movement keys across the warehouse and street: Dad outside, the pawn shop at the east end, Shooki back west, then the PC again.
  - Lots of dialogue clicking.
  - After hiring the worker, nothing visible happened to my money.

## Score out of 10
**6/10** for how easy it was to follow. The step-by-step guidance is very clear. But after 30 minutes I still haven't seen the core money loop work, and slow movement and back-and-forth trips hide it.
**First thing I'd change:** show the first spice sale (Naknik mixes, blend sold, Wilders go up) right after hiring the Naknik, before the long walks to Dad, The Russian and Shooki. Also make walking faster.

## The tester's running notes

# Playtest notes (fresh run)
- 0.4: title screen, pageOpen true. shots/002-title.png
- 0.5-3: New Game -> straight into warehouse (no drive-in). Tutorial "Shooki, Chapter 0, x/20". Objective top-left, money top-right "W 0000000" (Wilders). Walking needs long holds (1.2 s barely moves). Talked to Dad (Freddy Sr.): Lampas faction sells cheap mixes, Frayers (customers) left; he retires, gives keys, "sell the junk"; De Gouden Mix recipe somewhere; Hamor/Nabil mention (didn't understand). shots 003-018.
- Objective now: "List the old shoarma junk for sale: walk up to each machine and press E (0/6)" on Kaasplaats second-hand market.
- 3-8: Listed 6 items by walking up + E: Pita oven Vulkaan W4700, display fridge W5400, griddle W2800, deep fryer W3200, Doner Grill Turbo 3000 W6500, 14 buckets garlic sauce W900 (total asking ~W23,500). Clear arrows + prompts. Movement very slow (3 s hold = ~100 px), got snagged on the fryer once. shots 019-036.
- 8: objective "Sell everything on Kaasplaats using the Kaasdows XL PC at the back (0/6 sold)".
- 9-11: PC "Kaasdows XL". Desktop icons: Wegwijzer, Naknik Uitzendbureau, Buy mixing table, Kaasplaats, Map of Kaasland, My Wilders, Mediaspeler. Kaasplaats shows asking + best bid (buyers Grillroom Zuid, Snackbar Bij Henk). Sold all 6 -> W 24.845 (more than asking total). shots 039-043.
  - Rough edge: after each sale the table reflows and the Sell button jumps left (x 1125 -> 1087) once one row remains; my click missed (042-sold.png). Tutorial chip "Sell all (0/6)" never counted up while I sold.
  - Number format: "W 24.845" uses dot as thousands separator.
- 11: Shooki: "Now we make money work: a mixing table and a Naknik to mix spice on it."
- 11-13: Bought mixing table "Basis" W6.000 (Van Kruidenburg Wholesale; includes 3 starter sacks paprika/curry/cumin). Opened Naknik Uitzendbureau: 3 candidates with Mengen/Tempo/Werkethiek pips + kg/day. Hired Sjonnie Bieslook (3/3/3, ~100 kg/market day, W4.500). "Agency wants a bigger name first: Hulpje gets 1 Naknik; Mengmeester more. Reputation from clients paying, raids and Klusbord jobs." shots 044-049.
  - Rough edge: on opening "Buy mixing table" a desktop tooltip + the old "ALL SOLD!" toast covered the Buy button until I moved the mouse away (045). Shooki bubble covered Wim's hire button (048).
- 13-16: Logged off with Esc. HUD now W 14.345 with subline "1 Naknik · mixing 100 kg a market day". A mixing table + big Mengmachine appeared in the warehouse; Sjonnie stands at the table. Objective: talk to Dad one last time (he'd moved outside to the street). Walking there took ~3 min: got stuck repeatedly on boxes/new table (invisible collision bigger than objects, 053-054). Dad: "Wilders in your pocket and a Naknik stirring the pot"; Lampas won't hand over Spekbuurt -> need protection -> see The Russian, pawn shop east end. Dad leaves for Costa del Kaas. shots 050-065.
- 16: objective "Visit The Russian: go inside Pandjeshuis Spasibo, east end of the street."
- 16-21: Found "Eddy's omafiets" bike by the van, E to ride (W pedal/Shift stand on pedals). Rode east past "Altijd Open" shop to Pandjeshuis Spasibo; bike goes through NPCs/ghosted through a shop front (074 shows Eddy semi-transparent inside the Altijd Open awning). Inside pawn shop: guns on the wall, The Russian behind counter. shots 066-078.
- 21-23: The Russian dialogue: gives "Maboota" (a stick: "never runs out of bullets"), warns police dislike sticks in public. Opened his gun shop (Handguns, SMG & Rifles, ... "Sell to the Russian"): Makarov W1.750 ... M16 W7.750, many locked "after Act 2/3". Tutorial reached 20/20: "Guns only work on missions; in the street you have the stick." shots 079-084.
  - Odd: The Russian's portrait is a photo-like realistic face; every other portrait is a cartoon (079, 084). Fixed since (PR #32).
  - Odd: banner "Maboota out in public: press 1 to holster" shown right as it's given, inside the shop.
- 23: END OF CHAPTER 0 'You're armed. Next: take Spekbuurt from the Lampas.' New clock HUD 'Maandag 08:01 day 1 Zonnig 12 Herfst'. Objective 'TUTORIAL 1/7 Cousin Shooki waiting outside the warehouse' while Shooki bubble says 'SPICE TRADE 1/21' (two different counters). Day 1 line: 'Free: a raid, or warehouse work and deliveries · a rest day is...' (truncated). shot 085
- 23-25: leaving pawn shop took ~2 min: door had closed behind me ('[E] Open the door'), then door swung open to one side and blocked me. shots 086-090
- 25-27: Walked back west (very slow: 12 s sprint ~ 1 shopfront). Shooki by the Privé lot. Dialogue: "Your Naknik mixes it, Shoarma Schmatzel buys it, you get Wilders. That's the whole trade." Starter sack toast: "120 kg paprika, 90 kg knoflook, 90 kg komijn" while he says "enough for thirty kilo Kip Shoarma" (300 kg of spice for 30 kg?). Mixing table earlier said its starter sacks were paprika, curry, cumin. Choice: 1 Show me / 2 I know the trade -> chose Show me. shots 095-099.
- 27-30: Shooki: "Go to the PC at the back. Open the Kruidenbeurs." Objective TUTORIAL 2/7. Walked back (Shooki follows me), got stuck on warehouse front wall beside the roller door (103), got in through the Laadzone at 29.7. A blue guide arrow sits on top of the HUD clock/location bar top-left instead of pointing in the world (101-105). Stopped at 30.1 min, inside warehouse, not yet at the PC. Money stayed W 14.345 from min 13 to 30 although HUD says "1 Naknik · mixing 100 kg a market day"; I never saw a blend sale. shots 100-105.

## Screenshots kept
`screenshots/first-30-min/`: kaasplaats-sell-all-counter, popups-cover-buy-button, two-step-counters, guide-arrow-on-hud, russian-portrait-before-fix (the photo has since been painted over with the drawing). The other 100, including every `shots/NNN-*.png` named above, were not committed.
