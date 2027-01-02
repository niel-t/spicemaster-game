// Binnen (2026-12-07, Tristan: "Eddy should be able to enter ALL shops in the open world and interact inside").
// Until now the signed shop fronts of the districts, the three buurten next to home and the Komijnstraat (js/wijkleven.js
// venues) were a doorstep dialogue, and six shops on Eddy's own street (Hotel Kaasland, Bitterbal & Zo, Knip & Kaas, Altijd
// Open, De Lekke Band, Brood & Spelen) only had a keeper by the door. Now every one of them has a door you walk through:
//
//   STYLE_OF   what the sign makes of the room: 22 styles (snackbar, shoarma zaak, vishandel, slager, bakker, pannenkoekenhuis,
//              uien- en zuurwaren, bruin café, havermelkbar, theehuis, gokhal, tabak/slijterij/avondwinkel, kruidenwinkel/toko,
//              kaashandel, kapper, fietsenmaker, wasserette, bloemen, kantoor (douane, verhuur, parkeerbeheer, coworking),
//              winkel (kringloop, vintage, bouwmarkt, drogist, belwinkel...), yogastudio, hotel lobby). Each style dresses the
//              same 10 x 7 m shell: its floor, walls, tile band, counter and its own stuff, merged into one draw call.
//   keeper     every shop has its own shopkeeper behind the counter: a name from the district (or from the sign: Fietsenmaker
//              Jaap is Jaap), a look made from the shop's name, dressed for the trade (whites in the snackbar, a chef's hat at
//              the bakker, a blue coat at the fietsenmaker). On Eddy's street it is the keeper who stood at the door.
//   customers  one to four people inside, seated in a café, queueing at a counter, more in the evening at the bars.
//   the menu   talk at the counter, once a day per thing per shop (state.wijkleven / state.binnen):
//     fed      a snack or a meal: +1 hit on the next raid (woning fedDay, like the shoarma at home)
//     treat    a traktatie for the Naknikim (tompoucen, bitterballen, a plant for the koffiehoek, jenever for vrijdag): crew mood
//     koffie   a koffie or a muntthee and the one rumour a day about the next joint in this district
//     rondje   a round for the whole bar: buurt reputation
//     spice    raw spice off the shelf, cheaper than the beurs, and you can afdingen (haggle) once a day
//     klant    "I sell spice, actually": bring a few bags of what their kitchen needs out of the warehouse and they become a
//              vaste klant who takes that order every week on their weekday, out of Eddy's stock (onDay). Miss it twice and
//              they buy elsewhere until Eddy asks again. Like the Kipkruidenkade shops (js/winkels.js), but in every district.
//     gok/kras the fruitautomaat (also on the machines themselves) and a kraslot at the tabakszaak
//     svc      a cut, a bike service, a wash, a yoga class, a rondje gracht: buurt reputation
//     snuffel  rummage in a kringloop or a vintage shop: sometimes a find the Russian at Spasibo pays good money for
//     douane   the inklaringsformulier at the Douane: the Abdavissies look the other way (heat down)
//     klus     on Eddy's street: the shopkeeper's klusje and weekly order (js/winkels.js serve)
// Performance: nothing is built until Eddy walks in. A room is built per style the first time (behind the loading card,
// js/transit.js), kept hidden after, moved behind whichever door he uses; keepers are cached a dozen at a time.
// deps: THREE, scene, player, state, econ, kit(), makePerson(look), sit(p, y), animate(p, v, dt), addInteract, dialogue, choice,
//       toast, beep, addMoney, save(), busy(), setBounds(b), bounds(), snapCam(), solid(x0, x1, z0, z1), hour(), day(), wd(),
//       wl (js/wijkleven.js api: used, use, rep, pay, rumour, spotSale, line, snack, gok), pep(k) crew mood, crewN(),
//       serve(f) (js/winkels.js klusje for Eddy's street), low
import * as THREE from '../vendor/three.module.min.js';
import { mk } from './buurtfolk.js';
import { BLENDS, INGREDIENTS, blendOpenSt, ingOpen, rivalSpice } from './economy.js';
import { transit } from './transit.js';
import { K } from './schaal.js';
import { meubelKit, look, WOOD, PLAIN } from './meubel.js'; // bevelled furniture, plants and goods, painted from one atlas

const pick = (a) => a[Math.floor(Math.random() * a.length)];
const fmt = (n) => `W ${Math.round(n).toLocaleString('nl-NL')}`;
const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; };
const cap1 = (s) => s[0].toUpperCase() + s.slice(1);
const WD_NAME = ['maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag', 'zondag'];
const RW = 10, RD = 7, RH = 3.0, BACK = 130; // the room: 10 x 7 m, 130 m behind the shop's door (clear of the Kipkruidenkade rooms at z -112)
const DOOR = { x: 0.6, z: RD / 2 - 0.6 }, KEEP = { x: -1.7, z: -2.45 }, TALK = { x: -1.7, z: -0.9 };

// ---------------------------------------------------------------- what a sign makes of the room (first match wins)
export const STYLE_OF = [
  [/HOTEL/, 'hotel'],
  [/TOUWSLAGERIJ|TOUW & ZEIL/, 'winkel'],
  [/DOUANE|VERHUUR|PARKEERBEHEER|GRATIS PARKEREN|COWORKING/, 'kantoor'],
  [/BAKKER|BROOD & SPELEN/, 'bakker'],
  [/PANNENKOEK|POFFERTJES/, 'pannenkoek'],
  [/GEHAKTBALLETJE|BITTERBAL/, 'snack'],
  [/SHOARMA|GRILL|DÖNER|FALAFEL/, 'shoarma'],
  [/VISH|HARING|KIBBELING/, 'vis'],
  [/SLAGER|POELIER|ROOKWORST|WORST/, 'slager'],
  [/UIENSOEP|AUGURK|ZUURKOOL|HUILENDE UI|BROODJE UI/, 'uien'],
  [/HAVERMELK|AVOCADO/, 'hip'],
  [/YOGA/, 'yoga'],
  [/FRITUUR|SNACK|PATAT|KROKET|UIT DE MUUR|BROODJE|STROOPWAFEL/, 'snack'],
  [/THEEHUIS|SHISHA/, 'thee'],
  [/CAFE|CAFÉ|KROEG|ZEEMANSHUIS|ANKER/, 'cafe'],
  [/GOKHAL|JACKPOT|CASINO/, 'gok'],
  [/TABAK|LOTTO|SIGAREN|SLIJTERIJ|AVONDWINKEL|ALTIJD OPEN|NACHTWINKEL/, 'tabak'],
  [/KAASHANDEL|OUD & BELEGEN/, 'kaas'],
  [/SOUK|KRUIDENBAZAAR|DADELS|SCHEEPSHANDEL|KUIPMARKT|TOKO|GROENTEBOER/, 'kruid'],
  [/KAPPER|KNIP|BARBIER/, 'kapper'],
  [/FIETS|LEKKE BAND/, 'fiets'],
  [/WASSERETTE|STOMERIJ/, 'was'],
  [/BLOEM|PLANTEN|TUINCENTRUM|DE TULP/, 'groen'],
  [/BOOTVERHUUR/, 'kantoor'],
];
export const styleOf = (sign) => { for (const [re, s] of STYLE_OF) if (re.test(sign)) return s; return 'winkel'; };
// names on the sign: Fietsenmaker Jaap is Jaap (f: a woman)
const SIGN_NAMES = { JAAP: ['Jaap'], BEP: ['Bep', 1], BERT: ['Bert'], ALI: ['Ali'], PIET: ['Piet'], STIEN: ['Stien', 1], HUUB: ['Huub'], HENK: ['Henk'] };
const M_NAMES = { haag: ['Diederik', 'Floris-Jan', 'Pieter', 'Boudewijn', 'Reinier', 'Constantijn'], lampas: ['Gerrit', 'Joop', 'Kees', 'Henk', 'Tinus', 'Ome Jan'], nosh: ['Floris', 'Daan', 'Mees', 'Jip', 'Thijs', 'Sven'], docks: ['Bram', 'Klaas', 'Dirk', 'Joris', 'Wouter', 'Bennie'],
  sand: ['Youssef', 'Hassan', 'Karim', 'Mustafa', 'Brahim', 'Said'], pijp: ['Ferdi', 'Sjoerd', 'Abdel', 'Ronald', 'Dewi', 'Mehmet'], almere: ['Ruud', 'Dennis', 'Peter', 'Marco', 'Rob', 'Erik'],
  spekbuurt: ['Ton', 'Cor', 'Wim', 'Arie'], uitjesbuurt: ['Dries', 'Jaap', 'Siem', 'Huub'], kroketkade: ['Gijs', 'Klaas', 'Teun', 'Barend'], komijn: ['Ferry', 'Kees', 'Johnny', 'Ahmed', 'Wim', 'Sjaak'] };
const F_NAMES = { haag: ['Marie-Claire', 'Wilhelmina', 'Josephine', 'Beatrijs', 'Fleur'], lampas: ['Sjaan', 'Ria', 'Bep', 'Tineke', 'Greet', 'Annie'], nosh: ['Sanne', 'Noor', 'Lotte', 'Fenna', 'Isa', 'Jet'], docks: ['Truus', 'Aaf', 'Marjan', 'Riet', 'Coby'],
  sand: ['Nadia', 'Leila', 'Amina', 'Fatma', 'Samira', 'Hafsa'], pijp: ['Henny', 'Mirjam', 'Ans', 'Esther', 'Sevda'], almere: ['Mandy', 'Kim', 'Chantal', 'Priscilla', 'Sandra'],
  spekbuurt: ['Wil', 'Mien', 'Toos'], uitjesbuurt: ['Alie', 'Mien', 'Door'], kroketkade: ['Fenna', 'Marjan', 'Hennie'], komijn: ['Ria', 'Yasmina', 'Gonnie', 'Petra', 'Fleur', 'Ilse'] };
const SKINS = [0xf2d0b8, 0xf0c8a8, 0xe8b896, 0xd8a880, 0xc8946a, 0xb8845a, 0x9a6a44, 0x6a4028];
const HAIRS = [0x1a1210, 0x3a2a1e, 0x6a4a2a, 0xb8b0a0, 0xd8c890, 0x8a3a1e, 0xd8d4cc];

