// Blikschade: dents, broken glass, flying bits and smoke on cars that crash (Tristan 2026-11-29: "if a driving car hits my
// car, it should collide and sort of break ... we should see denting in cars ... cars should not pass through each other but
// should get hit, break and dent").
//
//  hit(obj, point, dir, power): obj is a car's group; point the contact in world space; dir the way the blow goes (world,
//  into the car); power ~ the closing speed in m/s. The body panels near the point are pushed in (the mesh is split into
//  small triangles on its first dent so the dent has vertices to bend), glass near a hard hit cracks white, a few bits of
//  trim and glass fly off, and a car that has taken enough starts to smoke from under the bonnet.
//  A car's geometry is copied before its first dent, so clones that share geometry (the district vans) stay whole.
import { tessellate } from './vehicles.js';
import { IS_PHONE } from './mobile.js';
const SPLIT = IS_PHONE ? 0.4 : 0.3; // (2026-11-30) dent mesh spacing: finer cost a 0.3-0.4 s freeze on a car's first knock

const BENDABLE = new Set(['ExtrudeGeometry', 'BoxGeometry', 'ShapeGeometry', 'BufferGeometry']);
const MAX_DENT = 0.42; // no vertex goes further in than this, however often it is hit

export function createDents({ THREE, scene, beep }) {
  const TESS = new WeakMap();
  const bits = [], puffs = [], smokers = new Set();
  let crackMat = null;
  const bitGeo = new THREE.BoxGeometry(0.14, 0.05, 0.1), shardGeo = new THREE.TetrahedronGeometry(0.06);
  const puffGeo = new THREE.SphereGeometry(0.22, 8, 6);
  function cracked() {
    if (crackMat) return crackMat;
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    g.fillStyle = '#9fb0bb'; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1.2;
    for (let s = 0; s < 3; s++) { const cx = 20 + Math.random() * 88, cy = 20 + Math.random() * 88; // a star of cracks
      for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2 + Math.random() * 0.4; g.beginPath(); g.moveTo(cx, cy); let x = cx, y = cy; for (let q = 0; q < 4; q++) { x += Math.cos(a + (Math.random() - 0.5) * 0.6) * 14; y += Math.sin(a + (Math.random() - 0.5) * 0.6) * 14; g.lineTo(x, y); } g.stroke(); }
      for (let r = 8; r < 40; r += 10) { g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke(); } }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; if ('colorSpace' in t) t.colorSpace = THREE.SRGBColorSpace;
    crackMat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.55, metalness: 0.1, transparent: true, opacity: 0.92 });
    return crackMat;
  }
  // glass: mirror-smooth and dark or see-through (the paint is clearcoated too, but rougher)
  const isGlass = (m) => !!(m && !Array.isArray(m) && m.roughness !== undefined && m.roughness <= 0.06 && (m.transparent || (m.color && m.color.r + m.color.g + m.color.b < 0.35)));

  // the split-up template of a shared geometry: own() copies it for each mesh it bends. Boxes stay boxes (a bumper bends as a
  // whole) and big meshes stay as they are; those use the geometry itself as the template (it is only ever read and copied),
  // instead of keeping a second full copy (perf audit 2026-12-07: the van body's was 183k vertices)
  function splitCopy(g) {
    if (g.type === 'BoxGeometry' || g.attributes.position.count >= 20000) return g;
    let t = g.clone(); t.clearGroups && t.clearGroups();
    t = tessellate(THREE, t, SPLIT, [0, 1]); return tessellate(THREE, t, SPLIT, [1, 2]);
  }
  // make a mesh's geometry its own and fine enough to bend
  function own(mesh) {
    const u = mesh.userData; if (u.dentOwn) return true;
    const g = mesh.geometry; if (!g || !BENDABLE.has(g.type) || Array.isArray(mesh.material) || !g.attributes.position) return false;
    let tpl = TESS.get(g); // (2026-11-30) the split-up copy is made once per shared geometry (the van and its trip/district clones), then copied
    if (!tpl) { tpl = splitCopy(g); TESS.set(g, tpl); }
    let geo = tpl.clone();
    geo.userData = { rest: Float32Array.from(geo.attributes.position.array), n0: geo.attributes.normal ? Float32Array.from(geo.attributes.normal.array) : null };
    mesh.geometry = geo; u.dentOwn = true; return true;
  }

  // prime(obj): make the split-up copies ahead of the first crash, one mesh per idle moment, so the first dent costs nothing
  function prime(obj) { const ms = []; obj.traverse((m) => { if (m.isMesh && m.geometry && BENDABLE.has(m.geometry.type) && !Array.isArray(m.material) && !isGlass(m.material)) ms.push(m.geometry); });
    const idle = window.requestIdleCallback || ((f) => setTimeout(f, 200)); const step = () => { const g = ms.shift(); if (!g) return; if (!TESS.has(g) && g.attributes.position) TESS.set(g, splitCopy(g)); idle(step, { timeout: 3000 }); }; idle(step, { timeout: 3000 }); }
  function hit(obj, point, dir, power) {
    if (!obj || power < 3) return; // (playtest 2026-11-30) a nudge at parking speed leaves no dent: only a real knock bends metal
    const u = obj.userData; u.dmg = Math.min(1, (u.dmg || 0) + power * 0.035);
    const R = Math.min(1.2, 0.5 + power * 0.06), depth = Math.min(MAX_DENT, 0.05 + power * 0.03);
    obj.updateMatrixWorld(true);
    const D = dir.clone().setY(0).normalize();
    obj.traverse((m) => {
      if (!m.isMesh || !m.visible) return;
      if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
      const bs = m.geometry.boundingSphere.clone().applyMatrix4(m.matrixWorld); if (bs.center.distanceTo(point) > bs.radius + R) return;
      if (isGlass(m.material)) { if (power > 6 && Math.random() < 0.8) { m.material = cracked(); shards(point, D, 5); } return; }
      if (!own(m)) return;
      const inv = new THREE.Matrix4().copy(m.matrixWorld).invert(), lp = point.clone().applyMatrix4(inv);
      const ld = D.clone().transformDirection(inv).normalize(), sc = m.getWorldScale(new THREE.Vector3()).x || 1, Rl = R / sc, dl = depth / sc;
      const P = m.geometry.attributes.position, rest = m.geometry.userData.rest, moved = new Uint8Array(P.count); let any = false;
      for (let i = 0; i < P.count; i++) {
        const x = P.getX(i), y = P.getY(i), z = P.getZ(i), d = Math.hypot(x - lp.x, (y - lp.y) * 1.3, z - lp.z); if (d > Rl) continue;
        const f = (1 - d / Rl) ** 2, jit = 0.75 + Math.random() * 0.5; // a little crumple, not a smooth bowl
        const sag = y > lp.y ? 0.6 : 0.2; // the panel above the blow folds down (that is what you see from above: a crumpled bonnet or roof edge)
        let nx = x + ld.x * dl * f * jit, ny = y + ld.y * dl * f * jit - dl * sag * f, nz = z + ld.z * dl * f * jit;
        const ox = rest[i * 3], oy = rest[i * 3 + 1], oz = rest[i * 3 + 2], off = Math.hypot(nx - ox, ny - oy, nz - oz), cap = MAX_DENT / sc;
        if (off > cap) { const k = cap / off; nx = ox + (nx - ox) * k; ny = oy + (ny - oy) * k; nz = oz + (nz - oz) * k; }
        P.setXYZ(i, nx, ny, nz); moved[i] = 1; any = true;
      }
      if (!any) return;
      P.needsUpdate = true;
      // new normals where the metal bent (faceted: it reads as crumpled), the old smooth ones everywhere else
      const n0 = m.geometry.userData.n0; m.geometry.computeVertexNormals();
      if (n0 && !m.geometry.index) { const N = m.geometry.attributes.normal; for (let t = 0; t < P.count; t += 3) if (!moved[t] && !moved[t + 1] && !moved[t + 2]) for (let k = 0; k < 3; k++) N.setXYZ(t + k, n0[(t + k) * 3], n0[(t + k) * 3 + 1], n0[(t + k) * 3 + 2]); N.needsUpdate = true; }
      m.geometry.computeBoundingSphere();
    });
    // bits of trim and paint fly off
    const paint = paintOf(obj);
    for (let k = 0; k < Math.min(7, 1 + Math.floor(power / 2)); k++) spawnBit(point, D, k % 3 === 0 ? 0x111111 : paint, bitGeo, power);
    if (u.dmg > 0.55) smokers.add(obj);
    if (beep) { beep(55, 0.25, 'sawtooth', 0.07); setTimeout(() => beep(140, 0.08, 'square', 0.04), 40); if (power > 6) setTimeout(() => beep(1800, 0.05, 'triangle', 0.02), 90); } // crunch, and glass
  }
  function paintOf(obj) {
    let best = null, size = 0;
    obj.traverse((m) => { if (!m.isMesh || !m.material || Array.isArray(m.material) || !m.material.color || isGlass(m.material)) return; if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); const r = m.geometry.boundingSphere.radius; if (r > size) { size = r; best = m.material.color.getHex(); } });
    return best ?? 0x888888;
  }
  function spawnBit(p, D, col, geo, power) {
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: col, roughness: 0.5, metalness: 0.3, transparent: true }));
    m.position.copy(p).add(new THREE.Vector3((Math.random() - 0.5) * 0.4, 0.3 + Math.random() * 0.4, (Math.random() - 0.5) * 0.4));
    const s = 0.6 + power * 0.08; m.userData.v = new THREE.Vector3(-D.x * s * (1 + Math.random()) + (Math.random() - 0.5) * 2, 1.5 + Math.random() * 2.5, -D.z * s * (1 + Math.random()) + (Math.random() - 0.5) * 2);
    m.userData.spin = new THREE.Vector3(Math.random() * 12, Math.random() * 12, Math.random() * 12); m.userData.life = 5 + Math.random() * 3;
    m.castShadow = false; scene.add(m); bits.push(m); // small flying bits: no shadow pass (perf audit A3)
    if (bits.length > 90) { const o = bits.shift(); scene.remove(o); o.material.dispose(); }
  }
  function shards(p, D, n) { for (let k = 0; k < n; k++) spawnBit(p, D, 0xdfeaf0, shardGeo, 4); }

  let smokeT = 0;
  function update(dt) {
    for (let i = bits.length - 1; i >= 0; i--) {
      const m = bits[i], u = m.userData; u.life -= dt;
      if (m.position.y > 0.03 || u.v.y > 0) { u.v.y -= 18 * dt; m.position.addScaledVector(u.v, dt); m.rotation.x += u.spin.x * dt; m.rotation.y += u.spin.y * dt; m.rotation.z += u.spin.z * dt;
        if (m.position.y < 0.03) { m.position.y = 0.03; u.v.y = Math.abs(u.v.y) > 2 ? -u.v.y * 0.3 : 0; u.v.x *= 0.5; u.v.z *= 0.5; u.spin.multiplyScalar(0.4); } }
      if (u.life < 1) m.material.opacity = Math.max(0, u.life);
      if (u.life <= 0) { scene.remove(m); m.material.dispose(); bits.splice(i, 1); }
    }
    smokeT -= dt;
    if (smokeT <= 0) { smokeT = 0.18;
      for (const o of smokers) { if (!o.parent || !o.visible) { smokers.delete(o); continue; } if (puffs.length > 60) break;
        const f = new THREE.Vector3(1, 0, 0).applyQuaternion(o.getWorldQuaternion(new THREE.Quaternion())), half = (o.userData.half || 1.9) * 0.75;
        const m = new THREE.Mesh(puffGeo, new THREE.MeshStandardMaterial({ color: o.userData.dmg > 0.85 ? 0x2a2a2a : 0x8a8a8a, transparent: true, opacity: 0.55, depthWrite: false }));
        m.position.copy(o.getWorldPosition(new THREE.Vector3())).addScaledVector(f, half).add(new THREE.Vector3((Math.random() - 0.5) * 0.5, 1.0, (Math.random() - 0.5) * 0.5));
        m.userData.life = 2.2; scene.add(m); puffs.push(m); } }
    for (let i = puffs.length - 1; i >= 0; i--) {
      const m = puffs[i], u = m.userData; u.life -= dt; m.position.y += dt * 0.9; m.position.x += dt * 0.3; m.scale.multiplyScalar(1 + dt * 0.9); m.material.opacity = Math.max(0, 0.55 * u.life / 2.2);
      if (u.life <= 0) { scene.remove(m); m.material.dispose(); puffs.splice(i, 1); }
    }
  }
  const damage = (obj) => (obj && obj.userData.dmg) || 0;
  return { hit, update, damage, prime };
}
