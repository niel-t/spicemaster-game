// Cultuur op straat (Tristan 2026-12-24: "focus on decorations in the maps: in the Paravim places Arabic stuff, Abdavissies
// Suriname and Curaçao stuff, the north neighbourhood hipster stuff, and the centrum and Eddy's neighbourhood is for Dutch
// people"). Every quarter keeps its Amsterdam houses; what hangs over the street, on the facades, on the pavement and on
// the plein says who lives there:
//   De Zandwijk (sand)        Ramadan-style lampjes over the street with gold crescents and stars, fanous lanterns,
//                             satellite dishes and airing carpets on the galerijflats, groenteboer crates, tea tables with
//                             glasses, a zellige fountain, a spice-cone stall and a tawla table on the plein
//   De Duistere Dokken (docks) vlaggetjes in Surinamese and Curaçaose colours, both flags on the facades and over the sills,
//                             twatwa birdcages by the doors, some pakhuizen painted Willemstad pastel (main.js oldHouse),
//                             domino tables, oil-drum barbecues, speaker boxes, and a vogeltjeswedstrijd on the plein
//   Hipsterheuvel (nosh)      festoon bulbs over the street, neon slogans, macramé plant hangers, bakfietsen, big plants,
//                             pallet benches and chalk boards, a food truck with a pallet terrace on the plein
//   Oude Kaaswijk (lampas)    red-white-blue-orange vlaggenlijnen, the tricolour and the city flag (three Andreaskruisen),
//                             tulip buckets, cheese on a barrel, klompen; a draaiorgel, a kaaskraam and a bloemenkraam
//   Kipkruidenkwartier (home) the tricolour and the city flag on the kade and the Komijnstraat, vlaggenlijnen over the
//                             Komijnstraat (the kade keeps its seasonal strings, js/markt.js)
// Everything is vertex-coloured kit parts (js/richtex.js kit): one mesh per 40 m stretch, plus one for what glows (the
// bulbs and the lantern glass, a MeshBasicMaterial kit) and one for neon. Phones get about half. Only the big plein pieces
// and the pavement tables are solid; nothing stands in a door or a shop front.
//
// dressTown(d, key, P)   from js/wijk.js build: P = { O, SZ, RW, PV, X0, X1, XS, rot: [x...], fronts: [{ x, w, zs, shop, h }] }
// dressPlein(d, key, P)  the middle of the plein instead of the bandstand; false where the bandstand stays (lampas)
// dressKade(d, fronts)   the home street's north row (main.js, js/roam.js): fronts = [{ x, w }] (facade at z -6.5)
// dressKomijn(d, a, b)   a stretch of the Komijnstraat (js/roam.js backSteps)
// d = { THREE, scene, kit, low, solid, lam, signTex }

const G = {}; // shared geometries, made once
const once = (k, f) => G[k] || (G[k] = f());
let BASIC = null, NEON = null;

// ---- colours
const C = {
  nlR: 0xae1c28, nlW: 0xf4f2ec, nlB: 0x21468b, oranje: 0xf08a1a, black: 0x16181a,
  srG: 0x377e3f, srR: 0xb40a2d, srY: 0xecc81d, cwB: 0x002b7f, cwY: 0xf9e814,
  gold: 0xd4a83a, brass: 0xc8963a, copper: 0xb86a3a, cream: 0xf2e8d0, rope: 0xe8dcc0, terra: 0xc0683a, leaf: 0x3f7a3a,
};
const rng = (seed) => { let s = (Math.abs(seed | 0) % 2147483646) + 1; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; };

// ---- shapes
function starGeo(THREE) { return once('star', () => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.4 : 1, a = Math.PI / 2 + i * Math.PI / 5; (i ? s.lineTo : s.moveTo).call(s, Math.cos(a) * r, Math.sin(a) * r); } s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: false }); g.translate(0, 0, -0.05); return g; }); }
function crescentGeo(THREE) { return once('crescent', () => { const s = new THREE.Shape(), d = 0.38, r = 0.82, t0 = 0.9, p0 = 1.272; // the outer circle round the left, back along the inner one
  for (let i = 0; i <= 16; i++) { const a = t0 + (2 * Math.PI - 2 * t0) * i / 16; (i ? s.lineTo : s.moveTo).call(s, Math.cos(a), Math.sin(a)); }
  for (let i = 0; i <= 14; i++) { const a = 2 * Math.PI - p0 - (2 * Math.PI - 2 * p0) * i / 14; s.lineTo(d + r * Math.cos(a), r * Math.sin(a)); }
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false }); g.translate(0, 0, -0.06); return g; }); }
function pennantGeo(THREE) { return once('pennant', () => { // a two-sided triangle, base along z (the string), tip down
  const g = new THREE.BufferGeometry(), P = [0, 0, -0.5, 0, -1, 0, 0, 0, 0.5, 0, 0, 0.5, 0, -1, 0, 0, 0, -0.5];
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(12).fill(0), 2)); g.computeVertexNormals(); return g; }); }
const boxGeo = (THREE, w, h, d) => once(`b${w}|${h}|${d}`, () => new THREE.BoxGeometry(w, h, d));
const cylGeo = (THREE, a, b, h, n) => once(`c${a}|${b}|${h}|${n}`, () => new THREE.CylinderGeometry(a, b, h, n));
const blob = (THREE) => once('blob', () => new THREE.IcosahedronGeometry(1, 0));
const sphere = (THREE) => once('sph', () => new THREE.SphereGeometry(1, 8, 6));

// parts in a local frame (a Matrix4): flags on a slanted pole, a lantern on a string
function frame(THREE, K, M) {
  const lo = new THREE.Object3D(), m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), e = new THREE.Euler();
  const put = (geo, col, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => { lo.position.set(x, y, z); lo.rotation.set(rx, ry, rz); lo.scale.set(sx, sy, sz); lo.updateMatrix(); m.multiplyMatrices(M, lo.matrix); m.decompose(p, q, s); e.setFromQuaternion(q); K.geo(geo, col, p.x, p.y, p.z, e.x, e.y, e.z, s.x, s.y, s.z); };
  return { put, box: (w, h, d, col, x, y, z, rx, ry, rz) => put(boxGeo(THREE, w, h, d), col, x, y, z, rx, ry, rz) };
}

// ---- flags, drawn in a frame: the hoist along local y from 0 down to -H, the fly along +x, thin in z
function flag(THREE, F, kind, W, H) {
  const band = (y0, y1, col) => F.box(W, (y1 - y0) * H, 0.025, col, W / 2, -(y0 + y1) / 2 * H, 0);
  const star = (x, y, r, col) => { for (const z of [-0.016, 0.016]) F.put(starGeo(THREE), col, x, y, z, 0, 0, 0, r, r, 0.08); };
  if (kind === 'nl') { band(0, 1 / 3, C.nlR); band(1 / 3, 2 / 3, C.nlW); band(2 / 3, 1, C.nlB); }
  else if (kind === 'oranje') { band(0, 1, C.oranje); }
  else if (kind === 'ams') { band(0, 1 / 3, 0xd8202a); band(1 / 3, 2 / 3, C.black); band(2 / 3, 1, 0xd8202a); // the city flag: three white Andreaskruisen in the black band
    for (const fx of [0.3, 0.5, 0.7]) for (const a of [0.785, -0.785]) for (const z of [-0.016, 0.016]) F.box(H * 0.3, H * 0.055, 0.01, C.nlW, W * fx, -H / 2, z, 0, 0, a); }
  else if (kind === 'sr') { band(0, 0.2, C.srG); band(0.2, 0.3, C.nlW); band(0.3, 0.7, C.srR); band(0.7, 0.8, C.nlW); band(0.8, 1, C.srG); star(W / 2, -H / 2, H * 0.17, C.srY); }
  else if (kind === 'cw') { band(0, 5 / 8, C.cwB); band(5 / 8, 6 / 8, C.cwY); band(6 / 8, 1, C.cwB); star(W * 0.12, -H * 0.14, H * 0.07, C.nlW); star(W * 0.24, -H * 0.3, H * 0.1, C.nlW); }
}
// a pole from (x0, y0, z0) along d, L long
function polePart(THREE, K, x0, y0, z0, d, L, col) { const Y = d.clone().normalize(), X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3().crossVectors(X, Y).normalize(); X.crossVectors(Y, Z);
  const M = new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(x0 + d.x * L / 2, y0 + d.y * L / 2, z0 + d.z * L / 2); frame(THREE, K, M).put(cylGeo(THREE, 0.03, 0.03, 1, 6), col, 0, 0, 0, 0, 0, 0, 1, L, 1); }
// a flag on a pole sticking out of a facade at (x, y, z), out towards +z (dir 1) or -z (dir -1); the fly goes along the street (fly 1 east, -1 west)
function facadeFlag(THREE, K, kind, x, y, z, dir = 1, fly = 1, W = 1.65, H = 1.1) {
  const a = 0.5, d = new THREE.Vector3(0, Math.sin(a), dir * Math.cos(a)), L = 2.3, tip = new THREE.Vector3(x, y, z).addScaledVector(d, L);
  K.box(0.12, 0.2, 0.14, 0x2a2c30, x, y, z); polePart(THREE, K, x, y, z, d, L, 0xf4f2ec);
  const X = new THREE.Vector3(fly, -0.2, 0).normalize(), Y = d.clone(), Z = new THREE.Vector3().crossVectors(X, Y).normalize(); X.crossVectors(Y, Z).normalize();
  flag(THREE, frame(THREE, K, new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(tip.x, tip.y - 0.05, tip.z)), kind, W, H);
  K.geo(sphere(THREE), C.gold, tip.x, tip.y + 0.03, tip.z, 0, 0, 0, 0.055, 0.055, 0.055);
}
// a flag hung flat over a sill or a railing, against the facade (z), facing +z (dir 1)
function draped(THREE, K, kind, x, y, z, dir = 1, W = 1.4, H = 0.95) { const M = new THREE.Matrix4().makeRotationY(dir > 0 ? 0 : Math.PI).setPosition(x - dir * W / 2, y, z + dir * 0.06); flag(THREE, frame(THREE, K, M), kind, W, H); }

// ---- a string over the street, from (x, z0) to (x, z1), sagging; hang(t, x, y, z, i) puts what hangs on it
function string(K, x, z0, z1, y0, sag, n, hang, col = 0x2a2a2a) {
  for (let i = 0; i <= n; i++) { const t = i / n, z = z0 + (z1 - z0) * t, y = y0 - Math.sin(t * Math.PI) * sag;
    if (i < n) { const t2 = (i + 1) / n, y2 = y0 - Math.sin(t2 * Math.PI) * sag, dz = (z1 - z0) / n; K.box(0.014, 0.014, Math.hypot(dz, y2 - y) + 0.01, col, x, (y + y2) / 2, z + dz / 2, 0, Math.atan2(-(y2 - y), dz), 0); }
    hang(t, x, y, z, i); }
}
function pennant(THREE, K, col, x, y, z, i, size = 0.6) { K.geo(pennantGeo(THREE), col, x, y - 0.01, z, 0, 0, (i % 2 ? 1 : -1) * 0.85, size, size, size); } // blown about, so they show from above

