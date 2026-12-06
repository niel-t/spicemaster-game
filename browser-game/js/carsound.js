// Car sounds (Tristan 2026-12-06: "the cars that horn should be an actual horn, the bump into another should be a crash sound").
//   horn(d, opt)   a real two-tone electric car horn: two buzzy discs a major third apart through a horn-shaped band-pass,
//                  each car its own pitch (opt.hz), the long angry one (opt.long), quieter further off (d metres from Eddy).
//   crash(power, d) a car-into-car crash: a low body thump, a crunch of bent sheet metal (filtered noise), and at higher speed
//                  rattling bits and a little glass. power is the closing speed in m/s (2 a nudge, 15 a proper smash).
// Everything is synthesised with Web Audio (no sample files), on the game's one AudioContext: main.js calls bindAudio(getCtx)
// once, and every module imports horn()/crash() from here.
let noiseBuf = null;
function noise(ac) {
  if (noiseBuf && noiseBuf.sampleRate === ac.sampleRate) return noiseBuf;
  const n = Math.floor(ac.sampleRate * 1.2), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  return (noiseBuf = b);
}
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

  function crash(power = 6, d = 0) {
    const ac = ctx(); if (!ac) return;
    const k = Math.min(1, Math.max(0.15, power / 14)), vol = (0.08 + 0.22 * k) * fade(d, 60); if (vol < 0.006) return;
    const now = ac.currentTime; if (now - lastCrash < 0.12) return; lastCrash = now;
    const t = now + 0.005, nb = noise(ac);
    // the thump: a short low sine dropping in pitch, the bodywork taking the hit
    { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.18);
      g.gain.setValueAtTime(vol * 1.6, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.3); }
    // the crunch: noise through a band-pass that sweeps down, with a metallic ring on top
    { const s = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb;
      bp.type = 'bandpass'; bp.Q.value = 0.9; bp.frequency.setValueAtTime(2400, t); bp.frequency.exponentialRampToValueAtTime(500, t + 0.35);
      const len = 0.25 + 0.35 * k; g.gain.setValueAtTime(vol * 1.4, t); g.gain.exponentialRampToValueAtTime(vol * 0.5, t + 0.06); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      s.connect(bp).connect(g).connect(ac.destination); s.start(t, Math.random() * 0.5); s.stop(t + len + 0.05); }
    { const g = ac.createGain(), sh = ac.createWaveShaper(); { const n = 256, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = Math.sign(x) * Math.pow(Math.abs(x), 0.5); } sh.curve = c; }
      g.gain.setValueAtTime(vol * 0.35, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4 + 0.3 * k); sh.connect(g).connect(ac.destination);
      for (const f of [310, 467, 733, 1130]) { const o = ac.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(f * (0.95 + Math.random() * 0.1), t); o.frequency.exponentialRampToValueAtTime(f * 0.8, t + 0.5); o.connect(sh); o.start(t); o.stop(t + 0.8); } }
    // a hard hit: bits rattle down, and a little glass
    if (k > 0.45) {
      for (let i = 0; i < 4 + Math.round(6 * k); i++) {
        const tt = t + 0.12 + Math.random() * 0.5, s = ac.createBufferSource(), hp = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb;
        hp.type = 'bandpass'; hp.frequency.value = 2500 + Math.random() * 4500; hp.Q.value = 6;
        g.gain.setValueAtTime(vol * (0.4 + Math.random() * 0.5), tt); g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.05 + Math.random() * 0.06);
        s.connect(hp).connect(g).connect(ac.destination); s.start(tt, Math.random()); s.stop(tt + 0.14);
      }
    }
  }
  return { horn, crash };
}

let shared = null;
export function bindAudio(getCtx) { shared = createCarSound(getCtx); }
export const horn = (d, opt) => { if (shared) shared.horn(d, opt); };
export const crash = (power, d) => { if (shared) shared.crash(power, d); };
