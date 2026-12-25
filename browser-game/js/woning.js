import { M } from './schaal.js'; // (2026-12-06) bulk trade: fixed money x M
import { transit } from './transit.js';
import { meubelKit, WOOD, CLOTH, PLAIN } from './meubel.js'; // (2026-12-25) Het Hok's own bedroom furniture: bevelled, painted from one atlas
// Eddy's woning: homes, furniture, morning visitors, knacks (perks) and outfits.
// The systems come from Neon Vice (safehouses + furniture catalogue, morning events, RPG perks, suits); the look is Spice Master's:
// saffron, turmeric, paprika, cumin brown, cardamom green and cream, copper and kilims instead of neon and marble.
// Four homes: Het Hok (the back room of the warehouse, free), the Bovenwoning in Oude Kaaswijk, the Grachtenpand on the Herengracht
// and (2026-12-24) Hoekhuis Badkaasdorp, a detached house right at afrit 3 of the A9: take the exit and it is there (js/rit.js ROUTES.villa).
// The villa has no street door in the home quarter: Eddy drives to it (the A10 oprit, the PC map or a free drive onto the A4/A9),
// and its front door takes him back to the van on the drive (deps.villaOut). Its furniture is the Grachtenpand's top tier (ST below).
// Het Hok is part of the street map: a lean-to on the shed's east wall, behind the parking, that Eddy walks into through a door in the shed.
// Once Eddy buys a real house, Het Hok becomes storage (+80 kg) and he drives the Oofmobiel to visit his home (the van map has a Home button);
// those two homes are rooms built far from the street (z = ROOM_Z), reached with a fade.
// Furniture is bought per home on the Kaasdows (Woning tab) and most of it gives a small knack while you live there.
// Everything lives in state.eddy (saved by main.js); the hidden kruidenblikken from the raids are in state.tins (js/mission.js).

export const HOMES = [
  { id: 'hok', name: 'Het Hok', price: 0, w: 6, d: 5, desc: "The back room of the warehouse. A camp bed between the paprika sacks. Dad slept here in '87." },
  { id: 'boven', name: 'Bovenwoning', price: 200000, w: 9, d: 7, rank: 1, desc: 'Two rooms above Bakkerij Komijn on the Komijnstraat, one street behind the kade. Creaky stairs, a real bed, a window on the canal. Walk or drive there; Het Hok becomes storage.' },
  { id: 'gracht', name: 'Grachtenpand', price: 850000, w: 12, d: 9, rank: 2, needs: 'district1', desc: 'A tall canal house on the kade in Uitjesbuurt, at the west end of Kipkruidenkwartier. A hoisting beam, high ceilings, the whole canal at your feet. Dad always wanted one.' },
  { id: 'villa', name: 'Hoekhuis Badkaasdorp', price: 1500000, w: 14, d: 10, rank: 3, style: 2, desc: 'The corner house of a little 1950s row at afrit 3 of the A9, Badkaasdorp: off the snelweg and you park in front of your own gate. Orange roof tiles, a dormer, a balcony on the side, a green fence round the garden, and the A9 humming behind the row. Dad calls it "the motorway house".' },
];
// furniture: per home tier [name, price, desc] (null: not sold in that home). perk: the knack it gives while it stands in your home.
// comfort makes the morning visitors friendlier. global: bought once, it follows Eddy from home to home.
export const FURN = [
  { k: 'rug', comfort: 1, t: [['Jute sack rug', 60, 'Three paprika sacks stitched together. Mostly flat.'], ['Kilim', 800, 'Paprika red and cumin brown, from a cousin of Oma Zahra.'], ['Persian carpet', 3500, 'Hand-knotted. Never spill garlic sauce on it.']] },
  { k: 'radio', perk: 'adren', t: [['Transistor radio', 150, 'Radio Kaasland and one station in Turkish. Changes the music.'], ['Cassette deck', 900, "Auto-reverse, and a mixtape from Nabil. Changes the music."], ['Record player', 4000, 'Walnut cabinet, two big speakers. The bass rattles the jars.']] },
  { k: 'coffee', perk: 'fleet', t: [['Gas burner & cezve', 120, 'Turkish coffee on a camping stove. Rocket fuel.'], ['Copper samovar', 1500, 'Tea all day. Eddy runs on it.'], ['Espresso machine', 4500, 'Italian, chrome, louder than the Oofmobiel.']] },
  { k: 'bag', perk: 'grip', t: [['Rice-sack punching bag', 300, 'Twenty kilos of basmati on a rope.'], ['Punching bag', 1200, 'Real leather. Smells of the boxing club round the corner in Spekbuurt.'], ['Boxing corner', 5000, 'Bag, mat and gloves on a hook. Freddy Sr. would laugh.']] },
  { k: 'target', perk: 'steady', t: [['Target on the wall', 250, 'Drawn with a marker. The wall has seen things.'], ['Gun rack', 2000, 'Polished wood. Your guns look like tools.'], ['Gun cabinet', 6000, 'Glass doors, little lights, a lock that actually works.']] },
  { k: 'medic', perk: 'medic', t: [['First aid box', 200, 'Plasters, iodine and a mint.'], ['Medicine cabinet', 1200, 'With a mirror. Eddy looks tired.'], ['Massage chair', 5000, 'Eight programmes. Eddy only uses "kneading".']] },
  { k: 'rack', perk: 'shark', t: [['Plank of jars', 300, "Dad's old jars on a plank. The kruidenblikken you find go here."], ['Spice wall', 2500, 'Forty jars, labelled by hand. Clients get hungry looking at it.'], ['Brass spice cabinet', 9000, 'Brass and glass. Every tin you find gets its own shelf.']] },
  { k: 'weights', perk: 'tough', t: [null, ['Weight bench', 3000, 'Eddy lifts. Sometimes.'], ['Home gym', 8000, 'Bench, rack, a mirror. Tougher by the week.']] },
  { k: 'sofa', comfort: 2, t: [null, ['Cumin-brown sofa', 1400, 'Corduroy, 1979, deep enough to lose a remote in.'], ['Saffron chesterfield', 6500, 'Saffron velvet and brass studs.']] },
  { k: 'fish', comfort: 2, t: [null, ['Goldfish tank', 1800, 'Three goldfish: Kurkuma, Kaneel and Kees.'], ['Koi pond', 12000, 'Indoors. On the first floor. The neighbours have questions.']] },
  { k: 'portrait', comfort: 3, t: [null, null, ['Portrait of Freddy Sr.', 6000, 'In oils, in a gold frame. He would hate it. He would love it.']] },
  // Eddy's own things: Dad's trade, the spice, Kaasland. use: what pressing E next to it does (once per market day where it says so)
  { k: 'doner', comfort: 1, use: 'eat', t: [["Dad's old döner spit", 450, 'Rusty, on a crate, still turns. Eat a shoarma once a day: +1 hit on your next raid.'], ['Countertop döner grill', 2200, 'Stainless steel, two burners. Eat a shoarma once a day: +1 hit on your next raid.'], ['Golden döner tower', 9000, 'Gold-plated, a spit as tall as Eddy. Eat a shoarma once a day: +1 hit on your next raid.']] },
  { k: 'vijzel', comfort: 1, use: 'grind', t: [['Stone vijzel', 350, 'Mortar and pestle. Grind a jar once a day and the street smells it: +25 rep.'], ['Brass vijzel', 1600, 'Heavy, shiny, from the Kaasplaats. Grind once a day: +50 rep.'], ["Dad's grinder, restored", 7000, 'The big cast-iron one from 1987, red and brass. Grind once a day: +75 rep.']] },
  { k: 'kaasdows', comfort: 1, use: 'pc', t: [null, ['Kaasdows XL desk', 2500, 'A beige PC at home: the whole Kaasdows without walking to the warehouse.'], ['Kaasdows XL Pro corner office', 6000, 'Tower, DVD burner, leather chair. The whole Kaasdows from home.']] },
  { k: 'tv', comfort: 1, use: 'tv', t: [['Portable TV', 300, 'Black and white, on a milk crate. Kaasland TV, mostly snow.'], ['Wood-veneer TV', 1500, 'Colour! Kaasland TV and the cooking channel.', 2], ['Big-screen TV & VCR', 5000, 'A screen the size of a door.', 3]] },
  { k: 'plants', comfort: 1, use: 'water', t: [['Chillies on the windowsill', 120, 'Three pots of rawit. They like the warehouse heat.'], ['Cardamom plants', 900, 'In terracotta pots. The room smells like Speciaal.', 2], ['Saffron crocus bed', 4000, 'Purple flowers, red threads. A fortune in a planter box.', 3]] },
  { k: 'trophies', comfort: 1, t: [['Trophy plank', 300, 'One thing taken from every gang boss you beat.'], ['Trophy shelf', 1200, 'One thing taken from every gang boss you beat.'], ['Trophy cabinet', 4000, 'Glass and brass, one thing from every gang boss you beat.']] },
  { k: 'kaart', comfort: 1, use: 'map', t: [['Paper map of Kaasland', 300, 'Taped to the wall, a pin in every joint you hold. Opens the map.'], ['Cork board map', 1000, 'Pins, string, photos of the bosses. Opens the map.'], ['Framed atlas of Kaasland', 3500, 'Gold frame, hand-painted, your territories in red pins. Opens the map.']] },
  { k: 'kat', perk: 'sense', comfort: 1, global: true, t: [['Saffie the cat', 250, 'A ginger stray from the Kaasplaats. Follows you home, teaches you to move quietly.']] },
];
// knacks (Neon Vice PERKS): one pick of three every time Eddy's name grows (reputation milestones)
for (const f of FURN) for (const t of f.t) if (t) t[1] *= M; // furniture at trader prices (houses above are set by hand: real Amsterdam, scaled to the game)
export const PERKS = {
  tough: { name: 'Taaie huid', max: 2, desc: '+1 hit you can take' },
  steady: { name: 'Vaste hand', max: 3, desc: 'Your shots spread 15% less' },
  fleet: { name: 'Snelle voeten', max: 3, desc: 'Move 6% faster' },
  sense: { name: 'Zesde zintuig', max: 3, desc: 'Guards react 15% slower to you' },
  grip: { name: 'Lange armen', max: 3, desc: 'Melee hits reach further' },
  shark: { name: 'Woekeraar', max: 3, desc: '+10% Wilders from every raid' },
  adren: { name: 'Adrenaline', max: 3, desc: 'Combos last 0.75 s longer' },
  medic: { name: 'Pleister & thee', max: 2, desc: 'Heal 1.5 s sooner out of fire' },
};
export const ST = (i) => (HOMES[i] && HOMES[i].style != null ? HOMES[i].style : i); // which tier's furniture and slots a home uses (the villa: the Grachtenpand's)
export const repFor = (n) => 100 * n * (n + 3) / 2; // rep for knack n: 200, 500, 900, 1400, 2000, ...
const KNACKS_PER_DAY = 1; // picks offered per market day: week one's earned knacks arrive one a day from day 8, not as a pile of identical screens (gameplay audit G9)
// outfits (Neon Vice SUITS): unlock by rank or story, each with a small knack bonus. Colours from the spice palette.
export const OUTFITS = {
  eigen: { name: 'Own look', desc: 'The blue shirt. Eddy being Eddy.', perk: {}, paint: null },
  schort: { name: 'Mengmeester apron', rank: 1, desc: 'Cream shirt, cumin trousers, the apron. Heal 1.5 s sooner.', perk: { medic: 1 },
    paint: { shirt: [0xf2, 0xea, 0xd8], pants: [0x6a, 0x4a, 0x2a], apron: true, sleeves: 'rolled', chain: false } },
  kurkuma: { name: 'Turmeric shirt', rank: 2, desc: 'Turmeric yellow, cumin brown. Faster, and guards react slower.', perk: { fleet: 1, sense: 1 },
    paint: { shirt: [0xd9, 0xa2, 0x1b], pants: [0x6a, 0x4a, 0x2a], chain: false } },
  paprika: { name: 'Paprika silk shirt', rank: 3, desc: 'Paprika red silk and a gold chain. Longer combos, +10% raid pay.', perk: { adren: 1, shark: 1 },
    paint: { shirt: [0xb8, 0x3a, 0x1e], pants: [0x2a, 0x1a, 0x10], chain: true } },
  kardemom: { name: 'Cardamom linen', act: 'act1', desc: 'Cardamom green linen, sleeves up. Faster, longer combos.', perk: { fleet: 1, adren: 1 },
    paint: { shirt: [0xa9, 0xc4, 0x6a], pants: [0xf2, 0xea, 0xd8], sleeves: 'rolled', chain: false } },
  saffraan: { name: 'Saffron & cream', rank: 4, desc: 'Saffron shirt, cream trousers, gold. +1 hit, +10% raid pay.', perk: { tough: 1, shark: 1 },
    paint: { shirt: [0xe8, 0xa3, 0x3d], pants: [0xf2, 0xea, 0xd8], belt: [0x6a, 0x30, 0x10], chain: true } },
};
export const STATIONS = [
  { name: 'Radio Kaasland', bpm: 116, key: 0 }, { name: 'Saz FM (slow and sweet)', bpm: 96, key: -3 },
  { name: 'Snackbar Disco', bpm: 128, key: 2 }, { name: 'Zaanse Nachtradio', bpm: 104, key: -5 },
];
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const RANK_NAMES = ['Hulpje', 'Mengmeester', 'Kruidenhandelaar', 'Kruidenbaron', 'Spice Master'];
const P = { saff: 0xe8a33d, turm: 0xd9a21b, papr: 0xb83a1e, cumin: 0x6a4a2a, card: 0xa9c46a, cream: 0xf2ead8, copper: 0xb8703a, brass: 0xd8b040, wood: 0x7a4a26, dark: 0x3a2412 };
const ROOM_Z = -72, ROOM_X = [-40, 0, 40, 0], VILLA_Z = -640;
const VILLA = 3; // HOMES index of the villa off the A9
const HOK = { x: 4.15, z: -18.5 }, HOK_DOOR = 1.9; // Het Hok on the street map (6 x 5 m behind the parking); the door from the shed at local z 1.9 (world z -16.6)

