import { K, M } from './schaal.js'; // (2026-12-06) bulk trade: kilos x K, fixed money x M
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
import { shoarmaOf } from './shoarma.js'; // De Zandwijk's shoarma zaken have their own patter
import { BLENDS, INGREDIENTS, blendOpenSt, ingOpen } from './economy.js';
import { makeBikeModel } from './bikes.js'; // the lost bike of a Kwijt favour
import { straatgek } from './straatgek.js'; // the funny ones: sixteen more people on the street
import { mergeStatic } from './richtex.js';
import { wijkgek } from './wijkgek.js'; // the ones who live in one district, and the ones who heard the news
import { createStraatkat, CATS, groundOf } from './straatkat.js'; // the lost cat of a Kwijt favour
import { LOCAL_CREW } from './sollicitanten.js';
import { buurtEnc } from './buurtenc.js'; // (2026-12-24) the neighbourhood's own random encounters // the locals who may come and work for Eddy

export const REP_OF = { lampas: 'vettenburg', nosh: 'hipster', docks: 'dokken', sand: 'zandwijk', haag: 'denkaas', spekbuurt: 'spekbuurt', uitjesbuurt: 'uitjesbuurt', kroketkade: 'kroketkade', komijn: 'kade' };
// (2026-12-06) the three buurten next to home and the Komijnstraat behind them (js/roam.js) are towns here too: their shop
// signs are venues and their pavements have locals, in their own voice (butchers, onions, fish; the Komijnstraat is home)
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const fmt = (n) => `W ${Math.round(n).toLocaleString('nl-NL')}`;

// ---------------------------------------------------------------- what a sign makes of a shop front
const VENUE_KINDS = [
  [/TOUWSLAGERIJ|PARKEERBEHEER/, 'winkel'],
  [/SHOARMA|GRILL|DÖNER|FRITUUR|SNACK|PATAT|BROODJE|BAKKERIJ|PANNENKOEK|STROOPWAFEL|HARING|VISHAL|FALAFEL|PITA|KROKET|KIBBELING|VISHANDEL|ROTI|BARA|UIT DE MUUR|SLAGERIJ|POELIER|ROOKWORST|GEHAKT|WORST|UIENSOEP|AUGURK|ZUURKOOL|POFFERTJES/, 'eten'],
  [/CAFE|CAFÉ|KROEG|THEEHUIS|SHISHA|HAVERMELK|KOMBUCHA|ZEEMANSHUIS|ANKER/, 'cafe'],
  [/GOKHAL|JACKPOT|CASINO|LOTTO/, 'gok'],
  [/SOUK|KRUIDENBAZAAR|DADELS|SCHEEPSHANDEL|ALBERT KUIPMARKT|TOKO/, 'kruid'],
  [/KAPPER|KNIP|BARBIER|FIETSENMAKER|YOGA|COWORKING|KOPERSMID|TUINCENTRUM|BOUWMARKT|WASSERETTE|STOMERIJ|BOOTVERHUUR/, 'dienst'],
];
const kindOf = (sign) => { for (const [re, k] of VENUE_KINDS) if (re.test(sign)) return k; return 'winkel'; };
const HOURS = { eten: [11, 26], cafe: [9, 26], gok: [12, 28], kruid: [8, 18], dienst: [9, 18], winkel: [9, 18] }; // 26 = 02:00
const open = (kind, h) => { const [a, b] = HOURS[kind]; return (h >= a && h < b) || (h + 24 >= a && h + 24 < b); };
const VERB = { eten: 'order something', cafe: 'koffie and gossip', gok: 'fruitautomaat', kruid: 'buy raw spice', dienst: 'step inside', winkel: 'have a look' };
const SNACK = { haag: ['a glass of white and a bitterbal, singular', 'a Haagse kakker on brown bread', 'an uitsmijter with a napkin made of linen'], lampas: ['a frikandel speciaal', 'a patatje oorlog', 'a kroket on white'], nosh: ['an oat-milk flat white and a vegan bitterbal', 'a sourdough tosti', 'avocado on spelt'], docks: ['a kibbeling', 'a broodje paling', 'a roti kip with kousenband', 'a broodje pom', 'a pastechi and a cup of dawet'], sand: ['a pita falafel', 'mint tea and a msemen', 'a broodje kip tandoori'], pijp: ['a broodje haring', 'a warm stroopwafel', 'a kapsalon'], almere: ['a pannenkoek met spek', 'a frikandel from the wall', 'a pancake the size of a tyre'], spekbuurt: ['a broodje warme rookworst', 'a gehaktbal with mustard', 'a slice of leverworst on the house, from the counter'],
  uitjesbuurt: ['a bowl of uiensoep', 'a zure bom from the barrel', 'a broodje haring with extra uitjes'],
  kroketkade: ['a kroket from the wall', 'a bakje kibbeling with ravigote', 'a broodje haring, Hollandse Nieuwe'],
  komijn: ['a krentenbol', 'a gevulde koek the size of a hubcap', 'a patatje met from the hoek'],
};
// (2026-12-06) behind the counter of a De Zandwijk shoarma zaak: loud, fast, always selling, always about the neighbours
const SHOARMA_SNACK = ['a broodje shoarma with knoflooksaus and sambal', 'a kapsalon, groot, met alles', 'a schotel shoarma with extra pita', 'a döner dürüm, sauce on the side, sauce on everything else', 'a falafel wrap and an ayran'];
const SHOARMA_PATTER = ['"Welkom, welkom! {sub} Not like next door. Next door is a crime."', '"Habibi! Sit! You want the big one? You want the big one."', '"Three Wilders! Three! Next door asks four and gives you three."',
  '"{sub} Ask anybody. Not him across the street, he lies."', '"Wollah, best knoflooksaus in Kaasland. My mother\'s recipe. My mother is from Utrecht, but still."'];
const SHOPKEEP = {
  haag: ['"Do you have an appointment? No? Then you are the first person today without one. How refreshing."', '"We do not discuss prices. We send a letter."', '"My family has had this shop since 1814. We are still deciding on the curtains."'],
  lampas: ['"Lampas? Never heard of them. Who is asking? Nobody is asking."', '"Cash only. The pin machine is in a Lampas pocket."', '"My grandfather sold here in 1952. Same prices. Same tiles."'],
  nosh: ['"Everything here is sustainably sourced, ethically framed and twelve euro."', '"We do a vinyl night on Tuesdays. Nobody comes. That is the point."', '"Have you tried oat? You look like you need oat."'],
  docks: ['"The fog came in at four and the customs left at five. Good day."', '"If a crate falls off a ship, it was always mine."', '"Rope, sailcloth, silence. Mostly silence."'],
  sand: ['"Sit, sit. Tea first, business after. Always tea first."', '"My cousin has a cousin who knows Ras al Gara. Everybody does."', '"Best dates in Kaasland. Second best in my brother\'s shop."'],
  pijp: ['"Terrace is full, inside is full, the bakfiets lane is full. Welcome to the Pijp."', '"Albert Kuip opens at nine. The pigeons at eight."', '"Students, tourists, chefs. And you, apparently."'],
  almere: ['"Free parking, love. Free parking everywhere. Nobody comes anyway."', '"We have everything in Almere. Except a reason."', '"The woonboulevard opened a new sofa wing. Very exciting."'],
  spekbuurt: ['"Lean? Lean is for the Herengracht. Here we say: a bit of fat, a bit of flavour."', '"The parkeerwachters eat here too. I give them the small gehaktbal."', '"My father was a slager, his father was a slager. My son does IT. Something with clouds."'],
  uitjesbuurt: ['"Yes, it smells of onions. Everything smells of onions. Even the cash."', '"Mevrouw Ui counts the barrels every morning. Out loud."', '"Zuur is good for you. My grandmother had pickles every day and lived to ninety-eight. Sour, but ninety-eight."'],
  kroketkade: ['"Kroket uit de muur: one euro fifty, no small talk, no plate. Perfect system."', '"The gulls steal a kibbeling every five minutes. I put it on the price."', '"Fresh herring came in this morning. The herring did not enjoy the trip."'],
  komijn: ['"You\'re Freddy\'s boy! Your father still owes me for a bike lamp. From 1998."', '"Rustig aan, rustig aan. This is the Komijnstraat, not the Kalverstraat."', '"Everybody on this street knows your business. Mostly before you do."'],
};
const GOSSIP = {
  haag: ['The ministries order lunch at eleven and discuss it until two. Whoever makes the lunch hears everything.', 'De Nette Heeren had the tram moved. It rang during a speech.'],
  lampas: ['Jan van Kaas has his frikandellen flown in, they say. From Venlo.', 'The Lampas lost a van on the Dam. Parked it on a tram line.'],
  nosh: ['The Noshgey are opening a kombucha bar in a church. Again.', 'Goeroe Granola walks barefoot to the ferry. Every day. In winter.'],
  docks: ['De Abdavis counts his containers twice. Then he counts the people counting.', 'A freighter came in light last night. Nobody unloaded. Interesting.'],
  sand: ['The caravan came in from the west. Ras al Gara sends his greetings, and a bill.', 'The souk keeps a second price list. For people who ask nicely.'],
  pijp: ['Half the kitchens here are short on shoarma spice. They pay well for spoed.', 'The Kuipmarkt cheese man has opinions about your father. Good ones.'],
  almere: ['Hans and Conny from Blokaas watch the road with binoculars. All day.', 'The kringloop has a shoarma grill for W 30. It still smells of 1994.'],
  spekbuurt: ['Manager Kees writes tickets in his sleep. His wife found one on the fridge.', 'The Lampas keep their knives at the shoarma place. Not for the meat.'],
  uitjesbuurt: ['The Lampas hide the takings in the onion barrels. Nobody looks in an onion barrel.', 'Mevrouw Ui pays her rent in pickles. The landlord has stopped complaining.'],
  kroketkade: ['The Lampas fry their snacks in last month\'s oil. You can smell it on the water.', 'A tjalk drops something at the quay every Thursday night. Not herring.'],
  komijn: ['The studentenhuis at number 40 has eleven students and one pan. They eat a lot of shoarma.', 'They say Freddy once sold peper to the Queen. The old one. She paid cash.'],
};

