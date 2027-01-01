// One look for every map in the game (Tristan 2026-12-06: "all maps one consistent sketched Amsterdam style"). The Map of
// Kaasland (kaasaerial.js) set the style: cream paper, white streets with a soft casing, yellow main roads, canal blue with a
// stone quay, brick roofs with one shaded slope, a thin darker outline and a drop shadow, round green trees, a light paper
// grain over it all. The street-level maps draw with the same palette and the same strokes:
//   js/buurt.js       the buurtkaart of Eddy's block (SVG)
//   js/plattegrond.js the big district map (canvas)
//   js/minimap.js     the round radar (canvas)
// Canvas helpers take world rectangles in metres; the caller has already scaled the context (or passes a mapper).

export const PAL = {
  land: '#efe7d6', water: '#94c9d7', shore: '#b6dce6', quay: '#d8ccb2', waterLine: '#cbe7ee',
  street: '#fffdf8', streetCase: '#d6cbb8', main: '#f8de98', mainCase: '#cfa95f',
  park: '#c2d99d', parkEdge: '#a6c47f', path: '#f6f0e0', pond: '#a5d3de', fiets: '#d9a08a',
  field: ['#ead68f', '#d6dd98', '#c4d68a', '#e7cb83', '#dfe3a8', '#cfd28c'],
  tree: ['#93b86f', '#86ad63', '#9cbf76', '#7ea55c', '#8bb168'],
  ground: { start: '#ebe2cf', lampas: '#e7dfc9', nosh: '#e1e8c9', abd: '#e0ddd4', para: '#ecd9aa', pijp: '#e9dfca', almere: '#e4ecd2', haag: '#e6e8d2' },
  roofs: {
    lampas: ['#c8704c', '#b9603f', '#d3875e', '#a95a3d', '#c97b55', '#9f6a55', '#d79a6c', '#8c6b5c', '#b07a5e'],
    start: ['#bf7a5c', '#b06d52', '#c98a66', '#a76a55', '#cf9a75', '#9a6f5f', '#b98568', '#8f7466'],
    nosh: ['#f1ece2', '#e2dbcd', '#d2c9b8', '#c78e6a', '#5c6b80', '#ece4d4', '#b9a68e', '#e9e1cf'],
    para: ['#ead6a6', '#dfc28c', '#f3e8cc', '#d4b27a', '#e6cb98', '#efdcb2', '#cda26a', '#f6eedb'],
    pijp: ['#9a5a44', '#8a4a3a', '#a0644a', '#7a4a38', '#b06a50', '#94543f', '#a86a52'], // De Peperpijp: darker old brick (js/wijk.js WIJKEN.pijp)
    abd: ['#9fb0b8', '#b6c1c6', '#8b9ea8', '#a7a59b', '#c2c7c6', '#8d9a93', '#b48a70', '#a9b5a2'],
    haag: ['#f0ebdf', '#e4dccb', '#b5654a', '#f6f2e8', '#a5583f', '#dcd2bd', '#c47a5a'], // Den Kaas: white Statenkwartier houses between the red brick
    almere: ['#e8d8a8', '#d8c8a0', '#c8b898', '#e0d0b8', '#b8a888', '#d0c4b0'],
  },
  container: ['#c4604a', '#4a80ad', '#5c9e66', '#dc9a45', '#9aa1a6', '#8b5f8a', '#c9b052'],
  warehouse: '#e8a33d', ink: '#3c3026', label: 'rgba(255,253,247,.95)', labelEdge: 'rgba(90,70,50,.45)', you: '#1a73e8',
};
// the district towns of js/wijk.js (and the home street) to a roof palette
export const STYLE_OF = { lampas: 'lampas', nosh: 'nosh', docks: 'abd', sand: 'para', pijp: 'pijp', air: 'abd', almere: 'almere', haag: 'haag', bazaar: 'para', home: 'start' };

