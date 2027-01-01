// Kaping op de A10 (design 2-hijack-chase, first slice): Kevin tips Eddy off about a Lampas truck on the ring. Find it in traffic,
// ram it until the driver gives up on the vluchtstrook, stop in the yellow box behind it while the crates go in, and get off the A10
// through any afrit before the police clock runs out. No new mesh: one of the box trucks already in the ring traffic (js/ringweg.js
// HEAVY) gets the Lampas Logistiek livery and the AI below; the trip, the HUD, the dents and the tow are js/rit.js's own.
// Two parts: kapingCore() is the pure chase on a straight road ({s, d, v}: metres along, metres across, m/s; no THREE), which
// scratch/perf/kp-sim.cjs steps a thousand times in node; createKapingRun() puts it on the ring and talks to rit.js.
// per faction (design 2 section 3): who tips Eddy off, HP, crates, the police clock, The Russian's price a crate (x M, js/heist.js LOOT),
// ch: the chasers (slice 2), one per entry, joining once the truck's HP drops under that share (1: at the first hit); paint: theirs;
// liv: the made-up livery on the box (512 px, js/main.js signTex lines, bg, fg). The clocks: design 2 had 50 and 45 s, but in
// scratch/perf/kp2-sim.cjs (with the getaway to an afrit) only 14% and 4% of the scripted chases got away in those, against 42% for the Lampas: 60 s for all three (27% and 18%); the HP and the escort make them harder
import { ease, shoveVan, slideAlong } from './botsing.js';
import { WIE, Cap, isKroon } from './kroonwie.js';
export const TRUCKS = {
  lampas: { id: 'lampas', name: 'Lampas Logistiek', gang: 'Lampas', f: 'lampas', who: 'Kevin', hp: 100, crates: 8, clock: 60, fence: 75, ch: [], liv: [[{ t: 'LAMPAS LOGISTIEK', size: 58 }, { t: 'Kruiden · Sauzen · Kaasland', size: 24, color: '#f3e6c8' }], '#1a0e08', '#f2c14e'] },
  noshgey: { id: 'noshgey', name: 'Haverhaven', gang: 'Noshgey', f: 'noshgey', who: 'Shooki', hp: 140, crates: 10, clock: 60, fence: 120, ch: [0.5], paint: 0x7d9a4a, liv: [[{ t: 'haverhaven', size: 72 }, { t: 'oat · bio · slow spice · sinds 2019', size: 24, color: '#6d8a42' }], '#f1e8d4', '#2f3b24'] },
  abdavissies: { id: 'abdavissies', name: 'Havenexpress', gang: 'Abdavissies', f: 'abdavissies', who: 'De Fluisteraar', hp: 180, crates: 12, clock: 60, fence: 150, ch: [1, 1], paint: 0x1c2f55, liv: [[{ t: 'HAVENEXPRESS', size: 60 }, { t: 'Import · Export · Kade 7 · Geen vragen', size: 22, color: '#ffffff' }], '#0f2a4d', '#f08a24'] },
  // a preparation for De Grote Kraak (js/kraak.js): it is the truck he wants, not the tulips. No heat, nobody chases, nothing for The Russian
  veiling: { id: 'veiling', name: 'Bloemenxpress', gang: 'florist', f: 'veiling', who: 'Kevin', hp: 90, crates: 2, clock: 60, fence: 0, ch: [], got: ['YOU HAVE THE TRUCK', 'Kevin climbs in and drives it to a shed in Aalsmeer. Now off the A10: any afrit.'], liv: [[{ t: 'BLOEMENXPRESS', size: 66 }, { t: 'Aalsmeer · altijd vers · altijd haast', size: 24, color: '#3a7a4a' }], '#f2efe6', '#2f8a4a'] },
  museum: { id: 'museum', name: 'Van Doek & Zn', gang: 'art mover', f: 'museum', who: 'Kevin', hp: 110, crates: 2, clock: 60, fence: 0, ch: [], got: ['YOU HAVE THE TRUCK', 'It smells of varnish. Now off the A10: any afrit, and no drempels.'], liv: [[{ t: 'VAN DOEK & ZN', size: 62 }, { t: 'kunsttransport · deze kant boven', size: 26, color: '#f2d060' }], '#f2efe6', '#5a2a4a'] },
  bank: { id: 'bank', name: 'Waardevol Transport', gang: 'bank', f: 'bank', who: 'Kevin', hp: 130, crates: 2, clock: 60, fence: 0, ch: [], got: ['YOU HAVE THE TRUCK', 'Two caps on the dashboard, and one fits. Now off the A10: any afrit.'], liv: [[{ t: 'WAARDEVOL', size: 74 }, { t: 'transport · sinds 1814 · wij stoppen niet', size: 24, color: '#ffffff' }], '#2a3a5a', '#f2c14e'] },
  // during a season of De Kroon every truck is the challenger's (js/kroon.js, js/kroonwie.js)
  ...Object.fromEntries([['kemal', 'KRUIDENKONING', 'Kemal · Zaandam · cash & carry', 62], ['blok', 'BLOKAAS SPECIJEREN', 'Almere · altijd goedkoper · bon bewaren', 52], ['noot', 'GEBR. NOOTMUSKAAT', 'Rotterdam · niet lullen maar strooien', 54], ['zee', 'ZEEGAAL ZEN KRUIDEN', 'Hard to Kruid · Under seasoning', 50]].map(([id, t, sub, size]) => [id, { id, name: WIE[id].truck, gang: Cap(WIE[id].nm), f: id, who: 'Kevin', hp: 140, crates: 10, clock: 60, fence: 120, ch: [0.5], paint: WIE[id].hex, liv: [[{ t, size }, { t: sub, size: 24, color: '#ffffff' }], WIE[id].c, WIE[id].gold] }])) };
