// Den Kaas (2026-12-27, design/7): the government's town at the far end of the A4, and De Nette Heeren who run it. Loafers, blazers,
// hockey sticks, never a raised voice: they don't shoot at you first, they have your street re-zoned.
//  How it opens: Eddy has beaten everybody at home (state.finale) and has played one season of De Kroon van Kaasland, won or lost.
//  Then Johan rings (js/johan.js, the friend of The Letter): he does "public affairs" in Den Kaas now, spice is getting its own law,
//  and he thinks Eddy should hear it before they vote. The red barrier on the viaduct past Schiptagat is gone from that moment.
//  The town is a district like the others (js/wijk.js WIJKEN.haag), its joints are HAAG in js/main.js, its two kitchens are key
//  accounts in js/economy.js, its police phone man is De Beller (js/specialists.js).
// Eddy calls it Den Kaas. Johan calls it "the Hague of cheese" and nobody laughs.
// state.haag = { called: day he told you, tried: day of the last try, miss: calls missed, told: [joint ids Johan has rung about] }
import { registerSave } from './save.js';
registerSave('haag');

export const TOWN = 'haag';
export const HAAG_JOINTS = ['achterkamertje', 'drogegreen'];

const CALL = [
  ['Johan', 'What\'s up guys! Miata mods h... no. Sorry. Habit. Johan here. Public affairs.'],
  ['Eddy Jr.', 'Johan? What is public affairs?'],
  ['Johan', 'I wear a blazer and I have lunch, Eddy. In Den Kaas. With the government. It is a real job, my mother has checked.'],
  ['Johan', 'Listen. You know spice is getting its own law, right? De Kruidenwet. They are going to vote on it.'],
  ['Eddy Jr.', 'A law. About my kruiden. Who asked for that?'],
  ['Johan', 'De Nette Heeren. Old families. Loafers, no socks. They never raise their voice. If they don\'t like you, they don\'t come to your street: they have your street re-zoned.'],
  ['Eddy Jr.', 'And you work for them.'],
  ['Johan', 'I work for everybody. That is what public affairs IS. So: they own every kitchen the ministries eat from. If you want to be heard here, you have to be on the menu here.'],
  ['Johan', 'Start at brasserie Het Achterkamertje. A10, then the A4, past Schiptagat, all the way down. They took the red barrier off the viaduct. I arranged that. Somebody arranged that.'],
  ['Johan', 'And point seven of my letter still stands, by the way. No offence.'],
];
const TOLD = {
  achterkamertje: [
    ['Johan', 'You walked into Het Achterkamertje through the FRONT, Eddy? Nobody does that. There is a whole door for not being seen.'],
    ['Eddy Jr.', 'One of them tried to phone the politie on me. In the middle of a fight. He stood there, on hold.'],
    ['Johan', 'De Beller. Every club has one. They don\'t hit people, they report them. Get to him before he gets through.'],
    ['Johan', 'The ministry canteen has already asked who does your spice. I said I might know somebody. That will be lunch.'],
    ['Johan', 'Next is the golf club. De Droge Green. Long views, short grass, nothing to hide behind. Don\'t walk on the green. They mind that more than the shooting.'],
  ],
  drogegreen: [
    ['Johan', 'Eddy. The golf club. They are saying "regrettable" here. I have worked here five weeks and I have never heard them that angry.'],
    ['Eddy Jr.', 'Do they know who did it?'],
    ['Johan', 'Jonkheer Pieter-Bas van Brie asked me for your name this morning. I spelled it wrong. You are welcome.'],
    ['Eddy Jr.', 'And tomorrow?'],
    ['Johan', 'Tomorrow he buys me lunch, and then I spell it right. Public affairs! Look after yourself, Spice... guy.'],
  ],
};

