// Kaassan Diamonds (2026-12-06, Tristan: "Kaassan HQ, a parody of Gassan Diamonds ... next to the canal"). The old brick diamond
// factory on the Kipkruidenkade, right past the white ophaalbrug: four storeys of dark red brick with cream bands, rows of arched
// windows, a gabled middle bay with the house emblem in a roundel, the old steam chimney behind and a landing stage for the
// rondvaartboten. Only the name and the emblem are ours: "KAASSAN DIAMONDS" on a navy enamel band, and a brilliant whose table is
// cut like a wedge of Gouda.
//
// It is the high-end specialist next to De Kaaskorf (js/kaaskorf.js, glasses, suits, a steel diver and gold chains). Here:
//   De Horlogesalon   seven big watches from houses with silly names (Hutspot, Kaartier, Rolkaas, Oude Mars Pikant, Patat Philippe,
//                     Rijkaard Mild), each with its own case shape: round, square Tenk, the octagonal Koninklijke Eik, a tonneau
//   De Diamantzaal    rings (a signet, a solitaire, the yellow Kaasslijpsel) and iced pendants on the gold chain
//   De Slijperij      behind glass: Moos at his spinning scaife gives the free rondleiding (once a day; the showroom is 5% kinder
//                     for the rest of that day, like the real thing: the tour ends in the shop)
//   De Kaasster       the house diamond, turning on its column in the middle. Not for sale. Probably.
// Pieces go into the same ITEMS and wardrobe as the Kaaskorf ones (state.kaaskorf.owned / wear), so they are worn on Eddy over any
// outfit (watch on the left wrist, ring on the right hand, the pendant on the painted chain) and give their knacks through woning
// perk(). Mevrouw Diamantina buys Kaassan pieces back for 60% (inruilen). Open 09:00 - 17:00, every day.
// state.kaassan = { spent, visits, tour: day, tours, sold }
import { ITEMS, watchKit, ringKit, pendantKit, iceMaterial } from './kaaskorf.js';
import { transit } from './transit.js';
import { mergeStatic } from './richtex.js';
import { mk } from './buurtfolk.js';
import { emblem, watch2D, sparkle } from './kaassanads.js';
import { paintPanel, makeAds, brandFonts, paintFascia } from './kaassancampagne.js';
import { createViewer } from './kaassanview.js';

const fmt = (n) => `W ${Math.round(n).toLocaleString('nl-NL')}`;
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const RANKS = ['Hulpje', 'Mengmeester', 'Kruidenhandelaar', 'Kruidenbaron', 'Spice Master'];
export const OPEN = [9, 17];
export const SPAN = { x0: 60, x1: 90 }; // the stretch of the far row it takes (js/main.js builds no houses there)
const ICE = 0xf4fbff, GOLD = 0xe8c050, STEEL = 0xc8ccd2, PLAT = 0xe4e6ea, YELLOW = 0xfff0a8;
// the stock: slot horloge | ring | ketting, perk keys as in js/woning.js PERKS, rank = minimum rank index
export const KITEMS = [
  { id: 'ks_hutspot', spec: { Case: 'Black ceramic, 44 mm, six titanium screws', Movement: 'Automatic chronograph, 72 h reserve', 'Water resistance': '100 m', Strap: 'Black rubber (it smells of vanilla)' }, talk: ["Ceramic: you cannot scratch it. You could stir a pan of hutspot with it. Please don't.", "The six screws are real titanium. The rubber smells of vanilla. Go on, smell it.", "A chronograph: press here, it runs. Press again, it stops. The footballers use it to time their transfers."], slot: 'horloge', hall: 'w', brand: 'Hutspot', name: 'Hutspot Grote Knal', price: 26000, perk: { adren: 1, fleet: 1 },
    look: { shape: 'round', r: 0.038, cs: 0x1a1a1c, bz: 0x2e2e32, dial: 0x3a3a40, band: 0x141416, hand: 0xd8b040 },
    desc: 'Black ceramic, a rubber strap, six screws in the bezel. Loud, like a scooter in a library. Faster, longer combos.' },
  { id: 'ks_tenk', spec: { Case: '18 kt yellow gold, 33 × 25 mm', Movement: 'Hand-wound, 38 h reserve', Crown: 'Set with a blue sapphire cabochon', Strap: 'Black alligator, gold buckle' }, talk: ["Square since 1917. Some things you do not improve.", "Hand-wound: twenty turns of the crown every morning. A small ritual for a big man.", "The blue stone in the crown is a sapphire. Nobody will notice. You will."], slot: 'horloge', hall: 'w', brand: 'Kaartier', name: 'Kaartier Tenk', price: 34000, perk: { sense: 1, steady: 1 },
    look: { shape: 'square', cs: 0xe0b848, dial: 0xf4efe4, band: 0x1a1210, hand: 0x2a3a8a },
    desc: 'Square, gold, Roman numerals, a blue crown. Worn by princesses, painters and now one spice trader. Guards slower, steadier aim.' },
  { id: 'ks_onderzeeer', spec: { Case: 'Steel, 41 mm, green ceramic bezel', Movement: 'Automatic, 70 h reserve', 'Water resistance': '300 m', Bracelet: 'Steel, with a diving extension' }, talk: ["The bezel turns one way only, so a diver never stays down longer than he planned.", "Waterproof to three hundred metres. The Amstel is three deep. You have some margin.", "Four years on the list elsewhere. For you I found one in the back. Do not ask how."], slot: 'horloge', hall: 'w', brand: 'Rolkaas', name: 'Rolkaas Onderzeeër "Kikker"', price: 48000, perk: { adren: 1, tough: 1 },
    look: { shape: 'round', cs: STEEL, bz: 0x1e7a3a, dial: 0x101012, band: STEEL },
    desc: 'Steel, a black dial and the green bezel collectors call the Kikker. Waiting list: four years. Eddy waited four minutes. +1 hit, longer combos.' },
  { id: 'ks_president', spec: { Case: '18 kt yellow gold, 40 mm, fluted bezel', Movement: 'Automatic, day and date', 'Water resistance': '100 m', Bracelet: 'President, solid gold' }, talk: ["The day of the week, written out in full. For men who no longer need to look at the date.", "Solid gold, the bracelet too: 190 grams. You will feel it at the end of the day, in a good way.", "Presidents wear this one. And the man who sells them their kebab."], slot: 'horloge', hall: 'w', brand: 'Rolkaas', name: 'Rolkaas Dag-Datum President', price: 135000, rank: 2, perk: { shark: 1, steady: 1 },
    look: { shape: 'round', cs: GOLD, bz: 0xf2d070, dial: 0xe8d8a8, band: GOLD, hand: 0x2a2a2a },
    desc: 'Solid gold, a champagne dial, the day of the week spelled out in full. For men who do not have to look at the date. +10% raid pay, steadier.' },
  { id: 'ks_eik', spec: { Case: 'Steel, 41 mm, octagonal bezel, eight screws', Movement: 'Automatic, ultra-thin', Dial: 'Blue tapisserie', Bracelet: 'Integrated steel' }, talk: ["Eight screws, each one turned by hand by Fritz. He is ninety and hums while he works.", "The dial is a tapisserie: a waffle of tiny squares. Under the loupe it looks like a city at night.", "Steel that costs more than gold. That is the joke, and the joke is on everybody else."], slot: 'horloge', hall: 'w', brand: 'Oude Mars Pikant', name: 'Oude Mars Pikant Koninklijke Eik', price: 190000, rank: 2, perk: { steady: 1, fleet: 1, adren: 1 },
    look: { shape: 'oct', cs: STEEL, dial: 0x1c3a6a, band: STEEL },
    desc: 'The octagon with eight screws, a blue waffle dial, steel that costs more than gold. Made in a valley where they also make very good cheese.' },
  { id: 'ks_nautikaas', spec: { Case: 'Steel, 40 mm, porthole shape', Movement: 'Automatic, date', Dial: 'Blue-green, horizontal embossing', Bracelet: 'Steel' }, talk: ["You never actually own a Patat Philippe. You merely fry it for the next generation.", "The case is shaped like the porthole of a ship. Sailing through a sea of mayonnaise, I like to think.", "Those lines on the dial are embossed, not printed. Tilt it. See how the light runs."], slot: 'horloge', hall: 'w', brand: 'Patat Philippe', name: 'Patat Philippe Nautikaas', price: 285000, rank: 3, perk: { shark: 1, sense: 1, adren: 1 },
    look: { shape: 'oct', screws: false, r: 0.037, cs: 0xd0d4da, dial: 0x24506a, band: 0xd0d4da },
    desc: '"You never actually own a Patat Philippe. You merely fry it for the next generation." A porthole case, a blue-green dial. Raid pay, guards slower, combos.' },
  { id: 'ks_rijkaard', spec: { Case: 'Carbon tonneau, 50 × 40 mm, diamond bezel', Movement: 'Skeleton tourbillon', Weight: '30 grams', Strap: 'Red rubber' }, talk: ["Thirty grams. Hold it. You will think you dropped it.", "A skeleton tourbillon: you can watch the heart beat through the front. A racing car with the bonnet off.", "One of six in the world. The others are on tennis courts and yachts. This one would be on the Kipkruidenkade."], slot: 'horloge', hall: 'w', brand: 'Rijkaard Mild', name: 'Rijkaard Mild RM-Kaas 01', price: 1150000, rank: 4, perk: { adren: 1, steady: 1, shark: 1, fleet: 1 },
    look: { shape: 'tonneau', r: 0.036, cs: 0x2a2a2e, dial: 0xb8bcc4, band: 0xc8202a, ice: true },
    desc: 'A skeleton in a carbon tonneau, a red strap, the bezel set with diamonds. Weighs less than a stroopwafel and costs more than Pa\'s house. For a Spice Master only.' },
  { id: 'ks_zegel', spec: { Metal: '18 kt yellow gold, 14 grams', Stone: 'One diamond, 0.10 ct', Engraving: 'E & Zn, by hand', Size: 'Made to fit, while you wait' }, talk: ["A signet ring says who you are before you say it. This one says: Eddy & Zn.", "Your father had one in brass. He used it to seal envelopes. And to win arguments.", "We engrave it while you wait. Moos does the letters; he has very steady hands."], slot: 'ring', hall: 'd', brand: 'Kaassan', name: 'Zegelring "E & Zn"', price: 9500, perk: { tough: 1 },
    look: { metal: GOLD, stone: ICE, ct: 0.1, signet: true },
    desc: 'A heavy gold signet with the firm\'s initials and one small diamond. Pa had one in brass. +1 hit: it is a knuckleduster with manners.' },
  { id: 'ks_solitair', spec: { Metal: 'Platinum', Stone: '1.00 ct round brilliant', Colour: 'E', Clarity: 'VVS1', Cut: 'Excellent, 57 facets, by Moos' }, talk: ["One carat, colour E: as white as they come without a second mortgage.", "Fifty-seven facets, all put on upstairs by Moos, one at a time. Two days of work.", "Is there a lucky lady? No? Then it is for you. That is allowed."], slot: 'ring', hall: 'd', brand: 'Kaassan', name: 'Kaassan Solitair, 1 karaat', price: 38000, perk: { sense: 1, medic: 1 },
    look: { metal: PLAT, stone: ICE, ct: 1 },
    desc: 'One carat, colour E, a platinum band, cut upstairs by Moos. Guards slower, heals sooner. Mevrouw Diamantina asks if there is a lucky lady. There is not.' },
  { id: 'ks_kaasslijpsel', spec: { Metal: '18 kt yellow gold', Stone: '5.02 ct fancy intense yellow', Cut: 'The Kaasslijpsel: 41 facets and one hole', Certificate: 'Kaassan, nr. 3 of 3' }, talk: ["The house cut. Old Kaassan was a cheese trader. He cut his first stone like a wedge of Gouda, as a joke.", "Fancy intense yellow, five carats. In this light it looks like a slice of old Leidse kaas.", "Three were ever cut. One is in a museum, one is on a sultan. This is the third."], slot: 'ring', hall: 'd', brand: 'Kaassan', name: 'De Kaasslijpsel, 5 karaat', price: 420000, rank: 3, perk: { shark: 1, steady: 1, medic: 1 },
    look: { metal: GOLD, stone: YELLOW, ct: 5, wedge: true },
    desc: 'The house cut: a fancy yellow diamond polished into a wedge of Gouda, 41 facets and one hole. Three exist. +10% raid pay, steadier, heals sooner.' },
  { id: 'ks_kaasblok', spec: { Pendant: 'A wedge of cheese, pavé set', Stones: '212 diamonds, 4.8 ct', Chain: '18 kt gold Cuban link, 70 cm', Weight: '96 grams' }, talk: ["Two hundred and twelve diamonds, set by hand. The holes in the cheese are the only places without one.", "You can see it from the other side of the canal. That is rather the point.", "The chain is a Cuban link, as thick as a finger. It closes with a box clasp: nobody pulls this off."], slot: 'ketting', hall: 'd', brand: 'Kaassan', name: 'Iced-out hanger "Gouden Kaasblok"', price: 68000, perk: { shark: 1, adren: 1 },
    look: { pendant: 'wedge', stone: 0xf6c84a, metal: GOLD },
    desc: 'A wedge of cheese paved in 212 small diamonds, on the thick gold schakel. The street sees it from the other side of the canal. Raid pay, combos.' },
  { id: 'ks_tennis', spec: { Metal: '18 kt white gold', Stones: '68 brilliants, 9 ct', Clasp: 'Double safety catch', Length: '42 cm' }, talk: ["It is called a tennis necklace because a tennis player lost hers mid-match. They stopped the game to look for it.", "Sixty-eight stones, each one matched to its neighbours by hand. It took a month.", "Worn over the gold chain it is a lot. That, meneer, is exactly the idea."], slot: 'ketting', hall: 'd', brand: 'Kaassan', name: 'Diamanten tenniscollier, 9 karaat', price: 160000, rank: 2, perk: { shark: 1, sense: 1 },
    look: { pendant: 'tennis', stone: ICE },
    desc: 'A line of brilliants round the neck over the gold chain. Nobody in Kaasland plays tennis in it. Raid pay, guards slower.' },
];
// they live in the Kaaskorf catalogue too, so the wardrobe, the knacks and the worn 3D pieces handle them (no floor: not in its vitrines)
for (const it of KITEMS) if (!ITEMS.some((q) => q.id === it.id)) ITEMS.push({ ...it, shop: 'kaassan' });
const PERK_TXT = { tough: '+1 hit', steady: 'steadier aim', fleet: 'faster', sense: 'guards slower', grip: 'longer reach', shark: '+10% raid pay', adren: 'longer combos', medic: 'heals sooner' };
const BUYBACK = 0.6, TOUR_OFF = 0.05;

