// WhatsKaas: the chat app on Eddy's Shmokia (2026-11-29, Tristan: "text messages below each other like WhatsApp").
// - stack(): the pop-up for incoming texts. One panel per sender; each new text lands as a bubble under the last one
//   (the last few stay visible), with its in-game time. The calling module still decides when it shows or hides.
// - openChat(): the whole conversation as a chat screen: their bubbles left, Eddy's right, a line per day, times,
//   Kaasplaats links as tappable previews. Esc / T / the back arrow closes it. Movement and calls pause while it is open.
// Used by js/mcwey.js and Razim in js/phone.js.

const CSS = `
.wk-stack{position:fixed;right:18px;bottom:180px;display:none;flex-direction:column;width:290px;max-width:calc(100vw - 36px);border-radius:14px;overflow:hidden;z-index:30;box-shadow:0 6px 22px rgba(0,0,0,.45);font:400 13.5px Rubik,Arial,sans-serif;cursor:pointer;background:#efe6cf}
.wk-hd{display:flex;align-items:center;gap:8px;padding:6px 10px;background:#2f6b3a;color:#fff}
.wk-hd img,.wk-hd .wk-ini{width:30px;height:30px;border-radius:50%;object-fit:cover;flex:none;background:#f2c14e;color:#2f6b3a;font:900 12px Rubik,Arial;display:flex;align-items:center;justify-content:center;overflow:hidden}
.wk-hd b{display:block;font-size:13px}.wk-hd small{display:block;font-size:10.5px;opacity:.8;letter-spacing:.5px}
.wk-hd .wk-n{margin-left:auto;background:#f2c14e;color:#2f6b3a;font-weight:900;border-radius:10px;padding:1px 7px;font-size:11px}
.wk-body{display:flex;flex-direction:column;gap:4px;padding:8px;background:#efe6cf radial-gradient(#d9ccaa 1px,transparent 1.5px) 0 0/14px 14px}
.wk-b{align-self:flex-start;max-width:86%;background:#fff;color:#1d1d1d;border-radius:2px 10px 10px 10px;padding:5px 8px 3px;box-shadow:0 1px 1px rgba(0,0,0,.18);white-space:pre-line;word-wrap:break-word;line-height:1.3}
.wk-b.me{align-self:flex-end;background:#fff1b0;border-radius:10px 2px 10px 10px}
.wk-b i.t{display:block;text-align:right;font-style:normal;font-size:10px;color:#8a8270;margin-top:1px}
.wk-b.me i.t:after{content:" \\2713\\2713";color:#4a9adf}
.wk-b.lnk{border-left:4px solid #f2c14e;cursor:pointer}.wk-b.lnk b{color:#2f4f9e}.wk-b.lnk u{color:#2f6b3a;font-size:11px}
.wk-new{animation:wkpop .25s ease-out}@keyframes wkpop{from{transform:translateY(8px);opacity:0}to{transform:none;opacity:1}}
#whatskaas{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:380px;max-width:calc(100vw - 24px);height:560px;max-height:calc(100vh - 24px);display:none;flex-direction:column;z-index:95;border-radius:16px;overflow:hidden;box-shadow:0 14px 50px rgba(0,0,0,.6);font:400 14px Rubik,Arial,sans-serif;background:#efe6cf}
#whatskaas .wk-hd{padding:10px 12px}#whatskaas .wk-hd img,#whatskaas .wk-hd .wk-ini{width:38px;height:38px}
#whatskaas .wk-back{background:none;border:0;color:#fff;font:700 22px Arial;cursor:pointer;padding:0 6px 0 0}
#whatskaas .wk-body{flex:1;overflow-y:auto;padding:10px 12px}
#whatskaas .wk-day{align-self:center;background:#dfe9d8;color:#4a5a44;font-size:11px;border-radius:8px;padding:2px 10px;margin:6px 0 2px}
#whatskaas .wk-foot{display:flex;gap:8px;align-items:center;padding:8px 10px;background:#e4dac0}
#whatskaas .wk-foot span{flex:1;background:#fff;border-radius:18px;padding:7px 12px;color:#9a927e;font-size:13px}
#whatskaas .wk-logo{font:900 11px Rubik,Arial;letter-spacing:1px;color:#f2c14e}`;

