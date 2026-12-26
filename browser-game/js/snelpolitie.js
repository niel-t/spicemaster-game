import { shoveVan } from './botsing.js';
import { crash as crashSound } from './carsound.js';
// De snelwegpolitie (2026-11-27): police chases on the motorway of js/rit.js. Kaasland's police drive electric cars,
// the Kaasla K, and the gemeente had them capped at 160 km/u ("veiligheid, en de lease"). They come when Eddy gives
// them a reason: past a flitser far too fast, past a patrol car parked on the vluchtstrook far too fast (both: corrected more
// than 30 over), rear-ending other cars twice in half a minute, a banana on a flitsbus lens, or ramming one of them.
// (2026-12-09: a gang car's own wreck and the claxon no longer call them; nor does a car that drives into Eddy.) One to three stars, one car a
// star. They block his lane with STOP POLITIE lit on the roof, flank him and shove; stop with one of them next to the
// van and Eddy is arrested (the trip is over and there is a fine). Ways out: lead them into the roadworks or the back
// of a truck, wait for a flat accu, or fit Garage Mo's turbo (js/garage.js 'turbo') and simply pull away at 175+.
// Out of sight, the C2000 radio starts debating whether this is worth it. Usually it is not.
// (kaping op de A10, slice 3) They work the A10 too. The rules (who drives where, when he is caught or gone) are js/polkern.js, in metres
// along and across a road; this file is the cars, the portofoon and the toasts. use(road) puts them on another road: the strip below is
// the A4/A6 of js/rit.js, js/ringpolitie.js brings the A10.
import { polKern, VPOL } from './polkern.js';
const RLI = '⁧', PDI = '⁩';
export const SEE_NL = ['Godverdomme, blauw in m\'n spiegel!', 'Krijg de tering met je stekkerkar!', 'Tyfuspolitie! Ga je accu opladen, lul!', 'Kolere-elektrokarretjes! Pak me dan, eikels!', 'Rot op met je zwaailicht, mietjes!', 'Kankerzooi! Ik heb paprika achterin, geen lijken!', 'Honderdzestig? M\'n oma rijdt harder op d\'r scootmobiel, sukkels!', 'Wat moeten jullie nou weer, stelletje lantaarnpalen?!'];
export const SEE_HE = [['שוטרים בני זונות!', 'shotrim bnei zonot!', 'klootzakken van agenten!'], ['כוס אמא של המשטרה!', 'kus ima shel hamishtara!', 'godverdomme, politie!'], ['יא חמור על סוללה!', 'ya chamor al solela!', 'ezel op een batterij!'], ['לכו תטעינו את התחת שלכם!', "lechu tat'inu et hatachat shelachem!", 'ga je reet opladen!'], ['תתפסו אותי אם אתם גברים, יא מניאקים!', 'titfesu oti im atem gvarim, ya manyakim!', 'pak me dan als je een vent bent, eikels!'], ['מה אתם רוצים ממני, יא זבלים?!', 'ma atem rotsim mimeni, ya zvalim?!', 'wat willen jullie van me, stuk vuil?!']];
export const AWAY_NL = ['Doei, stekkertjes! Groeten aan je laadpaal!', 'Honderdzestig, klootzakken? Kaaskanon, bitches!', 'Zie je m\'n uitlaat nog? Nee? Precies, lul!', 'Ga maar lekker opladen, mietjes! Twee uur bij de Kaasolie!', 'Haha! Bel de ANWB maar, sukkels!'];
export const AWAY_HE = [['ביי ביי, יא לוזרים!', 'bye bye, ya luzerim!', 'doei doei, losers!'], ['אכלו אבק, בני זונות!', 'achlu avak, bnei zonot!', 'vreet stof, klootzakken!'], ['יאללה, לכו להטעין, יא אפסים!', "yalla, lechu lehat'in, ya afasim!", 'hup, ga opladen, nullen!']];
export const RAM_NL = ['Daar, een kus van de Oofmobiel, eikel!', 'Oeps. Nee hoor, geen oeps. Lul!', 'Uit m\'n baan, kutkarretje!'];
// the C2000 portofoon: Kaasland-Noord, eenheden 17-21, 17-22 and 17-23, the meldkamer and the officier van dienst
const MK = 'Meldkamer', OVD = 'OvD';
const START = [
  [['17-21', 'Meldkamer, 17-21. Bestelbus, "{van}" op de zijkant, rijdt ons voorbij alsof we stilstaan. We gaan erachteraan.'], [MK, '17-21, begrepen. Rijd veilig. En denk aan de accu.']],
  [['17-21', 'Meldkamer, 17-21. Busje vol kruiden, {route} richting {to}. Zwaailicht aan, we gaan.'], [MK, 'Begrepen 17-21. Het ruikt hier op de meldkamer al naar kipkruiden.']],
  [['17-22', 'Meldkamer, 17-22. Die bus toeterde naar ons. Toeterde. Wij gaan erachteraan.'], [MK, 'Begrepen. Het is jullie avond, 17-22.']],
];
const BANAAN = [['17-22', 'Meldkamer, 17-22. Die bestelbus gooide een banaan op onze flitscamera. Ik herhaal: een BANAAN.'], ['Meldkamer', 'Begrepen 17-22. Achtervolgen. En bewaar die banaan, dat is bewijs.'], ['17-22', 'Hij is half opgegeten, meldkamer.']];
const MORE = [[MK, 'Extra eenheid onderweg. 17-2{n}, sluit aan.'], [MK, 'Hij maakt het erger. 17-2{n} komt erbij.'], ['17-2{n}', '17-2{n} hier, ik kom eraan. Heb nog negenenvijftig procent.']];
const CHAT = [['17-21', 'Hij rijdt honderdvijftig op de linkerbaan. Met een bestelbus. Respect, eigenlijk.'], ['17-22', 'Er waait paprikapoeder uit zijn achterdeur. M\'n ruitenwissers staan aan.'], ['17-21', 'Kenteken is half weggeroest. Ik lees K-A-A-S en dan een sticker van Ajax.'], [MK, 'Is het een witte Kangoo? Want die zoeken we ook.'], ['17-23', 'Negatief, blauw. Of grijs. Het is donker en ik rijd honderdzestig.'], ['17-22', 'Hij steekt z\'n middelvinger op. Met een kipkruidenzakje erin.'], [MK, 'Niet laten provoceren. Denk aan de cursus.'], ['17-21', 'Waarom hebben wij een begrenzer en hij niet?'], [MK, 'Omdat de gemeente niet wil dat jullie het leuk hebben.']];
const DEBATE = [
  [['17-21', 'Meldkamer, 17-21. Hij loopt weg. Die bus trekt echt door, hoor.'], ['17-22', 'Accu op eenendertig procent. Als we doorrijden staan we straks in Kaasstelveen aan een laadpaal.'], [MK, 'Is het de moeite? Wat heeft hij gedaan?'], ['17-21', 'Te hard. En hij toeterde. En ik denk dat hij "tering" riep.'], [OVD, 'OvD hier. Het is een busje met kruiden. We hebben het kenteken. Het CJIB stuurt wel een acceptgiro.']],
  [['17-22', 'Wij zitten op honderdzestig. Hij op honderdvijfenzeventig. In een bestelbus. Ik schaam me kapot.'], ['17-23', 'Ik zeg doorrijden. Ik heb deze Kaasla niet voor niks gekregen.'], [MK, 'Negatief, 17-23. Het bonnenquotum is al gehaald deze maand.'], ['17-22', 'Mijn dienst zit er om vijf uur op en ik heb een verjaardag in Purmerkaas.'], [OVD, 'Veiligheid gaat voor. En de lease ook. Laat maar lopen.']],
  [['17-21', 'Hij is uit zicht. Ik zie alleen nog een wolk saffraan.'], [MK, 'Kunnen jullie hem nog bijhouden?'], ['17-21', 'Met de wind mee misschien. Maar we hebben de wind tegen.'], ['17-22', 'Eerlijk? Ik ruik nog naar z\'n kipkruiden. Ik heb trek.'], [OVD, 'Prima. Afbreken. Kenteken naar het CJIB, die zijn veel enger dan wij.']],
  [['17-23', 'Meldkamer, we verliezen hem. Ik herhaal: we verliezen een bestelbus.'], [MK, 'Dat gaat in het jaarverslag, 17-23.'], ['17-21', 'Kunnen we geen helikopter vragen?'], [MK, 'De helikopter staat bij de Zandvoortse Kaasmarathon.'], [OVD, 'Dan sturen we gewoon een brief. Daar schrikken ze in Kaasland het meest van.']],
];
const CALLOFF = [[[MK, 'Meldkamer aan alle eenheden: achtervolging afbreken. Ik herhaal: afbreken.'], ['17-21', 'Begrepen. Wij gaan laden bij de Kaasolie. Wie heeft er een pasje?']], [[MK, 'Alle eenheden: afbreken. Koffie bij de Kaasolie, de meldkamer trakteert.'], ['17-22', 'Eindelijk. Accu op twaalf procent, ik zat al te zweten.']], [[MK, 'Afbreken, iedereen. Hij krijgt een brief.'], ['17-23', 'Een brief. Die gaat hij heel erg vinden.']]];
const RESUME = [['17-21', 'Wacht, wacht! Hij hangt achter een vrachtwagen. We hebben hem weer!'], ['17-22', 'Laat maar, meldkamer, hij remt! We zitten er weer op!'], ['17-23', 'Hij heeft z\'n afrit gemist, haha. We zijn er weer.']];
const OUT = { works: ['We staan in de wegwerkzaamheden. Niemand gewond. De bumper wel.', 'We hebben een pijlwagen geraakt. De pijl wijst nu naar ons.'], truck: ['Achterkant van een vrachtwagen geraakt. Ik herhaal: wij zitten in de kaas.', 'Aanrijding met een vrachtwagen. Hij heeft het niet eens gemerkt.'], car: ['We hebben een caravan geraakt. Er staat een man in z\'n onderbroek op de vluchtstrook te schelden.', 'Een auto geraakt. Hij mag zijn verzekering bellen. Wij de onze.'], battery: ['Accu leeg. We rollen uit op de vluchtstrook. Kan iemand de ANWB bellen?', 'Nul procent. Het scherm zegt "zoek een laadpaal". Op de A10. Ja hoor.'] };
const ALLOUT = [[MK, 'Meldkamer aan... aan wie eigenlijk nog? Iedereen staat stil. Afbreken.'], [OVD, 'Drie Kaasla\'s uit de running voor een busje kruiden. Ik wil morgen een verklaring.']];
const RAMMED = [['17-2{n}', 'Hij ramt ons! Hij RAMT ons! Met een bestelbus!'], ['17-2{n}', 'Aanrijding met de dienstauto. Dit wordt een hoop papierwerk.'], [MK, 'Geweld tegen de politie. Nu menen we het.']];
// (slice 3) the 112 call of a kaping, and Eddy off the A10 with them still on it
const KAPING = [[[MK, 'Alle eenheden: een bestelbus ramt een vrachtwagen van de A10. Ik herhaal: een BESTELBUS.'], ['17-21', 'Dat is die van "{van}". Hij heeft er weer eentje. Zwaailicht aan.']], [['17-22', 'Meldkamer, 17-22. Een vrachtwagen op de vluchtstrook, een chauffeur in de berm, en een busje dat inlaadt.'], [MK, 'Dat klinkt niet als pech, 17-22. Eropaf.']]];
const GOUD_R = [[[MK, 'Alle eenheden: het goud van De Kaaslandsche Bank rijdt op de A10. In een bestelbus.'], ['17-21', 'Welk goud?'], [MK, 'HET goud, 17-21.']], [['17-22', 'Meldkamer, dat busje van "{van}" hangt achter wel heel laag op de veren.'], [MK, 'Alle afritten dicht. En iemand moet de koning bellen.']]];
const AFRIT = [[['17-21', 'Hij gaat eraf! Meldkamer, hij gaat eraf!'], [MK, 'Dat is gemeentegebied, 17-21. Daar moet je een formulier voor hebben.']], [['17-22', 'Afrit gemist. Wij, bedoel ik. Wij hebben de afrit gemist.'], [OVD, 'Volgende afrit is drie kilometer. Laat maar. Koffie.']]];
const ARREST = [['17-21', 'Staande gehouden. Hij zegt dat het "voor de buurt" is.'], [MK, 'Mooi werk. Neem de kruiden in beslag. Behalve de kipkruiden, die zijn voor de kantine.']];

