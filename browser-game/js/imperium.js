// Het imperium op straat (2026-12-06, the game-designer pass: "nothing in the street shows that you're winning").
// Every joint door Eddy walks past now shows whose spice it sells:
//   yours   a queue of customers along the shop window (longer when the client trusts you, shorter in the rain, none
//           when they went back to the Lampas or the place is shut), an Eddy & Zn sticker on the glass and a chalk
//           stoepbord "met kruiden van Eddy & Zn". The queue moves: the front one goes in, someone new walks up.
//           What the queue says as Eddy passes follows the last delivery (good spice, short, missed, flour).
//           [E] at the back of the queue: listen in, once a day it warms the buurt a little.
//   Lampas  a lookout in a black jacket by the door, the blinds down and a tag on the glass.
// Only the doors within ~70 m are dressed; the rest stays hidden. Works for the three buurten next to home (js/roam.js)
// and the joint doors of the district towns (js/wijk.js).
// deps: THREE, scene, player, makePerson(look), animate(p, v, dt), say(person, text, col), addInteract, dialogue,
//       busy(), state, econ, owns(id), retaken(id), joints() -> [{ id, x, z, w, name }], hour(), out() (share of people
//       outdoors, js/kaasweer.js), rep(jointId, d, why), low (phone), logo() -> Promise<Image|null> (the Eddy & Zn badge)
import { mk } from './buurtfolk.js';
import { rivalSpice } from './economy.js';

const Q = (o) => mk({ calm: 0.8, ...o });
const QLOOKS = [
  Q({ skin: 0xf0c8a8, hair: 0x6a4a2a, hs: 'normal', body: 'slim', shirt: 0x3a5a7a, jacket: 0x2a3a4a, pants: 0x3a3a40 }),
  Q({ fem: 1, skin: 0xe8b896, hair: 0x2a1a10, hs: 'long', body: 'slim', shirt: 0xc8503a, pants: 0x2a2a30 }),
  Q({ skin: 0xc8946a, hair: 0x1a1210, hs: 'buzz', stubble: 1, body: 'stocky', shirt: 0xe8e0c8, jacket: 0x4a4a3a, pants: 0x3a3428 }),
  Q({ fem: 1, skin: 0xf2d0b8, hair: 0xe8c860, hs: 'big', body: 'stocky', shirt: 0x5a8a5a, pants: 0x3a3a40, skirt: 0x3a3a40 }),
  Q({ skin: 0xe0b090, hair: 0xb0aaa0, hs: 'normal', stache: 1, body: 'big', shirt: 0xf2a020, jacket: 0xf2a020, pants: 0x2a3a5a }),
  Q({ fem: 1, skin: 0xb8845a, hair: 0x1a1210, hs: 'curly', body: 'slim', shirt: 0xe8c040, jacket: 0x6a3a2a, pants: 0x2a3a5a }),
  Q({ skin: 0xf2c4a8, hair: 0xe8d090, hs: 'long', body: 'slim', shirt: 0x2a2a2a, pants: 0x3a3a40, hat: 'beanie', hatC: 0x2a5a8a }),
  Q({ skin: 0xd8a880, hair: 0x3a2a1e, hs: 'slick', body: 'stocky', shirt: 0xf4f2ec, jacket: 0x1a2a3a, pants: 0x2a2a30, hat: 'ballcap', hatC: 0xd8202a }),
];
const LOOKOUT = Q({ skin: 0xe8b896, hair: 0x2a1a10, hs: 'slick', body: 'stocky', jacket: 0x141418, shirt: 0xd8b040, pants: 0x1a1a1e, chain: 1, calm: 0.4, smile: 0 });
// what the queue mutters as Eddy walks past (Dutch, like the rest of the street chatter)
const SAY = {
  good: ['Sinds de kruiden van Eddy kom ik hier drie keer per week.', 'Die shoarma, jongen. Die kruiden!', 'Beste shoarma van de buurt. Even wachten mag.', 'Ruik je dat? Dat is komijn. Echte.', 'Hé, dat is de zoon van Freddy!'],
  short: ['Gisteren was het op om acht uur. Op!', 'Hopelijk hebben ze vandaag genoeg kruiden.', 'Kleine porties gisteren. Leverancier, zeggen ze.'],
  missed: ['Gisteren geen shoarma. Leverancier liet ze zitten.', 'Als het weer op is ga ik naar de Lampas. Grapje. Misschien.'],
  bad: ['Smaakt een beetje naar meel vandaag.', 'Vroeger was het lekkerder.', 'Zout. Heel veel zout.'],
};
const LOOK_SAY = ['Doorlopen, kruidenjongen.', 'Wat kijk je nou?', 'Dit is Lampas-terrein, maat.', 'Freddy\'s zoontje. Schattig.', 'Nog een stap en ik bel Jan.'];
// (2026-12-27) every gang has its own tag on the glass and its own man at the door; without an entry it stays the Lampas
const TURF = {
  'Noshgey Kariot': { tag: 'NOSHGEY', col: '#3a8a4a', say: ['Habibi, wrong terrace.', 'Je staat in beeld, bro.', 'This is Noshgey, cousin.', 'Freddy\'s zoontje. Cute.'] },
  Abdavissies: { tag: 'ABDAVIS', col: '#2a6aa8', say: ['Haven is dicht, vriend.', 'Wat kijk je nou?', 'Hier lossen wij.', 'Loop door. Het is glad op de kade.'] },
  Paravim: { tag: 'PARAVIM', col: '#c8862a', say: ['The desert is that way.', 'Ras al Gara sees you.', 'Keep walking, spice boy.'] },
  'De Nette Heeren': { tag: 'BESLOTEN', col: '#c8a24a', say: ['Heeft meneer gereserveerd?', 'Dit is een besloten gelegenheid.', 'Leveranciers achterom, graag.', 'Wij kennen uw vader. Van de rekening.', 'Een das is hier verplicht, meneer.'] },
};
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const STEP = 0.82; // between two people in the queue

