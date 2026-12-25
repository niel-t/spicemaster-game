// Engine sound (Tristan 2026-12-07: "Eddy's van should sound like a VW Transporter T5 2.5 TDI"; the synthesised first go was
// "garbage, look for real recordings"). Every engine is now real recordings (CC0, freesound; see assets/audio/CREDITS.md),
// cut into seamless loops at known revs (assets/audio/engines/*.wav, cut by tools/engines/extract.js):
//   · the van: a VW T4 TD van's own start and idle, a VW TDI recorded in the engine bay at ~1400 and ~2900 rpm on the road,
//     and a turbo diesel at ~3700 rpm. The loops play together and crossfade by the rpm, each pitched to the exact revs
//     (playbackRate), louder and brighter on the gas, duller on the overrun. The gearbox, clutch and starter come from
//     driveModel(): six gears with the T5's spacing, revs that dip on each shift, the starter recording when Eddy gets in.
//   · traffic: a Peugeot and a Mini idling, a BMW M6 (the Countach and other fancy cars), a truck idling and climbing a hill,
//     all pitched with their speed through a simple automatic; the road noise of a BMW i3 at 60-100 km/u under every car
//     that moves (the electric Kaasla politie is only that: tyres and a motor whine).
// Cars are found through trackEngine(obj, type), which vehicles.js / truck.js / rit.js call for every car they build: a car
// that moved in the last 12 s idles, a parked one is silent. Only the nearest few play (3 on a phone, 6 elsewhere), quieter,
// duller and doppler-shifted with distance and panned by where they are on screen.
// (2026-12-25, "at full throttle it keeps playing the loop of the top speed acceleration") Three things made that: the high-rev recording
// climbed 14% in its one second and jumped back (flattened now: tools/engines/flatten.py), the engine was on full load as long as the
// pedal was down, and a loop came round on the beat. So the load now follows what the engine really does: hard work while the speed
// rises, and once it can't go any faster it changes up if it can and hums along. And no loop plays twice the same way: every so often it
// goes on from another place in the recording, faded over, with the revs wandering a hair like a real engine's.
// Use: main.js calls bindEngines(getCtx) once and engines.update(dt, info) every frame; engines.silence() while paused.
import { IS_PHONE } from './mobile.js';

// ---- the car types
export const ENGINE_TYPES = ['t5', 'diesel4', 'petrol4', 'aircool', 'twin', 'v12', 'truck', 'ev'];
const TI = Object.fromEntries(ENGINE_TYPES.map((t, i) => [t, i]));
// which engine a car model has, by its name (vehicles.js CAR_MODELS .n)
export function engineFor(name = '') {
  const n = String(name).toLowerCase();
  if (/kaasla|tesla|ev\b|elektr/.test(n)) return 'ev';
  if (/kever|t3|bus\b/.test(n)) return 'aircool';
  if (/eend|daf|2cv/.test(n)) return 'twin';
  if (/countach|lambo|phantom|rolls/.test(n)) return 'v12';
  if (/kangoo|taxi|diesel|mercedes|e-klasse|sprinter/.test(n)) return 'diesel4';
  if (/oofmobiel|transporter|t5/.test(n)) return 't5';
  if (/truck|vracht|coach|bus|tractor|kaasliner/.test(n)) return 'truck';
  return 'petrol4';
}

// ---- the registry of cars that can make a noise. WeakRefs, so a district that is torn down is forgotten.
const REG = [];
const HAS_WEAK = typeof WeakRef === 'function';
export function trackEngine(obj, type) {
  if (!obj || !obj.userData) return obj;
  if (type) obj.userData.eng = type;
  if (!obj.userData.engT) { obj.userData.engT = 1; REG.push({ ref: HAS_WEAK ? new WeakRef(obj) : null, obj: HAS_WEAK ? null : obj, x: 0, z: 0, vx: 0, vz: 0, sp: 0, acc: 0, run: 0, seen: false, gear: 1 }); }
  return obj;
}
// a clone (oof.clone(true)) copies userData.engT: let it register as a new car
export function untrackedClone(obj) { if (obj && obj.userData) delete obj.userData.engT; return obj; }

