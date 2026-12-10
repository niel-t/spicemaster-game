// Screen-edge arrows keep out of the HUD boxes (2026-12-10). Shared by the raid's foe arrows (js/mission.js, gameplay audit
// U1) and the street's route arrow (js/hub.js, playtest 2026-12-10 U6: it sat on the objective card, the speedometer and the
// van's touch pedals). An arrow that would land under a box is pulled back along its line from the screen centre to that box's edge.
export function hudRects(sels) { // visible boxes for a list of CSS selectors; hidden ones (display none, invisible) drop out
  const out = [];
  for (const s of sels) for (const el of document.querySelectorAll(s)) { const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue; const cs = getComputedStyle(el); if (cs.visibility !== 'hidden' && +cs.opacity > 0.1) out.push(r); }
  return out;
}
export const inRect = (r, x, y, g) => x > r.left - g && x < r.right + g && y > r.top - g && y < r.bottom + g;
// the arrow sits at (cx + dx·k, cy + dy·k); returns the k that keeps it g px clear of every box the centre itself is not in
export function pullIn(rects, cx, cy, dx, dy, k, g = 22) {
  for (let pass = 0; pass < 4; pass++) { // pulled out of one box it can land in the next (the van's pedals sit side by side)
    const k0 = k;
    for (const r of rects) if (inRect(r, cx + dx * k, cy + dy * k, g) && !inRect(r, cx, cy, g)) {
      const t = Math.max(dx ? Math.min((r.left - g - cx) / dx, (r.right + g - cx) / dx) : -Infinity, dy ? Math.min((r.top - g - cy) / dy, (r.bottom + g - cy) / dy) : -Infinity); if (t > 0 && t < k) k = t; }
    if (k === k0) break; }
  return k;
}
