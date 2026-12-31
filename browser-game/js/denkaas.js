// Den Kaas (2026-12-27, design/7): the government's town at the far end of the A4, and De Nette Heeren who run it. Loafers, blazers,
// hockey sticks, never a raised voice: they don't shoot at you first, they have your street re-zoned.
//  How it opens: Eddy has beaten everybody at home (state.finale) and has played one season of De Kroon van Kaasland, won or lost.
//  Then Johan rings (js/johan.js, the friend of The Letter): he does "public affairs" in Den Kaas now, spice is getting its own law,
//  and he thinks Eddy should hear it before they vote. The red barrier on the viaduct past Schiptagat is gone from that moment.
//  The town is a district like the others (js/wijk.js WIJKEN.haag), its joints are HAAG in js/main.js, its two kitchens are key
//  accounts in js/economy.js, its police phone man is De Beller (js/specialists.js).
// Eddy calls it Den Kaas. Johan calls it "the Hague of cheese" and nobody laughs.
//  How it ends (part 3): the last joint, Sociëteit De Witte Boord, has the first draft of De Kruidenwet. It has bullet points. Johan wrote it.
//  He rings, and Eddy decides: 'in', Johan works for him (the Heeren buy no party back any more, a lunch bill per vote), or 'uit', he is out
//  (the Heeren have lost their man inside: an open seat follows Eddy 4 times in 10 instead of 3). js/kaaskamer.js reads it.
// state.haag = { called: day he told you, tried: day of the last try, miss: calls missed, told: [joint ids Johan has rung about], johan: 'in' | 'uit' }
import { registerSave } from './save.js';
registerSave('haag');

export const TOWN = 'haag';
export const HAAG_JOINTS = ['achterkamertje', 'drogegreen', 'goudengraat', 'zoutekakker', 'casinodepier', 'witteboord'];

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
// what he says about each joint. A line that names joints after its text is advice about them: it is left out once Eddy has one of those
const TOLD = {
  achterkamertje: [
    ['Johan', 'You walked into Het Achterkamertje through the FRONT, Eddy? Nobody does that. There is a whole door for not being seen.'],
    ['Eddy Jr.', 'One of them tried to phone the politie on me. In the middle of a fight. He stood there, on hold.'],
    ['Johan', 'De Beller. Every club has one. They don\'t hit people, they report them. Get to him before he gets through.'],
    ['Johan', 'The ministry canteen has already asked who does your spice. I said I might know somebody. That will be lunch.'],
    ['Johan', 'Next is the golf club. De Droge Green. Long views, short grass, nothing to hide behind. Don\'t walk on the green. They mind that more than the shooting.', 'drogegreen'],
  ],
  drogegreen: [
    ['Johan', 'Eddy. The golf club. They are saying "regrettable" here. I have worked here five weeks and I have never heard them that angry.'],
    ['Eddy Jr.', 'Do they know who did it?'],
    ['Johan', 'Jonkheer Pieter-Bas van Brie asked me for your name this morning. I spelled it wrong. You are welcome.'],
    ['Eddy Jr.', 'And tomorrow?'],
    ['Johan', 'Tomorrow he buys me lunch, and then I spell it right. Public affairs! Look after yourself, Spice... guy.'],
    ['Johan', 'Oh, and they have moved their post. It goes through the herring hall now, on the boulevard in Kaasveningen. In BARRELS, Eddy. Wear shoes with a sole.', 'goudengraat'],
  ],
  goudengraat: [
    ['Johan', 'You read their post? All three barrels?'],
    ['Eddy Jr.', 'One letter was signed P.B. It says: "J. has written it all down, in bullet points."'],
    ['Johan', '... J. is a very common letter. Jan. Joost. Jacqueline. The minister of Water is called J.'],
    ['Eddy Jr.', 'I didn\'t say anything, Johan.'],
    ['Johan', 'No. Exactly. Good. So!'],
    ['Johan', 'They still have the beach. A tent on the sand and the casino on the pier. Whichever you like. Mind the wind.', 'zoutekakker', 'casinodepier'],
    ['Johan', 'Bye. Bye bye.'],
  ],
  zoutekakker: [
    ['Johan', 'I was having a rosé there on Sunday, Eddy. As a visitor. There is sand in my phone.'],
    ['Eddy Jr.', 'They had a chair with your name on it.'],
    ['Johan', 'That is a RENTED chair. Everybody can rent a chair. It is by the season.'],
    ['Eddy Jr.', 'By the season.'],
    ['Johan', 'You are breaking up. It is the wind. Public affairs!'],
  ],
  casinodepier: [
    ['Eddy Jr.', 'Johan. I have a red ledger here. It says: "Public affairs, J., W 2.000 a week."'],
    ['Johan', 'That is a LOW amount for this sector, by the way. Off the record.'],
    ['Eddy Jr.', '"For telling us what Eddy does."'],
    ['Johan', 'I tell EVERYBODY what you do! You are my only story! At parties I have the Miata, and I have you.'],
    ['Johan', 'Eddy. If you go to De Witte Boord, there is an archive. You don\'t need to look in the archive. That is all. That is my advice as a professional.', 'witteboord'],
  ],
  witteboord: [
    ['Johan', 'Eddy. So. You have been in the archive.'],
    ['Eddy Jr.', '"A van should not smell of knoflooksaus. Make that a law." "No permit for people without a forklift." "He still owes somebody W 20 from groep 8."'],
    ['Johan', 'Those are... general principles.'],
    ['Eddy Jr.', 'It has bullet points, Johan. The law on spice is your LETTER. To ME. With a stamp of the Kaaskamer on it.'],
    ['Johan', 'I was new! It was my second day! Pieter-Bas said: write down what is wrong with the spice sector. And I only know ONE person in the spice sector!'],
    ['Johan', 'He read it and he said: this is the best thing anybody has ever written here. Nobody ever said that to me, Eddy. In groep 8 I got a five for my opstel.'],
    ['Eddy Jr.', 'You tried to make me illegal.'],
    ['Johan', 'As your oldest friend. Yes.'],
  ],
};

