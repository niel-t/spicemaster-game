// McWey: Eddy's mate who only exists on the Shmokia (2026-11-29, Tristan's real-life friend; no 3D model, only his face).
// - He sends Kaasplaats links to second-hand cars and wants Eddy's opinion. Click the text (or open it under McWey in
//   the Shmokia) and the ad opens with three answers. Whatever Eddy says, McWey never actually buys the car. Almost never.
// - He moans about his job at Kaapra: the planning, his manager Ruud, the scanner, the night shift, the coffee machine.
// - He nags that Eddy never has time: no meeting up, no toertje in his car. Say yes to a toertje and an hour and a half
//   goes by (klok.pass) and he leaves Eddy alone for a couple of days. Say no and he texts about it. A lot.
// Texts and calls wait while Eddy is in a fight, a menu or a conversation (phone.js ring() queues the call, the SMS card
// waits here) and never cover Razim's or Blokaas's texts. At most one McWey call a market day, two text bursts.
// Portrait: ./assets/face_mcwey.jpg once Tristan's photo is in; until then the phone shows initials.

const IMG = './assets/face_mcwey.jpg';
export const MCW_NAME = 'McWey (telefoon)';
export const MCW_IMG = IMG;

const CARS = [ // brand puns, base price in Wilders, a year range, and what the seller writes
  { m: 'Opal Astra 1.6 stationwagen', p: 1450, y: [2004, 2009], c: '#9aa4ad' },
  { m: 'Volkswaren Golf IV TDI', p: 2250, y: [2001, 2005], c: '#1f3c78' },
  { m: 'Peugot 206 cabrio', p: 1150, y: [2002, 2006], c: '#c8352e' },
  { m: 'BMV 320d Touring', p: 3950, y: [2007, 2011], c: '#222428' },
  { m: 'Toyoda Corolla Verso', p: 2650, y: [2005, 2009], c: '#c9c3b2' },
  { m: 'Mercedez C200 Kompressor', p: 4450, y: [2003, 2008], c: '#3c3f44' },
  { m: 'Citroën Kaaxo VTS', p: 850, y: [1999, 2003], c: '#e9d13a' },
  { m: 'Volvlo V70 D5', p: 3150, y: [2004, 2008], c: '#4a5a3b' },
  { m: 'Audie A4 Avant S-line', p: 4950, y: [2008, 2012], c: '#e8e8ea' },
  { m: 'Fjat Multipla', p: 650, y: [2000, 2004], c: '#6aa36a' },
  { m: 'Seet Leon Cupra', p: 3650, y: [2006, 2010], c: '#d26a1e' },
  { m: 'Hondaa Civic Type R', p: 6950, y: [2007, 2011], c: '#f2f2f2' },
];
const BLURBS = [
  'APK tot gisteren.', 'Rijdt als een zonnetje. Start soms.', 'Geen proefritten, geen vragen.', 'Ruilen tegen kipkruiden mogelijk.',
  'Kleine deuk, grote motor.', 'Altijd binnen gestaan (in een schuur zonder dak).', 'Lampje brandt, maar dat is gezellig.',
  'Verkoop wegens emigratie naar Almere.', 'Bieden vanaf W 50. Serieuze bieders. Of niet.', 'Rookvrij sinds vorige week.',
  'Nieuwe banden (2 van de 4).', 'Van een oud vrouwtje. Ik ben het oude vrouwtje.', 'Eerste eigenaar was een koerier, dus gewend aan stress.',
  'Distributieriem net vervangen, denk ik.', 'Ruikt een beetje naar shoarma, prijs is ernaar.',
];
const PLACES = ['Purmerend', 'Zaandam', 'Almere-Buiten', 'Hoofddorp', 'Lelystad', 'Diemen', 'Spijkenisse', 'Kipkruidenkwartier', 'Oud-Vettenburg'];

