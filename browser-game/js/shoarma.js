// De Zandwijk, de shoarmastraat (Tristan 2026-12-06: "in the Paravim district focus on shoarma shops with Arab logos and
// Dutch ondertitel like 'lekker goedkoop', 'beste kwaliteit'"). Amsterdam-West has a grill on every corner, so here the
// shoarma zaak is the main business of the street:
//   SHOPS      invented shoarma and grill names, each with its own logo: the name in Arabic in a calligraphic hand (gold on the
//              shop's colour, letters stretched with tatweel the way sign painters do), a little picture in a medallion, the
//              name in Latin letters and a Dutch ondertitel on a ribbon. Some carry a price burst: they undercut each other.
//   logo()     paints that logo on a canvas (main.js house() puts it over the shop front instead of the plain fascia board)
//   SAND_SIGNS the sign list for the district: mostly shoarma, a theehuis, a bakker, the kruidenbazaar
//   touts      createShoarmaWijk(): a man in an apron in front of the zaken nearest Eddy shouts the street sales patter at
//              him ("Hé vriend! Broodje shoarma, drie Wilders!") and at the zaak next door. Loud, pushy, competitive, all in
//              good fun: it is a price war, not a fight. [E] gets his whole pitch and an opinion about the neighbours.
//   zandLook() who walks here: an ordinary mixed Amsterdam-West crowd. Some men in a djellaba or thobe (with a kufi now and
//              then), most in jeans and jackets; some women in a headscarf, most not; every skin tone with every outfit.
//   buurtMoskee() a small neighbourhood mosque in a row of shops (the big one is a landmark, js/landmarks.js 'moskee')
// The Paravim clan itself stays what it was (js/mission.js, the levels): the hot-headed faction. The street is not.
import { mk } from './buurtfolk.js';
import { PORSJEE } from './henk.js';

