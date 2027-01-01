// De Zaterdagmarkt (2026-12-06, the game-designer pass: "market days and holidays exist only as text").
// Every Zaterdag from 09:00 to 17:00 a street market stands on the quay across the canal from Eddy's (the far side of the
// home street, between the bridges): kaas, haring, tulpen, stroopwafels, groente, stoffen, fietsonderdelen, each kraam
// with its striped awning and a koopman who shouts as Eddy passes.
// One kraam is for hire: the Kraam van Eddy & Zn (W 40 a day, the marktmeester's price). That is the slow-start hustle:
// stand behind it and the buurt comes to buy a pound or a kilo of whatever blend is on the warehouse shelves, at a retail
// price that follows the quality, served one by one with E. No stock, no sale: the customer shrugs and walks on. Every
// few customers the Kipkruidenkade likes Eddy a bit more (js/buurtrep.js). At five the market packs up and the takings
// come in a toast.
// Holidays (js/kaasweer.js) dress the street too:
//   Koningsdag  no stalls but a vrijmarkt: kleedjes with junk all along the quay, orange vlaggetjes over the home street,
//               and Eddy's kraam is free for the day
//   Oudejaarsdag  an oliebollenkraam on the quay all day (a bag for W 4)
//   winter      warm lampjes strung over the home street, lit after dark
// deps: THREE, scene, player, state, kit(), makePerson(look), animate(p, v, dt), say(p, text, col), addInteract, dialogue,
//       choice, toast, beep, busy(), econ, addMoney, rep(d, why), hour(), cal() -> { wd, holi, season }, day(), night() 0..1,
//       FAR { edge, front }, BRIDGES, low, save(), hidden()
import { mk } from './buurtfolk.js';
import { tileMesh } from './tilesplit.js';
import { BLENDS, blendOpenSt } from './economy.js';
import { lightMesh } from './characters.js';

const FINE = 2.5; // metres from Eddy: the stallholder he stands with is drawn on the fine body mesh, the rest of the row on the light one (27 fine ones doubled the quay's triangles on a Saturday)

