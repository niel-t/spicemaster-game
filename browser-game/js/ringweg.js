// Het wegennet (Tristan 2026-12-07: "make the ringroad a whole road that you can take, take exits etc. corners left and right
// exactly how the map is showing this" and "when a highway stops into a busy 80 road, those 80 roads should also be part of the
// driving experience"). The roads of the Map of Kaasland in 3D, laid along the map's own lines (js/kaasgeo.js) at SC metres per
// map unit, far from everything else in the world:
//   - the A10: two carriageways of three lanes round the whole city
//   - at every exit on the map a Dutch aansluiting: an afrit and an oprit on each carriageway that climb to a viaduct over
//     the snelweg, and a crossing road over it
//   - the stadsroutes: from the viaduct the crossing road runs on as a 2x2 road (80 km/u) along the map's line to the gate of
//     its quarter; at a knooppunt it runs out as the motorway that leaves there
//   - the city on both sides in the district's colours, traffic on the ring and on the stadsroutes
// Everything is a "road": a sampled centre line with a half width and a height. The van may be wherever some road is under
// it at its own height (so ramps join the carriageway, the viaduct passes over it); anywhere else the rail pushes it back.
// js/rit.js drives it: start() puts the van at an exit's gate, update() keeps it on the tarmac and returns what it reached.
import { meet, shoveVan, slideAlong, MASS } from './botsing.js';
import * as G from './kaasgeo.js';
import { SC, STEP, LANE, MED, JD, RAMP, DECK, EL, TAP, DIV, CP, OPS, ss, rampProf } from './wegplan.js'; // (2026-12-25) the measures and the ramps' shape, shared with the map: what is painted is what is built here
import { PAL } from './mapstyle.js';
import { trafficCar, repaint } from './carmix.js';
import { IS_PHONE } from './mobile.js';
import { tileSplit } from './tilesplit.js';
import { dressA5 } from './a5.js'; // the road to De Bazaar in Beverkaas
import { dressA4 } from './a4.js'; // (2026-12-31) what stands beside the A4 to Den Kaas
import { buildBuildings, buildBillboards, buildTrees, buildIndustry, makeBackdrop, buildSoundWalls, ADS } from './wegzicht.js'; // (2026-12-09) houses, flats, offices and halls with brand signs, reclamemasten, three kinds of tree // (2026-12-09) a real mix of cars, vans, trucks and colours

export { SC, toMap }; // metres per map unit; a point of the network on the map (js/rijkaart.js)
export const A10_MAX = 100; // km/u on the ring: the signs after every oprit, the HUD, and what the flitsers measure against (js/ringpolitie.js)
const OX = -32000, OZ = 18000; // where map (0, 0) lies in the world
const CW0 = MED - 0.1, CW1 = MED + 0.6 + 3 * LANE + 2.5, CLC = (CW0 + CW1) / 2, CHW = (CW1 - CW0) / 2, HW = CW1 + 0.4; // a carriageway spans l = CW0..CW1 from the ring's centre
const KHW = 7.6, KLANE = 3.3, RHW = 3.3, FLAT = 80, FALL = 115, PAR = 70; const JGAP = 10.5; // crossing road half width; ramp half width; (JGAP: the parapet's gap either side of a junction, as wide as the ramp's flared mouth (~10.3 m half width): at RHW + 2.5 a van turning in a little late was held by the stub on the deck, wedged at the S109 Kuiplaan oprit losing 27%, playtest 2026-12-12 D2) deck height; junctions at +-JD from the ring; ramp length; parallel lane
// (2026-12-08, Tristan: "afritten should be proper separate deceleration lanes branching off the highway, not the road widening
// randomly with weird lane lines") every ramp is a real uitvoeg-/invoegstrook now, measured from the snelweg's own edge line EL:
//   taper TAP m where the lane opens (an afrit) or closes (an oprit) against the right-hand lane, blokmarkering between them,
//   then the full lane alongside, then from DIV m before the junction it bends away (the puntstuk: striped while it is narrow,
//   grass once it is wide), climbs and meets the crossing road. Where two aansluitingen lie close together the oprit of one runs on
//   into the afrit of the next as one weefvak, the Dutch way, instead of two tapers nose to nose.
const GORE = 8, SHO = 2.5; // EL: the right-hand lane's edge line; SHO: the ramp's vluchtstrook
// (2026-12-09, Tristan: "the op/afritten can be a bit nicer") an afrit opens into two lanes (an opstelvak: left turn, right turn)
// for the last OPS metres before its stop line, the way every Dutch afrit with lights does
// (rampProf, js/wegplan.js)
const toW = ([x, y]) => [OX + x * SC, OZ + y * SC], toMap = (x, z) => [(x - OX) / SC, (z - OZ) / SC];

