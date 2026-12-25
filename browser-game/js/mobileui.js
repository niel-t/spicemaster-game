// Phone and tablet interface pass (2026-11-28, Tristan: "fix every interface in phone and tablet mode").
// js/mobile.js decides what kind of device this is; this file only fixes how the screens sit on it:
//
//   Body classes  ui-modal (a window, the Overzicht, the shop or a card is open) and in-dialogue, so CSS can move
//                 Shooki's tips out of the way and hide the van's pedals while someone is talking.
//   Tables        PC programs and the Overzicht use wide tables (Garage Mo, De Loods, Mengkamer, Klanten...). On an
//                 upright phone each row becomes a small card: the first cell as its title, the other cells as
//                 "label value" pairs, buttons on the right. The labels come from the table's own header row.
//   Tap targets   tabs, chips, close buttons and the bottom pills are at least ~36-44 px on touch screens.
//   Safe areas    windows and cards keep clear of the notch and the home bar (env(safe-area-inset-*)).
//
// It never changes game rules, only layout. The mission HUD stacking lives in js/input.js (stackHud).

const CSS = `
/* ---------- touch: comfortable tap targets ---------- */
body.touch #ovz .ov-t button{min-height:36px;padding:6px 12px}
body.touch #ovz .ovb,body.touch #ovz button.b95{min-height:34px;padding:6px 12px}
body.touch .smeX,body.touch #bzov .bz-x,body.touch #shop .gsX{width:44px!important;height:34px!important;font-size:18px!important}
body.touch .bz-chip{padding:6px 12px;font-size:13px}
body.touch #shookitip .st-ok{padding:8px 14px;font-size:14px}
body.touch #shookitip .st-off{padding:8px 4px;font-size:13px}
body.touch #nieuwcard button,body.touch .t10-bt button{min-height:40px}
body.touch #touchUI .tp{height:40px;min-width:52px;font-size:11px}
body.touch #touchUI .tp[data-k=pause]{min-width:44px;font-size:13px}
@media (max-width:480px){body.touch #touchUI .tpills{gap:6px}body.touch #touchUI .tp{height:38px;padding:0 10px;font-size:10.5px;min-width:0}body.touch #touchUI .tp[data-k=pause]{width:42px}}
@media (max-height:500px){body.touch #touchUI .tp{height:36px;font-size:10.5px}}

/* ---------- small text that was under 11 px on a phone ---------- */
@media (max-width:820px),(max-height:500px){
  #area{font-size:11px!important}
  .kk .kk-l,.kk .kk-r,.kk-fcs small,.bz-ad small,.km-gh small{font-size:11px!important}
  .bz-gi span{font-size:11px!important}
}

/* ---------- Shooki's tips and the guide while a window is open (any input): docked at the bottom edge, and the window
   shrinks by --dockH so nothing in it is covered. The street toast waits until the window closes (main.js pauses it) ---------- */
body.ui-modal #toast:not([data-in-win="1"]){visibility:hidden!important} /* only a toast left over from before the window opened; one fired inside it (a button's result, an error) shows */
body.ui-modal #shookitip{bottom:calc(8px + var(--dockG,0px) + env(safe-area-inset-bottom))!important;top:auto!important;left:50%!important;transform:translateX(-50%)!important;max-width:calc(100vw - 16px)}
body.ui-modal #shookitip{padding:8px 12px!important;width:min(560px,calc(100vw - 16px))!important}
body.ui-modal #shookitip .st-av{display:none}
body.ui-modal #shookitip .st-text{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
body.ui-modal #shookitip .st-btns{margin-top:4px}
body.ui-paused #shookitip,body.ui-paused #guide{display:none!important}
body.ui-docked #pc{bottom:var(--dockH,0px)}
/* ---------- a PC window open: the tip folds into a one-line pill on the Kaasdows taskbar instead of docking under the window, which took
   147 px off it after the first Kruidenbeurs buy and pushed the spice table below the fold (gameplay audit G8); tap or click it to read ---------- */
body.tip-pc.ui-modal #shookitip:not(.st-open){bottom:calc(5px + var(--dockG,0px) + env(safe-area-inset-bottom))!important;width:auto!important;max-width:min(460px,max(200px,calc(100vw - 420px)))!important;padding:3px 12px 3px 3px!important;border-radius:999px!important;align-items:center!important;gap:7px!important;cursor:pointer;pointer-events:auto!important}
body.tip-pc.ui-modal #shookitip:not(.st-open) .st-text,body.tip-pc.ui-modal #shookitip:not(.st-open) .st-btns{display:none!important}
body.tip-pc.ui-modal #shookitip:not(.st-open) .st-av{display:block}
body.tip-pc.ui-modal #shookitip:not(.st-open) .st-av img{width:28px!important;height:28px!important}
body.tip-pc.ui-modal #shookitip:not(.st-open) .st-title{font-size:12.5px!important;margin:0!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
body.tip-pc.ui-modal #shookitip:not(.st-open) .st-from{font-size:9.5px!important}
body.tip-pc.ui-modal #shookitip:not(.st-open) .st-from span:after{content:' · click to read'}
@media (pointer:coarse){body.tip-pc.ui-modal #shookitip:not(.st-open) .st-from span:after{content:' · tap to read'}}
body.tip-pc.ui-modal #shookitip.st-open .st-text{-webkit-line-clamp:unset!important;display:block!important;max-height:40vh;overflow:auto}
body.ui-docked #shop .gsBox{max-height:calc(100dvh - var(--dockH,0px) - 4vh - 8px)}
body.ui-docked #ovz .ov-w{max-height:calc(100dvh - var(--dockH,0px) - 16px)}
/* ---------- touch screens in a raid (upright phones, tablets): the tip folds into a one-line bubble under the minimap, off the WISSEL / RELOAD /
   ACTIE buttons (QA 2026-12: tapping RELOAD hit "no more tips"); tap the bubble to read it, Tamam closes it ---------- */
body.tip-up #shookitip{top:var(--tipT,172px)!important;bottom:auto!important;left:auto!important;right:var(--tipR,8px)!important;transform:none!important}
body.tip-up #shookitip:not(.st-open){max-width:var(--tipW,calc(100vw - 140px))!important;width:auto!important;padding:4px 12px 4px 4px!important;border-radius:999px!important;align-items:center!important;cursor:pointer;gap:7px!important}
body.tip-up #shookitip:not(.st-open) .st-text,body.tip-up #shookitip:not(.st-open) .st-btns{display:none!important}
body.tip-up #shookitip:not(.st-open){pointer-events:auto!important} /* the bubble itself takes the tap that opens it (index.html lets touches through the tip, so "tap to read" never fired) */
body.tip-up #shookitip:not(.st-open) .st-av img{width:28px!important;height:28px!important}
body.tip-up #shookitip:not(.st-open) .st-title{font-size:12.5px!important;margin:0!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
body.tip-up #shookitip:not(.st-open) .st-from{font-size:9.5px!important}
body.tip-up #shookitip:not(.st-open) .st-from span:after{content:' · tap to read'}
body.tip-up #shookitip.st-open{width:min(460px,calc(100vw - 16px))!important;right:8px!important;box-sizing:border-box!important}
body.tip-up #shookitip.st-open .st-text{-webkit-line-clamp:unset!important;display:block!important;max-height:40vh;overflow:auto}
/* phone on its side: a compact card between the stick and the ACTIE button, above the pills */
@media (max-height:500px) and (orientation:landscape){
  body.touch #shookitip{left:50%!important;transform:translateX(-50%);width:min(460px,calc(100vw - 330px))!important;max-height:calc(100vh - 110px);overflow:hidden}
  body.touch #shookitip .st-text{display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}
  body.ui-modal #shookitip{width:min(560px,calc(100vw - 24px))!important;padding:6px 10px!important}
  body.ui-modal #shookitip .st-text{-webkit-line-clamp:2}
  body.ui-modal #shookitip .st-btns{margin-top:3px}
  #guide.g-dock canvas{display:none}#guide.g-dock .g-text{-webkit-line-clamp:2}
}

/* ---------- Overzicht ---------- */
@media (max-width:600px){
  #ovz .ov-w{height:calc(100dvh - 16px - env(safe-area-inset-top) - env(safe-area-inset-bottom));width:calc(100vw - 12px)}
  #ovz .ov-t{gap:4px 3px;padding:6px 6px 0}
  #ovz .ov-t button{flex:1 1 auto;padding:6px 6px;font-size:12.5px}
  #ovz table.list{font-size:13px}
}
/* a tablet held upright: use the height */
@media (min-width:601px) and (max-width:1100px) and (orientation:portrait){#ovz .ov-w{height:min(900px,calc(100vh - 80px));font-size:15px}#ovz .ov-t button{font-size:14px;padding:8px 14px}}
@media (max-height:500px) and (orientation:landscape){#ovz .ov-w{height:calc(100dvh - 12px)}#ovz .ov-h{padding:4px 8px 4px 12px}#ovz .ov-t{padding:4px 8px 0}#ovz .ov-t button{padding:4px 10px;min-height:32px}}

/* ---------- Buurtkaart ---------- */
@media (max-width:600px){.bz-win{width:calc(100vw - 12px)!important;max-height:calc(100dvh - 16px)!important}.bz-top b{flex:1 1 100%}}

/* (the gun shop's phone layout lives in gunshop.js) */

/* ---------- pause menu on a phone on its side: two columns so every button shows ---------- */
@media (max-height:500px) and (orientation:landscape){
  #smePause .pbox{width:min(760px,94vw);display:grid;grid-template-columns:1fr 1fr;gap:6px 10px;padding:10px 14px;max-height:calc(100dvh - 16px)}
  #smePause .ph{grid-column:1/-1;font-size:24px}
  #smePause .pbox > :not(button):not(.ph){grid-column:1/-1}
  #smePause button{min-height:40px;padding:8px;font-size:14px}
}

/* ---------- an upright phone: big toasts above the player and the ACTIE prompt, not on them ---------- */
@media (orientation:portrait) and (max-width:600px){#toast{top:34%;z-index:35}}

/* ---------- the van: no pedals over a conversation ---------- */
body.in-dialogue #fts .pd{display:none!important}

/* ---------- Nachtklus strip on a phone ---------- */
@media (max-width:600px){body.touch #nvHeist{font-size:9px!important;width:calc(100vw - 24px);line-height:1.5}body.touch #nvHeist>div:first-of-type{width:min(220px,70vw)!important}}
@media (orientation:portrait){body.touch.in-mission #prompt{bottom:calc(292px + env(safe-area-inset-bottom))}}
@media (max-width:600px){html body.touch.in-mission #objective{max-width:54vw!important;box-sizing:border-box}body.touch #nvHeist{line-height:1.35!important}body.touch.in-mission #nvScore{max-width:38vw;box-sizing:border-box;font-size:11px}body.touch.in-mission #nvScore .c,body.touch.in-mission #nvScore .r{font-size:9px;white-space:normal}body.touch.in-mission #nvHud{max-width:54vw}}

@media (max-height:500px) and (orientation:landscape){html body.touch.in-heist #objective{max-width:34vw!important}body.touch #nvMap{transform:scale(.6)!important}body.touch.in-mission #nvScore{max-width:26vw;box-sizing:border-box}}

/* ---------- tables as cards on an upright phone ---------- */
@media (max-width:560px){
  table.rt,table.rt>tbody,table.rt>thead{display:block;width:100%!important}
  table.rt tr.rt-h{display:none}
  table.rt tr{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 12px;padding:7px 2px;border-bottom:1px solid rgba(120,150,180,.25)}
  table.rt td{display:block;border:none!important;padding:0!important;text-align:left!important;width:auto!important;min-width:0}
  table.rt td:first-child{flex:1 1 100%;font-weight:600}
  table.rt td[data-l]:not(:first-child)::before{content:attr(data-l) " ";font-weight:400;font-size:11px;opacity:.65}
  table.rt td.rt-act{margin-left:auto}
  table.rt td:empty{display:none}
}
`;