export function shade(hex, f) { const n = parseInt(hex.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255, c = (v) => Math.max(0, Math.min(255, Math.round(v * f))); return `rgb(${c(r)},${c(g)},${c(b)})`; }
// the same roof for the same building every time (a hash of where it stands)
export function roofCol(style, x, z) { const P = PAL.roofs[style] || PAL.roofs.start; const h = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1; return P[Math.floor(h * P.length)]; }

// paper grain: a small noise tile, multiplied over the map
let grainTile = null;
export function grain(g, w, h, alpha = 0.18) {
  if (!grainTile) { grainTile = document.createElement('canvas'); grainTile.width = grainTile.height = 96; const t = grainTile.getContext('2d'), d = t.createImageData(96, 96); let s = 1971; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; for (let i = 0; i < d.data.length; i += 4) { const v = 200 + r() * 55; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } t.putImageData(d, 0, 0); }
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.globalAlpha = alpha; g.fillStyle = g.createPattern(grainTile, 'repeat'); g.fillRect(0, 0, w, h); g.restore();
}

// canvas pieces, in the context's current units (metres); px = how many metres one screen pixel is (for hairlines)
export function road(g, r, px, main) { const c = Math.max(0.5, 1.1 * px); g.fillStyle = main ? PAL.mainCase : PAL.streetCase; g.fillRect(r.x0 - c, r.z0 - c, r.x1 - r.x0 + 2 * c, r.z1 - r.z0 + 2 * c); }
export function roadTop(g, r, main) { g.fillStyle = main ? PAL.main : PAL.street; g.fillRect(r.x0, r.z0, r.x1 - r.x0, r.z1 - r.z0); }
export function rotonde(g, c) { g.fillStyle = PAL.streetCase; g.beginPath(); g.arc(c.x, c.z, 9.6, 0, 7); g.fill(); g.fillStyle = PAL.street; g.beginPath(); g.arc(c.x, c.z, 9, 0, 7); g.fill(); g.fillStyle = PAL.parkEdge; g.beginPath(); g.arc(c.x, c.z, 4.6, 0, 7); g.fill(); g.fillStyle = PAL.park; g.beginPath(); g.arc(c.x, c.z, 4, 0, 7); g.fill(); } // a roundabout, { x, z }
export function water(g, r, px) {
  const q = Math.max(0.8, 1.6 * px); g.fillStyle = PAL.quay; g.fillRect(r.x0, r.z0 - q, r.x1 - r.x0, r.z1 - r.z0 + 2 * q);
  g.fillStyle = PAL.water; g.fillRect(r.x0, r.z0, r.x1 - r.x0, r.z1 - r.z0);
  const l = Math.max(0.4, 1.2 * px); g.fillStyle = 'rgba(203,231,238,.85)'; g.fillRect(r.x0, r.z0, r.x1 - r.x0, l); g.fillRect(r.x0, r.z1 - l, r.x1 - r.x0, l);
}
// (2026-12-27) a beach town: sand up to the tide line, then the sea to the edge of the paper; the pier lies over it (js/kaasveningen.js)
export function beach(g, c, px) {
  g.fillStyle = '#ead9a8'; g.fillRect(c.x0, c.wall, c.x1 - c.x0, c.sea - c.wall); g.fillStyle = PAL.water; g.fillRect(c.x0, c.sea, c.x1 - c.x0, c.end - c.sea); g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(c.x0, c.sea, c.x1 - c.x0, Math.max(0.6, 1.4 * px));
  g.fillStyle = '#b98f5e'; for (const r of c.deck) g.fillRect(r.x0, r.z0, r.x1 - r.x0, r.z1 - r.z0);
}
export function bridge(g, r, px) { const c = Math.max(0.4, 0.9 * px); g.fillStyle = '#a89a80'; g.fillRect(r.x0 - c, r.z0, r.x1 - r.x0 + 2 * c, r.z1 - r.z0); g.fillStyle = PAL.street; g.fillRect(r.x0, r.z0, r.x1 - r.x0, r.z1 - r.z0); }
// a building from above: drop shadow, roof, the far slope a shade darker, a thin outline
export function house(g, x0, z0, w, d, col, px) {
  const o = Math.max(0.35, 1.3 * px), e = Math.max(0.15, 0.7 * px);
  g.fillStyle = 'rgba(70,52,34,.24)'; g.fillRect(x0 + o * 0.8, z0 + o, w, d);
  g.fillStyle = shade(col, 0.72); g.fillRect(x0, z0, w, d);
  g.fillStyle = col; g.fillRect(x0 + e, z0 + e, w - 2 * e, d - 2 * e);
  g.fillStyle = shade(col, 0.87); if (w >= d) g.fillRect(x0 + e, z0 + d / 2, w - 2 * e, d / 2 - e); else g.fillRect(x0 + w / 2, z0 + e, w / 2 - e, d - 2 * e);
}
export function tree(g, x, z, r) { g.fillStyle = 'rgba(60,72,40,.22)'; g.beginPath(); g.arc(x + r * 0.35, z + r * 0.45, r, 0, 7); g.fill(); g.fillStyle = PAL.tree[Math.floor(Math.abs(Math.sin(x * 3.1 + z * 7.7)) * PAL.tree.length) % PAL.tree.length]; g.beginPath(); g.arc(x, z, r, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,230,.16)'; g.beginPath(); g.arc(x - r * 0.3, z - r * 0.32, r * 0.5, 0, 7); g.fill(); }
// a place marker like the Map of Kaasland's: a white ring round a coloured dot (screen pixels)
export function dot(g, x, y, r, col, D = 1) { g.beginPath(); g.arc(x, y, r + 1.4 * D, 0, 7); g.fillStyle = '#fff'; g.fill(); g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = col; g.fill(); g.lineWidth = 0.8 * D; g.strokeStyle = 'rgba(60,40,20,.45)'; g.beginPath(); g.arc(x, y, r + 1.4 * D, 0, 7); g.stroke(); }
// a cream label pill with ink text (screen pixels), as on the Map of Kaasland
export function pill(g, text, x, y, D = 1, size = 11) {
  g.font = `600 ${size * D}px Rubik,Arial,sans-serif`; const w = g.measureText(text).width + 12 * D, h = (size + 6) * D;
  g.beginPath(); if (g.roundRect) g.roundRect(x - w / 2, y - h / 2, w, h, h / 2); else g.rect(x - w / 2, y - h / 2, w, h);
  g.fillStyle = PAL.label; g.fill(); g.lineWidth = 1 * D; g.strokeStyle = PAL.labelEdge; g.stroke();
  g.fillStyle = PAL.ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x, y + 0.5 * D); g.textBaseline = 'alphabetic';
}
// "You are here": the blue dot with a white ring, pointing where Eddy faces (screen pixels)
export function you(g, x, y, ang, D = 1, s = 1) {
  g.save(); g.translate(x, y);
  g.beginPath(); g.arc(0, 0, 13 * D * s, 0, 7); g.fillStyle = 'rgba(26,115,232,.16)'; g.fill();
  g.rotate(-ang + Math.PI); g.beginPath(); g.moveTo(0, -12 * D * s); g.lineTo(5.5 * D * s, -3 * D * s); g.lineTo(-5.5 * D * s, -3 * D * s); g.closePath(); g.fillStyle = 'rgba(26,115,232,.55)'; g.fill();
  g.beginPath(); g.arc(0, 0, 6.5 * D * s, 0, 7); g.fillStyle = '#fff'; g.fill(); g.beginPath(); g.arc(0, 0, 4.8 * D * s, 0, 7); g.fillStyle = PAL.you; g.fill();
  g.restore();
}
// a blue snelweg sign box (A10, S109) as on the Map of Kaasland
export function shield(g, text, x, y, D = 1, size = 9) { g.font = `900 ${size * D}px Arial,sans-serif`; const w = g.measureText(text).width + 9 * D, h = (size + 6) * D; g.fillStyle = '#fff'; g.fillRect(x - w / 2 - 1.4 * D, y - h / 2 - 1.4 * D, w + 2.8 * D, h + 2.8 * D); g.fillStyle = '#1f4fa0'; g.fillRect(x - w / 2, y - h / 2, w, h); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x, y + 0.5 * D); g.textBaseline = 'alphabetic'; }
// the solids that read as buildings on a map (not lamp posts, not the huge invisible bounds)
export const isBuilding = (q) => { if (q.off || q.tram || q.open) return false; /* open: a barrier with nothing on it (the dunes, the tide line) */ const w = q.maxx - q.minx, d = q.maxz - q.minz; return !((w < 1.6 && d < 1.6) || w > 400 || d > 400); };
// a big collision box (a whole bouwblok or a row of houses in js/wijk.js / main.js) drawn as the city map draws it:
// separate houses of 4 to 7 m along every edge, and a green binnentuin with trees in the middle of a deep block
const hsh = (a, b) => Math.abs(Math.sin(a * 12.9898 + b * 78.233) * 43758.5453) % 1;
function row(g, x0, z0, len, dep, along, style, px, flipShade) { // houses side by side along x (along) or z
  for (let u = 0; u < len - 0.5;) { let w = 4 + hsh(x0 + u, z0 + dep) * 3; if (len - u - w < 3) w = len - u; const col = roofCol(style, along ? x0 + u : x0, along ? z0 : z0 + u);
    if (along) house(g, x0 + u, z0, w, dep, col, px); else house(g, x0, z0 + u, dep, w, col, px); u += w; }
}
export function block(g, x0, z0, w, d, style, px) {
  if (Math.min(w, d) < 2.6 && Math.max(w, d) < 7) { g.fillStyle = 'rgba(120,104,84,.55)'; g.fillRect(x0, z0, w, d); return; } // a parked car, a bench, a crate: street furniture, not a house
  if (w < 9 && d < 9) { house(g, x0, z0, w, d, roofCol(style, x0, z0), px); return; }
  const deep = Math.min(w, d) > 22, dep = deep ? 9 : Math.min(w, d);
  if (!deep) { row(g, x0, z0, w >= d ? w : d, dep, w >= d, style, px); return; }
  g.fillStyle = '#d5dcae'; g.fillRect(x0 + dep, z0 + dep, w - 2 * dep, d - 2 * dep); // the binnentuin
  for (let i = 0; i < Math.min(14, (w * d) / 260); i++) { const tx = x0 + dep + 2 + hsh(x0 + i, z0) * (w - 2 * dep - 4), tz = z0 + dep + 2 + hsh(z0 + i, x0) * (d - 2 * dep - 4); tree(g, tx, tz, 1.6 + hsh(i, w) * 1.2); }
  row(g, x0, z0, w, dep, true, style, px); row(g, x0, z0 + d - dep, w, dep, true, style, px);
  row(g, x0, z0 + dep, d - 2 * dep, dep, false, style, px); row(g, x0 + w - dep, z0 + dep, d - 2 * dep, dep, false, style, px);
}
// ---- a whole quarter from its street plan (js/stadsplan.js planOf), in the plan's own metres: the caller has translated and
// scaled the context so one unit is one metre. The Map of Kaasland paints every quarter with this (small, in the city picture,
// and again large for when you zoom in), so the map shows the streets that are really built. px: metres per pixel.
// a tram line in the middle of a street: t = { x0, x1, z: [the middle of each track] }
export function tramLine(g, t, px) { const z0 = Math.min(...t.z) - 1.4, z1 = Math.max(...t.z) + 1.4; g.fillStyle = PAL.path; g.fillRect(t.x0, z0, t.x1 - t.x0, z1 - z0); g.fillStyle = '#8a8f96';
  for (const z of t.z) for (const s of px < 0.3 ? [-0.72, 0.72] : [0]) g.fillRect(t.x0, z + s - Math.max(0.12, px * 0.35), t.x1 - t.x0, Math.max(0.24, px * 0.7)); }
