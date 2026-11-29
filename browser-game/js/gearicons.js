// Pictures of Eddy's gear for the inventory screen (js/kitscreen.js), Stalker-style: every gun is the real 3D model from
// js/weapons.js, photographed side-on in a small offscreen renderer and cached as an image; armour, helmet, grenades, the
// goggles and the pocket bits are drawn flat on a canvas. The renderer is made on first use and let go afterwards.
import * as THREE from '../vendor/three.module.min.js';

const cache = new Map();
let R = null, idleT = null;
function rig() {
  if (!R) {
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(1); renderer.setSize(256, 128); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.setClearColor(0x000000, 0);
    const scene = new THREE.Scene();
    scene.add(new THREE.AmbientLight(0xffffff, 1.5));
    const key = new THREE.DirectionalLight(0xfff4e0, 2.4); key.position.set(-2, 3, 1.5); scene.add(key);
    const rim = new THREE.DirectionalLight(0xb8d0ff, 0.9); rim.position.set(1, -1, -2); scene.add(rim);
    const cam = new THREE.OrthographicCamera(-1, 1, 0.5, -0.5, 0.01, 20);
    R = { renderer, scene, cam };
  }
  clearTimeout(idleT); idleT = setTimeout(release, 4000); // let the context go once the screen has its pictures
  return R;
}
export function release() { if (!R) return; try { R.renderer.dispose(); R.renderer.forceContextLoss(); } catch (e) { /* already gone */ } R = null; }

// meshFor(id): the weapon as the player sees it (mods fitted). melee hangs down -Y in its own frame, guns point down +Z
export function gunIcon(id, meshFor, key = id) {
  if (cache.has(key)) return cache.get(key);
  let url = null;
  try {
    const r = rig(), obj = meshFor(id); if (!obj) return null;
    const holder = new THREE.Group(); holder.add(obj);
    if (obj.userData && obj.userData.kind === 'melee') obj.rotation.x = -Math.PI / 2; // blade to the right, handle left
    if (obj.userData && obj.userData.flash) obj.userData.flash.visible = false;
    r.scene.add(holder); holder.updateMatrixWorld(true);
    const box = new THREE.Box3(), tmp = new THREE.Box3(); // only what shows: the muzzle flash planes are hidden but big
    holder.traverse((o) => { if (!o.isMesh) return; let v = true; for (let p = o; p; p = p.parent) if (!p.visible) { v = false; break; } if (!v || o.name === 'flash') return; o.geometry.computeBoundingBox(); tmp.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld); box.union(tmp); });
    if (box.isEmpty()) box.setFromObject(holder);
    const c = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3());
    holder.position.sub(c);
    const w = Math.max(sz.z, sz.y * 2) * 1.06, h = w / 2; // side view: length along Z, height along Y, a 2:1 picture
    Object.assign(r.cam, { left: -w / 2, right: w / 2, top: h / 2, bottom: -h / 2 }); r.cam.position.set(-5, 0.6, 0); r.cam.lookAt(0, 0, 0); r.cam.updateProjectionMatrix();
    r.renderer.render(r.scene, r.cam); url = r.renderer.domElement.toDataURL('image/png');
    r.scene.remove(holder);
  } catch (e) { url = null; }
  cache.set(key, url); return url;
}

