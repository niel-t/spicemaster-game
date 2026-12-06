// Eddy's Potjes (2026-12-06, the endgame): a Kruidenbaron outgrows the shoarma joints. A jar filling line in De Overkapping
// (js/loods.js: Potjeslijn, Vulautomaat, Avondploeg) turns the blends into consumer jars of 50, 100 or 250 g, and the
// supermarkets of Kaasland sell them. Margins are far better than bulk (a gram in a jar pays two to three times a gram in
// a blue bag), but a jar only sells if people know the name: every chain wants a listing fee and enough bekendheid
// (brand awareness) before its inkoper takes the call, and bekendheid fades unless Eddy keeps paying for marketing.
//   The line: the Naknikim in the jar-line places (the vullers) fill jars overnight from whatever blend is left after the
//   clients took their orders (minus a bulk reserve Eddy sets). Each vuller fills JAR_RATE jars a night, x2.5 with the
//   Vulautomaat, scaled by his Tempo. Glass, lid and label are paid as the jars are filled.
//   The shops: per chain and product, sales = stores x jars a store x bekendheid curve x campaigns x weekend/holiday.
//   The finished jars in the warehouse are shared out by demand. A chain that gets less than 60% of what it wanted three
//   nights running drops Eddy from its shelves (and wants the listing fee again).
//   Marketing: brand campaigns (Krant ad, McWey on Kaapra, abri posters, Radio Kaas FM, a tv spot with Pa) raise bekendheid
//   over a few days; chain campaigns (a proeverij, the weekly folder, Albert Kaas' Kaashamsterweken) push one chain.
// Every chain is made up: parodies of the Dutch supermarket landscape, nothing real.
// state.potjes = { skus: [{ b, g }], jars: { 'b:g': { n, q } }, aw, list: { id: { on, day, short } }, camps: [{ id, c, from, to, gain, left }],
//   reserve, last: { day, filled, kg, sold, pay, glass, rows, lost }, hist: [{ d, sold, pay }], total: { jars, pay }, news: [{ d, head, body, p }] }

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
const AW_START = 5; // Freddy Sr.'s name still rings a bell

