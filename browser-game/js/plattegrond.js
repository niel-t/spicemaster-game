// Plattegrond (Tristan 2026-12-04: "add all these venues on the map with the color indicator"). The big street map of the
// district Eddy is in: the same layout and buildings as the minimap (js/minimap.js), drawn to fit the whole town, with every
// venue, joint door, shop, landmark and local as a coloured dot, a legend that names each colour (tap a colour to show only
// those), and a list of every place by kind. Tap a place in the list or on the map to set a route there.
// Opens with KAART (M) in a district and by tapping the minimap; Esc, M or ✕ closes it. The game waits while it is open.

import { KIND_COL } from './minimap.js';
import { PAL, roofCol, road, roadTop, tramLine, rotonde, water, beach, bridge, house, block, isBuilding, dot, you, shield, pill, grain, inHof, hofAt } from './mapstyle.js'; // the Map of Kaasland's look (2026-12-06)

export const KIND_INFO = [ // order of the legend and the list
  ['joint', 'Joint · gang turf'], ['jointOwned', 'Joint · yours'], ['eten', 'Eten · snackbar'], ['cafe', 'Café · rumours'], ['gok', 'Gokhal'],
  ['kruid', 'Kruiden · raw spice'], ['dienst', 'Diensten'], ['winkel', 'Winkels'], ['shop', 'Klanten'], ['plaque', 'Landmark'], ['npc', 'Locals'],
];
const NAME = Object.fromEntries(KIND_INFO);