// what McWey texts before a link
const LINK_INTRO = [
  ['yo eddy', 'kijk deze even', 'serieus kijk'],
  ['eddy', 'ik ben weer op Kaasplaats', 'niet boos worden'],
  ['deze is het. echt nu', 'deze is HET'],
  ['broer wat vind jij', 'ik twijfel'],
  ['in de pauze aan het scrollen', 'Ruud mag het niet weten', 'kijk dan'],
  ['eddy ik heb een probleem', 'het probleem is deze auto', 'ik wil hem'],
  ['vrouw zegt nee', 'jij zegt?'],
];
// the Kaapra moans
const KAAPRA = [
  ['kaapra man', 'weer 3 uur over', 'niemand zegt dankje', 'NIEMAND'],
  ['Ruud heeft de planning weer gedaan', 'ik sta zaterdag én zondag', 'ik heb hem gevraagd waarom', 'hij zei "omdat het kan"'],
  ['scanner doet het weer niet', 'ik scan nu met mijn hoofd', 'pakket 4000 van de dag'],
  ['koffieautomaat bij Kaapra is kapot', 'al 3 weken', 'ze hebben er een bordje op geplakt', '"tijdelijk"'],
  ['nachtdienst weer', 'mijn lichaam weet niet meer wat dag is', 'mijn lichaam weet niet meer wat ik ben'],
  ['team-uitje van Kaapra', 'we gaan... naar het magazijn', 'om te "verbinden"', 'ik ben er klaar mee eddy'],
  ['ik ga ontslag nemen', 'morgen', 'of overmorgen', 'na mijn vakantiegeld'],
  ['ze hebben een nieuwe KPI bij Kaapra', 'glimlachen per uur', 'ik zit op 0,4'],
  ['Ruud zei "wij zijn een familie"', 'mijn familie betaalt me niet zo slecht'],
  ['er werkt een nieuwe bij Kaapra', 'hij is 19 en heet ook Ruud', 'het zijn er nu twee eddy'],
];
// he never sees Eddy
const NOTIME = [
  ['wanneer zien we elkaar nou', 'jij hebt nooit tijd', 'nooit'],
  ['zin in een toertje vanavond?', 'ik rij', 'jij hoeft niks', 'alleen zitten'],
  ['eddy ik heb je in 3 weken niet gezien', 'ben je dood', 'als je dood bent stuur een duimpje'],
  ['ik reed langs je loods', 'jij was druk', 'jij bent altijd druk', 'met wat eigenlijk'],
  ['vroeger reden we elke avond rondjes', 'met de ramen open', 'nu ben je een zakenman', 'ik mis je man'],
  ['ik heb de route al', 'IJdijk, Zeedijk, McDrive', 'jij hoeft alleen ja te zeggen', 'ja?'],
  ['Razim zegt dat hij je wél ziet', 'is dat waar', 'kies je Razim boven mij'],
];
const AFTER_NO = ['ok', 'tuurlijk', 'volgende keer dan', 'dat zeg je altijd'];
const MISSED = ['jij neemt ook nooit op', 'ik zie je wel online', 'Shmokia heeft geen online. toch zie ik het'];
const AFTER_TOUR = ['dat was mooi man', 'net als vroeger', 'volgende week weer?', 'grapje. of niet'];

const rnd = (a) => a[Math.floor(Math.random() * a.length)];
const fmtW = (n) => 'W ' + Math.round(n).toLocaleString('nl-NL');

// a little side-view hatchback in the car's colour, for the Kaasplaats ad
function carSvg(col, w = 150) {
  return `<svg viewBox="0 0 150 64" width="${w}" height="${Math.round(w * 64 / 150)}" style="display:block"><rect x="0" y="54" width="150" height="10" fill="#cfd6c2"/>`
    + `<path d="M8 46 L12 34 Q16 28 30 27 L48 26 L64 12 Q68 9 76 9 L104 9 Q112 9 118 16 L128 27 Q140 29 142 36 L143 46 Z" fill="${col}" stroke="#1c1c1c" stroke-width="2"/>`
    + '<path d="M54 26 L67 14 Q69 12 74 12 L88 12 L88 26 Z M92 12 L103 12 Q109 12 113 17 L121 26 L92 26 Z" fill="#a9c7d8" stroke="#1c1c1c" stroke-width="1.5"/>'
    + '<rect x="93" y="30" width="9" height="2.5" rx="1" fill="#1c1c1c"/><rect x="64" y="30" width="9" height="2.5" rx="1" fill="#1c1c1c"/><rect x="136" y="35" width="6" height="4" fill="#ffe27a"/><rect x="9" y="36" width="5" height="4" fill="#d43a2a"/>'
    + '<circle cx="36" cy="48" r="9" fill="#1c1c1c"/><circle cx="36" cy="48" r="4" fill="#9aa"/><circle cx="116" cy="48" r="9" fill="#1c1c1c"/><circle cx="116" cy="48" r="4" fill="#9aa"/></svg>';
}

