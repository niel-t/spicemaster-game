// The lanes of the road, as a network (2026-12-25, Tristan: "make the arrows respect the lanes of the road"). The yellow arrows of
// js/routeguide.js used to be a straight run from the van to the next point wherever no lane was known: over the lines, the
// vluchtstrook and the grass. Now every place that can be driven hands in its lanes (js/stadsplan.js and js/wijk.js for the streets,
// js/rit.js for the motorway, the afrit and the viaduct, js/badkaasdorp.js, js/schiptagat.js): lines with a direction, on the
// right-hand side of the road. They are joined into one network where a car can turn or change lanes, and the arrows follow the
// shortest way over it.
//
// lane: { p: [[x, z], ...] in driving order, y: height (number or (x, z) => m),
//         fast: a motorway lane (changing lanes takes FAR metres), open: [s0, s1] the only part where you may cross into or out of it,
//         reach: how far a turn may reach from this lane (a wide street with a tram line in the middle),
//         w: how much dearer this lane is (1.02: keep right), loop: a roundabout, turn: you may turn round here (a street, not a motorway) }
import { DIMS } from './rotonde.js';

const REACH = 10, FAR = 44, STEER = 1.25; // how far a turn reaches from lane to lane, how long a lane change takes, how sharp a turn may bend (rad, at either end)
const ang = (ax, az, bx, bz) => Math.abs(Math.atan2(ax * bz - az * bx, ax * bx + az * bz));

