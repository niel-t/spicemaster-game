// The crowd of De Bazaar (2027-01-02, "the characters in the Bazaar are very low res"). The shoppers and the guests at the tables were balls on
// sticks. Now they are the same painted people as everybody else: each look is built once, posed standing and seated, and baked into plain
// geometry; everybody's paint sits on one sheet. So a tile of the hall full of people is one draw, and nothing runs per person per frame.
// Clothes and headscarves painted white on the sheet take a colour of their own per person, so nobody meets his double.
// The work is done a piece a frame while Eddy walks up (step()); until then the old figures stand in (js/bazaar.js), and their shape casts the shadow.
import { makePS2Person, finishing, poseNow, sheetMaterial } from './characters.js';
import { mk } from './buurtfolk.js';
import { MESHQ } from './ps2c.js';
import { SHADOW_GEO } from './richtex.js';

const W = 0xf4f2ee, HANG = [[0.06, -0.06], [0.06, 0.06]], BAG = [[0.02, -0.1], [-0.5, 0.05]], FOLD = [[-0.75, 0.35], [-0.75, -0.35]], PHONE = [[-1.0, 0.15], [0.05, 0.06]], POINT = [[-1.15, 0], [0.05, 0.08]], EAT = [[-0.95, 0.25], [-0.85, -0.25]];
// kind: m, f, s (headscarf), k (child); arms while standing
const LOOKS = [
  { kind: 'm', arms: HANG, look: { skin: 0xd8a67e, hair: 0x1a1410, hs: 'normal', stubble: 1, shirt: W, pants: 0x2a3a5a, shoes: 0xe8e8e8 } },
  { kind: 's', arms: BAG, look: { fem: 1, skin: 0xe0b48e, hair: 0x1a1210, hat: 'wrap', hatC: W, shirt: 0x2a2a32, jacket: 0x2a2a32, pants: 0x1a1a1e, skirt: 0x1d1d24 } },
  { kind: 'm', arms: PHONE, look: { skin: 0xb87a52, hair: 0x14100c, hs: 'buzz', beard: 0x1a1410, shirt: W, pants: 0x1a1a1e, shoes: 0xe8e8e8 } },
  { kind: 'f', arms: BAG, look: { fem: 1, skin: 0xf0cdb4, hair: 0xd8b878, hs: 'long', shirt: W, pants: 0x3a4a6a } },
  { kind: 'm', arms: FOLD, look: { skin: 0xe8bc98, hair: 0x9a9a96, hs: 'slick', stache: 1, glasses: 1, body: 'stocky', shirt: W, pants: 0x6a5a4a, buttons: 1 } },
  { kind: 's', arms: HANG, look: { fem: 1, skin: 0xb87a52, hair: 0x1a1210, hat: 'wrap', hatC: W, body: 'stocky', shirt: W, pants: 0x2a2a30, robe: 1 } },
  { kind: 'f', arms: POINT, look: { fem: 1, skin: 0xd0a078, hair: 0x1a1210, hs: 'long', shirt: W, pants: 0x2a2a30, heels: 1 } },
  { kind: 'm', arms: BAG, look: { skin: 0xf0cdb4, hair: 0xb89058, hs: 'curly', body: 'big', shirt: W, pants: 0x4a4e56 } },
  { kind: 'k', arms: POINT, look: { skin: 0xd8a67e, hair: 0x1a1410, hs: 'curly', shirt: W, pants: 0x2a5a9a, sleeves: 'short', shoes: 0xc8102e } },
  { kind: 's', arms: POINT, look: { fem: 1, skin: 0xf0c8a8, hair: 0x2a1a10, hat: 'wrap', hatC: W, glasses: 1, shirt: W, pants: 0x3a3a44, skirt: 0x3a3a44 } },
  { kind: 'm', arms: HANG, look: { skin: 0x8a5a3a, hair: 0x100c0a, hs: 'buzz', shirt: W, pants: 0x3a3e46, shoes: 0xe8e8e8 } },
  { kind: 'm', arms: FOLD, look: { skin: 0xc48a5e, hair: 0xd8d4cc, hs: 'buzz', beard: 0xe0dcd4, fluff: 1, hat: 'kufi', hatC: W, shirt: 0xe8e0d0, pants: 0xe8e0d0, robe: 1 } },
  { kind: 'f', arms: FOLD, look: { fem: 1, skin: 0xe8c0a0, hair: 0xa8a49c, hs: 'big', glasses: 1, body: 'stocky', shirt: W, pants: 0x4a4a52, skirt: 0x4a4a52 } },
  { kind: 'm', arms: PHONE, look: { skin: 0xe8bc98, hair: 0x3a2418, hs: 'normal', body: 'fat', shirt: W, pants: 0x2a3a50 } },
  { kind: 'k', arms: HANG, look: { fem: 1, skin: 0xe0b48e, hair: 0x2a1a10, hs: 'long', shirt: W, pants: 0x8a3a6a } },
  { kind: 'f', arms: PHONE, look: { fem: 1, skin: 0x8a5a3a, hair: 0x14100c, hs: 'curly', shirt: W, pants: 0x2a3a5a } },
];
const KIND = { m: [], f: [], s: [], k: [] }; LOOKS.forEach((l, i) => KIND[l.kind].push(i));
const COLS = [0xc8102e, 0x2a5a9a, 0xf2f2f0, 0x2c2c32, 0x2f7a4a, 0xe8b52a, 0xd84a7a, 0x8a8e94, 0xe8802c, 0x6a4a9a, 0x3a9aa8, 0x8a3a2a, 0xd8c8a0, 0x4a6a3a].map((c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255]);
const bright = (px, x, y) => { let m = -1, o = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const e = (Math.max(0, Math.min(255, y + j)) * 256 + Math.max(0, Math.min(255, x + i))) * 4, s = Math.min(px[e], px[e + 1], px[e + 2]); if (s > m) { m = s; o = e; } } return [px[o], px[o + 1], px[o + 2]]; }; // past a seam or a fold line
const lin = (v) => Math.round(Math.pow(v / 255, 2.2) * 255), CELL = 256, COLUMNS = 8;

