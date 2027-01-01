// Buurtmomenten (Tristan 2026-12-24: "add more details, random encounters etc with people from the neighbourhood"). Random
// encounters for js/wijkleven.js that belong to one quarter (at: the town keys where they can happen), in the same shape as
// the rest (who, line, opts, res; a result may be a list and one of them comes out; "E: ..." is Eddy; parts = a story told
// over several days). They match the dressing of js/cultuur.js: tea and couscous in De Zandwijk, twatwa, domino and roti in
// the docks, oat milk and bakfietsen in Noord, the draaiorgel and the kaasboer in the centrum, the buren at home.
// The people are the buurt itself, never the gang: warm, nosy, generous, a bit much. Weighted up (w), so in its own quarter
// a local moment comes before a generic one.
import { zandLook } from './shoarma.js';

const HOME = ['spekbuurt', 'uitjesbuurt', 'kroketkade', 'komijn'];
export const buurtEnc = (L) => {
  const Z = (i) => zandLook(i + 300); // De Zandwijk's own wardrobe
  const D = { // the docks: Surinamese, Antillean and Amsterdam faces
    oom: L({ skin: 0x6a4630, hair: 0xb8b0a2, hs: 'buzz', stache: 1, body: 'stocky', shirt: 0xf4f2ec, jacket: 0x2a3a5a, pants: 0x3a3a40, hat: 'fedora', hatC: 0x2a2a2a }),
    tante: L({ fem: 1, skin: 0x7a4a30, hair: 0x1a1210, hs: 'big', body: 'fat', shirt: 0xe8b020, pants: 0x3a7a4a, skirt: 0x3a7a4a }),
    jongen: L({ skin: 0x8a5a3a, hair: 0x1a1210, hs: 'buzz', body: 'slim', shirt: 0x1f3a8a, jacket: 0xf9e814, pants: 0x1a1a22, hat: 'ballcap', hatC: 0x1f3a8a }),
    dames: L({ fem: 1, skin: 0x5a3a28, hair: 0x1a1210, hs: 'curly', body: 'slim', shirt: 0xc8102e, pants: 0xf4f2ec, skirt: 0xf4f2ec }),
  };
  const N = { // Noord
    barista: L({ skin: 0xf0c8a8, hair: 0x7a4a28, hs: 'long', beard: 0x7a4a28, body: 'slim', shirt: 0xe8dcc0, jacket: 0x6a8a6a, pants: 0x3a3a40, hat: 'beanie', hatC: 0xe8862c }),
    papa: L({ skin: 0xe8b896, hair: 0xc8a060, hs: 'normal', beard: 0xc8a060, glasses: 1, body: 'slim', shirt: 0x5ac0c0, jacket: 0x2a2a2a, pants: 0xc8b89a }),
    founder: L({ fem: 1, skin: 0xf2d0b8, hair: 0x2a1e14, hs: 'long', glasses: 1, body: 'slim', shirt: 0xf4f2ec, jacket: 0xe87a9a, pants: 0x2a2a30 }),
  };
  const A = { // the centrum and home
    orgel: L({ skin: 0xf0c0a0, hair: 0xd8d4cc, hs: 'normal', stache: 1, body: 'big', shirt: 0xae1c28, jacket: 0x1a2a4a, pants: 0x2a2a30, hat: 'peaked', hatC: 0x1a2a4a }),
    kaasboer: L({ skin: 0xf2c4a8, hair: 0xe8d090, hs: 'normal', body: 'stocky', shirt: 0xf4f2ec, jacket: 0xf4f2ec, pants: 0x2a3a5a, hat: 'fedora', hatC: 0xf2c31a }),
    buurvrouw: L({ fem: 1, skin: 0xf0c8a8, hair: 0xc89a5a, hs: 'big', glasses: 1, body: 'fat', shirt: 0x8a5a7a, jacket: 0x3a4a6a, pants: 0x3a3a40 }),
    kids: L({ skin: 0xf2d0b8, hair: 0xe8c860, hs: 'normal', body: 'slim', shirt: 0xf08a1a, pants: 0x2a3a5a }),
    opa: L({ skin: 0xe8b896, hair: 0xe8e4dc, hs: 'normal', glasses: 1, body: 'stocky', shirt: 0xe8e0c8, jacket: 0x4a4a3a, pants: 0x4a4a3a, hat: 'fedora', hatC: 0x4a4a3a }),
  };
  return [
    // ---------------------------------------------------------------- De Zandwijk
    { id: 'z-thee', at: ['sand'], w: 6, look: Z(1), who: 'Ammo Driss', line: 'Eddy! Sit, sit. Mint tea. You are too thin. Who is feeding you? Your father? Your father feeds the whole city and forgets his own son.', opts: ['Sit and drink a glass', '"Next time, ammo, I have a delivery."'], res: [
      { rep: 4, say: ['(He pours from shoulder height. Not a drop on the table.)', 'Three sugars. Four is for weddings.', 'E: It is very sweet.', 'Life is bitter enough, habibi. Drink.'] },
      { rep: 1, say: ['Delivery, delivery. Always running. When you are my age you will sit here, and I will be the one running. Inshallah not.'] }] },
    { id: 'z-couscous', at: ['sand'], w: 5, look: Z(7), who: 'Tante Khadija (from her window)', line: 'Jij! Freddy\'s boy! Wait there. I made couscous for twelve and only nine came. Take the pan. TAKE THE PAN.', opts: ['Take the pan', '"I just ate, Tante."'], res: [
      { rep: 5, say: ['(A warm pan comes down in a bag on a rope.) Bring the pan back washed. Not like last time. I know it was you.', 'E: That was Pa.', 'Same family.'] },
      [{ rep: 2, say: ['Just ate. Just ate! Look at him. (The bag comes down on the rope anyway.) For later.'] }, { rep: 2, say: ['Ate what? Shoarma? That is not food, that is a snack with ambitions. (She shuts the window, hurt. Then opens it to wave.)'] }]] },
    { id: 'z-kruiden', at: ['sand'], w: 4, look: Z(12), who: 'Si Mohammed, the old spice man', line: 'You sell spice, they say. Smell this. My grandfather\'s ras el hanout. Tell me three things that are in it, and it is yours.', opts: ['"Kardemom, komijn and rose petals."', '"Kipkruiden?"'], res: [
      { rep: 5, stock: ['raselhanout', 2], say: ['(He looks at you for a long time.) Rose petals. Nobody says rose petals. Take two kilo. Do not tell my sons.'] },
      { rep: 1, say: ['(He laughs until he has to sit down.) Kipkruiden. Kipkruiden! Go, go. I am telling everybody at the mosque.'] }] },
    { id: 'z-bruiloft', at: ['sand'], w: 3, look: Z(3), who: 'A cousin in a suit', line: '(Car horns, a darbuka, ululating from a balcony.) My cousin\'s wedding! The cars go round the block three times. You are on the route. Dance, or it is bad luck. For you.', opts: ['Dance on the pavement', 'Put W 20 in the envelope', 'Step back'], res: [
      { rep: 4, say: ['YES! Look at him! Somebody film this! (Somebody films this.)', 'E: Delete that.', 'It is on the family WhatsApp already. 214 people.'] },
      { money: -20, rep: 5, say: ['Twenty! From a stranger! You are invited. Saturday, the zaal above the bakery. Bring nothing. Bring your father.'] },
      { say: ['(The cars go past, all of them honking at you personally. The third time round they wave.)'] }] },
    { id: 'z-schotel', at: ['sand'], w: 3, look: Z(9), who: 'A man on a balcony', line: 'Broer! Hold this cable. No, higher. HIGHER. The match starts in four minutes, Raja against Wydad, and my dish is looking at Belgium.', opts: ['Hold the cable up', '"Stream it like a normal person."'], res: [
      [{ rep: 3, say: ['(A cheer from inside.) PICTURE! Do not move. You live here now. I will bring you tea at half time.'] }, { rep: 2, say: ['(Static. Static. A Belgian cooking show.) ...That is also nice. Stay, the chef is making couscous wrong.'] }],
      { say: ['A stream! On a phone! Like an animal! (He pulls the cable back up, offended, and shouts to the street that the Kipkruidenkwartier has no culture.)'] }] },
    // ---------------------------------------------------------------- De Duistere Dokken
    { id: 'd-twatwa', at: ['docks'], w: 6, look: D.oom, parts: [
      { who: 'Oom Ronald with a birdcage', line: 'Fa waka, boi? Look. My twatwa. Sunday he sang 141 times in fifteen minutes. The judge counted twice. Are you a bird man?', opts: ['"Let me hear him."', '"I have a van, not a bird."'], res: [
        { rep: 3, gag: 1, say: ['(He whistles once. The bird answers with a long, ridiculous, beautiful song.)', 'You hear that? That is Paramaribo. That is my father\'s yard. Come Sunday, the park, eight in the morning.'] },
        { rep: 1, gag: 1, say: ['A van does not sing, boi. A van coughs. (He covers the cage so the bird does not have to hear this.)'] }] },
      { who: 'Oom Ronald, very serious', line: 'Sunday. Big contest. My bird against Lucien\'s bird. Lucien feeds his with cucumber from Albert Heijn. I need a man who can stand next to me and look dangerous.', opts: ['Stand next to him and look dangerous', 'Put W 25 on his bird'], res: [
        [{ rep: 4, gag: 1, say: ['(You stand. You look dangerous. Lucien\'s bird gets nervous and sings only 96 times.)', 'He won! WE won! Boi, you are family now. My wife will call you.'] }],
        [{ money: 40, rep: 2, gag: 1, say: ['158 times! A record! Here, your money, and a bit. Lucien is crying in the car park.'] }, { money: -25, rep: 1, gag: 1, say: ['(The bird does not sing. Not one time. It looks at you.) ...He is shy with strangers, boi. Next year.'] }]] }] },
    { id: 'd-domino', at: ['docks'], w: 5, look: D.jongen, who: 'Uncle Jerry at the domino table', line: '(SLAM. A stone hits the table so hard the drink jumps.) We are three! We need a fourth. You know domino? Not your mother\'s domino. Our domino.', opts: ['Sit down and play (W 15 a round)', '"I only know the falling-down kind."'], res: [
      [{ money: 30, rep: 3, say: ['(Your last stone. SLAM.) Kapot! The new boy wins! (Jerry stands up and walks round the block to calm down.)'] }, { money: -15, rep: 2, say: ['(They play so fast you see only hands.) Kapot. Pay up. Come back, we will teach you. For W 15 a lesson.'] }],
      { rep: 1, say: ['(They laugh so hard one of them has to lie down on the bench.) The falling-down kind! Sit, sit, we will teach you. Tomorrow. Today we are busy laughing.'] }] },
    { id: 'd-roti', at: ['docks'], w: 5, look: D.tante, who: 'Tante Lydia from the roti shop', line: 'Eh eh! Look at you. Grey in the face. That is no way to run a business. Come inside, roti kip, kousenband, egg, the works. You pay when you are rich.', opts: ['"I am already rich, Tante." (pay W 9)', 'Eat now, pay later'], res: [
      { money: -9, rep: 3, say: ['Rich! He says rich. (She gives you the change and an extra egg anyway.) Rich people also need an egg.'] },
      { rep: 4, say: ['(The roti is as big as a pillow and as hot as the sun.) Good. I wrote you in my book. Page with the Abdavissies. You are the only one who pays back.'] }] },
    { id: 'd-dushi', at: ['docks'], w: 4, look: D.dames, who: 'A woman with a speaker on wheels', line: 'Bon bini, dushi! You walk like you have never heard tumba in your life. That is a tragedy. One song. Just one.', opts: ['Dance one song', '"Can you turn it down a bit?"'], res: [
      { rep: 4, say: ['(Three aunties come out of the toko to judge your hips.)', 'Not bad for a makamba! Next time move the shoulders too.', 'E: What is a makamba?', 'You. You are a makamba, dushi.'] },
      { say: ['Down? DOWN? (She turns it up. The whole street dances at you. You walk on with what dignity is left.)'] }] },
    { id: 'd-pom', at: ['docks'], w: 3, look: D.oom, who: 'A man with an enormous tray', line: 'Boi! You have arms. My daughter\'s verjaardag, and I have the pom. Forty portions. My back is from 1961. Carry it to the third floor? Only the third.', opts: ['Carry the pom', '"Ask the Abdavissies, they carry everything."'], res: [
      { rep: 5, money: 10, say: ['(Thirty aunties in the doorway, all of them pointing at a chair for you.) Sit. Eat. Take some home. And W 10 for the stairs, I insist, I insist.'] },
      { rep: -1, say: ['The Abdavissies only carry things that are not theirs. (He climbs the stairs alone, slowly, telling you about his back the whole way up.)'] }] },
    // ---------------------------------------------------------------- Hipsterheuvel
    { id: 'n-latte', at: ['nosh'], w: 5, look: N.barista, who: 'Daan, barista', line: 'Hey man, quick one. New latte. Oat, a single-origin from a farm that has a podcast, and a pinch of komijn. I heard you are the komijn guy. Rate it?', opts: ['"Honestly? Lekker."', '"Tastes like a wet sock with komijn."'], res: [
      { rep: 3, say: ['YES. It goes on the menu as the Eddy. Nine euro. You get a free one on Tuesdays. Between 7 and 7:15.'] },
      { rep: 2, say: ['(He writes it down.) "Wet sock, komijn." That is so honest. That is the tagline. You just did our branding, man.'] }] },
    { id: 'n-bakfiets', at: ['nosh'], w: 5, look: N.papa, who: 'A dad with a bakfiets', line: '(The bakfiets fills the whole pavement. Two toddlers in rain capes look at you.) Sorry! Sorry. Ziggy-Wolf and Lotus need to see a real working man. Can you say hello? Say something about work.', opts: ['"Hallo. I mix spice. It is hard work."', '"Kids, never go into business."'], res: [
      { rep: 3, say: ['(Ziggy-Wolf offers you a rice cake. It is wet.)', 'That was beautiful. Lotus is going to be a spice person now. Last week it was a beekeeper.'] },
      { rep: 1, say: ['(The dad nods slowly.) That is... actually what I tell them too. I used to be in consulting. (He pedals off staring at the sky.)'] }] },
    { id: 'n-startup', at: ['nosh'], w: 4, look: N.founder, parts: [
      { who: 'Fleur, founder', line: 'Okay so: SpiceDrop. It is like Uber, but for spice. You open the app, and a guy on an e-bike brings you one gram of paprika in eleven minutes. I need a spice partner. Pre-seed. W 50.', opts: ['Invest W 50', '"One gram?"'], res: [
        { money: -50, rep: 2, gag: 1, say: ['Amazing! You are on the cap table! (She shows you the cap table. It is a napkin. You are on it, in pen.)'] },
        { rep: 1, gag: 2, say: ['One gram is the MVP, Eddy. Think big. Think small. Think big about small.'] }] },
      { who: 'Fleur, founder, tired', line: 'So. SpiceDrop pivoted. Now it is a newsletter about spice. Then it pivoted again. Now it is a podcast about the newsletter. You still in?', opts: ['"I want my W 50 back."', '"Pivot to selling my blends."'], res: [
        [{ money: 75, rep: 1, gag: 1, say: ['Back? We had an exit! A guy from Zuid bought the podcast. Here: W 75. Your return. Do not tell the other investors, they are my parents.'] }, { rep: 1, gag: 1, say: ['Back? Eddy, money is a construct. (She gives you a tote bag with SPICEDROP on it. That is your return.)'] }],
        { rep: 4, gag: 1, say: ['(She stares into the distance.) Real product. Real spice. Real money. Eddy. That is so radical. Can I put you on LinkedIn?'] }] }] },
    { id: 'n-zuurdesem', at: ['nosh'], w: 3, look: N.barista, who: 'A man with a jar', line: 'Hi. This is Brian. He is a sourdough starter. Eleven years old. I am moving to Lisbon and Brian cannot fly. Will you take him? He likes rye and jazz.', opts: ['Adopt Brian', '"I have a warehouse, not a bakery."'], res: [
      { rep: 4, say: ['(He hands over the jar with both hands, crying a little.) Feed him on Sundays. Talk to him. Send me photos. Not too many. Some.'] },
      { rep: 1, say: ['A warehouse is just a very big kitchen, man. (He walks off holding Brian against his chest.)'] }] },
    // ---------------------------------------------------------------- Oude Kaaswijk
    { id: 'a-orgel', at: ['lampas'], w: 5, look: A.orgel, who: 'Gerrit, organ man', line: '(The draaiorgel plays "Aan de Kaasterdamse grachten". He rattles his copper cup in rhythm, right under your nose.) Eén muntje voor de kunst, jongen. One coin for the art.', opts: ['Rattle W 5 into the cup', 'Request "Bloed, zweet en tranen" (W 15)', 'Walk on'], res: [
      { money: -5, rep: 2, say: ['(Rattle rattle.) Dank je! My grandfather played this organ for your grandfather. He didn\'t tip either. You are better.'] },
      { money: -15, rep: 4, say: ['(The organ plays Hazes. A tourist cries. A Lampas boy across the plein sings along without noticing.)', 'Every time. Every time, jongen.'] },
      { say: ['(The cup follows you three metres down the street, rattling sadly.)'] }] },
    { id: 'a-kaas', at: ['lampas'], w: 5, look: A.kaasboer, who: 'Kaasboer Jaap', line: 'Proeven, meneer? Jong, belegen, oud, overjarig, or the one we call "Opa", which is so old it has a pension. On a cocktail stick. Free.', opts: ['Try "Opa"', 'Buy a wheel of belegen (W 25)'], res: [
      { rep: 2, say: ['(It crunches. It bites back. Your eyes water.)', 'E: That is... strong.', 'Two years in the cellar, meneer. Like my brother-in-law.'] },
      { money: -25, rep: 4, say: ['A wheel! A man of taste. (He rolls it to you like a tyre.) Do not put it in the fridge. If anybody puts it in the fridge, I hear about it.'] }] },
    { id: 'a-haring', at: ['lampas'], w: 4, look: A.opa, who: 'A man at the haringkar', line: 'Hollandse Nieuwe, jongen. Look how I eat him: by the tail, head back, like a gull. Onions? Pickles? Or are you one of those broodje people?', opts: ['Eat one by the tail (W 4)', '"Broodje, please."'], res: [
      { money: -4, rep: 3, say: ['(You eat it by the tail. Half the plein applauds. A tourist takes a photo.)', 'A real Kaasterdammer. My heart is warm. My hands are fishy.'] },
      { rep: 1, say: ['Broodje. (He looks at the sky.) My father would have walked away. I will stay. I am modern.'] }] },
    { id: 'a-fietstoerist', at: ['lampas'], w: 3, look: A.kids, who: 'A tourist on a rental bike', line: '(Wobbling, in the tram lane, phone in one hand.) EXCUSE ME! Is this the bike road? Why is everybody ringing at me? Why is the tram ringing at me?', opts: ['Steer him onto the fietspad', '"Keep going, you\'re doing great."'], res: [
      { rep: 3, say: ['(You guide him onto the red tarmac. Six locals nod at you. One says "eindelijk".)', 'Thank you! Your city is very beautiful and very aggressive!'] },
      { rep: -1, say: ['(He keeps going. The tram keeps ringing. Somewhere behind you a fietser says something about tourists that cannot be printed in the Krant.)'] }] },
    // ---------------------------------------------------------------- Kipkruidenkwartier, at home
    { id: 'h-pakket', at: HOME, w: 5, look: A.buurvrouw, parts: [
      { who: 'Buurvrouw Truus', line: 'Eddy! I have a parcel for you. Third one this week. The bezorger knows my name now. He tells me about his divorce. Here. It is ticking.', opts: ['Open it there', '"Thanks, Truus. Keep the bezorger."'], res: [
        [{ rep: 2, gag: 1, say: ['(It is a kitchen timer and a tin of saffron from a fan in Haarlem. "For the Spice Master. Two minutes per bag.")', 'Saffron! Truus gets a pinch. Truus always gets a pinch.'] }, { rep: 2, gag: 1, say: ['(It is an alarm clock. Shooki ordered it to your address so you would stop sleeping through deliveries.)', 'Your cousin is a good boy. Bad at addresses.'] }],
        { rep: 2, gag: 1, say: ['Keep him? He needs somebody, the poor man. (She takes his number off the parcel.)'] }] },
      { who: 'Buurvrouw Truus, beaming', line: 'Eddy! The bezorger and me are going to the Zaterdagmarkt together. Like a date. At my age. And it is your fault, with your parcels. Order more.', opts: ['"Congratulations, Truus!"', '"I will order a sofa."'], res: [
        { rep: 4, gag: 1, say: ['(She hugs you. She smells of 4711 and kibbeling.) If it goes well you are the witness. If it goes badly, I blame you.'] },
        { rep: 3, gag: 1, say: ['A sofa! He will have to carry it up himself. Two hours at least. You are an angel.'] }] }] },
    { id: 'h-ranja', at: HOME, w: 5, look: A.kids, who: 'Two kids with a table', line: 'Ranja! Ranja! One Wilder a cup! Two Wilders if you want it in a clean cup!', opts: ['Buy a clean cup (W 2)', 'Buy the whole jug (W 10)'], res: [
      { money: -2, rep: 2, say: ['(It is very sweet and very orange.) Our mum says you are the spice man. Can you put kipkruiden in ranja?', 'E: No.', 'We will try anyway.'] },
      { money: -10, rep: 4, say: ['THE WHOLE JUG! (They close the stand immediately and run to the snoepwinkel screaming.)'] }] },
    { id: 'h-opa', at: HOME, w: 4, look: A.opa, who: 'Opa Gijs on his bench', line: 'You are Freddy\'s. I can see it in the walk. Your father sold spice from a bakfiets on this kade in 1979. Nobody bought anything. Then one day, a whole restaurant. Do you know which one?', opts: ['"Tell me."', '"Not now, Opa."'], res: [
      { rep: 4, say: ['De Gouden Pan. Gone now. The cook was a big Turkish man with an even bigger moustache. Your father gave him the first bag for free. "Rule number one," he said.', 'E: Rule number one?', 'He never told me rule number two. Ask him.'] },
      { rep: 1, say: ['Not now, not now. Young people are always not now. Then I am dead and the story with me. (He closes his eyes. He is not dead. He is just making a point.)'] }] },
    { id: 'h-heftruck', at: HOME, w: 3, look: L({ skin: 0xe8b896, hair: 0x6a4a2a, hs: 'normal', beard: 0x5a3a20, body: 'stocky', shirt: 0xe8b020, jacket: 0x2a4a2a, pants: 0x3a3428 }), who: 'Kees de Klusser', line: 'Eddy, buurman. My new kitchen is on a pallet in the street. Your heftruck. Five minutes. Nobody will know. I will take the long way round your Naknikim.', opts: ['"Go on then."', '"Insurance, Kees."'], res: [
      [{ rep: 4, say: ['(Five minutes later the kitchen is in. A pallet of tiles is on its side in Truus\'s geraniums. Nobody knows.)'] }, { rep: 3, money: 20, say: ['(He comes back sweating with W 20 and a box of tompoezen.) For the Naknikim. Do not ask about the lamp post.'] }],
      { rep: -1, say: ['Insurance. (He looks at his pallet, then at his back.) Freddy would have said yes. (He starts carrying the kitchen up in pieces.)'] }] },
  ];
};
