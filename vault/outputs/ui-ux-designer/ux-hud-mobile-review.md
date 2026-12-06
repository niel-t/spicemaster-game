---
role: ui-ux-designer
task: "[[tasks/ux-hud-mobile-review]]"
date: 2026-12-06
---
# UX review: HUD, Kaasdows PC, gun shop and pause menu on phone, tablet and controller

## Summary
The phone pass from late November did a lot of good work. Safe areas are handled throughout, the HUD folds to a compact one-line card when a phone is on its side, tables turn into cards on narrow screens, and the pause menu goes to two columns in landscape. The street HUD, the PC window and the pause menu are usable on an iPhone 13 in both orientations.

What still goes wrong:

1. **The gun shop cannot be used on a phone.** Below 820 px wide the item list is squashed to **0 px tall**, so you can't pick an item. The BUY button sits below the fold of a card that scrolls by itself. This happens in portrait and in landscape.
2. **Overlays stack in the wrong order.** The street toast (z 20) draws over the PC and the shop. Shooki's tip card (z 9999) draws over every window. In a raid on a landscape phone, the toast stretches into a huge empty panel across the middle of the play area. The cause is two CSS rules that conflict.
3. **Controller gaps.** You can't reach Shooki's tutorial card (Next / Skip) with a pad, and its hint says "Enter". The gun shop has its own arrow-key model, but the pad uses generic spatial navigation instead, so the highlighted row and the focused element are two different things. Some glyphs are wrong (`I` shows `START`, `Escape` is never mapped to `B`). The green focus ring is close to invisible on the light-blue Kaasdows skin and on the green Start orb.

The fixes for all three are small: most are CSS-only or a few lines in `js/input.js` (see Quick wins). The larger items are a z-index scale and a controller-first pass over the shop and the tutorial cards.

### How this was tested
- I ran the game locally on port 8766 in headless Chromium (SwiftShader WebGL, which rendered fine). Devices: Playwright `iPhone 13` portrait (390x664) and landscape (664x390), `iPad (gen 7)` landscape (1080x810), and a desktop at 1280x720, all at deviceScaleFactor 1. Scripts are in the session scratchpad.
- **Touch mode had to be forced.** Headless Chromium doesn't report `(pointer: coarse)`, and Playwright's key presses switch the game back to keyboard/mouse mode. So I called `__smeInput.setMode('touch')` before each phone screenshot. Text that was rendered while the mode was still "mouse" can show keyboard words; I flag this where it matters.
- **Controller:** I replaced `navigator.getGamepads` with a fake standard-mapping pad and pressed its buttons. Real controller behaviour (Start = pause, D-pad navigation, A = click, B = back) works through `pollPad()`.
- **Reviewed from code only:** kluis, map and inventory windows, mission results (`#nvScreen`), the phone (Shmokia) and Kruidenbeurs tables. The tutorial state kept dialogue and cards in the way, so I did not walk through them screen by screen.

Screenshots: `screenshots/` next to this file.

---