// A shopper is a hand high on the screen: points of the mesh that lie within a few centimetres of each other, and of each other's paint, become one
// (body, head, paint). Worked out on the standing mesh, once: the seated pose shares it
const GRID = [0.05, 0.04, 14];
function welding(key) { const at = new Map(), to = new Uint32Array(key.length); key.forEach((k, i) => { let n = at.get(k); if (n == null) at.set(k, (n = at.size)); to[i] = n; }); return { to, n: at.size }; }
function thin(S, { to, n }) {
  const R = { n, pos: new Float32Array(n * 3), nor: new Float32Array(n * 3), uv: new Uint16Array(n * 2), dye: new Uint8Array(n), idx: null }, c = new Float32Array(n), uv = new Float32Array(n * 2), out = [];
  for (let i = 0; i < S.n; i++) { const t = to[i]; c[t]++; for (let k = 0; k < 3; k++) { R.pos[t * 3 + k] += S.pos[i * 3 + k]; R.nor[t * 3 + k] += S.nor[i * 3 + k]; } uv[t * 2] += S.uv[i * 2]; uv[t * 2 + 1] += S.uv[i * 2 + 1]; R.dye[t] = Math.max(R.dye[t], S.dye[i]); }
  for (let t = 0; t < n; t++) { const l = Math.hypot(R.nor[t * 3], R.nor[t * 3 + 1], R.nor[t * 3 + 2]) || 1; for (let k = 0; k < 3; k++) { R.pos[t * 3 + k] /= c[t]; R.nor[t * 3 + k] /= l; } R.uv[t * 2] = uv[t * 2] / c[t]; R.uv[t * 2 + 1] = uv[t * 2 + 1] / c[t]; }
  for (let i = 0; i < S.idx.length; i += 3) { const a = to[S.idx[i]], b = to[S.idx[i + 1]], d = to[S.idx[i + 2]]; if (a !== b && b !== d && a !== d) out.push(a, b, d); }
  R.idx = new Uint32Array(out); return R;
}

