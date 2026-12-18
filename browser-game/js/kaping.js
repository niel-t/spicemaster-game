// Kaping op de A10 (design 2-hijack-chase, first slice): Kevin tips Eddy off about a Lampas truck on the ring. Find it in traffic,
// ram it until the driver gives up on the vluchtstrook, stop in the yellow box behind it while the crates go in, and get off the A10
// through any afrit before the police clock runs out. No new mesh: one of the box trucks already in the ring traffic (js/ringweg.js
// HEAVY) gets the Lampas Logistiek livery and the AI below; the trip, the HUD, the dents and the tow are js/rit.js's own.
// Two parts: kapingCore() is the pure chase on a straight road ({s, d, v}: metres along, metres across, m/s; no THREE), which
// scratch/perf/kp-sim.cjs steps a thousand times in node; createKapingRun() puts it on the ring and talks to rit.js.
export const TRUCKS = { lampas: { id: 'lampas', name: 'Lampas Logistiek', f: 'lampas', who: 'Kevin', hp: 100, crates: 8, clock: 60 } }; // slice 2: noshgey 140/10/50, abdavissies 180/12/45
// the numbers (design 2 section 3). cruise/flee m/s; spot: m behind at which the driver notices Eddy (spotTint with Mo's ramen);
// rear: HP per m/s over 2 of a rear hit, cap a hit; pit: a side hit on the rear half; push: m the truck goes away from a PIT;
// bc: s between brake-checks while Eddy sits within bcNear m; tell: the 1 s of brake lights / indicator before a dodge
export const KP = { cruise: 80 / 3.6, flee: 105 / 3.6, spot: 40, spotTint: 20, run: 2500, rear: 4, cap: 30, pit: 1.5, front: 0.5, side: 2, push: 1.75, gate: 0.6, bc: [8, 12], bcNear: 15, tell: 1, civ: 12, civT: 10, load: 3, perCrate: 150, vanDmg: 1.1, bcDmg: 1.5 };
export const vanCrates = (cargo) => Math.floor((cargo || 1000) / KP.perCrate); // blauw 6, Zilver or the veren 10, De Grijze Reus 20
const HALF = 8.3, HW = 1.25, VH = 2.4, VW = 1.0; // the truck's half length and half width (rit.js makeTruck), the van's

