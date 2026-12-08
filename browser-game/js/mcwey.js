// McWey: Eddy's mate who only exists on the Shmokia (2026-11-29, Tristan's real-life friend; no 3D model, only his face).
// - He sends Kaasplaats links to expensive cars with absurd kilometres (geld verbranden) and to Kaaslex watches, and
//   wants Eddy's opinion. Click the text (or open it under McWey in the Shmokia) and the ad opens. The player picks how
//   Eddy answers: go for it, sensible, or blunt. Blunt answers make him sulk in texts. He almost never actually buys.
// - He moans about his job as an account manager at Kaapra (the car brand, a Cupra parody; he sells lease fleets to
//   companies): targets, clients, Teams, the forecast, and above all his manager ERIK. Every pool is drawn from a
//   shuffled bag, so a text does not come back until the pool ran out.
// - 2026-12-08 Tristan: he always drives the same car, his lease Kaapra Formaggio VZ (KAR, drawn by kaapraSvg), and
//   he name-drops people from work Eddy has never met (WHO, NAMEDROP) as if Eddy knows them all; Eddy can ask who.
//   Eddy's answers come from pools (REPLIES, AD_ANS, CALL_ANS): every chat shows four, so it reads differently each time.
// - He never visits Eddy. He only asks Eddy to come to HIM (gamen, a toertje that starts at his place). Go and two hours
//   pass (klok.pass) and he leaves Eddy alone for a few days; ask him to come over instead and he always has an excuse.
// Texts arrive in WhatsKaas (js/whatskaas.js), bubbles under each other; Eddy's answers show as his own bubbles.
// Texts and calls wait while Eddy is in a fight, a menu or a conversation (phone.js ring() queues the call, the SMS card
// waits here) and never cover Razim's or Blokaas's texts. At most one McWey call a market day, three text bursts plus
// one at night (he texts at any hour, each text shows the clock). Questions he answers himself: PROPHECY.
// When Eddy calls HIM he never picks up: voicemail, then a text a bit later (NO_PICKUP).
// Portrait: ./assets/face_mcwey.jpg (tools/portraits/cast.js, from his Neon Vice photo); initials if it is missing.

const IMG = './assets/face_mcwey.jpg';
export const MCW_NAME = 'McWey (telefoon)';
export const MCW_IMG = IMG;

// expensive cars with far too many kilometres: brand puns, base price in Wilders, a year range, a km range (x1000)
const CARS = [
  { m: 'Porsjee Cayenne Turbo 4.8 V8', p: 11950, y: [2004, 2008], k: [310, 460], c: '#2a2c30' },
  { m: 'BMV M5 V10 SMG', p: 16950, y: [2005, 2009], k: [280, 390], c: '#3a4a6a' },
  { m: 'Mercedez S500 Lang', p: 9450, y: [2003, 2007], k: [380, 520], c: '#1c1c1e' },
  { m: 'Range Rovver Sport Supercharged', p: 12450, y: [2006, 2010], k: [290, 410], c: '#e8e8ea' },
  { m: 'Maseratti Quattroporte 4.2', p: 14950, y: [2005, 2009], k: [240, 330], c: '#1f3c78' },
  { m: 'Audie RS6 Avant V10', p: 22950, y: [2008, 2010], k: [330, 440], c: '#8a8e94' },
  { m: 'Bentlee Continental GT W12', p: 27950, y: [2004, 2007], k: [260, 350], c: '#4a5a3b' },
  { m: 'Jaguaar XJR Supercharged', p: 7950, y: [2003, 2008], k: [350, 480], c: '#5a1e24' },
  { m: 'Lamborgino Gallardo', p: 64950, y: [2004, 2006], k: [190, 260], c: '#e8b81e' },
  { m: 'Mercedez CLS 63 AMG', p: 19950, y: [2007, 2010], k: [300, 420], c: '#f2f2f2' },
  { m: 'BMV X6 M "full option"', p: 21950, y: [2009, 2012], k: [270, 380], c: '#c8352e' },
];
const CAR_BLURBS = [
  'Verbruik 1 op 4, maar wat een geluid.', 'Luchtvering doet het soms.', 'Motorlampje is decoratie.', 'Wegenbelasting W 410 per maand, kan geen kwaad.',
  'Distributieketting rammelt een beetje, hoort zo.', 'Grote beurt nodig (W 6.000), verder nieuwstaat.', 'Import Polen, NL kenteken in aanvraag.',
  'Km-stand onlogisch volgens de RDW, maar wat weten zij.', 'Versnellingsbak schakelt naar 3 als hij zin heeft.', 'Taxi geweest, dus goed onderhouden.',
  'Velgen alleen al W 4.000 waard.', 'Inruil tegen Kaaslex mogelijk.', 'Alleen serieuze kopers. Geen proefrit (accu).', 'Uitlaat is aangepast. Buren weten het.',
];
const WATCHES = [
  { m: 'Kaaslex Submariner Date', p: 13950, dial: '#121418', bezel: '#14301e' },
  { m: 'Kaaslex Daytona "Panda"', p: 32950, dial: '#f2f2ee', bezel: '#141414' },
  { m: 'Kaaslex GMT-Master II "Pepsi"', p: 21950, dial: '#121418', bezel: 'pepsi' },
  { m: 'Kaaslex Datejust 41 Wimbledon', p: 11950, dial: '#5a6066', bezel: '#d8c46a' },
  { m: 'Kaaslex Day-Date 40 goud', p: 39950, dial: '#d8b850', bezel: '#d8b850' },
  { m: 'Kaaslex Sky-Dweller', p: 28950, dial: '#1e3c6a', bezel: '#c8ccd2' },
];
const WATCH_BLURBS = [
  'Doos en papieren kwijt, horloge niet.', '100% echt, zegt mijn neef.', 'Loopt 4 minuten voor, dus je bent nooit te laat.',
  'Ophalen op de parkeerplaats van de IKEA.', 'Gekocht in Dubai, op vakantie (lang verhaal).', 'Lichte gebruikssporen (hamer).',
  'Bieden vanaf W 9.000. Geen ruilen tegen kipkruiden.', 'Kaaslex-garantie verlopen in 2011.', 'Tikt een beetje hard. Echte tikken.',
];
// McWey's own lists: he sums every ad up in bullets, lots of pluses and a minus he waves away (Tristan, 2026-11-29)
const PROS = {
  car: ['goed geluid', 'veel ruimte', 'investering in de toekomst', 'leren bekleding', 'stoelverwarming', 'iedereen kijkt', 'sneller dan Erik', 'beter dan mijn Formaggio',
    'trekhaak (weet niet waarvoor)', 'klassieker over 10 jaar', 'past mijn hele leven in de kofferbak', 'V8 = rust in je hoofd', 'mooie kleur', 'xenon'],
  watch: ['gaat nooit omlaag in waarde', 'Erik heeft er ook een', 'ik zie hoe laat het is', 'investering in de toekomst', 'zwaar = kwaliteit', 'klanten zien dat je succesvol bent',
    'krijg je respect van', 'tikt', 'kan ik doorgeven aan mijn kinderen (als ik die krijg)', 'glimt'],
};
const CONS = {
  car: ['verbruik (maar wie rekent dat nou)', 'km-stand (is maar een getal)', 'verzekering (zorg voor later)', 'vrouw', 'motorlampje', 'wegenbelasting (eenmalig per maand)'],
  watch: ['prijs (tijdelijk)', 'neef zegt echt maar het is mijn neef', 'waterdicht? weet niet', 'vrouw'],
};
const bullets = (xs) => xs.map((x) => '• ' + x).join('\n');
const PLACES = ['Purmerend', 'Zaandam', 'Almere-Buiten', 'Hoofddorp', 'Lelystad', 'Diemen', 'Spijkenisse', 'Kipkruidenkwartier', 'Oude Kaaswijk'];

