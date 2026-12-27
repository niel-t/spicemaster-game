// Two stations that take work off Eddy's hands (Tristan 2026-11-29). Both open with the story (economy.js MILESTONES) and are
// bought and staffed from the main PC: the station on the Equipment page, its Naknik at the Uitzendbureau.
//   · De reparatietafel (Act 2): a workbench in the shed with Werkplaats-chef Henk. Broken machines bought on Kaasplaats
//     go onto his table and come off it as good as new in 20 to 30 seconds (the clock runs on during a raid or a drive).
//     The repaired machine goes into the warehouse: sell it to a joint or back on Kaasplaats.
//   · Het inkoopbureau (halfway Act 2, in De Hal): a second computer with Willem de Inkoper. Every market day he orders
//     the spices for the blend the Naknikim mix (the Mengkamer choice), enough for the nights until the truck comes,
//     in the grade and up to the daily budget Eddy set, for a small wage and 5% on what he buys.
//   · De voorman (rank Kruidenhandelaar, playtest 2026-12-25): Ab picks the blends in the Mengkamer. Clients end up wanting seven blends
//     and the crew mixes two a night, so the same puzzle came back every morning (14 days in a late save: about W 85.000 a day with the
//     blends left alone, W 144.000 with a sensible pick every day). The picking itself is economy.js bestMix; the player can overrule
//     him for a night (any Mengkamer button) or switch him off.
// State: state.stations = { voorman: { hired, on, own } (own: the day the player picks himself), repair: { table, henk, q: [{ id, left }] }, 
//   inkoop: { pc, willem, on, grade, max, skip, log } }
//
// deps: THREE, scene, box, cyl, lam, solid, addInteract, makePerson, naknikLook, drawFace, animate, sit, faces, player,
//       state, econ, loods(), addMoney, toast, beep, dialogue, choice, openPC(tab), busy() (a mission or drive is on), save()

const fmt = (n) => 'W ' + Math.round(n).toLocaleString('nl-NL');
import { RANKS } from './economy.js';
import { M } from './schaal.js'; // (2026-12-06) bulk trade: fixed money x M
export const REPAIR_TABLE_COST = 1200 * M, INKOOP_PC_COST = 2000 * M, HENK_COST = 450 * M, WILLEM_COST = 450 * M, WAGE = 220, FEE = 0.05, AB_COST = 1500 * M, AB_WAGE = 600, AB_RANK = 2; // WAGE: a day, real money (was 40)
export const REPAIR_SECS = { snijder: 20, frituur: 22, oven: 25, grill: 30 };
const QUEUE = 3; // broken machines waiting on the table at most
export const HENK = 'Werkplaats-chef Henk', WILLEM = 'Willem de Inkoper', AB = 'Voorman Ab';
const WILLEM_BUDGETS = [5000, 20000, 60000, 150000]; // a day's spice budget: was 500-20.000, while three nights of spice for a 1.000 kg crew cost about W 45.000 (gameplay audit T12)
const HENK_LOOK = { skin: 0xe0b090, hair: 0x9a9a94, hs: 'buzz', hat: 'ballcap', hatC: 0x2a5aa8, shirt: 0x2a5aa8, body: 'fat', stache: true, scale: 0.7 };
const WILLEM_LOOK = { skin: 0xf0c8a8, hair: 0xd8b45a, hs: 'slick', hat: null, shirt: 0xf2ead8, body: 'normal', glasses: true, scale: 0.66 };
const AB_LOOK = { skin: 0xd89a78, hair: 0x5a3a22, hs: 'buzz', hat: 'ballcap', hatC: 0xf2c31a, shirt: 0xe8862c, body: 'stocky', stache: true, scale: 0.7 };
const AB_LINES = ['"Two pots, seven clients. I have had worse mornings."', '"Everybody wants Kip. Everybody gets Kip. But not every night."', '"I wrote it on the board. In chalk. Do not lean on the board."', '"You think it is spice. It is planning that smells nice."'];
const HENK_LINES = ['"Rust is just metal that gave up. I talk it round."', '"Bring me broken. I give you working. That is the deal."', '"Never trust a wiper motor. Mo taught me that, and he was right."', '"Thirty seconds for a grill. Twenty if you stop watching."'];
const WILLEM_LINES = ['"Paprika is up four percent. I am not worried. I am never worried."', '"I buy what the Naknikim need. Not one gram more."', '"Invoice, invoice, invoice. Lovely."', '"Express is for people who did not plan. We plan."'];
// where they stand (world coords): the bench at the back of the shed, between the racking and the kruidenmolen, in front of
// the kantoor's glass (moved 2.3 m west and 1.1 m forward when the kantoor became a room, 2026-12-06) (the old doner corner is the kruidenketel's); the desk in the west half of De Hal, clear of the pallet places,
// the dock, the forklift's aisle and the tent opening
const AB_SPOT = { x: -7.7, z: -10.4 }, BENCH = { x: -10.6, z: -15.4 }, DESK = { x: -9.3, z: -29.2 };

