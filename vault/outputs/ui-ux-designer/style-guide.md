---
role: ui-ux-designer
status: draft v0.1 (documents the CURRENT look, 2026-12-06)
---
# Spice Master Eddy: UI style guide

This guide describes what the code does **today**. Sources: `browser-game/index.html` (`<style>`), `js/hudlayout.js`, `js/mobileui.js`, `js/gunshop.js`, `js/kaasdows.js`, `js/fontstyle.js`, `js/input.js`, `js/mission.js`. "Rules going forward" at the end is a proposal; the human approves it before it goes to `docs/decisions.md`.

## 1. Three visual families
The game uses three UI families. Each screen should stay in its own family.

| Family | Where | Character |
|---|---|---|
| **Spice / street** (warm) | HUD, toasts, title, loader, pause, gun shop, inventory, kluis, Vandaag card, mission HUD | dark roasted-brown smoked glass, amber/saffron gel buttons, cream text, Bungee-style display type |
| **Kaasdows XL** (cool) | the PC: desktop, windows, start menu, taskbar, message boxes, map, Mediaspeler | early-2000s desktop with a Frutiger Aero skin: sky-blue glass frames, white pages, aqua gloss buttons, green start orb |
| **Aero balloons** (cool, light) | dialogue box, Shooki's tips (`#shookitip`) and guide (`#guide`), speech balloons | light-blue frosted glass, navy text, burnt-orange emphasis |
| *(Neon Vice raid accents)* | mission banners, results (`#nvScreen`), score | pixel fonts (Press Start 2P, VT323), red / amber, hard 3-4 px offset shadows |

**Lettertype setting** (`js/fontstyle.js`, pause menu): **Aero is the default.** It re-declares the font names: Rubik → Selawik, Bungee → Nunito 900, and the pixel fonts → Selawik or Nunito with a size adjustment. With `html.aero` set, headlines get a glossy gradient fill and panels become smoked glass (`index.html:518-563`). **Klassiek** keeps Bungee, Rubik, VT323 and Press Start 2P with hard pixel shadows. Note: `browser-game/README.md` still names Bungee/Rubik as the fonts, which is only true in Klassiek.

## 2. Typography
| Role | Family (Klassiek → Aero) | Size desktop / phone | Where |
|---|---|---|---|
| Display / money / toast / shop name | Bungee → Nunito 900 | money 34 / 22 (17 compact) px; toast 20 / 15-16 px; shop name 30 / 20 px; pause header 34 / 24 px | `#money`, `#toast`, `.shopname`, `#smePause .ph`, title logo (clamp 26-80 px) |
| UI text | Rubik → Selawik | objective 15 / 12.5-13 px; dialogue 18 / 14 px; buttons 15-17 px | HUD, dialogue, shop, pause |
| Label caps | Rubik 700-900, `letter-spacing` 1-2 px, uppercase | area 15 / 11 px; tabs 10.5 px; shop tabs 13 / 11 px | `#area`, `.hx-tabs`, `.gsTabs` |
| PC system text | Segoe UI → Tahoma → Rubik | 13 px body, 14 px title bar, 12 px icons/taskbar | `#pc` |
| Raid pixel | Press Start 2P / VT323 | banners clamp(26-56 px), stats 24 / 14 px | `#nvScreen`, mission HUD |
| Accent serif | Georgia italic | 12-15 px | map water and bay names only |

Text on top of the 3D scene always has a shadow: Klassiek `2px 2px 0 #000, -1px -1px 0 #000`; Aero `--ag-soft: 0 1px 2px rgba(0,0,0,.9), 0 0 10px rgba(0,0,0,.45)`.

