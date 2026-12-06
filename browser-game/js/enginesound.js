// Engine sound (Tristan 2026-12-07: "Eddy's van should sound like a VW Transporter T5 2.5 TDI, the five-cylinder diesel").
// Everything is synthesised live with Web Audio, no recordings: one AudioWorklet ('sme-engines') runs every engine in the
// game as a voice, so a street full of traffic costs one node. Each voice is built the way an engine actually makes noise:
//   · the firing pulses: a crank that turns at the rpm and fires its cylinders in order, each a sharp pressure pulse that
//     rings the exhaust and the body (a few resonances), duller off the gas and brighter on it. Five cylinders that are never
//     quite equal (manifold lengths, injectors) give the T5 its lumpy, warbling five-pot beat.
//   · diesel clatter: every combustion of a diesel knocks; a short burst of metallic noise per firing, loudest at idle and
//     pulling hard at low revs, nearly gone on the overrun (no fuel, no knock), plus the pumpe-düse injector tick.
//   · the turbo: it spools up with load and revs (with lag) and whistles, then winds down with a falling whistle when you lift.
//   · intake/exhaust rush, the tyres on the road (most of what a car on the snelweg sounds like), and the straight-cut whine
//     of reverse gear. Electric cars (the Kaasla politie) have no engine: a motor whine and the AVAS hum they must make
//     below 20 km/u.
// The van is a manual gearbox driven for you: six gears with the T5's spacing, shifts that dip the revs, the clutch slipping
// when it pulls away, and a starter that cranks and catches when Eddy gets in (driveModel()). Traffic gets a simple automatic
// per car type. Cars are found through trackEngine(obj, type), which vehicles.js / truck.js / rit.js call for every car
// they build: a car that has moved in the last 12 s idles, a parked one is silent. Only the nearest few play (3 on a phone,
// 6 elsewhere), quieter, duller and doppler-shifted with distance and panned by where they are on screen.
// Use: main.js calls bindEngines(getCtx) once and engines.update(dt, info) every frame; engines.silence() while paused.
import { IS_PHONE } from './mobile.js';

// ---- the car types (index = the worklet's type number)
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
  const S = { type, gear: 0, rpm: 0, load: 0, shift: 0, shiftTo: 0, start: -1, on: false, roll: 0, flags: 0 };
  const box = () => BOX[S.type] || BOX.petrol4;
  return {
    S,
    setType(t) { if (t !== S.type) { S.type = t; S.gear = 0; } },
    ignition(on) { if (on && !S.on) { S.on = true; S.start = 0; S.gear = 0; } else if (!on) { S.on = false; S.start = -1; } },
    // v: signed speed in m/s, thr: the pedal (-1 brake/reverse .. 1 full gas), dt seconds
    step(dt, v, thr) {
      const b = box(), kmh = Math.abs(v) * 3.6, ev = S.type === 'ev';
      S.roll = Math.abs(v); S.flags = 0;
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
      if (g > 1 && (gr < b.down || (pos > 0.85 && kmh * b.r[g - 1] < b.up[1] * 0.78 && gr < b.up[0] * 0.95))) { S.shift = 0.18; S.shiftTo = g - 1; return this.step(0, v, thr); }
      let rpm = gr;
      if (g === 1 && kmh < 14) rpm = Math.max(gr, b.idle + (pos > 0.02 ? (b.up[0] - b.idle) * (0.35 + 0.5 * pos) * Math.max(0, 1 - kmh / 14) : 0)); // pulling away: the clutch slips
      rpm = Math.max(b.idle, Math.min(b.max, rpm));
      S.rpm += (rpm - S.rpm) * Math.min(1, dt * 14);
      S.load = thr > 0.02 ? 0.2 + 0.8 * thr : kmh > 4 ? -0.35 : 0.12; // gas / on the overrun (no fuel) / idling
      if (rpm >= b.max - 1) S.load = 0.15 * Math.random(); // the limiter
      return S;
    },
  };
}

