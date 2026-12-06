# Phone portrait: Shooki's "First raid" tip covers WISSEL / RELOAD / ACTIE, and a RELOAD tap hits "no more tips"

> **Fixed (2026-12-06).** In a raid on an upright phone the tip is now a "tap to read" bubble at the top (js/mobileui.js), clear of WISSEL / RELOAD / ACTIE. Two follow-ups found while re-testing are fixed too: the bubble couldn't be tapped at all on touch (index.html lets touches through the tip; the bubble now takes them, on phones held either way), and once opened the card reached down over WISSEL with "no more tips" on it. The opened card now stays above the touch buttons. Checked on iPhone 13 emulation, portrait and landscape.

- **Severity:** minor. The tip can be closed, but while it is open RELOAD can't be used in portrait, and a player who taps RELOAD turns off every future tip by accident.
- **Device + browser + input:** Playwright `iPhone 13` emulation, **portrait** 390x664 CSS px (isMobile, hasTouch), headless Chromium 158.0.8127.88, touch input (taps through Playwright / CDP touch events). Landscape (664x390) is **not** affected: there the compact HUD (`html.hux`, `body.hux-compact`) folds the tip into a one-line "TIK OM TE LEZEN" pill at the top.
- **Branch or commit:** `feature/agent-vault` @ b39d0da (game code the same as `840efd0`) *(commit ids from before the 2026-12-06 history rewrite: they no longer exist)*

## Steps to reproduce
1. Open the game on a phone (or iPhone 13 emulation) in portrait. Start a new game with touch and get to Spekbuurt (in the test: `__sme.startLevel('spekbuurt')` with a Makarov in the loadout).
2. Skip the drive-in with a tap.
3. Shooki's tip card **"First raid"** opens ("Your right thumb aims, push it past the ring to shoot… WISSEL weapons, RELOAD, ACTIE grab and throw…").
4. While the card is open, tap **RELOAD** (or WISSEL / ACTIE).

## Expected
The touch action buttons stay usable while a tip is shown. The tip card should not sit on top of them, the same as in landscape.

## Actual
The card covers the whole width from about y=235 to y=445. RELOAD (228,396, 68x68), WISSEL (152,396) and ACTIE (304,392) are under it.
`body.touch #shookitip { pointer-events: none }` lets taps through the card itself, but not through its buttons:
the **"no more tips"** link sits right over RELOAD. Playwright reports:
`<button class="st-off">no more tips</button> from <div data-hux="1" id="shookitip"> subtree intercepts pointer events` (3 of 3 tries on #tbR).
So the reload doesn't happen, and a real tap there would turn off Shooki's tips for good.
The compact layout rules in `js/hudlayout.js` (lines 50-59) only apply under `html.hux`, which was set in landscape but not in portrait.

## Proposed fix (for the UI/UX designer / lead developer)
In portrait, place the tip card above the action-button cluster (or use the collapsed pill, as in landscape), and/or keep `.st-off` away from the button cluster.

## Screenshot / console output
- [phone-port-05-mission-fight.png](../screenshots/phone-port-05-mission-fight.png): the tip card over the WISSEL / RELOAD / ACTIE buttons. (The "MABOOTA ACQUIRED" toast in that shot comes from the test hook `startLevel`, which hands out the Maboota. It is not part of the bug.)
- Console: no errors or warnings.
