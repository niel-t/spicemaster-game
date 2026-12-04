// Wijkleven (Tristan 2026-12-04: "the venues in a district have more interactable buildings and npcs per district").
// Every district town (js/wijk.js) used to have joint doors, a landmark plaque and shop signs you could only look at.
// Now the signed shop fronts are venues you walk up to, and each district has its own locals standing about.
//
// Venues, by the sign over the door (VENUE_KINDS):
//   eten   snackbar, frituur, bakker: a snack for a couple of Wilders, and some days their supplier did not show, so they
//          buy a few kilos of one of your blends on the spot (from the warehouse stock, at a little over the joint price)
//   cafe   brown café, theehuis, havermelkbar: a koffie, and one rumour a day about the next joint in this district
//   gok    the gokhal: a fruitautomaat at W 10 a go, five goes a day (the gemeente counts)
//   kruid  souk, kruidenbazaar, scheepshandel: raw spice to take home today, cheaper than the Kruidenbeurs, a few kilos a day
//   dienst kapper, barbier, fietsenmaker, yoga: one service a day that makes the buurt like you a bit more
//   winkel the rest: a chat with the shopkeeper, once a day it is worth a little buurt reputation
// Every venue keeps opening hours (deps.hour): a shut door says so.
//
// Locals (LOCALS): four to six figures per district (fewer on a phone), in the Spotprent look like everybody else, standing on
// the pavements and the plein. Each has lines in the district's voice and one thing they do: a tip about the joints, an
// errand to a venue in the same district against the clock, a tourist who wants directions to the landmark, a street buyer
// for a kilo of blend, or just a chat that warms the buurt to Eddy. One go a day each (state.wijkleven).
//
// The buurt reputation they move is the district's own (js/buurtrep.js: vettenburg, hipster, dokken, zandwijk), which is
// what the joints there pay for their spice, so a district you are nice to is worth more.

import { mk } from './buurtfolk.js';
import { BLENDS, INGREDIENTS, blendOpenSt, ingOpen } from './economy.js';

export const REP_OF = { lampas: 'vettenburg', nosh: 'hipster', docks: 'dokken', sand: 'zandwijk' };
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const fmt = (n) => `W ${Math.round(n).toLocaleString('nl-NL')}`;

// ---------------------------------------------------------------- what a sign makes of a shop front
const VENUE_KINDS = [
  [/FRITUUR|SNACK|PATAT|BROODJE|BAKKERIJ|PANNENKOEK|STROOPWAFEL|HARING|VISHAL|FALAFEL|PITA/, 'eten'],
  [/CAFE|CAFÉ|KROEG|THEEHUIS|SHISHA|HAVERMELK|KOMBUCHA|ZEEMANSHUIS|ANKER/, 'cafe'],
  [/GOKHAL|JACKPOT|CASINO|LOTTO/, 'gok'],
  [/SOUK|KRUIDENBAZAAR|DADELS|SCHEEPSHANDEL|ALBERT KUIPMARKT|TOKO/, 'kruid'],
  [/KAPPER|BARBIER|FIETSENMAKER|YOGA|COWORKING|KOPERSMID|TUINCENTRUM|BOUWMARKT/, 'dienst'],
];
const kindOf = (sign) => { for (const [re, k] of VENUE_KINDS) if (re.test(sign)) return k; return 'winkel'; };
const HOURS = { eten: [11, 26], cafe: [9, 26], gok: [12, 28], kruid: [8, 18], dienst: [9, 18], winkel: [9, 18] }; // 26 = 02:00
const open = (kind, h) => { const [a, b] = HOURS[kind]; return (h >= a && h < b) || (h + 24 >= a && h + 24 < b); };
const VERB = { eten: 'order something', cafe: 'koffie and gossip', gok: 'fruitautomaat', kruid: 'buy raw spice', dienst: 'step inside', winkel: 'have a look' };
const SNACK = { lampas: ['a frikandel speciaal', 'a patatje oorlog', 'a kroket on white'], nosh: ['an oat-milk flat white and a vegan bitterbal', 'a sourdough tosti', 'avocado on spelt'], docks: ['a kibbeling', 'a broodje paling', 'a pint of coffee'], sand: ['a pita falafel', 'mint tea and a msemen', 'a broodje kip tandoori'], pijp: ['a broodje haring', 'a warm stroopwafel', 'a kapsalon'], almere: ['a pannenkoek met spek', 'a frikandel from the wall', 'a pancake the size of a tyre'] };
const SHOPKEEP = {
  lampas: ['"Lampas? Never heard of them. Who is asking? Nobody is asking."', '"Cash only. The pin machine is in a Lampas pocket."', '"My grandfather sold here in 1952. Same prices. Same tiles."'],
  nosh: ['"Everything here is sustainably sourced, ethically framed and twelve euro."', '"We do a vinyl night on Tuesdays. Nobody comes. That is the point."', '"Have you tried oat? You look like you need oat."'],
  docks: ['"The fog came in at four and the customs left at five. Good day."', '"If a crate falls off a ship, it was always mine."', '"Rope, sailcloth, silence. Mostly silence."'],
  sand: ['"Sit, sit. Tea first, business after. Always tea first."', '"My cousin has a cousin who knows Ras al Gara. Everybody does."', '"Best dates in Kaasland. Second best in my brother\'s shop."'],
  pijp: ['"Terrace is full, inside is full, the bakfiets lane is full. Welcome to the Pijp."', '"Albert Kuip opens at nine. The pigeons at eight."', '"Students, tourists, chefs. And you, apparently."'],
  almere: ['"Free parking, love. Free parking everywhere. Nobody comes anyway."', '"We have everything in Almere. Except a reason."', '"The woonboulevard opened a new sofa wing. Very exciting."'],
};
const GOSSIP = {
  lampas: ['Jan van Kaas has his frikandellen flown in, they say. From Venlo.', 'The Lampas lost a van on the Dam. Parked it on a tram line.'],
  nosh: ['The Noshgey are opening a kombucha bar in a church. Again.', 'Goeroe Granola walks barefoot to the ferry. Every day. In winter.'],
  docks: ['De Abdavis counts his containers twice. Then he counts the people counting.', 'A freighter came in light last night. Nobody unloaded. Interesting.'],
  sand: ['The caravan came in from the west. Ras al Gara sends his greetings, and a bill.', 'The souk keeps a second price list. For people who ask nicely.'],
  pijp: ['Half the kitchens here are short on shoarma spice. They pay well for spoed.', 'The Kuipmarkt cheese man has opinions about your father. Good ones.'],
  almere: ['Hans and Conny from Blokaas watch the road with binoculars. All day.', 'The kringloop has a shoarma grill for W 30. It still smells of 1994.'],
};

