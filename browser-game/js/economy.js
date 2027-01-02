// Spice economy, step 1: De Kruidenbeurs (spice market) and the warehouse stock.
// A market day passes when Eddy ends it: after a raid (which takes the whole day), or by sleeping / Dag afsluiten after
// a work day (warehouse work and deliveries). Spice orders arrive two market days later, or the next morning with express.
// Prices drift every day, news events shake one ingredient up or down for a few days, and owned territories
// make the home market a little cheaper. Everything lives in state.econ, which main.js saves.
// Later steps (blends, clients, machines, territory control, faction heat) build on this module.

import { wie, isKroon } from './kroonwie.js'; // who holds the season of De Kroon
import { TRUCKS as KAPING_TRUCKS } from './kaping.js'; // (design 2) the kaping trucks: who tips, crates, price (pure data, no THREE)
import { K, M, MOQ, BUY_STEPS } from './schaal.js'; // (2026-12-06) bulk trade: kilos x K, fixed money x M
export const INGREDIENTS = [
  // id, name, base W/kg, daily supply in kg (null = unlimited), who controls it
  { id: 'paprika', name: 'Paprika', base: 6, supply: null, from: 'Open market' },
  { id: 'komijn', name: 'Komijn', base: 9, supply: null, from: 'Open market' },
  { id: 'knoflook', name: 'Knoflook', base: 5, supply: null, from: 'Open market' },
  { id: 'koriander', name: 'Koriander', base: 8, supply: null, from: 'Open market' },
  { id: 'peper', name: 'Zwarte peper', base: 10, supply: null, from: 'Open market' }, // Slagerskruiden (2026-11-29)
  { id: 'uienpoeder', name: 'Uienpoeder', base: 4, supply: null, from: 'Open market' }, // Frietkruiden (2026-11-29)
  { id: 'kurkuma', name: 'Kurkuma', base: 11, supply: 40, from: 'Abdavissies (Kurkumaloods)' },
  { id: 'kaneel', name: 'Kaneel', base: 14, supply: 30, from: "Abdavissies (Kaneelsilo's)" },
  { id: 'kardemom', name: 'Kardemom', base: 28, supply: 15, from: 'Abdavissies (Kardemomdok)' },
  { id: 'saffraan', name: 'Saffraan', base: 450, supply: 3, from: 'Abdavissies (Saffraanpier)', fixedBase: true }, // already the dear one: not raised by SPICE_COST
  // the Woestijnkruiden: only the Paravim bring these, on their caravans, once Eddy has settled with Ras al Gara (gate: state.paravim)
  { id: 'raselhanout', name: 'Ras el hanout', base: 22, supply: 20, from: 'Paravim caravan (De Zandwijk)', gate: 'paravim' },
  // za'atar and sumak moved to the Noshgey's Bio "superfood" stall for the Groene Shoarma (2026-11-29), so the desert blend brings two new spices, not four
  { id: 'sumak', name: 'Sumak', base: 16, supply: 25, from: 'Noshgey Kariot superfood stall (Hipsterheuvel)' },
  { id: 'zaatar', name: "Za'atar", base: 14, supply: 25, from: 'Noshgey Kariot superfood stall (Hipsterheuvel)' },
  { id: 'harissa', name: 'Harissa', base: 12, supply: 30, from: 'Paravim caravan (De Zandwijk)', gate: 'paravim' },
  // fenegriek: the Blokaas' "smaakje". On the market once Eddy has worked out their recipe (js/blokaas.js, gate: state.blokaasRecept)
  { id: 'fenegriek', name: 'Fenegriek', base: 7, supply: 12, from: 'Blokaas Specijeren (Almere): small lots only', gate: 'blokaasRecept' }, // js/blokaas.js raises it once Eddy has their supplier list
];
for (const g of INGREDIENTS) if (g.supply) g.supply *= K; // daily lots of the scarce spices, in bulk kilos
// Economy tuning (2026-12-06, lead designer review priority 2: make buying a real decision). Spice used to be only ~18% of
// what a client pays, so the best grade always won and the news hardly mattered. SPICE_COST raises every base price
// (spice is now ~35% of a Standaard Kip sale) and QUALITY_PAY below lets each client pay for quality its own way.
// Checked with a one-day District 1 calculation (tools/econ-sim.mjs): daily trade profit about -10%, and the best grade differs per client and blend.
export const SPICE_COST = 2;
for (const g of INGREDIENTS) if (!g.fixedBase) g.base = Math.round(g.base * SPICE_COST * 10) / 10;
// The later recipes' own spices cost more on top (gameplay audit T10): Friet, Kebab, Speciaal and the rest were made of the cheap
// open-market spices, so spice was only 20-24% of their price, the best grade was a fixed answer and a 55% news swing moved the
// price by 3-5%. With these their Standaard spice is 30-35% of a sale, like Kip and Lams, and the news on their signature spice counts.
export const LATE_SPICE = { peper: 1.5, uienpoeder: 3, zaatar: 1.3, sumak: 1.3, kaneel: 3, kurkuma: 2, kardemom: 2, raselhanout: 1.5, harissa: 1.5, fenegriek: 3 };
for (const g of INGREDIENTS) if (LATE_SPICE[g.id]) g.base = Math.round(g.base * LATE_SPICE[g.id] * 10) / 10;
export const GRADES = [
  { id: 'lampas', name: 'Lampas', mult: 0.6, stars: 1, note: 'cheap, diluted, smells of flour', news: false }, // (2026-12-06, approved) the Lampas cut it with flour whatever the news: a spike pushes you a grade down
  { id: 'std', name: 'Standaard', mult: 1, stars: 3, note: 'honest spice' },
  { id: 'bio', name: 'Bio', mult: 1.8, stars: 5, note: 'Noshgey Kariot artisanal, overpriced, very good' },
];
// Blends the Naknikim mix: kg of each ingredient per 10 kg of blend, and the blend's base value per kg.
// Progressive unlocks (Tristan 2026-11-29): Eddy starts with Kip Shoarma only. Every recipe opens at a story milestone
// (at: a MILESTONES id below) or a story gate (gate: a state flag), and a recipe that isn't open is simply not on the PC.
// The spices follow the recipes: the Kruidenbeurs only lists what an open recipe uses (ingOpen), one or two new ones a step.
// page: the notebook page Ome Joop has for it (js/npcs.js); reaching the milestone hands Eddy the page.
export const BLENDS = [
  { id: 'kip', name: 'Kip Shoarma', mix: { paprika: 4, knoflook: 3, komijn: 3 }, value: 35, note: "Dad's classic. Every joint wants it." },
  { id: 'lams', at: 'd1', name: 'Lams Shoarma', mix: { komijn: 3, koriander: 3, knoflook: 2, paprika: 2 }, value: 40, note: 'Earthy, for the lamb spit. Old-school clients love it.' },
  { id: 'slager', at: 'a1half', name: 'Slagerskruiden', mix: { knoflook: 3, koriander: 2, paprika: 2, komijn: 1, peper: 2 }, value: 45, note: "Freddy Sr.'s butcher blend, from page 1 of his notebook. Heavy on the pepper.", page: 1 },
  { id: 'friet', at: 'act1', name: 'Frietkruiden', mix: { paprika: 4, uienpoeder: 3, knoflook: 2, peper: 1 }, value: 50, note: 'The Lampas snack spice, done properly: every patat in Oude Kaaswijk wants it.' },
  { id: 'groen', at: 'a2half', name: 'Groene Shoarma', mix: { zaatar: 3, sumak: 2, koriander: 2, knoflook: 2, komijn: 1 }, value: 70, note: 'Noshgey style: herbs, sumak and a story about a farm. Best with Bio.' },
  { id: 'kebab', at: 'act2', name: 'Kebab Kruiden', mix: { paprika: 3, komijn: 2, koriander: 2, knoflook: 2, kaneel: 1 }, value: 60, note: 'Needs a pinch of Abdavissies kaneel.' },
  { id: 'speciaal', at: 'a3half', name: 'Shoarma Speciaal', mix: { paprika: 3, komijn: 2, knoflook: 2, kurkuma: 2, kardemom: 1 }, value: 80, note: 'Page 2 of the notebook. Kardemom makes it sing.', page: 2 },
  { id: 'woestijn', name: 'Woestijn Shoarma', mix: { paprika: 3, komijn: 2, raselhanout: 3, harissa: 2 }, value: 95, note: "Ras al Gara's caravan blend. The joints in De Zandwijk want nothing else.", gate: 'paravim' },
  { id: 'polder', name: 'Polder Shoarma', mix: { paprika: 3, komijn: 2, knoflook: 2, fenegriek: 2, koriander: 1 }, value: 55, note: 'The Blokaas recipe, done honestly: real fenegriek, no Ve-tsin. Smells of curry and Almere.', gate: 'blokaasRecept', hide: true },
  { id: 'gouden', name: 'De Gouden Mix', mix: { komijn: 3, paprika: 2, knoflook: 2, koriander: 2, saffraan: 1 }, value: 150, note: "The legendary blend that made Freddy Sr. king. Saffraan from the pier, cumin from the dock.", gate: 'finale' },
];
// The milestones the recipes and the rest of the trade open at. Reached once, kept for good (state.econ.unl).
// feat: what else appears on the PC at that point. Old saves get everything up to where they are, without banners.
export const MILESTONES = [
  { id: 'd1', name: 'the first 3 raids', feat: ['lampas', 'express'] },
  { id: 'a1half', name: 'halfway through Act 1' },
  { id: 'act1', name: 'the end of Act 1', feat: ['bio', 'trends', 'machines', 'repair'] },
  // per-act extras (2026-12-05, Tristan: start slow, earn things): a first joint in an act opens its parts, halfway its night jobs and sieges
  { id: 'a2in', name: 'a first joint on Hipsterheuvel', feat: ['a2parts'] },
  { id: 'a2half', name: 'halfway through Act 2', feat: ['inkoop', 'a2nights'] },
  { id: 'act2', name: 'the end of Act 2', feat: ['werk'] },
  { id: 'a3in', name: 'a first joint in De Duistere Dokken', feat: ['a3parts'] },
  { id: 'a3half', name: 'halfway through Act 3', feat: ['a3nights'] },
  { id: 'act3', name: 'the end of Act 3' },
];
export const FEAT_TEXT = {
  lampas: 'Lampas grade spice on the Kruidenbeurs (cheap, 1 star, and the spice news never moves its price)', express: 'Express delivery (tomorrow morning, +25%)',
  bio: 'Bio grade spice (5 stars, the Noshgey\'s best)', trends: 'Price trends and the Kaasland spice news',
  machines: 'Machinehandel on Kaasplaats: buy and sell shoarma machines', repair: 'The repair table: hire Werkplaats-chef Henk to fix broken machines',
  inkoop: 'A second computer in De Hal: hire Willem de Inkoper to buy your spices for you', werk: 'De Werkplaats: build machines from parts (see Monteur Mo)',
  a2parts: 'Garage Mo has Hipsterheuvel parts: a refrigerated hold and an electric assist motor (and artisan Werkplaats parts once it opens)',
  a2nights: 'Noshgey Kariot targets on the Plannenbord, and their Daktuin job: rare seeds from a rooftop greenhouse. Careful: the Noshgey can now come for your warehouse too',
  a3parts: 'Garage Mo has dock parts: steel plating and smuggler\'s nitrous (and imported Werkplaats parts)',
  a3nights: 'Abdavissies targets on the Plannenbord, and their Smokkelruim job: lift a guard\'s keys and open the smuggler\'s container. The Abdavissies can now come for your warehouse too',
};
const unlOf = (st) => (st && st.econ && st.econ.unl) || {};
export const featOpen = (f, st) => MILESTONES.some((m) => (m.feat || []).includes(f) && unlOf(st)[m.id]);
export const blendOpenSt = (b, st) => !!b.mix && (!b.at || !!unlOf(st)[b.at]) && (!b.gate || !!(st && st[b.gate]));

// Acts 1-3: the joints Eddy takes there open the district's key accounts (KEY_ACCOUNTS below)
const LAMPAS_JOINTS = ['frietwijk', 'sauzenbuurt', 'knoflooksteeg', 'mayonaisemarkt', 'loempialaan', 'halvekipplein', 'bitterbalbuurt', 'pindasausplein'];
const NOSH_JOINTS = ['joppiehaven', 'frikandelhaven', 'havermelkhaven', 'kombuchakwartier', 'gembergracht', 'avocadoakkers', 'glutenvrijegaarde', 'quinoaplantage', 'oatoase', 'speltpolder'];
const ABD_JOINTS = ['komijnkade', 'kaneelsilos', 'paprikapakhuis', 'kruidnagelkade', 'peperhaven', 'kurkumaloods', 'saffraanpier', 'nootmuskade', 'smokkelsloot', 'containerchaos', 'kardemomdok'];
const PARA_JOINTS = ['couscouskade', 'zaatarmarkt', 'sumaksteeg', 'harissahof', 'dadelplein', 'kasbahalgara'];
const HAAG_JOINTS = ['achterkamertje', 'drogegreen', 'goudengraat', 'zoutekakker', 'casinodepier', 'witteboord']; // Den Kaas (js/denkaas.js): no heat, no campaigns: the gentlemen don't send anybody round
// Rival pressure after Act 1 (gameplay audit T3): the faction of the act in progress hits the trade, not just one client. While its
// heat is at a campaign's `heat`, a faction starts one new campaign on `daily` of the market days. undercut (both): their biggest
// district's key accounts pay `pay` for `days`, ended by a raid on any joint there; poach (Abdavissies): one key account in `per` buys
// from them for `days`, ended by a raid on a joint in its district; block (Abdavissies): spice costs `cost`x until their harbour fee (`fee` of yesterday's trade) or a raid
// in De Duistere Dokken; spoil (both): `share` of the biggest blend on the shelves (at most `max` kg), `guard` with a Naknik on guard
// at a Pand. Tribute ends all of a faction's campaigns. bomb: what a review-bombed client or key account pays (any district now);
// toll: the Abdavissies' cash cut at heat 80 on `chance` of the days, `share` of yesterday's trade; tribute: Acts 2-3 tribute
// x (1 + joints / tribute); empire: heat a day for each joint held outside the faction's own streets.
export const PRESSURE = { daily: 0.6, undercut: { heat: 30, days: 3, pay: 0.65 }, poach: { heat: 40, days: 4, per: 6 }, block: { heat: 30, days: 3, cost: 1.3, fee: 0.05 }, spoil: { heat: 55, share: 0.15, guard: 0.05, max: 20 * K }, bomb: 0.6, toll: { share: 0.07, chance: 0.7 }, tribute: 20, empire: 0.15 };
// Credit (gameplay audit T6): a late client on credit pays in 1-2 days, a day more for each bill still open, and may default when it
// falls due: risk = base + perBill x (their other open bills) + (60 - trust) / trust, at most max. A default stays on the books `bad`
// days for the Klusbord debt job (which pays `job` of what they owe), then is written off. Cash terms: they pay at once, `cash` of
// the price. The haggle card's "insist" works with insist[0] + insist[1] x trust / 100 (it was a flat 55%, so 20% off always won).
export const CREDIT = { base: 0.08, perBill: 0.08, trust: 800, max: 0.5, bad: 5, job: 0.9, cash: 0.9, insist: [0.2, 0.65] };
// spoed customers (js/spoed.js): shops and kitchens in De Peperpijp, the old quarter round the Albert Kuipmarkt off the A10
export const SPOED_KLANTEN = ['Grillroom Zuid', 'Restaurant De Lepel', 'Kapsalon King', 'Snackbar Bij Henk', 'Eetcafé Het Kuipje', 'Toko Sranang', 'Shoarma Ferdinand Bol'];
// Spice orders (Kruidenbeurs, phone, Loods pallets) arrive on the morning ORDER_DAYS market days later; express: 1 day, +EXPRESS
export const ORDER_DAYS = 2, EXPRESS = 0.25;
// spice news (2026-12-06, approved: a bit bigger, was 25-45%): one spice jumps or drops this much for 2-3 days. Lampas grade ignores it
export const NEWS_MIN = 0.3, NEWS_MAX = 0.55;
export const REST_EVERY = 3; // balance 2026-11-19: one lazy day in three, the others need an outing first
// raid day or work day (gameplay audit T7): on a raid day the van is at the raid, so Shooki's courier does tonight's round and keeps
// COURIER_CUT of what the clients and joints pay; the day's delivery run earns a sales visit: one buyer pays VISIT_PAY more tonight, or takes VISIT_KG more
export const COURIER_CUT = 0.25, COURIER_MAX = 0.5 /* of what the raid paid: a raid that was won never costs money (playtest 2026-12-31) */, VISIT_PAY = 0.2, VISIT_KG = 0.5, ALT_PAY = 0.85; // ALT_PAY: what a joint pays for its second-choice blend
// Key accounts (gameplay audit T4 + T5): every joint taken in Acts 1-3 used to buy a flat 50 kg a day of its district's blend, with no
// trust, quality bar or penalty, and Friet, Groene and Speciaal had no buyer at all. Now each district has named buyers that open as Eddy
// holds more of its joints (need), each with a blend (alt until that recipe opens), a kind, a minimum quality and trust like a client.
// Trust sets the order: ACCT_VOL(trust) x kg (60 trust = x0.96, 100 = x1.2, 20 = x0.72). group: the buurt (js/buurtrep.js) whose mood moves the price.
// Kilos at full hold: Oude Kaaswijk 450, Hipsterheuvel 470, Dokken 550, Zandwijk 300 (was 50 a joint: 400 / 500 / 550 / 300). Retune here.
export const KEY_ACCOUNTS = [
  { id: 'ka_patat', group: 'Oude Kaaswijk', ids: LAMPAS_JOINTS, need: 1, name: 'Cafetaria De Gouden Patat', who: 'Patatbaas Gerrit', blend: 'friet', alt: 'kip', kg: 12, minQ: 2, kind: 'loyal' },
  { id: 'ka_snackkar', group: 'Oude Kaaswijk', ids: LAMPAS_JOINTS, need: 3, name: 'Snackwagens Bakkie Pleur', who: 'Pleur', blend: 'kip', kg: 10, minQ: 1, kind: 'haggler' },
  { id: 'ka_frituur', group: 'Oude Kaaswijk', ids: LAMPAS_JOINTS, need: 5, name: 'Frituurketen Vet & Co (5 cafetarias)', who: 'Inkoper Joke', blend: 'friet', alt: 'kip', kg: 15, minQ: 3, kind: 'picky' },
  { id: 'ka_kantine', group: 'Oude Kaaswijk', ids: LAMPAS_JOINTS, need: 7, name: 'Kantine VV Kaaswijk Boys', who: 'Penningmeester Ab', blend: 'kip', kg: 8, minQ: 1, kind: 'late' },
  { id: 'hh_bowl', group: 'Hipsterheuvel', ids: NOSH_JOINTS, need: 1, name: 'Bowlbar Groen & Eerlijk', who: 'Founder Sverre', blend: 'groen', alt: 'lams', kg: 8, minQ: 4, kind: 'picky' },
  { id: 'hh_foodhall', group: 'Hipsterheuvel', ids: NOSH_JOINTS, need: 3, name: 'Foodhall De Fermenteerderij', who: 'Curator Isis', blend: 'lams', kg: 12, minQ: 3, kind: 'picky' },
  { id: 'hh_cater', group: 'Hipsterheuvel', ids: NOSH_JOINTS, need: 6, name: 'Catering Plantaardig Plezier', who: 'Chef Jip', blend: 'groen', alt: 'lams', kg: 15, minQ: 4, kind: 'picky' },
  { id: 'hh_festival', group: 'Hipsterheuvel', ids: NOSH_JOINTS, need: 9, name: 'Festival Kombucha Koorts', who: 'Producer Floor', blend: 'groen', alt: 'lams', kg: 12, minQ: 3, kind: 'late' },
  { id: 'dd_kraan', group: 'Dokken', ids: ABD_JOINTS, need: 1, name: 'Havenkantine De Kraan', who: 'Kantinejuf Wil', blend: 'kebab', alt: 'kip', kg: 12, minQ: 2, kind: 'haggler' },
  { id: 'dd_rederij', group: 'Dokken', ids: ABD_JOINTS, need: 4, name: 'Rederij Zoutwater (ship galleys)', who: 'Kok Ahmed', blend: 'kebab', alt: 'kip', kg: 15, minQ: 2, kind: 'late' },
  { id: 'dd_hotel', group: 'Dokken', ids: ABD_JOINTS, need: 6, name: 'Hotel Ankerplaats', who: 'Souschef Marloes', blend: 'speciaal', alt: 'kebab', kg: 10, minQ: 4, kind: 'picky' },
  { id: 'dd_import', group: 'Dokken', ids: ABD_JOINTS, need: 9, name: 'Groothandel Oost-West Import', who: 'Meneer Taş', blend: 'speciaal', alt: 'kebab', kg: 18, minQ: 3, kind: 'haggler' },
  { id: 'zw_kasbah', group: 'Zandwijk', ids: PARA_JOINTS, need: 1, name: 'Restaurant Kasbah', who: 'Madame Yamina', blend: 'woestijn', alt: 'kip', kg: 15, minQ: 3, kind: 'loyal' },
  { id: 'zw_souk', group: 'Zandwijk', ids: PARA_JOINTS, need: 4, name: 'Souk Zandwijk (spice stalls)', who: 'Broer Rachid', blend: 'woestijn', alt: 'kip', kg: 15, minQ: 2, kind: 'haggler' },
  { id: 'dk_ministerie', group: 'Den Kaas', ids: HAAG_JOINTS, need: 1, name: 'Bedrijfskantine Ministerie van Zaken', who: 'Facilitair manager Annemiek', blend: 'speciaal', alt: 'kebab', kg: 12, minQ: 4, kind: 'late' }, // the government pays late, and it always pays (never a bad debt)
  { id: 'dk_kamer', group: 'Den Kaas', ids: HAAG_JOINTS, need: 2, name: 'Restaurant van de Kaaskamer', who: 'Bode Wijnand', blend: 'speciaal', alt: 'kebab', kg: 14, minQ: 4, kind: 'late' },
  { id: 'dk_kurhaus', group: 'Den Kaas', ids: HAAG_JOINTS, need: 3, name: 'Kurhotel Kaasveningen', who: 'Hotelmanager Josephine', blend: 'speciaal', alt: 'kebab', kg: 14, minQ: 4, kind: 'late' }, // two weddings a week and a congress about water
  { id: 'dk_ambassade', group: 'Den Kaas', ids: HAAG_JOINTS, need: 5, name: 'Cateraar van de Ambassades', who: 'Chef de cuisine Armand', blend: 'woestijn', alt: 'speciaal', kg: 15, minQ: 4, kind: 'late' }, // forty embassies, one kitchen, no questions
];
for (const a of KEY_ACCOUNTS) { a.kg *= K; a.acct = true; }
const ACCT_VOL = (t) => 0.6 + 0.6 * t / 100;
const DISTRICT_NAME = { 'Oude Kaaswijk': 'Oude Kaaswijk', Hipsterheuvel: 'Hipsterheuvel', Dokken: 'De Duistere Dokken', Zandwijk: 'De Zandwijk', 'Den Kaas': 'Den Kaas' };
const DISTRICTS = Object.keys(DISTRICT_NAME).filter((g) => g !== 'Den Kaas').map((g) => ({ name: g, ids: KEY_ACCOUNTS.find((a) => a.group === g).ids })); // the joints of each district, for the rival campaigns (T3)
// a spice is on the market once a recipe Eddy can make uses it (and its story gate, if any, is open)
export const ingOpen = (g, st) => (!g.gate || !!(st && st[g.gate])) && BLENDS.some((b) => blendOpenSt(b, st) && b.mix[g.id]);
export const PER_NAKNIK = 10 * K; // kg of blend each Naknik mixes per market day (x 0.8-1.2 by Tempo, sollicitanten.js kgOf; tips.js says so)
const WHOLESALE_KG = 40 * K;
// Clients: the joints Eddy owns (plus Schmatzel, Dad's oldest friend). Each orders one blend a day.
// kind: loyal (never complains), haggler (angles for discounts), late (pays a day or two late), picky (high minimum quality)
export const CLIENTS = [
  { id: 'schmatzel', name: 'Shoarma Schmatzel', blend: 'kip', kg: 8, minQ: 1, kind: 'loyal', who: 'Schmatzel' },
  { id: 'spekbuurt', name: 'Slager & Shoarma Spekbuurt', blend: 'kip', kg: 15, minQ: 2, kind: 'haggler', who: 'Manager Kees' },
  { id: 'kroketkade', name: 'Snackbar Kroketkade', blend: 'lams', alt: 'kip', kg: 10, minQ: 3, kind: 'picky', who: 'Frituurbaas Ruud' },
  { id: 'uitjesbuurt', name: 'Snackbar Uitjesbuurt', blend: 'kebab', alt: 'kip', kg: 8, minQ: 2, kind: 'late', who: 'Mevrouw Ui' },
  { id: 'bram', name: 'Slagerij Bram', blend: 'slager', alt: 'lams', kg: 10, minQ: 3, kind: 'picky', who: 'Slager Bram' }, // joins through Slager Bram (NPC)
];
for (const c of CLIENTS) c.kg *= K; // a joint's daily order, in kilos of blend
// What a client pays per kg, as a factor of the blend's value, at 1 to 5 stars (in between: interpolated). Was the same
// for everyone (0.6 + 0.15 x stars), so Bio always paid best. Now the grade is a choice: a loyal corner joint pays hardly
// more for Bio, a haggler stops paying extra above 2-3 stars, a picky client pays a lot for Bio. Below a client's minQ
// it still pays half (not the loyal ones). 'market' is for buyers without a kind (district joints default, phone, spoed).
export const QUALITY_PAY = {
  // 2 stars tuned 2026-12-06 (approved): 0.01 lower for Kip's clients puts Lampas+Std and Standaard ~3% apart, so drift and news flip it about once a week
  loyal: [1.0, 1.09, 1.12, 1.16, 1.2],
  haggler: [0.85, 1.07, 1.12, 1.17, 1.22],
  late: [0.8, 1.05, 1.12, 1.24, 1.36],
  picky: [0.75, 0.93, 1.12, 1.4, 1.68],
  market: [0.8, 1.06, 1.12, 1.24, 1.36],
};
export const QUALITY_NOTE = { loyal: 'hardly pays extra for quality', haggler: 'pays little extra above 2 stars', late: 'pays a fair premium for quality', picky: 'pays a lot for Bio', market: '' };
export function qualityPay(kind, q) { const t = QUALITY_PAY[kind] || QUALITY_PAY.market, x = Math.min(5, Math.max(1, +q || 1)) - 1, i = Math.min(3, Math.floor(x)); return t[i] + (t[i + 1] - t[i]) * (x - i); }
const HAGGLES = [
  'Brother, this chicken spice makes my meat look sad, I no pay full today!',
  'My cousin sells paprika for half. Half! You give me discount or I call him.',
  'Customer said the shoarma tasted like Tuesday. You know what Tuesday tastes like? Discount.',
  'I pay you... next week. Or now, if 30% less. Your choice, my friend.',
];
const COMPLAINTS = ['This is Lampas quality! I can taste the flour!', 'My grill is crying. Better spice, or I go back to the Lampas.', 'Too much salt, not enough soul.']; // kg the Groothandel buys per day (clients pay better, from step 3)
const MISTAKES = ['Boss, I sneezed in the komijn.', 'I used the paprika as a pillow. Sorry.', 'I mixed in the dark. It is very... surprise.', 'The bowl fell. The floor is now Kip Shoarma.', 'I tasted to check. Then I tasted more.'];
// Shoarma machines: Freddy Sr.'s old trade. Buy used (Kaasplaats offers, rolled per day) or new (Van Kruidenburg),
// sell them to client joints. An installed machine makes that joint sell more shoarma, so it orders more spice.
export const MACHINES = [
  { id: 'grill', name: 'D\u00f6ner grill', used: 550, new: 1100, sell: 1400, vol: 0.4 },
  { id: 'oven', name: 'Pita oven', used: 380, new: 800, sell: 1000, vol: 0.2 },
  { id: 'frituur', name: 'Frituur', used: 300, new: 650, sell: 850, vol: 0.15 },
  { id: 'snijder', name: 'Vleessnijmachine', used: 200, new: 450, sell: 600, vol: 0.1 },
];
for (const m of MACHINES) { m.used *= M; m.new *= M; m.sell *= M; }
const MACHINE_CAP = 4; // machines the home warehouse can hold besides the spice
const COMPLAINTS_HAAG = ['The minister left it on his plate. He never leaves anything on his plate.', 'This tastes like a coalition. Better spice, please.', 'We had a caterer before you, meneer. He still has our number.']; // nobody in Den Kaas ever bought from the Lampas
export const rivalSpice = (st) => (!st.act1 ? 'the Lampas' : !st.act2 ? 'the Noshgey' : !st.act3 ? 'the Abdavissies' : 'Kruidenkoning Kemal'); // who still sells spice next to Eddy: a beaten gang does not (playtest 2027-01-02: clients went "back to the Lampas" weeks after their end)
const rivalOf = (c, st) => (c.group === 'Den Kaas' ? 'the Heeren\'s caterer' : rivalSpice(st));
const CONDITION = ['a bit rusty', 'smells of 1994', 'one knob missing', 'like new (allegedly)', 'from a closed-down Lampas joint', 'Dad sold this one in 1998'];
export const PLACE_KG = 20 * K; // one pallet place: four 50 kg vaten, or eight 25 kg blue bags
export const STOCK_CAP = 200 * K; // kg in the home warehouse
// a second recipe each night (late Act 3): from Kruidenbaron 6-7 recipes are open and every key account wants its own, so one blend a night left
// orders missed with capacity to spare (combined sim d85-115: ~4 missed a day at 1.02-1.12x capacity). MIX2_SPLITS: the crew's share on the first blend
export const MIX2_RANK = 3, MIX2_SPLITS = [0.75, 0.5, 0.25];
// The late game wants five to seven blends a day and the crew mixed two (playtest 2026-12-26: orders missed on half the days with kilos to
// spare). De Doseertoren weighs off a third, the Tweede Reuzenmenger a fourth (loods.js boost().blends), and with the tower the crew can
// split its kilos BY_ORDERS: every blend first gets what its clients are short of, the rest goes to the next nights' orders.
export const BY_ORDERS = 'w', CLIENT_VAL = 4 * K * M; // CLIENT_VAL: what serving one more client is worth to the voorman, next to the kilos
// Extra warehouses in the territories you own (Bible: buy warehouses in the districts you move into). Each adds space,
// a machine slot and two Naknik places, and steadies control there. A Naknik can stand guard against Lampas raids.
export const WAREHOUSES = [
  { id: 'kroketkade', name: 'Loods Kroketkade', cost: 6000, kg: 150, slots: 2, desc: 'An old fish store on the quay. Damp, but big.' },
  { id: 'uitjesbuurt', name: 'Kelder Uitjesbuurt', cost: 4500, kg: 100, slots: 2, desc: 'The onion cellar under De Zure Ui. Smells of onions forever.' },
  { id: 'spekbuurt', name: 'Opslag Spekbuurt', cost: 5000, kg: 120, slots: 2, desc: "The butcher's old storeroom, behind the back office." },
];
for (const w of WAREHOUSES) { w.cost *= M; w.kg *= K; }
const WH_NAKNIK_COST = 450 * M;
// Ranks: reputation (rep) comes from client sales, raids, S grades, jobs and retakes. Shown on the PC and the start menu.
// Rescaled (gameplay audit T9): rep is W 200 of sales a point and was never x M scaled, so a Kruidenbaron came on day ~29 and
// the act gates (main.js actGate) never held. Now Kruidenhandelaar comes about 5 days after the Lampas fall (campaign sim, a raid
// every 3 days: day ~38) and Kruidenbaron a few days after the Noshgey (14.000, was 16.500: with key accounts and the courier cut the docks waited ~20 days); raid faster and the trade has to catch up: Hipsterheuvel and the docks open when the business is big enough.
export const RANKS = [[0, 'Hulpje'], [500, 'Mengmeester'], [7000, 'Kruidenhandelaar'], [24000, 'Kruidenbaron'], [48000, 'Spice Master']]; // T1 A2 (playtest 2026-12-11): was 5.500/16.000/44.000 (T3 S+M+L, 2026-12-10). Sales rep now thins out by rank (SALES_DIM), so the late ranks need deeds, not volume. T1 model (real game, P7's policy) on main: a raider at 32 / 69 / 110, a steady player (raid every 4 days) Kruidenbaron on day 80, 42 days before Act 2; now raider 35 / 101 / 163, steady 46 / 100 / 169 (Act 2 on day 126). Spice Master 48.000 (not 46.000) pays for the Nalatenschap projects' rep (naam.js tier 4)
export const REP_TRADE = 40 * M; // W 400 of Groothandel or Potjes sales a rep point: half the client rate (deliver: W 200), so money alone doesn't buy rank (T3 S)
export const ACT1_REP = 2300; // the Lampas fall: the whole city hears it. 3.574 reputation that day against a gate at 7.000 was 11 days of waiting with the projects and 15 to 20 without (playtest 2027-01-02, chapter two); meant to be about 5
export const ACT2_REP = 7500; // the Noshgey fall: 14.605 reputation that day against a gate at 24.000 was more than 32 days of waiting for the docks (same playtest, days 49 to 81); meant to be about a week
export const SALES_DIM = [1, 1, 1.5, 2, 3]; // a bigger name needs bigger deeds (T1 A2): client sales give 1 rep a W 200 x this at each rank (Kruidenhandelaar W 300, Kruidenbaron W 400), the Groothandel and Potjes the same on top of REP_TRADE; raids, jobs, projects and tenders stay whole
const RANKS_V3 = [0, 500, 5500, 16000, 44000]; // before T1 A2 (2026-12-11): a save keeps the rank it had (ensure(), e.rankV 4)
const RANKS_V2 = [0, 500, 5000, 14000, 30000]; // before T3 (2026-12-10): a save keeps the rank it had (ensure(), e.rankV 3)
const RANKS_V1 = [0, 500, 1500, 3000, 10000]; // before the rescale: a save keeps the rank it had (ensure(), e.rankV)
// Naknikim a rank may have in all, home and Panden together (Hulpje 2, Mengmeester 6 (T3 S: was 5, P4 mixed 498 of 668 kg wanted in d31-55), then the room decides; balance 2026-11-15).
// The Panden used to skip it (gameplay audit T9).
export const NAK_BY_RANK = [2, 6]; // Hulpje 2 (was 1: one Naknik mixed 80-90 kg against 160-450 kg of orders from the first joint, so it was shorted daily, control fell to 0 and rep crawled; playtest 2026-12-09 G1). Mengmeester 5 (T9 rescale made it 3; with one Naknik per mixer, T1, 3 mixed 345 kg against 500-800 wanted and the rank gates waited ~20 days): Mengmeester lasts all of Act 1
export const rankOf = (rep) => { let r = RANKS[0], i = 0; RANKS.forEach((x, k) => { if ((rep || 0) >= x[0]) { r = x; i = k; } }); return { name: r[1], i, next: RANKS[i + 1] || null }; };
// the story gate (T1 A3, playtest 2026-12-11): a steady player had the rep for Kruidenbaron on day 80, 42 days before Act 2. Kruidenbaron also needs Act 2, Spice Master Act 3;
// the rep earned meanwhile is banked and the rank lands the day the act ends. rankOf() stays pure on rep, rankGated() is the rank the game uses. New Game+ counts the acts as done.
// T1 model: raider 35 / 96 / 152 (was 35 / 101 / 163), steady 44 / 126 / 179 (was 46 / 100 / 169): the steady Kruidenbaron now lands with Act 2 on day 126.
export const RANK_ACT = [null, null, null, { k: 'act2', act: 'Act 2', who: 'the Noshgey Kariot', fall: 'the Noshgey fall', where: 'Hipsterheuvel', joints: NOSH_JOINTS, last: 'Speltpolder' }, { k: 'act3', act: 'Act 3', who: 'the Abdavissies', fall: 'the fall of the Abdavissies', where: 'De Duistere Dokken', joints: ABD_JOINTS, last: 'Kardemomdok' }];
export const afterAct = (i, st) => { const a = RANK_ACT[i]; return a && st && !st[a.k] && !((st.ngp | 0) > 0) ? ` (after ${a.act})` : ''; }; // "opens at Kruidenbaron" while that rank also waits on the story (playtest 2026-12-12 P1)
export const rankGated = (rep, st, floor) => { const raw = rankOf(rep).i, ok = (i) => !RANK_ACT[i] || !!(st && (st[RANK_ACT[i].k] || (st.ngp | 0) > 0)); let i = raw; while (i > (floor | 0) && !ok(i)) i--; return { name: RANKS[i][1], i, next: RANKS[i + 1] || null, raw, wait: i < raw ? RANK_ACT[i + 1] : null }; }; // wait: the next rank's rep is there, its act is not
const HISTORY = 8; // days of price history shown in the trend column
const CRATE_KG = 20 * K; // a Lampas spice crate unpacks into 200 kg of Lampas-grade spice: about W 1.700 at the Lampas price, a little over the W 1.500 Kaasplaats pays (was 100 kg, worth half the sale: gameplay audit T12)

