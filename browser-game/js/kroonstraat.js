// De Kroon van Kaasland, part 2: you can see it in the street. While a season runs (js/kroon.js), the district Kemal pushes shows
// his posters on the shop windows, a man of his with free paprika at the door, two of his purple vans in the bays and one driving
// round. A district he holds keeps the posters, a sticker over Eddy's and a man at every other door. After a truck of his was robbed
// (stop > 0) the vans stay in Zaandam and his men have nothing to hand out. Between seasons only the districts he won keep his posters.
// Won the last season: the crown stands on the Oofmobiel and over the warehouse door. Lost it: it is on Kemal's vans.
//
// Cheap on purpose: only doors within 70 m are dressed, posters share one material, the stall is one mesh, the men finish in the
// background model queue, and there are at most three vans (one on phones), built the first time one is needed.
// deps: THREE, scene, player, kroon() (js/kroon.js), joints() (main.js imperiumJoints: [{ id, x, z, w }]), district() -> id | null,
//   streets() (js/parkeren.js), solids, solid(), leven(), makeKangoo(), makePerson(look), animate, say(p, t, col), busy(), hour(), low, kit(),
//   glassZ(x, y, z) (the shop window's offset from the door line), vans() -> [{ obj, z }] (every Oofmobiel there is: at home, on the trip, in a town; z: its nose is along +z), loods (group), loodsAt {x, y, z, size}
import { mk } from './buurtfolk.js';
import { setCrown } from './kroonding.js';

const MEN = [
  mk({ skin: 0xd8a880, hair: 0x1a1210, hs: 'buzz', beard: 0x1a1210, body: 'stocky', jacket: 0x5a2468, shirt: 0x5a2468, under: 0xffd24a, pants: 0x241a2a, hat: 'ballcap', hatC: 0x5a2468, chain: 1, calm: 0.5 }),
  mk({ skin: 0xf0c8a8, hair: 0xb89058, hs: 'slick', body: 'slim', jacket: 0x5a2468, shirt: 0x5a2468, under: 0xf2efe6, pants: 0x2a2a30, hat: 'ballcap', hatC: 0xffd24a, calm: 0.4 }),
  mk({ skin: 0xb8845a, hair: 0x1a1210, hs: 'normal', stache: 1, body: 'fat', jacket: 0x6a3478, shirt: 0x6a3478, under: 0x1a1a1e, pants: 0x241a2a, chain: 1, calm: 0.7 }),
];
const SAY = {
  push: ['Gratis paprika! Van de Kruidenkoning!', 'Eén koning, jongen. Staat op de bus.', 'Proeven? Komt vers uit Zaandam.', 'Jij bent toch die kleine van Freddy? Ook een zakje?', 'Kemal betaalt. Jij niet, hoor ik.', 'Pak een flyer. Neem er twee, wij moeten er duizend kwijt.'],
  stop: ['De paprika is op. Vraag maar aan de A10.', 'Onze truck is... onderweg. Al twee dagen.', 'Vandaag alleen flyers. Baas is boos.', 'Weet jij iets van een truck? Nee? Dacht ik al.'],
  held: ['Nieuwe leverancier hier. Nieuwe koning.', 'Eddy wie?', 'Dit is nu Kemal-gebied, vriend.', 'Je bent te laat, spice boy.'],
};
const pick = (a) => a[Math.floor(Math.random() * a.length)];

