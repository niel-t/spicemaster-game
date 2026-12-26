// De Grote Kraak, job 2 (js/kraak.js): De Kaaslandsche Bank on the S108, at night. One gold bar fills both hands (HEIST.gold in
// js/mission.js): Eddy walks at 60%, can't hold a weapon, and firing drops the bar with a bang. So every bar is a choice.
//   grid 44 x 30: building x1-42 z1-24, front wall row 25, street z26-29
//   the vault is at the back in the middle, behind a round door. With the manager's briefcase (opts.heist.plan) Eddy has the code: it opens
//   at once and without a sound. Without it he sets Kevin's drill on it: DRILL seconds, and every few seconds a guard may come and listen.
//   bewegingsmelders at the two corridor doors: run under one and a lamp comes on. With gold in your hands you can't run into that mistake
//   the garage door on the right (37,25) has a shutter down, unless Eddy has the briefcase (the key is in it)
// Loot order matters: the first 5 bars are the stake Klein, 8 Groot, all 12 Alles of niks (js/kraak.js), 13 Dubbel of niks; the guards 10, 12, 15, 14 (one more when the job comes back).
import { glowSprite, puddles, STREET_FURN } from './props.js';

const W = 44, H = 30, N = Math.PI, E = Math.PI / 2, Wt = -Math.PI / 2;
export const DRILL = 40; // s
const noise = (g, n, a) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * a})`; g.fillRect(Math.random() * 64, Math.random() * 64, 3, 3); } };
const FLOORS = {
  straat: (g) => { g.fillStyle = '#4a4844'; g.fillRect(0, 0, 64, 64); for (let y = 0; y < 64; y += 16) for (let x = (y / 16) % 2 ? 0 : 16; x < 64; x += 32) { g.fillStyle = ['#5a5852', '#54524c'][(x + y) % 2]; g.fillRect(x + 1, y + 1, 30, 14); } },
  marmer: (g) => { for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { g.fillStyle = (x + y) % 2 ? '#d8d2c4' : '#8a8478'; g.fillRect(x * 32, y * 32, 32, 32); } g.strokeStyle = 'rgba(120,110,90,.35)'; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(Math.random() * 64, 0); g.lineTo(Math.random() * 64, 64); g.stroke(); } },
  loper: (g) => { g.fillStyle = '#5a1e22'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 260; i++) { g.fillStyle = ['#652428', '#4e181c'][i % 2]; g.fillRect(Math.random() * 64, Math.random() * 64, 2, 2); } g.fillStyle = '#b8923a'; g.fillRect(0, 3, 64, 2); g.fillRect(0, 59, 64, 2); },
  hout: (g) => { for (let y = 0; y < 4; y++) { g.fillStyle = ['#6a4a2c', '#5e4026'][y % 2]; g.fillRect(0, y * 16, 64, 16); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(0, y * 16, 64, 1); g.fillRect((y * 23) % 64, y * 16, 1, 16); } },
  staal: (g) => { g.fillStyle = '#7a828a'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#59616a'; g.lineWidth = 2; g.strokeRect(0, 0, 64, 64); for (const [x, y] of [[6, 6], [58, 6], [6, 58], [58, 58]]) { g.fillStyle = '#4a525a'; g.beginPath(); g.arc(x, y, 2.5, 0, 7); g.fill(); } noise(g, 60, 0.05); },
  beton: (g) => { g.fillStyle = '#5c5e60'; g.fillRect(0, 0, 64, 64); noise(g, 260, 0.12); },
};
const none = { draw: () => {} };

export default {
  id: 'goudbank', name: 'De Kaaslandsche Bank', W, H, hall: 'bank', noDress: true, joint: null, minimap: true,
  faction: 'BEVEILIGING', factionName: 'Beveiliging', foeHp: 1, foeCap: 0x23262e,
  foeLooks: [{ front: '#23262e', shirt: 0x23262e, pants: 0x14161c }, { front: '#4a4e58', shirt: 0x4a4e58, pants: 0x1c1e26 }, { front: '#2e2a3e', shirt: 0x2e2a3e, pants: 0x14161c }],
  alertLines: ['Hé! De bank is dicht!', 'Heeft u een afspraak?!', 'Dat is van iedereen! Dus van niemand!', 'Leg dat goud neer!', 'Meneer, dit is geen pinautomaat!', 'Collega! Een klant!'],
  rooms: [['kluis', 17, 1, 26, 6, 'staal'], ['portaal', 17, 8, 26, 11, 'marmer'], ['telzaal', 1, 1, 15, 11, 'hout'], ['kluisjes', 28, 1, 42, 11, 'staal'], ['gang', 1, 13, 42, 16, 'loper'],
    ['kantoor', 1, 18, 10, 24, 'hout'], ['loketten', 12, 18, 31, 24, 'marmer'], ['garage', 33, 18, 42, 24, 'beton'], ['street', 0, 26, W - 1, H - 1, 'straat']],
  layout({ put, putR }) {
    for (const [x, z] of [[20, 25], [37, 25], [14, 17], [29, 17], [5, 17], [37, 17], [21, 12], [7, 12], [35, 12]]) putR(x, z, x + 1, z, 'D');
    for (const [x, z] of [[11, 21], [32, 21], [16, 9], [27, 9]]) putR(x, z, x, z + 1, 'D');
    // the counters with their glass, pillars in the banking hall and the corridor
    putR(15, 21, 18, 21, 'K'); putR(23, 21, 27, 21, 'K');
    for (const [x, z] of [[17, 19], [26, 19], [6, 14], [11, 15], [18, 14], [25, 14], [32, 15], [38, 14], [14, 20], [29, 20], [21, 19], [19, 10], [24, 10]]) put(x, z, 'u');
    for (const [x, z] of [[8, 15], [20, 15], [27, 15], [34, 15]]) putR(x, z, x + 1, z, 'a'); // display cases with old coins
    put(12, 24, 'p'); put(31, 24, 'p'); putR(24, 24, 25, 24, 'S');
    // the counting room: tables with scales; the safe deposit room: walls of little doors
    for (const z of [3, 8]) { putR(4, z, 6, z, 'O'); putR(10, z, 12, z, 'O'); } putR(1, 5, 1, 6, 'F'); put(15, 11, 'p');
    for (const z of [3, 6, 9]) { putR(30, z, 33, z, 'k'); putR(36, z, 39, z, 'k'); }
    putR(21, 7, 22, 7, '.'); // the hole in the wall for the vault door (decorate() hangs it)
    // the vault: pallets of gold that nobody carries
    putR(19, 3, 20, 3, 'g'); putR(23, 3, 24, 3, 'g');
    // the manager's office, the garage with the money truck
    putR(4, 20, 6, 20, 'O'); putR(8, 24, 10, 24, 'F'); put(1, 18, 'p'); put(10, 18, 'p');
    putR(39, 19, 41, 22, 'q'); putR(33, 24, 34, 24, 'C');
    for (const [x, ch] of [[15, 'l'], [28, 'l'], [41, 'l'], [24, 'v']]) put(x, 29, ch);
  },
  furn: { ...STREET_FURN, q: { h: 2, cover: true, sight: true, ...none }, // q: closed (the truck, the shutter, the vault door)
    u: { h: 2.1, cover: true, sight: true, draw: ({ box, cyl, lam, root, cx, cz }) => { const M = lam({ color: 0xcfc6b2 }); cyl(0.3, 0.34, 2.0, M, cx, 1.0, cz, root, 14); box(0.86, 0.16, 0.86, M, cx, 0.08, cz, root); box(0.8, 0.14, 0.8, lam({ color: 0xb8923a }), cx, 2.05, cz, root, false); } },
    k: { h: 1.9, cover: true, sight: true, draw: ({ box, lam, root, n, cx, cz, x, OX }) => { box(n, 1.9, 0.7, lam({ color: 0x5a626c }), cx, 0.95, cz, root); const B = lam({ color: 0xa8b0b8 }), Y = lam({ color: 0xc8a040 }); for (let k = 0; k < n * 2; k++) for (let j = 0; j < 4; j++) { box(0.44, 0.4, 0.03, (k * 7 + j * 5) % 9 ? B : Y, OX + x + 0.26 + k * 0.5, 0.3 + j * 0.45, cz + 0.36, root, false); } } },
    a: { h: 1.9, cover: true, sight: true, draw: ({ box, lam, root, n, cx, cz, x, OX }) => { const B = lam({ color: 0x5a3a22 }), Y = lam({ color: 0xc8a040 }); box(n, 0.9, 0.62, B, cx, 0.45, cz, root); box(n - 0.06, 0.9, 0.5, lam({ color: 0x3a4a52, emissive: 0x10181c }), cx, 1.36, cz, root); box(n, 0.08, 0.62, B, cx, 1.85, cz, root); for (let k = 0; k < n * 3; k++) for (const y of [1.15, 1.5]) box(0.12, 0.12, 0.02, Y, OX + x + 0.2 + k * 0.32, y, cz + 0.26, root, false); } },
    g: { h: 1.0, cover: true, draw: ({ box, lam, root, n, cx, cz, x, OX }) => { box(n, 0.14, 0.95, lam({ color: 0x8a6a42 }), cx, 0.07, cz, root); const G1 = lam({ color: 0xe8b830, emissive: 0x4a3400 }), G2 = lam({ color: 0xd8a420, emissive: 0x3a2800 }); for (let j = 0; j < 4; j++) for (let k = 0; k < n * 3; k++) box(j % 2 ? 0.3 : 0.28, 0.17, j % 2 ? 0.84 : 0.88, (j + k) % 2 ? G1 : G2, OX + x + 0.17 + k * 0.33, 0.24 + j * 0.19, cz, root, false); } } },
  rackGoods: [0xe8b830, 0xd8a420, 0xb8923a, 0xf2d060],
  floors: FLOORS, floorRep: { straat: 2.2, marmer: 2, loper: 1.6, hout: 2, staal: 1.4, beton: 3 },
  hallCells: [], doorSigns: { '5,17': 'DIRECTIE', '7,12': 'TELZAAL', '35,12': 'KLUISJES', '21,12': 'KLUIS' },
  roomNames: { kluis: 'DE KLUIS', portaal: 'VOOR DE KLUIS', telzaal: 'TELZAAL', kluisjes: 'KLUISJES', gang: 'DE GANG', kantoor: 'DIRECTIE', loketten: 'DE LOKETTEN', garage: 'GELDGARAGE', street: 'S108 MAYOLAAN' },
  neon: { street: 0xf2c14e, kluis: 0xffd23a, kluisjes: 0x9fd8ff },
  /* how well a guard sees goes by the brightest lamp: the vault and the sensor lamps, the rest is half dark */ lights: [[14, 27.4, 0xffd8a0, 0.6], [36, 27.4, 0xffd8a0, 0.7], [5.5, 21, 0xffe0b0, 0.6], [21, 21.5, 0xfff0d0, 0.55], [37.5, 21, 0xf2efe6, 0.6], [8, 14.5, 0xffd8a0, 0.45], [35.5, 14.5, 0xffd8a0, 0.45], [21.5, 9.5, 0xfff0d0, 0.5], [8, 5.5, 0xffe8b0, 0.55], [35, 6, 0xcfe4ff, 0.45], [21.5, 3, 0xffe28a, 1.3]],
  sensors: [[14.9, 15.2, 2.1, 0xfff2d0, 0.75], [29.9, 15.2, 2.1, 0xfff2d0, 0.75]],
  mood: { bg: 0x0a0b12, fogNear: 34, fogFar: 82, hemi: 0.56, sun: 0.5, sky: 0xece6da, ground: 0x36322a, wall: 0x8a8270, cap: 0xe8dcc0, under: 0x2e2a24 },
  dockGuard: 2, van: { park: [13, 4.6], rot: N, from: W + 14, exit: [13.6, 3.0], solid: [9.7, 15.8, 3.45, 5.75], park2: [30.5, 27.2, 33.3] },
  start: [6, -0.7], dockStart: [36.4, 20.4], bounds: [0.5, W - 0.3, -H, 10], validateFrom: [6, 27.5],
  posts: { uitkijk: [42.3, 15.6, Wt], stoppenkast: [1.5, 14.6, E], sjouwer: [18.6, 24.3, N] }, // js/kraakpost.js
  lootWord: ['gold bar', 'gold bars', 'GOLD'], // js/mission.js, js/kraakpost.js
  // the first 10 are the stake Klein, 12 Groot, 15 Alles of niks, 16 when the job comes back. Slow rounds with a long stop at each end
  spawns: [[33, 27.4, 'makarov', Wt, 'street', false, { route: [[25, 27.4, 4, N], [40, 27.4, 5, N]] }], [22, 19.5, 'bat', 0, 'loketten', false, { route: [[13.5, 19.5, 6, 0], [30, 19.5, 6, 0]] }], [35, 21, 'makarov', 0, 'garage', false, { route: [[34, 19.4, 4, 0], [36.5, 23.6, 4, N]] }],
    [10, 13.6, 'makarov', E, 'gang', false, { route: [[3.5, 13.6, 5, E], [10.5, 13.6, 4, N]] }], [33.5, 13.6, 'makarov', N, 'gang', false, { route: [[33.5, 13.6, 14, N], [41, 13.6, 7, E]] }], [21.5, 9.5, 'makarov', 0, 'portaal', false, { route: [[17.8, 9, 12, Wt], [25.8, 9, 12, E]] }],
    [8, 5.6, 'bat', 0, 'telzaal', false, { route: [[3, 10, 5, N], [14, 5.6, 5, Wt]] }], [34.8, 7.5, 'makarov', 0, 'kluisjes', false, { route: [[34.9, 1.6, 10, N], [34.9, 10.4, 10, 0]] }], [7, 22, 'bat', 0, 'kantoor', false, { route: [[2.5, 19, 6, 0], [8.5, 22.4, 6, Wt]] }], [21, 23, 'bat', E, 'loketten', false, { route: [[13.6, 23, 6, E], [30, 23, 6, Wt]] }],
    [13.5, 1.6, 'shotgun', Wt, 'telzaal', false, { route: [[14.4, 1.6, 6, Wt], [6, 1.6, 6, E]] }], [41, 5, 'makarov', Wt, 'kluisjes', false, { route: [[41.4, 3, 11, N], [41.4, 10.4, 8, Wt]] }], [19, 27.4, 'makarov', E, 'street', false, { route: [[17, 27.4, 6, E], [24, 27.4, 6, E]] }],
    [30.4, 19, 'shotgun', Wt, 'loketten'], [22, 5.6, 'shotgun', 0, 'kluis'], [16.5, 13.6, 'makarov', Wt, 'gang', false, { route: [[16.5, 13.6, 8, Wt], [12.6, 16.2, 8, E]] }], [13.4, 19.4, 'bat', Wt, 'loketten', false, { route: [[13.4, 19.4, 10, Wt], [13.4, 23.2, 10, Wt]] }], [2.4, 22, 'bat', N, 'kantoor', false, { route: [[2.4, 22, 9, N], [8.5, 19, 9, 0]] }]], // 16, 17: Dubbel of niks, once the job comes back
  // when the job comes back (HEIST.alt): the same men, other rounds, and other bars
  alt: { rounds: { 1: [[30, 23, 7, Wt], [13.5, 19.5, 7, 0]], 3: [[2.4, 16, 8, E], [13, 13.6, 6, N]], 4: [[31, 13.6, 10, N], [27.4, 13.6, 10, N]], 6: [[2, 1.7, 8, 0], [14.4, 9.8, 7, Wt]], 7: [[41.4, 7.5, 11, N], [34.9, 7.5, 8, N]], 8: [[9.4, 19, 8, 0], [2, 23.4, 7, E]], 10: [[8, 1.7, 8, 0], [8, 10.4, 8, N]], 11: [[34.8, 4.6, 9, E], [28.7, 1.7, 9, 0]], 14: [[2.4, 22, 9, N], [8.5, 19, 9, 0]] },
    loot: [[22, 1.6], [26.2, 1.7], [17.7, 1.7], [24, 1.6], [41.5, 10.4], [26.2, 5.2], [17.7, 5.2], [9.6, 23], [14.4, 1.7], [1.8, 10.4], [20, 1.6], [28.6, 10.4], [1.8, 1.7], [41.5, 1.7], [8.5, 5.6]] },
  loot: [[20, 1.6], [24, 1.6], [17.7, 5.2], [8.5, 5.6], [31.5, 4.8], [17.7, 1.7], [26.2, 5.2], [41.5, 1.7], [26.2, 1.7], [22, 1.6], [1.8, 1.7], [1.8, 23.3], [14.4, 1.7], [28.6, 10.4], [41.5, 10.4]],
  text: { area: 'S108 · DE KAASLANDSCHE BANK', banner: ['DE KAASLANDSCHE BANK', 'The gold of all Kaasland. It has not moved since 1814.'], resultsTitle: 'THE BANK IS CLOSED',
    objective: 'Carry the <b>gold bars</b> to the Oofmobiel, one at a time. The vault is at the back, and there is more in the <b>counting room</b> and between the <b>safe deposit boxes</b>.', objectiveOwned: 'Drive home in the <b>Oofmobiel</b>.', objectiveCleared: 'Carry the gold out, then drive off in the <b>Oofmobiel</b>.', ownedBanner: ['NOBODY LEFT', 'Carry the gold out.'],
    resultsHint: 'Drive home.', bossDown: ['DOWN', ''],
    tips: ['One gold bar fills both hands. Firing drops it, and everybody hears that.', 'Leave with the alarm on and the politie chases you onto the A10.', 'Run under a bewegingsmelder and the lamp comes on. Walk, and it stays dark.'] },
  decorate(ctx) {
    const { THREE, root, OX, Z0, G, floorW, T, signTex, neonRect, box, cyl, lam, solid, player, popup, alarm, beep, banner } = ctx;
    const sign = (t, w, h, bg, fg, x, y, z, size = 60) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: signTex([{ t, size }], bg, fg, 512, Math.round(512 * h / w)) })); m.position.set(OX + x, y, Z0 + z); root.add(m); return m; };
    floorW(OX - 14, OX + W + 14, 0, 2.6, T.paving, 1.5); floorW(OX - 14, OX + W + 14, 2.6, 8.4, T.asphalt, 4);
    // the front: pillars, a name in stone, and a sign that has said the same thing for two hundred years
    { const S = lam({ color: 0xcfc6b2 }); for (const x of [16.5, 18.5, 23.5, 25.5]) { cyl(0.26, 0.3, 2.9, S, OX + x, 1.45, Z0 + 26.35, root, 14); box(0.8, 0.14, 0.8, S, OX + x, 0.07, Z0 + 26.35, root); } box(11, 0.4, 0.7, S, OX + 21, 3.0, Z0 + 26.35, root); }
    sign('DE KAASLANDSCHE BANK', 10, 0.62, '#2a2620', '#f2d060', 21, 3.55, 26.5, 50); neonRect(root, OX + 21, 3.55, 10.2, 0.76, Z0 + 26.54, 0xf2c14e); { const gl = glowSprite(THREE, 0xf2c14e, 8, 3, 0.3); gl.position.set(OX + 21, 1.7, Z0 + 27.2); root.add(gl); }
    sign('GELDWAGENS · NIET PARKEREN', 3.6, 0.42, '#f2c14e', '#23262e', 38, 2.6, 26.03, 34); sign('ROOD STAAN = ROOD STAAN', 4, 0.42, '#101a14', '#ff6a5a', 21, 2.6, 18.03, 34); sign('NIET AAN HET GOUD ZITTEN', 3.6, 0.4, '#f2efe6', '#a02018', 21.9, 2.6, 8.03, 34);
    puddles(THREE, root, [[OX + 10, Z0 + 27.6, 0.8], [OX + 27, Z0 + 28.4, 0.6], [OX + 38, Z0 + 27.2, 0.7]]);
    // glass on the counters, scales in the counting room, the fuse cupboard, a step for the lookout
    { const gM = new THREE.MeshBasicMaterial({ color: 0xbfe4e8, transparent: true, opacity: 0.22, depthWrite: false }); for (const [x, n] of [[15, 4], [23, 5]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(n, 0.7), gM); m.position.set(OX + x + n / 2, 1.45, Z0 + 21.5); root.add(m); } }
    { const Br = lam({ color: 0xb8923a }), Go = lam({ color: 0xe8b830, emissive: 0x4a3400 }); for (const [x, z] of [[5.5, 3.5], [11.5, 3.5], [5.5, 8.5], [11.5, 8.5]]) { cyl(0.03, 0.03, 0.42, Br, OX + x, 1.0, Z0 + z, root, 8); box(0.7, 0.03, 0.04, Br, OX + x, 1.2, Z0 + z, root, false); for (const s of [-0.32, 0.32]) cyl(0.13, 0.1, 0.05, Br, OX + x + s, 0.96, Z0 + z, root, 10); box(0.2, 0.07, 0.1, Go, OX + x - 0.32, 1.0, Z0 + z, root, false); } }
    box(0.16, 1.2, 0.9, lam({ color: 0x8a9096 }), OX + 1.1, 1.2, Z0 + 14.6, root); box(0.02, 0.3, 0.3, lam({ color: 0xf2c14e, emissive: 0x3a2a00 }), OX + 1.2, 1.35, Z0 + 14.6, root, false);
    box(0.7, 0.3, 0.5, lam({ color: 0x9a7a4a }), OX + 42.4, 0.15, Z0 + 16.4, root);
    // the money truck in the garage
    { const tx = OX + 40.5, tz = Z0 + 21, B = lam({ color: 0x2a3a5a }); box(2.3, 1.8, 2.9, B, tx, 1.3, tz + 0.4, root); box(2.1, 1.3, 0.9, B, tx, 0.95, tz - 1.5, root); box(1.8, 0.4, 0.06, lam({ color: 0x9ad0ff }), tx, 1.3, tz - 1.97, root, false); for (const sx of [-1, 1]) for (const sz of [-1.3, 1.2]) { const w = cyl(0.36, 0.36, 0.24, lam({ color: 0x1a1a1a }), tx + sx * 1.02, 0.36, tz + sz, root, 14); if (w) w.rotation.z = Math.PI / 2; } const l = sign('WAARDEVOL TRANSPORT', 2.6, 0.45, '#2a3a5a', '#f2c14e', 0, 0, 0, 40); l.position.set(tx - 1.16, 1.6, tz + 0.4); l.rotation.y = -Math.PI / 2; }
    // the shutter in front of the garage door
    const shut = new THREE.Group(); shut.userData.kit = true; shut.position.set(OX + 38, 0, Z0 + 25.5); root.add(shut);
    { const m = new THREE.Mesh(new THREE.BoxGeometry(2.05, 2.2, 0.3), lam({ color: 0x7a8288 })); m.position.y = 1.1; m.userData.kit = true; shut.add(m); for (let y = 0.2; y < 2.2; y += 0.3) { const r = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.03, 0.32), lam({ color: 0x555d64 })); r.position.y = y; r.userData.kit = true; shut.add(r); } }
    const shutS = solid(OX + 37, OX + 39, Z0 + 25, Z0 + 26);
    function shutter(closed) { shut.visible = closed; shutS.off = !closed; for (const x of [37, 38]) G[25][x] = closed ? 'q' : 'D'; }
    // the vault door: a round one on a hinge, with a wheel nobody has oiled
    const vd = new THREE.Group(); vd.userData.kit = true; vd.position.set(OX + 21, 0, Z0 + 7.6); root.add(vd); const wheel = new THREE.Group(), drill = new THREE.Group(), bit = new THREE.Group();
    { const add = (p, geo, m, x, y, z, rx = 0, rz = 0) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.rotation.set(rx, 0, rz); q.userData.kit = true; p.add(q); return q; }, S1 = lam({ color: 0xaab2ba }), S2 = lam({ color: 0x6a727a }), Y = lam({ color: 0xc8a040 });
      add(vd, new THREE.BoxGeometry(2.02, 2.2, 0.3), S2, 1, 1.1, 0); add(vd, new THREE.CylinderGeometry(0.98, 0.98, 0.42, 32), S1, 1, 1.1, 0.05, Math.PI / 2); add(vd, new THREE.CylinderGeometry(0.72, 0.72, 0.1, 32), S2, 1, 1.1, 0.27, Math.PI / 2);
      wheel.position.set(1, 1.1, 0.4); vd.add(wheel); add(wheel, new THREE.TorusGeometry(0.34, 0.045, 8, 24), Y, 0, 0, 0); for (let i = 0; i < 3; i++) add(wheel, new THREE.BoxGeometry(0.68, 0.05, 0.05), Y, 0, 0, 0, 0, i * Math.PI / 3);
      drill.position.set(1.45, 0.75, 0.55); vd.add(drill); add(drill, new THREE.BoxGeometry(0.26, 0.26, 0.42), lam({ color: 0xe8862c }), 0, 0, 0.2); add(drill, new THREE.BoxGeometry(0.08, 0.75, 0.08), S2, 0, -0.4, 0.2); bit.position.z = -0.12; drill.add(bit); add(bit, new THREE.BoxGeometry(0.07, 0.07, 0.3), S1, 0, 0, 0); }
    const vS = solid(OX + 21, OX + 23, Z0 + 7, Z0 + 8);
    let H0 = null, st = 'shut', t = 0, nT = 0, said = 0; // st: shut, drill, turning, open
    const vault = (closed) => { vS.off = !closed; for (const x of [21, 22]) G[7][x] = closed ? 'q' : '.'; };
    const reset = () => { st = 'shut'; t = nT = said = 0; vd.rotation.y = 0; wheel.rotation.z = 0; drill.visible = false; vault(true); };
    reset(); shutter(true);
    const at = new THREE.Vector3(OX + 22, 1.1, Z0 + 8.4), O = new THREE.Object3D(); O.position.copy(at); O.userData.kit = true; root.add(O);
    return { reset, night(h) { H0 = h; shutter(!(h && h.plan)); if (!h) reset(); },
      vaultSt: () => st, line: () => (st === 'drill' ? `DRILL ${Math.floor(t / DRILL * 100)}%` : st === 'shut' ? 'THE VAULT IS SHUT' : ''),
      use() { // what E does at the vault door (js/mission.js factionTarget)
        if (!H0 || st !== 'shut' || Math.hypot(player.position.x - at.x, player.position.z - at.z) > 1.7 || player.position.z < Z0 + 7.9) return null;
        return H0.plan ? { o: O, label: 'Kluis · 1-8-1-4, the code from the briefcase', act: () => { st = 'turning'; t = 0; popup(player.position, 'THE CODE FITS', '#8ad84a', true); beep(900, 0.04, 'square', 0.02); } }
          : { o: O, label: `Kluis · set the drill (${DRILL} s, they can hear it)`, act: () => { st = 'drill'; t = 0; nT = 3; drill.visible = true; popup(player.position, 'THE DRILL IS ON', '#e8862c', true); banner('THE DRILL IS ON', `${DRILL} seconds. Now and then somebody comes to listen: don't stand next to it.`, 3); beep(120, 0.5, 'sawtooth', 0.04); } }; },
      tick(dt) {
        if (st === 'drill') { t += dt; nT -= dt; bit.rotation.z += dt * 30; drill.position.x = 1.45 + Math.sin(t * 60) * 0.006; const d = Math.hypot(player.position.x - at.x, player.position.z - at.z);
          if ((said -= dt) <= 0) { said = 0.45; if (d < 22) beep(105 + Math.random() * 12, 0.42, 'sawtooth', 0.022 * Math.max(0.15, 1 - d / 22)); }
          if (nT <= 0) { nT = 9; alarm(at, 8); }
          if (t >= DRILL) { st = 'turning'; t = 0; drill.visible = false; popup(player.position, 'KLIK. THE VAULT IS OPEN', '#ffd23a', true); beep(660, 0.2, 'triangle', 0.05); } }
        else if (st === 'turning') { t += dt; const k = Math.min(1, t / 1.6); wheel.rotation.z = -t * 5; const u = Math.max(0, (k - 0.35) / 0.65); vd.rotation.y = -1.75 * u * u * (3 - 2 * u); if (k >= 1) { st = 'open'; vault(false); beep(90, 0.4, 'square', 0.03); } }
      } };
  },
};