// ---------------------------------------------------------------- what is parked and driving here (Tristan 2026-12-06: "they all have fancy
// SUVs and sports cars, all detailed models")
// Side profiles for js/vehicles.js makeCar (x forward, y up) with M.fancy (clean paint, body-colour bumpers, no stripes) and an
// extra(c) that adds what makes each one that car: roof rails and running boards, a spare wheel on the back door, quad exhausts,
// a light bar across the tail, daytime running lights, a glass roof, splitters, diffusers and spoilers. makeCar merges the extras
// with the rest, so a fancy car is the same five draw calls as a Kadett.
const mat = (c, color, metal = 0.1, rough = 0.5) => new c.THREE.MeshStandardMaterial({ color, metalness: metal, roughness: rough });
function trim(c, o) {
  const { box, cyl, K, pm, L, Lb, top, W, noseX, tailX } = c, RED = mat(c, 0xd8141c), WHITE = mat(c, 0xf4f8ff), mid = (L - Lb) / 2;
  for (const z of o.ex || []) { cyl(0.05, 0.055, 0.18, K.chrome, 10, -Lb - 0.03, o.exY || 0.3, z, 'x'); cyl(0.036, 0.036, 0.185, K.black, 8, -Lb - 0.032, o.exY || 0.3, z, 'x'); } // exhaust tips
  if (o.bar) box(0.03, 0.05, W - 0.56, RED, tailX(o.bar) - 0.012, o.bar, 0); // a light bar across the tail
  if (o.drl) for (const s of [1, -1]) { box(0.05, 0.075, 0.44, K.lens, noseX(o.drl) + 0.0, o.drl, s * (W / 2 - 0.32)); box(0.03, 0.02, 0.44, WHITE, noseX(o.drl - 0.06) + 0.006, o.drl - 0.06, s * (W / 2 - 0.32)); } // slim LED headlamps with a running-light strip
  if (o.bar) for (const s of [1, -1]) box(0.05, 0.085, 0.42, RED, tailX(o.bar) - 0.004, o.bar, s * (W / 2 - 0.3)); // and slim tail lamps
  if (o.pano) { box(o.pano[1], 0.014, W * 0.56, K.black, o.pano[0], top + 0.008, 0); box(o.pano[1] - 0.1, 0.02, W * 0.5, K.glass, o.pano[0], top + 0.012, 0); } // a glass roof
  if (o.rails) for (const s of [1, -1]) { box(o.rails[1], 0.035, 0.045, K.chrome, o.rails[0], top + 0.07, s * (W / 2 - 0.17)); for (const e of [-0.45, 0.45]) box(0.08, 0.07, 0.045, K.chrome, o.rails[0] + e * o.rails[1], top + 0.035, s * (W / 2 - 0.17)); }
  if (o.steps) for (const s of [1, -1]) box(L + Lb - 2.3, 0.05, 0.17, K.chrome, mid, 0.37, s * (W / 2 + 0.05)); // running boards
  if (o.flares) for (const wx of [L - 0.72, -Lb + 0.72]) for (const s of [1, -1]) { const fl = new c.THREE.Mesh(new c.THREE.TorusGeometry(o.flares + 0.1, 0.045, 6, 14, Math.PI), K.black); fl.position.set(wx, o.flares, s * (W / 2 + 0.01)); c.g.add(fl); } // black wheel-arch flares
  if (o.split) { box(0.16, 0.03, W - 0.16, K.black, L + 0.06, 0.29, 0); for (const s of [1, -1]) box(0.05, 0.14, 0.42, K.black, noseX(0.44) + 0.004, 0.44, s * (W / 2 - 0.36)); } // splitter and intakes
  if (o.diff) { box(0.1, 0.13, W - 0.5, K.black, -Lb - 0.03, 0.31, 0); for (let i = -2; i <= 2; i++) box(0.14, 0.11, 0.02, K.steel, -Lb - 0.04, 0.3, i * 0.2); } // diffuser fins
  if (o.lip) box(0.16, 0.035, W - 0.24, o.lipBlack ? K.black : pm, o.lipX ?? -Lb + 0.12, o.lip, 0); // a spoiler lip on the tail (or the roof's edge)
  if (o.vents) for (const s of [1, -1]) box(0.5, 0.02, 0.14, K.black, o.vents[0], o.vents[1], s * 0.34); // bonnet vents
  if (o.side) for (const s of [1, -1]) box(o.sideBig ? 0.55 : 0.3, o.sideBig ? 0.26 : 0.16, 0.02, K.black, o.side, o.sideBig ? 0.56 : 0.62, s * (W / 2 + 0.006)); // side intakes
  if (o.ind) for (const s of [1, -1]) box(0.16, 0.06, 0.09, K.amber, o.ind[0], o.ind[1], s * (W / 2 - 0.2)); // the G's indicators on top of the wings
  if (o.strip) for (const s of [1, -1]) box(L + Lb - 1.9, 0.07, 0.03, K.black, mid, o.strip, s * (W / 2 + 0.012)); // and its rubbing strip
  if (o.star) { cyl(0.1, 0.1, 0.02, K.chrome, 18, noseX(o.star) + 0.02, o.star, 0, 'x'); cyl(0.07, 0.07, 0.024, K.black, 14, noseX(o.star) + 0.02, o.star, 0, 'x'); cyl(0.02, 0.02, 0.03, K.chrome, 6, noseX(o.star) + 0.022, o.star, 0, 'x'); }
  if (o.spare) { cyl(0.37, 0.37, 0.2, K.black, 18, -Lb - 0.13, 1.08, 0, 'x'); cyl(0.31, 0.31, 0.03, K.chrome, 18, -Lb - 0.235, 1.08, 0, 'x'); cyl(0.12, 0.12, 0.035, K.black, 12, -Lb - 0.24, 1.08, 0, 'x'); }
  if (o.frog) for (const s of [1, -1]) { cyl(0.13, 0.13, 0.05, K.chrome, 14, 1.74, 0.74, s * 0.58, 'x'); cyl(0.105, 0.105, 0.06, K.lens, 12, 1.75, 0.74, s * 0.58, 'x'); } // the 911's round lamps
  if (o.ledbar) box(0.06, 0.05, W * 0.6, WHITE, L - 1.0, top + 0.05, 0); // a light bar on the roof
}
// The shapes (Tristan 2026-12-06: "more shapes like the actual cars"): each side profile follows the car it is a parody of.
// Points run rear-bottom, front-bottom, then up the nose and back over the bonnet, windscreen, roof and tail.
export const FANCY_CARS = [
  // the G: a box. Upright grille, flat bonnet, a windscreen that hardly leans, a flat roof, a vertical back door with the spare wheel on it
  { n: 'Geländekaas G63', W: 1.98, r: 0.05, wr: 0.42, tum: 0.03, taper: [0.07, 0.05], fancy: true, lights: 'round', body: [[-2.3, 0.5], [2.3, 0.5], [2.34, 1.12], [2.2, 1.2], [1.25, 1.26], [0.98, 1.98], [-2.22, 2.0], [-2.3, 1.2]], glass: [[1.08, 1.3], [0.92, 1.9], [-2.1, 1.92], [-2.16, 1.3]],
    d: { ws: [4, 5], rw: [7, 6, 0.3, 0.92], hood: [3, 4], grille: 'slats', gw: 0.9, gh: 0.3, gy: 0.86 }, extra: (c) => trim(c, { ex: [0.6, 0.75, -0.6, -0.75], exY: 0.44, rails: [-0.6, 2.8], steps: 1, flares: 0.44, spare: 1, star: 0.86, ind: [2.0, 1.25], strip: 1.02 }) },
  // the Range: a long clamshell bonnet, a raked screen, a roof that falls gently to the back, a sloping tailgate, short overhangs
  { n: 'Rangekaas Sport', W: 2.0, r: 0.12, wr: 0.42, tum: 0.12, fancy: true, lights: 'none', body: [[-2.4, 0.45], [2.35, 0.45], [2.45, 0.95], [2.3, 1.1], [1.15, 1.2], [0.35, 1.74], [-1.7, 1.68], [-2.3, 1.3], [-2.45, 1.05]], glass: [[1.05, 1.24], [0.36, 1.67], [-1.68, 1.62], [-2.2, 1.26]],
    d: { ws: [4, 5], rw: [7, 6, 0.1, 0.9], hood: [3, 4], grille: 'slats', gw: 1.1, gh: 0.16, gy: 0.84 }, extra: (c) => trim(c, { ex: [0.6, -0.6], exY: 0.38, bar: 0.92, drl: 0.82, pano: [-0.65, 1.6], rails: [-0.65, 1.7], flares: 0.44, vents: [1.7, 1.17], side: 1.0, lip: 1.71, lipX: -1.72, lipBlack: 1, diff: 1 }) },
  // the Urus: a wedge on big wheels. A low pointed nose, a steep screen, the roof peaks early and falls away in a fastback to a high, short tail
  { n: 'Uruskaas', W: 2.02, r: 0.1, wr: 0.43, tum: 0.14, fancy: true, lights: 'none', body: [[-2.4, 0.42], [2.45, 0.42], [2.55, 0.78], [2.2, 0.98], [1.2, 1.12], [0.2, 1.6], [-0.7, 1.62], [-2.05, 1.25], [-2.45, 1.15]], glass: [[1.05, 1.15], [0.2, 1.54], [-0.7, 1.56], [-1.8, 1.27]],
    d: { ws: [4, 5], rw: [7, 6, 0.1, 0.85], hood: [3, 4], boot: [8, 7], grille: 'intake', gw: 1.4, gh: 0.26, gy: 0.56 }, extra: (c) => trim(c, { ex: [0.5, 0.64, -0.5, -0.64], exY: 0.36, bar: 1.02, drl: 0.7, pano: [-0.25, 0.7], flares: 0.45, split: 1, diff: 1, lip: 1.19, vents: [1.7, 1.07], side: -1.2 }) },
  // the 911: Henk's shape, the round lamps on the wings and the engine at the back
  { ...PORSJEE, n: 'Porsjee 911 Turbo', fancy: true, extra: (c) => trim(c, { ex: [0.3, 0.42, -0.3, -0.42], exY: 0.28, bar: 0.68, frog: 1, split: 1, diff: 1, flares: 0.34 }) },
  // the Lambo: one line from the tip of the nose to the top of the screen, the cabin far forward, a flat engine deck, a chopped tail
  { n: 'Lambokaas', W: 2.02, r: 0.05, wr: 0.35, tum: 0.2, taper: [0.24, 0.08], fancy: true, lights: 'none', body: [[-2.2, 0.25], [2.2, 0.25], [2.4, 0.42], [1.2, 0.72], [0.1, 1.12], [-0.6, 1.12], [-1.5, 0.9], [-2.25, 0.82]], glass: [[1.0, 0.78], [0.1, 1.07], [-0.55, 1.07], [-0.95, 0.9]],
    d: { ws: [3, 4], rw: [6, 5, 0.2, 0.8, 0.8], louvre: true, hood: [2, 3], grille: 'intake', gw: 1.3, gh: 0.1, gy: 0.34 }, extra: (c) => trim(c, { ex: [0.12, 0.26, -0.12, -0.26], exY: 0.42, bar: 0.7, drl: 0.37, split: 1, diff: 1, side: -1.1, sideBig: 1, flares: 0.35, lip: 0.86 }) },
  // the GT: a bonnet that goes on for ever, the cabin sitting on the back wheels, a fastback, a stub of a tail
  { n: 'Kaas GT', W: 1.96, r: 0.14, wr: 0.36, tum: 0.16, taper: [0.2, 0.14], fancy: true, lights: 'none', body: [[-2.25, 0.28], [2.4, 0.28], [2.55, 0.6], [2.2, 0.78], [0.2, 0.92], [-0.55, 1.28], [-1.15, 1.28], [-2.0, 0.98], [-2.3, 0.88]], glass: [[0.05, 0.96], [-0.55, 1.23], [-1.12, 1.23], [-1.75, 0.99]],
    d: { ws: [4, 5], rw: [7, 6, 0.1, 0.9], hood: [3, 4], boot: [8, 7], grille: 'slats', gw: 1.0, gh: 0.2, gy: 0.48 }, extra: (c) => trim(c, { ex: [0.4, 0.54, -0.4, -0.54], exY: 0.28, bar: 0.78, drl: 0.52, split: 1, diff: 1, lip: 0.93, vents: [1.3, 0.87], side: 1.1, star: 0.48, flares: 0.37 }) },
];
export const FANCY_PAINT = [0xf2f2f0, 0xa8aeb4, 0x1a1c20, 0xc8102e, 0x5a626c, 0xe8b820, 0xf2f2f0, 0x1f4a8a, 0x4a5a3a, 0xe87a1a, 0x1a1c20]; // white, silver, black, gunmetal; a red, a yellow, a blue, a matte green and an orange

