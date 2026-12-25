// Post van het CJIB (2026-12-05, Tristan: "Eddy will receive a letter once fines are handed out. The more fines the more
// letters. Also 9 Wilders administratiekosten. Eddy can call a company to get rid of the fine: Kaasmeister in his phone.
// Based on the answers he gives the ticket may be waived, or even raised if it is the wrong answer.")
//
// Every CJIB fine (a flitser, the snelweg arrest, a parking bekeuring, the street politie, the Blokaas complaint) is no
// longer taken from the wallet on the spot: it becomes a case, and its beschikking lands on the doormat inside the shed
// door the next morning (the business address: Eddy & Zn, Kipkruidenkade). Fine + W 9 administratiekosten, a week to pay.
// Not paid in time: an eerste aanmaning (+50% of the fine, another envelope), then a tweede (+100%), then the deurwaarder
// takes it all from the wallet with his own costs. Kaasmeister ("no cure, no pay") contests a case by phone: three
// questions; answer well and the officier drops it, badly and it stays, admit everything and it goes up.
//
// deps: THREE, scene, state, day(), addMoney(n), toast(t, html, s), beep, dialogue(lines, done), choice(who, line, opts, cb),
//   addInteract(o), insideShed(p), player, save(), stats(), weekday(d) -> 'Maandag', busy()
const ADMIN = 9, PAY_DAYS = 7, DW_COSTS = 45;
const MAT = { x: -4.6, z: -7.85 }; // just inside the shed door, where Eddy walks in
const KIND = { flits: 'Snelheidsovertreding', arrest: 'Aanhouding op de snelweg', parkeer: 'Parkeerovertreding', politie: 'Aanhouding in de wijk', vernieling: 'Beschadiging van een scanauto', blokaas: 'Aangifte: huisvredebreuk (Almere)' };
const fmt = (n) => 'W ' + (Math.round(n * 100) / 100).toLocaleString('nl-NL', { minimumFractionDigits: n % 1 ? 2 : 0 });
const pk = (a) => a[Math.floor(Math.random() * a.length)];
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// Kaasmeister's questions per kind of fine: [question, [answer, score]...]; +1 helps, 0 does nothing, -1 is a confession
const QS = {
  flits: [
    ['Was there a sign for the camera, and could you see the paal from the road?', [['No sign, and it was half behind a bush.', 1], ['I saw it fine, I even honked at it.', -1], ['I really don\'t remember.', 0]]],
    ['Who was driving the van at that moment?', [['The van belongs to the company. Several people drive it.', 1], ['Me, obviously. With the turbo you hardly notice 190.', -1], ['My father, I think. He was in Morocco, but still.', 0]]],
    ['Did they send the calibration report, the ijkrapport, with the beschikking?', [['No. Nothing about calibration in the envelope.', 1], ['It flashed, so it works, right?', -1], ['Cameras are all a scam anyway.', 0]]],
  ],
  arrest: [
    ['Did the agents tell you why they were pulling you over?', [['No. Just blue lights and a STOP board. Nobody said a thing.', 1], ['They did, three times, over the radio. I could hear it.', -1], ['I was too busy swearing to listen.', 0]]],
    ['Were you trying to get away from them?', [['No, I was looking for a safe place to stop.', 1], ['Of course. They cap at 160, I don\'t.', -1], ['I was going to the toilet. Urgently.', 0]]],
    ['Was the Kaasla in front of you braking hard without reason?', [['Yes, it cut in and slammed on the brakes. Dangerous.', 1], ['No, I rammed it on purpose. Twice.', -1], ['What is a Kaasla?', 0]]],
  ],
  parkeer: [
    ['Were you loading or unloading at the time?', [['Yes, bags of spice for a client. Laden en lossen.', 1], ['No, I went for a broodje and stayed an hour.', -1], ['Sort of. I was thinking about loading.', 0]]],
    ['Was the bay marked clearly? Fresh white lines, a sign?', [['The lines are half worn away on that stretch.', 1], ['Crystal clear. I just did not care.', -1], ['I am colour-blind for white.', 0]]],
    ['Did the handhaver leave a note on the windscreen, or take a photo?', [['Nothing on the van. I only heard about it from the letter.', 1], ['He waved at me while I drove off laughing.', -1], ['There was a pigeon on the windscreen.', 0]]],
  ],
  politie: [
    ['Did they read you your rights?', [['No. Not a word about my rights.', 1], ['Yes, and I said "go ahead, arrest me, cowards".', -1], ['I wasn\'t really listening.', 0]]],
    ['Was the car yours, or borrowed?', [['A neighbour lent it to me. I can prove it.', 1], ['I took it. The door was open, so.', -1], ['Define "borrowed".', 0]]],
    ['Did anyone get hurt?', [['Nobody. Only the agents\' pride.', 1], ['A man, a bike and a fruit stall. In that order.', -1], ['Hard to say, I didn\'t look back.', 0]]],
  ],
  vernieling: [ // (2026-12-25) BOA Wesley's fine for the scan car (js/scanauto.js)
    ['Who exactly wrote this one up? Police?', [['A BOA. He was out of breath and he had it filled in before he spoke to me.', 1], ['A very fine officer. I called him "agent" all the time.', -1], ['A man in a vest. He saluted.', 0]]],
    ['The scan car has cameras all round. Do they show you hitting it?', [['They sent a photo of the sky. The camera was not working at the time.', 1], ['Yes, from four sides. I look good on all of them.', -1], ['It shows my van. My van looks good too.', 0]]],
    ['And the damage, was it there before?', [['That car has more dents than bays on the kade. Ask anybody.', 1], ['No, that one is mine. The round one.', -1], ['Which damage? The camera or the driver?', 0]]],
  ],
  blokaas: [
    ['Do they have any proof it was you in their hall?', [['A blurry camera and a man who writes everything down. That is not proof.', 1], ['Probably. I waved at the camera.', -1], ['Who are "they"?', 0]]],
    ['Where were you that night?', [['At home, asleep. My Naknikim can confirm it.', 1], ['In Almere, obviously. Where else at night?', -1], ['Driving. Somewhere. Around.', 0]]],
    ['Did you take anything from the premises?', [['Nothing. What would I want from Almere?', 1], ['Only their recipe book. And the client list.', -1], ['Define "take".', 0]]],
  ],
};
const KM_HI = ['Goedemiddag, Kaasmeister. No cure, no pay. We fight your boete so you don\'t have to. Which one is it about?', 'Kaasmeister, met Sander. Another envelope from the CJIB? Don\'t panic. Which case?', 'Kaasmeister, you\'re speaking with Ilse. We win eight out of ten. Which fine is bothering you?'];

