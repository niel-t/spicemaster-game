// Parkeren (2026-12-05, Tristan: "park correctly in bays: inside the lines, aligned, not blocking; badly parked = a fine").
// Amsterdam rules for the Oofmobiel (and any car of Eddy's own):
//  · Coming in slowly next to a bay, its white lines light up under the van: green when it fits (inside the lines, straight,
//    not sticking into the road), amber when it's crooked or over a line, red when it's all wrong. A chip says why.
//  · Netjes in a public bay: the ParkKaas app starts a parking session and charges by the hour when he drives off
//    (betaald parkeren 09:00-24:00, every bay in town; Eddy's own lot behind the warehouse is free).
//  · Badly parked and walked away: a handhaver comes along the pavement after a while and writes it up.
//      scheef / over de lijn / buiten de vakken: a naheffingsaanslag (js/garage.js tickets: two open ones and the gemeente
//        clamps the van, the tax inspector collects them with costs);
//      op de stoep / op het fietspad / op de zebra / midden op de rijbaan: a bekeuring via het CJIB that lands on the
//        Maandag bills (js/bills.js), and the street's traffic honks and steers round the van (js/straatleven.js, main.js).
//      Left in the road a second time round: another ticket on top, which usually means the wielklem.
//    Back at the van before the handhaver gets there: away with it. Once the pen is moving, too late.
//  · Every fine is a fact for Krant voor het Kaasvolk (js/kaasweer.js): the paper loves a bestelbus on the fietspad.
//
// deps: THREE, scene, fiets, streets() -> [street], privates() -> [{ x0, x1, z0, z1 }], makeHandhaver(), animate(p, v, dt),
//   personSay(p, text, col), toast(t, html, s), ticket(where) -> { fine, n, clamp }, cjib(amt, label), pay(n) -> paid amount,
//   note(kind, data), hour(), day(), paused(), clamped(), clampTarget() (the van that wears the clamp), player,
//   held(v)? -> true while the van has a reason to stand in the lane (a car right in front of it, the route's stop, the oprit)
// street: { name, x0, x1, rate, lanes: [z0, z1], bays: [{ z0, z1, road: +1 | -1, segs: [[x0, x1, ph]], skip(x)? }],
//   paves: [[z0, z1, 'stoep' | 'fietspad']], zebras: [[x0, x1]], walk: [z, ...] (pavement lines the handhaver walks) }

const BAY = 5.6; // the length of a bay between two white lines
const FINES = { stoep: 110, fietspad: 110, zebra: 140, rijbaan: 150 };
const LABEL = { netjes: 'NETJES IN HET VAK', prive: 'EIGEN TERREIN', scheef: 'SCHEEF IN HET VAK', lijn: 'OVER DE LIJN', twee: 'OVER TWEE VAKKEN', insteek: 'STEEKT IN DE RIJBAAN', buiten: 'BUITEN DE VAKKEN', stoep: 'OP DE STOEP', fietspad: 'OP HET FIETSPAD', zebra: 'OP DE ZEBRA', rijbaan: 'MIDDEN OP DE RIJBAAN' };
const WHY = { scheef: 'scheef geparkeerd', lijn: 'over de vaklijn', twee: 'over twee vakken', insteek: 'stak in de rijbaan', buiten: 'buiten de vakken', stoep: 'op de stoep', fietspad: 'op het fietspad', zebra: 'op een zebrapad', rijbaan: 'midden op de rijbaan' };
const HH_LINES = { start: ['Zo zo. Wat hebben we hier.', 'Foutparkeerder!', 'Kenteken... even kijken.', 'Dat dacht ik al.'], done: ['Bon. Fijne dag nog.', 'Staat in het systeem.', 'Volgende keer in het vak, hè.', 'Ik doe ook maar mijn werk.'], miss: ['Mazzel, vriend.', 'Volgende keer heb ik je.', 'Net op tijd, hè?'], late: ['Te laat, de bon staat er al in.', 'Nee nee, die is al geschreven.', 'Scanauto heeft je al, vriend.'] };
const pk = (a) => a[Math.floor(Math.random() * a.length)];
const fmt = (n) => 'W ' + (Math.round(n * 2) / 2).toLocaleString('nl-NL', { minimumFractionDigits: n % 1 ? 2 : 0 });

