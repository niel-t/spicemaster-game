// Shoarma met Razim (2026-12-06, Tristan: when Razim texts that he is already at a shoarma joint, Eddy can say yes and go
// and meet him there. He sits with his food, rambles about famous architects and panics about his job: are they out to
// screw him over, for his money or his role?)
// - Once some market days, between half eleven and half ten, Razim texts from one of Eddy's own joints on the kade
//   (Slager & Shoarma, De Zure Ui, Snackbar Kroketkade): "i am already here". Eddy answers in WhatsKaas
//   ([ Antwoorden ] under the chat) or when Razim rings: on my way / can't.
// - Yes: a route to that joint's door (minimap beacon), Razim keeps texting from the table. Two and a half hours later he
//   gives up and eats Eddy's portion too.
// - The door takes Eddy straight in (js/zaak.js): Razim sits at the table by the window with his kapsalon and a second
//   one for Eddy. Sit down: an architect ramble, a job panic, two picks for Eddy, then the bill.
// - Reward: paying for his food makes Razim happy (no more spam for the rest of the day), the owner trusts Eddy & Zn a
//   bit more, and the buurt notices (buurt rep). Splitting is fine too. Letting him pay is... an experience.
// Every meetup draws its opener, architect, job worry, segue and goodbye from shuffle bags kept in the save, so the same
// story does not come back until the bag is empty.
// deps: THREE, state, econ, player, makeRazim(), sit(p, y), unsit(p), animate(p, v, dt), say(p, t, c), dialogue, choice,
//       toast, beep, addMoney, money(), save(), hour(), day(), busy(), free(), text(lines, topic), route(x, z, label)
//       (null clears), joints() -> [{ id, name, x, z }] (his pick: Eddy's own kade joints), rep(jid, d, why), trust(jid, d),
//       addInteract, enterJoint(j, opt), low

const pick = (a) => a[Math.floor(Math.random() * a.length)];
const R = 'Razim', E = 'Eddy Jr.';

// ---- the invitation: he is ALREADY there. Always.
const INVITE = [
  (j) => ['eddy', `i am at ${j}`, 'already sitting', 'come', 'shoarma'],
  (j) => ['yo eddy', `${j}. now.`, 'i have a table by the window', 'is the best table', 'come before somebody takes your chair'],
  (j) => ['eddy ik ben al hier', 'means i am already here', `${j}`, 'i ordered for you', 'you pay me back. or not. come'],
  (j) => ['EDDY', `${j}`, 'i have news', 'bad news', 'about my job', 'also good news: kapsalon'],
  (j) => ['eddy you eat today?', 'no you didn\'t', `i am at ${j}`, 'sit with me 20 minutes', 'i need to talk to a human'],
  (j) => ['eddy i saw a building today', 'i need to tell somebody', 'nobody at work listens', `i am at ${j}`, 'come'],
  (j) => ['eddy is emergency', 'not real emergency', 'shoarma emergency', `${j}`, 'hurry'],
  (j) => ['gezellig moment?', 'is how you say it?', `me and a döner at ${j}`, 'missing one person', 'you'],
  (j) => ['eddy i think they want to fire me', 'i need shoarma to think', `${j}`, 'come help me think'],
  (j) => [`eddy the owner of ${j} knows my name now`, 'i come too much', 'is fine', 'come, i introduce you', 'he knows you already. i introduce you anyway'],
];
const WAIT = [
  ['still here', 'still eating'], ['the owner is looking at me', 'i ordered a second ayran so he is happy'], ['your kapsalon is getting cold eddy', 'i protect it'],
  ['where are you', 'i see the door every time it opens', 'never you'], ['eddy i drew the zaak on a napkin', 'is a better zaak now'], ['ok i ate 3 of your patat', 'only 3', '4'],
  ['hoe lang nog?', 'means how long still'], ['i priced this table', 'W 60', 'i\'d pay 45'], ['eddy my boss texted me', 'i will tell you when you come', 'come'],
  ['the knoflooksaus is very good today', 'i save some for you', 'a little bit'],
];
const GAVE_UP = [
  ['ok eddy', 'i ate yours', 'it was very good', 'you owe me W 8,50'], ['eddy i go home', 'your kapsalon is in my stomach', 'is safe there'],
  ['the owner closed my tab', 'and my heart', 'next time'], ['ok you are not in Nederland again', 'i understand', 'shoarma tomorrow?'],
];
const ON_WAY = [['YES', 'i order you a kapsalon', 'extra cheese'], ['lekker!!', 'table by the window', 'i wave when you come in'], ['ok hurry', 'i am hungry for two', 'i mean i eat for two', 'you know what i mean']];
const NO_GO = [['ok', 'i eat alone', 'like a sad architect'], ['you are always working', 'one day you work so much you are a building', 'ok bye'], ['ok next time', 'i keep the chair warm', 'for nobody']];