## Top 5 issues
| # | Issue | Severity | Devices |
|---|---|---|---|
| 1 | Gun shop item list is 0 px tall; BUY is hidden inside a scrolling card | **high** | all phones, small tablets (< 820 px wide) |
| 2 | Raid toast stretches into a giant empty panel across the screen | **high** | landscape phones, in missions |
| 3 | Shooki's tutorial card can't be used with a controller ("Enter" hint, buttons not focusable) | **high** | controller |
| 4 | Street toast and Shooki's tip draw over the PC window and the shop | medium | all |
| 5 | Controller focus ring (#a9c46a) fails contrast on Kaasdows; two highlights in the shop | medium | controller |

---

## Issues per screen

### 1. Gun shop (Pandjeshuis Spasibo)

**GS-1 · high · phone portrait + landscape, small tablets: item list collapses to 0 px; the BUY button is out of view**
- Evidence: `screenshots/iphone13-port-shop.png` and `screenshots/iphone13-land-shop.png`. You see only the header, the section tabs, the card for MAKAROV .22 and the footer. There are no rows and no BUY button. Measured on the iPhone 13 in portrait: `.gsBox` grid rows `164px 126px 0px 160px 180px`, so `#gsList` is 0 px tall even though it holds 34 rows. `BUY W 1.750` sits at y=588 inside a 160 px card that starts at y=307. Landscape gives `106px 60px 0px 110px 80px`.
- Cause: `js/gunshop.js:59` (the `@media (max-width:820px)` rule) and `js/mobileui.js:69` fix the box height (`96vh` / `calc(100dvh - 12px)`) with rows `auto auto 1fr auto auto`. The header, the wrapping tabs, the card (`max-height:36vh`) and the footer use up all the height, so the `1fr` row for the list gets nothing. The footer adds to it: `#shopsay` and `.gsLoad` sit side by side, so the quote wraps into a narrow column that is 170 px tall.
- Fix (CSS only, in the ≤ 820 px rules):
  - Give `.gsBox` `height:auto; max-height:calc(100dvh - 12px); overflow-y:auto` with rows `auto auto auto auto auto`. The whole shop then scrolls as one page.
  - Or keep the fixed height and use `grid-template-rows:auto auto minmax(180px,1fr) auto auto`.
  - Either way, make the card's `.gsAct` (BUY / SELL) `position:sticky; bottom:0` inside the card, or move it into the footer, so the buy button is always visible.
  - Put the footer into a column: `.gsFoot{flex-direction:column}`, and clamp `#shopsay` to one line.
  - On a landscape phone a two-column layout fits better: list on the left (55%), card on the right, tabs as a horizontally scrolling chip row.

**GS-2 · medium · controller: the shop's own navigation is bypassed**
- Evidence: `screenshots/desktop-pad-shop.png`. The gel highlight (the shop's `sel`) is on MAKAROV .22 while the controller focus ring is on "QUICK SLING". The trace went: D-pad ▼ on HANDGUNS moved the focus to SMG & RIFLES and then SHOTGUNS, but the list did not change because tabs need A. ▶ jumped to COLT PYTHON, the spatially nearest row rather than the top one. A second ▶ left the list for the attachment chips.
- Cause: `js/gunshop.js:5` documents its own model (↑ ↓ rows, ← → sections, Enter buy, Esc close). But `js/input.js:187-193` treats `#shop` like every other overlay and runs `nav()`, which does spatial focus over every `button` in the box.
- Fix: in `pollPad`, handle `#shop` the way `#title` is handled (`input.js:178-186`). Send `ArrowUp/Down/Left/Right` and `Enter`, and don't use spatial focus. The shop's single gel highlight then becomes the only cursor. Map LB/RB to the previous and next section, and show `[A] BUY` and `[B] BACK` glyphs in the footer when `body.pad` is set.

**GS-3 · low · all: the header takes too much height on phones**
- The portrait, name, subtitle and wallet take about 160 px on an upright phone (`iphone13-port-shop.png`). The wallet wraps onto its own row.
- Fix: at ≤ 820 px, hide `.gsHead img` and `.shopsub`, and put the wallet on the same row as the title.

**GS-4 · low · all: stat labels and comparison text are 10 px**
- `js/gunshop.js` `.gsBar` and `.gsCmp` use `font:700 10px`, and the tags use 10 px. That's below the 11 px floor that `mobileui.js` sets elsewhere.
- Fix: use 11-12 px on touch. The `|` marker for "your gun" could get a label or legend chip (it is explained in `.gsCmp`, but in tiny grey text).

### 2. Street HUD

**HUD-1 · high · landscape phones (≤ 500 px high), in missions: the toast becomes a full-height panel**
- Evidence: `screenshots/iphone13-land-mission-play.png`. "MABOOTA ACQUIRED" sits in a translucent brown box that runs from just under the top bar almost to the pills, covering the middle of the raid.
- Cause: `js/hudlayout.js:37` `html.hux body.inraid #toast{top:52px!important}` has higher specificity than the landscape rule at `js/hudlayout.js:54` (`top:auto!important; bottom:calc(64px + …)!important`). Both `top` and `bottom` apply, so the box stretches. The `::before` background (`hudlayout.js:34`) fills it.
- Fix: one line, inside the landscape media query: `html.hux body.inraid #toast{top:auto!important}`. Better still, give the raid rule its own media guard, `@media not all and (max-height:500px)`.

**HUD-2 · medium · all: the toast and Shooki float above modal windows**
- Evidence: `screenshots/desktop-shop.png` and `ipad-land-shop.png`. The "KIPKRUIDENKWARTIER" toast covers the selected shop row. The Shooki card covers the shop's section tabs and rows (`desktop-pad-shop.png`) and the PC desktop icons (`desktop-pad-pc.png`).
- Cause: `#toast` has `z-index:20` (`js/hudlayout.js:33`), while `#pc` and `#shop` have no z-index. `#shookitip` has `z-index:9999` (`js/tips.js:76`), which is also above the pause menu (`#smePause` z 40, `index.html:359`). `#guide` is z 36.
- Fix: define a z-index scale and use it everywhere (see the style guide, "Rules going forward"). In the meantime: hide the street toast while `body.ui-modal` is set (`mobileui.js` already sets that class), or queue toasts until the modal closes. Drop `#shookitip` to just under `#smePause`. On desktop, apply the existing `body.touch.ui-modal #shookitip` bottom-strip rule (`mobileui.js:36-42`) for every input mode, not only touch.

**HUD-3 · medium · phone portrait: the toast and Shooki's card fill the middle third**
- Evidence: `screenshots/iphone13-port-hud.png`. The area toast and Shooki's card (with the skip confirmation) stack between the top card and the stick, so the player and the minimap are covered.
- Fix: in portrait, keep only one "teaching" surface at a time. Hold the area toast while a guide card is visible, or fold the guide card into a one-line pill like the landscape compact mode (`hudlayout.js:182-188`, which today applies only to landscape).

**HUD-4 · low · all: money shows as `W 0000000`**
- `index.html:585` and the HUD keep the zero-padded odometer look. Everywhere else money is `W 5.000` (nl-NL). On a phone the seven digits take space without adding meaning.
- Fix: keep the odometer as a desktop flourish, or switch to `W 5.000` for every money string so there's one format.

**HUD-5 · low · all: the controls bar and touch hints are keyboard-centric in places**
- `#help` (`index.html:591`) is plain keyboard text. The pad variant (`controlsLine()`, `input.js:29-33`) appears in missions, and in `desktop-pad-shop.png` it read "D-pad ▼ inventory · Start pause". In the street the static text is used, and Shooki's tip text gets touch words only (`mobile.js:72 touchWords`, `tips.js:96`), with no controller words. A controller player reads "Click **Next**", "Mouse aims, click or F attacks".
- Fix: add `padWords()` next to `touchWords()` (E→[A], F→[RT], Esc→[B], Enter→[A], WASD→left stick, mouse→right stick) and run tips and guide text through it when `body.pad` is set.

### 3. Shooki's tutorial card / guide (affects every screen)

**TUT-1 · high · controller: you can't advance or skip the tutorial with a pad**
- Evidence: `desktop-pad-pc.png` and `desktop-pad-shop.png` show "Next ▸ Enter". The guide only listens for `Enter` (`js/guide.js:61-63`). In the world, the pad sends `KeyE` for A (`input.js:202`), never `Enter`. `#guide` and `#shookitip` aren't in `overlay()` (`input.js:58`), so their buttons never get focus. The only way forward is to do the task ("or just do what I say"); "Skip tutorial" is out of reach.
- Fix: map pad **Y** (or Back) to "Next" while a guide card with a Next button is visible, and show `[Y] Next` in pad mode. Or let A advance the card when there's no interaction prompt. Also add `#guide` to the focusable roots when it has a confirmation (Yes, skip / Keep going).

### 4. Kaasdows PC

**PC-1 · medium · controller: the focus ring is close to invisible on the Aero skin**
- Evidence: `screenshots/desktop-pad-pc.png`. After ◀ the focus is on the Start orb (`pcstart`), but you can't tell. `.sme-focus` (`index.html:357`) is a 3 px `#a9c46a` olive outline with a glow. That's about 1.9:1 against the window's white body (`#fbfdff`), below the 3:1 non-text minimum, and almost the same hue as the green Start orb. Desktop icons also show the Aero `:focus`/`.sel` glow, so selection and focus look alike.
- Fix: use a two-tone focus ring that works on light and dark: `outline:3px solid #ffd36b; box-shadow:0 0 0 6px rgba(42,23,12,.85)` (amber on a dark halo). Inside `#pc`, use a dotted 1 px black inner ring plus the amber outer ring, in the spirit of real 2000s focus rectangles.

**PC-2 · medium · controller: spatial nav visits everything, B closes the whole PC**
- Trace: on the desktop icons, ▶ went to Buurtkaart and then to the window's menubar "File". ◀ from the icons went to the taskbar Start. A single **B** logged off the PC (`pc B` → `pc-open` gone). `closePC` runs the Kaasdows `escape()` chain (`kaasdows.js:238-244`) only for menus and boxes.
- Fix: define zones for pad navigation in the PC (icons, window body, taskbar), with LB/RB to switch zones, so the cursor doesn't drift into File/View/Help. Make B step back one level: close a dropdown, then close the window back to the desktop, then log off (or ask "Log off?" the first time).

**PC-3 · low · phone portrait: the title is cut off, and there's no visible sign of other programs**
- Evidence: `screenshots/iphone13-port-pc.png`. The title reads "Kaasplaats.kl · Second-hand caterin…". The window is maximised (good), and the desktop icons can only be reached by closing or minimising the window or through the start orb.
- Fix: on phones, shorten the title to the program name. Consider a row of tabs or a "programs" button in the taskbar so switching programs doesn't take two taps through the start menu.

**PC-4 · low · desktop: Shooki's card covers the icon column**
- `desktop-pad-pc.png`: the card covers "Map of Kaasland" and the icons below it. The touch-only rule `body.touch.ui-modal.pc-open #shookitip` (`mobileui.js:37`) solves this for touch. Use it for every input mode.

### 5. Pause menu

**PA-1 · works well.** Default focus is VERDER, D-pad ▼ moves to INVENTARIS, B closes. Landscape phones get two columns with 40 px buttons (`screenshots/iphone13-land-pause.png`).

**PA-2 · medium · controller: the controls table is wrong**
- `controlsTable()` (`input.js:114-118`) lists Inventory = "—" for the controller, but the pad opens it with **D-pad ▼** (`input.js:212`, and the README says so too). Grenade, plate and phone are also "—" for the controller and aren't mapped at all in `pollPad()`. A pad player can't throw grenades, slot plates, toggle night vision or answer the Shmokia (phone.js uses A only while it rings).
- Fix: fill in the table, and map the missing actions. Suggestion: hold LT = grenade (release to throw), D-pad ▼ long-press = inventory with a short press = plate, R3 = night vision, View/Back long-press = restart.

**PA-3 · low · glyphs**
- `GLYPH.pad.I` is `'START'` (`input.js:24`), but Start is pause and inventory is D-pad ▼, so any `[START] inventory` prompt points at the wrong button. `glyph('Escape')` is called in `mission.js:2922` and `mission.js:2953`, but the table key is `Esc`, so a pad player reads "Escape · OVERSLAAN" instead of "B · OVERSLAAN". `N: 'Y'` labels music as Y, which in the world is weapon switch.
- Fix: `I: '▼'`, add `Escape: 'B'` (or normalise the key names), and remove `N` from the pad glyphs, since music lives in the pause menu for pads.

**PA-4 · low · touch: the pause menu has no close (✕) button**
- Touch players close it with VERDER only. That's fine, but every other modal has a ✕ in the corner. Optional: add a ✕ for consistency.

### 6. Dialogue, mission intro and results (secondary)

**DL-1 · works well** on an upright phone (`iphone13-port-dialogue.png`): bottom sheet, 56x70 portrait, "tap to continue".
- **low:** `#dialogue .next` is `#4a7a9a` at 12-13 px on the light Aero gradient, about 3.9:1, under 4.5:1. Use `#2f5f80`.

**MI-1 · low · phone portrait: the dossier card covers the scene during the intro** (`iphone13-port-mission.png`). That's intended, but the card and the dialogue together cover about 75% of the screen. Collapse the dossier to its header while a line of dialogue is showing.

**RES-1 · low · controller (code review):** `#nvScreen` isn't in `overlay()` (`input.js:58`), and its buttons are `div.btn`, not `<button>` (`mission.js:1102`, `mission.js:2252`). Only the primary action (mapped to E, so A) works on a pad. If the results screen ever offers a second choice (retry or home), a pad can't reach it. Fix: add `nvScreen` to the overlay list and make `.btn` a real `<button>`.

### 7. Touch controls (missions)
- **Works well:** the mission button row wraps from the right edge above the aim stick (`input.js:350-365`), and the HUD stacks down the left (`input.js:327-346`).
- **low:** labels are small. `#tbN` and `#tbG` use 9 px with an 8 px `<small>` (`index.html:384`, `index.html:398`), the pills at ≤ 480 px are 9 px (`index.html:441`, later raised to 10.5 px in `mobileui.js:25`), and tab chips are 9.5 px in landscape (`hudlayout.js:52`). Keep 11 px as the floor, and use icons plus a short word ("NV", "GRAN") on the round buttons.
- **low:** the buttons are pink (`rgba(255,45,149,.35)`) with white 11 px text over the 3D scene, so contrast depends on what's behind. Add a darker inner fill, `rgba(40,10,25,.45)`, under the pink rim.

---

## Quick wins (each under an hour, mostly CSS)
1. **Shop on phones:** box `height:auto` + `overflow-y:auto` (or `minmax(180px,1fr)` for the list row), sticky BUY bar, footer in a column (GS-1).
2. **Raid toast:** add `html.hux body.inraid #toast{top:auto!important}` inside the `(max-height:500px) and (orientation:landscape)` block (HUD-1).
3. **Hide the street toast and dock Shooki to the bottom strip while `body.ui-modal`** is set, for every input mode, not only touch (HUD-2, PC-4).
4. **New focus ring:** amber `#ffd36b` outline with a dark halo (PC-1).
5. **Glyph fixes:** `I:'▼'`, `Escape:'B'`, drop `N`; fill in Inventory = "D-pad ▼" in `controlsTable()` (PA-2, PA-3).
6. **Guide card on pad:** let Y advance "Next", label it `[Y]` (TUT-1).
7. **Contrast and size:** `#dialogue .next` → `#2f5f80`; shop stat labels to 11 px; 11 px floor for touch buttons (DL-1, GS-4).

## Larger changes (need a spec)
1. **One z-index scale** for HUD, toasts, cards, windows, pause and loader (see the style guide). Today the values are scattered: 8, 20, 30, 35, 36, 40, 100, 9999.
2. **Controller-first navigation model:** per-screen handlers instead of global spatial nav for the gun shop (rows and sections), the PC (zones), the map (pins list) and the kluis (grid). LB/RB for tabs everywhere. B always steps back one level.
3. **Full controller mapping** for grenades, plates, night vision and the phone, plus `padWords()` for tips (PA-2, HUD-5).
4. **Landscape phone gun shop:** a two-column layout (list | card) built for 664x390.
5. **Portrait "one teacher at a time":** queue toasts behind guide cards; pill-fold the guide in portrait too (HUD-3).

---

## Accessibility notes
- **Text size:** the phone floor is mostly 11 px (`mobileui.js:29-33`), but there are several exceptions at 8-10.5 px: touch button labels, shop stat bars, objective tabs, `.ob-more` (10.5 px), `#vandaag.fold .vd-t` (10 px). Proposed floor: 11 px on phones, 12 px for body text. Dialogue text is 14 px on phones, which is fine.
- **Contrast:**
  - The HUD uses white or amber text with a dark shadow over the 3D scene, which mostly works. The Aero HUD glass pills (`--ag-glass`) help.
  - Weak spots: the focus ring on light backgrounds (about 1.9:1), `#dialogue .next` (about 3.9:1), and locked shop rows at `opacity:.45` (gold on brown, roughly 3:1). Locked rows also say "LOCKED · AFTER ACT 2" in text, which is good.
  - The light-blue Kaasdows skin keeps dark text (`#0d2c46` on white), which is fine.
- **Colour-only signals:**
  - **Vision cones:** yellow means looking and orange means searching (README, sight lines). That's hue only and hard to tell apart with deuteranopia. Add a pattern (a dashed edge or pulsing while searching) or a "?" icon over the guard.
  - **Red laser = aiming:** it has a distinct shape (a line), so it's OK. Make sure it isn't the only cue: add a sound or an edge-of-screen indicator.
  - **Map tags** (`.km-tag-*`, `index.html:258`) pair colour with text, which is good. Map labels on the SVG use colour fills for open, own and lost, with the same text style. Add a small icon (flag for owned, crossed swords for open, broken flag for lost).
  - **Shop:** the `-20%` and EXCLUSIVE tags are coloured and labelled, which is good. Stat bars use a red → amber → yellow gradient as decoration only; the bar length carries the meaning, which is good.
  - **Hearts in the raid HUD** are red symbols, so their count works without colour.
  - **Touch button states:** pressed (cyan) and active (green, e.g. SPRINT on) differ by colour only. Add a border or an inner glow for "on".
- **Motion:** `newblink`, `mbPulse`, `kmHalo` and the bubble boot animation run forever. Honour `prefers-reduced-motion` (none found in the CSS).
- **Screen readers:** this is a game canvas, so that's not expected, but `#prompt` and `#toast` could get `role="status"` the way the loader and transit do (`index.html:581`, `transit.js:73`).