export function createParkeren(deps) {
  const { THREE, scene } = deps;
  // ---- the outline under the van: four flat bars on the bay's lines
  const mat = new THREE.MeshBasicMaterial({ color: 0x48e070, transparent: true, opacity: 0.85, depthWrite: false });
  const ring = new THREE.Group(); ring.visible = false; ring.renderOrder = 5;
  const bars = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat); m.rotation.x = -Math.PI / 2; ring.add(m); return m; });
  scene.add(ring);
  function outline(x0, x1, z0, z1, col) {
    const t = 0.16, y = 0.055, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, L = x1 - x0, W = z1 - z0;
    [[cx, z0, L + t, t], [cx, z1, L + t, t], [x0, cz, t, W], [x1, cz, t, W]].forEach(([x, z, a, b], i) => { bars[i].position.set(x, y, z); bars[i].scale.set(a, b, 1); });
    mat.color.setHex(col); ring.visible = true;
  }
  // ---- the chip over the speed pill
  const css = document.createElement('style');
  css.textContent = `#parkChip { position: fixed; left: 50%; top: 46px; transform: translateX(-50%); z-index: 9; pointer-events: none; display: none; padding: 4px 12px; border-radius: 12px;
      font: 800 12px Rubik, Arial, sans-serif; letter-spacing: .03em; color: #fff; background: rgba(20,20,20,.72); border: 2px solid #48e070; white-space: nowrap; text-shadow: 0 1px 0 #000; }
    #parkChip b { display: inline-block; width: 18px; height: 18px; line-height: 18px; margin-right: 6px; border-radius: 4px; background: #1f5fc8; color: #fff; text-align: center; font-size: 13px; }
    #parkChip small { font-weight: 600; opacity: .85; margin-left: 6px; }
    html.aero #parkChip { background: linear-gradient(180deg, rgba(255,255,255,.92), rgba(205,232,248,.84)); color: #12304a; text-shadow: none; font-family: "Aero Text", Selawik, Nunito, sans-serif; }
    body.touch #parkChip { top: 92px; }
    @media (max-width: 600px) { #parkChip, body.touch #parkChip { top: auto; bottom: 176px; } } /* an upright phone: the objective panel owns the top, the pedals the bottom */`;
  document.head.appendChild(css);
  const chip = document.createElement('div'); chip.id = 'parkChip'; document.body.appendChild(chip);
  let chipKey = '', chipT = 0;
  function showChip(kind, extra, col, hold = 0) {
    const key = kind + extra + col; if (key !== chipKey) { chipKey = key; chip.innerHTML = `<b>P</b>${LABEL[kind] || kind}${extra ? `<small>${extra}</small>` : ''}`; chip.style.borderColor = '#' + col.toString(16).padStart(6, '0'); }
    chip.style.display = 'block'; chipT = Math.max(chipT, hold);
  }
  const hideChip = () => { if (chipT > 0) return; chip.style.display = 'none'; chipKey = ''; };

  const fineOf = (k) => Math.max(5, Math.round(FINES[k] * (deps.fineMul ? deps.fineMul() : 1) / 5) * 5); // (2026-12-05) grows with Eddy's rank (js/boete.js)
  // ---- where is this car standing, and how well? v: a vehicle of the ride system (B: x, z, h; half, width)
  function judge(x, z, h, half, width) {
    const fx = Math.sin(h), fz = Math.cos(h), sx = Math.cos(h), sz = -Math.sin(h), L = half, W = width / 2;
    let xmin = 1e9, xmax = -1e9, zmin = 1e9, zmax = -1e9;
    for (const a of [-1, 1]) for (const b of [-1, 1]) { const cx = x + fx * L * a + sx * W * b, cz = z + fz * L * a + sz * W * b; xmin = Math.min(xmin, cx); xmax = Math.max(xmax, cx); zmin = Math.min(zmin, cz); zmax = Math.max(zmax, cz); }
    for (const p of deps.privates()) if (x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1) return { kind: 'prive', ok: true };
    const ang = Math.acos(Math.min(1, Math.abs(fx))) * 180 / Math.PI; // 0 = straight along the kerb
    for (const S of deps.streets()) {
      if (x < S.x0 || x > S.x1) continue;
      for (const zb of S.zebras || []) if (x + 0 > zb[0] - 0.4 && x < zb[1] + 0.4 && z > S.lanes[0] - 2.2 && z < S.lanes[1] + 2.2 && xmax > zb[0] && xmin < zb[1]) return { kind: 'zebra', S, fine: fineOf('zebra') };
      for (const bay of S.bays) {
        if (z < bay.z0 - 0.7 || z > bay.z1 + 0.7) continue;
        const sg = bay.segs.find((q) => x >= q[0] && x < q[1]); if (!sg || (bay.skip && bay.skip(x))) continue;
        const k = Math.floor((x - sg[2]) / BAY), bx0 = sg[2] + k * BAY, bx1 = bx0 + BAY;
        const overRoad = Math.max(0, bay.road > 0 ? zmax - bay.z1 : bay.z0 - zmin), overLine = Math.max(0, bx0 - xmin, xmax - bx1);
        const r = { S, bay, rect: [bx0, bx1, bay.z0, bay.z1], ang, overRoad, overLine };
        if (ang <= 10 && overRoad <= 0.6 && overLine <= 0.45) return { ...r, kind: 'netjes', ok: true }; // (2026-12-05) a little more room: a 5.2 m van in a 5.6 m bay
        if (overLine > 1.6) return { ...r, kind: 'twee', ticket: true };
        if (overRoad > 1.1) return { ...r, kind: 'insteek', ticket: true, block: overRoad > 1.6 };
        if (ang > 10) return { ...r, kind: 'scheef', ticket: true, soft: ang <= 16 && overRoad <= 0.7 };
        return { ...r, kind: overRoad > 0.4 ? 'insteek' : 'lijn', ticket: true, soft: overLine <= 0.8 && overRoad <= 0.7 };
      }
      const lap = Math.min(zmax, S.lanes[1]) - Math.max(zmin, S.lanes[0]);
      if (lap > 0.7) return { kind: 'rijbaan', S, fine: fineOf('rijbaan'), block: true };
      for (const pv of S.paves || []) if (z > pv[0] && z < pv[1]) return { kind: pv[2], S, fine: fineOf(pv[2]) };
    }
    return null; // somewhere the rules don't reach (a plein, a dwarsstraat, the far quay): nobody minds
  }
  const judgeV = (v) => judge(v.B.x, v.B.z, v.B.h, v.half || 2.2, v.width || 1.8);
  const colOf = (j) => (j.ok ? 0x48e070 : j.soft ? 0xf2b234 : 0xe8402a);

  // ---- sessions (paid parking) and cases (a handhaver on the way)
  let session = null, cases = [], hh = null, nets = 0, netDay = -1, slowT = 0, stopT = 0, lastJ = null;
  const S0 = () => deps.state ? (deps.state.parkeer || (deps.state.parkeer = { fines: 0, bonnen: 0, netjes: 0, paid: 0 })) : { fines: 0, bonnen: 0, netjes: 0, paid: 0 };
  function onLeave(v) {
    if (!v || v.kind !== 'car') return;
    const j = judgeV(v); lastJ = j; if (!j) return;
    if (j.ok) {
      showChip(j.kind, j.kind === 'netjes' ? (v.own && j.S.rate ? `ParkKaas loopt · ${fmt(j.S.rate)}/u` : 'mooi') : '', 0x48e070, 2.5);
      if (j.kind === 'netjes') { S0().netjes++; const d = deps.day(); if (netDay !== d) { netDay = d; nets = 0; } if (++nets === 5) deps.note('parkeerNetjes', { n: nets }); }
      if (v.own && j.kind === 'netjes' && j.S.rate) session = { v, h: deps.hour(), day: deps.day(), rate: j.S.rate, name: j.S.name, t: performance.now(), x: v.B.x, z: v.B.z };
      return;
    }
    showChip(j.kind, j.fine ? 'bekeuring dreigt' : 'handhaving loopt rond', colOf(j), 3);
    if (!v.own) return; // a borrowed car: its owner gets the post
    if (j.soft && Math.random() < 0.5) return; // a bit crooked: most handhavers let it go
    const delay = j.block ? 12 + Math.random() * 8 : j.fine ? 25 + Math.random() * 20 : 45 + Math.random() * 45;
    cases = cases.filter((c) => c.v !== v);
    cases.push({ v, j, t: delay, x: v.B.x, z: v.B.z, step: 0, name: j.S ? j.S.name : '' });
    if (j.kind === 'rijbaan' || j.kind === 'zebra') deps.toast(LABEL[j.kind], `You left the ${v.name || 'van'} ${WHY[j.kind]}. The street is honking already, and a handhaver won't be far.`, 3);
  }
  function onMount(v) {
    if (session && session.v === v) { // drive off: the app stops the session and charges it
      const s = session; session = null;
      const real = (performance.now() - s.t) / 1000; if (real < 20) return;
      const on = (h) => Math.max(9, Math.min(24, h)), h1 = deps.hour() + (deps.day() - s.day) * 24, hrs = (deps.day() === s.day ? on(h1) - on(s.h) : (24 - on(s.h)) + Math.max(0, on(deps.hour()) - 9));
      const cost = Math.min(18, Math.max(0, Math.round(hrs * s.rate * 2) / 2)); if (cost < 0.5) { showChip('netjes', 'ParkKaas: gratis (avond)', 0x48e070, 2.5); return; }
      const paid = deps.pay(cost); S0().paid += paid;
      showChip('netjes', `ParkKaas ${fmt(paid)} · ${hrs.toFixed(1).replace('.', ',')} u in ${s.name}`, 0x48e070, 3);
    }
    for (const c of cases) if (c.v === v) { // back in time?
      if (c.step >= 2) { if (hh) deps.personSay(hh.p, pk(HH_LINES.late), '#ffd23a'); continue; } // the pen was moving: the fine stands
      if (hh && hh.c === c) { deps.personSay(hh.p, pk(HH_LINES.miss), '#ffd23a'); hh.st = 'leave'; }
      c.dead = true;
    }
    cases = cases.filter((c) => !c.dead);
  }
  function fine(c) {
    const j = c.j, where = c.name || 'Kipkruidenkwartier', st = S0();
    if (j.fine) {
      deps.cjib(j.fine, `${WHY[j.kind]} · ${where}`); st.fines++;
      deps.toast('BEKEURING', `${fmt(j.fine)} for parking ${WHY[j.kind]} in ${where}. The CJIB sends the letter, with W 9 administratiekosten.`, 4);
      deps.note('parkeer', { how: j.kind, where, amt: j.fine });
    }
    if (j.ticket || j.block) {
      const r = deps.ticket(`${WHY[j.kind]}, ${where}`); st.bonnen++;
      deps.toast(r.clamp ? 'WIELKLEM!' : 'NAHEFFINGSAANSLAG', r.clamp ? `${WHY[j.kind]} in ${where}: ${fmt(r.fine)}, and that's your ${r.n === 2 ? 'second' : r.n === 3 ? 'third' : r.n + 'th'} open ticket. The gemeente put a clamp on the front wheel.` : `${fmt(r.fine)} for parking ${WHY[j.kind]} in ${where}. Two open tickets and the gemeente clamps the van.`, 4.5);
      if (!j.fine) deps.note('parkeer', { how: j.kind, where, amt: r.fine });
    }
    if (j.block && !c.again) { c.again = true; c.t = 40; c.step = 0; c.done = false; return; } // still in the road in 40 s: another one
    c.done = true;
  }
  function spawnHH(c) {
    const p = deps.makeHandhaver(), S = c.j.S, walk = S && S.walk && S.walk.length ? S.walk.reduce((a, b) => (Math.abs(b - c.z) < Math.abs(a - c.z) ? b : a)) : c.z + 3;
    const from = Math.random() < 0.5 ? -1 : 1; p.position.set(c.x + from * 24, 0, walk); scene.add(p);
    const v = c.v, side = Math.sign(walk - c.z) || 1, W = (v.width || 1.8) / 2 + 0.55;
    hh = { p, c, st: 'walk', walk, tx: c.x, tz: c.z + side * W, t: 0, said: false };
  }
  function hhTick(dt) {
    if (!hh) return;
    const p = hh.p, c = hh.c;
    const go = (tx, tz, sp) => { const dx = tx - p.position.x, dz = tz - p.position.z, L = Math.hypot(dx, dz); if (L < 0.08) return true; const s = Math.min(L, sp * dt); p.position.x += dx / L * s; p.position.z += dz / L * s; p.rotation.y = Math.atan2(dx, dz); deps.animate(p, sp, dt); return false; };
    if (hh.st === 'walk') { const along = Math.abs(p.position.x - hh.tx) > 0.2; if (along) go(hh.tx, hh.walk, 1.5); if (!along && go(hh.tx, hh.tz, 1.2)) { hh.st = 'write'; hh.t = 4.5; c.step = 2; deps.personSay(p, pk(HH_LINES.start), '#ffd23a'); } }
    else if (hh.st === 'write') { p.rotation.y = Math.atan2(c.x - p.position.x, c.z - p.position.z); deps.animate(p, 0, dt); const a = p.userData.arms; if (a) { a[1].rotation.x = -1.2 + Math.sin(performance.now() * 0.02) * 0.08; a[0].rotation.x = -0.9; }
      hh.t -= dt; if (hh.t <= 0) { fine(c); deps.personSay(p, pk(HH_LINES.done), '#ffd23a'); hh.st = 'leave'; hh.t = 0; } }
    else { hh.t += dt; const d = p.position.x > deps.player.position.x ? 1 : -1; go(p.position.x + d * 3, hh.walk, 1.4); if (Math.abs(p.position.x - deps.player.position.x) > 40 || hh.t > 40) { scene.remove(p); hh = null; } } // off down the street to the next one
  }
  // the wielklem: a yellow clamp on the front wheel of the van while the gemeente has one on it
  let klem = null;
  function clampTick() {
    const on = deps.clamped && deps.clamped(), v = on && deps.clampTarget ? deps.clampTarget() : null;
    if (!v) { if (klem && klem.parent) klem.parent.remove(klem); return; }
    if (!klem) {
      klem = new THREE.Group(); const y = new THREE.MeshLambertMaterial({ color: 0xf2d000 }), bk = new THREE.MeshLambertMaterial({ color: 0x1a1a1a });
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.06, 14), y); plate.rotation.x = Math.PI / 2; klem.add(plate);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.62, 0.08), y); arm.position.set(0.18, 0.12, 0.05); arm.rotation.z = -0.5; klem.add(arm);
      const lock = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.12), bk); lock.position.set(0, 0, 0.06); klem.add(lock);
    }
    if (klem.parent === v.obj) return;
    const o = v.obj, ws = o.userData.wheels || []; let best = null, bx = -1e9;
    o.updateMatrixWorld(true);
    for (const w of ws) { const q = o.worldToLocal(w.getWorldPosition(new THREE.Vector3())); if (q.x - Math.abs(q.z) * 0.01 > bx && q.z > 0) { bx = q.x; best = q; } }
    const pos = best || new THREE.Vector3((v.half || 2.4) * 0.62, 0.36, (v.width || 2) / 2);
    klem.position.set(pos.x, pos.y, pos.z + 0.12); o.add(klem);
  }
  // ---- per frame
  function update(dt) {
    chipT -= dt;
    const v = deps.fiets.current, B = v && deps.fiets.state;
    if (v && v.kind === 'car' && !(deps.paused && deps.paused())) {
      const slow = Math.abs(B.v) < 3.5; slowT = slow ? slowT + dt : 0; stopT = Math.abs(B.v) < 1.5 ? stopT + dt : 0;
      if (slow) {
        const j = judgeV(v);
        if (j && j.rect) { outline(j.rect[0], j.rect[1], j.rect[2], j.rect[3], colOf(j)); showChip(j.kind, j.kind === 'netjes' ? '' : j.kind === 'scheef' ? `${Math.round(j.ang)}°` : j.kind === 'lijn' || j.kind === 'twee' ? `${j.overLine.toFixed(1).replace('.', ',')} m` : j.kind === 'insteek' ? `${j.overRoad.toFixed(1).replace('.', ',')} m` : '', colOf(j)); }
        else { ring.visible = false; if (j && !j.ok && (j.kind !== 'rijbaan' || (stopT > 9 && !(deps.held && deps.held(v)))) && Math.abs(B.v) < 1.5) showChip(j.kind, j.fine ? `${fmt(j.fine)} boete` : '', 0xe8402a); else hideChip(); } // (playtest 2026-12-10 D1) queued behind a car, at the route's stop or a few seconds stood still is driving, not parking: the lane warning only after ~9 s with nothing in front
      } else { ring.visible = false; hideChip(); }
    } else { ring.visible = false; hideChip(); }
    if (deps.paused && deps.paused()) return;
    // the handhavers
    for (const c of cases) {
      if (c.done) continue;
      const o = c.v.obj; if (!o.visible || Math.hypot(o.position.x - c.x, o.position.z - c.z) > 1.2 || c.v.B.on) { if (!(hh && hh.c === c && c.step >= 2)) c.done = true; continue; }
      if (c.step === 0) { c.t -= dt; if (c.t <= 0) { const far = Math.hypot(deps.player.position.x - c.x, deps.player.position.z - c.z) > 48; if (far || hh) { fine(c); if (!c.done) c.t = 40; } else { spawnHH(c); c.step = 1; } } }
    }
    cases = cases.filter((c) => !c.done || (hh && hh.c === c));
    hhTick(dt); clampTick();
  }
  // for the paper: what the handhaving wrote up yesterday
  function stories(y) {
    const out = [], f = y.filter((q) => q.kind === 'parkeer'), n = y.find((q) => q.kind === 'parkeerNetjes');
    if (f.length >= 3) out.push({ p: 6, head: `Handhavers: "${f.length} tickets for one van in a day"`, body: `The same spice-yellow bestelbus, ${[...new Set(f.map((q) => q.where))].join(', ')}. "We know the kenteken by heart now," says a handhaver.` });
    else if (f.length) { const q = f[0], H = { rijbaan: [`Delivery van blocks ${q.where}: honking and a queue`, 'A bestelbus parked in the middle of the road. "Typical," says a cyclist squeezing past.'], fietspad: ['Van on the fietspad: cyclists furious', `In ${q.where} cyclists had to ride round a parked bestelbus. "This is Kaasland, not Belgium," one shouted.`], stoep: ['Van on the pavement again', `A mother with a bakfiets-pram had to take the road in ${q.where}. The handhaving wrote a ticket.`], zebra: ['Bestelbus parked on a zebra crossing', `Schoolchildren in ${q.where} had to walk round it. "Unbelievable," says the lollipop man.`] }[q.how];
      out.push({ p: 4.5, head: H ? H[0] : `Parking ticket in ${q.where}`, body: H ? H[1] : 'Parked outside the lines. The gemeente is "keeping an eye on it".' }); }
    if (n && !f.length) out.push({ p: 3, head: 'Spice trader parks between the lines', body: 'Five times in one day, neatly in the bay. Neighbours are suspicious: "What is he planning?"' });
    return out;
  }
  return { update, onLeave, onMount, judge, judgeV, stories, get cases() { return cases; }, get session() { return session; }, get hh() { return hh; } };
}
