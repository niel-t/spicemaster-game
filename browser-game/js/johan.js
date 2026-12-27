// Johan: Eddy's childhood friend who sold him out. The worst of it was The Letter: everything that is wrong with Eddy,
// in bullet points, and point 3 was the forklift. Two moments:
//  1. Early game, on a drive in the Oofmobiel (js/rit.js), on the 2x2 road out of the quarter: Johan's red Mazda Miata pulls up
//     beside the van. "What's up guys, Miata mods here! Got a forklift yet?" He hasn't. Johan laughs and roars off.
//  2. Once Eddy owns De Hal and the Heftruck (js/loods.js), Johan parks his Miata just inside the dock door to have a look.
//     Eddy drives the heftruck at it, slides the forks under, lifts it and flips it onto its roof. Point 3: crossed off.
// state.johan = { met, metDay, drives, flipped, flipDay, hallSeen } is saved with the game.

import { horn } from './carsound.js';
import { trackEngine } from './enginesound.js';

export const LETTER = {
  open: 'Eddy,\nAs your oldest friend I owe you some honesty. This is what is wrong with you:',
  points: [
    'You still live behind your dad\'s shed.',
    'Your van smells of knoflooksaus. Permanently.',
    'You have no forklift. A real businessman has a forklift.',
    'You laugh at your own jokes before you finish them.',
    'You still owe me W 20 from groep 8.',
    'You call shoarma "a lifestyle".',
    'You will never be a Spice Master.',
  ],
  close: 'Sorry, but someone had to say it.\n— Johan',
  forklift: 2, // index of the forklift point (point 3)
};