// what McWey texts before a link
const LINK_INTRO = [
  ['klant had er eentje voor de deur', 'naast mijn Formaggio', 'ik wil die ook', 'voor de uitstraling'],
  ['als account manager moet je representatief zijn', 'dus eigenlijk is dit werk'],
  ['Erik gaat dit zien op de parkeerplaats', 'en dan gaat hij huilen'],
  ['yo eddy', 'kijk deze even', 'serieus kijk'],
  ['eddy', 'ik ben weer op Kaasplaats', 'niet boos worden'],
  ['deze is het. echt nu', 'deze is HET'],
  ['broer wat vind jij', 'ik twijfel'],
  ['in de pauze aan het scrollen', 'Erik mag het niet weten', 'kijk dan'],
  ['eddy ik heb een probleem', 'het probleem is deze', 'ik wil hem'],
  ['vrouw zegt nee', 'jij zegt?'],
  ['als ik nu 60 maanden financier', 'dan is het eigenlijk gratis', 'toch?'],
  ['met mijn vakantiegeld erbij', 'en een beetje lenen', 'dan kan het'],
];
const LINK_WATCH = [
  ['bij klantbezoek kijkt iedereen naar je pols', 'echt', 'het is psychologie'],
  ['ik heb een deal gesloten', 'dus ik verdien deze', 'zeg ik zelf'],
  ['eddy wat vind je van deze', 'voor op mijn werk'],
  ['bij Kaapra heeft niemand een Kaaslex', 'ik zou de eerste zijn'],
  ['Erik heeft een Kaaslex', 'ik moet er ook een', 'principe'],
  ['zo\'n ding verliest nooit waarde', 'het is eigenlijk sparen eddy'],
];
// the Kaapra moans
const KAAPRA = [ // he is an account manager at Kaapra (lease fleets): clients, targets, Erik, the Formaggio, Teams
  ['kaapra man', 'weer 3 uur over', 'niemand zegt dankje', 'NIEMAND'],
  ['Erik wil mijn forecast "realistischer"', 'ik had 1,2 miljoen staan', 'hij zei: maak er 1,4 van', 'dat is toch niet realistischer'],
  ['klant belt om 17:58', 'ALTIJD om 17:58', 'zijn 30 Formaggio\'s staan al 3 dagen in Zeebrugge', 'en dat is mijn schuld blijkbaar'],
  ['QBR met Hendriks Hout vandaag', 'ze willen 12% korting', 'ik mag 2% geven', 'ik heb 7 gezegd', 'niet aan Erik vertellen'],
  ['ik moet mijn CRM bijwerken', '214 open taken', 'ik heb er 3 afgevinkt', 'en 9 bijgekregen'],
  ['team-uitje van Kaapra', 'we gaan... naar de werkplaats in Nieuwegein', 'om te "voelen wat de klant voelt"', 'ik ben er klaar mee eddy'],
  ['ik ga ontslag nemen', 'morgen', 'of na de jaarbonus', 'als die er komt. komt die nooit'],
  ['nieuwe KPI bij Kaapra', 'klanttevredenheid per account manager', 'ik zit op 6,1', 'Erik op 9,8. hij heeft geen klanten'],
  ['Erik zei "wij zijn een familie"', 'mijn familie betaalt me niet zo slecht'],
  ['er is een nieuwe account manager', 'hij is 24 en heet ook Erik', 'hij heeft mijn grootste klant gekregen', 'het zijn er nu twee eddy'],
  ['ik zit al 4 uur in Teams', 'mijn camera staat uit', 'ik zit eigenlijk op Kaasplaats', 'niemand merkt het'],
  ['klant vroeg of zijn auto\'s "even sneller" konden', 'ze komen uit Spanje', 'met een BOOT eddy', 'ik kan niet harder varen'],
  ['Erik rijdt dezelfde Formaggio als ik', 'maar dan de VZ5', 'met de grote velgen', 'daarom kijk ik op Kaasplaats ok'],
  ['vandaag een deal gesloten', 'grootste van het kwartaal', 'Erik zei "lekker bezig"', 'en ging naar huis', 'ik heb nog 40 mails'],
  ['klantbezoek in Tilburg', '2 uur rijden', 'kop koffie, 15 minuten', '2 uur terug', 'ze hadden ook kunnen mailen'],
  ['salesmeeting om 8:00', 'Erik heeft een nieuwe slide', '"WIN WIN WIN"', 'dat was de hele slide'],
  ['iemand van marketing noemde mij "de klantenfluisteraar"', 'ik weet niet of dat goed is'],
  ['de klant zegt dat de concurrent goedkoper is', 'de concurrent is Kaapra', 'een andere afdeling van Kaapra', 'ik ben tegen mezelf aan het onderhandelen'],
  ['ik heb een LinkedIn post gemaakt', '"trots op mijn team"', '3 likes', '2 waren Erik'],
  ['beoordelingsgesprek volgende week', 'Erik heeft een formulier', 'er staat "verwachtingen" op', 'en daaronder niks'],
  ['eindejaarsdeadline', 'iedereen wil nu alles nog verzenden', 'ik slaap niet', 'ik kijk naar Bentlees'],
  ['klant heeft me "schat" genoemd in een mail', 'ik heb "ok lieverd" teruggestuurd', 'per ongeluk', 'ik wacht op HR'],
  ['mijn target is weer omhoog', '15%', 'mijn salaris 1,8%', 'is dat ook een kpi'],
  ['offerte voor 300 Formaggio\'s voor een leasebedrijf', 'ik heb het 6 keer herberekend', 'Erik heeft er zijn naam op gezet'],
];
// he never comes to Eddy: Eddy has to come to him
const NOTIME = [
  ['ik heb een nieuwe bank', 'kom erop zitten', 'bij mij', 'niet bij jou'],
  ['zondag barbecue bij mij', 'jij neemt het vlees mee', 'en de kruiden', 'en jezelf'],
  ['ik heb Kaapra-gadgets over', 'een koperen sleutelhanger met logo', 'kom hem halen'],
  ['wanneer kom je nou eens langs', 'jij hebt nooit tijd', 'nooit'],
  ['kom vanavond naar mij', 'ik heb de PlayStation al aan', 'controller ligt klaar'],
  ['eddy ik heb je in 3 weken niet gezien', 'ben je dood', 'als je dood bent stuur een duimpje'],
  ['toertje?', 'kom eerst naar mij', 'dan rijden we vanaf hier', 'ik ga niet naar jouw kant, daar is het druk'],
  ['vroeger kwam je elke avond', 'nu ben je een zakenman', 'ik mis je man'],
  ['ik heb pizza besteld', 'voor twee', 'je hebt 20 minuten', 'kom dan'],
  ['Razim zegt dat hij je wél ziet', 'is dat waar', 'kies je Razim boven mij'],
];
// 2026-11-29 Tristan: he texts at any hour, asks questions and answers them himself (self-fulfilling prophecy)
const PROPHECY = [
  ['krijg ik ooit die promotie', 'nee', 'want Erik blijft', 'zie je, ik weet het al'],
  ['ga jij ooit naar mij toe komen', 'nee', 'ok dan weet ik dat ook weer'],
  ['ga ik deze klant behouden', 'nee', 'ze zeggen nu al "we gaan het intern bespreken"', 'dat is het einde eddy'],
  ['denk je dat de Porsjee kapot gaat', 'ja', 'dus ik moet hem nu kopen voordat hij kapot is'],
  ['eddy heb je tijd vanavond', 'nee he', 'dacht ik al', 'laat maar'],
  ['ga je deze link weer negeren', 'ja', 'zie je, ik ken je'],
  ['zal ik je bellen', 'je neemt toch niet op', 'ik bel niet'],
  ['denk je dat Erik me ooit opslag geeft', 'nee', 'precies. ik ook niet', 'dus waarom zou ik het vragen'],
  ['zeg je nu weer dat hij te duur is', 'ja dat zeg je', 'ik wist het', 'daarom vraag ik het jou niet meer', 'wat vind je ervan'],
  ['ben je boos op mij', 'je antwoordt niet dus ja', 'ok'],
  ['zou het mis gaan als ik die Porsjee koop', 'ja waarschijnlijk', 'alles gaat mis bij mij', 'dus ik kan hem net zo goed kopen'],
  ['wedden dat je dit pas morgen leest', 'zie je'],
  ['ik ga solliciteren bij een ander bedrijf', 'ze nemen me toch niet aan', 'dus ik doe het niet', 'zie je, Kaapra voor altijd'],
];
const NIGHT = [
  ['eddy', 'het is 02:40', 'ik heb net een offerte gestuurd', 'naar de verkeerde klant'],
  ['ik droomde dat Erik mijn Formaggio kwam halen', 'en dat ik blij was'],
  ['wakker?', 'ik heb 3 Kaaslexen in mijn favorieten', 'en 0 in mijn spaarrekening', 'welterusten'],
  ['ben je wakker', 'ik ook niet', 'kaasplaats is nu het beste trouwens', 'minder concurrentie'],
  ['03:00 en ik denk aan V8\'s', 'is dat normaal'],
  ['kan niet slapen', 'morgen 8:00 salesmeeting', 'wat vind jij van een Bentlee', 'eerlijk zijn'],
  ['eddy', 'eddy', 'slaap je', 'ok dan morgen', 'of nu'],
  ['ik lig in bed met een spreadsheet', 'als ik 84 maanden financier', 'dan kan het', 'denk ik', 'reageer niet nu, slaap maar', 'maar wat vind je'],
];
const NO_PICKUP = [ // Eddy calls him: he never picks up, then texts
  ['je belde?', 'wat is er', 'ik neem nooit op, dat weet je', 'stuur gewoon een berichtje'],
  ['gemiste oproep van Eddy??', 'wie belt er nou nog', 'ben je ok', 'typ het maar'],
  ['sorry zat in een Teams call', 'nee ik zat in drie Teams calls', 'tegelijk', 'wat wilde je'],
  ['ik zag je bellen', 'ik dacht: dat zal wel over die link gaan', 'dus. wat vond je ervan'],
];
const VOICEMAIL = [
  '"Met McWey. Ik neem niet op. Niet persoonlijk bedoeld. Stuur een appje." *piep*',
  '"Dit is de voicemail van McWey. Ik bel nooit terug. Ik app terug." *piep*',
  '"Hallo? ...Haha nee, dit is een voicemail. Pakt iedereen. Appen!" *piep*',
  'Tuut... tuut... tuut... tuut... tuut... (McWey neemt niet op)',
];
const AFTER_NO = ['ok', 'tuurlijk', 'volgende keer dan', 'dat zeg je altijd'];
const SULK = [['ok', 'dat was hard eddy'], ['wauw', 'ik vroeg alleen je mening'], ['jij bent net Erik'], ['ok meneer de zakenman', 'ik zoek wel iemand anders die meedenkt'], ['...', 'ik koop hem toch']];
const MISSED = ['jij neemt ook nooit op', 'ik zie je wel online', 'Shmokia heeft geen online. toch zie ik het'];
const AFTER_VISIT = ['dat was mooi man', 'net als vroeger', 'volgende week weer? bij mij?', 'altijd bij mij eigenlijk'];
const EXCUSE = [
  'Naar jou? Nee man, bij jou is het altijd zo druk. Kom jij maar hier.',
  'Ik kan niet rijden vandaag, ik heb net gegeten.',
  'Mijn auto staat net zo mooi geparkeerd. Als ik weg ga is mijn plek weg.',
  'Bij jou ruikt alles naar kruiden. Ik ruik dan een week naar kipkraud. Kom jij nou.',
  'Ik moet morgen vroeg naar Kaapra. Jij niet. Dus jij komt.',
  'Ik weet niet eens waar jij woont. Grapje. Maar ik kom niet.',
];

