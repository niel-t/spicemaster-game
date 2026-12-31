// Den Kaas, joint 6, the finale: Sociëteit De Witte Boord, where De Nette Heeren meet since 1748. Jonkheer Pieter-Bas van Brie (mission.js
// FOE_TYPES pieterbas) sits in the Grote Zaal at the top of the stairs. He has the chairman's hammer: as long as he stands, he calls the
// meeting to order every so often and every gentleman within earshot of him comes looking for Eddy. Four pages of the very first draft of
// De Kruidenwet lie about the house (E). They are in bullet points. Eddy knows somebody who writes in bullet points (js/johan.js LETTER).
//   grid 56 x 37: hall x20-35 z24-31 · stairs z12-17 · Grote Zaal x14-41 z1-10 · street z33-36
import { HEEREN, HEER_FLOORS, signer } from './heeren.js';
import { glowSprite, STREET_FURN } from './props.js';

const W = 56, H = 37, N = Math.PI, E = Math.PI / 2, Wt = -Math.PI / 2;
export const HAMER = { every: 15, ear: 20 };

export default {
  ...HEEREN, id: 'witteboord', name: 'De Witte Boord', W, H, taskName: 'PAGE', politie: 110,
  bel: [[51, 14], [3, 20.5], [51.5, 29], [22, 13.5]],
  rooms: [['hal', 20, 24, 35, 31, 'marmer'], ['garderobe', 12, 24, 18, 31, 'tapijt'], ['keuken', 1, 24, 10, 31, 'tiles'], ['rookkamer', 37, 24, 54, 31, 'tapijt'], ['eetzaal', 1, 12, 18, 22, 'visgraat'], ['gang', 20, 19, 35, 22, 'tapijt'], ['bieb', 37, 12, 54, 22, 'visgraat'], ['trap', 20, 12, 35, 17, 'marmer'], ['archief', 1, 1, 12, 10, 'kelder'], ['zaal', 14, 1, 41, 10, 'tapijt'], ['kabinet', 43, 1, 54, 10, 'visgraat'], ['street', 0, 33, W - 1, H - 1, 'klinker']],
  layout({ put, putR }) {
    putR(27, 32, 28, 32, 'D'); for (const x of [2, 7, 14, 21, 31, 39, 44, 49]) putR(x, 32, x + 3, 32, '%');
    putR(27, 23, 28, 23, 'D'); putR(19, 27, 19, 28, 'D'); putR(36, 27, 36, 28, 'D'); putR(11, 27, 11, 28, 'D'); putR(15, 23, 16, 23, 'D'); putR(5, 23, 6, 23, 'D'); putR(45, 23, 46, 23, 'D');
    putR(19, 20, 19, 21, 'D'); putR(36, 20, 36, 21, 'D'); putR(27, 18, 28, 18, 'D'); putR(24, 11, 25, 11, 'D'); putR(30, 11, 31, 11, 'D'); putR(6, 11, 7, 11, 'D'); putR(13, 5, 13, 6, 'D'); putR(48, 11, 49, 11, 'D'); putR(42, 5, 42, 6, 'D');
    // the hall: pillars, two sofas, the porter's desk
    for (const x of [23, 32]) { put(x, 26, '#'); put(x, 29, '#'); } putR(20, 31, 21, 31, 'p'); putR(34, 31, 35, 31, 'p'); putR(25, 25, 25, 26, 'S'); putR(34, 24, 35, 24, 'O');
    // the cloakroom and the kitchen
    putR(14, 25, 14, 29, 'R'); putR(17, 30, 18, 30, 'K'); putR(3, 27, 8, 27, 'w'); putR(3, 30, 7, 30, 'w'); putR(1, 24, 2, 24, 'F'); put(10, 31, 'C'); put(10, 24, 'X');
    // the smoking room: chesterfields round low tables, a bar
    putR(40, 25, 42, 25, 'S'); putR(40, 29, 42, 29, 'S'); put(41, 27, 'T'); putR(47, 25, 49, 25, 'S'); putR(47, 29, 49, 29, 'S'); put(48, 27, 'T'); putR(53, 25, 53, 29, 'B'); put(37, 24, 'p'); put(37, 31, 'p');
    // the dining room: long tables
    putR(3, 14, 8, 14, 'T'); putR(3, 18, 8, 18, 'T'); putR(12, 14, 15, 14, 'T'); putR(12, 19, 15, 19, 'T'); put(1, 12, 'p'); put(18, 12, 'p'); putR(1, 16, 1, 17, 'K');
    // the corridor and the staircase
    putR(21, 19, 23, 19, 'K'); putR(32, 19, 34, 19, 'K'); for (const x of [22, 33]) { put(x, 14, '#'); put(x, 16, '#'); } put(20, 12, 'p'); put(35, 12, 'p'); putR(27, 15, 28, 15, 'K');
    // the library: shelves
    for (const x of [40, 44, 51]) { putR(x, 13, x, 16, 'R'); putR(x, 19, x, 21, 'R'); } putR(47, 17, 48, 17, 'O'); put(54, 12, 'p');
    // the archive
    for (const x of [3, 7, 11]) { putR(x, 2, x, 4, 'R'); putR(x, 7, x, x === 7 ? 8 : 9, 'R'); } put(1, 10, 'C'); putR(5, 1, 5, 1, 'V'); put(1, 1, 'X');
    // the Grote Zaal: the long table of the board, the dais behind it, pillars
    for (const x of [18, 37]) { put(x, 3, '#'); put(x, 8, '#'); } putR(22, 5, 33, 5, 'O'); putR(25, 1, 30, 1, 'd'); put(14, 1, 'p'); put(41, 1, 'p'); put(14, 10, 'p'); put(41, 10, 'p');
    // the chairman's cabinet
    putR(47, 4, 50, 4, 'O'); putR(53, 1, 54, 1, 'V'); putR(43, 1, 44, 1, 'S'); putR(54, 5, 54, 8, 'R'); put(43, 10, 'p');
    for (const [x, ch] of [[3, 'l'], [23, 'l'], [32, 'l'], [52, 'l'], [12, 'v'], [42, 'v']]) put(x, 36, ch);
  },
  furn: { ...STREET_FURN, B: { color: 0x3a2418 }, K: { color: 0x3a2418 }, O: { color: 0x4a2414 }, S: { color: 0x5a1a14 }, R: { color: 0x3a2014 }, T: { color: 0xf6f3ea }, w: { color: 0xc8d0d4 },
    d: { h: 0.3, cover: false, draw: ({ box, lam, root, n, cx, cz }) => { box(n, 0.25, 1.0, lam({ color: 0x5a1420 }), cx, 0.125, cz, root, false); } } },
  rackGoods: [0x5a1a22, 0x1e2a4a, 0x24482c],
  floors: HEER_FLOORS, floorRep: { marmer: 2, tapijt: 1.6, visgraat: 1.6, kelder: 3, klinker: 2 }, hallCells: [], doorFloor: 'tapijt',
  doorSigns: { '27,23': 'LEDEN', '19,27': 'GARDEROBE', '36,27': 'ROOKKAMER', '6,11': 'ARCHIEF', '48,11': 'VOORZITTER', '24,11': 'GROTE ZAAL', '30,11': 'GROTE ZAAL' },
  roomNames: { street: 'LANGE VOORHOUT', hal: 'HAL', garderobe: 'GARDEROBE', keuken: 'KEUKEN', rookkamer: 'ROOKKAMER', eetzaal: 'EETZAAL', gang: 'GANG', bieb: 'BIBLIOTHEEK', trap: 'TRAPPENHUIS', archief: 'ARCHIEF', zaal: 'GROTE ZAAL', kabinet: 'KABINET VAN DE VOORZITTER' },
  neon: { street: 0xe8d8a8, zaal: 0xe8c878, trap: 0xe8d8a8, rookkamer: 0xc86a3a },
  lights: [[14, 34.5, 0xffd8a0, 1.2], [41, 34.5, 0xffd8a0, 1.2], [27.5, 27.5, 0xffe8c0, 1.8], [45, 27, 0xffa868, 1.5], [9, 17, 0xffdca0, 1.7], [46, 17, 0xffd8a0, 1.6], [27.5, 15, 0xffe8c0, 1.5], [6, 5, 0xffc080, 1.1], [27.5, 5, 0xffc878, 2.0], [49, 5, 0xffc880, 1.4]],
  mood: { bg: 0x0a0a0e, fogNear: 34, fogFar: 84, hemi: 0.55, sun: 0.45, sky: 0xf0ece0, ground: 0x3a3228, wall: 0xe4dcc8, cap: 0xf6f3ea, under: 0x3a3028 },
  van: { park: [36, 4.6], rot: N, from: W + 14, exit: [36.6, 3.0], solid: [32.7, 38.8, 3.45, 5.75] },
  start: [28, -0.7], bounds: [0.5, W - 0.3, -H, 10], validateFrom: [28, 34.5], minimap: true,
  spawns: [[16, 34.4, 'bat', E, 'street'], [44, 34.4, 'cz', Wt, 'street'],
    [22, 28, 'cz', 0, 'hal'], [30, 26, 'bat', 0, 'hal', false, { shield: true }], [34, 27, 'pump', Wt, 'hal'], [16.5, 26, 'cz', 0, 'garderobe'], [5.5, 28.5, 'machete', 0, 'keuken'],
    [45, 26, 'cz', 0, 'rookkamer', false, { argue: 'sigaar' }], [45, 28, 'shotgun', N, 'rookkamer', false, { argue: 'sigaar' }], [51.5, 29, 'cz', Wt, 'rookkamer'],
    [5, 16, 'cz', 0, 'eetzaal'], [13.5, 16.5, 'pump', 0, 'eetzaal'], [10, 20.5, 'bat', E, 'eetzaal'], [24, 21, 'smg', 0, 'gang'], [32, 21, 'cz', 0, 'gang'],
    [42, 18, 'shotgun', 0, 'bieb'], [49.5, 14, 'cz', 0, 'bieb'], [47, 19.5, 'bat', 0, 'bieb'], [25, 13.5, 'cz', 0, 'trap'], [30.5, 13.5, 'smg', 0, 'trap'],
    [5, 5.5, 'pump', 0, 'archief'], [9, 6, 'cz', E, 'archief'], [46, 6, 'cz', 0, 'kabinet'],
    [20, 7, 'bat', 0, 'zaal', false, { shield: true }], [35, 7, 'bat', 0, 'zaal', false, { shield: true }], [24, 7.5, 'cz', 0, 'zaal'], [31.5, 7.5, 'smg', 0, 'zaal'], [27.5, 2.6, 'revolver', 0, 'zaal', true, 'pieterbas']],
  loot: [[1.5, 5.5], [12, 1.5], [54, 10], [54, 31], [1.5, 31], [18, 22], [40.5, 2]],
  text: { area: 'DEN KAAS · DE WITTE BOORD', banner: ['SOCIËTEIT DE WITTE BOORD', 'Since 1748. No women, no sneakers, no Eddys.'],
    objective: 'Storm <b>Sociëteit De Witte Boord</b>. Take down <b>Jonkheer Pieter-Bas van Brie</b> in the Grote Zaal and find the four <b>pages</b> of the first draft of De Kruidenwet (E). While he stands, his <b>hammer</b> calls everybody near him. <span style="color:#ffd36b">This settles it with De Nette Heeren.</span>',
    objectiveOwned: 'De Witte Boord is <b>yours</b>. Sneakers are now compulsory. Drive home in the <b>Oofmobiel</b>.',
    objectiveCleared: '<b style="color:#6ed36e">De Witte Boord has fallen.</b> Grab any spice crates (E), then drive home in the <b>Oofmobiel</b>.',
    resultsTitle: 'DE NETTE HEEREN ARE SETTLED', resultsHint: 'Four pages, seven points, one handwriting. Grab the spice crates (E), then drive home. Somebody will ring you.',
    ownedBanner: ['DE WITTE BOORD IS YOURS', 'Grab the spice crates, then drive home in the Oofmobiel.'], bossDown: ['PIETER-BAS VAN BRIE IS DOWN', 'The meeting is closed.'],
    taskHint: 'Find the pages (E): the library, the archive, the cabinet, the Grote Zaal.', tasksDone: 'THE FIRST DRAFT',
    tips: ['Pieter-Bas takes about forty bullets, or six good swings. At half he puts the revolver down and picks up his hockey stick.', 'Every hammer blow calls the gentlemen near him to you. Wait for them at a door instead of in the middle of the room.', 'The archive and the cabinet each have a side door into the Grote Zaal.', 'Three of them have a phone. The politie takes a little longer here: they know the address.'] },
  decorate(ctx) {
    const { THREE, root, OX, Z0, box, cyl, lam, floorW, T, player, popup, alarm, banner, foes, run, beep, kit, neonRect } = ctx, sign = signer(ctx);
    floorW(OX - 14, OX + W + 14, 0, 2.6, T.paving, 1.5); floorW(OX - 14, OX + W + 14, 2.6, 8.4, T.asphalt, 4);
    sign('SOCIËTEIT DE WITTE BOORD', 10, 0.9, 28, 3.15, 33.03, '#14161c', '#e8d8a8', 54); neonRect(root, OX + 28, 3.15, 10.2, 1.05, Z0 + 33.07, 0xe8d8a8); { const gl = glowSprite(THREE, 0xe8d8a8, 10, 3, 0.26); gl.position.set(OX + 28, 1.7, Z0 + 34); root.add(gl); }
    sign('INTRODUCÉS ALLEEN OP DONDERDAG', 4.4, 0.42, 22, 2.5, 24.03, '#f4f0e4', '#1f3a2a', 42); sign('ANNO 1748', 2.6, 0.5, 27.5, 2.6, 12.03); sign('STILTE', 1.8, 0.45, 42, 2.5, 12.03); sign('DE KRUIDENWET · ALLE LEZINGEN', 4.6, 0.45, 20.5, 2.5, 1.03, '#f4f0e4', '#5a1420', 40); sign('LID ZIJN IS ZWIJGEN', 3.8, 0.45, 35, 2.5, 1.03, '#f4f0e4', '#5a1420', 44);
    // the staircase runner, chandeliers, busts of dead chairmen, the chairman's chair and hammer
    const K = kit(); K.box(3.2, 0.02, 5.8, 0x8a1a2a, OX + 28, 0.035, Z0 + 15); for (const [x, z] of [[27.5, 27.5], [27.5, 13.4], [21, 7], [34, 7]]) { K.cyl(0.03, 0.03, 0.6, 0xd4a83a, OX + x, 3.3, Z0 + z, 6); K.cyl(0.7, 0.5, 0.1, 0xd4a83a, OX + x, 2.95, Z0 + z, 14); for (let i = 0; i < 8; i++) K.cyl(0.04, 0.04, 0.2, 0xfff2c8, OX + x + Math.cos(i * 0.785) * 0.6, 3.1, Z0 + z + Math.sin(i * 0.785) * 0.6, 6); }
    for (const [x, z] of [[22.5, 15.5], [33.5, 15.5], [16.4, 1.5], [39.6, 1.5]]) { K.box(0.5, 1.1, 0.5, 0x3a2418, OX + x, 0.55, Z0 + z); K.cyl(0.14, 0.2, 0.25, 0xf0ece2, OX + x, 1.22, Z0 + z, 10); K.cyl(0.17, 0.15, 0.32, 0xf0ece2, OX + x, 1.5, Z0 + z, 10); }
    K.box(1.0, 1.9, 0.18, 0x4a1420, OX + 27.9, 1.1, Z0 + 1.15); K.box(1.1, 0.12, 0.24, 0xd4a83a, OX + 27.9, 2.08, Z0 + 1.15); K.cyl(0.09, 0.09, 0.26, 0x6a3a1a, OX + 28.6, 0.92, Z0 + 5.4, 10, E); K.box(0.4, 0.04, 0.04, 0x6a3a1a, OX + 28.9, 0.9, Z0 + 5.4); K.cyl(0.16, 0.16, 0.05, 0x3a2010, OX + 28.3, 0.86, Z0 + 5.6, 12); const km = K.build(); if (km) { km.castShadow = true; root.add(km); }
    // the first draft
    const PG = [[[47.6, 17.4, 0.83], [47.8, 18.9], 'Blad 1', '"• Spice is not a personality.\n• A van should not smell of knoflooksaus. Make that a law."'], [[9.2, 7.3, 0.02], [9.2, 7.8], 'Blad 2', '"• No permit for people who live behind a shed.\n• No permit for people without a forklift."'], [[48.8, 4.4, 0.83], [48.8, 5.9], 'Blad 3', '"• Shoarma is a product, not a lifestyle.\n• He still owes somebody W 20 from groep 8."'], [[24.6, 5.4, 0.83], [24.6, 6.9], 'Blad 4', '"• Nobody becomes a Spice Master without a vote.\nSorry, but someone had to say it. — J."']];
    const tasks = PG.map(([[x, z, y], [px, pz], label, say], i) => { const g = new THREE.Group(); g.position.set(OX + x, y, Z0 + z); g.rotation.y = 0.2 - i * 0.25; root.add(g); box(0.42, 0.015, 0.58, lam({ color: 0xffffff, emissive: 0x3a3a34 }), 0, 0, 0, g, false); for (let k = 0; k < 5; k++) { box(0.04, 0.015, 0.04, lam({ color: 0xc8202a }), -0.15, 0.008, -0.2 + k * 0.1, g, false); box(0.24 - (k % 2) * 0.06, 0.015, 0.025, lam({ color: 0x1c2c6e }), 0.02, 0.008, -0.2 + k * 0.1, g, false); }
      return { pos: new THREE.Vector3(OX + px, 0, Z0 + pz), obj: g, label: `${label} van de Kruidenwet lezen`, score: 500, doneText: 'GELEZEN!', act() { g.visible = false; setTimeout(() => banner(label.toUpperCase(), say.replace('\n', '<br>'), 4), 700); }, reset(done) { g.visible = !done; } }; });
    let t = 6, told = false; const SAY = ['ORDE!', 'STILTE!', 'Ik open de vergadering!', 'Heren, een INDRINGER!'];
    return { tasks, reset() { t = 6; }, tick(dt) { if (run().results || run().cleared) return; const b = foes().find((e) => e.userData.foe.type === 'pieterbas'), f = b && b.userData.foe; if (!f || !f.alive || f.down > 0) return; const z = player.position.z - Z0; if (z > H - 5 || b.position.distanceTo(player.position) > 26) return;
      if ((t -= dt) > 0) return; t = HAMER.every; for (let i = 0; i < 3; i++) setTimeout(() => { beep(170, 0.07, 'square', 0.08); beep(90, 0.1, 'triangle', 0.08); }, i * 230); popup(b.position, SAY[Math.random() * SAY.length | 0], '#ffd36b', true); alarm(player.position, HAMER.ear); if (!told) { told = true; banner('DE VOORZITTERSHAMER', 'He calls the meeting to order. Every gentleman near you knows where you are.', 2.8); } } };
  },
};
