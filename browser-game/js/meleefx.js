// Maboota sounds: a swish of air for each swing of the combo, a rubber-on-body thwack when it lands (heavier on the
// overhead slam and the knockdown), a dull crack for a counter. Noise through filters, so the hits have body instead of a beep.
let NB = null;
function noise(ac) { if (!NB || NB.sampleRate !== ac.sampleRate) { const n = ac.sampleRate * 0.5; NB = ac.createBuffer(1, n, ac.sampleRate); const d = NB.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; } return NB; }
function burst(ac, { dur, f0, f1, q = 1, vol, type = 'bandpass', at = 0 }) {
  const t = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noise(ac); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.015, dur * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(ac.destination); s.start(t); s.stop(t + dur + 0.02);
}
function thump(ac, f0, f1, dur, vol, at = 0) { const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur + 0.02); }
export function swish(ac, step = 0) { if (!ac) return; try { const hi = step === 2 ? 900 : 1500 + step * 300; burst(ac, { dur: step === 2 ? 0.2 : 0.14, f0: hi * 0.5, f1: hi * 1.8, q: 1.6, vol: step === 2 ? 0.07 : 0.05 }); } catch (e) { /* audio is optional */ } }
// power: 0 a dazing hit, 1 a knockdown, 2 a counter / slam
export function thwack(ac, power = 0) { if (!ac) return; try {
  thump(ac, 150 + power * 10, 45, 0.14 + power * 0.05, 0.16 + power * 0.06);
  burst(ac, { dur: 0.07 + power * 0.03, f0: 2400, f1: 500, q: 0.8, vol: 0.12 + power * 0.05 });
  if (power >= 1) burst(ac, { dur: 0.22, f0: 300, f1: 90, q: 0.7, vol: 0.09, type: 'lowpass', at: 0.03 }); // the body hitting the floor
  if (power >= 2) burst(ac, { dur: 0.05, f0: 4200, f1: 1800, q: 2, vol: 0.08 });
} catch (e) { /* audio is optional */ } }