// ---------------------------------------------------------------- the locals: who stands where in each district
const L = (o) => mk({ calm: 0.8, ...o });
const LOCALS = {
  haag: [
    { name: 'Ambtenaar Rutger-Jan', act: 'chat', look: L({ skin: 0xf0c8a8, hair: 0x8a6a4a, hs: 'slick', glasses: 1, body: 'slim', shirt: 0xe8eef4, jacket: 0x2a3448, pants: 0x2a3448 }),
      hi: ['I am not at liberty to say what I do. Also, I am not sure what I do.', 'We had a meeting about the meetings. There will be a report. About fewer reports.'] },
    { name: 'Freule Adelheid', act: 'errand', look: L({ fem: 1, skin: 0xf2d0b8, hair: 0xd8d4cc, hs: 'big', body: 'slim', shirt: 0xf2e8d0, jacket: 0x1f5a34, pants: 0x3a3a40, skirt: 0x3a3a40 }),
      hi: ['You walk very fast for somebody who is not being chased, young man.', 'The gentlemen of the golf club? I was married to two of them. At different times. Mostly.'] },
    { name: 'Lobbyist Bouke', act: 'tip', look: L({ skin: 0xe8b896, hair: 0x3a2a1e, hs: 'slick', body: 'stocky', shirt: 0xf4f2ec, jacket: 0x14284a, pants: 0xb8a888 }),
      hi: ['I represent sugar, gravel and one airline. What do you represent?', 'I never pass on a rumour. I host it.'] },
    { name: 'Haringman Sjaan', act: 'buyer', look: L({ fem: 1, skin: 0xe8b896, hair: 0xe8c860, hs: 'big', body: 'fat', shirt: 0xf4f2ec, jacket: 0x2a4a8a, pants: 0x2a2a30 }),
      hi: ['Ministers eat it by the tail like everybody else. Then they wipe their hands on a law.', 'You want onions with that? In Den Kaas they whisper it. "Onions."'] },
    { name: 'Demonstrant Teun', act: 'chat', look: L({ skin: 0xd8a880, hair: 0x6a5a4a, hs: 'long', beard: 0x6a5a4a, body: 'slim', shirt: 0xc8402a, jacket: 0x4a5a3a, pants: 0x3a3a30, hat: 'beanie', hatC: 0x3a6a4a }),
      hi: ['I have been protesting here since Tuesday. I forgot the sign, so nobody knows what about.', 'They wave at me from the Torentje. I hate that. It is so polite.'] },
    { name: 'Tourist Hiroko', act: 'directions', look: L({ fem: 1, skin: 0xf0d0a8, hair: 0x1a1210, hs: 'normal', body: 'slim', shirt: 0xf2d23a, jacket: 0x3a5a8a, pants: 0x2a2a30 }),
      hi: ['Excuse me. Which one is the king? I have photographed eleven men in blue suits.', 'The little tower is very little. It is my favourite.'] },
  ],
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
    { name: 'Ome Rachid', act: 'tip', look: L({ skin: 0xc8946a, hair: 0xd8d4cc, hs: 'buzz', beard: 0xd8d4cc, body: 'stocky', robe: 0.66, shirt: 0x8a7a64, jacket: 0x8a7a64, skirt: 0x8a7a64, pants: 0x8a7a64, hat: 'kufi', hatC: 0xf4f2ec }),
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
  spekbuurt: [
    { name: 'Slager Ton', act: 'buyer', look: L({ skin: 0xf0b8a0, hair: 0xb8b0a0, hs: 'buzz', stache: 1, body: 'fat', shirt: 0xf4f2ec, jacket: 0xf4f2ec, pants: 0x3a3a40 }),
      hi: ['Rookworst kruiden. Mine come from a bag that says "kruiden". That is all it says.', 'Forty kilos of gehakt on a Saturday. And every ball needs nootmuskaat.'] },
    { name: 'Parkeerwachter Joop', act: 'tip', look: L({ skin: 0xe8c0a0, hair: 0x3a2a1e, hs: 'normal', body: 'stocky', hat: 'peaked', hatC: 0x1a2a4a, shirt: 0x1a2a4a, jacket: 0xd8e020, pants: 0x1a1a22 }),
      hi: ['I see every car on this street. And every man who gets out of a car. And where he goes.', 'Manager Kees wants forty tickets a day. I write thirty-nine. That is my rebellion.'] },
    { name: 'Buurvrouw Ans', act: 'chat', look: L({ fem: 1, skin: 0xf2d0b8, hair: 0xd8d0c8, hs: 'big', glasses: 1, body: 'stocky', shirt: 0x8a6a9a, jacket: 0x5a4a6a, pants: 0x3a3a40, skirt: 0x3a3a40 }),
      hi: ['I have looked out of that window for thirty years. I know who you are, Eddy Jr.', 'The butcher gives me the ends of the worst. For the cat. I don\'t have a cat.'] },
    { name: 'Bezorger Ricky', act: 'errand', look: L({ skin: 0xc8946a, hair: 0x1a1210, hs: 'buzz', body: 'slim', shirt: 0xe8202a, jacket: 0xe8202a, pants: 0x1a1a1a, hat: 'ballcap', hatC: 0xe8202a }),
      hi: ['Seven orders, one scooter, a flat tyre. Life of a bezorger.', 'Two minutes to the poelier or the customer gives me one star. One!'] },
  ],
  uitjesbuurt: [
    { name: 'Mevrouw Ui\'s neef Dennis', act: 'buyer', look: L({ skin: 0xf0c8a8, hair: 0x8a5a3a, hs: 'normal', stubble: 1, body: 'stocky', shirt: 0x6a8a4a, jacket: 0x4a5a3a, pants: 0x3a3428 }),
      hi: ['Tante wants a blend for the uiensoep. "Not too spicy, not too boring." Good luck.', 'I peel twenty kilos of onions before nine. I have not cried since 2015. No tears left.'] },
    { name: 'Augurken-Alie', act: 'tip', look: L({ fem: 1, skin: 0xf0c0a0, hair: 0x9a8a7a, hs: 'big', body: 'fat', shirt: 0xf4f2ec, pants: 0x2a3a5a, skirt: 0x2a3a5a, sleeves: 'short' }),
      hi: ['From my cellar I hear everything through the grate. Everything.', 'Pickles keep. Secrets keep. I keep both.'] },
    { name: 'Toerist Hiroshi', act: 'directions', look: L({ skin: 0xf0d0a8, hair: 0x1a1210, hs: 'normal', glasses: 1, body: 'slim', shirt: 0xf4f2ec, jacket: 0x3a5a8a, pants: 0xc8b898, hat: 'ballcap', hatC: 0xf4f2ec }),
      hi: ['Sumimasen! The famous street of onions? I think I am in it. It smells like it.', 'I came to see the canals. Everyone gives me directions to a different canal.'] },
    { name: 'Opa Joop', act: 'chat', look: L({ skin: 0xe8c0a0, hair: 0xf2f0ea, hs: 'normal', body: 'slim', shirt: 0x7a6a5a, jacket: 0x4a4a4a, pants: 0x4a4a4a, hat: 'fedora', hatC: 0x3a3a3a }),
      hi: ['The Uitjesbuurt was all onion cellars once. Now it is half onion cellars. Progress.', 'Your grandfather sold me peper by the scoop. Honest scoops. Not like now.'] },
  ],
  kroketkade: [
    { name: 'Visboer Klaas', act: 'buyer', look: L({ skin: 0xe0b090, hair: 0xd8d4cc, hs: 'normal', beard: 0xd8d4cc, body: 'big', shirt: 0xf4f2ec, jacket: 0x1a3a5a, pants: 0x1a2a3a, hat: 'beanie', hatC: 0x1a3a5a }),
      hi: ['Kibbeling batter needs kruiden. Proper ones. Not that grey Lampas sand.', 'The herring comes in on Monday, the tourists on Tuesday, the gulls every day.'] },
    { name: 'Schipper Marjan', act: 'tip', look: L({ fem: 1, skin: 0xe8b896, hair: 0xc89a5a, hs: 'long', body: 'slim', shirt: 0x1a2a4a, jacket: 0xf2c31a, pants: 0x2a2a30 }),
      hi: ['I steer the rondvaart past here twelve times a day. I see who goes in the back of the snackbar.', 'From the water you see everything. Nobody ever looks at the boat.'] },
    { name: 'Hengelaar Gerrit', act: 'chat', look: L({ skin: 0xd8a880, hair: 0x6a5a4a, hs: 'buzz', stubble: 1, body: 'stocky', shirt: 0x5a6a3a, jacket: 0x3a4a2a, pants: 0x3a3a30, hat: 'beanie', hatC: 0x5a6a3a }),
      hi: ['Twenty years fishing in this gracht. I caught three bikes, a shopping cart and a Lampas phone.', 'The fish here are smarter than the tourists. They avoid the kroketten.'] },
    { name: 'Frituur-Fenna', act: 'errand', look: L({ fem: 1, skin: 0xf2d0b8, hair: 0xe8c860, hs: 'big', body: 'stocky', shirt: 0xf4f2ec, pants: 0x1a1a1a, skirt: 0x1a1a1a, sleeves: 'short' }),
      hi: ['The kroket wall is empty and the delivery man is lost. Again.', 'Ravigote, mayo, curry, joppie. I sell sauce with a bit of snack.'] },
  ],
  komijn: [
    { name: 'Wijkverpleegkundige Ria', act: 'chat', look: L({ fem: 1, skin: 0xf0c8a8, hair: 0x6a4a3a, hs: 'normal', body: 'slim', shirt: 0x6ab0d8, jacket: 0x2a4a7a, pants: 0x2a2a30 }),
      hi: ['Six visits before lunch. The stairs in this street are a gym membership.', 'Mevrouw Prins asked about your spice. She asks about everything. She is ninety.'] },
    { name: 'Klusjesman Ferry', act: 'errand', look: L({ skin: 0xe8b896, hair: 0x5a3a24, hs: 'buzz', stubble: 1, body: 'big', shirt: 0x3a5a8a, jacket: 0x3a5a8a, pants: 0x4a4a3a, hat: 'ballcap', hatC: 0xe8a020 }),
      hi: ['A leak at number 12, a stuck window at 30, a door at 44. And my van has a flat.', 'I fix everything in this street except the street.'] },
    { name: 'Student Noor', act: 'buyer', look: L({ fem: 1, skin: 0xc8946a, hair: 0x1a1210, hs: 'curly', body: 'slim', shirt: 0xe8c040, jacket: 0x3a3a40, pants: 0x2a3a5a }),
      hi: ['Our studentenhuis does one big shoarma night a week. Eleven people. One budget.', 'I study food science. Your father\'s blend is basically my thesis.'] },
    { name: 'Handhaver Sem', act: 'tip', look: L({ skin: 0xc8946a, hair: 0x1a1210, hs: 'buzz', body: 'stocky', hat: 'peaked', hatC: 0x1a1a22, shirt: 0xe8eef4, jacket: 0x1a1a22, pants: 0x1a1a22 }),
      hi: ['Gemeente Kaasland, Handhaving. I write bikes, dogs and terraces. Not you. Yet.', 'I hear things on my round. Some of it I am even allowed to repeat.'] },
    { name: 'Kees met de hond', act: 'chat', look: L({ skin: 0xe0b090, hair: 0xb8b0a2, hs: 'normal', glasses: 1, body: 'stocky', shirt: 0xe8e0c8, jacket: 0x6a5a3a, pants: 0x4a4a3a }),
      hi: ['Twice round the block, three times on Sunday. The dog decides.', 'There used to be a smid here, then a videotheek, now a poke bowl. The dog liked the smid.'] },
  ],
};
const ACT_NAMES = { directions: 'directions', buyer: 'buys a kilo', tip: 'knows things', errand: 'needs a hand', chat: 'say hoi' };

// ---------------------------------------------------------------- buurtbewoners: ordinary people on every street of a district
// (2026-12-04 "add npcs to all streets"). Built from a handful of looks, named and voiced per district, so each street of the
// three has a few people standing about: a chat that warms the buurt, now and then someone who buys a kilo.
const XLOOKS = [
  L({ skin: 0xf0c8a8, hair: 0x8a6a4a, hs: 'normal', body: 'slim', shirt: 0x5a7a9a, jacket: 0x2a3a4a, pants: 0x3a3a40 }),
  L({ fem: 1, skin: 0xe8b896, hair: 0x3a2a1e, hs: 'long', body: 'slim', shirt: 0xc85a4a, pants: 0x2a2a30, skirt: 0x2a2a30 }),
  L({ skin: 0xc8946a, hair: 0x1a1210, hs: 'buzz', stubble: 1, body: 'stocky', shirt: 0x2a2a2a, jacket: 0x6a5a3a, pants: 0x3a3428 }),
  L({ fem: 1, skin: 0xf2d0b8, hair: 0xd8c890, hs: 'big', body: 'stocky', shirt: 0x7a9a5a, jacket: 0x4a5a3a, pants: 0x4a4a4a }),
  L({ skin: 0xe0b090, hair: 0xb8b0a2, hs: 'normal', stache: 1, glasses: 1, body: 'big', shirt: 0xe8e0c8, jacket: 0x5a4a3a, pants: 0x4a4a3a, hat: 'fedora', hatC: 0x3a3a3a }),
  L({ fem: 1, skin: 0xb8845a, hair: 0x1a1210, hs: 'curly', body: 'slim', shirt: 0xe8c040, pants: 0x2a3a5a }),
  L({ skin: 0xf2c4a8, hair: 0xe8d090, hs: 'long', body: 'slim', shirt: 0x3a6a4a, pants: 0x5a4a3a, hat: 'beanie', hatC: 0xc8402a }),
  L({ fem: 1, skin: 0xf0c0a0, hair: 0x9a8a7a, hs: 'big', glasses: 1, body: 'fat', shirt: 0x8a5a7a, jacket: 0x5a3a5a, pants: 0x3a3a40, skirt: 0x3a3a40 }),
];
const XNAMES = ['Buurman Henk', 'Mevrouw De Boer', 'Jeroen', 'Sanne', 'Ahmed', 'Tante Riet', 'Kees de Klusser', 'Fatima', 'Opa Wim', 'Lieke', 'Mo', 'Ingrid', 'Bas', 'Yasmina'];
const XLINES = {
  haag: ['Nobody runs here. If you run, somebody writes it down.', 'My neighbour is a minister. His recycling is a disgrace.', 'We do not say "no" in this street. We say "interesting".'],
  lampas: ['Forty years in Oude Kaaswijk. The frituurvet is in my lungs now. Like a tattoo.', 'The Lampas park on the stoep. On my stoep. With my plants on it.', 'Patat, met. Always met. Anything else is for tourists.'],
  nosh: ['My rent went up because a coffee bar opened. The coffee bar went up because of me.', 'The ferry is free. The coffee on the other side is nine euro.', 'We had a neighbourhood meeting about oat milk. It got heated.'],
  docks: ['Smell that? Diesel, herring and secrets. Home sweet home.', 'Don\'t ask what is in the containers. Nobody asks. Nobody knows. Everybody knows.', 'The cranes sing at night. Or that is the Abdavissies. Hard to tell.'],
  sand: ['Every shop on this street is somebody\'s cousin. Including the police station.', 'Ramadan, Koningsdag, Keti Koti: this street celebrates everything twice.', 'The Paravim came, the Paravim stayed, the Paravim opened a bakery. Good bread, honestly.'],
  pijp: ['They turned the bakery into a brunch place. The brunch place sells bread. From a bakery.', 'My terrace chair has been in the same spot since 1987. Rain or shine.', 'Bike, bike, bakfiets, bike, tourist on a bike, bike. That is the Pijp.'],
  almere: ['I moved here for the space. Now I have space. Lots of it. Too much, really.', 'Everything is new here. Even the old people are new.', 'The A6 hums like a fridge. You stop hearing it after ten years.'],
  spekbuurt: ['Paid parking on my own street. I park three streets away and walk home past my own spot.', 'The smell of rookworst in the morning. Better than coffee. Cheaper too.', 'Kees writes tickets for bikes now. Bikes!'],
  uitjesbuurt: ['You get used to the onions. After about eleven years.', 'My washing smells of zuurkool. My husband likes it. I do not like my husband.', 'Every Friday the whole street smells of uiensoep. We call it perfume.'],
  kroketkade: ['The gulls here are bigger than my dog. And braver.', 'Kroket at ten in the morning is breakfast. At eleven it is a habit.', 'I live on a woonboot. The rent is cheap. The floor moves.'],
  komijn: ['The Komijnstraat: two bakers, a toko, a kapper and everybody\'s business.', 'My bike was stolen twice this year. The same bike. It came back once.', 'Freddy\'s boy! Tell your father the bitterballen at De Hoek are still better than his.'],
};
// ---------------------------------------------------------------- random encounters while Eddy walks a district (every minute or two):
// somebody walks up to him with something. kind -> who, what they say, the choices and what each does.
const HEAT_OF = { lampas: 'lampas', nosh: 'noshgey', docks: 'abdavissies', sand: 'paravim', spekbuurt: 'lampas', uitjesbuurt: 'lampas', kroketkade: 'lampas' };
const ENC = [
  { id: 'wallet', w: 3, look: XLOOKS[1], who: 'A passer-by', line: 'Excuse me! Did you drop this? A wallet. Fat one. With a photo of a man who looks very sad.', opts: ['"Not mine. Hand it in at the politiebureau."', '"Yes, mine. Thanks." (keep it)'], res: [{ rep: 3, say: 'Honest man! You don\'t see that every day in this buurt.' }, { money: 40, rep: -3, say: 'Hm. You don\'t look like the man in the photo. But okay.' }] },
  { id: 'pickpocket', w: 3, look: XLOOKS[6], who: 'Zakkenroller', line: '(A kid bumps into you, says "sorry meneer", and is already walking off fast. Your pocket feels lighter.)', opts: ['Grab his collar', 'Let him go'], res: [{ money: 15, rep: 2, say: 'OK OK OK! Here, your money. And a bit extra. Don\'t tell my mother.' }, { money: -25, say: '(Twenty-five Wilders lighter. The buurt saw nothing. The buurt never sees anything.)' }] },
  { id: 'toll', w: 2, gang: true, look: XLOOKS[2], who: '{gang}-jongen', line: 'Hey. Spice man. This is {gang} street. Walking here costs. Twenty Wilders, and you keep walking.', opts: ['Pay W 20', '"Walk away while you still can."'], res: [{ money: -20, say: 'Smart. See you tomorrow. Same price. Maybe.' }, { heat: 3, rep: 2, say: 'Big talk. The {gang} will remember this. (He backs off. The shopkeepers smile at you.)' }] },
  { id: 'selfie', w: 2, look: XLOOKS[5], who: 'A tourist', line: 'Oh my god, are you a real Kaasterdammer? Can I get a picture? With the canal? And the bike? And you looking grumpy?', opts: ['Pose grumpily', '"No photos."'], res: [{ rep: 1, say: 'PERFECT. So authentic. My followers will lose it.' }, { say: 'Even the "no" was so Dutch. I love it here.' }] },
  { id: 'spicedeal', w: 2, look: XLOOKS[4], who: 'A man in a long coat', line: 'Psst. Komijn. Fell off a ship. Five kilo, thirty Wilders, no questions, no receipt, no ship.', opts: ['Buy it (W 30)', 'Walk on'], res: [{ money: -30, stock: ['komijn', 5], say: 'Pleasure. I was never here. Neither was the komijn.' }, { say: 'Your loss. Tomorrow it will be paprika. Maybe.' }] },
  { id: 'fietser', w: 2, look: XLOOKS[3], who: 'A fietser', line: '(A bike swerves round you, bell ringing.) KIJK UIT JOH! This is a FIETSPAD! Was a fietspad. Is a fietspad in my heart!', opts: ['"Sorry!"', 'Ring an imaginary bell back'], res: [{ rep: 1, say: 'Hmpf. Sorry accepted. Look left AND right, tourist.' }, { say: '(She shouts something about tourists that the wind takes away.)' }] },
  { id: 'oma', w: 2, look: XLOOKS[7], who: 'An oma with shopping', line: 'Jongen, would you carry this bag to my door? It is only three floors up. Steep Kaasterdam stairs. No lift. Since 1890.', opts: ['Carry it', '"Sorry, no time."'], res: [{ rep: 3, money: 5, say: 'Such a nice boy. Here, five Wilders, and a stroopwafel. Don\'t tell your mother you ate it before dinner.' }, { rep: -1, say: 'In my day young men carried things. Now they carry phones.' }] },
  { id: 'busker', w: 1, look: XLOOKS[0], who: 'A street musician', line: '(He plays "Tulpen uit Kaasterdam" on an accordion, badly, looking straight at you.) Request? Ten Wilders a song, twenty to stop.', opts: ['Tip W 10', 'Pay W 20 to stop'], res: [{ money: -10, rep: 1, say: 'For you, maestro: "Ik hou van Holland." With feeling.' }, { money: -20, rep: 2, say: 'Fair. Fair. The whole street thanks you. (Applause from a window.)' }] },
  ...straatgek(XLOOKS, L), ...wijkgek(XLOOKS, L),
  ...buurtEnc(L), // (2026-12-24) moments that belong to one quarter (js/buurtenc.js): at = the towns where they happen
];


export function createWijkLeven(deps) {
  const { THREE, state } = deps;
  const S = () => { const day = (deps.day && deps.day()) | 0; if (!state.wijkleven || state.wijkleven.day !== day) state.wijkleven = { day, used: {}, gok: 0 }; return state.wijkleven; };
  const used = (k) => !!S().used[k], use = (k) => { S().used[k] = 1; deps.save(); };
  const ground = groundOf(deps.solids || []);
  const pay = (n) => { if (state.money < n) { deps.toast('GEEN GELD', `You need ${fmt(n)}.`, 2); return false; } deps.addMoney(-n); return true; };
  const rep = (key, d, why) => { if (REP_OF[key] && deps.rep) deps.rep(REP_OF[key], d, why); };
  const perksOf = (key) => (REP_OF[key] && deps.perks ? deps.perks(REP_OF[key]) : null) || { kruidMul: 0.85, kruidKg: 1, feest: false, warn: false }; // the buurt's standing on the kruid shop's price (js/buurtrep.js perks)
  const E = 'Eddy Jr.';
  const talk = (name, lines, done) => deps.dialogue(lines.map((l) => (Array.isArray(l) ? l : [name, l])), done);
  let errand = null; // { from, to venue, t }
  const towns = new Map(); // key -> { venues: [], locals: [] }
  const T = (key) => towns.get(key) || (towns.set(key, { venues: [], locals: [], spots: [] }), towns.get(key));

  // ---------------------------------------------------------------- gunsten: favours from the locals (design 3-district-favours, first slice)
  // Two named locals a day in every town with a buurt (REP_OF) have a favour: an orange "!" over them and an orange ring on the
  // minimap. One runs at a time, on foot, so the day plan is untouched. What they pay is buurt standing (js/buurtrep.js perks).
  const hsh = (s) => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); };
  const FEEST = { by: 22, last: 20.5, van: 25, mul: 1.3, rep: 8, late: -2, why: ['A birthday', 'A bruiloft', 'A pensioenfeest', 'A 50th (Sarah doll and all)', 'A housewarming', 'A koperen bruiloft'] }; // (slice 2) not offered after half past eight; the van within 25 m of the door
  const hiredHere = (key, name) => { const L = LOCAL_CREW[REP_OF[key]]; return !!(L && L.who === name && deps.hired && deps.hired(L.local)); }; // he mixes for Eddy now: not on his street
  let fav = null; // { kind, key, from (local id), name, t, stage, to venue, part, x, z (search centre) }
  const repTier = (key) => (deps.repOf ? deps.repOf(key) : 0);
  const kindsAt = (key) => { const v = repTier(key); return v < -25 ? ['ruzie'] : v < 10 ? ['kwijt'] : ['kwijt', 'ophalen', 'ruzie']; }; // Gehaat/Gewantrouwd: only a Ruzie ("prove you're not a stooge"); Onbekend: Kwijt; Bekend gezicht up: all three
  const giverMemo = {};
  function givers(key) { // two of the district's named locals, seeded by the day
    const ns = (LOCALS[key] || []).slice(0, deps.low ? 4 : 6).map((c) => c.name).filter((q) => !hiredHere(key, q)), d = `${S().day}:${ns.length}`, m = giverMemo[key]; if (m && m.d === d) return m.n;
    const h = hsh(key + S().day), n = [];
    if (REP_OF[key] && ns.length) { n.push(ns[h % ns.length]); if (ns.length > 1) n.push(ns[(h % ns.length + 1 + (h >> 4) % (ns.length - 1)) % ns.length]); }
    giverMemo[key] = { d, n }; return n;
  }
  const gOpen = (r) => !fav && !errand && givers(r.key).includes(r.name) && !used('gunst:' + r.id);
  // a Feestje: the first giver of the day in a Gerespecteerd buurt, every other day, until half past eight, one a day in all of Kaasland
  const feestAt = (r) => perksOf(r.key).feest && !used('feestje') && deps.hour() <= FEEST.last && givers(r.key)[0] === r.name && (hsh(r.key) + S().day) % 2 === 0;
  const gKind = (r) => { if (feestAt(r)) return 'feestje'; const ks = kindsAt(r.key); return ks[(hsh(r.id) + S().day) % ks.length]; };
  const GPART = ['oven thermostat', 'spare shop key', 'box of bike lights', 'roll of kassabon paper', 'pressure cooker valve', 'pair of reading glasses', 'parcel from the post'];
  const RUZIE = [ // {A} and {B}: two venues (or two neighbours); ev[0] says A is right, ev[1] B, ev[2] both a bit
    { what: '{A} says {B} pinched its knoflooksaus recipe. {B} says it is their oma\'s.', ev: ['I saw {B}\'s cook buy six tubs at {A} last week and carry them in the back door.', '{B}\'s oma sold that saus at the Koningsdag stall in 1988. My father still talks about it.', 'They both buy it from the same groothandel. Same tub, different sticker.'] },
    { what: '{A} says the terrace of {B} is on its stoep. {B} says it was the other way round first.', ev: ['The gemeente painted the line in May. {B} moved the paint pot the same night.', '{A} put out two extra tables in March. They were never there before.', 'The line is under a puddle. Nobody knows. Nobody has known since 1974.'] },
    { what: '{A} says the delivery scooter of {B} blocks its door every lunch. {B} says it is not even theirs.', ev: ['Twelve to two, every day, right across the door. I timed it. It has the {B} sticker.', 'That scooter? That is the nephew of {A}. Same helmet, same sticker, wrong shop.', 'They both park there. They both shout. Then they eat each other\'s fries.'] },
  ];
  const GANG = { haag: 'Nette Heeren', lampas: 'Lampas', nosh: 'Noshgey', docks: 'Abdavissies', sand: 'Paravim', spekbuurt: 'Lampas', uitjesbuurt: 'Lampas', kroketkade: 'Lampas', komijn: 'Lampas' };
  const gTown = (key) => T(key), gLocal = (key, id) => T(key).locals.find((r) => r.id === id);
  const near = (vs, x, z, a, b) => vs.filter((v) => { const d = Math.hypot(v.x - x, v.z - z); return d > a && d < b; });
  const gDone = () => { const f = fav; fav = null; deps.route(null); if (bikeM) bikeM.visible = false; if (kat) kat.hide(); return f; };
  function payFav(f, money, d, why) { if (money) deps.addMoney(money); rep(f.key, d, why); if (deps.favour && REP_OF[f.key]) deps.favour(REP_OF[f.key]); deps.beep(784, 0.12, 'triangle', 0.05); setTimeout(() => deps.beep(1047, 0.16, 'triangle', 0.05), 130); deps.save(); }
  // ---- the lost bike: one parked omafiets from js/bikes.js, built the first time and moved to wherever it was left
  let bikeM = null;
  function bikeAt(x, z, h) {
    if (!bikeM) { bikeM = makeBikeModel(THREE, 0, 0x2f4a5a, { trim: 0xefe3c8 }); bikeM.traverse((o) => { o.castShadow = false; if (o.isLine) o.visible = false; }); mergeStatic(bikeM); deps.scene.add(bikeM); // it stands still: one mesh a material like the rack bikes (main.js), no spokes, no shadow
      deps.addInteract({ obj: bikeM, pos: () => bikeM.position, r: 1.8, enabled: () => !!(fav && fav.kind === 'kwijt' && !fav.stage && bikeM.visible && deps.here() && deps.here().key === fav.key && !deps.busy() && !deps.riding()), label: () => 'Pak de fiets', act: () => {
        fav.stage = 1; bikeM.visible = false; const r = gLocal(fav.key, fav.from); if (r) deps.route(r.g.position.x, r.g.position.z, fav.name); deps.beep(1320, 0.05, 'sine', 0.04); setTimeout(() => deps.beep(1660, 0.06, 'sine', 0.04), 70); // tring tring
        deps.toast('GEVONDEN', `${fav.name}'s bike. Wheel it back to ${fav.name}.`, 2.4); } }); }
    bikeM.position.set(x, 0, z); bikeM.rotation.y = h; bikeM.visible = true;
  }
  // ---- or the lost cat (js/straatkat.js): walk up to her, running scares her off
  let kat = null;
  const she = (c) => (c.he ? ['He', 'him', 'he'] : ['She', 'her', 'she']);
  function katAt(cat, x, z, circle) {
    if (!kat) { kat = createStraatkat({ THREE, scene: deps.scene, player: deps.player, solids: deps.solids || [], beep: deps.beep, landed: (tired) => { if (fav && fav.cat && !fav.stage) deps.toast(tired ? 'BUITEN ADEM' : fav.cat.he ? 'WEG IS HIJ' : 'WEG IS ZE', tired ? `${fav.cat.n} has had enough. ${she(fav.cat)[0]} sits down and waits.` : `You scared ${fav.cat.n}. Walk up to ${she(fav.cat)[1]}, don't run.`, 2.4); } });
      deps.addInteract({ obj: kat.group, pos: () => kat.pos, r: 1.8, enabled: () => !!(fav && fav.cat && !fav.stage && kat.mode === 'sit' && deps.here() && deps.here().key === fav.key && !deps.busy() && !deps.riding()), label: () => `Pak ${fav.cat.n}`, act: () => {
        fav.stage = 1; kat.carry(); const r = gLocal(fav.key, fav.from); if (r) deps.route(r.g.position.x, r.g.position.z, fav.name);
        deps.toast('GEVONDEN', `${fav.cat.n} climbs on your shoulder. Back to ${fav.name}.`, 2.4); } }); }
    kat.place(cat, x, z, circle);
  }
  let lastRuzie = null; // (for the driver: which verdict was the fair one)
  const big = () => { const cs = document.getElementById('choices'); if (cs) for (const b of cs.children) b.style.cssText += ';min-height:48px;min-width:140px;font-size:17px;font-weight:700'; }; // the favour cards get big buttons (tablet thumbs)
  function offer(r, force) { // the one card: what they need, Doe ik / Niet nu
    const want = force === 'kat' || force === 'fiets' ? force : null; if (want) force = 'kwijt'; const key = r.key, nm = r.name, shut = !gTown(r.key).venues.some((v) => v.kind !== 'gok' && open(v.kind, deps.hour())), k0 = force || gKind(r), kind = k0 === 'ophalen' && shut ? 'kwijt' : k0, first = nm.split(' ').pop(), low = repTier(key) < -25;
    const go = (line, cb) => { deps.choice(`${nm} · gunst`, line, ['Doe ik', 'Niet nu'], (i) => { if (i !== 0) { r.later = true; return; } if (errand) return talk(nm, ['Finish your boodschap first, Eddy. One thing at a time.']); use('gunst:' + r.id); cb(); }); big(); };
    const pre = low ? `<i>"Prove you're not a ${GANG[key] || 'gang'} stooge."</i> ` : '';
    if (kind === 'feestje' && !feestje(r, first)) return offer(r, 'kwijt');
    if (kind === 'feestje') return;
    if (kind === 'kwijt') {
      const sp = (gTown(key).spots || []).filter((p) => { const d = Math.hypot(p.x - r.g.position.x, p.z - r.g.position.z); return d > 30 && d < 130; }), p = sp.length ? pick(sp) : { x: r.g.position.x + 20, z: r.g.position.z };
      const { x: bx, z: bz } = ground.near(p.x + (p.free ? 0 : 2.2), p.z, 0.45), a = Math.random() * 7, o = Math.random() * 18, cx = bx + Math.cos(a) * o, cz = bz + Math.sin(a) * o; // the bike is somewhere in a 30 m circle round the hint
      const lm = gTown(key).venues.reduce((b, v) => (!b || Math.hypot(v.x - bx, v.z - bz) < Math.hypot(b.x - bx, b.z - bz) ? v : b), null);
      const h2 = hsh(r.id) + S().day * 7, cat = (want ? want === 'kat' : (hsh(r.id) + S().day) % 2 === 0) ? CATS[h2 % CATS.length] : null; // a cat one time, a bike the next
      if (cat) return go(`${pre}<b>${cat.n}</b> got out again! ${cat.d[0].toUpperCase() + cat.d.slice(1)}. ${she(cat)[0]} was ${lm ? `by <b>${lm.name}</b>` : 'down the street'} just now. Walk up to ${she(cat)[1]} slowly, ${she(cat)[2]} hates running. Bring ${she(cat)[1]} home in <b>3 minutes</b>? W 100 and ${pick(SNACK[key] || SNACK.lampas)} on me.`, () => {
        katAt(cat, bx, bz, { x: cx, z: cz, r: 30 }); fav = { kind: 'kwijt', cat, key, from: r.id, name: nm, t: 180, stage: 0, x: cx, z: cz, hint: `${lm ? `last seen by ${lm.name}` : 'look in the circle on the map'}. Walk, don't run.` };
        deps.route(cx, cz, `zoek ${cat.n}`); deps.toast('GUNST · KWIJT', `${cat.n}: ${lm ? `last seen by ${lm.name}. ` : ''}Look in the circle on the map and listen. Walk, don't run.`, 3.6); });
      return go(`${pre}My fiets is gone. Blue omafiets, cream mudguards, a bell that sticks. I had it ${lm ? `by <b>${lm.name}</b>` : 'down the street'}, I think. Bring it back in <b>3 minutes</b>? W 100 and ${pick(SNACK[key] || SNACK.lampas)} on me.`, () => {
        bikeAt(bx, bz, Math.random() * 6); fav = { kind: 'kwijt', key, from: r.id, name: nm, t: 180, stage: 0, x: cx, z: cz, hint: lm ? `Last seen by ${lm.name}: look in the circle on the map.` : 'Look in the circle on the map.' };
        deps.route(cx, cz, `${first}'s fiets`); deps.toast('GUNST · KWIJT', fav.hint, 3); });
    }
    if (kind === 'ophalen') {
      const vs = gTown(key).venues.filter((v) => v.kind !== 'gok' && open(v.kind, deps.hour())), nv = near(vs, r.g.position.x, r.g.position.z, 25, 140), to = nv.length ? pick(nv) : pick(vs); // (all shut: offer() made it a Kwijt)
      const part = GPART[hsh(r.id + S().day) % GPART.length];
      return go(`${pre}My <b>${part}</b> is waiting at <b>${to.name}</b>. Fetch it and bring it back to me, <b>2 minutes</b> there and back? W 120.`, () => {
        fav = { kind: 'ophalen', key, from: r.id, name: nm, t: 120, stage: 0, to, part }; deps.route(to.x, to.z, to.name); deps.toast('GUNST · OPHALEN', `${to.name}, then back to ${nm}.`, 2.4); });
    }
    // ruzie: two venues (or two neighbours) shouting, one line of evidence, then Eddy's verdict
    const vs = gTown(key).venues.filter((v) => v.kind !== 'gok'), eten = vs.filter((v) => v.kind === 'eten'), pool2 = eten.length >= 2 ? eten : vs, h = hsh(r.id + S().day);
    const A = pool2.length >= 2 ? pool2[h % pool2.length] : null, B = A ? pool2[(h % pool2.length + 1 + (h >> 3) % (pool2.length - 1)) % pool2.length] : null;
    const an = A ? A.name : XNAMES[h % XNAMES.length], bn = B ? B.name : XNAMES[(h + 5) % XNAMES.length], R = RUZIE[(h >> 2) % RUZIE.length], right = (lastRuzie = (h >> 5) % 3), fill = (s) => s.replace(/\{A\}/g, an).replace(/\{B\}/g, bn);
    return go(`${pre}${fill(R.what)} They have been shouting since breakfast. You are not from either side: <b>settle it</b>?`, () => {
      const wit = `${XNAMES[(h + 3) % XNAMES.length]} (passer-by)`;
      talk(nm, [fill(R.what), [wit, fill(R.ev[right])]], () => { deps.choice(`${nm} · de ruzie`, `<i>${wit}: "${fill(R.ev[right])}"</i><br>Your verdict?`, [`${an} is right`, `${bn} is right`, 'Split it: you both back off'], (i) => {
        const fair = i === right, loser = i === 0 ? B : i === 1 ? A : null; payFav({ key }, 0, fair ? 6 : 2, `settled a ruzie for ${nm}`);
        if (!fair && loser) use('boos:' + loser.id); // the side that was in the right won't serve Eddy today
        talk(nm, fair ? [i === 2 ? 'Both of them grumbling, so it must be fair. Thank you, Eddy.' : 'That is what the whole street thought. Finally somebody said it.'] : [`Hm. That is not what ${wit.replace(/ \(.*\)/, '')} saw. Well. It is quiet now, at least.`, ...(loser ? [[loser.name, 'Unbelievable. Do not come in here today, Eddy.']] : [])]);
      }, 2); big(); });
    });
  }
  // ---- Feestje (slice 2): 1-3 x K kg of a blend to a party above a shop, by van, before 22:00. It takes the day (econ.work 'gunst'), so not on a
  // raid day. The bags stay on the shelves until Eddy rings the bell (like spotSale): too late or called off costs no stock, only standing.
  // It runs for hours, so it lives in state.wijkleven.feest too and comes back after a reload.
  function feestje(r, first) {
    const key = r.key, nm = r.name, h = hsh(r.id + S().day), px = r.g.position.x, pz = r.g.position.z, vs = gTown(key).venues.filter((v) => v.kind !== 'gok'), vn = deps.van && deps.van(), nv = near(vs, px, pz, 40, 170), nd = nv.filter((v) => !vn || Math.hypot(v.x - vn.x, v.z - vn.z) > 45), ds = nd.length ? nd : nv.length ? nv : vs, to = ds[h % (ds.length || 1)]; // a drive away from where the van stands, if it can
    const bs = openBlends(); if (!to || !bs.length || !state.table) return false; // no party without a door or a blend: a Kwijt instead
    const kg = (1 + (h >> 3) % 3) * K, inS = bs.filter((b) => stockOf(b.id) >= kg), b = (inS.length ? inS : bs)[(h >> 5) % (inS.length || bs.length)], money = Math.round(b.value * kg * FEEST.mul / 5) * 5, what = FEEST.why[(h >> 7) % FEEST.why.length];
    const have = Math.floor(stockOf(b.id)), plan = deps.econ.today().plan, why = deps.econ.workWhy() || (have < kg ? `You have ${have} kg ${b.name} in the warehouse, and they want ${kg} kg.` : null);
    deps.choice(`${nm} · Feestje`, `${what} tonight, above <b>${to.name}</b>, and the whole street is coming. Can you bring <b>${kg} kg ${b.name}</b> with the van, before <b>22:00</b>? <b>${fmt(money)}</b>, and the buurt won't forget it.<br><small>${why ? `<span style="color:#c0301a;font-weight:700">${why}</span>` : `${plan === 'werk' ? 'Today is a work day already.' : 'This makes today a work day: no raid.'} You have ${have.toLocaleString('nl-NL')} kg.`}</small>`, ['Doe ik', 'Niet nu'], (i) => {
      if (i !== 0) { r.later = true; return; } if (why) { r.later = true; return deps.toast('FEESTJE', why, 3.5); } if (errand) return talk(nm, ['Finish your boodschap first, Eddy. One thing at a time.']);
      if (!deps.econ.work('gunst')) return; const f = { kind: 'feestje', key, from: r.id, name: nm, day: S().day, blend: b.id, bname: b.name, kg, money, to: { id: to.id, name: to.name, x: to.x, z: to.z } };
      use('gunst:' + r.id); S().used.feestje = 1; S().feest = f; fav = { ...f, on: true }; deps.save(); deps.route(to.x, to.z, to.name); deps.toast('GUNST · FEESTJE', `${kg} kg ${b.name} to ${to.name}, before 22:00. Bring the Oofmobiel to the door.`, 3.5);
    }); big(); if (why) { const c0 = document.querySelector('#choices button'); if (c0) { c0.disabled = true; c0.style.opacity = '.45'; c0.style.cursor = 'default'; } } return true;
  }
  function feestDoor() { // at the party's door
    const f = fav, v = deps.van && deps.van(), have = Math.floor(stockOf(f.blend));
    if (!v || Math.hypot(v.x - f.to.x, v.z - f.to.z) > FEEST.van) return deps.toast('FEESTJE', `${f.kg} kg doesn't fit in your pockets. Park the Oofmobiel at the door of ${f.to.name} first.`, 3);
    if (!takeBlend(f.blend, f.kg)) return deps.toast('FEESTJE', `You have ${have} kg ${f.bname} left and they want ${f.kg} kg.`, 3); // sold since this morning: until 22:00 he can still find it
    feestEnd(); payFav(f, f.money, FEEST.rep, `${f.kg} kg ${f.bname} for a feestje`); deps.toast('FEESTJE', `${f.kg} kg ${f.bname} up the stairs: +${fmt(f.money)}.`, 3);
    talk(`${f.to.name}, de trap op`, ['DE KRUIDEN ZIJN ER! (Eleven people on a staircase for three.) Carry it up, carry it up!', [f.name, 'You came. In the van, on time. The whole street saw it, Eddy. That counts here.'], [E, '(Somebody put a slinger round his neck and a slice of cake in his hand.)']]);
  }
  function feestEnd() { const f = fav; fav = null; if (S().feest) { delete S().feest; deps.save(); } if (f.on) deps.route(null); return f; }
  function feestOff(why) { // too late, slept through it, or called off: no pay, standing down, and the bags never left the shelves
    const f = feestEnd(); rep(f.key, FEEST.late, 'let a feestje down'); deps.save();
    const lines = why === 'off' ? ['Off? The cake is already cut. Fine. Toko it is.'] : why === 'bed' ? [`Last night's party had no kruiden, Eddy. We dipped the chicken in mustard. MUSTARD.`] : ['It is ten o\'clock, Eddy. They are eating chips from a bag. Never mind.'];
    talk(why === 'off' ? f.name : `${f.name} (telefoon)`, lines, () => deps.toast('FEESTJE MISSED', `No pay, ${FEEST.late} standing. The ${f.kg} kg ${f.bname} is still on your shelves.`, 4));
  }
  function favBack(r) { // back at the giver with the bike or the part
    const f = gDone(), key = r.key;
    if (f.kind === 'kwijt') { payFav(f, 100, 5, `found ${r.name}'s ${f.cat ? 'cat' : 'bike'}`); const sn = pick(SNACK[key] || SNACK.lampas); if (f.cat) return talk(r.name, [`${f.cat.n.toUpperCase()}! Come here, you terrible animal. ${she(f.cat)[0]} likes you, Eddy. ${she(f.cat)[0]} likes nobody. W 100, and this is for you.`, [E, `(${sn[0].toUpperCase() + sn.slice(1)}. With cat hair on it.)`]]); return talk(r.name, ['MY FIETS! Where was it? No, do not tell me. W 100, and this is for you.', [E, `(${sn[0].toUpperCase() + sn.slice(1)}. Still warm.)`]]); }
    payFav(f, 120, 4, `fetched ${r.name}'s ${f.part}`); talk(r.name, [`My ${f.part}! You are a gem, Eddy. W 120, as promised.`]);
  }
  function favTick(dt, here) {
    if (!fav && state.step === 'free' && state.wijkleven && state.wijkleven.feest && state.wijkleven.feest.day === S().day) fav = { ...state.wijkleven.feest, on: false }; // a Feestje from before a reload
    if (!fav) return;
    if (fav.kind === 'feestje') { // no stopwatch: the clock on the street (22:00). Eddy may leave the buurt (the van, more stock); the arrow comes back with him
      const on = !!here && here.key === fav.key; if (on && !fav.on) deps.route(fav.to.x, fav.to.z, fav.to.name); fav.on = on;
      if (!deps.busy() && (fav.day !== S().day || deps.hour() >= FEEST.by)) feestOff(fav.day !== S().day ? 'bed' : 'late'); return;
    }
    if (here && here.key !== fav.key) { gDone(); deps.toast('GUNST', 'You left the buurt. The favour is off.', 2); return; }
    fav.t -= dt; if (fav.t > 0 || deps.busy()) return; // (not over an open card: the phone call waits)
    const f = gDone(); talk(`${f.name} (telefoon)`, [f.cat ? `${f.cat.n} is home, Eddy. Walked in just now and wants dinner. Thanks for trying.` : f.kind === 'kwijt' ? 'Never mind the bike, Eddy. Somebody found it. Or took it. Same thing here.' : 'Too late, Eddy. I went myself. Next time.']);
  }
  function hud() { // the line under the day plan while a favour runs
    if (!fav) return ''; if (fav.kind === 'feestje') return `<span class="zk-k" style="background:#e8742a">Feestje</span>${fav.kg} kg ${fav.bname} to ${fav.to.name}, with the van · <b>before 22:00</b>`;
    const s = Math.max(0, Math.ceil(fav.t)), tm = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    const what = fav.kind === 'kwijt' ? (fav.cat ? (fav.stage ? `${fav.cat.n} on your shoulder: back to ${fav.name}` : `${fav.cat.n}: ${fav.hint}`) : fav.stage ? `${fav.name}'s fiets: back to ${fav.name}` : `${fav.name}'s fiets: ${fav.hint}`) : (fav.stage ? `${fav.name}'s ${fav.part}: back to ${fav.name}` : `${fav.name}'s ${fav.part}: ${fav.to.name} → back to ${fav.name}`);
    return `<span class="zk-k" style="background:#e8742a">Gunst</span>${what} · <b>${tm}</b>`;
  }
  // the "!" over a local with a favour: one shared texture and material, a sprite per giver made when first needed
  let exMat = null, exT = 0, exAcc = 1;
  function exMark(r) {
    if (!exMat) { const c = document.createElement('canvas'); c.width = 64; c.height = 96; const g = c.getContext('2d'); g.fillStyle = '#e8742a'; g.strokeStyle = '#fff'; g.lineWidth = 5;
      g.beginPath(); g.moveTo(21, 56); g.lineTo(32, 90); g.lineTo(43, 56); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.arc(32, 34, 27, 0, 7); g.fill(); g.stroke();
      g.fillStyle = '#fff'; g.font = '900 44px "Arial Black", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('!', 32, 36); const tx = new THREE.CanvasTexture(c); if (THREE.SRGBColorSpace) tx.colorSpace = THREE.SRGBColorSpace;
      exMat = new THREE.SpriteMaterial({ map: tx, depthTest: false, transparent: true, fog: false }); }
    const s = new THREE.Sprite(exMat); s.scale.set(0.46, 0.69, 1); s.position.y = 2.45; s.renderOrder = 12; s.visible = false; r.g.add(s); return s;
  }
  function exTick(dt, here) {
    exT += dt; exAcc += dt; const L2 = here ? T(here.key).locals : null;
    if (exAcc > 0.5 && L2) { exAcc = 0; for (const r of L2) { if (!r.eased) { r.eased = true; const q = ground.near(r.g.position.x, r.g.position.z, 0.35); r.g.position.x = q.x; r.g.position.z = q.z; } /* not inside a table or a stall */ r.g.visible = !hiredHere(r.key, r.name); const on = r.g.visible && gOpen(r); if (on && !r.ex) r.ex = exMark(r); if (r.ex) r.ex.visible = on; } } // twice a second: who has a favour
    if (L2) for (const r of L2) if (r.ex && r.ex.visible) r.ex.position.y = 2.45 + Math.sin(exT * 3 + r.g.position.x) * 0.07;
  }

  // ---- a blend the joints would buy today, and what Eddy has of it
  const openBlends = () => BLENDS.filter((b) => blendOpenSt(b, state) && b.value);
  const stockOf = (id) => { const e = deps.econ.ensure(); return (e.blends[id] && e.blends[id].kg) || 0; };
  const takeBlend = (id, kg) => { const e = deps.econ.ensure(), b = e.blends[id]; if (!b || b.kg + 1e-6 < kg) return false; b.kg = +(b.kg - kg).toFixed(2); if (b.kg <= 0.001) delete e.blends[id]; return true; };
  function spotSale(name, key, kgMin, kgMax, mul, then) { // a few kilos of one blend, paid on the spot
    kgMin *= K; kgMax *= K; // (2026-12-06) bulk: a kitchen buys bags, not scoops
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
  const RIVAL_AT = { vettenburg: 'Oude Kaaswijk', hipster: 'Hipsterheuvel', dokken: 'Dokken', zandwijk: 'Zandwijk' }; // buurt -> the key accounts' district (js/economy.js)
  function cafe(name, key) { // Gerespecteerd: the café tells Eddy what a rival plans for tonight on the trade here (economy.js campaignAhead); else the rumour
    const w = perksOf(key).warn ? deps.econ.campaignAhead(RIVAL_AT[REP_OF[key]]) : []; if (!w.length) return rumour(name, key);
    const say = (w) => { const who = w.who.join(' and '); return w.kind === 'poach' ? `The ${w.name} were here with an envelope for ${who}. From tomorrow ${w.who.length > 1 ? 'they buy' : 'that one buys'} smuggled spice, not yours.` : w.kind === 'undercut' ? `The ${w.name} ordered four coffees and a price list. Tomorrow they stand next to your key accounts here, for less than you ask.` : `The ${w.name} asked who has a key to your warehouse. Tomorrow morning your biggest pile of blend won't be so big.`; };
    talk(name, [`Eddy. Closer. ${say(w[0])}`, ...w.slice(1).map((x) => `And that is not all. ${say(x)}`), w[0].kind === 'spoil' ? 'Put a Naknik on guard at a Pand, or have less on the shelf tonight. You didn\'t hear it from me.' : `A tribute today cools the ${w[0].name} down, or you hit back with a raid here once they start. You didn't hear it from me.`, [E, '(A day ahead. That is worth more than the koffie.)']]);
  }
  const nextJointHere = (key) => { const n = deps.nextJointIn && deps.nextJointIn(key); return n && deps.levels()[n] ? deps.levels()[n] : null; };
  const jointName = (def) => (def.text && def.text.banner ? def.text.banner[0] : def.id).replace(/\b(\w)(\w*)/g, (m, a, b) => a + b.toLowerCase());
  function rumour(name, key) {
    const def = nextJointHere(key);
    if (!def) return talk(name, [pick(GOSSIP[key] || GOSSIP.lampas)]);
    const t = def.text || {}, tip = t.tips && t.tips.length ? pick(t.tips) : 'They keep the good stuff in the back.';
    talk(name, [`${jointName(def)}. Everybody knows that's next for you.`, (t.bossDown ? `The boss in there is ${t.bossDown[0].replace(/ IS DOWN$/, '').toLowerCase().replace(/\b\w/g, (m) => m.toUpperCase())}. ` : '') + tip, [E, 'Noted.']]);
  }

  function gok(who) { // the fruitautomaat: W 10 a go, five goes a day in all the gokhallen together
    const left = 5 - (S().gok | 0);
    if (left <= 0) return talk(who, ['Five goes a day, meneer. The gemeente counts. I count. Even the machine counts.']);
    deps.choice(who, `A fruitautomaat that has seen things. <b>W 10 a go</b>, ${left} left today.`, ['Spin (W 10)', 'Walk away'], (i) => {
      if (i !== 0 || !pay(10)) return; S().gok = (S().gok | 0) + 1; deps.save();
      const r = Math.random(), win = r < 0.02 ? 250 : r < 0.1 ? 50 : r < 0.32 ? 20 : 0, reels = win === 250 ? '🌶️🌶️🌶️' : win === 50 ? '🧀🧀🧀' : win === 20 ? '🍋🍋🍒' : pick(['🍋🧀🌶️', '🍒🍋🧀', '🌶️🍒🍋']);
      if (win) { deps.addMoney(win); deps.beep(784, 0.08, 'square', 0.04); setTimeout(() => deps.beep(1047, 0.18, 'square', 0.04), 120); }
      deps.toast(win === 250 ? 'JACKPOT!' : win ? 'PRIJS' : 'NIKS', `${reels} ${win ? `+${fmt(win)}` : 'The machine plays a little tune at you. It sounds smug.'}`, 2.6);
    });
  }

  // ---------------------------------------------------------------- venues
  function venue(t, sign, at) {
    const key = t.key, kind = kindOf(sign), name = sign.replace(/\b(\w)(\w*)/g, (m, a, b) => a + b.toLowerCase()), v = { key, kind, sign, name, x: at.x, z: at.z, face: at.face || 1, id: `${key}:${sign}` };
    T(key).venues.push(v);
    deps.addInteract({ pos: () => new THREE.Vector3(v.x, 0, v.z), r: 1.8, enabled: () => deps.here() === t && !deps.busy() && !deps.riding(), label: () => (feestAtDoor(v) ? `Feestje · ${fav.kg} kg naar boven` : fav && fav.kind === 'ophalen' && !fav.stage && fav.to.id === v.id ? `${v.name} · haal de ${fav.part}` : !open(kind, deps.hour()) ? `${v.name} · gesloten` : deps.enterRoom ? `Naar binnen · ${v.name}` : `${v.name} · ${VERB[kind]}`), act: () => enterVenue(v) });
    return v;
  }
  const feestAtDoor = (v) => !!fav && fav.kind === 'feestje' && fav.to.id === v.id;
  function enterVenue(v) {
    const h = deps.hour(), key = v.key;
    if (feestAtDoor(v)) return feestDoor();
    if (errand && errand.to === v) return errandDone();
    if (fav && fav.kind === 'ophalen' && !fav.stage && fav.to.id === v.id) { fav.stage = 1; const r = gLocal(fav.key, fav.from); if (r) deps.route(r.g.position.x, r.g.position.z, fav.name); return talk(v.name, [`For ${fav.name}? Here, the ${fav.part}. Careful with it, it took three weeks.`]); } // a Gunst: the part, then back
    if (used('boos:' + v.id)) return talk(v.name, ['You. After that verdict? Not today, Eddy. Tomorrow maybe.']); // the side a Ruzie wronged
    if (!open(v.kind, h)) { const [a, b] = HOURS[v.kind]; deps.toast('GESLOTEN', `${v.name} opens ${String(a).padStart(2, '0')}:00 till ${String(b % 24).padStart(2, '0')}:00.`, 2.5); return; }
    if (deps.enterRoom && deps.enterRoom(v)) return; // (2026-12-07) every shop has a door you walk through: the room, its keeper and the menu are js/binnen.js
    deps.beep(1320, 0.05, 'sine', 0.04); setTimeout(() => deps.beep(990, 0.12, 'sine', 0.035), 90); // de winkelbel
    const who = v.name;
    if (v.kind === 'eten') {
      const sh = shoarmaOf(v.sign), snack = sh ? pick(SHOARMA_SNACK) : pick(SNACK[key] || SNACK.lampas), price = sh ? 3 : 4; // (the shoarma zaken undercut everybody)
      const wants = !used(v.id + ':sale') && ((v.id.length * 7 + S().day) % 3 !== 0); // most days somebody's supplier didn't show
      deps.choice(who, `${sh ? pick(SHOARMA_PATTER).replace('{sub}', sh.sub) : pick(SHOPKEEP[key] || SHOPKEEP.lampas)} <b>${snack}</b>, ${fmt(price)}.${wants ? ' <i>And psst: our kruiden man didn\'t show this morning.</i>' : ''}`, [`Order (${fmt(price)})`, ...(wants ? ['"I sell spice, actually"'] : []), 'Tot ziens'], (i) => {
        if (i === 0 && pay(price)) { if (!used(v.id)) { use(v.id); rep(key, 1, `ate at ${who}`); } talk(who, [`${snack[0].toUpperCase() + snack.slice(1)}. Eet smakelijk.`, [E, '(Not bad. Not Pa\'s, but not bad.)']]); }
        else if (wants && i === 1) { use(v.id + ':sale'); if (!spotSale(who, key, 2, 4, 1.15)) talk(who, ['Spice? You? Come back when you have a warehouse, jongen.']); }
      });
      return;
    }
    if (v.kind === 'cafe') {
      deps.choice(who, `${pick(SHOPKEEP[key] || SHOPKEEP.lampas)}`, ['Koffie (W 3)', 'Just listen'], (i) => {
        if (i === 0 && !pay(3)) return;
        if (used(v.id)) return talk(who, [pick(GOSSIP[key] || GOSSIP.lampas), [E, '(Old news. Somebody else will know more tomorrow.)']]);
        use(v.id); if (i === 0) rep(key, 1, `koffie at ${who}`); cafe(`${who} (aan de bar)`, key);
      });
      return;
    }
    if (v.kind === 'gok') return gok(who);
    if (v.kind === 'kruid') {
      const gs = INGREDIENTS.filter((g) => ingOpen(g, state)); if (!gs.length || !state.table) return talk(who, [pick(SHOPKEEP[key] || SHOPKEEP.lampas)]);
      if (used(v.id)) return talk(who, ['That was all I had for today. Tomorrow a new crate. Insha\'allah, or whatever the crate wants.']);
      const pk = perksOf(key), g = gs[(S().day + v.sign.length) % gs.length], kg = 5 * pk.kruidKg, price = Math.round(g.base * kg * pk.kruidMul);
      deps.choice(who, `${pick(SHOPKEEP[key] || SHOPKEEP.lampas)} <b>${kg} kg ${g.name}</b> for ${fmt(price)}. Cheaper than the beurs and it goes in your van today.`, [`Buy (${fmt(price)})`, 'Not today'], (i) => {
        if (i !== 0 || !pay(price)) return; use(v.id); const e = deps.econ.ensure(), k = `${g.id}:std`; e.stock[k] = +((e.stock[k] || 0) + kg).toFixed(2); rep(key, 1, `bought from ${who}`); deps.save();
        deps.toast('INGEKOCHT', `${kg} kg ${g.name} is on your warehouse shelves.`, 3);
      });
      return;
    }
    if (v.kind === 'dienst') {
      if (used(v.id)) return talk(who, [pick(SHOPKEEP[key] || SHOPKEEP.lampas)]);
      const svc = /KAPPER|BARBIER/.test(v.sign) ? ['A fresh cut (W 15)', 'Short on the sides, long on attitude. The buurt notices.'] : /FIETS/.test(v.sign) ? ['Fix the bell on Pa\'s fiets (W 10)', 'Ring ring. Everyone on this street now knows you\'re coming. In a good way.'] : /YOGA/.test(v.sign) ? ['One class (W 12)', 'You fell over twice. They loved you anyway.'] : /WASSERETTE|STOMERIJ/.test(v.sign) ? ['Clean your Lampas-raid shirt (W 8)', 'Spotless. The lady at the counter asked no questions. She has seen worse. She says.'] : /BOOTVERHUUR/.test(v.sign) ? ['A rondje gracht in a sloep (W 15)', 'Twenty minutes on the water. Half the kade waved at you. The other half asked for a lift.'] : ['Help out for an hour (free)', 'You carried, swept and held a ladder. Word gets around.'];
      const cost = +(svc[0].match(/W (\d+)/) || [0, 0])[1];
      deps.choice(who, pick(SHOPKEEP[key] || SHOPKEEP.lampas), [svc[0], 'Tot ziens'], (i) => { if (i !== 0 || (cost && !pay(cost))) return; use(v.id); rep(key, 3, svc[0].replace(/ \(.*\)/, '').toLowerCase()); talk(who, [svc[1]]); });
      return;
    }
    // winkel
    talk(who, [pick(SHOPKEEP[key] || SHOPKEEP.lampas)], () => { if (!used(v.id)) { use(v.id); rep(key, 1, `a chat in ${who}`); } });
  }

  // ---------------------------------------------------------------- locals
  function locals(t, spots, opt = {}) { // opt.lazy (js/roam.js, built while Eddy walks): the model finishes in the background queue and its skins upload on first draw, so one local is no longer a 20-40 ms frame
    const out = T(t.key).locals, done = out.length; // (2026-12-06) a town built in pieces (the Komijnstraat, js/roam.js) carries on down the list
    T(t.key).spots.push(...spots.map((q, i) => ({ x: q.x, z: q.z, free: i >= Math.min(spots.length, deps.low ? 8 : 14) }))); // free pavement: where a lost bike can stand (js/wijk.js gives more spots than there are locals)
    const named = (LOCALS[t.key] || []).slice(0, deps.low ? 4 : 6).slice(done, done + spots.length), cap = Math.min(spots.length, deps.low ? 8 : 14);
    const list = named.slice(); for (let i = done; list.length < cap; i++) { const n = (i * 5 + t.key.length) % XNAMES.length; list.push({ name: XNAMES[n], act: i % 4 === 2 ? 'buyer' : 'chat', look: XLOOKS[(i + t.key.length) % XLOOKS.length], hi: XLINES[t.key] || XLINES.lampas }); }
    list.forEach((c, i) => {
      const sp = spots[i % spots.length]; if (!sp) return;
      const g = new THREE.Group(); g.position.set(sp.x, 0, sp.z); g.rotation.y = sp.face || 0; deps.scene.add(g);
      const p = deps.makePerson(c.look, 1, opt.lazy); g.add(p);
      if (deps.initTex && !opt.lazy) p.traverse((o) => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms) for (const k of ['map', 'normalMap', 'emissiveMap']) if (m[k]) deps.initTex(m[k]); }); // upload their painted skins now, behind the loading card, not when they first walk into view
      const r = { ...c, key: t.key, t, g, p, id: `${t.key}:${c.name}` }; out.push(r); g.visible = !hiredHere(t.key, c.name);
      deps.addInteract({ obj: p, pos: () => g.position, r: 1.9, enabled: () => deps.here() === t && g.visible && !deps.busy() && !deps.riding(), label: () => (fav && fav.from === r.id ? `${c.name} · ${fav.kind === 'feestje' ? 'het feestje' : !fav.stage ? 'wacht op je' : fav.kind === 'kwijt' ? `geef ${fav.cat ? fav.cat.n : 'de fiets'} terug` : `geef de ${fav.part}`}` : gOpen(r) && !r.later ? `${c.name} · ! een gunst` : `${c.name} · ${ACT_NAMES[c.act] || 'talk'}`), act: () => meet(r) });
    });
  }
  function meet(r) {
    r.p.rotation.y = Math.atan2(deps.player.position.x - r.g.position.x, deps.player.position.z - r.g.position.z) - r.g.rotation.y;
    const key = r.key, nm = r.name;
    if (errand && errand.from === r) return talk(nm, ['Go go go! Before it\'s too late!']);
    if (fav && fav.from === r.id && fav.kind === 'feestje') return deps.choice(nm, `${fav.kg} kg ${fav.bname}, to <b>${fav.to.name}</b>, before 22:00. You didn't forget, did you?`, ['On my way', 'I can\'t make it (call it off)'], (i) => { if (i === 1) feestOff('off'); }, 0);
    if (fav && fav.from === r.id) return fav.stage ? favBack(r) : talk(nm, [fav.cat ? `Any sign of ${fav.cat.n}? Look in the circle, and walk, Eddy. Running scares ${she(fav.cat)[1]}!` : fav.kind === 'kwijt' ? 'Did you find it? Blue, cream mudguards. Look in the circle!' : `The ${fav.part}, Eddy! At ${fav.to.name}!`]);
    if (gOpen(r) && !r.later) return offer(r);
    r.later = false; // "Niet nu": this once their usual chat, then the favour is offered again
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
      if (fav) return talk(nm, [pick(r.hi), 'You look busy. Come back when you are done, Eddy.']); // one thing at a time (a Gunst runs)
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
    favTick(dt, here); if (kat && kat.mode) { kat.group.visible = kat.mode !== 'carry' || !!here; /* here: null in a raid or behind a door */ kat.update(dt, deps.busy() || deps.riding() || !here); } exTick(dt, here);
    if (errand) {
      if (!here || here.key !== errand.from.key) { errand = null; deps.route(null); }
      else { errand.t -= dt; const s = Math.ceil(errand.t);
        if (errand.t <= 0) { const e = errand; errand = null; deps.route(null); talk(`${e.from.name} (telefoon)`, ['Too late, Eddy. Never mind. I\'ll do it myself. With my back.']); }
        else if (s !== Math.ceil(errand.t + dt) && s % 15 === 0) deps.toast(`${s} S`, `To ${errand.to.name}`, 1.2); }
    }
    encounter(dt, here);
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
  // ---- random encounters: a figure from a small pool walks up to Eddy and the moment plays out
  const encFigs = {}; let enc = null, encT = 35 + Math.random() * 35;
  const book = () => { const b = state.straat && typeof state.straat === 'object' ? state.straat : (state.straat = {}); b.gag = b.gag || {}; b.met = b.met || {}; b.news = b.news || {}; return b; };
  const newsOf = (k) => { const n = k && book().news[k]; if (!n) return null; if (S().day - n.day > 2) { delete book().news[k]; return null; } return n; }; // what js/main.js wrote down (a raid won, a crate lost on the A10, an arrest, hot crates): three days old at most // running jokes: the chapter each one is at, and how often Eddy met them (saved)
  const chapter = (e) => (e.parts ? e.parts[book().gag[e.id] | 0] : e); // null: that joke is told
  function encFig(e) { const k = 'k' + ENC.findIndex((q) => q.look === e.look); if (encFigs[k]) return encFigs[k]; const p = deps.makePerson(e.look, 1); /* one figure a look, shared by everybody who wears it */ p.visible = false; deps.scene.add(p); return (encFigs[k] = p); }
  function encounter(dt, here) {
    if (enc) {
      const p = enc.p, P = deps.player.position, dx = P.x - p.position.x, dz = P.z - p.position.z, d = Math.hypot(dx, dz);
      if (!here || here.key !== enc.key || d > 40) { p.visible = false; enc = null; return; }
      if (enc.ph === 'walk') { if (deps.busy()) return; p.rotation.y = Math.atan2(dx, dz); if (d > 1.7) { const v = 1.7; p.position.x += dx / d * v * dt; p.position.z += dz / d * v * dt; deps.animate(p, dt, v); } else { enc.ph = 'talk'; meetEnc(); } }
      else if (enc.ph === 'leave') { const v = enc.run ? 5 : 1.5; enc.t -= dt; p.position.x += Math.sin(p.rotation.y) * v * dt; p.position.z += Math.cos(p.rotation.y) * v * dt; deps.animate(p, dt, v); if (enc.t <= 0) { p.visible = false; enc = null; } }
      return;
    }
    if (!here || deps.busy() || deps.riding() || errand || fav || here.W.custom) return;
    encT -= dt; if (encT > 0 || (deps.calm && !deps.calm())) return;
    encT = 45 + Math.random() * 55;
    const gang = here.W.gang && !['customers', 'airport'].includes(here.W.gang) ? here.W.gang : null;
    const pool = ENC.filter((e) => (!e.news || newsOf(e.news)) && (!e.gang || (gang && HEAT_OF[here.key])) && (!e.at || e.at.includes(here.key)) && !used(`enc:${here.key}:${e.id}`) && chapter(e) && !(e.parts && used(`gag:${e.id}`)) && (!e.need || e.need(book().gag))), wt = (e) => e.w / (1 + (book().met[e.id] | 0)), tot = pool.reduce((a, e) => a + wt(e), 0); /* a new face before an old joke; a chapter a day */ if (!tot) return;
    let r = Math.random() * tot, e = pool[0]; for (const q of pool) { r -= wt(q); if (r <= 0) { e = q; break; } }
    const P = deps.player.position, a = Math.random() * Math.PI * 2, p = encFig(e); // from somewhere round him, 9 m out, on the street side if it can
    const sx = Math.cos(a) < 0 ? -9 : 9, dz = Math.sin(a) * 0.8, way = [[sx, dz], [-sx, dz], [sx * 0.6, dz], [-sx * 0.6, dz], [sx * 0.7, 6], [sx * 0.7, -6]].find(([u, v]) => ground.clear(P.x + u, P.z + v, P.x, P.z, 0.3) && ground.free(P.x + u, P.z + v, 0.3)) || [sx, dz]; p.position.set(P.x + way[0], 0, P.z + way[1]); p.visible = true; // along his pavement, from ahead or behind
    enc = { e, p, key: here.key, ph: 'walk', gang: gang || 'gang', t: 0 };
  }
  function meetEnc() {
    const { e: e0, gang, key } = enc, e = chapter(e0), news = e0.news ? newsOf(e0.news) || {} : {}, fill = (x) => x.replace(/\{gang\}/g, news.gang || gang).replace(/\{joint\}/g, (news.joint || 'that place').toLowerCase().replace(/(^|[\s'-])([a-z])/g, (m, a, b) => a + b.toUpperCase()).replace(/'S\b/g, "'s")).replace(/\{n\}/g, news.n || 'a few');
    if (e0.news) delete book().news[e0.news];
    if (!e) { enc.ph = 'leave'; enc.t = 4; return; } { const b = book(); b.met[e0.id] = (b.met[e0.id] | 0) + 1; } if (e0.parts) S().used[`gag:${e0.id}`] = 1;
    use(`enc:${key}:${e0.id}`); // each kind of encounter once a day in each district
    deps.choice(fill(e.who), fill(e.line), e.opts.map(fill), (i) => {
      const r0 = e.res[i] || {}, r = Array.isArray(r0) ? pick(r0) : r0;
      if (r.money < 0 && state.money < -r.money) { talk(fill(e.who), ['No money? Then what are you doing on this street?']); }
      else { if (r.gag) book().gag[e0.id] = (book().gag[e0.id] | 0) + 1; if (r.money) deps.addMoney(r.money); if (r.rep) rep(key, r.rep, fill(e.who).toLowerCase()); if (r.stock) { const st = deps.econ.ensure().stock, k = `${r.stock[0]}:lampas`; st[k] = +((st[k] || 0) + r.stock[1]).toFixed(2); }
        if (r.heat && HEAT_OF[key]) { const H = deps.econ.ensure().heat; H[HEAT_OF[key]] = Math.min(100, (H[HEAT_OF[key]] || 0) + r.heat); }
        deps.save(); talk(fill(e.who), [].concat(r.say || '...').map((l) => (l.startsWith('E: ') ? [E, l.slice(3)] : fill(l)))); }
      if (enc) { enc.ph = 'leave'; enc.t = r.run ? 4 : 6; enc.run = !!r.run; enc.p.rotation.y += Math.PI; }
    });
  }
  // for the minimap (js/minimap.js): what is worth a dot in this district
  function marks(key) { const t = towns.get(key); if (!t) return []; return [...t.venues.map((v) => ({ x: v.x, z: v.z, kind: v.kind, done: used(v.id), name: v.name, note: VERB[v.kind] })), ...t.locals.filter((r) => r.g.visible).map((r) => ({ x: r.g.position.x, z: r.g.position.z, kind: 'npc', done: used(r.id), gunst: gOpen(r), name: r.name, note: gOpen(r) ? 'een gunst' : ACT_NAMES[r.act] })), ...(fav && fav.kind === 'kwijt' && !fav.stage && fav.key === key ? [{ x: fav.x, z: fav.z, kind: 'zoek', r: 30, name: fav.cat ? fav.cat.n : 'the lost fiets' }] : [])]; }
  // (2026-12-07) for the rooms behind the shop doors (js/binnen.js): the shared once-a-day book, buurt rep and the district's voice
  const api = { perks: (key) => perksOf(key), used, use, pay, rep, rumour, cafe, spotSale, gok, line: (key) => pick(SHOPKEEP[key] || SHOPKEEP.lampas), snack: (key) => pick(SNACK[key] || SNACK.lampas) };
  return { forget: (key) => towns.delete(key), /* a dropped district town (js/wijk.js drop): built again, it signs its venues and locals up afresh */ encNow: () => { encT = 0; }, encIds: ENC.map((e) => e.id), encPlay: (id, near) => { const e = ENC.find((q) => q.id === id), P = deps.player.position; if (enc) enc.p.visible = false; const p = encFig(e); p.position.set(P.x + (near || 1.5), 0, P.z); p.visible = true; enc = { e, p, key: deps.here().key, ph: 'walk', gang: 'Lampas', t: 0 }; }, /* driver: this one, now */ get enc() { return enc; }, venue, locals, update, marks, kindOf, open: (v) => open(v.kind, deps.hour()), api, get errand() { return errand; }, hud, get fav() { return fav; }, givers, offer: (key, name, kind) => { const r = T(key).locals.find((q) => q.name === name); return r ? (offer(r, kind), kind || gKind(r)) : null; }, bike: () => bikeM, kat: () => kat, get lastRuzie() { return lastRuzie; }, venues: (key) => T(key).venues };
}