export function createImperium(deps) {
  const { THREE, scene, player, state } = deps;
  const fronts = new Map(); // key -> dressing
  let tick = 0, sayCd = 0;
  // ---- textures, made once
  const cv = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), c); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const stickerTex = cv(256, 256, (g) => { g.fillStyle = '#7a1712'; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill(); g.fillStyle = '#f4b81a'; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.fill();
    g.fillStyle = '#7a1712'; g.font = '900 30px Arial'; g.textAlign = 'center'; g.fillText('MET KRUIDEN', 128, 70); g.font = '900 46px Arial'; g.fillText('EDDY & ZN', 128, 150); g.font = '700 22px Arial'; g.fillText('sinds 1974', 128, 196); });
  if (deps.logo) deps.logo().then((im) => { if (!im) return; const c = stickerTex.image, g = c.getContext('2d'); g.fillStyle = '#f4b81a'; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.fill(); g.drawImage(im, 78, 22, 100, 100); g.fillStyle = '#7a1712'; g.textAlign = 'center'; g.font = '900 40px Arial'; g.fillText('EDDY & ZN', 128, 168); g.font = '700 21px Arial'; g.fillText('kruiden sinds 1974', 128, 202); stickerTex.needsUpdate = true; }).catch(() => {});
  const boardTex = cv(256, 320, (g) => { g.fillStyle = '#2a2a26'; g.fillRect(0, 0, 256, 320); g.strokeStyle = '#c89a5a'; g.lineWidth = 14; g.strokeRect(7, 7, 242, 306);
    g.fillStyle = '#f4f2ec'; g.textAlign = 'center'; g.font = '700 34px Comic Sans MS, Arial'; g.fillText('VERS!', 128, 62); g.font = '700 30px Comic Sans MS, Arial'; g.fillText('Shoarma', 128, 112); g.font = '22px Comic Sans MS, Arial'; g.fillText('met kruiden van', 128, 160);
    g.fillStyle = '#f4b81a'; g.font = '700 34px Comic Sans MS, Arial'; g.fillText('Eddy & Zn', 128, 204); g.fillStyle = '#e8862c'; g.font = '700 26px Comic Sans MS, Arial'; g.fillText('★★★★★', 128, 252); g.fillStyle = '#f4f2ec'; g.font = '18px Comic Sans MS, Arial'; g.fillText('(zegt de buurt)', 128, 286); });
  const tagTex = (word, col) => cv(256, 128, (g) => { g.clearRect(0, 0, 256, 128); g.save(); g.translate(128, 70); g.rotate(-0.12); g.font = `italic 900 ${word.length > 6 ? 50 : 64}px Impact, Arial`; g.textAlign = 'center'; g.lineWidth = 8; g.strokeStyle = '#141418'; g.strokeText(word, 0, 0); g.fillStyle = col; g.fillText(word, 0, 0); g.restore(); });
  const mats = { sticker: new THREE.MeshBasicMaterial({ map: stickerTex, transparent: true, alphaTest: 0.05 }), board: new THREE.MeshLambertMaterial({ map: boardTex }), frame: new THREE.MeshLambertMaterial({ color: 0x5a3a22 }),
    blind: new THREE.MeshLambertMaterial({ color: 0x3a3836 }), slat: new THREE.MeshLambertMaterial({ color: 0x24221f }), tag: new THREE.MeshBasicMaterial({ map: tagTex('LAMPAS', '#c8202a'), transparent: true, alphaTest: 0.1 }) };
  const tagMat = (gang) => { const T = TURF[gang]; return !T ? mats.tag : mats[gang] || (mats[gang] = new THREE.MeshBasicMaterial({ map: tagTex(T.tag, T.col), transparent: true, alphaTest: 0.1 })); };

  function build(j) {
    const g = new THREE.Group(); g.position.set(j.x, 0, j.z); scene.add(g);
    const F = -0.6, w = j.w || 7, SW = w * 0.9, winX0 = -(SW - 0.6) + 0.95, winX1 = -0.7; // the shop window runs left of the door (js/main.js shopfront: door on the right)
    const winW = Math.min(5, Math.max(1.2, winX1 - winX0));
    // ours: a sticker on the glass and a stoepbord on the pavement
    const ours = new THREE.Group(); g.add(ours);
    const st = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), mats.sticker); st.position.set(winX1 - 0.45, 1.5, (deps.glassZ ? deps.glassZ(j.x + winX1 - 0.45, 1.5, j.z) : F) + 0.03); ours.add(st);
    const bd = new THREE.Group(); bd.position.set(0.95, 0, -0.15); bd.rotation.y = -0.35; ours.add(bd);
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.86, 0.03), s > 0 ? mats.board : mats.frame); p.position.set(0, 0.43, s * 0.12); p.rotation.x = s * 0.16; bd.add(p); }
    { const face = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.78), mats.board); face.position.set(0, 0.44, 0.15); face.rotation.x = 0.16; bd.add(face); const back = face.clone(); back.position.z = -0.15; back.rotation.set(-0.16, Math.PI, 0); bd.add(back); }
    // theirs: blinds down, a tag on the glass
    const lam = new THREE.Group(); g.add(lam);
    { const winC2 = winX1 - winW / 2; const b = new THREE.Mesh(new THREE.PlaneGeometry(winW, 1.75), mats.blind); b.position.set(winC2, 1.42, F + 0.05); lam.add(b);
      for (let y = 0.65; y < 2.3; y += 0.16) { const s = new THREE.Mesh(new THREE.PlaneGeometry(winW, 0.03), mats.slat); s.position.set(winC2, y, F + 0.055); lam.add(s); }
      const t = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.75), tagMat(j.gang)); t.position.set(winC2, 1.25, F + 0.07); lam.add(t); }
    const d = { j, key: j.key, g, ours, lam, q: [], want: 0, look: null, t: 3 + Math.random() * 6, said: 0 };
    deps.addInteract({ pos: () => new THREE.Vector3(j.x - 1.1 - Math.max(0, d.q.filter((p) => p.st === 'line').length - 1) * STEP - 0.6, 0, j.z + 0.5), r: 1.2,
      enabled: () => g.visible && d.mine && d.q.some((p) => p.st === 'line') && !deps.busy(), label: () => `De rij bij ${j.name || 'de zaak'} · luister`, act: () => listen(d) });
    return d;
  }
  function person(d, look) { const p = deps.makePerson(look); p.visible = false; d.g.add(p); return p; }
  // ---- what state the client is in: from the trust and the last day report (js/economy.js)
  function mood(id) {
    const e = deps.econ.ensure(), tr = e.trust && e.trust[id] != null ? e.trust[id] : 60, rep = e.report, row = rep && rep.rows && rep.rows.find((r) => r.id === id || (r.name && deps.nameOf && r.name === deps.nameOf(id)));
    if (e.pause && e.pause[id] > 0) return { k: 'away', tr };
    if (row && /MISSED|No spice/.test(row.note || '')) return { k: 'missed', tr, row };
    if (row && /paid half/.test(row.note || '')) return { k: 'bad', tr, row };
    if (row && /short/.test(row.note || '')) return { k: 'short', tr, row };
    return { k: tr < 35 ? 'bad' : 'good', tr, row };
  }
  function wantQ(d, m) {
    const h = deps.hour(), open = h >= 10.5 && h < 26.5; if (!open || m.k === 'away') return 0;
    let n = m.tr >= 75 ? 4 : m.tr >= 50 ? 3 : m.tr >= 30 ? 2 : 1; if (m.k === 'missed') n = Math.min(n, 1);
    const night = h >= 23 || h < 6 ? 0.6 : (h >= 12 && h < 14) || (h >= 17.5 && h < 20) ? 1.25 : 1; // lunch and dinner rush
    n = Math.round(n * night * (0.45 + 0.55 * (deps.out ? deps.out() : 1)));
    return Math.max(0, Math.min(deps.low ? 2 : 4, n));
  }
  function listen(d) {
    const m = mood(d.j.id), nm = d.j.name || 'the joint', who = pick(['A man in the queue', 'A woman in the queue', 'Somebody in the queue']);
    const tr = m.tr >= 75 ? 'They swear by it here.' : m.tr >= 50 ? 'Most of the street comes here now.' : m.tr >= 30 ? 'People still come. For now.' : `Half the street went ${state.act1 ? 'over' : 'back'} to ${rivalSpice(state)}.`;
    const line = { good: `Since ${nm} switched to Eddy & Zn the shoarma tastes like it did in the old days. ${tr}`, short: `They ran out early yesterday. ${m.row && m.row.want ? `The owner says he wanted ${m.row.want} and got less.` : ''} ${tr}`, missed: `No shoarma at all yesterday! The owner says his kruiden man let him down. ${tr}`, bad: `It tasted of flour last time. The owner says the spice was cheap stuff. ${tr}` }[m.k] || tr;
    const first = !(state.imperium && state.imperium.day === dayNow() && state.imperium.heard && state.imperium.heard[d.j.id]);
    deps.dialogue([[who, line], ['Eddy Jr.', m.k === 'good' ? '(Pa\'s recipe. On a whole street.)' : '(Noted. Mix more. Mix better.)']], () => {
      if (!first) return; if (!state.imperium || state.imperium.day !== dayNow()) state.imperium = { day: dayNow(), heard: {} }; state.imperium.heard[d.j.id] = 1;
      if (m.k === 'good' && deps.rep) deps.rep(d.j.id, 1, `the queue at ${nm} recognised you`);
    });
  }
  const dayNow = () => { const e = deps.econ.ensure(); return e.day | 0; };

  // ---- the queue: slots along the shop window, the front one goes in, a new one walks up from the street
  function slotX(i) { return -1.1 - i * STEP; }
  function stepQueue(d, dt, near) {
    const line = d.q.filter((p) => p.st === 'line' || p.st === 'join');
    d.t -= dt;
    if (d.t <= 0) { d.t = 9 + Math.random() * 14;
      const front = d.q.find((p) => p.st === 'line' && p.slot === 0); if (front && (line.length > d.want || Math.random() < 0.8)) { front.st = 'enter'; }
    }
    // keep the slots filled up to want
    const inLine = d.q.filter((p) => p.st === 'line' || p.st === 'join').sort((a, b) => a.slot - b.slot);
    inLine.forEach((p, i) => { p.slot = i; });
    if (inLine.length < d.want) { const free = d.q.find((p) => p.st === 'off'); if (free) { free.st = 'join'; free.slot = inLine.length; free.o.position.set(slotX(free.slot) - 9 - Math.random() * 4, 0, 1.0 + Math.random() * 0.6); free.o.visible = true; } }
    else if (inLine.length > d.want + 1) { const last = inLine[inLine.length - 1]; last.st = 'leave'; }
    for (const p of d.q) {
      const o = p.o; if (p.st === 'off') continue;
      let tx, tz, v = 1.15;
      if (p.st === 'line' || p.st === 'join') { tx = slotX(p.slot); tz = 0.0; }
      else if (p.st === 'enter') { tx = -0.05; tz = -0.4; v = 0.9; }
      else { tx = slotX(5) - 12; tz = 1.2; } // leave down the street
      const dx = tx - o.position.x, dz = tz - o.position.z, dd = Math.hypot(dx, dz);
      if (dd > 0.06) { const s = Math.min(dd, v * dt); o.position.x += dx / dd * s; o.position.z += dz / dd * s; o.rotation.y = Math.atan2(dx, dz); if (near) deps.animate(o, v, dt); }
      else {
        if (p.st === 'join') p.st = 'line';
        if (p.st === 'line') { const want = Math.PI / 2; o.rotation.y += Math.atan2(Math.sin(want - o.rotation.y), Math.cos(want - o.rotation.y)) * Math.min(1, dt * 5); if (near) deps.animate(o, 0, dt); }
        else if (p.st === 'enter' || p.st === 'leave') { p.st = 'off'; o.visible = false; }
      }
    }
  }
  function update(dt) {
    sayCd -= dt; tick -= dt;
    const P = player.position;
    if (tick <= 0) { tick = 0.5; // which doors to dress, and as what
      const list = deps.joints() || [], seen = new Set();
      for (const j of list) {
        const key = `${j.id}@${Math.round(j.x)},${Math.round(j.z)}`, dist = Math.hypot(j.x - P.x, j.z - P.z); seen.add(key);
        let d = fronts.get(key);
        if (!d && dist < 70) { d = build({ ...j, key }); fronts.set(key, d); }
        if (!d) continue;
        d.g.visible = dist < 90;
        if (!d.g.visible) continue;
        d.mine = deps.owns(j.id) && !deps.retaken(j.id);
        d.ours.visible = d.mine; d.lam.visible = !d.mine;
        if (d.mine) { const m = mood(j.id); d.m = m; d.want = wantQ(d, m); while (d.q.length < Math.max(d.want + 1, d.q.length) && d.q.length < (deps.low ? 3 : 5)) d.q.push({ o: person(d, QLOOKS[((d.q.length * 3 + Math.round(j.x)) % QLOOKS.length + QLOOKS.length) % QLOOKS.length]), st: 'off', slot: 0 }); }
        else { d.want = 0; for (const q of d.q) if (q.st === 'line' || q.st === 'join') q.st = 'leave'; } // the Lampas took it back: the queue walks off
        if (!d.mine && !d.look) { d.look = person(d, LOOKOUT); d.look.position.set(0.9, 0, 0.05); }
        if (d.look) d.look.visible = !d.mine && deps.hour() >= 9 && deps.hour() < 27;
      }
      for (const [k, d] of fronts) if (!seen.has(k)) d.g.visible = false; // another town, or a mission
    }
    for (const d of fronts.values()) {
      if (!d.g.visible) continue;
      const near = Math.hypot(d.j.x - P.x, d.j.z - P.z) < 40;
      stepQueue(d, dt, near);
      if (d.look && d.look.visible) { const dx = P.x - d.j.x - 0.9, dz = P.z - d.j.z - 0.05, dd = Math.hypot(dx, dz); const want = dd < 8 ? Math.atan2(dx, dz) : 0; d.look.rotation.y += Math.atan2(Math.sin(want - d.look.rotation.y), Math.cos(want - d.look.rotation.y)) * Math.min(1, dt * 3); if (near) deps.animate(d.look, 0, dt);
        if (dd < 4 && sayCd <= 0 && !deps.busy()) { sayCd = 9; deps.say(d.look, pick((TURF[d.j.gang] || { say: LOOK_SAY }).say), (TURF[d.j.gang] || { col: '#c8202a' }).col); } }
      if (d.mine && sayCd <= 0 && !deps.busy()) { const p = d.q.find((q) => q.st === 'line' && Math.hypot(d.j.x + q.o.position.x - P.x, d.j.z + q.o.position.z - P.z) < 3); if (p) { sayCd = 10; deps.say(p.o, pick(SAY[d.m && SAY[d.m.k] ? d.m.k : 'good']), d.m && d.m.k === 'good' ? '#5a9a3a' : '#c88a2a'); } }
    }
  }
  return { update, get fronts() { return fronts; }, mood };
}