const NEWS_UP = [
  (n) => `${n} harvest drowned in the Speltpolder floods`,
  (n) => `Abdavissies hold a ${n} shipment at Containerchaos`,
  (n) => `Hipsterheuvel discovers ${n} lattes, prices soar`,
  (n) => `${n} truck tipped over on the A-Kaas ring road`,
  (n) => `Kaasland Food Authority seizes "suspicious" ${n}`,
];
const NEWS_DOWN = [
  (n) => `Lampas dump cheap ${n} on every market`,
  (n) => `Record ${n} harvest, warehouses overflowing`,
  (n) => `${n} smuggler caught, his stock sold off cheap`,
  (n) => `Nobody wants ${n} this week, says Kaasplaats`,
];
const pick = (a) => a[Math.floor(Math.random() * a.length)];
// Ideas Eddy picks up from the people of Kipkruidenkwartier (js/npcs.js); each one unlocks or improves a system.
export const IDEAS = [
  { id: 'koerier', who: 'Shooki', name: 'Koerier', text: 'Cousin Shooki runs errands: one extra job on the Klusbord every day.', hint: 'Family turns up when you start winning.' },
  { id: 'prognose', who: 'Henk Cijfer', name: 'Prijsprognose', text: "Henk's spreadsheet: the Kruidenbeurs shows which way each price goes tomorrow.", hint: 'A bookkeeper on the kade calls when the bank account looks healthy (W 50.000).' },
  { id: 'vasteklant', who: 'Slager Bram', name: 'Vaste klant', text: 'Slagerij Bram buys 100 kg a day (Slagerskruiden, or Lams Shoarma until you have it), and at trust 70+ his supplier sells you Bio 25% cheaper.', hint: 'A butcher on the street wants proof that you know lamb.' },
  { id: 'recept1', who: 'Ome Joop', name: 'Notitieboek, pagina 1', text: 'Slagerskruiden: knoflook, koriander, paprika, komijn. W 45 a kilo.', hint: "Dad's old grinder sits by the canal. Earn a name first." },
  { id: 'recept2', who: 'Ome Joop', name: 'Notitieboek, pagina 2', text: 'Shoarma Speciaal: with kurkuma and kardemom. W 80 a kilo.', hint: 'Ome Joop has more pages for a Kruidenhandelaar.' },
  { id: 'gouden1', who: 'Ome Joop', name: 'Notitieboek, pagina 3', text: '"Saffraan from the pier, cumin from the dock, and the one thing the Noshgey Kariot grow and never sell." The first clue to De Gouden Mix.', hint: 'The last page is for a Kruidenbaron.' },
  { id: 'opknappen', who: 'Monteur Mo', name: 'Machines bouwen', text: 'Mo shows you how to build machines from parts in De Werkplaats (your PC). Werkplaats-chef Henk still does the quick repairs.', hint: "In Act 3, Dad's old machine man notices the machines in your joints." },
  { id: 'geruchten', who: 'De Fluisteraar', name: 'Geruchten', text: "For W 500 the Fluisteraar under the bridge tells you tomorrow's spice news before it happens.", hint: 'Someone under the bridge hears things, once the market has been running a few days.' },
  { id: 'werkplaats', who: 'Monteur Mo', name: 'De Werkplaats', text: "Build and repair shoarma machines yourself from Dad's junk and Kaasplaats parts, and upgrade the Kaasdows.", hint: "Dad's junk pile could be more than junk." },
  { id: 'nachtklus', who: 'De Fluisteraar', name: 'Nachtklussen', text: 'Rob a rival quietly at night: no war, no heat, if nobody sees you. The Russian buys the hot goods.', hint: 'Not every job needs a fight.' },
  { id: 'spion', who: 'Monteur Mo', name: 'Spy module', text: 'Hide a little module in a machine you sell: it tells you about the next place you rob (a free floor plan).', hint: 'Mo knows tricks with wires. Steal something back first.' },
  { id: 'lampastips', who: 'Kevin', name: 'Lampas-tips', text: 'Kevin tells you a day sooner which joint the Lampas want back, and for W 3.000 makes your next retake raid a quiet night.', hint: 'Not every Lampas loves his job. Wait till they get angry.' },
];
const KAPING_ODDS_KROON = 1 / 2; // while a season of De Kroon runs
const KAPING_ODDS = 1 / 3; // (design 2) a kaping on about 1 market day in 3; The Russian's price a crate is js/kaping.js TRUCKS fence (js/heist.js LOOT)
const rng32 = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hashStr = (str) => { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
// Daily events (one may roll each market day; they change the clients' orders for that day)
const EVENTS = [
  { id: 'pricewar', text: (b) => `The Lampas dump cheap ${b.name} on Kipkruidenkwartier: clients pay 25% less for it today`, pay: 0.75 },
  { id: 'kermis', text: () => 'Kermis in Kipkruidenkwartier! Every client orders 50% more today', vol: 1.5 },
  { id: 'feest', text: () => "Nabil throws a party at Schmatzel's: Schmatzel orders double today", vol: 2, only: 'schmatzel' },
];
const capFirst = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// deps: state (the game state), addMoney(n, el), toast(title, text, sec), discount() -> 0..0.3, save()
// what a legacy star does (pt14 s3 E7, they were cosmetic): the name sells, every client pays 2% more a star, up to 15 stars (+30%). Stars: js/naam.js
export const STAR_PAY = 0.02, STAR_CAP = 15;
const starPay = (state) => 1 + STAR_PAY * Math.min(STAR_CAP, (state.naam && state.naam.stars) | 0);
export function createEconomy(deps) {
  const { state } = deps;
  const boost = () => (deps.boost ? deps.boost() : null) || {}; // De Loods upgrades (js/loods.js): {cap, mix, care, q, sell, keep}
  const perNaknik = () => Math.round(PER_NAKNIK * (boost().mix || 1));
  const fmt = (n) => 'W ' + Math.round(n).toLocaleString('nl-NL');
  // a day's income, trade apart from raids (gameplay audit G3): clients overnight plus the day's blend sales (Groothandel, spoed), and a raid's pay
  const tradeLine = (r, b) => `Trade paid ${b ? '<b>' : ''}${fmt((r.paid || 0) + (r.sales || 0))}${b ? '</b>' : ''}${r.sales ? ` (clients ${fmt(r.paid || 0)}, Groothandel and spoed ${fmt(r.sales)})` : ''}`;
  const pct = (x) => Math.round(x * 100) + '%';
  const courierLine = (r) => (r.courier ? `raid day: the van was out, Shooki's courier did the round and kept ${fmt(r.courier)} (${pct(COURIER_CUT)})` : ''); // (gameplay audit T7)
  const visitLine = (r) => (r.visit ? `Eddy's sales visit${r.visit.auto ? ' (biggest buyer)' : ''}: ${r.visit.name} ${r.visit.kind === 'order' ? `took ${r.visit.kg} kg more` : `paid ${pct(VISIT_PAY)} more`}, +${fmt(r.visit.gain)}` : '');
  const raidLine = (r, b) => (r.raid ? `the ${r.remix ? 'remix' : 'raid'} paid ${b ? '<b>' : ''}${fmt(r.raid)}${b ? '</b>' : ''}${r.remix ? ', no courier cut on a remix night' : ''}` : '');
  const earned = (k, n) => { const t = today(); t[k] = (t[k] || 0) + (n || 0); };

  function ensure() {
    const e = state.econ && typeof state.econ === 'object' ? state.econ : (state.econ = {});
    e.day = +e.day || 1;
    e.raidsSeen = e.raidsSeen ?? (state.raids || 0); // a fresh economy on an old save doesn't count past raids
    e.mult = e.mult || {}; e.hist = e.hist || {}; e.stock = e.stock || {}; e.supply = e.supply || {};
    e.news = Array.isArray(e.news) ? e.news : [];
    e.blends = e.blends || {}; e.order = e.order || 'kip'; e.policy = e.policy || 'cheap';
    if (e.wholesaleLeft === undefined) e.wholesaleLeft = WHOLESALE_KG;
    e.trust = e.trust || {}; e.owed = Array.isArray(e.owed) ? e.owed : []; e.cards = Array.isArray(e.cards) ? e.cards : []; e.pause = e.pause || {};
    e.press = Array.isArray(e.press) ? e.press : []; e.terms = e.terms || {};
    e.report = e.report || null; e.jobs = Array.isArray(e.jobs) ? e.jobs : null; e.event = e.event || null;
    e.wh = e.wh || {}; e.rep = +e.rep || 0; if (!e.rankV) { const was = RANKS_V1.filter((x) => e.rep >= x).length - 1; if (was > rankOf(e.rep).i) e.rep = RANKS[was][0]; e.rankV = 2; } /* an older save keeps its rank (T9) */ if ((e.rankV | 0) < 3) { const was = RANKS_V2.filter((x) => e.rep >= x).length - 1; if (was > rankOf(e.rep).i) e.rep = RANKS[was][0]; e.rankV = 3; } /* the T3 retune raised the thresholds: no save drops a rank (playtest 2026-12-10 T3) */ if ((e.rankV | 0) < 4) { const was = RANKS_V3.filter((x) => e.rep >= x).length - 1; if (was > rankOf(e.rep).i) e.rep = RANKS[was][0]; e.rankV = 4; } /* and T1 A2 again (playtest 2026-12-11) */ if ((e.rankV | 0) < 5) { e.rankFloor = rankOf(e.rep).i; e.rankSeen = e.rankFloor; e.rankV = 5; } /* the story gate (T1 A3) never lowers the rank a save already shows */ e.ideas = e.ideas || {}; e.repairs = Array.isArray(e.repairs) ? e.repairs : [];
    e.machines = e.machines || {}; e.installed = e.installed || {}; e.offers = Array.isArray(e.offers) ? e.offers : null;
    e.inbound = Array.isArray(e.inbound) ? e.inbound : []; e.express = !!e.express;
    if (!e.today || e.today.day !== e.day) e.today = { day: e.day, plan: null, did: {} };
    e.heat = e.heat || { lampas: 0 }; e.control = e.control || {}; e.retaken = e.retaken || {}; e.turfNews = Array.isArray(e.turfNews) ? e.turfNews : [];
    for (const g of INGREDIENTS) {
      if (!(e.mult[g.id] > 0)) e.mult[g.id] = 1;
      if (!Array.isArray(e.hist[g.id])) e.hist[g.id] = [e.mult[g.id]];
      if (g.supply && e.supply[g.id] === undefined) e.supply[g.id] = g.supply;
    }
    return e;
  }

  // one market day: drift, news, supply refills
  function advance(why) {
    const e = ensure(), dayT = e.today || {}; // the day that ends: its blend sales and raid pay go in the summary (gameplay audit G3)
    receive(); // whatever still stood on a truck is in by nightfall
    foremanPick(); // with everything on the shelves (and today's orders known)
    const made = mix(); // the Naknikim mix overnight with what's on the shelves
    if (deps.onMixed) deps.onMixed(made); // the Potjes share goes into jars before the clients' orders (js/potjes.js preFill, playtest 2026-12-10 T2)
    if (dayT.visit && !dayT.visit.id) { const t = visitTargets().sort((a, b) => b.kg - a.kg)[0]; if (t) dayT.visit = { id: t.id, kind: 'price', auto: true }; } // a sales visit nobody picked: Eddy calls on the biggest buyer
    const rep = deliver(); // then the clients get their orders and pay (the day report)
    rep.sales = Math.round(dayT.sales || 0); rep.raid = Math.round(dayT.raid || 0); // trade and raid income apart, so it is clear what pays (gameplay audit G3)
    const strikes = turf(rep); // the Lampas react to how much of their turf you hold
    rep.lost = (e.rivalCost || 0) - (e.costSeen || 0); e.costSeen = e.rivalCost || 0; // what the rivals cost since the last report (T3)
    if (strikes.length && deps.onStrikes) deps.onStrikes(strikes);
    e.day++; e.wholesaleLeft = WHOLESALE_KG + (boost().sell || 0); e.lastMix = made; e.report = rep;
    rollDay(); // the new day's job board and event (seeded by the day, so a reload shows the same)
    const late = arrivals(true); const came = late.came; e.today = { day: e.day, plan: null, did: {} }; // the morning truck, and a fresh day to plan
    for (const n of e.news) n.days--;
    e.news = e.news.filter((n) => n.days > 0);
    const T = tomorrow(); e.next = null; // what was rolled for today (Henk and the Fluisteraar saw it coming)
    for (const g of INGREDIENTS) {
      // random walk with a pull back to 1, so prices wander but don't run away
      let m = e.mult[g.id];
      m += T.drift[g.id] + (1 - m) * 0.25;
      e.mult[g.id] = clamp(m, 0.55, 1.9);
      if (g.supply) e.supply[g.id] = g.supply;
    }
    let headline = null;
    if (T.news) {
      const n = T.news;
      e.news = e.news.filter((x) => x.id !== n.id);
      e.news.push({ ...n }); headline = e.news.at(-1);
    }
    tomorrow(); // roll the next day now
    for (const r of e.repairs) r.days--; // Monteur Mo's overnight repairs
    for (const r of e.repairs.filter((x) => x.days <= 0)) e.machines[r.id] = (e.machines[r.id] || 0) + 1;
    e.repairs = e.repairs.filter((x) => x.days > 0);
    for (const g of INGREDIENTS) { e.hist[g.id].push(effMult(g.id)); if (e.hist[g.id].length > HISTORY) e.hist[g.id].shift(); }
    const mixLine = made ? (made.kg ? `${made.solo ? 'You' : 'Naknikim'} mixed ${mixWords(made)}${made.help && !made.solo ? ` (${made.help} kg thanks to your own hands)` : ''}. ` : `Naknikim couldn't mix ${made.name}: ${made.why} `) : '';
    const payLine = rep.rows.length || rep.raid || rep.sales ? `${tradeLine(rep)}${rep.missed ? `, ${rep.missed} order(s) missed` : ''}${rep.short ? `, ${rep.short} short by ${rep.shortKg} kg` : ''}${rep.lost > 0 ? `, rivals cost ${fmt(rep.lost)}` : ''}${e.cards.length ? ', a client wants a word (Dagrapport)' : ''}. ${rep.courier ? capFirst(courierLine(rep)) + '. ' : ''}${rep.visit ? visitLine(rep) + '. ' : ''}${rep.raid ? capFirst(raidLine(rep)) + '. ' : ''}${rep.heist ? rep.heist + '. ' : ''}` : '';
    foremanPick(); // tonight's blends on the board in the morning
    if (deps.onDay) deps.onDay(e.day); // before the strike toast returns early: a strike night is still a new day (bills, Cijfers, the Top 10)
    const wachtLine = rep.wacht ? `The neighbours stood at the door last night: ${rep.wacht.join(', ')}.` : '', newsLine = headline ? `Kruidenbeurs: ${headline.text}.` : '';
    const lateLine = late.held.length ? `${deps.weatherName ? deps.weatherName() : 'Bad weather'}: the truck is stuck on the A-Kaas, ${late.held.reduce((a, o) => a + o.kg, 0)} kg comes tomorrow. ` : '';
    const cameLine = lateLine + (came.length ? `${deps.holdArrivals && deps.holdArrivals() ? `On the truck, at the door from ${deps.dockFrom ? deps.dockFrom() : '09:00'}:` : 'The truck dropped'} ${came.map((o) => `${Math.round(o.kg)} kg ${INGREDIENTS.find((g) => g.id === o.id).name}`).join(', ')}. ` : '');
    if (deps.morning && deps.morning({ title: `MARKET DAY ${e.day}`, who: state.act1 ? 'They strike back' : 'The Lampas strike back', strikes: strikes.join(' '), mix: mixLine.trim(), pay: payLine.trim(), truck: cameLine.trim(), news: newsLine, wacht: wachtLine })) return e.day; // one morning card instead of a row of toasts (js/ochtend.js)
    if (wachtLine && deps.toast) deps.toast('BUURTWACHT', wachtLine, 5);
    if (strikes.length && deps.toast) { deps.toast(state.act1 ? 'THEY STRIKE BACK' : 'THE LAMPAS STRIKE BACK', strikes.join(' '), 6); return e.day; }
    if (deps.toast) deps.toast(`MARKET DAY ${e.day}`, (deps.dayLine ? deps.dayLine() : '') + mixLine + payLine + cameLine + (headline ? `Kruidenbeurs: ${headline.text}.` : `Spice prices moved${why ? ' while you were ' + why : ''}.`), mixLine || payLine || cameLine ? 5 : 3);
    return e.day;
  }
  // called every frame: a finished mission bumps state.raids, which ends the day
  function update() {
    const e = ensure(), r = state.raids || 0;
    if (r > e.raidsSeen && state.lastRaid) { raidDone(state.lastRaid); state.lastRaid = null; }
    if (r > e.raidsSeen) { const n = r - e.raidsSeen; e.raidsSeen = r; e.raidLeft = false; for (let i = 0; i < n; i++) advance('out raiding'); return true; }
    if (e.raidLeft) { e.raidLeft = false; if (today().plan === 'raid') { advance('out raiding'); return true; } } // a raid left without results (retreat, DRIVE HOME after a death) still took the day (pt14 s2)
    return false;
  }

  // ---- the day plan: a raid takes the whole day (only on a day with nothing done yet, and it ends the day);
  // warehouse work (loods) and deliveries (rit: one Oofmobiel delivery drive, levering: Klusbord orders) share a work day.
  const today = () => ensure().today;
  // a rest day (sleeping on a day with nothing done) once every REST_EVERY market days; the other days Eddy hustles first
  const restOK = () => { const e = ensure(); return e.restDay == null || e.day - e.restDay >= REST_EVERY; };
  const restNext = () => { const e = ensure(); return e.restDay == null ? e.day : e.restDay + REST_EVERY; };
  function rested() { ensure().restDay = ensure().day; }
  // progression gates (balance 2026-11-19): bulk orders and Bio grade come with rank
  const rank = () => { const e = ensure(); return rankGated(e.rep, state, e.rankFloor); }; // the rank the game uses: rep, capped by the story (T1 A3)
  const rankI = () => rank().i;
  // grades open with the story (2026-11-29): Standaard at the start, Lampas grade after the first 3 raids, Bio once Act 1 is done
  const gradeLock = (gr) => (gr === 'lampas' && !featOpen('lampas', state) ? 'Lampas grade comes later: take the Kipkruidenkwartier first.' : gr === 'bio' && !featOpen('bio', state) ? 'The Noshgey only sell Bio once the Lampas are finished (Act 1).' : null);
  const gradesOpen = () => GRADES.filter((g) => !gradeLock(g.id));
  const qtyLock = (q) => { const st = BUY_STEPS.find(([k]) => k === q); return st && rankI() < st[1] ? `Orders of ${q.toLocaleString('nl-NL')} kg open at ${RANKS[st[1]][1]} rank.` : null; }; // (2026-12-06) bulk: 100 kg minimum, tonnes later
  const canRaid = () => !today().plan || today().plan === 'raid';
  const canDrive = () => today().plan !== 'raid' && !today().did.rit;
  function startRaid(remix) { const t = today(); t.plan = 'raid'; t.remix = !!remix; if (deps.onPlan) deps.onPlan(); if (deps.save) deps.save(); } // remix: a remix night at a joint Eddy owns, no courier cut (pt14 s2 #2)
  const raidLeft = () => { ensure().raidLeft = true; }; // main.js: a raid or remix was left with no results; update() ends the day once Eddy is home
  function work(kind) {
    const t = today(); if (t.plan === 'raid') return false;
    const fresh = !t.plan || !t.did[kind]; t.plan = 'werk'; t.did[kind] = true;
    if (fresh && deps.onPlan) deps.onPlan(); if (deps.save) deps.save(); return true;
  }
  function endDay(why) { return advance(why || 'asleep'); }
  const DID = { loods: 'warehouse work', rit: 'delivery run', levering: 'Klusbord delivery', politie: 'police search', deal: 'Klusbord deal', kaping: 'kaping op de A10', gunst: 'buurt favour' };
  // (2026-12-06) why a raid can't start today, in words the player sees on the door, the map and the Plannenbord (null: it can)
  const raidWhy = () => { if (canRaid()) return null; const did = Object.keys(today().did || {}).map((k) => DID[k] || k); return `Kan pas morgen: today is already a work day${did.length ? ` (${did.join(', ')})` : ''}, and a raid takes a whole day.`; };
  const workWhy = () => (today().plan === 'raid' ? 'Kan pas morgen: today is a raid day, and a raid takes the whole day.' : null); // the other way round: why work (a Feestje, js/wijkleven.js) can't start
  const NEXT_DAY = 'Sleep in your bed at home, or press <b>Dag afsluiten</b> on the PC (Dagrapport), and raid tomorrow.';
  function planLine() { // one line for the HUD
    const t = today();
    if (t.plan === 'raid') return `<b>Day ${t.day}</b> · Raid day: the raid takes the whole day · ${t.remix ? 'a remix at your own joint: the van does the round on the way, no courier cut' : `the van is out, so Shooki's courier does tonight's round and keeps ${pct(COURIER_CUT)}, at most half of what the raid pays`}`;
    if (t.plan === 'werk') return `<b>Day ${t.day}</b> · Work day: ${[...Object.keys(t.did).map((k) => DID[k] + ' ✓'), ...(t.spoedOn ? ['Klusbord delivery under way'] : [])].join(', ')}${t.did.rit ? t.visit && !t.visit.id ? ' · <b>sales visit</b>: pick a buyer (Dagrapport)' : '' : ' · a delivery run still fits'} · <b>no raid today</b> · <i>sleep to end the day</i>`;
    return `<b>Day ${t.day}</b> · Free: a raid (the van is out, so a courier delivers for ${pct(COURIER_CUT)}), or work and deliveries · ${deps.dayDone && deps.dayDone() ? 'done for today: sleep when you like' : restOK() ? 'rest day OK' : `rest on day ${restNext()}`}`; // short enough for the HUD card (playtest 2026-12-06)
  }
  function planHTML() { // the "Vandaag" box on the Dagrapport and Kruidenbeurs
    const t = today(), arr = ensure().inbound.filter((o) => o.day === t.day + 1);
    return `<div class="well" style="margin-bottom:8px;background:#f0fff0"><b>Vandaag · market day ${t.day}</b> · ${t.plan === 'raid' ? 'Raid day' : t.plan === 'werk' ? 'Work day' : 'Nothing planned yet'}<br>
      <small>A <b>raid</b> takes the whole day: only on a day you haven't worked yet, and the day ends after it. The van is out, so Shooki's courier does tonight's round and keeps <b>${pct(COURIER_CUT)}</b> of what clients and joints pay, but never more than half of what the raid paid (not on a <b>remix</b> night at a joint you own: the van does the round on the way). <b>Warehouse work</b> (racking pallets) and <b>deliveries</b> (one delivery drive, Klusbord orders) fit in one day together; the delivery drive also earns a <b>sales visit</b>: one buyer pays ${pct(VISIT_PAY)} more tonight, or takes ${pct(VISIT_KG)} more. Done? Sleep in your bed or end the day here: the Naknikim mix overnight, clients pay, prices move. Ending a day with nothing done is a <b>rest day</b>: one every ${REST_EVERY} days${t.plan ? '' : restOK() ? ' (you have one now)' : ` (next one on day ${restNext()})`}.</small><br>
      ${t.plan === 'werk' ? `Done today: ${Object.keys(t.did).map((k) => DID[k]).join(', ')}. ` : ''}${arr.length ? `Tomorrow morning the truck brings ${arr.map((o) => `${Math.round(o.kg)} kg ${INGREDIENTS.find((g) => g.id === o.id).name}`).join(', ')}. ` : ''}<button class="b95" data-endday="1">Dag afsluiten · end the day</button>${visitHTML()}</div>`;
  }
  function visitHTML() { // the delivery run's sales visit (gameplay audit T7): pick a buyer and what to ask for; unpicked, Eddy calls on the biggest buyer for the better price
    const v = today().visit; if (!v) return ''; const ts = visitTargets(); if (!ts.length) return '';
    const cur = v.id && ts.find((x) => x.id === v.id);
    return `<div style="margin-top:6px;padding-top:6px;border-top:1px solid #9c9"><b>Sales visit</b> (today's delivery run): ${cur ? `tonight <b>${cur.name}</b> ${v.kind === 'order' ? `takes ${pct(VISIT_KG)} more` : `pays ${pct(VISIT_PAY)} more`}. Change it:` : 'call on one buyer tonight. Not picked by the end of the day: Eddy visits your biggest buyer for the better price.'}<br>
      <select data-visitid>${ts.map((x) => `<option value="${x.id}"${x.id === (v.id || ts.slice().sort((a, b) => b.kg - a.kg)[0].id) ? ' selected' : ''}>${x.name} (${x.kg} kg)</option>`).join('')}</select>
      <button class="b95" data-visit="price">Better price · +${pct(VISIT_PAY)}</button> <button class="b95" data-visit="order">Bigger order · +${pct(VISIT_KG)} kg</button></div>`;
  }
  // ---- spice orders on their way
  const dockIn = () => { const e = ensure(); return Array.isArray(e.dockIn) ? e.dockIn : (e.dockIn = []); };
  function receive(max = Infinity) { // the truck is unloaded: all of it, or the next pallet (max kg)
    const e = ensure(), d = dockIn(); let kg = 0;
    for (const o of d) { const n = Math.min(o.kg, max - kg); if (!(n > 0)) break; e.stock[key(o.id, o.grade)] = +(stockOf(o.id, o.grade) + n).toFixed(2); o.kg = +(o.kg - n).toFixed(2); kg += n; }
    e.dockIn = d.filter((o) => o.kg > 0.005); if (kg && !e.dockIn.length) foremanPick(); return kg;
  }
  const inboundKg = () => ensure().inbound.reduce((a, o) => a + o.kg, 0) + dockIn().reduce((a, o) => a + o.kg, 0);
  const orderRoom = () => cap() - stockTotal() - inboundKg();
  function order(id, gradeId, kg, express) { // paid now, on the shelves ORDER_DAYS (express 1) mornings later
    const e = ensure(), d = e.day + (express ? 1 : ORDER_DAYS), o = e.inbound.find((x) => x.id === id && x.grade === gradeId && x.day === d);
    if (o) o.kg += kg; else e.inbound.push({ id, grade: gradeId, kg, day: d });
    if (deps.tip) deps.tip('order');
    return d;
  }
  function arrivals(report) {
    const e = ensure(), held = [];
    if (deps.truckLate && deps.truckLate(e.day)) for (const o of e.inbound) if (o.day === e.day) { o.day++; held.push(o); } // storm or snow: the truck waits a day
    const came = e.inbound.filter((o) => o.day <= e.day);
    if (deps.holdArrivals && deps.holdArrivals()) { e.dockIn = (Array.isArray(e.dockIn) ? e.dockIn : []).concat(came.map((o) => ({ id: o.id, grade: o.grade, kg: o.kg }))); } // on the truck: js/goederen.js unloads it in the inbound slot
    else for (const o of came) e.stock[key(o.id, o.grade)] = +(stockOf(o.id, o.grade) + o.kg).toFixed(2);
    e.inbound = e.inbound.filter((o) => o.day > e.day);
    return report ? { came, held } : came;
  }
  const expressCost = (cost, express) => Math.round(cost * (express ? 1 + EXPRESS : 1));
  function inboundHTML() {
    const e = ensure(); if (!e.inbound.length) return '';
    const by = {}; for (const o of e.inbound) (by[o.day] = by[o.day] || []).push(o);
    return `<div class="well" style="margin-bottom:8px;background:#eef4ff"><b>Onderweg · on its way</b><br>${Object.keys(by).sort((a, b) => a - b).map((d) => `Day ${d}${+d === e.day + 1 ? ' (tomorrow)' : ''}: ${by[d].map((o) => `${Math.round(o.kg)} kg ${INGREDIENTS.find((g) => g.id === o.id).name} ${GRADES.find((g) => g.id === o.grade).name}`).join(', ')}`).join('<br>')}<br><small>Orders are paid now and count against your warehouse space until they arrive.</small></div>`;
  }

  function tomorrow() { // the next market day's random part, rolled one day ahead
    const e = ensure(); if (e.next) return e.next;
    const drift = {}; for (const g of INGREDIENTS) drift[g.id] = (Math.random() * 2 - 1) * 0.15;
    let news = null;
    if (Math.random() < 0.45) {
      const g = pick(INGREDIENTS.filter((x) => ingOpen(x, state))), up = Math.random() < 0.55, size = NEWS_MIN + Math.random() * (NEWS_MAX - NEWS_MIN);
      news = { id: g.id, f: up ? 1 + size : 1 - size, days: 2 + Math.floor(Math.random() * 2), text: capFirst((up ? pick(NEWS_UP) : pick(NEWS_DOWN))(g.name.toLowerCase())) };
    }
    return (e.next = { drift, news });
  }
  const forecast = (id) => { const e = ensure(), m = e.mult[id]; return tomorrow().drift[id] + (1 - m) * 0.25; }; // > 0: up tomorrow
  const has = (idea) => !!ensure().ideas[idea];
  function learn(idea) {
    const e = ensure(); if (e.ideas[idea]) return false;
    const I = IDEAS.find((x) => x.id === idea); e.ideas[idea] = e.day;
    if (deps.toast) deps.toast('NIEUW IDEE', `${I.name}: ${I.text} <i>(Ideeënboek on the PC)</i>`, 5);
    if (deps.save) deps.save(); return true;
  }
  // ---- progressive unlocks (Tristan 2026-11-29): milestones reached once and kept in e.unl; recipes and spices that
  // just opened are announced (deps.onUnlock). A save from before this has everything up to where it is, quietly.
  const ownedN = (ids) => (deps.joints ? deps.joints() : []).filter((id) => ids.includes(id)).length;
  const MS_TEST = { d1: () => !!state.district1 || !!state.act1, a1half: () => ownedN(LAMPAS_JOINTS) >= 4 || !!state.act1, act1: () => !!state.act1,
    a2in: () => ownedN(NOSH_JOINTS) >= 1 || !!state.act2, a2half: () => ownedN(NOSH_JOINTS) >= 5 || !!state.act2, act2: () => !!state.act2, a3in: () => ownedN(ABD_JOINTS) >= 1 || !!state.act3, a3half: () => ownedN(ABD_JOINTS) >= 6 || !!state.act3, act3: () => !!state.act3 };
  function checkUnlocks() {
    const e = ensure(), quiet = !e.unl, u = e.unl || (e.unl = {});
    u.blends = u.blends || {}; u.spices = u.spices || {};
    const reached = [];
    for (const m of MILESTONES) if (!u[m.id] && MS_TEST[m.id]()) { u[m.id] = e.day; reached.push(m); }
    const blends = BLENDS.filter((b) => blendOpen(b) && !u.blends[b.id]), spices = INGREDIENTS.filter((g) => ingOpen(g, state) && !u.spices[g.id]);
    if (!reached.length && !blends.length && !spices.length) return null;
    for (const b of blends) u.blends[b.id] = e.day;
    for (const g of spices) u.spices[g.id] = e.day;
    for (const [ms, idea] of [['a1half', 'recept1'], ['a3half', 'recept2']]) if (u[ms] && !e.ideas[idea]) e.ideas[idea] = e.day; // Dad's notebook page comes with the recipe
    if (deps.save) deps.save();
    if (quiet) return null;
    const out = { milestones: reached, blends, spices, feats: reached.flatMap((m) => m.feat || []) };
    if (deps.onUnlock) deps.onUnlock(out);
    return out;
  }
  const rumour = () => { const n = tomorrow().news; return n ? `${n.text}. ${INGREDIENTS.find((g) => g.id === n.id).name} goes ${n.f > 1 ? 'up' : 'down'} ${Math.round(Math.abs(n.f - 1) * 100)}% tomorrow` : 'Nothing. Tomorrow is a quiet day on the market'; };
  const effMult = (id, gradeId) => { const e = ensure(), n = e.news.find((x) => x.id === id), gr = gradeId && GRADES.find((x) => x.id === gradeId); return e.mult[id] * (n && !(gr && gr.news === false) ? n.f : 1) * (deps.priceBias ? deps.priceBias(id, e.day) : 1); }; // season, holidays, storms (js/kaasweer.js)
  function price(id, gradeId, raw) { // raw: without the harbour blockade (selling back)
    const g = INGREDIENTS.find((x) => x.id === id), gr = GRADES.find((x) => x.id === gradeId);
    const disc = clamp(deps.discount ? deps.discount() : 0, 0, 0.3);
    const bram = gradeId === 'bio' && has('vasteklant') && trustOf('bram') >= 70 ? 0.75 : 1;
    const p = Math.max(1, Math.round(g.base * effMult(id, gradeId) * gr.mult * (1 - disc) * bram * (!raw && blocked() ? PRESSURE.block.cost : 1)));
    return gradeId === 'lampas' ? Math.min(p, price(id, 'std', raw)) : p; // (approved 2026-12-06) a big drop in the news: the Lampas sellers match Standaard, never dearer
  }
  const key = (id, gradeId) => `${id}:${gradeId}`;
  const stockOf = (id, gradeId) => ensure().stock[key(id, gradeId)] || 0;
  const stockTotal = () => { const e = ensure(); return Math.round(Object.values(e.stock).reduce((a, b) => a + b, 0) + Object.values(e.blends).reduce((a, b) => a + b.kg, 0)); };
  const have = (id) => GRADES.reduce((a, gr) => a + stockOf(id, gr.id), 0);
  const blendOf = (id) => ensure().blends[id] || { kg: 0, q: 0 };

  // the Naknikim mix today's order: PER_NAKNIK kg each, as far as the stock reaches. Grades are used cheapest
  // or best first, or spread evenly over the grades in stock (the player's policy); quality = the average stars of what went in. Now and then one messes up.
  // A Kruidenbaron splits the crew over two recipes (order2, MIX2_SPLITS); spice the second can't get sends those hands back to the first.
  const order2 = () => { const e = ensure(), b = e.order2 && e.order2 !== e.order && rankI() >= MIX2_RANK ? BLENDS.find((x) => x.id === e.order2) : null; return b && blendOpen(b) ? b : null; };
  const mixMax = () => (rankI() < MIX2_RANK ? 1 : Math.max(2, boost().blends || 2)); // blends a night
  const extras = () => { const e = ensure(), out = []; if (mixMax() < 3 || !order2()) return out; for (const id of Array.isArray(e.more) ? e.more : []) { const b = BLENDS.find((x) => x.id === id); if (b && blendOpen(b) && id !== e.order && id !== e.order2 && !out.includes(b) && out.length < mixMax() - 2) out.push(b); } return out; }; // the third and fourth
  const chosen = () => [BLENDS.find((x) => x.id === ensure().order) || BLENDS[0], order2(), ...extras()].filter(Boolean);
  const split = () => { const e = ensure(); return mixMax() > 2 && (extras().length || e.split === BY_ORDERS) ? BY_ORDERS : MIX2_SPLITS.includes(e.split) ? e.split : 0.5; }; // three or more always go by the orders
  const andList = (L) => L.join(', ').replace(/, ([^,]*)$/, ' and $1');
  const shortOf = (b) => `not enough ${Object.keys(b.mix).filter((id) => have(id) * 10 / b.mix[id] < 1).map((id) => INGREDIENTS.find((g) => g.id === id).name.toLowerCase()).join(', ').replace(/, ([^,]*)$/, ' and $1')}.`;
  // kilos tonight: [[blend, kg], ...] on paper (shared spices counted once), for mix() and the capacity line. o: { a, b, s, more, W } another
  // choice than the player's (bestMix); o.free: as if the shelves were full (what the crew would like to use)
  function mixPlan(all, o = null) {
    const by = new Map(); for (const [b, kg] of mixSeq(all, o)) by.set(b, (by.get(b) || 0) + kg);
    return [...by];
  }
  function mixSeq(all, o = null) { // the same kilos in the order they come off the line: by the orders, every blend's orders come before anyone's spare
    const pickd = o && o.a !== undefined, L = pickd ? [o.a, o.b, ...(o.more || [])].filter(Boolean) : chosen(), sp = pickd ? o.s : split(), left = {}, free = !!(o && o.free), hv = (id) => (left[id] ?? (left[id] = free ? Infinity : have(id)));
    const take = (x, kg) => { for (const [id, w] of Object.entries(x.mix)) kg = Math.min(kg, Math.floor(hv(id) * 10 / w)); kg = Math.max(0, kg); for (const [id, w] of Object.entries(x.mix)) left[id] = hv(id) - kg * w / 10; return kg; };
    if (!L.length) return [];
    const [b, b2] = L; if (!b2) return [[b, take(b, all)]];
    if (sp !== BY_ORDERS) { const k1 = take(b, Math.round(all * sp)), k2 = take(b2, all - k1); return [[b, k1 + take(b, all - k1 - k2)], [b2, k2]]; }
    const W = (o && o.W) || wants(), out = [], got = new Map(); let rest = all;
    const give = (x, kg) => { const k = take(x, Math.min(rest, Math.max(0, Math.round(kg)))); rest -= k; got.set(x, (got.get(x) || 0) + k); return k; };
    const round = (need) => { // everyone's share of what is left, by what they need; hands that find no spice go to the next blend
      const t0 = L.map((x) => need(x)), tot = t0.reduce((a, k) => a + k, 0); if (rest <= 0 || tot <= 0) return; const f = Math.min(1, rest / tot), ks = L.map((x, i) => give(x, t0[i] * f));
      L.forEach((x, i) => { ks[i] += give(x, t0[i] - ks[i]); if (ks[i] > 0) out.push([x, ks[i]]); });
    };
    const shelf = (x) => Math.floor(blendOf(x.id).kg || 0), want = (x) => W[x.id] || 0;
    for (const n of [1, 2, 3]) round((x) => Math.max(0, n * want(x) - shelf(x) - (got.get(x) || 0))); // tomorrow's orders, then the two nights after
    const all0 = L.reduce((q, x) => q + want(x), 0), r0 = rest; if (all0 > 0 && rest > 0) round((x) => r0 * want(x) / all0); // three nights covered: stock for all of them, or for the Groothandel
    for (const x of L) { const k = give(x, rest); if (k > 0) out.push([x, k]); } // no spice for that either: whoever has it
    for (const x of L) if (!out.some(([y]) => y === x)) out.push([x, 0]);
    return out;
  }
  // The voorman's choice (js/stations.js, playtest 2026-12-25): late in the game clients want seven blends and the crew mixes two a night, so the
  // Mengkamer asked for the same puzzle every morning. He tries every pair and split the shelves allow and weighs what each kilo is
  // for: tomorrow's orders count in full, a second and a third night's worth less and less, a kilo nobody ordered nothing.
  function bestMix() {
    const W = wants(), all = dayKg(), ids = BLENDS.filter((b) => blendOpen(b) && W[b.id] > 0); if (!all || !ids.length) return null;
    let val = (pl) => pl.reduce((s, [b, kg]) => { const w = W[b.id] || 0, h = blendOf(b.id).kg || 0, f = (k) => Math.min(k, w) + 0.45 * Math.min(Math.max(0, k - w), w) + 0.15 * Math.min(Math.max(0, k - 2 * w), w); return s + b.value * (f(h + kg) - f(h)); }, 0);
    let best = null; const tryOne = (o) => { const v = val(mixPlan(all, o)); if (v > 0 && (!best || v > best.v * 1.001)) best = { ...o, v }; };
    const N = mixMax(); if (N > 2) { // the tower: any set of blends up to N, their kilos by the orders. A client counts as well as his kilos, or the one who wants 6 kg waits for ever
      const cl = {}; for (const c of [...activeClients(), ...accounts()]) if (!ensure().pause[c.id] && !(c.acct && pressOn(c).poached)) cl[blendFor(c)] = (cl[blendFor(c)] || 0) + 1;
      const kgVal = val; val = (pl) => kgVal(pl) + pl.reduce((s, [b, kg]) => { const h = blendOf(b.id).kg || 0, f = (k) => Math.min(1, k / W[b.id]); return s + CLIENT_VAL * (cl[b.id] || 0) * (f(h + kg) - f(h)); }, 0);
      const go = (k, L) => { if (L.length) tryOne({ a: L[0], b: L[1] || null, more: L.slice(2), s: BY_ORDERS, W }); if (L.length < N) for (let i = k; i < ids.length; i++) go(i + 1, [...L, ids[i]]); }; go(0, []);
      if (best) { const pl = mixPlan(all, best).sort((x, y) => y[1] - x[1]).map(([x]) => x); best.a = pl[0]; best.b = pl[1] || null; best.more = pl.slice(2); }
      return best;
    }
    for (const a of ids) { tryOne({ a, b: null, s: 0.5 }); if (rankI() >= MIX2_RANK) for (const b of ids) if (b !== a) for (const s of MIX2_SPLITS) tryOne({ a, b, s }); }
    return best;
  }
  function foremanPick() { // he sets the Mengkamer, unless the player chose tonight's blend himself
    if (!(deps.foreman && deps.foreman())) return false;
    const o = bestMix(); if (!o) return false; const e = ensure();
    e.order = o.a.id; e.order2 = o.b ? o.b.id : null; if (mixMax() > 2) e.more = (o.more || []).map((x) => x.id); e.split = o.s; return true;
  }
  function useSpice(b, kg) { // takes the spice for kg of blend off the shelves; returns the average stars that went in
    const e = ensure(), order = e.policy === 'best' ? GRADES.slice().reverse() : GRADES;
    let starKg = 0, used = 0;
    for (const [id, w] of Object.entries(b.mix)) {
      let need = kg * w / 10;
      if (e.policy === 'spread') { // every grade in proportion to what's on the shelf: the same stars night after night (half Lampas,
        // half Standaard gives a steady 2★ instead of 1★ one night and 3★ the next; review of #23)
        const tot = GRADES.reduce((a, gr) => a + (e.stock[key(id, gr.id)] || 0), 0);
        for (const gr of GRADES) { const k = key(id, gr.id), take = tot ? Math.min(e.stock[k] || 0, need * (e.stock[k] || 0) / tot) : 0; if (take <= 0) continue;
          e.stock[k] = +(e.stock[k] - take).toFixed(2); if (e.stock[k] <= 0.001) delete e.stock[k]; starKg += take * gr.stars; used += take; }
        continue;
      }
      for (const gr of order) {
        const k = key(id, gr.id), take = Math.min(need, e.stock[k] || 0);
        if (take <= 0) continue;
        e.stock[k] = +(e.stock[k] - take).toFixed(2); if (e.stock[k] <= 0.001) delete e.stock[k];
        need -= take; starKg += take * gr.stars; used += take;
      }
    }
    return used ? starKg / used : 1;
  }
  const addBlend = (id, out, q) => { const cur = blendOf(id); ensure().blends[id] = { kg: cur.kg + out, q: cur.kg + out ? (cur.kg * cur.q + out * q) / (cur.kg + out) : q }; };
  function mix() {
    const e0 = ensure(); { const cur = BLENDS.find((x) => x.id === e0.order); if (cur && !blendOpen(cur)) e0.order = 'kip'; } // a recipe that isn't open (an old save): back to Kip
    const e = e0, n = mixers(), b = BLENDS.find((x) => x.id === e.order), help = helpKg();
    if ((!n && !help) || !b || !blendOpen(b)) return null;
    const B = boost(), plan = mixPlan(dayKg()), hc = homeCrew(); // a good Menger (skill) slips less often: skill 3 is the old 12%
    if (plan.length > 1) { // two recipes or more: each slip costs the blend that Naknik was on (the crew splits like the kilos)
      const tot = Math.max(1, plan.reduce((a, [, k]) => a + k, 0)), upTo = plan.map((_, i) => Math.round(n * plan.slice(0, i + 1).reduce((a, [, k]) => a + k, 0) / tot)), lost = plan.map(() => 0); let oops = null;
      const qs = plan.map(([x, kg]) => (kg > 0 ? useSpice(x, kg) : 0)), none = (x) => (Object.entries(x.mix).some(([id, w]) => have(id) * 10 / w < 1) ? shortOf(x) : 'enough on the shelves.');
      for (let i = 0; i < n; i++) if (Math.random() < 0.12 * (B.care ?? 1) * (i < hc.length ? 1.6 - 0.2 * (hc[i].skill || 3) : 1)) { const at = upTo.findIndex((u) => i < u); lost[at < 0 ? plan.length - 1 : at] += 2 * K; oops = pick(MISTAKES); }
      const parts = plan.map(([x, kg], i) => { const out = Math.max(0, kg - lost[i]), q = Math.min(5, qs[i] + (B.q || 0)); if (out) addBlend(x.id, out, q); return { id: x.id, name: x.name, kg: out, q, why: kg > 0 ? null : none(x) }; });
      const kg = parts.reduce((a, p) => a + p.kg, 0);
      return { name: andList(parts.map((p) => p.name)), kg, q: kg ? parts.reduce((a, p) => a + p.kg * p.q, 0) / kg : 0, oops, help: Math.min(help, kg), solo: !n, parts, why: kg ? null : parts.map((p) => `${p.name}: ${p.why || 'no hands left.'}`).join(' ') };
    }
    const kg = plan[0][1];
    if (kg <= 0) return { name: b.name, kg: 0, why: shortOf(b) };
    let out = kg, oops = null; const q0 = useSpice(b, kg);
    for (let i = 0; i < n; i++) if (Math.random() < 0.12 * (B.care ?? 1) * (i < hc.length ? 1.6 - 0.2 * (hc[i].skill || 3) : 1)) { out -= 2 * K; oops = pick(MISTAKES); }
    out = Math.max(0, out);
    const q = Math.min(5, q0 + (B.q || 0)); addBlend(b.id, out, q); // the Kruidenmolen grinds it finer
    return { name: b.name, kg: out, q, oops, help: Math.min(help, out), solo: !n };
  }
  // last night's mix in words: "640 kg Kip ★★★" or, with two recipes, both of them (and why one stayed empty)
  const mixWords = (m) => (m.parts ? m.parts.map((p) => (p.kg ? `${p.kg} kg ${p.name} ${stars(Math.round(p.q))}` : `no ${p.name} (${(p.why || 'a slip').replace(/\.$/, '')})`)).join(' and ') : `${m.kg} kg ${m.name} ${stars(Math.round(m.q))}`);
  // ---- clients
  const ownedClients = () => { const ids = [...(deps.joints ? deps.joints() : []), ...(has('vasteklant') ? ['bram'] : [])]; return CLIENTS.filter((c) => ids.includes(c.id)); };
  const NOT_TURF = ['schmatzel', 'bram'];
  const accounts = () => { const js = deps.joints ? deps.joints() : []; return KEY_ACCOUNTS.filter((a) => js.filter((id) => a.ids.includes(id)).length >= a.need); }; // the key accounts Eddy has won (gameplay audit T4)
  const isAcct = (id) => KEY_ACCOUNTS.some((a) => a.id === id);
  const buyerOf = (id) => CLIENTS.find((c) => c.id === id) || KEY_ACCOUNTS.find((a) => a.id === id);
  const activeClients = () => ownedClients().filter((c) => !ensure().retaken[c.id]);
  const trustOf = (id) => { const e = ensure(); if (e.trust[id] === undefined) e.trust[id] = 60; return e.trust[id]; };
  const creditRisk = (c, open = 1) => c && c.group === 'Den Kaas' ? 0 : /* the government pays late, but it pays */ clamp(CREDIT.base + CREDIT.perBill * Math.max(0, open - 1) + (60 - (c ? trustOf(c.id) : 60)) / CREDIT.trust, 0, CREDIT.max); // T6
  const addTrust = (id, d) => { const e = ensure(); e.trust[id] = clamp(trustOf(id) + d, 0, 100); };
  const controlOf = (id) => { const e = ensure(); if (NOT_TURF.includes(id) || isAcct(id)) return 100; if (e.control[id] === undefined) e.control[id] = 60; return e.control[id]; };
  const ctlMult = (id) => (isAcct(id) ? 1 : NOT_TURF.includes(id) ? 1.1 : 0.5 + 0.7 * controlOf(id) / 100); // 0 control: half pay, 100: x1.2; a key account has no turf
  const kindOf = (cid) => (buyerOf(cid) || {}).kind || 'market';
  const biasOf = (cid) => { const a = KEY_ACCOUNTS.find((x) => x.id === cid); return a ? (deps.groupBias ? deps.groupBias(a.group) : 1) : deps.sellBias ? deps.sellBias(cid) : 1; }; // a key account: its buurt's mood
  const clientPrice = (blendId, q, cid, kind, guard) => { const b = BLENDS.find((x) => x.id === blendId), bomb = cid && !guard && ensure().bombed && ensure().bombed[cid] ? PRESSURE.bomb : 1; return Math.round(b.value * qualityPay(kind || kindOf(cid), q) * (cid ? ctlMult(cid) * biasOf(cid) : 1) * bomb * starPay(state) * 10) / 10; }; // starPay: legacy stars, the name sells (js/naam.js, pt14 s3 E7)
  function deliver() {
    const e = ensure(), rows = []; let paid = 0, missed = 0, short = 0, shortKg = 0; const wacht = []; // short: delivered, but less than they wanted (gameplay audit G5)
    const t = today(), cutF = t.plan === 'raid' && !t.remix ? 1 - COURIER_CUT : 1, v = t.visit && t.visit.id ? t.visit : null; let cut = 0, visit = null; // raid day: the courier's cut; work day: Eddy's sales visit (gameplay audit T7)
    const vis = (id, kind) => !!v && v.id === id && v.kind === kind;
    const take = (p) => { const n = Math.round(p * cutF); cut += p - n; return n; };
    const seen = (id, name, kg, gain) => { if (v && v.id === id && gain > 0) visit = { name, kind: v.kind, kg, gain: Math.round(gain * cutF), auto: v.auto }; };
    // late payments from earlier days come in first
    for (const o of e.owed) o.days--;
    for (const o of e.owed.filter((x) => x.days <= 0)) { // the bigger the tab, the likelier they can't pay it (gameplay audit T6)
      const c = CLIENTS.find((x) => x.name === o.name) || KEY_ACCOUNTS.find((x) => x.name === o.name), open = e.owed.filter((x) => x.name === o.name && !x.bad).length;
      if (o.bad) { e.badDebt = (e.badDebt || 0) + o.amount; rows.push({ name: o.name, note: `wrote off the ${fmt(o.amount)} they never paid`, pay: 0 }); continue; }
      if (Math.random() < creditRisk(c, open)) { o.bad = true; o.days = CREDIT.bad; if (c) addTrust(c.id, -10); rows.push({ name: o.name, note: `DEFAULTED on ${fmt(o.amount)}: "Next week, I swear." Collect it (Klusbord raid) within ${CREDIT.bad} days or it's gone`, pay: 0 }); continue; }
      paid += o.amount; rows.push({ name: o.name, note: `paid ${fmt(o.amount)} they owed`, pay: o.amount });
    }
    e.owed = e.owed.filter((x) => x.days > 0);
    paid += deps.tender ? deps.tender('pre', rows) : 0; // a signed tender takes its kilos first, unless the player put the clients first (js/contracten.js, T3 option L)
    const sold = (c, ok) => (c.acct ? deps.onGroup && deps.onGroup(c.group, ok) : deps.onSale && deps.onSale(c.id, ok)); // a key account counts for its district's buurt
    const F = Array.isArray(e.first) ? e.first : [], fr = (c) => (F.includes(c.id) ? F.indexOf(c.id) : 9); // who Eddy put first is served first when a blend runs short (js/orders.js)
    const settles = new Set(accounts().filter((c) => takesAlt(c)).map((c) => c.id)); // who settles for Kip waits until everybody who ordered it is served: Vet & Co took the Kantine's 74 kg and it walked away
    const part = {}, partOf = (id) => part[id] ?? (part[id] = Math.min(1, blendOf(id).kg / Math.max(1, accounts().filter((c) => settles.has(c.id) && !F.includes(c.id) && !(e.pause[c.id] > 0) && second(c) === id).reduce((n, c) => n + orderKg(c), 0)))); // and they share what is left, or the last one goes without every night
    for (const c of [...activeClients(), ...accounts()].sort((a, b) => fr(a) - fr(b) || settles.has(a.id) - settles.has(b.id))) { // the joints' clients, then the key accounts (gameplay audit T4)
      const own = blendFor(c), alt = takesAlt(c) ? second(c) : null, sub = alt && blendOf(alt).kg >= 1 ? alt : null, cb = sub || own; // sub: none of their own blend, so they take the second choice for less
      if (deps.fresh && deps.fresh(c.id)) { rows.push({ name: c.name, note: 'new client: the first order goes out tonight', pay: 0 }); continue; } // won today, in Shooki's tour (js/tutorial.js)
      if (e.pause[c.id] > 0) { e.pause[c.id]--; if (!e.pause[c.id]) e.trust[c.id] = 30; rows.push({ name: c.name, note: e.pause[c.id] ? `buying from ${rivalOf(c, state)} for now` : 'willing to talk again tomorrow', pay: 0 }); continue; }
      let pp = c.acct ? pressOn(c) : null; const bomb0 = e.bombed && e.bombed[c.id]; // rival campaigns on a key account (gameplay audit T3)
      const guard = (bomb0 || (pp && pp.poached)) && Math.floor(blendOf(cb).kg) > 0 && deps.wacht ? deps.wacht(c.id, c.acct ? c.group : null) : null; // Een van ons: one night in 14 days the buurt keeps the rivals off (js/buurtrep.js wacht)
      if (guard) { wacht.push(`${c.name} (${guard}) ${pp && pp.poached ? 'bought from you, not from the smugglers' : 'paid full price, whatever the reviews say'}`); if (pp) pp = pressOn(c, true); }
      if (pp && pp.poached) { rows.push({ name: c.name, want: `${orderKg(c)} kg ${BLENDS.find((x) => x.id === cb).name}`, note: pp.note, pay: 0 }); lost(orderKg(c) * Math.max(0, clientPrice(cb, Math.max(1, blendOf(cb).q || 3), c.id) - wholesalePrice(cb))); continue; } // its kilos can still go to the Groothandel
      const b = BLENDS.find((x) => x.id === cb), have = blendOf(cb), all = orderKg(c), want = deps.easy && deps.easy(c.id) && have.kg >= 1 ? Math.min(all, Math.floor(have.kg)) : all, kg = Math.min(want + (vis(c.id, 'order') ? Math.round(want * VISIT_KG) : 0), Math.floor(have.kg), sub && settles.has(c.id) && !F.includes(c.id) ? Math.max(1, Math.round(want * partOf(cb))) : Infinity);
      if (kg <= 0) {
        missed++; addTrust(c.id, c.kind === 'loyal' ? -5 : -15); addControl(c.id, -10); sold(c, false); // the buurt notices (js/buurtrep.js)
        rows.push({ name: c.name, want: `${want} kg ${b.name}`, note: c.kind === 'loyal' ? '"No spice today? Next time, jongen."' : 'MISSED: no stock', pay: 0 });
      } else {
        have.kg -= kg; if (have.kg <= 0) delete e.blends[cb]; else e.blends[cb] = have;
        const per = clientPrice(cb, have.q, c.id, null, guard) * (e.event && e.event.blend === cb ? e.event.pay : 1) * (pp ? pp.f : 1), up = vis(c.id, 'price') ? 1 + VISIT_PAY : 1; // a key account under a campaign pays less (T3)
        let pay = Math.round(per * kg * up * (sub ? ALT_PAY : 1)), note = kg < want ? `short ${want - kg} kg` : kg > want ? `on time, +${kg - want} kg on Eddy's visit` : 'on time'; const slow = !!(deps.lateOrder && deps.lateOrder(c.id)); if (slow) note = note === 'on time' ? 'came late: not packed when the koerier left' : `${note}, and late`; if (kg < want) { short++; shortKg += want - kg; }
        if (pp && pp.f < 1) lost(pay / pp.f * (1 - pp.f));
        if (bomb0 && !guard) lost(pay / PRESSURE.bomb * (1 - PRESSURE.bomb));
        let gain = up > 1 ? pay - pay / up : Math.max(0, kg - want) * per;
        if (Math.round(have.q) < c.minQ && c.kind !== 'loyal') { pay = Math.round(pay / 2); gain /= 2; addTrust(c.id, -10); note = `"${pick(c.group === 'Den Kaas' ? COMPLAINTS_HAAG : COMPLAINTS).replace('go back to the Lampas', state.act1 ? `go to ${rivalSpice(state)}` : 'go back to the Lampas')}" paid half`; }
        else { addTrust(c.id, kg < want ? 0 : slow || sub ? 1 : 4); if (kg >= want && !sub) addControl(c.id, 5); }
        if (sub) note = `no ${BLENDS.find((x) => x.id === own).name}: took ${b.name} for ${Math.round((1 - ALT_PAY) * 100)}% less, ${note}`;
        seen(c.id, c.name, Math.max(0, kg - want), gain); pay = take(pay);
        if (c.kind === 'haggler' && Math.random() < 0.35 && !e.cards.some((x) => x.id === c.id)) { e.cards.push({ id: c.id, name: c.name, who: c.who, text: pick(HAGGLES), amount: pay }); note += ', wants to haggle'; pay = 0; }
        else if (c.kind === 'late' && e.terms[c.id] === 'cash') { pay = Math.round(pay * CREDIT.cash); note += ', paid cash (less)'; }
        else if (c.kind === 'late' && Math.random() < 0.5) { const d = 1 + Math.floor(Math.random() * 2) + e.owed.filter((x) => x.name === c.name).length; e.owed.push({ name: c.name, amount: pay, days: d }); note += `, pays in ${d} day(s)`; pay = 0; }
        if (pp && pp.note) note += `; ${pp.note}`;
        if (!pp && bomb0 && !guard) note += '; review-bombed'; if (guard) note += '; the buurtwacht kept the rivals out';
        rows.push({ name: c.name, want: `${want} kg ${b.name}`, kg, q: have.q, note, pay });
        paid += pay; sold(c, kg >= want);
      }
      if (trustOf(c.id) < 20 && !e.pause[c.id]) { e.pause[c.id] = 2; rows.at(-1).note += `. Fed up: ${state.act1 && c.group !== 'Den Kaas' ? 'off' : 'back'} to ${rivalOf(c, state)} for 2 days`; }
    }
    for (const c of ownedClients().filter((x) => e.retaken[x.id])) rows.push({ name: c.name, note: 'TAKEN BACK BY THE LAMPAS: raid it to win it back', pay: 0 });
    const po = e.phoneOrder; // Hakan's kipkruiden, ordered by phone yesterday: Shooki drops it off after the joints are served
    if (po) {
      e.phoneOrder = null;
      const have = blendOf('kip'), kg = Math.min(po.kg, Math.floor(have.kg)), who = 'Hakan Et & Döner (phone, Shooki delivers)';
      if (kg <= 0) rows.push({ name: who, want: `${po.kg} kg Kip Shoarma`, note: 'Shooki turned up empty-handed. "Geen kipkraud? Tamam abi, volgende keer."', pay: 0 });
      else {
        have.kg -= kg; if (have.kg <= 0) delete e.blends.kip; else e.blends.kip = have;
        const pay = Math.round(clientPrice('kip', have.q, null) * kg * 1.15); // a little extra for the rush
        rows.push({ name: who, want: `${po.kg} kg Kip Shoarma`, kg, q: have.q, note: kg < po.kg ? `short ${po.kg - kg} kg. "Tamam, is ook goed."` : '"Shooki is held, abi!"', pay });
        paid += pay;
      }
    }
    paid += deps.tender ? deps.tender('post', rows) : 0; // 'clients first' tenders take the rest; the deadline is settled here
    if (cut > 0 && t.raid > 0) { const back = Math.round(cut - t.raid * COURIER_MAX); if (back > 0) { cut -= back; paid += back; rows.push({ name: "Shooki's courier", note: `gave ${fmt(back)} back: he never keeps more than half of what the raid paid`, pay: back }); } }
    if (paid) { deps.addMoney(paid, null, 'verkoop|Night deliveries to clients'); addRep(paid / (20 * M) / salesDim()); } // rep per Wilder stays where it was (the money is x M now): W 200 a point; trade with no client (Groothandel, Potjes) gets half, REP_TRADE
    return { day: e.day, rows, paid, missed, short, shortKg, courier: Math.round(cut), visit, remix: t.plan === 'raid' && !!t.remix, heist: t.heist || null, wacht: wacht.length ? wacht : null };
  }
  // who Eddy can call on with the delivery run's sales visit: the clients and key accounts buying now (gameplay audit T7)
  function visitTargets() {
    const e = ensure(), out = [...activeClients(), ...accounts()].filter((c) => !(e.pause[c.id] > 0) && !(c.acct && pressOn(c).poached)).map((c) => ({ id: c.id, name: c.name, kg: orderKg(c) }));
    return out;
  }
  // while the crew mixes one blend a night a joint that wants another one got nothing at all: Kroketkade (Lams) missed every order from day 6 and fell four times in four weeks
  // (playtest 2027-01-02). Now it takes its second choice, for less. today: the one blend of tonight's mix may still be its own
  // The key accounts too (playtest 2027-01-02, chapter two): De Gouden Patat and Vet & Co want Frietkruiden from the day the Lampas fall, 260 kg a night that one blend beside
  // Kip can't make; they got nothing, and Vet & Co was gone in two days. Everybody settles for Kip in the end: what is mixed tonight or on the shelf goes before the favourite second choice
  const second = (c) => { const own = blendFor(c), L = [c.alt, 'kip'].filter((id, i, a) => id && id !== own && a.indexOf(id) === i && blendOpen(BLENDS.find((x) => x.id === id))); return L.find((id) => blendOf(id).kg >= 1) || L.find((id) => ensure().order === id) || L[0] || null; };
  const takesAlt = (c, today = false) => mixMax() < 2 && blendOf(blendFor(c)).kg < 1 && !(today && ensure().order === blendFor(c)) && !!second(c);
  const buys = (c) => (takesAlt(c, true) ? second(c) : blendFor(c));
  // tonight's orders, a client a line (js/orders.js packs them during the day)
  const orders = () => [...activeClients(), ...accounts()].filter((c) => !(ensure().pause[c.id] > 0) && !(c.acct && pressOn(c).poached)).map((c) => ({ id: c.id, name: c.name, group: c.group || '', blend: buys(c), kg: orderKg(c) })).filter((o) => o.kg > 0);
  function earnVisit() { const t = today(); if (t.plan === 'raid' || t.visit) return false; t.visit = { id: null }; if (deps.save) deps.save(); return true; } // the day's delivery run arrived
  function pickVisit(id, kind) { const t = today(); if (!t.visit || !visitTargets().some((x) => x.id === id)) return false; t.visit = { id, kind: kind === 'order' ? 'order' : 'price' }; if (deps.save) deps.save(); return true; }
  const addControl = (id, d) => { const e = ensure(); if (!NOT_TURF.includes(id) && !isAcct(id)) e.control[id] = clamp(controlOf(id) + d, 0, 100); };
  const isRetaken = (id) => !!ensure().retaken[id];
  const lampasHold = (id) => { const t = ensure().retaken[id]; return !!t && !t.late; }; // taken back by the Lampas, not a Pand bezet after the finale (js/tegenzet.js)
  const salesDim = () => SALES_DIM[rankI()] || 1; // sales rep thins out by rank (T1 A2)
  function addRep(n) { ensure().rep += Math.max(0, Math.round(n)); rankCheck(false); }
  // a new rank: from rep (addRep), or from an act ending with the rep already banked (main.js checkAct2/3: "after the Noshgey fall")
  function rankCheck(byAct) {
    const e = ensure(), r = rank(), before = e.rankSeen | 0; if (r.i <= before) return false; e.rankSeen = r.i; e.rankFloor = Math.max(e.rankFloor | 0, r.i); const act = byAct ? RANK_ACT[r.i] : null, dim = SALES_DIM[r.i] > SALES_DIM[before];
    if (deps.toast) setTimeout(() => deps.toast('NEW RANK', `${act ? `Kaasland names you <b>${r.name}</b> after ${act.fall}.` : `Eddy Jr. is now <b>${r.name}</b>. Kaasland is starting to talk.`}${dim ? ` <small>A bigger name needs bigger deeds: sales now give 1 reputation a ${'W ' + (20 * M * SALES_DIM[r.i]).toLocaleString('nl-NL')}. Raids, jobs, tenders and Naam maken count in full.</small>` : ''}`, dim ? 7 : 4), 5200);
    return true;
  }
  function ideasHTML() {
    const e = ensure(), got = IDEAS.filter((I) => e.ideas[I.id]);
    let h = `<div class="well" style="margin-bottom:8px"><b>Eddy's Ideeënboek</b> · ${got.length} / ${IDEAS.length} ideas<br><small>Dad has his notebook, Eddy Jr. has this one. People around Kipkruidenkwartier give you ideas for the business: talk to them.</small></div>`;
    h += '<table class="list"><tr><th>Idea</th><th>From</th><th>What it does</th></tr>';
    for (const I of IDEAS) h += e.ideas[I.id] ? `<tr><td><b>${I.name}</b><br><small>day ${e.ideas[I.id]}</small></td><td>${I.who}</td><td>${I.text}</td></tr>` : `<tr style="color:#888"><td><b>???</b></td><td>?</td><td><i>${I.hint}</i></td></tr>`;
    return h + '</table>';
  }
  function rankHTML() {
    const e = ensure(), r = rank(), pct = r.next ? Math.min(100, Math.round((e.rep - RANKS[r.i][0]) / (r.next[0] - RANKS[r.i][0]) * 100)) : 100;
    return `<div class="well" style="margin-top:8px"><b>Rank: ${r.name}</b> · reputation <b>${e.rep.toLocaleString('nl-NL')}</b>${r.wait ? ` · <b>${r.next[1]} waits on ${r.wait.act}</b>: finish ${r.wait.who}. Your reputation is banked; the rank comes the day they fall` : r.next ? ` · next: ${r.next[1]} at ${r.next[0].toLocaleString('nl-NL')}${RANK_ACT[r.i + 1] ? ` and ${RANK_ACT[r.i + 1].act} done` : ''}` : ' · the top of Kaasland'}<br><span style="display:inline-block;width:240px;height:10px;border:1px solid #808080;background:#fff"><span style="display:block;height:100%;width:${pct}%;background:#000080"></span></span><br><small>Reputation comes from client sales (1 a W ${(20 * M * salesDim()).toLocaleString('nl-NL')}${salesDim() > 1 ? ' at your rank' : ''}), the Groothandel and Potjes (1 a W ${(REP_TRADE * salesDim()).toLocaleString('nl-NL')}), raids and remix raids (S grades count double), Klusbord jobs, tenders, Naam maken projects and retaking joints. A bigger name needs bigger deeds: a client sale gives 1 a W ${(20 * M).toLocaleString('nl-NL')} up to Mengmeester, then 1 a W ${SALES_DIM.slice(2).map((d) => (20 * M * d).toLocaleString('nl-NL')).join(' / ')} for ${RANKS.slice(2).map((x) => x[1]).join(' / ')}. ${RANKS.map((x) => x[1]).join(' · ')}</small></div>`;
  }
  // ---- turf: Lampas heat (0-100) rises with every joint you hold and every raid, and cools a little each day.
  // 40: price war and pressure on control · 60: they lean on a client · 80: they retake a joint · 100: they raid the warehouse
  // ---- the other factions' heat (Acts 2 and 3), mirroring the Lampas: it rises with every one of their joints you hold
  // (+25 when you take one, +2 a day each, -4 a day) and ends for good when their act is won (state.act2 / state.act3).
  // Noshgey Kariot: review-bombing (a client joint pays 40% less for 4 days, or until you raid it). Abdavissies:
  // smuggler tolls (stock goes missing from the warehouse; at 80+ they also take a cut of your cash).
  const RIVALS = [
    { id: 'noshgey', name: 'Noshgey Kariot', done: 'act2', joints: ['joppiehaven', 'frikandelhaven', 'havermelkhaven', 'kombuchakwartier', 'gembergracht', 'avocadoakkers', 'glutenvrijegaarde', 'quinoaplantage', 'oatoase', 'speltpolder'] },
    { id: 'paravim', name: 'Paravim', done: 'paravim', mult: 1.5, joints: ['couscouskade', 'zaatarmarkt', 'sumaksteeg', 'harissahof', 'dadelplein', 'kasbahalgara'] }, // always angry: heat climbs 1.5x as fast
    { id: 'abdavissies', name: 'Abdavissies', done: 'act3', joints: ['komijnkade', 'kaneelsilos', 'paprikapakhuis', 'kruidnagelkade', 'peperhaven', 'kurkumaloods', 'saffraanpier', 'nootmuskade', 'smokkelsloot', 'containerchaos', 'kardemomdok'] },
  ];
  const REVIEWS = ['"Zero stars. The spice is not oat-based."', '"My kombucha tasted of garlic after. Disgusting. One star."', '"Not artisanal. I could smell capitalism."', '"Where is the gluten-free döner? Unfollowing."'];
  // rival campaigns on the trade (gameplay audit T3): e.press = [{ kind, f, group | id, days }]; e.rivalCost tallies what they cost
  const lost = (n) => { const e = ensure(); e.rivalCost = (e.rivalCost || 0) + Math.max(0, Math.round(n || 0)); };
  const blocked = () => ensure().press.some((p) => p.kind === 'block');
  const jointName = (id) => (buyerOf(id) || { name: id.charAt(0).toUpperCase() + id.slice(1) }).name;
  const fName = (id) => (RIVALS.find((r) => r.id === id) || { name: 'Lampas' }).name;
  const districtJoints = () => (deps.joints ? deps.joints() : []).filter((id) => DISTRICTS.some((g) => g.ids.includes(id)));
  const raidThere = (gn) => { const g = DISTRICTS.find((x) => x.name === gn), mine = districtJoints(); return g && g.ids.every((id) => mine.includes(id)) ? 'Raid any joint there (all yours: a remix raid counts)' : 'Raid any joint there'; }; // "raid any joint" read as impossible once every joint there was Eddy's (playtest 2026-12-09, section 4)
  function pressOn(a, guard) { // what the campaigns do to one key account today: poached (buys nothing), or the pay factor (undercut; a review-bomb is in clientPrice)
    const e = ensure(), po = e.press.find((p) => p.kind === 'poach' && !guard && p.ids.includes(a.id)), cut = e.press.find((p) => p.kind === 'undercut' && (p.ids ? p.ids.includes(a.id) : p.group === a.group)), bomb = !guard && e.bombed && e.bombed[a.id]; // guard: tonight's buurtwacht (js/buurtrep.js)
    if (po) return { poached: true, f: 0, note: `POACHED: buys smuggled spice from the ${fName(po.f)} (${po.days} day${po.days > 1 ? 's' : ''}). Raid a joint in ${DISTRICT_NAME[a.group]}` };
    const cp = cut ? cut.pay || PRESSURE.undercut.pay : 1; // a Tegenzet entry carries its own pay (js/tegenzet.js), a deal is Eddy's own discount
    return { f: cp, note: [bomb ? `review-bombed: ${Math.round((1 - PRESSURE.bomb) * 100)}% less` : '', cut ? `${cut.deal ? `your deal with the ${fName(cut.f)}` : `undercut by the ${fName(cut.f)}`}: ${Math.round((1 - cp) * 100)}% less` : ''].filter(Boolean).join(', ') };
  }
  const harbourFee = () => { const r = ensure().report || {}; return Math.max(100 * M, Math.round(((r.paid || 0) + (r.sales || 0)) * PRESSURE.block.fee / 10) * 10); };
  function payFee(el) {
    const e = ensure(), fee = harbourFee(); if (!blocked()) return 'The harbour is open.'; if (!e.press.some((p) => p.kind === 'block' && !p.late)) return 'No fee this time: the Abdavissies want a raid on a Dokken joint.'; if (state.money < fee) return `The harbour fee is ${fmt(fee)}.`; // late: a Tegenzet Haven dicht left unanswered, its Pay was the card's (js/tegenzet.js)
    deps.addMoney(-fee, el, 'bende'); lost(fee); e.press = e.press.filter((p) => p.kind !== 'block' || p.late); if (deps.save) deps.save(); return null;
  }
  function pressLines(btn) { // the campaigns running now, each with its answer
    const e = ensure(), P = PRESSURE;
    return e.press.map((p) => p.kind === 'undercut' ? `${p.deal ? 'Your deal' : 'Undercut'}: ${p.ids ? p.ids.map(jointName).join(', ') : `the key accounts in ${DISTRICT_NAME[p.group]}`} pay${p.ids && p.ids.length === 1 ? 's' : ''} ${Math.round((1 - (p.pay || P.undercut.pay)) * 100)}% less (${p.days} day${p.days > 1 ? 's' : ''}).${p.deal ? '' : ` ${raidThere(p.group)}.`}` : p.kind === 'poach' ? `Poached: ${p.ids.map(jointName).join(', ')} buy${p.ids.length > 1 ? '' : 's'} from the ${fName(p.f)} (${p.days} day${p.days > 1 ? 's' : ''}). Raid a joint in ${[...new Set(p.ids.map((id) => DISTRICT_NAME[(buyerOf(id) || {}).group]))].join(' or ')}.` : `Harbour blocked: spice +${Math.round((P.block.cost - 1) * 100)}% (${p.days} day${p.days > 1 ? 's' : ''}). Raid a joint in De Duistere Dokken${p.late ? '' : btn ? `, or <button class="b95" data-fee="1">Pay the harbour fee (${fmt(harbourFee())})</button>` : ', or pay the harbour fee (Dagrapport)'}.`);
  }
  function answerRaid(id) { // a raid there ends a campaign (any raid: taking a joint or tonight's remix)
    const e = ensure(), g = DISTRICTS.find((x) => x.ids.includes(id)), inG = (aid) => !!g && (buyerOf(aid) || {}).group === g.name, end = e.press.filter((p) => !p.deal && ((p.kind === 'undercut' && g && p.group === g.name) || (p.kind === 'poach' && p.ids.some(inG)) || (p.kind === 'block' && ABD_JOINTS.includes(id))));
    const fixed = Object.keys(e.bombed || {}).filter((aid) => isAcct(aid) && inG(aid)); for (const aid of fixed) delete e.bombed[aid]; // a raid in the district fixes its key accounts' reviews
    if (fixed.length && !end.length) { if (deps.toast) deps.toast('REVIEWS FIXED', `After tonight, ${fixed.map(jointName).join(', ')} pay${fixed.length > 1 ? '' : 's'} full price again.`, 3.5); return null; }
    if (!end.length) return null; e.press = e.press.filter((p) => !end.includes(p));
    const m = end.map((p) => p.kind === 'undercut' ? `the key accounts in ${DISTRICT_NAME[p.group]} pay full price again` : p.kind === 'poach' ? `${p.ids.map(jointName).join(', ')} buy${p.ids.length > 1 ? '' : 's'} from you again` : 'the harbour is open again').join(', ');
    if (deps.toast) deps.toast('PUSHED BACK', `After tonight ${m}.`, 3.5); return m;
  }
  function rivalsHeld(f) { const own = deps.joints ? deps.joints() : []; return own.filter((id) => f.joints.includes(id)); }
  // a rival's campaign for tonight: which one, on whom (or none). R: Math.random, or the seed a café warning rolled this morning (campaignAhead):
  // the same rolls in the same order with the same odds, so without a warning nothing changes (design 3-district-favours, slice 2)
  function campaign(f, heat, press, R = Math.random) {
    const e = ensure(), P = PRESSURE, mine = press.filter((p) => p.f === f.id), djs = districtJoints(), opts = [];
    const accs = accounts(), groups = DISTRICTS.map((g) => [g, djs.filter((id) => g.ids.includes(id)).length]).filter(([g, n]) => n && accs.some((a) => a.group === g.name)).sort((a, b) => b[1] - a[1]); // by joints held
    if (f.id !== 'paravim' && heat >= P.undercut.heat && groups.length && !mine.some((p) => p.kind === 'undercut')) opts.push('undercut');
    if (f.id === 'abdavissies' && heat >= P.block.heat && !press.some((p) => p.kind === 'block')) opts.push('block');
    if (f.id === 'abdavissies' && heat >= P.poach.heat && accs.length > 1 && !mine.some((p) => p.kind === 'poach')) opts.push('poach');
    if (f.id !== 'paravim' && heat >= P.spoil.heat && Object.keys(e.blends).length) opts.push('spoil');
    if (!opts.length || R() >= P.daily) return null;
    const k = opts[Math.floor(R() * opts.length)];
    return { k, group: k === 'undercut' ? groups[0][0].name : null, ids: k === 'poach' ? accs.map((a) => a.id).sort(() => R() - 0.5).slice(0, Math.max(1, Math.round(accs.length / P.poach.per))) : null };
  }
  const agePress = () => ensure().press.filter((p) => p.days > 0 && (p.late || !state[(RIVALS.find((r) => r.id === p.f) || {}).done])); // late: a Tegenzet move after the finale (js/tegenzet.js), its faction long done
  // tonight's heat for a rival, before its moves (fresh: joints it hasn't seen Eddy take yet)
  function heatStep(f, held, fresh) {
    const mult = f.mult || 1, away = f.id !== 'paravim' && held.length ? Math.round((districtJoints().length - held.length) * PRESSURE.empire) : 0; // the act's rival resents the whole empire, not only its own streets (T3)
    return clamp((ensure().heat[f.id] || 0) + fresh * 15 * mult + held.length * mult + away - 4 + (deps.heatBias ? deps.heatBias(f.id) : 0), 0, 100); // was +2 a joint: heat sat at 100 for most of an act
  }
  const siegeOpen = (f) => (f.id === 'noshgey' ? featOpen('a2nights', state) : f.id === 'abdavissies' ? featOpen('a3nights', state) : true); // per-act extras: halfway through the act
  // the café's warning (Gerespecteerd): what the rivals plan for tonight in this district, as things stand now. Asking rolls their dice for
  // tonight (e.camp, saved); the night uses that roll, so the warning comes true unless Eddy changes the picture first (tribute, a raid, no stock)
  function campaignAhead(group) {
    const e = ensure(); if (!e.camp || e.camp.day !== e.day) e.camp = { day: e.day, f: {} };
    const press = agePress().filter((p) => p.days > 1), out = [];
    for (const f of RIVALS) {
      if (state[f.done] || f.id === 'paravim') continue; const held = rivalsHeld(f); if (!held.length) continue;
      const known = (e.rivalKnown && e.rivalKnown[f.id]) || [], h = heatStep(f, held, held.filter((id) => !known.includes(id)).length); if (h >= 100 && siegeOpen(f) && deps.siege && !e.siege) continue; // they come for the warehouse instead
      if (e.camp.f[f.id] == null) e.camp.f[f.id] = Math.floor(Math.random() * 2147483647);
      const c = campaign(f, h >= 100 ? 95 : h, press, rng32(e.camp.f[f.id])); if (!c) continue;
      const own = f.id === 'noshgey' ? 'Hipsterheuvel' : 'Dokken', ids = c.k === 'poach' ? c.ids.filter((id) => buyerOf(id).group === group) : [];
      if ((c.k === 'undercut' && c.group === group) || ids.length || (c.k === 'spoil' && own === group)) out.push({ kind: c.k, f: f.id, name: f.name, who: ids.map(jointName) }); // spoil hits the warehouse, no key account: the café in the gang's own district hears it
    }
    if (deps.save) deps.save(); return out;
  }
  function rivals(trade = 0) {
    const e = ensure(), out = [], L = e.heat, P = PRESSURE;
    if ((state.ngp || 0) !== (e.ngpSeen || 0)) { // New Game+: every faction starts fresh
      e.ngpSeen = state.ngp || 0; for (const k of Object.keys(L)) L[k] = 0; e.retaken = {}; e.press = e.press.filter((p) => !p.late); e.known = null; e.knownOV = []; e.rivalKnown = {}; e.bombed = {};
    }
    e.rivalKnown = e.rivalKnown || {}; e.bombed = e.bombed || {};
    for (const id of Object.keys(e.bombed)) { e.bombed[id]--; if (e.bombed[id] <= 0) delete e.bombed[id]; }
    for (const p of e.press) p.days--; e.press = agePress();
    const name = (id) => (CLIENTS.find((c) => c.id === id) || { name: id }).name;
    for (const f of RIVALS) {
      if (state[f.done]) { L[f.id] = 0; continue; }
      const held = rivalsHeld(f), known = e.rivalKnown[f.id] || (e.rivalKnown[f.id] = []);
      const fresh = held.filter((id) => !known.includes(id)); known.push(...fresh); L[f.id] = heatStep(f, held, fresh.length); // +15 for a joint taken (balance 2026-11-15: was +25)
      if (!held.length) continue;
      const siegeOK = siegeOpen(f);
      if (L[f.id] >= 100 && !siegeOK) L[f.id] = 95; // not organised enough yet to come for the warehouse
      if (L[f.id] >= 100 && deps.siege && !e.siege && siegeOK) { e.siege = { faction: f.id, day: e.day }; L[f.id] = 95; out.push(`The ${f.name} are massing outside your warehouse. Go home and defend it, or let them take what they want.`); continue; }
      if (f.id === 'noshgey' && L.noshgey >= 50 && !Object.keys(e.bombed).length && Math.random() < 0.4) { // one campaign at a time
        const pool = [...activeClients().filter((c) => c.id !== 'schmatzel').map((c) => c.id), ...accounts().map((a) => a.id)].filter((id) => !e.bombed[id]); // any client or key account now, not only District 1 (T3)
        if (pool.length) { const id = pick(pool); e.bombed[id] = 4; out.push(`Noshgey influencers review-bombed ${jointName(id)}: ${pick(REVIEWS)} They pay ${Math.round((1 - P.bomb) * 100)}% less for 4 days, or until you raid ${isAcct(id) ? `a joint in ${DISTRICT_NAME[buyerOf(id).group]}` : 'there'}.`); }
      }
      if (f.id === 'paravim' && L.paravim >= 50 && state.money > 300 * M && Math.random() < 0.4) { // debt collectors: "drie zendingen!"
        const cut = Math.min(1500 * M, Math.round(state.money * (L.paravim >= 80 ? 0.08 : 0.04) / 10) * 10); deps.addMoney(-cut, null, 'bende');
        out.push(`Paravim debt collectors stood in the warehouse door shouting "DRIE ZENDINGEN!" until you paid W ${cut}. Interest, they said.`);
      }
      if (f.id === 'abdavissies' && L.abdavissies >= 80 && trade > 0 && Math.random() < P.toll.chance) { const cut = Math.min(state.money, Math.round(trade * P.toll.share / 10) * 10); if (cut > 0) { deps.addMoney(-cut, null, 'bende'); lost(cut); out.push(`An Abdavissies "harbour fee" collector took ${fmt(cut)} from your till: their cut of yesterday's trade.`); } } // grows with the trade (T3), was 5% of the bank (W 10.000 at most) on a third of the days
      if (f.id === 'abdavissies' && L.abdavissies >= 50 && Math.random() < 0.35) {
        const big = Object.entries(e.stock).sort((a, b) => b[1] - a[1])[0];
        if (big) { const take = Math.max(1, Math.floor(big[1] * 0.2)); e.stock[big[0]] = +(big[1] - take).toFixed(2); if (e.stock[big[0]] <= 0.001) delete e.stock[big[0]]; out.push(`Smuggler toll: the Abdavissies helped themselves to ${take} kg of your ${INGREDIENTS.find((g) => g.id === big[0].split(':')[0])?.name.toLowerCase() || 'stock'}.`); }
      }
      // a campaign on the trade (T3): at most one new one a day per faction
      const seed = e.camp && e.camp.day === e.day ? e.camp.f[f.id] : null, C = campaign(f, L[f.id], e.press, seed != null ? rng32(seed) : Math.random); // a café already heard tonight's plan
      if (C) {
        const k = C.k;
        if (k === 'undercut') { const g = DISTRICTS.find((x) => x.name === C.group); e.press.push({ kind: k, f: f.id, group: g.name, days: P.undercut.days }); out.push(`${f.id === 'noshgey' ? 'A Noshgey pop-up sells "clean-label" kruiden' : 'Abdavissies vans sell smuggled kruiden off the back'} next to your key accounts in ${DISTRICT_NAME[g.name]} for less: they pay ${Math.round((1 - P.undercut.pay) * 100)}% less for ${P.undercut.days} days. ${raidThere(g.name)} to end it, or pay tribute.`); }
        if (k === 'block') { e.press.push({ kind: k, f: f.id, days: P.block.days }); out.push(`The Abdavissies blocked the harbour: spice costs ${Math.round((P.block.cost - 1) * 100)}% more on the Kruidenbeurs for ${P.block.days} days. Pay their harbour fee (Dagrapport), raid a joint in De Duistere Dokken, or pay tribute.`); }
        if (k === 'poach') { const ids = C.ids; e.press.push({ kind: k, f: f.id, ids, days: P.poach.days }); out.push(`The Abdavissies pay ${ids.map(jointName).join(', ')} to buy smuggled spice: ${ids.length > 1 ? 'they' : 'it'} won't order from you for ${P.poach.days} days. Raid a joint in ${[...new Set(ids.map((id) => DISTRICT_NAME[buyerOf(id).group]))].join(' or ')} to end that, or pay tribute.`); }
        if (k === 'spoil') { const [bid, b] = Object.entries(e.blends).sort((a, c) => c[1].kg - a[1].kg)[0], g = guarded(), kg = Math.floor(Math.min(P.spoil.max, b.kg * P.spoil.share) * (g ? P.spoil.guard / P.spoil.share : 1)), nm = BLENDS.find((x) => x.id === bid).name;
          if (kg > 0) { b.kg -= kg; lost(kg * clientPrice(bid, b.q, null, 'loyal')); out.push(`${f.id === 'noshgey' ? `A Noshgey "food-safety" influencer filmed your shelves: the inspector condemned ${kg} kg ${nm}.` : `Someone cut your ${nm} with sawdust overnight: ${kg} kg spoiled.`} ${g ? 'Your Naknik guard caught them early.' : 'A Naknik on guard at a Pand keeps most of that out.'}`); } }
      }
    }
    return out;
  }
  const CALM = 7; // market days after a joint is won back: the Lampas leave that one alone, and take no other either (they only went for the next one: four in 22 days, playtest 2027-01-02)
  const REST_HEAT = 79; // as angry as they get in that week: 80 takes a joint, 100 brings them to the warehouse
  const resting = (ahead = 0) => Object.values(ensure().safe || {}).some((d) => d > ensure().day + ahead);
  const calm = (id, ahead = 0) => (((ensure().safe || {})[id]) || 0) > ensure().day + ahead;
  function turf(rep) {
    const e = ensure(), out = rivals(rep ? (rep.paid || 0) + (rep.sales || 0) : 0), L = e.heat;
    if (state.act1) { L.lampas = 0; e.retaken = Object.fromEntries(Object.entries(e.retaken).filter(([, v]) => v && v.late)); e.turfNews = out; return out; } // Fort Pindasaus fell (js/levels/pindasausplein.js): the Lampas are finished
    const owned = ownedClients().map((c) => c.id).filter((id) => !NOT_TURF.includes(id));
    if (!e.known) { e.known = owned.slice(); L.lampas = clamp(L.lampas + 15 * owned.length, 0, 100); } // first look at an older save
    for (const id of owned) if (!e.known.includes(id)) { e.known.push(id); e.control[id] = 60; L.lampas += 25; }
    const held = owned.filter((id) => !e.retaken[id]);
    const ov = (deps.joints ? deps.joints() : []).filter((id) => LAMPAS_JOINTS.includes(id));
    if (!e.knownOV) e.knownOV = ov.slice(); // an older save: what's already held doesn't spike the heat
    for (const id of ov) if (!e.knownOV.includes(id)) { e.knownOV.push(id); L.lampas += 10; }
    L.lampas = clamp(L.lampas + 2 * held.length + ov.length - 4 + (deps.heatBias ? deps.heatBias('lampas') : 0), 0, 100); // a buurt on Eddy's side cools it (js/buurtrep.js)
    if (resting()) L.lampas = Math.min(L.lampas, REST_HEAT); // or they come for the warehouse instead
    const name = (id) => CLIENTS.find((c) => c.id === id).name;
    const open = held.filter((id) => !calm(id)); // a joint just won back is left alone for a week: Kroketkade fell four times in four weeks, and winning joints back took 5 of 13 raids (playtest 2027-01-02)
    if (L.lampas >= 40) { for (const id of open) if (!e.wh[id]) addControl(id, -5); if (!e.event) { const bl = pick(BLENDS.filter(blendOpen)); e.event = { id: 'pricewar', text: `The Lampas dump cheap ${bl.name} on your turf: clients pay 25% less for it today`, pay: 0.75, blend: bl.id }; } }
    if (L.lampas >= 60 && open.length && Math.random() < 0.5) { const id = pick(open); addControl(id, -10); out.push(`Lampas thugs leaned on ${name(id)} (control -10).`); }
    const weakest = open.slice().sort((a, b) => controlOf(a) - controlOf(b))[0];
    if (weakest && !resting() && (L.lampas >= 80 || controlOf(weakest) <= 0) && !Object.keys(e.retaken).length) { e.retaken[weakest] = true; L.lampas = clamp(L.lampas - 15, 0, 100); out.push(`They took ${name(weakest)} back! Set the route on the PC map (Wijs de weg) and kick the door in to retake it.`); }
    if (L.lampas >= 100 && deps.siege && !e.siege) { e.siege = { faction: 'lampas', day: e.day }; L.lampas = 95; out.push('The Lampas are massing outside your warehouse. Go home and defend it, or let them take what they want.'); }
    else if (L.lampas >= 100 && !deps.siege) { const g = guarded(), keep = g ? 0.9 : 0.7; for (const k of Object.keys(e.stock)) { e.stock[k] = Math.floor(e.stock[k] * keep); if (!e.stock[k]) delete e.stock[k]; } L.lampas = 60; out.push(g ? 'They raided your warehouses, but your Naknik guard scared most of them off: 10% of the spice gone.' : 'They raided the warehouse and ran off with 30% of your spice.'); }
    e.turfNews = out;
    return out;
  }
  function siegeResult(win) { // the warehouse defence (mission 'warehouse') is over
    const e = ensure(), sg = e.siege; if (!sg) return ''; e.siege = null; const f = sg.faction || 'lampas';
    if (deps.onSiege) deps.onSiege(win, sg); // a Tegenzet Belegering (js/tegenzet.js): the grudge
    if (win) { // what each faction leaves behind (per-act extras)
      const [ing, gr, kg, txt] = f === 'noshgey' ? ['paprika', 'bio', 15 * K, '150 kg of Bio paprika fell off their cargo bikes'] : f === 'abdavissies' ? ['kardemom', 'std', 10 * K, 'they left 100 kg of smuggled kardemom and W 6.000 in a sports bag'] : ['paprika', 'lampas', 20 * K, 'they left 200 kg of Lampas paprika behind'];
      e.heat[f] = clamp((e.heat[f] || 0) - 30, 0, 100); const k = key(ing, gr); e.stock[k] = +((e.stock[k] || 0) + kg).toFixed(2); if (f === 'abdavissies' && deps.addMoney) deps.addMoney(600 * M, null, 'buit');
      if (deps.save) deps.save(); return `Heat -30, and ${txt}.`; }
    const g = guarded(), keep = 1 - (g ? 0.1 : 0.3) * (boost().keep || 1); for (const k of Object.keys(e.stock)) { e.stock[k] = Math.floor(e.stock[k] * keep); if (!e.stock[k]) delete e.stock[k]; }
    e.heat[f] = 60; if (deps.save) deps.save();
    return `${boost().keep < 1 ? 'The steel roller door held them up. ' : ''}${g ? 'They got in, but your Naknik guard saved most of it' : 'They ran off with some of your spice'}: ${Math.round((1 - keep) * 100)}% of the spice gone.`;
  }
  const siegeDue = () => ensure().siege;
  function heatTomorrow(n = 1) { // n: nights from now
    const e = ensure(), held = ownedClients().filter((c) => !NOT_TURF.includes(c.id) && !e.retaken[c.id]).length; const ov = (deps.joints ? deps.joints() : []).filter((id) => LAMPAS_JOINTS.includes(id)), mine = ownedClients().filter((c) => !NOT_TURF.includes(c.id)), fresh = e.known ? mine.filter((c) => !e.known.includes(c.id)).length * 25 + ov.filter((id) => !(e.knownOV || ov).includes(id)).length * 10 : 0;
    return clamp(e.heat.lampas + fresh + n * (2 * held + ov.length - 4 + (deps.heatBias ? deps.heatBias('lampas') : 0)), 0, resting(n - 1) ? REST_HEAT : 100); } // the same sum as turf() tonight (it left out Oude Kaaswijk and a joint taken today)
  // tonight they take a joint back (turf() above): which one, and what it costs to calm them down. For the goal card.
  // ahead 1: tomorrow night, what Kevin knows a day sooner. short(id): this joint may miss its order tonight (js/pchelp.js)
  const weakJoint = (ahead = 0, skip = []) => ownedClients().filter((c) => !skip.includes(c.id) && !NOT_TURF.includes(c.id) && !ensure().retaken[c.id] && !calm(c.id, ahead)).sort((a, b) => controlOf(a.id) - controlOf(b.id))[0] || null;
  function retakeDue(ahead = 0, short = null) {
    const e = ensure(); if (state.act1 || Object.keys(e.retaken).length || resting(ahead) || (ahead && !has('lampastips'))) return null;
    const h1 = heatTomorrow(1 + ahead), w = weakJoint(ahead); if (!w) return null;
    const drop = ((h1 >= 40 && !e.wh[w.id] ? 5 : 0) + (h1 >= 60 ? 10 : 0)) * (1 + ahead) + (short && short(w.id) ? 10 : 0); // the most it can lose by then
    return h1 >= 80 || controlOf(w.id) <= drop ? { id: w.id, name: w.name, heat: Math.round(e.heat.lampas), cost: tributeCost() } : null;
  }
  const retakenJoints = () => ownedClients().filter((c) => ensure().retaken[c.id]).map((c) => c.name);
  function kevinTip() {
    const e = ensure(), h0 = e.heat.lampas, h1 = heatTomorrow();
    if (h1 >= 100) return 'They are coming for your warehouse tomorrow. Put a Naknik on guard.';
    const due = retakeDue(), due2 = !due && retakeDue(1);
    if (due) return `The boss wants ${due.name} back tonight.`;
    if (due2) return `The boss wants ${due2.name} back tomorrow night. You did not hear it from me.`;
    if (h1 >= 60 && h0 < 60) return 'Tomorrow they start leaning on your clients.';
    if (h1 >= 40 && h0 < 40) return 'Price war tomorrow. Cheap junk on your turf.';
    return h1 >= 40 ? 'Same as today. Angry, but nothing new.' : 'Quiet. The boss is at his mother\'s.';
  }
  function bribeKevin(el) { const e = ensure(); if (e.kevinBribe) return 'Already paid, bro.'; if (state.money < 300 * M) return 'W 3.000, bro. Not less.'; deps.addMoney(-300 * M, el, 'bende'); e.kevinBribe = true; if (deps.save) deps.save(); return null; }
  function retakeMod() { const e = ensure(); if (!e.kevinBribe) return null; e.kevinBribe = false; return 'rustig'; }
  const tributeCost = (f = 'lampas') => Math.round((ensure().heat[f] || 0) * 40 * M * (f === 'lampas' ? 1 : 1 + districtJoints().length / PRESSURE.tribute) / 10) * 10; // Acts 2-3: grows with the empire (T3)
  function tribute(el, f = 'lampas') {
    const e = ensure(), h = e.heat[f] || 0, cost = tributeCost(f), who = f === 'lampas' ? 'The Lampas are' : `The ${(RIVALS.find((r) => r.id === f) || {}).name} are`;
    if (h < 10) return `${who} calm. Keep your Wilders.`;
    if (state.money < cost) return `Tribute costs ${fmt(cost)}.`;
    deps.addMoney(-cost, el, 'bende'); e.heat[f] = clamp(h - 30, 0, 100); e.press = e.press.filter((p) => p.f !== f); if (f === 'noshgey') e.bombed = {}; if (deps.save) deps.save(); // and they call off their campaigns
    return null;
  }
  function turfHTML(short) {
    const e = ensure(), h0 = e.heat.lampas, owned = ownedClients().filter((c) => !NOT_TURF.includes(c.id));
    const bar = (v, c) => `<span style="display:inline-block;width:120px;height:10px;border:1px solid #808080;background:#fff;vertical-align:middle"><span style="display:block;height:100%;width:${v}%;background:${c}"></span></span>`;
    const stage = h0 >= 80 ? 'retaking joints' : h0 >= 60 ? 'leaning on your clients' : h0 >= 40 ? 'price war' : h0 >= 20 ? 'grumbling' : 'calm';
    let h = state.act1 ? '<b>Lampas</b>: finished' : `<b>Lampas heat</b> ${bar(h0, h0 >= 60 ? '#c00000' : h0 >= 40 ? '#e08000' : '#60a060')} <b>${h0}</b>/100 · ${stage}`;
    for (const f of RIVALS) { const v = e.heat[f.id] || 0; if (state[f.done] || (!v && !rivalsHeld(f).length)) continue; const st = f.id === 'noshgey' ? (v >= 50 ? 'review-bombing your joints' : 'posting angrily') : f.id === 'paravim' ? (v >= 50 ? 'debt collectors at your door' : 'shouting') : (v >= 80 ? 'tolls on stock and cash' : v >= 50 ? 'tolls on your stock' : 'watching'); h += `<br><b>${f.name} heat</b> ${bar(v, v >= 50 ? '#c00000' : '#60a060')} <b>${v}</b>/100 · ${st}${short ? '' : ` <button class="b95" data-tribute="${f.id}" ${v < 10 ? 'disabled' : ''}>Tribute (${fmt(tributeCost(f.id))}, -30, calls off their campaigns)</button>`}`; }
    if (e.bombed && Object.keys(e.bombed).length) h += `<br><small style="color:#a00">Review-bombed: ${Object.entries(e.bombed).map(([id, d]) => `${jointName(id)} (${d} day${d > 1 ? 's' : ''})`).join(', ')}</small>`;
    if (e.press.length) h += `<br><small style="color:#a00">${pressLines(!short).join('<br>')}</small>`;
    if (!short && e.report && e.report.lost > 0) h += `<br><small>Your rivals cost you <b>${fmt(e.report.lost)}</b> since the last report.</small>`;
    if (short) return h + (owned.length ? ` · Control: ${owned.map((c) => `${c.name.replace(/^Snack(paleis|bar) /, '')} ${e.retaken[c.id] ? '<b style="color:#a00">LOST</b>' : controlOf(c.id)}`).join(', ')}` : '');
    h += '<br><small>Heat rises with every joint you hold (+2 a day each in Kipkruidenkwartier, +1 in Oude Kaaswijk, +10 when you take one there) and every remix raid (+5), and cools 4 a day. 40: price war · 60: they lean on clients · 80: they retake a joint · 100: they raid your warehouse.</small>';
    if (owned.length) h += '<table class="list" style="margin-top:4px"><tr><th>Territory</th><th>Control</th><th>Pay</th></tr>' + owned.map((c) => `<tr><td>${c.name}</td><td>${e.retaken[c.id] ? '<b style="color:#a00">Taken back by the Lampas</b>' : bar(controlOf(c.id), '#2e8b2e') + ' ' + controlOf(c.id)}</td><td>x${ctlMult(c.id).toFixed(2)}</td></tr>`).join('') + '</table>';
    if (has('lampastips')) h += `<div style="margin-top:4px;background:#fff0e0;padding:3px"><b>Kevin:</b> "${kevinTip()}"${e.kevinBribe ? ' <i>(your next retake will be a quiet night)</i>' : ''}</div>`;
    if (!state.act1) h += `<div style="margin-top:6px"><button class="b95" id="tribute" ${h0 < 10 ? 'disabled' : ''}>Pay tribute to the Lampas (${fmt(tributeCost())}, heat -30)</button> <small>Winning a joint back also drops heat by 30.</small></div>`;
    return h;
  }
  const machineVol = (cid) => 1 + (ensure().installed[cid] || []).reduce((a, id) => a + MACHINES.find((m) => m.id === id).vol, 0);
  const blendFor = (c) => { for (const id of [c.blend, c.alt, 'kip']) { const b = id && BLENDS.find((x) => x.id === id); if (b && blendOpen(b)) return id; } return 'kip'; }; // a recipe that isn't open yet: their second choice, or Kip
  const blendOpen = (b) => blendOpenSt(b, state);
  const feat = (f) => featOpen(f, state);
  const orderKg = (c) => { const ev = ensure().event; return Math.round(c.kg * (c.acct ? ACCT_VOL(trustOf(c.id)) : machineVol(c.id)) * (ev && ev.vol && (!ev.only || ev.only === c.id) ? ev.vol : 1) * (deps.demand ? deps.demand(ensure().day) : 1)); }; // weekday, weather, holidays (js/kaasweer.js)
  // ---- machine trade
  const machineCount = () => Object.values(ensure().machines).reduce((a, b) => a + b, 0);
  function rollOffers(r) { // two used machines on Kaasplaats per day
    const e = ensure(), rp = (a) => a[Math.floor(r() * a.length)];
    e.offers = [0, 1].map((n) => { const m = rp(MACHINES); return { n, id: m.id, price: Math.round(m.used * (0.8 + r() * 0.4) / 10) * 10, cond: rp(CONDITION), sold: false }; });
  }
  const MO_FEE = 120 * M;
  // broken machines on Kaasplaats: KAPOT_PER_DAY a market day, for Henk's table and Mo together (gameplay audit T8: with no cap,
  // buy broken - Henk fixes it in 30 s - sell at the used price made W 29.000 in 4 minutes without a market day passing)
  const KAPOT_PER_DAY = 2;
  const kapotLeft = () => { const e = ensure(); if (!e.kapot || e.kapot.day !== e.day) e.kapot = { day: e.day, left: KAPOT_PER_DAY }; return e.kapot.left; };
  function buyBroken(id, el) {
    const e = ensure(), m = MACHINES.find((x) => x.id === id), cost = Math.round(m.used * 0.3 / 10) * 10 + MO_FEE;
    if (machineCount() + e.repairs.length >= mcap()) return `Your warehouses hold ${mcap()} machines.`;
    if (state.money < cost) return `Not enough Wilders (${fmt(cost)}).`;
    deps.addMoney(-cost, el, 'loods'); e.repairs.push({ id, days: 1 }); if (deps.save) deps.save();
    return null;
  }
  function buyMachine(id, used, el, offerN) {
    const e = ensure(), m = MACHINES.find((x) => x.id === id), off = used ? (e.offers || [])[offerN] : null;
    if (used && (!off || off.sold)) return 'Already sold.';
    if (machineCount() >= mcap()) return `Your warehouses hold ${mcap()} machines. Sell one first.`;
    const cost = used ? off.price : m.new;
    if (state.money < cost) return `Not enough Wilders (${fmt(cost)}).`;
    deps.addMoney(-cost, el, 'loods'); e.machines[id] = (e.machines[id] || 0) + 1; if (off) off.sold = true;
    if (deps.save) deps.save(); return null;
  }
  function installMachine(id, cid, el) { // sell a machine to a client joint: they pay, order more, and like you more
    const e = ensure(), m = MACHINES.find((x) => x.id === id);
    if (!(e.machines[id] > 0)) return 'No such machine in the warehouse.';
    const inst = e.installed[cid] || []; if (inst.includes(id)) return 'They already have one.';
    e.machines[id]--; if (!e.machines[id]) delete e.machines[id];
    e.installed[cid] = [...inst, id]; deps.addMoney(m.sell, el, 'handel'); addTrust(cid, 10); addControl(cid, 10);
    if (deps.save) deps.save(); return null;
  }
  // the machine trade opens with Act 2 (2026-11-29); a save that already traded keeps it
  const machinesOpen = () => featOpen('machines', state) || machineCount() > 0 || Object.values(ensure().installed).some((a) => a.length);
  function sellMachine(id, el) { // back on Kaasplaats at the used price: the quick sale when your joints already have one
    const e = ensure(), m = MACHINES.find((x) => x.id === id);
    if (!(e.machines[id] > 0)) return 'No such machine in the warehouse.';
    e.machines[id]--; if (!e.machines[id]) delete e.machines[id];
    deps.addMoney(m.used, el, 'handel'); if (deps.save) deps.save(); return null;
  }
  function machinesHTML() {
    if (!machinesOpen()) return '';
    const e = ensure(); if (!e.offers) rollOffers(rng32(hashStr(`offers#${e.day}`)));
    const cl = activeClients();
    let h = `<div class="well" style="margin-top:10px"><b>Machinehandel ${state.district1 ? "Eddy's" : "Eddy & Zn"}</b> · Dad's old trade · Warehouses: <b>${machineCount()} / ${mcap()}${ensure().repairs.length ? ` (+${ensure().repairs.length} at Mo's)` : ''}</b> machines<br><small>Buy grills, ovens and fryers, then sell them to your joints: they pay well, order more spice every day and trust you more. Machine-delivery jobs on the Klusbord pay extra.</small></div>`;
    h += '<table class="list" style="margin-top:6px"><tr><th>Machine</th><th>Used (today)</th><th>New</th><th>Clients pay</th><th>Orders</th><th>In stock</th></tr>';
    for (const m of MACHINES) {
      const offs = (e.offers || []).filter((o) => o.id === m.id && !o.sold);
      const rp = deps.repair && deps.repair(), kp = fmt(Math.round(m.used * 0.3 / 10) * 10);
      const kl = kapotLeft(), kb = kl > 0 ? `<button class="b95" data-mbuy="${m.id}:kapot:0">Buy broken</button> <small>${kl} left today</small>` : '<small>(none left today)</small>', broken = rp && rp.ready() ? ` <br><small>Kapot: ${kp} · Henk fixes it in ${rp.secs(m.id)} s</small> ${kb}` : has('opknappen') ? ` <br><small>Kapot: ${kp} + Mo ${fmt(MO_FEE)}</small> ${kb}` : '';
      h += `<tr><td><b>${m.name}</b>${broken}</td><td>${offs.map((o) => `${fmt(o.price)} <small>(${o.cond})</small> <button class="b95" data-mbuy="${m.id}:used:${o.n}">Buy</button>`).join('<br>') || '-'}</td><td>${fmt(m.new)} <button class="b95" data-mbuy="${m.id}:new:0">Buy</button></td><td>${fmt(m.sell)}</td><td>+${Math.round(m.vol * 100)}%</td><td>${e.machines[m.id] || 0}${e.machines[m.id] > 0 ? ` <button class="b95" data-msell="${m.id}" title="Sell it back on Kaasplaats at the used price">Sell ${fmt(m.used)}</button>` : ''}</td></tr>`;
    }
    h += '</table>';
    const have = MACHINES.filter((m) => e.machines[m.id] > 0);
    if (have.length && cl.length) {
      h += '<table class="list" style="margin-top:6px"><tr><th>Sell to a client</th><th>Has</th><th></th></tr>';
      for (const c of cl) h += `<tr><td>${c.name}</td><td><small>${(e.installed[c.id] || []).map((id) => MACHINES.find((m) => m.id === id).name).join(', ') || 'nothing from you yet'}</small></td><td>${have.filter((m) => !(e.installed[c.id] || []).includes(m.id)).map((m) => `<button class="b95" data-minst="${m.id}:${c.id}">${m.name} · ${fmt(m.sell)}</button>`).join(' ') || '-'}</td></tr>`;
      h += '</table>';
    }
    return h;
  }
  function machinesBind(body, rerender) {
    body.querySelectorAll('[data-mbuy]').forEach((b) => b.onclick = () => { const [id, kind, n] = b.dataset.mbuy.split(':'); const rp = deps.repair && deps.repair(), toHenk = kind === 'kapot' && rp && rp.ready(); const m = kind === 'kapot' && kapotLeft() <= 0 ? `No more broken machines on Kaasplaats today (${KAPOT_PER_DAY} a market day). New ones tomorrow.` : toHenk ? rp.buy(id, b) : kind === 'kapot' ? buyBroken(id, b) : buyMachine(id, kind === 'used', b, +n); if (!m && kind === 'kapot') ensure().kapot.left--; if (deps.toast) { if (m) deps.toast('MACHINEHANDEL', m, 2.5); else if (toHenk) deps.toast('WERKPLAATS-CHEF HENK', `"Put it on the table." ${MACHINES.find((x) => x.id === id).name} is on the repair table.`, 3); else if (kind === 'kapot') deps.toast('MONTEUR MO', '"Tomorrow. Don\'t call me." It will be in your warehouse after your next outing.', 3); } rerender(); });
    body.querySelectorAll('[data-msell]').forEach((b) => b.onclick = () => { const id = b.dataset.msell, m = sellMachine(id, b); if (deps.toast) deps.toast(m ? 'MACHINEHANDEL' : 'SOLD', m || `${MACHINES.find((x) => x.id === id).name} sold on Kaasplaats.`, 2.5); rerender(); });
    body.querySelectorAll('[data-minst]').forEach((b) => b.onclick = () => { const [id, cid] = b.dataset.minst.split(':'); const m = installMachine(id, cid, b); if (deps.toast) deps.toast(m ? 'MACHINEHANDEL' : 'SOLD', m || `${CLIENTS.find((c) => c.id === cid).name} bought it. They'll order more spice from now on.`, 3); rerender(); });
  }

  // ---- job board (Klusbord) and daily events: rolled from the market day's seed
  function rollDay() {
    const e = ensure(), r = rng32(hashStr(`jobs#${e.day}`)), rp = (a) => a[Math.floor(r() * a.length)];
    const levels = (deps.joints ? deps.joints() : []).filter((id) => id !== 'schmatzel' && CLIENTS.some((c) => c.id === id));
    const name = (id) => jointName(id);
    const cand = [];
    if (levels.length) { const lv = rp(levels); cand.push({ kind: 'stash', level: lv, reward: (300 + Math.round(r() * 8) * 50) * M, title: `Hit the stash at ${name(lv)}`, desc: `The Lampas moved a fresh stash into ${name(lv)}. Do tonight's remix raid there.` }); }
    const js = deps.joints ? deps.joints() : [], debtLevel = (o) => { const c = CLIENTS.find((x) => x.name === o.name), a = !c && KEY_ACCOUNTS.find((x) => x.name === o.name); return c ? (levels.includes(c.id) ? c.id : null) : a ? js.find((id) => a.ids.includes(id)) || null : null; }; // a key account's debt: collected at a joint in its district
    const debtor = e.owed.find((o) => debtLevel(o));
    if (debtor) { const id = debtLevel(debtor), all = e.owed.filter((o) => o.name === debtor.name), tab = all.reduce((a, o) => a + o.amount, 0), bad = all.some((o) => o.bad); cand.push({ kind: 'debt', level: id, who: debtor.name, reward: Math.round(tab * CREDIT.job), title: `Collect from ${debtor.name}`, desc: `They owe you ${fmt(tab)}${bad ? ' and say they can\'t pay' : ''}. Raid ${name(id)} tonight and they pay ${Math.round(CREDIT.job * 100)}% of it now; the rest is the price of the trouble.` }); } // was 125%: better than waiting, always (gameplay audit T6)
    const inStock = BLENDS.filter((x) => blendOpen(x) && blendOf(x.id).kg >= 5 * K), fit = (bid, kg) => Math.max(5 * K, Math.min(kg, Math.max(Math.floor(blendOf(bid).kg / K) * K, Math.round(dayKg() / K) * K))); // a spoed is today only: sized to what is on the shelf, or one night's mixing, and for a blend on the shelf if there is one (playtest 2026-12-12 D5: day 2 asked 200 kg with 0 kg in stock and 90 kg a night)
    const b = rp(inStock.length ? inStock : BLENDS.filter(blendOpen)), kg = fit(b.id, (10 + Math.floor(r() * 3) * 5) * K);
    // nothing on the shelf: no spoed today (it is today only and the night's mix goes to the clients first; playtest 2026-12-12 D5)
    if (inStock.length) { const cu = rp(SPOED_KLANTEN); cand.push({ kind: 'spoed', blend: b.id, kg, cust: cu, reward: Math.round(b.value * 1.6 * kg), title: `Spoed-order: ${kg} kg ${b.name}`, desc: `${cu} in De Peperpijp is out of spice and pays 60% over the odds, today only. Load the van and drive it there, or let Shooki do it.` }); }
    const g = rp(INGREDIENTS.filter((x) => !x.supply && ingOpen(x, state))), dkg = 30 * K;
    cand.push({ kind: 'deal', ing: g.id, kg: dkg, off: 0.4, title: `Supplier deal: ${dkg} kg ${g.name}`, desc: `A truck driver "found" ${dkg} kg of Standaard ${g.name.toLowerCase()}. 40% off, today only.`, reward: 0 });
    { const m = rp(MACHINES); if (featOpen('machines', state)) cand.push({ kind: 'machine', machine: m.id, reward: Math.round(m.sell * 1.25 / 10) * 10, title: `Deliver a ${m.name} to Frietwijk`, desc: `${rp(['Kapsalon King', 'Grillroom Ali Baba', 'Shoarma Paleis'])} in Oude Kaaswijk needs a ${m.name.toLowerCase()} and pays 25% over the odds. Have one in the warehouse, then drive to Oude Kaaswijk. The Lampas won't like it (heat +10).`, needs: 'district1' }); }
    if (state.district1) cand.push({ kind: 'scout', reward: 400 * M, title: 'Scout Oude Kaaswijk', desc: 'Drive the Oofmobiel to Oude Kaaswijk and back. The Lampas will try to ram you.' });
    if (has('koerier') && inStock.length) { const b2 = rp(inStock), k2 = fit(b2.id, (10 + Math.floor(r() * 2) * 5) * K); cand.push({ kind: 'spoed', blend: b2.id, kg: k2, cust: 'Nachtwinkel Abdel', reward: Math.round(b2.value * 1.5 * k2), title: `Shooki's deal: ${k2} kg ${b2.name}`, desc: `Cousin Shooki found a buyer "who asks no questions": the nachtwinkel on the corner in De Peperpijp. He wants ${k2} kg ${b2.name} today.` }); }
    rollOffers(r);
    const ok = cand.filter((j) => j.needs !== 'district1' || state.district1);
    for (let i = ok.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [ok[i], ok[j]] = [ok[j], ok[i]]; }
    e.jobs = ok.slice(0, (has('koerier') ? 4 : 3) + (deps.extraJobs ? deps.extraJobs() : 0)).map((j, i) => ({ ...j, n: i, done: false }));
    // (design 2, kaping op de A10) at most one, on about 1 market day in 3, from Mengmeester with Oude Kaaswijk taken; its own seed, so the rest of the board rolls as before
    // slice 2: whose truck rotates among the open ones (Lampas; Noshgey once their nights open halfway through Act 2; Abdavissies halfway through Act 3), on the same seed's second draw
    { const kr = rng32(hashStr(`kaping#${e.day}`)), open = [state.district1 && rankI() >= 1 && 'lampas', featOpen('a2nights', state) && 'noshgey', featOpen('a3nights', state) && 'abdavissies'].filter(Boolean);
      const kk = !!(deps.kroonOn && deps.kroonOn()); // a season of De Kroon runs: every truck worth stopping is the challenger's, and there are more of them (js/kroon.js)
      if (open.length && kr() < (kk ? KAPING_ODDS_KROON : KAPING_ODDS)) { const T = kk ? KAPING_TRUCKS[wie(deps.kroonWho && deps.kroonWho()).id] : KAPING_TRUCKS[open[Math.floor(kr() * open.length)]], esc = T.ch.length > 1 ? ' Two escort cars join at the first hit.' : T.ch.length ? ' Hurt it and they call a friend: a chaser car.' : '';
        const say = { lampas: `Kevin: "A Lampas Logistiek truck is on the ring by Kipkruidenkwartier, 8 crates of spice."`, noshgey: `Shooki: "A Haverhaven truck, the Noshgey oat-milk lot, is on the ring. 10 crates of bio spice, bro."`, abdavissies: `De Fluisteraar: (whispers) "A Havenexpress truck leaves the docks today. 12 crates, nobody asked customs."`, kemal: `Kevin: "Bro. A Kruidenkoning truck from Zaandam, 10 crates. Kemal's own. His vans can't push what they don't have."`,
          blok: `Kevin: "Bro. A Blokaas truck from Almere, 10 crates, doing exactly 80. Hans saves petrol. You can't miss it."`, noot: `Kevin: "Bro. A Nootmuskaat truck from Rotterdam, 10 crates, five for each brother. Take it and they'll blame each other for a week."`, zee: `Kevin: "Bro. Steven Zeegaal's truck, 10 crates of Zen Kruiden. His face is on the back. It looks at you."` }[T.id];
        e.jobs.push({ kind: 'kaping', f: T.id, truck: T.name, crates: T.crates, fence: T.fence * M, reward: 0, n: e.jobs.length, done: false, title: `Kaping: ${T.gang} truck on the A10`, desc: `${say} Ram it until the driver gives up, load up behind it on the vluchtstrook, and get off the A10 through any afrit. ${T.clock} s after the first hit the police join in: stop next to one and you are nicked, crates and all.${esc} Counts as today's delivery run.` }); } }
    e.event = null;
    if (r() < 0.35) { const ev = rp(EVENTS), bl = rp(BLENDS.filter(blendOpen)); e.event = { id: ev.id, text: ev.text(bl), vol: ev.vol, pay: ev.pay, only: ev.only, blend: ev.pay ? bl.id : null }; }
  }
  function finishJob(j, el) {
    j.done = true; if (j.reward) deps.addMoney(j.reward, el, 'buit'); addRep(60);
    if (j.kind === 'debt') { const e = ensure(), nm = j.who || CLIENTS.find((c) => c.id === j.level)?.name; e.owed = e.owed.filter((o) => o.name !== nm); } // the whole tab
    if (deps.toast) deps.toast('JOB DONE', `${j.title}${j.reward ? `: +${fmt(j.reward)}` : ''}.`, 3);
    if (deps.save) deps.save();
  }
  function raidDone(raid) {
    const e = ensure();
    if (deps.onRaid) deps.onRaid(raid); earned('raid', raid.pay); // the raid day's summary shows it (gameplay audit G3)
    addRep(raid.grade === 'S' ? 250 : 100);
    if (raid.remix && !HAAG_JOINTS.includes(raid.id)) { const rf = NOSH_JOINTS.includes(raid.id) ? 'noshgey' : ABD_JOINTS.includes(raid.id) ? 'abdavissies' : PARA_JOINTS.includes(raid.id) ? 'paravim' : 'lampas'; e.heat[rf] = clamp((e.heat[rf] || 0) + (rf === 'lampas' ? 5 : -15), 0, 100); } // a show of force cools a rival
    answerRaid(raid.id);
    if (e.bombed && e.bombed[raid.id]) { delete e.bombed[raid.id]; if (deps.toast) deps.toast('REVIEWS FIXED', `After tonight, ${jointName(raid.id)} trends for the right reasons again: full pay.`, 3.5); }
    if (e.retaken[raid.id]) { const late = e.retaken[raid.id].late; if (!late) e.wonBack = (e.wonBack | 0) + 1; delete e.retaken[raid.id]; e.control[raid.id] = 60; if (!late) { (e.safe = e.safe || {})[raid.id] = e.day + CALM + 1; delete e.pause[raid.id]; e.trust[raid.id] = Math.max(50, trustOf(raid.id)); } /* it buys again the same night (playtest 2027-01-02) */ e.heat.lampas = clamp(e.heat.lampas - 30, 0, 100); if (deps.toast) deps.toast('TAKEN BACK', `${CLIENTS.find((c) => c.id === raid.id).name} is yours again.${late ? ' The Pand opens again.' : ' Lampas heat -30, and they take nothing for a week.'}`, 4); addRep(150); } // late: a Pand bezet after the finale (js/tegenzet.js)
    for (const j of e.jobs || []) if (!j.done && (j.kind === 'stash' || j.kind === 'debt') && j.level === raid.id && raid.remix) finishJob(j); }
  // (design 2) the kaping's end (js/kaping.js result): the job is spent either way; crates are +100 rep and +10 heat, a truck that got away +5
  function kapingDone(n, day, k) {
    const e = ensure(), j = e.day === day ? (e.jobs || [])[n] : null; if (j && j.kind === 'kaping') { j.done = true; j.run = null; }
    if (!k || !k.spawned) { if (deps.save) deps.save(); return; }
    const f = k.f || 'lampas'; if (f === 'veiling' || f === 'bank' || f === 'museum') { if (k.crates && !k.seized) addRep(50); } /* a truck for De Grote Kraak: florists hold no heat, and a bank sends a letter */ else if (isKroon(f)) { if (k.crates && !k.seized) { addRep(100); if (deps.onKaping) deps.onKaping(k); } } /* a challenger holds no heat, the season does (js/kroon.js) */ else if (k.crates && !k.seized) { addRep(100); e.heat[f] = clamp((e.heat[f] || 0) + 10, 0, 100); } else if (k.gone) e.heat[f] = clamp((e.heat[f] || 0) + 5, 0, 100);
    if (e.day === day) work('kaping'); if (deps.save) deps.save();
  }
  const scouting = () => (ensure().jobs || []).some((j) => j.kind === 'scout' && !j.done); // the Lampas wait for him on the A10 today (js/rit.js)
  function driveDone(arrived) {
    const e = ensure();
    for (const j of e.jobs || []) {
      if (j.done || !arrived) continue;
      if (j.kind === 'scout') finishJob(j);
      if (j.kind === 'machine' && e.machines[j.machine] > 0) { e.machines[j.machine]--; if (!e.machines[j.machine]) delete e.machines[j.machine]; e.heat.lampas = clamp(e.heat.lampas + 10, 0, 100); finishJob(j); }
    }
  }
  const jobFor = (level) => (ensure().jobs || []).find((j) => !j.done && j.level === level);
  function doJob(n, el) {
    const e = ensure(), j = (e.jobs || [])[n]; if (!j || j.done) return null;
    if (j.kind === 'kaping') { if (today().plan === 'raid') return 'Today is a raid day: the van is out. The next tip comes another day.'; if (!canDrive()) return "Today's delivery run is done, and a kaping takes the van for the day. Another day."; return deps.kaping ? deps.kaping(j, el) : null; } // (design 2) Rij uit: a trip, js/kaping.js on the ring
    if (j.kind === 'spoed' && deps.spoed) { if (j.run) return null; return deps.spoed(j, el); } // a real delivery: load the van, drive, unload (js/spoed.js)
    if (j.kind === 'spoed') {
      const cur = blendOf(j.blend); if (cur.kg < j.kg) return `You need ${j.kg} kg ${BLENDS.find((x) => x.id === j.blend).name} in stock (you have ${Math.floor(cur.kg)}).`;
      if (today().plan === 'raid') return 'Today is a raid day. Deliver it tomorrow.';
      cur.kg -= j.kg; if (cur.kg <= 0) delete e.blends[j.blend]; else e.blends[j.blend] = cur; if (deps.onKg) deps.onKg(j.kg);
      work('levering'); finishJob(j, el); return null;
    }
    if (j.kind === 'deal') {
      const cost = Math.round(price(j.ing, 'std') * (1 - j.off)) * j.kg;
      if (space() < j.kg) return 'Not enough room in the warehouse.';
      if (state.money < cost) return `Not enough Wilders (${fmt(cost)}).`;
      e.stock[key(j.ing, 'std')] = stockOf(j.ing, 'std') + j.kg; deps.addMoney(-cost, el); j.done = true; work('deal'); if (deps.save) deps.save(); return null; // fetching the driver's kilos is a Klusbord job too: it counts as the day's work (playtest 2026-11-28: Shooki and the rest-day toast both promise that)
    }
    return null;
  }
  // spoed deliveries (js/spoed.js): the bags leave the shelf when they are packed, and the customer pays at the door
  function spoedTake(j) {
    const cur = blendOf(j.blend), B = BLENDS.find((x) => x.id === j.blend);
    if (cur.kg < j.kg) return `You need ${j.kg} kg ${B ? B.name : j.blend} in stock (you have ${Math.floor(cur.kg)}).`;
    if (today().plan === 'raid') return 'Today is a raid day. Deliver it tomorrow.';
    const q = cur.q; cur.kg -= j.kg; if (cur.kg <= 0.001) delete ensure().blends[j.blend]; else ensure().blends[j.blend] = cur; if (deps.onKg) deps.onKg(j.kg);
    { const t = today(), fresh = !t.plan; t.plan = 'werk'; t.spoedOn = true; if (fresh && deps.onPlan) deps.onPlan(); } // taking it makes today a work day (no raid), but "Klusbord delivery ✓" waits for the delivery (playtest 2026-12-10 B5)
    if (deps.save) deps.save(); return { q };
  }
  function spoedBack(blend, kg, q) { { const t = today(); if (t.spoedOn) { t.spoedOn = false; if (t.plan === 'werk' && !Object.keys(t.did).length) { t.plan = null; if (deps.onPlan) deps.onPlan(); } } } const e = ensure(), cur = e.blends[blend] || { kg: 0, q }; cur.q = cur.kg > 0 ? (cur.q * cur.kg + q * kg) / (cur.kg + kg) : q; cur.kg += kg; e.blends[blend] = cur; if (deps.onKg) deps.onKg(-kg); if (deps.save) deps.save(); }
  function spoedPaid(n, day, pay, rep, el, note) {
    const e = ensure(), j = e.day === day ? (e.jobs || [])[n] : null;
    if (j) { j.done = true; j.run = null; }
    if (e.day === day) { today().spoedOn = false; work('levering'); }
    if (pay) deps.addMoney(pay, el); addRep(rep); earned('sales', pay);
    if (deps.toast && note !== '') deps.toast('SPOED GELEVERD', note || `+${fmt(pay)}.`, 4.5);
    if (deps.save) deps.save();
  }
  function jobsHTML() {
    const e = ensure(); if (!e.jobs) rollDay();
    let h = `<div class="well" style="margin-bottom:8px"><b>Klusbord</b> · Market day <b>${e.day}</b> · New jobs every market day.<br><small>Raids start at the joint's own door: set the route on the PC map (Wijs de weg) and drive there yourself. Owned joints offer tonight's remix at the door. Order and deal jobs are done right here.</small></div>`;
    if (e.event) h += `<div class="well" style="margin-bottom:8px;background:#ffffe0"><b>TODAY:</b> ${e.event.text}.</div>`;
    const dc = deps.daily ? deps.daily() : null;
    if (dc) h += `<div class="well" style="margin-bottom:8px;background:#f0f0ff"><b>DAGELIJKSE UITDAGING · ${dc.date}</b>: ${dc.name}, ${dc.mod}. The same raid for everyone today, a new one tomorrow. Your best today: <b>${dc.best ? 'W ' + dc.best.toLocaleString('nl-NL') : '-'}</b>. <i>Start it from the van map.</i></div>`;
    h += '<table class="list"><tr><th>Job</th><th>Pays</th><th></th></tr>';
    for (const j of e.jobs) {
      const cost = j.kind === 'deal' ? Math.round(price(j.ing, 'std') * (1 - j.off)) * j.kg : 0;
      const act = j.done ? '<b style="color:#070">DONE</b>' : j.kind === 'kaping' ? (j.run ? `<i>${j.run}</i>` : `<button class="b95" data-job="${j.n}">Rij uit</button>`) : j.kind === 'spoed' && j.run ? `<i>${j.run}</i>` : j.kind === 'spoed' ? `<button class="b95" data-job="${j.n}">Deliver (${Math.floor(blendOf(j.blend).kg)}/${j.kg} kg)</button>` : j.kind === 'deal' ? `<button class="b95" data-job="${j.n}">Buy for ${fmt(cost)}</button>` : j.kind === 'scout' ? '<i>Van map: Drive to Oude Kaaswijk</i>' : j.kind === 'machine' ? `<i>${(e.machines[j.machine] || 0) > 0 ? 'In stock. ' : 'Buy one on Kaasplaats, then '}drive to Oude Kaaswijk</i>` : '<i>Van map: remix raid</i>';
      h += `<tr><td><b>${j.title}</b><br><small>${j.desc}</small></td><td>${j.kind === 'kaping' ? `${j.crates} hot crates<br><small>${fmt(j.fence || 75 * M)} each</small>` : j.reward ? fmt(j.reward) : `save ${fmt(cost / (1 - j.off) * j.off)}`}</td><td>${act}</td></tr>`;
    }
    h += '</table>';
    return h;
  }
  function jobsBind(body, rerender) {
    body.querySelectorAll('[data-job]').forEach((b) => b.onclick = () => { const m = doJob(+b.dataset.job, b); if (m && deps.toast) deps.toast('KLUSBORD', m, 2.5); rerender(); });
  }
  // a haggling client: discount (80%, +trust), insist (full pay or nothing and -trust; the odds grow with trust, gameplay audit T6), cut them off (nothing, -trust, 2 days paused)
  const insistOdds = (id) => clamp(CREDIT.insist[0] + CREDIT.insist[1] * trustOf(id) / 100, 0, 0.95);
  function settle(cardIdx, choice, el) {
    const e = ensure(), c = e.cards[cardIdx]; if (!c) return null;
    e.cards.splice(cardIdx, 1);
    let msg;
    if (choice === 'discount') { const pay = Math.round(c.amount * 0.8); deps.addMoney(pay, el); addTrust(c.id, 8); msg = `${c.who} pays ${fmt(pay)} and calls you "brother".`; }
    else if (choice === 'insist') {
      if (Math.random() < insistOdds(c.id)) { deps.addMoney(c.amount, el); addTrust(c.id, -3); msg = `${c.who} grumbles and pays the full ${fmt(c.amount)}.`; }
      else { addTrust(c.id, -15); msg = `${c.who} brings out his cousins. No money today.`; }
    } else if (choice === 'repo' && (e.installed[c.id] || []).length) {
      const id = e.installed[c.id].pop(), m = MACHINES.find((x) => x.id === id);
      e.machines[id] = (e.machines[id] || 0) + 1; addTrust(c.id, -30); addControl(c.id, -5);
      msg = `You unbolt their ${m.name.toLowerCase()} and throw it in the Oofmobiel. ${c.who} shouts in three languages. Sell it to someone who pays.`;
    } else { addTrust(c.id, -20); e.pause[c.id] = 2; msg = `You cut off ${c.name}. They'll buy Lampas junk for two days.`; }
    if (deps.save) deps.save();
    return msg;
  }
  // Capacity against demand (lead designer P3, 2026-12-06): mixing is the bottleneck, so the report says so in one line
  // ("you mix 100 kg, clients want 410") and names the lever: more Naknikim, more spice, or a second blend on another night.
  // tomorrow's demand per blend: the clients and key accounts, Hakan's phone order and the walk-in regulars (an average day). They all buy
  // from the same shelves, so leaving any out said "You keep up" while they went home with nothing (review of #24). Willem buys from this too (T12).
  function wants() {
    const e = ensure(), want = {};
    for (const c of [...activeClients(), ...accounts()]) if (!e.pause[c.id] && !(c.acct && pressOn(c).poached)) { const b = buys(c); want[b] = (want[b] || 0) + orderKg(c); }
    if (e.phoneOrder) want.kip = (want.kip || 0) + e.phoneOrder.kg;
    if (deps.regularsKg) for (const [id, k] of Object.entries(deps.regularsKg() || {})) if (k > 0) want[id] = (want[id] || 0) + Math.round(k);
    if (deps.tenderKg) for (const [id, k] of Object.entries(deps.tenderKg() || {})) if (k > 0) want[id] = (want[id] || 0) + k; // tonight's tender kilos (js/contracten.js)
    return want;
  }
  function capacityHTML() {
    const e = ensure(), want = wants();
    const total = Object.values(want).reduce((a, k) => a + k, 0); if (!total) return '';
    const b = BLENDS.find((x) => x.id === e.order) || BLENDS[0], crew = mixers() || helpKg() ? dayKg() : 0, plan = mixPlan(crew), two = plan.length > 1;
    const spice = plan.reduce((a, [, kg]) => a + kg, 0), what = two ? andList(plan.map(([x, kg]) => `${kg} kg ${x.name}`)) : `${spice} kg ${b.name}`, names = andList(plan.map(([x]) => x.name)) || b.name, N = mixMax(), NW = ['', 'one', 'two', 'three', 'four'][N], more = N === 2 ? ' De Doseertoren on the Loods tab weighs off a third.' : N === 3 ? ' A Tweede Reuzenmenger on the Loods tab makes it four.' : '';
    const tonight = Math.max(0, spice), shelf = Object.keys(want).reduce((a, id) => a + Math.floor(blendOf(id).kg || 0), 0);
    // short per blend: kilos of Kip don't feed a Lams client, so "you keep up" on the total hid a blend nobody mixed (playtest 2026-12-09 B4)
    const left = Object.entries(want).map(([id, k]) => [id, k - Math.floor(blendOf(id).kg || 0) - ((plan.find(([x]) => x.id === id) || [])[1] || 0)]).filter(([, k]) => k > 0), short = left.reduce((a, [, k]) => a + k, 0);
    const off = left.filter(([id]) => !plan.some(([x]) => x.id === id)).map(([id]) => (BLENDS.find((x) => x.id === id) || { name: id }).name), offN = off.length, offS = off.join(', ').replace(/, ([^,]*)$/, ' and $1');
    const need = Object.entries(want).reduce((a, [id, k]) => a + Math.max(0, k - Math.floor(blendOf(id).kg || 0)), 0), rc = NAK_BY_RANK[rankI()], nx = RANKS[rankI() + 1], capped = rc !== undefined && regulars() + whNaknik() >= rc;
    const pct = (k) => Math.max(0, Math.min(100, Math.round(k / total * 100)));
    const lim = capped && nx ? `a ${RANKS[rankI()][1]} may have ${rc} Naknikim in all, Panden included: a ${nx[1]} may hire more (${Math.max(0, nx[0] - Math.round(e.rep))} rep to go)` : 'hire more at the Uitzendbureau, build mixers on the Loods tab, or hire at a Pand', thin = need > crew ? ` And the crew mixes ${crew} of the ${need} kg wanted a day: ${lim}.` : '';
    const why = !crew ? 'No Naknikim mixing: hire one at the Uitzendbureau.' : short <= 0 ? 'You keep up. Spare blend goes to the Groothandel in the Mengkamer.' : spice < crew && left.some(([id]) => plan.some(([x]) => x.id === id)) ? `Spice runs out first: your Naknikim could mix ${crew} kg, the shelves hold enough ${names} spice for ${spice} kg. Order on the Kruidenbeurs.` : offN && deps.foreman && deps.foreman() ? `The voorman can't fit ${offS} in tonight: he takes ${offN > 1 ? 'them' : 'it'} on another night.${thin}` : offN ? `${rankI() < MIX2_RANK ? `The Naknikim mix one blend a night and it isn't ${offS}: switch tonight's blend in the Mengkamer (spare keeps on the shelves), or mix two a night from ${RANKS[MIX2_RANK][1]}.` : plan.length >= N ? `${offS} ${offN > 1 ? "aren't" : "isn't"} in tonight's ${NW} blends: switch one in the Mengkamer.${more}` : N > 2 ? `${offS} ${offN > 1 ? "aren't" : "isn't"} in tonight's mix, and there is room for ${N - plan.length} more: + Add in the Mengkamer.` : `${offS} ${offN > 1 ? "aren't" : "isn't"} in tonight's mix: pick one with + Second in the Mengkamer.`}${thin}` : need > crew ? `Your Naknikim are the limit: ${lim}.` : 'The crew split is the limit: give the short blend a bigger share in the Mengkamer.';
    const per = Object.entries(want).map(([id, k]) => `${(BLENDS.find((x) => x.id === id) || { name: id }).name} ${k} kg`).join(' · ');
    return `<div class="well" style="margin-bottom:8px"><b>Capacity · tonight against tomorrow's orders</b><br>
      You mix <b>${what}</b> tonight${shelf ? ` and have <b>${shelf} kg</b> on the shelves` : ''}. Clients want <b>${total} kg</b> a day${Object.keys(want).length > 1 ? ` (${per}; ${two ? `the Naknikim mix ${['', 'one', 'two', 'three', 'four'][plan.length]} blends a night` : rankI() >= MIX2_RANK ? 'pick a second blend in the Mengkamer' : 'the Naknikim mix one blend a night'})` : ''}.
      <div style="height:10px;margin:5px 0 3px;background:#ddd;border:1px solid #888;display:flex"><i style="width:${pct(tonight)}%;background:#3a8a2a"></i><i style="width:${Math.min(pct(shelf), 100 - pct(tonight))}%;background:#9ac87a"></i></div>
      <small style="color:${short > 0 ? '#a00' : '#070'}">${short > 0 ? `<b>${short} kg short.</b> ` : ''}${why}</small></div>`;
  }
  // the Dagrapport was 4.7 tablet screens: last night's result on top, then tonight's capacity and plan; the per-client tables fold away and stay as the player left them (playtest 2026-12-10 U4)
  const repFold = {};
  function reportHTML() {
    const e = ensure(), cl = activeClients();
    let h = `<div class="well" style="margin-bottom:8px"><b>Dagrapport</b> · Market day <b>${e.day}</b> · Balance <b data-bal>${fmt(state.money)}</b><br><small>Every night the Naknikim mix, then each client takes its order from your blend stock and pays. Good quality and full orders build trust; missed orders send them back to the Lampas.</small></div>`;
    h += deps.reportTop ? deps.reportTop() : ''; // a Tegenzet move to answer (js/tegenzet.js): on top, like the dispute cards
    if (e.cards.length && deps.tip) deps.tip('dispute'); // three buttons and "59% they pay" with nothing saying what they do (playtest 2026-12-14 s1 #4)
    for (let i = 0; i < e.cards.length; i++) {
      const c = e.cards[i];
      h += `<div class="well" style="margin-bottom:8px;background:#fff0f0"><b>${c.who}, ${c.name}:</b><br><i>"${c.text}"</i><br>They owe you <b>${fmt(c.amount)}</b>.<br>
        <button class="b95" data-card="${i}:discount">Give 20% off</button>${(e.installed[c.id] || []).length ? ` <button class="b95" data-card="${i}:repo">Repo their ${MACHINES.find((m) => m.id === e.installed[c.id].at(-1)).name.toLowerCase()}</button>` : ''} <button class="b95" data-card="${i}:insist">Insist on full pay (${Math.round(insistOdds(c.id) * 100)}% they pay)</button> <button class="b95" data-card="${i}:cut">Cut off their supply</button></div>`;
    }
    const r = e.report;
    h += `<div class="well" style="margin-bottom:8px"><b>${r ? `Day ${r.day}` : 'No report yet'}</b>${r ? ` · ${tradeLine(r, true)}${r.missed ? ` · <span style="color:#a00">${r.missed} missed</span>` : ''}${r.short ? ` · <span style="color:#b06000">${r.short} short by ${r.shortKg} kg</span>` : ''}${r.raid ? ` · ${capFirst(raidLine(r, true))}` : ''}${r.lost > 0 ? ` · <span style="color:#a00">rivals cost ${fmt(r.lost)}</span>` : ''}${r.courier ? `<br><span style="color:#a00">${capFirst(courierLine(r))}.</span>` : ''}${r.visit ? `<br><span style="color:#070">${visitLine(r)}.</span>` : ''}${r.heist ? `<br><span style="color:#000080">${r.heist}.</span>` : ''}${r.wacht ? `<br><span style="color:#1a6aa8"><b>Buurtwacht</b>: ${r.wacht.join(', ')}.</span>` : ''}` : ''}`;
    h += r && r.rows.length ? `<details data-fold="rows"${repFold.rows ? ' open' : ''}><summary><small>Who paid, client by client (${r.rows.length})</small></summary><table class="list" style="margin-top:4px"><tr><th>Client</th><th>Order</th><th>Delivered</th><th>Paid</th><th></th></tr>` + r.rows.map((x) => `<tr><td>${x.name}</td><td>${x.want || ''}</td><td>${x.kg ? `${x.kg} kg ${stars(Math.round(x.q))}` : '-'}</td><td>${x.pay ? fmt(x.pay) : '-'}</td><td><small>${x.note}</small></td></tr>`).join('') + '</table></details>' : '<br>End the day (a raid, or sleep after a work day) to see who pays.';
    if (r && Array.isArray(r.bills)) h += r.bills.map((x) => `<br><small${x.bad ? ' style="color:#a00"' : ''}>${x.t}</small>`).join(''); // this morning's Maandag bill or a collected open bill (js/bills.js note, playtest 2026-12-10 B3)
    h += '</div>';
    h += deps.reportExtra ? deps.reportExtra() : ''; // the open or signed tender (js/contracten.js)
    h += capacityHTML();
    h += planHTML();
    h += `<div class="well" style="margin-bottom:8px">${e.turfNews.length ? `<b style="color:#a00">YOUR RIVALS STRUCK BACK:</b> ${e.turfNews.join(' ')}<br>` : ''}${turfHTML(false)}</div>`;
    if (e.event) h += `<div class="well" style="margin-bottom:8px;background:#ffffe0"><b>TODAY:</b> ${e.event.text}.</div>`;
    h += `<details data-fold="clients"${repFold.clients ? ' open' : ''}><summary><b>Clients</b> <small>· what each wants daily, pays and how much they trust you (${cl.length + accounts().length})</small></summary>`;
    h += '<table class="list"><tr><th>Client</th><th>Wants daily</th><th>Min. quality</th><th>Pays now <small>(per grade)</small></th><th>Trust</th></tr>';
    for (const c of [...cl, ...accounts()]) { // the key accounts too: they are most of the trade in Acts 2-3 (gameplay audit T4)
      const t = trustOf(c.id);
      h += `<tr><td><b>${c.name}</b>${c.acct ? ` <small style="color:#555">key account, ${DISTRICT_NAME[c.group]}</small>` : ''}<br><small>${c.who} · ${{ loyal: 'loyal, never complains', haggler: 'haggles', late: 'pays late', picky: 'picky about quality' }[c.kind]}${QUALITY_NOTE[c.kind] ? `, ${QUALITY_NOTE[c.kind]}` : ''}</small>${c.acct && (pressOn(c).poached || pressOn(c).note) ? `<br><small style="color:#a00">${pressOn(c).note}</small>` : ''}${c.kind === 'late' ? `<br><button class="b95" data-terms="${c.id}">${e.terms[c.id] === 'cash' ? `Terms: cash, ${Math.round((1 - CREDIT.cash) * 100)}% off` : 'Terms: on credit'}</button> <small>${e.terms[c.id] === 'cash' ? 'safe' : `risk they don't pay: ${Math.round(creditRisk(c, e.owed.filter((o) => o.name === c.name && !o.bad).length + 1) * 100)}%`}</small>` : ''}</td><td>${orderKg(c)} kg ${BLENDS.find((x) => x.id === blendFor(c)).name}${machineVol(c.id) > 1 ? ` <small>(machines +${Math.round((machineVol(c.id) - 1) * 100)}%)</small>` : ''}${c.acct ? ` <small>(trust x${ACCT_VOL(t).toFixed(2)})</small>` : ''}</td><td>${stars(c.minQ)}</td><td>${fmt(clientPrice(blendFor(c), Math.max(1, blendOf(blendFor(c)).q || 3), c.id))}/kg<br><small>${gradesOpen().map((g) => `${stars(g.stars)} ${fmt(clientPrice(blendFor(c), g.stars, c.id))}`).join(' · ')}</small></td><td>${e.pause[c.id] ? '<span style="color:#a00">with the Lampas</span>' : `<span style="color:${t < 35 ? '#a00' : t > 70 ? '#070' : '#000'}">${t}</span>`}</td></tr>`;
    }
    h += '</table></details>';
    { const js = deps.joints ? deps.joints() : [], won = accounts(), next = Object.keys(DISTRICT_NAME).map((g) => { const n = js.filter((id) => KEY_ACCOUNTS.some((a) => a.group === g && a.ids.includes(id))).length, a = KEY_ACCOUNTS.find((x) => x.group === g && !won.includes(x)); return n && a ? `<b>${a.name}</b> (${BLENDS.find((x) => x.id === a.blend).name}, ${a.kg} kg, ${stars(a.minQ)}) at ${a.need} joints in ${DISTRICT_NAME[g]}, you hold ${n}` : null; }).filter(Boolean);
      if (next.length) h += `<p><small>Next key account${next.length > 1 ? 's' : ''}: ${next.join(' · ')}. Trust sets how much a key account orders.</small></p>`; }
    if (e.owed.length) h += `<p>Owed to you: ${e.owed.map((o) => `${o.name} ${fmt(o.amount)} (${o.bad ? `<b style="color:#a00">defaulted</b>, written off in ${o.days} day${o.days > 1 ? 's' : ''}: collect it on the Klusbord` : `in ${o.days} day${o.days > 1 ? 's' : ''}`})`).join(', ')}</p>`;
    h += `<p><small>Take more joints to win more clients. ${cl.length < CLIENTS.length ? 'Each Kipkruidenkwartier territory you own becomes a client.' : ''}</small></p>`;
    return h;
  }
  function planBind(body, rerender) {
    body.querySelectorAll('[data-endday]').forEach((b) => b.onclick = () => { if (deps.endDay) deps.endDay(); else endDay(); if (rerender) rerender(); });
    body.querySelectorAll('[data-visit]').forEach((b) => b.onclick = () => { const sel = body.querySelector('[data-visitid]'); if (sel && pickVisit(sel.value, b.dataset.visit) && rerender) rerender(); });
  }
  function reportBind(body, rerender) {
    planBind(body, rerender);
    body.querySelectorAll('details[data-fold]').forEach((d) => d.ontoggle = () => { repFold[d.dataset.fold] = d.open; });
    body.querySelectorAll('[data-tribute]').forEach((b) => b.onclick = () => { const m = tribute(b, b.dataset.tribute); if (deps.toast) deps.toast('TRIBUTE', m || 'Paid. They calm down a little (heat -30).', 3); if (rerender) rerender(); });
    const tb = body.querySelector('#tribute'); if (tb) tb.onclick = () => { const m = tribute(tb); if (deps.toast) deps.toast('TRIBUTE', m || 'The Lampas count the money and back off. For now.', 3); rerender(); };
    body.querySelectorAll('[data-fee]').forEach((b) => b.onclick = () => { const m = payFee(b); if (deps.toast) deps.toast('HARBOUR FEE', m || 'Paid. The Abdavissies wave your trucks through again.', 3); if (rerender) rerender(); });
    body.querySelectorAll('[data-terms]').forEach((b) => b.onclick = () => { const e = ensure(), id = b.dataset.terms; if (e.terms[id] === 'cash') delete e.terms[id]; else e.terms[id] = 'cash'; if (deps.save) deps.save(); if (rerender) rerender(); });
    body.querySelectorAll('[data-card]').forEach((b) => b.onclick = () => { const [i, ch] = b.dataset.card.split(':'); const m = settle(+i, ch, b); if (m && deps.toast) deps.toast('DEAL', m, 3); rerender(); });
    if (deps.reportTopBind) deps.reportTopBind(body, rerender);
  }
  const wholesalePrice = (id) => { const b = BLENDS.find((x) => x.id === id); return Math.round(b.value * (0.3 + 0.08 * blendOf(id).q) * 10) / 10; };
  function sellBlend(id, kg, el) {
    const e = ensure(), cur = blendOf(id);
    kg = Math.min(kg, cur.kg, e.wholesaleLeft);
    if (kg <= 0) return { ok: false, why: cur.kg <= 0 ? 'Nothing in stock.' : 'The Groothandel has bought enough for today.' };
    const pay = Math.round(wholesalePrice(id) * kg);
    cur.kg -= kg; e.wholesaleLeft -= kg; if (cur.kg <= 0) delete e.blends[id]; else e.blends[id] = cur; if (deps.onKg) deps.onKg(kg); // the Kaasland Top 10 counts kilos sold (js/top10.js)
    deps.addMoney(pay, el, 'handel'); earned('sales', pay); addRep(pay / REP_TRADE / salesDim()); if (deps.save) deps.save(); // the Groothandel gives rep too, at half the client rate (T3 S: spare kilos in stretch 2 had no buyer that counted)
    return { ok: true, kg, pay };
  }
  // ---- warehouses (home + bought ones). A Pand in a territory Eddy doesn't hold (the Lampas retook it, or New Game+ gave it back
  // to its faction) is shut until he wins it back: no mixing, shelves or machine slot, and no rent or wages (js/bills.js). Paused, not
  // shared with the rival: the same rule as a retaken joint, and the Pand's Naknikim keep their places for the day he returns (pt14 s3 E8)
  const whHeld = (id) => ownedClients().some((c) => c.id === id) && !ensure().retaken[id];
  const whOpen = () => WAREHOUSES.filter((w) => ensure().wh[w.id] && whHeld(w.id));
  const whShut = () => WAREHOUSES.filter((w) => ensure().wh[w.id] && !whHeld(w.id));
  const cap = () => STOCK_CAP + (boost().cap || 0) + whOpen().reduce((a, w) => a + w.kg, 0);
  const mcap = () => MACHINE_CAP + whOpen().length;
  const mixers = () => Math.max(0, (state.naknik || 0) - (deps.away ? deps.away() : 0)) + whOpen().reduce((a, w) => a + ensure().wh[w.id].naknik - (ensure().wh[w.id].guard ? 1 : 0), 0);
  // the home crew as people (js/crew.js): Tempo sets each one's kilos, a napper does half. Eddy's own help at the line adds a few kilos.
  const homeCrew = () => (deps.homeCrew ? deps.homeCrew() : Array.from({ length: Math.max(0, (state.naknik || 0) - (deps.away ? deps.away() : 0)) }, () => ({ tempo: 3, skill: 3 })));
  const helpKg = () => (deps.helpKg ? deps.helpKg() : 0);
  // the home mixer takes one Naknik (the quickest awake one runs its batch, gameplay audit T1), a Kruidenbaron's Reuzenmenger two (loods.js REUZEN_TWO_RANK); a Pand has no machines: PER_NAKNIK each there
  const dayKg = () => { const f = homeCrew().map((m) => (0.7 + 0.1 * (m.tempo || 3)) * (m.nap ? 0.5 : 1)), extra = Math.max(0, (boost().batch || 0) - PER_NAKNIK) * [...f].sort((a, b) => b - a).slice(0, boost().batchN || 1).reduce((a, x) => a + x, 0); return Math.round((f.reduce((a, x) => a + x, 0) * PER_NAKNIK + extra) * (boost().mix || 1)) + whOpen().reduce((a, w) => a + ensure().wh[w.id].naknik - (ensure().wh[w.id].guard ? 1 : 0), 0) * PER_NAKNIK + helpKg(); };
  // storage is counted in pallet places: one place holds PLACE_KG of vaten or bags (Tristan 2026-11-23)
  const places = () => Math.round(cap() / PLACE_KG), placesUsed = () => Math.ceil(stockTotal() / PLACE_KG - 0.001);
  const guarded = () => whOpen().some((w) => ensure().wh[w.id].guard);
  function buyWarehouse(id, el) {
    const e = ensure(), w = WAREHOUSES.find((x) => x.id === id);
    if (e.wh[id]) return 'You already own it.';
    if (!ownedClients().some((c) => c.id === id) || e.retaken[id]) return 'You need to hold that territory first.';
    if (state.money < w.cost) return `Not enough Wilders (${fmt(w.cost)}).`;
    deps.addMoney(-w.cost, el, 'loods'); e.wh[id] = { naknik: 0, guard: false }; addControl(id, 10); if (deps.save) deps.save(); return null;
  }
  const regulars = () => (state.naknik || 0) - (deps.temps ? deps.temps() : 0); // temps don't count against the rank's cap (js/contracten.js)
  const whNaknik = () => Object.values(ensure().wh || {}).reduce((a, h) => a + (h.naknik || 0), 0);
  function hireAt(id, el) {
    const e = ensure(), w = WAREHOUSES.find((x) => x.id === id), h = e.wh[id];
    if (!h) return null; if (h.naknik >= w.slots) return 'No more room there.';
    const rk = rank(), rc = NAK_BY_RANK[rk.i]; if (rc !== undefined && regulars() + whNaknik() >= rc) return `The agency wants a bigger name first: a ${rk.name} gets ${rc} Naknik${rc > 1 ? 'im' : ''} in all, here and at home. ${RANKS[rk.i + 1][1]} gets more.`;
    if (state.money < WH_NAKNIK_COST) return `Not enough Wilders (${fmt(WH_NAKNIK_COST)}).`;
    deps.addMoney(-WH_NAKNIK_COST, el, 'personeel'); h.naknik++; if (deps.save) deps.save(); return null;
  }
  function propertyHTML() {
    const e = ensure();
    // the kilos are dayKg(), as in the Mengkamer: Tempo, nappers and the Reuzenmenger, not a flat PER_NAKNIK each (playtest 2026-12-10 T6)
    let h = `<div class="well" style="margin-top:8px"><b>Panden · ${state.district1 ? "Eddy's" : "Eddy & Zn"} property</b><br>Home warehouse: <b>${STOCK_CAP + (boost().cap || 0)} kg</b>, ${MACHINE_CAP} machines, ${state.naknik || 0} Naknik(im). Total now: <b>${cap()} kg</b>, ${mcap()} machines, <b>${mixers()}</b> Naknikim mixing (${dayKg()} kg a night).<br><small>Buy a warehouse in a territory you hold for more space, a machine slot and two more Naknikim. A Naknik on guard duty stops mixing but cuts what a Lampas warehouse raid steals from 30% to 10%. If you lose that territory (a Lampas retake, or New Game+), its warehouse shuts until you win it back.</small></div>`;
    h += '<table class="list" style="margin-top:6px"><tr><th>Warehouse</th><th>Adds</th><th>Naknikim</th><th></th></tr>';
    for (const w of WAREHOUSES) {
      const own = e.wh[w.id], held = whHeld(w.id);
      h += `<tr><td><b>${w.name}</b><br><small>${w.desc}</small></td><td>+${w.kg} kg, +1 machine, ${w.slots} Naknik places</td>`;
      if (!own) h += `<td>-</td><td>${held ? `<button class="b95" data-wh="buy:${w.id}">Buy (${fmt(w.cost)})</button>` : `<small>${e.retaken[w.id] ? 'Retake the territory first' : 'Take the territory first'}</small>`}</td></tr>`;
      else h += `<td>${own.naknik} / ${w.slots}${own.guard ? ' (1 on guard)' : ''}${held ? '' : `<br><b style="color:#a00">Shut: Lampas territory.</b> <small>No mixing, rent or wages until you ${e.retaken[w.id] ? 'retake' : 'take'} it${own.naknik ? `; the ${own.naknik} wait` : ''}</small>`}</td><td>${own.naknik < w.slots ? `<button class="b95" data-wh="hire:${w.id}">Hire (${fmt(WH_NAKNIK_COST)})</button> ` : ''}${own.naknik ? `<button class="b95" data-wh="guard:${w.id}">${own.guard ? 'Back to mixing' : 'Put one on guard'}</button>` : ''}</td></tr>`;
    }
    return h + '</table>';
  }
  function propertyBind(body, rerender) {
    body.querySelectorAll('[data-wh]').forEach((b) => b.onclick = () => {
      const [act, id] = b.dataset.wh.split(':'), e = ensure(); let m = null;
      if (act === 'buy') m = buyWarehouse(id, b); else if (act === 'hire') m = hireAt(id, b); else if (e.wh[id]) { e.wh[id].guard = !e.wh[id].guard; if (deps.save) deps.save(); }
      if (m && deps.toast) deps.toast('PANDEN', m, 2.5); else if (act === 'buy' && deps.toast) deps.toast('NEW WAREHOUSE', `${WAREHOUSES.find((w) => w.id === id).name} is yours. Hire Naknikim there.`, 3);
      rerender();
    });
  }
  const space = () => cap() - stockTotal();
  function stockIn(id, gradeId, kg, crew) { // a pallet racked by the heftruck (js/loods.js); racked by a Naknik (crew) it doesn't use up Eddy's day
    if (space() < kg) return false; const e = ensure(); e.stock[key(id, gradeId)] = +(stockOf(id, gradeId) + kg).toFixed(2); if (!crew) work('loods'); if (deps.save) deps.save(); return true;
  }

  function buy(id, gradeId, kg, el, express = ensure().express) { // an order: paid now, delivered in 2 days (express 1)
    const e = ensure(), g = INGREDIENTS.find((x) => x.id === id);
    if (express && !featOpen('express', state)) express = false;
    if (gradeLock(gradeId)) return { ok: false, why: gradeLock(gradeId) };
    if (!ingOpen(g, state)) return { ok: false, why: g.gate === 'blokaasRecept' ? 'Nobody you know sells this yet.' : g.gate === 'paravim' && !state.paravim ? 'Only the Paravim bring this, and they do not trade with you yet.' : 'None of your recipes use this yet.' };
    kg = Math.min(kg, orderRoom(), g.supply ? e.supply[id] : Infinity);
    if (kg <= 0) { if (orderRoom() > 0 && deps.onBuy) deps.onBuy(id, 999); return { ok: false, why: orderRoom() <= 0 ? (inboundKg() ? 'The warehouse is full once the orders on their way arrive.' : 'The warehouse is full.') : g.id === 'fenegriek' ? 'Sold out for today: the Blokaas only pack so much.' : 'Sold out for today.' }; }
    const cost = expressCost(price(id, gradeId) * kg, express);
    if (state.money < cost) return { ok: false, why: `Not enough Wilders (${fmt(cost)}).` };
    if (blocked()) lost(cost - cost / PRESSURE.block.cost);
    const day = order(id, gradeId, kg, express);
    if (g.supply) e.supply[id] -= kg;
    deps.addMoney(-cost, el);
    if (deps.onBuy) deps.onBuy(id, kg); // js/blokaas.js: Hans and Conny moan about big fenegriek orders
    if (deps.save) deps.save();
    return { ok: true, kg, cost, day };
  }
  function sell(id, gradeId, kg, el) { // sell stock back at 70% of today's price
    const e = ensure(); kg = Math.min(kg, stockOf(id, gradeId));
    if (kg <= 0) return { ok: false };
    const pay = Math.round(price(id, gradeId, true) * 0.7 * kg);
    e.stock[key(id, gradeId)] -= kg; if (!e.stock[key(id, gradeId)]) delete e.stock[key(id, gradeId)];
    deps.addMoney(pay, el, 'handel'); if (deps.save) deps.save();
    return { ok: true, kg, pay };
  }
  function unpackCrates(el) { // Lampas loot crates become Lampas-grade stock (a random open-market spice each)
    const e = ensure(); let n = 0;
    while (state.loot > 0 && space() >= CRATE_KG) {
      const g = pick(INGREDIENTS.filter((x) => !x.supply && ingOpen(x, state)));
      e.stock[key(g.id, 'lampas')] = stockOf(g.id, 'lampas') + CRATE_KG; state.loot--; n++;
    }
    if (n && deps.save) deps.save();
    return n;
  }

  // ---- Kaasdows window
  const spark = (h) => {
    const w = 64, ht = 18, lo = 0.5, hi = 2, step = w / Math.max(1, HISTORY - 1);
    const pts = h.map((m, i) => `${(i * step).toFixed(1)},${(ht - (clamp(m, lo, hi) - lo) / (hi - lo) * ht).toFixed(1)}`).join(' ');
    const up = h.length > 1 && h.at(-1) > h.at(-2);
    return `<svg width="${w}" height="${ht}" viewBox="0 0 ${w} ${ht}" style="vertical-align:middle"><line x1="0" x2="${w}" y1="${(ht - (1 - lo) / (hi - lo) * ht).toFixed(1)}" y2="${(ht - (1 - lo) / (hi - lo) * ht).toFixed(1)}" stroke="#bbb" stroke-dasharray="2 2"/><polyline points="${pts}" fill="none" stroke="${up ? '#b00000' : '#007000'}" stroke-width="1.5"/></svg>`;
  };
  const stars = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);
  let qty = MOQ;
  // buy to the recipe (gameplay audit G8): the plain Buy buttons let day 5 end with 340 kg komijn against 20 kg paprika. Tonight's blend
  // (the Mengkamer order) in its parts per 10 kg, counting the shelves and what is on its way; one click tops it up to the next 100 kg
  // of blend. Each line is at least the MOQ and at most the biggest order this rank may place, Standaard grade.
  const RECIPE_KG = 100;
  const onHand = (id) => have(id) + ensure().inbound.concat(dockIn()).filter((o) => o.id === id).reduce((a, o) => a + o.kg, 0);
  function recipePlan(fill, bid = null) { // fill: spice for a night of the crew's share of this blend (or a day of its orders, if more) in one tap, not 100 kg a tap (playtest 2026-12-10 T5)
    const e = ensure(), b = BLENDS.find((x) => x.id === (bid || e.order) && blendOpen(x)) || BLENDS[0], mix = Object.entries(b.mix);
    const can = (f) => Math.min(...mix.map(([id, w]) => Math.floor(f(id) * 10 / w)));
    const shelf = can(have), all = can(onHand), step = (Math.floor(all / RECIPE_KG) + 1) * RECIPE_KG, crew = split() === BY_ORDERS && order2() ? (mixPlan(dayKg(), { free: true }).find(([x]) => x === b) || [0, 0])[1] : b.id === e.order ? (order2() ? Math.round(dayKg() * split()) : dayKg()) : 0, day = Math.ceil(Math.max(wants()[b.id] || 0, crew) / RECIPE_KG) * RECIPE_KG, target = fill ? Math.max(step, day) : step, top = Math.max(...BUY_STEPS.map(([q]) => q).filter((q) => !qtyLock(q)));
    // fill (playtest 2026-12-11 T2): one night counting the truck's load bought nothing while the shelf ran dry. Today's order lands on day `land`;
    // walk each spice night by night until then (the shelf, plus each truck on the day it comes, a day later per storm or snow day in the forecast), then buy 2 nights from that day on
    const late = (d) => { for (let k = 0; k < 7 && deps.truckLate && deps.truckLate(d); k++) d++; return d; }, lead = e.express && featOpen('express', state) ? 1 : ORDER_DAYS, land = late(e.day + lead), per = fill ? Math.max(wants()[b.id] || 0, crew) : 0;
    const short = (id, w) => { const u = per * w / 10, inb = e.inbound.filter((o) => o.id === id); let s = have(id) + dockIn().filter((o) => o.id === id).reduce((a, o) => a + o.kg, 0); for (let k = e.day; k < land; k++) s = Math.max(0, s + inb.filter((o) => late(o.day) === k).reduce((a, o) => a + o.kg, 0) - u); return 2 * u - s - inb.filter((o) => late(o.day) >= land).reduce((a, o) => a + o.kg, 0); };
    const lines = mix.map(([id, w]) => [id, fill ? short(id, w) : target * w / 10 - onHand(id)]).filter(([, s]) => s > 0).map(([id, s]) => [id, Math.min(top, Math.max(MOQ, Math.ceil(s / 10) * 10))]);
    const cost = lines.reduce((a, [id, kg]) => a + expressCost(price(id, 'std') * kg, e.express && featOpen('express', state)), 0);
    const after = can((id) => onHand(id) + lines.filter(([x]) => x === id).reduce((a, [, kg]) => a + kg, 0));
    return { b, shelf, all, target, after, lines, cost, kg: lines.reduce((a, [, kg]) => a + kg, 0), day, step, crew, per, land };
  }
  // the order the Kruidenbeurs puts first, in green: Fill up, unless the small order (at least the MOQ of each spice) covers those nights
  // too, or he can't pay or store it. need: something has to be ordered now
  function orderPlan() {
    const s1 = recipePlan(), f = recipePlan(true), has1 = (id) => (s1.lines.find(([x]) => x === id) || [0, 0])[1], covers = f.lines.every(([id, kg]) => has1(id) >= kg), need = f.lines.length > 0;
    return need && !covers && state.money >= f.cost && f.kg <= orderRoom() ? { ...f, fill: true, covers, need } : { ...s1, fill: false, covers, need };
  }
  function buyRecipe(el, fill, bid = null) {
    const r = recipePlan(fill, bid), nm = (id) => INGREDIENTS.find((g) => g.id === id).name;
    if (!r.lines.length) return { ok: false, why: fill ? `Enough ${r.b.name} spice already: the shelf and the trucks cover every night up to day ${r.land + 1}.` : `Enough for ${r.target} kg ${r.b.name} already.` };
    if (r.kg > orderRoom()) return { ok: false, why: `No room: that is ${r.kg} kg and the warehouse has ${Math.max(0, orderRoom())} kg free once the orders on their way arrive.` };
    if (state.money < r.cost) return { ok: false, why: `Not enough Wilders (${fmt(r.cost)}).` };
    const done = []; let day = 0, why = '';
    for (const [id, kg] of r.lines) { const x = buy(id, 'std', kg, el); if (x.ok) { done.push(`${x.kg} kg ${nm(id)}`); day = x.day; } else why = x.why; } // all or nothing is checked above; a sold-out spice still says so
    return done.length ? { ok: true, why: `${done.join(', ')} ordered: enough for ${r.after} kg ${r.b.name}. The truck brings it on day ${day}.${why ? ' ' + why : ''}` } : { ok: false, why };
  }
  function html() {
    const e = ensure(), disc = deps.discount ? deps.discount() : 0, grs = gradesOpen(), exp = featOpen('express', state), trends = featOpen('trends', state) || has('prognose');
    if (!exp) e.express = false;
    const nIng = INGREDIENTS.filter((g) => ingOpen(g, state)).length;
    const rp = recipePlan(), nm = (id) => INGREDIENTS.find((g) => g.id === id).name;
    let h = `<div class="well" style="margin-bottom:8px"><b>Kruidenbeurs Kipkruidenkwartier</b> · Market day <b>${e.day}</b> · Balance <b data-bal>${fmt(state.money)}</b><br>
      Warehouse stock: <b>${Math.round(stockTotal())} / ${cap()} kg</b> · <span data-need>enough for <b>${rp.shelf} kg ${rp.b.name}</b>${rp.all > rp.shelf ? ` (${rp.all} kg with what is on its way)` : ''}</span>${disc > 0 ? ` · Home turf discount <b>${Math.round(disc * 100)}%</b>` : ''}${blocked() ? ` · <b style="color:#a00">Harbour blocked by the Abdavissies: +${Math.round((PRESSURE.block.cost - 1) * 100)}%</b> (Dagrapport)` : ''}<br>
      <small>${grs.length === 1 ? `Buy the ${nIng} spices your recipes need. Orders arrive on the morning <b>two days</b> later. More spices come with new recipes.` : `Prices move every market day. Orders arrive on the morning <b>two days</b> later${exp ? ` (express: tomorrow, +${Math.round(EXPRESS * 100)}%)` : ''}.${grs.some((g) => g.id === 'lampas') ? ' Lampas grade is cheap and diluted.' : ''}${grs.some((g) => g.id === 'bio') ? " Bio is the Noshgey Kariot's overpriced best." : ''} You only see the spices your recipes use.`}</small></div>`;
    if (trends && e.news.length) h += `<div class="well" style="margin-bottom:8px;background:#ffffe0"><b>KAASLAND SPICE NEWS</b><br>${e.news.map((n) => `· ${n.text} <b style="color:${n.f > 1 ? '#b00000' : '#007000'}">${n.f > 1 ? '▲' : '▼'} ${Math.round(Math.abs(n.f - 1) * 100)}%</b>`).join('<br>')}${featOpen('lampas', state) ? '<br><small>Lampas grade doesn\'t follow the news: the Lampas cut it with flour either way.</small>' : ''}</div>`;
    // Fill up comes first (playtest 2026-12-31 #2): "Buy for 83 kg more", once a day, left nights 6 to 8 with nothing to mix.
    // The small order's label names what it really buys: the MOQ per spice tops 100 kg of Kip Shoarma up to 250 (playtest 2026-12-09, section 4)
    const f = recipePlan(true), what = (r) => r.lines.map(([id, kg]) => `${kg} kg ${nm(id)}`).join(', '), W1 = (n) => `<span style="white-space:nowrap">${fmt(n)}</span>`, op = orderPlan(), big = op.fill;
    const fillBtn = op.need && !op.covers ? `<button class="b95${big ? ' go' : ''}" data-recipe="fill" title="Enough until this order lands, then 2 more nights">Fill up: ${rp.b.name} through day ${f.land + 1}</button> <small>${what(f)} · ${W1(f.cost)} · lands day ${f.land} · the crew mixes ${f.crew} kg of it a night, the clients want ${wants()[rp.b.id] || 0} kg a day</small>` : !op.need && f.per > 0 ? `<small><b>Filled up:</b> enough ${rp.b.name} spice through day ${f.land + 1}</small>` : '';
    const smallBtn = rp.lines.length ? `<button class="b95${op.need && !big ? ' go' : ''}" data-recipe="1" title="Standaard grade, at least ${MOQ} kg a spice">${fillBtn ? 'Small order:' : 'Fill up:'} ${rp.all ? `${rp.after - rp.all} kg more` : `${rp.after} kg`}${fillBtn ? '' : ` ${rp.b.name}`}</button> <small>${what(rp)} · ${W1(rp.cost)} · then enough for ${rp.after} kg</small>` : fillBtn ? '' : `<small>enough for ${rp.target} kg</small>`;
    h += `<div class="well" style="margin-bottom:8px">Tonight's blend: <b>${rp.b.name}</b> <small>(per 10 kg: ${Object.entries(rp.b.mix).map(([id, w]) => `${w} ${nm(id).toLowerCase()}`).join(', ')})</small><br>${(big || !op.need ? [fillBtn, smallBtn] : [smallBtn, fillBtn]).filter(Boolean).join('<br>')}${split() === BY_ORDERS ? chosen().slice(1).map((x) => { const f = recipePlan(true, x.id); return `<br>${x.name}: ${f.lines.length ? `<button class="b95" data-recipe="fill:${x.id}" title="Enough until this order lands, then 2 more nights">Fill up through day ${f.land + 1}</button> <small>${f.lines.map(([id, kg]) => `${kg} kg ${nm(id)}`).join(', ')} · ${W1(f.cost)}</small>` : '<small>enough spice for the coming nights</small>'}`; }).join('') : ''}</div>`;
    h += planHTML() + inboundHTML();
    if (deps.inkoopLine) { const l = deps.inkoopLine(); if (l) h += `<div class="well" style="margin-bottom:8px">${l}</div>`; }
    h += `<div style="margin-bottom:6px">Buy per click: ${BUY_STEPS.map(([q]) => q).filter((q) => !qtyLock(q)).map((q) => `<button class="b95" data-qty="${q}" ${q === qty ? 'style="font-weight:bold;border-style:inset"' : ''}>${q.toLocaleString('nl-NL')} kg</button>`).join(' ')}${exp ? ` · Delivery: <button class="b95" data-exp="0" ${!e.express ? 'style="font-weight:bold;border-style:inset"' : ''}>2 days</button> <button class="b95" data-exp="1" ${e.express ? 'style="font-weight:bold;border-style:inset"' : ''}>Express, tomorrow (+${Math.round(EXPRESS * 100)}%)</button>` : ''}</div>`;
    h += '<table class="list"><tr><th>Spice</th>' + grs.map((g) => `<th title="${g.note}">${grs.length > 1 ? `${g.name}<br><small>${stars(g.stars)}</small>` : 'Price'}</th>`).join('') + `${trends ? '<th>Trend</th>' : ''}<th>In stock</th></tr>`;
    for (const g of INGREDIENTS) {
      if (!ingOpen(g, state)) continue; // only the spices an open recipe uses (they come with the recipes)
      const left = g.supply ? e.supply[g.id] : null;
      h += `<tr><td><b>${g.name}</b><br><small>${g.from}${left !== null ? ` · ${left} kg left today` : ''}</small></td>`;
      for (const gr of grs) h += `<td>${fmt(price(g.id, gr.id) * (e.express ? 1 + EXPRESS : 1))}/kg<br><button class="b95" data-buy="${g.id}:${gr.id}" ${left === 0 ? 'disabled' : ''}>Buy</button></td>`;
      const inStock = GRADES.map((gr) => [gr, stockOf(g.id, gr.id)]).filter(([, kg]) => kg > 0);
      h += `${trends ? `<td>${spark(e.hist[g.id])}${has('prognose') ? ` <b title="Henk's forecast for tomorrow" style="color:${forecast(g.id) > 0 ? '#b00000' : '#007000'}">${forecast(g.id) > 0 ? '▲' : '▼'}</b>` : ''}</td>` : ''}<td>${inStock.map(([gr, kg]) => `${kg} kg${grs.length > 1 || gr.id !== 'std' ? ` ${gr.name}` : ''} <button class="b95" data-sellst="${g.id}:${gr.id}" title="Sell 50 kg back at 70% of today's price">Sell 50 back (70%)</button>`).join('<br>') || '-'}</td></tr>`;
    }
    h += '</table>';
    if (state.loot && featOpen('lampas', state)) h += `<p><button class="b95" id="unpack">Unpack ${state.loot} Lampas crate(s) into stock (${CRATE_KG} kg Lampas grade each)</button> <small>or sell them on Kaasplaats</small></p>`;
    h += '<p><small>Your Naknikim mix blends from this stock every night. Pick the blend in the <b>Mengkamer</b>.</small></p>';
    return h;
  }
  function bind(body, rerender) {
    if (qtyLock(qty) || !BUY_STEPS.some(([k]) => k === qty)) qty = MOQ; // a save from before the gate
    body.querySelectorAll('[data-qty]').forEach((b) => b.onclick = () => { if (qtyLock(+b.dataset.qty)) return; qty = +b.dataset.qty; rerender(); });
    body.querySelectorAll('[data-exp]').forEach((b) => b.onclick = () => { ensure().express = b.dataset.exp === '1'; if (deps.save) deps.save(); rerender(); });
    planBind(body, rerender);
    body.querySelectorAll('[data-buy]').forEach((b) => b.onclick = () => {
      const [id, gr] = b.dataset.buy.split(':'); if (gradeLock(gr)) return; const r = buy(id, gr, qty, b);
      if (deps.toast) deps.toast('KRUIDENBEURS', r.ok ? `${r.kg} kg ${INGREDIENTS.find((g) => g.id === id).name} ordered: the truck brings it on day ${r.day}${r.day === ensure().day + 1 ? ' (tomorrow morning)' : ''}.` : r.why, 2);
      rerender();
    });
    body.querySelectorAll('[data-recipe]').forEach((b) => b.onclick = () => { const [how, bid] = b.dataset.recipe.split(':'), r = buyRecipe(b, how === 'fill', bid); if (deps.toast) deps.toast('KRUIDENBEURS', r.why, 3); rerender(); });
    body.querySelectorAll('[data-sellst]').forEach((b) => b.onclick = () => { const [id, gr] = b.dataset.sellst.split(':'); sell(id, gr, 50, b); rerender(); });
    const u = body.querySelector('#unpack');
    if (u) u.onclick = () => { const n = unpackCrates(); if (deps.toast) deps.toast('UNPACKED', n ? `${n} crate(s) of Lampas spice went onto the shelves.` : 'No room in the warehouse.', 2); rerender(); };
  }

  // ---- Mengkamer (mixing room) window: pick the blend, grade policy, blend stock, sell to the Groothandel
  const on = (yes) => (yes ? 'style="font-weight:bold;border-style:inset"' : '');
  function mixHTML() {
    const e = ensure(), n = mixers();
    let h = `<div class="well" style="margin-bottom:8px"><b>Mengkamer</b> · Market day <b>${e.day}</b> · ${n ? `<b>${n}</b> Naknik${n > 1 ? 'im' : ''} mix <b>${dayKg()} kg</b> every night${helpKg() ? ` (with your <b>${helpKg()} kg</b> of help today)` : ''}` : helpKg() ? `Your own work today: <b>${helpKg()} kg</b> gets mixed tonight` : '<span style="color:#a00">No Naknikim yet. Hire them at the Uitzendbureau.</span>'}<br>
      Stock: <b>${placesUsed()} / ${places()} pallet places</b> · ${Math.round(stockTotal())} / ${cap()} kg (vaten of spice + bags of blend, ${PLACE_KG} kg a pallet)<br>
      <small>Quality = the average stars of the spices that went in. Lampas grade makes ★ blends, Bio makes ★★★★★.</small></div>`;
    if (deps.crew && deps.crew()) h += deps.crew().moodHTML(); // who naps at the table (js/crew.js moodHTML, playtest 2026-12-10 T1)
    const two = rankI() >= MIX2_RANK, b2 = order2(), N = mixMax(), L = chosen(), tp = N > 2 ? mixPlan(n || helpKg() ? dayKg() : 0) : [], kgOf = (id) => (tp.find(([x]) => x.id === id) || [0, 0])[1]; // a Kruidenbaron splits the crew over a second recipe
    if (N > 2) { // De Doseertoren: a list of up to N blends
      h += `<div class="well" style="margin-bottom:6px"><b>De Doseertoren</b> · tonight ${L.length} of ${N} blends<br>${L.map((x) => `<span style="display:inline-block;margin:4px 8px 2px 0"><b>${x.name}</b> ${kgOf(x.id)} kg${L.length > 1 ? ` <button class="b95" data-outbl="${x.id}" title="Not tonight" aria-label="Take ${x.name} out">✕</button>` : ''}</span>`).join('')}<br>`
        + (L.length === 2 ? `Split: <button class="b95" data-split="${BY_ORDERS}" ${on(split() === BY_ORDERS)}>By the orders</button> ${MIX2_SPLITS.map((x) => `<button class="b95" data-split="${x}" ${on(split() === x)}>${Math.round(x * 100)}/${Math.round((1 - x) * 100)}</button>`).join(' ')}` : `<small>${L.length > 2 ? 'The tower splits the kilos by the orders: every blend gets what its clients are short of, the rest is for the next nights.' : `Pick up to ${N - 1} more with <b>+ Add</b> below and the tower splits the kilos by the orders.`}</small>`) + '</div>';
    } else h += two ? `<div style="margin-bottom:6px">Second blend: ${b2 ? `<b>${b2.name}</b> · crew split ${MIX2_SPLITS.map((x) => `<button class="b95" data-split="${x}" ${on(split() === x)}>${Math.round(x * 100)}/${Math.round((1 - x) * 100)}</button>`).join(' ')} <button class="b95" data-order2="">One blend</button>` : 'none: pick one with <b>+ Second</b> below and the crew splits its kilos over both'}</div>` : `<div style="margin-bottom:6px;color:#777"><small>A second blend each night opens at rank Kruidenbaron.</small></div>`;
    if (deps.foremanHTML) h = h + deps.foremanHTML();
    if (e.lastMix) h += `<div class="well" style="margin-bottom:8px;background:#ffffe0"><b>Last night:</b> ${e.lastMix.kg ? mixWords(e.lastMix) : `no ${e.lastMix.name}, ${e.lastMix.why}`}${e.lastMix.oops ? `<br><i>Naknik: "${e.lastMix.oops}"</i>` : ''}</div>`;
    h += `<div style="margin-bottom:6px">Grades: <button class="b95" data-pol="cheap" ${on(e.policy === 'cheap')}>Cheapest first</button> <button class="b95" data-pol="best" ${on(e.policy === 'best')}>Best first</button> <button class="b95" data-pol="spread" ${on(e.policy === 'spread')} title="Every grade in proportion to your stock: the same stars every night">Spread evenly</button></div>`;
    h += '<table class="list"><tr><th>Blend</th><th>Per 10 kg</th><th>Can mix now</th><th>Who buys it</th><th>Order</th></tr>';
    const won = [...activeClients(), ...accounts()], regs = deps.regularsKg ? deps.regularsKg() || {} : {};
    const buyers = (bid) => { // "who buys this" per recipe (gameplay audit T5): today's buyers (not the cut-off or poached ones: they take nothing, as in wants(); playtest 2026-12-09), the neighbours, and the next key account that wants it
      const now = won.filter((c) => blendFor(c) === bid && !(e.pause[c.id] > 0) && !(c.acct && pressOn(c).poached)).map((c) => `${c.name.replace(/ \(.*\)$/, '')} ${orderKg(c)} kg`), later = KEY_ACCOUNTS.filter((a) => a.blend === bid && !won.includes(a)).slice(0, 2).map((a) => `${a.name.replace(/ \(.*\)$/, '')} (${a.need} joint${a.need > 1 ? 's' : ''} in ${DISTRICT_NAME[a.group]})`);
      if (regs[bid] >= 1) now.push(`neighbours ~${Math.round(regs[bid])} kg`);
      return `<small>${now.length ? now.join('<br>') : '<b style="color:#a00">nobody yet</b>: only the Groothandel'}${later.length ? `<br><span style="color:#777">later: ${later.join(', ')}</span>` : ''}</small>`;
    };
    for (const b of BLENDS) {
      if (!blendOpen(b)) continue; // recipes that aren't unlocked yet are simply not on the PC (Tristan 2026-11-29)
      let can = dayKg() || perNaknik(); for (const [id, w] of Object.entries(b.mix)) can = Math.min(can, Math.floor(have(id) * 10 / w));
      h += `<tr><td><b>${b.name}</b><br><small>${b.note}</small></td><td><small>${Object.entries(b.mix).map(([id, w]) => `${w} kg ${INGREDIENTS.find((g) => g.id === id).name}${have(id) * 10 / w < 1 ? ' <b style="color:#a00">!</b>' : ''}`).join('<br>')}</small></td><td>${can} kg</td><td>${buyers(b.id)}</td><td>${N > 2 ? (L.includes(b) ? `<b>Tonight</b> (${kgOf(b.id)} kg)` : `<button class="b95" data-addbl="${b.id}">${L.length < N ? '+ Add' : `Swap with ${L[L.length - 1].name}`}</button>`) : e.order === b.id ? `<b>Mixing this</b>${b2 ? ` (${Math.round(split() * 100)}%)` : ''}` : b2 && b2.id === b.id ? `<b>Second blend</b> (${Math.round((1 - split()) * 100)}%)` : `<button class="b95" data-order="${b.id}">Mix this</button>${two ? ` <button class="b95" data-order2="${b.id}">+ Second</button>` : ''}`}</td></tr>`;
    }
    h += '</table>';
    if (BLENDS.some((b) => !blendOpen(b))) h += '<p style="margin:4px 0"><small>New recipes unlock as you take Kaasland. Their spices appear on the Kruidenbeurs with them.</small></p>';
    if (deps.inkoopLine) { const l = deps.inkoopLine(); if (l) h += `<div class="well" style="margin-top:6px">${l}</div>`; }
    const stocked = BLENDS.filter((b) => blendOf(b.id).kg > 0), plan = mixers() || helpKg() ? mixPlan(dayKg()) : [], planKg = plan.reduce((a, [, kg]) => a + kg, 0), shelfKg = Math.round(Object.values(e.stock).reduce((a, b) => a + b, 0));
    // "Nothing yet. Order spices" with 300 kg of spice on the shelves and Shooki saying buy nothing (playtest 2026-12-14 s1 #10): say what mixes tonight
    const none = planKg ? `None mixed yet. Tonight the Naknikim mix <b>${andList(plan.map(([x, kg]) => `${kg} kg ${x.name}`))}</b> from the spice on your shelves; it lands here in the morning.` : shelfKg ? `None mixed yet. You have ${shelfKg} kg of spice on the shelves: hire a Naknik and pick a blend, and they mix it overnight.` : 'Nothing yet. Order spices at the Kruidenbeurs; once they arrive, the Naknikim mix overnight.';
    h += `<div class="well" style="margin-top:8px"><b>Blends in stock</b> · Groothandel Van Kruidenburg buys <b>${e.wholesaleLeft} kg</b> more today <small>(1 reputation a W ${(REP_TRADE * salesDim()).toLocaleString('nl-NL')} sold)</small><br>`;
    // stock kg rounded: mixing leaves float crumbs ("0.30000000000001137 kg", playtest 2026-12-10 U4)
    h += stocked.length ? '<table class="list" style="margin-top:4px"><tr><th>Blend</th><th>Stock</th><th>Quality</th><th>Groothandel pays</th><th></th></tr>' + stocked.map((b) => `<tr><td>${b.name}</td><td>${+blendOf(b.id).kg.toFixed(1)} kg</td><td>${stars(Math.round(blendOf(b.id).q))}</td><td>${fmt(wholesalePrice(b.id))}/kg</td><td><button class="b95" data-sellbl="${b.id}:100">Sell 100 kg</button> <button class="b95" data-sellbl="${b.id}:999">Sell max</button></td></tr>`).join('') + '</table>' : none;
    h += '<br><small>Your own joints pay better than the Groothandel: keep enough stock for their orders (Dagrapport).</small></div>';
    return h;
  }
  function mixBind(body, rerender) {
    const e = ensure(); if (deps.crew && deps.crew()) deps.crew().moodBind(body, rerender); if (deps.foremanBind) deps.foremanBind(body, rerender);
    const own = () => { if (deps.foremanOwn) deps.foremanOwn(); }; // the player picks: the voorman leaves tonight alone
    body.querySelectorAll('[data-pol]').forEach((b) => b.onclick = () => { e.policy = b.dataset.pol; if (deps.save) deps.save(); rerender(); });
    body.querySelectorAll('[data-order]').forEach((b) => b.onclick = () => { own(); if (e.order2 === b.dataset.order) e.order2 = e.order; e.order = b.dataset.order; if (deps.save) deps.save(); rerender(); }); // the second blend picked as the first: they swap
    body.querySelectorAll('[data-order2]').forEach((b) => b.onclick = () => { own(); e.order2 = b.dataset.order2 || null; if (deps.save) deps.save(); rerender(); });
    body.querySelectorAll('[data-split]').forEach((b) => b.onclick = () => { own(); e.split = b.dataset.split === BY_ORDERS ? BY_ORDERS : +b.dataset.split; if (deps.save) deps.save(); rerender(); });
    const setBlends = (ids) => { own(); e.order = ids[0]; e.order2 = ids[1] || null; e.more = ids.slice(2); if (deps.save) deps.save(); rerender(); }, ids = () => chosen().map((x) => x.id);
    body.querySelectorAll('[data-outbl]').forEach((b) => b.onclick = () => setBlends(ids().filter((x) => x !== b.dataset.outbl)));
    body.querySelectorAll('[data-addbl]').forEach((b) => b.onclick = () => { const L = ids(); if (L.length >= mixMax()) L.pop(); else if (L.length === 1) e.split = BY_ORDERS; setBlends([...L, b.dataset.addbl]); });
    body.querySelectorAll('[data-sellbl]').forEach((b) => b.onclick = () => { const [id, kg] = b.dataset.sellbl.split(':'); const r = sellBlend(id, +kg, b); if (!r.ok && deps.toast) deps.toast('GROOTHANDEL', r.why, 2); rerender(); });
  }

  // Hakan's phone order (js/phone.js): Shooki brings it at the next market day
  function phoneOrder(kg) { const e = ensure(); e.phoneOrder = { kg, day: e.day }; e.phoneDay = e.day; if (deps.save) deps.save(); }
  const phoneQuote = (kg) => Math.round(clientPrice('kip', Math.max(1, blendOf('kip').q || 3), null) * kg * 1.15);
  return { weakJoint, buys, lampasHold, retakeDue, retakenJoints, scouting, raidLeft, rank, rankCheck, salesDim, truckLate: (d) => !!(deps.truckLate && deps.truckLate(d)), weatherName: () => (deps.weatherName ? deps.weatherName() : 'Bad weather'), mixPlan, mixSeq, mixMax, chosen, bestMix, foremanPick, MIX2_RANK, accounts, wants, KEY_ACCOUNTS, orderKg, blendFor, buyRecipe, recipePlan, orderPlan, machinesOpen, sellMachine, machineCount, mcap, MACHINES, checkUnlocks, feat, FEAT_TEXT, MILESTONES, spoedTake, spoedBack, spoedPaid, SPOED_KLANTEN, dockIn, receive, REST_EVERY, restOK, restNext, rested, gradeLock, qtyLock, ingOpen: (g) => ingOpen(g, state), today, canRaid, raidWhy, workWhy, campaignAhead, NEXT_DAY, canDrive, startRaid, work, endDay, planLine, planHTML, planBind, order, inboundKg, orderRoom, expressCost, inboundHTML, ORDER_DAYS, EXPRESS, perNaknik, dayKg, helpKg, places, placesUsed, PLACE_KG, stockIn, space, wholesalePrice, phoneOrder, phoneQuote, siegeResult, siegeDue, harbourFee, INGREDIENTS, GRADES, BLENDS, STOCK_CAP, ensure, advance, update, price, buy, sell, unpackCrates, stockOf, stockTotal, mix, sellBlend, blendOf, deliver, settle, activeClients, trustOf, addTrust, rollDay, doJob, jobFor, driveDone, kapingDone, jobsHTML, jobsBind, turf, tribute, turfHTML, isRetaken, controlOf, buyMachine, installMachine, machinesHTML, machinesBind, buyWarehouse, hireAt, whNaknik, whShut, propertyHTML, propertyBind, cap, mixers, addRep, rankHTML, IDEAS, has, learn, rumour, forecast, kevinTip, bribeKevin, retakeMod, ideasHTML, blendOpen, html, bind, mixHTML, mixBind, reportHTML, reportBind, tributeCost, payFee, answerRaid, insistOdds, creditRisk, PRESSURE, CREDIT, earnVisit, pickVisit, visitTargets, orders, COURIER_CUT, VISIT_PAY, VISIT_KG };
}