// ---------------------------------------------------------------- the styles: colours, the keeper's clothes, what they say and sell
// floor: [tile a, tile b] (equal = planks look), wall, band (tile band behind the counter), counter, top, sign [bg, fg]
// wear: the keeper's clothes; hat; acts: the menu; fed/treat: what is on it; chat: their own small talk
const ST = {
  snack: { floor: [0xf2efe6, 0x1a1a1e], wall: 0xf4f0e2, band: 0xe8c040, counter: 0xd8d8d8, top: 0x9aa0a8, sign: ['#c8102e', '#ffe14a'], wear: { shirt: 0xf4f2ec, pants: 0x2a2a30, sleeves: 'short' }, hat: 0.4,
    acts: ['fed', 'treat', 'klant'], fed: null, treat: ['a schaal bitterballen for the whole loods', 60], role: 'Frituur',
    chat: ['The fryer has two settings: on, and on fire.', 'Mayo, curry, joppie, sate, oorlog. Kaasland runs on sauce.', 'A kroket at eleven in the morning is breakfast. At twelve it is lunch. At one it is a habit.'] },
  shoarma: { floor: [0xc8302a, 0xf4f2ec], wall: 0xf2e8d0, band: 0x1f6a8a, counter: 0x0c5a40, top: 0xd8d8d8, sign: ['#0a2a1e', '#f2c31a'], wear: { shirt: 0xf4f2ec, pants: 0x2a2a30, sleeves: 'short' },
    acts: ['fed', 'klant'], fed: [['a broodje shoarma with knoflooksaus', 6], ['a kapsalon, groot, met alles', 9], ['a schotel shoarma with extra pita', 8]], role: 'Grillroom',
    chat: ['The spit turns since six this morning. Me too.', 'Next door says he is cheaper. Next door also says he is from Istanbul. He is from Purmerend.', 'Sambal or knoflook? Both. Always both.'] },
  vis: { floor: [0xe8eef4, 0x2a4a7a], wall: 0xe8f0f6, band: 0x2a5aa0, counter: 0xf4f6f8, top: 0xbfd8e8, sign: ['#1a3a6a', '#f4f6fa'], wear: { shirt: 0xf4f2ec, pants: 0x1a2a3a, sleeves: 'short' },
    acts: ['fed', 'klant'], fed: [['a broodje haring with uitjes', 5], ['a bakje kibbeling with ravigote', 7], ['a broodje paling', 8]], role: 'Vishandel',
    chat: ['Hollandse Nieuwe: head back, down in one. Tourists do it with a fork. With a fork!', 'The gulls know when the herring comes in. Before me.', 'Kibbeling needs a batter with kruiden. Most use grey dust. I can taste the grey.'] },
  slager: { floor: [0xf4f4f0, 0xc8c8c4], wall: 0xf6f6f2, band: 0xc8302a, counter: 0xf4f4f0, top: 0x9aa0a8, sign: ['#7a1712', '#f4f2ec'], wear: { shirt: 0xf4f2ec, pants: 0x3a3a40 },
    acts: ['fed', 'treat', 'klant'], fed: [['a broodje warme rookworst', 5], ['a gehaktbal with mustard', 4], ['a broodje filet americain', 5]], treat: ['two kilo of gehaktballen for the crew', 70], role: 'Slagerij',
    chat: ['A bit of fat, a bit of flavour. Lean is for the Herengracht.', 'Forty kilo gehakt on a Saturday and every ball wants nootmuskaat.', 'Mijn vader was slager, zijn vader was slager. My son does something with clouds.'] },
  bakker: { floor: [0xd8b080, 0xd8b080], wall: 0xf6ead0, band: 0xb8651e, counter: 0x8a5a2a, top: 0xf4ecd8, sign: ['#6a3a1a', '#f6e0a8'], wear: { shirt: 0xf4f2ec, pants: 0x4a4a4a }, hat: 1,
    acts: ['fed', 'treat', 'klant'], fed: [['a krentenbol and a koffie', 4], ['a warm saucijzenbroodje', 4], ['a gevulde koek the size of a hubcap', 3]], treat: ['a doos tompoucen for the crew', 50], role: 'Bakkerij',
    chat: ['Up at four, oven at five, sold out at nine. Then I sleep standing up.', 'Speculaas needs proper kaneel. Dusty kaneel makes dusty speculaas.', 'Bread is easy. Patience is the hard part.'] },
  pannenkoek: { floor: [0xb8875a, 0xb8875a], wall: 0xf4ecd8, band: 0x2a4aa0, counter: 0x6a3e1a, top: 0xe8d8b0, sign: ['#2a4aa0', '#f4f6fa'], wear: { shirt: 0xc8302a, pants: 0x2a2a30 }, hat: 1, seats: 'tables',
    acts: ['fed', 'treat', 'klant'], fed: [['a pannenkoek met spek en stroop', 9], ['a bordje poffertjes with roomboter', 6], ['a pannenkoek appel-kaneel', 8]], treat: ['three boxes of poffertjes for the loods', 60], role: 'Pannenkoeken',
    chat: ['Stroop in the bottle, stroop on the table, stroop on the ceiling. Kids.', 'A pannenkoek the size of a tyre. That is the policy.', 'Poffertjes need a flick of the wrist. Forty years of wrist.'] },
  uien: { floor: [0x6a4a3a, 0x5a3a2a], wall: 0xc8a888, band: 0x6a8a3a, counter: 0x5a3a24, top: 0x8a6a4a, sign: ['#3a4a1a', '#e8e0b0'], wear: { shirt: 0x6a8a4a, pants: 0x3a3428 },
    acts: ['fed', 'klant'], fed: [['a bowl of uiensoep with a crouton like a raft', 5], ['a zure bom straight from the barrel', 2], ['a broodje haring with extra uitjes', 5]], role: 'Zuurwaren',
    chat: ['Yes, it smells of onions. The money too. The cat too.', 'Zuur is good for you. My oma ate a pickle a day and lived to ninety-eight. Sour, but ninety-eight.', 'Twenty kilo of onions before nine. I have not cried since 2015.'] },
  cafe: { floor: [0x5a3a24, 0x5a3a24], wall: 0x8a5a34, band: 0x3a2412, counter: 0x4a2a14, top: 0x2a1a0e, sign: ['#2a1a0e', '#f2c14e'], wear: { shirt: 0xf4f2ec, pants: 0x1a1a1a }, seats: 'tables',
    acts: ['koffie', 'rondje', 'klant'], role: 'Café',
    chat: ['The bitterballen are from the freezer. The jenever is from 1974. Both perfect.', 'Darts on Thursday, klaverjassen on Friday, ruzie on Saturday.', 'This bar has seen three kings, two floods and your father. Your father was the worst.'] },
  hip: { floor: [0xe8dcc0, 0xe8dcc0], wall: 0xf6f4ee, band: 0x9ab88a, counter: 0xe8e0d0, top: 0x5a6a4a, sign: ['#f6f4ee', '#2a3a2a'], wear: { shirt: 0x5a6a4a, pants: 0x3a3428 }, seats: 'bench',
    acts: ['koffie', 'fed', 'klant'], fed: [['avocado on spelt with za\'atar', 12], ['a vegan bitterbal and an oat flat white', 9], ['a sourdough tosti, artisanal cheese, artisanal regret', 11]], role: 'Koffiebar',
    chat: ['Our oat milk is from oats that were raised without stress.', 'We are cashless, plastic-free and nearly customer-free.', 'This wall is reclaimed. From the Noshgey. Do not tell them.'] },
  thee: { floor: [0x2a6a6a, 0xe8d8a8], wall: 0xf0e0c0, band: 0x1a5a5a, counter: 0x6a3a1a, top: 0xc8a050, sign: ['#0f4a4a', '#f2d070'], wear: { shirt: 0xf4f2ec, jacket: 0x2a4a6a, pants: 0x3a3428 }, seats: 'low',
    acts: ['koffie', 'fed', 'klant'], fed: [['mint tea and a msemen with honey', 4], ['a plate of baghrir and amlou', 5], ['harira and dates', 6]], role: 'Theehuis',
    chat: ['Tea first, business after. Always tea first.', 'Pour from high. Higher. The foam is the respect.', 'The men play cards at that table since 1989. Nobody has won yet.'] },
  gok: { floor: [0x3a1a4a, 0x2a1238], wall: 0x2a1a3a, band: 0xd8202a, counter: 0x1a1a22, top: 0xd8b040, sign: ['#1a0a2a', '#ff4ad0'], wear: { shirt: 0x1a1a1a, jacket: 0x6a1a2a, pants: 0x1a1a1a },
    acts: ['gok'], role: 'Gokhal',
    chat: ['The machines pay out. Mostly to the gemeente.', 'Five goes a day, meneer. The gemeente counts. I count. The machine counts.', 'That man has been on number four since Tuesday.'] },
  tabak: { floor: [0xb8b6b0, 0xa8a6a0], wall: 0xf2ece0, band: 0x1a3a6a, counter: 0x6a3e1a, top: 0x2a1a0e, sign: ['#1a3a6a', '#f2c14e'], wear: { shirt: 0x8a2a24, pants: 0x2a2a30 },
    acts: ['kras', 'treat'], treat: ['a fles oude jenever for the crew\'s vrijdagmiddag', 40], role: 'Tabak',
    chat: ['Krant, kraslot, kauwgom. The three K\'s of civilisation.', 'Somebody always needs one battery. Never two. One.', 'The Staatsloterij gave away a car last week. Not here. Never here.'] },
  kruid: { floor: [0xc89a5a, 0xb8884a], wall: 0xf0dcb0, band: 0x8a3a1a, counter: 0x6a3a1a, top: 0xc8a050, sign: ['#6a2a0e', '#f2d070'], wear: { shirt: 0xe8e0c8, jacket: 0x6a4a2a, pants: 0x3a3428 },
    acts: ['spice', 'klant'], role: 'Kruiden',
    chat: ['Smell this. No, really, put your nose in it. That is a real spice.', 'The cheap stuff is cut with sawdust. Mine is cut with love. And a little sawdust.', 'Your father bought here when this shop was a cart.'] },
  kaas: { floor: [0xd8b080, 0xd8b080], wall: 0xf6eccc, band: 0x6a3e1a, counter: 0x6a3e1a, top: 0xe8d8b0, sign: ['#6a3e1a', '#f6c12a'], wear: { shirt: 0xf4f2ec, pants: 0x2a3a5a }, hat: 0.5,
    acts: ['fed', 'treat', 'klant'], fed: [['a proefje oude kaas, and then another', 3], ['a broodje komijnekaas', 4]], treat: ['a kaasplank for the koffiehoek', 55], role: 'Kaashandel',
    chat: ['Jong, belegen, oud, overjarig. Like my customers.', 'Komijnekaas without real komijn is just kaas with dots.', 'A proefje? Everybody wants a proefje. Nobody wants a kilo.'] },
  kapper: { floor: [0xf2efe6, 0x1a1a1e], wall: 0xf4f4f2, band: 0x1a1a1e, counter: 0x1a1a1e, top: 0xd8d8d8, sign: ['#1a1a1e', '#f4f4f2'], wear: { shirt: 0x1a1a1e, pants: 0x1a1a1e }, seats: 'wait',
    acts: ['svc'], svc: ['A fresh cut (W 15)', 'Short on the sides, long on attitude. The buurt notices.'], role: 'Kapper',
    chat: ['I hear everything first. Haircuts are just an excuse.', 'Who did your hair last time? Never mind. Sit down.', 'Fades, flat-tops, the Ajax-1995. Everything.'] },
  fiets: { floor: [0x6a6a66, 0x5a5a56], wall: 0xd8d4c8, band: 0x1f6a44, counter: 0x4a4a46, top: 0x2a2a2a, sign: ['#1f6a44', '#f4f2ec'], wear: { shirt: 0x2a4a7a, jacket: 0x2a4a7a, pants: 0x2a3a5a },
    acts: ['svc'], svc: ['Service for Pa\'s fiets (W 10)', 'New chain, new bell, same rust. Everyone on the street hears you coming now. In a good way.'], role: 'Fietsenmaker',
    chat: ['Three stolen bikes came in to be fixed this week. Two were mine.', 'A Gazelle from 1971. They do not make them like that. They make them like that in China now.', 'Flat tyre? Glass. Always glass. The whole city is glass.'] },
  was: { floor: [0xe4f0fa, 0x9ac0e0], wall: 0xe4f0fa, band: 0x2a8ad8, counter: 0xd8d0c0, top: 0xf4f4f4, sign: ['#2a8ad8', '#ffffff'], wear: { shirt: 0x9ac0e0, pants: 0x2a2a30 }, seats: 'wait',
    acts: ['svc'], svc: ['Clean the raid shirt (W 8)', 'Spotless. She asked no questions. She has seen worse, she says.'], role: 'Wasserette',
    chat: ['Machine three eats socks. One per wash. Never two.', 'People think nobody listens in a wasserette. Everybody listens in a wasserette.', 'Forty degrees for colours, sixty for whites, ninety for whatever you did last night.'] },
  groen: { floor: [0xd8d4c8, 0xc8c4b8], wall: 0xeaf2e4, band: 0x2f8a3a, counter: 0x2f8a3a, top: 0xf4f0e6, sign: ['#2f8a3a', '#f4f0e6'], wear: { shirt: 0x7a9a5a, pants: 0x3a3a40 },
    acts: ['treat', 'svc'], treat: ['a big plant for the koffiehoek in the loods', 35], svc: ['A bos tulpen for the buurt (W 12)', 'You hand them out on the stoep. Three omas, one handhaver, one very confused tourist.'], role: 'Bloemen',
    chat: ['Tulpen from Aalsmeer, roses from Kenya, me from Purmerend.', 'Flowers are the only thing people buy when they feel guilty AND when they feel happy.', 'A plant in the office: twelve percent more productive. I read it somewhere. On a plant.'] },
  kantoor: { floor: [0xb8b6b0, 0xb8b6b0], wall: 0xf4f4f2, band: 0x5a6a7a, counter: 0xd8d8d8, top: 0x5a6a7a, sign: ['#2a3a5a', '#f4f4f2'], wear: { shirt: 0xe8eef4, jacket: 0x2a3a5a, pants: 0x2a2a30 }, seats: 'wait',
    acts: ['chat'], role: 'Kantoor',
    chat: ['Take a number. There is no number machine. Take one anyway.', 'The form is online. The website is offline. Welcome.', 'We close at five. At ten to five we are already closed.'] },
  winkel: { floor: [0xc8b898, 0xb8a888], wall: 0xf4ece0, band: 0x6a5a8a, counter: 0x6a4a2a, top: 0x3a2a1e, sign: ['#3a2a4a', '#f2e0b0'], wear: { shirt: 0x5a7a9a, pants: 0x3a3a40 },
    acts: ['snuffel'], role: 'Winkel',
    chat: ['Everything has a price. Most things have two.', 'We are open till six. Or till I get bored.', 'Just looking? Everybody is just looking. Then they buy a lamp.'] },
  yoga: { floor: [0xd8b88a, 0xd8b88a], wall: 0xf6f0e6, band: 0x9ac8b8, counter: 0xe8e0d0, top: 0x9ac8b8, sign: ['#9ac8b8', '#2a3a3a'], wear: { shirt: 0x9ac8b8, pants: 0x5a4a7a, sleeves: 'short' },
    acts: ['svc', 'fed'], fed: [['a kombucha that tastes of a forest floor', 6], ['a matcha bliss ball', 5]], svc: ['One class (W 12)', 'You fell over twice in the tree pose. They loved you anyway.'], role: 'Yoga',
    chat: ['Breathe in the IJ. Breathe out the Noshgey.', 'Your aura is very komijn today. Very brown. Very grounded.', 'Namaste. The changing room is on the left. The kombucha is extra.'] },
  hotel: { floor: [0xf2ecd8, 0x8a8478], wall: 0xf4ead8, band: 0x0f4a3a, counter: 0x3a2412, top: 0xf2ecd8, sign: ['#0f4a3a', '#e8c46a'], wear: { shirt: 0x0f4a3a, pants: 0x0f4a3a }, seats: 'sofa',
    acts: ['fed', 'koffie'], fed: [['the lunch van de chef in the lobby', 25], ['a club sandwich on a silver tray', 18]], role: 'Hotel',
    chat: ['Room 7 has the canal view. If you stand on the bed.', 'We had a famous guest once. He asked us not to say who. We still do not know.', 'Breakfast is till ten. The tourists come at five past. Every day.'] },
};
// per sign: what the counter sells when it is more specific than the style (fed lists, svc)
const BY_SIGN = [
  [/UIT DE MUUR|KROKET/, { fed: [['a kroket uit de muur, no small talk', 2], ['two frikandellen from the wall', 3]] }],
  [/STROOPWAFEL/, { fed: [['a warm stroopwafel, dripping', 3], ['a bag of stroopwafelkruimels', 2]], treat: ['a doos verse stroopwafels for the crew', 40] }],
  [/BROODJE/, { fed: [['a broodje gezond, which is a lie', 5], ['a broodje kroket', 4], ['a broodje van de dag', 5]] }],
  [/GEHAKTBALLETJE|BITTERBAL/, { fed: [['a gehaktbal with mustard on white', 4], ['eight bitterballen, mustard is free', 5]] }],
  [/SLIJTERIJ/, { acts: ['treat'], treat: ['a fles oude jenever for the crew\'s vrijdagmiddag', 40] }],
  [/AVONDWINKEL|ALTIJD OPEN|NACHTWINKEL/, { acts: ['fed', 'kras'], fed: [['a bag of paprika crisps and a cola', 3], ['one onion, a lighter and a Mars', 3]] }],
  [/SIGAREN/, { acts: ['treat', 'kras'], treat: ['a kistje sigaren for the crew\'s vrijdagmiddag', 45] }],
  [/BOOTVERHUUR/, { acts: ['svc'], svc: ['A rondje gracht in a sloep (W 15)', 'Twenty minutes on the water. Half the kade waved at you. The other half asked for a lift.'] }],
  [/DOUANE/, { acts: ['douane'] }],
  [/COWORKING/, { acts: ['koffie'] }],
  [/STOMERIJ/, { svc: ['Your suit for the Kaaskorf, pressed (W 10)', 'Pressed like new. Your father wore his suit to two weddings and a court case.'] }],
  [/TOUW/, { acts: ['snuffel'] }],
];
// a vaste klant wants this, first one that is open (blends, or [ing] for raw spice)
const WANTS = {
  shoarma: ['woestijn', 'kebab', 'kip', 'lams', 'speciaal'], snack: ['friet', 'slager', 'kip'], vis: ['friet', 'polder', 'kip'], slager: ['slager', 'kip'], bakker: [['kaneel'], ['kardemom']],
  pannenkoek: [['kaneel'], 'polder'], uien: ['friet', 'polder', 'kip'], cafe: ['slager', 'friet', 'kip'], hip: ['groen', ['zaatar'], 'kip'], thee: [['kardemom'], 'woestijn', ['raselhanout'], 'kip'],
  kruid: ['speciaal', 'woestijn', 'kebab', 'groen', 'kip'], kaas: [['komijn'], ['fenegriek']], hotel: ['slager', 'kip'],
};
const SNUFFEL = [['a lamp shaped like a tulip', 0], ['a box of Donald Ducks from 1983', 40], ['a painting of a windmill, signed "?"', 120], ['a teapot without a lid', 0], ['a Delfts blauw tegeltje, real', 60], ['a VHS of the 1988 Euro final', 25],
  ['a cheese slicer with a story', 15], ['a brass ship\'s bell', 90], ['a fondue set, unused, of course', 10], ['a stack of Libelle magazines', 0], ['a klok from a Zaans house', 150], ['one klomp, size 46', 5]];