// ar: the name in Arabic (with tatweel ـ stretching a letter, as on a painted sign), top: the small word above it
export const SHOPS = [
  { sign: 'SHOARMA AL SULTAN', ar: 'السلطـــان', top: 'شاورما', latin: 'Al Sultan', sub: 'Lekker goedkoop!', bg: '#7a1a14', fg: '#f2c14e', motif: 'dome', price: 'W 3,-' },
  { sign: 'AL MALIK GRILL', ar: 'الملـــك', top: 'مشويات', latin: 'Al Malik Grill', sub: 'Beste kwaliteit', bg: '#14304a', fg: '#e8c46a', motif: 'spit' },
  { sign: 'SHOARMA AL QAMAR', ar: 'القمـــر', top: 'شاورما', latin: 'Al Qamar', sub: 'Dag en nacht open', bg: '#1a1f3a', fg: '#f4e8b0', motif: 'moon', price: 'W 2,95' },
  { sign: 'NAKHLA SHOARMA', ar: 'النخلـــة', top: 'شاورما', latin: 'Nakhla', sub: 'Altijd vers vlees', bg: '#1f4a2a', fg: '#f2d070', motif: 'palm' },
  { sign: 'AL WAHA GRILL', ar: 'الواحـــة', top: 'مشويات', latin: 'Al Waha Grill', sub: 'Grootste broodje van West', bg: '#8a4a14', fg: '#fff2c8', motif: 'palm', price: 'XXL!' },
  { sign: 'LAYALI SHOARMA', ar: 'ليالـــي', top: 'شاورما', latin: 'Layali', sub: 'Tot 4 uur \'s nachts', bg: '#3a1440', fg: '#f2c14e', motif: 'lamp' },
  { sign: 'AL ASIL DÖNER', ar: 'الأصيـــل', top: 'دونر', latin: 'Al Asil Döner', sub: 'De enige echte!', bg: '#a01e1a', fg: '#ffffff', motif: 'spit', price: 'W 2,90' },
  { sign: 'ZAHRA GRILL', ar: 'زهـــرة', top: 'مشويات', latin: 'Zahra Grill', sub: 'Nummer 1 van de Zandwijk', bg: '#0f5a5a', fg: '#f8e0a0', motif: 'flower' },
  { sign: 'DAHAB SHOARMA', ar: 'ذهـــب', top: 'شاورما', latin: 'Dahab', sub: 'Goud waard, spotgoedkoop', bg: '#2a1a10', fg: '#e8b830', motif: 'spit', price: 'W 2,85' },
  { sign: 'BAB EL GRILL', ar: 'بـــاب', top: 'مشويات', latin: 'Bab el Grill', sub: 'Niet die van hiernaast!', bg: '#5a1a2a', fg: '#f2c14e', motif: 'arch' },
];
const BY_SIGN = new Map(SHOPS.map((s) => [s.sign, s]));
export const shoarmaOf = (sign) => (sign && BY_SIGN.get(sign)) || null;
// the district's shop signs, in the order they go up the street (wijk.js cycles them so neighbours differ): two shoarma
// zaken for every other shop
export const SAND_SIGNS = ['SHOARMA AL SULTAN', 'AL MALIK GRILL', 'THEEHUIS', 'SHOARMA AL QAMAR', 'NAKHLA SHOARMA', 'KRUIDENBAZAAR', 'AL WAHA GRILL', 'LAYALI SHOARMA', 'BAKKERIJ PITA',
  'AL ASIL DÖNER', 'ZAHRA GRILL', 'DADELS & NOTEN', 'DAHAB SHOARMA', 'BAB EL GRILL', 'BELWINKEL'];

