// The neighbourhood round Eddy's house off the A9 (2026-12-24, Tristan: "Can you use the rest of Google maps to further define the
// neighbourhood roads etc?"). The street pattern follows open map data (street layout © OpenStreetMap contributors, ODbL), turned
// so the slip road runs along +x and drawn at three quarters of its size: side streets at right angles to the snelweg, rows of
// houses back to back with the gardens between them, a cross street behind, a dual main road past the flat with the shopping centre
// on its far side. No real names. js/hoekhuis.js builds it, only on trips to or from the house.
import { blobGeo, klinker, surface } from './richtex.js';

const LINES = { // centre lines, [x, z]
  A: [[1978, 632], [1978, 668], [1974.5, 700], [1969.5, 738], [1971.5, 770], [1978, 803]], // between the house and the flat
  B: [[2033, 646], [2029, 672], [2026, 702], [2025, 732], [2027, 768], [2032, 800]],
  C: [[2084, 651], [2078, 680], [2076, 705], [2077, 727], [2083, 765], [2093, 802]],
  D: [[2136, 664], [2131, 692], [2124, 734]],
  F: [[2033, 646], [2058, 648], [2084, 651], [2112, 657], [2136, 664]], // along the foot of the ramp
  P: [[1924, 738], [1950, 740], [1969.5, 738], [2025, 732], [2051, 728.5], [2077, 727], [2104, 728.5], [2124, 734], [2138, 746], [2148, 751.6], [2156, 752]], // the cross street, to the crossing road
  E: [[1978, 803], [2005, 804], [2032, 800], [2062, 800], [2093, 802]],
};
const MAIN = [[[1940, 612.5], [1932, 640], [1923, 668], [1922, 705], [1928, 736], [1946, 778], [1968, 830]], [[1945, 616], [1938, 640], [1933, 668], [1932, 705], [1938, 730], [1957, 768], [1979, 830]]]; // two carriageways
// the way home from the house: [x, z, label], one after the other (js/rit.js fromVilla)
export const WAY = [[1969.5, 736, 'links · dwarsstraat'], [2077, 727, 'rechtdoor'], [2153, 752, 'links · A9']];
export const SOUTH = 826; // how far the neighbourhood can be driven

