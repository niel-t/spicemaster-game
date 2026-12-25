// Real intersections (2026-12-25, Tristan, with a screenshot of De Peperpijp: "make it an intersection instead"). The kerbs and the
// parking bays of a long street used to run straight on across the mouth of every side street, and a lamp post could stand right in it.
// Now a street is laid out round its junctions, the way Amsterdam does it: the bays stop ten metres short, the pavement comes forward
// to the lane there (so a zebra only crosses the lanes), the kerb bends round the corner into the side street and the tarmac runs through.
//
// createSurface() collects a street's ground: tarmac, bays, pavement and kerbs, one mesh a material when it is built. js/wijk.js lays
// the districts with it, js/main.js and js/roam.js the corners of the home streets.
export const KR = {
  r: 2.2,       // the radius of a kerb corner
  be: 10,       // the bays stop this far from the middle of the side street, the bulb of pavement begins
  bay: 5.6,     // one parking bay (js/parkeren.js)
  zebra: 7.2,   // the zebra across the long street, from the middle of the side street
  stopM: 8.8,   // and the stop line at the traffic lights behind it
  zebraS: 3.7,  // the zebra across the side street, from the edge of the lanes
  stopS: 5.3,   // and its stop line
};
const KW = 0.18, KH = 0.16; // a kerbstone's width and height

// the bays of a home street from x = a to b, painted every KR.bay metres from ph: they stop at the last line before each side street (cross: x of
// their middles) and start again at the first one behind it. -> [[x0, x1], ...]; bayIn(): is there a whole bay with its middle at x?
export function baysOf(a, b, ph, cross, gap = 5.8) {
  const L = KR.bay, e = 0.01; let out = [[a, b]];
  for (const X of cross) { const p = ph + Math.floor((X - gap - ph) / L + e) * L, q = ph + Math.ceil((X + gap - ph) / L - e) * L; out = out.flatMap(([u, v]) => (q <= u || p >= v ? [[u, v]] : [[u, p], [q, v]])); }
  return out.filter(([u, v]) => v - u > 0.5);
}
export const bayIn = (segs, x) => segs.some(([u, v]) => x - KR.bay / 2 > u - 0.05 && x + KR.bay / 2 < v + 0.05);

// the strip of bays along a lane, with the bulbs of pavement between them (js/main.js streetPieceParts, js/roam.js backSteps). F: a surface; ze: the edge
// of the lane; zk: the edge of the pavement (the kerb behind the bays); back: that kerb runs on behind the bulbs (a fietspad lies there); mouths: x of the side streets that open here, hw their half width, r their corners
export function bayStrip(F, a, b, ze, zk, segs, { mouths = [], hw = 2.5, r = 1.5, up = 0.2, y = 0.022, back = false } = {}) {
  const s = Math.sign(zk - ze), h = 0.09, q = 0.8, lo = (z0, z1) => [Math.min(z0, z1), Math.max(z0, z1)], gaps = []; let at = a;
  for (const [u, v] of segs) { if (u - at > 0.05) gaps.push([at, u]); F.rect('bay', u, v, ...lo(ze, zk), y); F.kerb([[u, zk + s * h], [v, zk + s * h]]); at = v; } if (b - at > 0.05) gaps.push([at, b]);
  for (const [u, v] of gaps) { const inA = u > a + 0.05, inB = v < b - 0.05, M = mouths.filter((X) => X > u && X < v), xs = [inA ? u + h : u, ...M.flatMap((X) => [X - hw - h, X + hw + h]), inB ? v - h : v];
    for (let i = 0; i < xs.length; i += 2) F.rect('pave', xs[i], xs[i + 1], ...lo(ze + s * h, zk + s * 0.18), y - 0.001);
    if (back) F.kerb([[u, zk + s * h], [v, zk + s * h]]);
    let run = inA ? [[u + h, zk + s * h], ...F.bend('bay', u, ze, 1, s, y + 0.002, q).reverse()] : [[u, ze + s * h]];
    for (const X of M) { F.kerb([...run, ...F.bend('road', X - hw, ze, -1, s, y + 0.005, r), [X - hw - h, zk + s * up]]); run = [[X + hw + h, zk + s * up], ...F.bend('road', X + hw, ze, 1, s, y + 0.005, r).reverse()]; }
    F.kerb([...run, ...(inB ? [...F.bend('bay', v, ze, -1, s, y + 0.002, q), [v - h, zk + s * h]] : [[v, ze + s * h]])]); }
}

