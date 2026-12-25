// De scanauto (2026-12-25, Tristan: "the scan cars from Amsterdam are driving around, Eddy always gets frustrated with those. If you
// get a fine and the car is driving past you can smack it with your maboota and intimidate the driver to revoke it. They will then
// refer you to the municipality in the dialogue screen, and there is a chance that it gets revoked or the BOA gets called in.
// These are like wannabe police officers").
//
//  · A little white electric car of Gemeente Kaasland with a rack of cameras on the roof drives through the street now and then:
//    the kade, the Komijnstraat and the streets of every district. It drives in the ordinary traffic (js/main.js on the kade,
//    guest() in js/straatleven.js elsewhere), slowly, and scans what stands in the bays. Eddy has something to say about it.
//  · It knows who paid (js/parkeren.js scanned()): an unpaid bay or a badly parked van of his is a fine on the spot.
//  · With a fresh fine (today's or yesterday's) the car keeps coming by, with a red BON sign over the roof. The Maboota on the
//    bodywork stops it: chauffeur Sjors only drives, Eddy has to be at the gemeente, loket 9. Loket 9 takes the fine back, or
//    sends a BOA. One try per fine.
//  · Hit before it reached the van, the cameras are out: no fine this time. Without a fine to argue about it is plain vandalism.
//  · BOA Wesley: almost police. He comes running, out of breath: pay, laugh at his badge, or run for it (sprint: he has the legs
//    of a man with a desk). The Maboota on Wesley brings the real police (js/politie.js).
//
// deps: THREE, scene, player, state, traffic (the kade's cars), leven() (js/straatleven.js), RC, lifeWin(), seen(x, z), indoors(),
//   place() -> 'home' | a town | null (no streets here), owned() -> Eddy's own cars, parkeren(), makeCar(opts), signTex, lam, bubble(),
//   say(bub, t, col), personSay(p, t, col, name), makeBoa(), animate(p, v, dt), collide(pos, r), solid, beep, crunch(power),
//   dent(obj, P, n, power), hitPerson(p, f), isDown(p), letter(amt, label), fine(n) (scaled to his rank), riding(), day(), touch(),
//   dialogue(lines, done), choice(who, line, opts, cb, cancel), toast, tip(k), note(kind, data), rep(n, why), paused(), save()

const pk = (a) => a[Math.floor(Math.random() * a.length)];
const fmt = (n) => 'W ' + Math.round(n).toLocaleString('nl-NL');
const CAR = { n: 'Kaasje', W: 1.64, r: 0.2, wr: 0.28, body: [[-1.7, 0.3], [1.7, 0.3], [1.75, 0.72], [1.0, 0.9], [0.25, 1.46], [-1.45, 1.48], [-1.72, 1.0]], glass: [[0.95, 0.93], [0.26, 1.4], [-1.4, 1.42], [-1.6, 1.0]], lights: 'rect', tum: 0.12, d: { ws: [3, 4], rw: [6, 5], hood: [2, 3] } }; // electric: no grille
const SPEED = 5, DAMAGE = 180, HIT_R = 1.75; // m/s through the street; the BOA's fine at full tariff; how far the Maboota reaches a door
const WES = 'BOA Wesley', SJ = 'Chauffeur Sjors', ING = 'Loket 9 · Ingrid';

export const GRUMBLE = {
  pass: ['Daar heb je \'m weer. De gluurauto.', 'Elf camera\'s. Voor een parkeerplaats.', 'Ga echte boeven vangen, joh.', 'Vakantiefoto\'s van mijn banden, zeker.', 'Rij door! Er staat hier niks!', 'Straks scannen ze m\'n broodje.', 'Mijn kade. Hun camera\'s.', 'Kijk hem kruipen. Net een kakkerlak met stroom.'],
  drive: ['Schiet op, rijdende printer!', 'Dertig rijden en dan míj een bon geven...', 'Niet kijken, niet kijken, niet kijken.', 'Oh nee. Die weer.'],
  bon: ['NEE! Mijn paprikageld!', 'Vijf minuten! VIJF MINUTEN!', 'Kom hier, jij rijdende printer!', 'Dat is een maand saffraan!', 'Hij heeft niet eens geremd!'],
  again: ['Dáár is hij! Die van mijn bon!', 'Jij! JIJ! Stoppen!', 'Kom eens langs mijn Maboota, vriend.', 'Zelfde auto. Zelfde kop erachter.'],
};
const SJORS = { see: ['Oh nee. Niet die man.', 'Deurtjes op slot. Deurtjes op slot.', 'Gewoon doorrijden, Sjors...'], hit: ['HÉ!! MIJN SCANNER!', 'AAAH! De camera\'s!', 'Dit is een GEMEENTEAUTO!'], mad: ['Vandaal! U heeft niet eens een bon!', 'Ik heb u niks gedaan! Vandaag niet!', 'Dat kost mij een formulier!'], off: ['Ik wil hier weg.', 'Ik ga nooit meer door deze straat.', 'Dit staat niet in mijn functieomschrijving.'] };
const RUN_IN = ['STAAN BLIJVEN! *hijg* BOA!', 'Handhaving! *hijg* Niemand beweegt!', '*hijg* Verdachte... *hijg* in zicht.'], CHASE = ['STAAN BLIJVEN!', 'Ik ben bijna politie!', '*hijg* ...één momentje...', '*hijg* Mijn steek...', 'Ik heb hier een opleiding voor!'], LOST = ['*hijg* ...volgende keer...', 'Ik heb je gezicht! *hijg* Ongeveer!', 'Ik rende expres langzaam!'];