// ---- small things
function lantern(THREE, K, Gl, x, y, z, glass, s = 1) { // a fanous: brass frame, coloured glass that glows, a dome and a ring
  K.cyl(0.02, 0.02, 0.12 * s, C.brass, x, y + 0.04 * s, z, 5);
  K.cyl(0.03 * s, 0.13 * s, 0.13 * s, C.brass, x, y - 0.06 * s, z, 6); K.cyl(0.13 * s, 0.13 * s, 0.03 * s, C.brass, x, y - 0.13 * s, z, 6);
  for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; K.box(0.018 * s, 0.26 * s, 0.018 * s, C.brass, x + Math.cos(a) * 0.115 * s, y - 0.28 * s, z + Math.sin(a) * 0.115 * s); }
  Gl.cyl(0.105 * s, 0.09 * s, 0.25 * s, glass, x, y - 0.28 * s, z, 6);
  K.cyl(0.12 * s, 0.05 * s, 0.07 * s, C.brass, x, y - 0.44 * s, z, 6); K.cyl(0.012 * s, 0.012 * s, 0.1 * s, C.brass, x, y - 0.52 * s, z, 4);
}
function birdcage(K, x, y, z) { // a twatwa's cage: a wooden box of bars, a cloth over the top
  K.box(0.36, 0.03, 0.26, 0x6a4a2a, x, y - 0.34, z); K.box(0.36, 0.03, 0.26, 0x6a4a2a, x, y, z);
  for (let k = 0; k < 6; k++) { K.box(0.012, 0.33, 0.012, 0xd8c8a0, x - 0.16 + k * 0.064, y - 0.17, z + 0.12); K.box(0.012, 0.33, 0.012, 0xd8c8a0, x - 0.16 + k * 0.064, y - 0.17, z - 0.12); }
  K.box(0.34, 0.04, 0.24, 0x2a6a3a, x, y + 0.03, z - 0.04); K.box(0.08, 0.07, 0.05, 0x2a2a2a, x, y - 0.2, z); K.box(0.04, 0.03, 0.03, 0xd8a020, x + 0.05, y - 0.19, z); K.box(0.02, 0.12, 0.02, 0x3a3a3a, x, y + 0.1, z);
}
function crates(K, x, z, r, n, fruit) { // the groenteboer's or the toko's display: green crates on a trestle, heaped
  K.box(n * 0.62 + 0.1, 0.06, 0.7, 0x8a6a4a, x, 0.7, z); for (const dx of [-n * 0.3, n * 0.3]) K.box(0.06, 0.7, 0.6, 0x5a4a3a, x + dx, 0.35, z);
  for (let i = 0; i < n; i++) { const cx = x + (i - (n - 1) / 2) * 0.62; K.box(0.56, 0.18, 0.6, [0x2f7a3a, 0x3a5aa8, 0x2f7a3a][i % 3], cx, 0.82, z, 0, -0.18);
    const f = fruit[(i + ((r() * 9) | 0)) % fruit.length]; for (let q = 0; q < 6; q++) K.geo(blobGeoS, f, cx - 0.18 + (q % 3) * 0.18, 0.93 + (q > 2 ? 0.04 : 0), z - 0.1 + (q > 2 ? 0.15 : 0), q, q * 1.3, 0, 0.1, 0.09, 0.1); }
}
let blobGeoS = null;
function teaTable(THREE, K, x, z) { // two plastic chairs and a little table with a tray of glasses and a teapot
  K.cyl(0.32, 0.32, 0.04, 0xf2f0ea, x, 0.62, z, 12); K.cyl(0.03, 0.03, 0.6, 0x8a8e94, x, 0.31, z, 6);
  K.cyl(0.2, 0.2, 0.02, C.brass, x, 0.65, z, 12); K.geo(sphere(THREE), 0xd8d8d0, x + 0.05, 0.72, z, 0, 0, 0, 0.07, 0.06, 0.07); K.cyl(0.01, 0.015, 0.08, 0xd8d8d0, x + 0.13, 0.73, z, 4, 0, 0, -0.8);
  for (const [dx, dz] of [[-0.08, 0.07], [-0.1, -0.06]]) K.cyl(0.025, 0.02, 0.06, 0x9a3a1a, x + dx, 0.69, z + dz, 6);
  for (const s of [-1, 1]) { const cx = x + s * 0.55; K.box(0.42, 0.04, 0.42, 0xf4f2ec, cx, 0.42, z); K.box(0.04, 0.42, 0.42, 0xf4f2ec, cx + s * 0.2, 0.62, z); for (const ex of [-0.18, 0.18]) for (const ez of [-0.18, 0.18]) K.box(0.03, 0.42, 0.03, 0xe8e6e0, cx + ex, 0.21, z + ez); }
}
function dominoTable(K, x, z, r) { // a square table, four stools, the stones laid out in a line and a hand of seven at each seat
  K.box(0.9, 0.05, 0.9, 0x8a5a3a, x, 0.74, z); for (const ex of [-0.4, 0.4]) for (const ez of [-0.4, 0.4]) K.box(0.05, 0.72, 0.05, 0x5a3a2a, x + ex, 0.36, z + ez);
  for (let i = 0; i < 7; i++) K.box(0.05, 0.015, 0.1, 0xf4f2ec, x - 0.24 + i * 0.08, 0.775, z + (i % 2 ? 0.02 : -0.02), i % 3 ? 0 : Math.PI / 2);
  for (const [dx, dz] of [[0, -0.68], [0, 0.68], [-0.68, 0], [0.68, 0]]) K.cyl(0.2, 0.2, 0.46, [0x2a5aa8, 0xc8402e, 0x2f7a3a, 0xe8b020][((r() * 4) | 0)], x + dx, 0.23, z + dz, 10);
}
function oilDrum(K, x, z) { // a barbecue from an oil drum cut lengthwise, on legs, the coals glowing, a grill on top
  K.cyl(0.3, 0.3, 0.9, 0x2a2c30, x, 0.75, z, 10, 0, 0, Math.PI / 2); K.box(0.86, 0.04, 0.5, 0xc8401e, x, 0.86, z); K.box(0.9, 0.02, 0.56, 0x6a6e72, x, 0.95, z);
  for (const ex of [-0.38, 0.38]) for (const ez of [-0.22, 0.22]) K.box(0.04, 0.6, 0.04, 0x2a2c30, x + ex, 0.3, z + ez);
  for (let i = 0; i < 4; i++) K.box(0.16, 0.03, 0.08, 0x8a3a1a, x - 0.25 + i * 0.17, 0.98, z + (i % 2 ? 0.08 : -0.08));
}
function speaker(K, x, z, h = 1.1) { K.box(0.6, h, 0.5, 0x1a1a1c, x, h / 2, z); for (let i = 0; i < 2; i++) { K.cyl(0.18, 0.18, 0.02, 0x3a3c40, x, h * (0.3 + i * 0.42), z + 0.26, 12, Math.PI / 2); K.cyl(0.06, 0.06, 0.03, 0x6a6e72, x, h * (0.3 + i * 0.42), z + 0.27, 8, Math.PI / 2); } }
function bakfiets(THREE, K, x, z, col, r) { // a Babboe-style bakfiets: the wooden box in front, a kid's seat, two front wheels
  for (const [dx, dz, rr] of [[0.75, -0.3, 0.22], [0.75, 0.3, 0.22], [-0.65, 0, 0.32]]) K.geo(once('wheel', () => new THREE.TorusGeometry(1, 0.1, 4, 12)), 0x1e2024, x + dx, rr, z + dz, 0, 0, 0, rr, rr, rr);
  K.box(0.8, 0.45, 0.7, col, x + 0.62, 0.55, z); K.box(0.74, 0.04, 0.64, 0x8a6a4a, x + 0.62, 0.78, z); K.box(1.0, 0.05, 0.05, 0x2a2c30, x - 0.15, 0.5, z, 0, 0, 0.3);
  K.box(0.05, 0.6, 0.05, 0x2a2c30, x - 0.45, 0.65, z, 0, 0, -0.2); K.box(0.22, 0.06, 0.1, 0x1e2024, x - 0.48, 0.97, z); K.box(0.05, 0.05, 0.6, 0x2a2c30, x + 0.1, 1.05, z);
  if (r() < 0.6) K.box(0.25, 0.3, 0.3, [0xe8862c, 0x5ac0c0, 0xe0607a][(r() * 3) | 0], x + 0.5, 0.92, z);
}
function bigPlant(THREE, K, x, z, s = 1) { K.cyl(0.26 * s, 0.2 * s, 0.45 * s, C.terra, x, 0.22 * s, z, 10); for (let i = 0; i < 6; i++) { const a = i * 1.05; K.geo(blob(THREE), i % 2 ? 0x2f6a34 : 0x4a8a3a, x + Math.cos(a) * 0.2 * s, (0.7 + (i % 3) * 0.18) * s, z + Math.sin(a) * 0.2 * s, a, a, 0, 0.26 * s, 0.12 * s, 0.2 * s); } }
function palletBench(K, x, z, ry = 0) { const c = Math.cos(ry), s = Math.sin(ry), at = (dx, dz) => [x + dx * c + dz * s, z - dx * s + dz * c];
  for (let i = 0; i < 2; i++) { const [px, pz] = at(0, 0); K.box(1.2, 0.14, 0.8, 0xc8a878, px, 0.08 + i * 0.16, pz, ry); }
  { const [px, pz] = at(0, -0.36); K.box(1.2, 0.5, 0.1, 0xb89868, px, 0.55, pz, ry); } { const [px, pz] = at(-0.3, 0.05); K.box(0.4, 0.1, 0.4, [0xe8862c, 0x5ac0c0, 0xe8d8a0][Math.abs(Math.round(x)) % 3], px, 0.4, pz, ry); } }
function chalkBoard(K, x, z, ry = 0) { K.box(0.5, 0.8, 0.04, 0x1e2a24, x, 0.45, z, ry, 0.18); K.box(0.54, 0.84, 0.03, 0x8a6a4a, x, 0.45, z - 0.01, ry, 0.18); K.box(0.36, 0.03, 0.01, 0xf4f2ec, x, 0.62, z + 0.03, ry, 0.18); K.box(0.28, 0.03, 0.01, 0xe8b020, x, 0.5, z + 0.04, ry, 0.18); }
function tulipBucket(K, THREE, x, z, n, r) { for (let i = 0; i < n; i++) { const bx = x + (i - (n - 1) / 2) * 0.42; K.cyl(0.17, 0.13, 0.32, 0x8a8e94, bx, 0.16, z, 10);
  const col = [0xd8202a, 0xf2c31a, 0xe8607a, 0xf08a1a, 0xf4f2ec, 0x8a3aa0][((r() * 6) | 0)]; for (let q = 0; q < 7; q++) { const a = q * 0.9; K.box(0.012, 0.3, 0.012, 0x4a7a30, bx + Math.cos(a) * 0.07, 0.45, z + Math.sin(a) * 0.07); K.cyl(0.04, 0.025, 0.08, col, bx + Math.cos(a) * 0.08, 0.63, z + Math.sin(a) * 0.08, 6); } } }
function klompen(K, x, z) { for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const kx = x - 0.45 + i * 0.3 + s * 0.06; K.box(0.11, 0.1, 0.3, [0xf2c31a, 0xf4f2ec, 0xd8202a, 0x3a7ac0][i], kx, 0.2 + (i % 2) * 0.3, z, 0); K.box(0.09, 0.05, 0.08, 0x2a2a2a, kx, 0.26 + (i % 2) * 0.3, z - 0.05); }
  K.box(1.3, 0.04, 0.4, 0x8a6a4a, x, 0.14, z); K.box(1.3, 0.04, 0.4, 0x8a6a4a, x, 0.44, z); for (const dx of [-0.62, 0.62]) K.box(0.04, 0.8, 0.4, 0x6a4a2a, x + dx, 0.4, z); }