// the seaside of Den Kaas (js/stadsplan.js KUST): the wall, the sand with its windbreaks, the tent, the pier with the casino and the wheel. The sea is the picture's own
function coast(g, P, px) { const C = P.coast, b = P.box, D = C.deck, rect = (x0, z0, x1, z1, c) => { g.fillStyle = c; g.fillRect(x0, z0, x1 - x0, z1 - z0); };
  rect(b.x0, C.wall, b.x1, C.sea, '#ecdcae'); rect(b.x0, C.sea - 5, b.x1, C.sea, '#ddc88e'); rect(b.x0, C.wall - 0.5, b.x1, C.wall + 0.5, '#a89878'); for (const x of C.gaps) if (x < b.x1) rect(x - 1.8, C.wall - 0.7, x + 1.8, C.wall + 0.7, PAL.path);
  const cols = ['#1f5a8a', '#c8303a', '#f6f2e6', '#e0951a']; for (let x = b.x0 + 8, i = 0; x < b.x1 - 4; x += 8.5, i++) { const z = C.wall + 9 + ((i * 7) % 5) * 6.2; if (Math.abs(x - C.pier.x) > 9 && Math.abs(x - C.doors.zoutekakker.x) > 15) rect(x - 1.6, z - 0.6, x + 1.6, z + 0.8, cols[i % 4]); }
  const deck = '#c2a878', edge = '#7a6242'; for (const [x0, z0, x1, z1] of [[C.pier.x - C.pier.w / 2, C.wall, C.pier.x + C.pier.w / 2, D.z0 + 1], [D.x1 - 1, C.wheel.z - 7, D.x1 + 15, C.wheel.z + 7], [D.x0, D.z0, D.x1, D.z1]]) { rect(x0 - 0.6, z0, x1 + 0.6, z1 + 0.6, edge); rect(x0, z0, x1, z1, deck); }
  const q = C.doors.casinodepier; house(g, q.x - q.w / 2, q.z - 17.6, q.w, 17, '#f2e8d2', px); g.fillStyle = '#4a8a70'; g.beginPath(); g.arc(q.x, q.z - 9, 5.6, 0, 7); g.fill();
  const s = C.doors.zoutekakker; house(g, s.x - s.w / 2, s.z - 10, s.w, 9.6, '#f6f3ea', px); g.fillStyle = '#e0951a'; g.fillRect(C.wheel.x - 8.6, C.wheel.z - 0.8, 17.2, 1.6); g.beginPath(); g.arc(C.wheel.x, C.wheel.z, 1.8, 0, 7); g.fill(); }