## 3. Colour palette
### Spice / street
| Token (proposed name) | Hex | Used for |
|---|---|---|
| `--saffron` | `#e8a33d` | primary accent: borders, buttons, shop name, pause header |
| `--gold` | `#f2b84b` | money, prices |
| `--gold-light` | `#f2c14e` | logo line 1, title highlights |
| `--butter` | `#ffd36b` | area label, toast headline, emphasis, prompt key |
| `--paprika` | `#b5442a` | logo shadow, loader bar end |
| `--chili` | `#c2412d` | deal tag, "arm" sell button, raid buttons |
| `--olive` | `#a9c46a` | shop subtitle, section headers, table headers, **controller focus ring** |
| `--cream` | `#f3e6c8` | body text on brown |
| `--sand` | `#e9d3a0` / `#cdb894` | secondary text |
| `--roast` | `#3b2418` / `#2a170c` | text on gel, deep shadows |
| `--panel` | `rgba(30,20,12,.94-.96)` | shop and pause panel (Klassiek) |
| `--ag-glass` | `rgba(118,78,46,.80)` → `rgba(40,24,13,.92)` (split gradient) | Aero smoked-glass panels |
| `--ag-gel` | `#fff1c8 → #ffd27a → #f2b84b │ #df8d1c → #eda43a → #ffc865` | Aero gel buttons (hard gloss line at 49-51%) |
| `--ag-edge` | `rgba(255,226,170,.6)` | Aero panel edges |
| title sky / loader bg | `#efe7d6` | loading screen and title background |
| spice rack dots | `#e8a33d #f2c14e #b5442a #7a4a26 #7f9a5a #f3e6c8` | logo rack, loader spinner |

### Kaasdows XL (Aero skin)
| Hex | Used for |
|---|---|
| `#3a6ea5` | desktop fallback colour behind the wallpaper |
| `rgba(190,232,255,.62)` → `rgba(90,170,215,.55)` | window and start-menu glass (`--glass`) |
| `#fbfdff` → `#eef6fb` | window page |
| `#0a2a48` / `#0d2c46` / `#11324e` | title-bar text, button text, table headers |
| `#5e9cc6` (border) + `#fff → #f0f8fd │ #d6ecf8` | `.b95` button rest |
| `#2c9ad8` + glow `rgba(70,190,255,.75)` | `.b95` hover |
| `#c4d4df` / `#9aaab5` | `.b95` disabled |
| `#e6735a → #c8341a` | close button |
| `#3fc43f` / `#1b8a2a` radial | start orb |
| `#ffe68a` | Wilders in the tray |
| `#316ac5` | classic selection blue (map list `.km-item.on`, menu hover under the old skin) |
| `#ff7a1a` | NEW badge |

### Aero balloons (dialogue, Shooki)
| Hex | Used for |
|---|---|
| `rgba(255,255,255,.95)` → `rgba(204,236,255,.9)` | balloon glass |
| `rgba(80,170,230,.55)` | 2 px outer ring |
| `#07304f` | body text |
| `#0a6ab0` | speaker name |
| `#b8501a` | emphasis `<b>` |
| `#4a7a9a` | "tap to continue" (too light; see the review) |

### Touch controls
| Colour | State |
|---|---|
| `rgba(255,45,149,.35)` + 2 px `rgba(255,255,255,.6)` rim | button at rest (neon pink, a Neon Vice heritage) |
| `rgba(63,240,255,.6)` | pressed (cyan flash, 140 ms) |
| `rgba(126,227,107,.6)` | toggled on (SPRINT) |
| `rgba(10,12,18,.7)` + `rgba(232,163,61,.8)` border | bottom pills (II, KAART, INV…) |
| `rgba(255,255,255,.08-.55)` | stick base and knob |

### Map status
open `#e8710a` · owned text `#17602b` (tag `#8fd18f`) · lost `#c5221f` · home `#1a73e8` · locked `#776b60` (tag `#c0c0c0`) · Lampas district `#9a3c26` · Noshgey `#4d6a26` · Abdavissies `#2f566d` · Paradijs `#8a3a1c` · Blokaas `#5a3a7a`.

