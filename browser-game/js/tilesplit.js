// Tile split (2026-12-10, playtest F1). The road network (js/ringweg.js) is merged into a few dozen meshes that each span the whole
// map (up to 4 km across), plus instanced trees, lamps and posts spread just as wide, several marked frustumCulled = false. three
// can only cull a mesh as a whole, so all of it was drawn whenever the network was shown: ~475k triangles a frame from a quarter
// near its stadsroute gate, about two thirds of the frame. Here each such mesh is cut into square tiles (by triangle centre, or
// instance position) with tight bounds and culling on, so only the tiles in view (and in the sun's shadow box) are drawn. The
// triangles, materials, colours and shadow flags are the same; only what lies off screen stops being drawn.
import { SHADOW_GEO } from './richtex.js';
// tileMesh: cuts one mesh (already in its parent) into tiles in that parent; returns how many tiles it made (0: left as it was).
// Only for static meshes nothing else holds on to: the original is taken out of the scene.
export function tileMesh(THREE, m, cell, minR = cell * 0.75) {
  const root = m.parent; if (!root || !m.isMesh || m.isSkinnedMesh || Array.isArray(m.material) || m.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender || m.children.length) return 0;
  const g = m.geometry, P = g.attributes.position; if (!P || P.isInterleavedBufferAttribute || P.itemSize !== 3 || Object.values(g.attributes).some((A) => A.isInterleavedBufferAttribute) || Object.keys(g.morphAttributes).length || g.groups.length > 1) return 0;
  const ck = (x, z) => Math.floor(x / cell) + ',' + Math.floor(z / cell);
  const copyLook = (dst) => { dst.castShadow = m.castShadow; dst.receiveShadow = m.receiveShadow; dst.renderOrder = m.renderOrder; dst.name = m.name; dst.position.copy(m.position); dst.quaternion.copy(m.quaternion); dst.scale.copy(m.scale); dst.layers.mask = m.layers.mask; dst.visible = m.visible; Object.assign(dst.userData, m.userData); root.add(dst); };
  if (m.isInstancedMesh) {
    const n = m.count, by = new Map(), e = m.instanceMatrix.array; if (n < 2) return 0;
    for (let i = 0; i < n; i++) { const k = ck(e[i * 16 + 12], e[i * 16 + 14]); let L = by.get(k); if (!L) by.set(k, (L = [])); L.push(i); }
    if (by.size < 2) { m.frustumCulled = true; m.computeBoundingSphere(); return 0; }
    const col = new THREE.Color();
    for (const L of by.values()) { const t = new THREE.InstancedMesh(g, m.material, L.length);
      L.forEach((i, j) => { t.instanceMatrix.array.set(e.subarray(i * 16, i * 16 + 16), j * 16); if (m.instanceColor) t.setColorAt(j, col.fromArray(m.instanceColor.array, i * 3)); });
      t.computeBoundingSphere(); t.computeBoundingBox(); copyLook(t); }
    root.remove(m); m.dispose(); return by.size;
  }
  if (!g.boundingSphere) g.computeBoundingSphere();
  if (g.boundingSphere.radius < minR) { m.frustumCulled = true; return 0; }
  const by = cut(THREE, g, ck); if (by.size < 2) { m.frustumCulled = true; return 0; }
  const sg = SHADOW_GEO.get(m), sby = sg ? cut(THREE, sg, ck) : null; // a kit's coarse shadow copy is cut the same way: each tile casts its own piece (gameplay audit F3)
  for (const [k, ng] of by) { const t = new THREE.Mesh(ng, m.material); copyLook(t); if (sby) { const s = sby.get(k); if (s) SHADOW_GEO.set(t, s); else t.castShadow = false; } }
  if (sg && sby.size > 1) sg.dispose(); // (one tile: cut() handed back sg itself)
  root.remove(m); g.dispose(); return by.size;
}
// a geometry's triangles by tile key (triangle centre), each set as its own geometry with only the vertices it uses
function cut(THREE, g, ck) {
  const P = g.attributes.position, I = g.index ? g.index.array : null, nt = (I ? I.length : P.count) / 3, by = new Map(), v = (t, k) => (I ? I[t * 3 + k] : t * 3 + k);
  const pa = P.array; // (plain arrays only, checked above: a 100k-vertex kit splits in a few ms)
  for (let t = 0; t < nt; t++) { const a = v(t, 0) * 3, b = v(t, 1) * 3, c = v(t, 2) * 3, k = ck((pa[a] + pa[b] + pa[c]) / 3, (pa[a + 2] + pa[b + 2] + pa[c + 2]) / 3); let L = by.get(k); if (!L) by.set(k, (L = [])); L.push(t); }
  const lod = g.userData.lod, names = Object.keys(g.attributes), remap = new Int32Array(P.count), out = new Map(); if (by.size < 2) { for (const k of by.keys()) out.set(k, g); return out; } // one tile: the geometry as it is
  for (const [key, L] of by) {
    remap.fill(-1); const used = [], idx = new Uint32Array(L.length * 3);
    L.forEach((t, j) => { for (let k = 0; k < 3; k++) { const o = v(t, k); if (remap[o] < 0) { remap[o] = used.length; used.push(o); } idx[j * 3 + k] = remap[o]; } });
    const ng = new THREE.BufferGeometry();
    for (const nm of names) { const A = g.attributes[nm], s = A.itemSize, src = A.array, dst = new src.constructor(used.length * s); for (let q = 0; q < used.length; q++) for (let k = 0; k < s; k++) dst[q * s + k] = src[used[q] * s + k]; ng.setAttribute(nm, new THREE.BufferAttribute(dst, s, A.normalized)); }
    if (I) ng.setIndex(new THREE.BufferAttribute(used.length > 65535 ? idx : new Uint16Array(idx), 1)); // (a non-indexed source keeps every corner in order: no index needed)
    if (lod) { let a = 0, c = 0; for (const t of L) { if (t * 3 < lod[2]) a++; else if (t * 3 >= lod[1]) c++; } if (c) { const n = L.length * 3; ng.setDrawRange(0, n - c * 3); ng.userData.lod = [0, n - c * 3, a * 3, n - a * 3]; } } // a kit's far LOD (js/richtex.js): L runs in source order, so each tile keeps crowns / rest / coarse crowns
    ng.computeBoundingSphere(); ng.computeBoundingBox(); out.set(key, ng);
  }
  return out;
}
// every mesh directly in root (the road network: all static)
export function tileSplit(THREE, root, cell = 160) {
  const out = { split: 0, tiles: 0 };
  for (const m of root.children.slice()) { const n = tileMesh(THREE, m, cell); if (n) { out.split++; out.tiles += n; } }
  return out;
}
