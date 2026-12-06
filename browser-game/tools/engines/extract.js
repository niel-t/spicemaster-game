// node extract.js spec.json outdir : cut seamless loops / one-shots from the mp3s (decoded by Chromium at 32 kHz mono),
// rms-normalised, written as 16-bit WAV. spec: [{ src, t0, t1, out, loop: true, rms: -20, fadeIn, fadeOut }]
// Sources: Freesound HQ previews, saved as <id>_<userid>.mp3 from https://cdn.freesound.org/previews/<id/1000>/<id>_<userid>-hq.mp3 (all CC0, see assets/audio/CREDITS.md).
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const SR = 32000;
function wav(file, x) { const b = Buffer.alloc(44 + x.length * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + x.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(x.length * 2, 40); for (let i = 0; i < x.length; i++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, x[i])) * 32767), 44 + i * 2); fs.writeFileSync(file, b); }
(async () => {
  const spec = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), outdir = process.argv[3]; fs.mkdirSync(outdir, { recursive: true });
  const b = await chromium.launch(); const p = await b.newPage(); await p.goto('about:blank');
  const cache = {};
  for (const s of spec) {
    if (!cache[s.src]) { const b64 = fs.readFileSync(s.src).toString('base64');
      cache[s.src] = Float32Array.from(await p.evaluate(async ({ b64, SR }) => { const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)); const buf = await new OfflineAudioContext(1, 1, SR).decodeAudioData(bin.buffer);
        const n = buf.length, y = new Float32Array(n); for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c); for (let i = 0; i < n; i++) y[i] += d[i] / buf.numberOfChannels; } return Array.from(y); }, { b64, SR })); }
    const x = cache[s.src]; let i0 = Math.floor(s.t0 * SR), i1 = Math.min(x.length, Math.floor(s.t1 * SR));
    // remove DC with a gentle highpass (20 Hz)
    let out;
    if (s.loop) {
      const X = Math.floor((s.xf || 0.06) * SR), target = i1 - i0 - X; let best = -1e9, L = target;
      for (let l = target - Math.floor(0.08 * SR); l <= target; l++) { let c = 0, e1 = 0, e2 = 0; for (let k = 0; k < X; k += 2) { const a = x[i0 + k], bb = x[i0 + l + k]; c += a * bb; e1 += a * a; e2 += bb * bb; } c /= Math.sqrt(e1 * e2) || 1; if (c > best) { best = c; L = l; } }
      out = new Float32Array(L);
      for (let k = 0; k < L; k++) out[k] = x[i0 + k];
      for (let k = 0; k < X; k++) { const w = k / X; out[k] = x[i0 + k] * Math.sqrt(w) + x[i0 + L + k] * Math.sqrt(1 - w); }
      console.log(s.out, 'loop', (L / SR).toFixed(3) + 's', 'seam corr', best.toFixed(2));
    } else {
      out = x.slice(i0, i1); const fi = Math.floor((s.fadeIn || 0.005) * SR), fo = Math.floor((s.fadeOut || 0.05) * SR);
      for (let k = 0; k < fi; k++) out[k] *= k / fi; for (let k = 0; k < fo; k++) out[out.length - 1 - k] *= k / fo;
      console.log(s.out, 'one-shot', (out.length / SR).toFixed(2) + 's');
    }
    let m = 0; for (let k = 0; k < out.length; k++) m += out[k]; m /= out.length; for (let k = 0; k < out.length; k++) out[k] -= m;
    let e = 0, pk = 0; for (const v of out) { e += v * v; pk = Math.max(pk, Math.abs(v)); } const rms = Math.sqrt(e / out.length);
    const g = Math.min(Math.pow(10, (s.rms ?? -20) / 20) / (rms || 1), 0.97 / (pk || 1)); for (let k = 0; k < out.length; k++) out[k] *= g;
    wav(path.join(outdir, s.out + '.wav'), out);
  }
  await b.close();
})();
