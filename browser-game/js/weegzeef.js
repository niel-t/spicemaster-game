// De weeg- en zeefhoek (Tristan 2026-12-06: "the cauldron is unnecessary"). Where the two kruidenketels stood (the old döner
// corner in the shed, and by the shed door in De Hal) there is now what a real Dutch spice works has instead of a witch's pot:
//   DE TRILZEEF        a round stainless vibrating sieve on its motor stand: every sack of raw spice goes through it before the
//                      mixer, the stones, string and lumps stay on the mesh, the fine spice runs out of the spout into a bin
//   DE AFZUIGARM       a jointed extraction arm off the wall with a hood over the sieve, so the Naknikim don't breathe paprika
//   DE VLOERWEEGSCHAAL a 600 kg floor platform scale with its indicator on a post: incoming sacks are checked against the
//                      paperwork (the display shows the weight) before they go into the racking
//   HET PBM-BORD       the board with the hi-vis vests, the dust masks and the hairnets, and the blue "verplicht" pictograms
// The Naknikim use it in js/naknikwork.js: 'zeef' (tip a sack into the sieve) and 'weeg' (sack onto the scale, read it, rack it).
// Static parts are one merged mesh per corner (js/richtex.js kit); only the sieve deck, the display, the bin fill and the sack
// on the scale are their own meshes.
import * as THREE from '../vendor/three.module.min.js';
import { meubelKit } from './meubel.js';
import { kit } from './richtex.js';

const STEEL = 0xc4cad0, DARK = 0x2a2c30, GREY = 0x8a9098, YEL = 0xf2c31a, BLUE = 0x2a5aa8, HOSE = 0xb8bcc0;
const rnd = (a, b) => a + Math.random() * (b - a);