export function createCjibPost(d) {
  const { THREE } = d;
  const S = () => { const s = d.state.post && typeof d.state.post === 'object' ? d.state.post : (d.state.post = {}); if (!Array.isArray(s.cases)) s.cases = []; if (!Array.isArray(s.mail)) s.mail = []; s.seq = s.seq | 0; return s; };
  const day = () => d.day();
  const total = (c) => c.base + ADMIN + c.extra + c.raise;
  const open = () => S().cases.filter((c) => c.st === 'open');
  const caseOf = (id) => S().cases.find((c) => c.id === id);
  const wd = (n) => (d.weekday ? d.weekday(n) : 'dag ' + n);

  // ---- a new fine: the case, and its beschikking in tomorrow's post
  function issue(kind, amt, label) {
    const s = S(), id = ++s.seq, today = day();
    const c = { id, kind, label: label || KIND[kind] || 'Overtreding', base: Math.round(amt), extra: 0, raise: 0, day: today, due: today + 1 + PAY_DAYS, stage: 0, st: 'open', km: null };
    s.cases.push(c); s.mail.push({ id, type: 'beschikking', day: today + 1, read: false });
    if (d.save) d.save(); return c;
  }
  const onMat = () => S().mail.filter((m) => !m.read && m.day <= day());

  // ---- a new market day: the reminders, and the deurwaarder at the end of the line
  function onDay(dd) {
    const s = S();
    for (const c of s.cases) {
      if (c.st !== 'open' || dd <= c.due) continue;
      if (c.stage < 2) { c.stage++; c.extra += c.base * (c.stage === 1 ? 0.5 : 0.5); c.due = dd + PAY_DAYS; s.mail.push({ id: c.id, type: c.stage === 1 ? 'aanmaning1' : 'aanmaning2', day: dd, read: false }); } // +50%, then +100% in all
      else { const want = total(c) + DW_COSTS, paid = Math.min(Math.max(0, d.state.money), want); if (paid) d.addMoney(-paid); c.st = 'deurwaarder'; c.paid = paid; if (d.stats) d.stats(paid);
        s.mail.push({ id: c.id, type: 'deurwaarder', day: dd, read: false });
        if (d.toast) d.toast('DEURWAARDER', `Three letters about ${c.label.toLowerCase()} and none paid: the deurwaarder took ${fmt(paid)}${paid < want ? ' (all you had)' : ''}, his own costs included.`, 4.5); }
    }
    s.mail = s.mail.filter((m) => !m.read || dd - m.day < 30); // the read pile goes in the bin after a month
    const n = onMat().length; if (n && d.toast) d.toast('POST', `${n === 1 ? 'An envelope' : `${n} envelopes`} from the CJIB on the doormat inside the shed door.`, 3.6); // on the morning card (js/ochtend.js)
  }

  // ---- paying
  function pay(c) {
    if (!c || c.st !== 'open') return false;
    const t = total(c); if (d.state.money < t) { if (d.toast) d.toast('NIET GENOEG', `${fmt(t)} for the CJIB, and you have ${fmt(Math.max(0, d.state.money))}. It waits, but the aanmaning doesn't.`, 3.2); return false; }
    d.addMoney(-t); c.st = 'paid'; c.paid = t; if (d.stats) d.stats(t); if (d.beep) d.beep(660, 0.08, 'triangle', 0.04);
    if (d.toast) d.toast('BETAALD', `${fmt(t)} to the CJIB, kenmerk ${kenmerk(c)}. Case closed.`, 2.6); if (d.save) d.save(); return true;
  }
  // (2026-12-25, js/scanauto.js) the gemeente takes a fine back before the letter is even opened
  function withdraw(id) { const c = caseOf(id); if (!c || c.st !== 'open') return null; const amt = total(c); c.st = 'waived'; c.paid = 0; S().mail = S().mail.filter((m) => m.id !== id || m.read); if (d.save) d.save(); return { amt }; }
  const kenmerk = (c) => `${String(4100000 + c.id * 7919).slice(0, 7)}`;

  // ---- the envelope and the letter (an overlay)
  const css = document.createElement('style');
  css.textContent = `#cjibPost{position:fixed;inset:0;z-index:60;display:none;align-items:center;justify-content:center;background:rgba(10,8,6,.62);font-family:Arial,Helvetica,sans-serif}
#cjibPost .env{position:relative;width:min(560px,92vw);aspect-ratio:1.47;background:#f4f5f7;border-radius:4px;box-shadow:0 18px 40px rgba(0,0,0,.55);overflow:hidden;cursor:pointer;transform:rotate(-1.2deg)}
#cjibPost .band{position:absolute;left:0;top:0;bottom:0;width:13.5%;background:#7a3d78}
#cjibPost .band span{position:absolute;left:50%;bottom:6%;transform-origin:left bottom;transform:rotate(-90deg) translate(0,50%);white-space:nowrap;color:rgba(255,255,255,.55);font:400 clamp(13px,3.4vw,21px) Georgia,serif;letter-spacing:.02em}
#cjibPost .crest{position:absolute;left:47%;top:0;width:8.5%;height:17%;background:#1d3a6a;display:flex;align-items:center;justify-content:center}
#cjibPost .win{position:absolute;left:9%;top:36%;width:42%;height:28%;background:linear-gradient(115deg,#bcd6ea,#9ec3dc 40%,#c9e0ef 55%,#a8cbe2);border-radius:2px;box-shadow:inset 0 0 6px rgba(255,255,255,.7);padding:3.5% 4%;color:#1a2230;font:600 clamp(9px,2.2vw,13px)/1.35 Arial;box-sizing:border-box}
#cjibPost .port{position:absolute;right:4%;top:4%;border-left:1px solid #444;padding-left:6px;font:400 clamp(8px,1.9vw,11px)/1.25 Arial;color:#222}#cjibPost .port b{display:block}
#cjibPost .hint{position:absolute;right:4%;bottom:5%;font:700 12px Arial;color:#7a3d78;opacity:.8}
#cjibPost .letter{width:min(520px,92vw);max-height:88vh;overflow:auto;background:#fff;border-radius:3px;box-shadow:0 18px 40px rgba(0,0,0,.55);padding:22px 24px 18px;color:#1a1a1a;font:14px/1.45 Arial;box-sizing:border-box}
#cjibPost .lh{display:flex;align-items:center;gap:12px;border-bottom:3px solid #7a3d78;padding-bottom:10px;margin-bottom:12px}
#cjibPost .lh .c{width:44px;height:56px;background:#1d3a6a;display:flex;align-items:center;justify-content:center;flex:none}
#cjibPost .lh .t{font:700 15px Arial;color:#7a3d78}#cjibPost .lh .t small{display:block;font:400 12px Arial;color:#555}
#cjibPost h3{margin:6px 0 8px;font:700 18px Arial}#cjibPost table{width:100%;border-collapse:collapse;margin:10px 0}
#cjibPost td{padding:4px 0;border-bottom:1px solid #e4e4e4}#cjibPost td:last-child{text-align:right;white-space:nowrap}#cjibPost tr.tot td{font-weight:700;border-bottom:2px solid #1a1a1a}
#cjibPost .meta{font-size:12px;color:#555}#cjibPost .warn{background:#fbeef2;border-left:4px solid #b02a4a;padding:6px 10px;margin:8px 0;font-size:13px}
#cjibPost .btns{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}#cjibPost button{font:700 14px Arial;padding:9px 14px;border-radius:6px;border:2px solid #7a3d78;background:#fff;color:#7a3d78;cursor:pointer}
#cjibPost button.p{background:#7a3d78;color:#fff}#cjibPost .list .row{display:flex;justify-content:space-between;gap:10px;align-items:center;padding:8px 0;border-bottom:1px solid #e4e4e4}#cjibPost .list .row small{color:#666}
#cjibPost .st{font:700 11px Arial;padding:2px 6px;border-radius:4px;background:#eee;color:#555;margin-left:6px}#cjibPost .st.o{background:#fbeef2;color:#b02a4a}`;
  document.head.appendChild(css);
  const el = document.createElement('div'); el.id = 'cjibPost'; document.body.appendChild(el);
  const crestSvg = (w) => `<svg width="${w}" viewBox="0 0 40 50"><g fill="none" stroke="#f2e6c8" stroke-width="1.6"><path d="M8 18 Q20 8 32 18 L30 34 Q20 44 10 34 Z"/><circle cx="20" cy="26" r="6"/><path d="M14 12 L17 6 L20 11 L23 6 L26 12"/></g><g fill="#f2e6c8"><circle cx="18" cy="24" r="1.2"/><circle cx="22.5" cy="27.5" r="1"/><circle cx="19" cy="29" r=".8"/></g></svg>`;
  let showing = null, after = null;
  function close() { el.style.display = 'none'; el.innerHTML = ''; showing = null; d.state.inPC = false; const f = after; after = null; if (f) f(); }
  const block = (on) => { d.state.inPC = on; };
  function showEnvelope(m) {
    showing = m; block(true);
    el.innerHTML = `<div class="env"><div class="band"><span>Centraal Justitieel Incassobureau</span></div><div class="crest">${crestSvg('70%')}</div>
      <div class="port"><b>KaasPost</b>Port betaald<br>Port Payé<br>Kaasland</div>
      <div class="win">Dhr. E. Jr.<br>Eddy &amp; Zn Kruidenhandel<br>Kipkruidenkade 1<br>KAASLAND</div><div class="hint">${m.type === 'deurwaarder' ? 'Deurwaarder Kaasland' : 'tap to open'}</div></div>`;
    el.style.display = 'flex'; if (d.beep) d.beep(240, 0.06, 'triangle', 0.03);
    el.querySelector('.env').onclick = (e) => { e.stopPropagation(); m.read = true; if (d.save) d.save(); showLetter(caseOf(m.id), m.type); };
  }
  function showLetter(c, type) {
    if (!c) { close(); return; } showing = c; block(true);
    const titles = { beschikking: 'Beschikking', aanmaning1: 'Eerste aanmaning', aanmaning2: 'Tweede aanmaning', deurwaarder: 'Dwangbevel · deurwaarder', look: c.stage === 2 ? 'Tweede aanmaning' : c.stage === 1 ? 'Eerste aanmaning' : 'Beschikking' };
    const rows = [[`${c.label}`, fmt(c.base)], ['Administratiekosten', fmt(ADMIN)]];
    if (c.stage >= 1) rows.push(['Verhoging eerste aanmaning (50%)', fmt(c.base * 0.5)]); if (c.stage >= 2) rows.push(['Verhoging tweede aanmaning (50%)', fmt(c.base * 0.5)]);
    if (c.raise) rows.push(['Verhoging na bezwaar (officier van justitie)', fmt(c.raise)]);
    const st = c.st === 'paid' ? 'Betaald' : c.st === 'waived' ? 'Vernietigd na bezwaar' : c.st === 'deurwaarder' ? `Geïnd door de deurwaarder (${fmt(c.paid || 0)})` : '';
    const warn = c.st !== 'open' ? `<div class="warn">${st}.</div>` : type === 'aanmaning2' || c.stage === 2 ? `<div class="warn">This is the last reminder. Not paid by ${wd(c.due)} (dag ${c.due}): the deurwaarder collects it, with his costs.</div>` : c.stage === 1 ? `<div class="warn">You have not paid. The amount has gone up by half the fine.</div>` : '';
    el.innerHTML = `<div class="letter"><div class="lh"><div class="c">${crestSvg(30)}</div><div class="t">Centraal Justitieel Incassobureau<small>Postbus 1800 · Kaaswaarden · Kaasland</small></div></div>
      <div class="meta">Kenmerk ${kenmerk(c)} · dag ${c.day} · Eddy &amp; Zn Kruidenhandel</div>
      <h3>${titles[type] || titles.look}</h3>
      <div>Geachte heer Eddy Jr.,<br>${type === 'deurwaarder' ? 'You did not pay after two reminders. The deurwaarder has collected the amount below from you, with his costs.' : `You are being fined for the violation below${c.kind === 'flits' ? ', measured by a camera' : c.kind === 'parkeer' ? ', recorded by a handhaver of the gemeente' : c.kind === 'vernieling' ? ', reported by BOA Wesley, in capital letters' : ''}. Please pay before <b>${wd(c.due)} (dag ${c.due})</b>.`}</div>
      <table>${rows.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}<tr class="tot"><td>Totaal</td><td>${fmt(total(c))}</td></tr></table>
      ${warn}<div class="meta">Not agreeing? You can object (bezwaar) within six weeks. Paying is not admitting anything. Probably.</div>
      <div class="btns">${c.st === 'open' ? `<button class="p" data-a="pay">Betalen ${fmt(total(c))}</button>${c.km ? '' : '<button data-a="km">Kaasmeister bellen</button>'}` : ''}<button data-a="later">${c.st === 'open' ? 'Later' : 'Sluiten'}</button></div></div>`;
    el.style.display = 'flex';
    el.querySelectorAll('button').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); const a = b.dataset.a;
      if (a === 'pay') { if (pay(c)) showLetter(c, 'look'); }
      else if (a === 'km') { after = () => callKaasmeister(c); close(); }
      else nextOrClose(); }; });
  }
  function nextOrClose() { const m = onMat()[0]; if (m) showEnvelope(m); else close(); }
  function showList() {
    const cs = S().cases.slice(-12).reverse(); block(true);
    el.innerHTML = `<div class="letter"><div class="lh"><div class="c">${crestSvg(30)}</div><div class="t">Your CJIB letters<small>Eddy &amp; Zn · the drawer under the doormat</small></div></div>
      <div class="list">${cs.length ? cs.map((c) => `<div class="row"><div>${c.label}<span class="st${c.st === 'open' ? ' o' : ''}">${c.st === 'open' ? (c.stage ? `aanmaning ${c.stage}` : 'open') : c.st === 'paid' ? 'betaald' : c.st === 'waived' ? 'vernietigd' : 'deurwaarder'}</span><br><small>dag ${c.day} · ${c.st === 'open' ? `pay by dag ${c.due}` : ''}</small></div><div><b>${fmt(c.st === 'open' ? total(c) : c.paid || 0)}</b> <button data-c="${c.id}">Open</button></div></div>`).join('') : '<p>No letters. The CJIB has forgotten you, for now.</p>'}</div>
      <div class="btns"><button data-a="later">Sluiten</button></div></div>`;
    el.style.display = 'flex';
    el.querySelectorAll('button[data-c]').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); showLetter(caseOf(+b.dataset.c), 'look'); }; });
    el.querySelector('button[data-a="later"]').onclick = (e) => { e.stopPropagation(); close(); };
  }
  el.addEventListener('click', (e) => { if (e.target === el) { if (showing && showing.type) return; close(); } });
  addEventListener('keydown', (e) => { if (el.style.display !== 'flex') return; if (e.code === 'Escape') { e.stopImmediatePropagation(); close(); } else if ((e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space') && el.querySelector('.env')) { e.stopImmediatePropagation(); el.querySelector('.env').click(); } }, true);

  // ---- Kaasmeister on the phone
  function callKaasmeister(c0) {
    const cs = open().filter((c) => !c.km);
    if (!cs.length) { d.dialogue([['Kaasmeister', open().length ? 'We already handled your open cases, meneer. The officier has spoken. Pay them, would be my advice.' : 'Kaasmeister, goedemiddag. No open fines? Then you don\'t need us. Rijd voorzichtig, haha.']], () => {}); return; }
    const go = (c) => interview(c);
    if (c0 && cs.includes(c0)) { d.dialogue([['Kaasmeister', pk(KM_HI).replace(/Which (one|case|fine)[^?]*\?/, 'Let me pull up kenmerk ' + kenmerk(c0) + '.')]], () => go(c0)); return; }
    const list = cs.slice(0, 4);
    d.choice('Kaasmeister', pk(KM_HI), [...list.map((c) => `${c.label} · ${fmt(total(c))}`), 'Hang up'], (i) => { if (i < list.length) go(list[i]); });
  }
  function interview(c) {
    const qs = QS[c.kind] || QS.flits; let score = 0, i = 0;
    const ask = () => {
      if (i >= qs.length) return verdict();
      const [q, ans] = qs[i], opts = shuffle(ans);
      d.choice('Kaasmeister', `<b>Question ${i + 1} of ${qs.length}.</b> ${q}`, opts.map((a) => a[0]), (k) => { score += opts[k][1]; i++; ask(); }, null);
    };
    const verdict = () => {
      c.km = { score, day: day() };
      if (score >= 2) { c.st = 'waived'; c.paid = 0; S().mail.push({ id: c.id, type: 'look', day: day() + 1, read: false });
        d.dialogue([['Kaasmeister', 'Good. Very good. That is a case.'], ['Kaasmeister', `(two days later) Kenmerk ${kenmerk(c)}: the officier has withdrawn the beschikking. You pay nothing. Not even the nine Wilders. No cure, no pay: the state pays our fee.`]], () => { if (d.toast) d.toast('BOETE VERNIETIGD', `Kaasmeister got ${c.label.toLowerCase()} withdrawn: ${fmt(total(c))} saved.`, 3.4); });
      } else if (score <= -1) { const up = Math.round(c.base * 0.5); c.raise += up;
        d.dialogue([['Kaasmeister', '...'], ['Kaasmeister', 'Meneer. You know this call is recorded? For the bezwaar?'], ['Kaasmeister', `(two days later) The officier read your answers and raised it by ${fmt(up)}. "Bewust en herhaaldelijk." We don't charge for losing, at least.`]], () => { if (d.toast) d.toast('BOETE VERHOOGD', `${c.label}: now ${fmt(total(c))}. Maybe say less next time.`, 3.6); });
      } else d.dialogue([['Kaasmeister', 'Hm. It\'s thin, meneer. We file it anyway.'], ['Kaasmeister', `(two days later) Bezwaar ongegrond: kenmerk ${kenmerk(c)} stands at ${fmt(total(c))}. Pay it before dag ${c.due}, or the aanmaningen start.`]], () => {});
      if (d.save) d.save();
    };
    d.dialogue([['Kaasmeister', `${c.label}, dag ${c.day}, ${fmt(total(c))}. Right. I ask three questions, you answer honestly. Well. Smartly.`]], ask);
  }

  // ---- the doormat: a little stack of envelopes inside the shed door
  const g = new THREE.Group(); g.position.set(MAT.x, 0, MAT.z); d.scene.add(g);
  const mat = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.8).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x5a4430 })); mat.position.y = 0.012; g.add(mat);
  const envTex = (() => { const cv = document.createElement('canvas'); cv.width = 128; cv.height = 88; const x = cv.getContext('2d'); x.fillStyle = '#f2f3f5'; x.fillRect(0, 0, 128, 88); x.fillStyle = '#7a3d78'; x.fillRect(0, 0, 17, 88); x.fillStyle = '#1d3a6a'; x.fillRect(60, 0, 11, 15); x.fillStyle = '#b8d2e6'; x.fillRect(12, 32, 54, 24); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const envMat = new THREE.MeshLambertMaterial({ map: envTex });
  const envs = []; for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.23).rotateX(-Math.PI / 2), envMat); m.position.set((i % 3 - 1) * 0.18 + (i * 37 % 7) * 0.01, 0.016 + i * 0.004, (i > 2 ? 0.1 : -0.08)); m.rotation.y = ((i * 53) % 9 - 4) * 0.12; m.visible = false; g.add(m); envs.push(m); }
  function tick() { const n = onMat().length; for (let i = 0; i < envs.length; i++) envs[i].visible = i < n; mat.visible = true; }
  d.addInteract({ obj: g, pos: () => g.position, r: 1.5, enabled: () => !(d.busy && d.busy()) && (onMat().length > 0 || S().cases.length > 0),
    label: () => { const n = onMat().length; return n ? `Post · ${n} envelope${n > 1 ? 's' : ''} from the CJIB` : `CJIB letters · ${open().length} open`; },
    act: () => { const m = onMat()[0]; if (m) showEnvelope(m); else showList(); } });

  // ---- the Shmokia: Kaasmeister
  const extraContacts = () => (S().cases.length ? [{ l: 'Kaasmeister', r: open().filter((c) => !c.km).length ? `${open().filter((c) => !c.km).length} zaak` : '', go: 'kaasmeister' }] : []);
  function phoneScreen(ctx) {
    const os = open();
    return { t: 'Kaasmeister', items: [
      { l: 'Bellen', act: () => { ctx.close(); setTimeout(() => callKaasmeister(null), 250); } },
      ...os.map((c) => ({ l: `${c.label.slice(0, 18)}${c.label.length > 18 ? '…' : ''}`, r: fmt(total(c)), act: () => { ctx.close(); setTimeout(() => (c.km ? showLetter(c, 'look') : callKaasmeister(c)), 250); } })),
    ], foot: 'No cure, no pay · boetes aanvechten' };
  }
  return { issue, withdraw, isOpen: (id) => { const c = caseOf(id); return !!c && c.st === 'open'; }, onDay, tick, pay, open, total, extraContacts, phoneScreen, showList, call: callKaasmeister, state: S, onMat, ADMIN, get showing() { return el.style.display === 'flex'; } };
}
