// Act 1, the night raid: Loempialaan (Oude Kaaswijk). De Hoge Loempia, Lowie Loempia's Lampas tower: a shoarma joint at street
// level and four storeys on top of it (Tristan 2026-11-29). Cousin Shooki got in through the basement the night before and cut
// every wire in the building, so the whole tower is dark. Every Lampas walks around with a torch, and the torch is how he sees:
// outside the beam he only notices Eddy when they bump into each other. Eddy has Shooki's night-vision goggles (N).
// Level data for the mission engine (js/mission.js); see spekbuurt.js for the coordinate conventions.
//
// The engine is one flat grid, so the storeys lie north of each other, joined by stairwells (walkable: the Lampas follow you
// up and down). def.storeys tells the engine where each storey begins and ends; only the one Eddy is on is drawn.
//
//   PENTHOUSE      voorkamer ─ penthouse (Lowie Loempia, 10 hits, the safe)
//        ↑ west stairs
//   3E TIJGERHOK   three tiger cages along the north wall: walk too close and a tiger roars (the guards come to look)
//        ↑ east stairs
//   2E CLUB        Club Kortsluiting: the dance floor runs on batteries and lights up under every foot (yours too)
//        ↑ west stairs
//   1E BAR LAMPJE  the regulars stand at the bar arguing (and see nothing past arm's length); a lounge in the west
//        ↑ east stairs
//   BEGANE GROND   the shoarma shop (front door), the kitchen, the hall with the dead lift (club door)
//
// Money bags (E): W 10.000 to 20.000 each (x10 with the 2026-12-06 rescale, like raid pay), one on every floor and two in the penthouse. Taken is taken: they stay gone.

import { puddles, glowSprite, STREET_FURN } from './props.js';

const W = 32, H = 69;
const CAGES = [[6, 11], [14, 19], [22, 27]]; // x of the side bars; the cages run rows 14-17, bars in front on row 17
const DANCE = { x0: 10, x1: 21, z0: 29, z1: 34 }; // the light-up dance floor (cells)
const BAGS = [ // [cell x, cell z, Wilders]
  [15.5, 54.5, 10000], [23.5, 41.5, 15000], [17.5, 27.5, 12000], [28.5, 21.5, 18000], [29.5, 2.5, 20000], [12.5, 5.5, 15000],
];