function cheeseBarrel(K, x, z) { K.cyl(0.32, 0.28, 0.75, 0x7a5a3a, x, 0.38, z, 12); for (const y of [0.15, 0.6]) K.cyl(0.33, 0.33, 0.04, 0x3a3a3a, x, y, z, 12); for (let i = 0; i < 3; i++) K.cyl(0.24 - i * 0.03, 0.24 - i * 0.03, 0.1, i === 1 ? 0xd8202a : 0xf0c040, x, 0.81 + i * 0.1, z, 14); }
function dish(K, x, y, z, dir = 1) { // a satellite dish on a wall bracket, looking south-up at the sky
  K.box(0.06, 0.06, 0.4, 0x8a8e94, x, y, z + dir * 0.2); K.cyl(0.36, 0.24, 0.07, 0xe8e6e0, x, y + 0.1, z + dir * 0.4, 12, dir * 1.0); K.box(0.03, 0.03, 0.42, 0x6a6e72, x, y + 0.22, z + dir * 0.55, -dir * 0.7); K.box(0.07, 0.07, 0.09, 0x3a3c40, x, y + 0.36, z + dir * 0.68); }
function rug(K, x, y, z, r, dir = 1) { // a carpet airing over a railing or a sill: a field, a border, a medallion
  const W = 1.0 + r() * 0.4, H = 0.9 + r() * 0.5, f = [0x8a1a1e, 0x1f2a5a, 0xa8402a, 0x2a4a3a][(r() * 4) | 0], b = [0xe8d8b0, 0xd4a83a, 0x1a1a2a][(r() * 3) | 0];
  K.box(W, H, 0.03, b, x, y - H / 2, z + dir * 0.04); K.box(W - 0.16, H - 0.16, 0.03, f, x, y - H / 2, z + dir * 0.06); K.box(W * 0.28, H * 0.34, 0.03, b, x, y - H / 2, z + dir * 0.075, 0, 0, 0.785);
  for (let i = 0; i < 6; i++) K.box(0.02, 0.1, 0.02, b, x - W / 2 + 0.08 + i * (W - 0.16) / 5, y - H - 0.04, z + dir * 0.05); }
function hanger(THREE, K, x, y, z) { // macramé: three cords from a hook, a terracotta pot, something trailing
  K.box(0.04, 0.04, 0.35, 0x2a2c30, x, y, z - 0.17); for (let k = 0; k < 3; k++) { const a = k * 2.09; K.box(0.012, 0.6, 0.012, C.rope, x + Math.cos(a) * 0.08, y - 0.3, z + Math.sin(a) * 0.08, Math.sin(a) * 0.1, 0, -Math.cos(a) * 0.1); }
  K.cyl(0.14, 0.1, 0.18, C.terra, x, y - 0.66, z, 10); for (let q = 0; q < 5; q++) K.geo(blob(THREE), q % 2 ? 0x3f7a3a : 0x5a9a44, x + Math.cos(q * 1.3) * 0.1, y - 0.6 - (q % 3) * 0.12, z + Math.sin(q * 1.3) * 0.1, q, q, 0, 0.1, 0.12 + (q % 3) * 0.05, 0.1); }

// ---- the neon atlas (Hipsterheuvel): one canvas, every slogan its own strip
const NEON_LINES = [['GOOD VIBES', '#ff5ac8'], ['OAT ME', '#5af0ff'], ['PLANT BASED', '#7aff7a'], ['SLOW LIVING', '#ffd84a'], ['BUT FIRST, KOFFIE', '#ff8a4a'], ['NO WIFI · PRAAT', '#5af0ff'], ['HAVER > KOE', '#ff5ac8'], ['MADE IN NOORD', '#ffd84a']];
function neonMat(THREE) { if (NEON) return NEON; const c = document.createElement('canvas'); c.width = 512; c.height = 64 * NEON_LINES.length; const g = c.getContext('2d');
  g.clearRect(0, 0, c.width, c.height); g.textAlign = 'center'; g.textBaseline = 'middle';
  NEON_LINES.forEach(([t, col], i) => { g.font = 'italic 700 40px "Brush Script MT", "Segoe Script", cursive, sans-serif'; g.shadowColor = col; g.shadowBlur = 14; g.fillStyle = col; for (let k = 0; k < 2; k++) g.fillText(t, 256, 32 + i * 64, 490); g.shadowBlur = 0; g.fillStyle = '#ffffff'; g.globalAlpha = 0.7; g.fillText(t, 256, 32 + i * 64, 490); g.globalAlpha = 1; });
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; NEON = new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, toneMapped: false }); return NEON; }
function neonGeo(THREE, i, w) { return once('neon' + i + '|' + w, () => { const g = new THREE.PlaneGeometry(w, w / 8 * 1.1), uv = g.attributes.uv, n = NEON_LINES.length; for (let k = 0; k < uv.count; k++) uv.setY(k, 1 - (i + 1 - uv.getY(k)) / n); return g; }); }
const basic = (THREE) => BASIC || (BASIC = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));

// ---- what each quarter hangs over its streets
const LOOK = {
  sand: { strings: 'ramadan', flags: null, wall: 'flats', ground: 'souk' },
  docks: { strings: 'srcw', flags: ['sr', 'cw'], wall: 'docks', ground: 'docks' },
  nosh: { strings: 'festoon', flags: null, wall: 'hip', ground: 'hip' },
  lampas: { strings: 'nl', flags: ['nl', 'ams', 'nl'], wall: 'nl', ground: 'nl' },
  haag: { strings: 'haag', flags: ['nl'], wall: 'haag', ground: 'haag' },
};
export const CART_SIGN = { sand: 'FALAFEL', docks: 'ROTI · BARA · POM', nosh: 'COLD BREW' };
export const BANNER = { sand: [['AHLAN WA SAHLAN', 46], ['أهلاً وسهلاً · WELKOM', 40]], docks: [['BON BINI · FA YU DE?', 44], ['WELKOM IN DE DOKKEN', 34]], nosh: [['WELKOM IN NOORD', 46], ['fiets · deel · ademhaal', 30]], lampas: [['WELKOM IN DE OUDE KAASWIJK', 40], ['sinds 1275 · gezellig', 30]], haag: [['WELKOM IN DEN KAAS', 46], ['gelieve niet te rennen', 30]] };
const BANNER_COL = { sand: ['#1f4a5a', '#f2d68a'], docks: ['#377e3f', '#f4f2ec'], nosh: ['#f4ece0', '#2a2a2a'], lampas: ['#ae1c28', '#f4f2ec'], haag: ['#1f5a34', '#f2d23a'] };