// the people who sit and queue
const CUST = [
  mk({ skin: 0xf0c8a8, hair: 0x6a4a2a, hs: 'normal', body: 'slim', shirt: 0x3a5a7a, pants: 0x3a3a40 }),
  mk({ fem: 1, skin: 0xc8946a, hair: 0x1a1210, hs: 'curly', body: 'slim', shirt: 0xe8c040, pants: 0x2a3a5a }),
  mk({ skin: 0xb8845a, hair: 0x1a1210, hs: 'buzz', body: 'stocky', shirt: 0x2a2a2a, jacket: 0x8a6a4a, pants: 0x3a3428 }),
  mk({ fem: 1, skin: 0xf2d0b8, hair: 0xe8c860, hs: 'big', body: 'stocky', shirt: 0x5a8a5a, pants: 0x3a3a40, skirt: 0x3a3a40 }),
  mk({ skin: 0xe0b090, hair: 0xb8b0a2, hs: 'normal', glasses: 1, body: 'big', shirt: 0xe8e0c8, jacket: 0x5a4a3a, pants: 0x4a4a3a, hat: 'fedora', hatC: 0x3a3a3a }),
  mk({ fem: 1, skin: 0x8a5a3a, hair: 0x1a1210, hs: 'long', body: 'slim', shirt: 0xc85a4a, pants: 0x2a2a30 }),
];

