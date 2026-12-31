// Minimap (Tristan 2026-12-04: "work on the minimap"). Until now only three raid levels had one (js/mission.js #nvMap);
// the open world had none. This is a round Aero radar for the street: the home street and its buurten, the Komijnstraat
// grid, every district town, Schiptagat and Almere. North is up (it turns with the camera when the camera swings round
// to look south across the canal).
//
// What it draws, ten times a second on a small canvas:
//   ground    the street colour, roads and dwarsstraten as asphalt, the canal as water (deps.layout(): rectangles)
//   buildings every collision box bigger than a lamp post (deps.solids), so whatever is built is on the map by itself
//   marks     joint doors (red, green once yours), venues by kind, locals (a ring until you have talked to them today),
//             the shops on the buurtkaart, the Oofmobiel, the oprit, and the route beacon (an arrow on the rim when it is
//             off the map)
//   Eddy      a white arrow in the middle, pointing where he faces
// Click or tap it to zoom out (and back). Hidden in raids (they have their own), on the snelweg, indoors, on the PC.
// Cost: one 2D canvas, ~150 rectangles at 10 Hz; the solids are walked once per draw with a cheap distance test.

import { IS_PHONE, IS_TOUCH_DEVICE } from './mobile.js';
import { PAL, roofCol, road, roadTop, tramLine, rotonde, water, beach, bridge, house, block, isBuilding, dot as mdot, you, shield, grain, inHof, hofAt } from './mapstyle.js'; // the Map of Kaasland's look (2026-12-06)

export const KIND_COL = { joint: '#d8322a', jointOwned: '#4caa3a', eten: '#f08a2a', cafe: '#a8643a', gok: '#e0408a', kruid: '#f2c14e', dienst: '#4a9a6a', winkel: '#3a8ad8', shop: '#3a8ad8', eddy: '#f2c14e', npc: '#ffffff', oprit: '#2a6ad8', plaque: '#c8b8f0' };

