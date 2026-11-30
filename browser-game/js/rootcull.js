// Whole-object culling (frame-rate pass 2026-11-29). three.js frustum-tests every mesh on its own, so the ~650 things in the
// hub (bikes, boats, parked cars, people, house blocks) are walked mesh by mesh twice a frame (camera + sun shadow) even when
// they are far off screen: ~7,000 nodes for ~200 draws. Here each compact scene root gets one bounding sphere; a root that is
// outside the camera's view, and whose shadow cannot fall into view (or is outside the sun's shadow box), is hidden for the duration of the render call only, then shown
// again. Nothing that could be seen or could throw a shadow into view is touched, so the picture is the same.
// Their subtrees also skip the scene-graph matrix walk that frame (js/fastmatrix.js picks up anything that moved meanwhile).
// Roots holding lights, unculled meshes (sky, water, instanced decals) or spanning more than 70 m are never hidden.
import * as THREE from '../vendor/three.module.min.js';

export function createRootCull(scene, camera, sun) {
  const info = new WeakMap(), hidden = [], box = new THREE.Box3(), inv = new THREE.Matrix4(), pv = new THREE.Matrix4();
  const camF = new THREE.Frustum(), ball = new THREE.Sphere(), v = new THREE.Vector3();
  let frame = 0, on = true;
  const stats = { roots: 0, hidden: 0 };
  function measure(root, I) {
    I.t = frame; I.n = root.children.length; I.ok = false;
    let meshes = 0, bad = false;
    root.traverse((o) => { if (o.isLight || ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && o.frustumCulled === false)) bad = true; if (o.isMesh) meshes++; });
    if (bad || meshes < 2) return;
    root.updateWorldMatrix(false, true); box.makeEmpty();
    root.traverse((o) => { if (o.geometry) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox; if (b && !b.isEmpty() && Number.isFinite(b.min.x)) box.union(b.clone().applyMatrix4(o.matrixWorld)); } });
    if (box.isEmpty()) return;
    const s = root.matrixWorld.getMaxScaleOnAxis() || 1;
    box.getCenter(v); I.r = box.getSize(new THREE.Vector3()).length() / 2 / s; if (!(I.r < 35)) return;
    I.c = v.clone().applyMatrix4(inv.copy(root.matrixWorld).invert()); I.ok = true;
  }
  // can this root's shadow land anywhere in view? Its sphere swept along the light down to the ground, tested in 5 steps
  // (the steps overlap: each is at most a radius apart, or they are widened to cover the gap)
  const ld = new THREE.Vector3(), probe = new THREE.Sphere();
  function shadowSeen() {
    const drop = ball.center.y + ball.radius; if (drop <= 0) return false;
    const len = ld.length() * drop, step = len / 4; probe.radius = ball.radius + Math.max(0, step / 2 - ball.radius) * 1.5;
    for (let k = 1; k <= 4; k++) { probe.center.copy(ball.center).addScaledVector(ld, drop * k / 4); if (camF.intersectsSphere(probe)) return true; }
    return false;
  }
  // call right before renderer.render(scene, camera); `end` right after
  function begin() {
    frame++; hidden.length = 0; if (!on) return;
    camera.updateMatrixWorld(); pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); camF.setFromProjectionMatrix(pv);
    const shadow = sun && sun.castShadow && sun.visible && (sun.shadow.autoUpdate || sun.shadow.needsUpdate);
    let shF = null; if (shadow) { sun.updateMatrixWorld(); sun.target.updateMatrixWorld(); sun.shadow.updateMatrices(sun); shF = sun.shadow.getFrustum();
      ld.setFromMatrixPosition(sun.target.matrixWorld).sub(v.setFromMatrixPosition(sun.matrixWorld)); const dy = Math.min(-0.2, ld.y); ld.multiplyScalar(-1 / dy); } // ld: where a point's shadow goes per metre it drops
    const ch = scene.children; stats.roots = 0;
    for (let i = 0; i < ch.length; i++) {
      const r = ch[i]; if (!r.visible || r.isLight || r.isCamera) continue;
      let I = info.get(r); if (!I) { I = { t: -1e9, n: -1, ok: false }; info.set(r, I); }
      if (I.n !== r.children.length || frame - I.t > 120 + (i % 30)) measure(r, I); // re-measured every ~2 s: parts that move inside a root stay covered
      if (!I.ok) continue; stats.roots++;
      if (r.matrixAutoUpdate) r.updateMatrix(); r.matrixWorld.multiplyMatrices(scene.matrixWorld, r.matrix); // fresh, even while its subtree skips updates (below)
      const s = r.matrixWorld.getMaxScaleOnAxis() || 1;
      ball.center.copy(I.c).applyMatrix4(r.matrixWorld); ball.radius = I.r * s * 1.15 + 0.75;
      if (camF.intersectsSphere(ball) || (shF && shF.intersectsSphere(ball) && shadowSeen())) continue;
      r.visible = false; r.matrixWorldAutoUpdate = false; hidden.push(r); // js/fastmatrix.js: an unseen root's subtree skips its matrix walk this frame (caught up when it is back in view)
    }
    stats.hidden = hidden.length;
  }
  function end() { for (let i = 0; i < hidden.length; i++) { hidden[i].visible = true; hidden[i].matrixWorldAutoUpdate = true; } hidden.length = 0; }
  return { begin, end, stats, get on() { return on; }, set on(b) { on = !!b; } };
}
