// De Kroon van Kaasland, part 3: who Eddy plays against. Season 1 is Kruidenkoning Kemal; whoever loses the crown makes room for the next
// name from the Top 10 (js/top10.js), and after all four they come back, stronger and with one more trick. Each one changes one rule:
//   cheap  Hans & Conny Blokaas: always cheaper, so a week of lower prices does nothing
//   twins  Gebroeders Nootmuskaat: two districts at once, each about half as hard, and a raid on one brother stops the other for a night
//   fame   Steven Zeegaal: a gunst counts double, and on Zaterdag he gives a free show in the district he pushes (js/kroon.js KR.fame)
// Everything about them is data: js/kroon.js (rules, cards, Krant), js/kroonstraat.js (posters, men, stall, vans), js/kroondam.js (the
// Dam), js/livery.js, js/kaping.js TRUCKS and js/mission.js (their crew in a raid, their hall: js/levels/kroonhallen.js) read it from here.

// looks and men: a spec for js/buurtfolk.js mk(), or the name of a look in js/characters.js. No imports here: node tools read this file too.
const cap = (s) => s[0].toUpperCase() + s.slice(1);
export const RULES = {
  cheap: { short: 'always cheaper', line: (c) => `${c.nm} ${c.pl ? 'are' : 'is'} always cheaper: lower prices do nothing this season.` },
  twins: { short: 'two at once', line: (c) => `${cap(c.he)} ${c.pl ? 'push' : 'pushes'} two districts a week, each about half as hard. Win a raid in one and the push in the other stands still for a night${c.pl ? ': they blame each other' : ''}.` },
  fame: { short: 'free shows', line: (c) => `A gunst counts double. But on Zaterdag ${c.he} ${c.pl ? 'give' : 'gives'} a free show in the district ${c.he} ${c.pl ? 'push' : 'pushes'}: -7, unless you did a gunst there that week.` },
};