export function createBinnen(deps) {
  const { scene, player, state } = deps;
  const rooms = {}, keepers = new Map(); let inside = null, prev = null, light = null, crowd = [];
  const S = () => { const s = state.binnen && typeof state.binnen === 'object' ? state.binnen : (state.binnen = {}); s.klant = s.klant && typeof s.klant === 'object' ? s.klant : {}; const d = deps.day() | 0; if (!s.today || s.today.d !== d) s.today = { d, done: {}, treats: 0, kras: 0 }; return s; };
  const done = (v, what) => !!S().today.done[`${v.id}:${what}`], mark = (v, what) => { S().today.done[`${v.id}:${what}`] = 1; deps.save(); };
  const wl = deps.wl;

  // ---------------------------------------------------------------- the shell and the dressing
  function build(style) {
    if (rooms[style]) return rooms[style];
    const D = ST[style], g = new THREE.Group(); g.visible = false; scene.add(g); const Kt = meubelKit(deps.kit()), hw = RW / 2, hd = RD / 2, B = (...a) => Kt.box(...a), C = (...a) => Kt.cyl(...a);
    const plank = D.floor[0] === D.floor[1], fk = (plank && style !== 'kantoor') || look(D.floor[0]) === WOOD ? WOOD : PLAIN, wk = look(D.wall) === WOOD ? WOOD : PLAIN; // boards or tiles; plaster or panelling, never the steel a grey would get
    for (let i = 0; i < RW; i++) for (let k = 0; k < RD; k++) B(1, 0.04, 1, plank ? D.floor[0] + ((i * 7 + k * 3) % 5) * 0x030202 : (i + k) % 2 ? D.floor[0] : D.floor[1], -hw + 0.5 + i, 0.02, -hd + 0.5 + k, 0, 0, 0, fk);
    if (plank) for (let k = 0; k <= RD; k++) B(RW, 0.042, 0.02, 0x3a2412, 0, 0.022, -hd + k);
    B(RW, RH, 0.15, D.wall, 0, RH / 2, -hd, 0, 0, 0, wk); B(0.15, RH, RD, D.wall, -hw, RH / 2, 0, 0, 0, 0, wk); B(0.15, RH, RD, D.wall, hw, RH / 2, 0, 0, 0, 0, wk); // walls; the front stays open to the camera
    B(RW, 0.9, 0.04, D.band, 0, 0.45, -hd + 0.09); B(0.04, 0.9, RD, D.band, -hw + 0.09, 0.45, 0); B(0.04, 0.9, RD, D.band, hw - 0.09, 0.45, 0); // the lambrisering
    B(RW, 0.12, 0.2, 0x3a2412, 0, RH - 0.06, -hd + 0.1); for (const x of [-hw + 0.1, hw - 0.1]) B(0.2, 0.12, RD, 0x3a2412, x, RH - 0.06, 0);
    for (const [x0, x1] of [[-hw, DOOR.x - 0.7], [DOOR.x + 0.7, hw]]) B(x1 - x0, 0.45, 0.14, D.wall, (x0 + x1) / 2, 0.22, hd); // the low cutaway front, door gap in it
    B(1.2, 0.03, 0.6, 0x5a3a24, DOOR.x, 0.05, hd - 0.4); // doormat
    // the counter, the till, the bell, shelves behind the keeper
    Kt.at(-1.7, -1.7, 0, () => Kt.counter(4.6, { h: 1.03, d: 0.8, body: D.counter, top: D.top, bare: true }));
    Kt.till(0.2, 1.06, -1.72); C(0.07, 0.09, 0.08, 0xd8b040, -3.6, 1.1, -1.55, 10);
    for (let s = 0; s < 3; s++) { B(4.2, 0.05, 0.36, 0x6a4a2a, -2.1, 1.3 + s * 0.48, -hd + 0.28); if (/^(pannenkoek|was|slager|kapper|fiets|gok|groen|kantoor|hip)$/.test(style)) for (let k = 0; k < 13; k++) if ((k * 5 + s * 3) % 7) Kt.at(-4.0 + k * 0.315, -hd + 0.28, -Math.PI / 2, () => goods(Kt, 0.24, [D.band, D.top, 0xe8e0c8, D.counter][(k + s) % 4], 0, 1.325 + s * 0.48, 0, k + s * 4)); }
    // on the left wall: a framed print (a gracht, a windmill, a cheese) and a rack of the shop's goods by the door
    B(0.05, 0.9, 1.2, 0x3a2412, -hw + 0.1, 1.9, 0.4); B(0.06, 0.74, 1.04, [0x8ab8d8, 0xe8c070, 0x9ab88a][hash(style) % 3], -hw + 0.12, 1.9, 0.4); B(0.07, 0.3, 1.04, [0x6a8a5a, 0x8a5a3a, 0x2a4a7a][hash(style) % 3], -hw + 0.13, 1.68, 0.4);
    if (D.rack !== false) { const rc = D.goods || [D.band, D.counter, 0xe8e0c8, D.top]; wallShelf(Kt, -hw + 0.32, 2.2, 1.6, 1.5, 0.45, 1, rc, 3, 5, 0.28); }
    const sol = [[-4.0, 0.6, -2.15, -1.25], ...(D.rack !== false ? [[-5, -4.4, 1.35, 3.05]] : [])], seats = [], stands = [[-2.6, -0.55, 0], [-0.9, -0.3, 0], [-1.8, 0.6, 0]], anim = [];
    DRESS[style](Kt, { g, seats, stands, sol, anim, D, hw, hd });
    const m = Kt.build(); if (m) g.add(m);
    { const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshBasicMaterial({ color: 0x120c08 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; g.add(ground); } // nothing of the street round the room
    // the shop's name on the counter front, redrawn for every shop of this style
    const c = document.createElement('canvas'); c.width = 768; c.height = 160; const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
    const plaque = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.7), new THREE.MeshBasicMaterial({ map: tx })); plaque.position.set(-1.7, 0.55, -1.29); g.add(plaque); // on the front of the counter, where the camera sees it
    const solids = sol.map(() => deps.solid(1e6, 1e6 + 0.1, 1e6, 1e6 + 0.1));
    return (rooms[style] = { g, c, tx, sol, solids, seats, stands, anim, style });
  }
  function drawPlaque(r, v) {
    const x = r.c.getContext('2d'), [bg, fg] = ST[r.style].sign;
    x.fillStyle = bg; x.fillRect(0, 0, 768, 160); x.strokeStyle = fg; x.lineWidth = 6; x.strokeRect(8, 8, 752, 144); x.fillStyle = fg; x.textAlign = 'center';
    let fs = 72; x.font = `900 ${fs}px Arial`; while (x.measureText(v.sign).width > 700 && fs > 30) { fs -= 4; x.font = `900 ${fs}px Arial`; }
    x.fillText(v.sign, 384, 82); x.font = 'italic 700 30px Arial'; x.globalAlpha = 0.8; x.fillText(v.sub, 384, 130); x.globalAlpha = 1; r.tx.needsUpdate = true;
  }

  // ---------------------------------------------------------------- who stands behind the counter
  function keeperOf(v) {
    if (v.keeper) return v.keeper;
    const h = hash(v.id), key = v.key, nm = Object.keys(SIGN_NAMES).find((w) => new RegExp(`\\b${w}\\b`).test(v.sign)), D = ST[v.style];
    const fem = nm ? !!SIGN_NAMES[nm][1] : (h >>> 3) % 5 < 2;
    const name = nm ? SIGN_NAMES[nm][0] : (fem ? F_NAMES : M_NAMES)[key] ? (fem ? F_NAMES : M_NAMES)[key][(h >>> 5) % (fem ? F_NAMES : M_NAMES)[key].length] : fem ? 'Ria' : 'Kees';
    const skins = key === 'sand' ? SKINS.slice(3) : SKINS, w = D.wear, hat = D.hat && ((h >>> 9) % 10) / 10 < D.hat;
    const look = mk({ ...(fem ? { fem: 1 } : {}), skin: skins[(h >>> 11) % skins.length], hair: HAIRS[(h >>> 13) % HAIRS.length], hs: fem ? ['long', 'big', 'curly', 'normal'][(h >>> 15) % 4] : ['normal', 'slick', 'buzz', 'curly'][(h >>> 15) % 4],
      body: ['slim', 'stocky', 'big', 'slim', 'fat'][(h >>> 17) % 5], ...(!fem && (h >>> 19) % 3 === 0 ? { stache: 1 } : {}), ...(!fem && (h >>> 19) % 3 === 1 && key === 'sand' ? { beard: 0x1a1210 } : {}), ...((h >>> 21) % 4 === 0 ? { glasses: 1 } : {}),
      ...(hat ? { hat: 'chef', hatC: 0xf4f2ec } : fem && key === 'sand' && (h >>> 23) % 2 ? { hat: 'wrap', hatC: [0x3a5a8a, 0x7a2a4a, 0x2f6a3a][(h >>> 24) % 3] } : {}),
      shirt: w.shirt, jacket: w.jacket ?? w.shirt, pants: w.pants, ...(fem && (h >>> 25) % 2 ? { skirt: w.pants } : {}), sleeves: w.sleeves || 'long' });
    return (v.keeper = { name, look, fem });
  }
  function figure(v) {
    const k = keeperOf(v); let p = keepers.get(v.id);
    if (!p) { p = deps.makePerson(k.look); keepers.set(v.id, p); if (keepers.size > (deps.low ? 8 : 14)) { const [oid, op] = keepers.entries().next().value; if (op.parent) op.parent.remove(op); keepers.delete(oid); } }
    return p;
  }

  // ---------------------------------------------------------------- in and out
  function enter(v) {
    v.style = v.style || styleOf(v.sign); const D = ST[v.style];
    v.sub = v.sub || `${D.role}${v.home ? ' · Kipkruidenkade' : ''}`;
    deps.beep(1320, 0.05, 'sine', 0.04); setTimeout(() => deps.beep(990, 0.12, 'sine', 0.035), 90); // de winkelbel
    transit.go(() => {
      const r = build(v.style), face = v.face || 1, ox = v.x - DOOR.x, oz = v.z - face * BACK;
      prev = { bounds: deps.bounds(), door: { x: v.x, z: v.z, face } };
      for (const q of Object.values(rooms)) if (q !== r) q.g.visible = false;
      r.g.position.set(ox, 0, oz); r.g.visible = true; inside = { v, r };
      r.sol.forEach((s, i) => Object.assign(r.solids[i], { minx: ox + s[0], maxx: ox + s[1], minz: oz + s[2], maxz: oz + s[3] }));
      if (!light) { light = new THREE.PointLight(0xfff0d8, 0, 16, 1.4); scene.add(light); }
      light.position.set(ox, RH - 0.3, oz); light.intensity = 2.4;
      drawPlaque(r, v);
      const p = figure(v); r.g.add(p); p.position.set(KEEP.x, 0, KEEP.z); p.rotation.y = 0; inside.p = p;
      people(v, r);
      player.position.set(ox + DOOR.x, 0, oz + DOOR.z); player.rotation.y = Math.PI;
      deps.setBounds({ x0: ox - RW / 2 + 0.35, x1: ox + RW / 2 - 0.35, z0: oz - RD / 2 + 0.3, z1: oz + RD / 2 - 0.2 });
      deps.snapCam();
      const k = keeperOf(v); deps.toast(v.name.toUpperCase(), `${k.name} behind the counter${crowd.filter((c) => c.visible).length ? ', and a few people in' : ''}.`, 2.6);
      S(); state.binnen.visits = (state.binnen.visits | 0) + 1;
    }, { label: v.name, theme: 'room' });
  }
  function people(v, r) { // regulars: seated where the style has seats, queueing otherwise; more in the evening at the bars
    const h = deps.hour(), evening = h >= 18 || h < 2, bar = ['cafe', 'thee', 'pannenkoek', 'hip', 'gok'].includes(v.style);
    const n = Math.min(deps.low ? 2 : 4, (hash(v.id + S().today.d) % 3) + (bar && evening ? 2 : bar ? 1 : 0));
    while (crowd.length < (deps.low ? 2 : 4)) { const p = deps.makePerson(CUST[crowd.length % CUST.length]); p.visible = false; crowd.push(p); }
    crowd.forEach((p, i) => {
      if (p.parent !== r.g) r.g.add(p);
      const seat = r.seats.length ? r.seats[(i * 2 + (hash(v.id) % 2)) % r.seats.length] : null, stand = r.stands[i % r.stands.length];
      const u = p.userData; if (seat) { deps.sit(p, seat[3] ?? 0.47); p.position.set(seat[0], 0, seat[1]); p.rotation.y = seat[2]; }
      else { if (u.seated) { u.seated = false; u.body.position.y = 0; u.legs.forEach((l) => { l.rotation.x = 0; }); } p.position.set(stand[0], 0, stand[1]); p.rotation.y = Math.PI + (stand[2] || 0); }
      p.visible = i < n;
    });
  }
  function leave() {
    if (!inside) return; const p = prev, r = inside.r;
    deps.beep(990, 0.08, 'sine', 0.03);
    transit.go(() => {
      inside = null; r.g.visible = false; if (light) light.intensity = 0; for (const s of r.solids) Object.assign(s, { minx: 1e6, maxx: 1e6 + 0.1, minz: 1e6, maxz: 1e6 + 0.1 });
      deps.setBounds(p ? p.bounds : null); if (p) { player.position.set(p.door.x, 0, p.door.z + p.door.face * 0.9); player.rotation.y = p.door.face > 0 ? 0 : Math.PI; } prev = null; deps.snapCam();
    });
  }

  // ---------------------------------------------------------------- the menu at the counter
  const spec = (v) => { let o = { ...ST[v.style] }; for (const [re, s] of BY_SIGN) if (re.test(v.sign)) o = { ...o, ...s }; return o; };
  const crewN = () => (deps.crewN ? deps.crewN() : 0);
  function want(v) { // what this kitchen would order, if it is open to Eddy yet
    for (const w of (WANTS[v.style] || [])) {
      if (Array.isArray(w)) { const g = INGREDIENTS.find((x) => x.id === w[0]); if (g && ingOpen(g, state)) return { ing: g.id, name: g.name, per: g.base }; }
      else { const b = BLENDS.find((x) => x.id === w); if (b && blendOpenSt(b, state)) return { blend: b.id, name: b.name, per: b.value }; }
    }
    return null;
  }
  const have = (w) => { const e = deps.econ.ensure(); if (w.blend) return (e.blends[w.blend] && e.blends[w.blend].kg) || 0; return Object.entries(e.stock).filter(([k]) => k.startsWith(w.ing + ':')).reduce((a, [, x]) => a + x, 0); };
  function take(w, kg) {
    const e = deps.econ.ensure(); if (have(w) + 1e-6 < kg) return false;
    if (w.blend) { const b = e.blends[w.blend]; b.kg = +(b.kg - kg).toFixed(2); if (b.kg <= 0.001) delete e.blends[w.blend]; return true; }
    let need = kg; for (const gr of ['lampas', 'std', 'bio']) { const k = `${w.ing}:${gr}`, x = e.stock[k] || 0, t = Math.min(x, need); if (t > 0) { e.stock[k] = +(x - t).toFixed(2); if (e.stock[k] <= 0.001) delete e.stock[k]; need -= t; } if (need <= 1e-6) break; }
    return true;
  }
  const kshort = (v) => keeperOf(v).name;
  function talk() {
    const { v, p } = inside, k = keeperOf(v), sp = spec(v), opts = [], E = 'Eddy Jr.';
    p.rotation.y = Math.atan2(player.position.x - p.getWorldPosition(new THREE.Vector3()).x, player.position.z - p.getWorldPosition(new THREE.Vector3()).z);
    const fedL = sp.fed ? sp.fed[hash(v.id + S().today.d) % sp.fed.length] : v.key && wl ? [wl.snack(v.key), 4] : null;
    for (const a of sp.acts) {
      if (a === 'fed' && fedL) opts.push([done(v, 'fed') ? `${cap1(fedL[0])} (had it today)` : `${cap1(fedL[0])}, ${fmt(fedL[1])} · +1 hit next raid`, 'fed']);
      if (a === 'treat' && sp.treat && crewN()) opts.push([done(v, 'treat') ? 'Traktatie (sent one today)' : `Traktatie: ${sp.treat[0]}, ${fmt(sp.treat[1])}`, 'treat']);
      if (a === 'koffie') opts.push([done(v, 'koffie') ? `${v.style === 'thee' ? 'Muntthee' : 'Koffie'} (W 3)` : `${v.style === 'thee' ? 'Muntthee' : 'Koffie'} and the gossip (W 3)`, 'koffie']);
      if (a === 'rondje') opts.push([done(v, 'rondje') ? 'Rondje (gave one today)' : 'Een rondje voor de zaak (W 40) · buurt rep', 'rondje']);
      if (a === 'spice' && state.table) opts.push([done(v, 'spice') ? 'Raw spice (sold out today)' : 'Raw spice off the shelf', 'spice']);
      if (a === 'klant' && state.table && want(v)) { const c = S().klant[v.id]; opts.push([c && c.miss < 2 ? `Vaste klant · ${WD_NAME[c.wd]}` : '"I sell spice, actually"', 'klant']); }
      if (a === 'gok') opts.push(['Fruitautomaat (W 10)', 'gok']);
      if (a === 'kras') opts.push([`Kraslot (W 5) · ${Math.max(0, 3 - S().today.kras)} left today`, 'kras']);
      if (a === 'svc' && sp.svc) opts.push([done(v, 'svc') ? `${sp.svc[0].replace(/ \(.*\)/, '')} (done today)` : sp.svc[0], 'svc']);
      if (a === 'snuffel') opts.push([done(v, 'snuffel') ? 'Snuffelen (done today)' : 'Snuffelen in de bakken (W 10)', 'snuffel']);
      if (a === 'douane') opts.push([done(v, 'douane') ? 'Inklaren (done today)' : 'Inklaringsformulier (W 1.500) · Abdavissies heat down', 'douane']);
    }
    if (v.folk && deps.serve) opts.push(['Klusje?', 'klus']);
    opts.push(['Even kletsen', 'chat'], ['Tot ziens', 'bye']);
    const hi = v.folk && v.folk.lines ? pick(v.folk.lines) : Math.random() < 0.5 && v.key && wl ? wl.line(v.key).replace(/^"|"$/g, '') : pick(sp.chat); // Eddy's street: the keeper's own lines
    deps.choice(`${k.name} · ${v.name}`, hi, opts.map((o) => o[0]), (i) => act(v, opts[i] && opts[i][1], sp, fedL));
    function act(v, a, sp, fedL) {
      const who = k.name;
      if (a === 'fed') {
        if (done(v, 'fed')) return deps.dialogue([[who, 'Again? Your belly needs a rest, jongen. Tomorrow.']]);
        if (!wl.pay(fedL[1])) return; mark(v, 'fed'); const wo = deps.woning && deps.woning(); if (wo) wo.ensure().fedDay = deps.day() | 0; wl.rep(v.key, 1, `ate at ${v.name}`); deps.beep(520, 0.1, 'triangle', 0.04);
        deps.dialogue([[who, `${cap1(fedL[0])}. Eet smakelijk.`], [E, pick(['(Not bad. Not Pa\'s, but not bad.)', '(I could fight a Lampas van now.)', '(That will carry me through a raid.)'])]], () => deps.toast('LEKKER', '+1 hit on your next raid.', 2.5));
      } else if (a === 'treat') {
        if (done(v, 'treat')) return deps.dialogue([[who, 'Your crew already got theirs today. Don\'t spoil them.']]);
        if (S().today.treats >= 2) return deps.dialogue([[who, 'Two traktaties in one day? They will never work again. Tomorrow.']]);
        if (!wl.pay(sp.treat[1])) return; mark(v, 'treat'); S().today.treats++; if (deps.pep) deps.pep(6); wl.rep(v.key, 1, `a traktatie from ${v.name}`); deps.save(); deps.beep(660, 0.1, 'triangle', 0.05);
        deps.dialogue([[who, `${cap1(sp.treat[0])}. My nephew brings it round to the loods on the bakfiets.`]], () => deps.toast('TRAKTATIE', `The Naknikim cheer. Crew mood +6.`, 2.8));
      } else if (a === 'koffie') {
        if (!wl.pay(3)) return; if (done(v, 'koffie')) return deps.dialogue([[who, pick(sp.chat)], [E, '(Old news. Somebody else will know more tomorrow.)']]);
        mark(v, 'koffie'); wl.rep(v.key, 1, `koffie at ${v.name}`); wl.cafe(who, v.key);
      } else if (a === 'rondje') {
        if (done(v, 'rondje')) return deps.dialogue([[who, 'One rondje a day, Eddy. Otherwise they stop going home.']]);
        if (!wl.pay(40)) return; mark(v, 'rondje'); wl.rep(v.key, 3, `a round at ${v.name}`); deps.beep(784, 0.1, 'triangle', 0.05);
        deps.dialogue([[who, 'RONDJE VAN EDDY! (The whole bar raises a glass.)'], ['Een vaste gast', `Op Freddy\'s zoon! Proost!`], [E, '(Forty Wilders well spent. The buurt will remember.)']]);
      } else if (a === 'spice') spice(v, who);
      else if (a === 'klant') klant(v, who);
      else if (a === 'gok') wl.gok(v.name);
      else if (a === 'kras') kras(who);
      else if (a === 'svc') {
        if (done(v, 'svc')) return deps.dialogue([[who, pick(sp.chat)]]);
        const cost = +((sp.svc[0].match(/W (\d+)/) || [0, 0])[1]); if (cost && !wl.pay(cost)) return; mark(v, 'svc'); wl.rep(v.key, 3, sp.svc[0].replace(/ \(.*\)/, '').toLowerCase()); deps.dialogue([[who, sp.svc[1]]]);
      } else if (a === 'snuffel') snuffel(v, who);
      else if (a === 'douane') douane(v, who);
      else if (a === 'klus') { if (!deps.serve(v.folk)) deps.dialogue([[who, pick(sp.chat)]]); }
      else if (a === 'chat') {
        const first = !done(v, 'hi'); deps.dialogue([[who, pick(sp.chat)], [E, pick(['Ha. Fair.', 'Respect.', 'Sounds about right.', 'Pa would have liked you.'])]], () => { if (first) { mark(v, 'hi'); wl.rep(v.key, 1, `a chat in ${v.name}`); } });
      }
    }
  }
  function spice(v, who) { // raw spice, a crate a day, and one go at afdingen (the price and crate follow the buurt's standing: js/buurtrep.js perks, design 3-district-favours)
    const gs = INGREDIENTS.filter((g) => ingOpen(g, state)); if (!gs.length) return deps.dialogue([[who, 'Come back when you have a warehouse to put it in.']]);
    if (done(v, 'spice')) return deps.dialogue([[who, 'That was all I had for today. Tomorrow a new crate.']]);
    const pref = /GROENTEBOER/.test(v.sign) ? gs.filter((g) => ['knoflook', 'uienpoeder'].includes(g.id)) : /DADELS|SOUK|BAZAAR/.test(v.sign) ? gs.filter((g) => ['raselhanout', 'harissa', 'kardemom', 'komijn'].includes(g.id)) : /SCHEEPS/.test(v.sign) ? gs.filter((g) => ['kaneel', 'kurkuma', 'peper'].includes(g.id)) : gs;
    const pk = wl.perks ? wl.perks(v.key) : { kruidMul: 0.85, kruidKg: 1 }, pool = pref.length ? pref : gs, g = pool[(S().today.d + hash(v.id)) % pool.length], kg = 5 * K * pk.kruidKg; let off = S().today.done[`${v.id}:afd`] === 2 ? 0.8 : 1;
    const ask = () => { const price = Math.round(g.base * kg * pk.kruidMul * off / 5) * 5, haggled = S().today.done[`${v.id}:afd`];
      deps.choice(who, `<b>${kg} kg ${g.name}</b> for ${fmt(price)}. Cheaper than the Kruidenbeurs and it goes on your shelves today.${pk.kruidMul < 0.85 ? ` <i>(The buurt knows you: ${Math.round((1 - pk.kruidMul) * 100)}% under the beurs${pk.kruidKg > 1 ? ', a double crate' : ''}.)</i>` : ''}${off < 1 ? ' <i>(Afgedongen: 20% off.)</i>' : ''}`, [`Buy (${fmt(price)})`, ...(haggled ? [] : ['Afdingen']), 'Not today'], (i) => {
        if (i === 1 && !haggled) { // haggle: better odds when the buurt likes Eddy
          const repv = deps.repOf ? deps.repOf(v.key) : 0, odds = 0.35 + Math.max(-0.2, Math.min(0.35, repv / 200)) + (deps.skill ? deps.skill('hgPush') : 0); // + Eddy's Afdingen (js/vaardigheden.js)
          if (Math.random() < odds) { S().today.done[`${v.id}:afd`] = 2; off = 0.8; if (deps.xp) deps.xp('afdingen', 8, `${who} gave in.`); deps.save(); deps.dialogue([[who, pick(['Pff. For Freddy\'s son. Twenty percent. Do not tell anybody.', 'You haggle like your father. Fine. Fine!', 'My children will starve. Okay. Twenty off.'])]], ask); }
          else { S().today.done[`${v.id}:afd`] = 1; deps.save(); deps.dialogue([[who, pick(['Afdingen? In MY shop? The price is the price.', 'Ha! Nice try. The price stays.', 'I have a mortgage, jongen. No.'])]], ask); }
          return;
        }
        if (i !== 0 || !wl.pay(price)) return; mark(v, 'spice'); const e = deps.econ.ensure(), key = `${g.id}:std`; e.stock[key] = +((e.stock[key] || 0) + kg).toFixed(2); wl.rep(v.key, 1, `bought from ${v.name}`); deps.save();
        deps.toast('INGEKOCHT', `${kg} kg ${g.name} is on your warehouse shelves.`, 3);
      }); };
    ask();
  }
  function klant(v, who) { // a kitchen that buys from Eddy every week
    const w = want(v); if (!w) return; const c = S().klant[v.id], kg = (1 + hash(v.id) % 3) * K * (w.ing ? 0.5 : 1), pay = Math.round(w.per * kg * 1.15 / 5) * 5, h = have(w);
    if (c && c.miss < 2) {
      return deps.dialogue([[who, `Every <b>${WD_NAME[c.wd]}</b> my nephew picks up <b>${c.kg} kg ${c.name}</b> at your loods, ${fmt(c.pay)}. ${have(c) >= c.kg ? 'You have it on the shelf. Good.' : `You are short right now (${Math.floor(have(c))} kg). Do not let me down.`}`]]);
    }
    const lapsed = c && c.miss >= 2, wd = hash(v.id + 'wd') % 7;
    deps.choice(who, `${lapsed ? 'You missed my order twice, so I went to ${rivalSpice(state)}. Their stuff tastes of a paint bucket. ' : 'Spice? Our supplier is a disaster. '}Bring me <b>${kg} kg ${w.name}</b> today, ${fmt(pay)}, and I take it every <b>${WD_NAME[wd]}</b>.${h >= kg ? '' : ` <span style="color:#c33">(You have ${Math.floor(h)} kg in the warehouse.)</span>`}`,
      [h >= kg ? `Deal: ${kg} kg (+${fmt(pay)})` : 'I\'ll bring it', 'No'], (i) => {
        if (i !== 0 || h < kg) { if (i === 0) deps.dialogue([[who, `${w.blend ? 'Mix it' : 'Buy it'} and come back. I am here every day but the bad ones.`]]); return; }
        take(w, kg); deps.addMoney(pay); S().klant[v.id] = { ...w, kg, pay, wd, miss: 0, served: 1, shop: v.name, who }; wl.rep(v.key, 3, `a new vaste klant: ${v.name}`); deps.save(); deps.beep(880, 0.08, 'triangle', 0.05);
        deps.dialogue([[who, pick(['Now THAT is the real thing. Deal.', 'My customers will taste the difference. Deal, Eddy.', 'Freddy\'s quality. Finally. Every week, then.'])]], () => deps.toast('VASTE KLANT', `${v.name} takes ${kg} kg ${w.name} every ${WD_NAME[wd]}: ${fmt(pay)} a time. Keep it on the shelf.`, 4.5));
      });
  }
  function kras(who) {
    if (S().today.kras >= 3) return deps.dialogue([[who, 'Three krasloten a day. After that it is not luck, it is a problem.']]);
    if (!wl.pay(5)) return; S().today.kras++; deps.save(); const r = Math.random(), win = r < 0.01 ? 500 : r < 0.06 ? 50 : r < 0.25 ? 10 : r < 0.4 ? 5 : 0;
    if (win) { deps.addMoney(win); deps.beep(784, 0.08, 'square', 0.04); setTimeout(() => deps.beep(1047, 0.16, 'square', 0.04), 110); }
    deps.toast(win >= 500 ? 'HOOFDPRIJS!' : win ? 'PRIJS' : 'NIETS', win ? `Three ${win >= 50 ? 'cheeses' : 'tulips'} in a row: +${fmt(win)}.` : 'Two tulips and a klomp. Helaas.', 2.6);
  }
  function snuffel(v, who) {
    if (done(v, 'snuffel')) return deps.dialogue([[who, 'You turned the whole shop over already. Come back when the next oma has died. I mean moved.']]);
    if (!wl.pay(10)) return; mark(v, 'snuffel'); const [it, val] = SNUFFEL[(hash(v.id) + S().today.d * 7) % SNUFFEL.length];
    if (val) { deps.addMoney(val); wl.rep(v.key, 1, `found ${it} at ${v.name}`); }
    deps.dialogue([[who, `Ten Wilders, and it is yours: ${it}.`], ['Eddy Jr.', val ? `(The Russian at Spasibo will want this. He does: ${fmt(val)}, cash, no questions.)` : '(Useless. Wonderful. Useless.)']]);
  }
  function douane(v, who) {
    if (done(v, 'douane')) return deps.dialogue([[who, 'Your forms are in order, meneer. Very in order. Go away now.']]);
    if (!wl.pay(1500)) return; mark(v, 'douane'); const H = deps.econ.ensure().heat || (deps.econ.ensure().heat = {}); H.abdavissies = Math.max(0, (H.abdavissies || 0) - 10); deps.save();
    deps.dialogue([[who, 'The inklaringsformulier. Stamped, signed, stamped again. Your containers are very boring now, meneer.'], ['Eddy Jr.', '(The Abdavissies will look the other way for a while. Heat down.)']]);
  }
  // a market day began: the vaste klanten whose weekday it is take their order out of the warehouse
  function onDay() {
    const wd = deps.wd ? deps.wd() : 0, rows = [];
    for (const [id, c] of Object.entries(S().klant)) {
      if (!c || c.miss >= 2 || c.wd !== wd) continue;
      if (take(c, c.kg)) { deps.addMoney(c.pay); c.miss = 0; c.served = (c.served | 0) + 1; rows.push({ name: `${c.who} (${c.shop}, vaste klant)`, want: `${c.kg} kg ${c.name}`, kg: c.kg, note: 'picked it up', pay: c.pay }); }
      else { c.miss = (c.miss | 0) + 1; rows.push({ name: `${c.who} (${c.shop}, vaste klant)`, want: `${c.kg} kg ${c.name}`, note: c.miss >= 2 ? 'MISSED twice: buys elsewhere now (ask again)' : 'MISSED: not in stock', pay: 0 }); }
    }
    if (!rows.length) return;
    const rep = deps.econ.ensure().report; if (rep && Array.isArray(rep.rows)) { rep.rows.push(...rows); rep.paid = (rep.paid || 0) + rows.reduce((a, r) => a + r.pay, 0); }
    const got = rows.filter((r) => r.pay), miss = rows.filter((r) => !r.pay);
    deps.toast('VASTE KLANTEN', `${got.length ? `${got.length} shop${got.length > 1 ? 's' : ''} picked up their order: +${fmt(got.reduce((a, r) => a + r.pay, 0))}. ` : ''}${miss.length ? `${miss.length} came for nothing.` : ''}`, 4.5);
    deps.save();
  }

  // ---------------------------------------------------------------- interacts in the room (one set, whichever room is up)
  const at = (x, z) => () => new THREE.Vector3(inside.r.g.position.x + x, 0, inside.r.g.position.z + z);
  deps.addInteract({ pos: () => (inside ? at(TALK.x, TALK.z)() : new THREE.Vector3(1e6, 0, 1e6)), r: 1.9, enabled: () => !!inside && !deps.busy(), label: () => (inside ? `${kshort(inside.v)} · praten` : ''), act: talk });
  deps.addInteract({ pos: () => (inside ? at(DOOR.x, RD / 2 - 0.25)() : new THREE.Vector3(1e6, 0, 1e6)), r: 1.2, enabled: () => !!inside && !deps.busy(), label: () => 'Naar buiten', act: leave });
  deps.addInteract({ pos: () => (inside ? at(3.6, -2.4)() : new THREE.Vector3(1e6, 0, 1e6)), r: 1.6, enabled: () => !!inside && inside.v.style === 'gok' && !deps.busy(), label: () => 'Fruitautomaat · W 10', act: () => wl.gok(inside.v.name) });

  function update(dt) {
    if (!inside) return; const r = inside.r;
    for (const a of r.anim) a(dt);
    deps.animate(inside.p, 0, dt);
    const P = player.position, kp = inside.p, kx = r.g.position.x + kp.position.x, kz = r.g.position.z + kp.position.z, dx = P.x - kx, dz = P.z - kz;
    const want0 = dx * dx + dz * dz < 20 ? Math.atan2(dx, dz) : 0; kp.rotation.y += Math.atan2(Math.sin(want0 - kp.rotation.y), Math.cos(want0 - kp.rotation.y)) * Math.min(1, dt * 4);
    for (const p of crowd) if (p.visible && p.parent === r.g) { deps.animate(p, 0, dt); const u = p.userData; if (u.seated) { u.eat = (u.eat || Math.random() * 6) + dt; if (u.arms && u.arms[1]) u.arms[1].rotation.x = -1.0 - Math.max(0, Math.sin(u.eat * 1.3)) * 0.5; } }
  }
  const camFocus = (p) => { const r = inside.r; return new THREE.Vector3(r.g.position.x * 0.6 + p.x * 0.4, 0, (r.g.position.z - 0.9) * 0.6 + p.z * 0.4); };
  const camHeight = () => RD * 1.1 + 4.2;
  const klanten = () => Object.values(S().klant).filter((c) => c && c.miss < 2);
  return { enter, leave, update, onDay, inside: () => !!inside, where: () => inside && inside.v, camFocus, camHeight, styleOf, klanten, rooms, keeperOf };
}

