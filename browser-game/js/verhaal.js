// Story mode (Tristan 2026-12-06: "focus on story mode"): one main storyline through the whole game, always visible, and
// everything else is a side quest (Zijklus).
//
//   Het verhaal: "De Gouden Mix", five chapters (Game Bible §5): the Proloog in Kipkruidenkwartier, then one chapter per
//            faction (Lampas, Noshgey Kariot, Abdavissies) and De Gouden Molen. Each chapter is a short list of steps read
//            straight from the save (joints owned, Ome Joop's pages, Pa's pickup), so old saves land on the right step.
//   Where it shows: the first line of the status card (Nu tab), the Verhaal tab on the status card, a Verhaal tab in the
//            Overzicht (Tab) with every chapter and a "Wijs de weg" button, and a gold line on Shooki's Vandaag card.
//   Chapter cards: when a chapter opens, a full-width card ("Hoofdstuk 2 · De Noshgey Kariot") with one line of what is at
//            stake, then that chapter's opening scene. Queued until Eddy is free (no dialogue, PC, mission or drive).
//   Zijklussen: everything that is not the main story (Paravim, Blokaas, Nabil, Nachtklussen, Tryshtahn's orders, ...),
//            listed with what's next in each, so the player knows they are optional.
// This file only reads the game; the rules stay where they are (main.js checkAct*, npcs.js Ome Joop, economy.js milestones).
//
// deps: state, econ, owns(id), rank(), rankName(i), D1, LAMPAS, NOSH, ABD, PARA, FINAL (main.js joint lists:
//       [name, id, n, unlocked()]), freddy(), openMap(), route(x, z, name), dialogue(lines, done), toast, beep, save(),
//       busy(), sides() -> [{ id, name, who, line, done, go }]
// state.verhaal = { seen: { [chapterId]: day }, cards: true }
import { RANKS } from './economy.js'; // the rank thresholds, for the act gates' progress line

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ORDER = ['title', 'talk', 'list', 'sell', 'bazaar', 'hire', 'map', 'batch', 'dad2', 'russian', 'free'];
const JOOP = { x: -6, z: 11.9, name: 'Ome Joop' };
const listN = (a) => (a.length <= 1 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);

export const CHAPTERS = [
  { id: 'voorspel', n: -1, title: 'Voorspel', name: 'De laatste ronde', where: 'Kipkruidenkwartier · De Bazaar', // (2027-01-01) before the keys: Pa's machines sold, and one last round past the grills of De Bazaar (js/bazaar.js)
    stake: 'Pa is stopping. Thirty years of shoarma machines have to go, and before you get the keys he wants to see one thing: can you get paid by somebody whose register is empty?' },
  { id: 'proloog', n: 0, title: 'Proloog', name: 'De sleutels van Pa', where: 'Kipkruidenkwartier',
    stake: 'Pa hands you the keys to his old warehouse, empty at last, and one secret: somewhere in Kaasland is the recipe for De Gouden Mix.' },
  { id: 'lampas', n: 1, title: 'Hoofdstuk 1', name: 'De Lampas', where: 'Oude Kaaswijk', faction: 'Lampas', boss: 'Jan van Kaas',
    stake: 'The Lampas pushed Pa off his own streets with cheap, diluted spice. Take Oude Kaaswijk back, joint by joint, and win his old customers home.' },
  { id: 'nosh', n: 2, title: 'Hoofdstuk 2', name: 'De Noshgey Kariot', where: 'Hipsterheuvel', faction: 'Noshgey Kariot', boss: 'Goeroe Granola',
    stake: 'Across the river, the Noshgey Kariot sell bio spice at three times the price. Somewhere on their island is the first page of Pa\'s recipe.' },
  { id: 'abd', n: 3, title: 'Hoofdstuk 3', name: 'De Abdavissies', where: 'De Duistere Dokken', faction: 'Abdavissies', boss: 'De Abdavis',
    stake: '"De Gouden Mix begint waar de schepen aanleggen." The docks, where the smugglers bring in what nobody else can get. And where Pa\'s empire really went.' },
  { id: 'molen', n: 4, title: 'Hoofdstuk 4', name: 'De Gouden Molen', where: 'the island in the river', faction: 'everyone', boss: 'Oom Gerrit',
    stake: 'A windmill on an island in the river. Pa hid the recipe there thirty years ago. Everyone you beat is waiting for you inside.' },
];