// ---------- 2026-12-08: his car, Erik, and everyone Eddy has never met ----------
// his lease car, always the same one: a Kaapra Formaggio VZ in matte grey with copper trim (a Cupra Formentor parody)
export const KAR = { m: 'Kaapra Formaggio VZ', kort: 'Formaggio', kleur: 'mat grijs, koperen accenten', plate: 'KP-482-Z', pk: 310 };
// people from Kaapra (and around it) he talks about as if Eddy knows them: a name and who they are, in his words
const WHO = [
  ['Sander', 'van finance, die met de bodywarmer'], ['Jeroen', 'van fleet, die zijn eigen mok meeneemt naar vergaderingen'], ['Dennis', 'de oude Dennis, niet de nieuwe'],
  ['Lisa', 'van HR, die van de verjaardagskalender'], ['Bas', 'van de werkplaats, die met de koptelefoon'], ['Kim', 'van de receptie, die alles weet'],
  ['Mehmet', 'van aftersales, die met de padeltas'], ['Marieke', 'van marketing, die van de "Kaapra Vibes" posts'], ['Patrick', 'van het leasebedrijf, mijn grootste klant'],
  ['Ingrid', 'de vrouw van Erik'], ['Rob', 'die met de Tesla die altijd op mijn plek staat'], ['Ferry', 'van de kerstborrel, die met de karaoke'],
  ['Wouter', 'de stagiair, die Erik "chef" noemt'], ['Hanneke', 'van planning, die nooit lacht'], ['Gijs', 'de nieuwe Dennis'],
  ['Yvonne', 'van de kantine, die van de kroketten'], ['Thijs', 'van IT, die altijd zegt dat ik moet herstarten'], ['Jos', 'van de concurrent, die vroeger bij ons zat'],
  ['Natasja', 'van de leasebalie, die van de sleutels'], ['Henkie', 'die van de Formaggio-club op Facebook'], ['Pim', 'het neefje van Erik, die ineens op sales zit'],
];
// name-drops: {w} and {w2} become two of WHO, told as if Eddy was there
const NAMEDROP = [
  ['{w} heeft het weer gedaan he', 'echt typisch {w}', 'je weet hoe {w} is'],
  ['{w} zei vandaag tegen {w2}', 'dat Erik het niet meer ziet zitten', 'en {w2} keek naar mij', 'NAAR MIJ eddy'],
  ['ken je {w} nog', 'die is weg', 'gewoon weg', 'niemand zegt waarom'],
  ['{w} heeft nu ook een Formaggio', 'zelfde kleur', 'ik parkeer expres ernaast', 'zodat iedereen ziet dat de mijne schoner is'],
  ['zat net met {w} en {w2} in de kantine', 'je had erbij moeten zijn', 'echt', 'je kent {w}'],
  ['{w} gaat trouwen', 'met de ex van {w2}', 'ik zeg niks', 'ik zeg alleen dat ik het zag aankomen'],
  ['{w} vroeg naar jou trouwens', 'nee grapje', '{w} kent jou niet', 'maar ik heb wel over je verteld', 'niet alles'],
  ['raad wie er vandaag jarig was', '{w}', 'en raad wie er geen taart kreeg', 'ik'],
  ['{w} doet weer moeilijk over de parkeerplaatsen', 'zoals vorig jaar', 'met {w2}', 'je weet nog wel'],
  ['{w} zegt dat Erik weggaat', '{w2} zegt van niet', 'ik geloof {w}', 'want {w2} liegt over alles, dat weet je'],
  ['ik heb {w} geblokkeerd op Teams', 'per ongeluk', 'en nu durf ik het niet meer terug te zetten'],
  ['{w} en {w2} hebben ruzie', 'over de koffiemachine', 'ik heb partij gekozen', 'de verkeerde'],
  ['eddy wat zou jij doen', '{w} heeft mijn yoghurt gepakt', 'uit de koelkast', 'met mijn NAAM erop'],
  ['{w} heeft promotie', '{w}!!', 'die er pas 3 maanden is', 'Erik zegt dat ik "nog moet groeien"'],
  ['{w} zit nu naast me', 'ik kan niks zeggen', 'ik app je straks', 'het gaat over {w2}'],
  ['groetjes van {w}', 'die kent je niet maar zei het toch'],
];
// the car: he lives in it, between Erik and the parking lot
const FORMAGGIO = [
  ['sta voor het stoplicht in de Formaggio', 'iemand keek', 'hij keek echt', 'mat grijs eddy, dat doet wat met mensen'],
  ['nieuwe luchtverfrisser in de Formaggio', 'geur: "Barcelona Nights"', 'ruikt naar wc-blokje', 'maar dan duur'],
  ['de Formaggio heeft een update gehad', 'nu doet het scherm niks meer', 'de radio ook niet', 'ik rij nu in stilte en denk na over mijn leven'],
  ['iemand heeft een deuk in de Formaggio gemaakt', 'op de parkeerplaats van Kaapra', 'ik verdenk Rob', 'en zijn Tesla'],
  ['Formaggio laten wassen', 'W 34', 'koperen velgen extra gepoetst', 'het regent nu'],
  ['de stoelen van de Formaggio zijn kuipstoelen', 'mijn rug is nu ook een kuipstoel'],
  ['zit in de Formaggio op de parkeerplaats', 'al 20 minuten', 'ik wil nog niet naar binnen', 'Erik staat bij de koffie'],
  ['lease van de Formaggio loopt nog 31 maanden', 'ik tel ze af', 'niet omdat ik weg wil', 'dan krijg ik een nieuwe Formaggio'],
  ['heb jij ooit in een Formaggio gezeten eddy', 'nee he', 'kom dan langs', 'ik rij niet naar jou, je stapt hier in'],
  ['de Formaggio piept als ik achteruit rij', 'ook als er niks staat', 'hij piept tegen de lucht'],
  ['Erik rijdt ook een Formaggio', 'maar dan de VZ5', 'vijf cilinders', 'ik heb er vier. dat is Erik in een notendop'],
  ['Formaggio op SPORT gezet', 'op de A10', 'file', 'maar wel SPORT file'],
  ['de Formaggio zegt dat ik pauze moet nemen', 'koffiekopje op het scherm', 'zelfs mijn auto ziet het'],
  ['ik heb een Kaapra-sticker op mijn laptop', 'en op mijn Formaggio', 'en op mijn waterfles', 'Erik zegt dat ik "de brand leef"', 'ik wil gewoon dat iemand het merkt'],
];
// a tail he hangs on other texts: Erik is never far away
const ERIK_TAIL = [['niet tegen Erik zeggen'], ['Erik vindt het niks trouwens'], ['Erik heeft er ook een', 'natuurlijk'], ['zegt Erik ook altijd'], ['Erik is er vandaag niet', 'dus ik doe wat ik wil'], ['ik denk dat Erik dit leest', 'hoi Erik']];

const rnd = (a) => a[Math.floor(Math.random() * a.length)];
const bags = new Map(); // a texted list does not come back until the whole pool has been sent
const draw = (pool) => { let b = bags.get(pool); if (!b || !b.length) { b = pool.slice().sort(() => Math.random() - 0.5); bags.set(pool, b); } return b.pop(); };
const pick = (a, n) => a.slice().sort(() => Math.random() - 0.5).slice(0, n);
const fmtW = (n) => 'W ' + Math.round(n).toLocaleString('nl-NL');

// a long low saloon in the car's colour, for the Kaasplaats ad
function carSvg(col, w = 150) {
  return `<svg viewBox="0 0 150 64" width="${w}" height="${Math.round(w * 64 / 150)}" style="display:block"><rect x="0" y="54" width="150" height="10" fill="#cfd6c2"/>`
    + `<path d="M6 46 L8 36 Q12 30 28 28 L50 26 L66 14 Q70 11 78 11 L100 11 Q108 11 114 17 L124 26 Q142 28 144 36 L145 46 Z" fill="${col}" stroke="#1c1c1c" stroke-width="2"/>`
    + '<path d="M56 26 L69 15 Q71 13 76 13 L88 13 L88 26 Z M92 13 L100 13 Q106 13 110 18 L117 26 L92 26 Z" fill="#a9c7d8" stroke="#1c1c1c" stroke-width="1.5"/>'
    + '<path d="M10 38 L140 38" stroke="#fff" stroke-width="1" opacity=".35"/><rect x="93" y="30" width="9" height="2.5" rx="1" fill="#1c1c1c"/><rect x="64" y="30" width="9" height="2.5" rx="1" fill="#1c1c1c"/><rect x="137" y="34" width="6" height="4" fill="#ffe27a"/><rect x="7" y="36" width="5" height="4" fill="#d43a2a"/>'
    + '<circle cx="34" cy="48" r="9.5" fill="#1c1c1c"/><circle cx="34" cy="48" r="5.5" fill="#c8ccd2"/><circle cx="118" cy="48" r="9.5" fill="#1c1c1c"/><circle cx="118" cy="48" r="5.5" fill="#c8ccd2"/>'
    + '</svg>';
}
// his Kaapra Formaggio: a low crossover in matte grey with copper wheels, copper badge and a yellow Dutch plate
export function kaapraSvg(w = 170) {
  const cu = '#c87a46';
  return `<svg viewBox="0 0 170 74" width="${w}" height="${Math.round(w * 74 / 170)}" style="display:block"><rect x="0" y="63" width="170" height="11" fill="#cfd6c2"/>`
    + '<ellipse cx="85" cy="64" rx="74" ry="4" fill="#000" opacity=".18"/>'
    + '<path d="M6 52 L7 41 Q9 34 22 31 L48 28 L68 15 Q73 12 82 12 L112 12 Q121 12 128 18 L141 29 Q160 31 163 39 L164 52 Z" fill="#6f7377" stroke="#1c1c1c" stroke-width="2.2"/>'
    + '<path d="M60 28 L72 17 Q75 15 81 15 L96 15 L96 28 Z M100 15 L111 15 Q118 15 123 20 L131 28 L100 28 Z" fill="#a9c7d8" stroke="#1c1c1c" stroke-width="1.6"/>'
    + '<path d="M8 44 Q60 40 162 44" stroke="#9aa0a4" stroke-width="1.2" fill="none"/><path d="M30 49 L150 49" stroke="#55595d" stroke-width="1.2"/>'
    + '<path d="M144 34 L162 37 L161 41 L146 39 Z" fill="#f2f6ff" stroke="#1c1c1c" stroke-width="1"/><rect x="5" y="37" width="12" height="3" fill="#d43a2a" stroke="#1c1c1c" stroke-width=".8"/>'
    + `<path d="M150 46 l6 0 l-3 5 z" fill="${cu}" stroke="#1c1c1c" stroke-width=".8"/>` // the copper triangle badge
    + '<rect x="101" y="32" width="9" height="2.5" rx="1" fill="#1c1c1c"/><rect x="70" y="32" width="9" height="2.5" rx="1" fill="#1c1c1c"/>'
    + '<g stroke="#1c1c1c" stroke-width="2"><circle cx="37" cy="53" r="11" fill="#1c1c1c"/><circle cx="133" cy="53" r="11" fill="#1c1c1c"/></g>'
    + `<circle cx="37" cy="53" r="6.5" fill="${cu}"/><circle cx="133" cy="53" r="6.5" fill="${cu}"/><circle cx="37" cy="53" r="2" fill="#1c1c1c"/><circle cx="133" cy="53" r="2" fill="#1c1c1c"/>`
    + `<rect x="62" y="44" width="26" height="6.5" rx="1" fill="#f2c14e" stroke="#1c1c1c" stroke-width=".8"/><text x="75" y="49.3" font-size="5" font-family="Arial" font-weight="700" text-anchor="middle" fill="#1c1c1c">${KAR.plate}</text>`
    + '</svg>';
}
const karHtml = (line = 'zelfde auto als Erik, maar dan minder') => `<div style="display:flex;gap:10px;align-items:center;margin:6px 0 2px;flex-wrap:wrap">${kaapraSvg(150)}<small><b>${KAR.m}</b><br>${KAR.kleur}<br>lease · ${KAR.plate}<br><i>"${line}"</i></small></div>`;
// a Kaaslex: crown logo dial, bezel, oyster bracelet
function watchSvg(wt, w = 110) {
  const bz = wt.bezel === 'pepsi' ? '<path d="M38 32 A26 26 0 0 1 90 32 L80 32 A16 16 0 0 0 48 32Z" fill="#c8202a"/><path d="M38 32 A26 26 0 0 0 90 32 L80 32 A16 16 0 0 1 48 32Z" fill="#1e3c8a"/>' : `<circle cx="64" cy="32" r="26" fill="${wt.bezel}"/>`;
  return `<svg viewBox="0 0 128 64" width="${w}" height="${Math.round(w / 2)}" style="display:block"><rect x="0" y="27" width="128" height="10" rx="3" fill="#c8ccd2" stroke="#6a6e74"/>`
    + '<path d="M8 27 v10 M20 27 v10 M32 27 v10 M96 27 v10 M108 27 v10 M120 27 v10" stroke="#8a8e94" stroke-width="1.5"/>'
    + `<circle cx="64" cy="32" r="29" fill="#d8dce2" stroke="#4a4e54" stroke-width="2"/>${bz}<circle cx="64" cy="32" r="17" fill="${wt.dial}" stroke="#2a2a2a"/>`
    + '<path d="M60 22 l1.5 -3 l1.2 2 l1.3 -2.5 l1.3 2.5 l1.2 -2 l1.5 3z" fill="#d8b850"/><path d="M64 32 L64 19 M64 32 L72 36" stroke="#e8e8e8" stroke-width="2" stroke-linecap="round"/><circle cx="64" cy="32" r="1.6" fill="#d8b850"/><rect x="93" y="29" width="5" height="6" rx="1" fill="#a8acb2"/></svg>';
}

