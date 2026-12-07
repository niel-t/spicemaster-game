---
status: done
owner: lead-designer
priority: medium
---
# Review the core loop and economy

## Goal
Read the README, docs/ and the economy section of browser-game/README.md. Map the current core loop, list where it is unclear or unbalanced, and propose the next 3 design priorities.

## Done when
- [x] outputs/lead-designer/design-core-loop-review.md has a loop diagram, issues and 3 ranked priorities

## Context
[[context/about]] · [[agents/lead-designer]]

## Log
- 2026-12-06 lead-designer: mapped loop vs code, found 8 issues (doc drift, Bio dominates, too many early systems), proposed 3 priorities.

## Result
[[outputs/lead-designer/design-core-loop-review]]

## Review (2026-12-06, Claude for the human)
Accepted. Of the 8 issues: **4 fixed, 2 partly, 2 open** (in [[inbox/open-from-first-reviews]]).
- Fixed: buying is a real choice (#23: `SPICE_COST`, `QUALITY_PAY`, news 30–55%, econ-sim; #33 "Spread evenly"); capacity vs demand in the Dagrapport (#24); decisions written down and Eddy Sr. → Freddy Sr. (#20); the doc drift (#25, #33, #34, #37, and the level list, district bonus, market days and root file map in this review).
- Partly: the money hierarchy (loop spec and act arc in the README, but the 60–70% trade share isn't measured); the first hour (guided week one, stricter unlocks; still ~12 tabs by the end of District 1 against a target of 5).
- Open: the customer module (late payers just pay late), pressure after Act 1, the tone line, "Werkplaats-chef Henk" next to Henk Cijfer.
- Priorities: P1 partly (loop spec yes, generated balance table no), P2 done, P3 partly.