// a clipped box ball in a white planter: Den Kaas has one on each side of every door
function boxBall(THREE, K, x, z, s = 1) { K.box(0.44 * s, 0.42 * s, 0.44 * s, 0xf4f2ec, x, 0.21 * s, z); K.geo(blob(THREE), 0x2f6a34, x, 0.68 * s, z, 0, 0, 0, 0.32 * s, 0.32 * s, 0.32 * s); }
function stretchStrings(d, key, K, Gl, x, z0, z1, k, up = 0) { // up: higher, over the wires of the tram
  const { THREE, low } = d, L = LOOK[key]; if (!L) return; const n = low ? 14 : 20;
  if (L.strings === 'ramadan') { // warm lampjes, and every third one a gold crescent, a star or a lantern
    string(K, x, z0, z1, 5.7, 0.7, n, (t, sx, y, z, i) => { if (i === 0 || i === n) return; Gl.geo(sphere(THREE), 0xffe0a0, sx, y - 0.05, z, 0, 0, 0, 0.075, 0.075, 0.075);
      if (i % 3 === 1) { const kind = ((i - 1) / 3 + k) % 3 | 0; if (kind === 0) K.geo(crescentGeo(THREE), C.gold, sx, y - 0.45, z, -0.6, 0, 0.5, 0.32, 0.32, 0.32); else if (kind === 1) K.geo(starGeo(THREE), C.gold, sx, y - 0.42, z, -0.6, 0, 0, 0.28, 0.28, 0.28); else lantern(THREE, K, Gl, sx, y - 0.02, z, [0xff6a40, 0x40e890, 0xffc040][(i + k) % 3], 1.7);
        K.box(0.01, 0.16, 0.01, C.gold, sx, y - 0.1, z); } }, 0x3a3020); }
  else if (L.strings === 'srcw') { // vlaggetjes: the Surinamese green-white-red-yellow and the Curaçaose blue and yellow
    const P = k % 2 ? [C.srG, C.nlW, C.srR, C.srY] : [C.cwB, C.cwY, C.cwB, C.nlW];
    string(K, x, z0, z1, 5.6, 0.6, n, (t, sx, y, z, i) => { if (i < n) pennant(THREE, K, P[i % 4], sx, y, z + (z1 - z0) / n / 2, i); }); }
  else if (L.strings === 'festoon') { // big round bulbs on a black cable, zig-zag over the street
    const nn = low ? 8 : 12; for (const dx of [-2.2, 2.2]) { string(K, x + dx, z0, z1, 5.4 + dx * 0.05, 1.0, nn, () => {}, 0x1a1a1a);
    for (let i = 1; i < nn; i++) { const t = i / nn, z = z0 + (z1 - z0) * t, y = 5.4 + dx * 0.05 - Math.sin(t * Math.PI) * 1.0; K.box(0.025, 0.14, 0.025, 0x1a1a1a, x + dx, y - 0.07, z); Gl.geo(sphere(THREE), 0xffd890, x + dx, y - 0.24, z, 0, 0, 0, 0.12, 0.15, 0.12); } } }
  else if (L.strings === 'nl' || L.strings === 'haag') { if (L.strings === 'haag' && k % 2) return; /* Den Kaas: the town's green and yellow, and not on every lamp, that would be shouting */ const P = L.strings === 'haag' ? [0x2a7a44, 0xf2d23a] : [C.nlR, C.nlW, C.nlB, C.oranje], pn = P.length;
    string(K, x, z0, z1, 5.6 + up, 0.6, n, (t, sx, y, z, i) => { if (i < n) pennant(THREE, K, P[i % pn], sx, y, z + (z1 - z0) / n / 2, i); }); }
}
// what hangs on one house front (x, w) at facade z F (dir: which way the front faces), h its height; r a seeded random
function facade(d, key, K, Gl, x, w, F, dir, h, shop, r, NK) {
  const { THREE, low } = d, L = LOOK[key], edge = x + (r() < 0.5 ? -1 : 1) * (w / 2 - 0.45);
  if (!L) return;
  if (L.wall === 'flats') { // satellite dishes and carpets on the galleries, a brass lantern by a shop door
    const nd = r() < 0.75 ? 1 + ((r() * (low ? 1 : 3)) | 0) : 0; for (let i = 0; i < nd; i++) dish(K, x - w / 2 + 0.6 + r() * (w - 1.2), 4.4 + ((r() * 3) | 0) * 2.7, F, dir);
    if (r() < 0.45) rug(K, x - w / 2 + 0.9 + r() * (w - 1.8), 4.9 + ((r() * 2) | 0) * 2.7, F, r, dir);
    if (shop) { lantern(THREE, K, Gl, x - w / 2 + 0.4, 3.3, F + dir * 0.35, 0xffb050, 1.3); K.box(0.04, 0.04, 0.35, C.brass, x - w / 2 + 0.4, 3.34, F + dir * 0.17); }
    return; }
  if (L.wall === 'docks') {
    if (r() < 0.38) facadeFlag(THREE, K, L.flags[(r() * 2) | 0], edge, 4.6, F, dir, edge > x ? -1 : 1);
    else if (r() < 0.35) draped(THREE, K, L.flags[(r() * 2) | 0], x + (r() - 0.5) * (w - 2), 5.6 + ((r() * 2) | 0) * 2.6, F, dir);
    if (r() < 0.4 && !shop) { const bx = x + (r() - 0.5) * (w - 1.2); K.box(0.04, 0.04, 0.4, 0x2a2c30, bx, 2.65, F + dir * 0.2); birdcage(K, bx, 2.6, F + dir * 0.42); }
    return; }
  if (L.wall === 'hip') {
    if (NK && r() < 0.5) { const i = (r() * NEON_LINES.length) | 0, nw = Math.min(3.4, w - 0.6); NK.geo(neonGeo(THREE, i, nw), 0xffffff, x, 4.5 + ((r() * 2) | 0) * 1.8, F + dir * 0.06, 0, dir > 0 ? 0 : Math.PI, 0); }
    if (r() < 0.5) hanger(THREE, K, edge, 3.9, F + dir * 0.4);
    if (r() < 0.25) { for (let k = 0; k < 4; k++) K.box(w * 0.22, 0.9, 0.02, [0xff8fb8, 0x5ac0c0, 0xf2c31a, 0x7aa85a][(k + ((r() * 4) | 0)) % 4], x - w * 0.33 + k * w * 0.22, 0.95, F + dir * 0.02); } // a painted mural on the plinth
    return; }
  if (L.wall === 'haag') { if (r() < 0.3) facadeFlag(THREE, K, 'nl', edge, 4.5, F, dir, edge > x ? -1 : 1); // a flag here and there, a brass plate at every door and a coach lamp beside it
    if (!shop) { K.box(0.34, 0.24, 0.03, C.brass, x + w * 0.18, 1.6, F + dir * 0.02); K.box(0.16, 0.3, 0.16, 0x1a1c20, x - w * 0.2, 2.3, F + dir * 0.12); Gl.box(0.1, 0.2, 0.1, 0xffe0a0, x - w * 0.2, 2.3, F + dir * 0.2); } return; }
  if (L.wall === 'nl') { if (r() < 0.5) facadeFlag(THREE, K, L.flags[(r() * 3) | 0], edge, 4.5, F, dir, edge > x ? -1 : 1); }
}
// on the pavement against a house front without a shop: what the quarter puts outside
function stoepje(d, key, K, x, F, dir, r) {
  const { THREE } = d, L = LOOK[key], z = F + dir * 0.55; if (!L) return null;
  const g = L.ground, q = r();
  if (g === 'souk') { if (q < 0.4) { crates(K, x, F + dir * 0.45, r, 3, [0xe8862c, 0xd8202a, 0x7aa83a, 0xf2c31a, 0x6a2a4a]); return [1.1, 0.45]; } if (q < 0.7) { teaTable(THREE, K, x, z); return [0.9, 0.4]; } return null; }
  if (g === 'docks') { if (q < 0.3) { dominoTable(K, x, F + dir * 0.85, r); return [0.9, 0.9]; } if (q < 0.48) { oilDrum(K, x, z); return [0.55, 0.35]; } if (q < 0.6) { speaker(K, x, F + dir * 0.35); return [0.35, 0.3]; }
    if (q < 0.78) { crates(K, x, F + dir * 0.45, r, 3, [0x4a8a2a, 0xe8b020, 0x6a4a2a, 0xc8401e]); return [1.1, 0.45]; } return null; }
  if (g === 'hip') { if (q < 0.32) { bakfiets(THREE, K, x, F + dir * 0.7, [0x2a6a5a, 0xe8d8b0, 0x3a3a3a, 0xc8603a][(r() * 4) | 0], r); return [1.2, 0.45]; } if (q < 0.55) { bigPlant(THREE, K, x, F + dir * 0.4, 1.1); return [0.35, 0.3]; }
    if (q < 0.75) { palletBench(K, x, F + dir * 0.5, dir > 0 ? 0 : Math.PI); return [0.65, 0.45]; } if (q < 0.9) { chalkBoard(K, x, F + dir * 0.9); return null; } return null; }
  if (g === 'haag') { if (q < 0.45) { for (const dx of [-0.55, 0.55]) boxBall(THREE, K, x + dx, F + dir * 0.38); return [0.85, 0.3]; } if (q < 0.6) { boxBall(THREE, K, x, F + dir * 0.38); return [0.3, 0.3]; } return null; }
  if (g === 'nl') { if (q < 0.25) { tulipBucket(K, THREE, x, F + dir * 0.35, 3, r); return [0.7, 0.25]; } if (q < 0.42) { cheeseBarrel(K, x, F + dir * 0.4); return [0.35, 0.35]; } if (q < 0.55) { klompen(K, x, F + dir * 0.3); return [0.7, 0.25]; } return null; }
  return null;
}

// ---------------------------------------------------------------- a district town (js/wijk.js)
export function dressTown(d, key, P) {
  const { THREE, scene, low } = d; if (!LOOK[key]) return;
  blobGeoS = blob(THREE);
  const { O, SZ, RW, PV, X0, X1, XS, rot, fronts } = P, HF = RW + PV /* the house fronts, from the middle of the street */, up = P.wire ? 1.5 : 0, clearX = (x, m) => XS.every((X) => Math.abs(x - X) > m) && rot.every((X) => Math.abs(x - X) > m + 7);
  for (let sa = X0; sa < X1; sa += 40) {
    const K = d.kit(), Gl = d.kit(), NK = key === 'nosh' ? d.kit() : null, inS = (x) => x >= sa && x < sa + 40, r = rng(sa * 7 + 13 + key.length * 101);
    // over the streets: midway between two lamps (js/wijk.js LAMPX, four to a block) and halfway to them, every other gap on a phone
    SZ.forEach((zs, si) => { let k = si; for (const x of XS.slice(0, -1).flatMap((X) => (low ? [21.5, 39.5, 56] : [17, 26, 35, 44, 52.5, 59.5]).map((q) => X + q))) if (k++, inS(x) && clearX(x, 9)) { // 4 m or more off the lamps
      const pl = P.plein && P.plein(x, zs), za = pl === 'n' ? zs - RW - 0.6 : zs - HF + 0.2, zb = pl === 's' ? zs + RW + 0.6 : zs + HF - 0.2; // the plein side has no houses: the string ends on a pole at the kerb
      if (pl) K.cyl(0.05, 0.07, 5.8 + up, 0xf4f2ec, O.x + x, 2.9 + up / 2, O.z + (pl === 'n' ? za : zb), 6);
      stretchStrings(d, key, K, Gl, O.x + x, O.z + za, O.z + zb, k, up); } });
    // the house fronts on the north side of each street (the ones that face the camera)
    for (const f of fronts) { if (!inS(f.x)) continue; const rr = rng(Math.round(f.x * 13 + f.zs * 7) + key.length), Fz = O.z + f.zs - HF;
      facade(d, key, K, Gl, O.x + f.x, f.w, Fz, 1, f.h, f.shop, rr, NK);
      if (!f.shop && !low && f.w >= 4.5 && rr() < 0.75) { const px = O.x + f.x + (rr() - 0.5) * (f.w - 2.4), got = stoepje(d, key, K, px, Fz, 1, rr); if (got) d.solid(px - got[0], px + got[0], Fz, Fz + 0.2 + got[1] * 2); } }
    const km = K.build(), gm = Gl.build(basic(THREE)), nm = NK && NK.build(neonMat(THREE)); if (km) { km.castShadow = !low; scene.add(km); } if (gm) { gm.castShadow = false; scene.add(gm); } if (nm) { nm.castShadow = false; nm.receiveShadow = false; nm.renderOrder = 4; scene.add(nm); }
  }
  // the welcome banner, on the facade at the start of the first street (past the afrit)
  const b = BANNER[key], bc = BANNER_COL[key], fb = fronts.find((f) => f.zs === SZ[0] && f.x > 14 && f.w >= 5);
  if (b && fb && d.signTex) { const m = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 1.1), d.lam({ map: d.signTex(b.map(([t, size]) => ({ t, size })), bc[0], bc[1], 640, 136) })); m.position.set(O.x + fb.x, 5.6, O.z + SZ[0] - HF + 0.12); scene.add(m);
    const K = d.kit(); for (const s of [-1, 1]) K.box(0.06, 0.06, 0.2, 0x2a2c30, O.x + fb.x + s * 2.5, 6.15, O.z + SZ[0] - HF + 0.1); const km = K.build(); if (km) scene.add(km); }
}

