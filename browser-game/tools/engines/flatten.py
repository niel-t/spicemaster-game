#!/usr/bin/env python3
"""Takes the pitch drift out of an engine loop, so that it can stand still: python3 tools/engines/flatten.py in.wav out.wav LO HI

A loop cut from an engine that was speeding up climbs in pitch and jumps back every time round: van_3700 climbed 14% in its one second,
so at top speed the van "accelerated" for ever (2026-12-25). This follows the engine's own tone (looked for between LO and HI Hz, with
its harmonics), plays the sound at the speed that cancels the drift, and fades the end into the beginning so it still loops without a
click. Run on van_3700 (50 70) and sport_rev (48 66). Needs numpy."""
import sys, wave
import numpy as np

N = 1 << 17
def read(f):
    w = wave.open(f); return w.getframerate(), np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(float).reshape(-1, w.getnchannels()).mean(1) / 32768
def tone(x, sr, lo, hi, k=30, span=0.28):  # the engine's tone along the loop: the base whose first dozen harmonics carry the most
    n = int(span * sr); at = np.linspace(0, len(x) - n, k).astype(int); c = np.arange(lo, hi, 0.1); out = []
    for p in at:
        s = np.log(1e-3 + np.abs(np.fft.rfft(x[p:p + n] * np.hanning(n), N)))
        out.append(c[int(np.argmax([sum(s[int(round(b * h / sr * N))] for h in range(1, 13)) for b in c]))])
    return at + n / 2, np.array(out)

if __name__ == '__main__':
    src, dst, lo, hi = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4]); sr, x = read(src)
    at, hz = tone(x, sr, lo, hi); print('before: %.1f to %.1f Hz' % (hz[0], hz[-1]))
    i = np.arange(len(x)); fit = np.interp(i, at, np.convolve(np.pad(hz, 2, 'edge'), np.ones(5) / 5, 'valid')); mean = fit.mean()
    pos = np.cumsum(mean / fit); pos = pos[pos < len(x) - 1]; pos = [0.0]
    while pos[-1] < len(x) - 2: pos.append(pos[-1] + mean / fit[int(pos[-1])])
    y = np.interp(pos, i, x); f = int(0.1 * sr); t = np.linspace(0, np.pi / 2, f)
    # where the end best matches the beginning: whole firing strokes, so the seam does not hiccup
    best = max(range(0, int(sr / mean * 2)), key=lambda q: float((y[:f] * y[len(y) - f - q:len(y) - q]).sum())); y = y[:len(y) - best]
    y[:f] = y[:f] * np.sin(t) ** 2 + y[-f:] * np.cos(t) ** 2; y = y[:-f]; y *= 0.1 / np.sqrt((y ** 2).mean())
    at, hz = tone(y, sr, lo, hi); print('after: %.1f to %.1f Hz (%.1f to %.1f in between), %.2f s, tone at %.1f Hz' % (hz[0], hz[-1], hz.min(), hz.max(), len(y) / sr, mean))
    w = wave.open(dst, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((np.clip(y, -1, 1) * 32767).astype(np.int16).tobytes()); w.close()
