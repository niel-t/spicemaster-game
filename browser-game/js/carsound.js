// Car sounds (Tristan 2026-12-06: "the cars that horn should be an actual horn, the bump into another should be a crash sound").
//   horn(d, opt)   a real two-tone electric car horn: two buzzy discs a major third apart through a horn-shaped band-pass,
//                  each car its own pitch (opt.hz), the long angry one (opt.long), quieter further off (d metres from Eddy).
//   crash(power, d) a car-into-car crash: a real CC0 recording (assets/audio/crash.mp3), softer and duller for a nudge or far off;
//                  render() builds a stand-in if the file won't load. power is the closing speed in m/s (2 a nudge, 15 a proper smash).
// Everything is synthesised with Web Audio (no sample files), on the game's one AudioContext: main.js calls bindAudio(getCtx)
// once, and every module imports horn()/crash() from here.
const fade = (d, far) => Math.max(0, 1 - (d || 0) / far);

export function createCarSound(getCtx) {
  const ctx = () => { try { const ac = getCtx(); if (ac && ac.state === 'suspended' && !(window.OfflineAudioContext && ac instanceof OfflineAudioContext)) ac.resume().catch(() => {}); return ac; } catch (e) { return null; } };
  let lastHorn = -1, lastCrash = -1;

  function horn(d = 0, opt = {}) {
    const ac = ctx(); if (!ac) return;
    const vol = (opt.vol ?? 0.12) * fade(d, 55); if (vol < 0.005) return;
    const now = ac.currentTime; if (now - lastHorn < 0.05) return; lastHorn = now;
    const hz = opt.hz || 1;
    const beepIt = (t0, dur) => { // one press: both discs sound together, straight on and straight off
      const out = ac.createGain(), sh = ac.createWaveShaper(), bp = ac.createBiquadFilter(), lp = ac.createBiquadFilter();
      { const n = 512, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(x * 3.2); } sh.curve = c; }
      bp.type = 'peaking'; bp.frequency.value = 1500 * hz; bp.Q.value = 1.1; bp.gain.value = 7; // the trumpet of the horn
      lp.type = 'lowpass'; lp.frequency.value = 3800; lp.Q.value = 0.5;
      out.gain.setValueAtTime(0.0001, t0); out.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
      out.gain.setValueAtTime(vol, t0 + dur); out.gain.exponentialRampToValueAtTime(0.0001, t0 + dur + 0.05);
      for (const [f, g] of [[420, 0.5], [528, 0.45]]) { // F#4 and C5-ish, the classic European car pair
        const o = ac.createOscillator(), og = ac.createGain(), vib = ac.createOscillator(), vg = ac.createGain();
        o.type = 'sawtooth'; o.frequency.setValueAtTime(f * hz * 0.96, t0); o.frequency.exponentialRampToValueAtTime(f * hz, t0 + 0.03);
        vib.frequency.value = 28 + Math.random() * 6; vg.gain.value = f * hz * 0.004; vib.connect(vg).connect(o.frequency); // the disc's flutter
        og.gain.value = g; o.connect(og).connect(sh);
        o.start(t0); o.stop(t0 + dur + 0.08); vib.start(t0); vib.stop(t0 + dur + 0.08);
      }
      sh.connect(bp).connect(lp).connect(out).connect(ac.destination);
    };
    const t = now + 0.005;
    if (opt.long) beepIt(t, 1.0);
    else if (opt.dur) beepIt(t, opt.dur);
    else { beepIt(t, 0.22); beepIt(t + 0.3, 0.32); } // toet-toeeet
  }

  // ---- the crash: rendered sample by sample into a buffer (once per kind, then reused), the way a real one is built up:
  // the hit (a crack and a low boom of the body), the crumple (hundreds of tiny tearing, buckling grains of sheet metal),
  // the panels ringing, a scrape when it is hard, glass bursting and tinkling down, and bits bouncing off the road.
  const bank = new Map(); // tier -> [buffers]
  function render(k, seed) { // at 44.1 kHz with no context: AudioBuffers play on any context (resampled)
    let r = seed * 9301 + 49297; const rnd = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
    const SR = 44100, len = 0.9 + 1.1 * k, N = Math.floor(SR * len), y = new Float32Array(N);
    const nz = () => rnd() * 2 - 1;
    // a band-pass resonator (biquad, constant peak gain) run over a stretch of noise: one grain
    function grain(t0, dur, f, q, amp, src = nz, shape = 1) {
      const i0 = Math.floor(t0 * SR), n = Math.floor(dur * SR); if (i0 >= N) return;
      const w = 2 * Math.PI * Math.min(f, SR * 0.45) / SR, al = Math.sin(w) / (2 * q), a0 = 1 + al;
      const b0 = al / a0, a1 = -2 * Math.cos(w) / a0, a2 = (1 - al) / a0; let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
      for (let j = 0; j < n + SR * 0.02 && i0 + j < N; j++) {
        const e = j < n ? Math.pow(1 - j / n, shape) * Math.min(1, j / (SR * 0.0006)) : 0, x = src() * e;
        const o = b0 * x - b0 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = o; y[i0 + j] += o * amp;
      }
    }
    // 1. the hit: a broadband crack and the low boom of the bodywork
    { let lp = 0, lp2 = 0; for (let i = 0; i < Math.min(N, SR * 0.6); i++) { const t = i / SR;
      const crack = nz() * Math.exp(-t / 0.006) * 1.3;
      lp += (nz() - lp) * 0.02; lp2 += (lp - lp2) * 0.02; const boom = lp2 * 14 * Math.exp(-t / (0.09 + 0.08 * k));
      const f = 38 + 70 * Math.exp(-t / 0.05), sub = Math.sin(2 * Math.PI * f * t) * Math.exp(-t / 0.12) * 0.9;
      y[i] += crack + boom + sub; } }
    // 2. the crumple: grains of buckling metal, thick at first and thinning out
    { const n = Math.round(90 + 260 * k), spread = 0.08 + 0.22 * k;
      for (let g = 0; g < n; g++) { const t0 = 0.002 + -Math.log(1 - rnd() * 0.995) * spread, fade = Math.exp(-t0 / (spread * 1.6));
        grain(t0, 0.002 + rnd() * 0.012, 250 * Math.pow(16, rnd()), 1.5 + rnd() * 4, (0.5 + rnd()) * 0.9 * fade, nz, 2); } }
    // 3. the panels ring: inharmonic modes, each with its own decay, bending down a touch as the metal gives
    for (let m = 0; m < 14; m++) { const f0 = 140 * Math.pow(18, rnd()), dec = 0.05 + rnd() * (0.15 + 0.35 * k), a = (0.05 + rnd() * 0.1) / Math.sqrt(f0 / 300), ph = rnd() * 6.28, bend = 1 - rnd() * 0.04;
      for (let i = 0; i < N; i++) { const t = i / SR, e = Math.exp(-t / dec); if (e < 0.002) break; y[i] += Math.sin(ph + 2 * Math.PI * f0 * t * (1 - (1 - bend) * Math.min(1, t * 4))) * e * a * Math.min(1, t * 800); } }
    // 4. a hard hit drags metal along metal for a moment
    if (k > 0.5) { const t0 = 0.05, dur = 0.25 + 0.35 * k; let jit = 0;
      for (let s2 = 0; s2 < dur * 260; s2++) { jit += (rnd() - 0.5) * 0.6; const t = t0 + s2 / 260; grain(t, 0.006 + rnd() * 0.008, 900 + 900 * rnd() + 300 * jit, 6 + rnd() * 8, 0.18 * (1 - s2 / (dur * 260)) * (0.4 + rnd()), nz, 1); } }
    // 5. glass: a burst of bright shards, then pieces tinkling down onto the road
    if (k > 0.3) { const n = Math.round(160 * k);
      for (let g = 0; g < n; g++) { const t0 = 0.015 + (g < n * 0.5 ? rnd() * 0.06 : 0.06 + -Math.log(1 - rnd() * 0.99) * 0.25);
        grain(t0, 0.001 + rnd() * 0.006, 2800 + rnd() * 7000, 8 + rnd() * 30, (0.25 + rnd() * 0.45) * (g < n * 0.5 ? 1 : 0.55) * k, nz, 1.5); }
      for (let g = 0; g < 10 * k; g++) { const t0 = 0.2 + rnd() * (0.5 + 0.6 * k), f = 3500 + rnd() * 5500, dec = 0.02 + rnd() * 0.05, a = 0.08 + rnd() * 0.08, i0 = Math.floor(t0 * SR);
        for (let j = 0; i0 + j < N; j++) { const t = j / SR, e = Math.exp(-t / dec); if (e < 0.003) break; y[i0 + j] += Math.sin(2 * Math.PI * f * t) * e * a; } } }
    // 6. bits bouncing: a bumper corner, a hubcap, clunk ... clunk .. clunk
    if (k > 0.25) { let t0 = 0.3 + rnd() * 0.15, a = 0.5 * k, gap = 0.22 + rnd() * 0.1;
      for (let b2 = 0; b2 < 3 + Math.round(3 * k) && t0 < len - 0.1; b2++) { grain(t0, 0.02 + rnd() * 0.02, 350 + rnd() * 700, 3 + rnd() * 3, a, nz, 2); grain(t0, 0.004, 2500 + rnd() * 2500, 2, a * 0.5, nz, 2); t0 += gap; gap *= 0.62; a *= 0.7; } }
    // the street answers: two early reflections off the houses
    for (const [dt, g] of [[0.067, 0.22], [0.121, 0.12], [0.19, 0.06]]) { const o = Math.floor(dt * SR); for (let i = N - 1; i >= o; i--) y[i] += y[i - o] * g; }
    // soft clip for the crunch, then level and a fade at the tail
    let pk = 0; for (let i = 0; i < N; i++) { y[i] = Math.tanh(y[i] * 0.9); pk = Math.max(pk, Math.abs(y[i])); }
    const norm = 0.95 / (pk || 1), tail = Math.floor(SR * 0.15);
    for (let i = 0; i < N; i++) y[i] *= norm * (i > N - tail ? (N - i) / tail : 1);
    const buf = new AudioBuffer({ numberOfChannels: 1, length: N, sampleRate: SR }); buf.getChannelData(0).set(y); return buf;
  }
  const TAKES = 3, KS = [0.2, 0.55, 1]; // three takes a tier, so two crashes never sound the same
  function take(tier) { let list = bank.get(tier); if (!list) bank.set(tier, (list = [])); if (list.length < TAKES) list.push(render(KS[tier], 17 + tier * 101 + list.length * 37)); return list; }
  function pick(tier) { const list = bank.get(tier) && bank.get(tier).length ? bank.get(tier) : take(tier); return list[Math.floor(Math.random() * list.length)]; }
  // render the takes in idle moments after boot (a loud one costs ~90 ms), so the first crash in play doesn't hitch
  function warm() { const idle = window.requestIdleCallback || ((f) => setTimeout(f, 200)); let n = 0;
    const step = () => { if (n >= 3 * TAKES) return; try { take(n % 3); } catch (e) { return; } n++; idle(step, { timeout: 4000 }); };
    setTimeout(() => idle(step, { timeout: 4000 }), 6000); }
  // the real thing (Tristan 2026-12-06 picked it): "Crash.wav" by CogFireStudios, freesound.org/s/420356, CC0 (assets/audio/CREDITS.md).
  // Decoded on a throwaway offline context so it is ready before the game's AudioContext exists; the rendered crash above
  // is only the stand-in if the file can't be loaded.
  let real = null;
  try { fetch('./assets/audio/crash.mp3').then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); })
    .then((a) => new OfflineAudioContext(1, 1, 44100).decodeAudioData(a)).then((b) => { real = b; }).catch(() => warm()); } catch (e) { /* no fetch: the stand-in */ }
  function crash(power = 6, d = 0) {
    const ac = ctx(); if (!ac) return;
    const k = Math.min(1, Math.max(0.1, power / 14)), vol = (real ? 0.25 + 0.6 * k : 0.18 + 0.32 * k) * fade(d, 60); if (vol < 0.006) return;
    const now = ac.currentTime; if (now - lastCrash < 0.12) return; lastCrash = now;
    const src = ac.createBufferSource(), g = ac.createGain(), lp = ac.createBiquadFilter(), t = now + 0.003;
    lp.type = 'lowpass'; lp.frequency.value = 18000 * Math.max(0.25, fade(d, 60)) * (real && k < 0.35 ? 0.4 : 1); // further off, duller; a nudge is a duller knock
    if (real) { src.buffer = real; src.playbackRate.value = (k < 0.35 ? 1.08 : k > 0.75 ? 0.9 : 1) * (0.95 + Math.random() * 0.1); // a heavier hit sounds a touch lower
      g.gain.setValueAtTime(vol, t); if (k < 0.35) { g.gain.setValueAtTime(vol, t + 0.35); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7); } } // a nudge: just the hit, not the glass
    else { src.buffer = pick(k < 0.35 ? 0 : k < 0.75 ? 1 : 2); src.playbackRate.value = 0.9 + Math.random() * 0.2; g.gain.value = vol; }
    src.connect(lp).connect(g).connect(ac.destination); src.start(t);
  }
  return { horn, crash, warm };
}

let shared = null;
export function bindAudio(getCtx) { shared = createCarSound(getCtx); }
export const horn = (d, opt) => { if (shared) shared.horn(d, opt); };
export const crash = (power, d) => { if (shared) shared.crash(power, d); };