export function createKroonStraat(deps) {
  const { THREE, scene, player } = deps;
  const fronts = new Map(); let tick = 0, sayCd = 3, M = null, stall0 = null, N = 0;
  const cv = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const crown2d = (g, x, y, r) => { g.beginPath(); g.moveTo(x - r, y + r * 0.6); g.lineTo(x - r * 1.1, y - r * 0.4); g.lineTo(x - r * 0.5, y + r * 0.05); g.lineTo(x, y - r * 0.75); g.lineTo(x + r * 0.5, y + r * 0.05); g.lineTo(x + r * 1.1, y - r * 0.4); g.lineTo(x + r, y + r * 0.6); g.closePath(); g.fill(); };
  function mats() {
    if (M) return M;
    const poster = cv(256, 384, (g) => { // Kemal himself, moustache first
      g.fillStyle = '#5a2468'; g.fillRect(0, 0, 256, 384); g.fillStyle = '#7a3a8c'; for (let i = 0; i < 12; i += 2) { g.beginPath(); g.moveTo(128, 170); g.arc(128, 170, 260, i * Math.PI / 6, (i + 1) * Math.PI / 6); g.closePath(); g.fill(); }
      g.strokeStyle = '#ffd24a'; g.lineWidth = 8; g.strokeRect(6, 6, 244, 372);
      g.fillStyle = '#d8a880'; g.beginPath(); g.ellipse(128, 168, 52, 62, 0, 0, 7); g.fill(); g.fillStyle = '#1a1210'; g.beginPath(); g.ellipse(128, 118, 50, 20, 0, Math.PI, 0); g.fill();
      for (const s of [-1, 1]) { g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(128 + s * 20, 158, 10, 7, 0, 0, 7); g.fill(); g.fillStyle = '#1a1210'; g.beginPath(); g.arc(128 + s * 20, 159, 5, 0, 7); g.fill(); g.fillRect(128 + s * 20 - 13, 142, 26, 6); g.beginPath(); g.ellipse(128 + s * 17, 194, 20, 9, s * 0.25, 0, 7); g.fill(); }
      g.fillStyle = '#ffd24a'; crown2d(g, 128, 82, 36); g.textAlign = 'center'; g.font = '900 31px "Arial Black", Arial'; g.fillText('KRUIDEN', 128, 272); g.fillText('KONING', 128, 303);
      g.fillStyle = '#ffffff'; g.font = '700 21px Arial'; g.fillText('Kemal · Zaandam', 128, 332); g.fillStyle = '#ffd24a'; g.font = 'italic 700 18px Arial'; g.fillText('Er is er maar één.', 128, 359); });
    const stick = cv(256, 256, (g) => { g.fillStyle = '#ffd24a'; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill(); g.fillStyle = '#5a2468'; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.fill(); g.fillStyle = '#ffd24a'; crown2d(g, 128, 84, 44); g.textAlign = 'center'; g.font = '900 46px Arial'; g.fillText('KEMAL', 128, 166); g.font = '700 22px Arial'; g.fillStyle = '#fff'; g.fillText('levert hier', 128, 200); });
    const bord = cv(256, 96, (g) => { g.fillStyle = '#ffd24a'; g.fillRect(0, 0, 256, 96); g.fillStyle = '#5a2468'; g.textAlign = 'center'; g.font = '900 38px "Arial Black", Arial'; g.fillText('GRATIS', 128, 44); g.font = '900 28px "Arial Black", Arial'; g.fillText('PAPRIKA', 128, 78); });
    const flat = (map) => new THREE.MeshLambertMaterial({ map, transparent: true, alphaTest: 0.1 });
    return (M = { poster: flat(poster), stick: flat(stick), bord: flat(bord), pg: new THREE.PlaneGeometry(0.74, 1.1), sg: new THREE.PlaneGeometry(0.62, 0.62), bg: new THREE.PlaneGeometry(1.0, 0.38) });
  }
  function stall() { // a market table under a purple cloth, three crates of paprika
    if (!stall0) { const K = deps.kit(), P = 0x5a2468, G = 0xffd24a; K.box(1.3, 0.72, 0.62, P, 0, 0.4, 0); K.box(1.34, 0.06, 0.66, G, 0, 0.78, 0);
      for (const x of [-0.42, 0, 0.42]) { K.box(0.36, 0.14, 0.44, 0x8a6236, x, 0.88, 0.02); for (let i = 0; i < 4; i++) K.box(0.13, 0.12, 0.14, x === 0 ? 0xe8a820 : 0xc8241a, x - 0.08 + (i % 2) * 0.16, 0.99, -0.09 + (i >> 1) * 0.2, i); }
      stall0 = K.build(); stall0.castShadow = true; }
    const g = new THREE.Group(), s = new THREE.Mesh(stall0.geometry, stall0.material); s.castShadow = true; g.add(s); const b = new THREE.Mesh(mats().bg, mats().bord); b.position.set(0, 0.5, 0.32); g.add(b); return g;
  }
  function build(j) {
    const m = mats(), g = new THREE.Group(); g.position.set(j.x, 0, j.z); scene.add(g);
    const SW = (j.w || 7) * 0.9, x0 = -(SW - 0.6) + 0.95, x1 = -0.7, W = Math.min(5, Math.max(1.2, x1 - x0)); // the window, as in js/imperium.js
    const up = (geo, mat, x, y, off, tilt = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, deps.glassZ(j.x + x, y, j.z) + off); o.rotation.z = tilt; g.add(o); return o; };
    const d = { j, g, i: N++, posters: [up(m.pg, m.poster, x1 - W * 0.86, 1.62, 0.04, 0.03), up(m.pg, m.poster, x1 - W * 0.55, 1.5, 0.045, -0.05), up(m.pg, m.poster, 1.6, 2.35, 0.04, 0.04)], stick: up(m.sg, m.stick, x1 - 0.45, 1.5, 0.05), man: null, stall: null, mode: null };
    return d;
  }
  function man(d) { const p = deps.makePerson(MEN[d.i % MEN.length]); if (p.parent) p.parent.remove(p); d.g.add(p); p.position.set(1.95, 0, 0.35); return p; }

  // ---- his vans: two in the bays near the doors, one on the road
  const vans = []; let drive = null, driveT = 6;
  function van() { const g = vans.length ? vans[0].g.clone(true) : deps.makeKangoo(); g.visible = false; scene.add(g); const s = deps.solid(0, 0, 0, 0); s.off = true; const v = { g, s, at: null }; vans.push(v); return v; }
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

  // what he is in a district: 'push' (his vans are there), 'held' (over 50 went to him), null
  function mode(i) { const k = deps.kroon(); if (!k || !i) return null; const s = k.ensure(); if (!s) return null; if (k.on()) return i === s.tgt ? 'push' : s.s[i] !== undefined && s.s[i] <= k.KR.own ? 'held' : null; return s.pen && s.pen.ids.includes(i) ? 'held' : null; }

  function update(dt) {
    tick -= dt; sayCd -= dt; crowns(dt);
    const P = player.position, k = deps.kroon();
    if (tick <= 0) { tick = 0.5;
      const i = deps.district(), md = mode(i), list = md ? deps.joints() || [] : [], seen = new Set(), stop = !!(k && k.on() && k.ensure().stop > 0), near = [];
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
      if (dd < 5 && sayCd <= 0 && !deps.busy()) { sayCd = 10; deps.say(p, pick(SAY[d.mode] || SAY.held), '#5a2468'); } }
  }
  return { update, mode, get fronts() { return fronts; }, get vans() { return vans; }, get drive() { return drive; }, recrown: () => { crownT = 0; } };
}
