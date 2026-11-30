// WhatsKaas: the chat app on Eddy's Shmokia (2026-11-29, Tristan: "text messages below each other like WhatsApp").
// - stack(): the pop-up for incoming texts. One panel per sender; each new text lands as a bubble under the last one
//   (the last few stay visible), with its in-game time. The calling module still decides when it shows or hides.
// The conversations themselves live on the Shmokia's screen (phone.js renderChat, a screen with chat: true).
// Used by js/mcwey.js and Razim in js/phone.js.

// Frutiger Aero (2026-11-30): the same sky glass, aqua gel and white glass bubbles as the Shmokia's screen (phone.js)
const CSS = `
.wk-stack{position:fixed;right:18px;bottom:180px;display:none;flex-direction:column;width:290px;max-width:calc(100vw - 36px);border-radius:16px;overflow:hidden;z-index:30;font:400 13.5px "Shmokia Aero","Segoe UI",Tahoma,Arial,sans-serif;cursor:pointer;border:1px solid rgba(255,255,255,.9);box-shadow:0 0 0 1px rgba(30,110,150,.55),0 8px 24px rgba(0,30,60,.5);background:#bfeafc}
.wk-hd{position:relative;display:flex;align-items:center;gap:8px;padding:6px 10px;color:#fff;text-shadow:0 1px 1px rgba(0,50,90,.7);background:linear-gradient(180deg,#e6fbff 0%,#9ee6fb 24%,#3cbfe9 50%,#139ccf 52%,#2fb4e2 80%,#7fe0fb 100%);border-bottom:1px solid rgba(255,255,255,.8)}
.wk-hd img,.wk-hd .wk-ini{width:30px;height:30px;border-radius:50%;object-fit:cover;flex:none;background:linear-gradient(#f0ffe0,#6fcf3a);color:#fff;font:900 12px "Shmokia Round",Arial;display:flex;align-items:center;justify-content:center;overflow:hidden;border:2px solid #fff;box-shadow:0 1px 3px rgba(0,50,90,.5)}
.wk-hd b{display:block;font:800 13.5px "Shmokia Round","Segoe UI",Arial,sans-serif}.wk-hd small{display:block;font-size:10px;opacity:.95;letter-spacing:1px}
.wk-hd .wk-n{margin-left:auto;background:linear-gradient(180deg,#f0ffe0,#6fcf3a 50%,#4aae1e 52%,#8ee05a);color:#fff;font-weight:900;border-radius:10px;padding:1px 7px;font-size:11px;border:1px solid #fff;text-shadow:0 1px 1px rgba(20,70,0,.6)}
.wk-body{display:flex;flex-direction:column;gap:4px;padding:8px;background:radial-gradient(circle at 85% 75%,rgba(255,255,255,.55) 0 6px,rgba(255,255,255,0) 7px),radial-gradient(circle at 12% 30%,rgba(255,255,255,.4) 0 9px,rgba(255,255,255,0) 10px),radial-gradient(130% 30% at 50% 115%,#a6ea6c 0 40%,rgba(166,234,108,0) 41%),linear-gradient(180deg,#f2fdff 0%,#c8efff 45%,#8fd8f5 100%)}
.wk-b{unicode-bidi:plaintext;align-self:flex-start;max-width:86%;background:linear-gradient(180deg,#fff,rgba(238,249,255,.92));color:#0a2f48;border-radius:3px 11px 11px 11px;padding:5px 8px 3px;border:1px solid rgba(255,255,255,.95);box-shadow:0 1px 3px rgba(0,60,110,.3);white-space:pre-line;word-wrap:break-word;line-height:1.3}
.wk-b.me{align-self:flex-end;color:#fff;text-shadow:0 1px 1px rgba(0,60,100,.55);background:linear-gradient(180deg,#bff0ff,#3cbfe9 50%,#139ccf 52%,#5cd0f2);border-radius:11px 3px 11px 11px}
.wk-b i.t{display:block;text-align:right;font-style:normal;font-size:10px;color:#4a7d99;margin-top:1px}.wk-b.me i.t{color:#e8faff}
.wk-b.me i.t:after{content:" \\2713\\2713";color:#fff}
.wk-b.lnk{border-left:4px solid #6fcf3a;cursor:pointer}.wk-b.lnk b{color:#0f6fa8}.wk-b.lnk u{color:#3c9a16;font-size:11px}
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
