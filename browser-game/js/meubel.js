// Meubel (2026-12-24, graphics overhaul part 2, Tristan: "Go for those" on props and furniture): real furniture instead of plain
// blocks, for the raids (js/mission.js), the shop interiors (js/binnen.js) and De Loods (js/main.js).
//
//   meubelKit(kit())   the detail kit of js/richtex.js with the same box() / cyl() / geo() / build(), so old dressing code runs on
//                      it unchanged, but: boxes get a small bevel that catches the light, cylinders are round, and every part is
//                      painted from one atlas (wood grain, brushed steel, cloth, planks, a framed panel, cardboard, jute). Which
//                      one is guessed from the colour (brown box = wood, grey = steel) unless you pass it. Still ONE mesh, ONE
//                      material per kit, so a room or a whole level's furniture is one draw call.
//   K.at(x, z, ry, fn) everything fn draws stands at x, z turned ry (furniture is drawn once, facing +z, and turned)
//   K.counter / bar / prep / rack / crate / fridge / table / bistro / chair / stool / sofa / slot / pool / gym / plant / planter
//   meshes(THREE...)   the same boxes and cylinders as loose meshes, for a level's own furniture drawings (js/levels/*.js)
// Phones (setLow) skip the bevels and halve the leaves.
import * as THREE from '../vendor/three.module.min.js';

let LOW = false; export const setLow = (v) => { LOW = v; };
const rnd = (seed) => { let s = (seed * 2654435761) >>> 0; return () => { s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9) >>> 0; return (s >>> 8) / 0x1000000; }; };