// ---------------------------------------------------------------- the logo
// Aref Ruqaa (OFL, assets/fonts, subset to the Arabic block): the Ruqʿah hand Arabic sign painters use. Until it has loaded
// the logo is painted in whatever Arabic font the device has, and painted again once it is in (whenFont).
const AR_FONT = '"SME Ruqaa", "Arabic Typesetting", "Noto Naskh Arabic", "Geeza Pro", "Segoe UI", Tahoma, serif';
let fontP = null;
export function whenFont(cb) {
  if (!fontP) fontP = typeof FontFace === 'undefined' ? Promise.resolve(false) : new FontFace('SME Ruqaa', 'url(assets/fonts/arefruqaa-bold.woff2)').load().then((f) => { document.fonts.add(f); return true; }).catch(() => false);
  fontP.then((ok) => { if (ok) cb(); });
}
const LAT_FONT = '"Arial Black", Impact, sans-serif';
// fit a line into a box: shrink until it is no wider than w and no taller than h (glyph boxes, not the em: Arabic fonts differ a lot)
function fit(g, text, font, size, w, h) {
  let fs = size;
  for (;;) { g.font = font(fs); const m = g.measureText(text), th = (m.actualBoundingBoxAscent || fs * 0.7) + (m.actualBoundingBoxDescent || fs * 0.2);
    if ((m.width <= w && th <= h) || fs < 12) return { fs, m }; fs = Math.floor(fs * 0.93); }
}
function motif(g, kind, cx, cy, r, fg, bg) {
  g.save(); g.translate(cx, cy); g.fillStyle = fg; g.strokeStyle = fg; g.lineWidth = r * 0.06; g.lineCap = 'round';
  if (kind === 'spit') { // the döner on its spit, sliced stripes, a knife
    g.beginPath(); g.moveTo(-r * 0.36, -r * 0.55); g.lineTo(r * 0.36, -r * 0.55); g.lineTo(r * 0.22, r * 0.5); g.lineTo(-r * 0.22, r * 0.5); g.closePath(); g.fill();
    g.strokeStyle = bg; g.lineWidth = r * 0.05; for (let i = 1; i < 6; i++) { const y = -r * 0.55 + i * r * 0.175, hw = r * 0.36 - i * r * 0.023; g.beginPath(); g.moveTo(-hw, y); g.quadraticCurveTo(0, y + r * 0.06, hw, y); g.stroke(); }
    g.strokeStyle = fg; g.lineWidth = r * 0.07; g.beginPath(); g.moveTo(0, -r * 0.78); g.lineTo(0, r * 0.75); g.stroke();
    g.beginPath(); g.ellipse(0, r * 0.75, r * 0.3, r * 0.07, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(r * 0.48, -r * 0.3); g.lineTo(r * 0.7, -r * 0.58); g.lineTo(r * 0.62, -r * 0.18); g.closePath(); g.fill(); }
  else if (kind === 'palm') { // a date palm on a dune
    g.beginPath(); g.moveTo(-r * 0.06, r * 0.55); g.quadraticCurveTo(r * 0.1, 0, r * 0.02, -r * 0.35); g.lineTo(r * 0.1, -r * 0.35); g.quadraticCurveTo(r * 0.18, 0, r * 0.08, r * 0.55); g.fill();
    for (let i = 0; i < 7; i++) { const a = -Math.PI + i * Math.PI / 6 + 0.1; g.beginPath(); g.moveTo(r * 0.06, -r * 0.36); g.quadraticCurveTo(r * 0.06 + Math.cos(a) * r * 0.3, -r * 0.36 + Math.sin(a) * r * 0.42 - r * 0.12, r * 0.06 + Math.cos(a) * r * 0.62, -r * 0.36 + Math.sin(a) * r * 0.36 + r * 0.12); g.stroke(); }
    for (const dx of [-0.05, 0.08, 0.18]) { g.beginPath(); g.arc(r * dx, -r * 0.26, r * 0.05, 0, Math.PI * 2); g.fill(); }
    g.beginPath(); g.moveTo(-r * 0.8, r * 0.7); g.quadraticCurveTo(0, r * 0.35, r * 0.8, r * 0.7); g.fill(); }
  else if (kind === 'dome') { // a palace: an onion dome on a block with an arched door
    g.beginPath(); g.moveTo(-r * 0.36, -r * 0.05); g.bezierCurveTo(-r * 0.46, -r * 0.42, -r * 0.08, -r * 0.5, 0, -r * 0.78); g.bezierCurveTo(r * 0.08, -r * 0.5, r * 0.46, -r * 0.42, r * 0.36, -r * 0.05); g.closePath(); g.fill();
    g.fillRect(-r * 0.5, -r * 0.05, r, r * 0.62); for (const s of [-1, 1]) { g.fillRect(s * r * 0.62 - r * 0.07, -r * 0.5, r * 0.14, r * 1.07); g.beginPath(); g.moveTo(s * r * 0.62 - r * 0.07, -r * 0.5); g.lineTo(s * r * 0.62, -r * 0.7); g.lineTo(s * r * 0.62 + r * 0.07, -r * 0.5); g.fill(); }
    g.fillStyle = bg; g.beginPath(); g.moveTo(-r * 0.13, r * 0.57); g.lineTo(-r * 0.13, r * 0.25); g.quadraticCurveTo(0, r * 0.05, r * 0.13, r * 0.25); g.lineTo(r * 0.13, r * 0.57); g.fill(); }
  else if (kind === 'moon') { // a crescent and a star over the roofs: Al Qamar, the moon, open all night
    g.beginPath(); g.arc(-r * 0.05, -r * 0.1, r * 0.5, 0, Math.PI * 2); g.fill(); g.fillStyle = bg; g.beginPath(); g.arc(r * 0.13, -r * 0.2, r * 0.44, 0, Math.PI * 2); g.fill();
    g.fillStyle = fg; const st = (x, y, s) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? s * 0.42 : s; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); };
    st(r * 0.38, -r * 0.3, r * 0.16); st(r * 0.55, r * 0.05, r * 0.08); g.fillRect(-r * 0.7, r * 0.5, r * 1.4, r * 0.2); for (let i = 0; i < 4; i++) g.fillRect(-r * 0.62 + i * r * 0.36, r * 0.28 - (i % 2) * r * 0.1, r * 0.22, r * 0.25); }
  else if (kind === 'lamp') { // a lantern, the kind that hangs in the tea houses
    g.beginPath(); g.moveTo(0, -r * 0.8); g.lineTo(0, -r * 0.6); g.stroke(); g.beginPath(); g.moveTo(-r * 0.12, -r * 0.6); g.lineTo(r * 0.12, -r * 0.6); g.lineTo(r * 0.3, -r * 0.35); g.lineTo(-r * 0.3, -r * 0.35); g.fill();
    g.beginPath(); g.moveTo(-r * 0.3, -r * 0.35); g.quadraticCurveTo(-r * 0.5, r * 0.1, -r * 0.2, r * 0.45); g.lineTo(r * 0.2, r * 0.45); g.quadraticCurveTo(r * 0.5, r * 0.1, r * 0.3, -r * 0.35); g.fill();
    g.fillStyle = bg; for (const [x, y] of [[0, -0.1], [-0.17, 0], [0.17, 0], [0, 0.2]]) { g.beginPath(); g.moveTo(r * x, r * (y - 0.1)); g.lineTo(r * (x + 0.06), r * y); g.lineTo(r * x, r * (y + 0.1)); g.lineTo(r * (x - 0.06), r * y); g.fill(); }
    g.fillStyle = fg; g.fillRect(-r * 0.22, r * 0.45, r * 0.44, r * 0.1); g.beginPath(); g.moveTo(-r * 0.1, r * 0.55); g.lineTo(r * 0.1, r * 0.55); g.lineTo(0, r * 0.75); g.fill(); }
  else if (kind === 'flower') { // an eight-petal rosette, as in the tiles
    for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * Math.PI / 4); g.beginPath(); g.ellipse(0, -r * 0.36, r * 0.13, r * 0.3, 0, 0, Math.PI * 2); g.fill(); g.restore(); }
    g.fillStyle = bg; g.beginPath(); g.arc(0, 0, r * 0.17, 0, Math.PI * 2); g.fill(); g.fillStyle = fg; g.beginPath(); g.arc(0, 0, r * 0.09, 0, Math.PI * 2); g.fill(); }
  else { // 'arch': a keyhole gate (bab = gate), a grill in it
    g.beginPath(); g.moveTo(-r * 0.5, r * 0.7); g.lineTo(-r * 0.5, -r * 0.1); g.bezierCurveTo(-r * 0.55, -r * 0.6, -r * 0.1, -r * 0.65, 0, -r * 0.85); g.bezierCurveTo(r * 0.1, -r * 0.65, r * 0.55, -r * 0.6, r * 0.5, -r * 0.1); g.lineTo(r * 0.5, r * 0.7); g.closePath(); g.fill();
    g.fillStyle = bg; g.beginPath(); g.moveTo(-r * 0.3, r * 0.7); g.lineTo(-r * 0.3, 0); g.quadraticCurveTo(0, -r * 0.55, r * 0.3, 0); g.lineTo(r * 0.3, r * 0.7); g.fill();
    g.strokeStyle = fg; g.lineWidth = r * 0.05; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-r * 0.22, r * (0.2 + i * 0.15)); g.lineTo(r * 0.22, r * (0.2 + i * 0.15)); g.stroke(); }
    g.fillStyle = fg; for (const dx of [-0.12, 0, 0.12]) { g.beginPath(); g.moveTo(r * dx, r * 0.15); g.quadraticCurveTo(r * (dx + 0.06), r * 0.05, r * dx, -r * 0.05); g.quadraticCurveTo(r * (dx - 0.04), r * 0.05, r * dx, r * 0.15); g.fill(); } }
  g.restore();
}
// paint shop s's logo into a w x h canvas context (w = 4h works best)
export function logo(g, s, w, h) {
  const k = h / 256, fg = s.fg, bg = s.bg;
  // the board: the shop colour, darker at the bottom, a gold double frame with a row of small diamonds between the lines
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, bg); gr.addColorStop(1, shade(bg, -0.35)); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.strokeStyle = fg; g.lineWidth = 6 * k; g.strokeRect(8 * k, 8 * k, w - 16 * k, h - 16 * k); g.lineWidth = 2 * k; g.strokeRect(22 * k, 22 * k, w - 44 * k, h - 44 * k);
  g.fillStyle = fg; for (let x = 30 * k; x < w - 26 * k; x += 26 * k) for (const y of [15 * k, h - 15 * k]) { g.beginPath(); g.moveTo(x, y - 4 * k); g.lineTo(x + 4 * k, y); g.lineTo(x, y + 4 * k); g.lineTo(x - 4 * k, y); g.fill(); }
  // the medallion with the picture, left
  const mx = 128 * k, my = h / 2, mr = 92 * k;
  g.fillStyle = shade(bg, -0.25); g.beginPath(); g.arc(mx, my, mr, 0, Math.PI * 2); g.fill(); g.strokeStyle = fg; g.lineWidth = 5 * k; g.stroke();
  g.lineWidth = 2 * k; g.beginPath(); g.arc(mx, my, mr - 10 * k, 0, Math.PI * 2); g.stroke();
  motif(g, s.motif, mx, my, mr * 0.78, fg, shade(bg, -0.25));
  // the Arabic name, big and gold, with an ink outline, and the small word above it in a cartouche
  const x0 = 240 * k, x1 = w - (s.price ? 210 : 40) * k, cx = (x0 + x1) / 2;
  g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.direction = 'rtl';
  { const { fs, m } = fit(g, s.ar, (f) => `bold ${f}px ${AR_FONT}`, 190 * k, x1 - x0 - 150 * k, 116 * k), asc = m.actualBoundingBoxAscent || fs * 0.7, desc = m.actualBoundingBoxDescent || fs * 0.2;
    const base = Math.min(32 * k + asc, 150 * k - desc) + Math.max(0, (116 * k - asc - desc) / 2); g.font = `bold ${fs}px ${AR_FONT}`; g.lineJoin = 'round'; g.strokeStyle = '#1a0e06'; g.lineWidth = 10 * k; g.strokeText(s.ar, cx, base); g.fillStyle = fg; g.fillText(s.ar, cx, base);
    // a calligrapher's swash under the word, with a dot at each end
    // a calligrapher's swash beside the word, with a dot at each end
    g.strokeStyle = fg; g.lineWidth = 3 * k; for (const s2 of [-1, 1]) { const ex = cx + s2 * (m.width / 2 + 14 * k); g.beginPath(); g.moveTo(ex, base - 22 * k); g.quadraticCurveTo(ex + s2 * 26 * k, base - 4 * k, ex + s2 * 46 * k, base - 30 * k); g.stroke(); g.beginPath(); g.arc(ex + s2 * 48 * k, base - 34 * k, 4 * k, 0, Math.PI * 2); g.fill(); } }
  { const tw = 116 * k, tx = x0 + tw / 2 + 4 * k; g.fillStyle = fg; rr(g, tx - tw / 2, 30 * k, tw, 36 * k, 10 * k); g.fill(); // the small word in a cartouche, top left
    const { fs } = fit(g, s.top, (f) => `bold ${f}px ${AR_FONT}`, 44 * k, tw - 14 * k, 30 * k); g.font = `bold ${fs}px ${AR_FONT}`; g.fillStyle = bg; g.textBaseline = 'middle'; g.fillText(s.top, tx, 49 * k); g.textBaseline = 'alphabetic'; }
  // the name in Latin letters, cream on a dark band
  g.direction = 'ltr'; g.textBaseline = 'middle';
  { const { fs } = fit(g, s.latin.toUpperCase(), (f) => `900 ${f}px ${LAT_FONT}`, 40 * k, x1 - x0 - 40 * k, 32 * k); g.font = `900 ${fs}px ${LAT_FONT}`; g.fillStyle = '#fff6dc'; g.fillText(s.latin.toUpperCase(), cx, 179 * k); }
  // the ondertitel on a ribbon along the bottom
  { const rw = Math.min(x1 - x0 - 10 * k, 520 * k), ry = 204 * k, rh = 32 * k; g.fillStyle = '#f4f0e4'; g.beginPath(); g.moveTo(cx - rw / 2, ry); g.lineTo(cx + rw / 2, ry); g.lineTo(cx + rw / 2 - 12 * k, ry + rh / 2); g.lineTo(cx + rw / 2, ry + rh); g.lineTo(cx - rw / 2, ry + rh); g.lineTo(cx - rw / 2 + 12 * k, ry + rh / 2); g.closePath(); g.fill();
    const { fs } = fit(g, s.sub, (f) => `italic 900 ${f}px ${LAT_FONT}`, 26 * k, rw - 40 * k, 24 * k); g.font = `italic 900 ${fs}px ${LAT_FONT}`; g.fillStyle = bg; g.fillText(s.sub, cx, ry + rh / 2 + 1 * k); }
  // the price burst: they undercut each other by five cents
  if (s.price) { const px = w - 112 * k, py = h / 2, R = 86 * k; g.fillStyle = '#f2d23a'; g.beginPath(); for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, r2 = i % 2 ? R * 0.8 : R; g.lineTo(px + Math.cos(a) * r2, py + Math.sin(a) * r2); } g.closePath(); g.fill();
    g.strokeStyle = '#a01e1a'; g.lineWidth = 4 * k; g.stroke(); g.save(); g.translate(px, py); g.rotate(-0.18); g.fillStyle = '#a01e1a'; g.textBaseline = 'middle';
    g.font = `900 ${20 * k}px ${LAT_FONT}`; g.fillText('BROODJE', 0, -26 * k); const { fs } = fit(g, s.price, (f) => `900 ${f}px ${LAT_FONT}`, 44 * k, R * 1.35, 40 * k); g.font = `900 ${fs}px ${LAT_FONT}`; g.fillText(s.price, 0, 12 * k); g.restore(); }
}
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
function shade(hex, f) { const n = parseInt(hex.slice(1), 16), c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f)))); return `rgb(${c[0]},${c[1]},${c[2]})`; }

