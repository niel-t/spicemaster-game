import { baysOf, bayIn } from './kruising.js'; // the bays stop at the dwarsstraten
import { M } from './schaal.js'; // (2026-12-06) fixed money x M: order pay (the rescale missed this file)
// Tryshtahn's bestellingen (Tristan 2026-11-29): the car man at the east end of the kade has a side business. Once Eddy
// is a Kruidenhandelaar, Tryshtahn asks him for specific cars: a model, a colour, and where he saw it parked. Eddy finds
// it, "borrows" it like any parked car (js/bikes.js, the police in js/politie.js take it from there), drives it onto the
// werkplaats (in through the roll door) into the yellow AFLEVEREN box, and gets paid on the spot. Cash, no paperwork. For once.
//   · One order a day. A new one the day after a delivery (or after he calls one off).
//   · Three tiers, slow on purpose: little Dutch cars on the kade first (no alarm); after three deliveries the Volvos
//     and the T3 in one colour, on the kade or the Komijnstraat, half of them with an alarm; once Eddy is a Kruidenbaron
//     and has six cars behind him, now and then the Countach, always alarmed.
//   · He pays the "immigrant rate": half of what a local would get (venues.js's running joke). After eight cars and
//     Kruidenbaron he gives in: local price from then on.
//   · Every bump on the way costs 8% (not below half). With blue lights behind you he will not take it: lose them first.
// The order car is a real parked car (makeCar), placed in a free bay; js/main.js car() skips the bay while it is booked
// so a roam chunk built later does not park on top of it. State: state.dealer.orders (saved with state.dealer).
//
// deps: THREE, scene, player, state, day(), rank(), roam(), fiets(), politie(), makeCar(opts), solid(x0,x1,z0,z1), canvasTex,
//       RC, show (venues.show: the lot), dialogue, choice, toast, beep, addMoney, stats(), save(), refresh() (the objective)

const fmt = (n) => 'W ' + Math.round(n).toLocaleString('nl-NL');
const pick = (a) => a[Math.floor(Math.random() * a.length)];
// js/vehicles.js CAR_MODELS: 0 Volvo 240, 1 Opel Kadett, 2 Kever, 3 Lelijke Eend, 4 Volvo 245, 5 Countach, 6 VW T3, 7 Daf 33
const TIERS = [
  null,
  { models: [[7, 'Daf 33'], [3, 'Lelijke Eend'], [2, 'Kever'], [1, 'Opel Kadett']], local: 800, alarm: 0, back: false },
  { models: [[0, 'Volvo 240'], [4, 'Volvo 245'], [6, 'VW T3']], local: 1800, alarm: 0.5, back: true },
  { models: [[5, 'Countach']], local: 4800, alarm: 1, back: true },
];
for (const t of TIERS) if (t) t.local *= M;
const COLS = [['red', 0xc8102e, 'rode'], ['cream', 0xf2e8c8, 'crème'], ['blue', 0x1f4fa0, 'blauwe'], ['green', 0x2f6a3a, 'groene'], ['yellow', 0xe8b020, 'gele'], ['black', 0x1a1a1a, 'zwarte'], ['orange', 0xff7a3a, 'oranje'], ['pink', 0xff8fb8, 'roze'], ['silver', 0xd8d8d8, 'zilveren'], ['purple', 0x7a2a5a, 'paarse']];
const CLIENTS = ['a dentist from Amstelveen', 'a hockey dad from Het Gooi', 'a Belgian, do not ask', 'an influencer from Oud-Zuid', 'a man who only gives me his first name', 'a film student, he needs it for one scene', 'a collector in Wassenaar, very particular', 'my cousin. Do not tell him I charge him'];
const KADE = [['uitjesbuurt', 'Uitjesbuurt', -340, -220], ['spekbuurt', 'Spekbuurt', -220, -100], ['kroketkade', 'Kroketkade', 100, 220]];
const CROSS = [-330, -224, -104, 104, 210]; // (js/roam.js)
const KOMIJN_Z = -57; // the Komijnstraat parking strip (js/roam.js BZ: (bay + road) / 2)
const BOX = { x0: 72.2, x1: 77.2, z0: -12.2, z1: -7.4 }; // the AFLEVEREN box just inside the werkplaats roll door (js/tryshtahn.js, since 2026-11-30)

