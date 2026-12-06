// Dutch rotondes (Tristan 2026-11-27: "streets whose ends face north dead-end; turn them into roundabouts").
// Where a dwarsstraat runs north into a long street it used to stop at a wall of houses. Now that T-junction is a
// compact Dutch rotonde: an island you may not drive over (grass, a kerb, something on it), a klinker apron round it you
// may, one lane of tarmac going round anticlockwise, a red fietspad ring outside it where cyclists have right of way,
// haaientanden (shark teeth) on every arm, a druppel splitting each arm, zebras just outside, and the blue round sign
// over the inverted triangle. North of it the row of houses opens on a little plein (js/landmarks.js puts a landmark there).
//
// Everything of every rotonde in one street or district shares one mesh per material (tarmac, fietspad, klinkers,
// pavement, the white paint and kerbs in a vertex-coloured kit, the signs on one atlas), so a district with three of
// them costs six draw calls in all, and they are frustum-culled with the rest of the street.
//
// Traffic (js/straatleven.js) keeps to its lanes but bends round the island with bend(): a car's lane is pushed out to
// the ring and back again over a short stretch, anticlockwise like the real thing (eastbound passes south of the island,
// westbound north of it). The island is a solid, so the Oofmobiel and borrowed cars go round it too.

// dims: ri island, ra apron (overrijdbaar), ro outer edge of the tarmac ring, rb outer edge of the grass berm between the cars
// and the bikes, rf outer edge of the fietspad, rw outer edge of the pavement, hw / hwS half width of the long / side street
// (2026-12-06 revamp: a berm splits the cars from the red fietspad ring like on a real Dutch rotonde, the fietspad crossings
// get their blokmarkering, the druppels a lit keep-right baken, the island a mound with a hedge, and lamps stand round it)
export const DIMS = {
  wijk: { ri: 2.6, ra: 3.4, ro: 6.6, rb: 7.4, rf: 9.0, rw: 10.3, hw: 4.0, hwS: 3.0 },
  komijn: { ri: 2.0, ra: 2.7, ro: 5.6, rb: 6.3, rf: 7.7, rw: 9.0, hw: 4.0, hwS: 2.5 },
};
// arms: angles in the ground plane, measured anticlockwise from east when looking down with north up (z grows southwards)
export const ARM = { e: 0, n: Math.PI / 2, w: Math.PI, s: Math.PI * 1.5 };

// how far a lane at z (in a street through the rotonde at r.x, r.z) is pushed out at x. Returns { z, slope } (dz/dx).
// R: radius of the path round the island; L: half the length of the swerve.
export function bend(rings, x, z, R, L) {
  if (!rings) return null;
  for (const r of rings) {
    const d = x - r.x; if (d <= -L || d >= L || Math.abs(z - r.z) > 7) continue;
    const off = z - r.z, side = off < 0 ? -1 : 1, a = Math.abs(off); if (a >= R) return null;
    const t = Math.PI * d / (2 * L), b = Math.cos(t) ** 2, db = -Math.sin(2 * t) * Math.PI / (2 * L);
    return { z: r.z + side * (a + (R - a) * b), slope: side * (R - a) * db };
  }
  return null;
}
// a point given in an arm's own frame: u out along the arm from the centre, v across it towards the incoming lane
export function armPoint(r, a, u, v) { const th = ARM[a], ux = Math.cos(th), uz = -Math.sin(th); return [r.x + ux * u + uz * v, r.z + uz * u - ux * v]; }
export function armLocal(r, a, x, z) { const th = ARM[a], ux = Math.cos(th), uz = -Math.sin(th), dx = x - r.x, dz = z - r.z; return [dx * ux + dz * uz, dx * uz - dz * ux]; }