const esc = (t) => String(t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const avatarHtml = (img, ini) => (img ? `<img src="${img}" alt="">` : `<span class="wk-ini">${esc(ini)}</span>`);

export function createWhatsKaas({ state, beep }) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);

  // ---------- the pop-up stack for incoming texts ----------
  function stack(id, name, ini, keep = 4) {
    const el = document.createElement('div'); el.className = 'wk-stack'; el.id = id;
    el.innerHTML = `<div class="wk-hd"><span class="wk-av">${avatarHtml(null, ini)}</span><div><small>WHATSKAAS</small><b>${esc(name)}</b></div><span class="wk-n" style="display:none"></span></div><div class="wk-body"></div>`;
    document.body.appendChild(el);
    const body = el.querySelector('.wk-body');
    return {
      el,
      setImg(img) { el.querySelector('.wk-av').innerHTML = avatarHtml(img, ini); },
      push(text, { at = '', link = null, unread = 0 } = {}) {
        const b = document.createElement('div'); b.className = 'wk-b wk-new' + (link ? ' lnk' : '');
        b.innerHTML = link ? `<b>${esc(link.title)}</b><br>${esc(link.sub || '')}<br><u>tik om te openen</u><i class="t">${esc(at)}</i>` : `${esc(text)}<i class="t">${esc(at)}</i>`;
        body.appendChild(b); while (body.children.length > keep) body.firstChild.remove();
        const n = el.querySelector('.wk-n'); n.style.display = unread > 1 ? '' : 'none'; n.textContent = unread;
      },
      clear() { body.innerHTML = ''; },
    };
  }

  // ---------- the chat screen ----------
  const win = document.createElement('div'); win.id = 'whatskaas';
  win.innerHTML = '<div class="wk-hd"><button class="wk-back" title="Terug">&#8592;</button><span class="wk-av"></span><div><b class="wk-name"></b><small class="wk-sub"></small></div><span class="wk-logo" style="margin-left:auto">WHATSKAAS</span></div><div class="wk-body"></div><div class="wk-foot"><span>Typ een bericht... (hij leest het toch niet)</span><b style="color:#2f6b3a;font-size:20px">&#10148;</b></div>';
  document.body.appendChild(win);
  let open = null, wasPC = false;
  function openChat({ name, img, ini = '?', sub = '', msgs, onLink, onClose }) {
    if (open) closeChat();
    open = { onClose }; wasPC = !!state.inPC; state.inPC = true;
    win.querySelector('.wk-av').innerHTML = avatarHtml(img, ini);
    win.querySelector('.wk-name').textContent = name; win.querySelector('.wk-sub').textContent = sub;
    const body = win.querySelector('.wk-body'); let h = '', lastDay = null;
    msgs.forEach((m, i) => {
      if (m.d !== lastDay) { lastDay = m.d; h += `<div class="wk-day">dag ${m.d}</div>`; }
      if (m.ad) h += `<div class="wk-b lnk" data-i="${i}"><b>&#128279; Kaasplaats</b><br>${esc(m.ad.m)}<br><b style="color:#b8360f">W ${Math.round(m.ad.price).toLocaleString('nl-NL')}</b>${m.ad.seen ? '' : ' <u>nieuw</u>'}<i class="t">${esc(m.at || '')}</i></div>`;
      else h += `<div class="wk-b${m.me ? ' me' : ''}">${esc(m.t)}<i class="t">${esc(m.at || '')}</i></div>`;
    });
    body.innerHTML = h || '<div class="wk-day">nog geen berichten</div>';
    body.onclick = (ev) => { const b = ev.target.closest('.wk-b.lnk'); if (!b || !onLink) return; const m = msgs[+b.dataset.i]; closeChat(); onLink(m.ad); };
    win.style.display = 'flex'; body.scrollTop = body.scrollHeight;
    if (beep) beep(1320, 0.04, 'sine', 0.03);
  }
  function closeChat() {
    if (!open) return; const cb = open.onClose; open = null;
    win.style.display = 'none'; state.inPC = wasPC; if (cb) cb();
  }
  win.querySelector('.wk-back').addEventListener('click', (ev) => { ev.stopPropagation(); closeChat(); });
  win.addEventListener('pointerdown', (ev) => ev.stopPropagation());
  win.addEventListener('click', (ev) => ev.stopPropagation());
  addEventListener('keydown', (ev) => {
    if (!open) return;
    if (['Escape', 'Backspace', 'KeyT', 'Enter', 'KeyE', 'ArrowLeft'].includes(ev.code)) { ev.stopImmediatePropagation(); ev.preventDefault(); closeChat(); }
    else if (ev.code === 'ArrowUp' || ev.code === 'KeyW') { ev.stopImmediatePropagation(); win.querySelector('.wk-body').scrollTop -= 60; }
    else if (ev.code === 'ArrowDown' || ev.code === 'KeyS') { ev.stopImmediatePropagation(); win.querySelector('.wk-body').scrollTop += 60; }
    else ev.stopImmediatePropagation();
  }, true);
  return { stack, openChat, closeChat, get isOpen() { return !!open; } };
}
