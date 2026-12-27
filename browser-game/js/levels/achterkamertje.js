// Den Kaas, joint 1: brasserie Het Achterkamertje, in the Statenkwartier. Oysters in front, and behind the kitchen the little back
// room where laws are written on napkins. The opener of the town, so the plan is simple: one dining room, one glass conservatory, a
// kitchen, a wine cellar and the back room. What is new is De Beller (js/specialists.js): one of the gentlemen doesn't fight, he
// phones the politie. Three napkins of De Kruidenwet have to go (E).
//   grid 44 x 28: building x1-42 z1-22 · front wall row 23 · street z24-27 · start at the front door
import { HEEREN, HEER_FLOORS, signer } from './heeren.js';
import { glowSprite, puddles, STREET_FURN } from './props.js';

const W = 44, H = 28, N = Math.PI, E = Math.PI / 2, Wt = -Math.PI / 2;

export default {
  ...HEEREN, id: 'achterkamertje', name: 'Het Achterkamertje', W, H, taskName: 'NAPKIN',
  bel: [[21.5, 15.5], [11.5, 19], [38.5, 17]],
  rooms: [['eetzaal', 1, 12, 25, 22, 'visgraat'], ['serre', 27, 14, 42, 22, 'marmer'], ['keuken', 1, 1, 13, 10, 'tiles'], ['achterkamer', 15, 1, 29, 7, 'tapijt'], ['gang', 15, 9, 25, 10, 'tapijt'], ['kelder', 31, 1, 42, 12, 'kelder'], ['street', 0, 24, W - 1, H - 1, 'klinker']],
  layout({ put, putR }) {
    putR(8, 23, 9, 23, 'D'); putR(34, 23, 35, 23, 'D'); putR(26, 18, 26, 19, 'D'); putR(6, 11, 7, 11, 'D'); putR(19, 11, 20, 11, 'D'); putR(14, 9, 14, 10, 'D'); putR(21, 8, 22, 8, 'D'); putR(30, 4, 30, 5, 'D'); putR(37, 13, 38, 13, 'D');
    for (const x of [2, 13, 17, 22]) putR(x, 23, x + 2, 23, '%'); putR(28, 23, 32, 23, '%'); putR(37, 23, 41, 23, '%'); // the windows on the street
    // the dining room: the bar on the left, white tables in rows
    putR(2, 14, 2, 19, 'B'); for (const [x, z] of [[6, 14], [12, 14], [17, 14], [6, 18], [12, 18], [17, 18]]) putR(x, z, x + 1, z, 'T'); putR(22, 13, 23, 13, 'K'); put(25, 22, 'p'); put(1, 22, 'p'); put(25, 12, 'p'); putR(15, 21, 16, 21, 'T');
    // the conservatory: bistro tables between big plants
    for (const [x, z] of [[29, 16], [33, 16], [40, 16], [29, 20], [39, 20]]) putR(x, z, x + 1, z, 'T'); put(27, 14, 'p'); put(42, 14, 'p'); put(42, 22, 'p'); putR(35, 18, 36, 18, 'v');
    // the kitchen
    putR(4, 4, 9, 4, 'w'); putR(4, 7, 8, 7, 'w'); putR(1, 1, 2, 1, 'F'); putR(13, 1, 13, 3, 'R'); put(12, 7, 'C'); put(1, 10, 'C');
    // the back room: a long table and a sideboard
    putR(19, 4, 25, 4, 'O'); putR(15, 1, 16, 1, 'K'); put(29, 1, 'p'); put(15, 7, 'p'); putR(27, 7, 28, 7, 'S');
    // the wine cellar
    putR(33, 3, 33, 6, 'R'); putR(37, 3, 37, 6, 'R'); putR(41, 2, 41, 5, 'R'); putR(33, 10, 35, 10, 'R'); putR(40, 9, 41, 10, 'C'); put(42, 12, 'X');
    for (const [x, ch] of [[2, 'l'], [20, 'l'], [41, 'l'], [12, 'v'], [31, 'v'], [25, 'k']]) put(x, 27, ch);
  },
  furn: { ...STREET_FURN, B: { color: 0x3a2418 }, K: { color: 0x24482c }, O: { color: 0x5a3018 }, S: { color: 0x6a1e2a }, R: { color: 0x4a2e1a }, T: { color: 0xf6f3ea } },
  rackGoods: [0x5a1a22, 0x24482c, 0x8a1a2a],
  floors: HEER_FLOORS, floorRep: { visgraat: 1.6, marmer: 2, tapijt: 1.6, kelder: 3, klinker: 2 }, hallCells: [], doorFloor: 'tapijt',
  doorSigns: { '6,11': 'KEUKEN', '21,8': 'BESLOTEN', '37,13': 'WIJNKELDER', '34,23': 'SERRE' },
  roomNames: { street: 'FRED. HENDRIKKAASLAAN', eetzaal: 'EETZAAL', serre: 'SERRE', keuken: 'KEUKEN', achterkamer: 'HET ACHTERKAMERTJE', gang: 'GANG', kelder: 'WIJNKELDER' },
  neon: { street: 0xe8d8a8, eetzaal: 0xe8c878, serre: 0xdff0e0, achterkamer: 0xc89a4a },
  lights: [[10, 25.5, 0xffd8a0, 1.2], [35, 25.5, 0xffd8a0, 1.2], [8, 16.5, 0xffdca0, 1.6], [19, 17, 0xffdca0, 1.6], [35, 18, 0xe8f4e4, 1.5], [7, 6, 0xf4f8ff, 1.4], [22, 4, 0xffc880, 1.8], [20, 10, 0xffd8a0, 1.0], [36, 7, 0xffc080, 1.2]],
  mood: { bg: 0x0a0e12, fogNear: 32, fogFar: 78, hemi: 0.6, sun: 0.5, sky: 0xf0f0ea, ground: 0x3a3830, wall: 0xe4decc, cap: 0xf6f3ea, under: 0x3a342c },
  van: { park: [15, 4.6], rot: Math.PI, from: W + 14, exit: [15.6, 3.0], solid: [11.7, 17.8, 3.45, 5.75] },
  start: [9, -0.7], bounds: [0.5, W - 0.3, -H, 10], validateFrom: [9, 25.5], minimap: true,
  bossLook: { front: '#5a1420', shirt: 0x5a1420, pants: 0xe8e2d0, belly: 1.1, head: { hair: '#d8d0c0', brow: '#b0a890', hairLine: 56, iris: '#4a6a8a' } }, // Mr. drs. Duco
  spawns: [[24, 25.4, 'bat', Wt, 'street'], [38, 25.4, 'bat', Wt, 'street'],
    [4.5, 16.5, 'bat', E, 'eetzaal'], [10, 16.2, 'cz', 0, 'eetzaal', false, { argue: 'wijn' }], [10, 17.6, 'bat', N, 'eetzaal', false, { argue: 'wijn' }], [21.5, 15.5, 'cz', Wt, 'eetzaal'], [11.5, 19.7, 'cz', 0, 'eetzaal'], [21, 20.5, 'bat', Wt, 'eetzaal'],
    [31.5, 18.5, 'cz', Wt, 'serre'], [38.5, 17.5, 'cz', 0, 'serre'], [41, 19, 'bat', Wt, 'serre'],
    [6, 5.7, 'machete', 0, 'keuken'], [11, 3, 'bat', 0, 'keuken'], [39, 4, 'shotgun', 0, 'kelder'],
    [17.5, 5.5, 'cz', 0, 'achterkamer'], [27, 3, 'bat', 0, 'achterkamer', false, { shield: true }], [22.5, 2.4, 'revolver', 0, 'achterkamer', true]],
  loot: [[2.5, 9.5], [12.5, 9.5], [38.5, 11.5], [41.5, 7.5], [28.5, 1.8], [24.5, 21.5]],
  text: { area: 'DEN KAAS · HET ACHTERKAMERTJE', banner: ['HET ACHTERKAMERTJE', 'Brasserie. Oysters in front, laws at the back.'],
    objective: 'Take brasserie <b>Het Achterkamertje</b> from De Nette Heeren, and tear up the three <b>napkins</b> with De Kruidenwet on them (E). One gentleman will not fight: <b>De Beller</b> phones the politie. <b>Hit him before the bar above his head is full.</b> <span style="color:#ffd36b">Leave nobody standing.</span>',
    objectiveOwned: 'Het Achterkamertje is <b>yours</b>. The government eats your spice from tomorrow. Drive home in the <b>Oofmobiel</b>.',
    objectiveCleared: '<b style="color:#6ed36e">Het Achterkamertje is yours.</b> Grab any spice crates (E), then drive home in the <b>Oofmobiel</b>.',
    resultsTitle: 'HET ACHTERKAMERTJE TAKEN', resultsHint: 'The oysters are warm and the law is in the bin. Grab the spice crates (E), then drive home.',
    ownedBanner: ['HET ACHTERKAMERTJE IS YOURS', 'Grab the spice crates, then drive home in the Oofmobiel.'], bossDown: ['MR. DRS. DUCO VAN SWIETEN IS DOWN', 'He asked for the bill.'],
    taskHint: 'Tear up the napkins (E): dining room, conservatory, back room.', tasksDone: 'NO MORE LAW',
    tips: ['De Beller stands still while he phones. The bar above his head is how long you have: six seconds. Any hit breaks the call.', 'Too late, and the politie is at the door in 75 seconds. Be done by then: nobody standing, napkins gone.', 'The conservatory has its own door on the street, and a way into the wine cellar.'] },
  decorate(ctx) {
    const { THREE, root, OX, Z0, box, cyl, lam, floorW, T, neonRect, banner, box: b } = ctx, sign = signer(ctx); void b;
    floorW(OX - 14, OX + W + 14, 0, 2.6, T.paving, 1.5); floorW(OX - 14, OX + W + 14, 2.6, 8.4, T.asphalt, 4);
    sign('HET ACHTERKAMERTJE', 9.5, 0.85, 17.5, 3.1, 24.03, '#1f3a2a', '#e8d8a8', 58); neonRect(root, OX + 17.5, 3.1, 9.7, 1.0, Z0 + 24.07, 0xe8d8a8);
    { const gl = glowSprite(THREE, 0xe8d8a8, 8, 3, 0.28); gl.position.set(OX + 17.5, 1.7, Z0 + 25); root.add(gl); }
    sign('BRASSERIE · SERRE', 5, 0.55, 35, 2.5, 24.03); sign('GEEN SPIJKERBROEKEN', 3, 0.4, 5, 2.2, 24.03, '#f4f0e4', '#1f3a2a', 44); sign('BESLOTEN GEZELSCHAP', 3.4, 0.45, 22, 2.75, 1.03); sign('DE KRUIDENWET · 3e LEZING', 4.2, 0.45, 18, 2.2, 1.03, '#f4f0e4', '#5a1420', 40);
    for (const [x, w] of [[4.5, 5], [20.5, 7.5], [30.5, 6], [39.5, 6]]) for (let i = 0, n = Math.round(w / 0.75); i < n; i++) box(0.72, 0.06, 1.3, lam({ color: i % 2 ? 0xf4f0e4 : 0x24482c }), OX + x - w / 2 + (i + 0.5) * w / n, 2.5, Z0 + 24.55, root, false).rotation.x = 0.22; // green and cream awnings
    puddles(THREE, root, [[OX + 13, Z0 + 25.4, 0.8], [OX + 28, Z0 + 26.2, 0.6]]);
    // box balls beside the two doors
    const pot = lam({ color: 0xf4f2ec }), leaf = lam({ color: 0x2f6a34 }); for (const x of [7.3, 10.7, 33.3, 36.7]) { box(0.5, 0.5, 0.5, pot, OX + x, 0.25, Z0 + 24.5, root, false); const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.36, 1), leaf); s.position.set(OX + x, 0.82, Z0 + 24.5); root.add(s); }
    // a chandelier in the dining room, silver bells on the long table
    const gold = lam({ color: 0xd4a83a, emissive: 0x2a1c00 }); for (let i = 0; i < 3; i++) { cyl(0.2, 0.24, 0.16, lam({ color: 0xd8dce0 }), OX + 20 + i * 2.4, 0.9, Z0 + 4.45, root, 12); cyl(0.03, 0.03, 0.06, gold, OX + 20 + i * 2.4, 1.0, Z0 + 4.45, root, 6); }
    const NAP = [[[15.5, 21], 'Servet: artikel 1', '"Artikel 1. Specerijen zijn van ons." It stops there. There is gravy on the rest.'], [[33.8, 16.4], 'Servet: artikel 2', '"Artikel 2. Who is not on the list needs a permit. Artikel 2b. There is no list."'], [[24.2, 4.4], 'Servet: artikel 3', '"Artikel 3. The Kaaskamer votes in the new year. Pieter-Bas has counted the hands already."']];
    const tasks = NAP.map(([[x, z], label, say], i) => { const g = new THREE.Group(); g.position.set(OX + x, i === 2 ? 0.86 : 0.83, Z0 + z); g.rotation.y = 0.3 + i; root.add(g);
      box(0.5, 0.012, 0.5, lam({ color: 0xffffff, emissive: 0x3a3a34 }), 0, 0, 0, g, false); for (let k = 0; k < 4; k++) box(0.34 - (k === 3 ? 0.14 : 0), 0.012, 0.03, lam({ color: 0x1c2c6e }), k === 3 ? -0.07 : 0, 0.01, -0.14 + k * 0.09, g, false);
      return { pos: new THREE.Vector3(OX + x, 0, Z0 + z + 0.9), obj: g, label: `${label} verscheuren`, score: 500, doneText: 'VERSCHEURD!', act() { g.visible = false; setTimeout(() => banner(label.toUpperCase(), say, 3), 900); }, reset(done) { g.visible = !done; } }; });
    return { tasks };
  },
};
