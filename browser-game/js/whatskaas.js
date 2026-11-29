// WhatsKaas: the chat app on Eddy's Shmokia (2026-11-29, Tristan: "text messages below each other like WhatsApp").
// - stack(): the pop-up for incoming texts. One panel per sender; each new text lands as a bubble under the last one
//   (the last few stay visible), with its in-game time. The calling module still decides when it shows or hides.
// The conversations themselves live on the Shmokia's screen (phone.js renderChat, a screen with chat: true).
// Used by js/mcwey.js and Razim in js/phone.js.

const CSS = `
.wk-stack{position:fixed;right:18px;bottom:180px;display:none;flex-direction:column;width:290px;max-width:calc(100vw - 36px);border-radius:14px;overflow:hidden;z-index:30;box-shadow:0 6px 22px rgba(0,0,0,.45);font:400 13.5px Rubik,Arial,sans-serif;cursor:pointer;background:#efe6cf}
.wk-hd{display:flex;align-items:center;gap:8px;padding:6px 10px;background:#2f6b3a;color:#fff}
.wk-hd img,.wk-hd .wk-ini{width:30px;height:30px;border-radius:50%;object-fit:cover;flex:none;background:#f2c14e;color:#2f6b3a;font:900 12px Rubik,Arial;display:flex;align-items:center;justify-content:center;overflow:hidden}
.wk-hd b{display:block;font-size:13px}.wk-hd small{display:block;font-size:10.5px;opacity:.8;letter-spacing:.5px}
.wk-hd .wk-n{margin-left:auto;background:#f2c14e;color:#2f6b3a;font-weight:900;border-radius:10px;padding:1px 7px;font-size:11px}
.wk-body{display:flex;flex-direction:column;gap:4px;padding:8px;background:#efe6cf radial-gradient(#d9ccaa 1px,transparent 1.5px) 0 0/14px 14px}
.wk-b{unicode-bidi:plaintext;align-self:flex-start;max-width:86%;background:#fff;color:#1d1d1d;border-radius:2px 10px 10px 10px;padding:5px 8px 3px;box-shadow:0 1px 1px rgba(0,0,0,.18);white-space:pre-line;word-wrap:break-word;line-height:1.3}
.wk-b.me{align-self:flex-end;background:#fff1b0;border-radius:10px 2px 10px 10px}
.wk-b i.t{display:block;text-align:right;font-style:normal;font-size:10px;color:#8a8270;margin-top:1px}
.wk-b.me i.t:after{content:" \\2713\\2713";color:#4a9adf}
.wk-b.lnk{border-left:4px solid #f2c14e;cursor:pointer}.wk-b.lnk b{color:#2f4f9e}.wk-b.lnk u{color:#2f6b3a;font-size:11px}
.wk-new{animation:wkpop .25s ease-out}@keyframes wkpop{from{transform:translateY(8px);opacity:0}to{transform:none;opacity:1}}`;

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
        b.innerHTML = link ? `<b>${esc(link.title)}</b><br>${esc(link.sub || '')}<br><u>tik om te openen</u><i class="t">${esc(at)}</i>` : `${esc(text).split('\n').map((l) => `<span dir="auto" style="display:block">${l}</span>`).join('')}<i class="t">${esc(at)}</i>`;
        body.appendChild(b); while (body.children.length > keep) body.firstChild.remove();
        const n = el.querySelector('.wk-n'); n.style.display = unread > 1 ? '' : 'none'; n.textContent = unread;
      },
      clear() { body.innerHTML = ''; },
    };
  }

  return { stack };
}
