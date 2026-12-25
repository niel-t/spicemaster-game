// PC navigation (2026-12-25, Tristan: "make the My Wilders page easier to navigate, do that in general with the pc").
// Two helpers for the Kaasdows windows (#winbody, the scrolling body of a program):
//   tabs(id, panes)  a row of sub-tabs that shows one pane at a time (My Wilders: Saldo, Deze week, Afschrift, Rang,
//                    Naam maken, Panden). The pick is kept per program for the session, and a pane can say it needs
//                    attention (a red dot: you will be short on Maandag).
//   decorate(body)   for every other long program: a sticky "Ga naar" bar with a chip per section (a .well, a table or a
//                    <details> with a title) that scrolls to it, and a "▲ Boven" chip once you scrolled down.
//                    A section can name itself with data-nav="Label"; otherwise its first bold text, summary or table
//                    heading is used. Short pages (fit on 1.3 screens, or under 3 titled sections) get no bar.
const css = document.createElement('style');
css.textContent = `
.pcsub{position:sticky;top:-10px;z-index:3;display:flex;flex-wrap:wrap;gap:6px;margin:-2px -2px 10px;padding:8px 2px;background:linear-gradient(180deg,#fbfdff 80%,rgba(251,253,255,0))}
.pcsub button,.pcjump button{font:600 13px "Segoe UI",Tahoma,Arial,sans-serif;color:#07304f;border:1px solid #8db7d8;border-radius:999px;padding:6px 14px;min-height:34px;cursor:pointer;
  background:linear-gradient(180deg,#fff 0%,#eef8fd 48%,#d6ecf9 52%,#e9f6fd 100%);box-shadow:inset 0 1px 0 #fff}
.pcsub button.on{color:#3a2000;border-color:#b07a10;background:linear-gradient(180deg,#fff1c8,#ffd27a 22%,#f2b84b 49%,#df8d1c 51%,#eda43a 80%,#ffc865)}
.pcsub button i{display:inline-block;width:8px;height:8px;border-radius:50%;background:#d0301a;margin-left:6px;vertical-align:1px;box-shadow:0 0 0 1px #fff}
.pcjump{position:sticky;top:-10px;z-index:3;display:flex;gap:6px;align-items:center;overflow-x:auto;scrollbar-width:none;margin:-2px -2px 8px;padding:6px 2px;background:linear-gradient(180deg,#fbfdff 80%,rgba(251,253,255,0))}
.pcjump::-webkit-scrollbar{display:none}
.pcjump small{font:700 11px "Segoe UI",Tahoma,Arial;letter-spacing:.04em;color:#4a6a88;text-transform:uppercase;flex:none}
.pcjump button{flex:none;font-weight:500;padding:4px 12px;min-height:30px;white-space:nowrap}
.pcjump button.top{display:none;border-color:#b07a10}.pcjump.down button.top{display:inline-block}.pcjump.few{position:sticky;justify-content:flex-end;height:0;padding:0;margin:0;overflow:visible}.pcjump.few button.top{margin-top:4px;box-shadow:0 2px 8px rgba(0,40,80,.3)}
body.touch .pcsub button{min-height:44px;padding:8px 16px;font-size:14px}body.touch .pcjump button{min-height:40px}
#winbody [data-navsec]{scroll-margin-top:54px}`;
document.head.appendChild(css);

const picked = {}; // program id -> pane id (this session)

// panes: [{ id, label, html, alert }] (empty html = left out). Returns the strip and the active pane's html.
export function tabs(id, panes) {
  const list = panes.filter((p) => p && p.html);
  if (!list.length) return '';
  const on = list.find((p) => p.id === picked[id]) || list[0];
  return `<div class="pcsub" data-subfor="${id}">${list.map((p) => `<button data-sub="${p.id}" class="${p.id === on.id ? 'on' : ''}">${p.label}${p.alert && p.id !== on.id ? '<i></i>' : ''}</button>`).join('')}</div>${on.html}`;
}
export const pick = (id, pane) => { picked[id] = pane; };
export const current = (id) => picked[id];
// wire the strip: a click picks the pane and re-renders the program at the top
export function bindTabs(body, rerender) {
  const s = body.querySelector('.pcsub'); if (!s) return;
  s.querySelectorAll('[data-sub]').forEach((b) => b.onclick = (e) => { e.stopPropagation(); picked[s.dataset.subfor] = b.dataset.sub; rerender(); body.scrollTop = 0; });
}

function titleOf(el) {
  if (el.dataset.nav) return el.dataset.nav;
  const cand = el.matches('details') ? el.querySelector('summary') : el.matches('table') ? el.querySelector('th') : el.querySelector('b, h3, h4, th, summary');
  let t = String((cand && cand.textContent) || '').replace(/\s+/g, ' ').trim().split(/\s[·:]\s|:\s|\s\(/)[0].replace(/[·:]$/, '').trim();
  if (!/[a-zA-Zà-ü]{3}/.test(t) || /^W\s?[\d.]/.test(t)) return ''; // an amount or a number is no title
  return t.length > 26 ? t.slice(0, 24).trim() + '…' : t;
}
// the "Ga naar" bar for a long program
export function decorate(body) {
  if (!body) return;
  const old = body.querySelector(':scope > .pcjump'); if (old) old.remove();
  if (body.querySelector('.pcsub')) return; // a program with its own tabs
  const secs = [], seen = new Set();
  for (const el of body.children) {
    if (el.classList.contains('pch') || !el.matches('.well, table, details, div')) continue;
    const t = titleOf(el); if (!t || seen.has(t)) continue;
    seen.add(t); secs.push([t, el]);
  }
  const long = body.scrollHeight > body.clientHeight * 1.3;
  if (!long) return;
  if (secs.length < 3) secs.length = 0; else secs.length = Math.min(secs.length, 9); // a long page with few sections (De Loods' upgrade table): only the ▲ Boven chip, once scrolled
  const bar = document.createElement('div'); bar.className = 'pcjump' + (secs.length ? '' : ' few');
  bar.innerHTML = `${secs.length ? '<small>Ga naar</small>' : ''}${secs.map(([t], i) => `<button data-j="${i}">${t}</button>`).join('')}<button class="top">▲ Boven</button>`;
  secs.forEach(([, el]) => { el.dataset.navsec = '1'; });
  bar.querySelectorAll('[data-j]').forEach((b) => b.onclick = (e) => { e.stopPropagation(); secs[+b.dataset.j][1].scrollIntoView({ block: 'start', behavior: 'smooth' }); });
  bar.querySelector('.top').onclick = (e) => { e.stopPropagation(); body.scrollTo({ top: 0, behavior: 'smooth' }); };
  const help = body.querySelector(':scope > .pch');
  body.insertBefore(bar, help ? help.nextSibling : body.firstChild);
  if (!body.__pcnavScroll) { body.__pcnavScroll = true; body.addEventListener('scroll', () => { const j = body.querySelector(':scope > .pcjump'); if (j) j.classList.toggle('down', body.scrollTop > 240); }, { passive: true }); }
}