export function initMcwey(d) {
  const { state, econ, dialogue, choice, toast, beep, busy, met } = d;
  const S = () => {
    const e = econ.ensure();
    if (!e.mcw) e.mcw = { sms: [], unread: 0, ads: 0, bought: 0, visits: 0, noes: 0, blunt: 0, calmUntil: 0, day: -1, bursts: 0, called: -1 };
    return e.mcw;
  };
  const day = () => econ.ensure().day;
  const unlocked = () => met('shooki') && day() >= 2 && !(state.tut && !state.tut.done);

  // the portrait: used once the file exists, initials until then
  let hasImg = false;
  { const im = new Image(); im.onload = () => { hasImg = true; avatar(); }; im.src = IMG; }

  // ---------- an ad on Kaasplaats: a car that burns money, or a Kaaslex ----------
  function newAd(kind = Math.random() < 0.35 ? 'watch' : 'car') {
    const id = 100000 + Math.floor(Math.random() * 899999), at = rnd(PLACES);
    if (kind === 'watch') {
      const w = rnd(WATCHES);
      return { kind, m: w.m, dial: w.dial, bezel: w.bezel, yr: 2008 + Math.floor(Math.random() * 14), price: Math.round(w.p * (0.85 + Math.random() * 0.35) / 50) * 50, b: rnd(WATCH_BLURBS), pros: pick(PROS.watch, 3), cons: pick(CONS.watch, 1), at, id, seen: false };
    }
    const c = rnd(CARS), yr = c.y[0] + Math.floor(Math.random() * (c.y[1] - c.y[0] + 1));
    const km = (c.k[0] + Math.floor(Math.random() * (c.k[1] - c.k[0]))) * 1000 + Math.floor(Math.random() * 999);
    return { kind, m: c.m, c: c.c, yr, km, price: Math.round(c.p * (0.85 + Math.random() * 0.4) / 50) * 50, b: rnd(CAR_BLURBS), pros: pick(PROS.car, 3), cons: pick(CONS.car, Math.random() < 0.5 ? 1 : 2), at, id, seen: false };
  }
  const isWatch = (a) => a.kind === 'watch';
  const short = (a) => a.m.split(' ').slice(0, 2).join(' ').replace(/"/g, '');
  const adHtml = (a) => '<div style="margin:6px 0 4px;max-width:440px;border:2px solid #2f4f9e;border-radius:8px;overflow:hidden;background:#fffbe8;color:#222;font:400 13px Arial,sans-serif">'
    + `<div style="background:#f2c14e;color:#2f4f9e;font:900 14px Arial;padding:3px 8px;letter-spacing:.5px">KAASPLAATS<span style="font-weight:400;font-size:11px;color:#5a4a1a"> · ${isWatch(a) ? 'Sieraden en horloges' : 'Auto\'s'} · advertentie ${a.id}</span></div>`
    + '<div style="display:flex;gap:10px;align-items:center;padding:6px 8px;flex-wrap:wrap">' + (isWatch(a) ? watchSvg(a, 120) : carSvg(a.c, 130))
    + `<div style="flex:1;min-width:150px"><b style="font-size:14px;color:#2f4f9e">${a.m}</b><br><b style="font-size:16px;color:#b8360f">${fmtW(a.price)}</b> <small>vraagprijs</small><br>`
    + `<small>${isWatch(a) ? `bouwjaar ${a.yr}` : `${a.yr} · <b style="color:#b8360f">${a.km.toLocaleString('nl-NL')} km</b>`} · ${a.at}</small><br><i style="font-size:12px">"${a.b}"</i></div></div></div>`;

  // his bullet list under the ad, in his own words
  const listHtml = (a) => !a.pros ? '' : '<div style="display:flex;gap:18px;flex-wrap:wrap;margin:2px 0 4px;font-size:13px">'
    + `<div><b style="color:#2a7a3a">+ McWey zegt:</b><br>${a.pros.map((x) => '• ' + x).join('<br>')}</div>`
    + `<div><b style="color:#b8360f">- minpunten:</b><br>${a.cons.map((x) => '• ' + x).join('<br>')}</div></div>`;
  // how Eddy answers is up to the player: cheer him on, be sensible, be blunt, or (sometimes) go off on a tangent.
  // 2026-12-08 Tristan: more variety. Each stance is a pool; one line of each is drawn when the ad opens.
  const AD_ANS = {
    car: [
      ['Mooi ding, man. Ga ervoor.', 'Strak. Die moet je hebben.', 'Doen. Leven is kort.', 'Kopen. Dan kan Erik huilen.', 'Wat een kar. Ik zou hem nemen.', 'Ja man. Dat is een McWey-auto.'],
      ['{km} duizend km? Die motor is op. Laat staan.', 'Laat hem eerst keuren bij Tryshtahn.', 'Eerst een proefrit. En neem een monteur mee.', 'Reken die wegenbelasting eerst even uit.', 'Je hebt al een Formaggio, McWey.', 'Vraag eerst het onderhoudsboekje. Als die er is.'],
      ['Doe normaal. Dat is gewoon geld verbranden en dat weet je.', 'Dat is een ton aan reparaties met een stuur eraan.', 'Dat verdien je niet eens in een jaar, McWey.', 'Weer een? Je koopt ze toch nooit.', 'Die staat vaker bij de garage dan bij jou.'],
      ['Wat vindt Erik ervan?', 'Wie is de verkoper? Ken ik die ook niet?', 'Mag ik dan je Formaggio?', 'Past die wel naast je Formaggio?', '(stuurt een duimpje en verder niks)'],
    ],
    watch: [
      ['Mooi ding. Doe het.', 'Strak horloge. Past bij je.', 'Kopen. Erik gaat stuk.', 'Die staat je. Nu al.'],
      ['Is die wel echt? Laat hem eerst checken.', 'Eerst naar Kaassan ermee, die zien het meteen.', 'Vraag om de doos en de papieren.', 'Spreek af op een drukke plek. Niet in een parkeergarage.'],
      ['McWey. Dat is {months} maanden Kaapra. Om je pols. Stop.', 'Je telefoon geeft ook de tijd aan, man.', 'Dat is nep en dat weet je.', 'Nog een horloge en je kan niet meer zwaaien.'],
      ['Heeft Erik er ook een?', 'Wie draagt er bij jullie nog meer zo een? Sander?', 'Past die bij de koperen velgen van je Formaggio?', '(stuurt een 🕰️ en verder niks)'],
    ],
  };
  const answers = (a) => {
    const k = isWatch(a) ? 'watch' : 'car', fill = (t) => t.replace('{km}', Math.round((a.km || 0) / 1000)).replace('{months}', Math.max(1, Math.round(a.price / 2600)));
    const n = Math.random() < 0.6 ? 4 : 3; // the tangent is not always on offer
    return AD_ANS[k].slice(0, n).map((pool) => fill(rnd(pool)));
  };
  const REPLY = {
    car: [
      ['ECHT? ok ok ok ik stuur hem een bericht', 'Zie je, jij snapt het. Vrouw zegt nee, jij zegt ja. Jij wint.', 'Ik wist het. Leven is te kort voor alleen een Formaggio, Eddy.', 'Eddy! Dit ga ik tegen Sander zeggen. Sander gaat stuk.'],
      ['Km is maar een getal, Eddy. Net als mijn salaris.', 'Een V8 is pas ingereden na 300 duizend. Dat weet iedereen.', 'Ok ok. Maar kijk wel naar die velgen.', 'Bas van de werkplaats zegt dat dat allemaal meevalt. Bas weet alles van motoren. En van koptelefoons.'],
      ['Geld verbranden? Het is een INVESTERING. Over 20 jaar is dit een klassieker.', 'Jij hebt makkelijk praten met je loods.', 'Wauw. Ok. Ik vroeg je mening, niet je eerlijke mening.', 'Dat zegt Erik ook. Letterlijk. Zijn jullie in contact?'],
      ['Erik? Erik vindt alles goed wat Erik zelf heeft.', 'Ken je de verkoper? Nee. Ik ook niet. Hij heet Ferry. Niet DIE Ferry. Een andere Ferry.', 'Mijn Formaggio? Die is van Kaapra, Eddy. Ik heb niks. Daarom wil ik deze.', 'Een duimpje. Ik stuur je mijn droom en jij stuurt een duimpje.'],
    ],
    watch: [
      ['Ja toch?! Ik ga hem bij Kaapra onder mijn mouw dragen. Of erboven. Erboven.', 'Eddy, jij bent de enige die mij begrijpt.', 'Erik gaat zo jaloers zijn.', 'Kim van de receptie gaat het als eerste zien. Kim ziet alles.'],
      ['Checken? Mijn neef zegt dat hij echt is. Mijn neef verkoopt ze.', 'Hij tikt, Eddy. Nep tikt niet. ...Toch?', 'Ok, ik vraag om een foto met een krant erbij.', 'Thijs van IT zegt dat je het kan zien aan de achterkant. Thijs weet het niet, Thijs zegt het alleen.'],
      ['Maanden Kaapra? Zo moet je dat niet rekenen. Reken het in geluk.', 'Jij bent net mijn moeder. Die zei dat ook. Over de vorige.', 'Ok. Maar als ik hem koop mag jij hem niet passen.', 'Wauw. Dat had Hanneke van planning ook kunnen zeggen. En die lacht nooit.'],
      ['Erik heeft er twee. Eén voor de zomer, één voor de QBR.', 'Sander? Sander draagt een smartwatch. Die telt zijn stappen. Hij zet er nul.', 'Koper bij goud? Eddy. Dat is een stijlkeuze. Dat kan Marieke van marketing je uitleggen.', 'Een klokje. Ok. Heel grappig. Ik ga hem kopen nu.'],
    ],
  };
  const FOLLOW = {
    car: [
      ['update', 'verkoper reageert niet meer', 'hij heeft me geblokkeerd', 'ik had alleen "laatste prijs?" gevraagd. 9 keer'],
      ['update', 'iemand anders was sneller', 'ZIE JE', 'jij antwoordt te laat eddy'],
      ['update', 'ik heb hem gezien', 'de "kleine lekkage" is de hele motor'],
      ['update', 'verzekering kost W 780 per maand', 'voor mij', 'omdat het geen leaseauto is'],
      ['update', 'vrouw heeft hem gezien', 'nee dus'],
    ],
    watch: [
      ['update', 'hij is nep', 'de kroon is een sticker'],
      ['update', 'ik heb hem in mijn winkelmandje', 'hij ligt daar al 4 dagen', 'net als ik'],
      ['update', 'verkoper wilde afspreken in een parkeergarage', 'om 2 uur s nachts', 'ik heb nee gezegd. bijna'],
    ],
  };
  const BOUGHT = { car: (a) => ['IK HEB HEM', `${short(a)}!!`, 'hij start niet', 'maar hij is van mij eddy'], watch: (a) => ['ik heb hem gekocht', `${short(a)}`, 'hij loopt 6 minuten voor', 'niemand bij Kaapra heeft het gezien. niemand kijkt naar mij'] };
  function openAd(a, after) {
    const s = S(), k = isWatch(a) ? 'watch' : 'car', opts = answers(a); a.seen = true; s.ads++;
    card.style.display = 'none'; show = 0; held = 0; cardAd = null;
    choice(MCW_NAME, `<i>McWey wants your opinion. ${isWatch(a) ? 'Again a Kaaslex.' : 'Again a car that burns money.'}</i>${adHtml(a)}${listHtml(a)}`, opts, (i) => {
      const buys = i === 0 && s.ads >= 5 && Math.random() < (s.bought ? 0.12 : 0.5);
      if (i === 2) s.blunt = (s.blunt || 0) + 1;
      meSay(opts[i]);
      dialogue([['Eddy Jr.', opts[i]], [MCW_NAME, rnd(REPLY[k][i])], ...(buys ? [[MCW_NAME, 'Weet je wat. Ik doe het. IK DOE HET. Ik koop hem.']] : [])], () => {
        if (buys) { s.bought++; if (k === 'car') s.car = a.m; else s.watch = a.m; queue(BOUGHT[k](a)); }
        else if (i === 0) laterTexts.push({ t: 50 + Math.random() * 60, lines: rnd(FOLLOW[k]) });
        else if (i === 2) laterTexts.push({ t: 20 + Math.random() * 30, lines: draw(SULK), k: 'sulk' });
        else if (i === 3) { if (Math.random() < 0.5) queue(namedrop(), null, 'names'); }
        else if (Math.random() < 0.5) queue([rnd(['ok je hebt gelijk', 'hmm', 'ik zoek verder', 'maar hij is wel mooi', 'ik vraag het ook nog aan Jeroen', 'Erik zegt hetzelfde. dat is het ergste'])]);
        d.save(); if (after) after();
      });
    }, 1);
  }

  // ---------- his texts: a card like Razim's, his inbox in the Shmokia ----------
  // his texts land in WhatsKaas (js/whatskaas.js): bubbles under each other, the whole chat under McWey > Berichten
  const wkS = d.wk.stack('mcwsms', 'McWey', 'MW');
  const card = wkS.el;
  function avatar() { if (hasImg) wkS.setImg(IMG); }
  let typing = 0, q = [], gap = 0, show = 0, held = 0, cardAd = null, wait = 30 + Math.random() * 50, callWait = 150 + Math.random() * 200;
  const laterTexts = [];
  function queue(lines, ad, k = 'chat') { for (const t of lines) q.push({ t, k }); if (ad) q.push({ t: `kaasplaats.kl/a/${ad.id}`, ad, k: 'link' }); }
  function pop() {
    const m = q.shift(), s = S();
    const at = d.clock ? d.clock() : ''; s.sms.push({ t: m.t, d: day(), at, ad: m.ad || null }); s.topic = m.k || 'chat'; s.replied = false; if (!q.length) nudge = 70 + Math.random() * 60; if (s.sms.length > 60) s.sms.splice(0, s.sms.length - 60);
    s.unread++;
    cardAd = m.ad || null;
    wkS.push(m.t, { at, unread: s.unread, link: m.ad ? { title: `🔗 Kaasplaats · ${m.ad.m}`, sub: fmtW(m.ad.price) } : null });
    card.style.display = 'flex'; show = m.ad ? 7 : 4.5; gap = 1.3 + Math.random() * 1.5;
    beep(1568, 0.06, 'square', 0.03); setTimeout(() => beep(2093, 0.08, 'square', 0.03), 110);
    if (d.tip) d.tip('mcwey');
  }
  card.addEventListener('pointerdown', (ev) => ev.stopPropagation());
  card.addEventListener('click', (ev) => {
    ev.stopPropagation(); card.style.display = 'none'; show = 0;
    wkS.clear();
    if (busy()) return;
    if (cardAd) { const c = cardAd, a = S().sms.find((m) => m.ad && m.ad.id === c.id); cardAd = null; openAd(a ? a.ad : c); } else chat();
  });
  function chat() {
    card.style.display = 'none'; show = 0; held = 0; wkS.clear();
    const ph = d.phone(); if (ph && ph.openAt) ph.openAt(['contacts', 'mcwey', 'mcweySms']);
  }
  const meSay = (t) => { const s = S(); s.sms.push({ t, d: day(), at: d.clock ? d.clock() : '', me: true }); if (s.sms.length > 60) s.sms.splice(0, s.sms.length - 60); };
  const othersShowing = () => [...document.querySelectorAll('.wk-stack')].some((el) => el !== card && el.style.display === 'flex') || ['blksms', 'henksms'].some((id) => { const e = document.getElementById(id); return e && e.style.display !== 'none' && e.style.display !== ''; });

  function sendLink(kind) {
    const a = newAd(kind), intro = draw(isWatch(a) ? LINK_WATCH : LINK_INTRO);
    queue([...intro, 'pluspunten:\n' + bullets(a.pros), ...(Math.random() < 0.6 ? ['minpunten:\n' + bullets(a.cons)] : [])], a, 'link');
  }
  // a name-drop: two people from WHO go into the lines; Eddy's answers can ask about them ({w}, {tag}, {w2})
  function namedrop(lines = draw(NAMEDROP)) {
    const st = S(), a = Math.floor(Math.random() * WHO.length); let b = Math.floor(Math.random() * (WHO.length - 1)); if (b >= a) b++;
    st.who = [a, b];
    return lines.map((l) => l.replace(/\{w\}/g, WHO[a][0]).replace(/\{w2\}/g, WHO[b][0]));
  }
  const fillWho = (t) => { const w = S().who || [0, 1]; return t.replace(/\{w\}/g, WHO[w[0]][0]).replace(/\{w2\}/g, WHO[w[1]][0]).replace(/\{tag\}/g, WHO[w[0]][1]).replace(/\{tag2\}/g, WHO[w[1]][1]); };
  const withErik = (lines) => (Math.random() < 0.3 ? [...lines, ...rnd(ERIK_TAIL)] : lines); // Erik is never far away
  function burst() {
    const s = S(), r = Math.random(), calm = s.calmUntil > day();
    const h = d.hour ? d.hour() : 12;
    if ((h >= 23 || h < 7) && Math.random() < 0.6) return queue(withErik(draw(NIGHT)), null, 'night'); // he texts at any hour
    if (r < 0.32) sendLink();
    else if (r < 0.44) queue(draw(PROPHECY), null, 'prophecy');
    else if (r < 0.60) queue(withErik(draw(KAAPRA)), null, 'kaapra');
    else if (r < 0.76) queue(namedrop(), null, 'names');
    else if (r < 0.88 || calm) queue(withErik(draw(FORMAGGIO)), null, 'kar');
    else queue(draw(NOTIME), null, 'visit');
  }

  // ---------- come over (always to his place) ----------
  function goVisit() {
    const s = S();
    s.visits++; s.calmUntil = day() + 3;
    const guest = WHO[Math.floor(Math.random() * WHO.length)];
    dialogue([['Eddy Jr.', rnd(['Ok, ik kom naar je toe.', 'Goed. Ik kom. Zet de PlayStation maar aan.', 'Vooruit. Maar ik blijf niet de hele avond.'])],
      [MCW_NAME, rnd(['WAT? Echt? Ik zet de PlayStation aan! Neem jij wat te eten mee?', 'Eindelijk! Neem wat mee van de snackbar, ik heb niks in huis.', 'Ok ok. Niet weer afzeggen als je al in de auto zit, he?', `Top. ${guest[0]} komt misschien ook. Je weet wel, ${guest[1]}.`])],
      ['Eddy Jr.', rnd([
        `(two hours on his couch: FIFA, Kaasplaats on the TV, and every Erik story twice. His ${KAR.kort} stands outside the window; he checks on it every ten minutes)`,
        `(two hours: a toertje in his ${KAR.m}, matte grey, copper wheels. It starts and ends at his door, past a Porsjee dealer, twice. He puts it in SPORT for the speed bumps)`,
        `(two hours: he parks the ${KAR.kort} in front of his own house and you just sit in it. Talking. About Erik, ${guest[0]}, and people you will never meet)`,
        `(two hours: he shows you the ${KAR.kort}'s ambient lighting. All 64 colours. Then the stories: Erik, Sander, Lisa from HR, a Dennis, the other Dennis)`,
      ])],
      [MCW_NAME, rnd(['Zie je, zo moeilijk is het niet. Volgende keer weer bij mij?', 'Dat was het. Je bent nog steeds de enige die mijn Erik-verhalen uithoudt.', 'Volgende keer neem jij de controller mee. Mijn tweede is kapot.', `Je moet ${guest[0]} echt een keer ontmoeten. Jullie zouden het zó goed kunnen vinden. Denk ik. Ik ken jullie allebei niet zo goed eigenlijk.`])]], () => {
      if (d.pass) d.pass(2);
      toast('BIJ MCWEY', `Two hours later, in and around his ${KAR.kort}. McWey is happy and leaves you alone for a few days.`, 3.5);
      laterTexts.push({ t: 25, lines: AFTER_VISIT }); d.save();
    });
  }
  // 2026-12-08: the options come from pools, so the same question reads differently each time
  const VISIT_ANS = [
    ['Ok, ik kom naar je toe.', 'Goed, ik kom eraan.', 'Vooruit. Ik kom.', 'Zet de PlayStation maar aan, ik kom.'],
    ['Kan niet, ik heb het druk.', 'Vandaag niet, McWey. Loods.', 'Kan echt niet, de Naknikim wachten.', 'Volgende keer. Echt.'],
    ['Kom jij nou eens een keer naar mij.', 'Pak je Formaggio en kom hierheen.', 'Jij hebt een auto. Rij hier naartoe.', 'Waarom moet ik altijd naar jou?'],
    ['Wie komen er nog meer?', 'Is Erik er ook?', 'Haal je me op met de Formaggio?', 'Moet ik wat meenemen?'],
  ];
  function visitChoice() {
    const s = S(), opts = VISIT_ANS.map(rnd);
    choice(MCW_NAME, `<i>McWey wants you to come to his place. He never comes to yours. It takes about two hours. His ${KAR.kort} is waiting in front of the door, of course.</i>${karHtml(rnd(['hij staat al klaar', 'net gewassen. voor jou. nou ja, voor mij', 'ik rij niet naar jou, jij stapt hier in']))}`, opts, (i) => {
      if (i === 0) { goVisit(); return; }
      if (i === 1) {
        s.noes++;
        dialogue([['Eddy Jr.', opts[1]], [MCW_NAME, rnd([
          'Druk. Jij bent altijd druk. Met wat eigenlijk? Kruiden? Kruiden lopen niet weg, Eddy.',
          s.noes > 2 ? `Dat is nummer ${s.noes}, Eddy. Ik hou het bij. In een Excel. Op Kaapra's computer.` : 'Ok. Ok. Volgende keer dan. Dat zeg jij altijd: volgende keer.',
          'Razim krijgt wel tijd, hoor ik. Razim! Die praat alleen over shoarma!',
          'Dat zei Jeroen ook. En Jeroen is nu weg. Gewoon weg. Denk daar maar eens over na.',
        ])]], () => { laterTexts.push({ t: 30, lines: AFTER_NO.slice(0, 2 + Math.floor(Math.random() * 3)) }); d.save(); });
      } else if (i === 2) {
        s.blunt = (s.blunt || 0) + 1;
        dialogue([['Eddy Jr.', opts[2]], [MCW_NAME, rnd(EXCUSE)], ['Eddy Jr.', rnd(['Je bent hier nog nooit geweest, McWey.', 'Elke keer hetzelfde.', 'Ik heb een loods vol stoelen.', 'Je rijdt elke dag naar Erik, maar nooit naar mij.'])], [MCW_NAME, rnd(['Klopt. En dat blijft zo. Bij mij is het gezelliger.', 'Volgende keer. Echt. Kom jij nu maar.', 'Ik kom wel als jij een PlayStation hebt.', `De ${KAR.kort} is een lease, Eddy. Elke kilometer telt. Erik telt mee.`])]],
          () => { laterTexts.push({ t: 30, lines: rnd([['jij kan ook gewoon hier komen hoor'], ['ik heb geen tijd om naar jou te rijden', 'ik werk bij Kaapra'], ['naar jou rijden kost kilometers', 'Erik ziet mijn kilometers', 'ERIK ZIET ALLES']]) }); d.save(); });
      } else { // the side question: every answer has a few more people in it Eddy has never met
        const a = Math.floor(Math.random() * WHO.length), g = WHO[a], g2 = WHO[(a + 3) % WHO.length];
        const back = {
          'Wie komen er nog meer?': `Gewoon wij. En ${g[0]}. En misschien ${g2[0]}, ${g2[1]}. Je kent ze toch?`,
          'Is Erik er ook?': 'Erik? Bij mij thuis? Eddy. Ik zie Erik al vijf dagen per week. Hoewel... hij zou het wel waarderen. Nee. Nee.',
          'Haal je me op met de Formaggio?': `Ophalen? Ik ben geen taxi. De ${KAR.kort} komt niet in jouw buurt, daar zijn drempels. En Naknikim.`,
          'Moet ik wat meenemen?': `Jezelf. En snacks. En die kruiden. ${g[0]} is vegetariër trouwens. Of was dat ${g2[0]}?`,
        }[opts[3]];
        dialogue([['Eddy Jr.', opts[3]], [MCW_NAME, back], ['Eddy Jr.', rnd(['Ik ken die mensen niet, McWey.', `Wie is ${g[0]}?`, '...Ok.', 'Ik weet niet wie dat zijn.'])], [MCW_NAME, rnd([`${g[0]}! ${g[1]}! Eddy, ik praat al maanden over ${g[0]}.`, 'Maakt niet uit. Kom je nou of niet?', 'Je leert ze wel kennen. Als je eens kwam.'])]], () => visitChoice());
      }
    }, 1);
  }

  // ---------- his calls ----------
  const CALL_ANS = [ // one of each stance is drawn per call: advice, side with him, blunt
    ['Neem gewoon ontslag, man.', 'Zoek toch wat anders.', 'Ga bij de concurrent werken.', 'Kom bij mij werken. Kruiden scheppen.'],
    ['Erik klinkt als een probleem.', 'Wat een Erik, zeg.', 'Zeg dat dan tegen Erik.', 'Is Erik altijd zo?'],
    ['McWey, je zeurt elke dag over hetzelfde.', 'Weer Erik? Ik ken die man niet eens.', 'Ik heb het druk, McWey.', 'Hang op, ik heb een loods te runnen.'],
  ];
  function talk() {
    const s = S(), lastAd = s.sms.slice().reverse().find((m) => m.ad && !m.ad.seen), r = Math.random();
    const hi = rnd(['Eddy! Je neemt op! Wacht, ik moet even gaan zitten.', 'Yo Eddy. Ik zit in de pauze. Twaalf minuten. Ik heb er nog negen.', 'Eddyyy. Met McWey. Ja, die McWey. De enige.']);
    if (lastAd && r < 0.4) {
      return dialogue([[MCW_NAME, hi], [MCW_NAME, `Heb je die link gezien? Die ${short(lastAd.ad)}? Nee? Ik open hem voor je. Kijk dan.`]], () => openAd(lastAd.ad));
    }
    if (r < 0.65 && s.calmUntil <= day()) {
      return dialogue([[MCW_NAME, hi], [MCW_NAME, rnd(['Wanneer kom je nou eens langs? Echt, ik zie Erik vaker dan jou. ERIK, Eddy.', 'Ik heb vanavond vrij. Ik heb NOOIT vrij. Kom je?', 'Ik heb pizza besteld. Voor twee. Raad eens wie de tweede is.'])]], () => visitChoice());
    }
    if (r < 0.8) { // a name-drop call: a whole story about people Eddy has never met
      const st = namedrop(['Moet je horen. {w} en {w2}. Ja? Je weet wie ik bedoel.', 'Dus {w} zegt tegen Erik: "dat is niet mijn account". Waar iedereen bij staat. Ook {w2}.', 'En Erik kijkt naar MIJ. Alsof ik er wat mee te maken heb. Ik stond alleen bij de koffie.']);
      return dialogue([[MCW_NAME, hi], ...st.map((l) => [MCW_NAME, l])], () => {
        const opts = [rnd(['Wie is {w}?', 'Wacht. Wie is {w} ook alweer?', 'Ken ik {w}?']), rnd(['En toen?', 'Wat zei Erik?', 'Typisch Erik.']), rnd(['Ik ken echt niemand van je werk, McWey.', 'McWey. Ik weet niet wie die mensen zijn.']), rnd(['Oh ja, {w}. Echt iets voor {w}.', 'Ah, die {w}. Ja ja.'])].map(fillWho);
        choice(MCW_NAME, '<i>McWey talks about his colleagues as if you have known them for years. You have never met a single one of them.</i>', opts, (i) => {
          if (i === 2) s.blunt = (s.blunt || 0) + 1;
          const back = [
            ['{w}! Je weet wel, {tag}! Eddy. Ik praat al twee jaar over {w}.', '{w}, {tag}. Hoe kan jij {w} niet kennen? Je hebt {w} bijna ontmoet. Op mijn verjaardag. Daar was je niet.'],
            ['En toen niks. Erik ging naar huis. Om drie uur. Zoals altijd.', 'Erik zei "laten we dit offline nemen". We waren offline. We stonden bij de koffie.'],
            ['Dat is jouw probleem, Eddy. Kom dan een keer naar de vrijdagborrel. Iedereen is er. Behalve Erik, die gaat om drie uur.', 'Wauw. Je luistert dus nooit. {w2} luistert wel. {w2} is een betere vriend dan jij. En {w2} kent mij pas vier maanden.'],
            ['JA toch! Zie je, jij snapt {w}. Beter dan Erik.', 'Precies. Jij kent {w} beter dan {w} zichzelf kent. ...Hoe eigenlijk?'],
          ][i].map(fillWho);
          dialogue([['Eddy Jr.', opts[i]], [MCW_NAME, rnd(back)]], () => { if (i === 2 && Math.random() < 0.5) laterTexts.push({ t: 25, lines: draw(SULK) }); d.save(); });
        }, 1);
      });
    }
    const k = rnd([
      ['Ik bel je vanuit de Formaggio. Handsfree. Kaapra Connect. Hoor je hoe helder? Dat is Kaapra.', 'Erik heeft dezelfde. Maar bij hem hoor je de motor. Vijf cilinders. Hij belt expres met het raam open.'],
      ['Erik heeft een nieuwe regel. Elke ochtend een "stand-up". Wij staan. Hij zit.', 'Hij zegt dat het "voor de energie" is. Wiens energie, Eddy?'],
      ['Kaapra, Eddy. Kaapra. Erik heeft mijn drie beste accounts aan de nieuwe Erik gegeven. Ik heb nu een rijschool in Emmen.', 'Ze leasen één Formaggio. Met korting. Op de korting.'],
      ['Ik heb vandaag zeven klanten gebeld. Zeven. Allemaal boos. Weet je waarom? Er staat een autotransporter met zestig Formaggio\'s stil bij Duisburg.', 'Ik ben geen autotransporter, Eddy. Ik ben een account manager.'],
      ['Erik wil dat we "eigenaarschap" nemen over onze accounts. Ik heb eigenaarschap. Ik heb zelfs een Formaggio. Geleased. Maar toch.'],
      ['Mijn bonus hangt af van een target dat in maart is verzonnen. Door Erik. In de kroeg.', 'Op een bierviltje, Eddy. Ik heb het viltje gezien.'],
      ['Ik moest vandaag een klant "ontzorgen". Ik heb hun probleem nu. Ik ben zorgen.'],
      ['Erik kwam vandaag binnen met een nieuwe Kaaslex. Een NIEUWE, Eddy.', 'Dus ik moet er ook een. Dat snap je toch?'],
    ]);
    const opts = CALL_ANS.map(rnd);
    dialogue([[MCW_NAME, hi], ...k.map((l) => [MCW_NAME, l])], () => choice(MCW_NAME, '<i>McWey is moaning about Kaapra. And Erik. Again.</i>', opts, (i) => {
      if (i === 2) s.blunt = (s.blunt || 0) + 1;
      const back = [
        ['Ontslag. Ja. Morgen. Of na de vakantiegeld-uitbetaling. Of na de kerstpakketten.', 'Ontslag? Dan ben ik mijn Formaggio kwijt. Dan ben ik NIEMAND, Eddy.', 'Bij de concurrent zit Jos. Jos is daar ongelukkig. Dat weet ik van Hanneke.', 'Kruiden scheppen? Eddy. Ik heb een hbo-diploma. En een Formaggio.'],
        ['Erik IS het probleem. Erik is alle problemen.', 'Eindelijk iemand die het snapt.', 'Tegen Erik zeggen? Ben je gek. Dan krijg ik de rijschool in Emmen er nog een keer bij.', 'Altijd, Eddy. Ingrid, zijn vrouw, zegt het ook. Op de kerstborrel. Tegen mij. Na zes wijntjes.'],
        ['...Ok. Wauw. Ik bel je nooit meer. Tot morgen.', 'Ik zeur niet. Ik deel. Dat is verschil.', 'Jij bent net Erik. Hij zegt dat ook.', 'Je kent Erik wel. Ik praat elke dag over hem. Dat is net zo goed als kennen.'],
      ][i];
      dialogue([['Eddy Jr.', opts[i]], [MCW_NAME, rnd(back)]], () => { if (i === 2) laterTexts.push({ t: 25, lines: draw(SULK) }); d.save(); });
    }, 1));
  }
  function callHim(ctx) {
    const s = S(); s.tried = (s.tried || 0) + 1; meSay('📞 Gemiste oproep');
    ctx.say(rnd(VOICEMAIL)); beep(425, 0.4, 'sine', 0.03);
    laterTexts.push({ t: 12 + Math.random() * 20, lines: draw(NO_PICKUP) });
    d.save();
  }
  const missed = () => { toast('GEMISTE OPROEP', 'McWey. He\'ll text. Several times.', 2.4); queue(MISSED); };

  // ---------- picked replies in the chat (2026-11-29, Tristan: "custom replies") ----------
  // The chat ends with [ Antwoorden ] when his last text is unanswered. The options fit what he was on about; Eddy's
  // pick lands as his bubble and McWey answers a few seconds later, live in the open chat. Blunt picks feed the sulk.
  // A link answers through the ad itself. Leave him waiting and he sends "?" or answers himself.
  // 2026-12-08 Tristan: more variety. Every topic is a pool; the chat offers four of them (keep: always among them),
  // drawn once per text so reopening the Shmokia does not reshuffle. {w}/{w2}/{tag} are the people he just name-dropped.
  const R = (t, a, x = {}) => ({ t, a, ...x });
  const REPLIES = {
    kaapra: [
      R('Erik weer?', [['ALTIJD Erik'], ['Erik is mijn hele leven geworden eddy'], ['ja. Erik. wie anders', 'er zijn er nu twee he', 'de nieuwe heet ook Erik']]),
      R('Wie is Erik ook alweer?', [['ERIK', 'mijn manager', 'ik heb het 400 keer gezegd'], ['die met de VZ5', 'eddy kom op'], ['wauw', 'ik vertel je elke dag over Erik', 'elke DAG']], { blunt: true }),
      R('Neem gewoon ontslag.', [['en dan? mijn Formaggio inleveren?', 'nooit eddy', 'NOOIT'], ['na de bonus', 'beloofd', 'welke bonus eigenlijk'], ['jij hebt makkelijk praten met je eigen loods']]),
      R('👍', [['een duim?', 'ik stort mijn hart uit en jij stuurt een duim'], ['ok 👍'], ['dankjewel voor je steun', 'echt', 'nee echt']]),
      R('Je zeurt elke dag hetzelfde.', [['wauw', 'ok'], ['ik deel', 'dat is wat anders dan zeuren'], ['jij bent net Erik']], { blunt: true, k: 'sulk' }),
      R('Zeg dat dan tegen Erik.', [['haha', 'nee'], ['tegen Erik zeg je niks', 'dan krijg je een "gesprekje"', 'Jeroen heeft een gesprekje gehad', 'Jeroen is nu weg']]),
      R('Klinkt zwaar man. Sterkte.', [['dankje eddy', 'jij bent de enige die het snapt'], ['eindelijk', 'iemand met empathie', 'Lisa van HR zegt het nooit zo mooi']]),
      R('Meld je ziek morgen.', [['dan belt Erik', 'Erik belt altijd', 'ook als je ziek bent', 'vooral als je ziek bent'], ['heb ik vorige maand gedaan', 'Erik stuurde een fruitmand', 'met een briefje "tot morgen"']]),
      R('Wat verdien jij daar eigenlijk?', [['te weinig'], ['genoeg voor een Formaggio', 'nou ja, Kaapra betaalt de Formaggio', 'dus eigenlijk niks'], ['dat mag ik niet zeggen van Erik', 'ok W 3.100', 'niet doorvertellen']], { blunt: true }),
    ],
    names: [
      R('Wie is {w}?', [['{w}!', '{tag}', 'die ken je toch'], ['eddy', 'ik praat al 2 jaar over {w}'], ['{w}', '{tag}', 'hoe kan je {w} niet kennen']], { keep: true, k: 'names' }),
      R('Ken ik niet.', [['jawel', 'je hebt {w} bijna gezien op mijn verjaardag', 'oh nee, daar was je niet'], ['maakt niet uit', 'het gaat ook niet over {w}', 'het gaat over {w2}']], { k: 'names' }),
      R('Oh ja, {w}. Echt typisch {w}.', [['JA toch', 'ik zeg het steeds'], ['zie je, jij snapt het', 'jij kent {w} beter dan Erik'], ['precies', 'wist dat jij het zou snappen', 'jij en {w} zouden vrienden zijn']]),
      R('Welke {w}?', [['er is maar één {w}', 'nou ja twee', 'maar die andere telt niet'], ['de {w} {tag}', 'duh']], { k: 'names' }),
      R('McWey, ik ken niemand van jouw werk.', [['dat is jouw probleem eddy'], ['dan moet je maar eens komen', 'vrijdagmiddagborrel', 'iedereen is er', 'behalve Erik, die gaat om 3 uur'], ['wauw', 'je luistert dus nooit']], { blunt: true }),
      R('Is {w} familie van {w2}?', [['nee', 'hoe kom je daarbij', 'wel getrouwd geweest'], ['dat vraagt iedereen', 'nee', 'ze hebben wel dezelfde Formaggio']]),
      R('🤷', [['een schouder', 'ik vertel je over {w} en jij stuurt een schouder'], ['ok jij kent {w} niet, ik snap het', 'ik leg het morgen uit', 'met een organogram']]),
      R('En wat vindt Erik ervan?', [['Erik weet van niks', 'nog niet'], ['Erik vindt alles goed wat {w} doet', 'ALLES', 'raar he'], ['Erik heeft {w} aangenomen', 'dus Erik vindt niks']]),
      R('Ik kan al die namen niet meer volgen.', [['ik maak een lijstje voor je', 'met foto\'s', 'Kim van de receptie heeft er een'], ['het is heel simpel', '{w} is {tag}', 'en {w2} is {tag2}', 'zie je']], { blunt: true }),
    ],
    kar: [
      R('Mooie kar, man.', [['JA TOCH', 'eindelijk iemand die het ziet'], ['dankje', 'het is een lease', 'maar het voelt als de mijne'], ['zeg dat tegen Erik', 'die noemt hem "de kleine"']]),
      R('Het is een lease, McWey.', [['het is MIJN lease'], ['wauw', 'ok', 'jouw Oofmobiel is ook niet van jou eigenlijk', 'is van de bank'], ['dat zegt Erik ook', 'met precies dezelfde stem']], { blunt: true }),
      R('Hoeveel pk?', [['310', 'zegt Kaapra', 'voelt als 120'], ['genoeg', 'Erik heeft er meer', 'maar genoeg']]),
      R('Mag ik een keer rijden?', [['nee', 'lease', 'alleen ik mag erin', 'en Erik heeft het nooit gevraagd'], ['kom eerst eens langs', 'dan mag je erin ZITTEN', 'zitten eddy']]),
      R('Mat grijs is gewoon grijs.', [['het is MAGNETIC TECH GRIJS', 'je snapt er niks van'], ['zeg dat niet in de buurt van de auto', 'hij hoort het']], { blunt: true }),
      R('🚗', [['🚗💨'], ['een auto-emoji', 'ik stuur je een foto van mijn Formaggio en jij stuurt een rode auto', 'de mijne is GRIJS']]),
      R('Kom er dan eens mee langs.', [['naar jou?', 'met de Formaggio?', 'in jouw buurt?', 'nee'], ['daar zijn drempels eddy', 'mijn spoiler', 'kom jij nou hier']]),
      R('Rijdt Erik echt dezelfde?', [['dezelfde', 'maar dan beter', 'zoals alles bij Erik'], ['ja', 'we parkeren naast elkaar', 'hij parkeert schuin', 'over twee plekken', 'een daarvan is van mij']]),
    ],
    visit: [
      R('Ik kom eraan.', null, { go: true, keep: true }),
      R('Kan nu niet.', [['tuurlijk', 'zoals altijd'], ['ok', 'volgende keer dan', 'dat zeg je altijd'], ['ik zet de controller wel terug']], { no: true, keep: true }),
      R('Kom jij maar hier.', [['naar jou?', 'haha', 'nee'], ['bij jou ruikt alles naar kipkraud', 'kom jij nou'], ['mijn Formaggio staat net zo mooi geparkeerd']], { blunt: true }),
      R('Haal me op met de Formaggio.', [['ophalen?', 'ik ben geen taxi', 'Erik vraagt dat ook nooit'], ['dan staat hij in jouw straat', 'met al die bestelbusjes', 'nee eddy']]),
      R('Wie komen er nog meer?', [['alleen wij', 'en misschien Sander', 'en Jeroen', 'en Lisa als ze kan'], ['niemand', 'nou ja Ferry misschien', 'van de karaoke', 'je kent Ferry']]),
      R('Moet ik wat meenemen?', [['jezelf', 'en snacks', 'en kruiden', 'en een tweede controller'], ['nee', 'ja', 'kroketten', 'Yvonne van de kantine maakt ze beter maar ok']]),
    ],
    prophecy: [
      R('Ja.', [['zie je'], ['ik wist het', 'ik weet alles'], ['precies wat ik dacht']]),
      R('Nee, juist niet.', [['echt?', '...dat had ik niet verwacht'], ['nu weet ik het niet meer eddy'], ['hm', 'dan heb ik me voor niks druk gemaakt', 'ik maak me wel ergens anders druk over']]),
      R('Misschien.', [['misschien is erger dan nee'], ['dat zegt Erik ook altijd', 'en dan is het nee']]),
      R('Vraag het aan Erik.', [['Erik?', 'die weet het antwoord ook al', 'het antwoord is nee'], ['haha', 'nee']]),
      R('Waarom vraag je het als je het antwoord al weet?', [['omdat jij nooit antwoordt', 'dus doe ik het zelf'], ['dat heet communicatie eddy', 'staat in mijn Kaapra-training']], { blunt: true }),
      R('🔮', [['ja precies', 'ik zie de toekomst', 'en die is grijs', 'mat grijs'], ['een glazen bol', 'ok die heb ik niet nodig, ik weet het al']]),
    ],
    night: [
      R('Ga slapen, McWey.', [['kan niet', 'ben te wakker van die Bentlee'], ['jij bent toch ook wakker'], ['ok', 'welterusten', 'nog 1 vraagje']]),
      R('Ik ben ook wakker.', [['EDDY', 'kom langs dan', 'grapje. of niet'], ['zie je, wij zijn hetzelfde'], ['wat doe jij wakker', 'kruiden tellen?']]),
      R('(op gelezen laten)', [['gelezen om {at}', 'en niks?'], ['ik zie dat je het gelezen hebt'], ['blauwe vinkjes eddy', 'ik zie ze']], { read: true }),
      R('Is Erik ook nog wakker?', [['Erik slaapt als een baby', 'met een Kaaslex om'], ['Erik stuurt om 06:00 al mails', 'dus ja', 'Erik slaapt nooit']]),
      R('Telefoon weg. Nu.', [['ok mam'], ['nog 1 advertentie', 'dan stop ik', 'ok 3']], { blunt: true }),
      R('Wat is er, man?', [['niks', 'alles', 'Erik'], ['ik zit in de Formaggio op de oprit', 'gewoon even', 'zitten']]),
    ],
    sulk: [
      R('Sorry man, was niet zo bedoeld.', [['ok', 'het is goed'], ['koop je dan wel die Kaaslex voor me'], ['excuses aanvaard', 'deze keer']], { sorry: true }),
      R('Kom op, je weet dat ik gelijk heb.', [['ja', 'daarom doet het pijn'], ['nee', 'ja', 'misschien']], { blunt: true }),
      R('😂', [['lach maar'], ['blij dat iemand het grappig vindt']]),
      R('Ik meende het niet. Half.', [['half?', 'welke helft'], ['ok half is goed', 'de andere helft vergeef ik je morgen']], { sorry: true }),
      R('Je overleeft het wel.', [['ik overleef alles', 'ik overleef Erik'], ['wauw', 'koud eddy', 'Hanneke van planning is warmer']], { blunt: true }),
      R('Zal ik een keer langskomen dan?', [['ECHT?', 'ok ik vergeef je', 'helemaal'], ['dat zeg je nu', 'maar ok', 'ik zet de PlayStation vast aan']], { sorry: true, k: 'visit' }),
    ],
    chat: [
      R('Alles goed?', [['nee', 'Kaapra'], ['ja', 'nee', 'weet niet'], ['ja hoor', 'ik ben op Kaasplaats dus ja']]),
      R('Hoe is het bij Kaapra?', [['vraag het niet'], ['Erik heeft een nieuwe slide', 'er staat alleen "FOCUS" op'], ['klant belde om 17:58', 'zoals elke dag']], { k: 'kaapra' }),
      R('Hoe is het met Erik?', [['vraag het niet', 'echt', 'oke ik vertel het'], ['Erik heeft een nieuwe bril', 'nu ziet hij nog meer']], { k: 'kaapra' }),
      R('Wat doe je?', [['zit in de Formaggio'], ['niks', 'Kaasplaats', 'en Teams op de achtergrond']], { k: 'kar' }),
      R('👍', [['👍'], ['een duim. mooi.']]),
      R('Saai hier. Vertel eens wat.', [['ok dus', 'Sander van finance', 'je weet wel', 'die met de bodywarmer'], ['waar zal ik beginnen', 'Erik', 'of Dennis', 'de oude Dennis']], { k: 'names', who: [0, 2] }),
    ],
  };
  function replyOpts() { // four answers for his last text: the keep ones plus a shuffled pick, stable until he texts again
    const s = S(), pool = REPLIES[s.topic] || REPLIES.chat, key = s.topic + ':' + s.sms.length;
    if (!s.ropt || s.ropt.key !== key || s.ropt.ix.some((i) => !pool[i])) {
      const keep = pool.map((o, i) => (o.keep ? i : -1)).filter((i) => i >= 0), rest = pool.map((o, i) => i).filter((i) => !pool[i].keep).sort(() => Math.random() - 0.5);
      s.ropt = { key, ix: [...keep, ...rest.slice(0, Math.max(0, 4 - keep.length))] };
    }
    return s.ropt.ix.map((i) => pool[i]);
  }
  let nudge = 0;
  const NUDGE = [['?'], ['??'], ['eddy?'], ['laat maar', 'ik weet al wat je gaat zeggen'], ['gelezen en niks terug', 'typisch'], ['hallo', 'ben je dood', 'stuur een duimpje']];
  function canReply() { const s = S(), last = s.sms[s.sms.length - 1]; return !!(last && !last.me && !s.replied && !q.length); }
  function reply(o) {
    const s = S(), at = d.clock ? d.clock() : '';
    s.replied = true; nudge = 0;
    if (o.blunt) s.blunt = (s.blunt || 0) + 1;
    if (o.no) s.noes = (s.noes || 0) + 1;
    if (o.go) { const ph = d.phone(); if (ph) ph.close(); meSay(fillWho(o.t)); return goVisit(); }
    if (!o.read) meSay(fillWho(o.t));
    if (o.who) s.who = o.who.slice();
    laterTexts.push({ t: 2.5 + Math.random() * 4, lines: rnd(o.a).map((l) => fillWho(l.replace('{at}', at))), k: o.k || 'chat' });
    d.save();
    const ph = d.phone(); if (ph && ph.openAt) ph.openAt(['contacts', 'mcwey', 'mcweySms']);
  }
  function replyItem(ctx) {
    const s = S();
    if (!canReply()) return [];
    if (s.topic === 'link') { const a = s.sms.slice().reverse().find((m) => m.ad); if (a && !a.ad.seen) return [{ l: '[ Antwoorden ]', act: () => { ctx.close(); openAd(a.ad); } }]; }
    return [{ l: '[ Antwoorden ]', go: 'mcweyReply' }];
  }

  // his car, from the contact screen: the drawing, his line, and Eddy's answer
  function showKar() {
    const opts = [rnd(['Mooi ding.', 'Strakke kar, man.', 'Die koperen velgen, zeg.']), rnd(['Het is een lease.', 'Het is gewoon een grijze auto, McWey.', 'Die van Erik is mooier, toch?'])];
    choice(MCW_NAME, `<i>The car McWey always drives. Every photo he sends is taken in it, every call comes through its speakers.</i>${karHtml(rnd(['zelfde auto als Erik, maar dan minder', 'mat grijs. MAT.', '310 pk, zegt Kaapra', 'ik ben hem niet, hij is mij']))}`, opts, (i) => {
      const back = [['Zie je! Zeg dat tegen Sander. Sander zegt dat hij op een stofzuiger lijkt.', 'Ik weet het. Ik kijk er elke ochtend naar. Voor ik naar Erik ga.', 'Patrick van het leasebedrijf zei hetzelfde. Patrick heeft er veertig. Allemaal wit. Saai.'],
        ['Het is MIJN lease, Eddy.', 'Erik rijdt de VZ5. Ook een lease. Maar hij praat erover alsof hij hem zelf gebouwd heeft.', 'Grijs? MAGNETIC TECH, Eddy. Henkie van de Formaggio-club zou je nu blokkeren.']][i];
      dialogue([['Eddy Jr.', opts[i]], [MCW_NAME, rnd(back)]]);
    }, 1);
  }

  // ---------- Shmokia contact ----------
  const extraContacts = () => (unlocked() || S().sms.length ? [{ l: 'McWey', r: S().unread ? `${S().unread} sms` : '', go: 'mcwey' }] : []);
  const screens = (ctx) => ({
    mcwey: () => {
      const s = S();
      return { t: 'McWey', items: [
        { l: 'WhatsKaas', r: s.unread ? `${s.unread} new` : `${s.sms.length}`, go: 'mcweySms', end: true },
        { l: 'Bellen', act: () => callHim(ctx) },
        { l: 'Kom jij langs?', act: () => ctx.say(`McWey: "${rnd(EXCUSE)}"`) },
        { l: 'Bij hem langs', act: () => { ctx.close(); dialogue([['Eddy Jr.', 'McWey. Zal ik vandaag langskomen?'], [MCW_NAME, rnd(['WIE IS DIT. Eddy?! Jij wil naar MIJ komen? Ik moet even zitten.', 'Is dit een grap? Is Razim bij je? Ok, ok, serieus?'])]], () => visitChoice()); } },
        { l: 'Kaasplaats', act: () => { const a = s.sms.slice().reverse().find((m) => m.ad); if (!a) return ctx.say('"Nog niks gestuurd? Wacht maar." - McWey'); ctx.close(); openAd(a.ad); } },
        { l: 'Zijn Kaapra', act: () => { ctx.close(); showKar(); } },
      ], foot: `Rijdt: ${KAR.m} (lease)` + (s.car ? ` · kocht ook: ${s.car.split(' ').slice(0, 2).join(' ')} (start niet)` : s.watch ? ` · draagt: ${s.watch.split(' ').slice(0, 2).join(' ')}` : '') };
    },
    mcweyReply: () => {
      const opts = replyOpts();
      return { t: 'Antwoord aan McWey', items: opts.map((o) => ({ l: fillWho(o.t), act: () => reply(o) })), foot: 'Kies een antwoord' };
    },
    mcweySms: () => {
      const s = S(); s.unread = 0;
      return { t: 'WhatsKaas: McWey', chat: true, items: s.sms.map((m) => m.ad
        ? { l: `>> Kaasplaats\n${m.ad.m}\nW ${Math.round(m.ad.price).toLocaleString('nl-NL')}${m.ad.seen ? '' : ' (nieuw)'}`, ad: m.ad, at: m.at, d: m.d, act: () => { ctx.close(); openAd(m.ad); } }
        : { l: m.t, me: !!m.me, at: m.at, d: m.d }).concat(replyItem(ctx)), foot: typing > 0 ? 'typt...' : rnd(['typt...', 'online', 'neemt niet op', 'laatst gezien ' + (d.clock ? d.clock() : '03:12')]) };
    },
  });

  // ---------- the clock ----------
  function update(dt) {
    if (show > 0 && (show -= dt) <= 0) { card.style.display = 'none'; wkS.clear(); }
    if (busy()) { if (card.style.display !== 'none') { card.style.display = 'none'; held = Math.max(show, 3); } show = 0; return; }
    if (held > 0) { show = held; held = 0; if (card.querySelector('.wk-body').children.length) card.style.display = 'flex'; } // never an empty pop-up
    for (let i = laterTexts.length - 1; i >= 0; i--) if ((laterTexts[i].t -= dt) <= 0) { queue(laterTexts[i].lines, null, laterTexts[i].k); laterTexts.splice(i, 1); }
    const ph = d.phone(), chatOpen = !!(ph && ph.isOpen && ph.screen === 'mcweySms'), phBusy = !ph || (ph.isOpen && !chatOpen) || ph.ringing;
    if (typing > 0) typing -= dt;
    if (ph && ph.isOpen && card.style.display === 'flex') { card.style.display = 'none'; show = 0; wkS.clear(); } // read it on the Shmokia
    if (q.length) {
      if (chatOpen) { typing = 1; if ((gap -= dt) <= 0) { pop(); card.style.display = 'none'; show = 0; wkS.clear(); S().unread = 0; ph.refresh(true); } return; }
      if (!phBusy && !othersShowing() && (gap -= dt) <= 0) pop(); return;
    }
    if (nudge > 0 && !busy() && (nudge -= dt) <= 0 && canReply() && Math.random() < 0.5) queue(rnd(NUDGE), null, S().topic === 'link' ? 'chat' : S().topic);
    if (state.step !== 'free' || !unlocked()) return;
    const s = S();
    if (s.day !== day()) { s.day = day(); s.bursts = 0; }
    if (s.bursts < 6 && (wait -= dt) <= 0) { wait = 55 + Math.random() * 85; s.bursts++; burst(); gap = 0; }
    const hr = d.hour ? d.hour() : 12;
    if ((hr >= 23 || hr < 7) && s.nightDay !== day() && Math.random() < dt / 40) { s.nightDay = day(); queue(draw(NIGHT), null, 'night'); }
    if (s.called !== day() && !phBusy && (callWait -= dt) <= 0) {
      callWait = 200 + Math.random() * 200; s.called = day();
      if (Math.random() < 0.45) ph.ringWith('mcwey', { name: 'McWey', img: hasImg ? IMG : null, talk, missed });
    }
  }
  return { update, extraContacts, screens, talk, visit: visitChoice, openAd: (a) => openAd(typeof a === 'object' ? a : newAd(a)), text: (lines) => queue(lines), link: sendLink, burst, state: S, card };
}