// ---------------------------------------------------------------- the middle of the plein (js/wijk.js): K the plein's kit, cx/cz its centre
export function dressPlein(d, key, P) {
  const { THREE, scene, low } = d, { K, cx, cz } = P, Gl = d.kit(), r = rng(key.length * 977 + 5); blobGeoS = blob(THREE);
  const done = () => { const gm = Gl.build(basic(THREE)); if (gm) { gm.castShadow = false; scene.add(gm); } };
  if (key === 'sand') { // a zellige fountain: an eight-sided basin in green, blue and white tiles, a column with two bowls
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + Math.PI / 8; K.box(2.9, 0.75, 0.32, [0x1f7a6a, 0xf4f2ec, 0x1f4a8a][i % 3], cx + Math.cos(a) * 3.5, 0.38, cz + Math.sin(a) * 3.5, -a + Math.PI / 2);
      K.box(3.0, 0.1, 0.5, 0xe8dcc0, cx + Math.cos(a) * 3.5, 0.8, cz + Math.sin(a) * 3.5, -a + Math.PI / 2); }
    K.cyl(3.4, 3.4, 0.05, 0x3a8ab0, cx, 0.62, cz, 16); K.cyl(0.35, 0.45, 1.6, 0xe8dcc0, cx, 1.4, cz, 8); K.cyl(1.4, 0.7, 0.3, 0x1f7a6a, cx, 1.6, cz, 12); K.cyl(1.3, 1.3, 0.04, 0x5ab0d0, cx, 1.76, cz, 12);
    K.cyl(0.2, 0.25, 0.8, 0xe8dcc0, cx, 2.2, cz, 8); K.cyl(0.7, 0.35, 0.2, 0x1f4a8a, cx, 2.65, cz, 10); K.geo(sphere(THREE), C.gold, cx, 2.95, cz, 0, 0, 0, 0.16, 0.22, 0.16);
    for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + Math.PI / 4, x = cx + Math.cos(a) * 5.4, z = cz + Math.sin(a) * 5.4; K.cyl(0.06, 0.08, 2.8, 0x2a2c30, x, 1.4, z, 8); K.box(0.5, 0.04, 0.04, 0x2a2c30, x, 2.8, z); lantern(THREE, K, Gl, x + 0.22, 2.8, z, [0xff6a40, 0x40e890, 0xffc040, 0x6aa0ff][i], 1.7); }
    d.solid(cx - 3.8, cx + 3.8, cz - 3.8, cz + 3.8);
    // a spice stall: cones of spice in bowls under a striped awning, lanterns hanging from it
    { const x = cx + 22, z = cz - 5; K.box(3.4, 0.08, 1.4, 0x8a6a4a, x, 0.85, z); for (const ex of [-1.6, 1.6]) for (const ez of [-0.6, 0.6]) K.box(0.08, 2.6, 0.08, 0x6a4a2a, x + ex, 1.3, z + ez);
      for (let i = 0; i < 6; i++) K.box(3.6 / 6, 0.06, 1.8, i % 2 ? 0xf4f2ec : 0xc8402e, x - 1.5 + i * 0.6, 2.62, z, 0, 0.18);
      const SP = [0xc8401e, 0xe8b020, 0x8a5a2a, 0xa8642a, 0x6a7a2a, 0xd8461e, 0x5a2a1a, 0xe0cc98]; for (let i = 0; i < 8; i++) { const bx = x - 1.35 + (i % 4) * 0.9, bz = z + (i < 4 ? -0.3 : 0.3); K.cyl(0.32, 0.22, 0.12, 0x6a4a2a, bx, 0.95, bz, 12); K.cyl(0.02, 0.3, 0.42, SP[i], bx, 1.22, bz, 12); }
      for (const ex of [-1.2, 0, 1.2]) lantern(THREE, K, Gl, x + ex, 2.55, z + 0.8, 0xffc040, 1.1); d.solid(x - 1.75, x + 1.75, z - 0.75, z + 0.75); }
    // tea on a rug, a tawla board between two poufs
    { const x = cx + 21, z = cz + 7; K.box(3.0, 0.02, 2.0, 0x8a1a1e, x, 0.02, z); K.box(2.6, 0.022, 1.6, 0x1f2a5a, x, 0.022, z); K.cyl(0.45, 0.45, 0.04, C.brass, x - 0.6, 0.4, z, 14); K.cyl(0.1, 0.1, 0.36, C.brass, x - 0.6, 0.2, z, 8);
      K.geo(sphere(THREE), 0xd8d8d0, x - 0.55, 0.5, z, 0, 0, 0, 0.09, 0.08, 0.09); for (let i = 0; i < 4; i++) K.cyl(0.03, 0.025, 0.07, 0x9a3a1a, x - 0.75 + (i % 2) * 0.3, 0.45, z + (i < 2 ? -0.18 : 0.18), 6);
      for (const [dx, dz] of [[-1.3, 0], [0.1, 0.6], [0.1, -0.6], [1.2, 0.5]]) K.cyl(0.3, 0.32, 0.36, [0xc8402e, 0xe8b020, 0x2a6a5a, 0x8a3aa0][Math.abs(Math.round(dx * 3)) % 4], x + dx, 0.18, z + dz, 10);
      K.box(0.7, 0.08, 0.5, 0x7a4a2a, x + 0.6, 0.42, z); K.box(0.64, 0.01, 0.44, 0xe8d0a0, x + 0.6, 0.465, z); K.cyl(0.05, 0.05, 0.36, 0x3a2a1a, x + 0.6, 0.2, z, 6); d.solid(x - 1.6, x + 1.5, z - 0.9, z + 0.9); }
    done(); return true; }
  if (key === 'docks') { // a vogeltjeswedstrijd: cages on poles in a ring, both flags on a mast in the middle
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, x = cx + Math.cos(a) * 4.2, z = cz + Math.sin(a) * 4.2; K.cyl(0.04, 0.05, 1.8, 0x6a4a2a, x, 0.9, z, 6); birdcage(K, x, 2.1, z); }
    K.cyl(0.08, 0.1, 7, 0xf4f2ec, cx, 3.5, cz, 8); K.geo(sphere(THREE), C.gold, cx, 7.05, cz, 0, 0, 0, 0.12, 0.12, 0.12);
    for (const [y, kind] of [[6.9, 'sr'], [5.6, 'cw']]) flag(THREE, frame(THREE, K, new THREE.Matrix4().makeRotationZ(-0.12).setPosition(cx + 0.08, y, cz)), kind, 1.9, 1.25);
    K.cyl(1.2, 1.4, 0.3, 0xcfc8b8, cx, 0.15, cz, 10); d.solid(cx - 1.4, cx + 1.4, cz - 1.4, cz + 1.4);
    // dominoes under a party tent, a barbecue drum and a sound system
    { const x = cx + 21, z = cz - 4; for (const ex of [-1.8, 1.8]) for (const ez of [-1.6, 1.6]) K.box(0.06, 2.4, 0.06, 0xd8d8d8, x + ex, 1.2, z + ez); for (let i = 0; i < 4; i++) K.box(4.0, 0.06, 0.9, i % 2 ? 0xf4f2ec : C.srG, x, 2.45, z - 1.35 + i * 0.9);
      dominoTable(K, x - 0.9, z, r); dominoTable(K, x + 0.9, z + 0.3, r); d.solid(x - 1.6, x + 1.6, z - 0.9, z + 1.1); }
    { const x = cx + 20, z = cz + 6; oilDrum(K, x, z); oilDrum(K, x + 1.3, z + 0.2); for (let i = 0; i < 4; i++) K.geo(blob(THREE), 0xb8b4ac, x + 0.2 + i * 0.1, 1.4 + i * 0.45, z - i * 0.12, i, i, 0, 0.25 + i * 0.08, 0.2 + i * 0.05, 0.25 + i * 0.08); d.solid(x - 0.5, x + 1.8, z - 0.4, z + 0.6); }
    { const x = cx + 25.5, z = cz + 6; speaker(K, x, z, 1.4); speaker(K, x, z + 0.7, 1.4); K.box(0.6, 0.6, 0.5, 0x1a1a1c, x, 1.7, z + 0.35); d.solid(x - 0.35, x + 0.35, z - 0.3, z + 1.0); }
    done(); return true; }
  if (key === 'nosh') { // a food truck with a pallet terrace under festoon lights, big plants, a minibieb
    { const x = cx, z = cz - 1; K.box(5.2, 2.2, 2.2, 0x9ad0c0, x, 1.45, z); K.box(5.2, 0.3, 2.2, 0xf4f2ec, x, 2.7, z); K.box(3.2, 1.0, 0.04, 0x2a2c30, x - 0.4, 1.75, z + 1.12); K.box(3.4, 0.08, 0.7, 0x9ad0c0, x - 0.4, 2.35, z + 1.45, 0, 0.5);
      K.box(3.2, 0.08, 0.5, 0xd8c8a8, x - 0.4, 1.25, z + 1.3); for (const ex of [-1.8, 1.8]) for (const ez of [-0.9, 0.9]) K.cyl(0.4, 0.4, 0.25, 0x1e2024, x + ex, 0.4, z + ez, 12, Math.PI / 2);
      K.box(1.0, 1.0, 2.0, 0x8ac0b0, x + 2.9, 1.0, z); K.box(0.04, 0.5, 1.6, 0x2a3a4a, x + 3.42, 1.25, z);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 0.5), d.lam({ map: d.signTex([{ t: 'TACO KOLLEKTIEF', size: 40 }], '#f4f2ec', '#e8607a', 512, 86) })); m.position.set(x - 0.4, 2.55, z + 1.13); scene.add(m); d.solid(x - 2.7, x + 3.5, z - 1.2, z + 1.2); }
    for (const [dx, dz, ry] of [[-3.5, 4.0, 0], [0, 4.6, 0], [3.5, 4.0, 0], [-5.2, 1.0, Math.PI / 2]]) palletBench(K, cx + dx, cz + dz, ry);
    for (const [dx, dz] of [[-4.5, -3.5], [4.8, -3.5], [6.2, 3.2], [-6.4, 4.4]]) bigPlant(THREE, K, cx + dx, cz + dz, 1.5);
    for (const [dx, dz] of [[-6.5, -4.5], [6.5, -4.5], [6.5, 6.2], [-6.5, 6.2]]) { K.cyl(0.05, 0.07, 3.4, 0x2a2c30, cx + dx, 1.7, cz + dz, 6); }
    for (const [a, b] of [[[-6.5, -4.5], [6.5, 6.2]], [[6.5, -4.5], [-6.5, 6.2]], [[-6.5, 6.2], [6.5, 6.2]]]) { const n = 10; for (let i = 0; i <= n; i++) { const t = i / n, x = cx + a[0] + (b[0] - a[0]) * t, z = cz + a[1] + (b[1] - a[1]) * t, y = 3.35 - Math.sin(t * Math.PI) * 0.6;
      if (i < n) { const t2 = (i + 1) / n, x2 = cx + a[0] + (b[0] - a[0]) * t2, z2 = cz + a[1] + (b[1] - a[1]) * t2, y2 = 3.35 - Math.sin(t2 * Math.PI) * 0.6, L = Math.hypot(x2 - x, y2 - y, z2 - z); const M = new THREE.Matrix4().lookAt(new THREE.Vector3(x, y, z), new THREE.Vector3(x2, y2, z2), new THREE.Vector3(0, 1, 0)); const e = new THREE.Euler().setFromRotationMatrix(M); K.box(0.015, 0.015, L, 0x1a1a1a, (x + x2) / 2, (y + y2) / 2, (z + z2) / 2, e.y, e.x, e.z); }
      if (i && i < n) Gl.geo(sphere(THREE), 0xffd890, x, y - 0.12, z, 0, 0, 0, 0.08, 0.1, 0.08); } }
    { const x = cx - 8, z = cz - 6; K.box(0.08, 1.2, 0.08, 0x5a4a3a, x, 0.6, z); K.box(0.7, 0.7, 0.45, 0xe8607a, x, 1.5, z); K.box(0.5, 0.05, 0.3, 0xf4f2ec, x, 1.4, z + 0.1); K.box(0.8, 0.12, 0.55, 0x3a3a3a, x, 1.9, z, 0, 0, 0.0); }
    bakfiets(THREE, K, cx - 9.5, cz + 2, 0x2a6a5a, r); bakfiets(THREE, K, cx + 9, cz - 1, 0xc8603a, r);
    done(); return true; }
  if (key === 'haag') { // the bandstand stays; Willem de Zwijger on his plinth beside it, and a herring cart
    { const x = cx + 21, z = cz - 3; K.box(3.0, 0.3, 3.0, 0xcfc8b8, x, 0.15, z); K.box(1.5, 1.7, 1.5, 0xd8d2c4, x, 1.1, z); K.box(1.8, 0.16, 1.8, 0xcfc8b8, x, 2.0, z); const B = 0x4a6a5a; // bronze gone green
      for (const dx of [-0.16, 0.16]) K.box(0.22, 0.8, 0.26, B, x + dx, 2.5, z); K.box(0.68, 0.8, 0.4, B, x, 3.25, z); K.cyl(0.36, 0.36, 0.1, B, x, 3.7, z, 12); K.geo(blob(THREE), B, x, 3.92, z, 0, 0, 0, 0.2, 0.24, 0.2); K.cyl(0.22, 0.22, 0.1, B, x, 4.12, z, 10);
      K.box(0.18, 0.7, 0.2, B, x - 0.44, 3.2, z + 0.1); K.box(0.16, 0.16, 0.6, B, x + 0.4, 3.45, z + 0.3); /* the finger that says sssh */ K.box(0.9, 0.36, 0.03, C.brass, x, 1.1, z + 0.77); d.solid(x - 1.5, x + 1.5, z - 1.5, z + 1.5);
      for (const [dx, dz] of [[-2.2, -2.2], [2.2, -2.2], [-2.2, 2.2], [2.2, 2.2]]) boxBall(THREE, K, x + dx, z + dz, 1.3); }
    { const x = cx - 14, z = cz - 4; K.box(3.2, 1.1, 1.5, 0xf4f2ec, x, 0.75, z); K.box(3.3, 0.08, 1.7, 0xc8ccd0, x, 1.34, z); for (const dx of [-1.5, 1.5]) K.box(0.07, 1.3, 0.07, 0xc8ccd0, x + dx, 2.0, z); for (let i = 0; i < 7; i++) K.box(3.8 / 7, 0.07, 2.1, i % 2 ? 0xf4f2ec : 0x1f5a34, x - 1.9 + (i + 0.5) * 3.8 / 7, 2.68, z, 0, 0.1);
      for (let i = 0; i < 6; i++) K.box(0.16, 0.05, 0.4, 0xb8c4cc, x - 1.1 + i * 0.42, 1.41, z + 0.2, 0.2); K.cyl(0.2, 0.2, 0.3, 0xf4f2ec, x + 1.3, 1.5, z - 0.2, 10); for (const dx of [-1, 1]) K.cyl(0.32, 0.32, 0.1, 0x1a1c20, x + dx, 0.32, z + 0.78, 12, Math.PI / 2); d.solid(x - 1.7, x + 1.7, z - 0.85, z + 0.85); }
    done(); return false; }
  if (key === 'lampas') { // the bandstand stays; around it a draaiorgel, a kaaskraam and a bloemenkraam
    { const x = cx + 21, z = cz - 5; // the street organ: a painted box on wheels with a gilt front, pipes and a puppet conductor
      K.box(3.0, 2.0, 1.4, 0x8a1a2a, x, 1.4, z); K.box(2.8, 0.5, 1.3, 0x5a1a2a, x, 0.45, z); for (const ex of [-1.1, 1.1]) for (const ez of [-0.72, 0.72]) K.cyl(0.42, 0.42, 0.1, 0x6a4a2a, x + ex, 0.42, z + ez, 14, Math.PI / 2);
      K.box(2.6, 1.7, 0.08, C.gold, x, 1.5, z + 0.72); for (let i = 0; i < 13; i++) { const hh = 0.5 + Math.sin(i / 12 * Math.PI) * 0.7; K.cyl(0.05, 0.05, hh, 0xe8d8a0, x - 0.9 + i * 0.15, 1.3 + hh / 2, z + 0.78, 8); }
      for (const ex of [-1.05, 1.05]) { K.box(0.3, 0.8, 0.06, 0xf4f2ec, x + ex, 1.3, z + 0.78); K.geo(sphere(THREE), 0xf0c8a8, x + ex, 1.82, z + 0.8, 0, 0, 0, 0.12, 0.12, 0.12); K.box(0.22, 0.14, 0.2, 0x1a2a6a, x + ex, 1.98, z + 0.8); }
      K.box(3.2, 0.25, 1.6, C.gold, x, 2.5, z); for (let i = 0; i < 5; i++) K.cyl(0.12, 0.12, 0.3, [0xd8202a, 0x1f4fa0, 0xf4f2ec, 0x1f4fa0, 0xd8202a][i], x - 1.2 + i * 0.6, 2.75, z + 0.5, 8);
      K.box(0.1, 0.1, 0.5, 0x3a3a3a, x + 1.6, 1.4, z + 0.4); K.box(0.06, 0.4, 0.06, 0x3a3a3a, x + 1.62, 1.25, z + 0.62); // the crank
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.36), d.lam({ map: d.signTex([{ t: 'DE GOUDEN KAAS · 1912', size: 40 }], '#8a1a2a', '#f2d68a', 512, 84) })); m.position.set(x, 2.5, z + 0.81); scene.add(m); d.solid(x - 1.6, x + 1.6, z - 0.8, z + 0.9); }
    { const x = cx + 21, z = cz + 6; // the kaaskraam: wheels of Gouda stacked on a trestle under a yellow-white awning
      K.box(3.0, 0.08, 1.2, 0x8a6a4a, x, 0.85, z); for (const ex of [-1.4, 1.4]) for (const ez of [-0.5, 0.5]) K.box(0.08, 2.4, 0.08, 0x6a4a2a, x + ex, 1.2, z + ez);
      for (let i = 0; i < 6; i++) K.box(3.2 / 6, 0.06, 1.5, i % 2 ? 0xf4f2ec : 0xf2c31a, x - 1.33 + i * 0.534, 2.42, z, 0, -0.18);
      for (let i = 0; i < 5; i++) for (let s = 0; s < 1 + (i % 3); s++) K.cyl(0.26, 0.26, 0.14, s === 1 ? 0xd8202a : 0xf0c040, x - 1.1 + i * 0.55, 0.97 + s * 0.15, z, 16);
      d.solid(x - 1.5, x + 1.5, z - 0.6, z + 0.6); }
    { const x = cx - 14, z = cz - 1; // the bloemenkraam: tiers of tulip buckets
      for (let t = 0; t < 3; t++) { K.box(2.6, 0.06, 0.5, 0x6a4a2a, x, 0.3 + t * 0.35, z - 0.5 + t * 0.4); tulipBucket(K, THREE, x, z - 0.5 + t * 0.4, 6, r); }
      K.box(2.8, 0.06, 1.6, 0x2f6a3a, x, 2.3, z - 0.2, 0, 0.12); for (const ex of [-1.3, 1.3]) K.box(0.06, 2.3, 0.06, 0x3a3a3a, x + ex, 1.15, z + 0.5); d.solid(x - 1.4, x + 1.4, z - 0.8, z + 0.7); }
    klompen(K, cx - 14, cz + 4); d.solid(cx - 14.7, cx - 13.3, cz + 3.7, cz + 4.3);
    done(); return false; }
  done(); return false;
}

