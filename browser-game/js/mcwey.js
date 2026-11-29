// McWey: Eddy's mate who only exists on the Shmokia (2026-11-29, Tristan's real-life friend; no 3D model, only his face).
// - He sends Kaasplaats links to expensive cars with absurd kilometres (geld verbranden) and to Kaaslex watches, and
//   wants Eddy's opinion. Click the text (or open it under McWey in the Shmokia) and the ad opens. The player picks how
//   Eddy answers: go for it, sensible, or blunt. Blunt answers make him sulk in texts. He almost never actually buys.
// - He moans about his job as an account manager at Kaapra (logistics): targets, clients, Teams, the forecast, Ruud,
//   his Opal lease car. Every pool is drawn from a shuffled bag, so a text does not come back until the pool ran out.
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
  car: ['goed geluid', 'veel ruimte', 'investering in de toekomst', 'leren bekleding', 'stoelverwarming', 'iedereen kijkt', 'sneller dan Ruud', 'beter dan mijn leaseauto',
    'trekhaak (weet niet waarvoor)', 'klassieker over 10 jaar', 'past mijn hele leven in de kofferbak', 'V8 = rust in je hoofd', 'mooie kleur', 'xenon'],
  watch: ['gaat nooit omlaag in waarde', 'Ruud heeft er ook een', 'ik zie hoe laat het is', 'investering in de toekomst', 'zwaar = kwaliteit', 'klanten zien dat je succesvol bent',
    'krijg je respect van', 'tikt', 'kan ik doorgeven aan mijn kinderen (als ik die krijg)', 'glimt'],
};
const CONS = {
  car: ['verbruik (maar wie rekent dat nou)', 'km-stand (is maar een getal)', 'verzekering (zorg voor later)', 'vrouw', 'motorlampje', 'wegenbelasting (eenmalig per maand)'],
  watch: ['prijs (tijdelijk)', 'neef zegt echt maar het is mijn neef', 'waterdicht? weet niet', 'vrouw'],
};
const bullets = (xs) => xs.map((x) => '• ' + x).join('\n');
const PLACES = ['Purmerend', 'Zaandam', 'Almere-Buiten', 'Hoofddorp', 'Lelystad', 'Diemen', 'Spijkenisse', 'Kipkruidenkwartier', 'Oud-Vettenburg'];

