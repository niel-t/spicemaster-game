// De Kroon van Kaasland, part 2: the final count on the Dam. After the fourth Zondag (js/kroon.js count()) the notary reads the
// result out on a little stage in front of the Paleis op de Damp, and the crown goes on Eddy's head or on Kemal's. About 40 s with
// every line read, any key or tap moves a line on, SKIP ends it. Then the final count card opens as before (kroon.show()).
// Its own small set far from every street: the palace (js/landmarks.js), a stage, a crowd. Nothing of the town has to load for it,
// Eddy himself stays where he is (a double stands on the stage), and the set's own geometry is freed afterwards.
// deps: THREE, scene, state, kit(), low, sign(lines, bg, fg, w, h) -> texture, lam(o), makePerson(look), eddy() (his double), passerBy(seed),
//   animate(p, v, dt), dialogue(lines, done), beep, say(p, t, col), go(fn, o) (js/transit.js), snapCam(), hud(on), daylight(on)
import { mk } from './buurtfolk.js';
import { build as buildLandmark } from './landmarks.js';
import { crownMesh, crownHead } from './kroonding.js';
import { DIST } from './kroon.js';
import { finishNow } from './characters.js';

const O = { x: -2600, z: 2600 };
export const LOOK_KEMAL = mk({ skin: 0xd8a880, hair: 0x1a1210, hs: 'slick', stache: 1, body: 'fat', jacket: 0x5a2468, shirt: 0x5a2468, under: 0xffd24a, pants: 0x2a1430, shoes: 0xf2efe6, chain: 1, watch: 1, v: 1.6, calm: 0.5 });
const LOOK_GERRIT = mk({ skin: 0xe4b896, hair: 0xe8e4d8, hs: 'normal', glasses: 1, body: 'stocky', jacket: 0x46544e, shirt: 0x46544e, under: 0xc8a040, pants: 0x2e2a26, v: 1.8, calm: 1, smile: 0 }); // the gold waistcoat, under a coat that never dried
const LOOK_NOTARIS = mk({ fem: 1, skin: 0xf0c8a8, hair: 0xb8b4ac, hs: 'big', glasses: 1, body: 'slim', jacket: 0x2a2c3a, shirt: 0x2a2c3a, under: 0xf4f2ec, pants: 0x1a1c24, skirt: 0x1a1c24, calm: 1, smile: 0 });
const SHOT = { // [from, look at], in the set's own metres; each one drifts a little
  wide: [[-7, 5.4, 36], [0.4, 3.4, 10]], stage: [[-1.6, 2.7, 23.4], [0, 1.75, 15]], note: [[0.5, 2.25, 18.6], [0, 1.9, 15]], kemal: [[0.6, 2.3, 18.3], [1.95, 1.95, 15]],
  eddy: [[-0.6, 2.3, 18.3], [-1.95, 1.95, 15]], crowd: [[-3.9, 3.5, 13.7], [0.6, 1.5, 21]], gerrit: [[1.9, 2.3, 18.1], [3.1, 1.9, 14.7]] };

