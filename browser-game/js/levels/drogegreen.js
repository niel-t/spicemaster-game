// Den Kaas, joint 2: Golfclub De Droge Green, at the edge of town. Long sight lines and hardly any cover: golf carts, hedges and a few
// bags. The clubhouse is at the top with the members' bar, the changing room and the boardroom. Two of the members have a phone
// (De Beller, js/specialists.js). And there is the green itself: set foot on it and everybody near it forgets the shooting and
// shouts about the grass, which tells the rest where you are. A pond takes whoever is knocked into it.
//   grid 54 x 38: clubhouse x9-45 z1-12 · terrace z14-16 · course z17-32 · front hedge wall row 33 · car park z34-37
import { HEEREN, HEER_FLOORS, signer } from './heeren.js';
import { glowSprite, STREET_FURN } from './props.js';

const W = 54, H = 38, N = Math.PI, E = Math.PI / 2, Wt = -Math.PI / 2;
const GREENS = [[14.5, 21.5, 3.4], [41, 27, 3.2]]; // x, z, radius: the two putting greens

export default {
  ...HEEREN, id: 'drogegreen', name: 'De Droge Green', W, H, politie: 100, // it is a long way from the clubhouse gate
 
  hazard: { ch: '~', text: 'PLONS!', death: 'In the pond, with the balls.' },
  bel: [[27, 15.4], [20, 9.5], [36.5, 22.5], [47, 20]],
  rooms: [['bar', 14, 1, 30, 12, 'visgraat'], ['kleedkamer', 1, 1, 12, 12, 'tiles'], ['bestuur', 32, 1, 45, 7, 'tapijt'], ['shop', 32, 9, 45, 12, 'visgraat'], ['oprit', 47, 1, 52, 12, 'grind'], ['terras', 1, 14, 52, 16, 'grind'], ['baan', 1, 17, 52, 32, 'gras'], ['street', 0, 34, W - 1, H - 1, 'grind']],
  layout({ carve, put, putR }) {
    putR(26, 33, 27, 33, 'D'); carve(4, 33, 5, 33); // the gate, and a gap in the hedge
    putR(21, 13, 23, 13, 'D'); putR(6, 13, 7, 13, 'D'); putR(38, 13, 39, 13, 'D'); carve(47, 13, 52, 13); // the clubhouse doors, and the drive round the side
    putR(13, 6, 13, 7, 'D'); putR(31, 4, 31, 5, 'D'); putR(31, 10, 31, 11, 'D'); putR(38, 8, 39, 8, 'D'); putR(46, 4, 46, 5, 'D');
    for (const x of [15, 18, 25, 28]) putR(x, 13, x + 1, 13, '%'); putR(33, 13, 36, 13, '%'); putR(41, 13, 44, 13, '%');
    // the members' bar
    putR(16, 3, 24, 3, 'B'); for (const [x, z] of [[16, 7], [21, 7], [26, 7], [17, 11], [26, 11]]) putR(x, z, x + 1, z, 'T'); putR(29, 1, 30, 1, 'S'); put(14, 1, 'p'); put(14, 12, 'p');
    // the changing room: lockers and benches
    putR(2, 1, 6, 1, 'R'); putR(8, 1, 11, 1, 'R'); putR(3, 5, 6, 5, 'h'); putR(3, 9, 6, 9, 'R'); putR(10, 9, 10, 11, 'R'); put(1, 12, 'C');
    // the boardroom and the pro shop
    putR(36, 3, 41, 3, 'O'); put(32, 1, 'p'); put(45, 1, 'V'); putR(33, 7, 34, 7, 'S'); putR(43, 7, 44, 7, 'S'); putR(34, 11, 36, 11, 'K'); putR(41, 9, 44, 9, 'R');
    // the drive: two crates and a cart
    putR(51, 2, 52, 3, 'C'); putR(48, 8, 49, 8, 'g');
    // the course
    putR(10, 27, 17, 29, '~'); putR(11, 26, 15, 26, '~'); putR(12, 30, 16, 30, '~'); // the pond
    for (const [x0, z0, x1, z1] of [[21, 19, 21, 23], [29, 18, 33, 18], [33, 25, 33, 30], [5, 20, 8, 20], [46, 21, 50, 21], [21, 30, 23, 30], [44, 31, 48, 31]]) putR(x0, z0, x1, z1, 'H'); // hedges
    for (const [x, z] of [[24, 25], [37, 20], [3, 24], [48, 26], [28, 29]]) putR(x, z, x + 1, z, 'g'); // golf carts
    for (const [x, z] of [[18, 18], [26, 21], [36, 29], [7, 30], [50, 18], [42, 19]]) put(x, z, 'j'); // bags of clubs
    for (const x of [9, 17, 30, 44]) put(x, 15, 't'); put(2, 14, 'v'); put(52, 16, 'v');
    for (const [x, ch] of [[2, 'l'], [16, 'l'], [37, 'l'], [51, 'l'], [22, 'v'], [31, 'v']]) put(x, 37, ch);
  },
  furn: { ...STREET_FURN, '~': { h: 0.05, cover: false, draw: () => {} }, B: { color: 0x3a2418 }, K: { color: 0x24482c }, O: { color: 0x5a3018 }, S: { color: 0x24482c }, R: { color: 0x6a4a2a }, T: { color: 0xf6f3ea },
    H: { h: 1.7, cover: true, sight: true, draw: ({ box, lam, root, n, cx, cz }) => { box(n - 0.02, 1.6, 0.82, lam({ color: 0x2c5c2c }), cx, 0.8, cz, root); box(n - 0.1, 0.12, 0.7, lam({ color: 0x3f7a38 }), cx, 1.64, cz, root, false); } }, // clipped with a spirit level
    g: { h: 1.15, cover: true, draw: ({ box, cyl, lam, root, n, cx, cz }) => { const w = lam({ color: 0xf4f2ec }), k = lam({ color: 0x1a1c20 }); // a golf cart, lengthways over its two cells
      box(1.8, 0.35, 0.95, w, cx, 0.42, cz, root); box(0.5, 0.5, 0.9, w, cx - 0.62, 0.75, cz, root, false); box(0.7, 0.16, 0.85, lam({ color: 0x24482c }), cx + 0.15, 0.72, cz, root, false); box(0.12, 0.5, 0.85, lam({ color: 0x24482c }), cx + 0.5, 0.95, cz, root, false);
      for (const dx of [-0.75, 0.75]) for (const dz of [-0.4, 0.4]) box(0.05, 1.0, 0.05, k, cx + dx, 1.15, cz + dz, root, false); box(1.75, 0.07, 1.0, lam({ color: 0x24482c }), cx, 1.68, cz, root, false);
      for (const dx of [-0.58, 0.58]) for (const dz of [-0.46, 0.46]) { const t = cyl(0.21, 0.21, 0.12, k, cx + dx, 0.21, cz + dz, root, 10); t.rotation.x = Math.PI / 2; } void n; } },
    j: { h: 0.9, cover: false, draw: ({ box, cyl, lam, root, cx, cz }) => { cyl(0.2, 0.17, 0.85, lam({ color: 0x6a1e2a }), cx, 0.43, cz, root, 10); for (let i = 0; i < 4; i++) { box(0.03, 0.4, 0.03, lam({ color: 0xc8ccd0 }), cx - 0.09 + (i % 2) * 0.18, 1.02, cz - 0.08 + (i >> 1) * 0.16, root, false); box(0.1, 0.07, 0.05, lam({ color: 0x2a2c30 }), cx - 0.09 + (i % 2) * 0.18, 1.23, cz - 0.08 + (i >> 1) * 0.16, root, false); } } } },
  rackGoods: [0x24482c, 0xf2efe6, 0x6a1e2a],
  floors: HEER_FLOORS, floorRep: { visgraat: 1.6, tapijt: 1.6, gras: 5, grind: 2.4 }, hallCells: [[4, 33], [5, 33], [47, 13], [48, 13], [49, 13], [50, 13], [51, 13], [52, 13]], doorFloor: 'grind',
  doorSigns: { '21,13': 'LEDEN', '6,13': 'KLEEDKAMER', '38,8': 'BESTUUR', '38,13': 'PRO SHOP' },
  roomNames: { street: 'PARKEERPLAATS LEDEN', bar: 'LEDENBAR', kleedkamer: 'KLEEDKAMER', bestuur: 'BESTUURSKAMER', shop: 'PRO SHOP', oprit: 'OPRIT', terras: 'TERRAS', baan: 'DE BAAN' },
  neon: { bar: 0xe8c878, bestuur: 0xc89a4a },
  lights: [[8, 35.5, 0xffd8a0, 1.2], [38, 35.5, 0xffd8a0, 1.2], [22, 6, 0xffdca0, 1.8], [6, 6, 0xe8f4f8, 1.3], [38, 4, 0xffc880, 1.6], [39, 11, 0xffe0b0, 1.1], [27, 15.5, 0xffe0b0, 1.3], [14, 21, 0xf0ffe0, 1.4], [40, 26, 0xf0ffe0, 1.4], [27, 26, 0xf0ffe0, 1.2]],
  mood: { bg: 0x0c1410, fogNear: 38, fogFar: 88, hemi: 0.78, sun: 0.75, sky: 0xeef4ea, ground: 0x3a4a34, wall: 0xe4decc, cap: 0xf6f3ea, under: 0x3a4a30 },
  van: { park: [33, 4.6], rot: Math.PI, from: W + 14, exit: [33.6, 3.0], solid: [29.7, 35.8, 3.45, 5.75] },
  start: [27, -0.7], bounds: [0.5, W - 0.3, -H, 10], validateFrom: [27, 35.5], minimap: true,
  bossLook: { front: '#f4f2ec', shirt: 0xf4f2ec, pants: 0x8a1a2a, cap: 0xf4f2ec, belly: 0.5, head: { hair: '#c8a060', brow: '#8a6a3a', hairLine: 48, iris: '#3a6a4a' } }, // the club champion, all in white but for the trousers
  spawns: [[14, 35.4, 'bat', E, 'street'], [44, 35.4, 'cz', Wt, 'street'],
    [24, 23, 'cz', 0, 'baan'], [31, 27.5, 'bat', 0, 'baan', false, { argue: 'put' }], [32, 28.8, 'bat', N, 'baan', false, { argue: 'put' }], [36.5, 22.5, 'cz', 0, 'baan'], [47, 20, 'cz', Wt, 'baan'], [8.5, 23, 'shotgun', E, 'baan'], [18, 24.5, 'cz', 0, 'baan'], [44, 29.5, 'shotgun', Wt, 'baan'],
    [27, 15.4, 'cz', 0, 'terras'], [12, 15.4, 'bat', 0, 'terras'], [42, 15.4, 'bat', 0, 'terras', false, { shield: true }],
    [20, 9.5, 'cz', 0, 'bar'], [24.5, 5.5, 'cz', 0, 'bar'], [28.5, 9, 'pump', Wt, 'bar'], [8, 7, 'bat', E, 'kleedkamer'], [4, 11, 'cz', 0, 'kleedkamer'], [50, 6, 'pump', 0, 'oprit'], [39, 11, 'bat', Wt, 'shop'],
    [34, 5.5, 'cz', E, 'bestuur'], [43, 5, 'pump', Wt, 'bestuur', false, { shield: true }], [38.5, 1.8, 'dual', 0, 'bestuur', true]],
  loot: [[1.5, 3.5], [12, 3.5], [30, 3], [44.5, 2.5], [45, 11.5], [51.5, 5], [1.5, 31.5]],
  text: { area: 'DEN KAAS · DE DROGE GREEN', banner: ['GOLFCLUB DE DROGE GREEN', 'Est. 1911. Members only. You are not a member.'],
    objective: 'Take golf club <b>De Droge Green</b>. The course is open and the gentlemen see far: go from <b>hedge to golf cart</b>. Two of them have a <b>phone</b>. And stay off the <b>green</b>. <span style="color:#ffd36b">Leave nobody standing.</span>',
    objectiveOwned: 'De Droge Green is <b>yours</b>. You may now wear a glove. Drive home in the <b>Oofmobiel</b>.',
    objectiveCleared: '<b style="color:#6ed36e">De Droge Green is yours.</b> Grab any spice crates (E), then drive home in the <b>Oofmobiel</b>.',
    resultsTitle: 'DE DROGE GREEN TAKEN', resultsHint: 'Eighteen holes, most of them in the clubhouse. Grab the spice crates (E), then drive home.',
    ownedBanner: ['DE DROGE GREEN IS YOURS', 'Grab the spice crates, then drive home in the Oofmobiel.'], bossDown: ['FLORIS-JAN VAN DER TEE IS DOWN', 'Two over par.'],
    tips: ['Hedges hide you, golf carts stop bullets. In between there is nothing: run.', 'Walk on the green and every gentleman nearby hears it. The grass is from 1911.', 'The gap in the hedge on the left brings you to the changing room, away from the long views.', 'Two of them have a phone. Whoever stands still with a bar above his head goes first.'] },
  decorate(ctx) {
    const { THREE, root, OX, Z0, cyl, box, lam, floorW, T, canvasTex, player, popup, alarm, banner, foes, run, beep } = ctx, sign = signer(ctx);
    floorW(OX - 14, OX + W + 14, 0, 2.6, T.paving, 1.5); floorW(OX - 14, OX + W + 14, 2.6, 8.4, T.asphalt, 4);
    sign('GOLFCLUB DE DROGE GREEN', 9, 0.8, 26.9, 3.1, 34.03, '#1f3a2a', '#e8d8a8', 54); { const gl = glowSprite(THREE, 0xe8d8a8, 8, 3, 0.25); gl.position.set(OX + 27, 1.7, Z0 + 35); root.add(gl); }
    sign('LEDEN · LEDEN · LEDEN', 5, 0.5, 22, 2.7, 14.03); sign('GELIEVE NIET TE RENNEN', 3.6, 0.42, 45.5, 2.4, 14.03, '#f4f0e4', '#1f3a2a', 42); sign('GEEN SPIKES IN DE BAR', 3, 0.4, 20, 2.3, 1.03, '#f4f0e4', '#1f3a2a', 42); sign('BESTUUR SINDS 1911', 3.4, 0.45, 38.5, 2.6, 1.03);
    // the greens and the bunkers: flat rounds of short grass and sand, a flag in each hole
    const gm = lam({ map: (() => { const t = canvasTex(64, 64, HEER_FLOORS.green); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); return t; })() }), sm = lam({ color: 0xe0cc98 }), dark = lam({ color: 0x1a2a1a });
    const disc = (x, z, r, m, y, sx = 1, sz = 1) => { const d = new THREE.Mesh(new THREE.CircleGeometry(r, 30), m); d.rotation.x = -Math.PI / 2; d.position.set(OX + x, y, Z0 + z); d.scale.set(sx, sz, 1); d.receiveShadow = true; root.add(d); };
    GREENS.forEach(([x, z, r], i) => { disc(x, z, r + 0.3, lam({ color: 0x5a9a44 }), 0.03); disc(x, z, r, gm, 0.034); disc(x + 0.6, z - 0.4, 0.12, dark, 0.04); cyl(0.025, 0.025, 2.2, lam({ color: 0xf4f2ec }), OX + x + 0.6, 1.1, Z0 + z - 0.4, root, 6); box(0.6, 0.36, 0.02, lam({ color: 0xc8202a, emissive: 0x2a0406 }), OX + x + 0.9, 2.0, Z0 + z - 0.4, root, false); sign(String(i ? 18 : 9), 0.3, 0.3, x + 0.9, 2.0, z - 0.385, '#c8202a', '#ffffff', 60); });
    for (const [x, z, r, sx] of [[26, 27.6, 1.5, 1.5], [9.5, 18.6, 1.2, 1.4], [36.6, 25.4, 1.2, 1.2], [46.4, 24, 1.1, 1.6]]) disc(x, z, r, sm, 0.032, sx);
    // the pond: a plate of water just over the grass
    { const wt = lam({ color: 0x3a7a94, transparent: true, opacity: 0.9 }); for (const [x0, z0, x1, z1] of [[10, 27, 18, 30], [11, 26, 16, 27], [12, 30, 17, 31]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), wt); m.rotation.x = -Math.PI / 2; m.position.set(OX + (x0 + x1) / 2, 0.045, Z0 + (z0 + z1) / 2); root.add(m); } for (const [x, z] of [[11.4, 28.6], [15.6, 27.8], [14, 29.7]]) disc(x, z, 0.28, lam({ color: 0x3f8a38 }), 0.06); }
    const SAY = ['VAN DE GREEN AF!', 'HET GRAS! HET GRAS!', 'Dat is een GREEN, meneer!', 'Schoenen UIT!']; let on = -1, told = false, cd = 0;
    return { reset() { on = -1; told = false; cd = 0; }, tick(dt) { cd -= dt; if (run().results || cd > 0) return;
      const px = player.position.x - OX, pz = player.position.z - Z0, i = GREENS.findIndex(([x, z, r]) => Math.hypot(px - x, pz - z) < r); if (i === on) return; on = i; if (i < 0) return; cd = 6;
      const near = foes().filter((e) => e.userData.foe.alive && !(e.userData.foe.down > 0)).map((e) => [e.position.distanceTo(player.position), e]).filter(([d]) => d < 16).sort((a, b) => a[0] - b[0])[0]; if (!near) return;
      popup(near[1].position, SAY[Math.floor(Math.random() * SAY.length)], '#ffd36b', true); beep(740, 0.1, 'square', 0.04); alarm(player.position, 16); if (!told) { told = true; banner('DE GREEN', 'You are standing on it. Everybody who heard that is on his way.', 2.6); } } };
  },
};