// ---------------------------------------------------------------- Kipkruidenkwartier: the kade's north row and the Komijnstraat
export function dressKade(d, fronts) { // fronts: [{ x, w }], facade at z -6.5
  const { THREE, scene, low } = d, K = d.kit();
  for (const f of fronts) { const r = rng(Math.round(f.x * 31) + 7); if (r() > (low ? 0.3 : 0.55)) continue; const edge = f.x + (r() < 0.5 ? -1 : 1) * (f.w / 2 - 0.45);
    facadeFlag(THREE, K, r() < 0.7 ? 'nl' : 'ams', edge, 4.5, -6.5, 1, edge > f.x ? -1 : 1); }
  const m = K.build(); if (m) { m.castShadow = !low; scene.add(m); } return m;
}
export function dressKomijn(d, a, b, cross = [], rings = []) { // the Komijnstraat: houses at z -60.5 facing south, the garden wall at -47.5
  const { THREE, scene, low } = d, K = d.kit(), r = rng(Math.round(a) * 3 + 1), clear = (x, m) => cross.every((X) => Math.abs(x - X) > m) && rings.every((X) => Math.abs(x - X) > m + 6);
  for (let x = a + 6; x < b - 3; x += 4 + r() * 6) if (clear(x, 7) && r() < (low ? 0.25 : 0.45)) facadeFlag(THREE, K, r() < 0.65 ? 'nl' : 'ams', x, 4.5, -60.5, 1, r() < 0.5 ? 1 : -1);
  for (let x = a + 15; x < b - 6; x += low ? 60 : 30) if (clear(x, 9)) { // a vlaggenlijn from a house front to a pole on the garden wall
    const P = [C.nlR, C.nlW, C.nlB, C.oranje]; string(K, x, -60.3, -47.9, 5.6, 0.6, low ? 14 : 22, (t, sx, y, z, i) => { if (i < (low ? 14 : 22)) pennant(THREE, K, P[i % 4], sx, y, z + 12.4 / (low ? 14 : 22) / 2, i); });
    K.cyl(0.05, 0.06, 3.4, 0xf4f2ec, x, 4.0, -47.7, 6); }
  const m = K.build(); if (m) { m.castShadow = !low; scene.add(m); } return m;
}

// ---------------------------------------------------------------- inside the raids and De Loods (Tristan 2026-12-24: "Decorate
// raid interiors and Eddy's warehouse"). The joints follow their gang's quarter like the streets: the Paravim Arabic, the
// Abdavissies Surinamese and Curaçaose, the Noshgey hipster, the Lampas and the home joints Dutch. Nothing here is solid and
// nothing stands on the floor but a flat rug: strings under the wall tops, pieces on the north walls (the faces the camera
// sees), a rug on a free patch of floor. One kit mesh, one glow mesh and (Noshgey) one neon mesh per level.
const PARAVIM = ['couscouskade', 'zaatarmarkt', 'sumaksteeg', 'harissahof', 'dadelplein', 'kasbahalgara', 'zandwijk'];
const ABD = ['komijnkade', 'kaneelsilos', 'paprikapakhuis', 'kruidnagelkade', 'peperhaven', 'kurkumaloods', 'saffraanpier', 'nootmuskade', 'smokkelsloot', 'containerchaos', 'kardemomdok', 'docks'];
const NOSH = ['joppiehaven', 'frikandelhaven', 'havermelkhaven', 'kombuchakwartier', 'gembergracht', 'avocadoakkers', 'glutenvrijegaarde', 'quinoaplantage', 'oatoase', 'speltpolder', 'noshgey'];
const HAAG = ['achterkamertje', 'drogegreen', 'goudengraat', 'zoutekakker', 'casinodepier', 'witteboord', 'heeren'];
export function raidKey(id) { return PARAVIM.includes(id) ? 'sand' : ABD.includes(id) ? 'docks' : NOSH.includes(id) ? 'nosh' : HAAG.includes(id) ? 'haag' : id === 'goudenmolen' ? null : 'lampas'; }
const OUT_ROOM = /^(street|terrace|garden|jetty|deck|quay|quayeast|alley|steeg|stairs|yard|court|wharf|bay|boat|pier|dock|lots?|plein|roof|pool|island|tuin|kade|marina|baan|terras|oprit|strand|balkon)/;
const COLD_ROOM = /koel|vries|cold|silo|freez/;