const ASK = 'So what happens now, Eddy? I know every table in this town, and who sits at it. I can sit there for you. Or I hand in my blazer.<br><small><b>Work for me:</b> De Nette Heeren buy no party back any more. His lunches cost W 10.000 a vote.<br><b>You\'re out:</b> the Heeren lose their man inside. Every open seat follows you 4 times in 10 instead of 3. No bill.</small>';
const END = {
  in: [
    ['Eddy Jr.', 'You work for me now. You have lunch with whoever they want to have lunch with. First.'],
    ['Johan', 'That is... that is a JOB, Eddy. Do I get a van?'],
    ['Eddy Jr.', 'You have a Miata.'],
    ['Johan', 'I have a Miata. And Eddy? Point seven. I have crossed out point seven.'],
  ],
  uit: [
    ['Eddy Jr.', 'You\'re out, Johan. Give them back their blazer.'],
    ['Johan', 'It is a RENTED blazer. ... Okay. Okay. That is fair. My mother will want to know why.'],
    ['Eddy Jr.', 'Send her a letter. With bullet points.'],
    ['Johan', '... Sorry, but someone had to say it?'],
    ['Eddy Jr.', 'Bye, Johan.'],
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

// deps: kamer() -> js/kaaskamer.js, choice(who, line, options, cb), state, day(), phone(), dialogue(lines, done), toast(t, txt, s), save(), quiet() nothing else is going on, kroon() -> state.kroon,
//       owns(id), changed() the map and the objective may show the town now
export function createDenKaas(deps) {
  const { state } = deps;
  const S = () => { const s = state.haag && typeof state.haag === 'object' ? state.haag : (state.haag = {}); if (!Array.isArray(s.told)) s.told = []; return s; };
  const open = () => !!(state.finale && state.haag && state.haag.called);
  const seasonDone = () => { const k = state.kroon; return !!(k && Array.isArray(k.hist) && k.hist.length); };
  const due = () => !!state.finale && !S().called && seasonDone();
  // he explains himself once Eddy has seen a vote (or stays out of politics): the choice is about nothing else
  const voted = () => { const k = deps.kamer && deps.kamer() && deps.kamer().S(); return !!k && (k.phase === 'out' || (Array.isArray(k.hist) && k.hist.length > 0)); };
  // which joint Johan still has something to say about
  const news = () => (open() ? HAAG_JOINTS.find((id) => deps.owns(id) && !S().told.includes(id) && (id !== 'witteboord' || voted())) : null);
  const lines = (id) => (id === 'call' ? CALL : id === 'vote' ? VOTE : TOLD[id].filter((l) => !l.slice(2).some((j) => deps.owns(j)))).map(([w, t]) => [w === 'Johan' ? 'Johan (telefoon)' : w, t]);
  function opened() {
    S().called = deps.day(); if (deps.changed) deps.changed(); deps.save();
    deps.toast('DEN KAAS', 'The A4 is open all the way. <b>Het Achterkamertje</b> in Den Kaas is on the map: set the route there, or pick Den Kaas at the oprit of the A10.', 7);
  }
  // the second call: Het Achterkamertje is his and he heard about it, so now the vote itself (js/kaaskamer.js)
  const vote = () => { const k = deps.kamer && deps.kamer(); return !!k && open() && deps.owns('achterkamertje') && S().told.includes('achterkamertje') && !k.S(); };
  // the end of it: does Johan work for Eddy, or is he out? "Let me think" and he rings again tomorrow
  function decide() {
    const s = S(); deps.choice('Johan (telefoon)', ASK, ['You work for me now', 'You\'re out', 'Let me think'], (i) => {
      const w = ['in', 'uit'][i]; if (!w) { s.tried = deps.day(); deps.save(); deps.toast('JOHAN', '"Take your time. I am in the car. I am always in the car." He rings again tomorrow.', 4); return; }
      s.johan = w; if (!s.told.includes('witteboord')) s.told.push('witteboord'); deps.save(); if (deps.changed) deps.changed();
      deps.dialogue(END[w].map(([a, t]) => [a === 'Johan' ? 'Johan (telefoon)' : a, t]), () => deps.toast('DEN KAAS IS YOURS', w === 'in' ? 'Six houses, and a man at every table. <b>Johan works for Eddy & Zn</b>: the Heeren buy nobody back any more.' : 'Six houses, and no Johan. <b>The Heeren hear nothing any more</b>: open seats in De Kaaskamer follow you 4 times in 10.', 7)); });
  }
  // (playtest 2026-12-31) he rings in Den Kaas too: who raids there every day is hardly ever at home. A call Eddy took may be followed by the next
  // a minute later, a missed one waits for tomorrow; asked: rung today, or in the phone's queue (not saved: a reload rings again)
  let wait = 25, asked = 0;
  function update(dt) {
    if ((wait -= dt) > 0) return; wait = 6;
    const id = due() ? 'call' : vote() ? 'vote' : news(); if (!id || !deps.quiet()) return;
    const s = S(), d = deps.day(), ph = deps.phone(); if (!ph || !ph.ringWith || ph.ringing || ph.isOpen || s.tried === d || asked === d) return;
    const done = () => { if (id === 'call') opened(); else if (id === 'vote') deps.kamer().start(); else if (id === 'witteboord' && !s.johan) decide(); else if (!s.told.includes(id)) { s.told.push(id); deps.save(); } };
    const ok = ph.ringWith('johan', { name: 'Johan', img: './assets/face_johan.jpg', talk: () => { asked = 0; wait = 60; deps.dialogue(lines(id), done); },
      missed: () => { asked = 0; s.tried = d; s.miss = (s.miss | 0) + 1; // he rings once a day; the third time he just sends it
        if (s.miss % 3) { deps.toast('GEMISTE OPROEP: JOHAN', id === 'call' ? '"Eddy! It\'s Johan. It is about a law. I will try you tomorrow. Bye. Bye bye."' : '"Johan here. It is about Den Kaas. Ring you tomorrow."', 5); deps.save(); return; }
        deps.toast('SMS: JOHAN', id === 'call' ? '"Spice is getting its own LAW. Come to Den Kaas, A4 past Schiptagat. Brasserie Het Achterkamertje. Wear something."' : '"They are talking about you here. That is good. Mostly."', 6); done(); } });
    if (ok) asked = d;
  }
  const taken = () => HAAG_JOINTS.filter((id) => deps.owns(id)).length;
  // the line in the story card's Zijklussen (js/verhaal.js); null while he has not rung
  const side = () => (!open() ? null : taken() === 0 ? 'De Nette Heeren feed the government. Start at brasserie Het Achterkamertje, down the A4.' : taken() === 1 ? 'Next: golf club De Droge Green, at the edge of town.' : taken() === 2 ? 'Their post goes through herring hall De Gouden Graat, on the boulevard of Kaasveningen.' : taken() < 5 ? 'The beach: strandtent De Zoute Kakker and the casino on the pier, in any order.' : taken() === 5 ? 'Only Sociëteit De Witte Boord is left. Jonkheer Pieter-Bas van Brie is expecting you, and pretending not to.' : S().johan ? `Den Kaas is yours. ${S().johan === 'in' ? 'Johan has lunch on your bill.' : 'Johan is out of public affairs.'}` : voted() ? 'De Witte Boord is yours. Johan has something to explain: he will ring.' : 'De Witte Boord is yours. Johan does not pick up. He will, after the vote in De Kaaskamer.');
  // on the main screen until the town is done and Johan has had his answer
  const card = () => (open() && !S().johan ? `<b>Den Kaas:</b> ${side()}` : null);
  const todo = () => (open() && taken() < HAAG_JOINTS.length ? `Den Kaas, ${taken()} of ${HAAG_JOINTS.length} taken. ${side()}` : null);
  return { open, due, update, calling: () => asked === deps.day(), side, card, todo, taken, S };
}