// the numbers (design 2 section 3). cruise/flee m/s; spot: m behind at which the driver notices Eddy (spotTint with Mo's ramen);
// rear: HP per m/s over 2 of a rear hit, cap a hit; pit: a side hit on the rear half; push: m the truck goes away from a PIT;
// bc: s between brake-checks while Eddy sits within bcNear m; tell: the 1 s of brake lights / indicator before a dodge
export const SPILL = 1.5; // s between two crates a police car can knock out of the van
export const KP = { cruise: 80 / 3.6, flee: 105 / 3.6, spot: 40, spotTint: 20, run: 2500, rear: 4, cap: 30, pit: 1.5, front: 0.5, side: 2, push: 1.75, gate: 0.6, bc: [8, 12], bcNear: 15, tell: 1, civ: 12, civT: 10, load: 3, perCrate: 150, vanDmg: 1.1, bcDmg: 1.5 };
// the chasers: ring cars repainted (no new mesh). hp; top m/s (158 km/u: it catches the van); half length, half width; lat m/s across;
// rear: HP per m/s over 2 when Eddy rams it, pit: x on its back half (over 5 m/s it spins out at once); dmg/ramDmg: x the van's damage
// when it rams him / he rams it; back: s it drops back after a ram; spin: m/s² it slows while spinning out
export const CH = { hp: 40, top: 44, half: 2.2, w: 0.9, lat: 3.2, rear: 4, pit: 1.5, dmg: 1, ramDmg: 0.6, back: 1.2, spin: 9 };
export const AMB = { n: 2, t: 45 }; // the ambush: cars, and the seconds after which they have had enough
export const vanCrates = (cargo) => Math.floor((cargo || 1000) / KP.perCrate); // blauw 6, Zilver or the veren 10, De Grijze Reus 20
const HALF = 8.3, HW = 1.25, VH = 2.4, VW = 1.0; // the truck's half length and half width (rit.js makeTruck), the van's

