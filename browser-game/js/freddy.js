// Freddy Sr. comes back (Tristan 2026-11-22): once Kipkruidenkwartier is Eddy's, Pa calls from Costa del Kaas. He lands at
// Schiptagat, the little airport south of Kaaspark, and Eddy fetches him in the Oofmobiel (a drive to the airport: js/rit.js
// opts.airport). From then on he rides along: he walks behind Eddy in the street, sits in the van on every drive and waits
// outside every raid, and he says what he thinks, good or bad. He joins the meetings too: Nabil, Schmatzel, The Russian,
// Ome Joop, Shooki and the rest get a word from him (chime() adds his line to their dialogue).
// state.freddy = { called, back, follow, met: { who: true }, said: { key: n }, day }
// (2026-12-07) + housed (has shown Eddy the house: the key), atHome (Eddy left him in his house), keyHint. Pa's house visits: homeTalk below
import { createPortraits } from './portrait.js';
import { M } from './schaal.js'; // (2026-12-06) fixed money x M: Pa's "in the bank" and "thin wallet" remarks and his duty-free gift scale with it

const rnd = (a) => a[Math.floor(Math.random() * a.length)];

// what Pa says on the job. Each key is a moment; the lines are picked at random, without repeating the last one.
// His voice (Tristan 2026-11-30, the "Shoarma Master" persona): a vain old ladies' man who has been on these streets since
// before you were born. Every piece of advice is "Freddy's Rule Number One". Nabil is the eternal Hamor (donkey). Men who
// disappoint him are Ahaval (idiot), Efes (a zero), Frayer (sucker), Maniak or Tolaat (worm); women are Motek or Kapara.
// Everybody else's food is cardboard or chara, his is gold. He roasts you, then buys you a pita.
const SAY = {
  driveStart: ['Freddy\'s Rule Number One: seatbelt. I did not fly back from Costa del Kaas to die in my own van.', 'Mirrors. Signal. Then gas. Even Nabil signals, and Nabil is a Hamor.', 'Left at the snackbar. No, the OTHER snackbar. The one that does not sell chara.', 'Put the radio on. Not that. Not that either. Turn it off, I will sing.', 'Listen to me, jongen, I drove this street before you were born. Every pothole is a friend. Every girl on the corner waved.', 'Window down. Elbow out. Let Kaasland see the king is back.'],
  ped: ['You hit a man! ...Was he Lampas? No? Then say sorry next time, Ahaval.', 'SMARTENGELD. You know what that costs? I know what that costs. Do not be a Frayer, jongen.', 'Eddy! That was Mevrouw De Vries! She buys paprika from us! ...She used to wink at me.', 'Toeter first, jongen. Then drive. Freddy\'s Rule Number One.', 'Driving like Nabil. Eyes closed, mouth open. Hamor.'],
  wreck: ['HA! That one is for 1998!', 'Lampas in the ditch. Beautiful. Do it again.', 'Look at them. Efes. Zero. Their spice is cardboard and their driving is worse.', 'That is how we say "nee dank je" in Kipkruidenkwartier.', 'Tolaat! Back in the gutter where your chara comes from!'],
  crash: ['The VAN, Eddy! Thirty years without a scratch!', 'Au. My back. My other back. My face! Is my face okay? The face is the business.', 'Was that a wall? That was a wall. Even Nabil sees walls.', 'Is the paprika okay? Forget me, is the PAPRIKA okay?'],
  canal: ['The Grote Gracht is not a car wash, Maniak!', 'I am wet. My sombrero is wet. My hair is wet, Eddy. Do you know what this hair costs?', 'Your mother asked me one thing: keep him out of the canal. Ahaval. Pita on me when we dry, but ahaval.'],
  ambush: ['Lampas! Ram them, jongen, I have insurance! ...I had insurance.', 'Here they come. Hold the wheel like you hold a pita: firm, but with love.', 'Duck! No, drive. Drive AND duck.', 'Those Frayers think they can stop Eddy & Zn? I was beating Lampas before they could spell kapsalon.'],
  arriveFast: ['Under par. You drive like your mother, and I mean that as a compliment.', 'Fast! I left my stomach two streets back. And my heart, with a girl at the bus stop.', 'Now THAT is Eddy & Zn service. Gold, jongen. Pure gold.', 'You are lucky I am here to teach you the way. ...And look: you learned.'],
  arriveSlow: ['My grandmother delivered faster. On a bakfiets. Uphill.', 'Did we stop for a kapsalon on the way? It felt like we stopped for a kapsalon.', 'We are here. Finally. I grew a beard. A good beard, but still.', 'Slow like Nabil counting change. Come, a pita on the house after. But slow.'],
  fail: ['The van is kapot. I am telling Monteur Mo it was you.', 'Thirty years that van survived me. Three weeks with you. Gatigat zewel of a day.'],
  raid: ['I wait in the van. If you are not back in an hour I call Schmatzel.', 'Go. Make them remember the name Eddy & Zn.', 'Freddy\'s Rule Number One: they hit first, you hit last.', 'Engine is running, jongen. Go do your thing.', 'In there they sell cardboard and call it shoarma. Go and show them gold.'],
  heist: ['A night job? Quiet like a mouse, Eddy. A mouse with a Maboota.', 'Lights off, mouth shut. I keep watch. I see nothing, I am an old man. A handsome old man.', 'Freddy\'s Rule Number One for the night: never run where you can walk, never talk where you can wink.'],
  siege: ['They come to OUR warehouse? Over my dead body. Preferably over theirs.', 'Defend the loods, jongen! Thirty years nobody got through that shutter! Not even Nabil, and he tried with a crowbar.', 'Tola\'im! Worms! At MY door!'],
  great: ['That is my boy! Clean work. Like in eighty-seven.', 'S? S for Spectaculair. Or S for Spekkoper. Both.', 'I watched from the van. I cried a little. Do not tell Schmatzel.', 'Gold, jongen. GOLD. Now the girls of Kaasland know there are two kings.', 'Freddy\'s Rule Number One: when you are this good, you let them talk about it. You never talk about it yourself. ...I will talk about it for you.'],
  ok: ['Not bad, not good. Like Schmatzel\'s knoflooksaus.', 'It is done. That is what counts. ...It is not all that counts.', 'Hm. In my time we did it with half the noise and twice the style.', 'Fine. Fine is for Nabil. You are not Nabil. Come, a pita on the house, then we talk.'],
  bad: ['D? Even the Lampas laughed, jongen. Ahaval! ...Come here. A pita on the house. Eat, then never again.', 'You got the joint. You also got half the street in the hospital. Maniak.', 'I have seen Naknikim do it better. Asleep.', 'That was not a raid, that was chara with sauce. Nabil would be proud. Nobody wants Nabil to be proud.'],
  dead: ['Eddy! Get up! Your mother will kill me!', 'Up, jongen! A king does not lie on the floor! Only Nabil lies on the floor!', 'Ben kelev! Get up! ...Wait. That makes me the kelev. GET UP ANYWAY.', 'Again. And this time duck.'],
  civilian: ['Eddy! You do not hit customers! You SELL to customers!', 'That man has a mother. And a lawyer. Mostly a lawyer. Frayer move, jongen.', 'In my day we winked at people. Try it. Watch: like this.', 'What did he do? Nothing? Then why the stick, Ahaval?'],
  inspector: ['A CONTROLE man? Hah! Okay, that one I understand. Efes with a notebook.', 'Hit the parking man... Your mother will be so proud. Secretly. So will I. Not secretly.'],
};
// what Pa adds when Eddy talks to someone with him around: a first meeting (several lines), then now and then an aside
const MEET = {
  Nabil: { first: [['Freddy Sr.', 'NABIL. You still sit at that table? Hamor! I lent you two hundred guilders in 1984.'], ['Nabil', 'Freddy! And I paid you back four hundred! Nabil always pays.'], ['Freddy Sr.', 'You paid me back in kroketten, Nabil. Cardboard kroketten. Eddy, this man was my assistant at the grinder for one week. One week. He put sugar in the paprika because it was "also red".'], ['Nabil', 'It sold very well.'], ['Freddy Sr.', 'To Frayers! Hamor. ...Come here, you donkey. Pita on me.']],
    aside: ['Freddy\'s Rule Number One: whatever Nabil does, do the other thing.', 'Do not look at his cards, jongen. He looks at yours. It is the only thing the Hamor ever learned.', 'Nabil, if you lose my son\'s Wilders I tell your mother. She still likes me better than you.', 'He always pays back. That is what worries me. A Hamor with money is still a Hamor.', 'Tony, sit down. Nobody wants your chair. Nobody wants your advice. You are an Efes.'] },
  Schmatzel: { first: [['Schmatzel', 'FREDDY?! Freddy van de paprika! Come here, you old cheese!'], ['Freddy Sr.', 'Schmatzel. You got fat. It suits you. Not as well as the tan suits me, but it suits you.'], ['Schmatzel', 'And you got a sombrero. Sit! Two broodjes shoarma, on the house. With YOUR spice, like 1971.'], ['Freddy Sr.', 'Eddy, listen: every other grill in Kaasland sells cardboard. This one sells gold. Because of OUR spice. Remember that.'], ['Schmatzel', 'And because of my hands, Freddy.'], ['Freddy Sr.', 'Your hands are fifty percent. My spice is the other ninety.']],
    aside: ['Extra knoflooksaus, Schmatzel. For my nerves.', 'The doner turns slower than in 1990. Everything turns slower. Except my bed.', 'Gold, Schmatzel. Gold on a skewer. Do not tell the Lampas, they still sell chara on a stick.', 'Schmatzel, who is that girl at the counter? ...Your niece? Tell her Freddy says hello. Tell her slowly.'] },
  'The Russian': { first: [['The Russian', 'Freddy! You are alive! I bet against you. I lost twenty Wilders.'], ['Freddy Sr.', 'Sergei. Still selling those dolphin shirts? I had three. The girls in Costa del Kaas went crazy.'], ['The Russian', 'Dolphin shirts sell themselves, Freddy. Like Maboota.'], ['Freddy Sr.', 'Nothing sells itself, Sergei. Freddy\'s Rule Number One: the shirt is nothing. The man inside is everything.']],
    aside: ['Do not buy the golden one, jongen. It is golden, it is not good. Only Frayers buy the golden one.', 'Discount for family, Sergei. I am family. I am everybody\'s family.', 'He sold me a car once. It had no engine. I was a Frayer for one day in my life, and it was that day.'] },
  'Ome Joop': { first: [['Ome Joop', 'Freddy. You came back.'], ['Freddy Sr.', 'Joop. You are still feeding those ducks?'], ['Ome Joop', 'They are not the same ducks, Freddy. Forty years. These are the grandchildren.'], ['Freddy Sr.', 'Joop is the only man in Kaasland who grinds like me. Almost like me. Listen to him, Eddy. Then listen to me.']],
    aside: ['Joop ground every gram of spice I ever sold. Gold, every gram. Listen to him.', 'Joop, the boy is doing it right. Tell him. He does not believe me.', 'Joop! You still have that photo of me in 1979? The one with the moustache? The women of Kaasland want it back.'] },
  Shooki: { first: [['Shooki', 'OOM FREDDY! Bro! Uncle! Bro-uncle!'], ['Freddy Sr.', 'Shooki. You still sell ringtones?'], ['Shooki', 'Logistics, oom. Shooki Koerier. 24/7. Familieprijs.'], ['Freddy Sr.', 'Familieprijs means I pay, yes? Frayer price for the family. Freddy\'s Rule Number One, Shooki: never overcharge the man who taught you to ride a bike.']],
    aside: ['Shooki, that Kangoo has more dents than my Oofmobiel. And my Oofmobiel was driven by Nabil once.', 'Good boy, Shooki. Bit loud. Good boy.', 'Shooki. The girls do not like the chain. Trust me. They like the man. Be the man.'] },
  'Monteur Mo': { first: [['Monteur Mo', 'Freddy. That grill I fixed for you in 2003. Still working?'], ['Freddy Sr.', 'Like the day you fixed it, Mo. Broken.'], ['Monteur Mo', 'You never paid the second half.'], ['Freddy Sr.', 'I paid you in shoarma, Mo. Gold. You ate it. That is the second half.']],
    aside: ['Mo can fix anything. Except his prices.', 'Mo, the van makes a noise. Like Nabil when he thinks. Fix it.'] },
  Naknik: { aside: ['Is he working or is he sleeping standing up?', 'Good Naknik. Small. Scoops well. Wears his little mask. Does he have papers? ...Never mind.', 'In my day, I was the Naknik. A very handsome Naknik.', 'Stir from the wrist! Not like a Hamor! ...You are lucky I am here to teach you the way.'] },
  Razim: { aside: ['Who is this? ...He calls you how many times a day? Ahaval.', 'Razim, give my son some air. Freddy\'s Rule Number One: a friend who calls nine times is a Tolaat with a phone.', 'Razim, you look hungry. You look annoying, but also hungry. Pita on me. Then go.'] },
  'De Fluisteraar': { aside: ['(whispers) Fifty Wilders for gossip? I tell you gossip for free. Starting with: I am still very popular.'] },
  Kevin: { aside: ['A Lampas on a break? In my day the Lampas did not get breaks.', 'Look at him, Eddy. Efes. Their whole spice is cardboard and this one is the box it came in.'] },
  'Henk Cijfer': { aside: ['A man with numbers. I never trusted numbers. They always went down. Except my number. Every girl in Costa del Kaas has my number.'] },
  'Wijkagent Bakker': { aside: ['Agent. You look tired. Freddy\'s Rule Number One for policemen: eat first, arrest later. Pita on the house, Bakker. ...On Eddy\'s house.', 'Bakker is a good man. Not as good-looking as me, but a good man.'] },
  Tryshtahn: { aside: ['Tryshtahn. Your coffee is two Wilders and it is chara. Two Wilders for chara, Eddy. Do not be a Frayer.', 'Every car he sells has "one owner". The owner was Nabil. Do not buy.'] },
  Jelle: { first: [['Freddy Sr.', 'HAHAHA! Eddy! Did you see that? The door! Off! Like a crisp packet! Ach, in Costa del Kaas the cars have no doors at all. Very healthy. Air.']], // Jelle's door (js/jelle.js): Pa laughs first
    aside: ['Jelle. Nice boy. Never let him park the van.'] },
  'Slager Bram': { aside: ['Bram. Good meat, honest weight. Not gold like ours, but honest. That is rare.'] },
  // the regulars on the kade (js/regulars.js). With the ladies, Pa is a gentleman. A very confident gentleman.
  'Tante Truus': { first: [['Tante Truus', 'Freddy. Look what Costa del Kaas dragged back.'], ['Freddy Sr.', 'Truus. Kapara. Forty years on that stoep and still the best view on the kade. And I do not mean the canal.'], ['Tante Truus', 'Sit down before you fall over, you old flirt.'], ['Freddy Sr.', 'You see, Eddy? She still loves me. They always still love me.']],
    aside: ['Truus, motek, why are you wasting your evenings with that Ahaval from the bakery? You could be eating gold with a king.', 'She saw me park. She saw me park in 1981 too. She remembers. They always remember.'] },
  'Mevrouw Visser': { first: [['Mevrouw Visser', 'Meneer. You are the father. I have a folder on you too.'], ['Freddy Sr.', 'A folder on me? Motek. You only had to ask for my number.'], ['Mevrouw Visser', 'It is a complaints folder.'], ['Freddy Sr.', 'Every woman starts with complaints. It is how they hide the feelings. Freddy\'s Rule Number One.']],
    aside: ['Mevrouw Visser, the forklift beeps because it is happy to see you. Like me.', 'A thick folder, Eddy. She thinks about us a lot. I know the signs.'] },
  'Lotte de Vlogger': { first: [['Lotte de Vlogger', 'Hiii! Oh my god, who is THIS? Say hi to the chat!'], ['Freddy Sr.', 'Hello, chat. Kapara, film from the left. The left is the good side. Both sides are the good side, but the left is gold.'], ['Lotte de Vlogger', 'The chat says you look like a sitcom dad.'], ['Freddy Sr.', 'The chat is full of Frayers. Tell them Freddy Sr. is back and the girls of Kaasland can stop crying.']],
    aside: ['Lotte, motek, three hundred followers? Put me in one video. Three thousand.', 'Freddy\'s Rule Number One for the internet: never film the van from the back. Film the man from the front.'] },
  Sjonnie: { aside: ['Fifteen cents a bottle. Sjonnie, you are a millionaire in Efes. ...Here. A pita on the house. Eat, then collect.'] },
  'De Haringman': { aside: ['Raw fish. Head back, eat it like a man, he says. I ate it like a man in 1972 and I was sick like a child. Chara with onions.'] },
  'Rinus de Sleutelman': { aside: ['Rinus. Three hundred keys and not one to a woman\'s heart. I have one key. It opens everything.'] },
};

