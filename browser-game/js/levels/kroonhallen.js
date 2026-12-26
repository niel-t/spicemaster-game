// De Kroon van Kaasland, part 3: the closing raids. In the last week of a season Oom Gerrit sells the address of the challenger's own
// hall (js/kroon.js), and winning there ends their push. Four halls, one shared outside (a street strip along the bottom, the front
// wall on row 23), and in each one a small twist that fits its owner:
//   kemalhal  Kruidenkoning Cash & Carry, Zaandam: aisles of racks, tubs of paprika that burst when shot, Kemal on his throne
//   blokhal   Blokaas Specijeren, Almere: a lot of very cheap guards. Hans and Conny are no enemies; the job is their three price lists
//   noothal   Pakhuis Nootmuskaat, Rotterdam: one warehouse in two halves, a brother in each; guards on the tape argue and see nothing
//   zenhal    Zeegaal Studio's, Hilversum: painted canvas walls that hide you but stop no bullets, and Steven himself in the temple set
// def.hall: js/mission.js never writes these to state.owned, state.lootTaken or state.tins. They are won for the season, not taken.
//   grid 40 x 28: building x1-38 z1-22 · front wall row 23 · street z24-27 · start at the front door, 6.5
import { WIE } from '../kroonwie.js';
import { lookOf } from '../buurtfolk.js';
import { glowSprite, puddles, STREET_FURN } from './props.js';

const W = 40, H = 28;
const FLOORS = {
  straat: (g) => { g.fillStyle = '#4a4844'; g.fillRect(0, 0, 64, 64); for (let y = 0; y < 64; y += 16) for (let x = (y / 16) % 2 ? 0 : 16; x < 64; x += 32) { g.fillStyle = ['#5a5852', '#54524c'][(x + y) % 2]; g.fillRect(x + 1, y + 1, 30, 14); } },
  winkel: (g) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? '#e6e0d2' : '#cfc6b4'; g.fillRect(x * 16, y * 16, 16, 16); } },
  beton: (g) => { g.fillStyle = '#6a6862'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.13})`; g.fillRect(Math.random() * 64, Math.random() * 64, 3, 3); } },
  tapijt: (g) => { g.fillStyle = '#4a1c56'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#d8a83a'; g.lineWidth = 2; g.strokeRect(8, 8, 48, 48); g.beginPath(); g.moveTo(32, 18); g.lineTo(46, 32); g.lineTo(32, 46); g.lineTo(18, 32); g.closePath(); g.stroke(); },
  linoleum: (g) => { g.fillStyle = '#a8a48e'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 160; i++) { g.fillStyle = ['rgba(90,86,70,.25)', 'rgba(230,226,206,.25)'][i % 2]; g.fillRect(Math.random() * 64, Math.random() * 64, 3, 2); } g.strokeStyle = 'rgba(60,56,44,.35)'; g.strokeRect(0, 0, 64, 64); },
  tatami: (g) => { g.fillStyle = '#b8a868'; g.fillRect(0, 0, 64, 64); for (let y = 0; y < 64; y += 2) { g.fillStyle = y % 4 ? 'rgba(90,76,30,.12)' : 'rgba(255,245,190,.12)'; g.fillRect(0, y, 64, 1); } g.fillStyle = '#2a2418'; g.fillRect(0, 0, 64, 3); g.fillRect(31, 0, 3, 64); },
  studio: (g) => { g.fillStyle = '#4a464e'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 200; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`; g.fillRect(Math.random() * 64, Math.random() * 64, 3, 1); } },
};