const VOTE = [
  ['Johan', 'Eddy! Johan. They are doing it. They are voting. On spice. On Donderdag!'],
  ['Eddy Jr.', 'Who is voting? The Heeren?'],
  ['Johan', 'No, no. The Heeren don\'t vote. They have lunch with the people who vote. It is called De Kaaskamer. Fifteen seats. Eight is a majority. I checked, I have an app.'],
  ['Eddy Jr.', 'So I need eight people to like me.'],
  ['Johan', 'You need three parties, and each party wants something. Groene Shoarma. A trailer of kaas. Money, one of them just wants money, very refreshing.'],
  ['Eddy Jr.', 'And if I lose?'],
  ['Johan', 'Then you have a stupid law for two weeks. Nobody dies. That is the beauty of politics, Eddy. And in two weeks they vote about something else.'],
  ['Johan', 'One thing. The day before, the Heeren buy somebody back. They always do. Unless they are busy. With a problem. In one of their restaurants. I said nothing.'],
  ['Johan', 'It is all on your pc. De Kaaskamer. Public affairs!'],
];

// deps: kamer() -> js/kaaskamer.js, state, day(), phone(), dialogue(lines, done), toast(t, txt, s), save(), quiet() nothing else is going on, kroon() -> state.kroon,
//       owns(id), changed() the map and the objective may show the town now
export function createDenKaas(deps) {
  const { state } = deps;
  const S = () => { const s = state.haag && typeof state.haag === 'object' ? state.haag : (state.haag = {}); if (!Array.isArray(s.told)) s.told = []; return s; };
  const open = () => !!(state.finale && state.haag && state.haag.called);
  const seasonDone = () => { const k = state.kroon; return !!(k && Array.isArray(k.hist) && k.hist.length); };
  const due = () => !!state.finale && !S().called && seasonDone();
  // which joint Johan still has something to say about
  const news = () => (open() ? HAAG_JOINTS.find((id) => deps.owns(id) && !S().told.includes(id)) : null);
  function opened() {
    S().called = deps.day(); if (deps.changed) deps.changed(); deps.save();
    deps.toast('DEN KAAS', 'The A4 is open all the way. <b>Het Achterkamertje</b> in Den Kaas is on the map: set the route there, or pick Den Kaas at the oprit of the A10.', 7);
  }
  // the second call: Het Achterkamertje is his and he heard about it, so now the vote itself (js/kaaskamer.js)
  const vote = () => { const k = deps.kamer && deps.kamer(); return !!k && open() && deps.owns('achterkamertje') && S().told.includes('achterkamertje') && !k.S(); };
  let wait = 25;
  function update(dt) {
    if ((wait -= dt) > 0) return; wait = 6;
    const id = due() ? 'call' : news() || (vote() ? 'vote' : null); if (!id || !deps.quiet()) return;
    const s = S(), d = deps.day(), ph = deps.phone(); if (!ph || !ph.ringWith || ph.ringing || ph.isOpen || s.tried === d) return;
    const done = () => { if (id === 'call') opened(); else if (id === 'vote') deps.kamer().start(); else if (!s.told.includes(id)) { s.told.push(id); deps.save(); } };
    const ok = ph.ringWith('johan', { name: 'Johan', img: './assets/face_johan.jpg', talk: () => deps.dialogue(id === 'call' ? CALL : id === 'vote' ? VOTE : TOLD[id], done),
      missed: () => { s.miss = (s.miss | 0) + 1; // he rings once a day; the third time he just sends it
        if (s.miss % 3) { deps.toast('GEMISTE OPROEP: JOHAN', id === 'call' ? '"Eddy! It\'s Johan. It is about a law. I will try you tomorrow. Bye. Bye bye."' : '"Johan here. It is about Den Kaas. Ring you tomorrow."', 5); deps.save(); return; }
        deps.toast('SMS: JOHAN', id === 'call' ? '"Spice is getting its own LAW. Come to Den Kaas, A4 past Schiptagat. Brasserie Het Achterkamertje. Wear something."' : '"They are talking about you here. That is good. Mostly."', 6); done(); } });
    if (ok) { s.tried = d; deps.save(); }
  }
  const taken = () => HAAG_JOINTS.filter((id) => deps.owns(id)).length;
  // the line in the story card's Zijklussen (js/verhaal.js); null while he has not rung
  const side = () => (!open() ? null : taken() === 0 ? 'De Nette Heeren feed the government. Start at brasserie Het Achterkamertje, down the A4.' : taken() === 1 ? 'Next: golf club De Droge Green, at the edge of town.' : 'Two of their houses are yours, and the ministries eat your spice. The gentlemen are "considering their position".');
  return { open, due, update, side, taken, S };
}