// deps: scene, solid, spots [{ x, z, ry, area, on() }] (local -x is the wall, local +x the side the Naknikim work from)
export function createWeegZeef(deps) {
  const { scene, solid } = deps;
  const lam = (o) => new THREE.MeshLambertMaterial(o);

  const meshTex = (() => { // the sieve mesh seen from above: a fine steel weave over the dark deck, a few lumps left on it
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    g.fillStyle = '#4a4c50'; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(220,226,232,.55)'; g.lineWidth = 1;
    for (let i = 0; i < 128; i += 4) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 128); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(128, i); g.stroke(); }
    g.fillStyle = 'rgba(194,96,40,.55)'; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(64 + Math.cos(i * 2.4) * 34, 64 + Math.sin(i * 2.4) * 30, 7, 5, i, 0, 7); g.fill(); }
    g.fillStyle = '#6a5a48'; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(30 + i * 13, 50 + (i % 3) * 14, 2.5, 0, 7); g.fill(); } // stones and bits of string
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const pbmTex = (() => { // the PBM board: a white panel, three blue mandatory pictograms (mask, hairnet, hi-vis) and the rule
    const c = document.createElement('canvas'); c.width = 256; c.height = 160; const g = c.getContext('2d');
    g.fillStyle = '#f4f2ec'; g.fillRect(0, 0, 256, 160); g.strokeStyle = '#1a3f8a'; g.lineWidth = 6; g.strokeRect(3, 3, 250, 154);
    g.fillStyle = '#1a3f8a'; g.font = '900 20px Arial Black, Arial'; g.textAlign = 'center'; g.fillText('VERPLICHT', 128, 30);
    for (let i = 0; i < 3; i++) {
      const x = 48 + i * 80, y = 82; g.fillStyle = '#1f5ab8'; g.beginPath(); g.arc(x, y, 30, 0, 7); g.fill(); g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineWidth = 4;
      g.beginPath(); g.arc(x, y - 6, 12, 0, 7); g.fill(); g.fillStyle = '#1f5ab8';
      if (i === 0) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, y + 6, 10, 7, 0, 0, 7); g.fill(); g.strokeStyle = '#1f5ab8'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 7, y + 4); g.lineTo(x + 7, y + 4); g.stroke(); } // the mask
      else if (i === 1) { g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(x, y - 8, 15, Math.PI * 1.05, Math.PI * 1.95); g.stroke(); for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(x + k * 5, y - 23); g.lineTo(x + k * 6, y - 12); g.stroke(); } } // the hairnet
      else { g.fillStyle = '#fff'; g.fillRect(x - 12, y + 8, 24, 16); g.fillStyle = '#1f5ab8'; g.fillRect(x - 12, y + 14, 24, 3); } // the vest
    }
    g.fillStyle = '#2a1a0e'; g.font = 'bold 15px Arial'; g.fillText('stofmasker · haarnet · hesje', 128, 136); g.font = '11px Arial'; g.fillText('Ook voor Naknikim. Vooral voor Naknikim.', 128, 152);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();

  const spots = (deps.spots || []).map((sp, idx) => {
    const g = new THREE.Group(); g.position.set(sp.x, 0, sp.z); g.rotation.y = sp.ry || 0; g.visible = false; scene.add(g);
    const K = kit();
    // ---- de vloerweegschaal at local z -0.65: a low steel platform with a chequer top, yellow corner guards, a post and indicator
    const SZ = -0.62;
    K.box(0.86, 0.07, 0.86, DARK, 0.05, 0.035, SZ); K.box(0.8, 0.02, 0.8, GREY, 0.05, 0.08, SZ);
    for (let i = -3; i <= 3; i++) K.box(0.78, 0.006, 0.02, 0x6a7078, 0.05, 0.093, SZ + i * 0.11, 0.5); // the chequer plate
    for (const [dx, dz] of [[-0.42, -0.42], [0.42, -0.42], [-0.42, 0.42], [0.42, 0.42]]) K.box(0.08, 0.1, 0.08, YEL, 0.05 + dx, 0.05, SZ + dz);
    K.box(0.06, 1.15, 0.06, GREY, -0.4, 0.58, SZ - 0.38); K.box(0.26, 0.06, 0.26, DARK, -0.4, 0.03, SZ - 0.38);
    K.box(0.12, 0.2, 0.28, 0xe8e4da, -0.34, 1.22, SZ - 0.38); K.box(0.03, 0.03, 0.05, 0xd8202a, -0.27, 1.13, SZ - 0.44); K.box(0.03, 0.03, 0.05, 0x2f8a3a, -0.27, 1.13, SZ - 0.32); // indicator, two buttons
    // ---- de trilzeef at local z +0.35: motor stand, springs, two clamped decks, an outlet spout into a stainless bin
    const ZZ = 0.33, ZX = -0.12;
    for (const [dx, dz] of [[-0.26, -0.26], [0.26, -0.26], [-0.26, 0.26], [0.26, 0.26]]) K.box(0.05, 0.62, 0.05, GREY, ZX + dx, 0.31, ZZ + dz);
    K.box(0.62, 0.04, 0.62, GREY, ZX, 0.62, ZZ); K.cyl(0.13, 0.13, 0.3, 0x3a5a8a, ZX, 0.47, ZZ, 12); K.cyl(0.15, 0.15, 0.04, DARK, ZX, 0.33, ZZ, 12); // the vibration motor hangs under the stand
    K.cyl(0.37, 0.37, 0.06, STEEL, ZX, 0.67, ZZ, 20);
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; K.cyl(0.035, 0.035, 0.1, 0xd8202a, ZX + Math.cos(a) * 0.3, 0.75, ZZ + Math.sin(a) * 0.3, 6); } // the rubber springs
    K.box(0.2, 0.32, 0.2, STEEL, -0.48, 0.16, ZZ - 0.05); K.box(0.02, 0.1, 0.12, 0x2f8a3a, -0.37, 0.24, ZZ - 0.05); // the control box on the floor, by the wall
    // the bin under the spout, on a dolly
    const BZ = ZZ + 0.6;
    K.cyl(0.21, 0.19, 0.46, STEEL, ZX, 0.29, BZ, 16); K.box(0.46, 0.04, 0.46, DARK, ZX, 0.05, BZ); for (const [dx, dz] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) K.cyl(0.03, 0.03, 0.03, DARK, ZX + dx, 0.02, BZ + dz, 6, Math.PI / 2);
    // ---- de afzuigarm: a wall bracket, a grey ribbed hose with yellow joints, the hood over the sieve
    const WX = -0.78;
    K.box(0.08, 0.5, 0.24, GREY, WX, 2.55, ZZ); K.box(0.4, 0.06, 0.06, GREY, WX + 0.18, 2.75, ZZ); // the wall bracket and its swivel
    const p0 = new THREE.Vector3(WX + 0.1, 2.72, ZZ), p1 = new THREE.Vector3(ZX - 0.15, 2.95, ZZ), p2 = new THREE.Vector3(ZX - 0.2, 1.66, ZZ);
    for (const [a, b] of [[p0, p1], [p1, p2]]) { const d = b.clone().sub(a), L = d.length(), n = Math.max(3, Math.round(L / 0.09)); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()); const e = new THREE.Euler().setFromQuaternion(q);
      for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, c = a.clone().lerp(b, t); K.geo(new THREE.CylinderGeometry(0.075, 0.075, L / n * 0.9, 10), k % 2 ? HOSE : 0xa4a8ac, c.x, c.y, c.z, e.x, e.y, e.z); } }
    for (const p of [p0, p1]) K.cyl(0.09, 0.09, 0.14, YEL, p.x, p.y, p.z, 10, Math.PI / 2); // the joints
    K.geo(new THREE.CylinderGeometry(0.08, 0.2, 0.2, 14, 1, true), YEL, ZX - 0.2, 1.56, ZZ, 0, 0, -0.35); K.geo(new THREE.CylinderGeometry(0.205, 0.205, 0.03, 14, 1, true), 0x8a6a10, ZX - 0.165, 1.465, ZZ, 0, 0, -0.35); // the hood, tipped towards the sieve's mouth
    // ---- het PBM-bord on the wall between the scale and the sieve, two hi-vis vests on hooks, a box of masks, a box of hairnets
    K.box(0.04, 0.9, 0.62, 0xe8e4da, WX + 0.02, 1.75, -0.12);
    for (const dz of [-0.22, 0.05]) { K.box(0.06, 0.5, 0.26, 0xd8f22a, WX + 0.06, 1.0, dz); K.box(0.065, 0.04, 0.27, 0xd8d8d8, WX + 0.06, 0.92, dz); K.box(0.065, 0.04, 0.27, 0xd8d8d8, WX + 0.06, 1.1, dz); K.cyl(0.012, 0.012, 0.08, GREY, WX + 0.04, 1.29, dz, 6, 0, 0, Math.PI / 2); }
    K.box(0.12, 0.14, 0.22, 0xf4f2ec, WX + 0.08, 1.28, 0.3); K.box(0.005, 0.06, 0.14, BLUE, WX + 0.145, 1.3, 0.3); // FFP2 masks
    K.box(0.12, 0.12, 0.22, 0x9ad0ff, WX + 0.08, 1.12, 0.3); // hairnets
    const stat = K.build(); g.add(stat);
    const pb = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.36), lam({ map: pbmTex })); pb.position.set(WX + 0.045, 1.85, -0.12); pb.rotation.y = Math.PI / 2; g.add(pb);
    // ---- the moving bits
    const deck = new THREE.Group(); deck.position.set(ZX, 0, ZZ); g.add(deck);
    { const DK = kit(); // the decks, clamp rings and spout shake together: one mesh, plus the mesh on top
      DK.geo(new THREE.CylinderGeometry(0.37, 0.37, 0.16, 20, 1, true), STEEL, 0, 0.86, 0); DK.geo(new THREE.CylinderGeometry(0.37, 0.37, 0.14, 20, 1, true), STEEL, 0, 1.03, 0);
      for (const y of [0.78, 0.95, 1.1]) DK.geo(new THREE.TorusGeometry(0.375, 0.016, 5, 24), 0x9aa0a8, 0, y, 0, Math.PI / 2);
      DK.geo(new THREE.CylinderGeometry(0.06, 0.06, 0.34, 8), STEEL, 0, 0.8, 0.38, Math.PI / 2 + 0.6);
      const dm = DK.build(new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 90, specular: 0x888888, side: THREE.DoubleSide })); deck.add(dm); }
    const top = new THREE.Mesh(new THREE.CircleGeometry(0.36, 20), lam({ map: meshTex })); top.rotation.x = -Math.PI / 2; top.position.y = 0.98; deck.add(top);
    const fill = new THREE.Mesh(new THREE.CircleGeometry(0.19, 14), lam({ color: 0xc8641e })); fill.rotation.x = -Math.PI / 2; fill.position.set(ZX, 0.1, BZ); g.add(fill);
    const fall = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, 0.3, 6), new THREE.MeshBasicMaterial({ color: 0xc8641e, transparent: true, opacity: 0.75, depthWrite: false })); fall.position.set(ZX, 0.55, BZ - 0.02); fall.visible = false; g.add(fall);
    // the indicator's LCD: green digits, redrawn only when the reading changes
    const lc = document.createElement('canvas'); lc.width = 96; lc.height = 40; const lg = lc.getContext('2d'); const ltex = new THREE.CanvasTexture(lc);
    const lcd = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.085), new THREE.MeshBasicMaterial({ map: ltex })); lcd.position.set(-0.275, 1.25, SZ - 0.38); lcd.rotation.y = Math.PI / 2; g.add(lcd);
    let shown = null; const draw = (kg) => { const s = kg.toFixed(1); if (s === shown) return; shown = s; lg.fillStyle = '#0c1a10'; lg.fillRect(0, 0, 96, 40); lg.fillStyle = '#5aff7a'; lg.font = 'bold 22px monospace'; lg.textAlign = 'right'; lg.fillText(s, 74, 28); lg.font = '11px monospace'; lg.fillText('kg', 92, 28); ltex.needsUpdate = true; };
    draw(0);
    // a sack lying on the platform while it is weighed
    const sack = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.2, 0.36), lam({ color: 0xc8b088 })); sack.position.set(0.05, 0.19, SZ); sack.visible = false; g.add(sack);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.505, 0.06, 0.365), lam({ color: 0xb8402a })); band.position.y = 0.0; sack.add(band);
    // world positions
    const w = (lx, lz) => { const c = Math.cos(sp.ry || 0), s = Math.sin(sp.ry || 0); return { x: sp.x + lx * c + lz * s, z: sp.z - lx * s + lz * c }; };
    // footprint: local x -0.85..0.5 (with the wall bits), z -1.08..1.18
    const cs = [w(-0.85, -1.08), w(0.5, -1.08), w(-0.85, 1.18), w(0.5, 1.18)];
    const sol = solid(Math.min(...cs.map((p) => p.x)), Math.max(...cs.map((p) => p.x)), Math.min(...cs.map((p) => p.z)), Math.max(...cs.map((p) => p.z))); sol.off = true;
    const S = { ...sp, idx, g, deck, fill, fall, sack, band, draw, sol, shake: 0, weigh: 0, kg: 0, lvl: 0.1 + Math.random() * 0.2, col: 0xc8641e };
    const sStand = w(0.95, SZ), sFace = w(0.05, SZ), zStand = w(0.72, ZZ), zFace = w(ZX, ZZ);
    S.scale = { key: 'weeg' + idx, kind: 'scale', area: sp.area, x: sStand.x, z: sStand.z, fx: sFace.x, fz: sFace.z, h: 'floor', grab: true,
      onDrop: (n) => { const W = n.userData.work; S.col = (W && W.sackCol) || 0xc8641e; S.band.material.color.setHex(S.col); S.sack.visible = true; S.weigh = 0.01; S.kg = 24.6 + Math.random() * 0.9; },
      onGrab: () => { S.sack.visible = false; S.weigh = 0; S.draw(0); return S.col; } };
    S.sieve = { key: 'zeef' + idx, kind: 'zeef', area: sp.area, x: zStand.x, z: zStand.z, fx: zFace.x, fz: zFace.z, h: 'pour', pour: true, ty: 1.02,
      onPour: (n) => { const W = n.userData.work; S.shake = 6 + Math.random() * 2; S.fill.material.color.setHex((W && W.sackCol) || 0xc8641e); S.fall.material.color.copy(S.fill.material.color); } };
    return S;
  });

  function update(dt) {
    for (const S of spots) {
      const on = !!S.on(); if (on !== S.g.visible) { S.g.visible = on; S.sol.off = !on; }
      if (!on) continue;
      if (S.shake > 0) { // the sieve rattles, the fine spice runs into the bin
        S.shake -= dt; const t = performance.now() * 0.09; S.deck.position.x = -0.12 + Math.sin(t) * 0.006; S.deck.position.z = 0.33 + Math.cos(t * 1.3) * 0.006;
        S.fall.visible = S.shake > 0.6 && S.shake < 5.5; S.lvl = Math.min(0.46, S.lvl + dt * 0.012);
        if (S.shake <= 0) { S.deck.position.set(-0.12, 0, 0.33); S.fall.visible = false; if (S.lvl > 0.44) S.lvl = 0.12; } // a full bin goes to the mixer, an empty one comes back
      }
      S.fill.position.y = 0.06 + S.lvl;
      if (S.weigh > 0) { S.weigh += dt; S.draw(S.weigh < 0.9 ? S.kg * Math.min(1, S.weigh / 0.6) + Math.sin(S.weigh * 30) * 0.4 * (1 - S.weigh / 0.9) : S.kg); } // the reading settles
    }
  }
  // what the Naknikim can use (js/naknikwork.js): the scale and the sieve of every corner that stands
  const stations = () => spots.filter((S) => S.g.visible).map((S) => ({ spot: S, scale: S.scale, sieve: S.sieve }));
  return { spots, update, stations };
}

