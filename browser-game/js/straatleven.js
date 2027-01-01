// Life on the new streets (Tristan 2026-11-26): cars that drive and people who walk on the Komijnstraat and in the
// other districts. A small pool that follows Eddy: whatever falls far behind him is put down again ahead, on one of
// the streets near him, so every street he turns into has traffic without one extra car in memory.
//
// set(streets | null): streets = [{ x0, x1, lanes: [z westbound, z eastbound], walks: [z north pavement, z south pavement],
//   rings?: [{ x, z }] rotondes on this street (js/rotonde.js), ring?: { car, walk, L, Lw, southTurn } radii round the island and swerve lengths }
// At a rotonde the cars swerve round the island (anticlockwise) and slow down; walkers on the plein side follow the pavement
// ring, walkers on the other side cross the side street on the zebra, or turn back where there is no room (southTurn).
// deps: THREE, scene, player, makeCar(opts), passerBy(seed), animate(person, speed, dt), solid(x0, x1, z0, z1),
//       eddy() -> { x, z, r } (Eddy, or the vehicle he is in), low, bubble() (an anchor for a speech balloon),
//       say(anchor, text, col), personSay(p, text, col), beep(f, dur, type, vol)
// (2026-12-05) the drivers react to Eddy (js/verkeer.js): they brake when he cuts across or comes the wrong way, honk when
// he blocks them and get angrier the longer it takes, steer round a van that isn't moving through the other lane when it
// is free, answer his claxon and stop to gawk at a crash. honked(E) and crashed(x, z) are called by main.js.
// (2026-12-25) guest(g): a car of somebody else's that drives along with the rest (the scan car, js/scanauto.js). It is never
// dropped by itself: enter(c, x, z) puts it on the street nearest z, on its way to x; c.vmax is its speed, c.hold stops it.

// (2026-12-06 rotonde revamp) giving way the Dutch way: a car coming up to a rotonde stops at the haaientanden for a walker on
// the zebra, for a cyclist on the red fietspad ring (they have right of way), and for whoever is already on the ring coming
// from its left (Eddy's van included). Walkers on the far pavement cross the arm on the zebra, waiting for a car that is too
// close to stop. A couple of cyclists (deps.ringBike, not on phones) ride in along an arm, round the fietspad and out again.
import { bend, ARM, armPoint, armLocal, ZEBRA_U } from './rotonde.js';
import { LINES, pick, aiHorn, conflict, near } from './verkeer.js';
import { trafficCar, repaint } from './carmix.js'; // (2026-12-09) models and colours from one Dutch mix, a new colour each time a car comes back