export function createScanauto(d) {
  const { THREE, player, traffic } = d;
  const St = () => (d.state.scan && typeof d.state.scan === 'object' ? d.state.scan : (d.state.scan = { hits: 0, won: 0, boa: 0, tries: [] }));
  // ---- the car: made once, the first time one is needed
  let g = null, rig = null, cam = null, dome = null, sign = null, flash = null, lv = null, sol = null;
  function build() {
    man = d.makeBoa(); // BOA Wesley: his model is finished in the background queue (js/characters.js), long before anybody phones him
    g = d.makeCar({ profile: CAR, paint: 0xf4f5f2, rand: () => 0.9 }); /* no stripe through the sign */ g.visible = false; d.scene.add(g);
    const u = g.userData, W = u.width || 1.64, wh = d.lam({ color: 0xe9ecee }), bk = d.lam({ color: 0x16181c }), bl = d.lam({ color: 0x1f4fa0 }), add = (geo, m, x, y, z, p) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); p.add(o); return o; };
    const tex = d.signTex([{ t: 'SCANAUTO', size: 58 }, { t: 'HANDHAVING · GEMEENTE KAASLAND', size: 27, color: '#ffd23a' }], '#1f4fa0', '#ffffff', 512, 128), sm = new THREE.MeshLambertMaterial({ map: tex });
    for (const s of [-1, 1]) { const p = add(new THREE.PlaneGeometry(1.9, 0.44), sm, -0.45, 0.66, s * (W / 2 + 0.035), g); if (s < 0) p.rotation.y = Math.PI; }
    rig = new THREE.Group(); rig.position.set(-0.55, 1.5, 0); g.add(rig);
    add(new THREE.BoxGeometry(1.15, 0.07, 1.2), wh, 0, 0.05, 0, rig); add(new THREE.BoxGeometry(0.5, 0.2, 0.5), bl, 0, 0.18, 0, rig);
    const eyes = new THREE.BoxGeometry(0.2, 0.17, 0.2); for (const [x, z] of [[0.45, 0.5], [0.45, -0.5], [-0.45, 0.5]]) add(eyes, bk, x, 0.17, z, rig);
    cam = add(eyes, bk, -0.45, 0.17, -0.5, rig); // the one that comes off
    dome = new THREE.Group(); dome.position.set(0, 0.42, 0); rig.add(dome); add(new THREE.CylinderGeometry(0.12, 0.14, 0.26, 10), bk, 0, 0, 0, dome); add(new THREE.BoxGeometry(0.08, 0.12, 0.3), new THREE.MeshBasicMaterial({ color: 0x58d8ff }), 0, 0.02, 0, dome);
    flash = add(new THREE.PlaneGeometry(5.4, 3.4), new THREE.MeshBasicMaterial({ color: 0xdff4ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }), 0, 0.07, 0, g); flash.rotation.x = -Math.PI / 2; flash.visible = false;
    const c = document.createElement('canvas'); c.width = 128; c.height = 150; const x = c.getContext('2d'); x.fillStyle = '#e0301e'; x.beginPath(); x.roundRect(6, 6, 116, 88, 18); x.fill(); x.beginPath(); x.moveTo(40, 90); x.lineTo(88, 90); x.lineTo(64, 142); x.closePath(); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 5; x.beginPath(); x.roundRect(10, 10, 108, 80, 14); x.stroke(); x.fillStyle = '#fff'; x.font = '900 42px Rubik, Arial'; x.textAlign = 'center'; x.fillText('BON!', 64, 65);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; sign = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); sign.scale.set(1.15, 1.35, 1); sign.renderOrder = 20; sign.visible = false; g.add(sign);
    u.bubble = d.bubble(); g.add(u.bubble); u.bubble.position.set(0, 2.7, 0);
    sol = d.solid(0, 0, 0, 0); sol.off = true; Object.assign(u, { model: 'scanauto', guest: true, dir: 1, v: 0, vmax: SPEED, solid: sol, blockT: 0, honkT: 0, hz: 1.15 });
  }
  // ---- on the road: in the kade's traffic list, or a guest in the district's
  let on = null, home = null; // on: 'kade' | 'leven'; home: the place it was put down in
  const ctl = () => (on === 'leven' ? lv : g.userData), driving = () => !!on && (on === 'kade' ? !g.userData.gone : lv.on);
  function off() {
    if (!on) return; if (on === 'kade') { const i = traffic.indexOf(g); if (i >= 0) traffic.splice(i, 1); sol.off = true; } else if (lv) d.leven().leave(lv);
    g.visible = false; on = null; sign.visible = false; flash.visible = false;
  }
  const M = { broke: false, seen: new Set(), talkT: 0, sawT: 0, fromVan: null, passT: 0, near: 1e9 };
  // put it on the street of (x, z), out of sight and on its way there
  function enter(x, z) {
    if (on) return false; const pl = d.place(); if (!pl) return false; if (!g) build();
    let ok = false;
    if (pl === 'home' && Math.abs(z - d.RC) < 12) {
      const [lo, hi] = d.lifeWin(), side = z < d.RC ? -1 : 1;
      for (const dir of [side, -side]) { for (const far of [62, 74, 50, 40, 32]) { const x1 = x - dir * far, z1 = d.RC + dir * 1.5; if (x1 < lo + 1 || x1 > hi - 1 || Math.abs(x1 - player.position.x) < 24 || d.seen(x1, z1) || traffic.some((o) => Math.abs(o.position.z - z1) < 1.5 && Math.abs(o.position.x - x1) < 11)) continue;
        const u = g.userData; g.position.set(x1, 0, z1); g.rotation.set(0, dir > 0 ? 0 : Math.PI, 0); Object.assign(u, { dir, v: SPEED, vmax: SPEED, z0: z1, hold: false, gone: false, swerve: null, waitObs: 0, blockT: 0, crashT: 0, progX: undefined, stuckT: 0, shoved: null }); traffic.push(g); on = 'kade'; ok = true; break; } if (ok) break; }
    } else { const L = d.leven(); if (L && L.on) { if (!lv) lv = L.guest(g); lv.vmax = SPEED; if (L.enter(lv, x, z)) { on = 'leven'; ok = true; } } }
    if (!ok) return false;
    home = pl; g.visible = true; Object.assign(M, { broke: false, talkT: 0, sawT: 0, passT: 0, near: 1e9 }); M.seen.clear(); hold(false); repair(); return true;
  }
  const hold = (h) => { ctl().hold = h; }, speed = (v) => { ctl().vmax = v; };
  function repair() { rig.rotation.set(0, 0, 0); cam.position.set(-0.45, 0.17, -0.5); cam.rotation.set(0, 0, 0); dome.rotation.set(0, 0, 0); }
  function breakRig() { M.broke = true; rig.rotation.set(0.16, 0.1, 0.12); cam.position.set(-0.6, -0.28, -0.72); cam.rotation.set(0.9, 0.3, 0.6); dome.rotation.set(0.7, 0, 0.3); }

  // ---- when it comes by: now and then of its own accord, for an unpaid van (send), and again and again while a fine can be argued about
  let nextT = 70 + Math.random() * 60, chances = 0, flashT = 0, barkT = 0, hinted = null, boa = null, pend = 0, st = '';
  const contest = () => { const p = d.parkeren(); return p ? p.contest() : null; };
  const eddySay = (list) => { if (barkT > 0) return; barkT = 14; d.personSay(player, pk(list), '#ffd36b', 'Eddy Jr.'); };
  function send(q) { if (on) { const p = g.position; return Math.abs(p.z - q.z) < 12 && (q.x - p.x) * ctl().dir > 0 && !M.broke; } return enter(q.x, q.z); }
  function fined() { chances = 4; nextT = 9 + Math.random() * 8; setTimeout(() => { if (!d.indoors() && !d.riding() && !d.state.inDialogue) { barkT = 0; eddySay(GRUMBLE.bon); } }, 1400); } // js/parkeren.js: a fine was written
  function scan(v) { // it rolls past one of Eddy's own
    const p = d.parkeren(); if (!p || M.broke) return; const r = p.scanned(v);
    if (!r) return; flashT = 0.5; flash.visible = true; d.beep(1500, 0.05, 'square', 0.035); setTimeout(() => d.beep(r === 'fined' ? 700 : 1900, 0.12, 'square', 0.035), 120);
    if (r === 'paid') d.say(g.userData.bubble, 'Piep. Betaald.', '#48e070'); else if (r === 'fined') { d.say(g.userData.bubble, 'Piep. BON!', '#ff5a3a'); nextT = 16 + Math.random() * 10; }
  }

  // ---- the Maboota on the bodywork (js/main.js doHit): true when it hit something of ours
  function melee(f, step) {
    if (boa && !d.isDown(boa.p) && boa.st !== 'gone') { const q = boa.p.position, dx = q.x - player.position.x, dz = q.z - player.position.z, L = Math.hypot(dx, dz); if (L < 1.7 && (dx * f.x + dz * f.z) / (L || 1) > 0.2) { hitBoa(f); return true; } }
    if (!on || st) return false;
    const c = ctl(), P = player.position, hw = (g.userData.width || 1.64) / 2, hl = g.userData.half || 1.75, qx = Math.max(g.position.x - hl, Math.min(g.position.x + hl, P.x)), qz = Math.max(g.position.z - hw, Math.min(g.position.z + hw, P.z)), dx = qx - P.x, dz = qz - P.z, L = Math.hypot(dx, dz);
    if (L > HIT_R || (L > 0.3 && (dx * f.x + dz * f.z) / L < 0.15)) return false;
    d.dent(g, new THREE.Vector3(qx, 0.75, qz), new THREE.Vector3(dx || f.x, 0, dz || f.z).normalize(), step === 2 ? 7 : 4.5); d.crunch(step === 2 ? 7 : 5);
    g.userData.dmg = Math.min(g.userData.dmg || 0, 0.4); breakRig(); hold(true); c.v = 0; St().hits++; d.say(g.userData.bubble, pk(SJORS.hit), '#ff7a1a'); d.rep(-1, 'hit the scan car with the Maboota');
    st = contest() ? 'talk' : 'mad'; pend = st === 'talk' ? 1 : 1.6; M.hard = step === 2; if (d.save) d.save(); return true;
  }
  const chance = () => { const s = St(), t = d.day(); s.tries = (s.tries || []).filter((q) => t - q < 3); return Math.max(0.25, 0.55 + (M.hard ? 0.08 : 0) - 0.1 * s.tries.length); }; // they know him by now
  function drive(line) { st = ''; hold(false); speed(8); if (line) setTimeout(() => { if (on) d.say(g.userData.bubble, line, '#e8a33d'); }, 500); }

  function talk() {
    const L = contest(), s = St(); if (!L) { drive(pk(SJORS.off)); return; }
    const first = !s.talks; s.talks = (s.talks | 0) + 1;
    const open = first ? [[SJ, 'HÉ! HÉ! Are you insane?! There are eleven cameras on this roof!'], ['Eddy Jr.', 'Ten.'], [SJ, '(looks up) ...There are ten cameras on this roof.']]
      : pk([[[SJ, 'You again! They gave me a colleague for this street, you know. He made it as far as the bakery.']], [[SJ, 'Not the roof! Please! Last time they took it off my holidays!']], [[SJ, 'I have a panic button now. (presses it) ...It turns on the windscreen wipers.']]]);
    d.dialogue(open, () => d.choice(SJ, `He holds the steering wheel with both hands. Your fine: <b>${fmt(L.amt)}</b>, ${L.why}, ${L.where}.`, ['(Slap the Maboota in your palm) "Take it back. Now."', '"Laden en lossen, vriend. I was loading."', '"Drive on. And look the other way next time."'], (i) => {
      if (i === 2) { d.dialogue([[SJ, 'I always look the other way, meneer. The cameras don\'t.']], () => drive(pk(SJORS.off))); return; } // the fine stays open to argue about
      const p = i === 0 ? chance() : chance() - 0.18, r = Math.random(), out = r < p ? 'won' : i === 0 || r > p + 0.42 ? 'boa' : 'no'; s.tries.push(d.day());
      const refer = i === 0 ? [[SJ, first ? 'I can\'t! I swear! The computer writes them, I only drive! I have a diploma in LEFT TURNS!' : 'I told you, I only drive! I don\'t even get to keep the pen!'], [SJ, 'You have to be at the gemeente for that. Loket 9. Open on Tuesday, from ten until ten past ten.'], ['Eddy Jr.', 'You have a phone. (slap) Call loket 9.']]
        : [[SJ, 'Loading what?'], ['Eddy Jr.', 'Paprika.'], [SJ, 'The whole time?'], ['Eddy Jr.', 'It was a lot of paprika.'], [SJ, 'I only drive, meneer. For stories you have to be at the gemeente. Loket 9. I can call them for you?']];
      const wait = first ? [['Gemeente Kaasland', '(panfluit music) Welkom bij de gemeente. There are... forty-seven... people waiting before you.'], ['Eddy Jr.', '(slap)'], ['Gemeente Kaasland', 'There are... zero... people waiting before you.']] : [['Gemeente Kaasland', pk(['(panfluit music) For a complaint about the panfluit, press 4.', '(panfluit music) Did you know you can also do this online? You can\'t, but did you know?', '(panfluit music) Your call is very important to somebody.'])]];
      d.dialogue([...refer, ...wait], () => (out === 'won' ? won() : out === 'boa' ? sendBoa() : no()));
    }, 2));
  }
  function won() {
    const p = d.parkeren(), R = p && p.revoke(); St().won++;
    d.dialogue([[ING, 'Loket 9, met Ingrid.'], ...pk([[[ING, 'Let me see the photo... That is a pigeon. A very sharp photo of a pigeon. No kenteken. Ingetrokken.']], [[ING, 'Eddy & Zn? My mother buys her paprikapoeder there! I see nothing. Fijne dag, jongen.']], [[ING, 'It is 16:29 and I close at 16:30. Withdrawn. Doei.']], [[ING, 'Is that Sjors screaming? Again? ...Ingetrokken. But tell him to breathe.']]]), [SJ, 'See? The system works. Can I have my camera back?']], () => {
      if (R) d.toast('BON INGETROKKEN', `${fmt(R.amt)} for parking ${R.why} in ${R.where}: gone.${R.unclamped ? ' The wheel clamp came off too.' : ''}`, 4.5); d.beep(880, 0.08, 'triangle', 0.05); setTimeout(() => d.beep(1320, 0.14, 'triangle', 0.05), 110);
      d.note('scanauto', { how: 'won', amt: R ? R.amt : 0 }); if (d.save) d.save(); chances = 0; drive(pk(SJORS.off)); });
  }
  function no() {
    const L = contest(); if (L) L.tried = true;
    d.dialogue([[ING, 'Loket 9, met Ingrid. Loading is fifteen minutes, meneer. Not a lifestyle.'], [ING, 'You can object in writing. Form 14B, in blue ink, in three copies, by post. We lose two of them here.'], ['Eddy Jr.', '...I\'ll pay the fine.'], [ING, 'Everybody does. Goedemiddag.']], () => { d.toast('BON BLIJFT STAAN', L && L.refs.some((r) => r.k === 'c') ? 'Loket 9 said no. The letter comes from the CJIB: Kaasmeister can still fight that one.' : 'Loket 9 said no. Pay it in the Garage tab, before there are two.', 4); if (d.save) d.save(); drive(pk(SJORS.off)); });
  }
  function sendBoa() {
    const L = contest(); if (L) L.tried = true; St().boa++;
    const first = St().boa === 1;
    d.dialogue([[ING, pk(['Loket 9, met Ingrid. ...Did somebody just HIT a gemeenteauto? I hear a stick. I know the sound of a stick.', 'Loket 9, met Ingrid. Sjors? Why are you whispering? ...Blijf waar je bent.'])], [ING, first ? 'I am sending you a BOA.' : 'I am sending Wesley. He has been waiting for this.'], ...(first ? [['Eddy Jr.', 'A what?'], [SJ, 'A BOA. Like a policeman. But from the toy shop.']] : [['Eddy Jr.', 'Not Wesley.'], [SJ, 'Always Wesley.']])], () => { d.note('scanauto', { how: 'boa' }); if (d.save) d.save(); drive('Succes, meneer!'); callBoa(); });
  }

  // ---- BOA Wesley: { p, st: 'run' | 'talk' | 'chase' | 'leave', t, stuck, ghost }
  let man = null;
  function callBoa() {
    if (boa) return; if (!man) { man = d.makeBoa(); } d.scene.add(man); man.visible = true; man.userData.down = 0;
    const from = g && on ? -ctl().dir : Math.random() < 0.5 ? -1 : 1, P = player.position; let x = P.x + from * 25; const [lo, hi] = d.lifeWin(); if (d.place() === 'home' && (x < lo + 3 || x > hi - 3)) x = P.x - from * 25;
    man.position.set(x, 0, P.z); boa = { p: man, st: 'run', t: 0, sayT: 0.3, stuck: 0, ghost: 0, lx: x, lz: P.z };
    d.toast('BOA ONDERWEG', 'Handhaving is sending somebody on foot. He is not police. He will tell you that he is almost police.', 4.5); if (d.tip) d.tip('boa');
  }
  function endBoa() { if (boa) { d.scene.remove(boa.p); boa.p.visible = false; boa.st = 'gone'; boa = null; } }
  const price = (k = 1) => d.fine(DAMAGE * k);
  function write(k, label) { const amt = price(k); d.letter(amt, label || 'Beschadiging van een scanauto'); return amt; }
  function leave(line) { if (!boa) return; boa.st = 'leave'; boa.t = 0; if (line) setTimeout(() => { if (boa && boa.st === 'leave') d.personSay(boa.p, line, '#d8f03a', WES); }, 400); if (d.save) d.save(); }
  function meet() {
    const s = St(), first = !s.met; s.met = (s.met | 0) + 1; boa.st = 'talk'; const amt = price();
    const hi = first ? [[WES, 'STAAN BLIJVEN! Hands where I can see them! *hijg* ...One moment. *hijg* I ran all the way from the bakery.'], ['Eddy Jr.', 'Are you police?'], [WES, 'Buitengewoon Opsporingsambtenaar. BUITENGEWOON. That means extraordinary.'], ['Eddy Jr.', 'So, no.'], [WES, 'I did the police exam. Four times. They said I was "too enthusiastic".']]
      : pk([[[WES, 'So. We meet again. I have a file on you. (it is a colouring book)'], ['Eddy Jr.', 'Hallo, Wesley.'], [WES, 'AGENT Wesley. ...BOA Wesley.']], [[WES, 'Suspect is large, blue shirt, smells of cumin. *into his collar* I have him.'], ['Eddy Jr.', 'There is no microphone in your collar.'], [WES, 'You don\'t know that.']], [[WES, 'Freeze! I am authorised to use... (looks in his belt) ...a stamp.']]]);
    d.dialogue(hi, () => d.choice(WES, `Beschadiging van een gemeentevoertuig: <b>${fmt(amt)}</b>, and the parking fine stands. He is writing already, with his tongue out.`, [`Take the fine (${fmt(amt)}, by post)`, '"Nice badge. Did it come with the cereal?"', 'Run for it'], (i) => {
      if (!boa) return;
      if (i === 0) { write(1); d.dialogue([[WES, 'Sign here. And here. And could you say "yes, officer"? Just once?'], ['Eddy Jr.', 'No.'], [WES, '...Fijne dag nog, burger.']], () => leave('Zaak gesloten. *salueert*')); }
      else if (i === 1) {
        if (Math.random() < 0.5) d.dialogue([[WES, 'It is a REAL badge! I have backup, you know! *into his portofoon* Assistentie! Kipkruidenkade! Code... big code!'], ['Portofoon', 'Wesley. This is the actual police. Get off this channel.'], [WES, '...They know my name.'], [WES, 'They know my NAME! This is the best day of my life. Go. Go home. I have to call my mother.']], () => { d.toast('GEEN BEKEURING', 'BOA Wesley is too happy to write anything. The parking fine still stands.', 3.6); leave('Mam? MAM! Ze kennen me!'); });
        else { const a = write(1.5, 'Beschadiging en belediging van een BOA'); d.dialogue([[WES, 'That is belediging van een ambtenaar in functie! Article 267! I know it by heart, it is on my mug!'], ['Eddy Jr.', 'You have a mug?'], [WES, `I have the SET. That makes ${fmt(a)}.`]], () => leave('En het WAS een duur pak cornflakes!')); }
      } else { boa.st = 'chase'; boa.t = 0; boa.sayT = 0.2; d.toast('RENNEN!', `BOA Wesley is after you. ${d.touch() ? 'SPRINT' : 'Shift'}: keep away from him until he is out of breath.`, 3); }
    }, 0));
  }
  function caught() { boa.st = 'talk'; const a = write(1.5, 'Beschadiging, en wegrennen voor een BOA'); d.dialogue([[WES, 'GOT YOU! *hijg* I got one! *hijg* Did anybody film that?!'], ['Eddy Jr.', 'I stopped for a bike.'], [WES, `Resisting a BOA: ${fmt(a)}. *hijg* Can you hold my cap? I need to sit down.`]], () => leave('Eén nul voor Wesley!')); }
  function lost(veh) { const plate = veh && Math.random() < 0.4; if (plate) write(1); d.toast('WESLEY GEEFT OP', plate ? `He is out of breath, but he can read a kenteken. The fine comes by post.` : 'Hands on his knees, on the kerb. No fine. He will say he let you go.', 3.6); leave(pk(LOST)); }
  function hitBoa(f) { boa.st = 'down'; boa.t = 0; d.personSay(boa.p, 'MIJN PORTOFOON! Die was van MIJ!', '#ff7a1a', WES); d.note('scanauto', { how: 'hit' }); d.hitPerson(boa.p, f); }
  const go = (B, tx, tz, sp, dt) => { // on foot, round what stands in the way; after a second against a wall he just comes through (a hedge, he says)
    const p = B.p, dx = tx - p.position.x, dz = tz - p.position.z, L = Math.hypot(dx, dz); if (L < 0.05) return; const s = Math.min(L, sp * dt); p.position.x += dx / L * s; p.position.z += dz / L * s; p.rotation.y = Math.atan2(dx, dz);
    if (B.ghost > 0) B.ghost -= dt; else d.collide(p.position, 0.3); const m = Math.hypot(p.position.x - B.lx, p.position.z - B.lz); B.stuck = m < s * 0.35 ? B.stuck + dt : 0; if (B.stuck > 0.8) { B.stuck = 0; B.ghost = 1.1; } B.lx = p.position.x; B.lz = p.position.z; d.animate(p, sp, dt); };
  function boaTick(dt) {
    const B = boa, p = B.p, P = player.position, L = Math.hypot(P.x - p.position.x, P.z - p.position.z); B.t += dt; B.sayT -= dt;
    if (d.isDown(p)) { B.st = 'down'; return; }
    if (B.st === 'down') { B.st = 'leave'; B.t = 0; d.personSay(p, 'Ik ga een formulier halen! Een GROOT formulier!', '#d8f03a', WES); return; } // back on his feet
    if (B.st === 'run') {
      if (B.sayT <= 0) { B.sayT = 3.4; d.personSay(p, pk(RUN_IN), '#d8f03a', WES); }
      if (d.indoors() || d.riding() || L > 60 || B.t > 40) { if (d.riding() && L < 20) lost(true); else { d.toast('WESLEY IS TE LAAT', 'By the time the BOA got there, there was nobody to shout at.', 3); leave(pk(LOST)); } return; }
      if (L > 1.7) go(B, P.x, P.z, 4.3, dt); else { d.animate(p, 0, dt); if (!d.state.inDialogue && !d.state.inPC) meet(); }
    } else if (B.st === 'chase') {
      if (B.sayT <= 0) { B.sayT = 2.6; d.personSay(p, B.t > 8 ? pk(CHASE.slice(2)) : pk(CHASE), '#d8f03a', WES); }
      const sp = B.t < 0.9 ? 0 : B.t < 6 ? 5.9 : Math.max(2.4, 5.9 - (B.t - 6) * 0.55); // fast for five seconds, then the stitch
      if (d.riding()) { lost(true); return; } if (d.indoors() || L > 21 || B.t > 15) { lost(false); return; }
      if (L < 1.05 && B.t > 1.2) { caught(); return; } if (sp > 0) go(B, P.x, P.z, sp, dt); else d.animate(p, 0, dt);
    } else if (B.st === 'leave') { const s = p.position.x > P.x ? 1 : -1; go(B, p.position.x + s * 4, p.position.z, 1.7, dt); if (L > 38 || B.t > 45) endBoa(); }
    else d.animate(p, 0, dt); // talking
  }

  // ---- per frame
  function update(dt) {
    const pl = d.place(), paused = d.paused(); barkT -= dt;
    if (on && (!pl || pl !== home || !driving())) { off(); st = ''; if (nextT < 20) nextT = 20; }
    if (boa && !pl) endBoa();
    if (flashT > 0) { flashT -= dt; flash.material.opacity = Math.max(0, flashT * 1.6); if (flashT <= 0) flash.visible = false; }
    if (on) {
      const c = ctl(), p = g.position, P = player.position, dx = p.x - P.x, dz = p.z - P.z, L = Math.hypot(dx, dz), cs = !M.broke && contest(); if (!paused) M.passT += dt;
      if (!M.broke) dome.rotation.y += dt * 7;
      sign.visible = !!cs && !st; if (sign.visible) { sign.position.set(-0.4, 2.75 + Math.sin(M.passT * 4) * 0.09, 0); }
      if (Math.abs(p.x - P.x) > 92 || M.passT > 120) { off(); return; }
      if (paused) return;
      // Eddy's own cars in the bays: scan each one once a pass, alongside it (or stuck behind it)
      if (!M.broke) { let slow = false; for (const v of d.owned()) { const o = v.obj; if (!o.visible || v.B.on || M.seen.has(v) || Math.abs(o.position.z - p.z) > 9) continue; const a = (o.position.x - p.x) * c.dir; if (Math.abs(a) < 1.2 || (c.v < 0.4 && a > 0 && a < 8)) { M.seen.add(v); scan(v); } else if (a > 0 && a < 9) slow = true; } speed(st ? SPEED : slow ? 3 : SPEED); }
      if (!d.riding() && L < 15 && !d.indoors() && !st) {
        if (cs) { if (hinted !== cs) { hinted = cs; d.toast('DE SCANAUTO', `That is the one that cost you ${fmt(cs.amt)}. ${d.touch() ? 'Walk up to it and hit it: <b>SLAAN</b>.' : 'Walk up to it and give it one with the Maboota.'} The driver might see reason.`, 4.5); if (d.tip) d.tip('scanauto'); } eddySay(GRUMBLE.again); if (!M.sawT && L < 9 && d.state.armed) { M.sawT = 1; d.say(g.userData.bubble, pk(SJORS.see), '#e8a33d'); } }
        else if (L < 13 && !M.sawT) { M.sawT = 1; if (d.tip) d.tip('scanauto'); eddySay(GRUMBLE.pass); }
      } else if (d.riding() && L < 13 && !M.sawT && d.riding().kind === 'car') { M.sawT = 1; eddySay(GRUMBLE.drive); }
      if (st && (pend -= dt) <= 0 && !d.state.inDialogue && !d.state.inPC) {
        if (st === 'talk') { st = 'busy'; talk(); }
        else if (st === 'mad') { const n = St().tries.filter((q) => q === d.day()).length; St().tries.push(d.day()); d.say(g.userData.bubble, pk(SJORS.mad), '#ff7a1a'); drive(); if (!boa && Math.random() < 0.35 + 0.35 * n) setTimeout(() => { if (d.place() && !d.indoors() && !d.riding() && !boa) callBoa(); }, 5000); }
      }
    } else if (pl && !paused && !d.indoors()) {
      nextT -= dt;
      if (nextT <= 0) { const ok = enter(player.position.x, player.position.z); const cs = contest(); if (ok) { if (cs && chances > 0) chances--; nextT = cs && chances > 0 ? 14 + Math.random() * 12 : 130 + Math.random() * 110; } else nextT = 5 + Math.random() * 5; }
    }
    if (boa && !paused) boaTick(dt);
  }
  // for the paper (js/parkeren.js stories): yesterday's facts
  function stories(y) {
    const f = y.filter((q) => q.kind === 'scanauto'), has = (k) => f.some((q) => q.how === k), out = [];
    if (has('hit')) out.push({ p: 6.5, head: 'BOA Wesley knocked over: "I saw my whole career"', body: 'It took four seconds. He asks the public for his portofoon, a green one, with a sticker of a tiger.' });
    else if (has('boa')) out.push({ p: 5, head: 'BOA Wesley: "It was just like a film"', body: 'A scan car was hit with a stick and handhaving came running. "I said FREEZE," says Wesley. Witnesses heard "one moment please".' });
    if (has('won')) out.push({ p: 5.5, head: 'Loket 9 withdraws parking fine: "It was a pigeon"', body: 'The driver of the scan car does not want to talk about it. He now eats his lunch with the doors locked.' });
    return out;
  }
  return { update, send, fined, melee, stories, enter, off, callBoa, people: () => (boa && boa.p.visible && boa.st !== 'down' ? [boa.p] : []), get on() { return on; }, get car() { return g; }, get ctl() { return on ? ctl() : null; }, get boa() { return boa; }, get st() { return st; }, get chances() { return chances; }, set nextT(v) { nextT = v; }, get nextT() { return nextT; } };
}
