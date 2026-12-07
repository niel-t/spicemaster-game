# Open items from the first five reviews (2026-12-06)

Collected when the five review tasks were closed, for the planner to turn into tasks. Each line says where it comes from.

## Bugs
- ~~Pawn shop door blocks the way out (playtest bug 2).~~ Fixed 2026-12-07: with Eddy inside, the pawnshop and joint doors open by themselves.
- ~~Kaasplaats: the Sell button jumps after each sale, because rows are removed and the table reflows (playtest bug 3b).~~ Fixed 2026-12-07: fixed columns, next Sell always on top, sold rows greyed below; the help bar and the icon column no longer change size mid-visit.
- ~~Eddy snags on boxes and the mixing table (playtest bug 1, the part not explained by the slow test browser).~~ Fixed 2026-12-07: Dad's junk and the mixing table collide at the size you see.
- ~~Tutorial card can't be used with a controller: the guide only listens for Enter, pad A sends E (UX TUT-1, high).~~ Fixed 2026-12-07: pad Y = Next (and OK on a tip), Back = Skip tutorial, D-pad + A on the confirmation.

## Controller and readability (UX review, medium/low)
- Gun shop pad navigation bypasses its own model (GS-2); the PC's spatial nav drifts and B logs off (PC-2); missing pad actions in the controls table (PA-2); glyph names (PA-3); no `padWords()` (HUD-5); the results screen isn't reachable by pad (RES-1).
- Focus ring contrast (PC-1), 10 px stat text in the gun shop (GS-4), small touch labels, dialogue `.next` colour (DL-1), the dossier and dialogue covering 75% (MI-1).
- Accessibility: prefers-reduced-motion, `role=status` on the toast and prompt.

## Design (core loop review)
- Customer module: late payers only pay late; no reminder, payment plan, collector or drop choice (issue 7).
- Pressure on the economy drops after Act 1 (issue 8).
- Measure the trade share of income (target 60–70% in Act 1), and the first hour still opens about 12 tabs against a target of 5 (priority 3).
- Undecided: the tone line, and "Werkplaats-chef Henk" next to Henk Cijfer.
- No in-game way to tell how long a market day is (playtest).

## Code structure (architecture audit, plan steps 4–11)
- `js/util.js` for the duplicated helpers (rng32 in 8 files, local clamps, nl-NL formatting).
- `js/debug.js` and a tidy `__sme` (duplicate getters: leven, bills, fiets, freddy, wayToJoint).
- Split `main.js` (4.923 lines): street, car-vs-car, Kaasdows PC, world.
- Lazy-load levels, dispose textures in mission teardown.
- Unused imports `kitMat`, `HENK_DOOR`; the README module table lists only a fraction of the 131 modules; CI doesn't copy `manifest.webmanifest`.

## Testing
- The smoke test's uncovered parts: the street leg, a real park in the ring, a full clear by hand, gamepad, audio, real iOS/Android.
- Repeat the 30-minute playtest on the Pixel 10 Pro or OnePlus Pad 3.