// the baked people are kept for the next visit: { at: looks done, sheet, mat, P: [{ stand, seat }] }
let B = null, job = null, THREE = null;
function* bake(low) {
  const ids = LOOKS.map((_, i) => i).filter((i) => !low || i < 10), rows = Math.ceil(ids.length * 2 / COLUMNS), cv = document.createElement('canvas'); cv.width = COLUMNS * CELL; cv.height = rows * CELL;
  const g = cv.getContext('2d'), light = (f) => { const q = MESHQ.k; MESHQ.k = 1; try { return f(); } finally { MESHQ.k = q; } }, grp = new THREE.Group(), v = new THREE.Vector3(), q = new THREE.Vector3(), P = [];
  for (const [n, i] of ids.entries()) {
    const L = LOOKS[i], p = light(() => makePS2Person({ ...mk({ calm: 0.7, smile: i % 3 ? 1 : 0, ...L.look }), tex: CELL }, { lazy: 'own' })), u = p.userData, md = u.ps2.md, w = finishing(md); while (!light(() => w.next()).done) yield;
    // the paint: two cells of the sheet, and which of it is white cloth that takes a colour
    const white = md.mats.map((m, k) => { const im = m.map.image, c = n * 2 + k, x = (c % COLUMNS) * CELL, y = Math.floor(c / COLUMNS) * CELL; g.drawImage(im, x, y, CELL, CELL); return [x, y, g.getImageData(x, y, CELL, CELL).data]; }); yield;
    const pose = (sit) => { const A = sit ? EAT : L.arms; A.forEach(([x, z], k) => { u.arms[k].rotation.x = x; u.arms[k].rotation.z = z; }); u.seated = sit; u.legs.forEach((l) => { l.rotation.x = sit ? -1.45 : 0; }); u.body.position.y = sit ? 0.47 - 0.9 : 0; p.updateMatrixWorld(true); poseNow(p); p.updateMatrixWorld(true); u.body.updateMatrix(); };
    let weld = null; const shape = () => { let nv = 0, ni = 0; for (const m of md.meshes) { nv += m.geometry.attributes.position.count; ni += m.geometry.index.count; }
      const S = { n: nv, pos: new Float32Array(nv * 3), nor: new Float32Array(nv * 3), uv: new Uint16Array(nv * 2), dye: new Uint8Array(nv), idx: new Uint32Array(ni) }, key = []; let o = 0, oi = 0;
      md.meshes.forEach((m, k) => { const G = m.geometry, A = G.attributes, [cx, cy, px] = white[k];
        for (let a = 0; a < A.position.count; a++, o++) { v.fromBufferAttribute(A.position, a); if (!weld) { const h = k ? GRID[1] : GRID[0]; key.push([k, Math.round(v.x / h), Math.round(v.y / h), Math.round(v.z / h), Math.round(A.uv.getX(a) * GRID[2]), Math.round(A.uv.getY(a) * GRID[2])].join()); } q.fromBufferAttribute(A.normal, a).multiplyScalar(0.01).add(v); m.applyBoneTransform(a, v); m.applyBoneTransform(a, q); v.applyMatrix4(u.body.matrix); q.applyMatrix4(u.body.matrix).sub(v).normalize(); v.toArray(S.pos, o * 3); q.toArray(S.nor, o * 3);
          const ux = 2 + A.uv.getX(a) * (CELL - 4), uy = 2 + A.uv.getY(a) * (CELL - 4), [r, gr, b] = bright(px, ux | 0, uy | 0); S.uv[o * 2] = (cx + ux) / cv.width * 65535; S.uv[o * 2 + 1] = (cy + uy) / cv.height * 65535;
          S.dye[o] = Math.min(r, gr, b) > 112 && Math.max(r, gr, b) - Math.min(r, gr, b) < 34 && (k === 0 ? v.y > 0.25 : L.look.hat === 'wrap' || L.look.hat === 'kufi') ? 1 + k : 0; }
        const I = G.index.array, base = o - A.position.count; for (let a = 0; a < I.length; a++) S.idx[oi++] = base + I[a]; });
      weld = weld || welding(key); return thin(S, weld); };
    grp.add(p); pose(false); const stand = shape(); yield; pose(true); const seat = L.kind === 'k' ? null : shape(); grp.remove(p); for (const m of md.mats) m.map.dispose(); P[i] = { stand, seat }; yield;
  }
  const map = new THREE.CanvasTexture(cv); map.flipY = false; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; const mat = sheetMaterial(map); return { P, mat };
}