// ---- the worklet: every voice, synthesised sample by sample
const WORKLET = String.raw`
const SR = sampleRate;
// per type: cylinders, timing/amplitude unevenness per cylinder, body resonances [Hz, Q, gain], lowpass [off gas, on gas],
// clatter (amount, band, injector band), turbo (amount, whistle range), flow, volume
const T = [
  { cyl: 5, off: [0, 0.05, -0.035, 0.04, -0.06], amp: [1, 0.84, 0.95, 0.78, 0.9], res: [[92, 1.5, 1.1], [235, 2.4, 0.6], [610, 3.2, 0.32]], lp: [380, 1900], clat: 1.0, cf: 2300, cf2: 5600, turbo: 1, tf: [2300, 7600], flow: 0.6, vol: 1.0 }, // t5
  { cyl: 4, off: [0, 0.03, -0.02, 0.025], amp: [1, 0.9, 0.96, 0.88], res: [[118, 1.6, 1.0], [300, 2.4, 0.55], [720, 3, 0.3]], lp: [420, 2000], clat: 0.85, cf: 2600, cf2: 6000, turbo: 0.6, tf: [2600, 8200], flow: 0.5, vol: 0.9 }, // diesel4
  { cyl: 4, off: [0, 0.012, -0.01, 0.008], amp: [1, 0.96, 0.98, 0.95], res: [[130, 1.4, 1.0], [420, 2.2, 0.5], [1100, 3, 0.25]], lp: [500, 2600], clat: 0, cf: 3000, cf2: 7000, turbo: 0, tf: [3000, 9000], flow: 0.7, vol: 0.75 }, // petrol4
  { cyl: 4, off: [0, 0.07, -0.05, 0.06], amp: [1, 0.72, 0.92, 0.7], res: [[105, 1.2, 1.2], [340, 2, 0.6], [900, 2.5, 0.35]], lp: [600, 2400], clat: 0.18, cf: 1700, cf2: 4000, turbo: 0, tf: [3000, 9000], flow: 0.9, vol: 0.85 }, // aircool
  { cyl: 2, off: [0, 0.04], amp: [1, 0.86], res: [[140, 1.3, 1.0], [460, 2, 0.6], [1300, 2.5, 0.35]], lp: [700, 2600], clat: 0.12, cf: 2000, cf2: 4500, turbo: 0, tf: [3000, 9000], flow: 0.8, vol: 0.8 }, // twin
  { cyl: 12, off: [0, 0.01, -0.01, 0.012, -0.008, 0.01, 0, -0.01, 0.01, -0.012, 0.008, -0.01], amp: [1, 0.95, 0.97, 0.93, 0.98, 0.94, 1, 0.95, 0.97, 0.93, 0.98, 0.94], res: [[180, 1.2, 1.0], [520, 2, 0.6], [1500, 2.5, 0.4]], lp: [900, 4200], clat: 0, cf: 3000, cf2: 7000, turbo: 0, tf: [3000, 9000], flow: 1.0, vol: 0.8 }, // v12
  { cyl: 6, off: [0, 0.02, -0.02, 0.015, -0.015, 0.02], amp: [1, 0.9, 0.95, 0.88, 0.93, 0.9], res: [[58, 1.5, 1.2], [160, 2.2, 0.7], [420, 3, 0.35]], lp: [260, 1300], clat: 0.9, cf: 1800, cf2: 4200, turbo: 0.9, tf: [1800, 5200], flow: 0.8, vol: 1.15 }, // truck
  { cyl: 0, off: [], amp: [], res: [], lp: [0, 0], clat: 0, cf: 0, cf2: 0, turbo: 0, tf: [0, 0], flow: 0, vol: 0.7 }, // ev
];
function svf() { return { a1: 0, a2: 0, a3: 0, k: 1, s1: 0, s2: 0 }; }
function svfSet(f, fc, q) { const g = Math.tan(Math.PI * Math.min(fc, SR * 0.45) / SR); f.k = 1 / q; f.a1 = 1 / (1 + g * (g + f.k)); f.a2 = g * f.a1; f.a3 = g * f.a2; }
let seed = 22222;
function rnd() { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; }
class Voice {
  constructor(id, type) {
    this.id = id; this.type = type; this.t = T[type];
    this.rpm = 0; this.load = 0; this.gain = 0; this.pan = 0; this.lpHz = 18000; this.roll = 0; this.flags = 0;
    this.tg = { rpm: 0, load: 0, gain: 0, pan: 0, lp: 18000, roll: 0 };
    this.u = 0; this.k = 0; this.thr = 1; this.eA = 0; this.eB = 0; this.dA = 0.9; this.dB = 0.5; this.cl = 0; this.boost = 0; this.fireRate = 0;
    this.body = svf(); this.res = this.t.res.map(() => svf()); this.c1 = svf(); this.c2 = svf(); this.tb = svf(); this.rl = svf();
    this.t.res.forEach((r, i) => svfSet(this.res[i], r[0], r[1])); svfSet(this.c1, this.t.cf || 2000, 1.8); svfSet(this.c2, this.t.cf2 || 5000, 2.5); svfSet(this.rl, 650, 0.6);
    this.fl = 0; this.dl = 0; this.dr = 0; this.ts = 0; this.tc = 1; this.ws = 0; this.wc = 1; this.ss = 0; this.sc = 1; this.as = 0; this.ac = 1; this.bs = 0; this.bc = 1; this.ph = 0;
    this.dead = false; this.quiet = 0;
  }
}
class Engines extends AudioWorkletProcessor {
  constructor() {
    super(); this.v = new Map(); this.script = null; this.si = 0;
    this.port.onmessage = (e) => { const d = e.data; if (d.script) { this.script = d.script; this.si = 0; } else if (d.v) this.apply(d.v); };
  }
  apply(list) {
    const seen = new Set();
    for (const a of list) { // [id, type, rpm, load, gain, pan, lp, roll, flags]
      const id = a[0]; seen.add(id); let v = this.v.get(id);
      if (!v || v.type !== a[1]) { v = new Voice(id, a[1]); v.rpm = a[2]; v.pan = a[5]; v.lpHz = a[6]; v.roll = a[7]; this.v.set(id, v); }
      const g = v.tg; g.rpm = a[2]; g.load = a[3]; g.gain = a[4]; g.pan = a[5]; g.lp = a[6]; g.roll = a[7]; v.flags = a[8] | 0; v.dead = false;
    }
    for (const v of this.v.values()) if (!seen.has(v.id)) { v.tg.gain = 0; v.dead = true; }
  }
  process(inputs, outputs) {
    if (this.script) { const s = this.script; while (this.si < s.length && s[this.si][0] <= currentTime) { this.apply(s[this.si][1]); this.si++; } }
    if (!this.v.size) return true;
    const out = outputs[0], L = out[0], R = out[1] || out[0], N = L.length, bt = N / SR;
    const kR = 1 - Math.exp(-bt / 0.035), kL = 1 - Math.exp(-bt / 0.05), kG = 1 - Math.exp(-bt / 0.06);
    for (const v of this.v.values()) {
      const t = v.t, g = v.tg;
      v.rpm += (g.rpm - v.rpm) * kR; v.load += (g.load - v.load) * kL; v.roll += (g.roll - v.roll) * kG;
      const g0 = v.gain; v.gain += (g.gain - v.gain) * kG; v.pan += (g.pan - v.pan) * kG; v.lpHz += (g.lp - v.lpHz) * kG;
      if (v.dead && v.gain < 0.0005) { this.v.delete(v.id); continue; }
      if (v.gain < 0.00005 && g.gain < 0.00005) continue;
      const rpm = Math.max(0, v.rpm), load = v.load, pl = Math.max(0, load), ev = t.cyl === 0;
      // per block: firing rate, pulse decay, filters that move with the load, turbo spool, oscillator steps
      const fr = rpm / 120 * t.cyl / SR; // firings per sample
      const iv = fr > 0 ? 1 / (fr * SR) : 0.05, tau = Math.min(0.012, Math.max(0.0008, iv * 0.45));
      v.dA = Math.exp(-1 / (SR * tau)); v.dB = Math.exp(-1 / (SR * tau * 0.16));
      const dC = Math.exp(-1 / (SR * 0.0007));
      if (!ev) svfSet(v.body, t.lp[0] + (t.lp[1] - t.lp[0]) * pl + rpm * 0.12, 0.8);
      const bTgt = t.turbo && load > 0 ? Math.min(1, Math.max(0, (rpm - 1300) / 1700)) * (0.3 + 0.7 * pl) : 0;
      v.boost += (bTgt - v.boost) * (1 - Math.exp(-bt / (bTgt > v.boost ? 0.75 : 0.5)));
      const tf = t.tf[0] + (t.tf[1] - t.tf[0]) * v.boost, ta = t.turbo * 0.03 * Math.pow(v.boost, 1.4);
      if (ta > 0.0002) svfSet(v.tb, tf * 0.55, 1.2);
      const tw = 2 * Math.PI * tf / SR, tcw = Math.cos(tw), tsw = Math.sin(tw);
      // diesel knock: loudest at idle and pulling at low revs, almost nothing with no fuel
      const clat = t.clat * (load < 0 ? 0.08 : 0.55 + 0.6 * pl) * Math.max(0.3, 1.25 - rpm / 3600);
      const flow = t.flow * 0.012 * (0.25 + 0.75 * pl) * Math.min(1.4, rpm / 3000);
      const rollA = 0.05 * Math.min(1.6, Math.pow(v.roll / 22, 1.5)); svfSet(v.rl, 480 + v.roll * 14, 0.6);
      const whine = (v.flags & 1) ? 0.022 : 0, ww = 2 * Math.PI * (rpm / 60 * 8.7) / SR, wcw = Math.cos(ww), wsw = Math.sin(ww);
      const starter = (v.flags & 2) ? 0.03 : 0, sw = 2 * Math.PI * 820 * Math.max(0.5, rpm / 250) / SR, scw = Math.cos(sw), ssw = Math.sin(sw);
      // electric: motor whine and the AVAS hum
      let ea = 0, eb = 0, eaw = 0, ebw = 0;
      if (ev) { const mf = 60 + v.roll * 46; ea = 0.07 * (0.35 + 0.65 * pl) * Math.min(1, v.roll / 3); eaw = 2 * Math.PI * mf / SR; eb = 0.04 * Math.max(0, 1 - v.roll / 6); ebw = 2 * Math.PI * (380 + v.roll * 40) / SR; }
      const eac = Math.cos(eaw), eas = Math.sin(eaw), ebc = Math.cos(ebw), ebs = Math.sin(ebw);
      const dk = 1 - Math.exp(-2 * Math.PI * Math.min(v.lpHz, 18000) / SR); // distance: duller further off
      const vol = t.vol, gStep = (v.gain - g0) / N;
      const pa = (Math.max(-1, Math.min(1, v.pan)) + 1) * Math.PI / 4, pL = Math.cos(pa), pR = Math.sin(pa);
      const res = v.res, nr = res.length, rg = t.res;
      let gg = g0;
      for (let i = 0; i < N; i++) {
        let s = 0;
        if (!ev && fr > 0) {
          v.u += fr;
          if (v.u >= v.thr) { // a cylinder fires
            v.u -= v.thr; const k = v.k, a = t.amp[k] * (load < 0 ? 0.28 : 0.35 + 0.65 * pl) * (0.94 + rnd() * 0.12);
            v.eA = a; v.eB = a; v.cl = clat * (0.75 + rnd() * 0.5);
            const nk = (k + 1) % t.cyl; v.k = nk; v.thr = 1 + t.off[nk] - t.off[k] + (rnd() - 0.5) * 0.025;
          }
          const x = v.eA - v.eB; v.eA *= v.dA; v.eB *= v.dB;
          // body lowpass, then the exhaust and body resonances on top
          const f = v.body; { const v3 = x - f.s2, v1 = f.a1 * f.s1 + f.a2 * v3, v2 = f.s2 + f.a2 * f.s1 + f.a3 * v3; f.s1 = 2 * v1 - f.s1; f.s2 = 2 * v2 - f.s2; s = v2 * 0.9; }
          for (let r = 0; r < nr; r++) { const q = res[r], v3 = x - q.s2, v1 = q.a1 * q.s1 + q.a2 * v3, v2 = q.s2 + q.a2 * q.s1 + q.a3 * v3; q.s1 = 2 * v1 - q.s1; q.s2 = 2 * v2 - q.s2; s += v1 * rg[r][2]; }
          if (v.cl > 0.0005) { const n = (rnd() * 2 - 1) * v.cl; v.cl *= dC;
            const a1 = v.c1; { const v3 = n - a1.s2, v1 = a1.a1 * a1.s1 + a1.a2 * v3, v2 = a1.s2 + a1.a2 * a1.s1 + a1.a3 * v3; a1.s1 = 2 * v1 - a1.s1; a1.s2 = 2 * v2 - a1.s2; s += v1 * 0.55; }
            const a2 = v.c2; { const v3 = n - a2.s2, v1 = a2.a1 * a2.s1 + a2.a2 * v3, v2 = a2.s2 + a2.a2 * a2.s1 + a2.a3 * v3; a2.s1 = 2 * v1 - a2.s1; a2.s2 = 2 * v2 - a2.s2; s += v1 * 0.22; } }
          v.fl += ((rnd() * 2 - 1) - v.fl) * 0.06; s += v.fl * flow * 6;
          if (ta > 0.0002) { const ns = v.ts * tcw + v.tc * tsw; v.tc = v.tc * tcw - v.ts * tsw; v.ts = ns; s += v.ts * ta;
            const q = v.tb, n = rnd() * 2 - 1, v3 = n - q.s2, v1 = q.a1 * q.s1 + q.a2 * v3, v2 = q.s2 + q.a2 * q.s1 + q.a3 * v3; q.s1 = 2 * v1 - q.s1; q.s2 = 2 * v2 - q.s2; s += v1 * ta * 0.5; }
          if (whine) { const ns = v.ws * wcw + v.wc * wsw; v.wc = v.wc * wcw - v.ws * wsw; v.ws = ns; s += v.ws * whine; }
          if (starter) { const ns = v.ss * scw + v.sc * ssw; v.sc = v.sc * scw - v.ss * ssw; v.ss = ns; s += (v.ss > 0 ? 1 : -1) * starter * (0.6 + 0.4 * Math.abs(x) * 4) * 0.5; }
        } else if (ev) {
          if (ea > 0.0001) { const ns = v.as * eac + v.ac * eas; v.ac = v.ac * eac - v.as * eas; v.as = ns; s += (v.as + 0.3 * v.as * v.as * v.as) * ea; }
          if (eb > 0.0001) { const ns = v.bs * ebc + v.bc * ebs; v.bc = v.bc * ebc - v.bs * ebs; v.bs = ns; v.ph += 1 / SR; s += v.bs * eb * (0.7 + 0.3 * Math.sin(v.ph * 9)); }
        }
        if (rollA > 0.0002) { const q = v.rl, n = rnd() * 2 - 1, v3 = n - q.s2, v1 = q.a1 * q.s1 + q.a2 * v3, v2 = q.s2 + q.a2 * q.s1 + q.a3 * v3; q.s1 = 2 * v1 - q.s1; q.s2 = 2 * v2 - q.s2; s += v1 * rollA; }
        gg += gStep; s *= gg * vol;
        v.dl += (s - v.dl) * dk; // the distance lowpass
        L[i] += v.dl * pL; R[i] += v.dl * pR;
      }
      // keep the oscillators on the unit circle
      const nt = Math.hypot(v.ts, v.tc) || 1; v.ts /= nt; v.tc /= nt; if (!v.ts && !v.tc) v.tc = 1;
      const nw = Math.hypot(v.ws, v.wc) || 1; v.ws /= nw; v.wc /= nw; const ns2 = Math.hypot(v.ss, v.sc) || 1; v.ss /= ns2; v.sc /= ns2;
      const na = Math.hypot(v.as, v.ac) || 1; v.as /= na; v.ac /= na; const nb = Math.hypot(v.bs, v.bc) || 1; v.bs /= nb; v.bc /= nb;
      if (v.tc === 0 && v.ts === 0) v.tc = 1;
    }
    for (let i = 0; i < N; i++) { L[i] = Math.tanh(L[i] * 1.2) / 1.2; if (R !== L) R[i] = Math.tanh(R[i] * 1.2) / 1.2; } // a soft ceiling for a crowd
    return true;
  }
}
registerProcessor('sme-engines', Engines);
`;
export const ENGINE_WORKLET = WORKLET;
let modUrl = null;
export async function loadEngineWorklet(ac) {
  if (!ac || !ac.audioWorklet) throw new Error('no AudioWorklet');
  modUrl = modUrl || URL.createObjectURL(new Blob([WORKLET], { type: 'application/javascript' }));
  await ac.audioWorklet.addModule(modUrl);
  return new AudioWorkletNode(ac, 'sme-engines', { numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2] });
}