function hall(cfg) {
  const C = WIE[cfg.who], G = C.gang;
  return {
    id: C.hall.id, name: C.hall.name, W, H, hall: cfg.who, noDress: true, joint: cfg.joint || null,
    faction: G.faction, factionName: G.factionName, foeHp: cfg.foeHp || 2, foeCap: G.foeCap, foeLooks: G.foeLooks, alertLines: G.alertLines, taskName: cfg.taskName,
    rooms: [...cfg.rooms, ['street', 0, 24, W - 1, H - 1, 'straat']],
    layout(api) {
      for (const [x, z, t, side] of cfg.doors) if (side) api.putR(x, z, x, z + 1, t || 'D'); else api.putR(x, z, x + 1, z, t || 'D');
      cfg.layout(api); for (const [x, ch] of [[2, 'l'], [14, 'l'], [25, 'l'], [37, 'l'], [18, 'v'], [34, 'v']]) api.put(x, 27, ch);
    },
    furn: { ...STREET_FURN, ...(cfg.furn || {}) }, rackGoods: cfg.goods,
    floors: FLOORS, floorRep: { straat: 2.2, winkel: 1.6, beton: 3, tapijt: 2, linoleum: 2, tatami: 3.4, studio: 3 },
    hallCells: [], doorSigns: cfg.doorSigns || {}, roomNames: { street: C.hall.place.toUpperCase(), ...cfg.roomNames }, neon: { street: C.id === 'zee' ? 0xc82a34 : C.id === 'blok' ? 0xdfe8ff : C.goldHex, ...(cfg.neon || {}) }, lights: [[8, 25.5, 0xffd8a0, 1.2], [30, 25.5, 0xffd8a0, 1.2], ...cfg.lights],
    mood: { bg: 0x0a0c12, fogNear: 32, fogFar: 78, hemi: 0.52, sun: 0.5, sky: 0xe4e4e8, ground: 0x34322e, wall: 0x6a5a4a, cap: 0xd8d0c0, under: 0x2e2a26, ...(cfg.mood || {}) },
    van: { park: [14, 4.6], rot: Math.PI, from: W + 14, exit: [14.6, 3.0], solid: [10.7, 16.8, 3.45, 5.75] },
    start: [7, -0.7], bounds: [0.5, W - 0.3, -H, 10], validateFrom: [7, 25.5], minimap: true,
    spawns: cfg.spawns, loot: cfg.loot, text: { area: `${C.hall.place.toUpperCase()} · ${C.hall.name.toUpperCase()}`, resultsTitle: `${C.hall.name.toUpperCase()} CLOSED`, objectiveOwned: `No more vans from ${C.hall.place} this season. Drive home in the <b>Oofmobiel</b>.`,
      objectiveCleared: `<b style="color:#6ed36e">${C.hall.name} is out of business.</b> Grab any spice crates (E), then drive home in the <b>Oofmobiel</b>.`, ownedBanner: ['THE PUSH IS OVER', 'Grab the spice crates, then drive home in the Oofmobiel.'], ...cfg.text },
    decorate(ctx) {
      const { THREE, root, OX, Z0, floorW, T, signTex, neonRect } = ctx;
      const sign = (t, w, h, bg, fg, x, y, z, ry = 0, size = 60) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: signTex([{ t, size }], bg, fg, 512, Math.round(512 * h / w)) })); m.position.set(OX + x, y, Z0 + z); m.rotation.y = ry; root.add(m); return m; };
      floorW(OX - 14, OX + W + 14, 0, 2.6, T.paving, 1.5); floorW(OX - 14, OX + W + 14, 2.6, 8.4, T.asphalt, 4);
      cfg.signs.forEach(([t, x, w, fg, bg], i) => { sign(t, w, i ? 0.5 : 0.8, bg || C.c, fg || C.gold, x, i ? 2.4 : 3.1, 24.03, 0, i ? 44 : 60); if (!i) { const n = new THREE.Color(fg || C.gold).getHex(); neonRect(root, OX + x, 3.1, w + 0.2, 0.95, Z0 + 24.07, n); const gl = glowSprite(THREE, n, 7, 3, 0.3); gl.position.set(OX + x, 1.7, Z0 + 25); root.add(gl); } });
      puddles(THREE, root, [[OX + 11, Z0 + 25.4, 0.8], [OX + 24, Z0 + 26.4, 0.6], [OX + 33, Z0 + 25.2, 0.7]]);
      return (cfg.decorate && cfg.decorate({ ...ctx, sign, C })) || {};
    },
  };
}
const N = Math.PI, E = Math.PI / 2, Wt = -Math.PI / 2; // facing: 0 looks south, to the street

