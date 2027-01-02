// Spice Master Eddy: Chapter 0, Kipkruidenkwartier.
// Neon Vice-style top-down browser game: three.js, PS2-style low-poly people with photo faces.
import { createSky, SKY_BG, SKY_FOG } from './lucht.js';
import { fonts } from './fontstyle.js'; // first: picks Aero or classic fonts before anything draws
import { createHalte } from './halte.js'; // Mo's halte: Nico the chauffeur waits at the way out of every quarter (2027-01-01)
import * as snel from './snelreis.js'; // Snelreis: Mo's chauffeur drives, priced by the km (2026-12-07)
import { transit } from './transit.js'; // every jump between places: the cover, the loading card, the warm-up (js/transit.js)
import './aeroskin.js'; // the rest of the Aero look (glass HUD, gel meters, touch orbs, fades); only active with html.aero
import * as THREE from '../vendor/three.module.min.js';
import { createRootCull } from './rootcull.js';
import './fastmatrix.js'; // static objects keep their matrices (frame-rate pass 2026-11-29)
import { Music } from './music.js';
import { CombatScore } from './combatmusic.js'; // adaptive shootout score: layers that build as a fight heats up
import { initInput, virt, isPaused, glyph, inputMode, onInputMode, controlsTable } from './input.js';
import { createGunShop } from './gunshop.js';
import { initMission } from './mission.js';
import { createPost, bootGfx } from './post.js';
import { createLightPool } from './lightpool.js'; // the home areas light through a pool of 6 real point lights (perf audit A1)
import { createFpsMeter } from './fpsmeter.js'; // ?fps=1: a frame meter for measuring on the tablet or a PC (off by default)
import { LOW as RICH_LOW, klinker, asphalt as asphaltTex, surface, macro, clapTexture, hardsteen, decal, mergeStatic, kit, kitMat, blobGeo, rng, rippleNormal, roadWear } from './richtex.js'; // richer street surfaces, trees, roofs and street furniture
import { meubelKit, setLow as meubelLow, boxGeo as mBox, CLOTH as M_CLOTH, JUTE as M_JUTE, CARD as M_CARD, PANEL as M_PANEL } from './meubel.js'; // bevelled furniture painted from one atlas (raids, shops, De Loods)
import { tileMesh } from './tilesplit.js'; const STILE = 32; // (playtest F1) street-long kits cut into 32 m tiles: about what the camera sees across
import { createAeroWorld } from './aeroworld.js'; // the Aero setting's 3D look: clear sky, glossy canal, glass shop signs
import { bindAudio, horn as carHorn, crash as carCrash2 } from './carsound.js'; // real car horns and crash sounds
import { bindEngines, engines, engineFor } from './enginesound.js'; // the van's five-cylinder diesel and every car's engine (2026-12-07)
import { makeBikeModel, createFiets, BIKE_PAINT } from './bikes.js'; // Dutch street bikes + Eddy's own omafiets to ride
import { makePS2Person, ps2Animate, installCharacters, lookFromPerson, LOOKS, stats as charStats, repaint, lodAround } from './characters.js';
import { createWoning } from './woning.js'; // Eddy's homes, furniture, morning visitors, knacks and outfits (from Neon Vice, in spice colours)
import { makeOofmobiel, makeKangoo, makeCar, setLivery, MODERN_CARS } from './vehicles.js';
import { makeSloep, makeTourBoat, makeArk, makeBarge, rockBoat, PAL } from './boats.js'; // canal boats: sloep, rondvaartboot, woonark, tjalk
import { signFace } from './livery.js'; // the warehouse sign follows the van's brand // shared van and street cars
import { createNaad } from './naad.js'; // (2026-12-09) the seam: the snelweg network stitched onto the towns and the home kade, no loading card
import { createRit } from './rit.js'; // every drive in the Oofmobiel, in 3D: the home street, then the ring road to the district
import { createEconomy, ACT1_REP, ACT2_REP, rankGated, CLIENTS, BLENDS, NAK_BY_RANK } from './economy.js';
import { createHeists } from './heist.js'; // Nachtklussen: the Plannenbord, tools and the fence
import { createBazaar } from './bazaar.js'; // De Bazaar in Beverkaas, and the Voorspel with Pa
import { createCrew } from './crew.js'; // the Naknikim as people: names, mood, errands
import { setPlaces as setMapPlaces, quarterToMap, QUARTERS, AIRPORT, ALMERE, BEVERKAAS } from './kaasgeo.js';
import { createKaasMap } from './kaasmap.js'; // the Map of Kaasland: aerial view + place list (PC + Oofmobiel)
import { createJohan } from './johan.js';
import { createDenKaas, HAAG_JOINTS } from './denkaas.js'; // the government's town down the A4
import { createStations, INKOOP_PC_COST, WILLEM_COST } from './stations.js';
import { boxHit, share, ease, shoveVan, slideAlong, MASS } from './botsing.js'; // two vehicles that touch
import { createRamming } from './ramming.js';
import { createDents } from './dents.js'; // dents, cracked glass, flying bits and smoke on crashed cars // GTA-style hits: people fly (ragdoll), cars get shoved, the agent te voet gives chase // the repair table with Werkplaats-chef Henk, the inkoop computer with Willem de Inkoper
import { createVenues } from './venues.js'; // the street's two new ends: Club Monique (west) and Tryshtahn Auto (east) // Johan, the childhood friend with The Letter: a Miata on the road, a forklift in the hall
import { createMabootaLaw } from './maboota.js'; // the Maboota in public: witnesses, Wijkagent Bakker at the door
import { createStats } from './stats.js'; // cijfers en prestaties
import { createContracten } from './contracten.js'; // (T3 option L) tenders and Uitzendbureau temps
import { createPotjes } from './potjes.js'; // (2026-12-06) the endgame: Eddy's jar line and the supermarkets
import { createTop10 } from './top10.js'; // de Kaasland Top 10, every Maandag in the Krant
import { createStamklanten } from './stamklanten.js'; // named neighbours who remember quality and price
import { createKlok } from './klok.js';
import { createNabil } from './nabil.js'; // Nabil's loans: four times back, after the calls and the excuses // the hours of the day: dusk, night, shop hours
import { createAutoBestel } from './autobestel.js'; // Tryshtahn's car orders: borrow a specific car, deliver it on his lot
import { createPolitie } from './politie.js'; // a patrol car when Eddy misbehaves in public
import { createGoederen } from './goederen.js';
import { createOrders } from './orders.js'; // the clients' orders, packed on pallets during the day
import { createSpoed } from './spoed.js'; // spoed deliveries: load the van at the door, drive to De Peperpijp, unload at the kerb (or Shooki does it) // inbound and outbound timeslots: the trucks at the shed, later at the hall's dock
import { createHenk, HENK_DOOR, HENK_CAR } from './henk.js'; // Henk Cijfer's office on the kade, his Porsjee, his calls and texts
import { createPaHuis } from './pahuis.js'; // Freddy Sr.'s house on the Komijnstraat: the bed, the televisions
import { createStraatLeven } from './straatleven.js';
import { shoarmaOf, logo as shoarmaLogo, whenFont, createShoarmaWijk, zandLook, FANCY_CARS, FANCY_PAINT } from './shoarma.js'; // (2026-12-06) De Zandwijk: shoarma zaken with calligraphy logos, their touts, the street's wardrobe
import { scaleFine, fineMul } from './boete.js';
import { createCjibPost } from './cjibpost.js';
import { createVaardigheden } from './vaardigheden.js'; // (2026-12-26) skills that grow by doing: Afdingen, Mengen, Rijden, Vechten, Sluipen
import { K, M, SAVE_SCALE } from './schaal.js'; // (2026-12-06) bulk trade: kilos x K, fixed money x M // (2026-12-05) CJIB letters on the doormat, Kaasmeister on the phone // (2026-12-05) fines that grow with Eddy's rank
import { createScanauto } from './scanauto.js'; // (2026-12-25) the scan car, loket 9 and BOA Wesley
import { createParkeren } from './parkeren.js'; // (2026-12-05) parking in the bays, handhavers, ParkKaas
import { LINES as VK, pick as vkPick, aiHorn, conflict, near as vkNear } from './verkeer.js'; // (2026-12-05) traffic that reacts to Eddy // traffic and walkers on the Komijnstraat and in the districts
import { createWijk } from './wijk.js';
import { KUST } from './stadsplan.js'; // the coast of Den Kaas, for the radar and the district map
import { logoImages } from './buurtlogos.js';
import { createImperium } from './imperium.js';
import { createZaak } from './zaak.js'; // inside the joints: the owners
import { createRazMeet } from './razmeet.js'; // shoarma with Razim at one of Eddy's joints
import { createKaassan, SPAN as KAASSAN_SPAN } from './kaassan.js'; // (2026-12-06) Kaassan Diamonds, the brick diamond factory on the Kipkruidenkade
import { createKaaskorf } from './kaaskorf.js'; // (2026-12-06) De Kaaskorf, the warenhuis on the plein in Oude Kaaswijk
import { createMarkt } from './markt.js'; // the Zaterdagmarkt and the holidays in the street
import { createStoep } from './stoep.js'; // benches, terrace sitters and stokrozen
import { REP_OF } from './wijkleven.js'; // the joints show whose spice they sell
import { createOchtend } from './ochtend.js'; // the morning card, and the calm between two things that want Eddy's attention
import { createWijkLeven } from './wijkleven.js'; // the districts' venues and locals
import { createBinnen } from './binnen.js'; // (2026-12-07) a room behind every shop door: keeper, customers, menu
import { createRijkaart, leadsTo } from './rijkaart.js'; // the road map at the wheel: which afrit goes where
import { createMinimap } from './minimap.js'; // the round street radar
import { STYLE_OF } from './mapstyle.js'; // one look for every map (2026-12-06)
import { createPlattegrond } from './plattegrond.js'; // the big district map with every venue, by colour // the other districts as open streets, at the end of the snelweg
import { createSurface, bayStrip, baysOf, bayIn, KR } from './kruising.js'; // (2026-12-25) the kade's side streets are real intersections
import { createRoam, CROSS, KRING, ROT_Z, KOMIJN_RING, BZ, YARD_GATE } from './roam.js'; // free roaming, step 1: the street runs on into Spekbuurt, Uitjesbuurt and Kroketkade
import { createVerhaal } from './verhaal.js'; // story mode: the main storyline De Gouden Mix, chapter cards, side quests (Zijklussen)
import { createKasboek } from './kasboek.js';
import * as pcnav from './pcnav.js'; // sub-tabs (My Wilders) and the "Ga naar" bar on long PC programs // the Kaasbank statement: every Wilder in or out with its post (My Wilders, Rekeningen, Overzicht Geld)
import { createHub } from './hub.js'; // Overzicht (Tab), the day strip, where the Wilders went, NEW cards, route arrow
import { createVandaag } from './vandaag.js'; // Shooki's three goals for today
import { createBuurtRep } from './buurtrep.js'; // what each neighbourhood thinks of Eddy
import { createWinkels } from './winkels.js'; // walk into the Kipkruidenkade shops; klusjes and vaste klanten
import { createBills } from './bills.js'; // Weekrekeningen: erfpacht, lonen, brandstof every Maandag
import { createGarage } from './garage.js'; // Garage Mo: van tiers, add-ons, wheel clamps, the tax inspector
import { createHaggle, createSpiceStall } from './haggle.js'; // haggling with Tristan's cast (Werkplaats clients, Fenna, Oma Zahra)
import { createWorkshop } from './workshop.js'; // De Werkplaats: build and repair machines, upgrade the Kaasdows
import { initPhone } from './phone.js'; // Hakan calls for kipkraud
import { createWhatsKaas } from './whatskaas.js';
import { createChats } from './chats.js'; // WhatsKaas chats + picked replies: Hakan, Shooki, Pa, Tryshtahn, Razim // WhatsKaas: texts as chat bubbles (McWey, Razim)
import { initMcwey, MCW_NAME, MCW_IMG } from './mcwey.js'; // McWey: Kaasplaats car links, his Kaapra Formaggio, Erik and strangers, never time for a toertje (phone only)
import { createTitleCity } from './titlecity.js'; // the animated city behind the start menu
import { createTips } from './tips.js'; // Shooki texts a tip the first time each topic comes up
import { createTutorial } from './tutorial.js';
import { createGuide, lessons, GUIDE_TIPS } from './guide.js'; // Shooki's click-through tutorial cards with highlights // the first fifteen minutes: Shooki's tour of the spice trade
import { createKraak } from './kraak.js'; import { auctionClock, goldStop, opaDoek } from './kroonding.js'; import { LANDMARKS } from './landmarks.js'; // De Grote Kraak: one big job with his own money on the table
import { createKroonStraat } from './kroonstraat.js'; // his vans, posters and men in the street, the crown on the Oofmobiel and the warehouse (part 2)
import { createKroonDam } from './kroondam.js'; // the final count, a scene on the Dam (part 2)
import { Cap, hallOf } from './kroonwie.js'; // the challengers (part 3)
import { createAanhanger } from './aanhanger.js'; import { createKaaskamer } from './kaaskamer.js'; import { SLOTS as TRUCK_SLOTS } from './goederen.js'; // De Kaaskamer: the vote on spice laws in Den Kaas
import { createKroon } from './kroon.js'; // De Kroon van Kaasland: the seasons after the finale (design 5-endgame, part 1)
import { createTegenzet } from './tegenzet.js'; // Tegenzet: the gangs strike back after the finale (design 4-gang-moves, first slice)
import { createNaam } from './naam.js'; // (playtest 2026-12-10 T3) Naam maken: projects that turn Wilders into reputation
import { createLoods } from './loods.js'; // De Loods: timed warehouse upgrades, racking, the heftruck, the hall and the tent
import { createSollicitanten, naknikLook, drawFace, feeOf } from './sollicitanten.js'; // the Uitzendbureau: pick your Naknikim one by one
import { mabootaMesh } from './weapons.js'; // the Maboota model
import { swish, thwack } from './meleefx.js'; // Maboota swing / hit sounds
import { createFightFocus } from './fightfocus.js'; // trims the HUD and holds toasts / tips while a fight is on
import { createProductie } from './productie.js'; // the production line: pallets of vaten, the mixer, blue bags
import { createInrichten } from './inrichten.js'; // Eddy places the bought machines himself: a shorter walk, more kilos
import { createNaknikWork } from './naknikwork.js'; // the Naknikim at work: scooping and weighing, carrying sacks, racking, sieving
import { createWeegZeef, dressTable } from './weegzeef.js'; // the weeg- en zeefhoek (sieve, floor scale, extraction arm) and the bench scale on the mixing tables
import { createMedia } from './kaasmedia.js'; // Kaasdows Mediaspeler: original live-generated desktop music
import { createKaasweer } from './kaasweer.js';
import { createBuurtFolk } from './buurtfolk.js'; // the shopkeepers of the block
import { createRegulars, REG_FACES } from './regulars.js'; // de vaste gezichten: eight street regulars with portraits (2026-11-27)
import { createBuurt, bizSign, bizBySign, place as placeBiz, BIZ } from './buurt.js'; // every business on the block, their ads and the buurtkaart // the week, the seasons, the weather and Krant voor het Kaasvolk
import { createHudLayout } from './hudlayout.js'; // one street HUD layout: four corners and one message lane
import { createPcHelp } from './pchelp.js'; // "Wat kan ik hier?" on every program, icon cards and badges, the Wegwijzer
import { createKaasdows, ICONS as KD_ICONS } from './kaasdows.js'; // the PC's desktop shell: icons, start menu, window frame, boot screen, startup chime
import { createVoorraadbel } from './voorraadbel.js'; // Naknikim ring when a raw spice runs low (2026-12-06)
import { createBlokaas, BLK_FACES } from './blokaas.js'; // the rivals from Almere: Hans & Conny Blokaas, binoculars across the street (2026-11-28)
import { createActivists } from './activists.js'; // the protesters' picket on the pavement, and what Pa, Shooki and Razim think of it
import { createStreetFolk } from './streetfolk.js'; // passers-by as archetypes: props, poses, habits, their own [E]
import { createBalloons } from './balloons.js';
import { createPortraits } from './portrait.js'; // Freddy Sr. and Eddy Jr. photos that talk and blink // Frutiger Aero speech balloons, kept on screen
import { fitFov, createAutoQuality, shadowSize, IS_PHONE, padWords } from './mobile.js';
import { SAVE_VER, registerSave, readSave, writeSaveData, clearSaveData, snapshot, restore, saveFields, diffFields, SAVE_KEY, slotKey, activeSlot, setSlot, listSlots, lastSlot } from './save.js'; // the save key, version, saved fields and upgrades (js/save.js)
import { initMobileUI } from './mobileui.js'; // phone and tablet layout fixes: tables as cards, tips out of the way, tap targets // phones and tablets: auto graphics, upright camera
import { createRouteGuide } from './routeguide.js'; import { laneNet, gridLanes, RING_R } from './rijstrook.js'; // (2026-12-08) ground chevrons toward the route while driving (the floating arrow is hidden since round 2)
import { dressKade, dressKomijn, dressLoods } from './cultuur.js'; // (2026-12-24) Dutch flags and vlaggenlijnen in Kipkruidenkwartier (the districts dress themselves in js/wijk.js)
import { createFreddy } from './freddy.js'; // Freddy Sr. comes home via Schiptagat and rides along
import { initNpcs } from './npcs.js'; // the people of Kipkruidenkwartier who give Eddy ideas // spice market, stock (gang-wars economy layer)
let mission = null; // Mission 1: Spekbuurt (js/mission.js)
let loods = null; // js/loods.js, set up after the economy
let stations = null, ramming = null, progT = 0;
let dents = { hit() {}, update() {}, damage: () => 0, smoke() {} }; // js/dents.js, made once the scene and the beeper exist (below) // js/stations.js, set up after De Loods; progT: when the next check for story unlocks runs (ms)
let johan = null; // js/johan.js, set up after De Loods
let denkaas = null; // js/denkaas.js
let bazaar = null; // js/bazaar.js
let venues = null; // js/venues.js: Club Monique and Tryshtahn Auto
let autobestel = null; // js/autobestel.js
let prod = null, solli = null; // js/productie.js, js/sollicitanten.js
let work = null; // js/naknikwork.js, set up after De Loods
let inricht = null; // js/inrichten.js
let buurt = null, bfolk = null, regulars = null; // js/buurt.js, js/buurtfolk.js, js/regulars.js
const streetHouses = []; // the houses on the street rows, for the buurtkaart
let stats = null, stam = null, klok = null, politie = null, mcwey = null, chats = null; // js/stats.js, js/stamklanten.js, js/klok.js, js/politie.js
let roam = null; // js/roam.js, set up after the street and the economy
let henk = null; // js/henk.js
let rijkaart = null, tripPlan = null, dailyWanted = null, oofVeh = null, naad = null, seamSwap = false, sunYaw = 0; // (2026-12-09) js/naad.js; seamSwap: a van handed over at a seam (no parking checks); sunYaw: the sun turned with the network when it moved
const HOME_NECK = { on: false, x: 250 }; // the kade runs on past the old roadworks into the Eddylaan (js/naad.js): its gate meets the kade here // (2026-11-30) the trip the map has set (OPEN DRIVE), the daily challenge a door should offer, the street Oofmobiel in the ride system
let vanRaid = false, vanWrong = { at: '', why: '' }, parkeren = null; // js/parkeren.js
let scanauto = null; // js/scanauto.js
let cjibPost = null; // js/cjibpost.js: CJIB letters and Kaasmeister
let shoarmawijk = null; // js/shoarma.js
let razmeet = null, kaassan = null, kaaskorf = null, zaak = null, markt = null, stoep = null, imperium = null, wijk = null, wleven = null, minimap = null, plat = null, leven = null, driveWijk = null, pahuis = null, goederen = null, orders = null, spoed = null; // js/wijk.js: the other districts as open streets; js/straatleven.js: their traffic
function tripOn() { return !!(oofDrive && oofDrive.active) || !!(wijk && wijk.active); } // Eddy is away from the home streets: on the snelweg, or in another district
const inHaag = () => !!(wijk && wijk.active && wijk.town.key === 'haag') && !(oofDrive && oofDrive.active) && !(fiets && fiets.current); // on foot in Den Kaas: Johan may ring him there (js/denkaas.js)
let hub = null; // js/hub.js, set up after Vandaag
let verhaal = null; // js/verhaal.js: the main story and the side quests
let vandaag = null; // js/vandaag.js, set up last (it reads every system)
let contracten = null; // js/contracten.js, tenders and temps (set up with the Uitzendbureau)
let potjes = null; // js/potjes.js, the jar line in De Overkapping (set up after De Loods)
let top10 = null; // js/top10.js, the weekly league (set up after Cijfers)
let brep = null; // js/buurtrep.js, set up right after the economy
let winkels = null; // js/winkels.js, set up after the shopkeepers
let binnen = null; // js/binnen.js, the rooms behind the shop doors (set up after the venues)
let bills = null; // js/bills.js, set up after Garage Mo and the crew
let kamer = null, aanh = null; const kLaw = (id) => (kamer ? kamer.law(id) : 0); // js/kaaskamer.js: 1 the law is Eddy's, -1 the Heeren's, 0 not in force
let kroonStraat = null, kroonDam = null, kroon = null, kraak = null, kraakKlok = null, shF = new THREE.Vector3(); // js/kroon.js, set up right after the economy
let tegenzet = null; // js/tegenzet.js, set up right after the economy
let naam = null; // js/naam.js, Naam maken projects (Bank tab), set up after the bills
let world = null; // js/kaasweer.js: calendar, weather, the daily paper (set up once the walkers exist)
let vaard = null; // js/vaardigheden.js, Eddy's five skills; set up next to the knacks (js/woning.js)
const skFx = (k) => (vaard ? vaard.fx(k) : 0), skXp = (id, n, why) => { if (vaard) vaard.xp(id, n, why); };
snel.setFareMul(() => 1 - skFx('rdFare')); // Rijden perk Chauffeurskorting: Snelreis 25% cheaper
let woning = null; // js/woning.js, set up once the street, the economy and the phone exist
const music = new Music();
const score = new CombatScore();
const musicDucks = {}; // who wants the street song quieter (the fight score, the Kaasdows media player): the quietest wins
function setDuck(k, v) { if (musicDucks[k] === v) return; musicDucks[k] = v; music.duck(Math.min(1, ...Object.values(musicDucks))); }
// the loading screen (index.html #loader): main.js pauses between its big build steps so the bar can move and the page
// stays responsive; the last step warms every shader in the background before the first frame (a hidden tab doesn't wait for frames)
const bootBar = document.getElementById('ldBar'), bootLbl = document.getElementById('ldStep');
function bootStep(pct, label) {
  if (bootBar) bootBar.style.width = pct + '%'; if (bootLbl && label) bootLbl.textContent = label;
  return new Promise((r) => { let go = false; const f = () => { if (!go) { go = true; setTimeout(r, 0); } }; requestAnimationFrame(f); setTimeout(f, 120); });
}
// main.js awaits between boot steps, so its listeners are live while later declarations (camPos, camLook…) are still in
// their temporal dead zone. Title input waits for this flag: an early N/J used to throw in startGame.
let bootReady = false;
function bootDone() { const el = document.getElementById('loader'); if (!el) return; if (bootBar) bootBar.style.width = '100%'; el.classList.add('done'); setTimeout(() => el.remove(), 600); }

// ------------------------------------------------------------------ renderer / scene
const canvas = document.getElementById('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: bootGfx() === 'simple' }); // enhanced/retro draw into post.js's own MSAA target and only a full-screen quad reaches the canvas: a multisampled canvas there was memory and bandwidth for nothing (perf audit A4)
const PIXEL = 1.0;
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2) * PIXEL);
renderer.setSize(innerWidth, innerHeight, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
let aeroWorld = null; // js/aeroworld.js, made once the street is built (see the bottom of this file)
let fiets = null; // js/bikes.js: Eddy's omafiets, made at the bottom of this file
const post = createPost(renderer);
const autoQ = createAutoQuality(renderer, post); // caps the pixel ratio on touch devices, lowers it when the frame rate sags (js/mobile.js) // Neon Vice-style screen pass: bloom, grade, vignette; GRAPHICS in the pause menu (js/post.js)

const scene = new THREE.Scene();
const lightPool = createLightPool(scene);
createFpsMeter(renderer, autoQ);
installCharacters(scene); // Neon Vice-style skinned characters pose themselves right before each render
scene.background = new THREE.Color(SKY_BG); // (2026-12-09) a blue Dutch sky with clouds (js/lucht.js), no more pink
scene.fog = new THREE.Fog(SKY_FOG, 70, 140);
const camera = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, 0.5, 300);
const lucht = createSky(THREE, scene);
// behind a loading cover: compile what the new place will draw, off the main thread (KHR_parallel_shader_compile), before
// the cover lifts. Only what is shown and near the view: the whole scene would compile every hidden district and level
// against the wrong lights. One frame first, so the new place has placed its camera and lit its own lights. (fps hitch fix)
const warmFr = new THREE.Frustum(), warmPm = new THREE.Matrix4(), warmBs = new THREE.Sphere();
const WARM_FOV = 1.6, WARM_FAR = 200; // the warm-up's lens: 2.6x and 420 m took in ~1,800 geometries from the van at home that the next minutes never draw; 1.6x/200 m leaves ~460 (playtest 2026-12-12 F4)
let warmHold = false; // while true the loop runs but does not draw: a draw would compile in one frozen go what the warm-up compiles in parallel
async function warmView() {
  warmHold = true;
  try { await Promise.race([warmViewRun(), new Promise((r) => setTimeout(r, 5000))]); } finally { warmHold = false; }
}
async function warmViewRun() {
  await new Promise((r) => { let d = false; const f = () => { if (!d) { d = true; r(); } }; requestAnimationFrame(f); setTimeout(f, 250); });
  await new Promise((r) => setTimeout(r, 0)); // after the loop's own tick in that frame (camera placed for the new place)
  scene.updateMatrixWorld();
  const f = camera.fov, fa = camera.far; camera.fov = Math.min(120, f * WARM_FOV); camera.far = WARM_FAR; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  warmPm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); warmFr.setFromProjectionMatrix(warmPm);
  camera.fov = f; camera.far = fa; camera.updateProjectionMatrix();
  const list = [];
  scene.traverseVisible((o) => {
    if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite) || !o.material) return;
    const g = o.geometry;
    if (o.frustumCulled !== false && g && !o.isSprite && !o.isSkinnedMesh) { if (!g.boundingSphere) g.computeBoundingSphere(); if (g.boundingSphere && !warmFr.intersectsSphere(warmBs.copy(g.boundingSphere).applyMatrix4(o.matrixWorld))) return; }
    list.push(o);
  });
  if (!list.length) return;
  await post.warm({ traverse: (cb) => { for (const o of list) cb(o); }, traverseVisible: () => {} }, camera, scene); // (lights come from the scene itself: the stand-in adds none)
}
transit.setup({ warm: warmView, info: () => renderer.info, wide: () => { const f = camera.fov, fa = camera.far, p0 = camera.position.clone(), q0 = camera.quaternion.clone(); camera.fov = Math.min(120, f * WARM_FOV); camera.far = WARM_FAR; camera.updateProjectionMatrix(); try { post.render(scene, camera); for (const v of (mission && mission.active ? mission.warmPoses(zoom) : chasePose())) { const pv = player.visible, pp = player.position.clone(); camera.position.copy(v.pos); camera.lookAt(v.look); camera.far = v.far || WARM_FAR; camera.updateProjectionMatrix(); if (v.eddy) { player.visible = true; player.position.copy(v.eddy); } try { post.render(scene, camera); } finally { player.visible = pv; player.position.copy(pp); player.updateMatrixWorld(true); } } } finally { camera.fov = f; camera.far = fa; camera.position.copy(p0); camera.quaternion.copy(q0); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); } } }); // behind a loading cover: one wide draw warms what is just off screen (js/transit.js), and from where the camera goes next: a raid's drive-in (mission.warmPoses), the snelweg's chase cam (playtest 2026-12-12 R6)
// the chase cam settled behind the van (the loop's own formula below, at its end state): onto the A10 it swung round from the
// snapCam view in the first seconds after the card lifted and pulled ~350 geometries and 20 textures into view as it did
function chasePose() { const cv = fiets && fiets.current; if (!(oofDrive && oofDrive.active && cv && cv.kind === 'car')) return []; const B = cv.B, h = B.vh != null ? B.vh : B.h, dz = 1.22 + Math.min(0.95, Math.abs(B.v) / 34), zk = zoom * (1 + (dz - 1) * 0.3), L = BOUNDS.cur ? 1 : 0, d = CAM_H[1] * zoom * dz * (1 - L) + 14 * zk * L, y = CAM_H[0] * zoom * dz * (1 - L) + 5.2 * zk * L, look = player.position.clone().setY(0.8 + (cv.obj.position.y || 0));
  return [{ pos: look.clone().add(new THREE.Vector3(-Math.sin(h) * d, y, -Math.cos(h) * d)), look, far: camera.far }]; } // (the full far plane: low behind the van it looks 300 m up the road, and a chunk at 200-300 m still came in ~1 s after the lift)
fitFov(camera, 38);
const balloons = createBalloons();
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); fitFov(camera, 38);
  renderer.setSize(innerWidth, innerHeight, false);
});

{
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 128);
  gr.addColorStop(0, '#2f74c8'); gr.addColorStop(0.25, '#6fb0e6'); gr.addColorStop(0.42, '#bfe0f2'); gr.addColorStop(0.5, '#fff0d4'); gr.addColorStop(0.56, '#a8967a'); gr.addColorStop(1, '#5a4c3c'); // (2026-12-24) a blue Dutch sky, was pink and purple
  g.fillStyle = gr; g.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(Math.random() * 256, 18 + Math.random() * 30, 14 + Math.random() * 18, 4, 0, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromEquirectangular(t).texture; scene.environmentIntensity = 0.55;
}
const hemi = new THREE.HemisphereLight(0xe8f2ff, 0x8a7a60, 1.3); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffd8a8, 2.9);
sun.position.set(-18, 30, 14);
sun.castShadow = true;
sun.shadow.mapSize.set(shadowSize(), shadowSize());
{ const r = IS_PHONE ? 24 : 40; Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 90 }); } // phones see ~20 m of street: a tighter box draws far fewer casters (and sharper)
// (perf audit A3) the box above is the most the sun's shadow ever covers; fitShadowBox() shrinks it, at every shadow redraw, to what the
// camera can actually see. The sun is an orthographic light, so a caster and its shadow sit at the same spot in the shadow map: covering
// the visible ground and walls (0 to 12 m up) is enough, and every caster outside that box is skipped by three's shadow-frustum test. The
// usual top-down view needs about a quarter of the old 80 x 80 m square, so the shadow pass draws fewer casters and its texels are smaller
// (sharper shadows). Bounds snap outward to a 2 m grid and only shrink past a 4 m margin, so the projection changes rarely; a camera that
// sees the horizon (the low chase cam, Almere) gets the box out to R ahead of Eddy, but only as wide as the view (gameplay audit F2).
const SHADOW_R = IS_PHONE ? 24 : 40;
const fitShadowBox = (() => {
  const Z = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3(), q = new THREE.Vector3(), B = [0, 0, 0, 0];
  const snap = (v, dir) => (dir < 0 ? Math.floor(v / 2) : Math.ceil(v / 2)) * 2;
  return () => { // the shadow camera's axes, as three's lookAt builds them (z from the target to the sun, x = up × z, y = z × x)
    const cam = sun.shadow.camera, focus = sun.target.position; camera.updateMatrixWorld(); const cp = camera.position;
    Z.subVectors(sun.position, focus).normalize(); X.crossVectors(cam.up.lengthSq() ? cam.up : UP, Z).normalize(); Y.crossVectors(Z, X);
    let x0 = 0, x1 = 0, y0 = 0, y1 = 0, ok = true;
    for (let k = 0; k < 4 && ok; k++) {
      d.set(k & 1 ? 1 : -1, k & 2 ? 1 : -1, 0.5).unproject(camera).sub(cp).normalize();
      for (const h of [0, Math.min(12, cp.y - 0.5)]) {
        const t = (h - cp.y) / d.y, dh = Math.hypot(d.x, d.z);
        if (!(d.y < -0.05) || t * dh > 2 * SHADOW_R) { if (dh < 0.1) { ok = false; break; } const tc = 2 * SHADOW_R / dh; q.set(cp.x + d.x * tc, h, cp.z + d.z * tc).sub(focus); } // a ray to (or near) the horizon: its ground point 2R out, past the box's far edge, so the box still reaches R ahead but no longer R behind and to the sides (the Almere and low chase cams drew 80 x 80 m, gameplay audit F2)
        else q.copy(d).multiplyScalar(t).add(cp).sub(focus);
        const lx = q.dot(X), ly = q.dot(Y);
        x0 = Math.min(x0, lx); x1 = Math.max(x1, lx); y0 = Math.min(y0, ly); y1 = Math.max(y1, ly);
      }
    }
    const R = SHADOW_R, m = 2; // m: the camera moves a little between redraws (every 2nd to 4th frame)
    const want = ok ? [Math.max(-R, snap(x0 - m, -1)), Math.min(R, snap(x1 + m, 1)), Math.max(-R, snap(y0 - m, -1)), Math.min(R, snap(y1 + m, 1))] : [-R, R, -R, R];
    const cur = [cam.left, cam.right, cam.bottom, cam.top]; let changed = false;
    for (let i = 0; i < 4; i++) { const out = i & 1 ? want[i] > cur[i] : want[i] < cur[i], shrink = Math.abs(want[i] - cur[i]) >= 4; B[i] = out || shrink ? want[i] : cur[i]; if (B[i] !== cur[i]) changed = true; }
    if (changed) { cam.left = B[0]; cam.right = B[1]; cam.bottom = B[2]; cam.top = B[3]; cam.updateProjectionMatrix(); }
  };
})();
sun.shadow.bias = -0.0008;
autoQ.attachSun(sun); // auto-quality steps the map size and how often it is redrawn (js/mobile.js)
sun.shadow.autoUpdate = false; // the shadow map is redrawn every other frame (the tick sets needsUpdate): half the shadow draw calls. Phones did this first; desktop redrew ~1,600 casters every frame (perf audit A2)
let shadowTick = 0, incomeLblT = 0, clockTxt = "";
const rootCull = createRootCull(scene, camera, sun, renderer); // + the per-caster shadow cull (playtest 2026-12-12 F2)
scene.add(sun, sun.target);

// ------------------------------------------------------------------ helpers
const loader = new THREE.TextureLoader();
const texCache = {};
function tex(name, rx = 1, ry = 1) {
  const key = name + rx + 'x' + ry;
  if (texCache[key]) return texCache[key];
  const t = loader.load('./assets/' + name);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.magFilter = THREE.LinearFilter;
  t.anisotropy = 4;
  return (texCache[key] = t);
}
meubelLow(IS_PHONE); // phones: furniture without bevels, half the leaves
const lam = (o) => new THREE.MeshLambertMaterial(o);
function texN(name, rx = 1, ry = 1) {
  const key = 'N' + name + rx + 'x' + ry;
  if (texCache[key]) return texCache[key];
  const t = loader.load('./assets/' + name.replace('.jpg', '_n.jpg'));
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4;
  return (texCache[key] = t);
}
// PBR-ish material from the CC0 library textures (colour + generated normal map)
function pbr(name, rx, ry, color = 0xffffff, rough = 0.9, nscale = 0.8) {
  return new THREE.MeshStandardMaterial({ map: tex(name, rx, ry), normalMap: texN(name, rx, ry), normalScale: new THREE.Vector2(nscale, nscale), color, roughness: rough, metalness: 0 });
}
const woodMat = pbr('wood.jpg', 1, 1, 0xb08a64, 0.8, 0.6);
const mat = {
  skin: lam({ color: 0xe0a985 }),
  steel: new THREE.MeshPhongMaterial({ color: 0xb8bec4, shininess: 70, specular: 0x666666 }),
  dark: lam({ color: 0x2a2a2e }),
  black: lam({ color: 0x111114 }),
  glass: new THREE.MeshPhongMaterial({ color: 0x1d2a38, shininess: 90, specular: 0x8899aa }),
  wood: woodMat,
  white: lam({ color: 0xf0eee8 }),
  gold: new THREE.MeshPhongMaterial({ color: 0xe8b84a, shininess: 90, specular: 0xffeeaa }),
};
function box(w, h, d, m, x = 0, y = 0, z = 0, parent = scene, shadow = true) {
  const g = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  g.position.set(x, y, z);
  g.castShadow = shadow; g.receiveShadow = true;
  parent.add(g);
  return g;
}
function cyl(rt, rb, h, m, x = 0, y = 0, z = 0, parent = scene, seg = 10) {
  const g = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m);
  g.position.set(x, y, z); g.castShadow = true; g.receiveShadow = true;
  parent.add(g);
  return g;
}
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const shoarmaTexs = new Map(); // one logo texture per zaak, shared by every front that carries it
function shoarmaTex(s) { let t = shoarmaTexs.get(s.sign); if (!t) { const W_ = IS_PHONE ? 768 : 1024; t = canvasTex(W_, W_ / 4, (g, w, h) => shoarmaLogo(g, s, w, h)); t.anisotropy = 4; shoarmaTexs.set(s.sign, t);
  whenFont(() => { const c = t.image, g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); shoarmaLogo(g, s, c.width, c.height); t.needsUpdate = true; }); } return t; } // painted again in the calligraphic font once it has loaded
function signTex(lines, bg = '#1a1a1a', fg = '#ffd36b', w = 512, h = 128) {
  const t = signTex0(lines, bg, fg, w, h); t.userData.sign = true; return t; // aeroworld.js gives these a glass face under Aero
}
function signTex0(lines, bg, fg, w, h) {
  return canvasTex(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    lines.forEach((l, i) => {
      let fs = l.size || 46; g.font = `900 ${fs}px Arial Black, Impact, sans-serif`;
      while (g.measureText(l.t).width > w - 36 && fs > 10) { fs -= 2; g.font = `900 ${fs}px Arial Black, Impact, sans-serif`; } // shrink to fit, never crop
      g.fillStyle = l.color || fg;
      g.fillText(l.t, w / 2, h * (lines.length === 1 ? 0.52 : (i + 0.75) / (lines.length + 0.5)));
    });
  });
}

// ------------------------------------------------------------------ collision
const solids = []; // {minx,maxx,minz,maxz}
const BOUNDS = { cur: null }; // walkable area override (missions)
function solid(x0, x1, z0, z1) { const s = { minx: Math.min(x0, x1), maxx: Math.max(x0, x1), minz: Math.min(z0, z1), maxz: Math.max(z0, z1) }; solids.push(s); return s; }
function collide(p, r) {
  const lvlOn = !!(mission && mission.active);
  for (const s of solids) {
    if (s.off || (s.lvl && !lvlOn)) continue; // (2026-12-09) a raid level waiting off-stage at x 300 is not in the street (the Eddylaan runs there now, js/naad.js)
    const cx = Math.max(s.minx, Math.min(p.x, s.maxx)), cz = Math.max(s.minz, Math.min(p.z, s.maxz));
    const dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
    if (d2 < r * r) {
      if (d2 > 1e-8) { const d = Math.sqrt(d2), push = r - d; p.x += dx / d * push; p.z += dz / d * push; }
      else { // inside: push out on the shortest axis
        const opts = [[s.minx - r - p.x, 0], [s.maxx + r - p.x, 0], [0, s.minz - r - p.z], [0, s.maxz + r - p.z]];
        opts.sort((a, b) => Math.abs(a[0] + a[1]) - Math.abs(b[0] + b[1]));
        p.x += opts[0][0]; p.z += opts[0][1];
      }
    }
  }
  const B = BOUNDS.cur || { x0: WALK.x0, x1: WALK.x1, z0: WALK.z0, z1: FAR.front - 0.45 }; // z0: the hall and tent on the plot behind the shed; z1: the shop fronts across the canal
  const neck = !BOUNDS.cur && HOME_NECK.on && p.z > RC - 7.4 && p.z < RC + 7.4 && p.x > WALK.x1 - 4; // (2026-12-09) the neck onto the Eddylaan: the van drives on out, on foot it ends at the gate
  p.x = Math.max(B.x0, Math.min(neck ? (fiets && fiets.current === oofVeh ? HOME_NECK.x + 12 : HOME_NECK.x - 1.5) : B.x1, p.x));
  p.z = Math.max(B.z0, Math.min(B.z1, p.z));
  if (!BOUNDS.cur) { // the canal: only over a bridge, and a bridge keeps you between its railings
    const N = 10.6 + RC, S_ = FAR.edge + 0.45;
    if (p.z > N && p.z < S_) {
      const br = onBridge || BRIDGES.find((b) => p.x > b.x0 + 0.3 && p.x < b.x1 - 0.3);
      if (br) { onBridge = br; p.x = Math.max(br.x0 + 0.42, Math.min(br.x1 - 0.42, p.x)); }
      else p.z = p.z < CZ ? N : S_;
    } else onBridge = null;
  }
}

await bootStep(12, 'Laying the cobbles of the Kipkruidenkwartier…');
// ------------------------------------------------------------------ world: ground, street, canal
// Cross-section (north → south), road centre RC: facades z=-7 | pavement 3.4 m | kerb | parking | 2 lanes | parking |
// kerb | red two-way fietspad | pavement + trees | quay | canal (CZ)
const RC = 1.6;
// the street runs east-west from -SX to SX (was ±70; made longer 2026-11-24 for Club Monique in the west and Tryshtahn's showroom in the east)
const SX = 100, SXK = SX / 70; // half length, and how much longer the tiled textures repeat
const WALK = { x0: -70, x1: 84, z0: -37.2 }; // how far Eddy can walk along it (js/roam.js stretches it once the buurten open)
let lifeLast = [-(SX - 2), SX - 2]; // reused: every caller reads the pair straight away (no new array per car, bike and walker each frame)
const homeAhead = () => !!(naad && naad.anchor === 'home' && oofDrive.active); // on the Eddylaan with the kade drawn ahead (or just behind): its street already lives
const lifeWin = (m = 100) => { if (BOUNDS.cur && !homeAhead()) return lifeLast; const a = WALK.x0 - 4, b = WALK.x1 + 4, at = Math.max(a + m, Math.min(b - m, player.position.x)), lo = at - m, hi = at + m; /* near an end of the street it stays as long: it was cut short there, and all the traffic came in at the gate */ if (WALK.x0 > -80) { lifeLast[0] = -(SX - 2); lifeLast[1] = SX - 2; } else { lifeLast[0] = lo; lifeLast[1] = hi; } return lifeLast; }; // traffic, bikes and walkers stay within ~100 m of Eddy; on the home street alone it is the old ±SX
const ROAD = { pN: RC - 5.0, lane: 3.0, pS: RC + 5.0, bike0: RC + 5.2, bike1: RC + 7.6, walk1: RC + 10.9 };
const CZ = 15 + RC;
// across the canal: the even side of the Kipkruidengracht. The houses stand back from the water, a klinker quay runs in front of them,
// and two bridges cross: the brick one by Eddy's parking and a white ophaalbrug at the east end.
const SROW = CZ + 13, FAR = { edge: CZ + 3.75, front: CZ + 9, lane: [CZ + 6.3, CZ + 7.4] };
const BRIDGES = [{ x0: 11.5, x1: 16.5 }, { x0: 56.2, x1: 59.8 }];
const offBridge = (x, m = 3) => BRIDGES.every((b) => Math.abs(x - (b.x0 + b.x1) / 2) > (b.x1 - b.x0) / 2 + m - 2.5);
let onBridge = null; // the bridge Eddy is crossing (collide keeps him on the deck)
let camFlip = false, flipA = 0, ctrlFlip = false; // across the canal the camera swings round to look south at the shop fronts; the controls follow once the keys are let go
const groundMat = macro(lam({ map: tex('paving.jpg', 40, 20), color: 0xd8d2c4 }), 0.18, 0.08);
for (const [z0, z1] of [[-70, CZ - 3.75], [CZ + 3.75, 70]]) {
  const g = new THREE.Mesh(new THREE.PlaneGeometry(SX * 2, z1 - z0), groundMat);
  g.rotation.x = -Math.PI / 2; g.position.z = (z0 + z1) / 2; g.receiveShadow = true; scene.add(g);
}
function strip(z0, z1, m, y = 0.02) {
  const p = new THREE.Mesh(new THREE.PlaneGeometry(SX * 2, z1 - z0), m);
  p.rotation.x = -Math.PI / 2; p.position.set(0, y, (z0 + z1) / 2); p.receiveShadow = true; scene.add(p); return p;
}
const wetMats = []; // tarmac, klinkers and kerbs that go dark and shiny in the rain (js/kaasweer.js)
wetMats.push(strip(RC - ROAD.lane, RC + ROAD.lane, roadWear(surface(asphaltTex('grey'), 22 * SXK, 0.94, { color: 0xc4c2c0, rough: 0.88, nscale: 0.6, macroAmt: 0.12 }))).material); // + wheel paths and gutters (roadWear) // aggregate, tar-sealed cracks, patches (js/richtex.js)
// parking bays: grey klinkers in herringbone (like the Drive street photos) with white bay lines
const bayMat = surface(klinker('grey'), 70 * SXK, 1, { rough: 0.9, nscale: 1.1, macroAmt: 0.16 });
wetMats.push(bayMat);
const KADE_BAYS = baysOf(-SX, SX, -SX + 4.8, CROSS); // [[-95.2, 95.2]]: at both ends the pavement comes forward to the dwarsstraat round the corner (js/kruising.js)
for (let x = -SX + 4.8; x < SX - 4; x += 5.6) for (const z of [RC - 4, RC + 4]) box(0.1, 0.01, 1.9, mat.white, x, 0.032, z, scene, false);
for (const z of [RC - ROAD.lane, RC + ROAD.lane]) for (const [p, q] of KADE_BAYS) box(q - p, 0.01, 0.1, mat.white, (p + q) / 2, 0.032, z, scene, false);
// centre line (dashed, Dutch style) — skipped at the zebra
for (let x = -SX + 4; x < SX - 4; x += 4) if (Math.abs(x + 18) > 3) box(2, 0.01, 0.14, mat.white, x, 0.035, RC, scene, false);
// zebra crossing spans the lanes and the bays
for (let i = 0; i < 10; i++) box(3.2, 0.012, 0.5, mat.white, -18, 0.036, RC - 4.3 + i * 0.96, scene, false);
// kerbs
const kerbMat = surface(hardsteen(), 70 * SXK, 0.25, { color: 0xd8d4cc, rough: 0.8, nscale: 0.6 }); // bluestone kerbs
wetMats.push(kerbMat);
// pavements
for (const [z0, z1] of [[-7, RC - 5.2], [ROAD.bike1, ROAD.walk1]]) wetMats.push(strip(z0, z1, macro(pbr('tiles_stone.jpg', 46 * SXK, (z1 - z0) / 3, 0xd2d4d6, 0.85, 0.6), 0.15, 0.1), 0.012).material);
{ const F = createSurface(THREE); for (const s of [-1, 1]) bayStrip(F, -SX, SX, RC + s * ROAD.lane, RC + s * 5, KADE_BAYS, { back: s > 0 }); F.build(scene, { bay: bayMat, kerb: kerbMat, pave: wetMats[3] }); } // the bays, their kerbs and the bulbs at either end
// fietspad: red asphalt with a dashed white centre line and bike symbols
wetMats.push(strip(ROAD.bike0, ROAD.bike1, surface(asphaltTex('red'), 28 * SXK, 0.6, { color: 0xb89488, rough: 0.85, nscale: 0.5, macroAmt: 0.1 }), 0.016).material);
for (let x = -SX + 4; x < SX - 4; x += 3) box(1.2, 0.01, 0.1, mat.white, x, 0.03, (ROAD.bike0 + ROAD.bike1) / 2, scene, false);
const bikeSym = canvasTex(128, 128, (g) => { g.strokeStyle = '#fff'; g.lineWidth = 7; for (const x of [34, 94]) { g.beginPath(); g.arc(x, 82, 22, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(34, 82); g.lineTo(58, 50); g.lineTo(94, 50); g.lineTo(94, 82); g.moveTo(58, 50); g.lineTo(70, 82); g.lineTo(94, 50); g.moveTo(52, 40); g.lineTo(66, 40); g.moveTo(94, 50); g.lineTo(88, 34); g.stroke(); });
for (let x = -SX + 10; x < SX - 10; x += 20) for (const [z, r] of [[RC + 5.8, 0], [RC + 7.0, Math.PI]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), lam({ map: bikeSym, transparent: true })); p.rotation.set(-Math.PI / 2, 0, r - Math.PI / 2); p.position.set(x, 0.034, z); scene.add(p); }
box(SX * 2, 0.08, 0.12, kerbMat, 0, 0.04, ROAD.bike1, scene, false);

// canal along the south side of the street (Amsterdam-style)
const waterRip = rippleNormal(); // slow ripples so the Klassiek canal catches the light (js/richtex.js)
const water = new THREE.Mesh(new THREE.PlaneGeometry(SX * 2, 7.5), new THREE.MeshPhongMaterial({ color: 0x2e5a5c, shininess: 80, specular: 0x88aaaa, normalMap: waterRip, normalScale: new THREE.Vector2(0.45, 0.45) }));
water.rotation.x = -Math.PI / 2; water.position.set(0, -1.1, CZ); water.renderOrder = 10; scene.add(water); // drawn after the boats' dry wells (js/boats.js), so open boats are not full of canal
const quayMat = macro(pbr('brick_red.jpg', 60 * SXK, 1, 0x9a7a6a, 0.9, 1.0), 0.2, 0.15);
const q1 = new THREE.Mesh(new THREE.PlaneGeometry(SX * 2, 1.2), quayMat); q1.position.set(0, -0.55, CZ - 3.74); scene.add(q1);
const q2 = new THREE.Mesh(new THREE.PlaneGeometry(SX * 2, 1.2), quayMat); q2.position.set(0, -0.55, CZ + 3.74); q2.rotation.y = Math.PI; scene.add(q2);
const copingMat = surface(hardsteen(), 80 * SXK, 0.5, { color: 0xc8c4bc, rough: 0.8 });
box(SX * 2, 0.14, 0.4, copingMat, 0, 0.07, CZ - 3.9, scene, false); // bluestone quay coping
// bridge over the canal
box(5, 0.4, 7.8, lam({ map: tex('paving.jpg', 2, 3) }), 14, -0.15, CZ);
{ const K = kit(); // bridge: bluestone kerbs, a dark green iron railing with posts, a top rail and a mid rail, brick arch faces
  for (const x of [11.6, 16.4]) {
    K.box(0.34, 0.16, 7.8, 0x6a6e72, x, 0.13, CZ);
    for (let z = CZ - 3.8; z <= CZ + 3.81; z += 0.95) K.box(0.07, 0.95, 0.07, 0x1f3a2c, x, 0.68, z);
    K.box(0.1, 0.06, 7.8, 0x1f3a2c, x, 1.16, CZ); K.box(0.05, 0.05, 7.8, 0x1f3a2c, x, 0.68, CZ);
    for (let z = CZ - 3.8; z < CZ + 3.8; z += 0.19) K.box(0.025, 0.42, 0.025, 0x1f3a2c, x, 0.43, z + 0.09); // balusters
  }
  for (const z of [CZ - 3.6, CZ + 3.6]) K.box(5, 0.9, 0.2, 0x8a4a3a, 14, -0.75, z);
  scene.add(K.build()); }
// trees between the fietspad and the pavement: Dutch lindens and the odd Vice palm, half-way between the lamps
const treeKit = kit(), decals = []; // all lindens in one mesh; flat ground decals collected and batched per texture below
function tree(x, z, s = 1, TK = treeKit) { // (2026-12-31: a crown of 800 triangles, it was 1800 up close) TK: another kit for a free-roaming street piece // Dutch linden: tapered trunk, a fork, and a lumpy canopy of overlapping blobs in a few greens
  const r = rng(Math.round(x * 13 + 1000)), bark = 0x5e4636;
  TK.cyl(0.11 * s, 0.19 * s, 2.3 * s, bark, x, 1.15 * s, z, 9);
  TK.cyl(0.24 * s, 0.26 * s, 0.12, 0x4a3a2c, x, 0.06, z, 9); // root flare
  for (const a of [0.5, 2.6, 4.4]) TK.cyl(0.05 * s, 0.08 * s, 1.3 * s, bark, x + Math.cos(a) * 0.3 * s, 2.6 * s, z + Math.sin(a) * 0.3 * s, 6, Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5);
  const greens = [0x4f7a34, 0x5f8a3c, 0x46703a, 0x6a9442, 0x3e6230], autumn = Math.abs(Math.round(x)) % 4 === 2; // the odd tree already turning turmeric
  const blobs = [[0, 3.35, 0, 1.35], [0.85, 3.05, 0.3, 0.95], [-0.8, 3.1, -0.25, 1.0], [0.2, 3.0, -0.85, 0.9], [-0.25, 3.15, 0.85, 0.92], [0.1, 4.05, 0.1, 0.9], [0.6, 3.75, -0.5, 0.7], [-0.6, 3.8, 0.45, 0.72], [0.95, 3.5, -0.2, 0.62], [-0.95, 3.45, 0.6, 0.6]]; // a round linden crown of overlapping clumps
  blobs.forEach(([bx, by, bz, br], i) => {
    const c = autumn && i === 4 ? 0xa89a3a : greens[Math.floor(r() * greens.length)];
    TK.geo(blobGeo(1 + (i % 4), 1), c, x + bx * s * 0.8, by * s * 0.95, z + bz * s * 0.8, r() * 3, r() * 3, 0, br * s * 0.82, br * s * 0.74, br * s * 0.82);
  });
  if (TK === treeKit) decals.push(['grate', x, z, 1.5, r() * 6]);
  if (TK === treeKit && r() < 0.7) decals.push(['leaves', x + (r() - 0.5) * 1.6, z + (r() - 0.5) * 0.6, 1.8 + r(), r() * 6]);
  solid(x - 0.2, x + 0.2, z - 0.2, z + 0.2);
}
// palms (Tristan 2026-11-29: "trees should look more realistic, this is a strange broken up and transparent tree"): each frond
// is a real arching, V-folded blade, its texture a solid feather of overlapping leaflets (no see-through stripes), drawn at two
// ages (green and a dry brown one hanging lower), on a ringed, tapering trunk with a crown shaft
function frondTexOf(dry) {
  return canvasTex(128, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const C = dry ? ['#7a5a2a', '#9a7838', '#b8954a', '#5a4220'] : ['#2f5a1c', '#3f7a26', '#5a9a34', '#24481a'];
    for (let y = 10; y < h - 4; y += 5) { // leaflets from the midrib out, overlapping so the blade reads solid
      const t = y / h, L = (w / 2 - 3) * Math.pow(Math.sin(Math.min(1, t * 1.15) * Math.PI), 0.7) * (0.85 + 0.15 * Math.sin(y * 1.7)) + 3;
      for (const sd of [-1, 1]) {
        const gr = g.createLinearGradient(w / 2, 0, w / 2 + sd * L, 0); gr.addColorStop(0, C[0]); gr.addColorStop(0.55, C[1]); gr.addColorStop(1, C[2]);
        g.fillStyle = gr; g.beginPath(); g.moveTo(w / 2, y + 7); g.lineTo(w / 2 + sd * L, y - 2); g.lineTo(w / 2 + sd * (L - 6), y + 3); g.lineTo(w / 2, y + 12); g.closePath(); g.fill();
        g.strokeStyle = C[3]; g.globalAlpha = 0.35; g.lineWidth = 1; g.beginPath(); g.moveTo(w / 2, y + 7); g.lineTo(w / 2 + sd * L, y - 2); g.stroke(); g.globalAlpha = 1;
      }
    }
    g.strokeStyle = dry ? '#c8a860' : '#b8c870'; g.lineWidth = 4; g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2, 6); g.stroke(); // the midrib
  });
}
const frondMat = new THREE.MeshStandardMaterial({ map: frondTexOf(false), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.75 });
const frondDry = new THREE.MeshStandardMaterial({ map: frondTexOf(true), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 });
// one blade: a spine that rises and arches over, a V cross-section (both halves folded down), u across, v along
function frondGeo(L, W, rise, droop, fold) {
  const N = 12, pos = [], uv = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, d = t * L, y = rise * d - droop * d * d, wd = W * Math.pow(Math.sin(Math.min(1, t * 1.15) * Math.PI), 0.7) + 0.02;
    for (const [sx, u] of [[-1, 0], [0, 0.5], [1, 1]]) { pos.push(sx * wd, y - (sx ? fold * wd : 0), d); uv.push(u, t); }
  }
  for (let i = 0; i < N; i++) { const a = i * 3; idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4, a + 1, a + 4, a + 2, a + 2, a + 4, a + 5); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const FRONDS = [frondGeo(2.6, 0.42, 0.55, 0.32, 0.55), frondGeo(2.3, 0.38, 0.9, 0.36, 0.5), frondGeo(2.8, 0.44, 0.25, 0.26, 0.6)], FROND_DRY = frondGeo(2.0, 0.34, -0.6, 0.12, 0.4);
const palmBark = lam({ color: 0x8a6a48 }), palmRing = lam({ color: 0x6a5038 }), palmShaft = lam({ color: 0x6f7a3a }), coconutMat = lam({ color: 0x6a4a20 });
function palm(x, z, s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  const r = rng(Math.round(x * 31 + z * 7 + 500)), lean = 0.12 + (Math.abs(x) % 3) * 0.05;
  let px = 0, py = 0;
  for (let i = 0; i < 8; i++) { // gently curved trunk, thinner towards the top, a leaf-scar ring at every joint
    const rb = 0.2 - i * 0.011, seg = cyl(rb - 0.01, rb, 0.68, palmBark, px, py + 0.34, 0, g, 10);
    seg.rotation.z = -lean * (i / 7); seg.castShadow = true;
    const ring = cyl(rb + 0.018, rb + 0.018, 0.06, palmRing, px, py + 0.02, 0, g, 10); ring.rotation.z = seg.rotation.z;
    px += Math.sin(lean * (i / 7)) * 0.68; py += 0.66;
  }
  cyl(0.15, 0.17, 0.45, palmShaft, px, py + 0.2, 0, g, 10); // the smooth green crown shaft
  const top = py + 0.42;
  const blade = (geo, mat, a, tilt, y) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, y, 0); m.rotation.set(0, 0, 0); m.rotation.order = 'YXZ'; m.rotation.y = a; m.rotation.x = tilt; m.castShadow = true; g.add(m); return m; };
  for (let k = 0; k < 14; k++) { // the green crown: three rings of fronds, the young ones standing up
    const a = k * 2.4 + r() * 0.4, ring = k % 3; blade(FRONDS[ring], frondMat, a, -0.15 + ring * 0.12 + (r() - 0.5) * 0.15, top - ring * 0.05);
  }
  for (let k = 0; k < 4; k++) blade(FROND_DRY, frondDry, k * 1.6 + r(), 0.35, top - 0.3); // old fronds hang down along the trunk
  for (let k = 0; k < 4; k++) { const c = new THREE.Mesh(ballGeoP, coconutMat); c.scale.setScalar(0.1); c.position.set(px + Math.cos(k * 1.7) * 0.2, top - 0.2, Math.sin(k * 1.7) * 0.2); g.add(c); }
  g.scale.setScalar(s);
  solid(x - 0.22, x + 0.22, z - 0.22, z + 0.22);
}
const ballGeoP = new THREE.SphereGeometry(1, 10, 8);
for (let x = -54; x <= 54; x += 12) if (Math.abs(x - 14) > 3) tree(x, ROAD.bike1 + 0.45, x % 24 === 6 ? 1.05 : 0.9); // lindens only: an Amsterdam gracht has no palms (Paravim keeps its own)
{ const tm = treeKit.build(); if (tm) { scene.add(tm); tileMesh(THREE, tm, STILE); } } // the street's lindens: tiles, so the ones off screen are not drawn (playtest F1)

// ------------------------------------------------------------------ houses (Amsterdam-style gables)
const brickMats = [
  pbr('brick_red.jpg', 2, 3, 0xd08a6a),
  pbr('brick_red2.jpg', 2, 3, 0xb08070),
  pbr('brick_cream2.jpg', 2, 3, 0xe8dcc0),
  pbr('brick_red.jpg', 2, 3, 0x8a5a4a),
  pbr('plaster2.jpg', 2, 3, 0xf0e6d4, 0.95, 0.4),
  pbr('brick_red2.jpg', 2, 3, 0x8a7a76),
];
// Dutch 80s Neon Vice: Zaanse wooden houses (clapboard, white trim, pointed / bell gables, orange tiles) painted in Vice pastels
const VICE = [0x2f5a3c, 0x3e6b48, 0xc89a3a, 0xe6d8b8, 0x7a2a22, 0x6a4a2a, 0x7a8a4a, 0xd8962a, 0x4a5a64, 0xd8a830]; // Zaans groen, ochre, cream, ox-blood, cumin, cardamom, saffron, slate (was Vice pastels)
const NEON = [0xe8862c, 0xf2c14e, 0xffe14a, 0x8fbf4a];
const clapTex = clapTexture(1, 3); // painted boards with wood grain, butt joints and chipped edges (js/richtex.js)

const clapMat = (c) => new THREE.MeshStandardMaterial({ map: clapTex, bumpMap: clapTex, bumpScale: 2.2, color: c, roughness: 0.72 });
const roofMat = pbr('roof_tiles.jpg', 2, 2, 0xf08048, 0.8, 1.0);
const glassTex = canvasTex(64, 96, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#ffd8f0'); gr.addColorStop(0.45, '#8ab8e4'); gr.addColorStop(1, '#3a4a90');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.moveTo(8, h); g.lineTo(26, h); g.lineTo(58, 0); g.lineTo(40, 0); g.fill();
  g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.moveTo(30, h); g.lineTo(36, h); g.lineTo(64, 10); g.lineTo(64, 0); g.fill();
});
const winMat = new THREE.MeshStandardMaterial({ map: glassTex, roughness: 0.05, metalness: 0.55, envMapIntensity: 1.4 });
const frameMat = lam({ color: 0xf6f4ee });
const neonMat = (c) => new THREE.MeshBasicMaterial({ color: c });
// soft additive glow strip that sits behind a neon tube (the Neon Vice glow without post-processing)
const glowTex = canvasTex(16, 64, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
const glowMat = (c, o = 0.55) => { const m = new THREE.MeshBasicMaterial({ color: c, map: glowTex, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false }); m.userData.baseOp = o; return m; };
function neonTube(g, x0, y0, x1, y1, z, c, t = 0.07) {
  const L = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0);
  const core = box(L + t, t, t, neonMat(c), (x0 + x1) / 2, (y0 + y1) / 2, z, g, false); core.rotation.z = a;
  const gl = new THREE.Mesh(new THREE.PlaneGeometry(L + 0.5, 0.55), glowMat(c)); gl.position.set((x0 + x1) / 2, (y0 + y1) / 2, z - 0.02); gl.rotation.z = a; gl.userData.glow = true; g.add(gl);
}
function neonRect(g, x, y, w, h, z, c) { neonTube(g, x - w / 2, y - h / 2, x + w / 2, y - h / 2, z, c); neonTube(g, x + w / 2, y - h / 2, x + w / 2, y + h / 2, z, c); neonTube(g, x + w / 2, y + h / 2, x - w / 2, y + h / 2, z, c); neonTube(g, x - w / 2, y + h / 2, x - w / 2, y - h / 2, z, c); }
// vertical neon blade sign sticking out of the facade
const BLADES = ['SNACK', 'VIDEO', 'DISCO', 'FRITES', 'HOTEL', 'KAAS', 'BIER', 'ARCADE', 'BINGO', 'GRILL'];
function bladeSign(g, x, y, z, word, c) {
  const hex = '#' + c.toString(16).padStart(6, '0');
  const t = canvasTex(96, 64 * word.length + 32, (q, w, h) => { q.fillStyle = '#3a2414'; q.fillRect(0, 0, w, h); q.strokeStyle = hex; q.lineWidth = 7; q.strokeRect(6, 6, w - 12, h - 12); q.strokeStyle = '#efe4c8'; q.lineWidth = 2; q.strokeRect(13, 13, w - 26, h - 26); q.font = '900 54px Georgia, serif'; q.textAlign = 'center'; q.fillStyle = '#efe4c8'; [...word].forEach((ch, i) => q.fillText(ch, w / 2, 70 + i * 64)); });
  const H = 0.42 * word.length + 0.25;
  const p = new THREE.Mesh(new THREE.PlaneGeometry(0.7, H), lam({ map: t, side: THREE.DoubleSide })); p.position.set(x, y, z + 0.55); p.rotation.y = Math.PI / 2; g.add(p);
  box(0.06, 0.06, 0.6, mat.dark, x, y + H / 2 - 0.1, z + 0.3, g, false); box(0.06, 0.06, 0.6, mat.dark, x, y - H / 2 + 0.1, z + 0.3, g, false);
  // (an enamel uithangbord now: painted, no neon glow)
}
// posters and graffiti (generated once, reused)
const POSTERS = [
  ['DISCO', 'KAASBAL', '12 MAART · 21:00', '#e8a33d', '#1e120a'], ['HOLLANDSE', 'HITS 86', 'MET DE ZINGENDE KAASBOER', '#ffd23a', '#2a1a5a'],
  ['GEZOCHT', 'JAN v. KAAS', 'BELONING: 500 WILDERS', '#1a1a1a', '#f2e6c8'], ['KOOP NU', 'KAASDOWS XL', 'DE TOEKOMST IS NU', '#a9c46a', '#0a1a3a'],
  ['CIRCUS', 'FRIKANDEL', 'KINDEREN HALF GELD', '#ff7a1a', '#fff2d8'], ['SPECERIJEN', 'EDDY & ZN', 'SINDS 1987', '#ffd36b', '#6b1410'],
].map(([a, b, c, fg, bg]) => canvasTex(128, 180, (g, w, h) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.fillRect(6, 6, w - 12, 6); g.fillRect(6, h - 12, w - 12, 6);
  g.textAlign = 'center'; g.font = '900 20px Arial Black, Arial'; g.fillText(a, w / 2, 44); g.font = '900 24px Arial Black, Arial'; let fs = 24; while (g.measureText(b).width > 118) { fs -= 2; g.font = `900 ${fs}px Arial Black, Arial`; } g.fillText(b, w / 2, 84);
  g.beginPath(); g.arc(w / 2, 122, 18, 0, 7); g.fill(); g.font = '700 10px Arial'; g.fillText(c, w / 2, 166);
}));
const TAGS = ['KAAS!', 'EDDY', 'NOSH', 'LAMPAS', 'D00D', 'WOEST', 'ZAAN', 'FRIET'];
const GRAFFITI = TAGS.map((word, i) => canvasTex(256, 96, (g, w, h) => {
  const cols = [['#e8a33d', '#a9c46a'], ['#ffd23a', '#8fbf4a'], ['#a9c46a', '#ff7a1a'], ['#7aff6a', '#e8a33d']][i % 4];
  g.translate(w / 2, h / 2); g.rotate(-0.08 + (i % 3) * 0.06); g.font = '900 64px Arial Black, Impact, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineJoin = 'round'; g.lineWidth = 14; g.strokeStyle = '#111'; g.strokeText(word, 0, 0); g.fillStyle = cols[0]; g.fillText(word, 0, 0);
  g.lineWidth = 3; g.strokeStyle = cols[1]; g.strokeText(word, 0, 0);
  g.fillStyle = cols[0]; for (let k = 0; k < 6; k++) g.fillRect(-90 + k * 34, 20, 4, 10 + (k * 7) % 22);
}));
function poster(g, x, y, z, k, rot = 0) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.88), lam({ map: POSTERS[k % POSTERS.length], transparent: true })); p.position.set(x, y, z); p.rotation.z = rot; g.add(p); return p; }
// (2026-12-06, Tristan: "graffiti about the free Palestine and other Dutch leftist slogans throughout the neighbourhood") what is
// sprayed on De Zandwijk's walls: one or two lines in spray paint, a wobble in the hand, drips under the letters. Made on first use.
const SLOGANS = [['FREE', 'PALESTINE'], ['WONEN IS', 'EEN RECHT'], ['GEEN MENS', 'IS ILLEGAAL'], ['FREE GAZA'], ['HUIZEN VOOR MENSEN', 'NIET VOOR WINST'], ['STOP DE', 'HUURVERHOGING'], ['EAT THE RICH'], ['REFUGEES', 'WELCOME'],
  ['KLIMAAT-', 'RECHTVAARDIGHEID NU'], ['KRAKEN', 'GAAT DOOR'], ['WEG MET DE', 'HUISJESMELKERS'], ['SOLIDARITEIT'], ['FREE PALESTINE'], ['MEER BUURT', 'MINDER BV']];
const sloganPaint = (g, lines, k, w, h, bright) => { const col = (bright ? ['#ffffff', '#ff4a4a', '#f4f2ec', '#7adf8a', '#ffd23a', '#ffffff'] : ['#e4002b', '#111111', '#009639', '#f4f2ec', '#111111', '#e4002b'])[k % 6]; g.save(); g.translate(w / 2, h / 2); g.rotate(-0.05 + (k % 4) * 0.03); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineCap = 'round';
  const lh = h * 0.8 / lines.length; lines.forEach((t, i) => { let fs = lh * 0.92; g.font = `900 ${fs}px "Arial Narrow", Impact, "Arial Black", sans-serif`; while (g.measureText(t).width > w * 0.9 && fs > 8) { fs -= 2; g.font = `900 ${fs}px "Arial Narrow", Impact, "Arial Black", sans-serif`; }
    const y = (i - (lines.length - 1) / 2) * lh; if (bright) { g.lineWidth = fs * 0.14; g.strokeStyle = 'rgba(10,10,10,.85)'; g.strokeText(t, 0, y); } g.shadowColor = col; g.shadowBlur = fs * 0.08; g.fillStyle = col; g.fillText(t, 0, y); g.shadowBlur = 0; g.lineWidth = Math.max(1.5, fs * 0.035); g.strokeStyle = col; g.strokeText(t, 0, y);
    const tw = g.measureText(t).width; for (let q = 0; q < 5; q++) { const dx = -tw / 2 + tw * ((q * 37 + k * 13 + i * 7) % 100) / 100; g.fillRect(dx, y + fs * 0.3, Math.max(1.5, fs * 0.03), fs * (0.15 + ((q * 5 + k) % 7) * 0.06)); } }); g.restore(); };
const sloganTexs = [];
function slogan(g, x, y, z, k, wdt = 2.2) { const i = k % SLOGANS.length, t = sloganTexs[i] || (sloganTexs[i] = canvasTex(512, 192, (c, w, h) => sloganPaint(c, SLOGANS[i], i, w, h, true))); // (bright paint with a dark edge: it has to read on dark brick)
  const p = new THREE.Mesh(new THREE.PlaneGeometry(wdt, wdt * 0.375), lam({ map: t, transparent: true, depthWrite: false })); p.position.set(x, y, z); g.add(p); return p; }
function graffiti(g, x, y, z, k, wdt = 1.6) { const p = new THREE.Mesh(new THREE.PlaneGeometry(wdt, wdt * 0.375), lam({ map: GRAFFITI[k % GRAFFITI.length], transparent: true, depthWrite: false })); p.position.set(x, y, z); g.add(p); return p; }
const fadeables = [];
// a thin bar from (x0,y0) to (x1,y1) on the facade plane
function edge(g, x0, y0, x1, y1, z, m, t = 0.16) { const b = box(Math.hypot(x1 - x0, y1 - y0) + t * 0.6, t, 0.1, m, (x0 + x1) / 2, (y0 + y1) / 2, z, g, false); b.rotation.z = Math.atan2(y1 - y0, x1 - x0); return b; }
await bootStep(20, 'Building the canal houses…');
// ------------------------------------------------------------------ old Dutch canal houses (2026-11-26)
// Every house on the street is its own building: brick in ten tones (red, brown, yellow IJsselsteen, black-tarred, plastered),
// one of five gables (trapgevel, klokgevel, halsgevel, tuitgevel, lijstgevel) with a sandstone outline, a hoist beam and a loft
// hatch or oeil-de-boeuf, tall small-paned sash windows with stone lintels, some lit, some with shutters, a painted door with a
// fanlight. A business gets a projecting glass winkelpui in its own colours with its own window display (SHOPLOOK).
const OLD_WALLS = [
  pbr('brick_red.jpg', 2, 3, 0xc07a5c), pbr('brick_red2.jpg', 2, 3, 0x9a6a5c), pbr('brick_red.jpg', 2, 3, 0x7a4a3c), pbr('brick_cream2.jpg', 2, 3, 0xd8c090), pbr('brick_red2.jpg', 2, 3, 0x6a5850),
  pbr('plaster2.jpg', 2, 3, 0x34302e, 0.9, 0.4), pbr('brick_red.jpg', 2, 3, 0xa85a44), pbr('plaster2.jpg', 2, 3, 0xe6dcc8, 0.95, 0.4), pbr('brick_cream2.jpg', 2, 3, 0xb8a890), pbr('brick_red2.jpg', 2, 3, 0xb87060),
];
// (2026-12-24) the Curaçao colours of the Handelskade, for the pakhuizen in De Duistere Dokken (js/cultuur.js): plaster in yellow, pink, turquoise, mint, coral and sky blue
const PASTEL_WALLS = [0xf2c84a, 0xe89ab0, 0x4ab8b8, 0x9ad09a, 0xf0906a, 0x8ab8e8].map((c) => pbr('plaster2.jpg', 2, 3, c, 0.95, 0.4));
import { haagHouse, HOF, wallKit, plateOn } from './haags.js'; // (2026-12-31) Den Kaas in the building style of Den Haag
const HAAG_WALLS = [0xf4efe2, 0xe8dfc8, 0xf6f3ea].map((c) => pbr('plaster2.jpg', 2, 3, c, 0.95, 0.3)); // Den Kaas: white and cream plaster under a cornice
const HAAG_M = { roof: lam({ color: 0x565e6e }), white: HAAG_WALLS, red: [pbr('brick_red.jpg', 3, 4, 0xb0604a), pbr('brick_red2.jpg', 3, 4, 0xa8705c)], pale: pbr('brick_cream2.jpg', 3, 4, 0xe4d6b4), sand: pbr('plaster2.jpg', 2, 3, 0xd8c8a4, 0.95, 0.4) };
for (const m of [...OLD_WALLS, ...PASTEL_WALLS, ...HAAG_M.red, HAAG_M.pale]) macro(m, 0.12, 0.35, 0.28); // 2026-12-06: each house wears its brick a little differently (world-space tint) and the foot of the wall is splashed dark
const stoneMat = lam({ color: 0xe6dcc6 }), roofDark = pbr('roof_tiles.jpg', 2, 2, 0x55555e, 0.8, 1.0);
const oldGlassTex = canvasTex(64, 96, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#9ab8cc'); gr.addColorStop(0.4, '#4a6a8a'); gr.addColorStop(1, '#1c2a3a');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.moveTo(6, h); g.lineTo(22, h); g.lineTo(56, 0); g.lineTo(40, 0); g.fill();
  g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.moveTo(30, h); g.lineTo(36, h); g.lineTo(64, 14); g.lineTo(64, 4); g.fill();
});
const oldGlass = new THREE.MeshStandardMaterial({ map: oldGlassTex, roughness: 0.06, metalness: 0.5, envMapIntensity: 1.5 });
const oldGlassLit = new THREE.MeshStandardMaterial({ map: oldGlassTex, roughness: 0.1, metalness: 0.3, envMapIntensity: 1.2, emissive: 0xffc878, emissiveIntensity: 0.55 });
const shopGlass = new THREE.MeshStandardMaterial({ color: 0x7fb0c8, roughness: 0.05, metalness: 0.2, envMapIntensity: 0.6, transparent: true, opacity: 0.26, depthWrite: false }); shopGlass.userData.baseOp = 0.26;
const shopLit = lam({ color: 0x8a7858, emissive: 0xffc880, emissiveIntensity: 0.16 });
const OLD_DOORS = [0x1f3a2c, 0x5a1a1a, 0x1a2a4a, 0x16181a, 0x2a4a3a, 0x6a4a1a, 0x7a1a14, 0x23374a];
const OLD_GABLES = ['step', 'bell', 'neck', 'spout', 'crest', 'cornice', 'neck', 'bell']; // (crest: a lijstgevel with a kuif, a raised attic over the cornice)
// (2026-12-06 revamp) the quarters build in their own period: De Peperpijp 19th-century revival (lijstgevels, speklagen, brick
// arches, T-vensters), De Duistere Dokken pakhuizen (tuitgevels, a column of loading doors, shutters on every window)
const STYLE_GABLES = { haags: ['cornice', 'crest', 'cornice', 'cornice', 'bell'], pijp: ['cornice', 'crest', 'step', 'cornice', 'neck'], pakhuis: ['spout', 'spout', 'cornice', 'spout', 'step'] };
const OLD_LEAN = [0, 0.014, 0.022, 0.006, 0, 0.018, 0.01]; // Amsterdam houses lean out over the street (op vlucht), each its own amount
const archGeos = {}, triGeos = {}, finGeo = new THREE.IcosahedronGeometry(1, 0); // (finials and knobs: 20 triangles, not a 140-triangle ball)
const archGeo = (r) => archGeos[r.toFixed(2)] || (archGeos[r.toFixed(2)] = new THREE.TorusGeometry(r, 0.1, 3, 10, Math.PI));
// one side of a zandloper luik: a white triangle from the edge to the middle (the red or green hourglass is what is left)
const triGeo = (sw, sh) => { const k = sw.toFixed(2) + sh.toFixed(2); if (triGeos[k]) return triGeos[k]; const t = new THREE.Shape(); t.moveTo(-sw / 2 + 0.04, -sh / 2 + 0.05); t.lineTo(-sw / 2 + 0.04, sh / 2 - 0.05); t.lineTo(-0.03, 0); t.closePath(); return (triGeos[k] = new THREE.ShapeGeometry(t)); };
const ballGeo = new THREE.SphereGeometry(1, 10, 7), ringGeo = new THREE.TorusGeometry(1, 0.1, 6, 20), flatRing = new THREE.RingGeometry(0.88, 1.12, 12);
// what is in each shop window, and how its front is dressed. seg: the glass panes [{ x, wd }]; S: { w, SW, F, top, dx }
const SHOPLOOK = {
  bitterbal: { trim: 0x3a2412, door: 'r', awn: 'stripe', props(K, g, S, seg) { const x = seg[0].x; K.box(seg[0].wd, 0.07, 0.5, 0xd8d0c0, x, 1.05, S.F + 0.62); K.box(0.9, 0.6, 0.04, 0x1a1a1a, x, 2.0, S.F + 0.08); for (let i = 0; i < 5; i++) K.geo(ballGeo, 0xa8601e, x - 0.5 + i * 0.25, 1.16, S.F + 0.62, 0, 0, 0, 0.075, 0.075, 0.075); K.cyl(0.12, 0.1, 0.2, 0xf2c14e, x + 0.75, 1.19, S.F + 0.6, 10); } },
  habibi: { trim: 0x0c5a40, door: 'l', awn: 'solid', props(K, g, S, seg) { const x = seg[0].x; K.cyl(0.015, 0.015, 1.5, 0xd0d0d0, x, 1.5, S.F + 0.24, 6); K.cyl(0.14, 0.24, 0.95, 0xa8602a, x, 1.5, S.F + 0.24, 12); K.cyl(0.3, 0.3, 0.05, 0xb8b8b8, x, 0.98, S.F + 0.24, 14); K.box(0.5, 0.36, 0.03, 0xffd23a, x + 0.9, 2.0, S.F + 0.08); neonRect(g, x, 1.55, 0.9, 1.5, S.F + 0.1, 0xe8402a); } },
  kapsalon: { trim: 0xf4f2ea, door: 'r', props(K, g, S, seg) { const x = seg[0].x, px = -S.SW / 2 - 0.02; K.cyl(0.075, 0.075, 0.95, 0xf4f2ea, px, 1.7, S.F + 0.66, 12); for (let i = 0; i < 5; i++) K.cyl(0.08, 0.08, 0.09, i % 2 ? 0x1d2a8a : 0xc8102e, px, 1.34 + i * 0.18, S.F + 0.66, 12); K.geo(ballGeo, 0xd8b040, px, 2.24, S.F + 0.66, 0, 0, 0, 0.09, 0.09, 0.09); K.box(0.7, 0.9, 0.02, 0xbfd8e8, x, 1.7, S.F + 0.07); K.box(0.5, 0.5, 0.26, 0x8a1a1a, x, 0.85, S.F + 0.24); K.box(0.5, 0.6, 0.08, 0x8a1a1a, x, 1.3, S.F + 0.12); } },
  avond: { trim: 0x14204a, door: 'c', awn: 'stripe', props(K, g, S, seg) { const F_ = [0xf08a1c, 0xd8201a, 0x5f9a3c, 0xf2c14e]; for (const [i, sg] of seg.entries()) { K.box(0.75, 0.3, 0.5, 0x8a6a3a, sg.x, 0.2, S.F + 0.95, 0, 0.25); K.box(0.75, 0.3, 0.5, 0x7a5a30, sg.x, 0.42, S.F + 0.78, 0, 0.25); for (let q = 0; q < 8; q++) K.geo(ballGeo, F_[(q + i) % 4], sg.x - 0.27 + (q % 4) * 0.18, q < 4 ? 0.44 : 0.66, S.F + (q < 4 ? 1.0 : 0.82), 0, 0, 0, 0.085, 0.085, 0.085); } neonRect(g, seg[0].x, 1.9, 0.8, 0.4, S.F + 0.1, 0xe8202a); } },
  fiets: { trim: 0x1f6a44, door: 'l', props(K, g, S, seg) { const x = seg[0].x; for (const [dx, y] of [[-0.45, 1.75], [0.4, 1.55], [0.1, 0.95]]) { K.geo(ringGeo, 0x1c1c1c, x + dx, y, S.F + 0.22, 0, 0, 0, 0.32, 0.32, 0.32); K.cyl(0.03, 0.03, 0.05, 0x9aa0a4, x + dx, y, S.F + 0.22, 8, Math.PI / 2); } for (let i = 0; i < 3; i++) K.geo(ringGeo, 0x222222, S.SW / 2 - 0.5, 0.1 + i * 0.1, S.F + 0.95, Math.PI / 2, 0, 0, 0.3, 0.3, 0.3); K.cyl(0.03, 0.03, 0.7, 0xe8202a, S.SW / 2 - 1.0, 0.35, S.F + 0.9, 8); } },
  bakker: { trim: 0x8a4a12, riser: 0xf2e6c8, door: 'r', awn: 'stripe', props(K, g, S, seg) { const sg = seg[0]; for (const y of [0.98, 1.5]) { K.box(sg.wd - 0.2, 0.05, 0.32, 0xd8c8a0, sg.x, y, S.F + 0.22); const n = Math.max(3, Math.floor(sg.wd / 0.36)); for (let i = 0; i < n; i++) K.geo(ballGeo, [0xc8873a, 0xb8702a, 0xd89a4a][i % 3], sg.x - (n - 1) * 0.17 + i * 0.34, y + 0.11, S.F + 0.22, 0, 0, 0, y > 1 ? 0.1 : 0.15, 0.085, 0.1); } K.cyl(0.2, 0.2, 0.1, 0xe8c070, sg.x, 2.02, S.F + 0.22, 14); } },
  was: { trim: 0x2a8ad8, riser: 0xffffff, door: 'l', props(K, g, S, seg) { const sg = seg[0], n = Math.max(2, Math.floor(sg.wd / 0.7)); for (let i = 0; i < n; i++) { const x = sg.x - (n - 1) * 0.33 + i * 0.66; K.box(0.58, 0.8, 0.36, 0xf4f4f4, x, 0.92, S.F + 0.22); K.cyl(0.18, 0.18, 0.03, 0x2a3a50, x, 0.88, S.F + 0.41, 14, Math.PI / 2); K.box(0.4, 0.07, 0.02, 0x9ab0c0, x, 1.24, S.F + 0.41); } K.box(sg.wd - 0.3, 0.3, 0.03, 0x2a8ad8, sg.x, 2.0, S.F + 0.07); } },
  bloem: { trim: 0x2f8a3a, door: 'c', awn: 'solid', props(K, g, S, seg) { const T = [0xe8203a, 0xf2c14e, 0xff8fb8, 0xf08a1c, 0x9a5ad0, 0xffffff]; for (const [i, sg] of seg.entries()) for (let b = 0; b < 3; b++) { const x = sg.x - 0.45 + b * 0.45, z = S.F + 0.85 + (b % 2) * 0.22; K.cyl(0.15, 0.11, 0.32, 0x26282c, x, 0.16, z, 10); K.cyl(0.13, 0.13, 0.28, 0x2f8a3a, x, 0.42, z, 8); for (let q = 0; q < 5; q++) K.geo(ballGeo, T[(b + i * 3) % 6], x + Math.cos(q * 1.26) * 0.09, 0.6 + (q % 2) * 0.05, z + Math.sin(q * 1.26) * 0.09, 0, 0, 0, 0.055, 0.075, 0.055); } K.box(seg[0].wd - 0.2, 0.9, 0.03, 0x2a5a34, seg[0].x, 1.6, S.F + 0.07); } },
  kaas: { trim: 0x5a3208, riser: 0xf6c12a, door: 'r', props(K, g, S, seg) { const sg = seg[0], n = Math.max(2, Math.floor(sg.wd / 0.62)); K.box(sg.wd - 0.2, 0.06, 0.34, 0x8a5a2a, sg.x, 0.92, S.F + 0.22); for (let i = 0; i < n; i++) { const x = sg.x - (n - 1) * 0.3 + i * 0.6, k = 2 + (i % 3); for (let q = 0; q < k; q++) K.cyl(0.25, 0.25, 0.14, q === k - 1 && i % 2 ? 0xc8201a : [0xf2b81a, 0xe8a010, 0xf6c83a][q % 3], x, 1.03 + q * 0.15, S.F + 0.22, 16); } } },
  bel: { trim: 0x5a2ad8, door: 'r', props(K, g, S, seg) { const sg = seg[0]; for (const dx of [-0.45, 0.45]) { K.box(0.6, 1.0, 0.24, 0xffffff, sg.x + dx, 1.0, S.F + 0.2); for (let q = 0; q < 6; q++) K.box(0.09, 0.17, 0.03, [0x1a1a1a, 0xc8f04a, 0xe8202a, 0x2a8ad8, 0xf2c14e, 0x9a5ad0][q], sg.x + dx - 0.18 + (q % 3) * 0.18, 1.2 - Math.floor(q / 3) * 0.3, S.F + 0.34); } neonRect(g, sg.x, 2.0, 1.0, 0.36, S.F + 0.1, 0xc8f04a); } },
  reis: { trim: 0xff8a1c, door: 'l', awn: 'solid', props(K, g, S, seg) { const sg = seg[0]; K.cyl(0.05, 0.12, 0.5, 0x5a3a1a, sg.x - 0.4, 0.8, S.F + 0.24, 8); K.geo(ballGeo, 0x2a7ad8, sg.x - 0.4, 1.26, S.F + 0.24, 0, 0, 0, 0.24, 0.24, 0.24); K.geo(ringGeo, 0xd8b040, sg.x - 0.4, 1.26, S.F + 0.24, 0.4, 0, 0, 0.27, 0.27, 0.27); K.box(0.5, 0.7, 0.02, 0xffe14a, sg.x + 0.4, 1.6, S.F + 0.07); K.box(0.5, 0.3, 0.025, 0x5ac0ff, sg.x + 0.4, 1.4, S.F + 0.08); K.box(0.5, 0.7, 0.02, 0xff8fb8, sg.x + 1.0, 1.5, S.F + 0.07, 0, 0, 0.06); } },
  makelaar: { trim: 0x121212, riser: 0x121212, door: 'c', props(K, g, S, seg) { for (const sg of seg) { const n = Math.max(2, Math.floor(sg.wd / 0.4)); for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) { const x = sg.x - (n - 1) * 0.18 + i * 0.36, y = 0.95 + r * 0.5; K.box(0.28, 0.38, 0.02, 0xfdfbf4, x, y, S.F + 0.3); K.box(0.28, 0.16, 0.025, [0x8a5a4a, 0x5a7a9a, 0x7a8a5a, 0xb08a64][(r + i) % 4], x, y + 0.09, S.F + 0.31); } K.box(sg.wd - 0.1, 0.05, 0.05, 0xd8b040, sg.x, 2.38, S.F + 0.3); } } },
  // Cijfer & Co (js/henk.js): an office, not a shop. Venetian blinds behind the glass, gold lettering on it, a brass plate by the door
  henk: { trim: 0x13213d, riser: 0x2a2e34, door: 'r', props(K, g, S, seg) {
    for (const sg of seg) for (let i = 0; i < 9; i++) K.box(sg.wd - 0.08, 0.035, 0.03, 0xd8d2c0, sg.x, 0.66 + i * 0.16, S.F + 0.42);
    const ws = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(2.6, seg[0].wd - 0.2), 0.5), lam({ map: signTex([{ t: 'Administratie', size: 44 }, { t: 'Belastingadvies · Prognoses', size: 28 }], 'rgba(0,0,0,0)', '#e8c46a', 512, 100), transparent: true })); ws.position.set(seg[0].x, 1.72, S.F + 0.49); g.add(ws);
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.32), lam({ map: signTex([{ t: 'H. CIJFER', size: 34 }, { t: 'RA', size: 40 }, { t: 'bellen', size: 22 }], '#d8b040', '#2a1a10', 128, 170) })); pl.position.set(S.SW / 2 - 0.1, 1.45, S.F + 0.56); g.add(pl);
    K.box(1.2, 0.03, 0.6, 0x13213d, S.dx, 0.03, S.F + 0.85); } }, // and a navy doormat
};
function shopfront(g, K, w, F, mi, shopSign, col) {
  const b = bizBySign(shopSign), look = (b && SHOPLOOK[b.id]) || {}, hex = (c) => parseInt(c.slice(1), 16);
  const bg = b ? hex(b.ad.bg) : 0x1e120a, fg = b ? hex(b.ad.fg) : 0xe8862c, trim = look.trim ?? 0x1c1c1e, SW = w * 0.9, top = 2.55;
  const dx = look.door === 'c' ? 0 : (look.door === 'l' ? -1 : 1) * (SW / 2 - 0.72), S = { w, SW, F, top, dx };
  K.box(SW - 0.3, 0.5, 0.5, look.riser ?? bg, 0, 0.25, F + 0.25); // the tiled riser under the glass
  box(SW - 0.3, top - 0.5, 0.04, shopLit, 0, 0.5 + (top - 0.5) / 2, F + 0.03, g, false); // a lit shop behind it
  for (const sx of [-1, 1]) K.box(0.16, top, 0.54, trim, sx * (SW / 2 - 0.08), top / 2, F + 0.27); // pilasters
  K.box(SW, 0.1, 0.56, trim, 0, top + 0.05, F + 0.28);
  // the door: glass in a painted frame, a kick plate and a brass push bar
  for (const sx of [-1, 1]) K.box(0.07, top, 0.08, trim, dx + sx * 0.5, top / 2, F + 0.47);
  box(0.92, 2.05, 0.04, shopGlass, dx, 1.12, F + 0.46, g, false); K.box(0.92, 0.28, 0.05, trim, dx, 0.16, F + 0.46); K.box(0.06, 0.5, 0.05, 0xd8b040, dx + (dx > 0 ? -0.34 : 0.34), 1.15, F + 0.5);
  K.box(0.92, 0.3, 0.05, trim, dx, 2.38, F + 0.46);
  // the panes either side of the door
  const seg = [];
  for (const [x0, x1] of [[-SW / 2 + 0.16, dx - 0.54], [dx + 0.54, SW / 2 - 0.16]]) if (x1 - x0 > 0.55) {
    const wd = x1 - x0, x = (x0 + x1) / 2; seg.push({ x, wd });
    box(wd, top - 0.5, 0.04, shopGlass, x, 0.5 + (top - 0.5) / 2, F + 0.46, g, false);
    K.box(wd, 0.06, 0.07, trim, x, 0.52, F + 0.47); if (wd > 2.2) K.box(0.05, top - 0.5, 0.07, trim, x, 0.5 + (top - 0.5) / 2, F + 0.47);
    K.box(wd, 0.05, 0.07, trim, x, 2.12, F + 0.47); // a transom bar: small lights above, like the old pui
  }
  seg.sort((a, c) => c.wd - a.wd);
  // fascia in the shop's own colours, a cornice over it
  K.box(SW + 0.1, 0.74, 0.5, bg, 0, top + 0.47, F + 0.27);
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(SW - 0.1, 0.6), new THREE.MeshBasicMaterial({ map: signTex([{ t: shopSign, size: 46 }], b ? b.ad.bg : '#1e120a', b ? b.ad.fg : '#e8862c'), color: 0xd8d8d8 })); // unlit, so the shop's colours stay true in full sun
  sg.position.set(0, top + 0.5, F + 0.6); sg.rotation.x = -0.5; g.add(sg); // tilted up a little, the way painted fascia boards lean out, so it reads from the street camera
  K.box(SW + 0.3, 0.1, 0.64, look.trim === 0x121212 ? 0xd8b040 : 0xf0ece0, 0, top + 0.89, F + 0.3);
  if (look.awn) {
    const c1 = '#' + bg.toString(16).padStart(6, '0'), c2 = '#' + fg.toString(16).padStart(6, '0');
    const awnT = canvasTex(64, 64, (c) => { for (let i = 0; i < 8; i++) { c.fillStyle = look.awn === 'stripe' && i % 2 ? '#fbf6ea' : (look.awn === 'stripe' ? c2 === '#ffffff' ? c1 : c2 : c1); c.fillRect(i * 8, 0, 8, 64); } });
    const awn = box(SW, 0.06, 0.85, lam({ map: awnT }), 0, top - 0.16, F + 0.9, g); awn.rotation.x = 0.45; // short and steep, so the glass still shows from above
  }
  if (seg.length && look.props) look.props(K, g, S, seg);
  // crates, buckets, tyres and poles stand out on the pavement past the house's wall solid: give each window section its own
  // block so Eddy (and his bike) bump into them instead of riding through the fruit and into the glass (playtest 2026-12-06,
  // Eddy inside the Altijd Open front). The door stays clear: its "Naar binnen" spot is right in front of it.
  const out = b && PROPS_OUT[b.id];
  if (out && g.parent === scene) { g.updateMatrixWorld(true); const v = new THREE.Vector3();
    for (const sg of seg) { let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (const [lx, lz] of [[sg.x - sg.wd / 2, F], [sg.x + sg.wd / 2, F], [sg.x - sg.wd / 2, F + out], [sg.x + sg.wd / 2, F + out]]) { v.set(lx, 0, lz).applyMatrix4(g.matrixWorld); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); z0 = Math.min(z0, v.z); z1 = Math.max(z1, v.z); }
      solid(x0, x1, z0, z1).props = b.id; }
    // the kapsalon's barber pole hangs on the house corner, outside its window section: a small block of its own (review of #30)
    if (b.id === 'kapsalon') { const px = -S.SW / 2 - 0.02; let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (const [lx, lz] of [[px - 0.12, F], [px + 0.12, F], [px - 0.12, F + 0.8], [px + 0.12, F + 0.8]]) { v.set(lx, 0, lz).applyMatrix4(g.matrixWorld); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); z0 = Math.min(z0, v.z); z1 = Math.max(z1, v.z); }
      solid(x0, x1, z0, z1).props = b.id; } }
}
// a back-row filler house: silhouette only, and off the fade list unless opt.fade (the ends of a district, where the chase cam goes into them: playtest 2026-12-14 C2); off it, it drops its fade mark too (it read as a house that fades)
function simpleEnd(g, opt) { mergeStatic(g); if (opt.fade) g.traverse((c) => { if (c.isMesh) { c.material = c.material.clone(); c.material.transparent = true; } }); else { fadeables.splice(fadeables.lastIndexOf(g), 1); delete g.userData.fade; } return g; }
const PROPS_OUT = { avond: 1.22, fiets: 1.25, bloem: 1.25, bitterbal: 0.9, kapsalon: 0.75 }; // metres the props reach past the wall (see SHOPLOOK)
function oldHouse(x, z, w, d, h, facing, mi, shopSign, opt = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = facing; scene.add(g);
  g.userData.fade = 1; fadeables.push(g);
  const style = opt.old || 'gracht', GL = STYLE_GABLES[style] || OLD_GABLES, PAK = style === 'pakhuis', PIJP = style === 'pijp', LOWQ = IS_PHONE;
  const wi = PAK ? [1, 2, 4, 5, 8, 2][mi % 6] : (mi * 7 + 3) % OLD_WALLS.length, K0 = kit(), F = d / 2, PLR = style === 'haags' && mi % 5 !== 1 && mi % 5 !== 3, wall = PLR ? HAAG_WALLS[mi % HAAG_WALLS.length] : opt.pastel != null ? PASTEL_WALLS[opt.pastel % PASTEL_WALLS.length] : OLD_WALLS[wi], kind = GL[(mi * 3) % GL.length]; // (2026-12-24, js/cultuur.js) De Duistere Dokken: some pakhuizen painted Willemstad pastel
  let K = K0; const plate = (ww, hh, dd, m, px, py, pz) => plateOn(THREE, g, ww, hh, dd, m, px, py, pz);
  const dark = wi === 5 && opt.pastel == null && !PLR, door = PAK ? [0x1f3a2c, 0x5a1a1a, 0x2a2a2a][mi % 3] : OLD_DOORS[(mi * 5 + 1) % OLD_DOORS.length], STONE = 0xe6dcc6, CORN = kind === 'cornice' || kind === 'crest';
  if (style === 'haags') { // Den Kaas: the fronts of Den Haag (js/haags.js)
    haagHouse({ THREE, K, g, box, w, d, h, F, mi, shopSign, opt, low: LOWQ, shopfront: () => shopfront(g, K, w, F, mi, shopSign), M: { ...HAAG_M, frame: frameMat, glass: oldGlass, lit: oldGlassLit, ring: flatRing, ball: ballGeo } });
    { const km = K.build(); if (km) g.add(km); } if (opt.simple) return simpleEnd(g, opt);
    mergeStatic(g); g.traverse((c) => { if (c.isMesh) { c.material = c.material.clone(); c.material.transparent = true; } }); return g; }
  box(w, h, d, wall, 0, h / 2, 0, g);
  // the gable: its outline as a shape, the brick face, a sandstone band along the edge
  const gs = new THREE.Shape(), L = []; let apex, R;
  if (kind === 'step') { const n = w > 5.5 ? 4 : 3, sw = (w / 2 - 0.55) / n, sh = 0.62; apex = n * sh + 0.55; R = apex - 0.7; for (let i = 0; i < n; i++) L.push([-w / 2 + i * sw, i * sh], [-w / 2 + i * sw, (i + 1) * sh]); L.push([-0.55, n * sh], [-0.55, apex]); }
  else if (kind === 'spout') { apex = Math.min(w * 0.72, 4.0); R = apex - 0.6; L.push([-w / 2, 0], [-w / 2, 0.45], [-0.42, apex - 0.75], [-0.42, apex]); }
  else if (CORN) { apex = 0.55; R = 1.9; L.push([-w / 2, 0], [-w / 2, apex]); }
  if (L.length) { gs.moveTo(L[0][0], L[0][1]); for (const p of L.slice(1)) gs.lineTo(p[0], p[1]); for (const p of L.slice().reverse()) gs.lineTo(-p[0], p[1]); }
  else if (kind === 'bell') { apex = 3.0; R = 2.3; gs.moveTo(-w / 2, 0); gs.quadraticCurveTo(-w / 2, 1.2, -w / 4, 1.5); gs.lineTo(-w / 4, apex - 0.4); gs.quadraticCurveTo(0, apex + 0.3, w / 4, apex - 0.4); gs.lineTo(w / 4, 1.5); gs.quadraticCurveTo(w / 2, 1.2, w / 2, 0); }
  else { const nw = Math.min(1.2, w * 0.25); apex = 3.7; R = 2.2; gs.moveTo(-w / 2, 0); gs.lineTo(-w / 2, 0.3); gs.quadraticCurveTo(-nw - 0.2, 0.5, -nw, 1.5); gs.lineTo(-nw, apex - 0.75); gs.lineTo(-nw - 0.18, apex - 0.75); gs.lineTo(0, apex); gs.lineTo(nw + 0.18, apex - 0.75); gs.lineTo(nw, apex - 0.75); gs.lineTo(nw, 1.5); gs.quadraticCurveTo(nw + 0.2, 0.5, w / 2, 0.3); gs.lineTo(w / 2, 0); }
  const gg = new THREE.ExtrudeGeometry(gs, { depth: 0.4, bevelEnabled: false }), uv = gg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / w + 0.5, uv.getY(i) / h); // bricks the size of the wall's
  const gm = new THREE.Mesh(gg, wall); gm.position.set(0, h, F - 0.4); gm.castShadow = true; g.add(gm);
  const rs = new THREE.Shape(); rs.moveTo(-w / 2 - 0.25, -0.1); rs.lineTo(0, R); rs.lineTo(w / 2 + 0.25, -0.1);
  const rm = new THREE.Mesh(new THREE.ExtrudeGeometry(rs, { depth: d - 0.6, bevelEnabled: false }), mi % 3 === 0 ? roofDark : roofMat);
  rm.position.set(0, h, -F); rm.castShadow = true; g.add(rm);
  roofDetail(K, w, d, h, R, F, mi, !opt.simple);
  if (opt.simple) { { const km = K.build(); if (km) g.add(km); } return simpleEnd(g, opt); } // back-row filler: silhouette only
  K = wallKit(THREE, K0, F); // from here on what hangs on the front: without the faces nobody sees (js/haags.js)
  if (!opt.simple) { const P = gs.getPoints(5); for (let i = 0; i < P.length - 1; i++) if (P[i].y > 0.01 || P[i + 1].y > 0.01) edge(g, P[i].x, h + P[i].y, P[i + 1].x, h + P[i + 1].y, F + 0.02, stoneMat, 0.13); }
  box(w + 0.06, 0.14, 0.12, stoneMat, 0, h, F + 0.03, g, false); // a stone band where the gable starts
  // hoist beam with its hook, and under it a loft hatch (warehouse gables) or a round window
  if (kind === 'crest') { // lijstgevel with a kuif: the cornice rises in the middle into a carved attic with an oeil-de-boeuf and the hoist beam
    K.box(w + 0.34, 0.3, 0.55, 0xf0ece0, 0, h + apex + 0.05, F - 0.05); for (let i = 0; i < Math.floor(w / 0.6); i++) K.box(0.12, 0.2, 0.26, 0xf0ece0, -w / 2 + 0.36 + i * 0.6, h + apex - 0.2, F + 0.14);
    const cw = Math.min(2.4, w * 0.46), ks = new THREE.Shape(); ks.moveTo(-cw / 2, 0); ks.lineTo(-cw / 2, 0.9); ks.quadraticCurveTo(-cw / 2, 1.5, 0, 1.75); ks.quadraticCurveTo(cw / 2, 1.5, cw / 2, 0.9); ks.lineTo(cw / 2, 0); ks.closePath();
    K.geo(new THREE.ExtrudeGeometry(ks, { depth: 0.22, bevelEnabled: false, curveSegments: 6 }), 0xf0ece0, 0, h + apex + 0.18, F - 0.3);
    for (const sx of [-1, 1]) { K.geo(finGeo, 0xf0ece0, sx * (cw / 2 + 0.28), h + apex + 0.45, F - 0.2, 0, 0, 0, 0.3, 0.26, 0.12); K.geo(finGeo, 0xe6dcc6, sx * (w / 2 - 0.1), h + apex + 0.38, F - 0.05, 0, 0, 0, 0.13, 0.17, 0.13); }
    K.geo(ballGeo, 0x2a3a50, 0, h + apex + 0.95, F - 0.06, 0, 0, 0, 0.3, 0.38, 0.04); K.geo(ringGeo, 0xd8d0bc, 0, h + apex + 0.95, F - 0.05, 0, 0, 0, 0.34, 0.42, 0.5);
    K.box(0.11, 0.11, 0.85, 0x2a2420, 0, h + apex + 1.55, F + 0.25); K.box(0.03, 0.2, 0.03, 0x1a1a1a, 0, h + apex + 1.41, F + 0.62); K.geo(finGeo, 0xd8b040, 0, h + apex + 1.98, F - 0.2, 0, 0, 0, 0.1, 0.1, 0.1);
  } else if (kind === 'cornice') { // lijstgevel: a deep white cornice and a dormer that carries the beam
    K.box(w + 0.34, 0.3, 0.55, 0xf0ece0, 0, h + apex + 0.05, F - 0.05); for (let i = 0; i < Math.floor(w / 0.9); i++) K.box(0.14, 0.22, 0.3, 0xf0ece0, -w / 2 + 0.5 + i * 0.9, h + apex - 0.2, F + 0.12);
    K.box(1.3, 1.25, 0.7, 0xf0ece0, 0, h + apex + 0.8, F - 0.75); plate(0.8, 0.75, 0.05, oldGlass, 0, h + apex + 0.78, F - 0.38); K.box(0.05, 0.75, 0.07, 0xf0ece0, 0, h + apex + 0.78, F - 0.37);
    K.box(0.95, 0.09, 0.85, 0x55555e, -0.36, h + apex + 1.6, F - 0.72, 0, 0, 0.6); K.box(0.95, 0.09, 0.85, 0x55555e, 0.36, h + apex + 1.6, F - 0.72, 0, 0, -0.6);
    K.box(0.11, 0.11, 0.9, 0x2a2420, 0, h + apex + 1.52, F - 0.1); K.box(0.03, 0.2, 0.03, 0x1a1a1a, 0, h + apex + 1.38, F + 0.3);
  } else {
    const by = h + apex - (kind === 'neck' ? 1.0 : kind === 'bell' ? 0.62 : 0.5);
    K.box(0.12, 0.12, 0.95, 0x2a2420, 0, by, F + 0.42); K.box(0.03, 0.22, 0.03, 0x1a1a1a, 0, by - 0.16, F + 0.84); K.geo(ringGeo, 0x1a1a1a, 0, by - 0.32, F + 0.84, 0, 0, 0, 0.06, 0.06, 0.06);
    const ly = h + (kind === 'neck' ? 1.75 : kind === 'bell' ? 1.45 : apex * 0.42);
    if (kind === 'neck' || kind === 'bell') { const c = new THREE.Mesh(new THREE.CircleGeometry(0.36, 20), mi % 2 ? oldGlassLit : oldGlass); c.position.set(0, ly, F + 0.03); g.add(c); K.geo(ringGeo, STONE, 0, ly, F + 0.04, 0, 0, 0, 0.4, 0.4, 0.4); K.box(0.05, 0.72, 0.03, STONE, 0, ly, F + 0.05); K.box(0.72, 0.05, 0.03, STONE, 0, ly, F + 0.05); }
    else { K.box(0.78, 1.06, 0.05, STONE, 0, ly, F + 0.03); K.box(0.62, 0.92, 0.05, door, 0, ly, F + 0.05); for (const sx of [-1, 1]) K.box(0.3, 0.92, 0.04, mi % 2 ? 0x8a1a14 : 0x1f3a2c, sx * 0.56, ly, F + 0.05); K.box(0.2, 0.2, 0.05, STONE, 0, ly + 0.72, F + 0.04, 0, 0, 0.785); }
    if (kind === 'neck') for (const sx of [-1, 1]) { K.geo(ballGeo, STONE, sx * (Math.min(1.2, w * 0.25) + 0.42), h + 0.72, F - 0.1, 0, 0, 0, 0.3, 0.42, 0.12); K.box(0.2, 0.34, 0.2, STONE, sx * (w / 2 - 0.16), h + 0.5, F - 0.1); } // the claw pieces and corner vases
    if (kind === 'step') { K.box(0.22, 0.4, 0.22, STONE, 0, h + apex + 0.2, F - 0.2); K.geo(finGeo, STONE, 0, h + apex + 0.52, F - 0.2, 0, 0, 0, 0.14, 0.14, 0.14); // a stone ball on the top step, and little ones on the shoulders
      if (!LOWQ) { const n = w > 5.5 ? 4 : 3, sw = (w / 2 - 0.55) / n; for (let i = 1; i < n; i++) for (const sx of [-1, 1]) K.geo(finGeo, STONE, sx * (w / 2 - i * sw - 0.02), h + i * 0.62 + 0.1, F - 0.2, 0, 0, 0, 0.09, 0.1, 0.09); } }
    if (kind === 'neck' || kind === 'bell') { K.box(0.5, 0.12, 0.3, STONE, 0, h + apex - (kind === 'bell' ? 0.12 : 0.02), F - 0.15); K.geo(finGeo, STONE, 0, h + apex + 0.12, F - 0.15, 0, 0, 0, 0.12, 0.16, 0.12); } // the crowning piece
  }
  if (mi % 4 === 1) { K.box(0.56, 0.42, 0.05, STONE, w / 2 - 0.75, h - 0.5, F + 0.03); K.box(0.44, 0.3, 0.05, [0x2a5a8a, 0xc8201a, 0x1f6a44][mi % 3], w / 2 - 0.75, h - 0.5, F + 0.045); } // a gevelsteen
  // tall small-paned windows, smaller towards the top; stone lintel with a keystone, a sill, sometimes shutters or geraniums
  // (2026-12-06) real schuiframen: an upper and a lower sash with a meeting rail, glazed 6-over-6, 2-over-2, or a T-venster with a row of
  // little lights over it; a stone lintel with a keystone, or a brick segmental arch (the 19th-century houses)
  const SASH = PAK ? 0 : PIJP ? [1, 2, 1][mi % 3] : [0, 1, 2, 0, 0][mi % 5], ARCH = PIJP || (!PAK && mi % 3 === 1);
  const pane = (wx, y, ww, hg, lit) => {
    plate(ww + 0.18, hg + 0.18, 0.06, frameMat, wx, y, F + 0.02); plate(ww, hg, 0.07, lit ? oldGlassLit : oldGlass, wx, y, F + 0.04);
    const bar = (bx, by, bw, bh, dz = 0.05) => plate(bw, bh, 0.09, frameMat, bx, by, F + dz);
    if (SASH === 2) { const ty = y + hg * 0.27; bar(wx, ty, ww, 0.07, 0.06); bar(wx, y - hg * 0.11, 0.045, hg * 0.76); if (!LOWQ) for (const k of [-1, 1]) bar(wx + k * ww / 6, y + hg * 0.38, 0.035, hg * 0.22); }
    else { bar(wx, y, ww, 0.075, 0.07); // the meeting rail
      if (SASH === 1) bar(wx, y, 0.045, hg); else { for (const k of [-1, 1]) bar(wx + k * ww / 6, y, 0.04, hg); if (!LOWQ) for (const k of [-1, 1]) bar(wx, y + k * hg / 4, ww, 0.04); } }
    if (ARCH) { K.geo(archGeo(ww * 0.6), dark ? 0xf4f0e6 : 0x6e3426, wx, y + hg / 2 + 0.05, F + 0.05, 0, 0, 0, 1, 0.45, 1); K.box(0.16, 0.26, 0.12, STONE, wx, y + hg / 2 + 0.27, F + 0.07); }
    else { K.box(ww + 0.3, 0.16, 0.1, dark ? 0xf4f0e6 : STONE, wx, y + hg / 2 + 0.17, F + 0.06); K.box(0.16, 0.25, 0.12, dark ? 0xf4f0e6 : STONE, wx, y + hg / 2 + 0.19, F + 0.07); }
    K.box(ww + 0.3, 0.08, 0.2, STONE, wx, y - hg / 2 - 0.13, F + 0.1);
  };
  // luiken: shutters folded open beside a window, painted in the old zandloper pattern
  const LUIK = PAK ? 1 : (mi % 5 === 2 || mi % 7 === 4) ? 1 : 0, LC = [0x8a1a14, 0x1f3a2c, 0x5a1a1a][mi % 3];
  const luiken = (wx, y, ww, hg) => { const sw = ww * 0.46, ox = ww * 0.73 + 0.1, tg = triGeo(sw, hg);
    for (const sx of [-1, 1]) { const cx = wx + sx * ox; K.box(sw, hg, 0.05, LC, cx, y, F + 0.05); K.geo(tg, 0xf2ede2, cx, y, F + 0.078); K.geo(tg, 0xf2ede2, cx, y, F + 0.078, 0, 0, Math.PI); K.box(0.06, 0.03, 0.06, 0x1a1a1a, cx - sx * sw * 0.5, y + hg * 0.3, F + 0.06); } };
  // a grid, not a scatter (Tristan 2026-11-29: "the window layouts are intersecting ... buildings should have aligning and
  // logical window placement"): every storey has the same columns, the door sits in one of them on the ground floor, each upper
  // storey starts above the one below (sill 0.6 m over its floor), and no window runs into the stone band under the gable
  const nW = w >= 6.2 || (PAK && w >= 5) ? 3 : 2, ww = Math.min(1.1, (w / nW) * 0.5), cols = nW === 3 ? [-w * 0.3, 0, w * 0.3] : [-w * 0.23, w * 0.23];
  const ground = shopSign ? 3.6 : 3.2, ST = 2.8, HG = [1.85, 1.7, 1.5, 1.3];
  let floors = 0; while (floors < 6 && ground + floors * ST + 0.6 + HG[Math.min(floors, 3)] + 0.4 <= h - 0.1) floors++;
  for (let f = 0; f < floors; f++) {
    const hg = HG[Math.min(f, 3)], y = ground + f * ST + 0.6 + hg / 2;
    for (let k = 0; k < nW; k++) {
      const wx = cols[k];
      if (PAK && nW === 3 && k === 1) { // the pakhuis's column of loading doors under the hoist beam: a stone frame, two plank doors, iron hinges
        K.box(ww + 0.3, hg + 0.3, 0.05, STONE, wx, y, F + 0.03); for (const sx of [-1, 1]) { K.box(ww / 2 - 0.03, hg, 0.07, door, wx + sx * ww / 4, y, F + 0.06); for (const hy of [-0.3, 0.3]) K.box(ww * 0.36, 0.05, 0.03, 0x1a1a1a, wx + sx * ww * 0.3, y + hg * hy, F + 0.1); }
        K.box(ww + 0.4, 0.14, 0.12, STONE, wx, y + hg / 2 + 0.2, F + 0.07); continue; }
      pane(wx, y, ww, hg, (mi * 5 + f * 3 + k * 7) % 4 === 0);
      if (LUIK && (PAK ? nW === 3 || nW === 2 && f % 2 === 0 : f === 0 && nW === 2)) luiken(wx, y, ww, hg);
      if (f === 0 && (mi + k) % 3 === 0 && !shopSign) { K.box(ww + 0.1, 0.22, 0.24, 0x6a4a2a, wx, y - hg / 2 - 0.02, F + 0.22); for (let q = 0; q < 5; q++) K.geo(blobGeo(1 + (q % 4), 0), [0xc8402e, 0xf2c14e, 0xe8862c, 0x5f8a3c, 0xc8402e][(q + mi) % 5], wx - 0.4 + q * 0.2, y - hg / 2 + 0.17, F + 0.24, q, q * 2, 0, 0.15, 0.13, 0.15); } // geraniums
    }
  }
  if (PIJP || mi % 6 === 3) for (let f = 0; f <= floors; f++) { const y0 = ground + f * ST; K.box(w - 0.02, 0.13, 0.04, dark ? 0xf4f0e6 : STONE, 0, y0 + 0.5, F + 0.025); if (f < floors) K.box(w - 0.02, 0.1, 0.04, dark ? 0xf4f0e6 : STONE, 0, y0 + 0.6 + HG[Math.min(f, 3)] + 0.42, F + 0.025); } // speklagen: bands of stone through the brick
  if (shopSign) shopfront(g, K0, w, F, mi, shopSign);
  else if (!opt.noDoor) { // a painted door with a fanlight up two bluestone steps, and the tall windows of the voorkamer
    const dx = cols[nW - 1]; // the door stands under the right-hand column of windows
    plate(1.12, 2.95, 0.08, frameMat, dx, 1.48, F + 0.02); K.box(0.92, 2.12, 0.1, door, dx, 1.08, F + 0.04);
    for (const [py, ph] of [[1.6, 0.8], [0.62, 0.8]]) K.box(0.62, ph, 0.03, ((door >> 1) & 0x7f7f7f), dx, py, F + 0.1);
    plate(0.92, 0.6, 0.07, oldGlassLit, dx, 2.52, F + 0.04); plate(0.04, 0.6, 0.09, frameMat, dx, 2.52, F + 0.05);
    K.geo(ballGeo, 0xd8b040, dx - 0.32, 1.12, F + 0.12, 0, 0, 0, 0.045, 0.045, 0.045);
    K.box(0.14, 0.26, 0.14, 0x16181a, dx + 0.78, 2.3, F + 0.14); K.box(0.1, 0.16, 0.1, 0xffd9a0, dx + 0.78, 2.3, F + 0.16); // the lantern by the door
    for (const sx of [-1, 1]) K.box(0.13, 2.95, 0.09, 0xf0ece0, dx + sx * 0.62, 1.48, F + 0.06); K.box(1.5, 0.16, 0.22, 0xf0ece0, dx, 3.03, F + 0.12); K.box(1.36, 0.08, 0.16, 0xf0ece0, dx, 3.15, F + 0.1); // the door case: pilasters and a deurlijst
    if (!LOWQ) { for (const sx of [-1, 1]) plate(0.03, 0.6, 0.09, frameMat, dx + sx * 0.23, 2.52, F + 0.05);
      for (const sx of [-1, 1]) { const rx = dx + sx * 0.74; for (const rz of [0.12, 0.62]) K.box(0.04, 0.9, 0.04, 0x16181a, rx, 0.77, F + rz); K.box(0.045, 0.045, 0.56, 0x16181a, rx, 1.2, F + 0.37); K.geo(finGeo, 0x16181a, rx, 1.25, F + 0.64, 0, 0, 0, 0.05, 0.05, 0.05); } // the stoephek
      if (nW > 1) { const sx0 = cols[0]; K.box(ww, 0.3, 0.03, 0x1a2228, sx0, 0.22, F + 0.075); for (let q = 0; q < 5; q++) K.box(0.025, 0.32, 0.03, 0x0e0e10, sx0 - ww / 2 + 0.1 + q * (ww - 0.2) / 4, 0.22, F + 0.09); } } // a souterrain window with bars
    for (let k = 0; k < nW - 1; k++) pane(cols[k], 1.7, ww, 1.9, (mi + k) % 3 === 0); // the voorkamer: 0.75 to 2.65, under the lintel band at 3.2
    if (mi % 6 === 1 && style !== 'haags') graffiti(g, cols[0], 0.42, F + 0.03, mi, 1.5);
  }
  // bluestone plinth, the steps, wall anchors, a zinc downpipe
  K.box(w - 0.04, 0.42, 0.06, 0x5c6064, 0, 0.21, F + 0.045);
  if (!shopSign && !opt.noDoor) { K.box(1.4, 0.16, 0.62, 0x6a6e72, cols[nW - 1], 0.08, F + 0.33); K.box(1.2, 0.16, 0.34, 0x74787c, cols[nW - 1], 0.24, F + 0.19); }
  for (let f = 0; f < floors; f++) for (const sx of [-1, 1]) { const ax = sx * (w / 2 - 0.3), ay = ground + f * ST - 0.15; /* wall anchors at each floor */ K.box(0.06, 0.5, 0.04, 0x1e1e20, ax, ay, F + 0.04); K.box(0.2, 0.05, 0.04, 0x1e1e20, ax, ay + 0.2, F + 0.04); }
  if (mi % 2 === 0) { const px = (mi % 4 ? 1 : -1) * (w / 2 - 0.12); K.cyl(0.055, 0.055, h - 0.2, 0x9aa0a4, px, (h - 0.2) / 2, F + 0.1, 8); K.cyl(0.07, 0.07, 0.12, 0x8a9094, px, 0.06, F + 0.1, 8); }
  { const km = K.build(); if (km) g.add(km); }
  mergeStatic(g);
  g.traverse((c) => { if (c.isMesh) { c.material = c.material.clone(); c.material.transparent = true; } });
  g.rotation.order = 'YXZ'; g.rotation.x = OLD_LEAN[(mi * 5 + 2) % OLD_LEAN.length] * (PAK ? 0.4 : 1); // leaning out over the street, the way they do
  return g;
}
function house(x, z, w, d, h, facing, mi, shopSign, opt = {}) {
  if (!opt.simple && !opt.y && (z === -11 || z === SROW)) { streetHouses.push({ x, z, w, d }); if (shopSign) { const b = bizBySign(shopSign); if (b) placeBiz(b.id, x, w); } }
  if ((opt.color == null || opt.old) && !opt.y && !opt.flat) return oldHouse(x, z, w, d, h, facing, mi, shopSign, opt); // (2026-12-06: and the brick quarters, De Peperpijp and De Duistere Dokken) // the Zaanse wooden look stays for Hotel Kaasland and the clock house
  const g = new THREE.Group(); g.position.set(x, opt.y || 0, z); g.rotation.y = facing; scene.add(g);
  g.userData.fade = 1; fadeables.push(g);
  const FL = !!opt.flat, K = FL ? flatKit() : kit(), // small detail (chimney, gutters, plinth, flower boxes...) baked into one mesh at the end; a flat's kit paints with the flat atlas
    blk = FL ? Math.abs(Math.floor((x + z * 3) / 37)) : 0; // (2026-12-06) De Zandwijk: a stretch of a worn galerijflat, one block colour every ~37 m
  if (FL) h = opt.simple ? h : 12.1;
  const col = opt.color ?? VICE[mi % VICE.length], wall = FL ? brickMats[[3, 5, 1, 2][blk % 4]] : opt.brick ? brickMats[mi % brickMats.length] : clapMat(col);
  const kind = opt.gable ?? ['point', 'bell', 'point', 'step', 'point', 'bell'][mi % 6];
  const F = d / 2;
  const shoarma = shoarmaOf(shopSign); // De Zandwijk (js/shoarma.js)
  box(w, h, d, wall, 0, h / 2, 0, g);
  if (FL) flatFacade(K, g, w, d, h, F, mi, blk, !!shopSign, !!opt.simple);
  if (FL && opt.simple) { { const km = K.build(); if (km) g.add(km); } return simpleEnd(g, opt); }
  // white corner boards and cornice
  if (!FL) { for (const sx of [-1, 1]) box(0.18, h, 0.18, frameMat, sx * (w / 2 - 0.02), h / 2, F - 0.02, g, false);
  box(w + 0.12, 0.22, 0.3, frameMat, 0, h, F - 0.05, g, false); }
  // gable on the street side + roof behind it
  let apex = 2.4;
  const gs = new THREE.Shape();
  if (kind === 'point') {
    apex = Math.min(w * 0.85, 5);
    gs.moveTo(-w / 2, 0); gs.lineTo(0, apex); gs.lineTo(w / 2, 0);
  } else if (kind === 'bell') {
    apex = 3.0;
    gs.moveTo(-w / 2, 0); gs.quadraticCurveTo(-w / 2, 1.2, -w / 4, 1.5); gs.lineTo(-w / 4, apex - 0.4); gs.quadraticCurveTo(0, apex + 0.3, w / 4, apex - 0.4); gs.lineTo(w / 4, 1.5); gs.quadraticCurveTo(w / 2, 1.2, w / 2, 0);
  } else {
    gs.moveTo(-w / 2, 0); gs.lineTo(-w / 2, 1.2); gs.lineTo(-w / 4, 1.2); gs.lineTo(-w / 4, 2.4); gs.lineTo(w / 4, 2.4); gs.lineTo(w / 4, 1.2); gs.lineTo(w / 2, 1.2); gs.lineTo(w / 2, 0);
  }
  if (!FL) { const gm = new THREE.Mesh(new THREE.ExtrudeGeometry(gs, { depth: 0.4, bevelEnabled: false }), wall);
  gm.position.set(0, h, F - 0.4); gm.castShadow = true; g.add(gm);
  const rs = new THREE.Shape(); rs.moveTo(-w / 2 - 0.25, -0.1); rs.lineTo(0, kind === 'point' ? apex : 2.3); rs.lineTo(w / 2 + 0.25, -0.1);
  const rm = new THREE.Mesh(new THREE.ExtrudeGeometry(rs, { depth: d - 0.6, bevelEnabled: false }), roofMat);
  rm.position.set(0, h, -F); rm.castShadow = true; g.add(rm);
  roofDetail(K, w, d, h, kind === 'point' ? apex : 2.3, F, mi, !opt.simple); }
  if (opt.simple) { { const km = K.build(); if (km) g.add(km); } return simpleEnd(g, opt); } // back-row filler: silhouette only
  // white bargeboards along the gable, neon tube on some houses
  const neon = opt.neon ?? null; // neon only where a house asks for it (the hotel sign): the spice-trader street is painted, not lit up
  if (FL) { /* no gable */ } else if (kind === 'point') {
    edge(g, -w / 2 - 0.1, h - 0.05, 0, h + apex + 0.08, F + 0.02, frameMat, 0.24); edge(g, 0, h + apex + 0.08, w / 2 + 0.1, h - 0.05, F + 0.02, frameMat, 0.24);
    box(0.9, 1.1, 0.06, frameMat, 0, h + apex * 0.38, F + 0.02, g, false); box(0.7, 0.9, 0.07, winMat, 0, h + apex * 0.38, F + 0.04, g, false);
    if (neon) { neonTube(g, -w / 2 + 0.25, h + 0.1, 0, h + apex - 0.3, F + 0.1, neon); neonTube(g, 0, h + apex - 0.3, w / 2 - 0.25, h + 0.1, F + 0.1, neon); }
  } else if (neon) neonTube(g, -w * 0.45, h + 0.25, w * 0.45, h + 0.25, F + 0.12, neon);
  // more Neon Vice: a neon band above the shop floor, blade signs, glowing window outlines
  if (!opt.noDoor && mi % 3 === 1 && !shopSign) bladeSign(g, (mi % 2 ? 1 : -1) * (w / 2 - 0.35), 4.9, F, BLADES[mi % BLADES.length], NEON[(mi + 2) % NEON.length]);
  // windows: white frames, glassy panes, a mullion and a sill
  const floors = FL ? 0 : Math.floor((h - 1) / 2.8); // (a flat has its own windows behind the galleries)
  for (let f = shoarma ? 1 : 0; f < floors; f++) { // (a shoarma zaak's logo board takes the band of the first row of windows)
    const y = 3.4 + f * 2.8;
    for (let k = 0; k < (w < 4.8 ? 1 : 2); k++) {
      const wx = w < 4.8 ? -w * 0.12 : (k - 0.5) * w * 0.48;
      box(1.2, 1.7, 0.06, frameMat, wx, y, F + 0.02, g, false);
      box(0.95, 1.45, 0.07, winMat, wx, y, F + 0.04, g, false);
      box(0.06, 1.45, 0.09, frameMat, wx, y, F + 0.05, g, false); box(0.95, 0.06, 0.09, frameMat, wx, y + 0.25, F + 0.05, g, false);
      box(1.3, 0.08, 0.22, frameMat, wx, y - 0.88, F + 0.1, g, false);
      if (f === 0 && (mi + k) % 3 === 0) { K.box(1.1, 0.24, 0.26, 0x6a4a2a, wx, y - 0.74, F + 0.22); for (let q = 0; q < 5; q++) K.geo(blobGeo(1 + (q % 4), 0), [0xc8402e, 0xf2c14e, 0xe8862c, 0x5f8a3c, 0xc8402e][(q + mi) % 5], wx - 0.42 + q * 0.21, y - 0.55, F + 0.24, q, q * 2, 0, 0.15, 0.13, 0.15); } // geraniums
    }
  }
  if (opt.clock) { // Zaandam-style clock gable
    const ck = new THREE.Mesh(new THREE.CircleGeometry(0.85, 28), lam({ map: canvasTex(128, 128, (c) => { c.fillStyle = '#fbf6e8'; c.beginPath(); c.arc(64, 64, 62, 0, 7); c.fill(); c.strokeStyle = '#1a1a1a'; c.lineWidth = 6; c.stroke(); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; c.fillStyle = '#1a1a1a'; c.fillRect(64 + Math.cos(a) * 48 - 3, 64 + Math.sin(a) * 48 - 3, 6, 6); } c.lineWidth = 7; c.beginPath(); c.moveTo(64, 64); c.lineTo(64, 26); c.moveTo(64, 64); c.lineTo(90, 70); c.stroke(); }) }));
    ck.position.set(0, h + apex * 0.42, F + 0.08); g.add(ck);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.07, 6, 28), lam({ color: 0xd8b040 })); ring.position.copy(ck.position); g.add(ring);
  }
  if (shoarma) { // (2026-12-06) a De Zandwijk shoarma zaak: a big logo board over the window (js/shoarma.js), an awning in its colour
    box(w * 0.86, 2.2, 0.08, lam({ color: 0x1b2430 }), 0, 1.3, F + 0.03, g, false);
    const lw = w * 0.9, lh = Math.min(1.35, lw / 4), s = new THREE.Mesh(new THREE.PlaneGeometry(lw, lh), new THREE.MeshBasicMaterial({ map: shoarmaTex(shoarma), color: 0xdedede }));
    s.position.set(0, 2.56 + lh / 2, F + 0.2); g.add(s);
    const awnT = canvasTex(64, 64, (c) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#fbf6ea' : shoarma.bg; c.fillRect(i * 8, 0, 8, 64); } });
    const awn = box(w * 0.9, 0.1, 0.9, lam({ map: awnT }), 0, 2.4, F + 0.5, g); awn.rotation.x = 0.3;
  } else if (shopSign) {
    box(w * 0.86, 2.2, 0.08, lam({ color: 0x1b2430 }), 0, 1.3, F + 0.03, g, false);
    const s = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.86, 0.7), lam({ map: signTex([{ t: shopSign, size: 44 }], '#1e120a', '#' + (neon || 0xe8862c).toString(16).padStart(6, '0')), emissive: 0x401838 }));
    s.position.set(0, 2.75, F + 0.09); g.add(s);
    const awnT = canvasTex(64, 64, (c) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#ffffff' : '#' + col.toString(16).padStart(6, '0'); c.fillRect(i * 8, 0, 8, 64); } });
    const awn = box(w * 0.9, 0.12, 1.2, lam({ map: awnT }), 0, 2.45, F + 0.6, g);
    awn.rotation.x = 0.25;
  } else if (!opt.noDoor) {
    box(1.1, 2.3, 0.08, frameMat, w * 0.28, 1.15, F + 0.02, g, false);
    box(0.9, 2.15, 0.1, lam({ color: [0x1f5a48, 0xffffff, 0x2a3a6a, 0x8a1a3a][mi % 4] }), w * 0.28, 1.08, F + 0.03, g, false);
    box(1.2, 1.5, 0.06, frameMat, -w * 0.2, 1.5, F + 0.02, g, false);
    box(1.0, 1.3, 0.07, winMat, -w * 0.2, 1.5, F + 0.04, g, false);
    // street wear: posters between window and door, tags under the window
    if (mi % 3 !== 1) poster(g, w * 0.04 + 0.1, 1.55, F + 0.03, mi * 3 + 1, ((mi % 5) - 2) * 0.04);
    if (mi % 5 === 1 || mi % 5 === 3) poster(g, w * 0.04 + 0.5, 1.75, F + 0.035, mi * 3 + 2, 0.06);
    if (FL) { if (mi % 3 !== 0 && !IS_PHONE) slogan(g, mi % 2 ? -w * 0.1 : 0, mi % 2 ? 0.7 : 3.0, F + 0.13, mi + blk * 5, Math.min(3.4, w * 0.62)); } // De Zandwijk: slogans, low on the wall or over the window
    else if (mi % 2 === 1 && opt.old !== 'haags') graffiti(g, -w * 0.2, 0.42, F + 0.03, mi, 1.5);
  }
  // facade detail: bluestone plinth, a front step, wall anchors, a zinc downpipe
  if (!opt.y) {
    K.box(w - 0.04, 0.42, 0.06, 0x5c6064, 0, 0.21, F + 0.045);
    if (!shopSign && !opt.noDoor) K.box(1.3, 0.16, 0.5, 0x6a6e72, w * 0.28, 0.08, F + 0.27);
  }
  if (!FL) for (let f = 1; f <= Math.floor((h - 1) / 2.8); f++) for (const sx of [-1, 1]) { const ax = sx * (w / 2 - 0.45), ay = 2.2 + f * 2.8 - 1.4; K.box(0.06, 0.42, 0.04, 0x1e1e20, ax, ay, F + 0.04, 0, 0, sx * 0.5); K.box(0.06, 0.42, 0.04, 0x1e1e20, ax, ay, F + 0.04, 0, 0, -sx * 0.5); }
  if (mi % 2 === 0) { const px = (mi % 4 ? 1 : -1) * (w / 2 - 0.14); K.cyl(0.055, 0.055, h - 0.2, 0x9aa0a4, px, (h - 0.2) / 2, F + 0.1, 8); K.cyl(0.07, 0.07, 0.12, 0x8a9094, px, 0.06, F + 0.1, 8); }
  { const km = K.build(); if (km) g.add(km); }
  mergeStatic(g); // the plain boxes become one mesh per look (cheaper to draw, cheaper to ray-test for the cutaway)
  g.traverse((c) => { if (c.isMesh) { c.material = c.material.clone(); c.material.transparent = true; } });
  return g;
}
// (2026-12-06, Tristan: "the Zandwijk should look like a lot of 90s style flats ... just not very well maintained") a stretch of a
// galerijflat: a tall shop plinth, three floors of front doors and windows behind concrete galleries, a flat roof with a parapet.
// Worn: grimy streaks under the galleries, a boarded window, satellite dishes, washing, a bike and junk left on the gallery, a rusty
// railing. Everything in the kit mesh, so a flat costs what a canal house costs.
// (later that day: "the buildings should have more textures, details") the flat's printed detail: one atlas of sixteen cells
// (weathered concrete, a parapet panel, four windows, two doors, a roller shutter, an air-conditioner, the bell panel, glass
// blocks, a vent, plinth tiles), drawn light so the vertex colour tints it. Every part of a flat is in one kit mesh with this
// material (flatKit), so the textures cost no draw call.
const FC = { PLAIN: 0, CONC: 1, PANEL: 2, WIN_A: 3, WIN_B: 4, WIN_C: 5, BOARD: 6, DOOR_A: 7, DOOR_B: 8, SHUTTER: 9, AC: 10, BELLS: 11, BLOCKS: 12, VENT: 13, TILE: 14, WIN_D: 15, FLAG_LB: 16, FLAG_PS: 17, SLOGAN: [18, 20, 22] }; // (a slogan is two cells wide)
let flatAt = null;
function flatAtlas() {
  if (flatAt) return flatAt;
  const N = 4, NY = 6, S = IS_PHONE ? 128 : 256, rnd = (() => { let q = 7; return () => { q = (q * 16807) % 2147483647; return q / 2147483647; }; })();
  const map = canvasTex(N * S, NY * S, (c) => {
    const cell = (k, fn) => { c.save(); c.translate((k % N) * S, Math.floor(k / N) * S); c.beginPath(); c.rect(0, 0, S, S); c.clip(); c.scale(S / 256, S / 256); fn(); c.restore(); };
    const speck = (n, a, col = '0,0,0') => { for (let q = 0; q < n; q++) { c.fillStyle = `rgba(${col},${a * rnd()})`; c.fillRect(rnd() * 256, rnd() * 256, 1 + rnd() * 3, 1 + rnd() * 3); } };
    const streak = (n, a) => { for (let q = 0; q < n; q++) { const x = rnd() * 256, l = 40 + rnd() * 180, g = c.createLinearGradient(0, 0, 0, l); g.addColorStop(0, `rgba(40,34,26,${a})`); g.addColorStop(1, 'rgba(40,34,26,0)'); c.fillStyle = g; c.fillRect(x, 0, 3 + rnd() * 10, l); } };
    const frame = (col = '#f0ece0') => { c.fillStyle = col; c.fillRect(0, 0, 256, 256); c.fillStyle = '#b8b2a2'; c.fillRect(0, 244, 256, 12); };
    const glass = (x, y, w, h) => { const g = c.createLinearGradient(x, y, x + w * 0.3, y + h); g.addColorStop(0, '#6f8ca4'); g.addColorStop(0.35, '#2e4254'); g.addColorStop(1, '#141c24'); c.fillStyle = g; c.fillRect(x, y, w, h);
      c.fillStyle = 'rgba(255,255,255,.13)'; c.beginPath(); c.moveTo(x + w * 0.1, y + h); c.lineTo(x + w * 0.3, y + h); c.lineTo(x + w * 0.62, y); c.lineTo(x + w * 0.42, y); c.fill(); c.strokeStyle = '#3a3a36'; c.lineWidth = 3; c.strokeRect(x, y, w, h); };
    cell(FC.PLAIN, () => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, 256, 256); });
    cell(FC.CONC, () => { c.fillStyle = '#eeeae0'; c.fillRect(0, 0, 256, 256); speck(900, 0.14); speck(300, 0.2, '255,255,255'); c.strokeStyle = 'rgba(0,0,0,.12)'; c.lineWidth = 2; for (const y of [64, 128, 192]) { c.beginPath(); c.moveTo(0, y); c.lineTo(256, y); c.stroke(); } streak(9, 0.3);
      c.fillStyle = 'rgba(60,80,50,.12)'; c.beginPath(); c.ellipse(70, 230, 60, 22, 0, 0, 7); c.fill(); }); // a bit of moss at the foot
    cell(FC.PANEL, () => { c.fillStyle = '#e6e2d6'; c.fillRect(0, 0, 256, 256); speck(500, 0.12); c.fillStyle = '#f6f2e6'; c.fillRect(14, 30, 228, 196); c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 3; c.strokeRect(14, 30, 228, 196); speck(300, 0.1); streak(7, 0.34);
      for (const [x, y] of [[26, 42], [230, 42], [26, 214], [230, 214]]) { c.fillStyle = '#6a5a4a'; c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); c.fillStyle = 'rgba(120,70,30,.5)'; c.fillRect(x - 2, y, 4, 26); } }); // rusty bolts, weeping
    cell(FC.WIN_A, () => { frame(); glass(16, 16, 224, 216); c.fillStyle = 'rgba(244,240,228,.86)'; c.fillRect(18, 120, 220, 110); c.strokeStyle = 'rgba(160,150,130,.5)'; c.lineWidth = 2; for (let x = 24; x < 238; x += 12) { c.beginPath(); c.moveTo(x, 122); c.lineTo(x + 3, 228); c.stroke(); } // a net curtain
      c.fillStyle = '#3a6a34'; for (const [x, y, r] of [[60, 118, 16], [76, 104, 13], [48, 104, 11]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } c.fillStyle = '#a85a32'; c.fillRect(48, 124, 26, 18); c.fillStyle = '#f0ece0'; c.fillRect(124, 16, 8, 216); });
    cell(FC.WIN_B, () => { frame(); glass(16, 16, 224, 216); c.fillStyle = '#d8d2c0'; for (let y = 20; y < 150; y += 11) c.fillRect(18, y, 220, 7); c.fillStyle = 'rgba(0,0,0,.25)'; for (let y = 27; y < 150; y += 11) c.fillRect(18, y, 220, 2); c.fillStyle = '#d8d2c0'; c.save(); c.translate(60, 150); c.rotate(0.12); c.fillRect(0, 0, 150, 6); c.restore(); // blinds, one slat hanging
      c.fillStyle = '#f0ece0'; c.fillRect(124, 16, 8, 216); });
    cell(FC.WIN_C, () => { frame('#e8e2d0'); glass(16, 16, 224, 216); const cur = (x, w, col) => { c.fillStyle = col; c.fillRect(x, 18, w, 212); c.strokeStyle = 'rgba(0,0,0,.2)'; c.lineWidth = 3; for (let q = x + 8; q < x + w; q += 14) { c.beginPath(); c.moveTo(q, 18); c.lineTo(q - 3, 230); c.stroke(); } }; cur(18, 92, '#b8553a'); cur(150, 88, '#b8553a'); c.fillStyle = '#e8e2d0'; c.fillRect(124, 16, 8, 216); });
    cell(FC.WIN_D, () => { frame(); glass(16, 16, 224, 216); c.fillStyle = 'rgba(250,240,200,.5)'; c.fillRect(18, 18, 220, 212); c.fillStyle = '#2a2a2a'; c.fillRect(150, 110, 60, 120); c.fillStyle = '#c8c0a8'; c.fillRect(40, 150, 80, 80); c.fillStyle = '#f0ece0'; c.fillRect(124, 16, 8, 216); c.fillStyle = '#e8b020'; c.fillRect(30, 30, 60, 40); c.fillStyle = '#2a2a2a'; c.font = '900 20px Arial'; c.fillText('TE', 36, 50); c.fillText('HUUR', 32, 68); }); // lit, a TE HUUR card in the corner
    cell(FC.BOARD, () => { c.fillStyle = '#d8b888'; c.fillRect(0, 0, 256, 256); c.strokeStyle = 'rgba(110,70,30,.35)'; c.lineWidth = 2; for (let y = 6; y < 256; y += 9) { c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(80, y + 6 * rnd(), 170, y - 6 * rnd(), 256, y + 3); c.stroke(); } c.fillStyle = '#5a5a5a'; for (const [x, y] of [[14, 14], [242, 14], [14, 242], [242, 242], [128, 14], [128, 242]]) { c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); }
      c.strokeStyle = '#1a1a1a'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(50, 170); c.bezierCurveTo(70, 80, 110, 200, 130, 110); c.bezierCurveTo(150, 60, 190, 190, 210, 100); c.stroke(); speck(300, 0.15); });
    const door = (glassFn) => { c.fillStyle = '#f4f0e6'; c.fillRect(0, 0, 256, 256); c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = 4; c.strokeRect(10, 6, 236, 246); glassFn(); c.fillStyle = '#c8c4b8'; c.fillRect(70, 150, 116, 12); c.fillStyle = '#2a2a2a'; c.fillRect(78, 154, 100, 4); // letterbox
      c.fillStyle = '#d8d0b0'; c.beginPath(); c.arc(214, 136, 9, 0, 7); c.fill(); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(10, 226, 236, 26); speck(260, 0.12); streak(3, 0.2); };
    cell(FC.DOOR_A, () => door(() => { glass(96, 20, 64, 108); c.strokeStyle = 'rgba(0,0,0,.2)'; c.lineWidth = 3; c.strokeRect(30, 172, 196, 44); }));
    cell(FC.DOOR_B, () => door(() => { c.fillStyle = '#c4d2d8'; c.fillRect(30, 20, 196, 110); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2; for (let x = 36; x < 226; x += 9) { c.beginPath(); c.moveTo(x, 22); c.lineTo(x, 128); c.stroke(); } c.strokeStyle = '#3a3a36'; c.lineWidth = 3; c.strokeRect(30, 20, 196, 110); }));
    cell(FC.SHUTTER, () => { c.fillStyle = '#e4e2dc'; c.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 14) { c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(0, y + 10, 256, 4); c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(0, y, 256, 3); } speck(300, 0.14);
      c.strokeStyle = '#c8102e'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(40, 190); c.bezierCurveTo(60, 90, 100, 210, 120, 120); c.bezierCurveTo(140, 70, 190, 200, 216, 110); c.stroke(); c.strokeStyle = '#1a1a1a'; c.lineWidth = 3; c.stroke(); });
    cell(FC.AC, () => { c.fillStyle = '#f0eee8'; c.fillRect(0, 0, 256, 256); c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 4; c.strokeRect(4, 4, 248, 248); c.fillStyle = '#3a3e42'; c.beginPath(); c.arc(104, 128, 88, 0, 7); c.fill(); c.strokeStyle = '#d8d6d0'; c.lineWidth = 4; for (let r = 14; r < 88; r += 14) { c.beginPath(); c.arc(104, 128, r, 0, 7); c.stroke(); }
      for (let a = 0; a < 6; a++) { c.beginPath(); c.moveTo(104, 128); c.lineTo(104 + Math.cos(a) * 88, 128 + Math.sin(a) * 88); c.stroke(); } c.fillStyle = 'rgba(0,0,0,.3)'; for (let y = 40; y < 220; y += 12) c.fillRect(206, y, 36, 5); streak(2, 0.3); });
    cell(FC.BELLS, () => { c.fillStyle = '#d0d2d4'; c.fillRect(0, 0, 256, 256); c.strokeStyle = '#6a6e72'; c.lineWidth = 5; c.strokeRect(3, 3, 250, 250); for (let r = 0; r < 4; r++) for (let q = 0; q < 2; q++) { const x = 20 + q * 116, y = 18 + r * 40; c.fillStyle = '#f6f4ea'; c.fillRect(x, y, 70, 26); c.fillStyle = '#2a2a2a'; c.fillRect(x + 6, y + 10, 30 + rnd() * 30, 4); c.fillStyle = '#3a3e42'; c.beginPath(); c.arc(x + 88, y + 13, 9, 0, 7); c.fill(); }
      c.fillStyle = '#2a2e32'; c.fillRect(20, 184, 216, 54); c.fillStyle = '#6a6e72'; for (let x = 30; x < 230; x += 10) c.fillRect(x, 192, 4, 38); }); // the speaker grille
    cell(FC.BLOCKS, () => { c.fillStyle = '#5a6a6a'; c.fillRect(0, 0, 256, 256); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const g = c.createLinearGradient(x * 64, y * 64, x * 64 + 64, y * 64 + 64); g.addColorStop(0, '#d8eae8'); g.addColorStop(0.5, '#9ab8b8'); g.addColorStop(1, '#c4dcd8'); c.fillStyle = g; c.fillRect(x * 64 + 5, y * 64 + 5, 54, 54); c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 3; c.strokeRect(x * 64 + 14, y * 64 + 14, 36, 36); } });
    cell(FC.VENT, () => { c.fillStyle = '#e6e4de'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#3a3e42'; for (let y = 24; y < 236; y += 22) c.fillRect(20, y, 216, 10); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 5; c.strokeRect(3, 3, 250, 250); streak(3, 0.3); });
    cell(FC.TILE, () => { c.fillStyle = '#ece8dc'; c.fillRect(0, 0, 256, 256); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { c.fillStyle = `rgba(0,0,0,${0.03 + rnd() * 0.1})`; c.fillRect(x * 32 + 2, y * 32 + 2, 28, 28); } c.fillStyle = 'rgba(90,80,60,.35)'; for (let q = 0; q < 9; q++) c.fillRect(Math.floor(rnd() * 8) * 32, Math.floor(rnd() * 8) * 32, 32, 32); streak(4, 0.25); }); // some tiles gone
    // (2026-12-06) flags over the gallery railings: Lebanon (red, white, red, the green cedar) and Palestine (black, white, green, the red triangle)
    cell(FC.FLAG_LB, () => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#e4002b'; c.fillRect(0, 0, 256, 64); c.fillRect(0, 192, 256, 64); c.fillStyle = '#00a651';
      c.beginPath(); c.moveTo(128, 74); for (const [dx, y] of [[14, 96], [8, 96], [30, 118], [18, 118], [44, 142], [26, 142], [56, 166], [8, 166]]) c.lineTo(128 + dx, y); c.lineTo(136, 182); c.lineTo(120, 182); for (const [dx, y] of [[8, 166], [56, 166], [26, 142], [44, 142], [18, 118], [30, 118], [8, 96], [14, 96]]) c.lineTo(128 - dx, y); c.closePath(); c.fill(); });
    cell(FC.FLAG_PS, () => { c.fillStyle = '#000000'; c.fillRect(0, 0, 256, 86); c.fillStyle = '#ffffff'; c.fillRect(0, 85, 256, 86); c.fillStyle = '#009639'; c.fillRect(0, 170, 256, 86); c.fillStyle = '#ed2e38'; c.beginPath(); c.moveTo(0, 0); c.lineTo(86, 128); c.lineTo(0, 256); c.closePath(); c.fill(); });
    // slogans sprayed on the gallery panels, two cells wide each
    FC.SLOGAN.forEach((k, q) => { c.save(); c.translate((k % N) * S, Math.floor(k / N) * S); c.beginPath(); c.rect(0, 0, S * 2, S); c.clip(); c.scale(S / 256, S / 256); c.fillStyle = '#eeeae0'; c.fillRect(0, 0, 512, 256); speck(1200, 0.14); c.save(); c.scale(2, 1); streak(8, 0.26); c.restore();
      c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 3; c.strokeRect(2, 2, 508, 252); c.beginPath(); c.moveTo(256, 0); c.lineTo(256, 256); c.stroke(); sloganPaint(c, SLOGANS[q], q, 512, 256); c.restore(); });
  });
  map.anisotropy = 4; map.generateMipmaps = true;
  const mat = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.82, metalness: 0.04 });
  const uvOf = (k) => [(k % N + 0.5) / N, 1 - (Math.floor(k / N) + 0.5) / NY];
  const plain = (geo) => { const [pu, pv] = uvOf(FC.PLAIN), n = geo.attributes.position.count, a = new Float32Array(n * 2); for (let q = 0; q < n; q++) { a[q * 2] = pu; a[q * 2 + 1] = pv; } geo.setAttribute('uv', new THREE.BufferAttribute(a, 2)); return geo; };
  const cellBox = (w, h, d, k) => { const geo = new THREE.BoxGeometry(w, h, d), uv = geo.attributes.uv, cx = k % N, cy = Math.floor(k / N), m = 0.012; for (let q = 0; q < uv.count; q++) uv.setXY(q, (cx + m + uv.getX(q) * (1 - 2 * m)) / N, 1 - (cy + m + (1 - uv.getY(q)) * (1 - 2 * m)) / NY); return geo; };
  const wideBox = (w, h, d, k) => { const geo = new THREE.BoxGeometry(w, h, d), uv = geo.attributes.uv, cx = k % N, cy = Math.floor(k / N), m = 0.012; for (let q = 0; q < uv.count; q++) uv.setXY(q, (cx + m + uv.getX(q) * (2 - 2 * m)) / N, 1 - (cy + m + (1 - uv.getY(q)) * (1 - 2 * m)) / NY); return geo; };
  return (flatAt = { mat, plain, cellBox, wideBox });
}
// a kit that paints with the flat atlas: box/cyl/geo are plain colour (their uv parked on the white cell), tex() is a textured box
function flatKit() {
  const K0 = kit(), A = flatAtlas();
  return { box: (w, h, d, c, x, y, z, ry = 0, rx = 0, rz = 0) => K0.geo(A.plain(new THREE.BoxGeometry(w, h, d)), c, x, y, z, rx, ry, rz),
    cyl: (rt, rb, h, c, x, y, z, seg = 8, rx = 0, ry = 0, rz = 0) => K0.geo(A.plain(new THREE.CylinderGeometry(rt, rb, h, seg)), c, x, y, z, rx, ry, rz),
    geo: (g2, c, ...a) => K0.geo(A.plain(g2.clone()), c, ...a), tex: (w, h, d, k, c, x, y, z, ry = 0, rx = 0) => K0.geo(A.cellBox(w, h, d, k), c, x, y, z, rx, ry, 0), wide: (w, h, d, k, c, x, y, z) => K0.geo(A.wideBox(w, h, d, k), c, x, y, z), build: () => K0.build(A.mat) };
}
function flatFacade(K, g, w, d, h, F, mi, blk, shop, simple) {
  const r = (k) => Math.abs(Math.sin(mi * 12.9898 + k * 78.233 + blk * 3.1) * 43758.5453) % 1;
  const CON = [0xb8b2a4, 0xa8a294, 0xc4bcaa, 0x9a968c][blk % 4], DIRT = 0x5a5448, FRAME = [0xe0dccf, 0xc8b890, 0xd8d0b8][blk % 3], PAN = [0xb8b2a4, 0x8aa6b8, 0xc8a860, 0x9ab8a0, 0xb8b2a4][blk % 5];
  for (let x = -w / 2; x < w / 2 - 0.01; x += w / Math.ceil(w / 2.4)) K.tex(w / Math.ceil(w / 2.4), 0.5, 0.1, FC.CONC, CON, x + w / Math.ceil(w / 2.4) / 2, h + 0.05, F + 0.03); // the roof edge: weathered concrete
  K.box(w + 0.02, 0.3, d + 0.02, CON, 0, h + 0.15, 0);
  if (!simple || r(40) < 0.5) { const lx = (r(41) - 0.5) * (w - 3); K.tex(2.2, 1.5, 2.4, FC.CONC, CON, lx, h + 1.05, -0.5); K.tex(0.9, 0.7, 0.06, FC.VENT, 0xd8d6d0, lx, h + 1.0, 0.72); K.cyl(0.02, 0.02, 2.2, 0x6a6e72, lx + 0.8, h + 2.6, -0.8, 4); K.box(0.6, 0.02, 0.02, 0x6a6e72, lx + 0.8, h + 3.3, -0.8); K.box(0.4, 0.02, 0.02, 0x6a6e72, lx + 0.8, h + 3.0, -0.8); } // the lift house, a vent, an aerial
  for (let q = 0; q < 2; q++) K.tex(0.7, 0.5, 0.7, FC.VENT, 0xc8c6c0, (r(50 + q) - 0.5) * (w - 1.4), h + 0.55, -1.5 - q * 1.6); // roof vents
  if (simple) return;
  K.tex(w + 0.01, 0.4, 0.06, FC.CONC, CON, 0, 3.82, F + 0.03); // the band over the shop plinth
  if (!shop) { K.tex(0.34, 0.5, 0.05, FC.BELLS, 0xffffff, w * 0.28 - 0.85, 1.45, F + 0.06); if (r(60) < 0.45) K.tex(1.5, 2.1, 0.06, FC.SHUTTER, 0xc8c6c0, -w * 0.2, 1.3, F + 0.09); } // the bell panel by the door; some ground floors behind a roller shutter
  const stair = mi % 4 === 0 && w >= 5.5 ? -w / 2 + 0.75 : null; // a stairwell lit by glass blocks on one plot in four
  for (let f = 0; f < 3; f++) {
    const y = 4.0 + f * 2.7, np = Math.ceil(w / 1.7), pw = w / np;
    K.box(w + 0.02, 0.16, 1.15, CON, 0, y, F + 0.575); K.box(w + 0.02, 0.06, 0.08, DIRT, 0, y - 0.1, F + 1.12); // the gallery floor, its dirty edge
    for (let x = -w / 2 + 1.2; x < w / 2; x += 2.4) K.box(0.14, 0.2, 1.0, CON, x, y - 0.17, F + 0.55); // the concrete brackets under it
    if ((blk + f) % 3 === 0) { for (let x = -w / 2 + 0.2; x < w / 2; x += 0.24) K.cyl(0.018, 0.018, 0.95, 0x6a4a3a, x, y + 0.55, F + 1.1, 4); K.box(w + 0.02, 0.06, 0.08, 0x6a4a3a, 0, y + 1.04, F + 1.1); K.box(w + 0.02, 0.04, 0.05, 0x6a4a3a, 0, y + 0.14, F + 1.1); } // a rusty railing
    else { const sq = np >= 2 && r(f * 17 + 95) < 0.22 ? Math.floor(r(f + 96) * (np - 1)) : -1; // now and then two panels carry a sprayed slogan
      for (let q = 0; q < np; q++) { if (q === sq) { K.wide(pw * 2 - 0.03, 0.92, 0.1, FC.SLOGAN[Math.floor(r(f + 97) * 3)], CON, -w / 2 + pw * (q + 1), y + 0.54, F + 1.1); q++; continue; } K.tex(pw - 0.03, 0.92, 0.1, FC.PANEL, (q + f + blk) % 4 === 1 ? PAN : CON, -w / 2 + pw * (q + 0.5), y + 0.54, F + 1.1); } K.box(w + 0.02, 0.05, 0.14, 0xd8d2c4, 0, y + 1.02, F + 1.1); } // parapet panels, one in four in the block's faded colour
    // the dwellings behind: a front door, a kitchen window, a living-room window; one window in a while boarded up
    let x = -w / 2 + 0.55, k = 0;
    if (stair != null) { K.tex(1.1, 2.3, 0.06, FC.BLOCKS, 0xe8f0ee, stair, y + 1.25, F + 0.05); x = stair + 0.85; }
    while (x < w / 2 - 0.5) {
      const kind = (k + f + mi) % 3, q = r(f * 7 + k);
      if (kind === 0 && x < w / 2 - 1.2) { K.box(0.98, 2.14, 0.05, FRAME, x + 0.48, y + 1.13, F + 0.035); K.tex(0.84, 2.0, 0.06, q < 0.5 ? FC.DOOR_A : FC.DOOR_B, [0x8a4a34, 0x3a6088, 0x4a7a4a, 0xb89038, 0xb8b8b0][(k + blk) % 5], x + 0.48, y + 1.08, F + 0.05);
        K.box(0.2, 0.14, 0.03, 0xf4f0e0, x + 1.05, y + 1.75, F + 0.04); K.box(0.7, 0.03, 0.45, 0x5a4a3a, x + 0.48, y + 0.1, F + 0.3); x += 1.3; } // a house number, a doormat
      else { const ww = kind === 1 ? 0.95 : 1.45; if (x + ww > w / 2 - 0.3) break;
        K.tex(ww, 1.28, 0.07, q < 0.1 ? FC.BOARD : [FC.WIN_A, FC.WIN_B, FC.WIN_C, FC.WIN_D, FC.WIN_A][Math.floor(q * 49) % 5], q < 0.1 ? 0xffffff : FRAME === 0xe0dccf ? 0xffffff : 0xf0e8d8, x + ww / 2, y + 1.36, F + 0.05); K.box(ww + 0.1, 0.06, 0.16, 0xc8c2b4, x + ww / 2, y + 0.7, F + 0.1); // a window and its sill
        if (q > 0.72 && kind === 2) K.tex(0.7, 0.5, 0.3, FC.AC, 0xe8e6e0, x + ww / 2, y + 0.38, F + 0.2); // an air-conditioner under the window
        x += ww + 0.45; }
      k++;
    }
    // what is left on the gallery: a satellite dish, washing on a rack, a bike, a plastic chair, bags of rubbish
    const t = r(f * 11 + 5), gx = -w / 2 + 0.8 + r(f + 9) * (w - 1.6);
    if (t < 0.4) { K.cyl(0.32, 0.32, 0.05, 0xe8e8e4, gx, y + 1.35, F + 1.18, 10, Math.PI / 2 - 0.4); K.cyl(0.02, 0.02, 0.4, 0x8a8a8a, gx, y + 1.1, F + 1.2, 4); K.box(0.03, 0.03, 0.3, 0x6a6a6a, gx, y + 1.42, F + 1.34); }
    else if (t < 0.6) { K.box(1.0, 0.04, 0.4, 0xc8c8c8, gx, y + 1.2, F + 0.8); for (let i = 0; i < 4; i++) K.box(0.2, 0.42, 0.02, [0xd84a3a, 0xf2f0ea, 0x3a6aa8, 0xe8c040][(i + f) % 4], gx - 0.36 + i * 0.24, y + 0.98, F + 0.8); }
    else if (t < 0.75) { K.cyl(0.3, 0.3, 0.03, 0x1a1a1a, gx - 0.45, y + 0.38, F + 0.7, 10, 0, Math.PI / 2, Math.PI / 2); K.cyl(0.3, 0.3, 0.03, 0x1a1a1a, gx + 0.45, y + 0.38, F + 0.7, 10, 0, Math.PI / 2, Math.PI / 2); K.box(0.95, 0.04, 0.04, 0x2a5a8a, gx, y + 0.62, F + 0.7); }
    else if (t < 0.88) { K.box(0.45, 0.06, 0.45, 0xf2f0ea, gx, y + 0.5, F + 0.6); K.box(0.45, 0.5, 0.05, 0xf2f0ea, gx, y + 0.78, F + 0.38); }
    else for (let i = 0; i < 3; i++) K.geo(blobGeo(i + 1, 0), 0x1a1c1e, gx + i * 0.3, y + 0.3, F + 0.5 + (i % 2) * 0.2, 0, i, 0, 0.3, 0.32, 0.3);
    if (r(f * 5 + 70) < 0.5) { const px = -w / 2 + 0.6 + r(f + 71) * (w - 1.2); K.box(0.5, 0.26, 0.26, 0x8a5a3a, px, y + 1.2, F + 1.22); for (let i = 0; i < 4; i++) K.geo(blobGeo(i + 1, 0), [0xc8402e, 0xf2c14e, 0x5f8a3c, 0xe87a9a][(i + f) % 4], px - 0.18 + i * 0.12, y + 1.42, F + 1.22, 0, i, 0, 0.12, 0.12, 0.12); } // a flower box on the parapet
    K.cyl(0.07, 0.07, 0.1, 0xf4f2e4, -w / 2 + 0.4 + r(f + 80) * (w - 0.8), y + 2.5, F + 0.6, 8); // the gallery lamp under the floor above
    if (r(f * 13 + 90) < 0.3) K.tex(1.25, 0.82, 0.02, r(f + 91) < 0.5 ? FC.FLAG_LB : FC.FLAG_PS, 0xffffff, -w / 2 + 0.9 + r(f + 92) * (w - 1.8), y + 0.62, F + 1.17, 0, 0.04); // a flag over the railing: Lebanon or Palestine
  }
  for (const sx of [-1, 1]) if (r(sx + 20) < 0.5) K.box(0.08, h - 4, 0.1, 0x7a7a72, sx * (w / 2 - 0.1), (h + 4) / 2, F + 0.06); // a downpipe
}
// roof detail: a ridge cap, zinc gutters on both eaves, a brick chimney with a pot, and a dormer on some roofs
function roofDetail(K, w, d, h, R, F, mi, full) {
  const L = d - 0.6, zc = -F + L / 2, half = w / 2 + 0.25, slopeY = (x) => -0.1 + (R + 0.1) * (1 - Math.abs(x) / half);
  K.box(0.24, 0.14, L + 0.04, 0x9a4626, 0, h + R + 0.02, zc);
  for (const sx of [-1, 1]) { K.cyl(0.075, 0.075, L, 0x9aa0a4, sx * (w / 2 + 0.24), h - 0.16, zc, 8, Math.PI / 2); }
  const cx = (mi % 2 ? 1 : -1) * w * 0.22, cz = -F + 1.0 + (mi % 3) * 0.9, cy = h + slopeY(cx);
  K.box(0.56, 1.25, 0.72, [0x8a4a3a, 0x7a3e30, 0x9a5a44][mi % 3], cx, cy + 0.3, cz);
  K.box(0.7, 0.08, 0.86, 0x7a7c7e, cx, cy + 0.96, cz);
  K.cyl(0.09, 0.11, 0.3, 0xb8602a, cx + 0.1, cy + 1.14, cz, 8); if (mi % 2) K.cyl(0.09, 0.11, 0.26, 0xb8602a, cx - 0.12, cy + 1.12, cz + 0.12, 8);
  if (full && mi % 3 === 0 && w > 5 && R > 2) { // a dormer on the other slope, facing sideways
    const sx = cx > 0 ? -1 : 1, dx = sx * w * 0.24, dy = h + slopeY(dx), dz = -F + L * 0.55;
    K.box(0.9, 1.0, 1.15, 0xf6f4ee, dx, dy + 0.3, dz);
    K.box(0.04, 0.6, 0.7, 0x2a3a50, dx + sx * 0.46, dy + 0.32, dz); K.box(0.05, 0.7, 0.08, 0xf6f4ee, dx + sx * 0.47, dy + 0.32, dz);
    K.box(1.1, 0.1, 1.4, 0x9a4626, dx, dy + 0.85, dz, 0, 0, sx * 0.22);
  }
}
// Inntel-style stack of houses: a landmark at the west end of the street
function stackTower(x0, x1, z) {
  const W = x1 - x0, cx = (x0 + x1) / 2;
  house(cx, z, W, 9, 6.5, 0, 0, null, { gable: 'step', color: 0x2f5a3c, neon: 0xe8862c });
  house(cx - W * 0.24, z + 0.4, W * 0.5, 7, 4.2, 0, 1, null, { y: 6.5, gable: 'point', color: 0xc89a3a, noDoor: true });
  house(cx + W * 0.26, z - 0.5, W * 0.48, 7, 5.6, 0, 3, null, { y: 6.5, gable: 'bell', color: 0x3e6b48, noDoor: true });
  house(cx + 0.3, z + 0.2, W * 0.62, 6, 3.6, 0, 6, null, { y: 12.4, gable: 'point', color: 0xe6d8b8, noDoor: true });
  const hs = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.8), lam({ map: signTex([{ t: 'HOTEL KAASLAND', size: 40 }], '#1e120a', '#a9c46a'), emissive: 0x204050 }));
  hs.position.set(cx, 5.6, z + 4.55); scene.add(hs);
  solid(x0, x1, z - 4.5, z + 4.5);
}
// north side: houses west and east of the warehouse (fronts face south, +z)
// split a span into house widths of 4.5-7.5 m that fill it exactly (no sliver houses)
function spanWidths(len, k0) {
  const ws = []; let left = len, k = k0;
  while (left > 0.01) { let w = 5 + (k % 3); if (left - w < 4.5) w = left <= 7.5 ? left : left / 2; ws.push(w); left -= w; k++; }
  return ws;
}
// fill the far west, past the play area (so no empty plots), then the Hotel Kaasland stack
// the far west: houses, then Club Monique (js/venues.js builds it in the gap CLUB.x0..x1), then houses up to the hotel stack
const CLUB = { x0: -66, x1: -50 }, DEALER = { x0: 52, x1: 80 };
{ let x = -SX, k = 20; for (const [a, b] of [[-SX, CLUB.x0], [CLUB.x1, -34]]) { x = a; spanWidths(b - a, k).forEach((w) => { house(x + w / 2, -11, w, 9, 9 + (k % 4), 0, k); solid(x, x + w, -15.5, -6.5); x += w; k++; }); } }
stackTower(-34, -28, -11); // (was -26.5: Schmatzel moved 1.5 m west when Eddy's loods grew, 2026-12-06)
const WH_X0_GAP = -14.2; // the loods' west wall (WH.x0 -14) and a hand's width of gap
// Shoarma Schmatzel: loyal to Freddy Sr., right next to the Hotel Kaasland stack
const JS = { x0: -28, x1: -18, z0: -15.5, z1: -6.5, h: 4.8, doorX0: -23.1, doorX1: -21.7 }; // 1.5 m west of where it stood: the Kapsalon gave the loods 3 m and needed some back (2026-12-06)
let nx = JS.x1, hi = 3;
for (const w of spanWidths(WH_X0_GAP - nx, hi)) { house(nx + w / 2, -11, w, 9, 9 + (hi % 3) * 1.3, 0, hi, bizSign('nw', hi)); solid(nx, nx + w, -15.5, -6.5); nx += w; hi++; }
// east of the warehouse: Eddy's private parking (x 1..9.5), then the houses, with The Russian's pawnshop in between
const LOT = { x0: 1.15, x1: 9.5 };
const BAYS = { lines: [1.45, 5.35, 9.25], oof: 3.4, kangoo: 7.3 }; // bay lines and the two cars' centres
const HOME_DOORS = [{ x: 0.86, z: -16.6, stand: { x: 0.25, z: -16.6 }, face: -Math.PI / 2 }]; // Het Hok: a door in the warehouse's east wall; [1] the house next to Eddy's parking, [2] the one past the pawnshop (set below)
const PS = { x0: 20, x1: 28, z0: -15.5, z1: -6.5, h: 4.8, doorX0: 23.2, doorX1: 24.6 };
nx = LOT.x1;
for (const [a, b] of [[LOT.x1, PS.x0], [PS.x1, DEALER.x0], [DEALER.x1, SX]]) for (const w of spanWidths(b - a, hi)) { // the dealership plot (js/venues.js) breaks the row
  if (nx < a) nx = a;
  house(nx + w / 2, -11, w, 9, 9 + (hi % 4) * 1.1, 0, hi, hi === 7 ? 'BITTERBAL & ZO' : bizSign('ne', hi), hi === 9 ? { gable: 'point', color: 0x3e6b48, clock: true, neon: null } : {}); solid(nx, nx + w, -15.5, -6.5);
  if (hi === 4 || hi === 6) HOME_DOORS[hi === 4 ? 1 : 2] = { x: nx + w / 2 + w * 0.28, z: -6.5, facade: true, stand: { x: nx + w / 2 + w * 0.28, z: -5.8 }, face: 0 }; // Eddy's woning (js/woning.js): the street door
  nx += w; hi++;
}
const CULT = { THREE, scene, kit, low: IS_PHONE, solid, lam, signTex }; // (js/cultuur.js) the tricolour and the city flag on the kade's north row
dressKade(CULT, streetHouses.filter((h) => h.z === -11));
// back row behind the street (only the roofs show) so nothing looks empty from the camera
// the ophaalbrug at the east end: a white double drawbridge, the Amsterdam kind. Brick abutments, a plank deck, two portals
// with their balance beams and counterweights, chains down to the leaves.
{
  const B_ = BRIDGES[1], bx = (B_.x0 + B_.x1) / 2, W_ = B_.x1 - B_.x0, g = new THREE.Group(); g.position.set(bx, 0, CZ); scene.add(g);
  const white = lam({ color: 0xf4f2ea }), iron = lam({ color: 0x2a2c30 }), brick = lam({ map: tex('brick_red.jpg', 2, 0.5), color: 0x9a7a6a });
  const planks = lam({ map: canvasTex(64, 64, (c) => { c.fillStyle = '#7a5c3e'; c.fillRect(0, 0, 64, 64); for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#6e5236' : '#84654a'; c.fillRect(0, i * 8, 64, 7); } }) });
  planks.map.wrapS = planks.map.wrapT = THREE.RepeatWrapping; planks.map.repeat.set(1, 6);
  for (const s_ of [-1, 1]) {
    box(W_ + 0.6, 1.0, 1.5, brick, 0, -0.5, s_ * 3.05, g); // abutment
    box(W_, 0.12, 3.72, planks, 0, 0.0, s_ * 1.88, g); // one leaf
    box(W_ + 0.1, 0.1, 0.12, iron, 0, 0.02, s_ * 0.02, g, false); // the seam where the leaves meet
    const pz = s_ * 2.75; // the portal
    for (const x of [-W_ / 2 - 0.12, W_ / 2 + 0.12]) {
      box(0.2, 4.7, 0.2, white, x, 2.35, pz, g);
      const br = box(0.1, 1.5, 0.1, white, x, 3.95, pz - s_ * 0.5, g, false); br.rotation.x = s_ * 0.72; // brace up to the beam
      // balance beam: pivots on the portal, the long arm reaches over the water, the short arm carries the counterweight
      const beam = new THREE.Group(); beam.position.set(x, 4.78, pz); beam.rotation.x = s_ * 0.13; g.add(beam);
      box(0.15, 0.2, 5.0, white, 0, 0, -s_ * 0.3, beam);
      const ch = box(0.035, 4.5, 0.035, iron, x * 0.96, 2.4, pz - s_ * 2.55, g, false); ch.rotation.x = s_ * 0.03; // the chain
      for (let z = 0.15; z < 3.7; z += 0.92) box(0.07, 0.95, 0.07, white, x * 0.985, 0.52, s_ * z, g, false); // railing posts
      box(0.07, 0.07, 3.7, white, x * 0.985, 1.0, s_ * 1.88, g, false); box(0.05, 0.05, 3.7, white, x * 0.985, 0.55, s_ * 1.88, g, false);
    }
    box(W_ + 0.64, 0.22, 0.26, white, 0, 4.72, pz, g); // portal head
    const cw = new THREE.Group(); cw.position.set(0, 4.78, pz); cw.rotation.x = s_ * 0.13; g.add(cw); box(W_ + 0.5, 0.5, 0.8, white, 0, -0.05, s_ * 1.95, cw); // counterweight box
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
}
for (let x = -SX, i = 0; x < SX; i++) { const w = 5 + (i % 3); if ((x + w < -34 || x > 26) && (x + w < DEALER.x0 - 2 || x > DEALER.x1 + 2) && (x + w < CLUB.x0 || x > CLUB.x1)) house(x + w / 2, -25.5, w, 9, 10 + (i % 4) * 1.2, 0, i + 7, null, { simple: true }); x += w; } // behind the shed: the bouwkavel (js/loods.js)
// ------------------------------------------------------------------ the laadplein behind De Hal (Tristan 2026-12-06)
// East of the plot, between the kade's back row and the Komijnstraat: a fenced asphalt yard, in through a gap in the garden
// wall. Once De Hal stands, its dock door opens onto it: a dock shelter, bumpers, wheel guides and a painted truck bay. The
// Groothandel truck and the Kaasland Koerier back up here (js/goederen.js), and Johan drives his Miata in this way (js/johan.js).
const YARD = { x0: 11, x1: 26, z0: BZ.wall, z1: -21.4 }, DOCK_Z = -26.6;
const yardDock = new THREE.Group(); yardDock.visible = false; scene.add(yardDock);
let yardWestSol = null;
{
  const K = kit(), D = kit(), Y = 0xf2c31a, W = 0xf4f2ec, GRN = 0x2a4a34, BLK = 0x1a1a1c;
  const asph = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#6a6c70'; g.fillRect(0, 0, w, h); for (let i = 0; i < 3200; i++) { const v = 84 + Math.random() * 46 | 0; g.fillStyle = `rgb(${v},${v},${v + 3})`; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); }
    g.strokeStyle = 'rgba(30,30,32,.35)'; g.lineWidth = 1; for (let i = 0; i < 2; i++) { g.beginPath(); let x = Math.random() * w, y = Math.random() * h; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (Math.random() - 0.5) * 50; y += (Math.random() - 0.5) * 50; g.lineTo(x, y); } g.stroke(); }
    for (let i = 0; i < 1; i++) { g.fillStyle = 'rgba(30,26,22,.16)'; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 10 + Math.random() * 18, 6 + Math.random() * 10, Math.random() * 3, 0, Math.PI * 2); g.fill(); } }); // grit, cracks and oil stains
  asph.wrapS = asph.wrapT = THREE.RepeatWrapping; asph.repeat.set((YARD.x1 - YARD.x0) / 6, (YARD.z1 - YARD.z0) / 6);
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(YARD.x1 - YARD.x0, YARD.z1 - YARD.z0 + 0.4), lam({ map: asph, polygonOffset: true, polygonOffsetFactor: -1 })); pl.rotation.x = -Math.PI / 2; pl.position.set((YARD.x0 + YARD.x1) / 2, 0.05, (YARD.z0 + YARD.z1) / 2 - 0.2); pl.receiveShadow = true; scene.add(pl);
  { const dw = new THREE.Mesh(new THREE.PlaneGeometry(YARD_GATE[1] - YARD_GATE[0], BZ.wall - BZ.pS), lam({ map: asph })); dw.rotation.x = -Math.PI / 2; dw.position.set((YARD_GATE[0] + YARD_GATE[1]) / 2, 0.03, (BZ.wall + BZ.pS) / 2); scene.add(dw); } // the uitrit over the pavement
  // the painted truck bay in front of the dock door, a hatched keep-clear box, arrows from the gate
  for (const dz of [-1.75, 1.75]) K.box(9.5, 0.012, 0.12, Y, YARD.x0 + 4.9, 0.062, DOCK_Z + dz);
  K.box(0.15, 0.012, 3.6, Y, YARD.x0 + 9.6, 0.062, DOCK_Z);
  for (let i = 0; i < 7; i++) K.box(0.1, 0.012, 2.4, Y, YARD.x0 + 10.4 + i * 0.6, 0.062, DOCK_Z - 4.2, 0, 0, 0); // hatching south-east of the bay
  K.box(4.1, 0.012, 0.1, Y, YARD.x0 + 12.2, 0.062, DOCK_Z - 3.0); K.box(4.1, 0.012, 0.1, Y, YARD.x0 + 12.2, 0.062, DOCK_Z - 5.4);
  for (const z of [-42, -36]) { const ax = (YARD_GATE[0] + YARD_GATE[1]) / 2 + 1.2; K.box(0.25, 0.012, 1.6, W, ax, 0.062, z); for (const s of [-1, 1]) K.box(0.22, 0.012, 0.9, W, ax + s * 0.3, 0.062, z + 0.6, -s * 0.6); } // (the lane runs east of De Vulhal) // a V pointing south, to the dock // arrows: in from the Komijnstraat
  // the fence: dark green steel bars between posts (open where the hall wall is, once it stands)
  const fence = (k, x0, z0, x1, z1) => { const len = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / len, uz = (z1 - z0) / len, ry = Math.atan2(-uz, ux);
    for (let t = 0; t <= len + 0.01; t += 2.5) k.box(0.08, 2.0, 0.08, GRN, x0 + ux * t, 1.0, z0 + uz * t);
    for (const y of [0.2, 1.85]) k.box(len, 0.05, 0.05, GRN, (x0 + x1) / 2, y, (z0 + z1) / 2, ry);
    for (let t = 0.2; t < len; t += 0.22) k.box(0.025, 1.8, 0.025, GRN, x0 + ux * t, 1.0, z0 + uz * t); };
  fence(K, YARD.x1, YARD.z0 + 0.3, YARD.x1, YARD.z1); fence(K, YARD.x0, YARD.z1, YARD.x1, YARD.z1); fence(K, YARD.x0, YARD.z0 + 0.3, YARD.x0, -35.4);
  solid(YARD.x1 - 0.1, YARD.x1 + 0.1, YARD.z0, YARD.z1); solid(YARD.x0, YARD.x1, YARD.z1 - 0.1, YARD.z1 + 0.1); solid(YARD.x0 - 0.1, YARD.x0 + 0.1, YARD.z0, -35.4);
  // the stretch where the hall's east wall will stand: a fence until De Hal is built
  { const g = new THREE.Group(), F = kit(); fence(F, YARD.x0, -35.4, YARD.x0, YARD.z1); const m = F.build(); if (m) g.add(m); scene.add(g); yardWestSol = { g, s: solid(YARD.x0 - 0.1, YARD.x0 + 0.1, -35.4, YARD.z1) }; }
  // the sliding gate, rolled open along the inside of the garden wall, and the yard's sign
  K.box(5.6, 0.08, 0.08, 0x9aa0a4, YARD_GATE[0] - 2.9, 1.9, BZ.wall + 0.45); K.box(5.6, 0.1, 0.1, 0x9aa0a4, YARD_GATE[0] - 2.9, 0.15, BZ.wall + 0.45); for (let t = 0; t < 5.6; t += 0.2) K.box(0.03, 1.75, 0.03, 0x9aa0a4, YARD_GATE[0] - 0.1 - t, 1.02, BZ.wall + 0.45); // rolled open to the west
  for (const x of [YARD_GATE[0] - 0.15, YARD_GATE[1] + 0.15]) K.box(0.3, 2.6, 0.4, 0x8a4a3a, x, 1.3, BZ.wall + 0.15); // brick gate piers
  { const sg = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.7), lam({ map: signTex([{ t: "LAADPLEIN EDDY'S", size: 40 }, { t: 'UITRIT VRIJHOUDEN', size: 26, color: '#c2141e' }], '#f4f2ec', '#1a1a1a', 512, 140) }));
    sg.position.set(YARD_GATE[0] - 2.2, 1.7, BZ.wall - 0.05); sg.rotation.y = Math.PI; scene.add(sg); }
  // ---- the dock door from outside (with De Hal): a black dock shelter, rubber bumpers, yellow wheel guides, bollards, a lamp
  const DX0 = YARD.x0 + 0.08, z0 = DOCK_Z - 2.6, z1 = DOCK_Z + 2.6;
  D.box(0.7, 0.55, z1 - z0 + 0.8, BLK, DX0 + 0.35, 3.85, DOCK_Z); for (const z of [z0 - 0.2, z1 + 0.2]) D.box(0.7, 3.6, 0.4, BLK, DX0 + 0.35, 1.8, z); // the shelter
  for (const z of [z0 + 0.25, z1 - 0.25]) { D.box(0.28, 0.55, 0.3, BLK, DX0 + 0.14, 0.55, z); D.box(0.04, 0.6, 0.36, 0x3a3e44, DX0 + 0.02, 0.55, z); } // bumpers on steel plates
  for (const z of [DOCK_Z - 1.45, DOCK_Z + 1.45]) for (let i = 0; i < 6; i++) D.box(0.8, 0.14, 0.2, i % 2 ? BLK : Y, DX0 + 0.6 + i * 0.8, 0.07, z); // wheel guides
  for (const z of [z0 - 0.75, z1 + 0.75]) { D.cyl(0.12, 0.12, 1.1, Y, DX0 + 0.5, 0.55, z, 10); for (const y of [0.3, 0.75]) D.cyl(0.125, 0.125, 0.1, BLK, DX0 + 0.5, y, z, 10); } // bollards
  D.box(0.9, 0.06, 0.06, 0x3a3e44, DX0 + 0.45, 3.0, z0 - 0.75); D.box(0.22, 0.16, 0.3, 0x3a3e44, DX0 + 0.9, 2.92, z0 - 0.75); // the dock lamp on its arm
  D.box(0.14, 0.42, 0.14, BLK, DX0 + 0.05, 2.2, z1 + 0.75); D.box(0.04, 0.1, 0.1, 0x40ff60, DX0 + 0.13, 2.08, z1 + 0.75); D.box(0.04, 0.1, 0.1, 0x5a1010, DX0 + 0.13, 2.32, z1 + 0.75); // the dock traffic light
  { const sg = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.42), lam({ map: signTex([{ t: 'DOCK 1', size: 52 }], '#f2b21a', '#1a1a1a', 256, 54) })); sg.position.set(DX0 + 0.71, 4.5, DOCK_Z); sg.rotation.y = Math.PI / 2; yardDock.add(sg); }
  { const m = K.build(); if (m) { m.receiveShadow = true; scene.add(m); } const d = D.build(); if (d) yardDock.add(d); }
}
function yardTick(hal) { if (yardDock.visible !== hal) { yardDock.visible = hal; yardWestSol.g.visible = !hal; yardWestSol.s.off = hal; } }
// (the row behind the plot is the Komijnstraat now: js/roam.js builds it)
// the houses across the canal, behind their quay
for (let x = -60, i = 0; x < 60; i++) { const w = 5 + (i % 3); house(x + w / 2, SROW, w, 8, 9 + (i % 4), Math.PI, i + 2, i === 13 ? 'SHOARMA HABIBI' : bizSign('s', i)); x += w; }
for (const [a, b, k0] of [[-SX, -60, 40], [KAASSAN_SPAN.x1, SX, 50]]) { let x = a; spanWidths(b - a, k0).forEach((w, i) => { house(x + w / 2, SROW, w, 8, 9 + ((k0 + i) % 4), Math.PI, k0 + i, null); x += w; }); } // and on along the longer street

await bootStep(30, 'Sweeping out the warehouse…');
// ------------------------------------------------------------------ the warehouse
const WH = { x0: -14, x1: 1, z0: -21, z1: -7, h: 5.2, doorX0: -7, doorX1: -2.5 }; // z0 was -19: two metres deeper from the start (Tristan 2026-11-26), up to the plot; x0 was -11: three metres wider for the kantoor (2026-12-06), taken from the Kapsalon next door
const wh = new THREE.Group(); scene.add(wh);
// painted corrugated sheet (generated so the colour stays bright): mint walls like the outlet sheds
const corrTex = canvasTex(128, 32, (g, w, h) => { for (let x = 0; x < w; x++) { const v = 200 + Math.round(55 * Math.cos(x / w * Math.PI * 16)); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, 0, 1, h); } });
corrTex.wrapS = corrTex.wrapT = THREE.RepeatWrapping; corrTex.repeat.set(6, 1);
const corr = new THREE.MeshStandardMaterial({ map: corrTex, bumpMap: corrTex, bumpScale: 2, color: 0x8ae6da, roughness: 0.6 });
const corrS = new THREE.MeshStandardMaterial({ map: corrTex, bumpMap: corrTex, bumpScale: 2, color: 0x8ae6da, roughness: 0.6, transparent: true });
const whFloor = new THREE.Mesh(new THREE.PlaneGeometry(WH.x1 - WH.x0, WH.z1 - WH.z0), pbr('concrete_floor.jpg', 3, 3, 0xc8c6c0, 0.8, 0.5));
whFloor.rotation.x = -Math.PI / 2; whFloor.position.set((WH.x0 + WH.x1) / 2, 0.03, (WH.z0 + WH.z1) / 2); whFloor.receiveShadow = true; wh.add(whFloor);
// back + side walls
// back wall: a doorway at x -4.6 into the corridor to De Hal (plugged until the hall is built)
box(-5.7 - WH.x0, WH.h, 0.3, corr, (WH.x0 - 5.7) / 2, WH.h / 2, WH.z0, wh); box(WH.x1 + 3.5, WH.h, 0.3, corr, (WH.x1 - 3.5) / 2, WH.h / 2, WH.z0, wh); const backOver = box(2.2, WH.h - 2.6, 0.3, corr, -4.6, 2.6 + (WH.h - 2.6) / 2, WH.z0, wh); // over that doorway: it lifts while Eddy is in De Hal
const backPlug = box(2.2, 2.6, 0.3, corr, -4.6, 1.3, WH.z0, wh);
box(0.3, WH.h, WH.z1 - WH.z0, corr, WH.x0, WH.h / 2, (WH.z0 + WH.z1) / 2, wh);
// east wall: a doorway into Het Hok at z -16.6 (js/woning.js builds the room behind the parking)
box(0.3, WH.h, -17.15 - WH.z0, corr, WH.x1, WH.h / 2, (WH.z0 - 17.15) / 2, wh); box(0.3, WH.h, WH.z1 + 16.05, corr, WH.x1, WH.h / 2, (WH.z1 - 16.05) / 2, wh); box(0.3, WH.h - 2.3, 1.1, corr, WH.x1, 2.3 + (WH.h - 2.3) / 2, -16.6, wh);
solid(WH.x0 - 0.2, -5.7, WH.z0 - 0.3, WH.z0 + 0.15); solid(-3.5, WH.x1 + 0.2, WH.z0 - 0.3, WH.z0 + 0.15);
const backPlugSolid = solid(-5.7, -3.5, WH.z0 - 0.3, WH.z0 + 0.15);
solid(WH.x0 - 0.15, WH.x0 + 0.15, WH.z0, WH.z1);
solid(WH.x1 - 0.15, WH.x1 + 0.15, WH.z0, -17.15); solid(WH.x1 - 0.15, WH.x1 + 0.15, -16.05, WH.z1);
const hokDoorSolid = solid(WH.x1 - 0.15, WH.x1 + 0.15, -17.15, -16.05);
// front (south) wall: low strip always visible, the rest hides when you're inside
const frontHigh = new THREE.Group(); wh.add(frontHigh);
const frontLow = new THREE.Group(); wh.add(frontLow);
function frontWall(x0, x1) {
  box(x1 - x0, WH.h - 0.6, 0.3, corrS, (x0 + x1) / 2, 0.6 + (WH.h - 0.6) / 2, WH.z1, frontHigh);
  box(x1 - x0, 0.6, 0.3, corr, (x0 + x1) / 2, 0.3, WH.z1, frontLow);
  solid(x0, x1, WH.z1 - 0.15, WH.z1 + 0.15);
}
frontWall(WH.x0, WH.doorX0); frontWall(WH.doorX1, WH.x1);
box(WH.doorX1 - WH.doorX0, WH.h - 3.4, 0.3, corrS, (WH.doorX0 + WH.doorX1) / 2, 3.4 + (WH.h - 3.4) / 2, WH.z1, frontHigh);
// roller door
const shutterTex = canvasTex(64, 256, (g, w, h) => { for (let y = 0; y < h; y += 8) { g.fillStyle = y % 16 ? '#8c9298' : '#a8aeb4'; g.fillRect(0, y, w, 8); } });
const shutter = box(WH.doorX1 - WH.doorX0, 3.4, 0.12, lam({ map: shutterTex }), (WH.doorX0 + WH.doorX1) / 2, 1.7, WH.z1 + 0.05, wh);
const shutterSolid = solid(WH.doorX0, WH.doorX1, WH.z1 - 0.15, WH.z1 + 0.15);
// once De Hal takes the trucks, the roller door goes: the opening is closed with sheet and an ordinary steel door (Tristan 2026-11-27)
const doorOnly = { on: false, high: new THREE.Group(), low: new THREE.Group(), sols: [] };
{ const cx = (WH.doorX0 + WH.doorX1) / 2, dw = 0.65; frontHigh.add(doorOnly.high); frontLow.add(doorOnly.low);
  for (const [x0, x1] of [[WH.doorX0, cx - dw], [cx + dw, WH.doorX1]]) { box(x1 - x0, 3.4 - 0.6, 0.3, corrS, (x0 + x1) / 2, 0.6 + (3.4 - 0.6) / 2, WH.z1, doorOnly.high); box(x1 - x0, 0.6, 0.3, corr, (x0 + x1) / 2, 0.3, WH.z1, doorOnly.low); doorOnly.sols.push(Object.assign(solid(x0, x1, WH.z1 - 0.15, WH.z1 + 0.15), { off: true })); }
  box(dw * 2, 3.4 - 2.25, 0.3, corrS, cx, 2.25 + (3.4 - 2.25) / 2, WH.z1, doorOnly.high); box(dw * 2 + 0.2, 0.12, 0.36, lam({ color: 0x3a3e44 }), cx, 2.25, WH.z1, doorOnly.high, false); for (const s of [-1, 1]) box(0.1, 2.25, 0.36, lam({ color: 0x3a3e44 }), cx + s * (dw + 0.05), 1.125, WH.z1, doorOnly.low, false);
  { const leaf = box(0.06, 2.15, dw * 2 - 0.1, lam({ color: 0x4a6a8a }), cx - dw + 0.06, 1.08, WH.z1 + dw - 0.1, doorOnly.low, false); leaf.userData.leaf = true; } // standing open, against the wall
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.42), lam({ map: signTex([{ t: 'GOEDEREN → DE HAL', size: 44 }], '#f2c31a', '#1a1a1a', 512, 98) })); pl.position.set(cx + 2.0, 2.0, WH.z1 + 0.17); doorOnly.high.add(pl);
  doorOnly.high.visible = doorOnly.low.visible = false; }
dressLoods(CULT, WH, wh); // (2026-12-24) vlaggenlijnen under the roof, the tricolour and the city flag on the back wall, Delfts blauw (js/cultuur.js)
function shedFront(on) { if (doorOnly.on === on) return; doorOnly.on = on; doorOnly.high.visible = doorOnly.low.visible = on; for (const s of doorOnly.sols) s.off = !on; }
// ---- the doorbell (Tristan 2026-11-27): people from the street do not walk into Eddy's warehouse. Whoever is headed for
// him stops on the threshold and rings; Eddy opens the door (E inside, by the door) or lets it ring.
const deurbel = { who: null, t: 0, cd: 0, angry: false };
function ringBell(who, angry) {
  deurbel.who = who; deurbel.t = 14; deurbel.angry = !!angry; if (deurbel.cd > 0) return; deurbel.cd = angry ? 1.6 : 7;
  beep(784, 0.22, 'sine', 0.07); setTimeout(() => beep(622, 0.45, 'sine', 0.07), 240); if (angry) { setTimeout(() => beep(784, 0.2, 'sine', 0.07), 520); setTimeout(() => beep(622, 0.4, 'sine', 0.07), 740); }
  if (isInside(player.position) && !state.inDialogue) toast('DING DONG', angry ? `${who}: on the deurbel, and on the door with a flat hand. Open it, or sit it out.` : `${who} is at the door. Open it (E by the door), or let it ring.`, 3.5);
}
// p: a world position (changed in place when it is inside the walls). Returns true when the visitor was stopped at the door.
function keepOut(p, who, wantsIn, angry) {
  if (!(p.x > WH.x0 - 0.2 && p.x < WH.x1 + 0.2 && p.z > WH.z0 - 0.2 && p.z < WH.z1 + 0.35)) return false;
  p.z = WH.z1 + 0.8; p.x = Math.max(WH.doorX0 + 0.5, Math.min(WH.doorX1 - 0.5, p.x));
  if (wantsIn && isInside(player.position)) ringBell(who, angry);
  return true;
}
{ const plate = box(0.14, 0.2, 0.05, lam({ color: 0xd8b040 }), WH.doorX1 + 0.45, 1.35, WH.z1 + 0.18, frontLow, false); box(0.05, 0.05, 0.03, lam({ color: 0x1a1a1a }), 0, 0, 0.035, plate, false);
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.16), lam({ map: signTex([{ t: 'BELLEN A.U.B.', size: 40 }], '#f2ead8', '#3a2412', 256, 82) })); pl.position.set(WH.doorX1 + 0.45, 1.62, WH.z1 + 0.17); frontLow.add(pl); }
// sign
const sign = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 1.35), lam({ map: signFace(canvasTex, 'zn', 1024, 182) })); // Eddy & Zn, then Eddy's (updateKangoo)
sign.position.set((WH.doorX0 + WH.doorX1) / 2, 4.25, WH.z1 + 0.2); frontHigh.add(sign);
// roof (hidden while inside)
const roof = new THREE.Group(); wh.add(roof); let whRoofK = 1; const WH_ROOF_BOX = new THREE.Box3(new THREE.Vector3(WH.x0 - 0.4, 0.5, WH.z0 - 0.4), new THREE.Vector3(WH.x1 + 0.4, WH.h + 1.6, WH.z1 + 0.4)), WH_ROOF_HIT = new THREE.Vector3(); // the shed (roof and corrugated walls) fades out of the chase cam's way (tick)
const roofMesh = box(WH.x1 - WH.x0 + 0.8, 0.25, WH.z1 - WH.z0 + 0.8, lam({ map: tex('roof_rust.jpg', 4, 4), color: 0xa08070 }), (WH.x0 + WH.x1) / 2, WH.h + 0.1, (WH.z0 + WH.z1) / 2, roof);
for (let i = 0; i < 2; i++) box(1.2, 0.5, 1.2, lam({ color: 0x8a8f94 }), WH.x0 + 3 + i * 6, WH.h + 0.45, -13, roof);
// sawtooth front parapet (like the outlet sheds), white trim + pink neon along the teeth
{
  const teeth = 5, tw = (WH.x1 - WH.x0) / teeth, th = 1.6;
  const ss = new THREE.Shape(); ss.moveTo(WH.x0, 0);
  for (let i = 0; i < teeth; i++) { ss.lineTo(WH.x0 + i * tw + tw * 0.78, th); ss.lineTo(WH.x0 + (i + 1) * tw, 0); }
  const saw = new THREE.Mesh(new THREE.ExtrudeGeometry(ss, { depth: 0.3, bevelEnabled: false }), new THREE.MeshStandardMaterial({ map: corrTex, color: 0xff7a68, roughness: 0.6 }));
  saw.position.set(0, WH.h, WH.z1 - 0.15); saw.castShadow = true; roof.add(saw);
  const white = lam({ color: 0xf6f4ee }), pink = new THREE.MeshBasicMaterial({ color: 0xe8862c });
  for (let i = 0; i < teeth; i++) {
    const a = [WH.x0 + i * tw, WH.h], b = [WH.x0 + i * tw + tw * 0.78, WH.h + th], c = [WH.x0 + (i + 1) * tw, WH.h];
    for (const [p, q, m, t, dz] of [[a, b, white, 0.18, 0.2], [b, c, white, 0.18, 0.2], [a, b, pink, 0.07, 0.3], [b, c, pink, 0.07, 0.3]]) {
      const e = box(Math.hypot(q[0] - p[0], q[1] - p[1]), t, 0.08, m, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, WH.z1 + dz, roof, false); e.rotation.z = Math.atan2(q[1] - p[1], q[0] - p[0]);
    }
  }
  for (const x of [WH.x0, WH.x1]) box(0.22, WH.h, 0.22, white, x, WH.h / 2, WH.z1 + 0.05, frontLow, false);
  graffiti(frontLow, -9.2, 0.75, WH.z1 + 0.17, 1, 2.6); graffiti(frontLow, -0.7, 0.75, WH.z1 + 0.17, 4, 2.0);
  poster(frontHigh, -10.2, 2.2, WH.z1 + 0.17, 5); poster(frontHigh, -12.8, 2.3, WH.z1 + 0.17, 2, 0.03); graffiti(frontLow, -12.4, 0.75, WH.z1 + 0.17, 3, 1.8); poster(frontHigh, -9.4, 2.25, WH.z1 + 0.17, 0, 0.05); poster(frontHigh, 0.2, 2.2, WH.z1 + 0.17, 1, -0.04);
  neonTube(frontHigh, WH.x0 + 0.3, 3.85, WH.doorX0 - 0.3, 3.85, WH.z1 + 0.22, 0xf2c14e); neonTube(frontHigh, WH.doorX1 + 0.3, 3.85, WH.x1 - 0.3, 3.85, WH.z1 + 0.22, 0xf2c14e);
  box(WH.x1 - WH.x0 + 0.2, 0.2, 0.25, white, (WH.x0 + WH.x1) / 2, WH.h - 0.05, WH.z1 + 0.06, frontHigh, false);
}
// interior lights
const inLight1 = new THREE.PointLight(0xfff0d0, 0, 16, 1.5); inLight1.position.set(-9, 4.2, -15); wh.add(inLight1);
const inLight2 = new THREE.PointLight(0xfff0d0, 0, 16, 1.5); inLight2.position.set(-3, 4.2, -14); wh.add(inLight2);
for (const x of [-9, -3]) box(2.4, 0.1, 0.25, lam({ color: 0xffffff, emissive: 0xfff6d8 }), x, 4.7, -13, roof, false);
// shelves along the back
const backShelf = { meshes: [], sol: null }; // the first one makes way for the door into De Hal (js/loods.js)
for (let i = 0; i < 2; i++) {
  const sx = -4.6 + i * 3.9, ms = []; // (fixed x: the first one makes way for De Hal's door at x -4.6)
  { const SK = meubelKit(kit()); SK.at(sx, WH.z0 + 0.8, 0, () => SK.rack(3.6, { h: 2.1, d: 0.95, col: 0x8a5a30, wood: true, goods: [0xe8a020, 0xc8402e, 0x6a7a2a, 0xb98d5c], seed: 31 + i * 8 })); const sm = SK.build(); wh.add(sm); ms.push(sm); } // wooden racking with Pa's old stock on it
  const so = solid(sx - 1.8, sx + 1.8, WH.z0, WH.z0 + 1.35);
  if (i === 0) { backShelf.meshes = ms; backShelf.sol = so; }
}
// ------------------------------------------------------------------ De Loods, laid out (Tristan 2026-11-26)
// The floor says what goes where: goods come in through the roller door (LAADZONE), stand on the pallets along the east wall
// (OPSLAG), are mixed at the back (MENGERIJ, with the mill beside it), bagged by the door (INPAK) and go out again. The west
// wall is for the racking, the back corner is the office, and the Naknikim have lockers. Every upgrade that is not there yet
// has its outline and its name stencilled on the concrete in white, so Eddy can see where it will stand.
const OFFICE = { x0: WH.x0, x1: -7.4, z0: WH.z0, z1: -17.0, doorX0: -9.4, doorX1: -8.3, h: 2.55 }; // Het Kantoor, the glazed office in the back-west corner (built at the end of this block)
const kantoor = new THREE.Group(); scene.add(kantoor);
const whZones = []; // { g, done() }: the outline of something still to come
const whPaint = {}; // floor paint that moves with its machine
{
  const K = meubelKit(kit()), Y = 0xf2c31a, WHT = 0xf4f2ec, DADO = 0x3f8f86;
  const liner = (KK) => (x0, z0, x1, z1, c = Y, w = 0.09) => KK.box(Math.abs(x1 - x0) + w, 0.012, Math.abs(z1 - z0) + w, c, (x0 + x1) / 2, 0.042, (z0 + z1) / 2);
  const rectOf = (ln) => (x0, z0, x1, z1, c, dash) => { if (!dash) { ln(x0, z0, x1, z0, c); ln(x0, z1, x1, z1, c); ln(x0, z0, x0, z1, c); ln(x1, z0, x1, z1, c); return; }
    for (let x = x0; x < x1 - 0.05; x += 0.5) { ln(x, z0, Math.min(x1, x + 0.28), z0, c); ln(x, z1, Math.min(x1, x + 0.28), z1, c); } for (let z = z0; z < z1 - 0.05; z += 0.5) { ln(x0, z, x0, Math.min(z1, z + 0.28), c); ln(x1, z, x1, Math.min(z1, z + 0.28), c); } };
  const stencil = (text, x, z, w, col = '#f2c31a', parent = wh, ry = 0) => {
    const t = canvasTex(256, 56, (g, cw, ch) => { g.clearRect(0, 0, cw, ch); g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; let fs = 40; g.font = `900 ${fs}px Arial Black, Impact, sans-serif`; while (g.measureText(text).width > cw - 10 && fs > 10) { fs -= 2; g.font = `900 ${fs}px Arial Black, Impact, sans-serif`; } g.fillText(text, cw / 2, ch / 2 + 2); });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 56 / 256), lam({ map: t, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.rotation.z = ry; m.position.set(x, 0.046, z); parent.add(m); return m; };
  const line = liner(K), rect = rectOf(line);
  // LAADZONE: yellow hatching inside the roller door, keep it clear
  // OPSLAG: the pallet places along the east wall
  rect(-1.2, -15.8, WH.x1 - 0.25, -9.15, Y); stencil('OPSLAG', -1.62, -12.45, 2.6, '#f2c31a', wh, Math.PI / 2);
  // MENGERIJ: the mixer at the back
  // (the MENGERIJ and INPAK paint are their own groups: they go along when Eddy moves the mixer or the packing, js/inrichten.js)
  for (const [k, fn] of [['mixer', (r, st, g) => { r(-4.15, -17.0, -1.38, -14.25, 0xe8862c); st('MENGERIJ', -2.76, -13.9, 2.4, '#e8862c', g); }], ['pack', (r, st, g) => { r(-1.55, -9.0, WH.x1 - 0.25, -7.4, 0x3aa0ff); st('INPAK', -2.2, -8.2, 1.4, '#3aa0ff', g, Math.PI / 2); }]]) {
    const g = new THREE.Group(), PK = kit(); wh.add(g); fn(rectOf(liner(PK)), stencil, g); const m = PK.build(); if (m) g.add(m); whPaint[k] = g; }
  // INPAK: bagging by the door, so the bags leave the way the vaten came
  // KANTOOR: a real office now (2026-12-06), the glazed room in the back-west corner (built below, after the zones)
  // the Naknikim's corner on the west wall: lockers, a bench, the time clock (moved with the wall, 3 m west, 2026-12-06)
  for (let i = 0; i < 3; i++) { const z = -12.7 + i * 0.56; K.box(0.5, 1.9, 0.52, [0x2f62b8, 0x2a58a6, 0x2f62b8][i], WH.x0 + 0.45, 0.95, z); for (let v = 0; v < 3; v++) K.box(0.02, 0.02, 0.3, 0x1a2a4a, WH.x0 + 0.71, 1.6 + v * 0.07, z); K.box(0.03, 0.1, 0.04, 0xd8d8d8, WH.x0 + 0.71, 1.0, z + 0.16); }
  solid(WH.x0 + 0.15, WH.x0 + 0.73, -13.0, -11.28);
  K.box(0.4, 0.06, 1.5, 0x7a5a3a, WH.x0 + 0.5, 0.45, -10.4); for (const dz of [-0.6, 0.6]) K.box(0.36, 0.45, 0.06, 0x3a3e44, WH.x0 + 0.5, 0.225, -10.4 + dz); solid(WH.x0 + 0.2, WH.x0 + 0.72, -11.2, -9.6);
  K.box(0.06, 0.4, 0.3, 0x3a3e44, WH.x0 + 0.2, 1.5, -13.5); K.box(0.02, 0.12, 0.2, 0x40ff60, WH.x0 + 0.24, 1.58, -13.5); stencil('NAKNIKIM', WH.x0 + 1.45, -12.15, 1.9, '#9ad0ff', wh, Math.PI / 2);
  // safety: a painted band round the walls, an extinguisher and a first aid box by the door, a mirror for the heftruck some day
  for (const [x0, x1] of [[WH.x0 + 0.2, -5.75], [-3.45, WH.x1 - 0.2]]) K.box(x1 - x0, 1.0, 0.04, DADO, (x0 + x1) / 2, 0.5, WH.z0 + 0.18);
  K.box(0.04, 1.0, WH.z1 - WH.z0 - 0.4, DADO, WH.x0 + 0.18, 0.5, (WH.z0 + WH.z1) / 2); for (const [z0, z1] of [[WH.z0 + 0.2, -17.2], [-16.0, WH.z1 - 0.2]]) K.box(0.04, 1.0, z1 - z0, DADO, WH.x1 - 0.18, 0.5, (z0 + z1) / 2);
  K.cyl(0.085, 0.085, 0.42, 0xd8202a, -2.15, 0.95, WH.z1 - 0.32, 10); K.cyl(0.03, 0.05, 0.1, 0x1a1a1a, -2.15, 1.21, WH.z1 - 0.32, 8); K.box(0.3, 0.3, 0.02, 0xd8202a, -2.15, 1.75, WH.z1 - 0.2);
  K.box(0.36, 0.3, 0.12, 0xf4f2ec, -9.1, 1.5, WH.z1 - 0.24); K.box(0.16, 0.05, 0.02, 0x2f8a3a, -9.1, 1.5, WH.z1 - 0.31); K.box(0.05, 0.16, 0.02, 0x2f8a3a, -9.1, 1.5, WH.z1 - 0.31); // (west of where the Voorraadrek can stand)
  { const km = K.build(); if (km) { km.receiveShadow = true; wh.add(km); } }
  // ---- still to come: white dashed outlines with the name of the upgrade, gone once it stands there
  const ghost = (done, fn) => { const g = new THREE.Group(), GK = kit(); wh.add(g); fn(rectOf(liner(GK)), (t, x, z, w, ry = 0) => stencil(t, x, z, w, '#f4f2ec', g, ry)); const m = GK.build(); if (m) g.add(m); whZones.push({ g, done }); };
  const has = (id) => !!(loods && loods.has(id));
  ghost(() => !!(loods && loods.ensure().racks > 0), (r, s) => { r(WH.x0 + 0.2, -16.7, WH.x0 + 1.35, -13.4, WHT, true); s('PALLETSTELLING', WH.x0 + 1.7, -15.05, 2.6, Math.PI / 2); }); // js/loods.js BAYS[0], against the west wall
  ghost(() => has('menger1') || has('hal'), (r, s) => { r(-3.95, -16.75, -1.6, -15.2, WHT, true); s('MENGMACHINE', -2.76, -17.3, 2.3); }); // with De Hal the machines go onto the hall floor
  ghost(() => has('molen'), (r, s) => { r(-7.25, -15.85, -5.35, -13.95, WHT, true); s('KRUIDENMOLEN', -6.3, -13.6, 2.3); });
  ghost(() => has('inpak') || has('hal'), (r, s) => { r(-1.3, -8.8, WH.x1 - 0.45, -7.6, WHT, true); s('INPAKMACHINE', -0.4, -9.25, 2.1); });
  ghost(() => has('hal'), (r, s) => { r(-5.65, WH.z0 + 0.25, -3.55, -19.7, WHT, true); s('DEUR NAAR DE HAL', -4.6, -19.4, 2.6); });
  ghost(() => has('roldeur') || has('hal'), (r, s) => { s('STALEN ROLDEUR', (WH.doorX0 + WH.doorX1) / 2, WH.z1 - 0.7, 2.6); });
  // the Laadzone is only there while the trucks stop at the shed (js/goederen.js): with De Hal built the floor is free
  { const g = new THREE.Group(), GK = kit(), ln = liner(GK), rc = rectOf(ln); wh.add(g); rc(WH.doorX0 + 0.1, -9.4, WH.doorX1 - 0.1, WH.z1 - 0.35, Y); for (let i = 0; i < 6; i++) GK.box(2.5, 0.012, 0.1, Y, WH.doorX0 + 0.75 + i * 0.6, 0.042, -8.38, 0.9); stencil('LAADZONE', (WH.doorX0 + WH.doorX1) / 2, -9.75, 2.6, '#f2c31a', g); const m = GK.build(); if (m) g.add(m); whZones.push({ g, done: () => has('hal') }); }
  // ...and with De Hal built it is used (Tristan 2026-11-27): west of the new door a bay of racking can go up (the Voorraadrek,
  // js/loods.js bay 13), east of it the Naknikim get a koffiehoek: a counter with the machine, a little table, two stools
  ghost(() => !has('hal') || has('voorrek'), (r, s) => { r(-8.4, -8.45, -5.6, -7.3, WHT, true); s('VOORRAADREK', -7.0, -8.85, 2.2); });
  { const g = new THREE.Group(), GK = meubelKit(kit()); wh.add(g);
    GK.box(1.25, 0.88, 0.52, 0xf4f2ec, -3.2, 0.44, -7.45); GK.box(1.31, 0.05, 0.58, 0x7a5a3a, -3.2, 0.905, -7.45); GK.box(1.2, 0.08, 0.02, 0x3a3e44, -3.2, 0.08, -7.18 - 0.0); // the counter, a wooden top
    GK.box(0.34, 0.5, 0.34, 0x2a2a2c, -3.55, 1.18, -7.42); GK.box(0.26, 0.12, 0.02, 0xd8202a, -3.55, 1.32, -7.24); GK.box(0.1, 0.05, 0.1, 0x8a8e94, -3.55, 1.0, -7.32); GK.cyl(0.04, 0.035, 0.08, 0xf4f2ec, -3.55, 0.97, -7.3, 10); // the machine and a cup under it
    for (const [dx, c] of [[-0.05, 0xf2c31a], [0.1, 0xf4f2ec], [0.25, 0x2f62b8]]) GK.cyl(0.04, 0.035, 0.09, c, -3.0 + dx, 0.975, -7.5, 10); GK.box(0.3, 0.2, 0.2, 0xb08a5a, -2.75, 1.03, -7.45); // mugs, a box of sugar
    GK.cyl(0.36, 0.36, 0.04, 0x7a5a3a, -3.15, 0.74, -8.6, 16); GK.cyl(0.05, 0.05, 0.72, 0x3a3e44, -3.15, 0.36, -8.6, 8); GK.cyl(0.24, 0.24, 0.03, 0x3a3e44, -3.15, 0.02, -8.6, 12); GK.cyl(0.045, 0.04, 0.09, 0xf4f2ec, -3.05, 0.805, -8.5, 10); // the table, a mug left on it
    for (const dx of [-0.62, 0.62]) GK.at(-3.15 + dx, -8.6, 0, () => GK.stool({ h: 0.52, col: 0xd8202a }));
    stencil('KOFFIE', -3.15, -9.25, 1.1, '#f4f2ec', g);
    const m = GK.build(); if (m) { m.castShadow = true; g.add(m); }
    whZones.push({ g, done: () => !has('hal'), sols: [solid(-3.85, -2.55, -7.75, -7.15), solid(-3.95, -2.35, -8.95, -8.25)] }); }
  // With De Hal built the line stands on the hall floor (js/productie.js), so the MENGERIJ and INPAK paint in the shed go, and
  // their floor gets a new use (2026-12-05): the old Mengerij is where the kade orders wait in rolcontainers for the 13
  // shopkeepers of the Kipkruidenkade (js/winkels.js), and the old Inpak corner by the door holds the leeggoed: empty vaten
  // going back to the Groothandel, the steekwagen and a spare pallet truck.
  for (const k of ['mixer', 'pack']) whZones.push({ g: whPaint[k], done: () => has('hal') });
  { const g = new THREE.Group(), GK = kit(), ln = liner(GK), rc = rectOf(ln); wh.add(g);
    const BLUE = 0x2a5aa8, STEEL = 0x9aa2aa, DARK = 0x2a2c30;
    // KADE-ORDERS: three rolcontainers in a row, wire cages on castors, blue bags inside with a white order slip
    rc(-2.95, -16.95, -1.65, -14.25, Y); stencil('KADE-ORDERS', -3.65, -15.6, 2.4, '#f2c31a', g, Math.PI / 2);
    [[-16.45, 5], [-15.6, 3], [-14.75, 6]].forEach(([z, nb], ci) => { const x = -2.3;
      GK.box(0.8, 0.05, 0.7, STEEL, x, 0.14, z); for (const dx of [-0.34, 0.34]) for (const dz of [-0.29, 0.29]) GK.cyl(0.05, 0.05, 0.05, DARK, x + dx, 0.06, z + dz, 8, Math.PI / 2);
      for (const dz of [-0.33, 0.33]) { for (let v = 0; v < 6; v++) GK.box(0.015, 1.55, 0.015, STEEL, x - 0.38 + v * 0.152, 0.94, z + dz); for (const hy of [0.45, 0.9, 1.35, 1.7]) GK.box(0.8, 0.015, 0.015, STEEL, x, hy, z + dz); }
      for (let v = 0; v < 5; v++) GK.box(0.015, 1.55, 0.015, STEEL, x - 0.38, 0.94, z - 0.3 + v * 0.15); for (const hy of [0.45, 0.9, 1.35, 1.7]) GK.box(0.015, 0.015, 0.68, STEEL, x - 0.38, hy, z); // the back panel faces the wall side
      GK.box(0.6, 0.02, 0.62, STEEL, x, 0.92, z); // the middle shelf
      for (let b = 0; b < nb; b++) { const lv = b < 3 ? 0 : 1, sl = b % 3, by = lv ? 1.06 : 0.28, bz = z - 0.2 + sl * 0.2; GK.box(0.46, 0.26, 0.17, BLUE, x + 0.02, by, bz, (b * 0.13) % 0.2 - 0.1); GK.box(0.14, 0.1, 0.005, 0xf4f2ec, x + 0.12, by + 0.03, bz + 0.088); }
      GK.box(0.12, 0.16, 0.005, [0xffe08a, 0xf4f2ec, 0x9ad0ff][ci], x + 0.25, 1.55, z + 0.34); }); // the shop's order slip, clipped to the cage
    // LEEGGOED: empty vaten, lids off (a pale fibre bottom inside the rim), back to the Groothandel on the next truck; the steekwagen; a spare pallet truck
    rc(-1.45, -8.95, WH.x1 - 0.3, -7.45, WHT); stencil('LEEGGOED', -0.35, -9.25, 1.7, '#f4f2ec', g);
    for (const [vx, vz, st] of [[-0.95, -8.55, 2], [-0.4, -8.55, 1], [-0.95, -7.95, 1], [-0.4, -7.95, 2], [0.15, -8.55, 1]]) for (let k = 0; k < st; k++) { GK.cyl(0.27, 0.25, 0.8, [0x8a6a3a, 0x9a7a48][(k + Math.round(vx * 10)) % 2], vx, 0.4 + k * 0.12, vz, 14); GK.cyl(0.275, 0.275, 0.02, 0x6a4a26, vx, 0.8 + k * 0.12, vz, 14); GK.cyl(0.22, 0.22, 0.02, 0xc8a878, vx, 0.805 + k * 0.12, vz, 14); }
    GK.box(0.5, 0.03, 0.18, DARK, 0.45, 0.04, -7.75); for (const dx of [-0.2, 0.2]) GK.box(0.035, 1.2, 0.035, 0xd8202a, 0.45 + dx, 0.62, -7.62, 0, -0.18); GK.box(0.44, 0.035, 0.035, 0xd8202a, 0.45, 1.18, -7.52); for (const dx of [-0.25, 0.25]) GK.cyl(0.11, 0.11, 0.06, DARK, 0.45 + dx, 0.11, -7.6, 10, 0, 0, Math.PI / 2); // the steekwagen, leaning on the front wall
    const m = GK.build(); if (m) { m.castShadow = true; g.add(m); }
    whZones.push({ g, done: () => !has('hal'), sols: [solid(-2.75, -1.85, -16.85, -14.35), solid(-1.25, 0.45, -8.85, -7.65)] }); }
  // ---------------------------------------------------------------- Het Kantoor (Tristan 2026-12-06): a real office from day one
  // A glazed kantoorunit in the back-west corner of the loods, on the three metres the Kapsalon gave up: white sandwich panel to
  // hip height, glass above, aluminium posts, the door always open. Eddy's Kaasdows XL desk stays where it always stood (the
  // tutorial points at it); next to it Shooki's desk, where he sits with his coffee whenever he is not out with the Kangoo
  // (js/npcs.js SHOOKI_LOODS), two visitor chairs, the koffieautomaat, a filing cabinet and a plant. One kit mesh and one
  // glass mesh: two draw calls, culled with the rest of the interior while Eddy is outside (whCull).
  {
    const O = OFFICE, OK = meubelKit(kit()), OG = kit(), PANEL = 0xeeebe2, ALU = 0xb4b8bc, KICK = 0x3a3e44, WOOD = 0xb88a5a, DARK = 0x2a2c30, GLASS = 0xcfe8f2;
    // a run of partition from (x0, z0) to (x1, z1), straight along x or z
    const run = (x0, z0, x1, z1) => { const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0), len = Math.abs(alongX ? x1 - x0 : z1 - z0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, T = 0.08;
      const bx = (l, h, c, y, k = OK, t = T) => (alongX ? k.box(l, h, t, c, cx, y, cz) : k.box(t, h, l, c, cx, y, cz));
      bx(len, 0.1, KICK, 0.05, OK, T + 0.02); bx(len, 0.8, PANEL, 0.5); bx(len, 0.06, ALU, 0.92, OK, T + 0.04); bx(len, 0.08, ALU, O.h, OK, T + 0.04); bx(len, O.h - 0.99, GLASS, (0.95 + O.h - 0.04) / 2, OG, 0.03);
      const n = Math.max(1, Math.round(len / 1.2)); for (let i = 0; i <= n; i++) { const t = i / n; OK.box(0.07, O.h, 0.07, ALU, x0 + (x1 - x0) * t, O.h / 2, z0 + (z1 - z0) * t); }
      solid(Math.min(x0, x1) - (alongX ? 0 : 0.06), Math.max(x0, x1) + (alongX ? 0 : 0.06), Math.min(z0, z1) - (alongX ? 0.06 : 0), Math.max(z0, z1) + (alongX ? 0.06 : 0)); };
    run(O.x0 + 0.16, O.z1, O.doorX0, O.z1); run(O.doorX1, O.z1, O.x1, O.z1); run(O.x1, O.z0 + 0.16, O.x1, O.z1);
    // the door frame, glass over it, and the leaf standing open against the inside of the partition
    OK.box(O.doorX1 - O.doorX0 + 0.14, 0.12, 0.12, ALU, (O.doorX0 + O.doorX1) / 2, 2.15, O.z1); OG.box(O.doorX1 - O.doorX0, O.h - 2.25, 0.03, GLASS, (O.doorX0 + O.doorX1) / 2, (2.21 + O.h) / 2, O.z1);
    OK.box(0.05, 2.08, 1.0, ALU, O.doorX0 + 0.06, 1.05, O.z1 - 0.55); OK.box(0.06, 0.04, 0.16, DARK, O.doorX0 + 0.11, 1.0, O.z1 - 0.95);
    // the floor inside: grey carpet tiles over the concrete, Oma's kilim on top (it moved in from the old painted corner)
    OK.box(O.x1 - O.x0 - 0.3, 0.012, O.z1 - O.z0 - 0.3, 0x6a6e74, (O.x0 + O.x1) / 2, 0.038, (O.z0 + O.z1) / 2, 0, 0, 0, M_CLOTH);
    OK.box(4.4, 0.02, 2.5, 0x9a2a2a, -10.8, 0.048, -19.0, 0, 0, 0, M_CLOTH); OK.box(4.0, 0.022, 2.1, 0xc8a05a, -10.8, 0.05, -19.0, 0, 0, 0, M_CLOTH); OK.box(3.4, 0.024, 1.5, 0x7a1f24, -10.8, 0.052, -19.0, 0, 0, 0, M_CLOTH); for (const dx of [-1.2, 0, 1.2]) { OK.box(0.62, 0.026, 0.62, 0xc8a05a, -10.8 + dx, 0.0535, -19.0, Math.PI / 4, 0, 0, M_CLOTH); OK.box(0.5, 0.026, 0.5, 0xe8d8b0, -10.8 + dx, 0.0555, -19.0, Math.PI / 4, 0, 0, M_CLOTH); OK.box(0.2, 0.026, 0.2, 0x2a5a4a, -10.8 + dx, 0.0575, -19.0, Math.PI / 4, 0, 0, M_CLOTH); }
    // the pin board (Inrichten: js/inrichten.js) over Eddy's desk, the clock
    OK.box(1.7, 1.0, 0.05, 0xb08a5a, -9.1, 1.9, WH.z0 + 0.19, 0, 0, 0, M_JUTE); OK.box(1.8, 0.07, 0.07, 0x5a3a22, -9.1, 2.42, WH.z0 + 0.2); for (const [dx, dy, c] of [[-0.5, 0.2, 0xf4f2ec], [0.1, 0.25, 0xffe08a], [0.5, -0.1, 0xf4f2ec], [-0.2, -0.25, 0xff9a8a], [0.55, 0.3, 0x9ad0ff]]) OK.box(0.3, 0.36, 0.01, c, -9.1 + dx, 1.9 + dy, WH.z0 + 0.225);
    OK.cyl(0.24, 0.24, 0.05, 0xf4f2ec, -10.9, 2.55, WH.z0 + 0.19, 18, Math.PI / 2); OK.cyl(0.27, 0.27, 0.03, 0x1a1a1a, -10.9, 2.55, WH.z0 + 0.175, 18, Math.PI / 2); OK.box(0.02, 0.17, 0.01, 0x1a1a1a, -10.9, 2.62, WH.z0 + 0.225); OK.box(0.12, 0.02, 0.01, 0x1a1a1a, -10.85, 2.55, WH.z0 + 0.225);
    // Shooki's desk: a cheap beech one with two phones, a laptop, papers and the shoarma he did not finish
    const SD = { x: -12.4, z: -19.7 };
    OK.box(1.6, 0.05, 0.8, WOOD, SD.x, 0.75, SD.z); for (const dx of [-0.74, 0.74]) OK.box(0.05, 0.73, 0.72, 0x8a8e94, SD.x + dx, 0.37, SD.z); OK.box(1.42, 0.4, 0.03, 0x8a8e94, SD.x, 0.5, SD.z + 0.34);
    OK.box(0.36, 0.02, 0.26, DARK, SD.x - 0.3, 0.785, SD.z - 0.02); OK.box(0.36, 0.24, 0.02, DARK, SD.x - 0.3, 0.9, SD.z + 0.12, 0, 0.3); OK.box(0.32, 0.2, 0.005, 0x3a7ad8, SD.x - 0.3, 0.9, SD.z + 0.108, 0, 0.3); // the laptop, turned to his chair
    for (const [dx, c] of [[0.2, 0x1a1a1e], [0.36, 0xc8c8cc]]) OK.box(0.08, 0.012, 0.15, c, SD.x + dx, 0.782, SD.z + 0.05, dx * 2); // two phones, of course
    OK.box(0.24, 0.07, 0.17, 0xf4f2ec, SD.x + 0.58, 0.81, SD.z - 0.15); OK.box(0.22, 0.02, 0.15, 0xc8783a, SD.x + 0.58, 0.85, SD.z - 0.15); // a shoarma bakje, lid open
    for (let i = 0; i < 3; i++) OK.box(0.21, 0.01, 0.3, 0xf4f2ec, SD.x + 0.05 + i * 0.02, 0.78 + i * 0.01, SD.z - 0.18, i * 0.2);
    solid(SD.x - 0.82, SD.x + 0.82, SD.z - 0.42, SD.z + 0.42);
    // office chairs: a swivel one for Shooki (back to the wall, facing the room), two visitor chairs in front of his desk
    OK.box(0.5, 0.08, 0.48, DARK, SD.x, 0.45, -20.45); OK.box(0.46, 0.55, 0.06, DARK, SD.x, 0.78, -20.69); OK.cyl(0.03, 0.03, 0.36, 0x8a8e94, SD.x, 0.24, -20.45, 6);
    for (let k = 0; k < 5; k++) { const a = k * 1.2566; OK.box(0.05, 0.04, 0.3, 0x8a8e94, SD.x + Math.sin(a) * 0.14, 0.06, -20.45 + Math.cos(a) * 0.14, a); }
    const visitor = (x, z) => { OK.at(x, z, Math.PI, () => OK.chair({ metal: true, col: 0x3a3e44, seat: 0xc2412d }));
      solid(x - 0.24, x + 0.24, z - 0.24, z + 0.24); };
    visitor(-12.85, -18.7); visitor(-11.95, -18.7); // (backs to the door, facing Shooki)
    // de koffieautomaat: a bean-to-cup machine on a low cabinet against the west wall, mugs, a red bag of Douwe Kaasberts
    const CF = { x: WH.x0 + 0.45, z: -18.15 };
    OK.box(0.55, 0.88, 1.2, 0xf4f2ec, CF.x, 0.44, CF.z); OK.box(0.6, 0.04, 1.26, 0x5a5e64, CF.x, 0.9, CF.z); OK.box(0.02, 0.6, 0.02, 0x8a8e94, CF.x + 0.28, 0.5, CF.z - 0.3);
    OK.box(0.36, 0.5, 0.32, DARK, CF.x - 0.02, 1.17, CF.z - 0.25); OK.box(0.02, 0.12, 0.16, 0x9a9ea4, CF.x + 0.17, 1.28, CF.z - 0.25); OK.box(0.02, 0.05, 0.05, 0x40c0ff, CF.x + 0.17, 1.36, CF.z - 0.33); OK.box(0.12, 0.03, 0.14, 0x9a9ea4, CF.x + 0.12, 0.94, CF.z - 0.25); OK.box(0.06, 0.06, 0.06, 0x9a9ea4, CF.x + 0.12, 1.05, CF.z - 0.25); // the machine, its spout and drip tray
    for (const [dz, c] of [[0.05, 0xf2c31a], [0.17, 0xf4f2ec], [0.29, 0x2f62b8]]) { OK.cyl(0.04, 0.035, 0.09, c, CF.x + 0.05, 0.965, CF.z + dz, 10); OK.box(0.012, 0.05, 0.02, c, CF.x + 0.1, 0.965, CF.z + dz); }
    OK.box(0.12, 0.22, 0.17, 0xc8102e, CF.x - 0.12, 1.03, CF.z + 0.4); OK.box(0.13, 0.05, 0.12, 0xf2c31a, CF.x - 0.05, 1.05, CF.z + 0.4); // the coffee bag
    solid(WH.x0 + 0.15, WH.x0 + 0.75, CF.z - 0.63, CF.z + 0.63);
    // a filing cabinet next to Eddy's desk, a big plant in the corner, a framed photo of Pa on the west wall
    OK.box(0.5, 1.3, 0.55, 0x8a8f94, -10.35, 0.65, -20.5); for (let i = 0; i < 3; i++) OK.box(0.3, 0.04, 0.03, 0x3a3e44, -10.35, 0.3 + i * 0.42, -20.21); solid(-10.62, -10.08, -20.8, -20.2);
    OK.at(WH.x0 + 0.47, WH.z0 + 0.47, 0.4, () => OK.plant({ kind: 2, h: 1.6, r: 0.24, pot: 0xc8643a, seed: 5 })); solid(WH.x0 + 0.2, WH.x0 + 0.7, WH.z0 + 0.15, WH.z0 + 0.7);
    OK.box(0.04, 0.6, 0.5, 0x5a3a22, WH.x0 + 0.18, 1.75, -19.9); OK.box(0.01, 0.5, 0.4, 0xd8c8a0, WH.x0 + 0.205, 1.75, -19.9);
    const om = OK.build(); if (om) { om.receiveShadow = true; kantoor.add(om); }
    const og = OG.build(new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.2, roughness: 0.08, metalness: 0.1, depthWrite: false })); if (og) { og.castShadow = og.receiveShadow = false; og.renderOrder = 2; kantoor.add(og); }
    // plates: KANTOOR over the door, and "medewerker van de maand" (guess who) on the glass beside it
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.24), lam({ map: signTex([{ t: 'KANTOOR', size: 46 }], '#f4f2ec', '#1a1a1a', 256, 56) })); pl.position.set((O.doorX0 + O.doorX1) / 2, 2.38, O.z1 + 0.07); kantoor.add(pl);
    const mv = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.3), lam({ map: signTex([{ t: 'MEDEWERKER', size: 30 }, { t: 'VAN DE MAAND', size: 24 }, { t: 'SHOOKI', size: 40, color: '#c2141e' }], '#f2ead8', '#1a1a1a', 256, 180) })); mv.position.set(O.doorX0 - 0.55, 1.45, O.z1 + 0.07); kantoor.add(mv);
    stencil('KANTOOR', (O.doorX0 + O.doorX1) / 2, O.z1 + 0.75, 1.9);
  }
}
function whZoneTick() { for (const q of whZones) { let d = false; try { d = q.done(); } catch (e) { /* the loods is not set up yet */ } if (q.g.visible === d || (q.sols && q.sols[0].off !== d)) { q.g.visible = !d; if (q.sols) for (const s of q.sols) s.off = d; } } } // every frame: six cheap checks
const hokDoor = { leaf: null, pl: null }; // Het Hok: an open doorway while Eddy lives there, a shut storage door after the move
{ const hd = new THREE.Group(); hd.position.set(WH.x1 - 0.17, 0, -16.6); wh.add(hd); box(0.06, 0.12, 1.15, lam({ color: 0xf2ead8 }), 0, 2.3, 0, hd, false);
  const leaf = new THREE.Group(); hd.add(leaf); box(0.07, 2.2, 1.0, lam({ color: 0x6a4a2a }), 0, 1.1, 0, leaf, false); box(0.04, 0.05, 0.14, lam({ color: 0xd8b040 }), -0.05, 1.0, 0.3, leaf, false);
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.2), lam({ map: signTex([{ t: 'HET HOK', size: 38 }], '#d8b040', '#3a2412', 256, 90) })); pl.position.set(-0.05, 2.55, 0); pl.rotation.y = -Math.PI / 2; hd.add(pl);
  hokDoor.leaf = leaf; hokDoor.pl = pl; hokDoor.plOpen = pl.material.map; hokDoor.plShut = signTex([{ t: 'OPSLAG', size: 38 }], '#f2b21a', '#1a1a1a', 256, 90); }
const isInside = (p) => p.x > WH.x0 && p.x < WH.x1 && p.z > WH.z0 && p.z < WH.z1 - 0.1;

// ------------------------------------------------------------------ street props
// street furniture is built into vertex-coloured kits (one draw call each); "clutter" is the optional layer that Simpel hides
const streetKit = kit(), clutterKit = kit(), clutter = new THREE.Group(); scene.add(clutter);
const lampHeadMat = lam({ color: 0xfff4d0, emissive: 0x806a30 }), LAMPS = [];
function lamp(x, z, K = streetKit) { // Amsterdam-style mast: stepped foot, collar rings, a curved arm and a lantern hood
  const dir = z < 0 ? 1 : -1, c = 0x26282c;
  K.cyl(0.16, 0.2, 0.5, c, x, 0.25, z, 10); K.cyl(0.13, 0.13, 0.08, 0x3a3c40, x, 0.54, z, 10);
  K.cyl(0.065, 0.09, 4.2, c, x, 2.65, z, 10); for (const y of [1.6, 3.2]) K.cyl(0.095, 0.095, 0.06, 0x3a3c40, x, y, z, 10);
  K.cyl(0.04, 0.05, 0.75, c, x, 4.85, z + dir * 0.18, 8, -dir * 0.75); K.cyl(0.04, 0.04, 0.55, c, x, 5.06, z + dir * 0.62, 8, -dir * 1.45);
  K.box(0.4, 0.08, 0.5, c, x, 4.98, z + dir * 0.95); K.cyl(0.05, 0.12, 0.16, c, x, 4.88, z + dir * 0.95, 8);
  if (K === streetKit) { box(0.34, 0.1, 0.4, lampHeadMat, x, 4.86, z + dir * 0.95, scene, false); LAMPS.push([x, z]); } else K.box(0.34, 0.1, 0.4, 0xfff4d0, x, 4.86, z + dir * 0.95);
}
for (let x = -66; x <= 78; x += 12) { if (x > DEALER.x0 && x < DEALER.x1) { lamp(x + 6, ROAD.bike1 + 0.2); continue; } lamp(x === 6 ? 10.6 : x, RC - 5.3); lamp(x + 6, ROAD.bike1 + 0.2); }
const BOLLARD_DOME = new THREE.SphereGeometry(0.088, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2);
function bollard(x, z, K = streetKit) { // Amsterdammertje: dark paprika cast iron, three white-cross rings, a domed top
  const c = 0x5a1a14; K.cyl(0.085, 0.11, 0.86, c, x, 0.43, z, 10); K.cyl(0.1, 0.1, 0.05, 0x6a2418, x, 0.62, z, 10); K.cyl(0.095, 0.095, 0.04, 0x6a2418, x, 0.72, z, 10);
  K.geo(BOLLARD_DOME, c, x, 0.86, z); // one dome for them all: a kit only reads it
  for (let k = 0; k < 3; k++) K.box(0.025, 0.07, 0.025, 0xf2efe6, x + 0.09 * Math.cos(k * 2.1), 0.55 - k * 0.1, z + 0.09 * Math.sin(k * 2.1));
}
for (let x = -70; x <= 84; x += 2.6) if (offBridge(x)) bollard(x, ROAD.walk1 + 0.05);
// the far quay: red klinkers, a bluestone edge, Amsterdammertjes along the water, lindens and lamps
wetMats.push(strip(FAR.edge, FAR.front, surface(klinker('red'), 70 * SXK, 2.4, { rough: 0.9, nscale: 1.0, macroAmt: 0.16 }), 0.022).material);
box(SX * 2, 0.14, 0.4, kerbMat, 0, 0.07, FAR.edge + 0.15, scene, false);
for (let x = -70; x <= 84; x += 2.6) if (offBridge(x)) bollard(x, FAR.edge + 0.6);
const FARPOSTS = []; // the lamps and trees on the far quay: the market's stalls stand between them (js/markt.js)
for (let x = -66; x <= 80; x += 24) { lamp(x, FAR.edge + 0.9); FARPOSTS.push(x); if (offBridge(x + 11, 4)) { tree(x + 11, FAR.edge + 1.5, 0.9); FARPOSTS.push(x + 11); } }
// north pavement: a row of Amsterdammertjes along the kerb (not at Eddy's driveway, the zebra or a lamp), green bins in the row
if (!RICH_LOW) for (let x = -SX + 2.4; x <= SX - 2.4; x += 2.4) {
  if ((x > -0.6 && x < 10.8) || (x > DEALER.x0 + 3 && x < DEALER.x1 - 3) || Math.abs(x - (CLUB.x0 + CLUB.x1) / 2) < 2.4 || Math.abs(x + 18) < 2.6 || LAMPS.some(([lx, lz]) => lz < 0 && Math.abs(lx - x) < 0.9)) continue;
  if (Math.round(x / 2.4) % 9 === 4) { // Dutch litter bin: a green drum on a post, a grey lid with a slot
    clutterKit.cyl(0.05, 0.05, 1.0, 0x2a2c2e, x, 0.5, RC - 5.45, 8); clutterKit.cyl(0.24, 0.22, 0.62, 0x2f6a3a, x, 0.72, RC - 5.45, 12); clutterKit.cyl(0.25, 0.25, 0.06, 0x5a5e62, x, 1.05, RC - 5.45, 12); clutterKit.box(0.2, 0.03, 0.04, 0x1a1a1a, x, 1.085, RC - 5.33);
  } else bollard(x, RC - 5.42, clutterKit);
}
// flat street decals: drain gullies by both kerbs, manholes on the lanes, oil under the parked cars (batched per texture)
for (let x = -SX + 4, k = 0; x < SX - 4; x += 11, k++) for (const z of [RC - 4.9, RC + 4.9]) if (Math.abs(x + (k % 2) * 3) < 95) decals.push(['gully', x + (k % 2) * 3, z, 0.95, 0]);
for (const [x, z] of [[-44, RC - 1.5], [-26, RC + 1.4], [-4, RC - 1.5], [24, RC + 1.4], [41, RC - 1.5], [58, RC + 1.5]]) decals.push(['manhole', x, z, 0.9, x]);
{ const r = rng(5); for (let x = -SX + 4; x < SX - 4; x += 5.6) for (const z of [RC - 4, RC + 4]) if (r() < 0.45) decals.push(['oil', x + 2.8 + (r() - 0.5), z + (r() - 0.5) * 0.4, 1.3 + r() * 0.9, r() * 6]); }
{ const r = rng(17); for (let x = -SX + 6; x < SX - 6; x += 4 + r() * 9) { const z = RC + (r() - 0.5) * 4.6; decals.push([r() < 0.4 ? 'patch' : 'crack', x, z, 1.6 + r() * 1.8, r() < 0.5 ? r() * 0.3 : Math.PI / 2 + (r() - 0.5) * 0.3]); } } // road wear at random, never in a repeating tile
function flushDecals() { // one merged quad mesh per decal texture
  const by = {}; for (const d of decals) (by[d[0]] = by[d[0]] || []).push(d); decals.length = 0;
  for (const [kind, list] of Object.entries(by)) {
    const pos = [], uv = [], idx = [];
    list.forEach(([, x, z, size, rot], i) => {
      const sx = kind === 'gully' ? size : size, sz = kind === 'gully' ? size * 0.6 : size, c = Math.cos(rot), sn = Math.sin(rot), y = kind === 'manhole' ? 0.04 : 0.036 + (i % 7) * 0.0004;
      for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const lx = (u - 0.5) * sx, lz = (0.5 - v) * sz; pos.push(x + lx * c - lz * sn, y, z + lx * sn + lz * c); uv.push(u, v); }
      idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
    });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, lam({ map: decal(kind), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.receiveShadow = true; m.renderOrder = 1; scene.add(m);
  }
}
if (!RICH_LOW) for (let x = -60; x <= 60; x += 9) if (offBridge(x, 4)) { const K = clutterKit, z = CZ - 3.85; K.cyl(0.13, 0.15, 0.42, 0x26282c, x, 0.35, z, 10); K.cyl(0.19, 0.19, 0.07, 0x26282c, x, 0.58, z, 10); K.geo(new THREE.TorusGeometry(0.12, 0.025, 6, 12), 0x3a3c40, x, -0.25, CZ - 3.73, 0, 0, 0); } // iron mooring posts, a ring in the quay wall
flushDecals();
{ const m = streetKit.build(); if (m) { scene.add(m); tileMesh(THREE, m, STILE); } const c = clutterKit.build(); if (c) { clutter.add(c); tileMesh(THREE, c, STILE); } }
const ST = { road: wetMats[0], bay: bayMat, paveN: wetMats[3], paveS: wetMats[4], bike: wetMats[5], far: wetMats[6], coping: copingMat };
// ---- free roaming (js/roam.js): one more stretch of the same street, from x = a to b, as a single group.
// Same materials as the home street (so rain, snow and the Graphics setting follow), with the UVs scaled to the piece's
// length; lines, bollards, lamps and lindens go into two kits, so a whole piece is about twenty draw calls.
// streetPieceSteps(): the same street piece in steps, for js/roam.js to spread over frames (one step a frame): first the
// surfaces and every kit part, then the markings/bollards/lamps kit baked in `slices` parts, then the trees and the meshes.
// streetPiece() runs them all at once and gives the identical group.
function streetPiece(a, b) { const sp = streetPieceSteps(a, b, 1); for (const f of sp.steps) f(); return sp.g; }
function streetPieceSteps(a, b, slices = 4) {
  const g = new THREE.Group(), K = kit(), T = kit(); let kb = null, tb = null;
  const steps = [() => { streetPieceParts(g, K, T, a, b); kb = K.buildSteps(slices); tb = T.buildSteps(1); }];
  for (let s = 0; s < slices; s++) steps.push(() => kb.steps[s]());
  steps.push(() => { tb.steps[0](); const km = kb.mesh(), tm = tb.mesh(); if (km) { g.add(km); tileMesh(THREE, km, STILE); } if (tm) { tm.castShadow = true; g.add(tm); tileMesh(THREE, tm, STILE); } }); // a 120 m piece in tiles: only the stretch in view is drawn (playtest F1)
  return { g, steps };
}
function streetPieceParts(g, K, T, a, b) {
  const L = b - a, cx = (a + b) / 2, k = L / (SX * 2);
  const scaleU = (geo) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * k); return geo; };
  const pl = (z0, z1, m, y) => { const p = new THREE.Mesh(scaleU(new THREE.PlaneGeometry(L, z1 - z0)), m); p.rotation.x = -Math.PI / 2; p.position.set(cx, y, (z0 + z1) / 2); p.receiveShadow = true; g.add(p); return p; };
  const bx = (w, h, d, m, y, z) => { const q = new THREE.Mesh(scaleU(new THREE.BoxGeometry(w, h, d)), m); q.position.set(cx, y, z); q.receiveShadow = true; g.add(q); };
  pl(-70, CZ - 3.75, groundMat, 0); pl(CZ + 3.75, 70, groundMat, 0);
  pl(RC - ROAD.lane, RC + ROAD.lane, ST.road, 0.02);
  const segs = baysOf(a, b, a, CROSS), M = CROSS.filter((X) => X > a && X < b), F = createSurface(THREE), off = (x, m) => CROSS.every((X) => Math.abs(x - X) > m); // (2026-12-25) the bays stop at the dwarsstraten, the kerb goes round the corner
  bayStrip(F, a, b, RC - ROAD.lane, RC - 5, segs, { mouths: M, up: 7 + RC - 5 }); bayStrip(F, a, b, RC + ROAD.lane, RC + 5, segs, { back: true }); F.build(g, { road: ST.road, bay: ST.bay, pave: ST.paveN, kerb: kerbMat });
  pl(-7, RC - 5.2, ST.paveN, 0.012); pl(ROAD.bike1, ROAD.walk1, ST.paveS, 0.012); pl(ROAD.bike0, ROAD.bike1, ST.bike, 0.016); pl(FAR.edge, FAR.front, ST.far, 0.022);
  bx(L, 0.08, 0.12, kerbMat, 0.04, ROAD.bike1); bx(L, 0.14, 0.4, ST.coping, 0.07, CZ - 3.9); bx(L, 0.14, 0.4, kerbMat, 0.07, FAR.edge + 0.15);
  const w = new THREE.Mesh(scaleU(new THREE.PlaneGeometry(L, 7.5)), water.material); w.rotation.x = -Math.PI / 2; w.position.set(cx, -1.1, CZ); w.renderOrder = 10; g.add(w);
  for (const [z, ry] of [[CZ - 3.74, 0], [CZ + 3.74, Math.PI]]) { const q = new THREE.Mesh(scaleU(new THREE.PlaneGeometry(L, 1.2)), quayMat); q.position.set(cx, -0.55, z); q.rotation.y = ry; g.add(q); }
  const W = 0xf4f2ec;
  for (const [p, q] of segs) for (const z of [RC - 4, RC + 4]) { for (let x = p; x < q + 0.05; x += KR.bay) K.box(0.1, 0.01, 1.9, W, x, 0.032, z); K.box(q - p, 0.01, 0.1, W, (p + q) / 2, 0.032, z < RC ? RC - ROAD.lane : RC + ROAD.lane); }
  for (let x = a + 2; x < b; x += 4) if (off(x, 5)) K.box(2, 0.01, 0.14, W, x, 0.035, RC);
  for (let x = a + 1.5; x < b; x += 3) K.box(1.2, 0.01, 0.1, W, x, 0.03, (ROAD.bike0 + ROAD.bike1) / 2);
  for (let x = a + 1.3; x < b; x += 2.6) { bollard(x, ROAD.walk1 + 0.05, K); bollard(x, FAR.edge + 0.6, K); }
  for (let x = a + 6; x < b; x += 12) { const X = CROSS.find((q) => Math.abs(x - q) < 5); lamp(X === undefined ? x : X + (x < X ? -5.2 : 5.2), RC - 5.3, K); /* never in the mouth of a dwarsstraat */ lamp(x + 6 < b ? x + 6 : x, ROAD.bike1 + 0.2, K); }
  for (let x = a + 12; x < b; x += 24) { lamp(x, FAR.edge + 0.9, K); tree(x + 11 < b ? x + 11 : x - 5, FAR.edge + 1.5, 0.9, T); }
  for (let x = a + 3; x < b; x += 12) tree(x, ROAD.bike1 + 0.45, 0.9, T);
}
// 80s Kaasland cars: side profiles with rounded corners, extruded with a bevel, glass greenhouses, chrome bits
const CAR_PAINT = [0xc8102e, 0xf2e8c8, 0x1f4fa0, 0x2f6a3a, 0xe8b020, 0x7a2a5a, 0xd8d8d8, 0x1a1a1a, 0xff7a3a, 0x5ac8c0, 0xff8fb8, 0x8a6a4a, 0x3a3a6a];
let carSeed = 7;
const crand = () => { carSeed = (carSeed * 16807) % 2147483647; return (carSeed - 1) / 2147483646; };
// at night every street lamp throws a soft pool of light on the pavement: one instanced, additive quad per lamp (no real lights)
const lampPools = new THREE.InstancedMesh(new THREE.PlaneGeometry(9, 9).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }), color: 0xffd9a0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), LAMPS.length);
{ const m4 = new THREE.Matrix4(); LAMPS.forEach(([x, z], i) => { m4.makeTranslation(x, 0.06, z + (z < 0 ? 0.95 : -0.95)); lampPools.setMatrixAt(i, m4); }); lampPools.visible = false; lampPools.renderOrder = 3; scene.add(lampPools); }
const morePools = []; // the same pools of lamp light on the streets built later (js/roam.js, js/wijk.js)
function townRegs() { const L = [inter, fiets ? fiets.fleet : [], morePools, stoep ? stoep.benches : [], shoarmawijk ? shoarmawijk.shops : []], n = L.map((A) => A.length); return () => { const got = L.map((A, i) => A.slice(n[i])); return () => L.forEach((A, i) => { for (const x of got[i]) { const k = A.indexOf(x); if (k >= 0) A.splice(k, 1); } }); }; } // a district town's sign-ups, undone when it is dropped (js/wijk.js drop, gameplay audit M1)
function lampPool(points, parent) { if (!points.length) return null; const q = new THREE.InstancedMesh(lampPools.geometry, lampPools.material, points.length), m4 = new THREE.Matrix4(); points.forEach(([x, z], i) => { m4.makeTranslation(x, 0.06, z); q.setMatrixAt(i, m4); }); q.visible = lampPools.visible; q.renderOrder = 3; parent.add(q); morePools.push(q); return q; }
const lendQ = []; // parked cars and rack bikes wait here until the ride system exists
function lendable(g, kind) { if (fiets) adoptRide(g, kind); else lendQ.push([g, kind]); }
function adoptRide(g, kind) { fiets.adopt(g, kind === 'car' ? { kind: 'car', name: g.userData.model || 'auto', solid: g.userData.solid, half: g.userData.half, width: g.userData.width } : { kind: 'bike', name: 'Fiets' }); }
function car(x, z, color, rot = 0, isSolid = true, model = -1) { // street cars come from js/vehicles.js
  if (isSolid && autobestel && autobestel.reserved(x, z)) return null; // Tryshtahn's order car has this bay
  const prof = model && typeof model === 'object' ? model : null; // a profile of its own (De Zandwijk's fancy cars, js/shoarma.js), in the colour given
  const paint = prof && color ? color : crand() < 0.35 && color ? color : CAR_PAINT[Math.floor(crand() * CAR_PAINT.length)];
  const g = makeCar(THREE, canvasTex, prof ? { profile: prof, paint, rand: crand } : { model, paint, rand: crand }); g.position.set(x, 0, z); g.rotation.y = rot; scene.add(g);
  const half = g.userData.half, W = g.userData.width;
  if (isSolid) { g.userData.solid = solid(x - half, x + half, z - W / 2 - 0.05, z + W / 2 + 0.05); lendable(g, 'car'); } // any parked car can be borrowed (js/bikes.js adopt)
  return g;
}
const parkedN = []; // x of cars parked along the north pavement (ticket inspectors work these)
const CAR_COLS = [0xb8b2a2, 0x6a1e22, 0x2a4a6a, 0xcfcfc8, 0x2d2d2d, 0x8a8f3a, 0xe0d8c0, 0x3a5a7a, 0x9a2a2a, 0x556b5a];
// parked cars in the bays (none in front of the warehouse, the lot, or on the zebra)
{
  let k = 0;
  for (let x = -SX + 4.8; x < SX - 4; x += 5.6) for (const z of [RC - 4, RC + 4]) {
    if (z < RC && ((x > DEALER.x0 && x < DEALER.x1) || Math.abs(x - (CLUB.x0 + CLUB.x1) / 2) < 4)) continue; // keep the club door and the showroom drive clear
    k++;
    if (Math.abs(x + 18) < 4 || !bayIn(KADE_BAYS, x + 2.8)) continue;
    if (z < RC && x > -13 && x < 11) continue;
    if (z < RC && x > PS.doorX0 - 3.5 && x < PS.doorX1 + 2.5) continue;
    if (z < RC && Math.abs(x + 2.8 - HENK_CAR.x) < 4.6) continue; // Henk's Porsjee has this bay (js/henk.js)
    if ((k * 7) % 5 === 0) continue;
    car(x + 2.8, z, CAR_COLS[(k * 3) % CAR_COLS.length], (k % 2) * Math.PI, true);
    if (z < RC) parkedN.push(x + 2.8);
  }
}
// bike racks on the pavement (it's Kaasland after all)
for (const rx of [-24, 4, 30]) for (let i = 0; i < 5; i++) {
  const b = makeBikeModel(THREE, [0, 10, 0, 11, 0][i], BIKE_PAINT[(i * 3 + rx) & 7], { trim: i % 2 ? 0x1a1a1a : 0xefe3c8, basket: i !== 2 }); // parked Dutch bikes, nose to the kerb
  b.position.set(rx + i * 0.7, 0, RC + 10.35); b.rotation.y = Math.PI / 2; b.rotateX(0.06 * (i % 2 ? 1 : -1)); scene.add(b);
  mergeStatic(b); lendable(b, 'bike'); // one mesh per colour instead of ~70 parts a bike (they were 1.100 draw calls of the home street), and Eddy can borrow them
  if (i === 0) solid(rx - 0.4, rx + 3.2, RC + 9.95, RC + 10.75);
}

await bootStep(38, 'Washing the Oofmobiel…');
// ------------------------------------------------------------------ the Oofmobiel
// Eddy's private parking: asphalt lot with a low back wall and a PRIVÉ sign
{
  const lot = new THREE.Mesh(new THREE.PlaneGeometry(LOT.x1 - LOT.x0, 8.5), surface(asphaltTex('grey'), 3, 2.6, { color: 0xb4b2b0, rough: 0.9, nscale: 0.6, macroAmt: 0.16 }));
  lot.rotation.x = -Math.PI / 2; lot.position.set((LOT.x0 + LOT.x1) / 2, 0.018, -11.25); lot.receiveShadow = true; scene.add(lot);
  const drive = new THREE.Mesh(new THREE.PlaneGeometry(LOT.x1 - LOT.x0 - 1, RC - 5.1 + 7), surface(asphaltTex('grey'), 3, 0.9, { color: 0xb4b2b0, rough: 0.9, nscale: 0.6, macroAmt: 0.16 }));
  drive.rotation.x = -Math.PI / 2; drive.position.set((LOT.x0 + LOT.x1) / 2, 0.02, (RC - 5.1 - 7) / 2); drive.receiveShadow = true; scene.add(drive);
  // two bays, each car centred in its own: the Oofmobiel on the left, Shooki's Kangoo on the right
  for (const x of BAYS.lines) box(0.12, 0.01, 6.5, lam({ color: 0xf2d24a }), x, 0.03, -11.6, scene, false);
  const prive = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#ffd36b'; g.fillRect(0, 0, w, h); g.fillStyle = '#6b1410'; g.font = '900 34px Arial Black, Arial'; g.textAlign = 'center'; g.fillText('PRIVÉ', w / 2, 52); g.font = '700 22px Arial'; g.fillText('EDDY & ZN · OOFMOBIEL', w / 2, 90); g.fillText('wegsleepregeling', w / 2, 116); });
  box(LOT.x1 - LOT.x0, 1.6, 0.3, brickMats[3], (LOT.x0 + LOT.x1) / 2, 0.8, -15.35); solid(LOT.x0, LOT.x1, -15.5, -15.2);
  graffiti(scene, 3.4, 0.85, -15.18, 3, 2.6); graffiti(scene, 7.2, 0.8, -15.18, 6, 2.2);
  cyl(0.05, 0.05, 2.2, mat.dark, LOT.x1 - 0.6, 1.1, -7.2);
  const ps = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.55), lam({ map: prive })); ps.position.set(LOT.x1 - 0.6, 2.0, -7.14); scene.add(ps);
  // painted word on the lot floor
  const pw = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.8), lam({ map: canvasTex(256, 64, (g) => { g.fillStyle = '#f2d24a'; g.font = '900 44px Arial'; g.textAlign = 'center'; g.fillText('PRIVÉ', 128, 50); }), transparent: true }));
  pw.rotation.x = -Math.PI / 2; pw.position.set((LOT.x0 + LOT.x1) / 2, 0.035, -7.8); scene.add(pw);
}
const oof = new THREE.Group(); oof.position.set(BAYS.oof, 0, -11.4); oof.rotation.y = -Math.PI / 2; scene.add(oof);
{ const v = makeOofmobiel(THREE, canvasTex); v.rotation.y = Math.PI / 2; oof.add(v); } // nose along the group's +x, as before
const oofSolid = solid(oof.position.x - 1.15, oof.position.x + 1.15, oof.position.z - 3.0, oof.position.z + 3.3); // off while the van is out on a trip (js/rit.js)
// Shooki's Renault Kangoo: parked next to the Oofmobiel once Kipkruidenkwartier is Eddy's (Shooki runs the errands in it)
const kangoo = (() => {
  const g = makeKangoo(THREE, canvasTex, { plate: 'SH-00-KI', livery: 'shooki' });
  g.position.set(BAYS.kangoo, 0, -11.6); g.rotation.y = -Math.PI / 2; g.visible = false; scene.add(g); // nose to the street, like the Oofmobiel
  g.userData.solid = solid(BAYS.kangoo - 0.9, BAYS.kangoo + 0.9, -13.8, -9.4); g.userData.solid.off = true;
  return g;
})();
function updateKangoo() { const on = !!state.district1 && !(spoed && spoed.kangooAway()); kangoo.visible = on; kangoo.userData.solid.off = !on; setLivery(oof, liveryNow(), canvasTex); const sm = signFace(canvasTex, liveryNow(), 1024, 182); if (sign.material.map !== sm) { sign.material.map = sm; sign.material.needsUpdate = true; } }
// the Oofmobiel's lettering: Dad's Eddy & Zn until Kipkruidenkwartier is Eddy's, then his own brand, Eddy's
const liveryNow = () => (state.district1 ? 'eddys' : 'zn');

await bootStep(46, 'Painting faces…');
// ------------------------------------------------------------------ characters
const faceTex = (f) => { const t = loader.load('./assets/' + f); t.colorSpace = THREE.SRGBColorSpace; return t; };
// ---- painted heads (Neon Vice approach: a stylised PS2 face painted from the reference photo's colours and features)
const hex = (c) => '#' + c.toString(16).padStart(6, '0');
function shade(c, k) { const r = Math.min(255, ((c >> 16) & 255) * k) | 0, g = Math.min(255, ((c >> 8) & 255) * k) | 0, b = Math.min(255, (c & 255) * k) | 0; return `rgb(${r},${g},${b})`; }
function paintHead(f) {
  // sphere UVs: face centre at u = 0.25 (x = 128), eyes on the equator (y ~ 124)
  return canvasTex(512, 256, (g, W, H) => {
    const C = 128, sk = f.skin;
    g.fillStyle = hex(sk); g.fillRect(0, 0, W, H);
    // soft shading: darker towards the sides/back, warm cheeks, brow ridge
    const grd = g.createLinearGradient(0, 0, W, 0);
    grd.addColorStop(0, 'rgba(0,0,0,.18)'); grd.addColorStop(0.25, 'rgba(0,0,0,0)'); grd.addColorStop(0.5, 'rgba(0,0,0,.2)'); grd.addColorStop(0.75, 'rgba(0,0,0,.26)'); grd.addColorStop(1, 'rgba(0,0,0,.18)');
    g.fillStyle = grd; g.fillRect(0, 0, W, H);
    const soft = (x, y, rx, ry, col) => { g.save(); g.translate(x, y); g.scale(rx, ry); const r = g.createRadialGradient(0, 0, 0, 0, 0, 1); r.addColorStop(0, col); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(-1, -1, 2, 2); g.restore(); };
    g.save(); g.translate(C, 128); g.scale(1.32, 1.32); g.translate(-C, -128);
    for (const s of [-1, 1]) { soft(C + s * 30, 150, 16, 13, 'rgba(225,95,75,.28)'); soft(C + s * 34, 140, 10, 22, 'rgba(0,0,0,.12)'); }
    soft(C, 110, 42, 9, 'rgba(0,0,0,.14)');
    if (f.stubble) { for (let i = 0; i < 420; i++) { const x = C + (Math.random() - 0.5) * 92, y = 150 + Math.random() * 46; if (Math.abs(x - C) < 46 - (y - 150) * 0.25 && !(Math.abs(x - C) < 18 && Math.abs(y - 168) < 6)) { g.fillStyle = 'rgba(40,25,18,.18)'; g.fillRect(x, y, 1.4, 1.4); } } soft(C, 172, 34, 20, 'rgba(60,40,30,.12)'); }
    // ears
    for (const s of [-1, 1]) { g.fillStyle = shade(sk, 0.86); g.beginPath(); g.ellipse(C + s * 62, 130, 7, 13, 0, 0, 7); g.fill(); }
    // eyes: almond whites, iris, heavy upper lid
    for (const s of [-1, 1]) {
      const ex = C + s * 19, ey = 124;
      soft(ex, ey + 6, 12, 5, 'rgba(60,30,25,.25)');
      g.fillStyle = '#f2ece4'; g.beginPath(); g.moveTo(ex - 10, ey); g.quadraticCurveTo(ex, ey - (f.squint ? 5 : 7), ex + 10, ey); g.quadraticCurveTo(ex, ey + 5, ex - 10, ey); g.fill();
      g.fillStyle = f.iris || '#4a2e1c'; g.beginPath(); g.arc(ex, ey - 0.5, 4.2, 0, 7); g.fill();
      g.fillStyle = '#120a06'; g.beginPath(); g.arc(ex, ey - 0.5, 2, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.fillRect(ex + 1, ey - 3, 1.6, 1.6);
      g.strokeStyle = shade(sk, 0.45); g.lineWidth = 2.2; g.beginPath(); g.moveTo(ex - 11, ey + 0.5); g.quadraticCurveTo(ex, ey - (f.squint ? 6 : 8), ex + 11, ey + 0.5); g.stroke();
      // brows
      g.strokeStyle = f.brow; g.lineWidth = f.browW || 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(ex - s * 9, ey - 13); g.quadraticCurveTo(ex, ey - 18, ex + s * 12, ey - 12); g.stroke();
    }
    // nose
    g.strokeStyle = shade(sk, 0.62); g.lineWidth = 2; g.beginPath(); g.moveTo(C - 3, 128); g.quadraticCurveTo(C - 6, 146, C - 8, 150); g.quadraticCurveTo(C, 156, C + 8, 150); g.stroke();
    soft(C, 152, 9, 5, 'rgba(0,0,0,.16)');
    if (f.beard) { // full ginger beard + moustache (The Russian, like Nine of Nine)
      g.fillStyle = f.beard;
      g.beginPath(); g.moveTo(C - 50, 132); g.quadraticCurveTo(C - 54, 196, C, 206); g.quadraticCurveTo(C + 54, 196, C + 50, 132); g.quadraticCurveTo(C + 30, 160, C, 158); g.quadraticCurveTo(C - 30, 160, C - 50, 132); g.fill();
      g.beginPath(); g.moveTo(C - 22, 162); g.quadraticCurveTo(C, 150, C + 22, 162); g.quadraticCurveTo(C, 158, C - 22, 162); g.fill();
      for (let i = 0; i < 200; i++) { const a = Math.random() * Math.PI, r = 30 + Math.random() * 22; g.strokeStyle = 'rgba(60,25,8,.35)'; g.lineWidth = 1; g.beginPath(); const x = C + Math.cos(a) * r * 0.95, y = 158 + Math.sin(a) * r * 0.85; g.moveTo(x, y); g.lineTo(x + 1.5, y + 3); g.stroke(); }
    }
    // mouth: big smile (both reference photos are laughing)
    const my = 166;
    if (f.mouth === 'laugh') {
      g.fillStyle = '#4a1414'; g.beginPath(); g.moveTo(C - 20, my); g.quadraticCurveTo(C, my + 22, C + 20, my); g.quadraticCurveTo(C, my + 4, C - 20, my); g.fill();
      g.fillStyle = '#f4efe2'; g.beginPath(); g.moveTo(C - 16, my + 1.5); g.quadraticCurveTo(C, my + 7, C + 16, my + 1.5); g.quadraticCurveTo(C, my + 3, C - 16, my + 1.5); g.fill();
    } else {
      g.fillStyle = '#5a1a16'; g.beginPath(); g.moveTo(C - 17, my - 2); g.quadraticCurveTo(C, my + 14, C + 17, my - 2); g.quadraticCurveTo(C, my + 4, C - 17, my - 2); g.fill();
      g.fillStyle = '#f4efe2'; g.fillRect(C - 11, my - 0.5, 22, 4);
    }
    g.strokeStyle = shade(sk, 0.6); g.lineWidth = 1.6; for (const s of [-1, 1]) { g.beginPath(); g.arc(C + s * 24, my - 4, 5, s > 0 ? 0.2 : 2.3, s > 0 ? 1.0 : 3.0); g.stroke(); }
    if (f.goatee) { // a trimmed goatee: thin moustache down into a pointed chin beard
      g.fillStyle = f.goatee;
      g.beginPath(); g.moveTo(C - 21, my - 1); g.quadraticCurveTo(C, my - 12, C + 21, my - 1); g.quadraticCurveTo(C, my - 6, C - 21, my - 1); g.fill();
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(C + s * 20, my - 1); g.lineTo(C + s * 17, my + 14); g.lineTo(C + s * 12, my + 13); g.lineTo(C + s * 15, my); g.fill(); }
      g.beginPath(); g.moveTo(C - 13, my + 10); g.quadraticCurveTo(C, my + 16, C + 13, my + 10); g.lineTo(C + 9, my + 26); g.quadraticCurveTo(C, my + 34, C - 9, my + 26); g.closePath(); g.fill();
    }
    if (f.glasses) {
      g.strokeStyle = '#0c0c10'; g.lineWidth = 3.2;
      for (const s of [-1, 1]) { const ex = C + s * 19; g.beginPath(); g.roundRect(ex - 14, 115, 28, 18, 5); g.stroke(); }
      g.beginPath(); g.moveTo(C - 5, 121); g.lineTo(C + 5, 121); g.stroke();
      g.fillStyle = f.tint || 'rgba(190,220,255,.16)'; for (const s of [-1, 1]) g.fillRect(C + s * 19 - 12, 117, 24, 14);
    }
    g.restore();
    if (f.glasses) { g.strokeStyle = '#0c0c10'; g.lineWidth = 3; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(C + s * 44, 120); g.lineTo(C + s * 66, 124); g.stroke(); } }
    // hair: everything above the hairline, plus the back of the head
    g.fillStyle = f.hair;
    g.beginPath(); g.moveTo(0, 0); g.lineTo(W, 0); g.lineTo(W, f.backLine); g.lineTo(C + 128 + 20, f.backLine);
    g.quadraticCurveTo(C + 70, f.sideLine, C + 50, f.hairLine + 14); g.quadraticCurveTo(C, f.hairLine - 6, C - 50, f.hairLine + 14); g.quadraticCurveTo(C - 70, f.sideLine, C - 128 - 20, f.backLine); g.lineTo(0, f.backLine); g.closePath(); g.fill();
    if (f.curls) for (let i = 0; i < 380; i++) { const x = Math.random() * W, y = Math.random() * (f.backLine + 6); const inFace = Math.abs(x - C) < 50 && y > f.hairLine; if (!inFace) { g.strokeStyle = Math.random() < 0.5 ? shade(0x3a2a20, 1) : 'rgba(0,0,0,.6)'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, 2 + Math.random() * 3, 0, 5); g.stroke(); } }
  });
}
// shoulder cap for an open shirt: skin all the way up to the neck (sphere UVs, front at x = 128, cap = top half)
function collarTex(kind = 'jr') {
  if (kind === 'ru') return canvasTex(512, 256, (g, W, H) => {
    g.fillStyle = '#121216'; g.fillRect(0, 0, W, H); dolphins(g, W, H, 2);
    g.fillStyle = '#d0682a'; g.beginPath(); g.moveTo(128 - 78, 0); g.lineTo(128 + 78, 0); g.lineTo(128 + 34, H + 2); g.lineTo(128 - 34, H + 2); g.closePath(); g.fill();
    g.fillStyle = '#e8b896'; g.beginPath(); g.ellipse(128, 0, 46, 40, 0, 0, Math.PI); g.fill();
    g.strokeStyle = '#b4561e'; g.lineWidth = 6; g.beginPath(); g.ellipse(128, 0, 48, 42, 0, 0, Math.PI); g.stroke();
    g.strokeStyle = '#000'; g.lineWidth = 5; g.beginPath(); g.moveTo(128 - 78, 0); g.lineTo(128 - 34, H + 2); g.moveTo(128 + 78, 0); g.lineTo(128 + 34, H + 2); g.stroke();
  });
  // the half-sphere cap maps the full texture height (top of canvas = neck, bottom = where it meets the torso)
  const T = 46, B = 20; // half-widths of the V at the neck and at the torso seam (px of 512 = full circle)
  return canvasTex(512, 256, (g, W, H) => {
    g.fillStyle = '#86acdf'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#e2a886'; g.beginPath(); g.moveTo(128 - T, 0); g.lineTo(128 + T, 0); g.lineTo(128 + B, H + 2); g.lineTo(128 - B, H + 2); g.closePath(); g.fill();
    for (let i = 0; i < 260; i++) { const y = 70 + Math.random() * (H - 70), half = T - (y / H) * (T - B); const x = 128 + (Math.random() - 0.5) * half * 1.5; g.fillStyle = 'rgba(55,32,18,.5)'; g.fillRect(x, y, 2, 2); }
    g.strokeStyle = '#f5c64e'; g.lineWidth = 3; for (const y of [90, 160]) { const half = T - (y / H) * (T - B) - 3; g.beginPath(); g.moveTo(128 - half, y - 8); g.quadraticCurveTo(128, y + 16, 128 + half, y - 8); g.stroke(); }
    g.strokeStyle = '#6a8fc4'; g.lineWidth = 5; g.beginPath(); g.moveTo(128 - T, 0); g.lineTo(128 - B, H + 2); g.moveTo(128 + T, 0); g.lineTo(128 + B, H + 2); g.stroke();
  });
}
function dolphins(g, W, H, n = 1) {
  const cols = [['#ff5aa0', '#ffb36b'], ['#38c8e8', '#a46bff'], ['#ff8a5a', '#ff4a8a'], ['#5ae0c8', '#3a9aff']];
  for (let i = 0; i < 14 * n; i++) {
    const x = Math.random() * W, y = Math.random() * H, s = 0.5 + Math.random() * 0.5, c = cols[i % 4];
    const gr = g.createLinearGradient(x - 14 * s, y, x + 14 * s, y); gr.addColorStop(0, c[0]); gr.addColorStop(1, c[1]);
    g.fillStyle = gr; g.save(); g.translate(x, y); g.rotate(Math.random() * 6.3); g.scale(s, s);
    g.beginPath(); g.ellipse(0, 0, 14, 5, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(-12, 0); g.lineTo(-20, -6); g.lineTo(-18, 5); g.fill(); g.beginPath(); g.moveTo(0, -4); g.lineTo(-4, -10); g.lineTo(4, -4); g.fill();
    g.restore();
  }
}
function shirtTex(kind) {
  // cylinder UVs (thetaStart = PI): front centre at x = 128
  return canvasTex(256, 128, (g, W, H) => {
    if (kind === 'jr') {
      g.fillStyle = '#86acdf'; g.fillRect(0, 0, W, H);
      for (let x = 0; x < W; x += 3) { g.fillStyle = 'rgba(255,255,255,.04)'; g.fillRect(x, 0, 1, H); }
      g.fillStyle = '#e2a886'; g.beginPath(); g.moveTo(118, 0); g.lineTo(138, 0); g.lineTo(128, 46); g.closePath(); g.fill();
      for (let i = 0; i < 60; i++) { const x = 118 + Math.random() * 20, y = 2 + Math.random() * 40; if (Math.abs(x - 128) < (46 - y) * 0.22) { g.fillStyle = 'rgba(55,32,18,.55)'; g.fillRect(x, y, 1.5, 1.5); } }
      g.strokeStyle = '#f5c64e'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(121, 4); g.quadraticCurveTo(128, 22, 135, 4); g.stroke();
      g.strokeStyle = '#6a8fc4'; g.lineWidth = 3; g.beginPath(); g.moveTo(117, 0); g.lineTo(128, 47); g.lineTo(139, 0); g.stroke();
      g.fillStyle = '#eef3fb'; for (let y = 56; y < H; y += 14) { g.beginPath(); g.arc(128, y, 2, 0, 7); g.fill(); }
    } else if (kind === 'ru') {
      g.fillStyle = '#121216'; g.fillRect(0, 0, W, H); dolphins(g, W, H);
      g.fillStyle = '#d0682a'; g.fillRect(110, 0, 36, H);
      g.strokeStyle = '#000'; g.lineWidth = 3; g.beginPath(); g.moveTo(110, 0); g.lineTo(110, H); g.moveTo(146, 0); g.lineTo(146, H); g.stroke();
    } else if (kind === 'sr') {
      g.fillStyle = '#232a40'; g.fillRect(0, 0, W, H);
      for (let y = 0; y < H; y += 4) { g.fillStyle = 'rgba(255,255,255,.035)'; g.fillRect(0, y, W, 2); }
      g.strokeStyle = '#9a2222'; g.lineWidth = 6; g.beginPath(); g.moveTo(98, 0); g.quadraticCurveTo(128, 46, 158, 0); g.stroke();
      g.strokeStyle = '#ece6d4'; g.lineWidth = 3; g.beginPath(); g.moveTo(104, 0); g.quadraticCurveTo(128, 38, 152, 0); g.stroke();
    } else if (kind && kind[0] === '#') { // plain tee for passers-by: crew neck, maybe stripes; 'p' = police uniform
      g.fillStyle = kind.slice(0, 7); g.fillRect(0, 0, W, H);
      const fl = kind.slice(7);
      if (fl.includes('s')) for (let y = 14; y < H; y += 18) { g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(0, y, W, 7); }
      if (fl.includes('c')) { g.fillStyle = '#ffd23a'; g.fillRect(0, 62, W, 12); g.fillStyle = '#ffffff'; g.font = '900 16px Arial'; g.textAlign = 'center'; g.fillText('CONTROLE', 0, 40); g.fillText('CONTROLE', W, 40); g.fillStyle = '#ffd23a'; g.fillRect(104, 26, 14, 10); }
      if (fl.includes('a')) { g.fillStyle = '#f2efe6'; g.fillRect(96, 30, 64, H - 30); g.strokeStyle = '#d8d2c4'; g.lineWidth = 3; g.beginPath(); g.moveTo(100, 30); g.lineTo(84, 0); g.moveTo(156, 30); g.lineTo(172, 0); g.stroke(); g.fillStyle = '#c8402e'; g.font = '900 11px Arial'; g.textAlign = 'center'; g.fillText('SCHMATZEL', 128, 60); }
      if (fl.includes('p')) {
        g.fillStyle = '#d8b040'; g.beginPath(); g.moveTo(104, 30); g.lineTo(112, 26); g.lineTo(120, 30); g.lineTo(118, 42); g.lineTo(112, 46); g.lineTo(106, 42); g.fill();
        g.fillStyle = '#ffffff'; g.fillRect(126, 0, 4, H); g.font = '900 20px Arial'; g.textAlign = 'center'; g.fillText('POLITIE', 0, 50); g.fillText('POLITIE', W, 50);
        g.fillStyle = '#111'; g.fillRect(0, H - 14, W, 10);
      }
      g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 4; g.beginPath(); g.moveTo(108, 0); g.quadraticCurveTo(128, 18, 148, 0); g.stroke();
    } else {
      g.fillStyle = '#ec7d2c'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#c45e1a'; g.fillRect(104, 0, 6, H); g.fillRect(146, 0, 6, H);
      g.fillStyle = '#ffd36b'; g.beginPath(); g.roundRect(114, 40, 28, 22, 4); g.fill();
      g.fillStyle = '#7a3a0a'; g.font = '900 16px Arial'; g.textAlign = 'center'; g.fillText('N', 128, 57);
    }
  });
}
const HEADS = {
  jr: { skin: 0xe4ab88, hair: '#1d1510', brow: '#20150f', hairLine: 92, sideLine: 120, backLine: 150, curls: true, glasses: true, stubble: true, mouth: 'smile' },
  sr: { skin: 0xdc9c82, hair: '#eceae4', brow: '#c8c4bc', browW: 5, hairLine: 84, sideLine: 116, backLine: 150, squint: true, mouth: 'laugh' },
  ru: { skin: 0xf0c4a2, hair: '#a0602e', brow: '#8a4a22', hairLine: 88, sideLine: 118, backLine: 150, glasses: true, beard: '#a85a28', mouth: 'smile', iris: '#5a7a8a' },
  nak: { skin: 0xe8b890, hair: '#e8792a', brow: '#5a3a1a', hairLine: 80, sideLine: 100, backLine: 110, mouth: 'laugh', iris: '#2a4a8a' },
};
function makePerson(o) {
  // Neon Vice-style model (js/characters.js): a named look, or one derived from these options. ps2: false keeps the old capsule figure
  if (o.ps2 !== false) return makePS2Person(o.ps2 || lookFromPerson(o, HEADS), { scale: o.scale, scene, lazy: o.lazy ?? !o.ps2 }); // extras finish in the background (and anyone built while Eddy walks: o.lazy)
  const s = o.scale || 1, belly = o.belly || 0;
  const root = new THREE.Group();
  const body = new THREE.Group(); body.scale.setScalar(s); root.add(body);
  const std = (c, r = 0.75) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
  const skin = std(o.skin, 0.6);
  const topM = o.front === 'ru' ? new THREE.MeshStandardMaterial({ map: shirtTex('ru'), roughness: 0.8 }) : o.front && o.front[0] === '#' ? std(parseInt(o.front.slice(1, 7), 16), 0.85) : std(o.shirt, 0.85), legsM = std(o.pants, 0.85), shoeM = std(o.shoes, 0.4);
  const add = (geo, m, x, y, z, parent = body) => { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.castShadow = true; me.receiveShadow = true; parent.add(me); return me; };
  // legs
  const legs = [];
  for (const sx of [-0.11, 0.11]) {
    const leg = new THREE.Group(); leg.position.set(sx, 0.9, 0); body.add(leg);
    add(new THREE.CapsuleGeometry(0.095, 0.6, 4, 10), legsM, 0, -0.4, 0, leg);
    const shoe = add(new THREE.CapsuleGeometry(0.075, 0.16, 4, 10), shoeM, 0, -0.84, 0.05, leg); shoe.rotation.x = Math.PI / 2; shoe.scale.set(1.1, 1, 0.7);
    legs.push(leg);
  }
  // hips + torso (textured cylinder, front at u = 0.5)
  add(new THREE.CylinderGeometry(0.23 + belly * 0.03, 0.21, 0.24, 18), legsM, 0, 0.98, 0).scale.z = 0.78;
  if (o.belt) add(new THREE.CylinderGeometry(0.235 + belly * 0.035, 0.235 + belly * 0.035, 0.06, 18), std(o.belt, 0.4), 0, 1.09, 0).scale.z = 0.8;
  const tm = new THREE.MeshStandardMaterial({ map: shirtTex(o.front), roughness: 0.85 });
  const torso = add(new THREE.CylinderGeometry(0.27, 0.235 + belly * 0.04, 0.56, 20, 1, false, Math.PI, Math.PI * 2), tm, 0, 1.38, 0);
  torso.scale.z = 0.72;
  const capM = (o.front === 'jr' || o.front === 'ru') ? new THREE.MeshStandardMaterial({ map: collarTex(o.front), roughness: 0.85 }) : topM;
  add(new THREE.SphereGeometry(0.27, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), capM, 0, 1.655, 0).scale.set(1, 0.24, 0.72);
  if (belly > 0) { const b = add(new THREE.SphereGeometry(0.24, 16, 12), topM, 0, 1.18, 0.07 + belly * 0.03); b.scale.set(1.0, 0.85, 0.72 + belly * 0.25); }
  if (o.chest) for (const sx of [-1, 1]) { const c = add(new THREE.SphereGeometry(0.1, 14, 10), topM, sx * 0.095, 1.42, 0.13); c.scale.set(1, 0.92, 0.85 * o.chest); }
  if (o.skirt) { const sk = add(new THREE.CylinderGeometry(0.235, 0.34, 0.46, 18), std(o.skirt, 0.8), 0, 0.82, 0); sk.scale.z = 0.85; }
  add(new THREE.CylinderGeometry(0.07, 0.08, 0.14, 12), skin, 0, 1.72, 0);
  // head: smooth ellipsoid with a painted face, nose, curls
  const head = new THREE.Group(); head.position.y = 1.74; head.scale.setScalar(1.28); body.add(head);
  const hc = o.head || HEADS[o.headKind];
  const hm = new THREE.MeshStandardMaterial({ map: paintHead(hc), roughness: 0.6 });
  const hd = add(new THREE.SphereGeometry(0.15, 28, 20), hm, 0, 0.15, 0, head); hd.scale.set(0.92, 1.12, 1.0);
  add(new THREE.SphereGeometry(0.028, 10, 8), skin, 0, 0.13, 0.145, head).scale.set(0.8, 1.1, 1);
  if (o.headKind === 'jr' || o.headKind === 'sr') {
    const hairM = std(o.headKind === 'jr' ? 0x1d1510 : 0xeceae4, 0.9);
    const n = o.headKind === 'jr' ? 46 : 26;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, el = Math.random() * 0.9;
      const r = o.headKind === 'jr' ? 0.05 + Math.random() * 0.02 : 0.045;
      const p = new THREE.Vector3(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el));
      if (p.z > 0.55 && p.y < 0.55) continue; // keep the face clear
      if (o.headKind === 'sr' && p.y > 0.75) continue;
      add(new THREE.SphereGeometry(r, 8, 6), hairM, p.x * 0.145, 0.2 + p.y * 0.14, p.z * 0.15 - 0.01, head);
    }
  } else if (o.headKind === 'ru') {
    const hairM = std(0xa0602e, 0.85), beardM = std(0xa85a28, 0.9);
    for (let i = 0; i < 30; i++) { const a = Math.random() * Math.PI * 2, el = 0.25 + Math.random() * 0.75; const p = new THREE.Vector3(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)); if (p.z > 0.5 && p.y < 0.5) continue; add(new THREE.SphereGeometry(0.05, 8, 6), hairM, p.x * 0.14, 0.2 + p.y * 0.13, p.z * 0.14 - 0.01, head); }
    for (let i = 0; i < 26; i++) { const a = -0.15 * Math.PI + Math.random() * 1.3 * Math.PI; const yy = -0.06 + Math.random() * 0.1; add(new THREE.SphereGeometry(0.038, 8, 6), beardM, Math.cos(a) * 0.115, 0.08 + yy, Math.sin(a) * 0.105 + 0.045, head); }
  } else if (o.head) { // passer-by: volume hair, optional long hair / bun
    if (o.feltHat) { // Nabil's green felt hat: wide brim, rope band, a feather
      const fm = std(o.feltHat, 0.95);
      add(new THREE.CylinderGeometry(0.215, 0.205, 0.022, 22), fm, 0, 0.255, 0.005, head).rotation.x = -0.12;
      const cr = add(new THREE.CylinderGeometry(0.125, 0.152, 0.12, 20), fm, 0, 0.325, -0.005, head); cr.scale.z = 1.08;
      add(new THREE.SphereGeometry(0.126, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), fm, 0, 0.383, -0.005, head).scale.set(1, 0.35, 1.08);
      const band = add(new THREE.TorusGeometry(0.147, 0.013, 6, 24), std(0x2f6a3a, 0.9), 0, 0.282, -0.005, head); band.rotation.x = Math.PI / 2;
      const fe = add(new THREE.SphereGeometry(0.05, 10, 6), std(0xb8a898, 1), 0.11, 0.38, -0.05, head); fe.scale.set(0.35, 1.9, 0.6); fe.rotation.set(-0.5, 0, -0.55);
    }
    if (o.cigarette) { // cigarette in the corner of the mouth, with a glowing tip
      const cg = new THREE.Group(); cg.position.set(0.03, 0.085, 0.15); cg.rotation.set(1.15, 0.25, 0); head.add(cg);
      add(new THREE.CylinderGeometry(0.008, 0.008, 0.075, 8), std(0xf4f0e8, 0.8), 0, 0.035, 0, cg);
      add(new THREE.CylinderGeometry(0.0085, 0.0085, 0.012, 8), new THREE.MeshBasicMaterial({ color: 0xff6a20 }), 0, 0.077, 0, cg);
    }
    if (o.ballcap) { // baseball cap
      const dome = add(new THREE.SphereGeometry(0.158, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), std(o.ballcap, 0.7), 0, 0.24, -0.005, head); dome.scale.set(1, 0.75, 1.05);
      const vis = add(new THREE.CylinderGeometry(0.13, 0.13, 0.015, 16, 1, false, -Math.PI / 2, Math.PI), std(o.ballcap, 0.6), 0, 0.245, 0.09, head); vis.scale.z = 1.25;
    }
    if (o.head.beard3d) { const bm = std(parseInt(o.head.beard3d.slice(1), 16), 0.9); for (let i = 0; i < 24; i++) { const a = -0.15 * Math.PI + Math.random() * 1.3 * Math.PI; add(new THREE.SphereGeometry(0.036, 8, 6), bm, Math.cos(a) * 0.112, 0.06 + Math.random() * 0.09, Math.sin(a) * 0.1 + 0.045, head); } }
    if (o.mandarin) { // silk jacket details: gold mandarin collar and three frog buttons down the chest
      const gm = std(o.mandarin, 0.3); const col = add(new THREE.CylinderGeometry(0.09, 0.1, 0.07, 18, 1, true), gm, 0, 1.69, 0); col.scale.z = 0.85;
      for (let k = 0; k < 3; k++) { add(new THREE.BoxGeometry(0.11, 0.022, 0.02), gm, 0, 1.56 - k * 0.11, 0.2); add(new THREE.SphereGeometry(0.016, 8, 6), gm, 0, 1.56 - k * 0.11, 0.212); }
    }
    if (o.chain) { const ch = add(new THREE.TorusGeometry(0.1, 0.012, 6, 18), std(0xe8c040, 0.2), 0, 1.66, 0.05); ch.rotation.x = Math.PI / 2 - 0.35; ch.scale.y = 1.2; }
    if (o.police || o.capColor) { // peaked cap: police navy, or the ticket inspectors' colour
      const cc = o.capColor || 0x1a2440;
      const cap = add(new THREE.CylinderGeometry(0.165, 0.15, 0.1, 18), std(cc, 0.6), 0, 0.31, -0.01, head); cap.scale.z = 1.05;
      add(new THREE.CylinderGeometry(0.17, 0.17, 0.02, 18), std(cc, 0.6), 0, 0.37, -0.01, head);
      const pk = add(new THREE.CylinderGeometry(0.12, 0.12, 0.015, 14, 1, false, -Math.PI / 2, Math.PI), std(0x111111, 0.3), 0, 0.27, 0.07, head); pk.scale.z = 1.2;
      add(new THREE.BoxGeometry(0.05, 0.05, 0.01), std(0xd8b040, 0.3), 0, 0.33, 0.155, head);
    }
    const hairM = std(parseInt(o.head.hair.slice(1), 16), 0.9);
    if (o.head.slick) { // slicked straight back: one smooth glossy cap instead of tufts
      const sm = new THREE.MeshStandardMaterial({ color: parseInt(o.head.hair.slice(1), 16), roughness: 0.25, metalness: 0.1 });
      const cap = add(new THREE.SphereGeometry(0.152, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), sm, 0, 0.165, -0.03, head); cap.scale.set(0.96, 0.82, 1.04); cap.rotation.x = -0.55; // tilted back: hairline high on the forehead, volume at the back
    }
    if (o.head.ponytail) { const pt = add(new THREE.CapsuleGeometry(0.032, 0.13, 4, 8), hairM, 0, 0.13, -0.17, head); pt.rotation.x = 0.35; add(new THREE.SphereGeometry(0.03, 8, 6), hairM, 0, 0.21, -0.155, head); }
    if (!o.head.bald && !o.head.slick) for (let i = 0; i < 22; i++) { const a = Math.random() * Math.PI * 2, el = 0.3 + Math.random() * 0.7; const p = new THREE.Vector3(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)); if (p.z > 0.45 && p.y < 0.6) continue; add(new THREE.SphereGeometry(0.048, 8, 6), hairM, p.x * 0.14, 0.2 + p.y * 0.13, p.z * 0.14 - 0.01, head); }
    if (o.head.long) { const l = add(new THREE.CapsuleGeometry(0.11, 0.2, 4, 10), hairM, 0, 0.08, -0.08, head); l.scale.set(1.25, 1, 0.7); }
    if (o.head.bun) add(new THREE.SphereGeometry(0.07, 10, 8), hairM, 0, 0.36, -0.07, head);
  } else if (o.headKind === 'nak') {
    const cap = add(new THREE.SphereGeometry(0.16, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), std(0xf2c31a, 0.5), 0, 0.24, 0, head); cap.scale.set(1, 0.7, 1.05);
    add(new THREE.CylinderGeometry(0.11, 0.11, 0.02, 16, 1, false, -Math.PI / 2, Math.PI), std(0xf2c31a, 0.5), 0, 0.24, 0.1, head).scale.z = 1.4;
  }
  // arms
  const arms = [];
  for (const sx of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(sx * (0.29 + belly * 0.03), 1.6, 0); body.add(arm);
    add(new THREE.CapsuleGeometry(0.075, 0.24, 4, 10), topM, 0, -0.16, 0, arm);
    add(new THREE.CapsuleGeometry(0.065, 0.22, 4, 10), o.rolled ? skin : topM, 0, -0.46, 0.02, arm);
    add(new THREE.SphereGeometry(0.06, 10, 8), skin, 0, -0.66, 0.03, arm).scale.set(0.8, 1.1, 0.7);
    arm.rotation.z = sx * 0.07;
    arms.push(arm);
  }
  root.userData = { legs, arms, head, body, phase: 0 };
  scene.add(root);
  return root;
}
function animate(p, speed, dt) {
  const u = p.userData;
  if (u.ps2) { ps2Animate(p, speed, dt); return; }
  if (speed > 0.05) {
    u.phase += dt * (5 + speed * 1.2);
    const sw = Math.sin(u.phase) * Math.min(0.7, 0.25 + speed * 0.12);
    u.legs[0].rotation.x = sw; u.legs[1].rotation.x = -sw;
    u.arms[0].rotation.x = -sw * 0.8; u.arms[1].rotation.x = sw * 0.8;
    u.body.position.y = Math.abs(Math.cos(u.phase)) * 0.04;
  } else {
    u.phase += dt * 1.5;
    for (const l of u.legs) l.rotation.x *= 0.8;
    for (const a of u.arms) a.rotation.x *= 0.8;
    u.body.position.y = Math.sin(u.phase) * 0.008;
  }
}

const player = makePerson({ ps2: LOOKS.eddyJr, headKind: 'jr', shirt: 0x86acdf, front: 'jr', pants: 0xe9e4d8, belt: 0x5a3018, shoes: 0x6a3a1c, belly: 1, skin: 0xe4ab88 });
balloons.setHero(player); // Eddy's own lines never wait for a street balloon slot (js/balloons.js)
const START_POS = new THREE.Vector3(-4.4, 0, -16.3); // a new game starts inside the warehouse (Eddy's place), next to the old PC
player.position.copy(START_POS); player.rotation.y = 0.5;
const dad = makePerson({ ps2: LOOKS.eddySr, headKind: 'sr', shirt: 0x232a40, front: 'sr', pants: 0x4a4a52, shoes: 0x2a2018, belly: 0.6, skin: 0xdc9c82, scale: 0.96 });
const DAD_IN = new THREE.Vector3(-2.5, 0, -12.9), DAD_OUT = new THREE.Vector3(-1.6, 0, -6.0); // waits inside, then stands out front
dad.position.copy(DAD_IN); dad.rotation.y = -2.6;
const dadSolid = solid(DAD_IN.x - 0.35, DAD_IN.x + 0.35, DAD_IN.z - 0.35, DAD_IN.z + 0.35);
function placeDadSolid(p) { Object.assign(dadSolid, { minx: p.x - 0.35, maxx: p.x + 0.35, minz: p.z - 0.35, maxz: p.z + 0.35 }); }
function dadOutside() { dad.position.copy(DAD_OUT); dad.rotation.y = -Math.PI * 0.75; placeDadSolid(DAD_OUT); dadSolid.off = false; dad.userData.walkTo = null; }
// The Russian (same look and vibe as Nine of Nine in Neon Vice), behind the counter of his pawnshop like a Stalker trader
const RU = { x: (PS.x0 + PS.x1) / 2, z: -12.3 };
const russian = makePerson({ ps2: LOOKS.russian, headKind: 'ru', shirt: 0x121216, front: 'ru', pants: 0x2a2c3a, shoes: 0x1e1814, belly: 0.9, skin: 0xf0c4a2, scale: 1.02 });
russian.position.set(RU.x, 0, RU.z); russian.rotation.y = 0;
const shop = new THREE.Group(); scene.add(shop);
const shopRoof = new THREE.Group(); shop.add(shopRoof);
const shopFrontHigh = new THREE.Group(); shop.add(shopFrontHigh);
const shopLights = [];
let shopDoorOpen = 0, shopDoorTarget = 0, shopDoor, shopDoorSolid;
{
  const W0 = PS.x0, W1 = PS.x1, Z0 = PS.z0, Z1 = PS.z1, H = PS.h, cx = (W0 + W1) / 2, cz = (Z0 + Z1) / 2;
  const outer = clapMat(0x5a3a52), inner = pbr('plaster2.jpg', 2, 1, 0x6a6458, 0.95, 0.5), dark = lam({ color: 0x1a1a1e });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(W1 - W0, Z1 - Z0), pbr('concrete_floor.jpg', 2, 2, 0x8a8478, 0.85, 0.5));
  fl.rotation.x = -Math.PI / 2; fl.position.set(cx, 0.03, cz); fl.receiveShadow = true; shop.add(fl);
  // walls: brick outside, grubby plaster inside
  box(W1 - W0, H, 0.3, inner, cx, H / 2, Z0, shop); solid(W0, W1, Z0 - 0.2, Z0 + 0.15);
  for (const x of [W0, W1]) { box(0.3, H, Z1 - Z0, inner, x, H / 2, cz, shop); solid(x - 0.15, x + 0.15, Z0, Z1); }
  const front = (x0, x1) => {
    box(x1 - x0, H - 0.7, 0.3, outer, (x0 + x1) / 2, 0.7 + (H - 0.7) / 2, Z1, shopFrontHigh);
    box(x1 - x0, 0.7, 0.3, outer, (x0 + x1) / 2, 0.35, Z1, shop); solid(x0, x1, Z1 - 0.15, Z1 + 0.15);
  };
  front(W0, PS.doorX0); front(PS.doorX1, W1);
  box(PS.doorX1 - PS.doorX0, H - 2.4, 0.3, outer, (PS.doorX0 + PS.doorX1) / 2, 2.4 + (H - 2.4) / 2, Z1, shopFrontHigh);
  // shop window with bars, dark inside
  box(2.6, 1.5, 0.06, winMat, W0 + 1.8, 1.55, Z1 + 0.17, shopFrontHigh, false);
  for (let i = 0; i < 6; i++) box(0.04, 1.5, 0.04, mat.dark, W0 + 0.65 + i * 0.46, 1.55, Z1 + 0.24, shopFrontHigh, false);
  box(2.6, 1.5, 0.06, winMat, W1 - 1.4, 1.55, Z1 + 0.17, shopFrontHigh, false);
  // door (hinged on the left), green paint, brass knob
  const hinge = new THREE.Group(); hinge.position.set(PS.doorX0, 0, Z1 + 0.05); shop.add(hinge);
  box(PS.doorX1 - PS.doorX0, 2.35, 0.08, lam({ color: 0x24402e }), (PS.doorX1 - PS.doorX0) / 2, 1.18, 0, hinge);
  box(0.9, 0.7, 0.09, winMat, (PS.doorX1 - PS.doorX0) / 2, 1.75, 0.01, hinge, false);
  cyl(0.05, 0.05, 0.08, lam({ color: 0xd8b040 }), PS.doorX1 - PS.doorX0 - 0.18, 1.1, 0.07, hinge).rotation.x = Math.PI / 2;
  shopDoor = hinge; shopDoorSolid = solid(PS.doorX0, PS.doorX1, Z1 - 0.15, Z1 + 0.15);
  // façade: neon sign, OPEN sign, door mat, pink glow
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 0.95), lam({ map: signTex([{ t: 'PANDJESHUIS SPASIBO', size: 40 }], '#140818', '#e8a33d'), emissive: 0x401030 }));
  sg.position.set(cx, 3.3, Z1 + 0.18); shopFrontHigh.add(sg);
  const op = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.35), lam({ map: signTex([{ t: 'OPEN', size: 70 }], '#000000', '#a9c46a', 256, 100), emissive: 0x206070 }));
  op.position.set(W1 - 1.4, 2.0, Z1 + 0.22); shopFrontHigh.add(op);
  const neon = new THREE.PointLight(0xe8862c, 2.5, 7); neon.position.set(cx, 3.0, Z1 + 1.0); scene.add(neon);
  box(1.3, 0.02, 0.8, lam({ color: 0x3a2a1a }), (PS.doorX0 + PS.doorX1) / 2, 0.03, Z1 + 0.6, scene, false);
  neonRect(shopFrontHigh, W0 + 1.8, 1.55, 2.75, 1.65, Z1 + 0.26, 0xf2c14e); poster(shop, PS.doorX1 + 0.5, 1.5, Z1 + 0.17, 2); graffiti(shop, W1 - 1.6, 0.35, Z1 + 0.17, 0, 1.6);
  bladeSign(shopFrontHigh, W1 - 0.4, 3.0, Z1, 'GUNS', 0xe8862c);
  // flat roof with a parapet and an AC unit (hidden while you're inside)
  box(W1 - W0 + 0.4, 0.3, Z1 - Z0 + 0.4, lam({ map: tex('roof_rust.jpg', 3, 3), color: 0x6a6a6a }), cx, H + 0.15, cz, shopRoof);
  box(1.4, 0.8, 1.0, lam({ color: 0x9aa0a4 }), W0 + 2, H + 0.7, Z0 + 2, shopRoof);
  box(W1 - W0 + 0.4, 0.6, 0.3, outer, cx, H + 0.6, Z1 + 0.1, shopFrontHigh);

  // ---- inside: Stalker-trader bunker. Counter across the room, The Russian behind it, guns on the wall.
  const CZc = -10.9; // counter line
  const wood = mat.wood, metal = lam({ color: 0x4a4e52 }), olive = lam({ color: 0x4a5236 });
  box(W1 - W0 - 2.6, 1.05, 0.8, wood, cx, 0.53, CZc, shop); box(W1 - W0 - 2.4, 0.08, 1.0, lam({ color: 0x3a2618 }), cx, 1.09, CZc, shop);
  box(1.3, 1.05, 0.8, metal, W0 + 0.8, 0.53, CZc, shop); box(1.3, 1.05, 0.8, metal, W1 - 0.8, 0.53, CZc, shop);
  solid(W0, W1, CZc - 0.45, CZc + 0.45);
  // a security grille on the left half of the counter
  for (let i = 0; i < 9; i++) cyl(0.015, 0.015, 1.2, metal, W0 + 1.6 + i * 0.25, 1.7, CZc - 0.05);
  box(2.2, 0.04, 0.04, metal, W0 + 2.6, 2.3, CZc - 0.05, shop);
  // things on the counter: cash register, desk lamp, a pistol on a cloth, ammo boxes, a TV
  box(0.5, 0.3, 0.45, lam({ color: 0x2a2a2e }), cx + 1.6, 1.28, CZc, shop); box(0.44, 0.18, 0.06, lam({ color: 0x80ffa0, emissive: 0x206030 }), cx + 1.6, 1.5, CZc + 0.2, shop, false);
  cyl(0.12, 0.14, 0.04, metal, cx - 1.4, 1.15, CZc - 0.1, shop); cyl(0.02, 0.02, 0.45, metal, cx - 1.4, 1.38, CZc - 0.1, shop);
  const shade_ = cyl(0.04, 0.16, 0.18, lam({ color: 0x2e5a3a }), cx - 1.25, 1.6, CZc - 0.1, shop); shade_.rotation.z = -0.5;
  const lampL = new THREE.PointLight(0xffc070, 0, 6, 1.6); lampL.position.set(cx - 1.1, 1.45, CZc); shop.add(lampL); shopLights.push([lampL, 2.6]);
  box(0.6, 0.02, 0.4, lam({ color: 0x6a1a1a }), cx - 0.3, 1.14, CZc + 0.1, shop, false);
  box(0.3, 0.12, 0.05, mat.black, cx - 0.3, 1.2, CZc + 0.1, shop, false); box(0.07, 0.14, 0.05, mat.black, cx - 0.4, 1.12, CZc + 0.1, shop, false);
  for (let i = 0; i < 3; i++) box(0.22, 0.12, 0.14, lam({ color: [0x8a6a2a, 0x2a4a2a, 0x8a6a2a][i] }), cx + 0.5 + i * 0.26, 1.19 + (i === 1 ? 0.12 : 0), CZc + 0.1, shop);
  box(0.6, 0.5, 0.5, lam({ color: 0x2a2826 }), W1 - 1.0, 1.35, CZc - 0.1, shop);
  const tvS = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.36), lam({ color: 0x5a8a9a, emissive: 0x2a4a5a })); tvS.position.set(W1 - 1.0, 1.37, CZc + 0.16); shop.add(tvS);
  // the gun wall: pegboard, rifles, shotguns, pistols, and the Golden AK under a spotlight
  const peg = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#5a4a36'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,.45)'; for (let y = 6; y < h; y += 12) for (let x = 6; x < w; x += 12) g.fillRect(x, y, 3, 3); });
  const pegM = lam({ map: peg });
  const wallZ = Z0 + 0.2;
  box(W1 - W0 - 1.0, 2.8, 0.06, pegM, cx, 2.0, wallZ, shop, false);
  const gunM = lam({ color: 0x1c1c1e }), woodG = lam({ color: 0x6a3a1a });
  function rifle(x, y, len = 1.3, gold = false) {
    const g = new THREE.Group(); g.position.set(x, y, wallZ + 0.08); shop.add(g);
    const body = gold ? lam({ color: 0xd8a830, emissive: 0x4a3008 }) : gunM;
    box(len * 0.55, 0.09, 0.05, body, 0, 0, 0, g, false);
    box(len * 0.3, 0.05, 0.04, body, len * 0.42, 0.01, 0, g, false);
    box(len * 0.28, 0.12, 0.05, gold ? body : woodG, -len * 0.38, -0.02, 0, g, false);
    box(0.06, 0.22, 0.05, body, len * 0.1, -0.14, 0, g, false).rotation.z = 0.25;
    box(0.07, 0.15, 0.05, gold ? body : woodG, -len * 0.08, -0.1, 0, g, false);
    return g;
  }
  for (let i = 0; i < 3; i++) { rifle(cx - 2.2, 3.0 - i * 0.55); rifle(cx + 2.2, 3.0 - i * 0.55, 1.15); }
  rifle(cx, 2.9, 1.45, true);
  const gold = new THREE.SpotLight(0xffe0a0, 0, 5, 0.35, 0.5); gold.position.set(cx, 4.4, wallZ + 1.2); gold.target.position.set(cx, 2.9, wallZ); shop.add(gold, gold.target); shopLights.push([gold, 14]);
  const goldTag = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.22), lam({ map: signTex([{ t: 'NOT FOR SALE', size: 54 }], '#000', '#ffd36b', 256, 64) }));
  goldTag.position.set(cx, 2.55, wallZ + 0.1); shop.add(goldTag);
  for (let i = 0; i < 4; i++) { const p = new THREE.Group(); p.position.set(cx - 0.75 + i * 0.5, 1.95, wallZ + 0.08); shop.add(p); box(0.22, 0.07, 0.04, gunM, 0, 0, 0, p, false); box(0.06, 0.14, 0.04, i === 2 ? woodG : gunM, -0.07, -0.08, 0, p, false); }
  // shelves on the side walls: green army crates, ammo cans, a stuffed dolphin
  for (const sx of [W0 + 0.5, W1 - 0.5]) {
    for (const y of [0.9, 1.8, 2.7]) box(0.7, 0.06, 3.6, wood, sx, y, Z0 + 2.4, shop);
    for (let i = 0; i < 6; i++) box(0.5, 0.32, 0.5, [olive, lam({ color: 0x3a4228 }), metal][i % 3], sx, 1.1 + (i % 3) * 0.9, Z0 + 1.0 + Math.floor(i / 3) * 2.2, shop);
    solid(sx - 0.4, sx + 0.4, Z0, Z0 + 4.3);
  }
  const dol = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.45, 4, 10), lam({ color: 0x7aa0c8 })); dol.rotation.z = Math.PI / 2; dol.position.set(W1 - 0.5, 3.0, Z0 + 2.4); shop.add(dol);
  // customer side: a couple of crates, a chair, a "NO CREDIT" sign
  box(0.7, 0.6, 0.7, olive, W0 + 0.8, 0.3, Z1 - 1.0, shop); box(0.6, 0.5, 0.6, olive, W0 + 0.85, 0.85, Z1 - 1.05, shop); solid(W0 + 0.4, W0 + 1.2, Z1 - 1.4, Z1 - 0.6);
  const nc = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.4), lam({ map: signTex([{ t: 'NO CREDIT · NO RECEIPTS', size: 30 }], '#e8e2d0', '#8a1010', 512, 128) }));
  nc.position.set(cx, 3.95, wallZ + 0.1); shop.add(nc);
  // light: one bare bulb on a wire + a pink neon strip, only lit while you're inside
  cyl(0.008, 0.008, 1.4, mat.black, cx + 0.8, H - 0.7, Z1 - 2.3, shop);
  const bulbM = lam({ color: 0xffe0a0, emissive: 0x806020 }); const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), bulbM); bulb.position.set(cx + 0.8, H - 1.45, Z1 - 2.3); shop.add(bulb);
  const bulbL = new THREE.PointLight(0xffd8a0, 0, 10, 1.4); bulbL.position.copy(bulb.position); shop.add(bulbL); shopLights.push([bulbL, 2.6]);
  box(W1 - W0 - 1.2, 0.05, 0.05, lam({ color: 0xe8862c, emissive: 0xe8862c }), cx, H - 0.25, Z0 + 0.3, shop, false);
  const wallL = new THREE.PointLight(0xffd8a8, 0, 7, 1.4); wallL.position.set(cx, 3.6, Z0 + 1.6); shop.add(wallL); shopLights.push([wallL, 3.2]);
  const pinkL = new THREE.PointLight(0xe8862c, 0, 8, 1.6); pinkL.position.set(cx, H - 0.5, Z0 + 1.0); shop.add(pinkL); shopLights.push([pinkL, 1.4]);
}
const isInShop = (p) => p.x > PS.x0 && p.x < PS.x1 && p.z > PS.z0 && p.z < PS.z1 - 0.1;
function openShopDoor() { shopDoorTarget = 1; shopDoorSolid.off = true; beep(320, 0.12, 'triangle', 0.04); setTimeout(() => beep(1320, 0.25, 'sine', 0.03), 120); }

await bootStep(56, 'Booting Kaasdows XL…');
// ------------------------------------------------------------------ junk, desk, PC, mixing table
const junkDefs = [
  { id: 'doner', name: 'Döner Grill Turbo 3000', price: 650 * M, x: -9.4, z: -9.6 },
  { id: 'fryer', name: 'Deep fryer "De Vetput"', price: 320 * M, x: -5.6, z: -10.6 },
  { id: 'griddle', name: 'Griddle (rusty edges)', price: 280 * M, x: -1.2, z: -9.8 },
  { id: 'fridge', name: 'Shoarma display fridge (leaks a bit)', price: 540 * M, x: -0.9, z: -14.2 },
  { id: 'buckets', name: '14 buckets of garlic sauce (empty?)', price: 90 * M, x: -9.6, z: -14.0 },
  { id: 'oven', name: 'Pita oven "Vulkaan"', price: 470 * M, x: -5.0, z: -15.0 },
];
const JUNK_FOOT = { doner: [0.48, -0.49, 0.48], fryer: [0.53, -0.41, 0.41], griddle: [0.73, -0.43, 0.43], fridge: [0.83, -0.43, 0.43], buckets: [0.73, -0.25, 0.37], oven: [0.63, -0.55, 0.55] }; // half-width, back, front
function buildJunk(d) {
  const g = new THREE.Group(); g.position.set(d.x, 0, d.z); scene.add(g);
  const J = meubelKit(kit()), ST = 0xb8bfc4, SD = 0x8e969c, DK = 0x26282c, RUST = 0x8a4a22; // Pa's old kitchen, worn but recognisable (js/meubel.js)
  const feet = (hx, z0, z1) => { for (const x of [-hx, hx]) for (const z of [z0, z1]) J.cyl(0.03, 0.02, 0.1, DK, x, 0.05, z, 8); };
  const grime = (x, y, z, w, h) => J.box(w, h, 0.004, RUST, x, y, z, 0, 0, 0, 0);
  if (d.id === 'doner') {
    J.box(0.9, 0.1, 0.9, ST, 0, 0.1, 0); feet(0.38, -0.38, 0.38); J.turn([[0, 0.06], [0.33, 0.06], [0.38, 0.09], [0.4, 0.09], [0.37, 0], [0, 0]], SD, 0, 0.16, 0, 24); J.box(0.9, 1.85, 0.12, ST, 0, 1.02, -0.4); for (const x of [-0.42, 0.42]) J.box(0.05, 1.7, 0.24, SD, x, 1.0, -0.24, x * -0.7); J.box(0.92, 0.14, 0.5, ST, 0, 1.97, -0.2);
    J.cyl(0.018, 0.018, 1.8, ST, 0, 1.05, 0, 8); J.cyl(0.09, 0.09, 0.1, DK, 0, 1.88, 0, 14); J.turn([[0, 1.68], [0.12, 1.68], [0.2, 1.6], [0.27, 1.44], [0.25, 1.36], [0.29, 1.28], [0.265, 1.17], [0.28, 1.06], [0.24, 0.96], [0.245, 0.84], [0.2, 0.72], [0.19, 0.56], [0.13, 0.48], [0, 0.46]], 0x8a4a22, 0, 0, 0, 18, 7); for (let i = 0; i < 14; i++) { const a = i * 2.4; J.box(0.1, 0.2, 0.02, i % 3 ? 0x6a3216 : 0xb06a34, Math.sin(a) * 0.25, 0.75 + (i % 7) * 0.12, Math.cos(a) * 0.25, a, 0, 0, 0); } // the forgotten roll
    for (let i = 0; i < 4; i++) { J.box(0.62, 0.2, 0.03, DK, 0, 0.6 + i * 0.28, -0.325); box(0.56, 0.13, 0.012, lam({ color: 0xff5a22, emissive: 0x401000 }), 0, 0.6 + i * 0.28, -0.305, g, false); } for (let i = 0; i < 4; i++) J.cyl(0.03, 0.03, 0.03, DK, 0.46, 0.55 + i * 0.2, -0.25, 10, 0, 0, Math.PI / 2); grime(0.2, 0.1, 0.452, 0.3, 0.05);
  } else if (d.id === 'fryer') {
    feet(0.42, -0.3, 0.3); J.box(1.0, 0.82, 0.75, ST, 0, 0.5, 0); for (const x of [-0.25, 0.25]) { J.box(0.45, 0.5, 0.03, ST, x, 0.42, 0.375, 0, 0, 0, M_PANEL); J.cyl(0.012, 0.012, 0.22, DK, x + (x < 0 ? 0.16 : -0.16), 0.48, 0.42, 8); J.cyl(0.035, 0.035, 0.03, 0xc8202a, x, 0.78, 0.385, 12, Math.PI / 2); }
    J.box(1.02, 0.05, 0.1, ST, 0, 0.935, 0.33); J.box(1.02, 0.3, 0.06, ST, 0, 1.06, -0.36); for (const x of [-0.5, 0, 0.5]) J.box(0.05, 0.05, 0.6, ST, x * 0.98, 0.935, 0); J.box(0.9, 0.02, 0.58, 0x8a6414, 0, 0.918, 0, 0, 0, 0, 0);
    for (const x of [-0.24, 0.24]) { for (let q = 0; q < 6; q++) { J.box(0.008, 0.2, 0.44, SD, x - 0.16 + q * 0.064, 1.04, -0.02); J.box(0.34, 0.008, 0.008, SD, x, 0.96 + q * 0.035, 0.2); } J.box(0.34, 0.012, 0.44, SD, x, 0.95, -0.02); J.box(0.35, 0.02, 0.02, ST, x, 1.15, 0.2); J.box(0.35, 0.02, 0.02, ST, x, 1.15, -0.24); J.cyl(0.018, 0.018, 0.36, DK, x, 1.2, 0.4, 8, Math.PI / 2 - 0.25); } grime(-0.3, 0.2, 0.392, 0.2, 0.12);
  } else if (d.id === 'griddle') {
    feet(0.6, -0.32, 0.32); J.box(1.4, 0.72, 0.8, ST, 0, 0.46, 0); for (const x of [-0.35, 0.35]) J.box(0.64, 0.42, 0.03, ST, x, 0.36, 0.4, 0, 0, 0, M_PANEL); for (let i = 0; i < 4; i++) { J.cyl(0.04, 0.04, 0.04, DK, -0.45 + i * 0.3, 0.7, 0.415, 12, Math.PI / 2); J.box(0.01, 0.03, 0.05, 0xf4efe2, -0.45 + i * 0.3, 0.71, 0.42); }
    J.box(1.36, 0.06, 0.74, 0x2a2624, 0, 0.87, 0, 0, 0, 0, 0); J.box(1.4, 0.16, 0.04, ST, 0, 0.94, -0.38); for (const x of [-0.69, 0.69]) J.box(0.04, 0.12, 0.76, ST, x, 0.92, 0); for (const [x, z, w] of [[-0.5, 0.1, 0.3], [0.1, -0.2, 0.42], [0.42, 0.2, 0.2]]) J.box(w, 0.004, w * 0.6, RUST, x, 0.902, z, x, 0, 0, 0); J.box(0.14, 0.01, 0.1, ST, -0.1, 0.91, 0.12, 0.5); J.cyl(0.014, 0.014, 0.24, 0x5a3a22, -0.02, 0.94, 0.28, 8, 1.2, 0.5); J.box(0.2, 0.2, 0.22, 0x8a3a1a, 0.5, 1.0, -0.12, 0.3, 0, 0, M_CARD);
  } else if (d.id === 'fridge') {
    J.box(1.5, 0.08, 0.7, DK, 0, 0.04, 0); J.box(1.6, 0.74, 0.8, 0xe8e6de, 0, 0.45, 0); J.box(1.5, 0.3, 0.03, 0xc8202a, 0, 0.58, 0.395); for (let i = 0; i < 9; i++) J.box(1.3, 0.012, 0.03, DK, 0, 0.16 + i * 0.024, 0.395); J.box(1.56, 0.04, 0.76, ST, 0, 0.83, 0); for (const x of [-0.77, 0.77]) for (const z of [-0.36, 0.36]) J.box(0.035, 0.6, 0.035, ST, x, 1.12, z); J.box(1.6, 0.045, 0.8, ST, 0, 1.43, 0);
    box(1.52, 0.56, 0.72, new THREE.MeshPhongMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.26, shininess: 100 }), 0, 1.12, 0, g, false);
    for (let i = 0; i < 4; i++) { J.box(0.33, 0.07, 0.52, ST, -0.55 + i * 0.367, 0.885, 0); for (let q = 0; q < 6; q++) J.turn([[0, 0.07], [0.05, 0.055], [0.07, 0], [0, 0]], [0xd06040, 0x80a040, 0xe0d0a0, 0xa83a2a][i], -0.62 + i * 0.367 + (q % 2) * 0.13, 0.91, -0.16 + Math.floor(q / 2) * 0.16, 8); } J.turn([[0, 0.006], [0.2, 0.004], [0.26, 0], [0, 0]], 0x4a6a7a, 0.5, 0.032, 0.5, 14); // it leaks a bit
  } else if (d.id === 'buckets') {
    const pail = (x, y, z, i) => { J.turn([[0, 0.4], [0.215, 0.4], [0.232, 0.385], [0.232, 0.355], [0.218, 0.35], [0.185, 0], [0, 0]], 0xf2f0e8, x, y, z, 20); J.box(0.2, 0.17, 0.012, [0xd03020, 0x30a040, 0xe0c020][i % 3], x, y + 0.2, z + 0.205, 0, -0.08); J.box(0.14, 0.04, 0.014, 0xf4efe2, x, y + 0.23, z + 0.209, 0, -0.08); J.turn([[0, 0.012], [0.12, 0.012], [0.13, 0], [0, 0]], 0xdedace, x, y + 0.4, z, 16); };
    for (let i = 0; i < 6; i++) pail((i % 3) * 0.48 - 0.48, Math.floor(i / 3) * 0.41, (i % 2) * 0.12, i); J.turn([[0, 0.012], [0.12, 0.012], [0.2, 0], [0, 0]], 0xf0ead0, 0.2, 0.03, 0.34, 14);
  } else if (d.id === 'oven') {
    feet(0.5, -0.4, 0.4); J.box(1.2, 1.0, 1.0, ST, 0, 0.6, 0); J.box(0.96, 0.5, 0.04, SD, 0, 0.66, 0.5); box(0.76, 0.3, 0.05, lam({ color: 0x1a1a1a, emissive: 0x401000 }), 0, 0.66, 0.51, g, false); J.cyl(0.018, 0.018, 0.8, DK, 0, 0.94, 0.56, 8, 0, 0, Math.PI / 2); for (const x of [-0.38, 0.38]) J.box(0.03, 0.03, 0.08, DK, x, 0.94, 0.53);
    for (let i = 0; i < 3; i++) J.cyl(0.04, 0.04, 0.04, i ? DK : 0xc8202a, -0.3 + i * 0.3, 0.28, 0.51, 12, Math.PI / 2); J.box(1.24, 0.04, 1.04, SD, 0, 1.12, 0); J.box(0.7, 0.02, 0.5, DK, -0.15, 1.145, 0.12); for (let i = 0; i < 3; i++) J.turn([[0, 0.02], [0.1, 0.015], [0.13, 0], [0, 0]], 0xd8a868, -0.32 + i * 0.2, 1.155 + (i % 2) * 0.01, 0.1 + (i % 2) * 0.1, 14); J.cyl(0.12, 0.12, 0.8, ST, 0.35, 1.5, -0.3, 16); J.cyl(0.16, 0.16, 0.04, SD, 0.35, 1.16, -0.3, 16); J.turn([[0, 0.12], [0.18, 0.02], [0.18, 0], [0, 0]], SD, 0.35, 1.93, -0.3, 16); grime(-0.4, 0.2, 0.503, 0.25, 0.1);
  }
  { const jm = J.build(); if (jm) g.add(jm); }
  const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.3), lam({ map: signTex([{ t: 'FOR SALE', size: 54 }], '#ffd36b', '#7a1a14', 256, 128), side: THREE.DoubleSide }));
  tag.position.set(0, 2.2, 0.2); tag.visible = false; g.add(tag);
  d.group = g; d.tag = tag; const [hx, z0, z1] = JUNK_FOOT[d.id] || [0.8, -0.55, 0.55]; d.solid = solid(d.x - hx, d.x + hx, d.z + z0, d.z + z1); // the footprint you see, plus 3 cm: a 1.6 × 1.1 box on everything snagged Eddy (playtest 2026-12-06)
  return g;
}
junkDefs.forEach(buildJunk);
// desk with the Kaasdows XL PC
const desk = new THREE.Group(); desk.position.set(-8.8, 0, -19.6); scene.add(desk);
{ const DK = meubelKit(kit()), OAK = 0x9a6636, OD = 0x6e4522; // Pa's old oak desk: a drawer pedestal on the right, a modesty panel, and what lies on it
  DK.box(2.4, 0.06, 1.0, OAK, 0, 0.79, 0); DK.box(2.3, 0.05, 0.9, OD, 0, 0.74, 0); DK.box(0.56, 0.68, 0.86, OAK, 0.86, 0.38, 0); DK.box(0.5, 0.05, 0.8, 0x2a2c30, 0.86, 0.03, 0); for (let i = 0; i < 3; i++) { DK.box(0.48, 0.19, 0.03, OAK, 0.86, 0.17 + i * 0.215, 0.435, 0, 0, 0, M_PANEL); DK.box(0.14, 0.02, 0.03, 0xd8b04a, 0.86, 0.19 + i * 0.215, 0.46); }
  for (const z of [-0.42, 0.42]) DK.leg(-1.1, z, 0.74, OD, 0.045); DK.box(1.7, 0.4, 0.03, OD, -0.25, 0.52, -0.42);
  for (let i = 0; i < 4; i++) DK.box(0.21, 0.007, 0.29, 0xf6f4ee, -0.82 + i * 0.012, 0.826 + i * 0.008, 0.12, i * 0.13, 0, 0, 0); DK.box(0.3, 0.05, 0.22, 0x8a2a24, -0.86, 0.845, -0.26, 0.2); DK.box(0.27, 0.04, 0.2, 0x2a5a4a, -0.85, 0.89, -0.26, 0.05); DK.mug(-0.5, 0.82, 0.16, 0xe8a020); DK.box(0.34, 0.012, 0.28, 0x2a5a9a, 0.55, 0.826, 0.28); DK.turn([[0, 0.035], [0.02, 0.033], [0.034, 0.018], [0.034, 0], [0, 0]], 0xd8d0b8, 0.55, 0.832, 0.28, 10);
  DK.turn([[0, 0.03], [0.09, 0.03], [0.1, 0], [0, 0]], 0x1f5a3a, 0.98, 0.82, -0.25, 16); DK.cyl(0.012, 0.012, 0.34, 0xd8b04a, 0.98, 1.0, -0.25, 8); DK.turn([[0, 0.1], [0.05, 0.1], [0.13, 0], [0.12, 0], [0, 0.09]], 0x1f6a44, 0.98, 1.14, -0.22, 16); // the green desk lamp
  DK.at(0, 1.05, Math.PI, () => { for (let k = 0; k < 5; k++) { const a = k * 1.2566; DK.box(0.05, 0.035, 0.3, 0x5a5e64, Math.sin(a) * 0.14, 0.07, Math.cos(a) * 0.14, a); DK.cyl(0.028, 0.028, 0.04, 0x1a1a1c, Math.sin(a) * 0.28, 0.03, Math.cos(a) * 0.28, 8, Math.PI / 2, a); } DK.cyl(0.028, 0.028, 0.38, 0x5a5e64, 0, 0.27, 0, 10);
    DK.geo(mBox(0.56, 0.1, 0.54, M_CLOTH, 0, 0.035), 0x3a3e46, 0, 0.5, 0); DK.geo(mBox(0.5, 0.62, 0.09, M_CLOTH, 1, 0.035), 0x3a3e46, 0, 0.9, -0.28, -0.12); for (const x of [-0.3, 0.3]) { DK.box(0.05, 0.03, 0.3, 0x1a1a1c, x, 0.7, -0.02); DK.box(0.03, 0.2, 0.04, 0x5a5e64, x, 0.6, -0.08); } });
  desk.add(DK.build()); }
{ const PK = meubelKit(kit()), BG = 0xd8d0b8; PK.box(0.62, 0.5, 0.2, BG, 0, 1.12, 0.05, 0, 0, 0, 0); PK.box(0.54, 0.42, 0.34, BG, 0, 1.12, -0.2, 0, 0, 0, 0); PK.box(0.53, 0.43, 0.02, 0x4a4a44, 0, 1.135, 0.147); PK.box(0.06, 0.02, 0.01, 0x60e060, 0.22, 0.895, 0.152); for (let i = 0; i < 6; i++) PK.box(0.4, 0.006, 0.02, 0x8a8470, 0, 1.333, -0.32 + i * 0.045); PK.turn([[0, 0.08], [0.14, 0.08], [0.2, 0], [0, 0]], BG, 0, 0.82, -0.1, 18); // the tube monitor on its foot, vents on top
  PK.box(0.62, 0.022, 0.24, BG, 0, 0.835, 0.32, 0, 0.05); for (let r = 0; r < 4; r++) for (let k = 0; k < 11; k++) if (!IS_PHONE || k < 1) PK.box(IS_PHONE ? 0.56 : 0.042, 0.014, 0.04, !IS_PHONE && (k === 0 || k === 10) ? 0xb8b09a : 0xece6d4, IS_PHONE ? 0 : -0.26 + k * 0.052, 0.851 - r * 0.002, 0.25 + r * 0.05, 0, 0.05); desk.add(PK.build()); }
const screenTex = canvasTex(128, 96, (g) => { const sky = g.createLinearGradient(0, 0, 0, 84); sky.addColorStop(0, '#2a6ad8'); sky.addColorStop(1, '#a9d0ff'); g.fillStyle = sky; g.fillRect(0, 0, 128, 84); // Kaasdows XL: sky, a green polder, the blue taskbar
  g.fillStyle = '#4fa83a'; g.beginPath(); g.moveTo(0, 70); g.quadraticCurveTo(50, 52, 128, 66); g.lineTo(128, 84); g.lineTo(0, 84); g.fill(); g.fillStyle = '#2663e0'; g.fillRect(0, 84, 128, 12); g.fillStyle = '#3fae3f'; g.fillRect(0, 84, 30, 12);
  g.fillStyle = '#fff'; g.font = 'bold 13px Arial'; g.fillText('Kaasdows XL', 26, 40); for (let i = 0; i < 3; i++) { g.fillStyle = ['#ff9a2e', '#f6c12a', '#3b8de0'][i]; g.fillRect(8, 8 + i * 22, 12, 12); } });
const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.38), lam({ map: screenTex, emissive: 0x1a3a7a, emissiveMap: screenTex }));
screen.position.set(0, 1.14, 0.16); desk.add(screen);
const pcGlow = new THREE.PointLight(0x5ad0d0, 0.8, 4); pcGlow.position.set(0, 1.3, 0.8); desk.add(pcGlow);
solid(-10.05, -7.55, -20.15, -19.05);
// mixing table (appears after buying)
const mixTable = new THREE.Group(); mixTable.position.set(-4.6, 0, -12.6); mixTable.visible = false; scene.add(mixTable);
{ const TK = meubelKit(kit()); TK.prep(2.6, { h: 0.96, d: 1.28, seed: 4, bare: true }); TK.at(-2.92, -0.3, 0, () => { for (let i = 0; i < 4; i++) { const x = (i % 2) * 0.55 - 0.28, y = Math.floor(i / 2) * 0.34; TK.geo(mBox(0.52, 0.34, 0.44, M_JUTE, i, 0.07), i % 2 ? 0xc8a878 : 0xb8945c, x, y + 0.17, 0, 0, (i - 1.5) * 0.06); TK.box(0.26, 0.13, 0.01, [0xc8402e, 0xe8a020, 0x6a7a2a, 0x8a5a2a][i], x, y + 0.18, 0.224); } for (let i = 0; i < 2; i++) TK.geo(mBox(0.52, 0.3, 0.42, M_JUTE, i + 2, 0.07), 0xc0a068, i * 0.5 - 0.24, 0.82, 0.01, 0, 0.12 - i * 0.2); }); mixTable.add(TK.build()); } // a steel work table and the three sacks' worth of jute beside it
const spiceInBowl = dressTable(mixTable, lam({ color: 0xc8641e })); // (2026-12-06) a bench scale and a weighing bowl, no more big mixing bowl and paddle
let mixSolid = null;
// the table top and the stack of sacks beside it, each as big as it looks: one 4.8 × 1.6 box over both (and the empty floor between them) snagged Eddy (playtest 2026-12-06)
const mixSolids = () => [solid(-5.95, -3.25, -13.3, -11.9), solid(-8.08, -6.97, -13.18, -12.72)];

// ------------------------------------------------------------------ UI
const $ = (id) => document.getElementById(id);
const ui = { money: $('money'), income: $('income'), obj: $('objective'), prompt: $('prompt'), toast: $('toast') };
const state = { step: 'title', money: 0, shown: 0, listed: new Set(), sold: new Set(), table: false, naknik: 0, income: 0, mapSeen: false, inDialogue: false, inPC: false, kit: [], metRussian: false,
  raids: 0, loan: { amount: 1000 * M, out: false, at: 0 }, schaal: SAVE_SCALE, metNabil: false, metSchmatzel: false, armed: false };
let hux = null; // js/hudlayout.js
function setObjective(t) { if (mission && mission.active && ui.obj.querySelector('.rs')) return; if (inputMode() === 'pad') t = padWords(t); ui.obj.innerHTML = hux ? hux.objective(t) : t; } // a raid's step list owns the card until mission.exit() calls updateObjective: a street refresh mid-raid (a save, a tip, the tutorial) put the story or SPICE TRADE line there (playtest 2026-12-09)
let toastT = 0, tripArea = false, ochtend = null; // ochtend: js/ochtend.js, made with the hub
const calmOK = (kind) => !ochtend || ochtend.ok(kind); // has it been quiet long enough for somebody to come up to Eddy?
// a burst of long toasts (the morning: market day, Maandag bills, a strike) queues up instead of wiping each other out;
// short ones still replace each other as before (playtest 2026-11-28: Pa's first-bills note was never seen)
const toastQ = []; let toastAt = 0, toastLong = false;
let ffocus = null, lastToast = null; // js/fightfocus.js (made once state exists)
const raidHeld = []; // street toasts that came in during a raid ("MARKET DAY 12" over the heist alarm strip): they wait until Eddy is out (playtest 2026-12-11 R4)
function toast(big, small = '', t = 2.6, opts) {
  if (ochtend && ochtend.take(big, small, t, opts)) { kas.noteToast(big); return; } // the day turns: it goes on the morning card (js/ochtend.js)
  if (small && inputMode() === 'pad') small = padWords(small); // the pad's buttons in "(E to get out)" and the like (controller pass)
  if (((mission && mission.active) || (verhaal && verhaal.ending())) && !(opts && opts.raid)) { const k = String(big).replace(/<[^>]*>/g, '').slice(0, 24), i = raidHeld.findIndex((h) => String(h[0]).replace(/<[^>]*>/g, '').slice(0, 24) === k); if (i >= 0) raidHeld.splice(i, 1); raidHeld.push([big, small, t]); if (raidHeld.length > 6) raidHeld.shift(); return; }
  if (ffocus && ffocus.hold(big, small, t, (a, b, c) => toast(a, b, c, { urgent: true }), opts || {})) return; // a fight is on: it waits
  lastToast = { big, small, t, raid: !!(opts && (opts.raid || opts.urgent)) };
  const now = performance.now();
  const tk = (b) => String(b).replace(/<[^>]*>/g, '').replace(/[^a-z]/gi, '').slice(0, 7).toUpperCase(), k = tk(big); // a newer toast on the same subject supersedes a queued one (POLITIE ★★ after POLITIE!)
  for (let i = toastQ.length - 1; i >= 0; i--) if (tk(toastQ[i][0]) === k) toastQ.splice(i, 1);
  if (toastT > 0 && toastLong && t >= 4 && now - toastAt < 1500 && toastQ.length < 3) { toastQ.push([big, small, t]); return; }
  showToast(big, small, t);
}
function toastDrop(re) { // lines that are no longer true ("A patrol car is coming" after the arrest)
  for (let i = toastQ.length - 1; i >= 0; i--) if (re.test(toastQ[i][0])) toastQ.splice(i, 1);
  if (toastT > 0 && lastToast && re.test(ui.toast.innerText)) toastT = 0.01;
}
const toastWait = () => { try { if (!mission || !mission.active || !lastToast || lastToast.raid) return false; const b = document.getElementById('nvBanner'); return mission.arriving() || !!(b && +b.style.opacity > 0); } catch (e) { return false; } };
// a raid, heist or siege starts: the street's lines stay outside. Eddy's own balloon ("Somebody across the street is watching the loods")
// went in with him and froze there, nothing ticks it in a raid; a street toast still up or queued waits with the others until he is out (R4)
let raidWas = false;
function streetHush() {
  const pb = player.userData.bubble; if (pb) { pb.visible = false; pb.userData.life = 0; }
  if (toastT > 0 && lastToast && !lastToast.raid) { raidHeld.push([lastToast.big, lastToast.small, lastToast.t]); toastT = 0; ui.toast.style.display = 'none'; lastToast = null; }
  while (toastQ.length) raidHeld.push(toastQ.shift());
}
// the street toast is centred at the top; on a tablet the "YOU KNOW THE TRADE" one sat on the right edge of a tall objective card. It
// slides right of the card, or under it if there is no room (playtest U8). The raid HUD's toasts are left alone (body.inraid)
let toastNudge = '', toastTop0 = 0;
function toastClear() {
  const o = ui.obj, T = ui.toast, B = document.body; let k = '';
  const bar = state.inPC && T.style.display === 'block' ? $('pcmenubar') : null, m = bar && bar.getBoundingClientRect(), btn = bar && $('pcmin').getBoundingClientRect(), lh = bar && bar.lastElementChild && bar.lastElementChild.getBoundingClientRect();
  if (m && m.width && btn.width) { // a program is open: the toast goes on the window's own bar, right of File / View / Help, never over what he reads (playtest 2026-12-31 #3)
    const x0 = Math.round((lh && lh.width ? lh.right : m.left) + 10), x1 = Math.round(btn.left - 10); k = `w${x0}:${x1}:${Math.round(innerHeight - m.bottom)}:${Math.round(m.bottom)}`;
  } else if (T.style.display === 'block' && !B.classList.contains('inraid') && o && o.getClientRects().length && getComputedStyle(o).visibility !== 'hidden') {
    if (toastNudge[0] !== 't') toastTop0 = T.getBoundingClientRect().top; const r = o.getBoundingClientRect(), tw = T.offsetWidth, top = toastTop0, W = innerWidth; // the top it has when not pushed down
    if (r.width && r.bottom > top && W / 2 - tw / 2 < r.right + 8) k = r.right + 16 + tw <= W - 8 ? 'l' + Math.round(r.right + 16 + tw / 2) : 't' + Math.round(r.bottom + 8);
  }
  if (k === toastNudge) return; toastNudge = k;
  for (const p of ['left', 'top', 'bottom', '--tw']) T.style.removeProperty(p); T.classList.toggle('inbar', k[0] === 'w');
  if (k[0] === 'w') { const [x0, x1, b] = k.slice(1).split(':').map(Number), S = (p, v) => T.style.setProperty(p, v, 'important'); T.style.setProperty('--tw', Math.max(140, x1 - x0) + 'px'); S('left', x0 + 'px'); S('top', 'auto'); S('bottom', b + 'px'); return; }
  if (k) T.style.setProperty(k[0] === 'l' ? 'left' : 'top', k.slice(1) + 'px', 'important');
}
function showToast(big, small, t) { kas.noteToast(big); ui.toast.innerHTML = big + (small ? `<small>${small}</small>` : ''); ui.toast.style.display = 'block'; ui.toast.dataset.inWin = document.body.classList.contains('ui-modal') ? '1' : ''; /* fired from inside a window (a PC button's result): it stays visible there (js/mobileui.js) */ toastT = t; toastAt = performance.now(); toastLong = t >= 4; }
// post: the Kaasbank post (js/kasboek.js POSTS) this change is booked under; the modules get theirs from mny() below.
// { p, items: [{ label, amt }] } books one line per item (the Maandag bills).
const kas = createKasboek({ state, day: () => ((state.econ && state.econ.day) | 0) || 1, bills: () => bills, guess: () => (state.inPC && pcTab ? (icons.find(([id]) => id === pcTab) || [, , ''])[2] : '') });  // else the row shows its post
const mny = (inP, outP) => (n, el, p) => addMoney(n, el, p || (n >= 0 ? inP : outP)); // a module's addMoney with its own posts
function addMoney(n, fromEl, post) {
  if (stats) stats.money(n);
  const why = fromEl && fromEl.textContent ? fromEl.textContent.replace(/\s+/g, ' ').replace(/\(.*$/, '').trim().slice(0, 40) : (state.inPC && pcTab && $('pc').style.display === 'block' ? (icons.find(([id]) => id === pcTab) || [, , ''])[2] : '');
  if (post && typeof post === 'object' && Array.isArray(post.items)) { let b = state.money; for (const x of post.items) { b -= x.amt; kas.add(-x.amt, post.p, x.label, b); } }
  state.money += n; if (!(post && typeof post === 'object')) kas.add(n, post, why); beep(880, 0.08); setTimeout(() => beep(1320, 0.1), 90);
  const f = document.createElement('div'); f.className = 'fly'; f.textContent = (n >= 0 ? '+W ' : '-W ') + Math.abs(n);
  const r = fromEl ? fromEl.getBoundingClientRect() : { left: innerWidth - 220, top: 70 };
  f.style.left = r.left + 'px'; f.style.top = r.top + 'px'; document.body.appendChild(f);
  requestAnimationFrame(() => { f.style.transform = 'translateY(-60px)'; f.style.opacity = '0'; });
  setTimeout(() => f.remove(), 1300);
  // Never rebuild the Kaasdows window here: Wilders also arrive on their own (Naknik income every 6 sec, crew errands),
  // and a rebuild mid-click swallowed the click, closed open dropdowns and threw away what Eddy was doing in the PC.
  // PC buttons re-render the window themselves; passive income only updates the balance and what it can now pay for.
  if (state.inPC) refreshPCMoney();
}
function refreshPCMoney() {
  const pc = $('pc'), w = 'W ' + state.money.toLocaleString('nl-NL');
  pc.querySelectorAll('[data-bal]').forEach((e) => { e.textContent = w; });
  pc.querySelectorAll('button[data-need]').forEach((b) => { b.disabled = state.money < +b.dataset.need; });
}
let actx = null;
bindAudio(() => (actx = actx || new (window.AudioContext || window.webkitAudioContext)())); // car horns and crashes (js/carsound.js)
bindEngines(() => (actx = actx || new (window.AudioContext || window.webkitAudioContext)())); // engine noise (js/enginesound.js)
function beep(freq, dur, type = 'square', vol = 0.05) {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = type; o.frequency.value = freq; g.gain.value = vol;
    g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + dur);
    o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime + dur);
  } catch (e) { /* audio is optional */ }
}

// dialogue
const faces = { 'Johan': './assets/face_johan.jpg', 'Tryshtahn': './assets/face_tryshtahn.jpg', 'Bryan': './assets/face_bryan.jpg', 'Jossi': './assets/face_jossi.jpg', 'Freddy Sr.': './assets/face_sr.jpg', 'Freddy Sr. (telefoon)': './assets/face_sr.jpg', 'Johan (telefoon)': './assets/face_johan.jpg', 'Eddy Jr.': './assets/face_jr.jpg', 'The Russian': './assets/face_ru.jpg', 'Naknik': null, 'Nabil': './assets/face_nabil.jpg', 'Nabil (telefoon)': './assets/face_nabil.jpg', 'Schmatzel': null, 'Hakan (telefoon)': './assets/face_hakan.jpg', 'Shooki': './assets/face_shooki.jpg', 'Shooki (telefoon)': './assets/face_shooki.jpg', 'Razim (telefoon)': './assets/face_razim.jpg', 'Razim': './assets/face_razim.jpg', 'Henk Cijfer': './assets/face_henk.jpg', 'Henk Cijfer (telefoon)': './assets/face_henk.jpg', 'Van der Belasting': './assets/face_belasting.jpg' };
Object.assign(faces, BLK_FACES); Object.assign(faces, REG_FACES, { 'Bram met de Bakfiets (telefoon)': REG_FACES['Bram met de Bakfiets'], 'Monteur Mo': './assets/face_mo.jpg', 'Monteur Mo (telefoon)': './assets/face_mo.jpg', 'Wijkagent Bakker': './assets/face_bakker.jpg', 'Wijkagent Bakker (telefoon)': './assets/face_bakker.jpg', 'Wijkagent': './assets/face_bakker.jpg', 'Wijkagent (telefoon)': './assets/face_bakker.jpg', 'Naknik': './assets/face_naknik1.jpg', 'Naknik (telefoon)': './assets/face_naknik1.jpg', 'Creplach': './assets/face_creplach.jpg', 'Creplach (telefoon)': './assets/face_creplach.jpg', 'Ome Joop': './assets/face_joop.jpg', 'Ome Joop (telefoon)': './assets/face_joop.jpg', 'Kevin': './assets/face_kevin.jpg', 'Kevin (telefoon)': './assets/face_kevin.jpg', 'Slager Bram': './assets/face_slager.jpg', 'Slager Bram (telefoon)': './assets/face_slager.jpg', 'De Fluisteraar': './assets/face_fluister.jpg', 'De Fluisteraar (telefoon)': './assets/face_fluister.jpg', 'Naknikim': './assets/face_naknik2.jpg' }); // drawn portraits (tools/portraits/cast.js)
let dlgQueue = [], dlgDone = null, dlgCur = null; // dlgCur: the line on screen, so a choice closed over it can put it back (closeChoice)
const portraits = createPortraits($('dlgface'));
let dlgClosedAt = 0; // when the last dialogue closed (js/bikes.js: the E that closed it must not also open the car door)
function dialogue(lines, done) { if (freddy) lines = freddy.chime(lines); dlgQueue = lines.slice(); // Pa adds his word when he is there (js/freddy.js)
  dlgDone = done; state.inDialogue = true; nextLine(); }
function nextLine() {
  if (!dlgQueue.length) { $('dialogue').style.display = 'none'; state.inDialogue = false; dlgCur = null; dlgClosedAt = performance.now(); const d = dlgDone; dlgDone = null; if (d) d(); return; }
  const [who, line] = dlgCur = dlgQueue.shift();
  $('dlgwho').textContent = who; $('dlgline').textContent = line; { const ml = line.includes('\n'); $('dlgline').style.whiteSpace = ml ? 'pre-line' : ''; $('dlgline').style.unicodeBidi = ml ? 'plaintext' : ''; } // a Hebrew line + transliteration (js/activists.js)
  const f = faces[who];
  $('dlgface').style.display = f ? 'block' : 'none'; if (f) $('dlgface').src = f; $('dialogue').classList.toggle('noface', !f); portraits.show(f, line);
  $('dialogue').style.display = 'block'; dlgNext(true); beep(520, 0.04, 'triangle');
}
function dlgNext(on) { const nx = document.querySelector('#dialogue .next'); if (nx) nx.style.visibility = on ? '' : 'hidden'; } // no "tap to continue" under a choice: only its buttons answer (playtest B1)
$('dialogue').addEventListener('click', () => { if (!choiceOpen) nextLine(); }); // a tap beside the choice buttons must not hide the box while the choice still holds Eddy (playtest B1)

// ------------------------------------------------------------------ Kaasdows XL
const BUYERS = ['Snackbar Bij Henk', 'Mo van de markt', 'Grillroom Zuid', 'Tante Gerda', 'Frituur Het Gouden Frietje', 'Restaurant De Lepel', 'Anonymous (Lampas?)', 'Kees from Spekbuurt'];
const bids = {};
function bidFor(d) { if (!bids[d.id]) bids[d.id] = { who: BUYERS[Math.floor(Math.random() * BUYERS.length)], amount: Math.round(d.price * (0.9 + Math.random() * 0.25) / 5) * 5 }; if (d.id === 'doner') bids[d.id].who = 'orhan_expres · Beverkaas'; /* he turns up again in De Bazaar */ return bids[d.id]; }
const TABLE_COST = 600 * M, NAKNIK_COST = 450 * M, NAKNIK_INCOME = 0;
// balance 2026-11-19, the slow start: a Hulpje runs two Naknikim (playtest 2026-12-09 G1), a Mengmeester five (T9 rescale; one Naknik per mixer, T1), a Kruidenhandelaar as many as there are tables
const nakCap = () => Math.min(loods.naknikCap(), rankNow() < NAK_BY_RANK.length ? Math.max(0, NAK_BY_RANK[rankNow()] - econ.whNaknik()) : Infinity) + (contracten ? contracten.temps() : 0); // temps stand on top, at their own table (js/contracten.js) // the rank's Naknikim count the Panden too (economy.js NAK_BY_RANK) // balance 2026-11-15: no passive timer, Naknikim earn by mixing
let pcTab = 'sell', pcMode = 'pc';
const LOOT_PRICE = 150 * M;
const icons = [['wijzer', '?', 'Wegwijzer'], ['beurs', '%', 'Kruidenbeurs'], ['meng', 'B', 'Mengkamer'], ['inkoop', '€', 'Inkoop · Willem'], ['rapport', 'D', 'Dagrapport'], ['hire', 'N', 'Naknik Uitzendbureau'], ['shop', 'M', 'Buy mixing table'], ['loods', '▦', 'De Loods'], ['potjes', '◍', "Eddy's Potjes"], ['tender', 'A', 'Aanbestedingen'], ['kamer', 'K', 'De Kaaskamer'], ['sell', 'K', 'Kaasplaats'], ['jobs', 'J', 'Klusbord'], ['werk', '⚙', 'Werkplaats'], ['plan', 'P', 'Plannenbord'], ['map', '⌖', 'Map of Kaasland'], ['bank', 'W', 'My Wilders'], ['bills', '€', 'Rekeningen'], ['garage', 'G', 'Garage Mo'], ['rep', '♥', 'Buurten'], ['krant', 'K', 'Krant voor het Kaasvolk'], ['buurt', 'B', 'Buurtkaart'], ['ideas', 'I', 'Ideeënboek'], ['woning', 'H', 'Woning'], ['media', '♪', 'Mediaspeler']]; // grouped: the spice chain first (Wegwijzer explains it), then extra money, then costs, then the rest
// the spice economy (js/economy.js): market days, the Kruidenbeurs and warehouse stock. Owned territories make the home market cheaper.
let pcHelp = null; // js/pchelp.js, set up with the Kaasdows shell
let freddy = null; // js/freddy.js, set up once the phone exists
let activists = null; // js/activists.js, set up after Freddy
let blokaas = null; // js/blokaas.js, set up after the activists
let vbel = null; // js/voorraadbel.js: low-stock calls from the Naknikim
let npcs = null; // js/npcs.js, set up once the street and the mission engine exist
let phone = null; // js/phone.js, Hakan's kipkraud calls
const econ = createEconomy({ dayDone: () => !!vandaag && vandaag.dayDone(), dockFrom: () => `0${TRUCK_SLOTS.in[0]}:00`, fresh: (id) => tutorial.fresh(id), easy: (id) => id === 'schmatzel' && tutorial.active(), /* during Shooki's tour Dad's old friend takes what there is (js/tutorial.js) */ lateOrder: (id) => !!orders && orders.wasLate(id), kaping: (j) => kapingGo(j), crew: () => crew, tender: (ph, rows) => (contracten ? contracten.deliver(ph, rows) : 0), tenderKg: () => (contracten ? contracten.wantKg() : null), reportExtra: () => { crew.catchUp(); return crew.rotaHTML() + (contracten ? contracten.reportHTML() : ''); }, /* the rest rota's line (js/crew.js, playtest 2026-12-11 T8) */ temps: () => (contracten ? contracten.temps() : 0), onMixed: (m) => { if (m && m.kg > 0) skXp('mengen', Math.min(15, Math.max(1, Math.round(m.kg / (25 * K)))), `Tonight's batch: ${Math.round(m.kg)} kg.`); return potjes ? potjes.preFill(m) : null; }, regularsKg: () => (stam ? stam.expectKg() : null), repair: () => (stations ? stations.repair() : null), inkoopLine: () => (stations ? stations.inkoopLine() : null), onUnlock: (o) => onUnlock(o), onKg: (kg) => { if (top10) top10.sold(kg); }, onBuy: (id, kg) => { if (blokaas) blokaas.onOrder(id, kg); }, wacht: (cid, g) => (brep ? brep.wacht(cid, g) : null), onSale: (cid, ok) => { if (kroon && cid) kroon.sold('home', ok); return brep && brep.sale(cid, ok); }, onGroup: (n, ok) => { if (kroon) kroon.groupSold(n, ok); return brep && brep.group(n, ok); }, onKaping: () => { if (kroon) kroon.kaping(); }, kroonOn: () => !!(kroon && kroon.on()), kroonWho: () => (kroon ? kroon.who().id : null), sellBias: (cid) => (brep ? brep.sellBias(cid) : 1) * (blokaas ? blokaas.sellBias(cid) : 1) * (top10 ? top10.sellBias() : 1) * (kroon && cid ? kroon.bias('home') : 1) * (kamer ? kamer.payMul() : 1), groupBias: (n) => (brep ? brep.groupBias(n) : 1) * (kamer ? kamer.payMul() : 1) * (kroon ? kroon.groupBias(n) : 1), heatBias: (f) => (brep ? brep.heatBias(f) : 0), homeCrew: () => (Array.isArray(state.crew) ? state.crew : []).filter((m, i) => m && !m.away && !(naknikim[i] && naknikim[i].userData.jar)).map((m) => ({ tempo: m.tempo, skill: m.skill, nap: m.mood < 25 })), /* the vullers at the jar line (js/potjes.js) don't mix bulk */ helpKg: () => (prod ? prod.helpKg() : 0), boost: () => { const b = loods ? loods.boost() : {}; if (woning && woning.hokStorage()) b.cap = (b.cap || 0) + 80; if (vaard) { /* Mengen (js/vaardigheden.js): fewer slips, stars, kilos */ b.care = (b.care ?? 1) * Math.max(0.15, 1 - skFx('mxCare')); if (skFx('mxQ')) b.q = (b.q || 0) + skFx('mxQ'); if (skFx('mxKg')) b.mix = (b.mix || 1) * (1 + skFx('mxKg')); } return b; }, state, addMoney: mny('verkoop', 'inkoop'), toast, tip: (k) => { tips.show(k); if (k === 'order' && vandaag) vandaag.note('order'); }, endDay: () => endDay(), onPlan: () => { updateObjective(); }, spoed: (j, el) => (spoed ? spoed.offer(j, el) : null), holdArrivals: () => !!goederen && state.step === 'free' && !(state.tut && !state.tut.done), morning: (n) => !!(ochtend && ochtend.overnight(n)), foreman: () => !!(stations && stations.foreman()), foremanHTML: () => (stations ? stations.foremanHTML() : ''), foremanBind: (b, rr) => { if (stations) stations.foremanBind(b, rr); }, foremanOwn: () => { if (stations) stations.foremanOwn(); }, onDay: (d) => { if (ochtend) ochtend.begin(); if (cjibPost) cjibPost.onDay(d); if (stations) stations.onDay(d); if (klok) klok.newDay(); if (goederen) goederen.onDay(d); if (spoed) spoed.onDay(d); if (brep) brep.onDay(d); if (bills) { bills.onDay(d); if (stats && (d - 1) % 7 === 0 && state.bills.last && state.bills.last.paid === true && state.bills.last.week === bills.weekOf(d) - 1) stats.add('billsPaid'); } if (winkels) winkels.onDay(d); if (binnen) binnen.onDay(d); if (stam) stam.onDay(d); if (top10) top10.onDay(d); if (potjes) potjes.onDay(d); if (contracten) contracten.onDay(d); if (naam) naam.onDay(d); if (stats) stats.onDay(d); if (kroon) kroon.onDay(d); if (kamer) { kamer.onDay(d); venster(); } if (tegenzet) tegenzet.onDay(d); if (ui.obj) updateObjective(); }, reportTop: () => (kraak ? kraak.cardHTML() : '') + (kroon ? kroon.cardHTML() : '') + (tegenzet ? tegenzet.cardHTML() : ''), reportTopBind: (b, rr) => { if (kraak) kraak.bind(b, rr); if (kroon) kroon.bind(b, rr); if (tegenzet) tegenzet.bind(b, rr); }, daily: () => { const d = dailyChallenge(); return d && { date: d.date, name: JOINTS.find(([, id]) => id === d.id)[0], mod: mission.REMIX_MODS[d.remix.mod].name, best: state.daily && state.daily.date === d.date ? state.daily.best : 0 }; }, save: () => writeSave(), siege: true, away: () => { const cr = Array.isArray(state.crew) ? state.crew : []; let n = cr.filter((c, i) => c && c.away && !(naknikim[i] && naknikim[i].userData.jar)).length; for (const m of naknikim) if (m.userData.jar) n++; return n; }, /* away on errands, and the vullers at the jar line (js/potjes.js), don't mix bulk */ extraJobs: () => (state.ws && state.ws.pc && state.ws.pc.ram ? 1 : 0), joints: () => ['schmatzel', ...JOINTS.filter(([, id]) => owns(id)).map(([, id]) => id)], discount: () => d1Owned() * 0.03 + (state.district1 ? 0.06 : 0),
  demand: (d) => (world ? world.demand(d) : 1), priceBias: (id, d) => (world ? world.priceBias(id, d) : 1), truckLate: (d) => !!(world && world.truckLate(d)), weatherName: () => (world ? world.weather().name : 'Bad weather'), // Kaasland leeft (js/kaasweer.js)
  dayLine: () => (world ? `${world.weather().icon} ${world.cal().wdName}, ${world.weather().name.toLowerCase()} ${world.weather().temp}°${world.cal().holi ? `, ${world.cal().holi.name}` : ''}. ` : ''),
  onSiege: (win, sg) => { if (tegenzet) tegenzet.siege(win, sg); }, onRaid: (r) => { tutorial.won(r.id); if (tegenzet) tegenzet.raid(r); if (kroon) kroon.raid(r); if (kamer && HAAG_JOINTS.includes(r.id)) kamer.raid(r.id); if (world) world.note('raid', { id: r.id, name: (JOINTS.find(([, id]) => id === r.id) || [hallOf(r.id) ? hallOf(r.id).hall.name : r.id])[0], grade: r.grade, remix: !!r.remix }); }, onStrikes: (s) => { if (world) world.note('strike', { text: s.join(' ') }); } });
tegenzet = createTegenzet({ season: () => !!(kroon && kroon.on()), state, econ, addMoney: mny('buit', 'bende'), toast, save: () => writeSave(), crew: () => crew, leave: (name) => crewLeave(name), /* Weggekaapt: one named Naknik goes, the figures re-spawn on their spots (as dropTemps) */ joints: () => JOINTS.filter(([, id]) => owns(id)).map(([, id]) => id), jointName: (id) => (JOINTS.find(([, j]) => j === id) || [id])[0], weekday: (d) => (world ? world.cal(d).wd : -1), note: (k, d) => { if (world) world.note(k, d); },
  hold: () => !!econ.siegeDue() || !!(verhaal && verhaal.isOpen()), way: (id) => { if (raidBlock()) { toast('NOT TODAY', `${raidBlock()} ${econ.NEXT_DAY}`, 4); return; } closePC(); wayToJoint(id); } }); // the Dagrapport's Raid button: the route, as the map's Wijs de weg
kroon = createKroon({ state, econ, addMoney: mny('buit', 'overig'), toast, beep, save: () => writeSave(), weekday: (d) => (world ? world.cal(d).wd : -1), jointName: (id) => (JOINTS.find(([, j]) => j === id) || [id])[0], star: () => { if (naam) naam.ensure().stars++; },
  joints: (all) => Object.fromEntries([['home', D1], ['kaas', LAMPAS], ['hip', NOSH], ['dok', ABD], ['zand', PARA], ['haag', HAAG]].map(([k, L]) => [k, L.map(([, id]) => id).filter((id) => all || owns(id))])),
  way: (id) => { if (raidBlock()) { toast('NOT TODAY', `${raidBlock()} ${econ.NEXT_DAY}`, 4); return; } closePC(); wayToJoint(id); },
  truck: () => (econ.ensure().jobs || []).some((j) => j.kind === 'kaping' && j.f === kroon.who().id && !j.done), hall: (h) => kroonHall(h), openJobs: () => openPC('jobs'), openKrant: () => openPC('krant') });
// the closing raid of a season: the challenger's own hall, out of town. Those towns aren't built, so no A10: the loading card, then the van pulls up there
function kroonHall(h) {
  if (!h || h.state !== 'open' || mission.active || tripOn()) return;
  if (raidBlock()) { toast('NOT TODAY', `${raidBlock()} ${econ.NEXT_DAY}`, 4); return; }
  if (wijk && wijk.active) { toast('DE KROON', `${h.place} is a long drive. Go home first and take the Oofmobiel from there.`, 4); return; }
  closePC(); clearPlayerSplats(); clock.getDelta(); mission.enter(h.id);
}
brep = createBuurtRep({ state, econ, toast, save: () => writeSave() });
const haggle = createHaggle({ skill: skFx, xp: skXp, onDeal: (who, how) => (how === 'deal' && stats && stats.add('haggles'), how === 'deal' && vandaag && vandaag.note('haggle'), brep.add('kade', how === 'caught' ? -3 : 1, how === 'caught' ? `caught telling ${who} a story` : null)), state, day: () => econ.ensure().day, toast, beep, save: () => writeSave() });
let guide = null; // js/guide.js, set up once the street, the van and the NPCs exist
ffocus = createFightFocus({ state });
const RAID_TIPS = ['mission', 'shield', 'remix', 'heist', 'siege', 'nv', 'nade', 'plate', 'park', 'parking', 'clamp']; // tips that belong in a raid; the rest wait until Eddy is back on the street
const tips = createTips({ state, beep, save: () => writeSave(), held: (k) => !!(guide && guide.on() && guide.script && GUIDE_TIPS.includes(k)), busy: () => !!(guide && guide.showing()) || !!(oofDrive.johan && oofDrive.johan.ph !== 'wait'), hold: (k) => { try { return !!(ffocus && ffocus.on && k !== 'mission' && k !== 'shield') || /* the first raid's controls come before the fight, not after it (gameplay audit G4) */ !!(mission.active && !RAID_TIPS.includes(k)) || !!(oofDrive.active && oofDrive.pol.on) || (k === 'drive' && !oofDrive.active) || (state.step === 'free' && !state.inPC && !mission.active && !oofDrive.active && !fiets.current && k !== tips.showing() && !calmOK('tip')); /* on foot on the street: not on the heels of a talk, a call or the morning card (js/ochtend.js) */ } catch (e) { return false; } }, noKrant: () => !UNLOCK.krant.ok(), away: () => { try { return !!(state.inDialogue || choiceOpen || (mission.invOpen && mission.invOpen()) || (hub && hub.isOpen()) || (ochtend && ochtend.isOpen())); } catch (e) { return false; } }, inRaid: () => !!(mission && mission.active) }); // a dialogue or choice is up, or the Inventory / Overzicht (the tip opened over them: playtest U5): the tip card waits (choiceOpen is declared further down)
const tutorial = createTutorial({ canRaid: () => !econ.raidWhy(), state, econ, toast, beep, save: () => writeSave(), dialogue, choice, objective: () => updateObjective(), guided: () => !!(guide && guide.on()), refresh: () => { if (state.inPC && pcMode === 'pc' && $('pc').style.display === 'block') renderPC(); } });
const stall = createSpiceStall({ state, econ, haggle, addMoney: mny('verkoop', 'inkoop'), toast, save: () => writeSave() });
const rankNow = () => econ.rank().i; // the story-gated rank (T1 A3): every rank gate reads this one
// the slow hustle: the new PC tabs open along the way, not all at the start
const UNLOCK = {
  werk: { ok: () => (econ.feat('werk') && econ.has('opknappen')) || !!(state.ws && (state.ws.built || state.ws.repaired)), why: 'De Werkplaats comes in Act 3: finish the Noshgey Kariot, then go and see Monteur Mo under the railway.' }, // 2026-11-29: Henk's repair table comes first, in Act 2
  garage: { ok: () => !!(state.drives && Object.keys(state.drives).length) || !!state.district1, why: 'Take the Oofmobiel for a drive first.' },
  krant: { ok: () => state.step === 'free' && !tutorial.active(), why: 'The paper boy only delivers to proper businesses. Finish the tour with Shooki first.' },
  plan: { ok: () => !!state.district1 || !!state.ngp, why: 'Take all of Kipkruidenkwartier first. Then Kevin and the Fluisteraar start talking about night work.' }, // New Game+ keeps the night work you already opened
};
// The first hour (lead designer P3, 2026-12-06): until Kipkruidenkwartier is taken (state.district1) the desktop shows the
// spice chain (Kruidenbeurs, De Loods, Mengkamer, Dagrapport), the Klusbord and the Chapter 0 tools, nothing else. The rest
// comes in two small batches so no milestone dumps eight new programs at once: Buurten and the Krant with District 1 (next
// to the Plannenbord), the others halfway through Act 1 (milestone a1half), or sooner when the game needs them: a bill to
// pay, a van to fix, a first idea, a first klusje. A tab a save has already seen stays; New Game+ keeps everything.
// Tabs that are still locked (UNLOCK) are off the desktop too, until they open.
const half = () => !!(econ.ensure().unl || {}).a1half;
const LATER = {
  rep: () => !!state.district1, krant: () => !!state.district1,
  woning: half, // the catalogue at home still opens it
  bills: () => half() || !!(bills && bills.owing()),
  garage: () => half() || garage.ensure().wear >= 30 || !!garage.ensure().clamp,
  ideas: () => half() || Object.keys(econ.ensure().ideas || {}).length > 0,
  buurt: () => half() || Object.keys((state.winkels || {}).jobs || {}).length > 0,
};
const onDesk = (id) => !LATER[id] || !!state.ngp || (Array.isArray(state.seenTabs) && state.seenTabs.includes(id)) || LATER[id]();
const canDo = (k) => (k === 'rank1' ? rankNow() >= 1 : k === 'heist' ? !!(state.heists && state.heists.done && state.heists.done.tutorial) : UNLOCK[k] ? UNLOCK[k].ok() : true);
const ws = createWorkshop({ actOpen: (n) => actOpen(n), rank: rankNow, state, econ, addMoney: mny('handel', 'loods'), toast, beep, haggle, save: () => writeSave() });
const actOpen = (n) => (n === 2 ? econ.feat('a2parts') : n === 3 ? econ.feat('a3parts') : true); // per-act extras: a first joint in that act (milestones a2in / a3in, js/economy.js)
const actNights = (f) => (f === 'noshgey' ? econ.feat('a2nights') : f === 'abdavissies' ? econ.feat('a3nights') : true); // their night targets and sieges: halfway through the act
const garage = createGarage({ fineX: () => (kLaw('parkeer') < 0 ? 2 : 1), skill: skFx, books: () => henk, bills: () => bills, tip: (k) => tips.show(k), actOpen, rank: rankNow, state, econ, addMoney: mny('overig', 'auto'), toast, save: () => writeSave(), onPaint: (c) => paintVan(c), phone: () => phone, livery: () => liveryNow() });
const crew = createCrew({ can: canDo, state, econ, ws, addMoney: mny('overig', 'personeel'), toast, save: () => writeSave() });
bills = createBills({ kas, naam: () => naam, state, econ, garage, crew, loods: () => loods, woning: () => woning, rank: () => rankNow(), addMoney: mny('overig', 'rekening'), toast, tip: (k) => tips.show(k), save: () => writeSave(),
  eligible: () => !!state.table && state.step === 'free' && !tutorial.active(), dayName: (d) => (world ? world.cal(d).wdName : '') });
naam = createNaam({ state, econ, rank: () => rankNow(), addMoney: mny('overig', 'naam'), toast, beep, save: () => writeSave(), endCard: (c) => verhaal && verhaal.chapterCard(null, null, c), fact: (k, d) => world && world.note(k, d) }); // endCard: the Nalatenschap ending (T1 B1); fact: the Kaasland fonds in the Krant (P5)
const heists = createHeists({ xp: skXp, covered: () => transit.busy, nightsOpen: (f) => actNights(f), extraTarget: () => [kraak && kraak.target(), blokaas && blokaas.heistTarget()].filter(Boolean), topHTML: () => (kraak ? kraak.html() : ''), topBind: (b, rr) => { if (kraak) kraak.bind(b, rr); }, rank: rankNow, state, econ, garage, addMoney: mny('buit', 'wapens'), toast, save: () => writeSave(), closePC: () => closePC(),
  levels: () => JOINTS.filter((j) => !HAAG.includes(j)) /* no Nachtklussen in Den Kaas: the ministries never close */.map(([name, id, , ok]) => ({ id, name, faction: NOSH.some((j) => j[1] === id) ? 'noshgey' : ABD.some((j) => j[1] === id) ? 'abdavissies' : PARA.some((j) => j[1] === id) ? 'paravim' : 'lampas', owned: owns(id), unlocked: typeof ok === 'function' ? !!ok() : id === 'spekbuurt' || owns('spekbuurt') })),
  go: function heistGo(id, h) { // drive there first, park round the corner, then the night begins
    if (mission.active || tripOn()) return; if (!econ.canRaid()) { raidRefused(); return; }
    if (klok && !klok.isNight()) { choice('Eddy Jr.', `It is ${klok.label()}. A Nachtklus needs the dark: the street is still full of people.`, ['Wait until dark (20:30)', 'Not now'], (k) => { if (k === 0) { klok.waitUntil(20.5); heistGo(id, h); } }); return; }
    econ.startRaid(); const j = JOINTS.find((x) => x[1] === id);
    oofDrive.start({ van: garage.stats(), from: 'Kipkruidenkwartier', to: j ? j[0] : h.to || id, target: j && j[4], theme: h.theme, mission: 'Lights off. Park round the corner.', onDone: (res) => {
      clearPlayerSplats(); clock.getDelta();
      if (res.arrived) { mission.enter(id, { heist: h }); return; }
      toast('NACHTKLUS OFF', 'The Oofmobiel never made it. The job is off for tonight.', 3.5); writeSave();
    } });
  } });
// De Kaaskamer (js/kaaskamer.js): every second Donderdag a law about spice
kamer = createKaaskamer({ state, econ, addMoney: mny('overig', 'overig'), toast, beep, save: () => writeSave(), weekday: (d) => (world ? world.cal(d).wd : -1), joints: () => HAAG_JOINTS.filter(owns), johan: () => (state.haag && state.haag.johan) || null, jointName: (id) => (JOINTS.find(([, j]) => j === id) || [id])[0],
  way: (id) => { if (raidBlock()) { toast('NOT TODAY', `${raidBlock()} ${econ.NEXT_DAY}`, 4); return; } closePC(); wayToJoint(id); }, ride: (check) => kaasRit(check), openTab: (t) => openPC(t), changed: () => { venster(); updateObjective(); } });
{ const t0 = garage.addTicket; garage.addTicket = (w) => { kamer.fined('a parking ticket'); return t0(w); }; } // Orde & Netheid reads his file
function venster() { const v = kLaw('venster'); TRUCK_SLOTS.in[0] = v > 0 ? 8 : 9; TRUCK_SLOTS.in[1] = v < 0 ? 10.5 : 11.5; TRUCK_SLOTS.out[0] = v > 0 ? 15 : 16; TRUCK_SLOTS.out[1] = v < 0 ? 17.5 : 18.5; } // Wet Venstertijden: the trucks' hours (js/goederen.js)
// De Grote Kraak (js/kraak.js): the plan is on the Plannenbord. Aalsmeer isn't built, so the night starts in front of the hall, as at a challenger's (kroonHall)
kraak = createKraak({ state, econ, addMoney: mny('buit', 'overig'), toast, dialogue, choice, save: () => writeSave(), xp: skXp, crew: () => crew, season: () => !!(kroon && kroon.on()), running: () => !!mission && mission.active, addHot: (n) => heists.addHot(n, 'lampas'),
  joints: () => LAMPAS.filter(([, id, , ok]) => owns(id) || (typeof ok === 'function' ? ok() : ok !== false)).map(([name, id]) => ({ id, name })), tools: () => ({ ...heists.ensure().tools, nv: !!heists.ensure().tools.nv || !!(state.gear && state.gear.nvg) }),
  blocked: () => { const r = raidBlock(); return r ? `${r} ${econ.NEXT_DAY}` : tripOn() ? 'Finish the drive first.' : wijk && wijk.active ? 'It is a long drive. Go home first and take the Oofmobiel from there.' : null; },
  isNight: () => !klok || klok.isNight(), waitNight: () => klok.waitUntil(20.5), openPlan: () => openPC('plan'), closePC: () => closePC(), covered: () => transit.busy, refresh: () => { updateObjective(); if (state.inPC && pcMode === 'pc' && $('pc').style.display === 'block') renderPC(); },
  enter: (id, h) => { closePC(); clearPlayerSplats(); clock.getDelta(); mission.enter(id, { heist: h }); }, trophy: () => hangClock(),
  flee: (o, done) => { if (tripOn() || mission.active) return; // the bank with the alarm on: S108 → A10 → the garage of Kevin's uncle (js/goudvlucht.js)
    oofDrive.start({ van: garage.stats(), from: 'De Kaaslandsche Bank', to: "the garage of Kevin's uncle", theme: o.far ? 'nosh' : 'sand', fromKey: 'lampas', skipStreet: true, noPay: true, goud: { n: o.n, cars: o.cars }, onDone: (res) => { clearPlayerSplats(); clock.getDelta(); done(res.goud || null); writeSave(); updateObjective(); } }); },
  truckGo: (done, T) => { if (tripOn() || mission.active) return 'Finish what you are doing first.'; if (wijk && wijk.active) return 'Go home first: the trip starts from there.'; if (econ.today().plan === 'raid') return `Today is a raid day: the van is out. ${econ.NEXT_DAY}`; if (!econ.canDrive()) return `Today's delivery run is done, and this truck takes a whole trip. ${econ.NEXT_DAY}`; return kapingGo({ f: T.spec, truck: T.truck, n: -1, done }); } });
let goudStop = null, opaHangt = null;
function hangClock() {
  if (!opaHangt && state.kraak && state.kraak.doek) { // the museum's: above the mixing table, facing whoever stands at it
    LANDMARKS.rijks.opa = false; opaHangt = opaDoek(THREE, canvasTex); opaHangt.position.set(mixTable.position.x, 2.75, mixTable.position.z - 0.95); wh.add(opaHangt);
    addInteract({ obj: opaHangt, pos: () => opaHangt.position, r: 2.4, enabled: () => state.step === 'free' && !mission.active && !!(state.kraak && state.kraak.doek), label: () => 'Great-great-grandfather', act: () => toast('EDUARD, THE FIRST EDDY', kraak.opaLine(), 4) });
  }
  if (!goudStop && state.kraak && state.kraak.bar) { goudStop = goldStop(THREE); goudStop.position.set(WH.doorX0 + 0.35, 0.12, WH.z1 + 0.4); goudStop.rotation.y = 0.5; wh.add(goudStop); } if (kraakKlok || !(state.kraak && state.kraak.clock)) return; kraakKlok = auctionClock(THREE, canvasTex); kraakKlok.position.set(-6.5, 2.2, WH.z0 + 0.2); wh.add(kraakKlok); } // the trophy: the auction clock on the back wall of the warehouse
function paintVan(c) { oof.traverse((o) => { if (o.userData && o.userData.paint) o.userData.paint.color.setHex(c); }); }
const pcHidden = ['tender', 'potjes', 'inkoop', 'rep', 'bills', 'krant', 'beurs', 'meng', 'rapport', 'jobs', 'ideas', 'werk', 'garage', 'plan', 'woning', 'loods']; // need the mixing table first
function pcPrograms() {
  if (pcMode !== 'pc') return [];
  const hasWillem = !!(stations && stations.ensure().inkoop.willem);
  return icons.filter(([id]) => (!pcHidden.includes(id) || state.table) && (id !== 'inkoop' || hasWillem) && tutorial.showTab(id) && !(id === 'loods' && tutorial.active()) && (id !== 'potjes' || !!(potjes && potjes.visible())) && (id !== 'tender' || !!(contracten && contracten.visible())) && (id !== 'kamer' || !!(kamer && kamer.visible())) && onDesk(id) && !(UNLOCK[id] && !UNLOCK[id].ok())).map(([id, , label0]) => {
    const label = id === 'shop' && state.table ? (econ.feat('repair') ? 'Equipment' : 'Mixing table') : label0; // the mixing-table shop sells the stations too (js/stations.js); bought, it no longer says "Buy" (playtest 2026-12-09, section 4)
    if (!tutorial.active() && UNLOCK[id] && UNLOCK[id].ok()) tutorial.markNew(id); // a tab that just opened up gets a NEW badge
    return { id, label, isNew: tutorial.isNew(id) && !(pcTab === id && kd.winOpen) };
  });
}
const media = createMedia({ $, duck: (k) => setDuck('media', k) });
const kd = createKaasdows({ $, beep, programs: pcPrograms, afterIcons: (el, progs) => { if (pcHelp) pcHelp.hoverIcons(el, progs); }, refresh: () => renderPC(), money: () => 'W ' + state.money.toLocaleString('nl-NL'),
  user: () => ({ name: 'Eddy Jr.', face: faces['Eddy Jr.'] }),
  onOpenTab: (id) => { pcTab = id; renderPC(); }, onLogoff: () => closePC(),
  help: (tab) => { if (!(tab && tips.again('tab:' + tab))) kd.msg('Kaasdows Help', 'Click (or tap) an icon on the desktop, or pick a program from the green <b>start</b> button. The <b>×</b> closes a window, <b>_</b> tucks it away on the taskbar. Log off with the red button bottom-right, or <b>Esc</b>.'); } });
pcHelp = createPcHelp({ kraak: () => (kraak ? kraak.todo() : null), kroon: () => (kroon ? kroon.todo() : null), kamer: () => (kamer ? kamer.todo() : null), haag: () => (denkaas ? denkaas.todo() : null), tegenzet: () => (tegenzet ? tegenzet.todo() : null), junkLeft: () => junkDefs.length - state.sold.size, potjes: () => potjes, naam: () => naam, tender: () => (contracten ? contracten.todo() : null), state, econ, willem: () => { if (!stations || !econ.feat('inkoop') || !(loods && loods.has('hal'))) return null; const k = stations.ensure().inkoop; return k.willem ? null : { pc: !!k.pc, cost: (k.pc ? 0 : INKOOP_PC_COST) + WILLEM_COST }; }, voorman: () => (stations ? stations.foremanAdvice() : null), foreman: () => !!(stations && stations.foreman()), // Willem de Inkoper not hired yet, once he can be (playtest 2026-12-10 T5)
   open: (t, sub) => { pcHelp.hideTip(); if (sub) pcnav.pick(t, sub); if (pcMode !== 'pc') return; if (!pcPrograms().some((p) => p.id === t)) { toast('NOT YET', `${(icons.find(([i]) => i === t) || [, , t])[2]} is not on your pc yet.`, 2); return; } kd.open(t); }, label: (t) => (icons.find(([i]) => i === t) || [, , t])[2], has: (t) => pcPrograms().some((p) => p.id === t) || (pcMode !== 'pc' && tabOpen(t)),
  bills: () => bills, garage: () => garage, loods: () => loods, nakRoom: () => ({ cap: nakCap(), home: loods.naknikCap() }), rank: () => { const r = econ.rank(); return { name: r.name, next: r.next ? r.next[1] : null, wait: r.wait ? r.wait.act : null, need: r.next ? Math.max(0, r.next[0] - Math.round(econ.ensure().rep)) : 0 }; }, newTabs: () => pcPrograms().filter((p) => p.isNew).map((p) => p.id), quiet: () => tutorial.active() });
$('pcmedia').innerHTML = KD_ICONS.media; $('pcmedia').onclick = (e) => { e.stopPropagation(); kd.open('media'); }; // the tray note while music plays
function openPC(tab = 'sell', mode = 'pc') { if (mission && mission.active) { toast(tab === 'map' ? 'NO MAP IN A RAID' : 'NOT DURING A RAID', 'Kaasdows waits at home. Finish the job or leave in the van.', 1.8); return; } // the PC opened under the raid HUD and closing it put the street objective back (playtest B2)
  if (verhaal) verhaal.defer(); if (top10) top10.defer(); // a chapter or Top 10 card waits until the PC is shut instead of sitting on top of it (playtest 2026-12-10 U4)
  kmap.warm(); // paint the aerial map while the desktop is open, so the map tab is instant
  pcTab = tab || pcTab; pcMode = mode; state.inPC = true; $('pc').style.display = 'block'; document.body.classList.add('pcup'); kd.login(mode, !tab); renderPC(); $('winbody').scrollTop = 0; // not the last session's scroll (playtest 2026-12-10 U4)
}
const pcShown = () => $('pc').style.display === 'block'; // the PC is up even when a choice opened from it cleared state.inPC: cards wait for this (U4)
function closePC() { if (buurt && buurt.isOpen()) { buurt.close(); return; } media.stop(); document.body.classList.remove('pcup'); if (!state.inPC || $('pc').style.display !== 'block') { state.inPC = false; $('pc').style.display = 'none'; return; } kd.logoff(); state.inPC = false; $('pc').style.display = 'none'; document.body.classList.remove('ui-modal', 'pc-open'); afterPC(); } // now, not at js/mobileui.js's next 250 ms tick: a toast fired just after (NEW GAME+ from the map) was marked as from inside the window and sat over the PC when it opened again (playtest 2026-12-14 s3 E8)
// the window's ×: shuts the program and shows the desktop (the Oofmobiel planner has no desktop, so it logs off)
$('pcclose').onclick = (e) => { e.stopPropagation(); if (pcMode === 'van') closePC(); else kd.closeWindow(); };
const PC_TITLE = { wijzer: 'Wegwijzer · how it all fits together', buurt: 'Buurtkaart', krant: 'Krant voor het Kaasvolk', sell: 'Kaasplaats', hire: 'Naknik Uitzendbureau', shop: 'Mixing table', inkoop: 'Inkoop · Willem de Inkoper', beurs: 'Kruidenbeurs', meng: 'Mengkamer', rapport: 'Dagrapport', jobs: 'Klusbord', ideas: 'Ideeënboek', werk: 'Werkplaats', garage: 'Garage Mo', plan: 'Plannenbord', map: 'Map of Kaasland', woning: 'Woning', loods: 'De Loods', potjes: "Eddy's Potjes", tender: 'Aanbestedingen', kamer: 'De Kaaskamer', bank: 'My Wilders', media: 'Kaasdows Mediaspeler' };
function renderPC() {
  const bar = $('winbody') && $('winbody').firstElementChild, keep = bar && bar.classList.contains('pch') && bar.dataset.t === pcTab ? bar.classList.contains('open') : null; // the same program re-rendering keeps its help bar as it was
  renderPCInner(); if (pcMode === 'pc' && kd.winOpen && pcHelp) pcHelp.decorate($('winbody'), pcTab, keep);
  if (pcMode === 'pc' && kd.winOpen) pcnav.decorate($('winbody')); // a long program gets a "Ga naar" bar to its sections
}
function renderPCInner() {
  kd.setTab(pcTab);
  kd.render(pcPrograms(), pcTab, pcMode === 'van' ? 'Oofmobiel' : PC_TITLE[pcTab] || 'Kaasdows', pcMode === 'van' ? 'van' : pcTab);
  refreshPCMoney();
  if (pcMode === 'pc' && !kd.winOpen) return; // the desktop is showing: nothing to draw inside a window
  if (pcMode === 'pc') { tutorial.opened(pcTab); if (!UNLOCK[pcTab] || UNLOCK[pcTab].ok()) tips.show('tab:' + pcTab); }
  const body = $('winbody'); const title = $('wintitle');
  const fmt = (n) => 'W ' + n.toLocaleString('nl-NL');
  if (pcMode === 'van') {
    title.textContent = 'Oofmobiel · Where to?';
    const hv = woning ? woning.vanHomes() : []; // Eddy's own house is across town (js/woning.js)
    body.innerHTML = (hv.length ? `<div class="well" style="margin-bottom:8px"><b>Home</b> · ${hv.map((h) => `<button class="b95" data-home="${h.tier}">Drive home · ${h.name}${h.home ? '' : ' (move in)'}</button>`).join(' ')}</div>` : '') + mapHTML(true); bindMap();
    body.querySelectorAll('[data-home]').forEach((b) => b.onclick = () => { closePC(); woning.driveHome(+b.dataset.home); });
    return;
  }
  if (pcTab === 'wijzer') { title.textContent = 'Wegwijzer · how it all fits together'; body.innerHTML = pcHelp.wijzerHTML(); body.scrollTop = 0; pcHelp.bindWijzer(body); return; }
  if (haggle.tab() === pcTab) tips.show('haggle');
  if (haggle.tab() === pcTab) { title.textContent = haggle.title(); body.innerHTML = haggle.html(); body.scrollTop = 0; haggle.bind(body, renderPC); return; } // a negotiation takes over its tab until it ends
  if (pcTab === 'sell') {
    title.textContent = 'Kaasplaats.kl · Second-hand catering gear';
    const rows = junkDefs.filter((d) => state.listed.has(d.id) && !state.sold.has(d.id));
    const shown = [...rows, ...junkDefs.filter((d) => state.listed.has(d.id) && state.sold.has(d.id))]; // fixed columns, the next Sell always on top and the sold ones greyed below: the button never moves between clicks (playtest 2026-12-06)
    let h = `<div class="well" style="margin-bottom:10px"><b>Welcome to Kaasplaats!</b> Your listings and the best bids.<br>Balance: <b data-bal>${fmt(state.money)}</b></div>`;
    if (!shown.length || state.sold.size === junkDefs.length) h += `<div class="well">${state.sold.size === junkDefs.length ? 'Everything sold! Dad would be proud. (Or jealous.)' : 'No listings yet. Walk around the warehouse and list your old junk (E).'}</div>`;
    else {
      h += '<table class="list" style="table-layout:fixed;width:100%"><colgroup><col><col style="width:22%"><col style="width:26%"><col style="width:84px"></colgroup><tr><th>Listing</th><th>Asking</th><th>Best bid</th><th></th></tr>';
      for (const d of shown) { const b = bidFor(d), done = state.sold.has(d.id); h += `<tr${done ? ' style="opacity:.45"' : ''}><td>${d.name}</td><td>${fmt(d.price)}</td><td class="bid">${fmt(b.amount)}<br><small>${b.who}</small></td><td>${done ? '<button class="b95" disabled style="white-space:nowrap">Sold ✓</button>' : `<button class="b95" data-sell="${d.id}">Sell</button>`}</td></tr>`; }
      h += '</table>';
    }
    if (state.loot) h += `<table class="list" style="margin-top:8px"><tr><th>Listing</th><th>Asking</th><th>Best bid</th><th></th></tr><tr><td>Lampas spice, crate (×${state.loot})<br><small>"slightly borrowed"</small></td><td>${fmt(LOOT_PRICE)}</td><td class="bid">${fmt(LOOT_PRICE)}<br><small>Kees from Spekbuurt</small></td><td><button class="b95" id="sellLoot">Sell all</button></td></tr></table>`;
    const unl = junkDefs.length - state.listed.size;
    if (unl > 0 && state.step !== 'talk') h += `<p>${unl} more item(s) in the warehouse aren't listed yet.</p>`;
    if (state.table) h += econ.machinesHTML(); // Dad's old trade: machines for the joints
    body.innerHTML = h; econ.machinesBind(body, renderPC);
    body.querySelectorAll('[data-sell]').forEach((b) => b.onclick = () => sellItem(b.dataset.sell, b));
    const sl = $('sellLoot'); if (sl) sl.onclick = () => { addMoney(state.loot * LOOT_PRICE, sl, 'buit'); toast('SOLD', `${state.loot} crate(s) of Lampas spice. Kees doesn't ask questions.`, 2); state.loot = 0; writeSave(); renderPC(); };
  } else if (pcTab === 'hire') {
    title.textContent = 'Naknik Uitzendbureau · "They get it done. Mostly."';
    body.innerHTML = (stations ? stations.hireHTML() : '') + (contracten && state.step === 'free' && (rankNow() >= 1 || !tutorial.active()) ? contracten.tempHTML() : '') + solli.html(); solli.bind(body, renderPC); if (stations) stations.bind(body, renderPC); if (contracten) contracten.tempBind(body, renderPC); /* no temps box (W 6.900) above Chapter 0's W 2.500 candidates or during the tour: rank 1 or the tour done (playtest 2026-12-11 D4) */ // Henk and Willem on top, then the day's candidates with a name, a face, stats and a work ethic (js/sollicitanten.js)
  } else if (pcTab === 'shop') {
    title.textContent = 'Van Kruidenburg Wholesale · Mixing tables';
    body.innerHTML = `<div class="well"><b>Mixing table "Basis"</b><br>Steel table, mixing bowl, three sacks of starter spices (paprika, knoflook, komijn: one batch of Kip Shoarma). Fine for beginners.<br><br>Price: <b>${fmt(TABLE_COST)}</b></div><br>
      <button class="b95" id="tableBtn" ${state.table ? 'disabled' : `data-need="${TABLE_COST}"${state.money < TABLE_COST ? ' disabled' : ''}`}>${state.table ? 'Bought' : 'Buy (' + fmt(TABLE_COST) + ')'}</button>` + (stations && state.table ? stations.equipmentHTML() : '');
    $('tableBtn').onclick = buyTable; if (stations) stations.bind(body, renderPC);
    if (state.table && econ.feat('repair')) title.textContent = 'Van Kruidenburg Wholesale · Equipment';
  } else if (pcTab === 'beurs') {
    title.textContent = 'Kruidenbeurs.kl · Spice prices, live-ish';
    body.innerHTML = (ws.hasPC('modem') ? `<div class="well" style="margin-bottom:8px"><b>56k modem</b> · tomorrow's rumour: <i>${econ.rumour()}.</i></div>` : '') + stall.html() + econ.html(); econ.bind(body, renderPC); stall.bind(body, renderPC);
  } else if (pcTab === 'inkoop') {
    title.textContent = `Inkoop · ${stations.WILLEM}'s computer`;
    body.innerHTML = stations.inkoopHTML(); stations.inkoopBind(body, renderPC);
  } else if (pcTab === 'meng') {
    title.textContent = 'Mengkamer · What are the Naknikim mixing?';
    body.innerHTML = econ.mixHTML(); econ.mixBind(body, renderPC);
  } else if (pcTab === 'rapport') {
    title.textContent = 'Dagrapport · Clients, orders and who owes what';
    body.innerHTML = (kamer ? kamer.report() : '') + (orders ? orders.html() : '') + econ.reportHTML(); econ.reportBind(body, renderPC); if (kamer) kamer.reportBind(body); if (orders) orders.bind(body, renderPC); if (contracten) contracten.reportBind(body);
  } else if (pcTab === 'jobs') {
    title.textContent = 'Klusbord · Jobs for today';
    body.innerHTML = econ.jobsHTML(); econ.jobsBind(body, renderPC);
  } else if (pcTab === 'ideas') {
    title.textContent = "Ideeënboek · Eddy Jr.'s notebook";
    body.innerHTML = econ.ideasHTML();
  } else if (UNLOCK[pcTab] && !UNLOCK[pcTab].ok()) {
    title.textContent = { werk: 'Werkplaats', garage: 'Garage Mo', plan: 'Plannenbord', krant: 'Krant voor het Kaasvolk' }[pcTab] + ' · locked';
    body.innerHTML = `<div class="well"><b>Not yet.</b><br>${UNLOCK[pcTab].why}<br><br><small>Start small: sell Dad's junk, hire Naknikim, take joints, earn your rank. Kaasland opens up as you grow.</small></div>`;
  } else if (pcTab === 'buurt') {
    title.textContent = 'Buurtkaart · Kipkruidenkwartier';
    body.innerHTML = buurt.html(); buurt.bind(body, renderPC); // the map scrolls to Eddy the first time
  } else if (pcTab === 'krant') {
    title.textContent = 'Krant voor het Kaasvolk · het dagblad van Kaasland';
    body.innerHTML = world.paperHTML(); body.scrollTop = 0;
  } else if (pcTab === 'werk') {
    title.textContent = 'Werkplaats · Build, repair, upgrade';
    body.innerHTML = ws.html(); ws.bind(body, renderPC);
  } else if (pcTab === 'plan') {
    title.textContent = 'Plannenbord · Nachtklussen';
    body.innerHTML = (raidBlock() ? `<div class="well" style="margin-bottom:8px;background:#fff3c4"><b>${raidBlock()}</b> A Nachtklus counts as a raid.<br><small>${econ.NEXT_DAY}</small></div>` : '') + heists.html(); heists.bind(body, renderPC);
  } else if (pcTab === 'kamer') {
    title.textContent = 'De Kaaskamer · Den Kaas votes';
    body.innerHTML = kamer.html(); kamer.bind(body, renderPC);
  } else if (pcTab === 'rep') {
    title.textContent = 'Buurten · Wat de buurt van je vindt';
    body.innerHTML = brep.html();
  } else if (pcTab === 'bills') {
    title.textContent = 'Rekeningen · Weekrekeningen';
    body.innerHTML = bills.html(); bills.bind(body, renderPC);
  } else if (pcTab === 'garage') {
    title.textContent = 'Garage Mo · Oofmobiel upgrades';
    body.innerHTML = garage.html(); garage.bind(body, renderPC);
  } else if (pcTab === 'loods') {
    title.textContent = 'De Loods · Bouwbedrijf Gerrit & Zonen';
    body.innerHTML = loods.html(); loods.bind(body, renderPC);
  } else if (pcTab === 'tender' && contracten) {
    title.textContent = 'Aanbestedingen · big supply contracts';
    body.innerHTML = contracten.html(); contracten.bind(body, renderPC);
  } else if (pcTab === 'potjes' && potjes) {
    title.textContent = "Eddy's Potjes · de supermarkten van Kaasland";
    body.innerHTML = potjes.html(); potjes.bind(body, renderPC);
  } else if (pcTab === 'woning') {
    title.textContent = "Woning · Eddy's homes, furniture, knacks and outfits";
    body.innerHTML = woning.html(); woning.bind(body, renderPC);
  } else if (pcTab === 'map') {
    title.textContent = 'Map of Kaasland';
    body.innerHTML = mapHTML(false); bindMap();
    if (!state.mapSeen) { state.mapSeen = true; setTimeout(onMapSeen, 400); }
  } else if (pcTab === 'media') {
    title.textContent = 'Kaasdows Mediaspeler'; body.innerHTML = media.html(); media.bind(body);
  } else if (pcTab === 'bank') {
    title.textContent = 'My Wilders · Kaasbank';
    // (2026-12-25) sub-tabs instead of one long page (js/pcnav.js); a red dot on Saldo when Maandag's bills won't fit
    const fc = kas.forecast(), naamH = naam ? naam.html() : '', prop = state.table ? econ.propertyHTML() : '';
    body.innerHTML = pcnav.tabs('bank', [
      { id: 'saldo', label: 'Saldo', alert: !!(fc && fc.short && !fc.firstWeek), html: `<div class="well">Balance: <b data-bal>${fmt(state.money)}</b><br>Mixing: <b>${econ.dayKg()} kg</b> a market day<br>Naknikim employed: <b>${(state.naknik || 0) + econ.whNaknik()}</b>${econ.whNaknik() ? ` (${state.naknik || 0} at home, ${econ.whNaknik()} at the Panden${((n) => (n ? `, ${n} of them waiting at shut Panden` : ''))(econ.whShut ? econ.whShut().reduce((a, w) => a + ((econ.ensure().wh[w.id] || {}).naknik || 0), 0) : 0)}; the Mengkamer counts who mixes tonight, without days off and guards)` : ''}<br>Market day: <b>${econ.ensure().day}</b> · Spice in stock: <b>${econ.stockTotal()} kg</b><br>Territories: <b>${1 + JOINTS.filter(([, id]) => owns(id)).length}</b> (Kipkruidenkwartier${JOINTS.filter(([, id]) => owns(id)).map(([n]) => ', ' + n).join('')})<br><br><i>"Whoever holds the spice, holds Kaasland." · Freddy Sr.</i></div>` + kas.forecastHTML() + kas.summaryHTML() + (tegenzet ? tegenzet.bankHTML() : '') },
      { id: 'week', label: 'Deze week', html: kas.weeksHTML() },
      { id: 'afschrift', label: 'Afschrift', html: kas.afschriftHTML() },
      { id: 'rang', label: 'Rang', html: econ.rankHTML() },
      { id: 'naam', label: 'Naam maken', html: naamH },
      { id: 'panden', label: 'Panden', html: prop },
    ]);  // employed: home and Panden, as the Mengkamer counts them (playtest 2026-12-12 P7)
    pcnav.bindTabs(body, renderPC); body.querySelectorAll('[data-sub-go]').forEach((b) => b.onclick = () => { pcnav.pick('bank', b.dataset.subGo); renderPC(); body.scrollTop = 0; });
    econ.propertyBind(body, renderPC); if (naam) naam.bind(body, renderPC); if (tegenzet) tegenzet.bankBind(body, renderPC);
  }
}
await bootStep(62, 'Counting the Lampas…');
// ------------------------------------------------------------------ district 1: Kipkruidenkwartier (Spekbuurt, Kroketkade, Uitjesbuurt)
// Each territory is a mission (js/levels/*.js). Spekbuurt opens the other two; owning all three clears the district.
const D1 = [['Spekbuurt', 'spekbuurt', 1], ['Kroketkade', 'kroketkade', 2], ['Uitjesbuurt', 'uitjesbuurt', 3]];
// Act 1: Oude Kaaswijk, the Lampas heartland. One mission per territory (plan: Frietwijk first, then the rest, Pindasausplein last).
// [name, level id, mission number, unlocked(), drive target]; reached by the Oofmobiel drive (js/rit.js), which starts the mission on arrival.
const LAMPAS = [['Frietwijk', 'frietwijk', 1, () => !!state.district1], ['Sauzenbuurt', 'sauzenbuurt', 2, () => owns('frietwijk'), [0, 6]], ['Knoflooksteeg', 'knoflooksteeg', 3, () => owns('frietwijk'), [2, 7]],
  ['Mayonaisemarkt', 'mayonaisemarkt', 4, () => owns('frietwijk'), [3, 9]], ['Loempialaan', 'loempialaan', 5, () => ['sauzenbuurt', 'knoflooksteeg', 'mayonaisemarkt'].filter(owns).length >= 2, [4, 6]], // the night raid (2026-11-29): Shooki cut the power
  ['Halve Kip Plein', 'halvekipplein', 6, () => ['sauzenbuurt', 'knoflooksteeg', 'mayonaisemarkt'].filter(owns).length >= 2, [3, 6]],
  ['Bitterbalbuurt', 'bitterbalbuurt', 7, () => ['sauzenbuurt', 'knoflooksteeg', 'mayonaisemarkt'].filter(owns).length >= 2, [5, 7]],
  ['Pindasausplein', 'pindasausplein', 8, () => LAMPAS.filter(([, id]) => id !== 'pindasausplein' && owns(id)).length >= 6, [0, 8]]]; // the act finale: Jan van Kaas // 5th: the drive's parking crossing (default: the Frietwijk plaza)
// Act 2: Hipsterheuvel, the Noshgey Kariot (plan: Joppiehaven first, Speltpolder last). Opens once the Lampas are finished.
// Story mode (Tristan 2026-12-06): a new chapter needs the business too (Game Bible: "buys his first extra warehouse and moves
// into the trendy quarter"). Hipsterheuvel needs a Kruidenhandelaar with De Hal built; the docks need a Kruidenbaron.
// A save that already holds a joint there keeps going.
const actGate = (n) => (n === 2 ? rankNow() >= 2 && !!(loods && loods.has('hal')) : n === 3 ? rankNow() >= 3 : true);
const NOSH = [['Joppiehaven', 'joppiehaven', 1, () => !!state.act1 && (actGate(2) || NOSH.some(([, id]) => owns(id))), [1, 9]], ['Frikandelhaven', 'frikandelhaven', 2, () => owns('joppiehaven'), [0, 9]],
  ['Havermelkhaven', 'havermelkhaven', 3, () => owns('joppiehaven'), [2, 9]], ['Kombucha-kwartier', 'kombuchakwartier', 4, () => owns('joppiehaven'), [3, 9]],
  ...[['Gembergracht', 'gembergracht', 5, [4, 9]], ['Avocado-akkers', 'avocadoakkers', 6, [5, 9]], ['Glutenvrije Gaarde', 'glutenvrijegaarde', 7, [2, 8]]].map(([n, id, k, tg]) => [n, id, k, () => ['frikandelhaven', 'havermelkhaven', 'kombuchakwartier'].filter(owns).length >= 2, tg]),
  ...[['Quinoaplantage', 'quinoaplantage', 8, [1, 8]], ['Oat-oase', 'oatoase', 9, [4, 8]]].map(([n, id, k, tg]) => [n, id, k, () => ['gembergracht', 'avocadoakkers', 'glutenvrijegaarde'].filter(owns).length >= 2, tg]),
  ['Speltpolder', 'speltpolder', 10, () => NOSH.filter(([, id]) => id !== 'speltpolder' && owns(id)).length >= 9, [5, 8]]]; // the act finale: Goeroe Granola
// Act 3: De Duistere Dokken, the Abdavissies (plan: Komijnkade first, Kardemomdok last). Opens once the Noshgey Kariot are finished.
const ABD = [['Komijnkade', 'komijnkade', 1, () => !!state.act2 && (actGate(3) || ABD.some(([, id]) => owns(id))), [5, 6]], ["Kaneelsilo's", 'kaneelsilos', 2, () => owns('komijnkade'), [5, 5]],
  ['Paprikapakhuis', 'paprikapakhuis', 3, () => owns('komijnkade'), [4, 6]], ['Kruidnagelkade', 'kruidnagelkade', 4, () => owns('komijnkade'), [5, 4]],
  ...[['Peperhaven', 'peperhaven', 5, [4, 5]], ['Kurkumaloods', 'kurkumaloods', 6, [4, 4]]].map(([n, id, k, tg]) => [n, id, k, () => ['kaneelsilos', 'paprikapakhuis', 'kruidnagelkade'].filter(owns).length >= 2, tg]),
  ...[['Saffraanpier', 'saffraanpier', 7, [3, 5]], ['Nootmuskade', 'nootmuskade', 8, [3, 4]], ['Smokkelsloot', 'smokkelsloot', 9, [2, 5]]].map(([n, id, k, tg]) => [n, id, k, () => ['peperhaven', 'kurkumaloods'].some(owns), tg]),
  ['Containerchaos', 'containerchaos', 10, () => ['saffraanpier', 'nootmuskade', 'smokkelsloot'].filter(owns).length >= 2, [2, 4]],
  ['Kardemomdok', 'kardemomdok', 11, () => ABD.filter(([, id]) => id !== 'kardemomdok' && owns(id)).length >= 10, [1, 5]]]; // the act finale: De Abdavis
// De Zandwijk: the Paravim, Ras al Gara's desert clan. A side act (optional) that opens with Act 2 done, alongside the docks.
// The toughest clan (three hits each, one loud shot wakes them all: def.paravim in js/mission.js). Couscouskade first, Kasbah al Gara last.
const PARA = [['Couscouskade', 'couscouskade', 1, () => !!state.act2, [0, 7]], ["Za'atarmarkt", 'zaatarmarkt', 2, () => owns('couscouskade'), [1, 7]], ['Sumaksteeg', 'sumaksteeg', 3, () => owns('couscouskade'), [0, 5]],
  ...[['Harissahof', 'harissahof', 4, [1, 6]], ['Dadelplein', 'dadelplein', 5, [0, 4]]].map(([n, id, k, tg]) => [n, id, k, () => owns('zaatarmarkt') && owns('sumaksteeg'), tg]),
  ['Kasbah al Gara', 'kasbahalgara', 6, () => PARA.filter(([, id]) => id !== 'kasbahalgara' && owns(id)).length >= 5, [1, 3]]]; // the finale: Ras al Gara
const FINAL = [['De Gouden Molen', 'goudenmolen', 1, () => !!state.act3, [3, 3]]]; // the finale
// Den Kaas (js/denkaas.js): De Nette Heeren, down the A4. Opens after the finale and the first season of De Kroon, when Johan rings.
const HAAG = [['Het Achterkamertje', 'achterkamertje', 1, () => !!(denkaas && denkaas.open())], ['De Droge Green', 'drogegreen', 2, () => owns('achterkamertje') && !!(denkaas && denkaas.open())],
  ['De Gouden Graat', 'goudengraat', 3, () => owns('drogegreen') && !!(denkaas && denkaas.open())], ['De Zoute Kakker', 'zoutekakker', 4, () => owns('goudengraat') && !!(denkaas && denkaas.open())], ['Casino De Pier', 'casinodepier', 5, () => owns('goudengraat') && !!(denkaas && denkaas.open())],
  ['De Witte Boord', 'witteboord', 6, () => ['achterkamertje', 'drogegreen', 'goudengraat', 'zoutekakker', 'casinodepier'].every((id) => owns(id)) && !!(denkaas && denkaas.open())]];
const ACT_JOINTS = [...LAMPAS, ...NOSH, ...ABD, ...PARA, ...FINAL, ...HAAG]; // territories reached by the top-down drive
const actOf = (j) => (HAAG.includes(j) ? { n: 'H', label: 'Den Kaas', where: 'Den Kaas, De Nette Heeren turf.' } : PARA.includes(j) ? { n: 'P', label: 'Paravim', where: 'De Zandwijk, Paravim turf.' } : FINAL.includes(j) ? { n: 4, where: 'An island in the river, where Dad hid the recipe.' } : ABD.includes(j) ? { n: 3, where: 'De Duistere Dokken, Abdavissies turf.' } : NOSH.includes(j) ? { n: 2, where: 'Hipsterheuvel, Noshgey Kariot turf.' } : { n: 1, where: 'Oude Kaaswijk, the Lampas heartland.' });
const JOINTS = [...D1, ...ACT_JOINTS]; // every territory with a mission: remix raids, the daily challenge and clients use all of them
const lampasOwned = () => LAMPAS.filter(([, id]) => owns(id)).length;
const ACT1_BONUS = 10000 * M;
const FINALE_BONUS = 50000 * M;
function checkFinale() { // De Gouden Mix is Eddy's: the end of the story, and New Game+ opens
  if (state.finale || !owns('goudenmolen') || (mission && mission.active)) return false;
  state.finale = true; addMoney(FINALE_BONUS, null, 'buit'); if (verhaal) verhaal.closing('molen');
  toast('DE GOUDEN MIX IS YOURS', `Kaasland is yours, jongen. Bonus: W ${FINALE_BONUS.toLocaleString('nl-NL')}. Thank you for playing Spice Master Eddy. New Game+ waits on the map, at De Gouden Molen.`, 12);
  [523, 659, 784, 1046, 784, 1046, 1318, 1568, 2093].forEach((f, i) => setTimeout(() => beep(f, 0.22, 'triangle', 0.07), i * 140));
  writeSave(); return true;
}
// New Game+: keep your money, rank, kit, machines and warehouses' stock; every territory goes back to its faction and every enemy is tougher.
function startNewGamePlus() {
  state.ngp = (state.ngp || 0) + 1;
  for (const [, id] of JOINTS) if (owns(id)) mission.setOwned(id, false);
  if (state.van) { state.van.clamp = null; state.van.inspector = null; } // a clean start on the street (js/garage.js)
  state.owned = {}; state.spekbuurt = false; state.lootTaken = {}; state.district1 = state.act1 = state.act2 = state.act3 = state.finale = state.paravim = false; state.rasCall = 0; state.verhaal = { seen: {}, settled: true }; // the chapter cards play again
  toast(`NEW GAME+ ${state.ngp}`, 'The factions are back on every corner, tougher than before. Start with Spekbuurt.', 6);
  writeSave(); updateObjective();
}
const paraNote = () => (state.paravim ? '<span style="color:#6ed36e">De Zandwijk is yours: the Paravim are settled.</span> ' : `<span style="color:#e8a33d">Side act: the Paravim in De Zandwijk${PARA.some(([, id]) => owns(id)) ? ` (${PARA.filter(([, id]) => owns(id)).length}/6): ${PARA.filter(([, id, , ok]) => !owns(id) && ok()).map(([n]) => `<b>${n}</b>`).join(', ')}` : ', starting with <b>Couscouskade</b>'}. Optional, and the toughest clan.</span> `);
const PARA_BONUS = 25000 * M;
function checkPara() { // Kasbah al Gara has fallen: the Paravim are settled (no more Paravim heat), and they trade with Eddy now
  if (state.paravim || !owns('kasbahalgara') || (mission && mission.active)) return false;
  state.paravim = true; addMoney(PARA_BONUS, null, 'buit');
  toast('THE PARAVIM ARE SETTLED', `De Zandwijk is yours. Bonus: W ${PARA_BONUS.toLocaleString('nl-NL')}. The ledger proved it: Dad paid every shipment, Oom Gerrit kept the money for the last three. Ras al Gara swears at Gerrit now, not at you, and his men will be at De Gouden Molen. The Paravim caravans sell you ras el hanout, sumak, za’atar and harissa on the Kruidenbeurs: mix Woestijn Shoarma for the joints in De Zandwijk.`, 13);
  [523, 659, 784, 1046, 1318, 1568, 2093].forEach((f, i) => setTimeout(() => beep(f, 0.2, 'triangle', 0.06), i * 120));
  writeSave(); return true;
}
const ACT3_BONUS = 20000 * M;
function checkAct3() { // Kardemomdok has fallen: the Abdavissies are finished; De Abdavis's files point to De Gouden Molen
  if (state.act3 || !owns('kardemomdok') || (mission && mission.active)) return false;
  state.act3 = true; addMoney(ACT3_BONUS, null, 'buit'); if (verhaal) verhaal.closing('abd'); econ.rankCheck(true); // banked rep: Spice Master lands today (T1 A3)
  toast('THE ABDAVISSIES ARE FINISHED', `De Duistere Dokken are yours. Bonus: W ${ACT3_BONUS.toLocaleString('nl-NL')}. De Abdavis's files: he bought Dad's empire through the Lampas and the Noshgey, and the recipe was never his. It's in a windmill on an island in the river. Next: De Gouden Molen.`, 11);
  [523, 659, 784, 1046, 1318, 1568, 2093].forEach((f, i) => setTimeout(() => beep(f, 0.2, 'triangle', 0.06), i * 120));
  writeSave(); return true;
}
const ACT2_BONUS = 15000 * M;
function checkAct2() { // the Commune has fallen: the Noshgey Kariot are finished, and Eddy holds his dad's first notebook page
  if (state.act2 || !owns('speltpolder') || (mission && mission.active)) return false;
  state.act2 = true; addMoney(ACT2_BONUS, null, 'buit'); act2Rep(); if (verhaal) verhaal.closing('nosh'); econ.rankCheck(true); // banked rep: Kruidenbaron lands today (T1 A3)
  if (!state.rasCall && phone) { state.rasCall = 1; phone.callRas(); } // the Paravim want their money: De Zandwijk opens
  toast('THE NOSHGEY KARIOT ARE FINISHED', `Hipsterheuvel is yours. Bonus: W ${ACT2_BONUS.toLocaleString('nl-NL')} and +${ACT2_REP.toLocaleString('nl-NL')} reputation. In the chest: a page from Dad's notebook. "De Gouden Mix begint waar de schepen aanleggen." Next: the Abdavissies in De Duistere Dokken.`, 10);
  [523, 659, 784, 1046, 1318, 1568, 2093].forEach((f, i) => setTimeout(() => beep(f, 0.2, 'triangle', 0.06), i * 120));
  writeSave(); return true;
}
function checkShookiWires() { // Loempialaan opens: Shooki has cut the tower's power, brings night-vision goggles, and the Russian gets the MP5SD in
  if (state.shookiWires || !LAMPAS.find(([, id]) => id === 'loempialaan')[3]() || owns('loempialaan') || choiceOpen || state.inPC) return;
  state.shookiWires = true; state.gear = state.gear || {}; const had = !!state.gear.nvg; state.gear.nvg = 1; writeSave();
  dialogue([
    ['Shooki', 'Bro. Loempialaan. Lowie Loempia\'s tower: a shoarma joint downstairs and four floors of Lampas on top of it. A bar, a disco, and he keeps TIGERS, bro.'],
    ['Shooki', 'I went in through the basement last night and cut every wire in the building. The whole tower is dark. Pitch dark.'],
    ['Eddy Jr.', 'And how am I supposed to see in there?'],
    ['Shooki', had ? 'You have goggles already. Press N inside and the dark turns green.' : 'Here. Night-vision goggles. Borrowed them. Do not ask from who. Press N inside and the dark turns green.'],
    ['Shooki', 'They walk around with torches now. They only see you in the beam. Stay out of it and they never know you were there.'],
    ['Shooki', 'And go see the Russian. I told him you need something quiet. He has a silenced MP5 for you.'],
  ], () => toast('NIGHT-VISION GOGGLES', 'From Shooki. Press N on the Loempialaan raid. The Russian now sells the MP5SD (silenced).', 6));
}
function onUnlock(o) { // js/economy.js checkUnlocks (Tristan 2026-11-29): a new recipe and its spices, new things on the PC
  const nm = (a) => a.map((x) => x.name).join(', ');
  if (o.blends.length) {
    toast(o.blends.length === 1 ? `RECIPE UNLOCKED: ${o.blends[0].name.toUpperCase()}` : `RECIPES UNLOCKED: ${nm(o.blends).toUpperCase()}`, `${o.spices.length ? `New on the Kruidenbeurs: <b>${nm(o.spices)}</b>. ` : ''}Pick it in the Mengkamer on your PC.`, 7);
    [784, 988, 1175, 1568].forEach((f, i) => setTimeout(() => beep(f, 0.16, 'triangle', 0.06), 300 + i * 110));
  } else if (o.spices.length) toast('NEW ON THE KRUIDENBEURS', nm(o.spices), 5);
  if (o.feats.length) toast('NEW ON YOUR PC', o.feats.map((f) => econ.FEAT_TEXT[f]).join('<br>'), 7);
}
const act1Rep = () => { const e = econ.ensure(); if (e.act1Rep) return false; e.act1Rep = 1; econ.addRep(ACT1_REP); return true; };
const act2Rep = () => { const e = econ.ensure(); if (e.act2Rep) return false; e.act2Rep = 1; econ.addRep(ACT2_REP); return true; };
function checkAct1() { // Fort Pindasaus has fallen: the Lampas are finished (no more Lampas heat, retakes or raids)
  if (state.act1 || !owns('pindasausplein') || (mission && mission.active)) return false;
  state.act1 = true; addMoney(ACT1_BONUS, null, 'buit'); act1Rep(); if (verhaal) verhaal.closing('lampas'); setTimeout(() => tips.show('potjesgoal'), 12000); // the money's goal from here on (gameplay audit T2)
  toast('THE LAMPAS ARE FINISHED', `Oude Kaaswijk is yours. Bonus: W ${ACT1_BONUS.toLocaleString('nl-NL')} and +${ACT1_REP.toLocaleString('nl-NL')} reputation. No more Lampas heat. Next: the Noshgey Kariot on Hipsterheuvel.`, 8);
  [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => setTimeout(() => beep(f, 0.2, 'triangle', 0.06), i * 120));
  writeSave(); return true;
}
const DISTRICT_BONUS = 5000 * M;
const owns = (id) => !!(state.owned && state.owned[id]) || (id === 'spekbuurt' && !!state.spekbuurt);
const d1Owned = () => D1.filter(([, id]) => owns(id)).length;
function checkDistrict() { // all three owned: the district is yours, once
  if (state.district1 || d1Owned() < D1.length || (mission && mission.active)) return false;
  state.district1 = true; addMoney(DISTRICT_BONUS, null, 'buit');
  toast('KIPKRUIDENKWARTIER IS YOURS', `All three territories are yours. Bonus: W ${DISTRICT_BONUS.toLocaleString('nl-NL')}. Next: Oude Kaaswijk, Lampas heartland.`, 7);
  [523, 659, 784, 1046, 1318].forEach((f, i) => setTimeout(() => beep(f, 0.2, 'triangle', 0.06), i * 120));
  writeSave(); return true;
}
const PINS = [
  ['Kipkruidenkwartier', 235, 430, 'own'], ['Spekbuurt', 420, 465, 'next'],
  ['Sauzenbuurt', 145, 297, 'a1'], ['Frietwijk', 265, 274, 'a1'], ['Knoflooksteeg', 378, 286, 'a1'], ['Mayonaisemarkt', 475, 232, 'a1'], ['Halve Kip Plein', 475, 330, 'a1'], ['Bitterbalbuurt', 575, 286, 'a1'],
  ['Havermelkhaven', 330, 130, 'a2'], ['Kombucha-kwartier', 502, 147, 'a2'], ['Avocado-akkers', 645, 84, 'a2'],
  ['Komijnkade', 767, 242, 'a3'], ['Smokkelsloot', 620, 427, 'a3'], ['Containerchaos', 739, 476, 'a3'],
  ['Kroketkade', 452, 378, 'next'], ['Uitjesbuurt', 172, 490, 'next'], ['Pindasausplein', 95, 432, 'a1'], ['Quinoaplantage', 772, 82, 'a2'],
  ['Kurkumaloods', 562, 372, 'a3'], ['Nootmuskade', 876, 432, 'a3'], ['Kardemomdok', 626, 500, 'a3'],
  ['Joppiehaven', 190, 116, 'a2'], ['Speltpolder', 982, 58, 'a2'], ["Kaneelsilo's", 895, 258, 'a3'], ['Paprikapakhuis', 706, 284, 'a3'],
  ['De Gouden Molen', 640, 204, 'fin'],
];
let MAPL = null;
fetch('./assets/map_labels.json').then((r) => r.json()).then((j) => { MAPL = j; if (state.inPC && (pcMode === 'van' || pcTab === 'map')) renderPC(); }).catch(() => {});
const kmap = createKaasMap();
function mapHTML(van) {
  const kindOf = (n, r) => { const l = ACT_JOINTS.find((x) => x[0] === n); if (l) return owns(l[1]) ? (lostOf(l[1]) ? 'lost' : 'own') : l[3]() ? 'm3' : HAAG.includes(l) ? 'locked' : FINAL.includes(l) ? (state.act3 ? 'locked' : 'fin') : PARA.includes(l) ? (state.act2 ? 'locked' : 'para') : ABD.includes(l) ? (state.act2 ? 'locked' : 'a3') : NOSH.includes(l) ? (state.act1 ? 'locked' : 'a2') : state.district1 ? 'locked' : 'a1'; const d = D1.find((x) => x[0] === n); if (d && owns(d[1]) && lostOf(d[1])) return 'lost'; if (n === 'Kipkruidenkwartier' || (d && owns(d[1]))) return 'own'; if (d) return d[2] === 1 ? 'm1' : owns('spekbuurt') ? 'm2' : 'next'; if (r === 'lampas' && state.district1) return 'next'; return ({ start: 'next', lampas: 'a1', nosh: 'a2', abd: 'a3', fin: 'fin' })[r]; };
  const terr = [];
  if (MAPL) {
    const [W, H] = MAPL.size, fx = 1024 / W, fy = 572 / H;
    for (const [n, { box, region, dot }] of Object.entries(MAPL.labels)) {
      const k = kindOf(n, region), b = [box[0] * fx, box[1] * fy, box[2] * fx, box[3] * fy];
      const d = dot ? [dot[0] * fx, dot[1] * fy] : [b[0] - 7, (b[1] + b[3]) / 2];
      const jid = (JOINTS.find((x) => x[0] === n) || [])[1];
      terr.push({ n, k, region, box: b, dot: d, extra: jid && tegenzet && tegenzet.isTarget(jid) ? 'TAKE IT BACK' : k === 'own' && jid && ws.hasPC('gpu') ? Math.round(econ.controlOf(jid)) + '%' : '' });
    }
  } else { // labels not loaded yet: the old pin table
    const reg = { own: 'start', next: 'start', a1: 'lampas', a2: 'nosh', a3: 'abd', fin: 'fin' };
    for (const [n, x, y, r] of PINS) terr.push({ n, k: kindOf(n, reg[r]), region: reg[r], box: [x - 40, y - 24, x + 40, y - 8], dot: [x - 46, y - 16] });
  }
  const e = econ.ensure(), wh = Object.keys(e.wh || {}).map((id) => { const j = JOINTS.find((x) => x[1] === id); return j && { n: j[0], name: j[0] + ' warehouse' }; }).filter(Boolean);
  setMapPlaces((id) => { const d = mission.LEVELS[id]; return d ? { W: d.W, sx: d.start[0] } : null; }); // the pins sit on the joints' real doors (js/stadsplan.js townDoors)
  return kmap.html({ van: true, here: hereOnMap(), air: freddy ? freddy.mapState() : 'air', terr, warehouses: wh, heat: e.heat, turf: state.table ? econ.turfHTML(true) : '', para: Object.fromEntries(PARA.map(([n]) => [n, kindOf(n, 'para')])), almere: blokaas ? blokaas.mapState() : null, bazaar: wijkOpen('bazaar') ? { open: true } : null, haag: denkaas && denkaas.open() ? Object.fromEntries(HAAG.map(([n]) => [n, kindOf(n, 'haag')])) : null, kroon: kroon ? kroon.map() : null, villa: !!(woning && woning.villaOwned()), done: { district1: state.district1, act1: state.act1, act2: state.act2, act3: state.act3 } });
}
// where Eddy really is on the Map of Kaasland: the quarter he stands in and his spot in it (indoors: the warehouse)
function hereOnMap() {
  const p = player.position, t = wijk && wijk.active ? wijk.town : null;
  if (!t) return p.x > -345 && p.x < 226 && p.z > -70 && p.z < 34 ? { p: quarterToMap('home', p.x, p.z), key: 'home' } : null;
  if (QUARTERS.includes(t.key) || t.key === 'haag') return { p: quarterToMap(t.key, p.x - t.O.x, p.z - t.O.z), key: t.key };
  if (t.key === 'bazaar') return { p: BEVERKAAS.pin, key: 'bazaar' };
  return t.key === 'air' ? { p: AIRPORT.pin, key: 'air' } : t.key === 'almere' ? { p: ALMERE.hal, key: 'almere' } : null;
}
// the daily challenge: one seeded raid per real day on one of your joints, the same for every player that day
function dailyChallenge() {
  if (econ.ensure().day <= 7) return null; // from week two: one new system at a time (gameplay audit G9)
  const ids = JOINTS.filter(([, id]) => owns(id) && !econ.isRetaken(id)).map(([, id]) => id); if (!ids.length) return null;
  const t = new Date(), date = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  let h = 0; for (const c of date) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const all = JOINTS.map(([, id]) => id), id = all[h % all.length];
  const pickId = ids.includes(id) ? id : ids[h % ids.length];
  return { date, id: pickId, remix: { ...mission.remixFor(pickId, `daily-${date}`), daily: date } };
}
// an owned joint: the Lampas move back in every market day, so it can be raided again (a remix: js/mission.js)
const lostOf = (id) => econ.isRetaken(id) || !!(tegenzet && tegenzet.isTarget(id)); // a retaken joint, or a Tegenzet move's target: the red pin and the TAKE IT BACK remix
// tonight's remix of an owned joint. One the Lampas took back: Shooki helps after every death there, and until Eddy won one back it is never rush hour
// or a full till (Kroketkade fell on day 9 every time, and day 9 was always rush hour: 0 of 10 won, playtest 2027-01-02 raid 4)
function remixOf(id) {
  const rx = { ...mission.remixFor(id, econ.ensure().day), retake: lostOf(id) };
  if (econ.lampasHold(id)) { rx.help = true; if (!econ.ensure().wonBack && (rx.mod === 'spits' || rx.mod === 'kassa')) rx.mod = 'normaal'; }
  return rx;
}
function remixInfo(n, id) {
  const rx = remixOf(id), m0 = mission.REMIX_MODS[rx.mod], b = state.best && state.best[id];
  const fac = (mission.LEVELS[id] && mission.LEVELS[id].factionName) || 'Lampas', m = { ...m0, line: m0.line.replace(/\bLampas\b/g, fac) }; // the joint's own crew: "Fewer Lampas" on Komijnkade (playtest 2026-12-14 s2 #5)
  const job = econ.jobFor(id);
  if (tegenzet && tegenzet.isTarget(id)) return `<b style="color:#a00">TEGENZET at ${n}.</b> ${tegenzet.todo()} <b>Tonight: ${m.name}</b> (${m.line})`;
  if (econ.isRetaken(id)) return `<b style="color:#a00">${n}: the Lampas took it back!</b> No orders until you retake it. <b>Tonight: ${m.name}</b> (${m.line}) Winning it back drops Lampas heat by 30.`;
  const dc = dailyChallenge(), st = b && b.stars ? b.stars : {}, stars = ['S', 'melee', 'par', 'clean'].map((k) => (st[k] ? '★' : '☆')).join('') + (state.tins && state.tins[id] ? '◆' : '◇');
  return (kroon ? kroon.note(id) : '') + (job ? `<b style="color:#a00">JOB: ${job.title} (+W ${job.reward.toLocaleString('nl-NL')})</b><br>` : '') + (dc && dc.id === id ? `<b style="color:#000080">DAILY CHALLENGE today: ${mission.REMIX_MODS[dc.remix.mod].name}</b> <button class="b95" id="goDaily">Wijs de weg · daily challenge</button><br>` : '') + `Challenges: <b>${stars}</b> (S grade, no guns, under par, no hits)<br>` + `<b>${n}</b>: yours, and a client of Eddy & Zn. But the ${fac} crew sneaks back in every night. <b>Tonight's remix: ${m.name}</b> (${m.line})${b ? ` Your best: <b>${b.grade}</b> · W ${b.score.toLocaleString('nl-NL')} · ${b.runs || 1} run(s).` : ''}`;
}
function bindMap() {
  document.querySelectorAll('[data-pin]').forEach((p) => p.onclick = () => {
    const n = p.dataset.pin, k = p.dataset.k, info = $('pininfo'); beep(600, 0.04);
    if (n === 'Schiptagat') { // the airport (js/freddy.js): where Pa lands
      const due = freddy && freddy.due();
      info.innerHTML = `<b>Schiptagat</b>: Kaasland's little airport, south of Kaaspark. Charter flights to Costa del Kaas, a kiss &amp; ride, and a snackbar that charges W 9 for a kroket. ${due ? '<b>Pa lands today.</b> <button class="b95" id="goAir">Wijs de weg · Schiptagat (A4)</button>' : freddy && freddy.back() ? '<i>Pa is home. Nobody you need to fetch here.</i>' : '<i>Nobody to pick up. Yet.</i>'}`;
      const ga = $('goAir'); if (ga) ga.onclick = () => { closePC(); freddy.pickup(); };
      return;
    }
    if (n === 'De Bazaar') {
      const S = bazaar.S(), owe = Object.values(S.debts).reduce((a, d) => a + d.w, 0);
      info.innerHTML = `The market hall of Beverkaas: a food hall, lamps, gold, and brands with one letter too many. Every market day <b>two grills</b> are broken, and every register is empty. Open until six.${owe ? ` In the bonnenboekje: <b>W ${owe.toLocaleString('nl-NL')}</b>.` : ''}<br><button class="b95" id="goBaz" style="margin-top:6px">Drive to De Bazaar</button><button class="b95" id="goRond" style="margin-top:6px">Rondje met Eddy</button><br><small>Eddy takes you along and introduces you to the people who run the place. Nico drives.</small>`;
      const gr = $('goRond'); if (gr) gr.onclick = () => { closePC(); if (klok && klok.hour() >= 18) toast('RONDJE MET EDDY', 'De Bazaar closed at six. Tomorrow they are all back.', 4); else if (tripOn()) toast('RONDJE MET EDDY', wijk.active && wijk.town.key === 'bazaar' ? 'You are in De Bazaar already: the round starts at the tent.' : 'Go home first, the round starts from there.', 4); else bazaar.rondje.visit(); };
      const gb = $('goBaz'); if (gb) gb.onclick = () => { closePC(); startDrive(null, 'bazaar'); };
      return;
    }
    if (n === 'Blokaas Specijeren' && blokaas) { // the rivals' hall in Almere (js/blokaas.js)
      info.innerHTML = blokaas.mapInfo(true);
      const ga = $('goAlm'); if (ga) ga.onclick = () => { closePC(); startDrive(null, 'almere'); };
      return;
    }
    const d1 = D1.find((x) => x[0] === n), lj = ACT_JOINTS.find((x) => x[0] === n), jt = d1 || lj, act = lj && actOf(lj);
    const drive = (label) => (state.kit.includes('maboota') ? `<button class="b95" id="goM">${label}</button>` : '<i>Get a weapon from The Russian first.</i>'); // (2026-11-30) the map only sets the route: Eddy drives there himself
    const lblurb = { 'Het Achterkamertje': 'A white brasserie in the Statenkwartier with a back room where laws are written on napkins. One of the gentlemen will not fight: he <b>phones the police</b>. Get to him first.', 'De Droge Green': 'The golf club. Long views, hardly any cover, and members who have been here since 1911. Two of them have a phone.', 'De Gouden Graat': 'The fish auction on the boulevard of Kaasveningen. The floor is ice and fish: you slide on when you stop, and so do they.', 'De Zoute Kakker': 'A beach club on the sand, open on three sides. When the wind blows, nobody sees further than six metres.', 'Casino De Pier': 'At the end of the pier: one door, one big hall, a searchlight from the Ferris wheel, and a railing with the sea behind it.', 'De Witte Boord': 'The society of De Nette Heeren, since 1748. Jonkheer Pieter-Bas van Brie sits in the Grote Zaal with the chairman\'s hammer.', Couscouskade: 'The Paravim quay. Boats bring more of them every minute until you cut the mooring lines. Paravim take three hits.', "Za'atarmarkt": 'The Paravim souk. Shoot a stall and its keeper joins the fight.', Sumaksteeg: 'A narrow alley with lookouts and flares.', Harissahof: 'A courtyard of harissa pots. Shoot one and everyone near it burns.', Dadelplein: 'The oasis where they count their money. Sandstorms, and the chests leave once they see you.', 'Kasbah al Gara': 'Ras al Gara’s fortress, and the Paravim ledger.', Joppiehaven: 'Joppiehaven Organic Wrap Bar, on a boardwalk over the marina: the Noshgey Kariot’s front door. Their guards take two hits.', 'De Gouden Molen': 'The windmill on the island. Every faction has sent its last men, and someone you know waits by the chest.', Saffraanpier: 'De Rode Draad, a red restaurant on the saffron pier, and the saffron vault behind it.', Nootmuskade: 'An Abdavissies black-market auction. The bidders run when it kicks off.', Smokkelsloot: 'A boathouse over an indoor smuggling canal. Knock them into the water.', Containerchaos: 'Terminal 7: a maze of container stacks and a dockers’ bar.', Kardemomdok: 'The Abdavissies headquarters. De Abdavis, and the files on Dad’s empire.', Peperhaven: 'The harbour master’s sorting hall, in a blackout. Throw the fuse box or fight in the dark.', Kurkumaloods: 'A yellow loods of containers and barrels, with an overhead crane that sweeps the floor.', Paprikapakhuis: 'A dark Abdavissies storehouse where the shelving blocks sight. Every aisle is a blind corner.', Kruidnagelkade: 'De Gouden Kruidnagel: a packing hall and a casino. The guards carry shotguns.', Komijnkade: 'De Natte Komijn, a kiosk on a stormy quay and the Abdavissies’ first warehouse. Waves break over the edge.', "Kaneelsilo's": 'The Abdavissies cinnamon silos. Open the three silo valves and dump their stock.', Quinoaplantage: 'De Superkorrel: a grain warehouse where shot sack piles burst into blinding dust clouds.', 'Oat-oase': 'A VIP pool party. Guards in pairs, guests who run, and a pool to knock the Noshgey into.', Speltpolder: 'De Oerkorrel Commune, the Noshgey island headquarters. Goeroe Granola, a disco dome, and a golden chest in the greenhouse.', Gembergracht: 'Club Gember under the bridge: a packed dance floor of clubgoers who stampede when the shooting starts.', 'Avocado-akkers': 'De Groene Goudmijn, a greenhouse café and hydroponics lab. Glass walls everywhere.', 'Glutenvrije Gaarde': 'A white townhouse deli, a bamboo garden that blocks sight, and a glass lab behind it.', Havermelkhaven: 'De Volle Korrel, an oat-milk café with the Noshgey oat-milk plant behind it. Shoot a tank and the flood knocks them flat.', 'Kombucha-kwartier': 'The Kombucha Collectief: a palm lounge and a hall of copper fermentation tanks that burst when shot.', Frikandelhaven: 'De Ambachtelijke Frikandel: a harbour café, a disco cellar with strobes and a copper brewery.', Pindasausplein: 'Fort Pindasaus: the Lampas headquarters on a fortified pier. Watchtowers, searchlights, and Jan van Kaas himself.', Bitterbalbuurt: 'Café De Gouden Bitterbal, a brown café next to a white gabled shoarma shop. The Lampas keep their Wilders in the vault below.', Mayonaisemarkt: 'De Witte Klodder on the market square, and behind it the Lampas wholesale depot: a huge open hall full of pallets and spice crates.', 'Halve Kip Plein': 'De Halve Haan, a chicken grill on the corner. Behind it, the office where every Lampas order is booked. Wipe their PCs.', Knoflooksteeg: 'De Knoflookbol, a takeaway hatch in a dark alley. Behind it, three Lampas gambling dens. Go quiet.', Sauzenbuurt: 'Het Dunne Sausje, on the west quay: the Lampas water down the garlic sauce here. Kick over their kettles.', Frietwijk: 'Friettent De Vette Hap: the Lampas’ busiest snack corner. Behind the counter, a kitchen made of glass and a back office full of Wilders.' };
    const blurb = { Kroketkade: 'A Lampas snackbar on the rainy corner of the quay. The kitchen and the garage behind it are full of Lampas.', Uitjesbuurt: 'De Zure Ui, the corner snackbar with a terrace. Underneath: an onion cellar and a Lampas gambling den.' };
    const t = {
      own: jt ? remixInfo(n, jt[1]) + ' <button class="b95" id="goM">Wijs de weg · remix raid</button>' + (n === 'De Gouden Molen' && state.finale ? `<br><b>New Game+${state.ngp ? ` ${state.ngp + 1}` : ''}</b>: keep your Wilders, rank and kit; every territory goes back to its faction and every enemy takes one more hit. <button class="b95" id="goNGP">Start New Game+</button>` : '') : `<b>${n}</b>: your home base. The Eddy & Zn warehouse.`,
      lost: jt ? remixInfo(n, jt[1]) + ' <button class="b95" id="goM">Wijs de weg · retake it</button>' : '',
      m1: `<b>Spekbuurt</b>: Lampas turf. Slager &amp; Shoarma Spekbuurt sells their watered-down spice, and the back of the butcher's is full of Lampas. <b>Mission 1.</b> ${state.kit.includes('maboota') ? '<button class="b95" id="goM">Wijs de weg · Spekbuurt</button>' : '<i>Get a weapon from The Russian first.</i>'}`,
      m2: d1 ? `<b>${n}</b>: Lampas turf in Kipkruidenkwartier. ${blurb[n] || ''} <b>Mission ${d1[2]}.</b> ${drive(`Wijs de weg · ${n}`)}` : '',
      next: d1 ? `<b>${n}</b>: part of Kipkruidenkwartier, but the shoarma joints here still buy Lampas spice. <i>Take Spekbuurt first.</i>` : state.district1 ? `<b>${n}</b>: Oude Kaaswijk, the Lampas heartland. Next on the list. <i>(Missions in a later build.)</i> <button class="b95" id="goD">Wijs de weg · Oude Kaaswijk</button>` : `<b>${n}</b>: part of Kipkruidenkwartier, but the shoarma joints here still buy Lampas spice. <i>(Coming in the next build.)</i>`,
      m3: lj ? `<b>${n}</b>: ${act.where} ${lblurb[n] || ''} <b>${act.label ? `${act.label} · mission ${lj[2]}${lj[2] === 6 ? ' (finale)' : ''}` : act.n === 4 ? 'The finale' : `Act ${act.n} · mission ${lj[2]}`}.</b> ${state.kit.includes('maboota') ? `<button class="b95" id="goL">Wijs de weg · ${n} (${act.n === 'H' ? 'A4' : 'A10'})</button>` : '<i>Get a weapon from The Russian first.</i>'}` : '',
      locked: `<b>${n}</b>: ${act ? act.where : ''} ${lblurb[n] || ''} <i>${act && act.n === 'H' ? (lj[2] === 6 ? 'Take the other five places in Den Kaas first.' : lj[2] > 3 ? 'Take De Gouden Graat first.' : lj[2] === 3 ? 'Take De Droge Green first.' : 'Take Het Achterkamertje first.') : act && act.n === 'P' ? (n === 'Couscouskade' ? 'Finish the Noshgey Kariot first.' : n === 'Kasbah al Gara' ? 'Take the other five De Zandwijk places first.' : lj[2] >= 4 ? "Take Za'atarmarkt and Sumaksteeg first." : 'Take Couscouskade first.') : act && act.n === 4 ? 'Finish the Abdavissies first.' : act && act.n === 3 ? (n === 'Komijnkade' ? 'Finish the Noshgey Kariot first.' : n === 'Kardemomdok' ? 'Take the other ten dock territories first.' : n === 'Containerchaos' ? 'Take two of Saffraanpier, Nootmuskade and Smokkelsloot first.' : lj[2] >= 7 ? 'Take Peperhaven or Kurkumaloods first.' : lj[2] >= 5 ? "Take two of Kaneelsilo's, Paprikapakhuis and Kruidnagelkade first." : 'Take Komijnkade first.') : act && act.n === 2 ? (n === 'Joppiehaven' ? 'Finish the Lampas first.' : n === 'Speltpolder' ? 'Take the other nine Hipsterheuvel territories first.' : lj[2] >= 8 ? 'Take two of Gembergracht, Avocado-akkers and Glutenvrije Gaarde first.' : lj[2] >= 5 ? 'Take two of Frikandelhaven, Havermelkhaven and Kombucha-kwartier first.' : 'Take Joppiehaven first.') : n === 'Pindasausplein' ? 'Take the other six Oude Kaaswijk territories first.' : ['Halve Kip Plein', 'Bitterbalbuurt'].includes(n) ? 'Take two of Sauzenbuurt, Knoflooksteeg and Mayonaisemarkt first.' : 'Take Frietwijk first.'}</i>`,
      later: `<b>${n}</b>: Oude Kaaswijk, the Lampas heartland. ${lampasOwned() ? 'Next on the list.' : '<i>Take Frietwijk first.</i>'} <i>(This mission comes in a later build.)</i>`,
      a1: `<b>${n}</b>: Lampas territory. Their watered-down spice, your customers. <i>Locked.</i>`,
      a2: `<b>${n}</b>: Noshgey Kariot territory. Organic, artisanal, wildly overpriced. <i>Locked.</i>`,
      a3: `<b>${n}</b>: Abdavissies territory. Nobody asks questions here. <i>Locked.</i>`,
      fin: `<b>${n}</b>: where the secret of De Gouden Mix waits. Someday.`,
    }[k];
    info.innerHTML = (/id="go(M|L|Daily)"/.test(t) && raidBlock() ? `<div style="background:#fff3c4;border:1px solid #c9a000;padding:4px 6px;margin-bottom:6px"><b>${raidBlock()}</b><br><small>${econ.NEXT_DAY}</small></div>` : '') + t;
    { // (2026-12-07) Snelreis next to "Wijs de weg" for a joint in another district, and for the plain Oude Kaaswijk run (js/snelreis.js)
      const sk = jt && /id="go(M|L)"/.test(t) ? wijkOf(jt[1]) : /id="goD"/.test(t) ? 'lampas' : null;
      if (sk && state.step === 'free' && !tripOn() && !mission.active && !(jt && raidBlock())) { const q = snel.quote(sk, 'home'), b = document.createElement('button'); b.className = 'b95'; b.id = 'goS'; b.textContent = `Snelreis · ${snel.label(q)}`; b.title = "Garage Mo's chauffeur drives the Oofmobiel there: no ring, no flitsers, no delivery pay"; info.appendChild(document.createTextNode(' ')); info.appendChild(b);
        b.onclick = () => { closePC(); if (jt) startDrive(jt[1]); else startDrive(null, 'lampas', true); if (tripPlan) snelreisPlan(); }; }
    }
    const go = $('go'); if (go) go.onclick = () => { closePC(); toast('HOME', 'You\'re already at the warehouse.'); }; // travelling elsewhere must call clearPlayerSplats()
    const goM = $('goM'); if (goM) goM.onclick = () => { closePC(); wayToJoint(jt ? jt[1] : 'spekbuurt'); }; // the route to its door: on the kade, or down the A10 in its district
    const goD = $('goD'); if (goD) goD.onclick = () => { closePC(); const ks = Object.keys(wijk.WIJKEN).filter(wijkOpen); if (ks.length < 2) { startDrive(); return; } choice('Eddy Jr.', 'A run in the Oofmobiel, no raid. Which district?', [...ks.map((k) => wijk.WIJKEN[k].name), 'Not now'], (i) => { if (i < ks.length) startDrive(null, ks[i]); }); };
    const goNGP = $('goNGP'); if (goNGP) goNGP.onclick = () => { closePC(); startNewGamePlus(); };
    const goL = $('goL'); if (goL) goL.onclick = () => { closePC(); startDrive(lj[1]); };
    const goDaily = $('goDaily'); if (goDaily) goDaily.onclick = () => { const dc = dailyChallenge(); if (!dc) return; closePC(); dailyWanted = dc.id; wayToJoint(dc.id); }; // the door asks for the daily challenge when Eddy knocks
  });
  kmap.bind($('winbody'));
}
function sellItem(id, btn) {
  const d = junkDefs.find((j) => j.id === id); if (!d || state.sold.has(id)) return;
  const b = bidFor(d);
  state.sold.add(id); addMoney(b.amount, btn, 'verkoop');
  d.solid.off = true; poof(d.group);
  if (state.sold.size === junkDefs.length) {
    setTimeout(() => { toast('ALL SOLD!', 'The warehouse is empty. Pa is waiting out front, by the van.'); }, 300);
    state.step = 'bazaar'; /* the last round with Pa first (js/bazaar.js) */ updateObjective();
  }
  renderPC(); writeSave();
}
function buyTable() {
  if (state.table || state.money < TABLE_COST) return;
  addMoney(-TABLE_COST, $('tableBtn'), 'loods'); state.table = true; mixTable.visible = true;
  mixSolid = mixSolids();
  updateObjective(); renderPC(); writeSave();
}
const naknikim = [];
function hireNaknik() { // test hook and old callers: the cheapest candidate of the day
  const list = solli.pool(), i = list.map((c, k) => [feeOf(c), k]).filter(([, k]) => !list[k].hired).sort((a, b) => a[0] - b[0])[0];
  if (i && solli.hire(i[1], $('hireBtn'))) renderPC();
}
function crewLeave(name) { const c = crew.ensure(), i = c.findIndex((m) => m.name === name && !m.temp); if (i < 0) return false; c.splice(i, 1); respawnCrew(); return true; } // one named Naknik goes: Weggekaapt (js/tegenzet.js), or a local let go
function letGo(i) { // the Uitzendbureau's 'Let go' (js/sollicitanten.js): a local's buurt takes it badly; anybody else only goes to make room for a waiting local
  const m = crew.ensure()[i]; if (!m || m.temp || !crewLeave(m.name)) return false;
  if (!m.local) toast(`${m.name.toUpperCase()} GOES HOME`, 'One spoon less in the drawer. There is a place free at the table.', 3);
  else { brep.fired(m.local, m.name); toast(`${m.name.toUpperCase()} GOES HOME`, `Back to ${brep.the(m.local)}, where everybody has heard already: -15 standing there.`, 4); }
  updateObjective(); writeSave(); return true;
}
function onHire(c) { // a candidate from the Uitzendbureau signs: he becomes crew and walks in
  if (c.local) brep.join(c.local); crew.add(c); if (contracten && contracten.temps()) respawnCrew(); else spawnNaknik(true); // temps stay last, so the regulars keep the table places (js/contracten.js)
  toast(`${c.name.toUpperCase()} HIRED`, state.naknik > 3 ? `At the mixing table in ${state.naknik > 5 ? 'De Overkapping' : 'De Hal'}: about ${solli.kgOf(c)} kg of blend a market day.` : `On the way to the mixing table: about ${solli.kgOf(c)} kg of blend a market day. Watch the line at work, or lend a hand.`);
  updateObjective(); writeSave();
}
function respawnCrew() { // temps last, everyone back on a spot: after a hire next to temps, or a temp going home (js/contracten.js)
  const c = Array.isArray(state.crew) ? state.crew : (state.crew = []); for (const n of naknikim) { n.visible = false; scene.remove(n); const k = inter.findIndex((o) => o.obj === n); if (k >= 0) inter.splice(k, 1); }
  naknikim.length = 0; c.sort((a, b) => (a.temp ? 1 : 0) - (b.temp ? 1 : 0)); const k = c.length; state.naknik = 0; for (let i = 0; i < k; i++) spawnNaknik(false);
}
function onTemp(c) { crew.add(c); respawnCrew(); toast(`${c.name.toUpperCase()} (TEMP)`, `In a hi-vis shirt at the folding table by the shed door: about ${solli.kgOf(c)} kg a market day, until market day ${c.temp.until}.`, 4); updateObjective(); writeSave(); }
function dropTemps() { const d = econ.ensure().day; state.crew = crew.ensure().filter((m) => !(m.temp && d >= m.temp.until)); respawnCrew(); writeSave(); }
const TEMP_SPOTS = [[-2.0, -11.0, -3.1, -12.6], [-7.2, -11.0, -6.1, -12.6]]; // the temps' folding table by the shed door: [x, z, faceX, faceZ]
function spawnNaknik(walk) {
  state.naknik++; state.income = state.naknik * NAKNIK_INCOME;
  const me = Array.isArray(state.crew) ? state.crew[state.naknik - 1] : null, lk = me && me.look; // his own face and build (js/sollicitanten.js); crews from older saves wear look C
  const n = makePerson({ ps2: lk ? naknikLook(lk) : LOOKS.naknik, headKind: 'nak', shirt: 0xec7d2c, front: 'nak', pants: 0xc45e1a, shoes: 0x3a2a1a, belly: 0.8, skin: 0xe8b890, scale: (lk && lk.scale) || 0.68, rolled: true });
  n.position.set((WH.doorX0 + WH.doorX1) / 2, 0, -6.2);
  const spots = [[-4.6, -11.3], [-3.1, -12.6], [-6.1, -12.6]];
  const tmp = me && me.temp ? TEMP_SPOTS[(state.crew || []).slice(0, state.naknik - 1).filter((m) => m && m.temp).length % TEMP_SPOTS.length] : null; // a temp: his own spot, never a jar-line place (js/contracten.js)
  const extra = tmp || (state.naknik > 3 ? loods.spots()[state.naknik - 4] : null); // the hall and tent tables (js/loods.js)
  if (extra) walk = false; // they start there (no walking through the back wall)
  if (extra && extra[4] === 'jar') { n.userData.jar = true; n.userData.jarRole = extra[5] || 0; } // a vuller at the jar line (js/potjes.js)
  n.userData.target = extra ? new THREE.Vector3(extra[0], 0, extra[1]) : new THREE.Vector3(spots[state.naknik - 1][0], 0, spots[state.naknik - 1][1]);
  n.userData.face = extra ? [extra[2], extra[3]] : [-4.6, -12.6];
  n.userData.walking = walk; naknikim.push(n);
  if (!walk) { n.position.copy(n.userData.target); n.rotation.y = Math.atan2(n.userData.face[0] - n.position.x, n.userData.face[1] - n.position.z); n.userData.phase = Math.random() * 6; }
  addInteract({ obj: n, pos: () => n.position, r: 1.8, enabled: () => n.visible, label: () => { const m = crew.info(naknikim.indexOf(n)); return m ? `Talk to ${m.name}` : 'Talk to the Naknik'; }, act: () => talkNaknik(n) });
}
const NAK_LINES = ['I mix! I mix!', 'Boss, what is cumin? I just put lots in.', 'Paprika is red. Red is fast. I mix fast.', 'Can I have a break? No? Ok.', 'I counted the koriander. It is many.'];
// Chapter 0's first sale (playtest 2026-12-06: after 30 minutes the player had never seen spice turn into Wilders).
// The table came with three sacks: the new Naknik mixes one batch of Kip Shoarma on the spot, Eddy carries it next door,
// Schmatzel pays Dad's old price. The real trade (orders every market day) starts with Shooki's tour.
const FIRST_KG = 10 * K, firstPay = () => FIRST_KG * econ.BLENDS.find((b) => b.id === 'kip').value;
let firstMixing = false; // the 2.7 s while the mixer runs: a second E on the Naknik must not start another batch (review of #27)
function firstBatch(n) {
  const m = crew.info(naknikim.indexOf(n)), who = m ? m.name : 'Naknik';
  if (firstMixing) { toast('MIXING', `${who} is busy at the mixer. One second, boss.`, 1.6); return; }
  firstMixing = true;
  dialogue([[who, 'Boss! The table came with three sacks: paprika, knoflook, komijn. That is Kip Shoarma, ja? Four, three, three. Watch.']], () => {
    toast('MIXING', `${who} tips the sacks into the mixer… ${FIRST_KG} kg of Kip Shoarma.`, 2.6); beep(440, 0.08, 'square', 0.03);
    const done = () => {
      if (document.body.classList.contains('ui-modal') || state.inDialogue) { setTimeout(done, 400); return; } // a window opened meanwhile (the PC): "Done, boss" waits until it closes
      firstMixing = false; state.firstSale.mixed = true; beep(660, 0.08, 'triangle'); setTimeout(() => beep(880, 0.12, 'triangle'), 90);
      dialogue([[who, `Done, boss. ${FIRST_KG} kilo, blue bags, three stars. It smells like the old days. The man next door is already sniffing.`]], () => { toast('FIRST BATCH', `${FIRST_KG} kg Kip Shoarma ★★★. Take it to Shoarma Schmatzel next door.`, 4); updateObjective(); writeSave(); });
    };
    setTimeout(done, 2700);
  });
}
function firstSaleSchmatzel() {
  const pay = firstPay(), first = !state.metSchmatzel; state.metSchmatzel = true;
  dialogue([
    ...(first ? [['Schmatzel', 'Eddy? Little Eddy?! Look at you! Last time you were here you could not see over the counter!']] : []),
    ['Eddy Jr.', `${FIRST_KG} kilo of Kip Shoarma. Our first batch. Dad's recipe.`],
    ['Schmatzel', `*sniffs the bag* That is Freddy's Kip. I would know it blind. I take all of it, at your father's price: W ${econ.BLENDS.find((b) => b.id === 'kip').value} a kilo.`],
    ['Schmatzel', 'And from now on I order every market day. Your Naknik mixes at night, I collect in the morning. Like the old days, jongen.'],
  ], () => {
    state.firstSale.sold = true; addMoney(pay, null, 'verkoop');
    toast('FIRST SALE', `${FIRST_KG} kg Kip Shoarma to Shoarma Schmatzel: +W ${pay.toLocaleString('nl-NL')}. Spice in, the Naknik mixes, the client pays: that is the trade.`, 5.5);
    updateObjective(); writeSave();
  });
}
function talkNaknik(n) { if (state.step === 'batch' && state.firstSale && !state.firstSale.mixed) { firstBatch(n); return; } tips.show('crew'); // name, skill and mood; send them out on an errand or give them a day off
  const i = naknikim.indexOf(n), m = crew.info(i);
  if (!m) return dialogue([['Naknik', NAK_LINES[Math.floor(Math.random() * NAK_LINES.length)]]]);
  if (crew.napping(i)) return choice(m.name, `<i>(snoring on a sack of paprika)</i> Mood: <b>${m.moodWord}</b> (${m.mood}). Skill ${m.stars}. A day off would help.`, ['Give a day off', 'Let them sleep'], (k) => { if (k === 0) crew.dayOff(i); });
  choice(m.name, `"${NAK_LINES[Math.floor(Math.random() * NAK_LINES.length)]}" <br><small>Mengen <b>${m.skill}</b> · Tempo <b>${m.tempo}</b> · Werkethiek <b>${m.ethic}</b> (of 5) · mood <b>${m.moodWord}</b> (${m.mood})${m.quirk ? ` · <i>${m.quirk}</i>` : ''}<br>An errand takes one market day, and they don't mix meanwhile.</small>`, ['Back to work', 'Send on an errand', 'Give a day off'], (k) => {
    if (k === 2) crew.dayOff(i);
    if (k === 1) setTimeout(() => choice(m.name, 'Where to, boss?', [...crew.errands().map((e) => e.name), 'Never mind'], (e) => { const list = crew.errands(); if (e >= 0 && e < list.length) crew.send(i, list[e].id); }), 50);
  }, 0); // Escape: back to work
}
function spiceCloud(at) { // a mixing mistake: a puff of paprika
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), new THREE.MeshBasicMaterial({ color: 0xc2412d, transparent: true, opacity: 0.7, depthWrite: false }));
  m.position.set(at.x, 1.0, at.z); scene.add(m); const t0 = performance.now();
  const step = () => { const k = (performance.now() - t0) / 1600; if (k >= 1) { scene.remove(m); return; } m.scale.setScalar(1 + k * 3); m.material.opacity = 0.7 * (1 - k); m.position.y = 1.0 + k * 0.8; requestAnimationFrame(step); };
  step();
}
function poof(g) {
  const t0 = performance.now();
  const step = () => { const k = (performance.now() - t0) / 400; if (k >= 1) { g.visible = false; return; } g.scale.setScalar(1 - k); g.rotation.y += 0.3; requestAnimationFrame(step); };
  step();
}
function afterPC() { updateObjective(); }
function onMapSeen() {
}

// ------------------------------------------------------------------ interactables
const inter = [];
function addInteract(o) { inter.push(o); return o; }
function tutTarget() { // what the first hour is asking for right now: its E wins over whoever walks past (playtest 2026-12-11 D3)
  const st = state.step;
  if (st === 'sell' || st === 'hire') return desk;
  if (st === 'talk' || st === 'dad2' || (st === 'bazaar' && !(wijk && wijk.active))) return dad; // (2026-12-27) a parked bike beside Dad took his E
  if (st === 'batch' && state.firstSale) return state.firstSale.mixed ? schmatzel : naknikim;
  if (st === 'russian') return russian;
  if (st !== 'free' || !tutorial.active()) return null;
  if (tutorial.at('shooki')) { const c = npcs && npcs.CAST.find((q) => q.id === 'shooki'); return c ? c.p : null; }
  if (tutorial.at('joop')) { const c = npcs && npcs.CAST.find((q) => q.id === 'joop'); return c ? c.p : null; }
  const s = tutorial.step(); return s && (s.tab || s.pc) ? desk : null;
}
addInteract({ obj: dad, pos: () => dad.position, r: 2.2, enabled: () => dad.visible && !dad.userData.leaving && (!freddy || freddy.talkable()), label: () => (freddy && freddy.back() ? 'Talk to Pa' : 'Talk to Dad'), act: talkDad });
addInteract({ obj: russian, pos: () => russian.position, r: 2.9, enabled: () => isInShop(player.position), label: () => 'Talk to The Russian', act: talkRussian });
addInteract({ obj: shopDoor, pos: () => new THREE.Vector3((PS.doorX0 + PS.doorX1) / 2, 0, PS.z1 + 0.4), r: 1.6, enabled: () => shopDoorTarget === 0,
  label: () => ['russian', 'free'].includes(state.step) ? 'Open the door · Pandjeshuis Spasibo' : 'Pandjeshuis Spasibo · locked',
  act: () => { if (['russian', 'free'].includes(state.step)) openShopDoor(); else toast('LOCKED', 'A note on the door: "Back in 5 minutes. Or 5 days." · R.', 2.2); } });
junkDefs.forEach((d) => addInteract({
  obj: d.group, pos: () => d.group.position, r: 1.9, low: () => state.listed.has(d.id), // a listed machine never hides the unlisted one beside it (playtest 2026-11-28)
  enabled: () => state.step !== 'talk' && !state.sold.has(d.id) && d.group.visible,
  label: () => state.listed.has(d.id) ? `${d.name} · listed (sell it on the PC)` : `List for sale: ${d.name}`,
  act: () => {
    if (state.listed.has(d.id)) { toast('ALREADY LISTED', 'Sell it on Kaasplaats on the PC.'); return; }
    state.listed.add(d.id); d.tag.visible = true; beep(980, 0.06, 'triangle');
    toast('LISTED', `${d.name} · asking W ${d.price}`, 1.8);
    if (state.listed.size === junkDefs.length && state.step === 'list') { state.step = 'sell'; }
    updateObjective();
  },
}));
addInteract({ obj: desk, pos: () => new THREE.Vector3(-8.8, 0, -18.6), r: 1.8, enabled: () => state.step !== 'talk', label: () => 'Kaasdows XL · log in', act: () => openPC(state.step === 'hire' ? (state.table ? 'hire' : 'shop') : state.step === 'map' ? 'map' : state.step !== 'free' || state.loot || state.sold.size < junkDefs.length ? 'sell' : null) }); // null: the desktop, not a Kaasplaats with nothing left of Dad's junk (playtest 2026-12-14 s1 #11)
// the Oofmobiel (2026-11-30, open world): E gets Eddy behind the wheel, no menu. He drives it anywhere in Kipkruidenkwartier,
// parks it where he likes, and takes it onto the A10 at the oprit at the east end of the kade (see OPEN DRIVE below)
addInteract({ obj: oof, pos: () => oof.position, r: 4.2, enabled: () => oof.visible && !(fiets && fiets.riding()), label: () => (spoed && spoed.vanLabel()) || (tripPlan ? `Oofmobiel · drive to ${tripPlan.o.to}` : `Oofmobiel · get in${raidBlock() ? ' · no raid today' : ''}`), act: () => { if (!garage.ensure().clamp && spoed && spoed.vanAct()) { if (tripPlan) driveOof(); return; } if (garage.ensure().clamp) { tips.show('clamp'); } if (garage.ensure().clamp) return choice('Oofmobiel', `There's a <b>wheel clamp</b> on the front wheel. Pay the fine (W ${garage.CLAMP_FINE + garage.ticketSum()}${garage.ticketSum() ? ', with your open tickets' : ''}) or get Monteur Mo to cut it off (W ${garage.MO_CLAMP})?`, ['Pay the fine', 'Call Mo', 'Leave it'], (i) => { if (i < 2 && garage.unclamp(i ? 'mo' : 'pay')) driveOof(); }); driveOof(); }, far: true });
addInteract({ obj: kangoo, pos: () => kangoo.position, r: 2.6, enabled: () => kangoo.visible && !(mission && mission.active), label: () => (spoed && spoed.shookiBusy() ? "Shooki's Kangoo · loading" : "Shooki's Kangoo"), act: () => (spoed && spoed.shookiBusy()) ? toast('SHOOKI', '"Bro, hands off the Kangoo. Carry a bag if you want to help."', 2.5) : dialogue([['Eddy Jr.', 'A white Renault Kangoo. "SHOOKI KOERIER · 24/7 · FAMILIEPRIJS". There\'s a dent in the back door shaped like a bollard.'], ...(npcs && npcs.met('shooki') ? [['Shooki', ['Don\'t touch the mirror, bro. It\'s held on with tape and love.', 'Diesel, bro. It smells like money.', 'I sleep in the back sometimes. Business is business.', 'Hakan\'s kipkraud goes in the back, the rest goes on top.'][Math.floor(Math.random() * 4)]]] : [])]) });

const SHOP = [
  { id: 'makarov', name: 'Makarov PM', desc: '9mm pistol, 8 rounds. Reliable. Like Lada, but works. (Gun slot)', price: 350 * M },
  { id: 'bat', name: 'Honkbalknuppel', desc: 'Baseball bat. Quiet. Very persuasive.', price: 90 * M },
  { id: 'ammo', name: '9mm ammo (50)', desc: 'For the Makarov. Bullets are not included, my friend. Never.', price: 40 * M, multi: true },
  { id: 'vest', name: 'Kevlar vest', desc: 'Stops one bullet. Maybe two. Do not test.', price: 500 * M },
  { id: 'shotgun', name: 'Sawn-off shotgun', desc: 'Two barrels, one opinion. Comes with 12 shells. (Gun slot)', price: 1400 * M },
  { id: 'shells', name: 'Shotgun shells (12)', desc: 'For the sawn-off. Twelve opinions.', price: 60 * M, multi: true },
  { id: 'goldak', name: 'Golden AK-47', desc: '"For you? Later. When you are big boss."', price: 0, locked: true },
];
const RU_SAY = ['Everything is quality. Everything is cash.', 'No receipts, no questions, no refunds.', 'Your father bought his first knife here. He still owes me for the sharpening.', 'Dolphins are smartest animal. After me.'];
// The Russian's shop is Neon Vice's catalogue now (js/gunshop.js): every gun, attachment, ammo, armour, selling back
let gunShop = null;
function shopUI() { return gunShop || (gunShop = createGunShop({ law: () => kLaw('wapen'), mission, state, $, addMoney: mny('overig', 'wapens'), beep, save: () => writeSave(), kitText: () => kitText(), onClose: afterShop })); }
function openShop() { shopUI().open(); tips.show('shop'); }
function closeShop() { shopUI().close(); }
function afterShop() {
  if (state.step === 'russian' && state.kit.includes('maboota')) { state.step = 'free'; toast('ARMED', tutorial.active() ? 'The Maboota is yours. Cousin Shooki is waiting outside the warehouse.' : 'The Maboota is yours. Next in the Proloog: take Spekbuurt from the Lampas.', 4); } // the story calls this part the Proloog ("De sleutels van Pa", js/verhaal.js), not Chapter 0: it said done twice and then the Proloog went on (playtest 2026-12-14 s1 #7)
  updateObjective();
}
function kitText() { if (mission && mission.kitSummary) { $('kit').textContent = mission.kitSummary(); return; } $('kit').textContent = state.kit.includes('maboota') ? 'Kit: Maboota' : ''; }
function giveMaboota() {
  if (state.kit.includes('maboota')) return;
  state.kit.unshift('maboota'); kitText(); equip(false); // handed over in the jacket, as he says: drawn, the first witness called the police ~10 s after the shop (playtest 2026-12-09, section 4)
  toast('MABOOTA ACQUIRED', document.body.classList.contains('touch') ? 'Your first weapon. Tap SLAAN to draw it and swing; it tucks itself away again. Keep it holstered in public: people call the police.' : 'Your first weapon. Press 1 to draw / holster, F or click to swing. Keep it holstered in public: people call the police.', 5);
}
function talkRussian() {
  if (!['russian', 'free'].includes(state.step)) { dialogue([['The Russian', 'Pandjeshuis is closed for you, my friend. Come back when Eddy sends you.']]); return; }
  if (!state.metRussian) {
    state.metRussian = true;
    dialogue([
      ['The Russian', 'Ahh! Eddy\'s boy! Look at you, same shirt energy as your father. Your father and I, we go back. Before the Lampas. Before dolphins on shirts were cool.'],
      ['Eddy Jr.', 'Pa says you can help me. The Lampas run Spekbuurt.'],
      ['The Russian', 'Lampas boys do not negotiate with spice. They negotiate with this.'],
      ['The Russian', 'But first, a gift. For Eddy\'s boy. This is Maboota. Is not a gun. Is better: never runs out of bullets.'],
      ['Eddy Jr.', '...It\'s a stick.'],
      ['The Russian', 'One thing. Kaasland police do not like big men with sticks on the street. Out here, keep it in your jacket. Take it out for Lampas, not for tourists.'],
      ['The Russian', 'Is a very persuasive stick. Welcome to Pandjeshuis Spasibo. Everything is quality, everything is cash. Pick, pay, go make your father proud.'],
    ], () => { giveMaboota(); openShop(); });
  } else openShop();
}
function talkDad() {
  if (freddy && freddy.back() && activists && activists.debrief('freddy')) return; // Eddy tells Pa about the protesters (js/activists.js)
  if (freddy && freddy.back() && blokaas && blokaas.debrief('freddy')) return; // ...and about the Blokaas (js/blokaas.js)
  if (freddy && freddy.talk()) return; // back from Costa del Kaas (js/freddy.js)
  if (state.step === 'bazaar' && bazaar) return bazaar.talkPa(); // the last round (js/bazaar.js)
  if (state.step === 'talk') {
    dialogue([
      ['Freddy Sr.', 'Eddy! Jongen! There you are. Thirty years I ran this warehouse. Every shoarma joint in Kaasland got its spice from Eddy & Zn.'],
      ['Freddy Sr.', 'Then the Lampas came. Cheap, watered-down mixes. Half sawdust, half lies. Cardboard, Eddy. Chara in a bag. And my customers, the Frayers, left me one by one.'],
      ['Eddy Jr.', 'So you\'re just giving up?'],
      ['Freddy Sr.', 'I\'m retiring. And retiring starts with cleaning up. Look at it: thirty years of shoarma machines. All of it goes today. It\'s worth a few Wilders.'],
      ['Eddy Jr.', 'And the warehouse?'],
      ['Freddy Sr.', 'The keys stay in my pocket till it\'s empty, and till I have seen you do business. First the junk, jongen.'],
    ], () => {
      state.step = 'list'; openShutter(); updateObjective();
      dadSolid.off = true; dad.userData.walkTo = [new THREE.Vector3((WH.doorX0 + WH.doorX1) / 2, 0, WH.z1 - 1.4), new THREE.Vector3((WH.doorX0 + WH.doorX1) / 2, 0, WH.z1 + 1.0), DAD_OUT.clone()];
      toast('OPRUIMING', 'Everything in the warehouse goes');
    });
  } else if (state.step === 'dad2') {
    dialogue([
      ['Freddy Sr.', 'Look at you, jongen. Wilders in your pocket and a Naknik stirring the pot. Your old man is proud.'],
      ['Freddy Sr.', 'But the Lampas won\'t hand over Spekbuurt because you ask nicely. You\'ll need protection.'],
      ['Freddy Sr.', 'Go see an old friend of mine. The Russian. Pawn shop at the east end of the street. Tell him Eddy sent you.'],
      ['Eddy Jr.', 'And you?'],
      ['Freddy Sr.', 'Me? Costa del Kaas. Sun, sea, no spice wars, and a lot of lonely ladies at the pool who deserve a king. Don\'t call me unless you find De Gouden Mix.'],
      ['Eddy Jr.', 'Thanks, pa.'],
    ], () => { state.step = 'russian'; dad.userData.leaving = true; updateObjective(); });
  } else {
    const lines = {
      list: 'Walk around the warehouse. Everything you see can go. Except the PC, that still works fine. And my photo. The ladies still ask for it.',
      sell: 'That old PC has Kaasplaats on it. Sell everything there. Don\'t let them rip you off, jongen. Do not be a Frayer.',
      hire: 'A mixing table and a few Naknikim. Those boys aren\'t smart, but they mix like nobody else. Smarter than Nabil, anyway. That is not hard.',
      batch: state.firstSale && state.firstSale.mixed ? 'Smell that? That is my Kip. Take it to Schmatzel, next door. He bought my very first kilo. He will buy yours.' : 'Your Naknik is standing at the table with three sacks, jongen. Go and tell him to mix. Four paprika, three knoflook, three komijn.',
      russian: 'Go on, the pawn shop at the east end. The Russian is expecting you.',
      map: 'Have a look at the map. Kaasland is big, and the Lampas are everywhere.',
      free: state.district1 ? (owns('frietwijk') ? 'Frietwijk! You took a joint in Oude Kaaswijk, jongen. Jan van Kaas will be fuming in his pier.' : 'Kipkruidenkwartier is ours again, jongen. Your old man is proud. Oude Kaaswijk is where the Lampas really live. Start with Frietwijk, the snack corner on the plaza.') : owns('spekbuurt') ? `Spekbuurt is ours. Now ${D1.filter(([, id]) => !owns(id)).map(([n]) => n).join(' and ')}. Then Kipkruidenkwartier is ours again.` : 'Spekbuurt is next. Three joints, all selling Lampas rubbish. Start there.',
    };
    dialogue([['Freddy Sr.', lines[state.step] || 'Get to work, jongen. You are lucky I am here to teach you the way.']]);
  }
}
// (2026-12-11, playtest F2) under a roof the tables, racks, chairs, chips and crates throw their shadows into the roof's own
// shadow: ~40 shadow-pass draws on the home street for nothing. While a roof is on (Eddy outside) what stands inside its walls
// casts none; with the roof hidden (Eddy inside), as before. The warehouse's loose machines are already off (whCull, below);
// this is what is built into the buildings' own groups. In view of an open door it keeps its shadow (sun can reach in there).
// the keys, after the last round (js/bazaar.js): here the game itself begins
function paKeys() {
  dialogue([
    ['Freddy Sr.', 'You can repair, you can wait, and you can look at an empty register without crying. So. Here. The keys.'],
    ['Eddy Jr.', 'The warehouse?'],
    ['Freddy Sr.', 'The warehouse. Eddy & Zn. You are the Zn. From today you are also the Eddy.'],
    ['Freddy Sr.', 'And Eddy... somewhere in Kaasland is the recipe for De Gouden Mix. The blend that made me king. Every faction wants it. Don\'t let them find it first.'],
    ['Freddy Sr.', 'Freddy\'s Rule Number One: never let a Hamor near the grinder. You know who I mean.'],
    ['Eddy Jr.', 'Nabil?'],
    ['Freddy Sr.', 'Nabil.'],
  ], () => { state.step = 'hire'; updateObjective(); writeSave(); if (verhaal) verhaal.chapterCard('proloog', () => toast('KEYS RECEIVED', 'The warehouse is yours. Time to start mixing.')); else toast('KEYS RECEIVED', 'The warehouse is yours'); });
}
const ROOFED = {};
function roofShade(r, roofOn) {
  if (!r || r.on === roofOn) return; r.on = roofOn;
  if (!r.list) { r.list = []; const bb = new THREE.Box3(), B = r.B; r.g.updateMatrixWorld(true);
    r.g.traverse((o) => { if (!o.isMesh || !o.castShadow) return; for (let q = o.parent; q && q !== r.g; q = q.parent) if (r.skip.includes(q)) return; if (r.skip.includes(o)) return;
      bb.setFromObject(o); if (bb.max.y < B.h - 0.3 && bb.min.x > B.x0 + 0.2 && bb.max.x < B.x1 - 0.2 && bb.min.z > B.z0 + 0.2 && bb.max.z < B.z1 - 0.3 && !(bb.max.x > B.doorX0 - 0.8 && bb.min.x < B.doorX1 + 0.8 && bb.max.z > B.z1 - 3)) r.list.push(o); }); }
  for (const o of r.list) o.castShadow = !roofOn;
}
let shutterOpen = 0, shutterTarget = 0;
// What stands inside the warehouse is not drawn while the roof is on (Eddy outside, or away): the mixers, the racks and the
// production line were a quarter of the home street's draw calls and nobody could see them. Things in view of the open
// shutter stay. Done with layers, not .visible, so it never fights the game's own show/hide of a machine or a pallet.
const whIn = []; let whScan = 0, whHidden = false; const whBox = new THREE.Box3();
function whLayer(o, hide) { o.traverse((c) => { if (!c.isLight) c.layers.set(hide ? 1 : 0); }); } // lights stay: a light dropping out changes the light count, and every material in the street would recompile
function whCull(inside) {
  for (let k = 0; k < 30 && whScan < scene.children.length; k++, whScan++) { // sort the scene out a few objects a frame (and whatever is added later)
    const o = scene.children[whScan]; if (o.isLight || o.isCamera || o === player || o === dad || o.userData.mobile) continue; // (mobile: the production line, js/productie.js)
    let skinned = false; o.traverse((c) => { if (c.isSkinnedMesh || c.isInstancedMesh) skinned = true; }); if (skinned) continue;
    whBox.setFromObject(o); if (whBox.isEmpty()) continue;
    const b = whBox, within = b.min.x > WH.x0 + 0.15 && b.max.x < WH.x1 - 0.15 && b.min.z > WH.z0 + 0.15 && b.max.z < WH.z1 - 0.3 && b.max.y < WH.h - 0.15;
    const inDoorView = b.max.x > WH.doorX0 - 0.8 && b.min.x < WH.doorX1 + 0.8 && b.max.z > WH.z1 - 4.5;
    if (within && !inDoorView) { whIn.push(o); if (whHidden) whLayer(o, true); }
    else if (!within && o.isGroup && o.children.length > 1) for (const c of o.children) { // (2026-12-11, playtest F2) a root that reaches outside (js/loods.js' shed: the machines in here, the hall's out there): its parts that stand inside count one by one
      if (c.isLight || !(c.isGroup || c.isMesh)) continue; let sk = false; c.traverse((d) => { if (d.isSkinnedMesh || d.isInstancedMesh || d.isLight) sk = true; }); if (sk) continue; whBox.setFromObject(c); if (whBox.isEmpty()) continue; const q = whBox;
      if (q.min.x > WH.x0 + 0.15 && q.max.x < WH.x1 - 0.15 && q.min.z > WH.z0 + 0.15 && q.max.z < WH.z1 - 0.3 && q.max.y < WH.h - 0.15 && !(q.max.x > WH.doorX0 - 0.8 && q.min.x < WH.doorX1 + 0.8 && q.max.z > WH.z1 - 4.5)) { whIn.push(c); if (whHidden) whLayer(c, true); } }
  }
  const hide = !inside;
  if (hide !== whHidden) { whHidden = hide; for (const o of whIn) whLayer(o, hide); }
}
function openShutter() { shutterTarget = 1; shutterSolid.off = true; beep(180, 0.5, 'sawtooth', 0.03); }

function updateObjective() {
  const n = state.listed.size, s = state.sold.size, N = junkDefs.length;
  if (state.step === 'list' && n === N) state.step = 'sell';
  if (state.step === 'hire' && state.table && state.naknik > 0) { if (!state.firstSale) state.firstSale = { mixed: false, sold: false }; state.step = 'batch'; } // the first blend sale before Dad's goodbye (playtest 2026-12-06)
  if (state.step === 'batch' && state.firstSale && state.firstSale.sold) state.step = 'dad2';
  const t0 = {
    title: '',
    talk: 'Talk to <b>Freddy Sr.</b> He\'s waiting for you in the warehouse.',
    list: `List the old shoarma junk for sale: walk up to each machine and press <b>E</b> (${n}/${N}).`,
    sell: `Sell everything on <b>Kaasplaats</b> using the Kaasdows XL PC at the back (${s}/${N} sold).`,
    bazaar: bazaar ? bazaar.objective() : '',
    hire: !state.table ? `Buy a <b>mixing table</b> on the PC (W ${TABLE_COST}).` : state.naknik === 0 ? `Hire your first <b>Naknik</b> at the <b>Naknik Uitzendbureau</b> on the PC.` : 'Talk to <b>Freddy Sr.</b> one last time.',
    map: 'Check the <b>map of Kaasland</b> on the PC or in the Oofmobiel.',
    batch: state.firstSale && state.firstSale.mixed ? 'Take the first bag of <b>Kip Shoarma</b> to <b>Shoarma Schmatzel</b> next door: walk into his joint and press <b>E</b>.' : 'Your Naknik is at the mixing table. Walk up and press <b>E</b>: the first batch.',
    dad2: 'Talk to <b>Freddy Sr.</b> one last time.',
    russian: 'Visit <b>The Russian</b>: go inside <b>Pandjeshuis Spasibo</b>, east end of the street.',
    free: state.district1 ? `<b style="color:#6ed36e">Kipkruidenkwartier is yours.</b>${state.loot ? ` Sell your ${state.loot} spice crate(s) on <b>Kaasplaats</b>.` : ''} ${state.act1 ? ` <span style="color:#6ed36e">Oude Kaaswijk is yours: the Lampas are finished.</span> ${NOSH.filter(([, id, , ok]) => !owns(id) && ok()).length ? `<span style="color:#ffd36b">Next: the Noshgey Kariot on Hipsterheuvel: ${NOSH.filter(([, id, , ok]) => !owns(id) && ok()).map(([n]) => `<b>${n}</b>`).join(', ')}.</span>` : state.act2 ? `<span style="color:#6ed36e">Hipsterheuvel is yours too: the Noshgey Kariot are finished.</span> ${paraNote()}${state.act3 ? `<span style="color:#6ed36e">De Duistere Dokken are yours: the Abdavissies are finished.</span> ${state.finale ? '<span style="color:#6ed36e">De Gouden Mix is yours. Kaasland is yours.</span> <span style="color:#ffd36b">New Game+ waits at De Gouden Molen on the map.</span>' : '<span style="color:#ffd36b">Next: <b>De Gouden Molen</b>, the windmill on the island. Dad’s recipe is there.</span>'}` : ABD.some(([, id]) => owns(id)) ? `<span style="color:#ffd36b">Docks next: ${ABD.filter(([, id, , ok]) => !owns(id) && ok()).map(([n]) => `<b>${n}</b>`).join(', ')}.</span>` : '<span style="color:#ffd36b">Next: the Abdavissies in De Duistere Dokken, starting with <b>Komijnkade</b>.</span>'}` : '<span style="color:#ffd36b">Next: <b>Speltpolder</b>, the Noshgey island headquarters.</span>'}` : owns('frietwijk') ? ` <span style="color:#6ed36e">${lampasOwned()}/${LAMPAS.length} of Oude Kaaswijk is yours.</span> <span style="color:#ffd36b">Next: ${LAMPAS.filter(([, id, , ok]) => !owns(id) && ok()).map(([n]) => `<b>${n}</b>`).join(', ') || 'Pindasausplein'}. Drive there in the <b>Oofmobiel</b>.</span>` : ' <span style="color:#ffd36b">Next: <b>Frietwijk</b> in Oude Kaaswijk, Lampas heartland. Drive there in the <b>Oofmobiel</b>.</span>'}` : owns('spekbuurt') ? `<b style="color:#6ed36e">${D1.filter(([, id]) => owns(id)).map(([n]) => n).join(' and ')} ${d1Owned() > 1 ? 'are' : 'is'} yours.</b>${state.loot ? ` Sell your ${state.loot} spice crate(s) on <b>Kaasplaats</b>.` : ''} <span style="color:#ffd36b">Next: take ${D1.filter(([, id]) => !owns(id)).map(([n]) => `<b>${n}</b>`).join(' and ')}.</span> Drive there in the <b>Oofmobiel</b>.` : 'Kitted out. Chapter 0 done. <span style="color:#ffd36b">Next: take Spekbuurt from the Lampas.</span> Get in the <b>Oofmobiel</b> and drive there.',
  }[state.step], t = t0 && isTouchUI() ? t0.replace(/press <b>E<\/b>/g, 'tap <b>ACTIE</b>') : t0;
  if (owns('spekbuurt')) tutorial.owned('spekbuurt');
  if (state.district1 && tutorial.active()) tutorial.skip(); // never got round to Shooki's tour: it stops nagging once the district is Eddy's
  updateKangoo();
  if (state.step === 'free' && verhaal && !tutorial.active()) { // story mode: the main story first, a side quest under it (js/verhaal.js)
    const zk = (h) => (h ? `<div class="zk-line"><span class="zk-k">Zijklus</span>${h}</div>` : '');
    const paStep = verhaal.now().ch.id === 'proloog';
    const side = (venues && venues.dealer && venues.dealer.objective()) || (autobestel && autobestel.objective()) || (!paStep && freddy && freddy.objective()) || (spoed && spoed.objective()) || '';
    setObjective(verhaal.line() + zk(side) + zk(denkaas && denkaas.card()) + (state.loot ? `<div class="zk-line">Sell your ${state.loot} spice crate(s) on <b>Kaasplaats</b>.</div>` : '') + (!mission.active ? `<div id="dayplan">${econ.planLine()}</div>` : ''));
  } else
  setObjective(((venues && venues.dealer && state.step === 'free' && venues.dealer.objective()) || (autobestel && state.step === 'free' && autobestel.objective()) || tutorial.objective() || (freddy && freddy.objective()) || (spoed && state.step === 'free' && spoed.objective()) || t || '') + (state.step === 'free' && !mission.active && !tutorial.active() ? `<div id="dayplan">${econ.planLine()}</div>` : ''));
  if (state.step === 'free' && !tutorial.active()) tips.show('day');
  if (['list', 'sell', 'hire', 'russian', 'free'].includes(state.step)) tips.show('step:' + state.step);
  if (state.step === 'free' && checkDistrict()) updateObjective();
  if (state.step === 'free' && checkAct1()) updateObjective();
  if (state.step === 'free' && state.act1 && !state.act2 && rankNow() < 2 && act1Rep()) { toast('YOUR NAME GOES ROUND', `All of Kaasland talks about who finished the Lampas: <b>+${ACT1_REP.toLocaleString('nl-NL')} reputation</b>.`, 6); writeSave(); updateObjective(); } // a save from before the fall of the Lampas gave reputation, still waiting for the next chapter
  if (state.step === 'free' && state.act2 && !state.act3 && rankNow() < 3 && act2Rep()) { toast('YOUR NAME GOES ROUND', `All of Kaasland talks about who finished the Noshgey: <b>+${ACT2_REP.toLocaleString('nl-NL')} reputation</b>.`, 6); writeSave(); updateObjective(); } // the same for a save waiting for the docks
  if (state.step === 'free' && checkAct2()) updateObjective();
  if (state.step === 'free' && checkAct3()) updateObjective();
  if (state.step === 'free' && checkPara()) updateObjective();
  if (state.step === 'free' && checkFinale()) updateObjective();
}

// phones (2026-11-26): three.js walked ~13.000 objects every frame to update matrices, most of them inside big hidden groups
// (interiors, the mission level, homes). A hidden group with many parts skips that walk; it is brought up to date the moment
// it hides and catches up by itself the frame it shows again.
// one E for everything (2026-11-26): the [E] label floats over the thing it belongs to (a person, a door, a crate),
// so it's always clear what E does; tap or click the label to do it. Off screen it sits at the bottom as before.
let promptFor = null, promptKey = '', promptFloat = null, promptW = 0;
const promptV = new THREE.Vector3(), promptBox = new THREE.Box3();
function promptAnchor(it) {
  if (it.lift === undefined) { let h = 1.7; if (it.obj) { if (it.obj.userData && it.obj.userData.ps2) h = 2.15; else { promptBox.setFromObject(it.obj); if (isFinite(promptBox.max.y)) h = Math.max(1.1, Math.min(3.2, promptBox.max.y - it.pos().y + 0.35)); } } it.lift = h; }
  return promptV.copy(it.pos()).setY(it.pos().y + it.lift);
}
function showPrompt(it) {
  const key = `${glyph('E')}|${it.label()}`;
  if (key !== promptKey || promptFor !== it) { ui.prompt.innerHTML = `<b style="color:#ffd36b">[${glyph('E')}]</b> ${it.label()}`; promptKey = key; promptFor = it; promptW = 0; }
  if (ui.prompt.style.display !== 'block') { ui.prompt.style.display = 'block'; promptW = 0; }
  const v = promptAnchor(it).project(camera), x = (v.x + 1) / 2 * innerWidth, y = (1 - v.y) / 2 * innerHeight;
  const ok = v.z < 1 && x > 20 && x < innerWidth - 20 && y > 70 && y < innerHeight - 40;
  if (ok !== promptFloat) { ui.prompt.classList.toggle('float', ok); promptFloat = ok; promptW = 0; }
  if (ok) { const w = promptW || (promptW = ui.prompt.offsetWidth), cx = Math.max(w / 2 + 8, Math.min(innerWidth - w / 2 - 8, x)); ui.prompt.style.left = cx + 'px'; ui.prompt.style.top = y + 'px'; ui.prompt.style.setProperty('--tail', (x - cx) + 'px'); }
  else { ui.prompt.style.left = ui.prompt.style.top = ''; }
}
// touch (Tristan 2026-11-29: the action showed twice): no floating [E] label; the ACTIE button carries the action's name
// and glows while there is something to do, and SLAAN says what it does right now (SLAAN, SCHIET, AFMAKEN, GOOI)
let tbCap = null, tbKey = '', tfKey = '';
const isTouchUI = () => document.body.classList.contains('touch');
function touchLabels(it) {
  const e = $('tbE'), f = $('tbF'); if (!e) return;
  if (!tbCap) { tbCap = document.createElement('span'); tbCap.className = 'tbcap'; e.appendChild(tbCap); }
  const lab = it ? String(it.label()).replace(/<[^>]+>/g, '').replace(/\s*\(.*?\)\s*/g, ' ').trim() : '';
  if (lab !== tbKey) { tbKey = lab; tbCap.textContent = lab; e.classList.toggle('has', !!lab); }
  if (f) { const fl = mission.active && mission.attackLabel ? mission.attackLabel() || 'SLAAN' : 'SLAAN'; if (fl !== tfKey) { tfKey = fl; f.firstChild ? (f.firstChild.nodeValue = fl) : (f.textContent = fl); f.classList.toggle('hot', fl === 'AFMAKEN'); } }
}
{ const st = document.createElement('style'); st.textContent = `body.touch #prompt{display:none!important}
#tbE{position:relative;overflow:visible}#tbE .tbcap{position:absolute;bottom:100%;right:0;margin-bottom:8px;max-width:min(62vw,300px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font:700 13px/1.2 Rubik,Arial,sans-serif;letter-spacing:0;text-transform:none;color:#fff;padding:5px 11px 6px;border-radius:999px;background:linear-gradient(180deg,rgba(120,80,48,.85),rgba(46,28,14,.92));border:1px solid rgba(255,211,107,.6);box-shadow:0 3px 10px rgba(0,0,0,.4);pointer-events:auto;display:none}
#tbE.has .tbcap{display:block}#tbE.has{box-shadow:0 0 0 3px rgba(255,211,107,.85),0 0 18px rgba(255,190,80,.7)!important;animation:tbGlow 1.4s ease-in-out infinite}
@keyframes tbGlow{50%{box-shadow:0 0 0 5px rgba(255,211,107,.5),0 0 26px rgba(255,190,80,.9)}}#tbF.hot{box-shadow:0 0 0 3px rgba(255,80,60,.9),0 0 18px rgba(255,60,40,.7)!important}`; document.head.appendChild(st); }
ui.prompt.addEventListener('click', (e) => { e.stopPropagation(); if (current && !state.inDialogue && !state.inPC && !choiceOpen && !(fiets && fiets.riding())) current.act(); });
// in a car the camera looks where it is going: up to 9 m ahead at speed
let driveZoom = 1, chaseH = Math.PI, chaseLow = 0, polderCam = false, townMee = false;
// (2026-12-08, "driving is tricky") in town the camera turns with the car, as Redline 72's chase camera does, so W is always up the
// screen and A/D always steer left/right as you see it (with the old north-up camera a van coming down the screen steered the
// wrong way round). Still the high top-down view, just turned. V (or the 🎥 button) switches back to north-up; saved.
let driveCam = (() => { try { return localStorage.getItem('sme-drivecam') || 'mee'; } catch (e) { return 'mee'; } })();
function toggleDriveCam() {
  driveCam = driveCam === 'mee' ? 'vast' : 'mee'; try { localStorage.setItem('sme-drivecam', driveCam); } catch (e) { /* private mode */ }
  toast(driveCam === 'mee' ? 'CAMERA: DRAAIT MEE' : 'CAMERA: NOORD BOVEN', oofDrive && oofDrive.active ? 'On the snelweg the camera always rides behind the van; this is for town.' : driveCam === 'mee' ? 'The camera turns with the van: W is always up the screen. V to switch.' : 'The camera stays north-up, as on foot. V to switch.', 2.5);
}
// k: how much of the look-ahead. Behind the van (the chase camera) the camera's own place takes a quarter of it, just what it lags at speed, and only its gaze goes
// all the way: moving both carried it over the van, whose back dropped off the screen from 80 km/u and all of it at 140 (playtest 2026-12-27)
const driveFocus = (k = 1) => { const p = player.position.clone(), v = fiets && fiets.current; if (polderCam && !(v && v.kind === 'car')) { p.z -= 5.5; p.y += 2.2; } /* Almere: look up the road, the A6 on the horizon */ if (v && v.kind === 'car') { p.x += lookAhead.x * k; p.z += lookAhead.z * k; p.y = v.obj.position.y || 0; } else { p.x += footLook.x; p.z += footLook.z; } return p; };
const footLook = { x: 0, z: 0 }; // on foot the camera leads Eddy a little in the way he walks (eased in the loop), so what is ahead is on screen sooner
// (2026-12-05) the camera's look-ahead eases after the car instead of swinging with every touch of the wheel: it leads where
// the van is going, by more the faster it goes, and settles back over the van when it stops
const lookAhead = new THREE.Vector3();
function easeLookAhead(dt) {
  const v = fiets && fiets.current; let tx = 0, tz = 0;
  if (v && v.kind === 'car') { const a = Math.abs(v.B.v), sp = Math.min(17, a * (townMee ? 0.26 + 0.16 * chaseLow : 0.42) + (townMee ? 3 * Math.min(1, a / 4) : 0)) * Math.sign(v.B.v || 1); tx = Math.sin(v.B.h) * sp; tz = Math.cos(v.B.h) * sp; }
  else { lookAhead.set(0, 0, 0); return; }
  const k = 1 - Math.exp(-dt * 2.4); lookAhead.x += (tx - lookAhead.x) * k; lookAhead.z += (tz - lookAhead.z) * k;
} // (y: up on a snelweg viaduct, js/rit.js)
const roomCam = () => (kaassan && kaassan.inside() ? kaassan : kaaskorf && kaaskorf.inside() ? kaaskorf : woning && woning.inside() ? woning : winkels && winkels.inside() ? winkels : zaak && zaak.inside() ? zaak : binnen && binnen.inside() ? binnen : pahuis && pahuis.inside() ? pahuis : henk && henk.inside() ? henk : null); // rooms frame the camera themselves
function skipHiddenMatrices() {
  for (const c of scene.children) {
    if (c.visible) { c.matrixWorldAutoUpdate = true; continue; }
    if (!c.matrixWorldAutoUpdate) continue; // already parked
    if (c.userData.smallRoot === c.children.length) continue; // counted before and nothing was added since
    let n = 0; c.traverse(() => { n++; }); if (n <= 40) { c.userData.smallRoot = c.children.length; continue; } // small things (a walker at home) keep updating
    c.updateMatrixWorld(true); c.matrixWorldAutoUpdate = false;
  }
}
// ------------------------------------------------------------------ save (localStorage, one versioned key)
// Everything worth keeping lives in `state`; the world (sold junk, shutter, table, Naknikim, Freddy Sr. gone) is rebuilt from it on load.
// Unknown fields in a save (from a newer build) are kept and written back untouched.
registerSave(['raidHelp', 'orders', 'straat', 'scan', 'tender', 'naam', 'firstSale', 'voorraad', 'kaassan', 'kaaskorf', 'verhaal', 'potjes', 'schaal', 'post', 'parkeer', 'cjib', 'shookiWires', 'lvlKeep', 'stations', 'top10', 'blokaas', 'blokaasRecept', 'inricht', 'koffie', 'vaste', 'introSeen', 'spoed', 'goed', 'step', 'money', 'table', 'naknik', 'mapSeen', 'kit', 'metRussian', 'raids', 'loan', 'metNabil', 'metSchmatzel', 'loot', 'spekbuurt', 'spekbuurtLootTaken', 'owned', 'lootTaken', 'district1', 'drives', 'ammo', 'pool', 'loadout', 'stash', 'econ', 'best', 'daily', 'act1', 'act2', 'act3', 'finale', 'paravim', 'rasCall', 'ngp', 'npcs', 'freddy', 'ws', 'van', 'crew', 'crewDay', 'crewRota', 'heists', 'hg', 'eddy', 'tins', 'tut', 'tips', 'loods', 'guide', 'activists', 'prod', 'sollis', 'cops', 'bills', 'winkels', 'buurtrep', 'vandaag', 'seenTabs', 'klok', 'stats', 'stam',
  // never saved before 2026-11-26 although their modules said so: gun shop buys, the weather and paper, Johan, the club, the buurt
  'mods', 'upg', 'nades', 'nadeSel', 'spares', 'gear', 'ruStock', 'weer', 'johan', 'club', 'dealer', 'buurt',
  // (2026-12-06) also never saved: Henk's texts and books, the once-a-day records (a reload no longer gives the day's
  // shop visit, market stall, round, buurt chats or imperium news again), the last raid the economy and Freddy read, two HUD memories
  'bazaar', 'henk', 'zaak', 'binnen', 'markt', 'stoep', 'wijkleven', 'imperium', 'lastRaid', 'hud', 'pcHelp']);
let saveExtra = {}, loadingSave = false, titleConfirm = false;
// readSave() comes from js/save.js: it reads the save and runs the upgrades for its version (the old district renames now run once, on a v1 save)
function clearSave() { clearSaveData(); saveExtra = {}; }
function writeSave() {
  if (loadingSave || state.step === 'title' || (mission && mission.active)) return false; // mid-mission progress is saved when the mission ends
  const st = snapshot(state, saveExtra.state || {});
  st.listed = [...state.listed]; st.sold = [...state.sold];
  const d = { ...saveExtra, v: SAVE_VER, at: Date.now(), state: st, settings: { ...(saveExtra.settings || {}), music: music.on } };
  if (!writeSaveData(d)) return false; saveExtra = d; return true;
}
// (2026-12-06) the bulk rescale (js/schaal.js): an older save's Wilders, kilos and debts are multiplied once, so the same
// business carries on at the new size (W 12.000 and 40 kg becomes W 120.000 and 400 kg). Fines already on paper stay as they were.
function migrateSchaal() {
  const x = (v, f) => (typeof v === 'number' ? Math.round(v * f * 100) / 100 : v);
  state.money = state.shown = x(state.money, M); if (state.loan) state.loan.amount = x(state.loan.amount, M);
  const e = state.econ; if (e && typeof e === 'object') {
    for (const k in e.stock || {}) e.stock[k] = x(e.stock[k], K);
    for (const k in e.blends || {}) if (e.blends[k]) e.blends[k].kg = x(e.blends[k].kg, K);
    for (const o of [...(e.inbound || []), ...(e.dockIn || [])]) o.kg = x(o.kg, K);
    for (const o of e.owed || []) o.amount = x(o.amount, M);
    for (const k in e.supply || {}) e.supply[k] = x(e.supply[k], K);
    if (typeof e.wholesaleLeft === 'number') e.wholesaleLeft = x(e.wholesaleLeft, K);
  }
  const b = state.bills; if (b && typeof b === 'object') { for (const dbt of b.debt || []) { dbt.total = x(dbt.total, M); for (const it of dbt.items || []) it.amt = x(it.amt, M); } }
  const p = state.prod; if (p && typeof p === 'object') for (const k of ['vat', 'mix', 'sc', 'out']) if (typeof p[k] === 'number') p[k] = x(p[k], K);
  const L = state.loods; if (L && typeof L === 'object') for (const o of [...(L.dock || []), ...(L.deals && L.deals.offers || [])]) if (o && typeof o.kg === 'number') o.kg = x(o.kg, K);
  state.schaal = SAVE_SCALE;
}
function applySave(d) {
  loadingSave = true; saveExtra = d;
  const s = d.state;
  restore(state, s, ['naknik']); // Naknikim are spawned below
  if (s.skills === undefined) state.skills = undefined; // an older save has no Vaardigheden: start them (and seed them from its Cijfers) fresh, not from the game played before (js/vaardigheden.js)
  tutorial.migrate(s.tut); // saves from before the tour skip it
  tips.migrate(s.tips);
  guide.migrate(s.guide); // Shooki's guided cards pick up wherever the save is
  state.kit = Array.isArray(s.kit) ? s.kit.slice() : []; state.ammo = { ...(s.ammo || {}) }; if (s.pool) state.pool = { ...s.pool };
  if (state.step === 'russian' && state.metRussian && state.kit.includes('maboota')) state.step = 'free'; else if (state.step === 'russian') state.metRussian = false; // closed during his talk, before he handed the stick over: he tells it again (without it the shop opened, the stick never came and the story stopped there, 2026-12-27) // saved inside the Russian's shop: Chapter 0 was done (playtest 2026-11-28: it reloaded into a 'press Esc' card with no shop)
  state.loan = { amount: 1000 * M, out: false, at: 0, ...(s.loan || {}) };
  state.listed = new Set(s.listed || []); state.sold = new Set(s.sold || []); state.shown = state.money = +s.money || 0;
  if ((s.schaal | 0) < SAVE_SCALE) migrateSchaal(); // a save from before the bulk rescale (2026-12-06)
  for (const j of junkDefs) { if (state.sold.has(j.id)) { j.solid.off = true; j.group.visible = false; } else if (state.listed.has(j.id)) j.tag.visible = true; }
  if (state.step !== 'talk') { shutterTarget = shutterOpen = 1; shutterSolid.off = true; }
  if (state.table) { mixTable.visible = true; if (!mixSolid) mixSolid = mixSolids(); }
  if (stations) stations.apply();
  if (loods) loods.loaded(); state.naknik = 0; for (let i = 0; i < Math.min((loods ? loods.naknikCap() : 3) + (Array.isArray(s.crew) ? s.crew.filter((m) => m && m.temp).length : 0), +s.naknik || 0); i++) spawnNaknik(false); // temps come on top (js/contracten.js)
  if (state.step !== 'talk') dadOutside(); // the keys were handed over: Freddy Sr. is out front (or gone)
  if (['russian', 'free'].includes(state.step)) { dad.visible = false; dad.userData.leaving = false; dadSolid.off = true; }
  if (state.kit.includes('maboota')) equip(false); // holstered: it's not something you walk the street with (js/maboota.js)
  paintVan(garage.stats().paint); // the van Eddy owns now
  if (!s.loadout) state.loadout = null; if (!s.stash) state.stash = null; mission.migrateKit(); kitText(); // once, after an old save's missing loadout is cleared (an earlier second call before this did nothing)
  if (kaaskorf) kaaskorf.applyAcc();
  if (woning) woning.loaded();
  if (kamer) venster(); // a law in this save sets the trucks' hours
  loadingSave = false;
}
lastSlot(); let savedGame = readSave(); // the slot played last (js/save.js: three slots)
// ---- start menu: Continue / New Game / Controls / Music / Credits (mouse, keyboard, controller and touch)
let titleView = 'main', titleSel = 0, newSlot = 1; // newSlot: where a new game goes
const chapterOf = (st) => (!st || ['talk', 'list', 'sell', 'bazaar'].includes(st.step) ? 'VOORSPEL: DE LAATSTE RONDE' : st.step !== 'free' ? 'PROLOOG: DE SLEUTELS VAN PA' : st.finale ? 'DE GOUDEN MIX IS VAN JOU' : st.act3 ? 'HOOFDSTUK 4: DE GOUDEN MOLEN' : st.act2 ? 'HOOFDSTUK 3: DE ABDAVISSIES' : st.act1 ? 'HOOFDSTUK 2: DE NOSHGEY KARIOT' : st.district1 ? 'HOOFDSTUK 1: DE LAMPAS' : 'PROLOOG: DE SLEUTELS VAN PA');
const savedAt = (d) => new Date(d.at || Date.now()).toLocaleString('nl-NL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const slotLine = (d) => `${d.state.econ && d.state.econ.day ? `Day ${d.state.econ.day} · ` : ''}W ${Math.round(+d.state.money || 0).toLocaleString('nl-NL')}`;
const slotItems = () => [...listSlots().map((s) => ['s' + s.n, s.d ? `<b>${s.n}</b> ${chapterOf(s.d.state)}` : `<b>${s.n}</b> ${s.broken ? 'Onleesbaar' : 'Leeg'}`, s.d ? `${slotLine(s.d)}<br>${savedAt(s.d)}` : s.broken ? 'Can\'t be read' : 'Start a new game']), ['back', 'Terug', '']];
const districtSummary = (st) => (st.econ && st.econ.rep ? ` · ${rankGated(st.econ.rep, st, st.econ.rankFloor ?? 4).name}` : '') + (st.district1 ? ' · Kipkruidenkwartier is yours' : ((n) => (n ? ` · ${n}/3 of Kipkruidenkwartier` : ''))(['spekbuurt', 'kroketkade', 'uitjesbuurt'].filter((id) => (st.owned && st.owned[id]) || (id === 'spekbuurt' && st.spekbuurt)).length));
const titleItems = () => titleView === 'confirm' ? [['no', 'Nee, terug'], ['yes', 'Ja, opnieuw beginnen']]
  : titleView === 'load' || titleView === 'newslot' ? slotItems()
  : titleView === 'controls' || titleView === 'credits' ? [['back', 'Terug']]
  : [...(savedGame ? [['cont', 'Continue']] : []), ['new', 'New Game'], ...(listSlots().some((s) => s.d) ? [['load', 'Load Game']] : []), ['controls', 'Controls'], ['music', 'Music'], ['fonts', 'Lettertype'], ['credits', 'Credits']];
function titleMenu(confirm) {
  if (confirm === true) titleView = 'confirm'; else if (confirm === false && titleView === 'confirm') titleView = 'main';
  titleConfirm = titleView === 'confirm';
  const items = titleItems(); titleSel = Math.max(0, Math.min(titleSel, items.length - 1));
  const sub = (t) => t === 'music' ? (musicWanted() ? 'ON' : 'OFF') : t === 'fonts' ? (fonts.mode === 'aero' ? 'AERO' : 'KLASSIEK') : t === 'cont' && savedGame ? `Slot ${activeSlot()} · W ${(+savedGame.state.money || 0).toLocaleString('nl-NL')}` : t === 'load' ? `${listSlots().filter((s) => s.d).length} / 3` : '';
  let panel = '';
  if (titleView === 'controls') panel = `<div class="tpanel"><h3>Controls</h3>${controlsTable()}</div>`;
  if (titleView === 'credits') panel = `<div class="tpanel"><h3>Credits</h3><p>An original Kaasland story about Eddy Jr., his father's spice warehouse and the Lampas.</p>
    <p><b>Engine:</b> three.js (MIT) · <b>Textures:</b> ambientCG (CC0) · <b>Music:</b> generated live in your browser</p>
    <p><b>Motion capture:</b> CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu, created with funding from NSF EIA-0196217), BVH conversion by Bruce Hahne</p>
    <p><b>Fonts</b> (SIL Open Font License): Selawik by Microsoft · Nunito by Vernon Adams · Bungee by David Jonathan Ross · Rubik by Hubert &amp; Fischer · VT323 by Peter Hull · Press Start 2P by Cody "CodeMan38" Boisclair</p>
    <p>Built with Claude Code.</p></div>`;
  if (titleView === 'confirm') panel = `<div class="tpanel"><h3>Slot ${newSlot} overschrijven?</h3>${((s) => (s.d ? `${chapterOf(s.d.state)} · ${slotLine(s.d)}. ` : ''))(listSlots()[newSlot - 1])}This saved game will be gone for good. The other slots stay as they are.</div>`;
  if (titleView === 'load' || titleView === 'newslot') panel = `<div class="tslot">${titleView === 'load' ? 'Load Game' : 'New Game: pick a slot'}</div>`;
  $('tmenu').innerHTML = panel + items.map(([t, label, note], i) => `<div class="mi${note !== undefined && t !== 'back' ? ' slot' : ''}${i === titleSel ? ' sel' : ''}" data-t="${t}"><span>${label}</span><small>${note || sub(t)}</small></div>`).join('');
  const m = inputMode(), info = m === 'pad' ? 'D-pad to choose · A to select · B back' : m === 'touch' ? 'Tap to choose' : '↑ ↓ to choose · Enter to select · Esc back';
  { const tf = document.querySelector('.tfoot'); if (tf) tf.textContent = 'KAASLAND · ' + chapterOf(savedGame && savedGame.state); } // story mode: the chapter you are in
  $('tinfo').textContent = titleView === 'main' && savedGame ? `Saved ${savedAt(savedGame)}${districtSummary(savedGame.state)} · ${info}` : info;
}
let musicPref = !(savedGame && savedGame.settings && savedGame.settings.music === false);
const musicWanted = () => musicPref;
function titleAct(t) {
  if (!bootReady) return; // still loading (see bootReady)
  beep(660, 0.05, 'triangle', 0.04);
  if (t === 'cont') continueGame();
  else if (t === 'new') { const L = listSlots(), free = L.find((s) => !s.d && !s.broken); if (L.every((s) => !s.d && !s.broken)) { newSlot = 1; newGame(); } else { titleView = 'newslot'; titleSel = free ? free.n - 1 : 0; titleMenu(); } } // the first empty slot is picked for you
  else if (t === 'load') { titleView = 'load'; titleSel = activeSlot() - 1; titleMenu(); }
  else if (/^s[123]$/.test(t)) { const s = listSlots()[+t[1] - 1];
    if (titleView === 'load' && s.d) { setSlot(s.n); savedGame = s.d; continueGame(); }
    else { newSlot = s.n; if (s.d || s.broken) { titleSel = 0; titleMenu(true); } else newGame(); } }
  else if (t === 'yes') newGame();
  else if (t === 'no') { titleView = 'newslot'; titleSel = newSlot - 1; titleMenu(false); }
  else if (t === 'back') { titleView = 'main'; titleSel = 0; titleMenu(false); }
  else if (t === 'controls' || t === 'credits') { titleView = t; titleSel = 0; titleMenu(); }
  else if (t === 'fonts') { fonts.cycle(); titleMenu(); }
  else if (t === 'music') { musicPref = !musicPref; try { if (musicPref) music.start(); else music.stop(); } catch (e) { /* audio optional */ } titleMenu(); }
}
titleMenu(false);
let titleCity = null; try { titleCity = createTitleCity($('title')); } catch (e) { console.error(e); }
function leaveTitle() { $('title').style.display = 'none'; document.body.classList.remove('on-title'); if (titleCity) { titleCity.stop(); titleCity = null; } }
// hints follow the last device used (keyboard / controller / touch)
const HELP = {
  mouse: 'WASD move · Shift run · E interact / click · Wheel zoom · M map · N music · O objective · I inventory · 1 Maboota · F / click attack · P pause · guns on missions only',
  pad: 'Left stick move · LB run · A interact · RT attack · RB map · D-pad ▼ inventory · Start pause',
  touch: '',
};
function deviceHints() {
  const m = inputMode();
  $('help').textContent = HELP[m];
  const nx = document.querySelector('#dialogue .next'); if (nx) nx.textContent = m === 'pad' ? 'A to continue' : m === 'touch' ? 'tap to continue' : 'E / click to continue';
  if (state.step === 'title') titleMenu(); else try { updateObjective(); } catch (e) { /* booting */ } // the objective's key names follow the device (controller pass)
}
onInputMode(deviceHints); onInputMode(() => { if (window.__sme) updateObjective(); }); // its wording goes with the device too
addEventListener('pagehide', () => writeSave());

// ------------------------------------------------------------------ input
const keys = {};
addEventListener('keydown', (e) => {
  if (state.step === 'title') { titleKey(e); return; }
  if (verhaal && verhaal.isOpen()) { e.preventDefault(); verhaal.key(e.key.toLowerCase()); return; } // a chapter card (js/verhaal.js)
  keys[e.code] = true;
  if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') {
    if (state.inDialogue) { nextLine(); return; }
    if (choiceOpen) return;
    if (!state.inPC && current && performance.now() - dlgClosedAt > 500) current.act(); // the E presses that mash through a dialogue don't also act on what is near once it closes (playtest 2026-12-10 B6)
  }
  if (e.code === 'Escape' && top10 && top10.isOpen()) { e.preventDefault(); top10.escape(); return; }
  if ((e.code === 'Escape' || e.code === 'Tab') && hub && hub.isOpen()) { e.preventDefault(); hub.escape(); return; } // the top window closes first
  if (e.code === 'Tab' && !state.inPC && !state.inDialogue && !choiceOpen && !(mission && mission.active) && hub) { e.preventDefault(); hub.show(); return; }
  if (e.code === 'Escape' && state.inDialogue && !choiceOpen) { nextLine(); return; } // Esc never leaves a line hanging: it moves on like E
  if (e.code === 'Escape' && choiceOpen) { if (choiceCancel !== null) closeChoice(choiceCancel); return; }
  if (e.code === 'Escape' && state.inPC) { if ($('shop').style.display === 'block') closeShop(); else if (!($('pc').style.display === 'block' && kd.escape())) closePC(); }
  if (e.code === 'KeyN' && !e.defaultPrevented) { const on = music.toggle(); /* (on a night raid N is the goggles: js/mission.js takes it first) */ toast(on ? 'MUSIC ON' : 'MUSIC OFF', '', 1); writeSave(); }
  if (e.code === 'KeyM' && !state.inDialogue && !choiceOpen) { if (!state.inPC && rijkaart && rijkaart.open()) return; /* on a drive: the road map (js/rijkaart.js) */ if (!state.inPC && wijk && wijk.active && !mission.active && plat && plat.open()) return; state.inPC ? closePC() : openPC('map', 'pc'); } // in a district KAART is the plattegrond (js/plattegrond.js)
  if ((e.code === 'Digit1' || e.code === 'Numpad1') && !state.inPC && !state.inDialogue) { if (state.kit.includes('maboota')) equip(!state.armed); else toast('NO WEAPON', 'You have nothing to hold yet.', 1.4); }
  if (e.code === 'KeyF' && !state.inPC && !state.inDialogue) swing();
});
addEventListener('keyup', (e) => { keys[e.code] = false; });
let zoom = 1;
// street camera: height and set-back per unit of zoom. 2026-12-06 art pass: a lower angle (55° instead of 64°) so the gables,
// shop fronts and trees read as buildings, not roofs. ?cam=12.5,6 restores the old look for comparisons.
const CAM_H = (() => { try { const q = new URLSearchParams(location.search).get('cam'); if (q) return q.split(',').map(Number); } catch (e) { /* plain */ } return IS_PHONE ? [12.5, 6] : [12.4, 8.8]; })(); // phones keep the old framing: the wider view drew ~90 more objects and cost 4-5 fps at 4x CPU throttle
addEventListener('wheel', (e) => { if (!state.inPC) zoom = Math.max(0.6, Math.min(1.6, zoom + Math.sign(e.deltaY) * 0.08)); }, { passive: true });
const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
canvas.addEventListener('pointerdown', (e) => {
  if (state.inDialogue) { nextLine(); return; }
  if (state.inPC || (fiets && fiets.riding())) return;
  mouse.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(mouse, camera);
  for (const it of inter) {
    if (!it.obj || (it.enabled && !it.enabled())) continue; // prompt-only interactables (De Loods, the woning) have no mesh to click
    if (ray.intersectObject(it.obj, true).length) {
      const d = it.pos().distanceTo(player.position);
      if (d <= it.r + 0.6 || it.far) it.act(); else if (state.armed) swing(); else toast('TOO FAR', 'Walk over there first.', 1.4);
      return;
    }
  }
  if (state.armed) swing();
});
$('title').addEventListener('click', (e) => { const t = e.target.closest('[data-t]'); if (t) titleAct(t.dataset.t); });
$('title').addEventListener('mousemove', (e) => { const t = e.target.closest('.mi'); if (!t) return; const i = [...$('tmenu').querySelectorAll('.mi')].indexOf(t); if (i >= 0 && i !== titleSel) { titleSel = i; $('tmenu').querySelectorAll('.mi').forEach((el, k) => el.classList.toggle('sel', k === i)); } });
function titleKey(e) {
  if (!bootReady) return;
  const items = titleItems();
  if (['ArrowUp', 'KeyW'].includes(e.code)) { titleSel = (titleSel + items.length - 1) % items.length; titleMenu(); beep(700, 0.03, 'square', 0.02); return; }
  if (['ArrowDown', 'KeyS', 'Tab'].includes(e.code)) { e.preventDefault(); titleSel = (titleSel + 1) % items.length; titleMenu(); beep(700, 0.03, 'square', 0.02); return; }
  if (['Enter', 'Space', 'KeyE'].includes(e.code)) { titleAct(items[titleSel][0]); return; }
  if (titleConfirm && ['KeyJ', 'KeyY'].includes(e.code)) { newGame(); return; }
  if (['Escape', 'Backspace'].includes(e.code) && titleView !== 'main') { titleAct(titleView === 'confirm' ? 'no' : 'back'); return; }
  if (/^(Digit|Numpad)[123]$/.test(e.code) && (titleView === 'load' || titleView === 'newslot')) { titleAct('s' + e.code.slice(-1)); return; }
  if (e.code === 'KeyN' && titleView === 'main') titleAct('new');
  if (e.code === 'KeyC' && titleView === 'main' && savedGame) titleAct('cont');
}
function newGame() { setSlot(newSlot); clearSave(); savedGame = null; startGame(); }
function continueGame() {
  if (state.step !== 'title') return;
  setSlot(activeSlot()); applySave(savedGame); leaveTitle(); camPos.copy(player.position).add(new THREE.Vector3(0, 14, 4.5)); camLook.copy(player.position); updateObjective(); beep(440, 0.1, 'triangle');
  toast('WELKOM TERUG', `W ${state.money.toLocaleString('nl-NL')} in your pocket.`, 2);
  if (musicPref) { try { music.start(); } catch (e) { /* audio optional */ } }
}
function startGame() {
  if (state.step !== 'title') return;
  tutorial.begin(); tips.reset(); state.guide = { done: {}, off: false }; setTimeout(() => tips.show('start'), 2600);
  leaveTitle(); camPos.copy(player.position).add(new THREE.Vector3(0, 14, 4.5)); camLook.copy(player.position); state.step = 'talk'; updateObjective(); beep(440, 0.1, 'triangle'); writeSave();
  if (musicPref) { try { music.start(); } catch (e) { /* audio optional */ } }
  toast('KIPKRUIDENKWARTIER', 'Freddy Sr. is waiting for you in the warehouse.', 2.6);
}

await bootStep(70, 'Waking up the neighbours…');
// ------------------------------------------------------------------ street life: traffic, cyclists, pedestrians
// Kaasland drives on the right: westbound on the north lane, eastbound on the south lane.
// Speech bubbles for angry drivers (canvas sprite, redrawn per shout)
function bubble() { return balloons.anchor(); } // HTML Aero balloons over a 3D anchor (js/balloons.js)
function say(sp, text, col = '#e8a33d', life = 2.2, name = '') { balloons.say(sp, text, col, life, name); }
const DRIVER_SHOUTS = ['TOET TOET!', 'Hé kaaskop, aan de kant!', 'Get off the road, gek!', 'Doe normaal, man!', 'I\'m late for my frikandel!', 'MOVE IT, spice boy!', 'Rij ik jou aan of hoe zit het?', 'Ga fietsen ofzo!'];
const BIKE_SHOUTS = ['TRING TRING!', 'Fietspad, hè?!', 'Kijk uit, joh!', 'This is a BIKE lane!'];
// a real van's claxon (2026-11-26): the two-tone electric horn of a delivery van, a low and a high disc sounding together
// (about 410 and 510 Hz), buzzy, straight on and straight off. For Eddy's own horn in a car; the street's traffic keeps honk().
function claxon(dur = 0.55) {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const t = actx.currentTime, out = actx.createGain(), lp = actx.createBiquadFilter(), sh = actx.createWaveShaper();
    lp.type = 'lowpass'; lp.frequency.value = 2600; lp.Q.value = 0.8;
    { const n = 256, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(x * 2.6); } sh.curve = c; } // the rasp of a horn diaphragm
    out.gain.setValueAtTime(0.0001, t); out.gain.exponentialRampToValueAtTime(0.11, t + 0.018); out.gain.setValueAtTime(0.11, t + dur); out.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.07);
    for (const [f, type, g] of [[410, 'sawtooth', 0.5], [510, 'sawtooth', 0.45], [820, 'square', 0.12], [1020, 'square', 0.1]]) {
      const o = actx.createOscillator(), og = actx.createGain(); o.type = type; o.frequency.setValueAtTime(f * 0.97, t); o.frequency.linearRampToValueAtTime(f, t + 0.04); og.gain.value = g; o.connect(og).connect(sh); o.start(t); o.stop(t + dur + 0.1);
    }
    sh.connect(lp).connect(out).connect(actx.destination);
  } catch (e) { /* audio is optional */ }
}
function honk(d = 6) { aiHorn(beep, d, false, 0.9 + Math.random() * 0.2, 'crash'); } // a street car's horn after a knock, a few metres off (js/verkeer.js gate, js/carsound.js)
function bell() { beep(2100, 0.12, 'sine', 0.04); setTimeout(() => beep(2100, 0.18, 'sine', 0.04), 140); }
// knockback when traffic hits you
const knock = { vx: 0, vz: 0, vy: 0, t: 0 };
const moveV = { x: 0, z: 0 }; // Eddy's walking velocity (eased, see the movement block in the loop)
function bump(vx, vz, up, line) {
  if (knock.t > 0) return;
  knock.vx = vx; knock.vz = vz; knock.vy = up; knock.t = 0.9;
  beep(110, 0.25, 'sawtooth', 0.06); setTimeout(() => beep(70, 0.3, 'square', 0.05), 60);
  toast('BONK!', line, 1.6);
}
const traffic = [];
for (let i = 0; i < 6; i++) {
  const dir = i % 2 ? 1 : -1, z = RC + (dir > 0 ? 1.5 : -1.5);
  const c = car(-60 + i * 21, z, CAR_COLS[(i * 4 + 1) % CAR_COLS.length], dir > 0 ? 0 : Math.PI, false, [0, MODERN_CARS[0], 6, MODERN_CARS[4], 1, MODERN_CARS[1]][i]); // (2026-12-09) today's cars among the old ones
  c.userData.dir = dir; c.userData.v = 8; c.userData.vmax = 7 + (i % 3) * 1.5;
  c.userData.solid = solid(0, 0, 0, 0);
  c.userData.blockT = 0; c.userData.honkT = 0;
  c.userData.bubble = bubble(); c.add(c.userData.bubble); c.userData.bubble.position.set(0, 3.0, 0);
  traffic.push(c);
}
// bikes, Kaasland-style: kind 0 normal, 1 tricycle, 2 four-seater "vierfiets", 3 tall bike, 4 bakfiets with a cheese
function makeBike(color, kind = 0) { // js/bikes.js builds them now: real tubes, spoked wheels, mudguards, crates and cranks
  const b = makeBikeModel(THREE, kind, color, { trim: kind === 0 || kind === 10 ? 0x1a1a1a : undefined }); scene.add(b); return b;
}
const SKINS = [0xf0c8a8, 0xe0a882, 0xc8885e, 0x9a6440, 0x6a4028, 0xf4d2bc];
const HAIRS = ['#1a1410', '#3a2a1a', '#7a5a30', '#d8c080', '#a0602e', '#8a8a8a', '#202020'];
const SHIRTS = ['#c83a2a', '#2a5a9a', '#e8e2d0', '#3a7a4a', '#f2c31a', '#2a2a30', '#8a4aa0', '#e87a9a', '#1a6a6a', '#d06a20'];
const PANTS = [0x2a3a5a, 0x3a3a3a, 0xc8b89a, 0x1a1a22, 0x5a4a3a, 0x4a5a7a];
function passerBy(seed, opt = {}) {
  const r = (k) => (Math.sin(seed * 97.13 + k * 13.7) * 43758.5453) % 1, ri = (n, k) => Math.floor(Math.abs(r(k)) * n);
  const lk = opt.look || {}; // a street-folk archetype's clothes (js/streetfolk.js)
  const female = lk.female ?? opt.female ?? (ri(2, 20) === 0), kid = !!opt.kid, police = !!opt.police;
  const skin = lk.skin || SKINS[ri(SKINS.length, 1)], hair = lk.hair ? lk.hair : lk.grey ? ['#c8c8c4', '#e8e6e0', '#9a9a96'][ri(3, 2)] : HAIRS[ri(HAIRS.length, 2)];
  const head = { skin, hair, brow: hair, hairLine: 84 + ri(10, 3), sideLine: 116, backLine: 150, mouth: ri(2, 4) ? 'smile' : 'laugh', iris: ['#4a2e1c', '#3a5a7a', '#2a2a2a'][ri(3, 5)], glasses: !kid && ri(5, 6) === 0,
    long: female ? ri(4, 7) !== 0 : ri(6, 7) === 0, bun: female && ri(3, 8) === 0, bald: !female && !kid && !police && ri(7, 9) === 0 };
  if (lk.bun) { head.bun = true; head.long = false; } if (lk.glasses) head.glasses = true; if (lk.glasses === false) head.glasses = false; if (lk.long !== undefined) head.long = lk.long; if (lk.bald === false) head.bald = false; if (lk.grey && !female) head.bald = ri(2, 9) === 0;
  if (head.bald) head.hairLine = 40;
  if (female) head.mouth = 'smile';
  const shirt = police ? '#1d2a4ap' : lk.shirt || SHIRTS[ri(SHIRTS.length, 10)] + (ri(4, 11) === 0 ? 's' : '');
  const skirt = lk.skirt ?? (female && !police && ri(2, 16) === 0 ? [0xe8862c, 0x2a2a30, 0x3a7ad8, 0xf2e8c8, 0x8a4aa0][ri(5, 17)] : null);
  return makePerson({ head, police, front: shirt, pants: police ? 0x1a2238 : lk.pants ?? (skirt ? [0x2a1a1a, skin][ri(2, 18)] : PANTS[ri(PANTS.length, 12)]), shoes: police ? 0x111111 : lk.shoes ?? [0x1a1a1a, 0xe8e8e8, 0x5a3a1a, 0xc8102e][ri(4, 13)],
    belly: kid || female ? 0 : lk.belly ?? [0, 0, 0.4, 0.8][ri(4, 14)], chest: female && !kid ? 1 + Math.abs(r(19)) * 0.35 : 0, skirt, skin,
    suit: lk.suit, ballcap: lk.ballcap, feltHat: lk.feltHat, lazy: opt.lazy,
    scale: (kid ? 0.56 + Math.abs(r(15)) * 0.1 : (female ? 0.88 : 0.93) + Math.abs(r(15)) * 0.12) * (lk.scale || 1) });
}
// things people walk with
function makeStroller() {
  const g = new THREE.Group(), c = [0x2a4a7a, 0xd84a7a, 0x2a6a4a, 0xe8d8b0][Math.floor(Math.random() * 4)];
  for (const [x, z] of [[0.28, 0.22], [0.28, -0.22], [-0.25, 0.22], [-0.25, -0.22]]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 5, 12), mat.black); w.position.set(x, 0.12, z); g.add(w); }
  box(0.62, 0.05, 0.42, mat.dark, 0, 0.26, 0, g, false);
  const tub = box(0.6, 0.3, 0.4, lam({ color: c }), 0.02, 0.48, 0, g); 
  const hood = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), lam({ color: c, side: THREE.DoubleSide })); hood.position.set(-0.12, 0.62, 0); hood.rotation.z = 0.4; hood.scale.set(1, 1, 0.95); g.add(hood);
  const baby = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), lam({ color: 0xf4d2bc })); baby.position.set(0.12, 0.66, 0); g.add(baby);
  box(0.04, 0.5, 0.04, mat.dark, -0.42, 0.62, 0, g, false).rotation.z = 0.5; box(0.04, 0.04, 0.42, mat.dark, -0.52, 0.84, 0, g, false);
  scene.add(g); return g;
}
function makeDog(seed) {
  const g = new THREE.Group(), cols = [0x8a5a2a, 0x1a1a1a, 0xe8d8b0, 0xd89a4a, 0x6a6a6a], c = lam({ color: cols[seed % cols.length] }), sz = [0.8, 1.15, 0.6][seed % 3];
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.36, 4, 10), c); body.rotation.z = Math.PI / 2; body.position.y = 0.36; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), c); head.position.set(0.32, 0.5, 0); g.add(head);
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.09), c); snout.position.set(0.43, 0.47, 0); g.add(snout);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 5), mat.black); nose.position.set(0.5, 0.49, 0); g.add(nose);
  for (const z of [-0.07, 0.07]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.1, 0.04), c); e.position.set(0.3, 0.6, z); e.rotation.x = z > 0 ? 0.4 : -0.4; g.add(e); }
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.22, 6), c); tail.position.set(-0.3, 0.48, 0); tail.rotation.z = -0.8; g.add(tail);
  const legs = [];
  for (const [x, z] of [[0.18, 0.07], [0.18, -0.07], [-0.18, 0.07], [-0.18, -0.07]]) { const l = new THREE.Group(); l.position.set(x, 0.3, z); g.add(l); const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.3, 0.05), c); m.position.y = -0.15; l.add(m); legs.push(l); }
  g.scale.setScalar(sz); g.userData = { legs, tail, ph: 0 };
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  scene.add(g); return g;
}
const leashMat = new THREE.LineBasicMaterial({ color: 0xe8862c });
const cyclists = [];
const BIKE_KINDS = [0, 2, 1, 10, 4, 3, 0, 11, 5, 6, 7, 8, 9, 10, 0, 4];
BIKE_KINDS.forEach((kind, i) => {
  const dir = i % 2 ? -1 : 1, z = RC + (dir > 0 ? 5.85 : 6.95);
  const bike = makeBike(BIKE_PAINT[i % BIKE_PAINT.length], kind);
  const riders = bike.userData.seats.map(([sx, sy, pose], k) => {
    const r = passerBy(100 + i * 5 + k); scene.remove(r); bike.add(r);
    r.position.set(sx - 0.02, sy - 0.9, 0); r.rotation.y = Math.PI / 2;
    r.userData.arms[0].rotation.x = r.userData.arms[1].rotation.x = -1.0;
    r.userData.squat = pose === 'squat'; // mini bikes: knees up by the ears
    if (r.userData.squat) { r.position.y = sy - 0.62; r.scale.y = 0.94; }
    return r;
  });
  bike.position.set(-64 + i * 8.3, 0, z); bike.rotation.y = dir > 0 ? 0 : Math.PI;
  const len = bike.userData.len;
  bike.userData = { dir, v: 4, vmax: kind === 2 ? 3.2 : kind === 1 ? 2.8 : kind === 5 ? 2.6 : kind === 9 ? 2.4 : kind >= 6 ? 3.2 : 4 + (i % 3) * 0.6, riders, phase: i, len, kind, bubble: bubble(), shoutT: 0 };
  bike.add(bike.userData.bubble); bike.userData.bubble.position.set(0, { 3: 3.6, 6: 3.4, 7: 4.1, 8: 4.1, 9: 4.5 }[kind] || 2.7, 0);
  cyclists.push(bike);
});
const walkers = [];
const LANES = { N: [-4.5, -5.25], S: [RC + 8.55, RC + 9.45], F: FAR.lane }; // F: the quay across the canal
const folk = createStreetFolk({ scene, lam, mat, box, beep });
for (let i = 0; i < 20; i++) {
  const side = i >= 16 ? 'F' : i % 2 ? 'S' : 'N', dir = (i >> 1) % 2 ? 1 : -1;
  const police = i === 4 || i === 13, arch = police ? null : folk.SLOTS[i >= 16 ? [9, 6, 11, 1][i - 16] : i], A_ = arch && folk.ARCH[arch];
  const p = passerBy(i + 1, { police, look: A_ ? A_.look : undefined, female: arch === 'buggy' || arch === 'pram' ? i % 3 !== 2 : undefined });
  p.position.set(-60 + ((i * 37) % 130), 0, LANES[side][dir > 0 ? 0 : 1]);
  const u = { side, dir, v: police ? 1.0 : A_ ? A_.v * (0.92 + ((i * 7) % 5) * 0.04) : 1.1 + ((i * 7) % 5) * 0.12, wait: 0, blocked: 0, police, comp: null };
  if (A_) u.comp = folk.dress(p, arch, i, {
    kid: (seed) => passerBy(seed, { kid: true }),
    dog: (k) => { const d = makeDog(k); const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), leashMat); scene.add(line); return { type: 'dog', obj: d, ahead: 1.3, off: 0.35, line }; },
  });
  p.userData.walk = u;
  walkers.push(p);
}
// Kaasland leeft (js/kaasweer.js): weekdays, seasons, weather on the street and in the trade, Krant voor het Kaasvolk
world = createKaasweer({ stories: (y, d) => [...(kamer ? kamer.stories(d) : []), ...(kraak ? kraak.stories(d) : []), ...(kroon ? kroon.stories(d) : []), ...(tegenzet ? tegenzet.stories(y) : []), ...(blokaas ? blokaas.stories(y) : []), ...(top10 ? top10.stories(d) : []), ...(potjes ? potjes.stories(d) : []), ...(parkeren ? parkeren.stories(y) : []), ...(scanauto ? scanauto.stories(y) : [])], league: (d) => (top10 ? top10.paperBox(d) : ''), smallAd: (d) => (blokaas ? blokaas.smallAd(d) : null), ad: (d) => (buurt ? buurt.paperAd(d) : ''), THREE, state, scene, hemi, sun, walkers, wetMats, econ, day: () => econ.ensure().day, rank: () => rankNow(), active: () => state.step === 'free',
  busy: () => !!mission.active, thunder: () => { beep(42, 1.1, 'sawtooth', 0.035); setTimeout(() => beep(31, 1.4, 'triangle', 0.05), 120); },
  onApply: (w, c, tod) => { if (state.step === 'free' && !['zon', 'bewolkt'].includes(w.id)) tips.show('weer');
    const n = tod ? tod.n : 0; lampHeadMat.emissive.setHex(0x806a30).multiplyScalar(1 + 3.2 * n); lampPools.visible = n > 0.05; for (const q of morePools) q.visible = n > 0.05; lampPools.material.opacity = 0.42 * n; oldGlassLit.emissiveIntensity = 0.3 + 1.0 * n; shopLit.emissiveIntensity = 0.16 + 0.9 * n; } }); // lamps and windows come on at dusk (js/klok.js)
buurt = createBuurt({ far: FAR, bridges: BRIDGES, canal: [CZ - 3.75, CZ + 3.75], THREE, scene, state, player, world: () => world, z: ROAD.walk1 - 0.6, rc: RC, walk: WALK, houses: () => streetHouses, solid, addInteract, choice, toast, beep, tip: (k) => tips.show(k),
  trip: () => !!oofDrive.active, riding: () => !!(fiets && fiets.riding()), busy: () => !!mission.active, indoors: () => isInside(player.position) || !!(winkels && winkels.inside()) || !!(binnen && binnen.inside()) || !!(woning && woning.inside()) || !!(venues && venues.inside()) });
bfolk = createBuurtFolk({ openNow: (id, days, wd) => (klok ? klok.openNow(id, days, wd) : true), serve: (f) => { if (vandaag) vandaag.note('talk'); return winkels ? winkels.serve(f) : false; }, scene, player, far: FAR, world: () => world, addInteract, dialogue, makePerson: (look, scale) => makePerson({ ps2: look, scale }), animate: (p, dt) => animate(p, 0, dt), busy: () => !!(mission.active || tripOn()) });
regulars = createRegulars({ THREE, scene, player, state, box, cyl, lam, signTex, solid, sit, addInteract, dialogue, choice, toast, beep, addMoney: mny('verkoop', 'uit'), save: () => writeSave(), world: () => world,
  makePerson: (look, scale) => makePerson({ ps2: look, scale }), animate: (p, dt) => animate(p, 0, dt), busy: () => !!(mission.active || tripOn()), levels: () => mission.LEVELS,
  nextJoint: () => ['spekbuurt', 'kroketkade', 'uitjesbuurt', ...ACT_JOINTS.filter((j) => j[3]()).map((j) => j[1])].find((id) => !owns(id)),
  shopSpots: () => bfolk.folk.filter((f) => f.p.visible).map((f) => ({ name: f.name, x: f.p.position.x, z: f.p.position.z })),
  point: (x, z, n) => buurt.setPoint(x, z, n), clearPoint: () => buurt.clearRoute(), rep: (d, why) => brep.add('kade', d, why), music: () => media.play() });
winkels = createWinkels({ openNow: (id, days, wd) => (klok ? klok.openNow(id, days, wd) : true), hoursText: (id) => (klok ? klok.hoursText(id) : ''), THREE, scene, player, state, econ, world: () => world, bfolk: () => bfolk, BIZ, box, cyl, lam, canvasTex, signTex, solid, addInteract, dialogue, choice, toast, beep, addMoney: mny('buit', 'uit'),
  save: () => writeSave(), busy: () => !!(mission.active || tripOn()), setBounds: (b) => { BOUNDS.cur = b; }, snapCam: () => window.__sme.snapCam(), chat: (f) => bfolk.chat(f),
  doorAt: (id) => { const b = BIZ.find((x) => x.id === id), w = b.x1 - b.x0, look = SHOPLOOK[id] || {}, dx = look.door === 'c' ? 0 : (look.door === 'l' ? -1 : 1) * (w * 0.9 / 2 - 0.72); return { x: (b.x0 + b.x1) / 2 - dx, z: FAR.front }; },
  onJob: (biz, kind) => { const k = bfolk.folk.find((f) => f.biz === biz), nm = k ? k.name : biz; if (stats && kind !== 'miss') stats.add(kind === 'job' ? 'klusjes' : 'vaste'); if (kind === 'job' && vandaag) vandaag.note('klus'); brep.add('kade', kind === 'job' ? 6 : kind === 'order' ? 1 : -2, kind === 'job' ? `helped ${nm}` : kind === 'miss' ? `${nm}'s order missed` : null); } });
const LINES_POLICE = ['Alles in orde hier, meneer?', 'No loitering near the canal.', 'We are watching the Lampas boys. And you.', 'Nice van. Is it registered?'];
// Everyday Kaasland grumbling: the weather, Den Haag, petrol, groceries, rent. Generic parody, nobody real named.
// GRIPES are the longer "Say hi" answers; MUTTERS are short enough for a speech bubble when Eddy walks past.
const GRIPES = [
  'Weer regen. Gisteren regen. Morgen? Drie keer raden.',
  'Buienradar zei droog. Buienradar liegt. Altijd.',
  'Vier seizoenen op één dag, en ze zijn allemaal herfst.',
  'Twintig jaar fiets ik hier. Tegenwind. Beide kanten op!',
  'We hadden ook een zomer, hoor. Op een dinsdag. Moest ik werken.',
  'Den Haag, hè. Vergaderen tot ze een ons wegen en dan een commissie oprichten.',
  'Ze gaan het "onderzoeken". Dat zeggen ze al sinds mijn communie.',
  'Kabinet gevallen? Alweer? M’n vorige stempas ligt nog op het kastje.',
  'Die lui in Den Haag hebben nog nooit een fietsenstalling van binnen gezien.',
  'Verkiezingen weer. Andere poppetjes, zelfde toneelstuk.',
  'Twee euro dertig voor een liter benzine! Ik ga lopen. O wacht, dat doe ik al.',
  'Ik tank tegenwoordig per tientje. Dan voelt het minder erg.',
  'Ik zag een benzineprijs en moest even gaan zitten. Op de stoeprand.',
  'Een komkommer van een euro! Een KOMKOMMER, meneer.',
  'Vroeger deed ik boodschappen voor een tientje. Nu krijg je daarvoor de tas.',
  'Kaas is onbetaalbaar geworden. In Kaasland! Het moet niet gekker worden.',
  'Bonuskaart, app, zegeltjes... en nóg zes euro voor een pak koffie.',
  'Krimpflatie, noemen ze dat. Zelfde prijs, halve zak chips.',
  'Huur omhoog, energie omhoog, en mijn salaris? Dat is "in overleg".',
  'Energierekening binnen. Ik douche voortaan bij m’n schoonmoeder.',
  'Eigen risico al op in januari. Ik heb één keer geniesd.',
  'Elf jaar op de wachtlijst voor een huurhuis. M’n kat staat er ook op.',
  'Blauwe envelop op de mat. M’n hart deed even niks.',
  'Trein weer vertraagd. Seinstoring. Het is áltijd een seinstoring.',
  'Hele straat open voor de glasvezel. Derde keer dit jaar. Zelfde stoep.',
  'Parkeren kost hier meer per uur dan m’n auto waard is.',
  'Fiets gejat. Weer. Morgen koop ik ’m vast terug op Marktplaats.',
  'Vier vijftig voor een kopje koffie! Zit er een lening bij?',
  'De gemeente heeft een rotonde gebouwd. Waar eerst een rotonde stond.',
  'Mag niet klagen, hoor. Doe ik toch.',
];
const MUTTERS = [
  'Alweer regen...', 'Wat een rotweer.', 'Tegenwind. Altijd tegenwind.', 'Zomer? Was dat dinsdag?',
  'Die lui in Den Haag, hè...', 'Ze gaan het "onderzoeken".', 'Benzine? Vloeibaar goud!',
  'Boodschappen? Onbetaalbaar!', 'Een euro voor een komkommer!', 'Kaas te duur. In Kaasland!',
  'Halve zak chips, hele prijs.', 'Huur omhoog. Alweer.', 'Weer een seinstoring...',
  'Eigen risico. Pff.', 'Blauwe envelop... zucht.', 'Wéér de straat open.',
  'Vroeger was alles beter.', 'Mag niet klagen. Doe ik toch.',
];
let lastGripe = -1, mutterT = 4;
function gripe(pool) { let k; do k = Math.floor(Math.random() * pool.length); while (pool.length > 1 && k === lastGripe); lastGripe = k; return pool[k]; }
const LINES_NPC = [...GRIPES, 'Lekker weertje, hè?', 'Watch it, I\'m walking here!', 'Have you seen the Lampas boys around? Bad news.', 'My snackbar only uses Eddy & Zn spice. Used to, anyway.', 'Fietsbel! Ring ring!', 'Nice shirt. Very... open.', 'They say old Freddy had a secret recipe.'];
const folkCtx = {
  bubble: (o, text, col, name) => personBubble(o, text, col, name),
  toast, flash: cameraFlash,
  facePlayer: (o, dog) => { o.rotation.y = Math.atan2(player.position.x - o.position.x, player.position.z - o.position.z) - (dog ? Math.PI / 2 : 0); o.userData.faceT = 2.2; },
  dist: 99,
};
walkers.forEach((w) => addInteract({ obj: w, pos: () => w.position, r: 1.4, enabled: () => w.visible, label: () => (w.userData.folk ? w.userData.folk.a.label : 'Say hi'), act: () => {
  const u = w.userData; u.walk.wait = Math.max(u.walk.wait, 2.5); w.rotation.y = Math.atan2(player.position.x - w.position.x, player.position.z - w.position.z);
  if (u.folk) { folk.interact(w, folkCtx); return; }
  const P_ = u.walk.police; personBubble(w, gripe(P_ ? LINES_POLICE : LINES_NPC), P_ ? '#3a6aff' : '#e8a33d', P_ ? 'Politie' : '');
} }));
// the tourist's camera flash: a quick white light at the camera
const flashLight = new THREE.PointLight(0xffffff, 0, 7, 1.5); scene.add(flashLight); let flashT = 0;
function cameraFlash(w, atEddy) { w.getWorldPosition(flashLight.position); flashLight.position.y += 1.7; flashLight.intensity = 6; flashT = 0.12; if (atEddy) toast('KLIK!', 'You are now in a holiday album in Osaka.', 1.8); }
// ================================================================== SHOARMA SCHMATZEL
// A small choice menu in the dialogue box. Escape (B on a controller) picks the cancel option, the last one by default;
// cancel = null means there is no way out (Kevin's siege call, the tax inspector), so Escape leaves the menu open.
let choiceOpen = false, choiceCb = null, choiceCancel = null, choiceN = 0;
function choice(who, line, options, cb, cancel = options.length - 1) {
  { const pre = freddy && freddy.preChoice(who); if (pre) { dialogue(pre, () => choice(who, line, options, cb, cancel)); return; } } // Pa meets an old friend first (js/freddy.js)
  state.inPC = true; choiceOpen = true; choiceCb = cb; choiceCancel = cancel; choiceN = options.length;
  $('dlgwho').textContent = who; $('dlgline').style.whiteSpace = $('dlgline').style.unicodeBidi = ''; $('dlgline').innerHTML = line + '<div id="choices" style="margin-top:10px;display:flex;gap:10px;flex-wrap:wrap"></div>';
  const f = faces[who]; $('dlgface').style.display = f ? 'block' : 'none'; if (f) $('dlgface').src = f; $('dialogue').classList.toggle('noface', !f); portraits.show(f, line);
  options.forEach((o, i) => { const b = document.createElement('button'); b.textContent = (i + 1) + '. ' + o; b.style.cssText = 'font:700 15px Arial;padding:7px 14px;border-radius:6px;border:2px solid #ffd36b;background:#2a1a0e;color:#fff;cursor:pointer'; b.onclick = (ev) => { ev.stopPropagation(); closeChoice(i); }; $('choices').appendChild(b); });
  $('dialogue').style.display = 'block'; dlgNext(false);
}
function closeChoice(i) { if (!choiceOpen) return; choiceOpen = false; state.inPC = false; $('dialogue').style.display = 'none'; if (state.inDialogue && dlgCur) { dlgQueue.unshift(dlgCur); nextLine(); } /* a dialogue that opened under the choice shares its box: show its line again, or it stays open unseen and holds the van (playtest 2026-12-12 D3) */ const cb = choiceCb; choiceCb = null; if (cb) cb(i); }
addEventListener('keydown', (e) => { if (!choiceOpen) return; const m = /^(?:Digit|Numpad)([1-9])$/.exec(e.code), n = m ? +m[1] - 1 : -1; if (n >= 0 && n < choiceN) { e.stopImmediatePropagation(); closeChoice(n); } }, true); // number keys 1-9 pick an option

// seated pose for diners and card players (not driven by animate())
function sit(p, y = 0.47) { const u = p.userData; u.legs.forEach((l) => { l.rotation.x = -1.45; }); u.body.position.y = y - 0.9; u.seated = true; }
const joint = new THREE.Group(); scene.add(joint);
const jointRoof = new THREE.Group(); joint.add(jointRoof);
const jointFront = new THREE.Group(); joint.add(jointFront);
const jointLights = [];
let jDoorOpen = 0, jDoorTarget = 0, jDoor, jDoorSolid, doner;
{
  const W0 = JS.x0, W1 = JS.x1, Z0 = JS.z0, Z1 = JS.z1, H = JS.h, cx = (W0 + W1) / 2, cz = (Z0 + Z1) / 2;
  const outer = clapMat(0x2f5a3c), tiles = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#f2f2ea'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c8c8be'; g.lineWidth = 2; for (let i = 0; i <= 64; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } });
  tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping; tiles.repeat.set(6, 2);
  const inner = lam({ map: tiles });
  const floorT = canvasTex(64, 64, (g, w, h) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? '#2a2a30' : '#e8e2d0'; g.fillRect(x * 8, y * 8, 8, 8); } });
  floorT.wrapS = floorT.wrapT = THREE.RepeatWrapping; floorT.repeat.set(5, 4.5);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(W1 - W0, Z1 - Z0), lam({ map: floorT })); fl.rotation.x = -Math.PI / 2; fl.position.set(cx, 0.03, cz); fl.receiveShadow = true; joint.add(fl);
  box(W1 - W0, H, 0.3, inner, cx, H / 2, Z0, joint); solid(W0, W1, Z0 - 0.2, Z0 + 0.15);
  for (const x of [W0, W1]) { box(0.3, H, Z1 - Z0, inner, x, H / 2, cz, joint); solid(x - 0.15, x + 0.15, Z0, Z1); }
  const front = (x0, x1) => { box(x1 - x0, H - 0.7, 0.3, outer, (x0 + x1) / 2, 0.7 + (H - 0.7) / 2, Z1, jointFront); box(x1 - x0, 0.7, 0.3, outer, (x0 + x1) / 2, 0.35, Z1, joint); solid(x0, x1, Z1 - 0.15, Z1 + 0.15); };
  front(W0, JS.doorX0); front(JS.doorX1, W1);
  box(JS.doorX1 - JS.doorX0, H - 2.4, 0.3, outer, (JS.doorX0 + JS.doorX1) / 2, 2.4 + (H - 2.4) / 2, Z1, jointFront);
  // big shop windows with gold lettering, neon frames
  for (const [x, w] of [[W0 + 2.6, 4.2], [W1 - 1.9, 2.6]]) { box(w, 1.8, 0.06, winMat, x, 1.6, Z1 + 0.17, jointFront, false); neonRect(jointFront, x, 1.6, w + 0.1, 1.9, Z1 + 0.24, 0xffe14a); }
  const ws = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.5), lam({ map: signTex([{ t: 'DÖNER · SHOARMA · FALAFEL', size: 34 }], 'rgba(0,0,0,0)', '#ffd36b', 512, 72), transparent: true })); ws.position.set(W0 + 2.6, 1.15, Z1 + 0.22); jointFront.add(ws);
  const hinge = new THREE.Group(); hinge.position.set(JS.doorX0, 0, Z1 + 0.05); joint.add(hinge);
  box(JS.doorX1 - JS.doorX0, 2.35, 0.08, lam({ color: 0xc8402e }), (JS.doorX1 - JS.doorX0) / 2, 1.18, 0, hinge);
  box(0.9, 1.2, 0.09, winMat, (JS.doorX1 - JS.doorX0) / 2, 1.5, 0.01, hinge, false);
  jDoor = hinge; jDoorSolid = solid(JS.doorX0, JS.doorX1, Z1 - 0.15, Z1 + 0.15);
  // façade: big neon sign, awning, blade sign, menu board on the pavement
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 1.1), new THREE.MeshBasicMaterial({ map: signTex([{ t: 'SHOARMA SCHMATZEL', size: 96 }, { t: 'SINDS 1971 · OOK VOOR EDDY', size: 40, color: '#ffffff' }], '#1e120a', '#ff7a1a', 1024, 150) }));
  sg.position.set(cx, 3.35, Z1 + 0.2); jointFront.add(sg);
  neonRect(jointFront, cx, 3.35, 7.75, 1.25, Z1 + 0.24, 0xe8862c);
  const awnT = canvasTex(64, 64, (c) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#ffffff' : '#c8402e'; c.fillRect(i * 8, 0, 8, 64); } });
  // awnings only over the two windows, so the door stays visible
  for (const [x, w] of [[W0 + 2.6, 4.4], [W1 - 1.9, 2.8]]) { const awn = box(w, 0.12, 1.1, lam({ map: awnT }), x, 2.65, Z1 + 0.65, jointFront); awn.rotation.x = 0.28; }
  bladeSign(jointFront, W0 + 0.4, 3.0, Z1, 'DÖNER', 0xffe14a);
  const bord = new THREE.Group(); bord.position.set(JS.doorX1 + 1.1, 0, Z1 + 1.1); bord.rotation.y = -0.3; scene.add(bord);
  const bt = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.0), lam({ map: signTex([{ t: 'VANDAAG', size: 26 }, { t: 'SHOARMA', size: 30, color: '#ffffff' }, { t: 'BROODJE W 4', size: 22, color: '#ffd36b' }], '#202018', '#ff7a1a', 256, 256) })); bt.position.y = 0.7; bt.rotation.x = -0.15; bord.add(bt);
  solid(JS.doorX1 + 0.8, JS.doorX1 + 1.4, Z1 + 0.8, Z1 + 1.4);
  // roof (hidden while inside)
  box(W1 - W0 + 0.4, 0.3, Z1 - Z0 + 0.4, lam({ map: tex('roof_rust.jpg', 3, 3), color: 0x6a6a6a }), cx, H + 0.15, cz, jointRoof);
  box(W1 - W0 + 0.4, 0.6, 0.3, outer, cx, H + 0.6, Z1 + 0.1, jointFront);
  cyl(0.3, 0.3, 1.2, lam({ color: 0x9aa0a4 }), W1 - 1.2, H + 0.6, Z0 + 1.2, jointRoof);
  // ---- inside: counter + döner spit on the right, the card table on the left, two tables for diners by the window
  const steel = new THREE.MeshStandardMaterial({ color: 0xc8ccd0, roughness: 0.3, metalness: 0.8 });
  const CZc = -13.0;
  box(4.0, 1.05, 0.8, lam({ color: 0xc8402e }), W1 - 2.3, 0.53, CZc, joint); box(4.2, 0.08, 0.95, steel, W1 - 2.3, 1.09, CZc, joint);
  box(0.8, 1.05, 2.3, lam({ color: 0xc8402e }), W1 - 4.3, 0.53, CZc - 0.75, joint);
  solid(W1 - 4.7, W1, CZc - 0.45, CZc + 0.45); solid(W1 - 4.7, W1 - 3.9, Z0, CZc);
  // sneeze glass + salads
  box(3.0, 0.4, 0.04, new THREE.MeshStandardMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.35, roughness: 0.05 }), W1 - 2.4, 1.35, CZc + 0.35, joint, false);
  for (let i = 0; i < 6; i++) box(0.45, 0.06, 0.32, lam({ color: [0xd84a2a, 0x4f9a30, 0xf2e8c8, 0xe8b020, 0x7a2a5a, 0xf2f2ea][i] }), W1 - 3.75 + i * 0.5, 1.15, CZc, joint, false);
  // döner spit: a turning cone of meat in front of a glowing grill
  box(0.9, 1.6, 0.4, steel, W1 - 0.9, 1.9, Z0 + 0.5, joint); box(0.7, 1.3, 0.05, lam({ color: 0xff7a1a, emissive: 0xc84010 }), W1 - 0.9, 1.9, Z0 + 0.72, joint, false);
  doner = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 1.1, 14), lam({ color: 0x9a5a2a, map: canvasTex(64, 64, (g) => { g.fillStyle = '#9a5a2a'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 90; i++) { g.fillStyle = ['#c8783a', '#6a3a1a', '#e8a050'][i % 3]; g.fillRect(Math.random() * 64, Math.random() * 64, 6, 2); } }) }));
  doner.position.set(W1 - 0.9, 1.85, Z0 + 1.15); joint.add(doner); cyl(0.02, 0.02, 1.6, steel, W1 - 0.9, 1.85, Z0 + 1.15, joint);
  // menu board with neon
  const menu = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.2), new THREE.MeshBasicMaterial({ map: signTex([{ t: 'BROODJE SHOARMA  W 4', size: 26 }, { t: 'SCHOTEL KAASLAND  W 9', size: 26, color: '#ffffff' }, { t: 'KAPSALON EDDY  W 7', size: 26, color: '#ffd36b' }], '#1e120a', '#a9c46a', 512, 192) }));
  menu.position.set(W1 - 3.0, 3.2, Z0 + 0.17); joint.add(menu); neonRect(joint, W1 - 3.0, 3.2, 3.3, 1.3, Z0 + 0.2, 0xe8862c);
  // framed photo of young Schmatzel and Freddy Sr.
  const ph = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.6), lam({ map: canvasTex(128, 96, (g) => { g.fillStyle = '#d8c8a0'; g.fillRect(0, 0, 128, 96); g.fillStyle = '#8a6a4a'; g.fillRect(6, 6, 116, 84); g.fillStyle = '#f2d8b8'; for (const x of [40, 88]) { g.beginPath(); g.arc(x, 40, 13, 0, 7); g.fill(); g.fillRect(x - 15, 55, 30, 30); } g.fillStyle = '#1a1a1a'; g.font = '700 10px Arial'; g.fillText('EDDY & SCHMATZEL 1966', 6, 92); }) }));
  ph.position.set(W0 + 0.17, 2.4, cz); ph.rotation.y = Math.PI / 2; joint.add(ph);
  // card table (round, green felt) on the left
  const CT = { x: W0 + 2.25, z: -12.0 };
  cyl(1.05, 1.05, 0.06, lam({ color: 0x1f6a3a }), CT.x, 0.76, CT.z, joint, 28); cyl(1.1, 1.1, 0.05, lam({ color: 0x6a3a1a }), CT.x, 0.72, CT.z, joint, 28); cyl(0.08, 0.12, 0.72, mat.dark, CT.x, 0.36, CT.z, joint);
  for (let i = 0; i < 9; i++) { const c = box(0.12, 0.005, 0.17, lam({ color: 0xffffff }), CT.x + Math.cos(i) * 0.45, 0.8, CT.z + Math.sin(i * 1.7) * 0.4, joint, false); c.rotation.y = i; }
  for (let i = 0; i < 12; i++) cyl(0.05, 0.05, 0.03 + (i % 4) * 0.03, lam({ color: [0xc8102e, 0x1a1a1a, 0xffd23a][i % 3] }), CT.x + Math.cos(i * 0.52) * 0.7, 0.8 + (i % 4) * 0.015, CT.z + Math.sin(i * 0.52) * 0.7, joint, 10);
  solid(CT.x - 1.55, CT.x + 1.55, CT.z - 1.55, CT.z + 1.55);
  joint.userData.CT = CT;
  // diner tables by the window
  for (const [tx, tz] of [[W1 - 1.5, -8.1], [W1 - 1.5, -10.3], [W0 + 1.3, -7.9]]) { box(1.0, 0.05, 0.7, lam({ color: 0xf2efe6 }), tx, 0.76, tz, joint); cyl(0.05, 0.05, 0.74, mat.dark, tx, 0.37, tz, joint); solid(tx - 0.55, tx + 0.55, tz - 0.4, tz + 0.4); }
  // lights (only while you're inside): warm fluorescent tubes + a pink neon strip
  for (const x of [cx - 2.5, cx + 2.5]) { box(2.0, 0.08, 0.2, lam({ color: 0xffffff, emissive: 0xfff6d8 }), x, H - 0.3, cz, jointRoof, false); const l = new THREE.PointLight(0xfff0d8, 0, 12, 1.4); l.position.set(x, H - 0.6, cz); joint.add(l); jointLights.push([l, 2.6]); }
  const pl = new THREE.PointLight(0xe8862c, 0, 6, 1.6); pl.position.set(W1 - 3, 3, Z0 + 1); joint.add(pl); jointLights.push([pl, 1.2]);
}
const isInJoint = (p) => p.x > JS.x0 && p.x < JS.x1 && p.z > JS.z0 && p.z < JS.z1 - 0.1;
function openJointDoor() { jDoorTarget = 1; jDoorSolid.off = true; beep(1480, 0.1, 'sine', 0.03); setTimeout(() => beep(1180, 0.15, 'sine', 0.03), 110); }
// Schmatzel behind the counter
const schmatzel = makePerson({ chefHat: true, stache: true, head: { skin: 0xe0a882, hair: '#c8c4bc', brow: '#8a8478', hairLine: 70, sideLine: 112, backLine: 150, mouth: 'laugh', squint: true, iris: '#3a2a1a' }, front: '#3a6aa0a', shirt: 0x3a6aa0, pants: 0x3a3a3a, shoes: 0x1a1a1a, belly: 1, skin: 0xe0a882, scale: 0.95, rolled: true });
schmatzel.position.set(JS.x1 - 2.6, 0, -14.1); 
// chef's toque and moustache are part of his look (chefHat / stache)
// Nabil and the card players (Soprano types)
const CTp = joint.userData.CT;
const nabil = makePerson({ head: { skin: 0xc89070, hair: '#1a1410', brow: '#14100c', hairLine: 92, sideLine: 120, backLine: 150, mouth: 'laugh', iris: '#4a2e1a', beard: '#241c16', beard3d: '#241c16' }, feltHat: 0x3e4e36, cigarette: true, coat: true, under: 0x3a2a22, fleece: 0xefe2c4, front: '#7a4a2a', shirt: 0x7a4a2a, pants: 0x2a2a30, shoes: 0x111111, belly: 0.5, skin: 0xc89070 });
const SOPRANOS = [
  { head: { skin: 0xe8b890, hair: '#151515', brow: '#111', hairLine: 78, sideLine: 110, backLine: 140, mouth: 'smile', iris: '#3a2a1a' }, front: '#2a2a2e', shirt: 0x2a2a2e, belly: 1.2, chain: true },
  { head: { skin: 0xdca07a, hair: '#2a2a2a', brow: '#222', hairLine: 60, sideLine: 100, backLine: 150, mouth: 'laugh', iris: '#3a2a1a', glasses: true }, front: '#f2efe6', shirt: 0xf2efe6, belly: 1.4, chain: true },
  { head: { skin: 0xf0c4a2, hair: '#3a2a1a', brow: '#2a1a10', hairLine: 84, sideLine: 116, backLine: 150, mouth: 'smile', iris: '#4a6a8a' }, front: '#4a1a2as', shirt: 0x4a1a2a, belly: 0.8 },
  { head: { skin: 0xc8885e, hair: '#8a8a8a', brow: '#6a6a6a', hairLine: 74, sideLine: 112, backLine: 150, mouth: 'smile', iris: '#2a2a2a', squint: true }, front: '#1a2a4a', shirt: 0x1a2a4a, belly: 1.1, chain: true },
];
const cardPlayers = [nabil, ...SOPRANOS.map((o) => makePerson({ ...o, pants: 0x1a1a1e, shoes: 0x111111, skin: o.head.skin, scale: 1.02 }))];
cardPlayers.forEach((p, i) => {
  const a = -Math.PI / 2 + i * (Math.PI * 2 / 5);
  p.position.set(CTp.x + Math.cos(a) * 1.45, 0, CTp.z + Math.sin(a) * 1.45);
  p.rotation.y = Math.atan2(CTp.x - p.position.x, CTp.z - p.position.z);
  sit(p); const u = p.userData; u.arms.forEach((ar) => { ar.rotation.x = -1.1; }); u.cardPhase = i * 1.3;
  // chair
  const ch = new THREE.Group(); ch.position.copy(p.position); ch.rotation.y = p.rotation.y; joint.add(ch);
  box(0.45, 0.06, 0.45, lam({ color: 0x6a3a1a }), 0, 0.45, -0.05, ch); box(0.45, 0.5, 0.06, lam({ color: 0x6a3a1a }), 0, 0.72, -0.28, ch);
});
// diners eating shoarma
const diners = [];
[[JS.x1 - 1.5, -8.75, 0], [JS.x1 - 1.5, -9.65, Math.PI], [JS.x1 - 1.5, -10.95, 0], [JS.x0 + 1.3, -8.55, 0]].forEach(([x, z, r], i) => {
  const p = passerBy(400 + i); p.position.set(x, 0, z); p.rotation.y = r; sit(p);
  const pita = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.16, 4, 8), lam({ color: 0xe8c890 })); pita.rotation.z = Math.PI / 2; pita.position.set(0, -0.68, 0.06); p.userData.arms[1].add(pita);
  p.userData.eatPh = i * 2; diners.push(p);
});
// quest marker: floating yellow prism over Nabil
const prism = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), new THREE.MeshBasicMaterial({ color: 0xffe14a }));
prism.scale.set(0.8, 1.4, 0.8); scene.add(prism);
const prismGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), new THREE.MeshBasicMaterial({ map: canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,230,80,.9)'); r.addColorStop(1, 'rgba(255,230,80,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
scene.add(prismGlow);
let nabilStory = null; // js/nabil.js: the loan, the "I have your money NOW" calls, the excuses, the payout
const nabilHasAsk = () => (nabilStory ? nabilStory.hasAsk() : !state.loan.out);
function talkSchmatzel() {
  if (state.step === 'batch' && state.firstSale && state.firstSale.mixed && !state.firstSale.sold) { firstSaleSchmatzel(); return; }
  if (!state.metSchmatzel) {
    state.metSchmatzel = true;
    dialogue([
      ['Schmatzel', 'Eddy? Little Eddy?! Look at you! Last time you were here you could not see over the counter!'],
      ['Schmatzel', 'Your father and I, we grew up two streets from here. He sold me my first kilo of spice in 1971. On credit! Nobody gives credit anymore.'],
      ['Eddy Jr.', 'He says hi. From Costa del Kaas.'],
      ['Schmatzel', 'Of course he does. Sit, sit! A broodje shoarma, on the house. With Eddy & Zn spice, like the old days. Nobody else in this street gets it.'],
    ], () => { toast('BROODJE SHOARMA', 'On the house. Lekker.', 2.4); beep(660, 0.08, 'triangle'); setTimeout(() => beep(880, 0.12, 'triangle'), 90); });
  } else {
    const L = ['Another shoarma? You are too skinny, jongen. Here.', 'The Lampas sent a man last week. Wanted me to buy their spice. I gave him a kapsalon to go and showed him the door.', 'Nabil? He has been sitting at that table since 1983. Somehow he never loses.', 'When you find De Gouden Mix, you come here first. Promise me.'];
    dialogue([['Schmatzel', L[Math.floor(Math.random() * L.length)]]], () => toast('BROODJE SHOARMA', 'On the house.', 1.6));
  }
}
function talkNabil() { if (nabilStory) nabilStory.talk(); }
addInteract({ obj: jDoor, pos: () => new THREE.Vector3((JS.doorX0 + JS.doorX1) / 2, 0, JS.z1 + 0.4), r: 1.6, enabled: () => jDoorTarget === 0, label: () => 'Open the door · Shoarma Schmatzel', act: openJointDoor });
addInteract({ obj: schmatzel, pos: () => schmatzel.position, r: 2.6, enabled: () => isInJoint(player.position), label: () => (state.step === 'batch' && state.firstSale && state.firstSale.mixed && !state.firstSale.sold ? 'Sell the Kip Shoarma to Schmatzel' : 'Talk to Schmatzel'), act: talkSchmatzel });
addInteract({ obj: nabil, pos: () => nabil.position, r: 1.9, enabled: () => isInJoint(player.position), label: () => nabilHasAsk() ? 'Talk to Nabil  (!)' : 'Talk to Nabil', act: talkNabil });
cardPlayers.slice(1).forEach((p, i) => addInteract({ obj: p, pos: () => p.position, r: 1.7, enabled: () => isInJoint(player.position), label: () => 'Talk', act: () => dialogue([['Card player', ['Fuhgeddaboudit.', 'You in or you out? We play for real Wilders here.', 'Nabil, it\'s your deal. AGAIN.', 'Hey. Respect the table.'][i]]]) }));
function updateJoint(dt) {
  if (jDoorTarget === 0 && isInJoint(player.position)) openJointDoor(); // same as the pawnshop: never shut in
  jDoorOpen += (jDoorTarget - jDoorOpen) * Math.min(1, dt * 3); jDoor.rotation.y = jDoorOpen * 1.7;
  const inJ = isInJoint(player.position);
  roofShade(ROOFED.joint || (ROOFED.joint = { g: joint, B: JS, skip: [jointRoof, jointFront] }), !inJ);
  jointRoof.visible = !inJ; jointFront.visible = !inJ;
  for (const [l, k] of jointLights) l.intensity += ((inJ ? k : 0) - l.intensity) * Math.min(1, dt * 4);
  doner.rotation.y += dt * 0.8;
  const t = performance.now() * 0.001;
  cardPlayers.forEach((p) => { const u = p.userData; u.cardPhase += dt; u.arms[0].rotation.x = -1.1 + Math.sin(u.cardPhase * 1.7) * 0.15; u.arms[1].rotation.x = -1.0 + (Math.sin(u.cardPhase * 0.6) > 0.85 ? -0.5 : 0); u.head.rotation.y = Math.sin(u.cardPhase * 0.4) * 0.3; });
  diners.forEach((p) => { const u = p.userData; u.eatPh += dt; const k = (Math.sin(u.eatPh * 1.2) + 1) / 2; u.arms[1].rotation.x = -0.6 - k * 1.5; u.arms[0].rotation.x = -0.5; });
  { const toP = Math.atan2(player.position.x - schmatzel.position.x, player.position.z - schmatzel.position.z); schmatzel.rotation.y += Math.atan2(Math.sin(toP - schmatzel.rotation.y), Math.cos(toP - schmatzel.rotation.y)) * Math.min(1, dt * 3); animate(schmatzel, 0, dt); }
  const show = nabilHasAsk();
  prism.visible = prismGlow.visible = show;
  if (show) { prism.position.set(nabil.position.x, 2.7 + Math.sin(t * 2.5) * 0.08, nabil.position.z); prism.rotation.y += dt * 2; prismGlow.position.copy(prism.position); prismGlow.lookAt(camera.position); }
  return inJ;
}

// ================================================================== MABOOTA (melee): a three-hit combo
// Forehand, backhand, overhead slam. A press during the second half of a swing is remembered and the next hit follows on;
// a press shortly after a swing ends carries the chain on, a pause starts it again. The pose comes from js/ps2c.js (sw0..sw2).
const maboota = mabootaMesh(); // js/weapons.js
maboota.position.set(0, -0.68, 0.06); maboota.rotation.x = -1.2; maboota.visible = false;
player.userData.arms[0].add(maboota);
const SW = [{ t: 0.3, hit: 0.44 }, { t: 0.3, hit: 0.44 }, { t: 0.46, hit: 0.54 }]; // seconds per swing, the moment it lands (share of the swing)
let swingT = 0, swingHit = false, swingStep = 0, swingDur = 0.3, swingQ = false, chainT = 0;
const swingPose = { step: 0, k: 0 };
function equip(on) { state.armed = on; maboota.visible = on; $('weapon').style.display = state.kit.includes('maboota') ? 'block' : 'none'; $('weapon').className = 'hud' + (on ? ' on' : ''); if (on) beep(300, 0.06, 'square', 0.03); }
function swing() {
  if (!state.armed && document.body.classList.contains('touch') && state.kit.includes('maboota') && !(mission && mission.active) && !state.inPC && !state.inDialogue) equip(true); // touch has no holster key: SLAAN draws it (js/maboota.js tucks it away again)
  if (!state.armed || knock.t > 0) return;
  if (swingT > 0) { if (1 - swingT / swingDur > 0.3) swingQ = true; return; } // mid-swing: the next hit is queued
  startSwing(chainT > 0);
}
function startSwing(chain) {
  swingStep = chain ? (swingStep + 1) % 3 : 0; swingDur = SW[swingStep].t; swingT = swingDur; swingHit = false; swingQ = false; chainT = 0;
  try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { /* no audio */ }
  swish(actx, swingStep);
  if (mission && mission.active) mission.meleeAim(swingStep); // turn to the nearest Lampas in reach and step in
}
function personBubble(p, text, col, name = '') { if (!p.userData.bubble) { p.userData.bubble = bubble(); p.add(p.userData.bubble); const u_ = p.userData, top = u_.ps2 ? u_.body.scale.y * 2.05 + 0.25 : (new THREE.Box3().setFromObject(p).max.y - p.getWorldPosition(new THREE.Vector3()).y) / (p.scale.y || 1) + 0.35; p.userData.bubble.position.set(0, isFinite(top) ? Math.min(2.6, Math.max(0.8, top)) : 2.5, 0); } say(p.userData.bubble, text, col, 2.2, name); }
const OUCH = ['AU!', 'Hé! Doe normaal!', 'AAAH!', 'Waarom?!', 'Ik bel de politie!', 'Mijn bril!'];
function knockDown(p, dirX, dirZ, line, speed = 0) {
  if (ramming && p.userData.ps2 && ramming.fling(p, dirX, dirZ, speed, speed ? { mass: 0.8 } : { club: true, power: 4.5, line })) return; // a ragdoll fall (js/ramming.js): flung by a vehicle, or floored by the Maboota
  const u = p.userData; u.down = 3.2; u.downDir = Math.atan2(dirX, dirZ);
  personBubble(p, line || OUCH[Math.floor(Math.random() * OUCH.length)], '#ff7a1a');
  beep(90, 0.18, 'square', 0.06); setTimeout(() => beep(60, 0.2, 'sawtooth', 0.05), 50);
}
// one person on the street gets hit (Maboota, bat or a bullet): they fall, get up complaining and run off
function streetTargets() { return [...walkers.filter((w) => !w.userData.walk.police && !w.userData.walk.flee), ...officers.map((o) => o.p), ...(scanauto ? scanauto.people() : [])].filter((p) => p.visible && !(p.userData.down > 0)); }
function streetSettled() { if (state.armed) equip(false); if (ramming) ramming.callOff(); toastDrop(/^(POLITIE|SOMEONE CALLED)/); law.settle(); } // fined or arrested on the street: one incident, one punishment (js/maboota.js)
function hitStreetPerson(p, f, speed = 0, fault = true) { // speed: run over (m/s), 0: the Maboota; fault: false when they walked or rode into Eddy (a knock, no police)
  if (!fault) { knockDown(p, f.x, f.z, ['Kijk uit!', 'Au! Ik keek niet...', 'Sorry! Sorry!', 'Mijn fout, mijn fout!'][Math.floor(Math.random() * 4)], speed); return; }
  let told = false; // the buurt already heard it as a Maboota report: that costs the name once
  const off = officers.find((o) => o.p === p);
  if (off) { if (freddy) freddy.hit('inspector'); knockDown(p, f.x, f.z, ['Mijn bonnenboekje!', 'Au! Ik schrijf je op!', 'Dit is geen geldig vervoersbewijs!'][Math.floor(Math.random() * 3)], speed); hitOfficer(off); if (law && !speed) told = law.onHit(false); }
  else { knockDown(p, f.x, f.z, null, speed); if (freddy) freddy.hit('civilian'); if (law && !speed) told = law.onHit(true); }
  if (brep && !told && !(mission && mission.active)) brep.add('kade', -3, 'hit someone on the street');
  // an agent te voet who sees it gives chase (and calls it in); a run-over gets called in by somebody anyway
  const copSaw = !!(ramming && ramming.seen('hit', p.position.x, p.position.z));
  if (speed && !copSaw && politie) politie.witness('hit', p.position.x, p.position.z);
}
function doHit(step = 0) {
  const f = new THREE.Vector3(Math.sin(player.rotation.y), 0, Math.cos(player.rotation.y));
  if (mission && mission.active) { mission.melee(f, step); return; }
  const targets = [...walkers.filter((w) => !w.userData.walk.police && !w.userData.walk.flee), ...officers.map((o) => o.p)];
  let any = false;
  for (const p of targets) {
    if (p.userData.down > 0 || !p.visible) continue;
    const d = p.position.clone().sub(player.position); d.y = 0; const L = d.length();
    if (L < (step === 2 ? 1.9 : 1.6) && d.normalize().dot(f) > (step === 2 ? 0.1 : 0.25)) { any = true; hitStreetPerson(p, f); }
  }
  if (activists && activists.melee(f)) any = true; // the protesters' picket scatters (js/activists.js)
  if (blokaas && blokaas.melee(f)) any = true; // the Blokaas run for their bikes (js/blokaas.js)
  if (scanauto && scanauto.melee(f, step)) any = true; // the scan car and BOA Wesley (js/scanauto.js)
  if (any) { camPos.y += step === 2 ? 0.4 : 0.25; thwack(actx, step === 2 ? 2 : 1); ffocus.street(4); } // screen thump; the HUD steps back for a moment
}
function updateMelee(dt) {
  if (swingT > 0) {
    swingT -= dt; const k = Math.min(1, 1 - swingT / swingDur);
    swingPose.step = swingStep; swingPose.k = k; player.userData.swing = state.armed ? swingPose : null;
    if (k >= SW[swingStep].hit && !swingHit) { swingHit = true; doHit(swingStep); }
    if (swingT <= 0) { if (swingQ && state.armed && knock.t <= 0) startSwing(true); else { chainT = 0.42; player.userData.swing = null; } }
  } else { player.userData.swing = null; if (chainT > 0) chainT -= dt;
    if (state.armed) { const a = player.userData.arms[0]; a.rotation.x = Math.min(a.rotation.x, -0.25); } }
  // people who got knocked over lie down, then get back up
  for (const p of [...walkers, ...officers.map((o) => o.p)]) {
    const u = p.userData; if (!(u.down > 0) || u.ram) continue; // (a ragdoll: js/ramming.js gets him up)
    u.down -= dt; const lying = u.down > 0.6 ? 1 : Math.max(0, u.down / 0.6);
    u.body.rotation.x = -1.5 * lying; u.body.position.y = 0.12 * lying;
    if (u.down <= 0) {
      u.body.rotation.x = 0; u.body.position.y = 0;
      if (u.walk) { u.walk.flee = true; u.walk.dir = Math.sign(p.position.x - player.position.x) || 1; personBubble(p, ['Ik bel de politie!', 'Gek! Gestoorde gek!', 'Mijn moeder hoort hiervan!', 'Dit pik ik niet!', 'Ik ga naar De Telegraaf!'][Math.floor(Math.random() * 5)], '#e8a33d'); }
    }
  }
}

// ================================================================== TICKET INSPECTORS (rare, drop a few Wilders)
const officers = [];
let officerT = 35;
const TICKET_Z = RC - 5.55; // on the pavement, right behind the parked cars
function spawnOfficer() {
  const from = Math.random() < 0.5 ? -1 : 1;
  const p = makePerson({ head: { skin: SKINS[Math.floor(Math.random() * SKINS.length)], hair: '#2a2a2a', brow: '#222', hairLine: 88, sideLine: 116, backLine: 150, mouth: 'smile', iris: '#3a3a3a' }, capColor: 0x6a1a2a, front: '#4a2a4ac', shirt: 0x4a2a4a, pants: 0x2a2a30, shoes: 0x111111, belly: 0.6, skin: 0xe0b090 });
  p.position.set(player.position.x + from * 22, 0, LANES.N[0]);
  const pad = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.03), lam({ color: 0xffd23a })); pad.position.set(0, -0.62, 0.08); p.userData.arms[1].add(pad);
  const o = { p, state: 'walk', said: false, v: 1.3, car: null, t: 0, done: new Set() };
  officers.push(o); return o;
}
function nextCar(o) {
  let best = null, bd = 1e9;
  for (const cx of parkedN) { if (o.done.has(cx)) continue; const d = Math.abs(cx - o.p.position.x) + Math.abs(cx - player.position.x) * 0.3; if (d < bd) { bd = d; best = cx; } }
  o.car = best; o.state = best === null ? 'leave' : 'walk';
}
function hitOfficer(o) {
  if (o.state === 'flee') return;
  const n = 10 + Math.floor(Math.random() * 26);
  addMoney(n); toast('+W ' + n, 'The ticket inspector\'s petty cash.', 2); coins(o.p.position);
  o.state = 'flee';
}
const coinMat = new THREE.MeshStandardMaterial({ color: 0xffd23a, metalness: 0.9, roughness: 0.25, emissive: 0x402a00 });
const flying = [];
function coins(at) { for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.02, 12), coinMat); c.position.set(at.x, 1.0, at.z); c.userData = { vx: (Math.random() - 0.5) * 3, vy: 4 + Math.random() * 2, vz: (Math.random() - 0.5) * 3, life: 1.3 }; scene.add(c); flying.push(c); } }
function updateOfficers(dt) {
  officerT -= dt;
  if (officerT < 0 && officers.length === 0 && state.step !== 'title') { spawnOfficer(); officerT = 60 + Math.random() * 60; }
  for (let i = officers.length - 1; i >= 0; i--) {
    const o = officers[i], p = o.p, u = p.userData;
    if (u.down > 0) continue;
    if (o.state === 'walk' && o.car === null) nextCar(o);
    if (o.state === 'walk') { // along the pavement to the spot behind the car, then step up to the kerb
      const tx = o.car + (Math.abs(o.car - p.position.x) > 0.4 ? 0 : 0), tz = Math.abs(o.car - p.position.x) > 0.3 ? LANES.N[0] : TICKET_Z;
      const d = new THREE.Vector3(tx - p.position.x, 0, tz - p.position.z), L = d.length();
      if (L < 0.08) { o.state = 'ticket'; o.t = 7 + Math.random() * 5; }
      else { d.normalize(); p.position.addScaledVector(d, Math.min(L, o.v * dt)); p.rotation.y = Math.atan2(d.x, d.z); animate(p, o.v, dt); }
    } else if (o.state === 'ticket') { // back to the pavement, facing the car, scribbling
      p.rotation.y += Math.atan2(Math.sin(0 - p.rotation.y), Math.cos(0 - p.rotation.y)) * Math.min(1, dt * 6);
      animate(p, 0, dt); const u2 = p.userData; u2.arms[1].rotation.x = -1.2 + Math.sin(performance.now() * 0.02) * 0.08; u2.arms[0].rotation.x = -0.9;
      if (!o.said && player.position.distanceTo(p.position) < 6) { o.said = true; personBubble(p, ['Foutparkeerder!', 'Bon. En nog een bon.', 'Vervoersbewijs? Nee? Ook een bon.'][Math.floor(Math.random() * 3)], '#ffd23a'); }
      o.t -= dt; if (o.t < 0) { o.done.add(o.car); o.said = false; nextCar(o); }
    } else { // flee or leave: run away from the player
      const d = p.position.x > player.position.x ? 1 : -1, sp = o.state === 'flee' ? 4.5 : 1.3;
      p.position.x += d * sp * dt; p.position.z += (LANES.N[1] - p.position.z) * Math.min(1, dt * 2); p.rotation.y = d > 0 ? Math.PI / 2 : -Math.PI / 2; animate(p, sp, dt);
    }
    if (Math.abs(p.position.x - player.position.x) > 40) { scene.remove(p); officers.splice(i, 1); }
    const bu = u.bubble && u.bubble.userData; if (bu && bu.life > 0) { bu.life -= dt; if (bu.life <= 0) u.bubble.visible = false; }
  }
  for (let i = flying.length - 1; i >= 0; i--) { const c = flying[i], d = c.userData; d.life -= dt; d.vy -= 14 * dt; c.position.x += d.vx * dt; c.position.y = Math.max(0.03, c.position.y + d.vy * dt); c.position.z += d.vz * dt; c.rotation.x += dt * 10; if (d.life <= 0) { scene.remove(c); flying.splice(i, 1); } }
}

// ================================================================== SPICE WAR at the warehouse (economy.js sets econ siege at Lampas heat 100)
// Prepare (barricade one entrance, set one oil drum as a trap), then hold three waves in the 'warehouse' mission.
let siegeAsked = -1;
function updateSiege() {
  const sg = econ.siegeDue(); if (!sg || state.step !== 'free' || state.inPC || state.inDialogue || mission.active || tripOn() || siegeAsked === sg.day) return;
  siegeAsked = sg.day; tips.show('siege');
  const FN = { lampas: 'Lampas', noshgey: 'Noshgey Kariot', abdavissies: 'Abdavissies' }, fname = FN[sg.faction] || 'Lampas';
  const warn = sg.faction === 'noshgey' ? ['Shooki', `"Cousin! There are like forty hipsters on cargo bikes outside the warehouse. The ${fname}. They brought a drone."`] : sg.faction === 'abdavissies' ? ['De Fluisteraar', `(whispers) "Vans with no plates. The ${fname} are outside your warehouse. They brought crowbars."`] : ['Kevin', '"Bro. Bro! The Lampas are outside your warehouse. Like, all of them. You fight, or you let them take the spice?"'];
  choice(warn[0], warn[1], ['Defend the warehouse', 'Let them take it'], (i) => {
    if (i === 1) { const m = econ.siegeResult(false); toast(`THE ${fname.toUpperCase()} RAIDED THE WAREHOUSE`, m, 5); writeSave(); return; }
    setTimeout(() => choice('Eddy Jr.', 'Thirty seconds. Barricade one way in with crates?', ['The front shutter', 'The loading bay', 'The side door'], (b) => {
      const bar = ['front', 'bay', 'side'][b];
      setTimeout(() => choice('Eddy Jr.', 'And one red oil drum by a door, to shoot when they come through?', ['By the front shutter', 'By the loading bay', 'By the side door'], (t) => {
        const names = (state.crew || []).map((c) => c && c.name).filter(Boolean);
        mission.enter('warehouse', { defend: { faction: fname, looks: sg.faction, barricade: bar, trap: ['front', 'bay', 'side'][t], naknik: state.naknik || 0, rank: econ.rank().i, names, onEnd: siegeOver } });
      }, null), 60);
    }, null), 60);
  }, null); // no Escape out of a siege: fight or let them in
}
// Tegenzet (js/tegenzet.js): the move made on the day roll is told once Eddy is free: the caller's line, then the toast
function updateTegenzet() {
  const t = tegenzet && tegenzet.untold(); if (!t || state.step !== 'free' || state.inPC || state.inDialogue || mission.active || tripOn() || econ.siegeDue() || (verhaal && verhaal.isOpen())) return;
  tegenzet.told(); choice(t.who, t.line, ['Show me (Dagrapport)', 'Later'], (i) => { toast(t.big, t.small, 6); if (i === 0) openPC('rapport'); });
}
// De Kroon (js/kroon.js): the challenger's offer and the final count wait for a quiet moment on the street
const streetQuiet = (soft) => !(state.step !== 'free' || state.inPC || state.inDialogue || choiceOpen || mission.active || tripOn() || isPaused() || (fiets && fiets.current) || (ochtend && (ochtend.pending || ochtend.isOpen())) || !calmOK(soft ? 'tip' : 'meet') || (top10 && (top10.isOpen() || top10.pending)) || econ.siegeDue() || (verhaal && (verhaal.isOpen() || verhaal.ending())) || (phone && phone.isOpen) || (hub && hub.isOpen()));
function updateKroon() {
  if (kamer) { kamer.update(); if (kamer.isOpen()) return; if (kamer.due() && streetQuiet(true)) { kamer.show(); return; } } // the morning of the vote
  if (!kroon) return; hangClock(); if (kraak && kraak.due() && !kroon.due() && !(kroonDam && kroonDam.active()) && streetQuiet()) { kraak.tell(); return; } // De Grote Kraak: Kevin on the street, once
  if (kraak && kraak.paDue() && player.position.x > WH.x0 && player.position.x < WH.x1 && player.position.z > WH.z0 && player.position.z < WH.z1 && streetQuiet()) { kraak.paScene(!!(freddy && freddy.back())); return; } // De Grote Kraak, the museum: Pa sees the painting
  kroon.update(); const w = kroon.due(); if (!w || kroon.isOpen()) return;
  if (!streetQuiet(w === 'end')) return;
  if (w === 'end' && kroonDam && !kroonDam.active() && !kroon.ensure().end.dam) { const E = kroon.ensure().end; kroonDam.play(E, () => { E.dam = 1; if (kroonStraat) kroonStraat.recrown(); kroon.show(); }); return; } // first the notary on the Dam, then the card
  if (kroonDam && kroonDam.active()) return;
  kroon.show();
}
function siegeOver(res) {
  const m = econ.siegeResult(res.win); if (res.win && econ.addRep) econ.addRep(200);
  let lost = 0; for (let k = 0; k < res.lost && state.naknik > 0; k++) { state.naknik--; const n = naknikim.pop(); if (n) { n.visible = false; scene.remove(n); } lost++; }
  state.income = (state.naknik || 0) * NAKNIK_INCOME;
  toast(res.win ? 'THE WAREHOUSE HELD' : 'THE WAREHOUSE FELL', `${m}${lost ? ` They dragged off ${lost} Naknik(im). Hire new ones at the Uitzendbureau.` : ''}`, 6);
  econ.advance('defending the warehouse'); writeSave();
}

// ================================================================== TAX INSPECTOR Van der Belasting (Garage Mo / js/garage.js rolls when he comes)
// He walks up to Eddy in the street when Eddy carries a lot of cash: pay a fine, try a bribe, or offer a free garlic sauce.
let inspector = null;
// A walk-up visitor speaks only once Eddy has been free for half a second: the 60 ms gaps between the siege call's choices and the
// fade into a raid were enough for the inspector to open his choice over the siege's GET READY (playtest 2026-12-11 R1).
const calmFor = (o, dt) => (o.calm = state.inDialogue || state.inPC || transit.busy || mission.active ? 0 : (o.calm || 0) + dt) > 0.5;
// A raid takes Eddy away from whoever was still walking up or off: they go. The inspector stays due and comes back after (R1).
function dropVisitors() {
  if (inspector && (!inspector.talked || inspector.left)) { scene.remove(inspector.p); inspector = null; }
  if (razim && (!razim.talked || razim.left)) { scene.remove(razim.p); razim = null; }
}
function updateInspector(dt) {
  if (!inspector) {
    if (!calmOK('meet') || !garage.inspectorDue() || state.step !== 'free' || state.inPC || state.inDialogue || mission.active || transit.busy) return;
    const from = Math.random() < 0.5 ? -1 : 1;
    const p = makePS2Person(lookFromPerson({ head: { skin: 0xf0c4a4, hair: '#8a7a62', brow: '#6a5a48', hairLine: 70, sideLine: 110, backLine: 140, mouth: 'flat', iris: '#4a5a6a' }, suit: true, suitShirt: 0xf2f2ee, shirt: 0x2e3036, pants: 0x2e3036, shoes: 0x111111, belly: 0.2, skin: 0xf0c4a4 }, HEADS), { scene }); // grey suit, white shirt, lanyard (assets/face_belasting.jpg)
    const brief = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 0.1), lam({ color: 0x4a2a14 })); brief.position.set(0, -0.62, 0.05); p.userData.arms[1].add(brief);
    p.position.set(player.position.x + from * 16, 0, LANES.N[0]); scene.add(p);
    inspector = { p, t: 0, talked: false };
    personBubble(p, 'Meneer Eddy? Belastingdienst.', '#ffd23a');
    return;
  }
  const p = inspector.p, d = new THREE.Vector3(player.position.x - p.position.x, 0, player.position.z - p.position.z), L = d.length();
  inspector.t += dt;
  if (inspector.left) { p.position.x += inspector.left * 2.2 * dt; animate(p, 2.2, dt); if (Math.abs(p.position.x - player.position.x) > 40) { scene.remove(p); inspector = null; } return; }
  if (L > 1.6) { d.normalize(); p.position.addScaledVector(d, Math.min(L - 1.5, 2.0 * dt)); p.rotation.y = Math.atan2(d.x, d.z); animate(p, 2.0, dt); }
  else if (!inspector.talked && calmFor(inspector, dt)) {
    inspector.talked = true; animate(p, 0, dt);
    const fine = garage.inspectorFine();
    tips.show('inspector');
    choice('Van der Belasting', `Van der Belasting, Kaasland tax office. That is a lot of cash for a man who "sells old shoarma junk". I count a fine of <b>W ${fine.toLocaleString('nl-NL')}</b>${garage.has('luik') ? ' <small>(he doesn\'t find the hidden compartment in the Oofmobiel)</small>' : ''}.`, [`Pay W ${fine.toLocaleString('nl-NL')}`, 'Slip him W 5.000', 'Offer a free garlic sauce'], (i) => {
      const line = garage.settleInspector(['pay', 'bribe', 'saus'][i]);
      dialogue([['Van der Belasting', line]], () => { inspector.left = p.position.x > player.position.x ? 1 : -1; });
    }, null); // you don't walk away from the tax office
  }
}

// ================================================================== THE MABOOTA IN PUBLIC (js/maboota.js)
// Out on the street people notice a drawn truncheon and call it in; Wijkagent Bakker comes by the next morning.
const law = createMabootaLaw({ fine: (n) => scaleFine(n, rankNow()), callMult: () => brep.callMult(), pardon: () => brep.pardon(), onReport: (how, open = 0) => { if (politie && how !== 'search' && open >= 3) politie.witness('maboota', player.position.x, player.position.z); return brep.add('kade', how === 'search' ? -6 : how === 'hit' ? -5 : -3, how === 'search' ? 'a huiszoeking at your warehouse' : how === 'hit' ? 'hit someone with the Maboota' : 'waving the Maboota around'); }, state, walkers, player, personBubble, toast, beep, econ, tips, dialogue, choice, addMoney: mny('overig', 'boete'), equip, scene, animate,
  isPublic: () => !(activists && activists.heat()) && state.step !== 'title' && !(mission && mission.active) && !tripOn() && !(woning && woning.inside()) && !(winkels && winkels.inside()) && !(binnen && binnen.inside()) && !isInside(player.position) && !isInShop(player.position) && !(venues && venues.inside()) && !(henk && henk.inside()) && !(pahuis && pahuis.inside()) && !(kaaskorf && kaaskorf.inside()) && !(kaassan && kaassan.inside()),
  atHome: () => !!(woning && woning.inside()),
  busy: () => choiceOpen || !!inspector || !!(mission && mission.active) || tripOn() || !!(phone && phone.isOpen) || isPaused(),
  touch: () => document.body.classList.contains('touch'), swinging: () => swingT > 0,
  makeCop: () => passerBy(900 + Math.floor(Math.random() * 99), { police: true }),
  laneZ: () => LANES.N[0], onPlan: () => updateObjective(), save: () => writeSave() });

// ================================================================== RAZIM drops by unannounced (js/phone.js has his texts and calls)
// Some market days Eddy's annoying friend (Neon Vice's Money Man) just turns up, at the warehouse, at home, wherever Eddy is: "EDDY! Surprise!"
// Buy him a broodje, let him tag along (he follows Eddy around asking questions, then leaves and texts), or claim
// you're not in Nederland while he's standing right in front of you. Good-natured: he just wants shoarma with Eddy.
let razim = null;
const rnd = (a) => a[Math.floor(Math.random() * a.length)];
const RAZIM_LOOK = { knit: 'crew', head: { skin: 0xd6a888, hair: '#1e1814', brow: '#1a1410', bald: true, hairLine: 64, sideLine: 112, backLine: 140, mouth: 'smile', glasses: true, iris: '#3a2a1e' }, shirt: 0x1c1c22, pants: 0x2c3446, shoes: 0x1a1a1a, belly: 0.05, skin: 0xd6a888 };
// Razim is Neon Vice's Money Man (same person), but in his own black sweater (Tristan's call): slim, glasses, bald (only a scatter of hair, so head.bald). Portrait: assets/face_razim.jpg.
// He talks like him too: fast, transactional, always pricing something. And shoarma.
const RAZ_ASK = ['That machine? W 400. I\'d give you 350. Today only.', 'Everybody has a price, Eddy. Your Naknikim? Priceless. Also W 9 an hour.', 'You know what this place needs? A receipt printer.', 'What does this machine do?', 'Is that a Naknik? Hi Naknik!', 'Eddy. Shoarma after this?', 'Can I press this button?', 'Your dad still has that moustache?', 'I could work here. I\'d be good.', 'Ok but after this, shoarma.', 'Eddy, look, I can do a cartwheel. ...No I can\'t.', 'Wat doet deze machine? ...I practise Dutch. How was it?', 'Ik werk hier ook, ja? Joke. Unless?', 'Hoeveel kost? That one I know. Hoeveel kost everything?'];
function razimVisit() {
  if (razim || state.step !== 'free' || state.inPC || state.inDialogue || mission.active) return false;
  const from = Math.random() < 0.5 ? -1 : 1;
  const p = makePS2Person(lookFromPerson(RAZIM_LOOK, HEADS), { scene });
  const z = Math.abs(player.position.z - LANES.N[0]) < 10 ? player.position.z : LANES.N[0];
  p.position.set(player.position.x + from * 14, 0, z); scene.add(p);
  razim = { p, day: econ.ensure().day, t: 0, talked: false, follow: 0, ask: 4 };
  personBubble(p, rnd(['EDDY! Surprise!', 'Eddyyy! I was in the neighbourhood! Pricing things!', 'Eddy! Don\'t pretend you didn\'t see me!']), '#b4cc7a');
  return true;
}
// passers-by, the police, the inspector and Razim: none of them through the walls. Whoever ends up at the door while Eddy is
// inside has come for him, and rings.
const guardV = new THREE.Vector3();
function doorGuard(dt) {
  if (deurbel.cd > 0) deurbel.cd -= dt; if (deurbel.t > 0) deurbel.t -= dt;
  if (mission.active || tripOn()) return;
  const one = (o, who) => { const q = o && (o.isObject3D ? o : o.p || o.g || o.obj); if (!q || !q.visible || !q.position) return; guardV.copy(q.position); if (keepOut(guardV, who, true)) { q.position.x = guardV.x; q.position.z = guardV.z; } };
  for (const w of walkers) one(w, 'Somebody from the street');
  for (const o of officers) one(o, 'The police');
  one(inspector, 'The parking inspector'); one(razim, 'Razim');
}
addInteract({ pos: () => new THREE.Vector3((WH.doorX0 + WH.doorX1) / 2, 0, WH.z1 - 0.9), r: 1.6, enabled: () => deurbel.t > 0 && isInside(player.position) && !state.inDialogue && !(spoed && spoed.atDoor()), // (not while a van is backed up to the door: js/spoed.js)
  label: () => `Open the door · ${deurbel.who}`, act: () => { deurbel.t = 0; beep(330, 0.08, 'square', 0.04); transit.go(() => { player.position.set((WH.doorX0 + WH.doorX1) / 2, 0, WH.z1 + 1.9); player.rotation.y = 0; if (window.__sme.snapCam) window.__sme.snapCam(); }); } }); // a quick fade to the front door, not a jump cut
const RAZ_DOOR = 22; // seconds at the door: about three rings
function updateRazim(dt) {
  if (!razim) {
    const e = econ.ensure();
    if (state.step !== 'free' || !npcs.met('shooki') || (state.tut && !state.tut.done)) return;
    if (e.razimVisitRoll !== e.day) { e.razimVisitRoll = e.day; e.razimVisitIn = !garage.inspectorDue() && Math.random() < 0.3 ? 30 + Math.random() * 120 : -1; }
    if (!(e.razimVisitIn > 0) || !calmOK('meet') || state.inPC || state.inDialogue || mission.active || garage.inspectorDue()) return;
    if ((e.razimVisitIn -= dt) <= 0 && !razimVisit()) e.razimVisitIn = 5;
    return;
  }
  const p = razim.p, d = new THREE.Vector3(player.position.x - p.position.x, 0, player.position.z - p.position.z), L = d.length();
  razim.t += dt;
  if (razim.left) { p.position.x += razim.left * 2.6 * dt; p.rotation.y = razim.left * Math.PI / 2; animate(p, 2.6, dt); if (Math.abs(p.position.x - player.position.x) > 40) { scene.remove(p); razim = null; } return; }
  const leave = (txt) => { razim.left = p.position.x > player.position.x ? 1 : -1; if (txt && phone) phone.razimText(txt); };
  if (razim.follow > 0) { // tagging along: keeps two steps behind Eddy and asks things
    razim.follow -= dt; razim.ask -= dt;
    if (L > 2.4) { d.normalize(); p.position.addScaledVector(d, Math.min(L - 2.2, (L > 6 ? 4.5 : 2.6) * dt)); p.rotation.y = Math.atan2(d.x, d.z); animate(p, L > 6 ? 4.5 : 2.6, dt); } else { p.rotation.y = Math.atan2(d.x, d.z); animate(p, 0, dt); }
    if (razim.ask <= 0) { razim.ask = 6 + Math.random() * 5; personBubble(p, rnd(RAZ_ASK), '#b4cc7a'); }
    if (razim.follow <= 0 || state.step !== 'free') { personBubble(p, 'Ok I go. I text you!', '#b4cc7a'); leave(['that was fun', 'same time tomorrow?', 'with shoarma this time']); }
    return;
  }
  if (!razim.talked && (razim.day !== econ.ensure().day || (isInside(player.position) && (razim.door = (razim.door || 0) + dt) > RAZ_DOOR))) { leave(['I rang. Three times. Your deurbel works, I checked.', 'ok I go eat alone', 'you owe me W 15 for the broodje I didn\'t get']); return; } // nobody opens: he gives up, and never stays the night (playtest 2027-01-01: 12 rings in two days)
  if (L > 1.6) { d.normalize(); p.position.addScaledVector(d, Math.min(L - 1.5, 3.0 * dt)); p.rotation.y = Math.atan2(d.x, d.z); animate(p, 3.0, dt); }
  else if (!razim.talked && calmFor(razim, dt)) {
    razim.talked = true; animate(p, 0, dt);
    tips.show('razimVisit');
    dialogue([['Razim', rnd(['EDDY! I was just walking by. For forty minutes. Around your place.', 'Surprise! You didn\'t answer, so I came. A taxi here was W 22, so you owe me a broodje. Minimum.', 'Eddy! I priced your warehouse on the way in. Don\'t worry about it. Shoarma?', 'Eddy! I texted, you didn\'t reply, so I thought: he\'s probably dead. You\'re not dead! Shoarma?', 'Eddy! Ik kom op bezoek! ...Is correct? I come to visit you. Surprise. Shoarma?'])]],
      () => choice('Razim', '<i>Razim is here. In person. Razim wants shoarma.</i>', ['Tamam, one broodje. Quick. (W 15)', 'I\'m working, Razim.', 'I\'m not in Nederland.'], (i) => {
        if (i === 0) {
          if (state.money >= 15) addMoney(-15);
          dialogue([['Eddy Jr.', 'Tamam. One broodje. Quick.'], ['Razim', rnd(['YES! Best friend! ...You\'re paying, right? You\'re paying.', 'Quick, quick. I eat fast. You know I eat fast.', 'Dank je wel voor de broodje! ...Het broodje? De? Dutch is a scam, Eddy.']) ], ['Razim', 'Ahh. Shoarma with Eddy. Now my day is complete. See you tomorrow!']],
            () => { leave(['thanks for the broodje!!', 'best day', 'tomorrow again?']); toast('BROODJE MET RAZIM', 'He ate his and half of yours. Somehow you feel a bit better.', 3.5); writeSave(); });
        } else if (i === 1) {
          dialogue([['Eddy Jr.', 'I\'m working, Razim.'], ['Razim', 'No problem! I\'ll just watch. I\'m very quiet. You won\'t even notice me.']], () => { razim.follow = 35 + Math.random() * 20; razim.ask = 3; });
        } else {
          dialogue([['Eddy Jr.', 'I\'m not in Nederland.'], ['Razim', rnd(['Eddy. I am LOOKING at you. I can touch your face.', 'Ok. When you\'re back in Nederland, I\'m right here. Standing here. In Nederland.', 'Jij bent niet hier? Ik zie jij. I see you, Eddy. Very clearly.'])]], () => { personBubble(p, 'Ok bye! Not-in-Nederland Eddy!', '#b4cc7a'); leave(['you\'re funny', 'you were literally there', 'shoarma when you\'re "back"?']); });
        }
      }, null));
  }
}

// Razim at a mission: some raids he is already standing by the Oofmobiel when Eddy parks ("I was in the area. Pricing
// things."), chats whenever Eddy walks past, and sometimes makes it rain: the Money Man's stack of cash, a few Wilders
// "for luck". mission.js calls arrived() after the drive-in and left() on the way out. Never on a Nachtklus or a siege.
let razimM = null;
const RAZ_M_HI = ['Eddy! Small world. I was in the area. Pricing things.', 'You\'re going in there? I give you good odds. W 300 on you, W 200 on the fryer.', 'Eddy! I\'ll watch the van. Five Wilders an hour, first hour free.', 'EDDY! I followed the Oofmobiel. Don\'t make it weird. Shoarma after?', 'Veel succes, Eddy! Veel geluk met de deur! ...Dutch is a hard language.'];
const RAZ_M_TALK = ['That door is worth W 80. The hinges alone, W 12.', 'If there\'s a fryer in there, I give you forty for it. Fifty if it\'s clean.', 'After this: shoarma. You\'re paying, you\'re the one with a job.', 'I\'d come in, but these shoes cost more than the building.', 'Everybody has a price, Eddy. The Lampas? Cheap. Very cheap.', 'I priced your van. Don\'t ask.', 'Receipts, Eddy. Ask them for receipts.', 'Is it loud in there? It sounds loud. Is there shoarma in there?', 'I\'m not here. If anyone asks, I was never here. I was at Schmatzel.', 'Ik wacht hier. Ik ben een goed wachter. ...Wachter is a word? Now it is.'];
function razimArrived(info) {
  if (razimM || info.heist || info.defend || state.step !== 'free' || !npcs.met('shooki')) return;
  const e = econ.ensure();
  if (!razimM && !window.__razimForce && (e.razimMissionDay === e.day || Math.random() > 0.3)) return;
  e.razimMissionDay = e.day; window.__razimForce = false;
  const p = makePS2Person(lookFromPerson(RAZIM_LOOK, HEADS), { scene });
  p.position.set(info.start.x + 1.8, 0, info.start.z + 0.4); p.rotation.y = Math.PI * 1.5; scene.add(p);
  razimM = { p, hi: false, talk: 0, rain: Math.random() < 0.4 };
}
function razimLeft() { if (razimM) { scene.remove(razimM.p); razimM = null; } }
function updateRazimMission(dt) {
  if (!razimM) return;
  const p = razimM.p, dx = player.position.x - p.position.x, dz = player.position.z - p.position.z, L = Math.hypot(dx, dz);
  animate(p, 0, dt); razimM.talk -= dt;
  if (L < 6) p.rotation.y = Math.atan2(dx, dz);
  if (L > 3.2 || razimM.talk > 0) return;
  if (!razimM.hi) {
    razimM.hi = true; razimM.talk = 5; personBubble(p, rnd(RAZ_M_HI), '#b4cc7a');
    if (razimM.rain) setTimeout(() => { if (!razimM) return; const n = 15 + Math.floor(Math.random() * 4) * 5; addMoney(n); coins(p.position); personBubble(p, `Make it rain! W ${n}, for luck. I want ${n + 5} back.`, '#b4cc7a'); }, 2600);
    return;
  }
  razimM.talk = 7 + Math.random() * 5; personBubble(p, rnd(RAZ_M_TALK), '#b4cc7a');
}

await bootStep(80, 'Feeding the seagulls…');
// ================================================================== SEAGULLS (they poop on people)
const gulls = [], poops = [];
function makeGull() {
  const g = new THREE.Group(), white = lam({ color: 0xf6f6f2 }), grey = lam({ color: 0xb8bcc4, side: THREE.DoubleSide });
  const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.35, 4, 8), white); b.rotation.z = Math.PI / 2; g.add(b);
  const h = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), white); h.position.set(0.3, 0.06, 0); g.add(h);
  const bk = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.14, 6), lam({ color: 0xf2c43a })); bk.rotation.z = -Math.PI / 2; bk.position.set(0.44, 0.05, 0); g.add(bk);
  const wings = [];
  for (const s of [1, -1]) { const w = new THREE.Group(); w.position.set(0.02, 0.06, s * 0.08); g.add(w); const m = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.7), grey); m.rotation.x = -Math.PI / 2; m.position.z = s * 0.35; w.add(m); const tip = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), lam({ color: 0x1a1a1a, side: THREE.DoubleSide })); tip.rotation.x = -Math.PI / 2; tip.position.set(-0.08, 0.001, s * 0.62); w.add(tip); wings.push([w, s]); }
  g.scale.setScalar(1.1); scene.add(g);
  return { g, wings, a: Math.random() * 6, r: 9 + Math.random() * 5, h: 6.5 + Math.random() * 1.5, state: 'circle', t: 40 + Math.random() * 40, target: null, flap: Math.random() * 6 };
}
for (let i = 0; i < 2; i++) gulls.push(makeGull());
function squawk() { beep(1400, 0.08, 'sawtooth', 0.025); setTimeout(() => beep(1100, 0.12, 'sawtooth', 0.025), 90); setTimeout(() => beep(1300, 0.1, 'sawtooth', 0.02), 230); }
const splatMat = lam({ color: 0xf6f6ee }); const poopGeo = new THREE.SphereGeometry(0.06, 6, 5), splatGeo = new THREE.SphereGeometry(0.09, 8, 6); // shared: a new sphere per drop and per splat was never disposed (playtest F2)
// poop on Eddy's head stays until he changes location (travel); call clearPlayerSplats() on every location change
const playerSplats = [];
function clearPlayerSplats() { for (const sp of playerSplats) sp.parent && sp.parent.remove(sp); playerSplats.length = 0; }
const gullLastP = new THREE.Vector3(); let gullPV = 0;
function updateGulls(dt) {
  const P = player.position;
  gullPV = gullLastP.lengthSq() ? Math.hypot(P.x - gullLastP.x, P.z - gullLastP.z) / Math.max(dt, 1e-3) : 0; gullLastP.copy(P);
  for (const G of gulls) {
    G.flap += dt * (G.state === 'circle' ? 6 : 10);
    for (const [w, s] of G.wings) w.rotation.x = s * Math.sin(G.flap) * 0.6;
    let tx, ty, tz;
    if (G.state === 'circle') {
      G.a += dt * 0.35; tx = P.x + Math.cos(G.a) * G.r; tz = P.z + 2 + Math.sin(G.a) * G.r * 0.6; ty = G.h; G.t -= dt;
      if (G.t < 0 && Math.random() < 0.35) { // land on the pavement and peck at dropped fries
        G.state = 'land'; G.t = 14 + Math.random() * 10; G.spot = { x: P.x + (Math.random() < 0.5 ? -1 : 1) * (4 + Math.random() * 5), z: LANES.N[0] + (Math.random() - 0.5) * 1.2 }; continue;
      }
      if (G.t < 0) {
        const pool = walkers.filter((w) => w.position.distanceTo(P) < 14 && !(w.userData.down > 0));
        if (!pool.length) { G.t = 20; continue; }
        G.target = Math.random() < 0.1 ? player : pool[Math.floor(Math.random() * pool.length)];
        G.state = 'dive'; squawk();
      }
    } else if (G.state === 'dive') {
      const T = G.target.position; const lead = G.target === player ? 0 : G.target.userData.walk.dir * G.target.userData.walk.v * 0.9;
      tx = T.x + lead; tz = T.z; ty = 3.8;
      if (Math.hypot(G.g.position.x - tx, G.g.position.z - tz) < 0.6 && G.g.position.y < 4.4 && G.target === player && state.metSchmatzel && Math.random() < 0.5) { // not poop: the broodje!
        toast('MEEUW!', 'A seagull snatched the broodje shoarma right out of Eddy’s hand. Schmatzel will make you another one.', 3.5); squawk();
        const bun = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.16, 3, 6), lam({ color: 0xd8a860 })); bun.rotation.z = Math.PI / 2; bun.position.set(0.2, -0.12, 0); G.g.add(bun); G.bun = bun;
        G.state = 'leave'; G.t = 4;
      } else if (Math.hypot(G.g.position.x - tx, G.g.position.z - tz) < 0.6 && G.g.position.y < 4.4) {
        const pp = new THREE.Mesh(poopGeo, splatMat); pp.position.copy(G.g.position); pp.userData = { vy: 0, target: G.target }; scene.add(pp); poops.push(pp);
        G.state = 'leave'; G.t = 3; squawk();
      }
    } else if (G.state === 'land') { // waddle and peck; Eddy running at it sends it up with a squawk
      tx = G.spot.x; tz = G.spot.z; ty = 0.12; G.t -= dt;
      if (G.g.position.y < 0.3) { G.flap = 0; G.g.rotation.z = Math.sin(performance.now() * 0.012) > 0.6 ? -0.5 : 0; if (Math.random() < dt * 0.4) G.spot.x += (Math.random() - 0.5) * 1.2; }
      const run = gullPV, near = Math.hypot(P.x - G.g.position.x, P.z - G.g.position.z);
      if (G.t < 0 || (near < 3.2 && (run > 3 || keys.ShiftLeft)) || near < 1.4) { G.state = 'leave'; G.t = 3; G.g.rotation.z = 0; if (near < 3.2) squawk(); }
    } else { tx = G.g.position.x + 8; tz = G.g.position.z - 6; ty = G.h + 1; G.t -= dt; if (G.t < 0) { G.state = 'circle'; G.t = 60 + Math.random() * 60; if (G.bun) { G.g.remove(G.bun); G.bun = null; } } }
    const d = new THREE.Vector3(tx - G.g.position.x, ty - G.g.position.y, tz - G.g.position.z), L = d.length();
    const sp = G.state === 'dive' ? 9 : G.state === 'land' ? (G.g.position.y > 0.3 ? 5 : 0.8) : 6;
    if (L > 0.05) { G.g.position.addScaledVector(d.normalize(), Math.min(L, sp * dt)); G.g.rotation.y = Math.atan2(-d.z, d.x); }
  }
  for (let i = poops.length - 1; i >= 0; i--) {
    const pp = poops[i], u = pp.userData;
    if (u.ground !== undefined) { u.ground -= dt; if (u.ground < 0) { scene.remove(pp); poops.splice(i, 1); } continue; }
    u.vy -= 16 * dt; pp.position.y += u.vy * dt;
    const T = u.target, top = T === player ? 1.95 : 1.95 * (T.userData.body.scale.x || 1);
    if (pp.position.y < top && Math.hypot(pp.position.x - T.position.x, pp.position.z - T.position.z) < 0.7) {
      const sp = new THREE.Mesh(splatGeo, splatMat); sp.scale.set(1.3, 0.35, 1.1); sp.position.set(0, 0.36, 0); T.userData.head.add(sp); if (T === player) playerSplats.push(sp); else setTimeout(() => sp.parent && sp.parent.remove(sp), 20000);
      if (T === player) toast('SPLAT!', 'A seagull got you. Lucky, they say.', 2.2); else { personBubble(T, ['GADVERDAMME!', 'Bah! Een meeuw!', 'Niet weer!', 'Mijn nieuwe jas!'][Math.floor(Math.random() * 4)], '#f6f6ee'); T.userData.walk.wait = 1.6; }
      beep(220, 0.05, 'sine', 0.05); scene.remove(pp); poops.splice(i, 1); continue;
    }
    if (pp.position.y <= 0.03) { pp.position.y = 0.03; pp.scale.set(2.2, 0.25, 2.2); u.ground = 12; }
  }
}

// ---- the canal: woonarken and old tjalks moored on the far side, a rondvaartboot, a sloep with friends, and ducks (js/boats.js)
// Lanes across the 7.5 m canal: tour boat CZ-2.15, sloep CZ-0.1, houseboats CZ+2.3 against the far quay.
const boats = [];
const FLOAT = -1.04; // the boats ride a hand higher than the water plane, so the boot-top shows and they sit on the canal, not in it
const moor = (b, x) => { b.position.set(x, FLOAT, CZ + 2.3); scene.add(b); boats.push(b); return b; };
moor(makeArk({ wall: clapMat(0x2f6a8a), roof: 'flat', winMat, frameMat, trim: 0xf3e6c8, chairA: '#2f6a8a', phase: 0.4 }), -46);
moor(makeBarge({ hull: 0x16181a, band: 0xf6f2e8, cabin: 0xf3e6c8, hatchA: 0x1f6a44, hatchB: 0xf3e6c8, phase: 1.7 }), -30);
moor(makeArk({ wall: clapMat(PAL.saffron), roof: 'pitch', roofCol: 0x3a4a5a, winMat, frameMat, trim: 0x1f3a2c, door: 0x5a2a1e, bikeCol: 0x2f5f8a, phase: 2.9 }), -2);
moor(makeBarge({ hull: 0x5a1a1a, band: 0xf2c14e, cabin: 0xefe2c4, leeboard: 0xc88a50, hatchA: 0xb5442a, hatchB: 0xf3e6c8, phase: 4.2 }), 26);
moor(makeArk({ wall: clapMat(0xc8402e), roof: 'flat', winMat, frameMat, trim: 0xf3e6c8, door: 0x2f4a3a, chairA: '#c8402e', phase: 5.5 }), 42);
// rondvaartboot: sails east to the landing stage by the bridge, waits, backs out west, and turns round out of sight
const tourCrew = Array.from({ length: 7 }, (_, i) => { const p = passerBy(200 + i); p.scale.setScalar(0.9); return p; });
const tour = makeTourBoat({ sign: lam({ map: signTex([{ t: 'RONDVAART KAASLAND', size: 40 }], '#24303a', '#f2c14e') }), crew: tourCrew, sit, phase: 0.8 });
tour.position.set(-30, FLOAT, CZ - 2.15); scene.add(tour);
tour.userData.move = { mode: 'fwd', v: 0, wait: 0 };
// sloep: three friends, a skipper and a crate of beer; west out of sight and back, turning round at the wide bit between the houseboats
const sloep = makeSloep({ crew: Array.from({ length: 4 }, (_, i) => passerBy(300 + i)), sit, hull: PAL.cardamom, moving: true, phase: 2.2 });
sloep.position.set(-12, FLOAT, CZ - 0.1); sloep.rotation.y = Math.PI; scene.add(sloep);
sloep.userData.move = { dir: -1, v: 2.2, turn: 0 };
const ducks = [];
for (let i = 0; i < 18; i++) {
  const d = new THREE.Group(), male = i % 3 === 0, farm = i % 5 === 2, scale = (i % 4 === 3 ? 0.6 : 1) * 1.35;
  const bodyM = lam({ color: farm ? 0xfaf8f0 : male ? 0x8a8478 : 0x7a5a3a });
  const b0 = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), bodyM); b0.scale.set(1.5, 0.75, 0.95); b0.position.y = 0.08; d.add(b0);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.22, 6), bodyM); tail.rotation.z = Math.PI / 2 + 0.5; tail.position.set(-0.38, 0.14, 0); d.add(tail);
  const hd = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), lam({ color: farm ? 0xfaf8f0 : male ? 0x1f7a3a : 0x6a4a2a })); hd.position.set(0.28, 0.32, 0); d.add(hd);
  if (male && !farm) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.025, 4, 10), lam({ color: 0xffffff })); ring.rotation.x = Math.PI / 2; ring.position.set(0.25, 0.2, 0); d.add(ring); }
  const bk = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.1), lam({ color: 0xf2a020 })); bk.position.set(0.43, 0.3, 0); d.add(bk);
  d.scale.setScalar(scale); d.position.set(-50 + i * 6 + (i % 3), -1.08, CZ - 2.8 + (i % 4) * 0.5); d.rotation.y = Math.random() * 6;
  d.userData = { heading: d.rotation.y, t: Math.random() * 5, baby: scale < 1 };
  scene.add(d); ducks.push(d);
}
function updateCanal(dt) {
  const t = performance.now() * 0.001;
  { // the rondvaartboot: slows into the stop west of the bridge, waits, backs out west, and comes round again out of sight
    const m = tour.userData.move, x = tour.position.x;
    if (m.mode === 'fwd') { m.v += (Math.min(1.8, Math.max(0.25, (-6 - x) * 0.18)) - m.v) * Math.min(1, dt * 0.6); if (x > -6.5) { m.mode = 'stop'; m.wait = 9; } }
    else if (m.mode === 'stop') { m.v *= Math.pow(0.2, dt); if ((m.wait -= dt) < 0) m.mode = 'back'; }
    else { m.v += (-1.5 - m.v) * Math.min(1, dt * 0.35); if (x < -60) { m.mode = 'fwd'; m.v = 1.4; } }
    tour.position.x += m.v * dt;
    rockBoat(tour, t, Math.max(0, m.v));
  }
  { // the sloep: west out of sight and back; turns round on the spot in the open water by the bridge
    const m = sloep.userData.move;
    if (m.turn > 0) {
      m.turn -= dt; const k = Math.min(1, 1 - m.turn / 4.5);
      sloep.rotation.y = m.from + Math.PI * k * k * (3 - 2 * k); sloep.position.x += 0.25 * dt * Math.cos(sloep.rotation.y);
      if (m.turn <= 0) { m.dir = -m.dir; sloep.rotation.y = m.dir > 0 ? 0 : Math.PI; }
    } else {
      sloep.position.x += m.v * m.dir * dt;
      if (m.dir < 0 && sloep.position.x < -60) { m.dir = 1; sloep.rotation.y = 0; } // out of sight
      if (m.dir > 0 && sloep.position.x > 7.5) { m.turn = 4.5; m.from = sloep.rotation.y; }
    }
    rockBoat(sloep, t, m.turn > 0 ? 0.6 : m.v);
  }
  for (const b of boats) rockBoat(b, t, 0);
  for (const d of ducks) {
    const u = d.userData; u.t -= dt;
    if (u.t < 0) { u.heading += (Math.random() - 0.5) * 2.2; u.t = 1.5 + Math.random() * 3; }
    if (d.position.z < CZ - 3.2) u.heading = Math.PI / 2 * 0.8 * (Math.random() < 0.5 ? 1 : -1) + Math.PI / 2;
    if (d.position.z > CZ - 0.6) u.heading = -Math.PI / 2;
    if (Math.abs(d.position.x) > 50) u.heading = d.position.x > 0 ? Math.PI : 0;
    d.rotation.y += Math.atan2(Math.sin(-u.heading - d.rotation.y), Math.cos(-u.heading - d.rotation.y)) * Math.min(1, dt * 2);
    const sp = 0.35 * (u.baby ? 1.2 : 1);
    d.position.x += Math.cos(-d.rotation.y) * sp * dt; d.position.z += Math.sin(-d.rotation.y) * sp * dt;
    d.position.y = -1.08 + Math.sin(performance.now() * 0.004 + d.position.x * 3) * 0.015;
  }
}

// ------------------------------------------------------------------ car against car
// Tristan 2026-11-29: "cars should not pass through each other but should get hit, break and dent". A car's footprint is a
// box (centre, length axis, half length, half width); traffic brakes for any car standing in its lane (a borrowed car left in
// the road, Eddy at the wheel, a car shoved out of its bay), steers round one that does not move, and when they touch anyway
// it is a crash: both dent (js/dents.js), the one that was hit gets shoved, Eddy's car gets pushed.
function footOf(obj, half, width) { return footInto({}, obj, half, width); }
function footInto(o, obj, half, width) { const a = obj.rotation.y, ux = Math.cos(a), uz = -Math.sin(a), h = half, w = width / 2;
  o.obj = obj; o.x = obj.position.x; o.z = obj.position.z; o.ux = ux; o.uz = uz; o.h = h; o.w = w; o.ex = Math.abs(ux) * h + Math.abs(uz) * w; o.ez = Math.abs(uz) * h + Math.abs(ux) * w; return o; }
// the cars standing or driving about that are not traffic: borrowed cars, Eddy's own wheels, the Oofmobiel
// one reused list and one reused entry per fleet car, refilled on every call: it is asked ~3 times per traffic car a frame,
// and building fresh objects for every parked car each time was the street's biggest garbage (~260 KB a frame). Callers
// use the entries within the call; an entry kept longer simply shows the car's latest footprint.
const RC_LIST = [], RC_ENTRY = new WeakMap();
function roadCars() {
  RC_LIST.length = 0; if (!fiets) return RC_LIST;
  for (const f of fiets.fleet) { if (f.kind !== 'car' || !f.obj.visible) continue;
    let e = RC_ENTRY.get(f); if (!e) RC_ENTRY.set(f, (e = { obj: null, x: 0, z: 0, ux: 0, uz: 0, h: 0, w: 0, ex: 0, ez: 0, v: f, eddy: false }));
    footInto(e, f.obj, f.half || 2, f.width || 1.8); e.eddy = f === fiets.current; RC_LIST.push(e); }
  return RC_LIST;
}
function carCrash(c, ob, hitN, power) { // traffic car c ran into ob (a roadCars() entry); hitN pushes c out of ob
  const u = c.userData, px = (c.position.x + ob.x) / 2, pz = (c.position.z + ob.z) / 2, P = new THREE.Vector3(px, 0.65, pz);
  u.v = 0; u.crashT = 1.6; c.position.x += hitN.nx * hitN.d; // it does not go through
  if (power < 1.8) return;
  carCrash2(power, Math.hypot(px - player.position.x, pz - player.position.z)); // metal on metal (js/carsound.js)
  ob.obj.userData.half = ob.obj.userData.half || ob.h;
  dents.hit(c, P, new THREE.Vector3(hitN.nx, 0, hitN.nz), power); dents.hit(ob.obj, P, new THREE.Vector3(-hitN.nx, 0, -hitN.nz), power);
  if (ramming && !ob.v.quiet) ramming.shove({ obj: ob.obj, half: ob.h, width: ob.w * 2, kind: 'parked', solid: ob.v.solid }, -hitN.nx, -hitN.nz, power, 0.7);
  honk(); say(u.bubble, ['Wie parkeert er nou OP de weg?!', 'Mijn lease-auto!', 'Wat doet die auto hier?!'][Math.floor(Math.random() * 3)]);
}
const CRASH_SAY = ['Rij ik jou aan of hoe zit het?!', 'MIJN BUMPER!', 'Dat gaat je geld kosten, vriend!', 'Verzekering! Nu!'];

// (2026-12-05) the kade's drivers react to Eddy: a horn with its own pitch, louder close by; a line in the balloon, not every frame
function streetHorn(c, long, why = 'block') { const u = c.userData; if (!u.hz) u.hz = 0.86 + Math.random() * 0.28; return aiHorn(beep, Math.hypot(c.position.x - player.position.x, c.position.z - player.position.z), long, u.hz, why); } // rare: js/verkeer.js mayHonk
function streetSay(c, list, col = '#e8a33d') { const u = c.userData; if ((u.sayT || 0) > 0) return; u.sayT = 2.4; say(u.bubble, vkPick(list), col); }
let honkSpam = [];
function streetHonked(E) { // Eddy's claxon in town: the car in front gets a move on, the others honk back, cyclists ring back, walkers jump
  const now = performance.now(); honkSpam = honkSpam.filter((t) => now - t < 5000); honkSpam.push(now); const mad = honkSpam.length >= 4;
  if (leven && leven.on) leven.honked(E);
  if (BOUNDS.cur || (mission && mission.active)) return;
  const fx = Math.sin(E.h || 0); let backed = false; // at most one horn back, and seldom
  for (const c of traffic) { const u = c.userData; if (!vkNear(c.position.x, c.position.z, E.x, E.z, 30) || u.shoved) continue;
    const ahead = fx * (c.position.x - E.x) > 0 && Math.abs(c.position.z - E.z) < 2.2 && fx * u.dir > 0.5;
    if (ahead) { u.hurry = 3; u.blockT = 0; if (Math.random() < 0.6) { u.sayT = 0; streetSay(c, mad ? VK.honkSpam : VK.hurry); } }
    else if (vkNear(c.position.x, c.position.z, E.x, E.z, 20) && Math.random() < (mad ? 0.6 : 0.35)) { if (!backed && Math.random() < (mad ? 0.4 : 0.15)) { backed = true; setTimeout(() => streetHorn(c, mad, 'back'), 250 + Math.random() * 500); } u.sayT = 0; streetSay(c, mad ? VK.honkSpam : VK.honkBack); } }
  for (const b of cyclists) { const u = b.userData; if (u.crash || !vkNear(b.position.x, b.position.z, E.x, E.z, 14) || Math.random() > 0.6) continue; setTimeout(() => bell(), 200 + Math.random() * 400); say(u.bubble, vkPick(VK.bikeHonk), '#2fb8a8'); }
  let n = 0; for (const w of walkers) { if (n > 1 || !w.visible || !vkNear(w.position.x, w.position.z, E.x, E.z, 10) || Math.random() > 0.5) continue; n++; personBubble(w, vkPick(mad ? VK.honkSpam : VK.startle), '#9a9a9a'); }
}
function streetCrashed(x, z) { // a crash on the street: traffic crawls past to look, somebody honks, walkers stop and film it
  if (leven && leven.on) leven.crashed(x, z);
  if (BOUNDS.cur || (mission && mission.active)) return;
  let gawked = false; for (const c of traffic) { const u = c.userData, d = Math.hypot(c.position.x - x, c.position.z - z); if (d > 38) continue; u.rubber = 2 + Math.random() * 2.5; if (!gawked && d > 8 && Math.random() < 0.25) { gawked = true; setTimeout(() => streetHorn(c, false, 'gawk'), 400 + Math.random() * 900); } }
  let n = 0; for (const w of walkers) { if (n > 1 || !w.visible || !vkNear(w.position.x, w.position.z, x, z, 16)) continue; n++; personBubble(w, vkPick(VK.gawk), '#9a9a9a'); }
}
// traffic car c (its userData u) brakes for whatever stands at x, z in its lane ahead: the room left, given the room so far
function aheadOf(c, u, x, z, half, free) { if (Math.abs(z - c.position.z) < 1.5) { const d = (x - c.position.x) * u.dir - u.half - half; if (d > -1) return Math.min(free, d); } return free; }
const nearAhead = (w, u, x, z, r) => { const dx = (x - w.position.x) * u.dir, dz = Math.abs(z - w.position.z); return dx > 0 && dx < r && dz < 0.6; }; // a walker's way ahead: someone within r
const LEASH_V = new THREE.Vector3(); // the leash end in the walker's hand, worked out fresh each frame and used at once
// the hot inner loops of updateStreet live in small functions of their own: the engine optimises these, while updateStreet is
// too big to be, and its loop arithmetic made a heap number for every step (~35 KB of garbage a frame over the parked cars)
let WALL = null; // set by wallAhead(): the road car that limits the room, or null
function wallAhead(c, u, obs, free) { WALL = null; for (const ob of obs) { if (Math.abs(ob.z - c.position.z) > ob.ez + (c.userData.width || 1.8) / 2) continue; const d = (ob.x - c.position.x) * u.dir - u.half - ob.ex; if (d > -1.5 && d < free) { free = d; WALL = ob; } } return free; }
const TOUCH_FOOT = new WeakMap(); // a reused footprint per traffic car (not in userData: it points back at the car)
function trafficTouch(c, u) { let me = TOUCH_FOOT.get(c); if (!me) TOUCH_FOOT.set(c, (me = {})); footInto(me, c, u.half, (c.userData.width || 1.8) + 0.06);
  for (const ob of roadCars()) { if (Math.abs(ob.x - c.position.x) > ob.ex + u.half + 1 || Math.abs(ob.z - c.position.z) > ob.ez + 1.5) continue; if (ob.eddy) continue; /* Eddy at the wheel: both sides of that touch are in vanTouch() */ const h = boxHit(me, ob); if (!h) continue;
    const pw = Math.abs(u.v); if (u.crashT > 0 && pw < 1.8) { c.position.x += h.nx * h.d; continue; } carCrash(c, ob, h, Math.max(pw, u.v)); me.x = c.position.x; } }
function bikeLaneFree(b, u, free) { for (const o of cyclists) if (o !== b && o.userData.dir === u.dir) { const d = (o.position.x - b.position.x) * u.dir - u.len - o.userData.len - 0.6; if (d > -1) free = Math.min(free, d); } return free; }
const SEEN_FR = new THREE.Frustum(), SEEN_M = new THREE.Matrix4(), SEEN_S = new THREE.Sphere(new THREE.Vector3(), 3.2);
function streetSeen(x, z) { SEEN_S.center.set(x, 0.8, z); return SEEN_FR.intersectsSphere(SEEN_S); } // is the camera on this spot (SEEN_FR is set at the top of updateStreet)
function enterStreet(c, u, P) { // round again from the end it comes in at: not from an end Eddy is looking at from close by, then it takes the other one
  const [lo, hi] = lifeWin(), end = (d) => (d > 0 ? lo : hi), off = (d) => Math.abs(end(d) - P.x); let d = u.dir0 || (u.dir0 = u.dir);
  if (off(-d) > off(d) + 20 && (off(d) < 30 || streetSeen(end(d), RC))) d = -d;
  let x = end(d); for (let k = 0; k < 3 && traffic.some((o) => o !== c && o.userData.dir === d && Math.abs(o.position.x - x) < 9); k++) x -= d * 9; // (playtest 2026-12-10 D1) one behind the other, not stacked on one spot
  putStreet(c, u, d, x);
}
function putStreet(c, u, d, x) { u.dir = d; u.z0 = RC + d * 1.5; c.position.x = x; c.position.z = u.z0; c.rotation.y = d > 0 ? 0 : Math.PI; u.swerve = null; u.waitObs = 0; }
const ontoEddylaan = (c, P) => HOME_NECK.on && c.position.x > WALK.x1 && c.position.x < HOME_NECK.x + 34 && Math.abs(c.position.x - P.x) < 110 && streetSeen(c.position.x, c.position.z); // out through the gate while Eddy is watching: it drives on, up to where the Eddylaan bends, instead of vanishing in front of him
// past the gate the stadsroute takes it over (js/ringweg.js takeOut), and it comes back to the kade once the mist has it
function leaveKade(c, u) { return ontoRoad('home', c, u.half, c.position.x, c.position.z, u.v, (x, z, v) => { scene.add(c); c.scale.setScalar(1); c.visible = true; u.v = v || u.vmax * 0.7; u.progX = undefined; u.stuckT = 0; if (!traffic.includes(c)) traffic.push(c);
  if (x === undefined) enterStreet(c, u, player.position); else { putStreet(c, u, -1, x); c.position.z = z; } }); }
const ontoRoad = (key, g, half, x, z, v, back) => { const rw = naad && naad.anchor === key && oofDrive.ring(); return !!rw && rw.takeOut(g, half, key, x, z, v, back); };
let streetLive = true;
function spreadStreet() { // the kade comes up ahead on the Eddylaan: its cars are on their way before Eddy can see them, the ones driving his way well past the gate
  const [lo, hi] = lifeWin(), n = { 1: 0, '-1': 0 }; for (const c of traffic) { const u = c.userData; if (u.guest || u.shoved) continue; const d = u.dir0 || (u.dir0 = u.dir); putStreet(c, u, d, d > 0 ? lo + 10 + 32 * n[d]++ : hi - 35 - 32 * n[d]++); }
}
function updateStreet(dt) {
  const P = player.position; SEEN_FR.setFromProjectionMatrix(SEEN_M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  { const live = !BOUNDS.cur || homeAhead(); if (live && !streetLive && BOUNDS.cur) spreadStreet(); streetLive = live; }
  for (let i = traffic.length - 1; i >= 0; i--) { const c = traffic[i], u = c.userData; if (u.lent && u.gone) { traffic.splice(i, 1); c.visible = false; u.solid.off = true; } } // off the stadsroute and out of the street again
  let left = null;
  for (const c of traffic) {
    const u = c.userData;
    // brake for the player (or anyone) in our lane ahead, and for the car in front
    let free = 99;
    if (u.z0 === undefined) u.z0 = c.position.z;
    const eddyCar = fiets && fiets.current && fiets.current.kind === 'car';
    if (!eddyCar) free = aheadOf(c, u, P.x, P.z, 0.4, free);
    let byPlayer = free < 4;
    for (const o of traffic) if (o !== c && (o.userData.dir === u.dir || Math.abs(o.position.z - c.position.z) < 1.5)) free = aheadOf(c, u, o.position.x, o.position.z, o.userData.half, free);
    // cars standing in the road: brake for them (the box, not just the middle)
    const obs = roadCars(); free = wallAhead(c, u, obs, free); let wall = WALL;
    if (wall && (wall.eddy || wall.v.own) && free < 4) byPlayer = true;
    // a car that is not going anywhere: after a while, round it through the other lane (when that is clear)
    const wallStill = wall && (!wall.eddy || Math.abs(fiets.state.v) < 0.4); // (2026-12-05) Eddy's own van standing in the lane, or Eddy sitting in it: round it as well, after a longer wait
    if (wallStill && free < 3 && u.v < 0.6) u.waitObs = (u.waitObs || 0) + dt; else if (!u.swerve) u.waitObs = 0;
    if (!u.swerve && u.waitObs > (wall && (wall.eddy || wall.v.own) ? 3.2 : 2.2)) { const other = RC + (u.dir > 0 ? -1.5 : 1.5); let clear = true; const path = free + 2 * wall.ex + 2 * u.half + 6; for (const o of traffic) if (o !== c && (o.userData.dir !== u.dir || Math.abs(o.position.z - other) < 1.5)) { const d = (o.position.x - c.position.x) * u.dir; if (d > -6 && d < Math.max(path, o.userData.dir !== u.dir ? 16 + o.userData.v * 4.5 : 0)) clear = false; } for (const ob of obs) if (ob !== wall && Math.abs(ob.z - other) < ob.ez + 1) { const d = (ob.x - c.position.x) * u.dir; if (d > -4 && d < path) clear = false; } if (eddyCar) { const E = fiets.state, d = (E.x - c.position.x) * u.dir; if (Math.abs(E.z - other) < 2.4 && d > -6 && d < 16 + Math.abs(E.v) * 4.5) clear = false; } if (clear) { u.swerve = { z: other, ob: wall.obj, ex: wall.ex, back: wall.ex + u.half + 2 }; u.waitObs = 0; if (wall.eddy || wall.v.own) streetSay(c, VK.swerve); } }
    if (u.swerve) { const ob = u.swerve.ob; if (!ob.visible || (c.position.x - ob.position.x) * u.dir > u.swerve.back) { // past it: back into our lane, unless the next car standing in it is right there (playtest 2026-12-10 D1: they cut back in and hit it)
      const nx = obs.find((q) => { if (q.obj === ob || Math.abs(q.z - u.z0) > q.ez + (c.userData.width || 1.8) / 2) return false; const r = (q.x - c.position.x) * u.dir; return r > -(q.ex + u.half + 1) && r - u.half - q.ex < 7; }); // (alongside one counts too)
      if (nx) Object.assign(u.swerve, { ob: nx.obj, ex: nx.ex, back: nx.ex + u.half + 2 }); else u.swerve = null; } }
    { const tz = u.swerve ? u.swerve.z : u.z0, dz = tz - c.position.z; if (Math.abs(dz) > 0.01 && !u.shoved) { c.position.z += dz * Math.min(1, dt * 1.6); c.rotation.y = (u.dir > 0 ? 0 : Math.PI) + Math.max(-0.35, Math.min(0.35, -dz * 0.25 * u.dir)) ; } else if (!u.shoved) c.rotation.y = u.dir > 0 ? 0 : Math.PI; }
    if (u.swerve) { free = 99; let onc = 99; for (const ob of obs) { if (ob.obj === u.swerve.ob || Math.abs(ob.z - c.position.z) > ob.ez + (c.userData.width || 1.8) / 2) continue; const d = (ob.x - c.position.x) * u.dir - u.half - ob.ex; if (d > -1.5) { free = Math.min(free, d); onc = Math.min(onc, d); } } for (const o of traffic) if (o !== c && Math.abs(o.position.z - c.position.z) < 1.5) { const f = aheadOf(c, u, o.position.x, o.position.z, o.userData.half, free); if (o.userData.dir !== u.dir) onc = Math.min(onc, f); free = f; }
      if (onc < 4 && (u.swerve.ob.position.x - c.position.x) * u.dir - u.half - u.swerve.ex > -0.3) { u.swerve = null; u.waitObs = -2.5; } } // (playtest 2026-12-10 D1) an oncoming car (Eddy's van, a car in the road) in the way before we are alongside: back into our own lane and let it by (both used to stand nose to nose for good)
    if (u.crashT > 0) { u.crashT -= dt; free = 0; }
    // (2026-12-05, js/verkeer.js) Eddy at the wheel pulling out across us, or coming the wrong way down our lane: brake hard and lean on the horn
    u.warnT = (u.warnT || 0) - dt; u.nmT = (u.nmT || 0) - dt; u.rubber = (u.rubber || 0) - dt; u.hurry = (u.hurry || 0) - dt; u.sayT = (u.sayT || 0) - dt;
    if (eddyCar && !u.shoved) {
      const E = { ...fiets.state, car: true }, cf = conflict(E, c.position.x, c.position.z, u.dir, u.v, u.half, (c.userData.width || 1.8) / 2);
      if (cf.d < Infinity) { free = Math.min(free, cf.d - u.half - 2.5); u.hard = 0.4; if (u.warnT <= 0) { u.warnT = 3; if (cf.ghost || cf.d < 10) streetHorn(c, cf.ghost, cf.ghost ? 'near' : 'cut'); streetSay(c, cf.ghost ? VK.ghost : VK.cut); } }
      if (Math.abs(E.v) > 7 && u.nmT <= 0 && Math.abs(E.x - c.position.x) < u.half + 2.6 && Math.abs(E.z - c.position.z) < (c.userData.width || 1.8) / 2 + 1.45 && Math.abs(E.z - c.position.z) > (c.userData.width || 1.8) / 2 + 0.6) { u.nmT = 6; streetHorn(c, false, 'near'); streetSay(c, VK.nearMiss); }
    }
    // blocked by you: a short toot first, then the long horn and worse language the longer it takes; hit you if you jump in front at speed
    if (byPlayer && u.v < 2) { u.blockT += dt; u.honkT -= dt; u.hornT = (u.hornT || 0) - dt; if (u.blockT > 5 && u.hornT <= 0 && streetHorn(c, u.blockT > 11)) u.hornT = 12 + Math.random() * 6; /* the horn only after a long wait, then rarely */ if (u.blockT > 1.2 && u.honkT <= 0) { const t = u.blockT < 4 ? 0 : u.blockT < 9 ? 1 : 2; u.sayT = 0; streetSay(c, t === 0 ? VK.wait : t === 1 ? [...VK.angry, ...DRIVER_SHOUTS] : VK.furious, t === 2 ? '#e0402a' : '#e8a33d'); u.honkT = 3.5 + Math.random() * 2; } }
    else u.blockT = Math.max(0, (u.blockT || 0) - dt * 2);
    if (!eddyCar && u.v > 2.5 && Math.abs(P.z - c.position.z) < 1.3 && Math.abs(P.x - c.position.x) < u.half + 0.45 && P.y < 0.3)
      bump(u.dir * (3 + u.v * 0.9), Math.sign(P.z - c.position.z || 1) * 5, 6.5, 'You bounced off a ' + c.userData.model + '.');
    let want = u.shoved || free < 2.5 ? 0 : free < 9 ? u.vmax * (free - 2.5) / 6.5 : u.vmax;
    if (u.rubber > 0) want = Math.min(want, 1.2); // slowing to gawk at a crash
    if (u.guest && u.hold) want = 0; // the scan car after a smack with the Maboota (js/scanauto.js)
    if (u.hurry > 0 && free > 4) want = Math.max(want, u.vmax + 3); // Eddy honked behind us: jaha, ik ga al
    if (eddyCar && free >= 9 && !u.shoved && !(u.crashT > 0)) { // Eddy's van right behind, same lane, same way (playtest 2026-11-30): put your foot down instead of being shoved up the kade at a crawl
      const E = fiets.current.B, back = (c.position.x - E.x) * u.dir; if (Math.abs(E.z - c.position.z) < 1.7 && back > 0 && back < 18 && Math.sin(E.h) * u.dir > 0.7) want = Math.max(want, Math.min(19, Math.abs(E.v) + 2)); }
    { const v0 = u.v; u.hard = Math.max(0, (u.hard || 0) - dt); u.v += Math.max((u.hard > 0 ? -18 : -12) * dt, Math.min(5 * dt, want - u.v)); // (2026-11-30) the body answers: nose down under braking, a squat pulling away
      const a = (u.v - v0) / Math.max(dt, 1e-3); u.pitch = (u.pitch || 0) + (Math.max(-0.045, Math.min(0.03, a * 0.005)) - (u.pitch || 0)) * Math.min(1, dt * 8); if (!u.shoved) c.rotation.z = u.pitch; }
    c.position.x += u.v * u.dir * dt;
    // (playtest 2026-12-10 D1) the safety net: a car that has got nowhere for 12 s (a jam nothing else untangles) is put back where the
    // street's traffic comes in, once the camera is off it; after 40 s in view too, unless it is just waiting behind Eddy
    if (u.progX === undefined || u.shoved || u.hold || Math.abs(c.position.x - u.progX) > 1.5) { u.progX = c.position.x; u.stuckT = 0; } else u.stuckT = (u.stuckT || 0) + dt;
    if (u.stuckT > 12 && !u.guest && (!streetSeen(c.position.x, c.position.z) || (u.stuckT > 40 && !byPlayer))) { const [lo, hi] = lifeWin(), x = u.dir > 0 ? lo : hi, z = RC + (u.dir > 0 ? 1.5 : -1.5);
      if (!streetSeen(x, z) && !traffic.some((o) => o !== c && Math.abs(o.position.z - z) < 1.5 && Math.abs(o.position.x - x) < 12)) { c.position.set(x, c.position.y, z); c.rotation.y = u.dir > 0 ? 0 : Math.PI; u.z0 = z; u.swerve = null; u.waitObs = 0; u.blockT = 0; u.v = u.vmax * 0.7; u.progX = x; u.stuckT = 0; } }
    if (!u.shoved) trafficTouch(c, u); // touching a road car anyway (Eddy pulled out in front of it): a crash, never a pass-through
    if (u.guest) { const [lo, hi] = lifeWin(); if ((u.dir > 0 ? c.position.x > hi : c.position.x < lo) || u.stuckT > 25) u.gone = true; } // the scan car drives through once (js/scanauto.js)
    else if (u.dir > 0 && c.position.x > HOME_NECK.x + 4 && !u.shoved && ontoEddylaan(c, P) && leaveKade(c, u)) (left || (left = [])).push(c);
    else { const [lo, hi] = lifeWin(); if (u.dir > 0 ? (c.position.x > hi && !ontoEddylaan(c, P)) || c.position.x < lo - 30 : c.position.x < lo || c.position.x > hi + 30) enterStreet(c, u, P); }
    const bu = u.bubble.userData; if (bu.life > 0) { bu.life -= dt; if (bu.life <= 0) u.bubble.visible = false; }
    const sd = u.solid; sd.off = knock.t > 0; sd.minx = c.position.x - u.half; sd.maxx = c.position.x + u.half; sd.minz = c.position.z - (c.userData.width || 1.8) / 2 - 0.03; sd.maxz = c.position.z + (c.userData.width || 1.8) / 2 + 0.03; // its own width (2026-11-30: was 1.9 m for every model)
  }
  if (left) for (const c of left) { traffic.splice(traffic.indexOf(c), 1); c.userData.solid.off = true; c.userData.bubble.visible = false; }
  for (const b of cyclists) {
    const u = b.userData;
    if (u.crash) { // knocked over by Eddy (crashCyclist): it lies in the lane until the riders are back up
      u.crash.t += dt; b.rotation.x += (u.crash.tip - b.rotation.x) * Math.min(1, dt * 9);
      const bu = u.bubble.userData; if (bu.life > 0) { bu.life -= dt; if (bu.life <= 0) u.bubble.visible = false; }
      if (u.crash.t > 12) { for (const r of u.riders) if (r.userData.cyclist) { if (ramming) ramming.stand(r, true); remountCyclist(r); } if (u.crash) { u.crash = null; b.rotation.x = 0; } }
      continue;
    }
    let free = 99, byPlayer = false;
    if (Math.abs(P.z - b.position.z) < 0.9) { const d = (P.x - b.position.x) * u.dir - u.len - 0.3; if (d > -0.8) { free = Math.min(free, d); byPlayer = d < 2.5; } }
    free = bikeLaneFree(b, u, free);
    const want = free < 0.8 ? 0 : free < 5 ? u.vmax * free / 5 : u.vmax;
    u.v += Math.max(-10 * dt, Math.min(3 * dt, want - u.v));
    if (byPlayer && u.v < 0.6) { u.shoutT -= dt; if (u.shoutT <= 0) { bell(); say(u.bubble, BIKE_SHOUTS[Math.floor(Math.random() * BIKE_SHOUTS.length)], '#2fb8a8'); u.shoutT = 3; } }
    if (u.v > 2 && Math.abs(P.z - b.position.z) < 0.6 && Math.abs(P.x - b.position.x) < u.len + 0.3 && P.y < 0.3) bump(u.dir * 4, Math.sign(P.z - b.position.z || 1) * 3, 4, 'Run over by a ' + ['bike', 'vierfiets', 'tricycle', 'tall bike', 'bakfiets full of Gouda', 'mini bike', 'penny-farthing', 'double-decker bike', 'extra-tall bike', 'four-man tower bike', 'opafiets', 'transportfiets'][u.kind] + '.');
    b.position.x += u.v * u.dir * dt;
    { const [lo, hi] = lifeWin(96); if (u.dir > 0 ? b.position.x > hi : b.position.x < lo) b.position.x = u.dir > 0 ? lo : hi; else if (u.dir > 0 ? b.position.x < lo - 30 : b.position.x > hi + 30) b.position.x = u.dir > 0 ? lo : hi; }
    for (const w of b.children) if (w.userData.r) w.rotation.z -= u.v * dt / w.userData.r; else if (w.userData.crank) w.rotation.z -= u.v * dt * 1.6;
    u.phase += u.v * dt * 1.6;
    for (let k = 0; k < u.riders.length; k++) { const ru = u.riders[k].userData, ph = u.phase + k * 0.7; const base = ru.squat ? -1.55 : -0.9, amp = ru.squat ? 0.25 : 0.5; ru.legs[0].rotation.x = base + Math.sin(ph * (ru.squat ? 2 : 1)) * amp; ru.legs[1].rotation.x = base - Math.sin(ph * (ru.squat ? 2 : 1)) * amp; }
    const bu = u.bubble.userData; if (bu.life > 0) { bu.life -= dt; if (bu.life <= 0) u.bubble.visible = false; }
  }
  mutterT -= dt; const now = performance.now() / 1000;
  for (const w of walkers) {
    const u = w.userData.walk, cp = u.comp;
    if (u.home) continue; // stayed in out of the weather (js/kaasweer.js)
    let moving = false;
    const bu = w.userData.bubble && w.userData.bubble.userData; if (bu && bu.life > 0) { bu.life -= dt; if (bu.life <= 0) w.userData.bubble.visible = false; }
    if (w.userData.down > 0 || w.userData.chasing) continue; // knocked over, or an agent running after Eddy (js/ramming.js)
    if (!u.police && !u.flee && mutterT <= 0 && !(w.userData.mutterCd > now) && w.position.distanceTo(P) < 3.4 && Math.random() < dt * 1.5) { // grumble as Eddy walks past
      const wm = Math.random() < 0.4 && world.mutter(), fm = !wm && Math.random() < 0.6 && folk.mutter(w); if (wm) personBubble(w, wm, '#6a8ab0'); else if (fm) personBubble(w, fm.text, fm.col); else personBubble(w, gripe(MUTTERS), '#7a8a9a'); mutterT = 6 + Math.random() * 6; w.userData.mutterCd = now + 30; // today's weather and headline (js/kaasweer.js)
    }
    if (u.flee) { // running off the map; comes back later as an ordinary passer-by
      w.position.x += u.dir * 4.6 * dt; w.rotation.y = u.dir > 0 ? Math.PI / 2 : -Math.PI / 2; animate(w, 4.6, dt);
      { const [lo, hi] = lifeWin(90); if (w.position.x > hi || w.position.x < lo) { u.flee = false; w.position.x = w.position.x > hi ? lo + 4 : hi - 4; u.wait = 20 + Math.random() * 30; } }
      if (cp) { cp.obj.position.x += (w.position.x + u.dir * cp.ahead - cp.obj.position.x) * Math.min(1, dt * 6); cp.obj.rotation.y = cp.type === 'kid' ? w.rotation.y : (u.dir > 0 ? 0 : Math.PI); if (cp.type === 'kid') animate(cp.obj, 4.6, dt); if (cp.type === 'dog' && cp.line) { const a = cp.line.geometry.attributes.position, hand = w.userData.arms[0].localToWorld(LEASH_V.set(0, -0.66, 0.03)); a.setXYZ(0, hand.x, hand.y, hand.z); a.setXYZ(1, cp.obj.position.x, 0.45 * cp.obj.scale.x, cp.obj.position.z); a.needsUpdate = true; } }
      continue;
    }
    if (u.wait > 0) u.wait -= dt;
    else {
      let lane = LANES[u.side][u.dir > 0 ? 0 : 1]; if (activists && activists.blocks(w.position.x, lane)) lane = Math.max(lane, -4.3); // round the protesters' picket (js/activists.js)
      { const tl = stoep && stoep.lane(w.position.x, lane); if (tl != null) lane = tl; } // round a terrace (js/stoep.js)
      const reach = 1.0 + (cp ? Math.max(0, cp.ahead) : 0);
      let blocked = false;
      if (nearAhead(w, u, P.x, P.z, reach) || nearAhead(w, u, dad.position.x, dad.position.z, reach)) blocked = true;
      for (const o of walkers) if (o !== w && nearAhead(w, u, o.position.x, o.position.z, reach - 0.1)) blocked = true;
      if (blocked) { u.blocked += dt; if (u.blocked > 1.6) { u.dir *= -1; u.blocked = 0; } }
      else {
        u.blocked = 0; moving = true;
        w.position.x += u.v * u.dir * dt; w.position.z += (lane - w.position.z) * Math.min(1, dt * 2);
        w.rotation.y = u.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        if (!BOUNDS.cur) { const lo = Math.max(WALK.x0 + 6, P.x - 84), hi = Math.min(WALK.x1 - 6, P.x + 84); // they turn at the ends of the street, or 84 m from Eddy, and catch up when he has walked on
          const out = w.position.x > hi ? 1 : w.position.x < lo ? -1 : 0, atEnd = out > 0 ? hi >= WALK.x1 - 6.01 : lo <= WALK.x0 + 6.01;
          if (out && (w.position.x > hi + 30 || w.position.x < lo - 30 || (!atEnd && u.dir === out))) { // (2026-12-06) left far behind: put down again on the other side of Eddy, out of view, walking his way (they used to trail at the edge, so the buurten looked empty)
            const s2 = w.position.x > hi ? -1 : 1; w.position.x = Math.max(WALK.x0 + 6, Math.min(WALK.x1 - 6, P.x + s2 * (30 + Math.random() * 45))); u.dir = P.x > w.position.x ? 1 : -1; u.wait = Math.random() * 2;
          } else if (u.dir > 0 ? w.position.x > hi : w.position.x < lo) { u.dir *= -1; u.wait = 0.5 + Math.random(); } }
      }
    }
    if (u.inPlace > 0) { u.inPlace -= dt; w.userData.inPlace = u.inPlace > 0; animate(w, u.v, dt); } // the jogger keeps jogging on the spot
    else animate(w, moving ? u.v : 0, dt);
    if (cp) {
      const sideSign = u.side === 'N' ? 1 : -1; // companions walk on the kerb side
      const tx = w.position.x + u.dir * cp.ahead, tz = w.position.z + sideSign * cp.off;
      cp.obj.position.x += (tx - cp.obj.position.x) * Math.min(1, dt * 6); cp.obj.position.z += (tz - cp.obj.position.z) * Math.min(1, dt * 6);
      const cu = cp.obj.userData; tickBubble(cp.obj, dt); if (cu.kid) tickBubble(cu.kid, dt);
      if (cu.faceT > 0) cu.faceT -= dt; // turned to look at Eddy for a moment
      else cp.obj.rotation.y = cp.type === 'kid' ? w.rotation.y : (u.dir > 0 ? 0 : Math.PI);
      if (cp.type === 'kid') animate(cp.obj, moving ? u.v * 1.3 : 0, dt);
      if (cp.type === 'dog') {
        const du = cp.obj.userData; du.ph += dt * (moving ? 12 : 3);
        for (let k = 0; k < du.legs.length; k++) du.legs[k].rotation.z = moving ? Math.sin(du.ph + (k % 2 ? Math.PI : 0) + (k > 1 ? 0.6 : 0)) * 0.5 : 0;
        du.tail.rotation.x = Math.sin(du.ph * 1.5) * 0.6;
        const a = cp.line.geometry.attributes.position, hand = w.userData.arms[0].localToWorld(LEASH_V.set(0, -0.66, 0.03));
        a.setXYZ(0, hand.x, hand.y, hand.z); a.setXYZ(1, cp.obj.position.x + (u.dir > 0 ? 0.25 : -0.25) * cp.obj.scale.x, 0.45 * cp.obj.scale.x, cp.obj.position.z); a.needsUpdate = true;
      }
    }
    if (w.userData.folk) { folkCtx.dist = w.position.distanceTo(P); folk.update(w, dt, moving || u.inPlace > 0, folkCtx); }
  }
  folk.sweep(); // balloons of kids that weren't walked this frame hide (js/streetfolk.js)
  if (flashT > 0) { flashT -= dt; if (flashT <= 0) flashLight.intensity = 0; }
}
function tickBubble(o, dt) { const b = o.userData.bubble, bu = b && b.userData; if (bu && bu.life > 0) { bu.life -= dt; if (bu.life <= 0) b.visible = false; } }

// ------------------------------------------------------------------ loop
let current = null, frameN = 0; const walkFrom = { x: 0, z: 0 }, unstick = { x: 0, z: 0, t: 0 };
const clock = new THREE.Clock();
const occl = new THREE.Raycaster(), occlNear = [];
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
let incomeT = 0, lastStep = state.step, titleSkip = 0;
let rafLast = 0, dtEase = 0, pauseKey = '', pauseDrew = 0;
const earV = { x: 0, z: 0, px: 0, pz: 0 }; // how fast the listener moves (doppler, js/enginesound.js)
// how the parked Oofmobiel stands, looked at once a second: in a raid the town's streets are gone, so the verdict from before it counts
function lookAtVan() {
  const v = parkeren && oofVeh && oof.visible && !oofVeh.B.on ? oofVeh : null, at = v ? `${v.B.x.toFixed(1)},${v.B.z.toFixed(1)},${v.B.h.toFixed(2)}` : '', j = v && parkeren.judgeV(v);
  if (j) vanWrong = { at, why: !j.ok && !j.soft ? parkeren.whyOf(j.kind) || 'fout geparkeerd' : '' }; else if (at !== vanWrong.at) vanWrong = { at, why: '' }; // Eddy far away, the street not there: what it was
}
function tick(ts) {
  const held = isPaused() || !!(rijkaart && rijkaart.on); // the road map holds the drive like the pause menu does (js/rijkaart.js)
  autoQ.tick(performance.now(), held || state.step === 'title' || transit.busy); // frames behind a loading cover don't judge the quality
  // paused (perf audit A6): the picture behind the pause menu is still, so it is drawn once, again when the window, the pixel ratio or
  // the graphics mode changes, and once a second for anything else, instead of the whole post chain every frame
  if (held) { engines.silence(); clock.getDelta(); rafLast = ts || 0;
    const pk = `${innerWidth}x${innerHeight}@${renderer.getPixelRatio()}|${post.mode}`, now = performance.now();
    if (!warmHold && (pk !== pauseKey || now - pauseDrew > 1000)) { post.render(scene, camera); pauseKey = pk; pauseDrew = now; }
    balloons.sync(scene, camera); return; }
  pauseKey = '';
  // (the drive is part of this world now: js/rit.js runs below, with everything else)
  if (state.step !== lastStep) { lastStep = state.step; writeSave(); }
  let dt = Math.min(clock.getDelta(), 0.05);
  { // frame pacing (2026-12-05): the browser's frame timestamp is locked to the display, the clock reads whenever this code got
    // round to it, so on a busy frame it jitters by a few ms and the van and the camera judder. Use the display's step when the
    // two agree, and at the wheel smooth what's left, so steady 60, 30 or 120 Hz all move evenly. (A long pause still resets.)
    const fr = typeof ts === 'number' && rafLast ? (ts - rafLast) / 1000 : 0; rafLast = typeof ts === 'number' ? ts : 0;
    if (fr > 0.002 && Math.abs(fr - dt) < 0.02) dt = Math.min(fr, 0.05);
    if (fiets && fiets.riding() && !(mission && mission.active)) { dtEase = dtEase ? dtEase + (dt - dtEase) * (Math.abs(dt - dtEase) > dtEase * 0.7 ? 0.6 : 0.25) : dt; dt = dtEase; } else dtEase = 0;
  }
  if (mission && mission.active) dt = mission.hitstop(dt); // Neon Vice hitstop on kills
  const riding = !!(fiets && !(mission && mission.active) && fiets.update(dt)); // on the omafiets: js/bikes.js moves Eddy
  if (oofDrive.active) oofDrive.update(dt);
  if (aanh && aanh.on) aanh.update(dt); // the cheese trailer, behind whatever he drives (js/aanhanger.js)
  if (stats && state.step === 'free' && !riding && !(mission && mission.active)) { const wd = Math.hypot(player.position.x - walkFrom.x, player.position.z - walkFrom.z); if (wd > 0.001 && wd < 1) stats.add('walked', wd); } walkFrom.x = player.position.x; walkFrom.z = player.position.z;
  // movement (screen-relative: camera looks north)
  let mx = 0, mz = 0, canMove = false;
  const mOn = mission && mission.active;
  if (!state.inDialogue && !state.inPC && state.step !== 'title' && !(mOn && mission.frozen()) && !mission.invOpen() && !(phone && phone.isOpen)) {
    if (keys.KeyW || keys.ArrowUp) mz -= 1; if (keys.KeyS || keys.ArrowDown) mz += 1;
    if (keys.KeyA || keys.ArrowLeft) mx -= 1; if (keys.KeyD || keys.ArrowRight) mx += 1;
    mx += virt.mx; mz += virt.mz; // controller / touch stick
    canMove = true;
  }
  if (mOn || BOUNDS.cur) ctrlFlip = false; else if (!mx && !mz) ctrlFlip = camFlip; // screen-relative, also with the camera turned round (latched while a key is held, so crossing never reverses you)
  if (ctrlFlip) { mx = -mx; mz = -mz; }
  if (canMove && bazaar && bazaar.rondje.on()) { const L = bazaar.rondje.lead(mx, mz, dt); if (L) { mx = L.x; mz = L.z; } } // Eddy leads the way: Rondje met Eddy (js/rondje.js)
  if (knock.t > 0 || riding || (loods && loods.driving())) { mx = mz = 0; canMove = false; } // on the heftruck, js/loods.js drives
  let len = Math.hypot(mx, mz); if (len < 0.15) { mx = mz = 0; len = 0; }
  // feel pass 2026-11-27: a stick pushed part way walks (keys are always a full push), and Eddy takes ~0.1 s to reach speed
  // and less to stop, so starts and stops read as weight without feeling floaty; anything that takes control stops him dead
  const push = len >= 0.999 ? 1 : Math.min(1, Math.max(0.42, (len - 0.15) / 0.55));
  const speed = len ? (keys.ShiftLeft || keys.ShiftRight ? 7.5 : 4.2) * (1 + 0.06 * (woning ? woning.perk('fleet') : 0)) * push * (mOn ? mission.carryK : 1) : 0; // carryK: a gold bar in his hands (js/levels/goudbank.js)
  if (!canMove) moveV.x = moveV.z = 0;
  else { const k = 1 - Math.exp(-dt * (len ? 30 : 40)); moveV.x += ((len ? mx / len * speed : 0) - moveV.x) * k; moveV.z += ((len ? mz / len * speed : 0) - moveV.z) * k; if (!len && Math.hypot(moveV.x, moveV.z) < 0.05) moveV.x = moveV.z = 0; }
  if (knock.t > 0) {
    knock.t -= dt;
    player.position.x += knock.vx * dt; player.position.z += knock.vz * dt;
    knock.vx *= 1 - dt * 2.5; knock.vz *= 1 - dt * 2.5;
    knock.vy -= 22 * dt; player.position.y = Math.max(0, player.position.y + knock.vy * dt);
    if (player.position.y === 0 && knock.vy < 0) knock.vy = Math.abs(knock.vy) > 3 ? -knock.vy * 0.35 : 0;
    player.rotation.y += dt * 14 * Math.min(1, knock.t * 2);
    if (knock.t <= 0) player.position.y = 0;
  }
  if (moveV.x || moveV.z) { player.position.x += moveV.x * dt; player.position.z += moveV.z * dt; }
  { const k = Math.min(1, dt * 1.6), lead = mission.active ? 0 : 0.32; footLook.x += (Math.max(-2.2, Math.min(2.2, moveV.x * lead)) - footLook.x) * k; footLook.z += (Math.max(-1.6, Math.min(1.6, moveV.z * lead)) - footLook.z) * k; }
  if (len) {
    const target = mission && mission.aiming() ? player.rotation.y : Math.atan2(mx, mz);
    let dr = target - player.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr));
    player.rotation.y += dr * Math.min(1, dt * 20);
  }
  if (!(loods && loods.driving()) && !riding) {
    const bx = player.position.x, bz = player.position.z; collide(player.position, 0.38);
    // wedged (between boxes that push him back and forth, e.g. a car shoved against a wall): after a second of walking
    // without getting anywhere, put Eddy on the nearest free spot. Tristan 2026-11-29: "im stuck now i cant move"
    const want = Math.hypot(moveV.x, moveV.z) * dt, got = Math.hypot(player.position.x - unstick.x, player.position.z - unstick.z);
    const chk = player.position.clone(); collide(chk, 0.38); const wedged = chk.distanceTo(player.position) > 0.01; // still overlapping after the push: boxes fighting over him (a plain wall settles)
    if (canMove && len && !mOn && want > 0.004 && got < want * 0.15 && wedged) unstick.t += dt; else unstick.t = Math.max(0, unstick.t - dt * 2);
    if (unstick.t > 1.0) { unstick.t = 0; outer: for (let r = 0.6; r <= 6; r += 0.4) for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, c = new THREE.Vector3(bx + Math.cos(a) * r, 0, bz + Math.sin(a) * r), c0 = c.clone(); collide(c, 0.45); if (c.distanceTo(c0) < 1e-4) { player.position.x = c.x; player.position.z = c.z; break outer; } } }
    unstick.x = player.position.x; unstick.z = player.position.z;
  }
  if (!riding) animate(player, Math.hypot(moveV.x, moveV.z), dt);
  updateMelee(dt);
  if (!(freddy && freddy.update(dt))) { // Freddy Sr. back home: js/freddy.js walks him behind Eddy
  // dad faces the player when close
  const toP = Math.atan2(player.position.x - dad.position.x, player.position.z - dad.position.z);
  if (dad.userData.walkTo && dad.userData.walkTo.length) { // walking out through the shutter
    const t = dad.userData.walkTo[0], d = t.clone().sub(dad.position); d.y = 0; const L = d.length();
    if (L < 0.08) { dad.userData.walkTo.shift(); if (!dad.userData.walkTo.length) dadOutside(); }
    else if (shutterOpen > 0.6 || dad.userData.walkTo.length < 3) { const st = Math.min(L, 2.2 * dt); dad.position.addScaledVector(d.normalize(), st); dad.rotation.y = Math.atan2(d.x, d.z); animate(dad, 2.2, dt); }
  } else if (player.position.distanceTo(dad.position) < 6) { let dr = toP - dad.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); dad.rotation.y += dr * Math.min(1, dt * 4); }
  if (dad.userData.leaving && dad.visible) {
    dad.rotation.y = Math.PI / 2; dad.position.x -= 2.4 * dt; dad.position.z += (-5.3 - dad.position.z) * dt;
    dad.rotation.y = -Math.PI / 2; dadSolid.off = true; animate(dad, 2.4, dt);
    if (dad.position.x < -36) dad.visible = false;
  } else animate(dad, 0, dt);
  }
  const toR = Math.atan2(player.position.x - russian.position.x, player.position.z - russian.position.z);
  if (isInShop(player.position)) { let dr = toR - russian.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); russian.rotation.y += dr * Math.min(1, dt * 4); }
  animate(russian, 0, dt);
  if (!mOn && cjibPost) cjibPost.tick();
  if (mOn && !raidWas) streetHush(); raidWas = !!mOn;
  if (!mOn) { score.update(dt, null); updateStreet(dt); roadIdle(dt); updateCanal(dt); updateOfficers(dt); if (ramming) ramming.update(dt); dents.update(dt); updateGulls(dt); updateInspector(dt); law.update(dt); updateRazim(dt); if (activists) { activists.update(dt); activists.tick(dt); } if (blokaas) blokaas.update(dt); if (vbel) vbel.update(dt); updateSiege(); updateTegenzet(); updateKroon(); mission.street(dt); } else { mission.update(dt); updateRazimMission(dt); dropVisitors(); }
  if (ffocus.on && lastToast && !lastToast.raid && ui.toast.style.display === 'block') { ui.toast.style.display = 'none'; toastT = 0; const L = lastToast; lastToast = null; ffocus.hold(L.big, L.small, L.t, (a, b, c) => toast(a, b, c, { urgent: true }), {}); } // a toast from before the fight started goes back in the queue
  ffocus.update(dt, { threat: mOn && mission.threat ? mission.threat() : 0, brawl: !!(activists && activists.brawl), mission: mOn && !mission.arriving(), screen: mOn && mission.frozen() && !mission.arriving() });
  setDuck('fight', score.on ? 0 : 1); // the fight score replaces the street song
  const inJ = !mOn && updateJoint(dt);
  // naknikim walk to the table, then work: stir, and run little jobs around De Loods (js/naknikwork.js)
  for (const n of naknikim) {
    const u = n.userData, i = naknikim.indexOf(n); { const m = crew.info(i); n.visible = !(m && m.away); } { const bu = u.bubble && u.bubble.userData; if (bu && bu.life > 0) { bu.life -= dt; if (bu.life <= 0) u.bubble.visible = false; } }
    if (u.walking) {
      const via = n.position.z > -7.5 ? new THREE.Vector3((WH.doorX0 + WH.doorX1) / 2, 0, -9) : u.target;
      const d = via.clone().sub(n.position); d.y = 0; const L = d.length();
      if (L < 0.15 && via === u.target) { u.walking = false; n.rotation.y = Math.atan2(u.face[0] - n.position.x, u.face[1] - n.position.z); }
      else { d.normalize(); n.position.addScaledVector(d, Math.min(L, 2.6 * dt)); n.rotation.y = Math.atan2(d.x, d.z); }
      animate(n, u.walking ? 2.6 : 0, dt);
    } else if (nakStep(n, dt, i)) { // low mood: back at the table, asleep against the sacks
      u.body.rotation.x = -0.5; u.phase += dt;
      if (Math.sin(u.phase * 0.7) > 0.995 && !(u.bubble && u.bubble.visible)) personBubble(n, 'Zzz...', '#a9c46a');
    }
  }
  work.tick(dt);
  if (state.table) spiceInBowl.rotation.y += dt * (state.naknik ? 2 : 0);
  // a finished mission ends the market day (checked back in the hub, so the toast doesn't cover the results screen)
  if (mission.active) vanRaid = true;
  else if (!state.inDialogue) { if (econ.update() && !tutorial.active()) garage.afterMission(vanWrong.why); vanRaid = false; } // a mission ended: maybe a wheel clamp, if the van stood wrong in town (not during Shooki's tour: nobody has explained a clamp yet)
  if (stations) stations.update(dt);
  if (performance.now() >= progT) { progT = performance.now() + 1000; if (!vanRaid && state.step === 'free' && !mission.active) lookAtVan(); if (state.step === 'free' && !mission.active && !tripOn() && !state.inDialogue) { econ.checkUnlocks(); if (stations) { stations.apply(); const a = !toastQ.length && toastT <= 0 ? stations.announce() : null; if (a) toast(a.title, a.text, 7); } checkShookiWires(); } } // recipes, spices and stations open with the story
  if (state.step === 'free' && !mission.active) { const dp = document.getElementById('dayplan'), l = econ.planLine(); if (dp && dp.dataset.l !== l) { dp.dataset.l = l; dp.innerHTML = l; }
    const gl = wleven ? wleven.hud() : ''; let ge = document.getElementById('gunstline'); if (gl && dp && !ge) { ge = document.createElement('div'); ge.id = 'gunstline'; ge.className = 'zk-line'; dp.after(ge); } if (ge && ge.dataset.l !== gl) { ge.dataset.l = gl; ge.innerHTML = gl; ge.style.display = gl ? '' : 'none'; } } // keep today's plan line current, and a running Gunst under it (js/wijkleven.js)
  if (!mission.active) { garage.dayCheck(); const oops = crew.dayCheck(); if (oops) { const here = naknikim.filter((x, k) => x.visible && !crew.napping(k)); const who = here[Math.floor(Math.random() * here.length)]; if (who) { personBubble(who, oops, '#f2c14e'); spiceCloud(who.position); } } }
  if (npcs) npcs.update(dt);
  if (phone) phone.update(dt);
  if (mcwey) mcwey.update(dt);
  if (chats) chats.update(dt);
  if (nabilStory) nabilStory.update(dt);
  tips.update(dt);
  if (tripArea && !oofDrive.active) { tripArea = false; if (!(wijk && wijk.active) && !mission.active) $('area').textContent = `KAASLAND · ${(roam ? roam.regionAt(player.position.x) : 'Kipkruidenkwartier').toUpperCase()}`; } // the trip's label off again at home (a district or a raid writes its own); js/roam.js only writes on a change of region
  if (woning && !mOn) woning.update(dt);
  if (vaard) vaard.update(dt);
  if (loods && !mOn) loods.update(dt);
  if (johan && !mOn) johan.update(dt);
  if (denkaas && !mOn) denkaas.update(dt);
  if (venues && !mOn) venues.update(dt);
  buurt.update(dt); halte.update(dt); if (bazaar) bazaar.update(dt); routeGuideTick(dt); bfolk.update(dt); if (regulars) regulars.update(dt); if (ochtend) ochtend.update(dt); if (wleven) wleven.update(dt, wlevenHere()); if (imperium) imperium.update(dt); if (kroonStraat) kroonStraat.update(dt); if (kroonDam) kroonDam.update(dt); if (stoep) stoep.update(dt); if (markt) markt.update(dt); if (zaak) zaak.update(dt); if (binnen) binnen.update(dt); if (razmeet) razmeet.update(dt); if (kaaskorf) kaaskorf.update(dt); if (kaassan) kaassan.update(dt); if (shoarmawijk) shoarmawijk.update(dt); if (minimap) minimap.update(dt); if (vandaag) vandaag.update(dt); if (verhaal) verhaal.update(dt); if (top10) top10.update(dt); if (potjes && !mOn) potjes.update(dt); if (hub) { hub.update(dt); checkUnlocks(dt); } if (hux) hux.update(dt); if (roam) roam.update(dt, mOn); if (wijk) wijk.update(dt, mOn); if (!mOn) openDriveTick(dt); if (naad) { if (mOn) naad.hide(); else naadTick(dt); } if (parkeren) parkeren.update(dt); if (scanauto) scanauto.update(dt); if (pahuis) pahuis.update(dt); if (henk && !mOn) henk.update(dt); if (orders && !mOn && !tripOn()) orders.update(dt); if (goederen && !mOn && !tripOn()) goederen.update(dt); if (spoed && !mOn) spoed.update(dt); if (leven) { leven.set(mOn ? null : oofDrive.active ? (naad && naad.ghost ? wijk.streets(naad.ghost) : null) /* the town at the end of the stadsroute lives before Eddy is in it */ : wijk && wijk.active ? wijk.streets() : state.step === 'free' && !BOUNDS.cur && player.position.z < -40 ? KOMIJN : null); leven.update(dt); } if (klok) klok.update(dt); if (stats) stats.update(dt); if (politie && !mOn) politie.update(dt); if (autobestel && !mOn && !tripOn()) autobestel.update(dt);
  world.update(dt, player.position, state.step !== 'title' && !mOn && !(woning && woning.inside()) && !(winkels && winkels.inside()) && !(zaak && zaak.inside()) && !(binnen && binnen.inside()) && !(kaaskorf && kaaskorf.inside()) && !(kaassan && kaassan.inside()) && !(kroonDam && kroonDam.on()) && !(pahuis && pahuis.inside()) && !(henk && henk.inside()) && !isInside(player.position) && !(loods && loods.inside()) && !(venues && venues.inside())); // rain, snow and lightning on the street (js/kaasweer.js)
  { const P_ = player.position; // the song restyles inside some buildings (js/music.js setStyle), and goes back to the street version outside
    music.setStyle(mOn || tripOn() ? null : venues && venues.inClub(P_) ? 'disco' : venues && venues.inShow(P_) ? 'bollywood' : isInShop(P_) ? 'russian' : isInJoint(P_) ? 'arabic' : null); }
  if (prod && !mOn) prod.update(dt);
  if (inricht) { inricht.tick(); inricht.update(); }
  if ((incomeLblT -= dt) <= 0) { incomeLblT = 0.25; const t = state.naknik || econ.helpKg() ? `${state.naknik ? `${state.naknik} Naknik${state.naknik === 1 ? '' : 'im'}` : 'Your own hands'} · mixing ${econ.dayKg()} kg a market day` : ''; if (ui.income.textContent !== t) ui.income.textContent = t; } // (the old W 30 / 6 sec timer is gone) 4 Hz and only on change: it was rebuilt and written every frame (perf audit B5)
  // money counter
  if (state.shown !== state.money) { const d = state.money - state.shown; state.shown += Math.sign(d) * Math.max(1, Math.ceil(Math.abs(d) * dt * 4)); if (Math.sign(state.money - state.shown) !== Math.sign(d)) state.shown = state.money; }
  { const t = 'W ' + Math.max(0, state.shown).toLocaleString('nl-NL'); if (ui.money.textContent !== t) ui.money.textContent = t; } // W 14.345, like every other amount in the game (playtest 2026-12-06: "W 0014345" read as odd)
  // shutter
  shutterOpen += (shutterTarget - shutterOpen) * Math.min(1, dt * 1.5);
  shutter.position.y = 1.7 + shutterOpen * 3.1; shutter.scale.y = 1 - shutterOpen * 0.9;
  // inside the warehouse: hide roof + front wall, switch on lights
  const inside = isInside(player.position) && state.step !== 'title'; // the title backdrop shows the street with the roof on
  const open = inside || !!(loods && loods.inside() && state.step !== 'title'); // the shed's roof lies between the camera and the first metres of De Hal: it hid Eddy in the doorway (playtest 2026-12-31 #1)
  shedFront(!!(loods && loods.has('hal'))); yardTick(!!(loods && loods.has('hal')));
  roofShade(ROOFED.wh || (ROOFED.wh = { g: wh, B: WH, skip: [roof, frontHigh, shutter] }), !open); roofShade(ROOFED.shop || (ROOFED.shop = { g: shop, B: PS, skip: [shopRoof, shopFrontHigh] }), !isInShop(player.position));
  roof.visible = !open; backOver.visible = inside || !open; frontHigh.visible = !inside; shutter.visible = !doorOnly.on && (!inside || shutterOpen < 0.5);
  whCull(open); whZoneTick(); doorGuard(dt);
  const li = inside ? 2.2 : 0; inLight1.intensity += (li - inLight1.intensity) * dt * 4; inLight2.intensity = inLight1.intensity;
  // pawnshop: door swings open, roof + façade hide while you're inside, bunker lights come on
  shopDoorOpen += (shopDoorTarget - shopDoorOpen) * Math.min(1, dt * 3); shopDoor.rotation.y = shopDoorOpen * 1.7;
  const inShop = isInShop(player.position);
  if (inShop && shopDoorTarget === 0) openShopDoor(); // Eddy inside with the door shut (a load, a respawn): it opens by itself, never traps him (playtest 2026-12-06)
  shopRoof.visible = !inShop; shopFrontHigh.visible = !inShop;
  for (const [l, k] of shopLights) l.intensity += ((inShop ? k : 0) - l.intensity) * Math.min(1, dt * 4);
  // interaction prompt
  current = null; let best = 1e9; frameN++;
  const fx = Math.sin(player.rotation.y), fz = Math.cos(player.rotation.y), tgt = tutTarget();
  for (const it of inter) {
    if (it.enabled && !it.enabled()) continue;
    const p = it.pos(), lp = it.lp || (it.lp = { x: p.x, z: p.z, v: 0, f: 0 }); if (lp.f !== frameN - 1) { lp.x = p.x; lp.z = p.z; lp.v = 0; } lp.f = frameN; // its walking pace, smoothed
    lp.v += ((dt > 0 ? Math.min(20, Math.hypot(p.x - lp.x, p.z - lp.z) / dt) : 0) - lp.v) * Math.min(1, dt * 6); lp.x = p.x; lp.z = p.z;
    const dx = p.x - player.position.x, dz = p.z - player.position.z, d = Math.hypot(dx, dz);
    if (d >= it.r) continue;
    const hit = tgt && it.obj && (Array.isArray(tgt) ? tgt.includes(it.obj) : it.obj === tgt);
    const score = d - (d > 0.05 ? (dx * fx + dz * fz) / d : 1) * 0.6 + (it.low && it.low() ? 1.2 : 0) + (lp.v > 0.4 ? 1.5 : 0) - (hit ? 4 : 0); // two things in reach: the one Eddy faces wins (a thing already dealt with gives way); someone walking past gives way to what stands still, and the tutorial's target beats both (playtest 2026-12-11 D3: Rinus took Shooki's E, a walking Naknik took the PC's)
    if (score < best) { best = score; current = it; }
  }
  if (current && !state.inDialogue && !state.inPC && state.step !== 'title' && !(fiets && fiets.riding())) { showPrompt(current); }
  else { ui.prompt.style.display = 'none'; promptFor = null; }
  if (isTouchUI()) touchLabels(current && !state.inDialogue && !state.inPC && state.step !== 'title' && !(fiets && fiets.riding()) ? current : null);
  { const w = toastT > 0 && toastWait(); if (w !== (ui.toast.style.visibility === 'hidden')) ui.toast.style.visibility = w ? 'hidden' : ''; } // a street toast waits, hidden, through the raid dossier / drive-in and the level banners (it landed on them: T3 via the lead)
  if (toastT > 0) toastClear();
  if (toastT > 0 && !(document.body.classList.contains('ui-modal') && !ui.toast.dataset.inWin) && !toastWait()) { toastT -= dt; /* a leftover from before the window opened waits, hidden, until it closes */ if (toastT <= 0) { if (toastQ.length) showToast(...toastQ.shift()); else ui.toast.style.display = 'none'; } }
  if (verhaal && verhaal.ending() && toastT > 0) streetHush(); // the ending card: toasts (NEW KNACK, the inspector) wait behind it, as in a raid (playtest 2026-12-12 P4)
  if (raidHeld.length && toastT <= 0 && !mission.active && !transit.busy && !(verhaal && verhaal.ending())) toast(...raidHeld.shift()); // one by one, once the raid is left (R4)
  // camera: Neon Vice-style high top-down, eased
  easeLookAhead(dt);
  // (2026-12-09, js/naad.js) one chase camera for every drive, town and snelweg alike: it eases round behind the way the van travels
  // (slowly while parking, quickly at speed) and drops lower behind it as the speed rises, so rolling from a town onto its
  // stadsroute and on to the A10 is one continuous shot. On the snelweg it sits low, as before; in town at walking pace it is the
  // old high town view. V still gives the north-up camera in town.
  const cv = fiets && fiets.current, carNow = !!(cv && cv.kind === 'car' && fiets.riding() && !mOn && (state.step === 'free' || state.step === 'bazaar')), polderNow = !!(wijk && wijk.town && wijk.town.W.polder && !mOn);
  const carV = cv && cv.kind === 'car' ? Math.abs(cv.B.v) : -1; driveZoom += ((carV < 0 ? 1 : IS_PHONE && chaseLow < 0.5 ? 1.0 + Math.min(0.4, carV / 40) : 1.22 + Math.min(0.95, carV / 34)) - driveZoom) * (1 - Math.exp(-dt * 1.6)); // a car pulls the camera back, more at speed (less on a phone in town: half the draw calls, 2026-11-30)
  const off = new THREE.Vector3(0, CAM_H[0] * zoom * driveZoom, CAM_H[1] * zoom * driveZoom);
  polderCam = false;
  if ((oofDrive.active && cv) || (carNow && driveCam === 'mee' && !polderNow)) {
    if (!townMee) { townMee = true; chaseH = Math.PI + flipA; }
    const sp = Math.abs(cv.B.v), hh = cv.B.vh != null ? cv.B.vh : cv.B.h, r = 0.5 + 2.1 * Math.min(1, sp / 14);
    chaseH += Math.atan2(Math.sin(hh - chaseH), Math.cos(hh - chaseH)) * Math.min(1, dt * r);
    const lt = oofDrive.active ? (BOUNDS.cur ? 1 : 0) : Math.max(0, Math.min(1, (sp - 4) / 18)), low = lt * lt * (3 - 2 * lt);
    chaseLow += (low - chaseLow) * Math.min(1, dt * 1.5);
    const L = chaseLow, zd = zoom * driveZoom, zk = zoom * (1 + (driveZoom - 1) * 0.3), d = CAM_H[1] * zd * (1 - L) + 14 * zk * L, y = CAM_H[0] * zd * (1 - L) + 5.2 * zk * L;
    off.set(-Math.sin(chaseH) * d, y, -Math.cos(chaseH) * d);
  } else if ((polderCam = polderNow)) { // Almere (js/wijk.js buildPolder): the snelweg camera, low with the horizon in view (Tristan 2026-11-28)
    const v = cv;
    if (v && v.kind === 'car') { const hh = v.B.h; chaseH += Math.atan2(Math.sin(hh - chaseH), Math.cos(hh - chaseH)) * Math.min(1, dt * 2.6); chaseLow += (1 - chaseLow) * Math.min(1, dt * 1.5);
      const zk = zoom * (1 + (driveZoom - 1) * 0.3), d = 14 * zk; off.set(-Math.sin(chaseH) * d, 5.2 * zk, -Math.cos(chaseH) * d); }
    else { chaseH = Math.PI; chaseLow = 0; off.set(0, 5.6 * zoom, 17 * zoom); } // on foot: dropped low behind Eddy, looking up the road at the halls and the A6
  } else {
    chaseLow = 0;
    if (townMee) { townMee = false; const a = Math.atan2(Math.sin(chaseH - Math.PI), Math.cos(chaseH - Math.PI)); flipA = a < 0 && player.position.z > CZ ? a + 2 * Math.PI : a; } // out of the car: swing back to north-up from where it was
    chaseH = Math.PI;
  }
  if (mOn || state.step === 'title') { camFlip = false; flipA = 0; } else if (townMee || BOUNDS.cur) camFlip = false; else if (!camFlip && player.position.z > CZ + 1.2) camFlip = true; else if (camFlip && player.position.z < CZ - 1.2) camFlip = false;
  if (townMee) flipA = 0; else flipA += ((camFlip ? Math.PI : 0) - flipA) * Math.min(1, dt * (Math.abs(flipA) > 0.002 && BOUNDS.cur ? 4 : 2.2));
  if (Math.abs(flipA) > 0.002) off.set(Math.sin(flipA) * CAM_H[1] * zoom, CAM_H[0] * zoom, Math.cos(flipA) * CAM_H[1] * zoom); // swing round the east side to face the far quay
  let talkLook = null; if (inside || inShop || inJ) off.set(0, 14 * zoom, 4.5 * zoom);
  if (loods && loods.inside()) off.set(0, 16 * zoom, 5.5 * zoom); // De Hal is big
  if (!mOn && wijk && wijk.town && wijk.town.indoor && wijk.town.indoor()) { const F = wijk.town.talkOff; off.set(F[0] + F[2], wijk.town.indoorCam[0] * zoom, wijk.town.indoorCam[1] * zoom + F[1]); talkLook = F; } // the market hall (js/bazaar.js)
  else if (!mOn && wijk && wijk.town && wijk.town.wideCam && !(fiets && fiets.riding())) off.set(0, wijk.town.wideCam[0] * zoom, wijk.town.wideCam[1] * zoom); // closing time: back far enough for the whole procession (js/sluiting.js)
  const rc = roomCam(), wf = rc ? rc.camFocus(player.position) : null; // in Eddy's woning or a shop: frame the room, follow Eddy a little
  if (wf) { const ch = rc.camHeight(); off.set(0, ch * zoom, ch * 0.43 * zoom); }
  const jc = new THREE.Vector3(((JS.x0 + JS.x1) / 2) * 0.4 + player.position.x * 0.6, 0, -11.5 * 0.5 + player.position.z * 0.5);
  if (!mOn) camPos.lerp((inJ ? jc.clone() : inShop ? new THREE.Vector3((PS.x0 + PS.x1) / 2 * 0.4 + player.position.x * 0.6, 0, -12.2 * 0.5 + player.position.z * 0.5) : wf ? wf.clone() : driveFocus(townMee || (cv && polderCam) ? 0.45 * chaseLow - 0.2 : 1)).add(off), fiets && fiets.riding() ? 1 - Math.exp(-dt * 7) : Math.min(1, dt * 4));
  const lookAt = inJ ? jc.clone().setY(0.8) : inShop ? new THREE.Vector3((PS.x0 + PS.x1) / 2 * 0.4 + player.position.x * 0.6, 0.8, -12.2 * 0.5 + player.position.z * 0.5) : wf ? wf.clone().setY(0.8) : driveFocus().add(new THREE.Vector3(talkLook ? talkLook[0] : 0, 0.8, talkLook ? talkLook[1] : 0));
  if (state.step === 'title') { const tt = performance.now() * 0.001; camPos.set(-14 + Math.sin(tt * 0.045) * 16, 5.2 + Math.sin(tt * 0.11) * 0.6, 7.5); camLook.set(camPos.x * 0.85 + 2, 1.6, -7); }
  else if (mOn) { const mc = mission.cameraFor(zoom); if (mission.snap) { camPos.copy(mc.pos); mission.snap = false; } camPos.lerp(mc.pos, Math.min(1, dt * 5)); camLook.copy(camPos).sub(mc.pos).add(mc.look); }
  else camLook.lerp(lookAt, fiets && fiets.riding() ? 1 - Math.exp(-dt * 8) : Math.min(1, dt * 6));
  if (inricht && inricht.active()) { const ic = inricht.cam(); camPos.copy(ic.pos); camLook.copy(ic.look); } // (the plan view holds still: dragging needs a steady floor)
  { const vc = venues && venues.cam && !mOn ? venues.cam() : null; if (vc) { camPos.copy(vc.pos); camLook.copy(vc.look); } } // Club Monique's privé booth: close-up shots (js/venues.js)
  if (kaassan && !mOn) kaassan.cam(dt, camPos, camLook); // Kaassan: the close look at a piece on its tray (js/kaassanview.js)
  { const kc = kroonDam && kroonDam.cam(); if (kc) { camPos.copy(kc.pos); camLook.copy(kc.look); } } // the final count on the Dam (js/kroondam.js)
  camera.position.copy(camPos); camera.lookAt(camLook);
  { // engines (js/enginesound.js): Eddy's own at the wheel, the nearest running cars around where he is
    const cur = fiets && fiets.current, B = fiets && fiets.state, inCar = cur && cur.kind === 'car' && B && B.on;
    const ex = inCar ? B.x : player.position.x, ez = inCar ? B.z : player.position.z, ce = camera.matrixWorld.elements;
    earV.x = (ex - earV.px) / Math.max(dt, 1e-3); earV.z = (ez - earV.pz) / Math.max(dt, 1e-3); earV.px = ex; earV.pz = ez; if (Math.hypot(earV.x, earV.z) > 70) earV.x = earV.z = 0;
    if (state.step === 'title') engines.silence();
    else engines.update(dt, { ear: { x: ex, z: ez }, earV, right: { x: ce[0], z: ce[2] }, drive: inCar ? { obj: cur.name === 'Oofmobiel' ? oof : cur.obj, /* (2026-12-09) the same engine through a seam: home, trip and town vans are one Oofmobiel */ type: cur.obj.userData.eng || engineFor(cur.obj.userData.model || cur.name), v: B.v, thr: B.thr || 0 } : null });
  }
  lightPool.update(player.position); // the 6 most useful lit room lights near Eddy go into the real ones (js/lightpool.js)
  if (sun.shadow.autoUpdate || (++shadowTick % autoQ.shadowEvery === 0)) { { const c = Math.cos(sunYaw), s = Math.sin(sunYaw), f = kroonDam && kroonDam.on() ? shF.set(kroonDam.O.x, 0, kroonDam.O.z + 17) : player.position; sun.position.set(f.x - 18 * c + 14 * s, 30, f.z + 18 * s + 14 * c); sun.target.position.copy(f); } fitShadowBox(); sun.shadow.needsUpdate = true; } // (the light only moves when its map is redrawn, so shadows never swim)
  if (aeroWorld) aeroWorld.tick(dt);
  clutter.visible = post.mode !== 'simple'; // Simpel: no street clutter (js/richtex.js)
  if (post.mode === 'enhanced') { waterRip.offset.x = (waterRip.offset.x + dt * 0.01) % 1; waterRip.offset.y = (waterRip.offset.y + dt * 0.017) % 1; }
  if (!aeroWorld || !aeroWorld.on) water.material.color.setHSL(0.5, 0.55, 0.2 + Math.sin(performance.now() * 0.001) * 0.01);
  { const t = klok ? klok.label() : ''; if (t !== clockTxt) { clockTxt = t; const c = $('clock'); if (c) c.textContent = t; } } // only when the minute changes (perf audit B5); game time, not the computer's: it sat next to the game's "Donderdag 05:30" (gameplay audit G7)
  // fade houses that stand between the camera and the player (Neon Vice-style cutaway)
  occl.set(camera.position, player.position.clone().add(new THREE.Vector3(0, 1, 0)).sub(camera.position).normalize());
  occl.far = camera.position.distanceTo(player.position);
  occlNear.length = 0; for (const g of fadeables) { const e = g.matrixWorld.elements; if (Math.abs(e[12] - player.position.x) < 45 && Math.abs(e[14] - player.position.z) < 45) occlNear.push(g); } // only the houses near Eddy can stand between him and the camera
  const hits = new Set(), camIn = new Set(); for (const h of occl.intersectObjects(occlNear, true)) { let o = h.object; while (o && !o.userData.fade) o = o.parent; if (o) hits.add(o); }
  { const want = !inside && fiets && fiets.riding() && occl.ray.intersectBox(WH_ROOF_BOX, WH_ROOF_HIT) && occl.ray.origin.distanceTo(WH_ROOF_HIT) < occl.far ? 0.14 : 1; // at the wheel by the shed, the chase cam looked down through the warehouse roof and its east wall at the van: the shed fades like a house (playtest 2026-12-11 D6)
    if (Math.abs(whRoofK - want) > 0.01 || (want === 1 && whRoofK !== 1)) { whRoofK = Math.abs(whRoofK - want) < 0.02 ? want : whRoofK + (want - whRoofK) * Math.min(1, dt * 8); const ms = [corr]; roof.traverse((c) => { if (c.isMesh) ms.push(c.material); }); for (const m of ms) { if (m.transparent !== whRoofK < 1) { m.transparent = whRoofK < 1; m.needsUpdate = true; } m.opacity = whRoofK; m.depthWrite = whRoofK === 1; } } } // (transparent is part of the shader: needsUpdate, or the faded roof still drew opaque)
  for (const g of occlNear) { const e = g.matrixWorld.elements, u = g.userData; if (!u.bb || u.bbx !== e[12] || u.bbz !== e[14]) { u.bb = (u.bb || new THREE.Box3()).setFromObject(g).expandByScalar(0.4); u.bbx = e[12]; u.bbz = e[14]; } if (u.bb.containsPoint(camera.position)) { hits.add(g); camIn.add(g); } } // the camera inside a house (the chase cam backed under a roof at the van's bay): the ray from in there meets only back faces, so the house never faded (playtest 2026-12-11 D6)
  for (const g of fadeables) {
    const tgt = g.userData.cut && g.position.z > player.position.z && g.position.z - player.position.z < 22 && Math.abs(g.position.x - player.position.x) < 30 ? 0 : camIn.has(g) ? 0 : hits.has(g) || (false && g.position.z > player.position.z && g.position.z - player.position.z < 22 && Math.abs(g.position.x - player.position.x) < 30) ? 0.14 : 1; // cut: a row with its back to the camera (js/wijk.js) opens up along the whole stretch Eddy is on; 2026-12-06 it goes fully clear (its shadow stays): a 10% ghost of a whole row read as a smear over the street; a house the camera is inside goes fully clear too: its 14% ghost filled the screen (De Zandwijk's flats, playtest 2026-12-14 C3)
    if (Math.abs(g.userData.fade - tgt) > 0.01) {
      g.userData.fade += (tgt - g.userData.fade) * Math.min(1, dt * 8);
      g.traverse((c) => { if (c.isMesh) { c.material.opacity = g.userData.fade * (c.material.userData.baseOp ?? 1); c.material.depthWrite = g.userData.fade > 0.95 && c.material.userData.baseOp === undefined; } });
    }
  }
  skipHiddenMatrices();
  lodAround(mOn || state.step === 'title' ? null : player.position); // who is further off gets the light body mesh (js/characters.js)
  // the painted city covers the street on the title screen: keep the 3D scene warm with an occasional frame
  if (lucht) { lucht.update(camera, dt); lucht.mesh.rotation.y = sunYaw; } sunYaw *= Math.exp(-dt / 45); // (js/naad.js) a sun turned with the network drifts back over a minute
  if (!warmHold && !(state.step === 'title' && titleCity && titleCity.ready && (++titleSkip % 20))) { rootCull.begin(); post.sun = sun.intensity; try { post.render(scene, camera); } finally { rootCull.end(); } } // off-screen roots skip the render (js/rootcull.js)
  balloons.sync(state.step === 'title' ? null : scene, camera);
}
// (late-game playtest 2026-12-26) the next frame is asked for before this one runs, and an error in a frame costs that frame, not the
// game: tick() used to ask at its very end, so one bad grab by a Naknik froze everything until a reload. The picture is still drawn, and
// each error is reported once, so the tests and the console see it.
const frameOops = new Set();
function nakStep(n, dt, i) { try { return work.update(n, dt, crew.napping(i)); } catch (e) { oops(e); work.reset(n); return false; } } // his errand went wrong: back to his place, the others go on
function loop(ts) {
  requestAnimationFrame(loop);
  try { tick(ts); } catch (e) { oops(e); try { if (!warmHold) post.render(scene, camera); } catch (e2) { oops(e2); } }
}
function oops(e) { const k = String((e && e.stack) || e).slice(0, 300); if (frameOops.has(k)) return; if (frameOops.size < 50) frameOops.add(k); setTimeout(() => { throw e; }); }
camPos.copy(player.position).add(new THREE.Vector3(0, CAM_H[0], CAM_H[1])); camLook.copy(player.position);
updateObjective();
const rivalIn = (id) => { const i = kroonStraat && kroon && kroon.on() ? kroon.distOf(id) : null; return !!(i && kroonStraat.mode(i)); }; // the challenger's men are in the joints of the district they push or hold (js/kroonstraat.js)
const rivalLine = (id) => (rivalIn(id) ? kroon.who().inJoint : null);
mission = initMission({ law: (id) => kLaw(id), gang: (id) => (rivalIn(id) ? kroon.who().id : null), heard: (k, v) => heard(k, v), tod: () => (klok ? klok.tod() : null), tour: () => tutorial.active(), joint: (id) => { for (const [T, act, gang] of [[LAMPAS, 1, 'lampas'], [NOSH, 2, 'noshgey'], [ABD, 3, 'abdavissies'], [PARA, 'P', 'paravim'], [FINAL, 4, 'final'], [HAAG, 'H', 'heeren']]) { const j = T.find((x) => x[1] === id); if (j) return { act, k: j[2], gang }; } return null; }, /* the joint's place in its act: the gang ramp in js/specialists.js (gameplay audit R10); District 1 is in no act */ onEvent: (t, x) => { if (freddy) freddy.onMission(t, x); if (t === 'results') skXp('vechten', 15 + (x && /^S/.test(x.grade || '') ? 10 : 0), 'Raid won.'); if (t === 'results' && x && x.unseen) skXp('sluipen', 3 * x.unseen, 'Unseen kills.'); if (t === 'results' && stats) { stats.add('raids'); stats.add('kos', (x && x.kills) || 0); if (x && /^S/.test(x.grade || '')) stats.add('sGrades'); } if (t === 'results' && vandaag) vandaag.note('raid', x && x.grade); if (t === 'results' && state.lastRaid && brep) brep.raid(state.lastRaid.id, x && x.grade, { vettenburg: LAMPAS.map((j) => j[1]), hipster: NOSH.map((j) => j[1]), dokken: ABD.map((j) => j[1]), zandwijk: PARA.map((j) => j[1]), denkaas: HAAG.map((j) => j[1]) }); }, score, musicOn: () => music.on, skill: skFx, skillXp: skXp, perk: (k) => (woning ? woning.perk(k) : 0) + (k === 'medic' && regulars && regulars.haringOn() ? 2 : 0) /* a broodje haring (js/regulars.js): faster healing this raid */, THREE, scene, camera, player, state, box, cyl, lam, solid, solids, collide, makePerson, animate, toast: (a, b, t, o) => toast(a, b, t, { raid: true, ...(o || {}) }), bannerControls: () => ffocus.bannerControls(), beep, addMoney: mny('buit', 'wapens'),
  neonTube, neonRect, signTex, canvasTex, car, $, maboota, equip, swing, thwack: (pw) => thwack(actx, pw), bubble, say, addInteract, clearPlayerSplats, sun, hemi, canvas,
  tip: (k) => tips.show(k), dialogue: (lines, done) => dialogue(lines, done), choiceOpen: () => choiceOpen, interacting: () => current, // the [E] prompt on screen (the van, a task): E acts on it instead of throwing the weapon // Shooki's tips; the clamp choice must not lose its keys to the mission
  parkTicket: () => garage.addTicket(mission.levelName()), clampVan: () => writeSave(), parkDone: () => garage.parkingDone(), // paid bays (js/garage.js)
  clampChoice: (cb) => { tips.show('clamp'); const tix = garage.ticketSum(); choice('Oofmobiel', `The handhaver left a <b>wheel clamp</b> on the front wheel. Pay at the parking office (W ${garage.CLAMP_FINE + tix}${tix ? ', with your open tickets' : ''}) or get Monteur Mo to cut it off (W ${garage.MO_CLAMP})?`, ['Pay the fine', 'Call Mo', 'Leave it'], (i) => cb(i < 2 && garage.unclamp(i ? 'mo' : 'pay'))); },
  arrived: (i) => razimArrived(i), left: () => { razimLeft(); raidLeft(); }, // Razim sometimes waits by the van (above)
  makeVan: () => oof.clone(true), brand: () => liveryNow(), save: () => writeSave(), kitChanged: () => kitText(), shop: SHOP, streetTargets, streetHit: hitStreetPerson, setBounds: (b) => { BOUNDS.cur = b; }, updateObjective, setArea: (t) => { $('area').textContent = t; }, snapCam: () => window.__sme.snapCam() });
initInput({ parkAsk: () => !!(parkeren && parkeren.asking()), inricht: () => inricht, state, getMission: () => mission, canvas, beep, toast, gfx: post, fonts, slot: activeSlot, toTitle: () => { if (!writeSave()) return false; setSlot(activeSlot()); location.reload(); return true; } }); // back to the title: save, then a fresh start of the page
initMobileUI({ state });
// the drive to the next district (js/rit.js): from the van map once Kipkruidenkwartier is yours
{ const enter0 = mission.enter; mission.enter = (id, o) => { const r = enter0(id, o), vis = !!(o && o.visit); if (r !== null && regulars && !vis) regulars.raidStart(); if (r !== null && freddy && !vis) freddy.onMission('enter', o || {}); /* a visit keeps the haring for the next raid, and Pa doesn't cheer it on */ const tip = () => { if (mission.arriving && mission.arriving()) { setTimeout(tip, 500); return; } tips.show(o && o.heist ? 'heist' : o && o.defend ? 'siege' : o && o.remix ? 'remix' : 'mission'); }; if (!vis) setTimeout(tip, 1600);
  const sTip = (n) => { if (n > 30) return; if (!mission.active || mission.arriving() || !mission.shieldFoes()) { setTimeout(() => sTip(n + 1), 500); return; } tips.show('shield'); }; if (r !== null) setTimeout(() => sTip(0), 1600); /* the first tray-shield level (gameplay audit R10): waits for the floor to be built */ return r; }; } // Shooki's first-time tips (after the joint intro and the van arrival)
// the snelweg politie (js/snelpolitie.js): stats, the fine, and Garage Mo hearing about it (the turbo unlocks in js/garage.js)
function onSnelPolitie(kind, data) {
  if (kind === 'chase') { if (kamer) kamer.fined('a police chase on the snelweg'); if (stats) stats.add('chases'); if (garage.chased()) setTimeout(() => toast('GARAGE MO', rankNow() >= 2 ? '"Heard the stekkerpolitie had you on the snelweg. Come by the garage: I\'ve got something with a turbo."' : '"Heard the politie had you on the snelweg. When you\'re a Kruidenhandelaar, come and see me. I\'ve got something with a turbo."', 6), 14000); }
  else if (kind === 'escape') { if (stats) stats.add('escapes'); }
  else if (kind === 'arrest') { if (cjibPost) cjibPost.issue('arrest', data.fine | 0, `Aanhouding op de snelweg (${data.stars || 1} ★)`); else addMoney(-Math.min(state.money, data.fine | 0), null, 'boete'); if (stats) stats.add('arrests'); if (brep) brep.add('kade', -3, 'arrested on the snelweg'); }
}
// a flitsboete from the snelweg (js/rit.js): the CJIB takes it from the wallet on the spot. A second one within a week costs
// half again, a third and more double; what the wallet can't cover goes to the deurwaarder (lost all the same)
function onFlitsboete(base, kind, F) {
  const v = state.cjib || (state.cjib = { n: 0, day: 0 }), d = econ.ensure().day; if (d - v.day > 7) v.n = 0; v.n++; v.day = d;
  const mul = v.n >= 3 ? 2 : v.n === 2 ? 1.5 : 1, amt = Math.round(scaleFine(base * mul, rankNow()) * (1 - skFx('rdFlits')) / 5) * 5, paid = amt; // Rijden perk Koele kop
  if (cjibPost) cjibPost.issue('flits', amt, `${F && F.over ? F.over + ' km/u te hard' : 'Te hard'} · ${kind === 'bus' ? 'flitsbus' : 'flitspaal'}, snelweg`); else { addMoney(-Math.min(state.money, amt), null, 'boete'); if (stats) stats.add('fines', amt); } if (brep && amt >= 600) brep.add('kade', -1, 'a huge flitsboete'); writeSave(); // (2026-12-05) a letter, not the wallet (js/cjibpost.js)
  return { amt, paid, mul, n: v.n };
}
// (2027-01-01) the cars of the stadsroute drive on through the gate into the street Eddy sees behind it, instead of shrinking away there
// (js/ringweg.js intoStreet). streetAt: is the street behind this gate alive; handIn: take the car in; lentOn: still driving here?
const streetAt = (key) => !!(oofDrive.active && naad && naad.anchor === key && (key === 'home' ? HOME_NECK.on : leven && leven.on && naad.ghost === key));
function handIn(c, key, x, z) {
  const g = c.g, u = g.userData; g.scale.setScalar(1);
  if (key === 'home') {
    if (!u.solid) u.solid = solid(0, 0, 0, 0); if (!u.bubble) { u.bubble = bubble(); g.add(u.bubble); u.bubble.position.set(0, 3, 0); }
    Object.assign(u, { guest: true, lent: true, half: c.half, dir: -1, v: c.vv, vmax: 8, z0: RC - 1.5, hold: false, gone: false, swerve: null, waitObs: 0, blockT: 0, honkT: 0, crashT: 0, hard: 0, progX: undefined, stuckT: 0, shoved: null });
    scene.add(g); g.position.set(x, 0, z); g.rotation.set(0, Math.PI, 0); g.visible = true; traffic.push(g);
  } else { if (!c.lv) c.lv = leven.guest(g); if (!leven.join(c.lv, x, z, c.vv, wijk.seamOf(key))) return false; scene.add(g); }
  c.lent = key; return true;
}
// the cars that left a street while no trip is on: seen from the street, they still drive on (js/ringweg.js idle)
function roadIdle(dt) { const rw = oofDrive.ring(); if (rw && !rw.on) rw.idle(dt, player.position.x, player.position.z); }
const lentOn = (c) => (c.lent === 'home' ? traffic.includes(c.g) : c.lv.on);
const oofDrive = createRit({ seen: (x, z) => streetSeen(x, z), streetAt: (k) => streetAt(k), handIn, lentOn, camLaw: () => kLaw('camera'), leads: (e) => leadsTo(e, wijkOpen, !!(woning && woning.villaOwned())), quarterOpen: (k) => wijkOpen(k), smoke: (g, k) => dents.smoke(g, k), towFee: (k) => garage.towFee(k), failW: () => garage.wearW(garage.FAIL_WEAR), dentW: (n) => garage.wearW(n * garage.DENT_WEAR * (1 - skFx('rdDent'))), tow: (n, why) => garage.tow(n, why), homeDents: (n) => garage.homeDents(n * (1 - skFx('rdDent'))), parMul: () => 1 + skFx('rdPar'), insured: () => garage.insured(), fineMul: () => fineMul(rankNow()), makeHandhaver: () => makeHandhaver(), personSay: (q, t, c, n) => personBubble(q, t, c, n || 'BOA'), cjib: (amt, label) => { if (cjibPost) cjibPost.issue('parkeer', amt, label); else bills.parkFine(amt, label); }, onPolice: onSnelPolitie, onFine: onFlitsboete, makePa: () => makePa(), dialogue: (l, cb) => dialogue(l, cb), pay: (n) => { if (state.money < n) return false; addMoney(-n); return true; }, home: () => arriveHome(), kaasOpen: () => !!(denkaas && denkaas.open()), villaOpen: () => !!(woning && woning.villaOwned()), villaArrive: () => villaArrive(), villaDone: (res) => villaDone(res), airJob: () => (freddy ? freddy.airJob() : null), nightK: () => (klok ? klok.tod().n : 0), onHonk: () => { if (stats) stats.add('flitsers'); }, THREE, scene, player, state, kit, lam, signTex, solid, toast, beep, choice, RC, roadMat: ST.road, isPaused, day: () => econ.ensure().day,
  makeCar: (o) => makeCar(THREE, canvasTex, { ...o, rand: crand }), makeVan: () => oof.clone(true), low: IS_PHONE, makePerson: (look, lazy) => makePerson({ ps2: look, lazy }), camera, passerBy: (seed) => passerBy(seed), animate: (p, v, dt) => animate(p, v, dt),
  get fiets() { return fiets; }, oof, oofSolid, buurt: () => buurt, setBounds: (b) => { BOUNDS.cur = b; }, snapCam: () => window.__sme.snapCam(),
  gateAt: (e, out) => (naad ? naad.gateAt(e, out) : 9), seamGate: (e) => (naad ? naad.seamGate(e) : null), seamArrive: (res) => { if (naad) { naad.arrive(res); syncVans(); } }, // (2026-12-09) js/naad.js
  exit: { get x() { return Math.min(213, WALK.x1 - 3); }, z: RC + 1.5 }, blockedStart: () => !!(mission && mission.active) || !!(fiets && fiets.riding()) });
{ const start0 = oofDrive.start; oofDrive.start = (o) => { // today's weather rides along: wet or frozen roads slide (js/kaasweer.js)
  const g = world ? world.grip() : 1; start0({ grip: g, ...o });
  if (g < 0.95) setTimeout(() => toast(g < 0.6 ? 'SPEKGLAD' : 'GLAD WEGDEK', `${world.weather().icon} ${world.weather().name}: the Oofmobiel slides in the corners. Brake early.`, 3), 400);
}; }
let driveMission = null; // the Lampas mission the drive is heading for (null: a scouting run)
// the day plan (econ.today): a raid takes the whole day, warehouse work and deliveries share one. Sleeping or the PC button ends it.
// (2026-12-06) a refused raid says why in a box you have to click away (a 4 s toast was easy to miss), and how to get to tomorrow
const raidBlock = () => econ.raidWhy();
function raidRefused() {
  const why = econ.raidWhy() || 'Kan pas morgen: a raid takes a whole day.', home = !tripOn() && !(wijk && wijk.active);
  tips.show('day');
  if (state.inDialogue || choiceOpen) { toast('KAN PAS MORGEN', `${why} ${econ.NEXT_DAY}`, 6); return; }
  choice('Eddy Jr.', `${why}<br><small>${econ.NEXT_DAY}</small>`, home ? ['Oké, morgen dan', 'Dag afsluiten now'] : ['Oké, morgen dan'], (i) => { if (i === 1 && endDay()) toast('NIEUWE DAG', `Day ${econ.ensure().day}. A fresh day: the raid can go.`, 3); });
}
function endDay() {
  if (mission.active || tripOn()) return false;
  const idle = state.step === 'free' && !econ.today().plan; // nothing done today: a rest day, once every few days (balance 2026-11-19)
  const done = idle && !!vandaag && vandaag.dayDone(); // week one: Shooki's goals are the day's work (playtest 2027-01-01: both done, and still "not tired yet")
  if (idle && !done && !econ.restOK() && !(garage.ensure().clamp && state.money < garage.MO_CLAMP)) { tips.show('rest'); toast('NOT TIRED YET', `You already had a rest day. Do something first: a delivery run in the Oofmobiel, a Klusbord job, racking pallets, or a raid. Next rest day: day ${econ.restNext()}.`, 5); return false; }
  if (idle && !done) econ.rested();
  econ.endDay(econ.today().plan === 'raid' ? 'recovering' : econ.today().plan || done ? 'asleep' : 'taking a day off'); writeSave(); updateObjective(); if (state.inPC) renderPC(); return true;
}
{ const enter1 = mission.enter; mission.enter = (id, o) => { // every raid but the warehouse defence claims the day
  if (!(o && (o.defend || o.visit))) { if (!econ.canRaid()) { raidRefused(); return null; } econ.startRaid(!!(o && o.remix && !o.heist)); } // a heist keeps the courier cut; a visit to your own joint is no raid: any day, the day plan stays (pt14 d3)
  const r = enter1(id, o); raidIn = r !== null && !(o && (o.defend || o.heist || o.visit)) ? state.raids || 0 : null; return r; // a heist and a siege end their own day
}; }
// a raid or remix left with no results (back to the van, DRIVE HOME from the death screen) still took the day, as a cleared one does: a heist could follow it (pt14 s2)
let raidIn = null;
function raidLeft() { if (raidIn !== null && (state.raids || 0) === raidIn) { if (tutorial.active() && tutorial.at('raid')) state.tut.lost = (state.tut.lost | 0) + 1; /* Shooki has something to say about it (js/guide.js) */ econ.raidLeft(); } raidIn = null; }
// (2026-11-30, open world) a trip is a plan, not a teleport: this sets the destination and the route, Eddy gets in the Oofmobiel
// in the street and drives it onto the A10 himself (OPEN DRIVE below). A joint in Kipkruidenkwartier gets the route to its door.
function startDrive(id = null, wk = null, noRun = false) {
  if (tripOn() || mission.active) return;
  if (id && raidBlock()) { raidRefused(); return; } // (2026-12-06) say "kan pas morgen" before the drive, not at the door
  const k = id ? wijkOf(id) : wk || 'lampas';
  if (id && !k) { wayToJoint(id); return; }
  const j = id && JOINTS.find((x) => x[1] === id);
  oofDrive.start({ van: garage.stats(), from: 'Kipkruidenkwartier', to: j ? j[0] : wijk ? wijk.WIJKEN[k].name : 'Oude Kaaswijk', target: j && j[4], theme: k, run: !id && !noRun, raidId: id, scout: !id && k === 'lampas' && econ.scouting(), mission: id ? mission.LEVELS[id].text.banner[0] + ' is just round the corner.' : null, onDone: (res) => afterDrive(res, id, k) }); }
// (design 2, kaping op de A10) Rij uit on the Klusbord: a trip as to Oude Kaaswijk, with the Lampas truck on the ring (js/kaping.js). It is
// the day's delivery run (o.run, homeDepart); the job is spent whatever happens, the crates go to The Russian's hot list
function kapingGo(j) {
  if (tripOn() || mission.active) return 'Not now: finish what you are doing first.';
  const day = econ.ensure().day;
  oofDrive.start({ van: garage.stats(), from: 'Kipkruidenkwartier', to: `the ${j.truck || 'Lampas'} truck`, theme: 'lampas', run: true, kaping: { spec: j.f || 'lampas' }, // (slice 2: the Noshgey and Abdavissies trucks too, js/kaping.js TRUCKS)
    onDone: (res) => { clearPlayerSplats(); clock.getDelta(); if (res.cancelled) return; const k = res.kaping || { crates: 0, spawned: false };
      if (j.done) { econ.kapingDone(-1, day, k); j.done(k); writeSave(); updateObjective(); return; } // the flower truck (js/kraak.js)
      if (k.lost) heard('krat', { n: k.lost }); if (res.why === 'OPGEPAKT') heard('arrest', {}); else if (k.crates && !k.seized) heard('heet', { n: k.crates, gang: k.name || 'Lampas Logistiek' });
      econ.kapingDone(j.n, day, k); if (k.crates && !k.seized) heists.addHot(k.crates, k.f || 'lampas');
      if (res.why === 'OPGEPAKT') setTimeout(() => toast('BACK AT THE WAREHOUSE', 'An hour on the vluchtstrook with the politie, then the Oofmobiel is allowed home. The fine went to the CJIB.', 3.4), 1600);
      else if (k.crates && !k.seized) setTimeout(() => toast('HOT CRATES', `${k.crates} crates of ${k.name || 'Lampas spice'} in the warehouse: Pandjeshuis Spasibo on the PC buys them now, or wait 3 market days.`, 4.5), 1600);
      writeSave(); updateObjective(); } });
  closePC(); return null;
}
const wijkOpen = (k) => (k === 'almere' ? !!(blokaas && blokaas.almereOpen()) : k === 'pijp' ? true : k === 'bazaar' ? state.step === 'bazaar' || (state.step === 'free' && !tutorial.active()) : k === 'haag' ? !!(denkaas && denkaas.open()) : k === 'air' ? !!(freddy && (freddy.back() || freddy.due())) : k === 'lampas' ? !!state.district1 : k === 'nosh' ? !!state.act1 : !!state.act2);
const PA_DOOR = { x: 31, z: -59.9 }; // Freddy Sr.'s front door on the Komijnstraat (js/pahuis.js)
const makePa = () => makePerson({ ps2: LOOKS.eddySr, headKind: 'sr', shirt: 0x232a40, front: 'sr', pants: 0x4a4a52, shoes: 0x2a2018, belly: 0.6, skin: 0xdc9c82, scale: 0.96 }); // a district opens when the story reaches it
const wijkOf = (id) => { const j = ACT_JOINTS.find((x) => x[1] === id); return !j ? null : HAAG.includes(j) ? 'haag' : PARA.includes(j) ? 'sand' : NOSH.includes(j) ? 'nosh' : ABD.includes(j) || FINAL.includes(j) ? 'docks' : 'lampas'; };
const raidOnFoot = (id, inStreet) => { if (!econ.canRaid()) { raidRefused(); return; } const dc = dailyWanted === id ? dailyChallenge() : null; dailyWanted = null; if (dc && dc.id === id) { mission.enter(id, { remix: dc.remix, onFoot: true, inStreet }); return; } const rx = owns(id) ? remixOf(id) : null; if (rx && rx.retake) { const km = econ.retakeMod(); if (km) rx.mod = km; } mission.enter(id, { ...(rx ? { remix: rx } : {}), onFoot: true, inStreet }); }; // knocked on the joint's door in the open world: straight in, no van drive-in
// what the street talks about (js/wijkgek.js: somebody comes up to Eddy with it within three days)
function heard(k, v) { const b = state.straat && typeof state.straat === 'object' ? state.straat : (state.straat = {}); (b.news = b.news || {})[k] = { ...v, day: econ.ensure().day }; }
// Boer & Bord's trailer (js/kaaskamer.js, js/aanhanger.js): the day's delivery run to Den Kaas, twelve kazen behind the van
function kaasRit(check) { // null | why not
  const why = tripOn() || mission.active ? 'Finish what you are doing first.' : wijk && wijk.active ? 'Go home first: the trailer stands at the warehouse.' : tripPlan && tripPlan.o.trailer ? 'The trailer is on. Take the oprit of the A10 at the end of the kade.'
    : econ.today().plan === 'raid' ? 'Today is a raid day: the van is out. Another day.' : !econ.canDrive() ? "Today's delivery run is done. Tomorrow you can take the trailer." : null;
  if (why || check) return why;
  if (!aanh) aanh = createAanhanger({ THREE, scene, kit, toast, beep, vehicle: () => { const v = fiets && fiets.current; return v && v.obj && v.kind === 'car' ? v : null; } });
  aanh.T.keep = true; aanh.start();
  oofDrive.start({ van: garage.stats(), from: 'Kipkruidenkwartier', to: 'Den Kaas', theme: 'haag', run: true, trailer: true, hud: () => (aanh.on ? `🧀 ${aanh.n}/12` : ''), onEvent: (t) => { if (t === 'start') aanh.T.keep = false; if (t === 'crash') aanh.crash(); },
    onDone: (res) => { const n = aanh.n; aanh.T.keep = false; if (res.cancelled || !res.arrived) aanh.end(); if (res.cancelled) return; if (res.arrived) kamer.kaas(n); afterDrive(res, null, 'haag'); } });
  closePC(); return null;
}
function afterDrive(res, id = null, k = 'lampas') {
  clearPlayerSplats(); clock.getDelta();
  if (res.cancelled) return; // another route was set before Eddy reached the oprit
  if (res.free && res.seam) { writeSave(); updateObjective(); return; } // (2026-12-09) just a drive, no destination: Eddy is wherever he rolled into
  if (res.arrived) {
    if (res.pay) addMoney(res.pay, null, 'verkoop'); state.drives = state.drives || {};
    state.drives.oudvettenburg = Math.min(state.drives.oudvettenburg ?? 1e9, Math.round(res.time));
    econ.driveDone(true);
    if (res.paid && econ.earnVisit()) setTimeout(() => toast('SALES VISIT', `The delivery run took Eddy past the buyers: tonight one of them pays ${Math.round(econ.VISIT_PAY * 100)}% more or takes ${Math.round(econ.VISIT_KG * 100)}% more. Pick one on the Dagrapport, or Eddy calls on the biggest.`, 5), 4800); // a work day sells (gameplay audit T7)
    writeSave();
    if (res.seam) { updateObjective(); return; } // (2026-12-09) rolled through a gate: js/naad.js put Eddy in the town (or on the kade) already
    if (res.air) { updateObjective(); return; } // Schiptagat is part of the A4 drive now: the trip ended at its A4 oprit and Eddy is home (js/rit.js)
    if (wijk) { wijk.enter(k, { target: id, drive: true, speed: res.speed }); return; } // arrived: Eddy rolls into the district, the joint is down the street (js/wijk.js)
    if (id) { mission.enter(id, owns(id) ? { remix: remixOf(id) } : {}); return; }
  } else if (res.why === 'OPGEPAKT') heard('arrest', {}), toast('BACK AT THE WAREHOUSE', 'After an hour on the hard shoulder with the snelweg politie, the Oofmobiel is allowed home. The fine is paid.', 3.4);
  else if (res.why === 'OMGEKEERD') toast('BACK AT THE WAREHOUSE', 'Turned round and back on the kade. The trip can wait.', 3);
  else toast('BACK AT THE WAREHOUSE', 'The Oofmobiel limps home on three wheels.', 3);
  if (res.paid) setTimeout(() => tips.show('day'), 4600); // a delivery run doesn't end the day: Eddy does, by sleeping
  writeSave(); updateObjective();
}
deviceHints();
npcs = initNpcs({ tutorial, THREE, scene, makePerson: (o) => makePS2Person(lookFromPerson(o, HEADS), { scale: o.scale, scene }), addInteract, dialogue, choice, toast, state, econ, player, addMoney: mny('overig', 'overig'), animate, solid, owns, mission, sit, save: () => writeSave(), debrief: (w) => !!(activists && activists.debrief(w)) || !!(blokaas && blokaas.debrief(w)) });
// the kantoor's koffieautomaat (2026-12-06): E for a cup. No crew mood (that is the koffiehoek's, after De Hal); Shooki has an opinion
{ const SHOOKI_COFFEE = ['Bro, the yellow mug is mine. Since 2019.', 'Douwe Kaasberts. Real coffee for real businessmen.', 'Two sugars, bro. Life is bitter enough with the Lampas.', 'Take the blue one, the red one has a crack. I sold the good ones.', 'You make one for me too? Respect. Family.'];
  let cd = 0;
  addInteract({ pos: () => new THREE.Vector3(WH.x0 + 1.15, 0, -18.15), r: 1.1, enabled: () => isInside(player.position) && !state.inDialogue && !mission.active, label: () => 'Koffie · Douwe Kaasberts',
    act: () => { beep(520, 0.12, 'sine', 0.04); setTimeout(() => beep(390, 0.5, 'sawtooth', 0.015), 160); toast('KOFFIE', 'The machine grinds, hisses and gives you a mug of something black and very hot.', 2.4);
      const c = npcs && npcs.CAST.find((q) => q.id === 'shooki'); if (c && c.sat && c.p.visible && performance.now() > cd) { cd = performance.now() + 20000; setTimeout(() => personBubble(c.p, SHOOKI_COFFEE[Math.floor(Math.random() * SHOOKI_COFFEE.length)], '#f2c31a', 'Shooki'), 900); } } }); }
loods = createLoods({ forkExtra: (t, F) => (johan ? johan.forkExtra(t, F) : null), layoutEff: () => (inricht ? inricht.eff() : 1), floorKg: () => (prod ? prod.floorKg() : null), rackLoads: () => (prod ? prod.rackLoads() : null), dressPallet: (g, l) => prod && prod.dressPallet(g, l), tip: (k) => tips.show(k), makeDriver: () => makePerson({ ps2: LOOKS.naknik, headKind: 'nak', shirt: 0xec7d2c, front: 'nak', pants: 0xc45e1a, shoes: 0x3a2a1a, belly: 0.8, skin: 0xe8b890, scale: 0.68, rolled: true }), THREE, scene, box, cyl, lam, canvasTex, signTex, solid, collide, addInteract, player, state, econ, rank: rankNow, addMoney: mny('overig', 'loods'), toast, beep, keys, virt, glyph,
  save: () => writeSave(), setBounds: (b) => { BOUNDS.cur = b; }, snapCam: () => window.__sme.snapCam(), shutter,
  junkDone: () => state.sold.size === junkDefs.length, inWarehouse: () => isInside(player.position), blocked: () => mission.active || tripOn(),
  away: () => mission.active || tripOn(), frozen: () => state.inDialogue || state.inPC || choiceOpen || !!(phone && phone.isOpen),
  hideShelf: (on) => { for (const m of backShelf.meshes) m.visible = !on; backShelf.sol.off = on; backPlug.visible = !on; backPlugSolid.off = on; } });
// ================================================================== JOHAN (js/johan.js): The Letter, the Miata, the forklift
johan = createJohan({ THREE, scene, state, dialogue, toast, beep, save: () => writeSave(), player, loods, solid, addInteract,
  day: () => econ.ensure().day, hour: () => (klok ? klok.hour() : 12), choosing: () => choiceOpen, dockBusy: (h) => !!(goederen && goederen.dockBusy(h)) || (h > 0 && loods.dockFull()), bubble: (p, t) => personBubble(p, t), animate: (p, dt) => animate(p, 0, dt),
  makeJohan: () => makePerson({ ps2: LOOKS.johan, headKind: 'johan', shirt: 0x1e2a4a, front: 'johan', pants: 0x1a1e2a, shoes: 0x6a3a1c, belly: 0, skin: 0xe8bc9c }) });
{ const st = oofDrive.start; oofDrive.start = (o) => st({ ...o, johan: o.jump || o.trailer || o.kaping || o.goud || o.scout ? null : johan.driveCue() }); }
// ================================================================== DEN KAAS (js/denkaas.js): Johan's call, and what opens the town down the A4
denkaas = createDenKaas({ state, day: () => econ.ensure().day, phone: () => phone, dialogue: (l, cb) => dialogue(l, cb), choice: (w, l, o, cb) => choice(w, l, o, cb), toast, save: () => writeSave(), owns, changed: () => updateObjective(), kamer: () => kamer,
  quiet: () => state.step === 'free' && !(state.tut && !state.tut.done) && !state.inDialogue && !choiceOpen && !state.inPC && !mission.active && (!tripOn() || inHaag()) && !transit.busy });
// ================================================================== STATIONS (js/stations.js): Henk's repair table, Willem's inkoop computer
stations = createStations({ THREE, scene, box, cyl, lam, solid, signTex, addInteract, makePerson, naknikLook, drawFace, animate, sit, faces, player, camera, state, econ, loods: () => loods,
  addMoney: mny('overig', 'loods'), toast, beep, dialogue, choice, openPC: (t) => openPC(t), busy: () => !!(mission.active || tripOn()), save: () => writeSave() });
{ const st = oofDrive.start; oofDrive.start = (o) => { const ev0 = o.onEvent; // diesel on the Maandag bill and wear on the van (js/bills.js, js/garage.js)
  return st({ ...o, onEvent: (t, x) => { if (ev0) ev0(t, x);
    if (t === 'start') { const s = vaard && vaard.ensure(); if (s && skFx('rdFuel')) s.drives = (s.drives | 0) + 1; if (!(s && skFx('rdFuel') && s.drives % 4 === 0)) bills.drove(); } // Rijden perk Zuinige voet: every fourth drive no diesel
    else if (t === 'arrive') { garage.addWear((2 + ((x && x.dents) || 0) * 0.12 * (1 - skFx('rdDent'))) * Math.max(0.5, 1 - skFx('rdWear'))); // Rijden: less wear (js/vaardigheden.js)
      const clean = x && !x.dents && !x.bumped, fast = x && x.par && x.t <= x.par; skXp('rijden', 10 + (clean ? 8 : 0) + (fast ? 5 : 0), clean ? 'Not a scratch on the van.' : 'Arrived.'); }
    else if (t === 'wreck') skXp('rijden', 6, 'One of theirs is a wreck.');
    else if (t === 'police' && x && x.kind === 'escape') skXp('rijden', 10, 'Shook off the politie.');
    else if (t === 'fail') { if (x && x.kaping) garage.addWear(2); else if (!(x && x.towed)) garage.failWear(); } // towed home: no drive back to wear it (s3 E4); off the A10 after a kaping: a drive home like any other (design 2)
    else if (t === 'canal') { garage.addWear(8); if (!garage.insured() && state.money >= 450) { addMoney(-450, null, 'auto'); toast('SLEEPDIENST', 'The tow truck wants W 450 for fishing the Oofmobiel out. Van insurance at Garage Mo covers that.', 3); } }
  } }); }; } // Johan may cut the Oofmobiel off, early game
venues = createVenues({ renderer, THREE, scene, box, cyl, lam, canvasTex, signTex, solid, addInteract, player, state, dialogue, choice, toast, beep, addMoney: mny('overig', 'uit'), save: () => writeSave(),
  day: () => econ.ensure().day, makePerson: (look, scale) => makePerson({ ps2: look, scale }), makeNaknik: () => makePerson({ ps2: LOOKS.naknik, headKind: 'nak', shirt: 0xec7d2c, front: 'nak', pants: 0xc45e1a, shoes: 0x3a2a1a, belly: 0.8, skin: 0xe8b890, scale: 0.68, rolled: true }), sit, animate: (p, dt, v) => animate(p, v || 0, dt), passerBy: (seed) => passerBy(seed), makeCar: (o) => makeCar(THREE, canvasTex, o), orders: () => autobestel,
  fiets: () => fiets, politie: () => politie, rank: () => rankNow(), chats: () => chats, stats: () => stats, refresh: () => updateObjective(), busy: () => mission.active || tripOn() || !!(phone && phone.isOpen) }); // the last six: Tryshtahn's story (js/tryshtahn.js)
// the production line in the shed: pallets of vaten, the mixer, the packing table (js/productie.js)
prod = createProductie({ openMeng: () => openPC('meng'), orders: () => orders, skill: skFx, xp: skXp, rank: () => rankNow(), goods: () => goederen, THREE, scene, box, cyl, lam, canvasTex, signTex, solid, addInteract, player, state, econ, loods, toast, beep, glyph, save: () => writeSave(),
  away: () => mission.active || tripOn() || state.step === 'title', pep: (k) => { for (const m of crew.ensure()) if (!m.away) m.mood = Math.min(100, m.mood + k); } });
potjes = createPotjes({ state, econ, loods, rank: rankNow, addMoney: mny('handel', 'loods'), toast, save: () => writeSave(), day: () => econ.ensure().day, cal: (d) => (world ? world.cal(d) : null), onKg: (kg) => { if (top10) top10.sold(kg); },
  vullers: () => naknikim.map((n, i) => (n.userData.jar ? i : -1)).filter((i) => i >= 0).map((i) => { const m = crew.info(i); return m && !m.away ? { tempo: m.tempo || 3, nap: crew.napping(i) } : null; }).filter(Boolean),
  THREE, scene, kit, box, cyl, lam, canvasTex, signTex, solid, hour: () => (klok ? klok.hour() : 12) });
solli = createSollicitanten({ locals: () => brep.applicants(), fire: (i) => letGo(i), extra: () => brep.hireExtra(), state, day: () => econ.ensure().day, rank: rankNow, cap: nakCap, rankCap: () => NAK_BY_RANK[rankNow()] ?? Infinity, homeCap: () => loods.naknikCap(), canHire: () => !!state.table, perNaknik: () => econ.perNaknik(), addMoney: mny('overig', 'personeel'), onHire, fmt: (n) => 'W ' + Math.round(n).toLocaleString('nl-NL'), save: () => writeSave() });
contracten = createContracten({ state, econ, rank: rankNow, addMoney: mny('verkoop', 'personeel'), addRep: (n) => econ.addRep(n), toast, save: () => writeSave(), buurt: (id, d, why) => { if (brep) brep.add(id, d, why); }, canHire: () => !!state.table, onTemp, dropTemps, open: (t) => { if (pcPrograms().some((p) => p.id === t)) kd.open(t); } }); // (T3 option L)
// the Naknikim at work around the shed, the hall and the tent (js/naknikwork.js)
// where the kruidenketels stood (2026-12-06): the weeg- en zeefhoek in the old döner corner, and one by the shed door in De Hal
const weegzeef = createWeegZeef({ scene, solid, spots: [{ x: -13.0, z: -8.4, ry: 0, area: 'shed', on: () => state.table && state.sold.has('doner') }, { x: -1.7, z: loods.hallAt[1] + loods.HALL.z1 - 0.85, ry: Math.PI / 2, area: 'hall', on: () => loods.has('hal') }] });
work = createNaknikWork({ gear: weegzeef, jarRun: () => !potjes || potjes.running(), jarJob: (n) => (potjes ? potjes.jarJob(n) : null), linePosts: () => prod.linePosts(), truckIn: () => !!(goederen && goederen.busyIn()), truckKind: () => (goederen ? goederen.busyKind() : null), orderWork: () => (orders ? orders.work() : 0), orderJob: (n) => (orders ? orders.job(n) : null), orderStart: (W, r) => orders.start(W, r), carry: { ...prod.carry, ...(potjes ? potjes.carry : {}) }, lineBusy: () => prod.lineBusy(), pace: (n) => { const m = crew.info(naknikim.indexOf(n)); return m ? { speed: 0.79 + 0.07 * m.tempo, rest: 1.6 - 0.2 * m.ethic } : null; }, scene, solids, solid, animate, list: () => naknikim, frozen: (n) => (state.inDialogue || state.inPC) && n.position.distanceTo(player.position) < 2.6,
  rooms: () => { const r = [{ x0: WH.x0, x1: WH.x1, z0: WH.z0, z1: WH.z1 }, ...loods.workRooms()], a = goederen && goederen.apron(); if (a) r.push(a); return r; }, // (the pavement too, while a truck unloads at the shed)
  stations: () => {
    const out = [...loods.workStations(), ...prod.stations(), ...(goederen ? goederen.stations() : [])], shelfY = 1.16, shelfZ = WH.z0 + 1.35;
    if (state.table) out.push({ key: 'pileshed', kind: 'pile', area: 'shed', x: -8.45, z: -12.9, fx: -7.5, fz: -12.9, h: 'floor', grab: true });
    for (const [k, sx] of [[0, WH.x0 + 6.4], [1, WH.x0 + 10.3]]) {
      if (k === 0 && loods.has('hal')) continue; // that shelf made way for the door into De Hal
      const ox = (Math.random() - 0.5) * 2.2;
      out.push({ key: 'shelf' + k, kind: 'shelf', area: 'shed', x: sx + ox, z: shelfZ + 0.5, fx: sx + ox, fz: shelfZ - 0.6, h: 'mid', grab: true, store: true, put: new THREE.Vector3(sx + ox, shelfY, shelfZ - 0.2) });
    }
    return out;
  } });
// Inrichten (js/inrichten.js): E at the pin board in the kantoor, or under the board in De Hal
inricht = createInrichten({ THREE, scene, camera, canvas, state, prod, loods, work, solids, player, toast, beep, save: () => writeSave(), paint: whPaint, snapCam: () => window.__sme.snapCam(),
  noGo: [{ minx: OFFICE.x0, maxx: OFFICE.x1 + 0.1, minz: OFFICE.z0, maxz: OFFICE.z1 + 0.1, why: 'in the kantoor' }, { minx: -11.4, maxx: -9.8, minz: -16.3, maxz: -14.85, why: "on Henk's bench" }, { minx: WH.x0, maxx: -12.5, minz: -9.6, maxz: WH.z1, why: 'on the weeg- en zeefhoek' }, { minx: -10.55, maxx: -9.25, minz: -8.6, maxz: WH.z1, why: 'on the spare pallets' }],
  shedRect: { x0: WH.x0, x1: WH.x1, z0: WH.z0, z1: WH.z1 }, hallRect: () => { const [hx, hz] = loods.hallAt, H = loods.HALL; return { x0: hx + H.x0, x1: hx + H.x1, z0: hz + H.z0, z1: hz + H.z1 }; },
  door: (room) => (room === 'hall' ? { x: -4.6, z: loods.hallAt[1] + loods.HALL.z1 - 0.9 } : { x: (WH.doorX0 + WH.doorX1) / 2, z: WH.z1 - 0.7 }),
  noGoHall: () => { if (!orders) return []; const f = (L, why) => ({ minx: Math.min(...L.map((p) => p.x)) - 0.7, maxx: Math.max(...L.map((p) => p.x)) + 0.7, minz: L[0].z - 1.3, maxz: L[0].z + 0.6, why }); return [f(orders.HALL_B, 'where the orders are packed'), f(orders.HALL_D, 'where the orders wait')]; },
  mustReach: (room) => {
    const st = (sp) => prod.standAt(sp), homes = naknikim.filter((n) => n.userData.target && (room === 'shed' ? n.userData.target.z > WH.z0 : n.userData.target.z < WH.z0 && n.userData.target.x > -11)).map((n) => ({ x: n.userData.target.x, z: n.userData.target.z }));
    if (room === 'hall') { const r = [...prod.FEED_SPOTS.map(st), st(prod.OUT_SPOT), ...prod.UIT_SPOTS.map(st), { x: 10, z: -26.6 }, ...(orders ? [...orders.HALL_B, ...orders.HALL_D].map((p) => ({ x: p.sx, z: p.sz })) : []), ...homes]; const L = loods.ensure(); for (let i = 1; i < Math.min(L.racks, 7); i++) { const f = loods.bays[i].front; r.push({ x: f.x, z: f.z + 1.3 }); } return r; }
    const r = [{ x: -8.8, z: -17.9 }, { x: 0.3, z: -16.6 }, ...homes]; if (state.table) r.push(...prod.SHED_SPOTS.map(st), { x: -8.45, z: -12.9 }); if (loods.has('hal')) r.push({ x: -4.6, z: WH.z0 + 0.7 }); return r; } });
addInteract({ pos: () => (inricht.active() ? new THREE.Vector3(0, -99, 0) : loods.inside() ? new THREE.Vector3(loods.hallAt[0] + 1.0, 0, loods.hallAt[1] - 1.6) : new THREE.Vector3(-9.1, 0, WH.z0 + 1.0)), r: 1.3,
  enabled: () => !inricht.active() && (loods.inside() || isInside(player.position)) && !state.inDialogue && inricht.PIECES.some((q) => q.here(loods.inside() ? 'hall' : 'shed')),
  label: () => `Inrichten · place the machines (${Math.round((inricht.eff() - 1) * 100) >= 0 ? '+' : ''}${Math.round((inricht.eff() - 1) * 100)}% kilos)`, act: () => inricht.open(loods.inside() ? 'hall' : 'shed') });
// (2026-11-30, open world) the two homes have front doors again, out in the streets: the Bovenwoning above Bakkerij Komijn on
// the Komijnstraat, the Grachtenpand on the kade in Uitjesbuurt. No more Home button in the van.
HOME_DOORS[1] = { x: -38.5, z: -60.42, facade: true, stand: { x: -38.5, z: -59.7 }, face: 0 };
HOME_DOORS[2] = { x: -262, z: -6.42, facade: true, stand: { x: -262, z: -5.7 }, face: 0 };
woning = createWoning({ kit, calm: () => calmOK('tip'), villaOut: () => villaOut(), paper: { ok: () => UNLOCK.krant.ok(), unread: () => world.unread(), open: () => openPC('krant') }, placeKluis: (x, z) => mission.placeKluis(x, z), endDay: () => endDay(), hokDoor: (open) => { hokDoorSolid.off = open; hokDoor.leaf.visible = !open; hokDoor.pl.material.map = open ? hokDoor.plOpen : hokDoor.plShut; hokDoor.pl.material.needsUpdate = true; },
  vanStand: () => ({ x: oof.position.x, z: oof.position.z + 1.9 }), THREE, scene, box, cyl, lam, canvasTex, signTex, solid, solids, addInteract, player, state, econ, addMoney: mny('overig', 'woning'), toast, dialogue, choice, beep, music, repaint,
  save: () => writeSave(), setBounds: (b) => { BOUNDS.cur = b; }, openPC: (tab) => openPC(tab), doors: HOME_DOORS,
  snapCam: () => { const inH = roomCam(), k = inH ? [inH.camHeight(), inH.camHeight() * 0.43] : [CAM_H[0], CAM_H[1]], f = inH ? inH.camFocus(player.position) : player.position.clone(); camPos.copy(f).add(new THREE.Vector3(0, k[0] * zoom, k[1] * zoom)); camLook.copy(f).setY(0.8); }, inWarehouse: () => isInside(player.position), blocked: () => mission.active,
  busy: () => state.inDialogue || state.inPC || choiceOpen || mission.active || tripOn() || state.step === 'title' || !!(phone && phone.isOpen),
  extraPerk: (k) => (kaaskorf ? kaaskorf.extraPerk(k) : 0), chain: () => !!(kaaskorf && kaaskorf.chain()), accMenu: () => kaaskorf && kaaskorf.accMenu(), hasAcc: () => !!(kaaskorf && kaaskorf.ITEMS.some((it) => it.slot !== 'pak' && kaaskorf.owns(it.id))) }); // (De Kaaskorf: glasses, watch, gold)
woning.loaded();
// (2026-12-26) Vaardigheden: five skills that grow by doing, a perk pick at levels 3, 6 and 9, capped by the rank (js/vaardigheden.js)
vaard = createVaardigheden({ state, rank: () => rankNow(), day: () => econ.ensure().day, toast, beep, choice, save: () => writeSave(), calm: () => calmOK('tip'), held: () => tutorial.active() || !!(guide && guide.on()),
  busy: () => state.inDialogue || state.inPC || choiceOpen || mission.active || tripOn() || state.step === 'title' || !!(phone && phone.isOpen) || !!(woning && woning.pending() > 0) });
{ const start0 = oofDrive.start; oofDrive.start = (o) => { const ev0 = o.onEvent; o = { ...o, onEvent: (t, x) => { if (ev0) ev0(t, x); if (freddy) freddy.driveEvent(t, x); } }; const r = start0(o); /* Pa in the passenger seat */ setTimeout(() => tips.show('drive'), 1200); if (oofDrive.active) { $('area').textContent = `KAASLAND · ${o.free || !o.to ? 'ONDERWEG' : 'NAAR ' + String(o.to).toUpperCase()}`; tripArea = true; } return r; }; } // out of a town over its seam nothing renamed the label: "DE PEPERPIJP" on the S110 by home (playtest 2026-12-14 s4 D2)
const wk = createWhatsKaas({ state, beep });
phone = initPhone({ wk, calm: () => calmOK('call'), chatItem: (id) => chats.wkItem(id), onRazimText: (k) => chats && chats.razimTopic(k), razWin: () => razWin(), razWeekend: () => razWeekend(), meet: { asked: () => (razmeet ? razmeet.asked() : null), answer: (k) => (razmeet ? razmeet.answer(k) : null), calm: () => !!(razmeet && razmeet.calm()) }, clock: () => (klok ? klok.label() : ''), henkContact: () => (henk ? henk.contact() : null), extraContacts: () => [...(chats ? chats.extraContacts() : []), ...(mcwey ? mcwey.extraContacts() : []), ...(blokaas ? blokaas.extraContacts() : []), ...(cjibPost ? cjibPost.extraContacts() : [])], extraScreens: (ctx) => ({ kaasmeister: () => cjibPost.phoneScreen(ctx), ...(henk ? henk.screens(ctx) : {}), blokaas: () => blokaas.phoneScreen(ctx), blokaasSms: () => blokaas.smsScreen(ctx), ...(mcwey ? mcwey.screens(ctx) : {}), ...(chats ? chats.screens(ctx) : {}) }), freddyCall: () => freddy && freddy.onCall(), freddyMissed: () => freddy && freddy.onMissed(), freddyBack: () => !!(freddy && freddy.back()), freddyChat: () => freddy && freddy.chat(), tip: (k) => tips.show(k), state, econ, dialogue, choice, toast, beep, addMoney: mny('overig', 'boete'), busy: () => state.inDialogue || state.inPC || choiceOpen || mission.active || (tripOn() && !(denkaas && denkaas.calling() && inHaag())) || state.step === 'title', met: (id) => npcs.met(id), inspectorFine: () => garage.inspectorFine(), hasLuik: () => garage.has('luik'), save: () => writeSave() });
vbel = createVoorraadbel({ state, econ, crew, phone: () => phone, dialogue, choice, toast, faces, drawFace, openPC: (t) => openPC(t, 'pc'), busy: () => state.inDialogue || state.inPC || choiceOpen || mission.active || tripOn() || state.step === 'title', save: () => writeSave() });
mcwey = initMcwey({ wk, hour: () => (klok ? klok.hour() : 12) % 24, clock: () => (klok ? klok.label() : ''), state, econ, dialogue, choice, toast, beep, busy: () => state.inDialogue || state.inPC || choiceOpen || mission.active || tripOn() || state.step === 'title', met: (id) => npcs.met(id), phone: () => phone, pass: (h) => klok && klok.pass(h), tip: (k) => tips.show(k), save: () => writeSave() });
chats = createChats({ state, econ, wk, beep, toast, met: (id) => npcs.met(id), phone: () => phone, clock: () => (klok ? klok.label() : ''), save: () => writeSave(),
  busy: () => state.inDialogue || state.inPC || choiceOpen || mission.active || tripOn() || state.step === 'title', razimText: (l) => phone.razimText(l), razWin: () => razWin(), meet: (k) => (razmeet ? razmeet.answer(k) : null),
  freddyBack: () => !!(freddy && freddy.back()), freddyChat: () => freddy && freddy.chat(), nabilLine: () => (nabilStory ? nabilStory.phoneLine() : ''),
  order: () => { const e = econ.ensure(); if (e.phoneOrder || e.phoneDay === e.day) return null; const kg = [5, 6, 8, 10][Math.floor(Math.random() * 4)]; econ.phoneOrder(kg); e.phoneDay = e.day; return `${kg} kg Kip Shoarma for Hakan. Shooki drops it off at the next market day: keep enough in stock (Dagrapport).`; } });
nabilStory = createNabil({ state, econ, klok: () => klok, phone: () => phone, chats: () => chats, dialogue, choice, toast, beep, addMoney: mny('lening', 'lening'), save: () => writeSave(), route: () => { if (buurt) buurt.setPoint((JS.doorX0 + JS.doorX1) / 2, JS.z1 + 0.4, 'Shoarma Schmatzel'); },
  busy: () => state.inDialogue || state.inPC || choiceOpen || mission.active || tripOn() || state.step === 'title' || isPaused() || !!(hub && hub.isOpen()) });
if (faces) { faces[MCW_NAME] = null; const im = new Image(); im.onload = () => { faces[MCW_NAME] = MCW_IMG; }; im.src = MCW_IMG; }
freddy = createFreddy({ airport: (job) => !!(wijk && job && wijk.enter('air', { job, drive: true })), paHouse: () => { if (buurt) buurt.setPoint(PA_DOOR.x, PA_DOOR.z, "Pa's huis"); }, state, econ, dad, dadSolid, player, animate, dialogue, choice, toast, beep, addMoney: mny('overig', 'overig'), save: () => writeSave(), objective: () => updateObjective(), phone: () => phone, drive: () => oofDrive, van: () => garage.stats(), afterDrive: () => { clearPlayerSplats(); clock.getDelta(); },
  klok: () => klok, weather: () => (world ? world.weather() : null), // (2026-12-07) Pa at home talks about the hour and the weather
  busy: () => state.inDialogue || state.inPC || choiceOpen || mission.active || tripOn() || state.step === 'title' || !!(phone && phone.isOpen) || isPaused(),
  hidden: () => state.step === 'title' || mission.active || tripOn() || !!(woning && woning.inside()) || !!(pahuis && pahuis.inside()) || !!(henk && henk.inside()) });
activists = createActivists({ keepOut, bell: ringBell, knock: (vx, vz, up) => bump(vx, vz, up), indoors: () => isInside(player.position) || !!(loods && loods.inside()) || !!(woning && woning.inside()),
  money: () => state.money, addMoney: mny('overig', 'boete'), pass: (h) => klok && klok.pass(h), rep: (n, why) => brep && brep.add('kade', n, why), fact: (k, data) => world && world.note(k, data),
  flash: () => { const f = $('hitFlash') || Object.assign(document.body.appendChild(document.createElement('div')), { id: 'hitFlash' }); f.style.cssText = 'position:fixed;inset:0;background:radial-gradient(transparent 45%, rgba(200,20,20,.55));opacity:1;pointer-events:none;transition:opacity .45s;z-index:39'; requestAnimationFrame(() => requestAnimationFrame(() => { f.style.opacity = '0'; })); },
  scene, lam, box, passerBy, personBubble, animate, player, dad, state, econ, folk, addInteract, dialogue, choice, toast, beep, save: () => writeSave(),
  freddy: () => freddy, phone: () => phone, metShooki: () => npcs.met('shooki'), inspectorDue: () => garage.inspectorDue(),
  ready: () => state.step === 'free' && !(state.tut && !state.tut.done),
  busy: () => state.inDialogue || state.inPC || choiceOpen || mission.active || transit.busy || tripOn() || state.step === 'title' || !!(phone && phone.isOpen) || isPaused(), // nothing new on the pavement behind a loading cover: it would land in the raid
  hidden: () => state.step === 'title' || mission.active || tripOn() || !!(woning && woning.inside()) });
cjibPost = createCjibPost({ THREE, scene, state, day: () => econ.ensure().day, addMoney: mny('overig', 'boete'), toast: (t, h, d) => toast(t, h, d), beep, dialogue: (l, cb) => dialogue(l, cb), choice: (w, l, o, cb, c) => choice(w, l, o, cb, c), addInteract, save: () => writeSave(),
  stats: (amt) => { if (stats) stats.add('fines', amt); }, weekday: (d) => (world ? world.cal(d).wdName : 'dag ' + d), busy: () => state.inDialogue || choiceOpen || mission.active || tripOn() });
{ const i0 = cjibPost.issue; cjibPost.issue = (kind, amt, label) => { kamer.fined(kind === 'flits' ? 'a speeding fine' : kind === 'parkeer' ? 'a parking fine' : 'a letter from the CJIB'); return i0(kind, amt, label); }; } // Orde & Netheid (js/kaaskamer.js)
blokaas = createBlokaas({ letter: (n, l) => cjibPost && cjibPost.issue('blokaas', n, l), fine: (n) => scaleFine(n, rankNow()), scene, lam, box, passerBy, personBubble, animate, player, dad, state, econ, folk, addInteract, dialogue, choice, toast, beep, signTex, save: () => writeSave(),
  solid, addMoney: mny('buit', 'boete'), money: () => state.money, rank: () => rankNow(), fact: (k, data) => world && world.note(k, data), wijk: () => wijk,
  route: (x, z, label) => { if (!buurt) return; if (x == null) buurt.clearRoute(); else buurt.setPoint(x, z, label); },
  busyAway: () => state.inDialogue || state.inPC || choiceOpen || mission.active || !!(phone && phone.isOpen) || isPaused(), // in a district (tripOn) Eddy can still talk
  freddy: () => freddy, phone: () => phone, metShooki: () => npcs.met('shooki'), inspectorDue: () => garage.inspectorDue(), activistsHere: () => !!(activists && activists.state().here && !activists.state().gone),
  ready: () => state.step === 'free' && !(state.tut && !state.tut.done),
  busy: () => state.inDialogue || state.inPC || choiceOpen || mission.active || transit.busy || tripOn() || state.step === 'title' || !!(phone && phone.isOpen) || isPaused(), // nothing new on the pavement behind a loading cover: it would land in the raid
  hidden: () => state.step === 'title' || mission.active || tripOn() || !!(woning && woning.inside()) || !!(pahuis && pahuis.inside()) || !!(henk && henk.inside()) });
// Shooki's guided tutorial (js/guide.js): click-through cards that point at the thing to click or the place to go
{
  const V = (x, z, y = 1.6) => new THREE.Vector3(x, y, z);
  const at = (o) => (o && o.position ? o.position.clone().setY(o.position.y + 1.9) : null);
  const castPos = (id) => { const c = npcs && npcs.CAST.find((x) => x.id === id); if (c && c.p.visible) return V(c.p.position.x, c.p.position.z, 2.1); const p = c && c.pos(); return p ? V(p[0], p[1], 2.1) : null; }; // where he really stands (he may be mid-walk)
  const pcReady = () => state.inPC && pcMode === 'pc' && $('pc').style.display === 'block' && !kd.booting;
  const L = lessons({ state, tutorial, money: () => state.money,
    near: (v, r) => !!v && Math.hypot(v.x - player.position.x, v.z - player.position.z) < r,
    pcReady, tab: (id) => pcReady() && pcTab === id && kd.winOpen,
    icon: (label) => { const e = [...document.querySelectorAll('#pcicons .icon')].find((e) => e.textContent.toLowerCase().includes(label.toLowerCase())) || null;
      // phones open every window maximised, right over the desktop: show the desktop so the ring is on the icon, not on the window's title bar
      if (e && pcReady() && kd.winOpen) { const r = e.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (hit && $('pcwin').contains(hit)) kd.showDesktop(); }
      return e; },
    q: (sel, up = 0) => { let e = document.querySelector(sel); for (let k = 0; e && k < up; k++) e = e.parentElement; return e; },
    row: () => { const b = document.querySelector('#winbody [data-buy]'); return b ? b.closest('tr') : null; },
    stockCell: () => { const b = document.querySelector('#winbody [data-sellst]'); return b ? b.closest('td') : null; },
    table: (t) => [...document.querySelectorAll('#winbody table.list')].find((e) => e.textContent.includes(t)) || null,
    cell: (t) => [...document.querySelectorAll('#winbody td')].find((e) => e.textContent.includes(t)) || null,
    canRaid: () => !econ.raidWhy(), ordered: () => econ.ensure().inbound.length > 0, canOrder: () => { const r = econ.orderPlan(); return r.lines.length > 0 && state.money >= r.cost; }, stockKg: () => Math.round(Object.values(econ.ensure().stock).reduce((a, k) => a + k, 0)), wantKg: () => Object.values(econ.wants()).reduce((a, k) => a + k, 0),
    noHire: () => state.naknik >= nakCap() || !solli.pool().some((x) => !x.hired && state.money >= solli.feeOf(x)),
    home: () => !(wijk && wijk.active), junkLeft: () => junkDefs.length - state.listed.size, isInShop: () => isInShop(player.position), isInJoint: () => isInJoint(player.position), inVan: () => !!(fiets && oofVeh && fiets.current === oofVeh),
    pos: {
      dad: () => (dad.visible ? at(dad) : null), desk: () => V(-8.8, -19.2, 2.4), door: () => V((PS.doorX0 + PS.doorX1) / 2, PS.z1 + 0.4, 2.6),
      naknik: () => (naknikim[0] && naknikim[0].visible ? at(naknikim[0]) : null), schmatzel: () => at(schmatzel), jointDoor: () => V((JS.doorX0 + JS.doorX1) / 2, JS.z1 + 0.4, 2.6),
      russian: () => at(russian), oof: () => at(oof), shooki: () => castPos('shooki'), joop: () => castPos('joop'),
      junk: () => { const left = junkDefs.filter((j) => !state.listed.has(j.id) && j.group.visible); left.sort((a, b) => Math.hypot(a.x - player.position.x, a.z - player.position.z) - Math.hypot(b.x - player.position.x, b.z - player.position.z)); return left[0] ? V(left[0].x, left[0].z, 1.9) : null; },
    } });
  const pv = new THREE.Vector3();
  guide = createGuide({ state, beep, save: () => writeSave(), current: L.current, pcHint: L.pcHint, label: L.label, count: L.count, pcReady,
    hidden: () => state.step === 'title' || state.inDialogue || choiceOpen || mission.active || tripOn() || isPaused() || !!(phone && phone.isOpen) || !!(ochtend && ochtend.isOpen()) || (state.inPC && $('pc').style.display === 'block' && kd.booting) || !!(woning && woning.inside()),
    project: (v) => { pv.copy(v).project(camera); return { x: (pv.x + 1) / 2 * innerWidth, y: (1 - pv.y) / 2 * innerHeight, behind: pv.z > 1 }; },
    onSkip: () => { tutorial.skipAll(); updateObjective(); tips.again(state.step === 'talk' ? 'start' : 'step:' + state.step); } }); // skipped: Shooki's corner tip for this moment instead
}
// test hooks: __sme.startLevel('kroketkade') jumps into a mission (skips Chapter 0), __sme.own('spekbuurt', 'kroketkade') marks territories owned
const startLevel = (id) => { if (!['russian', 'free'].includes(state.step)) state.step = 'free'; if (!state.kit.includes('maboota')) giveMaboota(); closePC(); mission.enter(id); };
const ownTerritories = (...ids) => { for (const id of ids) mission.setOwned(id); updateObjective(); writeSave(); };
vandaag = createVandaag({ needSpice: () => econ.recipePlan(true).lines.length > 0, potjes: () => potjes, state, econ, rank: () => rankNow(), tutorial: () => tutorial.active(), unlocked: (t) => (UNLOCK[t] ? UNLOCK[t].ok() : true) && onDesk(t), klusOpen: () => !!winkels && Object.keys(winkels.JOBS).some((b) => !((state.winkels || {}).jobs || {})[b]),
  rep: (id) => brep.get(id), wear: () => garage.ensure().wear, owing: () => bills.owing(), addMoney: mny('buit', 'overig'), addRep: (n) => { econ.addRep(n); /* through addRep: the rank-up toast and the story gate (T1 A3; it wrote e.rep directly) */ if (n === 5 && stats) stats.add('goals'); }, toast, beep, save: () => writeSave(),
  isTouch: () => document.body.classList.contains('touch'), extra: () => (verhaal ? `<div class="vd-story">${verhaal.line(true)}</div>` : '') + (top10 ? top10.vandaagHTML() : ''),
  hidden: () => state.step === 'title' || state.inDialogue || choiceOpen || state.inPC || mission.active || tripOn() || isPaused() || !!(phone && phone.isOpen) || (buurt && buurt.isOpen()) });
const TAB_NEW = { kamer: 'De Kaaskamer: Den Kaas votes on spice every second Donderdag. Who is with you, and what it brings.', potjes: "Eddy's Potjes: put your blends in jars and get them onto the shelves of Kaasland's supermarkets. Build the Potjeslijn in De Overkapping first.", wijzer: 'The Wegwijzer: how the whole trade fits together, with your own numbers, and what to do next.', garage: 'Garage Mo: trade up the Oofmobiel, fit add-ons, and get the wear fixed.', werk: 'The Werkplaats: buy broken machines, fix them up and sell them on.', krant: 'Krant voor het Kaasvolk: the weather, the market and the street, every morning.',
  plan: 'The Plannenbord: night jobs on rival joints, quiet ones and loud ones.', bills: 'Rekeningen: what Maandag will cost you, and any open bills.', rep: 'Buurten: what each neighbourhood thinks of you, and what that changes.',
  beurs: 'The Kruidenbeurs: buy spice for the Naknikim to mix. Prices move every day.', meng: 'The Mengkamer: which blend the Naknikim mix.', rapport: 'The Dagrapport: what the clients paid, and how the gangs feel about you.',
  jobs: 'The Klusbord: delivery jobs for a bit of extra cash.', ideas: 'The Ideeënboek: every trick you learn from the street.', woning: 'Your woning: furniture, outfits and knacks.', loods: 'De Loods: build the warehouse out, step by step.', buurt: 'The Buurtkaart: every shop on the block, and when it is open.' };
const tabOpen = (id) => (!pcHidden.includes(id) || state.table) && (id !== 'potjes' || !!(potjes && potjes.visible())) && (id !== 'tender' || !!(contracten && contracten.visible())) && (id !== 'kamer' || !!(kamer && kamer.visible())) && tutorial.showTab(id) && onDesk(id) && !(UNLOCK[id] && !UNLOCK[id].ok());
let unlockT = 0;
let pchT = 0;
function checkUnlocks(dt) { // a PC program that just opened up gets a card with "Laat zien" (js/hub.js)
  if ((pchT += dt) > 0.6) { pchT = 0; if (state.inPC && pcMode === 'pc' && kd.winOpen && pcHelp && $('pc').style.display === 'block') pcHelp.decorate($('winbody'), pcTab); }
  if ((unlockT += dt) < 2 || state.step !== 'free' || tutorial.active()) return; unlockT = 0;
  const now = Object.keys(TAB_NEW).filter(tabOpen);
  if (!Array.isArray(state.seenTabs)) { state.seenTabs = now; return; } // an older save: what's open already is not news
  for (const id of now) if (!state.seenTabs.includes(id)) { state.seenTabs.push(id); hub.unlocked(id, pcHelp ? pcHelp.unlockHTML(id, TAB_NEW[id]) : TAB_NEW[id], KD_ICONS[id] || ''); }
}
function dueToday() { // what the day strip and Overzicht say is coming
  const out = [], e = econ.ensure(), d = e.day, c = world ? world.cal() : null;
  if (winkels && c) { const reg = winkels.regulars().filter((b) => winkels.JOBS[b].wd === (c.wd + 1) % 7); if (reg.length) out.push(`tomorrow ${reg.length} vaste klant${reg.length > 1 ? 'en collect' : ' collects'}`); }
  const tr = e.inbound.filter((o) => o.day === d + 1).reduce((a, o) => a + o.kg, 0); if (tr) out.push(`truck tomorrow: ${tr} kg`);
  if (bills) { const owe = bills.owing(); if (owe) out.push(`open bills W ${owe.toLocaleString('nl-NL')}`); else if (c && c.wd === 6 && state.table) out.push(`Maandag: bills ~W ${bills.items().reduce((a, x) => a + x.amt, 0).toLocaleString('nl-NL')}`); }
  if (garage.ensure().clamp) out.push('wheel clamp on the van'); else if (garage.ensure().wear >= 60) out.push('the van rattles: Garage Mo');
  if (garage.inspectorDue && garage.inspectorDue()) out.push('the tax inspector is coming');
  return out;
}
function goalSpot(id) { // where a Vandaag goal happens on the street
  const pc = { x: -8.8, z: -15.4, name: 'the Kaasdows pc' };
  if (['order', 'buy', 'mix', 'mixn', 'lever', 'full', 'haggle', 'bills', 'repair'].includes(id)) return pc; // mix/deliver goals: the Mengkamer and Dagrapport are on the pc (gameplay audit G3)
  if (id === 'rit' || id === 'dag') return { x: oof.position.x, z: oof.position.z + 2.4, name: 'the Oofmobiel' };
  if (id === 'rack') return { x: -4.6, z: -20.5, name: 'the racks in De Loods' };
  const wd = world ? world.cal().wd : 0, open = bfolk.folk.filter((f) => f.b.open.includes(wd));
  if (id === 'klus') { const k = open.find((f) => winkels.JOBS[f.biz] && !((state.winkels || {}).jobs || {})[f.biz]); return k ? { biz: k.biz } : null; }
  if (id === 'talk' && open.length) { const k = open.slice().sort((a, b) => a.p.position.distanceTo(player.position) - b.p.position.distanceTo(player.position))[0]; return { biz: k.biz }; }
  return null;
}
// ------------------------------------------------------------------ story mode (js/verhaal.js)
// The opening scene of each chapter, after its chapter card. Pa says what is at stake; Eddy keeps him honest.
const STORY_SCENES = {
  lampas: [['Freddy Sr.', 'Oude Kaaswijk. My old streets, jongen. Every grillroom on those canals bought from me. Thirty years.'], ['Freddy Sr.', 'Then the Lampas came with their cardboard spice, half flour, half sawdust, and the joints let me go one by one. Frayers, all of them.'],
    ['Eddy Jr.', 'So we take them back.'], ['Freddy Sr.', 'Freddy\'s Rule Number One: you do not take a street, you take a joint. Then the next one. Frietwijk first, it is the door to the rest.'], ['Freddy Sr.', 'And when you are halfway, go and see Ome Joop on his bench. He kept my notebook. He gives a page only to a man people talk about.']],
  nosh: [['Freddy Sr.', 'The Lampas are finished. FINISHED. Come here, let me kiss you. ...On the forehead, Ahaval, I am your father.'], ['Eddy Jr.', 'And now? Pa, where is the recipe? You said every faction wants it.'],
    ['Freddy Sr.', 'Across the river, on Hipsterheuvel. The Noshgey Kariot. Oat-milk people. They sell my paprika in a glass jar with a wooden spoon and call it "artisanal". Three times the price.'], ['Freddy Sr.', 'My first notebook page went missing the same winter I lost my last joints over there. The street says Goeroe Granola keeps it in his greenhouse at Speltpolder. Get it back.'],
    ['Eddy Jr.', 'Then I need more spice than one warehouse can mix. Hipsterheuvel is big.'], ['Freddy Sr.', 'Now you talk like a trader. So first BE one: a Kruidenhandelaar, with De Hal built behind the shed. The Noshgey laugh at a man with one shed.'], ['Freddy Sr.', 'Then Joppiehaven, the marina. That is where their boats come in.']],
  abd: [['Eddy Jr.', '"De Gouden Mix begint waar de schepen aanleggen." It starts where the ships come in. Pa, that is the docks.'], ['Freddy Sr.', '...The docks. De Duistere Dokken. The Abdavissies.'],
    ['Freddy Sr.', 'Listen to me, jongen. The Lampas are clowns and the Noshgey are children. De Abdavis is neither. Everything that comes into Kaasland from outside comes through his cranes.'], ['Eddy Jr.', 'You are scared of him.'],
    ['Freddy Sr.', 'I am scared of nobody. I am... careful. In 1994 I went to the docks to talk business. I came home without an empire.'], ['Freddy Sr.', 'On the docks they do not open the door for a nobody. Be a Kruidenbaron first. Then Komijnkade, and find out what he knows.']],
  molen: [['Freddy Sr.', 'Thirty years I thought the Lampas beat me. Cardboard spice and cheap prices. I thought I got old.'], ['Freddy Sr.', 'It was Gerrit. My partner. My best man. He sold my joints to De Abdavis one by one and drank coffee with me every Sunday.'],
    ['Eddy Jr.', 'And the recipe?'], ['Freddy Sr.', 'De Gouden Molen. The windmill on the island. I hid it there in \'94, the night before the docks. I told one man where. One.'], ['Freddy Sr.', 'Go to the island, Eddy. If Gerrit is there, and he will be there, you tell him Freddy sends his regards. Then bring my recipe home.']],
};
// The closing scene of each chapter, after the boss. Oom Gerrit, Pa's old partner, is seeded in Hoofdstuk 1, his gold waistcoat
// turns up in Hoofdstuk 2, his name in De Abdavis's files in Hoofdstuk 3, and he waits in the mill in Hoofdstuk 4.
const STORY_CLOSE = {
  lampas: [['Eddy Jr.', 'Jan van Kaas said something before he went down, Pa. "We only did what we were paid for."'], ['Freddy Sr.', 'Paid? The Lampas? Those Efes could not organise a frikandel. Who paid them?'],
    ['Eddy Jr.', 'He did not say. Only that the money came from over the river.'], ['Freddy Sr.', '...Hipsterheuvel.'],
    ['Oom Gerrit', 'Freddy! And little Eddy! Not so little any more. I read it in the Krant: the Lampas are finished. Your father was never this good, jongen.'], ['Freddy Sr.', 'GERRIT! Ha! Thirty years and still the gold waistcoat. Eddy, this is Oom Gerrit. My partner. He held you on his knee.'],
    ['Oom Gerrit', 'And you threw up on my waistcoat. Listen, Eddy: if your father ever tells you where he hid that famous recipe, you come to your uncle first, ja? Old men forget things. I do not.'], ['Eddy Jr.', '...Sure, Oom Gerrit.']],
  nosh: [['Eddy Jr.', 'It was in Goeroe Granola\'s greenhouse, under the wheatgrass. A page from your notebook, Pa. "De Gouden Mix begint waar de schepen aanleggen."'], ['Freddy Sr.', 'My handwriting. I wrote that in \'94. How did a man in sandals get my notebook?'],
    ['Eddy Jr.', 'He said they bought it. From a gentleman from the docks, together with your last joints on Hipsterheuvel. A gentleman in a gold waistcoat.'], ['Freddy Sr.', '...Lots of men wear gold.'], ['Eddy Jr.', 'Pa.'],
    ['Freddy Sr.', 'Freddy\'s Rule Number One: you follow the page, not the waistcoat. The page says the docks. So: the docks.']],
  abd: [['Eddy Jr.', 'De Abdavis kept everything, Pa. Every Lampas joint and every Noshgey joint that dropped you, he paid for. Look at the invoices.'], ['Freddy Sr.', 'Signed "G.". ...And this photo. De Abdavis on his boat, 1994. And next to him...'],
    ['Eddy Jr.', 'The gold waistcoat.'], ['Freddy Sr.', 'Gerrit.']],
  molen: [['Freddy Sr.', 'Is that it? Is that my handwriting? ...It is. Saffraan from the pier, komijn from the dock, and the one thing the Noshgey grow and never sell.'], ['Eddy Jr.', 'And Oom Gerrit?'],
    ['Freddy Sr.', 'Gerrit is in the river, holding on to a windmill sail and shouting for his lawyer. Let him shout.'], ['Freddy Sr.', 'Come here, jongen. Freddy\'s Rule Number One. The real one, the only one I never told you: family first. The rest is spice.'],
    ['Freddy Sr.', 'Now. A pita on the house. And then we mix De Gouden Mix together, you and me, like it should have been thirty years ago.']],
};
verhaal = createVerhaal({ actGate, naam: () => naam, openPC: (t, sub) => { if (sub) pcnav.pick(t, sub); openPC(t); }, hasHal: () => !!(loods && loods.has('hal')), state, econ, owns, rank: () => rankNow(), D1, LAMPAS, NOSH, ABD, PARA, FINAL, freddy: () => freddy, dialogue, toast, beep, save: () => writeSave(),
  openMap: () => openPC('map'), route: (x, z, name) => { if (buurt) buurt.setPoint(x, z, name); },
  busy: () => state.step === 'title' || state.inDialogue || choiceOpen || state.inPC || pcShown() || mission.active || tripOn() || isPaused() || !!(phone && phone.isOpen) || !!(hub && hub.isOpen()),
  scene: (id) => STORY_SCENES[id] || null, closing: (id) => STORY_CLOSE[id] || null,
  sides: () => { // the side quests (Zijklussen): line = what's next (null: not known yet), done = finished
    const r = rankNow(), bl = state.blokaas && typeof state.blokaas === 'object' ? state.blokaas : {}, paraN = PARA.filter(([, id]) => owns(id)).length, dl = state.dealer || {}, ord = dl.orders || {}, hs = state.heists || {};
    return [
      { id: 'kroon', name: 'De Kroon van Kaasland', who: kroon ? kroon.whoLine() : 'Kruidenkoning Kemal, Zaandam', done: false, line: kroon ? kroon.side() : null },
      { id: 'kraak', name: 'De Grote Kraak', who: 'Kevin', done: false, line: kraak ? kraak.side() : null },
      { id: 'haag', name: 'Den Kaas: De Nette Heeren', who: 'Johan, public affairs', done: false, line: denkaas ? denkaas.side() : null, go: { map: true } },
      { id: 'kamer', name: 'De Kaaskamer', who: 'Johan, public affairs', done: false, line: kamer ? kamer.side() : null },
      { id: 'para', name: 'De Zandwijk: the Paravim', who: 'Ras al Gara', done: !!state.paravim, go: { map: true },
        line: state.act2 ? (paraN ? `${paraN}/${PARA.length} Paravim places. Next: ${PARA.filter(([, id, , ok]) => !owns(id) && ok()).map(([n]) => n).join(', ') || 'Kasbah al Gara'}.` : 'Ras al Gara says Pa owes him for three shipments. Start at Couscouskade.') : null },
      { id: 'nabil', name: 'Nabil\'s loans', who: 'Shoarma Schmatzel', done: false, line: state.step === 'free' && nabilStory ? nabilStory.line() : null },
      { id: 'blokaas', name: 'Blokaas Specijeren', who: 'Hans & Conny, Almere', done: (bl.stage | 0) >= 5, line: (bl.stage | 0) >= 1 ? ((bl.stage | 0) >= 3 ? 'You know their recipe now. Time to have it out with them in Almere.' : (bl.stage | 0) === 2 ? `They took one of your clients. Find out what is in their mix (${Object.keys(bl.clues || {}).length}/3 clues).` : 'Two people with binoculars across the street. Go and ask what they want.') : null },
      { id: 'heist', name: 'Nachtklussen', who: 'night break-ins', done: false, line: hs.done && Object.keys(hs.done).length ? `${Object.keys(hs.done).length} done. A floor plan on the PC opens the next one.` : r >= 1 ? 'Break in at night, take the stock, sell it on Kaasplaats. Plans on the PC.' : null },
      { id: 'dealer', name: 'Tryshtahn Auto', who: 'Tryshtahn and neef Bryan', done: false, line: r >= 2 ? `${ord.yes | 0} cars delivered to order. ${autobestel && autobestel.objective() ? 'One order is open.' : 'Ask Tryshtahn for the next one.'}` : null },
      { id: 'spoed', name: 'Spoed runs', who: 'De Peperpijp', done: false, line: state.spoed && state.spoed.run ? 'A spoed order is waiting: load the bags and drive.' : null },
      { id: 'potjes', name: 'Eddy\'s Potjes', who: 'the supermarkets', done: false, line: state.potjes && state.potjes.skus && state.potjes.skus.length ? 'Your jars are in the shops. Keep the shelves full.' : null },
      { id: 'top10', name: 'Kaasland Top 10', who: 'Krant voor het Kaasvolk', done: false, line: state.top10 && state.step === 'free' && econ.ensure().day > 7 ? 'Climb the weekly league: sell more kilos than the rest.' : null },
    ];
  } });
hux = createHudLayout({ state, day: () => econ.ensure().day, busy: () => !!(state.inDialogue || choiceOpen),
  tabs: () => state.step === "free" && !tutorial.active() && !mission.active && !tripOn(), main: () => { const l = verhaal ? verhaal.line() : ''; return vandaag && vandaag.noRaid() && /data-vh/.test(l) ? l.replace(/<\/span><\/div>$/, ' <small>(not today: first the orders)</small></span></div>') : l; }, storyGo: () => verhaal && verhaal.go(), storyCard: () => (verhaal ? verhaal.cardHTML() : ''), todo: () => (autobestel && autobestel.objective() ? [] : pcHelp ? pcHelp.todo() : []), // driving Tryshtahn's order car: the card shows only the delivery
  vandaag: () => { if (!vandaag) return null; const v = vandaag.ensure(); return { goals: (v.goals || []).map((g) => ({ id: g.id, done: !!g.done, label: vandaag.labelOf(g) })), note: vandaag.weekNote() }; },
  goTo: (id) => hub && hub.goTo(id), toPC: () => hub && hub.goTo("order") });
ochtend = createOchtend({ state, beep, toast, head: () => { const c = world && world.cal(), w = world && world.weather(); return { k: `Market day ${econ.ensure().day}`, t: c ? `${w.icon} ${c.wdName}, ${w.name.toLowerCase()} ${w.temp}°${c.holi ? ` · ${c.holi.name}` : ''}` : 'Goedemorgen' }; },
  cardUp: () => !!((top10 && top10.isOpen()) || (verhaal && verhaal.isOpen())), acting: () => !!(state.inDialogue || choiceOpen || state.inPC || pcShown() || (mission && mission.active) || transit.busy || (verhaal && verhaal.isOpen())),
  free: () => state.step === 'free' && !state.inDialogue && !choiceOpen && !state.inPC && !pcShown() && !mission.active && !(oofDrive && oofDrive.active) && !(fiets && fiets.current) && !isPaused() && !transit.busy && !(verhaal && (verhaal.isOpen() || verhaal.ending())) && !(phone && phone.isOpen) && !(hub && hub.isOpen()) && raidHeld.length === 0,
  attention: () => !!(state.inDialogue || choiceOpen || tips.showing() || (phone && phone.ringing) || (hub && hub.isOpen())), report: () => !tutorial.active() && tabOpen('rapport'), openReport: () => openPC('rapport') });
hub = createHub({ vaard: () => vaard, inTown: () => !!(wijk && wijk.active) && !(oofDrive && oofDrive.active) && !mission.active && !state.inDialogue && !choiceOpen && !isPaused(), kas, verhaal: () => verhaal, THREE, state, econ, world: () => world, bills: () => bills, brep: () => brep, vandaag: () => vandaag, winkels: () => winkels, buurt: () => buurt, openPC: (t) => { if (pcHelp && TAB_NEW[t]) pcHelp.pulseNext(t); openPC(t); }, camera, player, toast, beep, save: () => writeSave(),
  blocked: () => state.step === 'title' || state.inDialogue || choiceOpen || mission.active || tripOn() || isPaused() || (state.inPC && !hub.isOpen()),
  busy: () => state.inDialogue || choiceOpen || state.inPC || mission.active || tripOn() || isPaused() || !!(phone && phone.isOpen), calm: () => tutorial.active() || calmOK('card'),
  indoors: () => isInside(player.position) || !!(winkels && winkels.inside()) || !!(binnen && binnen.inside()) || !!(woning && woning.inside()) || !!(venues && venues.inside()),
  stam: () => stam, stats: () => stats, top10: () => top10, time: () => (klok ? klok.label() : ''), arrowOk: () => tripOn(), goalSpot, dueToday, tabLabel: (id) => (icons.find(([i]) => i === id) || [, , id])[2], isTouch: () => document.body.classList.contains('touch'),
  inPCTab: () => (state.inPC && pcTab ? (icons.find(([id]) => id === pcTab) || [, , ''])[2] : '') });
ui.money.addEventListener('click', (e) => { e.stopPropagation(); if (hub.show('geld')) beep(700, 0.03, 'triangle', 0.02); });
stats = createStats({ state, econ, addMoney: mny('buit', 'overig'), toast, beep, save: () => writeSave(), jobsDone: () => Object.values((state.winkels || {}).jobs || {}).filter((j) => j && j.done).length, maxHearts: () => (stam ? stam.maxHearts() : 0), maxRep: () => (brep ? Math.max(...brep.BUURTEN.map((b) => brep.get(b.id))) : 0) });
top10 = createTop10({ crown: () => { const c = kroon && kroon.who(); return c ? `${Cap(c.nm)} ${c.pl ? 'wear' : 'wears'} the crown` : 'Somebody else wears the crown'; }, noSticker: () => !!(kroon && kroon.noSticker()), state, econ, stats: () => stats, world: () => world, rank: () => rankNow(), rankName: () => econ.rank().name, owns, blokaas: () => state.blokaas, owing: () => (bills ? bills.owing() : 0),
  held: (g) => (g === 'lampas' ? [...D1, ...LAMPAS] : g === 'noshgey' ? NOSH : g === 'abdavissies' ? ABD : g === 'paravim' ? PARA : []).filter(([, id]) => owns(id)).length,
  brepAvg: () => { const L = brep.BUURTEN.filter((b) => !b.show || b.show(state)); return L.reduce((a, b) => a + brep.get(b.id), 0) / Math.max(1, L.length); },
  addMoney: mny('buit', 'overig'), addRep: (n) => econ.addRep(n), toast, beep, save: () => writeSave(), eligible: () => !!state.table && state.step === 'free' && !tutorial.active(),
  busy: () => state.inDialogue || choiceOpen || state.inPC || pcShown() || mission.active || tripOn() || isPaused() || !!(phone && phone.isOpen) || !!(hub && hub.isOpen()), openKrant: () => openPC('krant') });
stam = createStamklanten({ state, econ, addMoney: mny('verkoop', 'uit'), toast, save: () => writeSave(), onServed: (n) => stats.add('stam', n), onHappy: () => brep.add('kade', 0.3) });
klok = createKlok({ state, toast, save: () => writeSave(), rate: () => (wijk && wijk.active ? 0.5 : 1), running: () => !mission.active && !(oofDrive && oofDrive.active) && !state.inPC && !state.inDialogue && !choiceOpen && !isPaused(), onTime: (t) => { if (world) world.setTime(t); } });
politie = createPolitie({ letter: (n, l) => cjibPost && cjibPost.issue('politie', n, l), fine: (n) => scaleFine(n, rankNow()), THREE, scene, player, state, lam, RC, lifeWin, toast, beep, dialogue, addMoney: mny('overig', 'boete'), makeCar: (o) => makeCar(THREE, canvasTex, { ...o, rand: crand }),
  reachable: () => player.position.z < CZ - 3.2, indoors: () => isInside(player.position) || isInShop(player.position) || !!(winkels && winkels.inside()) || !!(binnen && binnen.inside()) || !!(woning && woning.inside()) || !!(venues && venues.inside()),
  paused: () => state.inDialogue || choiceOpen || state.inPC || isPaused(), busy: () => !!(mission.active || tripOn()) || state.step !== 'free', riding: () => fiets.current, dismount: () => fiets.dismount(), speedOf: () => (fiets.current ? Math.abs(fiets.state.v) : 0),
  near: (x, z, r) => walkers.some((w) => w.visible && !(w.userData.walk && w.userData.walk.home) && Math.hypot(w.position.x - x, w.position.z - z) < r),
  tough: () => -kLaw('camera'), onChase: () => { stats.add('chases'); if (kamer) kamer.fined('a police chase in the street'); }, onEscape: () => stats.add('escapes'), onArrest: (paid, stars, kinds) => { stats.add('arrests'); stats.add('fines', paid); if (!kinds.has('hit') && !kinds.has('maboota')) brep.add('kade', -4, 'arrested on the street'); /* those two already cost him his name */ streetSettled(); }, passTime: (h) => klok.pass(h) });
roam = createRoam({ kroon: (id) => rivalLine(id), cultuur: { kade: (fronts) => dressKade(CULT, fronts), komijn: (a, b, cross, rings) => dressKomijn(CULT, a, b, cross, rings) }, offRoam: () => { if (oofVeh && !fiets.riding() && (oof.position.x < -70 || oof.position.x > 84)) parkOofBay(); } /* the van left at a joint the kade no longer reaches comes home too (playtest 2026-12-10 B7) */, openEnd: () => true, lampPool, THREE, scene, player, state, streetPiece, streetPieceSteps, ST, kerbMat, groundMat, lamp, tree, bollard, house, spanWidths, solid, solids, fadeables, car, kit, box, lam, signTex, addInteract, dialogue, choice, toast,
  busy: () => !!(mission.active || tripOn()) || state.inDialogue || choiceOpen, SROW, RC, FAR, WALK, HOME: { x0: -70, x1: 84 }, low: IS_PHONE, snapCam: () => window.__sme.snapCam(),
  owns: (id) => owns(id), retaken: (id) => econ.isRetaken(id), canRoam: () => state.step === 'free' && (!tutorial.active() || tutorial.at('raid')) /* the first raid: Eddy drives to Spekbuurt down the kade himself */, setArea: (t) => { $('area').textContent = t; },
  raid: (id) => raidOnFoot(id), raidBlock: () => raidBlock(), enterJoint: (j) => zaak && zaak.enter(j), razimAt: (id) => !!(razmeet && razmeet.active(id)), venue: (t, sign, at) => { const v = wleven && wleven.venue(t, sign, at); if (v && stoep) stoep.add(v, at.face || 1, at.dep || 1.9); return v; }, geveltuin: (sp, z, f) => stoep && stoep.geveltuin(sp, z, f), locals: (t, spots, opt) => wleven && wleven.locals(t, spots, opt), // (2026-12-06) the buurten's shops and locals (js/wijkleven.js)
  clientLine: (cid) => { const c = CLIENTS.find((x) => x.id === cid); if (!c) return null; const b = BLENDS.find((x) => x.id === c.blend), have = Math.floor((econ.ensure().blends[c.blend] || { kg: 0 }).kg), st = brep ? brep.tierOf(brep.get(cid)).name : ''; return [c.who, `${c.kg} kg ${b ? b.name : c.blend} every market day, Eddy. ${have >= c.kg ? 'I see you have it on the shelf. Good.' : `You have ${have} kg. Don\u2019t make me call the Lampas.`}${st ? ` (The buurt: ${st}.)` : ''}`]; } });
// (2026-12-06) the joint doors show whose spice they sell: a queue, a sticker and a stoepbord at yours, a Lampas lookout and blinds at theirs (js/imperium.js)
function imperiumJoints() {
  if (mission.active || state.step !== 'free' || (oofDrive && oofDrive.active)) return [];
  if (wijk && wijk.active) return (wijk.town.doors || []).map((d) => ({ id: d.j.id, x: d.x, z: d.z, w: d.w, name: d.j.name, gang: wijk.town.W.gang }));
  if (!roam || BOUNDS.cur) return []; // (a district has BOUNDS.cur too, so that test comes after it)
  return roam.chunks.filter((c) => c.vis && c.st === 'done' && c.door).map((c) => ({ id: c.joint, x: c.door.x, z: c.door.z, w: c.jointHouse && c.jointHouse.w, name: c.jointSign.replace(/\b(\w)(\w*)/g, (m, a, b) => a + b.toLowerCase()) }));
}
// where the shop window really is at (x, y), as an offset from the door's line z: what hangs on the glass must hang in front of it (shop fronts differ per street)
function glassZ(x, y, z) {
  const rc = new THREE.Raycaster(new THREE.Vector3(x, y, z + 0.5), new THREE.Vector3(0, 0, -1), 0, 1.3), sp = new THREE.Sphere(); let best = Infinity;
  const go = (o) => { if (!o.visible) return; if (o.isMesh && !o.isSkinnedMesh && !o.isInstancedMesh && o.geometry.attributes.position && o.material.visible !== false) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); if (rc.ray.intersectsSphere(sp.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld))) for (const h of rc.intersectObject(o, false)) best = Math.min(best, h.distance); } for (const c of o.children) go(c); };
  go(scene); return best < 1.3 ? 0.5 - best : -0.6;
}
function repOfJoint(jid) { const b = brep && brep.BUURTEN.find((q) => q.clients && q.clients.includes(jid)); if (b) return b.id; return { lampas: 'vettenburg', nosh: 'hipster', docks: 'dokken', sand: 'zandwijk', haag: 'denkaas' }[wijkOf(jid)] || null; }
// the town wijkleven works in right now: a district, a buurt next to home or the Komijnstraat (js/roam.js), or none
function wlevenHere() {
  if (mission.active || (zaak && zaak.inside()) || (binnen && binnen.inside()) || (kaaskorf && kaaskorf.inside()) || (kaassan && kaassan.inside())) return null;
  if (wijk && wijk.active) return wijk.town;
  if (!roam || state.step !== 'free' || BOUNDS.cur || tripOn()) return null; // (not state.inPC: a choice() sets it too)
  return roam.townAt(player.position.x, player.position.z);
}
// the venues behind the district shop signs and the locals on their pavements (js/wijkleven.js); wijk.js calls venue() and locals() as it builds a town
wleven = createWijkLeven({ solids, enterRoom: (v) => { if (!binnen) return false; binnen.enter(v); return true; }, initTex: (tx) => { try { renderer.initTexture(tx); } catch (e) { /* uploads on first draw instead */ } }, THREE, scene, player, state, econ, addInteract, dialogue, choice, toast, beep, addMoney: mny('overig', 'uit'), low: IS_PHONE, save: () => writeSave(),
  makePerson: (look, scale, lazy) => makePerson({ ps2: look, scale, lazy }), animate: (p, dt, v) => animate(p, v || 0, dt), day: () => econ.ensure().day, hour: () => (klok ? klok.hour() : 12),
  here: () => wlevenHere(), calm: () => !tutorial.active() && calmOK('meet') && !imperiumJoints().some((o) => !owns(o.id) && Math.hypot(o.x - player.position.x, o.z - player.position.z) < 9), /* no encounter during the tour, on the heels of something else, or on the doorstep of a raid (playtest 2026-12-25) */ busy: () => !!(mission.active || state.inDialogue || choiceOpen), riding: () => !!(fiets && fiets.current), levels: () => mission.LEVELS,
  rep: (id, d, why) => brep.add(id, d, why), repOf: (key) => (brep && REP_OF[key] ? brep.get(REP_OF[key]) : 0), perks: (id) => brep.perks(id), favour: (id) => { if (kroon) kroon.gunst(id); if (kamer) kamer.gunst(); return brep.favour(id); }, hired: (id) => (state.crew || []).some((m) => m && m.local === id), van: () => { const v = wijk && wijk.active ? wijk.vehicle() : oof.visible ? oofVeh : null; return (v && v.B) || null; }, landmark: (t) => t.lm || null, route: (x, z, label) => { if (!buurt) return; if (x == null) buurt.clearRoute(); else buurt.setPoint(x, z, label); },
  nextJointIn: (key) => { const rc = roam && roam.chunks.find((c) => c.id === key); if (rc) return owns(rc.joint) ? null : rc.joint; const j = ACT_JOINTS.find((q) => wijkOf(q[1]) === key && q[3]() && !owns(q[1])); return j ? j[1] : null; } });
// (2026-12-07, Tristan: "enter ALL shops in the open world and interact inside") a room behind every shop door: the district and
// buurt venues above, and the six shops on Eddy's own street that only had a keeper at the door (js/binnen.js)
binnen = createBinnen({ skill: skFx, xp: skXp, scene, player, state, econ, kit, addInteract, dialogue, choice, toast, beep, addMoney: mny('verkoop', 'uit'), solid, low: IS_PHONE, save: () => writeSave(), wl: wleven.api,
  makePerson: (look) => makePerson({ ps2: look }), sit: (p, y) => sit(p, y), animate: (p, v, dt) => animate(p, v, dt), busy: () => !!(mission.active || state.inDialogue || choiceOpen),
  setBounds: (b) => { BOUNDS.cur = b; }, bounds: () => BOUNDS.cur, snapCam: () => window.__sme.snapCam(), hour: () => (klok ? klok.hour() : 12), day: () => econ.ensure().day | 0, wd: () => (world ? world.cal().wd : 0),
  woning: () => woning, crewN: () => crew.ensure().filter((m) => m && !m.away).length, pep: (k) => { for (const m of crew.ensure()) if (!m.away) m.mood = Math.min(100, m.mood + k); },
  repOf: (key) => (brep && REP_OF[key] ? brep.get(REP_OF[key]) : 0), serve: (f) => (winkels ? winkels.serve(f) : false) });
// the shop doors on the north side of Eddy's street (the Kipkruidenkade shops across the canal have theirs in js/winkels.js)
for (const id of ['hotel', 'bitterbal', 'kapsalon', 'avond', 'fiets', 'bakker']) {
  const b = BIZ.find((x) => x.id === id); if (!b) continue;
  const door = () => { const w = b.x1 - b.x0, look = SHOPLOOK[id] || {}, dx = look.door === 'c' || id === 'hotel' ? 0 : (look.door === 'l' ? -1 : 1) * (w * 0.9 / 2 - 0.72); return { x: (b.x0 + b.x1) / 2 + dx, z: -5.95 }; };
  const open = () => { const wd = world ? world.cal().wd : 0; return b.open.includes(wd) && (!klok || klok.openNow(id, b.open, wd)); };
  let v = null; const room = () => { if (!v) { const f = bfolk && bfolk.folk.find((q) => q.biz === id), d = door(); v = { id: `home:${id}`, key: 'komijn', kind: b.kind, sign: b.sign || b.name.toUpperCase(), name: b.short || b.name, x: d.x, z: d.z, face: 1, home: true, folk: f || null, keeper: f ? { name: f.name, look: f.look } : null }; } return v; };
  addInteract({ pos: () => { const d = door(); return new THREE.Vector3(d.x, 0, d.z - 0.15); }, r: 1.05, enabled: () => b.x0 != null && state.step === 'free' && !binnen.inside() && !BOUNDS.cur && !mission.active && !tripOn() && !(fiets && fiets.current),
    label: () => (open() ? `Naar binnen · ${b.short || b.name}` : `${b.short || b.name} · gesloten (${klok ? klok.hoursText(id) : b.hours})`),
    act: () => { if (!open()) return toast('GESLOTEN', `${b.name} is closed now. Open ${klok ? klok.hoursText(id) : b.hours}.`, 2.5); binnen.enter(room()); } });
}
// (2026-12-06) benches at the cafés and snack places, who sits there by weather and hour, and stokrozen against the house fronts (js/stoep.js)
stoep = createStoep({ THREE, scene, player, state, kit, addInteract, dialogue, toast, addMoney: mny('overig', 'uit'), low: IS_PHONE, save: () => writeSave(),
  makePerson: (look) => makePerson({ ps2: look }), sit: (p, y) => sit(p, y), animate: (p, v, dt) => animate(p, v, dt), say: (p, t, c) => personBubble(p, t, c), busy: () => !!(mission.active || state.inDialogue || choiceOpen),
  hour: () => (klok ? klok.hour() : 12), weather: () => (world ? world.weather() : { id: 'bewolkt', out: 1, wet: 0 }), season: () => (world ? world.cal().season.id : 'zomer'), day: () => econ.ensure().day | 0, hidden: () => !!mission.active,
  rep: (key, d, why) => { const r = REP_OF[key]; if (r && brep) brep.add(r, d, why); } });
for (const [id, side] of [['bitterbal', 1], ['habibi', -1]]) { const b = BIZ.find((q) => q.id === id); if (b && b.x0 != null) stoep.add({ id: 'home:' + id, kind: 'eten', key: 'komijn', name: b.name, x: side > 0 ? b.x1 - 1.2 : b.x0 + 1.2, z: side > 0 ? -5.9 : FAR.front - 0.7 }, side); } // the home street's two snack places
// (2026-12-06) the Zaterdagmarkt on the far quay with Eddy's own kraam for hire, and the holidays dressed in the street (js/markt.js)
markt = createMarkt({ THREE, scene, player, state, kit, econ, addInteract, dialogue, choice, toast, beep, addMoney: mny('verkoop', 'uit'), low: IS_PHONE, save: () => writeSave(), FAR, BRIDGES, posts: FARPOSTS,
  makePerson: (look) => makePerson({ ps2: look }), animate: (p, v, dt) => animate(p, v, dt), say: (p, t, c) => personBubble(p, t, c), busy: () => !!(mission.active || state.inDialogue || choiceOpen),
  hour: () => (klok ? klok.hour() : 12), cal: () => (world ? world.cal() : { wd: 0 }), day: () => econ.ensure().day | 0, night: () => (klok ? klok.tod().n : 0), hidden: () => !!(mission.active || tripOn() || state.step !== 'free'),
  rep: (d, why) => { if (brep) brep.add('kade', d, why); } });
// (2026-12-06) De Kaaskorf on the plein in Oude Kaaswijk: four floors of glasses, suits, watches and gold, lunch on the roof (js/kaaskorf.js)
kaaskorf = createKaaskorf({ THREE, scene, player, state, econ, kit, lam, signTex, canvasTex, solid, addInteract, dialogue, choice, toast, beep, addMoney: mny('overig', 'uit'), low: IS_PHONE, save: () => writeSave(),
  makePerson: (look) => makePerson({ ps2: look }), sit: (p, y) => sit(p, y), animate: (p, v, dt) => animate(p, v, dt), busy: () => !!(mission.active || state.inDialogue || choiceOpen), riding: () => !!(fiets && fiets.current),
  here: () => (wijk && wijk.active && !mission.active ? wijk.town : null), setBounds: (b) => { BOUNDS.cur = b; }, bounds: () => BOUNDS.cur, snapCam: () => window.__sme.snapCam(),
  hour: () => (klok ? klok.hour() : 12), day: () => econ.ensure().day | 0, rank: () => rankNow(), addRep: (n) => econ.addRep && econ.addRep(n), woning: () => woning });
kaaskorf.applyAcc();
// (2026-12-06) Kaassan Diamonds on the far quay past the white bridge: big watches, rings, iced pendants, the free slijperij tour (js/kaassan.js)
kaassan = createKaassan({ camera, say: (p, t, c) => personBubble(p, t, c), abriZ: ROAD.walk1 - 0.75, THREE, scene, player, state, kit, lam, canvasTex, signTex, solid, addInteract, dialogue, choice, toast, beep, addMoney: mny('overig', 'uit'), low: IS_PHONE, save: () => writeSave(), FAR, fadeables,
  makePerson: (look) => makePerson({ ps2: look }), animate: (p, v, dt) => animate(p, v, dt), busy: () => !!(mission.active || state.inDialogue || choiceOpen), away: () => !!(tripOn() || (wijk && wijk.active) || state.step === 'title'),
  setBounds: (b) => { BOUNDS.cur = b; }, bounds: () => BOUNDS.cur, snapCam: () => window.__sme.snapCam(), hour: () => (klok ? klok.hour() : 12), day: () => econ.ensure().day | 0, rank: () => rankNow(),
  addRep: (n) => econ.addRep && econ.addRep(n), kadeRep: (n, why) => { if (brep) brep.add('kade', n, why); }, kaaskorf: () => kaaskorf, woning: () => woning });
// (2026-12-06) walk into a joint that buys from Eddy & Zn and talk to its owner (js/zaak.js)
zaak = createZaak({ THREE, scene, player, state, econ, kit, addInteract, dialogue, choice, toast, beep, addMoney: mny('verkoop', 'uit'), low: IS_PHONE, save: () => writeSave(),
  visit: (j, o) => { if (mission.active || !mission.LEVELS[j.id]) return false; mission.enter(j.id, { onFoot: true, inStreet: j.apply ? { apply: j.apply } : null, visit: o }); return true; }, // (2026-12-07) Eddy's own joint: the raid's own level, on the spot, nobody to fight (js/mission.js VISIT)
  reserved: (j) => (razmeet ? razmeet.reserved(j) : []), onEnter: (j, room) => !!(razmeet && razmeet.onEnter(j, room)), onLeave: () => razmeet && razmeet.onLeave(),
  makePerson: (look) => makePerson({ ps2: look }), sit: (p, y) => sit(p, y), animate: (p, v, dt) => animate(p, v, dt), say: (p, t, c) => personBubble(p, t, c), busy: () => !!(mission.active || state.inDialogue || choiceOpen),
  setBounds: (b) => { BOUNDS.cur = b; }, bounds: () => BOUNDS.cur, snapCam: () => window.__sme.snapCam(), hour: () => (klok ? klok.hour() : 12), day: () => econ.ensure().day | 0,
  mood: (id) => (imperium ? imperium.mood(id) : { k: 'good', tr: 60 }), blendOf: (id) => { const c = CLIENTS.find((x) => x.id === id); return c ? c.blend : 'kip'; }, rep: (jid, d, why) => { const r = repOfJoint(jid); if (r && brep) brep.add(r, d, why); } });
// (2026-12-06, Tristan) when Razim spams: on weekdays only late (19:00 on), at the weekend mostly in the afternoon
const razWeekend = () => !!world && world.cal().wd >= 5;
function razWin() { const h = klok ? klok.hour() : 12; if (razWeekend()) return h >= 12 && h < 18 ? 1 : h >= 18 && h < 23 ? 0.2 : 0; return h >= 19 ? 1 : 0; }
// (2026-12-06) Razim texts that he is already at one of Eddy's kade joints: say yes, walk there, sit with him (js/razmeet.js)
razmeet = createRazMeet({ win: () => razWin(), bail: () => (phone ? phone.razimBail() : null), THREE, state, econ, player, addInteract, dialogue, choice, toast, beep, addMoney: mny('overig', 'uit'), low: IS_PHONE, save: () => writeSave(),
  makeRazim: () => makePS2Person(lookFromPerson(RAZIM_LOOK, HEADS), { scene }), sit: (p, y) => sit(p, y), unsit: (p) => { const u = p.userData; u.seated = false; u.body.position.y = 0; u.legs.forEach((l) => { l.rotation.x = 0; }); },
  animate: (p, v, dt) => animate(p, v, dt), say: (p, t, c) => personBubble(p, t, c), money: () => state.money, hour: () => (klok ? klok.hour() : 12), day: () => econ.ensure().day | 0,
  busy: () => !!(mission.active || state.inDialogue || choiceOpen || state.inPC || tripOn()), free: () => state.step === 'free' && !!npcs && npcs.met('shooki') && !(state.tut && !state.tut.done) && !(wijk && wijk.active),
  text: (l, k) => phone && phone.razimText(l, k), route: (x, z, label) => { if (!buurt) return; if (x == null) { if (buurt.route && /^Razim/.test(buurt.route.name || '')) buurt.clearRoute(); } else buurt.setPoint(x, z, label); },
  joints: () => (roam ? roam.chunks.filter((c) => c.door && owns(c.joint) && !econ.isRetaken(c.joint)).map((c) => ({ id: c.joint, name: c.jointSign.replace(/\b(\w)(\w*)/g, (m, a, b) => a + b.toLowerCase()), x: c.door.x, z: c.door.z })) : []),
  rep: (jid, d, why) => { const r = repOfJoint(jid); if (r && brep) brep.add(r, d, why); }, trust: (jid, d) => { const e = econ.ensure(); e.trust = e.trust || {}; e.trust[jid] = Math.min(100, (e.trust[jid] ?? 60) + d); } });
imperium = createImperium({ glassZ, THREE, scene, player, state, econ, addInteract, dialogue, low: IS_PHONE, joints: imperiumJoints, owns: (id) => owns(id), retaken: (id) => econ.isRetaken(id),
  makePerson: (look) => makePerson({ ps2: look, lazy: true }), /* queue and lookout models finish in the background model queue (js/characters.js), not all in the tick that dresses a door as Eddy walks up (perf audit C12) */ animate: (p, v, dt) => animate(p, v, dt), say: (p, t, c) => personBubble(p, t, c), busy: () => !!(mission.active || state.inDialogue || choiceOpen || tutorial.active()), /* the lookout's remark sat on the first raid's door prompt (playtest 2026-12-31 #4) */
  hour: () => (klok ? klok.hour() : 12), out: () => (world ? world.weather().out : 1), nameOf: (id) => { const c = CLIENTS.find((x) => x.id === id); return c && c.name; },
  rep: (jid, d, why) => { const r = repOfJoint(jid); if (r && brep) brep.add(r, d, why); }, logo: () => logoImages().then((m) => m.eddy || null) });
kroonStraat = createKroonStraat({ glassZ, THREE, scene, player, low: IS_PHONE, kroon: () => kroon, joints: imperiumJoints, solids, solid: (...a) => solid(...a), streets: () => (state.step === 'free' && !mission.active ? parkStreets() : []), leven: () => leven, kit, makeKangoo: (c) => makeKangoo(THREE, canvasTex, { plate: c.plate, livery: c.id, paint: c.hex, simple: true }),
  district: () => (state.step !== 'free' || mission.active || (oofDrive && oofDrive.active) ? null : wijk && wijk.active ? { lampas: 'kaas', nosh: 'hip', docks: 'dok', sand: 'zand', haag: 'haag' }[wijk.town.key] || null : BOUNDS.cur ? null : 'home'),
  makePerson: (look) => makePerson({ ps2: look, lazy: true }), animate: (p, v, dt) => animate(p, v, dt), say: (p, t, c) => personBubble(p, t, c), busy: () => !!(mission.active || state.inDialogue || choiceOpen), hour: () => (klok ? klok.hour() : 12),
  vans: () => [oof, ...[oofDrive && oofDrive.vehicle(), wijk && wijk.vehicle()].map((v) => v && v.obj)].filter(Boolean).map((obj) => ({ obj, at: { x: 0.1, y: 1.9, size: 1.05 } })), loods: frontHigh, loodsAt: { x: 0.15, y: 4.24, z: -6.1, size: 0.85 } /* on the uithangbord at the corner: the one sign the street camera always shows */ });
kroonDam = createKroonDam({ THREE, scene, state, kit, low: IS_PHONE, lam, sign: (lines, bg, fg, w, h) => signTex(lines.map(([t, size]) => ({ t, size })), bg, fg, 1024, Math.max(64, Math.round(1024 * h / w))), makePerson: (look) => makePerson({ ps2: look }), eddy: () => makePerson({ ps2: LOOKS.eddyJr }), passerBy: (s) => passerBy(s),
  animate: (p, v, dt) => animate(p, v, dt), dialogue, beep, say: (p, t, c) => personBubble(p, t, c), go: (fn, o) => transit.go(fn, o), snapCam: () => window.__sme.snapCam(), hud: (on) => document.body.classList.toggle('cine', !on), daylight: (on) => { if (world) world.fair(on); } });
shoarmawijk = createShoarmaWijk({ THREE, scene, player, makePerson: (look) => makePerson({ ps2: look }), animate: (p, v, dt) => animate(p, v, dt), say: (p, t, c) => personBubble(p, t, c), addInteract, dialogue,
  hour: () => (klok ? klok.hour() : 12), here: () => (wijk && wijk.active && !mission.active && !(zaak && zaak.inside()) && !(binnen && binnen.inside()) && state.step === 'free' ? wijk.town : null), busy: () => !!(mission.active || state.inDialogue || choiceOpen), riding: () => !!(fiets && fiets.current), low: IS_PHONE, eddySay: (t) => personBubble(player, t, '#e8c46a') });
const eddyAt = () => (fiets && fiets.current ? { x: fiets.state.x, z: fiets.state.z, r: fiets.current.kind === 'car' ? 1.6 : 0.8, car: fiets.current.kind === 'car', v: fiets.state.v, h: fiets.state.h } : { x: player.position.x, z: player.position.z, r: 0.4 });
const TRAM_CARS = []; // what a tram brakes for: every car on wheels in the street, parked, driving, or with Eddy in it (js/tram.js)
bazaar = createBazaar({ hour: () => (klok ? klok.hour() : 12), waitUntil: (h) => klok && klok.waitUntil(h), fade: (fn, o) => transit.go(fn, o), say: (p, t) => personBubble(p, t, '#e8a33d'), faces, host: (look) => makePerson({ ps2: look, lazy: true }), talking: () => !!(state.inDialogue || choiceOpen), busy: () => !!(mission.active || state.inDialogue || choiceOpen || state.inPC || isPaused() || transit.busy), place: (x, z) => { const far = Math.hypot(player.position.x - x, player.position.z - z) > 8; player.position.set(x, 0, z); if (far) window.__sme.snapCam(); }, state, day: () => econ.ensure().day | 0, rank: () => rankNow(), dialogue, choice, toast, beep, addMoney: mny('overig', 'overig'), save: () => writeSave(), objective: () => updateObjective(), player, makePa, animate: (p, v, dt) => animate(p, v, dt),
  riding: () => !!(fiets && fiets.riding()), there: () => !!(wijk && wijk.active && wijk.town.key === 'bazaar'), driving: () => !!(oofDrive && oofDrive.active), keys: () => paKeys(),
  road: () => { const rw = oofDrive.active && oofDrive.phase === 'aring' ? oofDrive.ring() : null, r = rw && rw.state.cur; if (!r) return null; const a5 = r.kind === 'cross' && r.X === rw.A5X, ring = r.kind === 'ring', home = r.kind === 'cross' && !a5; return { a5, ring, home, k: a5 ? '5' : ring ? 'r' : home ? 'h' : 'x', s: rw.state.s }; },
  known: () => { try { if (localStorage.getItem('sm_voorspel')) return true; } catch (e) { /* private mode */ } return listSlots().some((s) => s.d && s.d.state && ['hire', 'map', 'batch', 'dad2', 'russian', 'free'].includes(s.d.state.step)); },
  route: (x, z, label) => { if (!buurt) return; if (x == null) buurt.clearRoute(); else buurt.setPoint(x, z, label); },
  drive: ({ jump }) => { if (tripOn() || mission.active) return; if (jump) halte.ride(); parkOofBay(); if (buurt) buurt.clearRoute(); oofDrive.start({ van: garage.stats(), from: 'Kipkruidenkwartier', to: 'De Bazaar', theme: 'bazaar', noPay: true, skipStreet: true, driver: jump && state.step === 'bazaar' ? 'Pa parks over two bays, as always, and keeps the keys in his hand. For now.' : '', arrived: '', ...(jump ? { jump: true } : {}),
    onDone: (res) => { clearPlayerSplats(); clock.getDelta(); if (res && res.arrived) wijk.enter('bazaar', jump ? {} : { drive: true, speed: res.speed }); updateObjective(); } }); },
  home: ({ jump }) => wijk.travel(null, { jump, driver: jump && state.step === 'bazaar' ? 'Pa stops in front of Eddy & Zn, switches her off, and stays in his seat for a moment.' : '' }) });
wijk = createWijk({ halte: () => halte, camera, vote: () => { if (kamer && kamer.visible()) openPC('kamer', 'phone'); else toast('DE KAASKAMER', 'One hundred and fifty seats and a very good restaurant. The gallery is open to visitors, but nobody in here knows Eddy yet.', 4); }, money: () => state.money, addMoney: (v) => mny('overig', 'overig')(v), kroon: (id) => rivalLine(id), tram: { beep: (...a) => beep(...a), eddy: eddyAt, gold: () => ((state.naam && state.naam.fonds) | 0) >= 5, cars: () => { TRAM_CARS.length = 0; for (const c of roadCars()) TRAM_CARS.push(c); if (leven && leven.on) for (const c of leven.cars) if (c.on) TRAM_CARS.push({ x: c.g.position.x, z: c.g.position.z, ex: c.half, ez: c.hw }); return TRAM_CARS; } }, track: townRegs, forget: (t) => { if (parkKey === t) parkKey = parkDefs = null; if (wleven.forget) wleven.forget(t.key); if (kaaskorf && kaaskorf.forget) kaaskorf.forget(t); }, extras: (t, spots) => kaassan && kaassan.townAbris(spots), storeBuild: (t, a) => kaaskorf && kaaskorf.buildFront(t, a), blobGeo, enterJoint: (j) => zaak && zaak.enter(j), venue: (t, sign, at) => { const v = wleven.venue(t, sign, at); if (v && stoep) stoep.add(v, 1, 1.2); if (v && shoarmawijk) shoarmawijk.add(v, t); return v; }, locals: (t, spots) => wleven.locals(t, spots), jointSize: (id) => { const d = mission.LEVELS[id]; return d ? { W: d.W, sx: d.start[0] } : null; }, prebuild: (id) => mission.prebuild(id), shiftCam: (dx, dz) => { camPos.x += dx; camPos.z += dz; camLook.x += dx; camLook.z += dz; }, onEnter: (t) => { if (bazaar && t.key === 'bazaar') bazaar.onEnter(t); if (spoed) spoed.onEnter(t); if (blokaas) blokaas.onEnter(t); }, shopBuild: (key, nm, h) => !!(blokaas && blokaas.shopBuild(key, nm, h)), makePa, animate: (p, v, dt) => animate(p, v, dt), beep, airJob: () => (freddy ? freddy.airJob() : null), lampPool, THREE, scene, player, state, house, spanWidths, solid, solids, fadeables, car, kit, lam, lamp, tree, bollard, ST, kerbMat, groundMat, signTex, addInteract, toast, dialogue, choice,
  setBounds: (b) => { BOUNDS.cur = b; }, snapCam: () => window.__sme.snapCam(), setArea: (t) => { $('area').textContent = t; }, makeVan: () => oof.clone(true), low: IS_PHONE,
  fadeTo: (fn, hold, card) => transit.go(fn, { hold, card }),
  route: (x, z, label) => { if (!buurt) return; if (x == null) buurt.clearRoute(); else buurt.setPoint(x, z, label); },
  joints: (key) => ACT_JOINTS.filter((j) => wijkOf(j[1]) === key).map(([name, id, , ok]) => ({ name, id, open: () => !!ok(), owned: () => owns(id), retaken: () => econ.isRetaken(id) })),
  adoptVan: (van, sol) => fiets.adopt(van, { kind: 'car', name: 'Oofmobiel', own: true, quiet: true, solid: sol, half: 2.6, width: 2.0, k: { vmax: 17, acc: 7.5, curve: 3, brake: 16, rev: -5, turn: 1.5, grip: 4.5, r: 1.0, nose: 1.9 } }),
  mount: (v) => fiets.mount(v), riding: () => (fiets ? fiets.current : null), isOpen: wijkOpen, seamless: () => !!naad && state.step !== 'bazaar', bazaar: () => bazaar, person: (sd, opt) => passerBy(sd, opt),
  snelreis: (from, dests, go) => snelreisFrom(from, dests, go),
  trip: (o) => { const home = o.to === 'Kipkruidenkwartier', d0 = o.onDone; return oofDrive.start({ van: garage.stats(), noPay: true, skipStreet: true, arrived: '', ...o, onDone: (res) => { if (home && res && res.arrived && !res.seam) arriveHome(!!o.jump); if (d0) d0(res); } }); }, // home: off the A10 onto the kade, still at the wheel
  raid: raidOnFoot, raidBlock: () => raidBlock(), clientLine: () => null, dismount: () => { if (fiets && fiets.riding()) fiets.dismount(); }, busy: () => !!mission.active || state.inDialogue || choiceOpen,
  goHome: () => { player.visible = true; player.position.set(oof.position.x + 1.9, 0, oof.position.z + 2.2); player.rotation.set(0, 0, 0); } });
pahuis = createPaHuis({ THREE, scene, player, state, box, cyl, lam, canvasTex, signTex, solid, addInteract, dialogue, toast, beep, makePa, animate: (p, v, dt) => animate(p, v, dt), door: PA_DOOR,
  setBounds: (b) => { BOUNDS.cur = b; }, snapCam: () => window.__sme.snapCam(), busy: () => !!mission.active || tripOn() || state.inDialogue || choiceOpen, open: () => !!(freddy && freddy.houseOpen()),
  paHere: () => !!(freddy && freddy.paHome()), away: () => !!(freddy && freddy.abroad()), talkPa: () => freddy && freddy.homeTalk(), greet: () => freddy && freddy.homeGreet(), // (2026-12-07) visit Pa / sleep there while he is away
  endDay: () => endDay(), day: () => econ.ensure().day, addMoney: mny('overig', 'woning'), save: () => writeSave(),
  onFirst: () => { if (buurt && buurt.route && buurt.route.name === "Pa's huis") buurt.clearRoute(); if (freddy) freddy.welcome(); } });
{ // his nameplate, a red doormat and two geraniums on the Komijnstraat, so the door can be found
  const K = kit(), x = PA_DOOR.x, z = PA_DOOR.z - 0.55; K.box(1.3, 0.03, 0.7, 0xa01828, x, 0.03, z + 0.5); for (const s of [-1, 1]) { K.cyl(0.2, 0.15, 0.34, 0xb0542a, x + s * 1.0, 0.17, z + 0.35, 10); K.geo(new THREE.SphereGeometry(0.26, 8, 6), 0xd8202a, x + s * 1.0, 0.52, z + 0.35); }
  const m = K.build(); if (m) scene.add(m);
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.5), lam({ map: signTex([{ t: 'FREDDY SR.', size: 70 }, { t: 'niet storen · bed draait', size: 34 }], '#2a1a10', '#d8b040', 384, 128) })); sg.position.set(x, 2.75, z + 0.12); scene.add(sg);
}
henk = createHenk({ THREE, scene, player, state, econ, box, cyl, lam, canvasTex, signTex, solid, addInteract, dialogue, choice, toast, beep, addMoney: mny('overig', 'boete'), sit, garage,
  makePerson: (o) => makePS2Person(lookFromPerson(o, HEADS), { scale: o.scale, scene }), setBounds: (b) => { BOUNDS.cur = b; }, snapCam: () => window.__sme.snapCam(),
  busy: () => !!mission.active || tripOn() || state.inDialogue || choiceOpen || state.inPC, phone: () => phone, met: (id) => npcs.met(id), meet: (id) => npcs.meet(id),
  buurt: () => buurt, bills: () => bills, stock: () => econ.stockTotal(), ready: () => state.step === 'free' && !tutorial.active(), tip: (k) => tips.show(k), save: () => writeSave() });
orders = createOrders({ THREE, scene, state, econ, prod, lam, canvasTex, solid, hallAt: loods.hallAt, addInteract, player, toast, beep, save: () => writeSave(),
  inHall: () => loods.inside(), hal: () => loods.has('hal'), hour: () => (klok ? klok.hour() : 12), naknik: () => state.naknik | 0, ready: () => state.step === 'free' && !(state.tut && !state.tut.done),
  truck: () => (goederen ? goederen.state().out : null), openList: () => openPC('rapport') });
goederen = createGoederen({ THREE, scene, player, state, econ, klok, kit, lam, signTex, canvasTex, solid, addInteract, toast, beep, addMoney: mny('overig', 'auto'), dialogue, phone: () => phone, save: () => writeSave(),
  naknik: () => state.naknik | 0, hal: () => !!(loods && loods.has('hal')), inHall: () => !!(loods && loods.inside()), front: { x: -3.0, z: RC - 4 }, dock: { x: 11, z: -26.6 },
  openDoor: () => { if (shutterTarget < 1) openShutter(); }, setHaul: (ids, bags) => prod.setHaul(ids, bags), orders: () => orders, shelf: () => prod.layout(),
  haulSpots: (k, hall) => { // where the Naknikim wheel the supply truck's pallets to
    const st = (sp) => { const a = prod.standAt(sp); return { x: a.x, z: a.z, fx: sp.x, fz: sp.z }; }, L = loods.ensure(), bays = loods.bays;
    if (hall) { const r = []; for (let i = 1; i < Math.min(L.racks, 7); i++) { const f = bays[i].front; r.push({ x: f.x, z: f.z + 1.75, fx: f.x, fz: f.z }); } return r.length ? r : prod.FEED_SPOTS.map(st); }
    const r = prod.SHED_SPOTS.map(st); if (L.racks > 0) { const f = bays[0].front; r.push({ x: f.x + 1.0, z: f.z, fx: f.x, fz: f.z }); } return r; },
  ready: () => state.step === 'free' && !(state.tut && !state.tut.done), busy: () => !!mission.active || tripOn() || state.inDialogue || choiceOpen || state.inPC,
  setHour: (h) => { state.klok = state.klok || {}; state.klok.h = h; klok.refresh(); }, fmt: (h) => `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}` });
// the koffiehoek on the old Laadzone (De Hal built): once a market day, a round of coffee for the ploeg
addInteract({ pos: () => (loods && loods.has('hal') && isInside(player.position) ? new THREE.Vector3(-3.15, 0, -9.0) : new THREE.Vector3(0, -99, 0)), r: 1.3,
  enabled: () => !!(loods && loods.has('hal')) && isInside(player.position) && !state.inDialogue,
  label: () => (state.koffie === econ.ensure().day ? 'Koffiehoek · the pot is empty for today' : (state.naknik | 0) ? 'Koffie voor de ploeg · W 12' : 'A coffee for yourself'),
  act: () => { const d = econ.ensure().day; if (state.koffie === d) return toast('KOFFIE', 'One round a day. The Naknikim are already buzzing.', 2.4);
    const n = state.naknik | 0; if (n && state.money < 12) return toast('KOFFIE', 'Not even W 12 for coffee. Sell something first.', 2.6);
    state.koffie = d; beep(260, 0.3, 'sine', 0.04); setTimeout(() => beep(420, 0.18, 'triangle', 0.04), 260);
    if (!n) { toast('KOFFIE', 'Eddy drinks a coffee alone at the little table. Once there is a crew, this round is for them.', 3); writeSave(); return; }
    addMoney(-12, null, 'personeel'); for (const m of crew.ensure()) if (!m.away) m.mood = Math.min(100, m.mood + 4);
    toast('KOFFIE VOOR DE PLOEG', `Eddy pours ${n} mug${n > 1 ? 's' : ''} at the koffiehoek. −W 12, crew mood up.`, 3.2); writeSave(); } });
// the minimap (js/minimap.js): what is around Eddy in the street, a district, Schiptagat or Almere
{ const home = { ground: '#c9bc9c', water: [{ x0: -420, x1: 320, z0: 10.6 + RC, z1: FAR.edge }], bridges: BRIDGES.map((b) => ({ x0: b.x0, x1: b.x1, z0: 10.6 + RC, z1: FAR.edge })),
    style: 'start', roads: [{ x0: -345, x1: 226, z0: RC - 5, z1: RC + 5, main: true }, { /* the Kruidenstraat is a yellow main road, as on the Map of Kaasland */ x0: -345, x1: 226, z0: -60.5, z1: -50 }, ...CROSS.map((x) => ({ x0: x - 4, x1: x + 4, z0: -60.5, z1: -7 }))], rings: KRING.map((x) => ({ x, z: ROT_Z })) };
  const homeRoads = () => (HOME_NECK.on ? [...home.roads, { x0: 226, x1: HOME_NECK.x + 40, z0: RC - 7.6, z1: RC + 7.6, main: true }] : home.roads); // the neck, where the kade runs on into the Eddylaan
  const BIZK = { eten: 'eten', winkel: 'winkel', dienst: 'dienst', uit: 'gok', eddy: 'eddy' };
  const hex = (c) => '#' + c.toString(16).padStart(6, '0');
  minimap = createMinimap({ onTap: () => { if (wijk && wijk.active) return plat.open(); if (buurt && !BOUNDS.cur) { buurt.open(); return true; } return false; }, player, solids, flip: () => camFlip, facing: () => player.rotation.y,
    visible: () => state.step !== 'title' && !!state.step && !mission.active && !(oofDrive && oofDrive.active) && !state.inPC && player.visible && !transit.busy && !(zaak && zaak.inside()) && !(binnen && binnen.inside()) && !(kaaskorf && kaaskorf.inside()) && !(kaassan && kaassan.inside()) && (wijk && wijk.active ? true : !BOUNDS.cur),
    layout: () => {
      const route = buurt && buurt.route ? { x: buurt.route.x, z: buurt.route.z } : null;
      if (wijk && wijk.active) {
        const t = wijk.town, O = t.O, roads = [], marks = [];
        if (t.XS) { const XS = t.XS, X0 = XS[0] - 6, X1 = XS[XS.length - 1] + 6, { SZ, RW, DW } = t.M; SZ.forEach((zs, i) => roads.push({ x0: O.x + X0, x1: O.x + X1, z0: O.z + zs - RW, z1: O.z + zs + RW, main: !i })); /* the first street is the yellow one, as on the Map of Kaasland */ if (t.seam) roads.push({ x0: t.seam.x - 12, x1: O.x + X0, z0: t.seam.z - 7.6, z1: t.seam.z + 7.6, main: true }); /* the neck, where the stadsroute from the A10 comes in */ for (let si = 0; si < SZ.length - 1; si++) for (const X of XS) roads.push({ x0: O.x + X - DW, x1: O.x + X + DW, z0: O.z + SZ[si] + RW, z1: O.z + SZ[si + 1] - RW }); }
        else if (t.rect) roads.push({ x0: O.x + t.rect.x0, x1: O.x + t.rect.x1, z0: O.z - 4.2, z1: O.z + 4.2 });
        for (const d of t.doors || []) marks.push({ x: d.x, z: d.z, kind: d.j.owned() && !d.j.retaken() ? 'jointOwned' : 'joint', name: d.j.name, note: d.j.owned() && !d.j.retaken() ? 'your client' : d.j.open() ? 'raid' : 'locked' });
        for (const [nm, q] of Object.entries(t.shops || {})) if (q && q.door) marks.push({ x: q.door.x, z: q.door.z, kind: 'shop', name: nm });
        if (t.lm) marks.push({ x: t.lm.x, z: t.lm.z, kind: 'plaque', name: t.lm.name });
        if (wleven) marks.push(...wleven.marks(t.key));
        const v = wijk.vehicle(), B = v && v.B;
        return { style: STYLE_OF[t.key] || 'start', title: t.W.name, sub: [t.W.real, t.W.gang && !['customers', 'airport'].includes(t.W.gang) ? `${t.W.gang} turf` : ''].filter(Boolean).join(' · '), ground: t.W.ground ? hex(t.W.ground) : '#c9bc9c', hof: t.key === 'haag' ? { H: HOF, x: O.x, z: O.z } : null, beach: ((K) => K && { x0: O.x - 1500, x1: O.x + 1800, wall: O.z + K.wall, sea: O.z + K.sea, end: O.z + K.end + 300, deck: [{ x0: O.x + K.pier.x - K.pier.w / 2, x1: O.x + K.pier.x + K.pier.w / 2, z0: O.z + K.wall, z1: O.z + K.deck.z0 }, { x0: O.x + K.deck.x0, x1: O.x + K.deck.x1, z0: O.z + K.deck.z0, z1: O.z + K.deck.z1 }] })(KUST[t.key]), roads, rings: ((t.lines && t.lines[0] && t.lines[0].rings) || []).map((c) => ({ x: O.x + c.x, z: O.z + c.z })), trams: t.XS && t.M.tram ? t.M.SZ.map((zs) => ({ x0: O.x + 12, x1: O.x + t.XS[t.XS.length - 1] - 12, z: t.M.tram.tracks.map((q) => O.z + zs + q) })) : null, marks, route, oprit: t.oprit ? { x: O.x + t.oprit.x, z: O.z + t.oprit.z, label: t.W.custom ? 'A4' : t.W.road || 'A10' } : null, van: B ? { x: B.x, z: B.z, h: B.h, show: fiets.current !== v } : null };
      }
      const marks = [];
      for (const b of BIZ) if (b.x0 != null && b.x1 != null) marks.push({ x: (b.x0 + b.x1) / 2, z: b.side === 'n' ? -6.2 : FAR.front - 1.2, kind: BIZK[b.kind] || 'shop' });
      if (roam) for (const c of roam.chunks) if (c.door) marks.push({ x: c.door.x, z: c.door.z, kind: owns(c.joint) ? 'jointOwned' : 'joint' });
      if (regulars) for (const r of regulars.people) marks.push({ x: r.g.position.x, z: r.g.position.z, kind: 'npc', done: true });
      if (wleven && roam) for (const t of roam.towns()) marks.push(...wleven.marks(t.key));
      const B = oofVeh && oofVeh.B;
      return { ...home, roads: homeRoads(), marks, route, oprit: { x: opritX(), z: RC + 1.5, label: 'A10' }, van: B && oof.visible ? { x: B.x, z: B.z, h: B.h, show: fiets.current !== oofVeh } : null };
    } }); }
rijkaart = createRijkaart({ state, rit: oofDrive, buurt: () => buurt, open: (k) => wijkOpen(k), villa: () => !!(woning && woning.villaOwned()), aerial: () => kmap.warm(), busy: () => state.inPC || state.inDialogue || choiceOpen || transit.busy || !!(phone && phone.isOpen), beep });
plat = createPlattegrond({ solids, player, toast, layout: () => (minimap && wijk && wijk.active ? minimap.layout() : null), setOpen: (o) => { state.inPC = o; }, route: (x, z, label) => { if (buurt) buurt.setPoint(x, z, label); } });
spoed = createSpoed({ THREE, scene, player, state, econ, klok, kit, lam, signTex, addInteract, toast, beep, choice, dialogue, addMoney: mny('verkoop', 'auto'), save: () => writeSave(), objective: () => updateObjective(),
  oof, oofSolid, kangoo, goederen, hal: () => !!(loods && loods.has('hal')), inHall: () => !!(loods && loods.inside()),
  fade: (fn) => transit.go(fn),
  route: (x, z, label) => { if (!buurt) return; if (x == null) buurt.clearRoute(); else buurt.setPoint(x, z, label); },
  makeBag: (id) => prod.makeBag(id), makeNaknik: () => makePerson({ ps2: LOOKS.naknik, headKind: 'nak', shirt: 0xec7d2c, front: 'nak', pants: 0xc45e1a, shoes: 0x3a2a1a, belly: 0.8, skin: 0xe8b890, scale: 0.68, rolled: true }),
  makeShooki: () => { const c = npcs.CAST.find((q) => q.id === 'shooki'); return makePS2Person(lookFromPerson(c.look, HEADS), { scale: c.look.scale, scene }); },
  passerBy: (seed) => passerBy(seed), animate: (p, v, dt) => animate(p, v, dt), naknik: () => state.naknik | 0, kangooOn: () => !!state.district1 && !!(npcs && npcs.met('shooki')),
  drive: (o) => oofDrive.start(o), driving: () => oofDrive.active || !!tripPlan, par: oofDrive.PAR, vanStats: () => garage.stats(), clamp: () => !!garage.ensure().clamp, wijk,
  riding: () => (fiets ? fiets.current : null), dismount: () => { if (fiets && fiets.riding()) fiets.dismount(); }, dockOut: () => { seamSwap = true; try { if (fiets && fiets.riding()) fiets.dismount(); } finally { seamSwap = false; } } /* out at the shed door: no parking checks (playtest 2026-12-10 B5) */, closePC: () => closePC(), openDoor: () => { if (shutterTarget < 1) openShutter(); },
  ready: () => state.step === 'free' && !(state.tut && !state.tut.done) && !mission.active && !tripOn(), away: () => !!mission.active || tripOn(),
  fmtH: (h) => `${String(Math.floor(h) % 24).padStart(2, '0')}:${String(Math.round((h % 1) * 60) % 60).padStart(2, '0')}`, onDelivered: (who) => { if (stats) stats.add('spoed'); if (brep && who === 'eddy') brep.add('kade', 0.5); } });
{ const sc = npcs.CAST.find((c) => c.id === 'shooki'); if (sc) { const show0 = sc.show; sc.show = () => show0() && !(spoed && spoed.shookiBusy()); } } // out with the Kangoo, or carrying bags in his own figure
leven = createStraatLeven({ THREE, scene, player, seen: streetSeen, seam: () => (oofDrive.active && naad && naad.ghost ? wijk.seamOf(naad.ghost) : null), gate: () => { const k = wijk.active && wijk.town ? wijk.town.key : naad && naad.ghost; return k ? wijk.seamOf(k) : null; }, solid, ontoRoad: (...a) => { const k = wijk.active && wijk.town ? wijk.town.key : naad && naad.ghost; return !!k && ontoRoad(k, ...a); }, blockers: () => roadCars(), low: IS_PHONE, bubble: () => bubble(), say: (a, t, c) => say(a, t, c), personSay: (p, t, c) => personBubble(p, t, c || '#9a9a9a'), beep, makeCar: (o) => makeCar(THREE, canvasTex, { ...o, rand: crand }), passerBy: (seed, o) => passerBy(seed, o), animate: (p, v, dt) => animate(p, v, dt),
  quarterCar: (q, i) => (q === 'sand' ? makeCar(THREE, canvasTex, { profile: FANCY_CARS[(i * 5 + 1) % FANCY_CARS.length], paint: FANCY_PAINT[(i * 4 + 2) % FANCY_PAINT.length], rand: crand }) : null), // and its own traffic: SUVs and sports cars
  quarterFolk: (q, i) => (q === 'sand' && i % 5 !== 3 ? makePerson({ ps2: zandLook(i + 12) }) : null), // De Zandwijk dresses its own walkers (js/shoarma.js); one in five is an ordinary Kaaslander
  // (2026-12-06) cyclists who ride round the rotondes' fietspad: an opafiets or a bakfiets with a rider, pedalling like the bike-lane ones
  ringBike: (i) => { const b = makeBike(BIKE_PAINT[(i * 3 + 1) % BIKE_PAINT.length], [10, 4][i % 2]); b.userData.riders = b.userData.seats.map(([sx, sy], k) => { const r = passerBy(170 + i * 7 + k); scene.remove(r); b.add(r); r.position.set(sx - 0.02, sy - 0.9, 0); r.rotation.y = Math.PI / 2; r.userData.arms[0].rotation.x = r.userData.arms[1].rotation.x = -1.0; return r; }); b.userData.phase = i; return b; },
  pedal: (b, v, dt) => { const u = b.userData; for (const w of b.children) if (w.userData.r) w.rotation.z -= v * dt / w.userData.r; else if (w.userData.crank) w.rotation.z -= v * dt * 1.6; u.phase += v * dt * 1.6; u.riders.forEach((r, k) => { const L = r.userData.legs, ph = u.phase + k * 0.7; L[0].rotation.x = -0.9 + Math.sin(ph) * 0.5; L[1].rotation.x = -0.9 - Math.sin(ph) * 0.5; }); },
  eddy: () => (fiets && fiets.current ? { x: fiets.state.x, z: fiets.state.z, r: 1.6, car: fiets.current.kind === 'car', v: fiets.state.v, h: fiets.state.h } : { x: player.position.x, z: player.position.z, r: 0.4 }) });
const KOMIJN = [{ x0: -334, x1: 214, lanes: [-54.5, -51.5], walks: [-59.3, -48.8], rings: KRING.map((x) => ({ x, z: ROT_Z })), ring: KOMIJN_RING }]; // js/roam.js BZ, and its rotondes
window.__sme = { get bazaar() { return bazaar; }, get halte() { return halte; }, get kamer() { return kamer; }, get aanh() { return aanh; }, kaasRit: (c) => kaasRit(c), kLaw: (id) => kLaw(id), TRUCK_SLOTS, get rijkaart() { return rijkaart; }, get denkaas() { return denkaas; }, get vaard() { return vaard; }, get ochtend() { return ochtend; }, get stations() { return stations; }, villaDrive: (now) => { const r = villaDrive(); if (now && tripPlan) opritGo(); return r; }, villaOut: () => villaOut(), get nabilStory() { return nabilStory; }, get kaping() { return oofDrive.kaping; }, get kroon() { return kroon; }, get kraak() { return kraak; }, hangClock, get kroonStraat() { return kroonStraat; }, get kroonDam() { return kroonDam; }, get tegenzet() { return tegenzet; }, get contracten() { return contracten; }, get naad() { return naad; }, get camDbg() { return { chaseH, chaseLow, sunYaw, cam: camera.position.clone(), look: camLook.clone(), neck: HOME_NECK.on }; }, get binnen() { return binnen; }, oprit: () => oprit(), snelreis: { plan: (sure) => snelreisPlan(sure), from: (f, d, g) => snelreisFrom(f, d, g), quote: snel.quote }, raidRefused: () => raidRefused(), wayToJoint: (id) => wayToJoint(id), talkNaknik: (n) => talkNaknik(n), talkSchmatzel: () => talkSchmatzel(), get naknikim() { return naknikim; }, get vbel() { return vbel; }, get kaassan() { return kaassan; }, get kaaskorf() { return kaaskorf; }, get shoarmawijk() { return shoarmawijk; }, get verhaal() { return verhaal; }, updateObjective: () => updateObjective(), get zaak() { return zaak; }, get razmeet() { return razmeet; }, razWin: () => razWin(), get markt() { return markt; }, get stoep() { return stoep; }, get imperium() { return imperium; }, get potjes() { return potjes; }, get naam() { return naam; }, get cjibPost() { return cjibPost; }, get parkeren() { return parkeren; }, get scanauto() { return scanauto; }, doHit: (s) => doHit(s), get leven() { return leven; }, get oofDrive() { return oofDrive; }, get garage() { return garage; }, get bills() { return bills; }, get wijkMod() { return wijk; }, get oofObj() { return oof; }, streetHonked: (E) => streetHonked(E), get wleven() { return wleven; }, get minimap() { return minimap; }, get tripPlan() { return tripPlan; }, get oofVeh() { return oofVeh; }, driveOof: () => driveOof(), driveNow: (id = null, wk = null) => { startDrive(id, wk); if (tripPlan) opritGo(); }, tripGo: () => { if (tripPlan) opritGo(); return !!oofDrive.active; } /* the planned trip (a Klusbord kaping) straight onto the oprit */, /* test hook: plan the route and go straight onto the snelweg (the README drive section) */ arriveHome: () => arriveHome(), wayToJoint: (id) => wayToJoint(id), rootCull, get dents() { return dents; }, updateStreet: (dt) => updateStreet(dt), ramSweep: (v, sp) => ramSweep(v, sp), get cyclists() { return cyclists; }, get ramming() { return ramming; }, get walkers() { return walkers; }, get traffic() { return traffic; }, hitStreet: (p, f, sp) => hitStreetPerson(p, f, sp), get fiets() { return fiets; }, get stations() { return stations; }, toast: (a, b, t) => toast(a, b, t), get top10() { return top10; }, get blokaas() { return blokaas; }, get inricht() { return inricht; }, get regulars() { return regulars; }, get spoed() { return spoed; }, get wijk() { return wijk; }, get goederen() { return goederen; }, get orders() { return orders; }, get pahuis() { return pahuis; }, get henk() { return henk; }, get freddy() { return freddy; }, get leven() { return leven; }, get stats() { return stats; }, get stam() { return stam; }, get klok() { return klok; }, get politie() { return politie; }, get roam() { return roam; }, get hub() { return hub; }, get vandaag() { return vandaag; }, get brep() { return brep; }, get winkels() { return winkels; }, get bills() { return bills; }, get buurt() { return buurt; }, get bfolk() { return bfolk; }, get world() { return world; }, get venues() { return venues; }, get autobestel() { return autobestel; }, get johan() { return johan; }, get loods() { return loods; }, get fiets() { return fiets; }, get guide() { return guide; }, score, media, get work() { return work; }, weegzeef, get prod() { return prod; }, get solli() { return solli; }, tips, tutorial, kangoo, woning, HOME_DOORS, snapCam: () => { camPos.copy(player.position).add(new THREE.Vector3(0, CAM_H[0] * zoom, CAM_H[1] * zoom)); camLook.copy(player.position).setY(0.8); }, startNewGamePlus, charStats, post, autoQ, startLevel, startDrive, oofDrive, own: ownTerritories, checkDistrict, LEVELS: mission.LEVELS, writeSave, readSave, solids, clearSave, SAVE_KEY, scene, camera, renderer, makeBike, mission, BOUNDS,  clearPlayerSplats, playerSplats, nabil, schmatzel, talkNabil, talkSchmatzel, openJointDoor, JS, giveMaboota, equip, swing, spawnOfficer, officers, gulls, ducks, knock, bump, say, traffic, cyclists, walkers, openShopDoor, PS, oof, talkRussian, russian, openShop, paintHead, HEADS, setZoom: (z) => { zoom = z; }, dad, player, state, junkDefs, loods, talkDad, openPC, closePC, nextLine, sellItem, buyTable, hireNaknik, econ, ws, garage, crew, heists, siegeOver, naknikim, talkNaknik, oof, gulls, get inspector() { return inspector; }, law, razimVisit, get razim() { return razim; }, get razimM() { return razimM; }, get npcs() { return npcs; }, get freddy() { return freddy; }, get activists() { return activists; }, get phone() { return phone; }, get mcwey() { return mcwey; }, get chats() { return chats; }, folk, folkCtx, balloons, dialogue };
// save test hooks (dev/saves.html, QA): export the save text, import one (applied on the next Continue), and check that
// every saved field survives a save + read unchanged
window.__sme.save = {
  version: SAVE_VER, fields: () => saveFields(),
  export: () => { try { return localStorage.getItem(slotKey(activeSlot())); } catch (e) { return null; } },
  import: (json) => { const d = typeof json === 'string' ? JSON.parse(json) : json; if (!d || typeof d.state !== 'object') throw new Error('not a save'); localStorage.setItem(slotKey(activeSlot()), JSON.stringify(d)); savedGame = readSave(); return true; },
  roundTrip: () => { if (!writeSave()) return { ok: false, why: 'not saved (title screen, a mission, or blocked storage)' }; const d = readSave(); const diff = diffFields(state, d.state); return { ok: !diff.length, diff, v: d.v }; },
};
aeroWorld = createAeroWorld({ THREE, scene, renderer, hemi, sun, water, post, busy: () => mission.active });
// running people over (js/ramming.js). Tristan 2026-11-29: "not on everybody ... the bike lane ... the dogwalker". The vehicle is a
// capsule from its tail to its nose, so the front wheel or the bumper hits, not only Eddy's seat; everybody on the street counts:
// walkers and whatever they walk (dog, kid, pram), the district folk, the ticket inspectors, cyclists in the bike lane (they come
// off their bike), the protest picket.
let ramPicketT = 0;
function ramSweep(v, sp) {
  const B = fiets.state, fx = Math.sin(B.h), fz = Math.cos(B.h), car = v.kind === 'car';
  const front = car ? (v.half || 2) + 0.2 : 0.95, back = car ? (v.half || 2) : 0.8, R = (car ? 0.95 : 0.35) + 0.3;
  const hits = (x, z, r = 0) => { const dx = x - B.x, dz = z - B.z, t = Math.max(-back, Math.min(front, dx * fx + dz * fz)); return Math.hypot(dx - fx * t, dz - fz * t) < R + r; };
  // (2026-12-09 Tristan: "police chase me when I did nothing") whose fault it is: only the nose going into somebody at more than a
  // walking pace is Eddy's. Somebody who steps or rides into the side of the van gets knocked back, says sorry, and calls nobody.
  const nose = (x, z) => { const dx = x - B.x, dz = z - B.z; return dx * fx + dz * fz > front - (car ? 1.1 : 0.6); }, fast = sp > 4.5;
  const atFault = (x, z) => fast && nose(x, z);
  const f = { x: fx, z: fz }, k = v === oofDrive.vehicle() ? 1.15 : car ? 1 : 0.7;
  const people = [...walkers.filter((w) => !(w.userData.walk && w.userData.walk.home)), ...officers.map((o) => o.p), ...(leven && leven.on ? leven.folk.filter((q) => q.on).map((q) => q.p) : [])];
  for (const w of people) {
    if (!w.visible || w.userData.down > 0) continue;
    const cp = w.userData.walk && w.userData.walk.comp, cpHit = !!(cp && cp.obj && cp.obj.visible && !(cp.obj.userData.ram) && hits(cp.obj.position.x, cp.obj.position.z, 0.1));
    if (cpHit) ramming.fling(cp.obj, fx, fz, sp * k * 0.9, { line: cp.type === 'dog' ? 'KAI! KAI!' : undefined });
    if (cpHit || hits(w.position.x, w.position.z)) { const own = atFault(w.position.x, w.position.z) || (cpHit && atFault(cp.obj.position.x, cp.obj.position.z)); // the leash drags the owner along
      if (own) hitStreetPerson(w, f, sp * k * (cpHit ? 0.6 : 1)); else { const dx = w.position.x - B.x, dz = w.position.z - B.z, L = Math.hypot(dx, dz) || 1; hitStreetPerson(w, { x: dx / L, z: dz / L }, Math.min(3, sp * 0.4), false); } }
    if (cpHit) personBubble(w, cp.type === 'dog' ? 'MIJN HOND!' : cp.type === 'kid' ? 'MIJN KIND!' : 'Mijn kinderwagen!', '#ff4a4a');
  }
  for (const c of cyclists) {
    const u = c.userData; if (!c.visible || u.crash) continue;
    const at = [[c.position.x, c.position.z], [c.position.x + u.len * 0.8, c.position.z], [c.position.x - u.len * 0.8, c.position.z]].filter(([x, z]) => hits(x, z, 0.15));
    if (at.length) crashCyclist(c, fx, fz, sp * k, at.some(([x, z]) => atFault(x, z)));
  }
  if (activists && activists.people && performance.now() > ramPicketT) for (const q of activists.people) { if (!q.visible) continue; const wp = q.getWorldPosition(new THREE.Vector3()); if (hits(wp.x, wp.z)) { ramPicketT = performance.now() + 900; activists.melee(new THREE.Vector3(fx, 0, fz)); break; } }
}
// a cyclist Eddy rode or drove into: the riders come off (ragdolls), the bike falls over in the lane; when they are back up
// they pick it up and ride on
function crashCyclist(c, fx, fz, sp, fault = true) {
  const u = c.userData; u.crash = { n: u.riders.length, t: 0, tip: (Math.random() < 0.5 ? -1 : 1) * 1.35 }; u.v = 0;
  for (const r of u.riders) {
    const ru = r.userData; ru.seat = { pos: r.position.clone(), rot: r.rotation.clone(), sy: r.scale.y }; ru.cyclist = c;
    scene.attach(r); r.rotation.set(0, r.rotation.y, 0); r.scale.y = 1;
    hitStreetPerson(r, { x: fx, z: fz }, fault ? Math.max(4, sp * 0.85) : Math.min(3, sp * 0.4), fault);
  }
  bell(); if (u.bubble) say(u.bubble, ['MIJN FIETS!', 'Ik had VOORRANG!', 'Fietspad! FIETSPAD!', 'Mijn wiel is een pretzel!'][Math.floor(Math.random() * 4)], '#2fb8a8');
}
function remountCyclist(r) {
  const ru = r.userData, c = ru.cyclist; if (!c) return; ru.cyclist = null;
  const u = c.userData; if (u.crash) { u.crash.n--; const rx = Math.max(c.position.x - 8, Math.min(c.position.x + 8, r.position.x)); u.crash.x = (u.crash.x === undefined ? rx : (u.crash.x + rx) / 2); }
  c.add(r); if (ru.seat) { r.position.copy(ru.seat.pos); r.rotation.copy(ru.seat.rot); r.scale.y = ru.seat.sy; } r.position.y = ru.seat ? ru.seat.pos.y : r.position.y;
  if (u.crash && u.crash.n <= 0) { c.position.x = u.crash.x; c.rotation.x = 0; u.crash = null; }
}
// Eddy's vehicle against another one, in the streets (2026-12-25, js/botsing.js: "crashes cause a bumping of both vehicles"). Asked by
// js/bikes.js every frame he drives, with where he is about to be (p): each car he touches shares its speed with his by weight and is
// then pushed along for as long as he keeps his foot down. Who drove into whom does not matter for that. The crash itself (dents, noise,
// the driver's opinion, the bystanders) is told once. Returns the boxes of the cars he touches: they are not walls to him this frame.
const VT_ME = {}, VT_OB = {}, VT_LAST = new WeakMap(), VT_OUT = [];
function vanTouch(v, p, dt) {
  VT_OUT.length = 0; const B = v.B, half = v.half || 2, wid = v.width || 1.8, now = performance.now() / 1000;
  const one = (obj, oh, ow, kind, ctl, sol) => {
    if (!obj.visible || obj === v.obj) return; const dx = obj.position.x - p.x, dz = obj.position.z - p.z, far = half + oh + 1; if (dx > far || dx < -far || dz > far || dz < -far) return;
    const a = B.h - Math.PI / 2; VT_ME.x = p.x; VT_ME.z = p.z; VT_ME.ux = Math.cos(a); VT_ME.uz = -Math.sin(a); VT_ME.h = half; VT_ME.w = wid / 2;
    const q = boxHit(VT_ME, footInto(VT_OB, obj, oh, ow)); if (!q) return; if (sol && !sol.off) { sol.off = true; VT_OUT.push(sol); }
    const sh = ramming ? ramming.speedOf(obj) : null, ox = sh ? sh.vx : ctl ? (ctl.v || 0) * (ctl.dir || 1) : 0, oz = sh ? sh.vz : 0, sl = B.sl || 0, hh = B.vh != null ? B.vh : B.h, fx = Math.sin(B.h), fz = Math.cos(B.h);
    const ex = Math.sin(hh) * B.v + sl * fz, ez = Math.cos(hh) * B.v - sl * fx, close = -((ex - ox) * q.nx + (ez - oz) * q.nz), mine = -(ex * q.nx + ez * q.nz), L = VT_LAST.get(obj) || VT_LAST.set(obj, { t: -9 }).get(obj), first = now - L.t > 0.7; L.t = now;
    // is it to be moved? a knock moves it, and what is already sliding or rolling on; leaning against a car that stands there does not
    const side = Math.abs(q.nx * fx + q.nz * fz) < 0.5, roll = !sh && ctl && -q.nx * (ctl.dir || 1) > 0.8 && close < 4 && ctl.v > 0.3, go = (!!sh || roll || close > 1.2) && !(ramming && ramming.still()), part = side ? 0.7 : 0, w = share(close + part, MASS.van, go ? (kind === 'parked' ? 1.1 : MASS.car) : 1e4);
    if (close + part > 0) { shoveVan(B, q.nx * w.a, q.nz * w.a);
      if (roll) ctl.v += w.b; // a nudge in the back of a car that drives on: it gets a push, nobody stops
      else if (go && ramming && close > 0) { const lever = -q.nx * (obj.position.z - p.z) + q.nz * (obj.position.x - p.x); ramming.push({ obj, half: oh, width: ow, kind, ctl, solid: sol }, -q.nx * w.b, -q.nz * w.b, first ? Math.max(-1.4, Math.min(1.4, lever)) * Math.min(1.3, w.b * 0.13) : 0, first ? close : 0); } }
    if (side) { slideAlong(B, Math.atan2(-q.nz, q.nx), dt); B.v *= 1 - Math.min(0.4, dt * 0.15); }
    const e = ease(q.d, dt); p.x += q.nx * e; p.z += q.nz * e;
    if (first && close > 2.2) vanCrashed(v, { obj, kind, ctl, half: oh }, q, close, mine);
  };
  for (const c of traffic) one(c, c.userData.half, c.userData.width || 1.8, 'traffic', c.userData, c.userData.solid);
  if (leven && leven.on) for (const c of leven.cars) if (c.on) one(c.g, c.half, c.hw * 2, 'leven', c, c.sol);
  for (const f of fiets.fleet) if (f.kind === 'car' && f !== v && !f.quiet) one(f.obj, f.half || 2, f.width || 1.8, 'parked', null, f.solid);
  return VT_OUT.length ? VT_OUT : null;
}
// the way the road runs under Eddy's wheels, for js/stuur.js: the snelweg knows its own (js/rit.js), the streets run along x and z
const STREET_DIR = { h: 0, k: 0 };
function roadDir(v, B) { const r = oofDrive.active && v === oofDrive.vehicle() && oofDrive.roadDir ? oofDrive.roadDir(B) : null; if (r) return r; STREET_DIR.h = Math.round(B.h / (Math.PI / 2)) * Math.PI / 2; return STREET_DIR; }
function vanCrashed(v, e, q, close, mine) { // one crash: metal, dents on both, who says what. mine: how much of it was Eddy's own speed
  const B = v.B, px = (B.x + e.obj.position.x) / 2, pz = (B.z + e.obj.position.z) / 2, P = new THREE.Vector3(px, 0.65, pz);
  carCrash2(close, 0); if (close > 4) streetCrashed(px, pz); if (oofDrive.active && v === oofDrive.vehicle()) oofDrive.crash(close); if (autobestel) autobestel.onCrash(v, close); if (stats) stats.add('crashes', 1);
  camPos.y += Math.min(0.35, close * 0.03);
  v.obj.userData.half = v.obj.userData.half || v.half; e.obj.userData.half = e.obj.userData.half || e.half;
  dents.hit(v.obj, P, new THREE.Vector3(q.nx, 0, q.nz), close * 0.85); dents.hit(e.obj, P, new THREE.Vector3(-q.nx, 0, -q.nz), close);
  if (e.ctl) { e.ctl.crashT = 1.6; if (mine < close * 0.5) { honk(); if (e.obj.userData.bubble) say(e.obj.userData.bubble, CRASH_SAY[Math.floor(Math.random() * CRASH_SAY.length)]); } }
}
// the car Eddy just rode into on a bike (js/bikes.js onCrash): the nearest one in front of his nose gets shoved (js/ramming.js)
function shoveCarAhead(v, sp) {
  if (v.kind === 'car') { const now = performance.now(); if (now - (v.dentT || 0) < 400) return; v.dentT = now; const B = fiets.state, fx = Math.sin(B.h), fz = Math.cos(B.h); v.obj.userData.half = v.obj.userData.half || v.half; dents.hit(v.obj, new THREE.Vector3(B.x + fx * ((v.half || 2) + 0.1), 0.6, B.z + fz * ((v.half || 2) + 0.1)), new THREE.Vector3(-fx, 0, -fz), sp * 0.6); return; } // a car into something that stands (a wall, a lamp post): his own bonnet; other cars are vanTouch()'s
  const B = fiets.state, fx = Math.sin(B.h), fz = Math.cos(B.h), reach = (v.half || 0.9) + 1.2, nx = B.x + fx * reach, nz = B.z + fz * reach;
  const cands = [...traffic.map((c) => ({ obj: c, half: c.userData.half, width: c.userData.width || 1.8, kind: 'traffic', ctl: c.userData })),
    ...(leven && leven.on ? leven.cars.filter((c) => c.on).map((c) => ({ obj: c.g, half: c.half, width: c.hw * 2, kind: 'leven', ctl: c })) : []),
    ...fiets.fleet.filter((f) => f.kind === 'car' && f !== v && f.obj.visible && !f.quiet).map((f) => ({ obj: f.obj, half: f.half || 2, width: f.width || 1.8, kind: 'parked', solid: f.solid }))];
  let best = null, bd = 1e9;
  for (const e of cands) { if (!e.obj.visible) continue; const d = Math.hypot(e.obj.position.x - nx, e.obj.position.z - nz) - e.half; if (d < 1.6 && d < bd) { bd = d; best = e; } }
  if (best && best.ctl && (best.kind === 'traffic' || best.kind === 'leven')) { // (playtest 2026-11-30) what counts is the closing speed: rolling into the back of a car that drives the same way is a nudge, not a ram
    const tv = (best.ctl.v || 0) * (best.ctl.dir || 0) * fx; sp = Math.max(0, sp - Math.max(0, tv)); if (sp < 3) return; }
  if (best) ramming.shove(best, fx, fz, sp, v === oofDrive.vehicle() ? 0.85 : v.kind === 'car' ? 0.6 : 0.22);
  if (v.kind !== 'car') return;
  { const now = performance.now(); if (now - (v.dentT || 0) < 400) return; v.dentT = now; } // grinding along a car: one dent per knock, not one a frame (playtest 2026-11-30: 3 s of frame time in a 20 s drive)
  const P = new THREE.Vector3(B.x + fx * ((v.half || 2) + 0.1), 0.6, B.z + fz * ((v.half || 2) + 0.1)); v.obj.userData.half = v.obj.userData.half || v.half;
  dents.hit(v.obj, P, new THREE.Vector3(-fx, 0, -fz), sp * (best ? 0.85 : 0.6)); // Eddy's own bonnet
  if (best) { best.obj.userData.half = best.obj.userData.half || best.half; dents.hit(best.obj, P, new THREE.Vector3(fx, 0, fz), sp); if (best.ctl) best.ctl.crashT = 1.6; }
}
const OMA = { x: -0.5, z: -6.55, h: Math.PI / 2 };
fiets = createFiets({ talkedAt: () => dlgClosedAt, honk: () => { claxon(); if (oofDrive.active) oofDrive.honked(); else streetHonked({ x: fiets.state.x, z: fiets.state.z, h: fiets.state.h, v: fiets.state.v }); }, onBorrow: (v) => { v.obj.userData.moved = true; if (v.solid) v.solid.moved = true; if (v.kind === 'car') { stats.add('borrowed'); if (!(autobestel && autobestel.onBorrow(v))) politie.witness('theft', v.obj.position.x, v.obj.position.z); } },
  onLeave: (v) => { if (seamSwap || (oofDrive && v === oofDrive.vehicle())) return; if (autobestel) autobestel.onLeave(v); if (parkeren && !oofDrive.active) parkeren.onLeave(v); }, onMount: (v) => { if (parkeren && !seamSwap) parkeren.onMount(v); }, camToggle: () => toggleDriveCam(),
  touch: (v, p, dt) => vanTouch(v, p, dt), roadDir: (v, B) => roadDir(v, B),
  onMove: (v, d, sp) => { stats.add(v.kind === 'car' ? 'driven' : 'biked', d); if (sp > 3) ramSweep(v, sp); },
  THREE, scene, player, keys, collide, addInteract, toast, beep, bell, canvasTex, park: OMA, // against the loods front, east of the roller door (Tristan 2026-12-06: not in the PRIVÉ drive)
  onCrash: (v, sp) => { if (!oofDrive.active && v.kind === 'car' && sp > 4) streetCrashed(fiets.state.x, fiets.state.z); if (oofDrive.active && v === oofDrive.vehicle()) oofDrive.crash(sp); if (autobestel) autobestel.onCrash(v, sp); if (ramming) shoveCarAhead(v, sp); },
  waits: () => state.step !== 'free' && dad.visible && !dad.userData.leaving && Math.hypot(dad.position.x - OMA.x, dad.position.z - OMA.z) < 3, // Pa stands beside it with something to say: his talk first
  busy: () => mission.active, frozen: () => state.inDialogue || state.inPC || !!(phone && phone.isOpen) || isPaused(), knocked: () => knock.t > 0 && !tripOn() });
// ================================================================== OPEN DRIVE (2026-11-30, Tristan: "driving to and from every location
// should be open world"). The Oofmobiel on the kade is a car in the ride system like any other: E gets Eddy behind the wheel, he
// drives it anywhere in Kipkruidenkwartier and parks it where he likes. Every trip out of the district (the map's "Wijs de weg",
// a spoed run, Pa at Schiptagat, a Nachtklus) is a plan: the route arrow points at the van, then at the A10 oprit at the east end
// of the kade. Only there, where he leaves the district, does the screen go dark and the snelweg load (js/rit.js), so a phone
// never holds two districts at once. Back home he comes off the A10 onto the kade still at the wheel.
const OOF_BAY = { x: oof.position.x, z: oof.position.z, r: oof.rotation.y }, OOF_SOL = { minx: oofSolid.minx, maxx: oofSolid.maxx, minz: oofSolid.minz, maxz: oofSolid.maxz };
const opritX = () => Math.min(213, WALK.x1 - 3);
let halte = null, oofT = 0, opritAsk = false, tutRoute = false, opritHint = false;
oofVeh = fiets.adopt(oof, { kind: 'car', name: 'Oofmobiel', own: true, quiet: true, solid: oofSolid, half: 2.6, width: 2.0, k: { vmax: 17, acc: 7.5, curve: 3, brake: 16, rev: -5, turn: 1.5, grip: 4.5, r: 1.0, nose: 1.9 } });
function parkOofBay() { oof.position.set(OOF_BAY.x, 0, OOF_BAY.z); oof.rotation.set(0, OOF_BAY.r, 0); Object.assign(oofSolid, OOF_SOL); }
// (2026-12-08) the route guide while driving (js/routeguide.js): the arrow over the van points at the route point of js/buurt.js,
// and on the A10 and its 80 roads chevrons on the road show the lane to take (js/ringweg.js path())
let routeGuide = null, rgPathT = 0, rgPath = null;
// (2026-12-25, js/rijstrook.js) the arrows keep to the lanes everywhere: the lanes of Eddy's own quarter, for a car and for a bike (the red fietspad along the quay)
const homeNets = {}; function homeNet(bike) { const k = bike ? 'bike' : 'car'; if (homeNets[k]) return homeNets[k];
  const RX = [CROSS[0] - 5, CROSS[CROSS.length - 1] + 4], L = gridLanes([{ x0: -345, x1: 226, z: bike ? [ROAD.bike0 + 0.6, ROAD.bike1 - 0.6] : [RC - 1.5, RC + 1.5] }, { x0: RX[0], x1: RX[1], z: KOMIJN[0].lanes, rings: KRING.map((x) => ({ x, z: ROT_Z })) }],
    CROSS.map((x) => ({ x, z0: ROT_Z + (KRING.includes(x) ? 8 : 4.5), z1: bike ? ROAD.bike0 - 0.6 : RC - 4, o: 1.3 })), RING_R.komijn, 8.5);
  return (homeNets[k] = laneNet(L)); }
function lanePathOf(B, rt, y) {
  if (oofDrive && oofDrive.active) return oofDrive.lanePath(rt, y); const van = { x: B.x, z: B.z, y, h: B.h };
  if (wijk && wijk.active) return wijk.lanePath(van, rt); if (BOUNDS.cur) return null;
  return homeNet(fiets.current && fiets.current.kind !== 'car').path(van, [[rt.x, rt.z]], 5, 80); }
function routeGuideTick(dt) {
  if (!routeGuide) routeGuide = createRouteGuide({ THREE, scene });
  const B = fiets && fiets.riding() && !(mission && mission.active) ? fiets.state : null, rt = buurt && buurt.route;
  if (!B || !rt || state.inPC) { routeGuide.hide(); rgPath = null; return; }
  const g = fiets.current && fiets.current.obj, trip = !!(oofDrive && oofDrive.active);
  if ((rgPathT -= dt) <= 0) { rgPathT = 0.2; rgPath = lanePathOf(B, rt, g ? g.position.y : 0); }
  routeGuide.update(dt, { van: { x: B.x, z: B.z, y: g ? g.position.y : 0 }, target: { x: rt.x, z: rt.z }, path: rgPath, town: !trip, cam: camera, phone: IS_PHONE });
}
function driveOof() {
  if (!oofVeh || mission.active || tripOn() || fiets.riding() || !oof.visible) return;
  fiets.mount(oofVeh); if (fiets.current !== oofVeh) return; oofT = 0; opritAsk = false;
  if (naad && !oofDrive.built()) setTimeout(() => { if (!oofDrive.active) oofDrive.prebuild(); }, 600); // the snelweg network, built while Eddy pulls out (once)
  if (tripPlan) { if (buurt) buurt.setPoint(opritX(), RC + 1.5, `A10 · ${tripPlan.o.to}`); toast(tripPlan.o.to.toUpperCase(), `Drive <b>east</b> along the kade to its end (the arrow): the <b>Eddylaan</b> takes you to the <b>A10</b>, and the A10 to ${tripPlan.o.to}.`, 4.5); }
  else toast('OOFMOBIEL', `Drive anywhere in Kipkruidenkwartier and park where you like (${isTouchUI() ? '<b>UITSTAPPEN</b>' : '<b>E</b>'} to get out). The other districts are down the <b>A10</b>: drive on east past the end of the kade onto the <b>Eddylaan</b> (stop at the end of the kade to pick a destination).`, 4.5); // the touch button's name on a tablet (playtest 2026-12-11 D6)
}
{ const startIn = oofDrive.start; oofDrive.start = (o) => { // the outermost wrapper: a trip from home waits for Eddy at the oprit
  if (o.skipStreet) return startIn(o); // from a district (js/wijk.js) or the oprit itself: straight onto the snelweg
  if (tripOn() || mission.active) return false;
  if (tripPlan && tripPlan.o.onDone) { const old = tripPlan.o; tripPlan = null; old.onDone({ arrived: false, cancelled: true, pay: 0, time: 0 }); }
  tripPlan = { o }; prebuildFor(o);
  const riding = fiets.current === oofVeh;
  if (buurt) { if (riding) buurt.setPoint(opritX(), RC + 1.5, `A10 · ${o.to}`); else buurt.setPoint(oof.position.x, oof.position.z + 2.6, 'Oofmobiel'); }
  toast(`ROUTE · ${o.to.toUpperCase()}`, riding ? `East along the kade to its end, the Eddylaan to the <b>A10</b>, then on to ${o.to}.` : `Get in the <b>Oofmobiel</b> and drive east to the end of the kade. The Eddylaan takes you to the <b>A10</b>, and the A10 to ${o.to}.`, 5);
  updateObjective(); return true;
};
oofDrive.go = (o) => startIn(o); }
function opritGo() { // onto the A10: the loading screen, and the snelweg
  const P = tripPlan; if (!P) return; tripPlan = null;
  const R0 = oofDrive.ROUTES[P.o.airport ? 'air' : P.o.theme] || oofDrive.ROUTES.lampas;
  transit.go(() => opritRun(P), { card: { kicker: `${R0.a === 'A10' ? 'A10 ring' : `A10 → ${R0.a}`} · afrit ${R0.afrit}`, title: P.o.to, sub: R0.via ? `via ${R0.via}${R0.gang ? ` · ${R0.gang} turf at the end` : ''}` : '', theme: 'snelweg', art: `${R0.a}|${R0.via || P.o.to}`, tips: 'drive' } }); // the van parks itself behind the card, not in view
}
function opritRun(P) {
  const o = { ...P.o }; let paid = false;
  if (o.jump) { halte.ride(); o.run = false; o.noPay = true; } // snelreis: never the day's paid delivery run (that one you drive yourself)
  if (o.run) { if (econ.canDrive()) { econ.work('rit'); paid = true; } else o.noPay = true; } // the day's paid delivery run, or just a drive
  const done = o.onDone; o.onDone = (res) => { res.paid = paid; if (done) done(res); };
  if (fiets.current === oofVeh) fiets.dismount();
  parkOofBay(); if (buurt) buurt.clearRoute();
  oofDrive.go({ ...o, skipStreet: true }); if (!oofDrive.active) { tripPlan = P; driveOof(); } // refused (a mission, a ride): keep the plan
}
function opritOn() { // (2026-12-09, js/naad.js) the destination is set: drive on out onto the Eddylaan, no loading card (the old oprit when the neck is shut)
  if (!naad || !HOME_NECK.on || !tripPlan) { opritGo(); return; }
  opritAsk = true; if (buurt) buurt.setPoint(HOME_NECK.x + 30, RC - 3.5, `Eddylaan · ${tripPlan.o.to}`); toast(tripPlan.o.to.toUpperCase(), `Drive on east onto the <b>Eddylaan</b>: it takes you to the <b>A10</b>, and the sat-nav takes it from there.`, 4);
}
function oprit() {
  if (tripOn() || mission.active || state.inDialogue || choiceOpen || opritAsk) return;
  opritAsk = true; oofVeh.B.v = 0;
  if (tripPlan && tripPlan.o.raidId && raidBlock()) { const old = tripPlan.o; tripPlan = null; if (buurt) buurt.clearRoute(); if (old.onDone) old.onDone({ arrived: false, cancelled: true, pay: 0, time: 0 }); raidRefused(); return; } // worked since the route was set
  if (tripPlan) { const q = snelQuote(tripPlan); if (!q || state.step !== 'free' || tripPlan.o.kaping || tripPlan.o.trailer) { opritOn(); return; }
    choice(halte.NAME, `"${tripPlan.o.to}? You drive, or shall I?"<br><small>Snelreis: ${snel.label(q)}. No flitsers, no ring, and no delivery pay.</small>`, ['Drive · A10', `Snelreis · W ${q.w.toLocaleString('nl-NL')}`], (i) => { if (i === 1) snelreisPlan(true); else opritOn(); }, 0); return; }
  const ks = Object.keys(wijk.WIJKEN).filter(wijkOpen), W = wijk.WIJKEN;
  if (woning && woning.villaOwned()) ks.push('villa'); // (2026-12-24) Eddy's house off the A9
  const sn = state.step === 'free'; // (2026-12-07) or Snelreis: Mo's chauffeur drives (js/snelreis.js)
  choice(halte.NAME, `"Where to, boss?"<br><small>(Set a route on the PC map and the van knows the way.)</small>${raidBlock() ? `<br><b>${raidBlock()}</b> <small>A drive now is a delivery run.</small>` : ''}`, [...ks.map((k) => (k === 'villa' ? `${VILLA_NAME} · A4, A9 afrit 3 (home)` : `${W[k].name} · ${k === 'air' ? 'A4' : k === 'haag' ? 'A4, past Schiptagat' : W[k].road || 'A10'}`)), ...(sn ? ['Snelreis · Nico drives'] : []), 'Turn back'], (i) => { if (sn && i === ks.length) { snelreisFrom('home', ks, (k) => { startDrive(null, k, true); snelreisPlan(true); }); return; } if (i >= ks.length) return; const k = ks[i];
    if (k === 'villa') { villaDrive(); opritOn(); return; }
    // (2026-12-06) a plain drive is the day's paid delivery run, and that makes today a work day: no raid after it. On a free day
    // with a joint to take down there, ask first, so a raid trip doesn't quietly cost the raid (Tristan: "the game never tells")
    const raidable = econ.canRaid() && !econ.today().plan && ACT_JOINTS.some((j) => wijkOf(j[1]) === k && j[3] && j[3]() && (!owns(j[1]) || econ.isRetaken(j[1])));
    if (!raidable) { startDrive(null, k); opritOn(); return; }
    choice('Eddy Jr.', `${W[k].name}. A delivery run, or a raid?<br><small>The delivery run pays and earns a sales visit (one buyer pays more tonight), but makes today a <b>work day</b>: no raid until tomorrow. A raid takes the whole day, and with the van out Shooki's courier keeps ${Math.round(econ.COURIER_CUT * 100)}% of tonight's trade.</small>`, ['Raid trip (keep the day free)', 'Delivery run (pays, no raid today)'], (r) => { startDrive(null, k, r === 0); opritOn(); }, null);
  });
}
// ---- Eddy's house off the A9 (2026-12-24, js/woning.js HOMES 'villa', js/rit.js ROUTES.villa): Hoekhuis Badkaasdorp stands at the
// slip road of afrit 3 (js/hoekhuis.js). Going there is a trip like any other (the A10, Knooppunt De Nieuwe Kaas, the A4 and the A9), with no pay and
// no ambush; parking on its paving takes Eddy straight in. Its front door starts the drive back: the street behind the house, over the
// viaduct, the A9 the other way, and at the knooppunt home to the kade at the wheel.
const VILLA_NAME = 'Hoekhuis Badkaasdorp';
function villaDrive() { // plan it (the oprit, the PC): the van takes Eddy out along the kade like any trip
  if (!woning || !woning.villaOwned()) return false;
  return oofDrive.start({ van: garage.stats(), from: 'Kipkruidenkwartier', to: VILLA_NAME, theme: 'villa', noPay: true, onDone: (res) => villaDone(res) });
}
function villaDone(res) { clearPlayerSplats(); clock.getDelta(); if (res.cancelled) return; if (!res.arrived) { afterDrive(res); return; } writeSave(); updateObjective(); }
function villaArrive() { if (woning) woning.enterHome(woning.VILLA, true); }
function villaOut() { // the villa's front door: into the van on the drive, and the A9 home
  if (!tripOn() && !mission.active) oofDrive.go({ van: garage.stats(), from: VILLA_NAME, to: 'Kipkruidenkwartier', theme: 'villa', noPay: true, villaOut: true, skipStreet: true, onDone: (res) => villaDone(res) });
  woning.outOfHome(); // also when the trip starts: he is out of the house
  if (!oofDrive.active) { player.position.set(oof.position.x + 1.9, 0, oof.position.z + 2.2); window.__sme.snapCam(); toast('NAAR HUIS', 'Mo gives you a lift back to the warehouse.', 3); }
}
function arriveHome(bay = false) { // off the A10, onto the kade, still at the wheel: the warehouse is down the street
  if (!oofVeh) return;
  if (bay) { parkOofBay(); oof.visible = true; player.visible = true; player.position.set(oof.position.x + 1.9, 0, oof.position.z + 2.2); player.rotation.set(0, 0, 0); opritAsk = false; if (buurt) buurt.clearRoute(); window.__sme.snapCam(); if (state.step !== 'bazaar') toast('KIPKRUIDENKWARTIER', "Mo's chauffeur parks the Oofmobiel in front of Eddy & Zn and walks to the tram.", 3.4); return; } // snelreis: door to door
  const x = opritX() - 9, z = RC - 1.4;
  if (roam) { const c = roam.chunks.find((q) => x >= q.a && x < q.b); if (c && state.step === 'free') roam.prebuild(c.id); } // built behind the loading screen
  oof.position.set(x, 0, z); oof.rotation.set(0, Math.PI, 0); oof.visible = true; player.position.set(x, 0, z);
  fiets.mount(oofVeh); oofVeh.B.v = 6; oofT = 0; opritAsk = true;
  if (buurt) buurt.setPoint(OOF_BAY.x, OOF_BAY.z + 3, 'Eddy & Zn');
  window.__sme.snapCam(); toast('KIPKRUIDENKWARTIER', 'Off the A10 and back on the kade. The warehouse is down the street: park the Oofmobiel wherever you like.', 4);
}
// ================================================================== DE NAAD (2026-12-09, Tristan: "district driving should feel the same as
// highway driving, the switch between them seamless both ways, maybe even open world"): js/naad.js stitches the snelweg network onto
// every district town and onto the east end of the kade. Here: the kade's neck into the Eddylaan, and the hand-overs of the van.
const HOME_SEAM = { x: HOME_NECK.x, z: RC, h: -Math.PI / 2 }; // heading into the kade: west
// Mo's halte (js/halte.js, 2027-01-01): where the way out asks where to. One Nico, at whichever halte Eddy is near
halte = createHalte({ THREE, scene, lam, signTex, makePerson, animate, say: (p, t) => personBubble(p, t, undefined, 'Nico'), player, busy: () => !!(state.inDialogue || state.inPC || choiceOpen || transit.busy),
  van: () => { const v = fiets.current; return v && v.B && (v === oofVeh || (wijk && v === wijk.vehicle())) ? v.B : null; }, quiet: () => !(wijk && wijk.active) && (opritAsk || !!(spoed && spoed.state().run && spoed.state().run.ph === 'haal')) });
const neckG = new THREE.Group(); neckG.visible = false; scene.add(neckG);
{ const X0 = 218.6, X1 = HOME_NECK.x, quad = (x0, a0, b0, x1, a1, b1, y, m) => { const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([x0, y, RC + a0, x0, y, RC + b0, x1, y, RC + b1, x1, y, RC + a1], 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 0, 1, (x1 - x0) / 200, 1, (x1 - x0) / 200, 0], 2)); geo.setIndex([0, 1, 2, 0, 2, 3]); geo.computeVertexNormals();
    const q = new THREE.Mesh(geo, m); q.receiveShadow = true; neckG.add(q); return q; };
  { const g = new THREE.PlaneGeometry(X1 + 2 - (X0 - 0.4), 260), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (X1 - X0) / 40, uv.getY(i) * 260 / 40); // open ground where the kade's houses stop
    const p = new THREE.Mesh(g, groundMat); p.rotation.x = -Math.PI / 2; p.position.set((X0 - 0.4 + X1 + 2) / 2, -0.01, RC - 35); p.receiveShadow = true; neckG.add(p); }
  quad(X0, -5, 5, X1, -7.6, 7.6, 0.02, ST.road); // the kade's road widens into the Eddylaan's 2x2
  quad(X0, -8.6, -5, X1, -12.2, -7.6, 0.014, ST.paveN); quad(X0, 5, 10.9, X1, 7.6, 12.2, 0.014, ST.paveN);
  for (const s of [-1, 1]) { const len = Math.hypot(X1 - X0, 2.6), q = new THREE.Mesh(new THREE.BoxGeometry(len, 0.16, 0.18), kerbMat); q.position.set((X0 + X1) / 2, 0.08, RC + s * 6.4); q.rotation.y = -s * Math.atan2(2.6, X1 - X0); q.receiveShadow = true; neckG.add(q);
    const ln = new THREE.Mesh(new THREE.BoxGeometry(X1 - X0, 0.01, 0.12), lam({ color: 0xf4f2ec })); ln.position.set((X0 + X1) / 2, 0.032, RC + s * 0.22); neckG.add(ln); }
  { const w = new THREE.Mesh(new THREE.BoxGeometry(0.8, 2.2, FAR.edge - RC - 10.6), lam({ color: 0x8a4a34 })); w.position.set(X0 - 0.2, -1.05, (RC + 10.6 + FAR.edge) / 2); neckG.add(w); } // the canal ends in a quay wall
  for (const s of [-1, 1]) solid(216, X1 + 8, s < 0 ? RC - 22 : RC + 8.2, s < 0 ? RC - 8.2 : RC + 30);
  halte.place(neckG, { x: 222, z: RC + 3.7, dir: 1, len: 12, w: 2.5, kerb: 3.9, on: () => HOME_NECK.on }); } // where the oprit menu opens (openDriveTick)
function prebuildFor(o) { // a planned trip builds the town it goes to now, while the route is being set, not on the afrit at speed
  if (!naad || !o || o.airport || !o.theme || !wijk.seamOf(o.theme) || wijk.towns[o.theme]) return;
  setTimeout(() => { if (!wijk.towns[o.theme] && !(wijk.active && wijk.town.key === o.theme)) { wijk.ghost(o.theme, true); wijk.ghost(o.theme, false); } }, 60);
}
function syncVans() { // the trip's and the towns' Oofmobielen wear exactly what the home one wears (paint, livery): through a seam they are one van
  const A = []; oof.traverse((o) => { if (o.isMesh && !o.userData.crown) A.push(o); });
  for (const v of [oofDrive.vehicle(), wijk.vehicle()]) { if (!v || !v.obj) continue; const Bm = []; v.obj.traverse((o) => { if (o.isMesh && !o.userData.crown) Bm.push(o); }); if (Bm.length === A.length) for (let i = 0; i < A.length; i++) if (Bm[i].material !== A[i].material) Bm[i].material = A[i].material; }
}
function seamTrip(o, sm, fromKey) { seamSwap = true; try { oofDrive.go({ van: garage.stats(), ...o, skipStreet: true, seam: sm, fromKey }); } finally { seamSwap = false; } syncVans(); return oofDrive.active; }
function homeDepart(sm) { // out of the kade's neck onto the Eddylaan: the planned trip starts here, or just a drive
  const P = tripPlan; seamSwap = true; if (fiets.current === oofVeh) fiets.dismount(); seamSwap = false;
  parkOofBay(); if (buurt) buurt.clearRoute(); opritAsk = false;
  let o;
  if (P && !(P.o.raidId && raidBlock())) { tripPlan = null; o = { ...P.o }; let paid = false; delete o.jump;
    if (o.run) { if (econ.canDrive()) { econ.work('rit'); paid = true; } else o.noPay = true; } // the day's paid delivery run, or just a drive
    const done = o.onDone; o.onDone = (res) => { res.paid = paid; if (done) done(res); }; }
  else { if (P) { tripPlan = null; if (P.o.onDone) P.o.onDone({ arrived: false, cancelled: true, pay: 0, time: 0 }); raidRefused(); }
    o = { from: 'Kipkruidenkwartier', to: 'de stad', free: true, noPay: true, onDone: (res) => afterDrive(res) }; }
  if (seamTrip(o, sm, 'home')) return;
  if (P && !tripPlan) tripPlan = P; homeArrive(sm); // refused: back at the wheel where he was
}
function homeArrive(sm) { // off the Eddylaan onto the kade: the same van, the same speed, home
  seamSwap = true;
  oof.position.set(sm.x, 0, sm.z); oof.rotation.set(0, sm.h - Math.PI / 2, 0); oof.visible = true; oofSolid.off = true;
  fiets.mount(oofVeh); if (fiets.current === oofVeh) Object.assign(oofVeh.B, { x: sm.x, z: sm.z, h: sm.h, hp: sm.h, v: sm.v || 0, vh: sm.vh ?? sm.h, yr: sm.yr || 0, sa: sm.sa || 0 });
  seamSwap = false; oofT = 0; opritAsk = false;
  if (buurt) buurt.setPoint(OOF_BAY.x, OOF_BAY.z + 3, 'Eddy & Zn');
  $('area').textContent = `KAASLAND · ${(roam ? roam.regionAt(sm.x) : 'Kipkruidenkwartier').toUpperCase()}`; // the town it left set its own name; js/roam.js only writes on a change of region (playtest 2026-12-10 B8)
}
function townDepart(key, dest, sm) { // out of a district town onto its stadsroute: to where the oprit menu said, or home
  dest = dest || 'home'; // driven straight out past the halte: the sat-nav takes him home, not a free drive with no route and a par clock (playtest 2026-12-12 D1)
  const W = wijk.WIJKEN, from = W[key].name, home = dest === 'home';
  const o = { from, to: home ? 'Kipkruidenkwartier' : W[dest].name, theme: home ? 'lampas' : dest };
  const ok = seamTrip({ noPay: true, arrived: '', ...o, onDone: (res) => { clearPlayerSplats(); if (!res || res.cancelled || res.seam) { updateObjective(); return; }
    if (res.arrived) { if (home || !dest) arriveHome(); else wijk.enter(dest, { drive: true, speed: res.speed }); } else afterDrive(res); } }, sm, key);
  if (!ok) wijk.enter(key, { seam: sm }); // refused: still in the town, at the wheel
}
let naadSync = 0;
function naadTick(dt) {
  HOME_NECK.on = state.step === 'free' && WALK.x1 >= 214; neckG.visible = HOME_NECK.on;
  if ((naadSync -= dt) <= 0) { naadSync = 1.5; syncVans(); }
  naad.tick(dt);
}
naad = createNaad({ rit: oofDrive, wijk, fiets, player, open: (k) => wijkOpen(k), fogFar: () => (scene.fog ? scene.fog.far : 150), busy: () => !!mission.active || state.inDialogue || choiceOpen || state.step !== 'free',
  setBounds: (b) => { BOUNDS.cur = b; }, sunYaw: (d) => { sunYaw += d; shadowTick = -1; },
  cam: (T, d) => { for (const v of [camPos, camLook]) { const [x, z] = T(v.x, v.z); v.x = x; v.z = z; } const c = Math.cos(d), s = Math.sin(d), lx = lookAhead.x, lz = lookAhead.z; lookAhead.x = lx * c + lz * s; lookAhead.z = -lx * s + lz * c; chaseH += d; camera.position.copy(camPos); camera.lookAt(camLook); },
  home: { seam: () => (HOME_NECK.on ? HOME_SEAM : null), here: () => !BOUNDS.cur && !isInside(player.position) && !(roomCam && roomCam()), vehicle: () => oofVeh, depart: homeDepart, arrive: (sm) => homeArrive(sm) },
  townDepart });
// ================================================================== SNELREIS (2026-12-07, js/snelreis.js): Garage Mo's chauffeur drives the
// Oofmobiel, Eddy naps beside him. Priced by the km on the map (the A10 at its real 32 km), a bit of time on the klok, never the
// paid delivery run. From home it takes the planned trip (tripPlan, so "kan pas morgen" and story unlocks were already checked by
// startDrive / wijkOpen); from a district it takes the oprit's destinations (js/wijk.js snelweg).
const planKey = (o) => (o.airport ? 'air' : /kipkruiden/i.test(String(o.to)) ? 'home' : o.theme || 'lampas');
const snelQuote = (P) => (P && P.o ? snel.quote(planKey(P.o), 'home') : null);
function snelPay(q) {
  if (state.money < q.w) { toast('TE DUUR', `Mo's chauffeur wants W ${q.w.toLocaleString('nl-NL')} for ${Math.round(q.km)} km. You have W ${Math.max(0, Math.round(state.money)).toLocaleString('nl-NL')}. Drive it yourself: that only costs diesel.`, 4.5); return false; }
  addMoney(-q.w, null, 'auto'); if (klok) klok.pass(q.h); if (stats) try { stats.add('snelreis'); } catch (e) { /* no such stat yet */ }
  return true;
}
function snelreisPlan(sure = false) { // the planned trip from home, chauffeur-driven: from the oprit, the PC map or the oprit's list
  const P = tripPlan, q = snelQuote(P); if (!P || !q || tripOn() || mission.active) return;
  if (P.o.raidId && raidBlock()) { tripPlan = null; if (buurt) buurt.clearRoute(); if (P.o.onDone) P.o.onDone({ arrived: false, cancelled: true, pay: 0, time: 0 }); raidRefused(); return; }
  const go = () => { if (tripPlan !== P || !snelPay(q)) return; tripPlan = null; P.o = { ...P.o, jump: true }; opritAsk = true; if (oofVeh) oofVeh.B.v = 0; opritRun(P); };
  if (sure) { go(); return; }
  choice('Snelreis', `<b>${P.o.to}</b>, door to door. Mo's chauffeur drives the Oofmobiel, Eddy naps in the passenger seat.<br><small>${snel.label(q)} on the klok. No delivery pay: that run you drive yourself.</small>`, [`Snelreis · W ${q.w.toLocaleString('nl-NL')}`, 'No, I drive (free)'], (i) => { if (i === 0) go(); });
}
function snelreisFrom(from, dests, go) { // pick a destination with its fare: home's oprit list, or a district's (dests: keys, null = home)
  const qs = dests.map((k) => snel.quote(k || 'home', from)), W = wijk.WIJKEN, nm = (k) => (k ? W[k].name : 'Kipkruidenkwartier (home)');
  choice('Snelreis', `Mo's chauffeur drives, Eddy naps. Where to?<br><small>Priced by the km. You have W ${Math.max(0, Math.round(state.money)).toLocaleString('nl-NL')}.</small>`, [...dests.map((k, i) => `${nm(k)} · ${snel.label(qs[i])}`), 'Never mind'], (i) => {
    if (i >= dests.length) return; const k = dests[i];
    if (from !== 'home') { if (snelPay(qs[i])) { halte.ride(); go(k); } return; } // home's list: startDrive plans it, snelreisPlan pays
    go(k);
  });
}
function wayToJoint(id) { // "Wijs de weg" to a joint: down the A10 to its district, or along the kade to its door
  if (wijkOf(id)) { startDrive(id); return; }
  const c = roam && roam.chunks.find((q) => q.joint === id), j = JOINTS.find((x) => x[1] === id), nm = j ? j[0] : id;
  if (!c || !buurt) return; if (raidBlock()) { raidRefused(); return; } // no route to a raid that can't happen today if (tripPlan) { const old = tripPlan.o; tripPlan = null; if (old.onDone) old.onDone({ arrived: false, cancelled: true, pay: 0, time: 0 }); } // a new route replaces a planned trip
  buurt.setPoint(c.door.x, c.door.z + 0.6, nm);
  toast(`ROUTE · ${nm.toUpperCase()}`, `${c.door.x < 0 ? 'West' : 'East'} along the kade, in ${c.name}. Walk, bike or take the Oofmobiel, park up and knock on the door (<b>E</b>).`, 5);
}
// ================================================================== PARKEREN (2026-12-05): the bays of every street Eddy can drive, for
// js/parkeren.js. The kade and the Komijnstraat at home (their white lines start at each streamed chunk), the three streets of a
// district; Eddy's own lot and the shops' loading bays are free. Nothing on the snelweg, at Schiptagat or in Almere.
const KADE_SEGS = [[-340, -220, -340], [-220, -100, -220], [-100, 100, -95.2], [100, 220, 100]].flatMap(([a, b, ph]) => baysOf(a, b, ph, CROSS).filter(([p, q]) => q - p > 5.5).map(([p, q]) => [p, q, ph])); // (js/kruising.js: none in or opposite a dwarsstraat)
let parkDefs = null, parkKey = null;
function parkStreets() {
  const T = wijk && wijk.active ? wijk.town : null, key = T || 'home';
  if (oofDrive.active || (mission && mission.active) || (!T && BOUNDS.cur)) return []; // (a district sets BOUNDS to its town; at home BOUNDS means a room or the snelweg)
  if (key === parkKey && parkDefs) return parkDefs;
  parkKey = key;
  if (T) {
    if (!T.XS || !T.oprit) return (parkDefs = []);
    const O = T.O, X0 = O.x + T.XS[0] - 6, X1 = O.x + T.XS[T.XS.length - 1] + 6 /* (the oprit moved to the west end on 12-07: from then on this range was empty, so nobody ever checked parking in the districts) */, nm = (T.W && T.W.name) || 'the district';
    const { RW, PV, bay } = T.M; // (2026-12-25) the bays stop short of the junctions, the pavement comes forward there (js/wijk.js t.bays)
    parkDefs = T.bays.map((B) => { const z = O.z + B.zs; return { name: nm, x0: X0, x1: X1, rate: 3, lanes: [z + bay, z + RW], bays: [{ z0: O.z + B.z0, z1: O.z + B.z1, road: 1, segs: B.segs.map(([a, b]) => [O.x + a, O.x + b, O.x + a]) }], paves: [[z - RW - PV, z + bay, 'stoep'], [z + RW, z + RW + PV, 'stoep']], walk: [z - RW - 1.2, z + RW + 1.2] }; });
    return parkDefs;
  }
  parkDefs = [
    { name: 'the Kipkruidenkade', x0: -340, x1: 220, rate: 2.5, lanes: [RC - 3, RC + 3], zebras: [[-19.6, -16.4]], walk: [RC - 6.2, RC + 9.4],
      bays: [{ z0: RC - 5, z1: RC - 3, road: 1, segs: KADE_SEGS }, { z0: RC + 3, z1: RC + 5, road: -1, segs: KADE_SEGS }],
      paves: [[-7, RC - 5.1, 'stoep'], [RC - 5.1, RC - 3.1, 'stoep'], [RC + 3.1, RC + 5.15, 'stoep'], [RC + 5.15, RC + 7.6, 'fietspad'], [RC + 7.6, RC + 10.9, 'stoep']] },
    { name: 'the Komijnstraat', x0: -334, x1: 214, rate: 1.5, lanes: [BZ.road, BZ.pS], walk: [-59.3, -48.8],
      bays: [{ z0: BZ.bay, z1: BZ.road, road: 1, segs: [[-340, -220, -340], [-220, -100, -220], [-100, 100, -100], [100, 220, 100]], skip: (x) => CROSS.some((X) => Math.abs(x - X) < 10) }],
      paves: [[BZ.pN, BZ.bay, 'stoep'], [BZ.pS, BZ.wall, 'stoep']] },
  ];
  return parkDefs;
}
function parkPrivates() {
  const out = [{ x0: LOT.x0, x1: LOT.x1, z0: -15.2, z1: -8.2 }]; // Eddy & Zn's own lot
  const T = wijk && wijk.active ? wijk.town : null;
  if (T && T.shops) for (const q of Object.values(T.shops)) if (q && q.kerb) out.push({ x0: q.kerb.x - 6.5, x1: q.kerb.x + 6.5, z0: q.kerb.z - 1.6, z1: q.kerb.z + 1.6 }); // laden en lossen at the customers' doors
  return out;
}
function makeHandhaver() { // a handhaver of the gemeente: navy uniform, a cap, a yellow scanner in the hand
  const p = makePerson({ head: { skin: SKINS[Math.floor(Math.random() * SKINS.length)], hair: '#2a2a2a', brow: '#222', hairLine: 88, sideLine: 116, backLine: 150, mouth: 'flat', iris: '#3a3a3a' }, capColor: 0x1d2a44, front: '#1d2a44', shirt: 0x1d2a44, pants: 0x1a1e28, shoes: 0x111111, belly: 0.5, skin: 0xe0b090 });
  const pad = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.17, 0.04), lam({ color: 0xffd23a })); pad.position.set(0, -0.62, 0.08); p.userData.arms[1].add(pad);
  return p;
}
const eddyIndoors = () => isInside(player.position) || isInShop(player.position) || isInJoint(player.position) || !!(winkels && winkels.inside()) || !!(binnen && binnen.inside()) || !!(woning && woning.inside()) || !!(venues && venues.inside()) || !!(loods && loods.inside()) || !!(henk && henk.inside()) || !!(pahuis && pahuis.inside()) || !!(kaaskorf && kaaskorf.inside()) || !!(kaassan && kaassan.inside()) || !!(zaak && zaak.inside());
parkeren = createParkeren({ fineMul: () => fineMul(rankNow()) * (kLaw('parkeer') < 0 ? 2 : 1), law: () => kLaw('parkeer'), THREE, scene, fiets, player, state, streets: parkStreets, privates: parkPrivates, makeHandhaver, animate: (q, v, dt) => animate(q, v, dt), personSay: (q, t, c) => personBubble(q, t, c, 'Handhaving'),
  toast: (t, h, d) => toast(t, h, d), ticket: (w) => garage.addTicket(w), cjib: (amt, label) => { if (cjibPost) return cjibPost.issue('parkeer', amt, label.charAt(0).toUpperCase() + label.slice(1)); bills.parkFine(amt, label); return null; },
  scan: () => scanauto, autoPay: () => state.step !== 'free' || tutorial.active(), tip: (k) => tips.show(k), glyph, beep, indoors: eddyIndoors, ticketOpen: (id) => garage.ticketOpen(id), dropTicket: (id) => garage.dropTicket(id), fineOpen: (id) => !!cjibPost && cjibPost.isOpen(id), dropFine: (id) => cjibPost && cjibPost.withdraw(id), pay: (n) => { const q = Math.min(Math.max(0, state.money), n); if (q > 0) addMoney(-q); return q; },
  note: (k, d) => { if (world) world.note(k, d); }, hour: () => (klok ? klok.hour() : 12), day: () => econ.ensure().day, paused: () => !!(mission && mission.active) || state.inDialogue || state.inPC || isPaused() || transit.busy,
  clamped: () => !!garage.ensure().clamp, clampTarget: () => (oofVeh && oof.visible && !oofVeh.B.on ? oofVeh : null), held: (v) => laneHeld(v) });
scanauto = createScanauto({ THREE, scene, player, state, traffic, leven: () => leven, RC, lifeWin: () => lifeWin(), seen: streetSeen, indoors: eddyIndoors, parkeren: () => parkeren, owned: () => fiets.fleet.filter((f) => f.own && f.kind === 'car' && f.obj.visible),
  place: () => (state.step !== 'free' || tutorial.active() || (mission && mission.active) || (oofDrive && oofDrive.active) || transit.busy ? null : wijk && wijk.active ? wijk.town : 'home'),
  makeCar: (o) => makeCar(THREE, canvasTex, o), signTex, lam, bubble, say: (a, t, c) => say(a, t, c), personSay: (p, t, c, n) => personBubble(p, t, c, n),
  makeBoa: () => { const p = makePerson({ head: { skin: 0xe8b896, hair: '#8a5a2a', brow: '#6a4420', hairLine: 78, sideLine: 116, backLine: 150, mouth: 'smile', iris: '#3a6a8a' }, capColor: 0x141c30, stache: true, front: '#1b2744b', shirt: 0x1b2744, pants: 0x141a26, shoes: 0x0c0c0c, belt: 0x111111, belly: 0.7, skin: 0xe8b896 });
    const pf = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.2, 0.06), lam({ color: 0x2f8a3a })); pf.position.set(0, -0.62, 0.08); p.userData.arms[1].add(pf); return p; }, // a green toy portofoon
  animate: (q, v, dt) => animate(q, v, dt), collide: (p, r) => collide(p, r), solid, beep, crunch: (k) => carCrash2(k, 0), dent: (o, P, n, k) => dents.hit(o, P, n, k), hitPerson: (p, f) => hitStreetPerson(p, f), isDown: (p) => !!(ramming && ramming.isDown(p)),
  letter: (amt, label) => { if (cjibPost) cjibPost.issue('vernieling', amt, label); else addMoney(-Math.min(state.money, amt), null, 'boete'); law.settle('seen'); /* whoever phoned about the stick saw this; a person he hit is another matter */ }, fine: (n) => scaleFine(n, rankNow()), riding: () => fiets.current, day: () => econ.ensure().day, touch: () => document.body.classList.contains('touch'),
  dialogue: (l, cb) => dialogue(l, cb), choice: (w, l, o, cb, c) => choice(w, l, o, cb, c), toast: (t, h, s) => toast(t, h, s), tip: (k) => tips.show(k), note: (k, q) => { if (world) world.note(k, q); }, rep: (n, why) => brep && brep.add('kade', n, why), save: () => writeSave(),
  paused: () => state.inDialogue || state.inPC || choiceOpen || isPaused() || transit.busy });
// (playtest 2026-12-10 D1) a reason for the van to stand in the lane: a car right in front of its nose (traffic, a street car, a
// car standing in the road), the route's stop close by, or the oprit at the end of the kade. js/parkeren.js keeps quiet then
function laneHeld(v) {
  const B = v.B, fx = Math.sin(B.h), fz = Math.cos(B.h), reach = (v.half || 2.2) + 12;
  const front = (x, z, half) => { const dx = x - B.x, dz = z - B.z, a = dx * fx + dz * fz; return a > 0 && a < reach + (half || 2) && Math.abs(dx * fz - dz * fx) < 1.7; };
  for (const c of traffic) if (c.visible && front(c.position.x, c.position.z, c.userData.half)) return true;
  if (leven && leven.on) for (const c of leven.cars) if (c.on && front(c.g.position.x, c.g.position.z, c.half)) return true;
  for (const o of roadCars()) if (o.v !== v && front(o.x, o.z, o.ex)) return true;
  const rt = buurt && buurt.route; if (rt && Math.hypot(rt.x - B.x, rt.z - B.z) < 20) return true;
  return !(wijk && wijk.active) && B.x > opritX() - 14 && Math.abs(B.z - RC) < 6;
}
function openDriveTick(dt) {
  if (!oofVeh || tripOn()) return;
  if (tutorial.active() && tutorial.at('raid') && !tutRoute && buurt && roam) { tutRoute = true; const c = roam.chunks.find((q) => q.joint === 'spekbuurt'); if (c) buurt.setPoint(c.door.x, c.door.z + 0.6, 'Spekbuurt'); }
  if (fiets.current !== oofVeh) return;
  const B = oofVeh.B; oofT += dt;
  if (opritAsk && (B.x < opritX() - 8 || Math.abs(B.z - RC) > 8)) opritAsk = false;
  if (HOME_NECK.on && naad && !tripPlan && !opritAsk) { const ahead = B.x > opritX() - 30 && B.x < HOME_NECK.x - 20 && Math.abs(B.z - RC) < 6 && Math.sin(B.h) > 0.5 && Math.abs(B.v) > 2.5; if (ahead && !opritHint) { opritHint = true; if (!state.halteTold) { state.halteTold = true; toast("MO'S HALTE", 'Nico drives for Garage Mo. Stop at the <b>blue sign</b> to pick where to go: you drive, or he does. Drive on through and it is just a drive.', 4.5); } } else if (B.x < opritX() - 45) opritHint = false; } // at speed the menu never opens (playtest 2026-12-10 D3)
  const haal = !!(spoed && spoed.state().run && spoed.state().run.ph === 'haal'), east = Math.sin(B.h) > 0.2; // only on the way out: not stopped facing home after an A10 return, nor while a spoed run brings the van back (playtest 2026-12-11 D2)
  if (east && !haal && B.x >= opritX() - 3 && B.x < HOME_NECK.x - 20 && Math.abs(B.z - RC) < 6 && oofT > 1 && (!HOME_NECK.on || !naad || halte.ready())) { halte.asked(); oprit(); } // (2026-12-09) with the neck open: stop at the halte and Nico asks (js/halte.js), or just drive on out
}
// ================================================================== AANRIJDINGEN (js/ramming.js): ragdolls, shoved cars, the agent te voet
dents = createDents({ THREE, scene, beep }); // (a dent splits only the panel it hits now: nothing to prepare ahead, gameplay audit F1)
ramming = createRamming({ THREE, player, collide: (p, r) => collide(p, r), beep, animate, inVan: (o, x, z, ry, half, w) => { const v = fiets.current; if (!v || v.kind !== 'car') return false; const a = { x, z, ux: Math.cos(ry), uz: -Math.sin(ry), h: half + 0.15, w: w / 2 + 0.15 }; return !!boxHit(a, footInto(VT_ME, v.obj, v.half || 2, v.width || 1.8)); }, // Eddy is in the way of a car that wants back into its lane
  bubble: (p, t, c) => personBubble(p, t, c, p.userData.walk && p.userData.walk.police ? 'Politie' : ''), thump: (k) => { camPos.y += k; }, honk: () => honk(),
  carShout: (o, t) => { if (o.userData && o.userData.bubble) say(o.userData.bubble, t); },
  cops: () => [...walkers.filter((w) => w.userData.walk && w.userData.walk.police && !w.userData.walk.home), ...(leven && leven.on ? leven.folk.filter((f) => f.on && f.police).map((f) => f.p) : [])],
  riding: () => fiets.current, speedOf: () => (fiets.current ? Math.abs(fiets.state.v) : 0),
  indoors: () => isInside(player.position) || isInShop(player.position) || !!(winkels && winkels.inside()) || !!(binnen && binnen.inside()) || !!(woning && woning.inside()) || !!(venues && venues.inside()) || !!(loods && loods.inside()),
  busy: () => !!(mission.active || tripOn()) || state.step !== 'free', paused: () => state.inDialogue || choiceOpen || state.inPC || isPaused(),
  witness: (k, x, z) => politie && politie.witness(k, x, z), arrest: () => !!(politie && politie.arrestNow()),
  fine: (n, line) => { const paid = Math.min(state.money, n); if (paid) addMoney(-paid, null, 'boete'); stats.add('fines', paid); streetSettled(); // (the hit itself already cost him his name)
    dialogue([line, ['Eddy Jr.', '...Hij liep zomaar in de weg.'], [line[0], `W ${n.toLocaleString('nl-NL')} boete.${paid < n ? ' U heeft niet genoeg bij u. De rest komt per post.' : ''} En gedraagt u zich.`]]); },
  onUp: (p) => { const u = p.userData; if (u.cyclist) { remountCyclist(p); personBubble(p, ['Mijn knie...', 'Ik bel mijn advocaat!', 'Lekker dan.', 'Gestoorde automobilist!'][Math.floor(Math.random() * 4)], '#e8a33d'); return; } if (u.walk && !u.walk.police) { u.walk.flee = true; u.walk.dir = Math.sign(p.position.x - player.position.x) || 1; } personBubble(p, ['Ik bel de politie!', 'Gek! Gestoorde gek!', 'Mijn moeder hoort hiervan!', 'Dit pik ik niet!', 'Ik ga naar De Telegraaf!', 'Mijn rug...'][Math.floor(Math.random() * 6)], '#e8a33d'); } });
for (const [g, kind] of lendQ) adoptRide(g, kind); lendQ.length = 0;
autobestel = createAutoBestel({ THREE, scene, player, state, day: () => econ.ensure().day, rank: () => rankNow(), roam: () => roam, fiets: () => fiets, politie: () => politie,
  makeCar: (o) => makeCar(THREE, canvasTex, o), solid, canvasTex, RC, dialogue, choice, toast, beep, addMoney: mny('overig', 'auto'), stats: () => stats, save: () => writeSave(), refresh: () => updateObjective() });
if (IS_PHONE) { // phones: the shadow pass was three quarters of the home street's draw calls, most of it small street furniture.
  // Anything under a metre across that is not a person, an animal or a vehicle stops casting; houses, trees, cars and people keep their shadows.
  for (const c of scene.children) { if (Object.keys(c.userData).some((k) => k !== 'merged' && k !== 'fade')) continue;
    c.traverse((o) => { if (!o.isMesh || !o.castShadow || o.isSkinnedMesh) return; const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); if (g.boundingSphere.radius * Math.max(o.scale.x, o.scale.y, o.scale.z) < 1.0) o.castShadow = false; }); }
}
await bootStep(90, 'Warming up the grill…');
// the first frame would compile every shader at once, frozen. Warm them in the street's real look (the Aero sky and water
// if that style is on) and with and without the sun's shadows: storm clouds and nightfall switch those off, and each
// switch used to recompile the whole street mid-game.
try { if (aeroWorld) aeroWorld.tick(0); await post.warm(scene, camera); const sh = sun.castShadow; sun.castShadow = !sh; await post.warm(scene, camera); sun.castShadow = sh; } catch (e) { console.warn('shader warm-up skipped', e); }
bootReady = true;
bootDone();
loop();
