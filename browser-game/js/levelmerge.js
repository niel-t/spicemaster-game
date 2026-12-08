// Spice Master Eddy: watched static merge for a raid level (frame-rate pass 2026-12-08).
// A built level is ~350 little meshes (props from each level's decorate(), story props, dressing), most of them plain boxes with
// a material of their own, so a raid drew ~580 times in the main pass plus the shadow pass. mergeLevel() bakes every mesh that
// looks alike (same material look, same shadow flags, same attributes, same 40 m patch) into one mesh, and hides the originals on
// a spare layer. The originals stay where they were in the scene graph, so code that holds on to a prop still finds it.
// Nothing tells us which props a level's code still moves, hides or recolours later, so the merge watches: every frame tick()
// compares each merged prop (and the groups it hangs in, and its material) with how it was at merge time. Anything that changed
// (moved, hidden, removed, recoloured, new geometry or material) is taken out of its merged mesh (its triangles collapse to a
// point) and drawn on its own again, so the look and the game never differ from the unmerged level. A level that animates a prop
// in its tick just loses that prop from the merge on the first frame.
import * as THREE from '../vendor/three.module.min.js';

const HIDE = 30; // the layer merged originals sit on: no camera (main, shadow, venue) renders it
const CELL = 40; // patch size in metres: merged meshes stay small enough for some frustum culling
const SKIPKEY = new Set(['uuid', 'id', 'name', 'version', 'userData', '_listeners', 'isMaterial', 'type']);
const baseBR = THREE.Object3D.prototype.onBeforeRender;

// a key that is the same only for materials that draw the same: every own value, textures by identity. The base colour (and the
// vertexColors switch) are left out: a merged mesh carries each part's colour as a vertex colour (same shading: colour x vColor).
// Textures that share one image (the same Source and sampler) but differ in repeat / offset / rotation count as one: the texture's
// uv transform is baked into the part's uvs (the shader does uv x matrix per vertex, so the numbers come out the same).
const UVMAPS = new Set(['map', 'alphaMap', 'bumpMap', 'normalMap', 'displacementMap', 'emissiveMap', 'metalnessMap', 'roughnessMap', 'specularMap', 'aoMap', 'lightMap']);
let matKeys = new WeakMap(), matT = new WeakMap(); // per merge: a shared material may have changed since the last level
const colKey = (v) => v.r + ',' + v.g + ',' + v.b;
const texKey = (t) => 'src:' + t.source.uuid + '/' + [t.wrapS, t.wrapT, t.magFilter, t.minFilter, t.anisotropy, t.flipY, t.colorSpace, t.generateMipmaps, t.premultiplyAlpha, t.unpackAlignment, t.format, t.type, t.internalFormat, t.channel].join(',');
function uvT(m) { // the one uv transform every uv map of m uses (a Matrix3), or null when they differ / can't be baked
  let T = null;
  for (const k of UVMAPS) { const t = m[k]; if (!t) continue;
    if (!t.isTexture || t.isVideoTexture || t.isRenderTargetTexture || t.isCubeTexture || t.isDataArrayTexture || t.channel !== 0 || !t.source) return null;
    if (t.matrixAutoUpdate) t.updateMatrix();
    if (!T) T = t.matrix; else if (!T.equals(t.matrix)) return null; }
  return T;
}
function matKey(m) {
  const k0 = matKeys.get(m); if (k0 && k0.v === m.version) return k0.k;
  const T = uvT(m); matT.set(m, T);
  const parts = [m.type];
  for (const k of Object.keys(m)) {
    if (SKIPKEY.has(k) || k === 'color' || k === 'vertexColors') continue;
    const v = m[k];
    if (typeof v === 'function') { parts.length = 0; parts.push('uuid', m.uuid); break; } // onBeforeCompile and friends: its own look
    if (v === null || v === undefined) parts.push(k + ':-');
    else if (typeof v !== 'object') parts.push(k + ':' + v);
    else if (v.isColor) parts.push(k + ':' + colKey(v));
    else if (v.isTexture) parts.push(k + ':' + (T && UVMAPS.has(k) ? texKey(v) : v.uuid));
    else if (v.isVector2 || v.isVector3 || v.isEuler) parts.push(k + ':' + v.toArray().join(','));
    else if (Array.isArray(v) && v.every((x) => typeof x !== 'object')) parts.push(k + ':[' + v.join(',') + ']');
    else if (k === 'defines') parts.push(k + ':' + JSON.stringify(v));
    else { parts.length = 0; parts.push('uuid', m.uuid); break; } // anything else (clip planes, uniforms): never shared
  }
  if (!m.color || !m.color.isColor) { parts.length = 0; parts.push('uuid', m.uuid); }
  if (m.userData && m.userData.mergeKey) parts.push('mk:' + m.userData.mergeKey);
  const k = parts.join('|'); matKeys.set(m, { v: m.version, k }); return k;
}
let plainTex = new Map(); // one untransformed copy per image + sampler: the merged looks use it with baked uvs
function plain(t) { const k = texKey(t); let c = plainTex.get(k);
  if (!c || c.source !== t.source) { c = t.clone(); c.offset.set(0, 0); c.repeat.set(1, 1); c.rotation = 0; c.center.set(0, 0); c.matrixAutoUpdate = true; c.updateMatrix(); c.needsUpdate = true; plainTex.set(k, c); }
  return c; }