// ---- at the table
const OPEN = [
  ['EDDY! Here! I knew you would come. I didn\'t know. But I hoped.', 'Your kapsalon. Extra cheese. I ate one patat. To check.'],
  ['Eddy, sit, sit. Is the best table. I measured.', 'From here you see the spit, the door and the toilet. Strategic.'],
  ['Hoe gaat het met jou gaat? ...I still say it wrong. I know. I like it wrong.', 'Sit. I need to talk. About buildings. And about my life, which is also a building. Falling down.'],
  ['Eddy! Finally! I said to the owner: my friend comes. He said: which friend. I said: exactly.', 'Sit.'],
  ['You came! You actually came! Wait, let me take a photo. For proof.', '*click* ...Is blurry. Doesn\'t matter. Sit.'],
  ['Eddy, before you sit: is this chair wobbling? Everything in my life is wobbling today.', 'Ok, it\'s fine. Sit.'],
  ['Eddy! Ik heb op jou gewacht. Waited on you. Is right? Doesn\'t matter.', 'Your food is here. My food is half gone. Is normal.'],
  ['Look at this, Eddy. A kapsalon. Fries, meat, cheese, salad. Layers. Is architecture.', 'Sit down, I explain everything.'],
  ['You smell like cumin. Is good. Is better than me, I smell like office.', 'Sit, sit.'],
  ['Eddy, my favourite customer of this zaak after me. Sit.', 'I told the owner you pay. He is very happy now. Joke. Half joke.'],
];
// the architects, in kaas logic (Tristan 2026-12-06: "make the architects also in kaas logic"): every famous name and
// building has its Kaasland twin, the stories stay true to the real ones. p = his answer when Eddy asks what it costs
const ARCH = [
  { k: 'koolhaas', L: ['Eddy, Rem Kaashaas. Dutch! Rotterdam! He makes buildings that look like they fell over and decided to stay.', 'The KaasTV tower in Beijing. Two towers that lean and shake hands at the top. Like two uncles at a wedding.', 'He wrote a book: Jong, Belegen, Oud, Extra Oud. Thirteen hundred pages. I use it to keep my door open. Is still architecture.'], e: 'A building that shakes hands.', p: 'The tower? Billions. In yuan. But for the book I paid 90. I read 40 pages. So 2,25 a page. Bad deal.' },
  { k: 'hadid', L: ['Zaha Hadkaas, Eddy. Queen of the curve. Like a Gouda wheel. She hated right angles. You know how many right angles are in my office? I counted. Two hundred and twelve.', 'She said a cheese has 360 degrees, so why cut it in one? I use this now when my boss says do it his way.', 'In Antwerpen she put a glass diamond on top of an old fire station. The Kaashuis. A diamond, Eddy. On a fire station.'], e: 'And your boss liked the 360 degrees thing?', p: 'Curves are expensive, Eddy. Every curved glass is custom. You want a curve, you pay a curve. Like a whole wheel instead of plakjes.' },
  { k: 'corbu', L: ['Le Kaasbusier. Real name Charles-Édouard Jeanneroquefort. He just changed it. Like a brand. I should do it. Le Razim.', 'He wanted to knock down the middle of Paris and put eighteen towers. Plan Fromage. Paris said: non.', 'And Villa Brie, his famous house: the roof leaked so much the family wrote him angry letters. Famous architect, wet sofa, mouldy brie.'], e: 'Le Razim. Has a ring to it.', p: 'Knock down Paris? I priced it in my head. Too many zeros. More holes than an Emmentaler. My calculator went to sleep.' },
  { k: 'gaudi', L: ['Goudí, Eddy. Barcelona. The Sagrada Fromagia. They started building it in 1882.', 'Eighteen eighty-two! And they are still building! Like a cheese that is still ripening. Is my project planning at work exactly.', 'And he had no straight lines in Casa Boerenkaas. The balconies look like masks. Or skulls. Or kapsalon cheese melting.'], e: 'They started before your company existed.', p: 'They pay it with tickets. Tourists pay for the building while it is not finished. Like paying for a cheese that is ready in 2050. Is genius.' },
  { k: 'mvrdv', L: ['MVRDKaas. Rotterdam again. The Kaashal: a big horseshoe of apartments, and under it a market. You eat cheese and above you somebody is sleeping. On cheese.', 'And the ceiling is painted, huge, Goudas and fish, all colours. You look up and you are hungry. Is very Dutch. Even the ceiling sells you kaas.', 'Also the Depot Belegen. A big round bowl made of mirrors. Like a Babybel in chrome. You see yourself. I saw myself. I looked tired.'], e: 'A market with bedrooms on top.', p: 'You live above a market, your rent includes the smell of kaas. I\'d pay extra. Or less. Depends on the kaas.' },
  { k: 'gehry', L: ['Frank Gruyère, Eddy. The Goudenheim in Bilbao. Titanium. It looks like a ship and a fondue had an accident.', 'After that every city wanted one. They call it the Bilbao effect. One crazy building and the whole city is rich.', 'Imagine: Bilbao effect for this zaak. One titanium döner spit and the tourists come from Japan.'], e: 'A titanium spit. Pa would love it.', p: 'Titanium spit? W 40.000. Pays itself back in maybe three hundred years. I am patient. Like an Oude Kaas.' },
  { k: 'mies', L: ['Mies van der Brie. Less is more. Everybody says it. Nobody knows it is him. Except with kaas. With kaas, more is more.', 'He built a glass house, the Farnsworth Kaasstolp. All glass, like a cheese dome. The client, a doctor, she was so angry she went to court. Is true!', 'And then another architect, Robert Venkaasi, said: less is a bore. Hahaha. Less is a bore. I said this in a meeting. Nobody laughed.'], e: 'Less is more. Like your salary.', p: 'Less is more, Eddy, but not for invoices. For invoices more is more. And for kaas.' },
  { k: 'wright', L: ['Frank Lloyd Wrijfkaas. Fallingwei. A house standing over a river of wei. Not next to. Over.', 'The balconies started to hang down after some years. Like old Brie. They had to fix it with steel cables. Even geniuses need a plan B.', 'Me, I am a plan B. Every project, they call Razim when the balcony is hanging. Do they thank me? No.'], e: 'A house over a waterfall. In Kaasterdam that\'s just any house.', p: 'A waterfall in the garden? Insurance, Eddy. The insurance alone. Forget it.' },
  { k: 'rietveld', L: ['Rietfeta, Eddy. Utrecht. The Schröder-Kaashuis. Red, blue, yellow, walls that slide. A transformer house.', 'And the red-blue chair. Looks like a kaasplank somebody folded. Very famous. Very uncomfortable. I sat on one in a museum. A guard came running.', 'De Stilton. Only straight lines and primary colours. Is the opposite of Goudí. Is like Hakan and Shooki.'], e: 'You sat on a museum chair.', p: 'An original red-blue chair is crazy money at auction. A copy is still a lot. A copy of a copy, you can sit on. I checked.' },
  { k: 'cuypers', L: ['You know the Rijkskruidmuseum and Centraal Frietstation are by the same man? Pierre Kuipkaas. They look like brothers. Twin cheeses.', 'And through the museum there is a tunnel for bikes. Only in Kaasland. A museum with a fietspad inside.', 'People wanted to stop the bikes once. The cyclists won. In Kaasterdam the cyclists always win. They are the real government.'], e: 'Twin buildings. Nice.', p: 'A museum with a free bike tunnel. No toll! I would put a little gate. One wilder. Millions.' },
  { k: 'klerk', L: ['The Kaasterdamse School, Eddy. Michel de Kwark. Het Kaasschip, in the Spaarndammerbuurt. Social housing that looks like a palace.', 'Bricks like the rind of an old Gouda. And a little tower that does nothing. Nothing! Just for beauty. For workers! In 1920!', 'Today if I put a tower that does nothing, they cut it in the first meeting. Like a cheese slicer. And my bonus with it.'], e: 'A tower that does nothing. Like Shooki.', p: 'A tower for nothing. Is pure cost. Is beautiful. I hate how much I love it.' },
  { k: 'big', L: ['Bjarke Ingelskaas. BIG: Belegen Is Goed. In Copenhagen he put a ski slope on top of a waste power plant. You ski on garbage. Clean garbage.', 'His motto is: Yes is more. Is a joke on less is more. Architects only make jokes about other architects. And cheese.', 'I told my boss: yes is more. He said no. Is less.'], e: 'Skiing on a power plant.', p: 'Ski slope on a plant: the plant pays the building, the skiers pay the fun. Two incomes, one roof. This man understands money.' },
  { k: 'piano', L: ['Renzo Parmigiano made NEEMO, the green science museum by the IJ. It looks like a ship going down. With cheese on board.', 'And with Richard Roquefort he made the Centre Pompidoux in Paris: all the pipes on the outside. Blue for air, green for water, yellow for fondue. Inside out.', 'Is my office: everything inside is outside. My problems, my lunch, my feelings. Everybody can see.'], e: 'A sinking ship by the IJ. Very reassuring.', p: 'Pipes outside? Easy to repair. Is smart. Maintenance cost low. Me, I like low maintenance. Like this friendship.' },
  { k: 'ando', L: ['Tadao Edamo, Eddy. Japan. He was a boxer before. No school for architecture. He taught himself.', 'His concrete is so smooth, like fresh mozzarella. You want to touch it. You are not allowed. I touched it in a book.', 'The Kerk van het Licht: a cross cut into the concrete wall, the sun comes through. Like light through a Leerdammer hole. Nothing else. And people cry.'], e: 'A boxer who makes concrete cry.', p: 'Concrete like mozzarella costs like caviar, Eddy. The cheap concrete looks like my office. Like hüttenkäse.' },
  { k: 'elbphil', L: ['The Edamphilharmonie in Hamburg. Herzog & de Munster. A glass wave on top of an old brick kaaspakhuis.', 'The budget, Eddy. First it was like 77 million. In the end, more than ten times. TEN TIMES.', 'And now everybody loves it. Nobody remembers the money. Only me. I remember the money. I always remember the money.'], e: 'Ten times the budget. Henk would faint.', p: 'Ten times! This is my dream project. Not to build. To be the consultant. You get paid every time it goes over.' },
  { k: 'berlage', L: ['The Kaasbeurs van Berlaag, by the Damp. Berlaag wanted honest buildings. You see the brick, you see the steel, nothing hidden. Like a cheese without plastic.', 'Honest building, Eddy. In my office nothing is honest. Even the plants are plastic. I watered one for three months.', 'Berlaag, if he saw my office, he would build a new one. Honest. With windows that open.'], e: 'You watered a plastic plant?', p: 'An honest building is cheaper. No fake marble. Fake marble is the worst deal. Like smeerkaas pretending to be Gouda.' },
  { k: 'vaneyck', L: ['Aldo van Leyden, Eddy. After the war he made playgrounds in Kaasterdam. Hundreds. In empty corners, on old bomb sites.', 'Concrete rings like cheese wheels, climbing frames, a sandbox. Simple. Every kid in the city grew up in a work of architecture and nobody told them.', 'Maybe this sandbox outside is by him. I want to sit in it. Is that weird? Is a little weird.'], e: 'You can\'t sit in the sandbox, Razim.', p: 'One sandbox, some concrete rings. Cheap. And it lasts seventy years. Best return on investment in this city. Better than my pension.' },
  { k: 'pei', L: ['The glass kaaspiramide at the Louvre. I. M. Pecorino. When it came, Paris hated it. They said: a pyramid? In front of a palace?', 'Now everybody takes a selfie with it. Everybody. Hate first, selfie later. Is the life of every good idea. And of blue cheese.', 'My ideas at work: hate first. Then hate later too. No selfie. Never a selfie.'], e: 'Hate first, selfie later.', p: 'Glass pyramid: the cleaning alone, Eddy. Somebody washes those windows every week. I would like that contract.' },
  { k: 'niemeyer', L: ['Oscar Kaasmeyer built half of Brasilkaas. A whole capital city. Curves everywhere, like melted cheese on a tosti.', 'He lived to a hundred and four, Eddy. A hundred and four! Still drawing. I am thirty-something and I am tired after one Teams call.', 'Maybe the secret is curves. Or kaas. Or no Teams.'], e: 'No Teams. That\'s the secret.', p: 'A whole capital from nothing? The budget I don\'t know. The overtime I can imagine.' },
];
// the job: Razim works at Studio Gatenkaas (an architecture office on the Zuidas), boss Maarten, the new guy Sven from Delft
const JOB = [
  { L: ['Eddy. They moved my desk. Forty centimetres. Closer to the toilets.', 'Forty centimetres this week. Next week forty more. In one year I am in the toilet.', 'Is a strategy. I read about it. They make you leave by yourself. Slowly. With the smell.'], e: 'Maybe somebody just needed the space.' },
  { L: ['HR sent me a Teams invite. Friday, four o\'clock. "Even bijpraten." No description.', 'No description, Eddy! Friday four o\'clock! Is the hour they fire people. Everybody knows. So you cry in the weekend, not in the office.', 'I googled "even bijpraten". The first result was a lawyer.'], e: 'Maybe they want to give you something.' },
  { L: ['There is a new guy. Sven. From Delft. Twenty-four years old. A turtleneck. Every day a turtleneck.', 'And he got the Zuidas tower. MY Zuidas tower. I made the first sketch. On a napkin. From this zaak!', 'Maarten says: Sven brings fresh energy. I bring fresh energy also. I drink four coffees for it.'], e: 'A napkin from this zaak. That\'s history.' },
  { L: ['Maarten said to me today: good job, Razim.', 'Good job! He never says good job. Never. Six years. And today: good job.', 'Is a trap, Eddy. You say good job to a horse before you sell it.'], e: 'Or he meant good job.' },
  { L: ['My salary slip this month: W 3,12 less. Three euro twelve.', 'I asked. They said: rounding. Rounding! Six years no rounding and now rounding.', 'Is a test. They want to see if I notice. I notice, Eddy. I notice everything. I am the money man.'], e: 'You noticed three euro twelve.' },
  { L: ['The presentation for the client. My name on the last slide. Small. Smaller than the intern.', 'The intern, Eddy! She is there four weeks. She made the coffee for the meeting. Her name: font 24. Me: font 11.', 'I measured with a ruler on the screen. Maarten saw me. Now I am also the man with the ruler.'], e: 'Font eleven. That\'s cold.' },
  { L: ['IT took my laptop for "an update". Two hours. I got it back and the background is different.', 'They put something in it, Eddy. A tracker. They see every click. So now I type shoarma in Google every hour. To confuse them.', 'If they read my searches they think I am a shoarma consultant. Maybe is better. Maybe I become one.'], e: 'Shoarma consultant. You\'d be good.' },
  { L: ['The team had lunch on Wednesday. Everybody. Sushi. I was not invited.', 'SUSHI, Eddy. They said: we thought you only eat shoarma. Who told them? Is true but who told them?', 'Now they have a group chat without me. I know because they all laugh at the same time at their phones.'], e: 'Next time say you love sushi.' },
  { L: ['My maquette broke. The model of the museum. Three weeks of work. Somebody bumped the table.', 'Somebody. Bumped. The table. In the night. When nobody is there.', 'I am not saying it is Sven. I am only saying Sven was the last one with the glue gun.'], e: 'The glue gun. Classic.' },
  { L: ['They moved the meeting with the client and I didn\'t get the mail. They say: it went in your spam.', 'In my spam! Who has spam in 2026? I am the spam, Eddy! I am the one who sends spam! Ask anybody.', 'If my mail is in spam, maybe I am in spam. In the company. Archived.'], e: 'You do send a lot of messages.' },
  { L: ['A new word at the office: herstructurering. I learned it this week. I wish I didn\'t.', 'When the Dutch make a word this long, somebody loses his job. Is a rule. The longer the word, the more people.', 'Maarten said it twice in one meeting. Looking at me. Or at the window behind me. I hope the window.'], e: 'Maybe the window is being fired.' },
  { L: ['Six years at Studio Gatenkaas, Eddy. Six. For this they gave me a bonus.', 'A voucher. W 25. For bol.kaas. Six years: twenty-five euro. Is W 4,17 a year. I calculated it in the meeting.', 'And Sven got a parking spot. He comes on a bike! What does he park? His turtleneck?'], e: 'Four seventeen a year. Brutal.' },
  { L: ['My Teams says "Available". Maarten\'s Teams says "Away". Since lunch. Every day this week.', 'Where does he go? Interviews, Eddy. He is interviewing my replacement. A younger Razim. A Razim with a turtleneck.', 'I followed him one day. He went to the Albert Kaas. ...For one hour? Is suspicious.'], e: 'You followed your boss to the supermarket?' },
  { L: ['They want to make me "lead sustainability". New role. Same money.', 'New role, same money, Eddy. Is not a promotion. Is a costume.', 'And all my old projects go to... guess. A man with a turtleneck.'], e: 'At least it\'s a nice costume.' },
];
const SEGUE = [
  'Ok. Buildings are easy. Buildings don\'t lie. My job, Eddy. My job is a different story.',
  'Anyway. Speaking of things that are falling down: my career.',
  'You know why I think about buildings so much? Because my own work is a ruin. Listen.',
  'Ok, enough beauty. Now the horror. My office.',
  'This is why I love architecture, Eddy. Is honest. Not like Studio Gatenkaas. Let me tell you what happened.',
  'Sorry, I talk too much about buildings. I talk about buildings so I don\'t talk about my job. Ok. My job.',
  'Eddy, can I tell you something? Something serious? Is about work. Hoe zeg je... I am scared.',
  'And now the real reason I texted you.',
];
const A_LIKE = ['Right?! Finally somebody who understands. Nobody at work wants to hear this. They just want me to make the spreadsheet.', 'Thank you, Eddy. You are a better listener than my whole team. And you are eating.', 'You see? You see it too! Ok I am a little emotional now. Is the knoflook.'];
const A_BORED = ['It\'s a BUILDING? Eddy. Eddy. A kapsalon is "just food" for you also? No respect. Ok, ok. I continue anyway.', 'Is not just a building. Is a feeling made of concrete. ...Ok I hear it. Is a little bit just a building.', 'Wow. Ok. You sound like Maarten. Don\'t sound like Maarten.'];
const J_CALM = ['You think so? ...You think so. Ok. I want to believe you. I don\'t. But I want to.', 'Not out to get me. Ok. Then why is my chair lower than Sven\'s chair? I measured. Two centimetres.', 'Eddy, you are kind. Is dangerous. In my company kind people are the first to go.'];
const J_RAISE = ['A raise? Me? Ask Maarten? Eddy. If I ask for a raise they know I know. Then is war.', 'Ok, maybe. I make a spreadsheet first. With arguments. Forty-two arguments. Then I don\'t send it.', 'Hahaha. A raise. Last time I asked they gave me a plant. A real one. It died. Like my hope.'];
const J_EDDY = ['Work for you? With the Naknikim? Eddy... how much? No wait. Is soup included? Ok I think about it.', 'In your warehouse? I would reorganise the racking in one day. Diagonal. Like Zaha Hadkaas. Your forklift man would cry.', 'Don\'t tempt me, Eddy. I would take it. I would take it and I would complain about you to Shooki in one week.'];
const BYE = [
  ['Thank you, Eddy. Really. You are a good friend. Sometimes. Today yes.', 'Same time tomorrow? Joke. Not joke. Maybe.'],
  ['Ok. I feel better. Twenty percent. Is a lot for me.', 'I go back to the office tomorrow and I look at Sven like this. *squints*'],
  ['Eddy, you know what? Tomorrow I walk into the office like Zaha Hadkaas. No right angles.', 'Ok, bye. Dank je wel. Is correct. I know that one is correct.'],
  ['Gezellig was. ...Was gezellig? Was gezellig.', 'Next time I tell you about Goudí\'s tram accident. Is very sad. And interesting.'],
  ['Ok, I go. I have to answer forty mails. And not answer twenty.', 'Shoarma again this week? I text you. A little bit.'],
  ['You are the only one who listens to my architecture, Eddy. Even if you don\'t listen.', 'Ok. Doei! Is right? Doei. Is a funny word.'],
];
const AGAIN = [
  'Eddy, one more thing: the kapsalon is also a building. Foundation of fries. Do you see it now? You see it.',
  'You know the zaak has 212 tiles on the floor? I counted while waiting. You were late.',
  'If I lose my job, can I sit here every day? The owner says yes if I buy something. So no.',
  'I will draw this zaak on a napkin. Better version. With a second spit.',
  'Sven would never eat here. Is the only reason I like him a little bit.',
  'Ok go, go. You are busy. I sit here one more hour. Thinking. Mostly eating.',
];
const MENU = [['kapsalon', 8.5], ['broodje shoarma', 7], ['döner box', 6], ['shoarma schotel', 9.5]];