// ---- the game side: which cars play, how loud, where
export function createEngines(getCtx) {
  const MAXV = IS_PHONE ? 3 : 6, RANGE = 75, MASTER = 0.5;
  let node = null, bus = null, loading = false, failed = false, quietSent = true, scanT = 0, lastT = 0;
  const me = driveModel('t5'); let myObj = null, myOn = false, nextId = 1;
  const slots = []; // { e: registry entry, id }
  const ctx = () => { try { const ac = getCtx(); if (ac && ac.state === 'suspended') ac.resume().catch(() => {}); return ac; } catch (e) { return null; } };
  function boot() {
    if (node || loading || failed) return; const ac = ctx(); if (!ac) return; loading = true;
    loadEngineWorklet(ac).then((n) => { node = n; bus = ac.createGain(); bus.gain.value = MASTER; node.connect(bus).connect(ac.destination); loading = false; })
      .catch((e) => { failed = true; loading = false; console.warn('engine sound off:', e && e.message); });
  }
  // a registry car's motion, from where it is now and where it was at the last look
  function look(e, o, t, dt) {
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
    if (type === 'ev') return { rpm: kmh * b.r[1], load: Math.max(-0.3, Math.min(1, 0.2 + e.acc * 0.3)) };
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
    const t = (lastT += dt), msgs = [];
    // Eddy's own engine
    const d = info.drive;
    if (d && d.obj) {
      if (myObj !== d.obj) { myObj = d.obj; me.setType(d.type || 'petrol4'); me.ignition(false); me.S.rpm = 0; }
      if (!myOn) { myOn = true; me.ignition(true); }
    } else if (myOn) { myOn = false; me.ignition(false); }
    if (myObj) {
      const S = me.step(Math.min(dt, 0.05), d ? d.v : 0, d ? d.thr : 0);
      if (myOn || S.rpm > 60) msgs.push([0, TI[S.type] ?? 2, S.rpm, S.load, 0.95, 0, 18000, S.roll, S.flags]);
      else myObj = null;
    }
    // the traffic: look over every tracked car now and then, keep the nearest running few
    const ex = info.ear.x, ez = info.ear.z;
    scanT -= dt;
    if (scanT <= 0) {
      const sdt = 0.1 - scanT; scanT = 0.1;
      const cand = [];
      for (let i = REG.length - 1; i >= 0; i--) {
        const e = REG[i], o = objOf(e);
        if (!o) { REG.splice(i, 1); continue; }
        if (o === myObj || !shown(o)) { e.seen = false; e.run = 0; continue; }
        const m = o.matrixWorld.elements, dx = m[12] - ex, dz = m[14] - ez;
        if (Math.abs(dx) > RANGE + 20 || Math.abs(dz) > RANGE + 20) { e.seen = false; e.run = 0; continue; }
        look(e, o, t, sdt); if (e.run <= 0) continue;
        const dd = Math.hypot(dx, dz); if (dd > RANGE) continue;
        const ty = o.userData.eng || 'petrol4', loud = (ty === 'truck' ? 1.5 : ty === 'ev' ? 0.5 : 1) * (0.6 + Math.min(1, e.sp / 15) * 0.6);
        e.dd = dd; e.o = o; e.ty = ty; cand.push([loud / (1 + dd), e]);
      }
      cand.sort((a, b) => b[0] - a[0]);
      const keep = new Set(cand.slice(0, MAXV).map((c) => c[1]));
      for (let i = slots.length - 1; i >= 0; i--) if (!keep.has(slots[i].e)) slots.splice(i, 1);
      for (const e of keep) if (!slots.some((s) => s.e === e)) slots.push({ e, id: nextId++ });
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
      msgs.push([s.id, TI[e.ty] ?? 2, a.rpm * dop, a.load, gain, pan, 16000 / (1 + dd / 14), e.sp * dop, 0]);
    }
    if (!msgs.length) { if (!quietSent && node) { node.port.postMessage({ v: [] }); quietSent = true; } return; }
    boot(); if (!node) return;
    node.port.postMessage({ v: msgs }); quietSent = false;
  }
  function silence() { slots.length = 0; if (node && !quietSent) { node.port.postMessage({ v: [] }); quietSent = true; } }
  return { update, silence, model: me, get voices() { return slots.length + (myObj ? 1 : 0); }, get live() { return !!node; }, get kinds() { return slots.map((s) => s.e.ty + ' ' + Math.round(s.e.dd || 0) + 'm ' + Math.round(s.e.sp * 3.6) + 'km/u'); } };
}

let shared = null;
export function bindEngines(getCtx) { shared = createEngines(getCtx); return shared; }
export const engines = { update: (dt, info) => { if (shared) shared.update(dt, info); }, silence: () => { if (shared) shared.silence(); }, get api() { return shared; } };
