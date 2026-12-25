# Decisions

Record each decision with a date and the reason. Newest at the top.

## 2026-12-06

- **Engine and platform: three.js in the browser.** Plain ES modules with three.js in `browser-game/vendor/`, no build step, deployed from `main` to GitHub Pages; it has to run on a phone (Pixel 10 Pro) and a tablet (OnePlus Pad 3). Reason: it is what the game is built on; replaces the open question "engine not chosen".
- **Perspective: 3D with an overhead follow camera.** The camera sits high behind Eddy, looking down at the street (`CAM_H` in `browser-game/js/main.js`). PlayStation 1 is not a target platform. Reason: it is how the game plays today; replaces the open questions on perspective and platform.
- **Bulk scale: K = M = 10.** Every kilo amount is ×10 (`K`) and every fixed money amount ×10 (`M`), in one place: `browser-game/js/schaal.js`. Old saves are scaled up once. Reason: spice is traded in bulk (vaten, pallets, 100 kg minimum orders), so the numbers should look like it.
- **Progressive unlocks.** Eddy starts with Kip Shoarma only. Recipes, spices, grades and PC tabs open with story milestones (`MILESTONES` in `js/economy.js`, `LATER`/`UNLOCK` in `js/main.js`), and something that isn't open yet is simply not shown. Reason: start slow and earn things; the first hour teaches one loop instead of every system.
- **Day model: a market day is a raid day or a work day.** A raid takes the whole day and ends it; warehouse work and deliveries share a work day; ending a day with nothing done (a rest day) is allowed once every 3 market days (`REST_EVERY`). Reason: it makes "raid or trade today" a real choice and is the clock the whole economy runs on.
- **The father is called Freddy Sr.** The game code uses Freddy Sr. (`browser-game/js/freddy.js` and the dialogue); the docs said Eddy Sr. Reason: one name, matching the game as built.
- **The game starts action-first and turns into a trading game.** Early on Eddy wins territory through raids; as he grows, trade (buying, blending, selling spice) becomes the main way to make money and the focus of the game. Reason: settles the question raised in the lead designer's core-loop review (agent vault, PR #17); economy and balance work should follow this arc.
- **Daily actions stay used after a reload.** Reloading the game no longer gives the day's shop visit, market stall, round, buurt chats or news again. Reason: reloading to repeat a daily action was a save bug, not a feature (fixed in the save PR).
- **The clock runs in the other districts, at half speed.** It stood still there since the districts opened, so it never got dark in De Peperpijp and no shop opened or closed. Half speed (`rate()` in `js/klok.js`): evening falls, but a visit does not cost the working day. Drives on the A10 and raids still stop it. (playtest 2026-12-25)
- **One voice at a time.** What happens overnight is told on one morning card; calls, encounters and cards nobody asked for wait for a quiet moment (`js/ochtend.js`). Something the player does himself never waits. (playtest 2026-12-25)
- **Voorman Ab picks the blends** from rank Kruidenhandelaar (`js/stations.js`, the choice itself is `bestMix` in `js/economy.js`): the late game asked for the same blend puzzle every morning. The player can overrule him for a night. (playtest 2026-12-25)
- **One incident, one punishment.** One smack in front of an agent cost the patrol car's arrest, a second fine from the agent on foot, the wijkagent the next morning and the buurt's goodwill three times. Now what is seen within a few seconds is one star and one report, and an arrest settles the day's reports (`streetSettled` in `js/main.js`, `settle` in `js/maboota.js`). Getting away still means Bakker at the door. (playtest 2026-12-25)
- **On touch Eddy puts the Maboota away himself, one second after the last swing**, before anybody phones: there is no holster key there. Keep swinging and they still call. (playtest 2026-12-25)

## Open

- Henk Cijfer's role and the game's tone line: proposed by the lead designer, wording still to come.
