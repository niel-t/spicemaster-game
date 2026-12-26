// De Grote Kraak, job 3 (js/kraak.js): the Rijkskruidmuseum in De Peperpijp, at night. Almost no guards, but:
//   light beams     BEAMS below. Gates blink on and off (they flicker just before they come on), one beam sweeps round the ship room like a
//                   lighthouse. Touching one: BEAM_ALARM on the meter, and whoever is near comes to look. Without the floor plan
//                   (opts.heist.plan) Eddy only sees the beams near him. With the power off (js/kraakpost.js stoppenkast) they are out
//   the bell        LV.clamp: with the alarm on the small paintings lock to the wall. Only what is off it, and the one on the old nail, still leaves
//   creaking floor  CREAK below: old boards. Step on one and it goes KRAAK, louder when he runs. The floor plan marks them in chalk
//   the watchman    FOE_TYPES.nachtwacht (js/mission.js): one old man with a torch who stops at one painting every round and talks to it.
//                   The painting is the thing Eddy came for (HEIST.special 'doek'): when the watchman comes back and it is gone, he rings the bell
//   grid 44 x 30: building x1-42 z1-24, front wall row 25, street z26-29. The dock door (37,25) is shut unless Eddy has the floor plan
// Loot order matters: the first 6 pieces are the stake Klein, 8 Groot, all 11 Alles of niks (js/kraak.js); the guards likewise 4, 5, 6.
import { glowSprite, puddles, STREET_FURN } from './props.js';
import { museumArt } from '../kroonding.js';

