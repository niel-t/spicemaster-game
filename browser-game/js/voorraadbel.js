// De voorraadbel (Tristan 2026-12-06): the Naknikim ring Eddy on the Shmokia when a raw spice for tonight's blend runs low,
// so he can order in time. Orders take ORDER_DAYS market days (express 1, +25%), so a warning only helps if it comes early.
//   Who rings: the home Naknik who'd notice first. Mengen + Werkethiek decide how many days of buffer he sees coming:
//   a sharp, diligent one rings with ~4 nights left (plenty of time for a normal order), a sloppy one only once it's
//   down to one night, or when the vat is already empty. Quirks shift it (Telt alles and Vroege vogel earlier, Altijd te
//   laat later) and colour the call. A napper (mood < 25) notices a day later.
//   What he says: which spice, roughly how many nights it lasts at tonight's pace, and whatever is already on its way.
//   Quick order: buy the suggested amount right from the call (2 days, or express if it's open), or open the Kruidenbeurs.
//   The call goes through phone.ringWith, so it waits for fights, menus and conversations like every other call.
// Lives in state.voorraad: { warned: { spiceId: { day, lvl } }, day (last call's market day) }.
import { MOQ, BUY_STEPS } from './schaal.js';

// deps: state, econ, crew, phone() -> phone api, dialogue, choice, toast, faces, drawFace, openPC(tab), busy(), save()
export function createVoorraadbel(d) {
  const { state, econ } = d;
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];
  const fmt = (n) => 'W ' + Math.round(n).toLocaleString('nl-NL');
  const S = () => { const v = state.voorraad && typeof state.voorraad === 'object' ? state.voorraad : (state.voorraad = {}); v.warned = v.warned || {}; return v; };
  const ingName = (id) => (econ.INGREDIENTS.find((g) => g.id === id) || { name: id }).name;
  const lc = (id) => ingName(id).toLowerCase().replace(/^zwarte /, '');

  // ---- how far ahead a Naknik looks: nights of stock left when he picks up the phone
  const QUIRK_DAYS = { 'Telt alles': 1, 'Vroege vogel': 0.5, 'Ruikt regen': 0.5, 'Altijd te laat': -1, 'Broodje-halfom-pauze': -0.5, 'Stiekeme proever': -0.5 };
  function lookAhead(m) {
    const s = (m.skill || 3) + (m.ethic || 3); // 2..10
    let t = s >= 9 ? 4 : s >= 7 ? 3 : s >= 5 ? 2 : s >= 3 ? 1 : 0.5;
    t += QUIRK_DAYS[m.quirk] || 0;
    if (m.mood < 25) t -= 1; // asleep on the sacks: he notices when he wakes up
    return Math.max(0.4, t);
  }
  const homeCrew = () => (Array.isArray(state.crew) ? state.crew : []).filter((m) => m && !m.away);
  const spotter = () => homeCrew().reduce((b, m) => (!b || lookAhead(m) > lookAhead(b) ? m : b), null);

  // ---- tonight's recipe, what it eats a night, what's on the shelves and on its way
  function forecast() {
    const e = econ.ensure(), b = econ.BLENDS.find((x) => x.id === e.order);
    if (!b || !b.mix || !econ.blendOpen(b)) return [];
    const kgNight = econ.dayKg() - econ.helpKg(); // Eddy's own hands today don't count for tomorrow
    if (kgNight <= 0) return [];
    const onWay = {}; for (const o of [...(e.inbound || []), ...(Array.isArray(e.dockIn) ? e.dockIn : [])]) onWay[o.id] = (onWay[o.id] || 0) + o.kg;
    // De Doseertoren (three or four blends): what each spice loses a night over all of tonight's blends, not the whole crew on the first one
    const uses = {}, L = econ.mixMax && econ.mixMax() > 2 && econ.chosen().length > 1 ? econ.mixPlan(kgNight, { free: true }).filter(([, kg]) => kg > 0) : [[b, kgNight]];
    for (const [x, kg] of L) for (const [id, w] of Object.entries(x.mix)) (uses[id] || (uses[id] = { use: 0, name: x.name })).use += kg * w / 10;
    return Object.entries(uses).map(([id, { use, name }]) => {
      const have = econ.GRADES.reduce((a, g) => a + econ.stockOf(id, g.id), 0), way = onWay[id] || 0;
      return { id, use, have, way, nights: (have + way) / use, shelf: have / use, blend: name };
    });
  }

  // ---- the quick order: enough for about a week at tonight's pace, in steps of MOQ, no more than his rank may order
  function gradeFor(id) {
    const open = econ.GRADES.filter((g) => !econ.gradeLock(g.id));
    const most = open.map((g) => [g.id, econ.stockOf(id, g.id)]).sort((a, b) => b[1] - a[1])[0];
    return most && most[1] > 0 ? most[0] : open.some((g) => g.id === 'std') ? 'std' : open[0].id;
  }
  function suggest(f) {
    const maxStep = BUY_STEPS.map(([q]) => q).filter((q) => !econ.qtyLock(q)).pop() || MOQ;
    const need = f.use * (econ.ORDER_DAYS + 5) - f.have - f.way;
    const kg = Math.min(maxStep, Math.max(MOQ, Math.ceil(need / MOQ) * MOQ));
    const grade = gradeFor(f.id);
    return { id: f.id, grade, kg, cost: econ.price(f.id, grade) * kg };
  }

  // ---- the lines. {s}: the spice, {n}: nights, {kg}: kilos on the shelf, {use}: kilos a night
  const nightsTxt = (n) => (n < 1 ? 'not even one more night' : n < 1.5 ? 'one more night' : `about ${Math.floor(n)} nights`);
  const OPEN = {
    good: [
      'Boss, {name} here. I did the count. {kg} kilo {s} left, we use {use} a night. That is {n}. The truck takes two days, so I call now.',
      'Goedemorgen boss! Small thing. The {s}: {n} left at this pace. If you order today, it comes before we run dry. I like it when things come before.',
      'Boss, {name}. I wrote it on the whiteboard but you never look at the whiteboard. {s}: {n} left. Order today and nobody has to panic.',
    ],
    mid: [
      'Boss! The {s} is getting low. {n}, I think. Maybe a bit less. It\'s hard to see the bottom of a vat.',
      'Boss, {name} here. We have {s} for {n}. Then we have no {s}. Then Kip Shoarma is just kip.',
      'Hallo boss? The {s} pallet is looking thin. {n} left, roughly. Roughly is my best number.',
    ],
    weak: [
      'Boss... I opened the {s} vat. There is not much {s} in the {s} vat. Is that bad? {n}, maybe.',
      'Boss! Funny thing. The {s}. It\'s almost gone. When did that happen? Not me. {n} left.',
      'Eh, boss? Quick question. Do we have more {s} somewhere? Because here we have {n} left. And then... none.',
    ],
    empty: [
      'BOSS. The {s} is OP. Helemaal op. I am scraping the vat with a spoon. Tonight we mix half, or nothing.',
      'Boss, {name}. I have bad news and bad news. The bad news: no more {s}. The other bad news: I looked twice.',
    ],
  };
  const QUIRK_LINE = {
    'Praat tegen de paprika': (id) => (id === 'paprika' ? 'The paprika told me itself, boss. It feels lonely in the vat.' : `I asked the paprika. The paprika says the ${lc(id)} is almost gone. The paprika is never wrong.`),
    'Fluit de hele dag': () => '*whistles three notes of a Jordaan song* ...sorry boss. I stopped whistling because of the bad news. Now I start again.',
    'Vroege vogel': () => 'I was here at five this morning. I counted before the shutter was open. Nobody else was here to tell.',
    'Broodje-halfom-pauze': () => 'I am on my broodje halfom break, but I counted in my head. With mustard.',
    'Bang voor de heftruck': () => 'The last pallet is behind the heftruck, boss. I saluted it. The heftruck, not the pallet.',
    'Telt alles': (id, f) => `Exactly ${Math.round(f.have)} kilo. In guilders that is... never mind, boss. The guilder is gone. Soon the ${lc(id)} too.`,
    'Niest van komijn': (id) => (id === 'komijn' ? '*ATCHOO* ...see, only one sneeze today. That means the komijn is nearly gone, boss. I miss sneezing.' : '*ATCHOO* Sorry. That is the komijn. The problem is the other one.'),
    'Stiekeme proever': (id) => `I tasted the ${lc(id)} to check. Twice. It is good, boss. That is not why it is low. Mostly not.`,
    'Altijd te laat': () => 'Sorry I call so late, boss. I am always late. Except for lunch.',
    'Sterk als een bakfiets': () => 'I carried the last sacks to the mixer with one hand. Too light, boss. That is the problem.',
    'Zingt smartlappen': () => 'The echo in the vat is very good now, boss. Beautiful for smartlappen. Bad for business.',
    'Ruikt regen': () => 'I smell rain this afternoon. And I smell no more spice by the end of the week. Both, I am always right.',
  };
  const EDDY_ASK = ['Thanks for calling. What do we need?', 'Good that you call. How much should I get?', 'Okay. Talk to me.', 'Again? ...No, good, thanks. Go on.'];
  const BYE_ORDER = ['Top, boss! I clear a spot by the door for the truck.', 'Dank je boss. I tell the others. They will cheer. Quietly.', 'Good! Then tonight I mix with a light heart.', 'Super. I write it on the whiteboard. You will not look, but I write it.'];
  const BYE_LATER = ['Okay boss. Don\'t forget, he? I forget everything, but you are the boss.', 'Tamam boss. I keep scooping slowly.', 'Okay. If it is empty, I call again. Probably.'];

  function tier(m, f) { if (f.shelf < 0.35 && f.way < f.use) return 'empty'; const t = lookAhead(m); return t >= 3 ? 'good' : t >= 1.5 ? 'mid' : 'weak'; }
  const fill = (s, m, f) => s.replace(/\{name\}/g, m.name.split(' ')[0]).replace(/\{s\}/g, lc(f.id)).replace(/\{n\}/g, nightsTxt(f.nights)).replace(/\{kg\}/g, Math.round(f.have).toLocaleString('nl-NL')).replace(/\{use\}/g, Math.round(f.use).toLocaleString('nl-NL'));

  function faceOf(m) {
    if (!d.drawFace || !m.look) return null;
    try { const cv = document.createElement('canvas'); cv.width = cv.height = 120; d.drawFace(cv, m.look, m.mood); return cv.toDataURL('image/jpeg', 0.85); } catch (_) { return null; }
  }

  // ---- the call itself (numbers are worked out again when Eddy picks up: the call may have waited out a fight)
  function talk(m, ids) {
    const who = `${m.name} (telefoon)`, all = forecast(), low = all.filter((f) => ids.includes(f.id) || f.nights < lookAhead(m)).sort((a, b) => a.nights - b.nights);
    if (!low.length) { d.dialogue([[who, 'Boss! Oh wait. Somebody already ordered. Never mind. Bye boss!']], () => d.save()); return; }
    const f = low[0], t = tier(m, f), lines = [[who, fill(rnd(OPEN[t]), m, f)]];
    if (f.way > 0) lines.push([who, `There is ${Math.round(f.way).toLocaleString('nl-NL')} kilo on the way, I saw. Not enough, boss.`]);
    if (low.length > 1) lines.push([who, `And the ${low.slice(1).map((x) => `${lc(x.id)} (${nightsTxt(x.nights)})`).join(' and the ')} too.`]);
    const q = QUIRK_LINE[m.quirk]; if (q && Math.random() < 0.75) lines.push([who, q(f.id, f)]);
    lines.push(['Eddy Jr.', rnd(EDDY_ASK)]);
    const orders = low.map(suggest), cost = orders.reduce((a, o) => a + o.cost, 0), exp = econ.feat('express');
    const late = f.shelf < econ.ORDER_DAYS; // a normal order comes after the shelf is empty
    const list = orders.map((o) => `<b>${o.kg.toLocaleString('nl-NL')} kg ${ingName(o.id)}</b> ${econ.GRADES.find((g) => g.id === o.grade).name}`).join(', ');
    const info = `<i>${list}: about ${fmt(cost)}${exp ? `, express ${fmt(cost * (1 + econ.EXPRESS))}` : ''}. Normal orders arrive in ${econ.ORDER_DAYS} days${exp ? ', express tomorrow morning' : ''}; the truck comes between 09:00 and 11:30.${late ? ` <b>${f.shelf < 1 ? 'Tonight' : 'Tomorrow night'} the ${lc(f.id)} runs short either way${exp && f.shelf >= 1 ? ' unless you go express' : ''}.</b>` : ''}</i>`;
    const opts = [`Bestel (${econ.ORDER_DAYS} dagen)`]; if (exp) opts.push('Express, morgen (+25%)'); opts.push('Kruidenbeurs openen', 'Later');
    const sv = S(); for (const x of low) sv.warned[x.id] = { day: econ.ensure().day, lvl: t === 'empty' ? 2 : 1 };
    d.dialogue(lines, () => d.choice(who, info, opts, (i) => {
      const o = opts[i];
      if (o === 'Later') { d.dialogue([['Eddy Jr.', rnd(['I\'ll sort it later.', 'Not now. I\'ll think about it.', 'Later, okay?'])], [who, rnd(BYE_LATER)]], () => d.save()); return; }
      if (o === 'Kruidenbeurs openen') { d.dialogue([['Eddy Jr.', 'I\'ll look at the Kruidenbeurs myself.'], [who, 'Good, boss. Prices, ugh. You do the prices.']], () => { d.save(); d.openPC('beurs'); }); return; }
      const express = o.startsWith('Express'), done = [], fail = [];
      for (const x of orders) { const r = econ.buy(x.id, x.grade, x.kg, null, express); if (r.ok) done.push(`${r.kg.toLocaleString('nl-NL')} kg ${ingName(x.id)}`); else fail.push(`${ingName(x.id)}: ${r.why}`); }
      if (done.length) d.toast(express ? 'EXPRESS BESTELD' : 'KRUIDEN BESTELD', `${done.join(', ')}, on the truck ${express ? 'tomorrow morning' : `in ${econ.ORDER_DAYS} days`} (09:00-11:30).${fail.length ? ' ' + fail.join(' ') : ''}`, 4);
      else d.toast('NIET BESTELD', fail.join(' '), 4);
      d.dialogue(done.length ? [['Eddy Jr.', express ? 'Done. Express, it comes tomorrow.' : 'Ordered. It comes the day after tomorrow.'], [who, rnd(BYE_ORDER)]] : [['Eddy Jr.', 'Hm. That didn\'t work.'], [who, 'Uh oh. Then I scoop very slowly, boss.']], () => d.save());
    }));
  }

  // ---- watching the shelves (a few times a minute in the hub)
  let wait = 20 + Math.random() * 20;
  function update(dt) {
    if ((wait -= dt) > 0) return;
    wait = 15;
    if (state.step !== 'free' || (state.tut && !state.tut.done) || d.busy()) return;
    const ph = d.phone(); if (!ph || !ph.ringWith || ph.ringing || ph.isOpen) return;
    const m = spotter(); if (!m) return;
    const e = econ.ensure(), sv = S(), all = forecast(); if (!all.length) return;
    const ahead = lookAhead(m);
    for (const f of all) { const w = sv.warned[f.id]; if (w && f.nights > ahead + 1) delete sv.warned[f.id]; } // restocked: warn again next time
    // a first warning when it drops under his look-ahead; a second, urgent one when the shelf is about to be bare
    const due = all.filter((f) => { const w = sv.warned[f.id]; if (!w) return f.nights < ahead; return w.lvl < 2 && w.day !== e.day && f.shelf < 0.35 && f.way < f.use; });
    if (!due.length || sv.day === e.day && !due.some((f) => f.shelf < 0.35)) return; // one call a market day, unless it's bare
    const ids = due.map((f) => f.id);
    const ok = ph.ringWith('voorraad', {
      name: `${m.name} · De Loods`, img: faceOf(m),
      talk: () => { if (d.faces) d.faces[`${m.name} (telefoon)`] = faceOf(m); talk(m, ids); },
      missed: () => {
        const f = forecast().find((x) => x.id === ids[0]);
        for (const id of ids) sv.warned[id] = { day: econ.ensure().day, lvl: f && f.shelf < 0.35 ? 2 : 1 };
        d.toast('GEMISTE OPROEP: DE LOODS', `${m.name}: "Boss, the ${lc(ids[0])} is running low${f ? `, ${nightsTxt(f.nights)} left` : ''}. Order at the Kruidenbeurs, ja?"`, 5); d.save();
      },
    });
    if (ok) { sv.day = e.day; d.save(); }
  }
  return { update, forecast, lookAhead, spotter };
}
