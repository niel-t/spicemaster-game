import { M } from './schaal.js';
import { hhmm } from './klok.js';
// Nabil's loans (2026-12-19, the game's owner: "Nabil wants to borrow money at extreme high interest and then suddenly calls
// Eddy saying he has money NOW and wants to make an appointment, and later he texts again saying that it is already gone.
// This happens a couple of times and then he pays."). Nabil sits at the card table in Shoarma Schmatzel (main.js). He
// borrows the loan amount and promises four times back. From the next day on he phones out of the blue: "I have your
// money. NOW. Schmatzel's at 16:00." Then it is gone again: a WhatsKaas text before the hour (a horse, a cousin's wedding,
// a Kapsalon franchise, The Russian...), or he sits at the table with a new excuse when Eddy comes, or he texts afterwards
// that he waited five minutes. Two or three times (seeded per loan), then a real call, and at the table he pays the
// promised four times with a toast. Pa texts about it (js/chats.js). Missing an appointment costs nothing: the story just
// moves on. The next loan is twice as big, up to CAP.
// state.loan = { amount, out, at (raids, old rule), x (times back), seed, f (fake calls this loan), n (made), next (day of
//   the next call), ap: { d, h, fate: 'text'|'table', tx, rung } | null, ready (the real call came), ex (excuses told),
//   paid (loans paid back), paidDay }. A loan lent before 2026-12-19 ("back double after two raids") gets x 2 and one call.
// deps: state, econ, klok(), phone(), chats(), dialogue, choice, toast, beep, addMoney, busy(), route(), save()

export const CAP = 16000 * M; // W 10.000 doubles to W 160.000 and stops there: four times back on an ever-doubling loan prints money
const IMG = './assets/face_nabil.jpg', NT = 'Nabil (telefoon)';
const EXCUSES = [
  { sms: ['eddy sorry', 'it is gone already', 'a horse. Vliegende Hollander, 40 to 1', 'he was flying eddy. then he stopped', 'next week wallah'],
    say: ['There was a horse. Vliegende Hollander. Forty to one, Eddy. FORTY.', 'He was flying. Then, in the last bend, he remembered he is a horse.'] },
  { sms: ['eddy my cousin is getting married', 'surprise wedding', 'surprise also for me', 'the envelope eddy. you understand', 'your money is in the envelope. next week wallah'],
    say: ['My cousin got married. Today. Nobody told me, also not the bride, I think.', 'You cannot go to a wedding with an empty envelope, Eddy. Your money is in the envelope. It looked very good there.'] },
  { sms: ['eddy BIG news', 'i invested your money', 'KAPSALON NABIL. franchise', 'is a sure thing', 'the first one opens monday. or the monday after', 'you get it back five times. no six'] ,
    say: ['I invested it. For you. Kapsalon Nabil, a franchise. Sure thing.', 'The first one opens Monday. Or the Monday after. Then you get six times back. Five. Four. Four is fine.'] },
  { sms: ['eddy small problem', 'The Russian wanted his money first', 'you do not say no to The Russian', 'nobody says no eddy', 'next week. Nabil always pays'],
    say: ['The Russian came by. He wanted his money first. You do not say no to The Russian.', 'Nobody says no to The Russian, Eddy. I said "maybe". Look at my face, that is what maybe costs.'] },
  { sms: ['eddy sorry, it is gone already', 'the cards', 'Tony had four kings', 'who has four kings eddy. WHO', 'next week, wallah'],
    say: ['The cards, Eddy. Tony had four kings. FOUR. Who has four kings?', 'Tony, I am not talking to you. Do not look at me.'] },
  { sms: ['eddy my mother needs a new kitchen', 'what can i do', 'is my mother', 'the old one is from 1984. like my debts', 'next week wallah'],
    say: ['My mother needed a new kitchen. What can I do, she is my mother.', 'It is a beautiful kitchen, Eddy. You can come and eat in it. Not today. Next week.'] },
  { sms: ['eddy i bought 40 lottery tickets', 'with your money', 'for you. a gift', 'we lost. both of us', 'next week wallah'],
    say: ['I bought lottery tickets. Forty. With your money, for you. A gift.', 'We lost, Eddy. Together. That is friendship.'] },
];
const OPEN = [
  'Eddy! Eddy! I have your money. NOW. Cash. Come to Schmatzel\'s at {t}.',
  'Eddy, it is Nabil. Listen. I won. I WON. Your money, {x}. Schmatzel\'s, {t}. Cash.',
  'Eddy habibi! Cash in my hand. I am looking at it right now. Schmatzel\'s at {t}, wallah.',
  'Eddy! Do not say anything. Your money. Here. Now. Come to Schmatzel\'s at {t}. Bring a bag, it is a lot.',
];
const CLOSE = ['Nabil always pays. {t}. Schmatzel\'s. Do not be late, money gets bored.', '{t}, Eddy. Not {t1}. Money does not wait for nobody. Except for me, it waits for me.', 'Serious like a heart attack. {t}. Bye bye.'];
const PATIENCE = ['Patience, my friend. The cards need time to warm up.', 'You will get it back. Four times. Nabil always pays. Ask anyone at this table.', 'Shh, shh. I am on a streak. I call you, Eddy. I CALL you.'];

