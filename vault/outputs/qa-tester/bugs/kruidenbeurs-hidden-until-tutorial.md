# Kruidenbeurs icon doesn't appear when the mixing table is bought (the docs and smoke test say it should)

> **Resolved (2026-12-06): docs fixed, the game is right.** The Kruidenbeurs, Mengkamer and Dagrapport open in Shooki's tour (js/tutorial.js `TOUR_TABS`), on purpose. The README's PC-tab table and Spice economy line now say so, and smoke test step 3 already waits for the tour.

- **Severity:** minor (docs and test plan vs game; very likely the game works as intended)
- **Device + browser + input:** desktop 1280x720, headless Chromium 158.0.8127.88 (Playwright 1.63.0), keyboard + mouse
- **Branch or commit:** `feature/agent-vault` @ b39d0da (game code the same as `840efd0`) *(commit ids from before the 2026-12-06 history rewrite: they no longer exist)*

## Steps to reproduce
1. New game. Talk to Freddy Sr. (E), list the 6 junk items (E at each), log in to the PC (E), sell all 6 on Kaasplaats.
2. On the PC, open "Buy mixing table" and buy it (W 6.000). Hire a Naknik in the Naknik Uitzendbureau.
3. Look at the Kaasdows desktop icons.

## Expected
`browser-game/README.md` (Spice economy): *"Kruidenbeurs (PC icon `%`, appears once the mixing table is bought)"*.
Smoke test step 3 ("Kruidenbeurs tab opens, prices show") comes right after the Chapter 0 steps that end with hiring Naknik.

## Actual
The desktop shows: Wegwijzer, Naknik Uitzendbureau, Buy mixing table, Kaasplaats, Map of Kaasland, My Wilders, Rekeningen, Buurten, Krant voor het Kaasvolk, Buurtkaart, Mediaspeler. **No Kruidenbeurs.**
The tutorial (`js/tutorial.js`) hides it on purpose: `beurs` is in `TOUR_TABS` and only shows from tutorial step 2,
after Chapter 0 is finished (Freddy's farewell, The Russian, buy a weapon) **and** you have talked to cousin Shooki.
After moving the tour one step on with `__sme.tutorial.next()`, the icon appears and the Kruidenbeurs opens fine: Oma Zahra's offer, market day 1, and three spice price rows (Paprika W 6/kg, Komijn W 10/kg, and a third at W 5/kg whose name was hidden behind the tutorial card in the screenshot), each with a Buy button.

## Proposed fix
This is a docs / test plan mismatch, not broken code. The lead designer should confirm which one is right, then:
- the README line should say "appears when Shooki's tour reaches it (after Chapter 0), or at once on old saves / with the tour skipped", and
- smoke test step 3 should say "after Chapter 0 and the first Shooki talk" (or "skip the tutorial first").

## Screenshot / console output
- [desktop-02-pc-kaasplaats.png](../screenshots/desktop-02-pc-kaasplaats.png): Kaasplaats during Chapter 0
- [desktop-03-kruidenbeurs.png](../screenshots/desktop-03-kruidenbeurs.png): the Kruidenbeurs after `__sme.tutorial.next()`
- Console: no errors or warnings.
