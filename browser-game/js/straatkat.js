// The lost cat of a Kwijt favour (js/wijkleven.js; design 3-district-favours). She sits somewhere in the search circle and says
// miauw when Eddy is near (a sound and a bubble, so it works with the sound off). Walk up to her and he can pick her up. Run at
// her and she bolts: ten metres or so over free pavement, BOLTS times at most, then she is out of breath and waits. Once caught
// she rides home on his shoulder. One cat, built the first time; 3 draw calls sitting, 5 running, no shadow.
export const CATS = [ // the name, her colours (coat, belly and paws, patches) and how the owner describes her
  { n: 'Quinoa', c: [0xf1ece0, 0xffffff, 0x3a3634], d: 'white with black patches, and an opinion about everything' },
  { n: 'Minoes', c: [0x34343a, 0xf4f0e6, 0x34343a], d: 'black, white socks, white bib' },
  { n: 'Stroopwafel', c: [0xa9764a, 0xf0dcb8, 0x6e4426], d: 'brown tabby, round as a stroopwafel' },
  { n: 'Meneer Snor', c: [0x8a9099, 0xe9ebee, 0x666c76], d: 'grey, a white moustache, very serious', he: 1 },
  { n: 'Pindakaas', c: [0xd9b27c, 0xfff4dc, 0xb98a50], d: 'the colour of pindakaas, answers to nothing' },
];
const BOLTS = 3, SCARE = 6, RUNS = 5.8, V = 9; // times she bolts; metres; the speed that scares her (Eddy walks 4.2-4.7, runs 7.5); how fast she goes