export function createMinimap(deps) {
  const SIZE = IS_PHONE ? 118 : IS_TOUCH_DEVICE ? 140 : 168, DPR = Math.min(2, devicePixelRatio || 1);
  const wrap = document.createElement('div'); wrap.id = 'smeMini';
  const cv = document.createElement('canvas'); cv.width = cv.height = Math.round(SIZE * DPR); wrap.appendChild(cv);
  const lbl = document.createElement('div'); lbl.className = 'mmN'; lbl.textContent = 'N'; wrap.appendChild(lbl);
  document.body.appendChild(wrap);
  const st = document.createElement('style'); st.textContent = `
#smeMini{position:fixed;right:22px;bottom:58px;width:${SIZE}px;height:${SIZE}px;z-index:6;display:none;border-radius:50%;cursor:pointer;
  box-shadow:0 0 0 3px #fffdf8,0 0 0 4.5px #8a6a48,0 6px 16px rgba(0,0,0,.4);background:#efe7d6;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
#smeMini canvas{width:100%;height:100%;border-radius:50%;display:block}
#smeMini .mmN{position:absolute;left:50%;top:-9px;transform:translateX(-50%);width:18px;height:18px;border-radius:50%;background:#fffdf8;color:#3c3026;font:700 10px/18px Georgia,serif;text-align:center;box-shadow:0 0 0 1.5px #8a6a48;pointer-events:none}
html.aero #smeMini{box-shadow:0 0 0 2px rgba(255,240,210,.9),0 0 0 5px rgba(232,163,61,.55),0 8px 20px rgba(40,14,4,.45)}
html.aero #smeMini::after{content:'';position:absolute;inset:0;border-radius:50%;pointer-events:none;background:radial-gradient(ellipse 66% 34% at 50% 10%,rgba(255,255,255,.26),rgba(255,255,255,0) 70%)}
html.aero #smeMini .mmN{background:radial-gradient(circle at 50% 30%,#fff1c8,#f2b84b 55%,#c2601e);color:#4a1a08;box-shadow:0 0 0 1px #fff}
body.touch #smeMini{bottom:auto;top:calc(150px + env(safe-area-inset-top));right:calc(12px + env(safe-area-inset-right))}
@media (max-height:500px) and (orientation:landscape){body.touch #smeMini{top:calc(64px + env(safe-area-inset-top))}}
@media (orientation:portrait) and (max-width:600px){body.touch #smeMini{top:calc(206px + env(safe-area-inset-top))}}
body.inraid #smeMini,body.ritting #smeMini{display:none!important}`;
  document.head.appendChild(st);
  let zoomOut = false, t = 0, shown = false;
  wrap.addEventListener('click', (e) => { e.stopPropagation(); if (deps.onTap && deps.onTap()) return; zoomOut = !zoomOut; draw(); }); // in a district: the big plattegrond
  wrap.addEventListener('pointerdown', (e) => e.stopPropagation());

  const g = cv.getContext('2d');
  function draw() {
    const P = deps.player.position, flip = deps.flip ? deps.flip() : false, L = deps.layout(), W = cv.width, R = W / 2;
    const ppm = (zoomOut ? 1.15 : 2.6) * (SIZE / 168) * DPR, rangeM = R / ppm + 6; // pixels per metre, and how far the map reaches
    const rot = flip ? Math.PI : 0;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, W);
    g.save(); g.beginPath(); g.arc(R, R, R, 0, 7); g.clip();
    const style = L.style || 'start', px = 1 / ppm;
    g.fillStyle = PAL.ground[style] || PAL.ground.start; g.fillRect(0, 0, W, W);
    g.translate(R, R); g.rotate(rot); g.scale(ppm, ppm); g.translate(-P.x, -P.z);
    const near = (x0, x1, z0, z1) => x1 > P.x - rangeM && x0 < P.x + rangeM && z1 > P.z - rangeM && z0 < P.z + rangeM;
    const nr = (r) => near(r.x0, r.x1, r.z0, r.z1);
    if (L.beach) beach(g, L.beach, px);
    for (const r of L.water || []) if (nr(r)) water(g, r, px);
    const rds = (L.roads || []).filter(nr);
    for (const r of rds) road(g, r, px, r.main); for (const r of rds) roadTop(g, r, r.main); for (const t of L.trams || []) tramLine(g, t, px); for (const c of L.rings || []) if (near(c.x - 10, c.x + 10, c.z - 10, c.z + 10)) rotonde(g, c);
    for (const r of L.bridges || []) if (nr(r)) bridge(g, r, px);
    // buildings: every solid bigger than street furniture, as roofs in the district's brick
    for (const q of deps.solids) if (q.tram && !q.off && near(q.minx, q.maxx, q.minz, q.maxz)) { g.fillStyle = '#1f5fb0'; g.fillRect(q.minx, q.minz, q.maxx - q.minx, q.maxz - q.minz); g.fillStyle = '#f4f2ec'; g.fillRect(q.minx + 0.7, q.minz + 0.6, q.maxx - q.minx - 1.4, q.maxz - q.minz - 1.2); } // a tram (js/tram.js)
    for (const q of deps.solids) { if (inHof(L, q) || !isBuilding(q) || !near(q.minx, q.maxx, q.minz, q.maxz)) continue; block(g, q.minx, q.minz, q.maxx - q.minx, q.maxz - q.minz, style, px); }
    hofAt(g, L, px);
    g.restore();
    grain(g, W, W, 0.14);
    // marks, in screen space so they keep their size
    const toS = (x, z) => { let dx = (x - P.x) * ppm, dz = (z - P.z) * ppm; if (flip) { dx = -dx; dz = -dz; } return [R + dx, R + dz]; };
    const inside = (sx, sy, m = 3) => (sx - R) ** 2 + (sy - R) ** 2 <= (R - m) ** 2;
    const dot = (x, z, col, r) => { const [sx, sy] = toS(x, z); if (inside(sx, sy)) mdot(g, sx, sy, r * DPR, col, DPR); };
    for (const m of L.marks || []) {
      const col = KIND_COL[m.kind] || '#ffffff';
      if (m.kind === 'npc') { const [sx, sy] = toS(m.x, m.z); if (!inside(sx, sy)) continue; g.beginPath(); g.arc(sx, sy, 2.6 * DPR, 0, 7); g.fillStyle = m.done ? 'rgba(255,255,255,.7)' : '#ffffff'; g.fill(); g.lineWidth = 0.8 * DPR; g.strokeStyle = 'rgba(60,40,20,.5)'; g.stroke(); if (m.gunst || !m.done) { g.lineWidth = (m.gunst ? 2.4 : 1.4) * DPR; g.strokeStyle = m.gunst ? '#ff6a10' : '#d89a2a'; g.beginPath(); g.arc(sx, sy, (m.gunst ? 5.6 : 4.6) * DPR, 0, 7); g.stroke(); } continue; } // a local with a favour (js/wijkleven.js gunsten): a fat orange ring
      if (m.kind === 'zoek') { const [sx, sy] = toS(m.x, m.z); g.save(); g.beginPath(); g.arc(sx, sy, m.r * ppm, 0, 7); g.fillStyle = 'rgba(255,106,16,.13)'; g.fill(); g.setLineDash([4 * DPR, 3 * DPR]); g.lineWidth = 1.6 * DPR; g.strokeStyle = '#ff6a10'; g.stroke(); g.restore(); continue; } // a Kwijt favour: somewhere in here
      dot(m.x, m.z, m.done ? 'rgba(160,150,140,.9)' : col, m.kind === 'joint' || m.kind === 'jointOwned' ? 3.4 : 2.5);
    }
    if (L.oprit) { const [sx, sy] = toS(L.oprit.x, L.oprit.z); if (inside(sx, sy, 8)) shield(g, L.oprit.label || 'A10', sx, sy, DPR, 7); }
    if (L.van && L.van.show) { const [sx, sy] = toS(L.van.x, L.van.z); g.save(); g.translate(sx, sy); g.rotate((flip ? Math.PI : 0) - (L.van.h || 0) + Math.PI / 2); g.fillStyle = '#3a6ad8'; g.strokeStyle = '#fff'; g.lineWidth = 1 * DPR; g.fillRect(-5 * DPR, -2.4 * DPR, 10 * DPR, 4.8 * DPR); g.strokeRect(-5 * DPR, -2.4 * DPR, 10 * DPR, 4.8 * DPR); g.restore(); }
    // the route beacon: on the map, or an arrow on the rim pointing at it
    if (L.route) {
      const [sx, sy] = toS(L.route.x, L.route.z), dx = sx - R, dy = sy - R, d = Math.hypot(dx, dy), pulse = 0.6 + 0.4 * Math.sin(t * 6);
      if (d < R - 8) { g.beginPath(); g.arc(sx, sy, (4 + pulse * 2.5) * DPR, 0, 7); g.fillStyle = 'rgba(255,210,58,.35)'; g.fill(); dot(L.route.x, L.route.z, '#ffd23a', 3.4, '#5a3a08'); }
      else { const a = Math.atan2(dy, dx), ex = R + Math.cos(a) * (R - 9 * DPR), ey = R + Math.sin(a) * (R - 9 * DPR); g.save(); g.translate(ex, ey); g.rotate(a); g.beginPath(); g.moveTo(7 * DPR, 0); g.lineTo(-4 * DPR, -5 * DPR); g.lineTo(-4 * DPR, 5 * DPR); g.closePath(); g.fillStyle = `rgba(255,210,58,${0.75 + 0.25 * pulse})`; g.fill(); g.strokeStyle = '#5a3a08'; g.lineWidth = 1.2 * DPR; g.stroke(); g.restore(); }
    }
    // Eddy: the Map of Kaasland's blue "you are here" dot
    you(g, R, R, (deps.facing ? deps.facing() : 0) + (flip ? Math.PI : 0), DPR, SIZE < 140 ? 0.85 : 1);
    // a soft rim
    const rim = g.createRadialGradient(R, R, R * 0.78, R, R, R); rim.addColorStop(0, 'rgba(0,0,0,0)'); rim.addColorStop(1, 'rgba(90,60,30,.22)'); g.fillStyle = rim; g.beginPath(); g.arc(R, R, R, 0, 7); g.fill();
    lbl.style.transform = `translateX(-50%) rotate(${flip ? 180 : 0}deg)`; lbl.style.top = flip ? `${SIZE - 9}px` : '-9px';
  }
  let acc = 0;
  function update(dt) {
    const on = deps.visible(); t += dt;
    if (on !== shown) { shown = on; wrap.style.display = on ? 'block' : 'none'; if (on) acc = 1; }
    if (!on) return;
    acc += dt; if (acc < 0.1) return; acc = 0;
    try { draw(); } catch (e) { /* the map is decoration; a bad frame is skipped */ }
  }
  return { layout: () => deps.layout(), update, draw, get zoomOut() { return zoomOut; }, set zoomOut(v) { zoomOut = !!v; }, el: wrap };
}
