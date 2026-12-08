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
    // the rest shape and smooth normals are only read, so they can be the template's own arrays (it is never bent itself) instead of
    // copies: two fewer full copies of a big body in the crash frame (perf audit C9); copied only if the template is a dented body
    const tp = tpl.attributes.position, tn = tpl.attributes.normal, live = !!tpl.userData.rest, f32 = (a) => a.array instanceof Float32Array;
    geo.userData = { rest: live || !f32(tp) ? Float32Array.from(tp.array) : tp.array, n0: tn ? (live || !f32(tn) ? Float32Array.from(tn.array) : tn.array) : null };
    mesh.geometry = geo; u.dentOwn = true; return true;
  }

  // prime(obj): make the split-up copies ahead of the first crash, one mesh per idle moment, so the first dent costs nothing
  function prime(obj) { const ms = []; obj.traverse((m) => { if (m.isMesh && m.geometry && BENDABLE.has(m.geometry.type) && !Array.isArray(m.material) && !isGlass(m.material)) ms.push(m.geometry); });
    const idle = window.requestIdleCallback || ((f) => setTimeout(f, 200)); const step = () => { const g = ms.shift(); if (!g) return; if (!TESS.has(g) && g.attributes.position) TESS.set(g, splitCopy(g)); idle(step, { timeout: 3000 }); }; idle(step, { timeout: 3000 }); }
  // bendFast (perf audit C9): the dent on a plain non-indexed body mesh (nearly all of them), the same result as the general path
  // below it in hit(), bit for bit, at a fraction of the cost. Positions are read from the array instead of getX(); a squared
  // distance with a small margin rejects the far vertices before the exact Math.hypot test, so the same vertices move and
  // Math.random is drawn the same number of times. Normals are worked out for the triangles that moved only, with three's own
  // arithmetic (computeVertexNormals: the cross product stored as float32, read back, normalised); every other triangle gets its
  // smooth normal back from n0, as computeVertexNormals() plus the n0 pass did (a triangle bent in an earlier crash but not in
  // this one included: geo.userData.facet remembers which ones hold worked-out normals). Only the changed span is uploaded.
  let stamp = new Uint32Array(0), gen = 0;
  function bendFast(geo, P, Nm, rest, n0, lp, ld, Rl, dl, sc) {
    const A = P.array, N = Nm.array, n = P.count, lx = lp.x, ly = lp.y, lz = lp.z, R2 = Rl * Rl * (1 + 1e-6), cap = MAX_DENT / sc;
    if (stamp.length < n) { stamp = new Uint32Array(n); gen = 0; } if (++gen === 0xffffffff) { stamp.fill(0); gen = 1; }
    let lo = n, hi = -1;
    for (let i = 0, j = 0; i < n; i++, j += 3) {
      const x = A[j], y = A[j + 1], z = A[j + 2], ex = x - lx, ey = (y - ly) * 1.3, ez = z - lz; if (ex * ex + ey * ey + ez * ez > R2) continue;
      const d = Math.hypot(x - lx, (y - ly) * 1.3, z - lz); if (d > Rl) continue;
      const f = (1 - d / Rl) ** 2, jit = 0.75 + Math.random() * 0.5, sag = y > ly ? 0.6 : 0.2;
      let nx = x + ld.x * dl * f * jit, ny = y + ld.y * dl * f * jit - dl * sag * f, nz = z + ld.z * dl * f * jit;
      const ox = rest[j], oy = rest[j + 1], oz = rest[j + 2], off = Math.hypot(nx - ox, ny - oy, nz - oz);
      if (off > cap) { const k = cap / off; nx = ox + (nx - ox) * k; ny = oy + (ny - oy) * k; nz = oz + (nz - oz) * k; }
      A[j] = nx; A[j + 1] = ny; A[j + 2] = nz; stamp[i] = gen; if (i < lo) lo = i; if (i > hi) hi = i;
    }
    if (hi < 0) return;
    let facet = geo.userData.facet; if (!facet) { facet = geo.userData.facet = new Uint8Array(n / 3 | 0); geo.userData.flo = n; geo.userData.fhi = -1; }
    const mlo = lo - lo % 3, mhi = hi - hi % 3 + 2; let nlo = mlo, nhi = mhi; // triangles that moved now; triangles faceted before lie in flo..fhi
    const t0 = Math.min(mlo, geo.userData.flo), t1 = Math.max(mhi, geo.userData.fhi);
    for (let t = t0, tj = t0 * 3; t <= t1; t += 3, tj += 9) {
      const mv = stamp[t] === gen || stamp[t + 1] === gen || stamp[t + 2] === gen, ti = t / 3;
      if (mv) { // computeVertexNormals for one triangle: cb = (C - B) x (A - B), into the float32 array, then normalizeNormals
        const ax = A[tj], ay = A[tj + 1], az = A[tj + 2], bx = A[tj + 3], by = A[tj + 4], bz = A[tj + 5], cx = A[tj + 6], cy = A[tj + 7], cz = A[tj + 8];
        const ux = cx - bx, uy = cy - by, uz = cz - bz, vx = ax - bx, vy = ay - by, vz = az - bz;
        N[tj] = uy * vz - uz * vy; N[tj + 1] = uz * vx - ux * vz; N[tj + 2] = ux * vy - uy * vx;
        const qx = N[tj], qy = N[tj + 1], qz = N[tj + 2], k = 1 / (Math.sqrt(qx * qx + qy * qy + qz * qz) || 1);
        for (let v = 0; v < 9; v += 3) { N[tj + v] = qx * k; N[tj + v + 1] = qy * k; N[tj + v + 2] = qz * k; }
        facet[ti] = 1;
      } else if (facet[ti]) { for (let v = 0; v < 9; v++) N[tj + v] = n0[tj + v]; facet[ti] = 0; if (t < nlo) nlo = t; if (t + 2 > nhi) nhi = t + 2; }
    }
    geo.userData.flo = mlo; geo.userData.fhi = mhi;
    P.addUpdateRange(lo * 3, (hi - lo + 1) * 3); P.needsUpdate = true;
    Nm.addUpdateRange(nlo * 3, (nhi - nlo + 1) * 3); Nm.needsUpdate = true;
    sphere(geo, A, n);
  }
  // BufferGeometry.computeBoundingSphere() (no morph targets) on the raw array, with the same Math.min/Math.max steps, so the same sphere
  function sphere(geo, A, n) {
    if (!geo.boundingSphere) geo.boundingSphere = new THREE.Sphere();
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    for (let j = 0, e = n * 3; j < e; j += 3) { const x = A[j], y = A[j + 1], z = A[j + 2]; x0 = Math.min(x0, x); y0 = Math.min(y0, y); z0 = Math.min(z0, z); x1 = Math.max(x1, x); y1 = Math.max(y1, y); z1 = Math.max(z1, z); }
    const c = geo.boundingSphere.center; if (x1 < x0 || y1 < y0 || z1 < z0) c.set(0, 0, 0); else c.set((x0 + x1) * 0.5, (y0 + y1) * 0.5, (z0 + z1) * 0.5);
    const cx = c.x, cy = c.y, cz = c.z; let r = 0;
    for (let j = 0, e = n * 3; j < e; j += 3) { const dx = cx - A[j], dy = cy - A[j + 1], dz = cz - A[j + 2]; r = Math.max(r, dx * dx + dy * dy + dz * dz); }
    geo.boundingSphere.radius = Math.sqrt(r);
  }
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
      const geo = m.geometry, P = geo.attributes.position, rest = geo.userData.rest, n0 = geo.userData.n0, Nm = geo.attributes.normal;
      const fast = P.count % 3 === 0 && P.array instanceof Float32Array && Nm && Nm.array instanceof Float32Array && !P.isInterleavedBufferAttribute && P.itemSize === 3 && !P.normalized && !geo.index && !geo.morphAttributes.position && n0 && !Nm.isInterleavedBufferAttribute && Nm.itemSize === 3 && !Nm.normalized;
      if (fast) { bendFast(geo, P, Nm, rest, n0, lp, ld, Rl, dl, sc); return; }
      const moved = new Uint8Array(P.count); let any = false;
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
      geo.computeVertexNormals();
      if (n0 && !geo.index) { const N = geo.attributes.normal; for (let t = 0; t < P.count; t += 3) if (!moved[t] && !moved[t + 1] && !moved[t + 2]) for (let k = 0; k < 3; k++) N.setXYZ(t + k, n0[(t + k) * 3], n0[(t + k) * 3 + 1], n0[(t + k) * 3 + 2]); N.needsUpdate = true; }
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