// ---------------------------------------------------------------- who walks in De Zandwijk
// An Amsterdam-West crowd: clothes and skin tones are picked separately, so nothing goes with anything. (Tristan 2026-12-06: every woman
// of the quarter wears a headscarf, and only a few ordinary Kaaslanders walk among them: main.js quarterFolk leaves one walker in five to the usual pool.)
const SKIN = [0xf2d0b8, 0xe8c0a0, 0xd8a880, 0xc8946a, 0xb8845a, 0xa06a48, 0x8a5a3a, 0x6a4028, 0x4a2c1c];
const HAIR = [0x1a1210, 0x2a1a10, 0x3a2a1e, 0x5a3a24, 0x8a6a40, 0xb0aaa0, 0xd8b880];
const ROBE = [0xf4f2ec, 0xe8e0c8, 0xd8d0c0, 0x8a7a64, 0x5a4a3a, 0x3a4a5a, 0x6a6a6a, 0x2a3a4a];
const TOP = [0x2a5a9a, 0x1a1a1a, 0xe8e2d0, 0x3a7a4a, 0xc83a2a, 0x8a4aa0, 0xd06a20, 0x5a6a7a, 0xf2c31a, 0x1a6a6a, 0xe87a9a, 0x7a2a3a];
const JACKET = [0x1a1a22, 0x3a3a40, 0x5a4a3a, 0x2a3a5a, 0x6a5a3a, 0x8a2a2a, 0x2f4a2a, 0xd8d8d8];
const PANTS = [0x2a3a5a, 0x1a1a22, 0x3a3a3a, 0x4a5a7a, 0x5a4a3a, 0xc8b89a];
const SCARF = [0x7a2a4a, 0x2a4a7a, 0xf4f2ec, 0x1a1a1a, 0x8a6a3a, 0x3a6a5a, 0xc87a8a, 0x5a3a6a, 0xd8a040];
const SKIRT = [0x2a2a30, 0x5a3a4a, 0x3a4a6a, 0x6a5a40, 0x1a1a22, 0x8a4a3a];
export function zandLook(i) {
  let s = (Math.imul(i + 1, 0x9e3779b1) ^ 0x5bd1e995) >>> 0; const r = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, pick = (a) => a[Math.floor(r() * a.length)];
  const fem = r() < 0.45, skin = pick(SKIN), hair = pick(HAIR), old = r() < 0.2, body = pick(['slim', 'slim', 'normal', 'stocky', 'big']);
  if (!fem) {
    if (r() < 0.32) { const robe = pick(ROBE); // djellaba or thobe, to the shin, sometimes a kufi, often a beard
      return mk({ skin, hair: old ? 0xd8d4cc : hair, hs: 'buzz', body, robe: 0.66, shirt: robe, jacket: robe, skirt: robe, pants: robe, belt: robe, shoes: pick([0x1a1410, 0x5a3a24, 0xd8d0c0]), sleeves: 'long',
        ...(r() < 0.55 ? { beard: old ? 0xd8d4cc : hair } : { stubble: 1 }), ...(r() < 0.5 ? { hat: 'kufi', hatC: pick([0xf4f2ec, 0xe8e0c8, 0x2a2a30]) } : {}), ...(r() < 0.25 ? { glasses: 1 } : {}) }); }
    const sporty = r() < 0.3;
    return mk({ skin, hair: old ? 0xb0aaa0 : hair, hs: pick(['buzz', 'slick', 'normal', 'curly']), body, shirt: pick(TOP), jacket: sporty ? pick(TOP) : pick(JACKET), pants: sporty ? pick([0x1a1a1a, 0x2a2a30]) : pick(PANTS), shoes: pick([0x1a1a1a, 0xe8e8e8, 0x5a3a1a]),
      ...(r() < 0.35 ? { stubble: 1 } : r() < 0.2 ? { beard: hair } : {}), ...(r() < 0.15 ? { hat: pick(['ballcap', 'beanie']), hatC: pick(JACKET) } : {}), ...(r() < 0.18 ? { glasses: 1 } : {}), ...(r() < 0.12 ? { chain: 1 } : {}) });
  }
  const scarf = true, longSkirt = scarf ? r() < 0.55 : r() < 0.15, shortSkirt = !longSkirt && r() < 0.18, skirt = longSkirt || shortSkirt ? pick(SKIRT) : null;
  return mk({ fem: 1, skin, hair: old ? 0xc8c4bc : hair, hs: pick(['long', 'big', 'normal']), body: pick(['slim', 'slim', 'normal', 'stocky']), shirt: pick(TOP), jacket: r() < 0.6 ? pick(JACKET) : pick(TOP), pants: skirt || pick(PANTS),
    shoes: pick([0x1a1a1a, 0xe8e8e8, 0x5a3a1a, 0x8a2a2a]), sleeves: scarf || r() < 0.5 ? 'long' : 'short', ...(skirt ? { skirt } : {}), ...(longSkirt ? { robe: 0.62 } : {}),
    ...(scarf ? (r() < 0.35 ? { hat: 'niqab', hatC: pick([0x1a1a1a, 0x1a1a1a, 0x2a2a3a, 0x3a2a2a]) } : { hat: 'hijab', hatC: pick(SCARF) }) : {}), ...(r() < 0.15 ? { glasses: 1 } : {}) });
}