// add(parent, x, z, ry, { k, sit, kid }) -> who it became; then step(ms) until it says true. single(seed, mesh): one figure on its own (the lines at the counters)
export function createDrukte(T3, { low, rnd, done }) {
  THREE = T3; const people = [], solo = [], of = (L) => L.filter((i) => !low || i < 10); let it = null, ready = false;
  const who = (o) => { const r = rnd(), L = of(o.kid ? KIND.k : r < 0.5 ? KIND.m : r < 0.74 ? KIND.f : KIND.s); return { i: L[Math.floor(rnd() * L.length)], c: COLS[Math.floor(rnd() * COLS.length)], h: COLS[Math.floor(rnd() * COLS.length)] }; };
  const add = (parent, x, z, ry, o = {}) => { const p = { parent, x, z, ry, k: o.k || 1, sit: !!o.sit, ...who(o) }; people.push(p); return p; };
  const single = (mesh) => { solo.push({ mesh, x: 0, z: 0, ry: 0, k: 0.94 + rnd() * 0.1, ...who({}) }); };
  const BODY = (() => { const g = new THREE.CylinderGeometry(0.17, 0.2, 1.5, 6).toNonIndexed(), h = new THREE.SphereGeometry(0.15, 6, 4).toNonIndexed(), a = []; g.translate(0, 0.78, 0); h.translate(0, 1.62, 0); a.push(...g.attributes.position.array, ...h.attributes.position.array); return new Float32Array(a); })(); // what casts the shadow
  function build(list) { // these people as one mesh
    const S = list.map((p) => { const b = B.P[p.i]; return (p.sit && b.seat) || b.stand; }); let nv = 0, ni = 0; for (const s of S) { nv += s.n; ni += s.idx.length; }
    const pos = new Float32Array(nv * 3), nor = new Int8Array(nv * 3), uv = new Uint16Array(nv * 2), col = new Uint8Array(nv * 3), idx = new Uint32Array(ni), sh = new Float32Array(BODY.length * list.length); let o = 0, oi = 0;
    list.forEach((p, n) => { const s = S[n], cs = Math.cos(p.ry), sn = Math.sin(p.ry), k = p.k;
      for (let a = 0; a < s.n; a++) { const t = (o + a) * 3, x = s.pos[a * 3], y = s.pos[a * 3 + 1], z = s.pos[a * 3 + 2], nx = s.nor[a * 3], nz = s.nor[a * 3 + 2]; pos[t] = p.x + (x * cs + z * sn) * k; pos[t + 1] = y * k; pos[t + 2] = p.z + (z * cs - x * sn) * k;
        nor[t] = (nx * cs + nz * sn) * 127; nor[t + 1] = s.nor[a * 3 + 1] * 127; nor[t + 2] = (nz * cs - nx * sn) * 127; const d = s.dye[a] ? (s.dye[a] === 2 ? p.h : p.c) : null; col[t] = d ? lin(d[0]) : 255; col[t + 1] = d ? lin(d[1]) : 255; col[t + 2] = d ? lin(d[2]) : 255; }
      uv.set(s.uv, o * 2); for (let a = 0; a < s.idx.length; a++) idx[oi++] = s.idx[a] + o; o += s.n;
      for (let a = 0, b = n * BODY.length; a < BODY.length; a += 3, b += 3) { const x = BODY[a], z = BODY[a + 2]; sh[b] = p.x + (x * cs + z * sn) * k; sh[b + 1] = BODY[a + 1] * k * (p.sit ? 0.78 : 1); sh[b + 2] = p.z + (z * cs - x * sn) * k; } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2, true)); g.setAttribute('color', new THREE.BufferAttribute(col, 3, true)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeBoundingSphere();
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sh, 3)); sg.computeBoundingSphere(); return [g, sg];
  }
  function* work() {
    while (!B) { if (!job) job = bake(low); const r = job.next(); if (r.done) { B = r.value; job = null; } yield; }
    const by = new Map(), out = []; for (const p of people) { const k = p.parent.uuid + Math.floor(p.x / 8) + ',' + Math.floor(p.z / 8); let L = by.get(k); if (!L) by.set(k, (L = [])); L.push(p); }
    for (const L of by.values()) { const [g, sg] = build(L), m = new THREE.Mesh(g, B.mat); m.name = 'drukte'; m.castShadow = !low; m.receiveShadow = false; SHADOW_GEO.set(m, sg); out.push([L[0].parent, m]); yield; }
    for (const s of solo) { const [g, sg] = build([s]); s.mesh.geometry.dispose(); s.mesh.geometry = g; s.mesh.material = B.mat; s.mesh.receiveShadow = false; SHADOW_GEO.set(s.mesh, sg); yield; }
    for (const [to, m] of out) to.add(m); ready = true; done(); // all of them at once
  }
  const step = (ms = 4) => { if (ready) return true; it = it || work(); const t0 = performance.now(); do { if (it.next().done) return true; } while (performance.now() - t0 < ms); return false; };
  return { add, single, step, get ready() { return ready; }, people, tris: () => B && B.P.map((p) => p && [p.stand.idx.length / 3, p.stand.n]) };
}
