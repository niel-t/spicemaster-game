// The A10's own politie and flitsers (kaping op de A10, slice 3). js/snelpolitie.js brings the Kaasla's and the portofoon, js/polkern.js the
// rules; here is the road they need: metres along and across the van's carriageway of js/ringweg.js, bends and all. And what may call
// them: one flitspaal, flitsbus or patrol car on some trips, never more than one (Tristan 2026-12-07: fewer flitsers), and only where
// there is room to see it coming. Off the A10 they can't follow, so any afrit ends a chase.
// d: { THREE, rw, pol, paal(), bus(), B() }
const ODDS = [['paal', 0.35], ['bus', 0.15], ['patrol', 0.12]], LAW_ODDS = [[['patrol', 0.12]], [['paal', 0.6], ['bus', 0.25], ['patrol', 0.1]]] /* Wet Cameratoezicht won, lost (js/kaaskamer.js) */, ROOM = 700; // what a trip meets if it has ROOM m of A10 in it (Oude Kaaswijk is 450 m down the ring: none)
import { shoveVan } from './botsing.js';
export function createRingPolitie(d) {
  const { THREE, rw, pol } = d, R = rw.state, mod = (s, L) => ((s % L) + L) % L, LANES = [0, 1, 2].map((i) => rw.laneD({ ring: true, lane: i })), VS = LANES[2] + 3.0;
  let roadH = 0; let road = null, s0 = 0, sm = 0, cos = 1, rolled = false, warm = 0, warmed = false, kap = null, far = false; // s0: the van along the road, counted on past the closing point; sm: the same on the road (0..L)
  const van = { s: 0, d: 0, v: 0, w: 0, fwd: true, on: false, kick(w) { const h = roadH + (rw.anchor ? rw.anchor.d : 0); shoveVan(d.B(), -Math.cos(h) * w, Math.sin(h) * w); } }, // (w: across the road, + right; kick: a knock that way)
    brake = [];
  // ---- the traffic as js/polkern.js wants it; the kaping truck and its escort keep driving themselves (js/kaping.js)
  const all = rw.cars.map((c) => ({ half: c.half, truck: c.heavy, get wreck() { return c.r !== road || !c.g.visible; }, get s() { return s0 + rw.ahead(road, sm, c.s); }, set s(x) { if (!c.tgt) c.s = mod(sm + x - s0, road.L); }, get d() { return rw.laneD(c); }, get v() { return c.vv; }, set v(v) { if (!c.tgt) c.vv = v; } }));
  // ---- the flitsers: one of each kind, moved to where this trip has it
  const cams = ['paal', 'bus'].map((kind) => { const g = kind === 'paal' ? d.paal() : d.bus(); g.visible = false; rw.root.add(g); return { kind, g, on: false, half: 3.4, truck: false, get wreck() { return !this.on; }, s: 0, d: 0, get v() { return 0; }, set v(v) {}, seen: false, done: false, dead: false, honked: false }; });
  const flash = new THREE.Mesh(new THREE.PlaneGeometry(26, 12).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, fog: false })); flash.visible = false; rw.root.add(flash);
  all.push(cams[1]); // a Kaasla goes round the flitsbus, or into it
  const place = (g, s, dd, y = 0) => { const a = rw.at(road, mod(s - s0 + sm, road.L)), [x, z] = [a.x - a.tz * dd, a.z + a.tx * dd]; g.position.set(x, a.y + y, z); g.rotation.y = Math.atan2(-a.tz, a.tx); return a; };
  const way = { id: 'a10', parent: rw.root, G: { mid: LANES[1], lw: LANES[1] - LANES[0], vs: VS, limit: rw.A10_MAX, s0: null, ring: true, maxT: 150 }, van: () => van, cars: () => all, place: (u) => { if (road) { place(u.g, u.s, u.d); u.g.rotation.y += u.ry; } }, quietEnd: () => !!kap };
  // where the van is on the A10: on the carriageway it drives, or the one it just left
  function locate() {
    const B = d.B(); if (R.cur && R.cur.kind === 'ring' && R.cur !== road) { if (road) pol.reset(); road = R.cur; sm = R.s; clearCams(); }
    if (!road) return false;
    const [lx, lz] = rw.lOf(B.x, B.z), q = rw.near(road, lx, lz, R.cur === road ? R.i : null, 20), a = rw.at(road, q.s), h = B.h - (rw.anchor ? rw.anchor.d : 0);
    s0 += rw.ahead(road, sm, q.s); sm = q.s; cos = Math.sin(h) * a.tx + Math.cos(h) * a.tz;
    van.on = Math.abs(q.d) < road.hw + 3 && Math.abs(q.y - R.y) < 1.6; van.off = Math.abs(q.d) > road.hw + 4.5 || Math.abs(q.y - R.y) > 1.6; van.s = s0; van.d = q.d; van.v = B.v * cos; roadH = Math.atan2(a.tx, a.tz); van.w = B.v * (Math.cos(h) * a.tx - Math.sin(h) * a.tz) - (B.sl || 0) * cos; van.fwd = cos > 0.5;
    return true;
  }
  // the touches moved him: back into the world
  function giveBack(v0, d1) { const B = d.B(); if (van.s !== s0 || van.d !== d1) { const s1 = mod(sm + van.s - s0, road.L), p = rw.pos(road, s1, van.d), [wx, wz] = rw.wOf(p[0], p[1]); B.x = wx; B.z = wz; if (R.cur === road) { R.s = s1; R.d = van.d; } } if (van.v !== v0 && Math.abs(cos) > 0.3) B.v = van.v / cos; }
  function clearCams() { for (const c of cams) { c.on = false; c.g.visible = false; } flash.visible = false; }
  function put(kind, m) { // a flitser or a patrol car m metres on
    const s = van.s + m; if (kind === 'patrol') { pol.park(s); return s; }
    const c = cams[kind === 'bus' ? 1 : 0]; Object.assign(c, { on: true, s, d: kind === 'bus' ? VS : road.hw + 1.4, seen: false, done: false, dead: false, honked: false }); for (const k of [...c.g.children]) if (k.userData.banana) c.g.remove(k); c.g.visible = true; place(c.g, s, c.d); return s;
  }
  function roll() { // once a trip, the moment the van is on the A10: what stands along the way, if anything
    rolled = true; if (kap || far) return; /* (a trip on to the A4 or the A6 has the strip's own flitsbus and patrol car) */ const T = R.trip, X = T && rw.EXITS.find((q) => q.e === T.exit), sa = X ? rw.afritS(road, X) : null; let D = sa == null ? 3000 : rw.ahead(road, sm, sa); if (D < 0) D += road.L; if (D < ROOM) return;
    let r = Math.random(), kind = null; for (const [k, p] of d.law && d.law() ? LAW_ODDS[d.law() > 0 ? 0 : 1] : ODDS) if (r < p) { kind = k; break; } else r -= p; if (!kind) return;
    for (let i = 0; i < 14; i++) { const m = 380 + Math.random() * (Math.min(D, 3200) - 380 - 160); if (rw.verge(road, mod(sm + m, road.L), 25)) { put(kind, m); return; } } // on the plain verge: not beside an op- or afrit
  }
  // per frame, after js/ringweg.js moved the van. ctx: { damage(n), arrest(fine, stars), info, seen(c), pass(c), kaping: a kaping drives this trip }
  function tick(dt, ctx) {
    kap = ctx.kaping; if (warm > 0) heat();
    if (!locate()) return; const v0 = van.v, d1 = van.d;
    if (!rolled && van.on && R.cur === road) roll();
    for (const c of cams) { if (!c.on) continue; const a = c.s - van.s;
      if (van.on && !c.seen && a > 0 && a < 140) { c.seen = true; ctx.seen(c); }
      if (van.on && !c.done && a < 0) { c.done = true; if (a > -60 && van.fwd) ctx.pass(c); }
      if (c.kind === 'bus' && van.on && Math.abs(a) < c.half + 2.3 && Math.abs(van.d - c.d) < 2) { const over = 2 - Math.abs(van.d - c.d), deep = c.half + 2.3 - Math.abs(a); if (over < deep) van.d = c.d + (Math.sign(van.d - c.d) || -1) * 2; else { const rel = Math.abs(van.v); van.s = c.s - Math.sign(a) * (c.half + 2.3); van.v = 0; if (rel > 3) ctx.hit(rel); } } // it stands on the vluchtstrook, solid
      if (a < -300) { c.on = false; c.g.visible = false; } }
    if (flash.visible) { flash.material.opacity -= dt * 4; if (flash.material.opacity <= 0) flash.visible = false; }
    if (pol.on && van.off && R.cur !== road) pol.end('afrit');
    pol.update(dt, { van, up: !van.on, cars: all, damage: ctx.damage, arrest: ctx.arrest, info: ctx.info });
    if (van.on) giveBack(v0, d1);
    brake.length = 0; for (const u of pol.units) if (u.mode !== 'off' && u.mode !== 'parked') { u.r = road; u.sr = mod(u.s - s0 + sm, road.L); brake.push(u); } R.pol = brake; // the traffic brakes for them (js/ringweg.js)
  }
  const zap = (c) => { place(flash, c.s, LANES[1], 0.08); flash.material.opacity = 0.9; flash.visible = true; };
  // what stands ahead, for the HUD: said 300 m out, so there is time to brake (or to pick a banana)
  function hud() { if (!road || !van.on || pol.on) return ''; const c = cams.find((q) => q.on && !q.done), p = pol.units.find((u) => u.mode === 'parked'), s = c ? c.s : p ? p.s : null; if (s == null) return ''; const m = s - van.s; if (m > 300 || m < 0) return ''; return `<br><span class="cam">${c ? (c.dead ? 'flitsbus: banaan op de lens' : c.kind === 'bus' ? 'FLITSBUS' : 'FLITSPAAL') : 'POLITIE op de vluchtstrook'} · ${Math.round(m / 10) * 10} m · max ${rw.A10_MAX}</span>`; }
  // their materials are only seen once a chase starts; drawn under the road for two frames at the start of the first trip instead, so no
  // shader is compiled (and no frame lost) in the middle of a chase
  function heat() { const on = --warm > 0, [lx, lz] = rw.lOf(d.B().x, d.B().z); for (const g of [...pol.units.map((u) => u.g), ...cams.map((c) => c.g), flash]) { g.traverse((o) => { if (o.isMesh) { if (o.userData.fc === undefined) { o.userData.fc = o.frustumCulled; o.userData.vis = o.visible; } o.frustumCulled = on ? false : o.userData.fc; o.visible = on ? true : o === flash ? false : o.userData.vis; } }); g.position.set(lx, -40, lz); g.visible = on; } if (!on) pol.place(); }
  function start(strip) { far = strip; road = null; rolled = false; clearCams(); R.pol = null; pol.use(way); pol.reset(); if (!warmed) { warmed = true; warm = 3; } }
  function stop() { clearCams(); R.pol = null; road = null; kap = null; }
  return { start, stop, tick, hud, zap, put: (k, m = 250) => (road ? put(k, m) : 'not on the A10 yet'), get cams() { return cams.filter((c) => c.on); }, get van() { return van; }, get road() { return road; },
    // Eddy's banana (js/rit.js): how far ahead and to the right of the van its lens is, and where on the bus a point of the world is
    lens: (c) => { const [x, z] = busAt(c, -2.3, 0.3); return rw.wOf(x, z); }, onBus: (c, x, z) => { const [lx, lz] = rw.lOf(x, z), r = c.g.rotation.y, dx = lx - c.g.position.x, dz = lz - c.g.position.z; return [dx * Math.cos(r) - dz * Math.sin(r), dx * Math.sin(r) + dz * Math.cos(r)]; } };
  function busAt(c, x, z) { const r = c.g.rotation.y, C = Math.cos(r), S = Math.sin(r); return [c.g.position.x + x * C + z * S, c.g.position.z - x * S + z * C]; }
}