// ---------------------------------------------------------------- the sales patter
// Shouted at Eddy as he walks past a zaak ({me} = this shop), and thrown at the zaak next door ({other}) with an answer back.
const AT_EDDY = ['Hé vriend! Broodje shoarma, drie Wilders! Drie!', 'Kom binnen, kom binnen! Knoflooksaus gratis!', 'Waar ga je heen? Hier is het lekkerder, wollah!', 'Jij ziet eruit als een man die honger heeft!',
  'Niet doorlopen! {me}, beste van West!', 'Habibi! Kapsalon, groot, met alles! Voor jou speciale prijs!', 'Proef eerst, betaal later! Nou ja, betaal eerst.', 'Vers van het spit! Kijk dan! KIJK!',
  'Yallah, één broodje! Je moeder zou het willen!', 'Hé jij! Ja jij! Shoarma of spijt, kies maar!', 'Extra vlees, geen extra prijs! Vandaag alleen! Elke dag vandaag!'];
const JAB = ['{other}? Daar eten alleen toeristen!', 'Bij {other} komt de saus uit een pak!', 'Mijn oom at bij {other}. Hij praat nog steeds niet over.', '{other} is goedkoop omdat het vlees ook goedkoop is!',
  'Het spit bij {other} draait sinds 1998. Hetzelfde spit!', '{other} noemt dat knoflooksaus? Dat is yoghurt met een gerucht!', 'Kom niet bij {other}, wollah, de pita is van gisteren!', 'Bij {other} betaal je voor de lucht in het broodje!'];
const BACK = ['Praat maar! Jouw spit draait niet eens!', 'Mijn klanten komen terug. De jouwe komen terug om te klagen!', 'Ik was hier eerst! Mijn vader was hier eerst!', 'Hij heeft geen vergunning voor die saus!',
  'Vijf cent goedkoper! Vijf! Wie biedt er meer? Minder!', 'Kijk naar mijn rij! Kijk naar zijn rij! Welke rij?', 'Zeg dat maar tegen je klanten. O wacht, je hebt er geen!', 'Wallah, ik zet er een Wilder af. Nu ben ik goedkoper!'];
const PITCH = ['Broodje shoarma met knoflook en sambal, groot als je arm. Drie Wilders. Bij hem vier. Bij die daar vijf en ziek.', 'Ons vlees draait vanaf zes uur \'s ochtends. Twintig kilo. Om middernacht is het op.',
  'Kapsalon? Shoarma, friet, kaas, salade, saus. In één bakje. Een Rotterdammer heeft het bedacht, maar wij doen het beter.', 'Falafel voor je vegetarische vrienden. Ze komen terug. Ze komen altijd terug.'];
const NEIGHBOUR = ['Die van hiernaast? Aardige man. Slechte saus. Ik zeg het met liefde.', 'Hiernaast heeft een nieuw bord: "goedkoopste van West". Mijn bord zegt: "lekkerste van West". Kies zelf.', 'Hij doet vijf cent goedkoper, ik doe vijf cent goedkoper, over een jaar betalen ze ons om te eten.', 'Op vrijdag na het gebed staat de hele straat hier. Hiernaast ook, maar dat is omdat het bij mij vol is.'];
const pickA = (a) => a[Math.floor(Math.random() * a.length)];
const short = (s) => s.latin;