export function createStraatLeven(deps) {
  const { player } = deps;
  const cars = [], folk = [], pools = {}, cpools = {}; let quarter = null; // (2026-12-06) a quarter with its own street wardrobe (De Zandwijk) gets its own walkers, swapped in place of the usual ones
  let streets = null, built = false, seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  function build() {
    built = true;
    for (let i = 0; i < (deps.low ? 3 : 6); i++) { const g = trafficCar(deps.makeCar, rnd, 'wijk', { noFancy: i !== 4 }); g.visible = false; deps.scene.add(g); const c = { g, half: g.userData.half || 2.2, hw: (g.userData.width || 1.7) / 2 + 0.03, v: 0, dir: 1, s: null, sol: Object.assign(deps.solid(0, 0, 0, 0), { off: true }), on: false, off: 0, offT: 0, hz: 0.88 + (i % 5) * 0.06, R: fresh() };
      if (deps.bubble) { c.bub = deps.bubble(); g.add(c.bub); c.bub.position.set(0, 2.6, 0); } cars.push(c); }
    for (let i = 0; i < (deps.low ? 5 : 12); i++) { const police = i === 2; const p = deps.passerBy(140 + i * 3, police ? { police: true } : undefined); p.visible = false; folk.push({ p, v: police ? 1.0 : 1.0 + (i % 4) * 0.14, dir: 1, s: null, on: false, wait: 0, police }); } // one agent te voet on the district streets (js/ramming.js)
    cars.push(...guests);
  }
  const guests = [];
  function guest(g) { const c = { g, guest: true, half: g.userData.half || 2, hw: (g.userData.width || 1.7) / 2 + 0.03, v: 0, dir: 1, s: null, sol: Object.assign(deps.solid(0, 0, 0, 0), { off: true }), on: false, off: 0, offT: 0, hz: 1.1, vmax: 5, hold: false, bub: g.userData.bubble || null, R: fresh() }; guests.push(c); if (built) cars.push(c); return c; }
  function enter(c, x, z) { // drive to (x, z) from out of sight; false when there is no room or no street there
    if (!streets || !built) return false;
    const mid = (s) => (s.lanes[0] + s.lanes[1]) / 2, s = streets.filter((q) => x > q.x0 && x < q.x1).sort((a, b) => Math.abs(mid(a) - z) - Math.abs(mid(b) - z))[0]; if (!s || Math.abs(mid(s) - z) > 11) return false;
    const px = player.position.x, side = z < mid(s) ? -1 : 1, first = side < 0 ? -1 : 1; // the lane next to that kerb first (lanes[0] runs west), then the other one
    for (const dir of [first, -first]) for (const far of [62, 50, 74, 40]) { const x1 = x - dir * far; if (x1 < s.x0 + 4 || x1 > s.x1 - 4 || Math.abs(x1 - px) < 36 || Math.abs(x1 - px) > 96) continue;
      if (cars.some((o) => o !== c && o.on && o.s === s && o.dir === dir && Math.abs(o.g.position.x - x1) < 12)) continue;
      if (s.free && !s.free(x1 - 6, x1 + 6)) continue;
      c.s = s; c.dir = dir; c.on = true; c.z0 = s.lanes[dir > 0 ? 1 : 0]; c.g.position.set(x1, 0, c.z0); c.g.rotation.set(0, dir > 0 ? 0 : Math.PI, 0); c.g.visible = true; c.v = c.vmax; c.off = 0; c.hold = false; c.progX = undefined; c.stuckT = 0; c.R = fresh(); return true; }
    return false;
  }
  // a car that comes in through the gate off the stadsroute (js/ringweg.js intoStreet): on from where it is, at the speed it has
  function join(c, x, z, v, G) { if (!streets || !built) return false; const s = streets.filter((q) => Math.abs((q.lanes[0] + q.lanes[1]) / 2 - G.z) < 8).sort((a, b) => a.x0 - b.x0)[0]; if (!s) return false;
    c.s = s; c.dir = 1; c.on = true; c.z0 = s.lanes[1]; c.off = z - c.z0; c.g.position.set(x, 0, z); c.g.rotation.set(0, 0, 0); c.g.visible = true; c.v = v; c.vmax = 7.5; c.hold = false; c.shoved = null; c.progX = undefined; c.stuckT = 0; c.R = fresh(); return true; }
  // (2027-01-01) out through the gate while somebody is looking: the stadsroute takes the car (js/ringweg.js takeOut) and it is ours again once the mist has it
  function gone(c) { const p = c.g.position, G = deps.gate ? deps.gate() : null; if (!G || !deps.ontoRoad || c.dir > 0 || c.guest || c.shoved || Math.abs(c.z0 - G.z) > 8 || p.x > G.x - 4 || !seen(p.x, p.z)) return false;
    if (!deps.ontoRoad(c.g, c.half, p.x, p.z, c.v, (x, z, v) => { const S = deps.gate && deps.gate(); deps.scene.add(c.g); c.g.rotation.set(0, 0, 0); c.g.scale.setScalar(1); c.out = false; hide(c, true); if (c.swap) { wear(c, c.swap); c.swap = null; } else if (x !== undefined && S) join(c, x, z, v, S); })) return false;
    c.on = false; c.out = true; c.sol.off = true; return true; }
  const bikes = [];
  function buildBikes() { if (bikes.built) return; bikes.built = true; if (!deps.ringBike || deps.low) return;
    for (let i = 0; i < 2; i++) { const g = deps.ringBike(i); g.visible = false; bikes.push({ g, on: false, wait: 1 + i * 4, v: 0, vmax: 3.6 + i * 0.5, len: g.userData.len || 0.9 }); } }
  const fresh = () => ({ blockT: 0, honkT: 0, hornT: 0, sayT: 0, tier: 0, warnT: 0, nmT: 0, rubber: 0, hurry: 0, swerve: null, wait: 0 });
  const shout = (c, list, col = '#e8a33d') => { if (c.bub && deps.say && c.R.sayT <= 0) { deps.say(c.bub, pick(list), col); c.R.sayT = 2.4; } };
  const toot = (c, long, why = 'block') => { const E = deps.eddy(); return aiHorn(deps.beep, Math.hypot(c.g.position.x - E.x, c.g.position.z - E.z), long, c.hz, why); };
  // where the life is centred: on Eddy, or while he is still on the stadsroute on the first stretch past the gate
  const hub = { x: 0, z: 0 }, centre = () => { const S = deps.seam && deps.seam(), p = player.position; hub.x = S ? Math.max(p.x, S.x + 70) : p.x; hub.z = S ? S.z : p.z; return hub; };
  const seen = (x, z) => !!(deps.seen && deps.seen(x, z));
  const outGate = (c, p, E) => { const G = deps.gate ? deps.gate() : null; if (!G || Math.abs(c.z0 - G.z) > 8 || p.x < G.x - 34) return false; return c.dir > 0 ? true /* just in */ : Math.abs(p.x - E.x) < 110 && seen(p.x, p.z); }; // out through the gate while Eddy is watching: it drives on down the stadsroute instead of vanishing beside him
  function drop(e, isCar, anywhere) { // put it down on a street near Eddy, out of sight if it can be
    const { x: px, z: pz } = centre();
    if (streets.cap) { const L = isCar ? cars : folk, n = isCar ? streets.cap.cars : streets.cap.folk; let on = 0; for (const o of L) if (o !== e && o.on && !o.guest) on++; if (on >= n) { hide(e, isCar); return; } } // a town that wants fewer (js/wijk.js streets(): Almere)
    const near = streets.filter((s) => Math.abs((s.lanes[0] + s.lanes[1]) / 2 - pz) < 60), s = (near.length ? near : streets)[Math.floor(rnd() * (near.length || streets.length))];
    e.dir = rnd() < 0.5 ? 1 : -1;
    let x = anywhere ? px + (rnd() * 2 - 1) * 70 : px - e.dir * (46 + rnd() * 30); // ahead of the screen edge it will come in from
    if (x < s.x0 + 4 || x > s.x1 - 4) { x = px + e.dir * (46 + rnd() * 30); if (x < s.x0 + 4 || x > s.x1 - 4) { hide(e, isCar); return; } }
    if (isCar && !anywhere && seen(x, s.lanes[0])) { x = px + Math.sign(x - px) * (112 + rnd() * 30); if (x < s.x0 + 4 || x > s.x1 - 4) { hide(e, isCar); return; } } // the low camera at the wheel looks down the street: out in the haze then
    if (Math.abs(x - px) < 22 && Math.abs((s.lanes[0] + s.lanes[1]) / 2 - pz) < 18) { hide(e, isCar); return; } // never pop up in view
    e.s = s; e.on = true;
    if (isCar) { if (cars.some((c) => c !== e && c.on && c.s === s && c.dir === e.dir && Math.abs(c.g.position.x - x) < 14)) { hide(e, true); return; }
      e.z0 = s.lanes[e.dir > 0 ? 1 : 0]; e.g.position.set(x, 0, e.z0); e.g.rotation.y = e.dir > 0 ? 0 : Math.PI; repaint(e.g, rnd); e.g.visible = true; e.v = 6; e.off = 0; e.offT = 0; e.R = fresh(); }
    else { e.z0 = s.walks[rnd() < 0.5 ? 0 : 1] + (rnd() - 0.5) * 0.7; if (s.rings && s.ring && s.rings.some((r) => Math.abs(x - r.x) < s.ring.Lw)) { hide(e, false); return; } e.p.position.set(x, 0, e.z0); e.p.rotation.y = e.dir > 0 ? Math.PI / 2 : -Math.PI / 2; e.p.visible = true; }
  }
  // a ring cyclist's path: in along arm A on its incoming side, anticlockwise round the fietspad, out along arm B
  function bikePath(b, s, r) {
    const D = s.ring.D, R = (D.rb + D.rf) / 2, arms = ['e', 'w', 's'], hwOf = (a) => (a === 's' ? D.hwS : D.hw) - 0.45, OUT = 26;
    const ins = arms.filter((a) => { const [x, z] = armPoint(r, a, OUT, hwOf(a)); return Math.hypot(x - player.position.x, z - player.position.z) > 24; });
    if (!ins.length) return false;
    const A = ins[Math.floor(rnd() * ins.length)], B = arms.filter((a) => a !== A)[Math.floor(rnd() * 2)], VA = hwOf(A), VB = hwOf(B);
    const t0 = ARM[A] + Math.asin(VA / R); let t1 = ARM[B] - Math.asin(VB / R); while (t1 <= t0 + 0.2) t1 += Math.PI * 2;
    const uA = Math.sqrt(R * R - VA * VA), uB = Math.sqrt(R * R - VB * VB), L1 = OUT - uA, La = R * (t1 - t0);
    b.path = { r, A, B, VA, VB, R, t0, uB, L1, La, end: L1 + La + OUT - uB }; b.sp = 0; b.s = s; return true;
  }
  function bikeAt(b, sp) { const P = b.path;
    if (sp < P.L1) { const [x, z] = armPoint(P.r, P.A, P.L1 + Math.sqrt(P.R * P.R - P.VA * P.VA) - sp, P.VA); return [x, z, ARM[P.A] + Math.PI]; }
    if (sp < P.L1 + P.La) { const t = P.t0 + (sp - P.L1) / P.R; return [P.r.x + Math.cos(t) * P.R, P.r.z - Math.sin(t) * P.R, t + Math.PI / 2]; }
    const [x, z] = armPoint(P.r, P.B, P.uB + sp - P.L1 - P.La, -P.VB); return [x, z, ARM[P.B]]; }
  function updateBikes(dt) {
    buildBikes(); if (!bikes.length) return;
    const px = player.position.x, pz = player.position.z;
    for (const b of bikes) {
      if (!b.on) { b.wait -= dt; if (b.wait > 0) continue; b.wait = 2 + rnd() * 5;
        let best = null, bd = 55; for (const s of streets) if (s.rings && s.ring && s.ring.D) for (const r of s.rings) { const d = Math.hypot(r.x - px, r.z - pz); if (d < bd && !bikes.some((o) => o.on && o.path.r === r && o.sp < 12)) { bd = d; best = [s, r]; } }
        if (!best || !bikePath(b, best[0], best[1])) continue; b.on = true; b.v = b.vmax; b.g.visible = true; }
      const [x0, z0, h0] = bikeAt(b, b.sp), hx = Math.cos(h0), hz = -Math.sin(h0), E = deps.eddy();
      const dE = (E.x - x0) * hx + (E.z - z0) * hz; let blocked = dE > 0 && dE < b.len + 1.4 + E.r && Math.abs((E.x - x0) * hz - (E.z - z0) * hx) < 0.7 + E.r;
      if (blocked) { b.held = (b.held || 0) + dt; if (b.held > 4) { blocked = false; } } else b.held = 0; // (ring and wait a moment, then squeeze past)
      b.v += ((blocked ? 0 : b.vmax) - b.v) * Math.min(1, dt * (blocked ? 8 : 1.5)); b.sp += b.v * dt;
      const [x, z, h] = bikeAt(b, b.sp); b.g.position.set(x, 0, z); b.g.rotation.y = h; if (deps.pedal) deps.pedal(b.g, b.v, dt);
      if (b.sp > b.path.end && (Math.hypot(x - px, z - pz) > 27 || b.sp > b.path.end + 40)) { b.on = false; b.g.visible = false; }
    }
  }
  // how far car c may still roll before it has to give way at the rotonde ahead (Infinity: nothing to give way to)
  function giveWay(c, p) { return Math.min(redLight(c, p), ringWay(c, p)); }
  // (2026-12-07) a verkeerslicht ahead (js/stoplicht.js): stop at the line on red, and on amber unless it is too late to stop
  function redLight(c, p) {
    const L = c.s.lights; if (!L) return Infinity;
    const r = L.list.find((q) => { const d = (q.x - p.x) * c.dir; return d > 0 && d < L.stop + 40; }); if (!r) return Infinity;
    const ph = L.phase(); if (ph === 'green') return Infinity;
    const uF = Math.abs(r.x - p.x) - c.half; if (uF < L.stop - 0.6) return Infinity; // over the line already: drive on
    if (ph === 'amber' && uF - L.stop < Math.max(3, c.v * c.v / 8)) return Infinity; // too close to brake for amber
    return uF - L.stop + 1.5;
  }
  function ringWay(c, p) {
    const S = c.s; if (!S.rings || !S.ring || !S.ring.D) return Infinity;
    const D = S.ring.D, r = S.rings.find((q) => { const d = (q.x - p.x) * c.dir; return d > 0 && d < D.rw + 16; }); if (!r) return Infinity;
    const arm = c.dir > 0 ? 'w' : 'e', hw = D.hw, uF = Math.abs(r.x - p.x) - c.half, E = deps.eddy(); let g = Infinity;
    const at = (stopU) => { if (uF > stopU - 0.4) g = Math.min(g, uF - stopU + 1.5); };
    for (const b of bikes) if (b.on && b.path.r === r) { const [u, v] = armLocal(r, arm, b.g.position.x, b.g.position.z); if (u > D.ro - 0.8 && u < D.rf + 1.4 && Math.abs(v) < hw + 1.8) at(D.rf + 0.45); }
    for (const f of folk) if (f.on && f.cross && f.cross.r === r && f.cross.arm === arm) at(D.rf + ZEBRA_U + 1.3);
    { const [u, v] = armLocal(r, arm, E.x, E.z); if (!E.car && Math.abs(u - D.rf - ZEBRA_U) < 1.5 && Math.abs(v) < hw + 0.8) at(D.rf + ZEBRA_U + 1.3); }
    // already on the ring and coming round from the left: a car, Eddy's van, Eddy himself on the tarmac
    const onRing = (x, z, mv) => { const dx = x - r.x, dz = z - r.z, d = Math.hypot(dx, dz); if (d < D.ra || d > D.ro + 0.3 || !mv) return false; const t = Math.atan2(-dz, dx), w = Math.atan2(Math.sin(t - ARM[arm]), Math.cos(t - ARM[arm])); return w > -1.3 && w < 0.35; };
    if (onRing(E.x, E.z, !E.car || Math.abs(E.v || 0) > 0.5)) at(D.ro + 0.6);
    for (const o of cars) if (o !== c && o.on && o.s === S && onRing(o.g.position.x, o.g.position.z, o.v > 0.5)) at(D.ro + 0.6);
    return g;
  }
  function hide(e, isCar) { e.on = false; e.wait = 0.6 + rnd() * 2; if (isCar) { e.g.visible = false; e.sol.off = true; e.progX = undefined; } else { e.p.visible = false; if (e.p.userData.walkBack) e.p.userData.walkBack(); } }
  // the walkers of quarter q: deps.quarterFolk(q, i) makes one, or null when the quarter has no wardrobe of its own
  function dress(q) {
    if (!pools.base) pools.base = folk.filter((f) => !f.police).map((f) => f.p);
    if (!q || !deps.quarterFolk) return pools.base;
    if (!pools[q]) { const ps = []; for (let i = 0; i < pools.base.length; i++) { const p = deps.quarterFolk(q, i); if (p) { p.visible = false; deps.scene.add(p); } ps.push(p || pools.base[i]); } pools[q] = ps; } // (null: one of the usual walkers mixes in)
    return pools[q];
  }
  // the same for the cars: deps.quarterCar(q, i) gives a car of the quarter's own, or null to keep the usual one
  function fleet(q) {
    if (!cpools.base) cpools.base = cars.filter((c) => !c.guest).map((c) => c.g);
    if (!q || !deps.quarterCar) return cpools.base;
    if (!cpools[q]) cpools[q] = cpools.base.map((g0, i) => { const g = deps.quarterCar(q, i); if (!g) return g0; g.visible = false; deps.scene.add(g); return g; });
    return cpools[q];
  }
  function wear(c, g) { c.g.visible = false; g.visible = false; c.g = g; c.half = g.userData.half || 2.2; c.hw = (g.userData.width || 1.7) / 2 + 0.03; if (c.bub) { g.add(c.bub); c.bub.position.set(0, 2.6, 0); } }
  function set(list) {
    if (list === streets || (list && streets && list.length === streets.length && list[0].x0 === streets[0].x0 && list[0].lanes[0] === streets[0].lanes[0])) return;
    streets = list && list.length ? list : null;
    if (!built) { if (!streets) return; build(); }
    for (const c of cars) if (!c.out) hide(c, true); for (const f of folk) hide(f, false);
    const q = streets && streets.quarter && deps.quarterFolk ? streets.quarter : null;
    if (q !== quarter) { const ps = dress(q); let k = 0; for (const f of folk) if (!f.police) { f.p.visible = false; f.p = ps[k++]; }
      const gs = fleet(q); cars.forEach((c, i) => { const g = gs[i]; if (c.out) { c.swap = g === c.g ? null : g; return; } /* (still out on the stadsroute: when it is back) */ if (c.guest || g === c.g) return; wear(c, g); });
      quarter = q; }
    if (streets) { for (const c of cars) if (!c.guest && !c.out) drop(c, true, true); for (const f of folk) drop(f, false, true); }
  }
  function update(dt) {
    if (!streets || !built) return;
    updateBikes(dt);
    const E = deps.eddy(), { x: px, z: pz } = centre(), BL = deps.blockers ? deps.blockers() : []; // BL: cars standing in the road (main.js roadCars)
    for (const c of cars) {
      if (!c.on) { if (c.guest || c.out) continue; c.wait = (c.wait || 0) - dt; if (c.wait <= 0) drop(c, true); continue; }
      const p = c.g.position, R = c.R; R.sayT -= dt; R.honkT -= dt; R.hornT -= dt; R.warnT -= dt; R.nmT -= dt; R.rubber -= dt; R.hurry -= dt;
      // brake for Eddy (on foot or at the wheel), for the car in front, and for one coming the other way in our lane (a car
      // steering round something); who holds us up decides whether we honk at Eddy
      let gap = 1e9, byE = false, still = null; const dE = (E.x - p.x) * c.dir;
      if (!E.car && dE > 0 && Math.abs(E.z - p.z) < 1.3 + E.r) { gap = dE - c.half - E.r; byE = true; if (Math.abs(E.v || 0) < 0.5) still = { x: E.x, ex: E.r, eddy: true }; }
      for (const o of cars) if (o !== c && o.on && o.s === c.s && (o.dir === c.dir ? Math.abs(o.g.position.z - p.z) < c.hw + o.hw : Math.abs(o.g.position.z - p.z) < c.hw + o.hw - 0.2)) { const d = (o.g.position.x - p.x) * c.dir; if (d > 0 && d - c.half - o.half < gap) { gap = d - c.half - o.half; byE = false; still = null; } }
      for (const b of BL) if (Math.abs(b.z - p.z) < b.ez + c.hw) { const d = (b.x - p.x) * c.dir - c.half - b.ex; if (d > -1.5 && d < gap) { gap = d; byE = !!b.eddy || !!(b.v && b.v.own); still = b.eddy && Math.abs(E.v || 0) > 0.5 ? null : { x: b.x, ex: b.ex, eddy: !!b.eddy, own: !!(b.v && b.v.own) }; } } // never through a car
      const cf = conflict(E, p.x, p.z, c.dir, c.v, c.half, c.hw); // Eddy pulling out across us, or coming the wrong way
      if (cf.d < Infinity) { gap = Math.min(gap, cf.d - c.half - 2.5); if (R.warnT <= 0) { R.warnT = 3; if (cf.ghost || cf.d < 10) toot(c, cf.ghost, cf.ghost ? 'near' : 'cut'); shout(c, cf.ghost ? LINES.ghost : LINES.cut); } }
      // a near miss: Eddy's van flashing past a hand's width away
      if (E.car && Math.abs(E.v) > 7 && R.nmT <= 0 && Math.abs(E.x - p.x) < c.half + 2.6 && Math.abs(E.z - p.z) < c.hw + 1.45 && Math.abs(E.z - p.z) > c.hw + 0.6) { R.nmT = 6; toot(c, false, 'near'); shout(c, LINES.nearMiss); }
      const B = c.s.rings && c.s.ring ? bend(c.s.rings, p.x + c.dir * 4, c.z0, c.s.ring.car, c.s.ring.L) : null, top = Math.min(c.vmax ?? 7.5, B ? 4.6 : 7.5); // slow into the rotonde
      { const gw = c.shoved ? Infinity : giveWay(c, p); if (gw < gap) { gap = gw; byE = false; still = null; } } // and give way where the rules say so
      // held up: a short toot after a moment, then louder and ruder the longer it lasts (a stopped Eddy, his van in the road)
      if (byE && gap < 3.5 && c.v < 1.2 && !c.shoved) {
        R.blockT += dt;
        if (R.blockT > 5 && R.hornT <= 0 && toot(c, R.blockT > 11)) R.hornT = 12 + Math.random() * 6; // the horn only after a long wait, then rarely
        if (R.honkT <= 0 && R.blockT > 1.2) { const t = R.blockT < 4 ? 0 : R.blockT < 9 ? 1 : 2; R.honkT = 3.5 + Math.random() * 2; shout(c, t === 0 ? LINES.wait : t === 1 ? LINES.angry : LINES.furious, t === 2 ? '#e0402a' : '#e8a33d'); }
      } else if (gap > 6) R.blockT = Math.max(0, R.blockT - dt * 2);
      // something that is not going anywhere: steer round it through the other lane once that is clear (not at a rotonde)
      if (!R.swerve && still && gap < 4 && c.v < 1 && !B && !c.shoved) {
        R.wait += dt;
        if (R.wait > (still.eddy && !still.own ? 3.2 : 1.8)) {
          const oz = c.s.pass ? c.s.pass[c.dir > 0 ? 1 : 0] : c.s.lanes[c.dir > 0 ? 0 : 1] - c.z0; let clear = !c.s.free || c.s.free(p.x - 26, p.x + 26); // (2026-12-25) in a street with trams: over the tram bed, when no tram is near (js/tram.js)
          for (const o of cars) if (o !== c && o.on && o.s === c.s && o.dir !== c.dir) { const d = (o.g.position.x - p.x) * c.dir; if (d > -6 && d < 16 + o.v * 4.5) clear = false; }
          for (const b of BL) if (Math.abs(b.x - still.x) > 0.5 && Math.abs(b.z - (c.z0 + oz)) < b.ez + c.hw) { const d = (b.x - p.x) * c.dir; if (d > -4 && d < gap + 2 * (still.ex + c.half) + 6) clear = false; } // (D1) and nothing standing in the way over there
          if (clear && Math.abs(E.z - (c.z0 + oz)) > 1.6 + E.r || clear && Math.abs((E.x - p.x) * c.dir) > 14 + Math.abs(E.v || 0) * 4.5) { R.swerve = { oz, bx: still.x, ex: still.ex, past: still.x + c.dir * (still.ex + c.half + 2.5) }; R.wait = 0; shout(c, LINES.swerve); }
        }
      } else if (!still) R.wait = 0;
      if (R.swerve && (p.x - R.swerve.past) * c.dir > 0) R.swerve = null;
      const offT = R.swerve ? R.swerve.oz : 0, dOff = offT - c.off; c.off += Math.sign(dOff) * Math.min(Math.abs(dOff), dt * 1.9);
      let onc = 1e9; if (R.swerve) { gap = 1e9; byE = false; // round it: only what is in the other lane counts now
        for (const o of cars) if (o !== c && o.on && o.s === c.s && Math.abs(o.g.position.z - (c.z0 + c.off)) < c.hw + o.hw) { const d = (o.g.position.x - p.x) * c.dir; if (d > 0) { gap = Math.min(gap, d - c.half - o.half); if (o.dir !== c.dir) onc = Math.min(onc, d - c.half - o.half); } }
        if (!E.car && dE > 0 && Math.abs(E.z - (c.z0 + c.off)) < 1.1 + E.r) gap = Math.min(gap, dE - c.half - E.r);
        for (const b of BL) if (Math.abs(b.x - R.swerve.bx) > 0.5 && Math.abs(b.z - (c.z0 + c.off)) < b.ez + c.hw) { const d = (b.x - p.x) * c.dir - c.half - b.ex; if (d > -1.5) { gap = Math.min(gap, d); onc = Math.min(onc, d); } } }
      if (R.swerve && onc < 3 && (R.swerve.bx - p.x) * c.dir - c.half - R.swerve.ex > -0.3) { R.swerve = null; R.wait = -2.5; } // (playtest 2026-12-10 D1) one coming the other way (Eddy's van too) or a car in the road before we are alongside: back into our lane and let it by, not nose to nose for good
      let want = c.shoved || gap < 1.5 ? 0 : gap < 9 ? Math.min(top, gap * 0.9) : top;
      if (R.swerve && Math.abs(dOff) > 0.4) want = Math.min(want, 2.2); // ease out round it, not full speed sideways
      if (R.rubber > 0) want = Math.min(want, 1.2); // gawking at a crash
      if (R.hurry > 0 && gap > 4) want = Math.max(want, Math.min(B ? 6 : 11, top + 3)); // Eddy honked: "jaha, ik ga al"
      if (E.car && gap >= 9 && !c.shoved && -dE > 0 && -dE < 18 && Math.abs(E.z - p.z) < 1.7 && Math.sin(E.h) * c.dir > 0.7) { want = Math.max(want, Math.min(B ? 7 : 15, Math.abs(E.v) + 2)); c.hurry = 1; } else c.hurry = 0; if (c.hold) want = 0; // Eddy's van on our bumper (playtest 2026-11-30): speed up, don't get shoved down the street
      { const v0 = c.v; c.v += (want - c.v) * Math.min(1, dt * (want < c.v ? (cf.d < Infinity ? 9 : 5) : c.hurry || R.hurry > 0 ? 3.5 : 1.6)); const a = (c.v - v0) / Math.max(dt, 1e-3); c.pitch = (c.pitch || 0) + (Math.max(-0.06, Math.min(0.03, a * 0.005)) - (c.pitch || 0)) * Math.min(1, dt * 8); }
      p.x += c.dir * c.v * dt;
      // (playtest 2026-12-10 D1) the safety net: 12 s without getting anywhere and out of sight (40 s in sight, unless it is waiting for Eddy): gone, and put down again elsewhere
      if (c.progX === undefined || c.shoved || c.hold || Math.abs(p.x - c.progX) > 1.5) { c.progX = p.x; c.stuckT = 0; } else c.stuckT += dt;
      if (c.stuckT > 12 && (Math.hypot(p.x - px, p.z - pz) > 40 || (c.stuckT > 40 && !byE))) { hide(c, true); continue; }
      if (!c.shoved) { const b = c.s.rings && c.s.ring ? bend(c.s.rings, p.x, c.z0, c.s.ring.car, c.s.ring.L) : null, lat = Math.abs(dOff) > 0.02 && c.v > 0.3 ? Math.sign(dOff) * Math.min(1.9, Math.abs(dOff) * 4) : 0;
        p.z = (b ? b.z : c.z0) + c.off; c.g.rotation.y = Math.atan2(-(b ? b.slope : 0) * c.dir, c.dir) - c.dir * Math.atan2(lat, Math.max(c.v, 1.5)); c.g.rotation.z = c.pitch || 0; c.g.rotation.x = (b ? b.slope : 0) * 0.04; } // the body dips on the brakes, leans into the rotonde, and noses out round a stopped van
      if (!c.shoved) Object.assign(c.sol, { minx: p.x - c.half, maxx: p.x + c.half, minz: p.z - c.hw, maxz: p.z + c.hw, off: false }); // its own width (2026-11-30). (rammed: js/ramming.js moves its box)
      if (gone(c)) continue;
      if ((p.x < (c.s.cx0 ?? c.s.x0) && !outGate(c, p, E)) || p.x > (c.s.cx1 ?? c.s.x1) || Math.abs(p.x - px) > 100 && (Math.abs(p.x - px) > 165 || !seen(p.x, p.z)) || Math.abs(p.z - pz) > 95) hide(c, true);
    }
    for (const f of folk) {
      if (!f.on) { f.wait = (f.wait || 0) - dt; if (f.wait <= 0) drop(f, false); continue; }
      if (f.p.userData.down > 0 || f.p.userData.chasing) { if (Math.abs(f.p.position.x - px) > 100 || Math.abs(f.p.position.z - pz) > 95) hide(f, false); continue; } // knocked over, or a cop running after Eddy (js/ramming.js)
      const p = f.p.position, dE = (E.x - p.x) * f.dir, blocked = dE > 0 && dE < 1.1 + E.r && Math.abs(E.z - p.z) < 0.7 + E.r;
      if (f.startle > 0) { f.startle -= dt; deps.animate(f.p, 0, dt); continue; } // a claxon right next to them, a crash: they stop and stare
      if (f.cross) { // on the zebra: wait at the kerb while a car is too close to stop, then walk straight across
        const C = f.cross; if (!C.go) { C.go = !cars.some((o) => { if (!o.on || o.s !== f.s) return false; const d = (C.x - o.g.position.x) * o.dir - o.half; return d > -1.5 && (d < 0.6 || (o.v > 0.8 && d < 3 + o.v * 0.9)); }); /* (a car already stopped for them is no reason to wait) */
          if (C.go && E.car) { const ex = (E.v || 0) * Math.sin(E.h || 0), d = (C.x - E.x) * Math.sign(ex) - 2.6; if (Math.abs(ex) > 0.8 && Math.abs(E.z - (f.s.lanes[0] + f.s.lanes[1]) / 2) < 6 && d > -1.5 && d < 3 + Math.abs(ex) * 0.9) C.go = false; } // (2026-12-09) and for Eddy's van too: they used to step out in front of it
          if (!C.go) { deps.animate(f.p, 0, dt); C.t += dt; if (C.t < 9) continue; C.go = true; } }
        const dz = C.z1 - p.z, st = Math.min(Math.abs(dz), f.v * dt); p.z += Math.sign(dz) * st; p.x += (C.x - p.x) * Math.min(1, dt * 4); f.p.rotation.y = dz < 0 ? Math.PI : 0; deps.animate(f.p, f.v, dt);
        if (Math.abs(dz) < 0.05) { f.z0 = C.zL; f.cross = null; f.crossed = C.r; f.p.rotation.y = f.dir > 0 ? Math.PI / 2 : -Math.PI / 2; } continue; }
      const v = blocked ? 0 : f.v; p.x += f.dir * v * dt; deps.animate(f.p, v, dt);
      if (f.s.rings && f.s.ring && f.s.ring.D && !f.police) { // reaching the zebra on an arm: cross to the other pavement (always from the cut-off south side, now and then from the north)
        const R = f.s.ring, D = R.D, mid = (f.s.lanes[0] + f.s.lanes[1]) / 2, south = f.z0 > mid;
        if (f.crossed && Math.abs(p.x - f.crossed.x) > 22) f.crossed = null;
        for (const r of f.s.rings) { const xz = r.x - f.dir * (D.rf + ZEBRA_U); if (f.crossed === r || (xz - p.x) * f.dir > 0 || (xz - p.x) * f.dir < -0.6) continue;
          f.crossed = r; if (!(south ? (R.southTurn ? f.willCross === r : rnd() < 0.6) : !R.southTurn && rnd() < 0.3)) break;
          const zL = f.s.walks[south ? 0 : 1], b = bend(f.s.rings, xz, zL, R.walk, R.Lw);
          f.cross = { r, arm: f.dir > 0 ? 'w' : 'e', x: xz, z1: b ? b.z : zL, zL, go: false, t: 0 }; break; }
        if (f.cross) continue; }
      if (f.s.rings && f.s.ring) { const R = f.s.ring, side = f.z0 < (f.s.lanes[0] + f.s.lanes[1]) / 2 ? -1 : 1;
        if (side > 0 && R.southTurn) { const r = f.s.rings.find((q) => Math.abs(p.x + f.dir * 2 - q.x) < R.Lw); if (r && (r.x - p.x) * f.dir > 0 && f.willCross !== r && !(R.D && rnd() < 0.7 && (f.willCross = r))) { f.dir = -f.dir; f.p.rotation.y = f.dir > 0 ? Math.PI / 2 : -Math.PI / 2; } } // no room past the corner: turn back
        else { const b = bend(f.s.rings, p.x, f.z0, R.walk, R.Lw); p.z = b ? b.z : f.z0; f.p.rotation.y = Math.atan2(f.dir, (b ? b.slope : 0) * f.dir); } }
      if (p.x < f.s.x0 + 1 || p.x > f.s.x1 - 1) { f.dir = -f.dir; f.p.rotation.y = f.dir > 0 ? Math.PI / 2 : -Math.PI / 2; p.x = Math.max(f.s.x0 + 1.1, Math.min(f.s.x1 - 1.1, p.x)); }
      if (Math.abs(p.x - px) > 100 || Math.abs(p.z - pz) > 95) hide(f, false);
    }
  }
  // Eddy leaned on his claxon at E: the car he is stuck behind gets a move on, the rest honk back or shout, walkers jump
  let spam = [];
  function honked(E) {
    if (!streets || !built) return;
    const now = performance.now(); spam = spam.filter((t) => now - t < 5000); spam.push(now); const mad = spam.length >= 4; let backed = false; // at most one horn back, and seldom
    for (const c of cars) { if (!c.on || c.shoved) continue; const p = c.g.position; if (!near(p.x, p.z, E.x, E.z, 30)) continue;
      const ahead = Math.sin(E.h || 0) * (p.x - E.x) > 0 && Math.abs(p.z - E.z) < 2.2 && Math.sin(E.h || 0) * c.dir > 0.5; // the one in front, same way
      if (ahead) { c.R.hurry = 3; if (Math.random() < 0.6) shout(c, mad ? LINES.honkSpam : LINES.hurry); }
      else if (near(p.x, p.z, E.x, E.z, 20) && Math.random() < (mad ? 0.6 : 0.35)) { c.R.sayT = Math.min(c.R.sayT, 0); if (!backed && Math.random() < (mad ? 0.4 : 0.15)) { backed = true; setTimeout(() => { if (c.on) toot(c, mad, 'back'); }, 250 + Math.random() * 500); } shout(c, mad ? LINES.honkSpam : LINES.honkBack); } }
    for (const f of folk) { if (!f.on || f.p.userData.down > 0 || f.p.userData.chasing) continue; const p = f.p.position; if (!near(p.x, p.z, E.x, E.z, 11)) continue;
      f.startle = 0.9 + Math.random() * 0.6; f.p.rotation.y = Math.atan2(E.x - p.x, E.z - p.z); if (deps.personSay && Math.random() < 0.55) deps.personSay(f.p, pick(mad ? LINES.honkSpam : LINES.startle)); }
  }
  // a crash at (x, z): traffic slows to a crawl to look, somebody honks, walkers stop and film it
  function crashed(x, z) {
    if (!streets || !built) return;
    let first = true, gawked = false;
    for (const c of cars) { if (!c.on) continue; const p = c.g.position, d = Math.hypot(p.x - x, p.z - z); if (d > 38) continue;
      c.R.rubber = 2 + Math.random() * 2.5; if (d < 7 && first) { first = false; c.R.sayT = 0; shout(c, LINES.crash, '#e0402a'); toot(c, true, 'crash'); } else if (!gawked && Math.random() < 0.25) { gawked = true; setTimeout(() => { if (c.on) toot(c, false, 'gawk'); }, 400 + Math.random() * 900); } }
    let n = 0; for (const f of folk) { if (!f.on || f.p.userData.down > 0 || f.p.userData.chasing) continue; const p = f.p.position; if (!near(p.x, p.z, x, z, 18)) continue;
      f.startle = 2.5 + Math.random() * 2; f.p.rotation.y = Math.atan2(x - p.x, z - p.z); if (deps.personSay && n++ < 2) deps.personSay(f.p, pick(LINES.gawk), '#9a9a9a'); }
  }
  return { set, update, honked, crashed, guest, enter, join, leave: (c) => { if (c.on) hide(c, true); }, get cars() { return cars; }, get folk() { return folk; }, get bikes() { return bikes; }, get on() { return !!streets; } };
}
