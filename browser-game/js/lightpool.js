// A small pool of real point lights for the home areas (perf audit A1, 2026-12-07).
//
// Every visible PointLight is a step in the light loop of every lit shader, for every pixel, whatever its intensity.
// The rooms keep their lights in the scene at intensity 0 on purpose (a light that hides or shows changes the light
// count, and every lit material recompiles), so on the street 18 point lights were in the shaders while 4 were lit.
//
// Here every PointLight the game makes becomes "virtual": the renderer always sees it as hidden, but the code that
// made it keeps using it as before (position, colour, intensity, distance, visible). Each frame the pool copies the
// POOL_N most useful lit virtual lights near Eddy into POOL_N real lights. The count the shaders see never changes,
// so entering an interior no longer recompiles anything either (audit C5).
//
// During a raid the pool steps aside (mission.js hubLights): virtual lights are real again and the pool hides itself,
// so a raid draws exactly what it drew before, with its own light setup and no new shader variants.
import * as THREE from '../vendor/three.module.min.js';

const POOL_N = 6, VIEW = 28; // lights whose reach doesn't come within VIEW metres of Eddy can't light anything on screen
const all = new Set(); // every virtual light the game made
let on = true; // false during a raid
const real = new WeakSet(); // the pool's own lights

// PointLight.visible as an accessor: three.js sets `this.visible = true` in the Object3D constructor, which lands here,
// so every PointLight, made anywhere, is registered. The renderer reads `visible` to decide what goes in the shaders.
Object.defineProperty(THREE.PointLight.prototype, 'visible', {
  configurable: true,
  get() { return real.has(this) || !on ? this._smeVis !== false : false; },
  set(v) { this._smeVis = !!v; if (!real.has(this)) all.add(this); },
});

let inst = null;
export const poolSuspend = () => { if (inst) inst.suspend(); };
export const poolResume = () => { if (inst) inst.resume(); };
export function createLightPool(scene) {
  const slots = [];
  for (let i = 0; i < POOL_N; i++) {
    const l = new THREE.PointLight(0xffffff, 0, 1, 2); real.add(l); all.delete(l); l.visible = true; l.castShadow = false;
    scene.add(l); slots.push({ l, src: null });
  }
  const wp = new THREE.Vector3(), cand = [], score = new Map();
  const shown = (o) => { if (o._smeVis === false) return false; let q = o.parent; while (q) { if (!q.visible) return false; if (!q.parent) return q === scene; q = q.parent; } return false; };
  function update(center) {
    if (!on) return;
    cand.length = 0; score.clear();
    for (const o of all) {
      if (!o.parent) continue; // not (or no longer) in the scene
      if (!(o.intensity > 0)) continue;
      if (!shown(o)) continue;
      o.updateWorldMatrix(true, false); wp.setFromMatrixPosition(o.matrixWorld);
      const d = Math.hypot(wp.x - center.x, wp.z - center.z), reach = o.distance > 0 ? o.distance : 1e4;
      if (d > reach + VIEW) continue;
      const s = o.intensity / (1 + Math.pow(Math.max(0, d - 6) / Math.max(4, o.distance > 0 ? o.distance : 40), 2));
      score.set(o, s); cand.push(o);
    }
    cand.sort((a, b) => score.get(b) - score.get(a));
    // the best POOL_N, but a light already in a slot stays while it isn't clearly beaten (no popping between two close ones)
    const weakest = cand.length >= POOL_N ? score.get(cand[POOL_N - 1]) : 0;
    const pick = new Set(slots.map((s) => s.src).filter((o) => o && score.has(o) && score.get(o) * 1.5 >= weakest));
    for (const o of cand) { if (pick.size >= POOL_N) break; pick.add(o); }
    if (pick.size > POOL_N) { const keep = [...pick].sort((a, b) => score.get(b) - score.get(a)).slice(0, POOL_N); pick.clear(); keep.forEach((o) => pick.add(o)); }
    for (const s of slots) if (s.src && !pick.has(s.src)) s.src = null; else if (s.src) pick.delete(s.src);
    for (const s of slots) if (!s.src && pick.size) { const o = pick.values().next().value; pick.delete(o); s.src = o; }
    for (const s of slots) {
      const o = s.src, l = s.l;
      if (!o) { l.intensity = 0; continue; }
      l.position.setFromMatrixPosition(o.matrixWorld);
      l.color.copy(o.color); l.intensity = o.intensity; l.distance = o.distance; l.decay = o.decay;
    }
  }
  return inst = {
    update,
    // mission.js: a raid uses its own lights the old way; coming home hands them back to the pool
    suspend() { on = false; for (const s of slots) { s.src = null; s.l.intensity = 0; s.l.visible = false; } },
    resume() { on = true; for (const s of slots) s.l.visible = true; },
    get active() { return on; },
    stats: () => ({ virtual: all.size, used: slots.filter((s) => s.src).length, slots: POOL_N }),
  };
}
export const lightPoolSuspended = () => !on;