// ---------------------------------------------------------------- Kemal, Zaandam
export const kemalhal = hall({
  who: 'kemal', foeHp: 1, goods: [0xc8241a, 0xe8a820, 0x5a2468], joint: { act: 1, k: 3, gang: 'lampas' }, // one of his men throws bottles of frying fat (js/specialists.js)
  rooms: [['kassa', 1, 14, 12, 22, 'winkel'], ['lager', 1, 1, 12, 12, 'beton'], ['gangpaden', 14, 10, 38, 22, 'beton'], ['troonzaal', 14, 1, 38, 8, 'tapijt']],
  doors: [[6, 23], [30, 23], [13, 17, 'D', 1], [6, 13], [13, 4, 'D', 1], [18, 9], [33, 9]],
  doorSigns: { '6,13': 'LAGER', '30,23': 'LEVERANCIERS', '18,9': 'DE KONING', '33,9': 'PRIVE' },
  layout({ put, putR }) {
    putR(2, 18, 2, 20, 'K'); putR(9, 19, 11, 19, 'K'); putR(1, 14, 3, 14, 'R'); put(12, 22, 'p'); put(1, 22, 'p'); // the tills
    putR(2, 2, 2, 6, 'R'); putR(5, 3, 7, 4, 'C'); putR(5, 8, 6, 9, 'C'); putR(9, 9, 10, 10, 'C'); put(10, 2, 'X'); putR(1, 10, 2, 10, 'u');
    for (const z of [12, 15, 18]) { putR(17, z, 23, z, 'R'); putR(27, z, 35, z, 'R'); } // the aisles
    putR(25, 13, 25, 14, 'u'); putR(25, 18, 25, 19, 'u'); put(15, 21, 'u'); put(37, 20, 'u'); putR(20, 21, 22, 21, 'C'); put(37, 11, 'X');
    putR(17, 2, 19, 2, 'S'); putR(33, 2, 35, 2, 'S'); put(22, 5, 'p'); put(30, 5, 'p'); putR(25, 1, 27, 1, 'A'); putR(20, 6, 21, 6, 'T'); putR(32, 6, 33, 6, 'T'); put(38, 1, 'V');
  },
  furn: { u: { h: 0.95, cover: true, draw: ({ box, cyl, lam, root, n, cx, cz, x, OX }) => { box(n - 0.08, 0.14, 0.92, lam({ color: 0x8a6236 }), cx, 0.07, cz, root, false); for (let k = 0; k < n; k++) { cyl(0.42, 0.36, 0.7, lam({ color: 0x5a2468 }), OX + x + k + 0.5, 0.49, cz, root, 14); cyl(0.4, 0.3, 0.2, lam({ color: (x + k) % 2 ? 0xe8a820 : 0xc8241a }), OX + x + k + 0.5, 0.9, cz, root, 14); } } } },
  roomNames: { kassa: 'KASSA', lager: 'LAGER', gangpaden: 'GANGPADEN', troonzaal: 'TROONZAAL' },
  neon: { kassa: 0xffd24a, gangpaden: 0xf2efe6, troonzaal: 0xb060d8 },
  lights: [[6, 18, 0xffe8c0, 1.5], [6, 6, 0xffd8a0, 1.2], [19, 13.5, 0xf2efe6, 1.3], [31, 13.5, 0xf2efe6, 1.3], [25, 20, 0xffe0b0, 1.2], [19, 4, 0xd088f0, 1.4], [33, 4, 0xd088f0, 1.4], [26, 3, 0xffd24a, 1.6]],
  mood: { wall: 0x5a3a66, cap: 0xe0c070 },
  spawns: [[22, 25.4, 'bat', Wt, 'street'], [35, 25.4, 'makarov', Wt, 'street'], [4, 16.5, 'makarov', 0, 'kassa'], [10.5, 17, 'bat', Wt, 'kassa'], [8, 6, 'shotgun', 0, 'lager'], [3.5, 8, 'bat', E, 'lager'],
    [20, 13.5, 'makarov', E, 'gangpaden'], [22, 16.6, 'bat', E, 'gangpaden'], [33, 16.6, 'makarov', Wt, 'gangpaden', false, { shield: true }], [29, 20.5, 'makarov', 0, 'gangpaden'], [36.5, 17, 'bat', Wt, 'gangpaden'],
    [18, 4.5, 'makarov', E, 'troonzaal'], [34, 4.5, 'makarov', Wt, 'troonzaal', false, { shield: true }], [23.5, 7, 'bat', 0, 'troonzaal'], [26.5, 3.2, 'shotgun', 0, 'troonzaal', true, 'kemal']],
  loot: [[1.5, 12.2], [11.5, 1.5], [15.5, 11.5], [37.5, 22.3], [37, 7.5]],
  signs: [['KRUIDENKONING CASH & CARRY', 19, 12], ['ER IS ER MAAR ÉÉN', 33, 5]],
  text: { banner: ['CASH & CARRY', 'Kemal\'s own hall. It says king on the door too.'],
    objective: 'Close <b>Kruidenkoning Cash & Carry</b>. The tubs of <b>paprika</b> burst when shot and floor whoever stands next to them. Kemal holds court behind the aisles. <span style="color:#ffd36b">Leave nobody standing.</span>',
    resultsHint: 'Kemal is counting his vans. All of them are standing still. Grab the spice crates (E), then drive home.', bossDown: ['KEMAL IS DOWN', 'The throne was a garden chair.'],
    tips: ['Shoot a tub of paprika when his men stand next to it: they go down sneezing. So do you.', 'The racks in the aisles block sight. Look before you turn a corner.', 'LEVERANCIERS is a second way in, straight into the aisles.'] },
  decorate({ THREE, root, OX, Z0, box, cyl, lam, sign, spill }) {
    const gold = lam({ color: 0xffd24a, emissive: 0x3a2800 }), x = OX + 26.5, z = Z0 + 1.5; // the throne: a garden chair with gold paint, on two pallets
    box(3, 0.24, 1, lam({ color: 0x8a6236 }), x, 0.12, z, root); box(0.9, 0.1, 0.7, gold, x, 0.72, z + 0.05, root); for (const s of [-1, 1]) { box(0.08, 0.5, 0.6, gold, x + s * 0.42, 0.95, z + 0.05, root); for (const d of [-0.25, 0.3]) box(0.07, 0.5, 0.07, gold, x + s * 0.4, 0.48, z + d, root); }
    for (let i = -2; i <= 2; i++) box(0.13, 1.1 + (2 - Math.abs(i)) * 0.16, 0.06, gold, x + i * 0.19, 1.3, z - 0.3, root);
    sign('KONING', 3.2, 0.6, '#5a2468', '#ffd24a', 26.5, 2.7, 1.03); sign('GRATIS PAPRIKA', 3, 0.5, '#ffd24a', '#5a2468', 5, 2.5, 14.03); sign('KASSA 1 T/M 1', 2.6, 0.45, '#5a2468', '#ffffff', 10, 2.5, 14.03);
    const burst = new Set();
    return { reset() { burst.clear(); }, onShot(ch, gx, gz) { if (ch !== 'u') return false; const k = `${gx},${gz}`; if (burst.has(k)) return false; burst.add(k); spill(new THREE.Vector3(OX + gx + 0.5, 0, Z0 + gz + 0.5), 1.9, { text: 'PAPRIKA!', color: 0xd8461e }); return true; } };
  },
});

