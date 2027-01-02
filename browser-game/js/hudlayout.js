// One HUD layout for the street (UI/UX pass 2026-11-29: "it is overwhelming with all the overlays").
// Four corners and one message lane, the same idea as the raid HUD:
//   top left    the status card: where you are + time and weather on one row, the objective (two lines, click for all), the day plan (one line)
//   top right   your Wilders, the income line, and Vandaag folded to a pill (it opens for a few seconds when a goal ticks or a new day starts)
//   top centre  the message lane: street toasts are a slim notice here, one at a time, instead of a headline over the middle of the screen
//   bottom left Shooki (tips, cards)          bottom right  the weapon pill
// The controls bar only shows in the first market days; dialogue and the PC dim the corners.
// This file only adds CSS and a few classes on <html>/<body>; the modules keep drawing their own boxes.
export function createHudLayout(deps) {
  const { state, day, busy } = deps;
  document.documentElement.classList.add('hux');
  const css = document.createElement('style');
  css.textContent = `
html.hux #objective{font-size:15px!important;line-height:1.3;max-width:380px;cursor:pointer}
html.hux #objective .ob-main{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
html.hux #objective.ob-open .ob-main{display:block}
html.hux #objective #dayplan{font-size:12px!important;font-weight:400;margin-top:4px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;opacity:.9}
html.hux #objective.ob-open #dayplan{display:block}
html.hux #objective .ob-more{display:none;font-size:10.5px;font-weight:400;opacity:.6;margin-top:2px}
html.hux #objective.ob-long .ob-more{display:block}html.hux #objective.ob-open .ob-more{display:none}
html.hux #kit{display:none!important}
html.hux #income{font-size:12px!important;opacity:.85}
html.hux #dstrip .d2{display:none}
html.hux #dstrip{white-space:nowrap}
@media (min-width:821px) and (min-height:501px){
  html.hux #dstrip{left:var(--hux-areaR,340px)!important;top:var(--hux-areaT,14px)!important;transform:none!important;max-width:none!important;padding:3px 12px 4px!important;font-size:12px!important;border-radius:999px!important;text-align:left!important}
  html.hux #vandaag{top:88px!important}
}
html.hux #vandaag.fold>:not(.vd-h){display:none!important}
html.hux #vandaag.fold{width:auto!important;min-width:200px;padding:6px 10px!important}
html.hux #vandaag.fold .vd-h img{width:24px;height:24px}
html.hux #vandaag.fold .vd-t{font-size:10px}html.hux #vandaag.fold .vd-t b{font-size:13px}
html.hux #toast{top:156px!important;left:50%!important;transform:translateX(-50%)!important;width:auto!important;max-width:min(470px,86vw);font-size:20px!important;line-height:1.15;padding:8px 18px 9px;box-sizing:border-box;z-index:20!important;isolation:isolate}
html.hux #toast::before{content:'';position:absolute;inset:0;z-index:-1;border-radius:14px;background:linear-gradient(180deg,rgba(110,72,42,.72),rgba(46,28,14,.86));border:1px solid rgba(255,226,170,.3);box-shadow:0 4px 18px rgba(0,0,0,.35)}
html.hux #toast{background:none!important;-webkit-text-fill-color:#ffd36b!important;color:#ffd36b!important;filter:none!important;text-shadow:0 1px 2px rgba(0,0,0,.85)!important}
html.hux #toast small{display:block;font:500 13.5px/1.35 Rubik,Arial,sans-serif!important;color:#f3e6c8!important;margin-top:3px;letter-spacing:0;text-transform:none}
html.hux body.inraid #toast{top:52px!important;bottom:auto!important} /* only the top edge in a raid: a phone rule also set the bottom edge and stretched the toast into a tall empty panel */
@media (max-width:600px) and (orientation:portrait){html.hux #toast{top:auto!important;bottom:calc(250px + env(safe-area-inset-bottom))!important;font-size:16px!important;max-width:92vw}html.hux #toast small{font-size:12.5px!important}html.hux #objective{font-size:13px!important;max-width:58vw!important}html.hux #income{display:none!important}}
@media (max-width:600px) and (orientation:portrait){html.hux body:has(#guide[style*="flex"]) #toast{bottom:auto!important;top:calc(150px + env(safe-area-inset-top))!important}} /* Shooki's tutorial card owns the bottom of an upright phone: the toast moves up under the objective instead of hiding behind it */
@media (max-height:500px){html.hux #toast{top:10px!important;font-size:15px!important;max-width:50vw}html.hux #toast small{font-size:11.5px!important}html.hux #objective .ob-main{-webkit-line-clamp:2}}
/* a phone on its side (Tristan 2026-11-29: "focus on that one more, this is how you play"): the top row is area + clock, the card
   stays narrow, messages sit low in the middle above the pill bar, Shooki is compact, and in a raid the score shrinks to the
   number so the minimap fits under it on the right, away from the left stick */
@media (max-height:500px) and (orientation:landscape){
  html.hux #dstrip{left:var(--hux-areaR,300px)!important;top:var(--hux-areaT,8px)!important;transform:none!important;max-width:calc(100vw - var(--hux-areaR,300px) - 190px)!important;padding:2px 10px 3px!important;font-size:11px!important;border-radius:999px!important;text-align:left!important;overflow:hidden;text-overflow:ellipsis}
  html.hux #income{display:none!important}
  html.hux #objective{max-width:min(40vw,330px)!important;font-size:12.5px!important;padding:6px 10px 7px!important}
  html.hux #objective .hx-li{font-size:12px;line-height:1.25}html.hux #objective .hx-li[data-hxn]+.hx-li[data-hxn]{display:none}
  html.hux #nvBanner{top:30%!important;padding:8px 0 10px!important}html.hux #nvBanner .b1{font-size:clamp(16px,3.4vw,26px)!important}html.hux #nvBanner .b2{font-size:14px!important;margin-top:4px!important;padding:0 18vw!important}
  html.hux body.touch #shookitip .st-text{font-size:12.5px!important;line-height:1.35!important}html.hux body.touch #shookitip .st-from{font-size:10.5px!important}
  html.hux body.touch.in-mission #shookitip .st-text{-webkit-line-clamp:2!important}
  html.hux #objective .hx-tabs{margin-bottom:4px}html.hux #objective .hx-tabs button{font-size:9.5px;padding:3px 7px}
  html.hux #objective #dayplan{font-size:11px!important}
  html.hux #toast{top:auto!important;bottom:calc(64px + env(safe-area-inset-bottom))!important;max-width:min(52vw,440px);font-size:15px!important;padding:6px 14px 7px}
  html.hux body.touch:not(.ui-modal) #shookitip{top:auto!important;bottom:calc(60px + env(safe-area-inset-bottom))!important;width:min(400px,calc(100vw - 340px))!important;padding:7px 10px!important;font-size:12.5px!important;gap:8px!important}
  html.hux body.touch #shookitip .st-av img{width:38px!important;height:38px!important}
  html.hux body.touch #shookitip .st-title{font-size:14px!important;margin:0 0 2px!important}
  html.hux body.touch #shookitip .st-text{-webkit-line-clamp:3!important}
  html.hux body.touch #shookitip .st-btns{margin-top:4px!important}html.hux body.touch #shookitip .st-ok{padding:5px 12px!important;font-size:13px!important}
  html.hux body.touch.in-mission #nvScore{padding:4px 12px!important;min-width:0!important}
  html.hux body.touch.in-mission #nvScore .l,html.hux body.touch.in-mission #nvScore .r{display:none!important}
  html.hux body.touch #nvMap{top:calc(62px + env(safe-area-inset-top))!important;bottom:auto!important;left:auto!important;right:calc(10px + env(safe-area-inset-right))!important;transform:scale(.55)!important;transform-origin:right top!important}
}
html.hux body.hux-nohelp #help{display:none!important}
html.hux body.hux-dim #vandaag,html.hux body.hux-dim #dstrip,html.hux body.hux-dim #income,html.hux body.hux-dim #weapon,html.hux body.hux-dim #objective,html.hux body.hux-dim #area{opacity:.3!important;transition:opacity .25s}
html.hux #vandaag,html.hux #dstrip,html.hux #objective{transition:opacity .25s}`;
  document.head.appendChild(css);
  // ------------------------------------------------------------------ the top-left card: three tabs (Tristan 2026-11-29: "have it interchangeable")
  //   Nu       the most useful next steps (js/pchelp.js todo) + today's plan line. The default: it changes as the day goes.
  //   Vandaag  Shooki's three goals for today (the separate Vandaag card is folded away while the tabs are up); tap one for a route
  //   Verhaal  the story goal (what used to sit there all the time); a dot when it changed and you have not looked
  // During Chapter 0 and Shooki's tour only the story goal shows (it is the tutorial's guide). A raid writes its own step list here.
  css.textContent += `
html.hux #objective .hx-tabs{display:flex;gap:4px;margin:-2px 0 6px}
html.hux #objective .hx-tabs button{all:unset;cursor:pointer;font:700 10.5px/1 Rubik,Arial,sans-serif;letter-spacing:.06em;text-transform:uppercase;padding:4px 8px 4px;border-radius:999px;color:#f3e6c8;opacity:.6;background:rgba(255,255,255,.06);border:1px solid rgba(255,226,170,.18);position:relative}
html.hux #objective .hx-tabs button.on{opacity:1;color:#2a1608;background:linear-gradient(180deg,#ffe3a0,#e8a33d);border-color:#ffd36b}
html.hux #objective .hx-tabs button i{position:absolute;right:-2px;top:-2px;width:7px;height:7px;border-radius:50%;background:#ff7a4a;box-shadow:0 0 0 1px #2a1608}
html.hux #objective .hx-tabs button.pop{animation:hxPop .9s ease-out 2}@keyframes hxPop{50%{transform:scale(1.15);opacity:1}}
html.hux #objective .hx-li{display:flex;gap:7px;align-items:flex-start;font-size:13.5px;font-weight:600;line-height:1.3;padding:2px 0;cursor:pointer}
html.hux #objective .hx-li .d{flex:none;width:13px;height:13px;margin-top:2px;border-radius:50%;border:1.5px solid #ffd36b;box-sizing:border-box}
html.hux #objective .hx-li.ok{opacity:.55;text-decoration:line-through}html.hux #objective .hx-li.ok .d{background:#7fd67f;border-color:#7fd67f}
html.hux #objective .hx-li small{flex:none;margin-left:auto;color:#ffd36b;font-weight:700;padding-left:8px}
html.hux #objective .hx-li b{color:#ffd36b}
html.hux #objective .hx-note{font-size:11px;font-weight:400;opacity:.7;margin-top:3px}
html.hux body.hux-tabs #vandaag{display:none!important}
/* (gameplay audit G1) #objective is a .hud element, and .hud lets every click through to the game: the tabs, the lines and
   "klik voor alles" never got a click or a tap, so the week-one plan on Vandaag could not be opened. Off a raid, the parts you
   can use take the pointer (the rest of the card stays see-through); a compact card takes the whole tap that opens it. In a raid
   on a mouse the card stays see-through: a click there is a shot. */
html.hux body:not(.in-mission) #objective :is(.hx-tabs button,.hx-li,[data-vh],.ob-main,.ob-more),html.hux body.hux-compact:is(.touch,:not(.in-mission)) #objective{pointer-events:auto}
@media (max-width:600px) and (orientation:portrait){html.hux #objective .hx-li{font-size:12.5px}html.hux #objective .hx-tabs button{font-size:10px;padding:4px 7px}}`;
  const obj = document.getElementById('objective');
  const H = () => (state.hud && typeof state.hud === 'object' ? state.hud : (state.hud = { tab: 'nu', seen: '' }));
  let story = '', lastHTML = '', popTab = '', goalsDone = -1;
  const tabsOn = () => !!(deps.tabs && deps.tabs());
  // compact (a phone on its side, Tristan 2026-11-29: "still too much going on"): the card is one line until tapped
  let openT = 0;
  const compact = () => document.body.classList.contains('hux-compact');
  function setOpen(on) { if (!obj) return; obj.classList.toggle('hx-open', on); openT = on ? 7 : 0; }
  if (obj) obj.addEventListener('click', (e) => {
    if (compact() && !obj.classList.contains('hx-open')) { e.stopPropagation(); setOpen(true); return; } // first tap opens, the next ones act
    if (compact() && !e.target.closest('[data-hxt],[data-hxg],[data-hxn],[data-vh]')) { e.stopPropagation(); setOpen(false); return; } // a tap on the open card (not a tab or a line) folds it
    if (compact()) openT = 7;
    if (obj.querySelector('.rs')) { if (compact()) { e.stopPropagation(); setOpen(false); } return; } // a raid's step list
    const tb = e.target.closest('[data-hxt]'); if (tb) { e.stopPropagation(); H().tab = tb.dataset.hxt; if (H().tab === 'verhaal') H().seen = story; render(true); return; }
    const g = e.target.closest('[data-hxg]'); if (g) { e.stopPropagation(); if (deps.goTo) deps.goTo(g.dataset.hxg); return; }
    const sv = e.target.closest('[data-vh]'); if (sv) { e.stopPropagation(); if (deps.storyGo) deps.storyGo(); return; } // the main story line: show the way
    const n = e.target.closest('[data-hxn]'); if (n) { e.stopPropagation(); if (deps.toPC) deps.toPC(n.dataset.hxn); return; }
    if (!obj.querySelector('.ob-main')) return; e.stopPropagation(); obj.classList.toggle('ob-open');
  });
  const more = () => `<div class="ob-more">${document.body.classList.contains('touch') ? 'tap' : 'click'} for all</div>`; // English like the lines above it (playtest 2026-12-14 s1 #11)
  // setObjective goes through here: the story text is kept, the card is drawn from the chosen tab
  function objective(html) {
    const i = html.indexOf('<div id="dayplan">'), main = i >= 0 ? html.slice(0, i) : html, rest = i >= 0 ? html.slice(i) : '';
    story = main; plan = rest;
    if (!tabsOn()) return main.trim() ? `<div class="ob-main">${main}</div>${more()}${rest}` : rest;
    return card();
  }
  let plan = '';
  const VH_LINE = /<div class="vh-line"[\s\S]*?<\/span><\/div>/; // the main story line inside the objective (js/verhaal.js line())
  const plainStory = () => story.replace(/<[^>]+>/g, '').trim();
  function card() {
    const h = H(); let tab = ['nu', 'vandaag', 'verhaal'].includes(h.tab) ? h.tab : 'nu';
    const V = deps.vandaag && deps.vandaag(), goals = V ? V.goals : [], done = goals.filter((g) => g.done).length;
    if (tab === 'vandaag' && !goals.length) tab = 'nu';
    const storyNew = story && plainStory() !== (h.seen || '').replace(/<[^>]+>/g, '').trim() && tab !== 'verhaal';
    const T = (k, label, extra = '') => `<button data-hxt="${k}" class="${tab === k ? 'on' : ''}${popTab === k ? ' pop' : ''}">${label}${extra}</button>`;
    let body = '';
    if (tab === 'nu') {
      const td = (deps.todo ? deps.todo() : []).filter((x) => x.hud !== '').slice(0, 2).map((x) => [x[0], (document.body.classList.contains('touch') ? (x.hud || x[1]).replace(/\bE (on|at) /g, 'ACTIE $1 ') : x.hud || x[1])]); // .hud: the short version (js/pchelp.js)
      const mainLine = deps.main ? deps.main() : ''; // story mode: the main story is always the first line (js/verhaal.js)
      body = mainLine + (td.length ? td.map(([t, s]) => `<div class="hx-li" data-hxn="${t}"><span class="d"></span><span>${s}</span></div>`).join('') : `<div class="ob-main">${(mainLine ? story.replace(VH_LINE, '') : story) || 'Nothing urgent. Take a joint, or let the Naknikim work.'}</div>`);
      body += plan;
    } else if (tab === 'vandaag') {
      body = goals.map((g) => `<div class="hx-li${g.done ? ' ok' : ''}" data-hxg="${g.id}"><span class="d"></span><span>${g.label}</span>${g.pay && !g.done ? `<small>+W ${g.pay}</small>` : ''}</div>`).join('') + `<div class="hx-note">${V.note && done < goals.length ? V.note + ' ' : ''}${done === goals.length ? 'Klaar voor vandaag. New ones tomorrow.' : `${goals.length === 3 ? 'All three' : 'All of them'}: a bonus. ${document.body.classList.contains('touch') ? 'Tap' : 'Click'} one for a route.`}</div>`;
    } else { h.seen = story; const sc = deps.storyCard ? deps.storyCard() : ''; body = sc ? `${sc}<div class="ob-main">${story.replace(VH_LINE, '')}</div>` : `<div class="ob-main">${story}</div>${more()}`; }
    const ar = document.getElementById('area'), ds = document.querySelector('#dstrip .d1'), where = `${ar ? ar.textContent : ''}${ds ? ' · ' + ds.textContent : ''}`;
    return `<div class="hx-where">${where}</div><div class="hx-tabs">${T('nu', 'Nu')}${goals.length ? T('vandaag', `Vandaag ${done}/${goals.length}`) : ''}${T('verhaal', 'Verhaal', storyNew ? '<i></i>' : '')}</div>${body}`;
  }
  function render(force) {
    if (!obj || !tabsOn() || obj.querySelector('.rs')) return;
    const h = card(); if (h === lastHTML && !force) return; lastHTML = h; obj.innerHTML = h;
  }
  let t = 0, lastObj = '';
  function update(dt) {
    t += dt; if (t < 0.25) return; t = 0;
    const b = document.body, a = document.getElementById('area');
    if (a) { const r = a.getBoundingClientRect(); if (r.width) { document.documentElement.style.setProperty('--hux-areaR', Math.round(r.right + 10) + 'px'); document.documentElement.style.setProperty('--hux-areaT', Math.round(r.top) + 'px'); } }
    b.classList.toggle('hux-nohelp', (day() || 1) > 2 && state.step === 'free');
    b.classList.toggle('hux-dim', !!busy());
    const cp = innerWidth > innerHeight && innerHeight <= 500; if (cp !== b.classList.contains('hux-compact')) { b.classList.toggle('hux-compact', cp); setOpen(false); }
    if (openT > 0 && (openT -= 0.25) <= 0) setOpen(false); // an opened card folds back by itself
    tipTick();
    const on = tabsOn(); b.classList.toggle('hux-tabs', on);
    if (on) { // a goal ticked: the Vandaag tab pulses
      const V = deps.vandaag && deps.vandaag(), d = V ? V.goals.filter((g) => g.done).length : 0;
      if (goalsDone >= 0 && d > goalsDone) { popTab = 'vandaag'; setTimeout(() => { popTab = ''; }, 2000); }
      goalsDone = d; render();
    } else if (lastHTML && obj && obj.querySelector('.hx-tabs')) { lastHTML = ''; obj.innerHTML = story.trim() ? `<div class="ob-main">${story}</div>${more()}${plan}` : plan; }
    if (obj) { const m = obj.querySelector('.ob-main'); const k = m ? m.innerHTML : ''; if (k !== lastObj) { lastObj = k; obj.classList.remove('ob-open'); } obj.classList.toggle('ob-long', !!(m && m.scrollHeight > m.clientHeight + 2)); }
  }
  // Shooki's tip in compact: a one-line bubble (who + title); tap it to read, then Tamam closes it as before
  let tipK = '';
  function tipTick() {
    const el = document.getElementById('shookitip'); if (!el) return;
    if (!el.dataset.hux) { el.dataset.hux = '1'; el.addEventListener('click', (e) => { if (!compact() || el.classList.contains('st-open') || e.target.closest('button')) return; e.stopPropagation(); el.classList.add('st-open'); }, true); }
    const k = (el.querySelector('.st-title') || {}).textContent || ''; if (k !== tipK) { tipK = k; el.classList.remove('st-open'); }
  }
  css.textContent += `
html.hux #objective .hx-where{display:none}
html.hux body.hux-compact #area,html.hux body.hux-compact #dstrip,html.hux body.hux-compact #income{display:none!important}
html.hux body.hux-compact #objective{top:calc(8px + env(safe-area-inset-top))!important;max-width:min(46vw,380px)!important;padding:5px 12px 6px!important;margin-left:0!important;border-radius:999px!important;font-size:12.5px!important}
html.hux body.hux-compact #objective:not(.hx-open) .hx-tabs,html.hux body.hux-compact #objective:not(.hx-open) #dayplan,html.hux body.hux-compact #objective:not(.hx-open) .hx-note,html.hux body.hux-compact #objective:not(.hx-open) .ob-more{display:none!important}
html.hux body.hux-compact #objective:not(.hx-open) .hx-li+.hx-li{display:none!important}
html.hux body.hux-compact #objective:not(.hx-open) .hx-li span:not(.d),html.hux body.hux-compact #objective:not(.hx-open) .ob-main{display:block!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;-webkit-line-clamp:unset!important}
html.hux body.hux-compact #objective:not(.hx-open) .hx-li{font-size:12.5px;padding:0;min-width:0}html.hux body.hux-compact #objective:not(.hx-open) .hx-li span:not(.d){min-width:0;flex:1}
/* phone, closed: one line only (2026-12-25, "the screen fills up"): no chapter label, and the step under the goal only when there is no goal line. Tap opens it all */
html.hux body.hux-compact #objective:not(.hx-open) :is(.vh-cardh,.vh-more,.vh-line .vh-k){display:none!important}
html.hux body.hux-compact #objective:not(.hx-open):has(.ob-main,.vh-line) .hx-li{display:none!important}
html.hux body.hux-compact #objective:not(.hx-open) .vh-line>span:not(.vh-k){display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
html.hux body.hux-compact #objective:not(.hx-open){max-width:min(38vw,330px)!important;padding:4px 22px 5px 11px!important;font-size:12px!important;opacity:.92}
html.hux body.hux-compact #objective:not(.hx-open) .ob-main,html.hux body.hux-compact #objective:not(.hx-open) .hx-li{font-size:12px!important}
html.hux body.hux-compact #objective:not(.hx-open):after{content:'▾';position:absolute;right:8px;top:5px;font-size:10px;opacity:.6}
html.hux body.hux-compact #objective.hx-open{border-radius:14px!important;max-width:min(52vw,420px)!important;max-height:calc(100vh - 90px);overflow:auto}
html.hux body.hux-compact #objective.hx-open .hx-where{display:block;font-size:10.5px;letter-spacing:.08em;text-transform:uppercase;color:#ffd36b;opacity:.85;margin-bottom:5px}
html.hux body.hux-compact #objective.hx-open .hx-li{display:flex!important}
html.hux body.hux-compact #objective:not(.hx-open) .rs-h,html.hux body.hux-compact #objective:not(.hx-open) .rs small,html.hux body.hux-compact #objective:not(.hx-open) .rs .then{display:none!important}
html.hux body.hux-compact #objective:not(.hx-open) .rs li{padding:0!important;background:none!important;box-shadow:none!important;font-size:12.5px!important}
html.hux body.hux-compact #objective .rs{min-width:0}
html.hux body.hux-compact #money{font-size:17px!important;top:calc(6px + env(safe-area-inset-top))!important}
html.hux body.hux-compact #toast{font-size:13px!important;padding:5px 14px 6px!important;max-width:min(48vw,400px)!important;bottom:calc(58px + env(safe-area-inset-bottom))!important}
html.hux body.hux-compact #toast small{font-size:11.5px!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:1px!important}
html.hux body.hux-compact.inraid #toast{top:auto!important} /* a phone on its side in a raid: only the bottom edge, low between the sticks (the raid rule's top edge stretched it) */
/* with a program open on the PC: on the window's own bar, right of File / View / Help (main.js toastClear sets the place), one or two small lines */
html.hux body #toast.inbar.inbar.inbar{transform:none!important;width:max-content!important;max-width:var(--tw)!important;font-size:14px!important;line-height:1.2;padding:4px 12px 5px!important;text-align:left}
html.hux body #toast.inbar.inbar.inbar::before{border-radius:8px;background:linear-gradient(180deg,rgba(110,72,42,.96),rgba(46,28,14,.98))}
html.hux body #toast.inbar.inbar.inbar small{display:inline!important;margin:0 0 0 8px!important;font-size:12px!important;white-space:normal!important}
html.hux body.hux-compact.touch:not(.ui-modal) #shookitip:not(.st-open){top:calc(6px + env(safe-area-inset-top))!important;bottom:auto!important;left:calc(min(46vw,380px) + 22px)!important;transform:none!important;max-width:calc(100vw - min(46vw,380px) - 190px)!important;width:auto!important;padding:4px 12px 4px 4px!important;border-radius:999px!important;align-items:center!important;cursor:pointer;gap:7px!important}
html.hux body.hux-compact.touch:not(.ui-modal) #shookitip:not(.st-open) .st-text,html.hux body.hux-compact.touch:not(.ui-modal) #shookitip:not(.st-open) .st-btns{display:none!important}
html.hux body.hux-compact.touch:not(.ui-modal) #shookitip:not(.st-open){pointer-events:auto!important} /* the pill takes the tap that opens it (index.html lets touches through the tip) */
html.hux body.hux-compact.touch:not(.ui-modal) #shookitip:not(.st-open) .st-av img{width:28px!important;height:28px!important}
html.hux body.hux-compact.touch:not(.ui-modal) #shookitip:not(.st-open) .st-title{font-size:12.5px!important;margin:0!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
html.hux body.hux-compact.touch:not(.ui-modal) #shookitip:not(.st-open) .st-from{font-size:9.5px!important}
html.hux body.hux-compact.touch:not(.ui-modal) #shookitip:not(.st-open) .st-from span:after{content:' · tik om te lezen'}
html.hux body.hux-compact.touch:not(.ui-modal) #shookitip.st-open .st-text{-webkit-line-clamp:unset!important;display:block!important;max-height:42vh;overflow:auto}
html.hux body.hux-compact #nvHud{transform:scale(.78);transform-origin:left bottom}
html.hux body.hux-compact.in-mission #nvHud .w:last-child{display:none}
html.hux body.hux-compact #nvPark{transform:scale(.8);transform-origin:left top}
html.hux body.hux-compact .tpills .tp{padding-top:5px!important;padding-bottom:5px!important;font-size:11px!important}
html.hux body.hux-compact #nvBanner .b2{display:none}`;
  // Tristan 2026-12-25: "make it so you can toggle the objective box". A small button beside the card hides it (O on a keyboard);
  // hidden, only a "Goal" pill is left where it was. Remembered between sessions. The card keeps its place (visibility, not display),
  // so the pill can sit where it was and the button disappears when the game itself hides the card (title, PC, menus).
  const OFF_KEY = 'sme-objoff'; let off = false; try { off = localStorage.getItem(OFF_KEY) === '1'; } catch (e) { /* private mode */ }
  const tog = document.createElement('button'); tog.id = 'objTog'; tog.type = 'button'; document.body.appendChild(tog);
  css.textContent += `
html.hux body.hux-objoff #objective{visibility:hidden!important;pointer-events:none!important}
#objTog{all:unset;position:fixed;left:0;top:0;display:none;box-sizing:border-box;cursor:pointer;pointer-events:auto;z-index:20;font:700 11px/1 Rubik,Arial,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#f3e6c8;
  min-width:22px;height:22px;padding:0 6px;border-radius:999px;text-align:center;line-height:22px;background:linear-gradient(180deg,rgba(110,72,42,.6),rgba(34,20,10,.72));border:1px solid rgba(255,211,107,.45);box-shadow:0 2px 6px rgba(0,0,0,.3);opacity:.8}
#objTog:hover{opacity:1}body.hux-objoff #objTog{padding:0 10px;opacity:.9}
@media (pointer:coarse){#objTog{min-width:28px;height:28px;line-height:28px;font-size:12px}}`;
  function setOff(v) { off = v; document.body.classList.toggle('hux-objoff', off); try { localStorage.setItem(OFF_KEY, off ? '1' : '0'); } catch (e) { /* ignore */ } placeTog(); }
  tog.addEventListener('pointerdown', (e) => e.stopPropagation());
  tog.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); setOff(!off); });
  addEventListener('keydown', (e) => { if (e.code !== 'KeyO' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return; if (!obj || getComputedStyle(obj).display === 'none') return; setOff(!off); });
  function placeTog() {
    if (!obj) return; document.body.classList.toggle('hux-objoff', off);
    const cs = getComputedStyle(obj), r = obj.getBoundingClientRect(), modal = document.body.classList.contains('ui-modal');
    if (cs.display === 'none' || !r.width || !obj.innerHTML.trim() || modal) { tog.style.display = 'none'; return; }
    tog.style.display = 'block'; tog.textContent = off ? '▸ Goal' : '–'; tog.title = off ? 'Show the objective (O)' : 'Hide the objective (O)';
    const x = off ? r.left : r.right + 5, y = off ? r.top : r.top + 2;
    tog.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  }
  placeTog();
  let togT = 0; // placed 6x a second: getBoundingClientRect forces a layout
  return { update: (dt) => { update(dt); if ((togT += dt) > 0.16) { togT = 0; placeTog(); } }, objective, render };
}