## 4. Window chrome
**Kaasdows window** (`.win`, `index.html:50-73` with the Aero overrides at 170-187):
- Frame: 7 px glass padding, 1 px white 75% border, 10 px radius, `backdrop-filter: blur(16px) saturate(1.6)`, a top gloss sheen (`::before`, 46 px).
- Title bar: 32 px tall (42 px on phones). App icon 18 px, title 600 14 px navy with a white glow, then buttons on the right: minimise / maximise 28x20, close 44x20 red. On phones: 40x32, close 52x32, and maximise is hidden.
- Menu bar: File · View · Help (`.mbi`, aqua hover). The dropdown `#pcdrop` is a white card with 6 px radius.
- Body: white-to-ice gradient, 10 px padding, scrolls by itself (`overscroll-behavior: contain`).
- Maximised: no radius, fills the space above the taskbar. **On phones (≤ 760 px wide or ≤ 480 px high) it is always maximised**, with no dragging (`kaasdows.js:129`).
- Taskbar: 40 px (48 px + the bottom safe area on phones), dark glass, a 52 px green orb that sticks out 6 px above the bar, task buttons (30-38 px), and a tray with Wilders, the media note, the clock and a power button.
- Message box `#xpmsg`: 380 px wide (or the screen width minus 32 px) glass frame, white body, OK button on the right.

**Spice panels** (pause `.pbox`, shop `.gsBox`, title `.tbox`, inventory `#nvInv .box`):
- Klassiek: 3 px `#e8a33d` border, 12 px radius, `rgba(30,20,12,.95)`, outer glow `0 0 24px #e8a33d`.
- Aero: `--ag-glass` background, 1 px `--ag-edge` border, 18 px radius, blur(14px) and an inset highlight.
- Close: a 40x40 amber-outlined "×" (Klassiek), or a round red gel button (Aero). Touch: at least 44x34 px.

**Balloons** (dialogue, tips): 18 px radius, white-to-sky gradient glass, a 2 px sky ring and a top gloss. Shooki's tip has a "speech tail" corner with a 6 px bottom-left radius.