const ownLook = (k) => k.startsWith('uuid|');

function badMat(m) { // why a material can't be merged ('' = it can)
  if (!m || !m.isMaterial || m.isShaderMaterial || m.isRawShaderMaterial || !m.visible) return 'shader';
  if (m.transparent || m.opacity < 1 || m.blending !== THREE.NormalBlending || m.alphaTest > 0) return 'transparent'; // glass, glows, fades, cut-outs
  if (m.userData && (m.userData.baseOp !== undefined || m.userData.noMerge)) return 'fade'; // the street's fade-out materials
  if (m.map && m.map.isVideoTexture) return 'video';
  return '';
}
function badMesh(o) { // why a mesh can't be merged ('' = it can)
  if (o.isInstancedMesh || o.isSkinnedMesh || o.isBatchedMesh) return 'special';
  if (Array.isArray(o.material)) return 'multimat';
  if (o.layers.mask !== 1 || o.renderOrder !== 0 || o.onBeforeRender !== baseBR || o.customDepthMaterial || o.customDistanceMaterial) return 'render';
  if (o.morphTargetInfluences || (o.userData && Object.keys(o.userData).some((k) => k !== 'merged'))) return 'userData'; // someone looks it up
  const g = o.geometry; if (!g || !g.isBufferGeometry || !g.attributes.position || Object.keys(g.morphAttributes).length) return 'geometry';
  if (g.drawRange.start !== 0 || g.drawRange.count !== Infinity) return 'groups';
  return badMat(o.material);
}

const NM = new THREE.Matrix3(), V = new THREE.Vector3();
function bake(arr, off, size, a, idx, mx, kind) { // one part's attribute, unrolled from its index and moved by its matrix
  const n = idx ? idx.count : a.count;
  if (kind) NM.getNormalMatrix(mx);
  for (let i = 0; i < n; i++) {
    const v = idx ? idx.getX(i) : i, o = (off + i) * size;
    if (kind === 'p') { V.fromBufferAttribute(a, v).applyMatrix4(mx); arr[o] = V.x; arr[o + 1] = V.y; arr[o + 2] = V.z; }
    else if (kind === 'n') { V.fromBufferAttribute(a, v).applyMatrix3(NM).normalize(); arr[o] = V.x; arr[o + 1] = V.y; arr[o + 2] = V.z; }
    else for (let k = 0; k < size; k++) arr[o + k] = a.getComponent(v, k);
  }
}

// snapshot of an object's own state that matters for drawing
function snap(o) { const p = o.position, q = o.quaternion, s = o.scale; return [o.parent, o.visible, p.x, p.y, p.z, q.x, q.y, q.z, q.w, s.x, s.y, s.z, o.isMesh ? o.material : null, o.isMesh ? o.geometry : null, o.isMesh && o.geometry ? o.geometry.attributes.position.version : 0]; }
function same(o, s) { const p = o.position, q = o.quaternion, c = o.scale;
  return o.parent === s[0] && o.visible === s[1] && p.x === s[2] && p.y === s[3] && p.z === s[4] && q.x === s[5] && q.y === s[6] && q.z === s[7] && q.w === s[8] && c.x === s[9] && c.y === s[10] && c.z === s[11]
    && (!o.isMesh || (o.material === s[12] && o.geometry === s[13] && o.geometry.attributes.position.version === s[14])); }
