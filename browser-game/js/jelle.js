// Jelle haalt zijn auto op (Tristan 2026-12-19: "reintroduce the Jelle ramming the door out of the car sequence in the garage when he
// picks up his car there ... He crashes the driver side door of his silver car inspired by a Saab 95 that he is picking up").
// Plays once, the first time Eddy is in Tryshtahn's werkplaats (state.dealer.jelle, saved): Jelle, a slightly hapless Amsterdammer,
// collects his silver Svea 950 (made up: a late-90s Swedish saloon, long sloping nose, tall glasshouse, the rear side window kinked up
// into the C-pillar; no real name or badge), reverses out with the driver door still open, the door catches the pier of the roll door
// and comes off. He parks it back in for a new door and takes the tram (the car waits there until Eddy leaves the building). About 25 s; E, Esc, a tap or the SKIP button ends it. The car, Jelle and the bits only exist during the scene: their
// geometry is freed after (the paint and the car kit are shared, js/vehicles.js, so those stay).
// d: THREE, scene, state, player, dialogue, toast, beep, save, makePerson(look, scale), animate(p, dt, v), makeCar(opts),
//    tryshtahn (the person), inside() (Eddy in the building), home() (Tryshtahn back behind his desk), done() / setDone(), canStart(), inWP(p), busy()
import { hex01 } from './characters.js';

export const SVEA = { n: 'Svea 950', W: 1.8, r: 0.13, wr: 0.32, tum: 0.12, lights: 'rect',
  body: [[-2.42, 0.32], [2.42, 0.32], [2.47, 0.66], [1.0, 0.95], [0.22, 1.46], [-1.02, 1.48], [-1.92, 1.06], [-2.45, 0.99]],
  glass: [[0.92, 1.0], [0.24, 1.4], [-1.0, 1.42], [-1.68, 1.13], [-1.5, 1.02]], // the last two: the hockey-stick kick up into the C-pillar
  d: { ws: [3, 4], rw: [6, 5], hood: [2, 3], boot: [7, 6], grille: 'slats', gw: 0.86, gh: 0.13 } };
// Jelle: lanky, a mop of dirty-blond hair, round glasses, two days of stubble, an olive rain parka over an orange hoodie, jeans, white trainers
export const LOOK_JELLE = { tex: 512, skin: hex01(0xf2cdb0), hair: hex01(0xc4a064), hs: 'big', glasses: 1, stubble: 1, calm: 0.4, smile: 1, body: 'slim', B: { nowatch: true },
  tee: 0, jacket: hex01(0x5c6a3e), shirt: hex01(0xe8732a), pants: hex01(0x34466a), shoes: hex01(0xece8de) };

const CAR0 = { x: 73.3, z: -10.9 }; // nose in, between the AFLEVEREN box and the lift; the open door clears the werkplaats wall (x 70.9)
const PIER = { x1: 71.6, z: -6.68 }; // the inside face of the brick pier west of the roll door (js/tryshtahn.js ROLL, facade + DZ)
const HINGE = { x: 0.95, z: -0.93 }, DL = 1.3, OPEN = -1.13; // the driver door (left, -z in the car's frame), hinged at the A-pillar
const DROP = { x: 71.45, z: -8.25 }; // where the door ends up

