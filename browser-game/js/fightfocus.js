// Fight focus (Tristan 2026-12-07: "the HUD swamps you in a raid"). While a fight is on (a raid's threat pips at
// GEVECHT or BAAS, the protester brawl, the first seconds after Eddy swings on the street) body.fightfocus trims the
// screen to what the fight needs: hearts, weapon slots, the current step only, the boss bar. Everything else waits:
//   - toasts from the rest of the game are held and come back one by one, a moment after the fight ends
//     (the raid's own messages and anything marked urgent still show);
//   - Shooki's tips wait (tips.js hold), phone calls already wait while a raid is on (js/phone.js busy);
//   - the in-world score popups shrink to a small tag next to the hit; callouts (COUNTER!, DUBBEL!, FLOOR CLEAR) stay big;
//   - the joint's opening banner sits higher and smaller and shows the controls only for the first two raids.
//   - on touch in a raid the top-left goes to two thin lines: the current step, then hearts + the gun in hand + the count (playtest U2:
//     the full card and the three weapon chips took ~530x210 px of a tablet). A tap on either brings the full card back for 5 s.
//   - calm on touch in a raid (body.ff-calm) the same two lines, with the current step's hint kept: the full column took ~520x285 px
//     all through a stealth heist (playtest 2026-12-12 R5). It opens for 4 s when a new step starts and for 5 s on a tap (a second tap folds it). Not on pause: the menu dims and covers it.
export function createFightFocus({ state }) {
  const css = document.createElement('style');
  css.textContent = `
body.fightfocus:not(.ff-peek) #objective .rs li:not(.now),body.fightfocus:not(.ff-peek) #objective .rs .more{display:none!important}
body.fightfocus:not(.ff-peek) #objective .rs .then{display:block!important}
body.fightfocus:not(.ff-peek) #objective .rs-h i{display:none}
body.touch.inraid.fightfocus:not(.ff-peek) #objective :is(.rs-h,.rs .then,.rs li:not([data-k=tasks]) small){display:none!important} /* the targets' hint stays: it says where to go (playtest 2026-12-12 R1) */
body.touch.inraid:is(.fightfocus,.ff-calm):not(.ff-peek) #nvHud{padding-top:6px!important;padding-bottom:6px!important;white-space:nowrap}
body.touch.inraid:is(.fightfocus,.ff-calm):not(.ff-peek) #nvHud>div{display:inline-block;vertical-align:middle;margin:0 12px 0 0}
body.touch.inraid:is(.fightfocus,.ff-calm):not(.ff-peek) #nvHud>div:last-child{margin-right:0}
body.touch.inraid:is(.fightfocus,.ff-calm):not(.ff-peek) #nvHud .hp{font-size:17px;letter-spacing:2px}
body.touch.inraid:is(.fightfocus,.ff-calm):not(.ff-peek) #nvHud .hp+.w>span:not(.on){display:none!important}
body.touch.inraid:is(.fightfocus,.ff-calm):not(.ff-peek) #nvHud .hp+.w>span{margin:0!important}
body.touch.inraid:is(.fightfocus,.ff-calm) #objective{pointer-events:auto}
body.touch.inraid.ff-calm:not(.ff-peek) #objective :is(.rs-h,.rs li:not(.now),.rs .more,.rs .then){display:none!important} /* calm: the current step and its hint only (playtest 2026-12-12 R5) */
body.fightfocus #objective{opacity:.82;transition:opacity .3s}
body.fightfocus #vandaag,body.fightfocus #dstrip,body.fightfocus #area,body.fightfocus #income,body.fightfocus #help,body.fightfocus #minimap,body.fightfocus #mmap,body.fightfocus #shookitip:not(.st-fight),body.fightfocus #smsPop,body.fightfocus .fly{display:none!important}
body.fightfocus #nvScore .l,body.fightfocus #nvScore .r{display:none}
body.fightfocus .nvPop:not(.big){font-size:11px!important;opacity:.8}
html body.inraid #nvBanner{top:13%!important;padding:6px 0 8px!important}
html body.inraid #nvBanner .b1{font-size:clamp(16px,2.8vw,26px)!important}
html body.inraid.hux-compact #nvBanner{top:22%!important}html body.inraid.hux-compact #nvBanner .b1{font-size:17px!important}
html body.inraid #nvBanner .b2{font-size:14px!important;margin:4px auto 0!important;max-width:min(640px,80vw);padding:0!important;line-height:1.35}`;
  document.head.appendChild(css);
  let on = false, offT = 0, streetT = 0;
  let peekT = 0, calm = false, stepK = '';
  const peek = (ms) => { peekT = performance.now() + ms; document.body.classList.add('ff-peek'); };
  addEventListener('pointerdown', (e) => { if ((on || calm) && e.pointerType === 'touch' && e.target.closest && e.target.closest('#objective, #nvHud')) { if (calm && peekT) peekT = 1; else peek(5000); } }, true);
  const held = [];
  let releaseT = 0;
  let wait = false; // a results screen or a death screen: toasts keep waiting, the HUD is left alone
  function update(dt, { threat = 0, brawl = false, mission = false, screen = false } = {}) {
    wait = screen;
    if (streetT > 0) streetT -= dt;
    const c = mission && !screen && !on && document.body.classList.contains('touch'); if (c !== calm) { calm = c; document.body.classList.toggle('ff-calm', c); } // PC keeps its full card
    if (calm) { const li = document.querySelector('#objective .rs li.now'), k = li ? li.dataset.k : ''; if (k && k !== stepK) peek(4000); stepK = k; } else if (!mission) stepK = '';
    if (peekT && performance.now() > peekT) { peekT = 0; document.body.classList.remove('ff-peek'); } // wall time: dt is capped on a slow frame
    const want = (mission && threat >= 2) || brawl || streetT > 0;
    if (want) { offT = 1.5; } else if (offT > 0) offT -= dt; // a short tail so the screen does not flicker between waves
    const now = want || offT > 0;
    if (now !== on) { on = now; document.body.classList.toggle('fightfocus', on); if (!on) releaseT = 1.2; }
    if (!on && !wait && held.length && (releaseT -= dt) <= 0) { const [big, small, t, show] = held.shift(); releaseT = Math.max(2.2, t + 0.6); show(big, small, t); }
  }
  // toast gate: returns true when the toast was held for later
  function hold(big, small, t, show, opts = {}) {
    if ((!on && !wait) || opts.urgent || opts.raid) return false;
    const k = String(big).replace(/<[^>]*>/g, '').slice(0, 24);
    for (let i = held.length - 1; i >= 0; i--) if (String(held[i][0]).replace(/<[^>]*>/g, '').slice(0, 24) === k) held.splice(i, 1);
    held.push([big, small, t, show]); if (held.length > 5) held.shift();
    return true;
  }
  // the raid's opening banner: controls only for the first raids
  function bannerControls() { state.ctrlRaids = (state.ctrlRaids | 0) + 1; return state.ctrlRaids <= 2; }
  return { update, hold, bannerControls, street: (t = 4) => { streetT = Math.max(streetT, t); }, get on() { return on; }, get held() { return held.length; } };
}