const tsig = (t) => (t ? t.uuid + t.version + ',' + t.offset.x + ',' + t.offset.y + ',' + t.repeat.x + ',' + t.repeat.y + ',' + t.rotation + ',' + t.center.x + ',' + t.center.y : ''); // a texture redrawn or scrolled
function msnap(m) { return [m.version, m.visible, m.transparent, m.opacity, m.map, m.color ? m.color.r : 0, m.color ? m.color.g : 0, m.color ? m.color.b : 0, m.emissive ? m.emissive.r : 0, m.emissive ? m.emissive.g : 0, m.emissive ? m.emissive.b : 0, m.emissiveIntensity, m.side, tsig(m.map)]; }
function msame(m, s) { return m.version === s[0] && m.visible === s[1] && m.transparent === s[2] && m.opacity === s[3] && m.map === s[4] && (!m.color || (m.color.r === s[5] && m.color.g === s[6] && m.color.b === s[7]))
    && (!m.emissive || (m.emissive.r === s[8] && m.emissive.g === s[9] && m.emissive.b === s[10])) && m.emissiveIntensity === s[11] && m.side === s[12] && tsig(m.map) === s[13]; }

// containers: the groups to merge inside (each merged mesh goes into the container its parts hang in). skip(o): leave o and
// everything under it alone (people, the van). Returns { tick() (call every frame), stats, live(), and test hooks debugOff / reason }.
export function mergeLevel(containers, skip = () => false) {
  matKeys = new WeakMap(); matT = new WeakMap(); plainTex = new Map(); // nothing carried over from the last level (its textures were freed)
  const cset = new Set(containers), buckets = new Map(), why = {}, whyOf = new WeakMap(); const no = (r, o) => { why[r] = (why[r] || 0) + 1; if (o) whyOf.set(o, r); };
  for (const C of containers) {
    C.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(C.matrixWorld).invert();
    const visit = (o, chain) => {
      for (const c of o.children) {
        if (cset.has(c) || c.isLight || c.isCamera) continue; if (skip(c)) { c.traverse((x) => whyOf.set(x, 'skip')); continue; }
        if (!(c.isMesh || c.type === 'Group' || c.type === 'Object3D')) { whyOf.set(c, 'type'); continue; } // sprites, lines, points, LODs: as they are
        if (!c.visible) { whyOf.set(c, 'hidden'); continue; } // hidden now: someone shows it later
        if (!c.matrixAutoUpdate) { c.traverse((x) => whyOf.set(x, 'manual')); continue; } // its matrix is set by hand: the watch could not see it move
        const bad = c.isMesh ? badMesh(c) : 'group'; if (bad && bad !== 'group') no(bad, c);
        if (!bad) {
          const mx = new THREE.Matrix4().multiplyMatrices(inv, c.matrixWorld);
          if (mx.determinant() <= 0) no('mirrored', c);
          else { // mirrored parts would flip their winding when baked
            const g = c.geometry, mk = matKey(c.material), own = ownLook(mk);
            if (!own && matT.get(c.material) && !g.attributes.uv) { no('nouv', c); if (c.children.length) visit(c, chain.concat(c)); continue; }
            const attrs = Object.keys(g.attributes).filter((n) => own || n !== 'color').sort(); // folded looks: colour comes from the part
            const e = mx.elements, cx = Math.floor(e[12] / CELL), cz = Math.floor(e[14] / CELL);
            const key = [C.uuid, cx, cz, c.castShadow, c.receiveShadow, attrs.map((n) => n + g.attributes[n].itemSize).join(','), mk].join('#');
            let b = buckets.get(key); if (!b) buckets.set(key, (b = { C, cast: c.castShadow, recv: c.receiveShadow, attrs, own, uvBake: !own && !!matT.get(c.material) && !!g.attributes.uv, parts: [] }));
            b.parts.push({ o, c, chain, mx });
          }
        }
        if (c.children.length) visit(c, chain.concat(c));
      }
    };
    visit(C, []);
  }
  // build: one mesh per bucket of two or more
  const recs = [], anc = new Map(), mats = new Map(); let merged = 0, parts = 0;
  for (const b of buckets.values()) {
    if (b.parts.length < 2) { no(b.own ? 'alone-own' : 'alone', b.parts[0].c); continue; }
    let total = 0; for (const p of b.parts) { const g = p.c.geometry; total += g.index ? g.index.count : g.attributes.position.count; }
    const geo = new THREE.BufferGeometry();
    const ranges = []; { let off = 0; for (const p of b.parts) { const g = p.c.geometry, n = g.index ? g.index.count : g.attributes.position.count; ranges.push([off, n]); off += n; } }
    for (const name of b.attrs) {
      const a0 = b.parts[0].c.geometry.attributes[name], size = a0.itemSize, arr = new Float32Array(total * size);
      const kind = name === 'position' ? 'p' : name === 'normal' ? 'n' : '';
      b.parts.forEach((p, i) => bake(arr, ranges[i][0], size, p.c.geometry.attributes[name], p.c.geometry.index, p.mx, kind));
      if (name === 'uv' && b.uvBake) b.parts.forEach((p, i) => { const T = matT.get(p.c.material).elements, [o0, n] = ranges[i]; // the texture's repeat / offset, into the uvs
        for (let j = o0; j < o0 + n; j++) { const u = arr[j * 2], v = arr[j * 2 + 1]; arr[j * 2] = T[0] * u + T[3] * v + T[6]; arr[j * 2 + 1] = T[1] * u + T[4] * v + T[7]; } });
      geo.setAttribute(name, new THREE.BufferAttribute(arr, size));
    }
    geo.computeBoundingSphere();
    let mat = b.parts[0].c.material;
    if (!b.own) { // one copy of the look, white, coloured per vertex: a member recoloured later must not recolour the rest
      const arr = new Float32Array(total * 3);
      b.parts.forEach((p, i) => { const m = p.c.material, col = m.color, va = m.vertexColors && p.c.geometry.attributes.color, idx = p.c.geometry.index, [o0, n] = ranges[i];
        for (let j = 0; j < n; j++) { const o = (o0 + j) * 3, v = idx ? idx.getX(j) : j;
          arr[o] = col.r * (va ? va.getX(v) : 1); arr[o + 1] = col.g * (va ? va.getY(v) : 1); arr[o + 2] = col.b * (va ? va.getZ(v) : 1); } });
      geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
      mat = mat.clone(); mat.color.setRGB(1, 1, 1); mat.vertexColors = true;
      if (b.uvBake) for (const k of UVMAPS) if (mat[k]) mat[k] = plain(mat[k]);
    }
    const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = b.cast; mesh.receiveShadow = b.recv; mesh.userData.merged = true; mesh.name = 'levelMerge';
    b.C.add(mesh); merged++;
    b.parts.forEach((p, i) => {
      const r = { o: p.c, s: snap(p.c), mesh, start: ranges[i][0], n: ranges[i][1], mask: p.c.layers.mask, live: true };
      p.c.layers.set(HIDE); recs.push(r); parts++;
      for (const a of p.chain) { let A = anc.get(a); if (!A) anc.set(a, (A = { s: snap(a), recs: [] })); A.recs.push(r); }
      if (!b.own) { let M = mats.get(p.c.material); if (!M) mats.set(p.c.material, (M = { s: msnap(p.c.material), recs: [] })); M.recs.push(r); }
    });
  }
  const dirty = new Set();
  function out(r) { // back to drawing on its own; its triangles in the merged mesh fold into one point
    if (!r.live) return; r.live = false; r.o.layers.mask = r.mask;
    const pa = r.mesh.geometry.attributes.position, a = pa.array, s = r.start * 3, e = (r.start + r.n) * 3;
    for (let i = s + 3; i < e; i += 3) { a[i] = a[s]; a[i + 1] = a[s + 1]; a[i + 2] = a[s + 2]; }
    dirty.add(pa);
  }
  let left = recs.length;
  function tick() {
    if (!left) return;
    for (const r of recs) if (r.live && !same(r.o, r.s)) { out(r); left--; }
    for (const [a, A] of anc) if (!same(a, A.s)) { for (const r of A.recs) if (r.live) { out(r); left--; } anc.delete(a); }
    for (const [m, M] of mats) if (!msame(m, M.s)) { for (const r of M.recs) if (r.live) { out(r); left--; } mats.delete(m); }
    if (dirty.size) { for (const pa of dirty) pa.needsUpdate = true; dirty.clear(); }
  }
  const meshes = new Set(recs.map((r) => r.mesh));
  function debugOff(off) { // tests: draw the level unmerged (true) or merged (false), to compare the two pictures
    for (const m of meshes) m.visible = !off; for (const r of recs) if (r.live) r.o.layers.mask = off ? r.mask : 1 << HIDE; }
  return { tick, debugOff, reason: (o) => whyOf.get(o) || (o.userData.merged ? 'merged' : '?'), stats: { meshes: merged, parts, buckets: buckets.size, why }, live: () => left };
}
