// One HUD layout for the street (UI/UX pass 2026-11-29: "it is overwhelming with all the overlays").
// Four corners and one message lane, the same idea as the raid HUD:
//   top left    the status card: where you are + time and weather on one row, the objective (two lines, click for all), the day plan (one line)
//   top right   your Wilders, the income line, and Vandaag folded to a pill (it opens for a few seconds when a goal ticks or a new day starts)
//   top centre  the message lane: street toasts are a slim notice here, one at a time, instead of a headline over the middle of the screen
//   bottom left Shooki (tips, cards)          bottom right  the weapon pill
// The controls bar only shows in the first market days; dialogue and the PC dim the corners.
// This file only adds CSS and a few classes on <html>/<body>; the modules keep drawing their own boxes.
export function createHudLayout({ state, day, busy }) {
  document.documentElement.classList.add('hux');
  const css = document.createElement('style');
  css.textContent = `
html.hux #objective{font-size:15px!important;line-height:1.3;max-width:380px;cursor:pointer}
html.hux #objective .ob-main{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
html.hux #objective.ob-open .ob-main{display:block}
html.hux #objective #dayplan{font-size:12px!important;font-weight:400;margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;opacity:.9}
html.hux #objective.ob-open #dayplan{white-space:normal}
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
html.hux #toast{top:156px!important;left:50%!important;transform:translateX(-50%)!important;width:auto!important;max-width:min(560px,86vw);font-size:20px!important;line-height:1.15;padding:8px 18px 9px;box-sizing:border-box;z-index:20!important;isolation:isolate}
html.hux #toast::before{content:'';position:absolute;inset:0;z-index:-1;border-radius:14px;background:linear-gradient(180deg,rgba(110,72,42,.72),rgba(46,28,14,.86));border:1px solid rgba(255,226,170,.3);box-shadow:0 4px 18px rgba(0,0,0,.35)}
html.hux #toast{background:none!important;-webkit-text-fill-color:#ffd36b!important;color:#ffd36b!important;filter:none!important;text-shadow:0 1px 2px rgba(0,0,0,.85)!important}
html.hux #toast small{display:block;font:500 13.5px/1.35 Rubik,Arial,sans-serif!important;color:#f3e6c8!important;margin-top:3px;letter-spacing:0;text-transform:none}
html.hux body.inraid #toast{top:52px!important}
@media (max-width:600px) and (orientation:portrait){html.hux #toast{top:auto!important;bottom:calc(250px + env(safe-area-inset-bottom))!important;font-size:16px!important;max-width:92vw}html.hux #toast small{font-size:12.5px!important}html.hux #objective{font-size:13px!important;max-width:58vw!important}html.hux #income{display:none!important}}
@media (max-height:500px){html.hux #toast{top:10px!important;font-size:15px!important;max-width:50vw}html.hux #toast small{font-size:11.5px!important}html.hux #objective .ob-main{-webkit-line-clamp:2}}
html.hux body.hux-nohelp #help{display:none!important}
html.hux body.hux-dim #vandaag,html.hux body.hux-dim #dstrip,html.hux body.hux-dim #income,html.hux body.hux-dim #weapon,html.hux body.hux-dim #objective,html.hux body.hux-dim #area{opacity:.3!important;transition:opacity .25s}
html.hux #vandaag,html.hux #dstrip,html.hux #objective{transition:opacity .25s}`;
  document.head.appendChild(css);
  const obj = document.getElementById('objective');
  if (obj) obj.addEventListener('click', (e) => { if (!obj.querySelector('.ob-main')) return; e.stopPropagation(); obj.classList.toggle('ob-open'); });
  // wraps the objective's text so it can be clamped to two lines (the day plan stays its own line)
  function objective(html) {
    const i = html.indexOf('<div id="dayplan">'), main = i >= 0 ? html.slice(0, i) : html, rest = i >= 0 ? html.slice(i) : '';
    if (!main.trim()) return rest;
    return `<div class="ob-main">${main}</div><div class="ob-more">${document.body.classList.contains('touch') ? 'tik' : 'klik'} voor alles</div>${rest}`;
  }
  let t = 0, lastObj = '';
  function update(dt) {
    t += dt; if (t < 0.25) return; t = 0;
    const b = document.body, a = document.getElementById('area');
    if (a) { const r = a.getBoundingClientRect(); if (r.width) { document.documentElement.style.setProperty('--hux-areaR', Math.round(r.right + 10) + 'px'); document.documentElement.style.setProperty('--hux-areaT', Math.round(r.top) + 'px'); } }
    b.classList.toggle('hux-nohelp', (day() || 1) > 2 && state.step === 'free');
    b.classList.toggle('hux-dim', !!busy());
    if (obj) { const m = obj.querySelector('.ob-main'); const k = m ? m.innerHTML : ''; if (k !== lastObj) { lastObj = k; obj.classList.remove('ob-open'); } obj.classList.toggle('ob-long', !!(m && m.scrollHeight > m.clientHeight + 2)); }
  }
  return { update, objective };
}
