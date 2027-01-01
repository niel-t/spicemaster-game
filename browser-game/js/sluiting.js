// Sluitingstijd (2027-01-01, "if Eddy is there late until closing he sees the stand owners walk to their cars with trash bags full of money"):
// at six De Bazaar shuts. All day every register was empty; now everybody who has one comes out of the tent with trash bags, crosses the zebra to P0,
// stuffs them in a boot that sinks a little further each time, and drives home. Notes flutter out behind them. Ask what is in the bag and you hear
// anything but money, and a note you hand back "cannot be mine". Who still owes Eddy for a grill can be caught here with the bag in his hands.
// Hadj Mustafa comes last, with the key and one left shoe. state.bazaar.dicht = the day it was seen; after that the hall is shut until morning.
import { finishNow } from './characters.js';

export const CLOSE = 18, LATE = 18.5; // who arrives up to half past still sees them go
const E = 'Eddy Jr.', DOORX = 57.5, AISLE = 15.5, EXIT = 19, SPEED = 2.1;
// id, how the bags are carried, the word in passing, and the whole explanation
const CAST = [
  ['truus', ['drag', 'right'], 'Old bread. For the ducks!', 'Old bread, schat. For the ducks.', 'Two bags?', 'Big ducks.'],
  ['bilal', ['right'], 'All declared!', 'Today\'s takings. Counted, written down, and there is a receipt on the bag.', 'Really?', 'I am the only one here who sleeps at night.'],
  ['naima', ['left', 'right'], 'Shoe boxes.', 'Empty shoe boxes.', 'They look heavy.', 'They are very well made.'],
  ['leyla', ['back'], 'Fabric.', 'Offcuts. Small ones. All the same size, with a number on them.', 'And a portrait?', 'It is a pattern, Eddy.'],
  ['orhan', ['left', 'right'], 'Aprons, for the wash.', 'Aprons. They go in the wash.', 'You are going to wash that?', 'Of course not! I mean: yes. Of course.'],
  ['radj', ['back', 'right'], 'Leaves. From the garden.', 'Leaves. From my garden.', 'You live on the third floor, Radj.', 'It is a very tall tree.'],
  ['khadija', ['right'], 'Laurel leaves.', 'Laurel leaves, for the soup.', 'I sell laurel. It does not rustle like that.', 'Then you sell the wrong laurel.'],
  ['fatma', ['left'], 'Careful, glass!', 'Broken glass, from the workshop. Do you hear it tinkle?', 'No.', 'Then I packed it well.'],
  ['farid', ['left', 'right'], 'Chickpeas.', 'Chickpeas. They rustle because they are dry.', 'There is a fifty sticking out.', 'That is the recipe.'],
  ['younes', ['back'], 'One game.', 'It is a game. Just one. A very long one.', 'In a trash bag?', 'It is without the box.'],
  ['imran', ['right'], 'Old chargers.', 'Old chargers. Everybody has a bag like this at home.', 'True, actually.', 'You see? Good evening.'],
  ['ibrahim', ['right'], 'Tea.', 'Tea. Exactly two thousand four hundred and ten grams.', 'You weighed it?', 'I weigh everything. Please do not lift it.'],
  ['hamdi', ['drag', 'back', 'left'], 'Empty! A desert!', 'Sand, habibi! You know my register. A desert! I have to empty it every evening.', 'Three bags of sand.', 'It was a windy day.'],
  ['mustafa', [], 'One left shoe. Somebody hopped home.', 'One left shoe. Somebody went home hopping. Tomorrow he comes back, and I will have it.', 'No trash bag for you?', 'I have the key. That is heavy enough.'],
];
export const BAGS = CAST.reduce((n, c) => n + c[1].length, 0);