// ---------------------------------------------------------------- Hans & Conny, Almere
export const blokhal = hall({
  who: 'blok', foeHp: 1, taskName: 'PRICE LIST', goods: [0xb8b0a0, 0x9a927e, 0xd8d0b8],
  rooms: [['toonzaal', 1, 15, 12, 22, 'linoleum'], ['kantine', 1, 1, 12, 13, 'linoleum'], ['hal', 14, 8, 38, 22, 'beton'], ['kantoor', 14, 1, 25, 6, 'linoleum'], ['archief', 27, 1, 38, 6, 'beton']],
  doors: [[6, 23], [29, 23], [13, 18, 'D', 1], [5, 14], [13, 10, 'D', 1], [18, 7], [32, 7], [26, 3, 'D', 1]],
  doorSigns: { '5,14': 'KANTINE', '18,7': 'KLOPPEN A.U.B.', '32,7': 'ARCHIEF', '29,23': 'LADEN & LOSSEN' },
  layout({ put, putR }) {
    putR(9, 16, 11, 16, 'K'); putR(2, 17, 2, 19, 'R'); put(1, 22, 'p'); put(12, 21, 'p');
    putR(3, 4, 5, 4, 'T'); putR(3, 8, 5, 8, 'T'); putR(9, 4, 10, 4, 'T'); putR(9, 7, 10, 7, 'T'); putR(1, 1, 3, 1, 'F'); put(12, 1, 'M'); put(1, 12, 'p');
    for (const x of [17, 22, 27, 32]) for (const z of [11, 15, 19]) putR(x, z, x + 1, z + 1, 'C'); // every pallet exactly 40 cm from the next. Hans measured
    put(37, 9, 'X'); put(37, 21, 'X'); putR(36, 13, 36, 16, 'R');
    putR(20, 3, 22, 3, 'O'); putR(14, 1, 16, 1, 'R'); put(25, 1, 'F'); put(14, 6, 'p');
    for (const x of [29, 35]) putR(x, 2, x, 4, 'R'); putR(38, 1, 38, 2, 'F'); putR(31, 4, 32, 4, 'O');
  },
  roomNames: { toonzaal: 'TOONZAAL', kantine: 'KANTINE', hal: 'HAL 1 (VAN 1)', kantoor: 'KANTOOR', archief: 'ARCHIEF' },
  neon: { toonzaal: 0xdfe8ff, kantine: 0xdfe8ff }, // one strip a room, and only where the customers come
  lights: [[6, 19, 0xe8f0ff, 1.3], [7, 7, 0xe8f0ff, 1.1], [19, 13, 0xe8f0ff, 1.0], [31, 13, 0xe8f0ff, 1.0], [25, 20, 0xe8f0ff, 1.0], [19, 4, 0xffe8b0, 1.2], [32, 4, 0xe8f0ff, 0.9]],
  mood: { wall: 0x8a8c90, cap: 0xc8ccd4, hemi: 0.66 },
  spawns: [[20, 25.4, 'bat', Wt, 'street'], [34, 25.4, 'bat', Wt, 'street'], [4, 21, 'bat', E, 'toonzaal'], [10, 18.5, 'makarov', Wt, 'toonzaal'], [7, 5.5, 'bat', 0, 'kantine', false, { argue: 'kantine' }], [8, 5.5, 'bat', Wt, 'kantine', false, { argue: 'kantine' }], [3, 10.5, 'makarov', E, 'kantine'], [10.5, 11, 'makarov', 0, 'kantine'],
    [15.5, 13, 'makarov', 0, 'hal'], [20.5, 13.5, 'bat', E, 'hal', false, { shield: true }], [25.5, 17.5, 'makarov', Wt, 'hal'], [30.5, 13.5, 'makarov', Wt, 'hal', false, { shield: true }], [35, 18.5, 'shotgun', Wt, 'hal'], [20.5, 21.5, 'makarov', E, 'hal'], [30.5, 21.5, 'makarov', Wt, 'hal'], [25.5, 9.5, 'shotgun', 0, 'hal'], [34.5, 10, 'makarov', Wt, 'hal'],
    [17, 4, 'makarov', 0, 'kantoor'], [33.5, 5.5, 'bat', Wt, 'archief', false, { shield: true }], [28, 3, 'makarov', E, 'archief']],
  loot: [[1.5, 20.5], [12, 12.5], [15, 21.8], [38, 6], [37.8, 18.5]],
  signs: [['BLOKAAS SPECIJEREN', 16, 9, '#ffffff', '#1a3a7a'], ['ALTIJD GOEDKOPER', 31.5, 5, '#1a3a7a', '#ffffff']],
  text: { banner: ['BLOKAAS SPECIJEREN', 'Almere. Every light off that can be off.'],
    objective: 'Close <b>Blokaas Specijeren</b>. Shred the three <b>master price lists</b> (E): canteen, office, archive. The guards are the cheapest in Almere, and there are a lot of them. Hans and Conny do not fight. <span style="color:#ffd36b">Leave no guard standing.</span>',
    resultsHint: 'Nobody in Almere knows what anything costs any more. Grab the spice crates (E), then drive home.', bossDown: ['DOWN', ''], taskHint: 'Shred the price lists (E): canteen, office, archive.', tasksDone: 'NO MORE HALF PRICE',
    tips: ['One hit and a Blokaas guard goes down. They come in numbers instead.', 'Two guards in the canteen argue about the coffee money. They see nothing.', 'The three price lists hang in the canteen, the office and the archive.'] },
  decorate({ THREE, root, OX, Z0, box, lam, sign, C, makePerson, animate, player, popup, banner, run }) {
    sign('KOFFIE: W 2 IN HET POTJE', 3.2, 0.42, '#f2f4f8', '#1a3a7a', 7.5, 2.4, 1.03, 0, 40); sign('LICHT UIT = WINST', 3, 0.42, '#f2f4f8', '#b8201a', 25, 2.4, 8.03, 0, 40); sign('NIET AANKOMEN. H.', 2.4, 0.4, '#f2f4f8', '#1a3a7a', 32.5, 2.4, 1.03, 0, 40);
    // Hans and Conny behind his desk: never enemies, never hit
    const [hans, conny] = C.looks.map((l, i) => { const p = makePerson({ ps2: lookOf(l) }); if (p.parent) p.parent.remove(p); root.add(p); p.position.set(OX + 20.5 + i * 1.3, 0, Z0 + 2); p.userData.foe = undefined; return p; });
    const LIST = [[[7.5, 1.12, 0], 'De kantinelijst', '(Conny) HANS! He tore up the canteen list! That was the LAMINATED one!'], [[21.5, 3.5, 1], 'De hoofdlijst', '(Hans) That is the original. 1994. There is no copy. Copies are ten cents.'], [[31.5, 4.5, 1], 'De archieflijst', '(Conny) Always us, Hans! Always us!']];
    const tasks = LIST.map(([[x, z, desk], label, say], i) => { const g = new THREE.Group(); g.position.set(OX + x, desk ? 0.82 : 1.5, Z0 + z); root.add(g);
      box(desk ? 0.62 : 0.8, desk ? 0.02 : 1.05, desk ? 0.8 : 0.03, lam({ color: 0xffffff, emissive: 0x333333 }), 0, 0, 0, g, false); for (let k = 0; k < 5; k++) if (desk) box(0.46, 0.012, 0.05, lam({ color: 0x1a3a7a }), 0, 0.012, -0.28 + k * 0.13, g, false); else box(0.6, 0.06, 0.012, lam({ color: 0x1a3a7a }), 0, 0.38 - k * 0.17, 0.02, g, false);
      return { pos: new THREE.Vector3(OX + x, 0, Z0 + z + (desk ? 1.1 : 0.9)), obj: g, label: `${label} versnipperen`, score: 1500, doneText: 'VERSNIPPERD!', act() { g.visible = false; const [w, t] = [say.slice(1, say.indexOf(')')), say.slice(say.indexOf(')') + 2)]; setTimeout(() => banner(w.toUpperCase(), t, 3), 1700); }, reset(done) { g.visible = !done; }, i }; });
    const SAY = [[hans, ['U staat niet in het rooster.', 'Dat is schade. Ik noteer het.', 'Weet u wat een kogel kost?']], [conny, ['HANS! Doe iets!', 'Dit overkomt ALTIJD ons!', 'Ik bel mijn zus!']]]; let cd = 0, n = 0;
    return { tasks, tick(dt) { cd -= dt; const d = Math.hypot(player.position.x - hans.position.x, player.position.z - hans.position.z); if (d > 14) return;
      for (const p of [hans, conny]) { animate(p, 0, dt); p.rotation.y = Math.atan2(player.position.x - p.position.x, player.position.z - p.position.z); }
      if (d < 8 && cd <= 0 && !run().results) { cd = 4.5; const [p, L] = SAY[n % 2]; popup(p.position, L[(n >> 1) % L.length], '#dfe8ff'); n++; } } };
  },
});