// deps: THREE, kit, ST (road, bike, bay, paveN), kerbMat, solid(x0, x1, z0, z1), low
// list: [{ x, z, arms: ['e', 'w', 's'], art: 'tree' | 'xxx' | 'tulips' | 'obelisk' | 'lamp' }]
export function buildRotondes(deps, list, dims, parent) {
  const { THREE } = deps, D = dims, low = deps.low, seg = low ? 28 : 48, WH = 0xf4f2ec, KERB = 0xcfcac0, GRASS = 0x5f8f40;
  const parts = { road: [], bike: [], bay: [], pave: [] }, K = deps.kit(), SG = []; // SG: sign quads and ground pictograms, one atlas
  // a flat ring (or part of one) lying on the ground, its UVs taken from the world position so the texture runs on from the street
  const ring = (r, r0, r1, a0, a1, y, su, sv) => {
    const g = new THREE.RingGeometry(r0, r1, Math.max(6, Math.round(seg * (a1 - a0) / (Math.PI * 2))), 1, a0, a1 - a0).rotateX(-Math.PI / 2).translate(r.x, y, r.z);
    const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / su, p.getZ(i) / sv);
    return g.index ? g.toNonIndexed() : g;
  };
  // the same in the vertex-coloured kit (paint, grass, kerbs), and a kerb arc: a half-round bar along a circle
  const kring = (r, r0, r1, a0, a1, y, col) => { const n = Math.max(4, Math.round(seg * (a1 - a0) / (Math.PI * 2))); K.geo(new THREE.RingGeometry(r0, r1, n, 1, a0, a1 - a0).rotateX(-Math.PI / 2), col, r.x, y, r.z); };
  const karc = (r, rad, a0, a1, y, col, t = 0.11) => { const n = Math.max(4, Math.round(seg * (a1 - a0) / (Math.PI * 2))); K.geo(new THREE.TorusGeometry(rad, t, 3, n, a1 - a0).rotateX(-Math.PI / 2).rotateY(a0), col, r.x, y, r.z); };
  const armHalf = (a, rad) => Math.asin(Math.min(0.95, ((a === 's' || a === 'n') ? D.hwS : D.hw) / rad));
  const freeArcs = (arms, rad, pad = 0) => { const cuts = arms.map((a) => [ARM[a] - armHalf(a, rad) - pad, ARM[a] + armHalf(a, rad) + pad]).sort((p, q) => p[0] - q[0]), out = [];
    for (let i = 0; i < cuts.length; i++) { const s = cuts[i][1], e = i + 1 < cuts.length ? cuts[i + 1][0] : cuts[0][0] + Math.PI * 2; if (e > s + 0.02) out.push([s, e]); } return out; };
  for (const r of list) {
    const arms = r.arms || ['e', 'w', 's'];
    parts.road.push(ring(r, 0, D.rb, 0, Math.PI * 2, 0.037, 200, 7));
    parts.bay.push(ring(r, D.ri, D.ra, 0, Math.PI * 2, 0.07, 30, 2));
    parts.bike.push(ring(r, D.rb, D.rf, 0, Math.PI * 2, 0.039, 160, 2));
    // the pavement ring on the north side, between the arms (the plein side); on the arms themselves the zebras
    for (const [s, e] of freeArcs(arms, D.rw)) { const m = (s + e) / 2; if (-Math.sin(m) < -0.2) parts.pave.push(ring(r, D.rf, D.rw, s, e, 0.041, 200, 5)); } // north half only: the south corners keep the street's own pavements
    // the berm: a strip of grass between the cars and the bikes, with a low kerb on both sides, open where an arm comes in
    for (const [s, e] of freeArcs(arms, (D.ro + D.rb) / 2, 0.04)) {
      kring(r, D.ro + 0.08, D.rb - 0.08, s, e, 0.1, GRASS); karc(r, D.ro + 0.04, s, e, 0.07, KERB, 0.09); karc(r, D.rb - 0.04, s, e, 0.07, KERB, 0.09);
      if (!low) { const n = Math.floor((e - s) * (D.ro + D.rb) / 2 / 2.2); for (let i = 1; i < n; i++) { const a = s + (e - s) * i / n, rr = (D.ro + D.rb) / 2; K.geo(new THREE.IcosahedronGeometry(0.28, 0), [0x3f6f2c, 0x4a7a30, 0x6a8a3a][i % 3], r.x + Math.cos(a) * rr, 0.24, r.z - Math.sin(a) * rr, i, i * 2, 0, 1, 0.7, 1); } } // low shrubs along it
    }
    // the island: a kerb, a grass mound with a ring of hedge, flowers, and something on top
    K.cyl(D.ri + 0.12, D.ri + 0.16, 0.24, KERB, r.x, 0.12, r.z, low ? 16 : 32);
    K.geo(new THREE.SphereGeometry(D.ri, low ? 14 : 24, 5, 0, Math.PI * 2, 0, Math.PI / 2), GRASS, r.x, 0.18, r.z, 0, 0, 0, 1, 0.16, 1);
    K.geo(new THREE.TorusGeometry(D.ri - 0.32, 0.26, 4, low ? 14 : 28).rotateX(Math.PI / 2), 0x2f5a26, r.x, 0.4, r.z, 0, 0, 0, 1, 1.4, 1);
    if (!low) { const C = [0xd8202a, 0xf2c31a, 0xf4f2ec, 0xff7a3a]; for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; K.cyl(0.07, 0.05, 0.12, C[i % 4], r.x + Math.cos(a) * (D.ri - 0.75), 0.42, r.z + Math.sin(a) * (D.ri - 0.75), 5); } }
    karc(r, D.ra + 0.02, 0, Math.PI * 2, 0.08, 0xdcd8cc, 0.07); // the apron's edge
    art(K, r, D, low, THREE);
    deps.solid(r.x - D.ri * 0.78, r.x + D.ri * 0.78, r.z - D.ri * 0.78, r.z + D.ri * 0.78);
    // paint on the ring: a solid edge line inside along the apron, outside along the berm (broken where an arm comes in)
    kring(r, D.ra + 0.16, D.ra + 0.28, 0, Math.PI * 2, 0.05, WH);
    for (const [s, e] of freeArcs(arms, D.ro, 0.02)) kring(r, D.ro - 0.3, D.ro - 0.18, s, e, 0.05, WH);
    // the fietspad: a white edge line on the outside, a bike and an arrow painted between the arms, all going round anticlockwise
    for (const [s, e] of freeArcs(arms, D.rf, 0.03)) { kring(r, D.rf - 0.16, D.rf - 0.06, s, e, 0.046, WH);
      const m = (s + e) / 2, rr = (D.rb + D.rf) / 2; gquad(SG, THREE, r.x + Math.cos(m) * rr, r.z - Math.sin(m) * rr, 1.05, 1.05, m, 2);
      if (e - s > 1.1) for (const q of [-0.3, 0.3]) { const am = m + q * (e - s); gquad(SG, THREE, r.x + Math.cos(am) * rr, r.z - Math.sin(am) * rr, 0.5, 0.95, am, 3); } }
    for (const a of arms) armDress(K, SG, r, a, D, THREE, low);
    // lamps on the plein side, and one on each south corner
    for (const a of low ? [Math.PI * 0.5] : [Math.PI * 0.32, Math.PI * 0.68, Math.PI * 1.22, Math.PI * 1.78]) { const rr = D.rw - 0.45, x = r.x + Math.cos(a) * rr, z = r.z - Math.sin(a) * rr;
      if (arms.some((q) => Math.abs(Math.atan2(Math.sin(a - ARM[q]), Math.cos(a - ARM[q]))) < armHalf(q, rr) + 0.12)) continue;
      lamp(K, x, z, Math.atan2(-(r.z - z), r.x - x)); }
  }
  const mats = { road: deps.ST.road, bike: deps.ST.bike, bay: deps.ST.bay, pave: deps.ST.paveN }, out = [];
  for (const k of Object.keys(parts)) { if (!parts[k].length) continue; const m = new THREE.Mesh(merge(THREE, parts[k]), mats[k]); m.receiveShadow = true; m.renderOrder = 1; parent.add(m); out.push(m); }
  const km = K.build(); if (km) { km.castShadow = !low; parent.add(km); out.push(km); }
  if (SG.length) { const sm = new THREE.Mesh(merge(THREE, SG), signMat(THREE)); sm.renderOrder = 2; parent.add(sm); out.push(sm); }
  return out;
}
// an Amsterdam lamp over the ring: a dark green mast, a swan-neck arm reaching over the road, a lantern
function lamp(K, x, z, face) {
  const c = Math.cos(face), s = -Math.sin(face), G = 0x2a3a34;
  K.cyl(0.13, 0.17, 0.5, G, x, 0.25, z, 8); K.cyl(0.06, 0.08, 5.4, G, x, 2.9, z, 7); K.cyl(0.1, 0.1, 0.12, G, x, 5.6, z, 8);
  K.box(1.2, 0.07, 0.07, G, x + c * 0.55, 5.7, z + s * 0.55, face); K.box(0.32, 0.18, 0.32, 0x1c2420, x + c * 1.15, 5.58, z + s * 1.15, face); K.box(0.22, 0.06, 0.22, 0xffe2a8, x + c * 1.15, 5.47, z + s * 1.15, face);
}

