// De ochtend (playtest 2026-12-25): a new market day used to open with up to a dozen messages in fifteen seconds: the day's
// result, the neighbours, a strike, the post, a prize, Shooki's goals, a new program, Pa on the phone, a tip about all of it.
// Two things here:
//   - the morning card: everything that is said as the day turns goes on one card (begin() .. show()). toast() in main.js offers
//     each line to take() first. The card opens once Eddy stands free on the street, after a chapter card or a scene. One tap.
//   - the calm: whoever wants Eddy's attention on the street by himself (a call, an encounter, a "Nieuw op je pc" card, a tip that
//     nobody asked for, the tax inspector) asks ok(kind) first, and waits until it has been quiet for a while. What the player
//     does himself (a menu he opens, a drive, a raid) never waits.
// The state is not saved: a reload in the morning simply has no card.

export const GAP = { tip: 5, meet: 15, call: 20, card: 45 }; // seconds of quiet each of them wants
const FREE_S = 1.2;    // Eddy stands free this long before the card opens
const MISS_S = 25;     // no card by then (he drove straight off): the lines go out as before
const GUARD_MS = 350;  // a tap or key meant for the scene before it does not close the card

const ICON = [[/KROON|👑/, '👑'], [/^(POST|DEURWAARDER|BOETE)/, '✉️'], [/^PRESTATIE/, '🏅'], [/^(VANDAAG|ALLEBEI|HATTRICK|ALLE )/, '🎯'], [/^(NEW|RECIPE|NIEUW)/, '✨'], [/^BUURTWACHT/, '🛡️'], [/^(DE NETTE HEEREN|JOHAN|DE KAASKAMER)/, '🏛'], [/STRIKE|TEGENZET|KAPING|HIJACK|WATCHING/, '⚠️'], [/^(UITZEND|NAKNIKIM)/, '👷'], [/^POTJES/, '🫙'], [/^DAGDOEL/, '🎯'], [/YOURS|KAMPIOEN|TOP 10/, '🏆'], [/BELASTING|MAANDAG|REKENING|BILLS/, '🧾']];
const plain = (s) => String(s || '').replace(/<[^>]*>/g, '').trim();
const key = (big) => plain(big).replace(/[^a-z]/gi, '').slice(0, 7).toUpperCase();

const CSS = `#ochtend{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:58;box-sizing:border-box;width:min(520px,calc(100vw - 28px));max-height:calc(100vh - 28px);display:none;flex-direction:column;padding:14px 16px;border-radius:18px;color:#07304f;font:400 14px/1.4 "Segoe UI",Tahoma,Rubik,Arial,sans-serif;
  background:linear-gradient(180deg,rgba(255,255,255,.97),rgba(226,244,255,.95) 50%,rgba(204,236,255,.95) 52%,rgba(232,248,255,.97));box-shadow:0 0 0 2px rgba(80,170,230,.6),0 14px 34px rgba(0,40,80,.45);animation:stIn .25s ease-out}
#ochtend .oc-k{font-size:11px;font-weight:700;letter-spacing:.06em;color:#0a6ab0;text-transform:uppercase}#ochtend .oc-t{font:700 20px "Segoe UI",Tahoma,Arial;color:#07406a}
#ochtend .oc-l{margin:8px 0 10px;overflow-y:auto;min-height:0}#ochtend .oc-r{display:flex;gap:9px;padding:6px 2px;border-top:1px solid rgba(94,156,198,.35)}#ochtend .oc-r i{flex:none;width:22px;text-align:center;font-style:normal}#ochtend .oc-r b{color:#07406a}#ochtend .oc-r.bad{color:#8a1c0c}#ochtend .oc-r.bad b{color:#a8240f}
#ochtend .oc-b{display:flex;gap:10px;justify-content:flex-end}#ochtend button{font:600 14px "Segoe UI",Tahoma,Arial;color:#07304f;border:1px solid #5e9cc6;border-radius:10px;padding:6px 14px;background:linear-gradient(180deg,#fff 0%,#eef8fd 48%,#cfe9f8 52%,#e6f5fc 100%);cursor:pointer}
#ochtend button.go{background:linear-gradient(180deg,#fff1c8,#ffd27a 22%,#f2b84b 49%,#df8d1c 51%,#eda43a 80%,#ffc865);border-color:#b07a10;color:#3a2000}body.touch #ochtend button{min-height:44px;padding:6px 20px}
@media (max-height:480px){#ochtend{padding:9px 13px;font-size:13px}#ochtend .oc-t{font-size:16px}#ochtend .oc-r{padding:4px 2px}}`;

