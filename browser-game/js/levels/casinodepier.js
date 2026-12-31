// Den Kaas, joint 5: Casino De Pier, at the end of the pier of Kaasveningen. One way in, one way out: the foyer. Behind it one big hall full
// of tables, with a gallery over the sea on either side where a good swing sends a man over the rail. The twist is the Ferris wheel next
// door: its searchlight comes in through the glass roof and goes round the hall. Stand in it and everybody near you looks up.
//   grid 44 x 32: the hall x4-39 z9-21 · galleries x1-2 and x41-42 · foyer x16-27 z23-26 · the pier z28-31
import { HEEREN, HEER_FLOORS, signer } from './heeren.js';
import { glowSprite, STREET_FURN } from './props.js';

const W = 44, H = 32, N = Math.PI, E = Math.PI / 2, Wt = -Math.PI / 2;
const TABLES = [[13, 12], [20, 12], [27, 12], [13, 17], [27, 17], [16, 3], [22, 3]]; // the roulette tables (2 x 2 cells from here)

export default {
  ...HEEREN, id: 'casinodepier', name: 'Casino De Pier', W, H, taskName: 'LEDGER', politie: 90,
  hazard: { ch: '~', text: 'PLONS!', death: 'Over the rail, into the Noordzee.' },
  bel: [[34, 11], [10, 19.5], [25.5, 5.5], [41.5, 20]],
  rooms: [['zaal', 4, 9, 39, 21, 'casino'], ['kassa', 4, 1, 11, 7, 'tapijt'], ['vip', 13, 1, 27, 7, 'tapijt'], ['keuken', 29, 1, 39, 7, 'tiles'], ['garderobe', 9, 23, 14, 26, 'visgraat'], ['foyer', 16, 23, 27, 26, 'marmer'], ['toilet', 29, 23, 34, 26, 'tiles'], ['balkonwest', 1, 1, 2, 26, 'dek'], ['balkonoost', 41, 1, 42, 26, 'dek'], ['street', 0, 28, W - 1, H - 1, 'dek']],
  layout({ put, putR }) {
    putR(21, 27, 22, 27, 'D'); putR(17, 27, 19, 27, '%'); putR(24, 27, 26, 27, '%'); putR(21, 22, 22, 22, 'D'); putR(15, 24, 15, 25, 'D'); putR(11, 22, 12, 22, 'D'); putR(28, 24, 28, 25, 'D'); putR(31, 22, 32, 22, 'D');
    putR(7, 8, 8, 8, 'D'); putR(19, 8, 20, 8, 'D'); putR(34, 8, 35, 8, 'D'); putR(12, 4, 12, 5, 'D'); putR(28, 4, 28, 5, 'D'); putR(3, 14, 3, 15, 'D'); putR(40, 14, 40, 15, 'D'); putR(40, 3, 40, 4, 'D');
    for (const z of [10, 18]) { putR(3, z, 3, z + 2, '%'); putR(40, z, 40, z + 2, '%'); }
    putR(0, 1, 0, 26, '~'); putR(43, 1, 43, 26, '~'); // the rail, and the sea behind it
    // the hall: slot machines, roulette, the bar
    putR(5, 11, 9, 11, 'M'); putR(5, 16, 9, 16, 'M'); for (const [x, z] of TABLES) putR(x, z, x + 1, z + 1, 'j'); putR(19, 18, 23, 18, 'M'); putR(34, 20, 38, 20, 'B'); putR(33, 14, 37, 14, 'M'); put(4, 9, 'p'); put(39, 9, 'p'); put(4, 21, 'p'); put(16, 9, 'p'); put(24, 9, 'p');
    // the cash desk and the vault, the high rollers, the kitchen
    putR(4, 5, 9, 5, 'K'); putR(4, 1, 5, 1, 'V'); putR(10, 1, 11, 1, 'V'); putR(13, 7, 14, 7, 'S'); putR(26, 7, 27, 7, 'S'); put(13, 1, 'p'); put(27, 1, 'p');
    putR(31, 3, 36, 3, 'w'); putR(31, 6, 33, 6, 'w'); putR(38, 1, 39, 1, 'F'); put(29, 1, 'X');
    // the cloakroom, the foyer, the toilets
    putR(9, 23, 9, 25, 'R'); putR(11, 26, 13, 26, 'K'); put(18, 23, 'p'); put(27, 23, 'p'); putR(17, 26, 18, 26, 'S'); putR(33, 23, 34, 23, 'w');
    put(1, 1, 'C'); put(42, 26, 'C'); put(1, 26, 'X');
    for (const [x, ch] of [[3, 'l'], [14, 'l'], [30, 'l'], [40, 'l'], [18, 'v'], [25, 'v']]) put(x, 31, ch);
  },
  furn: { ...STREET_FURN, '~': { h: 0.05, cover: false, draw: () => {} }, B: { color: 0x3a1420 }, K: { color: 0x5a1420 }, S: { color: 0x8a1a2a }, R: { color: 0x3a2a1e }, M: { color: 0x5a1a4a }, w: { color: 0xc8d0d4 },
    j: { h: 0.85, cover: false, draw: () => {} } }, // roulette: drawn below, one table over four cells
  rackGoods: [0x2a2e34, 0x5a3a1a, 0x8a8a90],
  floors: { ...HEER_FLOORS, dek: (g) => { g.fillStyle = '#5a4a36'; g.fillRect(0, 0, 64, 64); for (let x = 0; x < 64; x += 8) { g.fillStyle = ['#94805e', '#867254', '#a08c6a'][(x / 8) % 3]; g.fillRect(x + 0.7, 0, 6.7, 64); } } },
  floorRep: { dek: 2.4, marmer: 2, tapijt: 1.6, visgraat: 1.6, casino: 2 }, hallCells: [], doorFloor: 'casino',
  doorSigns: { '21,22': 'SPEELZAAL', '7,8': 'KASSA', '19,8': 'VIP', '34,8': 'KEUKEN', '31,22': 'TOILET' },
  roomNames: { street: 'DE PIER', zaal: 'SPEELZAAL', kassa: 'KASSA', vip: 'VIP', keuken: 'KEUKEN', garderobe: 'GARDEROBE', foyer: 'FOYER', toilet: 'TOILETTEN', balkonwest: 'GALERIJ WEST', balkonoost: 'GALERIJ OOST' },
  neon: { street: 0xff4a8a, foyer: 0xffd24a, zaal: 0xff4a8a, vip: 0xc89a4a },
  lights: [[10, 29.5, 0xff8ab0, 1.2], [33, 29.5, 0xff8ab0, 1.2], [22, 25, 0xffe0b0, 1.5], [9, 14, 0xffc878, 1.4], [20, 14, 0xffc878, 1.6], [31, 14, 0xffc878, 1.4], [8, 4, 0xffd8a0, 1.4], [20, 4, 0xffb868, 1.6], [34, 4, 0xf4f8ff, 1.4], [41.5, 13, 0x9ac8e8, 0.9]],
  mood: { bg: 0x0a0a18, fogNear: 32, fogFar: 80, hemi: 0.52, sun: 0.4, sky: 0xd8d8f0, ground: 0x2a2434, wall: 0xe0d4c4, cap: 0xf6f3ea, under: 0x2a2620 },
  van: { park: [30, 4.6], rot: N, from: W + 14, exit: [30.6, 3.0], solid: [26.7, 32.8, 3.45, 5.75] },
  start: [22, -0.7], bounds: [0.5, W - 0.3, -H, 10], validateFrom: [22, 29.5], minimap: true,
  bossLook: { front: '#14141a', shirt: 0x14141a, pants: 0x14141a, belly: 0.7, head: { hair: '#1a1410', brow: '#14100c', hairLine: 54, iris: '#5a3a1a', slick: true, goatee: '#1a1410' } }, // black tie, at four in the afternoon
  spawns: [[8, 29.4, 'bat', E, 'street'], [36, 29.4, 'cz', Wt, 'street'], [18.5, 24.5, 'cz', 0, 'foyer'], [25.5, 24.5, 'bat', 0, 'foyer', false, { shield: true }],
    [7, 13.5, 'cz', 0, 'zaal'], [11, 14.5, 'bat', E, 'zaal'], [17.5, 14, 'cz', 0, 'zaal', false, { argue: 'rood' }], [18.8, 14, 'bat', 0, 'zaal', false, { argue: 'rood' }], [24.5, 15.5, 'pump', 0, 'zaal'], [30.5, 11, 'cz', 0, 'zaal'], [35, 17, 'shotgun', Wt, 'zaal'], [16.5, 20, 'smg', 0, 'zaal'], [34, 11, 'cz', Wt, 'zaal'],
    [1.8, 10, 'cz', 0, 'balkonwest'], [42, 18, 'cz', N, 'balkonoost'], [8, 3, 'pump', 0, 'kassa'], [6, 6.5, 'cz', E, 'kassa'], [34, 5, 'machete', 0, 'keuken'],
    [15, 5.5, 'cz', E, 'vip'], [25, 5, 'bat', Wt, 'vip', false, { shield: true }], [20, 6, 'smg', 0, 'vip'], [20, 1.9, 'dual', 0, 'vip', true]],
  loot: [[11, 3], [4.5, 3], [27, 3], [39, 6.5], [14, 23.5], [2, 3], [42, 1.5]],
  text: { area: 'DEN KAAS · CASINO DE PIER', banner: ['CASINO DE PIER', 'One way in, one way out. The house always wins.'],
    objective: 'Take <b>Casino De Pier</b> and the <b>red ledger</b> from the cash desk (E). There is <b>one door</b>, so leave yourself a way back. Stay out of the <b>searchlight</b>. On the galleries a hard hit sends them <b>into the sea</b>. <span style="color:#ffd36b">Leave nobody standing.</span>',
    objectiveOwned: 'Casino De Pier is <b>yours</b>. The house always wins, and now you are the house. Drive home in the <b>Oofmobiel</b>.',
    objectiveCleared: '<b style="color:#6ed36e">Casino De Pier is yours.</b> Grab any spice crates (E), then drive home in the <b>Oofmobiel</b>.',
    resultsTitle: 'CASINO DE PIER TAKEN', resultsHint: 'Rien ne va plus. Grab the spice crates (E), then drive home.',
    ownedBanner: ['CASINO DE PIER IS YOURS', 'Grab the spice crates, then drive home in the Oofmobiel.'], bossDown: ['MAXIMILIAAN DE BANK IS DOWN', 'He should have stuck at seventeen.'],
    taskHint: 'The red ledger lies on the cash desk (E), left at the back.', tasksDone: 'THE BOOKS',
    tips: ['The bright circle on the floor is the searchlight of the Ferris wheel. In it, everybody near you looks up.', 'The galleries left and right run past the whole hall: a quiet way round, and a railing.', 'Slot machines stop bullets. Roulette tables don\'t.'] },
  decorate(ctx) {
    const { THREE, root, OX, Z0, box, cyl, lam, floorW, T, neonRect, player, popup, alarm, banner, run, beep, kit, canvasTex } = ctx, sign = signer(ctx);
    floorW(OX - 14, OX + W + 14, 0, 8.4, T.dek, 2.4);
    { const wt = lam({ color: 0x2f5f74 }); for (const x of [-7, W + 7]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(14.8, H), wt); m.rotation.x = -E; m.position.set(OX + x, -0.6, Z0 + H / 2); root.add(m); } }
    sign('CASINO DE PIER', 8, 0.95, 22, 3.15, 28.03, '#3a0a24', '#ffd24a', 66); neonRect(root, OX + 22, 3.15, 8.2, 1.1, Z0 + 28.07, 0xff4a8a); { const gl = glowSprite(THREE, 0xff4a8a, 10, 3.4, 0.3); gl.position.set(OX + 22, 1.7, Z0 + 29); root.add(gl); }
    sign('KLEDINGVOORSCHRIFT: SOKKEN OPTIONEEL', 5.2, 0.42, 21.5, 2.5, 23.03, '#f4f0e4', '#5a1420', 40); sign('SPEEL BEWUST', 2.6, 0.45, 26, 2.5, 9.03, '#5a1420', '#ffd24a', 56); sign('DE BANK WINT', 2.6, 0.45, 13, 2.5, 9.03, '#5a1420', '#ffd24a', 56);
    // the rails of the galleries
    const K = kit(); for (const x of [0.75, 43.25]) { for (let z = 1; z <= 27; z += 2) K.box(0.07, 1.0, 0.07, 0xf2efe6, OX + x, 0.5, Z0 + z); for (const y of [0.55, 1.0]) K.box(0.06, 0.06, 26, 0xf2efe6, OX + x, y, Z0 + 14); }
    // roulette: a wooden rim, green cloth, the wheel
    for (const [x, z] of TABLES) { const cx = OX + x + 1, cz = Z0 + z + 1; K.cyl(1.0, 1.0, 0.16, 0x4a2414, cx, 0.8, cz, 20); K.cyl(0.9, 0.9, 0.04, 0x1f6a3a, cx, 0.9, cz, 20); K.cyl(0.2, 0.34, 0.74, 0x3a1a10, cx, 0.37, cz, 10); K.cyl(0.05, 0.08, 0.16, 0xd8b040, cx, 1.02, cz, 8); for (let i = 0; i < 9; i++) K.cyl(0.06, 0.06, 0.05 + (i % 3) * 0.03, [0xc8202a, 0xf2efe6, 0x1f3a8a][i % 3], cx + Math.cos(i * 2.1) * 0.72, 0.95, cz + Math.sin(i * 2.1) * 0.72, 8); }
    const km = K.build(); if (km) { km.castShadow = true; root.add(km); }
    const wt = canvasTex(128, 128, (g) => { for (let i = 0; i < 36; i++) { g.fillStyle = i === 0 ? '#1f7a3a' : i % 2 ? '#c8202a' : '#16161a'; g.beginPath(); g.moveTo(64, 64); g.arc(64, 64, 62, i * N / 18, (i + 1) * N / 18); g.fill(); } g.fillStyle = '#6a3a1a'; g.beginPath(); g.arc(64, 64, 34, 0, 7); g.fill(); });
    const wheels = TABLES.map(([x, z]) => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.55, 24), new THREE.MeshLambertMaterial({ map: wt })); m.userData.kit = true; m.rotation.x = -E; m.position.set(OX + x + 1, 0.93, Z0 + z + 1); root.add(m); return m; });
    // the ledger
    const bk = new THREE.Group(); bk.position.set(OX + 7.6, 1.08, Z0 + 5.5); bk.rotation.y = 0.25; root.add(bk); box(0.5, 0.1, 0.36, lam({ color: 0xa01828, emissive: 0x2a0408 }), 0, 0.05, 0, bk, false); box(0.46, 0.06, 0.32, lam({ color: 0xf4f0e4 }), 0.02, 0.06, 0.01, bk, false);
    const tasks = [{ pos: new THREE.Vector3(OX + 7.6, 0, Z0 + 6.4), obj: bk, label: 'Het rode kasboek meenemen', score: 800, doneText: 'HET KASBOEK!', act() { bk.visible = false; setTimeout(() => banner('HET RODE KASBOEK', '"Public affairs, J.: W 2.000 a week. For telling us what Eddy does." The next line: "For not telling Eddy we know."', 4.2), 900); }, reset(done) { bk.visible = !done; } }];
    // the searchlight
    const spot = new THREE.Mesh(new THREE.CircleGeometry(2.1, 28), new THREE.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false })); spot.userData.kit = true; spot.rotation.x = -E; spot.position.y = 0.06; root.add(spot);
    let t = 0, cd = 0, told = false;
    return { tasks, reset() { t = 0; cd = 0; }, tick(dt) { t += dt; cd -= dt; for (const m of wheels) m.rotation.z += dt * 1.6; const x = 21.5 + Math.sin(t * 0.33) * 15.5, z = 15 + Math.sin(t * 0.52 + 1) * 4.6; spot.position.x = OX + x; spot.position.z = Z0 + z; if (cd > 0 || run().results || run().cleared) return;
      if (Math.hypot(player.position.x - spot.position.x, player.position.z - spot.position.z) > 1.9) return; cd = 7; popup(player.position, 'IN HET LICHT!', '#fff2c0', true); beep(980, 0.12, 'square', 0.035); alarm(player.position, 13); if (!told) { told = true; banner('HET ZOEKLICHT', 'It comes from the Ferris wheel. Whoever stands in it is seen.', 2.6); } } };
  },
};