export const ORDER = ['kemal', 'blok', 'noot', 'zee'];
export const WIE = {
  kemal: {
    id: 'kemal', nm: 'Kemal', full: 'Kruidenkoning Kemal', from: 'Zaandam', pl: false, he: 'he', his: 'his', him: 'him', rule: null,
    c: '#5a2468', hex: 0x5a2468, c2: '#7a3a8c', gold: '#ffd24a', goldHex: 0xffd24a, bar: '#6a2a78', plate: 'KE-01-NG', truck: 'Kruidenkoning',
    looks: [({ skin: 0xd8a880, hair: 0x1a1210, hs: 'slick', stache: 1, body: 'fat', jacket: 0x5a2468, shirt: 0x5a2468, under: 0xffd24a, pants: 0x2a1430, shoes: 0xf2efe6, chain: 1, watch: 1, v: 1.6, calm: 0.5 })],
    men: [
      ({ skin: 0xd8a880, hair: 0x1a1210, hs: 'buzz', beard: 0x1a1210, body: 'stocky', jacket: 0x5a2468, shirt: 0x5a2468, under: 0xffd24a, pants: 0x241a2a, hat: 'ballcap', hatC: 0x5a2468, chain: 1, calm: 0.5 }),
      ({ skin: 0xf0c8a8, hair: 0xb89058, hs: 'slick', body: 'slim', jacket: 0x5a2468, shirt: 0x5a2468, under: 0xf2efe6, pants: 0x2a2a30, hat: 'ballcap', hatC: 0xffd24a, calm: 0.4 }),
      ({ skin: 0xb8845a, hair: 0x1a1210, hs: 'normal', stache: 1, body: 'fat', jacket: 0x6a3478, shirt: 0x6a3478, under: 0x1a1a1e, pants: 0x241a2a, chain: 1, calm: 0.7 })],
    say: {
      push: ['Gratis paprika! Van de Kruidenkoning!', 'Eén koning, jongen. Staat op de bus.', 'Proeven? Komt vers uit Zaandam.', 'Jij bent toch die kleine van Freddy? Ook een zakje?', 'Kemal betaalt. Jij niet, hoor ik.', 'Pak een flyer. Neem er twee, wij moeten er duizend kwijt.'],
      stop: ['De paprika is op. Vraag maar aan de A10.', 'Onze truck is... onderweg. Al twee dagen.', 'Vandaag alleen flyers. Baas is boos.', 'Weet jij iets van een truck? Nee? Dacht ik al.'],
      held: ['Nieuwe leverancier hier. Nieuwe koning.', 'Eddy wie?', 'Dit is nu Kemal-gebied, vriend.', 'Je bent te laat, spice boy.'] },
    poster: { l1: 'KRUIDEN', l2: 'KONING', sub: 'Kemal · Zaandam', slogan: 'Er is er maar één.' }, sticker: ['KEMAL', 'levert hier'], stall: ['GRATIS', 'PAPRIKA', 0xc8241a, 0xe8a820],
    gang: { faction: 'ZAANDAMMERS', factionName: 'Zaandammers', foeCap: 0xffd24a,
      foeLooks: [{ front: '#5a2468', shirt: 0x5a2468, pants: 0x241a2a }, { front: '#ffd24a', shirt: 0xffd24a, pants: 0x5a2468 }, { front: '#f2efe6', shirt: 0xf2efe6, pants: 0x5a2468 }, { front: '#7a3a8c', shirt: 0x7a3a8c, pants: 0x1a1a22 }],
      alertLines: ['Voor de koning!', 'Hé! Dit is Kemals tent!', 'Daar heb je Eddy Junior!', 'Zaandam! Zaandam!', 'Pak hem! De baas betaalt per blauwe plek!', 'Niet op de paprika schieten!', 'Bel Kemal! Nee, eerst schieten!'] },
    crew: { name: 'Kruidenkoning Kemal', col: '#c98ae0' }, inJoint: 'Kemal\'s Zaandammers are in there this week',
    how: ['half his vans', 'a row of vans', 'every van he has'], home: 'His vans go back to Zaandam for now.',
    offer: { first: 'Eddy Jr.? Kemal. There is one king of spice, jongen. It says so on my van. Your oom Gerrit came by, soaking wet, with a very good lawyer. He told me where all your customers live.', lost: 'The crown fits me, jongen. Come and try to take it off.', skip: 'Changed your mind, jongen? The van still says king.', back: 'Remember me, jongen? I bought more vans. And I learned something from the others.' },
    end: { won: 'Fine. King of Kaasland. I am still king of Zaandam. And of the A8.', lost: 'One king, jongen. I said it.' },
    news: { won: 'Kruidenkoning Kemal had "king" painted off his van the same night. "Temporarily," he says.', lost: ['KEMAL DRAAGT DE KROON', 'Kruidenkoning Kemal wore the crown on the A10 with his window open. "It says so on my van," he says. "Now it says so everywhere."'], push: ['Kemal\'s vans roll into #', 'Kruidenkoning Kemal from Zaandam hands out free paprika in #. An older gentleman in a wet coat, who will not give his name, points out the good customers. "I know the family," he says.'] },
    dam: {
      won: [['r', 'Read it out, mevrouw. The flyers are printed. The cake is ordered. It says "Kemal".'], 'read', ['r', 'I want a recount.'], ['n', 'That was the recount.'], ['g', '(dripping) Your father never wore a crown, jongen.'], ['e', 'He never needed one, oom. ...It is a bit tight. Does it come in a large?']],
      lost: [['r', 'Read it out slowly, mevrouw. My mother is filming.'], 'read', ['r', 'One king, jongen. It says so on my van. Now it also says so on my head.'], ['g', '(dripping) I told him where your customers live. I never told him how they like their shoarma.'], ['e', 'Enjoy it, Kemal. I still have every joint I had. And four weeks is not that long.']], boo: 'Nou ja, gratis paprika...' },
    hall: { id: 'kemalhal', name: 'Kruidenkoning Cash & Carry', place: 'Zaandam', tip: 'Kemal holds court in the back of his own Cash & Carry. On a throne. It is a garden chair with gold paint.' },
  },
  blok: {
    id: 'blok', nm: 'Hans & Conny', full: 'Hans & Conny Blokaas', from: 'Almere', pl: true, he: 'they', his: 'their', him: 'them', rule: 'cheap',
    c: '#1a3a7a', hex: 0x1a3a7a, c2: '#2a55a0', gold: '#ffffff', goldHex: 0xf2f4f8, bar: '#2a4a8a', plate: 'BL-1994-K', truck: 'Blokaas Specijeren',
    looks: [ // Hans and Conny, as in js/blokaas.js: windbreakers, nothing newer than 1994
      ({ skin: 0xe8b090, hair: 0x8c7a5e, hs: 'normal', glasses: 1, body: 'slim', jacket: 0x6a6a5e, shirt: 0x6a6a5e, under: 0xd8d4c8, pants: 0x3a3c44, shoes: 0x3a2a1a, calm: 1, smile: 0 }),
      ({ fem: 1, skin: 0xf0c0a4, hair: 0x8a5a30, hs: 'big', body: 'stocky', jacket: 0xf0c4cc, shirt: 0xf0c4cc, under: 0xf4f2ec, pants: 0x2a2a34, skirt: 0x2a2a34, calm: 0.6, smile: 0 })],
    men: [
      ({ skin: 0xf0c8a8, hair: 0xb8b4ac, hs: 'normal', glasses: 1, body: 'slim', jacket: 0x1a3a7a, shirt: 0x1a3a7a, under: 0xf2f4f8, pants: 0x4a4c54, calm: 1 }),
      ({ skin: 0xe0b090, hair: 0x7a5a30, hs: 'buzz', stache: 1, body: 'fat', jacket: 0x1a3a7a, shirt: 0x1a3a7a, under: 0xd8dce4, pants: 0x3a3c44, hat: 'ballcap', hatC: 0x1a3a7a, calm: 0.9 }),
      ({ skin: 0xc89070, hair: 0x2a1a12, hs: 'normal', body: 'stocky', jacket: 0x2a55a0, shirt: 0x2a55a0, under: 0xf2f4f8, pants: 0x2a2c34, calm: 0.8 })],
    say: {
      push: ['Halve prijs! Alleen vandaag. En morgen.', 'Is het lekker? Het is goedkoop.', 'Proefzakje? Tien cent. Tasje? Ook tien cent.', 'Hans zegt dat u te duur bent. Hij heeft het uitgerekend.', 'Bonnetje nodig? Papier kost geld, hoor.', 'Conny zit in de bus. Die huilt voor een parkeerkorting.'],
      stop: ['De aanbieding is op. De truck ook.', 'Hans telt de pallets. Er is er geen één.', 'Conny is overstuur. Dit overkomt ons altijd.', 'Vandaag geen halve prijs. Er is niks om te halveren.'],
      held: ['Hier wordt nu op de kleintjes gelet.', 'Eddy? Die is 23,6 procent te duur.', 'Van smaak kun je de huur niet betalen.', 'Graag gepast betalen.'] },
    poster: { l1: 'HALVE', l2: 'PRIJS', sub: 'Blokaas · Almere', slogan: 'Smaak kost extra.' }, sticker: ['BLOKAAS', 'altijd goedkoper'], stall: ['HALVE', 'PRIJS', 0xb8b0a0, 0x9a927e],
    gang: { faction: 'BLOKAAS', factionName: 'Blokaas crew', foeCap: 0x1a3a7a,
      foeLooks: [{ front: '#1a3a7a', shirt: 0x1a3a7a, pants: 0x3a3c44 }, { front: '#f2f4f8', shirt: 0xf2f4f8, pants: 0x1a3a7a }, { front: '#2a55a0', shirt: 0x2a55a0, pants: 0x2a2c34 }, { front: '#8a9098', shirt: 0x8a9098, pants: 0x1a3a7a }],
      alertLines: ['Hé! Heeft u een afspraak?!', 'Pak hem! Maar let op de kogels, die kosten geld!', 'Dit staat niet in het rooster!', 'Wij krijgen minimumloon voor dit!', 'Niet op de pallets schieten! Hans telt ze!', 'Dat is die dure!', 'Bel Hans! Nee, sms, dat is goedkoper!'] },
    crew: { name: 'Blokaas Specijeren', col: '#8ab4ff' }, inJoint: 'Blokaas put the cheapest security of Almere in there this week',
    how: ['a small offer', 'a row of vans', 'everything at half price'], home: 'They drive back to Almere, at 80, to save petrol.',
    offer: { first: 'Goedemiddag. Hans Blokaas. We have calculated that you are 23.6 percent too expensive. Everywhere. (a woman, further away) HANS! Tell him what he did to us! (Hans) Conny says you know what you did.', lost: 'Hans Blokaas. The crown was appraised. It is worth more than the hall. We keep it in a sock. Goodbye.', skip: 'Hans Blokaas. You said "not now" four weeks ago. I have written it down. It is now "now".', back: 'Hans Blokaas. We have been watching the others from across the street. Looking is free. We took notes.' },
    end: { won: 'That is correct. I counted along. (Conny) It is always the same, Hans! Always us!', lost: 'Do we have to pay tax on a crown? We will give it back if we have to pay tax.' },
    news: { won: 'Hans Blokaas confirmed the count "to the last receipt". Conny Blokaas asked if there was a prize for second place. There was not. She took the flowers from the stage.', lost: ['BLOKAAS PAKT DE KROON, MET KORTING', 'Hans and Conny Blokaas took the bus home with the crown in a carrier bag. The bag was ten cents. "That was not mentioned beforehand," says Conny.'], push: ['Half price in #: Blokaas is in town', 'Two blue vans from Almere sell spice at half price in #. "We are just a small family business," says Conny Blokaas, from the passenger seat. The queue was long. The spice, readers say, tastes "of beige".'] },
    dam: {
      won: [['r', '(Hans) I have counted it too, mevrouw. From the other side of the street.'], 'read', ['r', '(Conny) You see, Hans? It is always us! The whole Damp is against us!'], ['n', 'Mevrouw Blokaas, those flowers belong to the stage.'], ['g', '(dripping) In 1994 they paid me for a kilo of paprika in coupons.'], ['e', 'Hans. How much is it over, exactly? ...No, I really want to know.']],
      lost: [['r', '(Hans) If it is a draw, do we share the costs of the stage?'], 'read', ['r', '(Conny) Finally! After everything they did to us! Hans, ask what it weighs.'], ['g', '(dripping) They will melt it, jongen. Mark my words.'], ['e', 'People come back for taste, Conny. Four weeks. You can count on it. You will.']], boo: 'Wel goedkoop...' },
    hall: { id: 'blokhal', name: 'Blokaas Specijeren', place: 'Almere', tip: 'The price lists. Every half price in Kaasland is typed on one typewriter, by Hans. Shred the three master lists and the shops do not know what anything costs.' },
  },
  noot: {
    id: 'noot', nm: 'the twins', full: 'Gebroeders Nootmuskaat', from: 'Rotterdam', pl: true, he: 'they', his: 'their', him: 'them', rule: 'twins',
    c: '#1f5a44', hex: 0x1f5a44, c2: '#c8641e', gold: '#f6d9a0', goldHex: 0xf6d9a0, bar: '#2a6a50', plate: 'NM-00-MN', truck: 'Gebroeders Nootmuskaat',
    looks: [ // Noot and Muskaat: one face, two colours
      ({ skin: 0xe8b898, hair: 0x6a3a1a, hs: 'slick', stache: 1, body: 'stocky', jacket: 0x1f5a44, shirt: 0x1f5a44, under: 0xf4f0e6, pants: 0x2a2420, shoes: 0x3a2a1a, watch: 1, calm: 0.3 }),
      ({ skin: 0xe8b898, hair: 0x6a3a1a, hs: 'slick', stache: 1, body: 'stocky', jacket: 0xc8641e, shirt: 0xc8641e, under: 0xf4f0e6, pants: 0x2a2420, shoes: 0x3a2a1a, watch: 1, calm: 0.3 })],
    men: [
      ({ skin: 0xf0c8a8, hair: 0x3a2a1a, hs: 'buzz', body: 'stocky', jacket: 0x1f5a44, shirt: 0x1f5a44, under: 0xf4f0e6, pants: 0x2a2420, hat: 'ballcap', hatC: 0x1f5a44, calm: 0.5 }),
      ({ skin: 0xc89070, hair: 0x1a1210, hs: 'normal', stubble: 1, body: 'slim', jacket: 0xc8641e, shirt: 0xc8641e, under: 0xf4f0e6, pants: 0x2a2420, hat: 'ballcap', hatC: 0xc8641e, calm: 0.5 }),
      ({ skin: 0xe0b090, hair: 0x7a5a30, hs: 'normal', stache: 1, body: 'fat', jacket: 0x1f5a44, shirt: 0x1f5a44, under: 0xc8641e, pants: 0x3a2a1a, calm: 0.7 })],
    say: {
      push: ['Gratis nootmuskaat! Van Noot. Niet van Muskaat.', 'Rotterdam, vriend. Niet lullen maar strooien.', 'Mijn baas heet Noot. De andere kennen we niet.', 'Ik werk voor Muskaat. Die daar werkt voor Noot. Wij zeggen geen hoi.', 'Eén bus voor hem, één bus voor zijn broer. Vraag niet waarom.', 'Raspen jullie hier zelf? Schattig.'],
      stop: ['Muskaat zegt dat Noot de truck kwijt is.', 'Noot zegt dat Muskaat de truck kwijt is.', 'Vandaag niks. Ze praten niet met elkaar.', 'De truck? Daar is een vergadering over. Met een bemiddelaar.'],
      held: ['Dit is nu van de broers. Welke, dat wordt nog uitgezocht.', 'Halve stoep van Noot, halve stoep van Muskaat.', 'Eddy? Heeft die een broer? Nee? Zielig.', 'Kijk uit voor de tape op de grond.'] },
    poster: { l1: 'NOOT &', l2: 'MUSKAAT', sub: 'Muskaat & Noot', slogan: 'Rotterdam. Sinds de ruzie.' }, sticker: ['NOOT & M.', 'M. & Noot'], stall: ['GRATIS', 'NOOTJES', 0x7a4a24, 0x9a6234],
    gang: { faction: 'ROTTERDAMMERS', factionName: 'Rotterdammers', foeCap: 0xc8641e,
      foeLooks: [{ front: '#1f5a44', shirt: 0x1f5a44, pants: 0x2a2420 }, { front: '#c8641e', shirt: 0xc8641e, pants: 0x2a2420 }, { front: '#2a7a5a', shirt: 0x2a7a5a, pants: 0x1a1a22 }, { front: '#e0842e', shirt: 0xe0842e, pants: 0x3a2a1a }],
      alertLines: ['Niet lullen maar schieten!', 'Rotterdam!', 'Dit is de kant van Noot!', 'Dit is de kant van Muskaat!', 'Pak hem! Vóór die van zijn broer het doen!', 'Wie heeft hem binnengelaten? Zijn kant!', 'Eddy! Kies een broer!'] },
    crew: { name: 'Gebroeders Nootmuskaat', col: '#f0a860' }, inJoint: 'The twins\' Rotterdammers are in there this week, on both sides of the tape',
    how: ['half their vans', 'a row of vans', 'every van they have'], home: 'They argue all the way back to Rotterdam.',
    offer: { first: 'Eddy? Noot here. (same voice) And Muskaat. (first) I was talking. We heard there is a crown. (second) ONE crown. (first) We will sort that out later. We take Kaasland from two sides. (second) My side first.', lost: 'We sawed the crown in half. (same voice) MY half is bigger. (first) Come and get it, Eddy. Please.', skip: 'Noot here. (same voice) Muskaat too. (first) Four weeks in one car, Eddy. Say yes this time.', back: 'Us again. (same voice) We went to a mediator. (first) We fired him together. It was beautiful.' },
    end: { won: 'This is your fault. (same voice) No, YOURS. (first) I had my two districts! (second) You had MY two districts!', lost: 'A crown! (same voice) Who wears it on Tuesdays?' },
    news: { won: 'The Nootmuskaat twins left the Damp in two vans, in two directions. Rotterdam is only one of them.', lost: ['DE KROON GAAT NAAR ROTTERDAM, IN TWEE HELFTEN', 'The Nootmuskaat twins will wear the crown in turns: Noot on even days, Muskaat on odd days. "And on the 31st?" asked this paper. They are still talking about it. Loudly.'], push: ['The twins split Kaasland down the middle', 'Noot Nootmuskaat goes for #. His brother Muskaat takes ##. Residents report yellow tape on the pavement and two men who will not say hello to each other.'] },
    dam: {
      won: [['r', '(Noot) Read my half first. (Muskaat) No, MINE.'], 'read', ['r', '(Noot) If you had stayed on your side of the tape! (Muskaat) Whose tape? I PAID for that tape!'], ['n', 'Gentlemen. The microphone is still on.'], ['g', '(dripping) Two of them, jongen. And I could not work with even one brother.'], ['e', 'Go home, boys. Take the A4. ...One of you take the A2.']],
      lost: [['r', '(Noot) We won! (Muskaat) WE? I won. You were there.'], 'read', ['r', '(Noot) Hold it straight! (Muskaat) You hold it straight! It is on YOUR side!'], ['g', '(dripping) Give them a week, jongen. Then it is two crowns and no kingdom.'], ['e', 'Congratulations. Both of you. I will be back before you have agreed who says thank you.']], boo: 'Welke van de twee?' },
    hall: { id: 'noothal', name: 'Pakhuis Nootmuskaat', place: 'Rotterdam', tip: 'One warehouse, two owners, a line of yellow tape down the middle. Noot has the left side, Muskaat the right. Neither will cross it. Until you do.' },
  },
  zee: {
    id: 'zee', nm: 'Zeegaal', full: 'Steven Zeegaal', from: 'Hilversum', pl: false, he: 'he', his: 'his', him: 'him', rule: 'fame',
    c: '#1d1a24', hex: 0x1d1a24, c2: '#8a1a22', gold: '#d8b04a', goldHex: 0xd8b04a, bar: '#8a1a22', plate: 'ZEN-0-1', truck: 'Zeegaal Zen Kruiden',
    looks: ['zeegaal'], // a painted parody that already exists (js/characters.js LOOKS.zeegaal)
    men: [
      ({ skin: 0xe0b090, hair: 0x0d0b0a, hs: 'slick', body: 'slim', jacket: 0x1d1a24, shirt: 0x1d1a24, under: 0x8a1a22, pants: 0x121016, glasses: 1, calm: 1, smile: 0 }),
      ({ skin: 0xb8845a, hair: 0x1a1210, hs: 'buzz', body: 'stocky', jacket: 0x8a1a22, shirt: 0x8a1a22, under: 0xd8b04a, pants: 0x121016, calm: 1, smile: 0 }),
      ({ skin: 0xf0c8a8, hair: 0xd8c080, hs: 'slick', body: 'fat', jacket: 0x1d1a24, shirt: 0x1d1a24, under: 0xd8b04a, pants: 0x121016, chain: 1, calm: 1, smile: 0 })],
    say: {
      push: ['Steven signeert zaterdag. Niet duwen.', 'Hard to Kruid. Nu ook in pot.', 'Hij kijkt niet boos. Dat is zijn gezicht.', 'Gratis handtekening bij elke kurkuma.', 'Niet in zijn ogen kijken. Dat staat in het contract.', 'Vijftien films. Allemaal direct naar video. Allemaal.'],
      stop: ['De kruiden zijn... op retraite.', 'Steven heeft de truck laten gaan. Dat is zen.', 'Geen show vandaag. Zijn staart zit niet goed.', 'Hij vecht niet om een truck. Hij zucht erover.'],
      held: ['Deze buurt is nu in balans.', 'Eddy? Steven kent geen Eddy. Steven kent alleen Steven.', 'Trek je schoenen uit. Dit is een dojo-straat.', 'Applaus graag. Zachtjes.'] },
    poster: { l1: 'HARD TO', l2: 'KRUID', sub: 'Steven Zeegaal', slogan: 'Zaterdag live. Gratis.' }, sticker: ['ZEEGAAL', 'was hier'], stall: ['GRATIS', 'HANDTEKENING', 0xe8a820, 0x8a1a22],
    gang: { faction: 'STUNTMANNEN', factionName: 'stuntmen', foeCap: 0x8a1a22,
      foeLooks: [{ front: '#1d1a24', shirt: 0x1d1a24, pants: 0x121016 }, { front: '#8a1a22', shirt: 0x8a1a22, pants: 0x121016 }, { front: '#f2efe6', shirt: 0xf2efe6, pants: 0x1d1a24 }, { front: '#d8b04a', shirt: 0xd8b04a, pants: 0x1d1a24 }],
      alertLines: ['Actie! Camera loopt!', 'Dit staat niet in het script!', 'Ik doe mijn eigen stunts!', 'Niet in het gezicht! Ik heb morgen een auditie!', 'Voor Steven!', 'Wie heeft hem gecast?!', 'Dit is take één! Pak hem!'] },
    crew: { name: 'Steven Zeegaal', col: '#ff8a7a' }, inJoint: 'Zeegaal\'s stuntmen are in there this week, waiting for "action"',
    how: ['a quiet week, on video', 'posters everywhere', 'the full premiere'], home: 'He walks away slowly. Behind him, nothing explodes.',
    offer: { first: '(a long breath) Eddy. You took my cellar. You took my ponytail lotion money. I do not fight for a crown. I end the fight for a crown. ...Is this thing still recording?', lost: '(a long breath) The crown sits on the ponytail. It has found... balance.', skip: '(a long breath) You said not now. I said nothing. For four weeks.', back: '(a long breath) There is a sequel, Eddy. There is always a sequel.' },
    end: { won: 'This was... the director\'s cut. In the real one, I win.', lost: 'I did not take the crown. The crown... took me.' },
    news: { won: 'Steven Zeegaal stared at the count for four minutes and left without a word. His publicist says the season "was always meant to go direct to video".', lost: ['ZEEGAAL GEKROOND: "IK VOELDE NIETS"', 'Steven Zeegaal wore the crown over his ponytail and did not blink once. A film about the count is in the making. He plays himself, the notary and the crown.'], push: ['Steven Zeegaal gives a free show in #', 'The star of "Hard to Kruid" sells his Zen Kruiden in # this week and signs everything people hold up, including a baby. On Zaterdag he breaks a plank on the plein. "The plank knew," he says.'] },
    dam: {
      won: [['r', '(a long breath) Numbers... are only numbers.'], 'read', ['r', 'I let him win. Did you see? That was all me.'], ['n', 'Meneer Zeegaal, you are standing on my papers.'], ['g', '(dripping) I have seen his films, jongen. The river was better.'], ['e', 'Steven. The ponytail is loose. ...No, that side.']],
      lost: [['r', '(a long breath) Read it. In my language. Silence.'], 'read', ['r', 'I felt... nothing. That is how I know it is real.'], ['g', '(dripping) He asked for my autograph, jongen. Mine! And then he signed it himself.'], ['e', 'There is a part two, Steven. You of all people should know that.']], boo: 'Wel een mooie staart...' },
    hall: { id: 'zenhal', name: 'Zeegaal Studio\'s', place: 'Hilversum', tip: 'Half dojo, half film studio. The walls in studio 2 are painted canvas. The men are real, and they do their own stunts.' },
  },
};
export const wie = (id) => WIE[id] || WIE.kemal;
export const isKroon = (id) => !!WIE[id];
export const Cap = cap;
export const poss = (c) => (/s$/.test(c.nm) ? `${c.nm}'` : `${c.nm}'s`);
export const vb = (c, s, p) => (c.pl ? p : s); // Kemal pushes, the twins push
// who is next: a lost season brings the same one back; after all four, a returning one with one more rule from the list
export const nextWho = (wins, end) => (end && !end.won ? [end.who || 'kemal', end.extra || null] : [ORDER[wins % ORDER.length], wins >= ORDER.length ? extraFor(wins) : null]);
const extraFor = (wins) => { const own = WIE[ORDER[wins % ORDER.length]].rule, L = Object.keys(RULES).filter((r) => r !== own); return L[wins % L.length]; };
export const hallOf = (level) => ORDER.map((i) => WIE[i]).find((c) => c.hall.id === level) || null;