// ---------------------------------------------------------------- the twins, Rotterdam: everything twice, mirrored around the tape
export const noothal = hall({
  who: 'noot', foeHp: 1, goods: [0x7a4a24, 0x1f5a44, 0xc8641e], joint: { act: 3, k: 3, gang: 'abdavissies' }, // harbour men: one of them fires flares, no M16s (playtest 2026-12-26)
  rooms: [['noot', 1, 1, 18, 6, 'linoleum'], ['muskaat', 20, 1, 38, 6, 'linoleum'], ['pakhuis', 1, 15, 38, 22, 'beton'], ['achter', 1, 8, 38, 13, 'beton']],
  doors: [[6, 23], [32, 23], [10, 14], [28, 14], [8, 7], [30, 7], [19, 3, 'D', 1]] /* a front and a back: in one open hall all of them came at once (playtest 2026-12-26) */,
  doorSigns: { '6,23': 'NOOT', '32,23': 'MUSKAAT', '8,7': 'NOOT', '30,7': 'MUSKAAT', '19,3': 'VERBODEN' },
  layout({ put, putR }) {
    const two = (x0, z0, x1, z1, ch) => { putR(x0, z0, x1, z1, ch); putR(39 - x1, z0, 39 - x0, z1, ch); }; // his side and his brother's side
    two(3, 18, 8, 18, 'R'); two(11, 18, 16, 18, 'R'); two(3, 10, 6, 10, 'R'); two(10, 10, 15, 10, 'R'); two(7, 12, 8, 12, 'C'); two(13, 20, 14, 21, 'C'); two(16, 12, 16, 12, 'C'); two(1, 22, 1, 22, 'X'); two(17, 10, 17, 10, 'X');
    two(4, 3, 6, 3, 'O'); two(1, 1, 3, 1, 'R'); two(12, 2, 14, 2, 'S'); two(16, 6, 16, 6, 'p'); two(1, 5, 1, 5, 'V');
  },
  roomNames: { noot: 'KANTOOR NOOT', muskaat: 'KANTOOR MUSKAAT', pakhuis: 'PAKHUIS (HALF OM HALF)', achter: 'ACHTER (OOK HALF OM HALF)' },
  neon: { noot: 0x40c090, muskaat: 0xff9a40, pakhuis: 0xf6d9a0 },
  lights: [[6, 12, 0xd8ffe8, 1.2], [33, 12, 0xffe0c0, 1.2], [13, 17, 0xd8ffe8, 1.2], [26, 17, 0xffe0c0, 1.2], [6, 20, 0xd8ffe8, 1.1], [33, 20, 0xffe0c0, 1.1], [9, 4, 0x80e8b8, 1.4], [30, 4, 0xffb070, 1.4]],
  mood: { wall: 0x5a4638, cap: 0xd8c8a0 },
  spawns: [ // Noot's man, Muskaat's man, and so on: foeLooks alternate green and orange
    [26, 25.4, 'bat', Wt, 'street'], [35, 25.4, 'makarov', Wt, 'street'], [19.3, 16.5, 'bat', E, 'pakhuis', false, { argue: 'tape' }], [20.8, 16.5, 'makarov', Wt, 'pakhuis', false, { argue: 'tape' }], [4, 16.5, 'makarov', 0, 'pakhuis'], [35, 16.5, 'makarov', 0, 'pakhuis'],
    [19.3, 9.5, 'makarov', E, 'achter', false, { argue: 'tape2' }], [20.8, 9.5, 'bat', Wt, 'achter', false, { argue: 'tape2' }], [12.5, 8.7, 'bat', 0, 'achter', false, { shield: true }], [26.5, 8.7, 'makarov', 0, 'achter', false, { shield: true }], [3, 12, 'shotgun', E, 'achter'], [36, 12, 'makarov', Wt, 'achter'],
    [14.5, 4.5, 'makarov', 0, 'noot'], [24.5, 4.5, 'makarov', 0, 'muskaat'], [8.5, 3, 'revolver', 0, 'noot', true, 'noot'], [30.5, 3, 'revolver', 0, 'muskaat', true, 'muskaat']],
  loot: [[1.5, 8.5], [38.2, 8.5], [1.5, 17.5], [38.2, 17.5], [18, 1.5], [21, 1.5]],
  signs: [['GEBROEDERS NOOTMUSKAAT', 19.5, 11], ['NOOT', 9.2, 2.4, '#f6d9a0', '#1f5a44'], ['MUSKAAT', 35.6, 2.8, '#f6d9a0', '#c8641e']],
  text: { banner: ['PAKHUIS NOOTMUSKAAT', 'One warehouse. Two owners. One roll of tape.'],
    objective: 'Close <b>Pakhuis Nootmuskaat</b>. The left half is <b>Noot\'s</b>, the right half <b>Muskaat\'s</b>, and both brothers are in. The guards along the <b>tape</b> argue about whose side it is on and see nothing. <span style="color:#ffd36b">Leave nobody standing.</span>',
    resultsHint: 'For the first time in years the brothers agree on something: it is your fault. Grab the spice crates (E), then drive home.', bossDown: ['A TWIN IS DOWN', 'The other one felt that.'],
    tips: ['Guards on the tape argue. Walk up behind them.', 'Two brothers, two offices, one door between them that nobody uses.', 'Both halves are the same, only mirrored. Know one side and you know the other.'] },
  decorate({ THREE, root, OX, Z0, sign, canvasTex, foes, banner, run, player }) {
    const t = canvasTex(32, 64, (g) => { g.fillStyle = '#ffd23a'; g.fillRect(0, 0, 32, 64); g.fillStyle = '#1a1a1a'; for (const y of [0, 32]) { g.beginPath(); g.moveTo(0, y + 16); g.lineTo(32, y); g.lineTo(32, y + 14); g.lineTo(0, y + 30); g.closePath(); g.fill(); } }); t.wrapT = THREE.RepeatWrapping; t.repeat.y = 15;
    const tape = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 15), new THREE.MeshBasicMaterial({ map: t })); tape.rotation.x = -Math.PI / 2; tape.position.set(OX + 19.5 + 0.5, 0.035, Z0 + 15.5); root.add(tape);
    sign('KANT VAN NOOT', 2.6, 0.45, '#1f5a44', '#f6d9a0', 15, 2.4, 8.03, 0, 44); sign('KANT VAN MUSKAAT', 3, 0.45, '#c8641e', '#f6d9a0', 24.6, 2.4, 8.03, 0, 44); sign('NOOT & MUSKAAT', 3, 0.5, '#1f5a44', '#f6d9a0', 9, 2.5, 1.03, 0, 44); sign('MUSKAAT & NOOT', 3, 0.5, '#c8641e', '#f6d9a0', 30, 2.5, 1.03, 0, 44);
    let told = false;
    return { reset() { told = false; }, tick() { if (told || run().results) return; const B = foes().filter((e) => e.userData.foe.type === 'noot' || e.userData.foe.type === 'muskaat'), up = B.filter((e) => e.userData.foe.alive);
      if (B.length === 2 && up.length === 1) { told = true; const n = up[0].userData.foe.type; Object.assign(up[0].userData.foe, { met: true, state: 'search', sx: player.position.x, sz: player.position.z, searchT: 0, path: null }); setTimeout(() => banner(n.toUpperCase(), n === 'noot' ? '"Eindelijk is het ALLEMAAL van mij. ...Muskaat? MUSKAAT!"' : '"Dat is MIJN broer! Niemand slaat hem, behalve ik!"', 3), 2600); } } };
  },
});