// deps: THREE, scene, player, makePerson(look), animate(p, v, dt), say(p, text, col) (a person's balloon), addInteract, dialogue,
//       hour(), here() -> the town Eddy is in (js/wijk.js) or null, busy(), riding(), low
export function createShoarmaWijk(deps) {
  const { THREE } = deps, shops = [], touts = []; let charaT = 12;
  const N = deps.low ? 2 : 3, COL = '#e8a33d';
  const openNow = () => { const h = deps.hour(); return h >= 11 || h < 2; };
  // a zaak: v from js/wijkleven.js venue() (its door on the pavement) and t the town it is in
  function add(v, t) { const s = shoarmaOf(v.sign); if (s) shops.push({ v, s, t, x: v.x + 1.05, z: v.z + 0.25 }); } // (the tout stands right of the door: the terrace is on its left, js/stoep.js)
  const TLOOK = (i) => mk({ skin: [0xc8946a, 0xe0b090, 0xb8845a, 0xd8a880][i % 4], hair: 0x1a1210, hs: ['buzz', 'slick', 'normal'][i % 3], body: ['stocky', 'slim', 'big'][i % 3], ...(i % 2 ? { stubble: 1 } : { stache: 1 }),
    shirt: 0xf4f2ec, jacket: 0xf4f2ec, pants: 0x2a2a30, under: 0xf4f2ec, sleeves: 'short', calm: 0.6, smile: 1 });
  function build() { for (let i = 0; i < N; i++) { const p = deps.makePerson(TLOOK(i)); p.visible = false; deps.scene.add(p);
    if (deps.low) p.traverse((o) => { o.castShadow = false; }); // (phones: no apron, no shadow, so the two of them cost about one walker)
    else { const apron = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.62), new THREE.MeshLambertMaterial({ color: [0xa01e1a, 0x14304a, 0x1f4a2a][i % 3], side: THREE.DoubleSide })); apron.position.set(0, 0.92, 0.16); p.add(apron); }
    const u = { p, shop: null, sayT: 2 + i * 1.7 }; touts.push(u);
    deps.addInteract({ obj: p, pos: () => p.position, r: 1.7, enabled: () => p.visible && u.shop && !deps.busy() && !deps.riding(), label: () => `${short(u.shop.s)} · hear the pitch`, act: () => pitch(u) }); } }
  function pitch(u) {
    const P = deps.player.position; u.p.rotation.y = Math.atan2(P.x - u.p.position.x, P.z - u.p.position.z);
    const nb = nearestShop(u.shop), who = `${short(u.shop.s)} (aan de deur)`;
    deps.dialogue([[who, `Welkom bij ${u.shop.s.latin}! ${u.shop.s.sub} ${pickA(PITCH)}`], ['Eddy Jr.', pickA(['And the place next door?', 'Your neighbour says the same about you.', 'Is it really the best in West?'])],
      [who, nb ? pickA(NEIGHBOUR).replace('Hiernaast', short(nb.s)).replace('hiernaast', short(nb.s)) : pickA(NEIGHBOUR)], [who, 'Kom binnen, de deur is daar. Zeg dat Ahmed van buiten je stuurde. Iedereen heet Ahmed van buiten.']]);
  }
  const nearestShop = (sh) => { let b = null, bd = 1e9; for (const o of shops) if (o !== sh && o.t === sh.t) { const d = Math.abs(o.x - sh.x) + Math.abs(o.z - sh.z) * 3; if (d < bd) { bd = d; b = o; } } return b; };
  let banterT = 5, pending = null, lastTown = null;
  function update(dt) {
    const t = deps.here(), P = deps.player.position, live = t && openNow() && shops.some((s) => s.t === t);
    if (!live) { for (const u of touts) if (u.p.visible) { u.p.visible = false; u.shop = null; } pending = null; lastTown = t; return; }
    if (!touts.length) build();
    const fresh = t !== lastTown; lastTown = t;
    // each tout stands at one of the zaken near Eddy; one that falls far behind moves to a zaak ahead that is still off screen
    for (const u of touts) {
      const d = u.shop ? Math.hypot(u.shop.x - P.x, (u.shop.z - P.z) * 1.4) : 1e9;
      if (u.shop && u.shop.t === t && d < 48) continue;
      const taken = new Set(touts.map((q) => q.shop)), c = shops.filter((s) => s.t === t && !taken.has(s)).map((s) => ({ s, d: Math.hypot(s.x - P.x, (s.z - P.z) * 1.4) })).filter((o) => o.d < 46 && (fresh || o.d > 24)).sort((a, b) => a.d - b.d)[0];
      if (!c) { u.p.visible = false; u.shop = null; continue; }
      u.shop = c.s; u.p.position.set(c.s.x, 0, c.s.z); u.p.rotation.y = 0; u.p.visible = true;
    }
    // they turn to Eddy and shout at him when he comes by; between times they have a go at each other
    for (const u of touts) {
      if (!u.p.visible) continue;
      const dx = P.x - u.p.position.x, dz = P.z - u.p.position.z, d = Math.hypot(dx, dz);
      const want = d < 9 ? Math.atan2(dx, dz) : 0; u.p.rotation.y += Math.atan2(Math.sin(want - u.p.rotation.y), Math.cos(want - u.p.rotation.y)) * Math.min(1, dt * 4);
      if (d < 30) deps.animate(u.p, 0, dt);
      u.sayT -= dt; if (d < 7.5 && u.sayT <= 0 && !deps.busy()) { u.sayT = 6 + Math.random() * 5; deps.say(u.p, pickA(AT_EDDY).replace('{me}', short(u.shop.s)), COL); }
    }
    // Eddy's own opinion of the street now and then, while he walks (deps.eddySay)
    charaT -= dt; if (charaT <= 0 && deps.eddySay && !deps.busy() && !deps.riding()) { charaT = 45 + Math.random() * 40; deps.eddySay(pickA(CHARA)); }
    if (pending) { pending.t -= dt; if (pending.t <= 0) { const q = pending; pending = null; if (q.u.p.visible && q.u.shop) deps.say(q.u.p, pickA(BACK), COL); } return; }
    banterT -= dt; if (banterT > 0 || deps.busy()) return; banterT = 7 + Math.random() * 6;
    const vis = touts.filter((u) => u.p.visible && Math.hypot(u.p.position.x - P.x, u.p.position.z - P.z) < 26); if (vis.length < 2) return;
    vis.sort(() => Math.random() - 0.5); const [a, b] = vis;
    deps.say(a.p, pickA(JAB).replace('{other}', short(b.shop.s)), COL); pending = { u: b, t: 2.2 };
  }
  return { add, update, get touts() { return touts; }, get shops() { return shops; } };
}

