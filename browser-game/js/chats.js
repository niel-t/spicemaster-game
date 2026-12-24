// WhatsKaas chats for the rest of Eddy's contacts (2026-11-29, Tristan: "apply the same to Razim, Hakan, the car sales
// guy, Freddy Sr and Shooki"). The McWey treatment, shared: each contact texts now and then in their own voice (a
// WhatsKaas pop-up, bubbles under each other, the in-game time), keeps a chat on the Shmokia (phone.js renderChat), and
// the chat ends with [ Antwoorden ] while their last text is unanswered: three or four replies that fit the topic.
// Eddy's pick lands as his bubble, they answer a few seconds later, live in the open chat. Leave them waiting and some
// send "?". Some replies do something: Hakan's "Shooki brengt morgen" books a kipkraud order like the phone call does.
//   · Hakan (Hakan Et & Döner): kipkraud, family, döner, football. Tamam abi.
//   · Shooki: "bro", nothing, phones, Tante Gerda.
//   · Pa (Freddy Sr.): types in CAPITALS and in Hebrew, signs his texts PA or אבא, Costa del Kaas, advice from 1987.
//   · Tryshtahn (Tryshtahn Auto): deals, the "immigrant rate", cars he is "looking for".
//   · Razim: his shoarma spam stays in phone.js; this adds his chat replies (his answers go through his own SMS queue).
// McWey and Razim spam (their own modules); these four text rarely: about once in three or four days each.
// Texts wait while Eddy is busy and never show on top of another WhatsKaas pop-up. State: econ.ensure().chats[id].

const rnd = (a) => a[Math.floor(Math.random() * a.length)];
const R = (t, a, x = {}) => ({ t, a, ...x });

