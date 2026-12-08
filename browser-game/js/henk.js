import { K, M } from './schaal.js'; // (2026-12-06) bulk trade: kilos x K, fixed money x M
// Henk Cijfer's office (Tristan 2026-11-29). The bookkeeper used to stand in front of the barbershop. Now he has a pand
// of his own on the kade: Administratiekantoor Cijfer & Co (js/buurt.js 'henk', the north-row house n 11 at x 86..93, past
// Tryshtahn's showroom), with his Porsjee 911 at the kerb in front. Inside he sits behind a mahogany desk, typing into a
// spreadsheet. Talk to him there for tomorrow's prices, a look at the books, or to have him do the books before the tax
// inspector comes (js/garage.js: the fine on cash drops to a fifth until the next visit).
// He is a Shmokia contact too: call him, read his texts (bonnetjes, cash warnings, a price tip), or ask for an appointment
// (a route to the office). First contact: once Eddy carries W 50.000 (5000 x M; the call, the office marker and the door all use the same line since 2026-12-06) he rings and invites him over; they meet in the office.
// The room is built far from the street the first time Eddy walks in, and reached with a fade (like js/pahuis.js).
//
// deps: THREE, scene, player, state, econ, box, cyl, lam, canvasTex, signTex, solid, addInteract, dialogue, choice, toast,
//       beep, addMoney, makePerson(look), sit(p), setBounds(b|null), snapCam(), busy(), phone(), met(id), meet(id),
//       buurt(), garage, bills(), stock() -> kg, ready() (free roam), tip(k), save()

import { makeCar } from './vehicles.js';
import { transit } from './transit.js';

export const HENK_HOUSE = { x0: 86, x1: 93, z: -6.5 }; // the facade line of the north row
export const HENK_DOOR = { x: 91.93, z: -5.7 }; // the shopfront door on the right (js/main.js shopfront, SHOPLOOK.henk door 'r')
export const HENK_CAR = { x: 88.6, z: -2.4 }; // in the parking strip in front of the pand (RC - 4)
const OX = 40, OZ = -150, W = 9, D = 7.2, H = 3.1;
const IMG = './assets/face_henk.jpg';
export const HENK = 'Henk Cijfer', HENK_TEL = 'Henk Cijfer (telefoon)';
export const HENK_LOOK = { knit: 'v', under: 0xcfe0f2, front: '#1e2a46', shirt: 0x1e2a46, pants: 0x4a4a52, head: { skin: 0xeec4a4, hair: '#8a7658', brow: '#6a5a40', hairLine: 52, mouth: 'flat', glasses: true, iris: '#5a7a8a' }, belly: 0.3, skin: 0xeec4a4 }; // navy sweater, thin glasses (assets/face_henk.jpg)

// Henk's car: a 911-shaped coupe. Low nose, frog-eye wings, a long fastback and a whale tail. Paid for by the business.
// Side profile for js/vehicles.js makeCar (front is +x): 0 tail foot, 1 nose foot, 2 nose top, 3 bonnet, 4 windscreen
// foot, 5 roof front, 6 roof back, 7 engine lid, 8 tail top
export const PORSJEE = { n: 'Porsjee 911', W: 1.84, r: 0.2, wr: 0.33, chromeHub: true, wing: true, lights: 'none',
  body: [[-2.12, 0.3], [2.08, 0.3], [2.14, 0.56], [1.5, 0.74], [0.6, 0.84], [0.02, 1.17], [-0.62, 1.19], [-1.75, 0.9], [-2.14, 0.72]],
  glass: [[0.55, 0.87], [0.04, 1.13], [-0.6, 1.15], [-1.22, 0.93]],
  d: { ws: [4, 5], rw: [7, 6, 0.4, 0.82, 0.7], hood: [3, 4], lid: [8, 7, 0.25, 0.75], grille: 'intake', gw: 1.0, gh: 0.09, gy: 0.42 } };