export function laneNet(lanes) { const g = laneNetting(lanes); for (;;) { const r = g.next(); if (r.done) return r.value; } }
// the same a piece at a time (js/rit.js builds the big one of Badkaasdorp during the ride there)
export function* laneNetting(lanes) {
  const X = [], Z = [], Y = [], TX = [], TZ = [], LN = [], S = [], first = [], last = [], CELL = 12, grid = new Map(), key = (i, j) => i * 100003 + j;
  for (let li = 0; li < lanes.length; li++) { const l = lanes[li]; if (li % 12 === 11) yield; // a point every few metres along each lane, with the way it goes there
    const cum = [0], P = l.p; for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const L = cum[P.length - 1], n = Math.max(1, Math.round(L / (l.fast ? 8 : l.loop ? 1.8 : 3.5))); first.push(X.length); let k = 1;
    for (let i = 0; i <= n - (l.loop ? 1 : 0); i++) { const s = L * i / n; while (k < P.length - 1 && cum[k] < s) k++; const a = P[k - 1], b = P[k], d = cum[k] - cum[k - 1] || 1, t = (s - cum[k - 1]) / d, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t;
      const id = X.length; X.push(x); Z.push(z); Y.push(typeof l.y === 'function' ? l.y(x, z) : l.y || 0); TX.push((b[0] - a[0]) / d); TZ.push((b[1] - a[1]) / d); LN.push(li); S.push(s);
      const g = key(Math.floor(x / CELL), Math.floor(z / CELL)); let c = grid.get(g); if (!c) grid.set(g, c = []); c.push(id); }
    last.push(X.length - 1); }
  const N = X.length, IN = Array.from({ length: N }, () => []); // IN[q]: who leads to q, as p, cost, p, cost ...
  const near = (x, z, r, f) => { const i0 = Math.floor((x - r) / CELL), i1 = Math.floor((x + r) / CELL), j0 = Math.floor((z - r) / CELL), j1 = Math.floor((z + r) / CELL); for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const c = grid.get(key(i, j)); if (c) for (const q of c) { const d = Math.hypot(X[q] - x, Z[q] - z); if (d <= r) f(q, d); } } };
  const open = (q) => { const l = lanes[LN[q]]; return !l.open || (S[q] >= l.open[0] && S[q] <= l.open[1]); };
  for (let p = 0; p < N; p++) { if (p % 350 === 349) yield; const li = LN[p], l = lanes[li], end = p === last[li];
    if (!end) IN[p + 1].push(p, Math.hypot(X[p + 1] - X[p], Z[p + 1] - Z[p]) * (l.w || 1)); else if (l.loop) { const q = first[li]; IN[q].push(p, Math.hypot(X[q] - X[p], Z[q] - Z[p])); }
    if (!end && !open(p)) continue;
    const far = l.reach || REACH; near(X[p], Z[p], l.fast ? FAR + 6 : far, (q, d) => { const lq = LN[q], m = lanes[lq]; if (d < 0.3 && lq !== li) { if (end && q === first[lq] && ang(TX[p], TZ[p], TX[q], TZ[q]) < 0.5) IN[q].push(p, 0.1); return; } // one lane runs straight on into the next
      if (lq === li || Math.abs(Y[q] - Y[p]) > 1.4 || (q !== first[lq] && !open(q))) return;
      const dx = (X[q] - X[p]) / d, dz = (Z[q] - Z[p]) / d, a = ang(TX[p], TZ[p], dx, dz), b = ang(dx, dz, TX[q], TZ[q]);
      if (l.fast && m.fast && !end) { if (d < FAR - 4 || a > 0.13 || b > 0.13) return; IN[q].push(p, d + 25); return; } // changing lanes on the motorway: long and gentle
      if (end && q === first[lq] && l.turn && m.turn && d < 4.5 && ang(TX[p], TZ[p], TX[q], TZ[q]) > 2.6) { IN[q].push(p, 45); return; } // the end of a dead-end street: turn round
      if (d > far || a > STEER || b > STEER || (!end && !!l.fast !== !!m.fast)) return; // (on and off a motorway only where a lane ends)
      IN[q].push(p, d * (1 + 0.35 * (a * a + b * b)) + (end && q === first[lq] ? 0 : 4)); }); }

  // the way to the goals from every point at once: worked out backwards, the last goal first, once a set of goals. Passing a goal costs
  // what is left after it, so the van comes past it in the lane it needs next.
  const fields = new Map();
  function field(goals, at) { const id = goals.slice(at).map(([x, z]) => `${Math.round(x)},${Math.round(z)}`).join(' '); let F = fields.get(id); if (F) return F;
    const nx = at + 1 < goals.length ? field(goals, at + 1) : null, [gx, gz] = goals[at], D = new Float32Array(N).fill(Infinity), NX = new Int32Array(N).fill(-1), LEN = new Float32Array(N), heap = [], done = new Uint8Array(N);
    const push = (q, c) => { let i = heap.length; heap.push(null); while (i) { const u = (i - 1) >> 1; if (heap[u][1] <= c) break; heap[i] = heap[u]; i = u; } heap[i] = [q, c]; };
    const pop = () => { const top = heap[0], e = heap.pop(), n = heap.length; if (n) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && heap[c + 1][1] < heap[c][1]) c++; if (heap[c][1] >= e[1]) break; heap[i] = heap[c]; i = c; } heap[i] = e; } return top; };
    let best = 1e9; for (const r of [14, 40, 90]) { near(gx, gz, r, (q, d) => { if (d < best && !(nx && nx.D[q] === Infinity)) best = d; }); if (best < 1e9) break; }
    if (best < 1e9) near(gx, gz, best + 4, (q, d) => { if (nx && nx.D[q] === Infinity) return; D[q] = d * 3 + (nx ? nx.D[q] : 0); if (nx) LEN[q] = nx.LEN[q]; push(q, D[q]); }); // both sides of the street
    while (heap.length) { const [q] = pop(); if (done[q]) continue; done[q] = 1; const I = IN[q]; for (let i = 0; i < I.length; i += 2) { const p = I[i], c = D[q] + I[i + 1]; if (c < D[p]) { D[p] = c; NX[p] = q; LEN[p] = LEN[q] + Math.hypot(X[q] - X[p], Z[q] - Z[p]); push(p, c); } } }
    F = { D, NX, LEN, nx }; if (fields.size > 15) fields.delete(fields.keys().next().value); fields.set(id, F); return F; }

  // the points to drive, `step` metres apart, from the van { x, z, y, h } past the goals [[x, z], ...] one after the other. They lie at
  // whole steps from the end, so they stay where they are on the road while the van drives over them.
  const OUT = [];
  function curve(ax, az, ay, atx, atz, q, k, rem) { const d = Math.hypot(X[q] - ax, Z[q] - az), h = d * k, n = Math.max(2, Math.ceil(d / 2)), cx = ax + atx * h, cz = az + atz * h, ex = X[q] - TX[q] * h, ez = Z[q] - TZ[q] * h;
    for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t, A = u * u * u, B = 3 * u * u * t, C = 3 * u * t * t, E = t * t * t; OUT.push([A * ax + B * cx + C * ex + E * X[q], A * az + B * cz + C * ez + E * Z[q], ay + (Y[q] - ay) * t, rem + d * (1 - t)]); } }
  function path(van, goals, step = 5, max = 110) {
    if (!goals.length || !N) return null; let F = field(goals, 0); const fx = Math.sin(van.h), fz = Math.cos(van.h), y0 = van.y || 0; let s = -1, bc = Infinity, round = false, on = false;
    near(van.x, van.z, 5, (q) => { if (Math.abs(Y[q] - y0) < 2.2 && (lanes[LN[q]].turn || ang(fx, fz, TX[q], TZ[q]) < 1.2)) on = true; }); // on a lane: the way starts there, never on the next road over
    for (; F; F = F.nx) { for (const r of [17, 45]) { near(van.x, van.z, r, (q, d) => { if (Math.abs(Y[q] - y0) > 2.2) return; if (F.D[q] === Infinity) return;
      const dx = X[q] - van.x, dz = Z[q] - van.z, f = dx * fx + dz * fz, off = Math.abs(dx * TZ[q] - dz * TX[q]), e = ang(fx, fz, TX[q], TZ[q]), back = e > 1.75, l = lanes[LN[q]];
      if (r < 20 ? f < (back ? 5 : -0.5) : f < -20 || on) return; if (on && off > 7.5) return; if (back && !l.turn) return; if (!back && l.open && !open(q) && off > 2.4 && q !== first[LN[q]]) return;
      const c = F.D[q] + d * 1.05 + off * (l.fast ? 14 : 6) + (back ? 50 : e * 9); if (c < bc) { bc = c; s = q; round = back; } }); if (s >= 0) break; } if (s >= 0 || !F.nx) break; } // (no way back to this goal: he is past it, on to the next)
    if (s < 0) return on ? [] : null; OUT.length = 0; // []: no way on from here (past the afrit), so no arrows; null: no lane anywhere near
    if (!round) while (F.NX[s] >= 0 && Math.hypot(X[s] - van.x, Z[s] - van.z) < 5.5) s = F.NX[s]; // the first point to steer for: on along the way, round the corner if that is where it goes
    let rem = F.LEN[s]; const d0 = Math.hypot(X[s] - van.x, Z[s] - van.z), full = rem + d0; OUT.push([van.x, van.z, y0, full]); const bend = !round && (X[s] - van.x) * fx + (Z[s] - van.z) * fz > d0 * 0.4 && ang(fx, fz, TX[s], TZ[s]) > 0.5; curve(van.x, van.z, y0, round || bend ? fx : (X[s] - van.x) / (d0 || 1), round || bend ? fz : (Z[s] - van.z) / (d0 || 1), s, round ? 0.9 : 0.37, rem);
    let q = s, G = F; while (full - rem < max) { const n = G.NX[q]; if (n < 0) { G = G.nx; if (!G) break; continue; } // (past this goal: on to the next)
      rem = G.LEN[n]; if (LN[n] !== LN[q]) curve(X[q], Z[q], Y[q], TX[q], TZ[q], n, 0.39, rem); else OUT.push([X[n], Z[n], Y[n], rem]); q = n; }
    if (!G) { const g = goals[goals.length - 1], dx = g[0] - X[q], dz = g[1] - Z[q], d = Math.hypot(dx, dz); if (d > 0.5 && d < 13 && q === last[LN[q]] && ang(TX[q], TZ[q], dx, dz) < 0.7) OUT.push([g[0], g[1], Y[q], -d]); } // the last bit onto the ring, straight on where the lane stops
    const out = []; let k = Math.floor(full / step) * step; for (let i = 1; i < OUT.length; i++) { const a = OUT[i - 1], b = OUT[i]; while (k <= a[3] && k > b[3]) { const t = (a[3] - k) / (a[3] - b[3]); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]); k -= step; } }
    const e = OUT[OUT.length - 1]; out.push([e[0], e[1], e[2]]); return out; }
  return { path, ahead: (goals) => { field(goals, 0); }, size: N, lanes }; // ahead: work out the way to these goals now, so the first look at it is free
}