// deps: THREE, scene, player, state, kit, lam, canvasTex, signTex, addInteract, dialogue, choice, toast, beep, addMoney, save, makePerson, animate,
//       busy(), away() -> not on the home street, setBounds, bounds, snapCam, hour(), day(), rank(), addRep(n), kadeRep(n, why), kaaskorf(),
//       fadeables, FAR, low
export function createKaassan(deps) {
  const { THREE, scene, player, state } = deps;
  const DBG = (() => { try { return new URLSearchParams(location.search).get('kads') || ''; } catch (e) { return ''; } })(); // test switch: 'noads', 'nospin'
  const S = () => { const s = state.kaassan && typeof state.kaassan === 'object' ? state.kaassan : (state.kaassan = {}); s.spent = +s.spent || 0; s.visits = s.visits | 0; s.tours = s.tours | 0; s.sold = +s.sold || 0; return s; };
  const kk = () => deps.kaaskorf();
  const byId = Object.fromEntries(KITEMS.map((it) => [it.id, it]));
  const owns = (id) => !!(kk() && kk().owns(id));
  const openNow = () => { const h = deps.hour() % 24; return h >= OPEN[0] && h < OPEN[1]; };
  const toured = () => S().tour === (deps.day() | 0);
  const priceOf = (it) => Math.round(it.price * (toured() ? 1 - TOUR_OFF : 1) / 10) * 10;

  // ================================================================== the factory on the kade
  const W = SPAN.x1 - SPAN.x0 - 0.6, CX = (SPAN.x0 + SPAN.x1) / 2, D = 14, H0 = 5.6, FH = 3.4, TOP = H0 + 3 * FH, RIS = 8.4;
  const BRICK = 0x7a3426, BRICK2 = 0x6a2c20, BAND = 0xe8dcc0, FRAME = 0xf4efe4, GLASS = 0x24303c, SLATE = 0x3a3e46, NAVY = 0x14284a, BRONZE = 0x6a4a26;
  const AW = 2048, AH = 1024;
  function atlas() { // the frieze, the emblem, the canopy and the tour banner on one canvas
    return deps.canvasTex(AW, AH, (g) => {
      // [0] the enamel frieze 0..2048 x 0..220: KAASSAN DIAMONDS in cream capitals on navy, gold rules
      g.fillStyle = '#14284a'; g.fillRect(0, 0, AW, 220); g.strokeStyle = '#d8c48a'; g.lineWidth = 8; g.strokeRect(12, 12, AW - 24, 196);
      g.fillStyle = '#f4efe0'; g.textAlign = 'center'; g.textBaseline = 'middle'; { let fs = 170; do { g.font = `700 ${fs}px Georgia, "Times New Roman", serif`; fs -= 4; } while (g.measureText('KAASSAN  DIAMONDS').width > 1700 && fs > 60); } g.fillText('KAASSAN  DIAMONDS', AW / 2, 118);
      gem(g, 120, 110, 0.85); gem(g, AW - 120, 110, 0.85);
      // [1] the emblem 0..420 x 240..660: the gem on navy in a gold ring (the roundel in the gable)
      g.fillStyle = '#14284a'; g.beginPath(); g.arc(210, 450, 200, 0, 7); g.fill(); g.strokeStyle = '#d8c48a'; g.lineWidth = 14; g.stroke(); gem(g, 210, 420, 2.2);
      g.fillStyle = '#f4efe0'; g.font = '700 46px Georgia, serif'; g.fillText('1879', 210, 590);
      // [2] the canopy band 440..2048 x 240..400
      g.fillStyle = '#14284a'; g.fillRect(440, 240, 1608, 160); g.fillStyle = '#f4efe0'; g.font = '700 92px Georgia, serif'; g.fillText('KAASSAN', 1244, 300); g.fillStyle = '#d8c48a'; g.font = '600 40px Arial, sans-serif'; g.fillText('DIAMANTSLIJPERIJ  ·  HORLOGES  ·  SINDS 1879', 1244, 370);
      // [3] the tour banner 440..760 x 420..1010: GRATIS RONDLEIDING, hanging on the pier by the door
      const banner = (x, a, b, c, bg, fg) => { g.fillStyle = bg; g.fillRect(x, 420, 300, 590); g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(x + 12, 432, 276, 566); g.fillStyle = fg; const fit = (t, sz, y) => { let s = sz; g.font = `900 ${s}px "Arial Black", Impact, sans-serif`; while (g.measureText(t).width > 260 && s > 18) { s -= 3; g.font = `900 ${s}px "Arial Black", Impact, sans-serif`; } g.fillText(t, x + 150, y); }; fit(a, 60, 540); fit(b, 60, 620); g.font = 'italic 600 36px Georgia, serif'; g.fillText(c, x + 150, 710); g.save(); g.translate(x + 150, 860); gem(g, 0, 0, 1.1); g.restore(); };
      banner(440, 'GRATIS', 'RONDLEIDING', 'free tour · 9-17', '#d8c48a', '#14284a');
      banner(780, 'HORLOGES', '& DIAMANTEN', 'grote merken', '#14284a', '#f4efe0');
      banner(1120, 'RONDVAART', 'HALTE', 'Kaassan steiger', '#1e5a7a', '#f4efe0');
    });
  }
  function gem(g, cx, cy, s) { // the Kaassan brilliant, side view, the table cut as a wedge of Gouda
    g.save(); g.translate(cx, cy); g.scale(s, s);
    g.fillStyle = '#f4fbff'; g.strokeStyle = '#8aa8c8'; g.lineWidth = 3; g.beginPath(); g.moveTo(-44, -10); g.lineTo(-24, -34); g.lineTo(24, -34); g.lineTo(44, -10); g.lineTo(0, 50); g.closePath(); g.fill(); g.stroke();
    g.lineWidth = 2; g.beginPath(); g.moveTo(-44, -10); g.lineTo(44, -10); g.moveTo(-24, -34); g.lineTo(-12, -10); g.lineTo(0, 50); g.lineTo(12, -10); g.lineTo(24, -34); g.moveTo(-12, -10); g.lineTo(0, -34); g.lineTo(12, -10); g.stroke();
    g.fillStyle = '#f6c12a'; g.strokeStyle = '#a8761a'; g.beginPath(); g.moveTo(-18, -16); g.lineTo(18, -28); g.lineTo(18, -16); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#c8901a'; g.beginPath(); g.arc(8, -20, 2.4, 0, 7); g.fill(); g.restore();
  }
  function decal(K, [u0, v0, u1, v1], w, h, x, y, z, ry = 0) {
    const geo = new THREE.PlaneGeometry(w, h), uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) ? u1 : u0) / AW, 1 - (uv.getY(i) ? v0 : v1) / AH);
    K.geo(geo, 0xffffff, x, y, z, 0, ry, 0);
  }
  // an arched factory window: cream arch and sill, white frame, dark glass with glazing bars (x, sill y, facade z)
  function archWin(K, x, y, w, h, z, glass = GLASS, LK = null) {
    const r = w / 2 + 0.16, top = y + h;
    K.box(w + 0.36, 0.16, 0.3, BAND, x, y - 0.08, z + 0.1); // sill
    K.geo(new THREE.CylinderGeometry(r, r, 0.14, deps.low ? 6 : 10, 1, false, Math.PI / 2, Math.PI), BAND, x, top, z + 0.06, Math.PI / 2, 0, 0, 1, 1, 0.62); // the brick-on-edge arch, in cream
    K.box(w + 0.12, h, 0.12, FRAME, x, y + h / 2, z + 0.07);
    const gk = LK || K; gk.box(w - 0.08, h - 0.08, 0.14, LK ? 0xffffff : glass, x, y + h / 2, z + 0.08);
    gk.geo(new THREE.CylinderGeometry(w / 2 - 0.04, w / 2 - 0.04, 0.14, deps.low ? 5 : 8, 1, false, Math.PI / 2, Math.PI), LK ? 0xffffff : glass, x, top, z + 0.09, Math.PI / 2, 0, 0, 1, 1, 0.5);
    K.box(0.06, h - 0.1, 0.18, FRAME, x, y + h / 2, z + 0.1); for (let k = 1; k < 3; k += deps.low ? 2 : 1) K.box(w - 0.1, 0.05, 0.18, FRAME, x, y + k * h / 3, z + 0.1);
  }
  // ---- the window vitrines, painted: velvet, a spotlight, a cushion, the piece, its name (one canvas, a tile per window)
  let vtCache = null;
  function vitrineAtlas() {
    if (vtCache) return vtCache;
    const show = ['ks_onderzeeer', 'ks_tenk', 'ks_kaasslijpsel', 'ks_eik', 'ks_president', 'ks_nautikaas', 'ks_tennis', 'ks_rijkaard'], TW = deps.low ? 128 : 256, TH = Math.round(TW * 1.6);
    const paint = (c) => show.forEach((id, i) => { const it = byId[id], x0 = i * TW, red = i % 2;
      c.save(); c.beginPath(); c.rect(x0, 0, TW, TH); c.clip();
      const bg = c.createRadialGradient(x0 + TW / 2, TH * 0.4, 0, x0 + TW / 2, TH * 0.45, TH * 0.7); bg.addColorStop(0, red ? '#6a1a26' : '#24406a'); bg.addColorStop(1, red ? '#1e060a' : '#060c1a'); c.fillStyle = bg; c.fillRect(x0, 0, TW, TH);
      c.fillStyle = 'rgba(255,244,220,.10)'; c.beginPath(); c.moveTo(x0 + TW * 0.38, 0); c.lineTo(x0 + TW * 0.62, 0); c.lineTo(x0 + TW * 0.9, TH * 0.72); c.lineTo(x0 + TW * 0.1, TH * 0.72); c.closePath(); c.fill(); // the spotlight
      c.fillStyle = red ? '#3a0c14' : '#0e1a30'; c.beginPath(); c.ellipse(x0 + TW / 2, TH * 0.66, TW * 0.34, TH * 0.06, 0, 0, 7); c.fill(); // the cushion
      c.fillStyle = '#d8c48a'; c.fillRect(x0 + TW * 0.2, TH * 0.72, TW * 0.6, TH * 0.012);
      const L = it.look, css = (n) => '#' + (n >>> 0).toString(16).padStart(6, '0');
      if (it.slot === 'horloge') watch2D(c, x0 + TW / 2, TH * 0.47, TW * 0.15, { shape: L.shape, cs: css(L.cs), bz: L.bz != null ? css(L.bz) : undefined, dial: css(L.dial), band: css(L.band), ice: L.ice, screws: L.screws !== false, hand: L.hand != null ? css(L.hand) : undefined }, 36000 + i * 1700, -0.1);
      else if (it.slot === 'ring') { c.strokeStyle = '#e8c050'; c.lineWidth = TW * 0.05; c.beginPath(); c.ellipse(x0 + TW / 2, TH * 0.56, TW * 0.16, TW * 0.08, 0, 0, 7); c.stroke(); c.fillStyle = '#fff0a8'; c.beginPath(); c.moveTo(x0 + TW * 0.36, TH * 0.5); c.lineTo(x0 + TW * 0.64, TH * 0.43); c.lineTo(x0 + TW * 0.64, TH * 0.5); c.closePath(); c.fill(); }
      else { c.strokeStyle = '#f4fbff'; c.setLineDash([TW * 0.012, TW * 0.01]); c.lineWidth = TW * 0.02; c.beginPath(); c.ellipse(x0 + TW / 2, TH * 0.4, TW * 0.24, TH * 0.18, 0, 0.15, Math.PI - 0.15); c.stroke(); c.setLineDash([]); }
      for (const [sx, sy, r] of [[0.3, 0.36, 0.035], [0.7, 0.52, 0.025]]) sparkle(c, x0 + TW * sx, TH * sy, TW * r);
      c.fillStyle = '#e8d49a'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${Math.round(TW * 0.055)}px "KS Bodoni", Georgia, serif`; if ('letterSpacing' in c) c.letterSpacing = `${(TW * 0.012).toFixed(1)}px`;
      c.fillText(it.brand.toUpperCase(), x0 + TW / 2, TH * 0.8); c.font = `italic 400 ${Math.round(TW * 0.06)}px "KS Bodoni", Georgia, serif`; if ('letterSpacing' in c) c.letterSpacing = '0px'; c.fillText(it.name.replace(it.brand + ' ', '').split(',')[0].slice(0, 26), x0 + TW / 2, TH * 0.86);
      c.restore(); });
    const tex = deps.canvasTex(TW * show.length, TH, paint);
    brandFonts().then(() => { const c = tex.image && tex.image.getContext && tex.image.getContext('2d'); if (c) { paint(c); tex.needsUpdate = true; } });
    return (vtCache = { tex, n: show.length });
  }
  // ---- the campaign posters, for the bus shelters: one canvas, a tile per campaign
  let paCache = null;
  const CAMPS = ['rolkaas', 'kaartier', 'patat', 'kaassan', 'omp', 'hutspot', 'heren', 'rijkaard'];
  function posterAtlas() {
    if (paCache) return paCache;
    const TW = deps.low ? 160 : 320, TH = Math.round(TW * 1.6), paint = (c) => CAMPS.forEach((k, i) => paintPanel(c, k, i * TW, 0, TW, TH, { price: true }));
    const tex = deps.canvasTex(TW * CAMPS.length, TH, paint);
    brandFonts().then(() => { const c = tex.image && tex.image.getContext && tex.image.getContext('2d'); if (c) { paint(c); tex.needsUpdate = true; } });
    return (paCache = { tex, n: CAMPS.length, mat: new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, color: 0xe8e8e8, side: THREE.FrontSide }) });
  }
  // ---- a bus shelter (abri) with a lit Kaassan campaign in its end panel, both sides: x, z on the pavement; face = the way the
  // open front and the poster look (radians, 0 = +z); camps = the two campaigns (front, back). Returns the group (for a town to track)
  const GLM = new THREE.MeshStandardMaterial({ color: 0xcfe0e8, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.3, depthWrite: false });
  function abri(x, z, face, camps = [0, 1], line = '22') {
    const A = posterAtlas(), K = deps.kit(), PK = deps.kit(), G = deps.kit(), g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = face;
    const W = 3.6, D = 1.1, Hh = 2.45, STEEL = 0x3a3e44;
    for (const sx of [-W / 2 + 0.06, W / 2 - 0.06]) K.box(0.08, Hh, 0.08, STEEL, sx, Hh / 2, -D / 2 + 0.06); // the posts at the back
    K.box(W + 0.2, 0.1, D + 0.2, 0x2a2e34, 0, Hh + 0.05, 0); K.box(W + 0.24, 0.06, 0.06, 0xd8c48a, 0, Hh + 0.02, D / 2 + 0.11); // the roof, a thin gold edge
    G.box(W - 1.4, Hh - 0.3, 0.03, 0xffffff, -0.7, (Hh - 0.3) / 2 + 0.15, -D / 2 + 0.06); // the glass back
    K.box(1.6, 0.06, 0.38, 0x6a4a2a, -0.9, 0.48, -D / 2 + 0.3); for (const sx of [-1.6, -0.2]) K.box(0.05, 0.46, 0.3, STEEL, sx, 0.24, -D / 2 + 0.3); // the bench
    // the end panel: a lit case, a campaign on each face
    const px = W / 2 - 0.62; K.box(1.24, Hh - 0.15, 0.22, 0x1c1e22, px, (Hh - 0.15) / 2, -D / 2 + 0.11);
    for (const [s, ci] of [[1, camps[0]], [-1, camps[1]]]) { const geo = new THREE.PlaneGeometry(1.1, 1.76), uv = geo.attributes.uv; for (let n = 0; n < uv.count; n++) uv.setX(n, ((ci % A.n) + uv.getX(n)) / A.n); PK.geo(geo, 0xffffff, px, 1.2, -D / 2 + 0.11 + s * 0.115, 0, s > 0 ? 0 : Math.PI, 0); }
    // the halte sign on its pole
    K.cyl(0.04, 0.04, 2.9, STEEL, -W / 2 - 0.35, 1.45, D / 2 - 0.1, 6); K.box(0.5, 0.36, 0.04, 0xf2c31a, -W / 2 - 0.35, 2.7, D / 2 - 0.1); K.box(0.42, 0.12, 0.05, 0x1a1a1a, -W / 2 - 0.35, 2.62, D / 2 - 0.1);
    for (const [kt, mt] of [[K, null], [PK, A.mat], [G, GLM]]) { const m = kt.build(mt || undefined); if (!m) continue; m.castShadow = kt === K && !deps.low; m.receiveShadow = false; g.add(m); }
    { const sg = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.1), deps.lam({ map: deps.signTex([{ t: `BUS ${line} · KAASSAN`, size: 40 }], '#1a1a1a', '#f2c31a', 256, 64) })); sg.position.set(-W / 2 - 0.35, 2.62, D / 2 - 0.07); g.add(sg); }
    scene.add(g);
    // the panel and the bench are in the way; the open front is not
    const c = Math.cos(face), sn = Math.sin(face), wp = (lx, lz) => [x + lx * c + lz * sn, z - lx * sn + lz * c];
    const sols = [[px - 0.62, px + 0.62, -D / 2, -D / 2 + 0.22], [-1.7, -0.1, -D / 2 + 0.1, -D / 2 + 0.5]].map(([x0, x1, z0, z1]) => { const a = wp(x0, z0), b = wp(x1, z1); return deps.solid(Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[1], b[1])); });
    return { g, sols };
  }
  // the shelters on the Kipkruidenkade and in the buurten next door, on the canal side of the road, backs to the water
  function homeAbris() {
    const z = deps.abriZ; if (z == null) return; let n = 0;
    for (const x of [-56, 27.5, -160, 158, -282]) abri(x, z, Math.PI, [n++ % CAMPS.length, (n + 3) % CAMPS.length], ['22', '22', '15', '15', '9'][n - 1]);
  }
  let front = null;
  function buildFront() {
    const K = deps.kit(), G = deps.kit(), DK = deps.kit(), LK = deps.kit(), low = deps.low, g = new THREE.Group();
    const hw = W / 2, zb = -D;
    // the body: brick on a dark plinth, a cream band at every floor, a heavy cornice
    K.box(W, 0.7, D, 0x4a4440, 0, 0.35, zb / 2); K.box(W, TOP - 0.7, D - 0.2, BRICK, 0, 0.7 + (TOP - 0.7) / 2, zb / 2 - 0.1);
    for (const y of [H0, H0 + FH, H0 + 2 * FH]) K.box(W + 0.12, 0.3, 0.36, BAND, 0, y, 0.05);
    K.box(W + 0.9, 0.5, 1.0, BAND, 0, TOP + 0.25, -0.3); K.box(W + 0.5, 0.25, 0.7, BRICK2, 0, TOP - 0.12, -0.05);
    if (!low) for (let x = -hw + 0.6; x < hw; x += 0.9) K.box(0.24, 0.24, 0.3, BAND, x, TOP - 0.42, 0.06); // the dentil row under the cornice
    // the roof: a hipped slate roof in two steps, dormers, zinc ridge
    K.box(W - 0.6, 1.8, D - 1.2, SLATE, 0, TOP + 1.4, zb / 2); K.box(W - 3.4, 1.6, D - 4.6, SLATE, 0, TOP + 3.0, zb / 2); K.box(W - 5.6, 0.18, 0.4, 0x9aa0a6, 0, TOP + 3.9, zb / 2);
    for (const x of [-11, -7, 7, 11]) { K.box(1.7, 1.6, 1.4, SLATE, x, TOP + 1.6, -1.2); K.box(1.0, 1.0, 0.12, GLASS, x, TOP + 1.5, -0.48); K.box(1.9, 0.18, 1.6, BAND, x, TOP + 2.45, -1.2); }
    // pilaster strips between the bays, the window bays on the three upper floors and the ground floor
    const bays = []; for (let x = -hw + 1.5; x < hw - 1; x += 2.6) bays.push(x);
    const inRis = (x) => Math.abs(x) < RIS / 2;
    for (const x of bays) for (let f = 0; f < 3; f++) { if (inRis(x)) continue; archWin(K, x, H0 + 0.5 + f * FH, 1.3, 2.0, 0.02); }
    for (let x = -hw + 0.2; x <= hw; x += 2.6) if (!inRis(x - 1.3)) K.box(0.36, TOP - 0.7, 0.16, BRICK2, x, 0.7 + (TOP - 0.7) / 2, 0.06);
    // the ground floor: tall arched shop windows, each one a quiet vitrine (2026-12-06, Tristan: "ads at bus stops, not in front
    // of the windows: it is a high-class place"): one piece on a cushion under a spotlight, on navy or burgundy velvet, a name in small
    // Bodoni capitals. The campaigns themselves hang in the bus shelters around town (abri() below).
    const PK = deps.kit(), wins = bays.filter((x) => !inRis(x)), VT = vitrineAtlas();
    wins.forEach((x, i) => { archWin(K, x, 0.9, 1.6, 2.5, 0.02, GLASS, LK); K.box(1.56, 2.46, 0.06, 0x14140f, x, 2.15, 0.17); const k = i % VT.n;
      const geo = new THREE.PlaneGeometry(1.48, 2.37), uv = geo.attributes.uv; for (let n = 0; n < uv.count; n++) uv.setX(n, (k + uv.getX(n)) / VT.n); PK.geo(geo, 0xffffff, x, 2.15, 0.21); });
    // the middle bay stands forward and rises into a gable: the doors, the roundel with the emblem, a gilded diamond on top
    const RZ = 0.6, GH = 4.6; // the bay's step forward, the gable's height
    K.box(RIS, TOP, RZ, BRICK, 0, TOP / 2, RZ / 2); for (const s of [-1, 1]) K.box(0.6, TOP + 0.4, RZ + 0.2, BAND, s * (RIS / 2 - 0.3), (TOP + 0.4) / 2, RZ / 2 + 0.05);
    for (const y of [H0, H0 + FH, H0 + 2 * FH]) K.box(RIS + 0.2, 0.3, 0.3, BAND, 0, y, RZ + 0.08);
    for (let f = 0; f < 2; f++) { archWin(K, -1.7, H0 + 0.5 + f * FH, 1.3, 2.0, RZ); archWin(K, 1.7, H0 + 0.5 + f * FH, 1.3, 2.0, RZ); } // the top floor of the bay carries the name
    { const sh = new THREE.Shape(); sh.moveTo(-RIS / 2, 0); sh.lineTo(-RIS / 2, 0.8); sh.lineTo(-RIS / 2 + 0.9, 0.8); sh.lineTo(-RIS / 2 + 0.9, 1.7); sh.lineTo(0, GH); sh.lineTo(RIS / 2 - 0.9, 1.7); sh.lineTo(RIS / 2 - 0.9, 0.8); sh.lineTo(RIS / 2, 0.8); sh.lineTo(RIS / 2, 0); sh.closePath();
      K.geo(new THREE.ExtrudeGeometry(sh, { depth: 0.6, bevelEnabled: false }), BRICK, 0, TOP, RZ - 0.6);
      const ed = (x0, y0, x1, y1) => K.box(Math.hypot(x1 - x0, y1 - y0) + 0.3, 0.26, 0.74, BAND, (x0 + x1) / 2, TOP + (y0 + y1) / 2, RZ - 0.28, 0, 0, Math.atan2(y1 - y0, x1 - x0));
      ed(-RIS / 2 + 0.9, 1.7, 0, GH); ed(0, GH, RIS / 2 - 0.9, 1.7); ed(-RIS / 2, 0.8, -RIS / 2 + 0.9, 0.8); ed(RIS / 2 - 0.9, 0.8, RIS / 2, 0.8); }
    K.cyl(1.25, 1.25, 0.2, BAND, 0, TOP + 1.9, RZ + 0.02, 18, Math.PI / 2); decal(DK, [0, 240, 420, 660], 2.2, 2.2, 0, TOP + 1.9, RZ + 0.13);
    K.cyl(0.05, 0.05, 1.0, 0x3a3a3a, 0, TOP + GH + 0.5, RZ - 0.3, 5); G.geo(new THREE.OctahedronGeometry(0.5, 0), ICE, 0, TOP + GH + 1.2, RZ - 0.3, 0, 0.4, 0, 1, 1.3, 1); // a glass diamond on the gable
    // the doors: stone steps, a pair of panelled doors under a fanlight, lanterns, the navy canopy with the name
    K.box(RIS - 1.4, 0.18, 1.4, 0xb8b0a0, 0, 0.09, RZ + 0.6); K.box(RIS - 2.2, 0.18, 0.9, 0xc8c0b0, 0, 0.27, RZ + 0.35);
    K.box(3.6, 3.9, 0.3, BAND, 0, 2.15, RZ + 0.02); K.box(2.6, 3.0, 0.2, BRONZE, 0, 1.86, RZ + 0.12); K.box(0.06, 3.0, 0.24, 0x2a1a0e, 0, 1.86, RZ + 0.16);
    for (const s of [-1, 1]) for (const y of [1.2, 2.5]) K.box(0.9, 0.9, 0.06, 0x5a3a1c, s * 0.65, y, RZ + 0.24);
    LK.geo(new THREE.CylinderGeometry(1.2, 1.2, 0.1, 12, 1, false, Math.PI / 2, Math.PI), 0xffffff, 0, 3.4, RZ + 0.12, Math.PI / 2, 0, 0, 1, 1, 0.55);
    for (const s of [-1, 1]) { K.box(0.1, 0.1, 0.5, 0x1a1a1a, s * 2.2, 3.0, RZ + 0.3); K.box(0.36, 0.5, 0.36, 0x1a1a1a, s * 2.2, 2.7, RZ + 0.55); LK.box(0.26, 0.36, 0.26, 0xffffff, s * 2.2, 2.7, RZ + 0.55); }
    K.box(RIS - 0.6, 0.84, 1.2, NAVY, 0, 4.3, RZ + 0.55); K.box(RIS - 0.5, 0.1, 0.1, GOLD, 0, 4.76, RZ + 1.16); for (const s of [-1, 1]) K.box(0.1, 0.1, 1.2, GOLD, s * (RIS / 2 - 0.3), 4.76, RZ + 0.55); for (const s of [-1, 1]) K.cyl(0.04, 0.04, 1.1, BRONZE, s * (RIS / 2 - 0.6), 4.9, RZ + 0.35, 5, 0.85);
    decal(DK, [440, 240, 2048, 400], RIS - 0.8, 0.8, 0, 4.3, RZ + 1.16);
    // the enamel frieze along the top floor, the banners on the piers either side of the doors
    decal(DK, [0, 0, 2048, 220], RIS - 0.6, (RIS - 0.6) * 220 / 2048, 0, H0 + 2 * FH + 1.5, RZ + 0.12); K.box(RIS - 0.3, (RIS - 0.6) * 220 / 2048 + 0.3, 0.12, BAND, 0, H0 + 2 * FH + 1.5, RZ + 0.05);
    // (no banners on the piers: the windows stay clear, the way a house like this keeps them)
    // the name again over the shop windows of both wings, where Eddy (and the camera) can see it from the kade
    for (const s of [-1, 1]) { const wx = s * (RIS / 2 + (hw - RIS / 2) / 2); K.box(hw - RIS / 2 - 0.4, 1.1, 0.16, BAND, wx, 4.75, 0.1); decal(DK, [0, 0, 2048, 220], hw - RIS / 2 - 0.7, (hw - RIS / 2 - 0.7) * 220 / 2048, wx, 4.75, 0.2); }
    // the old steam chimney behind, square brick with a cream band and an iron crown
    { const cx = -hw + 3.2, cz = zb + 2.4; K.box(2.2, 3, 2.2, BRICK2, cx, TOP + 1.5, cz); K.box(1.6, 12, 1.6, BRICK, cx, TOP + 9, cz); for (const y of [TOP + 6, TOP + 14.4]) K.box(1.8, 0.4, 1.8, BAND, cx, y, cz); K.box(1.9, 0.5, 1.9, 0x2a2a2a, cx, TOP + 15.2, cz); }
    // the landing stage in the canal for the rondvaartboten, with its own sign
    { const zq = deps.FAR.front - deps.FAR.edge, sx = 8.5; K.box(6.0, 0.18, 1.6, 0x6a5038, sx, -0.62, zq + 0.85); for (let i = 0; i < 9; i++) K.box(0.62, 0.05, 1.6, 0x7a5a40, sx - 2.7 + i * 0.68, -0.51, zq + 0.85);
      for (const dx of [-2.8, 2.8]) for (const dz of [0.15, 1.55]) K.cyl(0.12, 0.12, 2.1, 0x4a3a2a, sx + dx, -0.6, zq + dz, 6);
      for (let i = 0; i < 4; i++) K.box(0.5, 0.08, 0.3, 0x5a4430, sx - 3.2, -0.42 + i * 0.12, zq + 0.3 - i * 0.12 + 0.2); // a few steps down from the quay
      K.cyl(0.05, 0.05, 2.0, 0x2a2a2a, sx + 2.6, 0.5, zq + 1.5, 5); decal(DK, [1120, 420, 1420, 1010], 0.8, 1.55, sx + 2.6, 1.3, zq + 1.56); }
    // the red carpet up to the doors, brass posts and velvet ropes
    K.box(2.4, 0.03, 2.4, 0x8a1424, 0, 0.015, 3.1); K.box(2.5, 0.032, 0.08, GOLD, 0, 0.016, 4.28);
    for (const sx of [-1.45, 1.45]) { for (let i = 0; i < 3; i++) { const z = 2.0 + i * 1.05; K.cyl(0.05, 0.06, 0.95, GOLD, sx, 0.47, z, 6); if (!low) { K.geo(new THREE.SphereGeometry(0.08, 8, 6), GOLD, sx, 0.98, z); K.cyl(0.16, 0.18, 0.04, GOLD, sx, 0.02, z, 10); } }
      for (let i = 0; i < 2; i++) K.geo(new THREE.TorusGeometry(0.52, 0.035, low ? 3 : 4, low ? 6 : 10, Math.PI), 0x8a1424, sx, 0.88, 2.52 + i * 1.05, 0, Math.PI / 2, Math.PI); }
    // the street clock: a green drum on a green post, the way the big watch houses put them up on corners
    const CLX = -11.2, CLZ = 3.4; K.cyl(0.09, 0.11, 3.3, 0x0b4a2c, CLX, 1.65, CLZ, 8); K.cyl(0.22, 0.26, 0.3, 0x0b4a2c, CLX, 0.15, CLZ, 8); K.cyl(0.62, 0.62, 0.34, 0x0b4a2c, CLX, 3.85, CLZ, 20, Math.PI / 2);
    for (const s of [-1, 1]) K.geo(new THREE.TorusGeometry(0.58, 0.04, 5, 22), GOLD, CLX, 3.85, CLZ + s * 0.18); K.geo(new THREE.ConeGeometry(0.16, 0.3, 5), GOLD, CLX, 4.36, CLZ);
    // flags on the cornice
    for (let i = 0; i < (low ? 2 : 4); i++) { const fx = [-12.5, -6.5, 6.5, 12.5][low ? i * 3 : i] || 0; K.cyl(0.04, 0.05, 2.6, 0xe8e4dc, fx, TOP + 1.6, 0.3, 5); K.box(1.1, 0.7, 0.03, i % 2 ? NAVY : 0xd8c48a, fx + 0.56, TOP + 2.55, 0.3); }
    // its own materials
    const own = (m) => m; // (not one of the fading houses: it only ever stands behind Eddy, and its canopy reaches over the pavement)
    const atl = atlas();
    for (const [kt, mat, shadow] of [[K, own(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0.04 })), !low], [LK, own(deps.lam({ color: 0xf6dfaa, emissive: 0x9a7438 })), false],
      [G, own(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.06, metalness: 0.3, emissive: 0x4a5a6a })), false], [DK, own(new THREE.MeshLambertMaterial({ map: atl })), false]]) {
      const m = kt.build(mat); if (!m) continue; m.castShadow = shadow; m.receiveShadow = kt === K; g.add(m);
    }
    { const pm = PK.build(new THREE.MeshBasicMaterial({ map: VT.tex, toneMapped: false, color: 0xeeeeee })); if (pm) { pm.castShadow = false; g.add(pm); } }
    const clockCv = document.createElement('canvas'); clockCv.width = clockCv.height = low ? 128 : 256; const clockTex = new THREE.CanvasTexture(clockCv); clockTex.colorSpace = THREE.SRGBColorSpace;
    for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.CircleGeometry(0.55, 24), new THREE.MeshBasicMaterial({ map: clockTex, toneMapped: false })); m.position.set(CLX, 3.85, CLZ + s * 0.175); if (s < 0) m.rotation.y = Math.PI; g.add(m); }
    g.position.set(CX, 0, deps.FAR.front); g.rotation.y = Math.PI; scene.add(g);
    deps.solid(CX - CLX - 0.25, CX - CLX + 0.25, deps.FAR.front - CLZ - 0.3, deps.FAR.front - CLZ + 0.3); // the clock's post
    for (const sx of [-1.45, 1.45]) deps.solid(CX - sx - 0.06, CX - sx + 0.06, deps.FAR.front - 4.0, deps.FAR.front - 1.9); // the velvet ropes
    const door = { x: CX, z: deps.FAR.front - 0.55 };
    // the doorman, in navy with a gold band
    let portier = null;
    if (!low) { portier = deps.makePerson(mk({ skin: 0xc89070, hair: 0x1a1410, hs: 'slick', beard: 0x1a1410, body: 'stocky', hat: 'peaked', hatC: 0x14284a, shirt: 0x14284a, pants: 0x14284a, under: 0xf4f2ec, buttons: 1, shoes: 0x0a0a0a, calm: 1 })); portier.position.set(CX - 2.6, 0, deps.FAR.front - 0.7); portier.rotation.y = Math.PI; scene.add(portier); }
    front = { g, door, portier, clock: { cv: clockCv, tex: clockTex, min: -1 } };
    deps.addInteract({ pos: () => new THREE.Vector3(door.x, 0, door.z), r: 1.9, enabled: () => !inside && !deps.busy() && !deps.away(),
      label: () => `Kaassan Diamonds · ${openNow() ? 'naar binnen (gratis rondleiding)' : `gesloten (open ${OPEN[0]}:00 - ${OPEN[1]}:00)`}`, act: () => enter() });
    if (portier) deps.addInteract({ pos: () => portier.position, r: 1.4, enabled: () => !inside && !deps.busy() && !deps.away(), label: () => 'Portier Sem · praten',
      act: () => deps.dialogue([['Portier Sem', pick([
        'Welcome to Kaassan, meneer. Diamonds since 1879. The tour is free. The diamonds are not.',
        'The tour buses come at ten. Japanese, then Americans, then a school. Come at three, you have Moos to yourself.',
        'That chimney? Steam engine. Ran the polishing wheels for sixty years. Now it runs nothing and the gulls love it.',
        openNow() ? 'Mevrouw Diamantina is inside. She can tell what you earn by your shoes, meneer. Sorry. I can too.' : `We open at ${OPEN[0]}:00, meneer. The diamonds sleep in the vault until then.`,
        'Boats stop at our steiger. Rondvaart tourists, a bride once, and one man who swam. We let him in. He bought a ring.'])]]) });
    return front;
  }

  // ================================================================== inside: the showroom, the diamond hall and the slijperij behind glass
  const OX = 130, OZ = -200, RW = 28, RD = 16, RH = 5;
  let room = null, inside = false, prev = null, tryOn = null;
  const SPOT = { // where the pieces stand, room coordinates (x -14..14, z -8..8, front +z open to the camera)
    ks_hutspot: [-12.2, -4.6], ks_tenk: [-9.3, -4.6], ks_onderzeeer: [-6.4, -4.6], ks_president: [-3.5, -4.6], ks_eik: [-11.0, -0.4], ks_nautikaas: [-7.8, -0.4], ks_rijkaard: [-4.6, -0.4],
    ks_zegel: [3.4, 0.6], ks_solitair: [6.4, 0.6], ks_kaasslijpsel: [9.4, 0.6], ks_kaasblok: [4.9, 3.9], ks_tennis: [7.9, 3.9],
  };
  const STAFF = {
    bram: { name: 'Horlogier Bram', at: [-8.2, 2.3], ry: 0, look: mk({ skin: 0xe8c0a0, hair: 0x9a9a96, hs: 'slick', stache: 1, glasses: 1, body: 'slim', shirt: 0xf4f2ec, jacket: 0x1c2440, pants: 0x1c2440, buttons: 1 }) },
    dia: { name: 'Mevrouw Diamantina', at: [13.3, 5.0], ry: -Math.PI / 2, look: mk({ fem: 1, skin: 0xf0c8a8, hair: 0x1a1410, hs: 'big', body: 'slim', shirt: 0x14284a, jacket: 0x14284a, pants: 0x14284a, skirt: 0x14284a, heels: 1, chain: 1 }) },
    moos: { name: 'Moos de slijper', at: [7.0, -6.6], ry: 0, look: mk({ skin: 0xd8a880, hair: 0xd8d4cc, hs: 'normal', beard: 0xd8d4cc, glasses: 1, body: 'stocky', shirt: 0xe8e4dc, pants: 0x3a3a40, sleeves: 'rolled', calm: 1 }) },
  };
  // the people in the shop (2026-12-06, Tristan: "add npcs in the store"): shoppers who walk from vitrine to vitrine along the
  // aisles and say what shoppers say, a tour group at the slijperij glass with its guide, and Gerrit the guard by the door
  const SHOPPERS = [
    mk({ fem: 1, skin: 0xf2d0b8, hair: 0xd8b860, hs: 'long', body: 'slim', shirt: 0xf4f2ec, jacket: 0xc8a878, pants: 0x2a2a30, heels: 1, chain: 1 }), // a lady from the Gooi
    mk({ skin: 0xe8b890, hair: 0x2a2a2a, hs: 'slick', body: 'stocky', shirt: 0xf4f2ec, jacket: 0x34363c, pants: 0x34363c, glasses: 1, buttons: 1 }), // a banker on his lunch break
    mk({ skin: 0xa8704a, hair: 0x0d0b0a, hs: 'buzz', beard: 0x0d0b0a, body: 'stocky', shirt: 0x1a1a1e, pants: 0x1a1a1e, chain: 1, watch: 1 }), // a footballer, tracksuit and all
    mk({ fem: 1, skin: 0xe8b890, hair: 0x2a1a10, hs: 'big', body: 'slim', shirt: 0xf2a8c0, pants: 0xf4f2ec, heels: 1 }), // an influencer, phone first
    mk({ skin: 0xf0c8a8, hair: 0xe8c860, hs: 'normal', body: 'fat', shirt: 0xf2c14e, pants: 0xd8c8a0, sleeves: 'short' }), // a tourist in shorts weather
    mk({ fem: 1, skin: 0xe0b090, hair: 0xd8d4cc, hs: 'big', body: 'stocky', shirt: 0x5a1420, jacket: 0x1a1a1e, pants: 0x1a1a1e, skirt: 0x1a1a1e, glasses: 1 }), // a widow from Wassenaar
    mk({ skin: 0xc89070, hair: 0x1a1410, hs: 'slick', stubble: 1, body: 'slim', shirt: 0x6a1e14, pants: 0x2a2c34, watch: 1 }), // a young man saving up
    mk({ skin: 0xe8c0a0, hair: 0x9a9a96, hs: 'normal', stache: 1, body: 'stocky', shirt: 0x3e5a3a, jacket: 0x5a4a3a, pants: 0x3a3a40 }), // an old collector
  ];
  const SAYS = ['Wollah, wat een steen.', 'Schat. Die. Die wil ik.', 'Staat de prijs er goed op?', 'Mijn vader had er ook zo een. Nep, bleek later.', 'Zes ton? Voor een horloge?', 'Ik kijk alleen even.', 'Hij tikt mooier dan de mijne.',
    'Can I take a picture?', 'Gary, look. GARY.', 'Die Rolkaas, staat hij me?', 'Even voor de story.', 'Mag ik hem passen?', 'Die Patat is voor mijn zoon. Later.', 'Ik spaar al drie jaar.'];
  const TOUR_SAYS = ['*klik*', 'Sugoi!', 'Wunderschön!', '¡Qué bonito!', 'So shiny!', '*klik klik*'];
  // the aisles: nodes on four lanes and the joints between them; every vitrine has a spot to stand and look from
  const NODES = [[-12.2, -3.0], [-11.0, -3.0], [-9.3, -3.0], [-7.8, -3.0], [-6.4, -3.0], [-4.6, -3.0], [-3.5, -3.0], [-2.2, -3.0], // 0-7 behind the totems
    [-11.0, 1.6], [-7.8, 1.6], [-4.6, 1.6], [-2.2, 1.6], [0, 1.6], [2.0, 1.6], [3.4, 1.6], [6.4, 1.6], [9.4, 1.6], // 8-16 the middle aisle
    [-10.0, 6.0], [-2.2, 6.0], [0, 6.0], [2.0, 6.0], [4.9, 6.0], [7.9, 6.0], [10.0, 6.0], // 17-23 by the door
    [2.0, -3.3], [5.0, -3.3]]; // 24-25 along the slijperij glass
  const EDGES = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [8, 9], [9, 10], [10, 11], [11, 12], [12, 13], [13, 14], [14, 15], [15, 16], [17, 18], [18, 19], [19, 20], [20, 21], [21, 22], [22, 23], [24, 25], [7, 11], [11, 18], [13, 20], [13, 24]];
  const ADJ = NODES.map(() => []); for (const [a, b] of EDGES) { ADJ[a].push(b); ADJ[b].push(a); }
  const LOOKAT = [ // where a shopper stands to look: [x, z, node]
    [-12.2, -3.7, 0], [-9.3, -3.7, 2], [-6.4, -3.7, 4], [-3.5, -3.7, 6], [-11.0, 0.6, 8], [-7.8, 0.6, 9], [-4.6, 0.6, 10], [0, -0.5, 12], [3.4, 1.65, 14], [6.4, 1.65, 15], [9.4, 1.65, 16], [4.9, 4.9, 21], [7.9, 4.9, 22], [5.0, -3.3, 25], [-2.2, 1.6, 11]];
  function route(a, b) { const prev = new Array(NODES.length).fill(-1), q = [a]; prev[a] = a; while (q.length) { const n = q.shift(); if (n === b) break; for (const m of ADJ[n]) if (prev[m] < 0) { prev[m] = n; q.push(m); } } const out = []; for (let n = b; n !== a && n >= 0; n = prev[n]) out.unshift(n); return out; }
  // (2026-12-06, Tristan: "the shop-in-shops in Kaassan should have these, and differently styled vitrines") every house has its
  // own corner and its own cases: Rolkaas green and gold on walnut, Patat Philippe a bell jar on a walnut column, Oude Mars Pikant
  // an octagon in steel, Kaartier red lacquer with gold, Hutspot carbon with a yellow light line, Rijkaard Mild a tonneau in red and
  // carbon, Kaassan white marble and brass
  const VST = {
    rolkaas: { base: 0x0b4a2c, trim: 0xd8b040, plate: 0x0e3a24, glass: 'box', foot: 0x4a2e1a },
    patat: { base: 0x4a2a14, trim: 0xefe4c8, plate: 0x1a2a48, glass: 'bell' },
    omp: { base: 0x1a1a1e, trim: 0xc8ccd2, plate: 0x101012, glass: 'oct' },
    kaartier: { base: 0x8a1020, trim: 0xe0b848, plate: 0x5a0812, glass: 'box', foot: 0x5a0812 },
    hutspot: { base: 0x111113, trim: 0x3a3a40, plate: 0x141416, glass: 'box', led: 0xf2c81a, foot: 0x0a0a0a },
    rijkaard: { base: 0x1a1a1c, trim: 0xc8101c, plate: 0x8a1018, glass: 'tonneau' },
    kaassan: { base: 0xf0ece4, trim: 0xc8a050, plate: 0x14284a, glass: 'box', foot: 0xc8a050, marble: 1 },
  };
  const STYLE_OF = { Rolkaas: 'rolkaas', 'Patat Philippe': 'patat', 'Oude Mars Pikant': 'omp', Kaartier: 'kaartier', Hutspot: 'hutspot', 'Rijkaard Mild': 'rijkaard', Kaassan: 'kaassan' };
  function vitrineS(K, GL, LT, x, z, key) { // returns the half-size of what is in the way
    const st = VST[key];
    if (st.glass === 'box') { const w = 2.0, d = 0.9;
      K.box(w, 0.92, d, st.base, x, 0.54, z); K.box(w + 0.08, 0.1, d + 0.08, st.foot, x, 0.05, z); K.box(w + 0.06, 0.05, d + 0.06, st.trim, x, 1.02, z); LT.box(w - 0.3, 0.04, d - 0.2, st.plate, x, 1.06, z);
      if (st.marble) for (let i = 0; i < 4; i++) K.box(0.012, 0.6, 0.01, 0xc8c2b4, x - 0.7 + i * 0.45, 0.6, z + d / 2 + 0.005, 0, 0, 0.4 - i * 0.25); // veins in the marble
      if (st.led) LT.box(w + 0.1, 0.03, 0.03, st.led, x, 0.12, z + d / 2 + 0.05);
      GL.box(w - 0.1, 0.9, d - 0.04, 0xffffff, x, 1.5, z);
      for (const s of [-1, 1]) for (const t of [-1, 1]) K.box(0.05, 0.92, 0.05, st.trim, x + s * (w / 2 - 0.05), 1.5, z + t * (d / 2 - 0.03));
      for (const s of [-1, 1]) { K.box(w - 0.06, 0.04, 0.04, st.trim, x, 1.96, z + s * (d / 2 - 0.03)); K.box(0.04, 0.04, d - 0.06, st.trim, x + s * (w / 2 - 0.05), 1.96, z); }
      return [w / 2, d / 2]; }
    const seg = st.glass === 'oct' ? 8 : 18, sx = st.glass === 'tonneau' ? 1.45 : 1, r = st.glass === 'bell' ? 0.5 : 0.56;
    const C = (kk, rt, rb, h, col, y, open = false) => kk.geo(new THREE.CylinderGeometry(rt, rb, h, seg, 1, open), col, x, y, z, 0, seg === 8 ? Math.PI / 8 : 0, 0, sx, 1, 1);
    C(K, r, r + 0.06, 0.95, st.base, 0.5); C(K, r + 0.08, r + 0.1, 0.08, st.trim, 0.04); C(K, r + 0.05, r + 0.05, 0.06, st.trim, 1.0, true); LT.geo(new THREE.CylinderGeometry(r - 0.04, r - 0.04, 0.02, seg), st.plate, x, 1.04, z, 0, seg === 8 ? Math.PI / 8 : 0, 0, sx, 1, 1);
    if (st.glass === 'bell') { GL.geo(new THREE.CylinderGeometry(r - 0.05, r - 0.05, 0.7, 18, 1, true), 0xffffff, x, 1.4, z); GL.geo(new THREE.SphereGeometry(r - 0.05, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0xffffff, x, 1.75, z); K.geo(new THREE.SphereGeometry(0.05, 8, 6), st.trim, x, 2.22, z);
      for (let i = 0; i < 4; i++) K.box(0.02, 0.5, 0.01, st.trim, x + Math.cos(i * 1.57) * (r + 0.065), 0.55, z + Math.sin(i * 1.57) * (r + 0.065), -i * 1.57); } // fluting on the column
    else { C(GL, r - 0.04, r - 0.04, 0.9, 0xffffff, 1.5, true); C(K, r - 0.02, r - 0.02, 0.06, st.trim, 1.96, true); if (st.glass === 'tonneau') for (const s of [-1, 1]) K.box(0.5, 0.012, 0.01, 0x3a3a3e, x + s * 0.25, 0.5, z + r + 0.005); }
    return [r * sx, r];
  }
  function buildRoom() {
    const g = new THREE.Group(); g.position.set(OX, 0, OZ); g.visible = false; scene.add(g);
    const K = deps.kit(), GL = deps.kit(), I = deps.kit(), M = deps.kit(), LT = deps.kit(), SH = deps.kit(), hw = RW / 2, hd = RD / 2, B = (w, h, d, c, x, y, z, ry = 0) => K.box(w, h, d, c, x, y, z, ry);
    const sols = [], sol = (cx, cz, w, d) => sols.push(deps.solid(OX + cx - w / 2, OX + cx + w / 2, OZ + cz - d / 2, OZ + cz + d / 2));
    { const dark = new THREE.Mesh(new THREE.PlaneGeometry(RW + 40, RD + 40), deps.lam({ color: 0x0c0a08 })); dark.rotation.x = -Math.PI / 2; dark.position.y = 0.002; g.add(dark); }
    const ft = deps.canvasTex(256, 256, (c, w, h) => { // herringbone oak in the showroom
      c.fillStyle = '#8a6036'; c.fillRect(0, 0, w, h); for (let y = -w; y < h + w; y += 32) for (let x = 0; x < w; x += 64) { c.fillStyle = (x + y) % 128 ? '#93683c' : '#7e5630'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 32, y + 32); c.lineTo(x + 64, y); c.lineTo(x + 32, y - 32); c.fill(); }
      c.strokeStyle = 'rgba(40,20,8,.4)'; c.lineWidth = 2; for (let y = -w; y < h + w; y += 32) for (let x = 0; x < w; x += 64) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + 32, y + 32); c.lineTo(x + 64, y); c.stroke(); } });
    ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(RW / 2.4, RD / 2.4);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(RW, RD), deps.lam({ map: ft })); fl.rotation.x = -Math.PI / 2; fl.position.y = 0.01; fl.receiveShadow = true; g.add(fl);
    // the old factory hall: bare brick walls, white iron columns, a navy carpet down the middle
    B(RW + 0.4, RH, 0.3, BRICK, 0, RH / 2, -hd - 0.15); B(0.3, RH, RD, BRICK, -hw - 0.15, RH / 2, 0); B(0.3, RH, RD, BRICK, hw + 0.15, RH / 2, 0);
    B(RW, 0.3, 0.1, BAND, 0, 2.6, -hd + 0.03); B(RW, 0.2, 0.08, 0xd8c48a, 0, 0.1, -hd + 0.04);
    B(0.5, RH, 0.35, BRICK2, 5, RH / 2, -hd + 0.15); // a brick pier behind the slijperij
    B(5.2, 0.02, 9.0, NAVY, 0, 0.015, 2.0); B(5.4, 0.022, 0.12, 0xd8c48a, 0, 0.016, -2.5);
    { B(hw - 2, 0.6, 0.3, BRICK, -hw / 2 - 1, 0.3, hd + 0.15); B(hw - 2, 0.6, 0.3, BRICK, hw / 2 + 1, 0.3, hd + 0.15); B(3.6, 0.03, 1.4, 0x5a1420, 0, 0.025, hd - 0.6); }
    // De Kaasster: the house diamond on a column in the middle of the hall, behind a velvet rope
    K.cyl(0.55, 0.65, 1.1, 0x1a1a1e, 0, 0.55, -2.2, 12); K.cyl(0.6, 0.6, 0.06, 0xd8c48a, 0, 1.12, -2.2, 12); GL.cyl(0.5, 0.5, 1.0, 0xffffff, 0, 1.65, -2.2, 14); sol(0, -2.2, 1.6, 1.6);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; K.cyl(0.04, 0.06, 0.95, 0xd8c48a, Math.cos(a) * 1.35, 0.47, -2.2 + Math.sin(a) * 1.35, 6); }
    for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * Math.PI * 2; K.geo(new THREE.TorusGeometry(0.62, 0.035, 4, 8, 1.0), 0x8a1424, Math.cos(a) * 1.25, 0.82, -2.2 + Math.sin(a) * 1.25, 0, -a + Math.PI / 2, Math.PI); }
    // the Horlogesalon, west: a boutique per house (its panel on the back wall or a totem behind its vitrine), the watch itself big
    // and turning slowly under a beam of light in a tall glass case, Bram's desk, a row of world clocks up high
    for (const it of KITEMS.filter((q) => q.hall === 'w')) { const [x, z] = SPOT[it.id], [hx, hz] = vitrineS(K, GL, LT, x, z, STYLE_OF[it.brand]); sol(x, z, hx * 2, hz * 2); plaque(g, it.brand, x, z + hz + 0.02); shaft(SH, x, z); }
    B(2.6, 1.0, 0.9, 0x3a2414, -8.2, 0.5, 3.2); B(2.7, 0.06, 1.0, 0xd8c48a, -8.2, 1.03, 3.2); sol(-8.2, 3.2, 2.6, 0.9); K.cyl(0.25, 0.3, 0.5, 0x5a1420, -8.8, 0.25, 4.3, 10); K.cyl(0.25, 0.3, 0.5, 0x5a1420, -7.6, 0.25, 4.3, 10);
    for (let i = 0; i < 6; i++) { const x = -12.8 + i * 2.2, y = 4.55; K.cyl(0.26, 0.26, 0.08, 0xf4efe4, x, y, -hd + 0.08, 16, Math.PI / 2); K.cyl(0.29, 0.29, 0.06, 0x1a1a1e, x, y, -hd + 0.05, 16, Math.PI / 2); B(0.03, 0.18, 0.02, 0x1a1a1a, x, y + 0.06, -hd + 0.13); B(0.14, 0.03, 0.02, 0x1a1a1a, x + 0.06, y, -hd + 0.13); } // Amsterdam, New York, Tokyo, Dubai, Almere, Costa del Kaas
    // the Diamantzaal, east: low vitrines for the rings, busts for the pendants, Diamantina's desk by the door
    for (const it of KITEMS.filter((q) => q.hall === 'd')) { const [x, z] = SPOT[it.id]; vitrineS(K, GL, LT, x, z, 'kaassan'); sol(x, z, 2.0, 0.9); shaft(SH, x, z);
      K.cyl(0.2, 0.24, 0.12, 0xc8a050, x, 1.12, z, 12); K.cyl(0.21, 0.21, 0.02, 0x14284a, x, 1.19, z, 12);
      plaque(g, it.name.split(',')[0].split('"')[0].trim().slice(0, 22), x, z + 0.47); }
    B(0.9, 1.05, 3.0, 0x14284a, 12.4, 0.52, 5.0); B(1.0, 0.06, 3.1, 0xd8c48a, 12.4, 1.06, 5.0); sol(12.4, 5.0, 0.9, 3.0);
    B(0.06, 1.5, 1.0, 0xf4efe4, 13.7, 2.4, 1.6); for (let k = 0; k < 4; k++) B(0.04, 0.05, 0.7, 0x2a2a2a, 13.66, 2.8 - k * 0.22, 1.6); // a framed certificate
    // the coffee corner by the door, west: stroopwafels for the tour groups
    B(1.8, 0.95, 0.7, 0x3a2414, -12.4, 0.48, 6.2); sol(-12.4, 6.2, 1.8, 0.7); B(0.4, 0.5, 0.35, 0x1a1a1e, -12.9, 1.2, 6.2); for (let k = 0; k < 6; k++) K.cyl(0.07, 0.07, 0.02, 0xc88a3a, -12.0 + (k % 3) * 0.17, 0.98 + Math.floor(k / 3) * 0.025, 6.2 + (k % 2) * 0.05, 10);
    // De Slijperij, back east, behind a glass wall: two benches with their scaifes, the lamp, a diamond in the dop; Moos at the first
    B(12.4, 0.5, 0.12, 0x2a2a2e, 7.8, 0.25, -3.9); GL.box(12.4, 2.6, 0.06, 0xffffff, 7.8, 1.8, -3.9); for (const x of [1.6, 4.7, 7.8, 10.9, 14.0]) B(0.08, 3.2, 0.14, 0x2a2a2e, x, 1.6, -3.9); B(12.4, 0.1, 0.14, 0x2a2a2e, 7.8, 3.15, -3.9);
    sols.push(deps.solid(OX + 1.6, OX + 14, OZ - 4.0, OZ - 3.8)); sols.push(deps.solid(OX + 1.5, OX + 1.7, OZ - hd, OZ - 3.8));
    const discs = [];
    for (const [x, z] of [[6.2, -5.6], [10.4, -5.6]]) { B(2.2, 0.9, 1.1, 0x5a4a3a, x, 0.45, z); B(2.3, 0.06, 1.2, 0x3a3a3e, x, 0.92, z); K.cyl(0.08, 0.08, 0.5, 0x2a2a2e, x + 0.7, 1.2, z - 0.3, 6); B(0.6, 0.06, 0.1, 0x2a2a2e, x + 0.4, 1.45, z - 0.3); K.cyl(0.12, 0.2, 0.16, 0x2a2a2e, x + 0.15, 1.42, z - 0.3, 8);
      const dk = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 20), new THREE.MeshStandardMaterial({ color: 0x9aa0a8, roughness: 0.25, metalness: 0.8 })); dk.position.set(x - 0.4, 1.0, z); discs.push(dk);
      K.box(0.06, 0.06, 0.6, 0x8a8e94, x + 0.1, 1.08, z); K.cyl(0.03, 0.03, 0.1, 0xd8c48a, x - 0.18, 1.08, z, 6); }
    B(3.0, 2.2, 0.4, 0x5a4a3a, 3.6, 1.1, -7.6); for (let r = 0; r < 3; r++) for (let k = 0; k < 6; k++) K.cyl(0.06, 0.06, 0.04, [0xd8c48a, 0x8a8e94, 0x5a1420][(r + k) % 3], 2.4 + k * 0.45, 0.6 + r * 0.6, -7.38, 8, Math.PI / 2); // tools on the wall
    B(4.4, 0.6, 0.06, NAVY, 7.8, 2.85, -3.84); // DE SLIJPERIJ board, painted below
    { const sg = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.5), deps.lam({ map: deps.signTex([{ t: 'DE SLIJPERIJ · SINDS 1879', size: 38 }], '#14284a', '#f4efe0', 512, 64) })); sg.position.set(7.8, 2.85, -3.8); g.add(sg); }
    for (const [t, x, z, bg, fg] of [['HORLOGESALON', -8, -2.5, '#14284a', '#f4efe0']]) { K.cyl(0.04, 0.06, 2.3, 0xd8c48a, x, 1.15, z, 6); const sg = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.5), deps.lam({ map: deps.signTex([{ t, size: 40 }], bg, fg, 512, 112) })); sg.position.set(x, 2.45, z + 0.05); sg.rotation.x = -0.5; g.add(sg); }
    // the boutique panels: one canvas, a tile per house (+ the floor roundel), lit like lightboxes
    const PT = deps.low ? 192 : 384, PH = Math.round(PT * 1.5), TILES = ['hutspot', 'kaartier', 'rolkaas', 'omp', 'patat', 'rijkaard', 'kaassan', 'heren', 'floor'], ROWS = 3;
    const paintTiles = (c) => TILES.forEach((k, i) => { const x0 = (i % 4) * PT, y0 = Math.floor(i / 4) * PH;
      if (k !== 'floor') return paintPanel(c, k, x0, y0, PT, PH, { price: true });
      c.save(); c.translate(x0 + PT / 2, y0 + PH / 2); c.fillStyle = '#14284a'; c.beginPath(); c.arc(0, 0, PT * 0.48, 0, 7); c.fill(); c.strokeStyle = '#d8c48a'; c.lineWidth = PT * 0.02; c.stroke(); c.beginPath(); c.arc(0, 0, PT * 0.42, 0, 7); c.stroke();
      for (let r = 0; r < 16; r++) { c.save(); c.rotate(r / 16 * Math.PI * 2); c.fillStyle = r % 2 ? '#2a4470' : '#d8c48a'; c.beginPath(); c.moveTo(0, -PT * 0.4); c.lineTo(PT * 0.03, -PT * 0.3); c.lineTo(-PT * 0.03, -PT * 0.3); c.fill(); c.restore(); }
      c.restore(); emblem(c, 'gem', x0 + PT / 2, y0 + PH / 2 - PT * 0.02, PT * 0.42); c.fillStyle = '#f4fbff'; c.font = `700 ${Math.round(PT * 0.07)}px Georgia, serif`; c.textAlign = 'center'; c.fillText('KAASSAN · 1879', x0 + PT / 2, y0 + PH / 2 + PT * 0.24); });
    const ptex = deps.canvasTex(PT * 4, PH * ROWS, paintTiles); brandFonts().then(() => { const c = ptex.image && ptex.image.getContext && ptex.image.getContext('2d'); if (c) { paintTiles(c); ptex.needsUpdate = true; } });
    const PK = deps.kit(), tile = (k, w, h, x, y, z, ry = 0) => { const i = TILES.indexOf(k), geo = new THREE.PlaneGeometry(w, h), uv = geo.attributes.uv; const h0 = k === 'floor' ? (PH - PT) / 2 / PH : 0;
      for (let n = 0; n < uv.count; n++) uv.setXY(n, ((i % 4) + uv.getX(n)) / 4, 1 - (Math.floor(i / 4) + (uv.getY(n) ? h0 : 1 - h0)) / ROWS); PK.geo(geo, 0xffffff, x, y, z, 0, ry, 0); };
    for (const [k, x] of [['hutspot', -12.2], ['kaartier', -9.3], ['rolkaas', -6.4], ['rolkaas', -3.5], ['kaassan', -0.4]]) { B(2.5, 3.65, 0.1, 0xd8c48a, x, 2.15, -hd + 0.05); tile(k, 2.36, 3.5, x, 2.15, -hd + 0.12); }
    for (const [k, x] of [['omp', -11.0], ['patat', -7.8], ['rijkaard', -4.6]]) { B(1.95, 2.85, 0.24, 0x14140f, x, 1.43, -1.4); B(2.05, 0.12, 0.34, 0xd8c48a, x, 2.9, -1.4); tile(k, 1.78, 2.65, x, 1.45, -1.27); sol(x, -1.4, 1.95, 0.24); }
    B(1.9, 2.85, 0.24, 0x14140f, 12.4, 1.43, 0.3); B(2.0, 0.12, 0.34, 0xc8a050, 12.4, 2.9, 0.3); tile('heren', 1.74, 2.65, 12.4, 1.45, 0.43); sol(12.4, 0.3, 1.9, 0.24); // Kaassan Heren in the diamond boutique
    // ---- the shop-in-shops: each house its own floor, its partitions, a fascia with its name in its own type
    const FK = ['hutspot', 'kaartier', 'rolkaas', 'omp', 'patat', 'rijkaard', 'kaassan'], FW = deps.low ? 256 : 512, FH = Math.round(FW * 0.16);
    const paintF = (c) => FK.forEach((k, i) => paintFascia(c, k, 0, i * FH, FW, FH)), ftex = deps.canvasTex(FW, FH * FK.length, paintF);
    brandFonts().then(() => { const c = ftex.image && ftex.image.getContext && ftex.image.getContext('2d'); if (c) { paintF(c); ftex.needsUpdate = true; } });
    const FKT = deps.kit(), fascia = (k, w, h, x, y, z, rx = 0) => { const i = FK.indexOf(k), geo = new THREE.PlaneGeometry(w, h), uv = geo.attributes.uv; for (let n = 0; n < uv.count; n++) uv.setY(n, 1 - (i + (uv.getY(n) ? 0 : 1)) / FK.length); FKT.geo(geo, 0xffffff, x, y, z, rx); };
    // along the back wall: Hutspot, Kaartier and Rolkaas, each a booth with its campaign behind the case
    for (const [k, x0, x1, fl, wall, edge] of [['hutspot', -13.85, -10.75, 0x26262a, 0x141416, 0xf2c81a], ['kaartier', -10.75, -7.85, 0x6a1018, 0x8a1020, 0xe0b848], ['rolkaas', -7.85, -2.05, 0x0e3a24, 0x4a2e1a, 0xd8b040]]) {
      const cx = (x0 + x1) / 2, w = x1 - x0; B(w - 0.1, 0.02, 4.45, fl, cx, 0.012, -5.62);
      for (const px of [x0, x1]) if (px > -13.8) { B(0.14, 2.5, 2.6, wall, px, 1.25, -6.6); B(0.18, 0.08, 2.64, edge, px, 2.54, -6.6); }
      B(w, 0.62, 0.2, 0x1a1a1e, cx, 3.78, -5.3); B(w, 0.05, 0.24, edge, cx, 3.45, -5.3); fascia(k, w - 0.2, (w - 0.2) * 0.16 > 0.52 ? 0.52 : (w - 0.2) * 0.16, cx, 3.78, -5.19); }
    // the islands in the middle: Oude Mars Pikant, Patat Philippe and Rijkaard Mild round their totems
    for (const [k, x, fl] of [['omp', -11.0, 0x2a2c30], ['patat', -7.8, 0x3a2414], ['rijkaard', -4.6, 0x7a0e16]]) { B(2.8, 0.02, 2.9, fl, x, 0.012, -0.5); B(2.05, 0.46, 0.3, 0x1a1a1e, x, 3.2, -1.4); fascia(k, 1.95, 0.31, x, 3.2, -1.24); }
    // the Kaassan boutique: marble underfoot, a fascia hung from the ceiling on two rods
    B(8.6, 0.02, 5.2, 0xe8e4dc, 6.4, 0.012, 2.25); for (let i = 0; i < 9; i++) B(0.03, 0.022, 5.2, 0xd0cabc, 2.4 + i, 0.013, 2.25);
    K.box(6.7, 0.64, 0.1, 0x14284a, 6.4, 3.55, 2.3, 0, -0.6); K.box(6.8, 0.05, 0.16, 0xc8a050, 6.4, 3.27, 2.48, 0, -0.6); for (const s of [-1, 1]) B(0.02, 1.2, 0.02, 0x8a8e94, 6.4 + s * 3.0, 4.45, 2.2); fascia('kaassan', 6.5, 0.52, 6.4, 3.56, 2.36, -0.6); // tilted to the room
    { const geo = new THREE.PlaneGeometry(2.6, 2.6); geo.rotateX(-Math.PI / 2); const i = TILES.indexOf('floor'), uv = geo.attributes.uv, h0 = (PH - PT) / 2 / PH; for (let n = 0; n < uv.count; n++) uv.setXY(n, ((i % 4) + uv.getX(n)) / 4, 1 - (Math.floor(i / 4) + (uv.getY(n) ? h0 : 1 - h0)) / ROWS); PK.geo(geo, 0xffffff, 0, 0.03, 4.2); }
    // the video wall over the slijperij: the houses' commercials, one after the other
    B(5.9, 2.65, 0.12, 0x1a1a1e, 8.5, 2.05, -hd + 0.06); B(6.0, 0.1, 0.2, 0xd8c48a, 8.5, 3.42, -hd + 0.1);
    for (const [x, z] of [[-13.2, -6.8], [13.2, -2.6], [-13.2, 3.0]]) { K.cyl(0.32, 0.26, 0.6, 0xf4f0e6, x, 0.3, z, 10); K.geo(new THREE.IcosahedronGeometry(0.6, 0), 0x3e6a3a, x, 1.2, z, 0.3, 0.5, 0, 1, 1.25, 1); }
    const km = K.build(); if (km) { km.castShadow = !deps.low; g.add(km); }
    { const pm = PK.build(new THREE.MeshBasicMaterial({ map: ptex, toneMapped: false, color: 0xe0e0e0 })); if (pm) { pm.castShadow = false; g.add(pm); } }
    { const fm = FKT.build(new THREE.MeshBasicMaterial({ map: ftex, toneMapped: false, color: 0xeeeeee })); if (fm) { fm.castShadow = false; g.add(fm); } }
    { const lm = LT.build(new THREE.MeshBasicMaterial({ vertexColors: true, color: 0xffffff, toneMapped: false })) /* velvet plates and light lines, lit from inside */; if (lm) { lm.castShadow = false; g.add(lm); } }
    { const sm = SH.build(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.06, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); if (sm) { sm.castShadow = false; sm.receiveShadow = false; sm.renderOrder = 5; sm.userData.shafts = true; g.add(sm); } }
    const mm = M.build(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.6 })); if (mm) { mm.castShadow = false; g.add(mm); }
    const im = I.build(iceMaterial()); if (im) { im.castShadow = false; g.add(im); }
    const gm = GL.build(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.28, depthWrite: false })); if (gm) { gm.castShadow = false; g.add(gm); }
    mergeStatic(g, (o) => o === fl);
    // moving things, after the merge: the scaifes and the Kaasster
    for (const dk of discs) g.add(dk);
    const ads = makeAds(deps, deps.low ? 512 : 768, deps.low ? 216 : 324, { fps: deps.low ? 4 : 8 });
    { const vw = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 2.36), new THREE.MeshBasicMaterial({ map: ads.tex, toneMapped: false })); vw.position.set(8.5, 2.05, -hd + 0.13); g.add(vw); }
    // the pieces themselves, big, each turning on its own under the glass
    const spin = [], dispMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.35, emissive: 0x181410 });
    KITEMS.forEach((it, n) => { const [x, z] = SPOT[it.id], Kd = deps.kit(), Id = deps.kit(), outer = new THREE.Group(), inner = new THREE.Group();
      if (it.slot === 'horloge') { const S = 5.0; watchKit(Kd, it.look, -0.07 * S, 0, 0, Id, S); inner.rotation.set(-1.05, -Math.PI / 2, 0, 'XYZ'); outer.position.set(x, 1.45, z); }
      else if (it.slot === 'ring') { ringKit(Kd, it.look, 0, 0.03 * 6, 0, Id, 6); inner.rotation.x = -0.45; outer.position.set(x, 1.38, z); }
      else { pendantKit(Kd, it.look, 0, 0, 0, Id, 2.6); outer.position.set(x, 1.55, z); }
      for (const [kk, mt] of [[Kd, dispMat], [Id, iceMaterial()]]) { const m = kk.build(mt); if (m) { m.castShadow = false; m.receiveShadow = false; inner.add(m); } }
      outer.add(inner); g.add(outer); spin.push({ g: outer, ph: n * 1.3, watch: it.slot === 'horloge', id: it.id }); });
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), iceMaterial()); star.scale.set(1, 1.35, 1); star.position.set(0, 1.62, -2.2); g.add(star);
    const light = new THREE.PointLight(0xfff0d8, 0, RW * 1.2, 1.2); light.position.set(0, RH - 0.4, 0.5); g.add(light);
    const spot = new THREE.PointLight(0xdfefff, 0, 5, 2); spot.position.set(0, 3.2, -2.2); g.add(spot);
    room = { g, light, spot, discs, star, staff: {}, shoppers: [], sols, ads, spin, t: 0, shafts: null }; g.traverse((o) => { if (o.userData && o.userData.shafts) room.shafts = o; });
    interacts();
  }
  function shaft(SH, x, z) { SH.geo(new THREE.CylinderGeometry(0.22, 0.95, 3.4, 12, 1, true), 0xfff0c8, x, 1.05 + 1.7, z); } // a beam of light from the ceiling onto a vitrine
  function plaque(g, txt, x, z) { // a small brass-on-navy plaque on the vitrine front
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.3), deps.lam({ map: deps.signTex([{ t: txt.toUpperCase(), size: 30 }], '#14284a', '#e8d49a', 512, 96) })); m.position.set(x, 0.75, z + 0.01); g.add(m);
  }
  function people() {
    if (room.people) return; room.people = true;
    for (const [k, st] of Object.entries(STAFF)) { const p = deps.makePerson(st.look); p.position.set(st.at[0], 0, st.at[1]); p.rotation.y = st.ry; room.g.add(p); room.staff[k] = p; }
    const used = new Set();
    SHOPPERS.slice(0, deps.low ? 2 : 7).forEach((look, i) => { const p = deps.makePerson(look); let k = (i * 5) % LOOKAT.length; while (used.has(k)) k = (k + 1) % LOOKAT.length; used.add(k);
      p.position.set(LOOKAT[k][0], 0, LOOKAT[k][1]); p.rotation.y = Math.PI; room.g.add(p); room.shoppers.push({ p, at: k, path: [], wait: 2 + Math.random() * 8, sayCd: 6 + Math.random() * 20 }); });
    // the tour group at the far end of the slijperij glass, and their guide with her umbrella up
    const TOUR = [[10.4, -3.25, 0x2a5a9a], [11.3, -3.1, 0xf4f2ec], [12.2, -3.3, 0xe8202a], [11.0, -2.4, 0x3a9a4a]].slice(0, deps.low ? 1 : 4);
    room.tour = TOUR.map(([x, z, c], i) => { const p = deps.makePerson(mk({ fem: i % 2, skin: [0xf0c8a8, 0xe8c090, 0xd8a880, 0xf2d0b8][i], hair: [0x1a1410, 0x6a4a2a, 0x0d0b0a, 0xd8b860][i], hs: i % 2 ? 'long' : 'normal', body: i === 2 ? 'stocky' : 'slim', shirt: c, pants: 0x2a2c34, sleeves: 'short', glasses: i === 2 ? 1 : 0 }));
      p.position.set(x, 0, z); p.rotation.y = Math.PI; room.g.add(p); return { p, cd: 3 + i * 4 }; });
    if (!deps.low) { const gd = deps.makePerson(mk({ fem: 1, skin: 0xe8b890, hair: 0x6a3a1a, hs: 'big', body: 'slim', shirt: 0xe8a33d, pants: 0x1a1a1e, calm: 0.4 })); gd.position.set(12.6, 0, -1.9); gd.rotation.y = -Math.PI * 0.75; room.g.add(gd); room.guide = gd;
      const um = new THREE.Group(); um.add(new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.2, 5), deps.lam({ color: 0x2a2a2a }))); const top = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.25, 8, 1, true), deps.lam({ color: 0xe8a33d, side: THREE.DoubleSide })); top.position.y = 0.65; um.add(top); um.position.set(12.9, 1.6, -1.9); room.g.add(um); }
    // Gerrit, the guard, by the door: arms folded, eyes on the vitrines
    const gu = deps.makePerson(mk({ skin: 0xd8a880, hair: 0x1a1410, hs: 'buzz', body: 'stocky', shirt: 0x1a1a1e, pants: 0x1a1a1e, under: 0xf4f2ec, buttons: 1, calm: 1 })); gu.position.set(2.8, 0, 6.9); gu.rotation.y = Math.PI; room.g.add(gu); room.guard = gu;
  }
  function walkers(dt) { // the shoppers: look a while, then walk the aisles to another vitrine nobody stands at
    const taken = new Set(room.shoppers.map((w) => w.to ?? w.at));
    for (const w of room.shoppers) {
      const p = w.p;
      if (w.path.length) { const [tx, tz] = w.path[0], dx = tx - p.position.x, dz = tz - p.position.z, d = Math.hypot(dx, dz), v = 1.05;
        if (d < 0.08) { w.path.shift(); if (!w.path.length) { w.at = w.to; w.to = undefined; w.wait = 5 + Math.random() * 9; } }
        else { const st = Math.min(d, v * dt); p.position.x += dx / d * st; p.position.z += dz / d * st; const want = Math.atan2(dx, dz); let da = want - p.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); p.rotation.y += da * Math.min(1, dt * 8); }
        deps.animate(p, w.path.length ? 1.05 : 0, dt); continue; }
      let da = Math.PI - p.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); p.rotation.y += da * Math.min(1, dt * 5); deps.animate(p, 0, dt); // turned to the vitrine
      w.sayCd -= dt; if (w.sayCd <= 0 && deps.say) { w.sayCd = 14 + Math.random() * 22; deps.say(p, SAYS[Math.floor(Math.random() * SAYS.length)], '#d8c48a'); }
      w.wait -= dt; if (w.wait > 0) continue;
      const free = LOOKAT.map((_, k) => k).filter((k) => !taken.has(k)); if (!free.length) { w.wait = 4; continue; }
      const to = free[Math.floor(Math.random() * free.length)], A = LOOKAT[w.at], Bk = LOOKAT[to];
      w.path = [[NODES[A[2]][0], NODES[A[2]][1]], ...route(A[2], Bk[2]).map((n) => NODES[n]), [Bk[0], Bk[1]]]; w.to = to; taken.add(to);
    }
    if (room.tour) for (const tw of room.tour) { deps.animate(tw.p, 0, dt); tw.cd -= dt; if (tw.cd <= 0 && deps.say) { tw.cd = 9 + Math.random() * 14; deps.say(tw.p, TOUR_SAYS[Math.floor(Math.random() * TOUR_SAYS.length)], '#f4fbff'); } }
    if (room.guide) deps.animate(room.guide, 0, dt); if (room.guard) deps.animate(room.guard, 0, dt);
  }

  // ---- in and out
  function enter() {
    if (!openNow()) { deps.toast('KAASSAN DIAMONDS', `Gesloten. Open every day from ${OPEN[0]}:00 to ${OPEN[1]}:00. The diamonds sleep in the vault.`, 3); return; }
    if (!room) buildRoom();
    deps.beep(1568, 0.06, 'sine', 0.035); setTimeout(() => deps.beep(2093, 0.1, 'sine', 0.03), 90);
    transit.go(() => {
      prev = { bounds: deps.bounds() }; inside = true; S().visits++;
      room.g.visible = true; room.light.intensity = 2.6; room.spot.intensity = 3; people();
      if (!room.warmed) { room.warmed = true; viewer.warm([byId.ks_rijkaard, byId.ks_kaasslijpsel], [0, RD / 2 - 2.2]); }
      player.position.set(OX, 0, OZ + RD / 2 - 1.0); player.rotation.y = Math.PI;
      deps.setBounds({ x0: OX - RW / 2 + 0.4, x1: OX + RW / 2 - 0.4, z0: OZ - RD / 2 + 0.4, z1: OZ + RD / 2 - 0.25 }); deps.snapCam();
      deps.toast('KAASSAN DIAMONDS', `The Horlogesalon on the left, the Diamantzaal on the right, the Slijperij behind the glass. ${toured() ? '<b>Rondleidingskorting today: 5% off.</b>' : 'Moos gives the free rondleiding.'}`, 5);
    }, { label: 'Kaassan Diamonds', theme: 'room' });
  }
  function leave() {
    if (!inside) return; viewer.stop(); endTry(); deps.beep(1568, 0.05, 'sine', 0.03);
    const p = prev; transit.go(() => { inside = false; room.g.visible = false; room.light.intensity = 0; room.spot.intensity = 0; deps.setBounds(p ? p.bounds : null); player.position.set(front.door.x, 0, front.door.z - 0.3); player.rotation.y = 0; prev = null; deps.snapCam(); deps.save(); });
  }

  // ---- looking, trying on, buying, selling back
  const rankOK = (it) => (deps.rank() | 0) >= (it.rank || 0);
  const wearing = (it) => !!(kk() && kk().wornId(it.slot) === it.id);
  function endTry() { if (!tryOn) return; tryOn = null; if (kk()) kk().applyAcc(); }
  function face(who) { const p = room.staff[who]; if (p) p.rotation.y = Math.atan2(player.position.x - OX - p.position.x, player.position.z - OZ - p.position.z); }
  function item(it) {
    const who = it.hall === 'w' ? 'bram' : 'dia', name = STAFF[who].name, p = priceOf(it), own = owns(it.id); face(who);
    const perks = Object.keys(it.perk).map((k) => PERK_TXT[k] || k).join(', ');
    const head = `<b>${it.name}</b> · ${it.brand}<br><small>${it.desc}<br>While worn: ${perks}.</small><br>`;
    if (own) { const on = wearing(it);
      return deps.choice(name, head + `<small>Yours, with its Kaassan certificate. ${on ? 'You are wearing it.' : 'In your jewellery box.'}</small>`, [on ? 'Take it off' : 'Wear it now', 'Leave it'], (i) => { if (i === 0 && kk()) kk().wearAcc(it.id, !on); }); }
    if (!rankOK(it)) return deps.choice(name, head + `<small>${pick(['This one is shown to established collectors only, meneer.', 'We keep this one for clients we know very well. Come back with a bigger name.'])} (rank <b>${RANKS[it.rank]}</b>)</small>`, ['I understand'], () => {});
    const can = state.money >= p, was = p !== it.price ? ` <s>${fmt(it.price)}</s> <small>(rondleidingskorting)</small>` : '';
    deps.choice(name, head + `<b>${fmt(p)}</b>${was}`, [can ? `Buy it: ${fmt(p)}` : `${fmt(p)} (you have ${fmt(state.money)})`, 'Try it on', 'No, thank you'], (i) => {
      if (i === 0 && can) buy(it, p);
      else if (i === 1) { tryIt(it); deps.toast('DE SPIEGEL', `${it.name}, on Eddy. ${pick(['It catches the light. It catches everything.', 'Shooki would want a photo. Then a loan.', 'Pa would ask if it tells the time better than his Casio.'])}`, 3); }
    });
  }
  function tryIt(it, keep) { if (!kk()) return; tryOn = it.id; kk().applyAcc({ [it.slot]: it.id }); if (it.slot === 'ketting') { const wo = deps.woning && deps.woning(); if (wo && kk().chain) wo.applyOutfit(); } if (!keep) setTimeout(() => { if (tryOn === it.id) endTry(); }, 8000); }
  function buy(it, p) {
    const s = S(); if (state.money < p || owns(it.id) || !kk()) return;
    deps.addMoney(-p); s.spent += p; tryOn = null; kk().grant(it.id, true); if (it.slot === 'ketting') { const wo = deps.woning && deps.woning(); if (wo) wo.applyOutfit(); }
    const rep = Math.max(10, Math.round(p / 2000)); if (deps.addRep) deps.addRep(rep); if (deps.kadeRep) deps.kadeRep(2, 'bought at Kaassan');
    deps.beep(1760, 0.08, 'triangle', 0.05); setTimeout(() => deps.beep(2349, 0.14, 'triangle', 0.04), 110);
    deps.save();
    deps.toast('GEKOCHT', `${it.name}, ${fmt(p)}, with a Kaassan certificate. Eddy wears it out of the door. The street notices: +${rep} rep.`, 5);
    if (deps.onBuy) deps.onBuy(it, p);
  }
  function inruil() { // sell a Kaassan piece back to the house
    const mine = KITEMS.filter((it) => owns(it.id)); face('dia');
    if (!mine.length) return deps.dialogue([['Mevrouw Diamantina', 'Inruilen? We buy back what we sold, meneer, at sixty percent, with the certificate. You have nothing of ours yet. Yet.']]);
    deps.choice('Mevrouw Diamantina', 'We buy back our own pieces at <b>60%</b> of the list price, cash, no questions. Well, one question: are you sure?', [...mine.map((it) => `${it.name}: ${fmt(it.price * BUYBACK)}`), 'Never mind'], (i) => {
      const it = mine[i]; if (!it) return;
      deps.choice('Mevrouw Diamantina', `<b>${it.name}</b> for <b>${fmt(it.price * BUYBACK)}</b>? Moos will polish it and it goes back in the vitrine.`, ['Yes, sell it', 'No, I keep it'], (j) => {
        if (j !== 0 || !owns(it.id)) return; kk().revoke(it.id); deps.addMoney(Math.round(it.price * BUYBACK)); S().sold += 1; deps.save(); deps.beep(880, 0.08, 'triangle', 0.04);
        deps.toast('INGERUILD', `${it.name} sold back to Kaassan: +${fmt(it.price * BUYBACK)}.`, 3.5);
      });
    });
  }
  function diamantina() {
    const s = S(); face('dia');
    deps.choice('Mevrouw Diamantina', `Welcome to Kaassan, meneer${s.visits > 3 ? ' Eddy' : ''}. Diamonds cut in this building since 1879.${toured() ? ' You did the tour today: <b>5% off</b> everything.' : ' Have you done the rondleiding? Moos is in the Slijperij.'}<br><small>Spent here: <b>${fmt(s.spent)}</b></small>`,
      ['What do you sell?', 'Inruilen (sell back)', 'My jewellery', 'Thank you'], (i) => {
        if (i === 0) deps.dialogue([['Mevrouw Diamantina', 'Watches on the left with Bram: Hutspot, Kaartier, Rolkaas, Oude Mars Pikant, Patat Philippe, and for one or two clients, Rijkaard Mild. Diamonds here with me: rings, and pendants for the chain.'], ['Mevrouw Diamantina', 'Glasses and suits you buy at De Kaaskorf, meneer. We do not do glasses. We do not do anything that does not sparkle.'], ['Eddy Jr.', '(Pa bought Ma\'s ring here. Second-hand. He still says it was the best deal of his life. Ma says the same about Pa. Second-hand.)']]);
        else if (i === 1) inruil();
        else if (i === 2 && kk()) kk().accMenu();
      });
  }
  function bram() {
    face('bram');
    deps.dialogue([['Horlogier Bram', pick([
      'A watch is the only jewellery a man can wear without explaining himself, meneer. The Hutspot, he will have to explain.',
      'Rolkaas? Waiting lists everywhere. Here? I have two in the back. Do not tell Rotterdam.',
      'The Koninklijke Eik. Eight screws. Each one turned by hand by a man called Fritz. He is ninety. Buy one before Fritz retires.',
      'Rijkaard Mild weighs thirty grams. It costs about a euro a milligram. Sorry. A Wilder.',
      'Patat Philippe. You do not buy it for you. You buy it so your son can sell it.'])]]);
  }
  function tour() {
    face('moos'); const s = S(), d = deps.day() | 0;
    if (s.tour === d) return deps.dialogue([['Moos de slijper', pick(['Again? You were here this morning, jongen. Come tomorrow, I will show you the dop.', 'One tour a day. My knees do not do two. Go spend your korting at Bram\'s.'])]]);
    deps.dialogue([
      ['Moos de slijper', 'Welkom in de Slijperij. Fifty-one years at this bench. My father before me, his father before him. Same wheel, new motor.'],
      ['Moos de slijper', 'This is the scaife: cast iron, olive oil and diamond dust. It turns three thousand times a minute. Only diamond cuts diamond. Remember that, it is on the exam.'],
      ['Moos de slijper', 'A brilliant has fifty-seven facets. I put them on one by one, with this dop. Two days for one carat. Two weeks for the Kaasster in the hall.'],
      ['Moos de slijper', 'The four C\'s: carat, colour, clarity, cut. At Kaassan there is a fifth: cheese. Old Kaassan was a cheese trader. He cut his first stone like a wedge of Gouda, for a joke. Now it is the house cut: the Kaasslijpsel.'],
      ['Eddy Jr.', 'And the tour ends... in the shop?'],
      ['Moos de slijper', 'Every tour in Amsterdam ends in the shop, jongen. Ours gives you five percent for listening. Today only. Bram knows.'],
    ], () => { s.tour = d; s.tours++; if (deps.addRep) deps.addRep(5); if (deps.kadeRep) deps.kadeRep(1, 'took the Kaassan tour'); deps.save(); deps.toast('RONDLEIDING', 'Free tour done: +5 rep and <b>5% off</b> in the showroom for the rest of today.', 4); });
  }
  // ---- the close look (js/kaassanview.js): the assistant brings the piece to a tray, the camera comes down to it
  function staffPath(from, to) { const near = ([x, z]) => NODES.reduce((b, n, i) => (Math.hypot(n[0] - x, n[1] - z) < Math.hypot(NODES[b][0] - x, NODES[b][1] - z) ? i : b), 0);
    const a = near(from), b = near(to); return [NODES[a].slice(), ...route(a, b).map((n) => NODES[n].slice()), to.slice()]; }
  const viewer = createViewer({ camera: deps.camera, THREE, player, state, room: () => room, OX, OZ, kits: { watchKit, ringKit, pendantKit }, kit: deps.kit, iceMaterial,
    priceOf, owns, wearing: (it) => wearing(it), rankOK: (it) => rankOK(it), rankName: (it) => RANKS[it.rank || 0], buy: (it, p) => buy(it, p), tryIt: (it, keep) => tryIt(it, keep), endTry: () => endTry(),
    wearAcc: (id, on) => kk() && kk().wearAcc(id, on), say: (p, t, c) => deps.say && deps.say(p, t, c), clock: () => ((deps.day() | 0) * 86400 + (deps.hour() % 24) * 3600), path: staffPath, animate: deps.animate, beep: deps.beep, low: deps.low });
  function view(it) { const [x, z] = SPOT[it.id], st = VST[it.hall === 'w' ? STYLE_OF[it.brand] : 'kaassan']; viewer.start(it, [x, z], it.hall === 'w' ? 'bram' : 'dia', st.plate, st.trim); }
  let inOn = false;
  function interacts() {
    if (inOn) return; inOn = true;
    const at = (x, z) => () => (inside ? new THREE.Vector3(OX + x, 0, OZ + z) : new THREE.Vector3(0, -99, 0));
    const ok = () => inside && !deps.busy() && !viewer.active();
    deps.addInteract({ pos: at(0, RD / 2 - 0.4), r: 1.6, enabled: ok, label: () => 'Naar buiten · de Kipkruidenkade', act: leave });
    for (const it of KITEMS) { const [x, z] = SPOT[it.id];
      deps.addInteract({ pos: at(x, z + 0.95), r: 1.0, enabled: ok, label: () => `${it.name} · ${owns(it.id) ? (wearing(it) ? 'wearing it' : 'yours') : fmt(priceOf(it))} · bekijken`, act: () => view(it) }); }
    deps.addInteract({ pos: at(11.0, 5.0), r: 1.5, enabled: ok, label: () => 'Mevrouw Diamantina · inruilen, informatie', act: diamantina });
    deps.addInteract({ pos: at(-8.2, 4.0), r: 1.5, enabled: ok, label: () => 'Horlogier Bram · praten', act: bram });
    deps.addInteract({ pos: at(7.0, -3.2), r: 1.6, enabled: ok, label: () => (toured() ? 'Moos de slijper · rondleiding (done today)' : 'Moos de slijper · gratis rondleiding'), act: tour });
    deps.addInteract({ pos: at(0, -0.6), r: 1.3, enabled: ok, label: () => 'De Kaasster · bekijken', act: () => deps.dialogue([['Eddy Jr.', pick(['(The Kaasster. 104 carats, yellow, cut like a wedge of cheese. The card says NOT FOR SALE. In smaller letters: "make an offer".)', '(If I owned that, Pa would finally believe the spice business is real.)'])]]) });
    deps.addInteract({ pos: at(2.8, 6.2), r: 1.2, enabled: ok, label: () => 'Gerrit · beveiliging', act: () => deps.dialogue([['Gerrit', pick(['Kijken mag. Aanraken niet. Ik zie alles, meneer. Ook dat.', 'Twintig jaar bij Kaassan. Twee keer een inbraak. Twee keer was ik er. Twee keer waren zij er slechter aan toe.', 'That footballer comes in every week. Never buys. Always tries on the Rijkaard. I count the screws when he leaves.'])]]) });
    deps.addInteract({ pos: at(12.6, -1.2), r: 1.3, enabled: () => ok() && !!(room && room.guide), label: () => 'Gids Ingrid · rondleiding', act: () => deps.dialogue([['Gids Ingrid', pick(['Group seventeen, from Osaka. They have photographed every diamond twice and Moos three times.', 'After this: the cheese museum, the clog factory and a canal boat. In that order. Every day. Help me.', 'Stay together please! Gary! GARY. Away from the Kaasster.'])]]) });
    deps.addInteract({ pos: at(-12.4, 5.4), r: 1.2, enabled: ok, label: () => 'Koffie & stroopwafel · gratis', act: () => deps.toast('KOFFIEHOEK', pick(['A free coffee and a stroopwafel on the cup. The cheapest thing in the building, and the best.', 'Stroopwafel number three. The guard is counting.']), 2.5) });
  }
  function update(dt) {
    if (front && !inside && !deps.away()) { const dx = player.position.x - CX, dz = player.position.z - deps.FAR.front; if (dx * dx + dz * dz < 1800) streetClock(); }
    if (front && front.portier && !inside && !deps.away()) { const dx = player.position.x - front.portier.position.x, dz = player.position.z - front.portier.position.z; if (dx * dx + dz * dz < 900) deps.animate(front.portier, 0, dt); }
    if (!inside || !room) return;
    for (const dk of room.discs) dk.rotation.y += dt * 30; room.star.rotation.y += dt * 0.6;
    room.t += dt; if (!DBG.includes('nospin')) for (const sp of room.spin) sp.g.rotation.y = sp.watch ? Math.sin(room.t * 0.5 + sp.ph) * 0.7 : room.t * 0.6 + sp.ph;
    if (!DBG.includes('noads')) room.ads.tick(dt);
    for (const [k, p] of Object.entries(room.staff)) if (!(viewer.busyWith && viewer.busyWith(k))) deps.animate(p, 0, dt); walkers(dt); viewer.update(dt);
  }
  function streetClock() { // the green clock on the kade shows game time; redrawn once a game minute
    const c = front.clock, hr = deps.hour() % 24, min = Math.floor(hr * 60); if (min === c.min) return; c.min = min;
    const g = c.cv.getContext('2d'), S = c.cv.width; g.fillStyle = '#0b4a2c'; g.fillRect(0, 0, S, S);
    watch2D(g, S / 2, S / 2, S * 0.62, { shape: 'round', cs: '#e8c86a', dial: '#f4efe4', band: 'rgba(0,0,0,0)', hand: '#1a1a1a' }, hr * 3600);
    g.fillStyle = '#0b4a2c'; g.font = `700 ${Math.round(S * 0.07)}px Georgia, serif`; g.textAlign = 'center'; g.fillText('ROLKAAS', S / 2, S * 0.36); emblem(g, 'crown', S / 2, S * 0.27, S * 0.1, '#c8a040');
    c.tex.needsUpdate = true;
  }
  const camFocus = (p) => new THREE.Vector3(OX * 0.4 + p.x * 0.6, 0, (OZ - 2.4) * 0.4 + p.z * 0.6);
  const camHeight = () => (deps.low ? 12.5 : 11.5);
  buildFront();
  homeAbris();
  // a district town asks for its shelters while it builds (js/wijk.js deps.extras): returns what it built, so the town can hide it
  function townAbris(spots) { return spots.map((sp, i) => abri(sp.x, sp.z, sp.face, [(i * 3 + 1) % CAMPS.length, (i * 3 + 5) % CAMPS.length], sp.line || '2')); }
  return { cam: (dt, cp, cl) => inside && viewer.cam(dt, cp, cl), view, viewer, townAbris, enter, leave, update, inside: () => inside, camFocus, camHeight, KITEMS, buy, inruil, priceOf, get front() { return front; }, debugIn: () => { if (!room) buildRoom(); inside = true; prev = prev || { bounds: deps.bounds() }; room.g.visible = true; room.light.intensity = 2.6; room.spot.intensity = 3; people(); player.position.set(OX, 0, OZ + 3); deps.setBounds({ x0: OX - RW / 2 + 0.4, x1: OX + RW / 2 - 0.4, z0: OZ - RD / 2 + 0.4, z1: OZ + RD / 2 - 0.25 }); deps.snapCam(); } };
}