// deps: state, head() -> { k, t } (the small line and the title), free() (on the street, nothing open), acting() (the player is in a
//   menu, a talk or a raid: what a toast says there is about that), cardUp() (a chapter or Top 10 card the game itself put up: the morning goes on behind it), attention() (something is asking for him right now), toast(big,
//   small, t) (the normal way out), report() (may the card offer the Dagrapport), openReport(), beep
export function createOchtend(d) {
  const { state } = d;
  let on = false, open = false, sync = false, age = 0, calm = 0, quiet = 0, openAt = 0, night = null, lines = [], el = null;

  function begin() { on = true; open = open && !!el; sync = true; setTimeout(() => { sync = false; }, 300); /* due only once the whole night has been worked out, however slow the device */ age = calm = 0; night = null; lines = []; } // a second night before the first card was read: only the last one counts
  function overnight(n) { if (!on) return false; night = n; return true; }
  function take(big, small, t, opts) {
    if (!(on || open) || (opts && (opts.raid || opts.urgent))) return false;
    if (!open && !sync && d.acting() && !d.cardUp()) return false;
    if (key(big) === key('TOO FAR')) return false; // the answer to a tap on the street, not news from the night
    const k = key(big), i = lines.findIndex((l) => l.k === k), l = { k, big, small, t, top: !!(opts && opts.top), go: opts && opts.go, goLabel: opts && opts.goLabel };
    if (i >= 0) lines[i] = l; else lines.push(l); // the newer line on the same subject wins, as with toasts
    if (open) el.querySelector('.oc-l').innerHTML = list(); // a straggler, with the card already up: it joins the list
    return true;
  }

  function rows() {
    const out = [], n = night || {}, add = (icon, title, text, bad) => { if (plain(title) || plain(text)) out.push({ icon, title, text, bad }); };
    for (const l of lines) if (l.top) add('🏛', l.big, l.small, true); // his last chance to do something about it (js/kaaskamer.js): on top, in red, with a button
    if (n.strikes) add('⚠️', n.who || '', n.strikes, true);
    const late = [];
    for (const l of lines) { if (l.top) continue; const p = plain(l.big), ic = (ICON.find(([re]) => re.test(p.toUpperCase())) || [, '•'])[1]; if (ic === '🏆' || ic === '👑') add(ic, String(l.big).replace(/^👑 /, ''), l.small); else late.push([ic, l.big, l.small]); } // a district that fell, or De Kroon's Maandag, comes first
    if (n.mix) add('🥣', '', n.mix); if (n.pay) add('💰', '', n.pay); if (n.truck) add('🚚', '', n.truck); if (n.news) add('📈', '', n.news); if (n.wacht) add('🛡️', '', n.wacht);
    for (const [ic, b, s] of late) add(ic, b, s);
    return out;
  }
  const list = () => rows().map((r) => `<div class="oc-r${r.bad ? ' bad' : ''}"><i>${r.icon}</i><span>${plain(r.title) ? `<b>${r.title}</b>${r.text ? '<br>' : ''}` : ''}${r.text || ''}</span></div>`).join('');
  function show() {
    on = false; if (!rows().length) { night = null; return; }
    if (!el) {
      const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
      el = document.createElement('div'); el.id = 'ochtend'; document.body.appendChild(el);
      for (const ev of ['pointerdown', 'mousedown', 'touchstart']) el.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
    }
    const h = d.head(), T = lines.find((l) => l.top && l.go);
    el.innerHTML = `<div class="oc-k">${h.k}</div><div class="oc-t">${h.t}</div><div class="oc-l">${list()}</div><div class="oc-b">${T ? `<button class="top">${T.goLabel}</button>` : ''}${d.report() ? '<button class="rep">Dagrapport</button>' : ''}<button class="go">Aan de slag</button></div>`;
    el.querySelector('.go').onclick = () => close(); const tb = el.querySelector('.top'); if (tb) tb.onclick = () => { if (close()) T.go(); }; const rp = el.querySelector('.rep'); if (rp) rp.onclick = () => { if (close()) d.openReport(); };
    el.style.display = 'flex'; open = true; openAt = performance.now(); state.inPC = true; // the clock and the street wait, as with the "Nieuw op je pc" card
    if (d.beep) { d.beep(660, 0.07, 'triangle', 0.04); setTimeout(() => d.beep(880, 0.09, 'triangle', 0.04), 110); }
  }
  function close(force) {
    if (!open || (!force && performance.now() - openAt < GUARD_MS)) return false;
    open = false; el.style.display = 'none'; state.inPC = false; night = null; lines = []; quiet = 0; return true;
  }
  function flush() { on = false; const n = night, L = lines; night = null; lines = []; if (n) d.toast(n.strikes ? n.who : n.title, n.strikes || [n.mix, n.pay, n.truck, n.news].filter(Boolean).join(' '), 5); for (const l of L) d.toast(l.big, l.small, l.t); }

  addEventListener('keydown', (e) => {
    if (!open || !['KeyE', 'Enter', 'Space', 'Escape', 'NumpadEnter'].includes(e.code)) return;
    if (e.code !== 'KeyE' && e.code !== 'Escape' && el.contains(document.activeElement)) return; // a focused button: its own click
    e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) close();
  }, true);

  function update(dt) {
    if (open && !state.inPC) close(true); // something else took the screen over (closePC from a story step): the card goes with it
    if (open || d.attention()) quiet = 0; else quiet += dt;
    if (!on || open) return;
    const f = d.free(); calm = f ? calm + dt : 0; if (!d.acting()) age += dt;
    if (calm > FREE_S) show(); else if (age > MISS_S) flush();
  }
  const ok = (kind) => !on && !open && quiet >= GAP[kind];
  return { begin, overnight, take, update, ok, close, isOpen: () => open, get pending() { return on; }, get quiet() { return quiet; }, rows, GAP };
}