// ---- lanes out of simple parts
export const line = (x0, z0, x1, z1) => [[x0, z0], [x1, z1]];
// a roundabout at (x, z): anticlockwise seen from above (x east, z south), so with a falling angle
export const roundabout = (x, z, r) => Array.from({ length: 33 }, (_, i) => [x + Math.cos(-i / 16 * Math.PI) * r, z + Math.sin(-i / 16 * Math.PI) * r]);
// a grid of streets: rows [{ z: [west, east], rings: [{ x, z }], x0, x1 }] and side streets [{ x, z0, z1, o }] between them (o: metres right of the middle)
export function gridLanes(rows, sides, ringR, gap) {
  const out = [], T = { turn: true };
  for (const r of rows) { const cuts = (r.rings || []).map((q) => q.x).sort((a, b) => a - b), seg = []; let a = r.x0; for (const x of cuts) { seg.push([a, x - gap]); a = x + gap; } seg.push([a, r.x1]);
    for (const [p, q] of seg) if (q - p > 4) out.push({ p: line(p, r.z[1], q, r.z[1]), ...T }, { p: line(q, r.z[0], p, r.z[0]), ...T });
    for (const q of r.rings || []) out.push({ p: roundabout(q.x, q.z, ringR), loop: true }); }
  for (const s of sides) out.push({ p: line(s.x - s.o, s.z0, s.x - s.o, s.z1), ...T }, { p: line(s.x + s.o, s.z1, s.x + s.o, s.z0), ...T }); // south on the west side, north on the east side
  return out;
}
export const RING_R = { wijk: (DIMS.wijk.ra + DIMS.wijk.ro) / 2 + 0.2, komijn: (DIMS.komijn.ra + DIMS.komijn.ro) / 2 + 0.2 };