export function initMcwey(d) {
  const { state, econ, dialogue, choice, toast, beep, busy, met } = d;
  const S = () => {
    const e = econ.ensure();
    if (!e.mcw) e.mcw = { sms: [], unread: 0, ads: 0, bought: 0, tours: 0, noes: 0, calmUntil: 0, day: -1, bursts: 0, called: -1 };
    return e.mcw;
  };
  const day = () => econ.ensure().day;
  const unlocked = () => met('shooki') && day() >= 2 && !(state.tut && !state.tut.done);

  // the portrait: used once the file exists, initials until then
  let hasImg = false;
  { const im = new Image(); im.onload = () => { hasImg = true; avatar(); }; im.src = IMG; }

  // ---------- a car ad on Kaasplaats ----------
  function newAd() {
    const c = rnd(CARS), yr = c.y[0] + Math.floor(Math.random() * (c.y[1] - c.y[0] + 1));
    const km = Math.round((140 + Math.random() * 260) * (2026 - yr) / 18) * 1000 + Math.floor(Math.random() * 999);
    const price = Math.round(c.p * (0.75 + Math.random() * 0.5) / 50) * 50;
    return { m: c.m, c: c.c, yr, km, price, b: rnd(BLURBS), at: rnd(PLACES), id: 100000 + Math.floor(Math.random() * 899999), seen: false };
  }
  const adHtml = (a) => '<div style="margin:6px 0 4px;max-width:420px;border:2px solid #2f4f9e;border-radius:8px;overflow:hidden;background:#fffbe8;color:#222;font:400 13px Arial,sans-serif">'
    + '<div style="background:#f2c14e;color:#2f4f9e;font:900 14px Arial;padding:3px 8px;letter-spacing:.5px">KAASPLAATS<span style="font-weight:400;font-size:11px;color:#5a4a1a"> · Auto\'s · advertentie ' + a.id + '</span></div>'
    + '<div style="display:flex;gap:10px;align-items:center;padding:6px 8px;flex-wrap:wrap">' + carSvg(a.c, 130)
    + `<div style="flex:1;min-width:150px"><b style="font-size:14px;color:#2f4f9e">${a.m}</b><br><b style="font-size:16px;color:#b8360f">${fmtW(a.price)}</b> <small>vraagprijs</small><br>`
    + `<small>${a.yr} · ${a.km.toLocaleString('nl-NL')} km · ${a.at}</small><br><i style="font-size:12px">"${a.b}"</i></div></div></div>`;

  const ANSWERS = ['Kopen, man. Nu meteen.', 'Dat is een oplichter, McWey.', 'Veel te veel km. Laat staan.'];
  const REPLY = [
    ['ECHT? ok ok ok ik stuur hem een bericht', 'Ik ga bellen! Nee, appen. Nee, bellen. Ik app.', 'Zie je, jij snapt het. Vrouw zegt nee, jij zegt ja. Jij wint.'],
    ['Oplichter? Hij heeft een profielfoto met een hond erop. Oplichters hebben geen hond.', 'Hoe zie je dat nou weer? ...Hij vraagt wel om een voorschot in cadeaukaarten. Hmm.', 'Jij vertrouwt ook niemand. Daarom heb jij een loods en ik een Kaapra-pasje.'],
    ['Km is maar een getal, Eddy. Net als mijn salaris.', 'Ok, ok. Maar kijk wel naar die velgen.', 'Dat zei Ruud ook over mij. "Te veel km." Op mijn functioneringsgesprek.'],
  ];
  const FOLLOW = [ // later that day, what happened after "kopen"
    ['update', 'verkoper reageert niet meer', 'hij heeft me geblokkeerd', 'ik had alleen "laatste prijs?" gevraagd. 9 keer'],
    ['update', 'iemand anders was sneller', 'ZIE JE', 'jij antwoordt te laat eddy'],
    ['update', 'ik heb hem gezien', 'de "kleine deuk" is de hele zijkant'],
    ['update', 'hij wilde W 50 aanbetaling via een link', 'ik heb niet geklikt', '...twee keer niet geklikt'],
    ['update', 'vrouw heeft hem gezien', 'nee dus'],
  ];
  function openAd(a, after) {
    const s = S(); a.seen = true; s.ads++;
    card.style.display = 'none'; show = 0; held = 0; cardAd = null;
    choice(MCW_NAME, `<i>McWey wants your opinion on this:</i>${adHtml(a)}`, ANSWERS, (i) => {
      const buys = i === 0 && s.ads >= 5 && !s.bought && Math.random() < 0.5;
      dialogue([['Eddy Jr.', ANSWERS[i]], [MCW_NAME, rnd(REPLY[i])], ...(buys ? [[MCW_NAME, 'Weet je wat. Ik doe het. IK DOE HET. Ik koop hem.']] : [])], () => {
        if (buys) { s.bought++; s.car = a.m; queue(['IK HEB HEM', `${a.m.split(' ').slice(0, 2).join(' ')}!!`, 'hij start niet', 'maar hij is van mij eddy']); }
        else if (i === 0) laterTexts.push({ t: 50 + Math.random() * 60, lines: rnd(FOLLOW) });
        else if (Math.random() < 0.5) queue([rnd(['ok je hebt gelijk', 'hmm', 'ik zoek verder', 'maar hij is wel mooi'])]);
        d.save(); if (after) after();
      });
    }, 2);
  }

  // ---------- his texts: a card like Razim's, his inbox in the Shmokia ----------
  const card = document.createElement('div');
  card.id = 'mcwsms';
  card.style.cssText = 'position:fixed;right:18px;bottom:180px;display:none;align-items:center;gap:10px;max-width:290px;padding:8px 12px 8px 8px;background:rgba(14,22,40,.95);border:2px solid #6f9be0;border-radius:12px;color:#e8eef8;font:400 14px Rubik,Arial,sans-serif;z-index:30;box-shadow:0 0 14px rgba(111,155,224,.4);cursor:pointer';
  card.innerHTML = '<div class="mw-av" style="width:40px;height:50px;flex:none;border:2px solid #9fc0f0;border-radius:6px;background:#2f4f9e;color:#fff;font:900 16px Rubik,Arial;display:flex;align-items:center;justify-content:center;overflow:hidden">MW</div>'
    + '<div><b style="display:block;color:#9fc0f0;font-weight:700;font-size:12px;letter-spacing:1px">SMS · MCWEY <span class="mw-n"></span></b><span class="mw-t"></span><small class="mw-l" style="display:none;color:#f2c14e;font-size:11px;margin-top:2px">tik om de advertentie te openen</small></div>';
  document.body.appendChild(card);
  function avatar() { const av = card.querySelector('.mw-av'); if (hasImg) av.innerHTML = `<img src="${IMG}" alt="McWey" style="width:100%;height:100%;object-fit:cover">`; }
  let q = [], gap = 0, show = 0, held = 0, cardAd = null, wait = 60 + Math.random() * 90, callWait = 150 + Math.random() * 200;
  const laterTexts = [];
  function queue(lines, ad) { for (const t of lines) q.push({ t }); if (ad) q.push({ t: `kaasplaats.kl/a/${ad.id}`, ad }); }
  function pop() {
    const m = q.shift(), s = S();
    s.sms.push({ t: m.t, d: day(), ad: m.ad || null }); if (s.sms.length > 40) s.sms.splice(0, s.sms.length - 40);
    s.unread++;
    cardAd = m.ad || null;
    card.querySelector('.mw-t').textContent = m.ad ? `🔗 ${m.ad.m} · ${fmtW(m.ad.price)}` : m.t;
    card.querySelector('.mw-l').style.display = m.ad ? 'block' : 'none';
    card.querySelector('.mw-n').textContent = s.unread > 1 ? `(${s.unread})` : '';
    card.style.display = 'flex'; show = m.ad ? 6 : 3.2; gap = 1.3 + Math.random() * 1.5;
    beep(1568, 0.06, 'square', 0.03); setTimeout(() => beep(2093, 0.08, 'square', 0.03), 110);
    if (d.tip) d.tip('mcwey');
  }
  card.addEventListener('pointerdown', (ev) => ev.stopPropagation());
  card.addEventListener('click', (ev) => {
    ev.stopPropagation(); card.style.display = 'none'; show = 0;
    if (cardAd && !busy()) { const c = cardAd, a = S().sms.find((m) => m.ad && m.ad.id === c.id); cardAd = null; openAd(a ? a.ad : c); }
  });
  const othersShowing = () => ['razsms', 'blksms'].some((id) => { const e = document.getElementById(id); return e && e.style.display !== 'none' && e.style.display !== ''; });

  function burst() {
    const s = S(), r = Math.random(), calm = s.calmUntil > day();
    if (r < 0.45) { const a = newAd(); queue(rnd(LINK_INTRO), a); }
    else if (r < 0.75 || calm) queue(rnd(KAAPRA));
    else queue(rnd(NOTIME));
  }

  // ---------- his calls ----------
  function tourChoice(lead) {
    const s = S();
    choice(MCW_NAME, '<i>McWey wants to go for a toertje in his car. It takes about an hour and a half.</i>', ['Ja man, kom me halen.', 'Kan niet, ik heb het druk.'], (i) => {
      if (i === 0) {
        s.tours++; s.calmUntil = day() + 3;
        dialogue([['Eddy Jr.', 'Ja man, kom me halen.'], [MCW_NAME, rnd(['WAT? Echt? Ik sta er over tien minuten! Vijf! Ik sta er al!', 'Eindelijk! Ik heb de playlist van vroeger nog. Hele cd. Ja, een cd.', 'Ok ok, ik kom. Niet weer afzeggen als ik voor de deur sta, he?'])],
          ['Eddy Jr.', '(an hour and a half of IJdijk, Zeedijk, a McDrive and Kaapra stories)'],
          [MCW_NAME, rnd(['Zie je, zo moeilijk is het niet. Even lucht. Even geen Ruud.', 'Dat was het. Je bent nog steeds de enige die mijn Kaapra-verhalen uithoudt.', 'Zelfde tijd volgende week? Grapje. ...Of niet.'])]], () => {
          if (d.pass) d.pass(1.5);
          toast('TOERTJE MET MCWEY', 'An hour and a half later. McWey is happy and leaves you alone for a few days.', 3.5);
          laterTexts.push({ t: 25, lines: AFTER_TOUR }); d.save();
        });
      } else {
        s.noes++;
        dialogue([['Eddy Jr.', 'Kan niet, ik heb het druk.'], [MCW_NAME, rnd([
          'Druk. Jij bent altijd druk. Met wat eigenlijk? Kruiden? Kruiden lopen niet weg, Eddy.',
          s.noes > 2 ? `Dat is nummer ${s.noes}, Eddy. Ik hou het bij. In een Excel. Op Kaapra's computer.` : 'Ok. Ok. Volgende keer dan. Dat zeg jij altijd: volgende keer.',
          'Razim krijgt wel tijd, hoor ik. Razim! Die praat alleen over shoarma!',
        ])]], () => { laterTexts.push({ t: 30, lines: AFTER_NO.slice(0, 2 + Math.floor(Math.random() * 3)) }); d.save(); });
      }
    }, 1);
  }
  function talk() {
    const s = S(), lastAd = s.sms.slice().reverse().find((m) => m.ad && !m.ad.seen), r = Math.random();
    const hi = rnd(['Eddy! Je neemt op! Wacht, ik moet even gaan zitten.', 'Yo Eddy. Ik zit in de pauze. Twaalf minuten. Ik heb er nog negen.', 'Eddyyy. Met McWey. Ja, die McWey. De enige.']);
    if (lastAd && r < 0.4) {
      return dialogue([[MCW_NAME, hi], [MCW_NAME, `Heb je die link gezien? Die ${lastAd.ad.m}? Nee? Ik open hem voor je. Kijk dan.`]], () => openAd(lastAd.ad));
    }
    if (r < 0.7 && s.calmUntil <= day()) {
      return dialogue([[MCW_NAME, hi], [MCW_NAME, rnd(['Wanneer zien we elkaar nou eens? Echt, ik zie mijn Kaapra-scanner vaker dan jou.', 'Ik heb vanavond vrij. Ik heb NOOIT vrij. Toertje?', 'Ik heb de auto net gewassen. Voor jou. Nou ja, voor mij. Maar jij mag erin.'])]], () => tourChoice());
    }
    const k = rnd([
      ['Kaapra, Eddy. Kaapra. Ruud heeft me op de retourafdeling gezet. Weet je wat retouren zijn? Dingen die niemand wil. Net als ik daar.', 'En weet je wat het ergste is? Ik ben er goed in.'],
      ['Ik heb vandaag 2.000 pakketten gescand. Twee duizend. Weet je hoeveel daarvan van mij waren? Nul.', 'Ik bestel nooit iets. Ik weet hoe ze behandeld worden.'],
      ['De nieuwe koffieautomaat bij Kaapra werkt alleen met de app. De app werkt alleen op het wifi. Er is geen wifi.', 'Dus ik drink nu kraanwater uit een pakketdoosje.'],
      ['Ruud wil dat we "eigenaarschap" nemen. Van wat? Ik heb niks. Ik heb een hesje.'],
    ]);
    dialogue([[MCW_NAME, hi], ...k.map((l) => [MCW_NAME, l]), ['Eddy Jr.', rnd(['Neem gewoon ontslag, man.', 'Kom bij mij werken dan.', 'Ruud klinkt als een probleem.'])],
      [MCW_NAME, rnd(['Ontslag. Ja. Morgen. Of na de vakantiegeld-uitbetaling. Of na de kerstpakketten.', 'Bij jou? Tussen die Naknikim? Eddy, ik kan niet eens roeren in mijn thee.', 'Ruud IS het probleem. Ruud is alle problemen.']),
      ]], () => d.save());
  }
  const missed = () => { toast('GEMISTE OPROEP', 'McWey. He\'ll text. Several times.', 2.4); queue(MISSED); };

  // ---------- Shmokia contact ----------
  const extraContacts = () => (unlocked() || S().sms.length ? [{ l: 'McWey', r: S().unread ? `${S().unread} sms` : '', go: 'mcwey' }] : []);
  const screens = (ctx) => ({
    mcwey: () => {
      const s = S();
      return { t: 'McWey', items: [
        { l: 'Berichten', r: `${s.sms.length}`, go: 'mcweySms' },
        { l: 'Bellen', act: () => { ctx.close(); talk(); } },
        { l: 'Toertje?', act: () => { ctx.close(); dialogue([['Eddy Jr.', 'McWey. Toertje vandaag?'], [MCW_NAME, rnd(['WIE IS DIT. Eddy?! Jij belt MIJ voor een toertje? Ik moet even zitten.', 'Is dit een grap? Is Razim bij je? Ok, ok, serieus?'])]], () => tourChoice()); } },
        { l: 'Kaasplaats', act: () => { const a = s.sms.slice().reverse().find((m) => m.ad); if (!a) return ctx.say('"Nog niks gestuurd? Wacht maar." - McWey'); ctx.close(); openAd(a.ad); } },
      ], foot: s.car ? `Rijdt in: ${s.car.split(' ').slice(0, 2).join(' ')} (start niet)` : 'Werkt bij Kaapra. Helaas.' };
    },
    mcweySms: () => {
      const s = S(); s.unread = 0;
      const list = s.sms.slice().reverse();
      return { t: 'McWey > Berichten', items: list.length ? list.map((m) => m.ad
        ? { l: `🔗${m.ad.m}`, r: m.ad.seen ? '' : '!', act: () => { ctx.close(); openAd(m.ad); } }
        : { l: m.t.slice(0, 22) + (m.t.length > 22 ? '…' : ''), act: () => ctx.say(`dag ${m.d}: "${m.t}"`) }) : [{ l: '(nog niks)' }], foot: 'Links openen met Kies.' };
    },
  });

  // ---------- the clock ----------
  function update(dt) {
    if (show > 0 && (show -= dt) <= 0) card.style.display = 'none';
    if (busy()) { if (card.style.display !== 'none') { card.style.display = 'none'; held = Math.max(show, 3); } show = 0; return; }
    if (held > 0) { show = held; held = 0; card.style.display = 'flex'; }
    for (let i = laterTexts.length - 1; i >= 0; i--) if ((laterTexts[i].t -= dt) <= 0) { queue(laterTexts[i].lines); laterTexts.splice(i, 1); }
    const ph = d.phone(), phBusy = !ph || ph.isOpen || ph.ringing;
    if (q.length) { if (!phBusy && !othersShowing() && (gap -= dt) <= 0) pop(); return; }
    if (state.step !== 'free' || !unlocked()) return;
    const s = S();
    if (s.day !== day()) { s.day = day(); s.bursts = 0; }
    if (s.bursts < 2 && (wait -= dt) <= 0) { wait = 150 + Math.random() * 180; s.bursts++; burst(); gap = 0; }
    if (s.called !== day() && !phBusy && (callWait -= dt) <= 0) {
      callWait = 200 + Math.random() * 200; s.called = day();
      if (Math.random() < 0.45) ph.ringWith('mcwey', { name: 'McWey', img: hasImg ? IMG : null, talk, missed });
    }
  }
  return { update, extraContacts, screens, talk, openAd: (a) => openAd(a || newAd()), text: (lines) => queue(lines), link: () => queue(rnd(LINK_INTRO), newAd()), burst, state: S, card };
}