// what McWey texts before a link
const LINK_INTRO = [
  ['klant had er eentje voor de deur', 'ik wil die ook', 'voor de uitstraling'],
  ['als account manager moet je representatief zijn', 'dus eigenlijk is dit werk'],
  ['Ruud gaat dit zien op de parkeerplaats', 'en dan gaat hij huilen'],
  ['yo eddy', 'kijk deze even', 'serieus kijk'],
  ['eddy', 'ik ben weer op Kaasplaats', 'niet boos worden'],
  ['deze is het. echt nu', 'deze is HET'],
  ['broer wat vind jij', 'ik twijfel'],
  ['in de pauze aan het scrollen', 'Ruud mag het niet weten', 'kijk dan'],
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
  ['Ruud heeft een Kaaslex', 'ik moet er ook een', 'principe'],
  ['zo\'n ding verliest nooit waarde', 'het is eigenlijk sparen eddy'],
];
// the Kaapra moans
const KAAPRA = [ // he is an account manager at Kaapra (logistics): clients, targets, Ruud, the lease car, Teams
  ['kaapra man', 'weer 3 uur over', 'niemand zegt dankje', 'NIEMAND'],
  ['Ruud wil mijn forecast "realistischer"', 'ik had 1,2 miljoen staan', 'hij zei: maak er 1,4 van', 'dat is toch niet realistischer'],
  ['klant belt om 17:58', 'ALTIJD om 17:58', 'zending staat al 3 dagen in Venlo', 'en dat is mijn schuld blijkbaar'],
  ['QBR met Hendriks Hout vandaag', 'ze willen 12% korting', 'ik mag 2% geven', 'ik heb 7 gezegd', 'niet aan Ruud vertellen'],
  ['ik moet mijn CRM bijwerken', '214 open taken', 'ik heb er 3 afgevinkt', 'en 9 bijgekregen'],
  ['team-uitje van Kaapra', 'we gaan... naar het distributiecentrum', 'om te "voelen wat de klant voelt"', 'ik ben er klaar mee eddy'],
  ['ik ga ontslag nemen', 'morgen', 'of na de jaarbonus', 'als die er komt. komt die nooit'],
  ['nieuwe KPI bij Kaapra', 'klanttevredenheid per account manager', 'ik zit op 6,1', 'Ruud op 9,8. hij heeft geen klanten'],
  ['Ruud zei "wij zijn een familie"', 'mijn familie betaalt me niet zo slecht'],
  ['er is een nieuwe account manager', 'hij is 24 en heet ook Ruud', 'hij heeft mijn grootste klant gekregen', 'het zijn er nu twee eddy'],
  ['ik zit al 4 uur in Teams', 'mijn camera staat uit', 'ik zit eigenlijk op Kaasplaats', 'niemand merkt het'],
  ['klant vroeg of het "even sneller" kon', 'het is een container uit Shanghai', 'eddy het is een BOOT'],
  ['mijn leaseauto is een Opal', 'een OPAL eddy', 'Ruud rijdt Audie', 'daarom kijk ik op Kaasplaats ok'],
  ['vandaag een deal gesloten', 'grootste van het kwartaal', 'Ruud zei "lekker bezig"', 'en ging naar huis', 'ik heb nog 40 mails'],
  ['klantbezoek in Tilburg', '2 uur rijden', 'kop koffie, 15 minuten', '2 uur terug', 'ze hadden ook kunnen mailen'],
  ['salesmeeting om 8:00', 'Ruud heeft een nieuwe slide', '"WIN WIN WIN"', 'dat was de hele slide'],
  ['iemand van marketing noemde mij "de klantenfluisteraar"', 'ik weet niet of dat goed is'],
  ['de klant zegt dat de concurrent goedkoper is', 'de concurrent is Kaapra', 'een andere afdeling van Kaapra', 'ik ben tegen mezelf aan het onderhandelen'],
  ['ik heb een LinkedIn post gemaakt', '"trots op mijn team"', '3 likes', '2 waren Ruud'],
  ['beoordelingsgesprek volgende week', 'Ruud heeft een formulier', 'er staat "verwachtingen" op', 'en daaronder niks'],
  ['eindejaarsdeadline', 'iedereen wil nu alles nog verzenden', 'ik slaap niet', 'ik kijk naar Bentlees'],
  ['klant heeft me "schat" genoemd in een mail', 'ik heb "ok lieverd" teruggestuurd', 'per ongeluk', 'ik wacht op HR'],
  ['mijn target is weer omhoog', '15%', 'mijn salaris 1,8%', 'is dat ook een kpi'],
  ['offerte voor 300 pallets naar Polen', 'ik heb het 6 keer herberekend', 'Ruud heeft er zijn naam op gezet'],
];
// he never comes to Eddy: Eddy has to come to him
const NOTIME = [
  ['ik heb een nieuwe bank', 'kom erop zitten', 'bij mij', 'niet bij jou'],
  ['zondag barbecue bij mij', 'jij neemt het vlees mee', 'en de kruiden', 'en jezelf'],
  ['ik heb Kaapra-gadgets over', 'een powerbank met logo', 'kom hem halen'],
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
  ['krijg ik ooit die promotie', 'nee', 'want Ruud blijft', 'zie je, ik weet het al'],
  ['ga jij ooit naar mij toe komen', 'nee', 'ok dan weet ik dat ook weer'],
  ['ga ik deze klant behouden', 'nee', 'ze zeggen nu al "we gaan het intern bespreken"', 'dat is het einde eddy'],
  ['denk je dat de Porsjee kapot gaat', 'ja', 'dus ik moet hem nu kopen voordat hij kapot is'],
  ['eddy heb je tijd vanavond', 'nee he', 'dacht ik al', 'laat maar'],
  ['ga je deze link weer negeren', 'ja', 'zie je, ik ken je'],
  ['zal ik je bellen', 'je neemt toch niet op', 'ik bel niet'],
  ['denk je dat Ruud me ooit opslag geeft', 'nee', 'precies. ik ook niet', 'dus waarom zou ik het vragen'],
  ['zeg je nu weer dat hij te duur is', 'ja dat zeg je', 'ik wist het', 'daarom vraag ik het jou niet meer', 'wat vind je ervan'],
  ['ben je boos op mij', 'je antwoordt niet dus ja', 'ok'],
  ['zou het mis gaan als ik die Porsjee koop', 'ja waarschijnlijk', 'alles gaat mis bij mij', 'dus ik kan hem net zo goed kopen'],
  ['wedden dat je dit pas morgen leest', 'zie je'],
  ['ik ga solliciteren bij een ander bedrijf', 'ze nemen me toch niet aan', 'dus ik doe het niet', 'zie je, Kaapra voor altijd'],
];
const NIGHT = [
  ['eddy', 'het is 02:40', 'ik heb net een offerte gestuurd', 'naar de verkeerde klant'],
  ['ik droomde dat Ruud mijn leaseauto kwam halen', 'en dat ik blij was'],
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
const SULK = [['ok', 'dat was hard eddy'], ['wauw', 'ik vroeg alleen je mening'], ['jij bent net Ruud'], ['ok meneer de zakenman', 'ik zoek wel iemand anders die meedenkt'], ['...', 'ik koop hem toch']];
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
  // how Eddy answers is up to the player: cheer him on, be sensible, or be blunt
  const answers = (a) => isWatch(a)
    ? ['Mooi ding. Doe het.', 'Is die wel echt? Laat hem eerst checken.', `McWey. Dat is ${Math.max(1, Math.round(a.price / 2600))} maanden Kaapra. Om je pols. Stop.`]
    : ['Mooi ding, man. Ga ervoor.', `${Math.round(a.km / 1000)} duizend km? Die motor is op. Laat staan.`, 'Doe normaal. Dat is gewoon geld verbranden en dat weet je.'];
  const REPLY = {
    car: [
      ['ECHT? ok ok ok ik stuur hem een bericht', 'Zie je, jij snapt het. Vrouw zegt nee, jij zegt ja. Jij wint.', 'Ik wist het. Leven is te kort voor een Opal, Eddy.'],
      ['Km is maar een getal, Eddy. Net als mijn salaris.', 'Een V8 is pas ingereden na 300 duizend. Dat weet iedereen.', 'Ok ok. Maar kijk wel naar die velgen.'],
      ['Geld verbranden? Het is een INVESTERING. Over 20 jaar is dit een klassieker.', 'Jij hebt makkelijk praten met je loods.', 'Wauw. Ok. Ik vroeg je mening, niet je eerlijke mening.'],
    ],
    watch: [
      ['Ja toch?! Ik ga hem bij Kaapra onder mijn mouw dragen. Of erboven. Erboven.', 'Eddy, jij bent de enige die mij begrijpt.', 'Ruud gaat zo jaloers zijn.'],
      ['Checken? Mijn neef zegt dat hij echt is. Mijn neef verkoopt ze.', 'Hij tikt, Eddy. Nep tikt niet. ...Toch?', 'Ok, ik vraag om een foto met een krant erbij.'],
      ['Maanden Kaapra? Zo moet je dat niet rekenen. Reken het in geluk.', 'Jij bent net mijn moeder. Die zei dat ook. Over de vorige.', 'Ok. Maar als ik hem koop mag jij hem niet passen.'],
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
        else if (Math.random() < 0.5) queue([rnd(['ok je hebt gelijk', 'hmm', 'ik zoek verder', 'maar hij is wel mooi'])]);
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
  function burst() {
    const s = S(), r = Math.random(), calm = s.calmUntil > day();
    const h = d.hour ? d.hour() : 12;
    if ((h >= 23 || h < 7) && Math.random() < 0.6) return queue(draw(NIGHT), null, 'night'); // he texts at any hour
    if (r < 0.42) sendLink();
    else if (r < 0.62) queue(draw(PROPHECY), null, 'prophecy');
    else if (r < 0.82 || calm) queue(draw(KAAPRA), null, 'kaapra');
    else queue(draw(NOTIME), null, 'visit');
  }

  // ---------- come over (always to his place) ----------
  function goVisit() {
    const s = S();
    s.visits++; s.calmUntil = day() + 3;
    dialogue([['Eddy Jr.', 'Ok, ik kom naar je toe.'], [MCW_NAME, rnd(['WAT? Echt? Ik zet de PlayStation aan! Neem jij wat te eten mee?', 'Eindelijk! Neem wat mee van de snackbar, ik heb niks in huis.', 'Ok ok. Niet weer afzeggen als je al in de auto zit, he?'])],
      ['Eddy Jr.', rnd(['(two hours on his couch: FIFA, Kaasplaats on the TV, and every Kaapra story twice)', '(two hours: a toertje that starts and ends at his door, past a Porsjee dealer, twice)'])],
      [MCW_NAME, rnd(['Zie je, zo moeilijk is het niet. Volgende keer weer bij mij?', 'Dat was het. Je bent nog steeds de enige die mijn Kaapra-verhalen uithoudt.', 'Volgende keer neem jij de controller mee. Mijn tweede is kapot.'])]], () => {
      if (d.pass) d.pass(2);
      toast('BIJ MCWEY', 'Two hours later. McWey is happy and leaves you alone for a few days.', 3.5);
      laterTexts.push({ t: 25, lines: AFTER_VISIT }); d.save();
    });
  }
  function visitChoice() {
    const s = S();
    choice(MCW_NAME, '<i>McWey wants you to come to his place. He never comes to yours. It takes about two hours.</i>', ['Ok, ik kom naar je toe.', 'Kan niet, ik heb het druk.', 'Kom jij nou eens een keer naar mij.'], (i) => {
      if (i === 0) goVisit();
      else if (i === 1) {
        s.noes++;
        dialogue([['Eddy Jr.', 'Kan niet, ik heb het druk.'], [MCW_NAME, rnd([
          'Druk. Jij bent altijd druk. Met wat eigenlijk? Kruiden? Kruiden lopen niet weg, Eddy.',
          s.noes > 2 ? `Dat is nummer ${s.noes}, Eddy. Ik hou het bij. In een Excel. Op Kaapra's computer.` : 'Ok. Ok. Volgende keer dan. Dat zeg jij altijd: volgende keer.',
          'Razim krijgt wel tijd, hoor ik. Razim! Die praat alleen over shoarma!',
        ])]], () => { laterTexts.push({ t: 30, lines: AFTER_NO.slice(0, 2 + Math.floor(Math.random() * 3)) }); d.save(); });
      } else {
        s.blunt = (s.blunt || 0) + 1;
        dialogue([['Eddy Jr.', 'Kom jij nou eens een keer naar mij.'], [MCW_NAME, rnd(EXCUSE)], ['Eddy Jr.', rnd(['Je bent hier nog nooit geweest, McWey.', 'Elke keer hetzelfde.', 'Ik heb een loods vol stoelen.'])], [MCW_NAME, rnd(['Klopt. En dat blijft zo. Bij mij is het gezelliger.', 'Volgende keer. Echt. Kom jij nu maar.', 'Ik kom wel als jij een PlayStation hebt.'])]],
          () => { laterTexts.push({ t: 30, lines: rnd([['jij kan ook gewoon hier komen hoor'], ['ik heb geen tijd om naar jou te rijden', 'ik werk bij Kaapra'], ['naar jou rijden kost benzine', 'ik spaar voor de Porsjee']]) }); d.save(); });
      }
    }, 1);
  }

  // ---------- his calls ----------
  function talk() {
    const s = S(), lastAd = s.sms.slice().reverse().find((m) => m.ad && !m.ad.seen), r = Math.random();
    const hi = rnd(['Eddy! Je neemt op! Wacht, ik moet even gaan zitten.', 'Yo Eddy. Ik zit in de pauze. Twaalf minuten. Ik heb er nog negen.', 'Eddyyy. Met McWey. Ja, die McWey. De enige.']);
    if (lastAd && r < 0.4) {
      return dialogue([[MCW_NAME, hi], [MCW_NAME, `Heb je die link gezien? Die ${short(lastAd.ad)}? Nee? Ik open hem voor je. Kijk dan.`]], () => openAd(lastAd.ad));
    }
    if (r < 0.65 && s.calmUntil <= day()) {
      return dialogue([[MCW_NAME, hi], [MCW_NAME, rnd(['Wanneer kom je nou eens langs? Echt, ik zie Ruud vaker dan jou. RUUD, Eddy.', 'Ik heb vanavond vrij. Ik heb NOOIT vrij. Kom je?', 'Ik heb pizza besteld. Voor twee. Raad eens wie de tweede is.'])]], () => visitChoice());
    }
    const k = rnd([
      ['Kaapra, Eddy. Kaapra. Ruud heeft mijn drie beste accounts aan de nieuwe Ruud gegeven. Ik heb nu een kringloopwinkel in Emmen.', 'Ze versturen twee pallets per jaar. Met kerst.'],
      ['Ik heb vandaag zeven klanten gebeld. Zeven. Allemaal boos. Weet je waarom? Er staat een vrachtwagen stil bij Duisburg.', 'Ik ben geen vrachtwagen, Eddy. Ik ben een account manager.'],
      ['Ruud wil dat we "eigenaarschap" nemen over onze accounts. Ik heb eigenaarschap. Ik heb ook een Opal als leaseauto.'],
      ['Mijn bonus hangt af van een target dat in maart is verzonnen. Door Ruud. In de kroeg.', 'Op een bierviltje, Eddy. Ik heb het viltje gezien.'],
      ['Ik moest vandaag een klant "ontzorgen". Ik heb hun probleem nu. Ik ben zorgen.'],
      ['Ruud kwam vandaag binnen met een nieuwe Kaaslex. Een NIEUWE, Eddy.', 'Dus ik moet er ook een. Dat snap je toch?'],
    ]);
    dialogue([[MCW_NAME, hi], ...k.map((l) => [MCW_NAME, l])], () => choice(MCW_NAME, '<i>McWey is moaning about Kaapra. Again.</i>', ['Neem gewoon ontslag, man.', 'Ruud klinkt als een probleem.', 'McWey, je zeurt elke dag over hetzelfde.'], (i) => {
      if (i === 2) s.blunt = (s.blunt || 0) + 1;
      const back = [
        ['Ontslag. Ja. Morgen. Of na de vakantiegeld-uitbetaling. Of na de kerstpakketten.', 'Ontslag? Dan ben ik mijn leaseauto kwijt. Ok, dat is een Opal. Maar toch.'],
        ['Ruud IS het probleem. Ruud is alle problemen.', 'Eindelijk iemand die het snapt.'],
        ['...Ok. Wauw. Ik bel je nooit meer. Tot morgen.', 'Ik zeur niet. Ik deel. Dat is verschil.', 'Jij bent net Ruud. Hij zegt dat ook.'],
      ][i];
      dialogue([['Eddy Jr.', ['Neem gewoon ontslag, man.', 'Ruud klinkt als een probleem.', 'McWey, je zeurt elke dag over hetzelfde.'][i]], [MCW_NAME, rnd(back)]], () => { if (i === 2) laterTexts.push({ t: 25, lines: draw(SULK) }); d.save(); });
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
  const R = (t, a, x = {}) => ({ t, a, ...x });
  const REPLIES = {
    kaapra: [
      R('Ruud weer?', [['ALTIJD Ruud'], ['Ruud is mijn hele leven geworden eddy'], ['ja. Ruud. wie anders', 'er zijn er nu twee he']]),
      R('Neem gewoon ontslag.', [['en dan? mijn leaseauto inleveren?', 'ok het is een Opal maar toch'], ['na de bonus', 'beloofd', 'welke bonus eigenlijk'], ['jij hebt makkelijk praten met je eigen loods']]),
      R('👍', [['een duim?', 'ik stort mijn hart uit en jij stuurt een duim'], ['ok 👍'], ['dankjewel voor je steun', 'echt', 'nee echt']]),
      R('Je zeurt elke dag hetzelfde.', [['wauw', 'ok'], ['ik deel', 'dat is wat anders dan zeuren'], ['jij bent net Ruud']], { blunt: true, k: 'sulk' }),
    ],
    visit: [
      R('Ik kom eraan.', null, { go: true }),
      R('Kom jij maar hier.', [['naar jou?', 'haha', 'nee'], ['bij jou ruikt alles naar kipkraud', 'kom jij nou'], ['mijn auto staat net zo mooi geparkeerd']], { blunt: true }),
      R('Kan nu niet.', [['tuurlijk', 'zoals altijd'], ['ok', 'volgende keer dan', 'dat zeg je altijd'], ['ik zet de controller wel terug']], { no: true }),
    ],
    prophecy: [
      R('Ja.', [['zie je'], ['ik wist het', 'ik weet alles'], ['precies wat ik dacht']]),
      R('Nee, juist niet.', [['echt?', '...dat had ik niet verwacht'], ['nu weet ik het niet meer eddy'], ['hm', 'dan heb ik me voor niks druk gemaakt', 'ik maak me wel ergens anders druk over']]),
      R('Waarom vraag je het als je het antwoord al weet?', [['omdat jij nooit antwoordt', 'dus doe ik het zelf'], ['dat heet communicatie eddy', 'staat in mijn Kaapra-training']], { blunt: true }),
    ],
    night: [
      R('Ga slapen, McWey.', [['kan niet', 'ben te wakker van die Bentlee'], ['jij bent toch ook wakker'], ['ok', 'welterusten', 'nog 1 vraagje']]),
      R('Ik ben ook wakker.', [['EDDY', 'kom langs dan', 'grapje. of niet'], ['zie je, wij zijn hetzelfde'], ['wat doe jij wakker', 'kruiden tellen?']]),
      R('(op gelezen laten)', [['gelezen om {at}', 'en niks?'], ['ik zie dat je het gelezen hebt'], ['blauwe vinkjes eddy', 'ik zie ze']], { read: true }),
    ],
    sulk: [
      R('Sorry man, was niet zo bedoeld.', [['ok', 'het is goed'], ['koop je dan wel die Kaaslex voor me'], ['excuses aanvaard', 'deze keer']], { sorry: true }),
      R('Kom op, je weet dat ik gelijk heb.', [['ja', 'daarom doet het pijn'], ['nee', 'ja', 'misschien']], { blunt: true }),
      R('😂', [['lach maar'], ['blij dat iemand het grappig vindt']]),
    ],
    chat: [
      R('Alles goed?', [['nee', 'Kaapra'], ['ja', 'nee', 'weet niet'], ['ja hoor', 'ik ben op Kaasplaats dus ja']]),
      R('Hoe is het bij Kaapra?', [['vraag het niet'], ['Ruud heeft een nieuwe slide', 'er staat alleen "FOCUS" op'], ['klant belde om 17:58', 'zoals elke dag']], { k: 'kaapra' }),
      R('👍', [['👍'], ['een duim. mooi.']]),
    ],
  };
  let nudge = 0;
  const NUDGE = [['?'], ['??'], ['eddy?'], ['laat maar', 'ik weet al wat je gaat zeggen'], ['gelezen en niks terug', 'typisch'], ['hallo', 'ben je dood', 'stuur een duimpje']];
  function canReply() { const s = S(), last = s.sms[s.sms.length - 1]; return !!(last && !last.me && !s.replied && !q.length); }
  function reply(o) {
    const s = S(), at = d.clock ? d.clock() : '';
    s.replied = true; nudge = 0;
    if (o.blunt) s.blunt = (s.blunt || 0) + 1;
    if (o.no) s.noes = (s.noes || 0) + 1;
    if (o.go) { const ph = d.phone(); if (ph) ph.close(); meSay('Ik kom eraan.'); return goVisit(); }
    if (!o.read) meSay(o.t);
    laterTexts.push({ t: 2.5 + Math.random() * 4, lines: rnd(o.a).map((l) => l.replace('{at}', at)), k: o.k || 'chat' });
    d.save();
    const ph = d.phone(); if (ph && ph.openAt) ph.openAt(['contacts', 'mcwey', 'mcweySms']);
  }
  function replyItem(ctx) {
    const s = S();
    if (!canReply()) return [];
    if (s.topic === 'link') { const a = s.sms.slice().reverse().find((m) => m.ad); if (a && !a.ad.seen) return [{ l: '[ Antwoorden ]', act: () => { ctx.close(); openAd(a.ad); } }]; }
    return [{ l: '[ Antwoorden ]', go: 'mcweyReply' }];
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
      ], foot: s.car ? `Rijdt in: ${s.car.split(' ').slice(0, 2).join(' ')} (start niet)` : s.watch ? `Draagt: ${s.watch.split(' ').slice(0, 2).join(' ')}` : 'Accountmanager, Kaapra. Helaas.' };
    },
    mcweyReply: () => {
      const s = S(), opts = REPLIES[s.topic] || REPLIES.chat;
      return { t: 'Antwoord aan McWey', items: opts.map((o) => ({ l: o.t, act: () => reply(o) })), foot: 'Kies een antwoord' };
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
