// Mo's halte (2027-01-01, Tristan: "the yellow marker where you set destination and can opt for fast travel: make it more subtle and blend into the
// game, think of a nice mechanic there"). It was a yellow patch on the road that opened a menu. Now it is a place: a stretch of kerb with a worn white
// line round it, a small blue sign, and Nico, the chauffeur Garage Mo sends (js/snelreis.js), on his folding chair. He puts up a hand when the
// Oofmobiel comes by. Stop, and he walks to the window and asks where to: Eddy drives, or Nico does. Drive on and nothing happens.
// There is a halte on the way out of every quarter (js/wijk.js) and at the end of the kade (js/main.js); there is one Nico, at whichever is nearest.
export const NAME = "Nico, Mo's chauffeur";
const HEY = ['Eddy! Lift?', 'Where to, boss?', 'I am free! I am always free.', 'Key is warm, Eddy!'], BYE = ['Next time, then.', 'Mind the flitser!', 'And I had just stood up.'];
const LOOK = { head: { skin: 0xd8a488, hair: '#b8b4ac', brow: '#8a8478', hairLine: 78, sideLine: 116, backLine: 150, mouth: 'laugh', iris: '#3a4a5a' }, ballcap: 0x1c2436, front: '#2a3a5a', shirt: 0x2a3a5a, pants: 0x2c2c34, shoes: 0x1a1a1a, belly: 0.7, skin: 0xd8a488, scale: 0.97 };
const SEE = 110, WAVE = 34, WALK = 2.6, LONGEST = 2.2; // m: he is there; he puts his hand up; m/s to the window; s: the longest he keeps Eddy waiting

