// De Kroon van Kaasland, part 2: you can see it in the street. While a season runs (js/kroon.js), the district Kemal pushes shows
// his posters on the shop windows, a man of his with free paprika at the door, two of his purple vans in the bays and one driving
// round. A district he holds keeps the posters, a sticker over Eddy's and a man at every other door. After a truck of his was robbed
// (stop > 0) the vans stay at home and the men have nothing to hand out. Who it is comes from js/kroonwie.js (part 3). Between seasons only the districts he won keep his posters.
// Won the last season: the crown stands on the Oofmobiel and over the warehouse door. Lost it: it is on Kemal's vans.
//
// Cheap on purpose: only doors within 70 m are dressed, posters share one material, the stall is one mesh, the men finish in the
// background model queue, and there are at most three vans (one on phones), built the first time one is needed.
// deps: THREE, scene, player, kroon() (js/kroon.js), joints() (main.js imperiumJoints: [{ id, x, z, w }]), district() -> id | null,
//   streets() (js/parkeren.js), solids, solid(), leven(), makeKangoo(), makePerson(look), animate, say(p, t, col), busy(), hour(), low, kit(),
//   glassZ(x, y, z) (the shop window's offset from the door line), vans() -> [{ obj, z }] (every Oofmobiel there is: at home, on the trip, in a town; z: its nose is along +z), loods (group), loodsAt {x, y, z, size}
import { lookOf } from './buurtfolk.js';
import { wie } from './kroonwie.js'; // who it is this season: colours, posters, men, what they say
import { setCrown } from './kroonding.js';

// the faces on the posters: each challenger as they see themselves
const face = (g, x, y, k, o) => {
  if (o.big) { g.fillStyle = o.hair; g.beginPath(); g.ellipse(x, y - 14 * k, 66 * k, 66 * k, 0, 0, 7); g.fill(); }
  if (o.tail) { g.fillStyle = o.hair; g.beginPath(); g.ellipse(x + 62 * k, y + 14 * k, 14 * k, 52 * k, -0.25, 0, 7); g.fill(); }
  g.fillStyle = o.skin; g.beginPath(); g.ellipse(x, y, 52 * k, 62 * k, 0, 0, 7); g.fill(); g.fillStyle = o.hair; g.beginPath(); g.ellipse(x, y - 50 * k, 50 * k, 20 * k, 0, Math.PI, 0); g.fill();
  for (const s of [-1, 1]) { const e = x + s * 20 * k; g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(e, y - 10 * k, 10 * k, (o.squint ? 3 : 7) * k, 0, 0, 7); g.fill(); g.fillStyle = '#1a1210'; g.beginPath(); g.arc(e, y - 9 * k, (o.squint ? 3 : 5) * k, 0, 7); g.fill(); g.fillStyle = o.hair; g.fillRect(e - 13 * k, y - (o.squint ? 20 : 26) * k, 26 * k, 6 * k);
    if (o.stache) { g.beginPath(); g.ellipse(x + s * 17 * k, y + 26 * k, 20 * k, 9 * k, s * 0.25, 0, 7); g.fill(); }
    if (o.glasses) { g.strokeStyle = '#3a3a3a'; g.lineWidth = 4 * k; g.strokeRect(e - 15 * k, y - 21 * k, 30 * k, 23 * k); } }
  if (!o.stache) { g.strokeStyle = '#7a3a2a'; g.lineWidth = 5 * k; g.beginPath(); if (o.sad) g.arc(x, y + 46 * k, 16 * k, Math.PI * 1.15, Math.PI * 1.85); else { g.moveTo(x - 16 * k, y + 34 * k); g.lineTo(x + 16 * k, y + 34 * k); } g.stroke(); }
};
const FACES = {
  kemal: (g, crown) => { face(g, 128, 168, 1, { skin: '#d8a880', hair: '#1a1210', stache: 1 }); g.fillStyle = '#ffd24a'; crown(g, 128, 82, 36); },
  blok: (g) => { face(g, 80, 158, 0.82, { skin: '#e8b090', hair: '#8c7a5e', glasses: 1 }); face(g, 178, 166, 0.82, { skin: '#f0c0a4', hair: '#8a5a30', big: 1, sad: 1 }); g.save(); g.translate(128, 60); g.rotate(-0.12); g.fillStyle = '#ffd23a'; g.fillRect(-66, -26, 132, 52); g.fillStyle = '#b8201a'; g.textAlign = 'center'; g.font = '900 38px "Arial Black", Arial'; g.fillText('-50%', 0, 14); g.restore(); },
  noot: (g) => { g.fillStyle = '#c8641e'; g.fillRect(128, 0, 122, 240); face(g, 70, 160, 0.86, { skin: '#e8b898', hair: '#6a3a1a', stache: 1 }); face(g, 186, 160, 0.86, { skin: '#e8b898', hair: '#6a3a1a', stache: 1 }); g.fillStyle = '#ffd23a'; g.fillRect(123, 6, 10, 236); g.fillStyle = '#1a1a1a'; for (let y = 12; y < 238; y += 30) g.fillRect(123, y, 10, 14); },
  zee: (g) => { g.fillStyle = '#8a1a22'; g.beginPath(); g.arc(128, 150, 104, 0, 7); g.fill(); face(g, 122, 158, 1.05, { skin: '#d8a888', hair: '#17120f', squint: 1, tail: 1 }); },
};
const pick = (a) => a[Math.floor(Math.random() * a.length)];