export function createRazMeet(d) {
  const { THREE, state, econ, player } = d;
  const S = () => { const e = econ.ensure(); if (!e.razMeet) e.razMeet = { day: -1, st: null, n: 0, bags: {} }; const s = e.razMeet; if (!s.bags) s.bags = {}; return s; };
  const today = () => { const s = S(); if (s.day !== d.day()) { if (s.st === 'go' || s.st === 'asked') d.route(null); s.day = d.day(); s.st = null; s.joint = null; s.calm = false; s.paid = false; } return s; };
  const abs = () => d.day() * 24 + d.hour();
  // shuffle bags in the save: a story comes back only after all the others had their turn
  function draw(key, n) { const s = S(); let b = s.bags[key]; if (!Array.isArray(b) || !b.length) { b = [...Array(n).keys()]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } } const v = b.pop(); s.bags[key] = b; return v % n; }
  let wait = 0, scene = null; // scene: Razim in the zaak while Eddy is inside

  function invite() {
    const s = today(), js = d.joints(); if (!js.length) return false;
    const j = js[Math.floor(Math.random() * js.length)];
    const lines = INVITE[draw('invite', INVITE.length)](j.name);
    if (Math.random() < 0.2 && d.bail) { const b = d.bail(); if (b) { s.st = 'bailed'; d.text([...lines.slice(0, 3), ...b], 'bail'); d.save(); return true; } } // asked and gave up in the same burst (Tristan 2026-12-06)
    s.st = 'asked'; s.joint = j.id; s.jname = j.name; s.until = abs() + 1.5; s.food = draw('menu', MENU.length);
    d.text(lines, 'meet'); d.save();
    if (!S().hinted) { S().hinted = true; setTimeout(() => d.toast('RAZIM WACHT', `Razim is at ${j.name}. Answer him in WhatsKaas (<b>T</b>, Razim) or wait for his call.`, 5), 6000); }
    return true;
  }
  function accept() {
    const s = today(); if (s.st !== 'asked') return false;
    const js = d.joints(), j = js.find((q) => q.id === s.joint); if (!j) return false;
    s.st = 'go'; s.until = abs() + 2.5; wait = 70 + Math.random() * 50;
    d.route(j.x, j.z + 0.6, `Razim · ${j.name}`); d.save();
    setTimeout(() => d.toast(`ROUTE · ${j.name.toUpperCase()}`, `Razim is at the table by the window. ${j.x < 0 ? 'West' : 'East'} along the kade: knock on the door (<b>E</b>).`, 4.5), 3500);
    return true;
  }
  function decline() { const s = today(); if (s.st !== 'asked') return false; s.st = 'no'; d.save(); return true; }
  // the WhatsKaas answer (js/chats.js) or the call (js/phone.js)
  function answer(k) { if (k === 'yes') { if (accept()) return pick(ON_WAY); } else if (k === 'no') { if (decline()) return pick(NO_GO); } return null; }

  function update(dt) {
    const s = today();
    if (scene) { tick(dt); return; }
    if (s.st === 'go') {
      if (abs() > s.until) { s.st = 'late'; d.route(null); d.text(pick(GAVE_UP)); d.save(); return; }
      if (!d.busy() && (wait -= dt) <= 0) { wait = 80 + Math.random() * 70; d.text(WAIT[draw('wait', WAIT.length)], 'chat'); }
      return;
    }
    if (s.st === 'asked') { if (abs() > s.until) { s.st = 'missed'; d.text(['ok', 'i eat alone', 'you don\'t even answer', 'is fine', 'shoarma tomorrow?']); d.save(); } return; }
    if (s.st || !d.free() || d.busy()) return;
    const h = d.hour(), w = d.win ? d.win() : 1;
    if (h > 23 || w <= 0) return; // his spam hours (main.js razWin): weekday evenings, weekend afternoons; the zaak needs time before it closes
    if (s.roll !== d.day()) { s.roll = d.day(); s.wait = Math.random() < (s.n ? 0.5 : 0.85) ? 40 + Math.random() * 300 : -1; } // the first one comes soon
    if (s.wait > 0 && (s.wait -= dt * (w < 1 ? 0.25 : 1)) <= 0) { s.wait = -1; invite(); }
  }

  // ---- inside the zaak (js/zaak.js calls these)
  const TABLE = { x: 1.2, z: 1.2 }, SEAT_R = 0, SEAT_E = 1; // room.chairs[0] (Razim, west of the table) and [1] (Eddy)
  function plate(g, x, z, food) {
    const m = new THREE.Group(); m.position.set(x, 0.78, z); g.add(m);
    const foil = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.05, 0.18), new THREE.MeshLambertMaterial({ color: 0xc8ccd0 })); foil.position.y = 0.025; m.add(foil);
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.035, 0.15), new THREE.MeshLambertMaterial({ color: food === 0 ? 0xf2d060 : 0xb8783a })); top.position.y = 0.065; m.add(top);
    const sal = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.025, 0.06), new THREE.MeshLambertMaterial({ color: 0x6aa83a })); sal.position.set(0.05, 0.09, 0.02); m.add(sal);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.12, 8), new THREE.MeshLambertMaterial({ color: 0xf4f2ec })); cup.position.set(-0.04, 0.06, -0.16); m.add(cup);
    return m;
  }
  let inOn = false;
  function onEnter(j, room) {
    const s = today(); if (s.st !== 'go') return false; // after the chat he goes home: the next visit is just the zaak
    if (s.joint !== j.id) return false;
    if (!scene || scene.room !== room) {
      if (scene) cleanup();
      const p = d.makeRazim(); room.g.add(p); d.sit(p, 0.47);
      const c = room.chairs[SEAT_R]; p.position.set(c.x, 0, c.z); p.rotation.y = c.ry;
      const mine = plate(room.g, TABLE.x - 0.22, TABLE.z, s.food | 0), his = s.st === 'go' ? plate(room.g, TABLE.x + 0.22, TABLE.z, 0) : null;
      scene = { room, p, plates: [mine, his].filter(Boolean), t: 0, eat: 0, j, sat: false };
    }
    if (s.st === 'go') { s.st = 'here'; d.route(null); }
    setTimeout(() => { if (scene) d.say(scene.p, pick(['EDDY! Here! HERE!', 'Eddy! Table by the window!', 'Finally! Sit!', 'Ik ben hier! Here!']), '#b4cc7a'); }, 900);
    if (!inOn) { inOn = true; d.addInteract({ pos: () => (scene ? new THREE.Vector3(scene.room.g.position.x + TABLE.x, 0, scene.room.g.position.z + TABLE.z + 0.75) : new THREE.Vector3(0, -99, 0)), r: 1.7, enabled: () => !!scene && !d.busy(), label: () => (S().st === 'done' ? 'Razim · nog even kletsen' : 'Razim · aanschuiven'), act: () => talk() }); }
    return true;
  }
  function cleanup() { if (!scene) return; const g = scene.room.g; g.remove(scene.p); for (const m of scene.plates) g.remove(m); scene = null; }
  function onLeave() { if (!scene) return; const s = S(); if (s.st === 'here') { s.st = 'go'; const j = d.joints().find((q) => q.id === s.joint); if (j) d.route(j.x, j.z + 0.6, `Razim · ${j.name}`); d.text(pick([['eddy??', 'you came in and went out', 'like a revolving door'], ['where you go', 'your kapsalon is here'], ['eddy you forgot to sit', 'come back']]), 'chat'); } cleanup(); } // walked out without sitting: he still waits
  const reserved = (j) => { const s = today(); return s.joint === j.id && (s.st === 'go' || s.st === 'here') ? [SEAT_R, SEAT_E] : []; };
  function tick(dt) {
    const p = scene.p; d.animate(p, 0, dt); scene.eat += dt; const u = p.userData;
    if (u.arms && u.arms[1] && !scene.talking) u.arms[1].rotation.x = -1.0 - Math.max(0, Math.sin(scene.eat * 1.6)) * 0.55;
    if (!scene.sat && !d.busy() && (scene.t -= dt) <= 0) { scene.t = 7 + Math.random() * 6; if (player.position.distanceTo(p.getWorldPosition(new THREE.Vector3())) < 7) d.say(p, pick(['Sit, sit!', 'Your kapsalon is cold soon!', 'Eddy, here!', 'I ate one patat. Only one.']), '#b4cc7a'); }
  }
  function seat(on) {
    if (!scene) return; const c = scene.room.chairs[SEAT_E], g = scene.room.g.position;
    if (on) { scene.back = { x: player.position.x, z: player.position.z }; player.position.set(g.x + c.x, 0, g.z + c.z); player.rotation.y = c.ry; d.sit(player, 0.47); scene.sat = true; }
    else { d.unsit(player); player.position.set(g.x + TABLE.x, 0, g.z + TABLE.z + 0.9); player.rotation.y = 0; scene.sat = false; }
  }

  function talk() {
    const s = today(); if (!scene) return;
    if (s.st === 'done') { d.dialogue([[R, AGAIN[draw('again', AGAIN.length)]]]); return; }
    seat(true); scene.talking = true;
    const o = OPEN[draw('open', OPEN.length)], a = ARCH[draw('arch', ARCH.length)], jb = JOB[draw('job', JOB.length)], seg = SEGUE[draw('seg', SEGUE.length)], by = BYE[draw('bye', BYE.length)];
    const [food, price] = MENU[s.food | 0];
    d.dialogue([[R, o[0]], [R, o[1]], [E, pick(['Hey Razim.', 'Alright, I\'m here. What happened?', 'Smells good. What\'s going on?', 'Twenty minutes, Razim.'])], [R, a.L[0]], [R, a.L[1]], [E, a.e], [R, a.L[2]]], () => {
      d.choice(R, `<i>Razim waits for your opinion. His ${food} waits for nobody.</i>`, ['Sounds amazing, actually.', 'Razim. It\'s a building.', 'What would something like that cost?'], (i) => {
        const r = i === 0 ? pick(A_LIKE) : i === 1 ? pick(A_BORED) : a.p;
        d.dialogue([[R, r], [R, seg], [R, jb.L[0]], [R, jb.L[1]], [E, jb.e], [R, jb.L[2]]], () => {
          d.choice(R, '<i>Razim looks at you over his glasses. He wants an answer. Any answer.</i>', ['Nobody is out to get you, Razim.', 'Ask Maarten for a raise.', 'Come work for me. The Naknikim get free soup.'], (k) => {
            d.dialogue([[R, (k === 0 ? pick(J_CALM) : k === 1 ? pick(J_RAISE) : pick(J_EDDY))], [R, `Ok. The bill. My ${food} is W ${price % 1 ? price.toFixed(2).replace('.', ',') : price}. Yours is... also there. Hmm.`]], () => bill(s, food, price, by));
          });
        });
      });
    });
  }
  function bill(s, food, price, by) {
    const both = Math.round(price * 2 * 100) / 100, can = d.money() >= both, j = scene ? scene.j : null, w = (n) => `W ${n.toFixed(2).replace('.', ',')}`;
    d.choice(R, `<i>The owner puts the bill on the table: ${food} and a kapsalon, ${w(both)}.</i>`, [can ? `I've got this (${w(both)})` : `I've got this (you have W ${Math.floor(d.money())})`, `Let's split it (${w(both / 2)})`, 'You said you were buying.'], (i) => {
      if (i === 0 && !can) i = 1;
      let lines, rep = 0;
      if (i === 0) { d.addMoney(-Math.round(both)); s.paid = true; s.calm = true; rep = 2; lines = [[R, pick(['Eddy... you pay? For me? Wait, I need to sit down. I am sitting. I need to sit down more.', 'Is the nicest thing anybody did for me this week. The only thing. But also the nicest.', 'You pay! Ok, now I owe you. I hate to owe. I pay you back in shoarma. Next time. Probably.'])], [R, 'Ok. Today I don\'t text you anymore. Promise. ...Maybe one. No. Zero. I am full and happy.']]; }
      else if (i === 1) { d.addMoney(-Math.round(both / 2)); rep = 1; lines = [[R, pick(['Fair. Fifty fifty. Like a good partnership. Like RAZDY\'S, our future shoarma empire.', 'Split. Ok. Is how the Dutch do it. I am integrating.', 'Ok, but I ate three of your patat so actually you pay W 0,40 less. I calculated.'])]]; }
      else lines = [[R, pick(['Buying, yes... I said that. My card is... at the office. In my other jacket. Which is at the office.', 'Ok, ok. I pay. *counts coins* Twenty cent, fifty cent... Eddy do you have a tikkie? No. I pay. I pay.', 'Of course! I always pay! ...Can you hold my phone while I find my wallet? Ok. Found it. It is empty. I pay with card. Ok.'])], [E, '(Razim pays. It takes eleven minutes.)']];
      s.st = 'done'; s.n = (s.n || 0) + 1; d.save();
      d.dialogue([...lines, [R, by[0]], [R, by[1]]], () => {
        if (scene) scene.talking = false; seat(false);
        if (rep && j) { d.rep(j.id, rep, 'shoarma with Razim'); if (i === 0) d.trust(j.id, 2); }
        d.toast('SHOARMA MET RAZIM', i === 0 ? `You paid. Razim is full and happy: no more texts today. The owner noticed, and so did the buurt.` : i === 1 ? 'Fifty-fifty. Razim talked, you listened. The buurt saw you there.' : 'Razim paid, eventually. A friend is a friend.', 4);
        d.beep(880, 0.08, 'triangle', 0.05);
      });
    });
  }
  const calm = () => { const s = today(); return !!s.calm || s.st === 'asked' || s.st === 'go' || s.st === 'here'; };
  return { update, invite, accept, decline, answer, onEnter, onLeave, reserved, calm, inZaak: () => !!scene, active: (id) => { const s = today(); return s.st === 'go' && s.joint === id; }, asked: () => { const s = today(); return s.st === 'asked' ? s.jname : null; }, state: () => S(), ARCH, JOB };
}