const CONTACTS = {
  hakan: {
    name: 'Hakan', ini: 'HK', img: './assets/face_hakan.jpg', p: 0.3, unlock: (c) => c.met('shooki'),
    topics: {
      order: {
        texts: [['Eddy abi allesch goed?', 'kipkraud is bijna op', 'vandaag nodig abi'], ['abi', 'die kipkraud', 'mijn döner huilt'], ['selam abi', 'klanten vragen naar jouw kipkraud', 'heb je?'], ['Eddy!!', 'kipkraud', 'vandaag', 'tamam?']],
        replies: [
          R('Ik ben niet in Nederland, Shooki brengt morgen.', [['tamam abi!! selam aan Shooki'], ['weer niet in Nederland?', 'jij bent meer op vakantie dan mijn oom', 'tamam, morgen'], ['ok abi, zeg Shooki: niet weer 2 uur thee drinken']], { order: true }),
          R('Hoeveel kilo?', [['8 kilo abi', 'of 10', 'doe 10'], ['zoveel als je hebt abi', 'nee grapje. 6 kilo']], { order: true }),
          R('Deze week lukt niet, abi.', [['yok? ah abi...', 'tamam, volgende keer'], ['dan maak ik vandaag patat', 'tamam']]),
        ],
      },
      family: {
        texts: [['abi mijn neef gaat trouwen', '800 gasten', 'jij bent ook uitgenodigd', 'neem kipkraud mee'], ['mijn moeder vraagt of jij al getrouwd bent', 'ik zei nee', 'ze heeft een nicht'], ['abi mijn zoon is geslaagd', 'ik geef iedereen gratis döner vandaag', 'ook jou', 'kom']],
        replies: [
          R('Gefeliciteerd abi!', [['sagol abi!!', 'kom langs, döner van het huis'], ['tesekkürler abi', 'jij bent familie']]),
          R('Ik kom zeker.', [['TAMAM', 'ik zet je naast mijn oom', 'hij praat veel, sorry']]),
          R('Ik ben niet in Nederland.', [['abi...', 'altijd niet in Nederland', 'ik zie je busje voor mijn zaak staan']]),
        ],
      },
      football: {
        texts: [['abi heb je de wedstrijd gezien', 'scheidsrechter was blind', 'BLIND'], ['abi vanavond wedstrijd', 'kom kijken in de zaak', 'groot scherm, döner, thee']],
        replies: [
          R('Schandalig, abi.', [['ja abi!', 'jij snapt het'], ['ik heb de hele zaak verteld wat ik ervan vind', 'de klanten zijn weg']]),
          R('Ik kijk geen voetbal.', [['abi...', 'hoe leef jij'], ['geen voetbal, geen vrouw, alleen kipkraud', 'tamam, ook goed']], { blunt: true }),
          R('Ik kom kijken.', [['TAMAM', 'ik hou een stoel vrij', 'en een döner']]),
        ],
      },
    },
  },
  shooki: {
    name: 'Shooki', ini: 'SH', img: './assets/face_shooki.jpg', p: 0.3, unlock: (c) => c.met('shooki'),
    topics: {
      nothing: {
        texts: [['bro'], ['bro', 'you there'], ['bro', 'nothing', 'just checking'], ['bro i am bored', 'entertain me']],
        replies: [
          R('Wat is er, Shooki?', [['nothing bro'], ['nothing', 'that is why i texted'], ['i forgot bro', 'it will come back']]),
          R('Bro.', [['bro.'], ['BRO'], ['finally someone gets me']]),
          R('Ik ben aan het werk.', [['ok bro', 'me too', 'kind of'], ['work is overrated bro']]),
        ],
      },
      phones: {
        texts: [['bro my phone died', 'this is my other phone'], ['bro i sold 4 ringtones today', 'ringtones are BACK'], ['bro new number', 'save it', 'actually dont']],
        replies: [
          R('Hoeveel telefoons heb je?', [['3 bro', 'officially'], ['how many do YOU have', 'thats suspicious bro']]),
          R('Aan wie verkoop je ringtones?', [['Tante Gerda bro'], ['Tante Gerda and her friends', 'it is a market bro']]),
          R('👍', [['👍 bro']]),
        ],
      },
      gerda: {
        texts: [['bro Tante Gerda asks if you eat'], ['bro Tante Gerda made soup', 'for you', 'i ate it'], ['bro Tante Gerda says come sunday', 'bring kipkraud']],
        replies: [
          R('Zeg dat ik eet.', [['ok bro i told her', 'she does not believe it'], ['she says eat more bro', 'i am only the messenger']]),
          R('Ik kom zondag.', [['bro she is crying', 'happy crying']]),
          R('Nee, druk.', [['bro you tell her', 'i am not telling her', 'she has a slipper']], { blunt: true }),
        ],
      },
      deal: {
        texts: [['bro i have a guy', 'he wants spice', 'no questions'], ['bro deal on your Klusbord', 'check it'], ['bro a Lampas guy waved at me', 'friendly wave or fist', 'hard to say']],
        replies: [
          R('Wie is die gast?', [['a guy bro'], ['he has a cousin bro', 'the cousin is fine']]),
          R('Goed werk, Shooki.', [['thanks bro', 'i try'], ['bro you never say that', 'i am emotional']]),
          R('Doe rustig, Shooki.', [['i am always rustig bro'], ['ok bro', 'rustig', 'like a turtle']]),
        ],
      },
    },
  },
  freddy: {
    name: 'Pa', ini: 'PA', img: './assets/face_sr.jpg', p: 0.3, unlock: (c) => c.day() >= 2,
    topics: {
      advice: {
        texts: [['JONGEN.', 'HOU JE BONNETJES BIJ.', 'PA'], ['בני', 'DE BELASTING SLAAPT NOOIT', 'אבא'], ['EDDY. DE BELASTING LEEST MEE. ECHT WAAR.', 'GROET, PA'], ['NOOIT CONTANT IN DE BUS LATEN LIGGEN', 'IK SPREEK UIT ERVARING (1987)', 'PA'], ['JONGEN. KOMIJN NIET TE LANG ROOSTEREN.', 'DAN WORDT HET BITTER.', 'NET ALS JE MOEDER'], ['DE KRUIDEN VAN DE LAMPAS?', 'KARTON.', 'חרא', 'ONZE: GOUD', 'PA']],
        replies: [
          R('Ja Pa.', [['GOED ZO.', 'PA'], ['DAT ZEG JE ALTIJD', 'PA'], ['יופי', 'אבא']]),
          R('Waarom typ je in hoofdletters?', [['DAT DOE IK NIET', 'PA'], ['DE TELEFOON DOET DAT', 'IK WEET NIET HOE HET UIT MOET', 'PA']]),
          R('Dat weet ik heus wel, Pa.', [['DAT ZEI IK OOK IN 1987', 'TOEN KWAM DE BELASTING', 'PA']], { blunt: true }),
        ],
      },
      costa: {
        texts: [['COSTA DEL KAAS IS WARM.', 'HOE IS DE ZAAK.', 'PA'], ['HIER IS EEN LAMPAS IN ORANJE ZWEMBROEK', 'IK KAN ER NIET NAAR KIJKEN', 'PA'], ['DE SANGRIA IS AANGELENGD', 'NET ALS DE KRUIDEN VAN DE LAMPAS', 'PA'], ['DE SHOARMA HIER IS KARTON', 'IK MIS SCHMATZEL', 'IK MIS ZIJN NICHTJE OOK', 'PA'], ['ZE NOEMEN ME HIER EL REY', 'DE KONING', 'BIJ HET ZWEMBAD', 'PA']],
        replies: [
          R('De zaak loopt goed, Pa.', [['GOED. NIET OVERMOEDIG WORDEN.', 'PA'], ['TROTS OP JE JONGEN', 'NIET TEGEN SHOOKI ZEGGEN', 'PA']]),
          R('Geniet ervan, Pa.', [['DAT DOE IK. MIJN KNIEËN NIET.', 'PA']]),
          R('Kom terug, ik heb hulp nodig.', [['JONGEN.', 'JIJ KAN DIT.', 'EN ANDERS BEL JE HENK', 'PA'], ['IK KOM WEL ALS DE ZON OP IS', 'PA'], ['HULP? DOE NIET ALS EEN', 'פראייר', 'JIJ BENT MIJN ZOON', 'PA']]),
        ],
      },
      hebrew: {
        texts: [
          ['בני, מה נשמע?', 'תאכל משהו', 'אבא'],
          ['אל תשכח את הקבלות!!', 'BONNETJES JONGEN', 'אבא'],
          ['יאללה, תתקשר אליי', 'ALS JE TIJD HEBT', 'PA'],
          ['שבת שלום, בני', 'אני גאה בך', 'אבא'],
          ['מה עם הכסף?', 'IK VRAAG HET MAAR', 'אבא'],
          ['חם פה מאוד', 'COSTA DEL KAAS', 'הים יפה', 'PA'],
          ['בני', 'אל תעבוד יותר מדי', 'NIET TE LANG IN DE LOODS', 'אבא'],
        ],
        replies: [
          R('תודה, אבא.', [['כל הכבוד, בני!', 'JE HEBT HET ONTHOUDEN', 'אבא'], ['יופי', 'אבא']]),
          R('Pa, ik kan geen Hebreeuws lezen.', [['אוי ואבוי', 'DAT IS HEBREEUWS VOOR OEI', 'PA'], ['DAN LEER JE HET MAAR', 'אבא']]),
          R('Shabbat shalom, Pa.', [['שבת שלום!', 'GOED ZO JONGEN', 'אבא']]),
          R('Ik ben aan het werk, Pa.', [['טוב טוב', 'NIET TE HARD', 'אבא']]),
        ],
      },
      regels: { // "Freddy's Rule Number One" (Tristan 2026-11-30): every rule is number one, that is why they are rules
        texts: [
          ['REGEL NUMMER ÉÉN VAN FREDDY:', 'NOOIT ETEN WAAR JE PARKEERT', 'PA'],
          ['REGEL NUMMER ÉÉN VAN FREDDY:', 'DE KRUIDEN VAN DE LAMPAS ZIJN KARTON', 'ONZE ZIJN GOUD', 'PA'],
          ['REGEL NUMMER ÉÉN VAN FREDDY:', 'NOOIT ZAKEN DOEN MET NABIL', 'חמור', 'PA'],
          ['REGEL NUMMER ÉÉN VAN FREDDY:', 'EEN DAME KIJKT EERST NAAR JE SCHOENEN', 'DAN NAAR JE KRUIDEN', 'PA'],
          ['REGEL NUMMER ÉÉN VAN FREDDY:', 'SLECHTE DAG? EERST EEN PITA. DAN PIEKEREN.', 'PA'],
          ['JONGEN. IK STA AL OP DEZE STRAAT', 'SINDS VOOR JE GEBOREN WAS', 'DUS LUISTER', 'PA'],
        ],
        replies: [
          R('Hoeveel regels nummer één heb je eigenlijk?', [['ALLEMAAL', 'DAAROM ZIJN HET REGELS', 'PA'], ['DEZE WEEK ZEVEN', 'ALLEMAAL NUMMER ÉÉN', 'PA']]),
          R('Dank je, Pa. Echt.', [['GRAAG GEDAAN', 'JE HEBT GELUK DAT IK ER BEN OM HET JE TE LEREN', 'PA'], ['כפרה עליך', 'אבא']]),
          R('Pa, dat slaat nergens op.', [['אהבל', 'KOM LANGS. PITA VAN MIJ.', 'PA'], ['DAT ZEI NABIL OOK', 'KIJK WAAR HIJ NU IS', 'PA']], { blunt: true }),
        ],
      },
      nabil: { // Nabil the Hamor: the eternal cautionary tale
        texts: [
          ['NABIL BELDE', 'HIJ WIL "ZAKEN DOEN"', 'חמור', 'PA'],
          ['JONGEN. NABIL HEEFT EEN NIEUWE AUTO', 'GEEN MOTOR', 'VAN DE RUS GEKOCHT', 'פראייר', 'PA'],
          ['ALS NABIL GELD WIL LENEN', 'BEN JIJ OOK IN COSTA DEL KAAS', 'PA'],
          ['NABIL ZEGT DAT ZIJN KAPSALON BETER IS DAN DIE VAN SCHMATZEL', 'NABIL ZEGT VEEL', 'חרא', 'PA'],
          ['DOE NIET ALS NABIL', 'GEBRUIK JE HOOFD', 'PA'],
        ],
        replies: [
          R('Nabil is best oké, Pa.', [['OKÉ IS VOOR EEN', 'אפס', 'PA'], ['ZEG DAT NOG EENS EN JIJ BETAALT DE PITA', 'PA']], { blunt: true }),
          R('Haha. Hamor.', [['ZIE JE. JIJ BENT MIJN ZOON', 'PA'], ['יופי', 'HIJ LEERT HET', 'PA']]),
          R('Wat heeft Nabil je ooit gedaan?', [['1984', 'SUIKER IN DE PAPRIKA', '"HET IS OOK ROOD"', 'PA'], ['DAT WIL JE NIET WETEN', 'HET HAD MET EEN BAKFIETS TE MAKEN', 'PA']]),
        ],
      },
      dames: { // a vain old ladies' man: he gives advice nobody asked for
        texts: [
          ['DE MEVROUW VAN DE BAKKER LACHTE NAAR ME', 'IK HEB HET NOG STEEDS', 'PA'],
          ['COSTA DEL KAAS:', 'EEN DAME VROEG OF IK ACTEUR BEN', 'IK ZEI JA', 'PA'],
          ['JONGEN. HEB JE EEN VRIENDIN', 'ZO JA: NAAR SCHMATZEL MET HAAR. GOUD.', 'NIET NAAR DE LAMPAS. KARTON IS GEEN DATE.', 'PA'],
          ['מותק', 'DAT ZEG IK TEGEN ALLE DAMES', 'NIET TEGEN JOU. JIJ BENT JONGEN.', 'PA'],
          ['IK ZAG JE GISTER MET IEMAND PRATEN', 'TE WEINIG OOGCONTACT', 'OEFEN IN DE SPIEGEL', 'PA'],
        ],
        replies: [
          R('Pa, alsjeblieft.', [['JE HEBT GELUK DAT IK JE DIT LEER', 'GRATIS', 'PA'], ['DAT ZEI JE MOEDER OOK', 'IN 1981', 'TOEN TROUWDEN WE', 'PA']]),
          R('Wie is ze?', [['EEN DAME', 'EEN ECHTE DAME', 'IK ZEG NIKS', 'ZE HEET RIA', 'PA']]),
          R('Pa, je bent oud.', [['OUD IS VOOR EEN', 'אפס', 'IK BEN KLASSIEK', 'PA'], ['GOUD WORDT NIET OUD', 'PA']], { blunt: true }),
        ],
      },
      emoji: {
        texts: [['😂😂😂', 'IS DAT DE VERDRIETIGE?', 'PA'], ['👍', 'DIT IS EEN DUIM', 'SHOOKI HEEFT HET UITGELEGD', 'PA'], ['🍆', 'IK ZOCHT EEN AUBERGINE VOOR HET RECEPT', 'WAAROM LACHT SHOOKI', 'PA']],
        replies: [
          R('Pa... gebruik die niet meer.', [['WAAROM NIET', 'PA'], ['SHOOKI ZEI HETZELFDE', 'IK SNAP ER NIKS VAN', 'PA']]),
          R('😂', [['WAT BETEKENT DIE', 'PA'], ['IK STUUR HEM DOOR NAAR TANTE GERDA', 'PA']]),
          R('Goed zo, Pa!', [['IK BEN MODERN', 'PA']]),
        ],
      },
    },
  },
  tryshtahn: {
    name: 'Tryshtahn Auto', ini: 'TA', img: './assets/face_tryshtahn.jpg', p: 0.2, unlock: (c) => c.day() >= 3, contact: true,
    topics: {
      deal: {
        texts: [['Eddy mijn vriend', 'nieuwe auto binnen', 'voor jou speciale prijs'], ['Eddy. ik heb iets moois', 'Volvo 240, 1 eigenaar', 'nou ja, 6 eigenaren'], ['vandaag 10% korting', 'op alles', 'behalve wat jij wil']],
        replies: [
          R('Wat kost hij?', [['voor jou? de immigrantenprijs', 'dat is de helft', 'van wat je bij mij krijgt als je verkoopt'], ['voor een vriend? W 4.000', 'voor jou W 4.500']]),
          R('Geen interesse.', [['je weet niet eens wat ik ga zeggen', 'ok', 'morgen weer'], ['ok ok', 'ik bewaar hem voor je']]),
          R('Weer de immigrantenprijs?', [['het is beleid Eddy', 'niet persoonlijk'], ['jij betaalt altijd de helft', 'de helft van wat ik je geef', 'dat is eerlijk']], { blunt: true }),
        ],
      },
      wanted: {
        texts: [['Eddy', 'als je een rode Volvo ziet staan', 'zonder eigenaar', 'je weet wel'], ['ik zoek een Kever', 'gele', 'vraag niet waarom'], ['klant wil een T3', 'liefst vandaag', 'liefst zonder papieren']],
        replies: [
          R('Ik kijk uit.', [['goed zo', 'jij bent mijn beste leverancier'], ['contant, geen vragen', 'zoals altijd']]),
          R('Dat is diefstal, Tryshtahn.', [['lenen Eddy', 'het is lenen'], ['diefstal is een groot woord', 'ik noem het herverdelen']], { blunt: true }),
          R('Wat betaal je?', [['genoeg', 'de helft van genoeg', 'immigrantenprijs he']]),
        ],
      },
      showroom: {
        texts: [['ik heb mijn showroom gepoetst', 'kom kijken'], ['er stond een agent voor mijn deur', 'hij kocht een Kadett', 'ik vertrouw hem niet']],
        replies: [
          R('Ik kom langs.', [['top', 'koffie staat klaar', 'koffie kost W 2']]),
          R('Mooi, Tryshtahn.', [['dankjewel mijn vriend']]),
          R('Een agent? Doe voorzichtig.', [['ik ben altijd voorzichtig', 'ik heb hem de Kadett zonder remmen verkocht']]),
        ],
      },
    },
  },
  nabil: { // (2026-12-19) Nabil's loans (js/nabil.js): "it is gone already" texts after his "I have your money NOW" calls; never on his own
    name: 'Nabil', ini: 'NB', img: './assets/face_nabil.jpg', p: 0, unlock: () => false,
    topics: {
      gone: {
        texts: [],
        replies: [
          R('Nabil. Serious?', [['serious wallah', 'next week', 'nabil always pays'], ['eddy you know me', 'i know, that is the problem', 'but next week']]),
          R('No problem. Next week then.', [['you are a good boy eddy', 'like your father', 'no. better. your father shouts'], ['THANK YOU', 'next week five times. no four. ok four']]),
          R('My father was right about you.', [['your father says this since 1984', 'and i paid him back. in kroketten', 'kroketten is also money'], ['do not tell freddy', 'please', 'he will send capitals']], { blunt: true }),
          R('(op gelezen laten)', [['eddy i see the blue ticks', 'next week wallah'], ['blue ticks and no answer', 'ok', 'i deserve']], { read: true }),
        ],
      },
      paid: {
        texts: [],
        replies: [
          R('Respect, Nabil.', [['RESPECT', 'you hear that tony', 'RESPECT']]),
          R('I told my father.', [['what did he say', 'no do not tell me', 'it was capitals right'], ['he called me', 'he said hamor', 'but a happy hamor']]),
          R('Never again.', [['eddy...', 'four times!', 'where do you get four times', 'come to the table'], ['ok', 'until monday']], { blunt: true }),
        ],
      },
    },
  },
  razim: {
    name: 'Razim', ini: 'RZ', img: './assets/face_razim.jpg', p: 0, unlock: () => false, ext: true, // texts come from phone.js
    topics: {
      shoarma: {
        texts: [],
        replies: [
          // Razim writes English (Tristan 2026-11-30), with a little Dutch he gets wrong; Eddy answers him in English
          R('Tamam, after work. You\'re buying.', [['YES', 'Schmatzel 7 o\'clock', 'i am there at 6'], ['deal', 'can you lend me 20 wilders'], ['lekker!!', 'is lekker the word?', 'i use it for everything now']]),
          R('I\'m not in Nederland, Razim.', [['you say this 3 weeks now', 'i am standing next to your van'], ['ok', 'shoarma when you are back', 'when are you back', 'now?'], ['jij bent niet in Nederland', 'ik ben ook niet in Nederland', 'i am in Schmatzel', 'come']]),
          R('No, Razim.', [['no is not an answer', 'no is a beginning'], ['ok', 'kapsalon then'], ['nee is nee', 'but in dutch nee also means maybe right', 'shoarma?']], { blunt: true }),
          R('(op gelezen laten)', [['i see the blue ticks eddy'], ['read', 'and nothing', 'shoarma?'], ['gelezen en niks gezegd', 'i learned this one for you', 'shoarma?']], { read: true }),
        ],
      },
      // (2026-12-06) he asked and gave up in the same burst: too tired (weekday night) or too gezellig (weekend)
      bail: {
        texts: [],
        replies: [
          R('Sleep well, Razim.', [['thank you eddy', 'you are a good friend', 'shoarma tomorrow. promise'], ['welterusten eddy', 'is right?']]),
          R('You literally just asked me.', [['i know', 'is a journey eddy', 'from hungry to tired in 4 messages'], ['the razim of 2 minutes ago was very brave', 'this razim is horizontal']]),
          R('Gezellig. Enjoy.', [['gezellig!!', 'you understand me'], ['next time you come here', 'i have 2 blankets']]),
        ],
      },
      // (2026-12-06) he is already sitting at one of Eddy's joints (js/razmeet.js): yes sets the route there
      meet: {
        texts: [],
        replies: [
          R('On my way. Order me something.', [['YES']], { meet: 'yes' }),
          R('Can\'t, Razim. Working.', [['ok']], { meet: 'no' }),
          R('(op gelezen laten)', [['eddy', 'i see you read it', 'the seat is still free'], ['blue ticks', 'and no eddy']], { read: true }),
        ],
      },
      chat: {
        texts: [],
        replies: [
          R('Almost there.', [['ok', 'i wait'], ['almost is not here', 'but ok']]),
          R('Eat mine if I\'m late.', [['already did a little', 'joke', 'not joke']]),
        ],
      },
    },
  },
};
// Pa's Hebrew comes with the translation underneath (Tristan 2026-11-29: "have the translation next to it")
const HE = {
  'בני, מה נשמע?': 'Jongen, hoe gaat het?', 'תאכל משהו': 'Eet wat', 'אבא': 'Pa', 'אל תשכח את הקבלות!!': 'Vergeet de bonnetjes niet!!',
  'יאללה, תתקשר אליי': 'Kom op, bel me', 'שבת שלום, בני': 'Shabbat shalom, jongen', 'אני גאה בך': 'Ik ben trots op je',
  'מה עם הכסף?': 'Hoe zit het met het geld?', 'חם פה מאוד': 'Het is hier erg warm', 'הים יפה': 'De zee is mooi', 'בני': 'Jongen',
  'אל תעבוד יותר מדי': 'Werk niet te hard', 'תודה, אבא.': 'Dank je, Pa.', 'כל הכבוד, בני!': 'Goed zo, jongen!', 'יופי': 'Mooi',
  'אוי ואבוי': 'Oei oei', 'שבת שלום!': 'Shabbat shalom!', 'טוב טוב': 'Goed, goed',
  'חמור': 'Ezel', 'פראייר': 'Sukkel', 'חרא': 'Stront', 'אפס': 'Een nul', 'כפרה עליך': 'Mijn schat', 'אהבל': 'Idioot', 'מותק': 'Schatje',
};
const tr = (t) => (/[\u0590-\u05FF]/.test(t) && HE[t] ? `${t}\n(${HE[t]})` : t);
const NUDGE = { hakan: [['abi?'], ['alo? abi?']], shooki: [['bro?'], ['bro', 'bro', 'bro']], freddy: [['JONGEN?', 'PA'], ['HALLO? WERKT DIT DING?', 'PA']], tryshtahn: [['?'], ['Eddy mijn vriend?', 'aanbieding vervalt vandaag']], razim: [['??'], ['eddy', 'shoarma?'], ['hallo?? ben jij daar', 'eddy']], nabil: [['eddy?'], ['eddy you are angry?', 'do not be angry', 'next week'], ['eddy', 'tony says hi']] };

