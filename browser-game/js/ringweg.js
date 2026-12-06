// De Ringweg A10 (Tristan 2026-12-07: "make the ringroad a whole road that you can take, take exits etc. corners left and right
// exactly how the map is showing this, so technically you could drive around the ring"). The whole A10 in 3D, laid along the
// map's own A10 curve (js/kaasgeo.js HIGHWAYS[0], RING_EXITS), at SC metres per map unit, far from everything else in the world.
//   - two carriageways of three lanes, a middenberm with a rail, vluchtstroken, guard rails, lamp masts
//   - at every exit on the map, on both carriageways: a uitvoegstrook that leaves on the right and ends at the afrit, an
//     invoegstrook back on after it, a blue gantry 500 m before, the number on the puntstuk
//   - the city on both sides, coloured by the district it passes (the river De Kaas where the ring crosses it), stubs of the
//     motorways that leave at the knooppunten
//   - traffic in every lane; the van stays on the tarmac (the rails push it back)
// js/rit.js drives it: start() puts the van on the oprit of an exit, update() returns the exit the van took (or null).
// Positions along the road are (s, l): s metres along the ring clockwise, l metres right of the clockwise direction
// (the clockwise carriageway is l > 0, the inner side; the other way round is l < 0).
import * as G from './kaasgeo.js';
import { PAL } from './mapstyle.js';

export const SC = 3; // metres per map unit: the ring is ~10 km round
const OX = -32000, OZ = 18000; // where map (0, 0) lies in the world
const LANE = 3.5, MED = 1.3, EDGE = MED + 3 * LANE, HW = EDGE + 2.8; // middenberm half width, outer lane edge, road half width (with vluchtstrook)
const SLIP_IN = 300, SLIP_OUT = 260, SLIP_OFF = 30; // uitvoegstrook length, invoegstrook length, how far out an afrit ends
const ss = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const toW = ([x, y]) => [OX + x * SC, OZ + y * SC];
const toMap = (x, z) => [(x - OX) / SC, (z - OZ) / SC];

