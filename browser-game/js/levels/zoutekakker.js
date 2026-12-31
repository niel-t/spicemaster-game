// Den Kaas, joint 4: strandtent De Zoute Kakker, on the beach of Kaasveningen. A beach club on three sides open to the sand: no front door
// to hold, no back door either, they come round the corner of the terrace. The twist is the wind: every so often a gust of force eight
// comes in off the sea. And the waiters: a few of them carry a tray, and a tray stops bullets. It shoves Eddy to the east wherever he has no cover, and in the flying sand nobody sees further than six metres:
// that is when Eddy crosses the open sand. So do they: once the first man is down, every gust the six nearest
// run with it, and they stand around him when the sand settles. Striped windbreaks stop bullets and wind.
//   grid 50 x 31: the pavilion x13-36 z1-12 · terrace z14-19 · sand all round · the beach path z27-30
import { HEEREN, HEER_FLOORS, signer } from './heeren.js';
import { glowSprite, STREET_FURN } from './props.js';

const W = 50, H = 31, N = Math.PI, E = Math.PI / 2, Wt = -Math.PI / 2;
export const GUST = { every: 17, first: 9, warn: 1.4, len: 3.2, push: 3.1, sight: 6, flank: 6, ring: 6.5 };

export default {
  ...HEEREN, id: 'zoutekakker', name: 'De Zoute Kakker', W, H, politie: 90, busy: 'day', /* full while the sun is out: by day it stood half empty, like a snackbar (playtest 2026-12-31) */ see: 1.5, // nothing on the sand to look past: from behind a windbreak, or in the gust, he is as good as gone
  bel: [[31.5, 10], [16, 17], [44, 12], [6, 9]],
  rooms: [['strandwest', 1, 1, 11, 19, 'zand'], ['strandoost', 38, 1, 48, 19, 'zand'], ['keuken', 13, 1, 21, 5, 'tiles'], ['opslag', 23, 1, 27, 5, 'vlonder'], ['loge', 29, 1, 36, 5, 'tapijt'], ['bar', 13, 7, 36, 12, 'vlonder'], ['terras', 12, 14, 37, 19, 'vlonder'], ['strand', 1, 20, 48, 26, 'zand'], ['street', 0, 27, W - 1, H - 1, 'zand']],
  layout({ carve, put, putR }) {
    carve(12, 8, 12, 10); carve(37, 8, 37, 10); carve(18, 13, 21, 13); carve(28, 13, 31, 13); // open on three sides
    putR(14, 13, 16, 13, '%'); putR(23, 13, 26, 13, '%'); putR(33, 13, 35, 13, '%');
    putR(16, 6, 17, 6, 'D'); putR(25, 6, 26, 6, 'D'); putR(32, 6, 33, 6, 'D'); putR(22, 3, 22, 4, 'D'); putR(28, 3, 28, 4, 'D');
    // the kitchen, the store, the loge
    putR(15, 3, 19, 3, 'w'); putR(13, 1, 14, 1, 'F'); putR(20, 1, 21, 1, 'C'); putR(23, 1, 23, 2, 'C'); put(27, 1, 'X'); putR(31, 3, 34, 3, 'O'); put(36, 1, 'p'); putR(29, 5, 30, 5, 'S');
    // the bar in the middle of the room, high tables
    putR(20, 9, 29, 9, 'B'); for (const x of [13, 35]) { putR(x, 8, x + 1, 8, 'T'); putR(x, 11, x + 1, 11, 'T'); }
    // the terrace: tables, planters
    for (const [x, z] of [[14, 15], [23, 16], [33, 15], [15, 18], [27, 18], [34, 18]]) putR(x, z, x + 1, z, 'T'); put(12, 14, 'v'); put(37, 14, 'v'); put(12, 19, 'v'); put(37, 19, 'v');
    // the sand: windbreaks, loungers, a stack of surf boards, the lifeguard's chest
    for (const [x0, z0, x1, z1] of [[3, 5, 6, 5], [8, 9, 8, 12], [3, 15, 6, 15], [42, 4, 45, 4], [40, 9, 40, 12], [43, 15, 46, 15], [4, 22, 7, 22], [16, 22, 19, 22], [28, 23, 31, 23], [41, 22, 44, 22]]) putR(x0, z0, x1, z1, 'q');
    for (const [x, z] of [[2, 8], [5, 11], [9, 3], [47, 8], [42, 12], [45, 18], [11, 24], [23, 22], [35, 24], [47, 24]]) putR(x, z, x, z + 1, 'z');
    putR(9, 17, 10, 17, 'C'); putR(38, 17, 39, 17, 'C'); put(10, 1, 'X'); put(48, 13, 'X');
    for (const x of [2, 24, 47]) put(x, 30, 'l');
  },
  furn: { ...STREET_FURN, B: { color: 0xe8e0cc }, O: { color: 0x8a6a42 }, S: { color: 0x2f6a8a }, T: { color: 0xf6f3ea }, w: { color: 0xc8d0d4 }, C: { color: 0xc8a068 },
    q: { h: 1.15, cover: true, draw: ({ box, lam, root, x, x1, z, OX, Z0, G }) => { const ew = x1 > x || G[z][x + 1] === 'q'; for (let k = x; k <= x1; k++) for (let i = 0; i < 2; i++) { const c = lam({ color: (k * 2 + i + z) % 2 ? 0xf6f2e6 : [0x1f5a8a, 0xc8303a, 0x2a7a5a][(z + (ew ? x : 0)) % 3] }); if (ew) box(0.5, 1.1, 0.07, c, OX + k + 0.25 + i * 0.5, 0.58, Z0 + z + 0.5, root); else box(0.07, 1.1, 0.5, c, OX + k + 0.5, 0.58, Z0 + z + 0.25 + i * 0.5, root); } for (const [dx, dz] of ew ? [[0.02, 0.5], [x1 - x + 0.98, 0.5]] : [[0.5, 0.02], [0.5, 0.98]]) box(0.07, 1.4, 0.07, lam({ color: 0x9a7444 }), OX + x + dx, 0.7, Z0 + z + dz, root, false); } }, // striped windbreak
    z: { h: 0.45, cover: false, draw: ({ box, lam, root, x, z, OX, Z0, G }) => { if (G[z - 1] && G[z - 1][x] === 'z') return; const c = lam({ color: [0xf2efe6, 0x9ad0d8, 0xf2d68a][(x + z) % 3] }); box(0.7, 0.1, 1.5, c, OX + x + 0.5, 0.34, Z0 + z + 1.15, root); box(0.7, 0.1, 0.62, c, OX + x + 0.5, 0.52, Z0 + z + 0.32, root, false).rotation.x = 0.6; for (const dx of [0.2, 0.8]) for (const dz of [0.5, 1.7]) box(0.06, 0.32, 0.06, lam({ color: 0x9a7444 }), OX + x + dx, 0.16, Z0 + z + dz, root, false); } } }, // a lounger over two cells
  floors: { ...HEER_FLOORS, zand: (g) => { g.fillStyle = '#e4cf9a'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 520; i++) { g.fillStyle = ['rgba(180,140,80,.22)', 'rgba(255,244,210,.4)', 'rgba(140,110,70,.14)'][i % 3]; g.fillRect(Math.random() * 64, Math.random() * 64, 1.6, 1.6); } }, vlonder: (g) => { g.fillStyle = '#6a5236'; g.fillRect(0, 0, 64, 64); for (let y = 0; y < 64; y += 8) { g.fillStyle = ['#b8956a', '#a8855a', '#c4a27a'][(y / 8) % 3]; g.fillRect(0, y + 0.7, 64, 6.8); } } },
  floorRep: { zand: 5, vlonder: 2, tapijt: 1.6 }, doorFloor: 'vlonder', hallCells: [...[8, 9, 10].flatMap((z) => [[12, z], [37, z]]), ...[18, 19, 20, 21, 28, 29, 30, 31].map((x) => [x, 13])],
  doorSigns: { '16,6': 'KEUKEN', '25,6': 'OPSLAG', '32,6': 'LOGE' },
  roomNames: { street: 'HET STRAND', strand: 'HET STRAND', strandwest: 'STRAND WEST', strandoost: 'STRAND OOST', keuken: 'KEUKEN', opslag: 'OPSLAG', loge: 'DE LOGE', bar: 'DE BAR', terras: 'TERRAS' },
  neon: { bar: 0xffc878, loge: 0xc89a4a },
  lights: [[8, 28.5, 0xffe0b0, 1.1], [40, 28.5, 0xffe0b0, 1.1], [18, 10, 0xffd8a0, 1.6], [31, 10, 0xffd8a0, 1.6], [17, 3, 0xf4f8ff, 1.3], [33, 3, 0xffc880, 1.4], [25, 17, 0xffe0b0, 1.5], [6, 12, 0xfff0d0, 1.3], [43, 12, 0xfff0d0, 1.3], [24, 23, 0xfff0d0, 1.2]],
  mood: { bg: 0x8aa8b8, fogNear: 40, fogFar: 95, hemi: 0.95, sun: 0.85, sky: 0xf4f6f4, ground: 0x8a7a5a, wall: 0xf0e8d6, cap: 0xffffff, under: 0xc8b484 },
  van: { park: [31, 4.6], rot: N, from: W + 14, exit: [31.6, 3.0], solid: [27.7, 33.8, 3.45, 5.75] },
  start: [25, -0.7], bounds: [0.5, W - 0.3, -H, 10], validateFrom: [25, 28.5], minimap: true,
  bossLook: { front: '#e8a0a8', shirt: 0xe8a0a8, pants: 0xf2efe6, belly: 0.4, head: { hair: '#d8b468', brow: '#a8884a', hairLine: 44, iris: '#3a7a9a', slick: true } }, // salmon shirt, hair by the wind
  spawns: [[14, 28.4, 'bat', E, 'street', false, { shield: true }], [38, 28.4, 'cz', Wt, 'street'],
    [5, 7.5, 'cz', 0, 'strandwest'], [9.5, 14, 'bat', 0, 'strandwest'], [5, 17.5, 'cz', E, 'strandwest'], [44, 6.5, 'cz', 0, 'strandoost'], [42, 14, 'pump', Wt, 'strandoost'], [46, 11, 'bat', 0, 'strandoost', false, { shield: true }],
    [18, 24.5, 'cz', 0, 'strand', false, { argue: 'zon' }], [19.5, 24.5, 'bat', 0, 'strand', false, { argue: 'zon' }], [31, 21, 'shotgun', 0, 'strand'],
    [18, 16, 'cz', 0, 'terras'], [30, 16.5, 'pump', 0, 'terras'], [25, 14.8, 'machete', 0, 'terras', false, { shield: true }],
    [18, 11, 'cz', 0, 'bar'], [25, 7.7, 'shotgun', 0, 'bar'], [31.5, 10.5, 'cz', Wt, 'bar'], [17, 4.6, 'machete', 0, 'keuken', false, { shield: true }], [25, 4, 'cz', 0, 'opslag'],
    [30.5, 2.5, 'cz', E, 'loge'], [35, 4.6, 'bat', Wt, 'loge', false, { shield: true }], [32.5, 1.8, 'dual', 0, 'loge', true]],
  loot: [[1.5, 1.5], [48, 1.5], [21.5, 4.5], [24.5, 1.5], [36, 11.5], [47.5, 19]],
  text: { area: 'DEN KAAS · DE ZOUTE KAKKER', banner: ['DE ZOUTE KAKKER', 'Beach club. The sea is included, the chair is not.'],
    objective: 'Take beach club <b>De Zoute Kakker</b>. It is open on <b>three sides</b>, and on the sand they <b>see far</b>. When the <b>gust</b> comes nobody sees far: cross the sand then, or hide behind a striped <b>windbreak</b>. <span style="color:#ffd36b">Leave nobody standing.</span>',
    objectiveOwned: 'De Zoute Kakker is <b>yours</b>. There is sand in everything. Drive home in the <b>Oofmobiel</b>.',
    objectiveCleared: '<b style="color:#6ed36e">De Zoute Kakker is yours.</b> Grab any spice crates (E), then drive home in the <b>Oofmobiel</b>.',
    resultsTitle: 'DE ZOUTE KAKKER TAKEN', resultsHint: 'The last sundowner is on you. Grab the spice crates (E), then drive home.',
    ownedBanner: ['DE ZOUTE KAKKER IS YOURS', 'Grab the spice crates, then drive home in the Oofmobiel.'], bossDown: ['BEAU VAN DUINEN IS DOWN', 'His hair did not move.'],
    tips: ['You hear the gust coming. In the flying sand nobody sees further than six metres: that is when you run.', 'A waiter with a tray stops your bullets. Kick him or go round: walking backwards across the sand only brings the rest.', 'They use the wind too: once the first one is down, every gust brings a few of them round the corners, on all sides. Have something at your back when it blows.', 'Striped windbreaks stop bullets, and behind one the wind does not move you.', 'The building has three open sides. Clear the terrace first and they come to you one by one.'] },
  decorate(ctx) {
    const { THREE, root, OX, Z0, box, cyl, lam, floorW, T, G, player, banner, popup, sight, shove, beep, run, kit, foes } = ctx, sign = signer(ctx);
    floorW(OX - 14, OX + W + 14, 0, 8.4, T.zand, 5);
    sign('DE ZOUTE KAKKER', 8, 0.9, 25, 3.0, 14.03, '#f4f0e4', '#1f5a8a', 62); { const gl = glowSprite(THREE, 0xffd8a0, 9, 3, 0.25); gl.position.set(OX + 25, 2, Z0 + 15); root.add(gl); }
    sign('HANDDOEK NEERLEGGEN = W 45', 3.8, 0.42, 34.6, 2.5, 14.03, '#1f5a8a', '#ffffff', 42); sign('GEEN ZAND NAAR BINNEN', 3.2, 0.4, 15.4, 2.5, 7.03, '#1f5a8a', '#ffffff', 42);
    // parasols on the terrace and flags that show the wind
    const K = kit(); for (const [x, z, c] of [[15, 16.6, 0xf2efe6], [24, 17.2, 0x1f5a8a], [34, 16.6, 0xf2efe6], [5, 13, 0xc8303a], [45, 13, 0x1f5a8a]]) { K.cyl(0.05, 0.05, 2.5, 0x9a7444, OX + x, 1.25, Z0 + z, 8); K.cyl(0.08, 1.5, 0.5, c, OX + x, 2.6, Z0 + z, 8); }
    for (const [x, z] of [[1.4, 26], [48.6, 26]]) K.cyl(0.05, 0.07, 4.2, 0xf2efe6, OX + x, 2.1, Z0 + z, 8); const km = K.build(); if (km) { km.castShadow = true; root.add(km); }
    const flags = [[1.4, 26], [48.6, 26]].map(([x, z]) => { const g = new THREE.Group(); g.userData.kit = true; g.position.set(OX + x, 3.8, Z0 + z); root.add(g); box(1.1, 0.6, 0.03, lam({ color: 0xf2c31a }), 0.58, 0, 0, g, false); g.rotation.z = -1.1; return g; });
    // flying sand: one instanced mesh of streaks, only drawn in a gust
    const nS = 90, sm = new THREE.InstancedMesh(new THREE.BoxGeometry(1.5, 0.025, 0.025), new THREE.MeshBasicMaterial({ color: 0xf4e2b0, transparent: true, opacity: 0.55, depthWrite: false }), nS); sm.userData.kit = true; sm.frustumCulled = false; sm.visible = false; root.add(sm); const o3 = new THREE.Object3D(), S = Array.from({ length: nS }, () => [Math.random() * 30 - 15, 0.3 + Math.random() * 2.2, Math.random() * 22 - 11, 11 + Math.random() * 7]);
    const rooms = [[13, 1, 37, 6]], inside = (x, z) => rooms.some(([a, b, c, d]) => x >= a && x < c && z >= b && z < d); let t = GUST.first, on = 0, told = false, warned = false;
    const lee = (x, z) => { const cx = Math.floor(x), cz = Math.floor(z); for (let i = 1; i <= 2; i++) { const c = (G[cz] || [])[cx - i]; if (c && '#q%BCR'.includes(c)) return true; } return false; };
    const flank = () => { if (!run().kills) return; const p = player.position, near = foes().filter((e) => { const q = e.userData.foe; return q.alive && !(q.down > 0) && q.state !== 'chase'; }).sort((a, b) => a.position.distanceToSquared(p) - b.position.distanceToSquared(p)).slice(0, GUST.flank);
      near.forEach((e, i) => { const q = e.userData.foe, a = Math.atan2(e.position.x - p.x, e.position.z - p.z) + [0, 1.1, -1.1, 2.1, -2.1, 3.1][i]; q.state = 'search'; q.argue = null; q.sx = Math.max(OX + 1.5, Math.min(OX + W - 1.5, p.x + Math.sin(a) * GUST.ring)); q.sz = Math.max(Z0 + 1.5, Math.min(Z0 + H - 1.5, p.z + Math.cos(a) * GUST.ring)); // from all sides: a bunch is one shell of the pump
        q.searchT = 0; q.path = null; q.spdX = 2; q.windy = true; }); };
    const land = () => { for (const e of foes()) { const q = e.userData.foe; if (!q.windy) continue; q.windy = false; q.spdX = 1; if (q.alive && !(q.down > 0) && q.state !== 'chase' && e.position.distanceTo(player.position) < 13) { q.state = 'chase'; q.react = 0.5; } } };
    const off = () => { on = 0; sm.visible = false; sight(null); };
    return { reset() { off(); t = GUST.first; warned = false; }, tick(dt) {
      const k = on > 0 ? 1 : warned ? 0.6 : 0.15; for (const f of flags) { f.rotation.z += (-1.1 * (1 - k) - f.rotation.z) * Math.min(1, dt * 5); f.rotation.y = Math.sin(performance.now() * 0.02) * 0.2 * k; }
      if (run().results) { if (on) off(); return; }
      if (on > 0) { on -= dt; const px = player.position.x, pz = player.position.z; S.forEach((s, i) => { s[0] += s[3] * dt; if (s[0] > 15) s[0] -= 30; o3.position.set(px + s[0], s[1], pz + s[2]); o3.updateMatrix(); sm.setMatrixAt(i, o3.matrix); }); sm.instanceMatrix.needsUpdate = true;
        const x = px - OX, z = pz - Z0; if (z > 0 && z < H && !inside(x, z) && !lee(x, z)) shove(GUST.push * dt * 8, 0); if (on <= 0) { off(); land(); t = GUST.every; warned = false; } return; }
      t -= dt; if (!warned && t < GUST.warn) { warned = true; for (let i = 0; i < 5; i++) setTimeout(() => beep(120 + i * 25, 0.3, 'sawtooth', 0.02), i * 180); popup(player.position, 'WIND!', '#f4e2b0', true); }
      if (t <= 0) { on = GUST.len; sm.visible = true; sight(GUST.sight); flank(); if (!told) { told = true; banner('WINDKRACHT 8', 'Nobody sees further than six metres now, you neither. Cross the sand.', 2.6); } } } };
  },
};
