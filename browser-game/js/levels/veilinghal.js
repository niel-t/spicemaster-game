// De Grote Kraak, job 1 (js/kraak.js): De Kruidenveiling in Aalsmeer, the night before the big saffron auction. Long trains of flower
// carts ride round the hall on a rail in the floor, all night, by themselves. They are moving cover: they block sight and bullets, and
// they stop for a guard (he wears the yellow tag) but not for Eddy, who gets shoved aside with a lot of noise.
//   grid 44 x 30: building x1-42 z1-24, front wall row 25, street z26-29
//   the front door is on the left. The dock door on the right (36,25) has a shutter down, unless Eddy has the floor plan (opts.heist.plan)
// Loot order matters: the first 9 crates are the stake Klein, 14 are Groot, all 18 Alles of niks (js/mission.js enter, HEIST.lootN); the guards likewise.
import { glowSprite, puddles, STREET_FURN } from './props.js';

const W = 44, H = 30, N = Math.PI, E = Math.PI / 2, Wt = -Math.PI / 2;
const RAIL = { x0: 2.5, x1: 40.5, z0: 9.5, z1: 15.5 }, V = 2.1, GAP = 1.16, CARTS = 6, TRAINS = 3;
const LX = RAIL.x1 - RAIL.x0, LZ = RAIL.z1 - RAIL.z0, LOOP = 2 * (LX + LZ);
export function railAt(s) { // metres along the loop, clockwise from the north-west corner -> [x, z, heading]
  s = ((s % LOOP) + LOOP) % LOOP;
  if (s < LX) return [RAIL.x0 + s, RAIL.z0, E]; s -= LX; if (s < LZ) return [RAIL.x1, RAIL.z0 + s, 0]; s -= LZ;
  if (s < LX) return [RAIL.x1 - s, RAIL.z1, Wt]; s -= LX; return [RAIL.x0, RAIL.z1 - s, N];
}
const noise = (g, n, a) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * a})`; g.fillRect(Math.random() * 64, Math.random() * 64, 3, 3); } };
const FLOORS = {
  straat: (g) => { g.fillStyle = '#4a4844'; g.fillRect(0, 0, 64, 64); for (let y = 0; y < 64; y += 16) for (let x = (y / 16) % 2 ? 0 : 16; x < 64; x += 32) { g.fillStyle = ['#5a5852', '#54524c'][(x + y) % 2]; g.fillRect(x + 1, y + 1, 30, 14); } },
  hal: (g) => { g.fillStyle = '#5c625e'; g.fillRect(0, 0, 64, 64); noise(g, 260, 0.12); },
  ontvangst: (g) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? '#dfe4da' : '#c4ccbe'; g.fillRect(x * 16, y * 16, 16, 16); } },
  tapijt: (g) => { g.fillStyle = '#1f4a34'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 260; i++) { g.fillStyle = ['#255640', '#1a3f2c'][i % 2]; g.fillRect(Math.random() * 64, Math.random() * 64, 2, 2); } },
  koud: (g) => { g.fillStyle = '#c8d8e0'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#9ab0bc'; g.lineWidth = 2; g.strokeRect(0, 0, 32, 32); g.strokeRect(32, 32, 32, 32); noise(g, 60, 0.05); },
  aarde: (g) => { g.fillStyle = '#5a4430'; g.fillRect(0, 0, 64, 64); noise(g, 260, 0.2); g.fillStyle = '#8a8478'; g.fillRect(0, 26, 64, 12); },
};
const none = { draw: () => {} };

export default {
  id: 'veilinghal', name: 'De Kruidenveiling', W, H, hall: 'veiling', noDress: true, joint: null, minimap: true,
  faction: 'BEVEILIGING', factionName: 'Beveiliging', foeHp: 1, foeCap: 0x1d2b3a,
  foeLooks: [{ front: '#1d2b3a', shirt: 0x1d2b3a, pants: 0x14181e }, { front: '#e8d23a', shirt: 0xe8d23a, pants: 0x1d2b3a }, { front: '#2a3d50', shirt: 0x2a3d50, pants: 0x14181e }],
  alertLines: ['Hé! De veiling is dicht!', 'Dat is geen bloemist!', 'Blijf van die saffraan af!', 'Code geel! Code... saffraan!', 'Heeft u een klantnummer?!', 'Collega! Achter de tulpen!'],
  rooms: [['ontvangst', 1, 19, 10, 24, 'ontvangst'], ['tribune', 12, 19, 30, 24, 'tapijt'], ['laaddok', 32, 19, 42, 24, 'hal'], ['hal', 1, 7, 42, 17, 'hal'],
    ['kantoor', 1, 1, 12, 5, 'ontvangst'], ['koelcel', 14, 1, 28, 5, 'koud'], ['kas', 30, 1, 42, 5, 'aarde'], ['street', 0, 26, W - 1, H - 1, 'straat']],
  layout({ put, putR }) {
    for (const [x, z] of [[5, 25], [36, 25], [4, 18], [20, 18], [36, 18], [6, 6], [17, 6], [25, 6], [36, 6]]) putR(x, z, x + 1, z, 'D');
    for (const [x, z] of [[11, 21], [31, 21], [13, 3], [29, 3]]) putR(x, z, x, z + 1, 'D');
    // the hall: racks in the middle of the loop, two rows with three ways through
    for (const z of [11, 13]) for (const [a, b] of [[5, 10], [13, 19], [23, 29], [32, 37]]) putR(a, z, b, z, 'R');
    // reception, the stand with the seats, the dock with its truck
    putR(2, 21, 3, 21, 'K'); put(1, 24, 'p'); put(10, 24, 'p'); putR(5, 21, 6, 21, 'S');
    for (const z of [21, 23]) { putR(14, z, 19, z, 'u'); putR(22, z, 27, z, 'u'); }
    putR(39, 20, 41, 23, 'q'); putR(33, 24, 34, 24, 'C'); put(42, 19, 'X');
    // offices, the cold store, the greenhouse
    putR(3, 3, 5, 3, 'O'); putR(8, 3, 9, 3, 'O'); putR(4, 1, 6, 1, 'F'); put(12, 5, 'p');
    putR(16, 3, 19, 3, 'R'); putR(22, 3, 25, 3, 'R');
    for (const x of [33, 39]) putR(x, 2, x, 3, 'g'); put(30, 1, 'p'); put(42, 5, 'p');
    for (const [x, ch] of [[15, 'l'], [28, 'l'], [41, 'l'], [22, 'v']]) put(x, 29, ch);
  },
  furn: { ...STREET_FURN, q: { h: 2, cover: true, sight: true, ...none }, k: { h: 1.5, cover: true, sight: true, ...none }, // q: closed (the truck, the shutter); k: where a train is right now
    u: { h: 0.8, cover: true, draw: ({ box, lam, root, n, cx, cz, x, OX }) => { box(n, 0.42, 0.5, lam({ color: 0x24563c }), cx, 0.21, cz, root); box(n, 0.5, 0.1, lam({ color: 0x2c6a4a }), cx, 0.6, cz + 0.24, root); for (let k = 0; k < n; k++) box(0.05, 0.1, 0.5, lam({ color: 0xc8b070 }), OX + x + k + 0.02, 0.5, cz, root, false); } },
    g: { h: 0.9, cover: true, draw: ({ box, lam, root, n, cx, cz, x, OX }) => { box(n, 0.7, 0.9, lam({ color: 0x8a6a42 }), cx, 0.35, cz, root); box(n - 0.1, 0.08, 0.8, lam({ color: 0x3a2618 }), cx, 0.73, cz, root, false); for (let k = 0; k < n * 4; k++) box(0.07, 0.24, 0.07, lam({ color: k % 3 ? 0x5a9a3a : 0x9a5ac8 }), OX + x + 0.14 + k * 0.24, 0.88, cz - 0.2 + (k % 2) * 0.4, root, false); } } },
  rackGoods: [0xd8487a, 0xf0c83a, 0xe8e0d0, 0x9a5ac8],
  floors: FLOORS, floorRep: { straat: 2.2, hal: 3, ontvangst: 1.6, tapijt: 2, koud: 2, aarde: 2.4 },
  hallCells: [], doorSigns: { '6,6': 'KANTOOR', '17,6': 'KOELCEL', '25,6': 'KOELCEL', '36,6': 'KAS', '20,18': 'TRIBUNE' },
  roomNames: { ontvangst: 'ONTVANGST', tribune: 'DE TRIBUNE', laaddok: 'LAADDOK', hal: 'DE HAL', kantoor: 'KANTOOR', koelcel: 'KOELCEL', kas: 'DE KAS', street: 'AALSMEER' },
  neon: { street: 0x8ad84a, koelcel: 0x9fd8ff, kas: 0xd070ff, tribune: 0xf2c14e },
  /* how well a guard sees goes by the brightest lamp of the hall: that is the cold store, the rest is half dark */ lights: [[14, 27.4, 0xffd8a0, 0.6], [36, 27.4, 0xffd8a0, 0.7], [5, 21, 0xfff0d0, 0.6], [21, 21, 0xffe0a0, 0.45], [36, 21.5, 0xf2efe6, 0.6], [8, 12.5, 0xe8f0ff, 0.6], [21.5, 9.5, 0xe8f0ff, 0.5], [21.5, 15.5, 0xe8f0ff, 0.5], [36, 12.5, 0xe8f0ff, 0.6], [6, 3, 0xffe8b0, 0.7], [21, 3, 0xbfe4ff, 1.3], [36, 3, 0xd890ff, 0.8]],
  mood: { bg: 0x0a0c12, fogNear: 34, fogFar: 82, hemi: 0.56, sun: 0.5, sky: 0xe4e8ee, ground: 0x30362e, wall: 0x5f7466, cap: 0xd8e0d0, under: 0x2a2e2a },
  dockGuard: 2, van: { park: [13, 4.6], rot: N, from: W + 14, exit: [13.6, 3.0], solid: [9.7, 15.8, 3.45, 5.75], park2: [29.5, 26.2, 32.3] }, // park2: where the Chauffeur puts it (x, solid x0, x1)
  start: [6, -0.7], dockStart: [37.5, 20.6], bounds: [0.5, W - 0.3, -H, 10], validateFrom: [6, 27.5],
  posts: { uitkijk: [42.4, 7.5, Wt], stoppenkast: [1.5, 12.5, E], sjouwer: [9.4, 20.2, Wt] }, // js/kraakpost.js: where his Naknikim stand
  // the first 10 are the stake Klein, the first 14 Groot (js/kraak.js STAKES). Slow rounds with a long stop at each end: a sneak needs a rhythm to learn
  spawns: [[33, 27.4, 'makarov', Wt, 'street', false, { route: [[19, 27.4, 4, N], [40, 27.4, 5, N]] }], [8, 19.6, 'bat', 0, 'ontvangst', false, { route: [[10.4, 19.6, 6, N], [2.4, 19.6, 6, N]] }], [34, 21, 'makarov', 0, 'laaddok', false, { route: [[33.6, 20.4, 3, 0], [36.5, 23.4, 3, N]] }],
    [10, 17.5, 'makarov', E, 'hal', false, { route: [[8.5, 17.5, 4, E], [30, 17.5, 5, N]] }], [30, 7.5, 'makarov', Wt, 'hal', false, { route: [[34, 7.5, 5, 0], [11, 7.5, 5, 0]] }], [21, 2.2, 'makarov', 0, 'koelcel', false, { route: [[15.4, 4.6, 5, E], [27.2, 4.6, 5, Wt]] }], [7, 4.6, 'bat', 0, 'kantoor', false, { route: [[2, 4.4, 5, E], [10.5, 4.4, 5, Wt]] }], [35.5, 4, 'bat', 0, 'kas', false, { route: [[31.4, 4.5, 5, N], [41, 2, 5, 0]] }],
    [20, 12.5, 'bat', E, 'hal', false, { route: [[9, 12.5, 4, E], [34, 12.5, 4, Wt]] }], [27.5, 20.2, 'bat', Wt, 'tribune', false, { route: [[17.5, 20.2, 4, E], [28.5, 20.2, 7, N]] }], [26.5, 1.6, 'shotgun', Wt, 'koelcel', false, { route: [[20.7, 1.6, 6, Wt], [27, 1.6, 6, 0]] }], [4.3, 13, 'makarov', E, 'hal', false, { route: [[4.3, 16.8, 6, N], [4.3, 8, 6, 0]] }],
    [28.5, 24, 'makarov', Wt, 'tribune'], [12, 27.4, 'makarov', E, 'street', false, { route: [[16, 27.4, 6, E], [24, 27.4, 6, E]] }],
    [41.4, 13, 'makarov', Wt, 'hal', false, { route: [[41.4, 16.6, 7, N], [41.4, 9, 7, 0]] }], [10.4, 2, 'bat', 0, 'kantoor', false, { route: [[7, 2.4, 7, 0], [11, 2, 7, 0]] }], [36, 22.8, 'bat', Wt, 'laaddok', false, { route: [[35.4, 23.4, 7, N], [38, 19.6, 7, 0]] }]], // 15, 16, 17: Alles of niks, once the job comes back
  // when the job comes back (HEIST.alt): the same men, other rounds, and the saffron stands somewhere else
  alt: { rounds: { 1: [[2.4, 23, 8, 0], [10.4, 19.6, 6, Wt]], 3: [[41, 17.5, 6, N], [22, 17.5, 7, N]], 4: [[3, 7.5, 6, 0], [24, 7.5, 6, 0]], 5: [[14.6, 1.6, 8, 0], [21, 4.7, 6, 0]], 6: [[11, 1.8, 7, 0], [2, 4.6, 7, E]], 7: [[41, 4.6, 7, Wt], [36, 1.6, 6, 0]], 8: [[21, 10, 7, Wt], [13, 12.6, 7, N]], 9: [[13, 24, 8, N], [28.5, 20.2, 7, 0]], 10: [[27.4, 2, 9, 0], [21, 1.6, 7, 0]], 11: [[1.7, 8.6, 7, E], [1.7, 16.6, 7, E]], 12: [[30, 23.9, 9, 0], [28.4, 23.9, 8, 0]] },
    loot: [[27.4, 1.6], [23.5, 1.6], [30.6, 14.4], [41.6, 1.7], [11.6, 1.7], [11.6, 14.4], [21.2, 4.6], [1.6, 1.6], [31.6, 1.6], [14.6, 4.6], [30.6, 10.4], [12.6, 23.9], [28.4, 4.6], [30.4, 19.7], [11.6, 10.4], [41.6, 4.7], [18.5, 1.6], [1.7, 19.7]] },
  loot: [[14.6, 1.6], [18.5, 1.6], [23.5, 1.6], [28.4, 1.6], [1.6, 1.6], [11.6, 1.7], [31.6, 1.6], [42.3, 1.7], [21.2, 4.6], [21.5, 12.5], [11.6, 10.4], [35.5, 1.6], [30.6, 10.4], [21, 23.9], [41.6, 4.7], [2, 4.6], [30.4, 19.7], [30.6, 14.4]],
  text: { area: 'AALSMEER · DE KRUIDENVEILING', banner: ['DE KRUIDENVEILING', 'Aalsmeer. Tomorrow at six they sell the saffron. Not all of it.'], resultsTitle: 'KRUIDENVEILING CLOSED',
    objective: 'Carry the <b>saffron crates</b> to the Oofmobiel: cold store, office and greenhouse, all at the back. The <b>flower trains</b> hide you, and they do not stop for you.', objectiveOwned: 'Drive home in the <b>Oofmobiel</b>.', objectiveCleared: 'Carry the saffron out, then drive home in the <b>Oofmobiel</b>.', ownedBanner: ['NOBODY LEFT', 'Carry the saffron out.'],
    resultsHint: 'Drive home.', bossDown: ['DOWN', ''],
    tips: ['Walk next to a flower train: the guards can\'t see through tulips.', 'The trains stop for the guards. Not for you.', 'When the alarm goes the politie is on its way. Your Naknikim wait at their posts.'] },
  decorate(ctx) {
    const { THREE, root, OX, Z0, G, floorW, T, signTex, canvasTex, neonRect, box, cyl, lam, solid, player, foes, spill, popup, alarm, beep } = ctx;
    const sign = (t, w, h, bg, fg, x, y, z, size = 60) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: signTex([{ t, size }], bg, fg, 512, Math.round(512 * h / w)) })); m.position.set(OX + x, y, Z0 + z); root.add(m); return m; };
    floorW(OX - 14, OX + W + 14, 0, 2.6, T.paving, 1.5); floorW(OX - 14, OX + W + 14, 2.6, 8.4, T.asphalt, 4);
    sign('KRUIDENVEILING AALSMEER', 12, 0.8, '#1f4a34', '#f2e6b0', 21, 3.1, 26.03); neonRect(root, OX + 21, 3.1, 12.2, 0.95, Z0 + 26.07, 0x8ad84a); { const gl = glowSprite(THREE, 0x8ad84a, 8, 3, 0.3); gl.position.set(OX + 21, 1.7, Z0 + 27); root.add(gl); }
    sign('BEZOEKERS', 2.4, 0.42, '#f2e6b0', '#1f4a34', 6, 2.6, 26.03, 50); sign('LEVERANCIERS', 3, 0.42, '#f2e6b0', '#1f4a34', 37, 2.6, 26.03, 50); sign('6:00 SAFFRAAN · KLOK 1', 4.4, 0.5, '#101a14', '#ffd36b', 25.5, 2.7, 19.03, 44);
    puddles(THREE, root, [[OX + 10, Z0 + 27.6, 0.8], [OX + 25, Z0 + 28.4, 0.6], [OX + 38, Z0 + 27.2, 0.7]]);
    // the auction clock: a ring of numbers with one needle that has been running down since 1912
    const face = new THREE.Mesh(new THREE.CircleGeometry(1.15, 40), new THREE.MeshBasicMaterial({ map: canvasTex(256, 256, (g) => { g.fillStyle = '#f4efdc'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.strokeStyle = '#1f4a34'; g.lineWidth = 10; g.stroke(); g.fillStyle = '#1a1a1a'; g.font = 'bold 26px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; g.fillText(String(i * 10 || 100), 128 + Math.sin(a) * 96, 128 - Math.cos(a) * 96); } g.fillStyle = '#c8241a'; g.font = 'bold 20px Arial'; g.fillText('W / KILO', 128, 168); }), transparent: true })); face.position.set(OX + 17.5, 2.0, Z0 + 19.05); root.add(face);
    const needle = new THREE.Group(); needle.position.set(OX + 17.5, 2.0, Z0 + 19.09); needle.userData.kit = true; root.add(needle); { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.95), new THREE.MeshBasicMaterial({ color: 0xc8241a })); m.position.y = 0.42; m.userData.kit = true; needle.add(m); }
    // the fuse cupboard where the Stoppenkast man stands, the flower truck in the dock, a step for the lookout
    box(0.16, 1.2, 0.9, lam({ color: 0x8a9096 }), OX + 1.1, 1.2, Z0 + 12.5, root); box(0.02, 0.3, 0.3, lam({ color: 0xf2c14e, emissive: 0x3a2a00 }), OX + 1.2, 1.35, Z0 + 12.5, root, false);
    { const tx = OX + 40.5, tz = Z0 + 22; box(2.3, 1.9, 3, lam({ color: 0xf2efe6 }), tx, 1.35, tz + 0.4, root); box(2.1, 1.3, 0.9, lam({ color: 0x2f8a4a }), tx, 0.95, tz - 1.5, root); box(1.8, 0.5, 0.06, lam({ color: 0x9ad0ff }), tx, 1.25, tz - 1.97, root, false); for (const sx of [-1, 1]) for (const sz of [-1.3, 1.2]) { const w = cyl(0.36, 0.36, 0.24, lam({ color: 0x1a1a1a }), tx + sx * 1.02, 0.36, tz + sz, root, 14); if (w) w.rotation.z = Math.PI / 2; } const l = sign('BLOEMENXPRESS', 2.6, 0.5, '#f2efe6', '#2f8a4a', 0, 0, 0, 54); l.position.set(tx - 1.16, 1.7, tz + 0.4); l.rotation.y = -Math.PI / 2; }
    box(0.7, 0.3, 0.5, lam({ color: 0x9a7a4a }), OX + 42.4, 0.15, Z0 + 8.3, root);
    // the shutter in front of the dock door
    const shut = new THREE.Group(); shut.userData.kit = true; shut.position.set(OX + 37, 0, Z0 + 25.5); root.add(shut);
    { const m = new THREE.Mesh(new THREE.BoxGeometry(2.05, 2.2, 0.3), new THREE.MeshLambertMaterial({ map: canvasTex(128, 128, (g) => { for (let y = 0; y < 128; y += 16) { g.fillStyle = y % 32 ? '#8a9298' : '#7a8288'; g.fillRect(0, y, 128, 16); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, y + 14, 128, 2); } }) })); m.position.y = 1.1; m.userData.kit = true; shut.add(m); }
    const shutS = solid(OX + 36, OX + 38, Z0 + 25, Z0 + 26);
    // the rail, and the trains: one instanced mesh for all carts
    { const M = lam({ color: 0x2e3230 }), y = 0.06; for (const z of [RAIL.z0, RAIL.z1]) box(LX, 0.03, 0.12, M, OX + (RAIL.x0 + RAIL.x1) / 2, y, Z0 + z, root, false); for (const x of [RAIL.x0, RAIL.x1]) box(0.12, 0.03, LZ, M, OX + x, y, Z0 + (RAIL.z0 + RAIL.z1) / 2, root, false);
      const Y = lam({ color: 0xc8a020 }); for (const x of [4, 20, 36]) for (const s of [-0.62, 0.62]) box(2, 0.02, 0.08, Y, OX + x + 1, 0.045, Z0 + RAIL.z1 + s, root, false); for (const x of [6, 17, 25, 36]) for (const s of [-0.62, 0.62]) box(2, 0.02, 0.08, Y, OX + x + 1, 0.045, Z0 + RAIL.z0 + s, root, false); } // yellow lines where people cross
    const P = [], Nn = [], C = [], col = new THREE.Color(), add = (g, hex, x, y, z) => { const q = g.toNonIndexed(), p = q.attributes.position, n = q.attributes.normal; col.setHex(hex); for (let i = 0; i < p.count; i++) { P.push(p.getX(i) + x, p.getY(i) + y, p.getZ(i) + z); Nn.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(col.r, col.g, col.b); } };
    for (const y of [0.22, 0.92]) add(new THREE.BoxGeometry(0.78, 0.06, 1), 0x9aa0a4, 0, y, 0); for (const x of [-0.36, 0.36]) for (const z of [-0.46, 0.46]) add(new THREE.BoxGeometry(0.05, 1.55, 0.05), 0x9aa0a4, x, 0.8, z);
    { const F = [0xe0407a, 0xf4c430, 0xf6f0e4, 0xa050d0, 0xe85a2a]; for (const [k, y] of [0.22, 0.92].entries()) for (let i = 0; i < 6; i++) { const x = -0.22 + (i % 2) * 0.44, z = -0.33 + Math.floor(i / 2) * 0.33; add(new THREE.BoxGeometry(0.3, 0.26, 0.26), 0x3a4a3e, x, y + 0.16, z); add(new THREE.IcosahedronGeometry(0.21, 0), F[(i + k * 2) % 5], x, y + 0.42, z); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    const carts = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }), CARTS * TRAINS); carts.frustumCulled = false; carts.castShadow = true; carts.userData.kit = true; root.add(carts);
    const sol = Array.from({ length: CARTS * TRAINS }, () => solid(0, 0, 0, 0)), tr = Array.from({ length: TRAINS }, () => ({ s: 0, v: V, cd: 0, wait: 0, bip: 0 })), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v3 = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
    let cells = [], key = '';
    const clearCells = () => { for (const [x, z] of cells) if (G[z][x] === 'k') G[z][x] = '.'; cells = []; };
    function place() {
      const now = []; let k2 = '';
      for (let t = 0; t < TRAINS; t++) for (let i = 0; i < CARTS; i++) {
        const [x, z, h] = railAt(tr[t].s - i * GAP), n = t * CARTS + i, along = h === E || h === Wt, hx = along ? 0.5 : 0.4, hz = along ? 0.4 : 0.5, s = sol[n];
        q4.setFromAxisAngle(up, h); m4.compose(v3.set(OX + x, 0, Z0 + z), q4, one); carts.setMatrixAt(n, m4); s.minx = OX + x - hx; s.maxx = OX + x + hx; s.minz = Z0 + z - hz; s.maxz = Z0 + z + hz;
        const cx = Math.floor(x), cz = Math.floor(z); now.push([cx, cz]); k2 += cx + ',' + cz + ';';
      }
      carts.instanceMatrix.needsUpdate = true;
      if (k2 !== key) { key = k2; clearCells(); for (const [x, z] of now) if (G[z][x] === '.') { G[z][x] = 'k'; cells.push([x, z]); } } // sight, bullets and the guards' paths all read the grid
    }
    function shutter(closed) { shut.visible = closed; shutS.off = !closed; for (const x of [36, 37]) G[25][x] = closed ? 'q' : 'D'; }
    const reset = () => { clearCells(); key = ''; tr.forEach((a, t) => { a.s = 6 + t * LOOP / TRAINS; a.v = V; a.cd = a.wait = 0; }); place(); };
    reset(); shutter(true);
    let t0 = 0;
    return { reset, night(h) { shutter(!(h && h.plan)); }, trains: tr, tick(dt) {
      t0 += dt; needle.rotation.z = -t0 * 0.35;
      for (const a of tr) {
        const [fx, fz, h] = railAt(a.s + 1.1), [nx, nz] = railAt(a.s + 0.55), ax = OX + fx, az = Z0 + fz; let man = false; a.cd -= dt;
        for (const e of foes()) if (e.visible && Math.abs(e.position.x - ax) < 1.15 && Math.abs(e.position.z - az) < 1.15) { man = true; break; }
        a.wait = man ? a.wait + dt : 0; const go = !man || a.wait > 6; // a body on the rail: after six seconds it nudges past
        a.v += ((go ? V : 0) - a.v) * Math.min(1, dt * 5); a.s += a.v * dt;
        if (man && !go && (a.bip -= dt) <= 0 && Math.hypot(player.position.x - ax, player.position.z - az) < 14) { a.bip = 0.8; beep(1320, 0.07, 'square', 0.015); }
        const px = player.position.x - (OX + nx), pz = player.position.z - (Z0 + nz);
        if (a.cd <= 0 && a.v > 0.8 && Math.hypot(px, pz) < 0.72) { a.cd = 1.4; const side = h === E || h === Wt ? [0, Math.sign(pz) || 1] : [Math.sign(px) || 1, 0]; spill(new THREE.Vector3(player.position.x - side[0] * 0.3, 0, player.position.z - side[1] * 0.3), 0.6, { quiet: true, text: '' }); popup(player.position, 'OEF! THE TRAIN DOES NOT STOP', '#ffb36b', true); beep(180, 0.12, 'square', 0.05); alarm(player.position, 8); }
      }
      place();
    } };
  },
};
