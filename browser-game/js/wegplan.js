// Het wegenplan (2026-12-25, Tristan: the map and the roads "should align with the actual roads"): the measures of the road network and
// the shape of its lines, in one place. js/kaasgeo.js works out every centre line with these, js/kaasaerial.js paints them on the
// Map of Kaasland and js/ringweg.js builds them in 3D, so the map cannot drift away from the road again. Plain numbers, no three.js:
// the painter runs in a worker.
export const SC = 3; // metres per map unit
export const STEP = 4, LANE = 3.5, MED = 1.3, JD = 62, RAMP = 204, DECK = 6.2; // sample spacing; lane; half the middenberm; a junction's distance from the ring; ramp length; deck height
export const EL = MED + 0.6 + 3 * LANE, TAP = 35, DIV = 109, CP = EL + LANE / 2; // the right-hand lane's edge line; the taper; where a ramp bends away; the middle of the lane beside it
export const ss = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
// (2026-12-09, Tristan: "the op/afritten can be a bit nicer") an afrit opens into two lanes (an opstelvak) for the last OPS metres
export const OPS = 58;
export function rampProf(back, Lb, weave, afrit) { // back: metres from the junction (along the ring); Lb: where the ramp's far end lies; afrit: this ramp ends at the lights
  let li = EL, w = LANE;
  if (back < DIV) li = CP + (JD - CP) * (1 - ss((back - 10) / (DIV - 10))) - LANE / 2;
  else if (!weave && back > Lb - TAP) w = LANE * ss((Lb - back) / TAP);
  if (afrit && back < OPS) { const e = LANE * ss((OPS - back) / (OPS - 30)); li -= e / 2; w += e; }
  return { li, w, y: DECK * (1 - ss((back - 12) / (100 - 12))) }; // li: the lane's inner edge, metres from the ring's centre; w: its width
}

// a smooth line (centripetal Catmull-Rom) through points, sampled every `step`. closed: a loop, without its first point repeated
export function curve(P, step, closed = false) {
  const n = P.length, raw = [], mirror = (a, b) => [2 * a[0] - b[0], 2 * a[1] - b[1]], pt = (i) => (closed ? P[((i % n) + n) % n] : i < 0 ? mirror(P[0], P[1]) : i >= n ? mirror(P[n - 1], P[n - 2]) : P[i]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p = [pt(i - 1), pt(i), pt(i + 1), pt(i + 2)], d = [0, 1, 2].map((k) => Math.max(1e-4, Math.sqrt(Math.hypot(p[k + 1][0] - p[k][0], p[k + 1][1] - p[k][1])))), N = Math.max(12, Math.ceil(d[1] * d[1] / step * 2));
    const co = [0, 1].map((c) => { const [a, b, q, e] = p.map((v) => v[c]), t1 = ((b - a) / d[0] - (q - a) / (d[0] + d[1]) + (q - b) / d[1]) * d[1], t2 = ((q - b) / d[1] - (e - b) / (d[1] + d[2]) + (e - q) / d[2]) * d[1]; return [b, t1, -3 * b + 3 * q - 2 * t1 - t2, 2 * b - 2 * q + t1 + t2]; });
    for (let k = 0; k < N; k++) { const t = k / N; raw.push(co.map(([a, b, c, e]) => a + t * (b + t * (c + t * e)))); }
  }
  raw.push(closed ? raw[0] : P[n - 1]);
  const cum = [0]; for (let i = 1; i < raw.length; i++) cum.push(cum[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
  const L = cum[raw.length - 1], m = Math.max(2, Math.round(L / step)), out = []; let j = 1;
  for (let k = 0; k <= (closed ? m - 1 : m); k++) { const s = L * k / m; while (j < raw.length - 1 && cum[j] < s) j++; const u = (s - cum[j - 1]) / ((cum[j] - cum[j - 1]) || 1); out.push([raw[j - 1][0] + (raw[j][0] - raw[j - 1][0]) * u, raw[j - 1][1] + (raw[j][1] - raw[j - 1][1]) * u]); }
  return out;
}