export function createPlattegrond(deps) {
  const el = document.createElement('div'); el.id = 'smePlat'; el.setAttribute('role', 'dialog');
  el.innerHTML = `<div class="pbox"><div class="phead"><b class="pt"></b><span class="ps"></span><button class="px" aria-label="Close">✕</button></div>
    <div class="pmap"><canvas></canvas><div class="ptip"></div></div><div class="pleg"></div><div class="plist"></div></div>`;
  document.body.appendChild(el);
  const st = document.createElement('style'); st.textContent = `
#smePlat{position:fixed;inset:0;z-index:44;display:none;place-items:center;background:rgba(18,10,4,.72)}
#smePlat .pbox{width:min(1100px,96vw);max-height:94vh;display:flex;flex-direction:column;gap:8px;box-sizing:border-box;padding:12px 14px;border-radius:14px;color:#f3e6c8;background:linear-gradient(180deg,#4a2e1a,#2e1c10);box-shadow:0 0 0 2px #7a4a26,0 14px 40px rgba(0,0,0,.55);font:500 13px Rubik,Arial,sans-serif}
#smePlat .phead{display:flex;align-items:baseline;gap:10px}#smePlat .pt{font:400 22px Bungee,'Arial Black',sans-serif;color:#f2c14e;text-shadow:2px 2px 0 #2a170c;letter-spacing:1px}#smePlat .ps{flex:1;color:#d9c49a;font-style:italic}
#smePlat .px{border:0;border-radius:50%;width:30px;height:30px;font:700 15px Rubik,Arial;color:#fff;background:radial-gradient(circle at 50% 30%,#ffb59a,#e2582f 55%,#a8300f);cursor:pointer}
#smePlat .pmap{position:relative;border-radius:10px;overflow:hidden;box-shadow:0 0 0 2px #7a4a26,0 0 0 5px #efe7d6;background:#efe7d6;flex:0 0 auto}#smePlat canvas{display:block;width:100%;height:auto;cursor:crosshair}
#smePlat .ptip{position:absolute;pointer-events:none;display:none;padding:3px 8px;border-radius:7px;background:rgba(30,18,10,.9);color:#fff;font:600 12px Rubik,Arial;white-space:nowrap;transform:translate(-50%,-140%)}
#smePlat .pleg{display:flex;flex-wrap:wrap;gap:6px}#smePlat .pleg button{display:flex;align-items:center;gap:6px;border:1px solid rgba(255,226,170,.35);border-radius:999px;padding:3px 10px 3px 6px;background:rgba(0,0,0,.25);color:#f3e6c8;font:600 12px Rubik,Arial;cursor:pointer}
#smePlat .pleg button.off{opacity:.38}#smePlat .pleg i{width:12px;height:12px;border-radius:50%;box-shadow:0 0 0 1.5px rgba(20,10,4,.8)}#smePlat .pleg em{font-style:normal;opacity:.7}
#smePlat .plist{overflow:auto;min-height:60px;columns:3 220px;column-gap:16px}#smePlat .plist h4{margin:6px 0 2px;font:700 11px Rubik,Arial;letter-spacing:2px;text-transform:uppercase;color:#e9d3a0;break-after:avoid;display:flex;align-items:center;gap:6px}
#smePlat .plist h4 i{width:10px;height:10px;border-radius:50%}#smePlat .plist a{display:block;padding:2px 4px;border-radius:5px;color:#f3e6c8;text-decoration:none;cursor:pointer;break-inside:avoid}#smePlat .plist a:hover{background:rgba(242,193,78,.18)}#smePlat .plist a.done{opacity:.5}
html.aero #smePlat .pbox{background:linear-gradient(180deg,rgba(90,56,30,.86),rgba(46,28,16,.9) 50%,rgba(30,18,10,.94) 51%,rgba(46,28,16,.92));border:1px solid rgba(255,230,180,.55);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}
@media (max-width:700px),(max-height:520px){#smePlat .pbox{padding:8px 10px;max-height:98vh}#smePlat .pt{font-size:17px}#smePlat .plist{columns:2 150px}}`;
  document.head.appendChild(st);
  const cv = el.querySelector('canvas'), g = cv.getContext('2d'), tip = el.querySelector('.ptip');
  let on = false, hidden = new Set(), view = null, L = null, openedAt = 0;
  const close = () => { if (!on) return; on = false; el.style.display = 'none'; deps.setOpen(false); };
  el.querySelector('.px').addEventListener('click', close);
  el.addEventListener('pointerdown', (e) => { e.stopPropagation(); if (e.target === el) close(); });
  addEventListener('keydown', (e) => { if (!on || performance.now() - openedAt < 250) return; if (e.code === 'Escape' || e.code === 'KeyM') { e.stopImmediatePropagation(); e.preventDefault(); close(); } }, true);

  function bounds(Lx) { let x0 = Infinity, x1 = -Infinity, z0 = Lx.hof ? Lx.hof.z + Lx.hof.H.back + 10 : Infinity, z1 = -Infinity; for (const r of Lx.roads || []) { x0 = Math.min(x0, r.x0); x1 = Math.max(x1, r.x1); z0 = Math.min(z0, r.z0); z1 = Math.max(z1, r.z1); }
    for (const m of Lx.marks || []) { x0 = Math.min(x0, m.x); x1 = Math.max(x1, m.x); z0 = Math.min(z0, m.z); z1 = Math.max(z1, m.z); } return { x0: x0 - 12, x1: x1 + 12, z0: z0 - 14, z1: z1 + 10 }; }
  function draw() {
    const B = view, DPR = Math.min(2, devicePixelRatio || 1), cssW = cv.clientWidth || 900, aspect = (B.z1 - B.z0) / (B.x1 - B.x0), maxH = innerHeight * 0.5;
    let wCss = cssW, hCss = wCss * aspect; if (hCss > maxH) { hCss = maxH; }
    cv.width = Math.round(wCss * DPR); cv.height = Math.round(hCss * DPR);
    const s = Math.min(cv.width / (B.x1 - B.x0), cv.height / (B.z1 - B.z0)), ox = (cv.width - (B.x1 - B.x0) * s) / 2, oz = (cv.height - (B.z1 - B.z0) * s) / 2;
    view.s = s; view.ox = ox; view.oz = oz; view.DPR = DPR;
    const X = (x) => ox + (x - B.x0) * s, Z = (z) => oz + (z - B.z0) * s;
    const style = L.style || 'start', D = DPR;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = PAL.ground[style] || PAL.ground.start; g.fillRect(0, 0, cv.width, cv.height);
    g.save(); g.translate(ox - B.x0 * s, oz - B.z0 * s); g.scale(s, s); const px = 1 / s; // world metres from here
    if (L.beach) beach(g, L.beach, px);
    for (const r of L.water || []) water(g, r, px);
    for (const r of L.roads || []) road(g, r, px, r.main); for (const r of L.roads || []) roadTop(g, r, r.main); for (const t of L.trams || []) tramLine(g, t, px); for (const c of L.rings || []) rotonde(g, c);
    for (const r of L.bridges || []) bridge(g, r, px);
    for (const q of deps.solids) { if (inHof(L, q) || !isBuilding(q)) continue; if (q.maxx < B.x0 || q.minx > B.x1 || q.maxz < B.z0 || q.minz > B.z1) continue; block(g, q.minx, q.minz, q.maxx - q.minx, q.maxz - q.minz, style, px); }
    hofAt(g, L, px);
    g.restore();
    grain(g, cv.width, cv.height, 0.16);
    const r0 = Math.max(3.2, Math.min(6, s * 1.3)) * DPR, labels = [];
    for (const m of L.marks) { if (hidden.has(m.kind)) continue; const x = X(m.x), y = Z(m.z), big = m.kind === 'joint' || m.kind === 'jointOwned';
      if (m.kind === 'npc') { g.beginPath(); g.arc(x, y, r0 * 0.7, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 1 * D; g.strokeStyle = 'rgba(60,40,20,.55)'; g.stroke(); if (!m.done) { g.lineWidth = 1.6 * D; g.strokeStyle = '#d89a2a'; g.beginPath(); g.arc(x, y, r0 * 1.25, 0, 7); g.stroke(); } continue; }
      dot(g, x, y, big ? r0 * 1.15 : r0 * 0.85, m.done ? 'rgba(160,150,140,.95)' : KIND_COL[m.kind] || '#fff', D);
      if (big && m.name) labels.push([m.name, x, y - r0 * 2.6]); }
    for (const [t, x, y] of labels) pill(g, t, x, y, D, 11);
    if (L.oprit) shield(g, L.oprit.label || 'A10', X(L.oprit.x), Z(L.oprit.z), D, 10);
    if (L.route) { const x = X(L.route.x), y = Z(L.route.z); g.beginPath(); g.arc(x, y, r0 * 2, 0, 7); g.strokeStyle = '#ffd23a'; g.lineWidth = 3 * DPR; g.stroke(); }
    you(g, X(deps.player.position.x), Z(deps.player.position.z), deps.player.rotation.y, D, 1.1);
    // a north arrow, as on the Map of Kaasland
    { const nx = cv.width - 22 * D, ny = 24 * D; g.beginPath(); g.arc(nx, ny, 13 * D, 0, 7); g.fillStyle = 'rgba(255,253,247,.9)'; g.fill(); g.strokeStyle = PAL.labelEdge; g.lineWidth = 1 * D; g.stroke(); g.beginPath(); g.moveTo(nx, ny - 9 * D); g.lineTo(nx + 4 * D, ny + 2 * D); g.lineTo(nx - 4 * D, ny + 2 * D); g.closePath(); g.fillStyle = '#c8102e'; g.fill(); g.fillStyle = PAL.ink; g.font = `700 ${8 * D}px Georgia,serif`; g.textAlign = 'center'; g.fillText('N', nx, ny + 10 * D); }
  }
  const markAt = (ev) => { const r = cv.getBoundingClientRect(), D = view.DPR, px = (ev.clientX - r.left) * (cv.width / r.width), pz = (ev.clientY - r.top) * (cv.height / r.height);
    let best = null, bd = (14 * D) ** 2; for (const m of L.marks) { if (hidden.has(m.kind) || !m.name) continue; const x = view.ox + (m.x - view.x0) * view.s, z = view.oz + (m.z - view.z0) * view.s, d = (x - px) ** 2 + (z - pz) ** 2; if (d < bd) { bd = d; best = m; } } return best; };
  cv.addEventListener('pointermove', (e) => { const m = markAt(e); if (!m) { tip.style.display = 'none'; return; } const r = cv.getBoundingClientRect(); tip.style.display = 'block'; tip.style.left = (e.clientX - r.left) + 'px'; tip.style.top = (e.clientY - r.top) + 'px'; tip.textContent = `${m.name} · ${NAME[m.kind] || ''}`; });
  cv.addEventListener('click', (e) => { const m = markAt(e); if (m) go(m); });
  function go(m) { deps.route(m.x, m.z, m.name); deps.toast('ROUTE', `${m.name}: follow the yellow light.`, 2.2); close(); }
  function legend() {
    const cnt = {}; for (const m of L.marks) cnt[m.kind] = (cnt[m.kind] || 0) + 1;
    el.querySelector('.pleg').innerHTML = KIND_INFO.filter(([k]) => cnt[k]).map(([k, n]) => `<button data-k="${k}" class="${hidden.has(k) ? 'off' : ''}"><i style="background:${KIND_COL[k]}"></i>${n} <em>${cnt[k]}</em></button>`).join('');
    el.querySelectorAll('.pleg button').forEach((b) => b.addEventListener('click', () => { const k = b.dataset.k; if (hidden.has(k)) hidden.delete(k); else hidden.add(k); legend(); list(); draw(); }));
  }
  function list() {
    const by = {}; for (const m of L.marks) if (m.name && !hidden.has(m.kind)) (by[m.kind] = by[m.kind] || []).push(m);
    const box = el.querySelector('.plist');
    box.innerHTML = KIND_INFO.filter(([k]) => by[k]).map(([k, n]) => `<h4><i style="background:${KIND_COL[k]}"></i>${n}</h4>` + by[k].sort((a, b) => a.x - b.x).map((m, i, arr) => `<a data-k="${k}" data-i="${i}" class="${m.done ? 'done' : ''}">${m.name}${((n) => (n > 1 ? ` (${arr.slice(0, i + 1).filter((q) => q.name === m.name).length})` : ''))(arr.filter((q) => q.name === m.name).length)}${m.note ? ` <small style="opacity:.65">· ${m.note}</small>` : ''}</a>`).join('')).join('');
    box.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => go(by[a.dataset.k][+a.dataset.i])));
  }
  function open() {
    L = deps.layout(); if (!L || !L.marks) return false;
    view = bounds(L); on = true; openedAt = performance.now(); el.style.display = 'grid'; deps.setOpen(true);
    el.querySelector('.pt').textContent = L.title || 'Plattegrond'; el.querySelector('.ps').textContent = L.sub || '';
    legend(); list(); requestAnimationFrame(draw); return true;
  }
  addEventListener('resize', () => { if (on) draw(); });
  return { open, close, get on() { return on; } };
}