export function createKroonDam(deps) {
  const { THREE, scene, state } = deps;
  let S = null;
  const v = (a) => new THREE.Vector3(O.x + a[0], a[1], O.z + a[2]), pos = new THREE.Vector3(), look = new THREE.Vector3();
  const btn = document.createElement('button'); btn.textContent = 'SKIP ▸'; btn.id = 'damSkip';
  btn.style.cssText = 'position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:60;display:none;min-height:44px;padding:6px 18px;border-radius:12px;border:2px solid #f2b632;background:rgba(28,42,90,.9);color:#fbf3dc;font:900 15px Arial Black,Arial,sans-serif;letter-spacing:1px;cursor:pointer';
  btn.addEventListener('click', (e) => { e.stopPropagation(); end(); }); document.body.appendChild(btn);
  { const st = document.createElement('style'); st.textContent = 'body.cine .hud, body.cine #aeroMoney, body.cine #objTog, body.cine #smeMini, body.cine #padHints { visibility: hidden !important; }'; document.head.appendChild(st); }

  function set(E) {
    const g = new THREE.Group(), low = deps.low; scene.add(g);
    const K = deps.kit(), PUR = 0x5a2468, GOLD = 0xffd24a, B = (w, h, d, c, x, y, z, r = 0) => K.box(w, h, d, c, O.x + x, y, O.z + z, r);
    B(150, 0.1, 110, 0x8a8074, 0, -0.05, 18); for (let x = -36; x <= 36; x += low ? 6 : 3) B(0.07, 0.02, 60, 0x7a7066, x, 0.005, 30); for (let z = 2; z <= 58; z += low ? 6 : 3) B(74, 0.02, 0.07, 0x7a7066, 0, 0.006, z); // the plein
    B(9.4, 0.6, 4.4, 0x6a4a2e, 0, 0.3, 14.6); B(9.6, 0.08, 4.6, 0x8a6a44, 0, 0.62, 14.6); B(9.5, 0.42, 0.05, PUR, 0, 0.36, 16.92); for (let x = -4.4; x <= 4.5; x += 1.1) B(0.5, 0.22, 0.03, GOLD, x, 0.5, 16.96); // the stage and its skirt
    for (const s of [-1, 1]) { B(0.12, 4.2, 0.12, 0x3a3a40, s * 4.6, 2.1, 13); B(0.34, 0.34, 0.34, GOLD, s * 4.6, 4.3, 13); for (let i = 0; i < 3; i++) B(0.08, 0.95, 0.08, 0xd8b040, s * (1.9 + i * 2.1), 0.48, 18.1); B(4.2, 0.07, 0.07, 0x8a1c2c, s * 4, 0.86, 18.1); }
    const wall = (x, z, w, h, c, dir) => { B(w, h, 8, c, x, h / 2, z - dir * 4); B(w + 0.3, 0.5, 8.3, 0xe8e0cc, x, h, z - dir * 4); for (let fx = -w / 2 + 1.4; fx < w / 2 - 0.8; fx += low ? 3 : 2) for (let y = 1.7; y < h - 1; y += 2.7) { B(1.15, 1.75, 0.1, 0xf0eadc, x + fx, y, z + dir * 0.02); B(0.9, 1.5, 0.1, 0x24303c, x + fx, y, z + dir * 0.06); } };
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) wall(s * (24.5 + k * 9.2), 6 - k * 1.5, 9, 9 + k * 1.3, [0x8a3e2c, 0x6a2e22, 0xb07a50][k], 1); // houses either side of the palace
    for (let k = -4; k <= 4; k++) wall(k * 9.4, 56, 9.2, 10 + ((k * 7 + 40) % 5), [0x7a4a34, 0x9c4c34, 0xc8b48a, 0x5a3a30, 0xa86a48][(k + 40) % 5], -1); // and across the plein, behind the crowd
    B(0.62, 1.0, 0.62, 0xd8ccb0, 0, 1.16, 15.2); B(0.74, 0.08, 0.74, 0xb8aa8c, 0, 1.68, 15.2); B(0.56, 0.12, 0.56, 0x8a1c2c, 0, 1.78, 15.2); // the plinth and the cushion
    const m = K.build(); m.receiveShadow = true; g.add(m);
    buildLandmark('paleis', { THREE, kit: deps.kit, x: O.x, z: O.z, low, add: (q) => g.add(q), sign: (lines, w, h, x, y, z, bg, fg, ry) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), deps.lam({ map: deps.sign(lines, bg, fg, w, h) })); q.position.set(x, y, z); q.rotation.y = ry || 0; g.add(q); return q; } });
    const bt = deps.sign([['DE KROON VAN KAASLAND', 54]], '#5a2468', '#ffd24a', 9, 0.9), ban = new THREE.Mesh(new THREE.PlaneGeometry(9, 0.9), deps.lam({ map: bt })); ban.position.set(O.x, 4.05, O.z + 13.1); g.add(ban);
    // who is there
    const put = (p, x, z, ry, y = 0.66) => { if (p.parent) p.parent.remove(p); g.add(p); p.position.set(O.x + x, y, O.z + z); p.rotation.y = ry; return p; };
    const eddy = put(deps.eddy(), -1.95, 15, 0.25), kemal = put(deps.makePerson(LOOK_KEMAL), 1.95, 15, -0.25), gerrit = put(deps.makePerson(LOOK_GERRIT), 3.15, 14.5, -0.35), note = put(deps.makePerson(LOOK_NOTARIS), 0, 14.4, 0);
    const crowd = []; { const n = low ? 9 : 20; for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * 15, row = i % 2; const p = put(deps.passerBy(300 + i * 7), a + ((i * 37) % 10) * 0.05, 19.6 + row * 1.5 + ((i * 53) % 10) * 0.07, Math.PI - a * 0.05, 0); p.userData.hop = (i * 0.61) % 1; crowd.push(p); } }
    const crown = crownMesh(THREE, 0.42); crown.position.set(O.x, 1.84, O.z + 15.2); g.add(crown);
    return { g, eddy, kemal, gerrit, note, crowd, crown };
  }
  // the lines: [shot, who, text] | { shot, fx, t }
  function script(E) {
    const names = E.names, all = names.length ? names.slice(0, -1).join(', ') + (names.length > 1 ? ' and ' : '') + names[names.length - 1] : 'no district at all';
    const head = [['wide', 'Notaris Zoethout', 'Order on the Damp, please. Four weeks, five districts, one crown. I counted every receipt. Twice.'.replace('five', E.of === 5 ? 'five' : 'four')]];
    return E.won ? [...head,
      ['kemal', 'Kemal', 'Read it out, mevrouw. The flyers are printed. The cake is ordered. It says "Kemal".'],
      ['note', 'Notaris Zoethout', `Eddy & Zn. holds ${E.held} of ${E.of}: ${all}. Three is enough. The crown stays in Kaasland.`],
      { shot: 'stage', fx: 'crown', t: 3.4 }, { shot: 'crowd', fx: 'cheer', t: 2.6 },
      ['kemal', 'Kemal', 'I want a recount.'],
      ['note', 'Notaris Zoethout', 'That was the recount.'],
      ['gerrit', 'Oom Gerrit', '(dripping) Your father never wore a crown, jongen.'],
      ['eddy', 'Eddy Jr.', 'He never needed one, oom. ...It is a bit tight. Does it come in a large?'],
    ] : [...head,
      ['kemal', 'Kemal', 'Read it out slowly, mevrouw. My mother is filming.'],
      ['note', 'Notaris Zoethout', `Eddy & Zn. holds ${E.held} of ${E.of}: ${all}. Three were needed. The crown goes to Zaandam.`],
      { shot: 'stage', fx: 'crown', t: 3.4 }, { shot: 'crowd', fx: 'boo', t: 2.2 },
      ['kemal', 'Kemal', 'One king, jongen. It says so on my van. Now it also says so on my head.'],
      ['gerrit', 'Oom Gerrit', '(dripping) I told him where your customers live. I never told him how they like their shoarma.'],
      ['eddy', 'Eddy Jr.', 'Enjoy it, Kemal. I still have every joint I had. And four weeks is not that long.'],
    ];
  }
  function play(end0, then) {
    if (S) return false; const E = { ...end0, names: DIST.filter((d) => end0.s[d.id] > 50).map((d) => d.name) };
    S = { E, then, wait: true, t: 0 }; state.inDialogue = true; if (deps.hud) deps.hud(false);
    deps.go(() => { if (deps.daylight) deps.daylight(true); Object.assign(S, set(E), { wait: false, beats: script(E), i: -1, bits: null }); aim('wide', true); const Q = [S.eddy, S.kemal, S.gerrit, S.note, ...S.crowd]; return new Promise((ok) => { const w = () => { const t = performance.now(); while (Q.length && performance.now() - t < 30) finishNow(Q.shift()); if (Q.length) setTimeout(w, 0); else ok(); }; w(); }); /* the crowd is dressed before the fade lifts, a few at a time */ }, { label: 'De Damp', theme: 'room' }).then(() => { if (S && !S.over) { btn.style.display = 'block'; next(); } });
    return true;
  }
  function aim(shot, cut) { const q = SHOT[shot]; S.from = v(q[0]); S.at = v(q[1]); if (shot === 'crowd' && !S.E.won) { S.from.x = 2 * O.x - S.from.x; S.at.x = 2 * O.x - S.at.x; } /* past the winner's shoulder */ S.sh = 0; S.shot = shot; if (cut) { pos.copy(S.from); look.copy(S.at); } }
  function next() {
    if (!S || S.over) return; const b = S.beats[++S.i]; if (!b) return end();
    if (Array.isArray(b)) { aim(b[0], true); S.fx = null; S.who = b[1]; deps.dialogue([[b[1], b[2]]], next); return; }
    aim(b.shot, true); S.fx = b; S.ft = 0; S.who = null; state.inDialogue = true;
    if (b.fx === 'cheer' || b.fx === 'boo') { S.mood = b.fx; if (b.fx === 'cheer') [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => deps.beep(f, 0.2, 'triangle', 0.05), i * 130)); else [300, 250, 200].forEach((f, i) => setTimeout(() => deps.beep(f, 0.3, 'triangle', 0.05), i * 200)); confetti();
      S.crowd.filter((p, i) => i % 5 === 1).forEach((p, i) => deps.say(p, (b.fx === 'cheer' ? ['EDDY!', 'Koning Eddy!', 'Shoarma voor iedereen!', 'Hoera!'] : ['Boeh!', 'Nou ja, gratis paprika...', 'Volgende keer, Eddy!', 'Boeh!'])[i % 4], b.fx === 'cheer' ? '#b8780a' : '#5a2468')); }
  }
  function confetti() { // one instanced mesh, falling squares: orange and gold for Eddy, purple for Kemal
    const n = deps.low ? 60 : 180, geo = new THREE.PlaneGeometry(0.09, 0.13), mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), im = new THREE.InstancedMesh(geo, mat, n), col = new THREE.Color(), C = S.E.won ? [0xff7a1a, 0xffd24a, 0xf2efe6] : [0x5a2468, 0xffd24a, 0x8a4a9c];
    im.frustumCulled = false; for (let i = 0; i < n; i++) im.setColorAt(i, col.setHex(C[i % 3])); S.g.add(im);
    S.bits = { im, p: Array.from({ length: n }, () => ({ x: (Math.random() - 0.5) * 13, y: 4 + Math.random() * 6, z: 13 + Math.random() * 10, v: 0.9 + Math.random() * 0.8, a: Math.random() * 6, w: 2 + Math.random() * 5 })) };
  }
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), EU = new THREE.Euler(), ONE = new THREE.Vector3(1, 1, 1), VP = new THREE.Vector3(), H = new THREE.Vector3();
  function update(dt) {
    if (!S || S.wait) return; S.t += dt; S.sh += dt;
    const k = 1 - Math.exp(-S.sh * 0.12); pos.lerpVectors(S.from, S.at, k * 0.22); look.copy(S.at); // a slow push in
    for (const p of [S.eddy, S.kemal, S.gerrit, S.note]) deps.animate(p, 0, dt);
    const up = S.mood === 'cheer'; for (const p of S.crowd) { deps.animate(p, 0, dt); const h = up ? Math.max(0, Math.sin((S.t * 1.7 + p.userData.hop) * Math.PI * 2)) : 0; p.position.y = h * 0.16; if (up && p.userData.arms) p.userData.arms[1].rotation.x = -2.75 + Math.sin(S.t * 6 + p.userData.hop * 9) * 0.2; /* the left fist, never still: js/characters.js takes an arm back that stops moving, and a raised right one is a Maboota swing */ }
    { const w = S.E.won ? S.eddy : S.kemal, l = S.E.won ? S.kemal : S.eddy; if (up || S.mood) { if (w.userData.arms) w.userData.arms[1].rotation.x = -2.7 + Math.sin(S.t * 5) * 0.15; l.rotation.y += (Math.sign(w.position.x - l.position.x) * 0.55 - l.rotation.y) * Math.min(1, dt * 2); } }
    if (S.bits) { const B = S.bits; B.p.forEach((b, i) => { b.y -= b.v * dt; b.a += b.w * dt; if (b.y < 0.03) b.y = 8; VP.set(O.x + b.x + Math.sin(b.a * 0.5) * 0.3, b.y, O.z + b.z); B.im.setMatrixAt(i, M4.compose(VP, Q.setFromEuler(EU.set(b.a, b.a * 0.7, 0)), ONE)); }); B.im.instanceMatrix.needsUpdate = true; }
    const f = S.fx; if (!f) return; S.ft += dt;
    if (f.fx === 'crown' && !S.worn) { // the crown rises off its cushion and lands on the winner
      const w = S.E.won ? S.eddy : S.kemal; w.userData.head.getWorldPosition(H); H.y += 0.265; const u = Math.min(1, Math.max(0, (S.ft - 0.5) / 1.9)), e = u * u * (3 - 2 * u);
      S.crown.position.set(O.x + (H.x - O.x) * e, 1.84 + (H.y - 1.84) * e + Math.sin(u * Math.PI) * 0.75, O.z + 15.2 + (H.z - O.z - 15.2) * e); S.crown.rotation.y = (1 - e) * 3; S.crown.scale.setScalar(0.42 - 0.12 * e);
      if (u >= 1) { S.worn = true; S.crown.visible = false; S.hat = crownHead(THREE, w); deps.beep(880, 0.25, 'triangle', 0.06); deps.beep(1320, 0.4, 'triangle', 0.04); }
    }
    if (S.ft > f.t) { S.fx = null; next(); } else if (!state.inDialogue) { state.inDialogue = true; if (S.ft > 0.4) S.ft = Math.max(S.ft, f.t - 0.05); if (f.fx === 'crown' && !S.worn) S.ft = Math.min(f.t - 0.5, 2.6); } // a key moves this on too, but never past the crown
  }
  function end() { // the last line, or SKIP
    if (!S || S.over || S.wait) return; S.over = true; btn.style.display = 'none'; const s = S; s.fx = null; deps.dialogue([], null); state.inDialogue = true;
    deps.go(() => {
      if (s.hat && s.hat.parent) s.hat.parent.remove(s.hat); if (s.bits) { s.bits.im.material.dispose(); s.bits.im.dispose(); }
      const folk = new Set([s.eddy, s.kemal, s.gerrit, s.note, ...s.crowd]); for (const c of s.g.children) if (!folk.has(c) && c !== s.crown && c.geometry) c.geometry.dispose(); // the kits' and signs' own geometry (materials and figures are shared with the street's)
      scene.remove(s.g); S = null; if (deps.daylight) deps.daylight(false); if (deps.hud) deps.hud(true); if (deps.snapCam) deps.snapCam();
    }, { label: 'Kaasland', theme: 'room' }).then(() => { state.inDialogue = false; if (s.then) s.then(); });
  }
  return { play, update, end, active: () => !!S, on: () => !!S && !S.wait, cam: () => (S && !S.wait ? { pos, look } : null), get S() { return S; }, aim: (q) => aim(q, true), O };
}