export function initMobileUI({ state }) {
  const st = document.createElement('style'); st.id = 'mobileui-css'; st.textContent = CSS; document.head.appendChild(st);
  const B = document.body;
  const shown = (id) => { const e = document.getElementById(id); if (!e) return false; const s = getComputedStyle(e); return s.display !== 'none' && s.visibility !== 'hidden'; };
  const MODALS = ['ovz', 'bzov', 'shop', 'nieuwcard', 'ochtend', 'kroonCard', 'smePause', 'shmokia', 'inricht', 't10card'];
  function tick() {
    const pc = shown('pc');
    const modal = pc || MODALS.some(shown);
    B.classList.toggle('ui-modal', modal); B.classList.toggle('pc-open', pc);
    B.classList.toggle('in-dialogue', !!state.inDialogue || shown('dialogue'));
    B.classList.toggle('ui-paused', shown('smePause'));
    dockTick(modal);
    tipUpTick();
    if (modal) labelTables();
  }
  // room for Shooki at the bottom while a window is open: --dockG (his tutorial card) and --dockH (card + tip)
  let dockKey = '';
  function dockTick(modal) {
    const g = document.getElementById('guide'), t = document.getElementById('shookitip');
    const gh = modal && g && g.classList.contains('g-dock') && shown('guide') ? g.offsetHeight + 8 : 0;
    const th = modal && !B.classList.contains('pc-open') && t && shown('shookitip') ? t.offsetHeight + 8 : 0; // over a PC window the tip is a pill on the taskbar and takes no room (G8)
    const k = gh + ',' + th; if (k === dockKey) return; dockKey = k;
    const R = document.documentElement.style;
    R.setProperty('--dockG', gh + 'px'); R.setProperty('--dockH', (gh || th ? gh + th + 8 : 0) + 'px');
    B.classList.toggle('ui-docked', !!(gh || th));
  }
  // an upright phone in a raid: the tip is a bubble at the top until tapped (see CSS above)
  let tipTitle = '';
  function tipUpTick() {
    const up = B.classList.contains('touch') && B.classList.contains('in-mission') && !B.classList.contains('hux-compact'); // phones held upright and tablets; a phone on its side has its own bubble (hudlayout.js)
    B.classList.toggle('tip-up', up); const pcPill = !up && B.classList.contains('pc-open'); B.classList.toggle('tip-pc', pcPill);
    const el = document.getElementById('shookitip'); if (!el) return;
    if (!el.dataset.tipUp) { el.dataset.tipUp = '1'; el.addEventListener('click', (e) => { if (!(B.classList.contains('tip-up') || B.classList.contains('tip-pc')) || el.classList.contains('st-open') || e.target.closest('button,a')) return; e.stopPropagation(); el.classList.add('st-open'); }, true); }
    const k = (el.querySelector('.st-title') || {}).textContent || ''; if (k !== tipTitle) { tipTitle = k; if (up || pcPill) el.classList.remove('st-open'); }
    if (up && shown('shookitip') && !el.classList.contains('st-open')) placeTipUp(el);
    if (up && shown('shookitip') && el.classList.contains('st-open')) placeTipOpen(el);
  }
  // the opened tip: its bottom stays above the touch buttons, so WISSEL / RELOAD / ACTIE stay usable and "no more tips" can't
  // land on one of them (vault bug report portrait-shooki-tip-covers-touch-buttons)
  function placeTipOpen(el) {
    const btns = [...document.querySelectorAll('[id^=tb]')].filter((e) => e.getClientRects().length && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden').map((e) => e.getBoundingClientRect()).filter((r) => r.width && r.height && r.top > innerHeight * 0.3);
    const floor = btns.length ? Math.min(...btns.map((r) => r.top)) - 10 : innerHeight - 10;
    const top = parseFloat(getComputedStyle(el).top) || 0, room = floor - top;
    if (el.offsetHeight > room) { const nt = Math.max(8, floor - el.offsetHeight); el.style.setProperty('--tipT', nt + 'px'); document.documentElement.style.setProperty('--tipT', nt + 'px'); }
    const tx = el.querySelector('.st-text'); if (tx) tx.style.maxHeight = Math.max(60, floor - Math.max(8, parseFloat(getComputedStyle(el).top) || 0) - (el.offsetHeight - tx.offsetHeight) - 4) + 'px';
  }
  // the first free spot next to the minimap / score card that doesn't touch the raid HUD or a touch button
  function placeTipUp(el) {
    const W = innerWidth, h = el.offsetHeight || 44, MIN = 200; // 140 squeezed it beside the Nachtklus strip, "TAP TO / READ" on two lines (playtest 2026-12-12 R4): it goes under the score card instead
    const rects = (sel) => [...document.querySelectorAll(sel)].filter((e) => e.getClientRects().length && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden').map((e) => e.getBoundingClientRect()).filter((r) => r.width && r.height);
    const map = rects('#nvMap')[0], score = rects('#nvScore')[0];
    const obs = rects('#objective,#nvHud,#nvScore,#nvThreat,#nvPark,#nvMap,#nvHeist,#nvBoss,#money,#touchUI .tp,[id^=tb]'); // + the Nachtklus strip and the boss bar: the pill sat on the alarm line (playtest 2026-12-12 R4)
    const spots = [];
    if (map) spots.push([map.bottom + 8, W - 8], [map.top, map.left - 8]);
    if (score) spots.push([score.top, score.left - 8], [score.bottom + 8, W - 8]);
    spots.push([172, W - 8]);
    for (const [t, edge] of spots) {
      const band = obs.filter((r) => r.top < t + h && r.bottom > t);
      if (band.some((r) => r.left < edge && r.right > edge - MIN)) continue; // something sits where the bubble would be
      const left = Math.max(8, ...band.filter((r) => r.right <= edge - MIN).map((r) => r.right + 8));
      if (edge - left < MIN) continue;
      const R = document.documentElement.style;
      R.setProperty('--tipT', Math.round(t) + 'px'); R.setProperty('--tipR', Math.round(W - edge) + 'px'); R.setProperty('--tipW', Math.round(Math.min(360, edge - left)) + 'px');
      return;
    }
  }
  setInterval(tick, 250);

  // label the cells of wide tables so CSS can turn each row into a card on a narrow screen
  function labelTables() {
    for (const t of document.querySelectorAll('#winbody table:not([data-rt]), #ovz table:not([data-rt]), #bzov table:not([data-rt])')) {
      t.dataset.rt = '0';
      const rows = [...t.rows]; if (rows.length < 2) continue;
      const head = rows.find((r) => r.cells.length && [...r.cells].every((c) => c.tagName === 'TH'));
      const cols = Math.max(...rows.map((r) => r.cells.length));
      const wide = t.scrollWidth > (t.parentElement ? t.parentElement.clientWidth + 4 : 9999);
      if (!head || (cols < 4 && !wide)) continue;
      const labels = []; for (const c of head.cells) { const n = c.colSpan || 1; for (let i = 0; i < n; i++) labels.push(c.textContent.replace(/\s+/g, ' ').trim()); }
      head.classList.add('rt-h');
      for (const r of rows) {
        if (r === head) continue;
        let i = 0;
        for (const c of r.cells) {
          if (labels[i] && c.colSpan === 1) c.dataset.l = labels[i];
          if (c.querySelector('button,select,input') && i > 0) c.classList.add('rt-act');
          i += c.colSpan || 1;
        }
      }
      t.classList.add('rt'); t.dataset.rt = '1';
    }
  }
  return { tick, labelTables };
}