// ---------------------------------------------------------------- the locals: who stands where in each district
const L = (o) => mk({ calm: 0.8, ...o });
const LOCALS = {
  lampas: [
    { name: 'Toerist Gary', act: 'directions', look: L({ skin: 0xf2c4a8, hair: 0xd8b880, hs: 'buzz', body: 'big', hat: 'ballcap', hatC: 0xd8202a, shirt: 0xe8e0c8, pants: 0x6a7a8a, sleeves: 'short' }),
      hi: ['Excuse me, mate. Which way to the famous... the thing. With the windows.', 'I came for the canals. I have found four snackbars and a man in a cheese costume.'] },
    { name: 'Snackbar-Sandra', act: 'buyer', look: L({ fem: 1, skin: 0xf0c8a8, hair: 0xe8c860, hs: 'big', body: 'stocky', shirt: 0xf4f2ec, pants: 0x2a2a30, skirt: 0x2a2a30, sleeves: 'short' }),
      hi: ['The Lampas deliver our kruiden in a bucket. A paint bucket. Still with paint.', 'Shoarma on the menu, sambal in the shoarma. That is how we do it here.'] },
    { name: 'Lampas-uitkijk Ronnie', act: 'tip', look: L({ skin: 0xe8b896, hair: 0x3a2a1e, hs: 'slick', body: 'stocky', jacket: 0x1a1a22, shirt: 0xd8b040, pants: 0x2a2a30, chain: 1 }),
      hi: ['I am not standing here. You did not see me. I am a lamp post.', 'Jan van Kaas pays me to watch. Nobody said I can\'t talk while watching.'] },
    { name: 'Straatveger Kees', act: 'chat', look: L({ skin: 0xd8a880, hair: 0xb0aaa0, hs: 'normal', stache: 1, body: 'slim', shirt: 0xf08a1a, jacket: 0xf08a1a, pants: 0x2a3a5a }),
      hi: ['Frietzakjes. Thousands. The Lampas eat like seagulls.', 'Forty years with this broom. The broom is new. The street is not.'] },
    { name: 'Souvenir-Sjaak', act: 'errand', look: L({ skin: 0xe8c0a0, hair: 0x5a3a24, hs: 'curly', stubble: 1, body: 'slim', shirt: 0xe86a1a, pants: 0x3a3a40, hat: 'beanie', hatC: 0xe86a1a }),
      hi: ['Klompen, tulpen, kaasschaven. A windmill that plays the Wilhelmus. Twelve euro.', 'Tourists buy anything orange. I sold a traffic cone yesterday.'] },
  ],
  nosh: [
    { name: 'Barista Jasper', act: 'buyer', look: L({ skin: 0xf0c8a8, hair: 0x8a5a3a, hs: 'long', beard: 0x6a4a2a, body: 'slim', shirt: 0x5a6a4a, pants: 0x3a3428, hat: 'beanie', hatC: 0x6a5a4a }),
      hi: ['Our za\'atar comes from a Noshgey stall. Hand-blessed. Thirty euro a gram.', 'Pour-over takes eleven minutes. Good things take eleven minutes.'] },
    { name: 'Bakfiets-Fleur', act: 'errand', look: L({ fem: 1, skin: 0xf2d0b8, hair: 0xc89a5a, hs: 'long', glasses: 1, body: 'slim', shirt: 0xd8c8a8, jacket: 0x7a8a6a, pants: 0x2a2a30 }),
      hi: ['Oskar-Willem has kombucha class at three and Mandarin at four. I need a third arm.', 'This bakfiets cost more than your van. It has a rain cover with a skylight.'] },
    { name: 'Startup-Stijn', act: 'tip', look: L({ skin: 0xe8b896, hair: 0x2a1a10, hs: 'slick', body: 'slim', shirt: 0xf4f2ec, jacket: 0x2a3a5a, pants: 0xc8b898, watch: 1 }),
      hi: ['We are disrupting shoarma. Shoarma-as-a-service. Investors love it.', 'The Noshgey run the only app here that turns a profit. Respect, honestly.'] },
    { name: 'DJ Merel', act: 'chat', look: L({ fem: 1, skin: 0xc89a78, hair: 0x1a1210, hs: 'curly', body: 'slim', shirt: 0x1a1a1a, pants: 0x1a1a1a, chain: 1 }),
      hi: ['Club in a shipyard, techno in a sauna, brunch in a crane. That is Noord.', 'I only play vinyl. Warmer sound. Colder flat.'] },
    { name: 'Yoga-Ingrid', act: 'chat', look: L({ fem: 1, skin: 0xf0c8a8, hair: 0xd8d0c0, hs: 'long', body: 'slim', shirt: 0x9ac8b8, pants: 0x5a4a7a }),
      hi: ['Breathe in the IJ. Breathe out the Noshgey. Namaste.', 'Your aura is very komijn today. Very brown. Very grounded.'] },
  ],
  docks: [
    { name: 'Havenmeester Wim', act: 'tip', look: L({ skin: 0xd8a880, hair: 0xd8d4cc, hs: 'normal', beard: 0xd8d4cc, body: 'stocky', hat: 'peaked', hatC: 0x1a2240, shirt: 0x1a2240, pants: 0x1a1a22, buttons: 1 }),
      hi: ['Every ship that comes in, I write it down. Every ship that doesn\'t, the Abdavissies write it down.', 'Fog like pea soup tonight. Good for smugglers, bad for my knees.'] },
    { name: 'Docker Bennie', act: 'errand', look: L({ skin: 0xe0b090, hair: 0x6a4a2a, hs: 'buzz', stubble: 1, body: 'big', shirt: 0xf2a020, jacket: 0xf2a020, pants: 0x2a3a5a, hat: 'beanie', hatC: 0x1a1a1a }),
      hi: ['Twelve hour shift, three crates of nutmeg, one crate of nothing. The nothing pays best.', 'My back has been in the union longer than me.'] },
    { name: 'Visboer Riet', act: 'buyer', look: L({ fem: 1, skin: 0xf0c0a0, hair: 0x9a8a7a, hs: 'big', body: 'stocky', shirt: 0xf4f2ec, pants: 0x1a2a3a, skirt: 0x1a2a3a, sleeves: 'short' }),
      hi: ['Kibbeling needs kruiden. Proper kruiden, not that grey dust from the Abdavissies.', 'The gulls know me by name. I wish they didn\'t.'] },
    { name: 'Douanier Van Dijk', act: 'chat', look: L({ skin: 0xe8c0a0, hair: 0x3a2a1e, hs: 'slick', stache: 1, body: 'slim', hat: 'peaked', hatC: 0x2a3a2a, shirt: 0x3a4a3a, pants: 0x2a2a2a }),
      hi: ['I inspect containers. Randomly. Very randomly. Some never.', 'Customs closes at five. Crime opens at five past.'] },
  ],
  sand: [
    { name: 'Ome Rachid', act: 'tip', look: L({ skin: 0xc8946a, hair: 0xd8d4cc, hs: 'normal', beard: 0xd8d4cc, body: 'stocky', shirt: 0x6a4a3a, jacket: 0x4a3a2a, pants: 0x3a3a3a, hat: 'wrap', hatC: 0xf4f2ec }),
      hi: ['Sit, drink tea. A man who refuses tea has something to hide. Do you have something to hide?', 'The Paravim pay for their tea. That is how you know they want something.'] },
    { name: 'Marktkoopman Yusuf', act: 'buyer', look: L({ skin: 0xb8845a, hair: 0x1a1210, hs: 'buzz', stubble: 1, body: 'slim', shirt: 0xf4f2ec, jacket: 0x2a4a6a, pants: 0x3a3428 }),
      hi: ['Three kilos for ten! Ten for ten! Everything for ten!', 'My grill wants Woestijn kruiden. My customers want cheap. Nobody wins.'] },
    { name: 'Bakker Fatima', act: 'errand', look: L({ fem: 1, skin: 0xc8946a, hair: 0x1a1210, hs: 'long', body: 'stocky', shirt: 0xf4f2ec, pants: 0x5a3a4a, skirt: 0x5a3a4a, sleeves: 'long', hat: 'wrap', hatC: 0x7a2a4a }),
      hi: ['Fresh msemen at six, gone at seven. You came at nine. Of course.', 'My oven is older than this street. Hotter too.'] },
    { name: 'Scooter-Soufiane', act: 'chat', look: L({ skin: 0xc0906a, hair: 0x1a1210, hs: 'slick', body: 'slim', shirt: 0x1a1a1a, jacket: 0xd8d8d8, pants: 0x1a1a1a, chain: 1 }),
      hi: ['Wollah, that van. Did your dad drive that? It looks like your dad drove that.', 'I do deliveries. Pizza, kebab, nobody-asks. Mostly pizza.'] },
  ],
  pijp: [
    { name: 'Kaasboer Henny', act: 'buyer', look: L({ skin: 0xf0c8a8, hair: 0xd8b880, hs: 'normal', body: 'big', shirt: 0xf4f2ec, pants: 0x2a3a5a, hat: 'peaked', hatC: 0xf2c14e }),
      hi: ['Oude kaas, jonge kaas, komijnekaas. The komijn is the secret. Your komijn, maybe?', 'Proefje? Everybody wants a proefje. Nobody wants a kilo.'] },
    { name: 'Student Bas', act: 'errand', look: L({ skin: 0xf2d0b8, hair: 0xe8d090, hs: 'long', body: 'slim', shirt: 0x3a6a9a, pants: 0x3a3a40, hat: 'beanie', hatC: 0x3a3a40 }),
      hi: ['My kot costs 1400 a month. It has a window. Onto another window.', 'I study philosophy. So I deliver food. Same thing, really.'] },
    { name: 'Ober Mirjam', act: 'tip', look: L({ fem: 1, skin: 0xf0c8a8, hair: 0x6a3a24, hs: 'big', body: 'slim', shirt: 0x1a1a1a, pants: 0x1a1a1a, skirt: 0x1a1a1a, sleeves: 'short' }),
      hi: ['Terras open at the first ray of sun. Even in February. Especially in February.', 'Half the kitchens on this street order spoed from you. The other half should.'] },
    { name: 'Opa Gerrit', act: 'chat', look: L({ skin: 0xe8c0a0, hair: 0xf2f0ea, hs: 'normal', glasses: 1, body: 'slim', shirt: 0x8a7a5a, jacket: 0x5a4a3a, pants: 0x4a4a4a, hat: 'fedora', hatC: 0x3a3a3a }),
      hi: ['In my day the Pijp had one café and it was brown. Now everything is brunch.', 'I knew your grandfather. He sold peper by the scoop. Honest scoops.'] },
  ],
  almere: [
    { name: 'VvE-voorzitter Ruud', act: 'chat', look: L({ skin: 0xf0c8a8, hair: 0xb8b0a0, hs: 'normal', glasses: 1, body: 'stocky', shirt: 0xe8e0c8, jacket: 0x5a6a7a, pants: 0x6a6a5a }),
      hi: ['We had a meeting about the hedges. Then a meeting about the meeting.', 'Almere is very quiet. We have a committee for keeping it that way.'] },
    { name: 'Kringloop-Joke', act: 'buyer', look: L({ fem: 1, skin: 0xf0c8a8, hair: 0xc8a070, hs: 'big', body: 'stocky', shirt: 0x7a9a5a, pants: 0x3a3a40, skirt: 0x3a3a40 }),
      hi: ['We volunteer every Thursday. The coffee is free. The coffee is also from 1998.', 'Somebody brought in a whole shoarma grill. It still works. Mostly.'] },
    { name: 'Autowasser Dennis', act: 'tip', look: L({ skin: 0xe8b896, hair: 0x5a3a24, hs: 'buzz', body: 'big', shirt: 0xf4f2ec, pants: 0x2a3a5a, sleeves: 'short' }),
      hi: ['Every Saturday I wash the car. Every Sunday I wash it again. It never gets dirty.', 'The Blokaas lot drive a blue van past here twice a day. Very slowly.'] },
  ],
};
const ACT_NAMES = { directions: 'directions', buyer: 'buys a kilo', tip: 'knows things', errand: 'needs a hand', chat: 'say hoi' };