export function createHenk(deps) {
  const { THREE, scene, player, state, econ } = deps;
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];
  const fmt = (n) => 'W ' + Math.round(n).toLocaleString('nl-NL');
  const day = () => econ.ensure().day;
  const S = () => { const h = state.henk && typeof state.henk === 'object' ? state.henk : (state.henk = {}); if (!Array.isArray(h.sms)) h.sms = []; h.unread = h.unread | 0; return h; };
  const met = () => deps.met('henk');
  const ingName = (id) => econ.INGREDIENTS.find((g) => g.id === id).name;
  function tipLine() {
    const ids = econ.INGREDIENTS.filter((g) => econ.ingOpen(g)).map((g) => g.id).sort((a, b) => Math.abs(econ.forecast(b)) - Math.abs(econ.forecast(a)));
    const id = ids[0], up = econ.forecast(id) > 0;
    return { id, up, name: ingName(id), line: `${ingName(id)} goes ${up ? 'up' : 'down'} tomorrow. ${up ? 'Buy today.' : 'Wait a day.'}` };
  }

  // ---------------------------------------------------------------- the books: what Henk charges, what it covers
  const fee = () => Math.max(250 * M, Math.min(1200 * M, Math.round((250 * M + state.money * 0.03) / 10) * 10));
  const covered = () => { const h = S(); return h.books != null && day() - h.books <= 7; };
  function useCover() { const h = S(); if (h.books == null) return false; h.books = null; return true; }
  function booksText() {
    const e = econ.ensure(), r = e.report, B = deps.bills && deps.bills(), owe = B ? B.items().reduce((a, x) => a + x.amt, 0) : 0, debt = B ? B.owing() : 0;
    const fine = deps.garage ? deps.garage.inspectorFine() : 0, kg = deps.stock ? deps.stock() : 0;
    return [
      `Cash in your pocket: ${fmt(state.money)}. ${state.money > 15000 * M ? 'That is not a pocket, Eddy. That is a bank without a licence.' : state.money < 1000 * M ? 'Thin. Very thin. Like my hair.' : 'Healthy. Keep it boring.'}`,
      r ? `Your last market day the clients paid ${fmt(r.paid || 0)}${r.missed ? `, and ${r.missed} went home without their spice. That is money walking away.` : '. Nobody went home empty-handed. I like that.'}` : 'No market day on the books yet. A blank page. My favourite kind, and the scariest.',
      `${kg} kg of stock on the shelves. ${owe ? `Monday the bills come: about ${fmt(owe)}.` : 'No bills waiting this week.'}${debt ? ` And ${fmt(debt)} you still owe from before. Pay it, the incasso people charge ten percent.` : ''}`,
      covered() ? 'The tax inspector? Your books are done. He can only find rounding errors. I left him one, as a gift.' : fine > 0 ? `If Van der Belasting walked in today he would write you up for about ${fmt(fine)}. I can do your books, then it's a fifth of that on the cash.` : 'If the tax inspector came today he would find nothing. Suspicious, but nothing.',
    ];
  }
  function doBooks(after) {
    const f = fee();
    if (covered()) return deps.dialogue([[HENK, 'Already done, Eddy. Every receipt in its folder, every folder in its year. Come back after the inspector has been.']], after);
    if (state.money < f) return deps.dialogue([[HENK, `${fmt(f)}, Eddy. I don't do books on credit. That would be ironic.`]], after);
    deps.addMoney(-f); S().books = day(); deps.save();
    deps.dialogue([[HENK, rnd(['Give me the shoebox. ...Is this a kebab receipt? It is deductible now.', 'Bonnetjes, bonnetjes, bonnetjes. Sit down, this takes an hour. For you. For me, eight minutes.', 'Good. From today your cash has a story. A boring story. Tax inspectors hate boring stories.'])],
      [HENK, 'Done. Until Van der Belasting has been, he can only touch a fifth of what he would have. For a week, then the papers go stale.']], after);
    deps.toast('BOEKHOUDING GEDAAN', `Henk did your books (${fmt(f)}). The next tax inspector visit costs a fifth on cash, for up to 7 days.`, 4);
  }
  const CHAT = [
    ['The Porsjee? Company car. Fully deductible. I checked four times. Then I bought it.'],
    ['I did your father\'s books for twenty-two years. He paid me in spice twice. I declared it. At market value.'],
    ['1998. Don\'t ask about 1998. The spreadsheet was wrong once, and it was in 1998.'],
    ['People think bookkeeping is boring. It is. That is the beauty of it.'],
    ['I found a rounding error of three cents this morning. Best day of the month.'],
    ['Tryshtahn gave me a special price on the car. Special for him, I think. I am still doing the maths.'],
    ['Fatima from the kapsalon asks why I never get a haircut. I explain the cost per hair. She stopped asking.'],
    ['My wife says I talk in percentages. That is eighty percent untrue.'],
  ];

  // ---------------------------------------------------------------- the office menu
  function talk() {
    if (!met()) {
      if (state.money < 5000 * M) return deps.dialogue([[HENK, 'Cijfer & Co, by appointment. ...You\'re Freddy\'s boy? Eddy & Zn?'], [HENK, 'Come back when there is something to count, jongen. Fifty thousand Wilders in the till, then my spreadsheet gets interested.']]);
      deps.meet('henk'); S().called = true;
      return deps.dialogue([
        [HENK, 'Eddy & Zn. Sit, sit. Henk Cijfer. I did your father\'s books for twenty-two years.'],
        [HENK, 'Your cash flow is... exciting. Too exciting. Let me help.'],
        [HENK, 'Spice prices aren\'t random. They only look random. I have a spreadsheet. From now on the Kruidenbeurs shows an arrow for every spice: up or down, tomorrow.'],
        [HENK, 'And I am in your Shmokia now. Call me for a tip, or when the tax inspector sniffs around. Or come by. The coffee is bad, the advice is good.'],
      ], () => { if (!econ.has('prognose')) econ.learn('prognose'); deps.save(); if (deps.tip) deps.tip('henk'); });
    }
    const f = fee();
    deps.choice(HENK, `<i>Henk looks up from his spreadsheet and slides his glasses down his nose.</i>${covered() ? ' <small>(Your books are done.)</small>' : ''}`,
      ['Tomorrow\'s prices?', 'How are my books?', covered() ? 'Books: done ✓' : `Do my books (${fmt(f)})`, 'Just chatting', 'Bye, Henk'], (i) => {
        if (i === 0) { const t = tipLine(); return deps.dialogue([[HENK, `${t.line} My spreadsheet is never wrong. Except in 1998.`]]); }
        if (i === 1) return deps.dialogue(booksText().map((l) => [HENK, l]));
        if (i === 2) return doBooks();
        if (i === 3) return deps.dialogue([[HENK, rnd(CHAT)[0]]]);
      });
  }

  // ---------------------------------------------------------------- the room
  let room = null, inside = false, t = 0, typeT = 0;
  const MC = {}; const mt = (c, o) => MC[c] || (MC[c] = deps.lam({ color: c, ...(o || {}) }));
  const fadeTo = (fn) => transit.go(fn, { label: 'Cijfer & Co', theme: 'room' }); // js/transit.js: cover, build, warm, lift
  let seed = 11; const r01 = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  // Henk's monitor: KAASCEL, Eddy & Zn's sheet, redrawn while Eddy is in the room (live cash, a blinking cell)
  let screenTex = null;
  function drawScreen(c, w, h, blink) {
    c.fillStyle = '#ece9d8'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#1f5fbf'; c.fillRect(0, 0, w, 16); c.fillStyle = '#fff'; c.font = '700 11px Tahoma, Arial'; c.fillText('KAASCEL - eddy_en_zn_FINAAL_v12.kls', 6, 12);
    c.fillStyle = '#ffffff'; c.fillRect(4, 22, w - 8, h - 26);
    const cols = [4, 30, 132, 196], rows = 9, rh = (h - 30) / rows;
    c.strokeStyle = '#c8c8c8'; c.lineWidth = 1;
    for (let r = 0; r <= rows; r++) { c.beginPath(); c.moveTo(4, 22 + r * rh); c.lineTo(w - 4, 22 + r * rh); c.stroke(); }
    for (const x of cols.slice(1)) { c.beginPath(); c.moveTo(x, 22); c.lineTo(x, h - 4); c.stroke(); }
    c.fillStyle = '#e4e4e4'; c.fillRect(5, 23, w - 10, rh - 1);
    c.fillStyle = '#222'; c.font = '700 10px Tahoma, Arial'; ['', 'Post', 'Bedrag', 'Trend'].forEach((s, i) => c.fillText(s, cols[i] + 3, 22 + rh * 0.72));
    const tl = tipLine(), B = deps.bills && deps.bills(), owe = B ? B.items().reduce((a, x) => a + x.amt, 0) : 0, r = econ.ensure().report;
    const data = [['Kas', fmt(state.money), state.money > 15000 * M ? '!!' : 'ok'], ['Omzet', fmt(r ? r.paid || 0 : 0), r && r.missed ? '▼' : '▲'], ['Vaste lasten', fmt(owe), 'ma'],
      ['Voorraad', `${deps.stock ? deps.stock() : 0} kg`, ''], [tl.name.slice(0, 12), tl.up ? 'koop' : 'wacht', tl.up ? '▲' : '▼'], ['Inspecteur', covered() ? 'geregeld' : fmt(deps.garage ? deps.garage.inspectorFine() : 0), covered() ? 'ok' : '?'],
      ['Porsjee', 'aftrekbaar', '✓'], ['1998', '#FOUT!', '']];
    c.font = '10px Tahoma, Arial';
    data.forEach((d, i) => { const y = 22 + (i + 1) * rh + rh * 0.72; c.fillStyle = '#666'; c.fillText(String(i + 1), cols[0] + 3, y); c.fillStyle = d[0] === '1998' ? '#c00' : '#111'; c.fillText(d[0], cols[1] + 3, y); c.fillText(d[1], cols[2] + 3, y); c.fillStyle = /▼|!!|\?/.test(d[2]) ? '#c00' : '#070'; c.fillText(d[2], cols[3] + 3, y); });
    if (blink) { c.strokeStyle = '#000'; c.lineWidth = 2; c.strokeRect(cols[2] + 1, 22 + rh + 1, cols[3] - cols[2] - 2, rh - 2); }
  }
  function refreshScreen(blink) { if (!screenTex) return; const cv = screenTex.image, c = cv.getContext('2d'); drawScreen(c, cv.width, cv.height, blink); screenTex.needsUpdate = true; }

  function showSheet() { // the sheet on his monitor, big, in a card (the street camera only sees the back of the monitor); a div, since #dialogue img is the portrait
    refreshScreen(false); let src = ''; try { src = screenTex.image.toDataURL(); } catch (e) { /* no canvas */ }
    deps.choice('Eddy Jr.', `${rnd(['"eddy_en_zn_FINAAL_v12". Version twelve. Of the final one.', 'My whole life in one spreadsheet. The cell for 1998 says #FOUT!.', 'He has a cell for the Porsjee. It says "aftrekbaar".'])}${src ? `<div class="hk-sheet" role="img" aria-label="KAASCEL" style="width:200px;max-width:100%;aspect-ratio:4/3;margin:8px 0 0;border:2px solid #1f5fbf;border-radius:4px;background:#ece9d8 url(${src}) center/contain no-repeat"></div>` : ''}`,
      ['Thanks, Henk'], () => deps.dialogue([[HENK, rnd(['Don\'t touch the keyboard. The cells have feelings.', 'Version thirteen tomorrow. It will also be final.', 'That cell blinks when your cash is too high. It blinks a lot, Eddy.'])]]), 0);
  }
  function build() {
    if (room) return room;
    const g = new THREE.Group(); g.visible = false; scene.add(g);
    const b = (w, h, d, c, x, y, z, sh = false) => deps.box(w, h, d, typeof c === 'number' ? mt(c) : c, OX + x, y, OZ + z, g, sh);
    const cy = (rt, rb, h, c, x, y, z, seg = 14) => { const q = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), typeof c === 'number' ? mt(c) : c); q.position.set(OX + x, y, OZ + z); g.add(q); return q; };
    const plane = (w, h, mat, x, y, z, ry = 0) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); q.position.set(OX + x, y, OZ + z); q.rotation.y = ry; g.add(q); return q; };
    { const gr = new THREE.Mesh(new THREE.PlaneGeometry(W + 40, D + 40), mt(0x0c0e12)); gr.rotation.x = -Math.PI / 2; gr.position.set(OX, -0.02, OZ); g.add(gr); } // nothing but dark around the room
    // visgraat parquet, a deep blue rug under the desk
    const park = deps.canvasTex(128, 128, (c) => { c.fillStyle = '#6a4424'; c.fillRect(0, 0, 128, 128); for (let y = -1; y < 9; y++) for (let x = -1; x < 5; x++) for (let k = 0; k < 2; k++) { c.save(); c.translate(x * 32 + k * 16, y * 16 + (k ? 8 : 0)); c.rotate(k ? -Math.PI / 4 : Math.PI / 4); c.fillStyle = ['#7a5230', '#6a4628', '#86603a', '#5e3e22'][(x * 3 + y * 5 + k) & 3]; c.fillRect(-11, -3.4, 22, 6.6); c.restore(); } });
    park.wrapS = park.wrapT = THREE.RepeatWrapping; park.repeat.set(W / 1.6, D / 1.6);
    { const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D), deps.lam({ map: park })); fl.rotation.x = -Math.PI / 2; fl.position.set(OX, 0.005, OZ); fl.receiveShadow = true; g.add(fl); }
    b(3.6, 0.02, 2.8, 0x1d2c52, 0, 0.012, -1.4); b(3.3, 0.022, 2.5, 0x2a3e6e, 0, 0.014, -1.4);
    // walls: cream plaster over dark wood panelling, a dado rail; the camera side stays open
    const wall = 0xe9e0c8, wood = 0x4a2e1a;
    b(W, H, 0.15, wall, 0, H / 2, -D / 2); b(0.15, H, D, wall, -W / 2, H / 2, 0); b(0.15, H, D, wall, W / 2, H / 2, 0);
    b(W, 1.0, 0.04, wood, 0, 0.5, -D / 2 + 0.09); b(0.04, 1.0, D, wood, -W / 2 + 0.09, 0.5, 0); b(0.04, 1.0, D, wood, W / 2 - 0.09, 0.5, 0);
    for (const [w_, x, z, ry] of [[W, 0, -D / 2 + 0.11, 0], [D, -W / 2 + 0.11, 0, 1], [D, W / 2 - 0.11, 0, 1]]) b(ry ? 0.06 : w_, 0.06, ry ? w_ : 0.06, 0x8a5a30, x, 1.02, z);
    b(W, 0.12, 0.08, 0xf6f2e6, 0, H - 0.06, -D / 2 + 0.11); // cornice
    // the window behind Henk: the canal at dusk through half-open blinds
    const view = deps.canvasTex(256, 160, (c, w, h) => { const sk = c.createLinearGradient(0, 0, 0, h * 0.6); sk.addColorStop(0, '#2a3e72'); sk.addColorStop(1, '#e89a5a'); c.fillStyle = sk; c.fillRect(0, 0, w, h);
      const cols = ['#6a2a1e', '#2a3a2a', '#7a4a2a', '#3a2a4a', '#8a3a22', '#2a2a3a']; for (let i = 0; i < 9; i++) { const x = i * 30 - 8, hh = 50 + (i * 37) % 30; c.fillStyle = cols[i % cols.length]; c.fillRect(x, h * 0.62 - hh, 28, hh); c.beginPath(); c.moveTo(x, h * 0.62 - hh); c.lineTo(x + 14, h * 0.62 - hh - 16); c.lineTo(x + 28, h * 0.62 - hh); c.fill(); c.fillStyle = '#ffd88a'; for (let k = 0; k < 4; k++) if ((i + k) % 3) c.fillRect(x + 5 + (k % 2) * 12, h * 0.62 - hh + 10 + Math.floor(k / 2) * 18, 6, 9); }
      const wt = c.createLinearGradient(0, h * 0.62, 0, h); wt.addColorStop(0, '#2a4a6a'); wt.addColorStop(1, '#14243a'); c.fillStyle = wt; c.fillRect(0, h * 0.62, w, h); c.fillStyle = 'rgba(255,210,140,.35)'; for (let i = 0; i < 18; i++) c.fillRect((i * 47) % w, h * 0.66 + (i * 13) % 50, 14, 2); });
    plane(2.3, 1.45, new THREE.MeshBasicMaterial({ map: view }), 0, 1.85, -D / 2 + 0.085);
    b(2.5, 0.1, 0.12, 0xf6f2e6, 0, 1.1, -D / 2 + 0.12); b(2.5, 0.1, 0.1, 0xf6f2e6, 0, 2.62, -D / 2 + 0.12); for (const x of [-1.2, 0, 1.2]) b(0.08, 1.55, 0.1, 0xf6f2e6, x, 1.86, -D / 2 + 0.12);
    for (let i = 0; i < 9; i++) b(2.34, 0.035, 0.05, 0xd8d2c0, 0, 2.55 - i * 0.075, -D / 2 + 0.17, false); // blinds, pulled half way
    b(2.34, 0.06, 0.06, 0xb8b2a0, 0, 1.86, -D / 2 + 0.17);
    // on the back wall: the diploma and the calendar that never left 1998
    const frame = (w_, h_, x, lines, bg, fg) => { b(w_ + 0.1, h_ + 0.1, 0.04, 0x2a1a10, x, 1.85, -D / 2 + 0.1); plane(w_, h_, deps.lam({ map: deps.signTex(lines, bg, fg, 256, Math.round(256 * h_ / w_)) }), x, 1.85, -D / 2 + 0.125); };
    frame(0.62, 0.48, -2.3, [{ t: 'DIPLOMA', size: 40 }, { t: 'Registeraccountant', size: 26 }, { t: 'H. Cijfer · 1979', size: 26 }], '#f6efd8', '#5a3a1a');
    frame(0.5, 0.66, 2.3, [{ t: 'KAASLAND', size: 34 }, { t: 'APRIL 1998', size: 40, color: '#c00' }, { t: 'ma di wo do vr', size: 24, color: '#333' }], '#ffffff', '#1d2c52');
    b(0.34, 0.24, 0.03, 0x2a1a10, -2.3, 2.42, -D / 2 + 0.1); plane(0.3, 0.2, mt(0x1f3c78), -2.3, 2.42, -D / 2 + 0.12); // a photo of the Porsjee
    // the desk: mahogany, green leather inlay, everything a bookkeeper needs and nothing he doesn't
    const dz = -1.5, mah = 0x5a2a1a;
    b(2.3, 0.07, 1.05, mah, 0, 0.76, dz, true); b(2.1, 0.008, 0.85, 0x2a5a3a, 0, 0.798, dz);
    for (const sx of [-1, 1]) b(0.55, 0.72, 0.98, mah, sx * 0.85, 0.36, dz, true);
    b(1.2, 0.5, 0.04, 0x4a2214, 0, 0.45, dz + 0.5);
    for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) b(0.06, 0.03, 0.02, 0xd8b040, sx * 0.85, 0.15 + k * 0.22, dz + 0.5);
    // a beige monitor and keyboard, facing Henk (the street camera sees its back; "Look at Henk's screen" shows the sheet)
    const mon = new THREE.Group(); mon.position.set(OX + 0.35, 0.8, OZ + dz + 0.2); mon.rotation.y = Math.PI - 0.3; g.add(mon);
    { const bx = (w_, h_, d_, c, x, y, z) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w_, h_, d_), typeof c === 'number' ? mt(c) : c); q.position.set(x, y, z); mon.add(q); return q; };
      bx(0.3, 0.04, 0.24, 0xd8d0b8, 0, 0.02, 0); bx(0.06, 0.12, 0.06, 0xd8d0b8, 0, 0.1, 0); bx(0.56, 0.44, 0.4, 0xd8d0b8, 0, 0.38, -0.02); bx(0.46, 0.36, 0.22, 0xcfc6ac, 0, 0.38, -0.3);
      screenTex = deps.canvasTex(256, 192, (c, w, h) => drawScreen(c, w, h, false));
      const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.36), new THREE.MeshBasicMaterial({ map: screenTex })); sc.position.set(0, 0.39, 0.181); mon.add(sc);
      bx(0.04, 0.03, 0.01, 0x2a8a3a, 0.2, 0.18, 0.18); }
    b(0.46, 0.025, 0.16, 0xd8d0b8, 0.05, 0.81, dz - 0.3); // keyboard
    b(0.42, 0.01, 0.12, 0x8a8470, 0.05, 0.825, dz - 0.3);
    // calculator with its paper roll spilling over the edge, a mug, the banker's lamp, the nameplate, paper stacks
    b(0.18, 0.04, 0.24, 0x2a2a2e, -0.6, 0.82, dz + 0.05); b(0.12, 0.08, 0.05, 0xf4f2ea, -0.6, 0.86, dz - 0.1); b(0.09, 0.3, 0.005, 0xf4f2ea, -0.6, 0.66, dz + 0.53);
    for (let i = 0; i < 6; i++) b(0.025, 0.01, 0.025, i % 3 ? 0x6a6a70 : 0xd8501a, -0.66 + (i % 3) * 0.05, 0.845, dz + 0.02 + Math.floor(i / 3) * 0.05);
    cy(0.045, 0.04, 0.1, 0xf4f2ea, 0.75, 0.85, dz + 0.25); cy(0.038, 0.038, 0.005, 0x3a2414, 0.75, 0.9, dz + 0.25);
    cy(0.09, 0.11, 0.03, 0xd8b040, -0.95, 0.815, dz - 0.3); cy(0.012, 0.012, 0.32, 0xd8b040, -0.95, 0.97, dz - 0.3, 6);
    { const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 0.12, 14, 1, true), new THREE.MeshLambertMaterial({ color: 0x1f6a3a, emissive: 0x0a2a14, side: THREE.DoubleSide })); sh.position.set(OX - 0.95, 1.14, OZ + dz - 0.3); sh.rotation.x = 0.5; g.add(sh); }
    { const np = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.11), deps.lam({ map: deps.signTex([{ t: 'H. CIJFER RA', size: 60 }], '#1a1a1a', '#e8c46a', 256, 56) })); np.position.set(OX, 0.86, OZ + dz + 0.46); np.rotation.x = -0.35; g.add(np); b(0.52, 0.12, 0.05, 0x2a1a10, 0, 0.84, dz + 0.43); }
    for (const [x, n] of [[0.85, 7], [-0.45, 4]]) for (let k = 0; k < n; k++) b(0.24, 0.012, 0.32, k % 3 ? 0xf6f4ee : 0xe8e0c8, x + (k % 2) * 0.01, 0.805 + k * 0.013, dz - 0.25);
    // Henk's chair (a high leather back) and the client chair
    const chair = (x, z, ry, hi) => { const cg = new THREE.Group(); cg.position.set(OX + x, 0, OZ + z); cg.rotation.y = ry; g.add(cg); const L = mt(0x1a1412);
      const add = (w_, h_, d_, m, px, py, pz) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w_, h_, d_), m); q.position.set(px, py, pz); cg.add(q); };
      add(0.56, 0.12, 0.54, L, 0, 0.44, 0); add(0.56, hi ? 0.85 : 0.5, 0.1, L, 0, hi ? 0.9 : 0.72, -0.24); for (const sx of [-1, 1]) add(0.06, 0.2, 0.42, L, sx * 0.3, 0.6, 0);
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.36, 8), mt(0x8a8e94)); st.position.y = 0.2; cg.add(st);
      for (let k = 0; k < 5; k++) { const a = k * 1.2566, leg = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 0.3), mt(0x8a8e94)); leg.position.set(Math.sin(a) * 0.15, 0.03, Math.cos(a) * 0.15); leg.rotation.y = a; cg.add(leg); }
      return cg; };
    chair(0, -2.45, 0, true); chair(0, -0.45, Math.PI + 0.15, false);
    // left wall: ordners by year on shelves (one red one: 1998), grey filing cabinets
    const years = []; for (let y = 1979; y <= 2026; y++) years.push(y);
    for (const [z0, n] of [[-3.1, 0], [-1.7, 1]]) { b(0.36, 2.3, 1.3, 0x3a2414, -W / 2 + 0.26, 1.15, z0 + 0.6, true); for (let s = 0; s < 4; s++) { b(0.34, 0.03, 1.26, 0x5a3a20, -W / 2 + 0.28, 0.25 + s * 0.55, z0 + 0.6); for (let k = 0; k < 14; k++) { const yr = years[(n * 56 + s * 14 + k) % years.length], red = yr === 1998; b(0.26, 0.42, 0.075, red ? 0xc8102e : [0x1d2c52, 0x2a5a8a, 0x1f6a44, 0x3a3a40][(k + s) % 4], -W / 2 + 0.3, 0.48 + s * 0.55, z0 + 0.04 + k * 0.088); } } }
    for (let k = 0; k < 2; k++) { b(0.6, 1.32, 0.5, 0x8a9096, -W / 2 + 0.42, 0.66, 0.35 + k * 0.56, true); for (let r = 0; r < 4; r++) { b(0.02, 0.26, 0.42, 0x7a8086, -W / 2 + 0.73, 0.18 + r * 0.32, 0.35 + k * 0.56); b(0.02, 0.03, 0.12, 0xc8ccd2, -W / 2 + 0.75, 0.24 + r * 0.32, 0.35 + k * 0.56); } }
    // right wall: the safe, a water cooler, a ficus that has seen things, a coat stand with his navy coat
    b(0.8, 1.0, 0.75, 0x2a2e34, W / 2 - 0.5, 0.5, -2.9, true); cy(0.12, 0.12, 0.05, 0xc8ccd2, W / 2 - 0.9, 0.6, -2.9, 16).rotation.z = Math.PI / 2; b(0.04, 0.12, 0.04, 0xd8b040, W / 2 - 0.92, 0.82, -2.6);
    { const sg = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.12), deps.lam({ map: deps.signTex([{ t: 'KLUIS', size: 60 }], '#2a2e34', '#d8b040', 256, 60) })); sg.position.set(OX + W / 2 - 0.885, 0.88, OZ - 2.9); sg.rotation.y = -Math.PI / 2; g.add(sg); }
    b(0.36, 0.95, 0.36, 0xe8e8e8, W / 2 - 0.35, 0.475, -1.55, true); cy(0.15, 0.15, 0.42, new THREE.MeshPhongMaterial({ color: 0x8ac8f0, transparent: true, opacity: 0.7, shininess: 80 }), W / 2 - 0.35, 1.16, -1.55);
    cy(0.22, 0.17, 0.4, 0xb0542a, W / 2 - 0.45, 0.2, -0.1); for (let k = 0; k < 9; k++) { const a = k * 0.7, q = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), mt(k % 2 ? 0x2f6a2a : 0x3a7a32)); q.position.set(OX + W / 2 - 0.45 + Math.cos(a) * 0.18, 0.75 + (k % 4) * 0.22, OZ - 0.1 + Math.sin(a) * 0.18); q.scale.y = 0.7; g.add(q); }
    cy(0.02, 0.02, 1.8, 0x3a2414, W / 2 - 0.45, 0.9, 1.2, 6); cy(0.22, 0.25, 0.03, 0x3a2414, W / 2 - 0.45, 0.02, 1.2); { const coat = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.75, 3, 8), mt(0x1e2a46)); coat.position.set(OX + W / 2 - 0.45, 1.25, OZ + 1.32); g.add(coat); }
    // the front door, on the camera side, with the gold lettering read from inside
    b(1.0, 2.15, 0.06, 0x13213d, 2.8, 1.07, D / 2 - 0.04); b(0.7, 1.0, 0.07, new THREE.MeshPhongMaterial({ color: 0xbfd8e8, transparent: true, opacity: 0.5 }), 2.8, 1.5, D / 2 - 0.04); b(0.06, 0.06, 0.08, 0xd8b040, 2.45, 1.05, D / 2 - 0.08);
    // light: a warm ceiling lamp and the green lamp's glow on the desk
    const light = new THREE.PointLight(0xffe2b8, 0, 16, 1.2); light.position.set(OX, H - 0.3, OZ + 0.3); scene.add(light);
    const glow = new THREE.PointLight(0xb8ffcc, 0, 4, 1.6); glow.position.set(OX - 0.9, 1.1, OZ + dz - 0.1); scene.add(glow);
    // solids: the desk block (Henk's side included), shelves, cabinets, safe, cooler, plant, coat stand, the client chair
    deps.solid(OX - 1.2, OX + 1.2, OZ + dz - 1.5, OZ + dz + 0.55);
    deps.solid(OX - W / 2, OX - W / 2 + 0.72, OZ - 3.2, OZ + 0.95); deps.solid(OX + W / 2 - 0.9, OX + W / 2, OZ - 3.35, OZ - 2.5);
    deps.solid(OX + W / 2 - 0.6, OX + W / 2, OZ - 1.8, OZ - 1.3); deps.solid(OX + W / 2 - 0.7, OX + W / 2, OZ - 0.35, OZ + 0.15); deps.solid(OX + W / 2 - 0.7, OX + W / 2, OZ + 1.0, OZ + 1.45);
    deps.solid(OX - 0.3, OX + 0.3, OZ - 0.75, OZ - 0.2);
    // Henk himself, at his keyboard
    const henk = deps.makePerson(HENK_LOOK); henk.position.set(OX, 0, OZ - 2.38); henk.rotation.y = 0; scene.add(henk); deps.sit(henk); henk.visible = false;
    const u = henk.userData; u.arms.forEach((a) => { a.rotation.x = -1.15; });
    deps.addInteract({ obj: henk, pos: () => new THREE.Vector3(OX - 0.75, 0, OZ - 0.35), r: 1.35, enabled: () => inside && !deps.busy(), label: () => (met() ? 'Talk to Henk Cijfer' : 'Talk to Henk Cijfer  (!)'), act: talk });
    deps.addInteract({ pos: () => new THREE.Vector3(OX + 1.35, 0, OZ - 0.75), r: 0.85, enabled: () => inside && !deps.busy(), label: () => "Look at Henk's screen", act: showSheet });
    deps.addInteract({ pos: () => new THREE.Vector3(OX - W / 2 + 1.2, 0, OZ - 1.1), r: 1.1, enabled: () => inside && !deps.busy(), label: () => 'The red ordner: 1998', act: () => deps.dialogue([['Eddy Jr.', 'Every ordner is blue or green. Except this red one. "1998".'], [HENK, rnd(['Put it back. Gently. In the gap. Thank you.', 'The year the spreadsheet was wrong. Once. I keep it so I stay humble.', 'Your father\'s books are in there too. He paid in spice that year. Kurkuma. Lots of kurkuma.'])]]) });
    deps.addInteract({ pos: () => new THREE.Vector3(OX + 2.8, 0, OZ + D / 2 - 0.55), r: 1.15, enabled: () => inside && !deps.busy(), label: () => 'Naar buiten · de kade', act: () => leave() });
    return (room = { g, henk, light, glow });
  }
  function enter() {
    if (inside || deps.busy()) return;
    deps.beep(660, 0.05, 'sine', 0.04); setTimeout(() => deps.beep(990, 0.07, 'sine', 0.03), 90); // the shop bell over his door
    fadeTo(() => { const r = build(); inside = true; r.g.visible = true; r.henk.visible = true; r.light.intensity = 1.8; r.glow.intensity = 0.9; refreshScreen(false);
      player.position.set(OX + 2.8, 0, OZ + D / 2 - 1.0); player.rotation.y = Math.PI;
      deps.setBounds({ x0: OX - W / 2 + 0.4, x1: OX + W / 2 - 0.4, z0: OZ - D / 2 + 0.4, z1: OZ + D / 2 - 0.3 }); deps.snapCam();
      const b = deps.buurt && deps.buurt(); if (b && b.route && /Cijfer/.test(b.route.name || '')) b.clearRoute();
      deps.toast('CIJFER & CO', met() ? 'Henk looks up from his spreadsheet.' : 'Administratiekantoor. It smells of paper and filter coffee.', 2.6); });
  }
  function leave(quick) {
    if (!inside) return; const r = room;
    const go = () => { inside = false; r.g.visible = false; r.henk.visible = false; r.light.intensity = 0; r.glow.intensity = 0; deps.setBounds(null); player.position.set(HENK_DOOR.x, 0, HENK_DOOR.z + 0.5); player.rotation.y = 0; deps.snapCam(); };
    if (quick) go(); else fadeTo(go);
  }
  // the street side: his door, and the Porsjee at the kerb
  deps.addInteract({ pos: () => new THREE.Vector3(HENK_DOOR.x, 0, HENK_DOOR.z), r: 1.4, enabled: () => !inside && !deps.busy() && deps.ready(),
    label: () => `Cijfer & Co · Henk's office${!met() && state.money >= 5000 * M ? '  (!)' : ''}`, act: enter });
  let car = null;
  { car = makeCar(THREE, deps.canvasTex, { profile: PORSJEE, paint: 0x1f3c78, rand: () => 0.5, plate: 'HC-19-79' });
    car.position.set(HENK_CAR.x, 0, HENK_CAR.z); scene.add(car);
    const L = 1.62; for (const sd of [1, -1]) { // frog-eye headlights up on the wings, and a chrome ring around each
      const hl = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10, 0, Math.PI), new THREE.MeshStandardMaterial({ color: 0xf4f6fa, emissive: 0x888888, roughness: 0.1, metalness: 0.2 })); hl.rotation.y = Math.PI / 2; hl.rotation.z = -0.35; hl.position.set(L + 0.1, 0.74, sd * 0.58); car.add(hl);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.02, 6, 16), new THREE.MeshStandardMaterial({ color: 0xdfe4ea, roughness: 0.15, metalness: 1 })); ring.rotation.y = Math.PI / 2; ring.rotation.x = 0.35; ring.position.set(L + 0.1, 0.74, sd * 0.58); car.add(ring); }
    const half = car.userData.half, w = car.userData.width; deps.solid(HENK_CAR.x - half, HENK_CAR.x + half, HENK_CAR.z - w / 2 - 0.05, HENK_CAR.z + w / 2 + 0.05); }
  const CAR_LINES = [
    ['Eddy Jr.', 'A Porsjee 911. Oceaanblauw. On a bookkeeper\'s salary.'], ['Eddy Jr.', 'Plate HC-19-79. Henk Cijfer, since 1979. Of course.'],
    ['Eddy Jr.', 'There is a parking disc on the dashboard, set to the exact minute.'], ['Eddy Jr.', 'Not a scratch. He parks it ten centimetres from the kerb. I measured. He probably measured too.'],
  ];
  let carN = 0;
  deps.addInteract({ obj: car, pos: () => car.position, r: 2.4, enabled: () => !inside && !deps.busy() && deps.ready() && player.position.z > -4.6, label: () => "Henk's Porsjee 911", act: () => { const l = CAR_LINES[(carN++) % CAR_LINES.length]; deps.dialogue([l, ...(met() && carN % 2 === 0 ? [[HENK, 'Company car. Fully deductible. And don\'t lean on it.']] : [])]); } });

  // ---------------------------------------------------------------- his texts: a card like McWey's, an inbox in the Shmokia
  const card = document.createElement('div');
  card.id = 'henksms';
  card.style.cssText = 'position:fixed;right:18px;bottom:180px;display:none;align-items:center;gap:10px;max-width:290px;padding:8px 12px 8px 8px;background:rgba(14,22,44,.95);border:2px solid #e8c46a;border-radius:12px;color:#f2ead8;font:400 14px Rubik,Arial,sans-serif;z-index:30;box-shadow:0 0 14px rgba(232,196,106,.35);cursor:pointer';
  card.innerHTML = `<img src="${IMG}" alt="Henk" style="width:40px;height:50px;object-fit:cover;border:2px solid #e8c46a;border-radius:6px;flex:none"><div><b style="display:block;color:#e8c46a;font-weight:700;font-size:12px;letter-spacing:1px">SMS · HENK CIJFER <span class="hk-n"></span></b><span class="hk-t" style="white-space:pre-line;display:block"></span></div>`;
  document.body.appendChild(card);
  card.addEventListener('pointerdown', (ev) => ev.stopPropagation());
  card.addEventListener('click', (ev) => { ev.stopPropagation(); card.style.display = 'none'; show = 0; });
  let q = [], gap = 0, show = 0, held = 0, wait = 140 + Math.random() * 160;
  const queue = (lines) => { for (const t_ of lines) q.push(t_); };
  function pop() {
    const m = q.shift(), s = S();
    s.sms.push({ t: m, d: day() }); if (s.sms.length > 40) s.sms.splice(0, s.sms.length - 40);
    s.unread++;
    card.querySelector('.hk-t').textContent = m; card.querySelector('.hk-n').textContent = s.unread > 1 ? `(${s.unread})` : '';
    card.style.display = 'flex'; show = 3.4; gap = 1.4 + Math.random() * 1.4;
    deps.beep(1318, 0.05, 'square', 0.025); setTimeout(() => deps.beep(1318, 0.05, 'square', 0.025), 110);
  }
  const othersShowing = () => ['razsms', 'blksms', 'mcwsms'].some((id) => { const e = document.getElementById(id); return e && e.style.display !== 'none' && e.style.display !== ''; });
  function burst() {
    const s = S(), pool = [];
    if (state.money > 15000 * M && !covered()) pool.push(['Eddy. Henk.', `You are walking around with ${fmt(state.money)}.`, 'My spreadsheet is sweating.', 'Come by the office. Bring the shoebox.']);
    { const t_ = tipLine(); pool.push(['From the spreadsheet:', `${t_.name} goes ${t_.up ? 'up' : 'down'} tomorrow.`, 'This is not financial advice.', 'It is, though.']); }
    pool.push(['Bonnetjes, Eddy.', 'BONNETJES.', 'Every receipt. The diesel, the coffee, the Naknikim\'s stroopwafels.']);
    const B = deps.bills && deps.bills(), owe = B ? B.items().reduce((a, x) => a + x.amt, 0) : 0;
    if (owe > 0) pool.push([`Reminder: Monday the bills come. About ${fmt(owe)}.`, 'Erfpacht waits for nobody. Not even for me.']);
    if (s.books != null && day() - s.books >= 6) pool.push(['Your books go stale tomorrow.', 'Papers older than a week, the inspector laughs at.', 'Come by if you want them redone.']);
    pool.push(['Henk here.', 'Did you know the Porsjee is fiscally a company car?', 'It is. I checked. Four times.'], ['I fixed a rounding error of 3 cents today.', 'Just wanted to share that with someone.', 'You are the someone.'], ['Do you keep your cash in the warehouse?', 'Don\'t answer that by text.']);
    queue(rnd(pool));
  }
  // the first contact: he rings once Eddy has something to count
  function introCall() {
    deps.dialogue([
      [HENK_TEL, 'Eddy & Zn? Henk Cijfer. Bookkeeper. I did your father\'s books for twenty-two years.'],
      [HENK_TEL, 'I hear your till has fifty thousand Wilders in it. That is the moment a man needs a bookkeeper. Before the tax inspector finds you.'],
      [HENK_TEL, 'My office is on the kade, past Tryshtahn\'s showroom. Cijfer & Co. You can\'t miss it, there is a blue Porsjee in front of it.'],
      ['Eddy Jr.', 'A bookkeeper with a Porsjee?'],
      [HENK_TEL, 'Company car. Come by when it suits you. The coffee is bad, the advice is good.'],
    ], () => { S().called = true; const b = deps.buurt && deps.buurt(); if (b) b.setRoute('henk'); deps.save(); });
  }
  const introMissed = () => { deps.toast('VOICEMAIL: HENK CIJFER', '"Eddy, Henk Cijfer, your father\'s bookkeeper. Come by my office on the kade, Cijfer & Co. Past the car showroom."', 5); S().called = true; deps.save(); };
  function update(dt) {
    if (inside && room) { // he types, looks up now and then; the screen refreshes
      t += dt; typeT -= dt;
      const u = room.henk.userData, burstOn = Math.sin(t * 0.7) > -0.4;
      u.arms[0].rotation.x = -1.15 + (burstOn ? Math.sin(t * 17) * 0.06 : 0); u.arms[1].rotation.x = -1.15 + (burstOn ? Math.sin(t * 15 + 1) * 0.06 : 0);
      const dx = player.position.x - room.henk.position.x, dz = player.position.z - room.henk.position.z, look = dx * dx + dz * dz < 9 ? Math.max(-0.5, Math.min(0.5, Math.atan2(dx, dz) * 0.6)) : 0;
      room.henk.rotation.y += (look - room.henk.rotation.y) * Math.min(1, dt * 2);
      if (typeT <= 0) { typeT = 0.6; refreshScreen(Math.floor(t * 1.6) % 2 === 0); if (burstOn && Math.random() < 0.5) deps.beep(2400 + Math.random() * 400, 0.012, 'square', 0.006); }
      room.glow.intensity = 0.85 + Math.sin(t * 3) * 0.03;
    }
    if (show > 0 && (show -= dt) <= 0) card.style.display = 'none';
    if (deps.busy()) { if (card.style.display !== 'none') { card.style.display = 'none'; held = Math.max(show, 2.5); } show = 0; return; }
    if (held > 0) { show = held; held = 0; card.style.display = 'flex'; }
    const ph = deps.phone(), phBusy = !ph || ph.isOpen || ph.ringing;
    if (q.length) { if (!phBusy && !othersShowing() && (gap -= dt) <= 0) pop(); return; }
    if (!deps.ready()) return;
    const s = S();
    if (!met()) { // the intro call, once a market day until it got through
      if (state.money >= 5000 * M && !s.called && s.tried !== day() && !phBusy && !inside && (wait -= dt) <= 0) { s.tried = day(); wait = 20; ph.ringWith('henkhi', { name: 'Henk Cijfer', img: IMG, talk: introCall, missed: introMissed }); }
      return;
    }
    if (s.day !== day()) { s.day = day(); s.burst = 0; }
    if (!s.burst && !inside && (wait -= dt) <= 0) { wait = 220 + Math.random() * 200; s.burst = 1; burst(); gap = 0; }
  }

  // ---------------------------------------------------------------- the Shmokia
  function phoneCall(ctx) {
    ctx.close();
    deps.dialogue([[HENK_TEL, rnd(['Cijfer & Co, Henk speaking. ...Ah, Eddy.', 'Henk. You are calling during office hours. Good. Office hours are always.', 'Eddy. I had my hand on the phone already. I sensed a question.'])]], () =>
      deps.choice(HENK_TEL, '<i>Henk is on the line. You hear a calculator rattle.</i>', ['Tomorrow\'s prices?', 'How are my books?', 'Can you do my books?', 'Just calling'], (i) => {
        if (i === 0) { const tl = tipLine(); return deps.dialogue([[HENK_TEL, `${tl.line} Write it down. Not on your hand.`]]); }
        if (i === 1) { const L = booksText(); return deps.dialogue([[HENK_TEL, L[0]], [HENK_TEL, L[3]]]); }
        if (i === 2) return deps.dialogue([[HENK_TEL, covered() ? 'They are done, Eddy. Relax. Have a stroopwafel. Declare the stroopwafel.' : `Not by phone. Come to the office with the shoebox. ${fmt(fee())}, and the inspector only gets a fifth on your cash.`]], () => { if (!covered()) { const b = deps.buurt && deps.buurt(); if (b) b.setRoute('henk'); } });
        deps.dialogue([['Eddy Jr.', 'Just calling, Henk.'], [HENK_TEL, rnd(['Just calling. Nobody just calls a bookkeeper. ...That is nice, actually. Thank you.', 'Phone calls cost money, Eddy. This one is on me. I will write it off.', 'Ok. Hello. ...Hello. I am going back to my spreadsheet now.'])]]);
      }, 3));
  }
  const contact = () => (met() || econ.has('prognose') || S().called ? { l: 'Henk Cijfer', r: S().unread ? `${S().unread} sms` : '', go: 'henk' } : null);
  const screens = (ctx) => ({
    henk: () => {
      const s = S();
      if (!met()) return { t: 'Henk Cijfer', items: [{ l: 'Bellen', act: () => ctx.say('Henk: "Come to the office first, Eddy. Cijfer & Co, on the kade."') }, { l: 'Afspraak', act: () => { const b = deps.buurt && deps.buurt(); if (b) b.setRoute('henk'); ctx.close(); } }], foot: 'Cijfer & Co · op de kade' };
      return { t: 'Henk Cijfer', items: [
        { l: 'Bellen', act: () => phoneCall(ctx) },
        { l: 'Berichten', r: `${s.sms.length}`, go: 'henkSms' },
        { l: 'Tip?', act: () => { const tl = tipLine(); ctx.say(`Henk: "${tl.name} ${tl.up ? 'gaat omhoog. Koop vandaag.' : 'zakt. Wacht een dag.'}"`); } },
        { l: 'Afspraak', act: () => { const b = deps.buurt && deps.buurt(); if (b) b.setRoute('henk'); ctx.close(); } },
      ], foot: covered() ? 'Boeken: geregeld' : `Boeken laten doen: ${fmt(fee())}` };
    },
    henkSms: () => {
      const s = S(); s.unread = 0;
      const list = s.sms.slice().reverse();
      return { t: 'Henk > Berichten', items: list.length ? list.map((m) => ({ l: m.t.slice(0, 22) + (m.t.length > 22 ? '…' : ''), act: () => ctx.say(`dag ${m.d}: "${m.t}"`) })) : [{ l: '(nog niks)' }], foot: 'Bonnetjes bewaren.' };
    },
  });

  const camFocus = (p) => new THREE.Vector3(OX * 0.65 + p.x * 0.35, 0, (OZ - 1.4) * 0.7 + p.z * 0.3); // keep Henk's desk in frame
  const camHeight = () => D * 1.1 + 4.0;
  return { update, enter, leave, talk, inside: () => inside, camFocus, camHeight, covered, useCover, fee, contact, screens, text: queue, burst, intro: introCall, state: S, car, card, get room() { return room; } };
}