// ---------------------------------------------------------------- the dressing of each style, in room coordinates
// x -5..5, z -3.5..3.5; the counter is x -4..0.6 at z -1.7 and the keeper stands behind it at x -1.7; the door is at x 0.6 in the
// front. Free for each style: the right side (x 1.4..4.8) and the front left (x -4.8..-0.6, z 0.3..3). o.sol gets [x0, x1, z0, z1]
// walls of stuff, o.seats [x, z, facing, seat height], o.stands [x, z, turn] for people queueing, o.anim functions of dt.
function tables(K, o, list, col = 0xf4f2ec, chair = 0x6a4022, cloth) {
  list.forEach(([x, z], i) => {
    K.at(x, z, 0, () => K.table(0.9, { d: 0.8, h: 0.775, top: cloth || (col === 0xf4f2ec ? 0xc89a64 : col), leg: 0x3a2a1e, cloth: cloth ? col : undefined, seed: i * 3 + (x > 0 ? 1 : 2) }));
    for (const dx of [-0.65, 0.65]) { K.at(x + dx, z, dx > 0 ? -Math.PI / 2 : Math.PI / 2, () => K.chair({ col: chair })); o.seats.push([x + dx, z, dx > 0 ? -Math.PI / 2 : Math.PI / 2]); }
    o.sol.push([x - 0.5, x + 0.5, z - 0.45, z + 0.45]);
  });
}
// one thing on a shelf along a side wall, about 0.3 deep: a pack, a carton, a pair of jars or a few bottles
function goods(K, d, col, x, y, z, i) {
  const k = (i * 7 + (i >> 2)) % 5;
  if (k < 2) { K.box(d, 0.27, 0.23, col, x, y + 0.135, z, 0, 0, 0, 0); for (const s of [-1, 1]) K.box(0.008, 0.11, 0.15, 0xf4efe2, x + s * d / 2, y + 0.14, z, 0, 0, 0, 0); }
  else if (k === 2) K.at(x, z, Math.PI / 2, () => K.carton(0, y, 0, 0.26, 0, 0xc09a68));
  else if (k === 3) for (const dx of [-0.07, 0.07]) K.jar(x + dx, y, z, col, 0.062, 0.18);
  else for (const [dx, dz] of [[-0.07, -0.06], [-0.07, 0.06], [0.07, 0]]) K.bottle(x + dx, y, z + dz, col, 0.95);
}
function menuBoard(B, x, z, rows, bg = 0x1a1a1a) { B(2.4, 1.0, 0.05, bg, x, 2.2, z); for (let i = 0; i < rows; i++) B(2.0, 0.06, 0.06, 0xf4f2ec, x, 2.5 - i * 0.2, z + 0.02); }
function wallShelf(K, x, z, w, h, d, out, cols, rows, per, y0) { // an open bookcase against a side wall: back, uprights, boards, goods (out: +1 stands on the left wall)
  const B = K.box; B(0.04, h, w, 0x5a3a20, x - out * (d / 2 - 0.02), h / 2, z); const n = Math.max(1, Math.round(w / 1.9)); for (let i = 0; i <= n; i++) B(d, h, 0.05, 0x6a4a2a, x, h / 2, z - w / 2 + 0.025 + (w - 0.05) * (i / n)); B(d, 0.1, w, 0x4a3018, x, 0.05, z);
  const st = 0.5; for (let r = 0; r <= rows; r++) { const y = Math.min(h - 0.02, y0 + r * st); B(d + 0.03, 0.04, w, 0x7a5430, x + out * 0.01, y, z); for (let k = 0; k < per; k++) if (r < rows || k % 3) goods(K, d * 0.72, cols[(r * 5 + k) % cols.length], x + out * 0.03, y + 0.02, z - w / 2 + (w / per) * (k + 0.5), r * per + k); if (y >= h - 0.02) break; }
}
function shelvesR(K, o, cols, rows = 4, x = 4.7, depth = 0.45) { // a wall of shelves on the right, the shop's goods on it
  wallShelf(K, x, -0.6, 3.8, Math.min(2.2, 0.35 + rows * 0.5), depth, -1, cols, rows, 12, 0.33);
  o.sol.push([x - depth / 2 - 0.1, 5, -2.5, 1.3]);
}
const DRESS = {
  snack(K, o) { const { B, C } = { B: K.box, C: K.cyl };
    B(1.4, 0.95, 0.6, 0xb8bcc0, -3.4, 0.48, -3.0); for (const x of [-3.7, -3.1]) { B(0.45, 0.06, 0.4, 0xd8b040, x, 0.98, -3.0); B(0.04, 0.4, 0.04, 0x2a2a2a, x, 1.25, -2.85); } // de friteuse
    menuBoard(B, -1.4, -3.3, 4, 0xc8102e);
    for (let r = 0; r < 4; r++) for (let k = 0; k < 5; k++) { B(0.08, 0.36, 0.42, 0xc8ccd0, 4.88, 0.7 + r * 0.42, -2.6 + k * 0.46); B(0.03, 0.28, 0.34, 0xe8a040, 4.83, 0.7 + r * 0.42, -2.6 + k * 0.46); } // de muur: kroketten achter glas
    for (const [x, z] of [[2.6, 0.6], [2.6, 2.2]]) { C(0.35, 0.35, 0.05, 0xd8d8d8, x, 1.05, z, 14); C(0.04, 0.04, 1.02, 0x3a3a3a, x, 0.52, z, 6); o.stands.push([x - 0.5, z, -Math.PI / 2]); o.sol.push([x - 0.36, x + 0.36, z - 0.36, z + 0.36]); }
    for (let i = 0; i < 4; i++) C(0.04, 0.05, 0.2, [0xf4f2ec, 0xe8a020, 0xd8202a, 0x8a5a2a][i], -0.6 + i * 0.12, 1.16, -1.5, 6); o.sol.push([4.6, 5, -2.9, -0.5]); },
  shoarma(K, o) { const B = K.box, C = K.cyl;
    for (let i = 0; i < 6; i++) B(0.6, 0.12, 0.45, [0x5a8a3a, 0xd8202a, 0xf4f2ec, 0xe8a020, 0x8a3a6a, 0x3a6a2a][i], -3.6 + i * 0.66, 1.12, -1.7);
    B(3.8, 0.4, 0.03, 0xbfe8ff, -2.0, 1.32, -1.35, 0, -0.5); B(0.9, 1.5, 0.2, 0x8a8a8a, -3.9, 1.6, -3.3); B(0.8, 1.2, 0.05, 0xff6a2a, -3.9, 1.6, -3.18);
    menuBoard(B, -0.8, -3.32, 4, 0x0a2a1e); B(0.8, 1.9, 0.7, 0xd8202a, 4.4, 0.95, -2.9); B(0.65, 1.6, 0.04, 0xbfe8ff, 4.4, 1.0, -2.53);
    tables(K, o, [[2.6, 0.4], [2.6, 2.2]], 0xf4f2ec, 0xd8202a); o.sol.push([4.0, 5, -3.3, -2.5]);
    const spit = new THREE.Group(); spit.position.set(-3.9, 0, -2.9); o.g.add(spit);
    const meat = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.85, 12), new THREE.MeshLambertMaterial({ color: 0x9a5a2a })); meat.position.y = 1.5; spit.add(meat);
    for (let i = 0; i < 6; i++) { const ch = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.7, 0.04), new THREE.MeshLambertMaterial({ color: 0x6a3a1a })); const a = i / 6 * Math.PI * 2; ch.position.set(Math.cos(a) * 0.25, 1.5, Math.sin(a) * 0.25); ch.rotation.y = -a; spit.add(ch); }
    o.anim.push((dt) => { spit.rotation.y += dt * 0.6; }); },
  vis(K, o) { const B = K.box, C = K.cyl;
    B(4.4, 0.08, 0.7, 0xf4f6fa, -1.7, 1.1, -1.7); for (let i = 0; i < 14; i++) { const x = -3.7 + i * 0.28; B(0.24, 0.05, 0.1, [0xb8c4cc, 0xe8a060, 0x8a9aa8, 0xd8d8d8][i % 4], x, 1.17, -1.75 + (i % 2) * 0.2, 0.3); } // fish on ice
    C(0.32, 0.32, 0.08, 0xf4f4f4, 4.85, 1.9, -1.0, 16, 0, 0, Math.PI / 2); C(0.2, 0.2, 0.09, 0xe8202a, 4.84, 1.9, -1.0, 16, 0, 0, Math.PI / 2); // reddingsboei
    for (let k = 0; k < 3; k++) { B(0.6, 0.3, 0.4, 0x8a6a4a, 3.8, 0.15 + k * 0.31, 2.2); } o.sol.push([3.45, 4.15, 1.95, 2.45]);
    C(0.35, 0.35, 0.05, 0xd8d8d8, 2.4, 1.05, 0.8, 14); C(0.04, 0.04, 1.02, 0x3a3a3a, 2.4, 0.52, 0.8, 6); o.stands.push([1.9, 0.8, -Math.PI / 2]); o.sol.push([2.05, 2.75, 0.45, 1.15]);
    menuBoard(B, -1.4, -3.32, 3, 0x1a3a6a); },
  slager(K, o) { const B = K.box, C = K.cyl;
    B(4.2, 0.35, 0.05, 0xbfe8ff, -1.8, 1.28, -1.33, 0, -0.3); for (let i = 0; i < 10; i++) B(0.36, 0.08, 0.4, [0xc84a4a, 0xe88a8a, 0xa83a2a, 0xd8a090, 0x8a2a1a][i % 5], -3.6 + i * 0.4, 1.1, -1.75);
    B(4.2, 0.04, 0.04, 0x9aa0a8, -2.0, 2.4, -3.0); for (let i = 0; i < 9; i++) C(0.05, 0.05, 0.5, i % 2 ? 0xa83a2a : 0x8a4a2a, -3.8 + i * 0.45, 2.1, -3.0, 6); // hanging worsten
    B(1.0, 0.8, 0.8, 0x8a5a2a, 3.6, 0.4, -2.4); B(1.0, 0.2, 0.8, 0xc8a070, 3.6, 0.9, -2.4); o.sol.push([3.1, 4.1, -2.8, -2.0]); // hakblok
    B(0.4, 0.3, 0.3, 0xf4f4f4, -0.3, 1.2, -1.7); B(0.3, 0.08, 0.05, 0x2a2a2a, -0.3, 1.3, -1.54); // weegschaal
    shelvesR(K, o, [0xe8202a, 0xf2c14e, 0xf4f2ec, 0x2a5a9a], 2, 4.8, 0.35); },
  bakker(K, o) { const B = K.box, C = K.cyl;
    for (let r = 0; r < 3; r++) for (let k = 0; k < 9; k++) C(0.1, 0.12, 0.34, [0xb87a3a, 0xd89a50, 0x8a5a2a][(r + k) % 3], -3.9 + k * 0.45, 1.42 + r * 0.48, -3.2, 8, 0, 0, Math.PI / 2); // loaves on the shelves
    B(4.0, 0.4, 0.05, 0xbfe8ff, -1.9, 1.28, -1.33, 0, -0.3); for (let i = 0; i < 12; i++) C(0.08, 0.08, 0.06, [0xf4e0a8, 0xe85a8a, 0x8a4a2a, 0xf4f2ec][i % 4], -3.7 + i * 0.32, 1.1, -1.7, 8); // gebak
    B(1.2, 1.6, 0.5, 0x3a3a3a, 3.8, 0.8, -3.0); B(0.9, 0.5, 0.04, 0xff8a3a, 3.8, 0.9, -2.74); o.sol.push([3.2, 4.4, -3.3, -2.7]); // de oven
    tables(K, o, [[2.4, 1.6]], 0xf4ecd8, 0x6a4022); },
  pannenkoek(K, o) { const B = K.box, C = K.cyl;
    B(1.6, 0.1, 0.6, 0x2a2a2a, -3.2, 1.1, -3.0); for (const x of [-3.6, -2.8]) C(0.22, 0.22, 0.02, 0xe8c070, x, 1.17, -3.0, 14);
    for (let i = 0; i < 6; i++) C(0.18, 0.18, 0.02, 0xf4f6fa, -4.88, 1.6 + (i % 2) * 0.5, -2.4 + Math.floor(i / 2) * 1.2, 14, 0, 0, Math.PI / 2); // Delfts blauwe borden
    tables(K, o, [[2.4, -0.6], [2.4, 1.3], [-2.6, 1.8]], 0xc8302a, 0x6a4022, 0xf4f2ec); },
  uien(K, o) { const B = K.box, C = K.cyl;
    for (const [x, z, c] of [[2.4, -2.6, 0x6a4a2a], [3.4, -2.6, 0x5a6a2a], [4.3, -2.6, 0x6a4a2a], [3.6, -1.4, 0x5a6a2a], [2.6, 2.0, 0x6a4a2a], [3.6, 2.0, 0x5a6a2a]]) { C(0.38, 0.34, 0.9, c, x, 0.45, z, 12); C(0.39, 0.39, 0.04, 0x3a2a1a, x, 0.2, z, 12); C(0.39, 0.39, 0.04, 0x3a2a1a, x, 0.72, z, 12); C(0.33, 0.33, 0.04, 0xe8d8a0, x, 0.91, z, 12); o.sol.push([x - 0.4, x + 0.4, z - 0.4, z + 0.4]); }
    for (let i = 0; i < 8; i++) C(0.07, 0.07, 0.12, 0xd8b060, -3.9 + i * 0.5, 2.2, -3.25, 6); for (let s = 0; s < 3; s++) for (let k = 0; k < 10; k++) C(0.07, 0.07, 0.22, [0x8aa84a, 0xe8d8a0, 0xc8302a][(s + k) % 3], -3.9 + k * 0.4, 1.46 + s * 0.48, -3.22, 8); },
  cafe(K, o) { const B = K.box, C = K.cyl;
    for (let i = 0; i < 4; i++) { C(0.03, 0.03, 0.4, 0xd8b040, -3.2 + i * 0.35, 1.25, -1.9, 6); C(0.05, 0.05, 0.1, 0x1a1a1a, -3.2 + i * 0.35, 1.48, -1.9, 6); } // tapkranen
    for (let s = 0; s < 3; s++) for (let k = 0; k < 12; k++) C(0.05, 0.06, 0.3, [0x2a5a2a, 0x8a3a1a, 0xe8d8a0, 0x3a2a1a, 0xc8a040][(s * 3 + k) % 5], -3.9 + k * 0.36, 1.5 + s * 0.48, -3.22, 6);
    C(0.3, 0.3, 0.04, 0x1a1a1a, 4.86, 1.7, 1.6, 16, 0, 0, Math.PI / 2); C(0.22, 0.22, 0.05, 0xc8302a, 4.85, 1.7, 1.6, 16, 0, 0, Math.PI / 2); // dartbord
    for (let i = 0; i < 3; i++) { K.at(-3.4 + i * 1.1, -0.7, 0, () => K.stool({ h: 0.76, col: 0x7a2a1e })); o.seats.push([-3.4 + i * 1.1, -0.7, Math.PI, 0.77]); } // barkrukken
    tables(K, o, [[2.4, -0.8], [2.4, 1.4], [-2.6, 2.0]], 0x8a2a1e, 0x4a2a14, 0x3a2412); },
  hip(K, o) { const B = K.box, C = K.cyl;
    B(0.7, 0.5, 0.5, 0xb8bcc0, -3.2, 1.3, -1.8); B(0.3, 0.2, 0.2, 0x2a2a2a, -3.2, 1.05, -1.55); // espresso machine
    for (const [x, z] of [[4.4, -2.9], [4.4, 2.8], [-3.5, 2.9], [1.4, -3.0]]) { K.at(x, z, x, () => K.plant({ kind: Math.abs(Math.round(x * 3 + z)) % 4, h: 1.25, r: 0.25, pot: 0xe8e0d0, seed: Math.round(x * 7 + z * 3 + 40) })); o.sol.push([x - 0.3, x + 0.3, z - 0.3, z + 0.3]); }
    B(1.0, 0.05, 3.6, 0xc8a878, 2.8, 0.75, 0.3); for (const z of [-1.2, 1.8]) B(0.08, 0.72, 0.08, 0x2a2a2a, 2.8, 0.37, z); o.sol.push([2.25, 3.35, -1.5, 2.1]);
    for (let i = 0; i < 4; i++) { const z = -0.9 + i * 0.9, side = i % 2 ? 1 : -1; B(0.32, 0.22, 0.02, 0x2a2a2e, 2.8 + side * 0.2, 0.89, z, 0, side * 0.3); K.at(2.8 + side * 0.75, z, side > 0 ? -Math.PI / 2 : Math.PI / 2, () => K.chair({ col: 0xb08a5a, seat: 0x5a6a4a })); o.seats.push([2.8 + side * 0.75, z, side > 0 ? -Math.PI / 2 : Math.PI / 2]); } },
  thee(K, o) { const B = K.box, C = K.cyl;
    for (const [x, z] of [[2.6, -0.6], [2.6, 1.8], [-2.8, 1.8]]) { C(0.45, 0.45, 0.04, 0xc8a050, x, 0.42, z, 14); C(0.06, 0.06, 0.4, 0x6a3a1a, x, 0.2, z, 6); C(0.08, 0.1, 0.16, 0xd8d8d8, x, 0.52, z, 8); B(2.2, 0.01, 1.6, 0x8a2a2a, x, 0.05, z); B(1.9, 0.02, 1.3, 0xd8a040, x, 0.06, z);
      for (const dx of [-0.85, 0.85]) { B(0.6, 0.22, 0.6, [0x8a2a4a, 0x2a5a8a][dx > 0 ? 1 : 0], x + dx, 0.11, z); o.seats.push([x + dx, z, dx > 0 ? -Math.PI / 2 : Math.PI / 2, 0.25]); } o.sol.push([x - 0.5, x + 0.5, z - 0.5, z + 0.5]); }
    for (const x of [-3.0, -0.4, 2.6]) { C(0.01, 0.01, 0.5, 0x2a2a2a, x, RH - 0.25, -0.5, 4); C(0.12, 0.16, 0.3, 0xd8a040, x, RH - 0.65, -0.5, 6); }
    for (let i = 0; i < 8; i++) C(0.1, 0.12, 0.2, [0xd8b040, 0xb8bcc0][i % 2], -3.9 + i * 0.55, 1.45, -3.22, 8); },
  gok(K, o) { const B = K.box;
    const lights = []; for (let i = 0; i < 4; i++) { const x = 1.6 + i * 0.85; B(0.7, 1.7, 0.6, 0x2a2a3a, x, 0.85, -3.0); B(0.6, 0.5, 0.04, 0x1a1a1a, x, 1.25, -2.69); lights.push([x, -2.66]); o.sol.push([x - 0.36, x + 0.36, -3.35, -2.65]); }
    for (let i = 0; i < 3; i++) { const z = -1.4 + i * 1.0; B(0.6, 1.7, 0.7, 0x2a2a3a, 4.6, 0.85, z); lights.push([4.27, z, 1]); o.sol.push([4.25, 5, z - 0.38, z + 0.38]); o.stands.push([3.7, z, Math.PI / 2]); }
    const mats = [0xff4ad0, 0xffe14a, 0x4ad8ff].map((c) => new THREE.MeshBasicMaterial({ color: c }));
    lights.forEach(([x, z, side], i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.36), mats[i % 3]); m.position.set(x, 1.28, z); if (side) m.rotation.y = -Math.PI / 2; o.g.add(m); });
    let t = 0; o.anim.push((dt) => { t += dt; mats.forEach((m, i) => m.color.setHSL(((t * 0.35 + i / 3) % 1), 0.9, 0.6)); }); },
  tabak(K, o) { const B = K.box;
    for (let s = 0; s < 3; s++) for (let k = 0; k < 16; k++) B(0.2, 0.3, 0.14, [0xd8202a, 0xf4f2ec, 0x2a5a9a, 0xf2c14e, 0x3a8a3a][(s + k * 3) % 5], -3.9 + k * 0.27, 1.5 + s * 0.48, -3.22);
    B(0.9, 1.4, 0.4, 0xf28a1c, 3.8, 0.7, -2.9); B(0.7, 0.5, 0.03, 0xf4f2ec, 3.8, 1.1, -2.69); o.sol.push([3.3, 4.3, -3.2, -2.6]); // lotto
    shelvesR(K, o, [0x8a5a3a, 0x2a5a2a, 0xe8d8a0, 0xd8202a, 0x1a1a1a, 0xc8a040]);
    B(0.8, 1.0, 0.4, 0x6a4a2a, -3.4, 0.5, 2.6); for (let i = 0; i < 6; i++) B(0.6, 0.02, 0.32, [0xf4f2ec, 0xe8e0c8][i % 2], -3.4, 0.6 + i * 0.07, 2.55, 0, -0.4); o.sol.push([-3.85, -2.95, 2.35, 2.85]); }, // kranten
  kruid(K, o) { const B = K.box, C = K.cyl;
    const heap = [0xc8302a, 0xe8a020, 0x8a5a2a, 0xd8b040, 0x6a8a3a, 0xa83a1a, 0xe8c070];
    for (let i = 0; i < 7; i++) { const x = 1.8 + (i % 4) * 0.8, z = i < 4 ? -2.6 : -1.2; C(0.32, 0.28, 0.55, 0xd8c8a0, x, 0.28, z, 10); C(0.3, 0.3, 0.02, heap[i], x, 0.56, z, 10); C(0.01, 0.28, 0.2, heap[i], x, 0.66, z, 10); o.sol.push([x - 0.34, x + 0.34, z - 0.34, z + 0.34]); }
    for (let s = 0; s < 3; s++) for (let k = 0; k < 10; k++) C(0.08, 0.08, 0.22, heap[(s + k) % heap.length], -3.9 + k * 0.42, 1.46 + s * 0.48, -3.22, 8);
    for (const x of [-2.6, 0.2, 2.6]) { C(0.01, 0.01, 0.4, 0x2a2a2a, x, RH - 0.2, 0.8, 4); C(0.1, 0.16, 0.28, 0xb87a2a, x, RH - 0.55, 0.8, 6); }
    B(0.4, 0.3, 0.3, 0xb8bcc0, -0.3, 1.2, -1.7); for (const [x, z] of [[-3.0, 2.2], [-2.2, 2.4]]) { C(0.3, 0.26, 0.5, 0xd8c8a0, x, 0.25, z, 10); C(0.28, 0.28, 0.02, heap[(x * 3 | 0) & 3], x, 0.5, z, 10); o.sol.push([x - 0.3, x + 0.3, z - 0.3, z + 0.3]); } },
  kaas(K, o) { const B = K.box, C = K.cyl;
    for (let s = 0; s < 4; s++) for (let k = 0; k < 9; k++) C(0.2, 0.2, 0.14, [0xf6c12a, 0xe8a020, 0xc8102e, 0xf2d060][(s + k) % 4], -3.9 + k * 0.45, 1.42 + s * 0.4, -3.15, 14, Math.PI / 2);
    for (let k = 0; k < 6; k++) C(0.36, 0.36, 0.16, k % 2 ? 0xf6c12a : 0xe8a020, 3.2 + (k % 2) * 0.05, 0.08 + k * 0.17, -2.4, 16); o.sol.push([2.8, 3.6, -2.8, -2.0]);
    shelvesR(K, o, [0xf6c12a, 0xe8a020, 0xc8102e, 0xf4f2ec], 3, 4.8, 0.35); C(0.14, 0.14, 0.1, 0xf6c12a, -0.6, 1.11, -1.7, 12); },
  kapper(K, o) { const B = K.box, C = K.cyl;
    for (const z of [-2.0, 0.0, 2.0]) { B(0.04, 1.2, 0.9, 0xcfe8f0, 4.88, 1.5, z); C(0.3, 0.32, 0.12, 0x1a1a1a, 4.1, 0.12, z, 12); C(0.05, 0.05, 0.4, 0x9aa0a8, 4.1, 0.35, z, 6); B(0.55, 0.12, 0.55, 0x8a1a1a, 4.1, 0.6, z); B(0.12, 0.6, 0.55, 0x8a1a1a, 4.35, 0.95, z); o.sol.push([3.8, 4.5, z - 0.32, z + 0.32]); }
    for (let i = 0; i < 3; i++) { K.at(-3.8 + i * 0.6, 2.6, Math.PI, () => K.chair({ metal: true, col: 0x3a3e44, seat: 0x8a1a1a })); o.seats.push([-3.8 + i * 0.6, 2.6, Math.PI]); }
    for (let i = 0; i < 5; i++) C(0.07, 0.08, 0.06, [0xd8202a, 0xf4f2ec, 0x2a5aa0][i % 3], DOOR.x + 1.2, 0.4 + i * 0.4, 3.0, 10); },
  fiets(K, o) { const B = K.box, C = K.cyl;
    for (let i = 0; i < 6; i++) C(0.33, 0.33, 0.04, 0x1a1a1a, 4.85, 0.9 + (i % 2) * 0.75, -2.4 + Math.floor(i / 2) * 0.9, 16, 0, 0, Math.PI / 2); // wheels on the wall
    for (const [x, z] of [[2.4, -2.4], [2.6, 1.2]]) { for (const dz of [-0.5, 0.5]) C(0.33, 0.33, 0.04, 0x1a1a1a, x, 0.75, z + dz, 16, Math.PI / 2); B(0.05, 0.05, 1.0, 0x1f6a44, x, 0.85, z); B(0.05, 0.4, 0.05, 0x1f6a44, x, 0.6, z + 0.2); B(0.3, 0.05, 0.1, 0x2a2a2a, x, 0.4, z - 0.4); B(0.8, 0.04, 0.06, 0x9aa0a8, x, 0.35, z); o.sol.push([x - 0.4, x + 0.4, z - 0.85, z + 0.85]); }
    B(1.6, 0.9, 0.6, 0x6a4a2a, -3.2, 0.45, 2.6); for (let i = 0; i < 5; i++) B(0.04, 0.24, 0.04, 0x9aa0a8, -3.8 + i * 0.3, 1.02, 2.5); o.sol.push([-4.0, -2.4, 2.3, 2.9]);
    for (let i = 0; i < 4; i++) C(0.3, 0.3, 0.1, 0x1a1a1a, -0.3, 0.05 + i * 0.1, 2.6, 14); },
  was(K, o) { const B = K.box, C = K.cyl;
    for (let i = 0; i < 4; i++) { const z = -2.6 + i * 1.0; B(0.75, 0.95, 0.85, 0xf4f4f4, 4.5, 0.48, z); C(0.25, 0.25, 0.05, i === 2 ? 0x8a8a8a : 0x2a4a6a, 4.1, 0.55, z, 16, 0, 0, Math.PI / 2); o.sol.push([4.1, 5, z - 0.45, z + 0.45]); }
    for (let i = 0; i < 2; i++) { const x = 2.2 + i * 0.95; B(0.85, 0.95, 0.75, 0xf4f4f4, x, 0.48, -3.0); C(0.27, 0.27, 0.05, 0x2a4a6a, x, 0.55, -2.62, 16, Math.PI / 2); o.sol.push([x - 0.45, x + 0.45, -3.4, -2.6]); }
    for (let i = 0; i < 3; i++) { K.at(2.2 + i * 0.6, 1.8, Math.PI / 2, () => K.chair({ metal: true, col: 0x3a3e44, seat: 0xe8a020 })); o.seats.push([2.2 + i * 0.6, 1.8, Math.PI / 2]); }
    B(1.6, 0.85, 0.6, 0xd8d0c0, -3.2, 0.43, 2.4); for (let k = 0; k < 4; k++) B(0.32, 0.08, 0.26, [0xf2e8c8, 0x2a5a9a, 0xe8202a, 0xffffff][k], -3.8 + k * 0.38, 0.9, 2.4); o.sol.push([-4.0, -2.4, 2.1, 2.7]); },
  groen(K, o) { const B = K.box, C = K.cyl, TUL = [0xe8203a, 0xf2c14e, 0xff8fb8, 0xf08a1c, 0x9a5ad0, 0xffffff];
    for (let k = 0; k < 10; k++) { const x = 1.6 + (k % 5) * 0.7, z = k < 5 ? -2.7 : 1.9; C(0.2, 0.17, 0.42, 0x9aa4a8, x, 0.21, z, 10); for (let t = 0; t < 6; t++) { const a = t * 1.05, rr = t ? 0.1 : 0; C(0.008, 0.008, 0.5, 0x3a8a3a, x + Math.cos(a) * rr, 0.66, z + Math.sin(a) * rr, 4); C(0.045, 0.03, 0.09, TUL[(k + t) % 6], x + Math.cos(a) * rr, 0.94, z + Math.sin(a) * rr, 6); } }
    o.sol.push([1.35, 4.65, -2.95, -2.45], [1.35, 4.65, 1.65, 2.15]);
    for (const [x, z] of [[-3.6, 2.4], [-2.6, 2.6], [4.4, -0.4]]) { K.at(x, z, x, () => K.plant({ kind: Math.abs(Math.round(x * 3 + z)) % 4, h: 1.45, r: 0.28, pot: 0xb8651e, seed: Math.round(x * 7 + z * 3 + 40) })); o.sol.push([x - 0.3, x + 0.3, z - 0.3, z + 0.3]); } },
  kantoor(K, o) { const B = K.box, C = K.cyl;
    B(1.2, 0.75, 0.6, 0xd8d8d8, 3.2, 0.38, -2.5); B(0.5, 0.35, 0.04, 0x2a2a2e, 3.2, 0.95, -2.7); B(0.45, 0.05, 0.45, 0x2a3a5a, 3.2, 0.45, -1.9); o.sol.push([2.6, 3.8, -2.8, -2.2]);
    for (let i = 0; i < 3; i++) B(0.5, 1.3, 0.6, 0x9aa0a8, 4.6, 0.65, -0.9 + i * 0.6); o.sol.push([4.3, 5, -1.2, 0.9]);
    for (let i = 0; i < 3; i++) { B(0.75, 1.0, 0.03, [0xf4f2ec, 0xf2c14e, 0x8ab8d8][i], -3.6 + i * 1.0, 1.9, -3.32); B(0.6, 0.5, 0.035, [0x2a5aa0, 0xc8302a, 0x3a8a3a][i], -3.6 + i * 1.0, 2.0, -3.31); }
    for (let i = 0; i < 4; i++) { K.at(-3.8 + i * 0.6, 2.6, Math.PI, () => K.chair({ metal: true, col: 0x3a3e44, seat: 0x2f4a7a })); o.seats.push([-3.8 + i * 0.6, 2.6, Math.PI]); }
    K.at(2.0, 2.6, 2.0, () => K.plant({ kind: Math.abs(Math.round(2.0 * 3 + 2.6)) % 4, h: 1.15, r: 0.18, pot: 0xd8d8d8, seed: Math.round(2.0 * 7 + 2.6 * 3 + 40) })); },
  winkel(K, o) { const B = K.box, C = K.cyl;
    shelvesR(K, o, [0xd8202a, 0x2a5a9a, 0xf2c14e, 0x3a8a3a, 0xe8e0c8, 0x8a5a3a, 0x6a4a8a]);
    for (let s = 0; s < 3; s++) for (let k = 0; k < 10; k++) B(0.3, 0.28, 0.2, [0xe8e0c8, 0x8a5a3a, 0x2a5a9a, 0xc8302a][(s + k) % 4], -3.9 + k * 0.42, 1.48 + s * 0.48, -3.22);
    B(1.8, 0.8, 0.9, 0x8a6a4a, 2.4, 0.4, 0.6); for (let i = 0; i < 6; i++) B(0.28, 0.2, 0.28, [0xf2c14e, 0xd8202a, 0x2a5a9a, 0x3a8a3a][i % 4], 1.8 + (i % 3) * 0.55, 0.9, 0.35 + Math.floor(i / 3) * 0.5); o.sol.push([1.45, 3.35, 0.1, 1.1]);
    B(0.05, 1.6, 1.6, 0x9aa0a8, -3.0, 0.8, 2.3); for (let i = 0; i < 6; i++) B(0.35, 0.8, 0.06, [0x8a3a1a, 0x2a4a6a, 0xe8c040, 0x3a6a3a, 0xc85a4a, 0x1a1a1a][i], -3.0, 0.95, 1.7 + i * 0.22); o.sol.push([-3.4, -2.6, 1.45, 3.15]); // a rail of clothes
    C(0.18, 0.25, 0.06, 0x2a2a2a, -1.2, 0.03, 2.6, 10); C(0.02, 0.02, 1.3, 0x2a2a2a, -1.2, 0.68, 2.6, 4); C(0.12, 0.25, 0.3, 0xe8c060, -1.2, 1.4, 2.6, 10); },
  yoga(K, o) { const B = K.box, C = K.cyl;
    for (let i = 0; i < 6; i++) B(0.6, 0.02, 1.7, [0x9ac8b8, 0x5a4a7a, 0xe8a0a0][i % 3], 1.6 + (i % 3) * 1.1, 0.055, i < 3 ? -1.8 : 1.0); // on the floor, not in it
    C(0.35, 0.35, 0.05, 0xc8a040, 4.7, 1.2, 2.6, 16, 0, 0, Math.PI / 2); B(0.05, 1.4, 0.9, 0x6a4a2a, 4.85, 0.7, 2.6);
    for (const [x, z] of [[4.4, -2.9], [-3.5, 2.9]]) { K.at(x, z, x, () => K.plant({ kind: Math.abs(Math.round(x * 3 + z)) % 4, h: 1.25, r: 0.25, pot: 0xe8e0d0, seed: Math.round(x * 7 + z * 3 + 40) })); o.sol.push([x - 0.3, x + 0.3, z - 0.3, z + 0.3]); }
    for (let i = 0; i < 6; i++) C(0.07, 0.07, 0.22, [0xe8c8a0, 0x9ac8b8, 0xd8a040][i % 3], -3.9 + i * 0.5, 1.46, -3.22, 8); },
  hotel(K, o) { const B = K.box, C = K.cyl;
    for (let r = 0; r < 3; r++) for (let k = 0; k < 8; k++) { B(0.3, 0.3, 0.04, 0x3a2412, -3.8 + k * 0.42, 1.5 + r * 0.42, -3.3); C(0.02, 0.02, 0.12, 0xd8b040, -3.8 + k * 0.42, 1.42 + r * 0.42, -3.26, 4); } // key board
    for (const [x, z] of [[3.2, -1.0], [3.2, 1.6]]) { K.at(x, z, z < 0 ? 0 : Math.PI, () => K.sofa(1.7, { col: 0x1f6a54, h: 0.85 })); o.seats.push([x - 0.4, z, z < 0 ? 0 : Math.PI, 0.45], [x + 0.4, z, z < 0 ? 0 : Math.PI, 0.45]); o.sol.push([x - 0.85, x + 0.85, z - 0.55, z + 0.55]); }
    B(1.0, 0.04, 0.6, 0x3a2412, 3.2, 0.42, 0.3); C(0.02, 0.02, 0.4, 0xd8b040, 3.2, 0.2, 0.3, 4);
    C(0.02, 0.02, 0.6, 0xd8b040, 0.6, RH - 0.3, 0.6, 4); C(0.5, 0.2, 0.3, 0xf2e8c0, 0.6, RH - 0.75, 0.6, 12); // kroonluchter
    B(0.7, 0.9, 0.5, 0xd8b040, -3.4, 0.6, 2.4); for (let i = 0; i < 3; i++) B(0.5, 0.35, 0.25, [0xc8302a, 0x2a5aa0, 0x1a1a1a][i], -3.4, 0.4 + i * 0.36, 2.4); o.sol.push([-3.8, -3.0, 2.1, 2.7]); // bagagekar
    K.at(4.4, 3.0, 4.4, () => K.plant({ kind: Math.abs(Math.round(4.4 * 3 + 3.0)) % 4, h: 1.30, r: 0.25, pot: 0xd8d8d8, seed: Math.round(4.4 * 7 + 3.0 * 3 + 40) })); },
};