export function createAutoBestel(deps) {
  const { THREE, scene, player, state } = deps;
  const O = () => { const d = state.dealer && typeof state.dealer === 'object' ? state.dealer : (state.dealer = {}); const o = d.orders && typeof d.orders === 'object' ? d.orders : (d.orders = { yes: 0, n: 0, cur: null, next: 0, local: 0 }); o.n = o.n | 0; return o; };
  const unlocked = () => !!(state.dealer && state.dealer.seen) && deps.rank() >= 2 && state.step === 'free';
  let T = null; // the order car in the world: { g, sol, v, mark }

  // ---- the spots: free bays on the kade (south side, never across a joint door) and on the Komijnstraat
  function spots(back) {
    const out = [];
    for (const [, name, a, b] of KADE) for (let x = a + 2.8; x < b - 3; x += 5.6) if (x > a + 8 && x < b - 8 && bayIn(baysOf(a, b, a, CROSS), x)) out.push({ x, z: deps.RC + 4, where: `on the kade in the ${name}`, area: name });
    if (back) for (const [a, b, name] of [[-340, -220, 'Uitjesbuurt'], [-220, -100, 'Spekbuurt'], [-100, 100, 'Kipkruidenkwartier'], [100, 220, 'Kroketkade']]) for (let x = a + 2.8; x < b - 3; x += 5.6) if (CROSS.every((X) => Math.abs(x - X) > 11.5)) out.push({ x, z: KOMIJN_Z, where: name === 'Kipkruidenkwartier' ? 'in the Komijnstraat, right behind your own street' : `in the Komijnstraat behind the ${name}`, area: name });
    return out;
  }
  const taken = (x, z) => { const f = deps.fiets(); return !!(f && f.fleet.some((v) => v.kind === 'car' && v.obj.parent && Math.abs(v.obj.position.x - x) < 5 && Math.abs(v.obj.position.z - z) < 2.2)); };
  function newOrder() {
    const o = O(), r = deps.rank();
    const tier = o.n < 3 ? 1 : o.n >= 6 && r >= 3 && o.n % 2 === 0 ? 3 : 2;
    const TT = TIERS[tier], [m, model] = pick(TT.models), [cname, paint, nl] = pick(COLS);
    const pool = spots(TT.back).filter((s) => !taken(s.x, s.z) && Math.abs(s.x - player.position.x) > 30);
    const sp = pick(pool.length ? pool : spots(false));
    const local = Math.round(TT.local * (0.9 + Math.random() * 0.25) / 50) * 50;
    o.cur = { tier, m, model, cname, nl, paint, x: sp.x, z: sp.z, rot: Math.random() < 0.5 ? 0 : Math.PI, where: sp.where, area: sp.area, alarm: Math.random() < TT.alarm ? 1 : 0, local, client: pick(CLIENTS), dmg: 0, hinted: 0 };
    deps.save();
    return o.cur;
  }
  const carName = (c) => `${c.cname} ${c.model}`;
  const nlName = (c) => `${c.nl || c.cname} ${c.model}`; // the toasts and the [E] label: "de groene Daf 33 · even lenen"
  const payOf = (c) => { const o = O(), k = Math.max(0.5, 1 - 0.08 * (c.dmg || 0)); return Math.round((o.local ? c.local : c.local / 2) * k / 10) * 10; };

  // ---- the marker over the order car: a gel chevron (Aero), and the box in the werkplaats
  const markTex = deps.canvasTex(128, 160, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 120); gr.addColorStop(0, '#fff6d0'); gr.addColorStop(0.48, '#ffc840'); gr.addColorStop(0.52, '#f0a020'); gr.addColorStop(1, '#ffd060');
    g.beginPath(); g.moveTo(14, 18); g.quadraticCurveTo(14, 8, 26, 8); g.lineTo(102, 8); g.quadraticCurveTo(114, 8, 114, 18); g.lineTo(114, 92); g.quadraticCurveTo(114, 102, 102, 102); g.lineTo(80, 102); g.lineTo(64, 132); g.lineTo(48, 102); g.lineTo(26, 102); g.quadraticCurveTo(14, 102, 14, 92); g.closePath();
    g.fillStyle = gr; g.fill(); g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,.95)'; g.stroke();
    g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(64, 30, 42, 14, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#5a2a08'; g.font = '900 54px "Arial Black", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('W', 64, 60);
  });
  const mark = new THREE.Sprite(new THREE.SpriteMaterial({ map: markTex, depthTest: false, transparent: true, fog: false }));
  mark.scale.set(1.0, 1.25, 1); mark.renderOrder = 12; mark.visible = false; scene.add(mark);
  const boxTex = deps.canvasTex(512, 288, (g) => {
    g.clearRect(0, 0, 512, 288); g.strokeStyle = '#f2c31a'; g.lineWidth = 14; g.strokeRect(10, 10, 492, 268);
    g.save(); g.beginPath(); g.rect(24, 24, 464, 240); g.clip(); g.strokeStyle = 'rgba(242,195,26,.35)'; g.lineWidth = 12; for (let x = -300; x < 520; x += 46) { g.beginPath(); g.moveTo(x, 288); g.lineTo(x + 288, 0); g.stroke(); } g.restore();
    g.fillStyle = '#f2c31a'; g.font = '900 64px "Arial Black", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('AFLEVEREN', 256, 144);
  });
  const boxMat = new THREE.MeshBasicMaterial({ map: boxTex, transparent: true, depthWrite: false, opacity: 0.85 });
  const box = new THREE.Mesh(new THREE.PlaneGeometry(BOX.x1 - BOX.x0, BOX.z1 - BOX.z0), boxMat); box.rotation.x = -Math.PI / 2; box.position.set((BOX.x0 + BOX.x1) / 2, 0.045, (BOX.z0 + BOX.z1) / 2); box.renderOrder = 3; box.visible = false; scene.add(box);
  const inBox = (x, z) => x > BOX.x0 && x < BOX.x1 && z > BOX.z0 && z < BOX.z1;

  // ---- the order car
  function spawn(c) {
    const g = deps.makeCar({ model: c.m, paint: c.paint }); g.position.set(c.x, 0, c.z); g.rotation.y = c.rot; scene.add(g);
    const half = g.userData.half, W = g.userData.width;
    const sol = deps.solid(c.x - half, c.x + half, c.z - W / 2 - 0.05, c.z + W / 2 + 0.05);
    const v = deps.fiets().adopt(g, { kind: 'car', name: nlName(c), solid: sol, half, width: W });
    T = { g, sol, v, c };
  }
  function despawn() {
    if (!T) return;
    T.g.visible = false; T.sol.off = true; T.sol.moved = true; scene.remove(T.g); T = null;
  }
  const chunkVis = (x) => { const r = deps.roam(); if (!r) return true; const ch = r.chunks.find((q) => x >= q.a && x < q.b); return ch ? !!ch.vis : true; };
  const riding = () => { const f = deps.fiets(), v = f && f.current; return !!(T && v && v === T.v); };

  // ---- talking to Tryshtahn (js/venues.js asks first; true = handled here)
  function talk() {
    const o = O();
    if (!state.dealer || !state.dealer.seen || state.step !== 'free') return false;
    if (deps.rank() < 2) {
      if (deps.rank() >= 1 && !o.teased) { o.teased = 1; deps.save(); deps.dialogue([
        ['Tryshtahn', 'Eddy! Mengmeester now, I hear. Very nice. Very... small.'],
        ['Tryshtahn', 'When people on this kade say your name with respect, Kruidenhandelaar, come and see me. I have some side business. Very legal. Mostly.'],
      ]); return true; }
      return false;
    }
    if (!o.yes) { pitch(); return true; }
    if (o.cur) { reminder(); return true; }
    if (deps.day() < (o.next | 0)) { deps.dialogue([['Tryshtahn', pick(['No orders today, my brother. My client is still... getting used to his new car. Tomorrow.', 'Nothing today. Too hot. The cars are hot, the street is hot. Come back tomorrow.', 'Tomorrow, Eddy. Today I sell cars. Legally. It is exhausting.'])]]); return true; }
    give(); return true;
  }
  function pitch() {
    deps.dialogue([
      ['Tryshtahn', 'Eddy. My brother. Close the door. ...Yes, it is glass. Close it anyway.'],
      ['Tryshtahn', 'I have clients. Rich clients. They do not want a new car. They want a very specific car. A car that is already... parked somewhere.'],
      ['Eddy Jr.', 'You want me to steal cars.'],
      ['Tryshtahn', 'Borrow! Long-term. You drive it into my werkplaats, in the yellow box, I pay cash. No paperwork. For once in my life, no paperwork.'],
      ['Eddy Jr.', 'How much?'],
      ['Tryshtahn', 'For a local, eight thousand for a little Daf. For you... immigrant rate. Four thousand. Very standard.'],
      ['Eddy Jr.', 'Of course it is.'],
    ], () => deps.choice('Tryshtahn', 'So? You want the first order?', ['Deal. Which car?', 'Not now.'], (i) => {
      if (i !== 0) { deps.dialogue([['Tryshtahn', 'Think about it. The offer stands. The price also stands. The price always stands.']]); return; }
      O().yes = 1; give();
    }));
  }
  function give() {
    const c = newOrder(); spawn(c);
    const lines = [
      ['Tryshtahn', `My client, ${c.client}, wants a ${carName(c)}. I saw one ${c.where}.`],
      ['Tryshtahn', `Bring it into my werkplaats, the roll door next to the showroom, into the yellow box. ${fmt(c.local / (O().local ? 1 : 2))} cash${O().local ? '' : `. A local would get ${fmt(c.local)}, but you know how it is`}.`],
    ];
    if (c.alarm) lines.push(['Tryshtahn', 'One thing. This one has an alarm. The whole street will hear it. Be fast.']);
    if (O().n === 0) lines.push(['Tryshtahn', 'And Eddy: every scratch comes off your money. And if the politie is behind you, you keep driving past. I do not know you. I have never seen an immigrant in my life.']);
    deps.dialogue(lines, () => { deps.toast('BESTELLING', `A ${carName(c)}, ${c.where}. Drive it into the yellow box in Tryshtahn's werkplaats.`, 5); deps.refresh(); });
  }
  function reminder() {
    const c = O().cur;
    deps.choice('Tryshtahn', `The ${carName(c)}, ${c.where}. My client, ${c.client}, is waiting. Every day he calls. Every day I say "tomorrow".`, ['On it.', 'Forget this one.'], (i) => {
      if (i !== 1) return;
      if (riding()) return;
      despawn(); const o = O(); o.cur = null; o.next = deps.day() + 1; deps.save(); deps.refresh();
      deps.dialogue([['Tryshtahn', 'Fine, fine. I tell him the car went to Belgium. Everything goes to Belgium. Come back tomorrow for a new one.']]);
    });
  }

  // ---- hooks from js/main.js (the ride system)
  // returns true when this was the order car (main then skips its own theft witness)
  function onBorrow(v) {
    if (!T || v !== T.v) return false;
    const c = T.c, pol = deps.politie();
    if (c.alarm && !T.alarmed) {
      T.alarmed = true; let n = 0; const wail = () => { if (n++ > 10) return; deps.beep(n % 2 ? 980 : 760, 0.22, 'square', 0.05); setTimeout(wail, 260); }; wail();
      deps.toast('AUTOALARM!', 'WIEWOEWIEWOE. The whole street heard that. Go, go, go.', 3);
      if (pol) pol.witness('alarm', T.g.position.x, T.g.position.z);
    } else if (pol) pol.witness('theft', T.g.position.x, T.g.position.z);
    if (!T.told) { T.told = true; deps.toast(`IN DE ${nlName(c).toUpperCase()}`, 'Tryshtahn Auto is at the east end of the kade. In through the roll door, into the yellow box, and mind the paint.', 4); }
    deps.refresh();
    return true;
  }
  function onCrash(v, sp) {
    if (!T || v !== T.v || sp < 3) return;
    const c = O().cur; if (!c) return; c.dmg = (c.dmg || 0) + (sp > 9 ? 2 : 1);
    if (c.dmg >= 2 && !T.dmgSaid) { T.dmgSaid = true; deps.toast('KRAS!', `That is coming off your money. Now ${fmt(payOf(c))}.`, 2.5); }
  }
  const onLeave = (v) => { if (T && v === T.v) deps.refresh(); };

  function deliver() {
    const o = O(), c = o.cur, f = deps.fiets(), pay = payOf(c), dmgd = (c.dmg || 0) > 0;
    f.dismount(); despawn();
    o.cur = null; o.n += 1; o.next = deps.day() + 1;
    const goLocal = !o.local && o.n >= 8 && deps.rank() >= 3;
    deps.addMoney(pay); const st = deps.stats(); if (st) st.add('carOrders');
    deps.save(); deps.refresh();
    const L = [['Tryshtahn', `${pick(['Aaah! Look at her!', 'Beautiful! Like it came from the factory. Well. From the street.', 'My brother! Exactly what I ordered!'])} A ${carName(c)}${dmgd ? (c.dmg > 3 ? '. With a lot of new dents. Did you drive it through the Albert Cuyp?' : '. A small dent. I see it. My client will see it.') : '. Not one scratch.'}`]];
    L.push(['Tryshtahn', o.local ? `${fmt(pay)}, cash. Local price. Count it, I am honest now.` : `${fmt(pay)}, cash. A local would get double. You know how it is.`]);
    if (!o.local) L.push(['Eddy Jr.', pick(['I know exactly how it is.', 'One day I will buy this whole showroom. With my immigrant money.', 'Born. Here. Two hundred metres. That way.', 'Every time. Every single time.'])]);
    if (goLocal) {
      o.local = 1; deps.save();
      L.push(['Tryshtahn', 'You know what, Eddy? Eight cars. Not one question. Not one politie in my werkplaats. You are more Kaaslander than my cousin.']);
      L.push(['Tryshtahn', 'From today: local price. Double. Do not cry on the Phantom.']);
      L.push(['Eddy Jr.', '...I was BORN here.']);
      L.push(['Tryshtahn', 'And finally it shows! Tomorrow, new order.']);
    } else L.push(['Tryshtahn', pick(['Come back tomorrow, I will have a new order.', 'Tomorrow, new car. My clients never stop wanting.', 'Go, go. Tomorrow I have something new for you. Use the back door. ...There is no back door. Use the front door.'])]);
    deps.dialogue(L, () => deps.toast('BESTELLING AFGELEVERD', `+${fmt(pay)}${dmgd ? ` (${Math.round(Math.min(50, 8 * c.dmg))}% off for the damage)` : ''}. A new order tomorrow.`, 4));
  }

  // ---- the objective card while Eddy drives the order car
  function objective() {
    const c = O().cur; if (!c || !riding()) return '';
    const pol = deps.politie();
    if (pol && pol.wanted()) return `<b style="color:#ff8a6a">Lose the politie first.</b> Tryshtahn takes nothing with blue lights behind it.`;
    return `Drive the <b>${carName(c)}</b> to <b>Tryshtahn Auto</b> (east end of the kade): in through the <b>roll door</b>, into the <b>yellow box</b>. Now worth <b>${fmt(payOf(c))}</b>.`;
  }

  let t = 0, nagT = 0, wasIn = false, lastWanted = 0;
  function update(dt) {
    t += dt; if (nagT > 0) nagT -= dt;
    const o = O(), c = o.cur;
    if (c && !T && unlocked()) spawn(c); // after a load
    if (!c || !T) { mark.visible = false; box.visible = false; if (T && !c) despawn(); }
    else {
      const ride = riding(), moved = !!T.g.userData.moved, px = player.position.x, pz = player.position.z;
      const vis = moved || chunkVis(c.x); T.g.visible = vis; if (!moved) T.sol.off = !vis;
      const d = Math.hypot(T.g.position.x - px, T.g.position.z - pz);
      mark.visible = vis && !ride && d < 70; if (mark.visible) mark.position.set(T.g.position.x, 2.7 + Math.sin(t * 3) * 0.18, T.g.position.z);
      box.visible = true; boxMat.opacity = ride ? 0.65 + 0.3 * Math.sin(t * 5) : 0.55;
      if (!c.hinted && !moved && d < 60) { c.hinted = 1; deps.toast('BESTELLING', `The ${carName(c)} is parked around here. Look for the marker.`, 3.5); }
      const pol = deps.politie(), w = pol ? pol.wanted() : 0; if (ride && w !== lastWanted) { lastWanted = w; deps.refresh(); }
      if (ride) {
        const B = T.v.B, inside = inBox(B.x, B.z);
        if (inside && !wasIn) deps.beep(660, 0.08, 'sine', 0.04);
        wasIn = inside;
        if (inside && Math.abs(B.v) < 1.2) {
          if (w) { if (nagT <= 0) { nagT = 5; deps.toast('TRYSHTAHN', '"Not with the politie behind you! Drive! I do not know you!"', 3); } }
          else { deliver(); return; }
        }
      } else wasIn = false;
    }
    // somebody else's car in the box
    const f = deps.fiets(), v = f && f.current;
    if (v && v.kind === 'car' && !v.own && (!T || v !== T.v) && o.yes && inBox(v.B.x, v.B.z) && Math.abs(v.B.v) < 1.2 && nagT <= 0) {
      nagT = 6; deps.toast('TRYSHTAHN', c ? `"What is this? I said a ${carName(c)}. Take that back where you found it."` : '"I take orders, Eddy, not junk. Take it away before somebody sees it in my werkplaats."', 3.5);
    }
  }
  const reserved = (x, z) => { const c = O().cur; return !!(c && Math.abs(x - c.x) < 4.6 && Math.abs(z - c.z) < 2); };
  return { talk, update, onBorrow, onCrash, onLeave, objective, reserved, isTarget: (v) => !!(T && v === T.v), get car() { return T; }, O, test: { newOrder, give, deliver, spawn, despawn, BOX } };
}
