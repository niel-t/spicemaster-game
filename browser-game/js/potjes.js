// Eddy's Potjes (2026-12-06, the endgame): a Kruidenbaron outgrows the shoarma joints. A jar filling line in De Overkapping
// (js/loods.js: Potjeslijn, Vulautomaat, Avondploeg) turns the blends into consumer jars of 50, 100 or 250 g, and the
// supermarkets of Kaasland sell them. Margins are far better than bulk (a gram in a jar pays two to three times a gram in
// a blue bag), but a jar only sells if people know the name: every chain wants a listing fee and enough bekendheid
// (brand awareness) before its inkoper takes the call, and bekendheid fades unless Eddy keeps paying for marketing.
//   The line: the Naknikim in the jar-line places (the vullers) fill jars overnight: first the Potjes share of the night's
//   kilos from the range's blends (P.share, before the clients' orders), then whatever blend is left after the clients took theirs (minus a bulk reserve Eddy sets). Each vuller fills JAR_RATE jars a night, x2.5 with the
//   Vulautomaat, scaled by his Tempo. Glass, lid and label are paid as the jars are filled.
//   The shops: per chain and product, sales = stores x jars a store x bekendheid curve x campaigns x weekend/holiday.
//   The finished jars in the warehouse are shared out by demand. A chain that gets less than 60% of what it wanted three
//   nights running drops Eddy from its shelves (and wants the listing fee again).
//   Marketing: brand campaigns (Krant ad, McWey filming in his Kaapra, abri posters, Radio Kaas FM, a tv spot with Pa) raise bekendheid
//   over a few days; chain campaigns (a proeverij, the weekly folder, Albert Kaas' Kaashamsterweken) push one chain.
// Every chain is made up: parodies of the Dutch supermarket landscape, nothing real.
// state.potjes = { skus: [{ b, g }], jars: { 'b:g': { n, q } }, aw, list: { id: { on, day, short } }, camps: [{ id, c, from, to, gain, left }],
//   reserve, share, night: { d, filled, kg, glass } (preFill's pass), last: { day, filled, kg, sold, pay, glass, rows, lost }, hist: [{ d, sold, pay }], total: { jars, pay }, news: [{ d, head, body, p }] }