export function createChats(d) {
  const { state, econ, wk } = d;
  const day = () => econ.ensure().day;
  const ctxU = { met: (k) => d.met(k), day };
  const box = (id) => {
    const e = econ.ensure(); if (!e.chats) e.chats = {};
    if (id === 'razim') { if (!Array.isArray(e.razimSms)) e.razimSms = []; const b = e.chats.razim || (e.chats.razim = { topic: 'shoarma', replied: false }); Object.defineProperty(b, 'sms', { value: e.razimSms, enumerable: false, configurable: true }); return b; }
    return e.chats[id] || (e.chats[id] = { sms: [], unread: 0, topic: null, replied: false, day: -1 });
  };
  const clock = () => (d.clock ? d.clock() : '');
  const stacks = {}, Q = {}, nudge = {};
  let gap = 0, show = 0, showing = null, held = null;
  const stackOf = (id) => { if (!stacks[id]) { const c = CONTACTS[id]; stacks[id] = wk.stack('wk_' + id, c.name, c.ini); if (c.img) stacks[id].setImg(c.img); stacks[id].el.addEventListener('pointerdown', (ev) => ev.stopPropagation()); stacks[id].el.addEventListener('click', (ev) => { ev.stopPropagation(); hide(); if (!d.busy()) openChat(id); }); } return stacks[id]; };
  const anyStackShown = () => [...document.querySelectorAll('.wk-stack')].some((el) => el.style.display === 'flex');
  function hide() { if (showing) { stacks[showing].el.style.display = 'none'; stacks[showing].clear(); } showing = null; show = 0; }
  function queue(id, lines, k) { (Q[id] = Q[id] || []).push(...lines.map((t) => ({ t: tr(t), k }))); }
  function pop(id, live) {
    const m = Q[id].shift(), b = box(id), at = clock();
    b.sms.push({ t: m.t, d: day(), at }); if (b.sms.length > 60) b.sms.splice(0, b.sms.length - 60);
    b.topic = m.k || b.topic; b.replied = false;
    if (!Q[id].length) nudge[id] = 80 + Math.random() * 80;
    if (live) return;
    b.unread = (b.unread || 0) + 1;
    if (showing && showing !== id) hide();
    const st = stackOf(id); st.push(m.t, { at, unread: b.unread }); st.el.style.display = 'flex'; showing = id; show = 4.5;
    if (d.beep) { d.beep(1480, 0.05, 'square', 0.03); setTimeout(() => d.beep(1980, 0.07, 'square', 0.03), 100); }
  }
  function meSay(id, t) { const b = box(id); b.sms.push({ t: tr(t), d: day(), at: clock(), me: true }); }
  function canReply(id) { const b = box(id), last = b.sms[b.sms.length - 1]; return !!(last && !last.me && !b.replied && !(Q[id] && Q[id].length) && CONTACTS[id].topics[b.topic]); }
  const later = [];
  function reply(id, o) {
    const b = box(id), c = CONTACTS[id];
    b.replied = true; nudge[id] = 0;
    if (!o.read) meSay(id, o.t);
    if (o.order && d.order) { const r = d.order(); if (r) later.push({ t: 1.5, fn: () => d.toast('KIPKRAUD BESTELD', r, 4) }); }
    let lines = rnd(o.a);
    if (o.meet && d.meet) { const l = d.meet(o.meet); if (l) lines = l; else if (o.meet === 'yes') lines = ['eddy that was hours ago', 'i went home', 'shoarma another day']; } // (2026-12-06) yes/no to 'i am already at the joint' (js/razmeet.js)
    if (c.ext && d.razimText) later.push({ t: 2.5 + Math.random() * 3, fn: () => d.razimText(lines) });
    else later.push({ t: 2.5 + Math.random() * 3, fn: () => queue(id, lines, b.topic) });
    d.save();
    const ph = d.phone(); if (ph && ph.openAt) ph.openAt(path(id));
  }
  const path = (id) => (id === 'razim' ? ['contacts', 'razim', 'wk_razim'] : id === 'tryshtahn' || id === 'nabil' ? ['contacts', 'wkc_' + id, 'wk_' + id] : ['contacts', id === 'freddy' ? 'pa' : id, 'wk_' + id]);
  function openChat(id) { hide(); const ph = d.phone(); if (ph && ph.openAt) ph.openAt(path(id)); }

  // phone screens: the chat, the replies, and a contact for Tryshtahn and Pa
  const screens = (ctx) => {
    const out = {};
    for (const id of Object.keys(CONTACTS)) {
      const c = CONTACTS[id];
      out['wk_' + id] = () => {
        const b = box(id); b.unread = 0; if (id === 'razim') econ.ensure().razimUnread = 0;
        const items = b.sms.map((m) => ({ l: m.t, me: !!m.me, at: m.at, d: m.d }));
        if (canReply(id)) items.push({ l: '[ Antwoorden ]', go: 'wkr_' + id });
        return { t: `WhatsKaas: ${c.name.split(' ')[0]}`, chat: true, items, foot: typing[id] > 0 ? 'typt...' : rnd(['online', 'laatst gezien ' + clock()]) };
      };
      out['wkr_' + id] = () => {
        const b = box(id), opts = (c.topics[b.topic] || {}).replies || [];
        return { t: `Antwoord aan ${c.name.split(' ')[0]}`, items: opts.map((o) => ({ l: HE[o.t] ? `${o.t} (${HE[o.t]})` : o.t, act: () => reply(id, o) })), foot: 'Kies een antwoord' };
      };
    }
    out.wkc_tryshtahn = () => ({ t: 'Tryshtahn Auto', items: [
      { l: 'WhatsKaas', r: box('tryshtahn').unread ? `${box('tryshtahn').unread} new` : `${box('tryshtahn').sms.length}`, go: 'wk_tryshtahn', end: true },
      { l: 'Bellen', act: () => ctx.say(rnd(['"Tryshtahn Auto, met Tryshtahn. Voor u een speciale prijs."', '"Ik bel je terug mijn vriend. Klant." *klik*', '"Eddy! Kom langs, koffie staat klaar. W 2."'])) },
    ], foot: 'Ma-Za 09:00-18:00, oostkant kade' });
    out.wkc_nabil = () => ({ t: 'Nabil', items: [
      { l: 'WhatsKaas', r: box('nabil').unread ? `${box('nabil').unread} new` : `${box('nabil').sms.length}`, go: 'wk_nabil', end: true },
      { l: 'Bellen', act: () => ctx.say(d.nabilLine ? d.nabilLine() : '"Nabil. I call you back." *klik*') },
    ], foot: 'Shoarma Schmatzel, de kaarttafel' });
    out.pa = () => ({ t: 'Pa', items: [
      { l: 'WhatsKaas', r: box('freddy').unread ? `${box('freddy').unread} new` : `${box('freddy').sms.length}`, go: 'wk_freddy', end: true },
      { l: 'Bellen', act: () => { if (d.freddyBack && d.freddyBack()) { ctx.close(); d.freddyChat(); } else ctx.say(rnd(['"Jongen, bellen naar Costa del Kaas is duur. App maar." *klik*', '"MET PA. IK HOOR JE NIET. DE ZEE IS ERG HARD."'])); } },
    ], foot: d.freddyBack && d.freddyBack() ? 'Weer thuis' : 'Costa del Kaas' });
    return out;
  };
  const wkItem = (id) => ({ l: 'WhatsKaas', r: box(id).unread ? `${box(id).unread} new` : `${box(id).sms.length}`, go: 'wk_' + id, end: true });
  const extraContacts = () => [
    ...(CONTACTS.freddy.unlock(ctxU) || (d.freddyBack && d.freddyBack()) ? [{ l: 'Pa', r: box('freddy').unread ? `${box('freddy').unread} sms` : '', go: 'pa' }] : []),
    ...(CONTACTS.tryshtahn.unlock(ctxU) ? [{ l: 'Tryshtahn Auto', r: box('tryshtahn').unread ? `${box('tryshtahn').unread} sms` : '', go: 'wkc_tryshtahn' }] : []),
    ...(state.metNabil || box('nabil').sms.length ? [{ l: 'Nabil', r: box('nabil').unread ? `${box('nabil').unread} sms` : '', go: 'wkc_nabil' }] : []),
  ];

  // each contact texts at most once a market day, at a random moment
  const typing = {};
  const due = {};
  function update(dt) {
    for (let i = later.length - 1; i >= 0; i--) if ((later[i].t -= dt) <= 0) { const f = later[i].fn; later.splice(i, 1); f(); }
    if (show > 0 && (show -= dt) <= 0) hide();
    if (d.busy()) { if (showing) { held = showing; stacks[showing].el.style.display = 'none'; } return; }
    if (held) { if (stacks[held] && stacks[held].el.querySelector('.wk-body').children.length) { stacks[held].el.style.display = 'flex'; show = Math.max(show, 3); showing = held; } held = null; }
    const ph = d.phone(), open = ph && ph.isOpen ? ph.screen : null;
    if (open && showing) hide();
    for (const id in typing) if (typing[id] > 0) typing[id] -= dt;
    for (const id of Object.keys(Q)) {
      if (!Q[id].length) continue;
      if (open === 'wk_' + id) { typing[id] = 1; if ((gap -= dt) <= 0) { gap = 1.2 + Math.random(); pop(id, true); ph.refresh(true); } return; }
      if (open || (ph && ph.ringing) || anyStackShown() && showing !== id) continue;
      if ((gap -= dt) <= 0) { gap = 1.3 + Math.random() * 1.4; pop(id, false); }
      return;
    }
    if (state.step !== 'free' || (state.tut && !state.tut.done)) return;
    for (const id of Object.keys(CONTACTS)) {
      const c = CONTACTS[id];
      if (nudge[id] > 0 && (nudge[id] -= dt) <= 0 && canReply(id) && Math.random() < (c.ext ? 0.6 * (d.razWin ? d.razWin() : 1) : 0.15)) { if (c.ext && d.razimText) d.razimText(rnd(NUDGE[id])); else queue(id, rnd(NUDGE[id]), box(id).topic); return; }
      if (!c.p || !c.unlock(ctxU)) continue;
      const b = box(id);
      if (b.day !== day()) { b.day = day(); due[id] = Math.random() < c.p ? 60 + Math.random() * 400 : 0; }
      if (due[id] > 0 && (due[id] -= dt) <= 0) {
        due[id] = 0; let keys = Object.keys(c.topics);
        if (id === 'freddy') keys = keys.filter((k) => k !== 'costa' || !(d.freddyBack && d.freddyBack()));
        const k = rnd(keys); queue(id, rnd(c.topics[k].texts), k); return;
      }
    }
  }
  return { update, screens, extraContacts, wkItem, openChat, text: (id, lines, k) => queue(id, lines, k || Object.keys(CONTACTS[id].topics)[0]), box, razimTopic: (k) => { box('razim').topic = k || 'shoarma'; box('razim').replied = false; nudge.razim = 90 + Math.random() * 60; } };
}