// O: { x, z } added to everything; low: fewer steps in a corner
export function createSurface(THREE, O = { x: 0, z: 0 }, low = false) {
  const B = {}, n = low ? 3 : 6;
  const part = (k) => B[k] || (B[k] = { p: [], u: [], n: [] });
  const tri = (P, a, b, c, ua, ub, uc, N) => { P.p.push(O.x + a[0], a[1], O.z + a[2], O.x + b[0], b[1], O.z + b[2], O.x + c[0], c[1], O.z + c[2]); P.u.push(...ua, ...ub, ...uc); for (let i = 0; i < 3; i++) P.n.push(...N); };
  const UP = [0, 1, 0];
  // a rectangle on the ground. The texture runs along its length (alongZ: a side street); v0..v1 is the part of the road's width it is
  // (js/richtex.js roadWear paints wheel paths and gutters by it: 0 the south or west edge, 1 the north or east one)
  function rect(k, x0, x1, z0, z1, y, { alongZ = false, v0 = 0, v1 = 1 } = {}) {
    if (x1 - x0 < 0.01 || z1 - z0 < 0.01) return;
    const uv = alongZ ? (x, z) => [z / 200, v0 + (v1 - v0) * (x - x0) / (x1 - x0)] : (x, z) => [x / 200, v0 + (v1 - v0) * (z1 - z) / (z1 - z0)];
    const a = [x0, y, z0], b = [x0, y, z1], c = [x1, y, z1], d = [x1, y, z0], P = part(k), q = (e) => uv(e[0], e[2]);
    tri(P, a, b, c, q(a), q(b), q(c), UP); tri(P, a, c, d, q(a), q(c), q(d), UP);
  }
  // the piece of tarmac a rounded corner takes off the pavement. (x, z): where the two kerbs would have met, sx / sz: which way the pavement lies
  function fillet(k, x, z, sx, sz, y, r = KR.r) {
    const P = part(k), cx = x + sx * r, cz = z + sz * r, at = (i) => { const t = i / n * Math.PI / 2; return [cx - sx * r * Math.sin(t), y, cz - sz * r * Math.cos(t)]; };
    const uv = (e) => [e[0] / 200, 0.44 + Math.abs(e[2] - cz) / 18], c = [x, y, z]; // (between two wheel paths, clear of the gutter)
    for (let i = 0; i < n; i++) { const a = at(i), b = at(i + 1), f = (b[2] - c[2]) * (a[0] - c[0]) - (b[0] - c[0]) * (a[2] - c[2]) > 0; tri(P, c, f ? b : a, f ? a : b, uv(c), uv(f ? b : a), uv(f ? a : b), UP); }
  }
  // the points of a kerb round that corner, from the kerb along x to the kerb along z
  const corner = (x, z, sx, sz, r = KR.r) => { const R = r - KW / 2, cx = x + sx * r, cz = z + sz * r; return Array.from({ length: n + 1 }, (_, i) => { const t = i / n * Math.PI / 2; return [cx - sx * R * Math.sin(t), cz - sz * R * Math.cos(t)]; }); };
  // a kerb along the points [[x, z], ...] (the middle of the stone): its top and both sides, mitred where it bends
  let run = 0;
  function kerb(pts, { h = KH, w = KW, k = 'kerb' } = {}) {
    pts = pts.filter((p, i) => !i || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > 0.005); if (pts.length < 2) return;
    const P = part(k), m = pts.length, dir = (i) => { const a = pts[i], b = pts[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; };
    const L = [], R = []; for (let i = 0; i < m; i++) { const d0 = dir(Math.max(0, i - 1)), d1 = dir(Math.min(m - 2, i)), nx = -(d0[1] + d1[1]), nz = d0[0] + d1[0], l = Math.hypot(nx, nz) || 1, c = Math.max(0.5, l / 2), e = w / 2 / c; L.push([pts[i][0] + nx / l * e, pts[i][1] + nz / l * e]); R.push([pts[i][0] - nx / l * e, pts[i][1] - nz / l * e]); }
    let s = run; for (let i = 0; i + 1 < m; i++) { const d = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]), u0 = s / 200, u1 = (s + d) / 200; s += d; const [dx, dz] = dir(i);
      const quad = (a, b, ya, yb, v0, v1, N) => { const A = [a[i][0], ya, a[i][1]], D = [a[i + 1][0], ya, a[i + 1][1]], E = [b[i][0], yb, b[i][1]], F = [b[i + 1][0], yb, b[i + 1][1]]; tri(P, A, D, F, [u0, v0], [u1, v0], [u1, v1], N); tri(P, A, F, E, [u0, v0], [u1, v1], [u0, v1], N); };
      quad(L, R, h, h, 0, 1, UP); quad(L, L, 0, h, 0, 1, [-dz, 0, dx]); quad(R, R, h, 0, 0, 1, [dz, 0, -dx]); }
    run = s % 200;
  }
  // both at once: the corner's tarmac (kind k) and its kerb
  const bend = (k, x, z, sx, sz, y, r) => { fillet(k, x, z, sx, sz, y, r); return corner(x, z, sx, sz, r); };
  function build(parent, mats) { const out = [];
    for (const k of Object.keys(B)) { const P = B[k]; if (!P.p.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(P.u, 2));
      const m = new THREE.Mesh(g, mats[k]); m.receiveShadow = true; m.name = 'straat-' + k; parent.add(m); out.push(m); }
    return out; }
  return { rect, fillet, corner, kerb, bend, build };
}

// zebra stripes across a road. Across the long street: xc its middle, from z0 to z1; across a side street: zebraS
export const zebra = (K, O, xc, z0, z1, col = 0xf4f2ec, w = 1.6) => { const n = Math.max(2, Math.round((z1 - z0) / 0.95)), st = (z1 - z0) / n; for (let i = 0; i < n; i++) K.box(w, 0.012, st * 0.46, col, O.x + xc, 0.034, O.z + z0 + st * (i + 0.5)); };
export const zebraS = (K, O, zc, x0, x1, col = 0xf4f2ec, w = 1.6) => { const n = Math.max(2, Math.round((x1 - x0) / 0.95)), st = (x1 - x0) / n; for (let i = 0; i < n; i++) K.box(st * 0.46, 0.012, w, col, O.x + x0 + st * (i + 0.5), 0.036, O.z + zc); };
