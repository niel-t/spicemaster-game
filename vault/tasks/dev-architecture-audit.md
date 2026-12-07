---
status: done
owner: lead-developer
priority: medium
---
# Audit code structure and main.js size

## Goal
Map the modules in browser-game/js, find the biggest pain points (e.g. main.js size, duplicated code) and propose a safe, step-by-step refactor plan. No code changes yet.

## Done when
- [x] outputs/lead-developer/dev-architecture-audit.md lists findings and a step-by-step plan

## Context
[[context/about]] · [[agents/lead-developer]]

## Log
- 2026-12-06 lead-developer: audited browser-game/js (module map, import graph, save handling, hooks, perf); no code changes. Ready for review.

## Result
[[outputs/lead-developer/dev-architecture-audit]]

## Review (2026-12-06, Claude for the human)
Accepted. The save track is done: **F1 fixed** (#21), plan **steps 1–2 done** and **step 3 mostly** (`js/save.js`, `SAVE_VER` 2, `dev/saves.html`; #22). The rest of the plan hasn't started: no `js/util.js`, `js/debug.js`, `js/street.js` or `js/world/`, no lazy-loaded levels, no texture disposal. `main.js` grew from 4.699 to 4.923 lines. Docs: the drive section (#37) and the Pages branch (this review) are fixed. Open items in [[inbox/open-from-first-reviews]].