// o: { spec, s, d, lanes: [d0, d1, d2] (left to right), shoulder, afrit (s where the truck leaves), tint, cap, rnd }
export function kapingCore(o) {
  const spec = o.spec || TRUCKS.lampas, L = o.lanes, rnd = o.rnd || Math.random, n = Math.min(spec.crates, o.cap ?? 6);
  const T = { s: o.s, d: o.d, v: o.v ?? KP.cruise, vd: 0, dWant: o.d, hp: spec.hp, mode: 'cruise', tell: null, brake: 0, bcT: 3 + rnd() * 3, swCool: 2, t: 0, clock: null, load: 0, crates: 0, n, hits: 0, box: null, lat: 2.2 };
  const laneOf = (d) => { let b = 0; for (let i = 1; i < L.length; i++) if (Math.abs(d - L[i]) < Math.abs(d - L[b])) b = i; return b; };
  const flee = () => T.mode === 'flee' || T.mode === 'exit';
  function hitTruck(hp, ev, k) { if (T.hp <= 0) return; T.hp = Math.max(0, T.hp - hp); T.hits++; ev.push({ type: 'hit', hp, k, left: T.hp }); if (T.clock == null) { T.clock = spec.clock; ev.push({ type: 'clock' }); } if (T.mode === 'cruise') { T.mode = 'flee'; ev.push({ type: 'flee' }); } if (T.hp <= 0) { T.mode = 'stop'; T.tell = null; T.brake = 0; T.dWant = o.shoulder; ev.push({ type: 'stopped' }); } }
  // van: { s, d, v (along the road), vd (across), t, hitT } — moved out of the truck here when they touch
  function step(dt, van, lead) {
    const ev = []; T.t += dt;
    if (T.clock != null && T.mode !== 'gone') { T.clock -= dt; if (T.clock <= 0) { T.clock = 0; ev.push({ type: 'police' }); } }
    const gap = T.s - HALF - (van.s + VH), dd = van.d - T.d; // the bumpers' gap (van behind: > 0), across
    if (T.mode === 'cruise' && gap > -2 * HALF && gap < (o.tint ? KP.spotTint : KP.spot)) { T.mode = 'flee'; ev.push({ type: 'flee' }); }
    if (flee() && T.mode !== 'exit' && T.s > o.afrit - 260) { T.mode = 'exit'; T.tell = null; T.dWant = L[L.length - 1]; }
    if (T.mode === 'exit' && T.s > o.afrit - 110) T.dWant = L[L.length - 1] + 3.6; // into the uitvoegstrook
    if (T.mode === 'exit' && T.s > o.afrit + 60) { T.mode = 'gone'; ev.push({ type: 'gone' }); return ev; }
    if (T.mode === 'gone') return ev;
    // fighting back: the tell, then the brake-check or the swerve
    if (T.mode === 'flee') {
      const behind = gap > -1 && gap < KP.bcNear && Math.abs(dd) < 2.2;
      if (!T.tell && behind && (T.bcT -= dt) <= 0) { T.tell = { k: 'brake', t: KP.tell }; T.bcT = KP.bc[0] + rnd() * (KP.bc[1] - KP.bc[0]); ev.push({ type: 'tell', k: 'brake' }); }
      T.swCool -= dt;
      if (!T.tell && T.swCool <= 0 && gap > -HALF && gap < 30 && Math.abs(van.vd) > 1.2) { const to = laneOf(van.d + van.vd * 1.2); if (to !== laneOf(T.d)) { T.tell = { k: 'swerve', t: KP.tell, to, side: Math.sign(L[to] - T.d) }; ev.push({ type: 'tell', k: 'swerve', side: T.tell.side }); } } // into the lane Eddy is moving into
      if (T.tell && (T.tell.t -= dt) <= 0) { if (T.tell.k === 'brake') T.brake = 1.4; else { T.dWant = L[T.tell.to]; T.swCool = 5; } T.tell = null; }
    }
    let want = T.mode === 'cruise' ? KP.cruise : T.mode === 'exit' ? Math.min(KP.flee, 22) : T.mode === 'flee' ? KP.flee : 0, dec = 4;
    if (T.brake > 0) { T.brake -= dt; want = 0; dec = 7; }
    if (T.mode === 'stop' || T.mode === 'parked') dec = 3.5;
    if (lead && T.mode !== 'stop' && T.mode !== 'parked') { const me = laneOf(T.d), q = lead(me), look = 18 + T.v * 0.9;
      if (q && q.gap < look) { want = Math.min(want, q.v - 1); // something slow ahead: round it on the left (fleeing), else wait
        if (T.mode === 'flee' && !T.tell && Math.abs(T.d - T.dWant) < 0.3) for (const k of [me - 1, me + 1]) { if (k < 0 || k >= L.length) continue; const f = lead(k); if (!f || f.gap > look + 25) { T.dWant = L[k]; break; } } } }
    T.v += Math.max(-dec * dt, Math.min(1.6 * dt, want - T.v)); T.v = Math.max(0, T.v); T.s += T.v * dt;
    { const k = Math.max(-T.lat * dt, Math.min(T.lat * dt, T.dWant - T.d)); T.d += k; T.vd = k / Math.max(1e-4, dt); if (Math.abs(T.dWant - T.d) < 0.05) T.lat = 2.2; }
    if (T.mode === 'stop' && T.v < 0.15 && Math.abs(T.d - o.shoulder) < 0.3) { T.v = 0; T.mode = 'parked'; T.box = { s: T.s - HALF - 5.2, d: o.shoulder }; ev.push({ type: 'parked' }); }
    // the touch: whichever way they overlap least decides rear or side
    { const ds = T.s - van.s, dx = van.d - T.d, pl = HALF + VH - Math.abs(ds), pw = HW + VW - Math.abs(dx);
      if (pl > 0 && pw > 0) { const gate = van.t - (van.hitT ?? -9) > KP.gate;
        if (pw >= pl) { // nose to tail
          if (ds > 0) { const rel = van.v - T.v; van.s = T.s - HALF - VH; van.v = Math.min(van.v, Math.max(0, T.v - 0.5));
            if (rel > 2 && gate) { van.hitT = van.t; const bc = T.brake > 0; ev.push({ type: 'van', n: (rel - 2) * KP.vanDmg * (bc ? KP.bcDmg : 1), rel, bc }); hitTruck(Math.min(KP.cap, (rel - 2) * KP.rear), ev, 'rear'); } }
          else { const rel = T.v - van.v; van.s = T.s + HALF + VH; van.v = Math.max(van.v, T.v); if (rel > 2 && gate) { van.hitT = van.t; ev.push({ type: 'van', n: (rel - 2) * KP.vanDmg, rel }); } } } // it reversed... or Eddy cut in and braked
        else { const sg = Math.sign(dx) || 1, close = -van.vd * sg, theirs = T.vd * sg, rel = Math.abs(van.vd - T.vd) * KP.side + Math.abs(van.v - T.v) * 0.5; // a side touch
          van.d = T.d + sg * (HW + VW); van.vd = 0; van.v *= 0.94;
          if (rel > 2 && gate) { van.hitT = van.t; const rear = ds > 0;
            if (close >= theirs) { if (rear && T.hp > 0) { T.dWant = Math.max(L[0], Math.min(o.shoulder, T.d - sg * KP.push)); T.lat = 4.5; } ev.push({ type: 'van', n: (rel - 2) * KP.vanDmg, rel }); hitTruck(Math.min(KP.cap, (rel - 2) * KP.rear * (rear ? KP.pit : KP.front)), ev, rear ? 'pit' : 'side'); } // Eddy's doing: a PIT on the rear half
            else ev.push({ type: 'van', n: (rel - 2) * KP.vanDmg, rel }); } } } } // the truck swerved into him
    // loading: stopped in the box, one crate a tick
    if (T.mode === 'parked' && T.crates < T.n) { const inBox = Math.abs(van.s - T.box.s) < 3.2 && Math.abs(van.d - T.box.d) < 1.3 && Math.abs(van.v) < 1;
      if (inBox) { T.load += dt; const c = Math.min(T.n, Math.floor(T.load / (KP.load / T.n) + 1e-6)); if (c > T.crates) { T.crates = c; ev.push({ type: c >= T.n ? 'loaded' : 'crate', n: c }); } } }
    return ev;
  }
  function civ(rel) { if (T.clock != null && rel > KP.civ && T.mode !== 'gone') { T.clock = Math.max(0, T.clock - KP.civT); return true; } return false; }
  const hit = (hp) => { const ev = []; if (T.mode === 'cruise') T.mode = 'flee'; hitTruck(hp, ev, 'dbg'); return ev; }
  return { T, step, civ, hit, laneOf, HALF, spec };
}