export function createBadkaasdorp(g) {
  const { THREE, lineOf, rampAt, band, stripe, haai, groundRoad, roadMat, lam, tree, lamp, barriers, prism, solid, sols } = g;
  const smooth = (P) => { const c = new THREE.CatmullRomCurve3(P.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'); return lineOf(c.getSpacedPoints(Math.ceil(c.getLength() / 2)).map((p) => [p.x, p.z])); };
  const S = Object.fromEntries(Object.entries(LINES).map(([k, P]) => [k, smooth(P)])), M = MAIN.map(smooth);
  const HW = 2.8, SET = 7.8, D = 9, FR = 0xf4f2ec, GLS = 0x4a5868; // half a street, the house fronts from its middle, the depth of a house
  let seed = 41; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  // ---- what is taken: a grid of 1 m cells (roads, banks, what already stands there), so every house lands on free ground
  const GX = 1780, GZ = 600, GW = 420, GD = 240, roadG = new Uint8Array(GW * GD), full = new Uint8Array(GW * GD);
  const cell = (x, z) => { const i = Math.floor(x - GX), j = Math.floor(z - GZ); return i < 0 || j < 0 || i >= GW || j >= GD ? -1 : j * GW + i; };
  const disc = (G, x, z, r, v) => { for (let a = Math.floor(x - r); a <= x + r; a++) for (let b = Math.floor(z - r); b <= z + r; b++) if (Math.hypot(a + 0.5 - x, b + 0.5 - z) <= r) { const c = cell(a, b); if (c >= 0) G[c] = v; } };
  const rect = (x0, x1, z0, z1) => { for (let x = x0; x < x1; x++) for (let z = z0; z < z1; z++) { const c = cell(x, z); if (c >= 0) full[c] = 1; } };
  let rows = null, cars = null, posts = null;
  function plan() {
    const ids = Object.keys(S); ids.forEach((k, i) => { for (const [x, z] of S[k].P) disc(roadG, x, z, 4.6, i + 1); }); for (const Q of M) for (const [x, z] of Q.P) disc(roadG, x, z, 5.4, 99);
    for (let i = 0; i < full.length; i++) if (roadG[i]) full[i] = 1;
    for (let x = GX; x < GX + GW; x += 2) for (let z = GZ; z < GZ + GD; z += 2) if (groundRoad(x, z) > 0.03) disc(full, x, z, 2.5, 1);
    rect(1959, 1975, 631, 673); rect(1966, 1988, 620, 639); rect(1985, 2029, 622, 645); rect(1981, 2002, 644, 656); rect(1937, 1960, 636, 672); // the flat, the paving, Eddy's row and the view of it, the big trees
    rows = [];
    // walk along a street; where a straight row of n houses fits beside it, facing it, put one. side 1: left of the direction of travel
    const along = (k, side, from = 0, to = 1e9) => { const Q = S[k]; for (let s = from; s < Math.min(to, Q.L) - 14;) { let n = 7;
      for (; n >= 2; n--) { const W = n * 7, p = rampAt(Q, s + W / 2); if (s + W > Math.min(to, Q.L)) continue; const e0 = rampAt(Q, s), e1 = rampAt(Q, s + W); if (e0.tx * e1.tx + e0.tz * e1.tz < 0.985) continue;
        const nx = p.tz * side, nz = -p.tx * side, a = Math.atan2(nx, nz), ca = Math.cos(a), sa = Math.sin(a), ox = p.x + nx * SET - (W / 2) * ca, oz = p.z + nz * SET + (W / 2) * sa, at = (u, v) => [ox + u * ca + v * sa, oz - u * sa + v * ca]; // the row's own frame: u along the front, v back from it
        let ok = true; for (let u = -0.5; ok && u <= W + 0.5; u += 1) for (let v = -1.8; v <= D + 3; v += 1) { const c = cell(...at(u, v)); if (c < 0 || full[c]) { ok = false; break; } }
        if (!ok) continue; for (let u = -1; u <= W + 1; u += 0.7) for (let v = -1.8; v <= D + 4; v += 0.7) { const c = cell(...at(u, v)); if (c >= 0) full[c] = 1; }
        rows.push({ n, W, a, ox, oz, at, tone: Math.floor(rnd() * 3) }); s += W + 2.5; break; }
      if (n < 2) s += 2; } };
    along('P', -1); along('P', 1, 50, 108); along('F', -1); for (const k of ['A', 'B', 'C']) { along(k, 1); along(k, -1); } along('D', -1); along('D', 1); along('E', 1); along('E', -1);
    // parked cars, trees and lamps along the kerbs, clear of every corner
    cars = []; posts = []; ids.forEach((k, i) => { const Q = S[k], clear = (s) => { for (const d of [-7, -3.5, 0, 3.5, 7]) { const p = rampAt(Q, s + d); for (const o of [-5, 0, 5]) { const c = cell(p.x + p.tz * o, p.z - p.tx * o); if (c >= 0 && roadG[c] && roadG[c] !== i + 1) return false; } } return s > 9 && s < Q.L - 9; };
      for (let s = 10; s < Q.L - 8; s += 6.2) for (const side of [1, -1]) { if (!clear(s) || rnd() > (k === 'P' ? 0.18 : 0.36)) continue; const p = rampAt(Q, s), x = p.x + p.tz * 3.75 * side, z = p.z - p.tx * 3.75 * side; if (groundRoad(x, z) > 0.03 || (k === 'A' && s < 12) || cars.some((c) => c.k === k && c.side !== side && Math.abs(c.s - s) < 9)) continue; cars.push({ k, s, side, x, z, a: Math.atan2(p.tx, p.tz) + (side > 0 ? 0 : Math.PI), c: Math.floor(rnd() * 9) }); }
      for (let s = 14, j = 0; s < Q.L - 10; s += 12, j++) { if (!clear(s)) continue; const side = j % 2 ? 1 : -1, p = rampAt(Q, s), x = p.x + p.tz * 5.3 * side, z = p.z - p.tx * 5.3 * side; if (cars.some((c) => Math.hypot(c.x - x, c.z - z) < 2.6) || groundRoad(x, z) > 0.03) continue; posts.push({ x, z, lamp: j % 3 === 0, i: j + i }); } });
  }

  // ---- a kit whose parts are given in a turned frame: origin (ox, oz), turned a round the vertical
  const E = new THREE.Euler(), Q1 = new THREE.Quaternion(), QA = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
  const turned = (K, ox, oz, a) => { const ca = Math.cos(a), sa = Math.sin(a), R = (rx, ry, rz) => { if (!rx && !rz) return [0, ry + a, 0]; E.setFromQuaternion(Q1.setFromEuler(E.set(rx, ry, rz)).premultiply(QA.setFromAxisAngle(UP, a))); return [E.x, E.y, E.z]; }, X = (x, z) => ox + x * ca + z * sa, Z = (x, z) => oz - x * sa + z * ca;
    return { box: (w, h, d, c, x, y, z, ry = 0, rx = 0, rz = 0) => { const r = R(rx, ry, rz); K.box(w, h, d, c, X(x, z), y, Z(x, z), r[1], r[0], r[2]); }, cyl: (t, b, h, c, x, y, z, seg, rx = 0, ry = 0, rz = 0) => { const r = R(rx, ry, rz); K.cyl(t, b, h, c, X(x, z), y, Z(x, z), seg, ...r); }, geo: (q, c, x, y, z) => K.geo(q, c, X(x, z), y, Z(x, z), 0, a, 0) }; };

  // a row like Eddy's, but plainer: fewer parts a house, there are a hundred of them
  const BRICK = [[0x9c8068, 0x8e7460], [0x8a5a44, 0x7c4e3a], [0xa8907a, 0x98806a]], TILE = [0xd2582e, 0xb84a2e, 0x8a4a3a], DOOR = [0x2a4a3e, 0x7a2a2a, 0x2a4a7a, 0xe8e4da, 0xc8881a];
  function row(K0, r) {
    const K = turned(K0, r.ox, r.oz, r.a), { n, W } = r, H = 5.4, RH = 2.9, [b1, b2] = BRICK[r.tone], sl = Math.hypot(RH, D / 2 + 0.4), an = Math.atan2(RH, D / 2 + 0.4);
    K.box(W, H, D, b1, W / 2, H / 2, D / 2); K.box(W + 0.1, 0.3, D + 0.1, 0x6a5a4a, W / 2, 0.15, D / 2); K.geo(prism(W, D, RH), b2, W / 2, H, D / 2); for (let y = 0.9; y < H; y += 0.9) K.box(W + 0.02, 0.03, D + 0.02, 0x7a604c, W / 2, y, D / 2);
    for (const s of [-1, 1]) { K.box(W + 0.4, 0.16, sl, TILE[r.tone], W / 2, H + RH / 2 + 0.02, D / 2 + s * (D / 4 + 0.2), 0, s * an); K.box(W + 0.4, 0.14, 0.18, FR, W / 2, H - 0.05, D / 2 + s * (D / 2 + 0.38)); }
    for (let i = 0; i < n; i++) { const x = i * 7 + 3.5, m = i % 2 ? 1 : -1;
      for (const [z, s] of [[0, -1], [D, 1]]) { K.box(5, 1.7, 0.08, FR, x, 4.1, z + s * 0.04); for (const q of [-1.62, 0, 1.62]) K.box(1.45, 1.45, 0.06, GLS, x + q, 4.1, z + s * 0.07); K.box(3.1, 1.9, 0.08, FR, x - m * 0.95, 1.45, z + s * 0.04); K.box(2.8, 1.6, 0.06, GLS, x - m * 0.95, 1.45, z + s * 0.07); K.box(1.0, 2.15, 0.1, s < 0 ? DOOR[(i + r.tone) % 5] : FR, x + m * 1.9, 1.1, z + s * 0.04); }
      if ((i * 3 + r.tone) % 4) { const c = [0x3a4252, FR, 0x3a6a54][(i + r.tone) % 3]; K.box(4.4, 1.4, 2.2, c, x, H + 1.1, 1.8); K.box(4.7, 0.15, 2.6, c, x, H + 1.88, 1.8); K.box(4.0, 0.9, 0.06, GLS, x, H + 1.15, 0.68); }
      K.box(0.8, 1.4, 0.7, b2, i * 7 + 0.3, H + RH + 0.45, D / 2 + 0.4);
      K.box(5.4, 0.75, 0.4, i % 3 ? 0x3f6a2a : 0x8a5a44, x - m * 0.7, 0.38, -1.9); if (i % 2) K.box(2, 2, 1.8, 0x7a6248, x, 1, D + 3); // a hedge or a low wall, a shed in the garden
      const c = [r.at(i * 7, 0), r.at(i * 7 + 7, 0), r.at(i * 7, D), r.at(i * 7 + 7, D)], xs = c.map((q) => q[0]), zs = c.map((q) => q[1]); sols.push(solid(Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs))); }
    K.box(W, 1.6, 0.08, 0x7a6248, W / 2, 0.8, D + 4); K.box(W, 0.02, D + 6, 0x7a9a4c, W / 2, 0.014, D / 2 + 1); // the garden fence, the lawns
  }
  const PAINT = [0x2a3a5a, 0xc8ccd0, 0x1a1a1e, 0x8a2a2a, 0xf0eee8, 0x4a5a4a, 0x6a7078, 0x3a6a9a, 0xd8a01a];
  function car(K0, c) { const K = turned(K0, c.x, c.z, c.a), p = PAINT[c.c], van = c.c === 4; K.box(1.76, 0.6, 4.2, p, 0, 0.62, 0); K.box(1.56, van ? 0.9 : 0.52, van ? 3 : 2.2, 0x26303a, 0, van ? 1.35 : 1.16, -0.25); K.box(1.5, 0.07, van ? 2.9 : 1.75, p, 0, van ? 1.83 : 1.45, -0.28); K.box(1.7, 0.16, 0.08, 0x3a3e44, 0, 0.45, 2.1);
    for (const s of [-1, 1]) { K.box(0.36, 0.16, 0.06, 0xfff4d0, s * 0.62, 0.72, 2.1); K.box(0.36, 0.16, 0.06, 0xc81e1e, s * 0.62, 0.76, -2.1); for (const z of [-1.3, 1.3]) K.cyl(0.32, 0.32, 0.2, 0x16161a, s * 0.82, 0.32, z, 10, 0, 0, Math.PI / 2); }
    const w = Math.abs(Math.cos(c.a)) * 0.8 + Math.abs(Math.sin(c.a)) * 2, d = Math.abs(Math.cos(c.a)) * 2 + Math.abs(Math.sin(c.a)) * 0.8; sols.push(solid(c.x - w, c.x + w, c.z - d, c.z + d)); }

  // several streets as one mesh: Q a line, h half its width, y its height; the texture in metres
  function ribbons(list, mat, per = 3) { const pos = [], uv = [], idx = []; for (const [Q, h, y] of list) { const n = Math.ceil(Q.L / 2), b = pos.length / 3; for (let i = 0; i <= n; i++) { const s = Q.L * i / n, p = rampAt(Q, s), yy = groundRoad(p.x, p.z) + y; pos.push(p.x + p.tz * h, yy, p.z - p.tx * h, p.x - p.tz * h, yy, p.z + p.tx * h); uv.push(s / per, 0, s / per, (2 * h) / per); if (i) { const a = b + (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } } }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setIndex(idx); q.computeVertexNormals(); const N = q.attributes.normal; if (N.getY(0) < 0) { for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } q.setIndex(idx); q.computeVertexNormals(); } const m = new THREE.Mesh(q, mat); m.receiveShadow = true; return m; }
  let brickM = null, paveM = null;
  function roads(add) {
    brickM = brickM || surface(klinker('red'), 1, 1, { rough: 0.92, macroAmt: 0.16 }); paveM = paveM || lam({ color: 0xb0aaa0 });
    const L = Object.values(S); add(ribbons(L.map((Q, i) => [Q, 5.4, 0.028 + i * 0.0012]).concat(M.map((Q, i) => [Q, 4.6, 0.037 + i * 0.001])), paveM)); add(ribbons(L.map((Q, i) => [Q, HW, 0.052 + i * 0.002]), brickM));
    const yM = (s, p) => groundRoad(p.x, p.z) + 0.045; M.forEach((Q, i) => { add(band(Q, yM, () => 3.3, () => 3.3, roadMat)); for (const o of [-3, 3]) stripe(Q, yM, () => o, 0.13, 7, Q.L);
      for (let s = 16; s < Q.L - 8; s += 9) stripe(Q, yM, () => 0, 0.12, s, s + 3); const p = rampAt(Q, 6); for (let v = -2.4; v <= 2.4; v += 0.7) haai(p.x + p.tz * v, 0.1, p.z - p.tx * v, -p.tx, -p.tz); });
    { const Q = S.P, e = Q.L - 1.6, p = rampAt(Q, e), y = groundRoad(p.x, p.z) + 0.12; for (let v = -2.3; v <= -0.2; v += 0.6) haai(p.x + p.tz * v, y, p.z - p.tx * v, p.tx, p.tz); }
  }

  function build(K, sign) {
    if (!rows) plan();
    for (const r of rows) row(K, r); for (const c of cars) car(K, c);
    for (const p of posts) if (p.lamp) { K.cyl(0.05, 0.09, 5, 0x3a4a44, p.x, 2.5, p.z, 6); K.cyl(0.3, 0.2, 0.4, 0xf4ecd0, p.x, 5.1, p.z, 8); K.cyl(0.02, 0.36, 0.16, 0x3a4a44, p.x, 5.4, p.z, 8); } else { K.cyl(0.1, 0.15, 2.4, 0x5e4a36, p.x, 1.2, p.z, 6); K.geo(blobGeo(1 + (p.i % 5), 1), [0x4f7a34, 0x6a8f42, 0x5a8438][p.i % 3], p.x, 3.5, p.z, 0, p.i, 0, 1.5, 1.7, 1.5); }
    // the main road: lamps and trees in the middle, trees on the far side
    for (let s = 34, i = 0; s < M[0].L - 20; s += 17, i++) { const a = rampAt(M[0], s), b = rampAt(M[1], s), x = (a.x + b.x) / 2, z = (a.z + b.z) / 2; if (Math.abs(z - 739) < 9) continue; if (Math.hypot(a.x - b.x, a.z - b.z) > 9) { if (i % 2) lamp(K, x, z); else tree(K, x, z, 6.5, 1.7, i); } tree(K, a.x - 7.5, a.z, 9 + (i % 3), 2.6, i + 2); }
    // the shopping centre on the far side: brick and glass blocks, a sign over the road
    for (const [x0, x1, z0, z1, h, c] of [[1866, 1902, 662, 716, 13, 0x9a7460], [1812, 1864, 676, 724, 10, 0xc8c0b4], [1846, 1908, 752, 786, 15, 0x7a8a94]]) { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0; K.box(w, h, d, c, cx, h / 2, cz); K.box(w + 0.6, 0.5, d + 0.6, FR, cx, h + 0.1, cz); sols.push(solid(x0, x1, z0, z1));
      for (let y = 2; y < h - 1.5; y += 3.4) { K.box(w - 3, 1.9, d + 0.12, GLS, cx, y, cz); K.box(w + 0.12, 1.9, d - 3, GLS, cx, y, cz); } for (let x = x0 + 3; x < x1; x += 4.5) K.box(0.5, h - 1, d + 0.3, c, x, h / 2, cz); for (let z = z0 + 3; z < z1; z += 4.5) K.box(w + 0.3, h - 1, 0.5, c, cx, h / 2, z); }
    // its shops at street level: lit windows under striped awnings, a paved forecourt with parked cars
    K.box(12, 0.03, 60, 0xb0aaa0, 1908, 0.02, 689); for (let i = 0; i < 9; i++) { const z = 665 + i * 6, c = [0xb8322e, 0x3a6a54, 0xe0a020, 0x2a4a7a][i % 4]; K.box(0.2, 2.7, 5, FR, 1902.2, 1.5, z); K.box(0.2, 2.3, 4.5, i % 2 ? 0xf0d898 : 0xe8c878, 1902.3, 1.4, z); K.box(0.2, 0.7, 5.2, c, 1902.4, 3.3, z); for (let k = 0; k < 5; k++) K.box(1.6, 0.08, 1.04, k % 2 ? FR : c, 1903.2, 2.85, z - 2.08 + k * 1.04, 0, 0, -0.35); }
    for (let i = 0; i < 7; i++) if (i !== 3) car(K, { x: 1910.6, z: 667 + i * 7.2, a: i % 2 ? 0 : Math.PI, c: (i * 4 + 1) % 9 });
    sign([['KAASHART', 96, '#ffffff'], ['winkelcentrum', 48, '#ffe14a']], 13, 4, 1884, 15.6, 661.6, Math.PI, '#b8441e'); sign([['KAASHART', 96, '#ffffff'], ['winkelcentrum', 48, '#ffe14a']], 13, 4, 1902.4, 15.6, 680, Math.PI / 2, '#b8441e');
    // water and green: the pond by the snelweg, the canal in the south, the park beyond the crossing road
    const W = 0x5a8a9a; K.geo(new THREE.CylinderGeometry(1, 1, 0.02, 22), 0x6a9048, 1822, 0.014, 645, 0, 0, 0, 36, 1, 11); K.geo(new THREE.CylinderGeometry(1, 1, 0.02, 22), W, 1822, 0.03, 645, 0, 0, 0, 30, 1, 7.5); for (let i = 0; i < 6; i++) tree(K, 1792 + i * 12, 656 + (i % 2) * 3, 9 + (i % 3) * 2, 3, i); sols.push(solid(1794, 1850, 639, 652));
    K.box(24, 0.02, 90, 0x6a9048, 1912, 0.014, 842, -0.42); K.box(15, 0.02, 90, W, 1912, 0.03, 842, -0.42); sols.push(solid(1880, 1906, 804, 840)); for (let i = 0; i < 4; i++) tree(K, 1916 - i * 9, 800 + i * 3, 9, 3, i);
    for (let i = 0; i < 7; i++) tree(K, 2182 + (i % 3) * 13, 690 + i * 14, 9 + (i % 3) * 2, 3.2, i); K.geo(new THREE.CylinderGeometry(1, 1, 0.02, 20), W, 2206, 0.03, 745, 0, 0, 0, 9, 1, 26);
    // where the map ends: the road is up, of course
    barriers(K, 1958, 820, 1988, 820); barriers(K, 2150, 800, 2170, 800); sign([['Badkaasdorp', 64, '#ffffff'], ['centrum ↑', 48]], 3.2, 1.3, 1927.4, 2.6, 700, Math.PI); for (const dx of [-1, 1]) K.box(0.09, 2.2, 0.09, 0x8a8e94, 1927.4 + dx, 1.1, 700.06);
  }
  return { build, roads, S, M, get rows() { return rows; }, get cars() { return cars; } };
}