// ---- the van's gearbox, clutch and starter (also used for borrowed cars with their own type's numbers)
// rpm per km/u in each gear (T5 2.5 TDI six-speed, roughly: 1st runs out near 40, 6th does 155 at ~3200), idle, top
const BOX = {
  t5: { idle: 800, max: 4500, r: [0, 112, 62, 40, 29.5, 23.5, 20.5], rev: 118, up: [1900, 3600], down: 1150 },
  diesel4: { idle: 820, max: 4800, r: [0, 120, 66, 43, 32, 26], rev: 125, up: [2000, 3800], down: 1150 },
  petrol4: { idle: 850, max: 6200, r: [0, 130, 76, 51, 38, 31], rev: 130, up: [2400, 5200], down: 1300 },
  aircool: { idle: 900, max: 4800, r: [0, 150, 85, 56, 40], rev: 150, up: [2400, 4300], down: 1300 },
  twin: { idle: 900, max: 5500, r: [0, 190, 105, 68, 50], rev: 190, up: [2800, 5000], down: 1500 },
  v12: { idle: 1000, max: 7800, r: [0, 120, 80, 60, 47, 39], rev: 120, up: [3200, 7200], down: 1800 },
  truck: { idle: 600, max: 2300, r: [0, 260, 170, 115, 80, 58, 44, 36, 30], rev: 260, up: [1350, 1900], down: 900 },
  ev: { idle: 0, max: 12000, r: [0, 250], rev: 250, up: [99999, 99999], down: 0 },
};
export function driveModel(type = 't5') {
  const S = { type, gear: 0, rpm: 0, load: 0, shift: 0, shiftTo: 0, start: -1, on: false, roll: 0, flags: 0, acc: 0, pv: null, flat: 0, top: 0 }; // acc: how fast the speed rises (m/s2, smoothed), flat: seconds on the gas without getting faster, top: the speed that was (km/h)
  const box = () => BOX[S.type] || BOX.petrol4;
  return {
    S,
    setType(t) { if (t !== S.type) { S.type = t; S.gear = 0; } },
    ignition(on) { if (on && !S.on) { S.on = true; S.start = 0; S.gear = 0; } else if (!on) { S.on = false; S.start = -1; } },
    // v: signed speed in m/s, thr: the pedal (-1 brake/reverse .. 1 full gas), dt seconds
    step(dt, v, thr) {
      const b = box(), kmh = Math.abs(v) * 3.6, ev = S.type === 'ev';
      S.roll = Math.abs(v); S.flags = 0;
      if (dt > 0) { const a = S.pv == null ? 0 : Math.max(-12, Math.min(12, (Math.abs(v) - S.pv) / dt)); S.pv = Math.abs(v); S.acc += (a - S.acc) * Math.min(1, dt * 4);
        if (thr < 0.1 || Math.abs(S.acc) > 1) S.flat = 0; else if (Math.abs(S.acc) < 0.45 && kmh > 25) S.flat += dt; if (S.flat > 0.7) S.top = kmh; else if (kmh < S.top - 5) S.top = 0; }
      const flatOut = S.flat > 0.7; // this is as fast as it goes
      if (!S.on) { S.rpm += (0 - S.rpm) * Math.min(1, dt * 2.5); S.load = -0.2; return S; } // switched off: it shudders to a stop
      if (S.start >= 0 && !ev) { // the starter cranks for half a second, it catches, flares and settles
        S.start += dt; const t = S.start;
        if (t < 0.55) { S.rpm = 230 + 40 * Math.sin(t * 40); S.load = 0.05; S.flags = 2; }
        else if (t < 0.9) { S.rpm = b.idle * 1.45; S.load = 0.5; }
        else if (t < 1.6) { S.rpm += (b.idle - S.rpm) * Math.min(1, dt * 4); S.load = 0.2; }
        else S.start = -1;
        if (t < 1.6 && kmh < 3) return S; S.start = -1;
      }
      if (ev) { S.gear = 1; S.rpm = kmh * b.r[1]; S.load = Math.max(-0.4, thr); return S; }
      if (v < -0.3 || (thr < -0.1 && kmh < 1.5 && v <= 0.05)) { // reverse: one low gear and its whine
        S.gear = -1; S.rpm = Math.max(b.idle, kmh * b.rev + (thr < 0 ? b.idle * 0.4 : 0)); S.load = thr < 0 ? 0.45 : 0.1; if (kmh > 0.5) S.flags = 1; return S;
      }
      if (S.gear <= 0) S.gear = 1;
      if (S.shift > 0) { // between gears: clutch down, off the gas, the revs fall towards the next gear
        S.shift -= dt; const tgt = Math.max(b.idle, kmh * b.r[S.shiftTo]);
        S.rpm += (tgt - S.rpm) * Math.min(1, dt * 9); S.load = -0.25;
        if (S.shift <= 0) S.gear = S.shiftTo; return S;
      }
      const g = S.gear, gr = kmh * b.r[g], pos = Math.max(0, thr);
      const up = b.up[0] + (b.up[1] - b.up[0]) * pos;
      if (g < b.r.length - 1 && gr > up && kmh > 8) { S.shift = 0.22 + 0.16 * pos + (S.type === 'truck' ? 0.3 : 0); S.shiftTo = g + 1; return this.step(0, v, thr); }
      if (flatOut && g < b.r.length - 1 && kmh * b.r[g + 1] > b.up[0] * 0.92) { S.shift = 0.34; S.shiftTo = g + 1; return this.step(0, v, thr); } // no faster than this: the next gear up, and the revs come down
      if (g > 1 && (gr < b.down || (pos > 0.85 && !S.top && kmh * b.r[g - 1] < b.up[1] * 0.78 && gr < b.up[0] * 0.95))) { S.shift = 0.18; S.shiftTo = g - 1; return this.step(0, v, thr); }
      let rpm = gr;
      if (g === 1 && kmh < 14) rpm = Math.max(gr, b.idle + (pos > 0.02 ? (b.up[0] - b.idle) * (0.35 + 0.5 * pos) * Math.max(0, 1 - kmh / 14) : 0)); // pulling away: the clutch slips
      rpm = Math.max(b.idle, Math.min(b.max, rpm));
      S.rpm += (rpm - S.rpm) * Math.min(1, dt * 14);
      const work = Math.max(0.25, Math.min(1, 0.25 + Math.max(0, S.acc) * 0.4)); // foot down and still speeding up: all of it; at its top speed: a quarter
      S.load = thr > 0.02 ? 0.2 + 0.8 * thr * (kmh < 12 ? 1 : work) : kmh > 4 ? -0.35 : 0.12; // gas / on the overrun (no fuel) / idling
      if (rpm >= b.max - 1) S.load = 0.15 * Math.random(); // the limiter
      return S;
    },
  };
}