// o: { spec, s, d, lanes: [d0, d1, d2] (left to right), shoulder, afrit (s where the truck leaves), tint, cap, rnd }
export function kapingCore(o) {
  const spec = o.spec || TRUCKS.lampas, L = o.lanes, rnd = o.rnd || Math.random, n = Math.min(spec.crates, o.cap ?? 6);
  const T = { s: o.s, d: o.d, v: o.v ?? KP.cruise, vd: 0, dWant: o.d, hp: spec.hp, mode: 'cruise', tell: null, brake: 0, bcT: 3 + rnd() * 3, swCool: 2, t: 0, clock: null, load: 0, crates: 0, n, hits: 0, box: null, lat: 2.2, ch: [], chN: 0, pol: false }; // pol: the clock ran out and the politie drives along (slice 3)
  if (o.ambush) T.mode = 'ambush'; // no truck: only the cars that come for him (the Klusbord's scouting run)
  let lastVan = null; const chTh = spec.ch || [];
  const laneOf = (d) => { let b = 0; for (let i = 1; i < L.length; i++) if (Math.abs(d - L[i]) < Math.abs(d - L[b])) b = i; return b; };
  const flee = () => T.mode === 'flee' || T.mode === 'exit';
  function hitTruck(hp, ev, k) { if (T.hp <= 0) return; T.hp = Math.max(0, T.hp - hp); T.hits++; ev.push({ type: 'hit', hp, k, left: T.hp }); if (T.clock == null) { T.clock = spec.clock; ev.push({ type: 'clock' }); } if (T.mode === 'cruise') { T.mode = 'flee'; ev.push({ type: 'flee' }); } if (T.hp <= 0) { T.mode = 'stop'; T.tell = null; T.brake = 0; T.dWant = o.shoulder; ev.push({ type: 'stopped' }); }
    while (T.chN < chTh.length && T.hp < chTh[T.chN] * spec.hp) { T.chN++; addChaser(ev); } } // the escort joins
  // a chaser: from behind the van, in another lane, a little faster than it
  function addChaser(ev) { const v = lastVan; if (!v || v.s < -1e8 || T.pol) return; const k = T.ch.length, ln = (laneOf(v.d) + 1 + k) % L.length, d = L[ln];
    const C = { i: k, s: v.s - 110 - 45 * k, d, v: Math.max(v.v, T.v) + 3, vd: 0, hp: CH.hp, mode: 'chase', plan: k % 2 ? 'block' : 'ram', planT: 0, back: 0, yaw: 0, sp: 1, hits: 0 }; T.ch.push(C); ev.push({ type: 'chaser', i: k });
    if (o.ambush) Object.assign(C, k % 2 ? { s: v.s + 110, d: o.shoulder, v: 8 } : { s: v.s - 28, v: v.v + 9 }); } // an ambush: one on his bumper, one waiting on the vluchtstrook ahead
  function hurt(C, n, ev, k) { if (C.mode !== 'chase') return; C.hp = Math.max(0, C.hp - n); C.hits++; ev.push({ type: 'chit', i: C.i, n, k }); if (C.hp <= 0) { C.mode = 'spin'; C.sp = rnd() < 0.5 ? -1 : 1; ev.push({ type: 'spun', i: C.i, k }); } }
  // its step, two plans it swaps after a ram or 9 s: ram (catch up from behind and hit him), block (pass him in the next lane, cut in
  // 14 m ahead and brake in his lane); it goes round slow traffic and the truck
  function stepCh(C, dt, van, lead, ev) {
    if (C.mode === 'out') { C.v = 0; return; }
    if (C.mode === 'spin') { C.v = Math.max(0, C.v - CH.spin * dt); C.yaw += dt * (1.5 + C.v * 0.22) * C.sp; C.d += Math.sign(o.shoulder - C.d) * Math.min(Math.abs(o.shoulder - C.d), 2.2 * dt); C.s += C.v * dt; if (C.v <= 0.05) { C.mode = 'out'; ev.push({ type: 'out', i: C.i }); } return; }
    const off = van.s < -1e8, gap = van.s - C.s; let want, dW = off ? C.d : van.d;
    if (C.mode === 'quit' || off) { want = off ? KP.cruise : T.pol ? CH.top : Math.max(o.ambush ? 12 : 0, van.v - 8); dW = C.d; } // (blue lights: they floor it and are gone)
    else if (C.back > 0) { C.back -= dt; want = van.v - 3; dW = C.d; }
    else { if ((C.planT += dt) > 9) { C.plan = C.plan === 'ram' ? 'block' : 'ram'; C.planT = 0; }
      if (C.plan === 'block' && gap > -14) { const vl = laneOf(van.d), sl = vl === L.length - 1 ? vl - 1 : vl + 1; want = van.v + (gap > 30 ? 14 : 8); if (gap > -6) dW = L[sl]; } // round him in the next lane
      else if (C.plan === 'block') want = gap < -30 ? van.v - 6 : Math.max(8, van.v - 4); // ahead: in his lane, braking
      else if (gap > 0) want = van.v + (gap > 40 ? 14 : gap > 12 ? 7 : 4); // catch up, then ram
      else want = gap < -30 ? van.v - 6 : Math.max(8, van.v - 1.5); }
    want = Math.min(CH.top, Math.max(0, want)); if (C.mode === 'chase' && gap < 0 && want < 4) { if ((T.mode === 'stop' || T.mode === 'parked') && C.s < T.s + HALF + 25) { want = 12; dW = L[L.length - 1]; } else dW = o.shoulder; } // ahead of a van that stopped (loading): past the truck, then wait on the vluchtstrook (not in a live lane, nor in the loading box)
    { const me = laneOf(C.d), look = 10 + C.v * 0.7, tq = (L2) => (Math.abs(T.d - L[L2]) < 2.2 && T.mode !== 'gone' && T.mode !== 'ambush' && T.s > C.s ? { gap: T.s - C.s - HALF - CH.half, v: T.v } : null), q2 = (k) => { const a = lead ? lead(k, C.s, CH.half) : null, b = tq(k); return !a ? b : !b ? a : a.gap < b.gap ? a : b; };
      const q = q2(me); if (q && q.gap < look) { want = Math.min(want, q.v - 0.5); if (laneOf(dW) === me) for (const k of [me - 1, me + 1]) { if (k < 0 || k >= L.length) continue; const f = q2(k); if (!f || f.gap > look) { dW = L[k]; break; } } } }
    dW = Math.max(L[0] - 0.4, Math.min(o.shoulder, dW));
    { const k = Math.max(-CH.lat * dt, Math.min(CH.lat * dt, dW - C.d)); C.d += k; C.vd = k / Math.max(1e-4, dt); }
    if (C.sl) { C.d += C.sl * dt; C.sl *= Math.exp(-5 * dt); if (Math.abs(C.sl) < 0.05) C.sl = 0; } // knocked aside
    C.v += Math.max(-8 * dt, Math.min(5 * dt, want - C.v)); C.v = Math.max(0, C.v); C.s += C.v * dt;
    if (off) return;
    // the touch, as the truck's
    const ds = C.s - van.s, dx = van.d - C.d, pl = CH.half + VH - Math.abs(ds), pw = CH.w + VW - Math.abs(dx); if (!(pl > 0 && pw > 0)) return;
    const gate = van.t - (van.hitT ?? -9) > KP.gate;
    if (pw >= pl) {
      if (ds > 0) { const rel = van.v - C.v; van.s -= ease(pl, dt); if (rel > 0) { C.v += rel * 0.6; van.v -= rel * 0.4; } // Eddy into its back
        if (rel > 2 && gate) { van.hitT = van.t; ev.push({ type: 'van', n: (rel - 2) * KP.vanDmg * CH.ramDmg, rel, ch: C.i }); hurt(C, (rel - 2) * CH.rear, ev, 'rear'); } }
      else { const rel = C.v - van.v; van.s += ease(pl, dt); if (rel > 0) { van.v += rel * 0.15; C.v -= rel * 0.7; } // it rams him from behind (a shove, not a free tow)
        if (rel > 2 && gate) { van.hitT = van.t; ev.push({ type: 'van', n: (rel - 2) * KP.vanDmg * CH.dmg, rel, ch: C.i, by: true }); hurt(C, (rel - 2) * 0.8, ev, 'nose'); C.back = CH.back; C.plan = 'block'; C.planT = 0; } } }
    else { const sg = Math.sign(dx) || 1, close = -van.vd * sg, theirs = C.vd * sg, rel = Math.abs(van.vd - C.vd) * KP.side + Math.abs(van.v - C.v) * 0.5, rear = ds > 0;
      van.d += sg * ease(pw, dt); if (close > 0) van.vd = 0; if (van.lean) van.lean(sg);
      if (rel > 2 && gate) { van.hitT = van.t;
        if (close >= theirs) { ev.push({ type: 'van', n: (rel - 2) * KP.vanDmg * CH.ramDmg, rel, ch: C.i }); C.sl = -sg * 3; hurt(C, rear && rel > 5 ? C.hp : (rel - 2) * CH.rear * (rear ? CH.pit : 1), ev, rear ? 'pit' : 'side'); } // Eddy's doing: a PIT on its back half spins it out
        else { ev.push({ type: 'van', n: (rel - 2) * KP.vanDmg * CH.dmg, rel, ch: C.i, by: true }); if (van.kick) van.kick(sg * 2.8); else van.d += sg * 0.5; van.v *= 0.92; C.back = CH.back * 0.6; } } } // it swiped him
  }
  // van: { s, d, v (along the road), vd (across), t, hitT } — moved out of the truck here when they touch
  function step(dt, van, lead) {
    const ev = []; T.t += dt; lastVan = van;
    for (const C of T.ch) { if ((T.mode === 'gone' || T.pol) && C.mode === 'chase') C.mode = 'quit'; stepCh(C, dt, van, lead, ev); } // (design 2 slice 2) the escort
    if (T.mode === 'ambush') { if (T.chN < AMB.n) { T.chN++; addChaser(ev); } else if (T.t > AMB.t) for (const C of T.ch) if (C.mode === 'chase') { C.mode = 'quit'; if (!T.bored) { T.bored = true; ev.push({ type: 'bored' }); } } return ev; }
    if (T.clock != null && !T.pol && T.mode !== 'gone') { T.clock -= dt; if (T.clock <= 0) { T.clock = 0; T.pol = true; ev.push({ type: 'police' }); } } // (slice 3) not the end of the trip any more: the politie joins in (js/ringpolitie.js)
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
    if (lead && T.mode !== 'stop' && T.mode !== 'parked') { const me = laneOf(T.d), q = lead(me, T.s, HALF), look = 18 + T.v * 0.9;
      if (q && q.gap < look) { want = Math.min(want, q.v - 1); // something slow ahead: round it on the left (fleeing), else wait
        if (T.mode === 'flee' && !T.tell && Math.abs(T.d - T.dWant) < 0.3) for (const k of [me - 1, me + 1]) { if (k < 0 || k >= L.length) continue; const f = lead(k, T.s, HALF); if (!f || f.gap > look + 25) { T.dWant = L[k]; break; } } } }
    T.v += Math.max(-dec * dt, Math.min(1.6 * dt, want - T.v)); T.v = Math.max(0, T.v); T.s += T.v * dt;
    { const k = Math.max(-T.lat * dt, Math.min(T.lat * dt, T.dWant - T.d)); T.d += k; T.vd = k / Math.max(1e-4, dt); if (Math.abs(T.dWant - T.d) < 0.05) T.lat = 2.2; }
    if (T.mode === 'stop' && T.v < 0.15 && Math.abs(T.d - o.shoulder) < 0.3) { T.v = 0; T.mode = 'parked'; T.box = { s: T.s - HALF - 5.2, d: o.shoulder }; ev.push({ type: 'parked' }); }
    // the touch: whichever way they overlap least decides rear or side
    { const ds = T.s - van.s, dx = van.d - T.d, pl = HALF + VH - Math.abs(ds), pw = HW + VW - Math.abs(dx);
      if (pl > 0 && pw > 0) { const gate = van.t - (van.hitT ?? -9) > KP.gate;
        if (pw >= pl) { // nose to tail
          if (ds > 0) { const rel = van.v - T.v; van.s -= ease(pl, dt); van.v = Math.min(van.v, Math.max(0, T.v)); // (as fast as the truck, not slower: he stays on its tail instead of bouncing off it)
            if (rel > 2 && gate) { van.hitT = van.t; const bc = T.brake > 0; ev.push({ type: 'van', n: (rel - 2) * KP.vanDmg * (bc ? KP.bcDmg : 1), rel, bc }); hitTruck(Math.min(KP.cap, (rel - 2) * KP.rear), ev, 'rear'); } }
          else { const rel = T.v - van.v; van.s += ease(pl, dt); van.v = Math.max(van.v, T.v); if (rel > 2 && gate) { van.hitT = van.t; ev.push({ type: 'van', n: (rel - 2) * KP.vanDmg, rel }); } } } // it reversed... or Eddy cut in and braked
        else { const sg = Math.sign(dx) || 1, close = -van.vd * sg, theirs = T.vd * sg, rel = Math.abs(van.vd - T.vd) * KP.side + Math.abs(van.v - T.v) * 0.5; // a side touch
          van.d += sg * ease(pw, dt); if (close > 0) van.vd = 0; if (van.lean) van.lean(sg); van.v *= gate ? 0.94 : Math.exp(-0.9 * dt); // steering into its side: he slides along it
          if (rel > 2 && gate) { van.hitT = van.t; const rear = ds > 0;
            if (close >= theirs) { if (rear && T.hp > 0) { T.dWant = Math.max(L[0], Math.min(o.shoulder, T.d - sg * KP.push)); T.lat = 4.5; } ev.push({ type: 'van', n: (rel - 2) * KP.vanDmg, rel }); hitTruck(Math.min(KP.cap, (rel - 2) * KP.rear * (rear ? KP.pit : KP.front)), ev, rear ? 'pit' : 'side'); } // Eddy's doing: a PIT on the rear half
            else ev.push({ type: 'van', n: (rel - 2) * KP.vanDmg, rel }); } } } } // the truck swerved into him
    // loading: stopped in the box, one crate a tick
    if (T.mode === 'parked' && T.crates < T.n) { const inBox = Math.abs(van.s - T.box.s) < 3.2 && Math.abs(van.d - T.box.d) < 1.3 && Math.abs(van.v) < 1;
      if (inBox) { T.spilt = false; T.load += dt; const c = Math.min(T.n, Math.floor(T.load / (KP.load / T.n) + 1e-6)); if (c > T.crates) { T.crates = c; ev.push({ type: c >= T.n ? 'loaded' : 'crate', n: c }); } } }
    return ev;
  }
  function civ(rel) { if (T.clock != null && !T.pol && rel > KP.civ && T.mode !== 'gone') { T.clock = Math.max(0, T.clock - KP.civT); return true; } return false; }
  let spillT = -9; const calm = () => { if (T.pol) { T.pol = false; T.clock = null; } }; // the politie gave up: nobody is coming, until he hits the truck again
  const hit = (hp) => { const ev = []; if (T.mode === 'cruise') T.mode = 'flee'; hitTruck(hp, ev, 'dbg'); return ev; }
  // a police car knocks him about with the back doors open: a crate goes out, one a SPILL seconds at most. Back in the box he can load another
  const spill = () => { if (!T.crates || !T.pol || T.t - spillT < SPILL) return 0; spillT = T.t; T.crates--; T.load = T.crates * KP.load / T.n; T.spilt = true; return 1; };
  return { T, step, civ, calm, spill, hit, laneOf, HALF, spec, chasers: () => T.ch.filter((C) => C.mode === 'chase').length };
}