// ---------------------------------------------------------------- a small neighbourhood mosque in a row of shops
// Amsterdam's buurtmoskeeën mostly live in ordinary buildings; this one got a proper front: brick, a tiled arch over the door,
// a small dome on the roof and a slim minaret at the corner. One kit mesh. x, zf: centre of the front at the pavement line,
// w: the plot width; the building stands north of zf (towards -z), as the shop rows do.
export function buurtMoskee(K, THREE, x, zf, w, low) {
  const BR = 0x9c5a3a, ST = 0xe8dcc0, TILE = 0x2a6a8a, TILE2 = 0x3a8aa8, GREEN = 0x3a7a5a, GOLD = 0xd4a83a, d = 9, h = 8.5, zc = zf - d / 2;
  K.box(w, h, d, BR, x, h / 2, zc); K.box(w + 0.2, 0.35, d + 0.2, ST, x, h + 0.17, zc); K.box(w, 0.42, 0.08, 0x5c6064, x, 0.21, zf + 0.03);
  for (const y of [3.4, 6.2]) K.box(w + 0.05, 0.18, 0.1, ST, x, y, zf + 0.05);
  // the door: a pointed arch in blue tiles, a wooden door, a step
  K.box(2.6, 3.6, 0.16, TILE, x, 1.8, zf + 0.08); K.box(2.2, 0.5, 0.18, TILE2, x, 3.2, zf + 0.1); K.box(1.5, 2.5, 0.2, 0x5a3a24, x, 1.25, zf + 0.12); K.box(0.06, 2.5, 0.22, 0x3a2414, x, 1.25, zf + 0.13);
  K.cyl(0.75, 0.75, 0.2, 0x5a3a24, x, 2.5, zf + 0.12, low ? 8 : 12, Math.PI / 2); K.box(2.4, 0.16, 0.6, ST, x, 0.08, zf + 0.3);
  // arched windows up the front, with a tile panel between
  for (const s of [-1, 1]) for (const y of [4.8]) { const wx = x + s * Math.min(1.8, w / 2 - 0.8); K.box(0.9, 1.6, 0.12, 0x24303c, wx, y, zf + 0.06); K.cyl(0.45, 0.45, 0.12, 0x24303c, wx, y + 0.8, zf + 0.06, 8, Math.PI / 2); K.box(1.1, 0.12, 0.2, ST, wx, y - 0.86, zf + 0.1); }
  K.box(1.2, 1.2, 0.1, TILE2, x, 4.9, zf + 0.06);
  // the dome on a short drum, and the minaret at the corner with its balcony and pointed cap
  K.cyl(1.9, 1.9, 0.9, ST, x, h + 0.75, zc + 0.5, low ? 10 : 16); K.cyl(2.0, 2.0, 0.14, ST, x, h + 1.25, zc + 0.5, low ? 10 : 16);
  K.geo(new THREE.SphereGeometry(1.85, low ? 10 : 16, low ? 5 : 8, 0, Math.PI * 2, 0, Math.PI / 2), GREEN, x, h + 1.2, zc + 0.5, 0, 0, 0, 1, 1.15, 1);
  K.cyl(0.03, 0.03, 0.9, GOLD, x, h + 3.75, zc + 0.5, 5); K.cyl(0.11, 0.11, 0.16, GOLD, x, h + 3.45, zc + 0.5, 6);
  const mx = x + w / 2 - 0.55, mz = zf - 0.7;
  K.cyl(0.42, 0.48, h + 4.5, ST, mx, (h + 4.5) / 2, mz, low ? 6 : 10); K.cyl(0.66, 0.5, 0.3, ST, mx, h + 3.3, mz, low ? 6 : 10); K.cyl(0.68, 0.68, 0.4, 0xc8bca0, mx, h + 3.65, mz, low ? 6 : 10);
  K.cyl(0.0, 0.46, 1.8, GREEN, mx, h + 5.4, mz, low ? 6 : 10); K.cyl(0.03, 0.03, 0.6, GOLD, mx, h + 6.5, mz, 5);
}

// ---------------------------------------------------------------- the buurthuis: where the subsidy went (Tristan 2026-12-06: "it should look like
// all money went to community buildings since it's a hood, and to mosks, the rest is what Eddy would say: chara")
// Brand new between the worn flats: fresh yellow brick, a glass front, coloured panels, solar panels on the roof, clean new paving
// with bike racks and a young tree, and the gemeente's board saying how much it cost. One kit mesh; the signs come from wijk.js.
export function buurthuis(K, THREE, x, zf, w, low) {
  const BR = 0xe8c87a, GL = 0x3a6a8a, WH = 0xf6f4ee, d = 9, h = 7.6, zc = zf - d / 2;
  K.box(w, h, d, BR, x, h / 2, zc); K.box(w + 0.3, 0.3, d + 0.3, WH, x, h + 0.15, zc); // fresh brick, a crisp white roof edge
  K.box(w - 0.6, 3.0, 0.08, GL, x, 1.6, zf + 0.04); for (let gx = x - w / 2 + 0.3; gx <= x + w / 2 - 0.3; gx += 1.2) K.box(0.06, 3.0, 0.12, WH, gx, 1.6, zf + 0.06); // the glass front
  K.box(w - 0.6, 0.08, 0.12, WH, x, 3.1, zf + 0.06); K.box(w - 0.6, 0.08, 0.12, WH, x, 0.1, zf + 0.06);
  K.box(w * 0.42, 2.6, 0.1, 0xe8782a, x - w * 0.24, 5.2, zf + 0.05); K.box(w * 0.32, 2.6, 0.1, 0x2a9a8a, x + w * 0.3, 5.2, zf + 0.05); // coloured panels upstairs
  K.box(w * 0.2, 2.0, 0.08, GL, x + w * 0.04, 5.2, zf + 0.05);
  K.box(2.4, 0.14, 1.4, WH, x - w / 2 + 1.6, 3.3, zf + 0.7); for (const dx of [-1.1, 1.1]) K.cyl(0.04, 0.04, 3.3, 0x8a8e94, x - w / 2 + 1.6 + dx, 1.65, zf + 1.35, 6); // entrance canopy
  for (let i = 0; i < (low ? 2 : 4); i++) K.box(1.0, 0.05, 1.6, 0x1a2a4a, x - w / 2 + 1 + i * 1.2, h + 0.55, zc, 0, -0.35); // solar panels
  // the clean new paving in front (the rest of the pavement is the old stuff), bike racks, a young tree in a planter
  K.box(w + 0.6, 0.03, 2.2, 0xd8d4cc, x, 0.025, zf + 1.1); for (let i = 0; i < 4; i++) K.box(0.05, 0.5, 0.6, 0x8a8e94, x + w / 2 - 0.6 - i * 0.5, 0.3, zf + 1.6);
  K.box(1.0, 0.45, 1.0, 0x6a6e72, x + 0.4, 0.23, zf + 1.4); K.cyl(0.05, 0.07, 1.8, 0x5a4a32, x + 0.4, 1.3, zf + 1.4, 6); K.geo(new THREE.IcosahedronGeometry(0.6, 0), 0x4a8a3a, x + 0.4, 2.3, zf + 1.4);
  K.cyl(0.05, 0.05, 2.6, 0x8a8e94, x - w / 2 - 0.2, 1.3, zf + 1.9, 6); // the pole for the gemeente's board
}
// what Eddy mutters walking through De Zandwijk: about the upkeep and where the gemeente's money went, never about the people
export const CHARA = ['Chara. That pavement has been broken since the nineties.', 'Brand-new buurthuis, broken lamp post. Chara.', 'Chara. One container, full. Three bags next to it.',
  'Beautiful mosque. And then that gallery next to it. Chara.', 'Chara... the gemeente cleans here on Tuesdays. It is Tuesday.', 'Chara. My Oofmobiel is cleaner than this stoep.', 'Two million for the buurthuis, zero for a bin. Chara.',
  'Chara. Nobody has painted that railing since Pa was young.'];