// Johan's red 1990 Miata: low two-seater, top down, pop-up lights, roll hoops. Faces +z, length ~3.95 m, origin on the ground.
export function makeMiata(THREE, opts = {}) {
  const g = new THREE.Group(), lam = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
  const red = lam(0xc8141e), black = lam(0x141416), chrome = lam(0xb8bcc4), tan = lam(0xc8a878), glass = lam(0x8ab4d0, { transparent: true, opacity: 0.55 });
  const add = (geo, m, x, y, z, parent = g) => { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.castShadow = true; parent.add(me); return me; };
  const box = (w, h, d, m, x, y, z, parent) => add(new THREE.BoxGeometry(w, h, d), m, x, y, z, parent);
  // side profile (z along the car, y up), extruded across the width
  const s = new THREE.Shape();
  [[-1.98, 0.32], [-2.0, 0.72], [-1.6, 0.86], [-0.55, 0.86], [-0.4, 0.78], [0.45, 0.78], [1.5, 0.74], [1.98, 0.58], [2.0, 0.34], [1.6, 0.26], [-1.6, 0.26]].forEach(([z, y], i) => (i ? s.lineTo(z, y) : s.moveTo(z, y)));
  const body = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 1.62, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2 }), red);
  body.rotation.y = -Math.PI / 2; body.position.x = 0.81; body.castShadow = true; g.add(body);
  g.userData.paint = red;
  box(1.5, 0.08, 1.3, tan, 0, 0.82, -0.25); // cockpit tub (tan seats)
  for (const x of [-0.38, 0.38]) { box(0.48, 0.5, 0.12, tan, x, 1.02, -0.72); } // seat backs
  for (const x of [-0.38, 0.38]) { const h = add(new THREE.TorusGeometry(0.22, 0.03, 6, 12, Math.PI), black, x, 1.2, -0.92); } // roll hoops
  box(1.42, 0.36, 0.04, glass, 0, 1.04, 0.42).rotation.x = -0.45; // windscreen
  box(1.46, 0.04, 0.06, black, 0, 1.2, 0.34);
  for (const x of [-0.5, 0.5]) box(0.42, 0.06, 0.32, black, x, 0.88, 1.55); // pop-up headlights (down)
  box(1.0, 0.1, 0.06, black, 0, 0.42, 2.0); // grille mouth
  for (const x of [-0.55, 0.55]) box(0.3, 0.1, 0.05, lam(0x801010, { emissive: 0x300000 }), x, 0.66, -2.0); // tail lights
  box(1.66, 0.12, 0.08, chrome, 0, 0.36, -2.02); // bumper
  box(0.36, 0.06, 0.04, lam(0xf2ead8), 0, 0.5, -2.03); // number plate
  for (const [x, z] of [[-0.76, 1.25], [0.76, 1.25], [-0.76, -1.2], [0.76, -1.2]]) {
    const w = add(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 14), black, x, 0.3, z); w.rotation.z = Math.PI / 2;
    const r = add(new THREE.CylinderGeometry(0.17, 0.17, 0.21, 10), chrome, x, 0.3, z); r.rotation.z = Math.PI / 2;
  }
  // ---- painted detail (Tristan 2026-12-06: more textures): panel seams, handles, markers, plates, wheels, leather
  const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const decal = (t, w, h, x, y, z, ry = 0, rx = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.position.set(x, y, z); m.rotation.set(rx, ry, 0, 'YXZ'); g.add(m); return m; };
  const side = (flip) => tex(512, 64, (c, w, h) => { // 3.9 m x 0.48 m of flank, front of the car on the right (flipped for the other side)
    if (flip) { c.translate(w, 0); c.scale(-1, 1); }
    const X = (z) => (z + 1.95) / 3.9 * w; c.strokeStyle = 'rgba(40,0,4,.85)'; c.lineWidth = 2;
    c.strokeRect(X(-0.5), 4, X(0.55) - X(-0.5), h - 14); // the door
    c.beginPath(); c.moveTo(X(1.3), 4); c.quadraticCurveTo(X(1.42), h * 0.5, X(1.3), h - 8); c.stroke(); // front wing seam
    c.beginPath(); c.moveTo(X(-1.25), 4); c.quadraticCurveTo(X(-1.38), h * 0.5, X(-1.25), h - 8); c.stroke(); // rear wing seam
    c.fillStyle = '#1a1a1c'; c.fillRect(X(-0.45), 10, 26, 6); c.fillStyle = '#c8ccd2'; c.fillRect(X(-0.43), 11, 22, 3); // door handle
    c.fillStyle = 'rgba(20,20,22,.85)'; c.fillRect(X(-1.9), h * 0.55, w * 0.97, 4); // the rubbing strip
    c.fillStyle = '#e88a1a'; c.fillRect(X(1.72), h * 0.3, 16, 8); c.fillStyle = '#b01018'; c.fillRect(X(-1.86), h * 0.3, 16, 8); // side markers
    c.beginPath(); c.fillStyle = 'rgba(40,0,4,.7)'; c.arc(X(-1.55), 14, 6, 0, Math.PI * 2); c.fill(); // fuel flap
    c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(0, 2, w, 3); // a highlight along the shoulder
  });
  for (const sx of [-1, 1]) decal(side(sx > 0), 3.9, 0.48, sx * 0.875, 0.56, 0, sx * Math.PI / 2);
  const hood = tex(256, 256, (c, w, h) => { c.strokeStyle = 'rgba(40,0,4,.8)'; c.lineWidth = 3; c.strokeRect(10, 6, w - 20, h - 14); c.strokeRect(18, h - 70, 64, 50); c.strokeRect(w - 82, h - 70, 64, 50); // hood seams, the pop-up lids
    c.lineWidth = 2; c.beginPath(); c.moveTo(w * 0.5, 12); c.lineTo(w * 0.5, h * 0.55); c.stroke(); c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(w * 0.2, 14, w * 0.6, 10); });
  decal(hood, 1.5, 1.05, 0, 0.84, 0.98, 0, -Math.PI / 2 - 0.03);
  const trunk = tex(256, 192, (c, w, h) => { c.strokeStyle = 'rgba(40,0,4,.8)'; c.lineWidth = 3; c.strokeRect(14, 10, w - 28, h - 26); c.fillStyle = '#7a0a10'; c.fillRect(w * 0.38, h - 22, w * 0.24, 8); c.fillStyle = '#1a1a1c'; c.fillRect(w * 0.47, 30, 14, 10); }); // lid, third brake light, lock
  decal(trunk, 1.4, 1.0, 0, 0.915, -1.3, 0, -Math.PI / 2);
  const plate = (txt) => tex(256, 56, (c, w, h) => { c.fillStyle = '#f2c31a'; c.fillRect(0, 0, w, h); c.fillStyle = '#1e3a9a'; c.fillRect(0, 0, 30, h); c.fillStyle = '#f2c31a'; c.font = '700 14px Arial'; c.fillText('NL', 5, h - 8); c.strokeStyle = '#1a1a1a'; c.lineWidth = 3; c.strokeRect(2, 2, w - 4, h - 4); c.fillStyle = '#1a1a1a'; c.font = '700 38px "Arial Narrow", Arial'; c.textAlign = 'center'; c.fillText(txt, w * 0.56, h * 0.76); });
  decal(plate('JO-HA-90'), 0.52, 0.115, 0, 0.5, -2.06, Math.PI); decal(plate('JO-HA-90'), 0.52, 0.115, 0, 0.36, 2.04);
  const rim = tex(128, 128, (c, w, h) => { const r = w / 2; c.translate(r, r); c.fillStyle = '#c8ccd2'; c.beginPath(); c.arc(0, 0, r - 2, 0, Math.PI * 2); c.fill(); c.fillStyle = '#3a3e44';
    for (let k = 0; k < 12; k++) { c.save(); c.rotate(k * Math.PI / 6); c.beginPath(); c.ellipse(0, -r * 0.55, r * 0.1, r * 0.26, 0, 0, Math.PI * 2); c.fill(); c.restore(); } // the 'daisy' holes
    c.fillStyle = '#e8eaee'; c.beginPath(); c.arc(0, 0, r * 0.22, 0, Math.PI * 2); c.fill(); c.fillStyle = '#5a5e64'; for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(Math.cos(k * Math.PI / 2) * r * 0.13, Math.sin(k * Math.PI / 2) * r * 0.13, 3, 0, Math.PI * 2); c.fill(); } });
  for (const [x, z] of [[-0.76, 1.25], [0.76, 1.25], [-0.76, -1.2], [0.76, -1.2]]) { const d = new THREE.Mesh(new THREE.CircleGeometry(0.2, 18), new THREE.MeshLambertMaterial({ map: rim })); d.position.set(x + Math.sign(x) * 0.106, 0.3, z); d.rotation.y = Math.sign(x) * Math.PI / 2; g.add(d); }
  const leather = tex(128, 128, (c, w, h) => { c.fillStyle = '#c8a878'; c.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${90 + Math.random() * 40 | 0},60,30,.12)`; c.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    c.strokeStyle = 'rgba(80,50,24,.7)'; c.setLineDash([4, 3]); c.lineWidth = 1.5; for (let x = 16; x < w; x += 24) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } }); // pleats and stitching
  tan.map = leather; tan.color.set(0xffffff); tan.needsUpdate = true;
  // left-hand drive (Tristan 2026-12-06): the wheel, dash and Johan on the left, which is +x with the nose along +z
  box(1.44, 0.12, 0.3, black, 0, 0.92, 0.2); // the dashboard
  { const sw = add(new THREE.TorusGeometry(0.17, 0.025, 6, 16), black, 0.38, 1.0, 0.02); sw.rotation.x = -0.35; add(new THREE.CylinderGeometry(0.025, 0.025, 0.25, 6), black, 0.38, 0.95, 0.12).rotation.x = Math.PI / 2 - 0.35; }
  // the driver seen from above (the drive): Johan, dark hair, navy blazer
  const drv = new THREE.Group(); drv.position.set(0.38, 0.85, -0.45); g.add(drv); g.userData.driver = drv; drv.visible = !!opts.driver;
  add(new THREE.SphereGeometry(0.16, 10, 8), lam(0xf0c8a8), 0, 0.42, 0, drv);
  add(new THREE.SphereGeometry(0.17, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), lam(0x3a2a1e), 0, 0.46, -0.02, drv); // dark swept-back hair
  box(0.5, 0.36, 0.3, lam(0x1e2a4a), 0, 0.18, 0, drv); // navy blazer
  box(0.14, 0.2, 0.02, lam(0xf2f0ea), 0, 0.24, 0.16, drv); // white shirt
  g.userData.half = 2.0; g.userData.height = 1.3;
  return g;
}

export function createJohan(deps) {
  const { THREE, scene, state, dialogue, toast, beep, save, player, loods } = deps;
  const S = () => { if (!state.johan || typeof state.johan !== 'object') state.johan = {}; const j = state.johan; j.drives = j.drives | 0; return j; };
  const day = () => deps.day(), busy = () => state.inDialogue || state.inPC || !!(deps.choosing && deps.choosing());
  const far = new THREE.Vector3(0, -99, 0);

  // ------------------------------------------------------------------ the letter (an overlay you click away)
  let letterEl = null;
  function showLetter(done, crossed = !!S().flipped) {
    if (!letterEl) {
      letterEl = document.createElement('div'); letterEl.id = 'johanLetter';
      letterEl.style.cssText = 'position:fixed;inset:0;z-index:60;display:none;align-items:center;justify-content:center;background:rgba(10,6,4,.72);cursor:pointer';
      document.body.appendChild(letterEl);
    }
    const pts = LETTER.points.map((p, i) => `<li style="margin:6px 0${crossed && i === LETTER.forklift ? ';text-decoration:line-through;text-decoration-color:#c2141e;text-decoration-thickness:3px' : ''}">${p}${crossed && i === LETTER.forklift ? ' <b style="color:#c2141e;font-family:Bungee,Arial Black;font-size:13px;text-decoration:none;display:inline-block;transform:rotate(-6deg)">DONE.</b>' : ''}</li>`).join('');
    letterEl.innerHTML = `<div style="width:min(520px,92vw);background:#f4eedc;color:#2a2a34;padding:26px 30px;border-radius:4px;box-shadow:0 12px 40px rgba(0,0,0,.6);transform:rotate(-1.2deg);font:17px/1.4 'Comic Sans MS','Segoe Print','Bradley Hand',cursive;background-image:repeating-linear-gradient(transparent 0 27px,rgba(90,120,200,.22) 27px 28px)">
      <div style="white-space:pre-line">${LETTER.open}</div><ul style="padding-left:22px;margin:10px 0">${pts}</ul><div style="white-space:pre-line">${LETTER.close}</div>
      <div style="margin-top:14px;font:700 12px Rubik,Arial;color:#8a7a5a;text-align:right">click to fold it up</div></div>`;
    letterEl.style.display = 'flex'; state.inDialogue = true; beep(900, 0.05, 'triangle', 0.03);
    // E / Space / Enter / Esc fold it too, and main.js never sees them: its dialogue key ran nextLine() on an empty queue, which
    // cleared inDialogue under the open letter, so the van drove on and the trip clock ran behind it (playtest 2026-12-11 D1)
    const key = (e) => { if (!['KeyE', 'Space', 'Enter', 'Escape'].includes(e.code)) return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) letterEl.onclick(); };
    letterEl.onclick = () => { removeEventListener('keydown', key, true); letterEl.style.display = 'none'; state.inDialogue = false; if (done) done(); };
    addEventListener('keydown', key, true);
  }

  // ------------------------------------------------------------------ 1. the Miata on the road (js/rit.js)
  // driveCue(): asked once at the start of every drive. Early game only (no heftruck yet, Act 1 not done): an even chance on the first
  // drive, sure on the second. js/rit.js steps the scene on the first 2x2 road (a stadsroute; from home that is the Eddylaan).
  function driveCue() {
    const j = S();
    if (j.met || state.step !== 'free' || (loods && loods.has('heftruck')) || state.act1) return null;
    j.drives++;
    if (j.drives < 2 && Math.random() > 0.5) return null;
    return { scene: roadScene };
  }
  // (2026-12-27, Tristan: "Johan engaging Eddy should happen on the 2+2 road so he can stand next to him with the car and drive off
  // quickly") the Miata comes up from behind, pulls level with the Oofmobiel in the lane beside it, both stop, they talk window to
  // window, and Johan is gone with a screech. It is one of the road's cars while it lasts (the kaping's c.tgt: js/ringweg.js leaves
  // the steering to us, and the traffic behind waits for it). u: metres right of the middle line in the van's direction; lanes at IN, OUT.
  const IN = 1.9, OUT = 5.2, NEED = 215;
  let roadCar = null, skid = null;
  function roadScene(rw) {
    const R = rw.state, road = R.cur; let ph = 'wait', t = 0, c = null, way = 1, u = IN, side = 1, cap = 99, v = 0, toot = 0, toot2 = 0, s0 = 0;
    const room = (s, w) => { // metres of flat, straight-on road ahead: to the lights, or to the gate
      const X = road.X, stops = [X.sJ[1] + (w < 0 ? 105 : 0), X.sJ[-1] - (w > 0 ? 105 : 0), w > 0 ? road.L - 25 : 25]; return Math.min(...stops.map((q) => (q - s) * w).filter((q) => q > 0), 9999); };
    const others = (f) => rw.cars.some((o) => o !== c && !o.ring && o.r === road && o.way === way && f(way * (o.s - R.s), Math.abs(way * rw.laneD(o)), o));
    const put = () => { c.s = Math.max(0, Math.min(road.L, c.s)); c.vv = v; c.lane = u > (IN + OUT) / 2 ? 1 : 0; c.tgt.d = way * u; rw.place(c); };
    function enter(vv0) {
      if (!roadCar) { roadCar = new THREE.Group(); const m = makeMiata(THREE, { driver: true }); m.rotation.y = Math.PI / 2; roadCar.add(m); trackEngine(roadCar, 'petrol4'); // (the road's cars have their nose along +x)
        const mt = new THREE.MeshBasicMaterial({ color: 0x0c0c0e, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
        skid = new THREE.Group(); for (const z of [-0.72, 0.72]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.2), mt); q.rotation.x = -Math.PI / 2; q.position.set(0.5, 0.03, z); skid.add(q); } }
      skid.visible = false; rw.root.add(roadCar, skid);
      side = way * R.d > (IN + OUT) / 2 ? -1 : 1; u = side > 0 ? OUT : IN;
      for (const o of rw.cars) if (!o.ring && !o.tgt && !o.tr && o.r === road && o.way === way) { const g = way * (o.s - R.s); if (g < -7 && g > -110) o.s = Math.max(road.run[0] + 1, Math.min(road.run[1] - 1, R.s - way * (115 - g * 0.3))); } // whoever is right behind the van makes room, out of its sight
      c = { g: roadCar, half: 2, heavy: false, ring: false, r: road, way, lane: 0, s: R.s - way * 36, v: 30, vv: 0, tgt: { d: 0 } }; rw.cars.push(c); v = Math.max(16, vv0 + 12); ph = 'come'; t = 0; put();
    }
    function end() { if (c) { const i = rw.cars.indexOf(c); if (i >= 0) rw.cars.splice(i, 1); c = null; } if (roadCar) { roadCar.removeFromParent(); skid.removeFromParent(); } ph = 'done'; }
    // per frame, after js/ringweg.js moved the van. Returns 'done' once it is over, 'off' when Eddy turned away before they met
    function tick(dt, B) {
      if (ph === 'done') return 'done';
      if (!rw.on || R.cur !== road) { const was = ph; end(); return was === 'go' ? 'done' : 'off'; }
      const a = rw.at(road, R.s), hd = B.h - (rw.anchor ? rw.anchor.d : 0), cs = Math.sin(hd) * a.tx + Math.cos(hd) * a.tz; t += dt;
      if (ph === 'wait') {
        way = cs >= 0 ? 1 : -1; const vu = way * R.d, tu = vu > (IN + OUT) / 2 ? IN : OUT;
        if (t > 1 && Math.abs(cs) > 0.97 && B.v > 3 && vu > 0.9 && R.y < 0.3 && room(R.s, way) > NEED && way * (R.s - (way > 0 ? 0 : road.L)) > 42 && !busy() && !others((g, l) => g > -7 && g < 26 && Math.abs(l - tu) < 1.6)) enter(B.v);
        return null;
      }
      const gap = way * (c.s - R.s), vv = Math.max(0, B.v), hold = Math.max(0.35, Math.min(6.5, way * R.d + side * 2.85)); // gap: he is this far ahead of the van
      if (ph === 'come') { // up from behind, a toot-toot, and level with Eddy's window
        if (gap < -12) side = way * R.d > (IN + OUT) / 2 ? -1 : 1; // Eddy may still change lanes
        const to = 1.1 - gap, want = Math.max(0, vv + Math.max(-8, Math.min(16, to * 1.1))); v += Math.max(-30 * dt, Math.min(14 * dt, want - v)); c.s += way * v * dt; u += (hold - u) * Math.min(1, dt * 2.5);
        if (!toot && gap > -30) { toot = 1; horn(10, { hz: 1.12 }); }
        if (B.v > 22) B.v -= Math.min(B.v - 22, 9 * dt); // Eddy sees who it is in the mirror and lets it roll out to 80
        if (gap > -2.5) { if (cap > 90) cap = vv; cap = Math.max(0, cap - 8.5 * dt); if (B.v > cap) B.v = cap; if (!toot2) { toot2 = 1; toast('JOHAN', 'A red Miata pulls up beside you. He wants you to stop.', 2.5); } } // Eddy steps on the brake himself
        put();
        if (cap <= 0 && v < 0.25 && Math.abs(to) < 1.3 && !busy()) { ph = 'talk'; v = 0; B.v = 0; meetOnRoad(() => { ph = 'go'; t = 0; s0 = c ? c.s : 0; beep(1250, 0.5, 'sawtooth', 0.02); setTimeout(() => beep(1080, 0.45, 'sawtooth', 0.018), 160); }); }
        else if (t > 16) { ph = 'go'; t = 0; s0 = c.s; }
        return null;
      }
      if (ph === 'talk') { B.v = 0; v = 0; put(); return null; }
      // and off he goes: 0 to 100 in three seconds, two black stripes, round whatever is in front of him
      v = Math.min(46, v + 10.5 * dt); c.s += way * v * dt; const full = (l) => others((g, ol) => g - gap > -7 && g - gap < 14 + v * 0.9 && Math.abs(ol - l) < 1.7), mine = side > 0 ? OUT : IN, lane = gap < 6 ? u /* straight on until he is clear of the van's nose */ : !full(mine) ? mine : !full(IN + OUT - mine) && gap > 8 ? IN + OUT - mine : 0.05; // both lanes taken: down the middle line
      const du = Math.max(-5 * dt, Math.min(5 * dt, lane - u)) * Math.min(1, v / 12); u += du; put(); roadCar.rotation.y -= Math.atan2(du / dt, Math.max(6, v)) + (t < 0.7 ? Math.sin(t * 13) * 0.05 : 0);
      { const l = Math.min(13, way * (c.s - s0)); if (l > 0.2 && l < 13 || !skid.visible) { const b = rw.at(road, s0), d0 = way * (skid.userData.u ?? (skid.userData.u = u)); skid.visible = l > 0.2; skid.position.set(b.x - b.tz * d0 - b.tx * way * 1.2, b.y, b.z + b.tx * d0 - b.tz * way * 1.2); skid.rotation.y = Math.atan2(-b.tz * way, b.tx * way); skid.scale.x = Math.max(0.1, l); } }
      if (way * (c.s - R.s) > 210 || (way > 0 ? c.s > road.run[1] - 3 : c.s < road.run[0] + 3) || t > 14) { delete skid.userData.u; end(); return 'done'; }
      return null;
    }
    return { tick, end, get ph() { return ph; }, get gap() { return c ? way * (c.s - R.s) : null; }, get u() { return u; }, get v() { return v; } };
  }
  function meetOnRoad(done) {
    const j = S();
    dialogue([
      ['Johan', 'What\'s up guys, Miata mods here!'],
      ['Eddy Jr.', '...There is only me, Johan.'],
      ['Johan', 'EDDY! Eddy Jr.! Long time, man! Still driving the Oofmobiel? Haha, respect.'],
      ['Johan', 'So how\'s business? Big spice baron now? Kruidenkoning of the Kipkruidenkwartier?'],
      ['Eddy Jr.', 'It\'s going fine.'],
      ['Johan', 'Fine. Fine is good. Quick question, though. Did you get a forklift yet?'],
      ['Eddy Jr.', '...No.'],
      ['Johan', 'HAHA! Point three, Eddy. Point three! It\'s all in the letter. A real businessman has a forklift.'],
      ['Eddy Jr.', '(Twenty years of friendship, and he sends me a list. I still have it. In the glovebox.)'],
    ], () => showLetter(() => dialogue([
      ['Johan', 'Anyway, love to Freddy! Ciao, bro!'],
      ['Eddy Jr.', 'One day, Johan. One day I\'ll have a forklift. And then...'],
    ], () => { j.met = 1; j.metDay = day(); if (save) save(); setTimeout(() => toast('JOHAN', 'Johan roared off in his Miata. Point 3 of the letter: you have no forklift. Yet.', 4), 2600); done(); }), false));
  }

  // ------------------------------------------------------------------ 2. revenge in De Hal
  const SPOT = { x: loods.hallAt[0] + 8.8, z: loods.hallAt[1] + 1.6 }; // (2026-12-27, Tristan: "at the entrance and not somewhere in the middle") just inside the dock door, on the laadperron: his nose in the hall, his tail at the door
  const car = makeMiata(THREE); car.visible = false; scene.add(car);
  const pivot = new THREE.Group(); // the flip turns the body around its own long axis
  car.rotation.y = -Math.PI / 2; car.position.set(SPOT.x, 0, SPOT.z); // nose west: he drove in through the dock door
  const sol = deps.solid(SPOT.x - 2.05, SPOT.x + 2.05, SPOT.z - 0.88, SPOT.z + 0.88); sol.off = true;
  const ROLL = 1.7, ss = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
  let johan = null, flip = null, announced = false;
  // He doesn't live there (Tristan 2026-12-05): every few days Johan drives in through the dock door while Eddy is in the hall,
  // stands about for a couple of hours and drives off again, until the day the Miata ends up on its roof.
  // S().visit = { day, h, at } : the day and hour he comes; at = 1 once he is parked (saved, so a reload keeps him there)
  const hour = () => (deps.hour ? deps.hour() : 12);
  const STAY = 2.5; // game hours he hangs about (an hour is ~45 s)
  const LEAD = 0.45; // game hours before a truck is due that the dock has to be clear
  const dockFree = (h) => !(deps.dockBusy && deps.dockBusy(h)); // no truck at the dock now or within h hours, no pallet waiting on the laadperron
  const able = () => { const j = S(); return j.met && loods.has('hal') && loods.has('heftruck') && state.step === 'free'; };
  function plan() { // pick today's visit, if one is due
    const j = S(), d = day(); if (j.flipped || !able()) return null;
    if (j.visit && j.visit.day === d) return j.visit;
    if (d < (j.nextDay | 0)) return null;
    const h = hour(), want = 10 + Math.random() * 6; // late morning to the afternoon
    j.visit = { day: d, h: Math.max(want, Math.min(h + 0.3, 19)), at: 0 }; return j.visit;
  }
  const parkedNow = () => { const j = S(), v = j.visit; return !!(v && v.day === day() && v.at && hour() < v.h + STAY); };
  const here = () => { const j = S(); if (j.flipped) return j.flipDay === day() && !j.towed && able(); return able() && (parkedNow() || !!drive); };
  // the drive in and out: hall-local waypoints, from the Komijnstraat through the gate of the laadplein (js/main.js), and straight in through the dock door, nose west
  const H0 = loods.hallAt[0], H1 = loods.hallAt[1];
  const ROUTE = [[23.6, -21.5], [23.6, -12], [23.4, -5], [21.6, 0.6], [18.0, 2.2], [15.0, 1.7], [12.0, 1.6], [8.8, 1.6]].map(([x, z]) => new THREE.Vector3(H0 + x, 0, H1 + z));
  const curve = new THREE.CatmullRomCurve3(ROUTE, false, 'centripetal', 0.5), LEN = curve.getLength();
  let drive = null; // { dir: 1 in / -1 out, s: metres along, door }
  function startDrive(dir, tow) { // tow: out on its roof, behind the tow truck
    drive = { dir, s: dir > 0 ? 0 : LEN, door: 0, tow: !!tow }; car.visible = true; sol.off = true; car.userData.driver.visible = !tow; ensureJohan().visible = false;
    if (tow) { beep(130, 0.9, 'sawtooth', 0.04); return; }
    beep(415, 0.25, 'square', 0.03); setTimeout(() => beep(520, 0.3, 'square', 0.03), 180); // a cheeky toot-toot
  }
  function driveTick(dt) { // true once he is parked (in) or gone with the door shut behind him (out)
    const d = drive, end = d.dir > 0 ? LEN : 0, left = Math.abs(end - d.s);
    if (left > 0.001 && d.dir < 0 && d.s === LEN && d.door < 1); // his tail is at the door: it goes up first
    else if (left > 0.001) {
      const slow = d.dir > 0 ? 0.45 + 0.55 * Math.min(1, d.s / 3) : 1; // rolls in slowly under the door
      const v = d.tow ? 3 : d.dir < 0 ? Math.min(7.5, 2.5 + (LEN - d.s) * 0.5) : Math.max(1.1, Math.min(4.2, left * 0.9)) * slow;
      d.s = Math.max(0, Math.min(LEN, d.s + d.dir * v * dt));
      const u = d.s / LEN, p = curve.getPointAt(u), t = curve.getTangentAt(u);
      const r0 = Math.atan2(t.x, t.z); car.position.set(p.x, d.tow ? car.userData.height : 0, p.z - (d.tow ? ROLL * (1 - ss((LEN - d.s) / 2.5)) : 0)); car.rotation.set(0, d.dir > 0 || d.tow || d.s > 24 ? r0 : r0 + Math.PI * ss((24 - d.s) / 7), d.tow ? Math.PI : 0); // backwards out of the door, a J-turn on the laadplein, and nose first to the street
    } else if (d.dir < 0) car.visible = false; // out of sight on the street
    const arrived = left <= 0.001, want = !arrived && car.position.x > H0 + 6.5 && car.position.z > H1 - 4 ? 1 : 0; // the door is up while the car is near it
    d.door = want ? Math.min(1, d.door + dt * 1.6) : Math.max(0, d.door - dt * 1.2); if (loods.dockDoor) loods.dockDoor(d.door);
    return arrived && d.door <= 0;
  }
  function ensureJohan() {
    if (johan) return johan;
    johan = deps.makeJohan(); johan.position.set(SPOT.x - 2.5, 0, SPOT.z + 1.35); johan.rotation.y = -2.2; scene.add(johan); return johan;
  }
  function show(on) {
    car.visible = on; sol.off = !on || !!flip;
    ensureJohan().visible = on;
    if (on && !flip) {
      if (!S().flipped) { car.position.set(SPOT.x, 0, SPOT.z); car.rotation.set(0, -Math.PI / 2, 0); }
      else { car.position.set(SPOT.x, car.userData.height, SPOT.z - ROLL); car.rotation.set(0, -Math.PI / 2, Math.PI); Object.assign(sol, { minx: SPOT.x - 2.05, maxx: SPOT.x + 2.05, minz: SPOT.z - ROLL - 0.88, maxz: SPOT.z - ROLL + 0.88, off: false }); } // reloaded the same day: still on its roof
    }
  }
  deps.addInteract({
    pos: () => (johan && johan.visible && loods.inside() && !loods.driving() && !flip ? johan.position : far), r: 1.6,
    enabled: () => !!(johan && johan.visible && loods.inside() && !loods.driving() && !flip),
    label: () => (S().flipped ? 'Johan' : 'Talk to Johan'),
    act: () => {
      if (S().flipped) { dialogue([['Johan', 'Don\'t talk to me. My mum is on her way. She\'s FURIOUS.']]); return; }
      dialogue([
        ['Johan', 'Eddy! Look at you, a whole hall! Nice. Who did you borrow the money from?'],
        ['Eddy Jr.', 'Hi Johan. Did you see what\'s standing over there?'],
        ['Johan', '...Is that a forklift?'],
        ['Eddy Jr.', 'Point three, Johan. Point three.'],
        ['Johan', 'Haha, okay, cute. Second-hand, right? Does it even lift anything?'],
        ['Eddy Jr.', '(Get on the heftruck. Show him what it lifts.)'],
      ]);
    },
  });
  // js/loods.js asks this while Eddy drives the heftruck with empty forks: aim the forks at the Miata and lift it
  function forkExtra(tip, F) {
    if (!car.visible || S().flipped || flip || drive || F.carry) return null;
    const d = Math.hypot(tip.x - car.position.x, tip.z - car.position.z);
    if (d > 2.3) return null;
    return { label: 'Lift Johan\'s Miata', act: () => startFlip(F) };
  }
  function startFlip(F) {
    const side = -1; // over to the north, the free side of the door (the packing places are on the other)
    flip = { t: 0, F, side, y0: 0, said: 0 }; F.busy = 5; F.liftTo = 1.35; sol.off = true;
    beep(240, 0.3, 'sawtooth', 0.04);
    if (johan) deps.bubble(johan, 'EDDY?! WHAT ARE YOU DOING?!');
  }
  function update(dt) {
    const j = S();
    if (drive) { // driving in or out
      if (driveTick(dt)) {
        const dir = drive.dir; drive = null; car.userData.driver.visible = false;
        if (dir > 0) { j.visit.at = 1; if (save) save(); show(true); if (johan && deps.bubble) deps.bubble(johan, 'What\'s up guys, Miata mods here! Nice little hall, Eddy!');
          if (!announced) { announced = true; toast('A RED MIATA IN YOUR HALL', 'Johan just drove in through the dock door to have a look. And you have a heftruck now.', 5); } }
        else if (j.flipped) { j.towed = 1; if (save) save(); show(false); }
        else { j.visit = null; j.nextDay = day() + 3; if (save) save(); show(false); }
      }
      return;
    }
    if (!j.flipped && !flip) {
      const v = plan();
      if (v && !v.at && loods.inside() && !loods.driving() && dockFree(0.9) && hour() >= v.h && hour() < v.h + STAY) { startDrive(1); return; } // he only comes while Eddy is there to see it
      if (v && !v.at && hour() >= v.h + STAY) { j.visit = null; j.nextDay = day() + 1; } // Eddy wasn't in: he tries another day
      if (v && v.at && car.visible && (hour() >= v.h + STAY || !dockFree(LEAD))) { // time's up, or a truck needs the door: off he goes
        if (loods.inside() && dockFree(0)) { show(false); startDrive(-1); toast('JOHAN', hour() < v.h + STAY ? '"Truck coming! Ciao bro!" He shoots out backwards through the dock door.' : '"Ciao bro! Nice forklift. Shame about the driver." He roars off through the dock door.', 3.5); return; }
        j.visit = null; j.nextDay = day() + 3; show(false); return;
      }
    }
    if (j.flipped && !flip && j.flipDay === day() && !j.towed && car.visible && !dockFree(LEAD)) { // the truck cannot get to the dock: the tow truck comes for the Miata first
      if (loods.inside() && !loods.driving() && dockFree(0)) { toast('DE BERGER', 'The tow truck hooks up Johan\'s Miata and drags it out of the dock door. On its roof.', 4); show(false); startDrive(-1, true); return; }
      if (!dockFree(0)) { j.towed = 1; if (save) save(); }
    }
    const on = here();
    if (on !== car.visible && !flip) show(on);
    if (!on) return;
    if (johan && johan.visible && deps.animate) deps.animate(johan, dt, 0);
    if (!flip) return;
    const f = flip, F = f.F; f.t += dt;
    const lift = Math.max(0, F.lift - 0.12);
    if (f.t < 1.0) { car.position.y = lift * 0.95; car.rotation.x = 0; car.rotation.z = -f.side * Math.min(0.12, f.t * 0.12); } // up on the forks, tipping a little
    else if (f.t < 2.0) { // over she goes: a half roll away from the heftruck
      const k = (f.t - 1.0) / 1.0, a = Math.PI * k * k;
      car.rotation.z = -f.side * (0.12 + a * (1 - 0.12 / Math.PI));
      car.position.y = 1.3 + Math.sin(a) * 0.9; car.position.z = SPOT.z + f.side * k * ROLL;
      if (!f.said && k > 0.3) { f.said = 1; if (johan) deps.bubble(johan, 'NEE NEE NEE NEE!'); }
    } else if (!f.done) { // on its roof
      f.done = 1; car.rotation.z = -f.side * Math.PI; car.position.y = car.userData.height; F.liftTo = 0.12; F.busy = 0;
      beep(55, 0.5, 'sawtooth', 0.09); beep(90, 0.35, 'square', 0.06); setTimeout(() => beep(1400, 0.08, 'triangle', 0.03), 120); if (deps.shake) deps.shake(0.6);
      const cz = car.position.z; Object.assign(sol, { minx: SPOT.x - 2.05, maxx: SPOT.x + 2.05, minz: cz - 0.88, maxz: cz + 0.88, off: false });
      const j = S(); j.flipped = 1; j.flipDay = day(); if (save) save();
    } else if (!f.told && !busy()) { // (a choice card may have come up meanwhile: he waits for it)
      f.told = 1;
      dialogue([
        ['Johan', 'MY MIATA!! Are you INSANE?! That\'s a 1990 NA! Original paint!'],
        ['Eddy Jr.', 'A real businessman has a forklift, Johan. You wrote it yourself.'],
        ['Johan', 'I\'m calling my lawyer! ...And my mum!'],
        ['Eddy Jr.', 'Point three: crossed off.'],
      ], () => showLetter(() => { flip = null; toast('REVENGE', 'Point 3 of Johan\'s letter: crossed off. The Miata stays on its roof until the tow truck comes.', 5); }, true));
    }
  }
  return { _flip: () => flip, driveCue, meetOnRoad, forkExtra, update, showLetter, car, letterRead: () => !!S().met };
}