export function createVerhaal(deps) {
  const { state, econ, owns } = deps;
  const V = () => { const v = state.verhaal && typeof state.verhaal === 'object' ? state.verhaal : (state.verhaal = {}); v.seen = v.seen || {}; return v; };
  const idx = () => Math.max(0, ORDER.indexOf(state.step));
  const has = (id) => !!(econ.has && econ.has(id));
  const unl = (m) => !!((econ.ensure().unl || {})[m]);
  const F = () => (state.freddy && typeof state.freddy === 'object' ? state.freddy : {});
  const paHome = () => { const f = F(); return !!(f.back || (f.trips | 0) > 0 || f.follow) || !!state.act1; };
  const MAP = { map: true };
  const joint = (j) => ({ t: `Take <b>${j[0]}</b>`, done: owns(j[1]), go: MAP });

  // the steps of one faction chapter: the first joint, the rest of the district (with what is open now), the clue, the boss
  function actSteps(list, bossId, bossTxt, extra) {
    const boss = list.find((j) => j[1] === bossId), first = list[0], rest = list.filter((j) => j !== first && j !== boss);
    const n = rest.filter((j) => owns(j[1])).length, open = rest.filter((j) => !owns(j[1]) && j[3] && j[3]()).map((j) => j[0]);
    const out = [joint(first), { t: `Take the rest of the district (${n}/${rest.length})${open.length && n < rest.length ? `: next ${listN(open.map((o) => `<b>${o}</b>`))}` : ''}`, done: n >= rest.length, go: MAP, prog: [n, rest.length] }];
    for (const e of extra || []) out.push(e);
    out.push({ t: bossTxt, done: owns(bossId), go: MAP, boss: true });
    return out;
  }

  // the business a chapter needs before its first joint opens (main.js actGate): a step each, gone once that chapter has a joint
  function gates(n) {
    const list = n === 2 ? deps.NOSH : deps.ABD; if (list.some((j) => owns(j[1]))) return [];
    const r = deps.rank(), out = [], rep = Math.round(deps.econ.ensure().rep || 0), need = (i) => (r >= i ? '' : ` <small>(reputation ${rep.toLocaleString('nl-NL')} of ${RANKS[i][0].toLocaleString('nl-NL')}: clients paying, raids, jobs)</small>`), // the gate binds now (gameplay audit T9): say how far
      have = (i) => ` <small>(reputation ${rep.toLocaleString('nl-NL')} of ${RANKS[i][0].toLocaleString('nl-NL')})</small>.`;
    // the quickest way up is a project, and that sat two taps deep: name the next one and go straight there (playtest 2027-01-02, chapter two)
    const N = r < n && deps.naam && deps.naam(), j = N && N.ensure().job && N.PROJECTS.find((x) => x.id === N.ensure().job.id), p = N && !j && N.suggest(), W = (n) => 'W ' + n.toLocaleString('nl-NL');
    const nm = j ? ` Being built: <b>${j.name}</b>, +${j.rep} on day ${N.ensure().job.done}.` : p ? ` Quickest way up: <b>${p.name}</b> (${W(p.cost)}, +${p.rep} in ${p.days} days).` : '';
    if (n === 2) {
      out.push({ t: 'Grow the trade: become a <b>Kruidenhandelaar</b>' + (nm ? have(2) + nm : need(2)), done: r >= 2, go: { pc: 'bank', sub: p || j ? 'naam' : 'rang' } });
      out.push({ t: 'A bigger warehouse: build <b>De Hal</b> behind the shed', done: !!deps.hasHal(), go: { pc: 'loods' } });
    } else {
      // every project of this rank can be done before the docks open (day 57 of the same playtest): then the Paravim, who open at the same moment, are the thing to do
      const P = deps.PARA || [], left = P.filter((x) => !owns(x[1])), nx = left.filter((x) => x[3] && x[3]()).map((x) => `<b>${x[0]}</b>`), zand = r < 3 && !nm && nx.length > 0;
      out.push({ t: 'Become a <b>Kruidenbaron</b>: the docks only deal with a big name' + (nm ? have(3) + nm : zand ? `${have(3)} Meanwhile the Paravim in De Zandwijk want a word (${P.length - left.length}/${P.length}): ${listN(nx)}.` : need(3)), done: r >= 3, go: zand ? MAP : { pc: 'bank', sub: nm ? 'naam' : 'rang' } });
    }
    return out;
  }
  function steps(ch) {
    if (ch === 'voorspel') {
      const i = idx(), b = state.bazaar || {}, n = Math.min(3, b.pre | 0);
      return [
        { t: 'Talk to <b>Freddy Sr.</b> in the warehouse', done: i > ORDER.indexOf('talk') },
        { t: 'Sell Pa\'s old shoarma junk on <b>Kaasplaats</b>', done: i > ORDER.indexOf('sell') },
        { t: `Repair three grills in <b>De Bazaar</b> with Pa, and get paid (${i > ORDER.indexOf('bazaar') ? 3 : n}/3)`, done: i > ORDER.indexOf('bazaar') || n >= 3 },
        { t: 'Collect from <b>Hamdi</b>, who has forgotten you', done: i > ORDER.indexOf('bazaar') || (b.pre | 0) > 3 },
        { t: 'Get the keys from Pa', done: i > ORDER.indexOf('bazaar') },
      ];
    }
    if (ch === 'proloog') {
      const i = idx(), d1 = deps.D1;
      return [
        { t: state.table ? 'Hire your first <b>Naknik</b> on the PC' : 'Buy a mixing table and hire your first <b>Naknik</b>', done: !!state.table && ((state.naknik | 0) > 0 || !!state.firstSale) && i > ORDER.indexOf('hire') }, // firstSale: hired once already (a lost siege can take every Naknik; the story card fell back to the Proloog)
        { t: 'Mix the first batch and sell it to <b>Shoarma Schmatzel</b>', done: i > ORDER.indexOf('batch') },
        { t: 'Say goodbye to Pa', done: i > ORDER.indexOf('dad2') },
        { t: 'Get a Maboota from <b>The Russian</b>', done: state.step === 'free' },
        { t: 'Take <b>Spekbuurt</b> from the Lampas', done: owns('spekbuurt'), go: MAP },
        { t: `Take ${listN(d1.slice(1).map((j) => `<b>${j[0]}</b>`))}`, done: !!state.district1, go: MAP },
        { t: 'Pa is coming home: pick him up at <b>Schiptagat</b>', done: paHome(), go: MAP },
      ];
    }
    if (ch === 'lampas') return actSteps(deps.LAMPAS, 'pindasausplein', '<b>Pindasausplein</b>: Jan van Kaas, boss of the Lampas',
      [{ t: 'Ome Joop has page 1 of Pa\'s notebook', done: has('recept1'), go: JOOP, wait: !unl('a1half'), when: 'halfway through the Lampas' }]);
    if (ch === 'nosh') return [...gates(2), ...actSteps(deps.NOSH, 'speltpolder', '<b>Speltpolder</b>: Goeroe Granola and the notebook page in the greenhouse')];
    if (ch === 'abd') return [...gates(3), ...actSteps(deps.ABD, 'kardemomdok', '<b>Kardemomdok</b>: De Abdavis and his files',
      [{ t: 'Ome Joop has page 2 of Pa\'s notebook', done: has('recept2'), go: JOOP, wait: !unl('a3half'), when: 'halfway through the docks' }])];
    return [
      { t: '<b>De Gouden Molen</b>: Oom Gerrit, Pa\'s old partner', done: owns('goudenmolen'), go: MAP, boss: true },
      { t: 'De Gouden Mix is yours', done: !!state.finale },
    ];
  }
  const doneCh = (ch) => (ch === 'voorspel' || ch === 'proloog' ? steps(ch).every((s) => s.done) : ch === 'lampas' ? !!state.act1 : ch === 'nosh' ? !!state.act2 : ch === 'abd' ? !!state.act3 : !!state.finale);

  // the chapter you are in and its next step
  function now() {
    const ch = CHAPTERS.find((c) => !doneCh(c.id)) || CHAPTERS[CHAPTERS.length - 1];
    const st = steps(ch.id), next = st.find((s) => !s.done && !s.wait) || st.find((s) => !s.done) || null;
    return { ch, steps: st, next, end: !!state.finale };
  }

  // one line for the status card / Vandaag: "Hoofdstuk 1 · De Lampas" + the step
  function line(short) {
    if (state.step === 'title') return '';
    const { ch, next, end } = now();
    const label = `<span class="vh-k">${ch.n > 0 ? `H${ch.n}` : ch.title} · ${ch.name}</span>`;
    if (end) return `<div class="vh-line">${label}<span>De Gouden Mix is yours. New Game+ waits at De Gouden Molen.</span></div>`;
    if (!next) return `<div class="vh-line">${label}<span>Chapter done. Drive home and see Pa.</span></div>`;
    const t = next.wait ? `${next.t} (${next.when})` : next.t;
    return `<div class="vh-line" data-vh="1">${label}<span>${short ? t.replace(/:.*$/, '') : t}</span></div>`;
  }

  // the Verhaal tab on the status card (top left): the chapter you are in, its steps, the next one gold
  function cardHTML() {
    if (state.step === 'title') return '';
    const { ch, steps: st, end } = now();
    let shown = false;
    const li = st.map((s) => { const isNext = !shown && !s.done && !s.wait; if (isNext) shown = true; return `<div class="hx-li${s.done ? ' ok' : ''}${isNext ? ' vh-nx' : ''}"${isNext && s.go ? ' data-vh="1"' : ''}><span class="d"></span><span>${s.t}${s.wait && !s.done ? ` <small>(${s.when})</small>` : ''}</span></div>`; }).join('');
    return `<div class="vh-cardh"><span class="vh-k">${ch.title} · ${esc(ch.name)}</span></div>${end ? '<div class="hx-li ok"><span class="d"></span><span>De Gouden Mix is yours.</span></div>' : li}<div class="vh-more">Tab: the whole story and the side quests</div>`;
  }
  // the Verhaal tab in the Overzicht: every chapter, the current one open
  function html() {
    const { ch: cur } = now();
    let h = '<div class="well vh-head"><b>De Gouden Mix</b> · the main story. Everything else is a <a href="#" data-vhside="1">side quest</a>: do them when you like.</div>';
    for (const c of CHAPTERS) {
      const done = doneCh(c.id), on = c === cur, locked = !done && !on;
      h += `<div class="vh-ch${done ? ' ok' : ''}${on ? ' on' : ''}${locked ? ' lock' : ''}"><div class="vh-ct"><i></i><b>${c.title} · ${esc(c.name)}</b><small>${esc(c.where)}</small></div>`;
      if (on) {
        h += `<div class="vh-stake">${esc(c.stake)}</div>`;
        const st = steps(c.id); let shown = false;
        for (const s of st) {
          const isNext = !shown && !s.done && !s.wait; if (isNext) shown = true;
          h += `<div class="gl${s.done ? ' ok' : ''}${isNext ? ' vh-next' : ''}"><i></i><span>${s.t}${s.wait && !s.done ? ` <small>(${s.when})</small>` : ''}</span>${isNext && s.go ? '<button class="ovb go" data-vhgo="1">Wijs de weg</button>' : ''}</div>`;
        }
      } else if (done) h += `<div class="vh-sum">${c.boss ? `${esc(c.boss)} is beaten.` : 'Done.'}</div>`;
      else h += `<div class="vh-sum">Opens after ${esc(CHAPTERS[CHAPTERS.indexOf(c) - 1].name)}.</div>`;
      h += '</div>';
    }
    return h;
  }
  // the Zijklussen tab: optional stories, each with what's next
  function sideHTML() {
    const L = (deps.sides ? deps.sides() : []).filter((s) => s.line || s.done);
    let h = '<div class="well">Side quests: optional, they never block the story. They pay, they make friends, and some make the story easier.</div>';
    if (!L.length) return h + '<div class="well" style="margin-top:8px">Nothing yet. Keep going with the story: people will start asking you for things.</div>';
    const act = L.filter((s) => !s.done), fin = L.filter((s) => s.done);
    for (const s of act) h += `<div class="gl zk"><i></i><span><b>${esc(s.name)}</b>${s.who ? ` <small>· ${esc(s.who)}</small>` : ''}<br><small>${s.line}</small></span>${s.go ? `<button class="ovb" data-zkgo="${s.id}">Wijs de weg</button>` : ''}</div>`;
    if (fin.length) h += `<div style="margin-top:10px;color:#3a6a8a;font-weight:600">Done</div>${fin.map((s) => `<div class="gl ok"><i></i><span>${esc(s.name)}</span></div>`).join('')}`;
    return h;
  }
  function go(target) {
    const g = target || (now().next || {}).go; if (!g) return false;
    if (g.map) { deps.openMap(); return true; }
    if (g.pc) { deps.openPC(g.pc, g.sub); return true; }
    if (g.x != null) { deps.route(g.x, g.z, g.name); return true; }
    if (typeof g === 'function') { g(); return true; }
    return false;
  }
  function bind(b, close, showSide) {
    b.querySelectorAll('[data-vhgo]').forEach((x) => x.onclick = () => { close(); go(); });
    b.querySelectorAll('[data-vhside]').forEach((x) => x.onclick = (e) => { e.preventDefault(); showSide(); });
    b.querySelectorAll('[data-zkgo]').forEach((x) => x.onclick = () => { const s = (deps.sides() || []).find((q) => q.id === x.dataset.zkgo); if (s && s.go) { close(); go(s.go); } });
  }

  // ---------------------------------------------------------------- chapter cards
  const css = document.createElement('style');
  css.textContent = `
#vhcard{position:fixed;inset:0;z-index:70;display:none;align-items:center;justify-content:center;background:radial-gradient(ellipse at center,rgba(40,22,8,.55),rgba(10,5,2,.86));cursor:pointer}
#vhcard .vc{width:min(620px,calc(100vw - 28px));text-align:center;color:#fff3d8;font:400 16px/1.45 Rubik,"Segoe UI",Arial,sans-serif;text-shadow:0 2px 6px #000;animation:vcIn .7s ease-out}
#vhcard .vc-k{font:800 13px Rubik,Arial;letter-spacing:.3em;text-transform:uppercase;color:#ffd36b}
#vhcard .vc-t{font:900 44px/1.05 "Arial Black",Rubik,Arial;margin:8px 0 6px;color:#fff;letter-spacing:.02em;background:linear-gradient(180deg,#fff6d8,#ffd36b 55%,#e8901a);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;filter:drop-shadow(0 3px 4px rgba(0,0,0,.6))}
#vhcard .vc-w{font-size:14px;color:#e8c890;margin-bottom:14px}
#vhcard .vc-s{max-width:520px;margin:0 auto}
#vhcard button.vc-g{border:0;cursor:pointer;font-size:15px;padding:10px 28px}
#vhcard .vc-g{display:inline-block;margin-top:18px;font:700 13px Rubik,Arial;letter-spacing:.08em;padding:7px 18px;border-radius:999px;color:#3a2000;background:linear-gradient(180deg,#fff1c8,#ffd27a 22%,#f2b84b 49%,#df8d1c 51%,#eda43a 80%,#ffc865);box-shadow:0 0 0 1px #b07a10,0 4px 12px rgba(0,0,0,.4)}
#vhcard .vc-bar{height:3px;width:180px;margin:12px auto 0;background:linear-gradient(90deg,transparent,#ffd36b,transparent)}
@keyframes vcIn{from{opacity:0;transform:translateY(14px) scale(.97)}to{opacity:1;transform:none}}
@media (max-width:600px){#vhcard .vc-t{font-size:32px}#vhcard .vc{font-size:14.5px}}
#objective .vh-line{display:flex;flex-direction:column;gap:1px;padding:2px 0 5px;margin-bottom:4px;border-bottom:1px solid rgba(255,211,107,.28);cursor:pointer}
#objective .vh-line .vh-k,#vandaag .vh-k{font:800 10px Rubik,Arial;letter-spacing:.12em;text-transform:uppercase;color:#ffd36b}
#objective .vh-line .vh-k::before,#vandaag .vh-k::before{content:"★ ";color:#ffb43a}
#objective .vh-cardh{margin-bottom:2px}#objective .vh-cardh .vh-k{font:800 10px Rubik,Arial;letter-spacing:.12em;text-transform:uppercase;color:#ffd36b}#objective .vh-cardh .vh-k::before{content:"★ ";color:#ffb43a}
#objective .hx-li.vh-nx{color:#ffe7a8}#objective .hx-li.vh-nx .d{background:#ffd36b}#objective .vh-more{font-size:10.5px;opacity:.6;margin-top:3px}
#vandaag .vd-story .vh-line{display:flex;flex-direction:column;gap:1px;margin:4px 0 2px;padding:5px 8px;border-radius:8px;background:rgba(255,211,107,.16);border:1px solid rgba(255,211,107,.45);font-size:12.5px}
#objective .zk-line{font-size:12.5px;opacity:.92}#objective .zk-line .zk-k{font:800 9.5px Rubik,Arial;letter-spacing:.12em;text-transform:uppercase;color:#9fd8ff;margin-right:5px}
#ovz .vh-ch{border:1px solid #cfe3f2;border-radius:10px;padding:8px 10px;margin-top:8px;background:#f6fbff}
#ovz .vh-ch.on{border-color:#e8b040;background:linear-gradient(180deg,#fffaf0,#fff);box-shadow:0 0 0 2px rgba(255,180,58,.35)}
#ovz .vh-ch.lock{opacity:.55}#ovz .vh-ch.ok .vh-ct b{color:#3a7a2a}
#ovz .vh-ct{display:flex;gap:8px;align-items:center}#ovz .vh-ct b{flex:1;font-size:15px}#ovz .vh-ct small{color:#6a8aa0}
#ovz .vh-ct i{width:18px;height:18px;border-radius:50%;flex:none;background:radial-gradient(circle at 35% 30%,#fff,#bfe2f8 45%,#7ab8e0);box-shadow:inset 0 0 0 1px #5e9cc6}
#ovz .vh-ch.ok .vh-ct i{background:radial-gradient(circle at 35% 30%,#f4ffe0,#9ae05a 45%,#3a9a2a)}#ovz .vh-ch.on .vh-ct i{background:radial-gradient(circle at 35% 30%,#fff6c8,#ffd36b 45%,#e8a01a)}
#ovz .vh-stake{margin:6px 0 4px 26px;color:#5a4020;font-style:italic}
#ovz .vh-sum{margin:2px 0 0 26px;color:#6a8aa0;font-size:13px}
#ovz .vh-ch .gl{margin-left:18px}#ovz .gl.vh-next span{font-weight:700;color:#7a4a00}#ovz .gl.vh-next i{background:radial-gradient(circle at 35% 30%,#fff6c8,#ffd36b 45%,#e8a01a)}
#ovz .ovb.go{background:linear-gradient(180deg,#fff1c8,#ffd27a 22%,#f2b84b 49%,#df8d1c 51%,#eda43a 80%,#ffc865);border-color:#b07a10;color:#3a2000}
#ovz .gl.zk i{background:radial-gradient(circle at 35% 30%,#eaf6ff,#9fd8ff 45%,#3a8ad0)}`;
  document.head.appendChild(css);
  const card = document.createElement('div'); card.id = 'vhcard'; document.body.appendChild(card);
  let cardOpen = null; const queue = [];
  function chapterCard(id, then, c) { queue.push({ id, then, c }); } // c: a card of its own ({ k, t, w, s }), e.g. the Nalatenschap ending (naam.js, T1 B1)
  function showNext() {
    if (cardOpen || !queue.length || deps.busy()) return;
    const q = cardOpen = queue.shift(), c = q.c ? { title: q.c.k, name: q.c.t, where: q.c.w, stake: q.c.s } : CHAPTERS.find((x) => x.id === q.id); if (!c || (!q.c && doneCh(c.id))) { cardOpen = null; return; } // a chapter already finished while its card waited: stale, drop it (playtest 2026-12-10 U4)
    state.inPC = true;
    card.innerHTML = `<div class="vc"><div class="vc-k">${c.title}</div><div class="vc-t">${esc(c.name)}</div><div class="vc-w">${esc(c.where)}${c.faction && c.faction !== 'everyone' ? ` · ${esc(c.faction)} turf` : ''}</div><div class="vc-bar"></div><div class="vc-s">${esc(c.stake)}</div>${q.c ? '<button class="vc-g" data-vcgo="1">GO ON</button>' : `<div class="vc-g">${document.body.classList.contains('touch') ? 'TAP' : 'CLICK OR PRESS E'} TO GO ON</div>`}</div>`;
    card.style.display = 'flex';
    [392, 523, 659, 784].forEach((f, i) => setTimeout(() => deps.beep && deps.beep(f, 0.3, 'triangle', 0.05), i * 160));
    const t0 = performance.now();
    card.onclick = (ev) => { if (performance.now() - t0 > 600 && (!q.c || (ev.target.closest && ev.target.closest('[data-vcgo]')))) closeCard(); }; // the ending card closes on its button only: a stray tap lost it (playtest 2026-12-12 P4)
  }
  function closeCard() { if (!cardOpen) return; const q = cardOpen; cardOpen = null; card.style.display = 'none'; state.inPC = false; if (q.then) q.then(); }
  function defer() { if (!cardOpen) return; queue.unshift(cardOpen); cardOpen = null; card.style.display = 'none'; } // the PC opened over it: show it again once the PC is shut, not stacked on top (U4)
  function key(k) { if (cardOpen && (k === 'e' || k === 'enter' || k === ' ' || k === 'escape')) { if (!cardOpen.c || k === 'enter' || k === 'e') closeCard(); return true; } return false; }

  // a chapter opens: its card once, then its opening scene (deps.scene(id) returns dialogue lines or null)
  let watchT = 0; const sceneQ = [];
  // a chapter ends: its closing scene (deps.closing(id) returns dialogue lines), once Eddy is free again
  function closing(id, then) { const lines = deps.closing && deps.closing(id); if (lines && lines.length) sceneQ.push({ lines, then }); else if (then) then(); }
  function update(dt) {
    showNext();
    watchT += dt; if (watchT < 1) return; watchT = 0;
    if (state.step !== 'free' || deps.busy()) return;
    if (sceneQ.length) { const q = sceneQ.shift(); deps.dialogue(q.lines, q.then); return; } // a chapter's closing scene comes before the next card
    const v = V(); if (!v.settled) { settle(); v.settled = true; }
    const { ch, end } = now();
    if (end || ch.id === 'voorspel' || ch.id === 'proloog' || v.seen[ch.id]) return;
    v.seen[ch.id] = econ.ensure().day; deps.save();
    chapterCard(ch.id, () => { const lines = deps.scene && deps.scene(ch.id); if (lines && lines.length) deps.dialogue(lines); });
  }
  // an old save that is already deep in the story should not get every past card: mark what is behind you as seen
  function settle() { const v = V(), { ch } = now(); for (const c of CHAPTERS) { if (c === ch) break; v.seen[c.id] = v.seen[c.id] || 1; } }

  return { closing, now, line, cardHTML, html, sideHTML, bind, go, update, settle, key, chapterCard, defer, isOpen: () => !!cardOpen, ending: () => !!(cardOpen && cardOpen.c), CHAPTERS, steps };
}
