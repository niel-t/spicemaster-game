// De Bazaar in Beverkaas (2027-01-01, "the prequel ... go with your dad to the Bazaar in Beverkaas. Eddy and Freddy Sr go here to repair shoarma
// grills, negotiate with the owners because they say the registry is empty and no money, whilst there is a big queue with people. Next time you visit
// they already forget"). Two things in one file:
//   createBazaar()  the trade: two broken grills a market day, the three clues, the right part, and then the bill. The queue at the counter is Eddy's
//                   argument: every wrong guess costs a customer, and with enough people in line an "empty register" is hard to keep up. What goes in
//                   the bonnenboekje must be proven on the next visit, because by then nobody remembers a thing. Also the Voorspel with Pa.
//   build()         the town for js/wijk.js: the Montageweg with its car park and kofferbakmarkt, the tent at the entrance, the hall with the market
//                   streets and the food court (roof and front wall lift off once Eddy is inside).
// Nobody here is the villain: everybody works hard, everybody haggles, Pa most of all.
// state.bazaar = { pre (jobs done in the Voorspel, 9 = over), debts: { id: { w, fault, day } }, trust: { id: n }, done: { day, ids }, visits, earned }
import { tileMesh } from './tilesplit.js';
import { createRondje, HOSTS, EXTRAS, SPOTS } from './rondje.js'; // Eddy takes you along and introduces you
import { mk } from './buurtfolk.js';
import { createDrukte } from './drukte.js'; // the shoppers and the guests, painted
import { finishNow, chestText } from './characters.js';
import { warmFaces } from './portrait.js';
import { createSluiting } from './sluiting.js'; // six o'clock: the empty registers go home in trash bags

const E = 'Eddy Jr.', PA = 'Freddy Sr.', HX0 = 34, HX1 = 130, HZ0 = -66, HZ1 = -13, DOOR = [54, 61], CTR = -60; // the hall, its entrance, the food counters
export const OWNERS = [
  { id: 'hamdi', who: 'Hamdi', shop: 'PIRAMIDE GRILL', sub: 'sinds 1994 · altijd vers', x: 46, bg: '#8a1a1a', need: 3, look: { skin: 0xb87a52, hair: 0x1a1410, hs: 'slick', stache: 1, body: 'stocky', shirt: 0xf2f2f0, pants: 0x2a2a30, apron: 0x8a1a1a, badge: chestText('PIRAMIDE', '#f6d27a', 21) },
    sick: 'Eddy! My brother! My grill, she is sick. Since this morning. Look at the line, they will eat the chairs!', broke: 'Money? Habibi. Look." <i>He opens the register. It holds one button and a raisin.</i> "Empty. A desert.', shame: 'Shh, shh, not in front of the people! Okay. Okay! Under the tray there is some. I forgot the tray.', glad: 'Look! She lives! You are an artist, a surgeon! Next, please, who is next!', gone: 'Repair? What repair? My grill is from the Germans, she never breaks. Who are you, my friend? Shoarma?' },
  { id: 'truus', who: 'Truus', shop: 'PATAT VAN TRUUS', sub: 'kapsalon · kroket · gezellig', x: 60, bg: '#1a5a9a', need: 4, look: { fem: 1, skin: 0xf0cdb4, hair: 0xe8cc7a, hs: 'big', body: 'stocky', shirt: 0xe890ac, jacket: 0xe890ac, pants: 0x3a4a6a, apron: 0x1a5a9a, badge: chestText('TRUUS', '#ffe28a', 26) },
    sick: 'Ah, there you are, schat. The kapsalon grill is on the fritz. And it is market day, hè. They come for the kapsalon.', broke: 'Oh, what a pity now. The PIN is broken, and cash, well, who still pays cash?" <i>Behind you a man puts twenty Wilders in her apron.</i> "Next week, schat.', shame: 'Well excuse me! That is my apron money, that is different money. Oh, all right. Here. Cheeky.', glad: 'Oh, lovely! It does it again! Who was next? You, schat?', gone: 'Repaired? By you? No no, my Cor does all that. Cor! ... Cor says he never saw you either, schat.' },
  { id: 'orhan', who: 'Orhan', shop: 'ISTANBUL EXPRES', sub: 'dürüm · lahmacun · snel', x: 74, bg: '#b8261e', need: 4, look: { skin: 0xd8a67e, hair: 0x241a12, hs: 'slick', stubble: 1, shirt: 0x1f1f24, pants: 0x1a1a22, sleeves: 'short', apron: 0xb8261e, badge: chestText('ISTANBUL', '#fff4dc', 20) },
    sick: 'Abi, disaster. New grill. Well, new. Bought it on Kaasplaats. It stopped, and I have forty people and a wedding.', broke: 'Abi, I swear. The bank came this morning, they took everything, whoosh. Not one Wilder in the house. Tea?', shame: 'You count my customers? Who counts customers! ... Fine, abi. Fine. You are your father\'s son.', glad: 'Abi! The wedding is saved! Next! Dürüm for who?', gone: 'Of course I know you! You are ... the man of the napkins. No? The Coca-Kaas? Abi, help me a little.' },
  { id: 'radj', who: 'Radj', shop: 'ROTI KONING', sub: 'roti · bara · shoarma ook', x: 88, bg: '#c87a14', need: 3, look: { skin: 0x8a5a3a, hair: 0x14100c, hs: 'normal', stache: 1, shirt: 0xf2d23a, pants: 0x4a3a2a, sleeves: 'short', buttons: 1, chain: 1 },
    sick: 'Mi boi! The shoarma corner is dead. My wife said: do not start with shoarma. Now she looks at me. Fix it, please, before she says it.', broke: 'Money is with my wife, and my wife is with her sister, and her sister is in Paramaribo. Till February.', shame: 'Not so loud, she hears everything! Here, here. And you were never here.', glad: 'It turns! She saw it, she saw that it turns! Who wanted shoarma? Hands!', gone: 'Repaired? Here? Mi boi, we do not even sell shoarma. ... Okay, we sell shoarma. But I do not know you.' },
  { id: 'farid', who: 'Farid', shop: 'FALAFEL FARID', sub: 'falafel · grill · thee gratis', x: 102, bg: '#1f6a3a', need: 4, look: { skin: 0xc48a5e, hair: 0x1a1410, hs: 'normal', glasses: 1, shirt: 0x2a6a4a, pants: 0x1a1a22, sleeves: 'short', apron: 0xf2efe4, badge: chestText('FARID', '#1f6a3a', 26) },
    sick: 'Salaam, Eddy. The grill, khalas, finished. I told the people: falafel! They said: shoarma. So now they stand there. Looking.', broke: 'I would pay you with pleasure. With pleasure! But today I gave everybody thee gratis. You cannot make money on thee gratis.', shame: 'You have your father\'s eyes. He also pointed. Take it, take it. And a thee.', glad: 'Ah, that smell. Now they want it even more. Yalla, next!', gone: 'A grill? I am a falafel man, ya Eddy. Falafel! What would I do with a grill? Do not look behind me.' },
];
const OF = Object.fromEntries(OWNERS.map((o) => [o.id, o]));
// what can be broken. Most clues fit two parts, two good ones settle it; the third look costs a customer
export const FAULTS = {
  gas: { part: 'Gasslang', what: 'the gas hose', smell: 'Gas. You smell it standing up.', knob: 'The flame comes up small and yellow, and sinks again.', spit: 'It turns. The meat on it is cold.' },
  vonk: { part: 'Ontsteking', what: 'the igniter', smell: 'Gas. You smell it standing up.', knob: 'No flame. However long you turn.', spit: 'It turns. The meat on it is cold.' },
  motor: { part: 'Motor + ketting', what: 'the motor and its chain', smell: 'Burnt meat. On one side only.', knob: 'A fine blue flame, first try.', spit: 'It stands still.' },
  zekering: { part: 'Zekering', what: 'the fuse', smell: 'Nothing. It is not even warm.', knob: 'No flame. However long you turn.', spit: 'It stands still.' },
};
const FK = Object.keys(FAULTS), CHECKS = [['smell', 'Smell it'], ['knob', 'Turn the knob'], ['spit', 'Look at the spit']];
const PRE = [['hamdi', 'motor', 900], ['truus', 'zekering', 700], ['orhan', 'gas', 900]]; // the round with Pa
const fmt = (v) => `W ${Math.round(v).toLocaleString('nl-NL')}`;