export default {
  id: 'loempialaan', name: 'Loempialaan', W, H, night: true, noDress: true,
  storeys: [ // grid rows; the boundaries are the middle of each stairwell
    { name: 'PENTHOUSE', sub: 'Lowie Loempia lives up here.', from: -40, to: 12.5 },
    { name: '3E VERDIEPING · HET TIJGERHOK', sub: 'Do not walk too close to the cages.', from: 12.5, to: 25.5 },
    { name: '2E VERDIEPING · CLUB KORTSLUITING', sub: 'The dance floor runs on batteries. It lights up under your feet.', from: 25.5, to: 38.5 },
    { name: '1E VERDIEPING · BAR LAMPJE', sub: 'The regulars are too drunk to look. Mostly.', from: 38.5, to: 51.5 },
    { name: 'BEGANE GROND', sub: 'Shoarma De Hoge Loempia', from: 51.5, to: Infinity },
  ],
  rooms: [ // name, x0, z0, x1, z1 (interior cells), floor
    ['ante', 1, 1, 8, 10, 'marble'], ['penthouse', 10, 1, 30, 10, 'gold'], ['stairs', 2, 11, 3, 13, 'steps'],
    ['tigers', 1, 14, 30, 23, 'zoo'], ['stairs', 28, 24, 29, 26, 'steps'],
    ['garderobe', 1, 27, 6, 36, 'carpet'], ['club', 8, 27, 30, 36, 'club'], ['stairs', 2, 37, 3, 39, 'steps'],
    ['lounge', 1, 40, 6, 49, 'carpet'], ['bar', 8, 40, 30, 49, 'wood'], ['stairs', 28, 50, 29, 52, 'steps'],
    ['kitchen', 1, 53, 18, 55, 'tiles'], ['shop', 1, 57, 18, 62, 'shoptile'], ['lobby', 20, 53, 30, 62, 'lobby'],
    ['street', 0, 64, 31, 68, 'cobble'],
  ],
  roomNames: { ante: 'VOORKAMER', penthouse: 'PENTHOUSE', stairs: 'TRAPPENHUIS', tigers: 'HET TIJGERHOK', garderobe: 'GARDEROBE', club: 'CLUB KORTSLUITING',
    lounge: 'LOUNGE', bar: 'BAR LAMPJE', kitchen: 'KEUKEN', shop: 'SHOARMA', lobby: 'HAL', street: 'LOEMPIALAAN' },
  minimap: true,
  layout({ carve, put, putR }) {
    // ground floor: the shop door (open), the club door into the hall, the windows
    carve(6, 63, 7, 63); putR(24, 63, 25, 63, 'D');
    putR(1, 63, 5, 63, '%'); putR(8, 63, 17, 63, '%'); putR(21, 63, 22, 63, '%'); putR(27, 63, 29, 63, '%');
    carve(0, 64, 0, 68); carve(31, 64, 31, 68);
    putR(10, 56, 11, 56, 'D'); putR(19, 59, 19, 60, 'D'); putR(19, 54, 19, 55, 'D'); // shop ↔ kitchen, shop ↔ hall, kitchen ↔ hall
    for (const [x, z0, z1] of [[28, 50, 52], [2, 37, 39], [28, 24, 26], [2, 11, 13]]) { putR(x, z0, x + 1, z0, 'D'); putR(x, z1, x + 1, z1, 'D'); } // a door at both ends of every stairwell
    putR(7, 44, 7, 45, 'D'); putR(7, 31, 7, 32, 'D'); putR(9, 5, 9, 6, 'D'); // lounge ↔ bar, garderobe ↔ club, voorkamer ↔ penthouse
    // BEGANE GROND: the counter with the spits, fridges, tables; steel tables in the kitchen; the dead lift and a desk in the hall
    putR(3, 59, 12, 59, 'K'); put(17, 57, 'F'); put(1, 57, 'F'); put(3, 61, 'T'); put(9, 61, 'T'); put(17, 62, 'p');
    putR(3, 53, 8, 53, 'w'); put(17, 53, 'F'); put(12, 55, 'C');
    putR(22, 53, 23, 53, 'E'); putR(25, 58, 27, 58, 'O'); put(30, 62, 'p'); put(20, 62, 'S');
    // 1E BAR LAMPJE: the bottle wall, the long bar, a pool table, tables; sofas in the lounge
    putR(12, 40, 24, 40, 'R'); putR(12, 43, 24, 43, 'B'); putR(22, 46, 23, 47, 'P'); put(10, 41, 'T'); put(28, 41, 'T'); put(28, 44, 'T'); put(10, 47, 'T');
    putR(5, 41, 6, 41, 'S'); putR(5, 48, 6, 48, 'S'); put(1, 49, 'p');
    // 2E CLUB KORTSLUITING: the DJ booth with speakers, a little bar, sofas; coat racks in the garderobe
    putR(13, 28, 18, 28, 'J'); put(11, 27, 'Y'); put(20, 27, 'Y'); put(11, 36, 'Y'); put(20, 36, 'Y');
    putR(25, 32, 28, 32, 'B'); putR(30, 29, 30, 30, 'S'); putR(30, 34, 30, 35, 'S');
    for (let z = 28; z <= 33; z++) put(1, z, 'R');
    // 3E HET TIJGERHOK: three cages (bars on three sides, the wall behind), the meat freezers, buckets
    for (const [a, b] of CAGES) { for (let z = 14; z <= 17; z++) { put(a, z, 'g'); put(b, z, 'g'); } putR(a + 1, 17, b - 1, 17, 'g'); }
    putR(30, 22, 30, 23, 'F'); put(30, 18, 'C'); put(1, 23, 'C');
    // PENTHOUSE: plants in the voorkamer; the aquarium, Lowie's desk, the safe, gold sofas
    put(1, 1, 'p'); put(8, 1, 'p'); put(1, 10, 'p'); put(8, 10, 'p');
    putR(11, 1, 13, 1, 'A'); putR(22, 4, 26, 4, 'O'); put(30, 1, 'V'); putR(12, 9, 14, 9, 'S'); putR(18, 9, 20, 9, 'S'); put(30, 6, 'p');
    // the street: lamps, bollards, bikes
    put(1, 67, 'l'); put(16, 67, 'l'); put(30, 67, 'l'); for (const x of [10, 15, 20, 29]) put(x, 64, 'o'); putR(12, 64, 13, 64, 'k');
  },
  furn: {
    ...STREET_FURN,
    K: { h: 1.05, cover: true, draw: ({ box, lam, root, n, cx, cz }) => { box(n - 0.06, 1.0, 0.9, lam({ color: 0xc2412d }), cx, 0.5, cz, root); box(n, 0.06, 1.0, lam({ color: 0xf3ecdc }), cx, 1.03, cz, root, false); } },
    B: { h: 1.1, cover: true, draw: ({ box, lam, root, n, cx, cz }) => { box(n - 0.04, 1.05, 0.8, lam({ color: 0x3a2214 }), cx, 0.525, cz, root); box(n, 0.06, 0.95, lam({ color: 0x8a5a2a }), cx, 1.08, cz, root, false); } },
    R: { color: 0x2a1a10 },
    S: { color: 0x8a1a3a },
    O: { color: 0x2a1a0a },
    E: { h: 2.4, cover: true, draw: ({ THREE, box, lam, root, n, cx, cz, signTex }) => { // the lift: steel doors, a hand-written sign
      box(n - 0.04, 2.3, 0.3, lam({ color: 0x8a9096 }), cx, 1.15, cz - 0.3, root); box(0.04, 2.2, 0.05, lam({ color: 0x3a3e44 }), cx, 1.1, cz - 0.13, root, false);
      const s = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.4), lam({ map: signTex([{ t: 'BUITEN WERKING', size: 40 }], '#f4f2ec', '#c8202a', 256, 128) })); s.position.set(cx, 1.4, cz - 0.12); root.add(s);
    } },
    J: { h: 1.15, cover: true, draw: ({ box, lam, root, n, cx, cz, x, OX }) => { // the DJ booth: a black front with a glitter strip, two decks
      box(n - 0.04, 1.1, 0.9, lam({ color: 0x141418 }), cx, 0.55, cz, root); box(n - 0.1, 0.08, 0.92, lam({ color: 0xb8a0d8 }), cx, 0.85, cz, root, false);
      for (const k of [1.2, n - 1.2]) { box(0.6, 0.06, 0.5, lam({ color: 0x2a2a30 }), OX + x + k, 1.13, cz - 0.1, root, false); } } },
    Y: { h: 1.8, cover: true, draw: ({ box, cyl, lam, root, cx, cz }) => { box(0.9, 1.8, 0.8, lam({ color: 0x1a1a1e }), cx, 0.9, cz, root); for (const y of [0.55, 1.3]) { const c = cyl(0.26, 0.26, 0.04, lam({ color: 0x3a3a40 }), cx, y, cz + 0.41, root, 16); c.rotation.x = Math.PI / 2; } } },
    A: { h: 1.6, cover: true, draw: ({ THREE, box, lam, root, n, cx, cz }) => { // the aquarium: a glass tank of blue water and gold fish
      box(n - 0.06, 0.6, 0.9, lam({ color: 0x1a1a1a }), cx, 0.3, cz, root);
      const tank = new THREE.Mesh(new THREE.BoxGeometry(n - 0.1, 0.9, 0.8), new THREE.MeshPhongMaterial({ color: 0x3a8ac8, transparent: true, opacity: 0.55, shininess: 100 })); tank.position.set(cx, 1.05, cz); root.add(tank);
      for (let k = 0; k < 5; k++) box(0.16, 0.08, 0.04, lam({ color: 0xe8a020 }), cx - n / 2 + 0.4 + k * 0.5, 0.9 + (k % 3) * 0.18, cz + ((k % 2) - 0.5) * 0.3, root, false);
    } },
    g: { h: 2.4, cover: false, draw: ({ THREE, cyl, box, lam, root, n, cz, x, z, OX, G }) => { // tiger cage bars: see and shoot through, no walking through
      const steel = lam({ color: 0x4a4e54 }), horiz = (G[z] && (G[z][x - 1] === 'g' || G[z][x + n] === 'g')) && n > 1 || (n === 1 && G[z] && (G[z][x - 1] === 'g' || G[z][x + 1] === 'g') && !(G[z - 1] && G[z - 1][x] === 'g'));
      for (let k = 0; k < n; k++) for (let i = 0; i < 3; i++) { const px = OX + x + k + (horiz ? 0.17 + i * 0.33 : 0.5), pz = cz + (horiz ? 0 : -0.33 + i * 0.33); cyl(0.025, 0.025, 2.4, steel, px, 1.2, pz, root, 6); }
      box(horiz ? n : 0.08, 0.08, horiz ? 0.08 : 1, steel, OX + x + n / 2, 2.38, cz, root, false);
    } },
  },
  floors: {
    marble: (g) => { g.fillStyle = '#e8e4dc'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#b8b0a0'; g.lineWidth = 1; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(Math.random() * 64, 0); g.bezierCurveTo(20, 20, 44, 40, Math.random() * 64, 64); g.stroke(); } g.strokeStyle = '#a89878'; g.lineWidth = 2; g.strokeRect(0, 0, 64, 64); },
    gold: (g) => { g.fillStyle = '#3a0e14'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#c8a040'; g.lineWidth = 2; g.strokeRect(6, 6, 52, 52); g.beginPath(); g.moveTo(32, 10); g.lineTo(54, 32); g.lineTo(32, 54); g.lineTo(10, 32); g.closePath(); g.stroke(); },
    zoo: (g) => { g.fillStyle = '#5a5240'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 160; i++) { g.fillStyle = ['#6a6048', '#4a4234', '#7a6a4a'][i % 3]; g.fillRect(Math.random() * 64, Math.random() * 64, 3, 2); } },
    carpet: (g) => { g.fillStyle = '#2a1a3a'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#3a2a4a'; for (let y = 0; y < 64; y += 16) for (let x = (y / 16) % 2 ? 0 : 8; x < 64; x += 16) g.fillRect(x, y, 8, 8); },
    club: (g) => { g.fillStyle = '#121216'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#1c1c22'; for (let i = 0; i < 64; i += 8) g.fillRect(i, 0, 1, 64); },
    wood: (g) => { for (let y = 0; y < 64; y += 8) { g.fillStyle = ['#4a2c1a', '#5a3620', '#3e2416'][(y / 8) % 3]; g.fillRect(0, y, 64, 8); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(0, y, 64, 1); g.fillRect((y * 7) % 64, y, 1, 8); } },
    steps: (g) => { for (let y = 0; y < 64; y += 16) { g.fillStyle = '#5a5048'; g.fillRect(0, y, 64, 12); g.fillStyle = '#2a2420'; g.fillRect(0, y + 12, 64, 4); } },
    tiles: (g) => { g.fillStyle = '#d8d4c8'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#9a9488'; g.lineWidth = 2; for (let i = 0; i <= 64; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 64); g.moveTo(0, i); g.lineTo(64, i); g.stroke(); } },
    shoptile: (g) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? '#f3ecdc' : '#c2412d'; g.fillRect(x * 16, y * 16, 16, 16); } },
    lobby: (g) => { g.fillStyle = '#2a2a2e'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#c8a040'; g.fillRect(0, 31, 64, 2); g.fillRect(31, 0, 2, 64); },
    cobble: (g) => { g.fillStyle = '#2e3036'; g.fillRect(0, 0, 64, 64); for (let y = 0; y < 64; y += 8) for (let x = (y / 8) % 2 ? 0 : 4; x < 64; x += 8) { g.fillStyle = ['#44423e', '#4e4a44', '#3c3a36'][(x + y) % 3]; g.fillRect(x + 1, y + 1, 6, 6); } },
  },
  floorRep: { marble: 1.6, gold: 1.4, zoo: 1.6, carpet: 1.2, club: 1.4, wood: 1.5, steps: 1, tiles: 1.4, shoptile: 1.2, lobby: 2, cobble: 1.6 },
  doorSigns: { '10,56': 'PERSONEEL', '28,52': 'TRAP ↑ BAR', '2,39': 'TRAP ↑ CLUB', '28,26': 'TRAP ↑ TIJGERS', '2,13': 'PENTHOUSE ↑', '24,63': 'CLUB' },
  neon: { ante: 0xe8c070, penthouse: 0xe8a33d, tigers: 0xe8862c, garderobe: 0xb8a0d8, club: 0xb8a0d8, lounge: 0xe8a33d, bar: 0xe8a33d, kitchen: 0xf2c14e, shop: 0xf3e6c8, lobby: 0xc8a040, stairs: 0x8a8a8a, street: 0x2a2a30 },
  lights: [[8, 60, 0xf3e6c8, 1.6], [10, 54, 0xf2c14e, 1.2], [25, 57, 0xc8a040, 1.3], [18, 45, 0xffb050, 1.5], [3, 45, 0xe8a33d, 1.0], [15, 31, 0xb8a0d8, 1.6], [26, 33, 0xb8a0d8, 1.2],
    [8, 19, 0xe8862c, 1.4], [22, 19, 0xe8862c, 1.4], [5, 5, 0xe8c070, 1.2], [20, 5, 0xe8a33d, 1.6]],
  mood: { bg: 0x04050a, fogNear: 22, fogFar: 58, hemi: 0.42, sun: 0.4, sky: 0xc8d0e8, ground: 0x2a2a30, wall: 0x6a5a50, cap: 0xa89a88, under: 0x1a1614 },
  van: { park: [14, 4.6], rot: Math.PI, from: W + 14, exit: [14.6, 3.0], solid: [10.7, 16.8, 3.45, 5.75] },
  start: [6.5, -0.8],
  bounds: [0.5, W - 0.3, -H, 10],
  validateFrom: [6, 66],
  bossLook: { cap: null, shirt: 0xd8a040, front: '#d8a040', pants: 0x1a1a1a, belly: 1.2, head: { hair: '#1a1410', glasses: true } },
  help: {}, // Shooki's help after every death (js/mission.js soft2off)
  spawns: [ // cell x, cell z, weapon, facing (0 = +z/south), room, boss, extra ({ route }: a patrol round, the torch sweeping the room)
    // BEGANE GROND
    [4, 58, 'bat', 0, 'shop'], [14, 61, 'makarov', -Math.PI / 2, 'shop'], [6, 54.5, 'bat', Math.PI / 2, 'kitchen'],
    [22.5, 55.5, 'makarov', Math.PI / 2, 'lobby', false, { route: [[22.5, 55.5, 2, Math.PI / 2], [29.5, 55.5, 2, Math.PI], [29.5, 61.5, 2, -Math.PI / 2], [22.5, 61.5, 2, 0]] }],
    // 1E BAR LAMPJE: two arguing pairs, the barman, a round through the lounge and one along the bar
    [15, 44.6, 'bat', Math.PI / 2, 'bar', false, { argue: 'a' }], [16.6, 44.6, 'makarov', -Math.PI / 2, 'bar', false, { argue: 'a' }],
    [25, 46.5, 'bat', 0, 'bar', false, { argue: 'b' }], [25, 48.5, 'makarov', Math.PI, 'bar', false, { argue: 'b' }],
    [19, 41.5, 'shotgun', 0, 'bar'],
    [3.5, 42, 'makarov', 0, 'lounge', false, { route: [[3.5, 42.5, 2.5, Math.PI / 2], [3.5, 47.5, 2.5, Math.PI / 2]] }],
    [11, 48.5, 'bat', Math.PI / 2, 'bar', false, { route: [[10.5, 48.5, 1.5, 0], [20.5, 48.5, 1.5, Math.PI]] }],
    // 2E CLUB KORTSLUITING
    [15.5, 27.5, 'makarov', 0, 'club'], [4, 30, 'bat', 0, 'garderobe'],
    [11, 30.5, 'bat', Math.PI / 2, 'club', false, { route: [[10.5, 30.5, 1, Math.PI / 2], [21.5, 30.5, 1, -Math.PI / 2]] }],
    [21, 33.5, 'makarov', -Math.PI / 2, 'club', false, { route: [[21.5, 33.5, 1, -Math.PI / 2], [10.5, 33.5, 1, Math.PI / 2]] }],
    [26, 29.5, 'bat', 0, 'club'], [26, 35, 'makarov', Math.PI, 'club'],
    // 3E HET TIJGERHOK
    [10, 19.5, 'makarov', Math.PI, 'tigers', false, { route: [[5.5, 19.5, 2, Math.PI], [25.5, 19.5, 2, Math.PI]] }],
    [29, 16, 'bat', -Math.PI / 2, 'tigers'], [4, 21, 'makarov', Math.PI / 2, 'tigers'], [16, 22, 'shotgun', Math.PI, 'tigers'],
    // PENTHOUSE
    [5, 4, 'makarov', 0, 'ante'], [5, 8, 'bat', Math.PI, 'ante'], [14, 7.5, 'makarov', Math.PI / 2, 'penthouse'], [28, 8, 'makarov', -Math.PI / 2, 'penthouse'],
    [24, 2.5, 'shotgun', 0, 'penthouse', true, 'lowie'],
  ],
  story: [
    { k: 'papers', at: [13.5, 53.6], read: ['STROOMSTORING', 'A note on the kitchen pass, in Lowie\'s handwriting: "Who cut the cables?? The fridges are going off. Nobody leaves until the lights are back."'] },
    { k: 'papers', at: [26.5, 57.6], read: ['GASTENLIJST', 'Tonight\'s list for Club Kortsluiting. Half the names are Lampas, the other half are "+1". Eddy Jr. is on it under "NIET BINNENLATEN".'] },
    { k: 'papers', at: [29.5, 15.5], read: ['VOERSCHEMA', 'Feeding chart for the tigers: Henk, Truus and Kleine Jan. "Kilo per dag. Niet te dichtbij komen. Ze brullen."'] },
    { k: 'papers', at: [24.5, 5.6], read: ['BRIEF VAN OOM JAN', '"Lowie. Your club costs more than it makes and your cats eat better than my men. Pay what you owe me. Jan van Kaas."'] },
  ],
  loot: [[1.5, 55.5], [29.5, 48.5], [5.5, 35.5], [1.5, 21.5], [29.5, 9.5]], // cell
  text: {
    area: 'OUDE KAASWIJK · LOEMPIALAAN',
    banner: ['DE HOGE LOEMPIA', 'Shooki cut the power. Press N for night vision. Stay out of the torch beams.'],
    objective: 'Take <b>De Hoge Loempia</b>, floor by floor, in the dark. They only see you <b>in their torch beam</b>: press <b>N</b> for night vision and stay out of it. Lowie Loempia is in the <b>penthouse</b>. Grab the <b>money bags</b> (E). <span style="color:#ffd36b">Leave nobody standing.</span>',
    objectiveOwned: 'Loempialaan is <b>yours</b>. The tower is dark and empty. Drive home in the <b>Oofmobiel</b>.',
    objectiveCleared: '<b style="color:#6ed36e">Loempialaan is yours.</b> Grab any spice crates and money bags (E), then drive home in the <b>Oofmobiel</b>.',
    resultsTitle: 'LOEMPIALAAN TAKEN',
    resultsHint: 'Five floors, one torch at a time. Grab the crates and money bags (E), then drive home.',
    ownedBanner: ['LOEMPIALAAN IS YOURS', 'Grab the crates and money bags, then drive home in the Oofmobiel.'],
    bossDown: ['LOWIE LOEMPIA IS DOWN', 'The tower is dark, and yours.'],
    bossTitle: 'Jan van Kaas\'s nephew. Takes ten hits.',
    tips: ['N switches the night-vision goggles on and off. The yellow beams are their torches: a Lampas only sees you down his beam, or when you walk right into him.',
      'Quiet guns keep it quiet: the MP5SD and the CZ with a suppressor. A loud shot brings the whole floor.',
      'The dance floor lights up under your feet, and then they see you without a torch. Go round it, or run.',
      'Walk past the tiger cages and the tigers roar. The guards come to see why.',
      'The regulars at the bar are busy arguing. Past arm\'s length they see nothing.',
      'Lowie Loempia takes ten hits. He keeps his shotgun.'],
  },
  decorate({ THREE, root, OX, Z0, G, box, cyl, lam, floorW, T, WALL_H, signTex, canvasTex, player, foes, popup, alarm, shake, bank, keep, beep }) {
    const sign = (t, w, h, bg, fg, x, y, z, ry = 0, size = 60) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), lam({ map: signTex([{ t, size }], bg, fg, 512, Math.round(512 * h / w)) })); m.position.set(x, y, z); m.rotation.y = ry; root.add(m); return m; };
    // the street and the houses across it; dark neighbours on both sides of the tower
    floorW(OX - 14, OX + W + 14, 0, 7.6, T.cobble, 1.6);
    for (let i = 0; i < 9; i++) { const c = [0x4a2a24, 0x3a2420, 0x5a3428, 0x2a2024][i % 4], h = 9 + (i * 3) % 4; box(6.2, h, 6, lam({ color: c }), OX - 12 + i * 6.6, h / 2, 11, root); }
    box(10, 9, 20, lam({ color: 0x2a2024 }), OX - 5, 4.5, Z0 + 59, root); box(10, 9, 20, lam({ color: 0x3a2420 }), OX + W + 5, 4.5, Z0 + 59, root);
    // the shop front and the club door (unlit: Shooki cut the power), a tall dead neon LOEMPIA sign on a pole
    sign('SHOARMA DE HOGE LOEMPIA', 9, 0.6, '#1a0e08', '#8a6a3a', OX + 9.5, WALL_H + 0.45, Z0 + 63.5, 0, 52);
    sign('CLUB KORTSLUITING ↑', 5, 0.5, '#120e1a', '#6a5a8a', OX + 25, WALL_H + 0.4, Z0 + 63.5, 0, 48);
    cyl(0.1, 0.12, 12, lam({ color: 0x1a1a1e }), OX + 19.5, 6, Z0 + 64.6, root, 8);
    'LOEMPIA'.split('').forEach((ch, i) => sign(ch, 0.9, 0.9, '#14100c', '#5a4a3a', OX + 19.5, 11 - i * 1.0, Z0 + 64.75, 0, 120));
    for (let x = -12; x < W + 14; x += 4) box(2, 0.01, 0.14, lam({ color: 0xf3e6c8 }), OX + x, 0.03, 4.6, root, false);
    const pl = []; for (let i = 0; i < 16; i++) pl.push([OX - 10 + Math.random() * (W + 20), -4 + Math.random() * 11, 0.3 + Math.random() * 0.5]); puddles(THREE, root, pl);
    // the stairwells: steps that climb, a dim exit sign on each landing
    for (const [x, z1] of [[28, 51], [2, 38], [28, 25], [2, 12]]) for (let k = 0; k < 4; k++) box(2, 0.04 + k * 0.03, 0.25, lam({ color: 0x6a6058 }), OX + x + 1, 0.04, Z0 + z1 + 0.85 - k * 0.25, root, false);
    // the bar: bottles on the shelves, beer taps
    for (let k = 0; k < 24; k++) cyl(0.05, 0.06, 0.3, lam({ color: [0x2a5a2a, 0x7a2e1a, 0xf2c14e, 0xf3e6c8][k % 4] }), OX + 12.3 + k * 0.53, 2.1, Z0 + 40.6, root, 8);
    for (let k = 0; k < 4; k++) cyl(0.04, 0.04, 0.4, lam({ color: 0xc8a040 }), OX + 16 + k * 0.8, 1.3, Z0 + 43.3, root, 6);
    // the penthouse: a leopard rug, gold frame of Lowie with a tiger
    { const rug = new THREE.Mesh(new THREE.PlaneGeometry(4, 2.6), lam({ map: canvasTex(128, 84, (g) => { g.fillStyle = '#d8a040'; g.fillRect(0, 0, 128, 84); for (let i = 0; i < 70; i++) { g.fillStyle = '#3a2410'; g.beginPath(); g.ellipse(Math.random() * 128, Math.random() * 84, 4, 3, Math.random() * 3, 0, 7); g.fill(); } }) }));
      rug.rotation.x = -Math.PI / 2; rug.position.set(OX + 17, 0.03, Z0 + 6); root.add(rug); }
    sign('LOWIE', 1.4, 0.9, '#c8a040', '#2a1a0a', OX + 24, 1.9, Z0 + 1.03, 0, 80);

    // ---- the dance floor: battery tiles that light up under whoever stands on them. Under Eddy, that means they see him.
    const tiles = [], tileGeo = new THREE.PlaneGeometry(0.94, 0.94), COLS = [0xff3aa0, 0x3ad8ff, 0xffd23a, 0x7aff5a, 0xb86aff];
    for (let z = DANCE.z0; z <= DANCE.z1; z++) for (let x = DANCE.x0; x <= DANCE.x1; x++) {
      const m = new THREE.Mesh(tileGeo, new THREE.MeshBasicMaterial({ color: COLS[(x * 3 + z * 7) % COLS.length], transparent: true, opacity: 0.05, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.position.set(OX + x + 0.5, 0.035, Z0 + z + 0.5); root.add(m); tiles.push({ m, x, z, k: 0 });
    }
    const onDance = (p) => { const x = p.x - OX, z = p.z - Z0; return x >= DANCE.x0 && x < DANCE.x1 + 1 && z >= DANCE.z0 && z < DANCE.z1 + 1; };
    let danceTold = false;

    // ---- the tigers: one in each cage, pacing behind the bars; walk close and it roars (the floor's guards come to look)
    const stripes = canvasTex(64, 32, (g) => { g.fillStyle = '#e8862c'; g.fillRect(0, 0, 64, 32); g.fillStyle = '#1a1210'; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(i * 7 + 2, 0); g.lineTo(i * 7 + 6, 0); g.lineTo(i * 7 + 3, 32); g.lineTo(i * 7 + 1, 32); g.fill(); } g.fillStyle = '#f4e8d0'; g.fillRect(0, 26, 64, 6); });
    const fur = lam({ map: stripes }), white = lam({ color: 0xf4e8d0 }), dark = lam({ color: 0x1a1210 });
    function tiger() {
      const g = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.45, 1.3), fur); body.position.y = 0.62; g.add(body);
      const head = new THREE.Group(); head.position.set(0, 0.82, 0.78); g.add(head);
      head.add(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.36), fur)); const snout = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.16), white); snout.position.set(0, -0.08, 0.22); head.add(snout);
      for (const s of [-1, 1]) { const ear = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.05), fur); ear.position.set(s * 0.15, 0.22, -0.05); head.add(ear); const eye = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 4), new THREE.MeshBasicMaterial({ color: 0xe8ff6a })); eye.position.set(s * 0.1, 0.06, 0.18); head.add(eye); }
      const legs = []; for (const [sx, sz] of [[-0.17, 0.45], [0.17, 0.45], [-0.17, -0.45], [0.17, -0.45]]) { const l = new THREE.Group(); l.position.set(sx, 0.45, sz); const m = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.45, 0.13), fur); m.position.y = -0.22; l.add(m); g.add(l); legs.push(l); }
      const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.025, 0.7, 6), dark); tail.position.set(0, 0.75, -0.85); tail.rotation.x = -0.9; g.add(tail);
      g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
      return { g, head, legs, tail };
    }
    const cats = CAGES.map(([a, b], i) => { const t = tiger(); const x0 = OX + a + 1.6, x1 = OX + b - 0.6; t.g.position.set(x0 + (x1 - x0) * (i / 2), 0, Z0 + 15.4); t.g.rotation.y = Math.PI / 2; root.add(t.g);
      return { ...t, x0, x1, dir: i % 2 ? -1 : 1, roar: 0, cd: 0, ph: i * 2, front: new THREE.Vector3((OX + a + OX + b + 1) / 2, 0, Z0 + 18) }; });

    // ---- money bags (E): taken is taken, also after a retry or the next visit
    const bagM = lam({ map: canvasTex(64, 64, (g) => { g.fillStyle = '#c8b48a'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#2a6a2a'; g.font = '900 40px Arial'; g.textAlign = 'center'; g.fillText('W', 32, 46); }) });
    const tasks = BAGS.map(([x, z, n], i) => {
      const g = new THREE.Group(); g.position.set(OX + x, 0, Z0 + z); root.add(g);
      const sack = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), bagM); sack.scale.set(1, 1.1, 0.9); sack.position.y = 0.3; g.add(sack);
      const knot = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.18, 8), lam({ color: 0xb8a078 })); knot.position.y = 0.66; g.add(knot);
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.52, 22), new THREE.MeshBasicMaterial({ color: 0x6ed36e, transparent: true, opacity: 0.55, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04; g.add(ring);
      return { pos: new THREE.Vector3(OX + x, 0, Z0 + z), obj: sack, label: `Grab the money bag (W ${n.toLocaleString('nl-NL')})`, optional: true, quiet: true, ring,
        act() { g.visible = false; (keep().bags || (keep().bags = {}))[i] = 1; bank(n, this.pos); },
        reset() { if (keep().bags && keep().bags[i]) this.done = true; g.visible = !this.done; } };
    });

    let t = 0;
    return {
      tasks,
      lit: (p) => onDance(p), // the engine asks: is Eddy lit up here? (the dance floor)
      tick(dt) {
        t += dt;
        // dance floor: every foot lights its tile, then it fades
        const feet = [player.position, ...foes().filter((e) => e.visible && e.userData.foe.alive).map((e) => e.position)];
        for (const tl of tiles) { let on = false; for (const p of feet) if (Math.floor(p.x - OX) === tl.x && Math.floor(p.z - Z0) === tl.z) { on = true; break; }
          tl.k = on ? 1 : Math.max(0, tl.k - dt * 1.6); tl.m.material.opacity = 0.05 + tl.k * 0.8 + Math.sin(t * 2 + tl.x + tl.z) * 0.02; }
        if (!danceTold && onDance(player.position)) { danceTold = true; popup(player.position, 'THE FLOOR LIGHTS UP!', '#ff7ad8', true); }
        // tigers: pace, swish, and roar at Eddy when he comes close to the bars
        for (const c of cats) {
          c.cd -= dt; c.ph += dt * 5;
          if (c.roar > 0) { c.roar -= dt; c.g.rotation.y = 0; c.head.scale.setScalar(1 + Math.sin(c.roar * 18) * 0.06); continue; }
          c.head.scale.setScalar(1);
          c.g.position.x += c.dir * dt * 0.9; if (c.g.position.x > c.x1) { c.g.position.x = c.x1; c.dir = -1; } if (c.g.position.x < c.x0) { c.g.position.x = c.x0; c.dir = 1; }
          c.g.rotation.y = c.dir > 0 ? Math.PI / 2 : -Math.PI / 2; c.legs.forEach((l, k) => { l.rotation.x = Math.sin(c.ph + (k % 2 ? Math.PI : 0) + (k > 1 ? Math.PI / 2 : 0)) * 0.45; }); c.tail.rotation.z = Math.sin(t * 2 + c.x0) * 0.4;
          const d = Math.hypot(player.position.x - c.front.x, player.position.z - c.front.z);
          if (d < 3.4 && c.cd <= 0 && player.position.z - Z0 < 24) { // (only on this floor)
            c.cd = 8; c.roar = 1.3; popup(c.front, 'GRRRAAAH!', '#ff8a2a', true); shake(0.25); alarm(c.front, 9);
            if (beep) { beep(90, 0.5, 'sawtooth', 0.07); setTimeout(() => beep(70, 0.6, 'sawtooth', 0.06), 120); } }
        }
        for (const b of tasks) if (!b.done) b.ring.material.opacity = 0.35 + Math.sin(t * 4 + b.pos.x) * 0.2;
      },
    };
  },
};