export function createFreddy(d) {
  const { state, dad, dadSolid, player, animate, dialogue, choice, toast, beep } = d;
  const F = () => (state.freddy && typeof state.freddy === 'object' ? state.freddy : (state.freddy = { called: false, back: false, follow: true, met: {}, said: {} }));
  const back = () => !!F().back;
  const due = () => !!F().called && !F().back;

  // ------------------------------------------------------------------ the comment card (a talking portrait, bottom centre)
  const css = document.createElement('style');
  css.textContent = `#freddyline{position:fixed;left:50%;bottom:calc(92px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:9998;display:none;align-items:center;gap:12px;max-width:min(520px,calc(100vw - 32px));padding:8px 16px 8px 8px;background:rgba(18,22,40,.9);border:2px solid #ffd36b;border-radius:14px;color:#f8efd8;font:500 15px/1.35 Rubik,Arial,sans-serif;box-shadow:0 6px 22px rgba(0,0,0,.45);pointer-events:none;animation:flIn .25s ease-out}
#freddyline .fl-face{width:58px;height:72px;flex:none;border-radius:10px;overflow:hidden;background:#3a3050}
#freddyline .fl-face img,#freddyline .fl-face canvas{width:58px;height:72px;object-fit:cover;display:block}
#freddyline b{display:block;font:800 12px Rubik,Arial;letter-spacing:.06em;color:#ffd36b;text-transform:uppercase}
body.driving #freddyline{bottom:calc(120px + env(safe-area-inset-bottom))}
#freddyline.fl-top,body.driving #freddyline.fl-top{bottom:auto;top:calc(16px + env(safe-area-inset-top))}
body.driving #freddyline.fl-top{top:calc(138px + env(safe-area-inset-top))}
@keyframes flIn{from{opacity:0;transform:translate(-50%,12px)}to{opacity:1;transform:translateX(-50%)}}`;
  document.head.appendChild(css);
  const card = document.createElement('div'); card.id = 'freddyline';
  card.innerHTML = '<div class="fl-face"><img alt="Freddy Sr." src="./assets/face_sr.jpg"></div><div><b>Freddy Sr.</b><span class="fl-t"></span></div>';
  document.body.appendChild(card);
  const face = createPortraits(card.querySelector('img'));
  let life = 0, gap = 0; const last = {};
  function show(text, top) {
    card.querySelector('.fl-t').textContent = text; card.style.display = 'flex'; card.classList.toggle('fl-top', !!top); // over a results screen: up top, clear of its buttons
    card.style.animation = 'none'; void card.offsetWidth; card.style.animation = '';
    face.show('./assets/face_sr.jpg', text);
    life = 3.2 + text.length / 20; beep(300, 0.05, 'triangle', 0.03);
  }
  function hide() { card.style.display = 'none'; face.hide(); life = 0; }
  // say(key): a line for this moment, if Pa is with Eddy. force skips the small gap between two remarks
  function say(key, force, top) {
    if (!back() || !SAY[key]) return false;
    if (!force && gap > 0) return false;
    let line = rnd(SAY[key]); if (SAY[key].length > 1) while (line === last[key]) line = rnd(SAY[key]);
    last[key] = line; const s = F().said || (F().said = {}); s[key] = (s[key] || 0) + 1;
    gap = 6; show(line, top); return true;
  }

  // ------------------------------------------------------------------ the call from Costa del Kaas, and the pick-up
  let callWait = 25;
  function canCall() { return state.step === 'free' && !!state.district1 && !F().called && !F().away && !(F().trips | 0) && !(state.tut && !state.tut.done) && !(F().missDay === d.econ.ensure().day && F().missN >= 2) && !d.busy(); } // (twice a market day at most: he rang every minute until somebody picked up, playtest 2026-12-25) (the first call only: after a weekend away Pa rings through landed())
  function onCall() {
    dialogue([
      ['Freddy Sr. (telefoon)', 'Eddy? EDDY. It is your father. Can you hear me? I am calling from the hotel, it costs four Wilders a minute.'],
      ['Freddy Sr. (telefoon)', 'Schmatzel sent me a postcard. A POSTCARD, Eddy. "Your son took all of Kipkruidenkwartier." I read it nine times.'],
      ['Eddy Jr.', 'Pa? I thought you said: don\'t call unless I find De Gouden Mix.'],
      ['Freddy Sr. (telefoon)', 'Costa del Kaas is full of Lampas on holiday, jongen. Orange swimming shorts. Watered-down sangria. Shoarma like cardboard. CHARA, Eddy. I cannot look at it anymore.'],
      ['Freddy Sr. (telefoon)', 'Also the ladies here have seen everything I have. Three years, every lady at the pool. A king needs a new audience.'],
      ['Eddy Jr.', 'Pa. Please.'],
      ['Freddy Sr. (telefoon)', 'I land at Schiptagat. Come and get me with the Oofmobiel. And bring a broodje from Schmatzel. Gold, not that airport chara. Freddy\'s Rule Number One: never eat where you park.'],
    ], () => { F().called = true; F().day = d.econ.ensure().day; d.save(); d.objective(); toast('PICK UP PA', 'Freddy Sr. lands at Schiptagat. Get in the Oofmobiel and pick Schiptagat on the map.', 5); });
  }
  function onMissed() { const f = F(), dd = d.econ.ensure().day; if (f.missDay !== dd) { f.missDay = dd; f.missN = 0; } f.missN++; callWait = 240; toast('GEMISTE OPROEP', 'Pa (Freddy Sr.). "Eddy, pick up! It is four Wilders a minute! Do not make me a Frayer!"', 3); }
  function objective() { return due() ? '<b style="color:#ffd36b">Pa is coming home.</b> Freddy Sr. lands at <b>Schiptagat</b>. Get in the <b>Oofmobiel</b> and pick the airport on the map.' : null; }
  // the drive to the airport: no ambush, no pay, Pa on the kiss & ride with two suitcases and a sombrero
  // Pa is fetched for real: the A4 afrit ends on the Schiptagat forecourt (js/wijk.js buildAir), Eddy drives up to Aankomst,
  // Pa gets in with his suitcases and the sombrero, and the A4 takes them home, where Pa wants to see his own house first.
  const WELCOME = [
    ['Freddy Sr.', 'Ahh. Kipkruidenkwartier. Smell that? Cumin, diesel and frikandel. Home.'],
    ['Freddy Sr.', 'And my house. Look at it, jongen. One room, one bed, seven televisions. I designed it myself.'],
    ['Eddy Jr.', 'Pa. The bed is turning.'],
    ['Freddy Sr.', 'Of course it is turning. I left it on. Three years. You do not switch off a bed like that, you never get it going again.'],
    ['Eddy Jr.', 'So you\'re back for good?'],
    ['Freddy Sr.', 'Back to help. Not to boss you around. Mostly not. Listen to me, jongen: I have been on these streets since before you were born. I ride with you: every job, every drive, every meeting. And I tell you when you do it wrong.'],
    ['Freddy Sr.', 'Also when you do it right. Less often, probably. You are lucky I am here to teach you the way.'],
    ['Freddy Sr.', 'Freddy\'s Rule Number One: never sit on another man\'s suede. Now show me the loods.'],
  ];
  const airJob = () => (due() ? { kind: 'pickup', who: 'Freddy Sr.', onHome: home, lines: (F().trips | 0) > 0 ? [
    ['Freddy Sr.', 'There he is! My chauffeur! Look at this tan, Eddy. LOOK at it. The stewardess looked at it the whole flight.'],
    ['Eddy Jr.', 'Pa, you are peeling.'],
    ['Freddy Sr.', 'That is the old Freddy coming off. Suitcases in the back. The clinking one goes on my lap.'],
  ] : [
    ['Freddy Sr.', 'Eddy! JONGEN! You came! In the Oofmobiel! With YOUR name on it!'],
    ['Eddy Jr.', 'Pa. What is on your head.'],
    ['Freddy Sr.', 'A sombrero. It was a long three years. The ladies at the pool called me El Rey. The king. Put the suitcases in the back, careful with the red one, it is all duty-free.'],
    ['Eddy Jr.', 'And the man you were talking to at Aankomst?'],
    ['Freddy Sr.', 'An Ahaval. He told his wife I was "too much". Kapara, I said to her, why are you wasting your time with this Efes when you could be eating gold with a king? She laughed. They always laugh. It means yes.'],
    ['Freddy Sr.', 'Now drive past my house first. Komijnstraat. I want to see if it still turns.'],
  ] } : null);
  function home() { // the Oofmobiel is back on its parking, with Pa in it
    const again = (F().trips | 0) > 0 && F().housed;
    d.afterDrive(); F().back = true; F().follow = true; F().atHome = false; F().day = d.econ.ensure().day; F().welcome = !again;
    if (again) { appear(true); d.addMoney(200 * M); d.save(); d.objective(); dialogue([['Freddy Sr.', rnd(['Duty-free, jongen. Two thousand florins of it. Do not ask what, sell it.', 'I brought you a fridge magnet and W 2.000 I won at the hotel bingo. The lady who called the numbers gave me extra numbers. You understand.', 'Costa del Kaas was the same as always. Warm, loud, and the shoarma is cardboard. Here: your share of the buffet money.', 'Three nights, four phone numbers, W 2.000 from a man who bet I could not do the limbo. He was a Frayer. Take it.'])], ['Freddy Sr.', 'Now drive past the house. I have to check the bed.']], () => toast('PA IS HOME', '+W 2.000 from his suitcase. He rides along again.', 4)); return; }
    appear(true); d.save(); d.objective();
    if (d.paHouse) { d.paHouse(); toast('PA IS HOME', 'First stop: his own house on the <b>Komijnstraat</b>, one street behind the kade. Follow the arrow and go in with him.', 6.5); }
    else welcome();
  }
  function welcome() { // the first time through his front door (or at once, where there is no house)
    if (!F().welcome) return; F().welcome = false; F().housed = true; d.save();
    dialogue(WELCOME, () => toast('FREDDY SR. RIDES ALONG', 'Pa walks with you, rides in the van and has an opinion on everything. Talk to him to send him home or bring him along.', 5));
  }
  // ---- Pa's weekendje weg: the Vertrek bay (js/wijk.js). A few days after he came home Pa has a ticket to Costa del Kaas.
  // Eddy drives him to Vertrek, the house and the van are quiet for three days, then Pa lands again with duty-free and has
  // to be fetched at Aankomst. And so on, every week or so, for as long as the bed keeps turning.
  const today = () => d.econ.ensure().day;
  const canFly = () => back() && !F().welcome && today() - (F().day || 0) >= 3;
  const dropJob = () => ({ kind: 'drop', who: 'Freddy Sr.', onDone: gone, lines: [
    ['Freddy Sr.', 'Vertrek. Here. Stop. STOP. Good. Do not come in, they charge for parking after one minute.'],
    ['Eddy Jr.', 'Three nights, Pa. Do you have everything?'],
    ['Freddy Sr.', 'Passport, swimming trunks, the sombrero, the cologne. A man needs nothing else. Feed nobody, water nothing, and do NOT switch off the bed.'],
    ['Freddy Sr.', 'Freddy\'s Rule Number One while I am away: if Nabil asks for money, you are in Costa del Kaas too.'],
    ['Freddy Sr.', 'I call you when I land. Bring the Oofmobiel. And a broodje. From Schmatzel. Not the chara from the station.'],
  ] });
  function gone() { const f = F(); f.back = false; f.called = false; f.follow = true; f.atHome = false; f.away = today() + 3; f.trips = (f.trips | 0) + 1; dad.visible = false; dadSolid.off = true; d.save(); d.objective();
    if (!f.keyHint) { f.keyHint = true; d.save(); setTimeout(() => toast('PA\'S HUIS IS VRIJ', 'Pa left you his key. While he is in Costa del Kaas you can sleep in his rotating bed on the <b>Komijnstraat</b>: it ends the day, like your own bed.', 6.5), 2500); } }
  function fly() { // from the talk menu: the drive to Schiptagat with Pa in the van, then the forecourt up to Vertrek
    if (!canFly() || d.drive().active) return;
    d.drive().start({ van: d.van(), from: 'Kipkruidenkwartier', to: 'Schiptagat', target: [5, 3], airport: true, noPay: true, job: dropJob(), arrived: 'Now the forecourt: Pa has to be at Vertrek.', doneLabel: 'To the terminal',
      onDone: (res) => { d.afterDrive(); if (res.air) return; /* the forecourt is on the A4 drive now (js/rit.js): dropped at Vertrek, home again */ if (!res.arrived) { toast('NO FLIGHT', 'The Oofmobiel never made it to Schiptagat. Pa will rebook. Loudly.', 4); return; } if (!(d.airport && d.airport(dropJob()))) gone(); } });
  }
  function landed() { // three days later
    const f = F(); if (!f.away || f.back || f.called || today() < f.away || d.busy()) return;
    f.away = 0; f.called = true; f.day = today(); d.save(); d.objective();
    dialogue([['Freddy Sr. (telefoon)', 'Eddy! I am at Schiptagat. Aankomst. I am the colour of a kroket, I have bought too much, and the girl at the passport desk wants to know who the handsome man is. Come and get me before I miss you on purpose.']], () => toast('PICK UP PA', 'Freddy Sr. is back at Schiptagat. He says Aankomst, but parking there costs W 15: stop at <b>Vertrek</b>, up the ramp, and he comes upstairs. Get in the Oofmobiel and take the A10 oprit at the end of the kade, then the A4 (or set the route on the PC map).', 5.5));
  }
  function pickup() {
    if (!due() || d.drive().active) return;
    d.drive().start({ van: d.van(), from: 'Kipkruidenkwartier', to: 'Schiptagat', target: [5, 3], airport: true, noPay: true, job: airJob(),
      arrived: 'Now the forecourt: Pa is at Aankomst.', doneLabel: 'To the terminal',
      onDone: (res) => {
        d.afterDrive();
        if (!res.arrived) { toast('NO PA', 'The Oofmobiel never made it to Schiptagat. Pa is still waiting at Schiptagat. Try again.', 4); d.save(); return; }
        if (res.pay < 0) d.addMoney(res.pay); // smartengeld
        if (res.air) { d.save(); return; } // fetched (or not) on the A4 forecourt, home again: js/rit.js ran the job (onHome)
        if (d.airport && d.airport(airJob())) return; // the forecourt, in 3D
        home();
      } });
  }

  // ------------------------------------------------------------------ in the street: Pa walks behind Eddy
  const trail = []; let seen = false;
  const hidden = () => !back() || F().atHome || state.step !== 'free' || d.hidden();
  function appear(snap) { // put him a step behind Eddy (after a drive, a mission, a door)
    const fx = Math.sin(player.rotation.y), fz = Math.cos(player.rotation.y);
    if (snap || F().follow) { dad.position.set(player.position.x - fx * 1.5, 0, player.position.z - fz * 1.5); dad.rotation.y = player.rotation.y; }
    trail.length = 0; trail.push(player.position.clone());
  }
  function tick(dt) { // the comment card's clock (also runs on the drive, where main.js skips the street update)
    if (gap > 0) gap -= dt;
    if (life > 0 && ((life -= dt) <= 0 || state.inDialogue || state.inPC)) hide();
  }
  function update(dt) {
    tick(dt);
    if (canCall() && !(d.phone() && d.phone().ringing)) { callWait -= dt; if (callWait <= 0) { callWait = 40; if (d.phone() && d.phone().ring('freddy')) { /* ringing */ } else onCall(); } }
    if (!back()) { landed(); return false; }
    if (canFly() && !F().flyHint) { F().flyHint = true; toast('PA WANTS A WEEKEND AWAY', (F().atHome ? 'Pa is packing at home on the <b>Komijnstraat</b>. Fetch him there and take him along: he has' : 'Talk to Pa: he has') + ' a ticket to Costa del Kaas and needs a lift to <b>Vertrek</b> at Schiptagat.', 5.5); } else if (!canFly() && F().flyHint && today() - (F().day || 0) < 3) F().flyHint = false;
    const off = hidden();
    dad.visible = !off; dad.userData.leaving = false; dad.userData.walkTo = null;
    if (off) { seen = false; dadSolid.off = true; return true; }
    if (!seen) { seen = true; appear(true); }
    const P = player.position;
    if (!F().follow) { // waiting where Eddy left him: a solid little man who turns to look at you
      dadSolid.off = false; Object.assign(dadSolid, { minx: dad.position.x - 0.35, maxx: dad.position.x + 0.35, minz: dad.position.z - 0.35, maxz: dad.position.z + 0.35 });
      const dx = P.x - dad.position.x, dz = P.z - dad.position.z;
      if (dx * dx + dz * dz < 36) { const want = Math.atan2(dx, dz); dad.rotation.y += Math.atan2(Math.sin(want - dad.rotation.y), Math.cos(want - dad.rotation.y)) * Math.min(1, dt * 4); }
      animate(dad, 0, dt); return true;
    }
    dadSolid.off = true;
    const lastP = trail[trail.length - 1];
    if (!lastP || Math.hypot(P.x - lastP.x, P.z - lastP.z) > 6) { appear(true); } // a door, a stair, the hall: he comes along
    else if (Math.hypot(P.x - lastP.x, P.z - lastP.z) > 0.3) { trail.push(P.clone()); if (trail.length > 80) trail.shift(); }
    // walk Eddy's own path back 1.7 m: he never cuts through a wall Eddy walked round
    let need = 1.7, tx = P.x, tz = P.z, px = P.x, pz = P.z;
    for (let i = trail.length - 1; i >= 0 && need > 0; i--) { const q = trail[i], L = Math.hypot(q.x - px, q.z - pz); if (L >= need) { tx = px + (q.x - px) * need / L; tz = pz + (q.z - pz) * need / L; need = 0; break; } need -= L; px = q.x; pz = q.z; tx = px; tz = pz; }
    const mx = tx - dad.position.x, mz = tz - dad.position.z, L = Math.hypot(mx, mz), dP = Math.hypot(P.x - dad.position.x, P.z - dad.position.z);
    if (L > 0.12 && dP > 1.25) {
      const sp = Math.min(7, 1.4 + L * 2.6), st = Math.min(L, sp * dt);
      dad.position.x += mx / L * st; dad.position.z += mz / L * st;
      const want = Math.atan2(mx, mz); dad.rotation.y += Math.atan2(Math.sin(want - dad.rotation.y), Math.cos(want - dad.rotation.y)) * Math.min(1, dt * 8);
      animate(dad, sp, dt);
    } else {
      const want = Math.atan2(P.x - dad.position.x, P.z - dad.position.z); dad.rotation.y += Math.atan2(Math.sin(want - dad.rotation.y), Math.cos(want - dad.rotation.y)) * Math.min(1, dt * 3);
      animate(dad, 0, dt);
    }
    return true;
  }
  // [E] on Pa while he follows: only when Eddy turns round to face him (he stands right behind you all day)
  function talkable() {
    if (!back()) return true; if (!F().follow) return true;
    const fx = Math.sin(player.rotation.y), fz = Math.cos(player.rotation.y), dx = dad.position.x - player.position.x, dz = dad.position.z - player.position.z, L = Math.hypot(dx, dz) || 1;
    return (fx * dx + fz * dz) / L > 0.55;
  }

  // ------------------------------------------------------------------ talking to Pa
  function review() { // how is Eddy doing? Good news first, then the bad. Then, if there was bad news: a roast and a pita
    const e = d.econ.ensure(), good = [], bad = [];
    const n = state.naknik || 0; if (n >= 3) good.push(`${n} Naknikim stirring the pot. I had one, and it was me. A very handsome one.`); else bad.push(n ? `${n === 1 ? 'One Naknik' : 'Two Naknikim'}? The joints want more spice than that. Even Nabil had two, and Nabil is a Hamor.` : 'No Naknikim? Who mixes the spice, the ducks? Ahaval.');
    if (state.money >= 10000 * M) good.push(`W ${state.money.toLocaleString('nl-NL')} in the bank. Do not show Nabil. Do not show women either, they should love you for the face.`); else if (state.money < 500 * M) bad.push('Your wallet is thinner than Lampas spice, jongen. And Lampas spice is cardboard.');
    const heat = (e.heat && e.heat.lampas) || 0; if (heat >= 70) bad.push('The Lampas are furious. Every Tolaat of them knows the Oofmobiel by now.'); else if (heat < 30) good.push('The Lampas are quiet. Too quiet. Enjoy it.');
    if (state.act1) good.push('Oude Kaaswijk is ours again. The old centre, Eddy. MY old centre. Every girl there still remembers my name.'); else if (state.district1) good.push('Kipkruidenkwartier is yours. Every joint, every street. Gold, jongen. Next: Oude Kaaswijk.');
    { const L = state.loan, dd = e.day | 0; // js/nabil.js: the loan, the "I have your money NOW" calls, the payout
      if (L && L.out) bad.push((L.ex | 0) ? `Nabil called again? "I have your money, NOW"? ${L.ex === 1 ? 'Once' : L.ex + ' times'} already, Eddy. He has a horse, a cousin and a franchise, and you have nothing. ...He will pay. He always pays. That is what worries me.` : `You lent Nabil W ${L.amount.toLocaleString('nl-NL')}? Four times back? ...He will pay. He always pays. A Hamor who pays is still a Hamor. Do not be a Frayer twice.`);
      else if (L && L.paid && dd - (L.paidDay | 0) <= 2) good.push(`Nabil PAID you? W ${(L.last || 0).toLocaleString('nl-NL')}? ...Did you check the notes? Hold them to the light. In 1984 he paid me in kroketten.`); }
    if (state.lastRaid && state.lastRaid.grade) (/^(S|A)/.test(state.lastRaid.grade) ? good : state.lastRaid.grade === 'D' ? bad : good).push(state.lastRaid.grade === 'D' ? 'That last raid, a D. We do not talk about it. We are talking about it now. Chara, Eddy. Pure chara.' : `That last raid: ${state.lastRaid.grade}. ${/^(S|A)/.test(state.lastRaid.grade) ? 'Schmatzel heard about it before you were back. So did his niece.' : 'Fine. Fine is for Nabil.'}`);
    const out = [...good.slice(0, 2).map((t) => ['Freddy Sr.', t]), ...bad.slice(0, 2).map((t) => ['Freddy Sr.', t])];
    // the roast comes with a pita: once a day, after bad news, Pa buys Eddy a shoarma (+1 hit on the next raid, like the home döner in js/woning.js)
    const day = today(), ed = state.eddy && typeof state.eddy === 'object' ? state.eddy : null, f = F();
    if (bad.length && f.pitaDay !== day && ed && ed.fedDay !== day) {
      f.pitaDay = day; ed.fedDay = day; d.save();
      out.push(['Freddy Sr.', rnd(['Hey. ...Come here. A pita on the house. Eat, then fix it.', 'You test my patience, jongen. Gatigat zewel of a week. ...Here. Pita. With extra sauce. Now go.', 'Do not look at me like a Frayer. Eat this pita, it is gold, and then make your father proud.'])]);
      out.pita = true; // talk() shows the toast once the dialogue closes
    } else out.push(['Freddy Sr.', rnd(['Now get back to work. I am going to stand here and look proud. And handsome. Mostly proud.', 'Freddy\'s Rule Number One: good spice, honest weight, and never let a Lampas see you sweat.', 'Your mother would say: eat something first. I say: eat something good. Not the chara from the station.', 'You are lucky I am here to teach you the way. Now go.'])]);
    return out;
  }
  function talk() {
    if (!back()) return false;
    const f = F();
    const flyOk = canFly();
    choice('Freddy Sr.', flyOk ? rnd(['Jongen. I have a ticket. Costa del Kaas, three nights. You drive me to Schiptagat.', 'Eddy. My knees need sun and the ladies at the pool need me. There is a flight, and you have a van.']) : rnd(['Ja, jongen?', 'What is it? I was counting Naknikim.', 'Eddy. My boy. What do you need? Advice? I have only the best.', 'Speak. Freddy\'s Rule Number One: a king always has time for his prince.']), [f.follow ? 'Wait here, Pa' : 'Come along, Pa', 'How am I doing?', ...(flyOk ? ['Drive Pa to Schiptagat (Vertrek)'] : []), 'Nothing'], (i) => {
      if (flyOk && i === 2) { fly(); return; }
      if (i === 0) {
        f.follow = !f.follow; d.save();
        dialogue([['Freddy Sr.', f.follow ? rnd(['Finally. I was getting roots.', 'Coming! Not so fast, my knees are from 1958. The rest of me is from 1988.']) : rnd(['Fine. I stand here. Like a lamppost. A proud, good-looking lamppost.', 'Go, go. I wait. I am good at waiting, I was married thirty years.', 'I stay. Somebody has to give the ladies of this street something to look at.'])]]);
        if (f.follow) appear(false);
      } else if (i === 1) { const r = review(); dialogue(r, r.pita ? () => toast('PITA VAN PA', 'Freddy Sr. bought you a shoarma. +1 hit on your next raid.', 3.5) : undefined); }
    });
    return true;
  }
  function chat() { // Pa on the Shmokia: a quick word, wherever he is
    if (!back()) return;
    dialogue([['Freddy Sr. (telefoon)', rnd(['Eddy? I am standing right behind you. ...Oh. Oh, I am not. Where am I?', 'Did you eat? Your mother made me promise to ask. And not the cardboard from the Lampas joints.', 'I found a coupon for the Kruidenbeurs. It expired in 1996. Still, a good coupon. Only a Frayer throws away a coupon.', 'Schmatzel says hi. He says it every day. Every day, Eddy.', 'Nabil called me. He wants to "do business". Freddy\'s Rule Number One: you never do business with a Hamor. I hung up. Then I called back to say Hamor. Then I hung up.', 'Motek, I am busy. ...Oh, it is you, Eddy. I thought it was the lady from the bakery.'])]]);
  }

  // ------------------------------------------------------------------ on the job
  const near = (r = 9) => back() && dad.visible && dad.position.distanceTo(player.position) < r;
  function driveEvent(type, x) { // js/rit.js opts.onEvent: Pa is in the passenger seat on every drive
    if (!back() || F().atHome) return; // (2026-12-07) unless Eddy left him at home
    if (type === 'start') { gap = 0; setTimeout(() => say('driveStart', true), 3600); }
    else if (type === 'arrive') say(x && x.t <= x.par ? 'arriveFast' : 'arriveSlow', true, true);
    else if (type === 'fail') say('fail', true, true);
    else if (SAY[type]) say(type);
  }
  function onMission(type, x) {
    if (!back() || F().atHome) return;
    if (type === 'enter') setTimeout(() => say(x && x.heist ? 'heist' : x && x.defend ? 'siege' : 'raid', true), 2600);
    else if (type === 'results') say(/^(S|A)/.test(x.grade) ? 'great' : x.grade === 'D' ? 'bad' : 'ok', true, true);
    else if (type === 'dead') say('dead', false, true);
  }
  function hit(kind) { if (near(14)) say(kind === 'inspector' ? 'inspector' : 'civilian'); }
  // chime(lines): Pa's word in someone else's conversation, if he is standing there with Eddy
  let chimeT = 0;
  function chime(lines) {
    if (!near(8) || !Array.isArray(lines) || !lines.length) return lines;
    const who = (lines.find(([w]) => w !== 'Eddy Jr.' && w !== 'Freddy Sr.') || [])[0]; const m = MEET[who]; if (!m) return lines;
    const f = F(); f.met = f.met || {};
    if (m.first && !f.met[who]) { f.met[who] = true; d.save(); chimeT = performance.now(); return [...m.first, ...lines]; }
    if (performance.now() - chimeT < 25000 || Math.random() > 0.55) return lines;
    chimeT = performance.now(); return [...lines, ['Freddy Sr.', rnd(m.aside)]];
  }

  // preChoice(who): someone asks Eddy something (a choice card) with Pa there for the first time: their reunion comes first
  function preChoice(who) {
    const m = MEET[who]; if (!m || !m.first || !near(8)) return null;
    const f = F(); f.met = f.met || {}; if (f.met[who]) return null;
    f.met[who] = true; d.save(); chimeT = performance.now(); return m.first;
  }
  // ------------------------------------------------------------------ Pa's house (js/pahuis.js), 2026-12-07
  // Tristan: visit Pa at his house when he is in the country, sleep there when he is away. The key comes with the first
  // welcome (f.housed). Pa is in the house when he walked in with Eddy (follow) or when Eddy left him there (f.atHome: he
  // stays home, off the street and out of the van, until Eddy fetches him). While he is in Costa del Kaas the house is
  // empty and the bed is Eddy's: sleeping there ends the day like home (main.js endDay).
  const houseOpen = () => back() || !!F().housed || (F().trips | 0) > 0;
  const paHome = () => back() && (!!F().follow || !!F().atHome);
  const abroad = () => !back() && houseOpen();
  const hr = () => { const k = d.klok && d.klok(); return k ? k.hour() : 12; };
  let greetAt = -1e9;
  function homeGreet() { // the line Pa says when Eddy comes in (not more than once a minute and a half)
    if (!paHome() || F().welcome || performance.now() - greetAt < 90000) return; greetAt = performance.now();
    const h = hr();
    say0(F().atHome ? rnd(h >= 22 ? ['Eddy? At this hour? Come in, come in. I was watching four programmes at once.', 'The prince visits the king at night. Like in the films. Sit. Not on the bed.'] : ['Jongen! You came to fetch me? Or you came to admire? Both is allowed.', 'Shoes off. The shag is from 1979 and it has been through enough.', 'Eddy! Look, the bed still turns. Every day I check. Every day: yes.'])
      : rnd(['Home sweet home. Smell that, Eddy? Ash and cologne. The smell of a man who made it.', 'Wait, wait. ...Yes. It still turns. Good.']));
  }
  const say0 = (t) => dialogue([['Freddy Sr.', t]]);
  function news() { // "What's new, Pa?": what he thinks of the day, the weather, the hour, Eddy
    const f = F(), h = hr(), w = d.weather && d.weather(), e = d.econ, plan = e.today ? e.today().plan : null, out = [];
    if (h < 10) out.push('Before ten and you are at my door. At your age I was still asleep with my shoes on. Sit, there is coffee. It is from 1994 but coffee does not die.');
    else if (h >= 22) out.push('Late, jongen. At your age, at this hour, I was at the Kruidenbeurs ball with three ladies at once. And you visit your father. ...I am touched. Now go to bed.');
    if (plan === 'raid') out.push('You raided today. I can smell it on you. Paprika and trouble. The perfume of a winner.');
    else if (!plan && h >= 14) out.push('Nothing done today? A day off is fine. A week off is Nabil.');
    else if (plan) out.push('A working day. Good. Work in the day, television at night. That is the whole secret of life. Do not tell Nabil, he will sell it.');
    if (w && w.temp != null) out.push(w.temp < 9 ? `${w.temp} degrees. In Costa del Kaas the pool is twenty-six right now, and the ladies are lying next to it without me. Terrible.` : w.temp >= 20 ? `${w.temp} degrees! Almost Costa del Kaas. Almost. Here the ladies wear a coat over the swimsuit.` : w.wet ? `${w.name} again. Kaasland. Thirty years I sold spice in this rain and not once did I melt. Sugar melts. Nabil melts.` : `${w.name}. Good weather for television.`);
    if ((f.trips | 0) > 0 && today() - (f.day || 0) <= 1) out.push('Feel my arm. Leather. Three nights in the sun, like the bed. The colour stays a week if I do not wash. So I do not wash.');
    if (state.lastRaid && state.lastRaid.grade) out.push(/^(S|A)/.test(state.lastRaid.grade) ? `That last raid, a ${state.lastRaid.grade}. I told the man at the kiosk. He did not ask. I told him anyway.` : state.lastRaid.grade === 'D' ? 'The last raid. A D. I put it on television number five, the snow one. It fits there.' : 'The last raid was fine. Fine is cardboard with sauce. Next time gold.');
    { const L = state.loan; if (L && L.out && L.ex) out.push('Nabil again? "I have your money, NOW"? Freddy\'s Rule Number One: when Nabil says now, he means the year 2030.'); else if (L && L.paid && today() - (L.paidDay | 0) <= 1) out.push('Nabil paid. Nabil PAID. I lay down on the bed and let it turn three times. Check the notes, jongen.'); }
    out.push(PA_HOME[(homeN++) % PA_HOME.length]);
    const pick = out.sort(() => Math.random() - 0.5).slice(0, 2);
    dialogue(pick.map((t) => ['Freddy Sr.', t]));
  }
  let homeN = Math.floor(Math.random() * 6), ruleN = Math.floor(Math.random() * 9), tvN = Math.floor(Math.random() * 7);
  const PA_HOME = ['I had the walls panelled in 1977. The man said: Freddy, it is too dark. I said: it is not dark, it is intimate. He was a Frayer.', 'The mirror ball? A gift. From a lady. I do not say which lady, I am a gentleman. It was Truus.', 'Your mother never liked the house. She liked the man in it. Most days.', 'Every remote control has its own television. Seven remotes. One of them also opens the garage of the neighbour. We do not talk about it.', 'One day this house will be yours, jongen. The bed stays. That is in the will. Henk wrote it down.', 'I am not lonely. I have seven televisions and the telephone number of every widow on the Komijnstraat.'];
  // Freddy's Rule Number One: how the game works, in his words
  const RULES = ['Order your spice early, jongen. What you order today comes in two days. Express is one day, and you pay for the hurry. Freddy\'s Rule Number One.',
    'A raid takes the whole day. Warehouse work and deliveries share a day. Then you sleep, and tomorrow is a new day. A king plans his week.',
    'The Maboota stays in the holster in the street. People see it, people talk, and then Wijkagent Bakker is at your door with his little notebook.',
    'Park in a bay, Eddy. A box with lines. Park on the stoep and the handhaver writes you a ticket faster than Nabil writes an IOU.',
    'Rest, but not too much. One lazy day every few days, fine. Two in a row and your father is ashamed and the Naknikim are bored.',
    'Shops keep hours, the Nachtklussen only start after dark. If you are early, watch television with your father. An hour, two. It is educational.',
    'The bills come every week. Pay them. A man who pays his bills sleeps on suede. A man who does not, sleeps in the van.',
    'Before you hire a Naknik, look at the Werkethiek. A low one is asleep on the paprika within the week. I know, I hired Nabil.',
    'When the Naknikim ring because the raw spice is low, order. Do not wait for the bottom of the sack. Only Frayers see the bottom of the sack.'];
  function rule() { dialogue([['Freddy Sr.', RULES[(ruleN++) % RULES.length]]]); }
  // the seven channels (the screens in js/pahuis.js); watching with Pa takes an hour off the clock (js/klok.js pass)
  const TV = [[['Eddy Jr.', 'Kaasland 1. The test card.'], ['Freddy Sr.', 'Leave it. It is the most honest programme on television. No lies, no Lampas, just colours.']],
    [['Eddy Jr.', 'Ajaks are 2-1 up.'], ['Freddy Sr.', 'I played football once. 1966. I scored, the ladies screamed, then they told me it was the wrong goal. Still a goal, Eddy.']],
    [['Eddy Jr.', 'Het weer. Rain tomorrow.'], ['Freddy Sr.', 'The weather lady. Motek. Thirty years she tells me it rains and thirty years I believe her. That is love.']],
    [['Eddy Jr.', 'Telekoop. The Kaasschaaf 3000, W 19,95.'], ['Freddy Sr.', 'I have four. They are in the box with the cologne. You never know when the cheese comes.']],
    [['Eddy Jr.', 'This one is just snow.'], ['Freddy Sr.', 'That is the Lampas channel. Nothing on it, all day. Like their spice.']],
    [['Eddy Jr.', 'The Journaal. "Kaas duurder."'], ['Freddy Sr.', 'Everything is duurder. Except Nabil. Nabil you can still have for nothing, and still you pay too much.']],
    [['Eddy Jr.', 'Kaastekst. Page 702, the Kruidenbeurs.'], ['Freddy Sr.', 'Komijn up, kardemom down. Good. Read me page 888 too, I like the subtitles. They speak more clearly than people.']]];
  function tv() {
    const k = d.klok && d.klok(), late = k && k.hour() >= 26;
    const lines = [...TV[(tvN++) % TV.length], ['Freddy Sr.', rnd(['Another one. Switch to the next. No, the NEXT. Freddy\'s Rule Number One: never one programme when you can have seven.', 'You see, this is a good evening. Father, son, television. Your mother would say: talk to each other. We are talking. To the television.', 'Hm. Hm-hm. ...What were we watching? Doesn\'t matter. It was gold.'])]];
    dialogue(lines, () => { if (k && !late) { k.pass(1); toast('EEN UURTJE TV', `It is ${k.label()} now. Pa fell asleep during the weather and woke up for the football.`, 3); } });
  }
  function homeTalk() { // [E] on Pa inside his house
    const f = F(); if (!paHome()) return;
    if (f.welcome) { welcome(); return; }
    const day = today(), ed = state.eddy && typeof state.eddy === 'object' ? state.eddy : null;
    const greet = canFly() ? rnd(['My suitcase is packed. Costa del Kaas is waiting. Take me along and drive me to Vertrek, jongen.', 'The sombrero is on the bed. That means I am leaving. Take me along, the van, Schiptagat.']) : rnd(['Ja, jongen? Speak, I have the remote.', 'My prince, in my palace. What do you need?', 'Eddy. Sit. Not on the bed, it is turning.']);
    choice('Freddy Sr.', greet, ['What\'s new, Pa?', 'Watch TV with Pa (an hour)', 'Freddy\'s Rule Number One', 'Anything to eat, Pa?', f.atHome ? 'Come along, Pa' : 'Stay home, Pa', 'Nothing'], (i) => {
      if (i === 0) news();
      else if (i === 1) tv();
      else if (i === 2) rule();
      else if (i === 3) {
        if (ed && f.pitaDay !== day && ed.fedDay !== day) { f.pitaDay = day; ed.fedDay = day; d.save(); dialogue([['Freddy Sr.', rnd(['Eat? In MY house? ...From the fridge. Shoarma from last night, my own spice. Cold shoarma is still gold. A pita on the house.', 'You look thin. Thin like Lampas spice. Here. Pita. Extra sauce. Do not drip on the suede, I will know.'])]], () => toast('PITA VAN PA', 'Freddy Sr. fed you. +1 hit on your next raid.', 3.5)); }
        else dialogue([['Freddy Sr.', rnd(['You ate today. I can see it. A man eats one good meal a day, the rest is snacking. Snacking is for Frayers.', 'The fridge is empty. I gave you the last pita. A father gives everything. Then he orders more.'])]]);
      } else if (i === 4) {
        if (f.atHome) { f.atHome = false; f.follow = true; d.save(); dialogue([['Freddy Sr.', rnd(['Finally! I put on my good jacket two hours ago.', 'Coming. One moment. ...Cologne. Now I am coming.'])]]); }
        else { f.atHome = true; f.follow = false; d.save(); dialogue([['Freddy Sr.', rnd(['Good. I stay. Seven televisions do not watch themselves. Come and get me when you need a king.', 'Go, go. Do your business. I will be here, turning slowly. Me and the bed.', 'I stay home. If a lady rings, I am not here. If two ladies ring, I am here.'])]], () => toast('PA STAYS HOME', 'Freddy Sr. stays on the Komijnstraat. Come back and talk to him to take him along again.', 4)); }
        d.objective();
      }
    });
  }
  return { houseOpen, paHome, abroad, homeTalk, homeGreet, airJob, welcome, fly, canFly, landed, preChoice, update, tick, say, talk, talkable, chat, pickup, onCall, onMissed, objective, due, back, driveEvent, onMission, hit, chime, appear, owns: back, mapState: () => (due() ? 'due' : 'air'), SAY, MEET };
}
