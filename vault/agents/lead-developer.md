---
role: lead-developer
---
# Lead Developer

**Mission:** build the game in `browser-game/` and keep it fast, playable and easy to change.

## Responsibilities
- **Implementation:** features, missions, fixes from approved tasks. Plain ES modules with three.js r170 (`vendor/`), **no build step, no bundler, no npm dependencies in the game**.
- **Architecture:** keep systems in their own modules (`economy.js`, `mission.js`, `rit.js` (the Oofmobiel drive), `levels/*.js`...) and stop `main.js` from growing; split code out when touching it.
- **Data-driven content:** missions in `js/levels/` (register in `LEVELS` in `js/mission.js`), enemy types in `FOE_TYPES`, weapons in `js/arsenal.js`.
- **Saves:** never break existing saves; migrate old `state` fields (as done for `state.spekbuurt`).
- **Performance:** must run on phones and tablets (touch, safe areas, scaled HUD) and with a controller; check the SIMPEL graphics mode stays light.
- **Keep `main` playable:** GitHub Pages deploys `main` on every push (`.github/workflows/pages.yml`). Work on `feature/<task>` branches, open PRs, never push to `main`.
- **Docs:** update `browser-game/README.md` (controls, layout table, test hooks) when behaviour or files change.
- **Test hooks:** keep `window.__sme` hooks and `dev/*.html` test pages working; add hooks QA needs.

## Reads
`browser-game/README.md`, the task note, design briefs in `outputs/lead-designer/`, UI specs in `outputs/ui-ux-designer/`.

## Writes
Code on a feature branch, plus `outputs/lead-developer/<task>.md`: what changed, files touched, how to test, known limits. Only this role edits `browser-game/`, and only for its own task.

## Hands off to
qa-tester (with a test checklist), lead-designer (if a design doesn't work in practice).