import { REP_TRADE, afterAct } from './economy.js'; // jar sales give rep at the Groothandel rate (T3 S)
import { makeBoxTruck } from './truck.js'; // the box truck, shared with the goods trucks (js/goederen.js)
const fmt = (n) => 'W ' + Math.round(n).toLocaleString('nl-NL');
const fmt2 = (n) => 'W ' + n.toLocaleString('nl-NL', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const nf = (n) => Math.round(n).toLocaleString('nl-NL');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rng32 = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// jar sizes: shelf premium over the blend's bulk value per kilo, glass + lid + label per jar, how fast it fills, how shoppers like it
export const SIZES = [
  { g: 50, name: 'Strooibus 50 g', short: '50 g', prem: 3.6, glass: 0.32, speed: 1.1, pop: 1.15 },
  { g: 100, name: 'Potje 100 g', short: '100 g', prem: 3.0, glass: 0.38, speed: 1.0, pop: 1.0 },
  { g: 250, name: 'Pot 250 g', short: '250 g', prem: 2.5, glass: 0.55, speed: 0.8, pop: 0.6 },
];
const JAR_RATE = 1200; // jars a vuller fills a night by hand (x AUTO with the Vulautomaat)
const AUTO = 2.5;
const PER_STORE = 8; // jars of one product a store sells a day at full bekendheid
const JAR_CAP = 80000; // finished jars the carton pallets hold
const SHORT_OUT = 3; // nights under 60% delivered before a chain drops Eddy
const RESERVES = [0, 250, 1000, 2500, 5000];
const SHARES = [0, 0.1, 0.2, 0.3, 0.5]; // the Potjes share of each night's mix, taken before the clients' orders (playtest 2026-12-10 T2: filling only from leftover blend starved the line)
const AW_START = 5; // Freddy Sr.'s name still rings a bell

// The supermarkets of Kaasland. px: shelf price factor, margin: what the chain keeps of the shelf price, minQ: stars,
// minAw: bekendheid before the inkoper calls back, fee: one-off listing fee, max: products they list (null = all).
export const CHAINS = [
  { id: 'dirk', name: 'Dirk van de Brug', slogan: 'Scherp aan de gracht', stores: 60, minAw: 10, minQ: 1, fee: 25000, px: 0.85, margin: 0.30, max: null, col: '#d81e1e',
    who: 'Inkoper Ruud Brug', note: "Kaasterdam's own discounter, a store on every other bridge. Takes Lampas grade too, as long as the price is sharp." },
  { id: 'eko', name: 'EkoPlasma', slogan: 'Puur. Eerlijk. Peperduur.', stores: 25, minAw: 10, minQ: 4.5, fee: 15000, px: 1.5, margin: 0.40, max: null, col: '#3f8a2a',
    who: 'Inkoopster Fleur Spelt', note: 'The organic chain from Hipsterheuvel. Bio grade only (4½ stars and up), but they pay half as much again on the shelf.' },
  { id: 'oldi', name: 'Oldi', slogan: 'Op = op.', stores: 90, minAw: 20, minQ: 1, fee: 40000, px: 0.8, margin: 0.28, max: 2, col: '#1c3f94',
    who: 'Herr Inkoper Klaus Oldenkamp', note: 'The discounter with the pallets in the aisle. Lists two products at most, sells them by the crate.' },
  { id: 'pluis', name: 'Pluis', slogan: 'Je buurtsuper om de hoek', stores: 70, minAw: 25, minQ: 2.5, fee: 50000, px: 1.0, margin: 0.34, max: null, col: '#2f9a3a',
    who: 'Inkoper Henk-Jan Pluis', note: 'The village and neighbourhood supermarket. Loyal shoppers, honest prices, wants proper Standaard at least.' },
  { id: 'dumbo', name: 'Dumbo', slogan: 'Hallo Dumbo!', stores: 120, minAw: 35, minQ: 2.5, fee: 90000, px: 1.0, margin: 0.35, max: null, col: '#f6c400',
    who: 'Inkoopster Sanne de Slurf', note: 'Yellow, loud and everywhere. The big one from the south: a shelf at Dumbo is a shelf in half of Kaasland.' },
  { id: 'albert', name: 'Albert Kaas', slogan: 'Gewoon goed gesneden', stores: 160, minAw: 45, minQ: 3, fee: 150000, px: 1.1, margin: 0.38, max: null, col: '#1e78c8', hamster: true,
    who: 'Categoriemanager Bart Albertsen', note: 'The biggest blue chain in the country. Wants 3 stars and a name people know. Runs the Kaashamsterweken.' },
  { id: 'honing', name: 'De Honingraat', slogan: 'Foodhall aan de Dam', stores: 2, minAw: 70, minQ: 4, fee: 60000, px: 3.0, margin: 0.45, max: 2, col: '#1a1a1a', per: 22, rank: 4, luxe: 80,
    who: 'Chef Delicatessen Maximiliaan van der Raat', note: 'The department store food hall on the Dam. Two stores, tourists by the busload. Only for a Spice Master, only blends worth W 80 a kilo or more.' },
];
// marketing. brand: raises bekendheid by `gain` spread over `days`. chain: pushes one listed chain (x mult for `days`).
export const CAMPAIGNS = [
  { id: 'krant', kind: 'brand', name: 'Advertentie in de Krant', cost: 12000, gain: 6, days: 3, text: 'A quarter page in the Krant voor het Kaasvolk, between the weather and the CJIB notices.' },
  { id: 'kaapra', kind: 'brand', name: 'McWey in zijn Kaapra', cost: 18000, gain: [3, 16], days: 2, text: "McWey films himself in his Kaapra Formaggio, eating Eddy's Kip Shoarma kruiden straight from the jar. Could go viral. Could be McWey. Erik is not told." },
  { id: 'abri', kind: 'brand', name: 'Abri-posters in Kaasterdam', cost: 45000, gain: 14, days: 7, text: "Eddy's grin on two hundred bus shelters, from the Dam to Osdorp. Somebody will draw a moustache on it." },
  { id: 'radio', kind: 'brand', name: 'Radiospot op Radio Kaas FM', cost: 70000, gain: 20, days: 7, text: 'Thirty seconds between the traffic jams on the A10. The jingle is in Hijaz. It sticks.' },
  { id: 'tv', kind: 'brand', name: 'Tv-reclame met Pa', cost: 180000, gain: 40, days: 10, rank: 4, text: 'Freddy Sr. at the grill, looking into the camera: "Rule Number One: always Eddy\'s." Prime time, before the news.' },
  { id: 'proef', kind: 'chain', name: 'Proeverij', cost: 4000, gain: 2, days: 3, mult: 1.35, text: 'Shooki in an apron at the entrance, shoarma bites on cocktail sticks.' },
  { id: 'folder', kind: 'chain', name: 'In de weekfolder', cost: 20000, gain: 4, days: 7, mult: 1.8, text: 'A photo in the weekly folder, next to the hagelslag on offer.' },
  { id: 'hamster', kind: 'chain', name: 'Kaashamsterweken: 1+1 gratis', cost: 30000, gain: 8, days: 7, mult: 3, pay: 0.6, only: 'hamster', text: 'Albert Kaas only: one free with every jar. Triple the jars, sixty percent of the money, and the whole country talks about it.' },
];
// flavour: what the inkopers and the street say
const LISTED = {
  dirk: '"Scherp geprijsd, scherp gekruid. Bridge 14 has you on the shelf from tomorrow, jongen."',
  eko: '"Is it fair trade? It is fair enough. We will put a little story about the Speltpolder next to it."',
  oldi: '"Two products. On the pallet in the aisle. Op is op. Ja?"',
  pluis: '"Gewoon lekker, gewoon eerlijk. Our shoppers will like your face on the label."',
  dumbo: '"HALLO EDDY! Welcome to the family! The yellow family!"',
  albert: '"Albert Kaas does not list just anyone. But the numbers do not lie. Welcome to the blue shelf."',
  honing: '"Next to the truffle oil and the caviar. Do not disappoint the tourists, meneer Eddy."',
};
const DROPPED = (c) => `${c.who}: "The shelf was empty ${SHORT_OUT} days running. We have given your place to the Blokaas. Call us when you can deliver."`;

// ------------------------------------------------------------------ logos (original, 100x100 SVG)
const AB = 'font-family="Arial Black,Arial,sans-serif" font-weight="900"', GE = 'font-family="Georgia,serif" font-weight="700"';
const LOGO = {
  albert: `<rect x="3" y="3" width="94" height="94" rx="22" fill="#1e78c8" stroke="#fff" stroke-width="3"/><path d="M22 58 L70 30 L78 58 Z" fill="#ffd84a" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><circle cx="58" cy="47" r="4" fill="#e0a81a"/><circle cx="44" cy="52" r="3" fill="#e0a81a"/><text x="50" y="80" text-anchor="middle" ${AB} font-size="13" fill="#fff">ALBERT KAAS</text>`,
  dumbo: `<circle cx="50" cy="50" r="47" fill="#f6c400" stroke="#fff" stroke-width="3"/><path d="M24 30 C12 30 12 52 24 54" fill="#e8a800" stroke="#1a1a1a" stroke-width="2.5"/><text x="54" y="58" text-anchor="middle" ${AB} font-size="22" fill="#1a1a1a">DUMBO</text><path d="M30 68 C42 78 62 78 74 68" fill="none" stroke="#1a1a1a" stroke-width="4" stroke-linecap="round"/>`,
  dirk: `<rect x="3" y="12" width="94" height="76" rx="8" fill="#d81e1e" stroke="#fff" stroke-width="3"/><path d="M14 66 C30 40 70 40 86 66" fill="none" stroke="#fff" stroke-width="4"/><path d="M14 66 L86 66" stroke="#fff" stroke-width="3"/><text x="50" y="40" text-anchor="middle" ${AB} font-size="22" fill="#fff">DIRK</text><text x="50" y="80" text-anchor="middle" ${GE} font-size="10" fill="#fff">van de Brug</text>`,
  oldi: `<rect x="3" y="3" width="94" height="94" rx="10" fill="#1c3f94" stroke="#fff" stroke-width="3"/><path d="M3 20 L97 20 L97 30 L3 30 Z" fill="#f2a01a"/><path d="M3 32 L97 32 L97 38 L3 38 Z" fill="#ffd84a"/><path d="M3 40 L97 40 L97 44 L3 44 Z" fill="#e8442a"/><text x="50" y="76" text-anchor="middle" ${AB} font-size="27" fill="#fff">OLDI</text>`,
  pluis: `<rect x="3" y="3" width="94" height="94" rx="47" fill="#fff" stroke="#2f9a3a" stroke-width="5"/>${Array.from({ length: 12 }, (_, i) => { const a = i / 12 * 6.283; return `<path d="M50 36 L${(50 + Math.cos(a) * 18).toFixed(1)} ${(36 + Math.sin(a) * 18).toFixed(1)}" stroke="#d8302a" stroke-width="2.4" stroke-linecap="round"/><circle cx="${(50 + Math.cos(a) * 19).toFixed(1)}" cy="${(36 + Math.sin(a) * 19).toFixed(1)}" r="2.6" fill="#d8302a"/>`; }).join('')}<path d="M50 54 L50 62" stroke="#2f9a3a" stroke-width="3"/><text x="50" y="80" text-anchor="middle" ${AB} font-size="20" fill="#2f9a3a">PLUIS</text>`,
  eko: `<circle cx="50" cy="50" r="47" fill="#e8f2d8" stroke="#3f8a2a" stroke-width="4"/><path d="M50 18 C72 24 76 46 50 62 C24 46 28 24 50 18 Z" fill="#5aa83a" stroke="#2f6a1a" stroke-width="2"/><path d="M50 22 L50 60" stroke="#2f6a1a" stroke-width="2"/><text x="50" y="82" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="15" fill="#2f6a1a">EkoPlasma</text>`,
  honing: `<path d="M50 3 L91 26 L91 74 L50 97 L9 74 L9 26 Z" fill="#1a1a1a" stroke="#d8a830" stroke-width="3"/><path d="M50 22 L66 31 L66 49 L50 58 L34 49 L34 31 Z" fill="#d8a830"/><text x="50" y="72" text-anchor="middle" ${GE} font-size="9" letter-spacing="1" fill="#d8a830">DE</text><text x="50" y="83" text-anchor="middle" ${GE} font-size="10.5" letter-spacing=".5" fill="#d8a830">HONINGRAAT</text>`,
  eddy: `<path d="M30 16 L70 16 L70 24 L30 24 Z" fill="#c2412d" stroke="#7a1712" stroke-width="2"/><path d="M26 26 C26 24 28 24 30 24 L70 24 C72 24 74 24 74 26 L76 88 C76 92 74 94 70 94 L30 94 C26 94 24 92 24 88 Z" fill="#cfe6f2" stroke="#5a8aa8" stroke-width="2.5"/><path d="M27 52 L73 52 L74 88 C74 91 72 92 70 92 L30 92 C28 92 26 91 26 88 Z" fill="#c9773a"/><path d="M24 40 L76 40 L76 70 L24 70 Z" fill="#f4b81a" stroke="#7a1712" stroke-width="2"/><text x="50" y="58" text-anchor="middle" ${GE} font-size="13" fill="#7a1712">EDDY'S</text><text x="50" y="66.5" text-anchor="middle" ${GE} font-size="6.5" fill="#7a1712">KRUIDEN</text><path d="M30 30 L34 30 L34 48 L30 48 Z" fill="#fff" opacity=".5"/>`,
};
export const logoSVG = (id, px = 56) => `<svg viewBox="0 0 100 100" width="${px}" height="${px}" aria-hidden="true">${LOGO[id] || ''}</svg>`;

// every product looks different on the belt and in the monsterkast: the blend inside, the lid, the label and its ink
const JAR_COL = {
  kip: { fill: '#c9773a', lid: '#c2412d', label: '#f4b81a', ink: '#7a1712' }, lams: { fill: '#8a5a32', lid: '#2f6a3a', label: '#efe2c0', ink: '#2a3a1a' },
  slager: { fill: '#a0502a', lid: '#222222', label: '#d8302a', ink: '#ffffff' }, friet: { fill: '#e0b040', lid: '#f2c31a', label: '#f4f2ec', ink: '#c2141e' },
  groen: { fill: '#6a8a3a', lid: '#4a9a3a', label: '#d8ecc0', ink: '#1e4a1a' }, kebab: { fill: '#b0552a', lid: '#2a5aa8', label: '#e8742a', ink: '#ffffff' },
  speciaal: { fill: '#d8a020', lid: '#6a2a8a', label: '#e8c050', ink: '#3a1050' }, woestijn: { fill: '#c0602a', lid: '#d8b070', label: '#b8482a', ink: '#fff2d0' },
  polder: { fill: '#b8902a', lid: '#e8742a', label: '#2a6ab8', ink: '#ffffff' }, gouden: { fill: '#e8b020', lid: '#d8a830', label: '#1a1a1a', ink: '#e8c050' },
};
// deps: state, econ, loods, rank(), addMoney(n, el), toast(t, b, s), save(), vullers() -> [{ tempo, nap }], day(), cal(d) -> { wd, holi },
//   onKg(kg), THREE, box, cyl, lam, canvasTex, signTex, solid, mcwey() (optional)
export function createPotjes(deps) {
  const { state, econ, loods } = deps;
  const day = () => econ.ensure().day;
  const sizeOf = (g) => SIZES.find((s) => s.g === g) || SIZES[1];
  const blendOf = (id) => econ.BLENDS.find((b) => b.id === id);
  const key = (s) => `${s.b}:${s.g}`;

  function ensure() {
    const P = state.potjes && typeof state.potjes === 'object' ? state.potjes : (state.potjes = {});
    if (!Array.isArray(P.skus)) P.skus = [];
    if (!P.jars || typeof P.jars !== 'object') P.jars = {};
    if (typeof P.aw !== 'number') P.aw = AW_START;
    if (!P.list || typeof P.list !== 'object') P.list = {};
    if (!Array.isArray(P.camps)) P.camps = [];
    if (!RESERVES.includes(P.reserve)) P.reserve = 250;
    if (!SHARES.includes(P.share)) P.share = 0.2;
    if (!Array.isArray(P.hist)) P.hist = [];
    if (!P.total) P.total = { jars: 0, pay: 0 };
    if (!Array.isArray(P.news)) P.news = [];
    return P;
  }
  const built = () => loods.has('potjeslijn');
  const auto = () => loods.has('vulautomaat');
  const visible = () => deps.rank() >= 3 || built(); // the PC program shows from Kruidenbaron on (a teaser until the line is built)
  const maxSkus = () => 2 + (auto() ? 1 : 0) + (deps.rank() >= 4 ? 3 : 0);
  const crew = () => (built() ? deps.vullers() : []);
  const working = () => crew().filter((v) => !v.nap);
  const capacity = () => Math.round(crew().reduce((a, v) => a + JAR_RATE * (0.7 + 0.1 * (v.tempo || 3)) * (v.nap ? 0.5 : 1), 0) * (auto() ? AUTO : 1)); // a napping vuller fills half, like a napping mixer (economy.js dayKg); it was none, so a sulking crew stopped the line dead (playtest 2026-12-10 T1/T2)
  const jarCount = () => Object.values(ensure().jars).reduce((a, j) => a + j.n, 0);

  // prices per jar
  const shelf = (s, c) => { const b = blendOf(s.b), z = sizeOf(s.g); const p = b.value * z.g / 1000 * z.prem * (c ? c.px : 1); return Math.max(0.99, Math.floor(p) + (p % 1 < 0.5 ? 0.49 : 0.99)); };
  const eddyGets = (s, c) => +(shelf(s, c) * (1 - c.margin)).toFixed(2);
  const glassOf = (s) => sizeOf(s.g).glass;
  const qOf = (s) => { const j = ensure().jars[key(s)]; return j && j.n ? j.q : (econ.ensure().blends[s.b] || { q: 3 }).q; };
  const stars = (q) => '★'.repeat(clamp(Math.round(q), 0, 5)) + '☆'.repeat(5 - clamp(Math.round(q), 0, 5));
  // does chain c take product s?
  function accepts(c, s) {
    const b = blendOf(s.b); if (!b) return false;
    if (c.luxe && b.value < c.luxe) return false;
    return qOf(s) >= c.minQ - 0.01;
  }
  const listedSkus = (c) => { const P = ensure(); const ok = P.skus.filter((s) => accepts(c, s)); return c.max ? ok.slice(0, c.max) : ok; };
  const campFor = (c) => ensure().camps.filter((k) => k.c === c.id && k.left > 0);
  const chainMult = (c) => campFor(c).reduce((a, k) => a * (CAMPAIGNS.find((x) => x.id === k.id).mult || 1), 1);
  const chainPay = (c) => campFor(c).reduce((a, k) => a * (CAMPAIGNS.find((x) => x.id === k.id).pay || 1), 1);
  const awCurve = (aw) => Math.pow(0.1 + aw / 100, 1.1);
  function demand(c, s, d) {
    const cal = deps.cal ? deps.cal(d) : null, wk = cal && cal.wd >= 5 ? 1.3 : 1, holi = cal && cal.holi ? 1.5 : 1;
    const b = blendOf(s.b), q = qOf(s), pop = sizeOf(s.g).pop * (b.id === 'kip' ? 1.2 : 1) * (1 + 0.04 * Math.max(0, q - c.minQ));
    return Math.round(c.stores * (c.per || 1) * PER_STORE * awCurve(ensure().aw) * chainMult(c) * wk * holi * pop);
  }
  function lockWhy(c) {
    const P = ensure();
    if (!built()) return 'Build the Potjeslijn first (De Loods).';
    if (c.rank && deps.rank() < c.rank) return 'Only for a Spice Master.';
    if (!P.skus.length) return 'Put a product in your range first.';
    if (!listedSkus(c).length) return c.luxe ? `None of your products is good enough: a blend worth W ${c.luxe} a kilo and ${c.minQ}★.` : `None of your jars has the ${c.minQ}★ they want.`;
    if (P.aw < c.minAw) return `Bekendheid ${Math.floor(P.aw)} of ${c.minAw}: nobody at ${c.name} knows Eddy's yet.`;
    return stockWhy(c);
  }
  // no listing without jars for it: a chain that sees empty shelves drops Eddy in three nights and the fee is gone (playtest 2026-12-10 T2: W 675k of fees for W 45k of jars)
  // a chain that just dropped Eddy for empty shelves (playtest 2026-12-11 T5: 27 listings, W 1.44M of fees): the jars piled up while nobody bought them, so the
  // stock check passed and the next listing failed the same way. Wait for more jars a night (a bigger share or more vullers) or 10 days.
  const DROP_WAIT = 10;
  function dropWhy(c) {
    const P = ensure(), L = P.list[c.id], dr = L && !L.on && L.drop; if (!dr || day() - dr.d >= DROP_WAIT || P.share > dr.share || capacity() > dr.cap * 1.1) return null;
    return `${c.name} dropped you on day ${dr.d}: ${SHORT_OUT} nights of empty shelves. Listing again only pays once the jars keep up: ${P.share < SHARES[SHARES.length - 1] ? `raise the Potjes share (now ${Math.round(P.share * 100)}%)` : 'more vullers'} first, or wait until day ${dr.d + DROP_WAIT}.`;
  }
  function stockWhy(c) { // the chains already on the shelf want those jars too: count their nights as well
    const dw = dropWhy(c); if (dw) return dw;
    const P = ensure(), sk = listedSkus(c), ks = sk.map(key), on = CHAINS.filter((x) => x !== c && P.list[x.id] && P.list[x.id].on), have = sk.reduce((a, s) => a + ((P.jars[key(s)] || { n: 0 }).n), 0);
    const mine = sk.reduce((a, s) => a + demand(c, s, day() + 1), 0), theirs = on.reduce((a, x) => a + listedSkus(x).filter((s) => ks.includes(key(s))).reduce((b, s) => b + demand(x, s, day() + 1), 0), 0), need = Math.round((mine + theirs) * 0.6);
    return have >= need ? null : `${c.name} wants about ${nf(mine)} jars a night${theirs ? ` on top of the ${nf(theirs)} your shelves already take` : ''}, you have ${nf(have)} in the warehouse: fill more first (a bigger Potjes share of the mix, more vullers).`;
  }
  function list(id, el) {
    const c = CHAINS.find((x) => x.id === id), P = ensure(); if (!c || (P.list[id] && P.list[id].on)) return 'Already on the shelf.';
    const w = lockWhy(c); if (w) return w;
    if (state.money < c.fee) return `The listing fee is ${fmt(c.fee)}.`;
    deps.addMoney(-c.fee, el); P.list[id] = { on: true, day: day(), short: 0 };
    deps.toast(`IN DE SCHAPPEN BIJ ${c.name.toUpperCase()}`, `${c.who}: ${LISTED[id]} From tonight the jars go out to ${c.stores} store${c.stores > 1 ? 's' : ''}.`, 7);
    news(9, `Eddy's kruiden now at ${c.name}`, `The jars of the Kipkruidenkade boy are on the shelves of ${c.stores} ${c.name} store${c.stores > 1 ? 's' : ''}. "${/[.!?]$/.test(c.slogan) ? c.slogan : c.slogan + '.'} And now with shoarma," says ${c.who.replace(/^\S+ /, '')}.`);
    deps.save(); return null;
  }
  function campaign(id, cid, el) {
    const P = ensure(), k = CAMPAIGNS.find((x) => x.id === id); if (!k) return 'Unknown.';
    if (!built()) return 'Build the Potjeslijn first.';
    if (k.rank && deps.rank() < k.rank) return 'Only for a Spice Master.';
    const c = cid ? CHAINS.find((x) => x.id === cid) : null;
    if (k.kind === 'chain' && !(c && P.list[c.id] && P.list[c.id].on)) return 'Get on their shelves first.';
    if (k.only && !(c && c[k.only])) return 'Only Albert Kaas runs the Kaashamsterweken.';
    if (P.camps.some((x) => x.id === id && x.c === (cid || null) && x.left > 0)) return 'That one is still running.';
    if (state.money < k.cost) return `Costs ${fmt(k.cost)}.`;
    const r = rng32(day() * 131 + id.length * 7 + (cid ? cid.length : 0))();
    const gain = Array.isArray(k.gain) ? Math.round(k.gain[0] + r * (k.gain[1] - k.gain[0])) : k.gain;
    deps.addMoney(-k.cost, el); P.camps.push({ id, c: cid || null, from: day(), gain, left: k.days, per: gain / k.days });
    const where = c ? ` at ${c.name}` : '';
    deps.toast(k.name.toUpperCase() + where.toUpperCase(), k.text + (id === 'kaapra' ? (gain >= 11 ? ' (McWey: "bro it is blowing up 🔥🔥")' : gain <= 6 ? ' (McWey: "algorithm is sleeping today bro")' : ' (McWey: "solid numbers bro")') : ''), 5);
    if (id === 'tv') news(9.5, "Pa on the telly: \"Always Eddy's\"", 'Kaasland sat down for the news and got Freddy Sr. at a grill instead. "Rule Number One," he said, and the rest of the country now says it too.');
    if (id === 'abri') news(7, 'Who is the grinning man on the bus shelters?', "Two hundred abri posters from the Dam to Osdorp show a young man with a jar of shoarma spice. In Bos en Lommer somebody has already added a moustache.");
    if (id === 'hamster') news(8.5, 'Kaashamsterweken: 1+1 on shoarma spice', "Albert Kaas gives one jar of Eddy's free with every jar. Shoppers report empty shelves in Zuid and a man in Oost with forty jars.");
    deps.save(); return null;
  }
  function news(p, head, body) { const P = ensure(); P.news.push({ d: day() + 1, p, head, body }); P.news = P.news.slice(-8); }

  // ------------------------------------------------------------------ what the money is for in Acts 2-3 (gameplay audit T2)
  // The next step towards (more) jars on the shelves, for the Wegwijzer's "Wat nu?" and Shooki's Vandaag goals:
  // { kind: 'save' | 'build' | 'range' | 'list' | 'aw' | 'auto', tab, cost, text }, or null once there is nothing left to buy.
  function goal() {
    const P = ensure(), r = deps.rank(), U = (id) => loods.UPGRADES.find((u) => u.id === id), cost = (u) => loods.costOf(u), first = Math.min(...CHAINS.filter((c) => c.minQ < 4).map((c) => c.fee));
    if (!built()) {
      const left = ['tent', 'potjeslijn'].map(U).filter((u) => u && !loods.has(u.id)), sum = left.reduce((a, u) => a + cost(u), 0) + first;
      const u = left[0], w = u && loods.why(u);
      if (r < 3 || (w && w !== 'built')) return { kind: 'save', tab: r < 3 ? 'bank' : 'loods', cost: sum, text: `Save for <b>Eddy's Potjes</b>: your blends in jars on supermarket shelves, at two to three times the bulk price a gram. ${left.map((x) => `${x.name} ${fmt(cost(x))}`).join(', ')}, a first listing from ${fmt(first)}${r < 3 ? `; it opens at Kruidenbaron${afterAct(3, state)}` : w ? ` (first: ${w})` : ''}.` };
      return { kind: 'build', tab: 'loods', cost: cost(u), text: `Build the <b>${u.name}</b> on the Loods tab (${fmt(cost(u))}): ${u.id === 'tent' ? 'the hall the jar line goes in' : 'the jar line for Eddy\'s Potjes'}.` };
    }
    if (!P.skus.length) return { kind: 'range', tab: 'potjes', cost: 0, text: "The Potjeslijn stands: pick the jars you make on <b>Eddy's Potjes</b>." };
    const open = CHAINS.filter((c) => !(P.list[c.id] && P.list[c.id].on) && !(c.rank && r < c.rank)), why = (c) => lockWhy(c) || '';
    const can = open.filter((c) => !lockWhy(c)).sort((a, b) => a.fee - b.fee)[0];
    if (can) return { kind: 'list', tab: 'potjes', cost: can.fee, text: `Get your jars into <b>${can.name}</b> (${can.stores} store${can.stores > 1 ? 's' : ''}): listing fee ${fmt(can.fee)} on Eddy's Potjes.` };
    const dr = open.find((c) => dropWhy(c) && why(c) === dropWhy(c)); if (dr) return { kind: 'fill', tab: 'potjes', cost: 0, text: `<b>${dr.name}</b> dropped you on day ${P.list[dr.id].drop.d} for empty shelves: ${P.share < SHARES[SHARES.length - 1] ? `set a bigger <b>Potjes share</b> of the mix (now ${Math.round(P.share * 100)}%)` : 'put more vullers on the line'} before you pay their listing fee again.` }; // not "list again" (T5)
    const fill = open.find((c) => stockWhy(c) && why(c) === stockWhy(c)); if (fill && !jarCount()) return { kind: 'fill', tab: 'potjes', cost: 0, text: `No jars in the warehouse for <b>${fill.name}</b>: set a bigger <b>Potjes share</b> of the mix on Eddy's Potjes${P.share ? ` (now ${Math.round(P.share * 100)}%)` : ''}, and mix a blend that is in your range.` };
    const aw = open.filter((c) => /^Bekendheid/.test(why(c))).sort((a, b) => a.minAw - b.minAw)[0];
    if (aw) { const gap = aw.minAw - P.aw, k = CAMPAIGNS.find((x) => x.id === (gap <= 6 ? 'krant' : gap <= 14 ? 'abri' : 'radio')); return { kind: 'aw', tab: 'potjes', cost: k.cost, text: `<b>${aw.name}</b> wants bekendheid ${aw.minAw}, you have ${Math.floor(P.aw)}: run the ${k.name} on Eddy's Potjes (${fmt(k.cost)}), then pay their listing fee (${fmt(aw.fee)}).` }; }
    const va = U('vulautomaat'); if (va && !auto() && !loods.why(va)) return { kind: 'auto', tab: 'loods', cost: cost(va), text: `Build the <b>${va.name}</b> (${fmt(cost(va))}): ${AUTO}x the jars a night for the shelves you have.` };
    return null;
  }

  // the vullers fill jars, shared over the range by what was short yesterday; room(s, blend, took) = kg of that blend they may still use (took: kg per blend so far this pass). prev: what an earlier pass tonight did
  function fill(d, room, prev) {
    const P = ensure(), cap = capacity(), blends = econ.ensure().blends, used = prev ? prev.filled : 0;
    let left = Math.max(0, Math.min(cap - used, JAR_CAP - jarCount())), filled = used, kg = prev ? prev.kg : 0, glass = prev ? prev.glass : 0;
    // fill up to a day and a half of what the shops asked for last night (a first stock of 1.500 jars before anyone lists)
    const want = P.skus.map((s) => { const prev = P.last && P.last.want ? P.last.want[key(s)] || 0 : 0; const have = (P.jars[key(s)] || { n: 0 }).n; return Math.max(0, Math.round(Math.max(prev * 1.5, 1500) - have)); });
    const tot = want.reduce((a, b) => a + b, 0) || 1, took = {};
    for (let pass = 0; pass < 2 && left > 0; pass++) {
      P.skus.forEach((s, i) => {
        if (left <= 0 || want[i] <= 0) return;
        const z = sizeOf(s.g), bl = blends[s.b], r = bl ? Math.min(bl.kg, room(s, bl, took)) : 0; if (!(r > 0)) return;
        const share = pass === 0 ? Math.round(cap * want[i] / tot * z.speed) : left;
        const n = Math.max(0, Math.min(share, left, want[i], Math.floor(r * 1000 / z.g))); want[i] -= n;
        if (!n) return;
        const usedKg = n * z.g / 1000; bl.kg -= usedKg; took[s.b] = (took[s.b] || 0) + usedKg; if (bl.kg <= 0.001) delete blends[s.b];
        const j = P.jars[key(s)] || { n: 0, q: bl.q }; j.q = j.n + n ? (j.q * j.n + bl.q * n) / (j.n + n) : bl.q; j.n += n; P.jars[key(s)] = j;
        left -= n; filled += n; kg += usedKg; glass += n * z.glass;
      });
    }
    return { d, filled, kg, glass };
  }
  // the economy mixed tonight (economy.js advance, before deliver): the Potjes share of tonight's kilos goes into jars first, from the
  // range's blends on the shelves (reserve or not), so the line isn't left with what the clients didn't want
  function preFill(made) {
    const P = ensure(); if (!built() || !made || !(made.kg > 0) || !P.share || !P.skus.length) return null;
    const budget = made.kg * P.share;
    P.night = fill(day() + 1, (s, bl, took) => budget - Object.values(took).reduce((a, x) => a + x, 0)); return P.night;
  }
  // ------------------------------------------------------------------ the night: fill, then sell (called by the economy's new day)
  function onDay(d) {
    const P = ensure(); if (!built()) return null;
    // bekendheid: campaigns add, time takes away
    let add = 0; for (const k of P.camps) if (k.left > 0) { add += k.per; k.left--; }
    P.camps = P.camps.filter((k) => k.left > 0 || d - k.from < 14);
    P.aw = clamp(P.aw * 0.985 - 0.3 + add + (Object.values(P.list).filter((l) => l.on).length * 0.15), 0, 100);
    // fill: the rest of the vullers' night (preFill took the Potjes share before the clients), from blend above the reserve
    const pre = P.night && P.night.d === d ? P.night : null; P.night = null;
    const rows = [], { filled, kg, glass } = fill(d, (s, bl, took) => bl.kg - P.reserve, pre);
    // sell: every chain that lists Eddy, by demand, from the jars in the warehouse
    const asks = []; const wantNext = {};
    for (const c of CHAINS) { const L = P.list[c.id]; if (!L || !L.on) continue; for (const s of listedSkus(c)) { const n = demand(c, s, d); asks.push({ c, s, n }); wantNext[key(s)] = (wantNext[key(s)] || 0) + n; } }
    let sold = 0, pay = 0, soldKg = 0; const per = {}; const lost = [];
    for (const s of P.skus) {
      const k = key(s), j = P.jars[k]; const my = asks.filter((a) => key(a.s) === k), need = my.reduce((a, x) => a + x.n, 0); if (!need) continue;
      const have = j ? j.n : 0, f = Math.min(1, have / need);
      for (const a of my) { const n = Math.floor(a.n * f); a.got = n; if (!n) continue; const p = n * eddyGets(s, a.c) * chainPay(a.c); pay += p; sold += n; soldKg += n * s.g / 1000; per[a.c.id] = per[a.c.id] || { n: 0, pay: 0, ask: 0 }; per[a.c.id].n += n; per[a.c.id].pay += p; }
      if (j) { j.n -= my.reduce((a, x) => a + (x.got || 0), 0); if (j.n <= 0) delete P.jars[k]; }
    }
    for (const a of asks) { per[a.c.id] = per[a.c.id] || { n: 0, pay: 0, ask: 0 }; per[a.c.id].ask += a.n; }
    for (const c of CHAINS) {
      const L = P.list[c.id], r = per[c.id]; if (!L || !L.on || !r) continue;
      if (r.ask > 0 && r.n < r.ask * 0.6 && d - L.day >= 2) { /* two nights' grace for the first trucks */ L.short = (L.short || 0) + 1; if (L.short >= SHORT_OUT) { L.on = false; L.short = 0; L.drop = { d, share: P.share, cap: capacity() }; lost.push(c); } } else L.short = 0;
      rows.push({ id: c.id, n: r.n, ask: r.ask, pay: Math.round(r.pay), short: L.short || 0 });
    }
    const net = Math.round(pay - glass);
    if (net) deps.addMoney(net);
    if (pay > 0 && econ.addRep) econ.addRep(pay / REP_TRADE / (econ.salesDim ? econ.salesDim() : 1)); // the shops' money counts for the name too, at half the client rate (T3 S)
    if (soldKg && deps.onKg) deps.onKg(soldKg); // the Kaasland Top 10 counts kilos sold
    P.last = { day: d, filled, kg: Math.round(kg), sold, pay: Math.round(pay), glass: Math.round(glass), rows, want: wantNext, lost: lost.map((c) => c.id) };
    P.hist.push({ d, sold, pay: net }); P.hist = P.hist.slice(-14);
    P.total.jars += sold; P.total.pay += net;
    const best = rows.slice().sort((a, b) => b.pay - a.pay)[0];
    if (filled || sold) deps.toast('POTJESLIJN', `${filled ? `The vullers filled ${nf(filled)} jars (${nf(kg)} kg). ` : `No jars filled${!crew().length ? ': no vullers at the line' : !P.skus.length ? ': no range picked' : ': no blend in the range was mixed tonight or left above the reserve'}. `}${sold ? `Supermarkets sold ${nf(sold)} jars: ${fmt(pay)}${best ? ` (best: ${CHAINS.find((c) => c.id === best.id).name})` : ''}, glass ${fmt(glass)}.` : ''}${rows.some((r) => r.short && r.short < SHORT_OUT) ? ' An inkoper is unhappy: empty shelves.' : ''}`, 5);
    for (const c of lost) deps.toast(`WEG BIJ ${c.name.toUpperCase()}`, `${DROPPED(c)}<br><small>The vullers couldn't keep up. Before you list again: ${P.share < SHARES[SHARES.length - 1] ? 'a bigger Potjes share of the mix' : 'more vullers'} (Eddy's Potjes).</small>`, 8);
    if (sold > 20000 && !P.big) { P.big = true; news(8, "Eddy's sells 20.000 jars in a day", 'The Kaasland supermarkets report record sales of shoarma spice. Blokaas Specijeren in Almere declined to comment and went back to their Ve-tsin.'); }
    return P.last;
  }

  // ------------------------------------------------------------------ the Krant
  function stories(d) { const P = ensure(); return P.news.filter((n) => n.d === d).sort((a, b) => b.p - a.p).slice(0, 2).map(({ p, head, body }) => ({ p, head, body })); } // two a day at most

  // ------------------------------------------------------------------ the PC program: Eddy's Potjes
  const CSS = `<style>
    .pj-hero{display:flex;gap:12px;align-items:center;border-radius:14px;padding:10px 14px;color:#fff;background:linear-gradient(180deg,#e05a2a 0%,#c2412d 48%,#a02a1a 52%,#c8502a 100%);box-shadow:0 2px 10px rgba(80,20,0,.35),inset 0 1px 0 rgba(255,255,255,.6);position:relative;overflow:hidden}
    .pj-hero::before{content:"";position:absolute;left:0;right:0;top:0;height:48%;background:linear-gradient(rgba(255,255,255,.35),rgba(255,255,255,.05));pointer-events:none}
    .pj-hero h3{margin:0;font-size:19px;text-shadow:0 1px 2px rgba(0,0,0,.4)}.pj-hero small{opacity:.92}
    .pj-gel{position:relative;height:14px;border-radius:8px;background:rgba(0,0,0,.25);box-shadow:inset 0 1px 2px rgba(0,0,0,.4);overflow:hidden;margin-top:4px;min-width:200px}
    .pj-gel i{position:absolute;left:0;top:0;bottom:0;border-radius:8px;background:linear-gradient(#ffe27a,#f2a01a 55%,#e88a0a);box-shadow:inset 0 1px 0 rgba(255,255,255,.7)}
    .pj-gel b{position:absolute;left:0;right:0;text-align:center;font-size:10px;line-height:14px;color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.85)}
    .pj-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;margin-top:8px}
    .pj-stat{border-radius:10px;padding:6px 8px;background:linear-gradient(180deg,rgba(255,255,255,.95),rgba(226,238,250,.92));border:1px solid rgba(60,110,170,.45);box-shadow:inset 0 1px 0 #fff;font-size:11px;color:#1a2a3a}
    .pj-stat b{display:block;font-size:16px;color:#123a6a}
    .pj-h{margin:12px 0 4px;font-weight:800;font-size:14px;color:#1a3a6a}
    .pj-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px}
    .pj-card{position:relative;border-radius:12px;padding:10px;background:linear-gradient(180deg,rgba(255,255,255,.97),rgba(238,244,250,.95) 46%,rgba(214,228,242,.93));border:1px solid rgba(60,100,150,.45);box-shadow:0 2px 8px rgba(20,40,80,.2),inset 0 1px 0 #fff;color:#1a2230;display:flex;flex-direction:column;gap:5px;font-size:12px}
    .pj-card.on{border-color:#3a9a3a;box-shadow:0 0 0 2px rgba(80,180,80,.35),0 2px 8px rgba(20,40,80,.2)}
    .pj-card.off{opacity:.78}
    .pj-top{display:flex;gap:9px;align-items:center}.pj-top svg{flex:none;filter:drop-shadow(0 1px 2px rgba(0,0,0,.3))}
    .pj-name{font-weight:800;font-size:15px;line-height:1.1}.pj-slog{font-size:11px;font-style:italic;opacity:.75}
    .pj-tag{display:inline-block;border-radius:9px;padding:1px 7px;font-size:10px;font-weight:700;background:rgba(40,90,170,.12);margin:0 3px 2px 0}
    .pj-tag.g{background:rgba(60,160,60,.18);color:#1a5a1a}.pj-tag.r{background:rgba(200,50,40,.15);color:#8a1a10}
    .pj-why{font-size:11px;color:#a02010}
    .pj-card .b95{margin-top:2px}
    .pj-sku{display:flex;gap:8px;align-items:center;border-radius:10px;padding:5px 8px;background:rgba(255,255,255,.75);border:1px solid rgba(160,110,20,.35);margin-bottom:5px;font-size:12px}
    .pj-jar{width:22px;height:28px;border-radius:4px 4px 6px 6px;border:2px solid #7aa8c8;background:linear-gradient(90deg,rgba(255,255,255,.5),rgba(255,255,255,0) 40%),var(--c);position:relative;flex:none}
    .pj-jar::before{content:"";position:absolute;left:-2px;right:-2px;top:-6px;height:5px;border-radius:2px;background:#c2412d}
    .pj-add{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:4px}
    .pj-add select{font:inherit;border-radius:6px;padding:2px 4px}
    .pj-camp{display:flex;justify-content:space-between;gap:8px;align-items:center}
  </style>`;
  const BLEND_COL = Object.fromEntries(Object.entries(JAR_COL).map(([k, v]) => [k, v.fill]));
  function html() {
    const P = ensure(), r = deps.rank(), b = built(), crewN = crew().length, cap = capacity();
    let h = CSS + `<div class="pj-hero">${logoSVG('eddy', 64)}<div style="flex:1;position:relative"><h3>Eddy's Kruiden · potjes voor heel Kaasland</h3>
      <small>${b ? `De Vulhal: potjeslijn${auto() ? ' with the Vulautomaat' : ' (hand doser)'} · ${crewN} vuller${crewN === 1 ? '' : 's'} at the line` : 'From a blue bag to a supermarket shelf.'}</small>
      <div class="pj-gel" title="Bekendheid: how many shoppers know the name. Campaigns raise it, it fades a little every day."><i style="width:${P.aw.toFixed(1)}%"></i><b>Bekendheid ${Math.floor(P.aw)} / 100</b></div></div></div>`;
    if (!b) {
      const need = [['Kruidenbaron rank', r >= 3], ['De Overkapping', loods.has('tent')], ['Tweede mengtafel', loods.has('tafel2')], ['De Vulhal + potjeslijn, the next extension of De Hal (De Loods tab, W 150.000)', false]];
      h += `<div class="well" style="margin-top:8px"><b>The bulk trade only goes so far.</b> The joints take what they take. A jar of 100 g of Kip Shoarma kruiden on a supermarket shelf pays two to three times what the same 100 grams earn in a blue bag, and there are seven hundred supermarkets in Kaasland.<br><br>
        <b>What you need:</b><br>${need.map(([t, ok]) => `${ok ? '✔' : '✘'} ${t}`).join('<br>')}<br><br><small>De Vulhal brings four new Naknik places (the vullers): they carry the glass in, feed the hopper, box the jars in cartons with your logo and rack the boxes. Later: the Vulautomaat (2.5× the jars) and, for a Spice Master, the Avondploeg (four more).</small></div>`;
      h += `<div class="pj-h">Who sells in Kaasland</div><div class="pj-grid">${CHAINS.map((c) => `<div class="pj-card off"><div class="pj-top">${logoSVG(c.id, 46)}<div><div class="pj-name">${c.name}</div><div class="pj-slog">${c.slogan}</div></div></div><div>${c.note}</div></div>`).join('')}</div>`;
      return h;
    }
    const L = P.last && P.last.day === day() ? P.last : null;
    h += `<div class="pj-stats"><div class="pj-stat">Line capacity<b>${nf(cap)} jars</b>a night${crewN ? '' : ' · <span style="color:#a00">hire vullers</span>'}</div>
      <div class="pj-stat">In the warehouse<b>${nf(jarCount())} jars</b>on carton pallets</div>
      <div class="pj-stat">Last night<b>${L ? nf(L.sold) : '-'} sold</b>${L ? `${fmt(L.pay - L.glass)} net` : 'nothing yet'}</div>
      <div class="pj-stat">All time<b>${nf(P.total.jars)} jars</b>${fmt(P.total.pay)}</div></div>`;
    // the range
    const open = econ.BLENDS.filter((x) => econ.blendOpen(x)), blends = econ.ensure().blends;
    h += `<div class="pj-h">Het assortiment · ${P.skus.length} / ${maxSkus()} products</div>`;
    if (!P.skus.length) h += '<div class="well">Pick what goes in the jars. The vullers take the Potjes share of each night\'s kilos from these blends, then what is left after the clients took their orders.</div>';
    P.skus.forEach((s, i) => {
      const bl = blendOf(s.b), z = sizeOf(s.g), j = P.jars[key(s)], ref = CHAINS.find((c) => c.id === 'pluis');
      const perKg = (eddyGets(s, ref) - z.glass) * 1000 / z.g;
      h += `<div class="pj-sku"><span class="pj-jar" style="--c:${BLEND_COL[s.b] || '#c9773a'}"></span><div style="flex:1"><b>${bl.name} · ${z.name}</b> <small>${stars(qOf(s))}</small><br>
        <small>shelf ${fmt2(shelf(s, ref))} · you get ${fmt2(eddyGets(s, ref))} − glass ${fmt2(z.glass)} = <b>W ${Math.round(perKg)}/kg</b> <span style="color:#070">(bulk W ${bl.value}/kg)</span> · stock ${nf(j ? j.n : 0)} jars · blend ${nf((blends[s.b] || { kg: 0 }).kg)} kg</small></div>
        <button class="b95" data-pjdel="${i}" title="Take it out of the range (the filled jars still sell)">✕</button></div>`;
    });
    if (P.skus.length < maxSkus()) h += `<div class="pj-add"><select id="pjB">${open.map((x) => `<option value="${x.id}">${x.name} (W ${x.value}/kg)</option>`).join('')}</select><select id="pjG">${SIZES.map((z) => `<option value="${z.g}"${z.g === 100 ? ' selected' : ''}>${z.name}</option>`).join('')}</select><button class="b95" id="pjAdd">Add to the range</button></div>`;
    h += `<div class="pj-add" style="margin-top:6px"><small>Bulk reserve: keep at least</small><select id="pjRes">${RESERVES.map((k) => `<option value="${k}"${k === P.reserve ? ' selected' : ''}>${nf(k)} kg</option>`).join('')}</select><small>of each blend in blue bags (for the Groothandel and spoed jobs).</small></div>`;
    h += `<div class="pj-add" style="margin-top:6px"><small>Potjes share:</small><select id="pjShare">${SHARES.map((k) => `<option value="${k}"${k === P.share ? ' selected' : ''}>${Math.round(k * 100)}%</option>`).join('')}</select><small>of each night's kilos go into jars before the clients get their orders, from the blends in your range on the shelves (only as many jars as the shops want). The rest of their night fills from the blend left above the reserve.</small></div>`;
    // the supermarkets
    h += '<div class="pj-h">De supermarkten</div><div class="pj-grid">';
    for (const c of CHAINS) {
      const Ls = P.list[c.id], on = !!(Ls && Ls.on), w = on ? null : lockWhy(c), row = L && L.rows.find((x) => x.id === c.id), skus = listedSkus(c);
      const camps = CAMPAIGNS.filter((k) => k.kind === 'chain' && (!k.only || c[k.only]));
      h += `<div class="pj-card ${on ? 'on' : w ? 'off' : ''}"><div class="pj-top">${logoSVG(c.id, 50)}<div><div class="pj-name">${c.name}</div><div class="pj-slog">"${c.slogan}"</div></div></div>
        <div><span class="pj-tag">${c.stores} store${c.stores > 1 ? 's' : ''}</span><span class="pj-tag">${c.minQ}★+</span><span class="pj-tag">bekendheid ${c.minAw}</span><span class="pj-tag">keeps ${Math.round(c.margin * 100)}%</span>${c.max ? `<span class="pj-tag">${c.max} products</span>` : ''}${on ? '<span class="pj-tag g">ON THE SHELF</span>' : ''}${on && Ls.short ? `<span class="pj-tag r">empty ${Ls.short}/${SHORT_OUT}</span>` : ''}</div>
        <div style="font-size:11px">${c.note}</div>`;
      if (on) {
        h += `<div style="font-size:11px">${skus.length ? `Lists: ${skus.map((s) => `${blendOf(s.b).name} ${sizeOf(s.g).short} (${fmt2(shelf(s, c))})`).join(', ')}` : '<span class="pj-why">None of your products fits their rules any more.</span>'}${row ? `<br>Last night: <b>${nf(row.n)}</b> of ${nf(row.ask)} jars wanted · <b>${fmt(row.pay)}</b>` : ''}</div>`;
        const act = campFor(c);
        if (act.length) h += `<div style="font-size:11px;color:#1a6a1a">${act.map((k) => `${CAMPAIGNS.find((x) => x.id === k.id).name}: ${k.left} day${k.left > 1 ? 's' : ''} left`).join(' · ')}</div>`;
        h += camps.map((k) => `<button class="b95" data-pjcamp="${k.id}:${c.id}" data-need="${k.cost}" title="${k.text}" ${act.some((a) => a.id === k.id) || state.money < k.cost ? 'disabled' : ''}>${k.name} · ${fmt(k.cost)}</button>`).join('');
      } else {
        h += `<div style="font-size:11px"><i>${c.who}</i></div>${w ? `<div class="pj-why">${w}</div>` : ''}<button class="b95" data-pjlist="${c.id}" data-need="${c.fee}" ${w || state.money < c.fee ? 'disabled' : ''}>${Ls ? 'List again' : 'Get listed'} · ${fmt(c.fee)}</button>`;
      }
      h += '</div>';
    }
    h += '</div>';
    // brand marketing
    h += `<div class="pj-h">Marketing · bekendheid ${Math.floor(P.aw)}</div><div class="pj-grid">`;
    for (const k of CAMPAIGNS.filter((x) => x.kind === 'brand')) {
      const run = P.camps.find((x) => x.id === k.id && !x.c && x.left > 0), lock = k.rank && r < k.rank;
      h += `<div class="pj-card"><div class="pj-name" style="font-size:13px">${k.name}</div><div style="font-size:11px">${k.text}</div>
        <div class="pj-camp"><small>+${Array.isArray(k.gain) ? `${k.gain[0]}..${k.gain[1]}` : k.gain} bekendheid over ${k.days} day${k.days > 1 ? 's' : ''}</small>${run ? `<small style="color:#1a6a1a"><b>running, ${run.left} left</b></small>` : lock ? '<small class="pj-why">Spice Master</small>' : `<button class="b95" data-pjcamp="${k.id}" data-need="${k.cost}" ${state.money < k.cost ? 'disabled' : ''}>${fmt(k.cost)}</button>`}</div></div>`;
    }
    h += '</div>';
    if (P.hist.length) { const mx = Math.max(1, ...P.hist.map((x) => x.pay)); h += `<div class="pj-h">The last ${P.hist.length} days</div><div class="well" style="display:flex;gap:3px;align-items:flex-end;height:70px">${P.hist.map((x) => `<span title="day ${x.d}: ${nf(x.sold)} jars, ${fmt(x.pay)}" style="flex:1;height:${Math.max(3, Math.round(56 * Math.max(0, x.pay) / mx))}px;border-radius:4px 4px 0 0;background:linear-gradient(#7ad07a,#2f9a3a)"></span>`).join('')}</div>`; }
    h += '<p><small>The jars are filled overnight and sold the next day. Weekends sell 30% more, holidays half as much again. A chain that sees empty shelves three nights running drops you. Kip Shoarma is what Kaasland buys most; small jars pay the most per kilo, big jars the least.</small></p>';
    return h;
  }
  function bind(body, rerender) {
    const P = ensure(), msg = (m, t) => { if (m) deps.toast(t || "EDDY'S POTJES", m, 3); rerender(); };
    body.querySelectorAll('[data-pjdel]').forEach((b) => b.onclick = () => { P.skus.splice(+b.dataset.pjdel, 1); deps.save(); rerender(); });
    const add = body.querySelector('#pjAdd'); if (add) add.onclick = () => {
      const s = { b: body.querySelector('#pjB').value, g: +body.querySelector('#pjG').value };
      if (P.skus.some((x) => key(x) === key(s))) return msg('That one is already in the range.');
      if (P.skus.length >= maxSkus()) return msg('The range is full.');
      P.skus.push(s); deps.save(); msg(null);
    };
    const res = body.querySelector('#pjRes'); if (res) res.onchange = () => { P.reserve = +res.value; deps.save(); };
    const sh = body.querySelector('#pjShare'); if (sh) sh.onchange = () => { P.share = +sh.value; deps.save(); };
    body.querySelectorAll('[data-pjlist]').forEach((b) => b.onclick = () => msg(list(b.dataset.pjlist, b)));
    body.querySelectorAll('[data-pjcamp]').forEach((b) => b.onclick = () => { const [id, c] = b.dataset.pjcamp.split(':'); msg(campaign(id, c || null, b)); });
  }

  // ------------------------------------------------------------------ De Vulhal: the annex on the truck yard (world coords)
  // The next extension after De Overkapping (js/loods.js 'potjeslijn'): on the north-west of the laadplein, through a door in
  // De Hal's east wall. The trucks keep a lane east of it (the gate in the garden wall moved east for that, js/roam.js), and
  // Laadplaats 2 is a side-loading bay along its east wall: the distribution truck parks there with its curtain open.
  // Inside: the jar line along x 14.6 running south (glass pallet, aanvoertafel, belt, doser or Vulautomaat, capping tower,
  // labeller), the box table where the jars go into cartons with Eddy's logo, the carton pallet by the loading door, racking on
  // the west wall where the boxes are stored, and a monsterkast by the door with one big jar of every product in the range.
  // The vullers do every step (js/naknikwork.js jarJob): 0 glass trays to the belt, 1 blue bags into the hopper, 2 jars into
  // cartons onto the pallet, 3 cartons from the pallet onto the racking.
  const { THREE } = deps, V = loods.VUL;
  const G = new THREE.Group(); G.visible = false; deps.scene.add(G);
  const hi = new THREE.Group(); G.add(hi); // the roof and the south wall: lifted while Eddy is inside
  const MC = {}; const mt = (c, o) => { const k = c + (o ? JSON.stringify(o) : ''); return MC[k] || (MC[k] = deps.lam({ color: c, ...(o || {}) })); };
  const B = (w, h, d, m, x, y, z, p = G, sh = true) => deps.box(w, h, d, m, x, y, z, p, sh);
  const H = 5.2, VW = V.x1 - V.x0, VD = V.z1 - V.z0, CX = (V.x0 + V.x1) / 2, CZ = (V.z0 + V.z1) / 2, WEST_END = -35.4;
  const DOOR = [-41.5, -37.5]; // the loading door in the east wall (Laadplaats 2)
  const rib = (base, r) => { const t = deps.canvasTex(128, 32, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); g.fillStyle = r; for (let x = 0; x < w; x += 8) g.fillRect(x, 0, 3, h); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const lowT = rib('#5a7088', '#4a5e74'), hiT = rib('#a8acb0', '#989ca2');
  const wallM = (t, len) => { const c = t.clone(); c.needsUpdate = true; c.repeat.set(len / 2, 1); return deps.lam({ map: c }); };
  const steel = mt(0x9aa4ae), dark = mt(0x2a2c30), blueU = mt(0x2a5aa8), orangeB = mt(0xe8742a), yel = mt(0xf2c31a), blk = mt(0x1a1a1c);
  const wall = (len, x, z, ry, p) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g); B(len, 2.4, 0.15, wallM(lowT, len), 0, 1.2, 0, g); B(len, H - 2.4, 0.15, wallM(hiT, len), 0, 2.4 + (H - 2.4) / 2, 0, g); const n = Math.max(1, Math.round(len / 4.4)); for (let k = 0; k <= n; k++) B(0.3, H, 0.3, mt(0x3a3e44), -len / 2 + k * (len / n), H / 2, 0.15, g); return g; };
  { // floor, walls, roof, signs
    const ft = deps.canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#c4c8cc'; g.fillRect(0, 0, w, h); for (let i = 0; i < 700; i++) { const v = 170 + Math.random() * 40; g.fillStyle = `rgba(${v},${v},${v},0.25)`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } g.strokeStyle = 'rgba(90,90,90,.25)'; g.strokeRect(0, 0, w, h); });
    ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(VW / 4, VD / 4);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(VW, VD), deps.lam({ map: ft, color: 0xa8acb0 })); fl.rotation.x = -Math.PI / 2; fl.position.set(CX, 0.07, CZ); fl.receiveShadow = true; G.add(fl);
    for (const x of [13.05, 16.25]) B(0.1, 0.01, VD - 1.2, yel, x, 0.08, CZ, G, false); // walkways either side of the line
    B(VW - 1.0, 0.01, 0.1, yel, CX, 0.08, -32.6, G, false);
    wall(VW, CX, V.z0, 0, G); wall(WEST_END - V.z0, V.x0, (V.z0 + WEST_END) / 2, Math.PI / 2, G);
    wall(DOOR[0] - V.z0, V.x1, (V.z0 + DOOR[0]) / 2, -Math.PI / 2, G); wall(V.z1 - DOOR[1], V.x1, (DOOR[1] + V.z1) / 2, -Math.PI / 2, G); // the east wall, with the loading door
    B(0.15, H - 3.4, DOOR[1] - DOOR[0], wallM(hiT, 4), V.x1, 3.4 + (H - 3.4) / 2, (DOOR[0] + DOOR[1]) / 2); // above the door
    const rollT = deps.canvasTex(64, 128, (g, w, h) => { for (let y = 0; y < h; y += 8) { g.fillStyle = y % 16 ? '#8c9298' : '#a8aeb4'; g.fillRect(0, y, w, 8); } });
    B(0.12, 0.7, DOOR[1] - DOOR[0], deps.lam({ map: rollT }), V.x1 + 0.05, 3.05, (DOOR[0] + DOOR[1]) / 2); // the roller door, rolled up
    B(0.5, 0.12, DOOR[1] - DOOR[0], mt(0x6a6e72), V.x1 + 0.2, 0.12, (DOOR[0] + DOOR[1]) / 2); // the dock plate
    for (const z of DOOR) { B(0.5, 3.4, 0.25, blk, V.x1 + 0.25, 1.7, z); for (let k = 0; k < 6; k++) B(0.08, 0.3, 0.27, k % 2 ? blk : yel, V.x1 + 0.52, 0.3 + k * 0.55, z); } // door posts with warning stripes
    B(VW, 0.6, 0.15, mt(0x5a7088), CX, 0.3, V.z1, G); // the cut-away south wall
    B(VW, H - 0.6, 0.15, wallM(hiT, VW), CX, 0.6 + (H - 0.6) / 2, V.z1, hi);
    const rt = rib('#7a8290', '#6a7280'); rt.repeat.set(VW / 1.5, 1); B(VW + 0.6, 0.22, VD + 0.6, deps.lam({ map: rt }), CX, H + 0.11, CZ, hi);
    for (let k = 0; k < 2; k++) B(1.4, 0.4, 1.0, mt(0x8a8f94), CX, H + 0.4, V.z0 + 4 + k * 5, hi);
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.0), deps.lam({ map: deps.signTex([{ t: "EDDY'S · DE VULHAL", size: 46 }], '#2a1a0e', '#f2b21a', 640, 116) })); sg.position.set(CX, 3.6, V.z1 + 0.1); hi.add(sg);
    const s2 = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.5), deps.lam({ map: deps.signTex([{ t: 'LAADPLAATS 2 · POTJES', size: 34 }], '#f2b21a', '#1a1a1a', 512, 98) })); s2.position.set(V.x1 + 0.12, 4.2, (DOOR[0] + DOOR[1]) / 2); s2.rotation.y = Math.PI / 2; G.add(s2);
    const sn = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 0.75), deps.lam({ map: deps.signTex([{ t: "EDDY'S KRUIDEN · POTJESLIJN", size: 40 }], '#c2412d', '#ffe9a8', 768, 116) })); sn.position.set(CX, 3.9, V.z0 + 0.12); G.add(sn);
    // Laadplaats 2 on the yard: a painted bay along the east wall
    for (const x of [19.7, 22.4]) B(0.12, 0.012, 8.4, yel, x, 0.066, -39.6, G, false);
    B(2.8, 0.012, 0.12, yel, 21.05, 0.066, -43.8, G, false);
    for (let k = 0; k < 5; k++) { const h = B(0.1, 0.012, 1.2, yel, 20.0 + k * 0.55, 0.066, -44.6, G, false); h.rotation.y = 0.6; }
  }
  const light = new THREE.PointLight(0xfff0d8, 0, 22, 1.2); light.position.set(CX, 4.4, CZ); G.add(light);
  // ---- the line, along x 14.6, running south
  const LX = 14.6, Z0 = -42.2, Z1 = -35.2, BY = 0.9, FZ = -40.6, CAPZ = -38.6, LABZ = -37.1;
  B(0.5, 0.06, Z1 - Z0, dark, LX, BY, (Z0 + Z1) / 2);
  for (const dx of [-0.28, 0.28]) B(0.05, 0.12, Z1 - Z0 + 0.1, steel, LX + dx, BY + 0.03, (Z0 + Z1) / 2, G, false);
  for (let z = Z0 + 0.3; z <= Z1; z += 1.6) for (const dx of [-0.24, 0.24]) B(0.06, BY, 0.06, steel, LX + dx, BY / 2, z, G, false);
  for (const z of [Z0, Z1]) { const r = deps.cyl(0.06, 0.06, 0.5, steel, LX, BY, z, G, 10); r.rotation.z = Math.PI / 2; }
  // glass in: a pallet of shrink-wrapped trays of empty jars, and the aanvoertafel where the trays are opened onto the belt
  B(1.2, 0.14, 1.0, mt(0xc49a62), LX, 0.07, -43.6);
  B(1.1, 1.1, 0.95, mt(0xcfe6f2, { transparent: true, opacity: 0.6 }), LX, 0.7, -43.6);
  for (let y = 0.3; y < 1.25; y += 0.22) B(1.12, 0.02, 0.97, mt(0x8ab8d8), LX, y, -43.6, G, false);
  B(0.7, 0.85, 0.9, steel, LX, 0.42, -42.65);
  const trayOnTable = B(0.4, 0.06, 0.5, mt(0xc8a070), LX, 0.88, -42.65, G, false);
  // the hand doser and the Vulautomaat
  const handG = new THREE.Group(), autoG = new THREE.Group(), shift2 = new THREE.Group(); G.add(handG, autoG, shift2);
  { B(0.8, 0.06, 1.0, steel, LX, 1.7, FZ, handG); for (const dx of [-0.34, 0.34]) for (const dz of [-0.42, 0.42]) B(0.05, 1.7, 0.05, steel, LX + dx, 0.85, FZ + dz, handG, false);
    deps.cyl(0.42, 0.12, 0.7, steel, LX, 2.15, FZ, handG, 16); const sp = deps.cyl(0.4, 0.4, 0.04, mt(0xc9773a), LX, 2.46, FZ, handG, 16); sp.userData.k = 'spice';
    for (const dz of [-0.25, 0, 0.25]) deps.cyl(0.03, 0.02, 0.6, steel, LX, 1.35, FZ + dz, handG, 6); }
  const rotor = new THREE.Group(); rotor.position.set(LX, BY + 0.12, FZ); autoG.add(rotor);
  { deps.cyl(0.75, 0.8, BY + 0.05, mt(0x6a7480), LX, (BY + 0.05) / 2, FZ, autoG, 20);
    deps.cyl(0.72, 0.72, 0.06, steel, 0, 0, 0, rotor, 24);
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; deps.cyl(0.035, 0.035, 0.5, steel, Math.cos(a) * 0.55, 0.45, Math.sin(a) * 0.55, rotor, 6); }
    deps.cyl(0.5, 0.15, 0.8, steel, LX, 2.2, FZ, autoG, 18); const sp = deps.cyl(0.48, 0.48, 0.04, mt(0xc9773a), LX, 2.58, FZ, autoG, 18); sp.userData.k = 'spice';
    deps.cyl(0.06, 0.06, 0.9, steel, LX, 1.45, FZ, autoG, 8);
    B(0.6, 1.6, 0.4, mt(0xe8e8e0), 16.9, 0.8, -41.3, autoG);
    B(0.36, 0.24, 0.02, mt(0x2a8ad8, { emissive: 0x103a6a }), 16.9, 1.25, -41.09, autoG, false);
    for (const [c, x] of [[0x3ad04a, 16.78], [0xd8302a, 17.02]]) deps.cyl(0.035, 0.035, 0.03, mt(c, { emissive: c }), x, 0.95, -41.09, autoG, 8).rotation.x = Math.PI / 2; }
  // the capping tower (lids) and the labeller with its roll, on the east side of the belt
  B(0.45, 1.5, 0.5, blueU, LX + 0.5, 0.95, CAPZ); B(0.3, 0.2, 0.6, blueU, LX + 0.15, 1.45, CAPZ);
  B(0.1, 0.9, 0.1, steel, LX + 0.5, 2.0, CAPZ); B(0.3, 0.3, 0.3, mt(0xc2412d), LX + 0.5, 2.5, CAPZ);
  B(0.4, 1.1, 0.7, mt(0xe8e8e0), LX + 0.5, 0.55, LABZ);
  const roll = deps.cyl(0.22, 0.22, 0.14, mt(0xf4b81a), LX + 0.42, 1.3, LABZ, G, 18); roll.rotation.z = Math.PI / 2;
  // the box table, with a stack of flat cartons beside it
  B(1.6, 0.06, 0.7, steel, 17.4, 0.8, -34.0); for (const dx of [-0.72, 0.72]) B(0.05, 0.8, 0.6, steel, 17.4 + dx, 0.4, -34.0, G, false);
  const ctex = deps.canvasTex(256, 192, (c) => {
    c.fillStyle = '#c8a070'; c.fillRect(0, 0, 256, 192); c.fillStyle = '#b08858'; c.fillRect(0, 90, 256, 12);
    c.save(); c.translate(64, 52); c.fillStyle = '#f4b81a'; c.strokeStyle = '#7a1712'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, -40); c.lineTo(42, 0); c.lineTo(0, 40); c.lineTo(-42, 0); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#d6201a'; c.beginPath(); c.ellipse(-4, -12, 14, 7, -0.6, 0, Math.PI * 2); c.fill(); c.fillStyle = '#7a1712'; c.fillRect(-44, 2, 88, 16); c.fillStyle = '#ffe9a8'; c.font = 'bold 13px Georgia'; c.textAlign = 'center'; c.fillText("EDDY'S", 0, 15); c.restore();
    c.fillStyle = '#7a1712'; c.font = 'bold 30px Georgia'; c.textAlign = 'left'; c.fillText("EDDY'S", 118, 50); c.font = 'bold 15px Arial'; c.fillStyle = '#3a2a1a'; c.fillText('KRUIDEN', 120, 72);
    c.font = 'bold 18px Arial'; c.textAlign = 'center'; c.fillText('24 × POTJES · DEZE KANT BOVEN ↑', 128, 150); c.font = '13px Arial'; c.fillText('Kipkruidenkade · Kaasland', 128, 174);
  });
  const cartonM = deps.lam({ map: ctex });
  B(0.6, 0.35, 0.5, mt(0xb89060), 18.0, 0.18, -32.6);
  for (const dx of [-0.45, 0.05]) B(0.42, 0.3, 0.34, cartonM, 17.4 + dx, 0.98, -34.0);
  // the carton pallet by the loading door: it fills as the boxers bring cartons, the rackers (and the truck) take them
  B(1.0, 0.14, 1.2, mt(0xc49a62), 17.6, 0.07, -37.5);
  const palBoxes = []; for (let lv = 0; lv < 2; lv++) for (let k = 0; k < 6; k++) { const c = B(0.38, 0.28, 0.32, cartonM, 17.6 + (k < 3 ? -0.18 : 0.18), 0.28 + lv * 0.29, -37.5 + (k % 3 - 1) * 0.4); c.rotation.y = Math.PI / 2; c.visible = false; palBoxes.push(c); }
  let palN = 3;
  const showPal = () => palBoxes.forEach((c, k) => { c.visible = k < palN; });
  // the blue bags of blend for the hopper
  B(1.2, 0.14, 1.0, mt(0xc49a62), 17.3, 0.07, -42.8);
  const bagM = mt(0x2a5aa8); for (let k = 0; k < 8; k++) B(0.5, 0.16, 0.36, bagM, 17.3 + (k % 2 ? 0.27 : -0.27), 0.22 + Math.floor(k / 4) * 0.17, -42.8 + ((k % 4) < 2 ? -0.2 : 0.2));
  // the racking for the boxes, on the west wall: three bays, three levels; the cartons are one instanced mesh
  const RX = 11.9, BAYZ = [-42.9, -40.15, -37.4], LEV = [0.06, 1.06, 2.06];
  for (const bz of BAYZ) { for (const dz of [-1.35, 1.35]) for (const dx of [-0.5, 0.5]) B(0.08, 3.2, 0.08, blueU, RX + dx, 1.6, bz + dz, G, false); for (const y of [1.0, 2.0, 3.0]) for (const dx of [-0.5, 0.5]) B(0.06, 0.1, 2.7, orangeB, RX + dx, y, bz, G, false); for (const y of [1.03, 2.03]) B(1.0, 0.03, 2.6, mt(0x8a8f94), RX, y, bz, G, false); }
  const SL = []; LEV.forEach((y) => [0, 1].forEach((up) => [-0.9, -0.45, 0, 0.45, 0.9].forEach((dz) => BAYZ.forEach((bz) => SL.push([RX + 0.05, y + 0.15 + up * 0.31, bz + dz]))))); // fills across the bays, bottom level first
  const rackBoxes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.34, 0.3, 0.42), cartonM, SL.length); rackBoxes.castShadow = true; G.add(rackBoxes);
  { const m = new THREE.Matrix4(); SL.forEach(([x, y, z], i) => { m.makeTranslation(x, y, z); rackBoxes.setMatrixAt(i, m); }); rackBoxes.computeBoundingSphere(); rackBoxes.count = 0; } // (the outline of the full rack)
  let rackBonus = 0; // cartons a racker just put up (shown until the next refresh catches up)
  // anti-fatigue mats at the vullers' places; the Avondploeg's on the west side
  for (const [x, z] of [[13.45, -42.0], [13.45, -40.2], [13.45, -38.6], [16.4, -36.2]]) B(0.6, 0.02, 0.8, mt(0x2a2a2a), x, 0.085, z, shift2, false);
  for (const [x, z] of [[15.75, -42.0], [15.85, -39.6], [15.6, -36.3], [13.4, -37.2]]) B(0.6, 0.02, 0.8, mt(0x2a2a2a), x, 0.085, z, G, false);
  // ---- the jars: real jar shapes (glass with a shoulder and a neck, the blend inside, a lid, a wrap-round label), and every
  // product in the range has its own colours (lid, label, blend), so Kip Shoarma and Lams Shoarma look different on the belt
  const JAR_PROFILE = [[0, 0], [0.082, 0], [0.09, 0.012], [0.09, 0.165], [0.08, 0.19], [0.06, 0.205], [0.058, 0.228], [0, 0.228]].map(([x, y]) => new THREE.Vector2(x, y));
  const jarGeo = new THREE.LatheGeometry(JAR_PROFILE, 14), fillGeo = new THREE.CylinderGeometry(0.082, 0.082, 0.15, 14).translate(0, 0.088, 0);
  const lidGeo = new THREE.CylinderGeometry(0.064, 0.066, 0.04, 14).translate(0, 0.245, 0), labGeo = new THREE.CylinderGeometry(0.093, 0.093, 0.095, 14, 1, true).translate(0, 0.1, 0);
  const N = 26, SPC = (Z1 - Z0) / N;
  const glassM = deps.lam({ color: 0xdff0f8, transparent: true, opacity: 0.45, depthWrite: false });
  const iJar = new THREE.InstancedMesh(jarGeo, glassM, N), iFill = new THREE.InstancedMesh(fillGeo, deps.lam({ color: 0xffffff }), N), iLid = new THREE.InstancedMesh(lidGeo, deps.lam({ color: 0xffffff }), N), iLab = new THREE.InstancedMesh(labGeo, deps.lam({ color: 0xffffff, side: THREE.DoubleSide }), N);
  { const s = new THREE.Sphere(new THREE.Vector3(LX, BY + 0.2, (Z0 + Z1) / 2), (Z1 - Z0) / 2 + 0.8); for (const m of [iJar, iFill, iLid, iLab]) { m.boundingSphere = s; G.add(m); } } // the belt's own outline, as the jars move: they were drawn in every street of the game
  const m4 = new THREE.Matrix4(), zero = new THREE.Matrix4().makeScale(0, 0, 0), sc = new THREE.Vector3(), q0 = new THREE.Quaternion(), pos = new THREE.Vector3(), tc = new THREE.Color();
  const sizeScale = (g) => (g <= 50 ? 0.82 : g >= 250 ? 1.28 : 1);
  let off = 0, jarSkus = '';
  function paintJars() { // per-jar colours by product (instance i carries product i % range)
    const skus = ensure().skus.length ? ensure().skus : [{ b: 'kip', g: 100 }];
    for (let i = 0; i < N; i++) { const s = skus[i % skus.length], c = JAR_COL[s.b] || JAR_COL.kip; iFill.setColorAt(i, tc.set(c.fill)); iLid.setColorAt(i, tc.set(c.lid)); iLab.setColorAt(i, tc.set(c.label)); }
    for (const m of [iFill, iLid, iLab]) if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }
  function placeJars() {
    const skus = ensure().skus.length ? ensure().skus : [{ b: 'kip', g: 100 }];
    for (let i = 0; i < N; i++) {
      const z = Z0 + 0.15 + ((i * SPC + off) % (Z1 - Z0 - 0.3)), k = sizeScale(skus[i % skus.length].g);
      pos.set(LX, BY + 0.03, z); sc.set(k, k, k); m4.compose(pos, q0, sc); iJar.setMatrixAt(i, m4);
      iFill.setMatrixAt(i, z > FZ + 0.1 ? m4 : zero); iLid.setMatrixAt(i, z > CAPZ + 0.1 ? m4 : zero); iLab.setMatrixAt(i, z > LABZ + 0.1 ? m4 : zero);
    }
    for (const m of [iJar, iFill, iLid, iLab]) m.instanceMatrix.needsUpdate = true;
  }
  paintJars(); placeJars();
  // the monsterkast by the door: a low display table with one big jar of every product in the range; the name is on the label
  // and printed on the lid too, so it reads from above
  const kast = new THREE.Group(); kast.position.set(12.6, 0, -32.3); G.add(kast);
  B(2.0, 0.5, 1.2, mt(0x6a4a2a), 0, 0.25, 0, kast); B(2.06, 0.05, 1.26, mt(0xe8dcc0), 0, 0.52, 0, kast);
  const kastSign = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.36), deps.lam({ map: deps.signTex([{ t: 'ONS ASSORTIMENT', size: 40 }], '#7a1712', '#ffe9a8', 512, 96) })); kastSign.position.set(0, 1.05, -0.66); kastSign.rotation.x = -0.6; kast.add(kastSign);
  for (const dx of [-0.9, 0.9]) B(0.04, 1.0, 0.04, mt(0x3a2a1a), dx, 0.9, -0.62, kast, false);
  const kastJars = new THREE.Group(); kast.add(kastJars);
  const SHORT = { kip: 'KIP', lams: 'LAMS', slager: 'SLAGER', friet: 'FRIET', groen: 'GROEN', kebab: 'KEBAB', speciaal: 'SPECIAAL', woestijn: 'WOESTIJN', polder: 'POLDER', gouden: 'GOUD' };
  const labTex = {}, lidTex = {}; // product key -> label texture with the blend's name; blend -> lid print
  function labelTex(s) {
    const k = `${s.b}:${s.g}`; if (labTex[k]) return labTex[k];
    const c = JAR_COL[s.b] || JAR_COL.kip, b = blendOf(s.b), z = sizeOf(s.g);
    return (labTex[k] = deps.canvasTex(256, 96, (g) => { g.fillStyle = c.label; g.fillRect(0, 0, 256, 96); g.fillStyle = c.lid; g.fillRect(0, 0, 256, 14); g.fillRect(0, 82, 256, 14);
      g.fillStyle = c.ink; g.textAlign = 'center'; g.font = 'bold 15px Georgia'; g.fillText("EDDY'S", 128, 32); g.font = 'bold 20px Arial'; g.fillText(b ? b.name.toUpperCase() : s.b, 128, 56); g.font = '13px Arial'; g.fillText(z.short, 128, 75); }));
  }
  function lidPrint(b) {
    if (lidTex[b]) return lidTex[b];
    const c = JAR_COL[b] || JAR_COL.kip, t = SHORT[b] || b.toUpperCase();
    return (lidTex[b] = deps.canvasTex(128, 128, (g) => { g.fillStyle = c.lid; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 4; g.beginPath(); g.arc(64, 64, 56, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.font = 'bold 13px Georgia'; g.fillText("EDDY'S", 64, 44); g.font = `bold ${t.length > 6 ? 19 : 26}px Arial`; g.fillText(t, 64, 76); }));
  }
  const lidTop = new THREE.CircleGeometry(0.064, 20).rotateX(-Math.PI / 2).translate(0, 0.2655, 0);
  function fillKast() {
    while (kastJars.children.length) kastJars.remove(kastJars.children[0]);
    const skus = ensure().skus.slice(0, 6);
    skus.forEach((s, i) => {
      const c = JAR_COL[s.b] || JAR_COL.kip, j = new THREE.Group(), k = 3.0 * sizeScale(s.g);
      j.add(new THREE.Mesh(jarGeo, glassM), new THREE.Mesh(fillGeo, mt(new THREE.Color(c.fill).getHex())), new THREE.Mesh(lidGeo, mt(new THREE.Color(c.lid).getHex())), new THREE.Mesh(lidTop, deps.lam({ map: lidPrint(s.b) })));
      const lab = new THREE.Mesh(labGeo, deps.lam({ map: labelTex(s) })); lab.rotation.y = Math.PI; j.add(lab); // the name faces the room (the camera looks north)
      j.scale.setScalar(k); j.position.set(-0.62 + (i % 3) * 0.62, 0.545, i < 3 ? 0.25 : -0.3); kastJars.add(j);
    });
  }
  fillKast();
  // ---- the distribution truck at Laadplaats 2: parked along the east wall, curtain open, mornings and late afternoons
  const truck = makeBoxTruck({ THREE, kit: deps.kit, signTex: deps.signTex, lam: deps.lam, canvasTex: deps.canvasTex }, { col: 0xf4f2ec, cab: 0xc2412d, bg: '#c2412d', fg: '#ffe9a8', who: "Eddy's Kruiden", line: 'potjes voor heel Kaasland', rear: "EDDY'S KRUIDEN", plate: 'EK-77-PJ', logo: 'eddy', freight: 'cartons', lift: 'up',
    web: 'www.eddyskruiden.kl', phone: '020 - KRUIDEN', addr: 'Kipkruidenkade, Kaasland', hoe: '0800-EDDYJR', eco: 'Rijdt op', eco2: 'shoarmavet' }).g;
  truck.position.set(21.05, 0, -39.9); truck.rotation.y = -Math.PI / 2; truck.visible = false; G.add(truck); // cab south, its side to the loading door
  const truckSol = deps.solid(19.85, 22.25, -43.6, -35.3); truckSol.off = true;
  // walls and machines block walking (world)
  const sols = [
    deps.solid(V.x0 - 0.2, V.x1 + 0.3, V.z0 - 0.3, V.z0 + 0.1), deps.solid(V.x1 - 0.1, V.x1 + 0.3, V.z0, V.z1), deps.solid(V.x0, V.x1 + 0.3, V.z1 - 0.1, V.z1 + 0.3), deps.solid(V.x0 - 0.1, V.x0 + 0.15, V.z0, WEST_END),
    deps.solid(LX - 0.45, LX + 0.45, -43.1, Z1 + 0.1), deps.solid(LX - 0.6, LX + 0.6, -44.15, -43.05), deps.solid(16.6, 18.2, -34.35, -33.65), deps.solid(17.7, 18.3, -32.85, -32.35), deps.solid(17.1, 18.1, -38.1, -36.9), deps.solid(16.7, 17.9, -43.35, -42.25),
    deps.solid(RX - 0.6, RX + 0.6, -44.3, -36.0), deps.solid(LX + 0.2, LX + 0.75, CAPZ - 0.3, CAPZ + 0.3), deps.solid(LX + 0.25, LX + 0.75, LABZ - 0.38, LABZ + 0.38), deps.solid(11.55, 13.65, -32.95, -31.65),
  ];
  const autoSol = [deps.solid(LX - 0.85, LX + 0.85, FZ - 0.85, FZ + 0.85), deps.solid(16.55, 17.25, -41.55, -41.05)];
  sols.forEach((x) => { x.off = true; }); autoSol.forEach((x) => { x.off = true; });
  // ---- what the vullers carry, and their jobs
  const carry = {
    tray: () => { const g = new THREE.Group(); deps.box(0.46, 0.04, 0.36, mt(0xc8a070), 0, -0.04, 0, g, false); for (let k = 0; k < 6; k++) { const j = new THREE.Mesh(jarGeo, glassM); j.position.set(-0.15 + (k % 3) * 0.15, -0.02, k < 3 ? -0.08 : 0.08); j.scale.setScalar(0.6); g.add(j); } deps.box(0.48, 0.16, 0.38, mt(0xe8f4fa, { transparent: true, opacity: 0.3 }), 0, 0.03, 0, g, false); return g; },
    potjes: () => { const g = new THREE.Group(); const fm = deps.lam({ color: 0xc9773a }), lm = deps.lam({ color: 0xc2412d }); for (let k = 0; k < 4; k++) { const x = -0.08 + (k % 2) * 0.16, z = k < 2 ? -0.06 : 0.06; for (const [gg, m] of [[jarGeo, glassM], [fillGeo, fm], [lidGeo, lm]]) { const o = new THREE.Mesh(gg, m); o.position.set(x, -0.1, z); o.scale.setScalar(0.75); g.add(o); } } g.userData.paint = () => { const s = ensure().skus[0], c = JAR_COL[s ? s.b : 'kip'] || JAR_COL.kip; fm.color.set(c.fill); lm.color.set(c.lid); }; return g; },
    doos: () => { const g = new THREE.Group(); deps.box(0.42, 0.3, 0.34, cartonM, 0, 0.02, 0, g, false); return g; },
  };
  const blendCol = () => { const s = ensure().skus[0]; return new THREE.Color(s ? (JAR_COL[s.b] || JAR_COL.kip).fill : JAR_COL.kip.fill).getHex(); };
  function jarJob(n) {
    if (!running()) return null;
    const role = n.userData.jarRole || 0;
    if (role === 0) return [[{ key: 'jglass', x: 15.9, z: -43.6, fx: LX, fz: -43.6, h: 'mid', grab: true, carry: 'tray', col: 0xcfe6f2 }, 'grab'], [{ key: 'jaanv', x: 15.75, z: -42.65, fx: LX, fz: -42.65, h: 'mid', onDrop: () => { trayOnTable.visible = true; } }, 'drop']];
    if (role === 1) return [[{ key: 'jbags', x: 16.35, z: -42.8, fx: 17.3, fz: -42.8, h: 'floor', grab: true, carry: 'zak', col: 0x2a5aa8 }, 'grab'], [{ key: 'jhop', x: auto() ? 15.78 : 15.55, z: FZ, fx: LX, fz: FZ, h: 'pour', ty: 2.3, col: blendCol() }, 'pour']];
    if (role === 2) return [[{ key: 'jend', x: 15.6, z: -35.6, fx: LX, fz: -35.6, h: 'mid', grab: true, carry: 'potjes' }, 'grab'], [{ key: 'jtafel', x: 17.4, z: -34.75, fx: 17.4, fz: -34.0, h: 'mid', packCarry: 'doos' }, 'pack'], [{ key: 'jpal', x: 16.65, z: -37.5, fx: 17.6, fz: -37.5, h: 'mid', onDrop: () => { palN = Math.min(palBoxes.length, palN + 1); showPal(); } }, 'drop']];
    const b = Math.floor(Math.random() * BAYZ.length), lv = Math.floor(Math.random() * 3), dz = (Math.random() - 0.5) * 1.6;
    return [[{ key: 'jpal2', x: 17.6, z: -36.45, fx: 17.6, fz: -37.5, h: 'mid', grab: true, carry: 'doos', onGrab: () => { palN = Math.max(0, palN - 1); showPal(); return null; } }, 'grab'], [{ key: 'jrek' + b, x: 13.3, z: BAYZ[b] + dz, fx: RX, fz: BAYZ[b] + dz, h: ['floor', 'mid', 'high'][lv], onDrop: () => { rackBonus = Math.min(6, rackBonus + 1); refreshRack(); } }, 'store']];
  }
  function refreshRack() { rackBoxes.count = Math.min(SL.length, Math.ceil(jarCount() / 400) + rackBonus); rackBoxes.instanceMatrix.needsUpdate = true; }
  let applyT = 0, lastFill = '', lastDayR = -1;
  const running = () => built() && working().length > 0 && ensure().skus.length > 0;
  const truckHours = () => { const h = deps.hour ? deps.hour() : 12; return (h >= 7 && h < 9.5) || (h >= 15 && h < 17.5); };
  function apply() {
    const b = built(), a = auto(); G.visible = b; handG.visible = b && !a; autoG.visible = b && a; shift2.visible = b && loods.has('ploeg2');
    sols.forEach((x) => { x.off = !b; }); autoSol.forEach((x) => { x.off = !(b && a); });
    const tv = b && truckHours() && (jarCount() > 0 || palN > 0); truck.visible = tv; truckSol.off = !tv;
    if (day() !== lastDayR) { lastDayR = day(); rackBonus = 0; }
    refreshRack(); showPal();
    const sk = ensure().skus.map(key).join(); if (sk !== jarSkus) { jarSkus = sk; paintJars(); placeJars(); fillKast(); }
    const col = new THREE.Color(blendCol()), ck = col.getHexString();
    if (ck !== lastFill) { lastFill = ck; G.traverse((o) => { if (o.userData.k === 'spice') o.material = mt(col.getHex()); }); }
  }
  function update(dt) {
    applyT -= dt; if (applyT <= 0) { applyT = 1; apply(); }
    if (!G.visible) return;
    const inside = loods.inside(); hi.visible = !inside; light.intensity += ((inside ? 1.4 : 0) - light.intensity) * Math.min(1, dt * 4);
    if (running()) { const v = auto() ? 0.9 : 0.4; off = (off + dt * v) % (Z1 - Z0); placeJars(); rotor.rotation.y += dt * (auto() ? 2.2 : 0); roll.rotation.x += dt * 3; if (trayOnTable.visible && Math.random() < dt * 0.08) trayOnTable.visible = false; }
  }
  apply();

  return { preFill, SHARES, goal, carry, jarJob, ensure, built, visible, onDay, html, bind, update, apply, stories, capacity, running, list, campaign, demand, shelf, eddyGets, CHAINS, CAMPAIGNS, SIZES, jarCount };
}