// ---- in the game: the core on one of the ring's box trucks. o: { rw (js/ringweg.js), van (garage.stats()), spec, signTex, THREE, lam, toast, beep }
export function createKapingRun(o) {
  const { rw, THREE } = o, spec = TRUCKS[o.spec] || TRUCKS.lampas, cap = vanCrates(o.van && o.van.cargo);
  let pend = [], core = null, car = null, road = null, X = null, aU = 0, prevD = null, onRing = false, lastRing = null, qi = null, dbg = {}, out = null, box = null, keep = null, blink = 0, heat = 0;
  const R = rw.state, mod = (s, L) => ((s % L) + L) % L, LANES = [0, 1, 2].map((i) => rw.laneD({ ring: true, lane: i })), SHO = LANES[2] + 3.0; // the vluchtstrook's middle
  const fmtD = (d) => (d > 950 ? `${(d / 1000).toFixed(1).replace('.', ',')} km` : `${Math.max(0, Math.round(d / 10) * 10)} m`);
  let livT = null; const livTex = () => livT || (livT = o.signTex([{ t: 'LAMPAS LOGISTIEK', size: 58 }, { t: 'Kruiden · Sauzen · Kaasland', size: 24, color: '#f3e6c8' }], '#1a0e08', '#f2c14e', 512, 102)); // the one made-up livery: 512 px, made once
  let amber = null;
  function spawn(m = 420, lane = 2, v = KP.cruise) {
    if (!R.on || !R.cur || R.cur.kind !== 'ring') return 'not on the A10';
    if (core) release(); qi = null;
    car = rw.cars.find((c) => c.heavy && c.ring && c.kind === 'box' && (c.r !== R.cur || Math.abs(rw.ahead(c.r, R.s, c.s)) > 120)) || rw.cars.find((c) => c.heavy && c.ring && c.kind === 'box'); if (!car) return 'no truck';
    road = R.cur; const L = road.L, d0 = lane === 'same' ? LANES[Math.max(0, Math.min(2, Math.round((R.d - LANES[0]) / (LANES[1] - LANES[0]))))] : LANES[lane];
    const s0 = R.s + m; // unwrapped: the van's own s is the zero
    // its afrit: the first one about KP.run on (js/ringweg.js nextOn, along the ring's centre line)
    const sc = rw.ringS(road, mod(s0, L)), q = rw.nextOn(road.dir, sc, 14).find((x) => x.d > KP.run - 250 && x.X.ramps['afrit' + road.dir]) || rw.nextOn(road.dir, sc, 14).find((x) => x.X.ramps['afrit' + road.dir]);
    X = q.X; const sa = rw.afritS(road, X); aU = s0 + mod(sa - mod(s0, L), L);
    core = kapingCore({ spec, s: s0, d: d0, lanes: LANES, shoulder: SHO, afrit: aU, tint: !!(o.van && o.van.tint), cap, v });
    keep = (car.g.userData.liv || []).map((p) => p.material);
    car.r = road; car.lane = lane === 'same' ? core.laneOf(d0) : lane; car.tgt = { d: d0 }; car.g.visible = true;
    for (const p of car.g.userData.liv || []) { p.material = p.material.clone(); p.material.map = livTex(); } // (a copy, same program: the other box truck keeps its livery)
    place(); R.aimCar = car; R.aimT = null; return 'ok';
  }
  function place() { const T = core.T; car.s = mod(T.s, road.L); car.vv = T.v; car.tgt.d = T.d; car.lane = T.mode === 'parked' || (T.mode === 'stop' && Math.abs(T.d - SHO) < 1.2) ? 9 : core.laneOf(T.d); car.g.visible = T.mode !== 'gone'; rw.place(car); } // (lane 9 on the vluchtstrook: nobody queues behind it)
  function release() { if (!car) return; tails(1, 0); delete car.tgt; car.lane = 2; car.g.visible = true; (car.g.userData.liv || []).forEach((p, i) => { if (keep && keep[i] && p.material !== keep[i]) { p.material.dispose(); p.material = keep[i]; } }); car = null; keep = null; R.aimCar = null; if (box) box.visible = false; }
  // the tells: brake lights (the tail lamps swell) and the indicator (one lamp amber, blinking)
  function tails(k, side) { const t = car && car.g.userData.tail; if (!t) return; if (!amber) amber = new THREE.MeshBasicMaterial({ color: 0xffa21a });
    t.forEach((m, i) => { m.scale.setScalar(k); const ind = side && (i === 0 ? side > 0 : side < 0); if (!m.userData.base) m.userData.base = m.material; m.material = ind && blink % 0.5 < 0.25 ? amber : m.userData.base; }); }
  function boxMesh() { if (box) return box; const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d'); g.strokeStyle = '#ffd23a'; g.lineWidth = 6; g.setLineDash([14, 10]); g.strokeRect(5, 5, 118, 54);
    const t = new THREE.CanvasTexture(c); box = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 2.6), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); box.rotation.order = 'YXZ'; box.renderOrder = 4; rw.root.add(box); return box; }
  function lead(lane) { const T = core.T; let best = null; for (const c of rw.cars) { if (c === car || !c.ring || c.r !== road || c.lane !== lane || !c.g.visible) continue; const g = rw.ahead(road, car.s, c.s) - HALF - c.half; if (g > -4 && (!best || g < best.gap)) best = { gap: g, v: c.vv }; } return best; }
  // per frame, after js/ringweg.js moved the van. ctx: { B, t, hitT (get/set), damage(n), crash(rel), toast, beep, police(), leave() }
  function tick(dt, ctx) {
    const B = ctx.B; blink += dt;
    if (R.cur && R.cur.kind === 'ring') { onRing = true; lastRing = R.cur; }
    if (onRing && !ctx.noAuto && R.cur && R.cur.kind === 'afrit') { const [lx, lz] = rw.lOf(B.x, B.z), q = rw.near(lastRing, lx, lz, null); if (Math.abs(q.d) > lastRing.hw + 4.5) { ctx.leave(); return; } } // off the A10 through any afrit (clear of the uitvoegstrook, which runs past the vluchtstrook): a getaway if anything is in the back
    if (!core) { if (onRing && !out && R.cur.kind === 'ring' && !ctx.noAuto) { spawn(); if (core) { ctx.toast('KAPING', `Kevin: "Lampas truck on the A10 ahead of you, ${spec.crates} crates. Off at ${X.e.id}${X.e.name ? ' ' + X.e.name : ''}." Ram it until he gives up, then park in the box behind it.`, 5); } } return; }
    // the van on the truck's carriageway, measured on it (js/ringweg.js may call the road under the van a ramp or a weefvak alongside)
    const T = core.T, an = rw.anchor, [lx, lz] = rw.lOf(B.x, B.z), q = rw.near(road, lx, lz, qi, 20); qi = q.i; const onRoad = Math.abs(q.d) < road.hw + 3 && Math.abs(q.y - R.y) < 1.6, a = rw.at(road, q.s), h = B.h - (an ? an.d : 0), cs = Math.sin(h) * a.tx + Math.cos(h) * a.tz;
    const vd = prevD == null || !onRoad ? 0 : (q.d - prevD) / Math.max(1e-3, dt); prevD = onRoad ? q.d : null;
    const van = onRoad ? { s: T.s - rw.ahead(road, q.s, car ? car.s : mod(T.s, road.L)), d: q.d, v: B.v * cs, vd, t: ctx.t, hitT: ctx.hitT } : { s: -1e9, d: 99, v: 0, vd: 0, t: ctx.t, hitT: ctx.hitT };
    dbg.onRoad = onRoad; dbg.qd = q.d; dbg.vv = van.v; // (for debug.state)
    const s0 = van.s, d0 = van.d, v0 = van.v, evs = [...pend.splice(0), ...core.step(dt, van, lead)];
    if (onRoad && (van.s !== s0 || van.d !== d0)) { const p = rw.pos(road, mod(q.s + van.s - s0, road.L), van.d), [wx, wz] = rw.wOf(p[0], p[1]); B.x = wx; B.z = wz; if (R.cur === road) { R.d = van.d; R.s = mod(q.s + van.s - s0, road.L); } prevD = van.d; }
    if (onRoad && van.v !== v0 && cs > 0.3) B.v = van.v / cs;
    ctx.hitT = van.hitT;
    for (const e of evs) {
      if (e.type === 'van') { ctx.damage(e.n); ctx.crash(e.rel); }
      else if (e.type === 'flee') ctx.toast('HIJ ZIET JE', `The ${spec.name} driver floors it: 105 km/u. Rear hits wear him down; a hit on the side of his back half (PIT) counts more. Watch for brake lights.`, 3.6);
      else if (e.type === 'stopped') { ctx.toast('HIJ GEEFT OP', 'The driver pulls onto the vluchtstrook and runs off over the berm. Stop in the yellow box behind the truck.', 4); ctx.beep(660, 0.2, 'triangle', 0.06); }
      else if (e.type === 'parked') { const m = boxMesh(), p = rw.pos(road, mod(T.box.s, road.L), T.box.d), a2 = rw.at(road, mod(T.box.s, road.L)); m.position.set(p[0], (p[2] ?? R.y) + 0.06, p[1]); m.rotation.set(-Math.PI / 2, Math.atan2(a2.tx, a2.tz) - Math.PI / 2, 0, 'YXZ'); m.visible = true; }
      else if (e.type === 'crate') ctx.beep(520 + e.n * 30, 0.06, 'square', 0.03);
      else if (e.type === 'loaded') { ctx.beep(880, 0.25, 'triangle', 0.06); ctx.toast('GELADEN', `${T.crates} crates in the back${T.crates < spec.crates ? ` (the van holds ${cap}; ${spec.crates - T.crates} stay behind)` : ''}. Now off the A10: any afrit.`, 4); toExit(); if (box) box.visible = false; }
      else if (e.type === 'gone') { heat = 5; ctx.toast('WEG IS IE', `The ${spec.name} truck took ${X.e.id}. Kevin: "Bro..." Lampas heat +5.`, 3.6); release(); toExit(); }
      else if (e.type === 'police') { ctx.police(); return; }
    }
    if (car) { place(); tails(T.tell && T.tell.k === 'brake' ? (blink % 0.3 < 0.15 ? 3.4 : 2) : T.brake > 0 ? 3 : 1, T.tell && T.tell.k === 'swerve' ? T.tell.side : 0);
      R.aimCar = !R.aimT && onRoad && Math.abs(rw.ahead(road, R.s, car.s)) < 800 ? car : null; } // the sat-nav and the chevrons on the truck within 800 m
    if (R.aimT) { const XA = rw.EXITS.find((q) => q.e === R.aimT.exit), r = R.cur; if (r.kind === 'ring' && XA) { const sa = rw.afritS(r, XA); if (sa != null && rw.ahead(r, R.s, sa) < -120) toExit(); } }
  }
  function toExit() { const r = R.cur && R.cur.kind === 'ring' ? R.cur : road; if (!r) return; const q = rw.nextOn(r.dir, rw.ringS(r, R.s), 4).find((x) => x.d > 260 && x.X.ramps['afrit' + r.dir]); R.aimCar = null; R.aimT = q ? { exit: q.X.e } : null; }
  function hud() {
    if (!core) return ''; const T = core.T, dist = car ? Math.max(0, rw.ahead(road, R.s, car.s) - HALF - 2.4) : 0, pct = Math.round(T.hp / spec.hp * 100), afr = Math.max(0, aU - T.s);
    let h = `<div class="kp"><b>DOELWIT</b> ${spec.name} <b>${pct}%</b>${T.mode === 'gone' ? ' · <b>weg</b>' : T.mode === 'parked' || T.mode === 'stop' ? ' · <b>vluchtstrook</b>' : ` · ${fmtD(Math.abs(dist))}${dist < 0 ? ' achter je' : ''} · afrit ${X.e.id} over ${fmtD(afr)}`}</div><div class="bar"><i style="width:${pct}%;background:#f2c14e"></i></div>`;
    if (T.tell && dist < 60) h += `<small class="kpt">${T.tell.k === 'brake' ? '⚠ REMLICHTEN' : `⚠ KNIPPERLICHT ${T.tell.side > 0 ? 'rechts' : 'links'}`}</small> `;
    if (T.crates || T.mode === 'parked') h += `<small>Kratten ${T.crates}/${T.n}${T.n < spec.crates ? ` (van holds ${cap})` : ''}</small> `;
    if (T.clock != null) { const c = Math.ceil(T.clock); h += `<br><span class="kpc">112 gebeld · ${c > 60 ? `${Math.floor(c / 60)}:${String(c % 60).padStart(2, '0')}` : `0:${String(c).padStart(2, '0')}`}</span>`; }
    return h;
  }
  const loading = () => (core && core.T.mode === 'parked' && core.T.load > 0 && core.T.crates < core.T.n ? Math.min(1, core.T.load / KP.load) : null);
  function result(why) { const T = core ? core.T : null; return { f: spec.f, name: spec.name, crates: T ? T.crates : 0, stopped: !!T && T.hp <= 0, hits: T ? T.hits : 0, hp: T ? T.hp : spec.hp, clock: T ? T.clock : null, gone: !!T && T.mode === 'gone', heat, why: why || '', spawned: !!core }; }
  function end() { release(); if (box) { box.visible = false; } R.aimCar = null; R.aimT = null; out = true; }
  // debug (design 2 section 6): spawn(m) m ahead in Eddy's lane, hit(hp), park() the van in the loading box
  const debug = { spawn: (m = 25) => spawn(m, 'same', 0), /* (from standing: gas alone catches it) */ hit: (hp = 100) => { if (!core) return 'no truck'; pend.push(...core.hit(hp)); return core.T.hp; },
    park: () => { const B = o.B && o.B(); if (!core || !core.T.box || !B) return 'not parked'; const T = core.T, sb = mod(T.box.s, road.L), p = rw.pos(road, sb, T.box.d), [wx, wz] = rw.wOf(p[0], p[1]), a = rw.at(road, sb), an = rw.anchor, h = Math.atan2(a.tx, a.tz) + (an ? an.d : 0);
      Object.assign(B, { x: wx, z: wz, h, hp: h, vh: h, v: 0, yr: 0 }); R.cur = road; R.s = sb; R.d = T.box.d; R.i = null; R.y = p[2]; prevD = null; qi = null; return { x: wx, z: wz }; },
    get state() { return core ? { mode: core.T.mode, hp: core.T.hp, v: +core.T.v.toFixed(1), d: +core.T.d.toFixed(2), gap: car ? +(rw.ahead(road, R.s, car.s)).toFixed(1) : null, clock: core.T.clock, crates: core.T.crates, n: core.T.n, hits: core.T.hits, tell: core.T.tell && core.T.tell.k, afrit: X && X.e.id, toAfrit: Math.round(aU - core.T.s), van: { onRoad: dbg.onRoad, d: +(dbg.qd || 0).toFixed(2), v: +(dbg.vv || 0).toFixed(1) } } : null; } };
  return { tick, hud, loading, result, end, spawn, debug, get core() { return core; }, get on() { return !!core; }, cap };
}