// Het Binnenhof in Den Kaas (js/haags.js HOF): the pond, the wings round the court, the Ridderzaal, De Kaaskamer, the Mauritshuis
export function hof(g, H, px) { const rect = (x0, z0, x1, z1, c) => { g.fillStyle = c; g.fillRect(x0, z0, x1 - x0, z1 - z0); }, h = (x0, z0, x1, z1, c) => house(g, x0, z0, x1 - x0, z1 - z0, c, px), S = '#5a6070', [pa, pb, p0, p1] = H.pond, [ca, cb, c0, c1] = H.court;
  rect(H.x0, H.back + 5, H.x1, -11.5, PAL.path); rect(pa - 0.8, p0, pb + 0.5, p1 + 0.8, '#a8a294'); rect(pa, p0, pb, p1, '#7fb4c4'); g.fillStyle = '#8fae66'; g.beginPath(); g.arc(96, -21.5, 3, 0, 7); g.fill(); tree(g, 96, -21.8, 2); g.fillStyle = '#f4fafc'; g.beginPath(); g.arc(112, -22, 1.3, 0, 7); g.fill();
  h(H.x0, H.back, H.x1, c0, S); h(H.x0, c0, ca, c1, S); h(cb, c0, H.x1, c1, S); h(76, -39.4, 121, -29.4, S); h(H.x0, H.gate.z1, 76, H.gate.z0, '#8a5444'); rect(H.gate.x - H.gate.hw, H.gate.z1, H.gate.x + H.gate.hw, H.gate.z0, PAL.path); g.fillStyle = S; g.beginPath(); g.arc(124.2, -30.5, 3.4, 0, 7); g.fill(); h(127.6, -28.8, H.x1 - 0.4, -17, '#d8c090');
  h(H.hall.x - H.hall.hw, c0, H.hall.x + H.hall.hw, H.hall.zf, '#8a5444'); for (const e of [-1, 1]) { g.fillStyle = S; g.beginPath(); g.arc(H.hall.x + e * (H.hall.hw + 0.4), H.hall.zf - 0.4, 1.5, 0, 7); g.fill(); } h(H.kamer.x - H.kamer.w / 2, c0, H.kamer.x + H.kamer.w / 2, H.kamer.zf, '#dfe8ea'); g.fillStyle = '#d8b040'; g.beginPath(); g.arc(H.fountain[0], H.fountain[1], 1.8, 0, 7); g.fill();
  for (let x = 81; x < 127; x += 5.7) tree(g, x, -12.6, 1.5); }