// deps: state, day(), rank(), dialogue, choice, toast, beep, addMoney(v), save, objective(), busy(), person(seed, opt), makePa(), animate, player, route(x, z, label) | route(null),
//       drive({ jump }) to the Bazaar with Pa, home({ jump }), known() (the player finished the Voorspel before), keys() Pa hands over the keys: the game starts
const FACE = (id) => `./assets/face_bz${id}.jpg`;
export function createBazaar(deps) {
  const { state, dialogue, choice, toast, beep } = deps;
  const S = () => { const s = state.bazaar && typeof state.bazaar === 'object' ? state.bazaar : (state.bazaar = {}); s.pre |= 0; s.debts = s.debts || {}; s.trust = s.trust || {}; s.done = s.done || { day: -1, ids: [] }; s.visits |= 0; s.earned |= 0; return s; };
  const pre = () => state.step === 'bazaar';
  let town = null, job = null, pa = null, trail = [];
  const today = () => { const s = S(), d = deps.day(); if (s.done.day !== d) s.done = { day: d, ids: [] }; return s.done; };
  // who has a broken grill: with Pa one after the other, later two a market day
  const jobsNow = () => { const s = S(); if (pre()) return s.pre < PRE.length ? [PRE[s.pre][0]] : []; const d = deps.day(), a = (d * 2 + 1) % OWNERS.length, b = (a + 1 + d % (OWNERS.length - 1)) % OWNERS.length, n = today().ids; return [...new Set([a, b])].map((i) => OWNERS[i].id).filter((id) => !n.includes(id) && !s.debts[id]); };
  const owes = (id) => { const d = S().debts[id]; return !!d && (pre() ? S().pre === PRE.length : d.day !== deps.day()); };
  const seedOf = (id) => { let h = deps.day() * 31 + 7; for (const c of id) h = (h * 33 + c.charCodeAt(0)) >>> 0; return h; };
  const faultOf = (id) => (pre() ? PRE[S().pre][1] : FK[seedOf(id) % FK.length]);
  const billOf = (id) => (pre() ? PRE[S().pre][2] : Math.round((700 + 450 * deps.rank()) * (0.9 + (seedOf(id) % 5) * 0.06) / 10) * 10);
  const earn = (v) => { S().earned += v; deps.addMoney(v); beep(1046, 0.08, 'triangle', 0.05); setTimeout(() => beep(1318, 0.14, 'triangle', 0.05), 90); };

  // ---- at the counter
  function talk(o) {
    if (owes(o.id)) return collect(o);
    if (jobsNow().includes(o.id)) return inspectStart(o);
    if (pre()) return dialogue([[o.who, 'Freddy! The king! And this is the boy? He has your nose. I pray for him.'], [PA, S().pre < PRE.length ? `Later, later. ${OF[PRE[S().pre][0]].who} first, jongen. ${OF[PRE[S().pre][0]].shop}.` : 'First Hamdi, jongen.']]);
    const d = S().debts[o.id]; if (d) return dialogue([[o.who, `Next time, next time! You wrote it down, no? ${fmt(d.w)}. How could I ever forget.`], [E, '(He is already forgetting.)']]);
    const low = (S().trust[o.id] | 0) < 0;
    choice(o.who, low ? '"You. The man who turns grills off." <i>He keeps one hand on the plug.</i> "Broodje?"' : `"${['Everything runs, hamdulillah. Broodje?', 'The grill sings today. Hungry?', 'No work for you, only food. Sit!'][seedOf(o.id) % 3]}"`, ['Broodje shoarma (W 3)', 'Chat', 'Tot ziens'], (i) => { if (i === 1) return rondje.chat(o.id); if (i === 0 && state.money >= 3) { deps.addMoney(-3); beep(330, 0.1, 'triangle'); dialogue([[E, '(Garlic sauce down to the elbow. Worth every Wilder.)']]); } });
  }
  function inspectStart(o) {
    job = { o, f: faultOf(o.id), w: billOf(o.id), q: Math.min(5, queueFull()), seen: [], wrong: 0, out: [] };
    const go = () => inspect();
    if (pre() && S().pre === 0) return dialogue([[o.who, 'Freddy Sr.! The king of the Kip! ' + o.sick], [PA, 'Watch, jongen. A grill is like a customer: it never tells you what is wrong. Smell, turn, look. One clue fits two parts. Two clues, and you know it.'], [PA, 'But do not take all day, and do not guess. That costs customers, and you will need those customers in a minute.']], go);
    if (pre() && S().pre === 2) return dialogue([[o.who, o.sick], [PA, 'Wait. That is my Döner Grill Turbo 3000.'], [o.who, 'Abi, this one? From Kaasplaats. This morning. "Hardly used, one old owner."'], [E, '(I sold him a broken grill, and now I get paid to fix it.)'], [PA, 'Jongen. I have never been so proud.']], go);
    dialogue([[o.who, o.sick]], go);
  }
  const line = () => { const n = job.q; return n >= 4 ? `<b>${n} people</b> in line, and more coming` : n > 1 ? `<b>${n} people</b> left in line` : n ? '<b>one man</b> left in line' : '<b>nobody</b> left in line'; };
  function inspect(msg = '') {
    const { o, f, seen } = job, F = FAULTS[f], left = CHECKS.filter(([k]) => !seen.includes(k));
    choice(o.shop, `${msg}${seen.length ? seen.map((k) => `<i>${CHECKS.find((c) => c[0] === k)[1]}:</i> ${F[k]}`).join('<br>') : 'The grill stands there like a wardrobe. Where do you start?'}<br><small>${line()}.</small>`,
      [...left.map((c) => c[1]), ...(seen.length ? ['I know which part'] : [])], (i) => { if (i < left.length) { seen.push(left[i][0]); beep(left[i][0] === 'knob' ? 1200 : 300, 0.05, 'square', 0.03); const late = seen.length === CHECKS.length; if (late) { job.q = Math.max(0, job.q - 1); syncQueue(o); } inspect(late ? '<i>"How long is this going to take?" Somebody looks at his watch and leaves the line.</i><br>' : ''); } else part(); }, seen.length ? left.length : 0);
  }
  function part() {
    const { f, seen, out } = job, left = FK.filter((k) => !out.includes(k)); // what sparked once stays in the box
    choice(E, `Which part comes out of the toolbox?<br><small>${seen.map((k) => FAULTS[f][k]).join(' ')}</small>`, left.map((k) => FAULTS[k].part), (i) => {
      if (left[i] === f) return fixed();
      out.push(left[i]); job.wrong++; job.q = Math.max(0, job.q - 1); syncQueue(job.o); beep(90, 0.3, 'sawtooth', 0.05); setTimeout(() => beep(1800, 0.04, 'square', 0.04), 60);
      inspect(`<b>Pang.</b> Sparks. Not ${FAULTS[left[i]].what}. Somebody in the line sighs and walks off.<br>`);
    }, 0);
  }
  function fixed() {
    const { o } = job; job.ok = true; if (town) town.fix(o.id); beep(220, 0.5, 'sawtooth', 0.02); setTimeout(() => beep(660, 0.12, 'triangle', 0.05), 300);
    if (job.wrong) job.w = Math.round(job.w * Math.max(0.55, 1 - 0.15 * job.wrong) / 10) * 10;
    dialogue([[E, `(${FAULTS[job.f].part} in. It turns, it sizzles, the whole hall smells it.)`], [o.who, o.glad], [E, `That makes ${fmt(job.w)}.`]], bill);
  }
  function bill() {
    const { o, w } = job, first = pre() && S().pre === 0;
    const opts = [[`Point at the line (${job.q})`, point], ['Switch the grill off again', off], [`Half now (${fmt(w / 2)}) and a broodje`, half], ['Write it in the bonnenboekje (+10%)', book]];
    if (first) return dialogue([[o.who, 'Money? Habibi. Look. Empty. A desert.'], [E, 'There are ' + Math.max(2, job.q) + ' people behind me with cash in their hands.'], [o.who, 'Those? Family.'], [PA, 'The register is always empty, jongen. Thirty years. Write it in the bonnenboekje: what we repaired, and how much. Remember the PART. You will need it.']], book);
    if (job.q < 1) opts.shift();
    choice(o.who, `"${o.broke}"<br><small>${line()}. The bill: ${fmt(w)}.</small>`, opts.map((q) => q[0]), (i) => opts[i][1](), opts.length - 1);
  }
  const trust = (id, d) => { const t = S().trust; t[id] = Math.max(-3, Math.min(3, (t[id] | 0) + d)); };
  function point() {
    const { o, w } = job, need = o.need - ((S().trust[o.id] | 0) > 1 ? 1 : 0);
    if (job.q >= need) return dialogue([[E, `"Empty? ${job.q} people are standing here with their wallets open. Hello, mevrouw. Busy today, hè?"`], [o.who, o.shame]], () => paid(w));
    job.q = 0; dialogue([[E, '"And that line then?"'], [o.who, `Which line? That? That is ${o.need > 3 ? 'my cousin' : 'two people waiting for the toilet'}. You see? Nothing. A desert.`]], bill);
  }
  function off() { const { o, w } = job; if (town) town.fix(o.id, false); trust(o.id, -1); beep(140, 0.4, 'sawtooth', 0.04); dialogue([[E, '(Click. The spit stops. The whole line says: "Ooooh.")'], [o.who, 'No no no no! On! Put it on! Here, here, take it, count it, take it! What a family!'], ...(pre() ? [[PA, 'I taught him nothing. He was born like this.']] : [])], () => { if (town) town.fix(o.id); paid(w); }); }
  function half() { const { o, w } = job; trust(o.id, 1); dialogue([[o.who, 'You see? This is a man you can talk to. Here, half, and the best broodje of the hall. Extra sauce. For nothing!'], [E, '(It is not for nothing. It cost me ' + fmt(w / 2) + '. But it is a very good broodje.)']], () => paid(Math.round(w / 2))); }
  function book() {
    const { o, f, w } = job, s = S(); s.debts[o.id] = { w: Math.round(w * 1.1 / 10) * 10, fault: f, day: deps.day() }; beep(880, 0.05, 'triangle');
    dialogue([[o.who, 'Next week! On my mother! I never forget a debt.'], [E, `(In the bonnenboekje: ${o.who}, ${FAULTS[f].part}, ${fmt(s.debts[o.id].w)}.)`]], () => over());
  }
  function paid(v) { earn(v); toast('BETAALD', `${job.o.who} paid <b>${fmt(v)}</b>. Out of an empty register.`, 3); over(); }
  function over() {
    const s = S(), id = job.o.id; job = null;
    if (!pre()) { today().ids.push(id); deps.save(); deps.objective(); nextRoute(); return; }
    s.pre++; deps.save(); deps.objective(); nextRoute();
    const say = [null, [[PA, 'See? That is the trade: twenty minutes for the grill, an hour for the money.'], [PA, 'Next one is yours alone. Truus. Her PIN has been broken since they invented PIN.']],
      [[PA, 'Not bad, not bad. One more: Orhan. He bought something new, he says.']],
      [[PA, 'And now, jongen, back to Hamdi. Same day. Let us see what he remembers.'], [E, 'Pa, that was half an hour ago.'], [PA, 'Exactly.']]][s.pre];
    if (say) setTimeout(() => dialogue(say), 500);
  }
  // the next visit: nobody remembers. The part proves it
  function collect(o) {
    const s = S(), d = s.debts[o.id], n = seedOf(o.id), wrong = FK.filter((k) => k !== d.fault), a = [d.fault, wrong[n % 3], wrong[(n + 1) % 3]].sort((p, q) => ((n >> (p.charCodeAt(0) % 5)) & 3) - ((n >> (q.charCodeAt(0) % 5)) & 3) || (p < q ? -1 : 1));
    const ask = () => choice(o.who, `"All right, mister repair. If you were here, then what did you repair? Hm?"<br><small>In the bonnenboekje the grease has run over the page: ${fmt(d.w)}, and a word you can no longer read.</small>`, a.map((k) => FAULTS[k].part), (i) => {
      const ok = a[i] === d.fault, v = ok ? d.w : Math.round(d.w / 2 / 10) * 10; delete s.debts[o.id]; if (ok) trust(o.id, 1);
      dialogue(ok ? [[E, `"The ${FAULTS[d.fault].part.toLowerCase()}. Look underneath: new."`], [o.who, '... Ah! EDDY! Why did you not say so! My brother! Of course! Here, all of it. Sit, eat!']] : [[E, `"The ${FAULTS[a[i]].part.toLowerCase()}."`], [o.who, `Ha! ${FAULTS[a[i]].part}, that one is still the old one, look! But I am a good man. Half. For the effort.`]],
        () => { earn(v); toast('BONNENBOEKJE', `${o.who} paid <b>${fmt(v)}</b>${ok ? ', with interest' : '. Remember the part next time'}.`, 3.2); if (pre()) { s.pre = PRE.length + 1; deps.save(); deps.objective(); deps.route(null); lesson(); } else { deps.save(); deps.objective(); nextRoute(); } });
    }, 0);
    dialogue([[E, `"${o.who}! About that grill. ${fmt(d.w)}."`], [o.who, o.gone], ...(pre() ? [[PA, '(Half an hour, jongen. Half an hour.)']] : [])], ask);
  }
  // ---- the Voorspel: the last round with Pa
  function lesson() {
    dialogue([[PA, 'Thirty years I repaired these grills. Do you know what they forgot? My bills. My name. Once, my van, with me in it.'], [E, 'And what did they remember?'], [PA, 'The kruiden. Nobody here ever forgot who brought the kruiden. They rang me at night for it.'],
      [PA, 'So let them keep their grills. A grill breaks once a year. Spice runs out every week. That is where the money is, jongen. Not in the machine. In the taste.'], [E, 'Then why did we do the grills for thirty years?'], [PA, 'I like the broodjes. Come, we go home. I have something for you.']],
    () => choice(PA, 'Home, jongen. Who drives?', ['I drive, pa', 'You drive, pa'], (i) => { const s = S(); s.pre = PRE.length + 2; deps.save(); deps.objective(); setTimeout(() => deps.home({ jump: i === 1 }), 60); }, 0));
  }
  function talkPa() { // at home, in the step 'bazaar'
    const s = S();
    if (s.pre > PRE.length) return keys();
    const go = (i) => { if (i === 2) { s.pre = PRE.length + 2; earn(2400); deps.save(); dialogue([[E, 'Been there, pa. The register is empty, and they forget who you are.'], [PA, 'Ha! Then you know everything already. Here is what they still owed me.']], keys); return; } deps.drive({ jump: i === 1 }); };
    const opts = ['I drive, pa', 'You drive, pa', ...(deps.known() ? ['Skip the Bazaar'] : [])];
    if (s.visits) return choice(PA, 'Ready? They are waiting for us in Beverkaas. Well, they are not. That is the whole problem.', opts, go, 0);
    dialogue([[PA, 'Empty. Thirty years of grills, gone in one morning. To people with nicknames.'], [E, 'And now the keys?'], [PA, 'Now my last round. Today we go to De Bazaar, jongen. In Beverkaas. They have the biggest food hall in Kaasland, and every grill in it was broken at least twice.'],
      [E, 'So we repair grills.'], [PA, 'No. Repairing is easy. We are going to GET PAID. That is the trade. Once you can do that, you get the keys.']], () => choice(PA, 'Over the A5, past the chimneys, half an hour. Who drives?', opts, go, 0));
  }
  function keys() { const s = S(); s.pre = 9; try { localStorage.setItem('sm_voorspel', '1'); } catch (e) { /* private mode */ } deps.keys(); }
  // Pa at the passenger window: a line belongs to a place, not to a clock (he pointed at the Hoogovens on the Eddylaan, and had nothing left for the A5).
  // [there or back, where, line]; w: { a5, ring, s (metres from Beverkaas), t (seconds on this kind of road) }
  const on5 = (a, b) => (w) => w.a5 && w.s < a && w.s > b, PATTER = [
    [0, (w) => w.home && w.t > 5, 'Gently, jongen. This van has never been over ninety. Nor have I.'],
    [0, (w) => w.ring && w.t > 4, 'Your mother and I drove this every week. She slept, I sang. She always said she was not asleep.'],
    [0, (w) => w.ring && w.t > 22, 'One thing about today. They will call you brother. That is not a discount, that is a warning.'],
    [0, on5(1130, 850), 'The A5. When I started there was no A5. There was a dike, and a cow with opinions.'],
    [0, on5(680, 500), 'Het Kaasnoordzeekanaal. That ship was already waiting here when you were born.'],
    [0, on5(470, 300), 'You see those chimneys? Hoogovens. They melt iron. Hamdi still gets his shoarma cold in the middle.'],
    [0, on5(270, 120), 'Beverkaas. Half of Kaasland comes here to save two Wilders, and pays five for parking.'],
    [0, on5(110, 0), 'If they offer you tea, drink the tea. But hold on to the bill.'],
    [1, (w) => w.a5 && w.s > 190 && w.s < 420, 'Did you count it? Count it again. I did, twice, while you were looking at the road.'],
    [1, (w) => w.a5 && w.s > 860 && w.s < 1080, 'Brake in time, jongen. At the end it goes sharp, and the A10 does not come to you.'],
    [1, (w) => w.ring && w.t > 5, 'Thirty years this road. I know every lamp post. That one I know personally.'],
    [1, (w) => w.home && w.t > 4, 'When we are home I have something for you. No, not a broodje.']];

  // ---- the town side: owners, the lines at the counters, Pa behind Eddy
  const queueFull = () => (town && town.low ? 4 : 5);
  function syncQueue(o) { if (town) town.queue(o.id, job && job.o === o ? job.q : jobsNow().includes(o.id) ? queueFull() : 2); }
  function nextRoute() { if (!town) return; if (api.shut()) return deps.route(null); for (const o of OWNERS) syncQueue(o); const id = pre() && S().pre === PRE.length ? 'hamdi' : OWNERS.map((o) => o.id).find((k) => owes(k)) || jobsNow()[0]; if (!id) { deps.route(null); return; } const O = town.t.O; deps.route(O.x + OF[id].x + 1.5, O.z + CTR + 1.6, OF[id].shop); }
  function onEnter(t) {
    warmFaces(HOSTS.concat(EXTRAS, OWNERS).map((h) => FACE(h.id)));
    const s = S(); s.visits++; job = null; if (town.close) town.close.enter(); nextRoute(); deps.save();
    if (pre()) { if (!pa) pa = deps.makePa(); if (pa.parent !== town.g) town.g.add(pa); pa.visible = false; trail = [];
      setTimeout(() => dialogue([[PA, s.visits > 1 ? 'There we are again. Hands on your wallet, jongen.' : 'De Bazaar. Since 1980. I sold spice here when it was a shed with a puddle.'], [PA, `Through the tent, straight on to the food hall. ${s.pre === PRE.length ? 'Hamdi' : OF[PRE[Math.min(s.pre, 2)][0]].who} is at the back, where the smoke is not coming from.`]]), 900); }
  }
  function tick(dt) { // from the town's tick, only while Eddy is there
    rondje.tick(dt);
    const P = deps.player.position, riding = deps.riding();
    if (pa) { const on = pre() && !riding; if (on && !pa.visible) { pa.position.set(P.x - town.t.O.x + 1, 0, P.z - town.t.O.z + 0.9); trail = []; } pa.visible = on;
      if (on) { const px = P.x - town.t.O.x, pz = P.z - town.t.O.z, L = trail[trail.length - 1]; if (!L || Math.hypot(L[0] - px, L[1] - pz) > 0.5) trail.push([px, pz]); if (trail.length > 60) trail.shift();
        const d = Math.hypot(px - pa.position.x, pz - pa.position.z); let v = 0;
        if (d > 16) { pa.position.set(px + 0.9, 0, pz + 1.1); trail = []; } else if (d > 1.9 && trail.length) { while (trail.length > 1 && Math.hypot(trail[0][0] - pa.position.x, trail[0][1] - pa.position.z) < 0.4) trail.shift(); const q = trail[0], dx = q[0] - pa.position.x, dz = q[1] - pa.position.z, l = Math.hypot(dx, dz) || 1; v = d > 5 ? 7 : 4; const st = Math.min(l, v * dt); pa.position.x += dx / l * st; pa.position.z += dz / l * st; pa.rotation.y = Math.atan2(dx, dz); } else if (d < 1.9) { trail.length = Math.min(trail.length, 1); pa.rotation.y = Math.atan2(px - pa.position.x, pz - pa.position.z); }
        deps.animate(pa, v, dt); } }
  }
  let wasOn = false, said = new Set(), kind = '', kindT = 0, quiet = 0; function update(dt) { // everywhere: Pa's stories at the wheel
    if (!pre()) return; const on = deps.driving(); if (on !== wasOn) { wasOn = on; said = new Set(); kind = ''; quiet = 0; deps.objective(); }
    const w = on && !deps.busy() ? deps.road() : null; if (!w) return; if (w.k !== kind) { kind = w.k; kindT = 0; } kindT += dt; w.t = kindT; if ((quiet -= dt) > 0) return;
    const back = S().pre > PRE.length ? 1 : 0, i = PATTER.findIndex(([b, at], n) => b === back && !said.has(n) && at(w)); if (i >= 0) { said.add(i); quiet = 6.5; toast('FREDDY SR.', `"${PATTER[i][2]}"`, 5.5); }
  }
  const setTown = (q) => { town = q; rondje.setTown(q); for (const o of OWNERS) syncQueue(o); };
  const objective = () => { if (!pre()) return ''; const s = S(), k = PRE[s.pre]; if (deps.driving()) return s.pre > PRE.length ? 'Home with Pa: the A5 back to the A10, then the Eddylaan.' : 'With Pa to <b>De Bazaar</b> in Beverkaas: the A10 to Knooppunt Westpoort, then the A5 over the canal.'; if (!deps.there()) return s.pre > PRE.length ? 'Pa has something for you. Talk to <b>Freddy Sr.</b>, in front of the warehouse.' : 'Everything is sold. Pa wants to take you on <b>one last round</b>: talk to him in front of the warehouse.'; return k ? `Repair the grill at <b>${OF[k[0]].shop}</b> in the food hall, and get paid (${s.pre}/${PRE.length}).` : s.pre === PRE.length ? 'Back to <b>Hamdi</b> (Piramide Grill): collect what is in the bonnenboekje.' : 'Home with Pa.'; };
  const label = (o) => (owes(o.id) ? `${o.shop} · collect ${fmt(S().debts[o.id].w)}` : jobsNow().includes(o.id) ? `${o.shop} · repair the grill` : `${o.shop} · ${o.who}`);
  const broken = (id) => jobsNow().includes(id);
  for (const h of HOSTS.concat(EXTRAS, OWNERS)) if (deps.faces) deps.faces[h.who] = FACE(h.id); // drawn and talking: tools/portraits/bazaar.js
  const rondje = createRondje({ S, owners: OWNERS.filter((o) => !HOSTS.some((h) => h.id === o.id)), talking: () => deps.talking(), player: deps.player, dialogue, choice, toast, beep, save: () => deps.save(), busy: () => pre() || deps.busy(), riding: () => deps.riding(), faces: deps.faces, place: deps.place, drive: deps.drive, route: (x) => deps.route(x), trust: (id, n) => trust(id, n), arrived: () => nextRoute(), shut: () => api.shut() });
  const settle = (id) => { const d = S().debts[id]; if (!d) return; delete S().debts[id]; earn(d.w); toast('BONNENBOEKJE', `${OF[id].who} paid <b>${fmt(d.w)}</b>. Out of a trash bag, in fives.`, 3.5); deps.save(); deps.objective(); };
  const api = { closeState: () => town && town.close.state(), fmt, settle, debt: (id) => S().debts[id], who: (id) => OF[id].who, day: () => deps.day(), hour: () => deps.hour(), waitUntil: (h) => deps.waitUntil(h), canWait: () => state.step === 'free', fade: deps.fade, place: deps.place, say: deps.say, save: () => deps.save(), route: (x) => deps.route(x), shut: () => !!(town && town.close && town.close.phase()), rondje, host: deps.host, build: (t, w, c) => buildBazaar(t, w, c, api), S, talk, talkPa, label, objective, onEnter, tick, update, setTown, broken, pre, over: () => S().pre === 9, PRE, state: () => ({ job, pa }), jobsNow };
  return api;
}

