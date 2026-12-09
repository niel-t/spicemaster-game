// The raid step tracker: replaces the one long objective paragraph with a short live list of what to do, in order.
// mission.js works out the steps every few frames (stepList) and hands them here; this only draws them into #objective
// and notices when the current step changes (a flash on the new line, a chime, and onStep for a phase card).
//   step: { k: key, t: text, n: '6/11' counter, sub: small line under it, st: 'done' | 'now' | 'next' | 'opt', hot: urgent }
// Phones (upright) show the head, the current step and what comes next; the rest folds into a "+2" note.
export function createRaidSteps({ $, beep, onStep }) {
  const css = document.createElement('style');
  css.textContent = `
#objective .rs{min-width:230px}
#objective .rs-h{font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#ffd36b;opacity:.9;margin-bottom:5px;display:flex;gap:8px;align-items:baseline}
#objective .rs-h i{font-style:normal;color:#f3e6c8;opacity:.6;letter-spacing:.04em;text-transform:none}
#objective .rs ol{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:3px}
#objective .rs li{display:grid;grid-template-columns:18px 1fr auto;column-gap:6px;align-items:baseline;font-size:14px;line-height:1.25;color:#f3e6c8;opacity:.55;border-radius:7px;padding:2px 6px 2px 2px}
#objective .rs li .m{font-size:11px;text-align:center;color:#c8a47a}
#objective .rs li .c{font-variant-numeric:tabular-nums;font-weight:700;color:#ffd36b;padding-left:8px}
#objective .rs li small{grid-column:2/4;font-size:11.5px;opacity:.85;color:#e8d2a8}
#objective .rs li.done{opacity:.45}#objective .rs li.done .t{text-decoration:line-through;text-decoration-color:rgba(255,211,107,.5)}#objective .rs li.done .m{color:#7fd67f}
#objective .rs li.now{opacity:1;background:linear-gradient(90deg,rgba(232,163,61,.28),rgba(232,163,61,.06));box-shadow:inset 3px 0 0 #e8a33d;font-weight:700}
#objective .rs li.now .m{color:#ffd36b}
#objective .rs li.opt{opacity:.75}#objective .rs li.opt .t:after{content:' · bonus';font-weight:400;font-size:11px;color:#c8a47a}
#objective .rs li.hot .c,#objective .rs li.hot small{color:#ff8a6a}
#objective .rs li.flash{animation:rsFlash 1.1s ease-out}
#objective .rs .more{font-size:11px;opacity:.6;margin-top:3px}
@keyframes rsFlash{0%{background:rgba(255,211,107,.85);transform:translateX(6px)}100%{transform:none}}
html.aero #objective .rs li.now{background:linear-gradient(90deg,rgba(255,255,255,.32),rgba(255,255,255,.06));box-shadow:inset 3px 0 0 #ffb43a,0 0 12px rgba(255,190,90,.25)}
#objective .rs .then{display:none;font-size:11px;opacity:.7;margin-top:3px}
@media (max-width:600px) and (orientation:portrait){#objective .rs{min-width:0}#objective .rs li{font-size:13px;grid-template-columns:14px 1fr auto}#objective .rs li:not(.now){display:none}#objective .rs .then{display:block}#objective .rs-h i{display:none}}
@media (max-height:500px){#objective .rs li{font-size:12.5px}#objective .rs li:not(.now){display:none}#objective .rs .then{display:block}#objective .rs-h{margin-bottom:2px}#objective .rs-h i{display:none}}`;
  document.head.appendChild(css);
  let key = '', nowK = null;
  const esc = (s) => String(s == null ? '' : s);
  function render(head, steps, note) {
    const el = $('objective'); if (!el) return;
    const ni = steps.findIndex((s) => s.st === 'now');
    // fold on small screens: keep the current step, the one after it, and any bonus step that is live
    const keep = (i, s) => i === ni || i === ni + 1 || (ni < 0 && i < 2) || (s.st === 'opt' && i > ni);
    const h = `<div class="rs"><div class="rs-h">${esc(head)}${note ? `<i>${esc(note)}</i>` : ''}</div><ol>${steps.map((s, i) => `<li data-k="${s.k}" class="${s.st}${s.hot ? ' hot' : ''}${keep(i, s) ? '' : ' fold'}"><span class="m">${s.st === 'done' ? '✓' : s.st === 'now' ? '▶' : s.st === 'opt' ? '◇' : '○'}</span><span class="t">${esc(s.t)}</span><span class="c">${esc(s.n)}</span>${s.sub ? `<small>${esc(s.sub)}</small>` : ''}</li>`).join('')}</ol>${then(steps, ni)}</div>`;
    if (h === key && el.firstElementChild && el.firstElementChild.classList.contains('rs')) return; key = h; el.innerHTML = h; // (redraw if anything else wrote the card in the meantime)
    const now = ni >= 0 ? steps[ni] : null, k = now ? now.k : null;
    if (k !== nowK) {
      const first = nowK === null; nowK = k;
      if (now && !first) { const li = el.querySelector(`li[data-k="${k}"]`); if (li) li.classList.add('flash'); if (beep) { beep(880, 0.06, 'triangle', 0.03); setTimeout(() => beep(1320, 0.09, 'triangle', 0.03), 80); } if (onStep) onStep(now); }
    }
  }
  function then(steps, ni) { // small screens show only the current step: this says what comes after it
    const rest = steps.filter((s, i) => i > ni && s.st !== 'done'); if (!rest.length) return '';
    return `<div class="then">Then: ${esc(rest[0].t)}${rest.length > 1 ? ` · +${rest.length - 1}` : ''}</div>`;
  }
  function reset() { key = ''; nowK = null; }
  return { render, reset };
}