export function createHalte({ THREE, scene, lam, signTex, makePerson, animate, say, player, van, busy, quiet }) {
  const spots = []; let nico = null, cur = null, ph = 'wait', t = 0, hey = false, line = 0, away = 0;
  // o: x, z the middle of the bay; dir: which way the traffic in it drives (+1 east, -1 west); len, w: the bay; kerb: how far from its middle he sits; on: whether it is open
  function place(parent, o) {
    const g = new THREE.Group(), { x, z, dir } = o, len = o.len || 11, w = o.w || 3, side = dir, k = o.kerb || 5, P = [], put = (a0, a1, b0, b1) => P.push(a0, 0, b0, a0, 0, b1, a1, 0, b1, a0, 0, b0, a1, 0, b1, a1, 0, b0);
    for (let a = -len / 2; a < len / 2 - 0.3; a += 1.6) put(a, a + 0.9, -side * w / 2 - 0.06, -side * w / 2 + 0.06); // dashes along the lane
    for (const e of [-1, 1]) put(e * len / 2 - 0.06, e * len / 2 + 0.06, -w / 2, w / 2); // and a line across at both ends
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.computeVertexNormals();
    const ln = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xf4f2ec, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide })); ln.position.y = 0.045; g.add(ln);
    const steel = lam({ color: 0x8a8e94 }), cloth = lam({ color: 0x2f5a46 }), box = (a, b, c, m, px, py, pz, rz = 0) => { const q = new THREE.Mesh(new THREE.BoxGeometry(a, b, c), m); q.position.set(px, py, pz); q.rotation.z = rz; q.castShadow = true; g.add(q); return q; };
    const sx = dir * (len / 2 - 0.5), sz = side * k; // the sign at the front of the bay, read by who comes driving up
    box(0.07, 2.5, 0.07, steel, sx, 1.25, sz);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.72), lam({ map: signTex([{ t: "MO'S", size: 74 }, { t: 'HALTE', size: 52 }, { t: 'rij zelf of rij mee', size: 24 }], '#14499a', '#ffffff', 256, 256) })); face.position.set(sx - dir * 0.05, 2.2, sz); face.rotation.y = -dir * Math.PI / 2 - 0.17; g.add(face); box(0.03, 0.74, 0.74, steel, sx - dir * 0.03, 2.2, sz).rotation.y = -0.17; // (turned a little to the road)
    const cx = sx - dir * 1.7, cz = sz + side * 0.25; box(0.46, 0.04, 0.46, cloth, cx, 0.45, cz); box(0.46, 0.5, 0.04, cloth, cx, 0.72, cz + side * 0.23); for (const e of [-1, 1]) for (const f of [-1, 1]) box(0.03, 0.46, 0.03, steel, cx + e * 0.2, 0.22, cz + f * 0.2); // the folding chair
    box(0.11, 0.28, 0.11, lam({ color: 0xa83a2a }), cx - dir * 0.45, 0.14, cz); // his thermos
    g.position.set(x, 0, z); parent.add(g);
    spots.push({ g, x, z, dir, len, w, on: o.on, hx: x + cx - dir * 0.75, hz: z + cz, side }); return g;
  }
  const shown = (s) => { if (s.on && !s.on()) return false; let q = s.g; while (q) { if (!q.visible) return false; if (q.isScene) return true; q = q.parent; } return false; };
  const face = (x, z, dt) => { const a = Math.atan2(x - nico.position.x, z - nico.position.z), d = Math.atan2(Math.sin(a - nico.rotation.y), Math.cos(a - nico.rotation.y)); nico.rotation.y += d * Math.min(1, dt * 7); };
  const to = (x, z, dt) => { const dx = x - nico.position.x, dz = z - nico.position.z, d = Math.hypot(dx, dz); if (d < 0.12) return 0; const s = Math.min(d, WALK * dt); nico.position.x += dx / d * s; nico.position.z += dz / d * s; face(x, z, dt); return d; };
  function update(dt) {
    for (let i = spots.length - 1; i >= 0; i--) if (!spots[i].g.parent) spots.splice(i, 1);
    const p = player.position; let best = null, bd = SEE; for (const s of spots) { const d = Math.hypot(s.x - p.x, s.z - p.z); if (d < bd && shown(s)) { bd = d; best = s; } }
    if (away > 0) away -= dt; // (he is at the wheel, or on the tram back)
    if (!best || away > 0) { if (nico) nico.visible = false; cur = null; return; }
    if (!nico) { nico = makePerson({ ...LOOK, lazy: true }); nico.visible = false; scene.add(nico); }
    if (cur !== best) { cur = best; ph = 'wait'; t = 0; hey = false; nico.position.set(cur.hx, 0, cur.hz); nico.rotation.y = cur.side > 0 ? Math.PI : 0; }
    nico.visible = true; const v = van(), on = !!v, al = on ? (v.x - cur.x) * cur.dir : 0, near = on && Math.abs(v.z - cur.z) < 5 && Math.sin(v.h) * cur.dir > 0.3, here = near && Math.abs(al) < cur.len / 2 + 1.5 && Math.abs(v.v) < 1.5 && (ph === 'ask' || !quiet());
    let sp = 0;
    if (here || ph === 'ask') { const d = v ? to(v.x + cur.dir * 0.7, v.z + cur.side * 1.75, dt) : 0; sp = d > 0.12 ? WALK : 0; if (here) { t += dt; if (!sp) face(v.x, v.z, dt); } else { t = 0; ph = 'back'; } if (ph !== 'ask' && here) ph = 'come'; }
    else if (ph !== 'wait') { t = 0; if (to(cur.hx, cur.hz, dt)) sp = WALK; else ph = 'wait'; }
    else { t = 0; face(on && near ? v.x : cur.hx + cur.dir * -3, on && near ? v.z : cur.z, dt); }
    animate(nico, sp, dt);
    if (near && !busy() && ph === 'wait' && al < 2 && al > -WAVE) { const u = nico.userData; if (u.arms && u.arms[1]) u.arms[1].rotation.x = -2.6 + Math.sin(performance.now() * 0.009) * 0.22; if (!hey && al > -26) { hey = true; say(nico, HEY[line++ % HEY.length]); } }
    if (hey && ph === 'wait' && near && al > 6 && Math.abs(v.v) > 4) { hey = 'gone'; if (line % 2) say(nico, BYE[line % BYE.length]); }
    if (!near || al > 20) { if (hey && (!on || Math.abs(al) > 45)) hey = false; }
  }
  // the van stands in the bay and he is at the window (or has had long enough): time for the question
  const ready = () => ph === 'come' && (t > LONGEST || (t > 0.5 && !!nico && !!van() && Math.hypot(nico.position.x - van().x - cur.dir * 0.7, nico.position.z - van().z - cur.side * 1.75) < 0.2));
  const asked = () => { ph = 'ask'; };
  const ride = () => { away = 20; if (nico) nico.visible = false; cur = null; }; // he gets in behind the wheel
  return { place, update, ready, asked, ride, NAME, get spot() { return cur; }, get man() { return nico; }, get phase() { return ph; }, spots };
}