// flat icons, drawn once (128 x 64 unless noted)
const DRAW = {
  helmet(g) { g.fillStyle = '#4a5238'; g.beginPath(); g.ellipse(64, 40, 40, 30, 0, Math.PI, 0); g.fill(); g.fillRect(24, 38, 80, 8); g.fillStyle = '#3a4030'; g.fillRect(20, 44, 88, 6);
    g.fillStyle = '#2a2e22'; g.fillRect(56, 14, 16, 6); g.strokeStyle = '#6a7250'; g.lineWidth = 2; g.beginPath(); g.ellipse(64, 40, 34, 24, 0, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); },
  vest(g) { g.fillStyle = '#2e3a4a'; g.beginPath(); g.moveTo(40, 6); g.lineTo(52, 6); g.lineTo(64, 18); g.lineTo(76, 6); g.lineTo(88, 6); g.lineTo(96, 58); g.lineTo(32, 58); g.closePath(); g.fill();
    g.fillStyle = '#20293a'; g.fillRect(36, 30, 56, 6); g.fillStyle = '#f2ead8'; g.font = 'bold 9px sans-serif'; g.textAlign = 'center'; g.fillText('KEVLAR', 64, 50); },
  carrier(g) { g.fillStyle = '#5a5a3e'; g.beginPath(); g.moveTo(38, 4); g.lineTo(50, 4); g.lineTo(64, 14); g.lineTo(78, 4); g.lineTo(90, 4); g.lineTo(98, 60); g.lineTo(30, 60); g.closePath(); g.fill();
    g.fillStyle = '#44442e'; for (let i = 0; i < 3; i++) g.fillRect(38 + i * 18, 34, 14, 20); g.strokeStyle = '#707052'; g.lineWidth = 1; for (let y = 24; y < 58; y += 5) { g.beginPath(); g.moveTo(34, y); g.lineTo(94, y); g.stroke(); } },
  plate(g) { g.fillStyle = '#d8d2c0'; g.beginPath(); g.moveTo(44, 6); g.lineTo(84, 6); g.lineTo(92, 16); g.lineTo(92, 58); g.lineTo(36, 58); g.lineTo(36, 16); g.closePath(); g.fill(); g.fillStyle = '#a8a290'; g.fillRect(40, 30, 48, 3); },
  flash(g) { g.fillStyle = '#3a4048'; g.fillRect(50, 14, 28, 44); g.fillStyle = '#9aa0a8'; g.fillRect(54, 8, 20, 8); g.fillStyle = '#e8d040'; g.fillRect(50, 26, 28, 5); g.fillRect(50, 44, 28, 5); },
  smoke(g) { g.fillStyle = '#4a5a4a'; g.fillRect(50, 14, 28, 44); g.fillStyle = '#9aa0a8'; g.fillRect(54, 8, 20, 8); g.fillStyle = '#d8d8d8'; g.fillRect(50, 30, 28, 8); },
  he(g) { g.fillStyle = '#4a5a30'; g.beginPath(); g.ellipse(64, 38, 18, 22, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#9aa0a8'; g.fillRect(58, 8, 12, 10); g.strokeStyle = '#3a4824'; g.lineWidth = 2; for (let y = 24; y < 58; y += 7) { g.beginPath(); g.moveTo(47, y); g.lineTo(81, y); g.stroke(); } g.strokeStyle = '#c8c8c8'; g.beginPath(); g.arc(76, 12, 6, 0, Math.PI * 2); g.stroke(); },
  nvg(g) { g.fillStyle = '#2a3026'; g.fillRect(34, 22, 60, 22); g.fillStyle = '#1a1e18'; g.beginPath(); g.arc(48, 46, 12, 0, Math.PI * 2); g.arc(80, 46, 12, 0, Math.PI * 2); g.fill(); g.fillStyle = '#5aff6a'; g.globalAlpha = 0.7; g.beginPath(); g.arc(48, 46, 6, 0, Math.PI * 2); g.arc(80, 46, 6, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1; g.fillStyle = '#3a4234'; g.fillRect(58, 10, 12, 14); },
  ammo(g) { for (let i = 0; i < 5; i++) { const x = 36 + i * 12; g.fillStyle = '#c8a040'; g.fillRect(x, 26, 8, 26); g.fillStyle = '#8a5a2a'; g.beginPath(); g.moveTo(x, 26); g.lineTo(x + 4, 14); g.lineTo(x + 8, 26); g.fill(); } },
  shells(g) { for (let i = 0; i < 4; i++) { const x = 38 + i * 14; g.fillStyle = '#c8302a'; g.fillRect(x, 14, 10, 32); g.fillStyle = '#d8b040'; g.fillRect(x, 46, 10, 8); } },
  maboota(g) { g.save(); g.translate(64, 32); g.rotate(-0.12); g.fillStyle = '#1a1a1a'; g.fillRect(-50, -5, 92, 10); g.fillStyle = '#3a3a3a'; g.fillRect(-50, -5, 22, 10); g.fillRect(-24, -12, 4, 24); g.restore(); },
  letter(g) { g.fillStyle = '#f2ead8'; g.fillRect(36, 10, 56, 44); g.strokeStyle = '#8a7a5a'; g.lineWidth = 2; g.beginPath(); g.moveTo(36, 10); g.lineTo(64, 34); g.lineTo(92, 10); g.stroke(); },
  loot(g) { g.fillStyle = '#8a5a2a'; g.fillRect(34, 16, 60, 40); g.strokeStyle = '#5a3a1a'; g.lineWidth = 3; g.strokeRect(34, 16, 60, 40); g.fillStyle = '#c2412d'; g.font = 'bold 12px sans-serif'; g.textAlign = 'center'; g.fillText('LAMPAS', 64, 41); },
  shoarma(g) { g.fillStyle = '#e8c890'; g.beginPath(); g.ellipse(64, 34, 36, 16, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#8a4a2a'; g.fillRect(36, 28, 56, 8); g.fillStyle = '#6aa04a'; g.fillRect(40, 24, 48, 4); },
};
export function flatIcon(kind) {
  if (cache.has('flat:' + kind)) return cache.get('flat:' + kind);
  const f = DRAW[kind]; if (!f) return null;
  const c = document.createElement('canvas'); c.width = 128; c.height = 64; f(c.getContext('2d'));
  const url = c.toDataURL(); cache.set('flat:' + kind, url); return url;
}