export function createRingweg(deps) {
  const { THREE, scene } = deps, lam = (o) => deps.lam(o);
  // ---- roads
  const roads = [];
  // a road from points [[x, z, y?]...] already spaced about STEP apart
  function addRoad(pts, o) {
    const n = pts.length, P = new Float32Array(n * 2), Y = new Float32Array(n), cum = new Float32Array(n), Wd = new Float32Array(n); // Wd: the half width at each sample (a ramp flares where it meets the crossing road)
    for (let i = 0; i < n; i++) { P[i * 2] = pts[i][0]; P[i * 2 + 1] = pts[i][1]; Y[i] = pts[i][2] || 0; Wd[i] = pts[i][3] || o.hw; if (i) cum[i] = cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); }
    const r = { i: roads.length, P, Y, Wd, cum, n, L: cum[n - 1] + (o.closed ? Math.hypot(pts[0][0] - pts[n - 1][0], pts[0][1] - pts[n - 1][1]) : 0), hw: o.hw, ...o }; roads.push(r); return r;
  }
  // position, direction and height at arc length s
  function at(r, s) {
    if (r.closed) s = ((s % r.L) + r.L) % r.L; else s = Math.max(0, Math.min(r.L, s));
    let lo = 0, hi = r.n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (r.cum[m] <= s) lo = m; else hi = m; }
    let i = lo, j = lo + 1; if (r.closed && s >= r.cum[r.n - 1]) { i = r.n - 1; j = 0; } if (j >= r.n) { j = r.n - 1; i = j - 1; }
    const a0 = r.cum[i], seg = (j === 0 ? r.L : r.cum[j]) - a0 || 1, u = Math.max(0, Math.min(1, (s - a0) / seg)), ax = r.P[i * 2], az = r.P[i * 2 + 1], bx = r.P[j * 2], bz = r.P[j * 2 + 1], dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1;
    return { x: ax + dx * u, z: az + dz * u, tx: dx / l, tz: dz / l, y: r.Y[i] + (r.Y[j] - r.Y[i]) * u };
  }
  const pos = (r, s, d) => { const a = at(r, s); return [a.x - a.tz * d, a.z + a.tx * d, a.y]; }; // d: metres right of the road's direction
  // the nearest point of a road: s, the signed distance d (+ right) and the true distance q; i0: a sample to search around
  function near(r, x, z, i0, span = 14) {
    let best = 1e18, bi = 0; const lo = i0 == null ? 0 : i0 - span, hi = i0 == null ? r.n - 1 : i0 + span;
    for (let k = lo; k <= hi; k++) { let i = k; if (r.closed) i = ((k % r.n) + r.n) % r.n; else if (i < 0 || i >= r.n) continue; const d = (r.P[i * 2] - x) ** 2 + (r.P[i * 2 + 1] - z) ** 2; if (d < best) { best = d; bi = i; } }
    let out = null;
    for (const j of [bi - 1, bi]) { let i0b = j, i1; if (r.closed) { i0b = ((j % r.n) + r.n) % r.n; i1 = (i0b + 1) % r.n; } else { if (j < 0 || j >= r.n - 1) continue; i1 = j + 1; }
      const ax = r.P[i0b * 2], az = r.P[i0b * 2 + 1], dx = r.P[i1 * 2] - ax, dz = r.P[i1 * 2 + 1] - az, ll = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / ll)), qx = ax + dx * t, qz = az + dz * t, q = Math.hypot(x - qx, z - qz);
      if (!out || q < out.q) { const l = Math.sqrt(ll); out = { s: r.cum[i0b] + t * l, d: (x - qx) * (-dz / l) + (z - qz) * (dx / l), q, x: qx, z: qz, i: bi, y: r.Y[i0b] + (r.Y[i1] - r.Y[i0b]) * t, hw: r.Wd[i0b] + (r.Wd[i1] - r.Wd[i0b]) * t }; } }
    return out || { s: r.cum[bi], d: 0, q: Math.sqrt(best), x: r.P[bi * 2], z: r.P[bi * 2 + 1], i: bi, y: r.Y[bi], hw: r.Wd[bi] };
  }

  // ---- the ring's centre line (not a road itself: the carriageways and the ramps are offsets of it)
  const C = (() => { const q = G.HIGHWAYS[0].pts.map(toW), n = q.length, cum = [0]; for (let i = 1; i < n; i++) cum.push(cum[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
    return { q, n, cum, L: cum[n - 1] + Math.hypot(q[0][0] - q[n - 1][0], q[0][1] - q[n - 1][1]) }; })();
  const wrap = (s) => ((s % C.L) + C.L) % C.L;
  function cAt(s) { s = wrap(s); let lo = 0, hi = C.n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (C.cum[m] <= s) lo = m; else hi = m; } const i = s >= C.cum[C.n - 1] ? C.n - 1 : lo, j = (i + 1) % C.n, a0 = C.cum[i], seg = (j === 0 ? C.L : C.cum[j]) - a0 || 1, u = (s - a0) / seg;
    const [ax, az] = C.q[i], [bx, bz] = C.q[j], dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1; return { x: ax + dx * u, z: az + dz * u, tx: dx / l, tz: dz / l, rx: -dz / l, rz: dx / l }; }
  const cPos = (s, l) => { const a = cAt(s); return [a.x + a.rx * l, a.z + a.rz * l]; }; // l: metres right of clockwise (the inner side)
  function cNear(x, z) { let best = 1e18, bi = 0; for (let i = 0; i < C.n; i++) { const d = (C.q[i][0] - x) ** 2 + (C.q[i][1] - z) ** 2; if (d < best) { best = d; bi = i; } } return C.cum[bi]; }
  // the carriageways: clockwise on the inner side, the other way round on the outer side (its own direction runs against s)
  const CWAY = {};
  { const a = [], b = []; for (let s = 0; s < C.L - STEP / 2; s += STEP) { a.push(cPos(s, CLC)); b.unshift(cPos(s, -CLC)); }
    CWAY[1] = addRoad(a, { kind: 'ring', dir: 1, closed: true, hw: CHW, name: 'A10' }); CWAY[-1] = addRoad(b, { kind: 'ring', dir: -1, closed: true, hw: CHW, name: 'A10' }); }
  const RAILS = { 1: [], [-1]: [] }; // (2026-12-09) the outer vangrail's spans along the ring, per side: the van stops against it (update)
  const ringS = (r, s) => { const a = at(r, s); return cNear(a.x, a.z); }; // where a carriageway point lies along the centre line

  // ---- the exits: an aansluiting each
  const EXITS = G.RING_EXITS.map((e) => { const [x, z] = toW(e.at); return { e, s: cNear(x, z), ramps: {} }; });
  for (const X of EXITS) {
    const c = cAt(X.s), P = (l) => [c.x + c.rx * l, c.z + c.rz * l];
    // the crossing road, from the outer side inwards: the motorway (a knooppunt) or a stub, the viaduct, then the stadsroute to the
    // gate. Its line comes from js/kaasgeo.js crossLine, which the map paints too
    const q = G.crossLine(X.e).map(toW); let sC = 0, bd = 1e9; { let acc = 0; for (let i = 0; i < q.length; i++) { if (i) acc += Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]); const d = Math.hypot(q[i][0] - c.x, q[i][1] - c.z); if (d < bd) { bd = d; sC = acc; } } }
    { let acc = 0; for (let i = 0; i < q.length; i++) { if (i) acc += Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]); q[i][2] = DECK * (1 - ss((Math.abs(acc - sC) - FLAT) / FALL)); } }
    X.K = addRoad(q, { kind: 'cross', X, hw: KHW, sC, name: X.e.kind === 'K' ? X.e.hw : `${X.e.id} ${X.e.street || X.e.name}`, limit: X.e.kind === 'K' ? 100 : 80 });
    // the four ramps, as offsets of the ring: a parallel lane, a long S out to the junction, climbing to the deck
    for (const dir of [1, -1]) for (const kind of ['afrit', 'oprit']) {
      // the neighbour this ramp faces along the ring (an oprit: the next exit on; an afrit: the one before): close enough, one weefvak
      const D = Math.min(...EXITS.filter((Y) => Y !== X).map((Y) => wrap(dir * (kind === 'oprit' ? Y.s - X.s : X.s - Y.s)))), weave = D < 2 * RAMP + 140;
      const Lr = weave ? D / 2 + 6 : RAMP, Lb = Lr - 1.5, n = Math.round(Lb / STEP), out = [], LI = [], LW = [], RS = []; // (a weave's two halves overlap 12 m at the middle, so the van never meets a road's end there)
      for (let k = 0; k <= n; k++) { const t = k / n * Lb, back = kind === 'afrit' ? Lb - t : t, P = rampProf(back, Lb, weave, kind === 'afrit'), l = P.li + P.w / 2; // t: metres along the ramp; back: metres from the junction
        const s = kind === 'afrit' ? X.s - dir * (1.5 + back) : X.s + dir * (1.5 + back), p = cPos(s, dir * l); out.push([p[0], p[1], P.y, P.w / 2 + 2.3 + 4.5 * ss((20 - back) / 20)]); LI.push(P.li); LW.push(P.w); RS.push(s); } // (a wide mouth at the junction, so the turn is easy)
      X.ramps[kind + dir] = addRoad(out, { kind, X, dir, hw: RHW, Lr, Lb, weave, LI, LW, RS, name: `${kind} ${X.e.kind === 'K' ? X.e.hw : X.e.id}` });
    }
    X.sJ = { 1: sC + JD, [-1]: sC - JD }; X.sC0 = sC;
    X.K.run = X.e.kind === 'K' ? [22, sC + JD - 10] : [sC - JD + 10, X.K.L - 22]; // where traffic is put down; it comes and goes at the gate (or the motorway's far end) and over the ramps
    X.K.inn = X.e.kind === 'K' ? -1 : 1; // which way along it the traffic's end lies (the gate, or the motorway) // where each carriageway's ramps meet the crossing road (along it)
  }
  // (2026-12-31, Tristan: "have a highway road to it") the A4 is a motorway you drive to its end: its gate is Den Kaas (at s = 0, the crossing road runs
  // from there up to the ring), and where it splits (s = split) the lanes for Schiptagat and the A9 leave it, which js/rit.js drives on its own strip
  const BACK = EXITS.filter((X) => X.e.gate), isBack = (X) => BACK.includes(X), A4X = EXITS.find((X) => X.e.gate === 'haag'), A5X = EXITS.find((X) => X.e.gate === 'bazaar'); /* (2027-01-01) two motorways run on to a town: the A4, which splits, and the A5 to De Bazaar in Beverkaas, which does not */ A5X.K.limit = 100; { const [x, z] = toW(G.A4_SPLIT); A4X.K.split = near(A4X.K, x, z, null).s; A4X.K.limit = 100; for (let i = 0; i < A4X.K.n; i++) { const s = A4X.K.cum[i] - A4X.K.split; if (s < 100 && s > -44) A4X.K.Wd[i] = KHW + 3.8; } } // (room for the lane that leaves)
  const haagOpen = () => !!(deps.open && deps.open(A4X.e.gate)), a4Key = (T) => (T && T.exit === A4X.e ? T.key || (haagOpen() ? A4X.e.gate : 'air') : null); // where a trip that leaves the ring here is going
  // (2026-12-09, Tristan: "district <-> highway seamless, maybe even open world") every stadsroute ends at a gate where its quarter
  // begins: the quarter (js/wijk.js, or the home streets themselves) is stitched on there (js/naad.js), so nothing of the ring may
  // stand where the quarter's streets lie. How far a quarter reaches past its gate: ahead (L), to the right (R) and to the left (Lf).
  const TOWN = { home: { L: 640, R: 165, Lf: 95, canal: [31, 592, -18.75, -11.25] /* the Kipkruidengracht, x 219 to -342: metres past the gate, metres to the right (js/main.js CZ) */ }, haag: { L: 430, R: 330, Lf: 150 }, bazaar: { L: 250, R: 70, Lf: 130 }, def: { L: 600, R: 145, Lf: 48 } };
  const GATES = EXITS.filter((X) => X.e.road).map((X) => { const a = at(X.K, X.K.L), b = TOWN[X.e.dest[0]] || TOWN.def; return { e: X.e, X, key: X.e.dest[0], x: a.x, z: a.z, tx: a.tx, tz: a.tz, h: Math.atan2(a.tx, a.tz), ...b }; });
  for (const X of BACK) { const a = at(X.K, 0); GATES.push({ e: X.e, X, key: X.e.gate, back: true, x: a.x, z: a.z, tx: -a.tx, tz: -a.tz, h: Math.atan2(-a.tx, -a.tz), ...TOWN[X.e.gate] }); }
  for (const g of GATES) g.X.K.gate = g.key;
  const gateDist = (g, s) => (g.back ? s : g.X.K.L - s); // metres to a quarter's gate along its road
  const inTown = (x, z, m = 0) => GATES.some((g) => { const dx = x - g.x, dz = z - g.z, a = dx * g.tx + dz * g.tz, l = dx * -g.tz + dz * g.tx; return a > -m && a < g.L + m && l > -g.Lf - m && l < g.R + m; });

  const outer = (s, side) => { let o = HW; for (const Y of EXITS) for (const kind of ['afrit', 'oprit']) { const r = Y.ramps[kind + side], ds = wrap(side * (kind === 'afrit' ? Y.s - s : s - Y.s)); if (ds < 1.5 || ds > r.Lr) continue; const q = rampProf(ds - 1.5, r.Lb, r.weave, kind === 'afrit'); o = Math.max(o, q.li + q.w + SHO); } return o; }; // the outer edge of the tarmac at s on one carriageway: a neighbour's oprit may still run alongside
  const alongside = (s, side) => { for (const Y of EXITS) for (const kind of ['afrit', 'oprit']) { const r = Y.ramps[kind + side], ds = wrap(side * (kind === 'afrit' ? Y.s - s : s - Y.s)); if (ds < 1.5 || ds > r.Lr) continue; const q = rampProf(ds - 1.5, r.Lb, r.weave, kind === 'afrit'); if (q.li - EL < 0.6 && q.w > 0.25) return true; } return false; }; // a lane runs right beside the snelweg's edge line here (blokmarkering)
  // ---- a spatial hash of every road's samples
  const CELL = 28, grid = new Map(), key = (cx, cz) => cx * 73856093 ^ cz * 19349663;
  for (const r of roads) for (let i = 0; i < r.n; i++) { const k = key(Math.floor(r.P[i * 2] / CELL), Math.floor(r.P[i * 2 + 1] / CELL)); let a = grid.get(k); if (!a) grid.set(k, (a = [])); const last = a.length - 2; if (last < 0 || a[last] !== r.i) a.push(r.i, i); }
  function around(x, z) { const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL), out = new Map(); for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const a = grid.get(key(cx + dx, cz + dz)); if (a) for (let k = 0; k < a.length; k += 2) if (!out.has(a[k])) out.set(a[k], a[k + 1]); } return out; }

  // ---- where each landmark stands (2026-12-08, Tristan: "on the A4 entry you still drive through something orange"): the map's
  // points put some of them on a road (the Olympisch Kaasstadion's brick stands sat across the S110 Eddylaan right before the oprit
  // to the A4). Each one is pushed straight away from the nearest road until its whole footprint clears the tarmac and the bank.
  const FOOT = { stadium: 50, dome: 42, hall: 64, towers: 72, shoe: 42, tower: 20, chimneys: 46, adam: 26, oldstadium: 50, bigbox: 62, bank: 48, markthal: 64, brewery: 44 };
  const SIGHT_AT = new Map();
  for (const S of G.SIGHTS) { let [x, z] = toW(S.at);
    const circles = () => { if (S.kind !== 'turbines') return [[x, z, FOOT[S.kind] || 40]]; const c = cAt(cNear(x, z)); return [-2, -1, 0, 1, 2].map((i) => [x + i * 70 * c.tx, z + i * 70 * c.tz, 14]); };
    for (let it = 0; it < 30; it++) { let worst = null;
      for (const [cx, cz, rad] of circles()) for (const r of roads) { const n = near(r, cx, cz, null), need = rad + n.hw + n.y * 1.6 + 6; if (n.q < need && (!worst || need - n.q > worst.k)) worst = { k: need - n.q, n, cx, cz }; }
      if (!worst) break; const { n, cx, cz } = worst; let ux = cx - n.x, uz = cz - n.z, l = Math.hypot(ux, uz); if (l < 0.01) { const a = at(roads[0], 0); ux = -a.tz; uz = a.tx; l = 1; } x += ux / l * (worst.k + 2); z += uz / l * (worst.k + 2); }
    SIGHT_AT.set(S, [x, z]); }
  const SKIP = new Set(G.SIGHTS.filter((S) => inTown(...SIGHT_AT.get(S), FOOT[S.kind] || 40))); // a landmark the map put where a quarter's streets go on past its gate

  // ---- build it
  const root = new THREE.Group(); root.visible = false; scene.add(root);
  const merge = (geos) => { let nv = 0, ni = 0; const hasUV = geos.every((g) => g.attributes.uv); for (const g of geos) { nv += g.attributes.position.count; ni += g.index.count; }
    const P = new Float32Array(nv * 3), Nn = new Float32Array(nv * 3), U = hasUV ? new Float32Array(nv * 2) : null, I = new Uint32Array(ni); let ov = 0, oi = 0;
    for (const g of geos) { P.set(g.attributes.position.array, ov * 3); Nn.set(g.attributes.normal.array, ov * 3); if (U) U.set(g.attributes.uv.array, ov * 2); const ix = g.index.array; for (let k = 0; k < ix.length; k++) I[oi + k] = ix[k] + ov; ov += g.attributes.position.count; oi += ix.length; g.dispose(); }
    const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.BufferAttribute(Nn, 3)); if (U) out.setAttribute('uv', new THREE.BufferAttribute(U, 2)); out.setIndex(new THREE.BufferAttribute(I, 1)); return out; };
  // a strip between two rows of points [x, y, z] (left row, right row, seen along the direction), facing up
  function strip(A, B, vs) { const pos = [], uv = [], idx = []; for (let k = 0; k < A.length; k++) { pos.push(...A[k], ...B[k]); if (vs) uv.push(0, vs[k], 1, vs[k]); if (k) { const b = (k - 1) * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (vs) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; }
  const rows = (r, dl, dr, lift = 0, s0 = 0, s1 = r.L) => { const A = [], B = [], V = []; const n = Math.max(1, Math.ceil((s1 - s0) / STEP)); for (let k = 0; k <= n; k++) { const s = s0 + (s1 - s0) * k / n, a = at(r, s); A.push([a.x - a.tz * dl, a.y + lift, a.z + a.tx * dl]); B.push([a.x - a.tz * dr, a.y + lift, a.z + a.tx * dr]); V.push(s / 12); } return [A, B, V]; };
  const tex = (draw, w = 256) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = 64; const g = cv.getContext('2d'); g.fillStyle = '#4c4e52'; g.fillRect(0, 0, w, 64); for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},.05)`; g.fillRect(Math.random() * w, Math.random() * 64, 2, 2); } g.fillStyle = '#f2f0e8'; draw(g, w); const t = new THREE.CanvasTexture(cv); t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace; return t; };
  // the A10: one ribbon across both carriageways and the middenberm
  { const X = (l) => (l + HW) / (2 * HW) * 512, t = tex((g) => { g.fillStyle = '#5a5a58'; g.fillRect(X(-MED), 0, X(MED) - X(-MED), 64); g.fillStyle = '#f2f0e8'; const line = (l, w = 0.15) => g.fillRect(X(l - w), 0, Math.max(1, X(l + w) - X(l - w)), 64), dash = (l) => g.fillRect(X(l - 0.08), 0, Math.max(1, X(l + 0.08) - X(l - 0.08)), 16);
      for (const s of [1, -1]) { line(s * (MED + 0.45)); line(s * (MED + 0.6 + 3 * LANE)); for (let k = 1; k < 3; k++) dash(s * (MED + 0.6 + k * LANE)); } }, 512);
    const A = [], B = [], V = []; for (let s = 0; s <= C.L + 0.01; s += STEP) { const a = cAt(s); A.push([a.x - a.rx * HW, 0.03, a.z - a.rz * HW]); B.push([a.x + a.rx * HW, 0.03, a.z + a.rz * HW]); V.push(s / 12); }
    const m = new THREE.Mesh(strip(A, B, V), lam({ map: t })); m.receiveShadow = true; root.add(m); }
  // a ramp's tarmac and paint (rampProf): the lane and its vluchtstrook over the A10's edge where they run alongside, blokmarkering
  // on the edge line, the outer edge line from the first metre of the taper, the striped puntstuk, the inner edge line once apart
  const profAt = (r, s) => { let lo = 0, hi = r.n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (r.cum[m] <= s) lo = m; else hi = m; } const u = Math.max(0, Math.min(1, (s - r.cum[lo]) / ((r.cum[hi] - r.cum[lo]) || 1))), li = r.LI[lo] + (r.LI[hi] - r.LI[lo]) * u, w = r.LW[lo] + (r.LW[hi] - r.LW[lo]) * u; return { li, w, c: li + w / 2 }; };
  const backAt = (r, s) => (r.kind === 'afrit' ? r.L - s : s); // ~metres from the junction
  function rampPaint(r, rg, lg) {
    const seg = (f, lift, out) => { let A = [], B = []; const flush = () => { if (A.length > 1) out.push(strip(A, B)); A = []; B = []; };
      for (let k = 0; k < r.n; k++) { const q = f(k); if (!q) { flush(); continue; } const a = at(r, r.cum[k]), [dl, dr] = q; A.push([a.x - a.tz * dl, a.y + lift, a.z + a.tx * dl]); B.push([a.x - a.tz * dr, a.y + lift, a.z + a.tx * dr]); } flush(); };
    const P = (k) => { const li = r.LI[k], w = r.LW[k]; return { li, w, c: li + w / 2, gap: li - EL, back: backAt(r, r.cum[k]) }; };
    // tarmac: from just over the A10's edge line (alongside, and over the narrow end of the puntstuk) or the ramp's own verge, to its vluchtstrook
    seg((k) => { const q = P(k), wd = r.Wd[k], f = q.back >= DIV ? 1 : 1 - ss((q.gap - GORE + 0.5) / 5), a = Math.min(EL - 0.3 - q.c, -wd); return [-wd + (a + wd) * f, Math.max(q.w / 2 + SHO, wd)]; }, 0.04, rg); // (2026-12-09) past the striped puntstuk the tarmac draws back in a rounded nose, never a square notch
    seg((k) => { const q = P(k); return q.back < 12 ? null : [q.w / 2 + 0.05, q.w / 2 + 0.2]; }, 0.06, lg); // the outer edge line
    seg((k) => { const q = P(k); return q.back < 12 || q.gap < 0.6 ? null : [-q.w / 2 - 0.2, -q.w / 2 - 0.05]; }, 0.06, lg); // the inner edge line, once the lane has left the snelweg
    seg((k) => { const q = P(k); return q.back >= DIV || q.gap >= GORE + 1 ? null : [EL - q.c - 0.15, EL - q.c + 0.15]; }, 0.06, lg); // the snelweg's edge line round the nose (the tarmac hides the A10's own)
    for (let s0 = 0; s0 < r.L - 0.6; s0 += 2.4) { const q = profAt(r, s0 + 0.3), gap = q.li - EL; if (gap < 0.8 || gap >= GORE || backAt(r, s0) >= DIV) continue; const [A, B] = rows(r, EL + 0.3 - q.c, -q.w / 2 - 0.3, 0.065, s0, s0 + 0.6); lg.push(strip(A, B)); } // the puntstuk's bars
  }
  // the crossing roads (2x2, a double line in the middle) and the ramps (one lane)
  // (2026-12-09) the centre line and the edge lines stop where a ramp meets the road (the kruispuntvlak is plain tarmac, no line
  // across an afrit's mouth), and the motorway a knooppunt leads to has a steel barrier and two solid lines in the middle, not an 80 road's double line
  { const X = (d) => (d + KHW) / (2 * KHW) * 256, lane = (g, line) => { line(-2 * KLANE - 0.3); line(2 * KLANE + 0.3); for (const s of [1, -1]) g.fillRect(X(s * (KLANE + 0.1) - 0.07), 0, Math.max(1, X(0.14) - X(0)), 16); };
    const t = tex((g) => { const line = (d, w = 0.12) => g.fillRect(X(d - w), 0, Math.max(1, X(d + w) - X(d - w)), 64); line(-0.22, 0.09); line(0.22, 0.09); lane(g, line); });
    const tm = tex((g) => { const line = (d, w = 0.12) => g.fillRect(X(d - w), 0, Math.max(1, X(d + w) - X(d - w)), 64); g.fillStyle = '#5a5a58'; g.fillRect(X(-0.3), 0, X(0.3) - X(-0.3), 64); g.fillStyle = '#f2f0e8'; line(-0.42, 0.08); line(0.42, 0.08); lane(g, line); });
    const tp = tex(() => {});
    const kg = [], kp = [], kmw = [], rg = [], lg = [], bar = [];
    for (const r of roads) { if (r.kind === 'cross') { const J = [r.X.sJ[-1], r.X.sJ[1]].sort((a, b) => a - b), cuts = [0, J[0] - 10.5, J[0] + 10.5, J[1] - 10.5, J[1] + 10.5, r.L].map((v) => Math.max(0, Math.min(r.L, v)));
        for (let i = 0; i < 5; i++) { const a = cuts[i], b = cuts[i + 1]; if (b - a < 0.5) continue; const [A, B, V] = rows(r, -KHW, KHW, 0.035, a, b); if (i === 0 && isBack(r.X)) { const T1 = rows(r, -KHW, KHW, 0.035, 0, 150), T2 = rows(r, -KHW, KHW, 0.035, 150, b); kg.push(strip(...T1)); kmw.push(strip(...T2)); } else (i % 2 ? kp : i === 0 && r.X.e.kind === 'K' ? kmw : kg).push(strip(A, B, V));
          if (i === 0 && r.X.e.kind === 'K' && b - a > 4) { const a1 = isBack(r.X) ? 150 : a, [A2] = rows(r, 0, 0, 0.35, a1, b - 1), [A3] = rows(r, 0, 0, 0.85, a1, b - 1); bar.push(strip(A2, A3)); } } }
      if (r.kind === 'afrit' || r.kind === 'oprit') rampPaint(r, rg, lg); }
    for (const [geos, map] of [[kg, t], [kp, tp], [kmw, tm]]) if (geos.length) { const m = new THREE.Mesh(merge(geos), lam({ map })); m.receiveShadow = true; root.add(m); }
    if (bar.length) root.add(new THREE.Mesh(merge(bar), lam({ color: 0xb8bcc2, side: THREE.DoubleSide })));
    // blokmarkering along the ring: 1 m blocks every 4 m, 0.40 wide, on the edge line wherever a ramp lane runs beside it. One phase for
    // the whole carriageway, so the two halves of a weefvak never lay their blocks over each other where they meet
    for (const side of [1, -1]) for (let s = 0; s < C.L - 1; s += 4) { if (!alongside(s + 0.5, side)) continue; const l0 = side * EL - 0.2, l1 = side * EL + 0.2, A = [], B = [];
      for (const u of [s, s + 1]) { const p0 = cPos(u, l0), p1 = cPos(u, l1); A.push([p0[0], 0.065, p0[1]]); B.push([p1[0], 0.065, p1[1]]); } lg.push(strip(A, B)); }
    const off = (f) => ({ polygonOffset: true, polygonOffsetFactor: f, polygonOffsetUnits: f }); // over the A10's own ribbon, never fighting it
    const rm = new THREE.Mesh(merge(rg), lam({ color: 0x4c4e52, ...off(-1) })); rm.receiveShadow = true; root.add(rm); root.add(new THREE.Mesh(merge(lg), lam({ color: 0xf2f0e8, ...off(-2) }))); }
  // the banks under everything that is raised (1 : 1.6), parapets on the viaducts, pillars in the middenberm, rails
  { const bank = [], wall = [], K2 = deps.kit(), over = (x, z) => { const s = cNear(x, z), a = cAt(s); return Math.abs((x - a.x) * a.rx + (z - a.z) * a.rz) < HW + 3 && Math.hypot(x - a.x, z - a.z) < HW + 6; };
    for (const r of roads) { if (r.kind === 'ring') continue;
      for (const side of [-1, 1]) { let A = [], B = [], WA = [], WB = []; const flush = () => { if (A.length > 1) bank.push(side > 0 ? strip(A, B) : strip(B, A)); if (WA.length > 1) wall.push(strip(WA, WB)); A = []; B = []; WA = []; WB = []; };
        for (let k = 0; k < r.n; k++) { const x = r.P[k * 2], z = r.P[k * 2 + 1], y = r.Y[k], hw = r.Wd[k], a = at(r, r.cum[k]), nx = -a.tz * side, nz = a.tx * side, ex = x + nx * hw, ez = z + nz * hw;
          if (y < 0.08) { flush(); continue; }
          if (over(x, z)) { if (A.length) { if (A.length > 1) bank.push(side > 0 ? strip(A, B) : strip(B, A)); A = []; B = []; } } else { A.push([ex, y + 0.02, ez]); B.push([ex + nx * y * 1.6, 0, ez + nz * y * 1.6]); }
          const sk = r.cum[k], atJ = r.kind === 'cross' ? Math.abs(sk - r.X.sJ[1]) < JGAP || Math.abs(sk - r.X.sJ[-1]) < JGAP : r.kind === 'afrit' ? sk > r.L - KHW - 2 : sk < KHW + 2; // no parapet across a junction
          if (y > 0.6 && !atJ) { WA.push([ex, y + 0.35, ez]); WB.push([ex, y + 0.95, ez]); } else if (WA.length) { if (WA.length > 1) wall.push(strip(WA, WB)); WA = []; WB = []; } }
        flush(); } }
    for (const X of EXITS) { const c = cAt(X.s); for (const l of [0, -(HW + 1.2), HW + 1.2]) for (const d of [-5, 5]) { const x = c.x + c.rx * l + c.tx * d, z = c.z + c.rz * l + c.tz * d; K2.box(1.1, DECK - 0.3, 1.1, 0x9a9a94, x, (DECK - 0.3) / 2, z, Math.atan2(c.tx, c.tz)); }
      const k0 = at(X.K, X.K.sC - HW - 2), k1 = at(X.K, X.K.sC + HW + 2); K2.box(2 * KHW + 0.6, 0.7, Math.hypot(k1.x - k0.x, k1.z - k0.z), 0x8a8a84, (k0.x + k1.x) / 2, DECK - 0.38, (k0.z + k1.z) / 2, Math.atan2(k1.x - k0.x, k1.z - k0.z)); }
    if (bank.length) { const m = new THREE.Mesh(merge(bank), lam({ color: 0x6f8f52 })); m.receiveShadow = true; root.add(m); }
    // rails: the middenberm, and the outer edges where no ramp runs alongside
    const rail = (l, s0, s1) => { const A = [], B = []; for (let s = s0; s <= s1 + 0.01; s += STEP) { const p = cPos(s, l); A.push([p[0], 0.35, p[1]]); B.push([p[0], 0.8, p[1]]); } if (A.length > 1) wall.push(strip(A, B)); };
    rail(0.3, 0, C.L); rail(-0.3, 0, C.L);
    const CLEAR = (() => { let b = 12; while (b < DIV && rampProf(b, 999, true).li - 2.3 < HW + 3) b += 1; return b; })(); // metres from the junction where a ramp has left the rail's line
    for (const side of [1, -1]) { const gaps = EXITS.flatMap((X) => ['afrit', 'oprit'].map((kind) => { const r = X.ramps[kind + side], g = kind === 'afrit' ? -side : side, a = X.s + g * (CLEAR + 1.5), b = X.s + g * (r.Lr + 6); return [Math.min(a, b), Math.max(a, b)]; })).map(([a, b]) => [wrap(a), wrap(b)]).filter(([a, b]) => b > a).sort((p, q) => p[0] - q[0]); let s = 0; for (const [a, b] of gaps) { if (a > s + 8) { rail(side * (HW - 0.2), s, a); RAILS[side].push([s, a]); } s = Math.max(s, b); } if (s < C.L - 8) { rail(side * (HW - 0.2), s, C.L); RAILS[side].push([s, C.L]); } }
    root.add(new THREE.Mesh(merge(wall), lam({ color: 0xb8bcc2, side: THREE.DoubleSide }))); const pm = K2.build(); if (pm) { pm.castShadow = true; root.add(pm); } }
  // lamp masts in the middenberm
  { const K = deps.kit(); K.cyl(0.1, 0.16, 11, 0x8a8e94, 0, 5.5, 0, 8); K.box(0.16, 0.1, 6.4, 0x8a8e94, 0, 10.9, 0); for (const s of [1, -1]) K.box(0.5, 0.12, 0.9, 0xfff4d0, 0, 10.95, s * 3.3);
    const proto = K.build(), n = Math.floor(C.L / 55), inst = new THREE.InstancedMesh(proto.geometry, proto.material, n), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    let m = 0; for (let k = 0; k < n; k++) { if (EXITS.some((X) => Math.abs(wrap(k * 55 - X.s + C.L / 2) - C.L / 2) < KHW + 8)) continue; const a = cAt(k * 55); q4.setFromAxisAngle(up, Math.atan2(a.rx, a.rz)); m4.compose(new THREE.Vector3(a.x, 0, a.z), q4, new THREE.Vector3(1, 1, 1)); inst.setMatrixAt(m++, m4); } inst.count = m; inst.frustumCulled = false; root.add(inst); } // (2026-12-08) no mast under a viaduct: they stood through the deck of the crossing road
  // the city beside the roads: ground tiles in the district's colour, houses with its roofs, water where a river or a canal is crossed
  { const tiles = new Map(), houses = [], trees = [], rnd = (() => { let s = 1987; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })(), hex = (c) => new THREE.Color(c), ground = { ...PAL.ground, water: PAL.water };
    const kind = (mx, my) => { const r = G.regionOf(mx, my); if (r === 'lampas') { const d = Math.hypot(mx - G.C0[0], my - G.C0[1]); if (G.CANALS.some((c) => Math.abs(d - c) < 3.4)) return 'water'; } return r === 'start' && G.inPoly(mx, my, G.PIJP.poly) ? 'pijp' : r; };
    const onRoad = (x, z, m) => { for (const [ri, i0] of around(x, z)) { const r = roads[ri], q = near(r, x, z, i0, 40); if (q.q < q.hw + m + q.y * 1.6) return true; } return false; }; // span 40 (was 10): a tree stood on two afrits
    // (2026-12-09) a building for each tile, of the kind the quarter and the distance from the road call for, turned to face the road:
    // row houses with a roof, galerijflats, glass offices, bedrijfshallen; halls and offices often carry a brand on the roof
    const WALLS = { flat: [0xe8e4da, 0xd8d0c0, 0xc8c8c0, 0xb8a890, 0xd8c8b0, 0xa8a8a0], kantoor: [0xb8d0e0, 0x9ab0c0, 0xc8d4dc, 0x8aa0b0, 0xd8dce0], hal: [0xb8bcc2, 0x8a9aa8, 0x2a5a8a, 0xd8d8d0, 0x6a7a6a, 0x9a3a2a, 0xe8e4da] };
    const MIXB = { abd: [['hal', 6], ['kantoor', 1.5], ['flat', 1], ['huis', 1.5]], nosh: [['flat', 3], ['hal', 3], ['huis', 3], ['kantoor', 1]], para: [['flat', 5.5], ['hal', 1.5], ['huis', 3]], lampas: [['huis', 5], ['flat', 2.5], ['hal', 1.5], ['kantoor', 1]], start: [['kantoor', 3], ['flat', 2.5], ['hal', 2], ['huis', 2.5]], pijp: [['huis', 4], ['flat', 3], ['kantoor', 2], ['hal', 1]] };
    const pickB = (r, depth) => { const L = (MIXB[r] || MIXB.start).filter(([t]) => depth < 90 || t !== 'kantoor'); let tot = 0; for (const [, w] of L) tot += w; let u = rnd() * tot; for (const [t, w] of L) { u -= w; if (u <= 0) return t; } return 'huis'; };
    const size = (t, depth) => (t === 'huis' ? [16 + rnd() * 8, 9 + rnd(), 6 + rnd() * 3] : t === 'flat' ? [22 + rnd() * 4, 10 + rnd() * 2, 2.9 * (4 + Math.floor(rnd() * 6))] : t === 'kantoor' ? [14 + rnd() * 6, 14 + rnd() * 6, 18 + rnd() * (depth > 130 ? 30 : 12)] : [20 + rnd() * 5, 16 + rnd() * 5, 8 + rnd() * 4]);
    // (2026-12-09, Tristan: "a nicer transition between district and highway") de stadspoort: the last 250 m of every stadsroute
    // run in between the quarter's own houses, with pavements, street lamps and trees, and end at a row of its houses across
    // the road, so the snelweg turns into the town before the gate (and the town opens out to the snelweg leaving it)
    const POLDER = { has: (x, y) => (y > 800 && x < 420) || x < -6 }, POORT = 250, front = [], poort = deps.kit(), walk = [];
    const onOther = (x, z, m, self) => { for (const [ri, i0] of around(x, z)) { const r = roads[ri]; if (r === self) continue; const q = near(r, x, z, i0, 40); if (q.q < q.hw + m + q.y * 1.6) return true; } return false; };
    for (const X of EXITS) { const r = X.K; if (!X.e.road) continue;
      const reg = { nosh: 'nosh', docks: 'abd', lampas: 'lampas', pijp: 'pijp', sand: 'para', home: 'start' }[X.e.dest[0]] || 'start', P = PAL.roofs[reg] || PAL.roofs.start;
      for (const side of [-1, 1]) {
        let s = r.L - POORT; while (s < r.L - 24) { const t = rnd() < (reg === 'para' || reg === 'nosh' ? 0.35 : 0.65) ? 'huis' : 'flat', w = 11 + rnd() * 8, d = t === 'huis' ? 9 + rnd() * 2 : 11 + rnd() * 2, h = t === 'huis' ? 8 + rnd() * 3 : 2.9 * (3 + Math.floor(rnd() * 3)), a = at(r, s + w / 2);
          if (a.y < 0.3) { const off = KHW + 5.2 + d / 2, x = a.x - a.tz * side * off, z = a.z + a.tx * side * off; if (!onOther(x, z, Math.hypot(w, d) / 2 + 1, r)) { const b = { x, z, ry: Math.atan2(a.tz * side, -a.tx * side), type: t, w, d, h, wall: P[Math.floor(rnd() * P.length)], roof: [0x4a3a34, 0x3a3c40, 0x7a3a2a][Math.floor(rnd() * 3)], sign: null }; houses.push(b); front.push(b); } }
          s += w + 0.4; }
        const A = [], B = []; for (let s2 = r.L - POORT; s2 <= r.L; s2 += 4) { const a = at(r, s2); if (a.y > 0.3) continue; const l0 = side * (KHW + 0.3), l1 = side * (KHW + 4.6); A.push([a.x - a.tz * l0, 0.05, a.z + a.tx * l0]); B.push([a.x - a.tz * l1, 0.05, a.z + a.tx * l1]); }
        if (A.length > 1) walk.push(side > 0 ? strip(B, A) : strip(A, B)); // the pavement
        for (let s2 = r.L - POORT + 8; s2 < r.L - 6; s2 += 26) { const a = at(r, s2), l = side * (KHW + 1), x = a.x - a.tz * l, z = a.z + a.tx * l; poort.cyl(0.08, 0.12, 6, 0x3a3e44, x, 3, z, 6); poort.box(0.3, 0.25, 0.9, 0x3a3e44, x + a.tz * side * 0.4, 6, z - a.tx * side * 0.4, Math.atan2(a.tz, -a.tx)); // a street lamp
          const t2 = s2 + 13; if (t2 < r.L - 10) { const b = at(r, t2), l2 = side * (KHW + 3), tx = b.x - b.tz * l2, tz = b.z + b.tx * l2, T = { x: tx, z: tz, k: 0.62 + rnd() * 0.15, kind: 0, ry: rnd() * 6.28, tint: Math.floor(rnd() * 6) }; if (side < 0 || t2 < r.L - 45) trees.push(T); /* (none in front of the sign at the gate) */ } } } // and a tree between
    } // (2026-12-09) no row of houses across the end of the road any more: the quarter itself carries on past the gate (js/naad.js)
    if (walk.length) { const m = new THREE.Mesh(merge(walk), lam({ color: 0xc8c4bc, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })); m.receiveShadow = true; root.add(m); }
    { const m = poort.build(); if (m) root.add(m); }
    // bedrijventerreinen: a block of halls with its own streets behind the berm, where the quarter is one for it and no aansluiting is near
    const zones = [], inZone = (x, z, m = 0) => zones.some((Z) => { const dx = x - Z.ox, dz = z - Z.oz, a = dx * Z.tx + dz * Z.tz, l = dx * Z.nx + dz * Z.nz; return Math.abs(a) < Z.L / 2 + m && l > -m && l < Z.D + m; });
    for (let s = 260, side = 1; s < C.L && zones.length < 9; s += 420 + rnd() * 200, side = -side) { if (EXITS.some((X) => Math.abs(wrap(s - X.s + C.L / 2) - C.L / 2) < 330)) continue;
      const a = cAt(s), l0 = outer(s, side) + 26, Z = { tx: a.tx, tz: a.tz, nx: side * a.rx, nz: side * a.rz, L: 230, D: 150 }; [Z.ox, Z.oz] = cPos(s, side * l0);
      const [mx, my] = toMap(Z.ox + Z.nx * 75, Z.oz + Z.nz * 75), r = kind(mx, my); if (!['abd', 'start', 'nosh', 'para'].includes(r)) continue;
      let bad = 0; for (const fa of [-0.45, 0, 0.45]) for (const fl of [0.1, 0.5, 0.9]) { const x = Z.ox + Z.tx * fa * Z.L + Z.nx * fl * Z.D, z = Z.oz + Z.tz * fa * Z.L + Z.nz * fl * Z.D, [qx, qy] = toMap(x, z); if (onRoad(x, z, 10) || kind(qx, qy) === 'water') bad++; }
      if (bad <= 1 && !G.SIGHTS.some((q) => { const [qx, qz] = SIGHT_AT.get(q); return Math.hypot(qx - Z.ox - Z.nx * 75, qz - Z.oz - Z.nz * 75) < (FOOT[q.kind] || 40) + 160; })) zones.push(Z); }
    const put = (x, z, depth, fx, fz) => { const tx = Math.round(x / 30), tz = Math.round(z / 30), k = tx + ':' + tz; if (tiles.has(k)) return; const wx = tx * 30, wz = tz * 30; if (inTown(wx, wz, 22)) return; const [mx, my] = toMap(wx, wz), r = kind(mx, my); if (POLDER.has(mx, my)) { tiles.set(k, [wx, wz, hex(['#86a860', '#7ea058', '#8fae66'][((Math.floor(mx / 24) % 3) + 3) % 3])]); return; } /* the polder of the A4: fields, js/a4.js puts the kassen on them */ tiles.set(k, [wx, wz, hex(ground[r] || PAL.land)]);
      if (inZone(wx, wz, 14) || front.some((b) => Math.hypot(b.x - wx, b.z - wz) < 24) || r === 'water' || depth < 36 || onRoad(wx, wz, 16) || G.SIGHTS.some((q) => { const [qx, qz] = SIGHT_AT.get(q); return Math.hypot(qx - wx, qz - wz) < (FOOT[q.kind] || 40) + 45; })) return;
      if (rnd() >= (r === 'nosh' ? 0.6 : 0.88)) return;
      const P = PAL.roofs[r] || PAL.roofs.start, hx = wx + (rnd() - 0.5) * 3, hz = wz + (rnd() - 0.5) * 3, ry = Math.atan2(fx, fz);
      for (const t of [pickB(r, depth), 'huis']) { const [w, d, h] = size(t, depth); if (onRoad(hx, hz, Math.hypot(w, d) / 2 + 3)) continue; // (the whole footprint clear of the tarmac, not just the tile's middle)
        const wall = t === 'huis' ? P[Math.floor(rnd() * P.length)] : WALLS[t][Math.floor(rnd() * WALLS[t].length)], roof = t === 'huis' ? [0x4a3a34, 0x3a3c40, 0x7a3a2a, 0x5a4a44][Math.floor(rnd() * 4)] : 0x5a5e64;
        const sign = (t === 'hal' && rnd() < 0.65) || (t === 'kantoor' && rnd() < 0.6) ? Math.floor(rnd() * ADS.length) : null;
        houses.push({ x: hx, z: hz, ry, type: t, w, d, h, wall, roof, sign }); break; } };
    for (let s = 0; s < C.L; s += 28) for (const side of [1, -1]) for (let l = HW + 20; l < 230; l += 28) { const [x, z] = cPos(s, side * l), a = cAt(s); put(x, z, l - HW, -side * a.rx, -side * a.rz); }
    // (the city further off is the backdrop's: js/wegzicht.js makeBackdrop, just past the fog, so nothing out there to build)
    for (const X of EXITS) { const r = X.K; for (let s = 0; s < r.L; s += 26) for (const side of [1, -1]) for (let d = 26; d < 160; d += 26) { const [x, z] = pos(r, s, side * d), a = at(r, s); put(x, z, d + 12, side * a.tz, -side * a.tx); } }
    for (let s = 6; s < C.L; s += 17) for (const side of [1, -1]) { if (rnd() < 0.3) continue; const [x, z] = cPos(s, side * (HW + 6 + rnd() * 6)), [mx, my] = toMap(x, z); if (G.regionOf(mx, my) === 'water' || onRoad(x, z, 5)) continue; trees.push({ x, z, k: 0.8 + rnd() * 0.5, kind: rnd() < 0.18 ? 2 : rnd() < 0.2 ? 1 : 0, ry: rnd() * 6.28, tint: Math.floor(rnd() * 6) }); }
    for (const X of EXITS) { const r = X.K; for (let s = X === A4X ? r.split : X === A5X ? r.sC - 330 : 30; s < (X.e.road ? r.L - POORT : r.L); s += 19) for (const side of [1, -1]) { const a = at(r, s); if (a.y > 0.3) continue; const [x, z] = pos(r, s, side * (KHW + 3.5)), [mx, my] = toMap(x, z); if (kind(mx, my) === 'water' || onRoad(x, z, 1.5)) continue; trees.push({ x, z, k: 0.75 + rnd() * 0.4, kind: 0, ry: rnd() * 6.28, tint: Math.floor(rnd() * 6) }); } }
    const T = [...tiles.values()], m4 = new THREE.Matrix4(), ti = new THREE.InstancedMesh(new THREE.PlaneGeometry(30.2, 30.2).rotateX(-Math.PI / 2), lam({ color: 0xffffff, polygonOffset: true, polygonOffsetFactor: 4, polygonOffsetUnits: 4 }), T.length); // (behind the grass and the tarmac in depth: no flicker far off)
    T.forEach(([x, z, c], i) => { m4.makeTranslation(x, -0.012, z); ti.setMatrixAt(i, m4); ti.setColorAt(i, c); }); ti.frustumCulled = false; ti.receiveShadow = true; root.add(ti);
    { const I = buildIndustry(THREE, deps.kit, lam, zones, (x, z, m) => { const [qx, qy] = toMap(x, z); return !onRoad(x, z, m) && kind(qx, qy) !== 'water'; }, rnd); houses.push(...I.halls); trees.push(...I.trees); for (const m of I.meshes) { m.frustumCulled = false; root.add(m); } root.userData.zones = zones; }
    for (const m of buildBuildings(THREE, deps.kit, lam, houses.filter((b) => !inTown(b.x, b.z, Math.hypot(b.w, b.d) / 2)))) { m.frustumCulled = false; root.add(m); }
    root.userData.backdrop = makeBackdrop(THREE); root.add(root.userData.backdrop);
    // (2026-12-09) the berm: grass along the whole snelweg, and inside every aansluiting from the carriageway out past each ramp, so the
    // land between an afrit and the A10 is green the Dutch way instead of bare ground with a square notch where the puntstuk ends
    const grass = []; { const A = [], B = []; for (let s = 0; s <= C.L + 0.01; s += STEP * 2) { const a = cAt(s); A.push([a.x - a.rx * (HW + 22), 0.012, a.z - a.rz * (HW + 22)]); B.push([a.x + a.rx * (HW + 22), 0.012, a.z + a.rz * (HW + 22)]); } grass.push(strip(A, B)); }
    for (const r of roads) { if (r.kind !== 'afrit' && r.kind !== 'oprit') continue; const A = [], B = []; // in the ramp's own frame: the snelweg always lies to its left
      for (let k = 0; k < r.n; k++) { const a = at(r, r.cum[k]), w = r.LW[k], dl = -(w / 2 + Math.max(0.5, r.LI[k] - HW + 0.5)), dr = w / 2 + SHO + 14; A.push([a.x - a.tz * dl, 0.012, a.z + a.tx * dl]); B.push([a.x - a.tz * dr, 0.012, a.z + a.tx * dr]); }
      if (A.length > 1) grass.push(strip(A, B)); } // (double-sided: a ramp's samples run either way along the ring)
    const verge = new THREE.Mesh(merge(grass), lam({ color: 0x6f8f52, side: THREE.DoubleSide })); verge.receiveShadow = true; root.add(verge);
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const r of roads) for (let i = 0; i < r.n; i++) { x0 = Math.min(x0, r.P[i * 2]); x1 = Math.max(x1, r.P[i * 2]); z0 = Math.min(z0, r.P[i * 2 + 1]); z1 = Math.max(z1, r.P[i * 2 + 1]); }
    // the ground under it all, open over the home canal: its water lies 1.1 m down, and the plane lay over it like a lid as soon as
    // the network was stitched onto the kade (x > 40, once a drive had built it)
    const W2 = (x1 - x0) / 2 + 800, H2 = (z1 - z0) / 2 + 800, land = new THREE.Shape([[-W2, -H2], [W2, -H2], [W2, H2], [-W2, H2]].map(([x, y]) => new THREE.Vector2(x, y)));
    for (const g of GATES) if (g.canal) { const [a0, a1, l0, l1] = g.canal; land.holes.push(new THREE.Path([[a0, l0], [a1, l0], [a1, l1], [a0, l1]].map(([a, l]) => new THREE.Vector2(g.x + g.tx * a - g.tz * l - (x0 + x1) / 2, (z0 + z1) / 2 - g.z - g.tz * a - g.tx * l)))); }
    const base = new THREE.Mesh(new THREE.ShapeGeometry(land).rotateX(-Math.PI / 2), lam({ color: hex(PAL.ground.start), polygonOffset: true, polygonOffsetFactor: 8, polygonOffsetUnits: 8 })); base.position.set((x0 + x1) / 2, -0.03, (z0 + z1) / 2); root.add(base);
    root.userData.box = { x0: x0 - 500, x1: x1 + 500, z0: z0 - 500, z1: z1 + 500 };
    // rows of populieren on the far side of the berm, the Dutch windbreak, in runs of 12 to 30
    for (let s = 40; s < C.L; s += 230) for (const side of [1, -1]) { if (rnd() > 0.32 || EXITS.some((X) => Math.abs(wrap(s - X.s + C.L / 2) - C.L / 2) < 300)) continue; const n = 12 + Math.floor(rnd() * 18), l0 = HW + 15 + rnd() * 5;
      for (let i = 0; i < n; i++) { const si = s + i * 7.5, [x, z] = cPos(si, side * (Math.max(l0, outer(si, side) + 12))), [mx, my] = toMap(x, z); if (G.regionOf(mx, my) === 'water' || onRoad(x, z, 4)) continue; trees.push({ x, z, k: 0.9 + rnd() * 0.25, kind: 1, ry: rnd() * 6.28, tint: Math.floor(rnd() * 6) }); } }
    for (const m of buildTrees(THREE, deps.kit, trees.filter((t) => !inTown(t.x, t.z, 4)))) root.add(m);
    // (2026-12-09) geluidsschermen: along the rail wherever homes are near (not past the bedrijventerreinen), in stretches of
    // 150-450 m, each of one real A10 kind; open at every aansluiting (the rail's own gaps, 25 m back)
    const walls = [], WL = HW + 2.6, KINDS = { lampas: ['beton', 'beton', 'glas', 'wal'], pijp: ['beton', 'glas', 'cassette'], start: ['beton', 'cassette', 'glas', 'wal'], para: ['cassette', 'wal', 'beton'], nosh: ['wal', 'beton', 'cassette'], abd: ['wal', 'wal', 'beton'] };
    for (const side of [1, -1]) for (const [a0, b0] of RAILS[side]) { let s = a0 + 25; while (s < b0 - 60) { const len = Math.min(b0 - 25 - s, 150 + rnd() * 300), mid = s + len / 2, [mx, my] = toMap(...cPos(mid, side * (WL + 60))), r = kind(mx, my);
        const homes = r !== 'water' && !inZone(...cPos(mid, side * (WL + 40)), 10) && (r !== 'abd' || rnd() < 0.6), crossing = (() => { const [qx, qy] = toMap(...cPos(mid, side * (WL + 8))); return kind(qx, qy) === 'water'; })();
        if (homes && len > 60 && rnd() < 0.92) { const L = KINDS[r] || KINDS.start, t = crossing ? 'glas' : L[Math.floor(rnd() * L.length)], pts = []; for (let q = s; q <= s + len + 0.01; q += 4) { const a = cAt(q), [x, z] = cPos(q, side * WL); pts.push([x, z, -side * a.rx, -side * a.rz]); }
          walls.push({ side, s0: s, len, pts, type: t, h: t === 'wal' ? 4 + rnd() * 1.5 : t === 'glas' ? 4 + rnd() * 2 : 5 + rnd() * 2, col: t === 'beton' ? [0xe8e0d4, 0xd8d4cc, 0xe4d8c4][Math.floor(rnd() * 3)] : t === 'cassette' ? [0xd8dce0, 0xc8d0c8, 0xb8c4cc][Math.floor(rnd() * 3)] : 0x6f8f52, post: [0x3a7a5a, 0x2a5a8a, 0x8a4a3a][Math.floor(rnd() * 3)], ivy: t === 'beton' && rnd() < 0.6, top: t === 'wal' && rnd() < 0.4 }); }
        s += len + 12 + rnd() * 40; } }
    for (const m of buildSoundWalls(THREE, deps.kit, lam, walls)) { m.frustumCulled = false; root.add(m); } root.userData.walls = walls.map((w) => [w.side, Math.round(w.s0), Math.round(w.len), w.type]);
    // reclamemasten: a two-sided screen on a mast every ~700 m, on alternate sides, clear of the aansluitingen
    const masts = []; let ai = 0; for (let s = 300, side = 1; s < C.L; s += 380 + rnd() * 140, side = -side) { if (EXITS.some((X) => Math.abs(wrap(s - X.s + C.L / 2) - C.L / 2) < 190)) continue;
      const a = cAt(s), [x, z] = cPos(s, side * (outer(s, side) + 10)), [mx, my] = toMap(x, z); if (G.regionOf(mx, my) === 'water' || onRoad(x, z, 8) || houses.some((b) => Math.hypot(b.x - x, b.z - z) < Math.hypot(b.w, b.d) / 2 + 3)) continue;
      const tx = a.tx * side, tz = a.tz * side, ux = -tx * 0.8 - side * a.rx * 0.6, uz = -tz * 0.8 - side * a.rz * 0.6; masts.push({ x, z, ry: Math.atan2(ux, uz), a: ai++ % ADS.length, b: (ai * 7 + 3) % ADS.length }); } // the front faces the traffic coming on this side, the back the other carriageway
    masts.splice(0, masts.length, ...masts.filter((q) => !inTown(q.x, q.z, 10))); root.userData.masts = masts; for (const m of buildBillboards(THREE, deps.kit, lam, masts)) { m.frustumCulled = false; root.add(m); } }
  // ---- signs
  // (2026-12-27) the round and the three-cornered signs are cut to their shape (speed limits, no entry, this way, give way: they were
  // white squares). One mesh a kind for the whole ring, built with the markings' plates below
  const RONDS = new Map(), RTEX = (key) => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'), num = /^\d+$/.test(key);
    g.fillStyle = num ? '#d8202a' : key === 'c2' ? '#d8202a' : key === 'd4' ? '#1f4fa0' : '#d8202a'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (num) { g.beginPath(); g.arc(64, 64, 50, 0, 7); g.fill(); g.fillStyle = '#141414'; g.font = `900 ${key.length > 2 ? 46 : 62}px Arial Black, Impact, sans-serif`; g.fillText(key, 64, 69); }
    else if (key === 'c2') g.fillRect(22, 52, 84, 24); else if (key === 'd4') { g.fillRect(57, 50, 14, 52); g.beginPath(); g.moveTo(64, 20); g.lineTo(90, 56); g.lineTo(38, 56); g.fill(); }
    else { g.beginPath(); g.moveTo(64, 98); g.lineTo(98, 39); g.lineTo(30, 39); g.fill(); } // b6: give way, point down
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  function rond(key, x, y, z, fx, fz, rad = key === 'b6' ? 0.66 : 0.75) { let L = RONDS.get(key); if (!L) RONDS.set(key, (L = { f: [], b: [] })); const ry = Math.atan2(fx, fz), mk = (off, turn) => { const g = key === 'b6' ? new THREE.CircleGeometry(rad, 3, -Math.PI / 2) : new THREE.CircleGeometry(rad, 24); if (turn) g.rotateY(Math.PI); g.rotateY(ry); g.translate(x + fx * off, y, z + fz * off); return g; }; L.f.push(mk(0.13)); L.b.push(mk(0.12, true)); }
  const exLabel = (e) => (e.kind === 'K' ? e.hw : e.id), exName = (e) => (e.lead ? e.lead : e.kind === 'K' ? e.name.replace('Knooppunt ', 'Kp. ') : e.to || e.name);
  const nextOn = (dir, s, n = 2) => EXITS.map((X) => ({ X, d: dir > 0 ? wrap(X.s - s) : wrap(s - X.s) })).filter((q) => q.d > 40).sort((a, b) => a.d - b.d).slice(0, n);
  { const K = deps.kit();
    const board = (lines, w, h, x, y, z, fx, fz, bg = '#14499a', fg = '#ffffff') => { const t = deps.signTex(lines.map(([tx, size, color]) => ({ t: tx, size, color: color || '#ffffff' })), bg, fg, 384, Math.round(384 * h / w)), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), lam({ map: t, emissive: bg === '#14499a' ? 0x0a2040 : 0x101010 })); m.position.set(x + fx * 0.24, y, z + fz * 0.24); m.rotation.y = Math.atan2(fx, fz); root.add(m); K.box(w, h, 0.05, 0x8a8e94, x + fx * 0.2, y, z + fz * 0.2, Math.atan2(fx, fz)); }; // (the face in front of its post, which ran through the text, on a grey back: playtest 2026-12-27)
    for (const X of EXITS) for (const dir of [1, -1]) {
      // a gantry over the carriageway 500 m before the afrit, and the number on the puntstuk
      // (2026-12-27) never before the exit in front of it: at ten of the 24 afritten the arrow pointed into the previous one. Where two
      // lie close together it stands just past that one's viaduct, with the metres that are left; a second board says where straight on goes
      const Dp = Math.min(...EXITS.filter((Y) => Y !== X).map((Y) => wrap(dir * (X.s - Y.s)))), back = Math.min(RAMP + 300, Dp - 58), left = back - X.ramps['afrit' + dir].Lr, nx1 = nextOn(dir, X.s, 1)[0];
      const sg = X.s - dir * back, a = cAt(sg), fx = -a.tx * dir, fz = -a.tz * dir;
      const go = Math.max(HW, ...EXITS.flatMap((Y) => ['afrit', 'oprit'].map((kind) => { const r = Y.ramps[kind + dir], ds = wrap(dir * (kind === 'afrit' ? Y.s - sg : sg - Y.s)); if (ds < 1.5 || ds > r.Lr) return 0; const q = rampProf(ds - 1.5, r.Lb, r.weave, kind === 'afrit'); return q.li > HW + 4 ? 0 : q.li + q.w + SHO; }))) + 0.8; // (a ramp that has bent away already lies outside its leg) for (const l of [dir * (MED + 0.4), dir * go]) { const [x, z] = cPos(sg, l); K.box(0.4, 7.4, 0.4, 0x9a9ea6, x, 3.7, z); } // (the outer leg beyond any weefvak that runs alongside)
      { const [x, z] = cPos(sg, dir * (MED + 0.4 + go) / 2); K.box(0.3, 0.3, go - MED - 0.4, 0x9a9ea6, x, 7.2, z, Math.atan2(a.rx, a.rz)); }
      { const [x, z] = cPos(sg, dir * (HW - 5)); board([[`${X.e.kind === 'K' ? '' : 'afrit '}${exLabel(X.e)}`, 40, X.e.kind === 'K' ? '#ff6a7a' : '#ffe14a'], [exName(X.e), 34], [`${left < 40 ? '' : `${Math.round(left / 50) * 50 || 50} m `}↗`, 28]], 6, 3, x, 6.2, z, fx, fz); }
      { const [x, z] = cPos(sg, dir * (MED + 0.6 + LANE)); board([['A10 ↑', 40, '#ff6a7a'], [nx1.X.e.kind === 'K' ? exLabel(nx1.X.e) : `${exLabel(nx1.X.e)}`, 30, '#ffe14a'], [exName(nx1.X.e), 30]], 5, 3, x, 6.2, z, fx, fz); }
      { let b = DIV; while (b > 12 && rampProf(b, 999, true).li - EL < 11) b -= 1; const sp = X.s - dir * (b + 1.5), ap = cAt(sp), [x, z] = cPos(sp, dir * (HW + rampProf(b, 999, true).li - 2.3) / 2); board([[exLabel(X.e), 70]], 1.8, 1.2, x, 1.6, z, -ap.tx * dir, -ap.tz * dir, X.e.kind === 'K' ? '#c8102e' : '#14499a'); K.box(0.12, 1.1, 0.12, 0x8a8e94, x, 0.55, z); }
      // on the crossing road before each junction: which way round the ring each oprit goes
      const J = at(X.K, X.sJ[dir]), nx = nextOn(dir, X.s + dir * RAMP, 2).map((q) => `${exLabel(q.X.e)} ${exName(q.X.e)}`);
      for (const from of [1, -1]) { // from 1: coming from the outer side (s rising), -1: from the gate
        const sb = X.sJ[dir] - from * 38; if (sb < 6 || sb > X.K.L - 6) continue; const b = at(X.K, sb), hx = b.tx * from, hz = b.tz * from, c = cAt(X.s), right = (c.tx * dir) * (-hz) + (c.tz * dir) * hx > 0;
        const x = b.x - hz * (KHW + 1.6), z = b.z + hx * (KHW + 1.6); board([['A10', 40, '#ff6a7a'], [nx[0] || '', 26], [nx[1] || '', 26], [right ? 'rechts ↱' : '↰ links', 30, '#ffe14a']], 4.2, 3.2, x - hz * 1.0, b.y + 3.6, z + hx * 1.0, -hx, -hz); for (const e of [-1.4, 1.4]) K.box(0.14, 5.4, 0.14, 0x8a8e94, x - hz * (1.0 + e), b.y + 0.9, z + hx * (1.0 + e)); }
      void J;
    }
    // the stadsroutes: 80 signs, and the quarter's name at its gate
    // (2026-12-27) a crossing road that goes nowhere ends at a red and white hek, at a knooppunt too: it just stopped in the air
    const hek = (r, s) => { const h = at(r, s), ry = Math.atan2(-h.tz, h.tx); for (let i = -4; i <= 3; i++) K.box(0.1, 0.5, 2 * KHW / 8, i % 2 ? 0xd8202a : 0xf4f2ec, h.x - h.tz * (i + 0.5) * KHW / 4, h.y + 0.95, h.z + h.tx * (i + 0.5) * KHW / 4, ry); for (const sd of [-1, 1]) K.box(0.12, 1.3, 0.12, 0x8a8e94, h.x - h.tz * sd * KHW, h.y + 0.55, h.z + h.tx * sd * KHW); };
    for (const X of EXITS) if (X.e.kind === 'K') hek(X.K, X.K.L - 0.8);
    for (const X of EXITS) { const r = X.K; if (!X.e.road) continue;
      for (let s = r.sC + FLAT + FALL + 20; s < r.L - 280; s += 260) for (const from of [1, -1]) { const b = at(r, s), hx = b.tx * from, hz = b.tz * from, x = b.x - hz * (KHW + 1.2), z = b.z + hx * (KHW + 1.2); rond('80', x, 2.6, z, -hx, -hz); K.box(0.12, 2.6, 0.12, 0x8a8e94, x, 1.3, z); }
      for (const dir of [1, -1]) { const way = X.sJ[dir] > r.sC ? 1 : -1, s = X.sJ[dir] + way * 26; if (s < 8 || s > r.L - 280) continue; const b = at(r, s), hx = b.tx * way, hz = b.tz * way, x = b.x - hz * (KHW + 1.2), z = b.z + hx * (KHW + 1.2); rond('80', x, b.y + 2.6, z, -hx, -hz); K.box(0.12, 3.2, 0.12, 0x8a8e94, x, b.y + 1.0, z); } // past the junction: the afrit's 50 is over
      { const s0 = r.L - 262, b = at(r, s0), x = b.x - b.tz * (KHW + 1.4), z = b.z + b.tx * (KHW + 1.4); board([[X.e.to || X.e.name, 44], ['Kaasland', 24]], 3.4, 1.5, x, 2.6, z, -b.tx, -b.tz); K.box(0.12, 2.0, 0.12, 0x8a8e94, x - b.tx * 0.05, 1.0, z - b.tz * 0.05); // the bebouwde kom begins: the blue plaatsnaambord
        const c = at(r, s0 + 12), x2 = c.x - c.tz * (KHW + 1.2), z2 = c.z + c.tx * (KHW + 1.2); rond('50', x2, 2.6, z2, -c.tx, -c.tz); K.box(0.12, 2.6, 0.12, 0x8a8e94, x2, 1.3, z2);
        const o = at(r, s0 - 4), x3 = o.x + o.tz * (KHW + 1.4), z3 = o.z - o.tx * (KHW + 1.4); board([['A10', 40, '#ff6a7a'], ['80', 40]], 2.2, 1.5, x3, 2.6, z3, o.tx, o.tz); K.box(0.12, 2.0, 0.12, 0x8a8e94, x3, 1.0, z3); } // and leaving it: the snelweg ahead
      // at the gate itself, beside the road: the quarter's name and the 50 above it (2027-01-01, Tristan: it was a board over the whole road that took the top of the view)
      { const g = at(r, r.L - 14), x = g.x - g.tz * (KHW + 2), z = g.z + g.tx * (KHW + 2), fx = -g.tx * 0.985 + g.tz * 0.17, fz = -g.tz * 0.985 - g.tx * 0.17; /* turned a little to the road */ board([[X.e.to || X.e.name, 50]], 2.8, 0.8, x, 2.1, z, fx, fz); rond('50', x, 3.2, z, fx, fz, 0.6); K.box(0.12, 3.6, 0.12, 0x8a8e94, x, 1.8, z); }
      if (!r.X.e.buiten) { const h = at(r, 1.2), ry = Math.atan2(-h.tz, h.tx); for (let i = -4; i <= 3; i++) K.box(0.08, 0.32, 2 * KHW / 8, i % 2 ? 0xd8202a : 0xf4f2ec, h.x - h.tz * (i + 0.5) * KHW / 4, h.y + 0.95, h.z + h.tx * (i + 0.5) * KHW / 4, ry); for (const sd of [-1, 1]) K.box(0.1, 1.1, 0.1, 0x8a8e94, h.x - h.tz * sd * KHW, h.y + 0.55, h.z + h.tx * sd * KHW); } // the hek where the outer side stops
      else { const h = at(r, 34), x = h.x + h.tz * (KHW + 1.5), z = h.z - h.tx * (KHW + 1.5); board([[X.e.id, 34, '#ffe14a'], [X.e.buiten, 40], ['A9 · winkelcentrum KAASHART', 24]], 4.4, 2.2, x, h.y + 3, z, h.tx, h.tz); K.box(0.14, 3 + h.y, 0.14, 0x8a8e94, x, (3 + h.y) / 2 - 0.6, z); } // (2026-12-25) or on to Badkaasdorp
    }
    { const on = (x, z, m) => { for (const [ri, i0] of around(x, z)) { const q = near(roads[ri], x, z, i0, 40); if (q.q < q.hw + m + q.y * 1.6) return true; } return false; }, trees = [];
      A4X.spins = dressA4({ THREE, kit: deps.kit, lam, K, board, rond, r: A4X.K, at, pos, strip, merge, root, KHW, KLANE, onRoad: on, toW, toMap, low: IS_PHONE, trees }).spins; dressA5({ THREE, kit: deps.kit, lam, K, board, rond, r: A5X.K, at, pos, strip, merge, root, KHW, KLANE, onRoad: on, toW, toMap, low: IS_PHONE, trees }); for (const m of buildTrees(THREE, deps.kit, trees)) root.add(m); }
    const m = K.build(); if (m) { m.castShadow = true; root.add(m); } }

  // ---- markings and signs, the Rijkswaterstaat way (2026-12-07, Tristan: "a full refinement of all lines on the road, yielding
  // signs etc"): blokmarkering along every uitvoeg- and invoegstrook, a striped puntstuk where an afrit leaves and where an
  // oprit joins, afritbakens at 300/200/100 m, lane arrows and a solid lane line before every stop line, B6 under the afrit's
  // lights, no-entry on the afrit's mouth, 50 on the afrit, 100 after the oprit. Paint is one merged mesh; plates share textures.
  { const paint = [], K = deps.kit(), WHT = 0xf2f0e8, plates = new Map(), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    const plate = (key, lines, bg, fg, w, h, x, y, z, fx, fz) => { let P = plates.get(key); if (!P) plates.set(key, (P = { tex: deps.signTex(lines, bg, fg, 256, Math.round(256 * h / w)), geos: [] })); const g = new THREE.PlaneGeometry(w, h); q4.setFromAxisAngle(up, Math.atan2(fx, fz)); g.applyMatrix4(m4.compose(new THREE.Vector3(x, y, z), q4, new THREE.Vector3(1, 1, 1))); P.geos.push(g); g.translate(fx * 0.1, 0, fz * 0.1); K.box(w, h, 0.04, 0x8a8e94, x + fx * 0.07, y, z + fz * 0.07, Math.atan2(fx, fz)); };
    const post = (x, y, z, h) => K.box(0.1, h, 0.1, 0x8a8e94, x, y + h / 2, z);
    for (const X of EXITS) for (const side of [1, -1]) for (const sg of [-1, 1]) { // side: carriageway; sg: before (-1) or after (+1) the exit along s. An afrit lies before its exit in its own direction of travel
      const isAfrit = sg === -side, rp = X.ramps[(isAfrit ? 'afrit' : 'oprit') + side], far = X.s + sg * rp.Lr; // (the blokmarkering, the puntstuk and the edge lines are the ramp's own paint: rampPaint)
      const c0 = cAt(far), fx = -c0.tx * side, fz = -c0.tz * side; // boards face the traffic of this carriageway
      if (isAfrit) { // afritbakens 300, 200 and 100 m before the uitvoegstrook (not on a weefvak: that lane was there all along), and 50 where the ramp bends away
        if (!rp.weave) [[300, '╱ ╱ ╱'], [200, '╱ ╱'], [100, '╱']].forEach(([m, t]) => { const sb = far - side * m, o = outer(sb, side); if (o > HW + 9) return; const [x, z] = cPos(sb, side * (o + 1.5)); plate('bk' + m, [{ t, size: 120, color: '#ffffff', weight: 900 }], '#1f4fa0', '#ffffff', 0.75, 1.5, x, 1.55, z, fx, fz); post(x, 0, z, 0.8); });
        const q = rampProf(68.5, rp.Lb, rp.weave, true), [x, z] = cPos(X.s + sg * 70, side * (q.li + q.w + SHO + 1.0)); rond('50', x, 2.5, z, fx, fz); post(x, 0, z, 2.5); }
      else if (!rp.weave) { const sb = far + side * 60, [x, z] = cPos(sb, side * (outer(sb, side) + 1.5)); rond(String(A10_MAX), x, 2.6, z, fx, fz); post(x, 0, z, 2.6); } // back up to speed after the oprit
    }
    // on the crossing roads: arrows in each lane and a solid lane line on the way to every stop line; on the afrit: arrows, B6, and no-entry on its mouth
    // (2026-12-25, Tristan with a phone screenshot of the S110 Eddylaan: "fix these intersections") the arrows are flat paint drawn over
    // the tarmac (arrowPaint, below), not thin boxes: on the afrit's raised end the ramp's tarmac drew over the boxes and ate their heads.
    // only: a turn arrow with no straight on (the afrit's opstelvak: left lane left, right lane right)
    const AP = [], AG = { x: 0, z: 0, y: 0, hx: 0, hz: 1, gr: 0 }; // gr: the road's grade along the arrow, so a flat arrow on a climbing ramp does not sink into it
    const flat = (w, d, x, y, z, ry) => { const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); g.rotateY(ry); g.translate(x, y, z); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, AG.y + AG.gr * ((p.getX(i) - AG.x) * AG.hx + (p.getZ(i) - AG.z) * AG.hz)); AP.push(g); };
    const grade = (r, s, way = 1) => (at(r, s + way).y - at(r, s - way).y) / 2;
    const arrow = (x, y, z, hx, hz, turn0, only = false, gr = 0) => { Object.assign(AG, { x, y, z, hx, hz, gr }); const ry = Math.atan2(hx, hz), rx = -hz, rz = hx, tipX = x + hx * 1.9, tipZ = z + hz * 1.9;
      if (only) flat(0.2, 2.4, x - hx * 0.4, y, z - hz * 0.4, ry); // the shaft up to the bend
      else { flat(0.2, 3.2, x + hx * 0.2, y, z + hz * 0.2, ry); for (const sd of [-1, 1]) flat(0.2, 1.1, tipX - hx * 0.45 + rx * sd * 0.3, y, tipZ - hz * 0.45 + rz * sd * 0.3, ry + sd * 0.62); }
      for (const turn of (turn0 === 2 ? [-1, 1] : turn0 ? [turn0] : [])) { const at0 = only ? 0.7 : -0.4, bx = x + hx * at0 + rx * turn * 0.7, bz = z + hz * at0 + rz * turn * 0.7; flat(1.6, 0.2, bx + rx * turn * 0.1, y, bz + rz * turn * 0.1, ry); for (const sd of [-1, 1]) flat(0.18, 0.8, bx + rx * turn * 0.55 - hx * sd * 0.22, y, bz + rz * turn * 0.55 - hz * sd * 0.22, ry + Math.PI / 2 * turn + sd * 0.62 * turn); } };
    for (const X of EXITS) for (const dir of [1, -1]) { const r = X.K, sj = X.sJ[dir];
      for (const way of [1, -1]) { const stop = sj - way * 11.5; if (stop < 6 || stop > r.L - 6) continue;
        // the oprit leaves on one side of this junction and the afrit comes in on the other, so a lane may only turn toward the oprit: the
        // right-hand lane right when it lies to the right, else the left-hand lane left (the lanes the route guide picks, guide0 to())
        const oq = at(X.ramps['oprit' + dir], KHW + 3), opR = near(r, oq.x, oq.z, null).d * way > 0;
        const a = Math.min(stop, stop - way * 34), b = Math.max(stop, stop - way * 34); if (a > 2 && b < r.L - 2) { const d = way * (KLANE + 0.1), [A, B] = rows(r, Math.min(d - 0.08, d + 0.08), Math.max(d - 0.08, d + 0.08), 0.062, a, b); paint.push(strip(A, B)); }
        for (const back of [9, 26]) { const sA = stop - way * back; if (sA < 4 || sA > r.L - 4) continue; const q = at(r, sA), hx = q.tx * way, hz = q.tz * way; for (const lane of [0, 1]) { const d = way * (KLANE / 2 + 0.25 + lane * KLANE); arrow(q.x - q.tz * d, q.y + 0.065, q.z + q.tx * d, hx, hz, lane ? (opR ? 1 : 0) : (opR ? 0 : -1), false, grade(r, sA, way)); } } }
      const rp = X.ramps['afrit' + dir], e = at(rp, rp.L - KHW - 4.5), hx = e.tx, hz = e.tz, rx = -hz, rz = hx;
      { const sL = rp.L - KHW - 4.5; // the opstelvak: two lanes, the left one turns left, the right one right or straight on (back onto the A10); solid between them for the last 20 m, dashed before
        for (const back of [9, 27]) { const q = at(rp, sL - back), qx = q.tx, qz = q.tz; for (const sd of [-1, 1]) arrow(q.x - qz * sd * LANE / 2, q.y + 0.065, q.z + qx * sd * LANE / 2, qx, qz, sd, sd < 0, grade(rp, sL - back)); }
        { const [A, B] = rows(rp, -0.08, 0.08, 0.064, sL - 20, sL - 0.4); paint.push(strip(A, B)); }
        for (let s0 = sL - 23; s0 > sL - 48; s0 -= 6) { if (profAt(rp, s0).w < LANE * 1.7) break; const [A, B] = rows(rp, -0.07, 0.07, 0.064, s0 - 3, s0); paint.push(strip(A, B)); } }
      for (const sd of [-1, 1]) { rond('b6', e.x + rx * sd * 4.6, e.y + 1.75, e.z + rz * sd * 4.6, -hx, -hz); }
      for (let i = -3; i <= 3; i++) { const cx = e.x + hx * 2.6 + rx * i * 1.0, cz = e.z + hz * 2.6 + rz * i * 1.0, y = e.y + 0.064, ap = [cx - hx * 1.55, y, cz - hz * 1.55]; paint.push(strip([ap, [cx - hx * 0.8 - rx * 0.28, y, cz - hz * 0.8 - rz * 0.28]], [ap, [cx - hx * 0.8 + rx * 0.28, y, cz - hz * 0.8 + rz * 0.28]])); } // haaientanden, points toward whoever comes down the afrit
      for (const sd of [-1, 1]) rond('c2', e.x + rx * sd * 4.6, e.y + 1.8, e.z + rz * sd * 4.6, hx, hz, 0.6); // no entry, on the back of the afrit's lights (their own posts stood in the middle of the kruispunt: the ramp's line runs on to the crossing road's centre)
      // the oprit: a blue "this way" arrow where it leaves the junction, an edge-to-edge dashed line across its mouth
      { const op = X.ramps['oprit' + dir], o = at(op, KHW + 3), ox = o.tx, oz = o.tz; const od = op.Wd[Math.round((KHW + 3) / STEP)] + 0.5; rond('d4', o.x - oz * od, o.y + 2.2, o.z + ox * od, -ox, -oz, 0.6); post(o.x - oz * od, o.y, o.z + ox * od, 2.2); /* (beside the mouth, not on it) */ arrow(o.x, o.y + 0.065, o.z, ox, oz, 0, false, grade(op, KHW + 3)); }
    }
    if (paint.length) root.add(new THREE.Mesh(merge(paint), lam({ color: WHT })));
    { const backs = []; for (const [key, L] of RONDS) { root.add(new THREE.Mesh(merge(L.f), lam({ map: RTEX(key), emissive: 0x141414 }))); backs.push(...L.b); } if (backs.length) root.add(new THREE.Mesh(merge(backs), lam({ color: 0x8a8e94 }))); }
    for (const P of plates.values()) root.add(new THREE.Mesh(merge(P.geos), lam({ map: P.tex, emissive: 0x141414 })));
    if (AP.length) root.add(new THREE.Mesh(merge(AP), lam({ color: WHT, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })));
    const km = K.build(); if (km) root.add(km); }

  // ---- (2026-12-09) bermpaaltjes along every ramp (white, a black band with its reflector) and a green hectometer bordje every 100 m on
  // the snelweg's verge: two instanced meshes for the whole ring
  { const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
    const inst = (proto, pts) => { const im = new THREE.InstancedMesh(proto.geometry, proto.material, pts.length); pts.forEach(([x, y, z, ry], i) => { q4.setFromAxisAngle(up, ry); m4.compose(new THREE.Vector3(x, y, z), q4, one); im.setMatrixAt(i, m4); }); im.frustumCulled = false; root.add(im); };
    const K1 = deps.kit(); K1.box(0.12, 1.0, 0.12, 0xf4f2ec, 0, 0.5, 0); K1.box(0.13, 0.2, 0.13, 0x1a1a1a, 0, 0.78, 0); K1.box(0.02, 0.07, 0.05, 0xffb020, 0.07, 0.8, 0);
    const K2 = deps.kit(); K2.box(0.06, 1.2, 0.06, 0x8a8e94, 0, 0.6, 0); K2.box(0.04, 0.3, 0.42, 0x1f7a3a, 0, 1.25, 0); K2.box(0.045, 0.06, 0.2, 0xf4f2ec, 0, 1.28, 0);
    const paal = [], hm = [];
    for (const r of roads) { if (r.kind !== 'afrit' && r.kind !== 'oprit') continue;
      for (let s0 = 6; s0 < r.L - 14; s0 += 25) { const q = profAt(r, s0), a = at(r, s0), gap = q.li - EL, ry = Math.atan2(a.tx, a.tz); if (gap < 3) continue; // (not while the lane still runs beside the snelweg)
        if (backAt(r, s0) < 24) continue; // (2026-12-25) nor in the ramp's flared mouth at the junction, where they stood on the tarmac
        const wd = r.Wd[Math.min(r.n - 1, Math.round(s0 / STEP))]; for (const sd of [1, -1]) { if (sd < 0 && gap < GORE + 6) continue; /* (tarmac and stripes there still) */ const d = sd * ((sd > 0 ? Math.max(q.w / 2 + SHO, wd) : wd) + 0.6); paal.push([a.x - a.tz * d, a.y - (a.y > 0.1 ? 0.35 : 0), a.z + a.tx * d, ry]); } } } // outside the rail, on the grass: they stood on the tarmac inside it (playtest 2026-12-27)
    for (let s0 = 0; s0 < C.L; s0 += 100) for (const side of [1, -1]) { if (EXITS.some((X) => Math.abs(wrap(s0 - X.s + C.L / 2) - C.L / 2) < KHW + 6)) continue; const a = cAt(s0), [x, z] = cPos(s0, side * (outer(s0, side) + 1.2)); hm.push([x, 0, z, Math.atan2(a.rx, a.rz)]); }
    inst(K1.build(), paal); inst(K2.build(), hm); }
  // ---- verkeerslichten at the two junctions of every aansluiting (2026-12-07): the crossing road and the afrit take turns.
  // One clock for the whole city; six lamp materials (crossing road / afrit x red, amber, green) lit and dimmed by it.
  const CYCLE = 26, lightOf = (t) => { const u = ((t % CYCLE) + CYCLE) % CYCLE; return { k: u < 13 ? 'g' : u < 15 ? 'a' : 'r', r: u >= 16.5 && u < 23 ? 'g' : u >= 23 && u < 24.5 ? 'a' : 'r' }; };
  const LAMP = {}; let lampKey = '';
  { const K = deps.kit(), spots = { k: { r: [], a: [], g: [] }, r: { r: [], a: [], g: [] } }, WHT = 0xf2f0e8, KIN0 = KLANE / 2 + 0.25;
    const head = (grp, x, y, z, fx, fz, base = null) => { if (base != null) K.box(0.16, y + 0.2 - base, 0.16, 0x3a3e44, x, (y + 0.2 + base) / 2, z); // base: the ground under its own pole (none: it hangs from a mast's arm)
      K.box(0.42, 1.25, 0.36, 0x1a1c20, x, y + 0.75, z, Math.atan2(fx, fz)); ['r', 'a', 'g'].forEach((c, i) => spots[grp][c].push([x + fx * 0.2, y + 1.14 - i * 0.39, z + fz * 0.2])); };
    for (const X of EXITS) for (const dir of [1, -1]) { const r = X.K, sj = X.sJ[dir];
      for (const way of [1, -1]) { // the crossing road, coming from either side: a stop line across its own two lanes, a light on the right and one over the road
        const ss0 = sj - way * 11.5; if (ss0 < 4 || ss0 > r.L - 4) continue; const b = at(r, ss0), hx = b.tx * way, hz = b.tz * way, rx = -hz, rz = hx;
        // (2026-12-25) the head over the road hangs from the mast's arm above the left-hand lane: it used to stand on its own pole on the centre line
        head('k', b.x + rx * (KHW + 0.9), b.y + 2.3, b.z + rz * (KHW + 0.9), -hx, -hz, b.y); head('k', b.x + rx * KIN0, b.y + 6.8, b.z + rz * KIN0, -hx, -hz);
        K.box(0.14, 0.14, KHW + 1.1 - KIN0 + 0.2, 0x3a3e44, b.x + rx * (KHW + 1.1 + KIN0 - 0.2) / 2, b.y + 8.2, b.z + rz * (KHW + 1.1 + KIN0 - 0.2) / 2, Math.atan2(rx, rz)); /* (over the chase camera: at 5.9 m it swept past in front of it like a barrier) */ K.box(0.16, 8.3, 0.16, 0x3a3e44, b.x + rx * (KHW + 1.1), b.y + 4.15, b.z + rz * (KHW + 1.1));
        K.box(0.45, 0.02, 2 * KLANE + 0.2, WHT, b.x + rx * (KLANE + 0.3), b.y + 0.06, b.z + rz * (KLANE + 0.3), Math.atan2(rx, rz));
        // the priority road: a yellow diamond on the light's own post (it stood 8 m in front of the A10 board and covered its last line)
        { const px = b.x + rx * (KHW + 0.9) - hx * 0.13, pz = b.z + rz * (KHW + 0.9) - hz * 0.13, ry = Math.atan2(-hx, -hz); K.box(0.86, 0.86, 0.05, 0xf4f2ec, px, b.y + 1.6, pz, ry, 0, Math.PI / 4); K.box(0.62, 0.62, 0.07, 0xf2c31a, px, b.y + 1.6, pz, ry, 0, Math.PI / 4); } }
      // the afrit: a light at its end, a stop line and haaientanden
      const rp = X.ramps['afrit' + dir], e = at(rp, rp.L - KHW - 4.5), hx = e.tx, hz = e.tz, rx = -hz, rz = hx;
      head('r', e.x + rx * 4.6, e.y + 2.3, e.z + rz * 4.6, -hx, -hz, e.y); head('r', e.x - rx * 4.6, e.y + 2.3, e.z - rz * 4.6, -hx, -hz, e.y);
      K.box(0.45, 0.02, 2 * LANE + 0.2, WHT, e.x, e.y + 0.06, e.z, Math.atan2(rx, rz)); // across both lanes of the opstelvak
    }
    const m = K.build(); if (m) root.add(m);
    const geo = new THREE.SphereGeometry(0.15, 8, 6), COL = { r: 0xff2a1a, a: 0xffb020, g: 0x30e060 }, m4 = new THREE.Matrix4();
    for (const grp of ['k', 'r']) for (const c of ['r', 'a', 'g']) { const mat = new THREE.MeshBasicMaterial({ color: COL[c] }), P2 = spots[grp][c], im = new THREE.InstancedMesh(geo, mat, P2.length); P2.forEach(([x, y, z], i) => { m4.makeTranslation(x, y, z); im.setMatrixAt(i, m4); }); im.frustumCulled = false; root.add(im); LAMP[grp + c] = { mat, on: new THREE.Color(COL[c]), off: new THREE.Color(COL[c]).multiplyScalar(0.12) }; } }
  function setLamps(L) { const key = L.k + L.r; if (key === lampKey) return; lampKey = key; for (const grp of ['k', 'r']) for (const c of ['r', 'a', 'g']) { const q = LAMP[grp + c]; q.mat.color.copy(L[grp] === c ? q.on : q.off); } }

  // ---- what you see from the road: Kaasland's versions of the buildings along Amsterdam's ring and S-routes (js/kaasgeo.js SIGHTS)
  { const K = deps.kit(), spinner = [];
    const name = (txt, w, x, y, z, ry, bg = '#14499a', fg = '#ffffff') => { for (const a of [0, Math.PI]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.2), lam({ map: deps.signTex([{ t: txt, size: 60, color: fg }], bg, fg, 512, 102), emissive: 0x181818 })); m.position.set(x + Math.sin(ry + a) * 0.3, y, z + Math.cos(ry + a) * 0.3); m.rotation.y = ry + a; root.add(m); } };
    for (const S of G.SIGHTS) { if (SKIP.has(S)) continue; const [x, z] = SIGHT_AT.get(S), s0 = cNear(x, z), c = cAt(s0), ry = 0, B = (w, h, d, col, dx = 0, dy = 0, dz = 0, r = 0) => K.box(w, h, d, col, x + dx, dy + h / 2, z + dz, ry + r);
      if (S.kind === 'stadium') { for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; K.box(15, 30 + (i % 2) * 2, 9, i % 2 ? 0xd8d8d4 : 0xc8ccd0, x + Math.cos(a) * 44, 15, z + Math.sin(a) * 34, -a + Math.PI / 2); } K.cyl(50, 50, 3, 0x9aa0a8, x, 33, z, 24); K.cyl(30, 30, 3.4, 0x6f8f52, x, 31, z, 20); B(26, 6, 3, 0xd8202a, 0, 22, 38); name(S.name, 34, x, 38, z, ry); }
      else if (S.kind === 'dome') { B(58, 26, 58, 0x16181c); for (let i = -3; i <= 3; i++) B(1.2, 22, 0.6, 0x3a6ad8, i * 8, 2, 29.4); name(S.name, 30, x, 30, z, ry, '#16181c', '#6ab0ff'); }
      else if (S.kind === 'hall') { B(110, 16, 46, 0xe8e4da); for (let i = -4; i <= 4; i++) K.cyl(11, 11, 46, 0xb8c4cc, x + Math.sin(ry) * 0 + Math.cos(ry) * i * 12.2, 16, z - Math.sin(ry) * i * 12.2, 12, Math.PI / 2, ry); K.box(4, 46, 4, 0x1f4fa0, x + Math.cos(ry) * 66, 23, z - Math.sin(ry) * 66); K.box(12, 12, 4.4, 0x1f4fa0, x + Math.cos(ry) * 66, 46, z - Math.sin(ry) * 66, ry); name(S.name, 22, x + Math.cos(ry) * 66, 46, z - Math.sin(ry) * 66, ry + Math.PI / 2, '#1f4fa0'); name(S.name, 30, x, 22, z, ry, '#1f4fa0'); }
      else if (S.kind === 'towers') { const T = [[-46, 78, 0x4a6a8a], [-20, 104, 0x2a3a4a], [8, 66, 0x8ab0c8], [34, 92, 0x3a4a5a], [58, 56, 0xb8c8d0]]; for (const [dx, h, col] of T) { B(20, h, 20, col, dx * Math.cos(ry), 0, -dx * Math.sin(ry)); for (let y = 6; y < h - 4; y += 7) B(20.3, 0.5, 20.3, 0xd8e4ec, dx * Math.cos(ry), y, -dx * Math.sin(ry)); } name(S.name, 34, x, 30, z + 0, ry); }
      else if (S.kind === 'shoe') { for (const dx of [-22, 22]) for (const dz of [-8, 8]) K.box(2, 14, 2, 0x8a8e94, x + dx * Math.cos(ry) + dz * Math.sin(ry), 7, z - dx * Math.sin(ry) + dz * Math.cos(ry)); K.box(74, 16, 26, 0xc8d8e0, x, 24, z, ry, 0, 0.1); K.box(40, 9, 24, 0xa8c0d0, x - 14 * Math.cos(ry), 36, z + 14 * Math.sin(ry), ry, 0, 0.16); name(S.name, 30, x, 46, z, ry, '#e86a10'); }
      else if (S.kind === 'tower') { B(26, 118, 26, 0x4a5a6a); for (let y = 8; y < 112; y += 8) B(26.4, 0.6, 26.4, 0xc8d4dc, 0, y); B(20, 8, 20, 0x2a3440, 0, 118); K.cyl(0.4, 0.8, 22, 0xd8d8d8, x, 137, z, 6); name(S.name, 24, x, 60, z, ry, '#2a3440'); }
      else if (S.kind === 'chimneys') { B(70, 34, 40, 0x8a8478); B(40, 52, 30, 0x9a948a, -10, 0, 0); for (const dx of [-34, 30]) { K.cyl(4, 6, 150, 0xd8d4cc, x + dx * Math.cos(ry), 75, z - dx * Math.sin(ry), 12); for (const y of [120, 132, 144]) K.cyl(4.6, 4.8, 5, 0xc8102e, x + dx * Math.cos(ry), y, z - dx * Math.sin(ry), 12); } name(S.name, 34, x, 40, z, ry, '#3a3a36'); }
      else if (S.kind === 'turbines') { for (let i = -2; i <= 2; i++) { const tx = x + i * 70 * c.tx, tz = z + i * 70 * c.tz; K.cyl(1.2, 2.2, 78, 0xf4f4f0, tx, 39, tz, 10); K.box(7, 3, 3, 0xf4f4f0, tx, 79, tz, ry); const hub = new THREE.Group(), kb = deps.kit(); for (let a = 0; a < 3; a++) { const an = a * Math.PI * 2 / 3; kb.box(1.6, 30, 0.5, 0xf4f4f0, 0, Math.cos(an) * 15, Math.sin(an) * 15, 0, an, 0); } hub.add(kb.build()); hub.position.set(tx + c.rx * 3.4, 79, tz + c.rz * 3.4); hub.rotation.y = Math.atan2(c.tx, c.tz); root.add(hub); spinner.push(hub); } }
      else if (S.kind === 'adam') { B(30, 84, 30, 0xe8e4dc); for (let y = 6; y < 80; y += 6) B(30.4, 1.6, 30.4, 0x6a7a8a, 0, y); K.cyl(26, 22, 6, 0x2a2e34, x, 87, z, 8); K.cyl(27, 27, 1.2, 0xd8202a, x, 90.6, z, 8); K.box(1.2, 10, 1.2, 0xd8202a, x + 22, 96, z); K.box(8, 0.6, 0.6, 0xd8202a, x + 26, 100, z); name(S.name, 26, x, 50, z, ry, '#d8202a'); } // the swing over the edge
      else if (S.kind === 'oldstadium') { for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; K.box(13, 14, 7, 0x9a5a3a, x + Math.cos(a) * 36, 7, z + Math.sin(a) * 26, -a + Math.PI / 2); } K.cyl(28, 28, 1, 0x6f8f52, x, 0.6, z, 20); K.box(5, 44, 5, 0x9a5a3a, x + 46, 22, z); K.cyl(2.6, 1.6, 3, 0xd8b040, x + 46, 45.5, z, 8); name(S.name, 30, x, 20, z, ry, '#7a3a20'); } // the marathontoren with its flame bowl
      else if (S.kind === 'bigbox') { B(96, 18, 64, 0x1f4fa0); B(96.4, 3, 64.4, 0xf2c31a, 0, 15); K.box(3, 30, 3, 0x1f4fa0, x + 58 * Math.cos(ry), 15, z - 58 * Math.sin(ry)); name(S.name, 22, x + 58 * Math.cos(ry), 33, z - 58 * Math.sin(ry), ry, '#f2c31a', '#1f4fa0'); name(S.name, 40, x, 11, z + 0, ry, '#1f4fa0', '#f2c31a'); }
      else if (S.kind === 'bank') { B(64, 20, 64, 0xd8d0c0); B(34, 62, 34, 0xc8c0ae, 0, 20); K.cyl(20, 20, 26, 0xb8a060, x + 30, 13, z + 30, 16); name(S.name, 34, x, 26, z, ry, '#3a3428', '#f2c31a'); }
      else if (S.kind === 'markthal') { B(120, 12, 40, 0xe0d8c4); for (let i = -5; i <= 5; i++) K.box(10, 6, 40, i % 2 ? 0xc8402a : 0xe8e0d0, x + i * 10.8 * Math.cos(ry), 15, z - i * 10.8 * Math.sin(ry), ry, 0, 0.5); B(16, 26, 16, 0xd0c8b4, 0, 0, 0); name(S.name, 34, x, 30, z, ry, '#7a3a20'); }
      else if (S.kind === 'brewery') { B(60, 26, 34, 0x8a4a3a); B(22, 40, 22, 0x7a3a2e, 24, 0, 0); for (const dx of [-20, -8]) K.cyl(5, 5, 30, 0xb87a3a, x + dx * Math.cos(ry), 15, z - dx * Math.sin(ry) + 22, 12); K.cyl(1.6, 2.2, 54, 0x9a5a44, x - 30 * Math.cos(ry), 27, z + 30 * Math.sin(ry), 8); name(S.name, 30, x, 32, z, ry, '#1f6a3a'); }
    }
    // a brown sign on the verge before each of them, both ways, on whichever road it stands by
    for (const S of G.SIGHTS) { if (SKIP.has(S)) continue; const [x, z] = SIGHT_AT.get(S); let best = null; for (const road of [CWAY[1], CWAY[-1], ...EXITS.map((X) => X.K)]) { const n = near(road, x, z, null); if (!best || n.q < best.n.q - (road.kind === 'ring' ? 12 : 0)) best = { road, n }; }
      const put = (road, s0, d, way) => { if (!road.closed && (s0 < 8 || s0 > road.L - 8)) return; const a = at(road, s0), hx = a.tx * way, hz = a.tz * way, px = a.x - a.tz * d, pz = a.z + a.tx * d, ry = Math.atan2(-hx, -hz);
        const m = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 2.2), lam({ map: deps.signTex([{ t: S.name, size: 50, color: '#ffffff' }, { t: `★ ${S.kind === 'turbines' ? 'kijk omhoog' : 'bezienswaardigheid'}`, size: 26, color: '#f2e0b0' }], '#6a4428', '#ffffff', 512, 176), emissive: 0x181008 })); m.position.set(px - hx * 0.12, a.y + 2.9, pz - hz * 0.12); m.rotation.y = ry; root.add(m);
        for (const e of [-2.6, 2.6]) K.box(0.14, 2.9, 0.14, 0x8a8e94, px - hz * e * 0 + (-hz) * e, a.y + 1.45, pz + hx * e); };
      if (best.road.kind === 'ring') for (const dir of [1, -1]) { const r = CWAY[dir], n = near(r, x, z, null); const s0 = n.s - 150; put(r, s0, outer(ringS(r, s0), dir) - CLC + 1.6, 1); } // (beyond a weefvak's vluchtstrook, never on it)
      else for (const way of [1, -1]) put(best.road, best.n.s - way * 120, way * (KHW + 2.2), way); }
    const m = K.build(); if (m) { m.castShadow = true; root.add(m); } root.userData.spin = [...spinner, ...A4X.spins]; }

  { const t = tileSplit(THREE, root); root.userData.tiles = t; } // everything above is static: cut the map-wide meshes into tiles so only what is in view draws (playtest F1, js/tilesplit.js)
  // ---- traffic
  const cars = [];
  // (2026-12-09, Tristan: "the traffic is mostly the same vehicles, in the same colors") every car its own model and colour from
  // js/carmix.js, two of the posh parody cars at most; on the ring three trucks, a coach and a caravan keep to the right-hand lane
  let tseed = 4242, nFancy = 0; const trnd = () => { tseed = (tseed * 16807) % 2147483647; return (tseed - 1) / 2147483646; };
  const mkCar = (where) => { const g = deps.makeCar ? trafficCar(deps.makeCar, trnd, where, { noFancy: nFancy >= 2 }) : new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.5, 1.8), lam({ color: 0x8899aa })); if (g.userData && g.userData.mix === 'fancy') nFancy++; root.add(g); return { g, half: (g.userData && g.userData.half) || 2.2 }; };
  const HEAVY = [['box', 0], ['tank', 1], ['cont', 2], ['coach'], ['box', 3], ['caravan']], mkHeavy = (i) => { const [k, n] = HEAVY[i], h = deps.heavy && deps.heavy(k, n); if (!h) return null; root.add(h.g); return h; };
  for (let i = 0; i < 22; i++) { const h = i < HEAVY.length ? mkHeavy(i) : null, { g, half } = h || mkCar('snelweg'); cars.push({ g, half, home: 'ring', heavy: !!h, kind: h ? HEAVY[i][0] : null, ring: true, r: CWAY[i % 2 ? 1 : -1], way: 1, lane: h ? 2 : i % 3, s: 0, v: h ? 22 + (i % 3) : 24 + (i % 4) * 3, vv: 0 }); }
  for (let i = 0; i < 14; i++) { const h = i === 0 ? mkHeavy(4) : null, { g, half } = h || mkCar('stad'); cars.push({ g, half, home: 'cross', heavy: !!h, ring: false, r: null, way: i % 2 ? 1 : -1, lane: h ? 1 : (i >> 1) % 2, s: 0, v: h ? 15 : 17 + (i % 4) * 1.6, vv: 0 }); }
  const laneD = (c) => (c.tgt ? c.tgt.d : (c.ring ? -CHW + 0.7 + LANE / 2 + c.lane * LANE : c.r && c.r.dir ? (c.r.kind === 'afrit' ? (c.side || 1) * LANE / 2 * ss((50 - c.r.L + c.s) / 24) : 0) : c.way * (KLANE / 2 + 0.25 + c.lane * KLANE)) + (c.off || 0) + (c.mv || 0)); // off: knocked this far out of its lane (js/botsing.js)
  // a car past the mist is not drawn (tablet: with the ramps in use there are more of them about, +50 draw calls; 2026-12-27)
  function setCar(c) { setCar0(c); if (!c.tgt && R.px != null && Math.hypot(c.g.position.x - R.px, c.g.position.z - R.pz) > ((deps.fogFar && deps.fogFar()) || 140) + 15) { c.g.visible = false; c.hid = true; } else if (c.hid) { c.hid = false; c.g.visible = true; } }
  function setCar0(c) { if (c.tr && !c.tgt) { const q = c.tr, p = bz(q, q.t), e = bz(q, Math.min(1, q.t + 0.02)), b = q.t > 0.97 ? bz(q, q.t - 0.02) : p, f = q.t > 0.97 ? p : e; c.g.position.set(p[0], q.y0 + (q.y1 - q.y0) * q.t, p[1]); c.hx = f[0] - b[0]; c.hz = f[1] - b[1]; const l = Math.hypot(c.hx, c.hz) || 1; c.hx /= l; c.hz /= l; c.g.rotation.y = Math.atan2(-c.hz, c.hx); c.g.scale.setScalar(1); c.g.visible = true; return; }
    const a = at(c.r, c.s), d = laneD(c); c.g.position.set(a.x - a.tz * d, a.y, a.z + a.tx * d); c.g.rotation.y = Math.atan2(-a.tz * c.way, a.tx * c.way) - (c.w || c.mvv ? Math.max(-0.25, Math.min(0.25, ((c.w || 0) + (c.mvv || 0)) * c.way / Math.max(9, c.vv))) : 0);
    if (c.r.kind === 'cross' && !c.tgt && !streetAt(c.r)) { const k = Math.max(0.02, Math.min(1, ((c.r.inn > 0 ? c.r.L - c.s : c.s) - 5) / 8)); c.g.scale.setScalar(k); c.g.visible = true; } else c.g.scale.setScalar(1); } // (it grows in and out at the far end of a motorway or a gate with no street behind it; nowhere else)
  // ---- (2026-12-27, playtest: "cars vanish on the crossing road, 29 m away, and nobody uses the ramps") the cars on the crossing roads take the
  // oprit and drive onto the ring, and cars on the ring take the afrit and stop at its light. A turn at a junction runs along a bend (c.tr),
  // and a car is only ever picked up and put down elsewhere where the van cannot see it: beyond the mist or well behind it
  const bz = (q, t) => { const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t, p = q.p; return [a * p[0] + b * p[2] + c * p[4] + d * p[6], a * p[1] + b * p[3] + c * p[5] + d * p[7]]; };
  const afS = (X, dir) => (X.aS || (X.aS = {}))[dir] ?? (X.aS[dir] = afritS(CWAY[dir], X)); // where each afrit leaves its carriageway
  const opRight = (X, dir, way) => { const m = X.oR || (X.oR = {}); if (m[dir] == null) { const o = at(X.ramps['oprit' + dir], KHW + 3); m[dir] = near(X.K, o.x, o.z, null).d > 0 ? 1 : -1; } return m[dir] * way > 0; };
  const sees = (B, x, z) => { const dx = x - B.x, dz = z - B.z, q = Math.hypot(dx, dz); return q < ((deps.fogFar && deps.fogFar()) || 140) + 30 && !(dx * Math.sin(B.h) + dz * Math.cos(B.h) < -42 && q > 42); };
  const inView = (x, z) => { if (!deps.seen) return false; const [wx, wz] = wOf(x, z); return deps.seen(wx, wz); }; // the camera itself: it swings round after the van in a turn, and can be turned
  const roomAt = (x, z, m, not) => !cars.some((o) => o !== not && o.r && Math.hypot(o.g.position.x - x, o.g.position.z - z) < m);
  const TURNV = 6.5;
  function turn(c, road, s, way, lane) { const r = c.r, w = r.kind === 'cross' ? c.way : 1, a = at(r, c.s), d0 = laneD(c), p0 = pos(r, c.s, d0), sv = [c.r, c.s, c.way, c.lane, c.ring, c.mv, c.off]; c.r = road; c.s = s; c.way = way; c.lane = lane; c.ring = false; c.mv = c.off = 0; const p1 = pos(road, s, laneD(c)), b = at(road, s); [c.r, c.s, c.way, c.lane, c.ring, c.mv, c.off] = sv;
    const h = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) * 0.39, left = (a.tx * b.tz - a.tz * b.tx) * w * way < 0, h0 = left ? h * 1.5 : h, p = [p0[0], p0[1], p0[0] + a.tx * w * h0, p0[1] + a.tz * w * h0, p1[0] - b.tx * way * h, p1[1] - b.tz * way * h, p1[0], p1[1]]; let len = 0, l = [p0[0], p0[1]]; for (let i = 1; i <= 8; i++) { const q = bz({ p }, i / 8); len += Math.hypot(q[0] - l[0], q[1] - l[1]); l = q; }
    return { p, len, t: 0, w: 0, y0: p0[2], y1: p1[2], road, s, way, lane }; }
  // is the bend free from t on: the van, and the cars that were there first (after a while in the way he goes anyway)
  function bendFree(c, q, B) { for (let t = q.t + 0.06; t <= Math.min(1, q.t + 14 / q.len); t += 0.12) { const p = bz(q, t); if (Math.hypot(B.x - p[0], B.z - p[1]) < ((R.still || 0) > 4 ? 3 : 4.6) && Math.abs(R.y - (q.y0 + (q.y1 - q.y0) * t)) < 3) return false; if (q.w < 5) for (const o of cars) if (o !== c && o.r && !(o.tr && o.tr.t < q.t) && Math.abs(o.g.position.y - q.y0) < 3 && Math.hypot(o.g.position.x - p[0], o.g.position.z - p[1]) < 3.6) return false; } return true; }
  // what a car on a crossing road or a ramp has to do next; returns the speed it may have
  function wayOn(c, dt, B, LT, want) {
    if (c.tr) { const q = c.tr; if (!bendFree(c, q, B)) { q.w += dt; return 0; } return Math.min(want, TURNV); }
    const r = c.r, X = r.X, stopAt = (d, v = 0) => Math.min(want, Math.sqrt(v * v + 2 * 3.2 * Math.max(0, d)));
    if (r.kind === 'cross') { let dir = 0, dj = 1e9; for (const k of [1, -1]) { const d = c.way * (X.sJ[k] - c.s); if (d > 9.5 && d < dj) { dj = d; dir = k; } } if (!dir || dj > 130) { c.pl = null; return want; }
      if (!c.pl || c.pl.dir !== dir) { const last = c.way !== r.inn && !(c.way * (X.sJ[-dir] - X.sJ[dir]) > 0), l = opRight(X, dir, c.way) ? 1 : 0; c.pl = { dir, l, go: last || (c.way !== r.inn ? trnd() < 0.4 : trnd() < 0.12) }; if (!last && c.lane !== l) c.pl.go = false; }
      const dl = dj - 11.1 - c.half; // his nose to the stop line (his middle was measured, so he stood over it: whoever turned left met him nose to nose)
      if (c.pl.go && c.lane !== c.pl.l && dl > 14 && !c.mv) { const d0 = laneD(c), l0 = c.lane; c.lane = c.pl.l; const m = d0 - laneD(c), p = pos(r, c.s, laneD(c)); if (roomAt(p[0], p[1], 11, c) && Math.hypot(B.x - p[0], B.z - p[1]) > 12) { c.mv = m; c.mvv = 0; } else c.lane = l0; }
      if (dl > 0.4 && LT.k !== 'g' && !(LT.k === 'a' && dl < c.vv * 0.9)) return dl < 5 + c.vv * c.vv / 6 ? stopAt(dl - 1.2) : want;
      if (!c.pl.go) return want;
      if (dl > 16) return stopAt(dl, TURNV);
      const over = !c.pl.l && (cars.some((o) => { if (o === c || o.r !== r || o.tr || o.way === c.way) return false; const d = o.way * (X.sJ[dir] - o.s); return d > -6 && d < 14 + o.vv * 3 && !(d > 9 && o.vv < 1.5); }) || (R.cur === r && (() => { const w = Math.sin(B.h) * at(r, R.s).tx + Math.cos(B.h) * at(r, R.s).tz > 0 ? 1 : -1, d = w * (X.sJ[dir] - R.s); return w !== c.way && (R.still || 0) < 2.5 && d > -8 && d < 14 + Math.abs(B.v) * 2.4; })())); // turning left he lets what comes the other way go first
      if (over) return stopAt(dl - 1.2); if (dl > 0.6) return stopAt(dl, TURNV); const q = turn(c, X.ramps['oprit' + dir], 14, 1, 0); if (!bendFree(c, q, B)) return 0; c.tr = q; return TURNV; }
    if (r.kind === 'afrit') { const dl = r.L - KHW - 4.1 - c.half - c.s; if (dl > 0.4 && LT.r !== 'g' && !(LT.r === 'a' && dl < c.vv * 0.9)) return Math.min(24, stopAt(dl - 1.4)); if (dl > 0.4) return Math.min(24, stopAt(dl, TURNV));
      const way = c.side * r.dir, q = turn(c, X.K, X.sJ[r.dir] + way * 13, way, c.side > 0 ? 1 : 0); if (!bendFree(c, q, B)) return 0; c.tr = q; return TURNV; }
    // the oprit: up to speed, over into the right-hand lane when there is room
    if (c.s < DIV + 12) return Math.min(24, 9 + c.s * 0.14); const cw = CWAY[r.dir], p = pos(r, c.s, laneD(c)), q = near(cw, p[0], p[1], null), t = pos(cw, q.s, CHW - 2.5 - LANE / 2);
    if (roomAt(t[0], t[1], 10, c) && !(R.cur === cw && R.d > 0 && Math.abs(ahead(cw, q.s, R.s)) < 13)) { c.r = cw; c.s = q.s; c.lane = 2; c.way = 1; c.ring = true; c.mv = q.d - (CHW - 2.5 - LANE / 2); c.mvv = 0; return 24; }
    return stopAt(r.L - 14 - c.s); }
  // on the ring, in the right-hand lane: now and then one takes the afrit
  function maybeOff(c, s0) { const r = c.r; if (c.heavy || c.lane !== 2 || c.mv || R.aimCar) return; for (const X of EXITS) { const sa = afS(X, r.dir) + (X.ramps['afrit' + r.dir].weave ? 14 : TAP + 4); if (!(ahead(r, s0, sa) >= 0 && ahead(r, c.s, sa) < 0 && ahead(r, c.s, sa) > -20)) continue; if (trnd() > 0.3) return;
      const f = X.ramps['afrit' + r.dir], p = pos(r, c.s, laneD(c)), q = near(f, p[0], p[1], null), t = pos(f, q.s, 0); if (!roomAt(t[0], t[1], 10, c) || (R.cur === f && Math.abs(q.s - R.s) < 14)) return; c.r = f; c.s = q.s; c.ring = false; c.way = 1; c.mv = q.d; c.mvv = 0; c.side = trnd() < 0.8 ? X.K.inn * r.dir : -X.K.inn * r.dir; return; } }
  // out of the van's sight: put a car back to work where it is wanted (the crossing road he is on or coming to; the ring round him)
  function recycle(c, B) { if (c.guest) return; const vr = R.cur, p = c.g.position; if (c.heavy && c.home !== 'cross') { if (c.r.kind === 'ring') return; } if (Math.hypot(p.x - B.x, p.z - B.z) < ((deps.fogFar && deps.fogFar()) || 140) + 30) return; // gone into the mist first, on every side (playtest 2027-01-01: whoever turned onto the A10 was taken away 105 m behind the van, and in a turn at the junction the camera still looked there)
    if (c.home === 'ring') { if (vr.kind === 'ring' && !c.ring) { c.s = (R.s + 380 + Math.random() * 220) % vr.L; c.r = vr; reset(c, true, c.lane0); } return; }
    let K = vr.kind === 'ring' ? null : vr.X.K; if (!K) { const n = nextOn(vr.dir, ringS(vr, R.s), 1)[0]; if (!n || n.d > 900) return; K = n.X.K; }
    if (c.r === K || (c.r.X && c.r.X.K === K && c.r.kind !== 'ring')) { if (Math.hypot(p.x - B.x, p.z - B.z) < 420) return; }
    putOn(c, B, K); }
  function putOn(c, B, K) { const vr = R.cur; // somewhere along crossing road K where nobody sees it appear
    for (let i = 0; i < 4; i++) { const X = K.X, off = !c.heavy && Math.random() < 0.35, dir = Math.random() < 0.5 ? 1 : -1, r = off ? X.ramps['afrit' + dir] : K, a = K.inn > 0 ? X.sC0 : 14, b = K.inn > 0 ? K.L - 12 : X.sC0, m = isBack(X) && vr === K ? 430 : 1e9 /* (the A4 is 1.7 km: keep them round him) */, a1 = Math.max(a, R.s - m), b1 = Math.min(b, R.s + m), s = off ? 40 + Math.random() * 60 : a1 + Math.random() * Math.max(0, b1 - a1), q = pos(r, s, 0); if (sees(B, q[0], q[1]) || inView(q[0], q[1]) || !roomAt(q[0], q[1], 15, c)) continue;
      c.r = r; c.s = s; reset(c, false, Math.random() < 0.5 && !c.heavy ? 0 : 1); c.way = off ? 1 : Math.random() < 0.5 ? 1 : -1; c.side = Math.random() < 0.8 ? K.inn * dir : -K.inn * dir; return true; } return false; }
  // (2027-01-01) the gate: a car that reaches it drives on into the street behind it (deps.handIn: js/main.js puts it among the street's own
  // traffic) and is away here until that street is done with it. It comes back out of the gate, or elsewhere on the road, when nobody is looking.
  const away = [], streetAt = (r) => !!(r.gate && deps.streetAt && deps.streetAt(r.gate));
  function intoStreet(c) { const p = c.g.position, [wx, wz] = wOf(p.x, p.z); if (!deps.handIn(c, c.r.gate, wx, wz)) return false; away.push(c); return true; }
  function comeBack(dt, B) { for (let i = away.length - 1; i >= 0; i--) { const c = away[i]; if ((c.aw = (c.aw || 0) - dt) > 0) continue; c.aw = 0.5; if (c.lent) { if (deps.lentOn(c)) continue; c.lent = null; root.add(c.g); c.g.rotation.set(0, 0, 0); c.g.scale.setScalar(1); c.g.visible = false; }
      const r = c.r, e = r.inn > 0 ? r.L - 5 : 5, q = pos(r, e, 0);
      if (!sees(B, q[0], q[1]) && !inView(q[0], q[1]) && roomAt(q[0], q[1], 14, c)) { c.s = e - r.inn * 0.3; reset(c, c.ring, trnd() < 0.5 && !c.heavy ? 0 : 1); c.way = -r.inn; c.vv = 6; } else if (!putOn(c, B, r)) continue;
      away.splice(i, 1); cars.push(c); setCar(c); c.g.visible = !c.hid; } }
  // (2027-01-01) and the other way: a car that leaves a street through the gate (js/main.js ontoRoad) drives on down the stadsroute like the rest,
  // and is the street's again once the mist has it: back(), or back(x, z, v) when it has come round to the gate once more. It used to vanish 34 m out
  const mist = (c, x, z) => Math.hypot(c.g.position.x - x, c.g.position.z - z) > ((deps.fogFar && deps.fogFar()) || 140) + 30;
  function takeOut(g, half, key, wx, wz, v, back) {
    const G = GATES.find((q) => q.key === key); if (!G || !root.visible) return false; const r = G.X.K, [x, z] = lOf(wx, wz), q = near(r, x, z, null);
    const c = { g, half, home: 'cross', heavy: false, kind: null, ring: false, r, way: -r.inn, lane: 1, s: q.s, v: 17, vv: v, tr: null, pl: null, off: 0, w: 0, mv: 0, mvv: 0, push: 0, hit: 0, guest: back };
    const d0 = laneD(c); c.lane = 0; if (Math.abs(q.d - d0) <= Math.abs(q.d - laneD(c))) c.lane = 1; c.mv = q.d - laneD(c); root.add(g); cars.push(c); setCar(c); return true; }
  function giveBack(c, ...at) { const i = cars.indexOf(c); if (i >= 0) cars.splice(i, 1); c.guest(...at); }
  const callBack = (g) => { const c = cars.find((q) => q.guest && (!g || q.g === g)); if (c) giveBack(c); return !!c; }; // now, wherever it is (g: this one, else any)
  // no trip on: only these few drive, away from the gate, seen from the street
  function idle(dt, wx, wz) { if (R.on || !cars.some((c) => c.guest)) return; if (!root.visible) { while (callBack()); return; } const [x, z] = lOf(wx, wz);
    for (const c of cars.filter((q) => q.guest)) { const r = c.r; if (c.tr || r.kind !== 'cross' || mist(c, x, z) || Math.abs(c.s - r.X.sC0) < 60) { giveBack(c); continue; }
      let want = c.v; for (const o of cars) if (o !== c && o.guest && o.r === r && o.way === c.way && o.lane === c.lane) { const gap = c.way * (o.s - c.s); if (gap > 0 && gap < c.half + o.half + 8 + c.vv) want = Math.min(want, o.vv - 1); }
      c.vv += Math.max(-8 * dt, Math.min(4 * dt, Math.max(0, want) - c.vv)); c.s += c.way * c.vv * dt; c.mv *= Math.exp(-dt * 1.2); R.px = x; R.pz = z; setCar(c); } }
  const reset = (c, ring, lane) => { c.ring = ring; c.lane = lane; c.way = 1; c.tr = c.pl = null; c.off = c.w = c.mv = c.mvv = c.push = c.hit = 0; c.vv = c.v; repaint(c.g, trnd); };
  const ahead = (r, from, to) => (r.closed ? ((to - from + r.L * 1.5) % r.L) - r.L / 2 : to - from); // signed distance along r from 'from' to 'to'

  // ---- driving
  const R = { on: false, cur: null, s: 0, d: 0, y: 0, i: null, trip: null, busy: [] };
  const lanePos = (r, s, way, lane = 1) => pos(r, s, way * (KLANE / 2 + 0.25 + lane * KLANE));
  // put the van at an exit: at the gate of its quarter (or the far end of its motorway), heading for the ring
  function start(o) {
    const X = EXITS.find((q) => q.e === o.from) || EXITS[0], K = X.K, inner = X.e.kind !== 'K'; let way = inner && !o.outer ? -1 : 1; let s = way < 0 ? K.L - 30 : o.outer ? 16 : X === A4X && !(o.trip && o.trip.fromKey === X.e.gate) ? K.split + 14 : 30, d0 = 0; const fromAir = X === A4X && o.trip && o.trip.exit === X.e && o.trip.key === X.e.gate && !o.at; if (fromAir) { way = -1; s = K.split - 46; } // (Schiptagat to Den Kaas: on at the split, to the south)
    // (outer: from Badkaasdorp, up the S-road's outer side)
    if (o.at) { const [lx, lz] = lOf(o.at.x, o.at.z), q = near(K, lx, lz, null); s = q.s; d0 = q.d; } // (2026-12-09, js/naad.js) rolling on from where the van already is: out of its quarter, past the gate
    const p = o.at ? pos(K, s, d0) : lanePos(K, s, way), a = at(K, s);
    R.on = true; R.cur = K; R.s = s; R.d = d0; R.y = p[2]; R.i = null; R.prevS = null; R.prevRoad = null; R.trip = o.trip || null; R.rung = false; R.px = null; R.aimCar = R.aimT = null; root.visible = true;
    traffic(X, o.trip, !!o.at);
    const [wx, wz] = wOf(p[0], p[1]); return { x: wx, z: wz, y: p[2], h: Math.atan2(a.tx * way, a.tz * way) + A.d, box: boxW() };
  }
  // traffic: the ring round the van's way in, the stadsroutes of where it starts and where it goes (far: none near the gate, where the van is already in view)
  function traffic(X, trip, far) { const K = X.K;
    const busy = [K, ...(trip && trip.exit ? [EXITS.find((q) => q.e === trip.exit).K] : [])].filter((r, i, arr) => arr.indexOf(r) === i); R.busy = busy;
    let k = 0; for (const c of cars) { if (c.guest) continue; c.tr = c.pl = null; c.ring = c.home === 'ring'; if (c.ring && c.r.kind !== 'ring') c.r = CWAY[c.r.dir || 1]; c.g.visible = true; c.off = c.w = c.mv = c.mvv = c.push = c.hit = 0; c.lane = c.lane0 ?? (c.lane0 = c.lane); if (c.ring) { c.s = (ringSOf(c.r, X.s) + (k++ * 61) % 900 - 300 + c.r.L) % c.r.L; c.vv = c.v; } else { c.r = busy[k++ % busy.length]; const [a0, b0] = c.r.run, gb = isBack(c.r.X), a = far && c.r === K && gb ? 190 : a0, b = far && c.r === K && !gb ? Math.min(b0, K.L - 190) : b0; c.s = a + 4 + ((k * 137) % Math.max(20, b - a - 8)); c.vv = c.v; } setCar(c); }
  }
  // (js/naad.js) the network seen from a quarter before the van is on it: drawn where it is anchored, its traffic waiting out of sight
  function preview(from, trip) { if (R.on) return; const X = EXITS.find((q) => q.e === from); if (!X) return; root.visible = true; traffic(X, trip, true); }
  const ringSOf = (r, sRing) => { const p = cPos(sRing, r.dir * CLC); return near(r, p[0], p[1], null).s; };
  function stop(keep) { R.on = false; if (!keep) { root.visible = false; while (callBack()); } else for (const c of cars) if (!c.ring && !c.guest) c.g.visible = false; } // keep: still drawn behind the van as it rolls into the quarter (js/naad.js)
  function groundAt(x, z) { if (!R.on || !R.cur) return 0; const [lx, lz] = lOf(x, z), q = near(R.cur, lx, lz, R.i, 10); return q.q < q.hw + 4 ? q.y : R.y; }
  // after the vehicle moved: keep it on the tarmac, run the traffic, and say what it reached
  // the van's position and heading go into the network's own coordinates and back out (setAnchor)
  function update(dt, B, hooks = {}) { if (!A.on) return update0(dt, B, hooks); const [lx, lz] = lOf(B.x, B.z); B.x = lx; B.z = lz; B.h -= A.d; if (B.hp != null) B.hp -= A.d; if (B.vh != null) B.vh -= A.d;
    try { return update0(dt, B, hooks); } finally { const [wx, wz] = wOf(B.x, B.z); B.x = wx; B.z = wz; B.h += A.d; if (B.hp != null) B.hp += A.d; if (B.vh != null) B.vh += A.d; } }
  // which way the road runs under the van (js/stuur.js straightens it up along it): of the roads it is on (a ramp beside the ring), the one
  // it is heading along; k: how it bends, in radians a metre
  const UNDER = [], WAY = { h: 0, k: 0 };
  function wayAt(B) { if (!R.on || !UNDER.length) return null; const h = B.h - A.d; let be = 9;
    for (let i = 0; i < UNDER.length; i += 2) { const r = UNDER[i], s = UNDER[i + 1], a = at(r, s), th = Math.atan2(a.tx, a.tz), e = Math.abs(Math.asin(Math.max(-1, Math.min(1, Math.sin(th - h))))); if (e >= be) continue; be = e;
      const p = at(r, s - 9), q = at(r, s + 9); WAY.h = th + A.d; WAY.k = Math.atan2(p.tz * q.tx - p.tx * q.tz, p.tx * q.tx + p.tz * q.tz) / 18; }
    return WAY; }
  function update0(dt, B, hooks = {}) {
    if (!R.on) return null;
    // which road is under the van, at the van's own height
    let best = null, mine = null, ring = null; UNDER.length = 0;
    for (const [ri, i0] of around(B.x, B.z)) { const r = roads[ri], q = near(r, B.x, B.z, r === R.cur && R.i != null ? R.i : i0, r === R.cur ? 14 : 8); if (Math.abs(q.y - R.y) > 1.6) continue;
      const end = !r.closed && (q.s <= 0.01 || q.s >= r.L - 0.01), inside = end ? q.q < 1.2 : Math.abs(q.d) <= q.hw;
      if (inside) UNDER.push(r, q.s); if (inside && r.kind === 'ring') ring = { r, q }; if (r === R.cur) mine = { r, q, inside }; if (inside && (!best || Math.abs(q.d) / q.hw < Math.abs(best.q.d) / best.q.hw)) best = { r, q }; }
    if (!mine) { const q = near(R.cur, B.x, B.z, null); mine = { r: R.cur, q, inside: Math.abs(q.d) <= q.hw && Math.abs(q.y - R.y) < 2 }; }
    // stay on the road you are on while it is under you. Only in a weefvak is the blokmarkering the border: over it he is on the A10 (2027-01-01: the ramp
    // kept him 2 m longer, so the sat-nav took a van that had merged off again with the afrit)
    if (mine.inside) best = mine.r.weave && ring && mine.q.d < -(mine.r.LW[Math.min(mine.q.i, mine.r.LW.length - 1)] / 2 + 0.2) ? ring : mine;
    if (best) { R.cur = best.r; R.s = best.q.s; R.d = best.q.d; R.i = best.q.i; R.y = best.q.y; }
    else { // off the tarmac: the rail (or the kerb) puts the van back on the edge of its road, with a scrape
      const r = R.cur, q = mine.q, end = !r.closed && (q.s <= 0.01 || q.s >= r.L - 0.01);
      if (end) { const d = Math.max(-q.hw + 0.05, Math.min(q.hw - 0.05, q.d)), p = pos(r, Math.max(0.5, Math.min(r.L - 0.5, q.s)), d); B.x = p[0]; B.z = p[1]; R.d = d; } // the end of a road: a wall across it
      else { const k = (q.hw - 0.05) / Math.max(0.01, q.q); B.x = q.x + (B.x - q.x) * k; B.z = q.z + (B.z - q.z) * k; R.d = Math.sign(q.d) * (q.hw - 0.05); } // straight back towards the centre line (never along it: a van on the outside of a bend must keep moving)
      R.s = q.s; R.i = q.i; R.y = q.y; const sp = Math.abs(B.v); if (sp > 6 && hooks.scrape) hooks.scrape(sp); B.v *= 0.985; }
    // (2026-12-09, Tristan: "the vangrail should be an obstruction you cannot go through") the A10's steel: the van's side, not its
    // middle, stops at the middenberm rail and at the outer rail wherever no ramp runs alongside; a glancing blow scrapes it
    // straight, a hard one costs most of the speed
    if (R.cur.kind === 'ring') { const r = R.cur, inS = r.inS || (r.inS = Math.sign(near(r, ...cPos(0, 0), null).d) || 1), sr = ringS(r, R.s), side = r.dir;
      const railOut = RAILS[side].some(([a, b]) => sr > a + 2 && sr < b - 2), limIn = r.hw - 0.3, limOut = railOut ? r.hw - 0.9 : 99, d = R.d * inS; // (the middenberm rail stands 0.9 m inside the carriageway, the outer one 0.2 m past it; the van is ~2 m wide)
      let dn = null; if (d > limIn) dn = limIn; else if (-d > limOut) dn = -limOut; if (dn != null) hitRail(r, dn * inS); }
    else if (R.y > 0.6) { const r = R.cur, sk = R.s, atJ = r.kind === 'cross' ? Math.abs(sk - r.X.sJ[1]) < JGAP || Math.abs(sk - r.X.sJ[-1]) < JGAP : r.kind === 'afrit' ? sk > r.L - KHW - 2 : r.kind === 'oprit' ? sk < KHW + 2 : true; // the parapets on the viaducts and the raised ramps (none across a junction)
      if (!atJ) { const q = near(r, B.x, B.z, R.i, 6), lim = q.hw - 1.0; if (Math.abs(R.d) > lim) hitRail(r, Math.sign(R.d) * lim); } }
    function hitRail(r, dn) { const p = pos(r, R.s, dn); B.x = p[0]; B.z = p[1]; R.d = dn; const a = at(r, R.s), al = Math.sin(B.h) * a.tx + Math.cos(B.h) * a.tz, sp = Math.abs(B.v);
      if (Math.abs(al) < 0.995) { const dir = al >= 0 ? 1 : -1, hard = 1 - Math.abs(al), ck = R.clock || 0, first = ck - (R.railT ?? -9) > 0.5; R.railT = ck; slideAlong(B, Math.atan2(a.tx * dir, a.tz * dir), dt, 14); if (first) B.v *= Math.max(0.35, 1 - hard * 2.2); // turned along the rail
        if (first && sp > 3 && hooks.bump && hard > 0.08) hooks.bump(sp * Math.min(1, hard * 3)); else if (sp > 4 && hooks.scrape) hooks.scrape(sp); } else if (sp > 6 && hooks.scrape) hooks.scrape(sp); }
    R.clock = (R.clock || 0) + dt; const LT = lightOf(R.clock); setLamps(LT); for (const h of root.userData.spin || []) h.rotateX(dt * 0.9);
    // traffic
    R.px = B.x; R.pz = B.z; R.still = Math.abs(B.v) < 0.6 ? (R.still || 0) + dt : 0; const mg = R.cur.kind === 'oprit' && R.s > R.cur.L - 150 ? near(CWAY[R.cur.dir], B.x, B.z, null).s : null; // the van merging: the right-hand lane leaves him room
    const vr = R.cur, va = at(vr, R.s), cosv = Math.sin(B.h) * va.tx + Math.cos(B.h) * va.tz, vway = vr.kind === 'cross' ? (cosv >= 0 ? 1 : -1) : 1, vAlong = B.v * cosv, across = Math.abs(cosv) < 0.8; // the van along its road: which way, how fast, or turning across it
    comeBack(dt, B); let gone = null;
    for (const c of cars) {
      if (c.guest && mist(c, B.x, B.z)) { (gone || (gone = [])).push(c); continue; }
      if (c.tgt) { c.tr = null; continue; } // (js/kaping.js drives the kaping truck: speed, lane, touches)
      const kind0 = c.r.kind, free0 = kind0 === 'ring' && c.home === 'cross' ? c.v + 6 : kind0 === 'cross' && isBack(c.r.X) && c.s > 260 && c.s < c.r.L - 330 ? c.v + (c.heavy ? 5 : 8) : kind0 === 'cross' && c.home === 'ring' ? Math.min(c.v, 21) : c.v; /* (a real motorway: they drive 90 there) */ let want = c.hit > 0 ? 0 : c.push > 0 ? Math.max(c.v, Math.min(Math.abs(B.v) + 1.5, c.heavy ? c.v + 3 : 99)) : free0; const r = c.r, free = c.hit > 0 ? -1 : want; if (c.push > 0) c.push -= dt; // hit from behind: he puts his foot down and gets away from it; head-on: he stands on the brake
      if (c.off || c.w) { c.w = (c.w || 0) + (-4 * (c.off || 0) - 3.6 * (c.w || 0)) * dt; c.off = Math.max(-1.1, Math.min(1.1, (c.off || 0) + c.w * dt)); if (Math.abs(c.off) < 0.01 && Math.abs(c.w) < 0.02) c.off = c.w = 0; } // knocked aside: back into the middle of its lane
      if (c.mv) { const g = -Math.sign(c.mv) * Math.min(3, Math.abs(c.mv) * 2 + 0.15); c.mvv = (c.mvv || 0) + Math.max(-8 * dt, Math.min(8 * dt, g - (c.mvv || 0))); const m0 = c.mv; c.mv += c.mvv * dt; if (Math.abs(c.mv) < 0.03 || m0 * c.mv < 0) c.mv = c.mvv = 0; } // on his way to the next lane
      if (r === vr && !c.tr && Math.abs(R.d - laneD(c)) < (across ? 6.5 : 2.6)) { const gap = c.way * ahead(r, c.s, R.s); if (gap > 0 && gap < c.half + 2.6 + 12 + c.vv * 1.4) want = Math.min(want, c.way === vway && !across ? Math.max(0, Math.abs(B.v) - 1) : 0); } // the van is in front (or turning across): brake
      for (const o of cars) if (o !== c && !c.tr && o.r === r && o.way === c.way && (o.lane === c.lane || (r.dir && r.kind !== 'ring' && (r.kind !== 'afrit' || o.side === c.side || r.L - c.s > 60)))) { const gap = c.way * ahead(r, c.s, o.s); if (gap > 0 && gap < c.half + o.half + 8 + c.vv) want = Math.min(want, o.vv - 1); }
      if (mg != null && c.ring && c.lane === 2 && r === CWAY[vr.dir]) { const g = ahead(r, c.s, mg), cl = c.vv - Math.abs(B.v); if (g > 1 && g < c.half + 10 + Math.max(0, cl) * 3) want = Math.min(want, Math.max(9, Math.abs(B.v) - 2)); else if (g <= 1 && g > -c.half - 6) want = Math.max(want, Math.min(c.v + 4, Math.abs(B.v) + 3)); }
      if (R.pol) for (const u of R.pol) if (u.r === r && Math.abs(u.d - laneD(c)) < 1.6) { const gap = ahead(r, c.s, u.sr); if (gap > 0 && gap < c.half + u.half + 12) want = Math.min(want, u.v - 1); } // and for the politie (js/ringpolitie.js)
      if (!c.ring) want = Math.min(want, wayOn(c, dt, B, LT, want)); // the lights, the ramps, the turns
      if (c.r !== r) { setCar(c); continue; } // (just merged onto the ring)
      if (c.hit > 0) c.hit -= dt;
      c.vv += Math.max((want === free ? -4 : -16) * dt, Math.min(4 * dt, Math.max(0, want) - c.vv)); const s0 = c.s; if (c.tr) { c.tr.t += c.vv * dt / c.tr.len; if (c.tr.t >= 1) { const q = c.tr; c.tr = c.pl = null; c.r = q.road; c.s = q.s; c.way = q.way; c.lane = q.lane; c.mv = c.mvv = c.off = c.w = 0; } } else c.s += c.way * c.vv * dt; if (c.r !== r) { setCar(c); continue; } // (nothing in front of him: he lets it roll out, no need to brake)
      if (c.ring) { c.s = ((c.s % r.L) + r.L) % r.L; const ringCur = vr.kind === 'ring' ? vr : null, ref = ringCur === r ? R.s : null;
        if (ref != null) { const t = ahead(r, ref, c.s); if (t < -200) { c.s = (ref + 380 + Math.random() * 220) % r.L; c.vv = c.v; repaint(c.g, trnd); } else if (t > 680) { c.s = (ref - 150 - Math.random() * 40 + r.L) % r.L; if (R.pol && R.pol.some((u) => u.r === r && Math.abs(ahead(r, c.s, u.sr)) < 45)) c.s = (ref + 380 + Math.random() * 220) % r.L; /* never on top of a police car */ c.vv = c.v; repaint(c.g, trnd); } } maybeOff(c, s0); } // (back on the road in a new colour)
      else if (r.kind === 'cross') { if (c.way !== r.inn && (c.s < 2 || c.s > r.L - 2)) c.way = r.inn; const e = r.inn > 0 ? r.L - 5 : 5; if (c.way === r.inn && c.way * (c.s - e) > 0) { if (c.guest) { c.at = wOf(c.g.position.x, c.g.position.z); (gone || (gone = [])).push(c); continue; } if (streetAt(r) && intoStreet(c)) { (gone || (gone = [])).push(c); continue; } c.s = e - r.inn * 0.3; c.way = -c.way; c.lane = trnd() < 0.5 && !c.heavy ? 0 : 1; c.pl = null; c.vv = 6; repaint(c.g, trnd); } } // in at the gate, and another one out of it
      if (!c.tr && (c.rt = (c.rt ?? Math.random()) - dt) < 0) { c.rt = 0.5; recycle(c, B); if (c.r !== r) { setCar(c); continue; } }
      setCar(c);
      if (c.tr) { if (Math.abs(R.y - c.g.position.y) < 2.5 && Math.hypot(c.g.position.x - B.x, c.g.position.z - B.z) < c.half + 4) touchTurn(c); } else if (r === vr && Math.abs(R.d - laneD(c)) < 4.5) touch(c, r);
    }
    if (gone) for (const c of gone) { if (c.guest) giveBack(c, ...(c.at ? [...c.at, c.vv] : [])); else cars.splice(cars.indexOf(c), 1); }
    // hit from behind he does what anybody would: off to the next lane, the right one first, if there is room. A truck stays where it is
    function makeWay(c, r) { if (!c.ring || c.heavy || c.mv) return; for (const l of [c.lane + 1, c.lane - 1]) { if (l < 0 || l > 2) continue; const d = laneD(c) + (l - c.lane) * LANE, near1 = (od, s, h) => Math.abs(od - d) < 2.2 && Math.abs(ahead(r, c.s, s)) < c.half + h + 7;
      if (cars.some((o) => o !== c && o.r === r && near1(laneD(o), o.s, o.half)) || (R.pol && R.pol.some((u) => u.r === r && near1(u.d, u.sr, u.half)))) continue; c.mv = (c.lane - l) * LANE; c.mvv = 0; c.lane = l; c.push = 2; return; } }
    // a touch (js/botsing.js): the two share their speed, whichever way they met, and go on together; what comes of it (damage, noise,
    // the 112) once a crash. The van is a box along the road, wider when it stands across it
    function touch(c, r) { const gap = ahead(r, c.s, R.s), sn = Math.sin(B.h) * -va.tz + Math.cos(B.h) * va.tx, as = Math.max(0, Math.abs(sn) - 0.2), ac = Math.abs(cosv); if (Math.abs(gap) > c.half + 3.5) return;
      const d0 = laneD(c), sl = B.sl || 0, a = { s: gap, d: R.d, v: vAlong + sl * sn, w: B.v * sn - sl * cosv }, b = { s: 0, d: d0, v: c.way * c.vv, w: c.w || 0 }, v0 = a.v, w0 = a.w;
      const m = meet(c.ct || (c.ct = {}), a, b, { ha: 2.35 * ac + as, hb: c.half, wa: ac + 2.35 * as, wb: c.heavy ? 1.2 : 0.95, mb: c.heavy ? MASS.heavy : MASS.car }, dt); if (!m) return;
      const dv = a.v - v0, dw = a.w - w0, ds = a.s - gap, dd = a.d - R.d; if (dv || dw) shoveVan(B, va.tx * dv - va.tz * dw, va.tz * dv + va.tx * dw);
      B.x += va.tx * ds - va.tz * dd; B.z += va.tz * ds + va.tx * dd; R.s += ds; R.d += dd; if (r.closed) R.s = ((R.s % r.L) + r.L) % r.L;
      c.s += b.s; c.off = Math.max(-1.1, Math.min(1.1, (c.off || 0) + b.d - d0)); c.w = b.w; c.vv = Math.max(-7, c.way * b.v);
      const head = c.way !== vway && !across, front = gap * vway < 0; // head-on; or the car is in front of the van
      if (m.side) { slideAlong(B, Math.atan2(va.tx, va.tz), dt); B.v *= 1 - Math.min(0.3, dt * 0.08); }
      if (!m.first) return;
      if (head) c.hit = 1.5; else if (front && !m.side) { c.push = 1.4; makeWay(c, r); }
      if (hooks.bump && (m.side || head || (front && !across))) hooks.bump(m.rel, c); else if (hooks.knock) hooks.knock(m.rel); } // it ran into him from behind, or while he was turning: a bang, no harm done
    // the same while he is turning at a junction: in his own frame, there is no road under him to measure along
    function touchTurn(c) { const hx = c.hx, hz = c.hz, dx = B.x - c.g.position.x, dz = B.z - c.g.position.z, cs = Math.sin(B.h) * hx + Math.cos(B.h) * hz, sn = Math.sin(B.h) * -hz + Math.cos(B.h) * hx, sl = B.sl || 0, ac = Math.abs(cs), as = Math.max(0, Math.abs(sn) - 0.2);
      const a = { s: dx * hx + dz * hz, d: dx * -hz + dz * hx, v: B.v * cs + sl * sn, w: B.v * sn - sl * cs }, a0 = { ...a }, b = { s: 0, d: 0, v: c.vv, w: 0 }, m = meet(c.ct || (c.ct = {}), a, b, { ha: 2.35 * ac + as, hb: c.half, wa: ac + 2.35 * as, wb: 0.95, mb: MASS.car }, dt); if (!m) return;
      const dv = a.v - a0.v, dw = a.w - a0.w, ds = a.s - a0.s, dd = a.d - a0.d; if (dv || dw) shoveVan(B, hx * dv - hz * dw, hz * dv + hx * dw); B.x += hx * ds - hz * dd; B.z += hz * ds + hx * dd; c.vv = Math.max(0, Math.min(3, b.v)); c.hit = 0.8; if (m.first && hooks.bump) hooks.bump(m.rel, c); }
    // through a red light?
    if (vr.kind === 'cross' && R.prevS != null && R.prevRoad === vr) for (const dir of [1, -1]) { const line = vr.X.sJ[dir] - vway * 11.5; if (LT.k === 'r' && (R.prevS - line) * vway < 0 && (R.s - line) * vway >= 0 && hooks.red) hooks.red(); }
    if (vr.kind === 'afrit' && R.prevRoad === vr && LT.r === 'r' && R.prevS < vr.L - KHW - 4.5 && R.s >= vr.L - KHW - 4.5 && hooks.red) hooks.red();
    R.prevS = R.s; R.prevRoad = vr; if (vr.kind === 'ring') R.rung = true;
    // what the van reached: the gate of a quarter, or the end of a motorway
    if (vr.kind === 'cross') { const X = vr.X, a = at(vr, R.s), out = Math.sin(B.h) * a.tx + Math.cos(B.h) * a.tz < 0; /* facing away from the gate: just out of a quarter (js/naad.js gateAt) */ if (X.e.road && R.s > vr.L - (deps.gateAt ? deps.gateAt(X.e, out) : 9)) { R.on = false; return { type: 'gate', exit: X.e }; } if (X.e.buiten && out && R.s < 9) { R.on = false; return { type: 'buiten', exit: X.e }; } if (X === A4X) { const k = a4Key(R.trip), sp = vr.split, off = (key) => { R.on = false; return { type: 'motorway', exit: X.e, key }; };
        if (out && R.s < sp && R.s > sp - 40) { // at the split, heading south. No trip: whoever takes the extra lane goes to the A9
          if (k && k !== X.e.gate) return off(k); if (!haagOpen()) return off(null); if (!k && !R.trip && R.d < -(KHW - 0.4) && deps.airOpen && deps.airOpen()) return off('free'); }
        if (!out && k && k !== X.e.gate && R.s > sp) return off(k); // from Den Kaas to the airport or the villa
        if (R.s < (deps.gateAt ? deps.gateAt(X.e, !out) : 9)) { R.on = false; return { type: haagOpen() ? 'gate' : 'motorway', exit: X.e, key: X.e.gate }; } }
      else if (X.e.gate) { if (R.s < (deps.gateAt ? deps.gateAt(X.e, !out) : 9)) { R.on = false; return { type: deps.open && deps.open(X.e.gate) ? 'gate' : 'motorway', exit: X.e, key: X.e.gate }; } } // the A5: no split, straight to its town
      else if (X.e.kind === 'K' && R.s < 12) { R.on = false; return { type: 'motorway', exit: X.e }; } }
    return null;
  }
  // ---- where to next (the yellow light, the HUD, and the test autopilot): the end of the stretch the van is on
  function guide() { const g = guide0(); if (!g || !A.on) return g; const o = { ...g }; [o.x, o.z] = wOf(g.x, g.z); if (g.next) { o.next = { ...g.next }; [o.next.x, o.next.z] = wOf(g.next.x, g.next.z); } return o; }
  const RL = CHW - 2.5 - LANE / 2, KIN = KLANE / 2 + 0.25, KOUT = KIN + KLANE; // the right-hand lane of the A10, the two lanes of an 80 road
  // (2026-12-27) an exit missed: is the next one, over its viaduct and back the other way, shorter than on round the ring? Then that is the way
  // (it was the whole ring again, 9,8 km). Off an afrit that is not his: turn back over the viaduct here, or straight on down the oprit
  const XTOf = (T) => EXITS.find((q) => q.e === T.exit);
  const gone = () => (R.d > RL + 1.6 ? DIV - 45 : DIV + 6); // this near the junction an afrit can't be taken any more: from the puntstuk on, a bit later for whoever is in its lane already
  function viaOf(XT) { const r = R.cur; if (!r || !XT) return null; const D = (dir, a, b) => wrap(dir * (b - a));
    if (r.kind === 'afrit') return r.X !== XT && D(-r.dir, r.X.s, XT.s) + 2 * JD + 400 < D(r.dir, r.X.s, XT.s) ? r.X : null;
    if (r.kind !== 'ring') return null; const sr = ringS(r, R.s), GONE = gone(); let a = D(r.dir, sr, XT.s); if (a < GONE) a += C.L; /* (from the puntstuk on it can't be taken any more) */
    const n = nextOn(r.dir, sr, 3).find((q) => q.d >= GONE && (q.X !== XT || a < C.L)); if (!n || n.X === XT) return null; return n.d + 2 * JD + D(-r.dir, n.X.s, XT.s) + 700 < a ? n.X : null; }
  const crossDir = (X, T) => (!R.rung && T.from && T.dir && (X.e === T.from.e || X.e === T.from) ? T.dir : shorter(X, XTOf(T))); // which way round from a crossing road (T.dir: the way out he set off with)
  // how far it still is to a trip's own afrit, turning round and all
  const toAfrit = (T) => { const r = R.cur, XT = XTOf(T); if (!r || r.kind !== 'ring' || !XT) return null; const V = viaOf(XT), sr = ringS(r, R.s), D = (dir, a, b) => wrap(dir * (b - a)); if (!V) { const d = D(r.dir, sr, XT.s); return d - XT.ramps['afrit' + r.dir].Lr; } return D(r.dir, sr, V.s) + 2 * JD + D(-r.dir, V.s, XT.s) - XT.ramps['afrit' + -r.dir].Lr; };
  function guide0() {
    if (R.aimCar && R.cur === R.aimCar.r) { const c = R.aimCar, d = laneD(c), p = pos(c.r, c.s - c.half - 4, d), q = pos(c.r, c.s + c.half, d); return { road: c.r, s: c.s, way: 1, dist: ahead(c.r, R.s, c.s), x: p[0], z: p[1], next: { x: q[0], z: q[1] }, label: R.aimLabel || 'Lampas truck', lane: d }; } // (js/kaping.js) the sat-nav on the truck
    const T = R.aimT || R.trip; if (!R.cur || !T) return null; const r = R.cur, XT = EXITS.find((q) => q.e === T.exit), goalEnd = (K) => (K.X === A4X ? (a4Key(T) === A4X.e.gate ? (deps.gateAt ? deps.gateAt(A4X.e) : 9) : K.split - 4) : K.X.e.gate ? (deps.gateAt ? deps.gateAt(K.X.e) : 9) : K.X.e.kind === 'K' ? 12 : K.L - (deps.gateAt ? deps.gateAt(K.X.e) : 9)), RING_IN = 2.5; // the HUD counts to where the gate triggers (update0), the yellow ring stands RING_IN past it: stopped on the ring is arrived (playtest 2026-12-10 B1)
    const P = (road, s, d = 0) => { const p = pos(road, s, d); return { x: p[0], z: p[1] }; };
    if (r.kind === 'ring') { const V = viaOf(XT), XG = V || XT, name = V ? `keer om: afrit ${exLabel(V.e)}` : `afrit ${exLabel(T.exit)} ${exName(T.exit)}`, ramp = XG.ramps['afrit' + r.dir], p0 = at(ramp, 0), sg = near(r, p0.x, p0.z, null).s, d = ahead(r, R.s, sg);
      const toX = wrap(r.dir * (XG.s - ringS(r, R.s))); if (d < 0 && toX >= gone() && toX < 700) return { road: r, s: R.s, way: 1, dist: 0, ...P(ramp, -d + 25), next: P(ramp, -d + 45), label: name, lane: RL, to: () => ({ run: 0, road: ramp, s: -d + 45, way: 1, d: 0 }) }; // alongside the uitvoegstrook: keep pointing into it
      return { road: r, s: sg, way: 1, dist: d < -5 ? d + r.L : d, ...P(ramp, 10), next: P(ramp, 55), label: name, lane: RL, to: () => ({ run: (d < -5 ? d + r.L : d) + 4, road: ramp, s: 50, way: 1, d: 0 }) }; }
    // (2027-01-01) the far half of a weefvak, and it is not his afrit: the A10 is still right beside him, so the way is over to it, not down the ramp
    // and up again (whoever was a metre late merging was led off the snelweg at every knooppunt)
    if (r.kind === 'afrit' && r.weave && r.X !== XT && viaOf(XT) !== r.X && r.L - R.s > DIV + 30) { const c = CWAY[r.dir], m = at(r, Math.min(r.L, R.s + 25)), sc = near(c, m.x, m.z, null).s; return { road: r, s: R.s, way: 1, dist: 0, ...P(c, sc, RL), next: P(c, sc + 20, RL), label: 'A10: invoegen', lane: 0, to: () => { const q = at(r, Math.min(r.L, R.s + 30)); return { run: 0, road: c, s: near(c, q.x, q.z, null).s, way: 1, d: RL }; } }; }
    if (r.kind === 'afrit') { const K = r.X.K, sJ = r.X.sJ[r.dir];
      if (r.X === XT || viaOf(XT) === r.X) { const way = (r.X === XT ? goalEnd(K) : r.X.sJ[-r.dir]) > sJ ? 1 : -1; return { road: r, s: r.L, way: 1, dist: r.L - R.s, ...P(K, sJ + way * 22, way * (KLANE + 0.25)), next: P(K, sJ + way * 30, way * (KLANE + 0.25)), label: `${way * r.dir > 0 ? 'rechts' : 'links'}: ${r.X === XT ? exName(T.exit) : 'over de A10, terug'}`, lane: way * r.dir * LANE / 2, slow: 9, to: () => ({ run: r.L - KHW - 3 - R.s, road: K, s: sJ + way * 13, way, d: way * KOUT }) }; }
      const op = r.X.ramps['oprit' + r.dir]; return { road: r, s: r.L, way: 1, dist: r.L - R.s, ...P(op, 14), next: P(op, 26), label: 'rechtdoor: terug de A10 op', lane: LANE / 2, slow: 9, to: () => ({ run: r.L - KHW - 3 - R.s, road: op, s: 14, way: 1, d: 0 }) }; }
    if (r.kind === 'oprit' && r.weave) { const c = CWAY[r.dir], nx = nextOn(r.dir, r.X.s + r.dir * r.Lr, 1)[0]; // a weefvak: stay in it for the next afrit, else over into the right-hand lane early
      if (nx && nx.X === XT) { const af = XT.ramps['afrit' + r.dir]; return { road: r, s: r.L, way: 1, dist: r.L - R.s, ...P(af, 20), next: P(af, 40), label: `weefvak: afrit ${exLabel(T.exit)} ${exName(T.exit)}`, lane: 0, to: () => { const e = at(r, r.L - 6); return { run: r.L - 6 - R.s, road: af, s: near(af, e.x, e.z, null).s + 14, way: 1, d: 0 }; } }; }
      const sM = Math.max(R.s, DIV + 25), m = at(r, Math.min(r.L, sM + 25)), sc = near(c, m.x, m.z, null).s; return { road: r, s: sM, way: 1, dist: sM - R.s, ...P(c, sc, RL), next: P(c, sc + 20, RL), label: 'A10: invoegen', lane: 0, to: () => { const q = at(r, Math.min(r.L, sM + 48)); return { run: sM - R.s, road: c, s: near(c, q.x, q.z, null).s, way: 1, d: RL }; } }; }
    if (r.kind === 'oprit') { const c = CWAY[r.dir], e = at(r, r.L), sc = near(c, e.x, e.z, null).s; return { road: r, s: r.L, way: 1, dist: r.L - R.s, ...P(c, sc + 30, CHW - 2.5 - LANE / 2), next: P(c, sc + 50, CHW - 2.5 - LANE / 2), label: 'A10', lane: 0, to: () => { const s0 = Math.max(R.s + 4, r.L - 75), q = at(r, Math.min(r.L, s0 + 50)); return { run: s0 - R.s, road: c, s: near(c, q.x, q.z, null).s + Math.max(0, s0 + 50 - r.L), way: 1, d: RL }; } }; }
    // a crossing road: on to the gate if this is the one, else to the oprit that goes the right way round
    const X = r.X;
    if (X === XT) { const sg = goalEnd(r), way = sg > R.s ? 1 : -1, sr = X === A5X || (X === A4X && a4Key(T) === X.e.gate) ? Math.max(0.5, sg - RING_IN) : X.e.kind === 'K' ? sg : Math.min(r.L - 0.5, sg + RING_IN); return { road: r, s: sg, way, dist: Math.abs(sg - R.s), ...P(r, sr, way * (KLANE + 0.25)), next: P(r, sr, way * (KLANE + 0.25)), label: X === A4X ? { haag: 'Den Kaas', air: 'Schiptagat', villa: 'A9 Badkaasdorp' }[a4Key(T)] || exName(T.exit) : exName(T.exit), lane: X === A4X && way < 0 && sg > r.split - 9 ? -(KHW + 1.5) : way * (KLANE / 2 + 0.25 + KLANE), goal: true }; }
    const dir = crossDir(X, T), sJ = X.sJ[dir], way = sJ > R.s ? 1 : -1, op = X.ramps['oprit' + dir];
    return { road: r, s: sJ - way * 5, way, dist: Math.abs(sJ - R.s), ...P(op, 12), next: P(op, 24), label: `oprit A10 → ${nextOn(dir, X.s + dir * RAMP, 1).map((q) => `${exLabel(q.X.e)} ${exName(q.X.e)}`)[0] || ''}`, lane: way * (KLANE / 2 + 0.25 + KLANE), slow: 9, to: () => { const q = at(op, 14), right = near(r, q.x, q.z, null).d * way > 0; return { run: Math.abs(sJ - R.s) - 12, road: op, s: 14, way: 1, d: 0, lane: way * (right ? KOUT : KIN) }; } };
  }
  // (2026-12-08) the route guide's ground arrows (js/routeguide.js): points along the way to go from the van, on the road's own height.
  // (2026-12-25, Tristan: "make the arrows respect the lanes of the road") They stay in the lane the van is in and only move over when it
  // is time (HOLD metres before the turn), one lane at a time; through a turn they follow a bend into one lane of the next road and go on
  // in it. The points lie at whole steps from the turn, so they stand still on the road while the van drives over them.
  function path(step = 6, max = 110) {
    const g = guide0(); if (!g || !R.cur) return null; const r = R.cur, way = g.way || 1, to = g.to ? g.to() : null, run = to ? Math.max(0, to.run) : Math.max(0, g.dist), want = to && to.lane != null ? to.lane : g.lane != null ? g.lane : R.d;
    // beside the lane he has to be in (the uitvoegstrook, or merging from the oprit): the arrows lie along that lane and the way over to it is
    // short. A bend drawn afresh from the van every step never got there: whoever followed the first arrows drove past his afrit (2026-12-27)
    const flow = to && to.run <= 0 && !R.aimCar && ((r.kind === 'ring' && to.road.kind === 'afrit') || ((r.kind === 'oprit' || r.kind === 'afrit') && to.road.kind === 'ring')) ? to.road : null;
    if (flow) { const here = pos(r, R.s, R.d), q = near(flow, here[0], here[1], null), over = r.kind === 'ring' ? 26 : 30, k0 = step - (((q.s % step) + step) % step), out = []; for (let t = k0; t <= max; t += step) { const s = q.s + t; if (!flow.closed && s > flow.L - 1) break; out.push(pos(flow, s, q.d + (to.d - q.d) * ss((t + 6) / over))); } if (out.length > 3) return A.on ? out.map(([x, z, y]) => [...wOf(x, z), y]) : out; }
    const LANES = r.kind === 'ring' ? [RL, RL - LANE, RL - 2 * LANE] : r.kind === 'cross' ? [way * KOUT, way * KIN] : r.kind === 'afrit' ? [0] : [want]; if (g.road === r && R.aimCar) LANES.push(want);
    let own = LANES[0]; for (const l of LANES) if (Math.abs(l - R.d) < Math.abs(own - R.d)) own = l;
    const af = r.kind === 'afrit', hold = r.kind === 'ring' ? (R.aimCar ? 90 : 500) : 150, from = af ? run - 46 : Math.max(8, run - hold), over = af ? 24 : Math.max(1, Math.min(run - from, 45 * Math.abs(want - own) / LANE)), V = []; // (an afrit: into the lane of its opstelvak where that opens)
    const Ln = (t) => own + (want - own) * ss((t - from) / over), dev = R.d - Ln(0), n = Math.max(1, Math.ceil(Math.min(run, max) / 5)); for (let i = 0; i <= n; i++) { const t = Math.min(run, max) * i / n, k = ss(t / 22), p = pos(r, R.s + way * t, Ln(t) + dev * (1 - k)); V.push([p[0], p[1], p[2], run - t]); }
    if (to && run < max) { const a = at(r, R.s + way * run), b = at(to.road, to.s), [x0, z0, y0] = V[V.length - 1], [x1, z1, y1] = pos(to.road, to.s, to.d), d = Math.hypot(x1 - x0, z1 - z0), h = d * 0.39, m = Math.max(3, Math.ceil(d / 3)), h0 = (a.tx * b.tz - a.tz * b.tx) * way * to.way < -0.5 ? h * 1.5 : h /* a left turn goes wide, round the cars waiting at the line */, c = [x0 + a.tx * way * h0, z0 + a.tz * way * h0, x1 - b.tx * to.way * h, z1 - b.tz * to.way * h];
      for (let i = 1; i <= m; i++) { const t = i / m, u = 1 - t, A = u * u * u, B = 3 * u * u * t, C2 = 3 * u * t * t, E = t * t * t; V.push([A * x0 + B * c[0] + C2 * c[2] + E * x1, A * z0 + B * c[1] + C2 * c[3] + E * z1, y0 + (y1 - y0) * t, -d * t]); } // the bend, or the lane change
      for (let t = 5; run + d + t <= max + 5; t += 5) { const q = to.s + to.way * t; if (!to.road.closed && (q < 0 || q > to.road.L)) break; const p = pos(to.road, q, to.d); V.push([p[0], p[1], p[2], -d - t]); } }
    const out = []; let k = Math.floor(run / step) * step; for (let i = 1; i < V.length; i++) { const a = V[i - 1], b = V[i]; while (k <= a[3] && k > b[3]) { const t = (a[3] - k) / (a[3] - b[3]); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]); k -= step; } }
    return A.on ? out.map(([x, z, y]) => [...wOf(x, z), y]) : out;
  }
  const shorter = (A, B2) => (wrap(B2.s - A.s) <= C.L / 2 ? 1 : -1);
  // (2027-01-01) towards the A10 the motorway ends in a sharp turn: the limit comes down before it, and the HUD says so in time
  const limitAt = (r, g) => { const to = g && g.slow ? g.dist : 1e9; return to < 110 ? 50 : to < 220 ? 70 : R.s < 130 ? 50 : R.s < (r.X === A4X ? 620 : 420) ? 70 : 100; };
  const bend = (g) => (g && g.slow && g.dist < 220 ? ' <b style="color:#ffb02a">⚠ scherpe bocht</b>' : '');
  // what the HUD says
  function hud() {
    if (!R.cur) return ''; const r = R.cur, fmt = (d) => (d > 950 ? `${(d / 1000).toFixed(1).replace('.', ',')} km` : `${d < 9.5 ? Math.max(0, Math.ceil(d)) : Math.round(d / 10) * 10} m`), tag = (e) => (e.kind === 'K' ? `<span class="an">${e.hw}</span>` : `<span class="an" style="background:#14499a">${e.id}</span>`), g = guide();
    if (r.kind === 'ring') { // (2026-12-27) the next exits one under the other: number, where it leads, how far. Your own is yellow and always there. A tap opens the map (js/rijkaart.js)
      const all = nextOn(r.dir, ringS(r, R.s), 99).filter((q) => q.d >= gone()) /* (past the uitvoegstrook it is gone) */, T = R.aimCar ? null : R.aimT || R.trip, mine = T && all.find((q) => q.X.e === T.exit), nx = all.slice(0, 3), far = mine && !nx.includes(mine); if (far) nx[2] = mine; const V = T ? viaOf(XTOf(T)) : null; // (js/kaping.js: none while the sat-nav is on the truck)
      return `<span class="an">A10</span> <b>${A10_MAX}</b><div class="xs">${nx.map((q) => { const e = q.X.e, L = (deps.leads && deps.leads(e)) || { name: exName(e), open: true }; const d = q === mine ? toAfrit(T) : q.d - q.X.ramps['afrit' + r.dir].Lr; return `<div class="${q === mine || q.X === V ? 'me' : ''}${q === mine && far ? ' far' : ''}${L.open ? '' : ' shut'}">${tag(e)}<i>${q.X === V ? 'keer hier om' : `${L.name}${L.open ? '' : ' · dicht'}`}</i><b>${d < 6 ? 'nu ↗' : fmt(d)}</b></div>`; }).join('')}</div>`; }
    if (r.kind === 'cross') return `${r.X.e.kind === 'K' ? `<span class="an">${r.X.e.hw}</span> · <b>${r.X === A4X || r.X === A5X ? limitAt(r, g) : 80}</b>${bend(g)}` : `${tag(r.X.e)} ${r.X.e.street} · <b>${r.X.e.road && R.s > r.L - 250 ? 50 : 80}</b>${bend(g)}`} · ${g ? `${g.label} ${fmt(g.dist)}` : ''}`;
    return `${r.name}${r.kind === 'afrit' ? ' · <b>50</b>' : ''} · ${g ? g.label : ''}`;
  }
  const tripM = (T) => ({ ring: T.units * SC, road: (EXITS.find((q) => q.e === T.from).K.L - 70) + (EXITS.find((q) => q.e === T.exit).K.L - 70) });
  // ---- the anchor (2026-12-09, js/naad.js): the whole network can be laid down elsewhere in the world, turned and moved as one, so
  // that a stadsroute's gate meets the street of its quarter. Everything inside keeps working in the network's own coordinates.
  const A = { on: false, x: 0, z: 0, d: 0, c: 1, s: 0 };
  function setAnchor(a) { if (!a) { A.on = false; A.x = A.z = A.d = A.s = 0; A.c = 1; } else { A.on = true; A.x = a.x; A.z = a.z; A.d = a.d; A.c = Math.cos(a.d); A.s = Math.sin(a.d); } root.position.set(A.x, 0, A.z); root.rotation.set(0, A.d, 0); const au = root.matrixWorldAutoUpdate; root.matrixWorldAutoUpdate = true; root.updateMatrix(); root.updateMatrixWorld(true); root.matrixWorldAutoUpdate = au; } // (a hidden root is parked, js/fastmatrix.js: its world matrix would not follow)
  const wOf = (x, z) => (A.on ? [A.x + A.c * x + A.s * z, A.z - A.s * x + A.c * z] : [x, z]);
  const lOf = (x, z) => { if (!A.on) return [x, z]; const dx = x - A.x, dz = z - A.z; return [A.c * dx - A.s * dz, A.s * dx + A.c * dz]; };
  const anchorFor = (g, px, pz, ph) => { const d = ph - g.h, c = Math.cos(d), s = Math.sin(d); return { x: px - (c * g.x + s * g.z), z: pz - (-s * g.x + c * g.z), d }; }; // gate g lands on world point (px, pz), heading ph
  function boxW() { const b = root.userData.box; if (!A.on) return b; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of [[b.x0, b.z0], [b.x1, b.z0], [b.x0, b.z1], [b.x1, b.z1]]) { const [wx, wz] = wOf(x, z); x0 = Math.min(x0, wx); x1 = Math.max(x1, wx); z0 = Math.min(z0, wz); z1 = Math.max(z1, wz); } return { x0, x1, z0, z1 }; }
  const gateOf = (e) => GATES.find((g) => g.e === e || g.key === e) || null;
  const afritS = (r, X) => { const ramp = X.ramps['afrit' + r.dir]; if (!ramp) return null; const p0 = at(ramp, 0); return near(r, p0.x, p0.z, null).s; }; // where an exit's afrit leaves this carriageway (js/kaping.js)
  const verge = (r, s, m = 20) => { const sr = ringS(r, s); return RAILS[r.dir].some(([a, b]) => sr > a + m && sr < b - m); }; // plain verge behind the vangrail here, no op- or afrit alongside
  return { takeOut, callBack, idle, A10_MAX, wayAt, verge, cars, ahead, ringS, nextOn, afritS, place: setCar, setAnchor, anchorFor, wOf, lOf, boxW, GATES, gateOf, gateDist, A4X, A5X, a4Key, preview, get anchor() { return A.on ? A : null; }, sights: SIGHT_AT, viaOf: (e) => { const V = viaOf(EXITS.find((q) => q.e === e)); return V && V.e; }, toAfrit, crossDir: (e, T) => crossDir(EXITS.find((q) => q.e === e), T), start, stop, update, guide, path, hud, groundAt, tripM, light: () => lightOf(R.clock || 0), get on() { return R.on; }, get state() { return R; }, root, roads, EXITS, CWAY, at, pos, near, laneD };
}