// The mixing tables (js/main.js, js/loods.js) without the big bowl: a bench scale with a stainless weighing bowl in the middle
// (the Naknikim scoop into it from their own tubs, js/naknikwork.js), an impulse bag sealer, a hand sieve, flat bags, a label
// roll. One merged mesh plus the blend in the bowl and the green display. Returns the blend's disk (it turns a little).
export function dressTable(g, blendMat) {
  const K = meubelKit(kit());
  K.box(0.44, 0.07, 0.44, 0x3a3e44, 0, 0.995, 0); K.box(0.4, 0.015, 0.4, STEEL, 0, 1.04, 0); // the bench scale and its pan
  K.box(0.1, 0.08, 0.2, 0xe8e4da, 0.28, 1.0, 0, 0, 0, 0.35); // its head, tilted up
  K.cyl(0.2, 0.14, 0.12, STEEL, 0, 1.11, 0, 20); // the weighing bowl
  K.box(0.44, 0.08, 0.13, 0x5a6a7a, -0.95, 1.0, -0.42); K.box(0.42, 0.03, 0.05, 0x2a2c30, -0.95, 1.07, -0.47, 0, -0.25); K.box(0.04, 0.025, 0.03, 0xd8202a, -0.78, 1.045, -0.36); // the bag sealer
  K.cyl(0.16, 0.16, 0.05, 0x9aa0a8, 0.98, 0.985, 0.38, 16); K.cyl(0.15, 0.15, 0.01, 0x8a8e92, 0.98, 1.01, 0.38, 16); // the hand sieve
  for (let k = 0; k < 4; k++) K.box(0.42, 0.012, 0.3, 0x2f62b8, 0.98, 0.968 + k * 0.012, -0.38, 0.1); // flat blue bags
  K.cyl(0.06, 0.06, 0.1, 0xfbf4e2, -1.02, 1.02, 0.42, 10, 0, 0, Math.PI / 2); // a roll of labels
  K.box(0.05, 0.03, 0.22, 0x8a6438, -0.7, 0.975, 0.45, 0.4); K.box(0.07, 0.04, 0.08, 0xe8d8a0, -0.7, 0.975, 0.58, 0.4); // a dust brush
  const m = K.build(); g.add(m);
  const lcd = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.035), new THREE.MeshBasicMaterial({ color: 0x5aff7a })); lcd.position.set(0.335, 1.03, 0); lcd.rotation.set(0, Math.PI / 2, 0); lcd.rotateX(-0.35); g.add(lcd);
  const turn = new THREE.Group(); turn.position.y = 1.172; g.add(turn); // (the callers turn this about y)
  const blend = new THREE.Mesh(new THREE.CircleGeometry(0.185, 20), blendMat); blend.rotation.x = -Math.PI / 2; turn.add(blend);
  return turn;
}