// per arm: the druppel with its baken, haaientanden at the ring and before the fietspad, the fietspad crossing with its
// blokmarkering, a zebra outside it, and the signs
function armDress(K, SG, r, a, D, THREE, low) {
  const th = ARM[a], hw = (a === 's' || a === 'n') ? D.hwS : D.hw, P = (u, v) => armPoint(r, a, u, v), WH = 0xf4f2ec;
  // (incoming traffic keeps right; for an arm pointing east the incoming lane is its north half, which is +v)
  const tooth = (u, v) => { const [x, z] = P(u, v), s = new THREE.Shape(); s.moveTo(-0.24, 0); s.lineTo(0.24, 0); s.lineTo(0, 0.5); s.closePath();
    K.geo(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2), WH, x, 0.052, z, 0, th - Math.PI / 2, 0); };
  for (let v = 0.45; v < hw - 0.2; v += 0.62) { tooth(D.ro + 0.15, v); tooth(D.rf + 0.3, v); }
  // the fietspad crossing: red right across the arm (the ring already is), and its edges marked with white blocks
  for (let v = -hw + 0.3; v < hw - 0.1; v += 0.9) for (const u of [D.rb + 0.25, D.rf - 0.25]) { const [x, z] = P(u, v); K.box(0.42, 0.012, 0.42, WH, x, 0.05, z, th); }
  // the druppel: a raised kerb island between the lanes, from the ring to past the zebra (a refuge for walkers), with the baken on its nose
  const du = (D.ro + D.rf + 2.6) / 2, dl = (D.rf + 2.6 - D.ro) / 2; { const [x, z] = P(du, 0.1);
    K.geo(new THREE.CylinderGeometry(1, 1, 0.16, 14), 0xd8d4ca, x, 0.08, z, 0, th, 0, dl, 1, 0.5); K.geo(new THREE.CylinderGeometry(1, 1, 0.18, 14), 0x5f8f40, x, 0.09, z, 0, th, 0, dl - 0.18, 1, 0.34);
    const [bx, bz] = P(D.rf + 2.2, 0.1); K.cyl(0.16, 0.2, 1.0, 0xf4f2ec, bx, 0.6, bz, 10); K.cyl(0.17, 0.17, 0.12, 0x1d4fa0, bx, 1.04, bz, 10);
    quad(SG, THREE, bx + Math.cos(th) * 0.2, 1.38, bz - Math.sin(th) * 0.2, 0.46, 0.46, th + Math.PI / 2, 4); }
  // zebra across the whole arm, just outside the fietspad (it runs through the druppel's refuge)
  for (let v = -hw + 0.4; v < hw - 0.2; v += 0.9) { if (Math.abs(v - 0.1) < 0.4) continue; const [x, z] = P(D.rf + 1.6, v); K.box(1.9, 0.012, 0.45, WH, x, 0.05, z, th); }
  // blue rotonde sign over the inverted triangle, and an onderbord with the two bike arrows (fietsers hebben voorrang)
  { const [x, z] = P(D.rf + 0.55, hw + 0.55); K.cyl(0.045, 0.045, 2.9, 0x8a8e94, x, 1.45, z, 6);
    const face = th + Math.PI / 2; // facing traffic coming in along -u
    quad(SG, THREE, x, 2.6, z, 0.62, 0.62, face, 0); quad(SG, THREE, x, 1.92, z, 0.7, 0.62, face, 1); quad(SG, THREE, x, 1.45, z, 0.62, 0.28, face, 5); }
}
// the atlas, six cells side by side: D1 rotonde, B6 haaientanden triangle, a painted bike, a painted arrow, D2 keep right,
// and the onderbord with the bike and the two arrows
const SIGN = { m: null }, CELLS = 6;
function signMat(THREE) {
  if (SIGN.m) return SIGN.m;
  const c = document.createElement('canvas'); c.width = 128 * CELLS; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(64, 64, 60, 0, Math.PI * 2); g.fill(); g.fillStyle = '#1d4fa0'; g.beginPath(); g.arc(64, 64, 55, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#ffffff'; g.lineWidth = 9; g.fillStyle = '#ffffff';
  for (let i = 0; i < 3; i++) { const a0 = i * 2.094 - 0.25, a1 = a0 + 1.45; g.beginPath(); g.arc(64, 64, 30, -a1, -a0); g.stroke(); const ax = 64 + Math.cos(-a1) * 30, ay = 64 + Math.sin(-a1) * 30, tx = Math.sin(-a1), ty = -Math.cos(-a1);
    g.beginPath(); g.moveTo(ax - tx * 12 + Math.cos(-a1) * 9, ay - ty * 12 + Math.sin(-a1) * 9); g.lineTo(ax - tx * 12 - Math.cos(-a1) * 9, ay - ty * 12 - Math.sin(-a1) * 9); g.lineTo(ax + tx * 4, ay + ty * 4); g.closePath(); g.fill(); }
  g.fillStyle = '#d8202a'; g.beginPath(); g.moveTo(134, 10); g.lineTo(250, 10); g.lineTo(192, 118); g.closePath(); g.fill();
  g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(152, 22); g.lineTo(232, 22); g.lineTo(192, 96); g.closePath(); g.fill();
  const bike = (ox, oy, s, col, lw) => { g.save(); g.translate(ox, oy); g.scale(s, s); g.strokeStyle = col; g.fillStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round';
    for (const cx of [-26, 26]) { g.beginPath(); g.arc(cx, 14, 17, 0, Math.PI * 2); g.stroke(); }
    g.beginPath(); g.moveTo(-26, 14); g.lineTo(-6, -12); g.lineTo(18, -12); g.lineTo(26, 14); g.moveTo(-6, -12); g.lineTo(2, 14); g.lineTo(18, -12); g.moveTo(-10, -20); g.lineTo(0, -20); g.moveTo(14, -24); g.lineTo(22, -24); g.moveTo(18, -12); g.lineTo(16, -24); g.stroke();
    g.beginPath(); g.arc(4, -40, 8, 0, Math.PI * 2); g.fill(); g.beginPath(); g.moveTo(-2, -30); g.lineTo(-6, -14); g.lineTo(2, 14); g.moveTo(-2, -30); g.lineTo(16, -22); g.stroke(); g.restore(); };
  bike(256 + 64, 70, 1.1, '#ffffff', 7); // painted on the fietspad
  g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(384 + 64, 6); g.lineTo(384 + 98, 54); g.lineTo(384 + 74, 54); g.lineTo(384 + 74, 122); g.lineTo(384 + 54, 122); g.lineTo(384 + 54, 54); g.lineTo(384 + 30, 54); g.closePath(); g.fill(); // the arrow
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(512 + 64, 64, 60, 0, Math.PI * 2); g.fill(); g.fillStyle = '#1d4fa0'; g.beginPath(); g.arc(512 + 64, 64, 55, 0, Math.PI * 2); g.fill();
  g.save(); g.translate(512 + 64, 64); g.rotate(Math.PI * 0.75); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(0, -40); g.lineTo(26, -6); g.lineTo(9, -6); g.lineTo(9, 38); g.lineTo(-9, 38); g.lineTo(-9, -6); g.lineTo(-26, -6); g.closePath(); g.fill(); g.restore(); // keep right
  g.fillStyle = '#ffffff'; g.fillRect(640 + 2, 30, 124, 68); g.strokeStyle = '#1a1a1a'; g.lineWidth = 3; g.strokeRect(640 + 4, 32, 120, 64); bike(640 + 64, 72, 0.5, '#1a1a1a', 7);
  g.fillStyle = '#1a1a1a'; for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(640 + 64 + sx * 56, 44); g.lineTo(640 + 64 + sx * 38, 36); g.lineTo(640 + 64 + sx * 38, 52); g.closePath(); g.fill(); g.fillRect(640 + 64 + sx * 38 - (sx > 0 ? 14 : 0), 41, 14, 6); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return (SIGN.m = new THREE.MeshLambertMaterial({ map: t, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide }));
}
function cellUV(g, cell, h = 1) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + cell) / CELLS, uv.getY(i) * h + (1 - h) / 2); }
function quad(SG, THREE, x, y, z, w, h, ry, cell) {
  const g = new THREE.PlaneGeometry(w, h); cellUV(g, cell, cell === 5 ? 0.56 : 1); g.rotateY(ry).translate(x, y, z); SG.push(g.toNonIndexed());
}
// a pictogram painted flat on the ground; rot: the direction its right-hand side points (its top points rot + 90°)
function gquad(SG, THREE, x, z, w, h, rot, cell) {
  const g = new THREE.PlaneGeometry(w, h); cellUV(g, cell); g.rotateX(-Math.PI / 2).rotateY(rot).translate(x, 0.047, z); SG.push(g.toNonIndexed());
}
// something on the island: Amsterdam puts a tree, flowers or a bit of art on its rotondes
function art(K, r, D, low, THREE) {
  const x = r.x, z = r.z, k = r.art || 'tree';
  if (k === 'tree') { K.cyl(0.14, 0.2, 2.6, 0x5a4636, x, 1.4, z, 7); for (const [dx, dy, dz, s] of [[0, 3.6, 0, 1.5], [0.7, 3.1, 0.4, 1.0], [-0.6, 3.2, -0.5, 1.1], [0.2, 4.4, -0.3, 0.9]]) K.geo(new THREE.IcosahedronGeometry(s, low ? 0 : 1), 0x4f7f34, x + dx, dy, z + dz); }
  else if (k === 'xxx') { // the three crosses of Amsterdam on a red mast
    K.cyl(0.12, 0.14, 3.4, 0xc8202a, x, 1.8, z, 8); K.box(0.5, 2.4, 0.12, 0xc8202a, x, 2.4, z);
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) K.box(0.08, 0.62, 0.14, 0xf4f2ec, x, 1.55 + i * 0.75, z + 0.0, 0, 0, s * 0.7); }
  else if (k === 'tulips') { const C = [0xd8202a, 0xf2c31a, 0xff7a3a, 0xf06aa0, 0xf4f2ec]; for (let i = 0; i < (low ? 26 : 60); i++) { const a = i * 2.39996, rr = Math.sqrt(i / (low ? 26 : 60)) * (D.ri - 0.35);
      K.cyl(0.02, 0.02, 0.36, 0x3a7a2a, x + Math.cos(a) * rr, 0.78, z + Math.sin(a) * rr, 3); K.cyl(0.07, 0.04, 0.13, C[i % C.length], x + Math.cos(a) * rr, 1.0, z + Math.sin(a) * rr, 5); } }
  else if (k === 'obelisk') { K.box(1.7, 0.7, 1.7, 0xe8e4da, x, 0.7, z); K.box(1.3, 0.3, 1.3, 0xd8d2c4, x, 1.15, z); K.cyl(0.32, 0.62, 6.2, 0xf0ece2, x, 4.4, z, 4, 0, Math.PI / 4); K.cyl(0, 0.32, 0.6, 0xf0ece2, x, 7.8, z, 4, 0, Math.PI / 4); }
  else if (k === 'anchor') { K.cyl(0.08, 0.08, 2.4, 0x2a2c30, x, 1.4, z, 8); K.box(1.6, 0.1, 0.1, 0x2a2c30, x, 2.3, z); K.geo(new THREE.TorusGeometry(0.75, 0.08, 6, 14, Math.PI), 0x2a2c30, x, 0.95, z, Math.PI, 0, 0); }
  else if (k === 'palm') { // a date palm in a raised bed: a ringed, slightly bent trunk and a crown of arching, drooping fronds
    for (let q = 0; q < 9; q++) { const t = q / 9; K.cyl(0.19 - t * 0.06, 0.22 - t * 0.06, 0.5, q % 2 ? 0x8a6a46 : 0x7a5a3c, x + t * t * 0.5, 0.75 + q * 0.47, z, 7); }
    const tx = x + 0.5, ty = 5.0; K.geo(new THREE.IcosahedronGeometry(0.42, 0), 0x6a5a30, tx, ty, z);
    for (let i = 0; i < (low ? 7 : 11); i++) { const a = i / (low ? 7 : 11) * Math.PI * 2 + 0.3, ca = Math.cos(a), sa = Math.sin(a), L = 0.95; let px = tx, py = ty, pz = z, p = 0.55 - (i % 3) * 0.2;
      for (let sg = 0; sg < 3; sg++) { const dx = ca * Math.cos(p) * L, dy = Math.sin(p) * L, dz = sa * Math.cos(p) * L;
        K.box(L + 0.05, 0.05, 0.6 - sg * 0.14, [0x4f8f3a, 0x5a9a3e, 0x6aa040][sg], px + dx / 2, py + dy / 2, pz + dz / 2, -a, 0, p); px += dx; py += dy; pz += dz; p -= 0.5; } }
    if (!low) for (let i = 0; i < 5; i++) K.geo(new THREE.IcosahedronGeometry(0.1, 0), 0xc89a3a, tx + Math.cos(i * 1.3) * 0.3, ty - 0.35, z + Math.sin(i * 1.3) * 0.3); }
}
function merge(THREE, geos) {
  let n = 0; for (const g of geos) n += g.attributes.position.count;
  const out = new THREE.BufferGeometry();
  for (const [k, s] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = new Float32Array(n * s); let o = 0; for (const g of geos) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } out.setAttribute(k, new THREE.BufferAttribute(a, s)); }
  for (const g of geos) g.dispose(); out.computeBoundingSphere(); return out;
}