export function createRingweg(deps) {
  const { THREE, scene } = deps;
  // ---- the centreline: a smooth closed curve through the map's A10 corners, sampled every STEP metres
  const STEP = 4;
  const curve = new THREE.CatmullRomCurve3(G.HIGHWAYS[0].pts.map((p) => { const [x, z] = toW(p); return new THREE.Vector3(x, 0, z); }), true, 'centripetal');
  const LEN = curve.getLength(), N = Math.round(LEN / STEP), D = LEN / N;
  const PX = new Float32Array(N), PZ = new Float32Array(N), TX = new Float32Array(N), TZ = new Float32Array(N);
  curve.getSpacedPoints(N).slice(0, N).forEach((p, i) => { PX[i] = p.x; PZ[i] = p.z; });
  for (let i = 0; i < N; i++) { const a = (i + N - 1) % N, b = (i + 1) % N, dx = PX[b] - PX[a], dz = PZ[b] - PZ[a], l = Math.hypot(dx, dz) || 1; TX[i] = dx / l; TZ[i] = dz / l; }
  const wrap = (s) => ((s % LEN) + LEN) % LEN;
  function at(s) { // centre, tangent and right normal at s (interpolated)
    const f = wrap(s) / D, i = Math.floor(f) % N, j = (i + 1) % N, u = f - Math.floor(f);
    const x = PX[i] + (PX[j] - PX[i]) * u, z = PZ[i] + (PZ[j] - PZ[i]) * u; let tx = TX[i] + (TX[j] - TX[i]) * u, tz = TZ[i] + (TZ[j] - TZ[i]) * u; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
    return { x, z, tx, tz, rx: -tz, rz: tx };
  }
  const pos = (s, l) => { const a = at(s); return [a.x + a.rx * l, a.z + a.rz * l]; };
  // nearest (s, l) of a world point; hint: the sample to search around
  function locate(x, z, hint) {
    let best = 1e18, bi = 0; const lo = hint == null ? 0 : hint - 60, hi = hint == null ? N : hint + 60;
    for (let k = lo; k < hi; k++) { const i = ((k % N) + N) % N, d = (PX[i] - x) ** 2 + (PZ[i] - z) ** 2; if (d < best) { best = d; bi = i; } }
    if (hint != null && best > 2500) return locate(x, z, null); // moved far (a teleport, a fade): search the whole ring
    // refine on the segment either side
    let bs = bi * D, bl = 0, bq = 1e18;
    for (const j of [bi - 1, bi]) { const i0 = ((j % N) + N) % N, i1 = (i0 + 1) % N, ax = PX[i0], az = PZ[i0], dx = PX[i1] - ax, dz = PZ[i1] - az, ll = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / ll)), qx = ax + dx * t, qz = az + dz * t, q = (x - qx) ** 2 + (z - qz) ** 2;
      if (q < bq) { bq = q; bs = (i0 + t) * D; const a = at(bs); bl = (x - qx) * a.rx + (z - qz) * a.rz; } }
    return { s: wrap(bs), l: bl, i: bi };
  }

  // ---- the exits: where each map exit lies along the curve, on both carriageways
  const EXITS = G.RING_EXITS.map((e) => { const [x, z] = toW(e.at); return { e, s: locate(x, z).s }; });
  // a slip road: dir +1 runs clockwise (right side is l > 0), -1 the other way (right side is l < 0).
  // 'out' (uitvoegstrook) runs from SLIP_IN before the exit to the exit; 'in' (invoegstrook) from the exit on for SLIP_OUT.
  const SLIPS = [];
  for (const X of EXITS) for (const dir of [1, -1]) {
    SLIPS.push({ X, dir, kind: 'out', s0: X.s - dir * SLIP_IN, s1: X.s });
    SLIPS.push({ X, dir, kind: 'in', s0: X.s, s1: X.s + dir * SLIP_OUT });
  }
  // progress u (0..1) along a slip at s, or -1 when s is not on it
  const slipU = (q, s) => { const len = Math.abs(q.s1 - q.s0); let d = q.dir > 0 ? wrap(s - q.s0) : wrap(q.s0 - s); return d <= len ? d / len : -1; };
  // the slip's lane centre, as |l|: a parallel lane along the road first, then a long S out to the afrit (or the reverse)
  const slipL = (q, u) => { const k = q.kind === 'out' ? ss((u - 0.45) / 0.55) : 1 - ss(u / 0.55); return EDGE + LANE / 2 + 0.6 + k * SLIP_OFF; };

  // ---- build it
  const root = new THREE.Group(); root.visible = false; scene.add(root);
  const lam = (o) => deps.lam(o);
  // the tarmac texture across the road: lanes, dashes 3 m on 9 m off, edge lines, the middenberm
  const TEX_W = 512, texV = 12;
  const roadTex = (() => { const cv = document.createElement('canvas'); cv.width = TEX_W; cv.height = 64; const g = cv.getContext('2d'), X = (l) => (l + HW) / (2 * HW) * TEX_W;
    g.fillStyle = '#4c4e52'; g.fillRect(0, 0, TEX_W, 64);
    g.fillStyle = '#5a5a58'; g.fillRect(X(-MED), 0, X(MED) - X(-MED), 64); // the middenberm
    for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},.05)`; g.fillRect(Math.random() * TEX_W, Math.random() * 64, 2, 2); }
    g.fillStyle = '#f2f0e8'; const line = (l, w = 0.15) => g.fillRect(X(l - w), 0, Math.max(1, X(l + w) - X(l - w)), 64), dash = (l) => g.fillRect(X(l - 0.08), 0, Math.max(1, X(l + 0.08) - X(l - 0.08)), 16);
    for (const s of [1, -1]) { line(s * (MED + 0.3)); line(s * EDGE); for (let k = 1; k < 3; k++) dash(s * (MED + k * LANE)); }
    const t = new THREE.CanvasTexture(cv); t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace; return t; })();
  // a ribbon along the curve from s0 to s1 (s1 > s0, may pass LEN), lateral edges l0(s), l1(s), at height y
  function ribbon(s0, s1, l0, l1, y = 0, uv = false) {
    const n = Math.max(2, Math.ceil((s1 - s0) / STEP)), pos = [], uvs = [], idx = [];
    for (let k = 0; k <= n; k++) { const s = s0 + (s1 - s0) * k / n, a = at(s), A = l0(s), B = l1(s);
      pos.push(a.x + a.rx * A, y, a.z + a.rz * A, a.x + a.rx * B, y, a.z + a.rz * B); uvs.push(0, s / texV, 1, s / texV);
      if (k) { const b = (k - 1) * 2; if (B > A) idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); else idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); } } // facing up whichever way the edges run
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (uv) geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); geo.setIndex(idx); geo.computeVertexNormals(); return geo;
  }
  const merge = (geos) => { // a plain merge (positions, normals, uvs when all have them)
    let nv = 0, ni = 0; const hasUV = geos.every((g) => g.attributes.uv); for (const g of geos) { nv += g.attributes.position.count; ni += g.index.count; }
    const P = new Float32Array(nv * 3), Nn = new Float32Array(nv * 3), U = hasUV ? new Float32Array(nv * 2) : null, I = new Uint32Array(ni); let ov = 0, oi = 0;
    for (const g of geos) { P.set(g.attributes.position.array, ov * 3); Nn.set(g.attributes.normal.array, ov * 3); if (U) U.set(g.attributes.uv.array, ov * 2); const ix = g.index.array; for (let k = 0; k < ix.length; k++) I[oi + k] = ix[k] + ov; ov += g.attributes.position.count; oi += ix.length; g.dispose(); }
    const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.BufferAttribute(Nn, 3)); if (U) out.setAttribute('uv', new THREE.BufferAttribute(U, 2)); out.setIndex(new THREE.BufferAttribute(I, 1)); return out; };
  // the main road
  { const m = new THREE.Mesh(ribbon(0, LEN, () => -HW, () => HW, 0.03, true), lam({ map: roadTex })); m.receiveShadow = true; root.add(m); }
  // the slip roads (one mesh), with a white edge line on each side
  { const tar = [], lines = [];
    for (const q of SLIPS) { const a = Math.min(q.s0, q.s1), b = Math.max(q.s0, q.s1), len = b - a, u = (s) => (q.dir > 0 ? (s - q.s0) : (q.s0 - s)) / len, L = (s) => q.dir * slipL(q, Math.max(0, Math.min(1, u(s))));
      tar.push(ribbon(a, b, (s) => L(s) - q.dir * 2.6, (s) => L(s) + q.dir * 2.6, 0.025));
      for (const e of [-2.1, 2.1]) lines.push(ribbon(a, b, (s) => L(s) + q.dir * (e - 0.08), (s) => L(s) + q.dir * (e + 0.08), 0.045)); }
    root.add(new THREE.Mesh(merge(tar), lam({ color: 0x4c4e52 }))); root.add(new THREE.Mesh(merge(lines), lam({ color: 0xf2f0e8 }))); }
  // the rails: the middenberm (both sides) and the outer edges, interrupted where a slip road leaves or joins
  { const geos = [], wall = (s0, s1, l) => { const n = Math.max(2, Math.ceil((s1 - s0) / STEP)), P = [], I = []; for (let k = 0; k <= n; k++) { const s = s0 + (s1 - s0) * k / n, a = at(s), x = a.x + a.rx * l, z = a.z + a.rz * l; P.push(x, 0.35, z, x, 0.78, z); if (k) { const b = (k - 1) * 2; I.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); geos.push(g); };
    wall(0, LEN, 0.25); wall(0, LEN, -0.25);
    for (const dir of [1, -1]) { const gaps = SLIPS.filter((q) => q.dir === dir).map((q) => [Math.min(q.s0, q.s1), Math.max(q.s0, q.s1)]).sort((a, b) => a[0] - b[0]); let s = 0;
      for (const [a, b] of gaps) { if (a > s + 8) wall(s, a, dir * (HW - 0.3)); s = Math.max(s, b); } if (s < LEN - 8) wall(s, LEN, dir * (HW - 0.3)); }
    root.add(new THREE.Mesh(merge(geos), lam({ color: 0xb8bcc2, side: THREE.DoubleSide }))); }
  // lamp masts in the middenberm, one arm over each carriageway
  { const K = deps.kit(); K.cyl(0.1, 0.16, 11, 0x8a8e94, 0, 5.5, 0, 8); K.box(0.16, 0.1, 6.4, 0x8a8e94, 0, 10.9, 0); for (const s of [1, -1]) K.box(0.5, 0.12, 0.9, 0xfff4d0, 0, 10.95, s * 3.3);
    const proto = K.build(), n = Math.floor(LEN / 55), inst = new THREE.InstancedMesh(proto.geometry, proto.material, n), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    for (let k = 0; k < n; k++) { const a = at(k * 55); q4.setFromAxisAngle(up, Math.atan2(a.rx, a.rz)); m4.compose(new THREE.Vector3(a.x, 0, a.z), q4, new THREE.Vector3(1, 1, 1)); inst.setMatrixAt(k, m4); }
    inst.frustumCulled = false; root.add(inst); }
  // the city beside the ring: ground tiles in the district's colour, houses with its roofs, water where the river crosses
  { const tiles = [], houses = [], rnd = (() => { let s = 1987; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();
    const hex = (c) => new THREE.Color(c), key = (mx, my) => { const r = G.regionOf(mx, my); return r === 'start' && G.PIJP && G.inPoly(mx, my, G.PIJP.poly) ? 'pijp' : r; };
    const ground = { ...PAL.ground, water: PAL.water };
    for (let s = 0; s < LEN; s += 30) for (const side of [1, -1]) for (let l = HW + 32; l < 260; l += 30) { const [x, z] = pos(s, side * l), [mx, my] = toMap(x, z), r = key(mx, my); tiles.push([x, z, hex(ground[r] || PAL.land)]);
      if (r === 'water' || l < HW + 40) continue; if (EXITS.some((X) => Math.abs(wrap(s - X.s + LEN / 2) - LEN / 2) < SLIP_IN + 20) && l < 90) continue;
      const P = PAL.roofs[r] || PAL.roofs.start, h = r === 'abd' ? 8 + rnd() * 6 : r === 'nosh' ? 6 + rnd() * 5 : r === 'para' ? 5 + rnd() * 4 : 10 + rnd() * 9, w = r === 'abd' ? 24 : r === 'nosh' ? 10 : 14;
      if (rnd() < (r === 'nosh' ? 0.55 : 0.85)) houses.push([x + (rnd() - 0.5) * 8, z + (rnd() - 0.5) * 8, w * (0.7 + rnd() * 0.6), h, w * (0.7 + rnd() * 0.6), hex(P[Math.floor(rnd() * P.length)])]); }
    const t = new THREE.InstancedMesh(new THREE.PlaneGeometry(31, 31).rotateX(-Math.PI / 2), lam({ color: 0xffffff }), tiles.length), m4 = new THREE.Matrix4();
    tiles.forEach(([x, z, c], i) => { m4.makeTranslation(x, 0.005, z); t.setMatrixAt(i, m4); t.setColorAt(i, c); }); t.frustumCulled = false; t.receiveShadow = true; root.add(t);
    const hb = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), lam({ color: 0xffffff }), houses.length);
    houses.forEach(([x, z, w, h, d, c], i) => { m4.compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion(), new THREE.Vector3(w, h, d)); hb.setMatrixAt(i, m4); hb.setColorAt(i, c); }); hb.frustumCulled = false; hb.castShadow = true; root.add(hb);
    // the grass verge under and beside the road
    const verge = new THREE.Mesh(ribbon(0, LEN, () => -(HW + 16), () => HW + 16, 0.0), lam({ color: 0x6f8f52 })); verge.receiveShadow = true; root.add(verge);
    const xs = PX.reduce((a, v) => [Math.min(a[0], v), Math.max(a[1], v)], [1e9, -1e9]), zs = PZ.reduce((a, v) => [Math.min(a[0], v), Math.max(a[1], v)], [1e9, -1e9]);
    const base = new THREE.Mesh(new THREE.PlaneGeometry(xs[1] - xs[0] + 1200, zs[1] - zs[0] + 1200).rotateX(-Math.PI / 2), lam({ color: hex(PAL.ground.start) })); base.position.set((xs[0] + xs[1]) / 2, -0.02, (zs[0] + zs[1]) / 2); root.add(base);
    root.userData.box = { x0: xs[0] - 400, x1: xs[1] + 400, z0: zs[0] - 400, z1: zs[1] + 400 };
    // trees along the verges
    const tr = [], K = deps.kit(); K.cyl(0.18, 0.26, 3, 0x5e4a36, 0, 1.5, 0, 6); K.geo(new THREE.SphereGeometry(2.4, 7, 5), 0x5f8a3c, 0, 5, 0); const tp = K.build();
    for (let s = 6; s < LEN; s += 17) for (const side of [1, -1]) { if (EXITS.some((X) => Math.abs(wrap(s - X.s + LEN / 2) - LEN / 2) < SLIP_IN + 40)) continue; if (rnd() < 0.3) continue; const [x, z] = pos(s, side * (HW + 6 + rnd() * 6)), [mx, my] = toMap(x, z); if (G.regionOf(mx, my) === 'water') continue; tr.push([x, z, 0.8 + rnd() * 0.5]); }
    const ti = new THREE.InstancedMesh(tp.geometry, tp.material, tr.length); tr.forEach(([x, z, k], i) => { m4.compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion(), new THREE.Vector3(k, k, k)); ti.setMatrixAt(i, m4); }); ti.frustumCulled = false; root.add(ti);
  }
  // the motorways that leave at the knooppunten: the first few hundred metres, as on the map
  { const geos = []; for (const h of G.HIGHWAYS.slice(1)) { if (!h.pts.some(([x, y]) => x > -50 && x < G.W + 50)) continue; const pts = h.pts.map(toW); let acc = 0;
      for (let i = 1; i < pts.length && acc < 700; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], l = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / l, nz = (bx - ax) / l, w = 11; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([ax + nx * w, 0.02, az + nz * w, ax - nx * w, 0.02, az - nz * w, bx + nx * w, 0.02, bz + nz * w, bx - nx * w, 0.02, bz - nz * w], 3)); g.setIndex([0, 2, 1, 1, 2, 3]); g.computeVertexNormals(); geos.push(g); acc += l; } }
    if (geos.length) root.add(new THREE.Mesh(merge(geos), lam({ color: 0x4c4e52 }))); }
  // the signs: a gantry 500 m before every exit, the number on the puntstuk
  const label = (X) => (X.e.kind === 'K' ? [X.e.hw, X.e.name.replace('Knooppunt ', 'Kp. '), X.e.dest ? '' : ''] : [X.e.id, X.e.to || X.e.name, '']);
  { const K = deps.kit();
    for (const X of EXITS) for (const dir of [1, -1]) {
      const sg = X.s - dir * 520, a = at(sg), fx = -a.tx * dir, fz = -a.tz * dir, ry = Math.atan2(fx, fz), side = dir; // the board faces the oncoming traffic on its carriageway
      const lc = side * (MED + LANE * 1.5), [cx, cz] = pos(sg, lc), legs = [side * (MED + 0.4), side * (HW - 0.2)];
      for (const l of legs) { const [x, z] = pos(sg, l); K.box(0.4, 7.4, 0.4, 0x9a9ea6, x, 3.7, z); }
      { const [x, z] = pos(sg, side * (MED + HW) / 2); K.box(0.3, 0.3, HW - MED, 0x9a9ea6, x, 7.2, z, Math.atan2(a.rx, a.rz)); }
      const [t1, t2] = label(X), tex = deps.signTex([{ t: `${X.e.kind === 'K' ? '' : 'afrit '}${t1}`, size: 40, color: X.e.kind === 'K' ? '#ff6a7a' : '#ffe14a' }, { t: t2, size: 34, color: '#ffffff' }, { t: '500 m ↗', size: 28, color: '#ffffff' }], '#14499a', '#ffffff', 384, 192);
      const board = new THREE.Mesh(new THREE.PlaneGeometry(6, 3), lam({ map: tex, emissive: 0x0a2040 })), [bx, bz] = pos(sg, side * (EDGE - LANE)); board.position.set(bx, 6.2, bz); board.rotation.y = ry; root.add(board);
      // the number on the puntstuk where the afrit splits off
      const sp = X.s - dir * 30, ap = at(sp), [px, pz] = pos(sp, side * (EDGE + 4.2)), nt = deps.signTex([{ t: X.e.kind === 'K' ? X.e.hw : X.e.id, size: 70, color: '#ffffff' }], X.e.kind === 'K' ? '#c8102e' : '#14499a', '#ffffff', 192, 128);
      const num = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.2), lam({ map: nt })); num.position.set(px, 1.6, pz); num.rotation.y = Math.atan2(-ap.tx * dir, -ap.tz * dir); root.add(num); K.box(0.12, 1.1, 0.12, 0x8a8e94, px, 0.55, pz);
    }
    const m = K.build(); if (m) root.add(m); }

  // ---- traffic: cars that keep their lane and speed, placed round the van, recycled when far behind or ahead
  const cars = [];
  for (let i = 0; i < 26; i++) { const g = deps.makeCar ? deps.makeCar({}) : new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.5, 1.8), lam({ color: 0x8899aa })); root.add(g); cars.push({ g, half: (g.userData && g.userData.half) || 2.2, dir: i % 2 ? 1 : -1, lane: i % 3, s: 0, v: 24 + (i % 4) * 3, vv: 0 }); }
  const laneL = (c) => c.dir * (MED + LANE / 2 + c.lane * LANE);
  function placeCar(c, s) { c.s = wrap(s); c.vv = c.v; const [x, z] = pos(c.s, laneL(c)), a = at(c.s); c.g.position.set(x, 0, z); c.g.rotation.y = Math.atan2(-a.tz * c.dir, a.tx * c.dir); }

  // ---- driving
  const R = { on: false, dir: 1, i: null, side: 1, last: null, exitT: 0, target: null };
  function start(o) { // o: { from: RING_EXITS entry, dir, target }
    const X = EXITS.find((q) => q.e === o.from) || EXITS[0]; R.on = true; R.dir = o.dir || 1; R.target = o.target || null; root.visible = true;
    const q = SLIPS.find((p) => p.X === X && p.dir === R.dir && p.kind === 'in'), s = q.s0 + R.dir * 30, [x, z] = pos(s, R.dir * slipL(q, 30 / SLIP_OUT)), a = at(s);
    R.i = null; R.side = R.dir; R.exitT = 0;
    cars.forEach((c, k) => placeCar(c, s + c.dir * R.dir * (60 + k * 37)));
    return { x, z, h: Math.atan2(a.tx * R.dir, a.tz * R.dir), box: root.userData.box };
  }
  function stop() { R.on = false; root.visible = false; }
  // after the vehicle moved: keep it on the tarmac, run the traffic, and say which exit it took
  function update(dt, B, hooks = {}) {
    if (!R.on) return null;
    const L = locate(B.x, B.z, R.i); R.i = L.i;
    // which side of the middenberm the van is on (it cannot cross it: the rail)
    if (Math.abs(L.l) > MED + 0.5) R.side = Math.sign(L.l);
    const dirHere = R.side; // the carriageway the van is on (+1 clockwise)
    // where may it be: the road, or a slip road on its own side
    let lo = R.side > 0 ? MED + 1.1 : -(HW - 1.0), hi = R.side > 0 ? HW - 1.0 : -(MED + 1.1), slip = null, su = -1;
    for (const q of SLIPS) { if (q.dir !== dirHere) continue; const u = slipU(q, L.s); if (u < 0) continue;
      const c = q.dir * slipL(q, u), a2 = c - 2.2, b2 = c + 2.2;
      if (Math.abs(c) - EDGE < 6) { lo = Math.min(lo, a2); hi = Math.max(hi, b2); if (Math.abs(L.l - c) < 2.6) { slip = q; su = u; } }
      else { const dSlip = Math.abs(L.l - c), dMain = L.l < lo ? lo - L.l : L.l > hi ? L.l - hi : 0; if (dSlip < dMain) { lo = a2; hi = b2; slip = q; su = u; } }
      if (slip) break; }
    if (L.l < lo || L.l > hi) { // the rail: back onto the tarmac, with a scrape
      const l2 = Math.max(lo, Math.min(hi, L.l)), [x, z] = pos(L.s, l2); B.x = x; B.z = z; const sp = Math.abs(B.v); if (sp > 6 && hooks.scrape) hooks.scrape(sp); B.v *= 0.985; }
    // traffic
    const vanTravel = (s) => (dirHere > 0 ? wrap(s - L.s + LEN / 2) - LEN / 2 : -(wrap(s - L.s + LEN / 2) - LEN / 2)); // + ahead of the van, along its carriageway
    for (const c of cars) {
      const rel = c.dir * (wrap(c.s - L.s + LEN / 2) - LEN / 2); // + ahead of the van in the car's own direction
      let want = c.v;
      if (c.dir === dirHere) { const ahead = rel < 0 ? -rel : null; const vl = L.l; if (Math.abs(vl - laneL(c)) < 2.2 && rel < 0 && -rel < c.half + 2.6 + 12 + c.vv) want = Math.min(want, Math.max(0, B.v - 1)); void ahead; }
      for (const o of cars) if (o !== c && o.dir === c.dir && o.lane === c.lane) { const d = c.dir * (wrap(o.s - c.s + LEN / 2) - LEN / 2); if (d > 0 && d < c.half + o.half + 10 + c.vv) want = Math.min(want, o.vv - 1); }
      c.vv += Math.max(-12 * dt, Math.min(4 * dt, Math.max(0, want) - c.vv)); c.s = wrap(c.s + c.dir * c.vv * dt);
      const t = c.dir * (wrap(c.s - L.s + LEN / 2) - LEN / 2) * (c.dir === dirHere ? 1 : -1); // distance ahead along the van's way
      if (t < -180) placeCar(c, L.s + dirHere * (380 + Math.random() * 200)); else if (t > 650) placeCar(c, L.s - dirHere * (150 + Math.random() * 40));
      else { const [x, z] = pos(c.s, laneL(c)), a = at(c.s); c.g.position.set(x, 0, z); c.g.rotation.y = Math.atan2(-a.tz * c.dir, a.tx * c.dir); }
      // a touch with the van: the difference in speed counts
      if (c.dir === dirHere && Math.abs(L.l - laneL(c)) < 2.0) { const d = c.dir * (wrap(c.s - L.s + LEN / 2) - LEN / 2); if (Math.abs(d) < c.half + 2.4) { const relv = Math.abs(B.v - c.vv); if (hooks.bump) hooks.bump(relv); if (d > 0) { B.v = Math.min(B.v, c.vv - 1); } else c.vv = Math.min(c.vv, B.v - 1); } }
    }
    void vanTravel;
    // the afrit: the end of an uitvoegstrook
    if (slip && slip.kind === 'out' && su > 0.96) { const X = slip.X; R.on = false; return { exit: X.e, dir: slip.dir }; }
    R.last = { s: L.s, l: L.l, side: dirHere };
    return null;
  }
  // what the HUD says: the next exits on the van's carriageway
  function next(n = 2) {
    if (!R.last) return []; const { s, side } = R.last;
    return EXITS.map((X) => ({ X, d: side > 0 ? wrap(X.s - s) : wrap(s - X.s) })).filter((q) => q.d > 25).sort((a, b) => a.d - b.d).slice(0, n).map((q) => ({ e: q.X.e, d: q.d }));
  }
  const ringKm = (from, to, dir) => { const A = EXITS.find((q) => q.e === from), B2 = EXITS.find((q) => q.e === to); if (!A || !B2) return 0; return (dir > 0 ? wrap(B2.s - A.s) : wrap(A.s - B2.s)) / 1000; };
  // where to steer at s to take exit e (for the test autopilot): its uitvoegstrook when in it, else the slow lane
  function aimL(s, side, e) { for (const q of SLIPS) { if (q.dir !== side || q.kind !== 'out' || q.X.e !== e) continue; const u = slipU(q, s); if (u >= 0) return side * slipL(q, Math.min(1, u + 0.04)); } return side * (MED + LANE * 2.5); }
  return { start, stop, update, next, ringKm, aimL, get on() { return R.on; }, get side() { return R.last ? R.last.side : R.dir; }, LEN, root, at, locate, pos, EXITS, SLIPS };
}
