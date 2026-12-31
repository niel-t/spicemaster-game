// Den Kaas, joint 3: Haringhal De Gouden Graat, on the boulevard of Kaasveningen. The fish auction the gentlemen use as a letter box:
// what they send to the parties of De Kaaskamer goes in a herring barrel. Three barrels have to be opened (E). The twist is the floor:
// melting ice and fish scales. In the hall and the cold store Eddy starts slowly and slides on when he stops (def.slip, js/mission.js),
// and a gentleman on loafers who runs there may fall flat on his back.
//   grid 46 x 28: building x1-44 z1-22 · front wall row 23 · street z24-27
import { HEEREN, HEER_FLOORS, signer } from './heeren.js';
import { glowSprite, puddles, STREET_FURN } from './props.js';

const W = 46, H = 28, N = Math.PI, E = Math.PI / 2, Wt = -Math.PI / 2;

export default {
  ...HEEREN, id: 'goudengraat', name: 'De Gouden Graat', W, H, taskName: 'BARREL', slip: ['hal', 'koelcel'],
  bel: [[28, 13.4], [19.5, 9], [41.5, 19.5], [43.5, 9]],
  rooms: [['hal', 1, 12, 30, 22, 'ijsvloer'], ['winkel', 32, 12, 44, 22, 'marmer'], ['rokerij', 1, 1, 11, 10, 'kelder'], ['kantoor', 13, 1, 21, 6, 'tapijt'], ['gang', 13, 8, 21, 10, 'tiles'], ['pak', 23, 1, 30, 10, 'tiles'], ['koelcel', 32, 1, 44, 10, 'ijsvloer'], ['street', 0, 24, W - 1, H - 1, 'klinker']],
  layout({ put, putR }) {
    putR(10, 23, 11, 23, 'D'); putR(37, 23, 38, 23, 'D'); putR(31, 17, 31, 18, 'D'); putR(6, 11, 7, 11, 'D'); putR(17, 11, 18, 11, 'D'); putR(17, 7, 18, 7, 'D'); putR(26, 11, 27, 11, 'D');
    putR(12, 8, 12, 9, 'D'); putR(22, 8, 22, 9, 'D'); putR(31, 4, 31, 5, 'D'); putR(38, 11, 39, 11, 'D');
    for (const x of [3, 14, 19, 24]) putR(x, 23, x + 2, 23, '%'); putR(33, 23, 35, 23, '%'); putR(40, 23, 43, 23, '%');
    // the auction hall: sorting tables, crates of ice, the auctioneer's desk
    putR(4, 15, 9, 15, 'w'); putR(4, 19, 9, 19, 'w'); putR(14, 14, 20, 14, 'w'); putR(14, 18, 20, 18, 'w'); putR(24, 16, 25, 16, 'C'); putR(28, 20, 29, 21, 'C'); putR(1, 12, 2, 12, 'C'); putR(24, 20, 25, 20, 'C'); put(30, 12, 'X'); put(1, 22, 'C');
    // the shop: a counter with everything on ice, two standing tables
    putR(34, 15, 42, 15, 'K'); put(34, 19, 't'); put(41, 20, 't'); putR(43, 12, 44, 12, 'F'); put(32, 22, 'p');
    // the smokehouse: racks of herring
    putR(3, 3, 3, 7, 'R'); putR(7, 3, 7, 7, 'R'); putR(10, 1, 11, 1, 'C'); put(1, 10, 'X');
    // the office, the packing room, the cold store
    putR(16, 3, 19, 3, 'O'); put(13, 1, 'V'); putR(20, 6, 21, 6, 'S'); putR(25, 4, 28, 4, 'w'); putR(23, 1, 24, 1, 'C'); putR(29, 9, 30, 9, 'C');
    putR(35, 3, 35, 7, 'R'); putR(39, 3, 39, 7, 'R'); putR(43, 2, 43, 6, 'R'); putR(32, 10, 33, 10, 'C');
    for (const [x, ch] of [[2, 'l'], [23, 'l'], [43, 'l'], [15, 'v'], [31, 'v']]) put(x, 27, ch);
  },
  furn: { ...STREET_FURN, K: { color: 0x2f5a8a }, w: { color: 0xb8c4cc }, O: { color: 0x5a3018 }, S: { color: 0x1f3a5a }, R: { color: 0x5a4a3a }, C: { color: 0x3a7a9a } },
  rackGoods: [0xc8d4dc, 0x9ab0bc, 0xe0c878],
  floors: { ...HEER_FLOORS, ijsvloer: (g) => { g.fillStyle = '#b8d4de'; g.fillRect(0, 0, 64, 64); g.strokeStyle = 'rgba(80,120,140,.35)'; g.lineWidth = 1.5; for (let i = 0; i <= 64; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 64); g.moveTo(0, i); g.lineTo(64, i); g.stroke(); } for (let i = 0; i < 26; i++) { g.fillStyle = ['rgba(255,255,255,.5)', 'rgba(140,180,200,.35)'][i % 2]; g.beginPath(); g.ellipse(Math.random() * 64, Math.random() * 64, 2 + Math.random() * 6, 1 + Math.random() * 3, Math.random() * 3, 0, 7); g.fill(); } } },
  floorRep: { ijsvloer: 2.4, marmer: 2, tapijt: 1.6, kelder: 3, klinker: 2 }, hallCells: [], doorFloor: 'tiles',
  doorSigns: { '6,11': 'ROKERIJ', '17,11': 'KANTOOR', '26,11': 'INPAK', '38,11': 'KOELCEL', '37,23': 'WINKEL' },
  roomNames: { street: 'BOULEVARD KAASVENINGEN', hal: 'VISAFSLAG', winkel: 'VISWINKEL', rokerij: 'ROKERIJ', kantoor: 'KANTOOR', gang: 'GANG', pak: 'INPAKRUIMTE', koelcel: 'KOELCEL' },
  neon: { street: 0x9ad8ff, hal: 0xcfeeff, winkel: 0xffe0b0, koelcel: 0x8ac8ff },
  lights: [[10, 25.5, 0xffd8a0, 1.2], [38, 25.5, 0xffd8a0, 1.2], [7, 17, 0xe4f4ff, 1.6], [17, 16, 0xe4f4ff, 1.6], [26, 18, 0xe4f4ff, 1.4], [38, 18, 0xffe8c0, 1.6], [6, 5, 0xffa050, 1.3], [17, 4, 0xffd8a0, 1.4], [27, 5, 0xf0f8ff, 1.3], [38, 5, 0xa8dcff, 1.5]],
  mood: { bg: 0x0a1218, fogNear: 32, fogFar: 78, hemi: 0.68, sun: 0.55, sky: 0xe4f0f4, ground: 0x3a444a, wall: 0xdce4e4, cap: 0xf6f6f2, under: 0x3a4448 },
  van: { park: [17, 4.6], rot: Math.PI, from: W + 14, exit: [17.6, 3.0], solid: [13.7, 19.8, 3.45, 5.75] },
  start: [11, -0.7], bounds: [0.5, W - 0.3, -H, 10], validateFrom: [11, 25.5], minimap: true,
  bossLook: { front: '#1c2c4e', shirt: 0x1c2c4e, pants: 0xe8e2d0, cap: 0x1c2c4e, belly: 1.3, head: { hair: '#e8e4d8', brow: '#b8b0a0', hairLine: 50, iris: '#3a6a8a', beard: '#d8d4c8' } }, // the auctioneer: never been on a boat
  spawns: [[22, 25.4, 'bat', Wt, 'street'], [34, 25.4, 'cz', Wt, 'street'],
    [6.5, 17, 'cz', 0, 'hal', false, { argue: 'vis' }], [8, 17, 'bat', 0, 'hal', false, { argue: 'vis' }], [12, 20.5, 'cz', E, 'hal'], [17, 16, 'pump', Wt, 'hal'], [22.5, 15, 'bat', 0, 'hal', false, { shield: true }], [22.5, 19.5, 'cz', Wt, 'hal'], [28, 13.4, 'cz', Wt, 'hal'],
    [38, 13.5, 'cz', 0, 'winkel'], [36, 18, 'bat', 0, 'winkel'], [41.5, 18.5, 'pump', Wt, 'winkel'],
    [5, 5, 'machete', 0, 'rokerij'], [9.5, 8, 'cz', 0, 'rokerij'], [19.5, 9, 'bat', 0, 'gang'], [27, 7, 'shotgun', 0, 'pak'], [24.5, 6, 'cz', 0, 'pak'],
    [37, 5, 'cz', Wt, 'koelcel'], [41, 8.5, 'shotgun', Wt, 'koelcel'], [15, 5, 'cz', E, 'kantoor'], [17.5, 1.9, 'revolver', 0, 'kantoor', true]],
  loot: [[1.5, 1.5], [21.5, 1.5], [30, 1.5], [44.5, 1.5], [44, 21.5], [30, 15]],
  text: { area: 'DEN KAAS · DE GOUDEN GRAAT', banner: ['DE GOUDEN GRAAT', 'Haringhal. Fresh fish, old money.'],
    objective: 'Take herring hall <b>De Gouden Graat</b> and open the three <b>barrels</b> with post for De Kaaskamer (E). The floor is <b>ice and fish</b>: you slide on when you stop, and so do they. <span style="color:#ffd36b">Leave nobody standing.</span>',
    objectiveOwned: 'De Gouden Graat is <b>yours</b>. So is the smell. Drive home in the <b>Oofmobiel</b>.',
    objectiveCleared: '<b style="color:#6ed36e">De Gouden Graat is yours.</b> Grab any spice crates (E), then drive home in the <b>Oofmobiel</b>.',
    resultsTitle: 'DE GOUDEN GRAAT TAKEN', resultsHint: 'Three barrels of post, one of herring. Grab the spice crates (E), then drive home.',
    ownedBanner: ['DE GOUDEN GRAAT IS YOURS', 'Grab the spice crates, then drive home in the Oofmobiel.'], bossDown: ['REINIER VAN DER VLOOT IS DOWN', 'Going once. Going twice.'],
    taskHint: 'Open the barrels (E): the hall, the smokehouse, the cold store.', tasksDone: 'NO MORE POST',
    tips: ['On the pale floor you slide on after you let go. Stop early, or slide into cover on purpose.', 'A gentleman who runs over the ice can fall on his back. That is your moment.', 'The shop has its own door on the boulevard, and a dry floor. From there it is one door to the cold store.'] },
  decorate(ctx) {
    const { THREE, root, OX, Z0, box, cyl, lam, floorW, T, neonRect, banner, foes, floored } = ctx, sign = signer(ctx);
    floorW(OX - 14, OX + W + 14, 0, 2.6, T.paving, 1.5); floorW(OX - 14, OX + W + 14, 2.6, 8.4, T.asphalt, 4);
    sign('DE GOUDEN GRAAT', 8.6, 0.85, 14, 3.1, 24.03, '#1c2c4e', '#f2d68a', 60); neonRect(root, OX + 14, 3.1, 8.8, 1.0, Z0 + 24.07, 0x9ad8ff); { const gl = glowSprite(THREE, 0x9ad8ff, 8, 3, 0.28); gl.position.set(OX + 14, 1.7, Z0 + 25); root.add(gl); }
    sign('VISWINKEL · HOFLEVERANCIER', 6, 0.55, 38, 2.7, 24.03, '#1c2c4e', '#f4f0e4', 44); sign('PAS OP: GLAD', 2.6, 0.45, 22, 2.4, 12.03, '#f2c31a', '#1a1a1a', 60); sign('POST VOOR DE KAMER', 3.4, 0.45, 4, 2.4, 12.03, '#f4f0e4', '#1c2c4e', 44); sign('-18°', 1.4, 0.5, 41.5, 2.4, 12.03, '#1c2c4e', '#9ad8ff', 70);
    puddles(THREE, root, [[OX + 8, Z0 + 25.4, 0.8], [OX + 12, Z0 + 21, 1.1], [OX + 23, Z0 + 17.4, 0.9], [OX + 37, Z0 + 9, 0.8], [OX + 3, Z0 + 17, 0.7]]);
    // fish on the sorting tables, ice under it
    const ice = lam({ color: 0xe8f4fa }), fish = [lam({ color: 0x9ab0bc }), lam({ color: 0xc8d4dc }), lam({ color: 0xe08a6a })];
    for (const [x0, x1, z] of [[4, 10, 15.5], [4, 10, 19.5], [14, 21, 14.5], [14, 21, 18.5]]) { box(x1 - x0 - 0.3, 0.1, 0.72, ice, OX + (x0 + x1) / 2, 1.0, Z0 + z, root, false); for (let x = x0 + 0.5, i = 0; x < x1 - 0.3; x += 0.62, i++) { const f = box(0.46, 0.09, 0.15, fish[(i + z) % 3 | 0], OX + x, 1.09, Z0 + z + (i % 2 ? 0.16 : -0.16), root, false); f.rotation.y = 0.3 - (i % 3) * 0.3; } }
    // the auction clock
    cyl(1.05, 1.05, 0.12, lam({ color: 0xf4f0e4 }), OX + 12.5, 2.5, Z0 + 12.1, root, 24).rotation.x = E; for (let i = 0; i < 12; i++) box(0.05, 0.16, 0.03, lam({ color: 0x1c2c4e }), OX + 12.5 + Math.sin(i * N / 6) * 0.88, 2.5 + Math.cos(i * N / 6) * 0.88, Z0 + 12.18, root, false); box(0.07, 0.8, 0.03, lam({ color: 0xc8202a }), OX + 12.7, 2.8, Z0 + 12.2, root, false).rotation.z = -0.5;
    const wood = lam({ color: 0x8a5a2a }), hoop = lam({ color: 0x3a3c42 }), env = lam({ color: 0xfaf6ea, emissive: 0x2a2820 });
    const POST = [[[27, 19], 'Vat 1: Vrije Friet Partij', '"Dear Bob, W 40.000, for the frying oil. Kind regards, nobody."'], [[5.2, 9.2], 'Vat 2: Partij van de Kaas', '"Dear Truus, a wheel of the old one. You know which law. You do not know us."'], [[41.5, 5], 'Vat 3: public affairs', '"J. has written it all down, in bullet points. Clear, but unkind. Ask him who he thinks will read it. P.B."']];
    const tasks = POST.map(([[x, z], label, say]) => { const g = new THREE.Group(); g.position.set(OX + x, 0, Z0 + z); root.add(g); cyl(0.4, 0.36, 0.95, wood, 0, 0.48, 0, g, 14); for (const y of [0.18, 0.78]) cyl(0.42, 0.42, 0.06, hoop, 0, y, 0, g, 14); const e = box(0.34, 0.03, 0.24, env, 0, 0.98, 0, g, false); e.rotation.y = 0.4;
      return { pos: new THREE.Vector3(OX + x, 0, Z0 + z + 0.7), obj: g, label: `${label} openen`, score: 500, doneText: 'GELEZEN!', act() { e.visible = false; setTimeout(() => banner(label.toUpperCase(), say, 3.4), 900); }, reset(done) { e.visible = !done; } }; });
    // a gentleman running on the ice: now and then his loafers go
    let t = 0; const last = new Map();
    return { tasks, reset() { last.clear(); t = 0; }, tick(dt) { if ((t += dt) < 0.25) return; const step = t; t = 0; for (const e of foes()) { const f = e.userData.foe; if (!f.alive || f.down > 0 || f.boss || f.spec === 'bel') { last.delete(e); continue; } const p = last.get(e), x = e.position.x - OX, z = e.position.z - Z0; last.set(e, [x, z]); if (!p) continue; const v = Math.hypot(x - p[0], z - p[1]) / step; if (v > 2.6 && v < 12 && ctx.slipAt(e.position.x, e.position.z) && Math.random() < 0.035) floored(e, [(x - p[0]) / (v * step), (z - p[1]) / (v * step)], ['Mijn LOAFERS!', 'Hoogst glad!', 'Oei. Pardon.'][Math.random() * 3 | 0]); } } };
  },
};