// d: THREE, kit(), lam, makeCar(opts), beep, toast, rant({nl, he}, extra), nightK(), onPolice(kind, data), cars(), Z0, LW, SEDGE, X0
export function createSnelPolitie(d) {
  const { THREE, Z0, LW, SEDGE } = d;
  let units = [], sirT = 0, chatT = 0, rantT = 0, blink = 0, vars = {}, arrestCb = null, info0 = null;
  // ---- the car: the Kaasla K, white, POLITIE striping, a blue light bar and a STOP POLITIE board facing back
  const EV = { n: 'Kaasla K', W: 1.86, r: 0.14, wr: 0.33, body: [[-2.35, 0.32], [2.35, 0.32], [2.42, 0.62], [1.5, 0.8], [0.45, 1.38], [-0.75, 1.4], [-1.95, 0.98], [-2.4, 0.86]], glass: [[1.38, 0.84], [0.45, 1.33], [-0.72, 1.35], [-1.82, 0.99]], lights: 'rect', d: { ws: [3, 4], rw: [6, 5], hood: [2, 3], boot: [7, 6] } };
  const tex = (w, h, draw) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  let sideMat = null, stopMat = null, glowMat = null;
  function mats() {
    if (sideMat) return;
    sideMat = d.lam({ map: tex(512, 96, (c, w, h) => { // the Dutch striping: POLITIE in blue, a band of blue and red-orange blocks under it
      c.clearRect(0, 0, w, h); c.fillStyle = '#16388f'; c.font = '900 40px Arial, sans-serif'; c.textBaseline = 'middle'; c.fillText('POLITIE', 150, 26);
      c.save(); c.beginPath(); c.rect(0, 52, w, 36); c.clip(); for (let x = -40, i = 0; x < w + 40; x += 34, i++) { c.fillStyle = i % 2 ? '#ff5a1a' : '#16388f'; c.beginPath(); c.moveTo(x, 88); c.lineTo(x + 34, 88); c.lineTo(x + 54, 52); c.lineTo(x + 20, 52); c.closePath(); c.fill(); } c.restore();
      c.fillStyle = '#16388f'; c.fillRect(0, 48, w, 4); c.font = '700 18px Arial'; c.fillText('112', 420, 26); c.beginPath(); c.arc(110, 26, 15, 0, 7); c.fill(); c.fillStyle = '#ffd34a'; c.font = '900 18px Arial'; c.fillText('★', 101, 27); }), transparent: true });
    stopMat = new THREE.MeshBasicMaterial({ map: tex(256, 64, (c, w, h) => { c.fillStyle = '#050505'; c.fillRect(0, 0, w, h); c.fillStyle = '#ff2a1a'; c.shadowColor = '#ff2a1a'; c.shadowBlur = 8; c.font = '900 30px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('STOP POLITIE', w / 2, h / 2 + 1); c.shadowBlur = 0; c.fillStyle = '#050505'; for (let i = 0; i < w; i += 4) c.fillRect(i, 0, 1.3, h); for (let i = 0; i < h; i += 4) c.fillRect(0, i, w, 1.3); }), fog: false });
    const glow = tex(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
    glowMat = new THREE.MeshBasicMaterial({ map: glow, color: 0x3a6aff, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  }
  function makeUnit(i) {
    mats();
    const g = d.makeCar({ paint: 0xf6f6f2, profile: EV }), half = g.userData.half, zs = EV.W / 2 + 0.015;
    for (const s of [1, -1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 0.75), sideMat); p.position.set(-0.15, 0.62, s * zs); p.rotation.y = s > 0 ? 0 : Math.PI; g.add(p); }
    const K = d.kit(); K.box(0.36, 0.1, 1.2, 0x1a1c22, -0.2, 1.45, 0); K.box(0.1, 0.06, 1.0, 0x1a1c22, -0.2, 1.42, 0); K.box(0.06, 0.24, 0.9, 0x1a1c22, -0.4, 1.58, 0); // the bar and the STOP board's housing
    const km = K.build(); g.add(km);
    const blue = new THREE.MeshBasicMaterial({ color: 0x2a6aff, fog: false }), lens = (z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.42), blue); m.position.set(-0.2, 1.54, z); g.add(m); return m; };
    const la = lens(0.33), lb = lens(-0.33);
    const fa = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.06, 0.22), blue), fb = fa.clone(); fa.position.set(half + 0.01, 0.55, 0.45); fb.position.set(half + 0.01, 0.55, -0.45); g.add(fa, fb); // flashers in the grille
    const stop = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.22), stopMat); stop.position.set(-0.44, 1.58, 0); stop.rotation.y = -Math.PI / 2; stop.visible = false; g.add(stop);
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(9, 7).rotateX(-Math.PI / 2), glowMat.clone()); glow.position.set(0, 0.1, 0); glow.renderOrder = 3; g.add(glow);
    g.visible = false; g.userData.half = half; road.parent.add(g);
    return Object.assign(K0.units[i], { g, half, la, lb, fa, fb, stopM: stop, glow });
  }
  function build(p) { strip.parent = p; units = K0.units.map((u, i) => makeUnit(i)); }
  // ---- the portofoon
  const css = document.createElement('style');
  css.textContent = `#ritRadio{position:fixed;right:16px;top:150px;z-index:10;display:none;width:min(330px,44vw);padding:6px 8px 8px;border-radius:10px;background:linear-gradient(180deg,#3a3d42,#1e2024);border:1px solid #0c0d0f;box-shadow:0 6px 18px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.15);font:600 12px/1.3 "Segoe UI",Tahoma,Arial,sans-serif;pointer-events:none}
#ritRadio .hd{display:flex;justify-content:space-between;color:#c8ccd2;font-size:10px;letter-spacing:.08em;margin:0 2px 4px}#ritRadio .hd i{font-style:normal;color:#ff6a5a}#ritRadio .hd i.b{color:#7ab0ff}
#ritRadio .lcd{background:linear-gradient(180deg,#b8d8a0,#9cc488);border-radius:5px;padding:5px 7px;color:#16260e;box-shadow:inset 0 1px 3px rgba(0,0,0,.5);min-height:30px}
#ritRadio .ln{margin:2px 0;animation:rr .25s ease-out}#ritRadio .ln b{color:#0a3a6a;margin-right:4px}#ritRadio .ln.old{opacity:.55}@keyframes rr{from{opacity:0;transform:translateY(4px)}to{opacity:1}}
@media (max-width:820px),(max-height:500px){#ritRadio{right:8px;top:auto;bottom:calc(150px + env(safe-area-inset-bottom));width:min(300px,58vw);font-size:10.5px}body.touch #ritRadio{bottom:auto;top:142px}#ritRadio .hd .k{display:none}}`;
  document.head.appendChild(css);
  const radio = document.createElement('div'); radio.id = 'ritRadio'; document.body.appendChild(radio);
  let queue = [], shown = [], sayT = 0, idleT = 0;
  const fill = (s) => s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? vars[k] : m));
  function say(lines) { for (const l of lines) queue.push(l); }
  function pump(dt) {
    if ((sayT -= dt) <= 0 && queue.length) {
      const [who, text] = queue.shift(); shown.push([fill(who), fill(text)]); if (shown.length > 3) shown.shift(); sayT = 1.7; idleT = 0;
      radio.innerHTML = `<div class="hd"><span>C2000<span class="k"> · KAASLAND-NOORD</span></span><span>${S.stars ? `<i class="b">${'●'.repeat(S.stars)}</i>` : ''} <i>${S.on ? 'ACHTERVOLGING' : 'KANAAL 17'}</i></span></div><div class="lcd">${shown.map((l, i) => `<div class="ln${i < shown.length - 1 ? ' old' : ''}"><b>${l[0]}:</b>${l[1]}</div>`).join('')}</div>`;
      radio.style.display = 'block'; d.beep(1200, 0.03, 'square', 0.015); // the squelch
    }
    if (!queue.length && radio.style.display === 'block' && (idleT += dt) > (S.on ? 9 : 5)) { radio.style.display = 'none'; shown = []; }
  }
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  // ---- the chase: js/polkern.js says what happens, here is what it looks and sounds like
  const K0 = polKern({
    out: (u, why) => { vars.n = u.n; say([['17-2' + u.n, pick(OUT[why])]]); d.beep(90, 0.25, 'sawtooth', 0.05); },
    rammed: (u) => { vars.n = u.n; if (S.stars < 3) say([pick(RAMMED)]); }, kiss: () => d.rant({ nl: RAM_NL, he: SEE_HE }),
    shoved: () => { if (d.shoved) d.shoved(); },
    start: (reason) => { chatT = 7; rantT = 0; { const i = info0 || {}; vars = { van: i.van || 'Oofmobiel', route: i.route || 'A10', to: i.to || 'de stad' }; }
      say(reason === 'banaan' ? BANAAN : reason === 'kaping' ? pick(KAPING) : reason === 'goud' ? pick(GOUD_R) : pick(START)); d.rant({ nl: SEE_NL, he: SEE_HE }); rantT = 9; const n = K0.active().length;
      if (reason === 'kaping') d.toast('112: DAAR ZIJN ZE', `The politie joins in, <b>${n} Kaasla${n > 1 ? "'s" : ''}</b>${n > 1 ? ', one of them ahead of you' : ' behind you'}, 160 km/u at most. They can't follow you off the A10: <b>any afrit</b> and you are gone. Stand still next to one and you are nicked, and every shove can knock a crate out of the back.`, 5);
      else if (reason === 'goud') d.toast('THE POLITIE WANTS THE GOLD', `<b>${n} Kaasla${n > 1 ? "'s" : ''}</b>, 160 km/u at most, one of them ahead of you. Motoragenten close every afrit but <b>${vars.to}</b>. A shove can knock a bar out of the back, and stand still next to one and it is over.`, 6);
      else if (road.G.ring) d.toast('POLITIE!', `The snelweg politie is on you${S.stars > 1 ? ` (${S.stars} cars)` : ''}. Their Kaasla's top out at 160 km/u and don't follow you off the A10: take <b>any afrit</b>, lead them into a truck, or get caught.`, 4.4);
      else d.toast('POLITIE!', `The snelweg politie is on you${S.stars > 1 ? ` (${S.stars} cars)` : ''}. Their Kaasla's top out at 160 km/u: outrun them, lead them into the works or a truck, or get caught.`, 4);
      d.onPolice('chase', { reason, stars: S.stars }); },
    more: (reason, u) => { if (u) { vars.n = u.n; say([pick(MORE)]); } d.toast('POLITIE ' + '★'.repeat(S.stars), reason === 'ram' ? 'You rammed a police car. Now they mean it.' : 'More units are joining.', 2.2); },
    end: (how) => { if (how === 'afrit') { say(pick(AFRIT)); d.rant({ nl: AWAY_NL, he: AWAY_HE }, 'Kwijt!'); if (!road.quietEnd || !road.quietEnd()) d.toast('KWIJT!', "Off the A10. The Kaasla's shoot past the afrit and get stuck in the traffic.", 3); d.onPolice('escape', { how }); return; }
      if (how === 'escape' || how === 'allout') { say(how === 'allout' ? ALLOUT : pick(CALLOFF)); d.rant({ nl: AWAY_NL, he: AWAY_HE }, 'Kwijt!'); d.toast('AFGEBROKEN!', 'The politie calls it off. You get a letter from the CJIB, some day.', 3.4); d.onPolice('escape', { how }); } },
    arrest: (st) => { const fine = Math.max(5, Math.round(450 * st * (d.fineMul ? d.fineMul() : 1) / 5) * 5); say(ARREST); arrestCb(fine, st); },
    away: () => { d.rant({ nl: AWAY_NL, he: AWAY_HE }); rantT = 8; },
    debate: () => { const l = pick(DEBATE); queue = l.slice(); return l.length * 1.7 + 1.0; }, resume: () => { queue = []; say([pick(RESUME)]); },
    siren: (dt, gap) => { if ((sirT -= dt) <= 0) { sirT = 0.62; const hi = Math.floor(blink / 0.62) % 2; d.beep(hi ? 587 : 440, 0.5, 'triangle', gap < 40 ? 0.03 : gap < 120 ? 0.016 : 0.006); } }, // the Dutch two-tone, louder close by
    chat: (dt) => { if ((chatT -= dt) <= 0 && !queue.length) { chatT = 8 + Math.random() * 5; say([pick(CHAT)]); } },
    shout: (dt, gap) => { if ((rantT -= dt) <= 0 && gap < 60) { rantT = 9 + Math.random() * 5; d.rant({ nl: SEE_NL, he: SEE_HE }); } },
  }), S = K0.S;
  // ---- the strip as a road: s is x, d is z (the A4/A6 of js/rit.js, straight east)
  const sv = { B: null, fwd: true, get s() { return this.B.x; }, set s(x) { this.B.x = x; }, get d() { return this.B.z; }, set d(z) { this.B.z = z; }, get v() { return this.B.v; }, set v(v) { this.B.v = v; }, get w() { return Math.cos(this.B.h) * this.B.v - (this.B.sl || 0) * Math.sin(this.B.h); }, kick(w) { shoveVan(this.B, 0, w); } };
  const wrapped = new WeakMap(), wrapCar = (c) => { let w = wrapped.get(c); if (!w) wrapped.set(c, (w = { half: c.half, truck: c.truck, get wreck() { return c.wreck; }, get s() { return c.g.position.x; }, set s(x) { c.g.position.x = x; }, get d() { return c.g.position.z; }, get v() { return c.vv; }, set v(v) { c.vv = v; } })); return w; };
  const wrapWork = (w) => ({ s: w.g.position.x, d: w.g.position.z });
  const strip = { id: 'strip', parent: null, G: { mid: Z0, lw: LW, vs: SEDGE - 1.3, limit: 120, s0: d.X0, ring: false }, van: (B) => { sv.B = B; return sv; }, cars: () => (d.cars ? d.cars() : []).map(wrapCar), place: (u) => { u.g.position.set(u.s, 0, u.d); u.g.rotation.y = u.ry; } };
  let road = strip; K0.use(strip.G);
  const place = () => { for (const u of units) { u.g.visible = u.mode !== 'off'; u.stopM.visible = u.mode === 'chase' && u.stop; if (u.mode !== 'off') road.place(u); } };
  // another road under them: the cars move over (hidden, so no trip sees it)
  function use(r) { r = r || strip; if (r === road) return; reset(); road = r; K0.use(r.G); for (const u of units) r.parent.add(u.g); }
  // info: { B, route, to, van }; o: { n: cars at the start, back: m behind him they come from }
  function trigger(reason, info, o) {
    if (!strip.parent) return false;
    info0 = info;
    const r = K0.trigger(reason, { van: road.van(info.B), cars: road.cars(), ...(o || {}) }); place(); return r;
  }
  // all units off the road: a new trip
  function reset() { K0.reset(); queue = []; shown = []; radio.style.display = 'none'; for (const u of units) { u.g.visible = false; u.stopM.visible = false; } }
  // a patrol car waiting on the vluchtstrook this trip (or not): it joins the moment Eddy blasts past
  function park(s) { const u = units[2]; if (!u) return; u.mode = s != null && s !== 0 ? 'parked' : 'off'; if (u.mode === 'parked') { u.s = s; u.d = road.G.vs; u.ry = 0; u.v = 0; } place(); }
  function shift(dx) { for (const u of units) u.s += dx; place(); }
  const close = (B) => S.on && K0.active().some((u) => Math.hypot(u.g.position.x - B.x, u.g.position.z - B.z) < 110); // (2026-12-05) real distance: up the afrit and down to the town they can't follow, so it counts as gaining on them
  function lamps() { const ph = Math.floor(blink * 6) % 2, night = d.nightK ? d.nightK() : 0;
    for (const u of units) { if (u.mode === 'off') continue; const lit = u.mode === 'chase'; u.la.visible = lit && !!ph; u.lb.visible = lit && !ph; u.fa.visible = lit && !ph; u.fb.visible = lit && !!ph; u.glow.visible = lit; if (lit) u.glow.material.opacity = (0.25 + night * 0.55) * (ph ? 1 : 0.35); } }
  // ctx: { B, up, west, cars, works, info, damage(n), arrest(fine, stars) }; or, from js/ringpolitie.js, with the van and the cars already on the road ({ van, cars })
  function update(dt, ctx) {
    blink += dt; pump(dt); K0.cool(dt); info0 = ctx.info;
    const c = road === strip ? { van: strip.van(ctx.B), up: ctx.up, cars: ctx.cars.map(wrapCar), works: ctx.works.map(wrapWork), damage: ctx.damage } : { van: ctx.van, up: ctx.up, cars: ctx.cars, works: [], damage: ctx.damage };
    if (road === strip) sv.fwd = !ctx.west && Math.sin(ctx.B.h ?? Math.PI / 2) > 0.5;
    c.crash = crashSound; arrestCb = ctx.arrest;
    lamps(); K0.drive(dt, c); place(); K0.judge(dt, c);
  }
  return { build, trigger, update, reset, park, shift, close, use, place, end: (how) => K0.end(how), get road() { return road.id; }, get on() { return S.on; }, get stars() { return S.on ? S.stars : 0; }, get state() { return S; }, get units() { return units; }, VPOL };
}