// ---------------------------------------------------------------- the atlas: 4 x 2 cells, drawn light so the part's colour tints it
export const PLAIN = 0, WOOD = 1, STEEL = 2, CLOTH = 3, PLANKS = 4, PANEL = 5, CARD = 6, JUTE = 7;
const NX = 4, NY = 2, CS = 256, PAD = 0.03;
let atlasT = null;
export function atlas() {
  if (atlasT) return atlasT;
  const c = document.createElement('canvas'); c.width = CS * NX; c.height = CS * NY; const g = c.getContext('2d'), r = rnd(77);
  const cell = (k, base, fn) => { g.save(); g.translate((k % NX) * CS, Math.floor(k / NX) * CS); g.beginPath(); g.rect(0, 0, CS, CS); g.clip(); g.fillStyle = base; g.fillRect(0, 0, CS, CS); fn(); g.restore(); };
  const speck = (n, a, s = 2) => { for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`; g.fillRect(r() * CS, r() * CS, s, s); } };
  const grain = (x0, y0, w, h, n = 26) => { g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip();
    for (let i = 0; i < n; i++) { const y = y0 + r() * h, a = 0.06 + r() * 0.16, b = 2 + r() * 5, ph = r() * 6; g.strokeStyle = `rgba(48,22,6,${a})`; g.lineWidth = 0.7 + r() * 1.8; g.beginPath(); for (let x = 0; x <= w; x += 12) { const yy = y + Math.sin(x * 0.022 + ph) * b; if (x) g.lineTo(x0 + x, yy); else g.moveTo(x0, yy); } g.stroke(); }
    if (r() < 0.7) { const kx = x0 + w * (0.2 + r() * 0.6), ky = y0 + h * (0.3 + r() * 0.4); for (let q = 3; q > 0; q--) { g.strokeStyle = `rgba(48,22,6,${0.34 - q * 0.07})`; g.lineWidth = 1.4; g.beginPath(); g.ellipse(kx, ky, q * 5, q * 2.4, 0, 0, 7); g.stroke(); } }
    g.restore(); };
  cell(PLAIN, '#f6f6f6', () => speck(260, 0.025, 3));
  cell(WOOD, '#f2ece6', () => { for (let b = 0; b < 4; b++) { g.fillStyle = ['rgba(60,30,8,.0)', 'rgba(60,30,8,.09)', 'rgba(60,30,8,.04)', 'rgba(60,30,8,.12)'][b]; g.fillRect(0, b * 64, CS, 64); grain(0, b * 64, CS, 64, 15); g.fillStyle = 'rgba(30,12,2,.34)'; g.fillRect(0, b * 64, CS, 1.6); } });
  cell(STEEL, '#eef0f2', () => { for (let i = 0; i < 420; i++) { const y = r() * CS, w = 40 + r() * 200; g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.16)' : 'rgba(30,40,50,.055)'; g.fillRect(r() * CS - w / 2, y, w, 1); } for (let i = 0; i < 5; i++) { g.strokeStyle = 'rgba(30,40,50,.13)'; g.lineWidth = 1; g.beginPath(); g.arc(r() * CS, r() * CS, 20 + r() * 50, r() * 6, r() * 6 + 1); g.stroke(); } });
  cell(CLOTH, '#eeeeee', () => { for (let i = 0; i < CS; i += 4) { g.fillStyle = 'rgba(0,0,0,.07)'; g.fillRect(i, 0, 1.6, CS); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(0, i, CS, 1.6); } speck(900, 0.04); });
  cell(PLANKS, '#efe8e0', () => { for (let b = 0; b < 4; b++) { g.fillStyle = `rgba(60,30,8,${[0.02, 0.12, 0.05, 0.15][b]})`; g.fillRect(0, b * 64, CS, 64); grain(0, b * 64, CS, 64, 12); g.fillStyle = 'rgba(20,8,0,.62)'; g.fillRect(0, b * 64 + 61, CS, 4); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(0, b * 64 + 1, CS, 2); for (const x of [14, CS - 14]) for (const y of [18, 44]) { g.fillStyle = 'rgba(30,24,20,.75)'; g.beginPath(); g.arc(x, b * 64 + y, 2.6, 0, 7); g.fill(); } } });
  cell(PANEL, '#f4f4f4', () => { speck(200, 0.02, 3); g.fillStyle = 'rgba(0,0,0,.09)'; g.fillRect(34, 34, CS - 68, CS - 68); g.lineWidth = 5; g.strokeStyle = 'rgba(0,0,0,.36)'; g.beginPath(); g.moveTo(34, CS - 34); g.lineTo(34, 34); g.lineTo(CS - 34, 34); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.moveTo(CS - 34, 34); g.lineTo(CS - 34, CS - 34); g.lineTo(34, CS - 34); g.stroke(); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(0, 0, 3, CS); g.fillRect(CS - 3, 0, 3, CS); });
  cell(CARD, '#f0ebe4', () => { speck(500, 0.03, 2); g.fillStyle = 'rgba(255,250,235,.55)'; g.fillRect(0, CS / 2 - 20, CS, 40); g.fillStyle = 'rgba(60,30,10,.45)'; g.fillRect(0, CS / 2 - 1.5, CS, 3); g.fillStyle = 'rgba(60,30,10,.16)'; g.fillRect(0, CS / 2 - 21, CS, 2); g.fillRect(0, CS / 2 + 19, CS, 2); g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(168, 176, 62, 44); g.fillStyle = 'rgba(20,16,12,.7)'; for (let i = 0; i < 12; i++) g.fillRect(174 + i * 4.2, 182, 1 + (i % 3), 20); g.fillRect(174, 208, 44, 4); });
  cell(JUTE, '#ece4d6', () => { for (let y = 0; y < CS; y += 4) for (let x = 0; x < CS; x += 4) { g.fillStyle = ((x + y) / 4) % 2 ? `rgba(70,44,14,${0.05 + r() * 0.09})` : 'rgba(255,255,255,.08)'; g.fillRect(x, y, 3, 3); } for (let i = 0; i < 9; i++) { g.strokeStyle = 'rgba(70,44,14,.13)'; g.lineWidth = 3 + r() * 4; g.beginPath(); const x = r() * CS; g.moveTo(x, 0); g.quadraticCurveTo(x + 40 * (r() - 0.5), CS / 2, x + 30 * (r() - 0.5), CS); g.stroke(); } });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 2; return (atlasT = t);
}
let kMat = null; export const meubelMat = () => kMat || (kMat = new THREE.MeshLambertMaterial({ vertexColors: true, map: atlas() }));
const FIT = new Set([PLANKS, PANEL, CARD]); // cells that show whole on every face
function cellUV(k, u, v) { return [((k % NX) + PAD + u * (1 - 2 * PAD)) / NX, 1 - (Math.floor(k / NX) + PAD + (1 - v) * (1 - 2 * PAD)) / NY]; }

// which cell a colour asks for: browns are wood, mid greys steel, the rest paint
const guess = new Map();
export function look(col) {
  const c0 = guess.get(col); if (c0 !== undefined) return c0;
  const r = (col >> 16) & 255, g = (col >> 8) & 255, b = col & 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), sat = mx ? (mx - mn) / mx : 0; let k = PLAIN;
  if (sat < 0.13 && mx > 95 && mx < 228) k = STEEL;
  else if (r === mx && b === mn && mx > 34 && mx < 218 && sat > 0.22 && sat < 0.86) { const h = (g - b) / (mx - mn) * 60; if (h > 14 && h < 43 && !(sat > 0.7 && mx > 185)) k = WOOD; }
  guess.set(col, k); return k;
}

// ---------------------------------------------------------------- shapes (not indexed, real uvs, shared between equal parts)
const shapes = new Map();
const cached = (k, make) => { let g = shapes.get(k); if (!g) { if (shapes.size > 1500) shapes.clear(); shapes.set(k, (g = make())); } return g; };
function finish(P, N, U) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(U), 2)); return g; }
const f3 = (v) => Math.round(v * 1000) / 1000;

export function boxGeo(w, h, d, k = PLAIN, vary = 0, bev) {
  const m = Math.min(w, h, d), c = bev !== undefined ? bev : LOW || m < 0.05 || w * h * d < 0.0004 || Math.max(w, h, d) > 6.5 ? 0 : Math.min(0.022, m * 0.22);
  return cached(['b', f3(w), f3(h), f3(d), k, vary & 3, f3(c)].join(), () => {
    const H = [w / 2, h / 2, d / 2], P = [], N = [], U = [], r = rnd((vary & 3) * 7 + 3), o1 = r(), o2 = r();
    const uvAt = (p, a) => { // mapped flat on the face across axis a, the grain along its longer side
      let i = (a + 1) % 3, j = (a + 2) % 3; if (k === PANEL || k === CARD || k === PLANKS) { if (a === 0) { i = 2; j = 1; } else if (a === 2) { i = 0; j = 1; } else { i = 0; j = 2; } } else if (H[j] > H[i]) [i, j] = [j, i];
      if (FIT.has(k)) return cellUV(k, p[i] / H[i] / 2 + 0.5, p[j] / H[j] / 2 + 0.5);
      const si = Math.max(2, H[i] * 2.02), sj = Math.max(1.0, H[j] * 2.02), fi = (H[i] * 2) / si, fj = (H[j] * 2) / sj;
      return cellUV(k, (p[i] / H[i] / 2 + 0.5) * fi + (1 - fi) * o1, (p[j] / H[j] / 2 + 0.5) * fj + (1 - fj) * o2); };
    const tri = (A, B, C, n, a) => { const cx = (B[1] - A[1]) * (C[2] - A[2]) - (B[2] - A[2]) * (C[1] - A[1]), cy = (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]), cz = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]);
      const q = cx * n[0] + cy * n[1] + cz * n[2] < 0 ? [A, C, B] : [A, B, C]; for (const p of q) { P.push(...p); N.push(...n); U.push(...uvAt(p, a)); } };
    const at = (a, s, i, si, j, sj) => { const p = [0, 0, 0]; p[a] = s * H[a]; p[i] = si * (H[i] - c); p[j] = sj * (H[j] - c); return p; };
    for (let a = 0; a < 3; a++) { const i = (a + 1) % 3, j = (a + 2) % 3; for (const s of [-1, 1]) { const n = [0, 0, 0]; n[a] = s; const q = [at(a, s, i, -1, j, -1), at(a, s, i, 1, j, -1), at(a, s, i, 1, j, 1), at(a, s, i, -1, j, 1)]; tri(q[0], q[1], q[2], n, a); tri(q[0], q[2], q[3], n, a); } }
    if (c > 0) { const S2 = Math.SQRT1_2, S3 = 1 / Math.sqrt(3);
      for (let a = 0; a < 3; a++) { const i = (a + 1) % 3, j = (a + 2) % 3; // the edge along axis a, between the faces across i and j
        for (const si of [-1, 1]) for (const sj of [-1, 1]) { const n = [0, 0, 0]; n[i] = si * S2; n[j] = sj * S2; const A0 = at(i, si, a, -1, j, sj), A1 = at(i, si, a, 1, j, sj), B0 = at(j, sj, a, -1, i, si), B1 = at(j, sj, a, 1, i, si); tri(A0, A1, B1, n, i); tri(A0, B1, B0, n, i); } }
      for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) tri(at(0, x, 1, y, 2, z), at(1, y, 0, x, 2, z), at(2, z, 0, x, 1, y), [x * S3, y * S3, z * S3], 1); }
    return finish(P, N, U);
  });
}
// turned on a lathe: prof = [radius, y] from the top down; every step is its own band with a crisp edge, round about the axis
export function turnGeo(prof, seg = 16, k = PLAIN) {
  return cached('t' + seg + '|' + k + '|' + prof.map((p) => f3(p[0]) + ',' + f3(p[1])).join(';'), () => {
    const P = [], N = [], U = []; let len = 0; const R = Math.max(0.001, ...prof.map((p) => p[0]));
    for (let i = 0; i + 1 < prof.length; i++) { const [r0, y0] = prof[i], [r1, y1] = prof[i + 1], dr = r1 - r0, dy = y1 - y0, L = Math.hypot(dr, dy); if (L < 1e-5) continue;
      const nr = -dy / L, ny = dr / L, flat = Math.abs(dy) < Math.abs(dr) * 0.2, v0 = len, v1 = len + L; len = v1;
      for (let s = 0; s < seg; s++) { const a0 = (s / seg) * Math.PI * 2, a1 = ((s + 1) / seg) * Math.PI * 2, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
        const put = (r, y, c, sn, a, v) => { P.push(r * c, y, r * sn); N.push(nr * c, ny, nr * sn); if (flat) U.push(...cellUV(k, 0.5 + (r * c) / R / 2 * Math.min(1, R), 0.5 + (r * sn) / R / 2 * Math.min(1, R))); else { const t = a / Math.PI / 2, m = Math.abs(((t * 2) % 2) - 1); U.push(...cellUV(k, k === WOOD ? Math.min(1, v / 2) : m, k === WOOD ? m : Math.min(1, v / 1.5))); } };
        if (r0 > 1e-5) { put(r0, y0, c0, s0, a0, v0); put(r0, y0, c1, s1, a1, v0); put(r1, y1, c1, s1, a1, v1); }
        if (r1 > 1e-5) { put(r0, y0, c0, s0, a0, v0); put(r1, y1, c1, s1, a1, v1); put(r1, y1, c0, s0, a0, v1); } } }
    return finish(P, N, U);
  });
}
export function cylGeo(rt, rb, h, seg = 8, k = PLAIN) {
  const r = Math.max(rt, rb), n = LOW ? Math.min(seg, 10) : Math.max(seg, r > 0.25 ? 22 : r > 0.09 ? 14 : r > 0.03 ? 9 : 6), c = LOW || r < 0.09 || h < 0.025 ? 0 : Math.min(0.02, h * 0.25, r * 0.2);
  return turnGeo(c ? [[0, h / 2], [Math.max(0, rt - c), h / 2], [rt, h / 2 - c], [rb, -h / 2 + c], [Math.max(0, rb - c), -h / 2], [0, -h / 2]] : [[0, h / 2], [rt, h / 2], [rb, -h / 2], [0, -h / 2]], n, k);
}
// one leaf, from its stem at the origin along +z, folded along the middle and bent down; both sides are drawn
export function leafGeo(len, wid, bend = 0.5, shape = 0) {
  return cached(['l', f3(len), f3(wid), f3(bend), shape, LOW].join(), () => {
    const st = LOW ? 3 : 5, P = [], N = [], U = [], L = [], M = [], R = [];
    for (let i = 0; i <= st; i++) { const t = i / st, w = wid * 0.5 * (shape === 1 ? Math.min(1, 1.2 - t) * (0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, t + 0.2))) * (i === st ? 0 : 1) : Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.06)), 0.8) * (i === st ? 0 : 1)); const a = -bend * t * t, z = len * t * Math.cos(a * 0.6), y = len * (Math.sin(a) * t * 0.8); M.push([0, y, z]); L.push([-w, y + w * 0.32, z]); R.push([w, y + w * 0.32, z]); }
    const V = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3();
    const tri = (a, b, c) => { A.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); B.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]); V.crossVectors(A, B); if (V.lengthSq() < 1e-12) return; V.normalize(); const q = V.y < 0 ? [a, c, b] : [a, b, c]; if (V.y < 0) V.negate();
      for (const [o, s] of [[q, 1], [[q[0], q[2], q[1]], -1]]) for (const p of o) { P.push(...p); N.push(V.x * s, Math.max(0.25, V.y) * (s > 0 ? 1 : -0.4), V.z * s); U.push(...cellUV(PLAIN, 0.5 + p[0], 0.2 + p[2] * 0.5)); } };
    for (let i = 0; i < st; i++) { tri(L[i], M[i], M[i + 1]); tri(L[i], M[i + 1], L[i + 1]); tri(M[i], R[i], R[i + 1]); tri(M[i], R[i + 1], M[i + 1]); }
    return finish(P, N, U);
  });
}
const mulCol = (c, f) => { const q = (s) => Math.max(0, Math.min(255, Math.round(((c >> s) & 255) * f))); return (q(16) << 16) | (q(8) << 8) | q(0); };
export { mulCol };

// ---------------------------------------------------------------- the kit
export function meubelKit(K0) {
  const stack = [new THREE.Matrix4()], tmp = new THREE.Object3D(), M = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3(); let n = 0, turned = false;
  function geo(g, col, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    if (!turned) return K0.geo(g, col, x, y, z, rx, ry, rz, sx, sy, sz);
    tmp.position.set(x, y, z); tmp.rotation.set(rx, ry, rz); tmp.scale.set(sx, sy, sz); tmp.updateMatrix(); M.multiplyMatrices(stack[stack.length - 1], tmp.matrix); M.decompose(p3, q, s3); e.setFromQuaternion(q, 'XYZ');
    K0.geo(g, col, p3.x, p3.y, p3.z, e.x, e.y, e.z, s3.x, s3.y, s3.z);
  }
  const K = {
    geo, kit: K0, get count() { return K0.count; },
    box(w, h, d, col, x, y, z, ry = 0, rx = 0, rz = 0, k) { geo(boxGeo(w, h, d, k === undefined ? look(col) : k, n++), col, x, y, z, rx, ry, rz); },
    cyl(rt, rb, h, col, x, y, z, seg = 8, rx = 0, ry = 0, rz = 0, k) { const a = k === undefined ? look(col) : k; geo(cylGeo(rt, rb, h, seg, a === WOOD && k === undefined && Math.max(rt, rb) < 0.25 ? PLAIN : a), col, x, y, z, rx, ry, rz); },
    turn(prof, col, x, y, z, seg = 12, k = PLAIN, rx = 0, rz = 0) { geo(turnGeo(prof, LOW ? Math.min(seg, 7) : seg, k), col, x, y, z, rx, 0, rz); },
    leaf(g, col, x, y, z, rx, ry) { e.set(rx, ry, 0, 'YXZ'); q.setFromEuler(e); e.setFromQuaternion(q, 'XYZ'); geo(g, col, x, y, z, e.x, e.y, e.z); }, // tipped up by rx, then turned round its stem by ry
    at(x, z, ry, fn, y = 0) { const m = new THREE.Matrix4().makeRotationY(ry); m.setPosition(x, y, z); stack.push(new THREE.Matrix4().multiplyMatrices(stack[stack.length - 1], m)); turned = true; fn(K); stack.pop(); turned = stack.length > 1; },
    build(mat) { const m = K0.build(mat || meubelMat()); if (m) ground(m.geometry); return m; },
  };
  return Object.assign(K, furniture(K));
}
function ground(g) { // sides darken towards the floor, undersides are dark: things stand on the floor instead of hovering over it
  const P = g.attributes.position.array, N = g.attributes.normal.array, C = g.attributes.color.array;
  for (let i = 0; i < P.length; i += 3) { const ny = N[i + 1]; let f = 1; if (ny < 0.6) f = 0.74 + 0.26 * Math.min(1, Math.max(0, P[i + 1]) / 0.7); if (ny < -0.5) f *= 0.7; if (f !== 1) { C[i] *= f; C[i + 1] *= f; C[i + 2] *= f; } }
}

// ---------------------------------------------------------------- the furniture. Everything stands on y 0 round x, z 0, front to +z;
// w is along x. seed: the same place always gets the same things on it. K.at(x, z, ry, () => K.table(...)) puts it down.
const GREENS = [0x3f7f3a, 0x4d9145, 0x2f6a34, 0x5a9a4a], BOTTLE = [0x2f5a34, 0x6a3a1c, 0xc8a050, 0x7a1f1f, 0xd8dcd4], STEELC = 0xc4cace, DARK = 0x2a2c30, CREAM = 0xf4efe2, BRASS = 0xd8b04a;
function furniture(K) {
  const F = {};
  F.bottle = (x, y, z, col, s = 1) => K.turn([[0, 0.3 * s], [0.016 * s, 0.3 * s], [0.018 * s, 0.22 * s], [0.045 * s, 0.17 * s], [0.045 * s, 0], [0, 0]], col, x, y, z, 9);
  F.jar = (x, y, z, col, r = 0.07, h = 0.17, lid = 0x3a2a1e) => { K.turn([[0, h], [r * 0.85, h], [r, h * 0.9], [r, 0], [0, 0]], col, x, y, z, 11); K.turn([[0, h * 1.17], [r * 0.82, h * 1.17], [r * 0.82, h], [0, h]], lid, x, y, z, 11); K.box(r * 1.1, h * 0.36, 0.006, CREAM, x, y + h * 0.45, z + r, 0, 0, 0, PLAIN); };
  F.mug = (x, y, z, col = CREAM) => { K.turn([[0, 0.055], [0.034, 0.055], [0.038, 0.088], [0.044, 0.088], [0.038, 0], [0, 0]], col, x, y, z, 10); K.box(0.012, 0.045, 0.022, col, x + 0.052, y + 0.045, z); };
  F.plate = (x, y, z, food) => { K.turn([[0, 0.01], [0.08, 0.01], [0.125, 0.024], [0.13, 0.02], [0.08, 0], [0, 0]], CREAM, x, y, z, 14); if (food) K.turn([[0, 0.055], [0.05, 0.045], [0.075, 0.01], [0, 0.01]], food, x, y, z, 9); };
  F.carton = (x, y, z, s = 0.4, ry = 0, col = 0xb98d5c) => K.box(s, s * 0.72, s * 0.8, col, x, y + s * 0.36, z, ry, 0, 0, CARD);
  F.leg = (x, z, h, col, r = 0.032) => (LOW ? K.box(r * 1.6, h, r * 1.6, col, x, h / 2, z) : K.turn([[r * 1.1, h], [r * 1.25, h * 0.86], [r * 0.95, h * 0.8], [r * 1.1, h * 0.5], [r * 0.62, 0.02], [r * 0.62, 0], [0, 0]], col, x, 0, z, 8));

  // a bit of life on a work top: ks picks the kinds, one per spot
  const STUFF = {
    till: (x, y, z) => { K.box(0.38, 0.1, 0.36, DARK, x, y + 0.05, z); K.box(0.36, 0.06, 0.2, 0x4a4e54, x, y + 0.14, z - 0.05, 0, 0.35); K.box(0.26, 0.17, 0.03, DARK, x, y + 0.27, z - 0.13, 0, -0.35); K.box(0.22, 0.13, 0.01, 0x8ad8c0, x, y + 0.277, z - 0.11, 0, -0.35, 0, PLAIN); for (let i = 0; i < 6; i++) K.box(0.035, 0.015, 0.03, i === 5 ? 0xd8402a : CREAM, x - 0.06 + (i % 3) * 0.055, y + 0.185 - Math.floor(i / 3) * 0.018, z - 0.03 + Math.floor(i / 3) * 0.05, 0, 0.35); },
    napkins: (x, y, z) => { K.box(0.13, 0.12, 0.12, STEELC, x, y + 0.06, z); K.box(0.1, 0.02, 0.09, 0xffffff, x, y + 0.128, z); },
    sauces: (x, y, z) => { [0xd8261c, 0xf4efe2, 0xf0b020].forEach((c, i) => K.turn([[0, 0.2], [0.008, 0.2], [0.014, 0.155], [0.032, 0.14], [0.032, 0], [0, 0]], c, x - 0.08 + i * 0.08, y, z, 9)); },
    board: (x, y, z, r) => { K.box(0.44, 0.03, 0.28, 0xb98350, x, y + 0.015, z, r() - 0.5, 0, 0, WOOD); K.box(0.2, 0.008, 0.035, 0xd8dde2, x + 0.05, y + 0.035, z + 0.05, 0.5); K.box(0.1, 0.02, 0.028, DARK, x - 0.08, y + 0.04, z + 0.12, 0.5); for (let i = 0; i < 4; i++) K.turn([[0, 0.028], [0.03, 0.022], [0.036, 0], [0, 0]], [0xd8402a, 0x7aa83a, 0xf4efe2][i % 3], x - 0.12 + i * 0.05, y + 0.03, z - 0.06 + (i % 2) * 0.04, 8); },
    bowl: (x, y, z, r) => { K.turn([[0, 0.07], [0.12, 0.07], [0.15, 0.1], [0.16, 0.1], [0.08, 0], [0, 0]], STEELC, x, y, z, 16, STEEL); K.turn([[0, 0.12], [0.06, 0.1], [0.125, 0.07], [0, 0.07]], [0xc8401e, 0xe8a820, 0x8a5a2a, 0x6a7a2a][Math.floor(r() * 4)], x, y, z, 14); },
    bins: (x, y, z, r) => { K.box(0.62, 0.09, 0.32, STEELC, x, y + 0.045, z); for (let i = 0; i < 3; i++) K.box(0.17, 0.03, 0.26, [0x6fa03a, 0xd8402a, 0xf4efe2, 0xe8a820, 0x8a3a6a][Math.floor(r() * 5)], x - 0.2 + i * 0.2, y + 0.095, z, 0, 0, 0, CLOTH); },
    jars: (x, y, z, r) => { for (let i = 0; i < 3; i++) F.jar(x - 0.17 + i * 0.17, y, z, [0xc8401e, 0xe8a820, 0x8a5a2a, 0x6a7a2a, 0xd8a868][Math.floor(r() * 5)]); },
    paper: (x, y, z, r) => { for (let i = 0; i < 3; i++) K.box(0.21, 0.006, 0.29, 0xf6f4ee, x + i * 0.015, y + 0.005 + i * 0.007, z, r() * 0.5, 0, 0, PLAIN); K.box(0.012, 0.012, 0.14, 0x2a4a9a, x + 0.07, y + 0.03, z, 0.8); },
    plates: (x, y, z) => { for (let i = 0; i < 4; i++) F.plate(x, y + i * 0.016, z); F.mug(x + 0.21, y, z + 0.05); F.mug(x + 0.2, y, z - 0.08, 0x3a5a8a); },
    taps: (x, y, z) => { K.box(0.5, 0.05, 0.2, STEELC, x, y + 0.025, z); K.turn([[0, 0.42], [0.05, 0.42], [0.055, 0.38], [0.04, 0.34], [0.04, 0.05], [0.07, 0], [0, 0]], BRASS, x, y + 0.03, z, 12); K.box(0.42, 0.06, 0.06, BRASS, x, y + 0.36, z); for (const dx of [-0.16, 0, 0.16]) { K.cyl(0.012, 0.012, 0.09, BRASS, x + dx, y + 0.31, z + 0.06, 6); K.cyl(0.018, 0.013, 0.13, [0x1a1a1a, 0xc8202a, 0x1f5a34][Math.round(dx / 0.16) + 1], x + dx, y + 0.46, z + 0.02, 8); } },
    glasses: (x, y, z) => { for (let i = 0; i < 4; i++) K.turn([[0, 0.02], [0.028, 0.02], [0.034, 0.13], [0.038, 0.13], [0.028, 0], [0, 0]], i % 2 ? 0xf0b838 : 0xd8e8ec, x - 0.12 + (i % 2) * 0.1, y, z - 0.05 + Math.floor(i / 2) * 0.1, 10); },
    bottles: (x, y, z, r) => { for (let i = 0; i < 4; i++) F.bottle(x - 0.18 + i * 0.12, y, z + (i % 2) * 0.05, BOTTLE[Math.floor(r() * 5)], 0.95); },
  };
  F.till = STUFF.till;
  F.dressTop = (w, y, kinds, seed, avoid = [], d = 0.18) => { const r = rnd(seed), nS = kinds.length ? Math.max(1, Math.floor(w / 1.05)) : 0; for (let i = 0; i < nS; i++) { const x = -w / 2 + (i + 0.5) * (w / nS); if (avoid.some((a) => Math.abs(a - x) < 0.6)) continue; if (i && r() < (LOW ? 0.55 : 0.18)) continue; STUFF[kinds[(i + Math.floor(r() * 1.6) + seed) % kinds.length]](x + (r() - 0.5) * 0.15, y, (r() - 0.5) * d, r); } };

  // a counter: a dark kick plinth, a carcass with framed panels on both long sides, a thick top with an overhang
  F.counter = (w, { h = 1.05, d = 0.94, body = 0xc8402e, top = CREAM, kinds = ['napkins', 'sauces', 'plates', 'jars'], seed = 1, avoid, bare, topK } = {}) => {
    K.box(w - 0.12, 0.12, d - 0.16, mulCol(body, 0.32), 0, 0.06, 0, 0, 0, 0, PLAIN); K.box(w - 0.06, h - 0.18, d - 0.08, body, 0, 0.12 + (h - 0.18) / 2, 0);
    const nP = Math.max(1, Math.round((w - 0.06) / 0.95)), pw = (w - 0.08) / nP; for (const s of [-1, 1]) for (let i = 0; i < nP; i++) K.box(pw - 0.03, h - 0.27, 0.035, body, -w / 2 + 0.04 + pw * (i + 0.5), 0.13 + (h - 0.2) / 2, s * (d / 2 - 0.035), 0, 0, 0, PANEL);
    K.box(w - 0.02, 0.035, d + 0.0, mulCol(body, 0.62), 0, h - 0.045, 0, 0, 0, 0, PLAIN); K.box(w + 0.03, 0.06, d + 0.08, top, 0, h, 0, 0, 0, 0, topK);
    if (!bare) F.dressTop(w - 0.1, h + 0.03, kinds, seed, avoid); };
  // the bar: the same carcass in wood with a brass foot rail, taps, glasses and bottles
  F.bar = (w, o = {}) => { F.counter(w, { h: 1.1, body: 0x6a3a1a, top: 0x3a2010, kinds: ['taps', 'glasses', 'bottles', 'napkins'], ...o }); for (const s of [-1, 1]) K.cyl(0.02, 0.02, w - 0.1, BRASS, 0, 0.2, s * 0.5, 8, 0, 0, Math.PI / 2); };
  // a steel prep table: square legs, a shelf underneath with tubs and boxes, an upstand along the back
  F.prep = (w, { h = 0.95, d = 0.94, col = STEELC, top, seed = 1, kinds = ['board', 'bowl', 'bins', 'jars', 'plates'], bare } = {}) => {
    const r = rnd(seed + 5), T = top || mulCol(col, 1.08); K.box(w, 0.05, d + 0.02, T, 0, h - 0.025, 0); K.box(w - 0.04, 0.07, d - 0.06, mulCol(col, 0.78), 0, h - 0.085, 0); K.box(w - 0.06, 0.03, d - 0.08, col, 0, 0.24, 0);
    const nL = Math.max(1, Math.round(w / 2)); for (let i = 0; i <= nL; i++) for (const s of [-1, 1]) K.box(0.05, h - 0.06, 0.05, mulCol(col, 0.85), -w / 2 + 0.06 + (w - 0.12) * (i / nL), (h - 0.06) / 2, s * (d / 2 - 0.05));
    for (let i = 0; i < Math.floor(w * 1.7); i++) { const x = -w / 2 + 0.3 + i * 0.58; if (x > w / 2 - 0.25) break; const k = r(); if (k < 0.45) K.box(0.44, 0.36, 0.62, [0x8fa6b4, 0xb8bcc0, 0x5a7a9a][i % 3], x, 0.44, 0); else if (k < 0.8) { F.carton(x, 0.255, 0.05, 0.48, r() * 0.3); } else K.cyl(0.19, 0.17, 0.36, 0xe8e6de, x, 0.44, 0, 14); }
    if (!bare) F.dressTop(w - 0.1, h, kinds, seed); };
  // shelving, open on both sides: uprights, boards, goods on every board and boxes on the top one (what the camera sees)
  F.rack = (w, { h = 2.0, d = 0.86, col = 0x3a5aa0, goods = [0xe8a020, 0xc8402e, 0xf2c43a], seed = 1, wood = false } = {}) => {
    const r = rnd(seed + 11), nB = Math.max(1, Math.round(w / 1.4)), lv = [0.12, 0.62, 1.12, 1.62].filter((y) => y < h - 0.2), up = wood ? col : mulCol(col, 0.9);
    for (let i = 0; i <= nB; i++) { const x = -w / 2 + 0.05 + (w - 0.1) * (i / nB); for (const s of [-1, 1]) K.box(0.055, h, 0.055, up, x, h / 2, s * (d / 2 - 0.03)); if (!LOW) for (const y of [0.4, 1.0, 1.6]) if (y < h) K.box(0.03, 0.03, d - 0.08, up, x, y, 0, 0, y === 1.0 ? 0.35 : -0.35); }
    for (const y of [...lv, h - 0.06]) { K.box(w - 0.06, 0.04, d - 0.04, wood ? mulCol(col, 1.1) : 0xc8b490, 0, y, 0, 0, 0, 0, wood ? undefined : WOOD); K.box(w - 0.06, 0.07, 0.02, up, 0, y, d / 2 - 0.01); }
    lv.concat(h - 0.06).forEach((y, li) => { const y0 = y + 0.02, topL = li === lv.length; for (let x = -w / 2 + 0.28; x < w / 2 - 0.16; ) { const k = r(), g = goods[Math.floor(r() * goods.length)];
      if (topL && r() < 0.16) { x += 0.4; continue; }
      if (k < 0.42) { const s = 0.4 + r() * 0.06; F.carton(x + 0.02, y0, (r() - 0.5) * 0.12, s, (r() - 0.5) * 0.25, r() < 0.55 ? 0xb98d5c : mulCol(g, 0.95)); x += 0.5; }
      else if (k < 0.72 || topL) { const wd = 0.36; K.box(wd, 0.3, d - 0.24, g, x, y0 + 0.15, 0, 0, 0, 0, PLAIN); K.box(wd + 0.03, 0.04, d - 0.2, mulCol(g, 0.7), x, y0 + 0.31, 0, 0, 0, 0, PLAIN); for (const s of LOW ? [1] : [-1, 1]) K.box(0.18, 0.12, 0.012, CREAM, x, y0 + 0.15, s * (d / 2 - 0.115), 0, 0, 0, PLAIN); x += 0.45; }
      else { for (const z of [-0.2, 0.2]) for (let q = 0; q < (LOW ? 1 : 2); q++) F.jar(x - 0.08 + q * 0.18, y0, z, g, 0.08, 0.22); x += 0.42; } } }); };
  // a slatted wooden crate, corner posts and battens, a lid that does not quite fit or a load of spice jars in straw
  F.crate = ({ s = 0.86, h = 0.86, col = 0x9a7444, seed = 1, open } = {}) => { const r = rnd(seed + 3), dk = mulCol(col, 0.72), op = open === undefined ? r() < 0.25 : open;
    K.box(s - 0.05, h - 0.04, s - 0.05, col, 0, h / 2, 0, 0, 0, 0, PLANKS); for (const x of [-1, 1]) for (const z of [-1, 1]) K.box(0.075, h, 0.075, dk, x * (s / 2 - 0.025), h / 2, z * (s / 2 - 0.025));
    for (const y of [0.05, h - 0.05]) { for (const z of [-1, 1]) K.box(s - 0.1, 0.085, 0.035, dk, 0, y, z * (s / 2 - 0.005)); for (const x of [-1, 1]) K.box(0.035, 0.085, s - 0.1, dk, x * (s / 2 - 0.005), y, 0); }
    if (op) { K.box(s - 0.13, 0.02, s - 0.13, 0xd8bc78, 0, h - 0.012, 0, 0, 0, 0, JUTE); for (let i = 0; i < 4; i++) K.turn([[0, 0.05], [0.09, 0.05], [0.1, 0.035], [0.1, 0], [0, 0]], [0xc8202a, 0xe8b020, 0x2f6a34][Math.floor(r() * 3)], (i % 2 ? 1 : -1) * 0.17, h, (i < 2 ? 1 : -1) * 0.17, 14); }
    else { for (const x of [-1, 1]) K.box(0.09, 0.03, s - 0.02, dk, x * s * 0.28, h + 0.012, 0); if (r() < 0.45) F.carton((r() - 0.5) * 0.2, h + 0.03, (r() - 0.5) * 0.2, 0.42, r() * 1.5); } };
  F.pallet = (w, d = 0.92, col = 0xa8804c) => { for (const z of [-0.38, 0, 0.38]) K.box(w - 0.06, 0.09, 0.09, mulCol(col, 0.75), 0, 0.065, z * d); const nS = Math.max(4, Math.round(w / 0.19)); for (let i = 0; i < nS; i++) K.box((w - 0.06) / nS - 0.035, 0.025, d, i % 3 ? col : mulCol(col, 0.88), -w / 2 + 0.03 + ((w - 0.06) / nS) * (i + 0.5), 0.125, 0, 0, 0, 0, WOOD); };
  // tall fridges and vending machines: a door per cell with a handle, a glowing window, boxes and dust on top
  F.fridge = (w, { h = 1.8, d = 0.88, col = 0xe8e8e0, seed = 1 } = {}) => { const r = rnd(seed + 7), nD = Math.max(1, Math.round(w)), dw = (w - 0.06) / nD; K.box(w - 0.08, 0.1, d - 0.1, DARK, 0, 0.05, 0); K.box(w - 0.04, h - 0.1, d - 0.04, col, 0, 0.1 + (h - 0.1) / 2, 0);
    for (let i = 0; i < nD; i++) { const x = -w / 2 + 0.03 + dw * (i + 0.5); for (const s of [1, -1]) { K.box(dw - 0.04, h - 0.42, 0.05, mulCol(col, 1.04), x, (h - 0.42) / 2 + 0.16, s * (d / 2 - 0.01)); K.cyl(0.014, 0.014, 0.5, 0x8a9096, x + dw * 0.38, h * 0.55, s * (d / 2 + 0.05), 8); }
      K.box(dw - 0.1, 0.12, 0.03, [0xc8202a, 0x2a5a9a, 0xe8a020][Math.floor(r() * 3)], x, h - 0.12, d / 2 - 0.0); K.box(dw * 0.62, 0.04, 0.3, mulCol(col, 0.55), x, h + 0.01, -0.2); for (let q = 0; q < 4; q++) K.box(dw * 0.54, 0.012, 0.03, DARK, x, h + 0.035, -0.3 + q * 0.066);
      if (r() < 0.5) F.carton(x + (r() - 0.5) * 0.2, h, 0.16, 0.4, r() * 0.6); } };
  F.table = (w, { h = 0.76, d = 0.9, top = 0x9a6a3c, leg = 0x4a2c16, seed = 1, kinds = ['plates', 'napkins', 'sauces', 'glasses'], cloth, bare } = {}) => { K.box(w, 0.045, d, top, 0, h - 0.022, 0); if (!cloth) K.box(w - 0.16, 0.09, d - 0.16, leg, 0, h - 0.09, 0); else for (const s of [-1, 1]) { K.box(w + 0.012, 0.2, 0.012, cloth, 0, h - 0.1, s * (d / 2 + 0.004), 0, 0, 0, CLOTH); K.box(0.012, 0.2, d + 0.012, cloth, s * (w / 2 + 0.004), h - 0.1, 0, 0, 0, 0, CLOTH); }
    if (cloth) K.box(w + 0.016, 0.012, d + 0.016, cloth, 0, h + 0.004, 0, 0, 0, 0, CLOTH); for (const x of [-1, 1]) for (const z of [-1, 1]) F.leg(x * (w / 2 - 0.09), z * (d / 2 - 0.09), h - 0.045, leg); if (!bare) F.dressTop(w, h + (cloth ? 0.01 : 0), kinds, seed); };
  // an office desk: two drawer pedestals, a leather pad, a lamp, papers and an old laptop
  F.desk = (w, { h = 0.8, d = 0.9, col = 0x3a1a0a, seed = 1 } = {}) => { const c = mulCol(col, col < 0x500000 ? 1.7 : 1), dk = mulCol(c, 0.7), pw = Math.min(0.5, w * 0.3); K.box(w, 0.05, d, c, 0, h - 0.025, 0); K.box(w - 0.06, 0.05, d - 0.06, dk, 0, h - 0.075, 0);
    for (const x of [-1, 1]) { K.box(pw, h - 0.1, d - 0.1, c, x * (w / 2 - pw / 2 - 0.04), (h - 0.1) / 2, 0); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { K.box(pw - 0.06, 0.19, 0.025, c, x * (w / 2 - pw / 2 - 0.04), 0.14 + i * 0.215, s * (d / 2 - 0.045), 0, 0, 0, PANEL); K.box(0.1, 0.02, 0.025, BRASS, x * (w / 2 - pw / 2 - 0.04), 0.15 + i * 0.215, s * (d / 2 - 0.025)); } }
    K.box(0.56, 0.008, 0.38, 0x2f5a44, 0, h + 0.004, 0.1, 0, 0, 0, CLOTH); const r = rnd(seed + 9); if (w > 1.3) { K.turn([[0, 0.03], [0.08, 0.03], [0.09, 0], [0, 0]], BRASS, w / 2 - 0.2, h, -0.2, 14); K.cyl(0.011, 0.011, 0.28, BRASS, w / 2 - 0.2, h + 0.16, -0.2, 6); K.turn([[0, 0.09], [0.045, 0.09], [0.115, 0], [0.1, 0], [0, 0.08]], 0x1f6a44, w / 2 - 0.2, h + 0.27, -0.18, 14); STUFF.paper(-w / 2 + 0.32, h, 0.05, r); } K.box(0.36, 0.018, 0.25, DARK, 0, h + 0.017, 0.08); K.box(0.36, 0.23, 0.015, DARK, 0, h + 0.13, -0.08, 0, -0.25); K.box(0.32, 0.19, 0.004, 0x6aa8d8, 0, h + 0.132, -0.07, 0, -0.25, 0, PLAIN); F.mug(0.32, h, 0.16, 0xc8402e); };
  // a café chair, seen from the back rest at -z: bent back, two slats, four splayed legs, a cushion if it has a colour
  F.chair = ({ col = 0x6a4022, seat, h = 0.45, metal } = {}) => { K.box(0.4, 0.035, 0.4, col, 0, h - 0.018, 0); if (seat) K.box(0.37, 0.045, 0.37, seat, 0, h + 0.018, 0.005, 0, 0, 0, CLOTH);
    for (const x of [-1, 1]) { const lc = metal ? 0x5a5e64 : col; K.cyl(0.015, 0.012, h, lc, x * 0.175, h / 2, 0.175, 6, -0.06, 0, x * 0.05); K.cyl(0.015, 0.012, h, lc, x * 0.175, h / 2, -0.175, 6, 0.08, 0, x * 0.05); K.cyl(0.015, 0.017, 0.46, lc, x * 0.175, h + 0.22, -0.215, 6, -0.12); }
    for (const [y, hh] of [[0.24, 0.05], [0.4, 0.1]]) K.box(0.36, hh, 0.022, seat && metal ? seat : col, 0, h + y, -0.215 - y * 0.08, 0, -0.12); };
  F.stool = ({ h = 0.75, col = 0x3a2412, leg = 0x5a5e64 } = {}) => { K.turn([[0, h + 0.02], [0.15, h + 0.02], [0.18, h], [0.18, h - 0.035], [0.15, h - 0.05], [0, h - 0.05]], col, 0, 0, 0, 16, CLOTH); K.cyl(0.024, 0.024, h - 0.08, leg, 0, h / 2 - 0.02, 0, 8); K.turn([[0.024, 0.06], [0.06, 0.035], [0.19, 0.015], [0.19, 0], [0, 0]], leg, 0, 0, 0, 16, STEEL); if (h > 0.6) K.geo(torus(0.13, 0.011), leg, 0, 0.26, 0, Math.PI / 2); };
  F.bistro = ({ top = 0xd8d0bc, h = 0.75, r = 0.37, seed = 1, stools = true } = {}) => { K.turn([[0, h + 0.012], [r - 0.02, h + 0.012], [r, h], [r, h - 0.02], [r - 0.03, h - 0.035], [0, h - 0.035]], top, 0, 0, 0, 24, PLAIN); K.geo(torus(r - 0.006, 0.012), BRASS, 0, h - 0.006, 0, Math.PI / 2); K.turn([[0.03, h - 0.03], [0.024, 0.3], [0.04, 0.12], [0.19, 0.03], [0.2, 0], [0, 0]], DARK, 0, 0, 0, 14); STUFF[['plates', 'glasses', 'sauces', 'napkins'][seed % 4]](-0.04, h + 0.012, 0, rnd(seed));
    if (stools) for (const [x, z] of [[0.42, 0.2], [-0.42, -0.2]]) K.at(x, z, 0, () => F.stool({ h: 0.47, col: [0x7a2a1e, 0x3a5a3a, 0x3a2a1a][seed % 3] })); };
  // a sofa: a plinth, a cushion per cell, a rolled back at -z and arms at the ends
  F.sofa = (w, { col = 0x6a2a5a, d = 0.88, h = 0.75, armL = true, armR = true } = {}) => { const nC = Math.max(1, Math.round(w / 0.95)), dk = mulCol(col, 0.78), x0 = -w / 2 + (armL ? 0.2 : 0.02), x1 = w / 2 - (armR ? 0.2 : 0.02), cw = (x1 - x0) / nC; K.box(w - 0.08, 0.22, d - 0.08, dk, 0, 0.19, 0, 0, 0, 0, CLOTH); for (const x of [-1, 1]) for (const z of [-1, 1]) K.cyl(0.03, 0.02, 0.08, 0x2a1a0e, x * (w / 2 - 0.12), 0.04, z * (d / 2 - 0.12), 8);
    for (let i = 0; i < nC; i++) { const x = x0 + cw * (i + 0.5); K.geo(boxGeo(cw - 0.02, 0.17, d - 0.3, CLOTH, i, LOW ? 0 : 0.05), col, x, 0.38, 0.09); K.geo(boxGeo(cw - 0.03, 0.36, 0.2, CLOTH, i, LOW ? 0 : 0.06), mulCol(col, 1.08), x, 0.6, -d / 2 + 0.24, -0.16); if (i % 2) K.geo(boxGeo(0.3, 0.3, 0.1, CLOTH, i, LOW ? 0 : 0.045), 0xe8a83a, x, 0.58, -0.04, -0.5, 0.25); }
    K.geo(boxGeo(w - 0.06, h - 0.1, 0.16, CLOTH, 0, LOW ? 0 : 0.05), dk, 0, 0.1 + (h - 0.1) / 2, -d / 2 + 0.1); for (const [on, s] of [[armL, -1], [armR, 1]]) if (on) K.geo(boxGeo(0.18, 0.5, d - 0.06, CLOTH, 1, LOW ? 0 : 0.06), dk, s * (w / 2 - 0.11), 0.33, 0); };
  // a fruitautomaat per cell: cabinet, sloped deck with buttons, a lit top box, a lever
  F.slot = (w, { h = 1.7, col = 0x7a1a3a, seed = 1 } = {}) => { const nM = Math.max(1, Math.round(w)); for (let i = 0; i < nM; i++) { const x = -w / 2 + (i + 0.5) * (w / nM), c = i % 2 ? mulCol(col, 0.78) : col; K.box(0.84, 0.86, 0.76, mulCol(c, 0.6), x, 0.43, 0); K.box(0.8, h - 0.86, 0.5, c, x, 0.86 + (h - 0.86) / 2, -0.13); K.box(0.82, 0.07, 0.36, 0xd8b04a, x, 0.92, 0.2, 0, 0.28); for (let q = 0; q < 4; q++) K.cyl(0.035, 0.035, 0.03, [0xe8302a, 0xf2c43a, 0x3aa0d8, 0xf4efe2][q], x - 0.24 + q * 0.16, 0.985, 0.26, 10, 0.28); K.box(0.66, 0.42, 0.02, 0x16161c, x, 1.24, 0.13); K.box(0.84, 0.05, 0.54, BRASS, x, h - 0.02, -0.13); K.cyl(0.014, 0.014, 0.34, STEELC, x + 0.44, 1.14, 0.05, 6); K.turn([[0, 0.05], [0.035, 0.03], [0.035, -0.02], [0, -0.04]], 0xe8302a, x + 0.44, 1.33, 0.05, 10); } };
  // one row of a pool table (rows stack in z; near/far say whether the long cushions are on this row)
  F.pool = (w, { h = 0.85, col = 0x1a6a3a, near = true, far = true, seed = 1 } = {}) => { const r = rnd(seed), WD = 0x5a3216, z0 = far ? -0.47 : -0.5, z1 = near ? 0.47 : 0.5; K.box(w - 0.1, 0.2, z1 - z0, 0x4a2812, 0, h - 0.16, (z0 + z1) / 2); K.box(w - 0.2, 0.03, z1 - z0, col, 0, h - 0.045, (z0 + z1) / 2, 0, 0, 0, CLOTH); for (const [on, z] of [[near, 0.42], [far, -0.42]]) if (on) { K.box(w - 0.04, 0.08, 0.13, WD, 0, h - 0.01, z); for (const x of [-1, 1]) F.leg(x * (w / 2 - 0.2), z * 0.8, h - 0.25, WD, 0.06); for (const x of [-w / 2 + 0.13, 0, w / 2 - 0.13]) K.cyl(0.055, 0.055, 0.012, 0x0c0c0c, x, h + 0.033, z * 0.93, 12); }
    for (const x of [-1, 1]) K.box(0.13, 0.08, z1 - z0, WD, x * (w / 2 - 0.08), h - 0.01, (z0 + z1) / 2); for (let i = 0; i < 5; i++) K.turn([[0, 0.05], [0.018, 0.043], [0.025, 0.025], [0.018, 0.007], [0, 0]], [0xf4efe2, 0xe8302a, 0xf2c43a, 0x2a4a9a, 0x1a1a1a][i], (r() - 0.5) * (w - 0.6), h - 0.03, (r() - 0.5) * 0.5, 8); };
  F.gym = (w, { h = 0.5, col = 0x1a1a1a } = {}) => { K.geo(boxGeo(w - 0.25, 0.09, 0.32, CLOTH, 0, LOW ? 0 : 0.035), col === 0x1a1a1a ? 0x9a1f1f : col, 0, h - 0.05, 0); for (const x of [-1, 1]) { K.box(0.05, h - 0.09, 0.05, 0x4a4e54, x * (w / 2 - 0.3), (h - 0.09) / 2, 0); K.box(0.06, 0.05, 0.6, 0x4a4e54, x * (w / 2 - 0.3), 0.03, 0); } K.cyl(0.014, 0.014, 0.95, STEELC, -w / 2 + 0.35, h + 0.12, 0, 8, Math.PI / 2); for (const s of [-1, 1]) for (const [q, rr] of [[0.4, 0.17], [0.35, 0.13]]) K.cyl(rr, rr, 0.04, q === 0.4 ? 0x1c1c20 : 0xc8202a, -w / 2 + 0.35, h + 0.12, s * q, 18, Math.PI / 2); };

  // plants as an Amsterdam windowsill has them: 0 rubberplant, 1 vrouwentong (sansevieria), 2 gatenplant, 3 graslelie. h is the top
  F.pot = (r, h, col) => { K.turn([[0, h - 0.035], [r * 0.86, h - 0.035], [r * 0.88, h], [r, h], [r, h * 0.8], [r * 0.93, h * 0.78], [r * 0.72, 0], [0, 0]], col, 0, 0, 0, 18); K.turn([[0, h - 0.025], [r * 0.85, h - 0.033], [0, h - 0.04]], 0x3a2616, 0, 0, 0, 12); };
  F.plant = ({ kind = 0, h = 1.1, r = 0.2, pot = 0xb8622e, seed = 1 } = {}) => { const q = rnd(seed + 19), ph = Math.min(0.42, r * 1.75), L = (n0) => (LOW ? Math.ceil(n0 / 2) : n0); F.pot(r, ph, pot); const H = h - ph;
    if (kind === 1) { for (let i = 0; i < L(13); i++) { const a = q() * 6.28, rr = q() * r * 0.55, hh = H * (0.55 + q() * 0.45); K.leaf(leafGeo(hh, 0.09, 0.05, 1), GREENS[i % 4], Math.cos(a) * rr, ph - 0.05, Math.sin(a) * rr, -1.35 - q() * 0.12, a, 0); } }
    else if (kind === 3) { for (let i = 0; i < L(26); i++) { const a = i * 2.4; K.leaf(leafGeo(H * (0.75 + q() * 0.5), 0.045, 1.5, 1), i % 3 ? 0x6fae4e : 0xb8d08a, 0, ph - 0.03, 0, -0.75 - q() * 0.5, a, 0, 1, 1, 1); } }
    else { const nS = kind === 2 ? 5 : 3; for (let s = 0; s < nS; s++) { const a = s * 2.2 + q(), lean = 0.1 + q() * 0.14, sh = H * (0.72 + q() * 0.22), tx = Math.cos(a) * lean * sh, tz = Math.sin(a) * lean * sh; K.cyl(0.012, 0.018, sh, 0x5a4a2a, tx / 2, ph + sh / 2, tz / 2, 6, Math.atan2(tz, sh), 0, -Math.atan2(tx, sh));
        const nl = L(kind === 2 ? 5 : 9); for (let i = 0; i < nl; i++) { const t = 0.35 + 0.65 * ((i + 1) / nl), la = i * 2.4 + s, big = kind === 2 ? 0.34 : 0.25; K.leaf(leafGeo(big * (0.8 + q() * 0.4), big * (kind === 2 ? 0.75 : 0.46), 0.8), GREENS[(i + s) % 4], tx * t, ph + sh * t, tz * t, -0.55 + (1 - t) * 0.5 + (q() - 0.5) * 0.3, la, 0); } } } };
  // a planter box full of low green and a few flowers
  F.planter = (w, { col = 0x7a5230, d = 0.8, h = 0.55, seed = 1 } = {}) => { const q = rnd(seed + 2); K.box(w - 0.1, h, d, col, 0, h / 2, 0, 0, 0, 0, PLANKS); K.box(w - 0.04, 0.05, d + 0.06, mulCol(col, 0.8), 0, h - 0.01, 0); K.box(w - 0.18, 0.03, d - 0.1, 0x3a2616, 0, h + 0.005, 0); const nL = Math.round(w * (LOW ? 12 : 30)); for (let i = 0; i < nL; i++) { const x = (q() - 0.5) * (w - 0.3), z = (q() - 0.5) * (d - 0.25), a = q() * 6.28; K.leaf(leafGeo(0.3 + q() * 0.16, 0.13, 0.7), GREENS[i % 4], x, h + q() * 0.22, z, -0.9 + q() * 0.5, a, 0); if (i % 5 === 0) K.turn([[0, 0.05], [0.045, 0.035], [0.03, 0], [0, 0]], [0xe8405a, 0xf2c43a, 0xf4efe2, 0xe8862c][Math.floor(q() * 4)], x, h + 0.3 + q() * 0.12, z, 7); } };
  return F;
}
function torus(R, r) { return cached(`o${f3(R)},${f3(r)},${LOW}`, () => { const g = new THREE.TorusGeometry(R, r, LOW ? 4 : 6, LOW ? 12 : 22).toNonIndexed(), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, ...cellUV(PLAIN, u.getX(i), u.getY(i))); return g; }); }

// ---------------------------------------------------------------- loose meshes: a level's own furniture drawing calls box(w, h, d,
// material, ...) and cyl(...) from js/main.js; these take the same call and give the part a bevel and a place in the atlas. A plain
// painted Lambert material only: anything with a texture, a glow or glass stays as it is.
const mats = new Map();
export function meshes(box, cyl) {
  const plain = (m) => m && m.isMeshLambertMaterial && !m.map && !m.transparent && !m.flatShading && !m.wireframe && !(m.emissive && m.emissive.getHex());
  const mat = (hex) => { let m = mats.get(hex); if (!m) mats.set(hex, (m = new THREE.MeshLambertMaterial({ color: hex, map: atlas() }))); return m; }; let n = 0;
  return {
    box: (w, h, d, m, ...a) => { const b = box(w, h, d, m, ...a); if (plain(m)) { const hex = m.color.getHex(); b.geometry = boxGeo(w, h, d, look(hex), n++); b.material = mat(hex); } return b; },
    cyl: (rt, rb, h, m, x, y, z, parent, seg = 10) => { const b = cyl(rt, rb, h, m, x, y, z, parent, seg); if (plain(m)) { const hex = m.color.getHex(), k = look(hex); b.geometry = cylGeo(rt, rb, h, seg, k === WOOD && Math.max(rt, rb) < 0.25 ? PLAIN : k); b.material = mat(hex); } return b; },
  };
}
// a level's K and w are mostly the same two boxes in its own colours: run the drawing dry and read them. Returns [body, top] or null
export function twoBoxes(draw, args) {
  const got = []; let other = false; const stub = { position: { set() {} }, rotation: {}, scale: { set() {} } };
  try { draw({ ...args, root: { add() { other = true; } }, box: (w, h, d, m) => { got.push([h, m && m.color ? m.color.getHex() : 0]); return stub; }, cyl: () => { other = true; return stub; } }); } catch (e) { return null; }
  return !other && got.length === 2 && got[0][0] > 0.6 && got[1][0] < 0.12 ? [got[0][1], got[1][1]] : null;
}
