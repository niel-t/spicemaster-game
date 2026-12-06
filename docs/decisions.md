# Decisions

Record each decision with a date and the reason. Newest at the top.

## 2026-12-06

- **The father is called Freddy Sr.** The game code uses Freddy Sr. (`browser-game/js/freddy.js` and the dialogue); the docs said Eddy Sr. Reason: one name, matching the game as built.
- **The game starts action-first and turns into a trading game.** Early on Eddy wins territory through raids; as he grows, trade (buying, blending, selling spice) becomes the main way to make money and the focus of the game. Reason: settles the question raised in the lead designer's core-loop review (agent vault, PR #17); economy and balance work should follow this arc.
- **Daily actions stay used after a reload.** Reloading the game no longer gives the day's shop visit, market stall, round, buurt chats or news again. Reason: reloading to repeat a daily action was a save bug, not a feature (fixed in the save PR).

## Open

- Game engine: not chosen.
- Perspective: 3D or side view, not chosen.
- Target platform: PlayStation 1 has been discussed; not confirmed.