export function createJelle(d) {
  const { THREE, scene, state, player } = d;
  let S = null;
  const camP = new THREE.Vector3(), camL = new THREE.Vector3(), tP = new THREE.Vector3(), tL = new THREE.Vector3(), tip = new THREE.Vector3();
  const skipBtn = document.createElement('button'); skipBtn.textContent = 'SKIP ▸';
  skipBtn.style.cssText = 'position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:60;display:none;padding:6px 16px;border-radius:12px;border:2px solid #f2b632;background:rgba(28,42,90,.9);color:#fbf3dc;font:900 15px Arial Black,Arial,sans-serif;letter-spacing:1px;cursor:pointer';
  skipBtn.addEventListener('click', (e) => { e.stopPropagation(); skip(); }); document.body.appendChild(skipBtn);
  const face = (p, x, z) => { p.rotation.y = Math.atan2(x - p.position.x, z - p.position.z); };
  const toCar = (lx, lz) => { const c = Math.cos(S.yaw), s = Math.sin(S.yaw); return { x: S.car.position.x + lx * c + lz * s, z: S.car.position.z - lx * s + lz * c }; }; // car frame -> world

  function build() {
    const car = d.makeCar({ profile: SVEA, paint: 0x9ea8b4, rand: () => 0.5, plate: 'JL-950-K' }); scene.add(car);
    const pm = car.userData.paint, own = []; // own: materials made here (freed after)
    const dark = new THREE.MeshStandardMaterial({ color: 0x1e1e22, roughness: 0.8 }), glass = new THREE.MeshStandardMaterial({ color: 0x223038, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.4 }), chrome = new THREE.MeshStandardMaterial({ color: 0xd8dce2, roughness: 0.2, metalness: 0.9 });
    own.push(dark, glass, chrome);
    const B = (w, h, dd, m, x, y, z, par) => { const me = new THREE.Mesh(new THREE.BoxGeometry(w, h, dd), m); me.position.set(x, y, z); me.castShadow = true; par.add(me); return me; };
    B(DL - 0.08, 1.02, 0.02, dark, HINGE.x - DL / 2, 0.9, HINGE.z - 0.02, car); // the hole the door leaves: the dark cabin, a seat back in it
    B(0.14, 0.5, 0.02, new THREE.MeshStandardMaterial({ color: 0x5a4a3a, roughness: 0.9 }), HINGE.x - DL * 0.72, 1.0, HINGE.z - 0.035, car); own.push(car.children[car.children.length - 1].material);
    const door = new THREE.Group(); door.position.set(HINGE.x, 0, HINGE.z - 0.04); door.rotation.y = OPEN; car.add(door);
    B(DL, 0.62, 0.07, pm, -DL / 2, 0.68, 0, door); B(DL * 0.8, 0.04, 0.06, dark, -DL * 0.56, 1.39, 0, door); B(0.05, 0.42, 0.06, dark, -DL * 0.95, 1.19, 0, door); B(DL * 0.76, 0.38, 0.03, glass, -DL * 0.56, 1.19, 0, door); // the window frame, thin, and its glass B(0.16, 0.035, 0.09, chrome, -DL * 0.8, 0.9, -0.03, door);
    const jelle = d.makePerson(LOOK_JELLE, 1.02); scene.add(jelle);
    const bitGeo = new THREE.BoxGeometry(0.045, 0.045, 0.045), spark = new THREE.MeshBasicMaterial({ color: 0xffc040 }), debris = new THREE.BoxGeometry(0.12, 0.03, 0.08); own.push(spark);
    return { car, door, jelle, own, bitGeo, spark, debris, bits: [] };
  }
  function play() {
    if (S) return false;
    d.setDone(); // once, even if the game stops halfway
    S = { ...build(), ph: 'talk1', t: 0, pt: 0, yaw: Math.PI / 2, v: 0, ang: OPEN, held: false, shake: 0, cut: true };
    S.car.position.set(CAR0.x, 0, CAR0.z); S.car.rotation.y = S.yaw;
    S.jelle.position.set(71.95, 0.03, -11.25); face(S.jelle, 74.9, -12.3);
    d.tryshtahn.position.set(74.95, 0.03, -12.35); face(d.tryshtahn, 71.95, -11.25);
    player.position.set(76.6, player.position.y, -11.0); player.rotation.y = Math.atan2(73.3 - 76.6, -11.2 + 11.0);
    skipBtn.style.display = 'block';
    d.dialogue([
      ['Tryshtahn', 'Jelle! My brother! Here she is. Fresh from the werkplaats, like new. Better than new: new was 1998, and look what happened to 1998.'],
      ['Jelle', 'Ja, nee, top. Super. And the... the rattle? In the back? Like a spoon in a drawer?'],
      ['Tryshtahn', 'Gone. Smeerkees took the rattle out personally. Here, the keys. Svea 950, the last honest car in Europe. Mind the roll door, it is narrow.'],
      ['Eddy Jr.', '(The roll door is six metres wide.)'],
      ['Jelle', 'Narrow, ja. Bedankt! Doei! Ik ben al weg!'],
    ], () => go('getin'));
    return true;
  }
  function go(ph) { if (!S) return; S.ph = ph; S.pt = 0; S.held = ph !== 'talk1' && ph !== 'talk2' && ph !== 'leave'; if (S.held) state.inDialogue = true; } // the drive bits hold Eddy like a line on screen does; E/Esc/tap then ends the scene
  function rip() {
    S.door.updateMatrixWorld(true); scene.attach(S.door); S.ripAt = S.t;
    S.q0 = S.door.quaternion.clone(); S.p0 = S.door.position.clone();
    S.q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 2.6, 0, 'YXZ'));
    const c = new THREE.Vector3(-DL / 2, 0.89, 0).applyQuaternion(S.q1); S.p1 = new THREE.Vector3(DROP.x, 0.04, DROP.z).sub(c).setY(0.04 - c.y);
    sparks(tip, 16); d.beep(170, 0.3, 'square', 0.08); d.beep(90, 0.45, 'sawtooth', 0.06); S.shake = 0.45;
  }
  function sparks(at, n) { for (let i = 0; i < n; i++) { const m = new THREE.Mesh(S.bitGeo, S.spark); m.position.copy(at); scene.add(m); S.bits.push({ m, v: new THREE.Vector3((Math.random() - 0.3) * 3, 1 + Math.random() * 2.5, (Math.random() - 0.5) * 3), life: 0.4 + Math.random() * 0.4 }); }
    for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(S.debris, i % 2 ? S.car.userData.paint : S.own[0]); m.position.copy(at); m.castShadow = true; scene.add(m); S.bits.push({ m, v: new THREE.Vector3((Math.random() - 0.5) * 2, 1 + Math.random(), (Math.random() - 0.6) * 2), life: Infinity, spin: Math.random() * 8 }); } }
  function bitsStep(dt) {
    for (let i = S.bits.length - 1; i >= 0; i--) { const b = S.bits[i]; b.life -= dt; if (b.life <= 0) { scene.remove(b.m); S.bits.splice(i, 1); continue; }
      if (b.m.position.y > 0.02 || b.v.y > 0) { b.v.y -= 9.8 * dt; b.m.position.addScaledVector(b.v, dt); if (b.spin) b.m.rotation.x += b.spin * dt; if (b.m.position.y < 0.02) { b.m.position.y = 0.02; b.v.set(0, 0, 0); } } }
  }
  function drive(dt, curv) { S.yaw += S.v * curv * dt; S.car.position.x += S.v * Math.cos(S.yaw) * dt; S.car.position.z -= S.v * Math.sin(S.yaw) * dt; S.car.rotation.y = S.yaw; }
  function walk(p, x, z, dt, sp = 1.3) { const dx = x - p.position.x, dz = z - p.position.z, l = Math.hypot(dx, dz); if (l < 0.05) { d.animate(p, dt, 0); return true; } const s = Math.min(l, sp * dt); p.position.x += dx / l * s; p.position.z += dz / l * s; p.rotation.y = Math.atan2(dx, dz); d.animate(p, dt, sp); return false; }

  function update(dt) {
    if (!S) { if (!d.done() && d.inWP(player.position) && d.canStart()) play(); return; }
    S.t += dt; S.pt += dt;
    if (S.held && !state.inDialogue) return skip(); // E, Esc or a tap moved "the line" on
    if (d.busy()) return finish();
    bitsStep(dt);
    if (S.ph !== 'out' && S.ph !== 'back' && S.ph !== 'leave' && S.jelle.visible) d.animate(S.jelle, dt, 0);
    if (S.ph === 'getin') { if (S.pt > 0.6 && S.jelle.visible) { S.jelle.visible = false; d.beep(60, 0.5, 'sawtooth', 0.05); } else if (S.jelle.visible) face(S.jelle, 72.6, -11.0); if (S.pt > 1.6) go('rev'); }
    else if (S.ph === 'rev') {
      S.v = S.ripAt === undefined ? Math.max(-2.4, S.v - 1.6 * dt) : Math.min(0, S.v + 5 * dt); drive(dt, 0);
      if (S.ripAt === undefined) { S.car.updateMatrixWorld(true); tip.set(-DL + 0.05, 0.75, 0); S.door.localToWorld(tip);
        if (S.bend === undefined && tip.z > PIER.z && tip.x < PIER.x1) { S.bend = 0; d.beep(240, 0.12, 'square', 0.07); }
        if (S.bend !== undefined) { S.bend += dt; S.door.rotation.y = OPEN - Math.min(1, S.bend / 0.2) * 1.55; if (S.bend > 0.2) rip(); } }
      if (S.ripAt !== undefined && S.v >= 0 && S.t - S.ripAt > 1.1) { go('out'); const at = toCar(0.25, -1.4); S.jelle.position.set(at.x, 0.03, at.z); S.jelle.visible = true; }
    } else if (S.ph === 'out') { if (walk(S.jelle, 71.95, -7.15, dt, 1.1)) { face(S.jelle, DROP.x, DROP.z); if (S.pt > 2.2) talk2(); } }
    else if (S.ph === 'back') { const at = toCar(0.25, -1.4); if (walk(S.jelle, at.x, at.z, dt, 1.6) && S.jelle.visible) { S.jelle.visible = false; d.beep(60, 0.4, 'sawtooth', 0.05); S.pt = 0; S.ph = 'in'; } }
    else if (S.ph === 'in') { // back in, slowly, nose first (the street stays out of it: no traffic to drive through)
      const left = S.car.position.z - CAR0.z; S.v = left > 0.05 ? Math.min(1.2, left * 1.2 + 0.15) : 0; drive(dt, 0);
      if (!S.v && S.pt > 1) { go('leave'); d.home(); state.inDialogue = false; skipBtn.style.display = 'none'; const at = toCar(0.25, -1.4); S.jelle.position.set(at.x, 0.03, at.z); S.jelle.visible = true; S.wp = 0;
        d.toast('JELLE', 'The Svea 950 waits in the werkplaats for a new driver door. Fitting on Tuesday. Which Tuesday, Smeerkees decides.', 4); } }
    else if (S.ph === 'leave') { const W = [[71.95, -7.6], [72.4, -4.2], [64, -4.0]][S.wp]; if (W && walk(S.jelle, W[0], W[1], dt, 1.3)) S.wp++; if (!W || S.pt > 14) S.jelle.visible = false; } // out of the roll door and off to the tram, west along the pavement
    if (S.ph === 'leave' && !d.inside()) return finish(); // the car and the door go once Eddy is out of the building
    if (S) shot(dt);
  }
  function talk2() {
    S.ph = 'talk2'; S.held = false; face(d.tryshtahn, S.jelle.position.x, S.jelle.position.z);
    d.dialogue([
      ['Jelle', '...'],
      ['Jelle', 'Ehm. Tryshtahn? The door is... on the floor. Is that normal? For a Svea?'],
      ['Tryshtahn', '...That is aftersales, Jelle. Smeerkees!'],
      ['Smeerkees', '(from aftersales) A door is extra. Hinges are extra-extra. Fitting on Tuesday. Which Tuesday, Smeerkees decides.'],
      ['Eddy Jr.', 'You could close the door before you drive, Jelle. Just a tip.'],
      ['Jelle', 'Close it? Then how do I wave? ...Fine. Tuesday. I take the tram. The tram has doors. Usually.'],
      ['Tryshtahn', 'Park her back in, Jelle. Slowly. With your eyes open. ...And Eddy: you saw nothing. Like new, I said. I never said like closed.'],
    ], () => go('back'));
  }
  // the camera: the handover from inside the roll door, the crash from the back of the werkplaats, the drive-off from the pavement
  function shot(dt) {
    const ph = S.ph;
    if (ph === 'talk1' || ph === 'getin') { tP.set(77.4, 2.5, -7.3); tL.set(73.2, 1.0, -11.6); }
    else if (ph === 'rev' || ph === 'out' || ph === 'talk2' || ph === 'back' || ph === 'in') { if (S.cutB !== 1) { S.cutB = 1; S.cut = true; } tP.set(76.5, 2.9, -11.2); tL.set(72.0, 0.9, -7.0); }
    if (S.cut) { S.cut = false; camP.copy(tP); camL.copy(tL); } else { const k = Math.min(1, dt * 2.5); camP.lerp(tP, k); camL.lerp(tL, k); }
    if (S.ripAt !== undefined && S.door.parent === scene) { const k = Math.min(1, (S.t - S.ripAt) / 0.6); S.door.position.lerpVectors(S.p0, S.p1, k); S.door.position.y += Math.sin(k * Math.PI) * 0.5; S.door.quaternion.slerpQuaternions(S.q0, S.q1, k); if (k >= 1 && !S.landed) { S.landed = true; d.beep(130, 0.35, 'square', 0.07); d.beep(70, 0.5, 'triangle', 0.08); tip.set(DROP.x, 0.1, DROP.z); sparks(tip, 8); S.shake = 0.3; } }
    if (S.shake > 0) S.shake -= dt;
  }
  let dbg = null; // test: a fixed camera for screenshots (S.jelle.look([x,y,z],[x,y,z]))
  function cam() {
    if (!S || S.ph === 'leave') return null; if (dbg) return dbg;
    const k = Math.max(0, S.shake) * 0.25; return { pos: k ? tP.copy(camP).add({ x: (Math.random() - 0.5) * k, y: (Math.random() - 0.5) * k, z: 0 }) : camP, look: camL };
  }
  function skip() {
    if (!S) return;
    if (state.inDialogue && !S.held) d.dialogue([], null); // close the line on screen (its done callback is ours, and dropped)
    finish(); d.toast('JELLE', 'Jelle reversed his Svea 950 out with the driver door open. The door stayed behind at the roll door. Fitting on Tuesday, says Smeerkees.', 4);
  }
  function finish() {
    if (!S) return;
    if (S.held) state.inDialogue = false;
    const gone = new Set(), mats = new Set(S.own);
    for (const o of [S.car, S.door, ...S.bits.map((b) => b.m)]) { o.parent && o.parent.remove(o); o.traverse((m) => { if (m.geometry) gone.add(m.geometry); }); }
    scene.remove(S.jelle); gone.add(S.bitGeo); gone.add(S.debris);
    for (const g of gone) g.dispose(); for (const m of mats) m.dispose(); // (the paint and the car kit's atlas are shared with every other car)
    skipBtn.style.display = 'none'; S = null; d.home(); d.save();
  }
  return { update, cam, play, skip, look: (p, l) => { dbg = p ? { pos: new THREE.Vector3(...p), look: new THREE.Vector3(...l) } : null; }, active: () => !!S, get S() { return S; } };
}