## 5. Buttons and their states
| Button | Rest | Hover | Pressed | Disabled | Focus (controller) |
|---|---|---|---|---|---|
| Spice gel (`#smePause button`, `.item button`, `.gsAct button`, results) | Klassiek: flat `#e8a33d`, white 900 text. Aero: `--ag-gel`, `#3b2418` text, `#a8600f` border, 12 px radius | `brightness(1.08) saturate(1.1)` | (none defined) | `#444`/`#999` (Klassiek); dark brown gel, `#a89a8a` text (Aero) | `.sme-focus` |
| Spice ghost (`.gsTabs`, `.gsXtra`, title `.mi`) | dark glass, cream text, faint amber border | title: becomes gel + `translateX(4px)` | n/a | n/a | title: its own `.sel` highlight; others `.sme-focus` |
| Selected (`.gsTabs .on`, `.gsR.sel`, `.hx-tabs .on`) | copper gel / amber gel / butter gradient | n/a | n/a | n/a | n/a |
| Kaasdows `.b95` | white → ice gloss, `#5e9cc6` border, 6 px radius, min 26 px (38-44 px on touch) | aqua glow | inset shadow, darker ice | grey ice | `.sme-focus` |
| Touch round `.tb` | 66 px (56 on short screens), `.big` 82 px (68) | n/a | cyan | hidden when it can't be used | n/a |
| Touch pill `.tp` | 40 px tall, 20 px radius | n/a | cyan | hidden (OPNIEUW when you can't restart) | n/a |

**Controller focus** (`index.html:357`): `.sme-focus { outline: 3px solid #a9c46a; outline-offset: 2px; box-shadow: 0 0 14px #a9c46a }`, added by `js/input.js setFocus()`. The title menu uses its own `.sel` instead.

## 6. Icons and glyphs
- **Kaasdows icons:** original inline SVGs, 48x48 viewBox (`kaasdows.js` `ICONS`, `S()` wrapper, `aria-hidden`). Desktop 44 px (50 px on phones), start menu 30-34 px, taskbar 18 px. Drop shadow `0 3px 3px rgba(0,30,60,.45)`. "NEW" is an orange pill badge that blinks (`newblink`).
- **Game glyphs:** text, not images. Unicode `×` `✕` `▸` `▾` `◀ ▲ ▶ ▼` `II` `♥`. Input prompts are bracketed: `[E]`, `[A]`, `[RT]` via `glyph()` (`input.js:23-28`). Touch uses Dutch words: ACTIE, SLAAN, WISSEL, RELOAD, KAART, INV, OPNIEUW, SPRINT, GRANAAT, PLAAT, NACHTZICHT, SHMOKIA, TIK.
- **Joint logos:** SVG at 56 px (`potjes.js logoSVG`).
- **Faces:** photo or painted portraits, 84x104 in dialogue (56x70 on phones), 70x100 in the shop (46x64).

## 7. HUD positions
From `js/hudlayout.js` ("four corners and one message lane"):

```
┌──────────────────────────────────────────────────────────────┐
│ AREA · clock/weather pill (dstrip)                 W money   │
│ [Nu | Vandaag 1/3 | Verhaal] objective card        income    │
│ day plan line                         (toast lane, top centre│
│                                        y≈156; raid y≈52)     │
│                                                              │
│                     [prompt bubble over the target]          │
│ Shooki tip / guide card                         minimap      │
│ (bottom left, 44 px up)                         weapon pill  │
│              controls bar (first 2 market days)              │
└──────────────────────────────────────────────────────────────┘
```
- **Desktop:** area 18/24 px from the top-left; money 18/26 px top-right (34 px Bungee); toast at y 156; `#help` bottom right, 12 px.
- **≤ 820 px wide or ≤ 500 px high:** everything moves to 8-12 px from the edges plus the safe areas; objective max 52 vw; money 22 px; the weapon pill is hidden on touch.
- **Landscape phone ("hux-compact", ≤ 500 px high):** area, dstrip and income hidden. The objective becomes a one-line pill (tap to open; it folds back after 7 s). Shooki becomes a one-line pill top centre ("tik om te lezen"). Toasts go to the bottom centre, 58-64 px above the pills. Minimap at 55% top right.
- **Portrait phone:** toasts sit about 250 px above the bottom (above the stick and ACTIE), the objective max 58 vw, income hidden.
- **Touch layer** (`#touchUI`, z 8): left stick base at 96 px from the left / 100 px from the bottom; ACTIE on the right; pills centred at the bottom. In missions the right half is the aim stick, and the action row wraps from the right edge at about 50% height (`input.js layoutMission`).
- **Dimming:** while dialogue or the PC is open (`body.hux-dim`), the corners fade to 30% opacity.
- **Current z-index values (no scale yet):** touchUI 8 · toast 20 · nvScreen 20 · title 30 · mbWarn 30 · portrait toast 35 · guide 36 · pause 40 · loader 100 · shookitip 9999. `#pc` and `#shop` have none.

## 8. Safe areas, viewport and phones
- `<meta viewport … maximum-scale=1, user-scalable=no, viewport-fit=cover>`. `touch-action: none` and `overscroll-behavior: none` on the page; no text selection; no tap highlight.
- `env(safe-area-inset-*)` is applied to the HUD corners, every touch button, the taskbar (bottom), maximised windows (top), the dialogue (bottom), the results screen and the Overzicht.
- `100dvh` is used for windows and cards so the mobile browser bars don't cut them off.
- Device detection is in `js/mobile.js` (`IS_PHONE` = touch and short side < 600; classes `dev-phone` / `dev-tablet` on `<html>`). Input mode is in `js/input.js` (`body.touch` / `body.pad`, switched by whichever device you used last).
- Breakpoints in use: `max-width: 480 / 560 / 600 / 760 / 820 px`, `max-height: 420 / 480 / 500 / 520 px`, and `orientation`. (There are a lot of them; see the rules below.)
- Wide tables become cards at ≤ 560 px (`table.rt`, labels taken from the header row) (`mobileui.js`).
- Full screen button in pause where the browser supports it (not on iPhone Safari).

## 9. Sound as feedback (UI)
- Kaasdows: open swish, close, min/max, menu pop, ding (message box), error, notify, click (`kaasdows.js ui()`).
- Controller navigation: 700 Hz square tick (`input.js beepNav`). Pause on and off: 330 and 520 Hz triangle.
- Shop: buy arpeggio (523/659/784 Hz), "no" buzz at 160 Hz.

---

## Rules going forward (proposal)
1. **One family per screen.** Street and story screens use Spice. Anything on the PC uses Kaasdows. Characters talking use balloons. Don't mix chrome inside a window (no amber gel buttons inside Kaasdows, no aqua inside the shop).
2. **Tokens, not hex.** Put the palette above into CSS custom properties on `:root` (`--saffron`, `--gold`, `--butter`, `--olive`, `--cream`, `--roast`, `--kd-glass`, `--kd-ink`…). Use them for new CSS, and migrate the old CSS when a file is touched anyway.
3. **A z-index scale**, used everywhere:
   world HUD 10 · touch controls 15 · prompts and toasts 20 · cards (Shooki, guide) 25 · windows and modals (PC, shop, inventory, kluis, map) 30 · window popups (dropdown, message box) 35 · pause 40 · transitions 50 · loader 100.
   Toasts and cards never draw over a modal: while `body.ui-modal` is set they queue or dock to the bottom strip.
4. **Minimum sizes.** Tap targets at least 44x44 px on touch (pills and secondary buttons at least 36 px tall). Text at least 11 px on phones and at least 12 px for anything you read more than once. Display numbers (money, score) at least 17 px.
5. **Every state has a look:** rest, hover (pointer only), pressed, disabled, selected and **focused**. Focus must be visible on both the light Kaasdows skin and the dark Spice panels. Proposed ring: `outline: 3px solid #ffd36b` + `box-shadow: 0 0 0 6px rgba(42,23,12,.85)`. Selected and focused must look different.
6. **No meaning by colour alone.** Pair every status colour with text, an icon, a shape or a pattern: map ownership, vision cone states, price trends (▲▼ plus colour), touch toggle states.
7. **Input-aware words.** Every hint goes through `glyph()` (keys), `touchWords()` (touch) and a new `padWords()` (controller). Never hard-code "Enter", "Esc" or "click" in UI text.
8. **Controller:** every overlay is reachable with the D-pad. A confirms, B steps back exactly one level, LB/RB switch tabs or sections. Screens with their own cursor (shop, title, lists) take arrow keys rather than spatial focus.
9. **Safe areas:** anything anchored to an edge adds the matching `env(safe-area-inset-*)`, and anything full height uses `dvh`.
10. **Landscape phone first.** Every new screen gets a 664x390 layout check before it ships, then 390x664, then the desktop at 1280x720. Use the shared breakpoints only: `(max-height:500px) and (orientation:landscape)` for a phone on its side, `(max-width:600px) and (orientation:portrait)` for an upright phone, and `(max-width:820px)` for small tablets.
11. **Respect `prefers-reduced-motion`.** Infinite blinks, pulses and bubbles stop or slow down.
12. **Naming:** in-world labels stay Dutch-Kaaslands (ACTIE, KAART, PAUZE). System UI inside Kaasdows stays in English, in the 2000s-OS voice. Kaasland, never the Netherlands; currency `W 1.234` in nl-NL format everywhere.