// ---- the recordings: each loop with the revs it plays at speed 1.0 for that type (rate = rpm / at)
const FILES = ['van_start', 'van_idle', 'van_1400', 'van_2900', 'van_3700', 'car_idle', 'car_idle2', 'sport_idle', 'sport_rev', 'truck_idle', 'truck_load', 'road'];
const VAN = [['van_idle', 800], ['van_1400', 1130], ['van_2900', 2330, 3150], ['van_3700', 2940, 3900]]; // matched by firing pulses: the T5's five cylinders fire at rpm/24. A third number: up to these revs it plays alone (the 2900 one is four seconds long and steady: the best one to cruise on)
const PROF = {
  t5: { layers: VAN, start: 'van_start', vol: 1.0 },
  diesel4: { layers: [['van_idle', 1000], ['van_1400', 1410], ['van_2900', 2910, 3300], ['van_3700', 3675, 4300]], start: 'van_start', vol: 0.85 },
  petrol4: { layers: [['car_idle2', 890]], vol: 0.6 },
  aircool: { layers: [['car_idle', 750]], vol: 0.9 },
  twin: { layers: [['car_idle2', 1780]], vol: 0.6 },
  v12: { layers: [['sport_idle', 1000], ['sport_rev', 3600]], vol: 0.75 },
  truck: { layers: [['truck_idle', 570], ['truck_load', 840]], vol: 1.1 },
  ev: { layers: [], vol: 1.0 },
};
let bank = null, bankP = null;
export function loadEngineBank(ac, base = './assets/audio/engines/') {
  if (bankP) return bankP;
  bankP = Promise.all(FILES.map((f) => fetch(base + f + '.wav').then((r) => { if (!r.ok) throw new Error(f + ' HTTP ' + r.status); return r.arrayBuffer(); })
    .then((a) => new Promise((res, rej) => ac.decodeAudioData(a, res, rej))).then((b) => [f, b])))
    .then((l) => (bank = Object.fromEntries(l)));
  return bankP;
}
// one engine as a little graph: every layer loops, the gains crossfade them; then the tone (load), the distance, the side
export function makeVoice(ac, B, type, dest) {
  const P = PROF[type] || PROF.petrol4, now = ac.currentTime;
  const out = ac.createGain(), lp = ac.createBiquadFilter(), pan = ac.createStereoPanner ? ac.createStereoPanner() : null, tone = ac.createBiquadFilter();
  out.gain.value = 0; lp.type = 'lowpass'; lp.frequency.value = 16000; lp.Q.value = 0.5; tone.type = 'lowpass'; tone.frequency.value = 6000; tone.Q.value = 0.6;
  tone.connect(lp); lp.connect(out); if (pan) { out.connect(pan); pan.connect(dest); } else out.connect(dest);
  // a loop that never comes round the same way: now and then a second copy takes over from another place in the recording
  const source = (name, rate, off) => { const s = ac.createBufferSource(), f = ac.createGain(); s.buffer = B[name]; s.loop = true; s.playbackRate.value = rate; s.connect(f); s.start(ac.currentTime, off); return { s, f }; };
  const mk = (name) => { const g = ac.createGain(); g.gain.value = 0; const c = source(name, 1, Math.random() * B[name].duration); c.f.connect(g); return { name, g, cur: c, old: null, rate: 1, next: now + 0.5 + Math.random() * 0.6 * B[name].duration }; };
  const FADE = 0.24, UP = new Float32Array(17).map((_, i) => Math.sin(i / 16 * Math.PI / 2)), DOWN = UP.slice().reverse();
  const go = (L, rate, t, k) => { L.rate = rate; L.cur.s.playbackRate.setTargetAtTime(rate, t, k); if (L.old) L.old.s.playbackRate.setTargetAtTime(rate, t, k); };
  const turn = (L, t) => { if (t < L.next) return; const d = B[L.name].duration, o = L.cur; L.next = t + FADE + Math.max(0.35, d * (0.35 + 0.45 * Math.random()));
    const c = source(L.name, L.rate, Math.random() * d); c.f.gain.setValueCurveAtTime(UP, t, FADE); c.f.connect(L.g); o.f.gain.cancelScheduledValues(t); o.f.gain.setValueCurveAtTime(DOWN, t, FADE); o.s.stop(t + FADE + 0.02); o.s.onended = () => { try { o.f.disconnect(); } catch (e) { /* gone */ } if (L.old === o) L.old = null; }; L.old = o; L.cur = c; };
  const layers = P.layers.map(([n, at, to]) => Object.assign(mk(n), { at, from: at, to: to || at })), wob = Math.random() * 9;
  for (let i = 1; i < layers.length; i++) if (layers[i].to !== layers[i].at) layers[i].from = Math.max(layers[i].at, i === layers.length - 1 ? layers[i].to : 0); // (the top one comes in fully only up there)
  const road = mk('road'); road.g.connect(lp); // tyres and wind skip the engine's tone filter
  for (const l of layers) l.g.connect(tone);
  let dead = false;
  return {
    type,
    // rpm, load (-1..1), gain, pan (-1..1), dist lowpass Hz, roll speed m/s, dop (pitch factor)
    set(rpm, load, gain, pn, lpHz, roll, dop = 1) {
      if (dead) return; const t = ac.currentTime, k = 0.045;
      if (rpm > 500) rpm *= 1 + 0.005 * Math.sin(t * 1.9 + wob) + 0.004 * Math.sin(t * 5.3 + wob * 2) + 0.0025 * Math.sin(t * 13.7); // no engine turns like a clock
      const n = layers.length, w = new Array(n).fill(0);
      if (!n) { /* electric: tyres and the motor (the road layer) only */ }
      else if (n === 1 || rpm <= layers[0].to) w[0] = 1;
      else if (rpm >= layers[n - 1].from) w[n - 1] = 1;
      else { let i = 0; while (rpm > layers[i + 1].from) i++; const x = Math.max(0, Math.log(rpm / layers[i].to) / Math.log(layers[i + 1].from / layers[i].to)); w[i] = Math.cos(x * Math.PI / 2); w[i + 1] = Math.sin(x * Math.PI / 2); }
      for (let j = 0; j < n; j++) {
        const L = layers[j];
        L.g.gain.setTargetAtTime(w[j], t, k);
        go(L, Math.max(0.45, Math.min(2.6, rpm / L.at * dop)), t, k); if (w[j] > 0.02) turn(L, t);
      }
      const pl = Math.max(0, load);
      tone.frequency.setTargetAtTime(load < 0 ? 1300 : 2600 + 9000 * pl, t, 0.06);
      turn(road, t); road.g.gain.setTargetAtTime(Math.min(1.2, Math.pow(roll / 25, 1.4)) * (1 + 0.1 * Math.sin(t * 0.9 + wob) + 0.06 * Math.sin(t * 2.3)) * (type === 'ev' ? 1.4 : 0.55), t, 0.08);
      go(road, Math.max(0.6, Math.min(1.5, (0.7 + roll / 60) * dop)), t, 0.08);
      out.gain.setTargetAtTime(gain * P.vol * (load < 0 ? 0.62 : 0.8 + 0.35 * pl), t, 0.06);
      lp.frequency.setTargetAtTime(Math.max(300, Math.min(16000, lpHz)), t, 0.08);
      if (pan) pan.pan.setTargetAtTime(Math.max(-1, Math.min(1, pn)), t, 0.06);
    },
    start() { if (!P.start || !B[P.start]) return 0; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = B[P.start]; g.gain.value = P.vol * 0.9; s.connect(g).connect(lp); s.start(); return B[P.start].duration; },
    kill(fade = 0.15) { if (dead) return; dead = true; const t = ac.currentTime; out.gain.cancelScheduledValues(t); out.gain.setTargetAtTime(0, t, fade / 3); for (const x of [...layers, road]) for (const c of [x.cur, x.old]) { if (c) try { c.s.stop(t + fade + 0.05); } catch (e) { /* stopped */ } } setTimeout(() => { try { out.disconnect(); } catch (e) { /* gone */ } }, (fade + 0.2) * 1000); },
  };
}