export function createNabil(d) {
  const { state, econ } = d;
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];
  const fmt = (n) => 'W ' + Math.round(n).toLocaleString('nl-NL');
  const day = () => econ.ensure().day | 0;
  const times = (x) => (x === 4 ? 'four times' : x === 2 ? 'double' : x + ' times');
  function S() { // the loan, with the 2026-12-19 fields filled in (old saves: a loan already out under the double-after-two-raids rule)
    const L = state.loan && typeof state.loan === 'object' ? state.loan : (state.loan = { amount: 1000 * M, out: false, at: 0 });
    if (!(L.amount > 0)) L.amount = 1000 * M;
    if (L.out && L.x == null) Object.assign(L, { x: 2, f: 1, n: 0, next: day(), seed: (Math.random() * 1e9) >>> 0 });
    if (L.ap && typeof L.ap !== 'object') L.ap = null;
    return L;
  }
  const hash = (L, k) => { let x = ((L.seed | 0) + Math.imul(k + 1, 2654435761)) >>> 0; x ^= x >>> 16; x = Math.imul(x, 0x45d9f3b) >>> 0; x ^= x >>> 16; return x / 4294967296; };
  const excuse = (L) => { const order = EXCUSES.map((_, i) => i).sort((a, b) => hash(L, 100 + a) - hash(L, 100 + b)); return EXCUSES[order[(L.n | 0) % order.length]]; };
  const hour = () => { const k = d.klok && d.klok(); return k ? k.hour() : 12; };

  // ---------------------------------------------------------------- after a fake appointment: the next call in a day or two
  function close(L) {
    L.ap = null; L.n = (L.n | 0) + 1; L.ex = (L.ex | 0) + 1; L.next = day() + 1 + (hash(L, 30 + L.n) < 0.35 ? 1 : 0);
    if (L.n === 1 && d.chats && d.chats()) d.chats().text('freddy', rnd([['NABIL ZEGT DAT HIJ JE GELD HEEFT?', 'NABIL HEEFT NOOIT GELD', 'HIJ HEEFT EEN BAKFIETS EN EEN MENING', 'PA'], ['SHOOKI ZEGT DAT NABIL JE BELT', '"IK HEB HET GELD"', 'HAHAHA', 'חמור', 'PA']]), 'nabil');
    d.save();
  }
  function gone(L, waited) { // the "it is gone already" text
    const ex = excuse(L), c = d.chats && d.chats();
    if (c) c.text('nabil', waited ? ['eddy where were you', 'i waited. 5 minutes', 'anyway', ...ex.sms.slice(1)] : ex.sms, 'gone');
    close(L);
  }
  function fakeCall(L) {
    const h = hour(), t = Math.min(21, Math.ceil(h + 1.6)), fate = ((L.n | 0) + (hash(L, 20) < 0.5 ? 0 : 1)) % 2 ? 'table' : 'text';
    L.ap = { d: day(), h: t, fate, tx: h + (t - h) * (0.45 + hash(L, 40 + (L.n | 0)) * 0.35), rung: false };
    const ap = L.ap, T = hhmm(t), T1 = hhmm(t + 0.25), set = () => { ap.rung = true; if (d.route) d.route(); d.save(); };
    const stale = () => L.ap !== ap; // the call waited behind a raid or a night: that appointment is off, he calls again
    const ok = d.phone().ringWith('nabil', { name: 'Nabil', img: IMG,
      talk: () => stale() ? d.dialogue([[NT, 'Eddy! ...Wait. Wrong pocket. I call you back, habibi.']]) : d.dialogue([[NT, rnd(OPEN).replace('{t}', T).replace('{x}', times(L.x))], ['Eddy Jr.', L.n ? rnd(['Like last time?', 'Nabil. Last time it was "gone already".', 'Now? Really now?']) : rnd(['Serious, Nabil?', 'Now? Really now?'])], [NT, rnd(CLOSE).replace('{t}', T).replace('{t1}', T1)]],
        () => { set(); d.toast('AFSPRAAK MET NABIL', `${T} at Shoarma Schmatzel's card table. He says he has your money. He says.`, 4); }),
      missed: () => { if (stale()) return; set(); d.toast('VOICEMAIL: NABIL', `"Eddy! I have your money. NOW. Cash! Schmatzel's at ${T}!"`, 4.5); } });
    if (!ok) L.ap = null;
  }
  function realCall(L) {
    L.ready = d.phone().ringWith('nabil', { name: 'Nabil', img: IMG,
      talk: () => d.dialogue([[NT, 'Eddy. Sit down. No. Stand up. ...I have it. All of it. ' + (L.x === 4 ? 'Four times.' : 'Double.')], ['Eddy Jr.', 'Like the last ' + ((L.n | 0) > 1 ? (L.n | 0) + ' times' : 'time') + '?'], [NT, 'No, no, no. Listen. *rustle rustle* You hear that? That is money, Eddy. Schmatzel\'s. Whenever you want, Nabil waits. Nabil always pays.']],
        () => { if (d.route) d.route(); d.toast('NABIL HEEFT HET GELD', `For real this time? ${fmt(L.amount * L.x)} at Schmatzel's card table, he says.`, 4); }),
      missed: () => { if (d.route) d.route(); d.toast('VOICEMAIL: NABIL', '"Eddy, I HAVE IT. For real. *rustle rustle* Hear that? Come to Schmatzel\'s. Nabil waits."', 5); } });
    d.save();
  }

  // ---------------------------------------------------------------- the phone, from the hub: queued behind talks, menus, raids and trips
  let wait = -1;
  function update(dt) {
    const L = S();
    if (!L.out || state.step !== 'free') return;
    const h = hour();
    if (L.ap) {
      if (!L.ap.rung) { if (L.ap.d !== day()) L.ap = null; return; } // the call never came through (a raid took the day): try again
      if (L.ap.d !== day()) return gone(L, L.ap.fate === 'table'); // slept on it: the text comes this morning
      if (L.ap.fate === 'text' && h >= L.ap.tx) gone(L, false);
      else if (L.ap.fate === 'table' && h > L.ap.h + 1.5) gone(L, true);
      return;
    }
    if (L.ready || day() < (L.next | 0) || h < 10 || h >= 18) return;
    const ph = d.phone && d.phone(); if (!ph || d.busy() || ph.ringing || ph.isOpen) return;
    if (wait < 0) wait = 12 + Math.random() * 40;
    if ((wait -= dt) > 0) return;
    wait = -1;
    if ((L.n | 0) < (L.f | 0)) fakeCall(L); else realCall(L);
  }

  // ---------------------------------------------------------------- at the card table
  function payout(L) {
    const back = L.amount * L.x;
    d.dialogue([
      ['Nabil', 'EDDY! Sit. Tony, get up, this is a businessman.'],
      ['Nabil', `${fmt(back)}. ${L.x === 4 ? 'Four times' : 'Double'}, like I promised. Count it. Go on, count it.`],
      ['Eddy Jr.', '...It is all here.'],
      ['Nabil', 'Of course it is all here! Nabil always pays! Ask anyone at this table!'],
      ['Card player', 'He does always pay. Eventually. Ask him when.'],
      ['Nabil', 'A toast! Schmatzel, ayran for the whole table. On Eddy.'],
    ], () => {
      d.addMoney(back); L.out = false; L.ready = false; L.ap = null; L.paid = (L.paid | 0) + 1; L.paidDay = day(); L.last = back; L.amount = Math.min(CAP, L.amount * 2);
      d.toast('NABIL HEEFT BETAALD', `+${fmt(back)}. ${L.x === 4 ? 'Four times' : 'Double'} back, after ${L.ex | 0} excuse${(L.ex | 0) === 1 ? '' : 's'}. Nabil always pays. Eventually.`, 4.5);
      if (d.beep) { d.beep(660, 0.08, 'triangle'); setTimeout(() => d.beep(990, 0.14, 'triangle'), 110); }
      L.ex = 0;
      const c = d.chats && d.chats();
      if (c) { c.text('freddy', ['HIJ HEEFT BETAALD??', 'CHECK DE BILJETTEN', 'HOU ZE TEGEN HET LICHT', 'NABIL HEEFT OOIT BETAALD MET MONOPOLYGELD', 'חמור', 'PA'], 'nabil'); c.text('nabil', ['eddy', 'you see?', 'NABIL ALWAYS PAYS', 'tell your father. in capitals'], 'paid'); }
      d.save();
    });
  }
  function excuseHere(L) { // fate 'table': he is there, and the money is not
    const ex = excuse(L);
    d.dialogue([['Nabil', 'Eddy! You came! Sit, sit. Tony, the chair.'], ['Nabil', 'So. The money. Funny story.'], ...ex.say.map((t) => ['Nabil', t]), ['Eddy Jr.', rnd(['Of course.', 'Nabil...', 'Let me guess. Next week.'])], ['Nabil', 'Next week. Wallah. Nabil always pays.']],
      () => { close(L); d.toast('NABIL: NEXT WEEK', 'No money. A good story, though. He will call.', 3); });
  }
  function ask(L) {
    d.choice('Nabil', `Listen. I need ${fmt(L.amount)}. Just a small loan. I give it back triple. No: four times. Monday. Nabil always pays.`, [`Lend ${fmt(L.amount)}`, 'Not now'], (i) => {
      if (i !== 0) { d.dialogue([['Nabil', 'Your loss, my friend. Four times! Where do you get four times? Not at the bank.']]); return; }
      if (state.money < L.amount) { d.dialogue([['Nabil', `${fmt(L.amount)}, Eddy. Not less. Come back when your pockets are fatter.`]]); return; }
      d.addMoney(-L.amount);
      Object.assign(L, { out: true, at: state.raids | 0, x: 4, seed: (Math.random() * 1e9) >>> 0, n: 0, next: day() + 1, ap: null, ready: false, ex: 0 });
      L.f = 2 + (hash(L, 0) < 0.5 ? 1 : 0);
      d.dialogue([['Nabil', 'You are a good boy. Like your father. Better, your father shouts.'], ['Nabil', `Four times, Eddy. ${fmt(L.amount * 4)}. I call you. Now let me play.`]], () => { d.toast('LOAN TO NABIL', `${fmt(L.amount)} gone into the card game. He promises ${fmt(L.amount * 4)} back.`, 3); d.save(); });
    });
  }
  function talk() {
    const L = S();
    if (!state.metNabil) {
      state.metNabil = true;
      d.dialogue([
        ['Nabil', 'Eddy & Zn! The son! Sit, sit. No, not there, that is Tony\'s chair. He gets upset.'],
        ['Nabil', 'Your father, he always believed in me. Even in 1984. Especially in 1984.'],
      ], () => ask(L));
      return;
    }
    if (!L.out) return ask(L);
    if (L.ready) return payout(L);
    if (L.ap && L.ap.rung && L.ap.fate === 'table') return excuseHere(L);
    if (L.ap && L.ap.rung) return d.dialogue([['Nabil', rnd([`Eddy! Early! I like it. ${hhmm(L.ap.h)}, I said. The money is on its way. It is in a taxi.`, `Shh. ${hhmm(L.ap.h)}. The money is coming. It is with my cousin. He is a very slow cousin.`])]]);
    d.dialogue([['Nabil', rnd(PATIENCE)]]);
  }
  const hasAsk = () => { const L = S(); return !L.out || !!L.ready || !!(L.ap && L.ap.rung && L.ap.fate === 'table'); };
  function line() { // the "Nabil's loans" story row (main.js sides)
    const L = S();
    if (!L.out) return L.paid ? `Nabil paid back ${fmt(L.last || 0)}. He wants ${fmt(L.amount)} now, for four times back.` : 'Nabil at Schmatzel\'s card table wants to borrow some Wilders. Four times back, he says.';
    if (L.ready) return `Nabil really has it: ${fmt(L.amount * L.x)}. At Schmatzel's card table.`;
    if (L.ap && L.ap.rung) return `Nabil says he has your money. Schmatzel's at ${hhmm(L.ap.h)}. He says.`;
    return `Nabil owes you ${fmt(L.amount * L.x)} (${times(L.x)} ${fmt(L.amount)}). He calls when he "has it".${L.ex ? ` ${L.ex} excuse${L.ex === 1 ? '' : 's'} so far.` : ''}`;
  }
  function phoneLine() { // Bellen on his Shmokia contact
    const L = S();
    if (L.ready) return '"Eddy! I am HERE. With the money. Come, come!"';
    if (L.ap && L.ap.rung) return `"${hhmm(L.ap.h)}, Eddy! Schmatzel's! I am counting it now." *klik*`;
    return rnd(['"Nabil. ...Eddy! I call you back, I am in a hand." *klik*', '"The number you have called is... it is me, Eddy, I am joking. I call you when I have it."', '"Eddy, habibi, the cards are hot. Not now." *klik*']);
  }
  return { talk, hasAsk, line, phoneLine, update, loan: S, CAP, debugNow: () => { wait = 0.01; } }; // debugNow: the due call rings on the next frame (tests)
}