// the ground, for whoever stands or walks on a pavement: free(x, z, pad), clear(from, to) in a straight line, and near(x, z, pad): the
// closest free spot (a table or a stall may stand there since the districts were dressed, js/cultuur.js), or the spot itself
export function groundOf(solids) {
  const free = (x, z, pad) => { for (const s of solids) if (!s.off && !s.lvl && x > s.minx - pad && x < s.maxx + pad && z > s.minz - pad && z < s.maxz + pad) return false; return true; };
  const clear = (x0, z0, x1, z1, pad = 0.25) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.4); for (let i = 1; i <= n; i++) if (!free(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n, pad)) return false; return true; };
  const near = (x, z, pad) => { if (free(x, z, pad)) return { x, z }; for (let r = 0.4; r < 5; r += 0.4) for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, u = x + Math.sin(a) * r, v = z + Math.cos(a) * r; if (free(u, v, pad)) return { x: u, z: v }; } return { x, z }; };
  return { free, clear, near };
}
// deps: THREE, scene, player, solids, beep
export function createStraatkat(deps) {
  const { THREE, scene, player } = deps;
  const g = new THREE.Group(); g.visible = false; scene.add(g);
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, color: new THREE.Color(1.7, 1.7, 1.7) }), eyeC = 0x9fc24a, pink = 0xe89a94; // (over 1: small and low down she has to stand out from the paving in the evening too)
  const ball = (x, y, z, rx, ry, rz, c, pitch = 0) => ({ g: new THREE.SphereGeometry(1, 12, 9), s: [rx, ry, rz], p: [x, y, z], r: pitch, c });
  const ear = (sx, c, k = 1) => ({ g: new THREE.ConeGeometry(0.034 * k, 0.075 * k, 4), s: [1, 1, 0.55], p: [sx * 0.052, 0.098, k < 1 ? 0.012 : 0], r: 0, c });
  function bake(parts) { // one geometry with a colour per part
    const pos = [], nor = [], col = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), k = new THREE.Color();
    for (const p of parts) { m.compose(new THREE.Vector3(...p.p), q.setFromEuler(e.set(p.r, 0, 0)), new THREE.Vector3(...p.s)); const f = p.g.toNonIndexed().applyMatrix4(m); k.set(p.c);
      pos.push(...f.attributes.position.array); nor.push(...f.attributes.normal.array); for (let i = 0; i < f.attributes.position.count; i++) col.push(k.r, k.g, k.b); p.g.dispose(); f.dispose(); }
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); b.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return b;
  }
  const SHAPE = { // front is +z
    sit: ([a, b, c]) => [ball(0, 0.13, -0.05, 0.115, 0.125, 0.14, a), ball(0, 0.23, 0.035, 0.088, 0.16, 0.09, a, -0.25), ball(0, 0.22, 0.085, 0.056, 0.12, 0.05, b, -0.2), ball(0.05, 0.2, -0.1, 0.075, 0.07, 0.08, c),
      ball(-0.09, 0.06, 0.02, 0.045, 0.05, 0.095, a), ball(0.09, 0.06, 0.02, 0.045, 0.05, 0.095, a), ball(-0.045, 0.09, 0.11, 0.028, 0.1, 0.03, b), ball(0.045, 0.09, 0.11, 0.028, 0.1, 0.03, b)],
    run: ([a, b, c]) => [ball(0, 0.25, -0.02, 0.085, 0.088, 0.23, a), ball(0, 0.22, 0.02, 0.065, 0.075, 0.18, b), ball(0.03, 0.29, -0.09, 0.064, 0.055, 0.1, c), ball(0, 0.29, 0.17, 0.06, 0.065, 0.08, a)],
    head: ([a, b, c]) => [ball(0, 0, 0, 0.092, 0.08, 0.08, a), ball(0.036, 0.04, 0, 0.056, 0.048, 0.066, c), ball(0, -0.025, 0.058, 0.044, 0.032, 0.036, b), ball(0, -0.008, 0.093, 0.011, 0.008, 0.008, pink), ear(-1, a), ear(1, c), ear(-1, pink, 0.6), ear(1, pink, 0.6),
      ...[-1, 1].flatMap((s) => [ball(s * 0.037, 0.014, 0.07, 0.018, 0.02, 0.012, eyeC), ball(s * 0.037, 0.014, 0.081, 0.006, 0.016, 0.005, 0x14120f)])],
    tail: ([a, , c]) => Array.from({ length: 13 }, (_, i) => ball(0, 0.02 + i * 0.024, -0.035 * Math.sin(i * 0.36), 0.025 - i * 0.0005, 0.034, 0.026 - i * 0.0005, i > 8 ? c : a)),
    legs: ([a, b]) => [-1, 1].flatMap((s) => [ball(s * 0.05, -0.08, 0, 0.026, 0.1, 0.03, a), ball(s * 0.05, -0.17, 0.012, 0.028, 0.02, 0.038, b)]),
  };
  const mk = () => { const m = new THREE.Mesh(undefined, mat); m.castShadow = false; g.add(m); return m; };
  const M = { sit: mk(), run: mk(), head: mk(), tail: mk(), fl: mk(), bl: mk() };
  M.fl.position.set(0, 0.2, 0.15); M.bl.position.set(0, 0.2, -0.17);
  let worn = null; // whose colours are on
  function dress(cat) { if (worn === cat) return; worn = cat; const geo = {}; for (const k in SHAPE) geo[k] = bake(SHAPE[k](cat.c)); for (const [m, k] of [['sit', 'sit'], ['run', 'run'], ['head', 'head'], ['tail', 'tail'], ['fl', 'legs'], ['bl', 'legs']]) { if (M[m].geometry && m !== 'bl') M[m].geometry.dispose(); M[m].geometry = geo[k]; } }
  function pose(run) { M.sit.visible = !run; M.run.visible = M.fl.visible = M.bl.visible = run; if (run) { M.head.position.set(0, 0.36, 0.26); M.tail.position.set(0, 0.28, -0.23); } else { M.head.position.set(0, 0.42, 0.075); M.tail.position.set(0.04, 0.04, -0.17); } M.head.rotation.set(0, 0, 0); }

  // the "Miauw!" bubble over her
  let bub = null; function bubble() {
    if (!bub) { const c = document.createElement('canvas'); c.width = 192; c.height = 80; const x = c.getContext('2d'); x.fillStyle = '#fffdf4'; x.strokeStyle = '#e8742a'; x.lineWidth = 5; x.beginPath(); x.roundRect(5, 5, 182, 54, 24); x.fill(); x.stroke(); x.beginPath(); x.moveTo(84, 58); x.lineTo(96, 76); x.lineTo(108, 58); x.fill(); x.stroke(); x.fillRect(86, 52, 20, 8);
      x.fillStyle = '#3a2a18'; x.font = '900 32px Nunito, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Miauw!', 96, 33); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      bub = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, fog: false })); bub.scale.set(1.25, 0.52, 1); bub.position.y = 1.0; bub.renderOrder = 12; g.add(bub); }
    return bub;
  }
  function meow(vol) { bubble().visible = true; bubT = 1.4; [[640, 0.1], [820, 0.16], [700, 0.14], [560, 0.2]].forEach(([f, d], i) => setTimeout(() => deps.beep(f, d, 'triangle', vol), i * 75)); }

  let mode = null, home = null, bolts = 0, bubT = 0, meowT = 0, t = 0, to = null, spd = 0, last = null; // mode: 'sit' | 'run' | 'carry'
  const { clear } = groundOf(deps.solids);
  function flee() { // the free line that takes her furthest from Eddy and keeps her in the circle; nowhere to go: she stays put
    const p = g.position, away = Math.atan2(p.x - player.position.x, p.z - player.position.z); let best = null, bs = -1e9;
    for (let i = 0; i < 14; i++) for (const d of [12, 8, 5]) { const a = away + (i - 6.5) * 0.36, x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d;
      if (Math.hypot(x - home.x, z - home.z) > home.r - 2 || !clear(p.x, p.z, x, z)) continue; const sc = Math.hypot(x - player.position.x, z - player.position.z) + Math.random() * 3; if (sc > bs) { bs = sc; best = { x, z }; } break; }
    if (!best) return false; bolts++; to = best; mode = 'run'; pose(true); g.rotation.y = Math.atan2(best.x - p.x, best.z - p.z); deps.beep(900, 0.09, 'sawtooth', 0.025); setTimeout(() => deps.beep(1250, 0.12, 'sawtooth', 0.02), 70); return true;
  }
  function place(cat, x, z, circle) { dress(cat); if (g.parent !== scene) scene.add(g); g.scale.setScalar(1.3); g.position.set(x, 0, z); g.rotation.set(0, Math.random() * 6, 0); home = circle; bolts = 0; meowT = 0.5; last = null; spd = 0; mode = 'sit'; pose(false); if (bub) bub.visible = false; g.visible = true; }
  function carry() { mode = 'carry'; pose(false); player.add(g); g.scale.setScalar(1.05); g.position.set(-0.27, 1.42, -0.02); g.rotation.set(0, 0.25, 0); meow(0.05); }
  function hide() { mode = null; g.visible = false; if (g.parent !== scene) scene.add(g); }
  function update(dt, quiet) { // quiet: talk, a card, a raid: she waits
    if (!mode || dt <= 0) return; t += dt; const P = player.position;
    if (bubT > 0 && (bubT -= dt) <= 0 && bub) bub.visible = false;
    M.tail.rotation.set(mode === 'run' ? -1.0 : -0.5, 0, Math.sin(t * (mode === 'run' ? 9 : 1.8)) * 0.35);
    if (last) { const v = Math.hypot(P.x - last.x, P.z - last.z) / dt; spd += ((v > 15 ? 0 : v) - spd) * Math.min(1, dt * 10); } last = { x: P.x, z: P.z };
    if (mode === 'carry') { M.head.rotation.y = Math.sin(t * 0.7) * 0.6; return; }
    const p = g.position, d = Math.hypot(P.x - p.x, P.z - p.z);
    if (mode === 'run') { const dx = to.x - p.x, dz = to.z - p.z, r = Math.hypot(dx, dz), st = Math.min(r, V * dt), s = Math.sin(t * 26) * 0.9; if (r > 1e-3) { p.x += dx / r * st; p.z += dz / r * st; } p.y = Math.abs(Math.sin(t * 13)) * 0.06; M.fl.rotation.x = s; M.bl.rotation.x = -s;
      if (r - st < 0.05) { p.y = 0; mode = 'sit'; pose(false); g.rotation.y = Math.atan2(P.x - p.x, P.z - p.z); meowT = 0.8; if (deps.landed) deps.landed(bolts >= BOLTS); } return; }
    const a = Math.atan2(P.x - p.x, P.z - p.z) - g.rotation.y, w = Math.atan2(Math.sin(a), Math.cos(a)); M.head.rotation.y += ((d < 14 ? Math.max(-1.2, Math.min(1.2, w)) : Math.sin(t * 0.5) * 0.5) - M.head.rotation.y) * Math.min(1, dt * 5); // she keeps an eye on him
    if (quiet) return;
    if (d < 26 && (meowT -= dt) <= 0) { meowT = 3.5 + Math.random() * 2; meow(Math.max(0.012, 0.055 * (1 - d / 30))); }
    if (d < SCARE && spd > RUNS && bolts < BOLTS) flee();
  }
  return { place, carry, hide, update, pos: g.position, group: g, get mode() { return mode; }, get bolts() { return bolts; } };
}