// c: { w, t, g, IN, kit, hosts: [{ p, h }], folk: { id: { owner } }, cars: [{ g, x, z }], crowd: [groups], B }
export function createSluiting(c) {
  const { w, t, g, IN, kit, B } = c, { THREE, low } = w, O = t.O;
  let phase = 0, T = 0, next = 0, people = [], cars = [], told = false, hold = null, drops = 0, picked = 0, denied = false, shutY = 4.4, wantY = 4.4;
  // the roller shutter, and what keeps Eddy out while it is down
  const KS = kit(); for (let i = 0; i < 11; i++) KS.box(7, 0.38, 0.1, i % 2 ? 0x8e949c : 0xa2a8b0, 0, 0.2 + i * 0.4, 0); KS.box(7, 0.12, 0.16, 0x4a4e56, 0, 0.06, 0);
  const shutter = KS.build(); shutter.visible = false; shutter.position.set(DOORX, 4.4, -13); g.add(shutter);
  const block = w.solid(O.x + 53, O.x + 62, O.z - 13.2, O.z - 8);
  const gate = (shut) => { block.off = !shut; }; gate(false);
  // one trash bag, drawn once: knotted, full, and not closed well enough
  const KB = kit(), ball = new THREE.SphereGeometry(1, 9, 7), cone = new THREE.ConeGeometry(1, 1, 7); KB.geo(ball, 0x24262c, 0, 0, 0, 0, 0, 0, 0.3, 0.33, 0.27); KB.geo(ball, 0x2e3038, 0.07, -0.1, 0.05, 0, 0, 0, 0.27, 0.24, 0.26); KB.geo(cone, 0x24262c, 0, 0.35, 0, 0, 0, 0, 0.13, 0.2, 0.13); KB.geo(cone, 0x3a3c46, 0, 0.48, 0, Math.PI, 0, 0, 0.1, 0.12, 0.1);
  for (let i = 0; i < 7; i++) { const a = i * 0.9; KB.box(0.17, 0.01, 0.09, [0x7ac070, 0xf0b83a, 0xe88a5a][i % 3], Math.cos(a) * 0.1, 0.38 + (i % 3) * 0.05, Math.sin(a) * 0.1, a, 0.5, 0.7); }
  const bag0 = KB.build(); bag0.castShadow = !low;
  // the notes that get away
  const N = low ? 12 : 24, notes = [], NM = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.34, 0.17), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), N), D = new THREE.Object3D(); NM.frustumCulled = false; NM.visible = false; g.add(NM);
  for (let i = 0; i < N; i++) { notes.push({ on: false, x: 0, y: 0, z: 0, a: 0, vx: 0, vz: 0 }); NM.setColorAt(i, new THREE.Color([0x7ac070, 0xf0b83a, 0xe88a5a][i % 3])); }
  const paint = () => { notes.forEach((n, i) => { D.position.set(n.x, n.on ? n.y : -50, n.z); D.rotation.set(n.y > 0.07 ? Math.sin(n.a * 3) * 1.1 : -Math.PI / 2, n.y > 0.07 ? n.a : 0, n.y > 0.07 ? 0 : n.a); D.updateMatrix(); NM.setMatrixAt(i, D.matrix); }); NM.instanceMatrix.needsUpdate = true; };
  const drop = (x, z) => { const n = notes[drops % N]; if (n.on) return; drops++; Object.assign(n, { on: true, x, y: 0.9, z, a: Math.random() * 6, vx: Math.random() - 0.3, vz: Math.random() - 0.5 }); };

  const figure = (id) => { const h = c.hosts.find((q) => q.h.id === id); return h ? h.p : c.folk[id] && c.folk[id].owner; }, nameOf = (id) => { const h = c.hosts.find((q) => q.h.id === id); return h ? h.h.who : B.who(id); };
  for (const q of c.cars) { const u = q.g.userData, s = u.solid; q.ry = q.g.rotation.y; if (s) { Object.assign(s, { minx: O.x + q.x - u.width / 2, maxx: O.x + q.x + u.width / 2, minz: O.z + q.z - u.half, maxz: O.z + q.z + u.half }); } }
  const crowd = (on) => { for (const m of c.crowd) m.visible = on; };

  function open() { // morning: everybody and everything back in its place
    for (const q of people) { const { p } = q; for (const b of q.bags) p.remove(b); p.userData.arms.forEach((a) => a.rotation.set(0, 0, 0)); IN.add(p); p.position.copy(q.p0); p.rotation.y = q.r0; }
    for (const k of cars) { k.q.g.position.set(O.x + k.q.x, 0, O.z + k.q.z); k.q.g.rotation.set(0, k.q.ry, 0); k.q.g.visible = true; k.q.g.userData.away = false; if (k.q.g.userData.solid) k.q.g.userData.solid.off = false; }
    people = []; cars = []; phase = 0; told = false; hold = null; shutter.visible = false; NM.visible = false; gate(false); crowd(true);
  }
  function takeCars() { // the cars that still stand where they stood: a borrowed one stays borrowed
    cars = c.cars.filter((q) => q.g.visible && Math.hypot(q.g.position.x - O.x - q.x, q.g.position.z - O.z - q.z) < 0.5).sort((a, b) => a.x - b.x).slice(0, 7).map((q) => ({ q, st: 'wait', bags: 0, v: 0, leg: 0 }));
    for (const k of cars) k.q.g.userData.away = true;
  }
  function shut() { open(); takeCars(); for (const k of cars) { k.q.g.visible = false; gone(k); k.st = 'gone'; } phase = 2; crowd(false); gate(true); shutter.visible = true; shutY = wantY = 0; shutter.position.y = 0; }
  const gone = (k) => { const s = k.q.g.userData.solid; if (s) s.off = true; };
  function enter() { const h = B.hour(); if (B.pre() || h < CLOSE) return open(); if (h >= LATE || B.S().dicht === B.day()) { shut(); setTimeout(() => w.toast('DE BAZAAR · DICHT', 'The shutter is down and P0 is empty. Open again tomorrow morning, until six.', 4.5), 700); return; } open(); }

  function start() {
    phase = 0.5; const inside = t.indoor();
    const go = () => {
      B.S().dicht = B.day(); B.S().bags = (B.S().bags | 0) + 1; B.save(); B.route(null); crowd(false); gate(true); shutter.visible = true; shutY = wantY = 2.35; shutter.position.y = shutY; takeCars(); T = 0; next = 0; picked = 0; denied = false; drops = 0; for (const n of notes) n.on = false; NM.visible = true;
      people = CAST.map(([id, how, word], i) => { const p = figure(id); if (!p) return null; const q = { id, i, p, word, bags: how.map((m) => { const b = bag0.clone(); b.userData.m = m; return b; }), p0: p.position.clone(), r0: p.rotation.y, car: cars.length ? cars[Math.min(cars.length - 1, Math.floor(i * cars.length / CAST.length))] : null, st: 'in', leg: 0, drop: 1 + (i % 3), side: ((i * 7) % 5 - 2) * 0.35 }; p.visible = false; return q; }).filter(Boolean);
      if (inside) { B.place(O.x + 63.6, O.z - 7.6); w.player.rotation.y = -2; }
      phase = 1;
    };
    if (inside) B.fade(go, { hold: 300, card: { kicker: 'Zes uur', title: 'De Bazaar sluit', sub: '"Everybody out please! No, Eddy, you too."', theme: 'bazaar' } }); else go();
    setTimeout(() => w.toast('SIX O\'CLOCK', 'De Bazaar closes. Here they come, the people with the <b>empty registers</b>.', 5), inside ? 1900 : 300);
  }
  // ---- one owner: out of the tent, over the zebra, along the aisle of P0 to the boot, and in
  const way = (q) => { const k = q.car && q.car.q, s = k ? (k.z < AISLE ? 1 : -1) : 1; return k ? [[DOORX + q.side, -6.6], [DOORX + q.side, 7.4], [DOORX - 3 + q.side, AISLE + q.side], [k.x + 0.2 * (q.i % 2 ? 1 : -1), k.z + s * (k.g.userData.half + 0.55)]] : [[DOORX + q.side, 7.4], [-20, 5.2]]; };
  function out(q) {
    const { p } = q; finishNow(p); g.add(p); p.position.set(DOORX + q.side, 0, -12.6); p.rotation.y = 0; p.visible = true; q.way = way(q); q.leg = 0; q.st = 'walk'; const A = p.userData.arms;
    for (const b of q.bags) { const m = b.userData.m; p.add(b); b.position.set(...(m === 'right' ? [-0.43, 0.5, 0.05] : m === 'left' ? [0.43, 0.5, 0.05] : m === 'back' ? [0.14, 1.12, -0.36] : [-0.25, 0.3, -0.85])); b.rotation.set(m === 'drag' ? 1 : 0, q.i, m === 'back' ? 0.3 : 0); A[m === 'back' ? 1 : 0].rotation.x = m === 'back' ? -1.9 : 0.06; if (m === 'left') A[1].rotation.x = A[1].rotation.x || 0.06; }
    if (q.id === 'mustafa') { q.st = 'lock'; q.t = 3; p.position.z = -8.6; p.rotation.y = Math.PI; wantY = 0; rattle(); }
    setTimeout(() => { if (phase === 1 && q.st !== 'gone' && near(p, 17)) B.say(p, q.word); }, q.id === 'mustafa' ? 3600 : 2600);
  }
  const near = (p, r) => Math.hypot(p.position.x + O.x - w.player.position.x, p.position.z + O.z - w.player.position.z) < r, rattle = () => { for (let i = 0; i < 9; i++) setTimeout(() => w.beep(95 + (i % 2) * 30, 0.05, 'square', 0.02), i * 210); };
  function step(q, dt) {
    const { p } = q; if (q.st === 'in' || q.st === 'gone') return;
    if (hold === q) { if (w.busy()) { const P = w.player.position; p.rotation.y = Math.atan2(P.x - O.x - p.position.x, P.z - O.z - p.position.z); w.animate(p, 0, dt); return; } hold = null; }
    if (q.st === 'lock') { q.t -= dt; w.animate(p, 0, dt); if (q.t < 0) q.st = 'walk'; return; }
    if (q.st === 'load') { q.t -= dt; w.animate(p, 0, dt); const b = q.bags[q.bags.length - 1]; if (q.t < 0) { if (b) { p.remove(b); q.bags.pop(); q.car.bags++; q.t = 0.7; if (near(p, 20)) w.beep(70, 0.12, 'triangle', 0.05); } else { q.st = 'gone'; p.visible = false; q.car.in = (q.car.in | 0) + 1; if (near(p, 20)) w.beep(150, 0.05, 'square', 0.03); } } return; }
    const a = q.way[q.leg], dx = a[0] - p.position.x, dz = a[1] - p.position.z, l = Math.hypot(dx, dz), v = SPEED * (q.bags.length > 2 ? 0.85 : 1);
    if (l < 0.25) { q.leg++; if (q.leg >= q.way.length) { if (!q.car) { q.st = 'gone'; p.visible = false; return; } q.st = 'load'; q.t = 0.5; p.rotation.y = q.car.q.z < AISLE ? Math.PI : 0; } return; }
    let mx = dx / l, mz = dz / l; const ex = w.player.position.x - O.x - p.position.x, ez = w.player.position.z - O.z - p.position.z, e = Math.hypot(ex, ez); if (e < 1.1 && ex * mx + ez * mz > 0) { const s = ex * mz - ez * mx > 0 ? -1 : 1; mx = mx * 0.5 + s * dz / l; mz = mz * 0.5 - s * dx / l; } // round Eddy
    p.position.x += mx * v * dt; p.position.z += mz * v * dt; const r = Math.atan2(mx, mz), y = p.rotation.y; p.rotation.y = y + Math.atan2(Math.sin(r - y), Math.cos(r - y)) * Math.min(1, dt * 8); w.animate(p, v, dt);
    for (const b of q.bags) b.rotation.z = (b.userData.m === 'back' ? 0.3 : 0) + Math.sin(T * 7 + q.i) * 0.09;
    if (q.bags.length && (q.drop -= dt) < 0) { q.drop = 4 + (q.i % 4); drop(p.position.x, p.position.z - 0.2); }
  }
  // ---- one car: back out, turn, and by the gap in the kerb to the Montageweg and the A5. One at a time, and never over Eddy
  function drive(k, dt) {
    const G = k.q.g, half = G.userData.half; G.position.y += (-0.025 * k.bags - G.position.y) * Math.min(1, dt * 4); G.rotation.z += (0.014 * k.bags - G.rotation.z) * Math.min(1, dt * 4);
    if (k.st === 'wait') { const mine = people.filter((q) => q.car === k); if (mine.length && mine.every((q) => q.st === 'gone') && !cars.some((o) => o !== k && o.st === 'go' && o.leg < 1)) { k.st = 'go'; k.leg = -2; k.h = G.rotation.y; k.goal = k.q.x > EXIT ? Math.PI : 0; k.back = 0; gone(k); } return; }
    if (k.st !== 'go') return;
    const P = w.player.position, dir = k.leg < 0 ? -1 : 1, fx = Math.cos(k.h) * dir, fz = -Math.sin(k.h) * dir, px = P.x - G.position.x, pz = P.z - G.position.z, ahead = px * fx + pz * fz, wide = Math.abs(px * fz - pz * fx), stop = ahead > 0 && ahead < half + 3.4 && wide < 1.6;
    if (stop && !k.honk && k.v > 0.5) { k.honk = 3; w.beep(390, 0.25, 'square', 0.04); } k.honk = Math.max(0, (k.honk || 0) - dt);
    const top = stop ? 0 : k.leg < 0 ? 2.4 : k.leg < 2 ? 5 : 11; k.v += Math.max(-9 * dt, Math.min(3 * dt, top - k.v)); const d = k.v * dt; G.position.x += fx * d; G.position.z += fz * d; k.back += d;
    const turn = (to, rate) => { const e = Math.atan2(Math.sin(to - k.h), Math.cos(to - k.h)), m = rate * d; k.h += Math.max(-m, Math.min(m, e)); return Math.abs(e); };
    if (k.leg === -2) { if (k.back > 1.6) k.leg = -1; } else if (k.leg === -1) { if (turn(k.goal, 1 / 3.6) < 0.04) { k.leg = 0; k.v = 0; } } else {
      const L = [[EXIT, AISLE], [EXIT, 2], [8, -1.9], [c.XG + 4, -1.9]], a = L[k.leg], ax = O.x + a[0] - G.position.x, az = O.z + a[1] - G.position.z; turn(Math.atan2(-az, ax), 1 / 3); if (Math.hypot(ax, az) < (k.leg === 3 ? 2 : 3.4)) { k.leg++; if (k.leg > 3) { k.st = 'gone'; G.visible = false; } } }
    G.rotation.y = k.h;
  }
  const carrier = () => { let b = null, m = 2.3; if (phase !== 1) return null; for (const q of people) if (q.st === 'walk' || q.st === 'load') { const d = Math.hypot(q.p.position.x + O.x - w.player.position.x, q.p.position.z + O.z - w.player.position.z) - (B.debt(q.id) ? 0.9 : 0); /* who owes Eddy first */ if (d < m) { m = d; b = q; } } return b; };
  const V0 = new THREE.Vector3();
  w.addInteract({ pos: () => { const q = carrier(); return q ? V0.set(q.p.position.x + O.x, 0, q.p.position.z + O.z) : V0.set(0, 0, -1e6); }, r: 2.3, enabled: () => phase === 1 && w.hereTown() === t && !w.busy() && !w.riding() && !!carrier(), label: () => { const q = carrier(); return q ? `${nameOf(q.id)}${q.bags.length ? ` · ${q.bags.length > 1 ? 'the trash bags' : 'the trash bag'}` : ''}` : ''; }, act: () => talk(carrier()) });
  function talk(q) {
    if (!q) return; hold = q; const who = nameOf(q.id), [, how, , a, b, e] = CAST.find((x) => x[0] === q.id), d = B.debt(q.id);
    if (!how.length || !q.bags.length) return w.dialogue([[who, a], [E, b], [who, e]]);
    const opts = [['What is in the bag?', () => w.dialogue([[who, a], [E, b], [who, e]])]];
    if (d) opts.push([`The grill: ${B.fmt(d.w)}`, () => w.dialogue([[E, `"${who}. About that grill. ${B.fmt(d.w)}. And do not say the register is empty."`], [who, 'But it IS empty! Look inside!'], [E, '"I believe you. I am looking at the bag."'], [who, '... Not so loud. Here. Here! And you never saw this bag.']], () => B.settle(q.id))]);
    if (picked) opts.push(['You dropped this', () => { denied = true; w.dialogue([[E, '"This fell out of your bag."'], [who, 'A note? Out of MY bag? Impossible. I have no money. Ask anybody.'], [E, '"So I can keep it?"'], [who, 'How can I give away what is not mine? Good evening, Eddy.']]); }]);
    opts.push(['Drive safely', () => {}]);
    w.choice(who, `"Eddy! Still here?" <i>${q.bags.length > 1 ? 'The bags go' : 'The bag goes'} behind the back.</i>`, opts.map((o) => o[0]), (i) => opts[i][1](), opts.length - 1);
  }
  function tick(dt) {
    const h = B.hour(); t.wideCam = phase === 1 ? [17.5, 11.5] : null;
    if (phase === 0) { if (B.pre()) return; if (!told && h >= 17.5 && h < CLOSE) { told = true; w.toast('OMROEP', '"Dear visitors, De Bazaar closes in half an hour. Registers may now be empty officially."', 4.5); } if (h >= CLOSE && !B.rondje.on() && !w.busy()) start(); return; }
    if (shutY !== wantY) { shutY = wantY < shutY ? Math.max(wantY, shutY - dt * 1.2) : wantY; shutter.position.y = shutY; }
    if (phase === 2 && h < CLOSE) return open(); // a new morning
    if (phase !== 1) return; T += dt;
    if (next < people.length && T > (people[next].id === 'mustafa' ? next * 1.9 + 3 : next * 1.9)) out(people[next++]);
    for (const q of people) step(q, dt); for (const k of cars) drive(k, dt);
    const P = w.player.position; for (const n of notes) { if (!n.on) continue; n.a += dt * (n.y > 0.07 ? 2.5 : 0); if (n.y > 0.05) { n.y = Math.max(0.05, n.y - dt * 0.55); n.x += (n.vx + Math.sin(n.a * 2) * 0.6) * dt; n.z += n.vz * dt; } else if (!w.riding() && Math.hypot(n.x + O.x - P.x, n.z + O.z - P.z) < 0.75) { n.on = false; n.x = 0; picked++; w.addMoney(5); w.beep(1180, 0.05, 'triangle', 0.04); if (picked === 1) w.toast('W 5', 'It fell out of a trash bag. You could ask whose it is.', 3.5); } }
    paint();
    if (next >= people.length && people.every((q) => q.st === 'gone') && cars.every((k) => k.st === 'gone' || (k.st === 'wait' && !people.some((q) => q.car === k)))) { phase = 2; B.save(); w.toast('DE BAZAAR · DICHT', `${BAGS} trash bags in ${cars.length || 'no'} cars, and not one register with money in it.${denied ? ' And what lies on the road belongs to nobody.' : ''}`, 6); }
  }
  // waiting for it: the bench beside the tent
  w.addInteract({ pos: () => new THREE.Vector3(O.x + 64.6, 0, O.z - 9.2), r: 1.9, enabled: () => phase === 0 && !B.pre() && !B.rondje.on() && B.hour() < CLOSE && B.canWait() && w.hereTown() === t && !w.busy() && !w.riding(), label: () => 'Bench · wait for closing time (18:00)', act: () => w.choice(E, '"Farid\'s tea, a broodje, and six o\'clock comes by itself. I have always wondered where all those empty registers go at night."', ['Sit until closing time', 'Not now'], (i) => { if (i) return; B.fade(() => { B.waitUntil(CLOSE); }, { hold: 500, card: { kicker: 'Beverkaas', title: 'Zes uur', sub: 'Two glasses of tea later', theme: 'bazaar' } }); }, 1) });
  return { enter, tick, phase: () => phase, state: () => ({ phase, T, hour: B.hour(), people: people.map((q) => [q.id, q.st, +q.p.position.x.toFixed(1), +q.p.position.z.toFixed(1), q.bags.length]), cars: cars.map((k) => [k.st, k.leg, k.bags, +(k.q.g.position.x - O.x).toFixed(1), +(k.q.g.position.z - O.z).toFixed(1)]), notes: notes.filter((n) => n.on).length, picked }) };
}