// deps: THREE, scene, box, cyl, lam, canvasTex, signTex, solid, solids, addInteract, player, state, econ, addMoney, toast,
// dialogue, choice, beep, save, repaint(player, look), music, setBounds(b), busy(), openPC(tab), doors: [{x,z,face,stand}] per home
export function createWoning(deps) {
  const { THREE, box, cyl, lam, canvasTex, signTex, solid, addInteract, player, state, econ } = deps;
  const fmt = (n) => 'W ' + Math.round(n).toLocaleString('nl-NL');
  function ensure() {
    const e = state.eddy && typeof state.eddy === 'object' ? state.eddy : (state.eddy = {});
    if (!Number.isInteger(e.home)) e.home = 0;
    if (!Array.isArray(e.homes)) e.homes = [0];
    if (!e.furn || typeof e.furn !== 'object') e.furn = {};
    for (let i = 0; i < HOMES.length; i++) if (!e.furn[i] || typeof e.furn[i] !== 'object') e.furn[i] = {};
    if (!e.glob || typeof e.glob !== 'object') e.glob = {};
    if (!e.perks || typeof e.perks !== 'object') e.perks = {};
    if (!OUTFITS[e.outfit]) e.outfit = 'eigen';
    if (!Number.isInteger(e.station)) e.station = 0;
    if (!Number.isFinite(e.mornDay)) e.mornDay = -1;
    if (!e.place || typeof e.place !== 'object') e.place = {}; // (2026-12-25) where Eddy moved his furniture to: place[home][piece] = [x, z, turn]
    if (!state.tins || typeof state.tins !== 'object') state.tins = {};
    return e;
  }
  const rank = () => econ.rank().i; // story-gated (T1 A3)
  const owned = (k, tier = ensure().home) => { const it = FURN.find((f) => f.k === k); return it && it.global ? !!ensure().glob[k] : !!ensure().furn[tier][k]; };
  const itemFor = (it, tier) => (it.global ? it.t[0] : it.t[ST(tier)]);
  const outfitOK = (k) => { const o = OUTFITS[k]; return !!o && (o.shop ? !!(state.kaaskorf && state.kaaskorf.owned && state.kaaskorf.owned[k.replace(/^kk_/, '')]) : o.act ? !!state[o.act] : rank() >= (o.rank || 0)); }; // (shop: bought at De Kaaskorf, js/kaaskorf.js)
  // ---- knacks, outfit and furniture add up: mission.js asks perk('tough') etc.
  function perk(k) {
    const e = ensure(); let n = e.perks[k] || 0;
    const o = OUTFITS[e.outfit]; if (o && outfitOK(e.outfit)) n += o.perk[k] || 0;
    for (const it of FURN) if (it.perk === k && owned(it.k)) n += 1;
    if (deps.extraPerk) n += deps.extraPerk(k); // glasses, watch and gold from De Kaaskorf (js/kaaskorf.js)
    if (k === 'tough' && e.fedDay === today()) n += 1; // a shoarma from the home döner: lasts until the next outing ends the market day
    return n;
  }
  const trophies = () => ['act1', 'act2', 'act3', 'finale'].filter((k) => !!state[k]);
  const comfortOf = (it, tier) => { const row = itemFor(it, tier); return it.k === 'trophies' ? trophies().length : (row && row[3]) || it.comfort || 0; };
  const comfort = () => FURN.reduce((a, it) => a + (owned(it.k) ? comfortOf(it, ensure().home) : 0), 0);
  const today = () => econ.ensure().day;
  const knackLevel = () => { const rep = econ.ensure().rep || 0; let n = 0; while (rep >= repFor(n + 1)) n++; return n; };
  const knacksTaken = () => Object.values(ensure().perks).reduce((a, b) => a + b, 0);
  const held = () => (econ.ensure().day | 0) <= 7; // knacks wait until after week one: one new system at a time (gameplay audit G9); the rep still counts, so day 8 offers what was earned
  const backlog = () => Math.max(0, knackLevel() - knacksTaken()); // earned and not picked yet
  const pickedToday = () => { const e = ensure(); return e.knackDay === today() ? e.knackN | 0 : 0; };
  const pending = () => (held() ? 0 : Math.min(backlog(), Math.max(0, KNACKS_PER_DAY - pickedToday()))); // what can be picked right now

  // ================================================================== 3D: the three rooms
  const corrT = canvasTex(128, 32, (g, w, h) => { for (let x = 0; x < w; x++) { const v = 200 + Math.round(55 * Math.cos(x / w * Math.PI * 16)); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, 0, 1, h); } }); corrT.wrapS = corrT.wrapT = THREE.RepeatWrapping;
  const fadeTo = (fn) => transit.go(fn, { label: 'Thuis', theme: 'room' }); // js/transit.js: cover, build, warm, lift
  const MC = {}; const mt = (c) => MC[c] || (MC[c] = lam({ color: c }));
  const plankTex = (base, line, herring) => { const t = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h); g.strokeStyle = line; g.lineWidth = 3;
    if (herring) { for (let y = -w; y < h + w; y += 32) for (let x = 0; x < w; x += 64) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 32, y + 32); g.lineTo(x + 64, y); g.stroke(); } }
    else { for (let y = 0; y < h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); const o = (y / 32) % 2 ? 90 : 190; g.beginPath(); g.moveTo(o, y); g.lineTo(o, y + 32); g.stroke(); } }
    for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.06})`; g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 20, 1); }
  }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const concTex = (() => { const t = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#9a948a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2500; i++) { const v = 120 + Math.random() * 60 | 0; g.fillStyle = `rgba(${v},${v - 6},${v - 14},.25)`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } g.strokeStyle = 'rgba(60,50,40,.3)'; g.lineWidth = 2; g.strokeRect(0, 0, w, h); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
  const wallpaper = (bg, fg) => { const t = canvasTex(128, 128, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; for (let y = 8; y < h; y += 32) for (let x = (y / 32) % 2 ? 24 : 8; x < w; x += 32) { g.beginPath(); g.ellipse(x, y, 5, 9, 0, 0, 7); g.fill(); g.fillRect(x - 1, y + 9, 2, 6); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const LOOK = [
    { floor: () => { const t = plankTex('#b88c5a', 'rgba(70,40,16,.42)'); t.repeat.set(2.2, 2.2); return t; }, wall: 0xffffff, wallTex: () => wallpaper('#efe6d0', 'rgba(110,140,80,.22)'), trim: 0xf4efe4, light: 0xffe2b4 }, // (2026-12-25, Tristan: a normal little bedroom) oak boards, cream sprig wallpaper; was bare concrete
    { floor: () => { const t = plankTex('#8a5a32', 'rgba(50,28,12,.55)'); t.repeat.set(3, 3); return t; }, wall: 0xffffff, wallTex: () => wallpaper('#e0b45a', 'rgba(184,58,30,.35)'), trim: P.cream, light: 0xffd090 },
    { floor: () => { const t = plankTex('#6a3e1e', 'rgba(30,16,6,.6)', true); t.repeat.set(4, 3); return t; }, wall: 0xffffff, wallTex: () => wallpaper('#8a2a18', 'rgba(232,163,61,.4)'), trim: P.cream, light: 0xffc880 },
    { floor: () => { const t = plankTex('#b0844e', 'rgba(70,44,18,.45)', true); t.repeat.set(5, 4); return t; }, wall: 0xefe6d2, wallTex: null, trim: P.cumin, light: 0xffe0b0 }, // the villa: light oak visgraat, plain warm walls
  ];
  const rooms = HOMES.map((h, i) => {
    const hok = i === 0, ox = hok ? HOK.x : ROOM_X[i], oz = hok ? HOK.z : i === VILLA ? VILLA_Z : ROOM_Z; // (the villa sits far south of the world: at x 80 the open-world streets overlapped its room)
    const g = new THREE.Group(); g.position.set(ox, 0, oz); g.visible = hok; deps.scene.add(g);
    const L = LOOK[i], W = h.w, D = h.d, WH = i >= 2 ? 3.2 : 2.7;
    if (!hok) { const ground = new THREE.Mesh(new THREE.PlaneGeometry(W + 30, D + 30), mt(0x1a120a)); ground.rotation.x = -Math.PI / 2; ground.position.y = 0.004; g.add(ground); }
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D), lam({ map: L.floor() })); fl.rotation.x = -Math.PI / 2; fl.position.y = 0.01; fl.receiveShadow = true; g.add(fl);
    const wm = L.wallTex ? lam({ map: (() => { const t = L.wallTex(); t.repeat.set(W / 1.2, WH / 1.2); return t; })() }) : mt(L.wall);
    const wmS = L.wallTex ? lam({ map: (() => { const t = L.wallTex(); t.repeat.set(D / 1.2, WH / 1.2); return t; })() }) : mt(L.wall);
    box(W + 0.3, WH, 0.15, wm, 0, WH / 2, -D / 2 - 0.07, g); // back wall
    const outer = hok ? lam({ map: (() => { const t = corrT.clone(); t.needsUpdate = true; t.repeat.set(3, 1); return t; })(), color: 0x8ae6da }) : null; // Het Hok outside: the shed's mint sheet
    if (hok) { // the shed's east wall is Het Hok's west wall from z -19; behind the shed it needs its own piece
      if (-21 - HOK.z + D / 2 > 0.05) box(0.15, WH, (-21 - HOK.z) + D / 2, wmS, -W / 2 - 0.07, WH / 2, (-D / 2 + (-21 - HOK.z)) / 2, g);
      box(0.15, WH, D, wmS, W / 2 + 0.07, WH / 2, 0, g); box(0.06, WH, D + 0.3, outer, W / 2 + 0.17, WH / 2, 0, g);
    } else { box(0.15, WH, D, wmS, -W / 2 - 0.07, WH / 2, 0, g); box(0.15, WH, D, wmS, W / 2 + 0.07, WH / 2, 0, g); }
    box(W + 0.3, 0.12, 0.2, mt(L.trim), 0, 0.06, -D / 2 + 0.02, g, false); // skirting
    // the cutaway front: a low wall with the door gap on the left (Het Hok: closed, the door is in the shed)
    const gap0 = -W / 2 + 0.6, gap1 = gap0 + 1.1;
    let hi = null, roofG = null;
    if (hok) {
      box(W + 0.3, 0.45, 0.15, wm, 0, 0.22, D / 2 + 0.07, g);
      hi = new THREE.Group(); g.add(hi); box(W + 0.3, WH - 0.45, 0.15, outer, 0, 0.45 + (WH - 0.45) / 2, D / 2 + 0.07, hi);
      roofG = new THREE.Group(); g.add(roofG); box(W + 0.6, 0.18, D + 0.6, lam({ color: 0xa08070 }), 0, WH + 0.09, 0, roofG); for (let k = 0; k < 5; k++) box(0.08, 0.06, D + 0.6, lam({ color: 0x8a6a5a }), -W / 2 + 0.6 + k * 1.2, WH + 0.2, 0, roofG, false);
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.4), lam({ map: signTex([{ t: 'HET HOK', size: 40 }], '#d8b040', '#3a2412', 256, 74) })); pl.position.set(0.8, WH - 0.5, D / 2 + 0.16); hi.add(pl);
    } else {
      box(gap0 + W / 2, 0.45, 0.15, wm, (-W / 2 + gap0) / 2, 0.22, D / 2 + 0.07, g); box(W / 2 - gap1, 0.45, 0.15, wm, (gap1 + W / 2) / 2, 0.22, D / 2 + 0.07, g);
      box(1.1, 0.03, 0.5, mt(P.papr), (gap0 + gap1) / 2, 0.02, D / 2 - 0.15, g, false); // doormat
    }
    // windows on the back wall: canal light (cream frames, a deep evening blue)
    const nW = i === 0 ? 1 : i === 1 ? 2 : i === 2 ? 3 : 4; // the villa: four tall windows on the garden (and the A9 beyond the beeches)
    for (let k = 0; k < nW; k++) {
      const wx = (k - (nW - 1) / 2) * (W / nW) + (i === 0 ? 0.8 : 0);
      box(1.2, 1.4, 0.06, mt(P.cream), wx, 1.65, -D / 2 + 0.02, g, false);
      box(1.0, 1.2, 0.07, lam({ color: 0x2a4a5a, emissive: 0x16303a }), wx, 1.65, -D / 2 + 0.04, g, false);
      box(0.06, 1.2, 0.09, mt(P.cream), wx, 1.65, -D / 2 + 0.06, g, false);
    }
    if (hok) { // a real bedroom window: curtains, a sill, a radiator under it, side skirting (the paprika sacks went to the shed)
      const wx = 0.8, cur = mt(0x9aae6a), cur2 = mt(0x86985a);
      box(1.7, 0.04, 0.04, mt(0x8a8a84), wx, 2.44, -D / 2 + 0.12, g, false); // curtain rail
      for (const sx of [-0.78, 0.78]) { box(0.32, 1.72, 0.06, cur, wx + sx, 1.58, -D / 2 + 0.13, g, false); for (const f of [-0.1, 0.1]) box(0.05, 1.72, 0.08, cur2, wx + sx + f, 1.58, -D / 2 + 0.15, g, false); }
      box(1.36, 0.05, 0.2, mt(0xf4efe4), wx, 0.93, -D / 2 + 0.1, g, false); // sill
      box(1.0, 0.5, 0.08, mt(0xf0eee8), wx, 0.5, -D / 2 + 0.1, g, false); for (let k = 0; k < 9; k++) box(0.03, 0.46, 0.1, mt(0xdcdad2), wx - 0.44 + k * 0.11, 0.5, -D / 2 + 0.12, g, false); // radiator
      box(0.12, 0.12, D, mt(L.trim), W / 2 - 0.02, 0.06, 0, g, false); box(0.12, 0.12, D, mt(L.trim), -W / 2 + 0.02, 0.06, 0, g, false);
      { // the shed's corrugated east wall gets a papered inside, with a painted frame round the doorway (local z 1.35..2.45)
        const px = -W / 2 - 0.1, d0 = HOK_DOOR - 0.55, d1 = HOK_DOOR + 0.55, wmL = lam({ map: (() => { const t = L.wallTex(); t.repeat.set((d0 + D / 2) / 1.2, WH / 1.2); return t; })() });
        box(0.06, WH, d0 + D / 2, wmL, px, WH / 2, (-D / 2 + d0) / 2, g, false); box(0.06, WH - 2.3, d1 - d0, wmL, px, 2.3 + (WH - 2.3) / 2, HOK_DOOR, g, false);
        if (D / 2 - d1 > 0.01) box(0.06, WH, D / 2 - d1, wmL, px, WH / 2, (d1 + D / 2) / 2, g, false);
        for (const z of [d0 - 0.04, d1 + 0.04]) box(0.04, 2.34, 0.08, mt(L.trim), px + 0.04, 1.17, z, g, false); box(0.04, 0.08, d1 - d0 + 0.16, mt(L.trim), px + 0.04, 2.34, HOK_DOOR, g, false);
        box(0.08, 0.1, 0.03, mt(0xf4f2ea), px + 0.04, 1.15, d0 - 0.2, g, false); // light switch by the door
      }
    }
    if (hok) box(1.0, 0.03, 0.6, mt(P.papr), -W / 2 + 0.55, 0.02, HOK_DOOR, g, false); // doormat inside the door from the shed
    const light = new THREE.PointLight(L.light, 0, W * 1.4, 1.4); light.position.set(0, WH - 0.3, 0); g.add(light);
    const lamp = hok ? cyl(0.09, 0.13, 0.12, lam({ color: 0xf2e6c8, emissive: 0x5a4a2a }), 0, WH - 0.17, 0, g, 14) : cyl(0.1, 0.16, 0.12, lam({ color: P.copper, emissive: 0x4a2a10 }), 0, WH - 0.12, 0, g, 10); lamp.castShadow = false; // Het Hok: a cloth shade on a cord
    if (hok) { const cord = cyl(0.006, 0.006, 0.1, mt(0x2a2a2a), 0, WH - 0.06, 0, g, 4); cord.castShadow = false; }
    // walls block walking (local -> world)
    const sol = [];
    sol.push(solid(ox - W / 2 - 0.3, ox + W / 2 + 0.3, oz - D / 2 - 0.3, oz - D / 2 + 0.05));
    if (hok) sol.push(solid(ox - W / 2 - 0.3, ox - W / 2 + 0.05, oz - D / 2, -21)); // (the shed's east wall covers the rest)
    else sol.push(solid(ox - W / 2 - 0.3, ox - W / 2 + 0.05, oz - D / 2, oz + D / 2));
    sol.push(solid(ox + W / 2 - 0.05, ox + W / 2 + 0.3, oz - D / 2, oz + D / 2));
    if (hok) sol.push(solid(ox - W / 2, ox + W / 2, oz + D / 2 - 0.05, oz + D / 2 + 0.3));
    else { sol.push(solid(ox - W / 2, ox + gap0, oz + D / 2 - 0.05, oz + D / 2 + 0.3)); sol.push(solid(ox + gap1, ox + W / 2, oz + D / 2 - 0.05, oz + D / 2 + 0.3)); }
    const fg = new THREE.Group(); g.add(fg);
    const store = new THREE.Group(); store.visible = false; g.add(store); // Het Hok as storage, after the move
    return { g, fg, store, hi, roofG, light, W, D, WH, ox, oz, door: hok ? { x: ox - W / 2 + 0.6, z: oz + HOK_DOOR } : { x: ox + (gap0 + gap1) / 2, z: oz + D / 2 - 0.55 }, sol, furnSol: [], spots: [] };
  });

  rooms[0].lw = -rooms[0].W / 2 - 0.07;
  { // Het Hok as storage: sacks to the ceiling, a pallet of crates, a ladder
    const st = rooms[0].store, cols = [P.papr, P.turm, P.cumin, P.card, P.saff];
    for (let k = 0; k < 14; k++) { const x = -2.4 + (k % 7) * 0.62, z = -1.9 + Math.floor(k / 7) * 0.7; for (let y = 0; y < 3 - (k % 3 === 2 ? 1 : 0); y++) { const b = box(0.55, 0.38, 0.5, mt(cols[(k + y) % 5]), x, 0.19 + y * 0.4, z, st); b.rotation.y = (k * 0.37 + y) % 0.3; } }
    box(1.2, 0.14, 1.0, mt(0xc49a62), 1.6, 0.07, 1.2, st); for (let y = 0; y < 2; y++) for (let k = 0; k < 4; k++) box(0.5, 0.42, 0.42, mt(0xb08a5a), 1.33 + (k % 2) * 0.54, 0.35 + y * 0.44, 0.98 + Math.floor(k / 2) * 0.46, st);
    for (let k = 0; k < 6; k++) cyl(0.22, 0.24, 0.62, mt(cols[k % 5]), -1.6 + k * 0.5, 0.31, 1.7, st, 8);
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.3), lam({ map: signTex([{ t: 'OPSLAG', size: 44 }], '#f2b21a', '#1a1a1a', 256, 76) })); pl.position.set(0.8, rooms[0].WH - 0.95, rooms[0].D / 2 + 0.17); st.add(pl);
  }
  // ---- furniture models (box-built, spice palette). Each returns its footprint [w, d] for collision (0 = walk-through).
  const S = { // slots per home: [x, z, rotY]
    bed: [[-1.98, -1.98, 0], [-3.1, -2.3, 0], [-4.3, -3.0, 0]], ward: [[2.45, -2.2, 0], [-1.3, -3.1, 0], [-2.1, -4.1, 0]], cat: [[-1.0, 2.0, Math.PI], [-3.8, 2.6, 0], [-5.2, 3.6, 0]],
    nacht: [[-2.74, -1.25, 0]], kast: [[2.72, 0.35, -Math.PI / 2]], foto: [[-1.98, -2.49, 0]], // Het Hok only (2026-12-25)
    radio: [[-0.5, -2.15, 0], [0.5, -3.15, 0], [0.3, -4.1, 0]], coffee: [[0.5, -2.15, 0], [1.8, -3.15, 0], [2.1, -4.1, 0]], rack: [[1.5, -2.38, 0], [3.4, -3.38, 0], [4.3, -4.36, 0]],
    bag: [[2.3, 0.7, 0], [3.7, 1.8, 0], [4.9, 2.6, 0]], target: [[2.92, -0.6, -Math.PI / 2], [4.42, -1.0, -Math.PI / 2], [5.9, -1.4, -Math.PI / 2]],
    medic: [[-2.92, 1.0, Math.PI / 2], [-4.42, 0.2, Math.PI / 2], [-5.0, 0.7, 0]], rug: [[0, 0.1, 0], [0, 0.2, 0], [0.3, 0.2, 0]],
    weights: [null, [2.3, 0.3, 0], [3.0, 1.0, 0]], sofa: [null, [-0.4, 1.9, Math.PI], [-0.5, 2.4, Math.PI]], fish: [null, [-3.8, 0.4, Math.PI / 2], [-2.6, -0.3, 0]], portrait: [null, null, [-1.0, -4.43, 0]],
    doner: [[-2.5, 0.0, Math.PI / 2], [4.0, -3.0, 0], [5.3, -3.8, 0]], vijzel: [[1.25, -1.3, 0], [-2.3, -0.9, 0], [-4.8, -1.2, 0]], kaasdows: [null, [2.6, -1.7, 0], [3.6, -2.2, 0]],
    tv: [[0.3, 1.55, Math.PI], [-0.4, -1.2, 0], [0.3, -1.9, 0]], plants: [[0.8, -2.42, 0], [-2.25, -3.42, 0], [-3.0, 3.95, 0]],
    trophies: [[-2.92, -0.5, Math.PI / 2], [-4.42, 1.6, Math.PI / 2], [-5.92, -1.3, Math.PI / 2]], kaart: [[2.92, 1.4, -Math.PI / 2], [4.42, 0.9, -Math.PI / 2], [5.92, 1.0, -Math.PI / 2]],
  };
  // the villa (and any home with a style) uses its style tier's slots, spread to its own bigger room: wall pieces stay on the walls
  for (const [i, h] of HOMES.entries()) if (h.style != null && h.style !== i) { const H0 = HOMES[h.style], fx = h.w / H0.w, fz = h.d / H0.d; for (const k of Object.keys(S)) { const q = S[k][h.style] || null; S[k][i] = q ? [q[0] * fx, q[1] * fz, q[2]] : null; } }
  const B = (g, w, h, d, c, x, y, z, sh = true) => box(w, h, d, typeof c === 'number' ? mt(c) : c, x, y, z, g, sh);
  const C = (g, rt, rb, h, c, x, y, z, seg = 10) => cyl(rt, rb, h, typeof c === 'number' ? mt(c) : c, x, y, z, g, seg);
  const jars = (g, n, x0, y, z, dx, tall = 0.16) => { for (let j = 0; j < n; j++) { const c = [P.papr, P.turm, P.cumin, P.card, P.saff, 0x8a3a5a][j % 6]; C(g, 0.045, 0.045, tall, c, x0 + j * dx, y + tall / 2, z, 8); C(g, 0.048, 0.048, 0.03, P.brass, x0 + j * dx, y + tall + 0.015, z, 8); } };
  const tinsOnShelf = (g, x0, y, z, max, dx) => { const n = Math.min(max, Object.keys(state.tins || {}).length); for (let j = 0; j < n; j++) { C(g, 0.06, 0.06, 0.12, 0xc8641e, x0 + j * dx, y + 0.06, z, 10); C(g, 0.062, 0.062, 0.025, P.brass, x0 + j * dx, y + 0.13, z, 10); } };
  // ---- Het Hok's own bedroom furniture (2026-12-25, Tristan: "more in line with a normal house. It needs to be small though"):
  // a single oak bed, a nightstand with a lamp, a white two-door wardrobe, a small desk with the catalogue and phone, a dresser
  // with family photos, and photo frames on the wall. One bevelled mesh per piece (js/meubel.js), so a piece can be picked up whole.
  const OAK = 0xb98552, OAKD = 0x8a5a32, WHITE = 0xece6d8, LINEN = 0xf6f2e8;
  const mk = (g, fn) => { if (!deps.kit) return; const K = meubelKit(deps.kit()); fn(K); const m = K.build(); if (m) { m.castShadow = true; m.receiveShadow = true; g.add(m); } };
  const photoTex = (seed) => canvasTex(64, 80, (c, w, h) => { // a little snapshot: sky or wall, one or two figures
    const r = (k) => ((Math.sin(seed * 91.7 + k * 12.9) * 43758.5) % 1 + 1) % 1;
    c.fillStyle = ['#9cc4e0', '#e8d6b0', '#b8d0a0', '#d8b8a0'][seed % 4]; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(80,110,60,.5)'; c.fillRect(0, h * 0.7, w, h * 0.3);
    const n = 1 + (seed % 2); for (let i = 0; i < n; i++) { const x = w * (n === 1 ? 0.5 : 0.32 + i * 0.36); c.fillStyle = ['#2a3a6a', '#b83a1e', '#6a4a2a', '#e8a33d'][(seed + i) % 4]; c.fillRect(x - 9, h * 0.48, 18, h * 0.4); c.fillStyle = '#d8a07a'; c.beginPath(); c.arc(x, h * 0.4, 8, 0, 7); c.fill(); c.fillStyle = r(i) < 0.5 ? '#2a1a10' : '#e8e4dc'; c.fillRect(x - 8, h * 0.3, 16, 4); }
  });
  const frame = (g, w, h, x, y, z, seed, col = OAKD, stand = false) => { // a framed photo: on the wall, or standing on a top
    B(g, w, h, 0.03, col, x, y, z, false); const m = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.78, h * 0.78), lam({ map: photoTex(seed) })); m.position.set(x, y, z + 0.017); g.add(m);
    if (stand) { const s2 = B(g, 0.02, h * 0.8, 0.02, col, x, y - h * 0.1, z - 0.06, false); s2.rotation.x = -0.35; }
  };
  const HOKD = {
    bed(g) { // head against the wall at -x, 2.0 x 0.95
      mk(g, (K) => {
        K.box(2.0, 0.24, 0.96, OAK, 0, 0.24, 0, 0, 0, 0, WOOD);
        for (const sx of [-0.94, 0.94]) for (const sz of [-0.42, 0.42]) K.box(0.07, 0.14, 0.07, OAKD, sx, 0.07, sz, 0, 0, 0, WOOD);
        K.box(0.07, 0.98, 1.0, OAK, -0.985, 0.6, 0, 0, 0, 0, WOOD); K.box(0.09, 0.06, 1.04, OAKD, -0.985, 1.11, 0, 0, 0, 0, WOOD); // headboard
        K.box(0.06, 0.52, 1.0, OAK, 0.98, 0.38, 0, 0, 0, 0, WOOD); // footboard
        K.box(1.88, 0.16, 0.9, LINEN, 0, 0.44, 0, 0, 0, 0, CLOTH); // mattress
        K.box(1.32, 0.09, 0.95, 0xd99a3e, 0.28, 0.54, 0, 0, 0, 0, CLOTH); K.box(0.22, 0.1, 0.96, 0xf2e8d2, -0.33, 0.55, 0, 0, 0, 0, CLOTH); // saffron duvet, turned-down sheet
        for (const sz of [-0.2, 0.2]) K.box(0.16, 0.012, 0.18, 0xc0802e, 0.28 + sz * 2.2, 0.59, sz, 0, 0, 0, PLAIN); // the duvet's pattern
        K.box(0.38, 0.13, 0.66, 0xfdfaf2, -0.7, 0.58, 0, 0, 0, 0.12, CLOTH); // pillow, leaning on the headboard
        K.box(0.3, 0.07, 0.92, 0x7f8f4e, 0.78, 0.62, 0, 0, 0, 0, CLOTH); // the folded green blanket at the foot
      });
      return [2.0, 1.0];
    },
    nacht(g) { // nightstand: a drawer, the lamp, an alarm clock, a glass of water
      mk(g, (K) => {
        K.box(0.46, 0.52, 0.4, OAK, 0, 0.26, 0, 0, 0, 0, WOOD); K.box(0.4, 0.16, 0.02, OAKD, 0, 0.4, 0.2, 0, 0, 0, WOOD); K.cyl(0.02, 0.02, 0.03, 0xd8b040, 0, 0.4, 0.22, 8, Math.PI / 2);
        K.cyl(0.07, 0.08, 0.03, 0x6a4a2a, -0.08, 0.535, -0.04, 12); K.cyl(0.012, 0.012, 0.24, 0xd8b040, -0.08, 0.66, -0.04, 6); K.cyl(0.09, 0.14, 0.17, 0xf2e2b8, -0.08, 0.84, -0.04, 14, 0, 0, 0, CLOTH);
        K.box(0.1, 0.07, 0.05, 0xb83a1e, 0.12, 0.56, 0.06); K.box(0.07, 0.05, 0.005, 0xf2ead8, 0.12, 0.565, 0.088, 0, 0, 0, PLAIN);
      });
      C(g, 0.028, 0.025, 0.1, lam({ color: 0xcfe6ee, transparent: true, opacity: 0.55 }), 0.14, 0.57, -0.1, 10);
      const glowL = C(g, 0.085, 0.13, 0.15, lam({ color: 0xffe8b0, emissive: 0xc89040, transparent: true, opacity: 0.35 }), -0.08, 0.84, -0.04, 12); glowL.castShadow = false;
      return [0.46, 0.4];
    },
    ward(g) { // a white two-door wardrobe with a suitcase on top
      mk(g, (K) => {
        K.box(1.0, 1.86, 0.56, WHITE, 0, 1.0, 0, 0, 0, 0, PLAIN); K.box(0.96, 0.08, 0.52, OAKD, 0, 0.04, 0, 0, 0, 0, WOOD);
        K.box(1.04, 0.05, 0.6, WHITE, 0, 1.955, 0, 0, 0, 0, PLAIN);
        K.box(0.012, 1.74, 0.012, 0xa8a298, 0, 1.0, 0.285, 0, 0, 0, PLAIN); for (const sx of [-0.05, 0.05]) K.box(0.02, 0.2, 0.03, 0xb8b8b0, sx, 1.08, 0.3, 0, 0, 0, PLAIN);
        for (const sx of [-0.25, 0.25]) K.box(0.38, 0.6, 0.01, 0xe2dccc, sx, 1.45, 0.283, 0, 0, 0, PLAIN); // door panels
        K.box(0.66, 0.2, 0.42, 0x6a4a2a, 0.04, 2.08, 0, 0, 0, 0, PLAIN); K.box(0.2, 0.03, 0.04, 0x3a2412, 0.04, 2.2, 0.2, 0, 0, 0, PLAIN); // suitcase
      });
      return [1.0, 0.56];
    },
    cat(g) { // a little desk with the phone and the furniture catalogues, and its chair (order furniture here)
      mk(g, (K) => {
        K.box(1.0, 0.04, 0.5, OAK, 0, 0.74, -0.22, 0, 0, 0, WOOD); for (const sx of [-0.46, 0.46]) for (const sz of [-0.43, -0.01]) K.box(0.04, 0.72, 0.04, OAKD, sx, 0.36, sz, 0, 0, 0, WOOD);
        K.box(0.3, 0.16, 0.44, OAK, 0.32, 0.64, -0.22, 0, 0, 0, WOOD); K.box(0.26, 0.012, 0.02, OAKD, 0.32, 0.64, 0.005, 0, 0, 0, WOOD); // drawer
        K.box(0.2, 0.07, 0.16, 0xb83a1e, -0.3, 0.795, -0.3); K.box(0.22, 0.03, 0.05, 0xa8301a, -0.3, 0.845, -0.3); // the red phone
        K.box(0.24, 0.03, 0.32, 0xe8a33d, 0.05, 0.775, -0.2, 0.15, 0, 0, PLAIN); K.box(0.24, 0.025, 0.32, 0x6a9ac8, 0.06, 0.8, -0.22, -0.1, 0, 0, PLAIN); // catalogues
        K.cyl(0.04, 0.04, 0.09, 0xf2ead8, 0.36, 0.805, -0.34, 10); // mug
        K.box(0.42, 0.04, 0.42, OAK, 0, 0.45, 0.28, 0, 0, 0, WOOD); for (const sx of [-0.18, 0.18]) for (const sz of [0.1, 0.46]) K.box(0.035, 0.45, 0.035, OAKD, sx, 0.225, sz, 0, 0, 0, WOOD); // chair
        K.box(0.42, 0.4, 0.035, OAK, 0, 0.7, 0.48, 0, -0.08, 0, WOOD); K.box(0.36, 0.05, 0.36, 0x7f8f4e, 0, 0.485, 0.28, 0, 0, 0, CLOTH);
      });
      return [1.0, 1.0];
    },
    kast(g) { // a low dresser: three drawers, Pa and Mama in frames, a plant, a bowl for the keys
      mk(g, (K) => {
        K.box(0.92, 0.78, 0.46, OAK, 0, 0.42, 0, 0, 0, 0, WOOD); for (const sx of [-0.4, 0.4]) for (const sz of [-0.19, 0.19]) K.box(0.05, 0.04, 0.05, OAKD, sx, 0.02, sz, 0, 0, 0, WOOD);
        for (let k = 0; k < 3; k++) { K.box(0.84, 0.21, 0.02, 0xc8945e, 0, 0.2 + k * 0.235 + 0.04, 0.23, 0, 0, 0, WOOD); K.box(0.14, 0.025, 0.03, 0xd8b040, 0, 0.27 + k * 0.235, 0.25, 0, 0, 0, PLAIN); }
        K.cyl(0.07, 0.055, 0.12, 0xb8602a, 0.32, 0.87, -0.06, 10); K.cyl(0.11, 0.03, 0.18, 0x5a8a3a, 0.32, 1.01, -0.06, 8, 0, 0, 0, PLAIN); // plant
        K.cyl(0.08, 0.05, 0.04, 0x6a9ac8, -0.32, 0.83, 0.08, 12); K.box(0.06, 0.01, 0.03, 0xd8b040, -0.32, 0.856, 0.08, 0.4); // key bowl
      });
      frame(g, 0.22, 0.28, -0.1, 0.96, -0.08, 1, 0xd8b040, true); frame(g, 0.18, 0.22, 0.12, 0.93, -0.12, 2, OAKD, true);
      return [0.92, 0.46];
    },
    foto(g) { // photo frames on the wall: family, the old snackbar, Pa in 1987
      frame(g, 0.4, 0.5, -0.3, 1.62, 0.02, 3); frame(g, 0.32, 0.26, 0.15, 1.75, 0.02, 4); frame(g, 0.3, 0.38, 0.2, 1.38, 0.02, 5); frame(g, 0.24, 0.3, -0.62, 1.55, 0.02, 6);
      return 0;
    },
  };
  const DRAW = {
    nacht: (g) => HOKD.nacht(g), kast: (g) => HOKD.kast(g), foto: (g) => HOKD.foto(g),
    bed(g, t) {
      if (t === 0) return HOKD.bed(g);
      if (false) { B(g, 1.95, 0.08, 0.8, 0x5a6a3a, 0, 0.42, 0); for (const sx of [-0.85, 0.85]) for (const sz of [-0.32, 0.32]) B(g, 0.05, 0.4, 0.05, 0x3a3a34, sx, 0.2, sz); B(g, 0.4, 0.1, 0.55, P.cream, -0.7, 0.51, 0); B(g, 1.0, 0.05, 0.78, 0x6a5a3a, 0.35, 0.48, 0); return [2, 0.85]; }
      const W2 = t === 1 ? 1.5 : 1.9, L2 = 2.1;
      B(g, L2, 0.32, W2, P.wood, 0, 0.2, 0); B(g, L2 - 0.1, 0.18, W2 - 0.1, P.cream, 0, 0.45, 0); B(g, 0.12, 1.0, W2 + 0.05, t === 2 ? P.dark : P.wood, -L2 / 2, 0.5, 0);
      for (const sz of [-W2 / 4, W2 / 4]) B(g, 0.35, 0.12, W2 / 2 - 0.12, 0xfff8ea, -L2 / 2 + 0.3, 0.6, sz);
      B(g, L2 * 0.6, 0.06, W2 - 0.06, t === 1 ? P.papr : P.saff, L2 * 0.18, 0.56, 0);
      if (t === 2) { for (const sx of [-L2 / 2, L2 / 2]) for (const sz of [-W2 / 2, W2 / 2]) B(g, 0.08, 2.2, 0.08, P.dark, sx, 1.1, sz); for (const sz of [-W2 / 2, W2 / 2]) { B(g, L2 + 0.1, 0.06, 0.08, P.dark, 0, 2.2, sz); B(g, L2, 0.45, 0.03, P.saff, 0, 1.95, sz, false); } for (const sx of [-L2 / 2, L2 / 2]) B(g, 0.08, 0.06, W2 + 0.1, P.dark, sx, 2.2, 0); for (const sz of [-W2 / 2 - 0.02, W2 / 2 + 0.02]) for (const sx of [-L2 / 2 + 0.15, L2 / 2 - 0.15]) B(g, 0.22, 1.7, 0.05, P.saff, sx, 1.15, sz, false); }
      return [L2, W2];
    },
    ward(g, t) {
      if (t === 0) return HOKD.ward(g);
      if (false) { B(g, 1.0, 0.04, 0.04, 0x8a8a84, 0, 1.6, 0); for (const sx of [-0.5, 0.5]) B(g, 0.04, 1.6, 0.04, 0x8a8a84, sx, 0.8, 0); for (let k = 0; k < 4; k++) B(g, 0.06, 0.6, 0.35, [0x86acdf, P.turm, P.cream, P.papr][k], -0.33 + k * 0.22, 1.25, 0); return [1.05, 0.4]; }
      B(g, 1.2, 2.0, 0.55, t === 2 ? P.dark : P.wood, 0, 1.0, 0); B(g, 0.02, 1.8, 0.02, P.brass, 0, 1.0, 0.29); for (const sx of [-0.08, 0.08]) B(g, 0.03, 0.18, 0.03, P.brass, sx, 1.05, 0.29);
      if (t === 2) B(g, 1.24, 0.1, 0.58, P.saff, 0, 2.02, 0); return [1.2, 0.55];
    },
    cat(g, t) { // the catalogue: a crate with the phone and a pile of folders (order furniture here); Het Hok: a little desk and chair
      if (t === 0) return HOKD.cat(g);
      B(g, 0.6, 0.55, 0.5, P.wood, 0, 0.27, 0); B(g, 0.22, 0.08, 0.16, 0x2a2a2a, -0.1, 0.59, 0); B(g, 0.2, 0.04, 0.05, 0x2a2a2a, -0.1, 0.65, 0); B(g, 0.22, 0.05, 0.3, P.saff, 0.15, 0.58, 0.02); B(g, 0.22, 0.04, 0.3, P.papr, 0.16, 0.62, -0.02);
      return [0.6, 0.5];
    },
    radio(g, t) {
      if (t === 0) { B(g, 0.5, 0.45, 0.4, P.wood, 0, 0.22, 0); B(g, 0.34, 0.2, 0.12, P.cumin, 0, 0.55, 0); C(g, 0.06, 0.06, 0.02, P.cream, 0.08, 0.56, 0.065).rotation.x = Math.PI / 2; B(g, 0.01, 0.3, 0.01, 0xaaaaaa, -0.12, 0.8, 0); return [0.5, 0.4]; }
      if (t === 1) { B(g, 0.9, 0.55, 0.42, P.cumin, 0, 0.27, 0); B(g, 0.6, 0.16, 0.32, 0x2a2a2a, 0, 0.63, 0); for (const sx of [-0.15, 0.15]) B(g, 0.2, 0.08, 0.02, 0x6a6a6a, sx, 0.64, 0.17); return [0.9, 0.42]; }
      B(g, 1.1, 0.7, 0.48, P.wood, 0, 0.35, 0); C(g, 0.18, 0.18, 0.02, 0x1a1a1a, 0, 0.72, 0, 20); C(g, 0.05, 0.05, 0.03, P.papr, 0, 0.74, 0, 10);
      for (const sx of [-0.9, 0.9]) { B(g, 0.4, 1.1, 0.38, P.dark, sx, 0.55, 0); C(g, 0.12, 0.12, 0.02, 0x2a1a10, sx, 0.75, 0.2, 14).rotation.x = Math.PI / 2; C(g, 0.08, 0.08, 0.02, 0x2a1a10, sx, 0.35, 0.2, 14).rotation.x = Math.PI / 2; }
      return [2.2, 0.48];
    },
    coffee(g, t) {
      B(g, 0.6, t === 2 ? 0.9 : 0.55, 0.45, t === 2 ? P.cream : P.wood, 0, t === 2 ? 0.45 : 0.27, 0);
      const y = t === 2 ? 0.9 : 0.55;
      if (t === 0) { C(g, 0.12, 0.12, 0.08, 0x3a3a3a, 0, y + 0.04, 0, 12); C(g, 0.05, 0.07, 0.12, P.copper, 0, y + 0.14, 0, 10); B(g, 0.14, 0.015, 0.02, P.copper, 0.1, y + 0.18, 0); }
      else if (t === 1) { C(g, 0.13, 0.16, 0.36, P.copper, 0, y + 0.18, 0, 12); C(g, 0.06, 0.08, 0.1, P.copper, 0, y + 0.41, 0, 10); C(g, 0.05, 0.05, 0.06, P.cream, 0.12, y + 0.04, 0.1, 8); }
      else { B(g, 0.42, 0.36, 0.3, 0xc8ccd0, 0, y + 0.18, 0); B(g, 0.44, 0.04, 0.32, P.papr, 0, y + 0.38, 0); C(g, 0.04, 0.04, 0.05, P.cream, 0, y + 0.02, 0.12, 8); }
      return [0.6, 0.45];
    },
    rack(g, t) {
      const w = [1.1, 1.8, 1.6][t], rows = [1, 3, 4][t];
      if (t === 2) { B(g, w, 2.0, 0.35, P.brass, 0, 1.0, 0); B(g, w - 0.12, 1.88, 0.3, 0x2a1a0e, 0, 1.0, 0.03); }
      for (let r = 0; r < rows; r++) {
        const y = t === 2 ? 0.35 + r * 0.45 : 1.15 + r * 0.38;
        B(g, w, 0.04, 0.24, t === 2 ? P.brass : P.wood, 0, y, 0.02, false);
        if (r === 0) tinsOnShelf(g, -w / 2 + 0.12, y + 0.02, 0.04, Math.floor(w / 0.15), 0.15); else jars(g, Math.floor(w / 0.13), -w / 2 + 0.08, y + 0.02, 0.04, 0.13);
      }
      return t === 2 ? [w, 0.35] : 0;
    },
    bag(g, t) {
      if (t === 0) { B(g, 0.08, 2.0, 0.08, P.wood, 0, 1.0, -0.45); B(g, 0.08, 0.08, 0.55, P.wood, 0, 2.0, -0.2); C(g, 0.2, 0.22, 0.7, 0xd8cfa8, 0, 1.15, 0.05, 10); B(g, 0.02, 0.5, 0.02, 0x8a7a5a, 0, 1.75, 0.05); return [0.6, 0.6]; }
      C(g, 0.2, 0.2, 0.9, t === 1 ? P.papr : 0x5a2a12, 0, 1.25, 0, 12); B(g, 0.02, 0.6, 0.02, 0x6a6a6a, 0, 1.95, 0);
      if (t === 2) { B(g, 1.6, 0.04, 1.6, 0x2a4a3a, 0, 0.02, 0, false); B(g, 0.12, 0.14, 0.1, P.papr, 0.55, 1.4, -0.7); } return [0.5, 0.5];
    },
    target(g, t) {
      if (t === 0) { const tx = canvasTex(64, 64, (c) => { for (let r = 30, k = 0; r > 0; r -= 6, k++) { c.fillStyle = k % 2 ? '#f2ead8' : '#b83a1e'; c.beginPath(); c.arc(32, 32, r, 0, 7); c.fill(); } }); const m = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.6), lam({ map: tx })); m.position.set(0, 1.5, 0.01); g.add(m); return 0; }
      B(g, 1.4, 1.0, 0.08, t === 2 ? P.dark : P.wood, 0, 1.4, 0);
      for (let k = 0; k < 3; k++) { B(g, 1.1, 0.06, 0.08, 0x1a1a1c, 0, 1.15 + k * 0.25, 0.08); B(g, 0.2, 0.1, 0.08, P.wood, 0.42, 1.12 + k * 0.25, 0.08); }
      if (t === 2) { B(g, 1.44, 1.04, 0.02, lam({ color: 0xbfe0e8, transparent: true, opacity: 0.25 }), 0, 1.4, 0.16, false); B(g, 1.3, 0.03, 0.03, lam({ color: P.saff, emissive: 0x8a5a10 }), 0, 1.88, 0.12, false); }
      return 0;
    },
    medic(g, t) {
      if (t < 2) { B(g, t ? 0.6 : 0.4, t ? 0.7 : 0.35, 0.14, t ? P.cream : 0xf2f2ee, 0, 1.4, 0.07); B(g, 0.06, 0.2, 0.02, P.papr, 0, 1.4, 0.15); B(g, 0.2, 0.06, 0.02, P.papr, 0, 1.4, 0.15); if (t) B(g, 0.4, 0.3, 0.01, lam({ color: 0xcfe4ea, emissive: 0x334044 }), 0, 1.92, 0.08); return 0; }
      B(g, 0.8, 0.45, 0.85, P.cumin, 0, 0.3, 0); B(g, 0.8, 0.9, 0.2, P.cumin, 0, 0.95, -0.35); B(g, 0.16, 0.3, 0.8, P.dark, -0.42, 0.6, 0); B(g, 0.16, 0.3, 0.8, P.dark, 0.42, 0.6, 0); B(g, 0.5, 0.2, 0.3, P.cumin, 0, 0.1, 0.55);
      return [0.95, 0.9];
    },
    rug(g, t) {
      const w = [1.8, 2.8, 3.6][t], d = [1.2, 1.9, 2.4][t];
      const tx = canvasTex(128, 96, (c, W2, H2) => {
        if (t === 0) { c.fillStyle = '#b8a070'; c.fillRect(0, 0, W2, H2); c.strokeStyle = 'rgba(90,60,30,.4)'; for (let x = 0; x < W2; x += 4) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H2); c.stroke(); } c.fillStyle = '#7a3a1a'; c.font = '900 16px Arial'; c.fillText('PAPRIKA', 30, 54); return; }
        c.fillStyle = t === 1 ? '#a8331b' : '#5a1a22'; c.fillRect(0, 0, W2, H2); c.strokeStyle = t === 1 ? '#e8a33d' : '#d8b040'; c.lineWidth = 5; c.strokeRect(8, 8, W2 - 16, H2 - 16);
        c.fillStyle = t === 1 ? '#6a4a2a' : '#1e2a4a'; c.fillRect(18, 18, W2 - 36, H2 - 36);
        c.fillStyle = t === 1 ? '#f2ead8' : '#e8a33d'; for (let k = 0; k < 3; k++) { const cx = 34 + k * 30, cy = H2 / 2; c.beginPath(); c.moveTo(cx, cy - 18); c.lineTo(cx + 12, cy); c.lineTo(cx, cy + 18); c.lineTo(cx - 12, cy); c.closePath(); c.fill(); }
      });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), lam({ map: tx })); m.rotation.x = -Math.PI / 2; m.position.y = 0.02; m.receiveShadow = true; g.add(m); return 0;
    },
    weights(g, t) {
      B(g, 1.2, 0.08, 0.32, 0x2a2a2a, 0, 0.45, 0); for (const sx of [-0.5, 0.5]) B(g, 0.06, 0.45, 0.3, 0x5a5a5a, sx, 0.22, 0); B(g, 1.0, 0.1, 0.3, P.papr, 0, 0.52, 0);
      for (const sz of [-0.25, 0.25]) B(g, 0.05, 1.1, 0.05, 0x3a3a3a, 0.55, 0.55, sz); const bar = C(g, 0.02, 0.02, 1.5, 0xaaaaaa, 0.55, 1.05, 0, 8); bar.rotation.x = Math.PI / 2;
      for (const sz of [-0.6, 0.6]) { const pl = C(g, 0.18, 0.18, 0.05, 0x1a1a1a, 0.55, 1.05, sz, 14); pl.rotation.x = Math.PI / 2; }
      if (t === 2) B(g, 1.6, 1.4, 0.03, lam({ color: 0xcfe4ea, emissive: 0x2a3a3e }), 0, 1.2, -0.75, false);
      return [1.3, 0.9];
    },
    sofa(g, t) {
      const c = t === 1 ? P.cumin : P.saff, w = t === 1 ? 2.0 : 2.4;
      B(g, w, 0.4, 0.85, c, 0, 0.25, 0); B(g, w, 0.55, 0.2, c, 0, 0.62, -0.33); for (const sx of [-w / 2, w / 2]) B(g, 0.2, 0.55, 0.85, c, sx, 0.35, 0);
      for (let k = 0; k < (t === 1 ? 2 : 3); k++) B(g, w / (t === 1 ? 2 : 3) - 0.08, 0.1, 0.6, t === 1 ? 0x7a5a36 : 0xf0b84d, -w / 2 + (k + 0.5) * w / (t === 1 ? 2 : 3), 0.5, 0.06);
      if (t === 2) for (let k = 0; k < 9; k++) C(g, 0.015, 0.015, 0.01, P.brass, -w / 2 + 0.1 + k * (w - 0.2) / 8, 0.85, -0.22, 6).rotation.x = Math.PI / 2;
      B(g, 0.9, 0.35, 0.5, P.wood, 0, 0.18, 0.95); // low table in front
      return [w + 0.3, 1.0];
    },
    fish(g, t) {
      if (t === 1) { B(g, 1.0, 0.7, 0.4, P.wood, 0, 0.35, 0); B(g, 1.0, 0.55, 0.4, lam({ color: 0x5aa0b0, transparent: true, opacity: 0.55 }), 0, 0.98, 0, false); for (let k = 0; k < 3; k++) B(g, 0.08, 0.05, 0.03, P.saff, -0.3 + k * 0.28, 0.9 + (k % 2) * 0.15, 0.05); return [1.0, 0.4]; }
      const p = C(g, 1.0, 1.05, 0.3, 0x8a7a6a, 0, 0.15, 0, 20); p.scale.z = 0.7; const w2 = C(g, 0.9, 0.9, 0.04, lam({ color: 0x2a6a6a, emissive: 0x0a2a2a }), 0, 0.29, 0, 20); w2.scale.z = 0.7;
      for (let k = 0; k < 4; k++) B(g, 0.2, 0.04, 0.08, k % 2 ? P.cream : P.papr, -0.4 + k * 0.25, 0.32, (k % 2 ? 0.15 : -0.1));
      return [2.0, 1.4];
    },
    portrait(g) {
      const tx = canvasTex(96, 128, (c, w, h) => {
        c.fillStyle = '#3a2412'; c.fillRect(0, 0, w, h); c.fillStyle = '#232a40'; c.beginPath(); c.ellipse(48, 128, 42, 40, 0, 0, 7); c.fill();
        c.fillStyle = '#dc9c82'; c.beginPath(); c.ellipse(48, 58, 22, 27, 0, 0, 7); c.fill(); c.fillStyle = '#eceae4'; c.beginPath(); c.ellipse(48, 36, 23, 12, 0, Math.PI, 0); c.fill();
        c.fillStyle = '#eceae4'; c.fillRect(36, 68, 24, 5); c.fillStyle = '#2a1a10'; c.fillRect(39, 54, 5, 3); c.fillRect(52, 54, 5, 3);
      });
      B(g, 1.0, 1.3, 0.06, P.brass, 0, 1.9, 0); const m = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 1.12), lam({ map: tx })); m.position.set(0, 1.9, 0.035); g.add(m);
      B(g, 0.5, 0.04, 0.06, lam({ color: P.saff, emissive: 0x6a4010 }), 0, 2.62, 0.08, false); return 0;
    },
  };
  // ---- Eddy's own things
  const screenTex = (lines, bg = '#0b2a2a', fg = '#e8a33d') => canvasTex(128, 96, (c, w) => { c.fillStyle = bg; c.fillRect(0, 0, w, 96); c.fillStyle = fg; c.font = '900 16px Arial'; c.textAlign = 'center'; lines.forEach((l, i) => c.fillText(l, w / 2, 40 + i * 22)); });
  const glow = (tex) => lam({ map: tex, emissive: 0xffffff, emissiveMap: tex });
  Object.assign(DRAW, {
    doner(g, t) { // a spit of meat, the glowing heater behind it, a knife, a stack of pita
      const base = [P.wood, 0xc8ccd0, P.brass][t], h0 = [0.55, 0.9, 0.9][t];
      B(g, 0.7, h0, 0.6, base, 0, h0 / 2, 0);
      if (t === 2) { for (const sx of [-0.33, 0.33]) B(g, 0.06, 1.9, 0.06, P.brass, sx, h0 + 0.95, -0.2); B(g, 0.72, 0.06, 0.1, P.brass, 0, h0 + 1.9, -0.2); }
      B(g, 0.5, [0.6, 0.75, 1.3][t], 0.06, lam({ color: 0x8a2a10, emissive: 0x6a1a04 }), 0, h0 + [0.3, 0.38, 0.65][t], -0.24);
      const meat = C(g, [0.12, 0.15, 0.2][t], [0.07, 0.09, 0.12][t], [0.5, 0.65, 1.2][t], 0x8a4a22, 0, h0 + [0.3, 0.37, 0.65][t], -0.02, 10); meat.userData.spin = 1;
      C(g, 0.012, 0.012, [0.7, 0.85, 1.5][t], 0xaaaaaa, 0, h0 + [0.35, 0.42, 0.75][t], -0.02, 6);
      B(g, 0.03, 0.02, 0.28, 0xd8dce0, 0.24, h0 + 0.02, 0.15); for (let k = 0; k < 3; k++) C(g, 0.1, 0.1, 0.015, 0xf2d8a0, -0.2, h0 + 0.01 + k * 0.018, 0.16, 10);
      return [0.7, 0.6];
    },
    vijzel(g, t) {
      if (t === 0) { B(g, 0.45, 0.45, 0.45, P.wood, 0, 0.22, 0); C(g, 0.14, 0.1, 0.16, 0x8a8a84, 0, 0.53, 0, 12); C(g, 0.11, 0.11, 0.02, 0xc8641e, 0, 0.6, 0, 12); const p = C(g, 0.025, 0.035, 0.26, 0x9a9a94, 0.04, 0.68, 0, 8); p.rotation.z = 0.4; return [0.45, 0.45]; }
      if (t === 1) { C(g, 0.18, 0.22, 0.75, P.wood, 0, 0.37, 0, 10); C(g, 0.16, 0.11, 0.18, P.brass, 0, 0.84, 0, 14); C(g, 0.13, 0.13, 0.02, P.turm, 0, 0.92, 0, 12); const p = C(g, 0.03, 0.04, 0.3, P.brass, 0.05, 1.0, 0, 8); p.rotation.z = 0.4; return [0.45, 0.45]; }
      B(g, 0.6, 0.8, 0.5, 0x5a1a10, 0, 0.4, 0); B(g, 0.62, 0.05, 0.52, P.brass, 0, 0.82, 0); C(g, 0.13, 0.09, 0.3, 0x2a2a2a, 0, 1.0, 0, 12); C(g, 0.14, 0.14, 0.02, P.papr, 0, 1.16, 0, 12);
      const wh = C(g, 0.28, 0.28, 0.04, 0xa8201a, 0.33, 0.95, 0, 18); wh.rotation.z = Math.PI / 2; B(g, 0.04, 0.04, 0.3, P.brass, 0.36, 1.05, 0.12);
      B(g, 0.2, 0.12, 0.2, P.cream, 0, 0.6, 0.27); return [0.8, 0.55];
    },
    kaasdows(g, t) {
      const w = t === 1 ? 1.2 : 1.5, wc = t === 1 ? P.wood : P.dark; B(g, w, 0.06, 0.65, wc, 0, 0.74, 0); for (const sx of [-w / 2 + 0.05, w / 2 - 0.05]) B(g, 0.05, 0.74, 0.6, wc, sx, 0.37, 0);
      B(g, 0.42, 0.36, 0.38, 0xd8d0b8, -0.1, 0.97, -0.08); const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.25), glow(screenTex(['KAASDOWS', t === 1 ? 'XL' : 'XL PRO'], '#2a6ad8', '#ffffff'))); sc.position.set(-0.1, 0.99, 0.115); g.add(sc);
      B(g, 0.42, 0.03, 0.15, 0xd8d0b8, -0.1, 0.785, 0.2); B(g, 0.07, 0.02, 0.1, 0xd8d0b8, 0.22, 0.785, 0.2);
      if (t === 2) { B(g, 0.2, 0.45, 0.45, 0xd8d0b8, 0.55, 0.995, -0.05); B(g, 0.55, 0.1, 0.55, P.cumin, 0, 0.5, 0.7); B(g, 0.55, 0.6, 0.1, P.cumin, 0, 0.85, 0.95); C(g, 0.03, 0.03, 0.45, 0x2a2a2a, 0, 0.23, 0.7, 6); }
      return [w, t === 2 ? 1.1 : 0.65];
    },
    tv(g, t) {
      const ch = screenTex(t === 0 ? ['KAASLAND', 'TV'] : ['KOKEN MET', 'OMA ZAHRA'], t === 0 ? '#3a3a3a' : '#1a2a3a', t === 0 ? '#e8e8e8' : '#e8a33d');
      if (t === 0) { B(g, 0.5, 0.4, 0.45, P.wood, 0, 0.2, 0); B(g, 0.42, 0.34, 0.36, 0x2a2a2a, 0, 0.57, 0); const s2 = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.24), glow(ch)); s2.position.set(0, 0.58, 0.185); g.add(s2); B(g, 0.01, 0.3, 0.01, 0xaaaaaa, 0.1, 0.88, 0); return [0.5, 0.45]; }
      if (t === 1) { B(g, 0.9, 0.75, 0.55, P.wood, 0, 0.38, 0); const s2 = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.42), glow(ch)); s2.position.set(-0.1, 0.45, 0.28); g.add(s2); for (let k = 0; k < 2; k++) C(g, 0.03, 0.03, 0.02, P.brass, 0.3, 0.55 - k * 0.12, 0.28, 8).rotation.x = Math.PI / 2; return [0.9, 0.55]; }
      B(g, 1.7, 0.45, 0.5, P.dark, 0, 0.22, 0); B(g, 0.4, 0.08, 0.3, 0x1a1a1a, -0.55, 0.49, 0.05); B(g, 1.5, 0.95, 0.12, 0x1a1a1a, 0, 0.95, -0.12); const s2 = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 0.82), glow(ch)); s2.position.set(0, 0.95, -0.055); g.add(s2);
      return [1.7, 0.5];
    },
    plants(g, t) {
      if (t < 2) { // pots on the windowsill
        B(g, 1.1, 0.05, 0.22, P.cream, 0, 0.92, 0.06, false);
        for (let k = 0; k < 3; k++) { const x = -0.35 + k * 0.35; C(g, 0.08, 0.06, 0.13, 0xb8602a, x, 1.01, 0.08, 8); C(g, t ? 0.13 : 0.1, 0.06, t ? 0.28 : 0.18, 0x4a7a2a, x, t ? 1.22 : 1.16, 0.08, 7);
          if (!t) for (let j = 0; j < 3; j++) B(g, 0.02, 0.05, 0.02, 0xd82a1a, x - 0.04 + j * 0.04, 1.14 + (j % 2) * 0.05, 0.14, false); else for (let j = 0; j < 2; j++) C(g, 0.02, 0.02, 0.04, 0x9ac46a, x - 0.04 + j * 0.08, 1.36, 0.1, 6); }
        return 0;
      }
      B(g, 1.6, 0.35, 0.5, P.wood, 0, 0.17, 0); B(g, 1.5, 0.04, 0.42, 0x4a3020, 0, 0.35, 0, false);
      for (let k = 0; k < 14; k++) { const x = -0.65 + (k % 7) * 0.22, z = -0.1 + Math.floor(k / 7) * 0.2; C(g, 0.006, 0.006, 0.14, 0x5a8a3a, x, 0.43, z, 4); C(g, 0.045, 0.02, 0.06, 0x8a5ac8, x, 0.52, z, 6); B(g, 0.008, 0.04, 0.008, 0xd82a1a, x + 0.02, 0.55, z, false); }
      return [1.6, 0.5];
    },
    trophies(g, t) { // one thing from every boss Eddy beat
      const got = trophies(), wd = [1.0, 1.3, 1.5][t];
      if (t === 2) { B(g, wd, 1.2, 0.35, P.brass, 0, 1.55, 0.18); B(g, wd - 0.1, 1.1, 0.3, 0x2a1a0e, 0, 1.55, 0.2); B(g, wd, 1.2, 0.02, lam({ color: 0xbfe0e8, transparent: true, opacity: 0.22 }), 0, 1.55, 0.36, false); }
      B(g, wd, 0.04, 0.26, t === 2 ? P.brass : P.wood, 0, 1.25, 0.13, false);
      const at = (i) => -wd / 2 + 0.16 + i * ((wd - 0.32) / 3), y = 1.27;
      if (!got.length) { C(g, 0.07, 0.04, 0.14, P.brass, 0, y + 0.07, 0.13, 10); C(g, 0.06, 0.06, 0.02, P.wood, 0, y + 0.01, 0.13, 10); } // an old snackbar-bingo cup, until there's a boss to show
      got.forEach((k, i) => { const x = at(i);
        if (k === 'act1') { const f = C(g, 0.03, 0.03, 0.22, P.brass, x, y + 0.14, 0.13, 8); f.rotation.z = 0.3; B(g, 0.12, 0.04, 0.1, P.dark, x, y + 0.02, 0.13); } // Jan van Kaas: a golden frikandel
        else if (k === 'act2') { for (let j = 0; j < 9; j++) { const a = j / 9 * Math.PI * 2; C(g, 0.022, 0.022, 0.03, 0x9a6a3a, x + Math.cos(a) * 0.08, y + 0.1 + Math.sin(a) * 0.08, 0.13, 6); } } // Goeroe Granola's beads
        else if (k === 'act3') { C(g, 0.1, 0.1, 0.05, 0x1e2a4a, x, y + 0.04, 0.13, 12); C(g, 0.11, 0.11, 0.015, P.brass, x, y + 0.07, 0.13, 12); B(g, 0.12, 0.015, 0.06, 0x1a1a1a, x, y + 0.03, 0.2); } // De Abdavis's captain's cap
        else { B(g, 0.1, 0.18, 0.1, P.brass, x, y + 0.09, 0.13); for (let j = 0; j < 4; j++) { const v = B(g, 0.02, 0.2, 0.01, P.brass, x, y + 0.2, 0.19); v.rotation.z = j * Math.PI / 4; } } // Oom Gerrit's golden mill
      });
      return t === 2 ? [wd, 0.35] : 0;
    },
    kaart(g, t) { // Kaasland on the wall, a pin per territory
      const n = Math.min(30, Object.keys(state.owned || {}).length + (state.spekbuurt ? 1 : 0));
      const tx = canvasTex(160, 112, (c, w, h) => {
        c.fillStyle = t === 0 ? '#e8dcc0' : t === 1 ? '#c8a070' : '#f2ead8'; c.fillRect(0, 0, w, h); c.fillStyle = t === 1 ? '#efe4c8' : '#a9c46a';
        c.beginPath(); c.moveTo(20, 30); c.bezierCurveTo(50, 5, 110, 10, 140, 35); c.bezierCurveTo(150, 70, 120, 100, 80, 98); c.bezierCurveTo(40, 100, 10, 70, 20, 30); c.fill();
        c.strokeStyle = '#4a7a9a'; c.lineWidth = 3; c.beginPath(); c.moveTo(10, 60); c.bezierCurveTo(60, 50, 90, 75, 150, 62); c.stroke();
        let r = 7; const rnd = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
        for (let i = 0; i < n; i++) { const x = 35 + rnd() * 95, y = 25 + rnd() * 65; c.fillStyle = '#b83a1e'; c.beginPath(); c.arc(x, y, 3.5, 0, 7); c.fill(); }
        c.fillStyle = '#3a2412'; c.font = '900 11px Arial'; c.fillText('KAASLAND', 52, 106);
      });
      const W2 = [0.9, 1.2, 1.4][t], H2 = W2 * 0.7;
      if (t) B(g, W2 + 0.1, H2 + 0.1, 0.04, t === 2 ? P.brass : 0xa07a4a, 0, 1.65, 0.02);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(W2, H2), lam({ map: tx })); m.position.set(0, 1.65, 0.05); g.add(m); return 0;
    },
  });
  // ---- Saffie the cat: wanders the current home, sleeps on the rug
  const kat = new THREE.Group(); kat.visible = false; deps.scene.add(kat);
  B(kat, 0.36, 0.18, 0.16, 0xd8782a, 0, 0.2, 0); B(kat, 0.16, 0.15, 0.15, 0xd8782a, 0.22, 0.3, 0); for (const sz of [-0.05, 0.05]) B(kat, 0.04, 0.06, 0.03, 0xd8782a, 0.24, 0.4, sz);
  for (const sx of [-0.12, 0.12]) for (const sz of [-0.05, 0.05]) B(kat, 0.04, 0.12, 0.04, 0xf2ead8, sx, 0.06, sz);
  const tail = B(kat, 0.3, 0.04, 0.04, 0xd8782a, -0.28, 0.34, 0); tail.rotation.z = -0.7;
  kat.userData = { tx: 0, tz: 0, wait: 1, phase: 0 };

  // ---- where each piece stands. Eddy can move his furniture (2026-12-25, Tristan: "Make that you can move furniture around"):
  // a moved piece keeps its spot in state.eddy.place[home][piece]; a new piece goes to its usual spot, or the nearest free one.
  let mv = null; // move-the-furniture mode (below): { tier, carry, from, hud }
  const KLUIS = [[2.62, 1.85], [4.12, 2.75], [5.62, 3.7], [6.6, 4.1]]; // De Kluis per home (room-local); it stays put, furniture goes round it
  const BASE = ['bed', 'ward', 'cat', 'nacht', 'kast', 'foto']; // always there (Het Hok's own pieces have slots only in Het Hok)
  const slot = (key, tier) => { const p = ensure().place[tier] && ensure().place[tier][key]; return Array.isArray(p) && p.length === 3 && p.every(Number.isFinite) ? p : S[key] && S[key][tier]; };
  const NAMES = { bed: 'Bed', ward: 'Wardrobe', cat: 'Desk & catalogue', nacht: 'Nightstand', kast: 'Dresser', foto: 'Photo frames' };
  const pieceName = (key, tier) => { if (NAMES[key]) return NAMES[key]; const it = FURN.find((f) => f.k === key), row = it && itemFor(it, tier); return row ? row[0] : key; };
  // a box (room-local) turned by a quarter-turn multiple
  const turnBox = (b, rot) => { const c = Math.round(Math.cos(rot)), sn = Math.round(Math.sin(rot)); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const x of [b.x0, b.x1]) for (const z of [b.z0, b.z1]) { const X = x * c + z * sn, Z = -x * sn + z * c; x0 = Math.min(x0, X); x1 = Math.max(x1, X); z0 = Math.min(z0, Z); z1 = Math.max(z1, Z); }
    return { x0, x1, z0, z1, y0: b.y0, y1: b.y1 }; };
  const at = (b, x, z) => ({ x0: b.x0 + x, x1: b.x1 + x, z0: b.z0 + z, z1: b.z1 + z, y0: b.y0, y1: b.y1 });
  const hits = (a, b, m = 0.01) => a.x0 < b.x1 - m && a.x1 > b.x0 + m && a.z0 < b.z1 - m && a.z1 > b.z0 + m && a.y0 < b.y1 - m && a.y1 > b.y0 + m;
  function fixed(tier) { // what furniture can't go through: windows, the radiator, the way in, De Kluis
    const r = rooms[tier], W = r.W, D = r.D, o = [], nW = tier === 0 ? 1 : tier === 1 ? 2 : tier === 2 ? 3 : 4;
    for (let k = 0; k < nW; k++) { const wx = (k - (nW - 1) / 2) * (W / nW) + (tier === 0 ? 0.8 : 0); o.push({ x0: wx - 0.6, x1: wx + 0.6, z0: -D / 2, z1: -D / 2 + 0.14, y0: 0.95, y1: 2.4, win: 1 }); }
    if (tier === 0) { o.push({ x0: 0.3, x1: 1.3, z0: -D / 2, z1: -D / 2 + 0.16, y0: 0, y1: 0.78 }); o.push({ x0: -W / 2, x1: -W / 2 + 1.0, z0: HOK_DOOR - 0.65, z1: D / 2, y0: 0, y1: 2.3 }); }
    else { const dx = r.door.x - r.ox; o.push({ x0: dx - 0.75, x1: dx + 0.75, z0: D / 2 - 1.5, z1: D / 2, y0: 0, y1: 2.3 }); }
    const kl = KLUIS[tier]; if (kl) o.push({ x0: kl[0] - 0.4, x1: kl[0] + 0.4, z0: kl[1] - 0.7, z1: kl[1] + 0.7, y0: 0, y1: 2.2 });
    return o;
  }
  const kindOf = (key, fp) => (key === 'rug' ? 'rug' : fp ? 'floor' : 'wall');
  // a wall piece hangs on the back, left or right wall (the front is the cut-away side): its turn follows the wall
  const WALLS = [{ rot: 0 }, { rot: Math.PI / 2 }, { rot: -Math.PI / 2 }];
  function onWall(pc, r, x, z, wi) { // snap a wall piece at (x, z) onto wall wi: back against it, centred on x/z along it
    const w = WALLS[wi], b = turnBox(pc.lb, w.rot);
    if (wi === 0) { const px = Math.max(-r.W / 2 - b.x0 + 0.02, Math.min(r.W / 2 - b.x1 - 0.02, x)); return [px, -r.D / 2 + 0.005 - b.z0, w.rot]; }
    const pz = Math.max(-r.D / 2 - b.z0 + 0.02, Math.min(r.D / 2 - b.z1 - 0.3, z));
    return wi === 1 ? [(r.lw != null ? r.lw : -r.W / 2) + 0.005 - b.x0, pz, w.rot] : [r.W / 2 - 0.005 - b.x1, pz, w.rot]; // (Het Hok's left wall is the shed's, papered a little further out: r.lw)
  }
  const wallOf = (rot) => { const i = WALLS.findIndex((w) => Math.cos(w.rot - rot) > 0.9); return i < 0 ? 0 : i; };
  const nearWall = (r, x, z) => { const d = [Math.abs(z + r.D / 2), Math.abs(x + r.W / 2), Math.abs(x - r.W / 2)]; return d.indexOf(Math.min(...d)); };
  function clampIn(pc, r, x, z, rot) { const b = turnBox(pc.lb, rot); return [Math.max(-r.W / 2 - b.x0 + 0.02, Math.min(r.W / 2 - b.x1 - 0.02, x)), Math.max(-r.D / 2 - b.z0 + 0.02, Math.min(r.D / 2 - b.z1 - 0.05, z))]; }
  function fits(tier, key, x, z, rot, me) { // free spot? (rugs lie under everything)
    const r = rooms[tier], pc = r.pieces[key]; if (!pc || pc.kind === 'rug') return true;
    const a = at(turnBox(pc.lb, rot), x, z);
    if (a.x0 < (r.lw != null ? r.lw : -r.W / 2) - 0.03 || a.x1 > r.W / 2 + 0.03 || a.z0 < -r.D / 2 - 0.03 || a.z1 > r.D / 2 + 0.03) return false;
    for (const f of r.fixed) if (!(f.win && key === 'plants') && hits(a, f)) return false;
    for (const [k, q] of Object.entries(r.pieces)) if (k !== key && q.kind !== 'rug' && q.placed && hits(a, q.box)) return false;
    if (me && pc.fp) { const px = me.x - r.ox, pz = me.z - r.oz, cx = Math.max(a.x0, Math.min(a.x1, px)), cz = Math.max(a.z0, Math.min(a.z1, pz)); if (Math.hypot(px - cx, pz - cz) < 0.3) return false; } // not on Eddy's feet
    return true;
  }
  function freeSpot(tier, key, x0, z0, rot0) { // the nearest spot where a new piece fits
    const r = rooms[tier], pc = r.pieces[key], c = [];
    if (pc.kind === 'wall') { for (let wi = 0; wi < 3; wi++) for (let t = -(wi ? r.D : r.W) / 2; t <= (wi ? r.D : r.W) / 2; t += 0.2) c.push(onWall(pc, r, t, t, wi)); }
    else for (const rot of [rot0, rot0 + Math.PI / 2, rot0 + Math.PI, rot0 - Math.PI / 2]) for (let x = -r.W / 2; x <= r.W / 2; x += 0.25) for (let z = -r.D / 2; z <= r.D / 2; z += 0.25) { const [cx, cz] = clampIn(pc, r, x, z, rot); c.push([cx, cz, rot]); }
    c.sort((a, b) => Math.hypot(a[0] - x0, a[1] - z0) + (a[2] === rot0 ? 0 : 0.6) - Math.hypot(b[0] - x0, b[1] - z0) - (b[2] === rot0 ? 0 : 0.6));
    return c.find((q) => fits(tier, key, q[0], q[1], q[2])) || null;
  }
  const lbOf = (g) => { const b = new THREE.Box3().setFromObject(g); return { x0: b.min.x, x1: b.max.x, z0: b.min.z, z1: b.max.z, y0: Math.max(0, b.min.y), y1: b.max.y }; };
  function setSolid(tier, key) { // the piece's walk-blocking footprint (as before: the size its drawing gives, turned)
    const r = rooms[tier], pc = r.pieces[key]; if (pc.sol) { const i = deps.solids.indexOf(pc.sol); if (i >= 0) deps.solids.splice(i, 1); const j = r.furnSol.indexOf(pc.sol); if (j >= 0) r.furnSol.splice(j, 1); pc.sol = null; }
    const fp = pc.fp; if (!fp) return;
    const [x, z, rot] = pc.at, turned = Math.abs(Math.sin(rot)) > 0.5, w = turned ? fp[1] : fp[0], d = turned ? fp[0] : fp[1];
    pc.sol = solid(r.ox + x - w / 2, r.ox + x + w / 2, r.oz + z - d / 2, r.oz + z + d / 2); if (tier === 0 && ensure().homes.some((i) => i > 0)) pc.sol.off = true; // (Het Hok as storage: hokLook turns them off too) r.furnSol.push(pc.sol);
  }
  function spotsOf(r) { r.spots = Object.values(r.pieces).filter((q) => q.fp && q.placed).map((q) => { const b = q.box; return [(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2, (b.x1 - b.x0) / 2 + 0.25, (b.z1 - b.z0) / 2 + 0.25]; }); }
  function furnish(tier) {
    const r = rooms[tier], e = ensure();
    for (const s of r.furnSol) { const i = deps.solids.indexOf(s); if (i >= 0) deps.solids.splice(i, 1); }
    r.furnSol = []; r.spots = []; r.pieces = {}; r.fixed = fixed(tier);
    while (r.fg.children.length) { const o = r.fg.children.pop(); o.traverse((c) => { if (c.geometry) c.geometry.dispose(); }); }
    const keys = [...BASE.filter((k) => S[k] && S[k][tier]), ...FURN.filter((it) => !it.global && e.furn[tier][it.k] && DRAW[it.k] && S[it.k] && S[it.k][tier]).map((it) => it.k)];
    for (const key of keys) {
      const g = new THREE.Group(), fp = DRAW[key](g, ST(tier)), pc = { key, g, fp: fp || null, kind: kindOf(key, fp), lb: lbOf(g), placed: false };
      r.pieces[key] = pc; r.fg.add(g);
      const saved = e.place[tier] && e.place[tier][key], def = S[key][tier]; let q = slot(key, tier);
      if (pc.kind === 'wall' && !saved) q = onWall(pc, r, def[0], def[1], wallOf(def[2])); // flat against its wall, whatever its drawing's depth
      if (!saved && !fits(tier, key, q[0], q[1], q[2])) { const f = freeSpot(tier, key, q[0], q[1], q[2]); if (f) { q = f; (e.place[tier] || (e.place[tier] = {}))[key] = f.map((v) => Math.round(v * 100) / 100); } } // a new piece where the room is full: the nearest free spot (kept)
      pc.at = q.slice(); pc.box = at(turnBox(pc.lb, q[2]), q[0], q[1]); pc.placed = true;
      g.position.set(q[0], 0, q[1]); g.rotation.y = q[2]; setSolid(tier, key);
    }
    spotsOf(r);
    if (mv && mv.tier === tier) mv.carry = null;
  }
  rooms.forEach((r, i) => furnish(i));

  // ================================================================== going in and out
  let inHome = -1, perkT = 1;
  const hokStorage = () => ensure().homes.some((i) => i > 0); // a real house bought: Het Hok is storage now
  const inHok = (p) => { const r = rooms[0]; return p.x > r.ox - r.W / 2 && p.x < r.ox + r.W / 2 && p.z > r.oz - r.D / 2 && p.z < r.oz + r.D / 2; };
  function hokLook() { // Het Hok: a room, or storage (sacks and pallets) once Eddy has moved out
    const r = rooms[0], st = hokStorage();
    if (st && ensure().home === 0) ensure().home = Math.max(...ensure().homes); // an old save that moved back into Het Hok: it's storage now
    r.fg.visible = !st; r.store.visible = st; for (const s of r.furnSol) s.off = st;
    if (deps.hokDoor) deps.hokDoor(!st);
  }
  const inRoom = (p, r) => p.x > r.ox - r.W / 2 - 0.5 && p.x < r.ox + r.W / 2 + 0.5 && p.z > r.oz - r.D / 2 - 0.5 && p.z < r.oz + r.D / 2 + 0.6;
  function show(tier) {
    rooms.forEach((r, i) => { r.g.visible = i === tier || i === 0; r.light.intensity = i === tier ? 2.4 : 0; });
    rooms[0].hi.visible = rooms[0].roofG.visible = tier !== 0; // walking into Het Hok lifts its roof, like the shed's
    kat.visible = tier >= 0 && !!ensure().glob.kat;
    if (kat.visible) { const r = rooms[tier], sl = slot('rug', tier); kat.position.set(r.ox + sl[0] + 0.6, 0, r.oz + sl[1] - 0.3); kat.userData.wait = 1.5; }
  }
  function enterHome(tier, now = false) { // now: already behind a loading card (the villa, straight off the A9 drive)
    const e = ensure(); if (!e.homes.includes(tier)) return;
    deps.beep(300, 0.08, 'triangle', 0.04);
    (now ? (fn) => fn() : fadeTo)(() => {
      if (e.home !== tier) { e.home = tier; deps.toast('MOVED IN', `${HOMES[tier].name} is home now. You wake up here.`, 3); }
      const r = rooms[tier]; inHome = tier; show(tier);
      player.position.set(r.door.x, 0, r.door.z); player.rotation.y = Math.PI;
      deps.setBounds({ x0: r.ox - r.W / 2 + 0.3, x1: r.ox + r.W / 2 - 0.3, z0: r.oz - r.D / 2 + 0.3, z1: r.oz + r.D / 2 - 0.2 });
      if (tier === VILLA) deps.toast(HOMES[tier].name.toUpperCase(), 'The Oofmobiel in front of your own gate, the A9 humming behind the row. Home.', 2.6);
      else if (tier > 0) deps.toast(HOMES[tier].name.toUpperCase(), 'You park the Oofmobiel round the corner and go up.', 2.2);
      if (deps.snapCam) deps.snapCam(); deps.save();
    });
  }
  function leaveHome() { // from a real house: out of its front door, onto the street (2026-11-30: the homes have street doors again)
    if (inHome <= 0) return;
    if (inHome === VILLA && deps.villaOut) { deps.villaOut(); return; } // the villa: out of the front door onto the drive, into the van (js/main.js)
    const dr = deps.doors[inHome], v = dr && dr.stand ? dr.stand : deps.vanStand ? deps.vanStand() : deps.doors[0].stand; deps.beep(260, 0.08, 'triangle', 0.04);
    fadeTo(() => { inHome = -1; show(-1); deps.setBounds(null); player.position.set(v.x, 0, v.z); player.rotation.y = 0; if (deps.snapCam) deps.snapCam(); });
  }
  const outOfHome = () => { inHome = -1; show(-1); deps.setBounds(null); }; // the villa's way out: main.js puts Eddy in the van on the drive
  const WHERE = ['in the warehouse', 'on the Komijnstraat, above Bakkerij Komijn', 'on the kade in Uitjesbuurt', 'at afrit 3 of the A9, Badkaasdorp'];
  function driveHome(tier) { // the van map's Home button (unused since 2026-11-30: the homes have front doors)
    const e = ensure(); if (!e.homes.includes(tier) || tier === 0) return; e.home = tier; enterHome(tier);
  }
  const vanHomes = () => ensure().homes.filter((i) => i > 0).map((i) => ({ tier: i, name: HOMES[i].name, home: ensure().home === i }));
  // street doors: Het Hok from the warehouse, the other two on the street with a TE KOOP board or a brass name plate
  const plates = deps.doors.map((d, i) => {
    if (!d.facade) return null;
    const g = new THREE.Group(); g.position.set(d.x, 0, d.z); deps.scene.add(g);
    const sale = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.75), lam({ map: signTex([{ t: 'TE KOOP', size: 46 }, { t: fmt(HOMES[i].price), size: 26, color: '#2a1a0e' }], '#f2ead8', '#b83a1e', 256, 148) }));
    sale.position.set(-0.95, 1.7, 0.12); g.add(sale);
    const own = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.22), lam({ map: signTex([{ t: 'E. JR.', size: 40 }], '#d8b040', '#3a2412', 256, 90), emissive: 0x2a1a00 }));
    own.position.set(0.68, 1.45, 0.1); g.add(own);
    { // the door itself, its stoep and a name over it, so it can be found from the street (2026-11-30)
      const leaf = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 2.2), lam({ color: i === 1 ? 0x24543a : 0x1c2a48 })); leaf.position.set(0, 1.1, 0.07); g.add(leaf);
      const fr = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 2.4), lam({ color: 0xf2eee4 })); fr.position.set(0, 1.2, 0.06); g.add(fr);
      const knob = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.09), lam({ color: 0xd8b040 })); knob.position.set(0.38, 1.05, 0.08); g.add(knob);
      const step = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.14, 0.5), lam({ color: 0x8a8278 })); step.position.set(0, 0.07, 0.3); g.add(step);
      const nm = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.42), lam({ map: signTex([{ t: i === 1 ? 'BAKKERIJ KOMIJN · BOVEN' : 'GRACHTENPAND', size: 30 }], '#2a1a10', '#f2e6c8', 384, 84) })); nm.position.set(0, 2.62, 0.08); g.add(nm);
    }
    return { sale, own };
  });
  function refreshPlates() { plates.forEach((p, i) => { if (!p) return; const own = ensure().homes.includes(i); p.sale.visible = !own; p.own.visible = own; }); hokLook(); } // (2026-11-30) street doors again, out in the open world: Komijnstraat and Uitjesbuurt
  refreshPlates();
  deps.doors.forEach((d, i) => addInteract({
    pos: () => new THREE.Vector3(d.stand.x, 0, d.stand.z), r: 1.3, enabled: () => i === 0 && inHome < 0 && hokStorage() && deps.inWarehouse() && !deps.blocked(),
    label: () => `Het Hok · storage now (+80 kg) · home is ${HOMES[ensure().home].name}, ${WHERE[ensure().home]}`,
    act: () => deps.toast('HET HOK', `Sacks to the ceiling: it's storage now. Your home is ${HOMES[ensure().home].name}, ${WHERE[ensure().home]}. Walk or drive there.`, 3.5),
  }));
  deps.doors.forEach((d, i) => { if (!i || !d.facade) return; addInteract({ // the front doors of the two homes
    pos: () => new THREE.Vector3(d.stand.x, 0, d.stand.z), r: 1.4, enabled: () => inHome < 0 && !deps.blocked(),
    label: () => (ensure().homes.includes(i) ? `${HOMES[i].name} · go in` : `${HOMES[i].name} · TE KOOP (${fmt(HOMES[i].price)})`),
    act: () => { if (ensure().homes.includes(i)) enterHome(i); else deps.toast('TE KOOP', `${HOMES[i].name}, ${fmt(HOMES[i].price)}. Buy it on the Kaasdows PC (Woning), then come back with the key.`, 4); },
  }); });
  // inside: the door, the bed, the wardrobe, the catalogue, the radio
  const here = (key) => () => { const r = rooms[inHome], pc = r.pieces[key]; if (pc && pc.box) { const b = pc.box; return new THREE.Vector3(r.ox + (b.x0 + b.x1) / 2, 0, r.oz + (b.z0 + b.z1) / 2); } const sl = slot(key, inHome); return new THREE.Vector3(r.ox + sl[0], 0, r.oz + sl[1]); };
  addInteract({ pos: () => (inHome >= 0 ? new THREE.Vector3(rooms[inHome].door.x, 0, rooms[inHome].door.z + 0.3) : new THREE.Vector3(0, -99, 0)), r: 1.0, enabled: () => inHome > 0, label: () => 'Go outside · back to the Oofmobiel', act: leaveHome });
  // Krant voor het Kaasvolk on the doormat every morning (js/kaasweer.js); Het Hok has no letterbox, the PC has the paper there
  const papers = rooms.map((r, i) => {
    if (!i) return null; const lx = r.door.x - r.ox, lz = r.door.z - r.oz - 0.75;
    box(1.1, 0.025, 0.65, lam({ color: 0x5a3e22 }), lx, 0.012, lz, r.g, false);
    const p = box(0.42, 0.035, 0.3, lam({ color: 0xf2ecdc }), lx + 0.1, 0.04, lz - 0.02, r.g, false); p.rotation.y = 0.35;
    box(0.3, 0.004, 0.06, lam({ color: 0x222222 }), 0, 0.019, -0.09, p, false); return p;
  });
  addInteract({ pos: () => (inHome > 0 ? new THREE.Vector3(rooms[inHome].door.x, 0, rooms[inHome].door.z - 0.8) : new THREE.Vector3(0, -99, 0)), r: 0.9, enabled: () => inHome > 0 && !!deps.paper && deps.paper.ok(),
    label: () => `Krant voor het Kaasvolk · on the mat${deps.paper.unread() ? ' (new)' : ''}`, act: () => deps.paper.open() });
  addInteract({ pos: () => (inHome >= 0 ? here('bed')() : new THREE.Vector3(0, -99, 0)), r: 1.7, enabled: () => inHome >= 0 && !mv, label: () => (deps.endDay && deps.state.step === 'free' ? `Sleep · end day ${econ.ensure().day}` : ensure().mornDay !== econ.ensure().day ? 'Sleep (somebody may knock in the morning)' : 'Take a nap'), act: sleep });
  addInteract({ pos: () => (inHome >= 0 ? here('ward')() : new THREE.Vector3(0, -99, 0)), r: 1.4, enabled: () => inHome >= 0 && !mv, label: () => `Wardrobe · ${OUTFITS[ensure().outfit].name}`, act: wardrobe });
  addInteract({ pos: () => (inHome >= 0 ? here('cat')() : new THREE.Vector3(0, -99, 0)), r: 1.3, enabled: () => inHome >= 0 && !mv, label: () => 'Catalogue & phone · order or move furniture', act: catalogue });
  addInteract({ pos: () => (inHome >= 0 ? here('radio')() : new THREE.Vector3(0, -99, 0)), r: 1.3, enabled: () => inHome >= 0 && !mv && owned('radio', inHome), label: () => `Radio · ${STATIONS[ensure().station].name} · change station`, act: nextStation });

  // ---- using Eddy's things: E next to a piece that has a use
  const TV_LINES = ['Kaasland Journaal: "The Lampas deny everything. Also the sawdust."', 'Koken met Oma Zahra: "Komijn is not a garnish, it is a lifestyle."', 'Weather: rain. Tomorrow: rain. The weekend: you guessed it.', 'Advert: "Frituur Het Gouden Frietje. Now with 10% less grease!"', 'Kaasland Got Talent: a man juggles three wheels of Gouda. The jury cries.', 'Late film: "De Gouden Mix III: Kardemom Rising". You fall asleep at the good part.', 'Police report: "a large man in a blue shirt" seen near a Lampas den. Eddy changes the channel.'];
  const usable = () => {
    if (inHome < 0 || mv) return null; const r = rooms[inHome]; let best = null, bd = 1.6;
    for (const it of FURN) {
      if (!it.use || it.global || !owned(it.k, inHome) || !itemFor(it, inHome)) continue; const pc = r.pieces[it.k]; if (!pc || !pc.box) continue; const sl = [(pc.box.x0 + pc.box.x1) / 2, (pc.box.z0 + pc.box.z1) / 2];
      const d = Math.hypot(r.ox + sl[0] - player.position.x, r.oz + sl[1] - player.position.z); if (d < bd) { bd = d; best = { it, row: itemFor(it, inHome), pos: new THREE.Vector3(r.ox + sl[0], 0, r.oz + sl[1]) }; }
    }
    return best;
  };
  const useLabel = (u) => {
    const e = ensure(), d = today();
    return { eat: e.fedDay === d ? `${u.row[0]} · you ate today (+1 hit on the next raid)` : `${u.row[0]} · eat a shoarma (+1 hit next raid)`, grind: e.grindDay === d ? `${u.row[0]} · you ground a jar today` : `${u.row[0]} · grind a jar (+${25 * (inHome + 1)} rep)`,
      pc: `${u.row[0]} · log in to Kaasdows`, tv: `${u.row[0]} · watch TV`, water: `${u.row[0]} · water the plants`, map: `${u.row[0]} · open the map` }[u.it.use];
  };
  function useItem(u) {
    const e = ensure(), d = today();
    if (u.it.use === 'eat') { if (e.fedDay === d) return deps.toast('VOL', 'One shoarma a day. Freddy Sr. would say two. Mama would say none.', 2.5); e.fedDay = d; deps.beep(520, 0.1, 'triangle', 0.04); deps.toast('LEKKER', 'Shoarma with extra garlic sauce. +1 hit on your next raid.', 3); deps.save(); }
    else if (u.it.use === 'grind') { if (e.grindDay === d) return deps.toast('VIJZEL', 'Your arms say no. Tomorrow.', 2.2); e.grindDay = d; const n = 25 * (inHome + 1); if (econ.addRep) econ.addRep(n); deps.beep(180, 0.25, 'sawtooth', 0.025); deps.toast('VERS GEMALEN', `The whole street smells your blend. +${n} rep.`, 3); deps.save(); }
    else if (u.it.use === 'pc') deps.openPC('sell');
    else if (u.it.use === 'map') deps.openPC('map');
    else if (u.it.use === 'tv') deps.toast('KAASLAND TV', pick(TV_LINES), 4);
    else if (u.it.use === 'water') deps.toast('GIETER', pick(['The plants say thank you. Quietly.', 'One chilli is ripe. You eat it. Your eyes water for ten minutes.', 'Saffie knocks a pot over. You blame the cat. The cat blames you.', 'They grow. Slowly. Like your empire.']), 3);
  }
  addInteract({ pos: () => { const u = usable(); return u ? u.pos : new THREE.Vector3(0, -99, 0); }, r: 1.6, enabled: () => !!usable(), label: () => useLabel(usable()), act: () => { const u = usable(); if (u) useItem(u); } });
  // ================================================================== moving the furniture (2026-12-25, Tristan: "Make that you can move furniture around and stuff")
  // At the desk/catalogue: "Move my furniture around". Walk to a piece, E picks it up, it goes where Eddy walks and faces;
  // R (Q the other way) turns it, E puts it down where it fits (green), Esc puts it back. Wall pieces slide along the walls.
  // The spots are kept per home in state.eddy.place, and "Put it all back" undoes the lot.
  const OFF = new THREE.Vector3(0, -99, 0);
  const ghost = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x5ad06a, transparent: true, opacity: 0.38, depthWrite: false }));
  ghost.rotation.x = -Math.PI / 2; ghost.visible = false; ghost.renderOrder = 2;
  const hud = document.createElement('div'); hud.id = 'inrichten';
  hud.style.cssText = 'position:fixed;left:50%;bottom:calc(64px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:72;display:none;align-items:center;gap:10px;padding:8px 12px;border-radius:14px;background:linear-gradient(180deg,rgba(255,255,255,.88),rgba(236,242,246,.82));border:1px solid rgba(94,156,198,.85);box-shadow:0 4px 18px rgba(0,30,60,.28),inset 0 1px 0 #fff;color:#0d2c46;font:600 14px/1.3 Selawik,"Segoe UI",Arial,sans-serif;max-width:min(94vw,600px);flex-wrap:wrap;justify-content:center';
  hud.innerHTML = '<b style="color:#a85a10;letter-spacing:.06em">INRICHTEN</b><span data-m="tip"></span><button class="b95" data-m="turn">Turn (R)</button><button class="b95" data-m="back">Put back (Esc)</button><button class="b95" data-m="reset">Put it all back</button><button class="b95" data-m="done">Done (Esc)</button>';
  document.body.appendChild(hud);
  const hudTip = hud.querySelector('[data-m="tip"]');
  hud.querySelector('[data-m="turn"]').onclick = () => turnPiece(1);
  hud.querySelector('[data-m="back"]').onclick = () => { if (mv && mv.carry) dropBack(); };
  hud.querySelector('[data-m="reset"]').onclick = () => resetRoom();
  hud.querySelector('[data-m="done"]').onclick = () => stopMove();
  const touchy = () => document.body.classList.contains('touch');
  function hudText() {
    if (!mv) return; const c = mv.carry, r = rooms[mv.tier], pc = c && r.pieces[c.key];
    hudTip.textContent = c ? `${pieceName(c.key, mv.tier)}: walk to where it goes, ${touchy() ? 'ACTIE' : 'E'} puts it down${pc.kind === 'wall' ? ' (it slides along the walls)' : ''}` : `Walk to a piece, ${touchy() ? 'ACTIE' : 'E'} picks it up`;
    hud.querySelector('[data-m="turn"]').style.display = c && pc.kind !== 'wall' ? '' : 'none'; hud.querySelector('[data-m="back"]').style.display = c ? '' : 'none';
    hud.querySelector('[data-m="reset"]').style.display = c ? 'none' : '';
    const small = touchy() && innerHeight < 560; hud.style.font = small ? '600 12px/1.2 Selawik,"Segoe UI",Arial,sans-serif' : '600 14px/1.3 Selawik,"Segoe UI",Arial,sans-serif'; hud.style.padding = small ? '4px 8px' : '8px 12px'; hud.style.gap = small ? '6px' : '10px'; hud.style.flexWrap = small ? 'nowrap' : 'wrap'; hudTip.style.display = small ? 'none' : ''; // a phone on its side: one slim row of buttons, the prompt on ACTIE says the rest hud.querySelector('[data-m="done"]').textContent = touchy() ? 'Done' : 'Done (Esc)';
    hud.querySelector('[data-m="turn"]').textContent = touchy() ? 'Turn' : 'Turn (R)'; hud.querySelector('[data-m="back"]').textContent = touchy() ? 'Put back' : 'Put back (Esc)'; hud.querySelector('[data-m="done"]').textContent = touchy() ? 'Done' : 'Done (Esc)';
  }
  function catalogue() {
    deps.choice('Eddy Jr.', 'The furniture catalogue and the phone. Order something new, or shove the old stuff around?', ['Order furniture (Kaasdows)', 'Move my furniture around', 'Never mind'], (i) => { if (i === 0) deps.openPC('woning'); else if (i === 1) startMove(); });
  }
  function startMove() {
    if (inHome < 0 || mv) return;
    mv = { tier: inHome, carry: null }; rooms[inHome].g.add(ghost); hud.style.display = 'flex'; hudText();
    deps.beep(520, 0.06, 'triangle', 0.04);
  }
  function stopMove() {
    if (!mv) return; if (mv.carry) dropBack();
    mv = null; ghost.visible = false; if (ghost.parent) ghost.parent.remove(ghost); hud.style.display = 'none'; deps.save();
  }
  function nearestPiece() {
    if (!mv || mv.carry) return null; const r = rooms[mv.tier], px = player.position.x - r.ox, pz = player.position.z - r.oz, fx = Math.sin(player.rotation.y), fz = Math.cos(player.rotation.y);
    let best = null, bs = 1e9;
    for (const pc of Object.values(r.pieces)) {
      const b = pc.box; if (!b) continue; const cx = Math.max(b.x0, Math.min(b.x1, px)), cz = Math.max(b.z0, Math.min(b.z1, pz)), d = Math.hypot(cx - px, cz - pz);
      if (d > 1.1) continue; const mx = (b.x0 + b.x1) / 2 - px, mz = (b.z0 + b.z1) / 2 - pz, ml = Math.hypot(mx, mz) || 1;
      const sc = d - (mx * fx + mz * fz) / ml * 0.35 + (pc.kind === 'rug' ? 0.6 : 0); // the one Eddy faces; a rug under his feet gives way
      if (sc < bs) { bs = sc; best = pc; }
    }
    return best;
  }
  function pickUp(pc) {
    mv.carry = { key: pc.key, rot: pc.at[2], from: pc.at.slice(), q: pc.at.slice(), ok: true };
    if (pc.sol) pc.sol.off = true; deps.beep(380, 0.06, 'triangle', 0.04); hudText();
  }
  function settle(pc, q) { const r = rooms[mv.tier]; pc.at = q.slice(); pc.box = at(turnBox(pc.lb, q[2]), q[0], q[1]); pc.g.position.set(q[0], 0, q[1]); pc.g.rotation.y = q[2]; setSolid(mv.tier, pc.key); spotsOf(r); }
  function dropBack() { const c = mv.carry, pc = rooms[mv.tier].pieces[c.key]; mv.carry = null; ghost.visible = false; if (pc) settle(pc, c.from); hudText(); }
  function putDown() {
    const c = mv.carry, r = rooms[mv.tier], pc = r.pieces[c.key]; if (!pc) { mv.carry = null; return; }
    if (!c.ok) { deps.beep(160, 0.12, 'square', 0.03); deps.toast('PAST NIET', `The ${pieceName(c.key, mv.tier).toLowerCase()} doesn't fit there: it bumps into something.`, 2); return; }
    const q = c.q.map((v) => Math.round(v * 100) / 100), e = ensure(); (e.place[mv.tier] || (e.place[mv.tier] = {}))[c.key] = q;
    mv.carry = null; ghost.visible = false; settle(pc, q); deps.beep(300, 0.08, 'triangle', 0.05); hudText(); deps.save();
  }
  function turnPiece(dir) {
    if (!mv) return; const c = mv.carry; if (!c) { deps.toast('INRICHTEN', 'Pick something up first.', 1.4); return; }
    if (rooms[mv.tier].pieces[c.key].kind === 'wall') return; c.rot = ((c.rot + dir * Math.PI / 2) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2); deps.beep(640, 0.04, 'triangle', 0.03);
  }
  function resetRoom() {
    if (!mv) return; const t = mv.tier; mv.carry = null; delete ensure().place[t]; ghost.visible = false; furnish(t); rooms[t].g.add(ghost); hudText();
    deps.toast('INRICHTEN', 'Everything back where it stood.', 1.8); deps.save();
  }
  let hudT = 0;
  function mvUpdate(dt = 0) {
    if (!mv) return;
    if ((hudT -= dt) <= 0) { hudT = 0.5; hudText(); } // the labels follow keyboard / touch as the player switches
    if (inHome !== mv.tier) { stopMove(); return; }
    const c = mv.carry; if (!c) { ghost.visible = false; return; }
    const r = rooms[mv.tier], pc = r.pieces[c.key]; if (!pc) { mv.carry = null; return; }
    const fx = Math.sin(player.rotation.y), fz = Math.cos(player.rotation.y), px = player.position.x - r.ox, pz = player.position.z - r.oz;
    let q;
    if (pc.kind === 'wall') { const ax = px + fx * 0.9, az = pz + fz * 0.9; q = onWall(pc, r, ax, az, nearWall(r, ax, az)); }
    else { const b = turnBox(pc.lb, c.rot), reach = 0.4 + Math.abs(fx) * (b.x1 - b.x0) / 2 + Math.abs(fz) * (b.z1 - b.z0) / 2;
      const [x, z] = clampIn(pc, r, Math.round((px + fx * reach) * 10) / 10, Math.round((pz + fz * reach) * 10) / 10, c.rot); q = [x, z, c.rot]; }
    c.q = q; c.ok = fits(mv.tier, c.key, q[0], q[1], q[2], player.position);
    pc.g.position.set(q[0], pc.kind === 'wall' ? 0.03 : 0.08, q[1]); pc.g.rotation.y = q[2];
    const bb = at(turnBox(pc.lb, q[2]), q[0], q[1]); ghost.visible = true; ghost.position.set((bb.x0 + bb.x1) / 2, 0.035, (bb.z0 + bb.z1) / 2); ghost.scale.set(Math.max(0.2, bb.x1 - bb.x0), Math.max(0.2, bb.z1 - bb.z0), 1);
    ghost.material.color.setHex(c.ok ? 0x5ad06a : 0xe0503a);
  }
  addInteract({ pos: () => { if (!mv) return OFF; if (mv.carry) return player.position.clone(); const pc = nearestPiece(); if (!pc) return OFF; const r = rooms[mv.tier], b = pc.box; return new THREE.Vector3(r.ox + (b.x0 + b.x1) / 2, 0, r.oz + (b.z0 + b.z1) / 2); },
    r: 2.4, enabled: () => !!mv && !deps.busy() && (!!mv.carry || !!nearestPiece()),
    label: () => { if (mv.carry) return mv.carry.ok ? `Put down · ${pieceName(mv.carry.key, mv.tier)}` : `${pieceName(mv.carry.key, mv.tier)} · doesn't fit here`; const pc = nearestPiece(); return pc ? `Pick up · ${pieceName(pc.key, mv.tier)}` : ''; },
    act: () => { if (!mv) return; if (mv.carry) putDown(); else { const pc = nearestPiece(); if (pc) pickUp(pc); } } });
  addEventListener('keydown', (ev) => {
    if (!mv || deps.busy()) return;
    if (ev.code === 'KeyR' || ev.code === 'KeyQ') { turnPiece(ev.code === 'KeyR' ? 1 : -1); ev.preventDefault(); }
    else if (ev.code === 'Escape') { ev.preventDefault(); ev.stopImmediatePropagation(); if (mv.carry) dropBack(); else stopMove(); }
  }, true);
  function nextStation() {
    const e = ensure(); e.station = (e.station + 1) % STATIONS.length; applyStation(); deps.beep(900, 0.04, 'square', 0.03);
    deps.toast('ON THE RADIO', STATIONS[e.station].name + (deps.music.on ? '' : ' · (music is off: M)'), 2.2); deps.save();
  }
  const applyStation = () => { const e = ensure(); deps.music.setStation(owned('radio', e.home) || e.station === 0 ? STATIONS[e.station] : STATIONS[0]); };
  function wardrobe() {
    const keys = Object.keys(OUTFITS).filter(outfitOK);
    const acc = deps.accMenu && deps.hasAcc && deps.hasAcc();
    if (keys.length < 2 && !acc) return deps.toast('WARDROBE', 'Just the blue shirt for now. New clothes come with a bigger name (rank), or from De Kaaskorf in Oude Kaaswijk.', 3);
    const opts = keys.slice(0, 10);
    deps.choice('Eddy Jr.', 'What do I wear today?<br><small>' + opts.map((k) => `<b>${OUTFITS[k].name}</b>: ${OUTFITS[k].desc}`).join('<br>') + '</small>', [...opts.map((k) => OUTFITS[k].name + (ensure().outfit === k ? ' (on)' : '')), ...(acc ? ['Glasses, watch, gold...'] : [])], (i) => { if (i < opts.length) wear(opts[i]); else if (acc) deps.accMenu(); });
  }
  function wear(k) {
    if (!outfitOK(k)) return; const e = ensure(); e.outfit = k; applyOutfit(); deps.save();
    deps.toast('NEW LOOK', OUTFITS[k].name, 2);
  }
  function applyOutfit() {
    const o = OUTFITS[ensure().outfit]; if (!deps.repaint) return;
    const gold = !!(deps.chain && deps.chain()), c01 = (c) => [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255];
    if (o.paint && o.paint.suit) { const su = o.paint.suit; // a real jacket over a shirt and tie (De Kaaskorf suits): the Neon Vice suit painter, not the shirt painter
      deps.repaint(player, { tee: 0, jacket: c01(su.jacket), shirt: c01(su.shirt), tie: su.tie != null ? c01(su.tie) : undefined, pants: o.paint.pants.map((v) => v / 255), chain: gold, shirtPaint: false }); return; }
    const sp = o.paint ? { print: undefined, apron: false, sleeves: 'long', belt: [0x5a, 0x30, 0x18], ...o.paint } : {};
    if (gold) sp.chain = true; // a Kaaskorf chain over any shirt
    deps.repaint(player, o.paint ? { shirt: o.paint.shirt.map((v) => v / 255), jacket: o.paint.shirt.map((v) => v / 255), pants: o.paint.pants.map((v) => v / 255), shirtPaint: sp } : gold ? { shirtPaint: { chain: true } } : {});
  }

  // ================================================================== sleeping and the morning visitors (Neon Vice MORNING)
  const MORNING = [
    { who: 'Schmatzel', good: 1, msg: "Eddy! I brought leftover shoarma. And this envelope: for the spice you forgot to charge me last week. Don't argue.", fx: () => { deps.addMoney(300 * M); return '+W 3.000'; } }, // payment for spice: x M like all trade money
    { who: 'Cousin Shooki', good: 1, msg: 'Remember the five hundred from 2019? Here. With interest. No interest. Here.', fx: () => { deps.addMoney(500); return '+W 500'; } },
    { who: 'Nabil', good: 1, need: () => !!state.metNabil, msg: 'Card night was good to me, habibi. Your share. Tell nobody.', fx: () => { deps.addMoney(400); return '+W 400'; } },
    { who: 'A crate on the doorstep', good: 1, msg: 'No note. A crate of Lampas spice, "slightly borrowed". Somebody likes you.', fx: () => { state.loot = (state.loot || 0) + 1; return '+1 crate of Lampas spice (sell it on Kaasplaats)'; } },
    { who: 'A note under the door', good: 1, msg: () => `In pencil, no name. "${econ.rumour ? econ.rumour() : 'Nothing. Tomorrow is a quiet day on the market'}."`, fx: () => 'A free rumour from the Fluisteraar' },
    { who: 'Ome Joop', good: 1, need: () => comfort() >= 3, msg: 'He brought appeltaart and looked at your place for a long time. "Your dad would like this. The rug, not the cat."', fx: () => { econ.addRep && econ.addRep(25); return '+25 rep'; } },
    { who: 'Saffie the cat', good: 1, need: () => !!ensure().glob.kat, msg: 'Saffie drags a soggy W 50 note out from under the sacks. And another. Whose? Who cares. Good cat.', fx: () => { deps.addMoney(150); return '+W 150'; } },
    { who: 'The neighbour downstairs', home: 1, msg: 'Knock knock. "The ceiling shakes when you walk. Rent goes up. Today."', fx: () => { deps.addMoney(-250); return '-W 250'; } },
    { who: 'Vereniging van Eigenaren', home: 2, msg: 'A letter: "The hoisting beam needs varnish. Your share is attached." It is attached.', fx: () => { deps.addMoney(-400); return '-W 400'; } },
    { who: 'Van der Belasting', need: () => owned('radio'), msg: 'A blue envelope. "Radio licence, unpaid since 1987." Dad again.', fx: () => { deps.addMoney(-200); return '-W 200'; } },
    { who: 'Rijkswaterstaat', home: 3, msg: 'A letter: "Groot onderhoud A9, afrit 3 closed for two nights." You hear the drills at 03:00. Every hour.', fx: () => 'Nothing. Earplugs are W 4 at the Kaasolie.' },
    { who: 'The neighbour with the Labrador', home: 3, msg: '"Your van leaks diesel on the drive. Also: welcome to Badkaasdorp! Barbecue on Saturday?" She brings a cake.', fx: () => { if (econ.addRep) econ.addRep(40); return '+40 rep'; } },
    { who: 'A seagull', home: 0, msg: 'It came in through the roof and ate your bread. Then it looked at you. You looked away first.', fx: () => 'Nothing. You lost to a seagull.' },
  ];
  function sleep() {
    const e = ensure(); let day = econ.ensure().day; deps.beep(220, 0.3, 'sine', 0.04);
    fadeTo(() => {
      if (deps.endDay && deps.state.step === 'free') { if (!deps.endDay()) return; day = econ.ensure().day; } // sleeping ends the market day (js/economy.js day plan); not tired yet: back up
      if (e.mornDay === day) { deps.toast('ZZZ...', 'A good nap. Nothing happens. Bliss.', 2.2); return; }
      e.mornDay = day;
      const c = comfort(), pool = MORNING.filter((m) => (!m.need || m.need()) && (m.home === undefined || m.home === e.home));
      const w = pool.map((m) => (m.good ? 1 + c * 0.15 : 1)), tot = w.reduce((a, b) => a + b, 0); let r = Math.random() * tot, ev = pool[0];
      for (let i = 0; i < pool.length; i++) { r -= w[i]; if (r <= 0) { ev = pool[i]; break; } }
      const msg = typeof ev.msg === 'function' ? ev.msg() : ev.msg;
      setTimeout(() => deps.dialogue([['Eddy Jr.', '*yawn* ...who knocks at this hour?'], [ev.who, msg]], () => { const fx = ev.fx(); deps.toast('GOEDEMORGEN', fx, 3.2); deps.save(); }), 300);
    });
  }

  // ================================================================== knacks: one pick of three at every reputation milestone
  let picking = false;
  function offerKnack() {
    const e = ensure(), opts = Object.keys(PERKS).filter((k) => (e.perks[k] || 0) < PERKS[k].max).sort(() => Math.random() - 0.5).slice(0, 3);
    if (!opts.length) { e.perks._done = (e.perks._done || 0); return; }
    picking = true;
    const ro = ['', 'I', 'II', 'III'], n = backlog();
    deps.choice('Eddy Jr.', `People in Kaasland know my name now (${econ.ensure().rep} rep). ${n > 1 ? `I'm getting good at things: <b>${n} knacks</b> to pick, one a day. Here is today's. It stays for good.` : "I'm getting good at something. Pick a knack, it stays for good."}<br><small>${opts.map((k) => `<b>${PERKS[k].name} ${ro[(e.perks[k] || 0) + 1]}</b>: ${PERKS[k].desc}`).join('<br>')}</small>`,
      opts.map((k) => `${PERKS[k].name} ${ro[(e.perks[k] || 0) + 1]}`), (i) => {
        picking = false; const k = opts[i]; e.perks[k] = (e.perks[k] || 0) + 1; e.knackN = pickedToday() + 1; e.knackDay = today(); deps.beep(880, 0.08, 'triangle', 0.05);
        deps.toast('NEW KNACK', `${PERKS[k].name}: ${PERKS[k].desc}`, 3); deps.save();
      });
  }

  // ================================================================== per frame
  // De Kluis stands in the room Eddy lives in: Het Hok at first, his house after the move (Tristan 2026-11-23)
  let kluisIn = -1;
  function update(dt) {
    mvUpdate(dt);
    if (inHome > 0 && papers[inHome]) papers[inHome].visible = !!deps.paper && deps.paper.ok() && deps.paper.unread(); // read papers go in the recycling
    if (deps.placeKluis && kluisIn !== ensure().home) { kluisIn = ensure().home; const r = rooms[kluisIn], k = KLUIS[kluisIn]; deps.placeKluis(r.ox + k[0], r.oz + k[1]); }
    if (inHome === 0 && !inHok(player.position)) { inHome = -1; show(-1); } // walked out of Het Hok (or a mission took Eddy away)
    else if (inHome > 0 && !inRoom(player.position, rooms[inHome])) { inHome = -1; show(-1); } // a mission or drive took Eddy away
    if (inHome < 0 && !hokStorage() && inHok(player.position) && !deps.blocked()) { inHome = 0; show(0); }
    if (inHome >= 0 && kat.visible) { // Saffie wanders between the furniture
      const r = rooms[inHome], u = kat.userData; u.wait -= dt;
      if (u.wait <= 0) {
        const dx = u.tx - kat.position.x, dz = u.tz - kat.position.z, d = Math.hypot(dx, dz);
        if (d < 0.08) {
          u.wait = 1.5 + Math.random() * 4;
          for (let k = 0; k < 8; k++) { const tx = r.ox + (Math.random() - 0.5) * (r.W - 1.2), tz = r.oz + (Math.random() - 0.5) * (r.D - 1.2); if (!r.spots.some(([sx, sz, hw, hd]) => Math.abs(tx - r.ox - sx) < hw && Math.abs(tz - r.oz - sz) < hd)) { u.tx = tx; u.tz = tz; break; } }
        } else { const st = Math.min(d, 0.7 * dt); kat.position.x += dx / d * st; kat.position.z += dz / d * st; kat.rotation.y = Math.atan2(dx, dz) - Math.PI / 2; u.phase += dt * 10; kat.position.y = Math.abs(Math.sin(u.phase)) * 0.02; }
      }
    }
    if (inHome >= 0) rooms[inHome].fg.traverse((o) => { if (o.userData.spin) o.rotation.y += dt * 1.5; else if (o.userData.spinX) o.rotation.x += dt * 0.8; });
    if ((perkT -= dt) <= 0) { perkT = 1; if (!picking && pending() > 0 && !deps.busy() && (!deps.calm || deps.calm())) offerKnack(); }
  }

  // ================================================================== Kaasdows: the Woning tab
  function buyWhy(i) {
    const h = HOMES[i]; if (h.rank && rank() < h.rank) return `Needs rank ${RANK_NAMES[h.rank]}.`;
    if (h.needs && !state[h.needs]) return 'Take all of Kipkruidenkwartier first.';
    return null;
  }
  function buyHome(i, el) {
    const e = ensure(), h = HOMES[i]; if (e.homes.includes(i)) return null;
    const why = buyWhy(i); if (why) return why;
    if (state.money < h.price) return `Not enough Wilders (${fmt(h.price)}).`;
    const first = !hokStorage();
    deps.addMoney(-h.price, el); e.homes.push(i); e.home = i; refreshPlates(); deps.save();
    deps.toast('SOLD', i === VILLA ? `${h.name} is yours, ${WHERE[i]}. Drive there: the <b>A10</b> to Knooppunt De Nieuwe Kaas, the <b>A4</b>, then the <b>A9</b>. Take afrit 3 and you are on your own drive.${first ? ' Het Hok becomes storage: +80 kg.' : ''}` : `${h.name} is yours, ${WHERE[i]}. Walk or drive there and go in by the front door.${first ? ' Het Hok becomes storage: +80 kg.' : ''}`, 6); return null;
  }
  function buyFurn(k, el) {
    const e = ensure(), it = FURN.find((f) => f.k === k), tier = e.home, row = it && itemFor(it, tier);
    if (!row || owned(k, tier)) return null;
    if (state.money < row[1]) return `Not enough Wilders (${fmt(row[1])}).`;
    deps.addMoney(-row[1], el); if (it.global) e.glob[k] = 1; else e.furn[tier][k] = 1;
    furnish(tier); if (inHome === tier) show(tier); if (k === 'radio') applyStation(); deps.save();
    deps.toast('DELIVERED', `${row[0]}, to ${HOMES[tier].name}.`, 2.5); return null;
  }
  function html() {
    const e = ensure(), tier = e.home, ro = ['', 'I', 'II', 'III'];
    let h = `<div class="well" style="margin-bottom:8px"><b>Woning · Eddy's homes</b><br>You live in <b>${HOMES[tier].name}</b>. Furniture stands in the home you buy it for, and most of it gives a small knack while you live there. Sleep in your bed: somebody may knock in the morning. To move your furniture around, press E at the desk (catalogue) at home.</div>`;
    h += '<table class="list"><tr><th>Home</th><th></th></tr>';
    HOMES.forEach((x, i) => {
      const mine = e.homes.includes(i), why = buyWhy(i);
      h += `<tr><td><b>${x.name}</b>${i === tier ? ' <small>(home)</small>' : ''}<br><small>${x.desc}</small></td><td>${mine ? (i === tier ? 'Living here' : i === 0 && hokStorage() ? '<small>Storage now</small>' : `<button class="b95" data-wo="move:${i}">Move back in</button>`) : why ? `<small>${why}</small>` : `<button class="b95" data-wo="home:${i}" data-need="${x.price}"${state.money < x.price ? ' disabled' : ''}>Buy (${fmt(x.price)})</button>`}</td></tr>`;
    });
    h += `</table><div class="well" style="margin-top:8px"><b>Inrichting · ${HOMES[tier].name}</b> · comfort ${comfort()}</div><table class="list"><tr><th>Piece</th><th>Gives</th><th></th></tr>`;
    for (const it of FURN) {
      const row = itemFor(it, tier); if (!row) continue; const own = owned(it.k, tier);
      h += `<tr><td><b>${row[0]}</b><br><small>${row[2]}</small></td><td><small>${it.perk ? PERKS[it.perk].name + ': ' + PERKS[it.perk].desc : it.k === 'trophies' ? `Comfort +1 per boss trophy (${trophies().length} now)` : 'Comfort +' + comfortOf(it, tier)}${it.use ? '<br>Use it at home (E)' : ''}</small></td><td>${own ? 'Installed' : `<button class="b95" data-wo="furn:${it.k}" data-need="${row[1]}"${state.money < row[1] ? ' disabled' : ''}>Buy (${fmt(row[1])})</button>`}</td></tr>`;
    }
    const lv = knackLevel(), taken = knacksTaken(), rep = econ.ensure().rep || 0;
    const knacks = Object.keys(PERKS).filter((k) => e.perks[k]).map((k) => `${PERKS[k].name} ${ro[e.perks[k]]}`).join(' · ') || 'none yet';
    h += `</table><div class="well" style="margin-top:8px"><b>Eddy</b><br>Knacks: <b>${knacks}</b><br><small>${taken < lv ? (held() ? `${lv - taken > 1 ? `${lv - taken} new knacks are` : 'A new knack is'} waiting: you pick from day 8, after your first week, one a day.` : pending() ? (lv - taken > 1 ? `${lv - taken} new knacks are waiting, one a day: close the Kaasdows to pick today's.` : 'A new knack is waiting: close the Kaasdows to pick it.') : `${lv - taken > 1 ? `${lv - taken} knacks are` : 'A knack is'} still waiting: the next one tomorrow.`) : `Next knack at ${repFor(lv + 1)} rep (now ${rep}).`}</small><br>`;
    h += 'Total from knacks, outfit and furniture: ' + Object.keys(PERKS).map((k) => [k, perk(k)]).filter(([, n]) => n).map(([k, n]) => `${PERKS[k].name} ${n}`).join(' · ') + '<br>';
    h += `Kruidenblikken found: <b>${Object.keys(state.tins).length}</b> <small>(one hidden in every raid level, worth W 4.000 each)</small></div>`;
    h += '<table class="list" style="margin-top:6px"><tr><th>Outfit</th><th></th></tr>';
    for (const [k, o] of Object.entries(OUTFITS)) {
      if (o.shop && !outfitOK(k)) continue; // (De Kaaskorf clothes show up once bought)
      const ok = outfitOK(k), why = o.act ? 'After the Lampas are finished' : `Rank ${RANK_NAMES[o.rank || 0]}`;
      h += `<tr><td><b>${o.name}</b><br><small>${o.desc}</small></td><td>${e.outfit === k ? 'Wearing it' : ok ? `<button class="b95" data-wo="wear:${k}">Wear</button>` : `<small>${why}</small>`}</td></tr>`;
    }
    return h + '</table>';
  }
  function bind(body, rerender) {
    body.querySelectorAll('[data-wo]').forEach((b) => b.onclick = () => {
      const [act, id] = b.dataset.wo.split(':'); let m = null;
      if (act === 'home') m = buyHome(+id, b); else if (act === 'furn') m = buyFurn(id, b); else if (act === 'wear') wear(id);
      else if (act === 'move') { ensure().home = +id; deps.toast('MOVING', `Back to ${HOMES[+id].name}, ${WHERE[+id]}.`, 2.5); deps.save(); }
      if (m) deps.toast('WONING', m, 2.5); rerender();
    });
  }
  function loaded() { ensure(); rooms.forEach((r, i) => furnish(i)); refreshPlates(); applyOutfit(); applyStation(); }
  const camFocus = (p) => { const r = rooms[inHome]; return new THREE.Vector3(r.ox * 0.55 + p.x * 0.45, 0, (r.oz - 0.6) * 0.55 + p.z * 0.45); };
  const camHeight = () => rooms[Math.max(0, inHome)].D * 1.1 + 4.2; // bigger rooms: the camera goes up a bit
  return { startMove, stopMove, moving: () => mv, VILLA, outOfHome, villaOwned: () => ensure().homes.includes(VILLA), hokStorage, driveHome, vanHomes, camHeight, camFocus, ensure, perk, update, html, bind, loaded, applyOutfit, inside: () => inHome >= 0, home: () => inHome, enterHome, leaveHome, pending, knackLevel, comfort, rooms, sleep, wear, buyHome, buyFurn };
}
