// Faster scene-graph matrix updates (frame-rate pass 2026-11-29). three.js recomposes every object's local matrix and
// multiplies its world matrix on every frame, ~12,000 objects in the hub: 10-13% of a phone frame. Most of the world never
// moves, so an object whose position, rotation and scale are exactly what they were at its last compose keeps its matrix,
// and its children skip the world multiply unless something above them moved. Results are identical: a moved object (or
// any object under a moved parent) is recomposed exactly as before.
// Also: a scene root parked with matrixWorldAutoUpdate = false (main.js skipHiddenMatrices, hidden chunks and levels)
// is no longer walked at all; r170 still recursed into it every frame and recomposed everything inside.
import * as THREE from '../vendor/three.module.min.js';

const O = THREE.Object3D.prototype;
O.updateMatrix = function () {
  const p = this.position, q = this.quaternion, s = this.scale; let c = this._mc;
  if (c === undefined) c = this._mc = new Float64Array(10).fill(NaN);
  else if (c[0] === p.x && c[1] === p.y && c[2] === p.z && c[3] === q._x && c[4] === q._y && c[5] === q._z && c[6] === q._w && c[7] === s.x && c[8] === s.y && c[9] === s.z) return;
  c[0] = p.x; c[1] = p.y; c[2] = p.z; c[3] = q._x; c[4] = q._y; c[5] = q._z; c[6] = q._w; c[7] = s.x; c[8] = s.y; c[9] = s.z;
  this.matrix.compose(p, q, s); this.matrixWorldNeedsUpdate = true;
};
O.updateMatrixWorld = function (force) {
  if (this.matrixAutoUpdate) this.updateMatrix();
  if (this.matrixWorldNeedsUpdate || force) {
    if (this.matrixWorldAutoUpdate === true) { if (this.parent === null) this.matrixWorld.copy(this.matrix); else this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix); }
    this.matrixWorldNeedsUpdate = false; force = true;
  }
  const ch = this.children;
  for (let i = 0, n = ch.length; i < n; i++) { const c = ch[i]; if (c.matrixWorldAutoUpdate === false && !force) continue; c.updateMatrixWorld(force); }
};