// The supermarkets of Kaasland. px: shelf price factor, margin: what the chain keeps of the shelf price, minQ: stars,
// minAw: bekendheid before the inkoper calls back, fee: one-off listing fee, max: products they list (null = all).
export const CHAINS = [
  { id: 'dirk', name: 'Dirk van de Brug', slogan: 'Scherp aan de gracht', stores: 60, minAw: 10, minQ: 1, fee: 25000, px: 0.85, margin: 0.30, max: null, col: '#d81e1e',
    who: 'Inkoper Ruud Brug', note: "Amsterdam's own discounter, a store on every other bridge. Takes Lampas grade too, as long as the price is sharp." },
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
  { id: 'kaapra', kind: 'brand', name: 'McWey zet het op Kaapra', cost: 18000, gain: [3, 16], days: 2, text: "McWey films himself eating Eddy's Kip Shoarma kruiden straight from the jar. Could go viral. Could be McWey." },
  { id: 'abri', kind: 'brand', name: 'Abri-posters in Amsterdam', cost: 45000, gain: 14, days: 7, text: "Eddy's grin on two hundred bus shelters, from the Dam to Osdorp. Somebody will draw a moustache on it." },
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
  const capacity = () => Math.round(working().reduce((a, v) => a + JAR_RATE * (0.7 + 0.1 * (v.tempo || 3)), 0) * (auto() ? AUTO : 1));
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
    return null;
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

  // ------------------------------------------------------------------ the night: fill, then sell (called by the economy's new day)
  function onDay(d) {
    const P = ensure(); if (!built()) return null;
    // bekendheid: campaigns add, time takes away
    let add = 0; for (const k of P.camps) if (k.left > 0) { add += k.per; k.left--; }
    P.camps = P.camps.filter((k) => k.left > 0 || d - k.from < 14);
    P.aw = clamp(P.aw * 0.985 - 0.3 + add + (Object.values(P.list).filter((l) => l.on).length * 0.15), 0, 100);
    // fill: the vullers' jars, shared over the range by what was short yesterday, from blend above the reserve
    const cap = capacity(), blends = econ.ensure().blends, rows = [];
    let left = Math.max(0, Math.min(cap, JAR_CAP - jarCount())), filled = 0, kg = 0, glass = 0;
    // fill up to a day and a half of what the shops asked for last night (a first stock of 1.500 jars before anyone lists)
    const want = P.skus.map((s) => { const prev = P.last && P.last.want ? P.last.want[key(s)] || 0 : 0; const have = (P.jars[key(s)] || { n: 0 }).n; return Math.max(0, Math.round(Math.max(prev * 1.5, 1500) - have)); });
    const tot = want.reduce((a, b) => a + b, 0) || 1;
    for (let pass = 0; pass < 2 && left > 0; pass++) {
      P.skus.forEach((s, i) => {
        if (left <= 0 || want[i] <= 0) return;
        const z = sizeOf(s.g), bl = blends[s.b]; if (!bl || bl.kg <= P.reserve) return;
        const share = pass === 0 ? Math.round(cap * want[i] / tot * z.speed) : left;
        const n = Math.max(0, Math.min(share, left, want[i], Math.floor((bl.kg - P.reserve) * 1000 / z.g))); want[i] -= n;
        if (!n) return;
        const usedKg = n * z.g / 1000; bl.kg -= usedKg; if (bl.kg <= 0.001) delete blends[s.b];
        const j = P.jars[key(s)] || { n: 0, q: bl.q }; j.q = j.n + n ? (j.q * j.n + bl.q * n) / (j.n + n) : bl.q; j.n += n; P.jars[key(s)] = j;
        left -= n; filled += n; kg += usedKg; glass += n * z.glass;
      });
    }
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
      if (r.ask > 0 && r.n < r.ask * 0.6 && d - L.day >= 2) { /* two nights' grace for the first trucks */ L.short = (L.short || 0) + 1; if (L.short >= SHORT_OUT) { L.on = false; L.short = 0; lost.push(c); } } else L.short = 0;
      rows.push({ id: c.id, n: r.n, ask: r.ask, pay: Math.round(r.pay), short: L.short || 0 });
    }
    const net = Math.round(pay - glass);
    if (net) deps.addMoney(net);
    if (soldKg && deps.onKg) deps.onKg(soldKg); // the Kaasland Top 10 counts kilos sold
    P.last = { day: d, filled, kg: Math.round(kg), sold, pay: Math.round(pay), glass: Math.round(glass), rows, want: wantNext, lost: lost.map((c) => c.id) };
    P.hist.push({ d, sold, pay: net }); P.hist = P.hist.slice(-14);
    P.total.jars += sold; P.total.pay += net;
    const best = rows.slice().sort((a, b) => b.pay - a.pay)[0];
    if (filled || sold) deps.toast('POTJESLIJN', `${filled ? `The vullers filled ${nf(filled)} jars (${nf(kg)} kg). ` : `No jars filled${!crew().length ? ': no vullers at the line' : !P.skus.length ? ': no range picked' : ': no blend above the reserve'}. `}${sold ? `Supermarkets sold ${nf(sold)} jars: ${fmt(pay)}${best ? ` (best: ${CHAINS.find((c) => c.id === best.id).name})` : ''}, glass ${fmt(glass)}.` : ''}${rows.some((r) => r.short && r.short < SHORT_OUT) ? ' An inkoper is unhappy: empty shelves.' : ''}`, 5);
    for (const c of lost) deps.toast(`WEG BIJ ${c.name.toUpperCase()}`, DROPPED(c), 7);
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
  const BLEND_COL = { kip: '#c9773a', lams: '#9a6a3a', slager: '#a0502a', friet: '#d8a040', groen: '#6a8a3a', kebab: '#b0552a', speciaal: '#d8a020', woestijn: '#c0602a', polder: '#b8902a', gouden: '#e8b020' };
  function html() {
    const P = ensure(), r = deps.rank(), b = built(), crewN = crew().length, cap = capacity();
    let h = CSS + `<div class="pj-hero">${logoSVG('eddy', 64)}<div style="flex:1;position:relative"><h3>Eddy's Kruiden · potjes voor heel Kaasland</h3>
      <small>${b ? `Potjeslijn in De Overkapping${auto() ? ' with the Vulautomaat' : ' (hand doser)'} · ${crewN} vuller${crewN === 1 ? '' : 's'} at the line` : 'From a blue bag to a supermarket shelf.'}</small>
      <div class="pj-gel" title="Bekendheid: how many shoppers know the name. Campaigns raise it, it fades a little every day."><i style="width:${P.aw.toFixed(1)}%"></i><b>Bekendheid ${Math.floor(P.aw)} / 100</b></div></div></div>`;
    if (!b) {
      const need = [['Kruidenbaron rank', r >= 3], ['De Overkapping', loods.has('tent')], ['Tweede mengtafel', loods.has('tafel2')], ['The Potjeslijn (De Loods tab, W 120.000)', false]];
      h += `<div class="well" style="margin-top:8px"><b>The bulk trade only goes so far.</b> The joints take what they take. A jar of 100 g of Kip Shoarma kruiden on a supermarket shelf pays two to three times what the same 100 grams earn in a blue bag, and there are seven hundred supermarkets in Kaasland.<br><br>
        <b>What you need:</b><br>${need.map(([t, ok]) => `${ok ? '✔' : '✘'} ${t}`).join('<br>')}<br><br><small>The Potjeslijn brings four new Naknik places (the vullers). Later: the Vulautomaat (2.5× the jars) and, for a Spice Master, the Avondploeg (four more).</small></div>`;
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
    if (!P.skus.length) h += '<div class="well">Pick what goes in the jars. The vullers fill from the blend in stock that is left after the clients took their orders.</div>';
    P.skus.forEach((s, i) => {
      const bl = blendOf(s.b), z = sizeOf(s.g), j = P.jars[key(s)], ref = CHAINS.find((c) => c.id === 'pluis');
      const perKg = (eddyGets(s, ref) - z.glass) * 1000 / z.g;
      h += `<div class="pj-sku"><span class="pj-jar" style="--c:${BLEND_COL[s.b] || '#c9773a'}"></span><div style="flex:1"><b>${bl.name} · ${z.name}</b> <small>${stars(qOf(s))}</small><br>
        <small>shelf ${fmt2(shelf(s, ref))} · you get ${fmt2(eddyGets(s, ref))} − glass ${fmt2(z.glass)} = <b>W ${Math.round(perKg)}/kg</b> <span style="color:#070">(bulk W ${bl.value}/kg)</span> · stock ${nf(j ? j.n : 0)} jars · blend ${nf((blends[s.b] || { kg: 0 }).kg)} kg</small></div>
        <button class="b95" data-pjdel="${i}" title="Take it out of the range (the filled jars still sell)">✕</button></div>`;
    });
    if (P.skus.length < maxSkus()) h += `<div class="pj-add"><select id="pjB">${open.map((x) => `<option value="${x.id}">${x.name} (W ${x.value}/kg)</option>`).join('')}</select><select id="pjG">${SIZES.map((z) => `<option value="${z.g}"${z.g === 100 ? ' selected' : ''}>${z.name}</option>`).join('')}</select><button class="b95" id="pjAdd">Add to the range</button></div>`;
    h += `<div class="pj-add" style="margin-top:6px"><small>Bulk reserve: keep at least</small><select id="pjRes">${RESERVES.map((k) => `<option value="${k}"${k === P.reserve ? ' selected' : ''}>${nf(k)} kg</option>`).join('')}</select><small>of each blend in blue bags (for the Groothandel and spoed jobs).</small></div>`;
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
    body.querySelectorAll('[data-pjlist]').forEach((b) => b.onclick = () => msg(list(b.dataset.pjlist, b)));
    body.querySelectorAll('[data-pjcamp]').forEach((b) => b.onclick = () => { const [id, c] = b.dataset.pjcamp.split(':'); msg(campaign(id, c || null, b)); });
  }

  // ------------------------------------------------------------------ the line in De Overkapping (tent-local coordinates)
  const { THREE } = deps;
  const g = new THREE.Group(); g.visible = false; loods.tentGroup.add(g);
  const autoG = new THREE.Group(), handG = new THREE.Group(), shift2 = new THREE.Group(); g.add(autoG, handG, shift2);
  const MC = {}; const mt = (c, o) => { const k = c + (o ? JSON.stringify(o) : ''); return MC[k] || (MC[k] = deps.lam({ color: c, ...(o || {}) })); };
  const Z = -2.2, X0 = -29.2, X1 = -13.8, BY = 0.9; // belt line, its ends, belt height
  const steel = mt(0x9aa4ae), dark = mt(0x2a2c30), cream = mt(0xf2ead8);
  // the belt: frame, rails, legs, rollers at the ends
  deps.box(X1 - X0, 0.06, 0.5, dark, (X0 + X1) / 2, BY, Z, g);
  for (const dz of [-0.28, 0.28]) deps.box(X1 - X0 + 0.1, 0.12, 0.05, steel, (X0 + X1) / 2, BY + 0.03, Z + dz, g, false);
  for (let x = X0 + 0.3; x <= X1; x += 1.6) for (const dz of [-0.24, 0.24]) deps.box(0.06, BY, 0.06, steel, x, BY / 2, Z + dz, g, false);
  for (const x of [X0, X1]) { const r = deps.cyl(0.06, 0.06, 0.5, steel, x, BY, Z, g, 10); r.rotation.x = Math.PI / 2; }
  // 1. glass in: a pallet of shrink-wrapped trays of empty jars
  deps.box(1.2, 0.14, 1.0, mt(0xc49a62), -30.0, 0.07, Z, g);
  deps.box(1.1, 1.1, 0.95, mt(0xcfe6f2, { transparent: true, opacity: 0.6 }), -30.0, 0.7, Z, g);
  for (let y = 0.3; y < 1.25; y += 0.22) deps.box(1.12, 0.02, 0.97, mt(0x8ab8d8), -30.0, y, Z, g, false);
  deps.box(1.0, 0.85, 0.7, steel, -28.6, 0.42, Z, g); // the unscrambler table
  // 2a. the hand doser: a hopper on a stand, three spouts
  { deps.box(1.0, 0.06, 0.8, steel, -25.5, 1.7, Z, handG); for (const dx of [-0.42, 0.42]) for (const dz of [-0.34, 0.34]) deps.box(0.05, 1.7, 0.05, steel, -25.5 + dx, 0.85, Z + dz, handG, false);
    const hop = deps.cyl(0.42, 0.12, 0.7, steel, -25.5, 2.15, Z, handG, 16); hop.userData.k = 'hop';
    const sp = deps.cyl(0.4, 0.4, 0.04, mt(0xc9773a), -25.5, 2.46, Z, handG, 16); sp.userData.k = 'spice';
    for (const dx of [-0.25, 0, 0.25]) deps.cyl(0.03, 0.02, 0.6, steel, -25.5 + dx, 1.35, Z, handG, 6); }
  // 2b. the Vulautomaat: a rotary table with a star wheel under twelve spouts, a big hopper, a control cabinet
  const rotor = new THREE.Group(); rotor.position.set(-25.5, BY + 0.12, Z - 0.05); autoG.add(rotor);
  { deps.cyl(0.75, 0.8, BY + 0.05, mt(0x6a7480), -25.5, (BY + 0.05) / 2, Z - 0.05, autoG, 20);
    deps.cyl(0.72, 0.72, 0.06, steel, 0, 0, 0, rotor, 24);
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; deps.cyl(0.035, 0.035, 0.5, steel, Math.cos(a) * 0.55, 0.45, Math.sin(a) * 0.55, rotor, 6); }
    deps.cyl(0.5, 0.15, 0.8, steel, -25.5, 2.2, Z - 0.05, autoG, 18); deps.cyl(0.48, 0.48, 0.04, mt(0xc9773a), -25.5, 2.58, Z - 0.05, autoG, 18);
    deps.cyl(0.06, 0.06, 0.9, steel, -25.5, 1.45, Z - 0.05, autoG, 8);
    deps.box(0.6, 1.6, 0.4, mt(0xe8e8e0), -24.3, 0.8, Z - 0.75, autoG);
    deps.box(0.36, 0.24, 0.02, mt(0x2a8ad8, { emissive: 0x103a6a }), -24.3, 1.25, Z - 0.54, autoG, false);
    for (const [c, x] of [[0x3ad04a, -24.42], [0xd8302a, -24.18]]) deps.cyl(0.035, 0.035, 0.03, mt(c, { emissive: c }), x, 0.95, Z - 0.54, autoG, 8).rotation.x = Math.PI / 2; }
  // 3. the capping tower, 4. the labeller with its roll, 5. the carton table
  deps.box(0.5, 1.5, 0.45, mt(0x2a5aa8), -22.6, 0.75 + 0.2, Z - 0.5, g); deps.box(0.6, 0.2, 0.3, mt(0x2a5aa8), -22.6, 1.45, Z - 0.15, g);
  deps.box(0.1, 0.9, 0.1, steel, -22.6, 2.0, Z - 0.5, g); deps.box(0.3, 0.3, 0.3, mt(0xc2412d), -22.6, 2.5, Z - 0.5, g); // the cap hopper: red lids
  deps.box(0.7, 1.1, 0.4, mt(0xe8e8e0), -19.6, 0.55, Z - 0.5, g);
  const roll = deps.cyl(0.22, 0.22, 0.14, mt(0xf4b81a), -19.6, 1.3, Z - 0.42, g, 18); roll.rotation.x = Math.PI / 2;
  deps.box(1.6, 0.06, 0.8, steel, -16.6, 0.8, Z + 0.75, g); for (const dx of [-0.72, 0.72]) deps.box(0.05, 0.8, 0.7, steel, -16.6 + dx, 0.4, Z + 0.75, g, false);
  const ctex = deps.canvasTex(128, 96, (c) => { c.fillStyle = '#c8a070'; c.fillRect(0, 0, 128, 96); c.fillStyle = '#a07a48'; c.fillRect(0, 44, 128, 8); c.fillStyle = '#f4b81a'; c.fillRect(20, 14, 88, 30); c.strokeStyle = '#7a1712'; c.lineWidth = 3; c.strokeRect(20, 14, 88, 30); c.fillStyle = '#7a1712'; c.font = 'bold 20px Georgia'; c.textAlign = 'center'; c.fillText("EDDY'S", 64, 36); c.font = 'bold 12px Arial'; c.fillStyle = '#3a2a1a'; c.fillText('24 × KRUIDEN', 64, 72); });
  const cartonM = deps.lam({ map: ctex });
  for (const dx of [-0.45, 0.05, 0.5]) deps.box(0.42, 0.3, 0.32, cartonM, -16.6 + dx, 0.98, Z + 0.75, g);
  // 6. the output pallet: cartons stack up with the jars in stock
  deps.box(1.2, 0.14, 1.0, mt(0xc49a62), -12.9, 0.07, Z, g);
  const cartons = []; for (let lv = 0; lv < 5; lv++) for (let k = 0; k < 6; k++) { const c = deps.box(0.38, 0.28, 0.32, cartonM, -12.9 + (k % 3 - 1) * 0.4, 0.28 + lv * 0.29, Z + (k < 3 ? -0.18 : 0.18), g); c.visible = false; cartons.push(c); }
  // the banner over the line
  const ban = new THREE.Mesh(new THREE.PlaneGeometry(6, 0.9), deps.lam({ map: deps.signTex([{ t: "EDDY'S KRUIDEN · POTJESLIJN", size: 40 }], '#c2412d', '#ffe9a8', 768, 116), side: THREE.DoubleSide }));
  ban.position.set(-21.5, 3.9, Z); g.add(ban);
  for (const dx of [-2.8, 2.8]) deps.box(0.02, 1.4, 0.02, dark, -21.5 + dx, 5.0, Z, g, false);
  // the Avondploeg: anti-fatigue mats on the far side and a second stack of trays
  for (const x of [-25.5, -23.6, -19.6, -16.2]) deps.box(0.8, 0.02, 0.6, mt(0x2a2a2a), x, 0.012, Z - 1.3, shift2, false);
  for (const x of [-27.4, -25.5, -22.6, -17.0]) deps.box(0.8, 0.02, 0.6, mt(0x2a2a2a), x, 0.012, Z + 1.0, g, false);
  // jars on the belt: glass, spice and a lid, as instances; spice shows after the doser, lids after the capper, labels after the labeller
  const N = 52, SP = (X1 - X0) / N;
  const jarG = new THREE.CylinderGeometry(0.075, 0.075, 0.16, 10), fillG = new THREE.CylinderGeometry(0.066, 0.066, 0.12, 10), lidG = new THREE.CylinderGeometry(0.08, 0.08, 0.035, 10), labG = new THREE.CylinderGeometry(0.077, 0.077, 0.07, 10, 1, true);
  const iJar = new THREE.InstancedMesh(jarG, deps.lam({ color: 0xcfe6f2, transparent: true, opacity: 0.55 }), N), iFill = new THREE.InstancedMesh(fillG, deps.lam({ color: 0xc9773a }), N), iLid = new THREE.InstancedMesh(lidG, mt(0xc2412d), N), iLab = new THREE.InstancedMesh(labG, mt(0xf4b81a), N);
  for (const m of [iJar, iFill, iLid, iLab]) { m.frustumCulled = false; g.add(m); }
  const m4 = new THREE.Matrix4(), zero = new THREE.Matrix4().makeScale(0, 0, 0);
  let off = 0;
  function placeJars() {
    for (let i = 0; i < N; i++) {
      const x = X0 + 0.2 + ((i * SP + off) % (X1 - X0 - 0.4)), y = BY + 0.03 + 0.08;
      m4.makeTranslation(x, y, Z); iJar.setMatrixAt(i, m4);
      m4.makeTranslation(x, y - 0.015, Z); iFill.setMatrixAt(i, x > -25.4 ? m4 : zero);
      m4.makeTranslation(x, y + 0.095, Z); iLid.setMatrixAt(i, x > -22.5 ? m4 : zero);
      m4.makeTranslation(x, y, Z); iLab.setMatrixAt(i, x > -19.5 ? m4 : zero);
    }
    for (const m of [iJar, iFill, iLid, iLab]) m.instanceMatrix.needsUpdate = true;
  }
  placeJars();
  const sol = deps.solid(X0 - 1.4, X1 + 1.5, -28.4 + Z - 0.45, -28.4 + Z + 0.45); sol.off = true; // world coords (the tent group sits at HZ -28.4)
  const capSol = deps.solid(-17.5, -15.7, -28.4 + Z + 0.35, -28.4 + Z + 1.2); capSol.off = true;
  const autoSol = deps.solid(-26.4, -23.9, -28.4 + Z - 0.95, -28.4 + Z + 0.45); autoSol.off = true;
  let applyT = 0, lastFill = '';
  const running = () => built() && working().length > 0 && ensure().skus.length > 0;
  function apply() {
    const b = built(), a = auto(); g.visible = b; handG.visible = b && !a; autoG.visible = b && a; shift2.visible = b && loods.has('ploeg2');
    sol.off = capSol.off = !b; autoSol.off = !(b && a);
    const n = Math.min(cartons.length, Math.ceil(jarCount() / 2400)); cartons.forEach((c, k) => { c.visible = k < n; });
    const s = ensure().skus[0], col = new THREE.Color(s ? BLEND_COL[s.b] || '#c9773a' : '#c9773a'), ck = col.getHexString();
    if (ck !== lastFill) { lastFill = ck; iFill.material.color.copy(col); g.traverse((o) => { if (o.userData.k === 'spice') o.material = mt(col.getHex()); }); }
  }
  function update(dt) {
    applyT -= dt; if (applyT <= 0) { applyT = 1; apply(); }
    if (!g.visible || !loods.tentGroup.visible) return;
    if (running()) { const v = auto() ? 0.9 : 0.4; off = (off + dt * v) % (X1 - X0); placeJars(); rotor.rotation.y += dt * (auto() ? 2.2 : 0); roll.rotation.y += dt * 3; }
  }
  apply();

  return { ensure, built, visible, onDay, html, bind, update, apply, stories, capacity, running, list, campaign, demand, shelf, eddyGets, CHAINS, CAMPAIGNS, SIZES, jarCount };
}