// ---- the game side: which cars play, how loud, where
// (2026-12-07, Tristan: "make the noises of passing cars disappear it's horrible") other cars are silent; only the car Eddy
// drives has an engine. Flip TRAFFIC to bring the pass-by voices back.
const TRAFFIC = false;
export function createEngines(getCtx) {
  const MAXV = IS_PHONE ? 3 : 6, RANGE = 75, MASTER = 0.8;
  let bus = null, loading = false, failed = false, scanT = 0, lastT = 0;
  const me = driveModel('t5'); let myObj = null, myOn = false, myVoice = null, myType = null, startUntil = 0;
  const slots = []; // { e: registry entry, v: voice }
  const ctx = () => { try { const ac = getCtx(); if (ac && ac.state === 'suspended') ac.resume().catch(() => {}); return ac; } catch (e) { return null; } };
  function boot() {
    if (bank || loading || failed) return !!bank; const ac = ctx(); if (!ac) return false; loading = true;
    loadEngineBank(ac).then(() => { bus = ac.createGain(); bus.gain.value = MASTER; bus.connect(ac.destination); loading = false; })
      .catch((e) => { failed = true; loading = false; console.warn('engine sound off:', e && e.message); });
    return false;
  }
  // a registry car's motion, from where it is now and where it was at the last look
  function look(e, o, dt) {
    const m = o.matrixWorld.elements, x = m[12], z = m[14];
    if (!e.seen) { e.x = x; e.z = z; e.seen = true; return; }
    const vx = (x - e.x) / dt, vz = (z - e.z) / dt, sp = Math.hypot(vx, vz); e.x = x; e.z = z;
    if (sp > 70) { e.vx = e.vz = e.sp = 0; return; } // put down somewhere else (a pool): not a drive
    const k = Math.min(1, dt * 4), sp0 = e.sp;
    e.vx += (vx - e.vx) * k; e.vz += (vz - e.vz) * k; e.sp = Math.hypot(e.vx, e.vz); e.acc += ((e.sp - sp0) / dt - e.acc) * k;
    if (e.sp > 0.8) e.run = 12; else e.run = Math.max(0, e.run - dt);
  }
  function shown(o) { let p = o; while (p) { if (!p.visible) return false; if (p.isScene) return true; p = p.parent; } return false; }
  // a traffic car's automatic box: rpm and load from its speed and how it is speeding up
  function auto(e, type) {
    const b = BOX[type] || BOX.petrol4, kmh = e.sp * 3.6;
    if (type === 'ev') return { rpm: 0, load: 0.3 };
    if (kmh < 2) { e.gear = 1; return { rpm: b.idle, load: 0.1 }; }
    let g = e.gear || 1; const n = b.r.length - 1, up = (b.up[0] + b.up[1]) / 2 * (e.acc > 1 ? 1.1 : 0.85);
    while (g < n && kmh * b.r[g] > up) g++; while (g > 1 && kmh * b.r[g] < b.down) g--; e.gear = g;
    const rpm = Math.max(b.idle, Math.min(b.max, kmh * b.r[g] + (g === 1 && kmh < 12 ? (1 - kmh / 12) * 600 : 0)));
    return { rpm, load: Math.max(-0.35, Math.min(1, 0.3 + e.acc * 0.35)) };
  }
  const objOf = (e) => (e.ref ? e.ref.deref() : e.obj);
  // info: { ear: {x, z} where Eddy is, right: {x, z} the camera's right on the ground, earV: {x, z} his velocity,
  //         drive: { obj, type, v, thr } | null when he is at the wheel of something with an engine }
  function update(dt, info) {
    if (failed) return;
    lastT += dt;
    const d = info.drive;
    if (d && d.obj) {
      if (myObj !== d.obj) { myObj = d.obj; me.setType(d.type || 'petrol4'); me.ignition(false); me.S.rpm = 0; }
      if (!myOn) { myOn = true; me.ignition(true); }
    } else if (myOn) { myOn = false; me.ignition(false); }
    // the traffic: look over every tracked car now and then, keep the nearest running few
    const ex = info.ear.x, ez = info.ear.z;
    scanT -= dt;
    let want = null;
    if (TRAFFIC && scanT <= 0) {
      const sdt = 0.1 - scanT; scanT = 0.1;
      const cand = [];
      for (let i = REG.length - 1; i >= 0; i--) {
        const e = REG[i], o = objOf(e);
        if (!o) { REG.splice(i, 1); continue; }
        if (o === myObj || !shown(o)) { e.seen = false; e.run = 0; continue; }
        const m = o.matrixWorld.elements, dx = m[12] - ex, dz = m[14] - ez;
        if (Math.abs(dx) > RANGE + 20 || Math.abs(dz) > RANGE + 20) { e.seen = false; e.run = 0; continue; }
        look(e, o, sdt); if (e.run <= 0) continue;
        const dd = Math.hypot(dx, dz); if (dd > RANGE) continue;
        const ty = o.userData.eng || 'petrol4', loud = (ty === 'truck' ? 1.5 : ty === 'ev' ? 0.5 : 1) * (0.6 + Math.min(1, e.sp / 15) * 0.6);
        e.dd = dd; e.o = o; e.ty = ty; cand.push([loud / (1 + dd), e]);
      }
      cand.sort((a, b) => b[0] - a[0]);
      want = new Set(cand.slice(0, MAXV).map((c) => c[1]));
    }
    const anything = myObj || slots.length || (want && want.size);
    if (!anything) return;
    if (!boot()) return;
    const ac = ctx(); if (!ac || !bus) return;
    // Eddy's own engine
    if (myObj) {
      const S = me.step(Math.min(dt, 0.05), d ? d.v : 0, d ? d.thr : 0);
      if (myVoice && myType !== S.type) { myVoice.kill(); myVoice = null; }
      if (!myVoice && (myOn || S.rpm > 60)) { myVoice = makeVoice(ac, bank, S.type, bus); myType = S.type; const sd = myOn && S.start >= 0 ? myVoice.start() : 0; startUntil = lastT + (sd ? Math.min(1.2, sd * 0.7) : 0); }
      if (myVoice) {
        const fadeIn = startUntil > lastT ? 0 : 1, off = !myOn ? Math.max(0, Math.min(1, S.rpm / 500)) : 1;
        myVoice.set(Math.max(S.rpm, 300), S.load, 0.9 * fadeIn * off, 0, 16000, S.roll * 0.6); // (2026-12-08, "the sound is completely different" town vs snelweg) the same engine either way: at motorway speed the tyre/wind layer drowned it, so it rises gently and the T5 stays on top
        if (!myOn && S.rpm < 60) { myVoice.kill(0.3); myVoice = null; myObj = null; }
      } else if (!myOn) myObj = null;
    }
    if (want) {
      for (let i = slots.length - 1; i >= 0; i--) if (!want.has(slots[i].e) || slots[i].v.type !== slots[i].e.ty) { slots[i].v.kill(); slots.splice(i, 1); }
      for (const e of want) if (!slots.some((s) => s.e === e)) slots.push({ e, v: makeVoice(ac, bank, e.ty, bus) });
    }
    for (const s of slots) {
      const e = s.e, o = e.o; if (!o) continue;
      const m = o.matrixWorld.elements, dx = m[12] - ex, dz = m[14] - ez, dd = Math.hypot(dx, dz) || 0.01;
      const a = auto(e, e.ty);
      // doppler: coming closer sounds higher, going away lower
      const ux = dx / dd, uz = dz / dd, vr = (e.vx - (info.earV ? info.earV.x : 0)) * ux + (e.vz - (info.earV ? info.earV.z : 0)) * uz;
      const dop = Math.max(0.8, Math.min(1.25, 343 / (343 + vr)));
      const fall = Math.max(0, 1 - Math.max(0, dd - RANGE * 0.7) / (RANGE * 0.3));
      const gain = Math.min(1, 6 / (dd + 2)) * fall * 0.85, pan = Math.max(-1, Math.min(1, (dx * info.right.x + dz * info.right.z) / (dd + 4))) * 0.85;
      s.v.set(a.rpm, a.load, gain, pan, 16000 / (1 + dd / 14), e.sp, dop);
    }
  }
  function silence() { for (const s of slots) s.v.kill(); slots.length = 0; if (myVoice) { myVoice.kill(); myVoice = null; myObj = null; myOn = false; } }
  return { update, silence, model: me, get voices() { return slots.length + (myVoice ? 1 : 0); }, get live() { return !!bank; }, get kinds() { return slots.map((s) => s.e.ty + ' ' + Math.round(s.e.dd || 0) + 'm ' + Math.round(s.e.sp * 3.6) + 'km/u'); } };
}

let shared = null;
export function bindEngines(getCtx) { shared = createEngines(getCtx); return shared; }
export const engines = { update: (dt, info) => { if (shared) shared.update(dt, info); }, silence: () => { if (shared) shared.silence(); }, get api() { return shared; } };