const V = (o) => mk({ calm: 0.9, ...o });
const STALLS = [
  { id: 'kaas', name: 'Kaas Henk', awn: [0xf2c31a, 0xf4f2ec], goods: 'kaas', shout: ['Proeven! Jong, belegen, oud!', 'Komijnekaas, meneer? Met úw komijn misschien!'], look: V({ skin: 0xf0c8a8, hair: 0xd8b880, hs: 'normal', body: 'big', shirt: 0xf4f2ec, pants: 0x2a3a5a, hat: 'peaked', hatC: 0xf2c31a }) },
  { id: 'vis', name: 'Haring Hans', awn: [0x1f4fa0, 0xf4f2ec], goods: 'vis', shout: ['Hollandse Nieuwe! Bij de staart pakken!', 'Kibbeling, lekkerbekje, haring!'], look: V({ skin: 0xe0b090, hair: 0xb0aaa0, hs: 'buzz', stache: 1, body: 'stocky', shirt: 0xf4f2ec, jacket: 0x1f4fa0, pants: 0x1a2a3a }) },
  { id: 'tulp', name: 'Bloemen Bep', awn: [0xd8202a, 0xf4f2ec], goods: 'tulp', shout: ['Tulpen! Drie bossen voor een tientje!', 'Voor je moeder, jongen. Of voor Pa.'], look: V({ fem: 1, skin: 0xf2d0b8, hair: 0xe8c860, hs: 'big', body: 'stocky', shirt: 0x5a8a5a, pants: 0x3a3a40, skirt: 0x3a3a40 }) },
  { id: 'wafel', name: 'Stroopwafel Stien', awn: [0xc8702a, 0xf4f2ec], goods: 'wafel', shout: ['Verse stroopwafels! Warm!', 'Eentje proeven? Dan koop je er tien.'], look: V({ fem: 1, skin: 0xe8b896, hair: 0x6a3a24, hs: 'long', body: 'slim', shirt: 0xf4f2ec, pants: 0x2a2a30, sleeves: 'short' }) },
  { id: 'groente', name: 'Groenteboer Gijs', awn: [0x2f6a3a, 0xf4f2ec], goods: 'groente', shout: ['Hollandse tomaten! Rood als de Lampas!', 'Uien, prei, spruitjes! Spruitjes!'], look: V({ skin: 0xd8a880, hair: 0x5a3a24, hs: 'normal', stubble: 1, body: 'big', shirt: 0x7a5a3a, jacket: 0x2f6a3a, pants: 0x3a3428 }) },
  { id: 'stof', name: 'Stoffen Sevda', awn: [0x8a3a7a, 0xf4f2ec], goods: 'stof', shout: ['Stof voor gordijnen, voor jurken, voor alles!', 'Drie meter, twee meter, één prijs!'], look: V({ fem: 1, skin: 0xc8946a, hair: 0x1a1210, hs: 'long', body: 'slim', shirt: 0x8a3a7a, pants: 0x2a2a30, hat: 'wrap', hatC: 0x3a5a8a }) },
  { id: 'fiets', name: 'Fietsonderdelen Freek', awn: [0x3a3a3a, 0xf2c31a], goods: 'fiets', shout: ['Bellen, sloten, zadels! Niks gestolen! Bijna niks!', 'Een slot voor je fiets? Twee, als je slim bent.'], look: V({ skin: 0xe8c0a0, hair: 0x3a2a1e, hs: 'buzz', body: 'slim', shirt: 0x2a2a2a, jacket: 0x5a5a5a, pants: 0x3a3a40, hat: 'beanie', hatC: 0xf2c31a }) },
];
const BUYERS = [
  V({ fem: 1, skin: 0xf0c8a8, hair: 0x9a8a7a, hs: 'big', glasses: 1, body: 'stocky', shirt: 0x8a5a7a, jacket: 0x5a3a5a, pants: 0x3a3a40, skirt: 0x3a3a40 }),
  V({ skin: 0xc8946a, hair: 0x1a1210, hs: 'buzz', stubble: 1, body: 'slim', shirt: 0xe8e0c8, jacket: 0x2a3a4a, pants: 0x3a3428 }),
  V({ fem: 1, skin: 0xb8845a, hair: 0x1a1210, hs: 'curly', body: 'slim', shirt: 0xe8c040, pants: 0x2a3a5a }),
  V({ skin: 0xf2c4a8, hair: 0xd8d4cc, hs: 'normal', body: 'big', shirt: 0x5a7a9a, jacket: 0x3a4a5a, pants: 0x4a4a4a, hat: 'fedora', hatC: 0x3a3a3a }),
  V({ fem: 1, skin: 0xf2d0b8, hair: 0xc89a5a, hs: 'long', body: 'slim', shirt: 0xd86a3a, pants: 0x2a2a30 }),
];
// what they ask names what they buy (it was drawn apart: "een pond" and then 1 kg, playtest 2026-12-31 #4)
const ASK = {
  0.2: ['Twee ons {b}, alstublieft.', 'Doe maar twee ons {b}. Eerst proeven.'],
  0.5: ['Een pond {b}. Is dat van Freddy\'s recept?', 'Een pondje {b}, jongen.'],
  1: ['Heeft u {b}? Een kilootje.', 'Een kilo {b}. Mijn buurvrouw zegt dat jouw {b} de beste is.'],
  2: ['Twee kilo {b}, we krijgen visite.', 'Doe maar twee kilo {b}. Voor de vriezer.'],
  5: ['Vijf kilo {b}, voor de buurtbarbecue.', 'Vijf kilo {b}. Het is voor de voetbalkantine.'],
  10: ['Tien kilo {b}, voor mijn snackbar in Kaasdorp.', 'Tien kilo {b}. Voor het buurthuis, en een beetje voor mij.'],
  20: ['Twintig kilo {b}! Ik kom er speciaal voor uit de polder.', 'Twintig kilo {b}, voor de bruiloft van mijn dochter.'],
};
// the better known he is, the bigger the orders, per rank from Hulpje to Spice Master: W 50 a customer was nothing by day 34 (#5)
const KG = [[0.2, 0.5, 0.5, 1, 1, 2], [0.5, 1, 1, 2, 2, 5], [1, 2, 2, 5, 5, 10], [2, 5, 5, 10, 10, 20], [5, 5, 10, 10, 20, 20]];
const SHRUG = ['Niks op voorraad? Dan maar naar de Lampas. Grapje.', 'Een kruidenkraam zonder kruiden. Ook mooi.', 'Volgende week dan, jongen.'];
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const fmt = (n) => `W ${Math.round(n).toLocaleString('nl-NL')}`;
const RENT = 40, OPEN = 9, CLOSE = 17;

