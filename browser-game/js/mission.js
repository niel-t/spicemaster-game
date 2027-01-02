import { K, M as MX } from './schaal.js'; // (2026-12-06) bulk trade: kilos x K, fixed money x M
// Spice Master Eddy: the mission engine. Each level (js/levels/*.js) is data plus a decorate() hook; this file builds it and runs it.
// Levels are built the way Neon Vice builds its levels: a 1 m cell grid (walls, glass, doors, furniture) that drives collision,
// cover, line of sight and pathing.
//   - walls and tall furniture (counters, bars, slot machines, racks, crates, cars) stop bullets: that's cover
//   - low furniture (tables, sofas, card tables, gym benches) blocks walking but bullets fly over it
//   - glass panes block walking, you can see through them, and any bullet shatters them
//   - red barrels explode when shot
// Rules: 3 lives (Neon Vice Easy), mouse aim, click / F attack, E grab / throw, 1 melee / 2 + 3 guns (wheel / Tab cycle), R reload (active reload), G grenade (hold to aim, Q type), H slot a spare plate, V night vision, Shift sprint (loud), Backspace restart.
//
// Only one level lives in the scene at a time: it is built 300 m east of Kipkruidenkwartier when a mission starts (enter(id)) and
// the previous one is torn down (meshes and collision solids). initMission(ctx) gets the engine helpers from main.js.
//
// Grid legend (shared by all levels):
//   # wall · % glass · D swing door (runs of 2) · . floor
//   cover (stops bullets): K counter, B bar, M slot machine, F fridge/vending, R rack (also blocks sight), C crates, w workbench / steel table,
//                          O desk, V safe, Q pinball, b punching bag, X explosive barrel, A car / boat (model placed by the level)
//   low (bullets fly over): T table, S sofa, c card table, P pool table, G gym bench, p plant
// A level can add its own furniture letters (def.furn) and recolour the shared ones.

import { virt, inputMode, glyph, controlsLine, onInputMode } from './input.js';
import { hudRects as hudRectsOf, inRect, pullIn } from './hudavoid.js'; // edge arrows keep out of the HUD boxes (shared with js/hub.js)
import { touchWords, IS_PHONE } from './mobile.js'; // key names in tips, objectives and banners become the touch buttons (playtest U4)
import { transit } from './transit.js';
import { LOOKS, bloody, cleanBlood, setHold, holdRecoil, holdPump } from './characters.js';
import { weaponMesh as buildWeapon, fireFlash, tickFlash, weaponKind, isTwoGun } from './weapons.js';
import { WD, CAL, MODS, ARMOUR, PLATE, NADES, GEAR_X, BASE_MAG, KILLPTS as KP, FORCE, isGunId, isMeleeId, SHOT_GUN, HELMET, WDESC, gunStats, dmgOf, SHELL_CAP } from './arsenal.js';
import { createKitScreen } from './kitscreen.js'; // the S.T.A.L.K.E.R.-style inventory: equipment slots and the rugzak
import { gunAudio } from './gunaudio.js';
import { createSpecialists } from './specialists.js'; // per-gang guns and the Lampas Flessengooier (gameplay audit R10)
import { createAimFeel } from './aimfeel.js';
import { INTROS, CREWS, INTRO_CSS } from './levels/intros.js'; // who runs each joint (the dossier before a first raid) // crosshair + hit markers (feel pass 2026-11-27)
import { enrichFloor, floorArt, normalOf, macro, mergeStatic, kit } from './richtex.js'; import { mergeLevel } from './levelmerge.js'; // raids: the static props baked into a few meshes, watched so moved/hidden ones draw on their own again // crisp, weathered floors with a bump, walls with grime
import { meubelKit, meshes, twoBoxes, mulCol } from './meubel.js'; // counters, shelves, crates, sofas, plants
import { STREET_FURN } from './levels/props.js';
import { DRESS_FURN, dress, spits, dressGroup, stash } from './dressing.js'; import { dressInside, raidKey } from './cultuur.js'; // the joint's culture inside (2026-12-24) // spice sacks, big bags, meat racks, shoarma spits on every level
import { createRaidSteps } from './raidsteps.js'; // the live step list in the objective box
import { createRagdolls } from './ragdoll.js'; // limbs that flop, bodies that tumble (heavier guns throw them harder)
import { buildStory } from './levels/story.js'; // story props, readable notes and quiet side entrances (Act 1 and Act 2)
import spekbuurt from './levels/spekbuurt.js';
import kroketkade from './levels/kroketkade.js';
import uitjesbuurt from './levels/uitjesbuurt.js';
import frietwijk from './levels/frietwijk.js';
import sauzenbuurt from './levels/sauzenbuurt.js';
import knoflooksteeg from './levels/knoflooksteeg.js';
import blokaashal from './levels/blokaashal.js';
import mayonaisemarkt from './levels/mayonaisemarkt.js';
import halvekipplein from './levels/halvekipplein.js';
import bitterbalbuurt from './levels/bitterbalbuurt.js';
import loempialaan from './levels/loempialaan.js'; // the night raid (2026-11-29)
import pindasausplein from './levels/pindasausplein.js';
import joppiehaven from './levels/joppiehaven.js';
import achterkamertje from './levels/achterkamertje.js'; import drogegreen from './levels/drogegreen.js'; import goudengraat from './levels/goudengraat.js'; import zoutekakker from './levels/zoutekakker.js'; import casinodepier from './levels/casinodepier.js'; import witteboord from './levels/witteboord.js'; // Den Kaas, De Nette Heeren (js/denkaas.js)
import frikandelhaven from './levels/frikandelhaven.js';
import havermelkhaven from './levels/havermelkhaven.js';
import kombuchakwartier from './levels/kombuchakwartier.js';
import gembergracht from './levels/gembergracht.js';
import avocadoakkers from './levels/avocadoakkers.js';
import glutenvrijegaarde from './levels/glutenvrijegaarde.js';
import quinoaplantage from './levels/quinoaplantage.js';
import oatoase from './levels/oatoase.js';
import speltpolder from './levels/speltpolder.js';
import komijnkade from './levels/komijnkade.js';
import kaneelsilos from './levels/kaneelsilos.js';
import paprikapakhuis from './levels/paprikapakhuis.js';
import kruidnagelkade from './levels/kruidnagelkade.js';
import peperhaven from './levels/peperhaven.js';
import kurkumaloods from './levels/kurkumaloods.js';
import saffraanpier from './levels/saffraanpier.js';
import nootmuskade from './levels/nootmuskade.js';
import smokkelsloot from './levels/smokkelsloot.js';
import containerchaos from './levels/containerchaos.js';
import kardemomdok from './levels/kardemomdok.js';
import couscouskade from './levels/couscouskade.js';
import zaatarmarkt from './levels/zaatarmarkt.js';
import sumaksteeg from './levels/sumaksteeg.js';
import harissahof from './levels/harissahof.js';
import dadelplein from './levels/dadelplein.js';
import kasbahalgara from './levels/kasbahalgara.js';
import goudenmolen from './levels/goudenmolen.js';
import warehouse from './levels/warehouse.js'; // the spice war: defend Eddy & Zn's own warehouse
import { NOSHGEY } from './levels/noshgey.js';
import { ABDAVISSIES } from './levels/docks.js';
import { poolSuspend, poolResume } from './lightpool.js';
import { KROONHALLEN } from './levels/kroonhallen.js'; import { WIE, isKroon } from './kroonwie.js'; import { lookOf } from './buurtfolk.js'; import veilinghal from './levels/veilinghal.js'; import goudbank from './levels/goudbank.js'; import kruidmuseum from './levels/kruidmuseum.js'; import { museumArt } from './kroonding.js'; import { createPosts, POLITIE } from './kraakpost.js'; // De Kroon van Kaasland: the challengers and their own halls
// the challenger's men stand in the joints of the district they push or hold (js/kroon.js; ctx.gang in main.js), in their own colours (js/kroonwie.js)
const SIEGE_LOOKS = { noshgey: NOSHGEY, abdavissies: ABDAVISSIES, ...Object.fromEntries(Object.values(WIE).map((c) => [c.id, c.gang])) }; // a rival siege dresses the attackers in that faction's colours

export const LEVELS = { achterkamertje, drogegreen, goudengraat, zoutekakker, casinodepier, witteboord, blokaashal, veilinghal, goudbank, kruidmuseum, warehouse, spekbuurt, kroketkade, uitjesbuurt, frietwijk, sauzenbuurt, knoflooksteeg, mayonaisemarkt, halvekipplein, loempialaan, bitterbalbuurt, pindasausplein, joppiehaven, frikandelhaven, havermelkhaven, kombuchakwartier, gembergracht, avocadoakkers, glutenvrijegaarde, quinoaplantage, oatoase, speltpolder, komijnkade, kaneelsilos, paprikapakhuis, kruidnagelkade, peperhaven, kurkumaloods, saffraanpier, nootmuskade, smokkelsloot, containerchaos, kardemomdok, goudenmolen, couscouskade, zaatarmarkt, sumaksteeg, harissahof, dadelplein, kasbahalgara, ...KROONHALLEN };

export function initMission(ctx) {
  const { THREE, scene, camera, player, state, box, cyl, lam, makePerson, animate, toast, beep, addMoney,
    neonTube, neonRect, signTex, canvasTex, $, maboota, equip, bubble, say, addInteract, clearPlayerSplats, sun, hemi,
    setBounds, updateObjective, setArea } = ctx;
  const OX = 300; // grid cell (x, z) covers world [OX + x, OX + x + 1] × [Z0 + z, Z0 + z + 1]; Z0 = -H puts the level front on world z = 0
  let LV = null, W = 0, H = 0, Z0 = 0, G = [], root = null; // the level that is built right now
  const L = (x, z, y = 0) => new THREE.Vector3(OX + x, y, Z0 + z);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const WALL_H = 2.3;
  const pk = (k) => (ctx.perk ? ctx.perk(k) || 0 : 0); // Eddy's knacks, outfit and home furniture (js/woning.js)
  const sk = (k) => (ctx.skill ? ctx.skill(k) || 0 : 0); // Eddy's Vechten and Sluipen (js/vaardigheden.js)
  const skXp = (id, n, why) => { if (ctx.skillXp && !VISIT) ctx.skillXp(id, n, why); };

  // ================================================================== GRID QUERIES (Neon Vice: los / rayWall / pathing on cells)
  const BASE_BLOCK = '#%KBMFRCwOVQbXATScPGp', BASE_COVER = '#KBMFRCwOVQbXA', BASE_SIGHT = '#R';
  let BLOCK = new Set(BASE_BLOCK), COVER = new Set(BASE_COVER), SIGHT = new Set(BASE_SIGHT);
  const cellAt = (wx, wz) => { const x = Math.floor(wx - OX), z = Math.floor(wz - Z0); if (z >= H) return '.'; if (x < 0 || x >= W || z < 0) return '#'; return G[z][x]; };
  const isBlock = (c) => BLOCK.has(c), isCover = (c) => COVER.has(c);

  // ================================================================== GEOMETRY (shared materials and floor textures)
  let levelSolids = [];
  const solid = (...a) => { const s = ctx.solid(...a); s.lvl = true; levelSolids.push(s); return s; }; // (lvl: a prebuilt level's walls stay out of the street's way, js/naad.js: its stadsroute runs through x 300) // level collision, removed on teardown
  const solidRun = (x0, x1, z0, z1) => solid(OX + x0, OX + x1, Z0 + z0, Z0 + z1);
  let floorMats = new Map(); // per level: same texture, repeat and colour share one material (the door-cell tiles were one each)
  function floorW(x0, x1, z0, z1, tex, rep = 1, color = 0xffffff, y = 0.02, parent = root) {
    const rx = (x1 - x0) / rep, rz = (z1 - z0) / rep, fk = tex.uuid + '|' + rx + '|' + rz + '|' + color; let mt = floorMats.get(fk);
    if (!mt) { const t = tex.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, rz);
      const nm = normalOf(t); mt = macro(lam({ map: t, color }), 0.12, 0.25); if (nm) { nm.repeat.copy(t.repeat); mt.normalMap = nm; mt.normalScale.set(0.7, 0.7); } floorMats.set(fk, mt); }
    const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), mt);
    m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.receiveShadow = true; parent.add(m); return m;
  }
  const ftex = (draw) => enrichFloor(draw); // the floor drawings at 4× with grain, scuffs and a normal map (js/richtex.js)
  const T = {
    checker: floorArt('checker', (g) => { for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { g.fillStyle = (x + y) % 2 ? '#b8202a' : '#f2e8d8'; g.fillRect(x * 32, y * 32, 32, 32); } }),
    shag: ftex((g) => { g.fillStyle = '#c8602a'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 500; i++) { g.fillStyle = ['#d8743a', '#a84a1a', '#e08a4a'][i % 3]; g.fillRect(Math.random() * 64, Math.random() * 64, 2, 2); } }),
    hall: ftex((g) => { g.fillStyle = '#3a1a4a'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#e8a33d'; g.fillRect(0, 28, 64, 3); g.fillStyle = '#5a2a6a'; for (let x = 0; x < 64; x += 8) g.fillRect(x, 0, 2, 64); }),
    casino: ftex((g) => { g.fillStyle = '#123a2a'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#d8b040'; g.lineWidth = 2; g.beginPath(); g.moveTo(32, 4); g.lineTo(60, 32); g.lineTo(32, 60); g.lineTo(4, 32); g.closePath(); g.stroke(); g.fillStyle = '#c8102e'; g.beginPath(); g.arc(32, 32, 5, 0, 7); g.fill(); }),
    parquet: floorArt('parquet', (g) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = ['#7a4a22', '#8a5a2a', '#6a3a1a'][(x + y * 3) % 3]; if ((x + y) % 2) g.fillRect(x * 16, y * 16, 16, 16); else { for (let k = 0; k < 4; k++) { g.fillRect(x * 16 + k * 4, y * 16, 3, 16); } } } }),
    rubber: ftex((g) => { g.fillStyle = '#2a2c30'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 300; i++) { g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(Math.random() * 64, Math.random() * 64, 2, 2); } g.fillStyle = '#ffd23a'; g.fillRect(0, 0, 64, 2); }),
    concrete: ftex((g) => { g.fillStyle = '#8a8680'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.12})`; g.fillRect(Math.random() * 64, Math.random() * 64, 3, 3); } }),
    tiles: floorArt('tiles', (g) => { g.fillStyle = '#e8eef0'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#a8b8c0'; g.lineWidth = 2; for (let i = 0; i <= 64; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 64); g.moveTo(0, i); g.lineTo(64, i); g.stroke(); } }),
    garage: ftex((g) => { g.fillStyle = '#6a6862'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(10,10,10,.35)'; g.beginPath(); g.ellipse(Math.random() * 64, Math.random() * 64, 6 + Math.random() * 8, 4 + Math.random() * 5, Math.random(), 0, 7); g.fill(); } }),
    asphalt: floorArt('asphalt', (g) => { g.fillStyle = '#3a3a40'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.06})`; g.fillRect(Math.random() * 64, Math.random() * 64, 2, 2); } }),
    paving: ftex((g) => { g.fillStyle = '#a89a8a'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#7a6e62'; g.lineWidth = 2; for (let y = 0; y < 64; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(64, y); g.stroke(); for (let x = (y / 16) % 2 ? 0 : 16; x < 64; x += 32) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 16); g.stroke(); } } }),
  };
  const FLOOR_REP = { checker: 1, garage: 3, concrete: 3 }; // texture repeat size in metres (default 1.4)
  // furniture looks: [height, colour]; a level can recolour these and add its own letters
  // (def.furn: { ch: { h, color, cover: bool, sight: bool, draw(run) to draw it yourself } })
  const FM0 = {
    K: [1.05, 0xc8402e], B: [1.1, 0x6a3a1a], M: [1.7, 0x7a1a3a], F: [1.8, 0xe8e8e0], R: [2.0, 0x3a5aa0], C: [1.0, 0x8a6a3a], w: [0.95, 0xc8ccd0],
    O: [0.8, 0x3a1a0a], V: [1.2, 0x3a3a40], Q: [1.4, 0xe8862c], b: [1.4, 0xb8102e], T: [0.76, 0xf2efe6], S: [0.75, 0x6a2a5a], c: [0.78, 0x1f6a3a], P: [0.85, 0x1a6a3a], G: [0.5, 0x1a1a1a], p: [0.9, 0x2f7a2a],
  };
  let FM = FM0;
  const glassM = new THREE.MeshPhongMaterial({ color: 0x9ad8ff, transparent: true, opacity: 0.32, shininess: 120, specular: 0xffffff, depthWrite: false });
  const frameM = lam({ color: 0xe8e8f0 }), barrelM = lam({ color: 0xc81e1e });
  let wallM = null, capM = null, pristine = null, outer = null;
  let tableGuns = [];
  let levelMerge = null; // js/levelmerge.js: this level's static props merged by look (tick() hands back any that change)
  let notes = []; // story props Eddy reads when he walks up to them (js/levels/story.js)
  let glass = new Map(), barrels = new Map(), lights = [], van = null, levelTick = null, levelReset = null, levelNight = null, levelUse = null, levelLine = null, levelVault = null, vanS = null, START = null, VAN_PARK = 0;
  // tall fronts (a gable over the shop, a townhouse above the deli): a level draws them into front() and they fade while they stand
  // between the camera and Eddy, as the street houses do (main.js cutaway). Before, the Kombucha gable hid him in the doorway (playtest U8)
  let fronts = [];
  const frontRay = new THREE.Ray(), frontHit = new THREE.Vector3(), frontEye = new THREE.Vector3();
  function front() { const g = new THREE.Group(); g.userData.kit = true; root.add(g); fronts.push({ g, f: 1, box: null }); return g; } // kit: never merged (levelmerge.js), its materials fade
  function frontsReady() { for (const q of fronts) { q.box = new THREE.Box3().setFromObject(q.g).expandByScalar(0.3); q.g.traverse((c) => { if (c.isMesh) { c.material = c.material.clone(); c.material.transparent = true; } }); } }
  function frontsTick(dt) {
    if (!fronts.length) return;
    frontEye.copy(player.position).setY(1); frontRay.origin.copy(camera.position); frontRay.direction.copy(frontEye).sub(camera.position); const far = frontRay.direction.length(); frontRay.direction.normalize();
    for (const q of fronts) { const hit = frontRay.intersectBox(q.box, frontHit), tgt = hit && hit.distanceTo(camera.position) < far ? 0.18 : 1; if (Math.abs(q.f - tgt) < 0.01) continue;
      q.f += (tgt - q.f) * Math.min(1, dt * 8); q.g.traverse((c) => { if (c.isMesh) { c.material.opacity = q.f; c.material.depthWrite = q.f > 0.95; } }); }
  }

  // ---- the furniture every level shares, drawn by js/meubel.js. A run one cell wide goes on down the column (a counter along a
  // side wall is one counter, not a row of blocks), turned a quarter. The level's own drawing wins, except where it is only the
  // two-box counter or prep table in the level's colours: those colours are read and used (twoBoxes).
  const FURN = new Set('KBMFRCwTSPGpO');
  let readTop = new Map();
  const shared = (ch, own) => own === STREET_FURN.t || own === STREET_FURN.v || !!readTop.get(own);
  function furnish(K, def) {
    readTop = new Map(); const seen = new Set(), at = (x, z) => (z < 0 || z >= H || x < 0 || x >= W ? '#' : G[z][x]);
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
      const ch = G[z][x], f = FM[ch]; if (!f || seen.has(x + ',' + z)) continue; const [h, col, own] = f;
      if (own && own.draw) { if ((ch === 'K' || ch === 'w') && !readTop.has(own)) readTop.set(own, twoBoxes(own.draw, { THREE, lam, x: 0, x1: 2, z, n: 3, h, col, cx: 0, cz: 0, OX, Z0, G, signTex, canvasTex })); if (!shared(ch, own)) continue; }
      else if (!FURN.has(ch)) continue;
      let x1 = x; while (at(x1 + 1, z) === ch) x1++; let n = x1 - x + 1, dn = 1;
      if (n === 1 && 'KBwRSFMTO'.includes(ch)) while (at(x, z + dn) === ch && at(x - 1, z + dn) !== ch && at(x + 1, z + dn) !== ch) { seen.add(x + ',' + (z + dn)); dn++; }
      for (let q = x; q <= x1; q++) seen.add(q + ',' + z);
      const cx = OX + x + n / 2, cz = Z0 + z + dn / 2, seed = x * 7 + z * 13 + def.id.length; let ry = 0, w = n;
      if (dn > 1) { w = dn; ry = '#%'.includes(at(x + 1, z)) ? -Math.PI / 2 : Math.PI / 2; } // the back to the wall
      else if (ch === 'S' && at(x, z + 1) === '#' && at(x, z - 1) !== '#') ry = Math.PI;
      const two = own && readTop.get(own), spit = w >= 5 ? [0.8 - w / 2, w / 2 - 0.8] : [0];
      if (ch === 'C' || ch === 'p' || (own && own === STREET_FURN.t)) { for (let q = 0; q < n; q++) { const s = seed + q * 5, px = OX + x + q + 0.5;
        if (ch === 'C') K.at(px, cz, ((s % 5) - 2) * 0.035, () => K.crate({ col: s % 3 ? col : mulCol(col, 0.86), h: h - 0.06 - (s % 4) * 0.03, seed: s }));
        else if (ch === 'p') K.at(px, cz, s, () => K.plant({ kind: s % 3, h: 1.05 + (s % 4) * 0.08, r: 0.24, pot: [0xb8622e, 0xf0ece0, 0x2f5a8a, 0x8a8f94][s % 4], seed: s }));
        else K.at(px, cz, 0, () => K.bistro({ seed: s })); } continue; }
      K.at(cx, cz, ry, () => {
        if (own && own === STREET_FURN.v) K.planter(w, { seed });
        else if (ch === 'K') K.counter(w, { h, body: two ? two[0] : col, top: two ? two[1] : 0xc8ccd0, seed, avoid: spit });
        else if (ch === 'B') K.bar(w, { h, body: col, top: mulCol(col, 0.62), seed });
        else if (ch === 'w') K.prep(w, { h, col: two ? two[0] : col, top: two ? two[1] : undefined, seed });
        else if (ch === 'R') K.rack(w, { h, col, goods: def.rackGoods, seed });
        else if (ch === 'F') K.fridge(w, { h, col, seed });
        else if (ch === 'T' && def.id === 'warehouse') K.prep(w, { h, col, seed }); // Eddy's own benches
        else if (ch === 'T') { const pale = ((col >> 16) & 255) > 205 && (col & 255) > 190, cl = [0xb8302a, 0x2f6a4a, 0x2f5a8a, 0xd89a2a][seed % 4]; K.table(w - 0.08, { h, d: at(x, z + 1) === 'T' || at(x, z - 1) === 'T' ? 0.99 : 0.9, top: pale ? 0x9a6a3c : col, cloth: pale ? cl : undefined, seed }); if (pale) for (let q = 0; q < w; q++) K.box(0.56, 0.008, 0.56, 0xf2ede0, q - w / 2 + 0.5, h + 0.013, 0, Math.PI / 4, 0, 0, 3); } // a pale table wears a cloth with a white one laid over it cornerwise
        else if (ch === 'O') K.desk(w - 0.06, { h, col, d: at(x, z + 1) === 'O' || at(x, z - 1) === 'O' ? 0.99 : 0.9, seed });
        else if (ch === 'S') K.sofa(w, { h, col });
        else if (ch === 'M') K.slot(w, { h, col, seed });
        else if (ch === 'P') K.pool(w, { h, col, near: at(x, z + 1) !== 'P', far: at(x, z - 1) !== 'P', seed });
        else if (ch === 'G') K.gym(w, { h, col });
      });
    }
  }

  // builds a level into a fresh root group; the previous level is torn down first
  function buildLevel(def) {
    teardown();
    LV = def; W = def.W; H = def.H; Z0 = -H;
    fronts = [];
    G = Array.from({ length: H }, () => Array(W).fill('#'));
    root = new THREE.Group(); root.visible = false; scene.add(root); // only drawn while the mission is on
    { const add0 = root.add; root.add = function (...o) { for (const x of o) adopted.add(x); return add0.apply(this, o); }; } // remembered, so what is later taken out again (dropped guns, the tin, heist props) is freed too (playtest F2)
    floorMats = new Map();
    const carve = (x0, z0, x1, z1, ch = '.') => { for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) G[z][x] = ch; };
    const put = (x, z, ch) => { G[z][x] = ch; };
    const putR = (x0, z0, x1, z1, ch) => carve(x0, z0, x1, z1, ch);
    for (const [, x0, z0, x1, z1] of def.rooms) carve(x0, z0, x1, z1);
    def.layout({ carve, put, putR, G, W, H });
    // furniture rules: the shared letters plus the level's own
    FM = { ...FM0 }; BLOCK = new Set(BASE_BLOCK); COVER = new Set(BASE_COVER); SIGHT = new Set(BASE_SIGHT);
    for (const [ch, f] of Object.entries({ ...DRESS_FURN, ...(def.furn || {}) })) {
      FM[ch] = [f.h ?? (FM0[ch] ? FM0[ch][0] : 1), f.color ?? (FM0[ch] ? FM0[ch][1] : 0x888888), f];
      BLOCK.add(ch);
      if (f.cover === true) COVER.add(ch); else if (f.cover === false) COVER.delete(ch); else if (!FM0[ch]) COVER.add(ch);
      if (f.sight) SIGHT.add(ch);
    }
    const dressed = dress(def, G, isBlock); // spice sacks, big bags of spice and meat racks against the walls (js/dressing.js)
    const mood = def.mood;
    wallM = macro(lam({ color: mood.wall }), 0.1, 0.35, 0.22); capM = lam({ color: mood.cap }); // plaster that varies, grime at the foot
    const floorT = { ...T }; for (const [k, draw] of Object.entries(def.floors || {})) floorT[k] = floorArt(k, draw);
    const rep = { ...FLOOR_REP, ...(def.floorRep || {}) };
    const SG = new THREE.Group(); root.add(SG); // merged by material at the end of the build (see the walls below)
    floorW(OX, OX + W, Z0, 0, T.concrete, 3, mood.under, 0.01); // under walls and doorways
    for (const [, x0, z0, x1, z1, f] of def.rooms) floorW(OX + x0, OX + x1 + 1, Z0 + z0, Z0 + z1 + 1, floorT[f], rep[f] ?? 1.4);
    const hallCells = [];
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) if (G[z][x] === 'D') hallCells.push([x, z]);
    for (const c of def.hallCells || []) hallCells.push(c);
    for (const [x, z] of hallCells) floorW(OX + x, OX + x + 1, Z0 + z, Z0 + z + 1, floorT[def.doorFloor || 'hall'], 1, 0xffffff, 0.021, SG);
    // walls, caps and plain furniture go into one group that is merged by material once built (frame-rate pass 2026-11-29: a
    // level was ~90 separate wall/cap/furniture boxes, drawn twice with the shadow pass). Nothing keeps a handle on these.
    // walls: one box per horizontal run of '#'
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
      if (G[z][x] !== '#') continue; let x1 = x; while (x1 + 1 < W && G[z][x1 + 1] === '#') x1++;
      const n = x1 - x + 1; box(n, WALL_H, 1, wallM, OX + x + n / 2, WALL_H / 2, Z0 + z + 0.5, SG);
      box(n + 0.02, 0.06, 1.02, capM, OX + x + n / 2, WALL_H + 0.03, Z0 + z + 0.5, SG, false);
      solidRun(x, x1 + 1, z, z + 1); x = x1;
    }
    // glass panes: one pane per cell, oriented along its wall line
    glass = new Map();
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) if (G[z][x] === '%') {
      const horiz = (x > 0 && '#%'.includes(G[z][x - 1])) || (x < W - 1 && '#%'.includes(G[z][x + 1]));
      const g = new THREE.Group(); g.position.set(OX + x + 0.5, 0, Z0 + z + 0.5); if (!horiz) g.rotation.y = Math.PI / 2; root.add(g);
      box(1, 0.5, 0.3, wallM, 0, 0.25, 0, g); box(1, 0.06, 0.32, capM, 0, 0.52, 0, g, false);
      const pane = new THREE.Mesh(new THREE.BoxGeometry(1, 1.7, 0.06), glassM); pane.position.y = 1.4; g.add(pane);
      box(1, 0.06, 0.1, frameM, 0, 2.27, 0, g, false); box(0.06, 1.75, 0.1, frameM, 0.47, 1.4, 0, g, false);
      glass.set(x + ',' + z, { g, pane, s: solidRun(x, x + 1, z, z + 1), x, z, horiz });
    }
    const dg = dressGroup(THREE, root); // the dressing (js/dressing.js) draws in here; merged once the level is up
    // furniture: merged runs per type, with a look per type (js/meubel.js: one kit mesh for the whole level)
    const MK = meubelKit(kit()), MM = meshes(box, cyl); furnish(MK, def);
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
      const ch = G[z][x]; if (!FM[ch] && ch !== 'A') continue;
      let x1 = x; while (x1 + 1 < W && G[z][x1 + 1] === ch) x1++;
      if (ch === 'A') { solidRun(x, x1 + 1, z, z + 1); x = x1; continue; } // cars and boats: the level places the model
      const n = x1 - x + 1, [h, col, own] = FM[ch], cx = OX + x + n / 2, cz = Z0 + z + 0.5;
      if (own && own.draw && !shared(ch, own)) own.draw({ THREE, root, box: MM.box, cyl: MM.cyl, lam, x, x1, z, n, h, col, cx, cz, OX, Z0, G, signTex, canvasTex });
      else if (ch === 'M') for (let k = 0; k < n; k++) { const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.4), new THREE.MeshBasicMaterial({ color: [0xffe14a, 0xf2c14e, 0xe8862c][(x + k) % 3] })); sc.position.set(OX + x + k + 0.5, 1.24, cz + 0.142); root.add(sc); const tp = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.34), sc.material); tp.rotation.x = -Math.PI / 2; tp.position.set(OX + x + k + 0.5, h + 0.008, cz - 0.13); root.add(tp); }
      else if (!FURN.has(ch) && !(own && own.draw) && ch !== 'c') MM.box(n - 0.06, h, 0.9, lam({ color: col }), cx, h / 2, cz, SG);
      solidRun(x, x1 + 1, z, z + 1); x = x1;
    }
    { const fm = MK.build(); if (fm) root.add(fm); }
    // explosive barrels
    barrels = new Map();
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) if (G[z][x] === 'X') {
      const g = new THREE.Group(); g.position.set(OX + x + 0.5, 0, Z0 + z + 0.5); root.add(g);
      cyl(0.34, 0.34, 1.0, barrelM, 0, 0.5, 0, g, 14); cyl(0.35, 0.35, 0.05, lam({ color: 0xffd23a }), 0, 0.7, 0, g, 14);
      const lbl = new THREE.Mesh(new THREE.CircleGeometry(0.2, 3), new THREE.MeshBasicMaterial({ color: 0xffd23a })); lbl.rotation.x = -Math.PI / 2; lbl.position.y = 1.01; g.add(lbl);
      barrels.set(x + ',' + z, { g, s: solidRun(x, x + 1, z, z + 1), x, z });
    }
    // the level's own props (street, signs, vehicles, ...)
    const carIn = (...a) => { const g = ctx.car(...a); root.add(g); return g; };
    const deco = def.decorate({ THREE, root, OX, Z0, W, H, G, L, box, cyl, lam, front, solid, solidRun, floorW, T: floorT, WALL_H, neonTube, neonRect, signTex, canvasTex, brand: ctx.brand ? ctx.brand() : 'zn', car: carIn, wallM, capM, makePerson, animate, player, path, run: () => R, LOOKS, alarm: alertNoise, ray: (...a) => rayLen(...a), raise: (n, why) => heistAlarm(n, why), hs: () => HS, say: (b, t, c) => say(b, t, c), popup, spill, smokeAt, kit, slipAt, shove: (x, z) => { P.vx += x; P.vz += z; }, floored: (e, dir, lines) => { knockdown(e, dir, true); say(e.userData.bubble, lines[Math.floor(Math.random() * lines.length)], '#9ad8ff'); }, sight: (m) => { sightCap = m; }, banner, shake, reinforce, reserves: () => enemies.filter((e) => e.userData.foe.res).length, alive: () => alive().length, foes: () => enemies, paraAlarm: (at) => paraAlarm(at), beep, bank: (n, at) => { addMoney(n); R.bank = (R.bank || 0) + n; popup(at || player.position, `+W ${n.toLocaleString('nl-NL')}`, '#6ed36e', true); sfx('pick'); hud(); }, keep: () => { const k = state.lvlKeep || (state.lvlKeep = {}); return k[def.id] || (k[def.id] = {}); }, checkClear: () => { if (!alive().length && !tasksLeft() && !wavePending() && !R.cleared && !R.results) { R.cleared = true; banner('FLOOR CLEAR', '', 1.5); setTimeout(results, 1500); hud(); } } }) || {};
    levelShot = deco.onShot || null; levelReset = deco.reset || null; levelNight = deco.night || null; levelUse = deco.use || null; levelLine = deco.line || null; levelVault = deco.vaultSt || null; levelLit = deco.lit || null;
    frontsReady();
    tasks = deco.tasks || []; for (const t of tasks) t.done = false; // objective props: sabotage these as well as clearing the floor
    dressInside({ THREE, kit, low: IS_PHONE }, def.noDress ? null : raidKey(def.id), { G, W, H, OX, Z0, WALL_H, rooms: def.rooms, root, seed: def.id.length * 7 + W, keep: [...(def.loot || []), ...(def.spawns || [])].map((c) => [Math.floor(c[0]), Math.floor(c[1])]) }); // strings, wall pieces and a rug in the gang's own style (js/cultuur.js)
    const rolls = spits(def, G, THREE, root, lam, OX, Z0, dressed); mergeStatic(dg); mergeStatic(SG);
    tableGuns = stash(def, G, THREE, root, lam, OX, Z0, (c) => FM[c][0]); // covert ops: guns on the tables (picked up with E, dropped in by resetFloor) // shoarma spits turning on the counters
    const story = buildStory(def, { THREE, root, OX, Z0, W, H, G, box, cyl, lam, canvasTex, signTex, WALL_H, solid }); notes = story.notes; // after decorate: props that tell what happens here
    const decoTick = deco.tick && story.tick ? (dt) => { deco.tick(dt); story.tick(dt); } : deco.tick || story.tick;
    levelTick = rolls.length ? (dt) => { for (const r of rolls) r.rotation.y += dt * 0.7; if (decoTick) decoTick(dt); } : decoTick || null;
    // neon: one strip per room, top of the walls
    for (const [name, x0, z0, x1] of def.rooms) if (def.neon[name] !== undefined) neonTube(root, OX + x0 + 0.2, WALL_H - 0.25, OX + x1 + 0.8, WALL_H - 0.25, Z0 + z0 + 0.04, def.neon[name]);
    lights = [];
    for (const [x, z, c, k] of def.lights) { const l = new THREE.PointLight(c, 0, 18, 1.3); l.position.set(OX + x, WALL_H + 0.6, Z0 + z); root.add(l); lights.push([l, k]); }
    for (const [x, z, r, c, k] of def.sensors || []) { const l = new THREE.PointLight(c, 0, 16, 1.3); l.position.set(OX + x, WALL_H + 0.6, Z0 + z); root.add(l);
      const ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.07, r, 40), new THREE.MeshBasicMaterial({ color: 0xcbb8ec, transparent: true, opacity: 0.16, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.set(OX + x, 0.03, Z0 + z); root.add(ring);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff4030 })); eye.position.set(OX + x, WALL_H - 0.1, Z0 + z); root.add(eye);
      l.userData.sensor = { r, t: 0, ring, eye }; l.userData.off = true; lights.push([l, k]); }
    // the Oofmobiel, parked outside
    const V = def.van; van = ctx.makeVan(); van.position.set(OX + V.park[0], 0, V.park[1]); if (V.rot !== undefined) van.rotation.y = V.rot; root.add(van);
    vanS = solid(OX + V.solid[0], OX + V.solid[1], V.solid[2], V.solid[3]);
    VAN_PARK = OX + V.park[0]; START = () => new THREE.Vector3(OX + def.start[0], 0, def.start[1]);
    root.add(flashL, flashSp);
    buildDoors(def);
    spawnEnemies(def);
    buildLoot(def);
    buildExtras(def, carIn);
    pristine = { glass: new Map(glass), barrels: new Map(barrels) };
    // the level's own backdrop (houses across the street, the neighbours): everything that lies wholly outside the building and
    // its stretch of street. A raid fought in the district street (enter opts.inStreet) hides it: the district is the backdrop.
    outer = new THREE.Group(); { const bb = new THREE.Box3(), x0 = OX + 0.2, x1 = OX + W - 0.2, z1 = Math.max(def.bounds[3], 0) + 2.5;
      for (const o of root.children.slice()) { if (o.isLight || o === van || o === flashL || o === flashSp || o.userData.foe || o.userData.kit) continue; let skinned = false; o.traverse((c) => { if (c.isSkinnedMesh) skinned = true; }); if (skinned) continue; /* people: never backdrop, and their boxes are slow to work out */ bb.setFromObject(o); if (bb.isEmpty()) continue;
        if (bb.max.x < x0 || bb.min.x > x1 || bb.min.z > z1 || bb.max.z < Z0 - 0.2) outer.add(o); } }
    root.add(outer);
    { // frame-rate pass 2026-12-08: merge the static props by look (a raid drew ~850 times a frame, mostly little boxes). People and
      // the van (it drives up) stay out; anything else that moves, breaks, hides or changes colour later (doors swinging, glass,
      // barrels, loot, a level's own props) is handed back by levelMerge.tick() the frame it changes and drawn on its own again.
      const own = new Set([van, flashL, flashSp]);
      root.traverse((o) => { if (o.isSkinnedMesh || o.userData.foe || o.userData.kit) for (let p = o; p && p !== root; p = p.parent) own.add(p); }); // people and their kit
      levelMerge = M.levelMerge = mergeLevel([root, outer], (o) => own.has(o)); }
    Object.assign(M, { enemies, doors, glass, barrels, lootCrates, L, G, level: def.id, def, W, H, Z0 });
  }
  // GPU memory: everything this level put into root and no longer draws. teardown frees the whole level; resetFloor (every entry,
  // also re-entering the same level) frees what was taken out of it since: dropped guns and their rings, the tin, heist and siege
  // props, grenade clouds. Each entry left one geometry and material per dropped gun and the like behind (playtest F2). Kept: the shared objects
  // below and anything the rest of the scene still draws with (the street shares character bodies, weapons and textures);
  // dispose() only frees the GPU copy, so something shown again later is simply uploaded again.
  let adopted = new Set();
  const mats = (o) => (Array.isArray(o.material) ? o.material : o.material ? [o.material] : []);
  const texOf = (m, f) => { for (const k in m) { const v = m[k]; if (v && v.isTexture) f(v); } if (m.uniforms) for (const k in m.uniforms) { const v = m.uniforms[k] && m.uniforms[k].value; if (v && v.isTexture) f(v); } };
  function freeDropped(all) {
    const keep = new Set([partGeo, decalGeo, ...tracerG, ...tracerM, ...bloodMs, casingM, shellM, laserM, glintM, glintM.map, ...gibMats.values(), scene.environment, scene.background]);
    const inScene = (o) => { while (o.parent) o = o.parent; return o === scene; };
    for (const o of [flashL, flashSp, arrow, meterHit, nadeRing]) adopted.delete(o); // every level's: they move on to the next root
    const gone = []; for (const o of adopted) if (all || !inScene(o)) { gone.push(o); adopted.delete(o); }
    if (all && root) gone.push(root);
    if (!gone.length) return 0;
    scene.traverse((o) => { if (o.geometry) keep.add(o.geometry); for (const m of mats(o)) { keep.add(m); texOf(m, (t) => keep.add(t)); } });
    const free = new Set();
    for (const g of gone) g.traverse((o) => { if (o.geometry && !keep.has(o.geometry)) free.add(o.geometry); if (o.isSkinnedMesh && o.skeleton) free.add(o.skeleton); for (const m of mats(o)) { if (!keep.has(m)) free.add(m); texOf(m, (t) => { if (!keep.has(t) && !t.isRenderTargetTexture) free.add(t); }); } });
    for (const x of free) x.dispose();
    return free.size;
  }
  // GPU memory after a raid (playtest 2026-12-11 F3, as wijk.js freeGPU does for a town): the left level stays built but hidden, so
  // going back in builds nothing; its geometries, instance buffers, bone textures and textures were kept on the GPU all session
  // (~100-150 geometries and ~30 textures a level, merged; the rest of the jump after a raid was the camera, see exit). Freed a moment after the fade; three uploads them again the first frame they are drawn.
  // Kept: anything the rest of the scene draws with (Eddy, his guns, the street's shared kits and textures) and the pooled effects. Materials stay: shared programs.
  function freeLevel(r) {
    if (M.active || !r || r !== root || r.visible) return 0;
    const keep = new Set([partGeo, decalGeo, ...tracerG, glintM.map, scene.environment, scene.background]), free = new Set();
    for (const o of scene.children) if (o !== r) o.traverse((c) => { if (c.geometry) keep.add(c.geometry); if (c.isSkinnedMesh && c.skeleton) keep.add(c.skeleton); for (const m of mats(c)) texOf(m, (t) => keep.add(t)); });
    r.traverse((c) => { if (c.geometry && !keep.has(c.geometry)) free.add(c.geometry); if (c.isInstancedMesh) free.add(c); if (c.isSkinnedMesh && c.skeleton && !keep.has(c.skeleton)) free.add(c.skeleton); for (const m of mats(c)) texOf(m, (t) => { if (!keep.has(t) && !t.isRenderTargetTexture) free.add(t); }); });
    for (const x of free) x.dispose();
    return free.size;
  }
  function teardown() {
    if (!root) return;
    scene.remove(root); clearDecals();
    // give back to the GPU what this level made for itself: geometry, materials (their shader programs) and textures (canvas signs,
    // floors, faces, bone data). Before, only geometry went, and with it the shared kinds too, so every raid left its materials and
    // textures behind (perf audit C7). Kept: the objects every level reuses, the session caches below, and anything the rest of
    // the scene still draws with (the street shares character bodies, weapons and textures). A cache that only raids use is
    // freed too; three.js uploads it again on its next use.
    for (const o of [flashL, flashSp, arrow, meterHit, nadeRing]) if (o.parent === root) root.remove(o);
    freeDropped(true);
    for (const s of levelSolids) { const i = ctx.solids.indexOf(s); if (i >= 0) ctx.solids.splice(i, 1); }
    levelSolids = []; doors.length = 0; enemies.length = 0; lootCrates.length = 0; items.length = 0; bullets.length = 0; parts.length = 0; gibs.length = 0; clearCasings();
    root = null; LV = null; levelMerge = null;
  }

  // ================================================================== GRID QUERIES (Neon Vice: los / rayWall / pathing on cells)
  const walkable = (x, z) => x >= 0 && z >= 0 && x < W && z < H && !isBlock(G[z][x]);
  const smoke = new Map(); // cells a level has filled with smoke or dust (decorate's smokeAt): they block sight until they clear
  function los(a, b) { // walls and racks block sight; glass and low furniture don't
    const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), n = Math.ceil(d / 0.15);
    for (let i = 1; i < n; i++) { const t = i / n, px = a.x + dx * t, pz = a.z + dz * t; if (SIGHT.has(cellAt(px, pz))) return false; if (smoke.size && smoke.has(Math.floor(px - OX) + ',' + Math.floor(pz - Z0)) && !SPX.thin(px, pz, d)) return false; }
    return !doorBlocks(a.x, a.z, b.x, b.z);
  }
  const NB = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  function shotBlocked(a, b) { // a guard's bullet stops here, though he can see over it: a bar, a rack of crates, a car (bulletHitsCell; the cell he stands in doesn't count)
    const dx = b.x - a.x, dz = b.z - a.z, n = Math.ceil(Math.hypot(dx, dz) / 0.2), own = cellAt(a.x, a.z), goal = cellAt(b.x, b.z);
    for (let i = 1; i < n; i++) { const ch = cellAt(a.x + dx * i / n, a.z + dz * i / n); if (ch !== 'X' && ch !== own && ch !== goal && isCover(ch)) return true; }
    return false;
  }
  const FLANK = 1.6; // seconds a gunman keeps firing into cover before he walks round it. A boss stood behind his own bar and shot it for a full minute (playtest 2027-01-02, Kombucha-kwartier)
  function flanking(e, f, pp, dt) {
    if (!shotBlocked(e.position, pp)) { if (f.blkT >= FLANK) f.path = null; f.blkT = 0; return false; }
    f.blkT = (f.blkT || 0) + dt; return f.blkT >= FLANK;
  }
  function path(from, to) {
    const sx = Math.floor(from.x - OX), sz = Math.floor(from.z - Z0), tx = Math.floor(to.x - OX), tz = Math.floor(to.z - Z0);
    if (sx < 0 || sz < 0 || sx >= W || sz >= H || tx < 0 || tz < 0 || tx >= W || tz >= H) return null;
    const N = W * H, prev = new Int32Array(N).fill(-1), start = sz * W + sx, goal = tz * W + tx, q = new Int32Array(N); let h = 0, t = 0; q[t++] = start; prev[start] = start;
    while (h < t) { const c = q[h++]; if (c === goal) break; const cx = c % W, cz = (c / W) | 0;
      for (const [dx, dz] of NB) { const nx = cx + dx, nz = cz + dz, n = nz * W + nx; if (nx < 0 || nz < 0 || nx >= W || nz >= H || prev[n] !== -1) continue;
        if (!walkable(nx, nz) && n !== goal) continue; if (dx && dz && (!walkable(cx + dx, cz) || !walkable(cx, cz + dz))) continue; prev[n] = c; q[t++] = n; } }
    if (prev[goal] === -1) return null;
    const out = []; for (let c = goal; c !== start; c = prev[c]) out.push(c); out.reverse();
    return out.map((c) => new THREE.Vector3(OX + (c % W) + 0.5, 0, Z0 + ((c / W) | 0) + 0.5));
  }

  // ================================================================== SWING DOORS (on every run of D cells)
  const doors = [];
  const doorM = lam({ color: 0x8a1a2a }), doorM2 = lam({ color: 0x5a3a6a }), portM = lam({ color: 0x9ad0ff });
  function addDoor(hx, hz, base, len, sign) {
    const g = new THREE.Group(); g.position.set(hx, 0, hz); g.rotation.y = base; root.add(g);
    box(len - 0.06, 2.05, 0.07, sign ? doorM : doorM2, len / 2, 1.03, 0, g, false);
    const p = new THREE.Mesh(new THREE.CircleGeometry(0.17, 14), portM); p.position.set(len / 2, 1.5, 0.04); g.add(p);
    const p2 = p.clone(); p2.rotation.y = Math.PI; p2.position.z = -0.04; g.add(p2);
    if (sign) { const s = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.28), lam({ map: signTex([{ t: sign, size: 40 }], '#1a1a1a', '#ffd23a', 256, 64) })); s.position.set(len / 2, 1.9, 0.045); g.add(s); }
    const lim = [swingLimit(hx, hz, base, len, 1), swingLimit(hx, hz, base, len, -1)];
    doors.push({ g, hx, hz, base, len, th: 0, w: 0, pusher: '', lim });
  }
  // How far a door may swing each way. Up to 90° it always swings (as before); past that it folds on towards the wall it hangs in,
  // until the leaf would hit a wall, glass or furniture, and lies flat against the wall face at 180°. A door wide open across a
  // corridor or a counter lane then gets pushed flat instead of pinning you behind it. Returns radians (positive), for side s = +1 / -1.
  function swingLimit(hx, hz, base, len, s) { return sweep(hx, hz, base, len, s, Math.PI / 2, Math.PI - 0.06); }
  // past 90° the pivot slides out of the wall's middle to its face on the opening side, so a folded leaf lies on the face, not in it
  function hingeAt(hx, hz, base, th) { const e = 0.5 * Math.max(0, -Math.cos(th)); if (!e) return [hx, hz];
    const n = base + Math.sign(th) * Math.PI / 2; return [hx + Math.cos(n) * e, hz - Math.sin(n) * e]; }
  // swings the leaf from angle a0 towards a1 (side s) and returns the last angle it reaches before touching a blocking cell;
  // the door's own wall line is skipped (the leaf folds onto its face)
  function sweep(hx, hz, base, len, s, a0, a1) {
    const own = Math.abs(Math.sin(base)) > 0.5 ? 'x' : 'z', ox = Math.floor(hx - OX), oz = Math.floor(hz - Z0);
    const blocked = (wx, wz) => { const x = Math.floor(wx - OX), z = Math.floor(wz - Z0);
      if (x < 0 || z < 0 || x >= W || z >= H) return true; if (own === 'x' ? x === ox : z === oz) return false; const c = G[z][x]; return isBlock(c) && !(FM[c] && FM[c][0] < 0.15); }; // flat (water) is fine
    let a = a0;
    for (let t = a0 + 0.035; t <= a1; t += 0.035) { const A = base + s * t, cx = Math.cos(A), cz = -Math.sin(A), [px, pz] = hingeAt(hx, hz, base, s * t);
      for (let r = 0.2; r <= len - 0.02; r += 0.1) if (blocked(px + cx * r, pz + cz * r)) return a;
      a = t; }
    return a;
  }
  function buildDoors(def) {
    const seen = new Set(), signs = def.doorSigns || {};
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) { if (G[z][x] !== 'D' || seen.has(x + ',' + z)) continue;
      if (x + 1 < W && G[z][x + 1] === 'D') { let x1 = x; while (G[z][x1 + 1] === 'D') { x1++; } for (let k = x; k <= x1; k++) seen.add(k + ',' + z); addDoor(OX + x, Z0 + z + 0.5, 0, x1 - x + 1, signs[x + ',' + z] || ''); }
      else { let z1 = z; while (z1 + 1 < H && G[z1 + 1][x] === 'D') z1++; for (let k = z; k <= z1; k++) seen.add(x + ',' + k); addDoor(OX + x + 0.5, Z0 + z, -Math.PI / 2, z1 - z + 1, signs[x + ',' + z] || ''); } } }
  const doorHinge = (d) => hingeAt(d.hx, d.hz, d.base, d.th);
  const doorEnd = (d) => { const a = d.base + d.th, [hx, hz] = doorHinge(d); return [hx + Math.cos(a) * d.len, hz - Math.sin(a) * d.len]; };
  function segDist(px, pz, ax, az, bx, bz) { const sx = bx - ax, sz = bz - az; let t = ((px - ax) * sx + (pz - az) * sz) / (sx * sx + sz * sz); t = Math.max(0, Math.min(1, t)); const cx = ax + sx * t, cz = az + sz * t; return [Math.hypot(px - cx, pz - cz), cx, cz]; }
  function segInt(ax, az, bx, bz, cx, cz, dx, dz) { const d = (bx - ax) * (dz - cz) - (bz - az) * (dx - cx); if (Math.abs(d) < 1e-9) return false; const u = ((cx - ax) * (dz - cz) - (cz - az) * (dx - cx)) / d, v = ((cx - ax) * (bz - az) - (cz - az) * (bx - ax)) / d; return u >= 0 && u <= 1 && v >= 0 && v <= 1; }
  function collideDoors(p, r, vx, vz, isP) {
    for (const d of doors) {
      const e = doorEnd(d), [hx, hz] = doorHinge(d), [dist, cx, cz] = segDist(p.x, p.z, hx, hz, e[0], e[1]);
      if (dist >= r) continue;
      const nx = (p.x - cx) / (dist || 1), nz = (p.z - cz) / (dist || 1);
      p.x = cx + nx * r; p.z = cz + nz * r;
      const a = d.base + d.th, side = Math.sign(nx * Math.sin(a) + nz * Math.cos(a)) || 1;
      const vn = Math.hypot(vx, vz), target = 2 + vn * 1.6;
      if (Math.abs(d.w) < target || Math.sign(d.w) !== side) { if (isP && vn > 2 && Math.abs(d.w) < 2) sfx('door'); d.w = side * target; d.pusher = isP ? 'p' : 'e'; }
    }
  }
  function updateDoors(dt) {
    for (const d of doors) {
      d.th += d.w * dt; d.w *= Math.exp(-dt * 3.5);
      if (d.th > d.lim[0]) { d.th = d.lim[0]; d.w = -d.w * 0.25; } if (d.th < -d.lim[1]) { d.th = -d.lim[1]; d.w = -d.w * 0.25; }
      if (Math.abs(d.w) < 0.4) d.th *= Math.exp(-dt * 0.8); // swing doors drift shut
      d.g.rotation.y = d.base + d.th; const [gx, gz] = doorHinge(d); d.g.position.x = gx; d.g.position.z = gz;
      if (Math.abs(d.w) > 3 && d.pusher === 'p') {
        const e2 = doorEnd(d), [hx, hz] = doorHinge(d);
        for (const e of enemies) { const f = e.userData.foe; if (!f.alive || f.down > 0) continue;
          if (segDist(e.position.x, e.position.z, hx, hz, e2[0], e2[1])[0] < 0.44) { const a = d.base + d.th, s = Math.sign(d.w); knockdown(e, [-Math.sin(a) * s, -Math.cos(a) * s]); sfx('door'); popup(e.position, 'DOOR SLAM!', '#ffd36b'); shake(0.25); d.w *= 0.4; } }
      }
    }
  }
  const doorBlocks = (ax, az, bx, bz) => doors.some((d) => { if (Math.abs(d.th) > 0.5) return false; const e = doorEnd(d); return segInt(ax, az, bx, bz, d.hx, d.hz, e[0], e[1]); });

  // ================================================================== SOUND (Neon Vice-style synth hits)
  const synth = (k) => ({
    pistol: () => { beep(130, 0.07, 'square', 0.08); beep(70, 0.12, 'sawtooth', 0.06); },
    silenced: () => { beep(320, 0.04, 'triangle', 0.04); beep(120, 0.05, 'square', 0.02); },
    revolver: () => { beep(110, 0.1, 'square', 0.09); beep(55, 0.18, 'sawtooth', 0.07); },
    pump: () => { beep(80, 0.18, 'sawtooth', 0.1); beep(45, 0.25, 'square', 0.08); },
    shotgun: () => { beep(80, 0.18, 'sawtooth', 0.1); beep(45, 0.25, 'square', 0.08); },
    epistol: () => { beep(160, 0.06, 'square', 0.05); beep(90, 0.1, 'sawtooth', 0.04); },
    swing: () => beep(220, 0.06, 'triangle', 0.03),
    hit: () => { beep(95, 0.12, 'square', 0.07); beep(55, 0.15, 'sawtooth', 0.05); },
    splat: () => { beep(60, 0.22, 'sawtooth', 0.07); beep(110, 0.08, 'square', 0.04); },
    door: () => { beep(95, 0.12, 'square', 0.06); beep(50, 0.1, 'sawtooth', 0.05); },
    throw: () => beep(500, 0.12, 'triangle', 0.04),
    pick: () => { beep(660, 0.05, 'square', 0.04); beep(990, 0.05, 'square', 0.03); },
    vest: () => { beep(300, 0.1, 'square', 0.06); beep(1200, 0.06, 'triangle', 0.03); },
    hurt: () => { beep(140, 0.25, 'sawtooth', 0.08); },
    die: () => { beep(110, 0.6, 'sawtooth', 0.09); beep(55, 0.8, 'square', 0.07); },
    alert: () => { beep(880, 0.05, 'square', 0.04); beep(1320, 0.07, 'square', 0.04); },
    thud: () => beep(48, 0.12, 'sine', 0.08),
    ric: () => { beep(2400 + Math.random() * 800, 0.05, 'triangle', 0.025); },
    glass: () => { for (let i = 0; i < 4; i++) setTimeout(() => beep(2600 + Math.random() * 2400, 0.06, 'triangle', 0.035), i * 25); beep(900, 0.12, 'sawtooth', 0.03); },
    boom: () => { beep(40, 0.6, 'sawtooth', 0.12); beep(65, 0.5, 'square', 0.1); beep(120, 0.2, 'sawtooth', 0.06); },
    empty: () => beep(900, 0.03, 'square', 0.03),
    rlStart: () => { beep(420, 0.04, 'square', 0.03); setTimeout(() => beep(260, 0.05, 'square', 0.03), 60); },
    rlDone: () => { beep(520, 0.04, 'square', 0.04); setTimeout(() => beep(780, 0.05, 'square', 0.035), 70); },
    rlPerfect: () => [880, 1175, 1568].forEach((f, i) => setTimeout(() => beep(f, 0.06, 'triangle', 0.045), i * 45)),
    jam: () => { beep(110, 0.18, 'sawtooth', 0.06); beep(330, 0.06, 'square', 0.03); },
    cash: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, 0.18, 'triangle', 0.06), i * 110)),
  }[k] || ({ dual: 'pistol', smg: 'pistol', rifle: 'revolver', ak: 'revolver', deagle: 'revolver' }[k] ? () => synth({ dual: 'pistol', smg: 'pistol', rifle: 'revolver', ak: 'revolver', deagle: 'revolver' }[k]) : () => {}))();
  // gunshots play Neon Vice's real recordings (js/gunaudio.js) once they have loaded; the synth above covers the rest
  const sfx = (k, v = 1) => { if (gunAudio.fire(k, v)) return; synth(k); };

  // ================================================================== WEAPONS (Neon Vice's WD / CAL / MODS / ARMOUR, in js/arsenal.js)
  const AR_JAM = 1.4; // a mistimed press: the rest of the reload takes 1.4x longer (Neon Vice W6c)
  const KILLPTS = new Proxy(KP, { get: (t, k) => t[k] ?? (isGunId(k) ? t.gun : 300) });
  state.mods = state.mods || {}; state.upg = state.upg || {};
  const hasMod = (k) => !!state.mods[k];
  function applyMods() { WD.smg.mag = BASE_MAG.smg + (hasMod('xmag') ? 16 : 0); WD.dualuzi.mag = BASE_MAG.dualuzi + (hasMod('xmag') ? 32 : 0); }
  applyMods();
  const capOf = (cal) => (CAL[cal] ? CAL[cal].cap + (state.upg[cal] | 0) * CAL[cal].up : 0);
  const quiet = (id) => (id === 'makarov' && hasMod('supp')) || (id === 'cz' && hasMod('czsupp'));
  const loudOf = (id) => (quiet(id) ? WD.silenced.loud : WD[id].loud);
  const sndOf = (id) => (quiet(id) ? 'silenced' : WD[id].snd);
  // boss hp (gameplay audit R5): guns now do 1-4 a hit and a shell is capped, so a boss lasts about 6-15 s against a mid-tier gun (CZ, .357, pump)
  // instead of 0.3-2 s. gen = a level's own boss by its LV.foeHp (was 2/3/4); the named bosses by FOE_TYPES key (was 7, 6, 5, 5, 5, 10, 4).
  // Melee, thrown knives and doors hit a boss for their old share x (new hp / old hp), so a bat still takes him in the same number of swings.
  const BOSS_HP = { gen: { 1: 25, 2: 30, 3: 35 }, rasalgara: 40, pieterbas: 40, gerrit: 36, abdavis: 30, goeroe: 30, janvankaas: 30, lowie: 35, zeegaal: 20, kemal: 30, noot: 24, muskaat: 24, zeegaalfin: 38 };
  // grade and pay (gameplay audit R7): the combo used to multiply a kill by up to x8, so only chain-rushing scored (16 kills one by one: a D).
  // Now a chain adds +COMBO.step per kill up to x COMBO.max, and the results add fixed bonuses per Lampas in the level (N):
  // accuracy (nothing below acc[0], the full acc[2] x N at acc[1]; no shots fired counts as full), no hits taken (clean x N, a third less per hit),
  // par time (par x N, fading to 0 at twice par), and unseen per kill by a Lampas who never saw Eddy. Grade = score / (700 x N) as before, pay = score.
  const COMBO = { step: 0.5, max: 4 }, BONUS = { acc: [0.3, 0.8, 400], clean: 300, par: 200, unseen: 250 };
  const comboX = (n) => Math.min(COMBO.max, 1 + COMBO.step * (n - 1));
  const bossy = (f) => !!(f.boss || (f.type && !FOE_TYPES[f.type].harmless));
  const EASY = { hp: 3, react: 1.9, espr: 0.17, ebSpd: 15, vision: 9, cone: 0.85, ecd: 1.5, regen: 7 };
  // gameplay audit R6 / R11 balance knobs. lead: share of Eddy's run a gunman aims ahead of him (by personality; a man standing still
  // gets aimed at the same as before), capped at leadCap m/s so a knockback or a door doesn't throw his aim. ebSpd: enemy bullet m/s
  // per gun (the rest keep EASY.ebSpd). sidearm: a dying Lampas sometimes leaves a pistol of that calibre with a few rounds when Eddy
  // carries a gun of it that his men don't (.22 and 12-gauge drop anyway). crate: share of a magazine of every bought calibre in a loot crate.
  // calm: seconds with no Lampas hunting Eddy before hearts regenerate.
  // gameplay audit R10: the tray-shield man (spawn extra { shield: true }; Act 2 from Kombucha-kwartier, Act 3, all of De Zandwijk). The tray stops
  // bullets from the front (arc: how far round it covers, as -cos of the angle); he turns slowly (turn rad/s while hunting, others 8) and walks at
  // spd of normal pace, so walking a tight circle round him (under ~3 m) or catching him busy with the others gets you his side or back. hp: damage
  // the tray soaks from the front (arsenal.js DMG per bullet, shells capped by SHELL_CAP) before it buckles: a Makarov magazine and then some, five
  // .357 rounds, three AWP shots. A grenade, a Maboota reel (he stops turning), a second Maboota hit, a door or a thrown gun still take it away.
  const SHIELD = { turn: 1.4, spd: 0.75, hp: 10, arc: 0.45 };
  const AI_TUNE = { lead: { careful: 0.5, normal: 0.3, rush: 0 }, leadCap: 6, ebSpd: { revolver: 21, m16: 24, goldak: 24, awp: 30 }, sidearm: { '9mm': 'cz' }, sidearmP: 0.3, sidearmN: [4, 8], crate: 0.5, calm: 3 };
  const TIPS = ['The faint cones on the floor show where they look. A small mark over a head: he has nearly seen you, or he is looking for you.', 'A white glint on a Lampas gun means he fires in a moment. Get behind a counter, a bar or a rack.', 'Counters, bars, slot machines, racks and crates stop bullets. Tables and sofas don\'t.', 'Stand still for accurate shots. Running throws your aim off.', 'Run into a door to swing it. A fast door knocks people flat.', 'The Maboota knocks people down. Hit a downed Lampas again to finish him.', 'Magazine and pocket both empty? Attack again to throw the gun. It knocks people down.', 'Shoot the red barrels. Stand back.', 'Glass stops you, not bullets. And they can see you through it.', 'Gunshots wake up the whole floor. The Maboota is quiet.', 'Press R while reloading: hit the green window for an instant reload. Miss it and the gun jams.', 'Sprinting (Shift) is loud. Every Lampas nearby hears your footsteps.', 'Grab (E) a Lampas gun of the same calibre to strip its rounds into your pocket.', 'A red ring on the floor: a burning bottle lands there in a moment. Step out of it, or shoot the thrower while he lights it.', 'A mint ring and a glowing vape: a thick cloud comes. Step out, or hit the vaper while he inhales and he chokes on it.', 'In a red flare\'s light they all know where you are. Leave the ring, or stand on the flare and press E to stamp it out.'];
  const facTip = (t, fac) => fac ? t.replace(/\bLampas\b/g, fac) : t; // the generic tips name the joint's own crew: "Every Lampas nearby" on a Paravim death screen (playtest 2026-12-11 R9)
  // weapon models live in weapons.js (grip origin, barrel +Z); the mods pick the variant (suppressor, extended mag)
  const weaponMesh = (id) => buildWeapon(id, { quiet: quiet(id), xmag: hasMod('xmag') });
  const isHeldGun = (id) => { const k = weaponKind(id); return k === 'pistol' || k === 'smg' || k === 'rifle'; };
  // how a gun is held (characters.js setHold): Lampas thugs fire pistols one-handed, Eddy and bosses use both hands
  const stanceOf = (id, thug) => isTwoGun(id) ? 'dual' : weaponKind(id) === 'rifle' ? 'rifle' : weaponKind(id) === 'smg' ? 'smg' : thug ? 'pistol1' : 'pistol';
  function holdGun(p, id, thug, aim) { // guns go into both hands through setHold; returns false for melee / thrown (they ride the hand proxy)
    if (!id || !isHeldGun(id)) { setHold(p, null); return false; }
    setHold(p, { gun: weaponMesh(id), gun2: isTwoGun(id) ? weaponMesh(id) : null, stance: stanceOf(id, thug), aim });
    return true;
  }
  const flashing = new Set(), flashAt = new THREE.Vector3();
  // gun smoke: a thin grey puff that drifts up from the muzzle after each shot
  const puffTex = canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(210,210,205,.9)'); r.addColorStop(0.5, 'rgba(180,180,175,.35)'); r.addColorStop(1, 'rgba(160,160,160,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  const puffs = [];
  function puff(at, big) { if (puffs.length > 40) { const o = puffs.shift(); o.s.parent && o.s.parent.remove(o.s); }
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, transparent: true, depthWrite: false, opacity: big ? 0.5 : 0.32 })); s.position.copy(at); s.scale.setScalar(0.12); root.add(s); puffs.push({ s, t: 0, big }); }
  function updatePuffs(dt) { for (let i = puffs.length - 1; i >= 0; i--) { const p = puffs[i]; p.t += dt; const k = p.t / (p.big ? 1.1 : 0.7);
    if (k >= 1) { root.remove(p.s); p.s.material.dispose(); puffs.splice(i, 1); continue; } p.s.position.y += dt * 0.35; p.s.scale.setScalar(0.12 + k * (p.big ? 0.8 : 0.45)); p.s.material.opacity = (p.big ? 0.5 : 0.32) * (1 - k); } }
  const isGun = isGunId;

  // ================================================================== THE PLAYER'S KIT
  // Neon Vice loadout: slot 1 = melee (the Maboota, always; a honkbalknuppel if you have one: press 1 again to switch),
  // slots 2 and 3 = guns, bought from The Russian or taken off a Lampas. Guns only come out on missions.
  state.ammo = state.ammo || {}; // rounds loaded in each owned gun
  if (!state.pool) { // ammo you carry, per caliber; before this, everything sat in state.ammo: move the overflow into the pool
    state.pool = {};
    for (const id of ['makarov', 'shotgun']) { const w = WD[id], n = state.ammo[id] || 0; if (n > w.mag) { state.pool[w.cal] += n - w.mag; state.ammo[id] = w.mag; } }
  }
  // what you carry between missions: one pistol (guns[0]) and one main gun (guns[1]) with their loaded rounds, a melee weapon,
  // body armour and a helmet (Tristan 2026-11-29: the S.T.A.L.K.E.R. inventory). Pocket ammo is state.pool.
  // Everything else Eddy owns sits in his rugzak (state.stash), swapped in on the inventory screen (I) off a mission.
  const STASH_CAP = 12;
  const slotOf = (id) => (weaponKind(id) === 'pistol' || (WD[id] && WD[id].toss) ? 0 : 1); // pistols and throwing knives are the sidearm
  function migrateKit() { // before the persistent kit, guns came from the purchase list
    if (!state.loadout || !Array.isArray(state.loadout.guns)) {
      const g = ['makarov', 'shotgun'].filter((k) => (state.kit || []).includes(k));
      state.loadout = { guns: [0, 1].map((i) => (g[i] ? { id: g[i], ammo: state.ammo[g[i]] ?? WD[g[i]].mag } : null)), melee: (state.kit || []).includes('bat') ? 'bat' : null, vest: (state.kit || []).includes('vest') ? 1 : 0 };
    }
    if (!Array.isArray(state.stash)) state.stash = [];
    // the pre-silenced 9mm became a CZ Shadow 2 with the CZ suppressor fitted (2026-11-15)
    const L0 = state.loadout, swap = (g) => { if (g && g.id === 'silenced') { g.id = 'cz'; state.mods = state.mods || {}; state.mods.czsupp = 1; } };
    L0.guns.forEach(swap); state.stash.forEach(swap); if (state.kit) state.kit = state.kit.map((k) => (k === 'silenced' ? 'cz' : k));
    if (L0.vest > 0 && !L0.armour) L0.armour = 'vest';
    { // one pistol, one main gun: an older kit with two of a kind keeps the first, the other goes into the rugzak
      const gs = L0.guns.filter(Boolean); L0.guns = [null, null];
      for (const g of gs) { const k = slotOf(g.id); if (!L0.guns[k]) L0.guns[k] = g; else state.stash.push(g); }
    }
    L0.helmet = !!L0.helmet;
    state.nades = Object.assign({ flash: 0, smoke: 0, he: 0 }, state.nades || {}); state.spares = state.spares | 0; state.gear = state.gear || {};
    migrateLevels();
  }
  // per-level progress: state.owned = { spekbuurt: true, ... }, state.lootTaken = { spekbuurt: [crate indices], ... }.
  // Saves from before the level engine had state.spekbuurt / state.spekbuurtLootTaken: those are migrated, and both stay
  // in sync for Spekbuurt so an older build still reads the save.
  function migrateLevels() {
    if (!state.owned || typeof state.owned !== 'object') state.owned = {};
    if (!state.lootTaken || typeof state.lootTaken !== 'object') state.lootTaken = {};
    if (state.spekbuurt) state.owned.spekbuurt = true;
    if (Array.isArray(state.spekbuurtLootTaken) && !state.lootTaken.spekbuurt) state.lootTaken.spekbuurt = state.spekbuurtLootTaken.slice();
    if (state.owned.spekbuurt) state.spekbuurt = true;
  }
  let hallWon = null; // a challenger's hall (def.hall, js/levels/kroonhallen.js) is won for the season, never owned: it stays out of the save
  const ownsLevel = (id) => (LEVELS[id] && LEVELS[id].hall ? hallWon === id : !!(state.owned && state.owned[id]));
  const gangOf = (id) => { const g = ownsLevel(id) && ctx.gang ? ctx.gang(id) : null; return g && SIEGE_LOOKS[g] ? g : null; }; // another crew in a joint Eddy already owns (De Kroon van Kaasland)
  function setOwned(id, on = true) {
    if (LEVELS[id] && LEVELS[id].hall) { hallWon = on ? id : null; return; }
    migrateLevels(); if (on) state.owned[id] = true; else delete state.owned[id];
    if (id === 'spekbuurt') state.spekbuurt = on;
    if (ctx.onOwned) ctx.onOwned(id);
  }
  function setLootTaken(id, list) { if (LEVELS[id] && LEVELS[id].hall) return; state.lootTaken[id] = list; if (id === 'spekbuurt') state.spekbuurtLootTaken = list.slice(); }
  migrateKit();
  for (const c in CAL) state.pool[c] = Math.min(capOf(c), state.pool[c] | 0);
  const P = { slot: 1, held: null, hp: EASY.hp, maxhp: EASY.hp, armor: 0, invT: 0, lastHurt: 0, dead: false, deadT: 0, fireT: 0, bloom: 0, exec: 0, cause: '', vx: 0, vz: 0, last: new THREE.Vector3(), rl: null, sprint: false, stepT: 0, guns: [null, null], melee: null, useBat: false, lastGun: 2 };
  const handGun = new THREE.Group(); handGun.position.set(0, -0.68, 0.05); handGun.visible = false; player.userData.arms[0].add(handGun);
  const owned = () => ['shotgun', 'makarov', 'bat'].filter((k) => state.kit.includes(k));
  const isMelee = isMeleeId;
  function ownWeapon(id) { return { id, ammo: isGun(id) ? (state.ammo[id] || 0) : 0, own: true }; }
  function saveOwnAmmo() { /* loaded rounds live on the gun itself and go home with you (commitKit) */ }
  let meshOf = null;
  function syncHeld() { // P.held = whatever is in the active slot; meshes and the armed flag follow
    if (P.slot >= 2 && !P.guns[P.slot - 2]) P.slot = 1;
    if (P.useBat && !P.melee) P.useBat = false;
    P.held = P.slot === 1 ? (P.useBat ? P.melee : null) : P.guns[P.slot - 2];
    const want = M.active ? P.held : null;
    if (meshOf !== want) { meshOf = want; handGun.clear(); if (want && !holdGun(player, want.id, false, 1)) handGun.add(weaponMesh(want.id)); if (!want) setHold(player, null); }
    maboota.visible = M.active ? P.slot === 1 && !P.useBat : true; handGun.visible = !!P.held && M.active;
    state.armed = P.slot === 1 || isMelee(P.held && P.held.id);
    hud();
  }
  function selectSlot(n, quiet) {
    if (!M.active) { if (n >= 2) toast('NOT ON THE STREET', touchWords('Your guns stay in the Oofmobiel. Slots 2 and 3 work on missions only. Press I for your inventory.'), 2); return; }
    if (goldOn()) { if (!quiet) popup(player.position, 'BOTH HANDS ARE FULL', '#c9ae86'); return; }
    if (n === 1) { if (P.slot === 1 && P.melee) P.useBat = !P.useBat; P.slot = 1; }
    else { if (!P.guns[n - 2]) { if (!quiet) toast(n === 2 ? 'NO PISTOL' : 'NO MAIN GUN', touchWords(`Slot ${n} is for ${n === 2 ? 'a pistol' : 'a main gun'}. Grab one from a Lampas (E), or buy one from The Russian.`), 1.4); return; } P.slot = n; P.lastGun = n; }
    $('weapon').className = 'hud on'; const was = P.held; syncHeld(); if (P.held !== was) { P.fireT = Math.max(P.fireT, hasMod('sling') ? 0.06 : 0.3); P.burstQ = 0; } beep(300, 0.05, 'square', 0.03);
  }
  function cycleSlot(dir) { // mouse wheel / Tab: 1 → 2 → 3 → 1, skipping empty gun slots
    const order = [1, 2, 3].filter((n) => n === 1 || P.guns[n - 2]); if (order.length < 2) return;
    selectSlot(order[(order.indexOf(P.slot) + dir + order.length) % order.length]);
  }
  // puts a weapon in your hands: melee goes to slot 1, a gun fills an empty gun slot or swaps with the gun you hold (the old one drops)
  function putInHand(it) {
    const drop = (old) => { if (old) dropItem(old.id, player.position, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, old.ammo, false, old.own); };
    if (isMelee(it.id)) { drop(P.melee); P.melee = it; P.useBat = true; P.slot = 1; syncHeld(); return; }
    saveOwnAmmo();
    const n = 2 + slotOf(it.id); // a pistol goes in slot 2, anything bigger in slot 3: the one already there drops
    drop(P.guns[n - 2]); P.guns[n - 2] = it; P.slot = n; P.lastGun = n; syncHeld();
  }
  const copyGun = (g) => (g && WD[g.id] ? { id: g.id, ammo: Math.max(0, g.ammo | 0), own: true } : null);
  function loadKit() { // what you bring into the mission: your carried kit
    const L = state.loadout; P.guns = [copyGun(L.guns[0]), copyGun(L.guns[1])];
    P.melee = L.melee ? { id: L.melee, ammo: 0, own: true } : null; P.useBat = false; P.lastGun = 2;
  }
  function commitKit() { // what you carry out of the mission is yours: Lampas guns included
    state.loadout = { guns: P.guns.map((g) => (g ? { id: g.id, ammo: g.ammo } : null)), melee: P.melee ? P.melee.id : null, vest: Math.max(0, P.armor), armour: P.armourT || null, helmet: !!(state.loadout && state.loadout.helmet) }; // the helmet's liner is swapped between missions
  }
  const gearName = (id) => (id === 'helmet' ? HELMET.name : WD[id] ? WD[id].name : ARMOUR[id] ? ARMOUR[id].name : id.toUpperCase());
  // armour in the loadout: L.armour = 'vest' | 'carrier' | null, L.vest = plates left (old saves: vest 1 = a kevlar vest)
  const armourOf = (L) => (ARMOUR[L.armour] ? L.armour : L.vest > 0 ? 'vest' : null); // a broken vest or an empty carrier is still worn
  function fitsLoadout(id) { const L = state.loadout; return isGun(id) ? !L.guns[slotOf(id)] : isMelee(id) ? !L.melee : ARMOUR[id] ? !armourOf(L) : id === 'helmet' ? !L.helmet : false; }
  function addToLoadout(it) { const L = state.loadout; if (isGun(it.id)) L.guns[slotOf(it.id)] = { id: it.id, ammo: it.ammo | 0 }; else if (isMelee(it.id)) L.melee = it.id; else if (ARMOUR[it.id]) { L.armour = it.id; L.vest = it.ammo | 0; } else if (it.id === 'helmet') L.helmet = true; }
  const GEAR = [...Object.keys(WD).filter((k) => isGun(k) || isMelee(k)), ...Object.keys(ARMOUR), 'helmet'];
  const owns = (id) => { const L = state.loadout; return L.guns.some((g) => g && g.id === id) || L.melee === id || (ARMOUR[id] && armourOf(L) === id) || (id === 'helmet' && !!L.helmet) || state.stash.some((s) => s.id === id); };
  // the inventory screen's swaps (off a mission): a rugzak piece goes into its slot, what was there goes into the rugzak
  function equipFromBag(i) {
    const L = state.loadout, it = state.stash[i]; if (!it || M.active) return 'Not on a raid.';
    const id = it.id; let old = null;
    if (isGun(id)) { const k = slotOf(id); old = L.guns[k]; L.guns[k] = { id, ammo: it.ammo | 0 }; }
    else if (isMelee(id)) { old = L.melee ? { id: L.melee, ammo: 0 } : null; L.melee = id; }
    else if (ARMOUR[id]) { old = armourOf(L) ? { id: armourOf(L), ammo: L.vest | 0 } : null; L.armour = id; L.vest = it.ammo | 0; }
    else if (id === 'helmet') { if (L.helmet) return 'You already wear a helmet.'; L.helmet = true; }
    else return 'That does not go anywhere.';
    if (old) state.stash[i] = old; else state.stash.splice(i, 1);
    hud(); if (ctx.kitChanged) ctx.kitChanged(); if (ctx.save) ctx.save(); return null;
  }
  function unequip(k) {
    const L = state.loadout; if (M.active) return 'Not on a raid.';
    if (state.stash.length >= STASH_CAP) return 'The rugzak is full.';
    if (k === 'pistol' || k === 'main') { const j = k === 'pistol' ? 0 : 1, g = L.guns[j]; if (!g) return 'Nothing there.'; state.stash.push({ id: g.id, ammo: g.ammo | 0 }); L.guns[j] = null; }
    else if (k === 'melee') { if (!L.melee) return 'The Maboota stays with you.'; state.stash.push({ id: L.melee, ammo: 0 }); L.melee = null; }
    else if (k === 'armour') { const a = armourOf(L); if (!a) return 'Nothing there.'; state.stash.push({ id: a, ammo: L.vest | 0 }); L.armour = null; L.vest = 0; }
    else if (k === 'helmet') { if (!L.helmet) return 'Nothing there.'; state.stash.push({ id: 'helmet', ammo: 0 }); L.helmet = false; }
    hud(); if (ctx.kitChanged) ctx.kitChanged(); if (ctx.save) ctx.save(); return null;
  }
  const canBuy = (id) => !GEAR.includes(id) || fitsLoadout(id) || state.stash.length < STASH_CAP;
  function kitSummary() { const L = state.loadout, n = [...(state.kit.includes('maboota') ? ['Maboota'] : []), ...(L.melee ? [WD[L.melee].name] : []), ...L.guns.filter(Boolean).map((g) => WD[g.id].name), ...(armourOf(L) ? [ARMOUR[armourOf(L)].name] : [])]; return n.length ? 'Kit: ' + n.join(', ') + (state.stash.length ? ` · Kluis ${state.stash.length}/${STASH_CAP}` : '') : ''; }
  const gunOut = () => M.active && P.slot >= 2 && P.held && isGun(P.held.id);
  function holster() { saveOwnAmmo(); P.slot = 1; P.useBat = false; P.rl = null; handGun.visible = false; setHold(player, null); meshOf = null; }

  // ================================================================== ACTIVE RELOAD (Neon Vice W6c: Gears-style window)
  // R starts a reload that tops the magazine up from the caliber pool after WD.rl seconds. One more R inside the green window
  // finishes it at once; a press anywhere else jams the gun (the rest takes AR_JAM x longer) and locks further tries.
  const poolOf = (id) => (WD[id].cal ? state.pool[WD[id].cal] | 0 : 0);
  const reloadNeed = (h) => (h && isGun(h.id) ? Math.max(0, Math.min(WD[h.id].mag - h.ammo, poolOf(h.id))) : 0);
  function reloadStart() {
    if (!gunOut() || P.rl || P.dead || !reloadNeed(P.held)) return false;
    const w = WD[P.held.id], d = w.rl, a = w.ar;
    P.rl = { t: 0, dur: d, ar0: a[0] * d, ar1: (a[0] + a[1]) * d, tried: false, jam: false, h: P.held };
    if (!gunAudio.ready()) synth('rlStart'); hud(); return true;
  }
  function reloadDone(perfect) {
    const h = P.rl.h, n = reloadNeed(h), r0 = P.rl; P.rl = null;
    state.pool[WD[h.id].cal] = poolOf(h.id) - n; h.ammo += n; P.fireT = Math.max(P.fireT, perfect ? 0 : 0.1);
    if (!gunAudio.reloadDone(WD[h.id].snd, r0) || perfect) synth(perfect ? 'rlPerfect' : 'rlDone'); saveOwnAmmo(); hud();
  }
  function reloadInput() {
    if (P.rl) {
      const r = P.rl; if (r.tried) return; r.tried = true;
      if (r.t >= r.ar0 && r.t <= r.ar1) { popup(player.position, 'PERFECT!', '#b9d46e'); reloadDone(true); }
      else { r.jam = true; r.dur = r.t + (r.dur - r.t) * AR_JAM; popup(player.position, 'VASTGELOPEN!', '#e46a4c'); sfx('jam'); hud(); }
      return;
    }
    if (reloadStart() || !gunOut()) return;
    if (P.held.ammo >= WD[P.held.id].mag) popup(player.position, 'AL VOL', '#d4bd92');
    else if (WD[P.held.id].cal) { popup(player.position, 'GEEN ' + CAL[WD[P.held.id].cal].name, '#e46a4c'); if (!gunAudio.dry(WD[P.held.id].snd)) synth('empty'); }
  }
  function reloadTick(dt) { const r = P.rl; if (!r) return; if (r.h !== P.held || !gunOut()) { P.rl = null; hud(); return; } r.t += dt; gunAudio.reloadStep(WD[r.h.id].snd, r); if (r.t >= r.dur) reloadDone(false); }
  // R11: a loot crate also holds rounds for the bought guns you carry (half a magazine each, to the pocket's cap); .22 and 12-gauge come off the Lampas anyway
  function crateAmmo() { const out = []; for (const g of P.guns) { const cal = g && WD[g.id].cal; if (!cal || cal === '22' || cal === '12ga' || !CAL[cal] || out.some((o) => o.cal === cal)) continue; const n = Math.min(Math.ceil(WD[g.id].mag * AI_TUNE.crate), capOf(cal) - (state.pool[cal] | 0)); if (n > 0) { state.pool[cal] = (state.pool[cal] | 0) + n; out.push({ cal, t: `${n} ${CAL[cal].name}` }); } } return out.map((o) => o.t).join(', '); }
  // pockets the rounds of a dropped gun of the caliber you hold (Neon Vice: same-calibre pickups strip into the pool)
  function stripAmmo(it) {
    if (!isGun(it.id) || !P.guns.some((g) => g && WD[g.id].cal === WD[it.id].cal)) return false;
    const cal = WD[it.id].cal; if (!cal) return false; const room = capOf(cal) - (state.pool[cal] | 0), n = Math.min(room, it.ammo + (it.spare || 0));
    if (n <= 0) return false;
    const fromSpare = Math.min(it.spare || 0, n); it.spare = (it.spare || 0) - fromSpare; it.ammo -= n - fromSpare;
    state.pool[cal] = (state.pool[cal] | 0) + n; popup(player.position, `+${n} ${CAL[cal].name}`, '#ffd36b'); sfx('pick');
    if (it.ammo <= 0 && !it.own) { root.remove(it.g, it.ring); items.splice(items.indexOf(it), 1); }
    if (gunOut() && P.held.ammo <= 0) reloadStart(); hud(); return true;
  }

  // ================================================================== FX: popups, shake, flash, hitstop, blood, gibs, pools, casings, muzzle flash
  const FX = { shake: 0, freeze: 0, flash: 0, flashC: '255,0,30', kick: new THREE.Vector3(), hurtT: 0, slow: 0, slowK: 1, slowCd: 0, zoom: 0 };
  const rag = createRagdolls();
  // spectacle (Tristan 2026-11-29: "raids should be spectacular, not a chore"): slow motion on the big moments, a camera punch, letterbox bars
  function slowmo(t, k = 0.25, force = false) { if (!force && FX.slowCd > 0) return false; FX.slow = Math.max(FX.slow, t); FX.slowK = Math.min(FX.slow > 0 ? FX.slowK : 1, k); FX.slowCd = t + 2.2; return true; }
  function punch(z = 0.14) { FX.zoom = Math.max(FX.zoom, z); }
  const shake = (v) => { FX.shake = Math.max(FX.shake, v); };
  const popLayer = document.createElement('div'); popLayer.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:6;overflow:hidden'; document.body.appendChild(popLayer);
  const pops = [];
  function popup(at, txt, col = '#b9d46e', big) {
    const el = document.createElement('div'); el.textContent = txt; el.className = big ? 'nvPop big' : 'nvPop';
    el.style.cssText = `position:absolute;transform:translate(-50%,-100%);font:${big ? 18 : 12}px 'Press Start 2P',monospace;color:${col};text-shadow:2px 2px 0 #000,0 0 8px ${col};white-space:nowrap`;
    const n = pops.filter((q) => q.t < 0.6 && Math.hypot(q.p.x - at.x, q.p.z - at.z) < 2).length; // two callouts on one hit (COUNTER! and DUBBEL!) stack instead of printing over each other
    const q = { el, p: new THREE.Vector3(at.x, 2.2, at.z), n, t: 0 }; popLayer.appendChild(el); pops.push(q); return q;
  }
  function ting(e) { // a burst on a tray shield: one TING that counts up, not a stack of them (four rose over the boss bar, playtest 2026-12-10 U2)
    const f = e.userData.foe, q = f.ting; if (q && q.t < 0.9 && pops.includes(q)) { q.k++; q.el.textContent = 'TING! ×' + q.k; q.t = Math.min(q.t, 0.3); q.p.set(e.position.x, 2.2, e.position.z); return; }
    f.ting = popup(e.position, 'TING!', '#e8a33d'); f.ting.k = 1;
  }
  const parts = [], partGeo = new THREE.BoxGeometry(1, 1, 1), bloodMs = [0x9a0a14, 0x7a0610, 0xc8141e].map((c) => new THREE.MeshBasicMaterial({ color: c }));
  const sparkM = new THREE.MeshBasicMaterial({ color: 0xffd880 }), woodM = new THREE.MeshBasicMaterial({ color: 0xb08050 }), shardM = new THREE.MeshBasicMaterial({ color: 0xc8f0ff, transparent: true, opacity: 0.8 }), fireM = [0xffa020, 0xff6010, 0x3a3030].map((c) => new THREE.MeshBasicMaterial({ color: c }));
  function particle(mat, x, y, z, vx, vy, vz, s, life, kind) { if (parts.length > 500) return; const m = new THREE.Mesh(partGeo, mat); m.scale.setScalar(s); m.position.set(x, y, z); root.add(m); parts.push({ m, vx, vy, vz, life, kind }); }
  function bloodBurst(at, dir, n, spd, y = 0.85) {
    const base = Math.atan2(dir[0], dir[1]);
    for (let i = 0; i < n; i++) { const a = base + (Math.random() - 0.5) * 1.6, s = (0.25 + Math.random() * 0.75) * spd; particle(bloodMs[i % 3], at.x, y + Math.random() * 0.3, at.z, Math.sin(a) * s, 0.3 + Math.random() * 3.7, Math.cos(a) * s, 0.04 + Math.random() * 0.05, 3, 'blood'); }
  }
  function sparks(x, y, z, mat = sparkM, n = 5) { for (let i = 0; i < n; i++) particle(mat, x, y, z, rnd(-3, 3), rnd(0, 3), rnd(-3, 3), 0.04, rnd(0.1, 0.25), 'spark'); }
  const casingM = new THREE.MeshBasicMaterial({ color: 0xd0a040 }), shellM = new THREE.MeshBasicMaterial({ color: 0xc8202a });
  // shell casings (perf audit C3): two instanced meshes (brass, shotgun shells) instead of a mesh per casing. Each lies on the floor
  // for 40 s; when a pool is full the oldest is reused. Before, every casing was its own mesh in parts[] for 40 s: hundreds of draws
  // in a long fight, and once parts[] reached its cap of 500 new blood and sparks were silently dropped.
  const CASE_N = 256, caseQ = new THREE.Quaternion(), caseE = new THREE.Euler(), caseP = new THREE.Vector3(), caseS = new THREE.Vector3(), caseM4 = new THREE.Matrix4(), CASE_ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  const casePools = [[casingM, 0.05], [shellM, 0.09]].map(([mat, len]) => {
    const im = new THREE.InstancedMesh(partGeo, mat, CASE_N); im.frustumCulled = false; im.count = 0; // instances move: no stale bounding sphere
    const f = (n = 1) => new Float32Array(CASE_N * n);
    return { im, len, x: f(), y: f(), z: f(), vx: f(), vy: f(), vz: f(), rx: f(), ry: f(), life: f(), next: 0, alive: 0 };
  });
  function casePlace(P, i) { caseQ.setFromEuler(caseE.set(P.rx[i], P.ry[i], 0)); P.im.setMatrixAt(i, caseM4.compose(caseP.set(P.x[i], P.y[i], P.z[i]), caseQ, caseS.set(0.03, 0.03, P.len))); }
  function casing(at, a, shell) { const side = a - Math.PI / 2, P = casePools[shell ? 1 : 0], i = P.next; P.next = (i + 1) % CASE_N;
    if (P.life[i] <= 0) P.alive++;
    P.x[i] = at.x - Math.sin(a) * 0.25; P.y[i] = at.y > 0.5 ? at.y : 1.1; P.z[i] = at.z - Math.cos(a) * 0.25; P.rx[i] = 0; P.ry[i] = 0; P.life[i] = 40;
    P.vx[i] = Math.sin(side) * (1.5 + Math.random()); P.vy[i] = 1.5 + Math.random(); P.vz[i] = Math.cos(side) * (1.5 + Math.random());
    if (P.im.count <= i) P.im.count = i + 1; casePlace(P, i); P.im.instanceMatrix.needsUpdate = true; if (root && P.im.parent !== root) root.add(P.im); }
  function updateCasings(dt) { // the same flight as a particle: gravity, a spin while in the air, then it lies still where it lands
    for (const P of casePools) { if (!P.alive) continue; let dirty = false;
      for (let i = 0; i < P.im.count; i++) { if (P.life[i] <= 0) continue;
        if ((P.life[i] -= dt) <= 0) { P.im.setMatrixAt(i, CASE_ZERO); P.alive--; dirty = true; continue; }
        if (P.y[i] > 0.03) { P.vy[i] -= 14 * dt; P.x[i] += P.vx[i] * dt; P.y[i] += P.vy[i] * dt; P.z[i] += P.vz[i] * dt; P.rx[i] += dt * 8; P.ry[i] += dt * 6;
          if (P.y[i] <= 0.03) { P.y[i] = 0.03; P.vx[i] *= 0.3; P.vz[i] *= 0.3; } casePlace(P, i); dirty = true; } }
      if (dirty) P.im.instanceMatrix.needsUpdate = true; } }
  function clearCasings() { for (const P of casePools) { P.life.fill(0); P.alive = 0; P.next = 0; P.im.count = 0; } }
  // gibs: heads, limbs and chunks (Neon Vice's gib / headPop / limbGib)
  const gibs = [], gibMats = new Map(); // one material per colour, kept for the session; chunks cast no shadow (perf audit C2: a new material per chunk, never disposed, each with its own shadow draw)
  const gibMat = (color) => { const k = String(color); let m = gibMats.get(k); if (!m) gibMats.set(k, m = new THREE.MeshLambertMaterial({ color })); return m; };
  function gib(x, y, z, vx, vy, vz, s, color) { const m = new THREE.Mesh(partGeo, gibMat(color)); m.scale.set(s[0], s[1], s[2]); m.position.set(x, y, z); m.castShadow = false; root.add(m); gibs.push({ m, vx, vy, vz, wx: rnd(-12, 12), wy: rnd(-12, 12) }); if (gibs.length > 220) root.remove(gibs.shift().m); }
  function headPop(e, dir) {
    const u = e.userData, f = u.foe; if (f.headless) return; f.headless = true; u.head.visible = false; R.heads++;
    const x = e.position.x, z = e.position.z;
    gib(x, 1.6, z, dir[0] * rnd(3, 5), rnd(3, 5), dir[1] * rnd(3, 5), [0.26, 0.26, 0.26], f.skin);
    for (let i = 0; i < 7; i++) gib(x, 1.55, z, dir[0] * rnd(1, 5) + rnd(-2, 2), rnd(2, 6), dir[1] * rnd(1, 5) + rnd(-2, 2), [rnd(0.06, 0.12), rnd(0.05, 0.1), rnd(0.06, 0.12)], i % 2 ? 0xbf2633 : 0x8c0a10);
    bloodBurst(e.position, dir, 30, 4, 1.5); f.fountain = 1.4; popup(e.position, 'HEADSHOT!', '#ff3a4a');
  }
  function limbOff(e, dir) {
    const u = e.userData, f = u.foe; const arm = u.arms[1]; if (!arm.visible) return; arm.visible = false;
    gib(e.position.x, 1.2, e.position.z, dir[0] * rnd(3, 6), rnd(3, 6), dir[1] * rnd(3, 6), [0.12, 0.55, 0.12], f.shirt); bloodBurst(e.position, dir, 14, 3, 1.2);
  }
  // decals: floor blood, smears, wall splats, bullet holes, scorch; pools grow under bodies
  const decalGeo = new THREE.PlaneGeometry(1, 1);
  const bloodTex = canvasTex(64, 64, (g) => { g.fillStyle = '#8a0a12'; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(32 + (Math.random() - 0.5) * 30, 32 + (Math.random() - 0.5) * 30, 5 + Math.random() * 10, 0, 7); g.fill(); } });
  const poolTex = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 4, 32, 32, 31); gr.addColorStop(0, 'rgba(110,6,14,.95)'); gr.addColorStop(0.8, 'rgba(120,8,16,.9)'); gr.addColorStop(1, 'rgba(120,8,16,0)'); g.fillStyle = gr; g.beginPath(); g.arc(32, 32, 31, 0, 7); g.fill(); });
  const smearTex = canvasTex(64, 32, (g) => { const gr = g.createLinearGradient(0, 0, 64, 0); gr.addColorStop(0, 'rgba(138,10,18,0)'); gr.addColorStop(0.3, 'rgba(138,10,18,.9)'); gr.addColorStop(1, 'rgba(138,10,18,.6)'); g.fillStyle = gr; g.fillRect(0, 8, 64, 16); });
  const holeTex = canvasTex(32, 32, (g) => { g.fillStyle = 'rgba(20,16,16,.9)'; g.beginPath(); g.arc(16, 16, 5, 0, 7); g.fill(); g.fillStyle = 'rgba(20,16,16,.35)'; g.beginPath(); g.arc(16, 16, 10, 0, 7); g.fill(); });
  const scorchTex = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, 'rgba(10,8,8,.95)'); gr.addColorStop(1, 'rgba(10,8,8,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  const DM = (map) => new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false });
  const decalM = DM(bloodTex), smearM = DM(smearTex), holeM = DM(holeTex), scorchM = DM(scorchTex);
  const decals = [], pools = [], poolM = DM(poolTex);
  // every decal used to be its own mesh: a long fight left up to 320 extra draw calls on the floor. Now each material is one
  // InstancedMesh; a decal is a plain Object3D handle (position/rotation/scale as before) whose matrix lands in its set's slot.
  // Slots stay in the order the decals were made, so newer blood still lies on top of older blood.
  const DECAL_CAP = 330, decalSets = new Map();
  function decalSet(mat) {
    let st = decalSets.get(mat);
    if (!st) { const im = new THREE.InstancedMesh(decalGeo, mat, DECAL_CAP); im.count = 0; im.frustumCulled = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); st = { im, items: [] }; decalSets.set(mat, st); }
    if (st.im.parent !== root) { if (st.im.parent) st.im.parent.remove(st.im); st.items.length = 0; st.im.count = 0; root.add(st.im); }
    return st;
  }
  function addDecal(m, mat) {
    if (decals.length > 320) dropDecal(decals.shift());
    const st = decalSet(mat); m.updateMatrix(); m.userData.set = st; st.items.push(m);
    st.im.setMatrixAt(st.items.length - 1, m.matrix); st.im.count = st.items.length; st.im.instanceMatrix.needsUpdate = true; decals.push(m); return m;
  }
  function dropDecal(m) {
    const st = m.userData.set, i = st ? st.items.indexOf(m) : -1; if (i < 0) return;
    st.items.splice(i, 1); st.im.instanceMatrix.array.copyWithin(i * 16, (i + 1) * 16, (st.items.length + 1) * 16); st.im.count = st.items.length; st.im.instanceMatrix.needsUpdate = true;
  }
  function syncDecal(m) { const st = m.userData.set, i = st ? st.items.indexOf(m) : -1; if (i < 0) return; m.updateMatrix(); st.im.setMatrixAt(i, m.matrix); st.im.instanceMatrix.needsUpdate = true; }
  function clearDecals() { for (const st of decalSets.values()) { st.items.length = 0; st.im.count = 0; if (st.im.parent) st.im.parent.remove(st.im); } decals.length = 0; pools.length = 0; }
  function floorDecal(x, z, s, rot, mat = decalM) { const m = new THREE.Object3D(); m.scale.set(s, s, 1); m.rotation.set(-Math.PI / 2, 0, rot); m.position.set(x, 0.03 + (decals.length % 60) * 0.0004, z); return addDecal(m, mat); }
  function wallDecal(x, y, z, nx, nz, s, mat = decalM) { const m = new THREE.Object3D(); m.scale.setScalar(s); m.position.set(x + nx * 0.02, y, z + nz * 0.02); m.lookAt(m.position.x + nx, y, m.position.z + nz); addDecal(m, mat); }
  function addPool(e, big) { const m = floorDecal(e.position.x, e.position.z, 0.2, Math.random() * 6, poolM); pools.push({ m, e, s: 0.2, max: big ? rnd(1.6, 2.0) : rnd(1.0, 1.4) }); }
  const flashL = new THREE.PointLight(0xffd080, 0, 9, 1.5); let flashT = 0; // added to each level's root in buildLevel
  const flashSp = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0xffe0a0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); flashSp.scale.setScalar(0.7); flashSp.visible = false;
  function muzzle(at, k = 4, real) { flashL.position.set(at.x, real ? at.y : 1.3, at.z); flashL.intensity = k; flashSp.position.set(at.x, 1.25, at.z); flashSp.visible = !real; flashT = 0.06; } // real: a gun's own flash mesh is showing, add the light only

  // ================================================================== BREAKABLES: glass and barrels
  function breakGlass(key) {
    const q = glass.get(key); if (!q) return false;
    glass.delete(key); G[q.z][q.x] = '.'; q.s.off = true; q.pane.visible = false;
    const cx = OX + q.x + 0.5, cz = Z0 + q.z + 0.5;
    for (let n = 0; n < 22; n++) particle(shardM, cx + rnd(-0.45, 0.45), rnd(0.6, 2.2), cz + rnd(-0.45, 0.45), rnd(-2.5, 2.5), rnd(0, 2), rnd(-2.5, 2.5), rnd(0.04, 0.09), 1.2, 'shard');
    for (let n = 0; n < 6; n++) floorDecal(cx + rnd(-0.9, 0.9), cz + rnd(-0.9, 0.9), 0.12, Math.random() * 6, shardDecalM);
    sfx('glass'); alertNoise(new THREE.Vector3(cx, 0, cz), 6); R.glass++; return true;
  }
  const shardDecalM = new THREE.MeshBasicMaterial({ color: 0xd8f4ff, transparent: true, opacity: 0.55, depthWrite: false });
  // a level prop bursting (decorate's onShot calls spill): knocks down (or kills) everyone near it, Eddy included
  const eyes = () => EASY.vision * ((LV && LV.see) || 1); // def.see: guards on open ground see further (De Zoute Kakker's sand)
  let levelShot = null, levelLit = null, sightCap = Infinity, envShot = false; // sightCap: a level can cut how far guards see (Dadelplein's sandstorm)
  const spillMs = {};
  function spill(at, r, { text = 'SPLASH!', color = 0xf3ecdc, kill = false, scorch = false, quiet = false, sweep = quiet, death = 'Caught in the blast.' } = {}) { // sweep: the level's own machinery (crane, waves), not Eddy: a guard it floors doesn't get up hunting him
    const m = spillMs[color] || (spillMs[color] = new THREE.MeshBasicMaterial({ color }));
    if (quiet) { /* a sweep (crane, waves): just the knockdown below */ } else {
    sfx(kill ? 'boom' : 'splat'); shake(kill ? 0.8 : 0.5); FX.flash = 0.25; FX.flashC = kill ? '255,140,40' : '255,250,235';
    for (let i = 0; i < 36; i++) { const a = rnd(0, 6.28), v = rnd(1.5, 5.5); particle(m, at.x, 0.8, at.z, Math.cos(a) * v, rnd(1, 4), Math.sin(a) * v, rnd(0.06, 0.14), rnd(0.4, 0.8), 'spark'); }
    if (scorch) floorDecal(at.x, at.z, r * 1.2, Math.random() * 6, scorchM);
    alertNoise(at, 12); if (text) popup(at, text, '#' + color.toString(16).padStart(6, '0'), true);
    }
    for (const e of enemies) { const f = e.userData.foe; if (!f.alive) continue; const d = Math.hypot(e.position.x - at.x, e.position.z - at.z); if (d < r) { const dir = [(e.position.x - at.x) / (d || 1), (e.position.z - at.z) / (d || 1)]; if (kill) killEnemy(e, 'boom', dir); else knockdown(e, dir, sweep || envShot); } }
    const pd = Math.hypot(player.position.x - at.x, player.position.z - at.z); if (!P.dead && pd < r * 0.8) { const dir = [(player.position.x - at.x) / (pd || 1), (player.position.z - at.z) / (pd || 1)]; if (kill) { P.invT = 0; P.boomBy = death; hurtPlayer(dir, 'boom'); } else { P.vx += dir[0] * 7; P.vz += dir[1] * 7; } }
    for (const [k2, b2] of barrels) if (kill && Math.hypot(OX + b2.x + 0.5 - at.x, Z0 + b2.z + 0.5 - at.z) < r) setTimeout(() => explode(k2), 140);
    for (const [k2, q] of glass) if (Math.hypot(OX + q.x + 0.5 - at.x, Z0 + q.z + 0.5 - at.z) < r + 0.6) breakGlass(k2);
  }
  function smokeAt(cx, cz, r, secs) { // block sight over a disc of cells for a while (the level draws the cloud itself)
    for (let z = Math.floor(cz - r); z <= Math.ceil(cz + r); z++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) if (Math.hypot(x + 0.5 - cx, z + 0.5 - cz) <= r) smoke.set(x + ',' + z, Math.max(smoke.get(x + ',' + z) || 0, R.time + secs)); // (a short cloud never cuts a longer one)
  }
  function explode(key, by) {
    const b = barrels.get(key); if (!b) return; barrels.delete(key); G[b.z][b.x] = '.'; b.s.off = true; root.remove(b.g);
    blast(new THREE.Vector3(OX + b.x + 0.5, 0, Z0 + b.z + 0.5), 2.4);
  }
  function blast(at, RR, death = 'Too close to a red barrel.') { // a red barrel or an HE grenade; death: the line under R.I.P. (a copper tank said "red barrel": playtest 2026-12-09, section 4)
    sfx('boom'); shake(0.8); FX.flash = 0.4; FX.flashC = '255,140,40'; muzzle(at, 9); flashT = 0.25; FX.freeze = 0.08;
    for (let i = 0; i < 40; i++) { const a = rnd(0, 6.28), v = rnd(1.5, 6); particle(fireM[i % 3], at.x, 0.5, at.z, Math.cos(a) * v, rnd(1, 5), Math.sin(a) * v, rnd(0.08, 0.18), rnd(0.4, 0.9), 'fire'); }
    floorDecal(at.x, at.z, 3.2, Math.random() * 6, scorchM); alertNoise(at, 14); popup(at, 'BOOM!', '#ffa020', true);
    for (const e of enemies) { const f = e.userData.foe; if (!f.alive) continue; const d = e.position.distanceTo(at); if (d < RR) { const dir = [(e.position.x - at.x) / (d || 1), (e.position.z - at.z) / (d || 1)]; killEnemy(e, 'boom', dir); if (Math.random() < 0.6) limbOff(e, dir); } else if (d < RR + 1.2) knockdown(e, [(e.position.x - at.x) / d, (e.position.z - at.z) / d], envShot); }
    const pd = player.position.distanceTo(at); if (pd < RR * 0.9) { const dir = [(player.position.x - at.x) / (pd || 1), (player.position.z - at.z) / (pd || 1)]; if (!(P.boomT && R.time - P.boomT < 0.6 && R.time >= P.boomT)) P.invT = 0; /* its neighbour going up a blink later is the same bang */ P.boomBy = death; hurtPlayer(dir, 'boom'); }
    for (const [k2, b2] of barrels) if (Math.hypot(OX + b2.x + 0.5 - at.x, Z0 + b2.z + 0.5 - at.z) < RR) setTimeout(() => explode(k2), 140); // chain reaction
    for (const [k2, q] of glass) if (Math.hypot(OX + q.x + 0.5 - at.x, Z0 + q.z + 0.5 - at.z) < RR + 0.6) breakGlass(k2);
  }

  // ================================================================== ENEMIES (the Lampas)
  const LAMPAS_LOOKS = [
    { front: '#e8641as', shirt: 0xe8641a, pants: 0x2a2a3a }, { front: '#2a1a12', shirt: 0x2a1a12, pants: 0x1a1a22 },
    { front: '#f2efe6', shirt: 0xf2efe6, pants: 0xe8641a }, { front: '#ff7a1a', shirt: 0xff7a1a, pants: 0xf2efe6 },
  ];
  // Enemy types (data-driven): a level's spawn entry may name one as its 7th field (js/levels/*.js). Any level can place them.
  //   zeegaal: STEVEN ZEEGAAL, a 90s action-star parody mini-boss (Jan van Kaas's hired muscle, in the Bitterbalbuurt cellar before
  //   the vault; not in Spekbuurt any more: he turns up later in Act 1). Unarmed and slow, never picks up guns, takes 4 hits,
  //   lazily leans out of the way of bullets, and his grab is a wrist lock that twists the gun out of Eddy's hand.
  const FOE_TYPES = {
    //   rasalgara: RAS AL GARA, chief of the Paravim (De Zandwijk finale, Kasbah al Gara). Indigo robe, saffron sash, grey beard, head wrap; 7 hits.
    //   Phase 1 he holds back with the long rifle; at 3 hits left (phase2.at) he draws the scimitar, charges and every Paravim gets Wraak.
    rasalgara: {
      name: 'RAS AL GARA', title: 'Chief of the Paravim', hp: 7, speed: 1.0, dodge: 0.12, mass: 3.0, score: 9000, phase2: { at: 3, weapon: 'machete', dodge: 0.4 },
      look: { head: { skin: 0xc8946a, hair: '#8a8a84', brow: '#4a4440', hairLine: 50, mouth: 'smile', iris: '#2a1a10', beard: '#9a9a94' }, front: '#2a2e6a', shirt: 0x2a2e6a, pants: 0x2a2e6a, shoes: 0x5a3a1a, belt: 0xe8a33d, wrap: 0xe8a33d, belly: 0.6, scale: 1.1 },
      alert: ['Eddy junior. Je vader stond bij ons in het krijt.', 'Drie zendingen. Rente erbij. Nu.', 'Ik heb een woestijn overgestoken voor dit geld!', 'Wie heeft er zand in mijn thee gedaan?! Jij?!'],
      hurt: ['Mijn sjerp!', 'Zand in mijn ogen, niet in mijn hart.', 'Dat zet ik op je rekening!', 'Au! Met rente!'],
      dodgeSay: ['De woestijn leert je bukken.', 'Te traag, kaaskop.'],
      disarm: ['Dit geweer was van mijn vader.'],
      phase2Say: ['DRIE ZENDINGEN!', 'GENOEG GEPRAAT!'],
      down: ['RAS AL GARA IS DOWN', 'The Paravim are beaten. Take the ledger.'],
    },
    //   pieterbas: JONKHEER PIETER-BAS VAN BRIE, chairman of De Nette Heeren (the finale of Den Kaas, Sociëteit De Witte Boord). Navy blazer, cream
    //   trousers, hair that has never been wet. A duelling revolver; under half he puts it down and picks up his grandfather's hockey stick.
    pieterbas: {
      name: 'JONKHEER PIETER-BAS VAN BRIE', title: 'Chairman of De Nette Heeren', hp: 7, speed: 1.0, dodge: 0.12, mass: 2.4, score: 9000, phase2: { at: 3.5, weapon: 'bat', dodge: 0.35, sub: 'Pieter-Bas picks up his grandfather\'s hockey stick. The gentlemen take off their jackets.' },
      look: { head: { skin: 0xf0c8a8, hair: '#d8c088', brow: '#a89058', hairLine: 48, mouth: 'smile', iris: '#5a7a9a', slick: true }, front: '#16223e', shirt: 0x16223e, pants: 0xf0e8d4, shoes: 0x5a2a1a, belt: 0xc8a040, belly: 0.5, scale: 1.1 },
      alert: ['Ah. De specerijenman. U staat op het kleed.', 'Meneer Spicemaster, u bent geen lid.', 'Wij bestaan sinds 1748. U sinds vanmiddag.', 'Wie heeft deze persoon binnengelaten?'],
      hurt: ['Mijn BLAZER!', 'Dit komt in de notulen.', 'Au. Hoogst onaangenaam!', 'Ik bel mijn neef. Hij is minister.'],
      dodgeSay: ['Tennis. Elke woensdag.', 'Mis, beste man.'],
      disarm: ['Dat laten we bij de garderobe.'],
      phase2Say: ['NU BEN IK ONTSTEMD!', 'GEEN HEER MEER!'],
      down: ['PIETER-BAS VAN BRIE IS DOWN', 'The meeting is closed.'],
    },
    //   gerrit: OOM GERRIT, Freddy Sr.'s old partner who sold him out (the finale, De Gouden Molen). Gold waistcoat, white hair; 6 hits.
    gerrit: {
      name: 'OOM GERRIT', hp: 6, speed: 0.8, dodge: 0.25, mass: 2.6, score: 10000,
      look: { head: { skin: 0xe4b896, hair: '#e8e4d8', brow: '#c8c4b8', hairLine: 40, mouth: 'smile', iris: '#3a3a2a', glasses: true }, front: '#c8a040', shirt: 0xc8a040, pants: 0x3a2a1a, shoes: 0x2a1a12, belt: 0x5a3a20, belly: 1.2, scale: 1.05 },
      alert: ['Eddy junior. Wat ben je groot geworden.', 'Je vader vertrouwde me. Dat was zijn fout.', 'De Gouden Mix was altijd van mij.', 'Ik heb ze allemaal tegen hem opgezet. En nu tegen jou.'],
      hurt: ['Net als je vader: koppig.', 'Au! Respect voor je oom!', 'Dat ga je spijten.', 'Mijn vest!'],
      dodgeSay: ['Oud, maar niet traag.', 'Mis.'],
      disarm: ['Dit geweer was van je vader.'],
      down: ['OOM GERRIT IS DOWN', 'Dad’s old partner. The one who sold him out.'],
    },
    //   abdavis: DE ABDAVIS, boss of the Abdavissies (Act 3 finale, Kardemomdok). Navy greatcoat, captain's cap, grey beard; 5 hits.
    abdavis: {
      name: 'DE ABDAVIS', hp: 5, speed: 0.75, dodge: 0.2, mass: 3.0, score: 7000,
      look: { head: { skin: 0xd8a888, hair: '#7a7a7a', brow: '#4a4a4a', hairLine: 44, mouth: 'smile', iris: '#2a3a4a', goatee: '#8a8a8a' }, front: '#1a2a3a', shirt: 0x1a2a3a, pants: 0x1a1a24, shoes: 0x1a1a1a, belt: 0xc8a040, belly: 1.4, scale: 1.12 },
      alert: ['Eddy junior. Je vader stond precies daar.', 'Welkom aan boord. Je gaat niet meer van boord.', 'Ik heb zijn imperium gekocht voor een appel en een ei.', 'De Gouden Mix? Die krijg je nooit.'],
      hurt: ['Je hebt zijn koppigheid.', 'Mijn jas!', 'Dat was dom, jongen.', 'Bemanning!'],
      dodgeSay: ['Mis, matroos.', 'Te traag.'],
      disarm: ['Niemand neemt mijn geweer.'],
      down: ['DE ABDAVIS IS DOWN', 'The Abdavissies are finished.'],
    },
    //   goeroe: GOEROE GRANOLA, leader of the Noshgey Kariot (Act 2 finale, Speltpolder). White linen, bald, beads; 5 hits.
    goeroe: {
      name: 'GOEROE GRANOLA', hp: 5, speed: 0.8, dodge: 0.3, mass: 2.2, score: 6000,
      look: { head: { skin: 0xe4b896, hair: '#d8d0c0', brow: '#a8a090', hairLine: 20, mouth: 'smile', squint: true, iris: '#3a5a3a', goatee: '#d8d0c0' }, front: '#f3ecdc', shirt: 0xf3ecdc, pants: 0xf3ecdc, shoes: 0x8a6a42, belt: 0xa9c46a, belly: 0.5, scale: 1.05 },
      alert: ['Adem in... en schiet.', 'Jouw aura is zó Lampas.', 'Het universum stuurde je naar mij.', 'Spelt is leven, jongen.'],
      hurt: ['Mijn chakra!', 'Dat was niet mindful.', 'Au. Maar ik vergeef je.', 'Slechte energie!'],
      dodgeSay: ['Ik voelde het aankomen.', 'Flow.'],
      disarm: ['Loslaten, jongen.'],
      down: ['GOEROE GRANOLA IS DOWN', 'The Noshgey Kariot are finished.'],
    },
    //   janvankaas: JAN VAN KAAS, boss of the Lampas (Act 1 finale, Pindasausplein). White suit, gold hair; keeps his shotgun, takes 5 hits.
    janvankaas: {
      name: 'JAN VAN KAAS', hp: 5, speed: 0.85, dodge: 0.15, mass: 2.8, score: 5000,
      look: { head: { skin: 0xf2c8a0, hair: '#d8b040', brow: '#a88030', hairLine: 46, mouth: 'smile', iris: '#3a5a8a', slick: true }, front: '#f3ecdc', shirt: 0xf3ecdc, pants: 0xf3ecdc, shoes: 0x7a2e1a, belt: 0xc8a040, belly: 1.3, scale: 1.08 },
      alert: ['Wie laat die snotneus binnen?!', 'Eddy junior. Net zo dom als zijn vader.', 'Dit is MIJN stad!', 'Verdunnen is een kunst, jongen.'],
      hurt: ['Mijn pak!', 'Au! Weet je wel wie ik ben?!', 'Dat ga je betalen.', 'Bewakers!'],
      dodgeSay: ['Mis!', 'Te langzaam.'],
      disarm: ['Niemand pakt mijn geweer.'],
      down: ['JAN VAN KAAS IS DOWN', 'The Lampas are finished.'],
    },
    //   lowie: LOWIE LOEMPIA, Jan van Kaas's nephew, runs the Lampas tower on Loempialaan (Act 1, the night raid). Leopard shirt,
    //   gold chains, sunglasses at night; keeps tigers. Takes 10 hits and keeps his shotgun.
    lowie: {
      name: 'LOWIE LOEMPIA', hp: 10, speed: 0.8, dodge: 0.2, mass: 2.6, score: 6000,
      look: { head: { skin: 0xeec4a0, hair: '#1a1410', brow: '#14100c', hairLine: 60, mouth: 'smile', iris: '#2a1a10', glasses: true, tint: 'rgba(20,20,20,.8)', slick: true, goatee: '#1a1410' }, front: '#d8a040', shirt: 0xd8a040, pants: 0x1a1a1a, shoes: 0xf2efe6, belt: 0xe8c040, belly: 1.2, scale: 1.1 },
      alert: ['Wie heeft het licht uitgedaan?! JIJ?!', 'Eddy junior. In MIJN toren.', 'Tijgers! Etenstijd!', 'Ome Jan gaat dit horen!'],
      hurt: ['Mijn overhemd! Dat is zijde!', 'Au! Mijn kettingen!', 'Dat ga je betalen, kaaskop!', 'Beveiliging!'],
      dodgeSay: ['Mis, schatje.', 'Te traag voor de Loempia.'],
      disarm: ['Niemand pakt mijn geweer.'],
      down: ['LOWIE LOEMPIA IS DOWN', 'The tower is dark, and yours.'],
    },
    zeegaal: {
      name: 'STEVEN ZEEGAAL', ps2: 'zeegaal', hp: 4, speed: 0.62, dodge: 0.4, grab: true, noWeapons: true, mass: 2.4, score: 2500,
      look: { head: { skin: 0xe9c2a2, hair: '#0d0b0a', brow: '#14100c', browW: 5, hairLine: 70, sideLine: 112, backLine: 150, mouth: 'smile', squint: true, glasses: true, tint: 'rgba(70,40,30,.62)', goatee: '#17120e', iris: '#2a1c14', slick: true, ponytail: true },
        front: '#1d1a24', shirt: 0x1d1a24, pants: 0x121016, shoes: 0x050505, skirt: 0x1d1a24, belt: 0xc8a040, mandarin: 0xd8b04a, belly: 0.6, scale: 1.1 },
      alert: ['Ik vecht niet. Ik maak het af.', 'Jan van Kaas betaalt mij per minuut.', 'Dit wordt... onaangenaam.', 'Rustig. Ik ben getraind.'],
      hurt: ['Interessant.', 'Dat... was een vergissing.', 'Ik voelde niets.', 'Mijn chi is ongedeerd.'],
      dodgeSay: ['Te traag.', 'Hmm.', 'Ik zag het aankomen.'],
      disarm: ['Je pistool... is van mij.', 'Pols. Draaien. Klaar.', 'Dat hoort hier niet.'],
      down: ['STEVEN ZEEGAAL IS DOWN', 'Direct-to-video. Again.'],
    },
    // the challengers in their own halls (js/levels/kroonhallen.js); a look with ps2 is the one from js/kroonwie.js
    kemal: {
      name: 'KRUIDENKONING KEMAL', ps2: WIE.kemal.looks[0], hp: 6, speed: 0.8, dodge: 0.12, mass: 3.0, score: 7000, look: { head: { skin: 0xd8a880, hair: '#1a1210' }, scale: 1.08 },
      alert: ['Wie laat er een klant binnen zonder kar?!', 'Eddy junior! In MIJN Cash & Carry!', 'Er is er maar één, jongen. En die zit hier.', 'Heb je een klantenpas? Nee? Dan niet!'],
      hurt: ['Mijn trainingspak!', 'Au! Ik ben de koning!', 'Dat komt op je bon!', 'Mijn goeie arm!'], dodgeSay: ['Mis, jongen.', 'Zaandamse benen.'], disarm: ['Die was in de aanbieding!'], down: ['KRUIDENKONING KEMAL IS DOWN', 'The throne was a garden chair.'],
    },
    noot: {
      name: 'NOOT NOOTMUSKAAT', ps2: WIE.noot.looks[0], hp: 5, speed: 0.95, dodge: 0.25, mass: 2.4, score: 4500, look: { head: { skin: 0xe8b898, hair: '#6a3a1a' }, scale: 1.04 },
      alert: ['Mijn kant! MIJN KANT!', 'Heeft Muskaat jou gestuurd?', 'Je staat op mijn helft, vriend.', 'Eindelijk iemand die ik wel mag slaan.'],
      hurt: ['Zeg tegen Muskaat dat het geen pijn deed!', 'Au! Doe mijn broer ook even!', 'Dit is zijn schuld!'], dodgeSay: ['Rotterdams tempo.', 'Mis!'], disarm: ['Die was van ons vader. Van MIJ dus!'], down: ['NOOT IS DOWN', 'Muskaat felt nothing. He says.'],
    },
    muskaat: {
      name: 'MUSKAAT NOOTMUSKAAT', ps2: WIE.noot.looks[1], hp: 5, speed: 0.95, dodge: 0.25, mass: 2.4, score: 4500, look: { head: { skin: 0xe8b898, hair: '#6a3a1a' }, scale: 1.04 },
      alert: ['Van de tape af! VAN DE TAPE AF!', 'Heeft Noot jou binnengelaten?', 'Verkeerde kant, vriend. Echt heel verkeerd.', 'Ik ben de knappe. Onthoud dat.'],
      hurt: ['Niet in het gezicht! Dat is van ons allebei!', 'Au! Dit had Noot moeten zijn!', 'Ik ben de jongste!'], dodgeSay: ['Te laat!', 'Zo ontwijk ik mijn broer ook.'], disarm: ['Hé! Geleend is geleend!'], down: ['MUSKAAT IS DOWN', 'Noot is already measuring his office.'],
    },
    zeegaalfin: { // the same Steven as in the Bitterbalbuurt cellar, on his own set and with more to lose
      name: 'STEVEN ZEEGAAL', ps2: 'zeegaal', hp: 5, speed: 0.74, dodge: 0.45, grab: true, noWeapons: true, mass: 2.6, score: 6500, look: { head: { skin: 0xe9c2a2, hair: '#0d0b0a' }, scale: 1.12 },
      alert: ['Dit is mijn set. Mijn licht. Mijn einde.', 'In het script... win ik.', 'Je komt... zonder afspraak. In een tempel.', 'Actie.'],
      hurt: ['Cut.', 'Dat gaat eruit in de montage.', 'Ik voelde niets. Weer niet.', 'Mijn staart...'], dodgeSay: ['Take twee.', 'Hmm.', 'Dat stond in het script.'], disarm: ['Rekwisiet. Van mij nu.', 'Pols. Draaien. Klaar.'], down: ['STEVEN ZEEGAAL IS DOWN', 'He says it was a stunt double.'],
    },
    // the Blokaas break-in (2026-11-28): Hans and Conny run the hall day and night. Unarmed; being seen is the danger, not a fight
    hans: {
      name: 'HANS BLOKAAS', hp: 1, harmless: true, speed: 0.8, dodge: 0, mass: 1.3, score: 0,
      look: { head: { skin: 0xe8b090, hair: '#8c7a5e', brow: '#6a5a44', hairLine: 84, mouth: 'smile', iris: '#4a6a7a' }, front: '#6a6a5e', shirt: 0x6a6a5e, pants: 0x3a3c44, shoes: 0x3a2a1a },
      alert: ['Inbreker. Om 02:14. Ik noteer het.', 'U bent hier niet geautoriseerd.', 'Dit staat niet in het rooster.', 'Conny. Er is iemand in de hal.'],
      hurt: ['Au. Dat was niet nodig.', 'Ik ga dit melden.'],
      down: ['HANS IS DOWN', 'He will remember the exact time.'],
    },
    // the Rijkskruidmuseum (js/levels/kruidmuseum.js): De Nachtwacht himself. old: he is 71, nobody hits him. Knock him over and the bell goes
    nachtwacht: {
      name: 'DE NACHTWACHT', hp: 1, harmless: true, old: true, speed: 0.8, dodge: 0, mass: 1.2, score: 0,
      look: { head: { skin: 0xe8bc9c, hair: '#e8e6e0', brow: '#c8c4bc', hairLine: 60, mouth: 'smile', iris: '#4a6a7a', glasses: true, beard: '#dcd8d0' }, front: '#2c3654', shirt: 0x2c3654, pants: 0x23283a, shoes: 0x1a1a1a, belt: 0xc8a040, belly: 0.7, scale: 0.98 },
      alert: ['Wij zijn gesloten, meneer.', 'Halt! Of... halt!', 'Niet rennen in het museum!', 'Wie bent u? Hé! U lijkt op iemand...'],
      hurt: ['Ik ben eenenzeventig!'], down: ['', ''],
    },
    conny: {
      name: 'CONNY BLOKAAS', hp: 1, harmless: true, speed: 0.85, dodge: 0, mass: 1.2, score: 0,
      look: { head: { skin: 0xf0c0a4, hair: '#8a5a30', brow: '#6a4422', hairLine: 96, mouth: 'smile', iris: '#5a7a6a', long: true }, front: '#f0c4cc', shirt: 0xf0c4cc, pants: 0x2a2a34, shoes: 0x2a2a2a, skirt: 0x2a2a34 },
      alert: ['HANS! Inbrekers! Waarom overkomt ons dit altijd?!', 'Weet je wel hoe hard wij werken?!', 'Na alles wat wij hebben meegemaakt!', 'Ik bel de politie! En mijn zus!'],
      hurt: ['Mijn rug! Mijn knie!', 'Zie je nou! Slachtoffer!'],
      down: ['CONNY IS DOWN', 'She will tell everyone. Everyone.'],
    },
  };
  const enemies = [], SQUINT = 1.5;
  // sight lines (Neon Vice, Easy): a red laser while a gunman aims at you, and yellow vision cones on the floor, cut off by walls.
  // Heists keep their own rule: cones only with Kevin's floor plan (HEIST.cased), no lasers.
  const SHOW_LASERS = false, SHOW_CONES = true; // red aim lasers off again on Tristan's word (2026-11-27); the cones stay for sneaking
  // the tell (gameplay audit R1): a white glint on a gunman's muzzle for the last TELL seconds before each shot, so a shot can be
  // dodged or covered; the first shot of a fight also clicks. Heists too: it is about reading the fight, not intel.
  const SHOW_TELL = true, TELL = 0.3;
  // Subtler sight (Tristan 2026-12-24: "the giant yellow marker, make it more subtle, like GTA 6"): the floor fan is a soft
  // pale wash that fades out towards the end of a guard's sight (normal blending, no additive glow), and the loud part moved
  // to a small chevron over the head, GTA style, that only shows when it matters: pale when Eddy is at the edge of his view,
  // amber while he searches, red for a moment once he has seen Eddy. Idle guards with Eddy far away show no mark at all.
  const CONE_N = 13, CONE_COL = { idle: 0xfff1d0, patrol: 0xfff1d0, search: 0xffa040, distract: 0x9ce8a8 };
  const CONE_A = 0.13; // the fan's opacity at the guard's feet; it fades to nothing at the far end
  const visConeM = () => new THREE.MeshBasicMaterial({ color: CONE_COL.idle, transparent: true, opacity: CONE_A, depthWrite: false, side: THREE.DoubleSide, vertexColors: true });
  function fanFade(g, n) { // per-vertex alpha: 1 at the guard (each triangle's first corner), 0 at the rim
    const c = new Float32Array(n * 12); for (let i = 0; i < n; i++) c.set([1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 0], i * 12);
    g.setAttribute('color', new THREE.BufferAttribute(c, 4)); return g; }
  function fanGeo(r, half, n) { // a static floor fan (the heist floor plan's cones), same soft look as the raid cones
    const a = new Float32Array(n * 9); for (let i = 0; i < n; i++) { const a1 = -half + 2 * half * i / n, a2 = -half + 2 * half * (i + 1) / n; a.set([0, 0, 0, Math.sin(a1) * r, 0, Math.cos(a1) * r, Math.sin(a2) * r, 0, Math.cos(a2) * r], i * 9); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); return fanFade(g, n); }
  // the head mark: one small chevron texture, tinted per state; each guard gets his own sprite material so it can fade
  const MARK_COL = { edge: 0xfff4dc, search: 0xffa83a, chase: 0xff4a3a };
  const markTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    g.lineJoin = g.lineCap = 'round'; const chev = () => { g.beginPath(); g.moveTo(14, 22); g.lineTo(32, 42); g.lineTo(50, 22); g.stroke(); };
    g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = 15; chev(); g.strokeStyle = '#fff'; g.lineWidth = 9; chev();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  function updateMarks(dt) {
    const quiet = !M.active || P.dead || R.results, pp = player.position, scan = (coneFrame & 3) === 0;
    for (const e of enemies) { const f = e.userData.foe;
      if (!f.alive || f.down > 0 || !e.visible || quiet) { if (f.mark) f.mark.visible = false; continue; }
      if (f.state === 'chase') { if (f.markWas !== 'chase') f.markT = 2.2; } // a red tick for a moment after he spots Eddy, then the fight speaks for itself
      f.markWas = f.state;
      let want = null;
      if (f.state === 'chase') { if ((f.markT = (f.markT || 0) - dt) > 0) want = 'chase'; }
      else if (f.state === 'search') want = 'search';
      else if (!HEIST && !NIGHT() && !(f.argue && f.state === 'idle')) { // at the edge of his view: in range and in sight, just outside (or just inside) the cone
        if (scan) { const dx = pp.x - e.position.x, dz = pp.z - e.position.z, d = Math.hypot(dx, dz), cn = EASY.cone + (f.wary ? 0.35 : 0);
          f.edge = d < Math.min(eyes() + 1.5, sightCap) && Math.abs(angDiff(e.rotation.y, Math.atan2(dx, dz))) < cn + 0.45 && los(e.position, pp); }
        if (f.edge) want = 'edge'; }
      else f.edge = false;
      if (want && !f.mark) { f.mark = new THREE.Sprite(new THREE.SpriteMaterial({ map: markTex, transparent: true, depthWrite: false, depthTest: false, opacity: 0 })); f.mark.scale.set(0.34, 0.34, 1); f.mark.position.y = 2.2; f.mark.renderOrder = 6; e.add(f.mark); f.markA = 0; }
      if (!f.mark) continue;
      if (want) f.mark.material.color.setHex(MARK_COL[want]);
      const to = want ? (want === 'edge' ? 0.7 : 0.95) : 0; f.markA += (to - f.markA) * Math.min(1, dt * 8);
      f.mark.material.opacity = f.markA; f.mark.visible = f.markA > 0.02;
      if (want === 'search') f.mark.position.y = 2.2 + Math.sin(R.time * 5) * 0.03; else f.mark.position.y = 2.2;
    }
  }
  function rayLen(x, z, sa, ca, max) { // how far a guard sees along a ray: walls, racks and closed doors stop it (glass and low furniture don't)
    // closed doors first, once per ray (was a test against every door at every 0.25 m step: 13% of a phone raid frame)
    const bx = x + sa * max, bz = z + ca * max; let lim = max;
    for (const dr of doors) { if (Math.abs(dr.th) > 0.5) continue; const e = doorEnd(dr), cx = dr.hx, cz = dr.hz, dx = e[0], dz = e[1];
      const dd = (bx - x) * (dz - cz) - (bz - z) * (dx - cx); if (Math.abs(dd) < 1e-9) continue;
      const u = ((cx - x) * (dz - cz) - (cz - z) * (dx - cx)) / dd, v = ((cx - x) * (bz - z) - (cz - z) * (bx - x)) / dd;
      if (u >= 0 && u <= 1 && v >= 0 && v <= 1) { const at = u * max; if (at < lim) lim = at; } }
    let d = 0.3; while (d < max) { if (d >= lim) return d; const nx = x + sa * d, nz = z + ca * d; if (SIGHT.has(cellAt(nx, nz)) || (smoke.size && smoke.has(Math.floor(nx - OX) + ',' + Math.floor(nz - Z0)))) return d; d += 0.25; } return max;
  }
  let coneFrame = 0;
  function updateCones() {
    const on = SHOW_CONES && M.active && !HEIST && !NIGHT() && !P.dead && !R.results; // a night raid shows only the torch beams
    coneFrame++; let ei = 0;
    for (const e of enemies) { ei++;
      const f = e.userData.foe;
      const show = on && e.visible && f.alive && f.down <= 0 && f.state !== 'chase' && !(f.argue && f.state === 'idle') /* bickering Paravim see nothing */ && e.position.distanceTo(player.position) < 26;
      if (!f.cone) { if (!show) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(CONE_N * 9), 3)); fanFade(g, CONE_N); f.cone = new THREE.Mesh(g, visConeM()); f.cone.frustumCulled = false; f.cone.renderOrder = 2; root.add(f.cone); }
      const was = f.cone.visible; f.cone.visible = show; if (!show) continue;
      { const ck = f.coneK || (f.coneK = [1e9, 0, 0, '']); // a guard standing still keeps his cone: re-cast only when he moves or turns, or every 8th frame (doors swing)
        if (was && Math.abs(ck[0] - e.position.x) < 0.02 && Math.abs(ck[1] - e.position.z) < 0.02 && Math.abs(ck[2] - e.rotation.y) < 0.01 && ck[3] === f.state + f.wary && (coneFrame + ei) % 8) continue;
        ck[0] = e.position.x; ck[1] = e.position.z; ck[2] = e.rotation.y; ck[3] = f.state + f.wary; }
      const x = e.position.x, z = e.position.z, a0 = e.rotation.y, cn = EASY.cone + (f.wary ? 0.35 : 0), arr = f.cone.geometry.attributes.position.array, y = 0.04;
      let px = 0, pz = 0;
      for (let i = 0; i <= CONE_N; i++) {
        const a = a0 - cn + 2 * cn * i / CONE_N, sa = Math.sin(a), ca = Math.cos(a), L = rayLen(x, z, sa, ca, Math.min(eyes(), sightCap)), qx = x + sa * L, qz = z + ca * L;
        if (i) { const k = (i - 1) * 9; arr.set([x, y, z, px, y, pz, qx, y, qz], k); }
        px = qx; pz = qz;
      }
      f.cone.geometry.attributes.position.needsUpdate = true;
      f.cone.material.color.setHex(CONE_COL[f.state] || CONE_COL.idle);
    }
  }
  const glintM = new THREE.SpriteMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.18, 'rgba(255,245,210,0.9)'); r.addColorStop(1, 'rgba(255,220,150,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); g.fillStyle = 'rgba(255,255,255,0.95)'; g.beginPath(); for (const [x, y] of [[32, 0], [35, 29], [64, 32], [35, 35], [32, 64], [29, 35], [0, 32], [29, 29]]) g.lineTo(x, y); g.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }); // the tell's star, shared by every gunman
  const laserM = new THREE.MeshBasicMaterial({ color: 0xff1030, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
  const shieldM = lam({ color: 0xd8883a, emissive: 0x4a2008 }), shieldRimM = lam({ color: 0xe8a33d }), shieldDentC = new THREE.Color(0x8a1a10);
  // spawn entry: [cell x, cell z, weapon, facing, room, boss, extra]; extra is an enemy type name (FOE_TYPES) or { type, cap, shield, argue }
  function spawnEnemies(def) { def.spawns.forEach(([x, z, w, rot, room, boss, opt], i) => {
    if (typeof opt === 'string') opt = { type: opt };
    const type = opt && opt.type, FT = type && FOE_TYPES[type];
    const looks = def.foeLooks || LAMPAS_LOOKS, look = looks[i % looks.length], bl = def.bossLook || {}; // a level can dress its enemies (def.foeLooks: the Noshgey Kariot, the Abdavissies)
    const skins = def.foeSkins || [0xf0c8a8, 0xe0a882, 0xf4d2bc, 0xd8a080], skin = boss ? (bl.skin ?? 0xf0c8a8) : skins[i % skins.length];
    const head = boss
      ? { skin, hair: '#d8c080', brow: '#a89060', hairLine: 80, sideLine: 116, backLine: 150, mouth: 'smile', glasses: true, iris: '#3a5a7a', ...(bl.head || {}) }
      : { skin, hair: ['#2a2a2a', '#d8c080', '#7a5a30', '#1a1a1a'][i % 4], brow: '#3a2a1a', hairLine: i % 3 === 0 ? 40 : 96, sideLine: 120, backLine: 150, mouth: 'smile', iris: '#3a3a3a', ...(def.foeHead ? def.foeHead(i) : {}) };
    const shirt = boss ? (bl.shirt ?? 0xf2efe6) : look.shirt;
    const p = FT ? makePerson({ ...FT.look, skin: FT.look.head.skin, ps2: FT.ps2 && lookOf(FT.ps2) }) : makePerson({ head, ballcap: opt && 'cap' in opt ? opt.cap : boss && bl.cap !== undefined ? bl.cap : i % 5 === 2 ? (def.foeCap ?? 0xff7a1a) : undefined, front: boss ? (bl.front ?? '#f2efe6') : look.front, shirt, pants: boss ? (bl.pants ?? 0xf2efe6) : look.pants, shoes: 0x111111, wrap: boss ? bl.wrap : look.wrap, belt: boss ? bl.belt : look.belt, belly: boss ? (bl.belly ?? 1.2) : (i % 3) * 0.4, skin, chain: boss || i % 4 === 1, scale: boss ? 1.08 : 1, lampas: !boss, suit: !!boss });
    scene.remove(p); root.add(p);
    const hand = new THREE.Group(); hand.position.set(0, -0.68, 0.05); p.userData.arms[0].add(hand);
    const laser = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, 1), laserM.clone()); laser.visible = false; laser.userData.kit = true; root.add(laser);
    const glint = new THREE.Sprite(glintM); glint.visible = false; glint.renderOrder = 5; glint.userData.kit = true; root.add(glint); // kit: a gunman's own, never merged or moved to the backdrop
    p.userData.foe = { id: i, spawn: [x, z, rot, w], room, boss: !!boss, type: type || null, wave: !!(opt && opt.wave), hand, laser, glint, skin, shirt, pers: ['rush', 'careful', 'normal'][i % 3], mass: FT ? FT.mass : boss ? 2.6 : 1 + (i % 3) * 0.15 };
    p.userData.bubble = bubble(); p.add(p.userData.bubble); p.userData.bubble.position.set(0, 2.5, 0); Object.assign(p.userData.bubble.userData, { crowd: true, boss: !!boss }); /* foes share three balloon slots, the boss first (js/balloons.js, playtest 2026-12-10 U2) */
    // Paravim extras: { shield: true } carries a copper tray that stops bullets from the front; { argue: 'a' } pairs up two who bicker (and see nothing)
    if (opt && opt.shield) { const sh = new THREE.Group(); const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.05, 22), shieldM.clone()); sh.userData.tray = tray; /* his own copy: it reddens as it takes hits (R10) */ tray.rotation.x = Math.PI / 2; sh.add(tray);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.03, 6, 22), shieldRimM); sh.add(rim); tray.userData.kit = rim.userData.kit = true; /* kit: the frame-rate merge would freeze the tray where he stood (R10) */ sh.position.set(0.05, 1.18, 0.44); sh.rotation.x = -0.75; sh.scale.setScalar(1.15); p.add(sh); /* tipped back and a bit bigger: from the top-down camera a disc, not an edge (R10) */ p.userData.foe.shieldM = sh; p.userData.foe.shieldK = true; }
    if (opt && opt.argue) p.userData.foe.argueK = opt.argue;
    if (opt && opt.paraSkip) p.userData.foe.paraSkip = true; // De Gouden Molen: with the Paravim settled, Ras's men keep these away
    if (opt && opt.route) p.userData.foe.route = opt.route.map(([rx, rz, wait, fa]) => ({ x: OX + rx, z: Z0 + rz, wait: wait || 0, face: fa })); // a patrol round ({ route: [[x, z, wait, face], ...] }), torch sweeping the room
    if (type && def.routes && def.routes[type]) p.userData.foe.route = def.routes[type].map(([rx, rz, wait, fa, lines]) => ({ x: OX + rx, z: Z0 + rz, wait: wait || 0, face: fa, say: lines })); // a round to walk while idle (js/levels/blokaashal.js)
    if (opt && opt.reserve) p.userData.foe.reserve = true; // held off-map until the level calls reinforce() (Couscouskade's boats)
    p.position.set(OX + x, 0, Z0 + z); p.rotation.y = rot;
    enemies.push(p);
  }); }
  function setFoeWeapon(e, id) { const f = e.userData.foe; f.weapon = id; f.hand.clear(); if (!holdGun(e, id, !f.boss, 0) && id) f.hand.add(weaponMesh(id)); }
  const ALERT_LINES = ['Hé! Wie ben jij?!', 'Het is die Eddy!', 'PAK HEM!', 'Lampas forever!', 'Dit is ons gebied!', 'Eddy Junior?! Grijp hem!'];
  const alive = () => enemies.filter((e) => e.userData.foe.alive);
  // objectives (a level's decorate() returns tasks: [{ pos, obj, label, act(), reset(done) }]): the floor only clears when they are all done
  let tasks = [];
  const tasksLeft = () => tasks.filter((t) => !t.done && !t.optional).length; // optional tasks (a fuse box) score but don't block the clear
  const nearTask = () => { let b = null, bd = 2.5; if (!M.active) return null; for (const t of tasks) if (!t.done) { const d = Math.hypot(player.position.x - t.pos.x, player.position.z - t.pos.z); if (d < bd) { bd = d; b = t; } } return b; };
  function doTask(t) {
    if (!t || t.done) return; t.done = true; if (t.act) t.act();
    if (t.quiet) { sfx('pick'); hud(); return; }
    R.score += t.score || 750; sfx('thud'); shake(0.35); popup(t.pos, t.doneText || 'SABOTAGED!', '#e8a33d', true);
    const n = tasksLeft(); if (t.optional) { /* a bonus: no banner */ } else if (n) banner(`${n} TO GO`, LV.text.taskHint || '', 1.6);
    else if (!alive().length && !wavePending() && !R.cleared) { R.cleared = true; popup(t.pos, 'FLOOR CLEAR', '#e8a33d', true); setTimeout(results, 1500); }
    else banner(LV.text.tasksDone || 'ALL DONE', `Now finish off the ${LV.factionName || 'Lampas'}.`, 2);
    hud();
  }

  // ================================================================== ITEMS (weapons on the floor, flying thrown weapons, loot crates)
  const items = [];
  // weapon classes on the floor: the ring's colour says what lies there before you read the name
  const CLASS_COL = { melee: 0x9fd3ff, pistol: 0xffd23a, smg: 0xffa040, rifle: 0xff7a2a, shotgun: 0xff3a3a, toss: 0xffffff };
  const CLASS_NL = { melee: 'slagwapen', pistol: 'pistool', smg: 'machinepistool', rifle: 'geweer', shotgun: 'shotgun', toss: 'werpmes' };
  const classOf = (id) => (SHOT_GUN(id) ? 'shotgun' : weaponKind(id) === 'toss' ? 'toss' : isGun(id) ? (weaponKind(id) || 'pistol') : 'melee');
  const nearItem = () => { let best = null, bd = 1.3; if (!M.active) return null; for (const it of items) { if (it.flying) continue; const k = Math.hypot(it.g.position.x - player.position.x, it.g.position.z - player.position.z); if (k < bd) { bd = k; best = it; } } return best; };
  function dropItem(id, at, vx = 0, vz = 0, ammo, flying = false, own = false) {
    if (!id || id === 'maboota' || id === 'fists') return;
    const g = weaponMesh(id); if (isHeldGun(id)) g.rotation.set(0, Math.random() * 6, Math.PI / 2); else g.rotation.set(Math.PI / 2, 0, Math.random() * 6); g.position.set(at.x, 0.08, at.z); // guns lie on their side
    g.scale.multiplyScalar(1.25); // on the floor a bit bigger again: it has to read as 'a pump' from up there
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.36, 0.46, 24), new THREE.MeshBasicMaterial({ color: CLASS_COL[classOf(id)], transparent: true, opacity: 0.6, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.renderOrder = 2;
    root.add(g, ring); items.push({ id, g, ring, ammo: ammo ?? (WD[id].ammo || 0), spare: ammo === undefined && !own ? (WD[id].spare || 0) : 0, vx, vz, flying, own, age: 0 });
  }
  const lootCrates = [], CRATE_R = 1.4; // pickup reach; it was 1.2 and ACTIE said nothing just past it (pt14 s2 #8)
  const crateM = lam({ map: canvasTex(64, 64, (g) => { g.fillStyle = '#8a6a3a'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#5a3a1a'; g.lineWidth = 4; g.strokeRect(3, 3, 58, 58); g.beginPath(); g.moveTo(3, 3); g.lineTo(61, 61); g.stroke(); g.fillStyle = '#ff7a1a'; g.font = '900 12px Arial'; g.textAlign = 'center'; g.fillText('LAMPAS', 32, 36); }) });
  const goldM = lam({ color: 0xf0c038, emissive: 0x5a4000 }), goldG = (() => { const g = new THREE.BoxGeometry(0.72, 0.24, 0.34), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) * 0.86); p.setZ(i, p.getZ(i) * 0.66); } g.computeVertexNormals(); return g; })(); // one bar, as the bank casts them
  function buildLoot(def) { for (const [x, z] of def.loot) {
    const art = def.lootLook === 'doek', gold = !!def.lootWord && !art, c = art ? museumArt(THREE, canvasTex).one(['still', 'dame', 'molen', 'schip'][lootCrates.length % 4], 0.62) : new THREE.Mesh(gold ? goldG : new THREE.BoxGeometry(0.55, 0.45, 0.55), gold ? goldM : crateM); c.position.set(OX + x, art ? 0.34 : gold ? 0.12 : 0.23, Z0 + z); if (art) c.rotation.x = -0.5; c.castShadow = true; root.add(c); // art: a small painting, taken off its nail and leaning back
    const glow = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.52, 24), new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.7 })); glow.rotation.x = -Math.PI / 2; glow.position.set(OX + x, 0.04, Z0 + z); root.add(glow);
    lootCrates.push({ c, glow, taken: false, x: OX + x, z: Z0 + z });
  } }

  // ================================================================== BULLETS (cover stops them, glass shatters, barrels explode, corpses get pushed)
  const bullets = [];
  const tracerM = [new THREE.MeshBasicMaterial({ color: 0xfff0a0 }), new THREE.MeshBasicMaterial({ color: 0xff5a3a })];
  const tracerG = [new THREE.BoxGeometry(0.05, 0.05, 1.1), new THREE.BoxGeometry(0.05, 0.05, 0.45)]; // shared by every pellet: a new geometry per shot was a GPU upload in the busiest frames and was never disposed (perf audit C1)
  // Neon Vice fireGun: spread = base + moving + bloom (players) or the Easy enemy spread; dual pistols alternate hands;
  // .357 / M16 / AK / Deagles go through bodies (pierce) and the rifles through one thin wall (pen); thrown knives fly
  // bloom (gameplay audit R9): it only cools once you stop firing for BLOOM_HOLD s, so a held automatic spreads out up to its
  // bloomMax (Uzi, AK, MP5, dual guns: 0.05-0.1 s between shots); a pistol at its own pace (CZ 0.15 s, Makarov 0.24 s) stays as before
  const BLOOM_HOLD = 0.14;
  const sprNow = (id, moving) => SPX.spread((WD[id].spr + (moving ? WD[id].mv : 0) + P.bloom) * Math.max(0.4, 1 - 0.15 * pk('steady'))); // (wider in a vape cloud)
  function fireGun(from, a, id, byPlayer, moving, shooter = byPlayer ? player : null) {
    const W2 = WD[id];
    if (W2.toss) { // throwing knife: a blade that flies and kills whoever it meets; pick it up again afterwards
      const at = from.clone().add(new THREE.Vector3(Math.sin(a) * 0.4, 0, Math.cos(a) * 0.4));
      dropItem('tknife', at, Math.sin(a) * 21, Math.cos(a) * 21, 1, true, byPlayer); const it = items[items.length - 1]; it.g.position.y = 1.0; it.blade = true;
      sfx('throw'); return;
    }
    const spr = byPlayer ? sprNow(id, moving) : W2.spr + EASY.espr;
    const sh = shooter && shooter.userData, hd = sh && sh.hold, alt = W2.dual ? (sh ? (sh.alt = !sh.alt) : (P.alt = !P.alt)) : false; // each shooter alternates his own pair
    let ox = 0; if (W2.dual) ox = alt ? -0.17 : 0.17;
    const gunM = hd ? (alt && hd.gun2 ? hd.gun2 : hd.gun) : null, muzY = gunM && gunM.userData.muzzle ? (gunM.userData.muzzle.getWorldPosition(flashAt), flashAt.y) : 1.25;
    const ca = Math.cos(a), sa = Math.sin(a), bx = from.x + ca * ox, bz = from.z - sa * ox;
    const shot = byPlayer ? { hit: false, dealt: new Map() } : null; // one trigger pull: its pellets share a damage cap per man (R5) and count once for accuracy (R7)
    for (let i = 0; i < W2.pel; i++) {
      const aa = a + (W2.pel > 1 ? rnd(-spr, spr) : (Math.random() + Math.random() - 1) * spr), sp = byPlayer ? 58 : AI_TUNE.ebSpd[id] || EASY.ebSpd;
      const m = new THREE.Mesh(tracerG[byPlayer ? 0 : 1], tracerM[byPlayer ? 0 : 1]);
      m.position.set(bx + sa * 0.3, muzY, bz + ca * 0.3); m.rotation.y = aa; root.add(m);
      bullets.push({ m, dx: Math.sin(aa), dz: Math.cos(aa), sp, byPlayer, id, life: 1.2, pierce: byPlayer ? (W2.pierce || 1) : 1, pen: byPlayer ? (W2.pen || 0) : 0, hit: new Set(), shot });
    }
    const q = byPlayer && quiet(id);
    if (gunM && fireFlash(gunM, flashAt)) { flashing.add(gunM); muzzle(flashAt, q ? 1.5 : 4, true); puff(flashAt, W2.pel > 1); casing(flashAt, a, W2.pel > 1); } // the flash sits on the barrel
    else { muzzle(new THREE.Vector3(bx + sa * 0.6, 0, bz + ca * 0.6), q ? 1.5 : 4); casing(from, a, W2.pel > 1); }
    if (shooter && hd) holdRecoil(shooter, Math.min(1.5, 0.45 + W2.kick * 2.2), alt && !!hd.gun2);
    if (shooter && hd && id === 'pump') holdPump(shooter);
    sfx(byPlayer ? sndOf(id) : W2.snd, byPlayer ? 1 : 0.7);
    if (byPlayer) { P.bloom = Math.min(W2.bloomMax || 0.18, P.bloom + W2.bloom); P.bloomHold = BLOOM_HOLD; shake(W2.kick * 1.2); FX.kick.set(-sa * W2.kick * 0.6, 0, -ca * W2.kick * 0.6); }
    alertNoise(from, byPlayer ? loudOf(id) : W2.loud, byPlayer);
    if (byPlayer && !q && id !== 'silenced') callBackup(); // a loud shot: someone phones for backup
    if (byPlayer && HEIST) { const silent = q || id === 'silenced'; if (!silent) heistAlarm(30, 'BANG! THEY HEARD THAT'); else HS.quietShots = (HS.quietShots || 0) + 1; } // a Nachtklus wants a silencer
  }
  function bulletHitsCell(b, px, pz, nx, nz) {
    const ch = cellAt(nx, nz), key = Math.floor(nx - OX) + ',' + Math.floor(nz - Z0);
    if (ch === '%') { breakGlass(key); return false; }   // glass shatters, the bullet keeps going
    envShot = !b.byPlayer; // a guard's stray bullet popping a barrel or a tank: the guards it floors didn't see Eddy do it
    try { if (ch === 'X') { explode(key); return true; }
    if (levelShot && isCover(ch) && levelShot(ch, Math.floor(nx - OX), Math.floor(nz - Z0))) return true; } finally { envShot = false; } // the level's own shootable props (tanks)
    if (!isCover(ch) || (cellAt(px, pz) === ch && ch !== '#')) return false;
    if (ch === '#' && b.pen > 0 && !b.inWall) { // rifle rounds punch through one thin wall (Neon Vice ballistics), losing a body of pierce
      const fx = nx + b.dx * 1.0, fz = nz + b.dz * 1.0, cx = Math.floor(fx - OX), cz = Math.floor(fz - Z0);
      if (cx > 0 && cz > 0 && cx < W - 1 && cz < H - 1 && !isBlock(cellAt(fx, fz))) { b.pen--; b.inWall = 2; sparks(nx - b.dx * 0.1, 1.25, nz - b.dz * 0.1); wallDecal(nx - b.dx * 0.05, 1.25, nz - b.dz * 0.05, -b.dx, -b.dz, 0.12, holeM); return false; }
    }
    if (b.inWall) return false;
    // impact point on the cell face
    const ocx = Math.floor(px - OX), ocz = Math.floor(pz - Z0), ncx = Math.floor(nx - OX), ncz = Math.floor(nz - Z0);
    let wx, wz, nrx = 0, nrz = 0;
    if (ncx !== ocx) { wx = OX + (ncx > ocx ? ncx : ocx); nrx = ncx > ocx ? -1 : 1; wz = pz + (wx - px) / (b.dx || 1e-6) * b.dz; } else { wz = Z0 + (ncz > ocz ? ncz : ocz); nrz = ncz > ocz ? -1 : 1; wx = px + (wz - pz) / (b.dz || 1e-6) * b.dx; }
    if (ch === '#') { sparks(wx + nrx * 0.05, 1.25, wz + nrz * 0.05); wallDecal(wx, 1.25 + rnd(-0.08, 0.08), wz, nrx, nrz, 0.14, holeM); if (Math.random() < 0.3) sfx('ric'); }
    else { sparks(wx + nrx * 0.05, 1.0, wz + nrz * 0.05, woodM, 6); if (Math.random() < 0.4) sfx('thud'); }
    return true;
  }
  function alertNoise(at, r, byPlayer) {
    if (!M.active || r < 1) return;
    if (byPlayer && LV.paravim && r >= 13 && !HEIST) { paraAlarm(at); return; }
    for (const e of enemies) { const f = e.userData.foe; if (!f.alive || f.down > 0 || f.state === 'chase') continue;
      if (e.position.distanceTo(at) < r) { f.state = 'search'; f.sx = at.x; f.sz = at.z; f.searchT = 0; f.path = null; } }
  }
  // ================================================================== THE PARAVIM (def.paravim, De Zandwijk): always angry, the toughest clan
  //   · wary from the start, half the reaction time, and once they've seen you they never go back to idle
  //   · one loud shot from Eddy alerts every Paravim in the level (paraAlarm)
  //   · Wraak: a Paravim falling makes everyone within 8 m angrier for 6 s (faster, shoots sooner)
  //   · tray shields stop bullets from the front until a kick or a knockdown takes them away
  //   · the one weakness: arguing pairs (spawn { argue }) bicker while idle and see nothing past arm's length
  const PARA = { wraakR: 8, wraakT: 6, react: 0.5, rageSpd: 1.4 };
  const WRAAK_LINES = ['WRAAK!', 'Voor {n}!', 'Dat was mijn neef!', 'Nu ben je echt de klos!', 'Dat zet ik op jouw rekening!'];
  const PARA_NAMES = ['Karim', 'Yusuf', 'Driss', 'Hamza', 'Bilal', 'Tarek', 'Samir', 'Nabil', 'Omar', 'Rachid', 'Idris', 'Faris'];
  const ARGUE_LINES = [['Drie zendingen!', 'Twee! Het waren er twee!'], ['Jij hebt de couscous laten aanbranden.', 'De couscous was al zo!'], ['Zand in mijn schoenen. Weer.', 'Dan doe je ze uit!'], ['Het is te koud in dit land.', 'Het is altijd te koud!'], ['Die kaaskoppen betalen nooit.', 'Niemand betaalt ooit!'], ['Mijn thee is koud.', 'Jouw thee is altijd koud!']];
  function paraAlarm(at) {
    for (const e of enemies) { const f = e.userData.foe; if (!f.alive || f.down > 0) continue; f.seen = true; f.argue = null;
      if (f.state !== 'chase') { f.state = 'search'; f.sx = at.x + rnd(-1.5, 1.5); f.sz = at.z + rnd(-1.5, 1.5); f.searchT = 0; f.path = null; } }
    if (!R.paraAlarm) { R.paraAlarm = true; banner('DE HELE WIJK HOORT HET', 'One shot, and every Paravim is coming.', 2.2); sfx('alert'); shake(0.25); }
  }
  function wraak(dead) {
    let any = false; const nm = PARA_NAMES[dead.userData.foe.id % PARA_NAMES.length];
    for (const e of enemies) { const f = e.userData.foe; if (!f.alive || e === dead || f.down > 0) continue;
      if (e.position.distanceTo(dead.position) > PARA.wraakR) continue;
      f.rage = PARA.wraakT; f.seen = true; f.argue = null; any = true;
      if (f.state !== 'chase') { f.state = 'search'; f.sx = dead.position.x; f.sz = dead.position.z; f.searchT = 0; f.path = null; }
      say(e.userData.bubble, WRAAK_LINES[Math.floor(Math.random() * WRAAK_LINES.length)].replace('{n}', nm), '#ff3a2a'); }
    if (any) popup(dead.position, 'WRAAK!', '#ff3a2a', true);
  }
  function shieldBlocks(e, b) { // a bullet coming at the tray side of a shield bearer
    const f = e.userData.foe; if (!f.shield || f.down > 0) return false;
    const fx = Math.sin(e.rotation.y), fz = Math.cos(e.rotation.y);
    return -(b.dx * fx + b.dz * fz) > SHIELD.arc;
  }
  function shieldHit(e, b, dir) { // the tray soaks the bullet's damage (R10): it reddens, and at 0 it buckles and drops
    const f = e.userData.foe; f.shHp -= bulletDmg(b, e);
    if (f.shHp <= 0) { dropShield(e, dir); stagger(e, dir); return; }
    if (f.shieldM) f.shieldM.userData.tray.material.color.copy(shieldM.color).lerp(shieldDentC, 1 - f.shHp / SHIELD.hp);
  }
  function dropShield(e, dir) {
    const f = e.userData.foe; if (!f.shield) return; f.shield = false; if (f.shieldM) f.shieldM.visible = false;
    popup(e.position, 'DIENBLAD WEG!', '#e8a33d'); sfx('thud');
    for (let i = 0; i < 6; i++) particle(shieldRimM, e.position.x, 1.0, e.position.z, dir[0] * 3 + rnd(-1, 1), rnd(1, 3), dir[1] * 3 + rnd(-1, 1), 0.08, 0.6, 'spark');
  }
  // a level brings in held-back foes (spawn { reserve: true }) at a spot: n of them, already hunting Eddy
  function reinforce(n, x, z, lines) {
    if (R.cleared || R.results) return 0; // a boat or flare that lands after the floor cleared brings nobody
    let k = 0;
    for (const e of enemies) { const f = e.userData.foe; if (!f.res || k >= n) continue;
      f.res = false; f.alive = true; e.visible = true; setFoeWeapon(e, f.spawn[3]); e.position.set(x + rnd(-1.2, 1.2), 0, z + rnd(-0.5, 0.5));
      Object.assign(f, { state: 'search', seen: true, wary: true, sx: player.position.x, sz: player.position.z, searchT: 0, path: null, down: 0 });
      if (lines) say(e.userData.bubble, lines[k % lines.length], '#ff7a1a'); k++; }
    if (k) { R.foes += k; hud(); } return k; // they join the count: 11/11 read 8/11 when Couscouskade's boat landed (playtest 2026-12-11 R5)
  }
  function arguePartner(e) {
    const f = e.userData.foe; if (!f.argue) return null;
    for (const o of enemies) { const of = o.userData.foe; if (o !== e && of.argue === f.argue && of.alive && of.down <= 0 && of.state === 'idle') return o; }
    return null;
  }

  // ================================================================== HUD + Neon Vice-style screens
  const css = document.createElement('style'); css.textContent = `
    #nvHud{position:fixed;left:22px;bottom:20px;z-index:5;display:none;color:#fff;text-shadow:2px 2px 0 #000;font-family:'Press Start 2P',ui-monospace,monospace}
    #nvHud .hp{font-size:22px;letter-spacing:4px;color:#ff2a3a;text-shadow:2px 2px 0 #000,0 0 10px #ff0030}
    #nvHud .hp i{font-style:normal;color:rgba(255,255,255,.2)}
    #nvHud .w{font-size:11px;margin-top:8px}#nvHud .w span{margin-right:12px}
    #nvScore{position:fixed;right:24px;top:70px;z-index:5;display:none;text-align:right;color:#f08a3c;text-shadow:3px 3px 0 #7a2e1a,5px 5px 0 #3b1d0e;font-size:20px;font-family:'Press Start 2P',ui-monospace,monospace}
    #nvScore .c{font-size:14px;color:#ffd36b;text-shadow:2px 2px 0 #000;margin-top:8px}#nvScore .l{font-size:10px;color:#7a2e1a;text-shadow:2px 2px 0 #000;margin-top:8px}#nvScore .r{font-size:11px;color:#e8a33d;text-shadow:2px 2px 0 #000;margin-top:6px}#nvScore .k{font-size:9px;letter-spacing:1px;color:#e8a33d;text-shadow:2px 2px 0 #000;margin-right:10px;vertical-align:3px} /* SCORE before the raid's W: a bare "W 0" in the money corner read as Eddy's bank gone (playtest 2026-12-14 s1 #6) */
    #nvGrain{position:fixed;inset:0;pointer-events:none;z-index:4;display:none;opacity:.22;mix-blend-mode:overlay;background-size:160px 160px;animation:nvg .25s steps(4) infinite}
    #nvScan{position:fixed;inset:0;pointer-events:none;z-index:4;display:none;background:repeating-linear-gradient(0deg,rgba(0,0,0,.18) 0 1px,transparent 1px 3px)}
    @keyframes nvg{0%{background-position:0 0}25%{background-position:-40px 30px}50%{background-position:30px -50px}75%{background-position:-60px -20px}100%{background-position:10px 40px}}
    #nvVig,#nvFlash{position:fixed;inset:0;pointer-events:none;z-index:4;opacity:0}
    #nvPulse{position:fixed;inset:0;pointer-events:none;z-index:4;opacity:0;display:none}
    #nvThreat{position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:5;display:none;pointer-events:none;font:9px 'Press Start 2P',ui-monospace,monospace;letter-spacing:2px;color:#f6d28a;text-shadow:2px 2px 0 #000;white-space:nowrap}
    #nvThreat .pip{display:inline-block;width:14px;height:6px;margin-left:4px;background:rgba(255,255,255,.14);box-shadow:1px 1px 0 #000;transform:skewX(-20deg);transition:background .3s}
    #nvThreat .pip.on1{background:#e8c25a}#nvThreat .pip.on2{background:#ff8a1a;box-shadow:0 0 8px #ff6a00}#nvThreat .pip.on3{background:#ff2a3a;box-shadow:0 0 10px #ff0030}
    #nvBoss{position:fixed;left:50%;top:36px;transform:translateX(-50%);z-index:5;display:none;pointer-events:none;width:min(360px,40vw);text-align:center;font-family:'Press Start 2P',ui-monospace,monospace}
    #nvBoss .n{font-size:11px;letter-spacing:3px;color:#ffd36b;text-shadow:2px 2px 0 #7a2e1a,0 0 12px rgba(255,140,30,.6);margin-bottom:6px}
    #nvBoss .bar{height:12px;border:2px solid #1a0a04;background:#2a1208;box-shadow:0 0 0 2px #c8862a,3px 3px 0 2px #000;display:flex;gap:2px;padding:2px}
    #nvBoss .bar i{flex:1;background:linear-gradient(180deg,#ffe08a,#f0a020 45%,#c0560e);transition:opacity .25s,background .25s}
    #nvBoss .bar i.x{opacity:.12}
    #nvBoss.p2 .n{color:#ff5a4a;text-shadow:2px 2px 0 #3a0008,0 0 14px #ff0030}#nvBoss.p2 .bar{box-shadow:0 0 0 2px #ff2a3a,3px 3px 0 2px #000,0 0 18px #ff0030}#nvBoss.p2 .bar i{background:linear-gradient(180deg,#ff9a8a,#ff2a3a 45%,#8a0010)}
    @media (max-width:820px),(max-height:500px){#nvThreat{font-size:7px;top:8px}#nvBoss{top:26px}#nvBoss .n{font-size:8px}}
    #nvScreen{position:fixed;inset:0;z-index:20;display:none;flex-direction:column;align-items:center;justify-content:center;text-align:center;background:rgba(16,9,4,.72);color:#fff}
    #nvScreen .big{font-family:'Press Start 2P',monospace;font-size:clamp(26px,6vw,56px)}
    #nvScreen .red{color:#ff2a3a;text-shadow:3px 3px 0 #3a0010,0 0 18px #ff0030}
    #nvScreen .logo2{font-family:'Press Start 2P',monospace;font-size:clamp(14px,3vw,26px);color:#7a2e1a;text-shadow:2px 2px 0 #e8a33d}
    #nvScreen .hint{font-family:'VT323',monospace;font-size:22px;color:#f0dcb4;margin-top:14px;max-width:720px}
    #nvScreen .stats{font-family:'VT323',monospace;font-size:24px;line-height:1.25;margin:14px 0;color:#f3e6c8;text-align:left;min-width:min(420px,90vw)}
    #nvScreen .stats b{color:#b9d46e;float:right;margin-left:30px;font-weight:normal}
    #nvScreen .cols{display:flex;flex-wrap:wrap;justify-content:center;column-gap:44px} /* results: the run's stats, then the score with its bonuses (R7) */
    #nvScreen .grade{font-family:'Press Start 2P',monospace;font-size:clamp(40px,9vw,84px);color:#ffd36b;text-shadow:4px 4px 0 #c2412d}
    #nvScreen .btn{cursor:pointer;touch-action:manipulation;font-family:'Press Start 2P',monospace;font-size:13px;background:#c2412d;color:#fff;padding:13px 20px;margin-top:16px;box-shadow:4px 4px 0 #7a2e1a}
    /* short screens (phones in landscape): the results / death screen has to fit, so CONTINUE and RETRY stay reachable; doubled id beats html.aero */
    @media (max-height:500px){#nvScreen#nvScreen{justify-content:safe center;overflow-y:auto;padding:8px 12px calc(8px + env(safe-area-inset-bottom));box-sizing:border-box}
      #nvScreen#nvScreen .logo2{font-size:15px}#nvScreen#nvScreen .big{font-size:26px}#nvScreen#nvScreen .hint{font-size:13px;margin-top:4px;line-height:1.2}
      #nvScreen#nvScreen .stats{font-size:14px;line-height:1.08;margin:6px 0;padding:6px 14px;min-width:min(380px,80vw)}
      #nvScreen#nvScreen .grade{font-size:34px;line-height:1}#nvScreen#nvScreen .btn{font-size:13px;padding:9px 20px;margin-top:8px}}
    #nvBanner{position:fixed;left:0;right:0;top:22%;z-index:6;text-align:center;pointer-events:none;opacity:0;transition:opacity .35s}
    #nvBanner .b1{font-family:'Press Start 2P',monospace;font-size:clamp(18px,4.5vw,38px);color:#e8a33d;text-shadow:3px 3px 0 #7a2e1a}
    #nvBanner .b2{font-family:'VT323',monospace;font-size:24px;color:#fff;margin-top:10px;text-shadow:2px 2px 0 #000}
    #nvInv{position:fixed;inset:0;z-index:25;display:none;align-items:center;justify-content:center;background:rgba(16,9,4,.78)}
    #nvInv .box{width:min(760px,94vw);max-height:86vh;overflow:auto;background:#1e140c;border:3px solid #e8a33d;box-shadow:6px 6px 0 #7a2e1a;padding:18px 22px;color:#f3e6c8}
    #nvInv h2{margin:0 0 4px;font:16px 'Press Start 2P',monospace;color:#f08a3c;text-shadow:2px 2px 0 #7a2e1a}
    #nvInv .sub{font:20px 'VT323',monospace;color:#c9ae86;margin-bottom:12px}
    #nvInv .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px}
    #nvInv .it{background:#2a1a0e;border:2px solid #4a2c16;padding:10px;display:flex;gap:10px;align-items:flex-start}
    #nvInv .it.eq{border-color:#a9c46a}
    #nvInv .ic{width:46px;height:46px;flex:none;background:#140c06;border:2px solid #6b4426;display:flex;align-items:center;justify-content:center;font-size:26px}
    #nvInv .nm{font:11px 'Press Start 2P',monospace;color:#fff;line-height:1.4}
    #nvInv .ds{font:18px 'VT323',monospace;color:#d4bd92;line-height:1.05;margin-top:4px}
    #nvInv .tag{font:9px 'Press Start 2P',monospace;color:#a9c46a;margin-top:6px}
    #nvReload{position:fixed;z-index:6;display:none;width:84px;height:9px;margin-left:-42px;background:rgba(255,255,255,.16);outline:2px solid rgba(0,0,0,.8);pointer-events:none}
    #nvReload .g{position:absolute;top:0;bottom:0;background:#b9d46e}#nvReload .f{position:absolute;left:0;top:0;bottom:0;background:rgba(194,65,45,.5)}
    #nvReload .m{position:absolute;top:-3px;bottom:-3px;width:2px;margin-left:-1px;background:#fff}#nvReload.jam .f{background:rgba(255,74,90,.65)}
    #nvReload .t{position:absolute;left:50%;top:-17px;transform:translateX(-50%);font:8px 'Press Start 2P',monospace;color:#fff;text-shadow:1px 1px 0 #000;white-space:nowrap}
    @media (max-width:820px),(max-height:500px){#nvHud{left:12px;bottom:10px}#nvHud .hp{font-size:16px}#nvHud .w{font-size:8px;margin-top:5px}#nvScore{font-size:13px;right:12px;top:58px}#nvScore .c{font-size:10px}#nvScore .l{font-size:7px}#nvBanner .b2{font-size:18px;padding:0 12px}#nvInv .box{padding:12px}#nvInv .grid{grid-template-columns:repeat(auto-fill,minmax(160px,1fr))}}
    body.touch #nvHud{bottom:auto;top:calc(96px + env(safe-area-inset-top));left:calc(12px + env(safe-area-inset-left))}
    @media (orientation:portrait){body.touch #nvThreat{left:auto;right:calc(12px + env(safe-area-inset-right));transform:none;top:calc(112px + env(safe-area-inset-top))}body.touch.in-heist #nvThreat{display:none!important}}
    body.touch.in-heist #nvThreat{display:none!important}
    #nvInv .box{touch-action:pan-y;-webkit-overflow-scrolling:touch}
    #nvInv button{min-height:36px}
    #nvInv .foot{font:18px 'VT323',monospace;color:#9a86b6;margin-top:14px;display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap}
    #nvAmmo{position:fixed;z-index:9;display:none;pointer-events:none;right:calc(96px + env(safe-area-inset-right));bottom:calc(176px + env(safe-area-inset-bottom));transform:translateX(50%);font:22px/1 'Press Start 2P',monospace;color:#f3ecdc;text-shadow:0 2px 0 #000,0 0 8px rgba(0,0,0,.8);white-space:nowrap}
    #nvAmmo small{font-size:11px;color:#c9ae86}#nvAmmo.low{color:#ffb020}#nvAmmo.out{color:#ff4a5a}
    body.touch.inraid #nvAmmo.on{display:block}
    #nvDir{position:fixed;inset:0;z-index:7;pointer-events:none;display:none}body.inraid #nvDir{display:block}
    #nvDir .aimln{position:absolute;height:2px;margin-top:-1px;transform-origin:0 50%;background:linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.55) 18%,rgba(255,255,255,.12));display:none}
    #nvDir .lock{position:absolute;width:44px;height:44px;margin:-22px 0 0 -22px;display:none;background:linear-gradient(#ff3a3a,#ff3a3a) 0 0/12px 3px,linear-gradient(#ff3a3a,#ff3a3a) 0 0/3px 12px,linear-gradient(#ff3a3a,#ff3a3a) 100% 0/12px 3px,linear-gradient(#ff3a3a,#ff3a3a) 100% 0/3px 12px,linear-gradient(#ff3a3a,#ff3a3a) 0 100%/12px 3px,linear-gradient(#ff3a3a,#ff3a3a) 0 100%/3px 12px,linear-gradient(#ff3a3a,#ff3a3a) 100% 100%/12px 3px,linear-gradient(#ff3a3a,#ff3a3a) 100% 100%/3px 12px;background-repeat:no-repeat;filter:drop-shadow(0 0 3px #000)}
    #nvDir .arc{position:absolute;width:150px;height:40px;margin:-20px 0 0 -75px;border-radius:50%/100% 100% 0 0;border-top:7px solid rgba(255,40,50,.9);filter:drop-shadow(0 0 6px rgba(255,0,20,.8));opacity:0}
    #nvDir .arc.w{border-top-color:rgba(255,255,255,.9);filter:drop-shadow(0 0 6px rgba(255,255,255,.7))}
    #nvDir .edge{position:absolute;width:0;height:0;margin:-16px 0 0 -13px;border-left:13px solid transparent;border-right:13px solid transparent;border-bottom:32px solid #ff3a3a;filter:drop-shadow(0 0 4px #000);display:none}
    #nvDir .mk{position:absolute;width:0;height:0;margin:-24px 0 0 -9px;border-left:9px solid transparent;border-right:9px solid transparent;border-top:14px solid #ffd23a;filter:drop-shadow(0 0 3px #000);display:none;animation:nvMk .8s ease-in-out infinite alternate}
    @keyframes nvMk{from{transform:translateY(-6px);opacity:1}to{transform:translateY(0);opacity:.55}}`;
  document.head.appendChild(css);
  // Press Start 2P / VT323 are vendored in assets/fonts (js/fontstyle.js), no Google Fonts request
  const mk = (id) => { const d = document.createElement('div'); d.id = id; document.body.appendChild(d); return d; };
  const hudEl = mk('nvHud'), scoreEl = mk('nvScore'), grainEl = mk('nvGrain'), scanEl = mk('nvScan'), vigEl = mk('nvVig'), flashEl = mk('nvFlash'), screenEl = mk('nvScreen'), bannerEl = mk('nvBanner'), invEl = mk('nvInv'), reloadEl = mk('nvReload'), ammoEl = mk('nvAmmo'), dirEl = mk('nvDir'), pulseEl = mk('nvPulse'), threatEl = mk('nvThreat'), bossEl = mk('nvBoss');
  const feel = createAimFeel({ beep });
  reloadEl.innerHTML = '<div class="g"></div><div class="f"></div><div class="m"></div><div class="t"></div>';
  { const c = document.createElement('canvas'); c.width = c.height = 160; const g = c.getContext('2d'), id = g.createImageData(160, 160); for (let i = 0; i < id.data.length; i += 4) { const v = Math.random() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; } g.putImageData(id, 0, 0); grainEl.style.backgroundImage = `url(${c.toDataURL()})`; }
  let bannerT = 0, introBan = false; // introBan: the raid's opening title card is up (the touch buttons step back, see below)
  let banArgs = null;
  function banner(a, b, t = 3, raw = '') { banArgs = [a, b, raw]; introBan = false; bannerEl.innerHTML = `<div class="b1">${a}</div><div class="b2">${touchWords(b || '')}${raw}</div>`; bannerEl.style.opacity = 1; bannerT = t; }
  onInputMode(() => { try { hud(); } catch (e) { /* before the first raid */ } }); // the weapon labels name the pad's D-pad (controller pass)
  onInputMode(() => { if (bannerT > 0 && banArgs) { const ib = introBan; banner(banArgs[0], banArgs[1], bannerT, banArgs[2]); introBan = ib; } }); // a banner drawn while a key was the last input kept "E grabs" after the next tap (playtest 2026-12-10 U7)
  // low ammo (gameplay audit R8): amber at a quarter of the magazine, red when empty, one click as it turns amber; on touch also
  // a big counter above the aim stick, where the firing thumb is (the weapon chip is on the other side of the screen)
  // where it came from (gameplay audit R2): a red arc on the side a hit came from (white for a helmet or plate), and an arrow on the
  // screen edge for every Lampas who is after you from off-screen. The tablet shows 8 m up and 5 m down; they shoot from 13 m.
  const arcs = [], edges = [], dirV = new THREE.Vector3(), dirV2 = new THREE.Vector3();
  const toScreen = (x, y, z, out) => { dirV.set(x, y, z).project(camera); out.x = (dirV.x + 1) / 2 * innerWidth; out.y = (1 - dirV.y) / 2 * innerHeight; out.behind = dirV.z > 1; return out; };
  function hitArc(dir, white) { // dir: the way the hit pushes Eddy, so it came from -dir
    const pp = player.position, a = toScreen(pp.x, 1, pp.z, {}), b = toScreen(pp.x - dir[0] * 3, 1, pp.z - dir[1] * 3, {}), ang = Math.atan2(b.y - a.y, b.x - a.x);
    let el = arcs.find((q) => q.t <= 0); if (!el) { if (arcs.length >= 4) el = arcs[0]; else { el = { d: document.createElement('div'), t: 0 }; el.d.className = 'arc'; dirEl.appendChild(el.d); arcs.push(el); } }
    const r = Math.min(innerWidth, innerHeight) * 0.22; el.d.classList.toggle('w', !!white);
    el.d.style.left = (a.x + Math.cos(ang) * r) + 'px'; el.d.style.top = (a.y + Math.sin(ang) * r) + 'px'; el.d.style.transform = `rotate(${ang + Math.PI / 2}rad)`; el.t = 1.2; el.d.style.opacity = 1;
  }
  const edgeAt = {};
  // touch / pad aim (gameplay audit R4): while the aim stick is held, a faint line along the aim out to the first wall, and red
  // brackets on the Lampas the soft lock has picked (the shot goes to him). The lock only takes men on screen.
  let aimLn = null, lockEl = null; const lockS = {};
  function touchAimTick() {
    if (!aimLn) { aimLn = document.createElement('div'); aimLn.className = 'aimln'; lockEl = document.createElement('div'); lockEl.className = 'lock'; dirEl.append(aimLn, lockEl); }
    const on = M.active && !P.dead && !ARR && !R.results && !invOpen && gunOut() && inputMode() !== 'mouse' && virt.aim !== null && !state.inDialogue && !state.inPC;
    if (!on) { if (aimLn.style.display !== 'none') aimLn.style.display = lockEl.style.display = 'none'; return; }
    const pp = player.position, a = player.rotation.y, sa = Math.sin(a), ca = Math.cos(a); let len = 0.6;
    while (len < 12) { const x = pp.x + sa * len, z = pp.z + ca * len, ch = cellAt(x, z); if ((isCover(ch) && ch !== 'X') || isBlock(ch)) break; len += 0.25; }
    const p0 = toScreen(pp.x + sa * 0.5, 1.1, pp.z + ca * 0.5, {}), p1 = toScreen(pp.x + sa * len, 1.1, pp.z + ca * len, {});
    aimLn.style.display = 'block'; aimLn.style.left = p0.x + 'px'; aimLn.style.top = p0.y + 'px'; aimLn.style.width = Math.hypot(p1.x - p0.x, p1.y - p0.y) + 'px'; aimLn.style.transform = `rotate(${Math.atan2(p1.y - p0.y, p1.x - p0.x)}rad)`;
    const e = assist.e; if (e && e.userData.foe.alive) { toScreen(e.position.x, 1.1, e.position.z, lockS); lockEl.style.display = 'block'; lockEl.style.left = lockS.x + 'px'; lockEl.style.top = lockS.y + 'px'; } else lockEl.style.display = 'none';
  }
  // the last few (gameplay audit U1): only 3 of 41 levels have a minimap, so when the "Last N" line shows, every one left gets a
  // yellow arrow on the screen edge and a bobbing marker over his head on screen. Any arrow that would sit under a HUD box, and any
  // man standing under one (P2's boss, 7 m away under the objective), gets its arrow on the edge of that box instead.
  const marks = [], drawn = [], FEWHUD = ['objective', 'nvHud', 'nvBoss', 'nvBanner', 'nvThreat', 'nvScore', 'nvMap', 'shookitip', 'toast', 'tbW', 'tbR', 'tbE']; // the touch buttons too: the siege's crews walked in behind WISSEL / RELOAD / ACTIE (B4)
  const fewLeft = () => { if (!M.active || P.dead || ARR || HEIST || DEF || VISIT || R.results || wavePending()) return false; const n = alive().length; return n > 0 && n <= (LV.waveAt ?? 3); };
  const hudRects = () => hudRectsOf(FEWHUD.map((id) => '#' + id)); // js/hudavoid.js, shared with the street's route arrow
  let tgT = 0, tgP = null;
  function taskGoal(dt) { // the nearest unfinished target by walking distance once nobody is left to fight, twice a second (playtest 2026-12-12 R1)
    if ((tgT -= dt) > 0) return tgP; tgT = 0.5; tgP = null;
    if (!M.active || P.dead || ARR || HEIST || DEF || VISIT || R.results || R.cleared || alive().length || wavePending() || !tasksLeft()) return null;
    let bd = Infinity; for (const t of tasks) if (!t.done && !t.optional) { const q = path(player.position, t.pos), d = q ? q.length : 1e4 + Math.hypot(t.pos.x - player.position.x, t.pos.z - player.position.z); if (d < bd) { bd = d; tgP = t.pos; } }
    return tgP;
  }
  function dirTick(dt) {
    for (const q of arcs) if (q.t > 0) { q.t -= dt; q.d.style.opacity = Math.max(0, Math.min(1, q.t / 0.5)).toFixed(2); }
    let n = 0, nm = 0; const W = innerWidth, H = innerHeight, m = 40, c = toScreen(player.position.x, 1, player.position.z, {}), few = fewLeft(); let hr = null; const HR = () => hr || (hr = hudRects());
    if (M.active && !P.dead && !ARR) for (const e of enemies) { const f = e.userData.foe; if (!f.alive || !e.visible) continue; const chase = f.state === 'chase' && !(f.down > 0), fresh = DEF && f.defT > 0; if (fresh) f.defT -= dt; if (!chase && !few && !fresh) continue;
      const s = toScreen(e.position.x, 1, e.position.z, edgeAt), on = !s.behind && s.x > (few ? m : 0) && s.x < W - (few ? m : 0) && s.y > (few ? m : 0) && s.y < H - (few ? m : 0), under = on && HR().some((r) => inRect(r, s.x, s.y, 0));
      if (on && !under) { if (few) { let mk = marks[nm]; if (!mk) { mk = document.createElement('div'); mk.className = 'mk'; dirEl.appendChild(mk); marks.push(mk); } const h = toScreen(e.position.x, 2.2, e.position.z, {}); mk.style.display = 'block'; mk.style.left = h.x + 'px'; mk.style.top = h.y + 'px'; nm++; } continue; } // on screen: you can see him
      let dx = s.x - c.x, dy = s.y - c.y; if (s.behind) { dx = -dx; dy = -dy; }
      let k = under ? 1 : Math.min((dx > 0 ? W - m - c.x : c.x - m) / Math.abs(dx || 1e-6), (dy > 0 ? H - m - c.y : c.y - m) / Math.abs(dy || 1e-6));
      k = pullIn(HR(), c.x, c.y, dx, dy, k); // the arrow would sit under the HUD: pull it back to the box's edge
      const ax = c.x + dx * k, ay = c.y + dy * k, pri = f.spec === 'bel' && f.specT > 0 ? 3 : !chase ? 0 : f.aiming ? 2 : 1, col = ['#ffd23a', '#ffb020', '#ff3a3a', '#6ac8ff']; // blue: De Beller is on the phone
      const same = drawn.find((q) => q.n < n && Math.hypot(q.x - ax, q.y - ay) < 50); // one arrow per way, in the most urgent colour: five stacked over the boss bar told nothing more (playtest 2026-12-11 R7)
      if (same) { if (pri > same.pri) { same.pri = pri; edges[same.n].style.borderBottomColor = col[pri]; } continue; }
      let el = edges[n]; if (!el) { el = document.createElement('div'); el.className = 'edge'; dirEl.appendChild(el); edges.push(el); }
      el.style.display = 'block'; el.style.left = ax + 'px'; el.style.top = ay + 'px'; el.style.transform = `rotate(${Math.atan2(dy, dx) + Math.PI / 2}rad)`; el.style.borderBottomColor = col[pri];
      drawn[n] = { n, x: ax, y: ay, pri }; if (++n >= 8) break; }
    const tg = n < 8 && taskGoal(dt); // every Lampas down, targets left: the same yellow arrow / marker on the nearest one (playtest 2026-12-12 R1)
    if (tg) { const s = toScreen(tg.x, 1, tg.z, edgeAt), on = !s.behind && s.x > m && s.x < W - m && s.y > m && s.y < H - m && !HR().some((r) => inRect(r, s.x, s.y, 0));
      if (on) { let mk = marks[nm]; if (!mk) { mk = document.createElement('div'); mk.className = 'mk'; dirEl.appendChild(mk); marks.push(mk); } const h = toScreen(tg.x, 1.6, tg.z, {}); mk.style.display = 'block'; mk.style.left = h.x + 'px'; mk.style.top = h.y + 'px'; nm++; }
      else { let dx = s.x - c.x, dy = s.y - c.y; if (s.behind) { dx = -dx; dy = -dy; } const k = pullIn(HR(), c.x, c.y, dx, dy, Math.min((dx > 0 ? W - m - c.x : c.x - m) / Math.abs(dx || 1e-6), (dy > 0 ? H - m - c.y : c.y - m) / Math.abs(dy || 1e-6)));
        let el = edges[n]; if (!el) { el = document.createElement('div'); el.className = 'edge'; dirEl.appendChild(el); edges.push(el); }
        el.style.display = 'block'; el.style.left = (c.x + dx * k) + 'px'; el.style.top = (c.y + dy * k) + 'px'; el.style.transform = `rotate(${Math.atan2(dy, dx) + Math.PI / 2}rad)`; el.style.borderBottomColor = '#ffd23a'; n++; } }
    for (let i = n; i < edges.length; i++) if (edges[i].style.display !== 'none') edges[i].style.display = 'none';
    for (let i = nm; i < marks.length; i++) if (marks[i].style.display !== 'none') marks[i].style.display = 'none';
  }
  const lowAt = (h) => Math.max(1, Math.ceil(WD[h.id].mag * 0.25));
  const ammoTone = (h) => (h.ammo <= 0 ? '#ff4a5a' : h.ammo <= lowAt(h) ? '#ffb020' : 'inherit');
  let ammoKey = '', ammoLow = false;
  function ammoTick() {
    const h = gunOut() ? P.held : null, mag = h && WD[h.id].mag;
    if (!h || !mag || WD[h.id].toss || ARR) { if (ammoKey) { ammoKey = ''; ammoEl.classList.remove('on'); } ammoLow = false; return; }
    const low = h.ammo > 0 && h.ammo <= lowAt(h);
    if (low && !ammoLow && !P.rl) beep(1320, 0.05, 'square', 0.03); ammoLow = low || (h.ammo <= 0 && ammoLow); // reloading back above the line re-arms it
    const k = h.id + ':' + h.ammo + ':' + (P.rl ? 1 : 0); if (k === ammoKey) return; ammoKey = k;
    ammoEl.className = 'on' + (h.ammo <= 0 ? ' out' : low ? ' low' : ''); ammoEl.innerHTML = P.rl ? '<small>RELOAD</small>' : `${h.ammo}<small>/${mag}</small>`;
  }
  function gunLabel(n) {
    const h = P.guns[n - 2], g = inputMode() === 'pad' ? glyph(String(n)) : n; if (!h) return `[${g}] —`; // the pad: the D-pad arrow for the slot
    const on = P.slot === n;
    return `[${g}] ${WD[h.id].name}${quiet(h.id) ? ' (S)' : ''} <em style="font-style:normal;color:${ammoTone(h)}">${h.ammo}</em>/${WD[h.id].mag}${WD[h.id].cal ? ` <span style="color:#c9ae86">+${poolOf(h.id)}</span>` : ''}` + (on && P.rl ? ` <span style="color:${P.rl.jam ? '#ff4a5a' : '#b9d46e'}">${P.rl.jam ? 'VASTGELOPEN' : 'HERLADEN'}</span>` : on && h.ammo <= 0 ? ` <span style="color:#ff4a5a">${poolOf(h.id) ? 'LEEG · ' + glyph('R') : 'LEEG · ' + glyph(inputMode() === 'touch' ? 'E' : 'F') + ' TO THROW'}</span>` : '');
  }
  function hud() {
    const wbox = $('weapon');
    if (wbox) wbox.style.visibility = M.active ? 'hidden' : 'visible';
    if (wbox && state.kit.includes('maboota')) wbox.innerHTML = `<span style="color:${state.armed ? '#e8a33d' : '#888'}">[${inputMode() === 'pad' ? glyph('1') : 1}] MABOOTA</span><br><span style="color:#888;font-size:.8em">[${inputMode() === 'pad' ? glyph('I') : 'I'}] INVENTORY</span>`;
    const on = M.active; document.body.classList.toggle('inraid', !!on); document.body.classList.toggle('visiting', !!on && !!VISIT); hudEl.style.display = scoreEl.style.display = grainEl.style.display = scanEl.style.display = on ? 'block' : 'none';
    mapEl.style.display = on && LV && LV.minimap && !ARR ? 'block' : 'none'; parkUi();
    if (!on) return;
    let hp = ''; for (let i = 0; i < P.maxhp; i++) hp += i < P.hp ? '♥' : '<i>♥</i>';
    hudEl.innerHTML = `<div class="hp">${hp}${SPX.tag()}${R.pol > 0 && !R.cleared ? ` <span style="color:${R.pol < 20 ? '#ff4a5a' : '#6ac8ff'};font-size:12px">POLITIE ${Math.ceil(R.pol)} S</span>` : ''}${P.armourT === 'carrier' ? ` <span style="color:#ffd23a;font-size:12px">PLATES ${'▮'.repeat(P.armor)}${'▯'.repeat(Math.max(0, ARMOUR.carrier.plates - P.armor))}${state.spares ? ' +' + state.spares : ''}</span>` : P.armor ? ' <span style="color:#ffd23a;font-size:12px">VEST</span>' : ''}${P.helmWorn ? ` <span style="color:${P.helm ? '#c8e07a' : '#6a6a5a'};font-size:12px">HELM${P.helm ? '' : ' ✕'}</span>` : ''}${nadeHud()}${P.plateT > 0 ? ' <span style="color:#ffd23a;font-size:12px">SLOTTING PLATE…</span>' : ''}${NV.on ? ' <span style="color:#7dff7d;font-size:12px">NV</span>' : ''}</div><div class="w"><span${P.slot === 1 ? ' class="on"' : ''} style="color:${P.slot === 1 ? '#e8a33d' : '#777'}">[1] ${P.slot === 1 && P.useBat ? WD[P.melee.id].name : 'MABOOTA'}${P.melee && !(P.slot === 1 && P.useBat) ? ` <i style="font-style:normal;color:#777">/ ${WD[P.melee.id].name}</i>` : ''}</span><span${P.slot === 2 ? ' class="on"' : ''} style="color:${P.slot === 2 ? '#a9c46a' : '#777'}">${gunLabel(2)}</span><span${P.slot === 3 ? ' class="on"' : ''} style="color:${P.slot === 3 ? '#a9c46a' : '#777'}">${gunLabel(3)}</span></div><div class="w" style="color:#ff7a1a">${HEIST && HEIST.kind === 'blokaas' ? 'IN THE HALL: ' + alive().length : `${LV.faction || 'LAMPAS'} LEFT: ${alive().length + pendingN() + (DEF ? DS.pending.length : 0)}`}${tasks.some((t) => !t.optional) ? ` <span style="color:#e8a33d;margin-left:10px">${(LV.taskName || 'TARGET')}S: ${tasks.filter((t) => !t.optional && t.done).length}/${tasks.filter((t) => !t.optional).length}</span>` : ''}${state.loot ? ` <span style="color:#ffd23a;margin-left:10px">SPICE ×${state.loot}</span>` : ''}</div>`;
    scoreEl.innerHTML = VISIT ? `<div class="l">${LV.text.area}</div><div class="r">jouw zaak · op bezoek</div>` : `${R.bonus ? `<span class="k">EARNED</span>W ${(R.pay || 0).toLocaleString('nl-NL')}` : `<span class="k">SCORE</span>W ${R.score.toLocaleString('nl-NL')}`}${R.combo > 1 ? `<div class="c">COMBO ${R.combo} · ×${comboX(R.combo)}</div>` : ''}<div class="l">${LV.text.area}</div>${navRoom ? `<div class="r">${navRoom}</div>` : ''}`;
  }
  function showScreen(html) { screenEl.innerHTML = touchWords(html); screenEl.style.display = 'flex'; document.body.classList.add('nv-screen'); bannerEl.style.opacity = 0; bannerT = 0; const t = $('toast'); if (t) t.style.display = 'none'; }
  function hideScreen() { screenEl.style.display = 'none'; document.body.classList.remove('nv-screen'); }
  css.textContent += `#touchUI .tb{transition:opacity .3s}body.raid-intro #touchUI.mission :is(#tbE,#tbR,#tbW,#tbN,#tbG,#tbQ,#tbH){opacity:0!important;pointer-events:none!important}`;
  // the results / death screen is see-through: the HUD under it ran through its stat panels (playtest 2026-12-12 R2)
  css.textContent += `body.nv-screen :is(#objective,#nvHud,#nvThreat,#nvBoss,#nvHeist,#nvScore,#nvMap,#nvPark,#nvAmmo,#nvReload,#nvDir,#nvBanner,#touchUI,#shookitip,#weapon){visibility:hidden!important}`;
  // the screen's buttons work with a click or a tap too, same as Backspace (retry) and E (continue)
  screenEl.addEventListener('click', (e) => {
    const btn = e.target.closest('.btn[data-act]'); if (!btn || !M.active) return;
    e.stopPropagation();
    if (btn.dataset.act === 'retry') { if (retryOk()) resetFloor(); } else if (btn.dataset.act === 'home') deadHome(); else if (btn.dataset.act === 'giveup') { if (DEF && P.dead) defendEnd(false); } else grab();
  });

  // ================================================================== INVENTORY (I)
  const ICON = { letter: '✉️', cz: '🔫', mp5sd: '🔫', dualuzi: '🔫', awp: '🎯', autosg: '💥', jackhammer: '💥', plate: '🛡️', flash: '💥', smoke: '💨', he: '💣', nvg: '🥽', maboota: '🏏', makarov: '🔫', silenced: '🔫', revolver: '🔫', dual: '🔫', golddeagle: '🔫', smg: '🔫', m16: '🔫', goldak: '🔫', shotgun: '💥', pump: '💥', bat: '⚾', knife: '🔪', tknife: '🔪', machete: '🔪', katana: '🗡️', vest: '🦺', carrier: '🦺', ammo: '📦', shells: '🧨', loot: '🌶️', stash: '🗄️', money: '💶', shoarma: '🥙', mod: '🔧' };
  const INFO = { maboota: ['Maboota', 'A Russian police truncheon. Knocks people down; hit them again on the floor to finish them.', 'A gift from The Russian'] };
  let invOpen = false, invMode = 'inv', kitUI = null;
  function kitScreen() { // made on first use: invEl exists by then
    if (!kitUI) kitUI = createKitScreen({ el: invEl, state, WD, CAL, ARMOUR, HELMET, NADES, GEAR_X, MODS, PLATE, WDESC, gunStats, cap: STASH_CAP,
      meshFor: (id) => weaponMesh(id), iconKey: (id) => `${id}|${quiet(id) ? 'q' : ''}${hasMod('xmag') ? 'x' : ''}`, hasMod, capOf, armourOf, slotOf,
      live: () => (M.active ? { guns: P.guns, melee: P.melee && P.melee.id, armT: P.armourT, plates: P.armor, helm: P.helm, helmWorn: P.helmWorn } : null),
      equip: equipFromBag, unequip, glyph, inputMode, beep, changed: () => { if (ctx.kitChanged) ctx.kitChanged(); },
      extras: () => [
        ...Object.keys(MODS).filter((m) => hasMod(m)).map((m) => ({ name: MODS[m].name, n: 1, desc: MODS[m].info })),
        ...(state.johan && state.johan.met ? [{ icon: 'letter', name: "Johan's letter", n: 1, desc: state.johan.flipped ? 'Seven bullet points about everything wrong with you. Point 3, "You have no forklift", is crossed out in red.' : 'Point 3: "You have no forklift. A real businessman has a forklift."' }] : []),
        ...(state.loot ? [{ icon: 'loot', name: 'Lampas crate', n: state.loot, desc: 'Sell it on Kaasplaats (PC) for W 150 each.' }] : []),
        ...(state.metSchmatzel ? [{ icon: 'shoarma', name: 'Shoarma broodje', n: 1, desc: "Schmatzel's, on the house." }] : []),
      ] });
    return kitUI;
  }
  function openInv(mode = 'inv', note) { kitScreen().open(mode, note); invOpen = true; invMode = mode; }
  function closeInv() { if (kitUI) kitUI.close(); else invEl.style.display = 'none'; invOpen = false; }

  // ================================================================== RUN STATE
  const M = { active: false };
  // ================================================================== REMIX RAIDS (replayability)
  // An owned joint can be raided again: the Lampas restock it every market day. Each run is rolled from a seed
  // (level + market day), so a reload can't reroll it: non-boss Lampas swap spawn spots and weapons, some stay
  // home, loot crates sit at a random few of the level's spots, and one modifier changes the night.
  const REMIX_MODS = {
    normaal: { name: 'GEWONE AVOND', line: 'The Lampas crew restocked. Business as usual.', keep: [0.7, 0.9], pay: 1, w: 35 },
    stroom: { name: 'STROOMSTORING', line: 'Power cut. Listen for footsteps. Pay x1.3.', keep: [0.7, 0.9], pay: 1.3, dark: true, w: 20 },
    spits: { name: 'SPITSUUR', line: 'Rush hour: nobody has the evening off. Pay x1.5.', keep: [1, 1], pay: 1.5, guns: 0.15, w: 20 },
    kassa: { name: 'KASSA VOL', line: 'The till is full and they are armed for it. Pay x2.', keep: [0.8, 1], pay: 2, guns: 0.5, w: 10 },
    rustig: { name: 'RUSTIGE AVOND', line: 'A quiet night. Fewer Lampas crew, half pay.', keep: [0.45, 0.55], pay: 0.5, w: 15 }, // "Lampas" here becomes the joint's crew (facTip): "Fewer Lampas" on an Abdavissies joint (playtest 2026-12-14 s2 #5)
    nacht: { name: 'NACHTKLUS', line: 'Lights low, a skeleton crew. Take what you can carry and leave unseen.', keep: [0.4, 0.55], pay: 1, dark: true, w: 0 }, // heists only, never rolled
  };
  const rng32 = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const hashStr = (str) => { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
  let JOINT = null; // { act, k, gang }: the joint's place in its act (ctx.joint in main.js), for the gang ramp in js/specialists.js (R10)
  const SPX = createSpecialists({ THREE, rng32, hashStr, player, P, state, sfx, beep, popup, say, banner, particle, fireM, enemies, setFoeWeapon, cellAt, hurtPlayer, hitEnemy, alertNoise, smokeAt, hud: () => hud(), OX: () => OX, Z0: () => Z0, LV: () => LV, root: () => root, R: () => R, called: (e) => polStart(e) });
  function remixFor(id, day) { // what tonight's remix of a level is (deterministic per level and market day)
    const seed = hashStr(`${id}#${day}`), r = rng32(seed);
    let x = r() * Object.values(REMIX_MODS).reduce((a, m) => a + m.w, 0), mod = 'normaal';
    for (const [k, m] of Object.entries(REMIX_MODS)) { x -= m.w; if (x <= 0) { mod = k; break; } }
    return { seed, mod, day };
  }
  let REMIX = null;
  // ================================================================== NACHTKLUS (heist mode): sneak in at night, fill the bag, carry it to the
  // Oofmobiel, drive home with the haul. Being seen fills the alarm; a full alarm turns the night into a loud raid.
  // opts.heist: { title, day, cap (bag slots), cased (show sight cones), lockpick (quieter safe), safe, special: 'grill', onEnd(result) }
  // ================================================================== SPICE WAR (defend mode, the warehouse level): the attackers come in
  // waves through the entrances; a barricaded entrance's crew is rerouted and arrives late; only the oil drum you set
  // as a trap stays by the doors. The Naknikim hide under the mixing tables and get dragged off if a crew reaches them.
  // opts.defend: { faction, barricade: 'front' | 'bay' | 'side' | null, trap: same, names: [Naknik names], onEnd(result) }
  let DEF = null;
  const DS = { waves: [], wave: -1, nextT: 0, pending: [], naks: [], lost: 0, deadT: 0, over: false, barr: [], boxes: [], marks: [] };
  const DOOR_NAME = { front: 'the front shutter', bay: 'the loading bay', side: 'the side door' };
  const ENTRANCES = { front: { cells: [7, 15, 10, 15], drum: [11, 13] }, bay: { cells: [24, 15, 26, 15], drum: [23, 13] }, side: { cells: [29, 11, 29, 12], drum: [28, 12] } };
  const defEl = document.createElement('div'); defEl.id = 'nvDef';
  defEl.style.cssText = 'position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:6;display:none;font-family:"Press Start 2P",monospace;font-size:11px;color:#fff;text-shadow:2px 2px 0 #000;text-align:center;pointer-events:none';
  document.body.appendChild(defEl);
  function defendClear() {
    for (const b of DS.barr) { if (b.mesh) root.remove(b.mesh); if (b.s) b.s.off = true; if (b.cell) G[b.cell[1]][b.cell[0]] = b.cell[2] || '.'; }
    for (const n of DS.naks) root.remove(n.p);
    for (const e of DS.boxes || []) { if (e.userData.defBox) e.remove(e.userData.defBox); e.userData.defBox = null; }
    for (const k of DS.marks || []) root.remove(k.m);
    Object.assign(DS, { waves: [], wave: -1, nextT: 0, pending: [], naks: [], lost: 0, deadT: 0, over: false, barr: [], boxes: [], marks: [] });
  }
  function defendSetup() {
    defendClear(); if (!DEF) { defEl.style.display = 'none'; return; }
    for (const e of enemies) { const f = e.userData.foe; f.alive = false; e.visible = false; setFoeWeapon(e, null); }
    for (const [name, en] of Object.entries(ENTRANCES)) if (DEF.trap !== name) { // only the trapped door keeps its oil drum
      const k = en.drum[0] + ',' + en.drum[1], b = barrels.get(k); if (b) { barrels.delete(k); G[b.z][b.x] = '.'; b.s.off = true; root.remove(b.g); }
    }
    const bar = DEF.barricade && ENTRANCES[DEF.barricade];
    if (bar) { // stacked crates and pallets across the doorway: they block bullets, feet and pathing
      const [x0, z0, x1, z1] = bar.cells, m = lam({ color: 0x8a6a3a });
      for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.3, 0.95), m); mesh.position.set(OX + x + 0.5, 0.65, Z0 + z + 0.5); mesh.castShadow = true; root.add(mesh);
        DS.barr.push({ mesh, s: solidRun(x, x + 1, z, z + 1), cell: [x, z, G[z][x]] }); G[z][x] = 'C';
      }
    }
    // three waves: each entrance sends part of its crew every wave; the barricaded entrance's crew walks round, late
    // pressure by rank and crew (pt14 s2 #4: a rank-3 siege with 11 Naknikim was 10 foes, never 4 at once): 0-1 as before; 2 the barricaded crew all come and the last wave takes 2 hits;
    // 3 a 4th wave (LV.siegeCrew on: the reinforcements), the last two take 2 hits and the next wave walks in while one is still standing; 4 while two are, 2 hits from wave 2
    const pr = DS.pr = Math.min(4, (DEF.rank | 0) + Math.floor((DEF.naknik | 0) / 8)), crew = LV.siegeCrew || enemies.length, by = { front: [], bay: [], side: [] }, xtra = [];
    enemies.forEach((e, i) => { const r = e.userData.foe.room; if (i >= crew) xtra.push(i); else if (by[r]) by[r].push(i); }); // foe.spawn is [x, z, rot, weapon]: the entrance lives in foe.room (fix 2026-12-05: the waves were empty)
    for (let w = 0; w < 3; w++) {
      const now = [], late = [];
      for (const [name, list] of Object.entries(by)) list.forEach((i, k) => { if (k % 3 === w) (DEF.barricade === name ? late : now).push(i); });
      DS.waves.push({ now, late: pr >= 2 ? late : late.filter((i, k) => k % 2 === 0) }); // half of the barricaded crew gives up
    }
    if (pr >= 3 && xtra.length) { const now = [], late = []; for (const i of xtra) (DEF.barricade === enemies[i].userData.foe.room ? late : now).push(i); DS.waves.push({ now, late }); }
    const abd0 = (DEF.faction || '').toLowerCase().startsWith('abd'), nW = DS.waves.length;
    DS.tough = pr >= 4 ? 1 : pr >= 3 ? nW - 2 : pr >= 2 || abd0 ? nW - 1 : 99; // the first wave whose crew takes 2 hits
    const nakLook = LOOKS.naknik, spots = [[5, 6.9], [10, 6.9], [15, 10.9]], names = DEF.names || [];
    for (let k = 0; k < Math.min(3, DEF.naknik || 0); k++) {
      const p = makePerson({ ps2: nakLook, scale: 0.68 }); p.position.set(OX + spots[k][0], 0, Z0 + spots[k][1]); p.rotation.y = Math.PI; root.add(p);
      if (p.userData.body) p.userData.body.rotation.x = 0.5;
      DS.naks.push({ p, name: names[k] || 'a Naknik', lost: false, t: Math.random() * 4 });
    }
    DS.nextT = 6; // time to get in position
  }
  const doorOf = (f) => (DEF.barricade && f.room === DEF.barricade ? (ENTRANCES.front.cells === ENTRANCES[DEF.barricade].cells ? 'bay' : 'front') : f.room);
  function defendMark(door) { // a red flashing strip on the floor across the doorway a crew comes through (playtest 2026-12-10 B4: they came in unseen behind the touch buttons)
    if (!ENTRANCES[door] || DS.marks.some((k) => k.door === door && k.t > 1)) return;
    const [x0, z0, x1, z1] = ENTRANCES[door].cells, m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0 + 2, z1 - z0 + 2), new THREE.MeshBasicMaterial({ color: 0xff2a3a, transparent: true, opacity: 0.5, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(OX + (x0 + x1 + 1) / 2, 0.05, Z0 + (z0 + z1 + 1) / 2); root.add(m); DS.marks.push({ m, door, t: 5 });
  }
  function defendActivate(i) {
    const e = enemies[i], f = e.userData.foe, sp = f.spawn;
    f.alive = true; f.down = 0; e.visible = true;
    // each faction attacks its own way (per-act extras): the Noshgey send fietskoeriers (fast, 2 hits, orange delivery boxes),
    // the Abdavissies come better armed (bats become pistols, pistols become CZs) and their last wave takes 2 hits
    const fac = (DEF.faction || '').toLowerCase(), abd = fac.startsWith('abd'), nosh = fac.startsWith('nosh');
    const w0 = sp[3]; setFoeWeapon(e, abd ? ({ bat: 'makarov', makarov: 'cz' })[w0] || w0 : w0);
    if (nosh) { f.hp = Math.max(f.hp, 2); f.spdX = 1.45; if (!e.userData.defBox) { const bx = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.44, 0.3), lam({ color: 0xe8862c })); bx.position.set(0, 1.2, -0.26); e.add(bx); e.userData.defBox = bx; DS.boxes.push(e); } }
    if (DS.wave >= DS.tough) f.hp = Math.max(f.hp, 2);
    if (DEF.barricade && f.room === DEF.barricade) { const alt = ENTRANCES.front.cells === ENTRANCES[DEF.barricade].cells ? 'bay' : 'front'; const c = ENTRANCES[alt].cells; e.position.set(OX + c[0] + 1, 0, Z0 + c[1] + 3); }
    f.state = 'search'; f.sx = OX + 10; f.sz = Z0 + 8; f.searchT = -20; f.path = null; f.wary = true;
    f.defT = 6; defendMark(doorOf(f)); hud(); // an edge arrow for each new arrival while he walks in (dirTick), and the HUD's LEFT count right away: it read 0 with three inside (B4)
  }
  function defendTick(dt) {
    if (!DEF || DS.over) return;
    if (P.dead) { DS.deadT += dt; return; } // the death screen asks: try the siege again from wave 1, or give up the warehouse (playtest 2026-12-10 B4: it was lost on the first death)
    if (DS.nextT > 0) { DS.nextT -= dt; if (DS.nextT <= 0) { DS.wave++; const w = DS.waves[DS.wave]; { const fc = (DEF.faction || '').toLowerCase(), first = fc.startsWith('nosh') ? 'Fietskoeriers! They ride fast and take two hits.' : fc.startsWith('abd') ? 'Smugglers with real guns. Stay behind cover.' : 'Here they come.'; const doors = [...new Set(w.now.map((i) => doorOf(enemies[i].userData.foe)))].map((d) => DOOR_NAME[d]).filter(Boolean); banner(`WAVE ${DS.wave + 1} OF ${DS.waves.length}`, (DS.wave === 0 ? first : DS.wave >= DS.tough ? (DS.wave === DS.waves.length - 1 ? 'The heavies. Two hits each.' : 'Two hits each now. Hold on.') : 'More of them. Hold on.') + (doors.length ? ` In through ${doors.join(' and ')}.` : ''), 3); } const door0 = (DS.wave === 0 || DS.wave >= 3) && w.now.length ? doorOf(enemies[w.now[0]].userData.foe) : null; for (const i of w.now) { const d = doorOf(enemies[i].userData.foe); if (door0 && d !== door0) DS.pending.push({ i, t: 4 }); else defendActivate(i); } for (const i of w.late) DS.pending.push({ i, t: 8 }); } } // wave 1 comes one door at a time, the second 4 s later: three guns at once from two doors took Eddy 3 to 1 hp in 4 s on the tablet (B4)
    for (const p of DS.pending) { p.t -= dt; if (p.t <= 0) { defendActivate(p.i); p.done = true; } }
    DS.pending = DS.pending.filter((p) => !p.done);
    for (const k of DS.marks) if (k.t > 0) { k.t -= dt; k.m.material.opacity = k.t > 0 ? 0.3 + 0.3 * Math.sin(R.time * 10) : 0; k.m.visible = k.t > 0; }
    for (const n of DS.naks) { // a crew that reaches a hiding Naknik drags him off
      if (n.lost) continue;
      n.t -= dt; if (n.t <= 0) { n.t = 5 + Math.random() * 5; if (DS.wave >= 0) popup(n.p.position, ['BOSS! HELP!', 'I AM NOT HERE!', 'MAMA!', '(hides harder)'][Math.floor(Math.random() * 4)], '#a9c46a'); }
      for (const e of enemies) { const f = e.userData.foe; if (!f.alive || f.down > 0 || !e.visible) continue;
        if (Math.hypot(e.position.x - n.p.position.x, e.position.z - n.p.position.z) < 1.1) { n.lost = true; n.p.visible = false; DS.lost++; popup(n.p.position, `THEY GRABBED ${n.name.toUpperCase()}!`, '#ff2a3a', true); sfx('alert'); break; } }
    }
    if (DS.wave >= 0 && DS.nextT <= 0 && !DS.pending.length && enemies.filter((e) => e.userData.foe.alive && e.visible).length <= (DS.wave < DS.waves.length - 1 ? Math.max(0, DS.pr - 2) : 0)) {
      if (DS.wave < DS.waves.length - 1) DS.nextT = 4; else defendEnd(true);
    }
    const safe = DS.naks.filter((n) => !n.lost).length;
    defEl.style.display = 'block';
    defEl.innerHTML = `${document.body.classList.contains('touch') ? '' : 'SPICE WAR · '}${DS.wave < 0 ? 'GET READY' : `WAVE ${DS.wave + 1}/${DS.waves.length}`}<div style="margin-top:6px;color:#a9c46a">${DS.naks.length ? `NAKNIKIM SAFE ${safe}/${DS.naks.length}` : 'NO NAKNIKIM TO PROTECT'}</div>`;
  }
  function defendEnd(win) {
    if (DS.over) return; DS.over = true;
    const res = { win, lost: DS.lost, kills: R.kills, faction: DEF.faction };
    if (win) { banner('THE WAREHOUSE HELD', DS.lost ? `But they got ${DS.lost} Naknik(im).` : 'Not a single Naknik lost.', 3); sfx('cash'); }
    const done = DEF.onEnd; setTimeout(() => { exit(); if (done) setTimeout(() => done(res), 600); }, win ? 2200 : 300);
  }
  let HEIST = null;
  const HS = { bag: [], banked: [], cash: 0, alarm: 0, loud: false, safe: null, special: null, cones: [], pick: 0, fuse: null, bugs: [], torches: [], dark: false, kos: 0, lit: 1, fixT: 0, failed: false };
  const coneM = (c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide, vertexColors: true }); // the same soft fading fan as the raid cones (2026-12-24)
  const CONE_C = { idle: 0xfff1d0, search: 0xffa040, chase: 0xff5a40 };
  // ================================================================== NIGHT RAIDS (2026-11-29): a level with def.night is a normal raid in the dark.
  // Cousin Shooki cut the wires: no power all night, every Lampas carries a torch, and a torch is how they see. Outside the
  // beam they only notice Eddy when he bumps into them (or stands on something lit); N switches the night-vision goggles on.
  const NIGHT = () => !!(M.active && LV && LV.night && !HEIST);
  // STOREYS (2026-11-29): a level with def.storeys is a building of several storeys laid out north of each other on the one grid,
  // joined by stairwells (walkable, so the Lampas can follow). Only the storey Eddy is on is drawn: two clipping planes across
  // the world at the stairwells' middle hide the rest (renderer clipping, set around the scene's own render only, so the
  // post-processing passes are untouched). def.storeys: [{ name, sub, from, to }] in grid rows, top floor first.
  const clipLo = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), clipHi = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0), CLIP = [clipLo, clipHi];
  let storey = -1;
  { const pb = scene.onBeforeRender, pa = scene.onAfterRender;
    scene.onBeforeRender = function (r, ...a) { if (pb) pb.call(this, r, ...a); r.clippingPlanes = storey >= 0 && M.active ? CLIP : []; };
    scene.onAfterRender = function (r, ...a) { if (pa) pa.call(this, r, ...a); r.clippingPlanes = []; }; }
  function storeyTick() {
    if (!M.active || !LV.storeys) { storey = -1; return; }
    const row = player.position.z - Z0, F = LV.storeys, cur = F[storey];
    if (cur && row >= cur.from - 0.35 && row <= cur.to + 0.35) return; // a little give at the stairwell's middle
    const k = F.findIndex((f) => row >= f.from && row < f.to); if (k < 0) return;
    const first = storey < 0; storey = k; const f = F[k];
    clipLo.constant = -(Z0 + f.from); clipHi.constant = Number.isFinite(f.to) ? Z0 + f.to : 1e6;
    if (!first) { banner(f.name, f.sub || '', 1.6); beep(392, 0.07, 'triangle', 0.04); setTimeout(() => beep(523, 0.09, 'triangle', 0.04), 90); }
  }
  function nightSetup() {
    kMax = Math.max(0.01, ...lights.map(([, k]) => k));
    makeTorches();
    setTimeout(() => { if (NIGHT() && !HS.dark) { HS.dark = true; setPower(true); } }, 0);
  }
  function nightSight(e, f, ang) { // how far a Lampas sees Eddy in the dark: down his torch beam, or Eddy lit up, or a bump
    if (f.torch && Math.abs(angDiff(e.rotation.y, ang)) < TORCH_A) return TORCH_R;
    return HS.lit > 0.9 ? EASY.vision : 1.4;
  }
  // De Grote Kraak, the bank (js/levels/goudbank.js, HEIST.gold): one gold bar fills both hands. He walks at GOLD_V, holds no weapon, and
  // firing drops the bar with a bang; the next shot is his own
  const bagCap = () => (HEIST.gold ? 1 : (HEIST.cap || 3) + sk('slBag')), GOLD_V = 0.6, DOEK_V = 0.85, goldOn = () => !!(HEIST && HEIST.gold && HS.bag.includes('crate'));
  let goldMesh = null, goldL = null, goldSlot = 1, doekMesh = null; // doekMesh: the painting on his back
  function goldTake(l) { goldL = l; goldSlot = P.useBat ? -1 : P.slot; holster(); syncHeld(); held.nade = false; hud(); }
  function goldDrop(why) { // back on the floor where he stands, and his weapon back in his hand
    if (!goldOn()) return false; HS.bag.length = 0; const l = goldL || lootCrates.find((x) => x.taken); goldL = null;
    if (l) { const a = player.rotation.y; l.taken = false; l.c.position.x = l.glow.position.x = player.position.x + Math.sin(a) * 0.35; l.c.position.z = l.glow.position.z = player.position.z + Math.cos(a) * 0.35; l.c.visible = l.glow.visible = true; }
    goldBack(); beep(140, 0.12, 'square', 0.07); beep(1240, 0.35, 'triangle', 0.05); popup(player.position, why || 'KLANG! THE GOLD IS ON THE FLOOR', '#ffd23a', true); alertNoise(player.position, 7); if (!HS.loud) heistAlarm(6); heistHud(); return true;
  }
  function goldBack() { if (goldSlot < 0 && P.melee) { P.slot = 1; P.useBat = true; } else if (goldSlot > 1 && P.guns[goldSlot - 2]) P.slot = goldSlot; goldSlot = 1; syncHeld(); P.fireT = Math.max(P.fireT, 0.35); hud(); }
  function goldTick() { const on = goldOn() && M.active && !P.dead; if (on && !goldMesh) { goldMesh = new THREE.Mesh(goldG, goldM); goldMesh.position.set(0, 1.0, 0.42); goldMesh.userData.kit = true; } if (goldMesh && on !== !!goldMesh.parent) { if (on) player.add(goldMesh); else player.remove(goldMesh); }
    const dk = !!HEIST && M.active && !P.dead && HS.bag.includes('doek'); if (dk && !doekMesh) { doekMesh = museumArt(THREE, canvasTex).one('opa', 0.72); doekMesh.position.set(0, 1.12, -0.3); doekMesh.rotation.set(0, Math.PI, 0); doekMesh.userData.kit = true; } if (doekMesh && dk !== !!doekMesh.parent) { if (dk) player.add(doekMesh); else player.remove(doekMesh); } }
  // De Grote Kraak (js/kraak.js): his Naknikim at their posts
  const CREWP = createPosts({ THREE, player, HS, popup, toast, say, beep, sfx: (...x) => sfx(...x), banner: (...x) => banner(...x), LV: () => LV, root: () => root, van: () => van, at: (x, z) => L(x, z), active: () => M.active && !!HEIST, dead: () => P.dead, arriving: () => !!ARR,
    path, animate, setPower: (off) => setPower(off), get crateM() { return LV && LV.lootLook === 'doek' ? museumArt(THREE, canvasTex).mat : LV && LV.lootWord ? goldM : crateM; }, key: (i) => (inputMode() === 'pad' ? ['◀', '▶'] : ['Z', 'X'])[i], vanSolid: (x0, x1) => { if (vanS) { vanS.minx = OX + x0; vanS.maxx = OX + x1; } },
    makeNaknik: () => { const g = makePerson({ ps2: LOOKS.naknik, scale: 0.68 }); scene.remove(g); g.userData.bubble = bubble(); g.add(g.userData.bubble); g.userData.bubble.position.set(0, 2.6, 0); return g; },
    nearestGuard: (p) => { let b = null, bd = 1e9; for (const e of enemies) { const f = e.userData.foe; if (!f.alive || f.down > 0 || f.state === 'chase' || !e.visible) continue; const d = e.position.distanceTo(p); if (d < bd) { bd = d; b = e; } } return b; },
    cratesNear: (p, r) => cratesNear(p, r), takeFor: (p) => { const out = HS.bag.filter((x) => x !== '-'), n = HEIST.gold ? 2 - out.length : bagCap(), had = goldOn(); HS.bag.length = 0; if (had) { goldL = null; goldBack(); } for (const l of cratesNear(p, 6).slice(0, n)) { l.taken = true; l.c.visible = l.glow.visible = false; out.push('crate'); } heistHud(); return out; },
    bust: () => { HS.bag.length = 0; goldL = null; HS.died = HS.bust = true; banner('GESNAPT', 'The politie walks in. Whatever is in the van drives off without you.', 3.4); P.dead = false; setTimeout(() => { if (M.active && HEIST) heistVan(); }, 1600); } });
  const clamped = () => !!(HEIST && LV.clamp && HS.loud); // the museum: with the bell on, steel clamps hold every small painting to the wall. Great-great-grandfather hangs on a nail
  const cratesNear = (p, r) => (clamped() ? [] : lootCrates).filter((l) => !l.taken && Math.hypot(l.c.position.x - p.x, l.c.position.z - p.z) < r && roomOf(l.c.position.x, l.c.position.z) === roomOf(p.x, p.z)).sort((a, b) => a.c.position.distanceTo(p) - b.c.position.distanceTo(p));
  function heistSetup() {
    for (const c of HS.cones) root.remove(c); HS.cones.length = 0;
    if (HS.safe) root.remove(HS.safe.g); if (HS.special) root.remove(HS.special.g); for (const dc of HS.docs || []) root.remove(dc.g);
    stealthClear();
    Object.assign(HS, { bag: [], banked: [], cash: 0, alarm: 0, loud: false, safe: null, special: null, pick: 0, quietShots: 0, kos: 0, lit: 1, fixT: 0, failed: false, died: false, spook: false, bust: false });
    goldL = null; goldSlot = 1; goldTick(); if (levelNight) levelNight(HEIST); CREWP.setup(HEIST);
    nightVision(false); spySuit(!!HEIST); storey = -1;
    if (!HEIST) { if (NIGHT()) nightSetup(); return; }
    stealthSetup();
    if (HEIST.cased) for (const e of enemies) {
      const geo = fanGeo(EASY.vision, EASY.cone, 20);
      const m = new THREE.Mesh(geo, coneM(CONE_C.idle)); m.position.y = 0.05; m.userData.e = e; root.add(m); HS.cones.push(m);
    }
    if (HEIST.special === 'grill' && lootCrates.length) { // Dad's old döner grill, where the first crate would be
      const l = lootCrates[0]; l.taken = true; l.c.visible = l.glow.visible = false;
      const g = new THREE.Group(); g.position.set(l.c.position.x, 0, l.c.position.z);
      const steel = new THREE.MeshStandardMaterial({ color: 0x9aa0a8, metalness: 0.7, roughness: 0.35 });
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 0.5), steel); base.position.y = 0.25; g.add(base);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.9, 0.08), steel); back.position.set(0, 0.95, -0.21); g.add(back);
      const spit = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.7, 10), new THREE.MeshLambertMaterial({ color: 0x8a4a22 })); spit.position.set(0, 0.95, 0); g.add(spit);
      const glow = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.66, 24), new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.7 })); glow.rotation.x = -Math.PI / 2; glow.position.y = 0.04; g.add(glow);
      root.add(g); HS.special = { g, glow, taken: false };
    }
    if (HEIST.special === 'book') { // the faction's recipe book on a lectern by the boss (or the last crate's spot)
      const b = enemies.find((e) => e.userData.foe.boss), src = b ? b.userData.foe.spawn : (LV.loot && LV.loot.at(-1)) || LV.start;
      const sp = freeNear(src[0], src[1]), g = new THREE.Group(); g.position.copy(L(sp[0] + 0.5, sp[1] + 0.5));
      const stand = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.75, 0.4), lam({ color: 0x5a3a22 })); stand.position.y = 0.375; g.add(stand);
      const cover = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.07, 0.26), lam({ color: 0xa8321e, emissive: 0x2a0800 })); cover.position.y = 0.79; cover.rotation.y = 0.3; g.add(cover);
      const pages = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.05, 0.23), lam({ color: 0xf2ead8 })); pages.position.y = 0.8; pages.rotation.y = 0.3; g.add(pages);
      const glow = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.6, 24), new THREE.MeshBasicMaterial({ color: 0xe8a33d, transparent: true, opacity: 0.7 })); glow.rotation.x = -Math.PI / 2; glow.position.y = 0.04; g.add(glow);
      root.add(g); HS.special = { g, glow, taken: false, kind: 'book' };
    }
    if (LV.special) { // the museum: great-great-grandfather on his nail (js/levels/kruidmuseum.js)
      const g = new THREE.Group(), m = museumArt(THREE, canvasTex).one('opa', 0.95); g.position.copy(L(LV.special[0], LV.special[1])); m.position.set(0, 1.22, -(LV.special[1] % 1) + 0.02); g.add(m);
      const glow = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.66, 24), new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.7 })); glow.rotation.x = -Math.PI / 2; glow.position.y = 0.04; g.add(glow);
      root.add(g); HS.special = { g, glow, taken: false, kind: 'doek' };
    }
    HS.docs = [];
    if (HEIST.docs) for (const dc of HEIST.docs) { // the Blokaas break-in: their paperwork, one folder each
      let at = LV.docs && LV.docs[dc.id]; if (!at) { const b = enemies.find((e) => e.userData.foe.boss), src = b ? b.userData.foe.spawn : (LV.loot && LV.loot.at(-1)) || LV.start, f = freeNear(src[0], src[1]); at = [f[0] + 0.5, f[1] + 0.5]; } // a joint without a spot of its own (the auction's floor plan, js/kraak.js): by the boss
      const g = new THREE.Group(); g.position.copy(L(at[0], at[1]));
      const stand = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.78, 0.42), lam({ color: 0x8a8e92 })); stand.position.y = 0.39; g.add(stand);
      const folder = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.06, 0.38), lam({ color: dc.col || 0x2a5aa0, emissive: 0x0a0a14 })); folder.position.y = 0.81; folder.rotation.y = 0.25; g.add(folder);
      const paper = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.02, 0.34), lam({ color: 0xf4f0e4 })); paper.position.y = 0.85; paper.rotation.y = 0.25; g.add(paper);
      const glow = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.6, 24), new THREE.MeshBasicMaterial({ color: 0xcbb8ec, transparent: true, opacity: 0.7 })); glow.rotation.x = -Math.PI / 2; glow.position.y = 0.04; g.add(glow);
      root.add(g); HS.docs.push({ ...dc, g, glow, taken: false });
    }
    if (HEIST.safe) { // a safe in the boss's room (or by the last crate)
      const b = enemies.find((e) => e.userData.foe.boss), src = b ? b.userData.foe.spawn : (LV.loot && LV.loot.at(-1)) || LV.start;
      const g = new THREE.Group(); g.position.set(OX + src[0] + 0.6, 0, Z0 + src[1] + 0.6);
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.7, 0.55), new THREE.MeshStandardMaterial({ color: 0x3a3e44, metalness: 0.6, roughness: 0.4 })); box.position.y = 0.35; g.add(box);
      const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.04, 14), new THREE.MeshStandardMaterial({ color: 0xd8b04a, metalness: 0.8 })); dial.rotation.x = Math.PI / 2; dial.position.set(0, 0.42, 0.29); g.add(dial);
      root.add(g); HS.safe = { g, open: false };
    }
  }
  // night vision: a green phosphor scope. The whole picture goes monochrome green, a round eyepiece mask with a soft
  // edge, heavy scanlines, grain and a faint range reticle; the scene lights come up so the dark rooms read.
  const nvEl = document.createElement('div');
  nvEl.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:4;display:none';
  nvEl.innerHTML = '<div style="position:absolute;inset:0;background:radial-gradient(circle at 50% 50%, rgba(0,0,0,0) 0, rgba(0,0,0,0) 40%, rgba(0,12,2,.55) 52%, rgba(0,6,0,.97) 62%)"></div>'
    + '<div style="position:absolute;inset:0;background:repeating-linear-gradient(0deg, rgba(0,0,0,.32) 0 1px, transparent 1px 3px)"></div>'
    + '<div style="position:absolute;left:50%;top:50%;width:46vmin;height:46vmin;transform:translate(-50%,-50%);border:1px solid rgba(140,255,150,.25);border-radius:50%"></div>'
    + '<div style="position:absolute;left:50%;top:50%;width:62vmin;height:1px;transform:translate(-50%,-50%);background:linear-gradient(90deg, transparent, rgba(140,255,150,.35) 20%, transparent 46%, transparent 54%, rgba(140,255,150,.35) 80%, transparent)"></div>'
    + '<div style="position:absolute;left:50%;top:50%;width:1px;height:62vmin;transform:translate(-50%,-50%);background:linear-gradient(180deg, transparent, rgba(140,255,150,.35) 20%, transparent 46%, transparent 54%, rgba(140,255,150,.35) 80%, transparent)"></div>'
    + '<div class="nvtxt" style="position:absolute;left:50%;bottom:10vh;transform:translateX(-50%);font:11px \'Press Start 2P\',monospace;color:#8cff96;text-shadow:0 0 6px #2aff4a;letter-spacing:2px">NV · GAIN 4.0 · KAASLAND</div>';
  document.body.appendChild(nvEl);
  let nvOn = false, nvSave = null;
  function nightVision(on) {
    if (on === nvOn) return; nvOn = on; nvEl.style.display = on ? 'block' : 'none';
    const cv = document.querySelector('canvas'); if (cv) cv.style.filter = on ? 'grayscale(1) sepia(1) hue-rotate(58deg) saturate(5) brightness(1.18) contrast(1.4)' : '';
    if (on) { nvSave = { hemi: hemi.intensity, sun: sun.intensity, hc: hemi.color.clone(), gc: hemi.groundColor.clone() }; hemi.intensity = Math.max(1.4, hemi.intensity * 4); sun.intensity = Math.max(0.6, sun.intensity * 2); hemi.color.set(0x9aff9a); hemi.groundColor.set(0x1a4a1a); beep(1800, 0.05, 'sine', 0.03); beep(2400, 0.08, 'sine', 0.02); }
    else if (nvSave) { hemi.intensity = nvSave.hemi; sun.intensity = nvSave.sun; hemi.color.copy(nvSave.hc); hemi.groundColor.copy(nvSave.gc); nvSave = null; }
  }
  const nvKit = () => M.active && ((HEIST && HEIST.nv) || (NIGHT() && state.gear.nvg));
  addEventListener('keydown', (ev) => { // N: the goggles (capture phase, so main.js doesn't toggle the music as well)
    if (ev.code !== 'KeyN' || !nvKit() || state.inPC || state.inDialogue) return; ev.stopImmediatePropagation(); ev.preventDefault(); if (ev.repeat) return;
    nightVision(!nvOn); popup(player.position, nvOn ? 'NIGHT VISION ON' : 'NIGHT VISION OFF', '#6eff7a'); hud(); }, true);
  let suit = null;
  function spySuit(on) { // Eddy's Nachtklus outfit: everything goes tactical charcoal, with green goggle lenses on his head
    const u = player.userData;
    if (on && !suit) {
      suit = { mats: [] };
      (u.body || player).traverse((o) => { if (o.isMesh && o.material && o.material.color && !o.userData.spyGear) { const ms = Array.isArray(o.material) ? o.material : [o.material]; for (const m of ms) if (m.color) { suit.mats.push([m, m.color.clone()]); m.color.multiply(new THREE.Color(0x3a3e46)); } } });
      const g = new THREE.Group(); g.userData.spyGear = true;
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.016, 6, 18), new THREE.MeshLambertMaterial({ color: 0x15171a })); strap.rotation.x = Math.PI / 2; strap.userData.spyGear = true; g.add(strap);
      const lensM = new THREE.MeshBasicMaterial({ color: 0x6aff7a });
      for (const sx of [-0.045, 0.045]) {
        const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.034, 0.07, 10), new THREE.MeshLambertMaterial({ color: 0x1a1c20 })); tube.rotation.x = Math.PI / 2; tube.position.set(sx, 0, 0.14); tube.userData.spyGear = true; g.add(tube);
        const lens = new THREE.Mesh(new THREE.CircleGeometry(0.03, 12), lensM); lens.position.set(sx, 0, 0.177); lens.userData.spyGear = true; g.add(lens);
        const glow = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshBasicMaterial({ color: 0x4aff5a, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending })); glow.position.set(sx, 0.02, 0.19); glow.userData.spyGear = true; g.add(glow);
      }
      g.position.set(0, 0.06, 0); (u.head || player).add(g); suit.gear = g;
    } else if (!on && suit) {
      for (const [m, c] of suit.mats) m.color.copy(c);
      if (suit.gear && suit.gear.parent) suit.gear.parent.remove(suit.gear); suit = null;
    }
  }
  function heistAlarm(n, why) {
    if (!HEIST || HS.loud) return;
    if (HEIST.kind === 'kraak' && n < 90) n *= HEIST.gold ? 0.7 : 0.85; // (with a gold bar he can't run out of a beam) the flower trains are loud: De Grote Kraak forgives a glance (balance runs, docs/decisions.md)
    HS.alarm = Math.min(100, HS.alarm + n * Math.max(0.5, 1 - sk('slAlarm'))); // Sluipen: the alarm rises slower (js/vaardigheden.js)
    if (HS.alarm >= 100 && sk('slSpook') && !HS.spook) { HS.spook = true; HS.alarm = 99; popup(player.position, 'SPOOK! NOT THIS TIME', '#9fb0d8', true); return; } // perk Spook: once a Nachtklus
    if (HS.alarm >= 100) {
      HS.loud = true; if (HEIST.kind === 'blokaas') { HS.failed = true; banner('GESNAPT', 'Hans has the exact time written down and Conny is on the phone. Run for the Oofmobiel with what you have.', 3.8); } else if (HEIST.kind === 'spook') { HS.failed = true; banner('CONTRACT BLOWN', 'A ghost contract dies with the alarm. Get out: whatever you carry still sells.', 3.5); } else if (HEIST.kind !== 'kraak') banner('ALARM!', "They know you're here. It's a loud raid now: grab what you can and get to the van.", 3.5); sfx('alert');
      if (clamped()) for (const l of lootCrates) l.glow.visible = false;
      if (HS.dark && HS.fuse && HS.fuse.cut && !HEIST.blackout) powerBack('THE LIGHTS COME BACK ON');
      for (const e of enemies) { const f = e.userData.foe; if (HEIST.kind === 'kraak' && e.position.distanceTo(player.position) > 16) { f.wary = true; continue; } /* the hall is big: the far guards stay at their doors, wide awake */ if (f.alive && f.down <= 0 && f.state !== 'chase') { f.state = 'search'; f.sx = player.position.x; f.sz = player.position.z; f.searchT = 0; f.path = null; } }
    } else if (why) popup(player.position, why, '#ff7a1a');
  }
  function heistTick(dt) {
    if (!HEIST) { if (NIGHT()) stealthTick(dt); return; }
    let chased = false;
    for (const c of HS.cones) {
      const e = c.userData.e, f = e.userData.foe; c.visible = e.visible && f.alive && f.down <= 0; if (!c.visible) continue;
      c.position.x = e.position.x; c.position.z = e.position.z; c.rotation.y = e.rotation.y; c.material.color.setHex(CONE_C[f.state] || CONE_C.idle);
    }
    for (const e of enemies) { const f = e.userData.foe; if (f.alive && f.down <= 0 && f.state === 'chase') chased = true; }
    if (chased) heistAlarm(dt * 22); else if (!HS.loud) HS.alarm = Math.max(0, HS.alarm - dt * 2 * (1 + sk('slCool')));
    stealthTick(dt); CREWP.tick(dt); goldTick();
    if (HS.special && !HS.special.taken) HS.special.glow.material.opacity = 0.4 + Math.sin(performance.now() * 0.006) * 0.3;
    for (const dc of HS.docs || []) if (!dc.taken) dc.glow.material.opacity = 0.4 + Math.sin(performance.now() * 0.006 + dc.g.position.x) * 0.3;
    factionTick();
    heistHud();
  }
  const heistEl = document.createElement('div'); heistEl.id = 'nvHeist';
  heistEl.style.cssText = 'position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:6;display:none;font-family:"Press Start 2P",monospace;font-size:11px;color:#fff;text-shadow:2px 2px 0 #000;text-align:center;pointer-events:none';
  { const st = document.createElement('style'); st.textContent = 'body:not(.touch) #nvHeist{top:46px!important}'; document.head.appendChild(st); } // below the threat pill on a PC (playtest 2026-11-28)
  document.body.appendChild(heistEl);
  function heistHud() {
    if (!HEIST || !M.active) { heistEl.style.display = 'none'; return; }
    const a = Math.round(HS.alarm), col = HS.loud ? '#ff2a3a' : a > 60 ? '#e8862c' : '#f2c14e';
    heistEl.style.display = 'block';
    const lit = HS.lit, dk = lit < 0.4, md = lit < 0.7;
    const gem = HS.loud ? '' : `<div class="hgem" style="margin-top:6px;color:${dk ? '#9fb0d8' : md ? '#e8c27a' : '#fff2b0'}"><span style="display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:6px;vertical-align:-1px;background:${dk ? '#1c2440' : md ? '#a8742a' : '#ffe27a'};box-shadow:0 0 ${Math.round(lit * 12)}px ${dk ? '#000' : '#ffd23a'}"></span>${dk ? 'IN THE SHADOWS' : md ? 'HALF-LIT' : 'IN THE LIGHT'}</div>`;
    const job = stealthJobLine();
    // (phones: js/input.js stackLeft() places this strip, 2026-11-28 phone pass)
    const bagN = HS.bag.filter((x) => x !== '-' && !String(x).startsWith('doc:')).length + (HS.bag.includes('grill') || HS.bag.includes('doek') ? bagCap() - 1 : 0); // paperwork never fills the bag
    const loudTxt = HS.failed ? (HEIST.kind === 'spook' ? 'CONTRACT BLOWN' : HEIST.kind === 'blokaas' ? 'GESNAPT' : 'ALARM!') : 'ALARM!';
    const tab = document.body.classList.contains('touch') && innerWidth > 820 && innerHeight > 500; // a tablet: one slim block at the top centre, the title once (playtest 2026-12-10 U1)
    heistEl.innerHTML = `${tab ? '' : `${HEIST.kind === 'kraak' ? 'DE GROTE KRAAK' : `NACHTKLUS · ${HEIST.title || ''}`}`}<div class="hbar" style="margin:${tab ? 0 : 6}px auto 0;width:220px;height:10px;border:2px solid #000;background:#1e140c"><div style="height:100%;width:${a}%;background:${col}"></div></div><div style="margin-top:4px;color:${col}${tab ? ';display:inline' : ''}">${HS.loud ? loudTxt : 'ALARM ' + a + '%'}</div>${tab ? '<span> · </span>' : ''}<div style="margin-top:6px;color:#ffd23a${tab ? ';display:inline' : ''}">${HEIST.gold ? (bagN ? 'GOLD IN YOUR HANDS' : 'HANDS FREE') : `BAG ${bagN}/${bagCap()}`} · IN THE VAN ${HS.banked.length}${HS.cash ? ' · CASH W ' + HS.cash : ''}</div>${job ? `<div style="margin-top:6px;color:#e8c27a">${job}</div>` : ''}${gem}`;
  }
  function heistGrab() { // E near the special item, a crate or the safe
    { const m = CREWP.fetch(); if (m) { CREWP.send(m); return true; } } // the alarm: get him out first
    if (stealthUse()) return true; // takedown, bug, fuse box first: E near a dropped gun must not pick it up instead
    { const ft = factionTarget(); if (ft) { ft.act(); return true; } } // seeds, keys, the smuggler's chest
    const near = (o, r = 1.2) => Math.hypot(o.position.x - player.position.x, o.position.z - player.position.z) < r;
    const cap = bagCap();
    if (HS.special && !HS.special.kind && !HS.special.taken && near(HS.special.g, 1.3)) {
      if (HS.bag.length) { toast('TOO HEAVY', "Dad's grill takes both hands. Take the bag to the Oofmobiel first.", 2.5); return true; }
      HS.special.taken = true; HS.special.g.visible = false; HS.bag.push('grill'); for (let k = 1; k < cap; k++) HS.bag.push('-');
      popup(player.position, "DAD'S OLD GRILL!", '#ffd23a', true); sfx('pick'); heistAlarm(8, 'CLANK!'); alertNoise(player.position, 3); return true;
    }
    if (HS.special && HS.special.kind === 'doek' && !HS.special.taken && near(HS.special.g, 1.3)) {
      if (HS.bag.some((x) => !String(x).startsWith('doc:'))) { toast('HE TAKES BOTH ARMS', 'Take what is in the bag to the Oofmobiel first. Then come back for great-great-grandfather.', 2.8); return true; }
      HS.special.taken = true; HS.special.g.visible = false; HS.bag.push('doek'); for (let k = 1; k < cap; k++) HS.bag.push('-');
      banner('HE COMES HOME', 'To the van, before the watchman misses him.', 3.6); sfx('pick'); alertNoise(player.position, 2); return true;
    }
    if (HS.special && HS.special.kind === 'book' && !HS.special.taken && near(HS.special.g, 1.3)) {
      if (HS.bag.length >= cap) { toast('BAG FULL', 'Empty the bag in the Oofmobiel first.', 2.2); return true; }
      HS.special.taken = true; HS.special.g.visible = false; HS.bag.push('book');
      popup(player.position, 'THE RECIPE BOOK!', '#ffd23a', true); sfx('pick'); return true;
    }
    for (const dc of HS.docs || []) if (!dc.taken && near(dc.g, 1.3)) { // paperwork is light: it never fills the bag
      dc.taken = true; dc.g.visible = false; HS.bag.push('doc:' + dc.id); popup(player.position, dc.name.toUpperCase(), '#cbb8ec', true); sfx('pick'); alertNoise(player.position, 1); return true;
    }
    for (const l of lootCrates) if (!l.taken && near(l.c, CRATE_R)) {
      if (clamped()) { toast('KLIK', 'A steel clamp. With the bell on nothing comes off the wall any more, except what hangs on a nail.', 2.6); return true; }
      if (HEIST.gold && goldOn()) { toast('BOTH HANDS ARE FULL', touchWords('One bar at a time. Carry it to the Oofmobiel, or fire to drop it.'), 2.2); return true; }
      if (HS.bag.filter((x) => !String(x).startsWith('doc:')).length >= cap) { toast('BAG FULL', 'Carry it out to the Oofmobiel, then come back for more.', 2.2); return true; }
      l.taken = true; l.c.visible = l.glow.visible = false; HS.bag.push('crate'); if (HEIST.gold) { goldTake(l); popup(player.position, 'A GOLD BAR · BOTH HANDS FULL', '#ffd23a', true); alertNoise(player.position, 2); } else popup(player.position, LV.lootLook === 'doek' ? '+1 PAINTING' : '+1 CRATE (HOT)', '#ffd23a'); sfx('pick'); return true;
    }
    if (HS.safe && !HS.safe.open && near(HS.safe.g, 1.4)) {
      HS.pick += Math.round((HEIST.lockpick ? 34 : 25) * (1 + sk('slPick'))); alertNoise(player.position, (HEIST.lockpick ? 1.2 : 3) * (1 - sk('slPick'))); beep(1200 + HS.pick * 4, 0.03, 'square', 0.03);
      if (HS.pick >= 100) { HS.safe.open = true; const cash = (300 + Math.round(Math.random() * 12) * 50) * MX * (HEIST.cashX || 1) * (1 + sk('slCash')); HS.cash += cash; popup(player.position, `SAFE OPEN · W ${cash}`, '#ffd23a', true); sfx('cash'); }
      else popup(player.position, `CRACKING ${Math.min(99, HS.pick)}%`, '#e8a33d');
      return true;
    }
    return false;
  }
  function heistVan() { // at the Oofmobiel: stash the bag, or drive home with the haul
    const inBag = HS.bag.filter((x) => x !== '-');
    if (inBag.length) { const g = goldOn(); HS.banked.push(...inBag); HS.bag.length = 0; if (g) { goldL = null; goldBack(); } toast('IN THE VAN', `Stashed. ${HS.banked.length} item(s) in the Oofmobiel. Go back for more, or drive home.`, 2.5); sfx('pick'); heistHud(); return; }
    if (HEIST.kind === 'kraak' && !CREWP.leaveOK()) return;
    const res = { crew: CREWP.on ? CREWP.result() : [], bust: !!HS.bust, docs: HS.banked.filter((x) => String(x).startsWith('doc:')).map((x) => x.slice(4)), crates: HS.banked.filter((x) => x === 'crate').length, grill: HS.banked.includes('grill'), doek: HS.banked.includes('doek'), book: HS.banked.includes('book'), seeds: HS.banked.filter((x) => x === 'seeds').length, seedsOf: (HS.seeds || []).length, smokkel: HS.banked.filter((x) => x === 'smokkel').length, bugs: HS.bugs.filter((b) => b.done).length, bugsOf: HS.bugs.length, kos: HS.kos, dark: HS.dark, cash: HS.cash, loud: HS.loud, alarm: Math.round(HS.alarm), kills: R.kills, ghost: !HS.loud && !HS.died && R.kills === 0 && HS.alarm < 35, died: !!HS.died, level: LV.id, title: HEIST.title, kind: HEIST.kind || 'kratten', failed: HS.failed };
    const done = HEIST.onEnd; exit(); if (done) setTimeout(() => done(res), 600);
  }

  // ================================================================== STEALTH (2026-11-20): on a Nachtklus the dark hides you.
  //   · light: guards see up to 9 m of you in a lit room, a third of that in the shadows (HUD: IN THE SHADOWS / HALF-LIT / IN THE LIGHT)
  //   · stroomkast: E at the fuse box cuts the power. Every room goes dark, the guards switch on torches (a beam on the floor that
  //     sees as far as a lit room), and the nearest one walks over to fix it (4 s at the box). Knock him out and it stays dark.
  //   · slaapgreep: E behind a guard who hasn't seen you puts him to sleep. Not a kill (a ghost run allows it), but a sleeper
  //     who gets found makes the finder wary, same as a body.
  //   · jobs (opts.heist.kind): kratten (crates + safe), recept (steal the recipe book), bug (plant 2 bugs), stroom (blackout:
  //     no power all night, torches from the start), spook (ghost contract: the alarm or a kill blows it)
  //   · gear: opts.heist.shoes (soft soles: half the footstep range), nv (V / N, or the NACHTZICHT button on a phone)
  const TORCH_A = 0.42, TORCH_R = 9.5, TORCH_N = 9, torchR = (f) => (f.type && FOE_TYPES[f.type].old ? 6.5 : TORCH_R); // (the night watchman's batteries are from 1998)
  const torchM = () => new THREE.MeshBasicMaterial({ color: 0xffe6a8, transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  let kMax = 1, lightSave = null;
  function freeNear(x0, z0) { // the nearest walkable floor cell to a spawn spot
    let best = [Math.floor(x0), Math.floor(z0)], bd = 1e9;
    for (let z = Math.max(1, Math.floor(z0) - 3); z <= Math.min(H - 2, Math.floor(z0) + 3); z++) for (let x = Math.max(1, Math.floor(x0) - 3); x <= Math.min(W - 2, Math.floor(x0) + 3); x++) {
      if (!walkable(x, z) || G[z][x] !== '.') continue; const d = Math.hypot(x + 0.5 - x0, z + 0.5 - z0); if (d > 0.6 && d < bd) { bd = d; best = [x, z]; }
    }
    return best;
  }
  function wallSpot(seed, minD, maxD, avoid = []) { // a reachable floor cell against a wall, minD..maxD from the way in
    if (!LV.validateFrom) return null;
    const r = rng32(hashStr(seed)), start = L(LV.validateFrom[0], LV.validateFrom[1]), cand = [];
    for (let z = 1; z < H - 1; z++) for (let x = 1; x < W - 1; x++) {
      if (!walkable(x, z) || G[z][x] !== '.') continue;
      const wall = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([dx, dz]) => G[z + dz][x + dx] === '#'); if (!wall) continue;
      const p = L(x + 0.5, z + 0.5), d = Math.hypot(p.x - start.x, p.z - start.z);
      if (d >= minD && d <= maxD && !avoid.some((a) => Math.hypot(a.x - p.x, a.z - p.z) < 4)) cand.push([x, z, wall]);
    }
    for (let tries = 0; tries < 14 && cand.length; tries++) {
      const [x, z, wall] = cand.splice(Math.floor(r() * cand.length), 1)[0];
      if (path(start, L(x + 0.5, z + 0.5))) return { x, z, wall, p: L(x + 0.5, z + 0.5) };
    }
    return null;
  }
  function stealthClear() {
    if (HS.fuse) root.remove(HS.fuse.g); for (const b of HS.bugs) root.remove(b.g); for (const t of HS.torches) { root.remove(t, t.userData.bulb); t.geometry.dispose(); }
    HS.fuse = null; HS.bugs = []; HS.torches = []; HS.dark = false; HS.fixer = null; lightSave = null;
    factionClear();
  }
  function makeTorches() {
    for (const e of enemies) { // a torch per guard: a warm beam on the floor, only while the power is off
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TORCH_N * 9), 3)); // world-space fan, cut off by walls like the sight cones
      const m = new THREE.Mesh(geo, torchM()); m.frustumCulled = false; m.renderOrder = 2; m.visible = false; m.userData.e = e;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff2c8 })); bulb.visible = false; root.add(bulb); m.userData.bulb = bulb;
      root.add(m); HS.torches.push(m);
    }
  }
  function stealthSetup() {
    kMax = Math.max(0.01, ...lights.map(([, k]) => k));
    makeTorches();
    if (!HEIST.blackout && HEIST.kind !== 'kraak') { // the fuse box: a grey cabinet on a wall near the way in, with a yellow lightning sticker
      const s = wallSpot(`${LV.id}#fuse#${HEIST.day || 0}`, 4, 16);
      if (s) {
        const g = new THREE.Group(); g.position.copy(s.p); g.position.x += s.wall[0] * 0.36; g.position.z += s.wall[1] * 0.36; g.rotation.y = Math.atan2(-s.wall[0], -s.wall[1]);
        const cab = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.8, 0.2), new THREE.MeshStandardMaterial({ color: 0x8a9096, metalness: 0.5, roughness: 0.5 })); cab.position.y = 1.15; g.add(cab);
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.22), new THREE.MeshBasicMaterial({ map: canvasTex(64, 64, (c) => { c.fillStyle = '#f2c14e'; c.beginPath(); c.moveTo(32, 4); c.lineTo(60, 58); c.lineTo(4, 58); c.closePath(); c.fill(); c.fillStyle = '#1a1208'; c.beginPath(); c.moveTo(36, 16); c.lineTo(24, 38); c.lineTo(32, 38); c.lineTo(27, 54); c.lineTo(41, 30); c.lineTo(33, 30); c.closePath(); c.fill(); }), transparent: true })); sign.position.set(0, 1.28, 0.105); g.add(sign);
        const led = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshBasicMaterial({ color: 0x6aff7a })); led.position.set(0.22, 0.88, 0.11); g.add(led);
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.5, 20), new THREE.MeshBasicMaterial({ color: 0xf2c14e, transparent: true, opacity: 0.45, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.set(0, 0.04, 0.45); g.add(ring);
        root.add(g); HS.fuse = { g, led, ring, cut: false, p: s.p.clone() };
      }
    }
    if (HEIST.kind === 'bug') { // two bugs: one by the boss, one in a far room
      const b = enemies.find((e) => e.userData.foe.boss), src = b ? b.userData.foe.spawn : (LV.loot && LV.loot.at(-1)) || LV.start;
      const f0 = freeNear(src[0], src[1]), spots = [L(f0[0] + 0.5, f0[1] + 0.5)], far = wallSpot(`${LV.id}#bug#${HEIST.day || 0}`, 10, 99, spots);
      if (far) spots.push(far.p);
      for (const p of spots) {
        const g = new THREE.Group(); g.position.copy(p);
        const phone = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.1, 0.18), lam({ color: 0x2a2420 })); phone.position.y = 0.82; g.add(phone);
        const tbl = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.76, 0.4), lam({ color: 0x6a4a2a })); tbl.position.y = 0.38; g.add(tbl);
        const led = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff3a2a })); led.position.set(0.09, 0.9, 0.05); led.visible = false; g.add(led);
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.6, 22), new THREE.MeshBasicMaterial({ color: 0xe8a33d, transparent: true, opacity: 0.6, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04; g.add(ring);
        root.add(g); HS.bugs.push({ g, led, ring, p: p.clone(), pick: 0, done: false });
      }
    }
    if (HEIST.blackout) setTimeout(() => { if (M.active && HEIST && HEIST.blackout && !HS.dark) powerOut(true); }, 0);
    factionSetup();
  }
  // ---- faction night jobs (per-act extras, 2026-12-05; js/heist.js JOBS kas / ruim)
  //   · every Noshgey night: one guard is a fietskoerier (bike courier) with a big orange delivery box, patrolling at speed
  //   · kas (Daktuin, Noshgey): two trays of heirloom seeds under glass cloches, one by the boss and one in a far room; a bag slot each
  //   · ruim (Smokkelruim, Abdavissies): a padlocked smuggler's chest; one guard carries the keys (a brass ring on his belt).
  //     Put him to sleep (or worse) and the keys drop. With them the chest opens: two bundles of smokkelwaar, a bag slot each.
  function factionClear() {
    for (const x of HS.fx || []) (x.parent || root).remove(x.g);
    for (const e of enemies) { const f = e.userData.foe; f.spdX = 1; f.koerier = false; f.keys = false; }
    HS.fx = []; HS.seeds = []; HS.keys = null; HS.box = null;
  }
  function factionSetup() {
    factionClear(); if (!HEIST) return;
    const guards = enemies.filter((e) => { const f = e.userData.foe; return f.alive && !f.boss && !f.type && e.visible; });
    const pickG = (salt, not) => { const g = guards.filter((e) => e !== not); return g.length ? g[hashStr(`${LV.id}#${salt}#${HEIST.day || 0}`) % g.length] : null; };
    const glowRing = (col) => { const m = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.6, 24), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.7, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.04; return m; };
    const bossSpot = () => { const b = enemies.find((e) => e.userData.foe.boss), src = b ? b.userData.foe.spawn : (LV.loot && LV.loot.at(-1)) || LV.start, f0 = freeNear(src[0], src[1]); return L(f0[0] + 0.5, f0[1] + 0.5); };
    if (HEIST.faction === 'noshgey') { const c = pickG('koerier'); if (c) {
      const f = c.userData.foe; f.spdX = 1.6; f.koerier = true;
      const box = new THREE.Group(), bm = lam({ color: 0xe8862c }); const b = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.44, 0.3), bm); box.add(b);
      const lid = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.32), lam({ color: 0x2a2420 })); lid.position.y = 0.24; box.add(lid);
      box.position.set(0, 1.2, -0.26); c.add(box); HS.fx.push({ g: box, parent: c });
    } }
    if (HEIST.kind === 'kas') {
      const spots = [bossSpot()], far = wallSpot(`${LV.id}#kas#${HEIST.day || 0}`, 10, 99, spots); if (far) spots.push(far.p);
      const wood = lam({ color: 0x8a6a42 }), soil = lam({ color: 0x3a2618 }), leaf = lam({ color: 0x6aa83a, emissive: 0x0c1a04 });
      const glass = new THREE.MeshStandardMaterial({ color: 0xdff4ff, transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0.1, depthWrite: false });
      for (const p of spots) {
        const g = new THREE.Group(); g.position.copy(p);
        const tbl = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.72, 0.5), wood); tbl.position.y = 0.36; g.add(tbl);
        const tray = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.08, 0.38), soil); tray.position.y = 0.76; g.add(tray);
        for (let i = 0; i < 8; i++) { const sp = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.12, 5), leaf); sp.position.set(-0.24 + (i % 4) * 0.16, 0.86, -0.08 + Math.floor(i / 4) * 0.16); g.add(sp); }
        const dome = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), glass); dome.scale.set(1.05, 0.75, 0.68); dome.position.y = 0.8; g.add(dome);
        const glow = glowRing(0x8ad84a); g.add(glow); root.add(g);
        const x = { g, glow, p: p.clone(), taken: false }; HS.fx.push(x); HS.seeds.push(x);
      }
    }
    if (HEIST.kind === 'ruim') {
      const holder = pickG('keys'), s0 = wallSpot(`${LV.id}#ruim#${HEIST.day || 0}`, 7, 99, [bossSpot()]);
      const p = s0 ? s0.p : bossSpot(), g = new THREE.Group(); g.position.copy(p); if (s0) g.rotation.y = Math.atan2(-s0.wall[0], -s0.wall[1]);
      const steel = new THREE.MeshStandardMaterial({ color: 0x2f5a7a, metalness: 0.45, roughness: 0.6 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.62, 0.6), steel); body.position.y = 0.31; g.add(body);
      for (let i = -3; i <= 3; i++) { const rib = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.6, 0.62), steel); rib.position.set(i * 0.12, 0.31, 0); g.add(rib); }
      const lidG = new THREE.Group(); lidG.position.set(0, 0.62, -0.3); g.add(lidG);
      const lid = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.07, 0.64), steel); lid.position.set(0, 0.035, 0.3); lidG.add(lid);
      const lock = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.05), new THREE.MeshStandardMaterial({ color: 0xd8b04a, metalness: 0.8, roughness: 0.3 })); lock.position.set(0, 0.52, 0.32); g.add(lock);
      const stencil = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.14), new THREE.MeshBasicMaterial({ map: canvasTex(128, 36, (c) => { c.fillStyle = '#e8e0c8'; c.font = 'bold 22px monospace'; c.textAlign = 'center'; c.fillText('FRAGILE', 64, 26); }), transparent: true })); stencil.position.set(0, 0.32, 0.305); g.add(stencil);
      const goods = new THREE.Group(); goods.visible = false; g.add(goods);
      for (let i = 0; i < 2; i++) { const bun = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.36), lam({ color: 0x6a5a3a })); bun.position.set(-0.2 + i * 0.4, 0.52, 0); goods.add(bun); }
      const glow = glowRing(0x6ab8e8); g.add(glow); root.add(g); HS.fx.push({ g });
      HS.box = { g, glow, lidG, lock, goods, open: false, left: 2, p: p.clone() };
      if (holder) { holder.userData.foe.keys = true;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.015, 6, 14), new THREE.MeshStandardMaterial({ color: 0xd8b04a, metalness: 0.9, roughness: 0.25, emissive: 0x3a2a08 })); ring.position.set(0.24, 0.92, 0.05); ring.rotation.y = Math.PI / 2;
        holder.add(ring); HS.fx.push({ g: ring, parent: holder }); HS.keys = { holder, ring, drop: null, have: false };
      } else HS.keys = { holder: null, drop: null, have: true }; // nobody to carry them: the chest was left open
    }
  }
  function factionTick() {
    const t = performance.now();
    for (const x of HS.seeds) if (!x.taken) x.glow.material.opacity = 0.4 + Math.sin(t * 0.006 + x.p.x) * 0.3;
    const B = HS.box, K = HS.keys; if (!B) return;
    B.glow.material.opacity = (B.open && !B.left) ? 0 : 0.4 + Math.sin(t * 0.006) * 0.3;
    if (K && K.holder && !K.drop && !K.have && !K.holder.userData.foe.alive) { // asleep or worse: the keys fall out of his pocket
      const e = K.holder; e.remove(K.ring);
      const g = new THREE.Group(); g.position.set(e.position.x + 0.4, 0, e.position.z + 0.2);
      const r = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.018, 6, 14), new THREE.MeshStandardMaterial({ color: 0xd8b04a, metalness: 0.9, roughness: 0.25, emissive: 0x4a3a08 })); r.rotation.x = Math.PI / 2; r.position.y = 0.03; g.add(r);
      const k = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 0.04), r.material); k.position.set(0.12, 0.03, 0); g.add(k);
      const glow = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.4, 20), new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.7, depthWrite: false })); glow.rotation.x = -Math.PI / 2; glow.position.y = 0.04; g.add(glow);
      root.add(g); HS.fx.push({ g }); K.drop = { g, glow }; popup(g.position, 'KEYS DROPPED', '#ffd23a', true);
    }
    if (K && K.drop && !K.have) K.drop.glow.material.opacity = 0.4 + Math.sin(t * 0.01) * 0.3;
  }
  const nearP = (p, r) => Math.hypot(p.x - player.position.x, p.z - player.position.z) < r;
  function factionTarget() { // what E would do right now: { label, act }
    if (!M.active || !HEIST || P.dead || ARR) return null;
    const cap = bagCap(), full = () => HS.bag.filter((x) => x !== '-' && !String(x).startsWith('doc:')).length >= cap;
    for (const x of HS.seeds || []) if (!x.taken && nearP(x.p, 1.3)) return { o: x.g, label: 'Heirloom seeds · take the tray', act: () => {
      if (full()) { toast('BAG FULL', 'Empty the bag in the Oofmobiel first.', 2.2); return; }
      x.taken = true; x.g.visible = false; HS.bag.push('seeds'); popup(player.position, 'HEIRLOOM SEEDS!', '#8ad84a', true); sfx('pick'); alertNoise(player.position, 1); } };
    if (levelUse) { const u = levelUse(); if (u) return u; } // the vault door (js/levels/goudbank.js)
    const K = HS.keys, B = HS.box;
    if (K && K.drop && !K.have && nearP(K.drop.g.position, 1.2)) return { o: K.drop.g, label: 'Keys · pick them up', act: () => { K.have = true; K.drop.g.visible = false; popup(player.position, 'GOT THE KEYS', '#ffd23a', true); beep(1500, 0.05, 'triangle', 0.04); beep(1900, 0.06, 'triangle', 0.03); } };
    if (B && nearP(B.p, 1.4) && !(B.open && !B.left)) {
      if (!B.open) return { o: B.g, label: K && K.have ? 'Smuggler\'s chest · unlock it' : 'Smuggler\'s chest · locked', act: () => {
        if (!(K && K.have)) { toast('LOCKED', 'A brass padlock. One of the guards has the keys on his belt: put him to sleep and take them.', 3); beep(220, 0.08, 'square', 0.03); return; }
        B.open = true; B.lock.visible = false; B.lidG.rotation.x = -1.9; B.goods.visible = true; alertNoise(player.position, 2); beep(700, 0.05, 'square', 0.03); setTimeout(() => beep(420, 0.12, 'triangle', 0.04), 120); popup(player.position, 'CHEST OPEN · 2 BUNDLES', '#6ab8e8', true); } };
      return { o: B.g, label: `Smokkelwaar · take a bundle (${B.left} left)`, act: () => {
        if (full()) { toast('BAG FULL', 'Carry it out to the Oofmobiel, then come back for the other bundle.', 2.5); return; }
        B.left--; if (B.goods.children[B.left]) B.goods.children[B.left].visible = false; HS.bag.push('smokkel'); popup(player.position, '+1 SMOKKELWAAR (HOT)', '#6ab8e8', true); sfx('pick'); } };
    }
    return null;
  }
  addInteract({ get obj() { const t = factionTarget(); return t ? t.o : van; }, pos: () => { const t = factionTarget(); return t ? t.o.position : van.position; }, r: 1.5,
    enabled: () => !!factionTarget(), label: () => (factionTarget() || { label: '' }).label, act: () => { const t = factionTarget(); if (t) t.act(); } });
  function setPower(off) { // dims every lamp; keeps night vision's own light boost consistent
    const nv = nvOn; if (nv) nightVision(false);
    if (off) { lightSave = { l: lights.map(([l]) => l.intensity), hemi: hemi.intensity, sun: sun.intensity }; lights.forEach(([l]) => { l.intensity = 0; }); hemi.intensity *= 0.32; sun.intensity *= 0.25; }
    else if (lightSave) { lights.forEach(([l], i) => { l.intensity = lightSave.l[i]; }); hemi.intensity = lightSave.hemi; sun.intensity = lightSave.sun; lightSave = null; }
    if (nv) nightVision(true);
  }
  function powerOut(blackout) {
    if (HS.dark) return; HS.dark = true; setPower(true);
    if (HS.fuse) { HS.fuse.cut = true; HS.fuse.led.material.color.setHex(0xff3a2a); }
    beep(160, 0.18, 'sawtooth', 0.05); beep(90, 0.3, 'square', 0.03);
    if (blackout) return;
    popup(player.position, 'LIGHTS OUT', '#9fb0d8', true);
    if (!HEIST.nv && !state.gear.nvg) toast('LIGHTS OUT', 'Pitch dark. Night-vision goggles would help here (The Russian, Plannenbord).', 3);
    sendFixer();
    for (const e of enemies) { const f = e.userData.foe; if (f.alive && f.down <= 0 && e.position.distanceTo(HS.fuse.p) < 12) say(e.userData.bubble, ['Hé, wie deed het licht uit?', 'Stroomstoring? Nu?', 'Ik zie niks!', 'Wie heeft er weer een frituurpan aangezet?'][Math.floor(Math.random() * 4)], '#ffb36b'); }
  }
  function sendFixer() { // the nearest awake guard walks to the fuse box
    let best = null, bd = 1e9;
    for (const e of enemies) { const f = e.userData.foe; if (!f.alive || f.down > 0 || f.state === 'chase' || !e.visible) continue; const d = e.position.distanceTo(HS.fuse.p); if (d < bd) { bd = d; best = e; } }
    HS.fixer = best; HS.fixT = 0;
    if (best) { const f = best.userData.foe; f.state = 'search'; f.sx = HS.fuse.p.x; f.sz = HS.fuse.p.z; f.searchT = -8; f.path = null; }
  }
  function powerBack(why) {
    if (!HS.dark) return; HS.dark = false; setPower(false); HS.fixer = null;
    if (HS.fuse) { HS.fuse.cut = false; HS.fuse.led.material.color.setHex(0x6aff7a); }
    if (why) popup(player.position, why, '#ffe27a', true);
    for (const e of enemies) { const f = e.userData.foe; if (f.alive && f.down <= 0) f.wary = true; } // somebody did that on purpose
  }
  const torchesOn = () => HS.dark || (HEIST && HEIST.faction === 'abdavissies'); // dock guards carry torches all night (per-act extras)
  function litAt(p) { // 0 (pitch dark) .. 1 (under a lamp or in a torch beam)
    if (SPX.lit(p)) return 1; // an Abdavissies flare (js/specialists.js)
    if (levelLit && levelLit(p)) return 1; // a level's own light (Loempialaan's dance floor)
    for (const t of HS.torches) { if (!t.visible) continue; const e = t.userData.e, dx = p.x - e.position.x, dz = p.z - e.position.z, d = Math.hypot(dx, dz);
      if (d < torchR(e.userData.foe) && Math.abs(angDiff(e.rotation.y, Math.atan2(dx, dz))) < TORCH_A && los(e.position, p)) return 1; }
    if (HS.dark) return 0.08;
    let m = 0;
    for (const [l, k] of lights) { if (l.userData.off) continue; const d = Math.hypot(l.position.x - p.x, l.position.z - p.z); if (d > 7) continue; const v = (k / kMax) * (1 - d / 7); if (v > m) m = v; }
    return Math.min(1, 0.18 + m * 1.05);
  }
  function heistSight(e, f, ang) { // how far this guard sees Eddy right now
    let v = EASY.vision * (0.33 + 0.67 * HS.lit);
    if (f.torch && Math.abs(angDiff(e.rotation.y, ang)) < TORCH_A) v = Math.max(v, torchR(f));
    return v;
  }
  function takedownTarget() {
    if ((HEIST ? HS.loud : DEF || VISIT || R.cleared || R.results) || P.dead || !M.active || ARR) return null; // a raid too (playtest 2026-12-31 #1: Shooki taught it for the first raid, where it did nothing)
    const pp = player.position;
    for (const e of enemies) { const f = e.userData.foe; if (!f.alive || f.down > 0 || f.state === 'chase' || f.type || !e.visible || (f.boss && !HEIST)) continue; // a raid's boss is too big for it
      const dx = pp.x - e.position.x, dz = pp.z - e.position.z, d = Math.hypot(dx, dz); if (d > 1.5 + 0.6 * sk('slReach')) continue;
      if (Math.abs(angDiff(e.rotation.y, Math.atan2(dx, dz))) > 1.75 - 0.45 * sk('slReach') || (f.argue && f.state === 'idle')) return e; }
    return null;
  }
  function knockOut(e) {
    const f = e.userData.foe, u = e.userData, w = f.weapon; if (!f.alive) return;
    if (!HEIST && f.shield) dropShield(e, [0, 0]);
    f.alive = false; f.ko = true; f.body = false; f.vx = f.vz = 0; f.laser.visible = f.glint.visible = false; setFoeWeapon(e, null); poseDown(e, 1);
    say(u.bubble, 'Zzz...', '#9fb0d8'); popup(e.position, 'SLAAPGREEP', '#9fb0d8', true); beep(220, 0.06, 'triangle', 0.04); beep(140, 0.12, 'sine', 0.03);
    P.fireT = 0.5; skXp('sluipen', 6, 'Slaapgreep.');
    if (HEIST) { HS.kos++; R.score += 150; }
    else { if (w) dropItem(w, e.position, 0, 0); R.kills++; if (!f.saw) R.unseen++; addKillScore(e, 'ko', !f.saw); floorLeft(e); } // a raid: he counts like any other, his weapon lies beside him, and nobody heard a thing
    if (HS.fixer === e) HS.fixer = null;
  }
  let snLast = null;
  function stealthTick(dt) {
    const snV = snLast ? Math.hypot(player.position.x - snLast.x, player.position.z - snLast.z) / Math.max(dt, 1e-4) : 0; snLast = snLast || new THREE.Vector3(); snLast.copy(player.position);
    for (const [l, k] of lights) { const sn = l.userData.sensor; if (!sn) continue; // bewegingsmelders: on for a few seconds when somebody walks under them
      let hit = Math.hypot(l.position.x - player.position.x, l.position.z - player.position.z) < sn.r && snV > 4.5; // walking does not trip it, running does
      if (hit && sn.t <= 0 && !HS.dark) { popup(player.position, 'KLIK · BEWEGINGSMELDER', '#cbb8ec'); beep(1500, 0.04, 'square', 0.03); }
      if (!hit) for (const e of enemies) { const f = e.userData.foe; if (e.visible && f.alive && f.down <= 0 && Math.hypot(l.position.x - e.position.x, l.position.z - e.position.z) < sn.r) { hit = true; break; } }
      if (hit) sn.t = 5; else if (sn.t > 0) sn.t -= dt;
      const on = sn.t > 0 && !HS.dark; l.userData.off = !on; l.intensity = on ? k : 0; sn.eye.material.color.setHex(on ? 0x6aff7a : 0xff4030); sn.ring.visible = !HS.dark; }
    HS.lit = litAt(player.position);
    for (const t of HS.torches) { const e = t.userData.e, f = e.userData.foe, bulb = t.userData.bulb; const tOn = torchesOn() || f.type === 'nachtwacht'; f.torch = tOn; t.visible = bulb.visible = tOn && e.visible && f.alive && f.down <= 0 && e.position.distanceTo(player.position) < 28; if (!t.visible) continue;
      const x = e.position.x, z = e.position.z, a0 = e.rotation.y, arr = t.geometry.attributes.position.array, y = 0.06; let px = 0, pz = 0;
      for (let i = 0; i <= TORCH_N; i++) { const a = a0 - TORCH_A + 2 * TORCH_A * i / TORCH_N, sa = Math.sin(a), ca = Math.cos(a), L = rayLen(x, z, sa, ca, torchR(f)), qx = x + sa * L, qz = z + ca * L; if (i) arr.set([x, y, z, px, y, pz, qx, y, qz], (i - 1) * 9); px = qx; pz = qz; }
      t.geometry.attributes.position.needsUpdate = true; bulb.position.set(x + Math.sin(a0) * 0.38, 1.05, z + Math.cos(a0) * 0.38);
      t.material.opacity = (0.17 + Math.sin(performance.now() * 0.011 + t.id) * 0.02) * (nvOn ? (NIGHT() ? 0.6 : 0.35) : 1); } // night vision would flare the beams white (a night raid keeps them bright: they are what you dodge) // night vision would flare the beams white
    if (HS.fuse) HS.fuse.ring.visible = !HS.fuse.cut;
    for (const b of HS.bugs) b.ring.material.opacity = b.done ? 0 : 0.35 + Math.sin(performance.now() * 0.005) * 0.25;
    if (HS.dark && HS.fuse && HS.fuse.cut && !HEIST.blackout && !HS.loud) { // the fixer at the box
      const e = HS.fixer, f = e && e.userData.foe;
      if (!e || !f.alive || f.down > 0) { HS.fixWait = (HS.fixWait || 0) + dt; if (HS.fixWait > 20) { HS.fixWait = 0; sendFixer(); } return; }
      if (f.state === 'idle') { f.state = 'search'; f.sx = HS.fuse.p.x; f.sz = HS.fuse.p.z; f.searchT = -8; f.path = null; }
      if (e.position.distanceTo(HS.fuse.p) < 1.6 && f.state !== 'chase') {
        if (HS.fixT === 0) say(e.userData.bubble, 'Even de zekering...', '#ffb36b');
        HS.fixT += dt; f.searchT = Math.min(f.searchT, 0); if (HS.fixT > 4) powerBack('THEY FIXED THE FUSE');
      }
    }
  }
  function stealthJobLine() {
    const k = HEIST.kind; if (k === 'kraak') { const l = levelLine && levelLine(); return CREWP.line() + (l ? ` · ${l}` : ''); }
    if (k === 'recept') return HS.banked.includes('book') ? 'RECIPE BOOK IN THE VAN ✓' : HS.bag.includes('book') ? 'RECIPE BOOK IN THE BAG: TO THE VAN' : 'STEAL THE RECIPE BOOK';
    if (k === 'bug') { const n = HS.bugs.filter((b) => b.done).length; return n >= HS.bugs.length ? 'BUGS PLANTED ✓ · BACK TO THE VAN' : `PLANT THE BUGS ${n}/${HS.bugs.length}`; }
    if (k === 'spook') return HS.failed ? '' : `GHOST CONTRACT · NO ALARM, NO KILLS${R.kills ? ' · BLOWN' : ''}`;
    if (k === 'stroom') return 'BLACKOUT · TORCHES SEE FAR';
    if (k === 'kas') { const n = HS.banked.filter((x) => x === 'seeds').length, all = (HS.seeds || []).length; return n >= all ? 'SEEDS IN THE VAN ✓ · DRIVE HOME' : `HEIRLOOM SEEDS ${n}/${all} IN THE VAN${HS.bag.includes('seeds') ? ' · TO THE VAN' : ''}`; }
    if (k === 'ruim') { const n = HS.banked.filter((x) => x === 'smokkel').length; return n >= 2 ? 'SMOKKELWAAR IN THE VAN ✓' : HS.box && HS.box.open ? `SMOKKELWAAR ${n}/2 IN THE VAN` : HS.keys && HS.keys.have ? 'GOT THE KEYS · OPEN THE CHEST' : 'FIND THE GUARD WITH THE KEYS'; }
    if (k === 'tekening') return HS.banked.some((x) => String(x).startsWith('doc:')) ? `${HEIST.word || 'FLOOR PLAN'} IN THE VAN ✓ · DRIVE HOME` : HS.bag.some((x) => String(x).startsWith('doc:')) ? `${HEIST.word || 'FLOOR PLAN'} IN THE BAG: TO THE VAN` : `STEAL THE ${HEIST.word || 'FLOOR PLAN'}: BY THE BOSS`;
    if (k === 'blokaas') { const all = (HS.docs || []).length, got = (HS.docs || []).filter((d) => d.taken).length; return HS.failed ? 'GESNAPT · TO THE VAN' : `PAPERWORK ${got}/${all}${got && HS.bag.some((x) => String(x).startsWith('doc:')) ? ' · TO THE VAN' : ''}`; }
    return HS.kos ? `SLEEPING GUARDS ${HS.kos}` : '';
  }
  // E (or ACTIE) goes through heistGrab -> stealthUse(); the [E] prompts below also make them clickable / tappable
  const fuseOK = () => M.active && !!HEIST && !!HS.fuse && !HS.fuse.cut && !HS.loud && !P.dead && !ARR && Math.hypot(HS.fuse.g.position.x - player.position.x, HS.fuse.g.position.z - player.position.z) < 1.5;
  const nearBug = () => (M.active && HEIST && !P.dead && !ARR ? HS.bugs.find((b) => !b.done && Math.hypot(b.p.x - player.position.x, b.p.z - player.position.z) < 1.5) : null);
  function plantBug(b) {
    b.pick += 34; alertNoise(player.position, 1.2); beep(900 + b.pick * 5, 0.03, 'square', 0.02);
    if (b.pick >= 100) { b.done = true; b.led.visible = true; popup(player.position, 'BUG PLANTED', '#ffd23a', true); sfx('pick'); } else popup(player.position, `WIRING ${b.pick}%`, '#e8a33d');
  }
  function stealthUse() {
    const e = takedownTarget(); if (e && goldOn()) { popup(player.position, 'BOTH HANDS ARE FULL', '#c9ae86'); return true; } if (e) { knockOut(e); return true; }
    const b = nearBug(); if (b) { plantBug(b); return true; }
    if (fuseOK()) { powerOut(false); return true; }
    return false;
  }
  addInteract({ get obj() { return HS.fuse ? HS.fuse.g : van; }, pos: () => (HS.fuse ? HS.fuse.g.position : van.position), r: 1.5, enabled: fuseOK, label: () => 'Stroomkast · cut the power', act: () => powerOut(false) });
  addInteract({ get obj() { const b = nearBug(); return b ? b.g : van; }, pos: () => (nearBug() || { p: van.position }).p, r: 1.5,
    enabled: () => !!nearBug(), label: () => `Plant a bug (E ×3) · ${Math.min(99, nearBug().pick)}%`, act: () => { const b = nearBug(); if (b) plantBug(b); } });
  addInteract({ get obj() { return takedownTarget() || van; }, pos: () => { const e = takedownTarget(); return e ? e.position : van.position; }, r: 1.6,
    enabled: () => !!takedownTarget(), label: () => 'Slaapgreep · quiet takedown', act: () => { const e = takedownTarget(); if (e) knockOut(e); } });
  function rollRemix(opt) {
    const r = rng32(opt.seed ^ 0x9e3779b9), m = REMIX_MODS[opt.mod] || REMIX_MODS.normaal;
    const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const grunts = enemies.map((e, i) => i).filter((i) => !enemies[i].userData.foe.boss && !enemies[i].userData.foe.type && !enemies[i].userData.foe.wave);
    const movers = grunts.filter((i) => !enemies[i].userData.foe.argueK); // an arguing pair keeps its own two spots: shuffled apart, each bickered with a man across the floor (B2)
    const spots = shuffle(movers.map((i) => enemies[i].userData.foe.spawn));
    const arms = shuffle(grunts.map((i) => enemies[i].userData.foe.spawn[3]));
    const place = {}, weapons = {}, keep = new Set(enemies.map((e, i) => i).filter((i) => !grunts.includes(i)));
    const nKeep = Math.round(grunts.length * (m.keep[0] + r() * (m.keep[1] - m.keep[0])));
    grunts.forEach((i, k) => { const s = movers.indexOf(i); if (s >= 0) place[i] = spots[s]; let w = arms[k]; if (m.guns && r() < m.guns) w = w === 'makarov' ? 'shotgun' : 'makarov'; weapons[i] = w; });
    const units = new Map(); for (const i of grunts) { const a = enemies[i].userData.foe.argueK, g = a ? 'a:' + a : 'i:' + i; if (!units.has(g)) units.set(g, []); units.get(g).push(i); } // and comes in or stays out as one: a lone arguer sees normally (B2)
    let kept = 0; for (const u of shuffle([...units.values()])) if (Math.abs(kept + u.length - nKeep) < Math.abs(kept - nKeep)) { u.forEach((i) => keep.add(i)); kept += u.length; }
    const loot = new Set(shuffle(lootCrates.map((l, i) => i)).slice(0, Math.min(3, lootCrates.length)));
    return { ...opt, m, place, weapons, keep, loot };
  }
  // DRUKTE (2026-11-28): a raid can start at any hour, and the hour decides who is in. A shoarma joint, snackbar or bar
  // is quiet by day and full at night; a loods, dock, market or farm is the other way round (def.busy: 'day' | 'night'
  // overrides). In the quiet hours up to 40% of the ordinary crew stays away (bosses, specials and the backup car never
  // do); fewer kills also means a lower score and so less pay. Seeded per joint, so a restart gives the same floor.
  const DAY_BUSY = new Set(['kurkumaloods', 'paprikapakhuis', 'peperhaven', 'kaneelsilos', 'kardemomdok', 'komijnkade', 'kruidnagelkade', 'nootmuskade', 'saffraanpier', 'smokkelsloot', 'containerchaos', 'mayonaisemarkt', 'zaatarmarkt', 'dadelplein', 'avocadoakkers', 'quinoaplantage', 'speltpolder', 'glutenvrijegaarde']);
  let TOD = null, CROWD = null, THIN = 0; // THIN: men the help keeps away this try (soft2off)
  // Shooki's tour, the very first raid: one or two in each room (the level's own `tour` list) and no backup car, whatever the hour.
  // The quiet hours left five of the nine together in the prep room: harder than the second joint (playtest 2026-12-31 #2)
  function tourCrowd() {
    const off = new Set(enemies.map((e, i) => i).filter((i) => !LV.tour.includes(i) && !enemies[i].userData.foe.boss));
    return { k: 0.5, off, tour: true, day: true, note: `<b>Delivery morning</b>: half the ${LV.factionName || 'Lampas'} crew is out on the road.` };
  }
  // The very first raid gets easier each time Eddy dies in it (playtest 2027-01-01: charging in lost 8 of 8, sneaking won 1 of 5, and every
  // death started the same raid again). Shooki does something about it, and says so on the death screen: one man less, then an extra
  // heart, a second man less and one more heart; the crew is slower to fire each time. Kept in state.tut, so giving up and coming back does not undo it.
  const SOFT = { max: 4, react: 0.3, crew: [6, 1] }; // crew: who leaves (indices in the level's spawns), react: that much slower a step
  const soft = () => (CROWD && CROWD.tour && state.tut ? Math.min(SOFT.max, state.tut.died | 0) : 0);
  // Raids two and three (the level's own `soft` list: who leaves, in that order) get a lighter version: 2 of 25 fights won there, against 10 to 16 men
  // (playtest 2027-01-02 #1). A man less, a heart, a man less, a man less (two at a time on a full evening crew), each time a little slower to fire.
  const SOFT2 = { max: 4, react: 0.15 };
  // Oude Kaaswijk (`help: { first }` in the level) and winning a joint back from the Lampas (REMIX.help) stop being a wall too: 0 of 51 fights won in six
  // raids, 0 of 10 on a retake at rush hour (playtest 2027-01-02 raid 4). At most `first` men on the first visit, a man less each time (up to six), a heart at two and four,
  // and from the third death the boss has a hangover: his shotgun ended every fight that got to him. The Noshgey joints too (levels/noshgey.js): 17 fights, none won, no help.
  const HELP = { react: 0.2, first: 99, max: 6, kater: 3, bossHp: 0.6 };
  const help3 = () => !!(LV && ((LV.help && !REMIX && !ownsLevel(LV.id)) || (REMIX && REMIX.help)));
  const soft2on = () => !!(LV && !HEIST && !DEF && !VISIT && (help3() || (LV.soft && !REMIX && !ownsLevel(LV.id))));
  const helpKey = () => (REMIX ? 'terug:' : '') + LV.id;
  const soft2 = () => (soft2on() ? Math.min(help3() ? HELP.max : SOFT2.max, (state.raidHelp && state.raidHelp[helpKey()]) | 0) : 0);
  function thinOut(n, off = new Set(), shot = false) { // n ordinary men stay away, each time one from the fullest room; the bosses, the specials and a bickering pair stay. shot: the shotguns go first
    const r = rng32(hashStr(LV.id + '#hulp')), rank = enemies.map(() => r()), room = (i) => enemies[i].userData.foe.room || '';
    const here = (i) => { const f = enemies[i].userData.foe; return !f.wave && !off.has(i) && !(CROWD && CROWD.off.has(i)) && (!REMIX || REMIX.keep.has(i)); };
    const free = (i) => { const f = enemies[i].userData.foe; return here(i) && !f.boss && !f.type && !f.argueK && !f.shieldK; };
    for (; n > 0; n--) {
      const all = enemies.map((e, i) => i).filter(here), c = {}; for (const i of all) c[room(i)] = (c[room(i)] || 0) + 1;
      const gun = (i) => (shot && ((REMIX && REMIX.weapons[i]) || enemies[i].userData.foe.spawn[3]) === 'shotgun' ? 1 : 0);
      const go = all.filter(free).sort((a, b) => gun(b) - gun(a) || c[room(b)] - c[room(a)] || rank[a] - rank[b])[0]; if (go === undefined) break; off.add(go);
    }
    return off;
  }
  function soft2off() { // the indices that stay away this try
    if (help3()) { const men = enemies.filter((e, i) => !e.userData.foe.wave && !(CROWD && CROWD.off.has(i)) && (!REMIX || REMIX.keep.has(i))).length, first = REMIX ? HELP.first : LV.help.first || HELP.first; return thinOut(soft2(), thinOut(Math.max(0, men - first)), true); }
    const n = [0, 1, 1, 2, 3][soft2()], here = [...new Set([...LV.soft, ...enemies.keys()])].filter((i) => enemies[i] && !enemies[i].userData.foe.boss && !enemies[i].userData.foe.wave && !(CROWD && CROWD.off.has(i))) /* the list first, then whoever is in */, crew = enemies.filter((e, i) => !e.userData.foe.wave && !(CROWD && CROWD.off.has(i))).length;
    return new Set(here.slice(0, n * (crew > 13 ? 2 : 1)));
  }
  const SOFT2_SAY = ['', 'I ordered forty kroketten on their name, bro. Somebody has to go and pick them up: one less inside.', 'Tante Gerda says hi. One heart more, she lit the candle herself.', 'I called them from the gemeente: free parking check, outside, now. Another one gone.', 'Their mother is on the phone, bro. I gave her the number. One less again, and that is all I can do.'];
  const HELP_SAY = ['', 'I ordered forty kapsalon on their name, bro. Somebody has to go and pick them up: one less inside.', 'Another one called in sick. And Tante Gerda lit a candle: one heart more.', 'The gemeente is towing their scooters: one less. And I sent the boss a crate of jenever last night. He can barely stand.', 'One less again, and Tante Gerda lit the whole box. Another heart.', 'His mother is on the phone, bro. I gave her the number. One less.', 'Another one went home crying. That is all I can do, bro. And the boss is still not sober. The rest is you.'];
  const NOSH_SAY = ['', 'I posted a free sourdough workshop on their name, bro. Somebody has to go and teach it: one less inside.', 'Another one is at home with a gluten feeling. And Tante Gerda lit a candle: one heart more.', 'I told one of them his bakfiets is standing on a charging spot: gone. And the boss had a crate of kombucha last night. Not the alcohol-free one.', 'One less again, a silent retreat on the Veluwe. And Tante Gerda lit the whole box: another heart.', 'I called his landlord about the yurt on the roof, bro. One less.', 'Another one went to find himself. That is all I can do, bro. And the boss is still full of kombucha. The rest is you.'];
  const helpSay = () => (!help3() ? SOFT2_SAY : LV.faction === 'NOSHGEY' ? NOSH_SAY : HELP_SAY);
  const earlyRaid = () => !!(LV && (LV.tour || LV.soft) && !HEIST && !DEF && !REMIX && !VISIT && !ownsLevel(LV.id)); // the first three joints
  const SOFT_SAY = ['', 'I called them, bro. Forty kapsalon, other side of town. One Lampas is out delivering.', 'I lit a candle for you at Tante Gerda. You have one heart more. Don\'t ask.', 'I told them the gemeente is towing cars. One more ran outside.', 'Tante Gerda lit the whole box, bro. Another heart. Now go, before the church burns down.'];
  function softTip() { // what went wrong this time, not a random tip
    if (P.cause === 'boom') return 'Stay away from the red barrels when they shoot, or let THEM stand next to one.';
    if (R.kills && !R.unseen && !((soft2on() ? state.raidHelp[helpKey()] : state.tut.died) > 1)) return 'They all saw you coming, bro. Stay out of the yellow cones, walk up from behind: a quiet takedown makes no noise.';
    if (['bat', 'machete', 'knife', 'fists', 'scimitar'].includes(P.cause)) return 'He pulls his arm back and you hear a click: hit him right then, or step back. Never two at once: fight in a doorway.';
    if (['makarov', 'shotgun', 'revolver', 'smg', 'pump', 'dual'].includes(P.cause)) return 'A white glint on the gun: he fires in a moment. Get behind the counter or a rack, wait for him to come, hit him round the corner.';
    return 'Stay out of the yellow cones, come from behind, one by one. Seen? Back out through the door and wait beside it.';
  }
  function rollCrowd(id, td) {
    const day = (LV.busy || (DAY_BUSY.has(id) ? 'day' : 'night')) === 'day', k = day ? 1 - 0.4 * td.n : 0.6 + 0.4 * td.n, r = rng32(hashStr(id + '#drukte'));
    const pool = enemies.map((e, i) => i).filter((i) => { const f = enemies[i].userData.foe; return !f.boss && !f.type && !f.wave && (!REMIX || REMIX.keep.has(i)); });
    // a bickering pair (same argueK) and the tray shields of one room (Kasbah's shield wall) stay home or come in together: a man left alone stops arguing and sees (playtest 2026-12-10 B2)
    const units = new Map(); for (const i of pool) { const f = enemies[i].userData.foe, g = f.argueK ? 'a:' + f.argueK : f.shieldK ? 's:' + f.room : 'i:' + i; if (!units.has(g)) units.set(g, []); units.get(g).push(i); }
    const us = [...units.values()]; for (let i = us.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [us[i], us[j]] = [us[j], us[i]]; }
    const off = new Set(), want = Math.round(pool.length * (1 - k)), who = LV.factionName || 'Lampas';
    for (const u of us) if (Math.abs(off.size + u.length - want) < Math.abs(off.size - want)) u.forEach((i) => off.add(i)); // the same head count as before, near enough
    const note = k < 0.8 ? (day ? `<b>After hours</b>: the day shift went home, only part of the ${who} crew is in.` : `<b>Quiet hour</b>: the place only fills up after dark, part of the ${who} crew is not in yet.`) : k > 0.95 ? (day ? '<b>Working hours</b>: the whole crew is on the floor.' : '<b>Busy night</b>: the place is full, the whole crew is in.') : '';
    return { k, off, note, day };
  }
  Object.defineProperty(M, 'crowd', { get: () => CROWD && { k: CROWD.k, off: CROWD.off.size }, enumerable: true });
  M.prebuild = (id) => { if (!M.active && LEVELS[id] && !gangOf(id) && (!LV || LV.id !== id || LV.looksKey)) buildLevel(LEVELS[id]); }; // at the joint's door: build while Eddy makes up his mind, so kicking it in has no wait
  M.REMIX_MODS = REMIX_MODS; M.remixFor = remixFor;
  M.kraak = CREWP; M.debugHeist = () => ({ bag: HS.bag.slice(), banked: HS.banked.slice(), alarm: Math.round(HS.alarm), loud: HS.loud, died: HS.died, lit: +HS.lit.toFixed(2), kos: HS.kos, dark: HS.dark, van: +(van.position.x - OX).toFixed(1), men: CREWP.men.map((m) => [m.name, m.post, m.state, m.left]), pol: Math.round(CREWP.pol) }); /* js/kraakpost.js, and a test hook */
  M.freeLevel = () => freeLevel(root); /* test hook: frees the hidden level's GPU copies now */
  M.testExit = () => exit(); /* test hook (perf checks): leave the raid without walking back to the van */
  M.testKill = (e, type = 'shot', dir = [0, 1]) => killEnemy(e, type, dir); // test hook (perf checks): a kill without aiming
  Object.defineProperty(M, 'remix', { get: () => REMIX, enumerable: true });
  const R = { score: 0, combo: 0, comboT: 0, maxCombo: 0, kills: 0, execs: 0, heads: 0, glass: 0, shots: 0, hits: 0, hitShots: 0, unseen: 0, taken: 0, time: 0, cleared: false, results: false, ammoAtStart: {}, poolAtStart: {}, lootAtStart: 0, lastOneShown: false };
  const saved = {};
  // the death screen (playtest 2026-12-14): on a joint you own (a remix, a revisit) or in a heist RETRY did nothing, and the
  // screen hides the touch pause button, so the tablet was stuck. Now a remix retries (resetFloor re-places it), a heist never
  // retries (resetFloor keeps the bag and the alarm), and every raid but a siege can drive home from here.
  const retryOk = () => (DEF ? P.dead : !HEIST && (!!REMIX || !ownsLevel(LV.id)));
  const homeOk = () => !DEF && (!!HEIST || !!REMIX || !!LV.hall || ownsLevel(LV.id)); // a hall can wait until tomorrow
  function deadHome() {
    if (!P.dead || !M.active || DEF || !homeOk()) return;
    P.dead = false; P.hp = Math.max(1, P.maxhp); // Eddy comes round in the van: the street never sees a dead player
    if (HEIST) { HS.bag.length = 0; HS.died = true; heistVan(); } /* no ghost bonus for a run that ended on the floor */ else exit(); // the heist: what is in the van still counts, the bag stays behind
  }
  // De Grote Kraak, a job that comes back (js/kraak.js HEIST.alt): the level's alt = { rounds: { guard: [[x, z, wait, face], ...] }, loot: [[x, z], ...] }
  function rounds(A) {
    enemies.forEach((e, i) => { const f = e.userData.foe; if (f.route0 === undefined) f.route0 = f.route || null; const r = A && A.rounds[i]; f.route = r ? r.map(([x, z, wait, fa]) => ({ x: OX + x, z: Z0 + z, wait: wait || 0, face: fa })) : f.route0; if (r) REMIX.place[i] = [r[0][0], r[0][1], r[0][3] ?? 0]; });
    lootCrates.forEach((l, i) => { const q = (A && A.loot[i]) || LV.loot[i]; l.x = OX + q[0]; l.z = Z0 + q[1]; });
  }
  function resetFloor() {
    cancelArrive(); // a restart never replays the drive in
    const done = ownsLevel(LV.id) && !REMIX;
    // glass and barrels come back
    for (const [k, q] of pristine.glass) { glass.set(k, q); G[q.z][q.x] = '%'; q.s.off = false; q.pane.visible = true; }
    for (const [k, b] of pristine.barrels) { if (!barrels.has(k)) root.add(b.g); barrels.set(k, b); G[b.z][b.x] = 'X'; b.s.off = false; }
    const gone2 = soft2on() ? soft2off() : null; THIN = gone2 ? gone2.size : 0; P.boomT = 0;
    for (const e of enemies) {
      const f = e.userData.foe, u = e.userData, i = enemies.indexOf(e);
      let [x, z, r, w] = f.spawn, off = done || !!VISIT;
      if (REMIX) { if (REMIX.place[i]) [x, z, r] = REMIX.place[i]; if (i in REMIX.weapons) w = REMIX.weapons[i]; off = !REMIX.keep.has(i); }
      if (CROWD && CROWD.off.has(i)) off = true; // the quiet hours: part of the crew is not in
      if (soft() && (i === SOFT.crew[0] || (soft() > 2 && i === SOFT.crew[1]))) off = true;
      if (gone2 && gone2.has(i)) off = true;
      if (f.wave && (HEIST || DEF || (CROWD && CROWD.tour))) off = true; // the backup car only comes to a raid
      if (f.paraSkip && state.paravim && !REMIX) off = true;
      const pend = f.wave && !off; // backup: waits off-map until the alarm (waveTick brings it in)
      Object.assign(f, { alive: !off, down: 0, hp: (f.type ? FOE_TYPES[f.type].hp : f.boss ? 2 + (LV.foeHp || 1) - 1 : (LV.foeHp || 1)) + Math.min(2, state.ngp || 0) /* New Game+: tougher every round */ + (!f.boss && !VISIT && i % 4 === 1 && ctx.law && ctx.law('vest') < 0 ? 1 : 0) /* De Vestwet lost: one in four guards wears a vest */, dodgeT: 0, named: false, leanT: 0, flinch: 0, state: 'idle', react: 0, cd: 0, wind: 0, seeT: 99, path: null, pathT: 0, sx: 0, sz: 0, searchT: 0, turnT: Math.random() * 3, ta: r, vx: 0, vz: 0, vy: 0, y: 0, spin: 0, lkx: 0, lkz: 0, found: false, saw: false, wary: false, squint: 0, hold: 0, aiming: false, strT: 0, strD: 1, atkT: 0, body: false, mvx: 0, mvz: 0, headless: false, fountain: 0, smear: 0 });
      f.met = false; f.pend = pend; f.waveW = w; if (pend) f.alive = false;
      Object.assign(f, { rage: 0, hurtAt: -9, seen: false, phase: 1, argue: f.argueK || null, shield: !!f.shieldK, shHp: SHIELD.hp }); if (f.shieldM) { f.shieldM.visible = f.shield && !off; f.shieldM.userData.tray.material.color.copy(shieldM.color); }
      if (LV.paravim) f.wary = true; // always angry
      f.res = false; if (f.reserve) { f.res = !off; f.alive = false; e.visible = false; setFoeWeapon(e, null); }
      if (f.type && FOE_TYPES[f.type].phase2) f.dodge = FOE_TYPES[f.type].dodge;
      f.hpX = 1; if (bossy(f)) { const old = f.type ? FOE_TYPES[f.type].hp : 1 + (LV.foeHp || 1), nu = (f.type ? BOSS_HP[f.type] : BOSS_HP.gen[LV.foeHp || 1]) || old * 5; f.hpX = nu / old; f.hp = Math.round(f.hp * f.hpX); } // R5: boss hp from BOSS_HP (New Game+ scales with it)
      if (f.boss && help3() && soft2() >= HELP.kater) f.hp = Math.max(2, Math.round(f.hp * (HELP.bossHp - 0.1 * (soft2() - HELP.kater)))); // 60% at the third death, 30% at the sixth
      f.hp0 = f.hp; // the boss bar's length
      setFoeWeapon(e, off || pend || f.reserve ? null : w);
      e.position.set(OX + x, 0, Z0 + z); f.post = [OX + x, Z0 + z]; f.envDown = false; e.rotation.y = r; e.visible = !off && !pend && !f.reserve /* a held-back reserve stays hidden: visible and not alive, the guards next to him found a "body" (Sumaksteeg's arguing pair broke at t=0.05 s, B2) */; rag.clear(e); u.body.rotation.set(0, 0, 0); u.body.position.y = 0; u.head.visible = true; cleanBlood(e); u.arms[1].visible = true; u.bubble.visible = false; f.laser.visible = f.glint.visible = false; f.grazed = 0; f.blind = 0;
    }
    SPX.reset(JOINT, { heist: HEIST, defend: DEF, visit: VISIT }); // gun swaps per gang and the specialists (R10)
    for (const it of items) root.remove(it.g, it.ring); items.length = 0;
    if (!VISIT) for (const t of tableGuns) { dropItem(t.id, new THREE.Vector3(t.x, 0, t.z)); const it = items[items.length - 1]; if (!it) continue; it.rest = t.y; it.g.position.y = t.y; it.g.rotation.y = t.ry; it.age = 2; } // the guns lying on the tables
    for (const b of bullets) root.remove(b.m); bullets.length = 0;
    for (const p of parts) root.remove(p.m); parts.length = 0; clearCasings();
    for (const g of gibs) root.remove(g.m); gibs.length = 0;
    clearDecals();
    for (const d of doors) { d.th = 0; d.w = 0; d.g.rotation.y = d.base; d.g.position.x = d.hx; d.g.position.z = d.hz; }
    for (const p of pops) p.el.remove(); pops.length = 0;
    state.loot = R.lootAtStart; lootCrates.forEach((l, i) => { const t = VISIT ? true : REMIX ? !REMIX.loot.has(i) : (state.lootTaken[LV.id] || []).includes(i); l.taken = t; l.run = false; l.c.position.x = l.glow.position.x = l.x; l.c.position.z = l.glow.position.z = l.z; /* (a dropped gold bar goes back) */ l.c.visible = l.glow.visible = !t; });
    Object.assign(state.ammo, R.ammoAtStart); Object.assign(state.pool, R.poolAtStart);
    for (const t of tasks) { t.done = !!done || !!VISIT; if (t.reset) t.reset(t.done); }
    smoke.clear(); for (const n of nades) root.remove(n.g); nades.length = 0; for (const c of clouds) root.remove(c.m); clouds.length = 0; sightCap = Infinity; if (levelReset) levelReset(); waveReset();
    Object.assign(R, { score: 0, shieldSeen: false, combo: 0, comboT: 0, maxCombo: 0, kills: 0, execs: 0, heads: 0, glass: 0, shots: 0, hits: 0, hitShots: 0, unseen: 0, bonus: null, taken: 0, time: 0, cleared: done, revisit: done, inside: false, flee: null, results: false, lastOneShown: false, tin: false, paraAlarm: false, sideIn: false, pol: 0, foes: Math.max(1, alive().length + pendingN()) });
    if (R.loadoutAtStart) state.loadout = JSON.parse(JSON.stringify(R.loadoutAtStart)); // a restart puts back the kit you came in with
    loadKit(); P.rl = null; P.lawV = armourOf(state.loadout) && !VISIT && ctx.law && ctx.law('vest') > 0 ? 1 : 0; // De Vestwet (js/kaaskamer.js): his armour takes one hit extra
    const hearts = EASY.hp + Math.min(3, pk('tough')) + (soft() > 1 ? 1 : 0) + (soft() > 3 ? 1 : 0) + (soft2() > 1 ? 1 : 0) + (help3() && soft2() > 3 ? 1 : 0);
    Object.assign(P, { hp: hearts, maxhp: hearts, armor: armourOf(state.loadout) ? state.loadout.vest | 0 : 0, armourT: armourOf(state.loadout), helm: state.loadout.helmet ? HELMET.hits : 0, helmWorn: !!state.loadout.helmet, plateT: 0, nadeT: 0, invT: 0, lastHurt: 0, calmAt: 0, dead: false, deadT: 0, fireT: 0, bloom: 0, exec: 0, vx: 0, vz: 0, rl: null, sprint: false, stepT: 0 });
    const u = player.userData; u.body.rotation.set(0, 0, 0); u.body.position.y = 0; cleanBlood(player);
    player.position.copy(START()); player.rotation.y = Math.PI; P.last.copy(player.position);
    heistSetup(); defendSetup();
    if (ctx.score) { ctx.score.hold = 0; ctx.score.mode = 'calm'; } threatK = -1; // a retry starts calm: the last fight's 5 s music tail read GEVECHT on the fresh floor (playtest 2026-12-12 R9)
    if (state.paravim && !REMIX && enemies.some((e) => e.userData.foe.paraSkip)) setTimeout(() => { if (M.active) banner('DE PARAVIM ZIJN ER', 'Ras al Gara’s men cleared the garden for you. Settled is settled.', 3); }, 4500);
    P.slot = 1; selectSlot(P.guns[0] ? 2 : P.guns[1] ? 3 : 1, true); hideScreen(); FX.shake = FX.freeze = FX.flash = FX.hurtT = 0; M.snap = true; hud();
    freeDropped(); // what the last visit took out of the level (dropped guns, the tin, props): its GPU memory goes (playtest F2)
  }
  // ================================================================== KRUIDENBLIK (Neon Vice hidden stash): one of Dad's old spice tins per level
  // Seeded per level, so it's always in the same spot: a reachable floor cell against a wall, far from the front door. Only visible up close.
  const TIN_PAY = 400 * MX;
  let tin = null;
  function placeTin() {
    if (tin) { root.remove(tin.g); tin = null; }
    if (!state.tins || typeof state.tins !== 'object') state.tins = {};
    if (!LV || DEF || LV.hall || state.tins[LV.id] || !LV.validateFrom) return;
    const r = rng32(hashStr(LV.id + '#tin')), start = L(LV.validateFrom[0], LV.validateFrom[1]), cand = [];
    for (let z = 1; z < H - 1; z++) for (let x = 1; x < W - 1; x++) {
      if (!walkable(x, z) || G[z][x] !== '.') continue;
      const walls = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dz]) => G[z + dz][x + dx] === '#').length;
      const d = Math.hypot(OX + x + 0.5 - start.x, Z0 + z + 0.5 - start.z);
      if (walls >= 1 && d > 7) cand.push([x, z, walls * 2 + d * 0.15]);
    }
    cand.sort((a, b) => b[2] - a[2]);
    for (let tries = 0; tries < 12 && cand.length; tries++) {
      const k = Math.floor(r() * Math.min(cand.length, 25)), [x, z] = cand.splice(k, 1)[0];
      if (!path(start, L(x + 0.5, z + 0.5))) continue;
      const g = new THREE.Group(); g.position.copy(L(x + 0.5, z + 0.5));
      cyl(0.13, 0.13, 0.26, lam({ color: 0xc8641e }), 0, 0.2, 0, g, 12); // a paprika-red tin with a brass lid and a cream label
      cyl(0.135, 0.135, 0.05, lam({ color: 0xd8b040, emissive: 0x3a2a00 }), 0, 0.355, 0, g, 12);
      cyl(0.132, 0.132, 0.1, lam({ color: 0xf2ead8 }), 0, 0.2, 0, g, 12);
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.4, 20), new THREE.MeshBasicMaterial({ color: 0xe8a33d, transparent: true, opacity: 0.6, depthWrite: false }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04; g.add(ring);
      g.visible = false; root.add(g); tin = { g, ring, x, z, t: 0 }; return;
    }
  }
  function updateTin(dt) {
    if (!tin || !LV) return;
    const d = Math.hypot(tin.g.position.x - player.position.x, tin.g.position.z - player.position.z);
    tin.t += dt; tin.g.visible = d < 4.5; tin.g.rotation.y = tin.t * 1.2; tin.ring.material.opacity = 0.35 + 0.3 * Math.sin(tin.t * 4);
    if (d > 0.8 || P.dead) return;
    state.tins[LV.id] = 1; root.remove(tin.g); tin = null; R.tin = true;
    addMoney(TIN_PAY); sfx('cash'); shake(0.2); popup(player.position, '+W ' + TIN_PAY, '#e8a33d', true);
    banner('KRUIDENBLIK FOUND', `One of Dad's old spice tins, with Wilders rolled up inside. +W ${TIN_PAY} · It goes on the rack at home.`, 3.5);
  }
  function enter(id = 'spekbuurt', opts = {}) {
    if (M.active || !LEVELS[id]) return; hallWon = null;
    const inStreet = opts.inStreet && !opts.heist && !opts.defend ? opts.inStreet : null;
    closeInv(); // (in the street too: a blink as the door goes, it covers the moment the joint's shaders compile)
    const fl0 = opts.defend ? (SIEGE_LOOKS[opts.defend.looks] ? opts.defend.looks : null) : opts.visit || opts.heist ? null : gangOf(id), fresh = !LV || LV.id !== id || (LV.looksKey || null) !== fl0, tx = LEVELS[id].text || {};
    const visit = opts.visit && !opts.heist && !opts.defend ? opts.visit : null;
    const card = fresh ? { kicker: visit ? 'Naar binnen' : opts.heist ? 'Nachtklus' : opts.defend ? 'Spice war · the warehouse' : inStreet ? 'Through the door' : 'Raid', title: (tx.banner && tx.banner[0]) || id, sub: String(tx.area || '').split(' · ')[0].toLowerCase().replace(/(^|[\s-])\S/g, (c) => c.toUpperCase()), theme: 'raid', art: id, tip: visit ? 'Your own joint. The owner is in: walk up and talk. The way out is the door you came in by.' : touchWords(facTip(((t) => t[Math.floor(Math.random() * t.length)])([...TIPS, ...(tx.tips || [])]), LEVELS[id].factionName)) } : null; // a joint built for the first time gets the loading card (js/transit.js)
    transit.go(() => {
      const fl = fl0;
      if (!LV || LV.id !== id || (LV.looksKey || null) !== fl) { buildLevel(fl ? { ...LEVELS[id], foeLooks: SIEGE_LOOKS[fl].foeLooks, foeCap: SIEGE_LOOKS[fl].foeCap, faction: SIEGE_LOOKS[fl].faction, factionName: SIEGE_LOOKS[fl].factionName, ...(SIEGE_LOOKS[fl].alertLines && !opts.defend ? { alertLines: SIEGE_LOOKS[fl].alertLines } : {}), looksKey: fl } : LEVELS[id]); }
      HEIST = opts.heist || null; DEF = opts.defend || null; VISIT = visit; JOINT = opts.joint || LV.joint || (ctx.joint ? ctx.joint(id) : null); ONFOOT = (!!opts.onFoot || !!VISIT) && !HEIST && !DEF; STREET = inStreet; outer.visible = !STREET;
      if (STREET) { STREET.p0 = player.position.clone(); STREET.r0 = player.rotation.y; } if (STREET) STREET.d = STREET.apply({ x0: OX, x1: OX + W, z0: Z0, z1: Math.max(LV.bounds[3], 0) + 2.5, door: { x: OX + LV.start[0], z: 0 } }); // walked up from the open world: no van pulling up
      REMIX = DEF || VISIT ? null : HEIST ? rollRemix({ seed: hashStr(`${id}#heist#${opts.heist.day || 0}`), mod: 'nacht' }) : opts.remix && ownsLevel(id) ? rollRemix(opts.remix) : null;
      TOD = !HEIST && !DEF && ctx.tod ? ctx.tod() : null; CROWD = !VISIT && TOD && !(REMIX && REMIX.daily) && state.step === 'free' ? (LV.tour && !HEIST && !REMIX && !ownsLevel(id) && ctx.tour && ctx.tour() ? tourCrowd() : rollCrowd(id, TOD)) : null;
      if (HEIST) { REMIX.loot = new Set(lootCrates.map((l, i) => i).slice(0, HEIST.lootN || 99)); // every crate is up for grabs
        if (HEIST.kind === 'kraak') { REMIX.place = {}; REMIX.weapons = {}; rounds(HEIST.alt ? LV.alt : null); REMIX.keep = new Set(enemies.map((e, i) => i).slice(0, HEIST.guards || 10)); if (HEIST.truck) REMIX.keep.delete(LV.dockGuard); if (HEIST.truck) START = () => L(LV.dockStart[0], LV.dockStart[1]); else START = () => new THREE.Vector3(OX + LV.start[0], 0, LV.start[1]); } // De Grote Kraak: every guard walks his own round, the stake decides how many
        if (HEIST.extra) for (const i of enemies.map((e, k) => k).filter((k) => !REMIX.keep.has(k)).slice(0, HEIST.extra)) REMIX.keep.add(i); // suspicion: more guards
        if (HEIST.absent) enemies.forEach((e, k) => { if (HEIST.absent.includes(e.userData.foe.type)) REMIX.keep.delete(k); }); } // who is not in tonight (the Blokaas: plane spotting)
      const mood = LV.mood;
      M.active = true; root.visible = true; hubLights(true); clearPlayerSplats();
      saved.bg = scene.background.clone(); saved.fog = [scene.fog.color.clone(), scene.fog.near, scene.fog.far]; saved.hemi = hemi.intensity; saved.sun = sun.intensity; saved.hemiC = [hemi.color.clone(), hemi.groundColor.clone()]; saved.cs = sun.castShadow; sun.castShadow = false; // the street's sun shadow pass drew the whole level again on sunny days: 39.6k -> 23k triangles (playtest 2026-12-12 F3)
      scene.background.set(mood.bg); scene.fog.color.set(mood.bg); scene.fog.near = mood.fogNear; scene.fog.far = mood.fogFar; hemi.intensity = mood.hemi; sun.intensity = mood.sun; if (mood.sky) hemi.color.set(mood.sky); if (mood.ground) hemi.groundColor.set(mood.ground); // optional per-level ambient colours
      lights.forEach(([l, k]) => { l.intensity = k; });
      if (TOD && TOD.n < 1 && !(REMIX && REMIX.m.dark)) { // a raid by day: the sky outside is light and the place is lit by it (the moods above are the night look)
        const d = 1 - TOD.n, sky = new THREE.Color(0x8fb8d8).lerp(new THREE.Color(0xe09a5a), Math.min(1, (TOD.dusk || 0) * 0.7));
        scene.background.lerp(sky, d * 0.85); scene.fog.color.copy(scene.background); hemi.intensity *= 1 + 1.3 * d; sun.intensity *= 1 + 1.5 * d; }
      if (REMIX && REMIX.m.dark) { lights.forEach(([l, k]) => { l.intensity = k * 0.2; }); hemi.intensity *= 0.45; sun.intensity *= 0.4; }
      setBounds({ x0: OX + LV.bounds[0], x1: OX + LV.bounds[1], z0: LV.bounds[2], z1: LV.bounds[3] });
      R.lootAtStart = state.loot || 0; saveOwnAmmo(); R.ammoAtStart = { ...state.ammo }; R.poolAtStart = { ...state.pool }; R.loadoutAtStart = JSON.parse(JSON.stringify(state.loadout));
      resetFloor(); placeTin(); parkSetup(); if (VISIT) PK.on = false; padRaidLights(true);
      setArea(LV.text.area);
      raidSteps.reset(); stepT = 0; // the objective box becomes the live step list (stepsTick)
      startArrive(() => { if (VISIT) { holster(); syncHeld(); raidSteps.reset(); if (VISIT.onIn) VISIT.onIn({ id: LV.id, start: START().clone(), spots: enemies.map((e) => { const [x, z, r] = e.userData.foe.spawn; return { x: OX + x, z: Z0 + z, r, boss: !!e.userData.foe.boss }; }) }); return; } if (ctx.arrived) ctx.arrived({ id: LV.id, start: START().clone(), van: van.position.clone(), heist: !!HEIST, defend: !!DEF }); if (DEF) banner('SPICE WAR', `The ${DEF.faction || 'Lampas'} are coming for the warehouse. Three waves. Keep them off the Naknikim.`, 4.5); else if (HEIST) banner(HEIST.kind === 'kraak' ? 'DE GROTE KRAAK' : `NACHTKLUS · ${HEIST.title || LV.text.area}`, (HEIST.kind === 'kraak' ? `${HEIST.lootN} ${LV.lootWord ? LV.lootWord[1] : 'crates of saffron'}. One night. ` : '') + (HEIST.gold ? (HEIST.cased ? 'You have the code, and their sight cones show on the floor.' : 'No code: the vault needs a drill, and a drill is loud.') : HEIST.cased ? 'You have the floor plan: their sight cones show on the floor. Stay out of them.' : 'No floor plan. Stay in the dark, walk, do not run.') + (HEIST.nv ? ' N: night vision.' : '') + (HEIST.gold ? ' One bar fills both hands: firing drops it.' : ' Only silenced shots stay quiet. E grabs, the van takes the bag.'), 5); else if (REMIX) banner(REMIX.retake ? `TAKE IT BACK · ${REMIX.m.name}` : REMIX.daily ? `DAILY CHALLENGE · ${REMIX.m.name}` : `REMIX · ${REMIX.m.name}`, facTip(REMIX.m.line, LV.factionName), 4); else if (!ownsLevel(LV.id)) banner(LV.text.banner[0], LV.text.banner[1], 3.5, ctx.bannerControls && !ctx.bannerControls() ? '' : ' ' + controlsLine()); introBan = bannerT > 0; }); // the controls only for the first raids (js/fightfocus.js)
    }, card ? { card } : { label: (tx.banner && tx.banner[0]) || id, theme: 'raid' });
  }
  // the home street's lamps, shop and warehouse lights stay behind while a mission runs: switched off (not just dimmed),
  // every lit surface in the level stops paying for lights a few hundred metres away. Each material keeps a compiled
  // shader per light setup, so after the first trip neither going in nor coming home recompiles anything.
  let hubOff = [];
  function hubLights(off) {
    if (off) { poolSuspend(); hubOff = []; /* js/lightpool.js steps aside first: a raid lights itself the old way */ scene.traverse((o) => { if ((o.isPointLight || o.isSpotLight) && o.visible && o !== flashL && !lights.some(([l]) => l === o)) { let x = o.parent; while (x && x !== root) x = x.parent; if (!x) { o.visible = false; hubOff.push(o); } } }); }
    else { for (const o of hubOff) o.visible = true; hubOff = []; poolResume(); }
  }
  // every lit (and unlit: the key holds the light counts for all of them) material compiles one shader per point-light count, and
  // the levels light 9-16 lamps: each new level recompiled ~25-35 programs on entry (playtest F4). Dark spare lights round the
  // count up to a multiple of 4, so all raids share two or three light setups. Intensity 0 lights add nothing to the picture
  const padLights = [];
  function padRaidLights(on) {
    for (const l of padLights) l.visible = false; if (!on) return;
    let n = 0; const shown = (o) => { for (let q = o; q; q = q.parent) { if (!q.visible) return false; if (q === scene) return true; } return false; };
    scene.traverse((o) => { if (o.isPointLight && shown(o)) n++; });
    const want = Math.ceil(n / 4) * 4 - n;
    while (padLights.length < want) { const l = new THREE.PointLight(0x000000, 0, 1, 2); l.position.set(0, -500, 0); l.castShadow = false; scene.add(l); padLights.push(l); }
    for (let i = 0; i < want; i++) padLights[i].visible = true;
  }
  function exit() {
    fleePay(); closeInv(); const vis = VISIT;
    transit.go(() => {
      if (ctx.parkDone && PK.on) ctx.parkDone({ paid: PK.paid, how: PK.how, level: LV.id }); PK.on = false; parkUi();
      if (ctx.left) ctx.left(); setNV(false); saveOwnAmmo(); M.active = false; feel.update({ on: false, el: ctx.canvas }); root.visible = false; padRaidLights(false); hubLights(false); REMIX = null; HEIST = null; SPX.clear(); heistSetup(); heistHud(); DEF = null; defendSetup(); clearPlayerSplats(); P.rl = null; reloadEl.style.display = 'none';
      scene.background.copy(saved.bg); scene.fog.color.copy(saved.fog[0]); scene.fog.near = saved.fog[1]; scene.fog.far = saved.fog[2]; hemi.intensity = saved.hemi; if (saved.hemiC) { hemi.color.copy(saved.hemiC[0]); hemi.groundColor.copy(saved.hemiC[1]); } sun.intensity = saved.sun; if (saved.cs != null) sun.castShadow = saved.cs;
      lights.forEach(([l]) => { l.intensity = 0; }); flashL.intensity = 0;
      setBounds(null);
      R.lootAtStart = state.loot || 0;
      commitKit(); // guns, rounds and the vest you walk out with come home with you
      holster(); syncHeld(); equip(false); // back on the street: Eddy puts the Maboota away (js/maboota.js)
      const u = player.userData; u.body.rotation.set(0, 0, 0); u.body.position.y = 0; cleanBlood(player);
      player.position.set(5.3, 0, -5.8); player.rotation.y = Math.PI; if (ctx.snapCam) ctx.snapCam(); // the camera starts at home, not gliding in from the level: transit's wide warm-up draw from out there uploaded half the town (boats, the far kade) for nothing
      setArea('KAASLAND · KIPKRUIDENKWARTIER'); hideScreen(); introBan = false; document.body.classList.remove('raid-intro'); for (const p of pops) p.el.remove(); pops.length = 0;
      vigEl.style.opacity = flashEl.style.opacity = 0; flashEl._o = vigEl._b = null; bannerEl.style.opacity = 0; bannerT = 0; /* its timer only runs in a raid: time left over let the next device switch (onInputMode) draw it again on the street, for good */ threatEl.style.display = bossEl.style.display = pulseEl.style.display = 'none'; bossKey = ''; threatK = -1; hud();
      updateObjective(); if (ctx.save) ctx.save();
      VISIT = null; if (vis && vis.onOut) vis.onOut();
      { const r = root; setTimeout(() => freeLevel(r), 1500); } // the left level's GPU copies (see freeLevel)
    }, vis ? { label: vis.label || 'Naar buiten', theme: 'room' } : { label: 'Kipkruidenkwartier', theme: 'home' });
  }
  // the weapon at your feet: the [E] label / ACTIE chip names it, its class and its rounds
  addInteract({ get obj() { const it = nearItem(); return it ? it.g : null; }, lift: 0.7, low: () => !!nearestDowned(), pos: () => (nearItem() || { g: player }).g.position, r: 1.3, enabled: () => M.active && !P.dead && !R.results && !ARR && !!nearItem(), label: () => { const it = nearItem(), W2 = WD[it.id]; const n = isGun(it.id) && !W2.toss ? ` · ${it.ammo} ${it.ammo === 1 ? 'kogel' : 'kogels'}` : ''; return `Pak: ${W2.name} (${CLASS_NL[classOf(it.id)]})${n}`; }, act: () => grab() });
  // a spice crate: the [E] label / ACTIE chip names it, and says "step closer" a little past the reach, where E did nothing without a word (pt14 s2 #8)
  const crateD = (l) => Math.hypot(l.c.position.x - player.position.x, l.c.position.z - player.position.z), nearCrate = () => { let b = null, bd = CRATE_R + 0.5; for (const l of lootCrates) if (!l.taken && l.c.visible) { const d = crateD(l); if (d < bd) { bd = d; b = l; } } return b; };
  addInteract({ get obj() { const l = nearCrate(); return l ? l.c : null; }, pos: () => (nearCrate() || { c: player }).c.position, r: CRATE_R + 0.5, enabled: () => M.active && !P.dead && !R.results && !ARR && !VISIT && !!nearCrate(), label: () => (HEIST && HEIST.gold ? (crateD(nearCrate()) < CRATE_R ? 'Pak: gold bar · both hands' : 'Gold bar · step closer') : clamped() ? 'Clamped to the wall' : LV.lootLook === 'doek' ? (crateD(nearCrate()) < CRATE_R ? 'Pak: a small painting' : 'A small painting · step closer') : crateD(nearCrate()) < CRATE_R ? 'Pak: spice crate' : 'Spice crate · step closer'), act: () => { const l = nearCrate(); if (l && crateD(l) < CRATE_R) grab(); else popup(player.position, 'STEP CLOSER', '#c9ae86'); } });
  // a floored Lampas: ACTIE finishes him (the [E] label / the ACTIE chip says so)
  addInteract({ get obj() { return nearestDowned(); }, lift: 0.9, pos: () => (nearestDowned() || player).position, r: 1.2, enabled: () => M.active && !P.dead && !R.results && !ARR && !!nearestDowned(), label: () => 'Afmaken · executie', act: () => { const d = nearestDowned(); if (d) execute(d); } });
  addInteract({ get obj() { return SPX.flare ? SPX.flare.g : null; }, lift: 0.9, pos: () => (SPX.flare ? SPX.flare.g : player).position, r: SPX.SPEC.flare.reach, enabled: () => M.active && SPX.canStamp(), label: () => 'Stamp out the flare', act: () => SPX.stamp() });
  addInteract({ get obj() { const t = nearTask(); return t ? t.obj : van; }, pos: () => (nearTask() || { pos: van.position }).pos, r: 2.5, enabled: () => M.active && !P.dead && !R.results && !ARR && !!nearTask(), label: () => nearTask().label, act: () => doTask(nearTask()) });
  { const dv = new THREE.Vector3(); addInteract({ pos: () => dv.set(OX + LV.start[0], 0, 0.3), r: 2.3, enabled: () => M.active && !!VISIT && !ARR && !state.inDialogue, label: () => 'Naar buiten', act: () => exit() }); } // a visit ends at the front door
  addInteract({ get obj() { return van; }, pos: () => van.position, r: 4.2, enabled: () => M.active && !VISIT && !P.dead && !R.results && !ARR, label: () => DEF ? 'Oofmobiel · give up the warehouse' : HEIST ? (HS.bag.filter((x) => x !== '-').length ? 'Oofmobiel · stash the bag' : HS.banked.length || HS.cash ? 'Oofmobiel · drive home with the haul' : 'Oofmobiel · give up, drive home') : ownsLevel(LV.id) ? 'Oofmobiel · drive home' : 'Oofmobiel · retreat to Kipkruidenkwartier', act: () => (DEF ? defendEnd(false) : HEIST ? heistVan() : PK.clamped && ctx.clampChoice ? ctx.clampChoice((ok) => { if (ok) { PK.clamped = false; if (PK.clampM) PK.clampM.visible = false; exit(); } }) : exit()) });

  // ================================================================== BACKUP (spawns with { wave: 1 } + def.waveCar)
  // Backup Lampas wait off-map. The first loud shot (or the floor running low: def.waveAt) calls them: a car pulls up on the
  // street a few seconds later and they jump out searching for Eddy. The floor only clears once they are down too.
  const WV = { fired: false, t: 0, arrived: false, car: null, solid: null };
  const pendingN = () => enemies.filter((e) => e.userData.foe.pend).length;
  const wavePending = () => enemies.some((e) => e.userData.foe.pend);
  function callBackup(soon) {
    if (WV.fired) { if (soon && !WV.arrived && WV.t < -1.5) WV.t = -1.5; return; } // already on its way: the floor running low hurries it
    if (!M.active || !LV || HEIST || DEF || R.results || !wavePending()) return;
    WV.fired = true; WV.arrived = false; WV.t = soon ? -1.5 : -5; // seconds until the car turns into the street
  }
  function waveReset() {
    Object.assign(WV, { fired: false, t: 0, arrived: false });
    if (WV.car) WV.car.visible = false;
    if (WV.solid) WV.solid.off = true;
  }
  function waveTick(dt) {
    if (!WV.fired || WV.arrived) return;
    const t0 = WV.t; WV.t += dt; const c = LV.waveCar;
    if (t0 < 0 && WV.t >= 0) { beep(70, 1.6, 'sawtooth', 0.05); beep(48, 1.6, 'square', 0.035); }
    if (WV.t < 0) return;
    const u = c ? Math.min(1, WV.t / 2.2) : 1, k = 1 - Math.pow(1 - u, 3);
    if (WV.car) { WV.car.visible = true; WV.car.position.set(OX + c.from[0] + (c.to[0] - c.from[0]) * k, 0, c.from[1] + (c.to[1] - c.from[1]) * k); }
    if (u < 1) return;
    WV.arrived = true; if (WV.solid) WV.solid.off = false;
    beep(1900, 0.25, 'triangle', 0.02); sfx('door'); shake(0.2);
    const T2 = LV.text.waveBanner || ['BACKUP', 'More of them, out on the street.']; if (!P.dead) banner(T2[0], T2[1], 2.4);
    for (const e of enemies) {
      const f = e.userData.foe; if (!f.pend) continue;
      f.pend = false; f.alive = true; e.visible = true; setFoeWeapon(e, f.waveW);
      f.state = 'search'; f.wary = true; f.sx = player.position.x; f.sz = player.position.z; f.searchT = 0; f.path = null;
      say(e.userData.bubble, ['Waar is hij?!', 'Kees belde. Waar is die Eddy?', 'Lampas! Achter me aan!'][f.id % 3], '#ff7a1a');
    }
    hud();
  }

  // ================================================================== PARKING (def.parking: the van stops in a paid bay)
  // Pay at the parkeermeter (walk there: def.parking.cost) or by app (B or the HUD button: def.parking.app, a fee for the
  // convenience). The gemeente scan car drives by once per visit; an unpaid bay gets a ticket (ctx.parkTicket: js/garage.js keeps
  // them). When tickets pile up, a handhaver walks over and clamps the Oofmobiel (ctx.clampVan); it won't drive off until paid or cut.
  const PK = { on: false, paid: false, how: null, t: 0, paidT: -9, scanAt: 50, hinted: false, warned: false, scanned: false, clamped: false, car: null, cam: null, warden: null, ws: null, clampM: null, meter: null };
  const meterHit = new THREE.Mesh(new THREE.BoxGeometry(0.8, 2, 0.8), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
  const parkEl = mk('nvPark');
  css.textContent += `#nvPark{position:fixed;left:22px;bottom:92px;z-index:6;display:none;font:9px 'Press Start 2P',monospace;color:#fff;background:#1f4fa0;border:2px solid #9ab8ff;box-shadow:3px 3px 0 #0a1a3a;padding:8px 10px;cursor:pointer;line-height:1.5;text-shadow:1px 1px 0 #000}
    #nvPark.paid{background:#2a5a2a;border-color:#8ad88a;cursor:default}#nvPark small{display:block;font-size:8px;color:#c8d8ff}#nvPark .p{background:#fff;color:#1f4fa0;padding:1px 4px;margin-right:4px}
    body.touch #nvPark{bottom:auto;top:calc(150px + env(safe-area-inset-top));left:calc(12px + env(safe-area-inset-left))}`;
  parkEl.addEventListener('click', (e) => { e.stopPropagation(); payParking('app'); });
  function parkUi() {
    const show = M.active && PK.on && !ARR && !R.results && (PK.paid ? PK.t - PK.paidT < 3 : !PK.scanned); // gone once paid, or once the scan car has been
    parkEl.style.display = show ? 'block' : 'none'; if (!show) return;
    if (!document.body.classList.contains('touch')) { const t = hudEl.getBoundingClientRect().top; parkEl.style.bottom = (t > 0 && t < innerHeight ? Math.max(92, Math.round(innerHeight - t + 10)) : 92) + 'px'; } else parkEl.style.bottom = ''; // desktop: above the hearts, not on them (G4)
    const P2 = LV.parking;
    parkEl.className = PK.paid ? 'paid' : '';
    parkEl.innerHTML = PK.paid ? `<b class="p">P</b> BETAALD${PK.how === 'app' ? ' VIA APP' : ''}` : `<b class="p">P</b> PARKEREN · ${glyph('B')} APP W ${P2.app}<small>or the meter by the shop: W ${P2.cost}${PK.warned && !PK.scanned ? ' · SCANAUTO!' : ''}</small>`;
  }
  function parkSetup() {
    Object.assign(PK, { on: !!(LV.parking && !HEIST && !DEF && Object.keys(state.owned || {}).length), /* no paid bay on the very first raid: it has enough to teach (gameplay audit G4) */ paid: false, how: null, t: 0, paidT: -9, scanAt: 42 + Math.random() * 25, hinted: false, warned: false, scanned: false, clamped: false });
    if (PK.car) { PK.car.visible = false; PK.car.position.x = OX + W + 30; }
    if (PK.warden) { PK.warden.visible = false; PK.ws = null; }
    if (PK.clampM) PK.clampM.visible = false;
    if (PK.on && ctx.tip) setTimeout(() => { if (M.active && PK.on) ctx.tip('parking'); }, 9000);
    parkUi();
  }
  function payParking(how) {
    if (!M.active || !PK.on || PK.paid || P.dead || ARR) return;
    const cost = how === 'app' ? LV.parking.app : LV.parking.cost;
    if ((state.money || 0) < cost) { popup(player.position, 'GEEN GELD', '#e46a4c'); sfx('empty'); return; }
    addMoney(-cost); PK.paid = true; PK.how = how; PK.paidT = PK.t;
    sfx('pick'); popup(how === 'app' || !PK.meter ? player.position : PK.meter, how === 'app' ? `BETAALD · −W ${cost}` : `KAARTJE · −W ${cost}`, '#8ad88a', true);
    if (how === 'meter') alertNoise(PK.meter || player.position, 2.5); // the meter beeps
    parkUi();
  }
  function parkTick(dt) {
    if (!PK.on) return;
    PK.t += dt;
    if (!PK.hinted && PK.t > 5.5) PK.hinted = true; // the step list shows the parking (with the scan car's countdown) and Shooki's tip explains it: no banner on top
    if (!PK.scanned && !PK.paid && !PK.warned && PK.t > PK.scanAt - 9) { PK.warned = true; if (threatK < 2) banner('SCANAUTO', `The gemeente scan car is turning into the street. Pay now: app (${glyph('B')}) or the meter.`, 3); beep(660, 0.12, 'square', 0.03); }
    if (PK.car && PK.t >= PK.scanAt && PK.car.position.x > OX - 30) { // the scan car drives east → west along the far lane
      const was = PK.car.position.x; PK.car.visible = true; PK.car.position.x -= 7 * dt;
      if (PK.cam) PK.cam.rotation.y += dt * 4;
      if (!PK.scanned && was >= VAN_PARK && PK.car.position.x < VAN_PARK) { PK.scanned = true; if (!PK.paid) ticket(); }
      if (PK.car.position.x <= OX - 30) PK.car.visible = false;
    }
    if (PK.ws) wardenTick(dt);
    if (Math.floor(PK.t * 4) !== Math.floor((PK.t - dt) * 4)) parkUi();
  }
  function ticket() {
    const r = ctx.parkTicket ? ctx.parkTicket(LV.id) : { fine: 95, n: 1, clamp: false };
    popup(van.position, `BON · W ${r.fine}`, '#ffd36b', true); beep(1200, 0.08, 'square', 0.03); setTimeout(() => beep(900, 0.1, 'square', 0.03), 110);
    banner('NAHEFFINGSAANSLAG', r.clamp ? `Ticket: W ${r.fine}. That's ${r.n} open tickets: a handhaver is coming for the van.` : `Ticket: W ${r.fine}. Pay it in the Garage tab on the PC, or the tax inspector collects it with interest.`, 3.5);
    if (r.clamp && PK.warden) { PK.warden.visible = true; PK.warden.position.set(OX - 3, 0, 1.6); PK.ws = { st: 'walk', t: 0 }; }
  }
  const bubbleOf = (p) => { if (!p.userData.bubble) { p.userData.bubble = bubble(); p.add(p.userData.bubble); p.userData.bubble.position.set(0, 2.5, 0); } return p.userData.bubble; };
  function wardenTick(dt) {
    const p = PK.warden, s = PK.ws, to = s.st === 'leave' ? new THREE.Vector3(OX - 6, 0, 1.6) : new THREE.Vector3(VAN_PARK - 2.3, 0, 2.6);
    if (s.st === 'clamp') {
      s.t += dt; p.userData.body.rotation.x = -0.5;
      if (s.t > 3.2) {
        p.userData.body.rotation.x = 0; s.st = 'leave'; PK.clamped = true; if (PK.clampM) PK.clampM.visible = true; if (ctx.clampVan) ctx.clampVan();
        sfx('thud'); popup(van.position, 'WIELKLEM!', '#ffd23a', true); banner('WIELKLEM', 'The handhaver clamped the Oofmobiel. Pay the fine at the van, or call Mo.', 3.5); say(bubbleOf(p), 'Fijne dag nog, meneer.', '#9ab8ff');
      }
      return;
    }
    const d = to.clone().sub(p.position); d.y = 0; const L2 = d.length();
    if (L2 < 0.1) { if (s.st === 'walk') { s.st = 'clamp'; s.t = 0; p.rotation.y = Math.PI / 2; } else { p.visible = false; PK.ws = null; } return; }
    p.rotation.y = Math.atan2(d.x, d.z); p.position.addScaledVector(d.normalize(), Math.min(L2, 1.7 * dt)); animate(p, 1.7, dt);
  }
  addInteract({ obj: meterHit, pos: () => meterHit.position, r: 1.6, enabled: () => M.active && PK.on && !PK.paid && !P.dead && !ARR && !R.results, label: () => `Parkeermeter · pay W ${LV.parking.cost}`, act: () => payParking('meter') });

  // ================================================================== NAVIGATION (def.roomNames, def.minimap, def.guide)
  // The room you're in shows under the score; a minimap sits in the corner; when only a few enemies are left (or the floor is
  // clear), an amber arrow on the floor points the way: to the nearest one, or back to the van.
  let navRoom = '', navT = 0, navTarget = null, mapBase = null;
  const ROAD = 7; // the minimap also shows this many metres of road below the grid (the van)
  const MC = 4;   // minimap pixels per cell
  const mapEl = document.createElement('canvas'); mapEl.id = 'nvMap'; document.body.appendChild(mapEl);
  css.textContent += `#nvMap{position:fixed;right:24px;bottom:20px;z-index:5;display:none;border:2px solid #e8a33d;box-shadow:4px 4px 0 #7a2e1a;background:#120c14;image-rendering:pixelated;opacity:.9;pointer-events:none}
    @media (max-width:820px),(max-height:500px){#nvMap{transform:scale(.75);transform-origin:right bottom;right:10px;bottom:10px}}
    body.touch #nvMap{bottom:auto;top:calc(150px + env(safe-area-inset-top));right:calc(12px + env(safe-area-inset-right));transform:scale(.75);transform-origin:right top}`;
  const arrow = (() => {
    const s = new THREE.Shape(); s.moveTo(0, 0.55); s.lineTo(0.38, 0.05); s.lineTo(0.14, 0.05); s.lineTo(0.14, -0.4); s.lineTo(-0.14, -0.4); s.lineTo(-0.14, 0.05); s.lineTo(-0.38, 0.05); s.closePath();
    const m = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ color: 0xe8a33d, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2;
    const g = new THREE.Group(); g.add(m); g.visible = false; m.renderOrder = 3; return g;
  })();
  function buildExtras(def, carIn) {
    root.add(arrow, meterHit); arrow.visible = false; navRoom = ''; navTarget = null;
    // the backup car
    WV.car = null; WV.solid = null;
    if (def.waveCar) { const c = def.waveCar; WV.car = carIn(OX + c.from[0], c.from[1], c.color, c.rot || 0, false, -1); WV.car.visible = false; WV.solid = solid(OX + c.to[0] - 2.3, OX + c.to[0] + 2.3, c.to[1] - 0.95, c.to[1] + 0.95); WV.solid.off = true; }
    // parking: the scan car, the handhaver, the clamp, the meter's hitbox
    PK.car = PK.warden = PK.clampM = PK.meter = PK.cam = null; PK.ws = null;
    if (def.parking) {
      const [mx, mz] = def.parking.meter; PK.meter = L(mx + 0.5, mz + 0.5); meterHit.position.copy(PK.meter).setY(1);
      PK.car = carIn(OX + W + 30, 8.6, 0xf2f2f2, Math.PI, false, -1); PK.car.visible = false;
      const rig = new THREE.Group(); rig.position.y = 1.75; PK.car.add(rig);
      box(1.4, 0.12, 0.9, lam({ color: 0xe8e8e8 }), 0, 0, 0, rig, false);
      const cam = new THREE.Group(); cam.position.y = 0.25; rig.add(cam); PK.cam = cam;
      for (const s of [-1, 1]) box(0.22, 0.2, 0.3, lam({ color: 0x1a1a1a }), s * 0.45, 0, 0, cam, false);
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.22), new THREE.MeshBasicMaterial({ map: signTex([{ t: 'HANDHAVING · GEMEENTE KAASLAND', size: 26 }], '#1f4fa0', '#ffd23a', 512, 48), side: THREE.DoubleSide }));
      strip.position.set(0, 0.25, 0.47); rig.add(strip);
      PK.warden = makePerson({ head: { skin: 0xd8a880, hair: '#2a2a2a', brow: '#222', hairLine: 88, sideLine: 116, backLine: 150, mouth: 'smile', iris: '#3a3a3a' }, capColor: 0x1a2a4a, front: '#1a2a4a', shirt: 0x1a2a4a, pants: 0x1a1a22, shoes: 0x111111, belly: 0.5, skin: 0xd8a880 });
      scene.remove(PK.warden); root.add(PK.warden); PK.warden.visible = false;
      const cl = new THREE.Group(); cl.position.set(VAN_PARK - 1.8, 0, 3.32);
      box(0.5, 0.5, 0.12, lam({ color: 0xffd23a }), 0, 0.38, 0, cl, false); box(0.12, 0.12, 0.5, lam({ color: 0xffd23a }), 0, 0.38, 0.22, cl, false);
      const tri = new THREE.Mesh(new THREE.CircleGeometry(0.14, 3), new THREE.MeshBasicMaterial({ color: 0xc8202a })); tri.position.set(0, 0.42, -0.07); tri.rotation.y = Math.PI; cl.add(tri);
      cl.visible = false; root.add(cl); PK.clampM = cl;
    }
    // the minimap's background: walls, doors, glass, furniture, floor, the road
    mapBase = null;
    if (def.minimap) {
      const c = document.createElement('canvas'); c.width = W * MC; c.height = (H + ROAD) * MC; const g = c.getContext('2d');
      g.fillStyle = '#2a2830'; g.fillRect(0, H * MC, W * MC, ROAD * MC); // the road
      g.fillStyle = '#d8d8d8'; for (let x = 0; x < W; x += 4) g.fillRect(x * MC, (H + 7.2) * MC, 2 * MC, 1);
      for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
        const ch = G[z][x]; g.fillStyle = ch === '#' ? '#120c14' : ch === '%' ? '#7ac8f0' : ch === 'D' ? '#e8a33d' : isBlock(ch) ? '#6a5048' : '#c8b49a';
        g.fillRect(x * MC, z * MC, MC, MC);
      }
      mapEl.width = c.width; mapEl.height = c.height; mapBase = c;
    }
  }
  function roomOf(px, pz) {
    const x = Math.floor(px - OX), z = Math.floor(pz - Z0);
    for (const [name, x0, z0, x1, z1] of LV.rooms) if (x >= x0 && x <= x1 && z >= z0 && z <= z1) return name;
    return null;
  }
  function navTick(dt) {
    navT -= dt;
    if (LV.roomNames) { const r = roomOf(player.position.x, player.position.z), n = r ? LV.roomNames[r] || '' : player.position.z > 0 ? 'DE STRAAT' : navRoom; if (n !== navRoom) { navRoom = n; hud(); } }
    // the guide arrow: recomputed twice a second
    if (LV.guide && navT <= 0) {
      navT = 0.5; navTarget = null;
      const left = alive(), busy = left.some((e) => e.userData.foe.state === 'chase' && e.userData.foe.seeT < 2);
      if (!P.dead && !HEIST && !DEF && !busy) {
        let p = null;
        if (R.cleared && !wavePending()) p = path(player.position, L(LV.validateFrom[0], LV.validateFrom[1]));
        else if (left.length && left.length <= (LV.waveAt ?? 3) && !wavePending()) for (const e of left) { const q = path(player.position, e.position); if (q && (!p || q.length < p.length)) p = q; }
        else if (!left.length && !wavePending()) for (const t of tasks) if (!t.done && !t.optional) { const q = path(player.position, t.pos); if (q && (!p || q.length < p.length)) p = q; } // targets left: to the nearest (R1)
        navTarget = p && p.length > 3 ? p[Math.min(2, p.length - 1)] : null;
      }
    }
    arrow.visible = !!navTarget && !P.dead;
    if (arrow.visible) {
      const a = Math.atan2(navTarget.x - player.position.x, navTarget.z - player.position.z);
      arrow.rotation.y = a; arrow.position.set(player.position.x + Math.sin(a) * 1.25, 0.06, player.position.z + Math.cos(a) * 1.25);
      arrow.children[0].material.opacity = 0.55 + Math.sin(R.time * 6) * 0.25;
    }
    // the minimap: ten frames a second
    if (mapBase && Math.floor(R.time * 10) !== Math.floor((R.time - dt) * 10)) drawMap();
  }
  function drawMap() {
    const g = mapEl.getContext('2d'), toX = (wx) => (wx - OX) * MC, toZ = (wz) => (wz - Z0) * MC;
    g.drawImage(mapBase, 0, 0);
    g.fillStyle = '#ffd23a'; lootCrates.forEach((l) => { if (!l.taken && l.c.visible) g.fillRect(toX(l.c.position.x) - 1, toZ(l.c.position.z) - 1, 3, 3); });
    g.fillStyle = PK.clamped ? '#ffd23a' : '#3a6ad8'; g.fillRect(toX(van.position.x) - 3 * MC, toZ(van.position.z) - MC / 2, 6 * MC, MC * 1.2); // the Oofmobiel
    const few = alive().length <= (LV.waveAt ?? 3), blink = Math.floor(R.time * 3) % 2;
    for (const e of enemies) { const f = e.userData.foe; if (!f.alive || !e.visible) continue; if (f.state !== 'chase' && (!few || blink)) continue; g.fillStyle = '#ff3a3a'; g.fillRect(toX(e.position.x) - 1.5, toZ(e.position.z) - 1.5, 3, 3); }
    const px = toX(player.position.x), pz = toZ(player.position.z), a = player.rotation.y;
    g.strokeStyle = '#ffffff'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(px, pz); g.lineTo(px + Math.sin(a) * 6, pz + Math.cos(a) * 6); g.stroke();
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(px, pz, 2.6, 0, 7); g.fill();
  }

  // ================================================================== KILLS, KNOCKDOWNS, SCORE
  function addKillScore(e, type, unseen) {
    R.combo++; R.comboT = 3.5 + 0.75 * pk('adren'); R.maxCombo = Math.max(R.maxCombo, R.combo);
    const pts = Math.round((KILLPTS[type] || 300) * comboX(R.combo) / 10) * 10;
    R.score += pts; popup(e.position, '+W ' + pts.toLocaleString('nl-NL') + (R.combo > 1 ? '  ×' + comboX(R.combo) : '') + (unseen ? '  UNSEEN' : ''), R.combo > 2 ? '#f08a3c' : '#b9d46e');
  }
  function poseDown(e, k) { const u = e.userData; u.body.rotation.x = -1.5 * k; u.body.position.y = 0.12 * k; }
  function launch(e, type, dir) { // Neon Vice launchBody: shotguns and blasts lift bodies off the floor and spin them
    const f = e.userData.foe, kb = (FORCE[type] || 4) * rnd(0.85, 1.15) / f.mass;
    f.vx = dir[0] * kb; f.vz = dir[1] * kb; f.vy = (SHOT_GUN(type) || type === 'boom') ? kb * 0.32 : kb * 0.12; f.y = 0.001; f.spin = rnd(-1, 1) * kb * 0.35; f.body = true;
  }
  function oldMan(e, dir) { // the night watchman of the Rijkskruidmuseum: he goes down, he gets up, and he rings the bell
    const f = e.userData.foe; if (f.down > 0) return; knockdown(e, dir); say(e.userData.bubble, 'Ik ben eenenzeventig!', '#ff7a1a'); popup(e.position, 'EDDY! HE IS 71!', '#ff5a40', true); if (HEIST && !HS.loud) heistAlarm(200);
  }
  function killEnemy(e, type, dir) {
    const f = e.userData.foe; if (!f.alive) return; if (f.type && FOE_TYPES[f.type].old) { oldMan(e, dir); return; }
    f.alive = false; f.down = 0; f.wind = 0; f.laser.visible = f.glint.visible = false; e.userData.bubble.visible = false;
    if (f.shield) dropShield(e, dir);
    if (LV.paravim) wraak(e);
    if (f.weapon && isGun(f.weapon) && !VISIT && Math.random() < AI_TUNE.sidearmP) { const g = P.guns.find((g) => g && AI_TUNE.sidearm[WD[g.id].cal] && WD[g.id].cal !== WD[f.weapon].cal); if (g) { const [a, b] = AI_TUNE.sidearmN; dropItem(AI_TUNE.sidearm[WD[g.id].cal], e.position, -dir[0] * 1.5 + rnd(-1, 1), -dir[1] * 1.5 + rnd(-1, 1), a + Math.floor(Math.random() * (b - a + 1))); } } // R11: a gunman's spare pistol, so a bought 9mm gun doesn't run dry where his men carry .22s
    if (f.weapon) { dropItem(f.weapon, e.position, dir[0] * 3, dir[1] * 3); setFoeWeapon(e, null); }
    launch(e, type, dir);
    e.rotation.y = Math.atan2(-dir[0], -dir[1]); poseDown(e, 1); rag.start(e, type === 'boom' ? 10 : FORCE[type] || 4, dir);
    const sg = SHOT_GUN(type);
    bloody(e, type === 'exec' || sg || type === 'boom' ? 3 : 2);
    bloodBurst(e.position, dir, sg || type === 'exec' || type === 'boom' ? 40 : 22, sg ? 6 : 4);
    floorDecal(e.position.x + dir[0] * 0.3, e.position.z + dir[1] * 0.3, 1.1 + Math.random() * 0.4, Math.random() * 6);
    addPool(e, sg || type === 'exec' || type === 'boom');
    // gore (Neon Vice dismember): shotguns up close take heads and arms, bats sometimes
    const pd = e.position.distanceTo(player.position);
    if (sg && pd < 3.2) { if (Math.random() < 0.55) headPop(e, dir); else limbOff(e, dir); }
    else if (['revolver', 'golddeagle'].includes(type) && pd < 5 && Math.random() < 0.35) headPop(e, dir);
    else if ((['machete', 'katana'].includes(type) && Math.random() < 0.45) || (type === 'bat' && Math.random() < 0.2) || (isGun(type) && Math.random() < 0.08)) limbOff(e, dir);
    sfx('splat'); FX.freeze = type === 'exec' ? 0.14 : 0.045; shake(sg ? 0.4 : 0.25);
    R.kills++; if (type === 'exec') R.execs++; if (!f.saw) R.unseen++; addKillScore(e, type, !f.saw);
    // multi-kills, first blood and heavy kills get their moment
    const mk = R.mk || (R.mk = { n: 0, t: -9 }); mk.n = R.time - mk.t < 1.3 ? mk.n + 1 : 1; mk.t = R.time;
    const heavyK = (FORCE[type] || 0) >= 8 || type === 'boom';
    if (mk.n >= 2) { const MK = ['', '', 'DUBBEL!', 'TRIPLE!', 'QUADRUPLE!']; const lab = MK[mk.n] || 'SLACHTPARTIJ!'; R.score += mk.n * 250; popup(e.position, `${lab}  +W ${mk.n * 250}`, '#ff5a2a', true); punch(0.1 + 0.03 * Math.min(mk.n, 5)); if (mk.n >= 3) slowmo(0.45, 0.3, true); beep(520 + mk.n * 110, 0.12, 'square', 0.04); }
    else if (R.kills === 1 && !HEIST) { popup(e.position, 'EERSTE BLOED', '#ff5a2a', true); slowmo(0.4, 0.3); punch(0.1); }
    else if (heavyK && e.position.distanceTo(player.position) < 4.5) { slowmo(0.3, 0.35); punch(0.12); }
    if (f.type) { const FT = FOE_TYPES[f.type]; banner(FT.down[0], FT.down[1], 2.5); shake(0.6); FX.freeze = 0.15; slowmo(0.9, 0.2, true); punch(0.2); R.score += FT.score; }
    else if (f.boss) { skXp('vechten', 20, 'The boss is down.'); banner(LV.text.bossDown[0], LV.text.bossDown[1], 2.5); shake(0.6); FX.freeze = 0.15; slowmo(0.9, 0.2, true); punch(0.2); }
    floorLeft(e);
  }
  function floorLeft(e) { // one man fewer: backup, the last one, the floor clear
    const left = alive().length, pend = wavePending();
    if (pend && left <= (LV.waveAt ?? 2)) callBackup(true);
    if (left === 1 && !pend && !R.lastOneShown) { R.lastOneShown = true; popup(alive()[0].position, 'LAST ONE', '#e8a33d', true); }
    if (left === 0 && pend) popup(e.position, 'BACKUP INCOMING', '#ff7a1a', true);
    else if (left === 0 && !tasksLeft() && !R.cleared) { R.cleared = true; popup(e.position, 'FLOOR CLEAR', '#e8a33d', true); shake(0.7); FX.freeze = 0.12; slowmo(1.3, 0.18, true); punch(0.24); bars(1.8); FX.flash = 0.35; FX.flashC = '255,210,120'; setTimeout(results, 2100); }
    else if (left === 0 && tasksLeft()) popup(e.position, `${tasksLeft()} ${LV.taskName || 'TARGET'}${tasksLeft() > 1 ? 'S' : ''} LEFT`, '#e8a33d', true);
    hud();
  }
  function knockdown(e, dir, env = false) { // env: not Eddy's doing (a sweep, a guard's stray shot): no chase unless he was already hunting, or sees Eddy once up (gameplay audit G2)
    const f = e.userData.foe; if (!f.alive) return;
    if (f.boss) { stagger(e, dir); hitEnemy(e, 'door', dir, 1); return; }
    f.down = 3.0 * (1 + sk('vcDown')); f.vx = dir[0] * 4; f.vz = dir[1] * 4; f.wind = 0; f.laser.visible = f.glint.visible = false;
    if (!env) skDown(e);
    if (f.shield) dropShield(e, dir); // kick a tray bearer over and the tray goes flying
    if (f.weapon) { dropItem(f.weapon, e.position, dir[0] * 3, dir[1] * 3); setFoeWeapon(e, null); }
    e.rotation.y = Math.atan2(-dir[0], -dir[1]); f.envDown = env && f.state !== 'chase'; if (!f.envDown) f.state = 'chase'; sfx('hit'); bloodBurst(e.position, dir, 6, 2); bloody(e, 1); rag.start(e, 5.5, dir, { down: true }); // floored, limbs and all: AFMAKEN with ACTIE (or SLAAN) before he gets up
    say(e.userData.bubble, ['AU!', 'Mijn hoofd!', 'Ooompf!', 'Vuile...'][Math.floor(Math.random() * 4)], '#ff7a1a');
  }
  function stagger(e, dir) { const f = e.userData.foe; f.vx += dir[0] * 3; f.vz += dir[1] * 3; f.cd = Math.max(f.cd, 0.5); f.wind = 0; sfx('hit'); flinch(e, dir, 0); if (f.state !== 'chase') { f.state = 'chase'; f.react = 0.4; } }
  function flinch(e, dir, dmg) { const f = e.userData.foe; rag.jolt(e, 3 + 2 * (dmg || 1), dir); f.flinch = 0.24; f.vx += dir[0] * 2.4 * (dmg || 1) / f.mass; f.vz += dir[1] * 2.4 * (dmg || 1) / f.mass; f.wind = 0; f.cd = Math.max(f.cd, 0.35); }
  // hit marker: at the crosshair with the mouse, over the man who was hit on touch / controller
  const scr = new THREE.Vector3();
  function markHit(e, kill) { if (inputMode() === 'mouse' && mouseSeen) { feel.hit(kill, (mouseN.x + 1) / 2 * innerWidth, (1 - mouseN.y) / 2 * innerHeight); return; }
    scr.set(e.position.x, 1.3, e.position.z).project(camera); feel.hit(kill, (scr.x + 1) / 2 * innerWidth, (1 - scr.y) / 2 * innerHeight); }
  // Zeegaal-style dodge: a small, almost bored lean to the side; the bullet goes past (not while he's winding up or down)
  function tryDodge(e, b) {
    const f = e.userData.foe, FT = f.type && FOE_TYPES[f.type];
    const dg = f.dodge ?? (FT ? FT.dodge : LV.paravim && f.weapon === 'machete' ? 0.25 : 0); // Paravim scimitar runners duck too
    if (!dg || f.down > 0 || f.wind > 0 || f.dodgeT > 0 || Math.random() > dg) return false;
    b.hit.add(e); f.dodgeT = 0.7; f.leanT = 0.45; f.leanS = Math.random() < 0.5 ? -1 : 1;
    say(e.userData.bubble, FT ? pickLine(FT, 'dodgeSay') : ['Mis!', 'Haha, zand in je ogen?', 'Te traag!'][Math.floor(Math.random() * 3)], '#ffd36b');
    popup(e.position, 'ONTWEKEN', '#9fd3ff'); return true;
  }
  const pickLine = (FT, k) => { const a = k === 'dodgeSay' ? FT.dodgeSay || ['Te traag.'] : FT[k]; return a[Math.floor(Math.random() * a.length)]; };
  // wrist lock: twists the gun out of Eddy's hand and throws it behind him; bare-handed Eddy just gets hurt and shoved
  function wristLock(e, dir) {
    const f = e.userData.foe, FT = FOE_TYPES[f.type];
    if (gunOut()) {
      const h = P.held, a = Math.atan2(dir[0], dir[1]) + (Math.random() - 0.5) * 0.8;
      dropItem(h.id, player.position, Math.sin(a) * 9, Math.cos(a) * 9, h.ammo, false, h.own);
      P.guns[P.slot - 2] = null; P.slot = 1; P.rl = null; syncHeld();
      P.vx += dir[0] * 4; P.vz += dir[1] * 4; shake(0.35); sfx('throw'); sfx('hit');
      popup(player.position, 'ONTWAPEND!', '#e46a4c', true); say(e.userData.bubble, pickLine(FT, 'disarm'), '#ffd36b');
      f.cd = 1.4; return;
    }
    hurtPlayer(dir, 'fists'); P.vx += dir[0] * 6; P.vz += dir[1] * 6;
  }
  function bulletDmg(b, e) { // per-gun damage (arsenal.js DMG); a shotgun shell's pellets stop counting once it has done SHELL_CAP to this man
    const d = dmgOf(b.id), cap = b.shot && SHELL_CAP[b.id]; if (!cap) return d;
    const done = b.shot.dealt.get(e) || 0, n = Math.min(d, cap - done); b.shot.dealt.set(e, done + n); return n;
  }
  function hitEnemy(e, type, dir, dmg) {
    const f = e.userData.foe; if (!f.alive) return; if (f.type && FOE_TYPES[f.type].old) { oldMan(e, dir); return; }
    if (f.hpX > 1 && !isGun(type)) dmg = Math.round(dmg * f.hpX); // a bat, a door or a knife keeps its old share of a boss (R5)
    if (f.hp > dmg) { f.hp -= dmg; bloodBurst(e.position, dir, 12, 3); floorDecal(e.position.x + dir[0] * 0.4, e.position.z + dir[1] * 0.4, 0.5, Math.random() * 6); if (!(R.time - f.hurtAt < 2.5)) { f.hurtAt = R.time; popup(e.position, f.type ? FOE_TYPES[f.type].hurt[Math.floor(Math.random() * FOE_TYPES[f.type].hurt.length)] : 'IS DAT ALLES?!', '#ffd36b'); } /* one hurt line per foe every 2.5 s: an automatic on a boss stacked five (playtest U3) */ const was = f.state; f.state = 'chase'; f.react = was === 'chase' ? Math.max(f.react, 0.3) : Math.min(f.react, 0.2); flinch(e, dir, dmg);
      const P2 = f.type && FOE_TYPES[f.type].phase2; if (P2 && f.phase !== 2 && f.hp <= Math.round(P2.at * (f.hpX || 1))) bossPhase2(e, P2); // Ras al Gara draws the scimitar
      return; }
    killEnemy(e, type, dir);
  }
  function bossPhase2(e, P2) {
    const f = e.userData.foe, FT = FOE_TYPES[f.type]; f.phase = 2; f.dodge = P2.dodge; f.rage = 1e9;
    if (f.weapon) dropItem(f.weapon, e.position, rnd(-2, 2), rnd(-2, 2)); setFoeWeapon(e, P2.weapon);
    const line = FT.phase2Say[Math.floor(Math.random() * FT.phase2Say.length)];
    say(e.userData.bubble, line, '#ff3a2a'); banner(line, P2.sub || `${FT.name} draws his scimitar. Every Paravim is furious.`, 2.4); shake(0.9); FX.freeze = 0.2; sfx('alert');
    for (const o of enemies) { const of = o.userData.foe; if (!of.alive || o === e) continue; of.rage = 10; of.seen = true; of.argue = null; if (of.state !== 'chase') { of.state = 'search'; of.sx = player.position.x; of.sz = player.position.z; of.searchT = 0; of.path = null; } }
  }
  function skDown(e) { // Eddy floored someone: Vechten XP and its two late perks (js/vaardigheden.js)
    skXp('vechten', 3, 'Another one on the floor.');
    R.skKd = (R.skKd || 0) + 1;
    if (sk('vcHeal') && R.skKd % 5 === 0 && P.hp < P.maxhp && !P.dead) { P.hp++; popup(player.position, 'STRAATVECHTER +1', '#b9d46e'); hud(); }
    if (sk('vcScare')) for (const o of enemies) { const g = o.userData.foe; if (o === e || !g.alive || g.down > 0 || g.boss) continue; if (o.position.distanceTo(e.position) < 6) { g.cd = Math.max(g.cd || 0, 0.9); g.wind = 0; } }
  }
  function execute(e) {
    const dir = [e.position.x - player.position.x, e.position.z - player.position.z], l = Math.hypot(dir[0], dir[1]) || 1; dir[0] /= l; dir[1] /= l;
    P.exec = 0.35; player.rotation.y = Math.atan2(dir[0], dir[1]);
    const gun = gunOut() && P.held.ammo > 0;
    if (gun) { P.held.ammo--; sfx(sndOf(P.held.id)); const hg = player.userData.hold && player.userData.hold.gun; if (hg && fireFlash(hg, flashAt)) { flashing.add(hg); muzzle(flashAt, 4, true); holdRecoil(player, 0.8); } else muzzle(e.position); alertNoise(player.position, loudOf(P.held.id), true); } else { sfx('hit'); setTimeout(() => sfx('hit'), 120); }
    popup(e.position, 'EXECUTIE', '#ff3a4a'); bloodBurst(e.position, dir, 30, 3); shake(0.45); slowmo(0.45, 0.3); punch(0.16);
    killEnemy(e, 'exec', dir); if (gun && (SHOT_GUN(P.held.id) || ['revolver', 'golddeagle'].includes(P.held.id))) headPop(e, dir);
  }

  // ================================================================== THE PLAYER GETS HURT (3 lives, Neon Vice Easy)
  function hurtPlayer(dir, cause) {
    const pol = cause === 'politie'; if (P.dead || (P.invT > 0 && !pol) || R.results) return; // (the politie: no vest, no hearts, it is over)
    R.taken++; if (!pol) hitArc(dir, cause !== 'boom' && (P.helm > 0 || P.armor > 0));
    if (P.helm > 0 && cause !== 'boom' && !pol) { P.helm--; P.invT = 0.9; P.lastHurt = R.time; shake(0.4); FX.flash = 0.3; FX.flashC = '255,255,255'; sfx('vest'); popup(player.position, 'HELMET HIT!', '#c8e07a'); bloodBurst(player.position, dir, 4, 1); hud(); return; } // the ballistic helmet takes the first one
    if (P.armor > 0 && P.lawV && cause !== 'boom' && !pol) { P.lawV = 0; P.invT = 0.9; P.lastHurt = R.time; shake(0.4); FX.flash = 0.3; FX.flashC = '255,255,255'; sfx('vest'); popup(player.position, 'VESTWET: NO DAMAGE!', '#c8e07a'); bloodBurst(player.position, dir, 4, 1); hud(); return; }
    if (P.armor > 0 && cause !== 'boom' && !pol) { P.armor--; P.invT = 0.9; P.lastHurt = R.time; shake(0.45); FX.flash = 0.35; FX.flashC = '255,255,255'; sfx('vest'); popup(player.position, P.armourT === 'carrier' ? (P.armor > 0 ? 'PLATE HIT! ' + P.armor + ' LEFT' : 'LAST PLATE GONE!' + (state.spares ? ' H = NEW PLATE' : '')) : 'VEST HIT!', '#ffd36b'); bloodBurst(player.position, dir, 8, 2); hud(); return; }
    if (!pol) bloody(player, R.taken >= 2 ? 2 : 1);
    const boom2 = cause === 'boom' && P.hp > 2 && earlyRaid(); // a red barrel killed at full hearts: in the first three raids it costs two (playtest 2027-01-02 #4)
    if (boom2) { P.hp--; P.boomT = R.time; }
    if ((P.hp > 1 && cause !== 'boom' && !pol) || boom2) {
      P.hp--; P.invT = 1.1; P.lastHurt = R.time; shake(0.45); FX.flash = 0.45; FX.flashC = '230,0,13'; FX.hurtT = 0.7; sfx('hurt');
      popup(player.position, P.hp === 1 ? 'LAST HIT!' : 'HIT!', '#ff4a5a', true); bloodBurst(player.position, dir, 14, 3); floorDecal(player.position.x, player.position.z, 0.6, Math.random() * 6);
      P.vx += dir[0] * 5; P.vz += dir[1] * 5; hud(); return;
    }
    if (CROWD && CROWD.tour && state.tut && !pol) state.tut.died = (state.tut.died | 0) + 1;
    else if (soft2on() && !pol) { state.raidHelp = state.raidHelp || {}; state.raidHelp[helpKey()] = (state.raidHelp[helpKey()] | 0) + 1; }
    P.hp = 0; P.dead = true; P.deadT = 0; P.cause = cause; R.combo = 0; R.comboT = 0; if (ctx.onEvent) ctx.onEvent('dead', { cause }); // Freddy Sr. in the van has something to say (js/freddy.js)
    player.rotation.y = Math.atan2(-dir[0], -dir[1]); P.vx = dir[0] * (FORCE[cause] || 4); P.vz = dir[1] * (FORCE[cause] || 4);
    if (!pol) { bloodBurst(player.position, dir, 60, 5); floorDecal(player.position.x + dir[0] * 0.3, player.position.z + dir[1] * 0.3, 1.4, Math.random() * 6); sfx('splat'); }
    sfx('die'); FX.flash = 0.5; FX.flashC = '204,0,13'; shake(0.6); hud();
    const by = { politie: 'De Beller got through, and you were still inside when they came. Next time: hit the man with the phone first.', bat: LV.batBy || 'Beaten with a honkbalknuppel.', makarov: 'Shot with a Makarov.', shotgun: 'Blown away by a sawn-off.', pump: 'Blown away by a pump shotgun.', smg: 'Sprayed by an Uzi.', m16: 'Cut down by an M16.', revolver: 'Shot with a .357.', dual: 'Shot by dual 9mms.', goldak: 'Golden AK. Very shiny, very dead.', fists: `Punched out by a ${(LV && LV.factionName) || 'Lampas'}.`, boom: P.boomBy || 'Too close to a red barrel.', hazard: (LV && LV.hazard && LV.hazard.death) || 'Burnt.' , fles: 'Burnt by a bottle of frying fat.', machete: 'Cut down with a machete.', scimitar: "Ras al Gara's scimitar. Quick, at least." }[cause] || `Killed by the ${(LV && LV.factionName) || 'Lampas'}.`;
    setTimeout(() => { if (P.dead && M.active) showScreen(`<div class="big red">${pol ? 'GESNAPT' : 'R.I.P.'}</div><div class="hint" style="color:#ffb3bd">${by}</div>${DEF ? `<div class="hint">The ${DEF.faction || 'Lampas'} still want the warehouse. Hold it from wave 1 again, every Naknik back under his table, or let them have it.</div><div class="btn" data-act="retry">RETRY THE SIEGE · ${glyph('Backspace')}</div><div class="btn" data-act="giveup">GIVE UP THE WAREHOUSE · ${glyph('Esc')}</div>` : `${CROWD && CROWD.tour && !pol ? `<div class="hint"><b>Shooki:</b> ${softTip()}${SOFT_SAY[state.tut.died | 0] ? `<br>${SOFT_SAY[state.tut.died | 0]}` : ''}</div>` : soft2on() && !pol ? `<div class="hint"><b>Shooki:</b> ${softTip()}${helpSay()[state.raidHelp[helpKey()]] ? `<br>${helpSay()[state.raidHelp[helpKey()]]}` : ''}</div>` : `<div class="hint">${facTip(((tl) => tl[Math.floor(Math.random() * tl.length)])([...TIPS, ...(LV.text.tips || [])]), LV.factionName)}</div>`}${retryOk() ? `<div class="btn" data-act="retry">${REMIX && !REMIX.retake ? 'RETRY THE REMIX' : 'RETRY'} · ${glyph('Backspace')}</div>` : ''}${homeOk() ? `<div class="btn" data-act="home">${HEIST ? (HS.banked.length ? 'DRIVE HOME · lose the bag, keep the van' : 'DRIVE HOME · empty-handed') : 'DRIVE HOME'}${inputMode() === 'touch' ? '' : ' · ' + glyph('Escape')}</div>` : ''}`}`); }, 900); // a siege is retried too (B4); giving up keeps the old loss
  }

  // ================================================================== RESULTS (Neon Vice grade: score vs. 700 per enemy)
  // a remix plays a joint you already own: no first-capture lines ("Your first joint in ...", "... IS YOURS") (playtest 2026-12-12 R3)
  const areaName = () => String(LV.text.area || LV.name || '').split('·').pop().trim();
  const remixHint = () => (!REMIX ? LV.text.resultsHint : `${REMIX.retake ? 'Back where it belongs.' : REMIX.daily ? 'Daily done, and the joint is still yours.' : 'Still yours, and tonight it paid.'} Grab the spice crates (E), then drive home.`);
  const ownedBan = () => (!REMIX ? LV.text.ownedBanner : [`${areaName()} ${REMIX.retake ? 'IS YOURS AGAIN' : 'STAYS YOURS'}`, LV.text.ownedBanner[1]]);
  function results() {
    if (!M.active || HEIST || DEF || R.results) return; // a Nachtklus never takes the joint, a defence isn't a raid; once only (the bonuses add to R.score)
    R.results = true; setOwned(LV.id); state.lastRaid = { id: LV.id, remix: !!REMIX, grade: null }; if (ctx.heard) ctx.heard('raid', { joint: areaName() }); state.raids = (state.raids || 0) + 1;
    if (!REMIX) setLootTaken(LV.id, lootCrates.map((l, i) => (l.taken ? i : -1)).filter((i) => i >= 0));
    const N = R.foes || enemies.length, par = LV.par || 60 + 8 * N, accF = R.shots ? R.hitShots / R.shots : 1;
    const B = R.bonus = [ // the fixed bonuses (R7), shown on the results screen
      ['ACCURACY', R.shots ? Math.round(accF * 100) + '%' : 'NO SHOTS', BONUS.acc[2] * N * Math.max(0, Math.min(1, (accF - BONUS.acc[0]) / (BONUS.acc[1] - BONUS.acc[0])))],
      ['NO HITS TAKEN', R.taken ? R.taken + (R.taken === 1 ? ' hit' : ' hits') : 'clean', BONUS.clean * N * Math.max(0, 1 - R.taken / 3)],
      ['PAR TIME', `${Math.floor(par / 60)}:${String(par % 60).padStart(2, '0')}`, BONUS.par * N * Math.max(0, Math.min(1, 2 - R.time / par))],
      ['UNSEEN KILLS', String(R.unseen), BONUS.unseen * R.unseen]].map(([k, v, w]) => [k, v, Math.round(w / 10) * 10]);
    const base = R.score; for (const b of B) R.score += b[2];
    const ratio = R.score / (N * 700), gr = ratio > 3 ? 'S' : ratio > 2.2 ? 'A+' : ratio > 1.6 ? 'A' : ratio > 1.1 ? 'B' : ratio > 0.7 ? 'C' : 'D';
    const pay = Math.round(R.score / 100 * (REMIX ? REMIX.m.pay : 1) * (1 + 0.1 * pk('shark'))) * 10 * MX; R.pay = pay; R.grade = gr; // (2026-12-06) x M: the score's "+W" popups are now what it pays
    // personal bests per level (shown on the map); remixes count too
    state.best = state.best && typeof state.best === 'object' ? state.best : {};
    const prev = state.best[LV.id], isBest = !prev || R.score > prev.score;
    if (isBest) state.best[LV.id] = { score: R.score, grade: gr, time: Math.floor(R.time), runs: ((prev && prev.runs) || 0) + 1, stars: (prev && prev.stars) || {} }; else prev.runs = (prev.runs || 0) + 1;
    // level challenges: four stars per level, kept forever
    const ch = { S: gr === 'S', melee: R.shots === 0, par: R.time <= par, clean: R.taken === 0 };
    const bs = state.best[LV.id]; bs.stars = { ...(bs.stars || {}) }; const newStar = Object.keys(ch).some((k) => ch[k] && !bs.stars[k]); for (const k of Object.keys(ch)) if (ch[k]) bs.stars[k] = true;
    if (REMIX && REMIX.daily) { const d = state.daily && state.daily.date === REMIX.daily ? state.daily : { date: REMIX.daily, best: 0 }; d.best = Math.max(d.best, R.score); state.daily = d; }
    if (REMIX && REMIX.help && state.raidHelp) delete state.raidHelp[helpKey()]; // won back: the next loss starts afresh
    Object.assign(state.lastRaid, { grade: gr, score: R.score, pay, daily: !!(REMIX && REMIX.daily) }); // pay: the market-day summary shows raid income apart (gameplay audit G3)
    if (ctx.onEvent) ctx.onEvent('results', { grade: gr, kills: R.kills, shots: R.shots, taken: R.taken, time: R.time, par, unseen: R.unseen });
    const CH = [['S', 'S GRADE'], ['melee', 'NO GUNS FIRED'], ['par', `UNDER ${Math.floor(par / 60)}:${String(par % 60).padStart(2, '0')}`], ['clean', 'NO HITS TAKEN']];
    const chLine = CH.map(([k, t]) => `<span style="color:${ch[k] ? '#ffd36b' : bs.stars[k] ? '#9a8a60' : '#555'}">${ch[k] || bs.stars[k] ? '★' : '☆'} ${t}</span>`).join(' &nbsp; ') + (LV.hall ? '' : ` &nbsp; <span style="color:${R.tin ? '#e8a33d' : state.tins && state.tins[LV.id] ? '#9a8a60' : '#555'}">${state.tins && state.tins[LV.id] ? '◆' : '◇'} ${state.tins && state.tins[LV.id] ? 'KRUIDENBLIK' : 'HIDDEN TIN'}</span>`);
    const t = Math.floor(R.time), acc = R.shots ? Math.round(accF * 100) + '%' : '—'; // shots that hit someone (a shotgun shell counts once)
    showScreen(`<div class="logo2">${REMIX ? (REMIX.daily ? 'DAILY CHALLENGE DONE' : REMIX.retake ? `${LV.text.area.split('·').pop().trim()} IS YOURS AGAIN` : 'REMIX CLEARED') : LV.text.resultsTitle}</div><div class="cols"><div class="stats">KILLS<b>${R.kills}</b><br>EXECUTIONS<b>${R.execs}</b><br>HEADSHOTS<b>${R.heads}</b><br>BEST COMBO<b>${R.maxCombo}×</b><br>ACCURACY<b>${acc}</b><br>WINDOWS BROKEN<b>${R.glass}</b><br>HITS TAKEN<b>${R.taken}</b><br>TIME<b>${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}</b></div><div class="stats">KILLS &amp; COMBOS<b>W ${base.toLocaleString('nl-NL')}</b><br>${B.map(([k, v, w]) => `${k} <span style="color:#c9ae86">${v}</span><b style="color:${w ? '#b9d46e' : '#6a6a5a'}">+W ${w.toLocaleString('nl-NL')}</b>`).join('<br>')}<br>SCORE<b>W ${R.score.toLocaleString('nl-NL')}${isBest ? ' <span style="color:#f08a3c">NEW BEST</span>' : ''}</b><br>${REMIX ? `${REMIX.daily ? 'DAILY' : 'REMIX'}<b>${REMIX.m.name} · x${REMIX.m.pay}</b><br>` : ''}WILDERS EARNED<b style="color:#ffd36b">+W ${pay.toLocaleString('nl-NL')}</b></div></div><div class="grade">${gr}</div><div class="hint" style="font-size:16px;letter-spacing:1px">${chLine}${newStar ? ' &nbsp; <span style="color:#f08a3c">NEW STAR</span>' : ''}</div><div class="hint">${remixHint()}</div><div class="btn" data-act="continue">CONTINUE · ${glyph('E')}</div>`);
    sfx('cash'); addMoney(pay); commitKit(); hud(); // the pill now reads what the results paid, not the kill score from before the bonuses (pt14 s2 #8)
    if (ctx.save) setTimeout(() => { const a = M.active; M.active = false; ctx.save(); M.active = a; }, 0); // mission end: autosave the win
  }

  // ================================================================== PLAYER ACTIONS
  const mouseN = new THREE.Vector2(), rc = new THREE.Raycaster(), aimPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.1), aim = new THREE.Vector3();
  let mouseSeen = false;
  addEventListener('mousemove', (e) => { mouseN.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); mouseSeen = true; });
  // held fire (mouse button / F / RT): automatics keep firing while it's down (Neon Vice)
  const held = { mouse: false, key: false, nade: false };
  const fireHeld = () => (held.mouse || held.key) && M.active;
  addEventListener('mouseup', (e) => { if (e.button === 0) held.mouse = false; });
  addEventListener('keyup', (e) => { if (e.code === 'KeyF') held.key = false; if (e.code === 'KeyG' && held.nade) { held.nade = false; if (M.active && !ARR && !state.inDialogue && !state.inPC) throwNade(); } });
  addEventListener('blur', () => { held.mouse = held.key = false; });
  const moving = () => Math.hypot(player.position.x - P.last.x, player.position.z - P.last.z) > 0.01;
  function nearestDowned() { let best = null, bd = 1.15; for (const e of enemies) { const f = e.userData.foe; if (f.alive && f.down > 0 && !(f.type && FOE_TYPES[f.type].old)) { const d = e.position.distanceTo(player.position); if (d < bd) { bd = d; best = e; } } } return best; }
  function attack(hold) { // hold: the automatic's fire-held repeat, or a touch/pad pulse while F stays down; not a fresh press
    if (VISIT) return; // a visit to your own joint: nothing to hit
    if (!M.active || P.dead || P.exec > 0 || state.inDialogue || state.inPC || invOpen) return;
    if (goldOn()) { if (!hold) goldDrop(); return; } // his hands are full of gold
    const t = nearestDowned(); if (t && !(gunOut() && P.held.ammo <= 0) && !P.rl) { execute(t); return; }
    if (gunOut()) {
      if (P.fireT > 0 || P.rl) return;
      if (P.held.ammo <= 0) { gunAudio.dry(WD[P.held.id].snd); if (hold) { P.fireT = 0.3; reloadStart(); return; } if (!reloadStart()) throwHeld(); return; } // holding fire on an empty gun only clicks; the throw needs a fresh press (playtest B5)
      const W2 = WD[P.held.id]; P.held.ammo--; P.fireT = W2.cd; R.shots++;
      if (inputMode() !== 'mouse') player.rotation.y = P.aimA != null ? P.aimA : assist(player.rotation.y, 0.45); // pad / touch: fire where you point, with a nudge when you don't
      fireGun(player.position, player.rotation.y, P.held.id, true, moving());
      if (W2.burst3) { P.burstQ = Math.min(2, P.held.ammo); P.burstT = 0.065; } // M16: three rounds per pull
      if (W2.toss && P.held.ammo <= 0) { P.guns[P.slot - 2] = null; P.slot = 1; syncHeld(); hud(); return; }
      if (!player.userData.hold) player.userData.arms[0].rotation.x = -1.2; saveOwnAmmo(); if (P.held.ammo <= 0) reloadStart(); hud(); return;
    }
    if (state.armed) { ctx.swing(); alertNoise(player.position, 3); }
  }
  function throwHeld() {
    const h = P.held; if (!h) return false;
    const a = player.rotation.y, at = player.position.clone().add(new THREE.Vector3(Math.sin(a) * 0.4, 0, Math.cos(a) * 0.4));
    saveOwnAmmo(); dropItem(h.id, at, Math.sin(a) * 15, Math.cos(a) * 15, h.ammo, true, h.own); items[items.length - 1].g.position.y = 1.0;
    if (P.slot >= 2) P.guns[P.slot - 2] = null; else { P.melee = null; P.useBat = false; }
    const other = P.slot >= 2 ? P.guns[(P.slot === 2 ? 3 : 2) - 2] : null; P.slot = other ? (P.slot === 2 ? 3 : 2) : 1; syncHeld();
    sfx('throw'); P.fireT = 0.25; return true;
  }
  function grab() {
    if (P.dead || !M.active) return false;
    if (R.results) { hideScreen(); R.results = false; fleeStart(); banner(ownedBan()[0], R.flee ? `Politie on its way: Oofmobiel within ${Math.round(R.flee.t)} s for +W ${R.flee.bonus}. Crates first, if you dare.` : ownedBan()[1], 3.5); return true; }
    { const dn = nearestDowned(); if (dn && !P.rl) { execute(dn); return true; } } // ACTIE on a floored Lampas: the execution (SLAAN does it too)
    if (HEIST && heistGrab()) return true;
    { const e = HEIST ? null : takedownTarget(); if (e && !goldOn()) { knockOut(e); return true; } }
    if (goldOn()) return false; // no picking up a pistol with both hands full of gold
    for (const [i, l] of lootCrates.entries()) if (!l.taken && l.c.visible && Math.hypot(l.c.position.x - player.position.x, l.c.position.z - player.position.z) < CRATE_R) {
      l.taken = l.run = true; l.c.visible = l.glow.visible = false; state.loot = (state.loot || 0) + 1;
      if (ownsLevel(LV.id) && !REMIX) setLootTaken(LV.id, [...(state.lootTaken[LV.id] || []), i]);
      const got = crateAmmo(); popup(player.position, '+1 CRATE OF LAMPAS SPICE', '#ffd23a'); toast('+1 CRATE OF LAMPAS SPICE', 'Sell it on Kaasplaats (PC) for W 150. Check it with I.' + (got ? ' Inside: ' + got + '.' : ''), 1.8); sfx('pick'); hud(); return true;
    }
    let best = null, bd = 1.3;
    for (const it of items) { if (it.flying) continue; const k = Math.hypot(it.g.position.x - player.position.x, it.g.position.z - player.position.z); if (k < bd) { bd = k; best = it; } }
    if (!best) return P.held && !(ctx.interacting && ctx.interacting()) ? throwHeld() : false; // nothing to grab: throw what you hold (Neon Vice), unless an [E] prompt (the van, a task) is showing: E is for that
    // a gun of a calibre you carry: strip its rounds, unless it's a new gun and a slot is free (then take it)
    const fits = isGun(best.id) && !P.guns[slotOf(best.id)] && !P.guns.some((g) => g && g.id === best.id); // its own slot is free (one pistol, one main gun)
    if (!fits && stripAmmo(best)) return true;
    pickUp(best); return true;
  }
  function pickUp(it) {
    const tk = it.id === 'tknife' && P.guns.find((g) => g && g.id === 'tknife');
    if (tk) { root.remove(it.g, it.ring); items.splice(items.indexOf(it), 1); tk.ammo = Math.min(WD.tknife.mag, tk.ammo + Math.max(1, it.ammo)); sfx('pick'); popup(player.position, '+1 KNIFE', '#ffd36b'); hud(); return; }
    root.remove(it.g, it.ring); items.splice(items.indexOf(it), 1);
    if (it.spare && isGun(it.id) && WD[it.id].cal) { const c = WD[it.id].cal, n = Math.min(it.spare, capOf(c) - (state.pool[c] | 0)); if (n > 0) { state.pool[c] = (state.pool[c] | 0) + n; setTimeout(() => popup(player.position, `+${n} ${CAL[c].name}`, '#ffd36b'), 250); } }
    putInHand({ id: it.id, ammo: it.ammo, own: it.own }); sfx('pick'); popup(player.position, WD[it.id].name, '#ffd36b');
  }

  // ================================================================== INPUT (capture phase: runs before main.js)
  addEventListener('keydown', (e) => {
    if (ARR && ARR.ph === 'intro' && M.active && (e.code === 'Escape' || e.code === 'Backspace') && performance.now() - ARR.t0 > 450) { e.stopImmediatePropagation(); e.preventDefault(); skipIntro(); return; } // skips the whole intro, call box or not
    if (state.inDialogue || state.inPC || state.step === 'title' || (ctx.choiceOpen && ctx.choiceOpen())) return;
    const stop = () => { e.stopImmediatePropagation(); e.preventDefault(); };
    if (e.code === 'KeyI') { stop(); invOpen ? closeInv() : openInv(); return; }
    if (invOpen) { if (e.code === 'Escape') { stop(); closeInv(); } else if (!['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight'].includes(e.code)) stop(); return; }
    if (!M.active) { // street: slot 2 stays in the van
      if (['Digit2', 'Numpad2', 'Digit3', 'Numpad3'].includes(e.code) && state.kit.includes('maboota')) { stop(); selectSlot(2); }
      return;
    }
    if (ARR) { stop(); if (['KeyE', 'Space', 'Enter', 'Escape', 'Backspace'].includes(e.code) && performance.now() - ARR.t0 > 450) endArrive(); return; }
    if (e.code === 'Backspace') { stop(); if (retryOk()) resetFloor(); return; } // a siege restarts only from its death screen (canRestart hides OPNIEUW in one)
    if (P.dead) { stop(); if (e.code === 'Escape' && !e.repeat) { if (DEF) defendEnd(false); else deadHome(); } return; }
    if (e.code === 'KeyR') { stop(); if (!e.repeat) reloadInput(); return; }
    if (e.code === 'KeyG') { stop(); if (!e.repeat) { if (NADE_ORDER.some((k) => state.nades[k] > 0)) held.nade = true; else popup(player.position, 'NO GRENADES', '#e46a4c'); } return; }
    if (e.code === 'KeyQ') { stop(); if (!e.repeat) { const have = NADE_ORDER.filter((k) => state.nades[k] > 0); if (have.length) { state.nadeSel = have[(have.indexOf(nadeSel()) + 1) % have.length]; popup(player.position, NADES[state.nadeSel].name, '#e9d8b8'); hud(); } } return; }
    if (e.code === 'KeyH') { const tip = document.getElementById('shookitip'); if (tip && tip.offsetParent !== null && getComputedStyle(tip).display !== 'none') return; stop(); if (!e.repeat) startPlate(); return; } // a Shooki tip on screen takes H first
    if (e.code === 'KeyV') { stop(); if (!e.repeat) { if (nvKit()) { nightVision(!nvOn); popup(player.position, nvOn ? 'NIGHT VISION ON' : 'NIGHT VISION OFF', '#6eff7a'); } else if (state.gear.nvg) setNV(!NV.on); else popup(player.position, 'NO NIGHT-VISION GOGGLES', '#e46a4c'); } return; }
    if ((e.code === 'KeyZ' || e.code === 'KeyX') && CREWP.on) { stop(); if (!e.repeat) CREWP.call(e.code === 'KeyZ' ? 0 : 1); return; }
    if (e.code === 'KeyB' && PK.on && !PK.paid) { stop(); payParking('app'); return; }
    if (e.code === 'Digit1' || e.code === 'Numpad1') { stop(); selectSlot(1); }
    else if (e.code === 'Digit2' || e.code === 'Numpad2') { stop(); selectSlot(2); }
    else if (e.code === 'Digit3' || e.code === 'Numpad3') { stop(); selectSlot(3); }
    else if (e.code === 'Tab') { stop(); cycleSlot(e.shiftKey ? -1 : 1); }
    else if (e.code === 'KeyF') { stop(); const was = held.key; held.key = true; if (!e.repeat) attack(was); } // was: an again() pulse from touch/pad while F stays held, not a fresh press (playtest B5)
    else if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') { if (grab()) stop(); }
  }, true);
  addEventListener('pointerdown', (e) => {
    if (invOpen) { if (e.target === invEl || (e.target.closest && e.target.closest('[data-close]'))) closeInv(); e.stopImmediatePropagation(); return; }
    if (ARR && M.active && e.pointerType === 'touch' && !state.inDialogue && !state.inPC && performance.now() - ARR.t0 > 450 && !(e.target.closest && e.target.closest('button, .tb, .tp, #shookitip, #guide'))) { endArrive(); return; } // TIK · OVERSLAAN: a tap anywhere, the thumb zones too
    if (!M.active || state.inDialogue || state.inPC || e.target !== ctx.canvas) return;
    e.stopImmediatePropagation();
    if (e.pointerType === 'touch') { if (ARR && performance.now() - ARR.t0 > 450) endArrive(); return; }
    if (ARR) { if (performance.now() - ARR.t0 > 450) endArrive(); return; }
    if (R.results) { grab(); return; }
    if (e.button === 2) { grab(); return; } held.mouse = true; gunAudio.warm(); attack();
  }, true);
  let wheelT = 0; // mouse wheel cycles weapons on missions (zoom stays on the street)
  addEventListener('wheel', (e) => { if (!M.active || invOpen || state.inPC || P.dead) return; e.stopImmediatePropagation(); const t = performance.now(); if (t - wheelT < 140) return; wheelT = t; cycleSlot(Math.sign(e.deltaY) || 1); }, { capture: true, passive: true });
  const shift = { on: false };
  addEventListener('keydown', (e) => { if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') shift.on = true; });
  addEventListener('keyup', (e) => { if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') shift.on = false; });
  addEventListener('blur', () => { shift.on = false; });
  ctx.canvas.addEventListener('contextmenu', (e) => { if (M.active) e.preventDefault(); });

  // ================================================================== UPDATE
  function aimAtMouse(dt) {
    if (inputMode() !== 'mouse') { // controller / touch: right stick aims; idle right stick aims along movement
      const mvx = player.position.x - P.last.x, mvz = player.position.z - P.last.z;
      let a = virt.aim !== null ? virt.aim : Math.hypot(mvx, mvz) > 0.004 ? Math.atan2(mvx, mvz) : null;
      assist.e = null; if (a !== null && virt.aim !== null && gunOut()) a = assist(a, 0.3); // soft lock: the stick snaps onto a Lampas close to where it points
      P.aimA = virt.aim !== null ? a : null;
      if (a !== null) player.rotation.y += angDiff(player.rotation.y, a) * Math.min(1, (dt || 0.016) * (virt.aim !== null ? 30 : 12));
      aim.set(player.position.x + Math.sin(player.rotation.y) * 4, 1.1, player.position.z + Math.cos(player.rotation.y) * 4);
      return;
    }
    if (!mouseSeen) return;
    rc.setFromCamera(mouseN, camera);
    if (rc.ray.intersectPlane(aimPlane, aim)) player.rotation.y = Math.atan2(aim.x - player.position.x, aim.z - player.position.z);
  }
  // aim assist (touch / controller only): the closest-to-the-stick Lampas inside the cone and in sight, standing (not downed)
  const onScr = {};
  function assist(a, cone, range = 12) {
    if (SPX.fogged) { assist.e = null; return a; } // in a vape cloud nothing locks on
    let best = null, bd = cone, be = null; const pp = player.position;
    for (const e of enemies) { const f = e.userData.foe; if (!f.alive || f.down > 0 || !e.visible) continue;
      const dx = e.position.x - pp.x, dz = e.position.z - pp.z, d = Math.hypot(dx, dz); if (d > range || d < 0.3) continue;
      const ea = Math.atan2(dx, dz), da = Math.abs(angDiff(a, ea)) * (0.75 + d / range * 0.5); // nearer men win a tie
      if (da >= bd) continue; toScreen(e.position.x, 1.1, e.position.z, onScr); if (onScr.behind || onScr.x < 0 || onScr.x > innerWidth || onScr.y < 0 || onScr.y > innerHeight) continue; // only men you can see (R4)
      if (los(pp, e.position)) { bd = da; best = ea; be = e; } }
    assist.e = be; return best === null ? a : best;
  }
  function holdPose(dt) { const h = player.userData.hold; if (h) { h.aim = P.rl ? 0.35 : 1; return; } if (gunOut()) { const a = player.userData.arms[0]; a.rotation.x += (-1.45 - a.rotation.x) * Math.min(1, dt * 12); a.rotation.z = 0; if (WD[P.held.id].pel > 1) player.userData.arms[1].rotation.x = -1.2; } }
  function street() { /* guns are mission-only; nothing to do on the street */ }
  function updateParts(dt) {
    updateCasings(dt);
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.life -= dt;
      if (p.m.position.y > 0.03) { p.vy -= 14 * dt; p.m.position.x += p.vx * dt; p.m.position.y += p.vy * dt; p.m.position.z += p.vz * dt; p.m.rotation.x += dt * 8; p.m.rotation.y += dt * 6;
        if (p.m.position.y <= 0.03) { p.m.position.y = 0.03; p.vx *= 0.3; p.vz *= 0.3;
          if (p.kind === 'blood') { floorDecal(p.m.position.x, p.m.position.z, 0.12 + Math.random() * 0.18, Math.random() * 6); p.life = 0; }
          else if (p.kind === 'shard') p.life = Math.min(p.life, 8); } }
      if (p.kind === 'fire') p.m.scale.multiplyScalar(Math.exp(-dt * 2));
      if (p.life <= 0) { root.remove(p.m); parts.splice(i, 1); }
    }
    for (const g of gibs) { if (g.m.position.y > 0.05 || g.vy > 0) { g.vy -= 14 * dt; g.m.position.x += g.vx * dt; g.m.position.y += g.vy * dt; g.m.position.z += g.vz * dt; g.m.rotation.x += g.wx * dt; g.m.rotation.y += g.wy * dt;
        if (isBlock(cellAt(g.m.position.x, g.m.position.z)) && cellAt(g.m.position.x, g.m.position.z) !== 'T') { g.m.position.x -= g.vx * dt * 1.5; g.m.position.z -= g.vz * dt * 1.5; g.vx *= -0.3; g.vz *= -0.3; }
        if (g.m.position.y <= 0.05) { g.m.position.y = 0.05; if (g.vy < -2) { g.vy *= -0.3; floorDecal(g.m.position.x, g.m.position.z, 0.25, Math.random() * 6); } else g.vy = 0; g.vx *= 0.6; g.vz *= 0.6; g.wx *= 0.5; g.wy *= 0.5; } } }
    for (const pl of pools) if (pl.s < pl.max) { pl.s = Math.min(pl.max, pl.s + dt * 0.28); pl.m.scale.set(pl.s, pl.s, 1); pl.m.position.x = pl.e.position.x; pl.m.position.z = pl.e.position.z; syncDecal(pl.m); }
  }
  function drawReload() {
    const r = P.rl; if (!r || !M.active || R.results) { reloadEl.style.display = 'none'; return; } // not over the results table (playtest 2026-12-11 R8)
    const v = player.position.clone().setY(2.35).project(camera);
    reloadEl.style.display = 'block'; reloadEl.style.left = ((v.x + 1) / 2 * innerWidth) + 'px'; reloadEl.style.top = ((1 - v.y) / 2 * innerHeight) + 'px';
    reloadEl.className = r.jam ? 'jam' : '';
    const [g, f, m, t] = reloadEl.children, k = Math.min(1, r.t / r.dur);
    g.style.display = r.tried ? 'none' : 'block'; g.style.left = (r.ar0 / r.dur * 100) + '%'; g.style.width = Math.max(3, (r.ar1 - r.ar0) / r.dur * 100) + '%';
    f.style.width = (k * 100) + '%'; m.style.left = (k * 100) + '%'; t.textContent = r.jam ? 'VASTGELOPEN' : 'HERLADEN · ' + glyph('R');
  }
  // the crosshair: as wide as the cone your next shot can land in, red when it would reach a Lampas
  const rq = new THREE.Vector3(), rs = new THREE.Vector3();
  function aimTick() {
    const on = M.active && !P.dead && !ARR && !R.results && !invOpen && gunOut() && inputMode() === 'mouse' && mouseSeen && !state.inDialogue && !state.inPC;
    if (!on) { feel.update({ on: false, el: ctx.canvas }); return; }
    const id = P.held.id, pp = player.position, d = Math.max(1, Math.hypot(aim.x - pp.x, aim.z - pp.z));
    const spr = WD[id].toss ? 0.02 : sprNow(id, moving()), a = player.rotation.y, rad = d * Math.tan(Math.min(0.6, spr)) + (WD[id].pel > 1 ? 0.15 : 0);
    rq.copy(aim).project(camera); rs.set(aim.x + Math.cos(a) * rad, aim.y, aim.z - Math.sin(a) * rad).project(camera);
    const px = Math.max(4, Math.hypot((rs.x - rq.x) / 2 * innerWidth, (rs.y - rq.y) / 2 * innerHeight));
    let hot = false; const sa = Math.sin(a), ca = Math.cos(a), reach = WD[id].toss ? 9 : 16;
    for (const e of enemies) { const f = e.userData.foe; if (!f.alive || !e.visible) continue;
      const dx = e.position.x - pp.x, dz = e.position.z - pp.z, along = dx * sa + dz * ca; if (along < 0.3 || along > reach) continue;
      if (Math.abs(dx * ca - dz * sa) < 0.42 + along * Math.tan(Math.min(0.3, spr)) && los(pp, e.position)) { hot = true; break; } }
    feel.update({ on, el: ctx.canvas, x: (mouseN.x + 1) / 2 * innerWidth, y: (1 - mouseN.y) / 2 * innerHeight, spread: px, hot, dry: P.held.ammo <= 0 || !!P.rl });
  }
  function hitstop(dt) { if (FX.slowCd > 0) FX.slowCd -= dt; if (FX.freeze > 0) { FX.freeze -= dt; return 0; } if (FX.slow > 0) { FX.slow -= dt; const k = FX.slow > 0.15 ? FX.slowK : 1 - (1 - FX.slowK) * FX.slow / 0.15; if (FX.slow <= 0) FX.slowK = 1; return dt * k; } return dt; } // slow motion runs on wall time and eases out
  // ================================================================== ADAPTIVE MUSIC + its screen (js/combatmusic.js)
  // Every frame: how many are hunting Eddy, is a boss on him, is he on his last heart. The score fades its layers to match,
  // the threat pips at the top show the same thing, a boss gets a health bar, and the screen edge throbs on the beat.
  // once a boss has seen Eddy the boss fight is on until one of them drops
  let threatK = -1, bossKey = '';
  function scoreTick(dt) {
    const S = ctx.score; if (!S) return;
    let chase = 0, search = 0, boss = 0, bossE = null;
    for (const e of enemies) { const f = e.userData.foe; if (!f.alive || f.pend || f.res) continue;
      if (f.state === 'chase') chase++; else if (f.state === 'search') search++;
      if ((f.boss || f.type) && f.seen && !(f.type && FOE_TYPES[f.type].harmless)) { const b = f.phase === 2 ? 2 : 1; if (b >= boss) { boss = b; bossE = e; } } }
    const loudHeist = HEIST && HS.loud;
    const s = ARR ? { heist: !!HEIST, chase: 0, search: 0, lowhp: 0, boss: 0, dead: false, done: false }
      : { heist: !!HEIST && !loudHeist, chase, search, lowhp: !P.dead && P.hp <= 1 && P.maxhp > 1 ? 1 : 0, boss, dead: P.dead, done: !!(R.cleared || R.results) };
    S.update(dt, s, ctx.musicOn ? ctx.musicOn() : true);
    // threat pips: 0 kalm, 1 onraad, 2 gevecht, 3 baas
    const k = s.done || P.dead ? 0 : boss ? 3 : S.mode === 'combat' && (alive().length || wavePending()) ? 2 : search ? 1 : 0; // the music's 5 s tail is no fight once nobody is left: GEVECHT kept the HUD folded over the target hint (playtest 2026-12-12 R1)
    if (k !== threatK) { threatK = k; const lab = ['KALM', 'ONRAAD', 'GEVECHT', 'BAAS'][k]; // KALM, not RUSTIG: the remix RUSTIGE AVOND sits right beside it and read as the pill (playtest 2026-12-14 s2 #7)
      threatEl.innerHTML = lab + [1, 2, 3].map((i) => `<span class="pip${i <= k ? ' on' + Math.min(3, k) : ''}"></span>`).join(''); }
    threatEl.style.display = M.active && !ARR && !DEF ? 'block' : 'none'; // a siege: SPICE WAR · WAVE sits where the pill is (playtest 2026-12-10 U1); a touch heist hides it in CSS (body.in-heist)
    // boss bar
    const bf = bossE && bossE.userData.foe, key = bf ? `${bf.id}:${bf.hp}:${bf.phase}` : '';
    if (key !== bossKey) { bossKey = key;
      if (bf) { const FT = bf.type && FOE_TYPES[bf.type], name = FT ? FT.name : bossName().toUpperCase(), max = Math.max(bf.hp0 || bf.hp, bf.hp);
        bossEl.className = bf.phase === 2 ? 'p2' : ''; const seg = Math.min(max, 20); bossEl.innerHTML = `<div class="n">${name}</div><div class="bar">${Array.from({ length: seg }, (_, i) => `<i class="${i < Math.ceil(bf.hp / max * seg) ? '' : 'x'}"></i>`).join('')}</div>`; } // hp x5 since R5: at most 20 blocks
      bossEl.style.display = bf ? 'block' : 'none'; }
    // the beat on the screen edge: saffron in a fight, deep red-violet against a boss
    const pk = S.on && !P.dead && !s.done ? S.pulse * (boss ? 0.32 : S.mode === 'combat' ? 0.2 : 0) : 0;
    if (pk > 0.01) { pulseEl.style.display = 'block'; pulseEl.style.background = boss ? `radial-gradient(ellipse at center, rgba(120,0,60,0) 55%, rgba(${boss === 2 ? '255,20,50' : '200,30,110'},${pk.toFixed(3)}) 100%)` : `radial-gradient(ellipse at center, rgba(255,140,20,0) 60%, rgba(255,140,20,${pk.toFixed(3)}) 100%)`; pulseEl.style.opacity = 1; }
    else if (pulseEl.style.display !== 'none') pulseEl.style.display = 'none';
  }
  // ================================================================== STEPS (js/raidsteps.js): what to do now, in order
  // The objective box lists the raid's steps live (get in, clear the floor, the boss, targets, crates, back to the van) with
  // the current one lit. A step change gets a short phase card when nothing else is on screen. After the results the
  // politie is on its way: reach the Oofmobiel before the clock runs out for a clean-getaway bonus (FLEE_T).
  const FLEE_T = 45;
  const STEP_CARD = { clear: () => ['BINNEN', `${R.foes} ${LV.factionName || 'Lampas'} in the building. Leave nobody standing.`], tasks: () => [`${(LV.taskName || 'TARGET')}S`, LV.text.taskHint || 'Find them and press E.'], out: () => ['WEGWEZEN', R.flee ? `The politie is on its way. Oofmobiel within ${Math.ceil(R.flee.t)} s: +W ${R.flee.bonus}.` : 'Back to the Oofmobiel.'] };
  const raidSteps = createRaidSteps({ $, beep, onStep: (s) => { if (bannerT > 0 || P.dead || R.results || ARR || HEIST || DEF) return; const c = STEP_CARD[s.k]; if (c) { const [a, b] = c(); banner(a, b, 2); } } });
  const bossName = () => (INTROS[LV.id] && INTROS[LV.id].boss) || (LV.bossName ? LV.bossName : LV.text.bossDown ? LV.text.bossDown[0].replace(/\s+IS DOWN$/i, '') : 'De baas');
  function stepList() {
    const fac = LV.factionName || 'Lampas', area = String(LV.text.area || '').split('·').pop().trim();
    if (DEF) { const n = DS.waves.length || 3, w = Math.max(0, DS.wave);
      return { head: 'SPICE WAR · DE LOODS', S: [{ k: 'w', t: 'Hold the warehouse', n: `wave ${Math.min(n, w + 1)}/${n}`, st: DS.over ? 'done' : 'now', sub: DS.nextT > 0 ? `Next wave in ${Math.ceil(DS.nextT)} s` : 'Keep them off the Naknikim under the tables' },
        { k: 'n', t: 'Naknikim safe', n: DS.lost ? `${DS.lost} taken` : 'all', st: DS.lost ? 'next' : 'opt', hot: !!DS.lost }] }; }
    if (HEIST) { const bag = HS.bag.filter((x) => x !== '-').length, bank = HS.banked.length, cap = bagCap(), heavy = HS.bag.filter((x) => x !== '-' && !String(x).startsWith('doc:'));
      // to the van once the bag is full, holds what the job is for (grill, book, seeds, smokkel) or nothing is left to grab; it read "now" at bag 3/4 (pt14 s2 #8)
      const left = lootCrates.filter((l) => !l.taken && l.c.visible && !clamped()).length + (HS.docs || []).filter((d) => !d.taken).length + (HS.seeds || []).filter((x) => !x.taken).length + (HS.special && !HS.special.taken ? 1 : 0) + (HS.box ? HS.box.left | 0 : 0);
      const go = bag > 0 && (heavy.length >= cap || heavy.some((x) => x !== 'crate') || !left);
      return { head: HEIST.kind === 'kraak' ? 'DE GROTE KRAAK' : `NACHTKLUS · ${HEIST.title || area}`, note: HS.loud ? (CREWP.on && CREWP.pol > 0 ? `POLITIE ${Math.ceil(CREWP.pol)} S` : 'ALARM') : '', S: [
        { k: 'grab', t: bank && !bag ? 'Go back for more (E grabs)' : clamped() ? (HS.special && !HS.special.taken ? 'Great-great-grandfather still comes off (E)' : 'Out! The rest is clamped') : HS.loud ? 'Grab what you can (E)' : 'Grab the loot, stay unseen (E)', n: bag ? (HEIST.gold ? 'in your hands' : `bag ${heavy.length}/${cap}`) : '', st: go ? 'done' : bank && !bag ? 'opt' : 'now', sub: HS.loud ? 'They know you are here' : 'Walk, stay out of the light and the cones', hot: HS.loud },
        { k: 'van', t: 'Carry it to the Oofmobiel', n: bank ? `${bank} in the van` : '', st: go ? 'now' : bank ? 'done' : 'next' },
        ...(CREWP.on && HS.loud && CREWP.inside().length ? [{ k: 'crew', t: `Fetch ${CREWP.inside().map((m) => m.name).join(' and ')}`, st: 'now', sub: 'At the post: press E and he runs for the van' }] : []),
        { k: 'home', t: 'Drive home with the haul', st: bank && !bag ? 'now' : 'next' }] }; }
    const S = [], total = R.foes || 1, left = alive().length + pendingN(), down = Math.max(0, total - left);
    const head = REMIX ? (REMIX.daily ? `DAILY · ${REMIX.m.name}` : REMIX.retake ? `TAKE IT BACK · ${area}` : `REMIX · ${REMIX.m.name}`) : R.revisit ? `${area} · YOURS` : `RAID · ${area}`;
    const note = CROWD && !R.revisit && !REMIX ? (CROWD.k < 0.8 || THIN ? 'dun bezet: part of the crew is out' : CROWD.k > 0.95 ? 'volle bak: the whole crew is in' : '') : ''; // not rustig/druk: the threat pill said RUSTIG (now KALM), right beside it (playtest 2026-12-10 U7); a remix's name is already the crowd word: "RUSTIGE AVOND · volle bak" (playtest 2026-12-11 R9)
    const crates = lootCrates.filter((l) => l.c.visible || (l.taken && (!REMIX || l.run))), taken = crates.filter((l) => l.taken).length; // a remix counts tonight's crates only: the ones it left out are "taken" (playtest 2026-12-12 R10)
    const fl = R.flee, out = { k: 'out', t: 'Back to the Oofmobiel (E)', st: R.cleared && !R.results ? 'now' : 'next', n: fl && fl.t > 0 ? `${Math.floor(fl.t / 60)}:${String(Math.ceil(fl.t) % 60).padStart(2, '0')}` : '', sub: fl ? (fl.t > 0 ? `Politie on its way: be gone in time for +W ${fl.bonus}` : 'The politie is here. Just drive.') : '', hot: !!(fl && fl.t > 0 && fl.t < 12) };
    if (R.revisit) {
      if (crates.length) S.push({ k: 'crates', t: 'Grab the spice crates (E)', n: `${taken}/${crates.length}`, st: taken < crates.length ? 'opt' : 'done' });
      S.push({ ...out, st: 'now' }); return { head, S };
    }
    if (!R.inside && (R.kills || enemies.some((e) => e.userData.foe.seen) || (LV.rooms && roomOf(player.position.x, player.position.z)))) R.inside = true;
    const bossE = enemies.find((e) => { const f = e.userData.foe; return (f.boss || (f.type && !FOE_TYPES[f.type].harmless)) && (f.alive || f.wasIn); });
    const bf = bossE && bossE.userData.foe; if (bf && bf.alive) bf.wasIn = true;
    const tl = tasks.filter((t) => !t.optional), tDone = tl.filter((t) => t.done).length;
    const fighting = left > 0;
    let now = !R.inside ? 'in' : bf && bf.alive && bf.seen ? 'boss' : fighting ? 'clear' : tDone < tl.length ? 'tasks' : R.cleared ? 'out' : 'clear';
    S.push({ k: 'in', t: 'Get inside', st: R.inside ? 'done' : 'now', sub: R.inside ? '' : LV.side ? `Front door, or the ${LV.side.name.toLowerCase()} for a quiet way in` : 'In through the front door' });
    let sub = '', hot = false;
    if (WV.fired && !WV.arrived) { sub = WV.t < 0 ? `Backup car in ${Math.ceil(-WV.t) + 2} s` : 'Their backup is pulling up!'; hot = true; }
    else if (pendingN() && !WV.fired) sub = 'Make noise and their backup drives over';
    else if (fighting && left <= (LV.waveAt ?? 3)) sub = (left === 1 ? 'Last one: ' : `Last ${left}: `) + (LV.minimap ? 'blinking on the minimap' : 'follow the yellow arrow'); // most levels have no minimap; dirTick points to them (gameplay audit U1)
    S.push({ k: 'clear', t: `Take down the ${fac}`, n: `${down}/${total}`, st: now === 'clear' ? 'now' : R.inside && !fighting ? 'done' : 'next', sub, hot });
    if (bf) S.push({ k: 'boss', t: bossName(), n: bf.alive && bf.seen ? `${bf.hp} hp` : '', st: !bf.alive ? 'done' : now === 'boss' ? 'now' : 'next', sub: bf.alive && !bf.seen ? 'Somewhere inside' : '' });
    if (tl.length) S.push({ k: 'tasks', t: `${(LV.taskName || 'Target').toLowerCase().replace(/^\w/, (c) => c.toUpperCase())}s`, n: `${tDone}/${tl.length}`, st: tDone >= tl.length ? 'done' : now === 'tasks' ? 'now' : 'next', sub: tDone < tl.length ? (LV.text.taskHint || 'Find them and press E') : '' });
    if (crates.length && (R.cleared || taken)) S.push({ k: 'crates', t: 'Grab the spice crates (E)', n: `${taken}/${crates.length}`, st: taken < crates.length ? 'opt' : 'done', sub: taken < crates.length ? (LV.minimap ? 'Yellow on the minimap · ' : '') + 'W 150 each on Kaasplaats' : '' });
    if (PK.on && !PK.paid && !PK.scanned && !PK.clamped) { const s = Math.max(0, Math.ceil(PK.scanAt - PK.t)); S.push({ k: 'park', t: 'Pay the parking', n: `W ${LV.parking.cost}`, st: 'opt', sub: `Meter by the shop window (E) or the app (${glyph('B')}) · scan car in ${s} s`, hot: s < 12 }); }
    S.push(out);
    return { head, note, S };
  }
  let stepT = 0;
  function stepsTick(dt) {
    const fl = R.flee; polTick(dt);
    if (R.pol > 0 && R.pol < 12 && !P.dead && M.active) sirenEl.style.display = 'block';
    else if (fl && fl.t > 0 && !P.dead && M.active) {
      const t0 = fl.t; fl.t -= dt;
      if (fl.t < 12 && Math.floor(t0 * 2) !== Math.floor(fl.t * 2)) beep(Math.floor(fl.t * 2) % 2 ? 760 : 560, 0.22, 'triangle', 0.025); // the siren comes closer
      sirenEl.style.display = fl.t < 12 ? 'block' : 'none';
      if (fl.t <= 0) { sirenEl.style.display = 'none'; banner('POLITIE!', 'Too slow for a clean getaway. They note the van down: no bonus this time.', 2.6); shake(0.2); }
    } else if (sirenEl.style.display !== 'none') sirenEl.style.display = 'none';
    if ((stepT -= dt) > 0) return; stepT = 0.2;
    if (!M.active || ARR || VISIT) return;
    const L2 = stepList(); raidSteps.render(L2.head, L2.S.map((s) => ({ ...s, t: touchWords(s.t), sub: touchWords(s.sub) })), R.pol > 0 && !R.cleared ? `POLITIE ${Math.ceil(R.pol)} S` : L2.note);
  }
  // De Beller got through (js/specialists.js 'bel'): the politie is on its way. Clear the floor in time and they find an empty street; too late and Eddy is GESNAPT
  function polStart(e) {
    if (R.pol > 0 || R.cleared || R.results || HEIST || DEF || VISIT) return; const n = R.pol = LV.politie || POLITIE;
    popup(e.position, 'GEBELD!', '#6ac8ff', true); banner('DE POLITIE KOMT', `He got through. They are here in ${n} seconds: clear the place before that.`, 3.2); for (let i = 0; i < 4; i++) setTimeout(() => beep(i % 2 ? 560 : 760, 0.24, 'triangle', 0.04), i * 250);
  }
  function polTick(dt) {
    if (!(R.pol > 0) || P.dead || ARR || !M.active) return;
    if (R.cleared) { R.pol = 0; setTimeout(() => popup(player.position, 'NET OP TIJD!', '#6ed36e', true), 500); return; }
    const p0 = R.pol; R.pol -= dt; if (Math.ceil(p0) !== Math.ceil(R.pol)) hud(); if (R.pol < 12 && Math.floor(p0 * 2) !== Math.floor(R.pol * 2)) beep(Math.floor(R.pol * 2) % 2 ? 760 : 560, 0.22, 'triangle', 0.03);
    if (R.pol <= 0) { R.pol = 0; hurtPlayer([0, 1], 'politie'); }
  }
  function fleeStart() { // the results are closed: the getaway clock starts (not on a revisit, a Nachtklus or a defence)
    if (HEIST || DEF || R.revisit || R.flee) return;
    const cr = lootCrates.filter((l) => l.c.visible && !l.taken).length; R.flee = { t: FLEE_T + 5 * cr, bonus: Math.min(400 * MX, Math.max(150 * MX, Math.round((R.pay || 0) * 0.12 / 10) * 10)) };
  }
  function fleePay() {
    const fl = R.flee; if (!fl || fl.done) return; fl.done = true; sirenEl.style.display = 'none';
    if (fl.t > 0) { addMoney(fl.bonus); R.score += fl.bonus; R.pay = (R.pay || 0) + fl.bonus; hud(); setTimeout(() => toast('SCHONE AFTOCHT', `Gone before the politie turned the corner. +W ${fl.bonus.toLocaleString('nl-NL')}`, 2.6), 700); }
  }
  const sirenEl = mk('nvSiren');
  const barsEl = mk('nvBars'); barsEl.innerHTML = '<i></i><i></i>'; let barsT = 0;
  function bars(t) { barsT = Math.max(barsT, t); barsEl.classList.add('on'); clearTimeout(bars.h); bars.h = setTimeout(() => { barsEl.classList.remove('on'); barsT = 0; }, t * 1000); }
  css.textContent += `#nvBars{position:fixed;inset:0;pointer-events:none;z-index:5}#nvBars i{position:absolute;left:0;right:0;height:9vh;background:#000;transition:transform .35s ease}#nvBars i:first-child{top:0;transform:translateY(-100%)}#nvBars i:last-child{bottom:0;transform:translateY(100%)}#nvBars.on i{transform:none}`;
  css.textContent += `body.visiting #nvHud,body.visiting #nvThreat,body.visiting #nvBoss,body.visiting #nvPulse,body.visiting #nvScore .c{display:none!important}`; // a visit to your own joint: no hearts, no guns, no threat meter
  css.textContent += `body.inraid #money,body.inraid #income,body.inraid #help,body.inraid #kit,body.inraid #area,body.inraid #dstrip{display:none!important}
    body.inraid #objective{z-index:5} /* above the night-vision and sandstorm layers (z 4), or the heist goal is a ghost with NACHTZICHT on (playtest 2026-12-11 R3) */
    #nvSiren{position:fixed;inset:0;pointer-events:none;z-index:4;display:none;animation:nvSiren .5s steps(1) infinite}
    @keyframes nvSiren{0%{box-shadow:inset 0 0 90px 10px rgba(40,90,255,.55)}50%{box-shadow:inset 0 0 90px 10px rgba(255,40,40,.5)}}`;
  function update(dt) {
    if (levelMerge) levelMerge.tick(); // props changed since the last frame (by the street, a remix, a level) draw on their own again
    frontsTick(dt);
    scoreTick(dt); stepsTick(dt);
    if (ARR) { if (!transit.holding) updateArrive(dt); ammoTick(); return; } // the van waits behind the loading card, then pulls up in view; ammoTick hides the touch ammo counter till arrival (playtest U6)
    R.time += dt; updateTin(dt); if (smoke.size) for (const [k, t] of smoke) if (t < R.time) smoke.delete(k);
    if (bannerT > 0) { bannerT -= dt; if (bannerT <= 0) bannerEl.style.opacity = 0; }
    document.body.classList.toggle('raid-intro', introBan && bannerT > 0); // NACHTZICHT / WISSEL / RELOAD / ACTIE sat over the title card on a tablet (playtest 2026-12-12 R4)
    if (!P.dead) { if (P.lockT > 0) P.lockT -= dt; if (P.exec > 0) P.exec -= dt; else if (P.lockT > 0) player.rotation.y += angDiff(player.rotation.y, P.lockA) * Math.min(1, dt * 30); else aimAtMouse(dt); holdPose(dt); } // a Maboota swing locked onto a Lampas keeps facing him until it lands
    else { P.deadT += dt; const u = player.userData; u.body.rotation.x = Math.max(-1.5, -P.deadT * 6); u.body.position.y = 0.1; slide(player, P, dt, 0.38); }
    if (!P.dead && (P.vx || P.vz)) { player.position.x += P.vx * dt; player.position.z += P.vz * dt; ctx.collide(player.position, 0.38); P.vx *= Math.exp(-dt * 8); P.vz *= Math.exp(-dt * 8); if (Math.hypot(P.vx, P.vz) < 0.05) P.vx = P.vz = 0; }
    if (LV.slip) slipTick(dt);
    const pv = [(player.position.x - P.last.x) / Math.max(dt, 1e-4), (player.position.z - P.last.z) / Math.max(dt, 1e-4)];
    if (!P.dead) collideDoors(player.position, 0.42, pv[0], pv[1], true);
    reloadTick(dt); drawReload(); aimTick(); touchAimTick();
    if (P.burstQ > 0 && gunOut() && !P.rl) { if ((P.burstT -= dt) <= 0) { if (P.held.ammo > 0) { P.held.ammo--; R.shots++; fireGun(player.position, player.rotation.y, P.held.id, true, moving()); P.burstT = 0.065; P.burstQ--; if (P.held.ammo <= 0) { P.burstQ = 0; reloadStart(); } hud(); } else P.burstQ = 0; } }
    if (fireHeld() && gunOut() && WD[P.held.id].burst && P.fireT <= 0 && !P.dead && P.exec <= 0 && !invOpen) attack(true); // automatics: hold to fire
    // sprint (Shift, same speed as on the street): loud footsteps, every Lampas within 4.5 m hears them (Neon Vice alertNoise)
    const spd = Math.hypot(pv[0], pv[1]); P.sprint = !P.dead && shift.on && spd > 5;
    if (P.sprint) { P.stepT -= dt; if (P.stepT <= 0) { P.stepT = 0.3; alertNoise(player.position, 4.5); beep(70 + Math.random() * 20, 0.04, 'square', 0.02); } } else P.stepT = 0;
    P.fireT -= dt; P.invT -= dt; if ((P.bloomHold = (P.bloomHold || 0) - dt) <= 0) P.bloom = Math.max(0, P.bloom - dt * 0.45); ammoTick(); dirTick(dt); if (FX.hurtT > 0) FX.hurtT -= dt;
    if (enemies.some((e) => { const f = e.userData.foe; return f.alive && e.visible && !(f.down > 0) && f.state === 'chase'; })) P.calmAt = R.time; // R11: hearts come back only out of a fight
    if (!P.dead && P.hp < P.maxhp && R.time - P.lastHurt > Math.max(3, EASY.regen - 1.5 * pk('medic')) && R.time - (P.calmAt || 0) > AI_TUNE.calm) { P.hp++; P.lastHurt = R.time; popup(player.position, '+1 HEALTH', '#b9d46e'); sfx('pick'); hud(); }
    if (!P.dead) for (const it of items) if (!it.flying && it.age > 1 && (isGun(it.id) ? !P.guns[0] || !P.guns[1] : !P.melee) && Math.hypot(it.g.position.x - player.position.x, it.g.position.z - player.position.z) < 0.45) { pickUp(it); break; }
    if (R.comboT > 0) { R.comboT -= dt; if (R.comboT <= 0) { R.combo = 0; hud(); } }
    updateDoors(dt);
    for (const e of enemies) updateEnemy(e, dt, pv);
    updateCones(); updateMarks(dt);
    separate(); bodyPhysics();
    updateBullets(dt); updateItems(dt); updateParts(dt); updateNades(dt); SPX.update(dt); plateTick(dt);
    if (flashT > 0) { flashT -= dt; if (flashT <= 0) { flashL.intensity = 0; flashSp.visible = false; } }
    for (const g of flashing) { tickFlash(g, dt); if (!g.userData.flash.visible) flashing.delete(g); } updatePuffs(dt);
    FX.zoom *= Math.exp(-dt * 5); FX.shake *= Math.exp(-dt * 8); FX.flash = Math.max(0, FX.flash - dt * 1.5); FX.kick.multiplyScalar(Math.exp(-dt * 12));
    { const fb = `rgba(${FX.flashC},1)`, fo = (FX.flash * 0.6).toFixed(3); if (fb !== flashEl._b) flashEl.style.background = flashEl._b = fb; if (fo !== flashEl._o) flashEl.style.opacity = flashEl._o = fo; } // only touch the DOM when it changes
    const vig = FX.hurtT > 0 ? FX.hurtT / 0.7 * 0.55 : (!P.dead && P.hp === 1 ? (ctx.score && ctx.score.on ? 0.14 + ctx.score.pulse * 0.16 : 0.18 + Math.sin(R.time * 6) * 0.08) : 0);
    { const vb = `radial-gradient(ellipse at center, rgba(255,0,30,0) 45%, rgba(255,0,30,${vig.toFixed(2)}) 100%)`; if (vb !== vigEl._b) { vigEl.style.background = vigEl._b = vb; vigEl.style.opacity = 1; } }
    for (const l of lootCrates) if (!l.taken) l.glow.material.opacity = 0.4 + Math.sin(performance.now() * 0.006) * 0.3;
    if (levelTick) levelTick(dt);
    if (levelMerge) levelMerge.tick();
    heistTick(dt); storeyTick(); defendTick(dt); waveTick(dt); parkTick(dt); navTick(dt); storyTick();
    if (R.results && pops.length) { for (const p of pops) p.el.remove(); pops.length = 0; } // no WRAAK!/+W popups over the result titles (playtest 2026-12-11 R8)
    for (let i = pops.length - 1; i >= 0; i--) {
      const p = pops[i]; p.t += dt;
      const v = p.p.clone().project(camera); p.el.style.left = ((v.x + 1) / 2 * innerWidth) + 'px'; p.el.style.top = ((1 - v.y) / 2 * innerHeight - 34 - p.n * 22 - p.t * 24) + 'px'; // above the head in pixels, not on him: the camera is near top-down, so world height hardly lifts it (playtest U3)
      p.el.style.opacity = Math.min(1, 2.2 - p.t * 1.6); // was inside the comment above since U3, so popups never faded
      if (p.t > 1.4) { p.el.remove(); pops.splice(i, 1); }
    }
    P.last.copy(player.position);
  }
  // a slippery floor (def.slip = [room ids], De Gouden Graat): Eddy's speed there lags behind his legs. slow to start, and he slides on when he
  // lets go; the slide is added on top of the walk of js/main.js, so walls still stop him. Off the ice the slide stops.
  const slipAt = (x, z) => { const cx = x - OX, cz = z - Z0; return !!LV && !!LV.slip && LV.rooms.some((r) => LV.slip.includes(r[0]) && cx >= r[1] && cx < r[3] + 1 && cz >= r[2] && cz < r[4] + 1); };
  function slipTick(dt) {
    const wx = (player.position.x - P.last.x) / Math.max(dt, 1e-4), wz = (player.position.z - P.last.z) / Math.max(dt, 1e-4), on = !P.dead && !(P.lockT > 0) && !(P.exec > 0) && slipAt(player.position.x, player.position.z);
    if (Math.hypot(wx, wz) > 14 || !(P.sx || P.sz || on)) { P.sx = P.sz = 0; return; } // (put somewhere else, or on dry floor)
    if (!on) { P.sx *= Math.exp(-dt * 10); P.sz *= Math.exp(-dt * 10); if (Math.hypot(P.sx, P.sz) < 0.2) P.sx = P.sz = 0; return; }
    const k = Math.min(1, dt * 2.4); P.sx = (P.sx || 0) + (wx - (P.sx || 0)) * k; P.sz = (P.sz || 0) + (wz - (P.sz || 0)) * k;
    player.position.x += (P.sx - wx) * 0.7 * dt; player.position.z += (P.sz - wz) * 0.7 * dt; const x1 = player.position.x, z1 = player.position.z; ctx.collide(player.position, 0.38);
    if (Math.abs(player.position.x - x1) > 1e-3) P.sx *= 0.3; if (Math.abs(player.position.z - z1) > 1e-3) P.sz *= 0.3;
  }
  // story notes and the quiet way in (js/levels/story.js): walk up to a note and Eddy reads it (not in the middle of a fight);
  // come in through the level's side door (def.side) before anyone has seen you and it pays a bonus
  function storyTick() {
    if (P.dead || !M.active) return;
    const px = player.position.x, pz = player.position.z;
    const fight = enemies.some((e) => { const f = e.userData.foe; return f.alive && f.down <= 0 && f.state === 'chase'; });
    if (!fight) for (const n of notes) if (!n.seen && Math.hypot(n.x - px, n.z - pz) < 1.6) { n.seen = true; toast(n.title, n.text, 4.5); sfx('pick'); break; }
    const sd = LV.side; if (!sd || R.sideIn) return;
    for (const [x, z] of sd.doors) if (Math.hypot(OX + x + 0.5 - px, Z0 + z + 0.5 - pz) < 0.9) {
      R.sideIn = true;
      if (!fight && !(HEIST && HS.loud)) { R.score += 300; popup(player.position, 'QUIET WAY IN  +W 300', '#f2c14e', true); toast('QUIET WAY IN', `In through the ${sd.name.toLowerCase()}. Nobody saw you. Swing doors make no sound.`, 2.6); beep(660, 0.05, 'triangle', 0.03); beep(990, 0.08, 'triangle', 0.03); }
      break;
    }
  }
  // bodies: launched up, spin, slide, splat on walls and cover, smash through glass, bowl over standing Lampas (Neon Vice slideBody)
  function slide(obj, s, dt, r) {
    if ((s.y || 0) > 0 || (s.vy || 0) > 0) { s.vy -= 14 * dt; s.y = (s.y || 0) + s.vy * dt; if (s.y <= 0) { s.y = 0; if (s.vy < -1.5) { sfx('thud'); floorDecal(obj.position.x, obj.position.z, rnd(0.5, 0.8), Math.random() * 6); } s.vy = 0; } obj.position.y = s.y; }
    const sp = Math.hypot(s.vx, s.vz); if (sp < 0.05) return;
    const fr = (s.y || 0) > 0.02 ? 0.4 : 3.0; s.vx *= Math.exp(-dt * fr); s.vz *= Math.exp(-dt * fr);
    const nx0 = obj.position.x + s.vx * dt, nz0 = obj.position.z + s.vz * dt;
    if (sp > 4) { const k = Math.floor(nx0 - OX) + ',' + Math.floor(nz0 - Z0); if (glass.has(k)) { breakGlass(k); s.vx *= 0.6; s.vz *= 0.6; popup(obj.position, 'THROUGH THE WINDOW!', '#a9c46a'); } }
    obj.position.x = nx0; obj.position.z = nz0; ctx.collide(obj.position, r);
    const cx = obj.position.x - nx0, cz = obj.position.z - nz0, cl = Math.hypot(cx, cz);
    if (cl > 1e-5) { const nx = cx / cl, nz = cz / cl, vn = s.vx * nx + s.vz * nz;
      if (vn < 0) { if (-vn > 2.2 && LV.hazard) hazardHit(obj, cellAt(obj.position.x - nx * (r + 0.35), obj.position.z - nz * (r + 0.35)), [-nx, -nz]);
        if (-vn > 2.2) { wallDecal(obj.position.x - nx * (r + 0.02), rnd(0.3, 0.9), obj.position.z - nz * (r + 0.02), nx, nz, rnd(0.6, 1.0)); sfx('thud'); bloodBurst(obj.position, [-nx, -nz], 10, 2, 0.5); s.spin = (s.spin || 0) + rnd(-3, 3); shake(0.08); }
        s.vx -= 1.5 * vn * nx; s.vz -= 1.5 * vn * nz; s.vx *= 0.55; s.vz *= 0.55; } }
    if (s.spin) { obj.rotation.y += s.spin * dt; s.spin *= Math.exp(-dt * 3); }
    if ((s.y || 0) <= 0.02 && sp > 0.8) { s.smear = (s.smear || 0) + sp * dt; if (s.smear > 0.16) { s.smear = 0; floorDecal(obj.position.x, obj.position.z, 0.55, Math.atan2(s.vz, s.vx), smearM); } }
    if (sp > 5 && obj !== player) for (const o of enemies) { const f = o.userData.foe; if (o === obj || !f.alive || f.down > 0 || f.boss) continue; if (o.position.distanceTo(obj.position) < 0.8) { knockdown(o, [s.vx / sp, s.vz / sp]); popup(o.position, 'BOWLED!', '#ffd36b'); s.vx *= 0.5; s.vz *= 0.5; } }
  }
  // level hazards (def.hazard = { ch, text }): a body slammed into that furniture (Frietwijk's fryers) is finished off, and Eddy gets burnt
  function hazardHit(obj, ch, dir) {
    const hz = LV.hazard; if (ch !== hz.ch) return;
    if (obj === player) { hurtPlayer(dir, 'hazard'); return; }
    const f = obj.userData.foe; if (!f) return;
    if (f.alive) { killEnemy(obj, 'bat', dir); R.score += 500; }
    popup(obj.position, hz.text || 'OUCH!', '#e8a33d', true); sparks(obj.position.x, 1, obj.position.z, undefined, 12);
  }
  function bodyPhysics() { // corpses push each other and get shoved by the player walking into them
    const bs = enemies.filter((e) => e.visible && !e.userData.foe.alive);
    for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) {
      const a = bs[i], b = bs[j], fa = a.userData.foe, fb = b.userData.foe, dx = b.position.x - a.position.x, dz = b.position.z - a.position.z, d = Math.hypot(dx, dz), m = 0.62;
      if (d < m && d > 1e-4) { const nx = dx / d, nz = dz / d, p = (m - d) / 2; a.position.x -= nx * p; a.position.z -= nz * p; b.position.x += nx * p; b.position.z += nz * p;
        const rv = (fb.vx - fa.vx) * nx + (fb.vz - fa.vz) * nz; if (rv < 0) { const imp = -1.6 * rv / (1 / fa.mass + 1 / fb.mass); fa.vx -= imp / fa.mass * nx; fa.vz -= imp / fa.mass * nz; fb.vx += imp / fb.mass * nx; fb.vz += imp / fb.mass * nz; } } }
    if (!P.dead) for (const b of bs) { const f = b.userData.foe, dx = b.position.x - player.position.x, dz = b.position.z - player.position.z, d = Math.hypot(dx, dz); if (d < 0.65 && d > 1e-4) { const pv = Math.hypot(player.position.x - P.last.x, player.position.z - P.last.z) * 60; if (pv > 0.5) { f.vx += dx / d * pv * 0.4 / f.mass; f.vz += dz / d * pv * 0.4 / f.mass; } } }
  }
  function separate() {
    const cs = [player, ...enemies.filter((e) => e.userData.foe.alive && !(e.userData.foe.down > 0))];
    for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) {
      const a = cs[i].position, b = cs[j].position, dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), m = 0.7;
      if (d > 0 && d < m) { const k = (m - d) / 2 / d; if (cs[i] !== player || !P.dead) { a.x -= dx * k; a.z -= dz * k; } b.x += dx * k; b.z += dz * k; }
    }
  }
  function updateBullets(dt) {
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i]; let gone = (b.life -= dt) <= 0;
      const dist = b.sp * dt, steps = Math.ceil(dist / 0.2), st = dist / steps;
      for (let s = 0; s < steps && !gone; s++) {
        const px = b.m.position.x, pz = b.m.position.z, nx = px + b.dx * st, nz = pz + b.dz * st;
        if (b.inWall && cellAt(nx, nz) !== '#') b.inWall = 0;
        if (bulletHitsCell(b, px, pz, nx, nz) || doorBlocks(px, pz, nx, nz)) { gone = true; break; }
        b.m.position.x = nx; b.m.position.z = nz;
        const dir = [b.dx, b.dz];
        if (b.byPlayer) {
          for (const e of enemies) { const f = e.userData.foe; if (!e.visible || b.hit.has(e)) continue;
            if (f.alive) { const r = f.down > 0 ? 0.5 : 0.42; if (Math.hypot(e.position.x - nx, e.position.z - nz) < r) { if (shieldBlocks(e, b)) { sparks(nx, 1.1, nz, undefined, 8); ting(e); sfx('thud'); shieldHit(e, b, dir); gone = true; break; } if (tryDodge(e, b)) continue; R.hits++; if (b.shot && !b.shot.hit) { b.shot.hit = true; R.hitShots++; } b.hit.add(e); if (WD[b.id] && WD[b.id].weak && !f.boss && f.down <= 0 && !f.grazed) { f.grazed = 1; stagger(e, dir); bloodBurst(e.position, dir, 6, 2); bloody(e, 1); popup(e.position, 'WINGED!', '#ffd36b'); } else if (f.down > 0) killEnemy(e, b.id, dir); else { const d = bulletDmg(b, e); if (d > 0) hitEnemy(e, b.id, dir, d); } markHit(e, !f.alive); if (--b.pierce <= 0) { gone = true; break; } } }
            else if (Math.hypot(e.position.x - nx, e.position.z - nz) < 0.45) { b.hit.add(e); rag.poke(e, FORCE[b.id] || 4, dir); const kk = (FORCE[b.id] || 4) * 0.45 / f.mass; f.vx += b.dx * kk; f.vz += b.dz * kk; f.spin = (f.spin || 0) + rnd(-2, 2); bloodBurst(e.position, dir, 8, 2.5, 0.3); floorDecal(nx + b.dx * 0.4, nz + b.dz * 0.4, rnd(0.3, 0.5), Math.random() * 6); } }
        } else if (!P.dead && Math.hypot(player.position.x - nx, player.position.z - nz) < 0.38) { hurtPlayer(dir, b.id); gone = true; }
      }
      if (gone) { root.remove(b.m); bullets.splice(i, 1); }
    }
  }
  function updateItems(dt) {
    for (const it of items) {
      it.age += dt; const p = it.g.position;
      if (Math.abs(it.vx) + Math.abs(it.vz) > 0.05) {
        const ox = p.x, oz = p.z; p.x += it.vx * dt; p.z += it.vz * dt;
        const ch = cellAt(p.x, p.z), key = Math.floor(p.x - OX) + ',' + Math.floor(p.z - Z0);
        if (ch === '%' && it.flying) { breakGlass(key); it.vx *= 0.7; it.vz *= 0.7; }
        else if ((it.flying ? isCover(ch) : isBlock(ch)) || doorBlocks(ox, oz, p.x, p.z)) { p.x = ox; p.z = oz; it.vx *= -0.3; it.vz *= -0.3; if (it.flying) { sfx('thud'); sparks(ox, 1, oz, woodM, 4); } it.flying = false; }
        if (it.flying) { if (isHeldGun(it.id)) it.g.rotation.y += dt * 18; else it.g.rotation.z += dt * 18;
          for (const e of enemies) { const f = e.userData.foe; if (!f.alive || f.down > 0) continue;
            if (Math.hypot(e.position.x - p.x, e.position.z - p.z) < 0.5) { const l = Math.hypot(it.vx, it.vz) || 1, dir = [it.vx / l, it.vz / l];
              if (it.blade) { R.hitShots++; if (f.boss) hitEnemy(e, 'tknife', dir, 1); else killEnemy(e, 'tknife', dir); sfx('hit'); }
              else if (f.boss) stagger(e, dir); else { knockdown(e, dir); popup(e.position, 'DOWN!', '#ffd36b'); } it.flying = false; it.vx *= -0.2; it.vz *= -0.2; break; } } }
        const fr = it.flying ? 0.6 : 5; it.vx *= Math.exp(-dt * fr); it.vz *= Math.exp(-dt * fr);
        if (it.flying && Math.hypot(it.vx, it.vz) < 6) it.flying = false;
      }
      p.y += ((it.flying ? 1.0 : it.rest ?? 0.08) - p.y) * Math.min(1, dt * 10);
      if (it.flying || Math.abs(it.vx) + Math.abs(it.vz) > 0.05) it.rest = undefined; // knocked off the table: it falls to the floor
      it.ring.position.set(p.x, it.rest ? it.rest - 0.05 : 0.04, p.z); it.ring.visible = !it.flying; it.ring.material.opacity = 0.45 + 0.25 * Math.sin(R.time * 4 + it.age);
    }
  }

  // ================================================================== ENEMY AI (Neon Vice's updateEnemy, Easy numbers)
  const angDiff = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
  function laserTo(e, a) { // Neon Vice aim laser: a red line while a gunman aims at you, brighter just before he fires (back on, 2026-11-15; off in heists)
    if (!SHOW_LASERS || HEIST) return;
    const f = e.userData.foe, from = e.position.clone().add(new THREE.Vector3(Math.sin(a) * 0.5, 0, Math.cos(a) * 0.5));
    let len = 0.2; const q = from.clone();
    while (len < 16) { q.set(from.x + Math.sin(a) * len, 0, from.z + Math.cos(a) * len); const ch = cellAt(q.x, q.z); if ((isCover(ch) && ch !== 'X') || (smoke.size && smoke.has(Math.floor(q.x - OX) + ',' + Math.floor(q.z - Z0))) || Math.hypot(q.x - player.position.x, q.z - player.position.z) < 0.35) break; len += 0.25; }
    f.laser.visible = true; f.laser.scale.z = len; f.laser.position.set(from.x + Math.sin(a) * len / 2, 1.25, from.z + Math.cos(a) * len / 2); f.laser.rotation.y = a;
    f.laser.material.opacity = 0.3 + (f.react < 0.35 ? 0.5 : 0);
  }
  const glintAt = new THREE.Vector3();
  function tellOn(e, k) { // the tell (R1): k 0..1 as the shot nears. The glint sits on the gun's muzzle, or just ahead of the hand
    const f = e.userData.foe, hd = e.userData.hold, gunM = hd && hd.gun, a = e.rotation.y;
    let on = false; for (let q = gunM; q; q = q.parent) if (q === e) { on = true; break; } // the held gun, if it is really in his hand
    if (on && gunM.userData.muzzle) gunM.userData.muzzle.getWorldPosition(glintAt); else glintAt.set(e.position.x + Math.sin(a) * 0.6, 1.25, e.position.z + Math.cos(a) * 0.6);
    f.glint.position.copy(glintAt); f.glint.scale.setScalar(0.22 + 0.38 * k + Math.sin(R.time * 40) * 0.04); f.glint.visible = true;
  }
  function spot(e) { // Neon Vice spot(): whoever sees you calls the others within 5 m
    heistAlarm(35, 'SPOTTED!');
    for (const o of enemies) { const of = o.userData.foe; if (o === e || !of.alive || of.down > 0 || of.state === 'chase') continue;
      if (o.position.distanceTo(e.position) < 5) { of.state = 'search'; of.sx = player.position.x; of.sz = player.position.z; of.searchT = 0; of.path = null; } }
  }
  function updateEnemy(e, dt, pv) {
    const f = e.userData.foe, u = e.userData;
    if (u.bubble.userData.life > 0 && (u.bubble.userData.life -= dt) <= 0) u.bubble.visible = false;
    if (f.fountain > 0) { f.fountain -= dt; if (Math.random() < dt * 40) bloodBurst(e.position, [-Math.sin(e.rotation.y), -Math.cos(e.rotation.y)], 2, 2.5, 0.3); }
    if (!f.alive) { if (f.body) slide(e, f, dt, 0.34); rag.update(e, f, dt); return; }
    if (LV.hall && f.boss && !f.met) { // a challenger holds their own room (js/levels/kroonhallen.js): shots elsewhere don't draw them out, until Eddy walks in, stands in plain sight or hurts them
      if (f.hp < f.hp0 || roomOf(player.position.x, player.position.z) === f.room || (e.position.distanceTo(player.position) < 9 && los(e.position, player.position))) f.met = true; else if (f.state !== 'idle') { f.state = 'idle'; f.turnT = 0; f.searchT = 0; f.path = null; } }
    if (f.down > 0) {
      f.down -= dt; slide(e, f, dt, 0.34);
      if (rag.active(e) && f.down > 0.4) { u.body.position.y = 0.12; rag.update(e, f, dt); } else { if (rag.active(e)) rag.clear(e); poseDown(e, f.down > 0.4 ? 1 : f.down / 0.4); }
      if (f.down <= 0 && f.envDown && f.state !== 'chase') { poseDown(e, 0); f.envDown = false; e.rotation.y += Math.PI; if (f.state !== 'search') [f.sx, f.sz] = f.post || [e.position.x, e.position.z]; f.state = 'search'; f.wary = true; f.searchT = 0; f.path = null; say(u.bubble, 'Wat was DAT?!', '#ffd36b'); } // swept over, not hit (a hit on the floor makes it chase): up wary, back to his post or on with his search; the usual sight check makes him chase if Eddy is in view
      else if (f.down <= 0) { f.envDown = false; poseDown(e, 0); f.state = 'chase'; f.react = 0.6 * EASY.react; f.seeT = 0; e.rotation.y += Math.PI; say(u.bubble, f.type && FOE_TYPES[f.type].old ? 'Ik ben EENENZEVENTIG!' : 'Nu ben je echt dood!', '#ff7a1a'); }
      return;
    }
    if (Math.hypot(f.vx, f.vz) > 0.1) slide(e, f, dt, 0.34);
    const FT = f.type && FOE_TYPES[f.type];
    if (f.dodgeT > 0) f.dodgeT -= dt;
    if (f.leanT > 0) { f.leanT -= dt; u.body.rotation.z = Math.sin(Math.min(1, f.leanT / 0.45) * Math.PI) * 0.45 * f.leanS; } else if (FT) u.body.rotation.z = 0;
    rag.joltTick(e, dt);
    if (f.flinch > 0) { f.flinch -= dt; u.body.rotation.x = f.flinch > 0 ? -Math.sin(f.flinch / 0.24 * Math.PI) * 0.32 : 0; } // rocks back from the hit
    if (f.dazeT > 0) { f.dazeT -= dt; f.wind = 0; f.cd = Math.max(f.cd, 0.2); f.react = Math.max(f.react, 0.3); u.body.rotation.z = f.dazeT > 0 ? Math.sin(f.dazeT * 16) * 0.12 * Math.min(1, f.dazeT * 3) : 0; if (f.dazeT <= 0) f.daze = 0; } // reeling from a Maboota hit: no swing, no shot
    f.cd -= dt; f.laser.visible = f.glint.visible = false;
    const wid = f.weapon || 'fists', W2 = WD[wid];
    const pp = player.position, dx = pp.x - e.position.x, dz = pp.z - e.position.z, dist = Math.hypot(dx, dz) || 0.001, ang = Math.atan2(dx, dz);
    let see = false;
    const mate = f.argue && f.state === 'idle' ? arguePartner(e) : null; if (f.argue && !mate && f.state === 'idle') f.argue = null; // partner gone: no more bickering
    const rage = f.rage > 0; if (rage) { f.rage -= dt; f.react -= dt; f.cd -= dt * 0.6; }
    if (mate && dist > 1.2) { /* arguing: blind and deaf past arm's length */ }
    else if (!P.dead && dist < Math.min(f.state === 'chase' ? 13 * (LV.see || 1) : HEIST && !HS.loud ? heistSight(e, f, ang) : NIGHT() ? nightSight(e, f, ang) : eyes(), sightCap)) {
      const cone = f.state === 'chase' || dist < (HEIST ? (HS.loud ? 1.6 : 0.7) : NIGHT() ? 0.7 : DEF ? 1.6 : LV.paravim ? 1.1 : 0.7) /* a raid was 1.6 all round: nobody could be crept up on */ || Math.abs(angDiff(e.rotation.y, ang)) < (f.state === 'search' ? 1.3 : EASY.cone + (f.wary ? 0.35 : 0));
      if (cone && los(e.position, pp)) see = true;
    }
    if (FT && FT.old && f.state !== 'chase') { // the night watchman: his eyes are 71 too. Step out of his torch within SQUINT seconds and it was nothing
      if (see) { if (!f.squint) { say(u.bubble, 'Wie is daar?', '#ffd36b'); popup(e.position, '?', '#ffd36b', true); beep(420, 0.12, 'triangle', 0.04); } f.squint = (f.squint || 0) + dt; if (f.squint < SQUINT && dist > 1.4) { see = false; e.rotation.y += Math.max(-dt * 2, Math.min(dt * 2, angDiff(e.rotation.y, ang))); f.hold = 0.6; } }
      else if (f.squint) { f.squint = Math.max(0, f.squint - dt * 0.5); if (!f.squint) say(u.bubble, 'Mijn bril...', '#cbb8ec'); } }
    if (see && f.state !== 'chase' && R.time < GRACE && !HEIST && !DEF) see = false; // walking in: a breath to look round before the first one turns (playtest 2026-12-07: a bat at the door floored Eddy in 2 s)
    if (!see && !mate && !P.dead && f.state !== 'chase') { const spd = Math.hypot(pv[0], pv[1]); const hear = (spd > 5 ? 3.2 : 1.4) * (spd > 0.6 ? 1 : 0) * (HEIST && HEIST.shoes ? 0.5 : 1) * (HEIST && HEIST.faction === 'noshgey' ? 1.5 : 1) /* Noshgey back rooms are silent: footsteps carry */; if (dist < hear && los(e.position, pp)) { f.state = 'search'; f.sx = pp.x; f.sz = pp.z; f.searchT = 0; f.path = null; } }
    if (!see && f.state === 'idle') for (const o of enemies) { const of = o.userData.foe; if (of.alive || of.found || o === e || !o.visible) continue;
      const bd = o.position.distanceTo(e.position); if (bd < EASY.vision * 0.8 && Math.abs(angDiff(e.rotation.y, Math.atan2(o.position.x - e.position.x, o.position.z - e.position.z))) < EASY.cone && los(e.position, o.position)) {
        of.found = true; f.wary = true; f.state = 'search'; f.sx = o.position.x; f.sz = o.position.z; f.searchT = 0; f.path = null; popup(e.position, 'BODY!', '#ffd36b'); sfx('alert'); say(u.bubble, 'Hé! Ze hebben Kees vermoord!', '#ff7a1a'); break; } }
    if (see) { if (f.state !== 'chase') { spot(e); f.state = 'chase'; f.react = (W2.melee ? 0.2 : 0.5 + Math.random() * 0.25) * EASY.react * (1 + 0.15 * pk('sense')) * (LV.paravim ? PARA.react : 1) * SPX.reactX() * (1 + SOFT.react * soft() + (help3() ? HELP.react : SOFT2.react) * soft2()); f.seen = true; f.argue = null; say(u.bubble, FT ? pickLine(FT, 'alert') : (LV.alertLines || ALERT_LINES)[Math.floor(Math.random() * (LV.alertLines || ALERT_LINES).length)], FT ? '#ffd36b' : '#ff7a1a'); if (FT && !f.named && !FT.harmless) { f.named = true; banner(FT.name, (FT.title || 'Mini-boss') + ' · ' + pickLine(FT, 'alert'), 2.2); bars(1.6); slowmo(0.5, 0.35, true); }
      if (f.boss && !FT && !f.named) { f.named = true; banner(bossName().toUpperCase(), 'De baas van de zaak. ' + (LV.text.bossTitle || ''), 2.2); bars(1.6); slowmo(0.5, 0.35, true); } popup(e.position, '!', '#e8a33d', true); sfx('alert'); if (f.shield && !R.shieldSeen) { R.shieldSeen = true; setTimeout(() => { if (f.alive && f.shield && M.active) banner('TRAY SHIELD', 'Bullets stop at the tray. Go round him, or knock him over.', 2.6); }, 500); /* a banner: the big popup sat on him just when you had to aim at him (playtest U3) */ } } f.lkx = pp.x; f.lkz = pp.z; f.seeT = 0; f.saw = true; }
    else f.seeT += dt;
    if (P.dead && f.state === 'chase') f.state = 'idle';
    let tvx = 0, tvz = 0, face = null;
    const goTo = (x, z, sp) => { f.pathT -= dt; if (f.pathT <= 0 || !f.path || !f.path.length) { f.pathT = 0.45; f.path = path(e.position, new THREE.Vector3(x, 0, z)); }
      if (f.path && f.path.length) { const t = f.path[0], ddx = t.x - e.position.x, ddz = t.z - e.position.z, l = Math.hypot(ddx, ddz); if (l < 0.3) f.path.shift(); else { tvx = ddx / l * sp * (f.spdX || 1); tvz = ddz / l * sp * (f.spdX || 1); face = Math.atan2(ddx, ddz); } return true; } return false; }; // spdX: a Noshgey fietskoerier
    switch (f.spec === 'flare' && f.specT > 0 && f.state !== 'chase' ? 'flare' : f.state) {
      case 'flare': face = SPX.wind(e, f, dt); break; // a Nachtklus: he stops his round to fire a flare (js/specialists.js)
      case 'idle':
        if (mate) { face = Math.atan2(mate.position.x - e.position.x, mate.position.z - e.position.z); // bickering: face each other, trade lines
          f.turnT -= dt; if (f.turnT <= 0 && f.id < mate.userData.foe.id) { f.turnT = 2.4 + Math.random(); mate.userData.foe.turnT = 99; const AL = LV.argueLines || ARGUE_LINES, L2 = AL[Math.floor(Math.random() * AL.length)]; say(u.bubble, L2[0], '#ffb36b'); setTimeout(() => { if (mate.userData.foe.alive && mate.userData.foe.argue) say(mate.userData.bubble, L2[1], '#ffb36b'); }, 1100); }
          break; }
        if (f.hold > 0) { f.hold -= dt; break; } // the watchman peers into the dark
        if (f.route) { // on a round: walk to the next stop, stand there a while (looking one way, or about), move on
          const wp = f.route[f.ri | 0], dd = Math.hypot(wp.x - e.position.x, wp.z - e.position.z);
          if (dd > 0.7 && goTo(wp.x, wp.z, 1.25 * (FT ? FT.speed : 1))) { f.waitT = 0; break; }
          if (!f.waitT && wp.say && e.position.distanceTo(player.position) < 16) say(u.bubble, wp.say[Math.floor(Math.random() * wp.say.length)], '#cbb8ec');
          f.waitT = (f.waitT || 0) + dt; face = wp.face != null ? wp.face + Math.sin(f.waitT * 0.7) * 0.5 : e.rotation.y + dt * 0.8;
          if (f.waitT > wp.wait) { f.waitT = 0; f.ri = ((f.ri | 0) + 1) % f.route.length; f.path = null; }
          break; }
        f.turnT -= dt; if (f.turnT <= 0) { f.turnT = 1.5 + Math.random() * 2.5; f.ta = e.rotation.y + (Math.random() - 0.5) * 2.6; } face = f.ta; break;
      case 'search': { const dd = Math.hypot(f.sx - e.position.x, f.sz - e.position.z);
        if (dd > 0.9) { if (!goTo(f.sx, f.sz, 2.6)) f.searchT += dt; } else { f.searchT += dt; face = e.rotation.y + dt * 3; }
        if (f.searchT > (f.wary ? 6 : 3.5)) {
          if (LV.paravim && f.seen) { f.sx = e.position.x + rnd(-5, 5); f.sz = e.position.z + rnd(-5, 5); f.searchT = 0; f.path = null; } // a Paravim who's seen you never calms down: keep hunting
          else { f.state = 'idle'; f.turnT = 0; f.searchT = 0; } } break; }
      case 'chase': {
        if (!f.weapon && f.spec !== 'bel' && !(FT && FT.noWeapons)) { let bi = null, bd = 4.5; for (const it of items) { if (it.flying) continue; const d = Math.hypot(it.g.position.x - e.position.x, it.g.position.z - e.position.z); if (d < bd && los(e.position, it.g.position)) { bd = d; bi = it; } }
          if (bi && (dist > 2.5 || !see)) { const ddx = bi.g.position.x - e.position.x, ddz = bi.g.position.z - e.position.z; tvx = ddx / (bd || 1) * 3.2; tvz = ddz / (bd || 1) * 3.2; face = Math.atan2(ddx, ddz);
            if (bd < 0.5) { setFoeWeapon(e, bi.id); root.remove(bi.g, bi.ring); items.splice(items.indexOf(bi), 1); f.react = 0.5; say(u.bubble, 'Hebbes!', '#ff7a1a'); } break; } }
        if (f.spec) { const sf = SPX.chase(e, f, see, dt); if (sf !== null) { face = sf; break; } } // a specialist's own move (js/specialists.js)
        if (see) { face = ang;
          if (W2.melee) { const sp = (f.weapon ? 3.6 : 3.4) * (FT ? FT.speed : 1) * (f.spdX || 1);
            if (dist > 0.85) { // melee Lampas path round furniture instead of running into it
              const direct = !isBlock(cellAt(e.position.x + dx / dist * 0.7, e.position.z + dz / dist * 0.7));
              if (direct) { tvx = dx / dist * sp; tvz = dz / dist * sp; } else goTo(pp.x, pp.z, sp);
              if (gunOut() && dist > 2.2 && direct) { const zz = Math.sin(R.time * 5 + f.id * 1.7) * 0.85; tvx += dz / dist * sp * zz; tvz -= dx / dist * sp * zz; } }
            if (dist < 1.05 && f.wind <= 0 && f.cd <= 0 && !(FT && FT.harmless) && !(f.dazeT > 0)) { f.wind = 0.34 * Math.min(EASY.react, 1.6); beep(560, 0.05, 'square', 0.025); } } // the tell: arm back, a click. Hit him now for a counter
          else if (flanking(e, f, pp, dt) && goTo(pp.x, pp.z, 2.4)) { f.react = Math.max(f.react, 0.35); f.tellS = false; } // round the furniture, no shots; a breath before the first one once the line is clear
          else { f.aiming = true; f.react -= dt; const want = f.pers === 'rush' ? 3.2 : f.pers === 'careful' ? 6.5 : 4.8;
            if (dist > want + 1.5) { tvx = dx / dist * 2.2; tvz = dz / dist * 2.2; } else if (dist < want - 1.5 && f.pers !== 'rush') { tvx = -dx / dist * 1.8; tvz = -dz / dist * 1.8; }
            f.strT -= dt; if (f.strT <= 0) { f.strT = 0.7 + Math.random() * 0.9; f.strD = Math.random() < 0.5 ? -1 : 1; } if (f.pers === 'rush') { tvx += dz / dist * 1.5 * f.strD; tvz -= dx / dist * 1.5 * f.strD; }
            { const ld = AI_TUNE.lead[f.pers] || 0, pvl = Math.hypot(pv[0], pv[1]); if (ld && pvl > 0.3) { const k2 = ld * dist / (AI_TUNE.ebSpd[wid] || EASY.ebSpd) * Math.min(1, AI_TUNE.leadCap / pvl); face = Math.atan2(dx + pv[0] * k2, dz + pv[1] * k2); } } // R6: aim part of the way ahead of a running Eddy
            laserTo(e, e.rotation.y);
            const tts = Math.max(f.react, f.cd); // seconds to the next shot, once he faces you
            if (SHOW_TELL && tts < TELL && Math.abs(angDiff(e.rotation.y, face)) < 0.6) { tellOn(e, 1 - Math.max(0, tts) / TELL); if (!f.tellS && f.react > 0 && dist < 12) beep(1900, 0.04, 'triangle', 0.02); f.tellS = true; } else if (tts >= TELL) f.tellS = false;
            if (f.react <= 0 && f.cd <= 0 && Math.abs(angDiff(e.rotation.y, face)) < 0.22) { fireGun(e.position, e.rotation.y, wid, false, false, e); f.cd = SPX.shotCd(f, W2.ecd * EASY.ecd); f.atkT = 0.1; } } }
        else if (!W2.melee && f.pers === 'careful' && f.seeT < 2.2) { face = Math.atan2(f.lkx - e.position.x, f.lkz - e.position.z); f.react = Math.max(f.react, 0.2); if (f.seeT < 1.2) laserTo(e, e.rotation.y); }
        else { if (f.seeT < 6) goTo(f.lkx || pp.x, f.lkz || pp.z, W2.melee ? 3.2 : 2.6); else { f.state = 'search'; f.sx = f.lkx; f.sz = f.lkz; f.searchT = 0; f.path = null; } f.react = Math.max(f.react, SPX.marked ? TELL : 0.35); }
        break; }
    }
    if (f.wind > 0) { f.wind -= dt; tvx *= 0.3; tvz *= 0.3;
      if (f.wind <= 0) { f.atkT = 0.2; f.cd = 0.8; sfx('swing'); const d2 = Math.hypot(pp.x - e.position.x, pp.z - e.position.z);
        if (!P.dead && d2 < 1.25 && Math.abs(angDiff(e.rotation.y, Math.atan2(pp.x - e.position.x, pp.z - e.position.z))) < 1.1) { const hd = [(pp.x - e.position.x) / (d2 || 1), (pp.z - e.position.z) / (d2 || 1)]; if (FT && FT.grab) wristLock(e, hd); else { sfx('hit'); hurtPlayer(hd, wid); } } } }
    if (f.dazeT > 0) { tvx *= 0.15; tvz *= 0.15; face = null; }
    if (f.shield) { tvx *= SHIELD.spd; tvz *= SHIELD.spd; } // the tray is heavy (R10)
    if (face !== null) { const turn = f.state === 'chase' ? (f.shield ? SHIELD.turn : 8) : 3; e.rotation.y += Math.max(-turn * dt, Math.min(turn * dt, angDiff(e.rotation.y, face))); }
    if (rage) { tvx *= PARA.rageSpd; tvz *= PARA.rageSpd; }
    const k = 1 - Math.exp(-dt * 10); f.mvx += (tvx - f.mvx) * k; f.mvz += (tvz - f.mvz) * k;
    e.position.x += f.mvx * dt; e.position.z += f.mvz * dt; ctx.collide(e.position, 0.34); collideDoors(e.position, 0.36, f.mvx, f.mvz, false);
    animate(e, Math.hypot(f.mvx, f.mvz) * (FT ? 0.8 : 1), dt);
    if (FT && f.wind > 0) { u.arms[0].rotation.x = -1.3; u.arms[1].rotation.x = -1.3; } // both hands out for the grab
    else if (u.hold) { if (f.atkT > 0) f.atkT -= dt; u.hold.aim = f.atkT > 0 || (f.aiming && see) || f.state === 'chase' ? 1 : 0; } // gun raised while hunting you, low otherwise
    else if (f.wind > 0) u.arms[0].rotation.x = -2.6; else if (f.atkT > 0) { f.atkT -= dt; u.arms[0].rotation.x = W2.melee ? 0.6 : -1.3; } else if (f.aiming && see) u.arms[0].rotation.x = -1.45;
    f.aiming = false;
  }
  // ================================================================== THE MABOOTA COMBO (main.js swing: forehand, backhand, overhead slam)
  // meleeAim() at the start of each swing turns Eddy to the best Lampas in reach and steps in; melee() lands at the hit
  // frame. One clean hit floors a Lampas who hasn't seen Eddy, one caught winding up (COUNTER) or one run at (sprint);
  // anyone else reels from the first hit (dazed: no swing, no shot for a moment) and goes down on the second or on the
  // slam. Floored = executed by the next hit. A bat still kills outright, bosses take a hit and stagger.
  const GRACE = 1.8; // seconds after walking in before an unaware Lampas can spot Eddy
  function meleeTargets(fv, reach, arc) {
    const out = [], fa = Math.atan2(fv.x, fv.z);
    for (const e of enemies) { const f = e.userData.foe; if (!f.alive || !e.visible) continue;
      const dx = e.position.x - player.position.x, dz = e.position.z - player.position.z, L2 = Math.hypot(dx, dz);
      if (L2 < reach && Math.abs(angDiff(fa, Math.atan2(dx, dz))) < arc && los(player.position, e.position)) out.push([L2 - (f.wind > 0 ? 0.4 : 0) - (f.down > 0 ? 0.2 : 0), e]); }
    return out.sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  }
  function meleeAim(step) {
    if (!M.active || P.dead) return;
    P.swingSprint = Math.hypot(player.position.x - P.last.x, player.position.z - P.last.z) * 60 > 5.5;
    const fv = { x: Math.sin(player.rotation.y), z: Math.cos(player.rotation.y) };
    const t = meleeTargets(fv, 2.5 + (P.swingSprint ? 0.6 : 0) + 0.2 * pk('grip'), inputMode() === 'mouse' ? 1.2 : 1.6)[0]; if (!t) return;
    const dx = t.position.x - player.position.x, dz = t.position.z - player.position.z, d = Math.hypot(dx, dz) || 1;
    player.rotation.y = P.lockA = Math.atan2(dx, dz); P.lockT = step === 2 ? 0.3 : 0.2;
    if (d > 0.95) { const k = Math.min(7.5, (d - 0.8) * 6 + 2) * (step === 2 ? 1.15 : 1); P.vx += dx / d * k; P.vz += dz / d * k; } // step in
  }
  function melee(fv, step = 0) {
    const id = P.slot === 1 && P.held && isMelee(P.held.id) ? P.held.id : 'maboota', W2 = WD[id], slam = step === 2;
    const reach = W2.range + 0.55 + (P.swingSprint ? 0.4 : 0) + 0.2 * pk('grip') + (slam ? 0.25 : 0);
    const hit = meleeTargets(fv, reach, (W2.arc || 1) * (slam ? 1.35 + 0.15 * Math.min(1, sk('vcSlam')) : 1.1)).slice(0, slam ? 3 + sk('vcSlam') : 1);
    if (!hit.length) return;
    let pw = 0;
    for (const tgt of hit) {
      const f = tgt.userData.foe, d = tgt.position.clone().sub(player.position).setY(0), dist = d.length() || 1, dir = [d.x / dist, d.z / dist];
      if (f.down > 0) { execute(tgt); return; }
      markHit(tgt, false);
      if (W2.kill) { hitEnemy(tgt, id, dir, 2); pw = Math.max(pw, 1); continue; } // a bat
      if (f.boss) { stagger(tgt, dir); hitEnemy(tgt, 'door', dir, 1); pw = Math.max(pw, slam ? 2 : 1); continue; }
      const counter = f.wind > 0, unaware = f.state !== 'chase', charge = P.swingSprint && step === 0;
      f.daze = (f.daze || 0) + 1;
      const first = f.daze === 1 && sk('vcFirst') && Math.random() < sk('vcFirst'); // Vechten perk Eerste klap
      if (counter || unaware || charge || slam || first || f.daze >= 2) {
        knockdown(tgt, dir); f.daze = 0; f.dazeT = 0;
        popup(tgt.position, counter ? 'COUNTER!' : unaware ? 'VERRAST!' : slam ? 'BAM!' : 'NEER!', counter ? '#9fd3ff' : '#ffd36b', counter);
        if (counter) { R.score += 200; slowmo(0.28, 0.35); skXp('vechten', 5, 'A clean counter.');
          if (sk('vcCounter')) for (const o of enemies) { const g = o.userData.foe; if (o === tgt || !g.alive || g.down > 0 || g.boss || o.position.distanceTo(player.position) > 2.5) continue; const ox = o.position.x - player.position.x, oz = o.position.z - player.position.z, ol = Math.hypot(ox, oz) || 1; g.daze = (g.daze || 0) + 1; g.dazeT = 1.15; g.wind = 0; flinch(o, [ox / ol, oz / ol], 1.2); } }
        pw = Math.max(pw, counter || slam ? 2 : 1);
      } else { // reels: knocked back a step, weapon arm down, stars
        flinch(tgt, dir, 1.6); f.dazeT = 1.15; f.wind = 0; f.react = Math.max(f.react, 0.6); f.state = 'chase';
        bloodBurst(tgt.position, dir, 4, 1.5); say(tgt.userData.bubble, ['Au!', 'Oef!', 'Mijn kop!', 'Hé!'][Math.floor(Math.random() * 4)], '#ffd36b');
        if (f.weapon && !isGun(f.weapon) && Math.random() < 0.35 + sk('vcDisarm')) { dropItem(f.weapon, tgt.position, dir[0] * 4, dir[1] * 4); setFoeWeapon(tgt, null); popup(tgt.position, 'ONTWAPEND', '#9fd3ff'); } // a knife or bat knocked out of his hand
      }
    }
    // the hit itself: a freeze frame, a camera thump and the sound, all heavier on a knockdown, a counter or the slam
    FX.freeze = Math.max(FX.freeze, [0.05, 0.085, 0.12][pw]); punch([0.03, 0.06, 0.1][pw]); shake([0.12, 0.22, 0.34][pw]);
    if (ctx.thwack) ctx.thwack(pw); else sfx('hit');
  }
  function cameraFor(zoom) {
    if (ARR && ARR.ph === 'intro') return introCam(ARR.t);
    if (ARR) { const look = (ARR.ph === 'drive' ? van.position : player.position).clone().setY(0.8); return { pos: look.clone().add(new THREE.Vector3(0, 12 * zoom, 8 * zoom)), look }; }
    const sc = !P.dead && gunOut() && WD[P.held.id].scope; // AWP: the camera reaches out along your aim
    const lean = P.dead ? new THREE.Vector3() : aim.clone().sub(player.position).setY(0).clampLength(0, sc ? 14 : 6).multiplyScalar(sc ? 0.62 : 0.3);
    const look = player.position.clone().add(lean).add(FX.kick).setY(0.8);
    const sh = FX.shake; if (sh > 0.01) look.add(new THREE.Vector3((Math.random() - 0.5) * sh, 0, (Math.random() - 0.5) * sh));
    const zk = zoom * (1 - FX.zoom); return { pos: look.clone().add(new THREE.Vector3(0, 17 * zk, 3.6 * zk)), look };
  }
  // ================================================================== GRENADES (G throws toward the aim, Q picks the type), PLATES (H), NIGHT VISION (V)
  const nades = [], NADE_ORDER = ['he', 'flash', 'smoke'], NADE_COL = { he: 0x3a4a2a, flash: 0xc8ccd0, smoke: 0x6a6e74 };
  const nadeSel = () => { if (!state.nades[state.nadeSel]) state.nadeSel = NADE_ORDER.find((k) => state.nades[k] > 0) || 'he'; return state.nadeSel; };
  function nadeHud() { const k = nadeSel(), n = state.nades[k] | 0; return NADE_ORDER.some((t) => state.nades[t]) ? ` <span style="color:#e9d8b8;font-size:12px">[G] ${NADES[k].name} ×${n}</span>` : ''; }
  const nadeRing = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.5, 24), new THREE.MeshBasicMaterial({ color: 0xffd36b, transparent: true, opacity: 0.8, depthWrite: false })); nadeRing.rotation.x = -Math.PI / 2; nadeRing.visible = false;
  function nadeTarget() { const N = inputMode() !== 'mouse' && virt.nade; /* touch drag or the pad's right stick with LT held (controller pass) */ if (N) return player.position.clone().add(new THREE.Vector3(Math.sin(N.a), 0, Math.cos(N.a)).multiplyScalar(1.5 + 7.5 * N.m)).setY(0.05); // touch: dragged off GRANAAT, 1.5-9 m along the drag (gameplay audit R11)
    const d = aim.clone().sub(player.position).setY(0), L = Math.min(9, Math.max(1.5, d.length())); return player.position.clone().add(d.setLength(L)).setY(0.05); }
  function throwNade() {
    if (VISIT || goldOn()) return;
    const k = nadeSel(); if (!(state.nades[k] > 0) || P.dead || P.nadeT > 0) return;
    state.nades[k]--; P.nadeT = 0.6;
    const t = nadeTarget(), T = 0.75, y0 = 1.3, g = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), lam({ color: NADE_COL[k] }));
    g.position.set(player.position.x, y0, player.position.z); root.add(g);
    nades.push({ g, k, vx: (t.x - g.position.x) / T, vz: (t.z - g.position.z) / T, vy: (-y0 + 0.5 * 14 * T * T) / T, t: 0, fuse: k === 'smoke' ? 1.0 : 1.4 });
    sfx('throw'); popup(player.position, NADES[k].name + '!', '#ffd36b'); hud();
  }
  function updateNades(dt) {
    if (P.nadeT > 0) P.nadeT -= dt;
    nadeRing.visible = M.active && held.nade && !P.dead; if (nadeRing.visible) { if (nadeRing.parent !== root) root.add(nadeRing); nadeRing.position.copy(nadeTarget()); }
    for (let i = nades.length - 1; i >= 0; i--) {
      const n = nades[i], p = n.g.position; n.t += dt;
      const nx = p.x + n.vx * dt, nz = p.z + n.vz * dt;
      if (isBlock(cellAt(nx, p.z)) || cellAt(nx, p.z) === '#') { n.vx *= -0.35; sfx('thud'); } else p.x = nx;
      if (isBlock(cellAt(p.x, nz)) || cellAt(p.x, nz) === '#') { n.vz *= -0.35; sfx('thud'); } else p.z = nz;
      if (cellAt(p.x, p.z) === '%') breakGlass(Math.floor(p.x - OX) + ',' + Math.floor(p.z - Z0));
      n.vy -= 14 * dt; p.y += n.vy * dt; if (p.y < 0.09) { p.y = 0.09; n.vy *= -0.3; n.vx *= 0.55; n.vz *= 0.55; }
      if (n.t >= n.fuse) { root.remove(n.g); nades.splice(i, 1); detonate(n.k, p.clone().setY(0)); }
    }
    for (let i = clouds.length - 1; i >= 0; i--) { const c = clouds[i]; c.t += dt; const k = c.t / c.life; c.m.material.opacity = Math.min(0.85, c.t * 2) * (k > 0.75 ? (1 - k) * 4 : 1); c.m.position.y = 0.9 + Math.sin(c.t * 0.7 + c.ph) * 0.1; c.m.rotation.y += dt * 0.1; if (k >= 1) { root.remove(c.m); clouds.splice(i, 1); } }
  }
  const clouds = [];
  function detonate(k, at) {
    const N = NADES[k];
    if (k === 'he') { blast(at, N.r, 'Too close to your own grenade.'); alertNoise(at, 22); return; }
    if (k === 'smoke') {
      smokeAt(at.x - OX, at.z - Z0, N.r, N.secs); sfx('glass'); alertNoise(at, 4);
      for (let j = 0; j < 9; j++) { const a = j * 0.7, r = j ? 1.6 + Math.random() : 0, m = new THREE.Mesh(new THREE.SphereGeometry(1.4 + Math.random() * 0.6, 10, 8), new THREE.MeshLambertMaterial({ color: 0xb8bcc4, transparent: true, opacity: 0, depthWrite: false }));
        m.position.set(at.x + Math.cos(a) * r, 0.9, at.z + Math.sin(a) * r); m.scale.y = 0.75; root.add(m); clouds.push({ m, t: 0, life: N.secs, ph: j }); }
      return;
    }
    // flashbang
    muzzle(at, 12); flashT = 0.4; shake(0.3); sfx('boom'); alertNoise(at, 12); popup(at, 'FLASH!', '#ffffff', true);
    const pd = player.position.distanceTo(at); if (pd < 9 && los(player.position, at)) { FX.flash = Math.max(FX.flash, pd < 4 ? 1 : 0.6); FX.flashC = '255,255,255'; }
    for (const e of enemies) { const f = e.userData.foe; if (!f.alive || !e.visible || f.down > 0) continue;
      const d = e.position.distanceTo(at); if (d > N.r || !los(e.position, at)) continue;
      const dir = [(e.position.x - at.x) / (d || 1) * 0.1, (e.position.z - at.z) / (d || 1) * 0.1];
      if (f.boss) { stagger(e, dir); f.cd = Math.max(f.cd, 2.5); f.react = Math.max(f.react, 2.5); }
      else { knockdown(e, dir); f.down = 3.8; f.vx = f.vz = 0; say(e.userData.bubble, ['MIJN OGEN!', 'IK ZIE NIKS!', 'Wat was DAT?!'][Math.floor(Math.random() * 3)], '#ffffff'); }
      popup(e.position, 'BLINDED!', '#ffffff');
    }
  }
  function plateTick(dt) {
    if (!(P.plateT > 0)) return; P.plateT -= dt;
    if (P.plateT <= 0) { P.plateT = 0; if (state.spares > 0 && P.armor < ARMOUR.carrier.plates) { state.spares--; P.armor++; sfx('vest'); popup(player.position, 'PLATE IN! ' + P.armor + '/' + ARMOUR.carrier.plates, '#ffd36b'); } hud(); }
  }
  function startPlate() {
    if (P.armourT !== 'carrier') { popup(player.position, 'NO PLATE CARRIER', '#e46a4c'); return; }
    if (P.armor >= ARMOUR.carrier.plates) { popup(player.position, 'CARRIER FULL', '#e9d8b8'); return; }
    if (!(state.spares > 0)) { popup(player.position, 'NO SPARE PLATES', '#e46a4c'); return; }
    if (!(P.plateT > 0)) { P.plateT = 1.0; hud(); }
  }
  // night vision: a green, grainy, brighter view (CSS filter on the game canvas), for the night missions to come
  const NV = { on: false };
  function setNV(on) { NV.on = !!on && !!state.gear.nvg && M.active; if (ctx.canvas) ctx.canvas.style.filter = NV.on ? 'grayscale(1) brightness(2.1) contrast(1.15) sepia(1) hue-rotate(58deg) saturate(2.6)' : ''; hud(); }
  // ================================================================== THE RUSSIAN'S COUNTER (js/gunshop.js calls these; Neon Vice kitReceive / kitSell)
  // a purchase goes into your kit when there is room, otherwise into the kluis: 'kit' | 'kluis' | false (both full)
  function receive(id) {
    const it = { id, ammo: isGun(id) ? WD[id].mag : ARMOUR[id] ? (ARMOUR[id].empty ? 0 : ARMOUR[id].plates) : 0 }; // (the helmet: ammo 0)
    if (isGun(id) && WD[id].cal) state.pool[WD[id].cal] = Math.min(capOf(WD[id].cal), (state.pool[WD[id].cal] | 0) + (WD[id].spare || 0)); // a box of rounds comes with the gun
    if (fitsLoadout(id)) { addToLoadout(it); hud(); return 'kit'; }
    if (state.stash.length >= STASH_CAP) return false;
    state.stash.push(it); hud(); return 'kluis';
  }
  function onBuy(id) { return receive(id); } // old name, kept for main.js callers
  // everything you own that The Russian buys: [{ key, id, where, plates }]
  function sellables() {
    const L = state.loadout, out = [];
    L.guns.forEach((g, i) => { if (g) out.push({ key: 'g' + i, id: g.id, where: 'kit' }); });
    if (L.melee) out.push({ key: 'melee', id: L.melee, where: 'kit' });
    if (armourOf(L)) out.push({ key: 'arm', id: armourOf(L), where: 'kit', plates: L.vest });
    if (L.helmet) out.push({ key: 'helm', id: 'helmet', where: 'kit' });
    state.stash.forEach((it, i) => out.push({ key: 's' + i, id: it.id, where: 'kluis', plates: ARMOUR[it.id] ? it.ammo : 0 }));
    return out;
  }
  function sellKey(key) {
    const L = state.loadout;
    if (key[0] === 'g') { const i = +key[1], g = L.guns[i]; if (!g) return null; L.guns[i] = null; const c = WD[g.id].cal; if (c) state.pool[c] = Math.min(capOf(c), (state.pool[c] | 0) + (g.ammo | 0)); return g.id; }
    if (key === 'melee') { const id = L.melee; L.melee = null; return id; }
    if (key === 'arm') { const id = armourOf(L); L.vest = 0; L.armour = null; return id; }
    if (key === 'helm') { if (!L.helmet) return null; L.helmet = false; return 'helmet'; }
    if (key[0] === 's') { const it = state.stash.splice(+key.slice(1), 1)[0]; return it ? it.id : null; }
    return null;
  }
  const armour = () => ({ type: armourOf(state.loadout), plates: state.loadout.vest | 0 });
  function setArmour(type, plates) { state.loadout.armour = type; state.loadout.vest = plates; hud(); }
  function swapGuns() { const L = state.loadout; L.guns = [L.guns[1], L.guns[0]]; }
  function ownCals() { const L = state.loadout, o = []; for (const g of [...L.guns, ...state.stash]) { const c = g && WD[g.id] && WD[g.id].cal; if (c && !o.includes(c)) o.push(c); } return o; }
  function setMod(k) { state.mods[k] = 1; applyMods(); meshOf = null; if (M.active) syncHeld(); }
  // ================================================================== ARRIVAL (Neon Vice: every mission opens with you pulling up)
  // The Oofmobiel drives in along the street, parks out front, Eddy climbs out and walks to the door. E / Space / click skips it.
let VISIT = null; // VISIT: Eddy walks into a joint of his own in free roam (js/zaak.js): the same level the raid is fought in, nobody to fight, the owner and his customers inside
let STREET = null; // STREET: the raid is fought in the district street itself (js/wijk.js lines the district up with the level)
  let ARR = null, ONFOOT = false; // ONFOOT: the raid began at the joint's door in the open world (js/roam.js, js/wijk.js), so Eddy is already there
  const lbCss = document.createElement('style'); lbCss.textContent = `
    #nvLbT,#nvLbB{position:fixed;left:0;right:0;height:0;background:#000;z-index:7;transition:height .35s;pointer-events:none;overflow:hidden}
    #nvLbT{top:0}#nvLbB{bottom:0;display:flex;align-items:center;justify-content:flex-end;padding:0 22px;box-sizing:border-box}
    #nvLbT.on,#nvLbB.on{height:11vh}
    #nvLbB span{font:10px 'Press Start 2P',monospace;color:#c9ae86;animation:nvblink 1.1s steps(2) infinite}
    #nvLbT span{display:block;padding:3.5vh 22px 0;font:clamp(12px,2.2vw,18px) 'Press Start 2P',monospace;color:#e8a33d;text-shadow:2px 2px 0 #7a2e1a}
    @keyframes nvblink{50%{opacity:.25}}`;
  document.head.appendChild(lbCss);
  const lbTop = mk('nvLbT'), lbBot = mk('nvLbB');
  // ---- the joint intro (feel pass 2026-11-27): first raid on a joint = a slow look over the building, the dossier card and a
  // phone call (js/levels/intros.js); later visits and remixes get the card alone while the van pulls up. Seen: state.introSeen[id].
  // On a phone held sideways the card moves right and the call box left (body.introOn); upright the card spans the top.
  const introCss = document.createElement('style'); introCss.textContent = INTRO_CSS; document.head.appendChild(introCss);
  const introEl = mk('nvIntro');
  introEl.addEventListener('pointerdown', (e) => { if (e.target.closest('[data-skip]')) { e.preventDefault(); e.stopPropagation(); skipIntro(); } });
  const BOSS_SVG = '<svg viewBox="0 0 46 46"><circle cx="23" cy="17" r="8.5" fill="rgba(0,0,0,.75)"/><path d="M7 46c1-11 7-16 16-16s15 5 16 16z" fill="rgba(0,0,0,.75)"/><text x="23" y="21" text-anchor="middle" font-size="11" font-weight="900" fill="#fff" font-family="Rubik,Arial">?</text></svg>';
  function introCard(id, compact) {
    const I = INTROS[id], C = CREWS[isKroon(LV.looksKey) ? LV.looksKey : I.crew]; introEl.style.setProperty('--crew', C.col);
    const sub = REMIX ? `${REMIX.retake ? 'RETAKE' : REMIX.daily ? 'DAILY CHALLENGE' : 'REMIX'} · ${REMIX.m.name}` : I.area || C.area;
    introEl.innerHTML = `<div class="tag">DOSSIER · ${C.name.toUpperCase()}</div><div class="nm">${LV.text.banner[0]}</div><div class="ar">${sub}</div>` +
      `<div class="boss">${BOSS_SVG}<div><b>${I.boss}</b><span>${I.role}</span></div></div>` +
      `<div class="row"><i>INSIDE</i><p>${I.inside}</p></div><div class="row st"><i>AT STAKE</i><p>${REMIX && compact ? facTip(REMIX.m.line, LV.factionName) : I.stake}</p></div>` +
      `<button class="skip" data-skip>${inputMode() === 'touch' ? '' : glyph('Escape') + ' · '}OVERSLAAN ▸▸</button>`;
    introEl.className = compact ? 'compact' : ''; void introEl.offsetWidth; introEl.classList.add('on'); document.body.classList.toggle('introOn', !compact);
  }
  function hideIntro() { introEl.classList.remove('on'); document.body.classList.remove('introOn'); }
  const markSeen = (id) => { state.introSeen = state.introSeen || {}; state.introSeen[id] = 1; };
  function skipIntro() { if (!ARR) { hideIntro(); return; } if (ARR.ph === 'intro') markSeen(LV.id); endArrive(); }
  // the establishing look: from the street side, high, drifting slowly along the front of the joint
  function introCam(t) {
    const cx = OX + W / 2, cz = -H / 2, s = Math.max(-0.5, Math.min(0.5, -0.5 + t / 16)), x = cx + s * W * 0.55;
    const up = Math.max(13, H * 0.85 + 4), back = 9 + H * 0.2;
    return { pos: new THREE.Vector3(x, up, back), look: new THREE.Vector3(x * 0.4 + cx * 0.6, 0, cz * 0.75) };
  }
  function driveSound() { beep(70, 2.3, 'sawtooth', 0.04); beep(46, 2.3, 'square', 0.03); setTimeout(() => { if (ARR && ARR.ph === 'drive') beep(1900, 0.3, 'triangle', 0.015); }, 2050); }
  
  function letterbox(on) {
    lbTop.innerHTML = `<span>${LV.text.area}</span>`; lbBot.innerHTML = `<span>${glyph('skip')} · OVERSLAAN</span>`;
    lbTop.className = lbBot.className = on ? 'on' : '';
    hudEl.style.opacity = scoreEl.style.opacity = on ? 0 : 1; $('objective').style.opacity = on ? 0 : 1; mapEl.style.opacity = on ? 0 : 0.9; if (!on) setTimeout(hud, 0);
  }
  function startArrive(then) {
    const I = !HEIST && !DEF && INTROS[LV.id], full = !!I && !REMIX && !ownsLevel(LV.id) && !(state.introSeen && state.introSeen[LV.id]) && !!ctx.dialogue;
    ARR = { ph: full ? 'intro' : 'drive', t: 0, t0: performance.now(), x0: OX + LV.van.from, then }; // skipping goes by wall time (t restarts every phase)
    van.position.set(ARR.x0, 0, van.position.z); player.visible = false; letterbox(true); M.snap = true;
    if (HEIST && HEIST.truck) { endArrive(); sfx('door'); return; } // De Grote Kraak: he rode in between the tulips
    if (ONFOOT && !full) { // on foot: straight in, the Oofmobiel is already parked round the corner; the dossier stays up a moment
      const p0 = STREET && STREET.p0, r0 = STREET && STREET.r0; endArrive(); sfx('door');
      if (STREET && STREET.d) { // no cut: Eddy stands where he stood (the district moved with him), the camera eases over to the raid view
        const q = { x: p0.x + STREET.d.dx, z: p0.z + STREET.d.dz }, R = 0.45;
        if (!ctx.solids.some((s) => !s.off && q.x > s.minx - R && q.x < s.maxx + R && q.z > s.minz - R && q.z < s.maxz + R)) { player.position.set(q.x, 0, q.z); player.rotation.y = r0; P.last.copy(player.position); }
        M.snap = false; }
      if (I && !VISIT) { introCard(LV.id, true); setTimeout(() => { if (!ARR) hideIntro(); }, 3200); } return; }
    if (I) setTimeout(() => { if (ARR && M.active) introCard(LV.id, !full); }, full ? 350 : 150);
    if (full) lbBot.innerHTML = `<span>${inputMode() === 'touch' ? '' : glyph('Escape') + ' · OVERSLAAN'}</span>`; // E / Space now turn the call's lines
    if (!full) driveSound();
  }
  function endArrive() {
    if (!ARR) return; const then = ARR.then, wasIntro = ARR.ph === 'intro'; ARR = null;
    hideIntro(); if (wasIntro && state.inDialogue && ctx.dialogue) ctx.dialogue([], null); // skipped mid-call: close the call box
    van.position.set(VAN_PARK, 0, van.position.z); player.visible = true;
    player.position.copy(START()); player.rotation.y = Math.PI; P.last.copy(player.position); P.vx = P.vz = 0;
    letterbox(false); M.snap = true; if (then) then();
  }
  // where the camera goes once the loading card lifts: the van parked and Eddy at the start. transit's wide warm-up draws from
  // these too, so the drive-in doesn't upload and compile what it pans onto (~33 geometries, 10 textures, 3 programs in
  // the first 12 frames after the lift in kroketkade: q2's slow frames 4-6) in full view (playtest 2026-12-12 R6)
  M.warmPoses = (zoom) => { if (!M.active || !ARR) return []; const v = new THREE.Vector3(VAN_PARK, 0.8, van.position.z), e = START(), l = e.clone().setY(0.8);
    return [{ pos: v.clone().add(new THREE.Vector3(0, 12 * zoom, 8 * zoom)), look: v }, { pos: l.clone().add(new THREE.Vector3(0, 17 * zoom, 3.6 * zoom)), look: l, eddy: e }]; };
  function cancelArrive() { if (ARR) { ARR.then = null; endArrive(); } }
  function updateArrive(dt) {
    const A = ARR; A.t += dt;
    if (bannerT > 0) { bannerT -= dt; if (bannerT <= 0) bannerEl.style.opacity = 0; }
    if (A.ph === 'intro') { // the dossier is up; the call starts once the camera has settled, the van rolls in when it ends
      if (!A.called && A.t > 0.9) { A.called = true; ctx.dialogue((ONFOOT && INTROS[LV.id].callIn) || INTROS[LV.id].call, () => { if (ARR !== A || A.ph !== 'intro') return; markSeen(LV.id); if (ONFOOT) { endArrive(); sfx('door'); return; } hideIntro(); A.ph = 'drive'; A.t = 0; driveSound(); lbBot.innerHTML = `<span>${glyph('skip')} · OVERSLAAN</span>`; }); }
      return; }
    if (A.ph === 'drive') {
      const u = Math.min(1, A.t / 2.4), e = 1 - Math.pow(1 - u, 3);
      van.position.x = A.x0 + (VAN_PARK - A.x0) * e; van.position.y = Math.abs(Math.sin(A.t * 17)) * 0.035 * (1 - u);
      van.rotation.z = (1 - u) * 0.015 * Math.sin(A.t * 9);
      if (u >= 1) { A.ph = 'park'; A.t = 0; van.position.y = 0; van.rotation.z = 0; beep(415, 0.12, 'square', 0.03); setTimeout(() => beep(349, 0.16, 'square', 0.03), 130); } // a little Oof-Oof
    } else if (A.ph === 'park') {
      if (A.t > 0.45) { A.ph = 'out'; A.t = 0; player.visible = true; player.position.set(OX + LV.van.exit[0], 0, LV.van.exit[1]); player.rotation.y = Math.PI; sfx('door'); }
    } else {
      if (!A.route) A.route = arrivePath(player.position, START());
      while (A.route.length > 1 && player.position.distanceTo(A.route[0]) < 0.15) A.route.shift();
      const d = A.route[0].clone().sub(player.position); d.y = 0; const L2 = d.length();
      if (L2 > 0.05) { const st = Math.min(L2, 2.6 * dt); player.rotation.y = Math.atan2(d.x, d.z); player.position.addScaledVector(d.normalize(), st); animate(player, 2.6, dt); }
      if ((A.route.length === 1 && L2 <= 0.05) || A.t > 6) endArrive();
    }
  }
  // the walk from the van door to the start point goes around crates, bikes and lamp posts (any solid), not through them:
  // a breadth-first search on a 0.25 m grid with the player's radius, then cut down to the corners that matter
  function arrivePath(a, b) {
    const R = 0.42, S = 0.25, pad = 5;
    const x0 = Math.min(a.x, b.x) - pad, z0 = Math.min(a.z, b.z) - pad, nx = Math.ceil((Math.abs(a.x - b.x) + pad * 2) / S) + 1, nz = Math.ceil((Math.abs(a.z - b.z) + pad * 2) / S) + 1;
    const near = ctx.solids.filter((q) => !q.off && q.maxx > x0 - R && q.minx < x0 + nx * S + R && q.maxz > z0 - R && q.minz < z0 + nz * S + R);
    const hit = (px, pz) => near.some((q) => px > q.minx - R && px < q.maxx + R && pz > q.minz - R && pz < q.maxz + R);
    const clear = (p, q) => { const n = Math.ceil(Math.hypot(q.x - p.x, q.z - p.z) / 0.1); for (let i = 1; i <= n; i++) if (hit(p.x + (q.x - p.x) * i / n, p.z + (q.z - p.z) * i / n)) return false; return true; };
    const end = new THREE.Vector3(b.x, 0, b.z);
    if (clear(a, end)) return [end];
    const id = (i, k) => k * nx + i, ci = (x) => Math.round((x - x0) / S), ck = (z) => Math.round((z - z0) / S);
    const s0 = id(ci(a.x), ck(a.z)), g = id(ci(b.x), ck(b.z)), prev = new Int32Array(nx * nz).fill(-1), q = new Int32Array(nx * nz); let h = 0, t = 0;
    const blocked = new Uint8Array(nx * nz); for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) blocked[id(i, k)] = hit(x0 + i * S, z0 + k * S) ? 1 : 0;
    q[t++] = s0; prev[s0] = s0;
    while (h < t) { const c = q[h++]; if (c === g) break; const i = c % nx, k = (c / nx) | 0;
      for (const [di, dk] of NB) { const ni = i + di, nk = k + dk, n = id(ni, nk); if (ni < 0 || nk < 0 || ni >= nx || nk >= nz || prev[n] !== -1) continue;
        if (blocked[n] && n !== g) continue; if (di && dk && (blocked[id(i + di, k)] || blocked[id(i, k + dk)])) continue; prev[n] = c; q[t++] = n; } }
    if (prev[g] === -1) return [end]; // no way round: walk straight (the old behaviour) and let the timeout place him
    const pts = []; for (let c = g; c !== s0; c = prev[c]) pts.push(new THREE.Vector3(x0 + (c % nx) * S, 0, z0 + ((c / nx) | 0) * S)); pts.reverse(); pts[pts.length - 1] = end;
    const out = []; let from = a.clone(), j = 0;
    while (j < pts.length) { let far = j; for (let m = pts.length - 1; m > j; m--) if (clear(from, pts[m])) { far = m; break; } out.push(pts[far]); from = pts[far]; j = far + 1; }
    return out;
  }

  // ================================================================== DE KLUIS (stash at the warehouse: store and swap gear between missions)
  const kluis = new THREE.Group(); kluis.position.set(6.77, 0, -16.65); scene.add(kluis); // in Eddy's room: Het Hok at first, then the house he lives in (js/woning.js places it through M.placeKluis)
  { const g = lam({ color: 0x4a6a3a }), d = lam({ color: 0x2a3a22 });
    box(0.6, 2.0, 1.2, g, 0, 1.0, 0, kluis); box(0.03, 1.8, 0.03, d, -0.31, 1.0, 0, kluis);
    for (const z of [-0.3, 0.3]) { box(0.03, 0.12, 0.08, lam({ color: 0xc8c8c8 }), -0.32, 1.05, z * 0.25, kluis); for (let k = 0; k < 4; k++) box(0.02, 0.03, 0.3, d, -0.31, 1.65 - k * 0.07, z, kluis); }
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.24), lam({ map: signTex([{ t: 'KLUIS', size: 72 }], '#ffd36b', '#2a1a12', 256, 64) }));
    sign.rotation.y = -Math.PI / 2; sign.position.set(-0.32, 2.15, 0); kluis.add(sign); }
  const kluisSol = solid(6.42, 7.12, -17.3, -16.0), kluisAt = new THREE.Vector3(5.9, 0, -16.65);
  M.placeKluis = (x, z) => { kluis.position.set(x, 0, z); Object.assign(kluisSol, { minx: x - 0.35, maxx: x + 0.35, minz: z - 0.65, maxz: z + 0.65 }); kluisAt.set(x - 0.85, 0, z); };
  addInteract({ obj: kluis, pos: () => kluisAt, r: 1.5, enabled: () => !M.active && state.step !== 'talk', label: () => `Kluis · inventory and rugzak (${state.stash.length}/${STASH_CAP})`, act: () => openStash() });
  function openStash(msg) { openInv('kluis', msg); } // the kluis in Eddy's room: the same inventory screen (js/kitscreen.js)
  // level checks: every door has free floor on both sides, and every Lampas and crate can be reached from the front door
  function validate() {
    const issues = [];
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) if (G[z][x] === 'D') {
      const horiz = (x > 0 && G[z][x - 1] === 'D') || (x < W - 1 && G[z][x + 1] === 'D');
      for (const [ax, az] of horiz ? [[x, z - 1], [x, z + 1]] : [[x - 1, z], [x + 1, z]]) if (!walkable(ax, az)) issues.push(`door ${x},${z} blocked at ${ax},${az}`);
    }
    for (const d of doors) for (const sd of [1, -1]) { const a = sweep(d.hx, d.hz, d.base, d.len, sd, 0, Math.PI / 2 - 0.05);
      if (a < Math.PI / 2 - 0.1) issues.push(`door ${Math.floor(d.hx - OX)},${Math.floor(d.hz - Z0)} swings into furniture at ${Math.round(a * 57.3)}°`); }
    const start = L(LV.validateFrom[0], LV.validateFrom[1]);
    for (const e of enemies) { const [x, z] = e.userData.foe.spawn; if (isBlock(G[Math.floor(z)][Math.floor(x)])) issues.push(`spawn ${x},${z} inside furniture`); else if (!path(start, L(x, z))) issues.push(`spawn ${x},${z} unreachable`); }
    for (const [x, z] of LV.loot) if (!path(start, L(x, z))) issues.push(`loot ${x},${z} unreachable`);
    return issues;
  }
  Object.defineProperty(M, 'defend', { get: () => (DEF ? { ...DEF, wave: DS.wave, nextT: DS.nextT, pending: DS.pending.length, lost: DS.lost, naks: DS.naks.length, over: DS.over } : null), enumerable: true });
  Object.defineProperty(M, 'carryK', { get: () => (goldOn() ? GOLD_V : HEIST && HS.bag.includes('doek') ? DOEK_V : 1), enumerable: true }); // js/main.js: how fast he walks
  Object.defineProperty(M, 'heist', { get: () => (HEIST ? { ...HEIST, ...HS } : null), enumerable: true });
  Object.defineProperty(M, 'touchKit', { get: () => { // what the touch buttons offer right now (js/input.js)
    if (!M.active) return null; const have = NADE_ORDER.filter((k) => state.nades[k] > 0);
    return { nades: have.reduce((n, k) => n + state.nades[k], 0), nade: have.length ? NADES[nadeSel()].name : '', types: have.length, plate: P.armourT === 'carrier' && state.spares > 0 && P.armor < ARMOUR.carrier.plates && !(P.plateT > 0), park: !!(PK.on && !PK.paid) }; // park: the pad's B pays by app (js/input.js)
  }, enumerable: true });
  Object.defineProperty(M, 'nvOK', { get: () => !!(M.active && ((HEIST && HEIST.nv) || state.gear.nvg)), enumerable: true });
  Object.assign(M, { enter, exit, update, street, melee, meleeAim, threat: () => Math.max(0, threatK), cameraFor, hitstop, onBuy, frozen: () => P.dead || R.results || !!ARR, siegeDown: () => M.active && P.dead && (DEF ? !DS.over : homeOk()), /* any death screen with a way out owns Esc (input.js), not only a siege's */ arriving: () => !!ARR, aiming: () => M.active, invOpen: () => invOpen, openInv, closeInv,
    enemies, items, doors, glass, barrels, P, R, lootCrates, OX, L, G, resetFloor, hud, validate, LEVELS, buildLevel, ownsLevel, setOwned, migrateLevels,
    canRestart: () => M.active && !!LV && !DEF && !HEIST && (!!REMIX || !ownsLevel(LV.id)), levelName: () => (LV ? LV.name : ''),
    _hit: (e) => killEnemy(e, 'maboota', [0, 1]), _hurt: (c) => hurtPlayer([0, 1], c || 'makarov'), _knock: (e) => knockdown(e, [0, 1]), _attack: attack, _grab: grab, _select: selectSlot, FOE_TYPES, _wristLock: wristLock, _tryDodge: tryDodge, endArrive, arriving: () => !!ARR, openStash, equipFromBag, unequip, slotOf, openInv, migrateKit, owns, canBuy, kitSummary, commitKit, _cycle: cycleSlot, _putInHand: putInHand, _explode: explode, _breakGlass: breakGlass, _fire: (a, id) => fireGun(player.position, a, id || 'makarov', true, false), _reload: reloadInput, _strip: stripAmmo, shift, WD, _P: () => P, NV, setNV, receive, sellables, sellKey, armour, setArmour, swapGuns, ownCals, setMod, hasMod, capOf, armourOf, STASH_CAP });
  Object.defineProperty(M, 'van', { get: () => van, enumerable: true });
  // test hooks: where the Lampas stand, and a forced clear (results screen) for remix/best-score checks
  M.attackLabel = () => (!M.active || P.dead ? '' : nearestDowned() && !(gunOut() && P.held.ammo <= 0) ? 'AFMAKEN' : gunOut() ? (P.held.ammo > 0 ? 'SCHIET' : 'GOOI') : 'SLAAN'); // the touch SLAAN button says what it does (js/main.js touchLabels)
  M.spec = SPX; // test hook: mix (guns after the swaps), list (specialists), bottles, patches, debugLob(i, x, z)
  M.debugArm = (i, id) => { enemies[i].userData.foe.weapon = id; setFoeWeapon(enemies[i], id); }; M.debugDrop = (id, x, z) => dropItem(id, new THREE.Vector3(x, 0, z)); M.debugKnock = (i, dir) => knockdown(enemies[i], dir || [0, 1]); M.debugFlinch = (i, dir) => flinch(enemies[i], dir || [0, 1], 1); M.debugKill = (i, type, dir) => killEnemy(enemies[i], type || "pump", dir || [0, -1]); M.debugShots = (n, id = 'makarov') => { for (let i = 0; i < n; i++) fireGun(player.position, player.rotation.y + (Math.random() - 0.5) * 0.6, id, true, false); }; /* test hook: n real shots from Eddy */ M.debugGive = (id) => putInHand({ id, ammo: WD[id].mag || 8 }); M.debugP = () => P; M.debugLos = (a, b) => los(a, b); M.debugItems = () => items; /* a playtest bot's eyes */ M.debugPath = (a, b) => path(a, b); M.debugVan = () => van && [van.position.x, van.position.z];
  M.debugHurt = (cause = 'smg') => { P.invT = 0; hurtPlayer([0, 1], cause); return P.hp; }; M.debugDS = () => DS; M.debugAlarm = (n = 100) => heistAlarm(n, 'TEST'); /* a Nachtklus alarm now (R4 check);  test hooks: hurt Eddy; the live siege state */
  M.debugFoes = () => enemies.map((e) => { const f = e.userData.foe; return { alive: f.alive, x: +e.position.x.toFixed(1), z: +e.position.z.toFixed(1), r: +e.rotation.y.toFixed(2), mark: f.mark && f.mark.visible ? +f.mark.material.opacity.toFixed(2) : 0, w: f.weapon, d: +e.position.distanceTo(player.position).toFixed(1), st: f.state, down: +(f.down || 0).toFixed(1), daze: +(f.dazeT || 0).toFixed(1), hp: f.hp }; });
  M.debugPark = () => ({ on: PK.on, paid: PK.paid, how: PK.how, t: +PK.t.toFixed(1), scanAt: +PK.scanAt.toFixed(1), scanned: PK.scanned, clamped: PK.clamped, warden: !!PK.ws, setScan: (t) => { PK.scanAt = t; } });
  M.debugArr = () => ARR && { ph: ARR.ph, t: +ARR.t.toFixed(2), route: ARR.route && ARR.route.map((v) => [+(v.x - OX).toFixed(2), +v.z.toFixed(2)]) };
  M.debugDocs = () => (HS.docs || []).map((d) => ({ id: d.id, x: d.g.position.x, z: d.g.position.z, taken: d.taken }));
  M.debugLit = (x, z) => litAt({ x, z });
  M.debugVault = () => (levelVault ? levelVault() : 'open');
  M.debugGrid = () => ({ G, W, H, Z0, block: isBlock, loot: lootCrates }); // test hook: the floor and the crates, for a bot that sneaks (js/kraak.js balance)
  M.debugWave = () => ({ time: +R.time.toFixed(2), fired: WV.fired, arrived: WV.arrived, t: +WV.t.toFixed(1), pending: pendingN(), room: navRoom, arrow: arrow.visible, left: alive().length, cleared: R.cleared, results: R.results, flee: R.flee ? +R.flee.t.toFixed(1) : null, tasks: tasksLeft() });
  M.debugTasks = () => tasks.map((t) => ({ label: typeof t.label === 'function' ? t.label() : t.label, done: !!t.done, optional: !!t.optional, x: +t.pos.x.toFixed(1), z: +t.pos.z.toFixed(1) })); M._doTask = (i) => doTask(tasks[i]);
  M.shieldFoes = () => enemies.filter((e) => { const f = e.userData.foe; return f.shieldK && !f.paraSkip && (f.alive || f.pend || f.res); }).length; /* only trays that are in: not the crew roll's men at home (B2) */ M.SHIELD = SHIELD; // Shooki's tray-shield tip (R10, js/main.js)
  M.BOSS_HP = BOSS_HP; // for the TTK probe (R5)
  M.debugReinforce = (n = 3) => reinforce(n, player.position.x + 4, player.position.z); // test hook: a level's reserves arrive now (Couscouskade's boat)
  M.debugDie = () => { P.invT = 0; P.hp = 1; hurtPlayer(new THREE.Vector3(1, 0, 0), 'boom'); return P.dead; }; // the run skill's death-screen check
  M.debugClear = () => { for (const e of enemies) e.userData.foe.alive = false; R.score = R.score || 9000; results(); };
  buildLevel(spekbuurt); // Mission 1 is built up front (as before); other levels replace it when they're launched
  hud();
  Object.defineProperty(M, 'visit', { get: () => !!VISIT }); // true while Eddy is only visiting (js/zaak.js)
  return M;
}