// ---------------------------------------------------------------- Zeegaal, Hilversum
const PAINT = [['#6a8ab0', '#d8c8a0'], ['#2a4a3a', '#8a6a3a'], ['#b05a3a', '#3a2a2a']]; // what is painted on the canvas flats: sky and houses, jungle, a sunset
export const zenhal = hall({
  who: 'zee', goods: [0x8a1a22, 0xd8b04a, 0x1d1a24],
  rooms: [['dojo', 1, 11, 15, 22, 'tatami'], ['kleedkamer', 1, 1, 15, 9, 'linoleum'], ['studio1', 17, 13, 38, 22, 'studio'], ['tempel', 17, 1, 38, 11, 'studio']],
  doors: [[6, 23], [30, 23], [16, 17, 'D', 1], [6, 10], [16, 4, 'D', 1], [26, 12]],
  doorSigns: { '6,10': 'KLEEDKAMER', '26,12': 'STILTE OPNAME', '30,23': 'DECOR', '16,4': 'SET 2' },
  layout({ put, putR }) {
    putR(1, 12, 1, 14, 'R'); put(15, 22, 'p'); put(1, 22, 'p'); putR(4, 14, 4, 15, 'z'); putR(11, 14, 11, 15, 'z'); // the dojo: training dummies' corner and two paper screens
    putR(2, 1, 5, 1, 'O'); putR(8, 1, 10, 1, 'S'); putR(1, 5, 1, 7, 'F'); putR(11, 5, 12, 6, 'C'); put(15, 1, 'p'); putR(6, 5, 7, 5, 'T');
    putR(20, 16, 23, 16, 'z'); putR(27, 18, 30, 18, 'z'); putR(33, 15, 36, 15, 'z'); putR(21, 20, 22, 20, 'C'); put(37, 21, 'X'); putR(37, 17, 38, 17, 'C'); put(19, 13, 'X'); // studio 1: a street of painted houses
    putR(20, 4, 20, 7, 'z'); putR(35, 4, 35, 7, 'z'); putR(24, 8, 25, 8, 'z'); putR(30, 8, 31, 8, 'z'); put(23, 2, '#'); put(32, 2, '#'); put(38, 1, 'X'); putR(27, 1, 28, 1, 'A'); put(18, 1, 'p'); putR(37, 10, 38, 10, 'C');
  },
  furn: { z: { h: 2.3, cover: false, sight: true, draw: ({ THREE, box, lam, root, n, x, x1, z, cx, cz, G, OX, canvasTex }) => { // a canvas flat: a painted front and two struts behind it. Runs of one cell stand north to south
    const up = n === 1 && (G[z - 1][x] === 'z' || G[z + 1][x] === 'z'), P = PAINT[(x + z) % 3], tex = canvasTex(128, 128, (g) => { const s = g.createLinearGradient(0, 0, 0, 90); s.addColorStop(0, P[0]); s.addColorStop(1, '#f0e0c0'); g.fillStyle = s; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 5; i++) { const h = 40 + ((i * 37 + x * 11) % 40); g.fillStyle = i % 2 ? P[1] : '#5a4a42'; g.fillRect(i * 27 - 4, 128 - h, 25, h); g.fillStyle = '#ffe8a0'; for (let y = 134 - h; y < 118; y += 14) g.fillRect(i * 27 + 3, y, 7, 7); } });
    const L = up ? 1 : n, m = new THREE.Mesh(new THREE.PlaneGeometry(L, 2.3), lam({ map: tex })); m.position.set(cx + (up ? 0.035 : 0), 1.15, cz + (up ? 0 : 0.035)); if (up) m.rotation.y = Math.PI / 2; root.add(m); // one plane in front of a plain board: a box with six materials is six draw calls
    box(up ? 0.06 : L, 2.3, up ? L : 0.06, lam({ color: 0xc8b48a }), cx, 1.15, cz, root, false);
    if (!up) for (let q = x; q <= x1; q += 2) box(0.06, 1.7, 0.06, lam({ color: 0x9a7a4a }), OX + q + 0.5, 0.85, cz - 0.35, root, false); } } },
  roomNames: { dojo: 'DOJO', kleedkamer: 'KLEEDKAMER', studio1: 'STUDIO 1', tempel: 'STUDIO 2 · DE TEMPEL' },
  neon: { dojo: 0xd8b04a, studio1: 0xf2efe6, tempel: 0xc82a34 },
  lights: [[8, 17, 0xffe0a0, 1.5], [8, 5, 0xffe8d0, 1.2], [21, 18, 0xe8f0ff, 1.4], [33, 19, 0xffe0b0, 1.4], [20, 6, 0xff7a6a, 1.1], [35, 6, 0xff7a6a, 1.1], [27.5, 3, 0xffd24a, 1.8]],
  mood: { wall: 0x3a3236, cap: 0xb89a50, bg: 0x08060a, hemi: 0.72 },
  spawns: [[22, 25.4, 'makarov', Wt, 'street'], [35, 25.4, 'bat', Wt, 'street'], [5, 18, 'bat', E, 'dojo', false, { argue: 'spar' }], [6.3, 18, 'bat', Wt, 'dojo', false, { argue: 'spar' }], [13, 13, 'machete', 0, 'dojo'], [12.5, 19, 'shotgun', Wt, 'dojo'], [4, 7, 'makarov', E, 'kleedkamer'], [13, 3, 'shotgun', Wt, 'kleedkamer'],
    [19, 19, 'makarov', E, 'studio1'], [25, 15, 'machete', E, 'studio1'], [34, 17.5, 'makarov', Wt, 'studio1', false, { shield: true }], [31, 20.5, 'shotgun', Wt, 'studio1'], [19, 15, 'makarov', E, 'studio1'], [29, 10, 'shotgun', 0, 'tempel'], [22, 3.5, 'machete', E, 'tempel'], [33.5, 4, 'makarov', Wt, 'tempel', false, { shield: true }], [22.5, 10, 'makarov', 0, 'tempel'],
    [27.8, 4.5, null, 0, 'tempel', true, 'zeegaalfin']],
  loot: [[1.5, 20.5], [14.5, 8.5], [18, 21.8], [38, 14], [38, 4], [18.2, 10.5]],
  signs: [['ZEEGAAL STUDIO\'S', 14.5, 8, '#d8b04a', '#1d1a24'], ['HARD TO KRUID 16 · OPNAMES', 34.6, 6, '#ffffff', '#8a1a22']],
  text: { banner: ['ZEEGAAL STUDIO\'S', 'Quiet please. Somebody is about to fall through a wall.'],
    objective: 'Close <b>Zeegaal Studio\'s</b>. The painted <b>canvas walls</b> hide you, but bullets go straight through. <b>Steven Zeegaal</b> waits in the temple set. He takes guns off people who come too close. <span style="color:#ffd36b">Leave nobody standing.</span>',
    resultsHint: 'Take one, and it is a wrap. Grab the spice crates (E), then drive home.', bossDown: ['STEVEN ZEEGAAL IS DOWN', 'He says it was a stunt double.'],
    tips: ['Canvas walls block sight, not bullets. Yours go through as well.', 'Keep your distance from Steven: up close he takes your gun.', 'The red barrels are real pyrotechnics. The budget went there.'] },
  decorate({ THREE, root, OX, Z0, box, cyl, lam, sign, run, tick }) {
    void tick; const gold = lam({ color: 0xd8b04a, emissive: 0x2a1c00 }), x = OX + 28, z = Z0 + 1.5; // the temple's statue: Steven, by Steven
    box(1.8, 0.5, 0.9, lam({ color: 0x5a4a42 }), x, 0.25, z, root); box(0.9, 0.4, 0.7, gold, x, 0.7, z, root); box(0.6, 0.75, 0.4, gold, x, 1.25, z, root); const h = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), gold); h.position.set(x, 1.86, z); root.add(h); cyl(0.05, 0.03, 0.5, gold, x, 1.75, z - 0.27, root, 6);
    sign('DE TEMPEL VAN DE ZEEGAAL', 5, 0.5, '#8a1a22', '#d8b04a', 27.8, 2.9, 1.03, 0, 40); sign('SCHOENEN UIT', 2.2, 0.45, '#1d1a24', '#d8b04a', 10.5, 2.4, 11.03, 0, 44); sign('STEVEN (ALLEEN STEVEN)', 3.2, 0.42, '#d8b04a', '#1d1a24', 4, 2.4, 1.03, 0, 40);
    for (const [px, pz, ry] of [[19.5, 14.6, 0.7], [36.8, 19.4, -2.2], [24.5, 5.5, 0.4]]) { const g = new THREE.Group(); g.position.set(OX + px, 0, Z0 + pz); g.rotation.y = ry; root.add(g); // film lamps on stands
      cyl(0.03, 0.03, 1.8, lam({ color: 0x1a1a1a }), 0, 0.9, 0, g, 6); box(0.5, 0.4, 0.3, lam({ color: 0x2a2a2e }), 0, 1.95, 0, g); const f = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.32), new THREE.MeshBasicMaterial({ color: 0xfff4d0 })); f.position.set(0, 1.95, 0.16); g.add(f); for (const s of [-1, 0, 1]) { const l = box(0.04, 0.04, 0.6, lam({ color: 0x1a1a1a }), s * 0.18, 0.03, Math.abs(s) * 0.1 - 0.1, g, false); if (l) l.rotation.y = s * 0.9; } }
    void run; return {};
  },
});
export const KROONHALLEN = { kemalhal, blokhal, noothal, zenhal };