export function createKroonStraat(deps) {
  const { THREE, scene, player } = deps;
  const fronts = new Map(); let tick = 0, sayCd = 3, C = wie(), N = 0; const Ms = {}, stalls = {};
  const cv = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const crown2d = (g, x, y, r) => { g.beginPath(); g.moveTo(x - r, y + r * 0.6); g.lineTo(x - r * 1.1, y - r * 0.4); g.lineTo(x - r * 0.5, y + r * 0.05); g.lineTo(x, y - r * 0.75); g.lineTo(x + r * 0.5, y + r * 0.05); g.lineTo(x + r * 1.1, y - r * 0.4); g.lineTo(x + r, y + r * 0.6); g.closePath(); g.fill(); };
  function mats() {
    if (Ms[C.id]) return Ms[C.id]; const { c, c2, gold } = C, P = C.poster, fit = (g, t, f, z, w) => { do { g.font = f.replace('#', z); } while (g.measureText(t).width > w && (z -= 1) > 8); };
    const poster = cv(256, 384, (g) => {
      g.fillStyle = c; g.fillRect(0, 0, 256, 384); g.fillStyle = c2; if (C.id !== 'noot') for (let i = 0; i < 12; i += 2) { g.beginPath(); g.moveTo(128, 170); g.arc(128, 170, 260, i * Math.PI / 6, (i + 1) * Math.PI / 6); g.closePath(); g.fill(); }
      FACES[C.id](g, crown2d); g.fillStyle = c; g.fillRect(0, 240, 256, 144); g.strokeStyle = gold; g.lineWidth = 8; g.strokeRect(6, 6, 244, 372);
      g.textAlign = 'center'; g.fillStyle = gold; fit(g, P.l1, '900 #px "Arial Black", Arial', 34, 222); g.fillText(P.l1, 128, 272); fit(g, P.l2, '900 #px "Arial Black", Arial', 34, 222); g.fillText(P.l2, 128, 304);
      g.fillStyle = '#ffffff'; fit(g, P.sub, '700 #px Arial', 21, 222); g.fillText(P.sub, 128, 332); g.fillStyle = gold; fit(g, P.slogan, 'italic 700 #px Arial', 18, 222); g.fillText(P.slogan, 128, 359); });
    const stick = cv(256, 256, (g) => { g.fillStyle = gold; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.fill(); g.fillStyle = gold; crown2d(g, 128, 84, 44); g.textAlign = 'center'; fit(g, C.sticker[0], '900 #px Arial', 46, 190); g.fillText(C.sticker[0], 128, 166); fit(g, C.sticker[1], '700 #px Arial', 22, 160); g.fillStyle = '#fff'; g.fillText(C.sticker[1], 128, 200); });
    const bord = cv(256, 96, (g) => { g.fillStyle = gold; g.fillRect(0, 0, 256, 96); g.fillStyle = c; g.textAlign = 'center'; fit(g, C.stall[0], '900 #px "Arial Black", Arial', 38, 236); g.fillText(C.stall[0], 128, 44); fit(g, C.stall[1], '900 #px "Arial Black", Arial', 28, 236); g.fillText(C.stall[1], 128, 78); });
    const flat = (map) => new THREE.MeshLambertMaterial({ map, transparent: true, alphaTest: 0.1 });
    return (Ms[C.id] = { poster: flat(poster), stick: flat(stick), bord: flat(bord), pg: new THREE.PlaneGeometry(0.74, 1.1), sg: new THREE.PlaneGeometry(0.62, 0.62), bg: new THREE.PlaneGeometry(1.0, 0.38) });
  }
  function stall() { // a market table under a cloth in their colour, three crates of what they give away
    let stall0 = stalls[C.id]; if (!stall0) { const K = deps.kit(), P = C.hex, G = C.goldHex; K.box(1.3, 0.72, 0.62, P, 0, 0.4, 0); K.box(1.34, 0.06, 0.66, G, 0, 0.78, 0);
      for (const x of [-0.42, 0, 0.42]) { K.box(0.36, 0.14, 0.44, 0x8a6236, x, 0.88, 0.02); for (let i = 0; i < 4; i++) K.box(0.13, 0.12, 0.14, x === 0 ? C.stall[3] : C.stall[2], x - 0.08 + (i % 2) * 0.16, 0.99, -0.09 + (i >> 1) * 0.2, i); }
      stall0 = stalls[C.id] = K.build(); stall0.castShadow = true; }
    const g = new THREE.Group(), s = new THREE.Mesh(stall0.geometry, stall0.material); s.castShadow = true; g.add(s); const b = new THREE.Mesh(mats().bg, mats().bord); b.position.set(0, 0.5, 0.32); g.add(b); return g;
  }
  function build(j) {
    const m = mats(), g = new THREE.Group(); g.position.set(j.x, 0, j.z); scene.add(g);
    const SW = (j.w || 7) * 0.9, x0 = -(SW - 0.6) + 0.95, x1 = -0.7, W = Math.min(5, Math.max(1.2, x1 - x0)); // the window, as in js/imperium.js
    const up = (geo, mat, x, y, off, tilt = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, deps.glassZ(j.x + x, y, j.z) + off); o.rotation.z = tilt; g.add(o); return o; };
    const d = { j, g, i: N++, posters: [up(m.pg, m.poster, x1 - W * 0.86, 1.62, 0.04, 0.03), up(m.pg, m.poster, x1 - W * 0.55, 1.5, 0.045, -0.05), up(m.pg, m.poster, 1.6, 2.35, 0.04, 0.04)], stick: up(m.sg, m.stick, x1 - 0.45, 1.5, 0.05), man: null, stall: null, mode: null };
    return d;
  }
  function man(d) { const p = deps.makePerson(lookOf(C.men[d.i % C.men.length])); if (p.parent) p.parent.remove(p); d.g.add(p); p.position.set(1.95, 0, 0.35); return p; }

  // ---- his vans: two in the bays near the doors, one on the road
  const vans = []; let drive = null, driveT = 6;
  function van() { const g = vans.length ? vans[0].g.clone(true) : deps.makeKangoo(C); g.visible = false; scene.add(g); const s = deps.solid(0, 0, 0, 0); s.off = true; const v = { g, s, at: null }; vans.push(v); return v; }
  const freeAt = (x, z, own) => !deps.solids.some((s) => !s.off && s !== own && s.maxx > x - 2.35 && s.minx < x + 2.35 && s.maxz > z - 1.0 && s.minz < z + 1.0);
  function bayFor(j, v) { // the free bay nearest to this door, not right in front of it
    let best = null, bd = 30;
    for (const st of deps.streets()) for (const B of st.bays || []) { const z = (B.z0 + B.z1) / 2; if (Math.abs(z - j.z) > 16) continue;
      for (const [a, b, ph] of B.segs) for (let x = (ph ?? a) + 2.8; x < b - 2.7; x += 5.6) { if (x < a + 2.7 || (B.skip && B.skip(x))) continue; const e = Math.abs(x - j.x) + Math.abs(z - j.z) * 0.5; if (e < 5 || e > bd || Math.hypot(x - player.position.x, z - player.position.z) < 9) continue; if (vans.some((o) => o !== v && o.at && Math.abs(o.at.x - x) < 7 && Math.abs(o.at.z - z) < 3) || !freeAt(x, z, v.s)) continue; bd = e; best = { x, z }; } }
    return best;
  }
  function hideVan(v) { v.at = null; v.g.visible = false; v.s.off = true; }
  function parked(doors) { // doors: the ones his vans belong at, nearest first
    const want = doors.slice(0, deps.low ? 1 : 2), P = player.position;
    for (const v of vans) if (v.at && (!want.length || Math.hypot(v.at.x - P.x, v.at.z - P.z) > 85)) hideVan(v);
    for (const j of want) { if (vans.some((v) => v.at && v.at.key === j.key)) continue; let v = vans.find((o) => !o.at); if (!v) { if (vans.length >= want.length) continue; v = van(); }
      const b = bayFor(j, v); if (!b) continue; v.at = { ...b, key: j.key }; v.g.position.set(b.x, 0, b.z); v.g.rotation.y = N++ % 2 ? 0 : Math.PI; v.g.visible = true; Object.assign(v.s, { minx: b.x - 2.05, maxx: b.x + 2.05, minz: b.z - 0.86, maxz: b.z + 0.86, off: false }); }
  }
  function driving(dt, on) {
    const L = deps.leven();
    if (!on || !L || !L.on) { if (drive && drive.on && L) L.leave(drive); return; }
    if (drive && drive.on) return;
    if ((driveT -= dt) > 0) return; driveT = 9 + Math.random() * 12;
    if (!drive) { const v = van(); vans.pop(); drive = L.guest(v.g); drive.vmax = 6.2; }
    L.enter(drive, player.position.x, player.position.z);
  }

  // ---- the crown on Eddy's vans and warehouse, or on Kemal's
  let crowned = null, crownT = 0;
  function crowns(dt) {
    if ((crownT -= dt) > 0) return; crownT = 1.5;
    const k = deps.kroon(), s = k && k.ensure(), mine = !!(s && s.crown), his = !!(s && s.end && !s.end.won && !s.crown);
    if (mine || crowned) for (const v of deps.vans()) setCrown(THREE, v.obj, mine, v.at);
    if (mine || crowned) setCrown(THREE, deps.loods, mine, deps.loodsAt);
    crowned = mine;
    for (const v of [...vans.map((q) => q.g), drive && drive.g]) if (v) setCrown(THREE, v, his, { x: 0.38, y: 1.72, size: 0.72 });
  }

  // the next challenger: everything of the last one goes (the shared materials and tables stay for when they come back)
  function change(c) {
    for (const d of fronts.values()) { scene.remove(d.g); if (d.sol) d.sol.off = true; } fronts.clear();
    for (const v of vans) { hideVan(v); scene.remove(v.g); } vans.length = 0; if (drive) { const L = deps.leven(); if (L && drive.on) L.leave(drive, true); if (drive.g) { drive.g.visible = false; scene.remove(drive.g); } drive = null; } C = c;
  }

  // what he is in a district: 'push' (his vans are there), 'held' (over 50 went to him), null
  function mode(i) { const k = deps.kroon(); if (!k || !i) return null; const s = k.ensure(); if (!s) return null; if (k.on()) return s.hall !== 'won' && k.targets().includes(i) ? 'push' : s.s[i] !== undefined && s.s[i] <= k.KR.own ? 'held' : null; return s.pen && s.pen.ids.includes(i) ? 'held' : null; }

  function update(dt) {
    tick -= dt; sayCd -= dt; crowns(dt);
    const P = player.position, k = deps.kroon();
    if (tick <= 0) { tick = 0.5; const w = k && k.ensure() ? k.who() : C; if (w !== C) change(w);
      const i = deps.district(), md = mode(i), list = md ? deps.joints() || [] : [], seen = new Set(), stop = !!(k && k.on() && k.stopped(i)), near = [];
      if (!md && !fronts.size && !vans.length && !drive) { driving(0, false); return; }
      for (const j of list) {
        const key = `${j.id}@${Math.round(j.x)},${Math.round(j.z)}`, dist = Math.hypot(j.x - P.x, j.z - P.z); seen.add(key);
        let d = fronts.get(key); if (!d && dist < 70) { d = build({ ...j, key }); fronts.set(key, d); }
        if (!d) continue; d.g.visible = dist < 90; if (!d.g.visible) continue;
        d.mode = md === 'push' && stop ? 'stop' : md; d.stick.visible = md === 'held'; if (md === 'push') near.push({ key, x: j.x, z: j.z, dist });
        const h = deps.hour(), day = h >= 7 && h < 23, m = day && (md === 'push' || d.i % 2 === 0);
        if (m && !d.man && dist < 55) d.man = man(d); if (d.man) d.man.visible = m;
        if (m && md === 'push' && !d.stall) { d.stall = stall(); d.stall.position.set(3.15, 0, 0.2); d.g.add(d.stall); d.sol = deps.solid(j.x + 2.5, j.x + 3.8, j.z - 0.15, j.z + 0.55); }
        if (d.stall) { d.stall.visible = m && md === 'push' && !stop; }
      }
      for (const [q, d] of fronts) { if (!seen.has(q)) d.g.visible = false; if (d.sol) d.sol.off = !(d.g.visible && d.stall && d.stall.visible); }
      parked(md === 'push' && !stop ? near.sort((a, b) => a.dist - b.dist) : []); driving(0.5, md === 'push' && !stop && !deps.busy(true));
    }
    for (const d of fronts.values()) { const p = d.man; if (!d.g.visible || !p || !p.visible) continue; const dx = P.x - d.j.x - 1.95, dz = P.z - d.j.z - 0.35, dd = Math.hypot(dx, dz); if (dd > 40) continue;
      const want = dd < 8 ? Math.atan2(dx, dz) : 0; p.rotation.y += Math.atan2(Math.sin(want - p.rotation.y), Math.cos(want - p.rotation.y)) * Math.min(1, dt * 3); deps.animate(p, 0, dt);
      if (dd < 5 && sayCd <= 0 && !deps.busy()) { sayCd = 10; deps.say(p, pick(C.say[d.mode] || C.say.held), C.c); } }
  }
  return { update, mode, get fronts() { return fronts; }, get vans() { return vans; }, get drive() { return drive; }, recrown: () => { crownT = 0; } };
}