export function createWijkLeven(deps) {
  const { THREE, state } = deps;
  const S = () => { const day = (deps.day && deps.day()) | 0; if (!state.wijkleven || state.wijkleven.day !== day) state.wijkleven = { day, used: {}, gok: 0 }; return state.wijkleven; };
  const used = (k) => !!S().used[k], use = (k) => { S().used[k] = 1; deps.save(); };
  const pay = (n) => { if (state.money < n) { deps.toast('GEEN GELD', `You need ${fmt(n)}.`, 2); return false; } deps.addMoney(-n); return true; };
  const rep = (key, d, why) => { if (REP_OF[key] && deps.rep) deps.rep(REP_OF[key], d, why); };
  const E = 'Eddy Jr.';
  const talk = (name, lines, done) => deps.dialogue(lines.map((l) => (Array.isArray(l) ? l : [name, l])), done);
  let errand = null; // { from, to venue, t }
  const towns = new Map(); // key -> { venues: [], locals: [] }
  const T = (key) => towns.get(key) || (towns.set(key, { venues: [], locals: [] }), towns.get(key));

  // ---- a blend the joints would buy today, and what Eddy has of it
  const openBlends = () => BLENDS.filter((b) => blendOpenSt(b, state) && b.value);
  const stockOf = (id) => { const e = deps.econ.ensure(); return (e.blends[id] && e.blends[id].kg) || 0; };
  const takeBlend = (id, kg) => { const e = deps.econ.ensure(), b = e.blends[id]; if (!b || b.kg + 1e-6 < kg) return false; b.kg = +(b.kg - kg).toFixed(2); if (b.kg <= 0.001) delete e.blends[id]; return true; };
  function spotSale(name, key, kgMin, kgMax, mul, then) { // a few kilos of one blend, paid on the spot
    const bs = openBlends(); if (!bs.length || !state.table) return false;
    const owned = bs.filter((b) => stockOf(b.id) >= kgMin), b = owned.length && Math.random() < 0.75 ? pick(owned) : pick(bs);
    const kg = Math.max(kgMin, Math.min(kgMax, Math.floor(stockOf(b.id)) || kgMin)), price = Math.round(b.value * kg * mul / 5) * 5;
    const have = stockOf(b.id) >= kg;
    deps.choice(name, `Can you spare <b>${kg} kg ${b.name}</b>? ${fmt(price)}, cash, now. ${have ? '' : `<span style="color:#c33">(You have ${Math.floor(stockOf(b.id) * 10) / 10} kg in the warehouse.)</span>`}`, [have ? `Sell ${kg} kg (+${fmt(price)})` : 'I\'ll bring it next time', 'No'], (i) => {
      if (i !== 0 || !have) { if (then) then(false); return; }
      takeBlend(b.id, kg); deps.addMoney(price); deps.beep(660, 0.08, 'triangle', 0.05); rep(key, 2, `sold ${b.name} to ${name}`); deps.save();
      deps.toast('VERKOCHT', `${kg} kg ${b.name} to ${name}: +${fmt(price)}.`, 3); if (then) then(true);
    });
    return true;
  }
  const nextJointHere = (key) => { const n = deps.nextJointIn && deps.nextJointIn(key); return n && deps.levels()[n] ? deps.levels()[n] : null; };
  const jointName = (def) => (def.text && def.text.banner ? def.text.banner[0] : def.id).replace(/\b(\w)(\w*)/g, (m, a, b) => a + b.toLowerCase());
  function rumour(name, key) {
    const def = nextJointHere(key);
    if (!def) return talk(name, [pick(GOSSIP[key] || GOSSIP.lampas)]);
    const t = def.text || {}, tip = t.tips && t.tips.length ? pick(t.tips) : 'They keep the good stuff in the back.';
    talk(name, [`${jointName(def)}. Everybody knows that's next for you.`, (t.bossDown ? `The boss in there is ${t.bossDown[0].replace(/ IS DOWN$/, '').toLowerCase().replace(/\b\w/g, (m) => m.toUpperCase())}. ` : '') + tip, [E, 'Noted.']]);
  }

  // ---------------------------------------------------------------- venues
  function venue(t, sign, at) {
    const key = t.key, kind = kindOf(sign), name = sign.replace(/\b(\w)(\w*)/g, (m, a, b) => a + b.toLowerCase()), v = { key, kind, sign, name, x: at.x, z: at.z, id: `${key}:${sign}` };
    T(key).venues.push(v);
    deps.addInteract({ pos: () => new THREE.Vector3(v.x, 0, v.z), r: 1.8, enabled: () => deps.here() === t && !deps.busy() && !deps.riding(), label: () => `${v.name} · ${open(kind, deps.hour()) ? VERB[kind] : 'gesloten'}`, act: () => enterVenue(v) });
    return v;
  }
  function enterVenue(v) {
    const h = deps.hour(), key = v.key;
    if (errand && errand.to === v) return errandDone();
    if (!open(v.kind, h)) { const [a, b] = HOURS[v.kind]; deps.toast('GESLOTEN', `${v.name} opens ${String(a).padStart(2, '0')}:00 till ${String(b % 24).padStart(2, '0')}:00.`, 2.5); return; }
    deps.beep(1320, 0.05, 'sine', 0.04); setTimeout(() => deps.beep(990, 0.12, 'sine', 0.035), 90); // de winkelbel
    const who = v.name;
    if (v.kind === 'eten') {
      const snack = pick(SNACK[key] || SNACK.lampas), price = 4;
      const wants = !used(v.id + ':sale') && ((v.id.length * 7 + S().day) % 3 !== 0); // most days somebody's supplier didn't show
      deps.choice(who, `${pick(SHOPKEEP[key] || SHOPKEEP.lampas)} <b>${snack}</b>, ${fmt(price)}.${wants ? ' <i>And psst: our kruiden man didn\'t show this morning.</i>' : ''}`, [`Order (${fmt(price)})`, ...(wants ? ['"I sell spice, actually"'] : []), 'Tot ziens'], (i) => {
        if (i === 0 && pay(price)) { if (!used(v.id)) { use(v.id); rep(key, 1, `ate at ${who}`); } talk(who, [`${snack[0].toUpperCase() + snack.slice(1)}. Eet smakelijk.`, [E, '(Not bad. Not Pa\'s, but not bad.)']]); }
        else if (wants && i === 1) { use(v.id + ':sale'); if (!spotSale(who, key, 2, 4, 1.15)) talk(who, ['Spice? You? Come back when you have a warehouse, jongen.']); }
      });
      return;
    }
    if (v.kind === 'cafe') {
      deps.choice(who, `${pick(SHOPKEEP[key] || SHOPKEEP.lampas)}`, ['Koffie (W 3)', 'Just listen'], (i) => {
        if (i === 0 && !pay(3)) return;
        if (used(v.id)) return talk(who, [pick(GOSSIP[key] || GOSSIP.lampas), [E, '(Old news. Somebody else will know more tomorrow.)']]);
        use(v.id); if (i === 0) rep(key, 1, `koffie at ${who}`); rumour(`${who} (aan de bar)`, key);
      });
      return;
    }
    if (v.kind === 'gok') {
      const left = 5 - (S().gok | 0);
      if (left <= 0) return talk(who, ['Five goes a day, meneer. The gemeente counts. I count. Even the machine counts.']);
      deps.choice(who, `A fruitautomaat that has seen things. <b>W 10 a go</b>, ${left} left today.`, ['Spin (W 10)', 'Walk away'], (i) => {
        if (i !== 0 || !pay(10)) return; S().gok = (S().gok | 0) + 1; deps.save();
        const r = Math.random(), win = r < 0.02 ? 250 : r < 0.1 ? 50 : r < 0.32 ? 20 : 0, reels = win === 250 ? '🌶️🌶️🌶️' : win === 50 ? '🧀🧀🧀' : win === 20 ? '🍋🍋🍒' : pick(['🍋🧀🌶️', '🍒🍋🧀', '🌶️🍒🍋']);
        if (win) { deps.addMoney(win); deps.beep(784, 0.08, 'square', 0.04); setTimeout(() => deps.beep(1047, 0.18, 'square', 0.04), 120); }
        deps.toast(win === 250 ? 'JACKPOT!' : win ? 'PRIJS' : 'NIKS', `${reels} ${win ? `+${fmt(win)}` : 'The machine plays a little tune at you. It sounds smug.'}`, 2.6);
      });
      return;
    }
    if (v.kind === 'kruid') {
      const gs = INGREDIENTS.filter((g) => ingOpen(g, state)); if (!gs.length || !state.table) return talk(who, [pick(SHOPKEEP[key] || SHOPKEEP.lampas)]);
      if (used(v.id)) return talk(who, ['That was all I had for today. Tomorrow a new crate. Insha\'allah, or whatever the crate wants.']);
      const g = gs[(S().day + v.sign.length) % gs.length], kg = 5, price = Math.round(g.base * kg * 0.85);
      deps.choice(who, `${pick(SHOPKEEP[key] || SHOPKEEP.lampas)} <b>${kg} kg ${g.name}</b> for ${fmt(price)}. Cheaper than the beurs and it goes in your van today.`, [`Buy (${fmt(price)})`, 'Not today'], (i) => {
        if (i !== 0 || !pay(price)) return; use(v.id); const e = deps.econ.ensure(), k = `${g.id}:std`; e.stock[k] = +((e.stock[k] || 0) + kg).toFixed(2); rep(key, 1, `bought from ${who}`); deps.save();
        deps.toast('INGEKOCHT', `${kg} kg ${g.name} is on your warehouse shelves.`, 3);
      });
      return;
    }
    if (v.kind === 'dienst') {
      if (used(v.id)) return talk(who, [pick(SHOPKEEP[key] || SHOPKEEP.lampas)]);
      const svc = /KAPPER|BARBIER/.test(v.sign) ? ['A fresh cut (W 15)', 'Short on the sides, long on attitude. The buurt notices.'] : /FIETS/.test(v.sign) ? ['Fix the bell on Pa\'s fiets (W 10)', 'Ring ring. Everyone on this street now knows you\'re coming. In a good way.'] : /YOGA/.test(v.sign) ? ['One class (W 12)', 'You fell over twice. They loved you anyway.'] : ['Help out for an hour (free)', 'You carried, swept and held a ladder. Word gets around.'];
      const cost = +(svc[0].match(/W (\d+)/) || [0, 0])[1];
      deps.choice(who, pick(SHOPKEEP[key] || SHOPKEEP.lampas), [svc[0], 'Tot ziens'], (i) => { if (i !== 0 || (cost && !pay(cost))) return; use(v.id); rep(key, 3, svc[0].replace(/ \(.*\)/, '').toLowerCase()); talk(who, [svc[1]]); });
      return;
    }
    // winkel
    talk(who, [pick(SHOPKEEP[key] || SHOPKEEP.lampas)], () => { if (!used(v.id)) { use(v.id); rep(key, 1, `a chat in ${who}`); } });
  }

  // ---------------------------------------------------------------- locals
  function locals(t, spots) {
    const list = (LOCALS[t.key] || []).slice(0, deps.low ? 4 : 6), out = T(t.key).locals;
    list.forEach((c, i) => {
      const sp = spots[i % spots.length]; if (!sp) return;
      const g = new THREE.Group(); g.position.set(sp.x, 0, sp.z); g.rotation.y = sp.face || 0; deps.scene.add(g);
      const p = deps.makePerson(c.look, 1); g.add(p);
      if (deps.initTex) p.traverse((o) => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms) for (const k of ['map', 'normalMap', 'emissiveMap']) if (m[k]) deps.initTex(m[k]); }); // upload their painted skins now, behind the loading card, not when they first walk into view
      const r = { ...c, key: t.key, t, g, p, id: `${t.key}:${c.name}` }; out.push(r);
      deps.addInteract({ obj: p, pos: () => g.position, r: 1.9, enabled: () => deps.here() === t && g.visible && !deps.busy() && !deps.riding(), label: () => `${c.name} · ${ACT_NAMES[c.act] || 'talk'}`, act: () => meet(r) });
    });
  }
  function meet(r) {
    r.p.rotation.y = Math.atan2(deps.player.position.x - r.g.position.x, deps.player.position.z - r.g.position.z) - r.g.rotation.y;
    const key = r.key, nm = r.name;
    if (errand && errand.from === r) return talk(nm, ['Go go go! Before it\'s too late!']);
    if (used(r.id)) return talk(nm, [pick(r.hi), r.act === 'tip' ? 'That\'s all I know today. Ask me tomorrow.' : 'See you tomorrow, Eddy.']);
    if (r.act === 'chat') { use(r.id); rep(key, 1, `a chat with ${nm}`); return talk(nm, [pick(r.hi), [E, pick(['Ha. Fair.', 'Respect.', 'Sounds about right.', 'Pa would have liked you.'])]]); }
    if (r.act === 'tip') { use(r.id); return talk(nm, [pick(r.hi)], () => rumour(nm, key)); }
    if (r.act === 'buyer') { use(r.id); talk(nm, [pick(r.hi)], () => { if (!spotSale(nm, key, 1, 2, 1.2)) talk(nm, ['You have no stock? A spice man without spice. What next, a fish without water?']); }); return; }
    if (r.act === 'directions') {
      const lm = deps.landmark && deps.landmark(r.t);
      if (!lm) { use(r.id); return talk(nm, [pick(r.hi), [E, 'No idea, mate. I\'m from here.']]); }
      const wrong = pick(['the Albert Kuipmarkt', 'Almere', 'the A10']);
      deps.choice(nm, `${pick(r.hi)} Which way?`, [`Down the street, at the rotonde: ${lm.name}`, `Take the ferry to ${wrong}`], (i) => { use(r.id);
        if (i === 0) { deps.addMoney(10); rep(key, 2, 'helped a lost tourist'); talk(nm, ['Legend! Here, have a tenner. Is that a lot here? Everything is a lot here.']); }
        else { talk(nm, ['Brilliant, cheers! (He walks off with total confidence in the wrong direction.)']); } });
      return;
    }
    if (r.act === 'errand') {
      const vs = T(key).venues.filter((v) => v.kind !== 'gok'); if (!vs.length) { use(r.id); return talk(nm, [pick(r.hi)]); }
      const to = vs.reduce((b, v) => { const d = Math.hypot(v.x - r.g.position.x, v.z - r.g.position.z); return d > 25 && d < 140 && (!b || Math.random() < 0.5) ? v : b; }, null) || pick(vs);
      deps.choice(nm, `${pick(r.hi)} Can you run this to <b>${to.name}</b> for me? <b>75 seconds</b>. W 80.`, ['Hand it over', 'Not now'], (i) => {
        if (i !== 0) return; use(r.id); errand = { from: r, to, t: 75 }; deps.route(to.x, to.z, to.name); deps.toast('BOODSCHAP', `To ${to.name}, 75 seconds.`, 2.2);
      });
    }
  }
  function errandDone() {
    const e = errand; errand = null; deps.route(null); deps.addMoney(80); rep(e.from.key, 3, `ran an errand for ${e.from.name}`); deps.beep(784, 0.12, 'triangle', 0.05);
    talk(e.to.name, [`From ${e.from.name.split(' ').pop()}? Finally. Thank you, schat.`, [`${e.from.name} (telefoon)`, 'It arrived? You are a hero. W 80 is yours.']]);
  }

  function update(dt, here) {
    if (errand) {
      if (!here || here.key !== errand.from.key) { errand = null; deps.route(null); }
      else { errand.t -= dt; const s = Math.ceil(errand.t);
        if (errand.t <= 0) { const e = errand; errand = null; deps.route(null); talk(`${e.from.name} (telefoon)`, ['Too late, Eddy. Never mind. I\'ll do it myself. With my back.']); }
        else if (s !== Math.ceil(errand.t + dt) && s % 15 === 0) deps.toast(`${s} S`, `To ${errand.to.name}`, 1.2); }
    }
    if (!here) return;
    const L2 = T(here.key).locals, px = deps.player.position.x, pz = deps.player.position.z;
    for (const r of L2) {
      const dx = px - r.g.position.x, dz = pz - r.g.position.z, d2 = dx * dx + dz * dz;
      if (d2 > 900) continue; // only the ones near Eddy turn and breathe
      const want = d2 < 12 ? Math.atan2(dx, dz) - r.g.rotation.y : 0;
      r.p.rotation.y += Math.atan2(Math.sin(want - r.p.rotation.y), Math.cos(want - r.p.rotation.y)) * Math.min(1, dt * 4);
      deps.animate(r.p, dt);
    }
  }
  // for the minimap (js/minimap.js): what is worth a dot in this district
  function marks(key) { const t = towns.get(key); if (!t) return []; return [...t.venues.map((v) => ({ x: v.x, z: v.z, kind: v.kind, done: used(v.id), name: v.name, note: VERB[v.kind] })), ...t.locals.map((r) => ({ x: r.g.position.x, z: r.g.position.z, kind: 'npc', done: used(r.id), name: r.name, note: ACT_NAMES[r.act] }))]; }
  return { venue, locals, update, marks, kindOf, get errand() { return errand; } };
}