export function createStations(deps) {
  const { THREE, scene, box, cyl, lam, solid, state, econ } = deps;
  const machines = () => econ.MACHINES;
  const S = () => {
    const s = state.stations && typeof state.stations === 'object' ? state.stations : (state.stations = {});
    s.repair = s.repair || { table: false, henk: false, q: [] }; if (!Array.isArray(s.repair.q)) s.repair.q = [];
    s.inkoop = s.inkoop || { pc: false, willem: false, on: true, grade: 'std', max: 20000, skip: true, log: null };
    s.voorman = s.voorman || { hired: false, on: true, own: 0 };
    return s;
  };
  const V = () => S().voorman, abOpen = () => V().hired || econ.rank().i >= AB_RANK;
  const R = () => S().repair, K = () => S().inkoop;
  const repairOpen = () => econ.feat('repair'), inkoopOpen = () => econ.feat('inkoop');
  const hal = () => { const l = deps.loods(); return !!(l && l.has('hal')); };

  // ---------------------------------------------------------------- faces for the dialogue box and the hire cards
  function faceURL(look) { try { const cv = document.createElement('canvas'); cv.width = cv.height = 128; deps.drawFace(cv, look, 80); return cv.toDataURL(); } catch (e) { return null; } }
  const henkFace = faceURL(HENK_LOOK), willemFace = faceURL(WILLEM_LOOK), abFace = faceURL(AB_LOOK);
  if (deps.faces) { deps.faces[HENK] = henkFace; deps.faces[WILLEM] = willemFace; deps.faces[AB] = abFace; }
  const nakPerson = (look) => deps.makePerson({ ps2: deps.naknikLook(look), headKind: 'nak', shirt: look.shirt, front: 'nak', pants: 0x2a3a5a, shoes: 0x3a2a1a, belly: 0.8, skin: look.skin, scale: look.scale, rolled: true });

  // ---------------------------------------------------------------- the repair table
  const steel = lam({ color: 0xc8ccd2 }), dark = lam({ color: 0x3a3e44 }), wood = lam({ color: 0x8a6a42 }), red = lam({ color: 0xc8202a });
  const bench = new THREE.Group(); bench.position.set(BENCH.x, 0, BENCH.z); bench.rotation.y = Math.PI / 2; bench.visible = false; scene.add(bench); // long side east-west, Henk on the north side
  box(1.0, 0.07, 1.5, wood, 0, 0.9, 0, bench); // the top: thick old planks
  for (const [x, z] of [[-0.44, -0.68], [0.44, -0.68], [-0.44, 0.68], [0.44, 0.68]]) box(0.07, 0.9, 0.07, dark, x, 0.45, z, bench);
  box(0.9, 0.04, 1.4, dark, 0, 0.25, 0, bench); // the shelf under it
  box(0.5, 0.26, 0.3, red, 0.1, 0.4, -0.4, bench); box(0.52, 0.04, 0.32, dark, 0.1, 0.54, -0.4, bench); // a red toolbox on the shelf
  box(0.16, 0.14, 0.2, dark, -0.34, 1.0, 0.6, bench); box(0.04, 0.12, 0.26, steel, -0.25, 1.06, 0.6, bench); // the vice
  box(0.04, 0.03, 0.3, lam({ color: 0xe8b020 }), 0.3, 0.95, 0.55, bench); box(0.05, 0.05, 0.09, dark, 0.3, 0.96, 0.4, bench); // a hammer
  box(0.24, 0.02, 0.04, steel, 0.32, 0.945, -0.6, bench); // a spanner
  const lampPost = cyl(0.015, 0.015, 0.6, dark, -0.42, 1.2, -0.62, bench, 6); void lampPost;
  const lampHead = cyl(0.04, 0.11, 0.1, lam({ color: 0x2a6a3a }), -0.32, 1.48, -0.62, bench, 10); lampHead.rotation.z = -0.6;
  const lampLight = new THREE.PointLight(0xffd8a0, 0, 3.2); lampLight.position.set(-0.2, 1.3, -0.5); bench.add(lampLight);
  const benchSign = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.28), lam({ map: deps.signTex ? deps.signTex([{ t: 'REPARATIE', size: 40 }], '#2a5aa8', '#f4f2ec', 256, 64) : null, color: deps.signTex ? 0xffffff : 0x2a5aa8 }));
  benchSign.rotation.x = -Math.PI / 2; benchSign.position.set(BENCH.x, 0.035, BENCH.z + 0.75); benchSign.visible = false; scene.add(benchSign); // painted on the floor in front, like the other zones
  // the machine on the table (one mesh per type, shown while it is being fixed)
  const onTable = {};
  { const g = new THREE.Group(); box(0.36, 0.06, 0.36, steel, 0, 0.96, 0, g); box(0.36, 0.5, 0.05, steel, 0, 1.2, -0.16, g); cyl(0.02, 0.02, 0.5, steel, 0, 1.2, 0, g, 6); cyl(0.1, 0.12, 0.3, lam({ color: 0x8a4a2a }), 0, 1.14, 0, g, 10); onTable.grill = g; }
  { const g = new THREE.Group(); box(0.5, 0.36, 0.42, lam({ color: 0x4a4a4e }), 0, 1.11, 0, g); box(0.34, 0.16, 0.02, lam({ color: 0x1a1a1a }), 0, 1.12, 0.22, g); onTable.oven = g; }
  { const g = new THREE.Group(); box(0.4, 0.3, 0.36, steel, 0, 1.08, 0, g); box(0.26, 0.04, 0.24, lam({ color: 0xd8b040 }), 0, 1.24, 0, g); box(0.04, 0.04, 0.24, dark, 0, 1.3, 0.2, g); onTable.frituur = g; }
  { const g = new THREE.Group(); box(0.4, 0.12, 0.3, lam({ color: 0xe8e4dc }), 0, 1.0, 0, g); const d = cyl(0.14, 0.14, 0.02, steel, 0, 1.14, 0.02, g, 16); d.rotation.x = Math.PI / 2; onTable.snijder = g; }
  for (const [id, g] of Object.entries(onTable)) { g.visible = false; g.rotation.y = Math.PI / 2; g.scale.setScalar(1.35); g.position.y = -0.33; bench.add(g); g.userData.id = id; } // a bit bigger than life, so it reads from the camera
  // sparks: a few little quads that fly off the machine while Henk works
  const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffd060, transparent: true, depthWrite: false });
  const sparks = Array.from({ length: 14 }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.035, 0.035), sparkMat); m.visible = false; m.userData.v = new THREE.Vector3(); m.userData.life = 0; bench.add(m); return m; });
  // the progress bar over the table
  const barCv = document.createElement('canvas'); barCv.width = 256; barCv.height = 48;
  const barTex = new THREE.CanvasTexture(barCv); barTex.colorSpace = THREE.SRGBColorSpace;
  const bar = new THREE.Sprite(new THREE.SpriteMaterial({ map: barTex, depthTest: false, transparent: true })); bar.scale.set(1.5, 0.28, 1); bar.position.set(0, 1.85, 0); bar.visible = false; bar.renderOrder = 20; bench.add(bar);
  let barKey = '';
  function drawBar(name, k, wait) {
    const key = `${name}|${Math.round(k * 50)}|${wait}`; if (key === barKey) return; barKey = key;
    const g = barCv.getContext('2d'); g.clearRect(0, 0, 256, 48);
    g.fillStyle = 'rgba(20,24,30,0.82)'; g.beginPath(); g.roundRect(2, 2, 252, 44, 10); g.fill();
    g.fillStyle = '#3a3e44'; g.fillRect(12, 28, 232, 10); g.fillStyle = wait ? '#c8202a' : '#5ac85a'; g.fillRect(12, 28, 232 * k, 10);
    g.fillStyle = '#fff'; g.font = 'bold 16px sans-serif'; g.textAlign = 'center'; g.fillText(wait || `${name} · ${Math.round(k * 100)}%`, 128, 21);
    barTex.needsUpdate = true;
  }
  let benchSol = null;
  const henk = nakPerson(HENK_LOOK); henk.position.set(BENCH.x, 0, BENCH.z - 0.85); henk.rotation.y = 0; henk.visible = false; henk.userData.phase = 0;
  deps.addInteract({ obj: henk, pos: () => henk.position, r: 1.9, enabled: () => henk.visible && !deps.busy(), label: () => `Talk to ${HENK}`, act: talkHenk });
  deps.addInteract({ obj: bench, pos: () => new THREE.Vector3(BENCH.x, 0, BENCH.z), r: 1.5, enabled: () => bench.visible && !henk.visible && !deps.busy(), label: () => 'The repair table · hire Henk on the PC', act: () => deps.openPC('hire') });

  const secs = (id) => REPAIR_SECS[id] || 25;
  const brokenPrice = (id) => { const m = machines().find((x) => x.id === id); return Math.round(m.used * 0.3 / 10) * 10; };
  const ready = () => R().table && R().henk;
  function buy(id, el) { // econ.machinesBind: "Buy broken" goes onto Henk's table
    const r = R(), m = machines().find((x) => x.id === id), cost = brokenPrice(id);
    if (!ready()) return 'You need the repair table and Henk first.';
    if (r.q.length >= QUEUE) return `Henk has ${QUEUE} machines waiting already. Let him finish one.`;
    if (econ.machineCount() + r.q.length >= econ.mcap()) return `Your warehouses hold ${econ.mcap()} machines, the ones on Henk's table included. Sell one first.`;
    if (state.money < cost) return `Not enough Wilders (${fmt(cost)}).`;
    deps.addMoney(-cost, el); r.q.push({ id, left: secs(id), name: m.name }); deps.save(); return null;
  }
  let last = performance.now(), held = null, sparkT = 0, clankT = 0, saveT = 0;
  function tickRepair(dt) {
    const r = R(); if (!ready() || !r.q.length) { held = null; return; }
    const j = r.q[0];
    if (j.left > 0) { j.left = Math.max(0, j.left - dt); saveT += dt; if (saveT > 5) { saveT = 0; deps.save(); } }
    if (j.left > 0) return;
    if (econ.machineCount() >= econ.mcap()) { // done, but there's no room for it
      if (held !== j) { held = j; if (!deps.busy()) deps.toast(HENK.toUpperCase(), `"${j.name} is ready, boss. Where do I put it?" Your warehouses are full: sell a machine on Kaasplaats.`, 4); }
      return;
    }
    if (deps.busy()) return; // he waits to tell you until you're back
    r.q.shift(); held = null; const e = econ.ensure(); e.machines[j.id] = (e.machines[j.id] || 0) + 1;
    deps.toast('REPAIRED', `${HENK}: "${j.name}, good as new." It's in the warehouse: sell it to one of your joints, or on Kaasplaats.${r.q.length ? ` Next on the table: ${r.q[0].name}.` : ''}`, 4);
    deps.beep(880, 0.08, 'triangle', 0.05); setTimeout(() => deps.beep(1175, 0.12, 'triangle', 0.05), 110);
    deps.save();
  }
  function talkHenk() {
    const r = R(), j = r.q[0];
    deps.dialogue([[HENK, j ? (j.left > 0 ? `${j.name} on the table. ${Math.ceil(j.left)} seconds, boss. ${r.q.length > 1 ? `Then ${r.q.slice(1).map((x) => x.name).join(' and ')}.` : ''}` : `${j.name} is done, but the warehouse is full. Sell something.`) : `${HENK_LINES[Math.floor(Math.random() * HENK_LINES.length)]} Buy broken machines on Kaasplaats (your PC) and I fix them.`]]);
  }

  // ---------------------------------------------------------------- the inkoopbureau in De Hal
  const desk = new THREE.Group(); desk.position.set(DESK.x, 0, DESK.z); desk.rotation.y = Math.PI; desk.visible = false; scene.add(desk); // Willem on the south side, the screen towards the hall
  box(1.8, 0.05, 0.62, wood, 0, 0.76, 0, desk); for (const x of [-0.85, 0.85]) box(0.06, 0.76, 0.58, dark, x, 0.38, 0, desk);
  box(0.4, 0.6, 0.55, lam({ color: 0xd8d0b8 }), 0.6, 0.38, 0, desk); // a drawer block
  box(0.46, 0.38, 0.4, lam({ color: 0xd8d0b8 }), -0.15, 0.98, 0.05, desk); // the CRT
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.28), new THREE.MeshBasicMaterial({ map: deps.signTex ? deps.signTex([{ t: 'INKOOP', size: 44 }, { t: 'Kaasdows 95', size: 26 }], '#1a3a8a', '#f4f2ec', 256, 192) : null, color: deps.signTex ? 0xffffff : 0x1a3a8a }));
  scr.rotation.y = Math.PI; scr.position.set(-0.15, 0.99, -0.155); desk.add(scr);
  box(0.42, 0.03, 0.15, lam({ color: 0xd8d0b8 }), -0.15, 0.8, -0.2, desk); // keyboard
  box(0.18, 0.08, 0.12, lam({ color: 0x1a1a1a }), 0.45, 0.82, -0.05, desk); box(0.04, 0.05, 0.12, lam({ color: 0x1a1a1a }), 0.45, 0.88, -0.05, desk); // the phone
  for (let i = 0; i < 4; i++) box(0.24, 0.04, 0.32, lam({ color: [0xf4f2ec, 0xf2e6b8, 0xf4f2ec, 0xd8e8f4][i] }), 0.72, 0.8 + i * 0.04, 0.02, desk); // invoices
  const chair = new THREE.Group(); chair.position.set(0, 0, -0.75); desk.add(chair);
  box(0.46, 0.06, 0.44, lam({ color: 0x2a2a2c }), 0, 0.46, 0, chair); box(0.46, 0.5, 0.06, lam({ color: 0x2a2a2c }), 0, 0.74, -0.22, chair); cyl(0.03, 0.03, 0.42, dark, 0, 0.22, 0, chair, 6);
  { const s = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.3), lam({ map: deps.signTex ? deps.signTex([{ t: 'INKOOP', size: 40 }], '#1a3a8a', '#f4f2ec', 256, 56) : null, color: deps.signTex ? 0xffffff : 0x1a3a8a })); s.position.set(0, 1.9, 0.29); s.rotation.y = Math.PI; desk.add(s); }
  let deskSol = null;
  const willem = nakPerson(WILLEM_LOOK); willem.position.set(DESK.x, 0, DESK.z + 0.75); willem.rotation.y = Math.PI; willem.visible = false; willem.userData.phase = 0;
  try { deps.sit(willem, 0.5); } catch (e) { /* a figure without plain legs stands */ }
  deps.addInteract({ obj: desk, pos: () => new THREE.Vector3(DESK.x, 0, DESK.z + 1.3), r: 1.7, enabled: () => desk.visible && !deps.busy(), label: () => (willem.visible ? `${WILLEM}'s computer · what he buys` : 'The inkoop computer · hire Willem on the PC'), act: () => deps.openPC(willem.visible ? 'inkoop' : 'hire') });

  // ---------------------------------------------------------------- Voorman Ab, with his clipboard by the mixing table
  const ab = nakPerson(AB_LOOK); ab.position.set(AB_SPOT.x, 0, AB_SPOT.z); ab.rotation.y = Math.PI * 0.75; ab.visible = false; ab.userData.phase = 0; let abSol = null; scene.add(ab);
  { const b = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.32, 0.02), wood); b.position.set(0, -0.6, 0.12); b.rotation.x = -0.9; const s = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.26, 0.022), lam({ color: 0xf4f2ec })); s.position.y = -0.01; s.position.z = 0.003; b.add(s); const arm = ab.userData.arms && ab.userData.arms[0]; if (arm) arm.add(b); }
  const nm = (id) => (econ.BLENDS.find((x) => x.id === id) || { name: id }).name;
  const foreman = () => { const v = V(); return !!(v.hired && v.on && v.own !== econ.ensure().day); };
  const foremanOwn = () => { const v = V(); if (v.hired && v.on) v.own = econ.ensure().day; };
  const tonight = () => { const p = econ.mixPlan(econ.dayKg()).filter(([, kg]) => kg > 0); return p.length ? p.map(([b, kg]) => `${b.name} ${kg} kg`).join(', ').replace(/, ([^,]*)$/, ' and $1') : 'nothing yet: no spice on the shelves'; };
  deps.addInteract({ obj: ab, pos: () => ab.position, r: 1.7, enabled: () => ab.visible && !deps.busy(), label: () => `Talk to ${AB}`, act: () => {
    const v = V(), W = Object.entries(econ.wants()).sort((x, y) => y[1] - x[1]).slice(0, 3).map(([id, kg]) => `${nm(id)} ${kg} kg`).join(', ');
    deps.dialogue([[AB, AB_LINES[econ.ensure().day % AB_LINES.length]], [AB, foreman() ? `Tonight: ${tonight()}.${W ? ` They want ${W} tomorrow. What I leave out tonight, I do on another night.` : ''}` : v.on ? `Tonight you picked it yourself, boss: ${tonight()}. Tomorrow I pick again.` : 'You told me to keep my chalk in my pocket. So I do.']]);
  } });
  function foremanHTML() {
    const v = V(); if (!v.hired) return ''; const on = (y) => (y ? 'style="font-weight:bold;border-style:inset"' : ''), own = v.on && !foreman();
    return `<div class="well" style="margin-bottom:8px;overflow:hidden"><img src="${abFace}" style="float:left;width:44px;height:44px;margin:0 8px 2px 0;border:1px solid #808080"><b>${AB}</b> picks the blends: <button class="b95" data-ab="on" ${on(v.on)}>On</button> <button class="b95" data-ab="off" ${on(!v.on)}>Off</button><br>${!v.on ? 'You pick the blends yourself.' : own ? `Tonight is your own choice (<b>${tonight()}</b>). Tomorrow he picks again. <button class="b95" data-ab="on">Let him pick tonight too</button>` : `Tonight: <b>${tonight()}</b>. What clients want and he leaves out, he mixes on another night. Pick a blend below and tonight is yours.`}</div>`;
  }
  function foremanBind(body, rerender) { body.querySelectorAll('[data-ab]').forEach((b) => b.onclick = () => { const v = V(); v.on = b.dataset.ab === 'on'; v.own = 0; if (v.on) econ.foremanPick(); deps.save(); rerender(); }); }
  // "Wat nu?": worth hiring once the clients want more blends than one night can hold and he costs no more than a third of the money
  const foremanAdvice = () => (!V().hired && abOpen() && (state.money || 0) >= AB_COST * 3 && Object.values(econ.wants()).filter((k) => k > econ.dayKg() * 0.05).length >= 3 ? { name: AB, cost: AB_COST } : null);

  // what the Naknikim need for the blend they mix, for the nights until an order lands (ORDER_DAYS + 1)
  const have = (id) => econ.GRADES.reduce((a, g) => a + econ.stockOf(id, g.id), 0);
  const coming = (id) => econ.ensure().inbound.filter((o) => o.id === id).reduce((a, o) => a + o.kg, 0) + econ.dockIn().filter((o) => o.id === id).reduce((a, o) => a + o.kg, 0);
  // gameplay audit T12: he used to buy for tonight's blend only, so every other blend ran dry. Now he buys from the demand plan (econ.wants():
  // clients, key accounts, regulars): each blend's orders for those nights minus the bags on the shelf, scaled down to what the crew can mix.
  function plan() {
    const nights = econ.ORDER_DAYS + 1, cap = Math.max(econ.dayKg(), econ.perNaknik()) * nights, out = {};
    for (const [bid, kg] of Object.entries(econ.wants ? econ.wants() : {})) { const b = econ.BLENDS.find((x) => x.id === bid); if (b && b.mix && econ.blendOpen(b)) out[bid] = Math.max(0, kg * nights - econ.blendOf(bid).kg); }
    const e = econ.ensure(); if (!Object.keys(out).length && e.order) out[e.order] = cap; // nobody orders yet: tonight's blend, as before
    const tot = Object.values(out).reduce((a, k) => a + k, 0), f = tot > cap ? cap / tot : 1;
    for (const k of Object.keys(out)) out[k] = Math.round(out[k] * f);
    return out;
  }
  function needs() {
    const p = plan(), want = {};
    for (const [bid, kg] of Object.entries(p)) for (const [id, w] of Object.entries(econ.BLENDS.find((x) => x.id === bid).mix)) want[id] = (want[id] || 0) + kg * w / 10;
    return Object.entries(want).map(([id, kg]) => { const wnt = Math.ceil(kg), short = Math.max(0, wnt - have(id) - coming(id)); return { id, want: wnt, short, g: econ.INGREDIENTS.find((x) => x.id === id) }; });
  }
  const planText = () => { const p = Object.entries(plan()).filter(([, kg]) => kg > 0); return p.length ? p.map(([bid, kg]) => `${econ.BLENDS.find((x) => x.id === bid).name} ${kg} kg`).join(', ') : 'nothing: the shelves cover the orders'; };
  function shop(why) { // Willem's morning round (or "order now"): buys the shortfall, cheapest grade first if the chosen one is locked
    const k = K(); if (!k.pc || !k.willem || !k.on) return null;
    const e = econ.ensure(), grade = econ.gradeLock(k.grade) ? 'std' : k.grade;
    const lines = []; let spent = 0, note = '';
    for (const n of needs()) {
      if (n.short <= 0) continue;
      const mult = econ.price(n.id, 'std') / n.g.base;
      if (k.skip && mult > 1.3 && have(n.id) + coming(n.id) >= n.want / (econ.ORDER_DAYS + 1)) { lines.push(`${n.g.name}: skipped, ${Math.round((mult - 1) * 100)}% over the normal price`); continue; }
      const unit = econ.price(n.id, grade), afford = Math.floor((Math.min(k.max - spent, state.money / (1 + FEE))) / unit);
      const kg = Math.min(n.short, afford); if (kg <= 0) { note = spent >= k.max ? 'the daily budget ran out' : 'not enough Wilders'; break; }
      const r = econ.buy(n.id, grade, kg, null, false);
      if (!r.ok) { lines.push(`${n.g.name}: ${r.why}`); continue; }
      spent += r.cost; lines.push(`${r.kg} kg ${n.g.name} (${econ.GRADES.find((g) => g.id === grade).name}) ${fmt(r.cost)}`);
    }
    const fee = Math.round(spent * FEE); if (fee) deps.addMoney(-Math.min(fee, Math.max(0, state.money)));
    k.log = { day: e.day, blend: planText(), lines, spent, fee, note, why: why || 'morning' };
    deps.save(); return k.log;
  }
  function inkoopLine() {
    const k = K(); if (!k.pc || !k.willem) return null;
    return `<b>${WILLEM}</b> ${k.on ? `buys the spices for the coming orders every morning (${econ.GRADES.find((g) => g.id === (econ.gradeLock(k.grade) ? 'std' : k.grade)).name}, up to ${fmt(k.max)} a day, ${Math.round(FEE * 100)}% fee).${k.log ? ` Last: day ${k.log.day}, ${k.log.spent ? fmt(k.log.spent) : 'nothing needed'}.` : ''}` : 'is switched off. You buy everything yourself.'} <small>Settings: the Inkoop program.</small>`;
  }
  function inkoopHTML() {
    const k = K(), e = econ.ensure(), grs = econ.GRADES.filter((g) => !econ.gradeLock(g.id));
    const on = (y) => (y ? 'style="font-weight:bold;border-style:inset"' : '');
    let h = `<div class="well" style="margin-bottom:8px"><img src="${willemFace}" style="float:left;width:56px;height:56px;margin:0 8px 4px 0;border:1px solid #808080"><b>${WILLEM}</b> · Inkoopbureau, De Hal<br>
      Every market day he orders the spice for what your clients, key accounts and regulars will want over the next ${econ.ORDER_DAYS + 1} nights, minus the bags on the shelf and no more than the crew can mix (now: <b>${planText()}</b>). Wage ${fmt(WAGE)} a market day + ${Math.round(FEE * 100)}% on what he buys.<br>
      <i>${WILLEM_LINES[e.day % WILLEM_LINES.length]}</i></div>`;
    h += `<div style="margin-bottom:6px">Willem: <button class="b95" data-ink="on" ${on(k.on)}>On</button> <button class="b95" data-ink="off" ${on(!k.on)}>Off</button>${grs.length > 1 ? ` · Grade: ${grs.map((g) => `<button class="b95" data-inkg="${g.id}" ${on((econ.gradeLock(k.grade) ? 'std' : k.grade) === g.id)}>${g.name}</button>`).join(' ')}` : ''}</div>`;
    h += `<div style="margin-bottom:6px">Budget a day: ${WILLEM_BUDGETS.map((v) => `<button class="b95" data-inkm="${v}" ${on(k.max === v)}>${fmt(v)}</button>`).join(' ')} · <button class="b95" data-ink="skip" ${on(k.skip)}>${k.skip ? '✓ ' : ''}Wait on expensive days (30%+)</button></div>`;
    h += '<table class="list"><tr><th>Spice</th><th>Needed</th><th>In stock</th><th>Coming</th><th>To buy</th></tr>';
    for (const n of needs()) h += `<tr><td>${n.g.name}</td><td>${n.want} kg</td><td>${Math.round(have(n.id))} kg</td><td>${Math.round(coming(n.id))} kg</td><td>${n.short ? `<b>${n.short} kg</b>` : '-'}</td></tr>`;
    h += '</table>';
    h += `<p><button class="b95" id="inkNow" ${k.on ? '' : 'disabled'}>Order now</button> <small>He does this by himself every morning.</small></p>`;
    if (k.log) h += `<div class="well"><b>Day ${k.log.day}</b> · ${k.log.blend} · ${k.log.lines.length ? k.log.lines.join('<br>') : 'Nothing needed: the shelves are full.'}${k.log.spent ? `<br>Spent <b>${fmt(k.log.spent)}</b> + fee ${fmt(k.log.fee)}` : ''}${k.log.note ? `<br><span style="color:#a00">Stopped: ${k.log.note}.</span>` : ''}</div>`;
    return h;
  }
  function inkoopBind(body, rerender) {
    const k = K();
    body.querySelectorAll('[data-ink]').forEach((b) => b.onclick = () => { const v = b.dataset.ink; if (v === 'on') k.on = true; else if (v === 'off') k.on = false; else if (v === 'skip') k.skip = !k.skip; deps.save(); rerender(); });
    body.querySelectorAll('[data-inkg]').forEach((b) => b.onclick = () => { k.grade = b.dataset.inkg; deps.save(); rerender(); });
    body.querySelectorAll('[data-inkm]').forEach((b) => b.onclick = () => { k.max = +b.dataset.inkm; deps.save(); rerender(); });
    const n = body.querySelector('#inkNow'); if (n) n.onclick = () => { const l = shop('now'); deps.toast(WILLEM.toUpperCase(), l && l.spent ? `Ordered ${fmt(l.spent)} of spice for ${l.blend}. The truck brings it.` : l && l.note ? `Stopped: ${l.note}.` : 'Nothing to buy: the shelves are full for the coming nights.', 3); rerender(); };
  }
  function onDay() { // a new market day: wages, then Willem's morning round
    const r = R(), k = K();
    const wage = (r.henk ? WAGE : 0) + (k.willem ? WAGE : 0) + (V().hired ? AB_WAGE : 0); if (wage) deps.addMoney(-Math.min(wage, Math.max(0, state.money)));
    if (k.pc && k.willem && k.on) shop('morning');
  }

  // ---------------------------------------------------------------- buying and hiring (main PC)
  function buyStation(kind, el) {
    const s = S();
    if (kind === 'table') { if (!repairOpen() || s.repair.table) return null; if (state.money < REPAIR_TABLE_COST) return `Not enough Wilders (${fmt(REPAIR_TABLE_COST)}).`; deps.addMoney(-REPAIR_TABLE_COST, el); s.repair.table = true; }
    if (kind === 'pc') { if (!inkoopOpen() || s.inkoop.pc) return null; if (!hal()) return 'The inkoop computer stands in De Hal. Build De Hal first (De Loods).'; if (state.money < INKOOP_PC_COST) return `Not enough Wilders (${fmt(INKOOP_PC_COST)}).`; deps.addMoney(-INKOOP_PC_COST, el); s.inkoop.pc = true; }
    apply(); deps.save(); deps.beep(660, 0.08, 'triangle', 0.05); return null;
  }
  function hire(who, el) {
    const s = S();
    if (who === 'henk') { if (!s.repair.table) return 'Buy the repair table first (Equipment).'; if (s.repair.henk) return null; if (state.money < HENK_COST) return `Not enough Wilders (${fmt(HENK_COST)}).`; deps.addMoney(-HENK_COST, el); s.repair.henk = true; deps.toast(`${HENK.toUpperCase()} HIRED`, '"Where is my table? Ah. Nice." Buy broken machines on Kaasplaats: he fixes them while you watch.', 4); }
    if (who === 'willem') { if (!s.inkoop.pc) return 'Buy the inkoop computer for De Hal first (Equipment).'; if (s.inkoop.willem) return null; if (state.money < WILLEM_COST) return `Not enough Wilders (${fmt(WILLEM_COST)}).`; deps.addMoney(-WILLEM_COST, el); s.inkoop.willem = true; deps.toast(`${WILLEM.toUpperCase()} HIRED`, '"I will need a stapler." From tomorrow morning he buys the spices for whatever the Naknikim mix. Settings: the Inkoop program.', 5); }
    if (who === 'ab') { const v = V(); if (v.hired) return null; if (!abOpen()) return `${AB} works for a ${RANKS[AB_RANK][1]} or better.`; if (state.money < AB_COST) return `Not enough Wilders (${fmt(AB_COST)}).`; deps.addMoney(-AB_COST, el); v.hired = v.on = true; v.own = 0; econ.foremanPick(); deps.toast(`${AB.toUpperCase()} HIRED`, `"Give me the chalk." From tonight he picks the blends. Tonight: ${tonight()}. You can overrule him in the Mengkamer.`, 5); }
    apply(); deps.save(); return null;
  }
  const card = (face, title, body, btn) => `<div class="well" style="margin-bottom:8px;overflow:hidden"><img src="${face}" style="float:left;width:64px;height:64px;margin:0 8px 4px 0;border:1px solid #808080">${title}<br>${body}<br>${btn}</div>`;
  function equipmentHTML() { // extra cards on the Equipment page (after the mixing table)
    const s = S(); let h = '';
    if (repairOpen()) h += `<div class="well" style="margin-top:8px"><b>Repair table "Henk-proof"</b><br>A heavy workbench with a vice, a lamp and a toolbox, for the shed. Werkplaats-chef Henk (Uitzendbureau) fixes broken machines on it in 20 to 30 seconds.<br><br>Price: <b>${fmt(REPAIR_TABLE_COST)}</b><br><button class="b95" data-stbuy="table" ${s.repair.table || state.money < REPAIR_TABLE_COST ? 'disabled' : ''}>${s.repair.table ? 'Bought' : `Buy (${fmt(REPAIR_TABLE_COST)})`}</button></div>`;
    if (inkoopOpen()) h += `<div class="well" style="margin-top:8px"><b>Inkoop computer</b><br>A second Kaasdows 95 on a desk in De Hal, with a phone and a stapler. Willem de Inkoper (Uitzendbureau) uses it to buy your spices for you.<br><br>Price: <b>${fmt(INKOOP_PC_COST)}</b>${hal() ? '' : ' · <b style="color:#a00">needs De Hal</b> (De Loods)'}<br><button class="b95" data-stbuy="pc" ${s.inkoop.pc || !hal() || state.money < INKOOP_PC_COST ? 'disabled' : ''}>${s.inkoop.pc ? 'Bought' : `Buy (${fmt(INKOOP_PC_COST)})`}</button></div>`;
    return h;
  }
  function hireHTML() { // special hires at the top of the Uitzendbureau
    const s = S(); let h = '';
    if (abOpen()) h += card(abFace, `<b>${AB}</b> · picks the blends`, `Looks at the shelves and at what the clients want, and sets the Mengkamer every night, so you don't have to. You can always overrule him. Hire ${fmt(AB_COST)}, wage ${fmt(AB_WAGE)} a market day.`, `<button class="b95" data-sthire="ab" ${s.voorman.hired || state.money < AB_COST ? 'disabled' : ''}>${s.voorman.hired ? 'Working for you' : `Hire (${fmt(AB_COST)})`}</button>`);
    if (repairOpen()) h += card(henkFace, `<b>${HENK}</b> · repairs`, `Fixes broken machines on the repair table, one at a time: a slicer in 20 seconds, a grill in 30. Hire ${fmt(HENK_COST)}, wage ${fmt(WAGE)} a market day.${s.repair.table ? '' : ' <b>Needs the repair table (Equipment).</b>'}`, `<button class="b95" data-sthire="henk" ${s.repair.henk || !s.repair.table || state.money < HENK_COST ? 'disabled' : ''}>${s.repair.henk ? 'Working for you' : `Hire (${fmt(HENK_COST)})`}</button>`);
    if (inkoopOpen()) h += card(willemFace, `<b>${WILLEM}</b> · buys your spices`, `Orders the spices for the blend the Naknikim mix, every morning, so you don't have to. Hire ${fmt(WILLEM_COST)}, wage ${fmt(WAGE)} a market day + ${Math.round(FEE * 100)}% on what he buys.${s.inkoop.pc ? '' : ` <b>Needs the inkoop computer in De Hal (Equipment).</b>`}`, `<button class="b95" data-sthire="willem" ${s.inkoop.willem || !s.inkoop.pc || state.money < WILLEM_COST ? 'disabled' : ''}>${s.inkoop.willem ? 'Working for you' : `Hire (${fmt(WILLEM_COST)})`}</button>`);
    return h;
  }
  function bind(body, rerender) {
    body.querySelectorAll('[data-stbuy]').forEach((b) => b.onclick = () => { const m = buyStation(b.dataset.stbuy, b); if (m) deps.toast('NOT YET', m, 3); else deps.toast('BOUGHT', b.dataset.stbuy === 'table' ? 'The repair table goes up in the shed, by the west wall. Now hire Werkplaats-chef Henk at the Uitzendbureau.' : 'The inkoop computer is on its desk in De Hal. Now hire Willem de Inkoper at the Uitzendbureau.', 4); rerender(); });
    body.querySelectorAll('[data-sthire]').forEach((b) => b.onclick = () => { const m = hire(b.dataset.sthire, b); if (m) deps.toast('NOT YET', m, 3); rerender(); });
  }

  // the game tells you when they're ready to be hired (called with the unlock banners, and when De Hal goes up)
  function announce() {
    const s = S(); s.told = s.told || {};
    if (foremanAdvice() && !s.told.ab) { s.told.ab = 1; deps.save(); return { title: 'NEW: VOORMAN AB', text: `Tired of picking blends? Ab does it for you, every night. Hire him at the Uitzendbureau (${fmt(AB_COST)}).` }; }
    if (repairOpen() && !s.told.repair && !s.repair.table) { s.told.repair = 1; deps.save(); return { title: 'NEW: THE REPAIR TABLE', text: 'Werkplaats-chef Henk wants to work for you. Buy a repair table on the PC (Equipment), hire him at the Uitzendbureau, then buy broken machines on Kaasplaats: he fixes them in half a minute.' }; }
    if (inkoopOpen() && !s.told.inkoop && !s.inkoop.pc) { if (!hal()) { if (!s.told.inkoopHal) { s.told.inkoopHal = 1; deps.save(); return { title: 'WILLEM DE INKOPER', text: 'A Naknik who buys your spices for you, if you give him a desk. Build De Hal (De Loods), then buy the inkoop computer on the PC (Equipment).' }; } return null; }
      s.told.inkoop = 1; deps.save(); return { title: 'NEW: WILLEM DE INKOPER', text: 'Willem buys the spices for whatever the Naknikim mix, every morning. Buy the inkoop computer for De Hal on the PC (Equipment), then hire him at the Uitzendbureau.' }; }
    return null;
  }

  // ---------------------------------------------------------------- the world
  function apply() {
    const s = S();
    bench.visible = !!s.repair.table; henk.visible = !!(s.repair.table && s.repair.henk);
    benchSign.visible = bench.visible;
    ab.visible = !!s.voorman.hired; if (ab.visible && !abSol) abSol = solid(AB_SPOT.x - 0.28, AB_SPOT.x + 0.28, AB_SPOT.z - 0.28, AB_SPOT.z + 0.28); if (abSol) abSol.off = !ab.visible;
    if (bench.visible && !benchSol) benchSol = solid(BENCH.x - 0.8, BENCH.x + 0.8, BENCH.z - 0.55, BENCH.z + 0.55);
    if (benchSol) benchSol.off = !bench.visible;
    desk.visible = !!(s.inkoop.pc && hal()); willem.visible = desk.visible && !!s.inkoop.willem;
    if (desk.visible && !deskSol) deskSol = solid(DESK.x - 0.95, DESK.x + 0.95, DESK.z - 0.35, DESK.z + 0.35);
    if (deskSol) deskSol.off = !desk.visible;
  }
  function update(dt) {
    const now = performance.now(), wall = Math.min(900, (now - last) / 1000); last = now; // wall-clock: the table keeps going during a raid
    tickRepair(wall); if (ab.visible) deps.animate(ab, 0, dt);
    if (!bench.visible) return;
    const r = R(), j = ready() && r.q[0], busyNow = !!(j && j.left > 0);
    for (const [id, g] of Object.entries(onTable)) g.visible = !!j && id === j.id;
    bar.visible = !!j;
    if (j) drawBar(j.name, Math.max(0, Math.min(1, 1 - j.left / secs(j.id))), j.left > 0 ? '' : 'Ready · the warehouse is full');
    lampLight.intensity = busyNow ? 1.2 + Math.random() * 0.8 : 0;
    if (henk.visible) {
      deps.animate(henk, 0, dt);
      const u = henk.userData; u.phase = (u.phase || 0) + dt * (busyNow ? 9 : 1.5);
      henk.position.y = busyNow ? Math.abs(Math.sin(u.phase)) * 0.03 : 0;
      henk.rotation.y = busyNow ? Math.sin(u.phase * 0.5) * 0.12 : 0;
    }
    if (busyNow) {
      sparkT -= dt; if (sparkT <= 0) { sparkT = 0.05 + Math.random() * 0.08; const p = sparks.find((x) => x.userData.life <= 0); if (p) { p.position.set(0.05, 1.2, 0); p.userData.v.set((Math.random() - 0.2) * 1.6, 1 + Math.random() * 1.4, (Math.random() - 0.5) * 1.6); p.userData.life = 0.5; p.visible = true; } }
      const near = deps.player.position.distanceTo(new THREE.Vector3(BENCH.x, 0, BENCH.z)) < 7;
      clankT -= dt; if (clankT <= 0 && near && !deps.busy()) { clankT = 0.45 + Math.random() * 0.35; deps.beep(1400 + Math.random() * 900, 0.03, 'square', 0.018); }
    }
    for (const p of sparks) { const u = p.userData; if (u.life <= 0) continue; u.life -= dt; u.v.y -= 6 * dt; p.position.addScaledVector(u.v, dt); p.lookAt(deps.camera.position); if (u.life <= 0 || p.position.y < 0.9) { p.visible = false; u.life = 0; } }
    if (willem.visible) { deps.animate(willem, 0, dt); try { deps.sit(willem, 0.5); } catch (e) { /* standing figure */ } }
  }
  apply();
  return { apply, update, onDay, announce, inkoopLine, inkoopHTML, inkoopBind, equipmentHTML, hireHTML, bind, foreman, foremanOwn, foremanHTML, foremanBind, foremanAdvice, AB_COST, ensure: S, repair: () => ({ ready, buy, secs }), shop, needs, HENK, WILLEM };
}