// ---------------------------------------------------------------- the town
const KIND = { calm: 0.8, smile: 1, mouth: 'laugh', iris: 0x3a2418 }, PAARS = 0x5a2a82, GEEL = 0xf6c93a, CREAM = 0xf2e8d2, STEEL = 0x8a9098;
// t: the town record of js/wijk.js; w: its deps; c: { XG, NECK }; B: createBazaar's api
function buildBazaar(t, w, c, B) {
  const { THREE, scene, kit, lam, signTex, ST, low } = w, { XG, NECK } = c, O = t.O, WH = 0xf4f2ec, X0 = -6, X1 = 152;
  const g = new THREE.Group(), K = kit(), IN = new THREE.Group(), KI = kit(), GL = kit(), RF = new THREE.Group(), KR = kit(), KO = kit(); g.position.set(O.x, 0, O.z); scene.add(g); g.add(IN); g.add(RF); // everything in the town's own coordinates
  let seed = 1980; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = (a) => a[Math.floor(rnd() * a.length)];
  const flat = (x0, x1, z0, z1, m, y, to = g) => { const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0), uv = geo.attributes.uv, k = (x1 - x0) / 200; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * k);
    const p = new THREE.Mesh(geo, m); p.rotation.x = -Math.PI / 2; p.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); p.receiveShadow = true; to.add(p); return p; };
  const board = (lines, wd, h, x, y, z, bg, fg, o = {}) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(wd, h), lam({ map: signTex(lines.map(([tx, size, color]) => ({ t: tx, size, color })), bg, fg, 512, Math.max(64, Math.round(512 * h / wd))) })); m.position.set(x, y, z); m.rotation.order = 'YXZ'; m.rotation.y = o.ry || 0; m.rotation.x = o.rx || 0; (o.to || g).add(m); return m; };
  const solid = (x0, x1, z0, z1) => w.solid(O.x + x0, O.x + x1, O.z + z0, O.z + z1);
  const ball = new THREE.SphereGeometry(1, 8, 6), cone = new THREE.ConeGeometry(1, 1, 8);

  // ---- ground, the neck from the stadsroute, the Montageweg
  flat(XG, X1 + 60, -130, 90, lam({ color: 0x8aa860 }), 0);
  { const quad = (x0, a0, b0, x1, a1, b1, y, m) => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([x0, y, a0, x0, y, b0, x1, y, b1, x1, y, a1], 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 0, 1, (x1 - x0) / 200, 1, (x1 - x0) / 200, 0], 2)); geo.setIndex([0, 1, 2, 0, 2, 3]); geo.computeVertexNormals(); const q = new THREE.Mesh(geo, m); q.receiveShadow = true; g.add(q); };
    quad(XG, -NECK, NECK, X0, -4, 4, 0.02, ST.road);
    for (const s of [-1, 1]) { const a = s * NECK, b = s * (NECK + 4.6), d = s * 4, e = s * 7; quad(XG, Math.min(a, b), Math.max(a, b), X0, Math.min(d, e), Math.max(d, e), 0.012, ST.paveN);
      const q = new THREE.Mesh(new THREE.BoxGeometry(Math.hypot(X0 - XG, NECK - 4), 0.16, 0.18), w.kerbMat); q.position.set((XG + X0) / 2, 0.08, s * (NECK + 4) / 2 + s * 0.1); q.rotation.y = s * Math.atan2(NECK - 4, X0 - XG); g.add(q); solid(XG - 3, X0 - 4, s * (NECK + 0.9), s * 15); K.box(X0 - XG, 0.01, 0.12, WH, (XG + X0) / 2, 0.032, s * 0.22); } }
  flat(X0, X1, -4, 4, ST.road, 0.02); flat(X0, X1, -7, -4, ST.paveN, 0.012); flat(X0, X1, 4, 6.4, ST.paveN, 0.012);
  flat(30, 134, HZ1, -7, lam({ color: 0xa8604a }), 0.011); flat(X0, 30, -14, -7, ST.paveN, 0.01); flat(134, X1, -14, -7, ST.paveN, 0.01); // red brick before the hall
  for (let x = 31; x < 134; x += 2.4) K.box(0.05, 0.012, 6, 0x8a4a38, x, 0.014, -10); for (let z = -12; z > -13; z--) K.box(104, 0.012, 0.05, 0x8a4a38, 82, 0.014, z + 2);
  for (const [a, b, z] of [[X0, 16, 4.1], [22, 42, 4.1], [52, X1, 4.1], [X0, X1, -4.1]]) { const q = new THREE.Mesh(new THREE.BoxGeometry(b - a, 0.16, 0.18), w.kerbMat); q.position.set((a + b) / 2, 0.08, z); g.add(q); }
  for (let x = X0 + 2; x < X1 - 10; x += 4) K.box(2, 0.01, 0.12, WH, x, 0.035, 0);
  for (let i = 0; i < 7; i++) K.box(0.5, 0.012, 7.2, WH, 50 + i * 1.1 + 4.2, 0.034, 0); // the zebra to the entrance
  // the car parks across the road (P0) and the loading bay where the Oofmobiel stands, by the zebra
  flat(X0, X1, 6.4, 25, ST.road, 0.015); flat(42, 52, 4, 7, ST.road, 0.021); flat(16, 22, 4, 6.5, ST.road, 0.021); /* the way in and out of P0 */ for (const x of [42, 52]) K.box(0.14, 0.012, 2.8, 0xf2c31a, x, 0.036, 5.5); K.box(10, 0.012, 0.14, 0xf2c31a, 47, 0.036, 6.9);
  for (let x = X0 + 3; x < 58; x += 2.7) { if (x > 40 && x < 54) continue; if (x < 15.5 || x > 22.5) K.box(0.1, 0.01, 5, WH, x, 0.03, 10); K.box(0.1, 0.01, 5, WH, x, 0.03, 21); }
  const CARS = [[-1.6, 10], [3.8, 10], [9.2, 21], [14.6, 10], [22.7, 21], [28.1, 10], [33.5, 21], [36.2, 10]]; const P0 = []; CARS.slice(0, low ? 4 : 8).forEach(([x, z]) => { const q = w.car(O.x + x, O.z + z, null, z < 15 ? Math.PI / 2 : -Math.PI / 2, true); if (q) P0.push({ g: q, x, z }); }); /* boots to the aisle */
  const pole = (x, z, h = 3) => K.cyl(0.06, 0.06, h, STEEL, x, h / 2, z, 6);
  board([['P0', 90], ['W 5 · hele dag', 30]], 1.9, 1.4, 2, 2.6, 6.9, '#14499a', '#ffffff', { ry: -Math.PI / 2 - 0.17 }); pole(2.15, 6.9, 3.2); // at the kerb, for who drives in
  board([['DE BAZAAR', 60], ['hal · foodcourt  ↖', 30]], 2.8, 1.1, 30, 2.7, 5.4, '#5a2a82', '#f6c93a', { ry: -Math.PI / 2 - 0.17 }); pole(30.15, 5.4, 3.1);
  // the kofferbakmarkt: boots open, tables full of other people's attics
  board([['KOFFERBAKMARKT', 54], ['alles moet weg', 30]], 5, 1.5, 66, 3.1, 8.2, '#f6c93a', '#5a2a82', { ry: Math.PI }); for (const x of [63.8, 68.2]) pole(x, 8.3, 3.8);
  for (let i = 0; i < 9; i++) { const x = 64 + i * 9.4, col = pick([0x2a5a9a, 0xc8102e, 0x8a8e94, 0x2f6a4a, 0x1a1c20, 0xd8b020]), z = 17.5; if (x > 146) break; if (low && i % 2) continue; w.car(O.x + x, O.z + z, col, Math.PI / 2, true); K.box(1.5, 0.07, 1, col, x, 1.75, z - 2.5, 0, 0.75); 
    K.box(4, 0.08, 1, 0xb08a5a, x + 2.6, 0.78, 13.4); for (const a of [-1.8, 1.8]) K.box(0.08, 0.78, 0.9, 0x6a5038, x + 2.6 + a, 0.39, 13.4); for (let j = 0; j < 8; j++) K.box(0.2 + rnd() * 0.25, 0.15 + rnd() * 0.35, 0.2 + rnd() * 0.2, pick([0xd84a7a, 0xf2c31a, 0x3a7ad8, 0xe8e8e0, 0x6a4a2a, 0x2a9a8a]), x + 0.9 + j * 0.46, 0.95, 13.2 + rnd() * 0.5); solid(x + 0.6, x + 4.6, 12.8, 14); }

  // ---- the neighbours on the map: De Souk (west) and the Zwarte Markt (east), shut today
  const shut = (x0, x1, name, sub, bg, fg, col) => { const cx = (x0 + x1) / 2, wd = x1 - x0; K.box(wd, 7, 36, col, cx, 3.5, -32); K.box(wd + 0.5, 0.5, 36.5, 0x6a5a8a, cx, 7.2, -32); for (let x = x0 + 3; x < x1 - 2; x += 5) { K.box(3.2, 3.2, 0.12, 0x9a8a6a, x, 1.6, -13.95); K.cyl(1.6, 1.6, 0.12, 0x9a8a6a, x, 3.2, -13.95, 16, Math.PI / 2); K.box(2.6, 2.9, 0.06, 0x4a4038, x, 1.45, -13.86); }
    board([[name, 64], [sub, 26]], Math.min(13, wd * 0.7), 1.9, cx, 5.9, -13.8, bg, fg); solid(x0, x1, -50, -13.8); };
  shut(-2, 28, 'OOSTERSE MARKT · DE SOUK', 'zondag weer open', '#1f6a6a', '#ffe9b0', 0xe8d4a8); shut(136, 151, 'ZWARTE MARKT', 'alleen zaterdag · écht', '#1a1a1a', '#f6c93a', 0x8a8a84);
  board([['DE BAZAAR', 92], ['SINDS 1980', 44]], 15, 4.6, -2.14, 4.2, -28, '#5a2a82', '#f6c93a', { ry: -Math.PI / 2 }); K.box(0.16, 1, 36.6, 0x5a2a82, -2.05, 0.5, -32); // the first wall you see from the A5
  for (const [x, col] of [[6, 0x2a9a9a], [20, 0xf6c93a]]) { K.geo(new THREE.SphereGeometry(2.6, 14, 8, 0, 6.3, 0, Math.PI / 2), col, x, 7.4, -18, 0, 0, 0, 1, 1.25, 1); K.cyl(0.06, 0.06, 1.4, GEEL, x, 11.2, -18, 5); }
  solid(28, HX0, -50, -13.5).open = true; solid(HX1, 136, -50, -13.5).open = true; for (const x of [31, 133]) { K.box(5.6, 2, 0.06, 0x6a7a6a, x, 1, -13.6); }

  // ---- the hall: floor, walls, and what lifts off (RF): the roof, the front wall with its name, the tent
  flat(HX0, HX1, HZ0, HZ1, lam({ color: 0xa89a86 }), 0.013); for (let x = HX0 + 4; x < HX1; x += 4) KI.box(0.05, 0.012, HZ1 - HZ0, 0x8e8270, x, 0.016, (HZ0 + HZ1) / 2); for (let z = HZ0 + 4; z < HZ1; z += 4) KI.box(HX1 - HX0, 0.012, 0.05, 0x8e8270, (HX0 + HX1) / 2, 0.016, z);
  for (const [z, col] of [[-26.9, 0x9a2438], [-20, 0x5a2a82]]) { KI.box(HX1 - HX0 - 4, 0.014, 2.6, col, 82, 0.022, z); for (const s of [-1.2, 1.2]) KI.box(HX1 - HX0 - 4, 0.014, 0.12, GEEL, 82, 0.03, z + s); } // the red runner of the market street
  KI.box(HX1 - HX0, 8, 0.4, CREAM, 82, 4, HZ0); for (const x of [HX0, HX1]) KI.box(0.4, 8, HZ1 - HZ0, CREAM, x, 4, (HZ0 + HZ1) / 2); KI.box(HX1 - HX0, 0.7, 0.44, PAARS, 82, 7.2, HZ0 + 0.02);
  for (let x = HX0 + 8; x < HX1; x += 16) { KI.box(0.35, 7.6, 0.35, STEEL, x, 3.8, HZ0 + 0.6); for (let k = 0; k < 8; k++) KI.box(0.1, 1.5, 0.1, STEEL, x + k * 2 + 1, 7.3, HZ0 + 0.7, 0, 0, k % 2 ? 0.75 : -0.75); } KI.box(HX1 - HX0, 0.16, 0.16, STEEL, 82, 7.9, HZ0 + 0.7); KI.box(HX1 - HX0, 0.16, 0.16, STEEL, 82, 6.7, HZ0 + 0.7); // the trusses, along the back
  solid(HX0, HX1, HZ0 - 2, HZ0 + 0.3); solid(HX0 - 0.3, HX0 + 0.3, HZ0, HZ1); solid(HX1 - 0.3, HX1 + 0.3, HZ0, HZ1); solid(HX0, DOOR[0], HZ1 - 0.25, HZ1 + 0.25); solid(DOOR[1], HX1, HZ1 - 0.25, HZ1 + 0.25);
  for (const x of [55.9, 59.1]) { K.cyl(0.16, 0.18, 0.9, GEEL, x, 0.45, HZ1 + 5.4, 8); solid(x - 0.16, x + 0.16, HZ1 + 5.2, HZ1 + 5.6); } // no vans in the market, Eddy
  for (const [a, b] of [[HX0, DOOR[0]], [DOOR[1], HX1]]) { KR.box(b - a, 8, 0.4, CREAM, (a + b) / 2, 4, HZ1); KR.box(b - a, 1, 0.5, PAARS, (a + b) / 2, 0.5, HZ1); for (let x = a + 4; x < b - 3; x += 7) { KR.box(3, 2.4, 0.1, 0x4a6a8a, x, 3.2, HZ1 + 0.22); KR.cyl(1.5, 1.5, 0.1, 0x4a6a8a, x, 4.4, HZ1 + 0.22, 14, Math.PI / 2); KR.box(3.6, 0.2, 0.3, GEEL, x, 1.95, HZ1 + 0.25); } } KR.box(HX1 - HX0 + 1, 0.9, 0.7, PAARS, 82, 7.8, HZ1); KR.box(DOOR[1] - DOOR[0], 3.6, 0.4, CREAM, 57.5, 6.2, HZ1);
  for (let i = 0; i < 4; i++) { const d = (HZ1 - HZ0) / 4, z = HZ0 + d * (i + 0.5); for (const s of [-1, 1]) KR.box(HX1 - HX0 + 0.8, 0.25, d / 2 + 0.5, i % 2 ? 0x9a9ea6 : 0xa8acb4, 82, 8.9, z + s * d / 4, 0, s * 0.27); }
  board([['DE BAZAAR', 150], ['S I N D S   1 9 8 0', 44]], 20, 5, 82, 5.4, HZ1 + 0.62, '#5a2a82', '#f6c93a', { to: RF }); board([['FOODCOURT · LAMPEN · GOUD · MODE', 46]], 15, 1.3, 112, 6.1, HZ1 + 0.45, '#f6c93a', '#5a2a82', { to: RF });
  // the tent of the picture: purple and yellow stripes, a wavy edge, WELKOM
  { const z0 = HZ1, z1 = HZ1 + 5.2, x0 = 51.5, x1 = 63.5, n = 12, sw = (x1 - x0) / n; for (let i = 0; i < n; i++) { const x = x0 + sw * (i + 0.5), col = i % 2 ? GEEL : PAARS; KR.box(sw, 0.08, 5.6, col, x, 4.6, (z0 + z1) / 2, 0, 0.3); KR.box(sw, 0.9, 0.08, col, x, 3.4, z1); KR.cyl(sw / 2, sw / 2, 0.08, col, x, 2.95, z1, 10, Math.PI / 2); } for (const x of [x0 + 0.2, x1 - 0.2]) { K.cyl(0.1, 0.1, 3.9, WH, x, 1.95, z1, 8); solid(x - 0.15, x + 0.15, z1 - 0.15, z1 + 0.15); }
    board([['Welkom op', 46, '#ffffff'], ['De Bazaar', 96]], 6.4, 2, 57.5, 5.1, z1 + 0.1, '#5a2a82', '#f6c93a', { to: RF }); for (const x of [x0 - 0.8, x1 + 0.8]) { K.cyl(0.5, 0.36, 0.7, 0xb0542a, x, 0.35, z1 - 0.4, 10); for (let i = 0; i < 6; i++) K.geo(ball, pick([0xd8202a, 0xf2c31a, 0xd84a9a]), x + (rnd() - 0.5) * 0.7, 0.9 + rnd() * 0.2, z1 - 0.4 + (rnd() - 0.5) * 0.7, 0, 0, 0, 0.16, 0.16, 0.16); }
    for (let i = 0; i <= 24; i++) GL.geo(ball, 0xffe9a0, x0 + i * 0.5, 2.5 + 0.35 * Math.abs(Math.sin(i * 0.52)), z1 + 0.15, 0, 0, 0, 0.07, 0.07, 0.07); }

  board([['RONDJE MET EDDY', 60], ['start hier', 36]], 1.7, 0.9, 54.2, 0.95, HZ1 + 3.9, '#5a2a82', '#f6c93a', { rx: -0.25 }); K.box(1.8, 0.06, 0.5, 0x6a4a2a, 54.2, 0.4, HZ1 + 3.75);
  // ---- the market street: shops with their backs to the food court, stalls in the middle
  const SHOPS = [[42, 'ABIBAS', 'drie en een halve streep', '#14499a', 'kleding'], [51, 'NIKKIE', 'gewoon doen, maar goedkoper', '#1a1a1a', 'schoen'], [64, 'LOUIS FETTON', 'handtassen · per kilo', '#5a3a1a', 'tas'], [73, 'GUCCHEESE', 'Milaan · Beverkaas', '#1f5a3a', 'tas'], [82, 'KAASVIN KLEIN', 'onderbroeken 5 voor 10', '#3a3a40', 'kleding'], [95, 'GAME PALEIS', 'KaasStation · nieuw en bijna nieuw', '#3a1a8a', 'game'], [104, 'EXOTIC LAMP', 'mozaïek · uit eigen werkplaats', '#8a2a5a', 'lamp'], [113, 'GSM DOKTER', 'scherm kapot? klaar terwijl u wacht', '#c8102e', 'gsm'], [122, 'GOUDSOUK', '18, 22 en 24 karaat', '#1a4a3a', 'goud']];
  const LC = [0xe8402a, 0x2a8ad8, 0xf2c31a, 0x2aa86a, 0xd84a9a, 0x8a4ae8, 0xff9a3a], CL = [0xc8102e, 0x2a5a9a, 0xf2f2f0, 0x1a1a1a, 0x2f7a4a, 0xf2c31a, 0xd84a7a, 0x8a8e94];
  const lantern = (x, y, z, k = 1) => { const col = pick(LC); GL.geo(ball, col, x, y, z, 0, 0, 0, 0.42 * k, 0.5 * k, 0.42 * k); GL.geo(ball, pick(LC), x, y, z, 0, 0, 0, 0.44 * k, 0.16 * k, 0.44 * k); KI.geo(cone, 0xc8a04a, x, y + 0.58 * k, z, 0, 0, 0, 0.2 * k, 0.3 * k, 0.2 * k); KI.cyl(0.02, 0.02, 1.1 * k, 0x6a5a3a, x, y + 1.2 * k, z, 4); };
  for (const [x, name, sub, bg, kind] of SHOPS) { const a = x - 4.2, b = x + 4.2, zb = -34, zf = -29.4, wall = parseInt(bg.slice(1), 16); KI.box(8.4, 3.2, 0.2, CREAM, x, 1.6, zb); for (const q of [a, b]) KI.box(0.16, 3.2, zf - zb, 0xe2d6bc, q, 1.6, (zb + zf) / 2); KI.box(8.4, 0.02, zf - zb, wall, x, 0.03, (zb + zf) / 2);
    board([[name, 92], [sub, 30]], 7.4, 1.7, x, 3.5, zb + 0.55, bg, bg === '#f6c93a' ? '#1a1a1a' : '#ffffff', { rx: -0.55, to: IN }); solid(a, b, zb - 0.1, zf + 0.1);
    if (kind === 'kleding') for (const z of [-32.6, -30.6]) { KI.box(7, 0.06, 0.06, STEEL, x, 1.7, z); for (let i = 0; i < 22; i++) KI.box(0.1, 1, 0.5, pick(CL), x - 3.3 + i * 0.315, 1.15, z); for (const s of [-3.4, 3.4]) KI.box(0.06, 1.7, 0.06, STEEL, x + s, 0.85, z); }
    if (kind === 'schoen') for (let r = 0; r < 4; r++) { KI.box(7.2, 0.06, 0.5, 0xd8d4cc, x, 0.5 + r * 0.55, -33.4 + (3 - r) * 0.75); for (let i = 0; i < 12; i++) KI.box(0.24, 0.16, 0.42, pick(CL), x - 3.2 + i * 0.58, 0.62 + r * 0.55, -33.4 + (3 - r) * 0.75); }
    if (kind === 'tas') for (let r = 0; r < 3; r++) { KI.box(7.2, 0.06, 0.6, 0xc8b48a, x, 0.5 + r * 0.65, -33.3 + (2 - r) * 1.1); for (let i = 0; i < 9; i++) { const q = x - 3.1 + i * 0.77, y = 0.75 + r * 0.65, z = -33.3 + (2 - r) * 1.1, col = pick([0x5a3a1a, 0x8a5a2a, 0x1f5a3a, 0xc8a04a, 0xa01828]); KI.box(0.5, 0.38, 0.2, col, q, y, z); KI.box(0.05, 0.3, 0.05, col, q - 0.15, y + 0.3, z); KI.box(0.05, 0.3, 0.05, col, q + 0.15, y + 0.3, z); } }
    if (kind === 'game') { for (let i = 0; i < 5; i++) { const q = x - 3.2 + i * 1.6, col = pick(LC); KI.box(0.8, 1.8, 0.7, col, q, 0.9, -32.9); KI.box(0.84, 0.3, 0.9, 0x1a1a1a, q, 1, -32.8); GL.box(0.6, 0.5, 0.04, pick([0x4ae8ff, 0x8aff6a, 0xff6ad8, 0xffe14a]), q, 1.45, -32.5, 0, -0.3); } KI.box(6.6, 0.9, 0.8, 0x3a3a52, x, 0.45, -30.3); for (let i = 0; i < 18; i++) KI.box(0.28, 0.04, 0.38, pick(LC), x - 3.1 + i * 0.365, 0.93, -30.3); }
    if (kind === 'lamp') { for (let i = 0; i < 15; i++) lantern(x - 3.4 + (i % 5) * 1.7, 1.5 + (i % 3) * 0.45, -33 + Math.floor(i / 5) * 1.3, 0.75); for (let i = 0; i < 5; i++) { GL.geo(ball, pick(LC), x - 3.2 + i * 1.6, 1.0, -30, 0, 0, 0, 0.3, 0.25, 0.3); KI.cyl(0.08, 0.16, 0.8, 0xc8a04a, x - 3.2 + i * 1.6, 0.4, -30, 8); } }
    if (kind === 'gsm') { KI.box(6.8, 1, 0.9, 0xe8e8ea, x, 0.5, -30.4); for (let i = 0; i < 16; i++) GL.box(0.16, 0.02, 0.3, pick([0x4ac8ff, 0xffffff, 0x8affc8]), x - 3 + i * 0.4, 1.03, -30.4); for (let i = 0; i < 24; i++) KI.box(0.26, 0.5, 0.05, pick(LC), x - 3.3 + (i % 12) * 0.6, 1.1 + Math.floor(i / 12) * 0.7, -33.8); }
    if (kind === 'goud') { for (const z of [-32.6, -30.4]) { KI.box(7, 0.9, 0.9, 0x6a1a2a, x, 0.45, z); KI.box(7, 0.04, 0.9, 0x1a0a12, x, 0.92, z); for (let i = 0; i < 20; i++) GL.cyl(0.09, 0.09, 0.05, i % 5 ? 0xffc83a : 0xfff0a8, x - 3.3 + i * 0.35, 0.97, z + (i % 2 ? 0.18 : -0.18), 8); } } }
  // the prayer room, in the quiet corner beside the first shop: a closed front, a green door, the shoes in pairs
  { const x0 = 34.15, x1 = 37.75, z = -29.5, cx = (x0 + x1) / 2; KI.box(x1 - x0, 3, 0.16, 0xf6f0e2, cx, 1.5, z); KI.box(x1 - x0, 0.14, 0.3, 0x1f7a6a, cx, 3.02, z); KI.box(1.3, 2.1, 0.06, 0x1f6a5a, cx - 0.7, 1.05, z + 0.1); KI.cyl(0.65, 0.65, 0.06, 0x1f6a5a, cx - 0.7, 2.1, z + 0.1, 16, Math.PI / 2); KI.geo(ball, 0xf6c93a, cx - 0.2, 1.05, z + 0.16, 0, 0, 0, 0.05, 0.05, 0.05);
    for (let i = 0; i < 6; i++) KI.box(0.3, 0.3, 0.03, i % 2 ? 0x2a8a9a : 0xe8dcc0, x0 + 0.25 + i * 0.62, 2.72, z + 0.1, 0, 0, Math.PI / 4); // tiles along the top
    for (const y of [0.3, 0.62]) { KI.box(1.3, 0.05, 0.36, 0x8a5a2a, cx + 0.95, y, z + 0.3); for (let i = 0; i < 4; i++) for (const e of [-0.06, 0.06]) KI.box(0.09, 0.09, 0.26, [0x1a1a1a, 0x5a3a1a, 0xe8e8e8, 0x2a4a7a][(i + (y > 0.5 ? 2 : 0)) % 4], cx + 0.5 + i * 0.3 + e, y + 0.07, z + 0.32); }
    board([['STILTERUIMTE', 70], ['gebedsruimte · schoenen uit', 34]], 2.9, 0.75, cx, 3.5, z + 0.2, '#1f6a5a', '#f6f0e2', { rx: -0.35, to: IN }); solid(x0, x1, -34, z + 0.15); }
  const STANDS = [[41, 'OLIJVEN & NOTEN', 0x2f6a3a], [49.5, 'BRILLEN 2 VOOR 5', 0x2a8a8a], [66, 'TAPIJT ALI', 0x9a2438], [74.5, 'PARFUM 3 VOOR 10', 0xd84a9a], [83, 'KRUIDENBAZAAR', 0xe8862c], [94.5, 'SLOFFEN · SOKKEN', 0x6a4a2a], [103, 'DADELS & VIJGEN', 0x8a5a1a], [111.5, 'KOFFERS', 0x3a3c40], [120, 'KAAS · GEWOON KAAS', 0xd8a020]].map((q) => [...q, -23.4])
    .concat([[41, 'SPEELGOED', 0xc8102e], [49.5, 'PANNEN XXL', 0x3a3c40], [66, 'SJAALS 1 = 2', 0x8a4ae8], [74.5, 'BATTERIJEN', 0x2a5a9a], [83, 'BAKLAVA', 0xb87a1a], [94.5, 'TELEFOONHOESJES', 0x1a8a5a], [103, 'RIEMEN', 0x5a3a1a], [111.5, 'GROENTE 1 KG = 1', 0x2f7a3a], [120, 'GORDIJNEN', 0x9a3a6a]].map((q) => [...q, -16.9]));
  for (const [x, name, col, z] of STANDS) { KI.box(6.4, 0.85, 1.9, 0xb08a5a, x, 0.42, z); KI.box(6.5, 0.3, 2, col, x, 0.75, z); for (let i = 0; i < 6; i++) { KI.box(6.8 / 6, 0.06, 1.3, i % 2 ? WH : col, x - 2.83 + i * 1.133, 2.5, z - 0.9, 0, -0.35); } for (const s of [-3.2, 3.2]) KI.box(0.07, 2.4, 0.07, STEEL, x + s, 1.2, z - 0.9);
    board([[name, 64]], 5.4, 0.7, x, 2.15, z - 0.2, '#' + col.toString(16).padStart(6, '0'), '#ffffff', { rx: -0.3, to: IN }); solid(x - 3.3, x + 3.3, z - 1.1, z + 1.1);
    const tp = col === 0x9a2438 ? [0x9a2438, 0x2a4a7a, 0xc8a04a] : [0xe8862c, 0x8a5a1a, 0xb87a1a].includes(col) ? [0xe8862c, 0xc8302a, 0xd8b020, 0x7a5a2a, 0x8a9a3a] : [0x2f6a3a, 0x2f7a3a].includes(col) ? [0x4a6a2a, 0x2a2a1a, 0xb08a4a, 0xd8b88a] : CL;
    for (let i = 0; i < 12; i++) { const q = x - 2.8 + (i % 6) * 1.12, zz = z + (i < 6 ? 0.1 : 0.65); if ([0xe8862c, 0x8a5a1a, 0xb87a1a, 0x2f6a3a, 0x2f7a3a].includes(col)) { KI.cyl(0.42, 0.36, 0.2, 0xd8c8a0, q, 0.98, zz, 8); KI.geo(cone, pick(tp), q, 1.2, zz, 0, 0, 0, 0.36, 0.34, 0.36); } else if (col === 0x9a2438) KI.cyl(0.14, 0.14, 1, pick(tp), q, 1.05 + (i % 2) * 0.2, z + 0.3, 8, Math.PI / 2); else KI.box(0.7, 0.2 + rnd() * 0.4, 0.45, pick(tp), q, 1.05, zz); } }
  // ---- the food court: five grills (and two that always work) along the back wall, long tables, lanterns over them
  const FOOD = [...OWNERS.map((o) => ({ ...o, o })), { x: 116, shop: 'WOK TO GO', sub: 'Chinees · Thais · Indo', bg: '#a81e1e' }, { x: 126, shop: 'OLIEBOL 365', sub: 'het hele jaar', bg: '#c87a14' }], grills = {};
  const meatG = new THREE.CylinderGeometry(0.34, 0.2, 1.05, 12), meatM = lam({ color: 0x8a4a24 }), rawM = lam({ color: 0xc88a7a }), heatM = new THREE.MeshBasicMaterial({ color: 0xff6a1a }), coldM = lam({ color: 0x3a3030 });
  for (const f of FOOD) { const x = f.x, hw = Math.min(5.8, 5.8), col = parseInt(f.bg.slice(1), 16); KI.box(hw * 2, 1.05, 0.8, 0xd8dade, x, 0.52, CTR); KI.box(hw * 2, 0.5, 0.06, col, x, 0.7, CTR + 0.42); KI.box(hw * 2 + 0.1, 0.06, 0.95, 0xf0f0f0, x, 1.08, CTR); KI.box(0.14, 2.6, 4.6, 0xd8ccb0, x - 6.4, 1.3, -63.2); solid(x - 6.4, x + 6.4, HZ0, CTR + 0.5);
    KI.box(hw * 2, 3.4, 0.1, col, x, 1.9, HZ0 + 0.3); board([[f.shop, 88], [f.sub, 32]], 8.6, 1.7, x, 4.5, HZ0 + 1.1, f.bg, '#ffffff', { rx: -0.45, to: IN });
    for (let i = 0; i < 5; i++) { const q = x - 4.4 + i * 2.2; KI.box(1.7, 1, 0.06, 0xfaf4e4, q, 2.6, HZ0 + 0.5, 0, -0.25); KI.cyl(0.42, 0.42, 0.06, pick([0xd89a4a, 0xa8522a, 0xe8c85a, 0x8a9a3a]), q - 0.3, 2.68, HZ0 + 0.58, 10, Math.PI / 2 - 0.25); KI.box(0.45, 0.16, 0.04, 0xc8102e, q + 0.5, 2.3, HZ0 + 0.66, 0, -0.25); } // the photo menu
    KI.box(hw * 2 - 0.6, 0.95, 0.8, 0xb8bcc2, x, 0.48, HZ0 + 1.2); KI.box(2.2, 0.3, 0.6, 0x9ac0d0, x - 3.4, 1.25, CTR); for (let i = 0; i < 6; i++) KI.box(0.3, 0.1, 0.42, pick([0x8ab83a, 0xd8402a, 0xf2e8c8, 0xc8a04a, 0xa83a5a]), x - 4.3 + i * 0.36, 1.14, CTR);
    const gx = x + 1.6; KI.box(1.1, 0.1, 0.8, STEEL, gx, 1.16, CTR - 0.05); KI.box(0.1, 1.6, 0.7, 0x6a6e74, gx - 0.55, 1.95, CTR - 0.1); KI.box(0.1, 1.6, 0.7, 0x6a6e74, gx + 0.55, 1.95, CTR - 0.1); KI.box(1.2, 0.1, 0.8, STEEL, gx, 2.78, CTR - 0.1); KI.cyl(0.03, 0.03, 1.6, 0xd8dade, gx, 1.95, CTR, 6); // the grill
    if (f.o) { const meat = new THREE.Mesh(meatG, meatM), heat = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.3), heatM); meat.position.set(gx, 1.95, CTR); heat.position.set(gx, 1.95, CTR - 0.44); IN.add(meat, heat); grills[f.id] = { meat, heat, on: true, x }; } else { KI.geo(meatG, 0xa85a2a, gx, 1.95, CTR); GL.box(0.9, 1.3, 0.02, 0xff8a2a, gx, 1.95, CTR - 0.44); } }
  const SKIN = [0xf0cdb4, 0xd8a67e, 0xb87a52, 0x8a5a3a, 0xe8bc98, 0xc48a5e], HAIR = [0x1a1410, 0x2a1c12, 0x6a4a2a, 0xe0c88a, 0x9a9a96, 0x141414], HEAD = new THREE.SphereGeometry(1, 7, 5), TORSO = new THREE.CylinderGeometry(0.17, 0.2, 0.52, 7, 1, true);
  // until the painted crowd is baked (js/drukte.js) these simple figures stand in, in kits of their own
  let roll = 77; const dice = () => (roll = (roll * 48271) % 2147483647) / 2147483647, taken = []; // (a die of its own: the rest of the hall stays as it was)
  const KC = kit(), KCO = kit(), OUT = new THREE.Group(), stub = [], drukte = createDrukte(THREE, { low, rnd: dice, done: () => { for (const m of stub) { if (m.parent) m.parent.remove(m); m.geometry.dispose(); } stub.length = 0; } });
  const eater = (x, z, s) => { drukte.add(IN, x, z + s * 0.06, s > 0 ? Math.PI : 0, { sit: true, k: 0.97 + rnd() * 0.06 }); const KI = KC; const shirt = pick(CL), skin = pick(SKIN), sc = rnd() < 0.3; KI.geo(TORSO, shirt, x, 0.78, z, s * 0.1, 0, 0, 1, 1, 0.75); KI.geo(HEAD, skin, x, 1.2, z, 0, 0, 0, 0.115, 0.14, 0.125); KI.geo(HEAD, sc ? pick(CL) : pick(HAIR), x, 1.235, z + s * 0.025, 0, 0, 0, 0.13, 0.13, 0.135); KI.box(0.3, 0.14, 0.42, pick([0x2a3a5a, 0x1a1a1a, 0x6a5a4a]), x, 0.5, z - s * 0.2); for (const a of [-0.2, 0.2]) KI.box(0.08, 0.08, 0.36, shirt, x + a, 0.84, z - s * 0.24, 0, s * 0.25); };
  const ROWS = low ? [-50.6, -45, -39.5] : [-50.6, -46.9, -43.2, -39.5]; for (const z of ROWS) for (let x = 37.5; x < 129; x += 4) { if (x > 54.5 && x < 60.5) continue; if (x > 87.5 && x < 92) continue; // the two ways through from the market street
    KI.box(3, 0.06, 0.85, 0xe8dcc0, x, 0.74, z); KI.box(0.1, 0.72, 0.5, 0x4a4a50, x - 1.1, 0.36, z); KI.box(0.1, 0.72, 0.5, 0x4a4a50, x + 1.1, 0.36, z); for (const s of [-1, 1]) { KI.box(3, 0.05, 0.34, 0x8a5a34, x, 0.44, z + s * 0.78); KI.box(0.08, 0.42, 0.3, 0x4a4a50, x - 1, 0.21, z + s * 0.78); KI.box(0.08, 0.42, 0.3, 0x4a4a50, x + 1, 0.21, z + s * 0.78); for (const a of [-0.95, 0, 0.95]) if (rnd() < (low ? 0.4 : 0.66)) { eater(x + a, z + s * 0.72, s); KI.box(0.34, 0.03, 0.26, 0xf2f2f0, x + a, 0.785, z + s * 0.22); KI.box(0.2, 0.07, 0.12, pick([0xd89a4a, 0xa8522a, 0xe8c85a]), x + a, 0.82, z + s * 0.22); } }
    solid(x - 1.5, x + 1.5, z - 0.98, z + 0.98); }
  for (const z of low ? [-45] : [-46.9, -39.5]) for (let x = 39.5; x < 128; x += low ? 8 : 4) { if (x > 54 && x < 61) continue; lantern(x, 3.5 + 0.35 * Math.sin(x * 1.7), z, 1.3); } // where nobody walks under them
  for (const x of [47.5, 79.5, 111.5]) board([['EXOTIC LAMP', 60]], 3, 0.6, x, 3.9, -43.2, '#8a2a5a', '#ffe9b0', { rx: -0.35, to: IN });
  // the crowd that stands and looks: figures in the kit, so a hundred of them cost one draw a tile. They face what they are looking at
  const LEG = new THREE.CylinderGeometry(0.075, 0.07, 0.86, 5, 1, true), ARM = new THREE.CylinderGeometry(0.05, 0.045, 0.5, 5, 1, true), BAGS = [0x2a5a9a, 0xf2f2f0, 0xc8102e, 0x5a2a82, 0x1f5a3a], RNG = new THREE.CylinderGeometry(0.2, 0.3, 0.95, 7, 1, true), BOX = new THREE.BoxGeometry(1, 1, 1);
  const bag = (x, z, ry, Q) => { const c = pick(BAGS), cs = Math.cos(ry), sn = Math.sin(ry); Q.box(0.12, 0.3, 0.27, c, x, 0.5, z, ry); Q.box(0.126, 0.07, 0.276, WH, x, 0.52, z, ry); for (const e of [-0.06, 0.06]) Q.box(0.015, 0.16, 0.015, 0x3a3026, x + e * sn, 0.72, z + e * cs, ry); }; // a shopping bag at the right hand
  const stander = (x, z, ry, Q = KC) => { const kid = rnd() < 0.12, k = kid ? 0.62 : 0.93 + rnd() * 0.12, cs = Math.cos(ry), sn = Math.sin(ry), P = (a, b) => [x + a * cs + b * sn, z - a * sn + b * cs], shirt = pick(CL), skin = pick(SKIN), long = !kid && rnd() < 0.22, scarf = rnd() < 0.24, pants = pick([0x2a3a5a, 0x1a1a1a, 0x6a5a4a, 0x4a4e56]); if (Q === KC || Q === KCO) drukte.add(Q === KC ? IN : OUT, x, z, ry, { kid, k: kid ? 0.66 : k });
    const add = (geo, col, a, y, b, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) => { const [u, v] = P(a * k, b * k); Q.geo(geo, col, u, y * k, v, rx, ry, rz, sx * k * 1.2, sy * k, sz * k * 1.2); };
    if (long) add(RNG, shirt, 0, 0.5, 0); else for (const e of [-0.09, 0.09]) add(LEG, pants, e, 0.43, 0); add(TORSO, shirt, 0, 1.12, 0, 1.05, 1.1, 0.8); for (const e of [-1, 1]) add(ARM, shirt, e * 0.24, 1.1, 0.06, 1, 1, 1, -0.3, e * 0.12);
    add(HEAD, skin, 0, 1.56, 0.01, 0.12, 0.155, 0.13); add(HEAD, scarf ? pick(CL) : pick(HAIR), 0, 1.6, -0.02, 0.13, scarf ? 0.16 : 0.125, 0.135); if (!kid && rnd() < 0.55) { if (Q === KC || Q === KCO) bag(...P(-0.34, 0.1), ry, Q === KC ? KI : KO); else add(BOX, pick(BAGS), 0.3, 0.66, 0.08, 0.26, 0.32, 0.12); } };
  const stand = (x, z, ry) => { if (SPOTS.some(([a, b]) => Math.hypot(a - x, b - z) < 1.15) || taken.some(([a, b]) => Math.hypot(a - x, b - z) < 0.62)) return; taken.push([x, z]); stander(x, z, ry); solid(x - 0.2, x + 0.2, z - 0.2, z + 0.2); }, N = low ? 0.45 : 1, UP = Math.PI;
  for (const [x] of SHOPS) for (let i = 0; i < 5; i++) if (rnd() < N * 0.85 && Math.abs(i - 2) > 0) stand(x - 3.4 + i * 1.7 + rnd() * 0.5, -28.7 + rnd() * 0.5, UP + (rnd() - 0.5) * 0.8); // at the shops, the middle left free for Eddy
  for (const [x, , , z] of STANDS) for (let i = 0; i < 4; i++) if (rnd() < N * 0.8) stand(x - 2.6 + i * 1.7 + rnd() * 0.5, z + 1.55 + rnd() * 0.3, UP + (rnd() - 0.5) * 0.9);
  for (const x of [115.2, 117, 124.6, 126.2, 127.6]) for (let i = 0; i < (low ? 2 : 4); i++) stand(x + Math.sin(i * 2 + x) * 0.2, CTR + 1.5 + i * 0.95, UP + (rnd() - 0.5) * 0.4); // the lines at the two that always work
  for (let i = 0; i < 16 * N; i++) { const a = rnd() * 6.28, x = pick([38, 46, 52, 70, 78, 86, 99, 107, 124]) + rnd() * 2, z = pick([-54.6, -35.9]); stand(x, z, a); stand(x + 0.75 * Math.sin(a), z + 0.3, a + UP); } // two people, one conversation
  for (let i = 0; i < 26 * N; i++) { const x = 36 + rnd() * 94; if (Math.abs(x - 57.5) < 4 || Math.abs(x - 64.6) < 1.8) continue; stander(x, -8 - rnd() * 3.6, rnd() * 6.28, KCO); } // and outside on the bricks
  for (const x of [57.5, 90.5]) for (const z of [-36, -52]) { KI.cyl(0.3, 0.24, 0.9, 0x3a3c40, x + 2.3, 0.45, z, 10); } // bins
  const pools = []; for (let x = 42; x < 130; x += 12) for (const z of [-56, -45, -26, -20]) pools.push([x, z]); if (w.lampPool) w.lampPool(pools, IN);

  // ---- lamps, trees, flags, the way out
  const KL = kit(); for (let x = 18; x < X1; x += 24) w.lamp(O.x + x, O.z - 6.6, KL); { const m = KL.build(); if (m) { m.position.set(0, 0, 0); scene.add(m); tileMesh(THREE, m, 32); } }
  const KT = kit(); for (const x of [34, 42, 70, 78, 94, 102, 118, 126]) w.tree(O.x + x, O.z - 9, 0.6, KT); for (let x = 0; x < X1; x += 13) w.tree(O.x + x, O.z + 27.5, 0.8, KT); { const m = KT.build(); if (m) { m.castShadow = !low; scene.add(m); tileMesh(THREE, m, 32); } }
  for (const [i, x] of [38, 45, 66, 97, 125].entries()) { K.cyl(0.05, 0.07, 7, WH, x, 3.5, -7.6, 6); K.box(1.3, 2.2, 0.04, i % 2 ? GEEL : PAARS, x + 0.7, 5.7, -7.6); }
  K.box(0.3, 1, 30, 0x6a7a6a, X1 + 0.4, 0.5, 10); K.box(0.3, 1, 11, 0xc8302a, X1 - 1, 0.5, 0); // the road ends at the barrier
  { const z = -NECK - 1.2; board([['A5  ↑', 74], ['Kaasland · alle richtingen', 30]], 2.8, 1.1, -14, 2.8, z + 1.2, '#14499a', '#ffffff', { ry: Math.PI / 2 - 0.17 }); pole(-14.1, z + 1.2, 3.3); } // for who drives out west
  board([['Montageweg', 60]], 2, 0.5, -3, 2.6, 5.2, '#14499a', '#ffffff', { ry: -Math.PI / 2 - 0.17 }); pole(-2.9, 5.2, 2.8);
  w.halte().place(g, { x: XG + 16.5, z: -4.5, dir: -1, len: 10, w: 2.4, kerb: 3.4 });
  const glow = new THREE.MeshBasicMaterial({ vertexColors: true });
  const put = (q, to, m, sh = true) => { const r = q.build(m); if (!r) return; r.castShadow = sh && !low; if (m) { r.castShadow = false; r.receiveShadow = false; } to.add(r); tileMesh(THREE, r, 32); };
  K.box(2, 0.08, 0.5, 0x8a5a2a, 64.6, 0.46, -9.9); K.box(2, 0.4, 0.07, 0x8a5a2a, 64.6, 0.78, -10.14); for (const a of [-0.8, 0.8]) K.box(0.08, 0.46, 0.44, 0x3a3c40, 64.6 + a, 0.23, -9.9); solid(63.6, 65.6, -10.2, -9.65); // the bench by the tent: js/sluiting.js
  g.add(OUT); put(KO, OUT); for (const [q, to] of [[KC, IN], [KCO, OUT]]) { const m = q.build(); if (m) { m.castShadow = !low; to.add(m); stub.push(m); } } put(K, g); put(KI, IN); put(GL, IN, glow); put(KR, RF);

  // ---- who is there: an owner behind each grill, the line in front, some shoppers on the move (all asleep from 34 m)
  const folk = {}, walkers = [], QZ = CTR + 1.7;
  const person = (sd, opt, x, z, ry) => { const p = w.person(sd, opt); IN.add(p); p.position.set(x, 0, z); p.rotation.y = ry; return p; };
  OWNERS.forEach((o, i) => { const f = folk[o.id] = { x: o.x, n: 0, q: [], owner: (() => { const p = B.host(mk({ ...KIND, ...o.look })); IN.add(p); p.position.set(o.x + 0.2, 0, CTR - 1); return p; })() }; for (let k = 0; k < (low ? 4 : 5); k++) { const q = kit(); stander(0, 0, 0, q); const m = q.build(); m.castShadow = !low; m.position.set(o.x - 1.4, 0, QZ + k * 0.95); IN.add(m); f.q.push(m); drukte.single(m); }
    w.addInteract({ pos: () => new THREE.Vector3(O.x + o.x + 0.9, 0, O.z + QZ - 0.3), r: 1.9, enabled: () => w.hereTown() === t && !w.busy() && !w.riding() && !B.rondje.on() && !B.shut(), label: () => B.label(o), act: () => B.talk(o) }); });
  for (let i = 0; i < (low ? 3 : 7); i++) walkers.push({ p: person(600 + i * 7, {}, 44 + i * 11, i % 2 ? -26 : -27.3, 0), dir: i % 2 ? 1 : -1, v: 1 + rnd() * 0.5, stop: 0 });
  // the shops: a word at the counter
  const SAY = { ABIBAS: ['"Original, brother! Look: one, two, three, and a bit."', 'Trainingspak (W 25)', 25, 'It fits. The sleeves are not the same length, but neither are Eddy\'s plans.'], NIKKIE: ['"Real leather. Real. It was a very real sofa."', 'Gympen (W 20)', 20, 'Left: 43. Right: also 43, emotionally.'], 'LOUIS FETTON': ['"For your mother? For your wife? For both? Two is cheaper."', 'Handtas (W 30)', 30, 'The zip is a drawing. A very good drawing.'], GUCCHEESE: ['"Straight from Milaan. Milaan is my cousin."', 'Riem (W 15)', 15, 'The belt has eleven holes and one of them is for the belt.'], 'KAASVIN KLEIN': ['"Five for ten. Ten for fifteen. Please, take twenty."', 'Vijf onderbroeken (W 10)', 10, 'The elastic says KAASVIN all the way round. Eddy feels like a brand.'],
    'GAME PALEIS': ['"KaasStation 2, with the box! What is IN the box I cannot promise."', 'Game zonder hoesje (W 15)', 15, '"Grand Theft Kaas: Beverkaas". The disc says FIFA.'], 'EXOTIC LAMP': ['"Each one by hand, each one different. Like my cousins."', 'Mozaïeklamp (W 40)', 40, 'Eddy has no idea where to hang it. He loves it.'], 'GSM DOKTER': ['"Screen? Battery? Ear full of shoarma sauce? Ten minutes."', 'Telefoon schoonmaken (W 10)', 10, 'Out came: garlic sauce, sand, half a pistachio. Eddy can hear his father again. Hm.'], GOUDSOUK: ['"For you, special price. For everybody, special price. But for you I say it softly."', 'Only look', 0, 'It shines so much that Eddy checks whether his wallet is still there. It is. It is empty. Like a register.'] };
  const stop = (x, z, name) => w.addInteract({ pos: () => new THREE.Vector3(O.x + x, 0, O.z + z), r: 1.7, enabled: () => w.hereTown() === t && !w.busy() && !w.riding() && !B.rondje.on() && !B.shut(), label: () => { const h = B.rondje.keeper(name); return `${name} · ${B.rondje.known(h) ? h.who : 'even kijken'}`; }, act: () => { const [hi, it0, c0, out] = SAY[name], h = B.rondje.met(name), cost = h ? Math.ceil(c0 * 0.8) : c0, it = h && c0 ? it0.replace(`W ${c0}`, `W ${cost}, for you`) : it0; const K = B.rondje.keeper(name); w.choice(K ? K.who : name, hi, [it, ...(K ? [`Chat with ${K.who}`] : []), 'Tot ziens'], (i) => { if (i === 1 && K) return B.rondje.chat(K.id); if (i) return; if (cost && w.money() < cost) return w.toast(name, 'Not enough Wilders. "I keep it for you till five o\'clock."', 2.5); if (cost) w.addMoney(-cost); w.beep(880, 0.06, 'triangle', 0.04); w.toast(name, out, 3.6); }); } });
  for (const [x, name] of SHOPS) stop(x, -28.2, name);

  // the people of the round (js/rondje.js) by their shops, and the board at the tent where it starts
  const hosts = HOSTS.concat(EXTRAS).filter((h) => h.at).map((h) => { const p = B.host(mk({ ...KIND, ...h.look })); IN.add(p); p.position.set(h.at[0], 0, h.at[1]); p.visible = false; solid(h.at[0] - 0.22, h.at[0] + 0.22, h.at[1] - 0.22, h.at[1] + 0.22); return { p, h }; });
  for (const { h } of hosts) if (!SHOPS.some((q) => q[1] === h.shop)) w.addInteract({ pos: () => new THREE.Vector3(O.x + h.at[0], 0, O.z + h.at[1] + 0.8), r: 1.7, enabled: () => w.hereTown() === t && !w.busy() && !w.riding() && !B.rondje.on() && !B.shut(), label: () => `${h.shop} · ${B.rondje.known(h) ? h.who : 'say hello'}`, act: () => B.rondje.chat(h.id) }); // Khadija and Hadj Mustafa have no till of their own
  w.addInteract({ pos: () => new THREE.Vector3(O.x + 55, 0, O.z - 8.4), r: 2, enabled: () => w.hereTown() === t && !w.busy() && !w.riding() && !B.rondje.on() && !B.shut() && !B.pre(), label: () => 'Rondje met Eddy', act: () => B.rondje.offer() });
  const at = () => { const p = w.player.position; return [p.x - O.x, p.z - O.z]; };
  t.indoor = () => { if (w.riding() || (town.close && town.close.phase() >= 1)) return false; const [x, z] = at(); return x > HX0 - 1 && x < HX1 + 1 && z < HZ1 + (x > 51 && x < 64 ? 5.4 : -0.1) && z > HZ0 - 1; };
  const show = (f) => { const n = f.n; f.q.forEach((p, i) => { p.userData.want = i < n; }); };
  const raw = hosts.map(({ h, p }) => [p, h.at ? h.at[0] : p.position.x, h.at ? h.at[1] : p.position.z]).concat(OWNERS.map((o) => [folk[o.id].owner, o.x, CTR - 1]));
  const town = { t, g, low, drukte, raw, ready(id) { const q = hosts.find((k) => k.h.id === id) || (folk[id] && { p: folk[id].owner }); if (q) finishNow(q.p); }, /* built by the time Eddy gets there */ fix(id, on = true) { const G = grills[id]; if (!G) return; G.on = on; G.meat.material = on ? meatM : rawM; G.heat.material = on ? heatM : coldM; }, queue(id, n) { const f = folk[id]; if (!f) return; f.n = n; show(f); town.fix(id, !B.broken(id)); } };
  town.close = createSluiting({ w, t, g, IN, kit, hosts, folk, cars: P0, crowd: [OUT], XG, B });
  B.setTown(town);
  const DOF = 34, near = (x, z, px, pz) => Math.abs(x - px) < DOF && Math.abs(z - pz) < DOF;
  let clk = 0; t.tick = (dt) => { if (!drukte.ready) drukte.step(); town.close.tick(dt); if (town.close.phase() >= 1) { RF.visible = true; IN.visible = false; return B.tick(dt); } const [px, pz] = at(), inn = t.indoor(); RF.visible = !inn; IN.visible = inn || (pz < 6 && Math.abs(px - 57.5) < 24);
    if (inn && raw.length) { const i = raw.findIndex(([, x, z]) => Math.hypot(x - px, z - pz) < 13); if (i >= 0) finishNow(raw.splice(i, 1)[0][0]); } // nobody talks before he is there: who Eddy comes near is built first, one a frame
    for (const o of OWNERS) { const f = folk[o.id], G = grills[o.id], on = inn && near(f.x, CTR, px, pz); if (G.on) G.meat.rotation.y += dt * 1.1; f.owner.visible = on; if (on) { const look = near(f.x, CTR, px, pz) && Math.hypot(px - f.x, pz - CTR) < 4; f.owner.rotation.y = look ? Math.atan2(px - f.owner.position.x, pz - f.owner.position.z) : 0; w.animate(f.owner, 0, dt); } f.q.forEach((p, i) => { const go = p.userData.want; p.visible = on && (go || p.userData.leave > 0);
        const hx = f.x - 1.4 + Math.sin(i * 2.1 + f.x) * 0.18, hz = QZ + i * 0.95; if (!go && p.visible) { p.userData.leave -= dt; p.position.z += dt * 2; p.position.x -= dt * 1.2; p.rotation.y = -0.55; p.position.y = Math.abs(Math.sin(p.position.z * 4)) * 0.05; } else if (go) { if (!p.userData.leave) p.userData.leave = 2; p.position.set(hx, 0, hz); if (on) { clk += dt * 0.2; p.rotation.y = Math.PI + Math.sin(i + f.x) * 0.25 + Math.sin(clk * 1.3 + i * 2) * 0.16; p.rotation.z = Math.sin(clk * 1.9 + i * 3) * 0.03; } } if (go) p.userData.leave = 2; }); }
    for (const { p } of hosts) { const dx = px - p.position.x, dz = pz - p.position.z, on = inn && Math.abs(dx) < DOF && Math.abs(dz) < DOF; p.visible = on; if (on) { const a = Math.hypot(dx, dz) < 5 ? Math.atan2(dx, dz) : 0; p.rotation.y += Math.atan2(Math.sin(a - p.rotation.y), Math.cos(a - p.rotation.y)) * Math.min(1, dt * 5); w.animate(p, 0, dt); } }
    for (const q of walkers) { const p = q.p, on = inn && near(p.position.x, p.position.z, px, pz); p.visible = on; if (q.stop > 0) q.stop -= dt; else { const nx = p.position.x + q.dir * q.v * dt; if (nx < 38 || nx > 126) q.dir = -q.dir; else if (Math.hypot(nx - px, p.position.z - pz) < 0.9) q.stop = 0.8; else p.position.x = nx; if (rnd() < dt * 0.06) q.stop = 2 + rnd() * 3; } if (on) { p.rotation.y = q.stop > 0 ? Math.PI : q.dir > 0 ? Math.PI / 2 : -Math.PI / 2; w.animate(p, q.stop > 0 ? 0 : q.v, dt); } }
    B.tick(dt); };
  t.rect = { x0: XG - 8, x1: X1 - 1.6, z0: HZ0 + 0.4, z1: 25 }; t.vanAt = { x: 47, z: 5.5 }; t.footAt = { x: 57.5, z: -5.4, ry: Math.PI }; /* over the zebra already, facing the tent: not behind the van with a hand on its door */ t.driveAt = { x: -12, z: 1.9 }; t.oprit = { x: XG + 18, z: -3.5 }; t.seam = { x: O.x + XG, z: O.z, h: Math.PI / 2 };
  t.lines = [{ x0: X0, x1: X1 - 8, lanes: [-1.9, 1.9], walks: [-5.5, 5.2] }]; t.spins = []; t.indoorCam = [10.4, 11.6]; t.talkOff = [0, 0, 0]; /* x, z towards who Eddy talks to, and how far the camera stands aside */ t.hall = { x0: O.x + HX0, x1: O.x + HX1, z0: O.z + HZ0, z1: O.z + HZ1 };
  t.shops = { 'De Bazaar': { door: { x: O.x + 57.5, z: O.z + HZ1 + 2 }, kerb: { x: O.x + 47, z: O.z + 5.5 }, w: 7 } };
}