const W = 44, H = 30, N = Math.PI, E = Math.PI / 2, Wt = -Math.PI / 2;
export const BEAM_ALARM = 42, DOEK = [28, 1.62]; // DOEK: where Eddy stands to take the painting off the wall
// a gate: a -> b, on and off in seconds, ph = where in its rhythm it starts. A sweep: c, r, w (radians a second)
export const BEAMS = [
  { a: [12.5, 14], b: [12.5, 18], on: 3.0, off: 2.4, ph: 0 }, { a: [31.5, 14], b: [31.5, 18], on: 3.0, off: 2.4, ph: 2.6 },
  { a: [17, 8.4], b: [27, 8.4], on: 2.6, off: 2.2, ph: 0 }, { a: [17, 11.2], b: [27, 11.2], on: 2.6, off: 2.2, ph: 2.4 },
  { a: [1, 8.6], b: [12, 8.6], on: 2.8, off: 2.4, ph: 1.2 }, { a: [26.4, 1], b: [26.4, 2.9], on: 3.6, off: 2.4, ph: 0.6 }, { a: [26.4, 2.9], b: [31, 2.9], on: 3.6, off: 2.4, ph: 0.6 },
  { c: [37.5, 4.4], r: 4.6, w: 0.62 },
];
const CREAK = [[18, 9, 20, 9], [23, 10, 25, 10], [19, 12, 20, 12], [3, 10, 4, 10], [8, 11, 9, 11], [9, 7, 10, 7], [16, 3, 18, 3], [23, 2, 24, 3], [29, 4, 30, 4], [33, 6, 34, 6], [40, 2, 41, 2], [38, 10, 39, 10], [14, 9, 14, 9], [29, 10, 29, 10]];
const noise = (g, n, a) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * a})`; g.fillRect(Math.random() * 64, Math.random() * 64, 3, 3); } };
const FLOORS = {
  straat: (g) => { g.fillStyle = '#4a4844'; g.fillRect(0, 0, 64, 64); for (let y = 0; y < 64; y += 16) for (let x = (y / 16) % 2 ? 0 : 16; x < 64; x += 32) { g.fillStyle = ['#5a5852', '#54524c'][(x + y) % 2]; g.fillRect(x + 1, y + 1, 30, 14); } },
  terrazzo: (g) => { g.fillStyle = '#b8ae9c'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 240; i++) { g.fillStyle = ['#d8d0c0', '#8a7a68', '#a04a3a', '#6a7a6a'][i % 4]; g.fillRect(Math.random() * 64, Math.random() * 64, 2, 2); } g.strokeStyle = '#8a3a2a'; g.lineWidth = 2; g.strokeRect(1, 1, 62, 62); },
  parket: (g) => { for (let y = 0; y < 4; y++) { g.fillStyle = ['#8a5e36', '#7e5430'][y % 2]; g.fillRect(0, y * 16, 64, 16); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(0, y * 16, 64, 1); g.fillRect((y * 23) % 64, y * 16, 1, 16); } },
  tegel: (g) => { for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { g.fillStyle = '#e4e8ea'; g.fillRect(x * 32, y * 32, 32, 32); g.strokeStyle = '#3a5a9a'; g.lineWidth = 2; g.strokeRect(x * 32 + 1, y * 32 + 1, 30, 30); g.beginPath(); g.arc(x * 32 + 16, y * 32 + 16, 6, 0, 7); g.stroke(); } },
  beton: (g) => { g.fillStyle = '#5c5e60'; g.fillRect(0, 0, 64, 64); noise(g, 260, 0.12); },
};
const none = { draw: () => {} };

export default {
  id: 'kruidmuseum', name: 'Rijkskruidmuseum', W, H, hall: 'museum', noDress: true, joint: null, minimap: true,
  faction: 'SUPPOOSTEN', factionName: 'Suppoosten', foeHp: 1, foeCap: 0x2a2230,
  foeLooks: [{ front: '#3a2a3e', shirt: 0x3a2a3e, pants: 0x1c1a22 }, { front: '#4a2a2a', shirt: 0x4a2a2a, pants: 0x1c1a22 }],
  alertLines: ['Hé! Niet aanraken!', 'Het museum is gesloten!', 'Heeft u een museumkaart?!', 'Dat hangt daar niet voor niets!', 'Meneer! Geen flits!', 'De garderobe is dicht!'],
  rooms: [['nachtwacht', 13, 1, 30, 5, 'parket'], ['galerij', 17, 7, 26, 12, 'parket'], ['kabinet1', 13, 7, 15, 12, 'parket'], ['kabinet2', 28, 7, 30, 12, 'parket'], ['porselein', 1, 1, 11, 5, 'tegel'], ['specerij', 1, 7, 11, 12, 'parket'],
    ['schepen', 32, 1, 42, 7, 'parket'], ['atelier', 32, 9, 42, 12, 'beton'], ['gang', 1, 14, 42, 17, 'terrazzo'], ['winkel', 1, 19, 11, 24, 'parket'], ['entree', 13, 19, 29, 24, 'terrazzo'], ['laaddok', 31, 19, 42, 24, 'beton'], ['street', 0, 26, W - 1, H - 1, 'straat']],
  layout({ put, putR }) {
    for (const [x, z] of [[20, 25], [37, 25], [21, 18], [5, 18], [37, 18], [21, 13], [5, 13], [36, 13], [5, 6], [36, 8], [21, 6]]) putR(x, z, x + 1, z, 'D');
    for (const [x, z] of [[12, 21], [30, 21], [12, 3], [31, 3], [16, 9], [27, 9]]) putR(x, z, x, z + 1, 'D');
    for (const [x, z] of [[17, 20], [26, 20], [9, 14], [17, 17], [26, 17], [34, 14], [15, 23], [28, 23]]) put(x, z, 'u');
    // the corridor: marble spice heroes and showcases
    for (const [x, z] of [[3, 14], [15, 14], [28, 14], [40, 14]]) put(x, z, 'i'); for (const [x, z] of [[7, 17], [23, 17], [34, 17]]) putR(x, z, x + 1, z, 'a');
    // the Nachtwacht room and the gallery: benches to sit and look
    putR(18, 4, 20, 4, 'h'); putR(27, 4, 28, 4, 'h'); putR(21, 10, 22, 10, 'h'); put(17, 7, 'p'); put(26, 7, 'p'); put(13, 5, 'i'); put(18, 12, 'i'); put(25, 12, 'i');
    // porcelain and spice cabinets
    for (const [x, z] of [[3, 3], [8, 3]]) putR(x, z, x + 1, z, 'a'); putR(1, 9, 1, 11, 'j'); putR(11, 8, 11, 11, 'j'); putR(5, 10, 7, 10, 'a');
    // the ship room, the workshop, the shop, the entrance desk, the loading bay
    putR(37, 4, 38, 4, 'n'); put(33, 2, 'i'); put(42, 6, 'i'); put(34, 10, 'y'); put(40, 10, 'y'); putR(39, 12, 40, 12, 'O'); putR(3, 21, 5, 21, 'j'); putR(8, 21, 9, 21, 'j'); putR(1, 24, 2, 24, 'K');
    putR(20, 21, 23, 21, 'K'); put(13, 24, 'p'); put(29, 24, 'p'); putR(39, 20, 41, 22, 'q'); putR(32, 24, 34, 24, 'C');
    for (const [x, ch] of [[15, 'l'], [28, 'l'], [41, 'l'], [24, 'v']]) put(x, 29, ch);
  },
  furn: { ...STREET_FURN, q: { h: 2, cover: true, sight: true, ...none }, // q: closed (the art truck, the shutter)
    u: { h: 2.1, cover: true, sight: true, draw: ({ box, cyl, lam, root, cx, cz }) => { const M = lam({ color: 0xa85a42 }), S = lam({ color: 0xd8ccb0 }); box(0.62, 1.9, 0.62, M, cx, 1.0, cz, root); box(0.84, 0.16, 0.84, S, cx, 0.08, cz, root); box(0.78, 0.14, 0.78, S, cx, 2.05, cz, root, false); cyl(0.02, 0.02, 0.02, S, cx, 1, cz, root, 3); } },
    i: { h: 1.8, cover: true, sight: true, draw: ({ box, cyl, lam, root, cx, cz }) => { const M = lam({ color: 0xe4ded0 }), S = lam({ color: 0x8a8478 }); box(0.62, 0.7, 0.62, S, cx, 0.35, cz, root); cyl(0.17, 0.26, 0.62, M, cx, 1.0, cz, root, 10); cyl(0.13, 0.14, 0.26, M, cx, 1.44, cz, root, 10); cyl(0.22, 0.26, 0.06, M, cx, 1.58, cz, root, 12); } }, // a bust with a hat: one of the great spice sellers
    a: { h: 1.9, cover: true, sight: true, draw: ({ box, cyl, lam, root, n, cx, cz, x, OX }) => { const B = lam({ color: 0x4a2e1c }); box(n, 0.8, 0.62, B, cx, 0.4, cz, root); box(n - 0.06, 0.9, 0.5, lam({ color: 0x3a4a52, emissive: 0x14201c }), cx, 1.26, cz, root); box(n, 0.08, 0.62, B, cx, 1.75, cz, root); for (let k = 0; k < n * 2; k++) cyl(0.09, 0.12, 0.3, lam({ color: [0xe4e8f4, 0x3a5a9a, 0xd8a040][k % 3] }), OX + x + 0.28 + k * 0.48, 1.0, cz + 0.27, root, 10); } },
    j: { h: 1.9, cover: true, sight: true, draw: ({ box, lam, root, n, cx, cz, x, OX }) => { box(n, 1.9, 0.6, lam({ color: 0x5e3c22 }), cx, 0.95, cz, root); for (let k = 0; k < n * 3; k++) for (let y = 0; y < 3; y++) box(0.2, 0.3, 0.04, lam({ color: [0xc8641e, 0xe8b830, 0x8a3a1e, 0x6a7a3a, 0xb8a878][(k * 3 + y) % 5] }), OX + x + 0.18 + k * 0.32, 0.5 + y * 0.52, cz + 0.32, root, false); } },
    n: { h: 1.9, cover: true, sight: false, draw: ({ box, cyl, lam, root, n, cx, cz }) => { box(n, 0.7, 0.9, lam({ color: 0x4a2e1c }), cx, 0.35, cz, root); const S = lam({ color: 0xf4ecd8 }); box(1.4, 0.26, 0.4, lam({ color: 0x7a4a26 }), cx, 0.9, cz, root); for (const [d, h] of [[-0.45, 0.6], [0, 0.8], [0.45, 0.55]]) { cyl(0.02, 0.02, h + 0.2, lam({ color: 0x3a2412 }), cx + d, 1.1 + h / 2 - 0.1, cz, root, 6); box(0.34, h * 0.7, 0.03, S, cx + d, 1.15 + h / 2, cz, root, false); } } }, // the Halve Maen, full of pepper
    y: { h: 1.6, cover: false, draw: ({ box, lam, root, cx, cz }) => { const B = lam({ color: 0x9a7248 }); box(0.06, 1.6, 0.06, B, cx - 0.25, 0.8, cz, root); box(0.06, 1.6, 0.06, B, cx + 0.25, 0.8, cz, root); box(0.7, 0.8, 0.05, lam({ color: 0xd8ccb0 }), cx, 1.1, cz + 0.06, root); } } },
  floors: FLOORS, floorRep: { straat: 2.2, terrazzo: 2, parket: 2, tegel: 1.4, beton: 3 },
  hallCells: [], doorSigns: { '21,6': 'DE NACHTWACHT', '21,13': 'EREGALERIJ', '5,13': 'SPECERIJEN', '36,13': 'ATELIER' },
  roomNames: { nachtwacht: 'DE NACHTWACHT', galerij: 'EREGALERIJ', kabinet1: 'KABINET', kabinet2: 'KABINET', porselein: 'PORSELEIN', specerij: 'SPECERIJEN', schepen: 'SCHEPEN', atelier: 'ATELIER', gang: 'DE GANG', winkel: 'MUSEUMWINKEL', entree: 'ENTREE', laaddok: 'LAADDOK', street: 'DE PEPERPIJP' },
  neon: { street: 0xe8c868 },
  /* how well a guard sees goes by the brightest lamp: the Nachtwacht has it, the rest is half dark */ lights: [[14, 27.4, 0xffd8a0, 0.6], [36, 27.4, 0xffd8a0, 0.7], [21.5, 21.5, 0xffe8c8, 0.5], [5.5, 15.5, 0xffd8a0, 0.4], [21.5, 15.5, 0xffd8a0, 0.45], [38, 15.5, 0xffd8a0, 0.4], [20.5, 2.4, 0xfff0d0, 1.3], [28.3, 2, 0xffe0a0, 0.75], [21.5, 9.5, 0xffe8c8, 0.45], [6, 3, 0xd8e4ff, 0.5], [6, 9.6, 0xffc880, 0.45], [37.5, 4, 0xcfe4ff, 0.5], [37, 21.5, 0xf2efe6, 0.6]],
  mood: { bg: 0x0a0a10, fogNear: 34, fogFar: 82, hemi: 0.56, sun: 0.5, sky: 0xece6da, ground: 0x36302a, wall: 0x6a3a34, cap: 0xd8ccb0, under: 0x2a221e },
  dockGuard: 2, van: { park: [13, 4.6], rot: N, from: W + 14, exit: [13.6, 3.0], solid: [9.7, 15.8, 3.45, 5.75], park2: [30.5, 27.2, 33.3] },
  start: [6, -0.7], dockStart: [36.4, 20.4], bounds: [0.5, W - 0.3, -H, 10], validateFrom: [6, 27.5],
  posts: { uitkijk: [42.3, 16.6, Wt], stoppenkast: [1.5, 15.6, E], sjouwer: [18.6, 24.3, N] }, // js/kraakpost.js
  lootWord: ['piece', 'pieces', 'ART'], lootLook: 'doek', clamp: true, special: DOEK, // js/mission.js, js/kraakpost.js
  spawns: [[28, 2.9, 'fists', N, 'nachtwacht', false, 'nachtwacht'], // on his round (routes)
    [24, 19.6, 'bat', 0, 'entree', false, { route: [[14.4, 19.8, 8, N], [28.4, 22, 8, N]] }], [35, 21, 'bat', 0, 'laaddok', false, { route: [[34, 19.6, 5, 0], [36.5, 23.4, 5, N]] }],
    [20, 15.5, 'makarov', E, 'gang', false, { route: [[7, 15.5, 7, N], [36.5, 15.5, 7, N]] }], [6, 4.4, 'bat', 0, 'porselein', false, { route: [[2, 4.6, 8, N], [6, 11.6, 9, 0]] }], [40, 6.6, 'bat', 0, 'schepen', false, { route: [[41, 7.2, 8, Wt], [40.6, 11.5, 8, Wt]] }], [30, 27.4, 'bat', Wt, 'street', false, { route: [[25, 27.4, 5, N], [40, 27.4, 5, N]] }]],
  routes: { nachtwacht: [
    [28.4, 2.7, 17, N, ['Goedenavond, meneer.', 'Ze hebben je weer scheef gehangen.', 'Iedereen loopt je voorbij. Ik niet.', 'Wat een komijn, hè. Wat een komijn.', 'Die van hiernaast is groter. Jij bent beter.']],
    [15, 2.6, 3, 0, ['Jaja, De Nachtwacht. Dat ben ik.', 'Een heel grote schuur vol mannen met hoeden.']], [9.8, 4.7, 4, Wt, ['Servies van een ander.']], [6, 8, 2, 0], [10.5, 15.5, 4, 0, ['Koffie is op.', 'Mijn knieën kraken harder dan de vloer.']], [33.5, 15.8, 5, N, ['Alles rustig. Alles is altijd rustig.']], [21.8, 9.4, 2, N]] },
  loot: [[1.9, 1.7], [10.2, 1.7], [2.6, 7.7], [14.2, 11.7], [29.6, 11.7], [41.4, 1.7], [41.6, 11.6], [14, 1.7], [32.6, 11.6], [1.8, 19.8], [10.4, 12.2]],
  text: { area: 'DE PEPERPIJP · RIJKSKRUIDMUSEUM', banner: ['RIJKSKRUIDMUSEUM', 'Four hundred years of spice. And one man with cumin who should hang at home.'], resultsTitle: 'THE MUSEUM IS CLOSED',
    objective: 'Take <b>Great-great-grandfather</b> off the wall, right of De Nachtwacht, and carry the <b>small pieces</b> to the Oofmobiel. Wait for the <b>red beams</b> to go out, and walk round the boards that creak.', objectiveOwned: 'Drive home in the <b>Oofmobiel</b>.', objectiveCleared: 'Carry the art out, then drive home in the <b>Oofmobiel</b>.', ownedBanner: ['NOBODY LEFT', 'Carry the art out.'],
    resultsHint: 'Drive home.', bossDown: ['DOWN', ''],
    tips: ['A beam flickers just before it comes on. Go when it goes out.', 'The night watchman stops at the painting every round. When he comes back and it is gone, he rings the bell.', 'When the bell goes, steel clamps hold the small paintings to the wall. What is in your bag is yours.', 'Old boards creak. Running over them creaks louder.'] },
  decorate(ctx) {
    const { THREE, root, OX, Z0, G, floorW, T, signTex, neonRect, box, cyl, lam, solid, player, popup, alarm, beep, foes, canvasTex, ray, raise, hs, say } = ctx;
    const sign = (t, w, h, bg, fg, x, y, z, size = 60) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: signTex([{ t, size }], bg, fg, 512, Math.round(512 * h / w)) })); m.position.set(OX + x, y, Z0 + z); root.add(m); return m; };
    floorW(OX - 14, OX + W + 14, 0, 2.6, T.paving, 1.5); floorW(OX - 14, OX + W + 14, 2.6, 8.4, T.asphalt, 4);
    // the front: brick, two stone doorposts, and a bike rack, because everybody cycles through this museum
    { const B = lam({ color: 0x8a4a38 }), S = lam({ color: 0xd8ccb0 }); for (const x of [17.6, 24.4]) { box(1, 3.4, 0.7, B, OX + x, 1.7, Z0 + 26.35, root); box(1.2, 0.2, 0.9, S, OX + x, 3.4, Z0 + 26.35, root); box(1.2, 0.2, 0.9, S, OX + x, 0.1, Z0 + 26.35, root); } box(7.8, 0.4, 0.7, S, OX + 21, 3.7, Z0 + 26.35, root); }
    sign('RIJKSKRUIDMUSEUM', 7, 0.62, '#d8ccb0', '#3a2a1a', 21, 3.0, 26.5, 60); neonRect(root, OX + 21, 3.0, 7.2, 0.76, Z0 + 26.54, 0xe8c868); { const gl = glowSprite(THREE, 0xe8c868, 8, 3, 0.3); gl.position.set(OX + 21, 1.7, Z0 + 27.2); root.add(gl); }
    sign('KUNST · VOORZICHTIG', 3, 0.42, '#f2c14e', '#23262e', 38, 2.6, 26.03, 40); sign('FIETSEN LOPEN HIER GEWOON DOOR', 4, 0.42, '#1f4a34', '#f4efdc', 21, 2.6, 18.03, 30); sign('NIET LEUNEN', 2.4, 0.4, '#f2efe6', '#a02018', 9.2, 2.6, 13.03, 40);
    puddles(THREE, root, [[OX + 10, Z0 + 27.6, 0.8], [OX + 27, Z0 + 28.4, 0.6]]);
    { const m = lam({ color: 0x8a9096 }); for (let k = 0; k < 5; k++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.025, 6, 16, Math.PI), m); r.position.set(OX + 30 + k * 0.6, 0.02, Z0 + 26.6); r.rotation.y = Math.PI / 2; root.add(r); } }
    // the walls: De Nachtwacht and the rest, one picture sheet and one mesh
    const ART = museumArt(THREE, canvasTex);
    root.add(ART.wall([ // [picture, x, z of the wall's face, width, y]
      ['nacht', 20.5, 1, 6.2, 1.28], ['still', 15.6, 1, 1.1, 1.2], ['molen', 24.9, 1, 1.0, 1.2], ['dame', 18.6, 7, 0.8, 1.25], ['schip', 24.2, 7, 1.2, 1.2], ['still', 14.5, 7, 0.9, 1.25], ['molen', 29.5, 7, 0.9, 1.25], ['dame', 3, 7, 0.8, 1.25], ['still', 8.6, 7, 1.1, 1.2],
      ['schip', 34.6, 1, 1.5, 1.2], ['schip', 39.8, 1, 1.5, 1.2], ['molen', 12, 14, 1.0, 1.25], ['dame', 18.8, 14, 0.8, 1.25], ['still', 25.2, 14, 1.1, 1.2], ['molen', 32.4, 14, 1.0, 1.25], ['dame', 41, 19, 0.8, 1.25], ['nacht', 7.8, 19, 1.4, 1.2]], OX, Z0));
    // red ropes in front of De Nachtwacht, the easels' lamps, the fuse cupboard, a step for the lookout
    { const Go = lam({ color: 0xc8a040 }), R = lam({ color: 0x9a1e2a }); for (const x of [17.6, 19.5, 21.5, 23.4]) { cyl(0.03, 0.03, 0.8, Go, OX + x, 0.4, Z0 + 2.1, root, 8); cyl(0.13, 0.15, 0.04, Go, OX + x, 0.02, Z0 + 2.1, root, 12); } for (const [x, n] of [[18.55, 1.8], [22.45, 1.8]]) box(n, 0.05, 0.05, R, OX + x, 0.62, Z0 + 2.1, root, false); }
    box(0.16, 1.2, 0.9, lam({ color: 0x8a9096 }), OX + 1.1, 1.2, Z0 + 15.6, root); box(0.02, 0.3, 0.3, lam({ color: 0xf2c14e, emissive: 0x3a2a00 }), OX + 1.2, 1.35, Z0 + 15.6, root, false);
    box(0.7, 0.3, 0.5, lam({ color: 0x9a7a4a }), OX + 42.4, 0.15, Z0 + 15.8, root);
    // the art truck in the loading bay
    { const tx = OX + 40.5, tz = Z0 + 21.6, B = lam({ color: 0x5a2a4a }); box(2.3, 1.8, 2.3, B, tx, 1.3, tz + 0.2, root); box(2.1, 1.3, 0.8, B, tx, 0.95, tz - 1.35, root); box(1.8, 0.4, 0.06, lam({ color: 0x9ad0ff }), tx, 1.3, tz - 1.77, root, false); for (const sx of [-1, 1]) for (const sz of [-1.1, 0.9]) { const w = cyl(0.36, 0.36, 0.24, lam({ color: 0x1a1a1a }), tx + sx * 1.02, 0.36, tz + sz, root, 14); if (w) w.rotation.z = Math.PI / 2; } const l = sign('VAN DOEK & ZN', 2.0, 0.45, '#5a2a4a', '#f2d060', 0, 0, 0, 52); l.position.set(tx - 1.16, 1.6, tz + 0.2); l.rotation.y = -Math.PI / 2; }
    // the shutter in front of the dock door
    const shut = new THREE.Group(); shut.userData.kit = true; shut.position.set(OX + 38, 0, Z0 + 25.5); root.add(shut);
    { const m = new THREE.Mesh(new THREE.BoxGeometry(2.05, 2.2, 0.3), lam({ color: 0x7a8288 })); m.position.y = 1.1; m.userData.kit = true; shut.add(m); }
    const shutS = solid(OX + 37, OX + 39, Z0 + 25, Z0 + 26);
    function shutter(closed) { shut.visible = closed; shutS.off = !closed; for (const x of [37, 38]) G[25][x] = closed ? 'q' : 'D'; }
    // the boards that creak: a shade lighter and a little crooked; the chalk round them comes with the floor plan
    const boards = [], creakAt = new Set(), chalk = new THREE.Group(); chalk.userData.kit = true; root.add(chalk);
    { const P = [], U = [], C = []; for (const [x0, z0, x1, z1] of CREAK) { for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { creakAt.add(x + ',' + z); boards.push([x, z]); const s = (x * 7 + z * 3) % 2 ? 0.05 : -0.05, a = [OX + x + 0.03, Z0 + z + 0.05 + s], b = [OX + x + 0.97, Z0 + z + 0.05 - s], c = [OX + x + 0.97, Z0 + z + 0.95 - s], d = [OX + x + 0.03, Z0 + z + 0.95 + s]; for (const [q, u, v] of [[a, 0, 1], [c, 1, 0], [b, 1, 1], [a, 0, 1], [d, 0, 0], [c, 1, 0]]) { P.push(q[0], 0.022, q[1]); U.push(u, v); } }
      const X0 = OX + x0 - 0.04, X1 = OX + x1 + 1.04, Y0 = Z0 + z0 - 0.04, Y1 = Z0 + z1 + 1.04, w = 0.06; for (const [p0, q0, p1, q1] of [[X0, Y0, X1, Y0 + w], [X0, Y1 - w, X1, Y1], [X0, Y0, X0 + w, Y1], [X1 - w, Y0, X1, Y1]]) C.push(p0, 0.03, q0, p1, 0.03, q1, p1, 0.03, q0, p0, 0.03, q0, p0, 0.03, q1, p1, 0.03, q1); }
      const geo = (p, u) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); if (u) g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.computeVertexNormals(); return g; };
      const tex = canvasTex(64, 64, (g) => { for (let y = 0; y < 3; y++) { g.fillStyle = ['#a87a48', '#b48652', '#9c7040'][y]; g.fillRect(0, y * 21 + 1, 64, 20); g.fillStyle = 'rgba(20,10,0,.75)'; g.fillRect(0, y * 21, 64, 3); } g.fillStyle = '#3a2612'; for (const [x, y] of [[5, 11], [58, 11], [5, 32], [58, 32], [5, 53], [58, 53]]) { g.beginPath(); g.arc(x, y, 2, 0, 7); g.fill(); } });
      const m = new THREE.Mesh(geo(P, U), lam({ map: tex })); m.userData.kit = true; m.receiveShadow = true; root.add(m);
      const c = new THREE.Mesh(geo(C), new THREE.MeshBasicMaterial({ color: 0xfff4d0, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide })); c.userData.kit = true; chalk.add(c); }
    // the beams: one mesh for all of them (a thin core, a soft glow, a lamp at each end), rewritten every frame
    const NB = BEAMS.length, Q = NB * 4, pos = new Float32Array(Q * 18), col = new Float32Array(Q * 18), bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); bg.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const bm = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false })); bm.frustumCulled = false; bm.renderOrder = 3; bm.userData.kit = true; root.add(bm);
    { const M = lam({ color: 0x23262e }); for (const b of BEAMS) if (b.a) for (const [x, z] of [b.a, b.b]) box(0.18, 0.62, 0.18, M, OX + x, 0.31, Z0 + z, root); }
    const quad = (i, x0, z0, x1, z1, w, y, r, g, b) => { const l = Math.hypot(x1 - x0, z1 - z0) || 1, nx = -(z1 - z0) / l * w, nz = (x1 - x0) / l * w; pos.set([x0 + nx, y, z0 + nz, x1 - nx, y, z1 - nz, x1 + nx, y, z1 + nz, x0 + nx, y, z0 + nz, x0 - nx, y, z0 - nz, x1 - nx, y, z1 - nz], i * 18); for (let k = 0; k < 6; k++) { col[i * 18 + k * 3] = r; col[i * 18 + k * 3 + 1] = g; col[i * 18 + k * 3 + 2] = b; } };
    const LIVE = BEAMS.map((b) => ({ on: false, soon: false, s: b.a ? [OX + b.a[0], Z0 + b.a[1], OX + b.b[0], Z0 + b.b[1]] : [OX + b.c[0], Z0 + b.c[1], 0, 0] }));
    const segD = (px, pz, [x0, z0, x1, z1]) => { const dx = x1 - x0, dz = z1 - z0, u = Math.max(0, Math.min(1, ((px - x0) * dx + (pz - z0) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(px - x0 - dx * u, pz - z0 - dz * u); };
    const side = (px, pz, [x0, z0, x1, z1]) => (x1 - x0) * (pz - z0) - (z1 - z0) * (px - x0);
    let H0 = null, t = 0, hitT = 0, cell = '', lx = 0, lz = 0, miss = 0, hits = 0, creaks = 0;
    const reset = () => { t = hitT = miss = hits = creaks = 0; cell = ''; lx = player.position.x; lz = player.position.z; };
    reset(); shutter(true); chalk.visible = false;
    const doekGone = () => { const s = hs().special; return !!(s && s.kind === 'doek' && s.taken); };
    function beams(dt) {
      t += dt; hitT -= dt; const p = player.position, dark = hs().dark, all = !H0 || H0.plan;
      BEAMS.forEach((b, i) => { const L = LIVE[i], s = L.s;
        if (b.a) { const k = (t + b.ph) % (b.on + b.off); L.on = k < b.on; L.soon = !L.on && k > b.on + b.off - 0.55; } else { const a = t * b.w; const R = ray(s[0], s[1], Math.sin(a), Math.cos(a), b.r); s[2] = s[0] + Math.sin(a) * R; s[3] = s[1] + Math.cos(a) * R; L.on = true; }
        if (dark) L.on = L.soon = false;
        const d = segD(p.x, p.z, s), v = all ? 1 : Math.max(0, Math.min(1, (8.5 - d) / 3)), k = (L.on ? 1 : L.soon && Math.floor(t * 14) % 2 ? 0.35 : 0) * v, e = L.on || L.soon ? [1 * v, 0.1 * v, 0.06 * v] : dark ? [0, 0, 0] : [0.1 * v, 0.8 * v, 0.2 * v];
        quad(i * 4, s[0], s[1], s[2], s[3], 0.035, 0.56, k, k * 0.3, k * 0.24); quad(i * 4 + 1, s[0], s[1], s[2], s[3], 0.2, 0.55, k * 0.34, k * 0.02, k * 0.02);
        quad(i * 4 + 2, s[0] - 0.1, s[1], s[0] + 0.1, s[1], 0.1, 0.66, ...e); quad(i * 4 + 3, s[2] - 0.1, s[3], s[2] + 0.1, s[3], 0.1, 0.66, ...(b.a ? e : [0, 0, 0]));
        if (!H0 || !L.on || hitT > 0 || hs().loud || hs().died) return;
        const a0 = side(lx, lz, s), a1 = side(p.x, p.z, s), len = Math.hypot(s[2] - s[0], s[3] - s[1]) || 1, near = d < 0.24 || (b.a && a0 * a1 < 0 && d < 0.7 && Math.abs(a0) / len < 1);
        if (near) { hitT = 1.6; hits++; raise(BEAM_ALARM); popup(p, 'PIEP! THROUGH THE BEAM', '#ff5a40', true); beep(1240, 0.12, 'square', 0.06); setTimeout(() => beep(1240, 0.2, 'square', 0.06), 170); alarm(p, 13); } });
      bg.attributes.position.needsUpdate = bg.attributes.color.needsUpdate = true;
    }
    function floor(dt) {
      const p = player.position, x = Math.floor(p.x - OX), z = Math.floor(p.z - Z0), c = x + ',' + z, v = Math.hypot(p.x - lx, p.z - lz) / Math.max(dt, 1e-4);
      if (c !== cell) { cell = c; if (creakAt.has(c) && v > 0.8 && v < 30) { creaks++; const run = v > 5.2, soft = H0.shoes ? 0.6 : 1; popup(p, run ? 'KRAAAAK!' : 'KRAAK', '#e8a33d', run); beep(190, 0.14, 'sawtooth', run ? 0.06 : 0.035); setTimeout(() => beep(120, 0.18, 'sawtooth', run ? 0.05 : 0.03), 90); alarm(p, (run ? 11 : 6) * soft); if (run) raise(5); } }
      lx = p.x; lz = p.z;
    }
    function watch(dt) { // he comes back to the wall and there is only a nail
      if (!doekGone() || hs().loud || hs().died) return; const e = foes()[0], f = e && e.userData.foe; if (!f || !f.alive || !e.visible || f.down > 0 || f.state === 'chase') return;
      const d = Math.hypot(e.position.x - OX - DOEK[0], e.position.z - Z0 - 2.4); if (d > 4.2 && !miss) return;
      if (!miss) { miss = 1e-6; say(e.userData.bubble, 'Goedenavond, mene...', '#cbb8ec'); return; }
      const was = miss; miss += dt; if (was < 1.5 && miss >= 1.5) { say(e.userData.bubble, 'Waar is hij? WAAR IS HIJ?!', '#ff7a1a'); popup(e.position, 'HE MISSES THE PAINTING', '#ff7a1a', true); }
      if (miss >= 3.2) { say(e.userData.bubble, 'MIJN KOMIJNMAN!', '#ff3a2a'); raise(200); }
    }
    return { reset, night(h) { H0 = h; shutter(!(h && h.plan)); chalk.visible = !!(h && h.plan); reset(); },
      line: () => (doekGone() ? (hs().banked.includes('doek') ? 'GREAT-GREAT-GRANDFATHER ✓' : hs().bag.includes('doek') ? 'THE PAINTING: TO THE VAN' : 'THE PAINTING IS ON ITS WAY') : 'THE PAINTING HANGS BY DE NACHTWACHT'),
      vaultSt: () => ({ t, dark: !!hs().dark, on: LIVE.map((l) => l.on), segs: LIVE.map((l) => l.s.slice()), hits, creaks, miss, creak: [...creakAt] }),
      tick(dt) { if (dt > 0) { beams(dt); if (H0) { watch(dt); floor(dt); } } } };
  },
};