// what hangs on an indoor string (smaller than over the street)
function hangIn(THREE, K, Gl, key, x, z0, z1, y0, sag, n, k) {
  if (key === 'sand') string(K, x, z0, z1, y0, sag, n, (t, sx, y, z, i) => { if (i === 0 || i === n) return; Gl.geo(blob(THREE), 0xffe0a0, sx, y - 0.04, z, 0, 0, 0, 0.065, 0.065, 0.065);
    if (i % 3 === 1) { const kind = ((i - 1) / 3 + k) % 3 | 0; K.box(0.008, 0.1, 0.008, C.gold, sx, y - 0.06, z);
      if (kind === 0) K.geo(crescentGeo(THREE), C.gold, sx, y - 0.3, z, -0.6, 0, 0.5, 0.23, 0.23, 0.23); else if (kind === 1) K.geo(starGeo(THREE), C.gold, sx, y - 0.28, z, -0.6, 0, 0, 0.2, 0.2, 0.2); else lantern(THREE, K, Gl, sx, y - 0.02, z, [0xff6a40, 0x40e890, 0xffc040][(i + k) % 3], 1.2); } }, 0x3a3020);
  else if (key === 'nosh') { const mid = n >> 1; string(K, x, z0, z1, y0, sag, n, (t, sx, y, z, i) => { if (i === 0 || i === n) return; if (i === mid && k % 2 === 0) { hanger(THREE, K, sx, y + 0.02, z); return; } K.box(0.02, 0.08, 0.02, 0x1a1a1a, sx, y - 0.04, z); Gl.geo(blob(THREE), 0xffd890, sx, y - 0.16, z, 0, 0, 0, 0.11, 0.14, 0.11); }, 0x1a1a1a); } // festoon bulbs, a macramé plant on every other string
  else { const P = key === 'docks' ? (k % 2 ? [C.srG, C.nlW, C.srR, C.srY] : [C.cwB, C.cwY, C.cwB, C.nlW]) : [C.nlR, C.nlW, C.nlB, C.oranje];
    string(K, x, z0, z1, y0, sag, n, (t, sx, y, z, i) => { if (i < n) pennant(THREE, K, P[i % 4], sx, y, z + (z1 - z0) / n / 2, i, 0.42); }); }
}
// a piece on a wall at face z F (facing +z), centred on x, its top at about y
function wallPiece(THREE, K, Gl, NK, key, x, y, F, r, i) {
  const f = F + 0.01;
  if (key === 'sand') { const p = i % 4;
    if (p === 0) { K.box(0.95, 0.6, 0.03, C.gold, x, y - 0.3, f + 0.015); K.box(0.85, 0.5, 0.03, [0x1f4a3a, 0x1a1a2a, 0x5a1a1e][(r() * 3) | 0], x, y - 0.3, f + 0.03); // calligraphy in gold on a dark panel
      for (let s = 0; s < 5; s++) K.box(0.08 + r() * 0.2, 0.025, 0.01, C.gold, x - 0.3 + s * 0.15, y - 0.25 - r() * 0.12, f + 0.05, 0, 0, (r() - 0.5) * 1.4); K.box(0.6, 0.02, 0.01, C.gold, x, y - 0.44, f + 0.05); }
    else if (p === 1) rug(K, x, y + 0.1, F, r, 1);
    else if (p === 2) { for (const dx of [-0.32, 0.32]) { K.cyl(0.24, 0.24, 0.02, C.brass, x + dx, y - 0.35, f + 0.01, 16, Math.PI / 2); K.cyl(0.17, 0.17, 0.02, C.copper, x + dx, y - 0.35, f + 0.025, 16, Math.PI / 2); K.cyl(0.06, 0.06, 0.02, C.gold, x + dx, y - 0.35, f + 0.04, 8, Math.PI / 2); } }
    else { K.box(0.04, 0.04, 0.32, C.brass, x, y - 0.1, f + 0.16); lantern(THREE, K, Gl, x, y - 0.12, f + 0.34, [0xffb050, 0x40e890, 0xff6a40][(r() * 3) | 0], 1.1); }
    return; }
  if (key === 'docks') { const p = i % 4;
    if (p === 0 || p === 2) draped(THREE, K, (i >> 1) % 2 ? 'cw' : 'sr', x + 0.55, y, F, 1, 1.1, 0.72);
    else if (p === 1) { K.box(0.04, 0.04, 0.4, 0x2a2c30, x, y - 0.05, f + 0.2); birdcage(K, x, y - 0.12, f + 0.42); }
    else { const P = [0xc8202a, 0x1a1a1a, 0xf4f2ec, 0xecc81d, 0x2a4ab0]; for (let a = 0; a < 6; a++) for (let b = 0; b < 4; b++) K.box(0.17, 0.17, 0.02, P[(a + b * 2 + ((a * b) % 3)) % 5], x - 0.42 + a * 0.17, y - 0.1 - b * 0.17, f + 0.02); } // a pangi cloth, pinned up
    return; }
  if (key === 'nosh') { const p = i % 4;
    if (p === 0 && NK) NK.geo(neonGeo(THREE, (r() * NEON_LINES.length) | 0, 1.7), 0xffffff, x, y - 0.25, f + 0.04, 0, 0, 0);
    else if (p === 1) hanger(THREE, K, x, y + 0.05, f + 0.4);
    else if (p === 2) { for (let k = 0; k < 3; k++) { K.box(0.36, 0.48, 0.02, 0x1a1a1a, x - 0.42 + k * 0.42, y - 0.35, f + 0.01); K.box(0.3, 0.42, 0.02, [0xff8fb8, 0x5ac0c0, 0xf2c31a, 0x7aa85a, 0xf4ece0][(k + i) % 5], x - 0.42 + k * 0.42, y - 0.35, f + 0.025); K.geo(blob(THREE), [0xf4ece0, 0x2a2a2a, 0xe8562c][k], x - 0.42 + k * 0.42, y - 0.35, f + 0.04, 0, 0, 0, 0.07, 0.07, 0.01); } } // three prints
    else { K.box(1.1, 0.04, 0.24, 0xb08a5a, x, y - 0.45, f + 0.12); for (let k = 0; k < 3; k++) { const px = x - 0.36 + k * 0.36; K.cyl(0.08, 0.06, 0.13, [C.terra, 0xf4f2ec, 0x2a2a2a][k], px, y - 0.36, f + 0.12, 8); for (let q = 0; q < 3; q++) K.geo(blob(THREE), q % 2 ? 0x3f7a3a : 0x5a9a44, px + (q - 1) * 0.05, y - 0.24 + (q % 2) * 0.05, f + 0.12, q, q, 0, 0.07, 0.1, 0.07); } } // a plank with little plants
    return; }
  if (key === 'haag') { const p = i % 4; // old money: gentlemen in gold frames, crossed hockey sticks, a coat of arms
    if (p === 0 || p === 2) { K.box(0.9, 1.05, 0.05, C.gold, x, y - 0.45, f + 0.025); K.box(0.74, 0.88, 0.02, [0x2a1e1a, 0x1e2a22, 0x1e2230][(r() * 3) | 0], x, y - 0.45, f + 0.055); K.box(0.4, 0.3, 0.02, [0x1a2a4a, 0x5a1a22, 0x24482c][(r() * 3) | 0], x, y - 0.72, f + 0.066); K.geo(blob(THREE), 0xe8b896, x, y - 0.4, f + 0.06, 0, 0, 0, 0.13, 0.16, 0.03); K.box(0.28, 0.08, 0.02, [0xb8b0a0, 0x6a4a2a, 0xd8c890][(r() * 3) | 0], x, y - 0.25, f + 0.08); K.box(0.12, 0.08, 0.02, 0xf4f2ec, x, y - 0.6, f + 0.08); }
    else if (p === 1) { for (const s of [-1, 1]) { K.box(0.06, 1.1, 0.04, 0xa8743a, x, y - 0.4, f + 0.03 + (s > 0 ? 0.03 : 0), 0, 0, s * 0.7); K.box(0.24, 0.07, 0.04, 0xa8743a, x + s * 0.42, y - 0.84, f + 0.03, 0, 0, -s * 0.35); } K.geo(blob(THREE), 0xf4f2ec, x, y - 0.05, f + 0.05, 0, 0, 0, 0.08, 0.08, 0.08); }
    else { K.box(0.6, 0.62, 0.04, 0x1f5a34, x, y - 0.35, f + 0.02); K.box(0.6, 0.31, 0.03, 0xf2d23a, x, y - 0.5, f + 0.03); K.box(0.3, 0.12, 0.04, C.gold, x, y + 0.03, f + 0.02); for (const dx of [-0.12, 0, 0.12]) K.box(0.05, 0.14, 0.04, C.gold, x + dx, y + 0.12, f + 0.02); }
    return; }
  const p = i % 4; // Dutch
  if (p === 0) for (let k = 0; k < 3; k++) { const px = x - 0.42 + k * 0.42, py = y - 0.25 - (k === 1 ? 0.1 : 0); K.cyl(0.17, 0.17, 0.02, 0xf4f4f8, px, py, f + 0.01, 16, Math.PI / 2); K.cyl(0.13, 0.13, 0.02, 0x2a50a0, px, py, f + 0.02, 16, Math.PI / 2); K.cyl(0.1, 0.1, 0.02, 0xf4f4f8, px, py, f + 0.03, 16, Math.PI / 2); K.geo(blob(THREE), 0x2a50a0, px, py, f + 0.045, 0, 0, k, 0.05, 0.07, 0.01); } // Delfts blauw on the wall
  else if (p === 1) { K.box(1.0, 0.66, 0.03, 0x8a6a2a, x, y - 0.35, f + 0.015); K.box(0.9, 0.34, 0.02, 0x9ac0dc, x, y - 0.26, f + 0.03); K.box(0.9, 0.22, 0.02, 0x5a8a3a, x, y - 0.54, f + 0.03); K.box(0.9, 0.04, 0.02, 0x5a8ab0, x, y - 0.44, f + 0.035); // a polder painting: sky, a ditch, the meadow, a mill
    K.box(0.12, 0.3, 0.02, 0x6a4a3a, x + 0.18, y - 0.42, f + 0.045); for (let s = 0; s < 4; s++) K.box(0.03, 0.4, 0.01, 0xe8dcc0, x + 0.18, y - 0.29, f + 0.06, 0, 0, s * Math.PI / 4 + 0.3); }
  else if (p === 2) draped(THREE, K, r() < 0.7 ? 'nl' : 'ams', x + 0.55, y, F, 1, 1.1, 0.72);
  else { K.cyl(0.22, 0.22, 0.05, 0x2a2a2a, x, y - 0.35, f + 0.025, 16, Math.PI / 2); K.cyl(0.19, 0.19, 0.02, 0xf4f2ec, x, y - 0.35, f + 0.05, 16, Math.PI / 2); K.box(0.02, 0.15, 0.01, 0x1a1a1a, x, y - 0.29, f + 0.065); K.box(0.11, 0.02, 0.01, 0x1a1a1a, x + 0.05, y - 0.35, f + 0.065); // the clock, and a tegeltje under it
    K.box(0.26, 0.26, 0.02, 0x2a50a0, x, y - 0.75, f + 0.01); K.box(0.22, 0.22, 0.02, 0xf4f4f8, x, y - 0.75, f + 0.02); K.box(0.12, 0.02, 0.01, 0x2a50a0, x, y - 0.71, f + 0.035); K.box(0.16, 0.02, 0.01, 0x2a50a0, x, y - 0.77, f + 0.035); }
}
// what stands at the foot of that wall (low, not solid, at most 0.4 m out from the wall): the camera sees these from above
function footPiece(THREE, K, Gl, key, x, F, r, i) {
  if (key === 'sand') { if (i % 2 === 0) { K.box(1.9, 0.14, 0.62, [0x8a1a1e, 0x1f4a3a, 0x1f2a5a][i % 3], x, 0.07, F + 0.33); K.box(1.9, 0.42, 0.18, [0xa8402a, 0x2a6a4a, 0x3a4a8a][i % 3], x, 0.3, F + 0.1); // a majlis: a floor cushion with its back cushion against the wall
      for (let k = 0; k < 4; k++) K.box(0.42, 0.015, 0.5, C.gold, x - 0.7 + k * 0.47, 0.145, F + 0.35); }
    else { K.cyl(0.32, 0.32, 0.03, C.brass, x, 0.18, F + 0.36, 16); K.cyl(0.04, 0.06, 0.16, C.brass, x, 0.08, F + 0.36, 8); // a brass tray on a stand: a teapot and glasses
      K.cyl(0.07, 0.09, 0.12, 0xc8ccd0, x - 0.1, 0.26, F + 0.34, 8); for (let k = 0; k < 4; k++) K.cyl(0.025, 0.02, 0.07, 0xa83a1a, x + 0.06 + (k % 2) * 0.09, 0.23, F + 0.28 + (k >> 1) * 0.12, 6); }
    return; }
  if (key === 'docks') { if (i % 2 === 0) { K.box(0.6, 0.38, 0.36, 0x2a5aa8, x - 0.4, 0.19, F + 0.2); K.box(0.62, 0.06, 0.38, 0xf4f2ec, x - 0.4, 0.4, F + 0.2); // a koelbox and a crate of bottles
      K.box(0.42, 0.26, 0.32, 0xecc81d, x + 0.4, 0.13, F + 0.18); for (let k = 0; k < 6; k++) K.cyl(0.03, 0.03, 0.14, 0x3a6a2a, x + 0.27 + (k % 3) * 0.13, 0.32, F + 0.1 + (k / 3 | 0) * 0.15, 6); }
    else { speaker(K, x, F + 0.28, 0.9); }
    return; }
  if (key === 'nosh') { if (i % 2 === 0) bigPlant(THREE, K, x, F + 0.32, 0.85);
    else { for (let k = 0; k < 3; k++) K.box(0.62, 0.12, 0.62, [0xe8d0a8, 0x5a8a6a, 0xe8a07a][k], x - 0.6 + k * 0.6, 0.06, F + 0.36, k * 0.2); K.box(0.4, 0.32, 0.34, 0xb08a5a, x + 0.95, 0.16, F + 0.2); for (let k = 0; k < 5; k++) K.box(0.02, 0.3, 0.3, [0x1a1a1a, 0xe8562c, 0x1a1a1a, 0x5ac0c0, 0x1a1a1a][k], x + 0.8 + k * 0.07, 0.3, F + 0.2); } // floor cushions, a crate of records
    return; }
  if (key === 'haag') { if (i % 2 === 0) boxBall(THREE, K, x, F + 0.28, 0.85); else { K.cyl(0.13, 0.11, 0.55, 0x3a2a1e, x, 0.28, F + 0.2, 10); for (let k = 0; k < 3; k++) K.box(0.025, 0.7, 0.025, [0x1a1c20, 0x1f3a5a, 0x5a1a22][k], x - 0.05 + k * 0.05, 0.55, F + 0.2, 0, 0, (k - 1) * 0.12); } return; } // a box ball, or the umbrella stand
  if (i % 2 === 0) klompen(K, x, F + 0.22); else { tulipBucket(K, THREE, x, F + 0.25, 3, r); }
}
// a flat rug on the floor: x, z its centre (world), w along x, h along z
function floorRug(K, key, x, z, w, h, r) {
  const y = 0.034, t = 0.008;
  if (key === 'sand') { const f = [0x8a1a1e, 0x1f2a5a, 0xa8402a][(r() * 3) | 0], b = [0xe8d8b0, 0xd4a83a, 0x1a1a2a][(r() * 3) | 0];
    K.box(w, t, h, b, x, y, z); K.box(w - 0.3, t, h - 0.3, f, x, y + 0.004, z); K.box(Math.min(w, h) * 0.38, t, Math.min(w, h) * 0.38, b, x, y + 0.008, z, Math.PI / 4); K.box(Math.min(w, h) * 0.18, t, Math.min(w, h) * 0.18, f, x, y + 0.012, z, Math.PI / 4);
    for (const s of [-1, 1]) for (const c of [-1, 1]) K.box(0.24, t, 0.24, b, x + s * (w / 2 - 0.4), y + 0.008, z + c * (h / 2 - 0.4), Math.PI / 4);
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) K.box(0.03, t, 0.12, 0xe8dcc0, x - w / 2 + 0.15 + i * (w - 0.3) / 8, y, z + s * (h / 2 + 0.06)); return; }
  if (key === 'docks') { const P = [0xc8202a, 0x1a1a1a, 0xf4f2ec, 0xecc81d, 0x2a4ab0, 0x377e3f], n = Math.round(w / 0.3); K.box(w, t, h, 0x1a1a1a, x, y, z); // a pangi in stripes and blocks
    for (let i = 0; i < n; i++) K.box(w / n - 0.02, t, h - 0.12, P[(i * 2 + (i % 3)) % 6], x - w / 2 + (i + 0.5) * w / n, y + 0.004, z); K.box(w - 0.1, t, 0.22, 0xecc81d, x, y + 0.008, z); return; }
  if (key === 'nosh') { K.box(w, t, h, 0xd8c8a0, x, y, z); for (const s of [-1, 1]) K.box(w - 0.2, t, 0.1, 0x2a2a2a, x, y + 0.004, z + s * (h / 2 - 0.25)); // a kilim-look jute rug: a black border, rows of terracotta and teal diamonds
    const nd = Math.max(3, Math.round(w / 0.5)); for (let row = 0; row < 2; row++) for (let i = 0; i < nd; i++) K.box(0.26, t, 0.26, [0xe8562c, 0x3a8a8a][(i + row) % 2], x - w / 2 + (i + 0.5) * w / nd, y + 0.006, z + (row ? 0.3 : -0.3) * h / 2, Math.PI / 4); return; }
  if (key === 'haag') { const f = [0x6a1a22, 0x1e2a4a, 0x24482c][(r() * 3) | 0]; K.box(w, t, h, f, x, y, z); K.box(w - 0.24, t, h - 0.24, 0xd8b868, x, y + 0.003, z); K.box(w - 0.36, t, h - 0.36, f, x, y + 0.006, z); K.box(w * 0.4, t, h * 0.4, 0xd8b868, x, y + 0.009, z); K.box(w * 0.4 - 0.12, t, h * 0.4 - 0.12, f, x, y + 0.012, z); return; } // a Persian that was grandfather's
  K.box(w * 0.7, t, h * 0.6, 0x5a3a2a, x, y, z); K.box(w * 0.7 - 0.12, t, h * 0.6 - 0.12, 0xa87a3a, x, y + 0.004, z); // Dutch: a kokosmat
}
export function dressInside(d, key, P) {
  const { THREE, low } = d, { G, W, H, OX, Z0, WALL_H, rooms, root } = P; if (!key || !rooms) return null;
  const K = d.kit(), Gl = d.kit(), NK = key === 'nosh' ? d.kit() : null, r = rng((P.seed || 1) * 31 + key.length);
  const cell = (x, z) => (G[z] || [])[x], wall = (x, z) => cell(x, z) === '#' || cell(x, z) === '%';
  let wp = 0;
  for (const [name, x0, z0, x1, z1] of rooms) {
    if (OUT_ROOM.test(name) || COLD_ROOM.test(name)) continue;
    const rw = x1 - x0 + 1, rh = z1 - z0 + 1; if (rw * rh < 9) continue;
    // strings from the north wall to the south wall, across the room
    if (key !== 'haag' && rh >= 3 && rh <= 16 && rw >= 3) { let k = 0; for (let x = x0 + 1; x <= x1 - 1; x += low ? 7 : 3.5) { const cx = Math.round(x); if (!wall(cx, z0 - 1) || !wall(cx, z1 + 1)) continue;
      hangIn(THREE, K, Gl, key, OX + cx + 0.5, Z0 + z0 + 0.02, Z0 + z1 + 0.98, WALL_H - 0.1, 0.16 + rh * 0.02, Math.max(5, Math.round(rh * 1.7)), k++); } }
    // pieces on the north wall (it faces the camera): only where the floor in front is free and the wall goes on either side
    for (let x = x0 + 1; x <= x1 - 1; x += low ? 7 : 3 + ((r() * 2) | 0)) {
      if (cell(x, z0 - 1) !== '#' || cell(x - 1, z0 - 1) !== '#' || cell(x + 1, z0 - 1) !== '#') continue;
      if (![x - 1, x, x + 1].every((c) => cell(c, z0) === '.')) continue;
      const busy = (P.keep || []).some(([kx, kz]) => Math.abs(kx - x) <= 2 && kz - z0 <= 1); wallPiece(THREE, K, Gl, NK, key, OX + x + 0.5, WALL_H - 0.25, Z0 + z0, r, wp); if (!busy && !low) footPiece(THREE, K, Gl, key, OX + x + 0.5, Z0 + z0, r, wp); wp++; }
    // a rug on a free patch near the middle of the room (not the Dutch joints' halls: they get a kokosmat by the door, sort of)
    if (rw >= 4 && rh >= 3) { const w = Math.min(4, rw - 1), h = Math.min(3, rh - 1); let best = null, bd = 1e9;
      for (let z = z0; z + h - 1 <= z1; z++) for (let x = x0; x + w - 1 <= x1; x++) { let ok = true; for (let a = 0; a < h && ok; a++) for (let b = 0; b < w && ok; b++) if (cell(x + b, z + a) !== '.') ok = false;
        if (!ok) continue; const dd = Math.hypot(x + w / 2 - (x0 + x1 + 1) / 2, z + h / 2 - (z0 + z1 + 1) / 2); if (dd < bd) { bd = dd; best = [x, z]; } }
      if (best) floorRug(K, key, OX + best[0] + w / 2, Z0 + best[1] + h / 2, w - 0.2, h - 0.2, r); }
  }
  const out = [], km = K.build(), gm = Gl.build(basic(THREE)), nm = NK && NK.build(neonMat(THREE));
  for (const m of [km, gm, nm]) if (m) { m.castShadow = false; root.add(m); out.push(m); } if (km) km.receiveShadow = true; if (nm) nm.renderOrder = 4;
  return out;
}
// De Loods (main.js): Dutch, like the home street. WH = the shed's box; a vlaggenlijn or three under the roof, the tricolour
// and the city flag high on the back wall over the racking, and Delft plates over the kantoor.
export function dressLoods(d, WH, group) {
  const { THREE, low } = d, K = d.kit(), r = rng(77);
  for (const [i, x] of [-11.2, -0.8].entries()) { if (low && i === 1) continue; const n = low ? 14 : 22, P = [C.nlR, C.nlW, C.nlB, C.oranje];
    string(K, x, WH.z0 + 0.2, WH.z1 - 0.2, WH.h - 0.35, 0.55, n, (t, sx, y, z, k) => { if (k < n) pennant(THREE, K, P[(k + i) % 4], sx, y, z + (WH.z1 - WH.z0 - 0.4) / n / 2, k, 0.28); }); }
  draped(THREE, K, 'nl', -1.2, WH.h - 0.2, WH.z0 + 0.15, 1, 1.8, 1.2); draped(THREE, K, 'ams', 0.0 - 3.6, WH.h - 0.2, WH.z0 + 0.15, 1, 1.5, 1.0);
  for (let k = 0; k < 3; k++) { const px = -9.6 + k * 0.5, py = WH.h - 0.75 - (k === 1 ? 0.12 : 0), f = WH.z0 + 0.17; K.cyl(0.2, 0.2, 0.02, 0xf4f4f8, px, py, f, 16, Math.PI / 2); K.cyl(0.15, 0.15, 0.02, 0x2a50a0, px, py, f + 0.01, 16, Math.PI / 2); K.cyl(0.11, 0.11, 0.02, 0xf4f4f8, px, py, f + 0.02, 16, Math.PI / 2); K.geo(blob(THREE), 0x2a50a0, px, py, f + 0.035, 0, 0, k, 0.06, 0.08, 0.01); }
  const m = K.build(); if (m) { m.castShadow = false; m.receiveShadow = true; group.add(m); } return m;
}