// ---- in the game: the core on one of the ring's box trucks. o: { rw (js/ringweg.js), van (garage.stats()), spec, signTex, THREE, lam, toast, beep }
export function createKapingRun(o) {
  const { rw, THREE } = o, spec = TRUCKS[o.spec] || TRUCKS.lampas, cap = vanCrates(o.van && o.van.cargo), chCars = [], smoke = o.smoke || (() => {}); // (js/dents.js puffs on a spun-out chaser. Not on the truck from 30% down as design 2 asked: they rise from its cab, hidden behind the box from the chase camera, and cost ~10-25 draw calls)
  const amb = !!o.ambush; // (slice 3) the Lampas who wait for the scout: the escort's cars and their AI, no truck
  let pend = [], core = null, car = null, road = null, X = null, aU = 0, prevD = null, onRing = false, lastRing = null, qi = null, dbg = {}, out = null, box = null, keep = null, blink = 0, heat = 0;
  const R = rw.state, mod = (s, L) => ((s % L) + L) % L, LANES = [0, 1, 2].map((i) => rw.laneD({ ring: true, lane: i })), SHO = LANES[2] + 3.0; // the vluchtstrook's middle
  const fmtD = (d) => (d > 950 ? `${(d / 1000).toFixed(1).replace('.', ',')} km` : `${Math.max(0, Math.round(d / 10) * 10)} m`);
  let livT = null; const livTex = () => livT || (livT = o.signTex(spec.liv[0], spec.liv[1], spec.liv[2], 512, 102)); // the faction's made-up livery: 512 px, made once a run
  // a chaser's paint: its own copy of the paint material (street cars share one per colour, js/carmix.js repaint), ringweg repaints it when it recycles the car
  function paint(g, hex) { const u = g.userData; let m = u.paint; if (!m || !m.color) return; if (!u.ownPaint) { const c = m.clone(); g.traverse((q) => { if (q.material === m) q.material = c; }); u.paint = m = c; u.ownPaint = true; } m.color.setHex(hex); }
  function chaserCar() { const far = (c) => c.r !== R.cur || Math.abs(rw.ahead(c.r, R.s, c.s)) > 150, ok = (c) => !c.heavy && c.ring && !c.tgt && !c.guest && c.g.userData.paint && c.g.userData.mix !== 'taxi' && c.g.userData.mix !== 'van'; return rw.cars.find((c) => ok(c) && far(c)) || rw.cars.find(ok); }
  function freeCh(k) { const c = chCars[k]; if (!c) return; smoke(c.g, 0); c.lane = core ? core.laneOf(c.tgt.d) : 1; delete c.tgt; c.vv = c.v; chCars[k] = null; }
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
    for (const p of car.g.userData.liv || []) p.material = new p.material.constructor({ map: livTex() }); // (a material of its own, same program: the other box truck keeps its livery. Slice 1 set .map on a clone(), which went on drawing the old livery (seen from the side in the slice 2 test))
    place(); R.aimCar = car; R.aimLabel = `${spec.name} truck`; R.aimT = null; return 'ok';
  }
  function ambush() { // on the A10, or the oprit's lane beside it: two cars, no truck
    const r = rw.CWAY[R.cur.dir]; if (!r || R.y > 0.6) return; const B = o.B(), [lx, lz] = rw.lOf(B.x, B.z), q0 = rw.near(r, lx, lz, null); if (Math.abs(q0.d) > r.hw + 3) return;
    road = r; core = kapingCore({ spec, s: q0.s, d: 0, lanes: LANES, shoulder: SHO, afrit: 1e9, ambush: true });
  }
  function place() { const T = core.T; car.s = mod(T.s, road.L); car.vv = T.v; car.tgt.d = T.d; car.lane = T.mode === 'parked' || (T.mode === 'stop' && Math.abs(T.d - SHO) < 1.2) ? 9 : core.laneOf(T.d); car.g.visible = T.mode !== 'gone'; rw.place(car); } // (lane 9 on the vluchtstrook: nobody queues behind it)
  function release(keepCh) { if (!keepCh) chCars.forEach((c, k) => freeCh(k)); if (!car) return; tails(1, 0); delete car.tgt; car.lane = 2; car.g.visible = true; if (road && car.r === road) car.s = mod(R.s - 260, road.L); /* back in traffic behind the van, where js/ringweg.js recycles it: not on the spot of the next truck, nor back on the ring after its afrit */ (car.g.userData.liv || []).forEach((p, i) => { if (keep && keep[i] && p.material !== keep[i]) { p.material.dispose(); p.material = keep[i]; } }); car = null; keep = null; R.aimCar = null; if (box) box.visible = false; }
  // the tells: brake lights (the tail lamps swell) and the indicator (one lamp amber, blinking)
  function tails(k, side) { const t = car && car.g.userData.tail; if (!t) return; if (!amber) amber = new THREE.MeshBasicMaterial({ color: 0xffa21a });
    t.forEach((m, i) => { m.scale.setScalar(k); const ind = side && (i === 0 ? side > 0 : side < 0); if (!m.userData.base) m.userData.base = m.material; m.material = ind && blink % 0.5 < 0.25 ? amber : m.userData.base; }); }
  function boxMesh() { if (box) return box; const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d'); g.strokeStyle = '#ffd23a'; g.lineWidth = 6; g.setLineDash([14, 10]); g.strokeRect(5, 5, 118, 54);
    const t = new THREE.CanvasTexture(c); box = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 2.6), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); box.rotation.order = 'YXZ'; box.renderOrder = 4; rw.root.add(box); return box; }
  function lead(lane, s, half) { const s0 = mod(s, road.L); let best = null; for (const c of rw.cars) { if (c.tgt || !c.ring || c.r !== road || c.lane !== lane || !c.g.visible) continue; const g = rw.ahead(road, s0, c.s) - half - c.half; if (g > -4 && (!best || g < best.gap)) best = { gap: g, v: c.vv }; } return best; }
  // per frame, after js/ringweg.js moved the van. ctx: { B, t, hitT (get/set), damage(n), crash(rel), toast, beep, police(), leave() }
  function tick(dt, ctx) {
    const B = ctx.B; blink += dt;
    if (R.cur && R.cur.kind === 'ring') { onRing = true; lastRing = R.cur; }
    if (onRing && !ctx.noAuto && R.cur && R.cur.kind === 'afrit') { const [lx, lz] = rw.lOf(B.x, B.z), q = rw.near(lastRing, lx, lz, null); if (Math.abs(q.d) > lastRing.hw + 4.5) { ctx.leave(); return; } } // off the A10 through any afrit (clear of the uitvoegstrook, which runs past the vluchtstrook): a getaway if anything is in the back
    if (amb) { if (!core && !out && R.cur && (R.cur.kind === 'ring' || R.cur.kind === 'oprit')) ambush(); if (!core) return; if (ctx.politie && !core.T.pol) core.T.pol = true; if (R.cur.kind === 'afrit' || R.cur.kind === 'cross') core.T.t = Math.max(core.T.t, AMB.t + 1); }
    if (!core) { if (onRing && !out && R.cur.kind === 'ring' && !ctx.noAuto) { spawn(); if (core) { ctx.toast('KAPING', `${spec.who}: "${spec.name} truck on the A10 ahead of you, ${spec.crates} crates. Off at ${X.e.id}${X.e.name ? ' ' + X.e.name : ''}."${spec.ch.length ? ` ${spec.ch.length > 1 ? 'Two escort cars join at the first hit' : 'Hit it hard and they call a friend'}: ram them off, a hit on their back half spins them out.` : ''} Ram it until he gives up, then park in the box behind it. ${spec.clock} s after the first hit the politie joins in.`, 5.6); } } return; }
    // the van on the truck's carriageway, measured on it (js/ringweg.js may call the road under the van a ramp or a weefvak alongside)
    const T = core.T, an = rw.anchor, [lx, lz] = rw.lOf(B.x, B.z), q = rw.near(road, lx, lz, qi, 20); qi = q.i; const onRoad = Math.abs(q.d) < road.hw + 3 && Math.abs(q.y - R.y) < 1.6, a = rw.at(road, q.s), h = B.h - (an ? an.d : 0), cs = Math.sin(h) * a.tx + Math.cos(h) * a.tz;
    const vd = prevD == null || !onRoad ? 0 : (q.d - prevD) / Math.max(1e-3, dt); prevD = onRoad ? q.d : null;
    const van = onRoad ? { s: T.s - rw.ahead(road, q.s, car ? car.s : mod(T.s, road.L)), d: q.d, v: B.v * cs, vd, t: ctx.t, hitT: ctx.hitT, kick: (w) => shoveVan(B, (-a.tz * Math.cos(an ? an.d : 0) + a.tx * Math.sin(an ? an.d : 0)) * w, (a.tx * Math.cos(an ? an.d : 0) + a.tz * Math.sin(an ? an.d : 0)) * w), lean: () => slideAlong(B, Math.atan2(a.tx, a.tz) + (an ? an.d : 0), dt) } : { s: -1e9, d: 99, v: 0, vd: 0, t: ctx.t, hitT: ctx.hitT };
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
      else if (e.type === 'loaded') { ctx.beep(880, 0.25, 'triangle', 0.06); if (spec.got) ctx.toast(spec.got[0], spec.got[1], 4); else ctx.toast('GELADEN', `${T.crates} crates in the back${T.crates < spec.crates ? ` (the van holds ${cap}; ${spec.crates - T.crates} stay behind)` : ''}. Now off the A10: any afrit.`, 4); toExit(); if (box) box.visible = false; }
      else if (e.type === 'gone') { heat = 5; ctx.toast('WEG IS IE', `The ${spec.name} truck took ${X.e.id}. ${spec.who}: "${spec.id === 'abdavissies' ? '(whispers) Pity.' : 'Bro...'}" ${spec.id === 'veiling' || spec.id === 'bank' || spec.id === 'museum' ? 'There is one every day.' : isKroon(spec.id) ? 'The push goes on.' : `${spec.gang} heat +5.`}`, 3.6); release(true); toExit(); } // (the escort drops back on its own)
      else if (e.type === 'chaser') { const c = chaserCar(); if (c) { chCars[e.i] = c; c.r = road; c.tgt = { d: core.T.ch[e.i].d }; c.g.visible = true; paint(c.g, spec.paint || 0x333333); } if (amb) { if (!e.i) { ctx.toast('HINDERLAAG!', `The ${spec.gang} saw you coming: one on your bumper, one waiting on the vluchtstrook ahead. Ram them off (a hit on their back half spins them out, W ${ctx.bounty} each) or make your afrit.`, 4.6); ctx.beep(880, 0.1, 'square', 0.05); } } else ctx.toast('ACHTERVOLGER', `A ${spec.gang} car comes up behind you: it rams you, or cuts in ahead and brakes. Ram it off; hit its back half from the side and it spins out.`, 3.2); if (!amb) ctx.beep(330, 0.18, 'sawtooth', 0.05); }
      else if (e.type === 'spun') { const c = chCars[e.i]; if (c) smoke(c.g, 0.9); ctx.beep(200, 0.3, 'sawtooth', 0.05); ctx.crash(9); if (amb) ctx.spun(); }
      else if (e.type === 'bored') ctx.toast('ZE HAKEN AF', `The ${spec.gang} have had enough and drop back.`, 2.2);
      else if (e.type === 'police') { ctx.police(); }
    }
    // the escort on its cars; a spun-out one goes back to the traffic once it is far behind
    T.ch.forEach((C, k) => { const c = chCars[k]; if (!c) return; c.s = mod(C.s, road.L); c.vv = C.v; c.tgt.d = C.d; c.lane = C.mode === 'out' ? 9 : core.laneOf(C.d); rw.place(c); if (C.yaw) c.g.rotation.y += C.yaw; if ((C.mode === 'out' || C.mode === 'quit') && Math.hypot(c.g.position.x - lx, c.g.position.z - lz) > 220) freeCh(k); });
    if (car) { place(); tails(T.tell && T.tell.k === 'brake' ? (blink % 0.3 < 0.15 ? 3.4 : 2) : T.brake > 0 ? 3 : 1, T.tell && T.tell.k === 'swerve' ? T.tell.side : 0);
      R.aimCar = !R.aimT && onRoad && Math.abs(rw.ahead(road, R.s, car.s)) < 800 ? car : null; } // the sat-nav and the chevrons on the truck within 800 m
    if (R.aimT) { const XA = rw.EXITS.find((q) => q.e === R.aimT.exit), r = R.cur; if (r.kind === 'ring' && XA) { const sa = rw.afritS(r, XA); if (sa != null && rw.ahead(r, R.s, sa) < -120) toExit(); } }
  }
  function toExit() { const r = R.cur && R.cur.kind === 'ring' ? R.cur : road; if (!r) return; const q = rw.nextOn(r.dir, rw.ringS(r, R.s), 4).find((x) => x.d > 260 && x.X.ramps['afrit' + r.dir]); R.aimCar = null; R.aimT = q ? { exit: q.X.e } : null; }
  function hud() {
    if (!core) return ''; if (amb) { const n = core.chasers(); return n ? `<br><small class="kpt">HINDERLAAG · ${n} ${spec.gang}-auto${n > 1 ? "'s" : ''}</small>` : ''; }
    const T = core.T, ra = car ? rw.ahead(road, R.s, car.s) : 0, dist = ra > 0 ? Math.max(0, ra - HALF - 2.4) : Math.min(0, ra + HALF + 2.4), /* (signed: 'achter je' once Eddy is past it; slice 1 clamped it to 0) */ pct = Math.round(T.hp / spec.hp * 100), afr = Math.max(0, aU - T.s);
    let h = `<div class="kp"><b>DOELWIT</b> ${spec.name} <b>${pct}%</b>${T.mode === 'gone' ? ' · <b>weg</b>' : T.mode === 'parked' || T.mode === 'stop' ? ' · <b>vluchtstrook</b>' : ` · ${fmtD(Math.abs(dist))}${dist < 0 ? ' achter je' : ''} · afrit ${X.e.id} over ${fmtD(afr)}`}</div><div class="bar"><i style="width:${pct}%;background:#f2c14e"></i></div>`;
    if (T.tell && dist > -5 && dist < 60) h += `<small class="kpt">${T.tell.k === 'brake' ? '⚠ REMLICHTEN' : `⚠ KNIPPERLICHT ${T.tell.side > 0 ? 'rechts' : 'links'}`}</small> `;
    { const n = core.chasers(); if (n) h += `<small class="kpt">${n} achtervolger${n > 1 ? 's' : ''}</small> `; }
    if (T.crates || T.mode === 'parked') h += `<small>Kratten ${T.crates}/${T.n}${T.n < spec.crates ? ` (van holds ${cap})` : ''}</small> `;
    if (T.clock != null && !T.pol) { const c = Math.ceil(T.clock); h += `<br><span class="kpc">112 gebeld · ${c > 60 ? `${Math.floor(c / 60)}:${String(c % 60).padStart(2, '0')}` : `0:${String(c).padStart(2, '0')}`}</span>`; }
    return h;
  }
  const loading = () => (core && core.T.mode === 'parked' && core.T.load > 0 && !core.T.spilt && core.T.crates < core.T.n ? Math.min(1, core.T.load / KP.load) : null);
  function result(why) { const T = core ? core.T : null; return { f: spec.f, name: spec.name, fence: spec.fence, gang: spec.gang, spun: T ? T.ch.filter((C) => C.mode === 'spin' || C.mode === 'out').length : 0, crates: T ? T.crates : 0, stopped: !!T && T.hp <= 0, hits: T ? T.hits : 0, hp: T ? T.hp : spec.hp, clock: T ? T.clock : null, pol: !!T && T.pol, gone: !!T && T.mode === 'gone', heat, why: why || '', spawned: !!core }; }
  function end() { release(); if (box) { box.visible = false; } R.aimCar = null; R.aimLabel = null; R.aimT = null; out = true; }
  // debug (design 2 section 6): spawn(m) m ahead in Eddy's lane, hit(hp), park() the van in the loading box
  const debug = { spawn: (m = 25) => spawn(m, 'same', 0), /* (from standing: gas alone catches it) */ lane: (i) => { if (!core) return 'no truck'; core.T.d = core.T.dWant = LANES[i]; return LANES[i]; }, /* (a side view of the livery) */ hit: (hp = 100) => { if (!core) return 'no truck'; pend.push(...core.hit(hp)); return core.T.hp; },
    park: () => { const B = o.B && o.B(); if (!core || !core.T.box || !B) return 'not parked'; const T = core.T, sb = mod(T.box.s, road.L), p = rw.pos(road, sb, T.box.d), [wx, wz] = rw.wOf(p[0], p[1]), a = rw.at(road, sb), an = rw.anchor, h = Math.atan2(a.tx, a.tz) + (an ? an.d : 0);
      Object.assign(B, { x: wx, z: wz, h, hp: h, vh: h, v: 0, yr: 0 }); R.cur = road; R.s = sb; R.d = T.box.d; R.i = null; R.y = p[2]; prevD = null; qi = null; return { x: wx, z: wz }; },
    clock: (s) => { if (core) core.T.clock = s; return s; },
    chasers: () => (core ? core.T.ch.map((C, k) => ({ mode: C.mode, plan: C.plan, hp: Math.round(C.hp), gap: +(C.s - core.T.s).toFixed(1), d: +C.d.toFixed(2), v: +C.v.toFixed(1), car: !!chCars[k] })) : null),
    get state() { return core ? { spec: spec.id, ch: core.T.ch.length, mode: core.T.mode, hp: core.T.hp, v: +core.T.v.toFixed(1), d: +core.T.d.toFixed(2), gap: car ? +(rw.ahead(road, R.s, car.s)).toFixed(1) : null, clock: core.T.clock, pol: core.T.pol, crates: core.T.crates, n: core.T.n, hits: core.T.hits, tell: core.T.tell && core.T.tell.k, afrit: X && X.e.id, toAfrit: Math.round(aU - core.T.s), van: { onRoad: dbg.onRoad, d: +(dbg.qd || 0).toFixed(2), v: +(dbg.vv || 0).toFixed(1) } } : null; } };
  return { tick, hud, loading, result, end, spawn, debug, calm: () => { if (core) core.calm(); }, spill: () => (core ? core.spill() : 0), get carried() { return core ? core.T.crates : 0; }, get politie() { return !!core && core.T.pol; }, get core() { return core; }, get on() { return !!core; }, cap };
}