// the same on the radar and the district map, which draw a town from its solids: L.hof = { H, x, z }, the town's own corner. inHof: a solid that is part of it
export const inHof = (L, q) => { const h = L.hof; if (!h) return false; const x = (q.minx + q.maxx) / 2 - h.x, z = (q.minz + q.maxz) / 2 - h.z; return z < -11.5 && x > h.H.x0 - 1 && x < h.H.x1 + 1; };
export const hofAt = (g, L, px) => { if (!L.hof) return; g.save(); g.translate(L.hof.x, L.hof.z); hof(g, L.hof.H, px); g.restore(); };
export function paintQuarter(g, P, px, o = {}) {
  const st = P.style, b = P.box, m = o.margin ?? 3;
  g.fillStyle = PAL.ground[st] || PAL.ground.start; g.fillRect(b.x0 - m, b.z0 - m, b.x1 - b.x0 + 2 * m, (P.coast ? P.coast.sea : b.z1) - b.z0 + 2 * m);
  if (P.coast) coast(g, P, px);
  for (const q of P.quay || []) { g.fillStyle = PAL.path; g.fillRect(q.x0, q.z0, q.x1 - q.x0, q.z1 - q.z0); }
  for (const w of P.water || []) water(g, w, px);
  for (const q of P.gardens || []) { g.fillStyle = '#d5dcae'; g.fillRect(q.x0, q.z0, q.x1 - q.x0, q.z1 - q.z0); const n = Math.round((q.x1 - q.x0) * (q.z1 - q.z0) / 220); for (let i = 0; i < n; i++) tree(g, q.x0 + 2 + hsh(q.x0 + i, q.z0) * (q.x1 - q.x0 - 4), q.z0 + 2 + hsh(q.z0 + i * 3, q.x0) * (q.z1 - q.z0 - 4), 1.5 + hsh(i, q.x0) * 1.2); }
  if (P.plein) { const q = P.plein; g.fillStyle = PAL.path; g.fillRect(q.x0, q.z0, q.x1 - q.x0, q.z1 - q.z0); g.strokeStyle = PAL.streetCase; g.lineWidth = Math.max(0.3, px); g.strokeRect(q.x0, q.z0, q.x1 - q.x0, q.z1 - q.z0);
    for (let x = q.x0 + 5; x < q.x1 - 3; x += 9) for (const z of [q.z0 + 3, q.z1 - 3]) tree(g, x, z, 1.9);
    const cx = (q.x0 + q.x1) / 2, cz = (q.z0 + q.z1) / 2;
    if (st === 'pijp') { const cols = ['#e8e2d2', '#c4473a', '#2f6fb5', '#e09a3c', '#3d7a4a', '#f2f0ea']; for (let i = 0; i < 8; i++) { const x = cx - 13.5 + (i % 4) * 9, z = cz + (i < 4 ? -4.2 : 4.2); g.fillStyle = 'rgba(70,50,25,.25)'; g.fillRect(x - 3.4, z - 1.2, 7.4, 3); g.fillStyle = cols[i % cols.length]; g.fillRect(x - 3.7, z - 1.5, 7.4, 3); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x - 3.7, z - 1.5, 7.4, 0.9); } } // the Albert Kuipmarkt
    else { g.fillStyle = 'rgba(70,52,34,.24)'; g.beginPath(); g.arc(cx + 0.6, cz + 0.8, 4.4, 0, 7); g.fill(); g.fillStyle = '#2e6a48'; g.beginPath(); g.arc(cx, cz, 4.4, 0, 7); g.fill(); g.fillStyle = '#d8b040'; g.beginPath(); g.arc(cx, cz, 0.9, 0, 7); g.fill(); } } // the muziektent
  for (const r of P.roads) road(g, r, px, r.main); for (const r of P.roads) roadTop(g, r, r.main);
  for (const r of P.bridges || []) bridge(g, r, px);
  // the tram bed of Oude Kaaswijk with its two tracks (js/tram.js), the middle line of the other long streets, and the rotondes
  for (const t of P.tram || []) tramLine(g, t, px);
  g.fillStyle = 'rgba(255,255,255,.9)'; for (const r of P.roads) if (!r.cross && !P.tram && px < 0.6) for (let x = r.x0 + 2; x < r.x1; x += 6) g.fillRect(x, (r.z0 + r.z1) / 2 - 0.1, 3, 0.2);
  for (const c of P.rings || []) rotonde(g, c);
  if (P.parking) { const q = P.parking; g.fillStyle = PAL.street; g.fillRect(q.x0, q.z0, q.x1 - q.x0, q.z1 - q.z0); }
  if (P.hof) hof(g, P.hof, px);
  for (const r of P.rows) { if (r.hof) continue; if (r.store) { house(g, r.x0, r.z0, r.x1 - r.x0, r.z1 - r.z0, '#d9c08a', px); continue; } row(g, r.x0, r.z0, r.x1 - r.x0, r.z1 - r.z0, true, st, px); }
  if (P.warehouse) { const q = P.warehouse; house(g, q.x0, q.z0, q.x1 - q.x0, q.z1 - q.z0, PAL.warehouse, px); }
  // lindens along the long streets, iepen along a canal
  if (px < 1.2) { for (const r of P.roads) if (!r.cross) for (let x = r.x0 + 5; x < r.x1; x += 14) if (!(P.rings || []).some((c) => Math.abs(c.x - x) < 11 && Math.abs(c.z - (r.z0 + r.z1) / 2) < 6)) tree(g, x, r.z1 + 1.2, 1.3);
    for (const w of P.water || []) for (let x = w.x0 + 4; x < w.x1; x += 11) if (!(P.bridges || []).some((q) => x > q.x0 - 2 && x < q.x1 + 2)) { tree(g, x, w.z0 - 2.4, 1.9); tree(g, x + 5, w.z1 + 2.2, 1.8); } }
}
