---
status: done
owner: ui-ux-designer
priority: medium
---
# Review the HUD and menus on phone and controller

## Goal
Review the HUD, PC window, shop and pause menu on a phone viewport and with controller navigation. Start the style guide.

## Done when
- [x] outputs/ui-ux-designer/ux-hud-mobile-review.md lists issues with severity, and style-guide.md exists

## Context
[[context/about]] · [[agents/ui-ux-designer]]

## Log
- 2026-12-06 ui-ux-designer: reviewed HUD, Kaasdows PC, gun shop and pause in headless Chromium (iPhone 13 portrait + landscape, iPad landscape, desktop 1280x720, emulated gamepad) and from code. 3 high issues: the shop list collapses to 0 px on phones; the raid toast stretches across the screen on landscape phones; the tutorial card can't be used with a controller. Wrote the style guide v0.1.

## Result
- [[outputs/ui-ux-designer/ux-hud-mobile-review]]
- [[outputs/ui-ux-designer/style-guide]]
- Screenshots: `outputs/ui-ux-designer/screenshots/`

## Review (2026-12-06, Claude for the human)
Accepted. **2 of the 3 high issues fixed:** the gun shop list on phones (#18, #33 tab scroll) and the raid toast on landscape phones (#19). Also fixed: toast and Shooki over windows and pause (#19), Shooki over the desktop icons (#19), W 0000000 (#31). Still open: **TUT-1, the tutorial card with a controller (high)**, and everything controller-related in the medium/low list (input.js hasn't changed since the review), the focus ring and small text contrast, the results screen on a pad, reduced motion. The style guide v0.1 exists. Open items in [[inbox/open-from-first-reviews]].