export function createMarkt(deps) {
  const { THREE, scene, player, state } = deps;
  const F = deps.FAR, ZK = F.edge + 1.25; // the kramen stand along the water, the walkers pass in front of them
  let built = null, mode = '', sayCd = 0, tick = 0, lights = null, flags = null, olie = null;
  const M = () => { const d = deps.day(); if (!state.markt || state.markt.day !== d) state.markt = { day: d, rent: false, sold: 0, kg: 0, n: 0, shut: false }; return state.markt; };
  const XS = (() => { // a row of kramen that steps over the bridges, the lampposts and the trees (a lamp stood through Eddy's awning, playtest 2026-12-31 #3)
    const out = []; let x = -52;
    while (x < 82) {
      const b = deps.BRIDGES.find((q) => x + 1.6 >= q.x0 - 2.5 && x - 1.6 <= q.x1 + 2.5), p = (deps.posts || []).find((q) => Math.abs(q - x) < 1.8);
      if (b) x = b.x1 + 4.15; else if (p !== undefined) x = p + 1.85; else { out.push(+x.toFixed(2)); x += 3.6; }
    }
    return out;
  })(), xs = () => XS;
  const EDDY_X = (() => { const a = xs(); return a.reduce((b, x) => (Math.abs(x - 6) < Math.abs(b - 6) ? x : b), a[0]); })(); // Eddy's kraam: just west of the brick bridge, in sight of the warehouse

  // ---- one kraam: poles, a table, a striped awning and what is for sale
  function kraam(K, x, awn, goods, KA = K) { // KA: the awning in a mesh of its own (Eddy's, see-through while he stands there)
    const z = ZK, W = 3.0, D = 1.6, POLE = 0x8a8a8a;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.box(0.05, 2.25, 0.05, POLE, x + sx * W / 2, 1.12, z + sz * D / 2);
    K.box(W, 0.05, D * 0.8, 0xd8c8a8, x, 0.85, z); K.box(W, 0.7, 0.03, 0xe8e2d0, x, 0.48, z + D * 0.4); // the table and its cloth front
    for (let i = 0; i < 8; i++) KA.box(W / 8, 0.04, D + 0.3, awn[i % 2], x - W / 2 + W / 16 + i * W / 8, 2.28 - 0.12, z - 0.05, 0, -0.14); // the awning, sloping to the front
    for (let i = 0; i < 8; i++) KA.box(W / 8, 0.22, 0.02, awn[i % 2], x - W / 2 + W / 16 + i * W / 8, 2.05, z + D / 2 + 0.17);
    const top = 0.9;
    if (goods === 'kaas') for (let i = 0; i < 6; i++) { K.cyl(0.22, 0.22, 0.12, i % 3 ? 0xf2c31a : 0xe8a020, x - 1.1 + i * 0.44, top + 0.06, z + 0.1, 16); K.cyl(0.18, 0.18, 0.1, 0xf8d040, x - 1.1 + i * 0.44, top + 0.17, z - 0.25, 14); }
    if (goods === 'vis') { for (let i = 0; i < 9; i++) K.box(0.28, 0.05, 0.08, 0xb8c4cc, x - 1.2 + i * 0.3, top + 0.06, z + 0.15 - (i % 3) * 0.12, 0.3); K.box(2.6, 0.06, 0.6, 0xe8eef4, x, top + 0.02, z - 0.2); }
    if (goods === 'tulp') for (let i = 0; i < 10; i++) { const cx = x - 1.25 + i * 0.28, c = [0xd8202a, 0xf2c31a, 0xe8628a, 0xf08a1a, 0xf4f2ec][i % 5]; K.cyl(0.1, 0.08, 0.25, 0x4a4a4a, cx, top + 0.12, z, 8); for (let k = 0; k < 4; k++) K.box(0.07, 0.09, 0.07, c, cx + (k % 2 ? 0.04 : -0.04), top + 0.38 + (k > 1 ? 0.05 : 0), z + (k > 1 ? 0.04 : -0.04)); }
    if (goods === 'wafel') for (let i = 0; i < 5; i++) for (let k = 0; k < 4; k++) K.cyl(0.13, 0.13, 0.02, 0xc8823a, x - 1.0 + i * 0.5, top + 0.02 + k * 0.025, z + 0.05, 14);
    if (goods === 'groente') for (let i = 0; i < 6; i++) { K.box(0.4, 0.14, 0.32, 0x8a6a42, x - 1.1 + i * 0.44, top + 0.07, z + 0.1); for (let k = 0; k < 3; k++) K.box(0.09, 0.09, 0.09, [0xd8202a, 0xe8a020, 0x5a8a3a, 0x8a5a3a, 0xf2c31a, 0x3a6a2a][i], x - 1.2 + i * 0.44 + k * 0.1, top + 0.18, z + 0.1); }
    if (goods === 'stof') for (let i = 0; i < 6; i++) K.cyl(0.08, 0.08, 0.7, [0x8a3a7a, 0x3a5a8a, 0xd8a020, 0x2f6a3a, 0xc8402a, 0xf4f2ec][i], x - 1.1 + i * 0.44, top + 0.08, z, 10, 0, 0, Math.PI / 2);
    if (goods === 'fiets') { for (let i = 0; i < 5; i++) K.cyl(0.18, 0.18, 0.03, 0x1a1a1a, x - 1.0 + i * 0.5, top + 0.2, z - 0.4, 14, Math.PI / 2); for (let i = 0; i < 6; i++) K.box(0.18, 0.08, 0.08, [0xc8c8c8, 0xd8202a, 0xf2c31a][i % 3], x - 1.1 + i * 0.42, top + 0.04, z + 0.2); }
    if (goods === 'eddy') for (let i = 0; i < 5; i++) { const c = [0xc8402a, 0xe8a020, 0x8a5a2a, 0xd86a1a, 0x6a7a3a][i]; K.cyl(0.2, 0.24, 0.22, 0xd8c8a0, x - 1.1 + i * 0.55, top + 0.11, z + 0.05, 12); K.cyl(0.02, 0.19, 0.12, c, x - 1.1 + i * 0.55, top + 0.27, z + 0.05, 12); } // open sacks: paprika, kurkuma, komijn...
    if (goods === 'olie') { K.box(W, 1.2, 0.05, 0xf4f2ec, x, 1.45, z - D / 2); for (let i = 0; i < 12; i++) K.box(0.12, 0.1, 0.12, 0xc8823a, x - 1.0 + (i % 6) * 0.38, top + 0.06 + Math.floor(i / 6) * 0.1, z + 0.1 - Math.floor(i / 6) * 0.15); }
  }
  function signMesh(text, sub, bg, fg, x, y, z, w = 2.6) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, 512, 128); g.fillStyle = fg; g.textAlign = 'center'; g.font = '900 54px Arial'; g.fillText(text, 256, 66); if (sub) { g.font = '700 28px Arial'; g.fillText(sub, 256, 108); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshBasicMaterial({ map: t })); m.position.set(x, y, z); return m;
  }
  function build(kind) {
    const g = new THREE.Group(); scene.add(g); const K = deps.kit(), KA = deps.kit(), people = [];
    const list = xs(), cap = deps.low ? 6 : 99; let n = 0;
    for (const x of list) {
      if (x === EDDY_X) { kraam(K, x, [0xc8402a, 0xf4b81a], 'eddy', KA); continue; }
      if (n >= cap) continue;
      if (kind === 'vrij') { // a kleedje with junk
        const c = [0xe86a1a, 0x3a5a8a, 0xd8202a, 0x2f6a3a][n % 4]; K.box(2.2, 0.02, 1.4, c, x, 0.012, ZK); for (let i = 0; i < 5; i++) K.box(0.25 + (i % 2) * 0.15, 0.12 + (i % 3) * 0.1, 0.25, [0xd8d8d8, 0x8a5a3a, 0x1a1a1a, 0xf2c31a, 0x5a7a9a][(i + n) % 5], x - 0.8 + i * 0.4, 0.08, ZK + (i % 2 ? 0.3 : -0.2));
        people.push({ look: STALLS[n % STALLS.length].look, x: x + 0.9, z: ZK - 0.45, s: STALLS[n % STALLS.length], vrij: true }); n++; continue; }
      const s = STALLS[n % STALLS.length]; kraam(K, x, s.awn, s.goods); people.push({ look: s.look, x, z: ZK - 0.55, s }); n++;
    }
    const m = K.build(); if (m) { m.castShadow = !deps.low; g.add(m); tileMesh(THREE, m, 32); } // (in tiles: the whole quay's stalls were drawn for the one in view)
    const am = KA.build(); if (am) { am.castShadow = !deps.low; am.material = (Array.isArray(am.material) ? am.material : [am.material]).map((q) => q.clone()); if (am.material.length === 1) am.material = am.material[0]; g.add(am); }
    g.add(signMesh('EDDY & ZN', kind === 'vrij' ? 'Koningsdag: gratis kraam' : 'kruiden · te huur ' + fmt(RENT), '#7a1712', '#f4b81a', EDDY_X, 2.0, ZK + 0.98));
    return { g, people, kind, awn: am, see: 1 };
  }
  function awning(dt) { // the camera looks over the water at the back of the stalls: with Eddy at his kraam the awning hid him and his customers
    const a = built.awn; if (!a) return; const to = atStall() ? 0.22 : 1; if (built.see === to) return;
    built.see = Math.abs(to - built.see) < 0.02 ? to : built.see + (to - built.see) * Math.min(1, dt * 7);
    for (const q of Array.isArray(a.material) ? a.material : [a.material]) { const t = built.see < 1; if (q.transparent !== t) { q.transparent = t; q.depthWrite = !t; q.needsUpdate = true; } q.opacity = built.see; }
  }
  // ---- the customers at Eddy's kraam
  const buyers = []; let buyT = 3;
  function buyer() { const free = buyers.find((b) => !b.on); if (free) return free; if (buyers.length >= (deps.low ? 2 : 3)) return null; const p = deps.makePerson(BUYERS[buyers.length % BUYERS.length]); p.visible = false; scene.add(p); const b = { p, on: false }; buyers.push(b); return b; }
  function openBlends() { const e = deps.econ.ensure(); return BLENDS.filter((b) => blendOpenSt(b, state) && b.value); }
  function stockOf(id) { const e = deps.econ.ensure(); return (e.blends[id] && e.blends[id].kg) || 0; }
  function sellTo(b) {
    const e = deps.econ.ensure(), have = e.blends[b.blend.id], m = M();
    if (!have || have.kg < b.kg) { deps.say(b.p, pick(SHRUG), '#c88a2a'); leave(b); deps.toast('NIET OP VOORRAAD', `No ${b.blend.name} on the shelves. Mix it at the table (or the Naknikim do it overnight).`, 3); return; }
    have.kg = +(have.kg - b.kg).toFixed(2); if (have.kg <= 0.001) delete e.blends[b.blend.id];
    deps.addMoney(b.price); m.sold += b.price; m.kg += b.kg; m.n++; deps.beep(880, 0.06, 'triangle', 0.05);
    deps.say(b.p, pick(['Dank je wel, jongen!', 'Ruikt goed!', 'Groeten aan Freddy!', 'Tot volgende week!']), '#5a9a3a');
    if (m.n % 3 === 0 && deps.rep) deps.rep(1, 'sold spice at the Zaterdagmarkt'); deps.save(); leave(b);
  }
  function leave(b) { b.st = 'leave'; b.t = 5; }
  let interactsOn = false;
  function interacts() {
    if (interactsOn) return; interactsOn = true;
    deps.addInteract({ pos: () => new THREE.Vector3(EDDY_X, 0, player.position.z < ZK ? ZK - 0.6 : ZK + 1.35) /* from behind the table too */, r: 1.7, enabled: () => !!(built && built.g.visible && mode && !M().rent && open() && !deps.busy()), label: () => (mode === 'vrij' ? 'Kraam van Eddy & Zn · gratis vandaag' : `Kraam van Eddy & Zn · huren (${fmt(RENT)})`), act: rent });
    deps.addInteract({ pos: () => { const b = buyers.find((q) => q.on && q.st === 'wait'); return b ? b.p.position : new THREE.Vector3(0, -99, 0); }, r: 2.7, /* over the table, the third in the row too */ enabled: () => !!(M().rent && buyers.some((q) => q.on && q.st === 'wait') && atStall() && !deps.busy()),
      label: () => { const b = buyers.find((q) => q.on && q.st === 'wait'); return b ? `Klant · ${b.kg} kg ${b.blend.name} (${fmt(b.price)})` : ''; }, act: () => { const b = buyers.find((q) => q.on && q.st === 'wait'); if (b) sellTo(b); } });
    if (olie) deps.addInteract({ pos: () => new THREE.Vector3(olie.x, 0, ZK + 1.3), r: 1.7, enabled: () => !!(olie.g.visible && !deps.busy()), label: () => 'Oliebollenkraam · een zak (W 4)',
      act: () => { if (state.money < 4) return deps.toast('GEEN GELD', 'Four Wilders, jongen.', 2); deps.addMoney(-4); deps.dialogue([['Oliebollenkraam', pick(['Vier stuks, poedersuiker erop. Niet op je jas morsen.', 'Met krenten of zonder? Met. Altijd met.'])], ['Eddy Jr.', '(Poedersuiker op mijn jas. Natuurlijk.)']]); } });
  }
  const atStall = () => Math.abs(player.position.x - EDDY_X) < 2.4 && player.position.z > ZK - 1.3 && player.position.z < ZK + 2.6; // behind the kraam or just in front of it
  const open = () => { const h = deps.hour(); return h >= OPEN && h < CLOSE; };
  function rent() {
    const m = M();
    if (mode === 'vrij') { m.rent = true; deps.save(); deps.dialogue([['Marktmeester Ria', 'Koningsdag! Kraam is gratis vandaag. Oranje boven, en verkoop wat.']]); return; }
    deps.choice('Marktmeester Ria', `The kraam is ${fmt(RENT)} for the day, till five. Stand behind it and the buurt comes to you: they buy what is on your shelves, paid on the spot. The better they know your name, the bigger the orders.`, [`Huren (${fmt(RENT)})`, 'Nee, dank je'], (i) => {
      if (i !== 0) return; if (state.money < RENT) return deps.toast('GEEN GELD', `The kraam is ${fmt(RENT)}.`, 2);
      deps.addMoney(-RENT); m.rent = true; deps.save(); deps.toast('KRAAM GEHUURD', 'Stand behind the kraam. Customers come by; press E to serve them.', 3.5);
    });
  }
  function stepBuyers(dt) {
    const m = M(), on = m.rent && open() && built && built.g.visible;
    if (on && atStall()) { buyT -= dt; if (buyT <= 0) { buyT = 4 + Math.random() * 6; const b = buyer(); const bs = openBlends(); if (b && bs.length) {
      const st = bs.filter((q) => stockOf(q.id) >= 0.5), bl = st.length && Math.random() < 0.85 ? pick(st) : pick(bs), L = KG[Math.min(KG.length - 1, deps.econ.rank().i | 0)], fit = L.filter((q) => q <= stockOf(bl.id)), kg = pick(fit.length ? fit : L); // nobody asks for more than there is, unless the shelf is empty
      const e = deps.econ.ensure(), q = (e.blends[bl.id] && e.blends[bl.id].q) || 2, price = Math.max(2, Math.round(bl.value * kg * (1.1 + 0.12 * q))); // a retail price: more than the joints pay, and the stars count
      Object.assign(b, { on: true, st: 'come', blend: bl, kg, price, t: 26, slot: buyers.filter((x) => x.on).length - 1 });
      b.p.position.set(EDDY_X + (Math.random() < 0.5 ? -9 : 9), 0, F.lane[1] + 0.3); b.p.visible = true; } } }
    for (const b of buyers) {
      if (!b.on) continue; const p = b.p;
      const tx = b.st === 'leave' ? EDDY_X + (p.position.x < EDDY_X ? -12 : 12) : EDDY_X - 0.6 + (b.slot | 0) * 0.7, tz = b.st === 'leave' ? F.lane[1] : ZK + 1.35 + (b.slot | 0) * 0.15;
      const dx = tx - p.position.x, dz = tz - p.position.z, d = Math.hypot(dx, dz);
      if (d > 0.08) { const v = 1.2, s = Math.min(d, v * dt); p.position.x += dx / d * s; p.position.z += dz / d * s; p.rotation.y = Math.atan2(dx, dz); deps.animate(p, v, dt); }
      else { if (b.st === 'come') { b.st = 'wait'; deps.say(p, pick(ASK[b.kg]).replaceAll('{b}', b.blend.name), '#6a8ab0'); } if (b.st === 'leave') { b.on = false; p.visible = false; continue; } p.rotation.y = Math.PI; deps.animate(p, 0, dt); }
      if (b.st === 'wait') { b.t -= dt; if (b.t <= 0 || !on) { deps.say(p, 'Dan niet.', '#c88a2a'); leave(b); } }
    }
  }
  // ---- holiday dressing over the home street: a line of vlaggetjes or lampjes across the road at a few lamp posts
  function strings(kind) {
    const g = new THREE.Group(); scene.add(g); const K = deps.kit(), bulbs = [];
    for (let x = -46; x < 80; x += 14) { if (deps.BRIDGES.some((b) => Math.abs(x - (b.x0 + b.x1) / 2) < 4)) continue;
      const z0 = -6.4, z1 = 12.5, N = 26;
      for (let i = 0; i <= N; i++) { const t = i / N, z = z0 + (z1 - z0) * t, y = 5.6 - Math.sin(t * Math.PI) * 0.7;
        if (kind === 'vlag') { if (i < N) K.box(0.02, 0.4, 0.42, [0xf08a1a, 0xd8202a, 0xf4f2ec, 0x1f4fa0][i % 4], x + (i % 2 ? 0.12 : -0.12), y - 0.17, z + 0.35, 0, 0, i % 2 ? 0.95 : -0.95); } // blown about by the wind, so they show from above // orange and red-white-blue flags
        else bulbs.push([x, y - 0.05, z]);
        if (i < N) K.box(0.012, 0.012, (z1 - z0) / N + 0.01, 0x2a2a2a, x, y, z + (z1 - z0) / N / 2); }
    }
    const m = K.build(); if (m) { g.add(m); tileMesh(THREE, m, 32); }
    if (bulbs.length) { const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffd890 }), bulbs.length); const o = new THREE.Object3D(); bulbs.forEach(([x, y, z], i) => { o.position.set(x, y, z); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); g.add(im); g.userData.bulbs = im; }
    return g;
  }

  function update(dt) {
    sayCd -= dt; tick -= dt;
    const P = player.position, hide = deps.hidden() || Math.abs(P.x) > 160 || P.z < -80 || P.z > 80;
    if (tick <= 0) { tick = 1;
      const c = deps.cal(), h = deps.hour(), holi = c.holi && c.holi.id;
      const want = holi === 'koning' ? 'vrij' : c.wd === 5 ? 'markt' : '';
      if (want && !built) { built = build(want); interacts(); }
      if (built && built.kind !== want && want) { scene.remove(built.g); for (const v of built.people) if (v.p) v.p.parent && v.p.parent.remove(v.p); built = build(want); }
      mode = want;
      if (built) built.g.visible = !!want && !hide && h >= OPEN - 1 && h < CLOSE + 0.5;
      if (built && built.g.visible) { let n = 0; for (const v of built.people) { if (!v.p && n < 1 && Math.hypot(v.x - P.x, v.z - P.z) < 60) { v.p = deps.makePerson(v.look); v.p.position.set(v.x, 0, v.z); v.p.rotation.y = 0; built.g.add(v.p); lightMesh(v.p, true); n++; } if (v.p) v.p.visible = h >= OPEN && h < CLOSE; } }
      // the takings when the market closes
      const m = M(); if (m.rent && !m.shut && h >= CLOSE) { m.shut = true; deps.save(); deps.toast('DE MARKT IS VOORBIJ', m.n ? `${m.n} customers, ${+m.kg.toFixed(1)} kg, ${fmt(m.sold)} at the kraam today.` : 'Nobody bought anything. Next Saturday: stock up first.', 4.5); }
      // Oudejaarsdag: the oliebollenkraam
      if (holi === 'oudnieuw' && !olie) { const x = xs().filter((q) => q !== EDDY_X)[2]; const g = new THREE.Group(); scene.add(g); const K = deps.kit(); kraam(K, x, [0xf4f2ec, 0xd8202a], 'olie'); const mm = K.build(); if (mm) g.add(mm); g.add(signMesh('OLIEBOLLEN', 'vers gebakken', '#d8202a', '#f4f2ec', x, 2.0, ZK + 0.98)); olie = { g, x }; interactsOn = false; interacts(); }
      if (olie) olie.g.visible = holi === 'oudnieuw' && !hide;
      // strings over the street: orange flags on Koningsdag, lampjes all winter
      const wantS = holi === 'koning' ? 'vlag' : c.season && c.season.id === 'winter' ? 'lamp' : '';
      if (wantS === 'vlag' && !flags) flags = strings('vlag'); if (wantS === 'lamp' && !lights) lights = strings('lamp');
      if (flags) flags.visible = wantS === 'vlag' && !hide; if (lights) { lights.visible = wantS === 'lamp' && !hide; if (lights.userData.bulbs) lights.userData.bulbs.material.color.setScalar(0.35 + 0.65 * deps.night()).multiply(new THREE.Color(0xffd890)); }
    }
    if (built && built.g.visible) {
      for (const v of built.people) if (v.p && v.p.visible && Math.abs(v.x - P.x) < 30) { deps.animate(v.p, 0, dt); const far = Math.hypot(v.x - P.x, v.z - P.z); if (far > FINE + 0.6) lightMesh(v.p, true); else if (far < FINE) lightMesh(v.p, false); if (sayCd <= 0 && Math.hypot(v.x - P.x, v.z - P.z) < 4.5 && !deps.busy()) { sayCd = 8; deps.say(v.p, v.vrij ? pick(['Alles moet weg!', 'Een euro! Nee, twee!', 'Oranje boven!']) : pick(v.s.shout), '#e8862c'); } }
      stepBuyers(dt); awning(dt);
    }
  }
  return { update, get built() { return built; }, get buyers() { return buyers; }, EDDY_X, ZK, M };
}
