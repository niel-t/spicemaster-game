// De bezichtiging (2026-12-06, Tristan: "zoom in on the watch, a close-up, an assistant who helps you with the watch: it should
// be a real experience"). Ask to see a piece and:
//   1. the camera comes down to the vitrine while Bram (watches) or Mevrouw Diamantina (diamonds) walks over along the aisles,
//   2. the piece leaves its case and lies on a velvet tray on a little table between you, big, under its own light,
//   3. a card in the house's own type: the specs, what the assistant says (ask for more), and the price,
//   4. turn it (drag, A/D, the arrows), come closer or step back (wheel, W/S, + and -),
//   5. try it on: the camera turns to Eddy, who lifts his wrist (or his hand, or looks down at his chest) to admire it,
//   6. buy it there, or put it back (Esc), and the assistant takes it back to the case and goes back to the desk.
// state.inPC holds Eddy still and keeps the game's own keys off while the card is open.
const fmt = (n) => `W ${Math.round(n).toLocaleString('nl-NL')}`;
const FONT = { // the house's face for the card (loaded by js/kaassancampagne.js brandFonts)
  Omekaas: ['KS Marcellus', 400, '0.16em'],
  Rolkaas: ['KS Cormorant', 700, '0.08em'], 'Patat Philippe': ['KS Cinzel', 700, '0.12em'], 'Oude Mars Pikant': ['KS Josefin', 300, '0.3em'], Kaartier: ['KS Vibes', 400, '0'],
  Hutspot: ['KS Michroma', 400, '0.1em'], 'Rijkaard Mild': ['KS Orbitron', 900, '0.05em'], Kaassan: ['KS Bodoni', 700, '0.18em'],
};
const COL = { Omekaas: ['#0e2a5a', '#d8dde4'], Rolkaas: ['#0b4a2c', '#e8c86a'], 'Patat Philippe': ['#1a2a48', '#efe4c8'], 'Oude Mars Pikant': ['#16171a', '#c8ccd2'], Kaartier: ['#8a1020', '#e8c86a'], Hutspot: ['#141416', '#f2c81a'], 'Rijkaard Mild': ['#b0101c', '#ffffff'], Kaassan: ['#14284a', '#d8c48a'] };

// ctx: THREE, player, state, room() -> { g, staff, spin }, OX, OZ, kits: { watchKit, ringKit, pendantKit }, kit(), iceMaterial(),
//      priceOf(it), owns(id), wearing(it), rankOK(it), rankName(it), buy(it, p), tryIt(it), endTry(), wearAcc(id, on), say(p, t, c),
//      path(from, to) -> [[x, z], ...] room coords along the aisles, animate(p, v, dt), beep, low
export function createViewer(ctx) {
  const { THREE, player, state } = ctx;
  let V = null, el = null, drag = null;
  const tmpV = new THREE.Vector3(), tmpL = new THREE.Vector3();

  // ---- the card
  function css() {
    if (document.getElementById('ksview-css')) return;
    const s = document.createElement('style'); s.id = 'ksview-css';
    s.textContent = `#ksview{position:fixed;left:16px;bottom:16px;width:min(430px,calc(100vw - 32px));max-height:min(78vh,640px);overflow:auto;z-index:60;border-radius:14px;padding:16px 18px 14px;
      box-shadow:0 10px 40px rgba(0,0,0,.55);font:14px/1.4 Georgia,'Times New Roman',serif;color:#f4efe4;background:linear-gradient(180deg,rgba(14,14,18,.92),rgba(6,6,10,.95));border:1px solid rgba(216,196,138,.5);pointer-events:auto}
      #ksview .ksb{font-size:30px;line-height:1.1;margin:0 0 2px}#ksview .ksn{font-style:italic;font-size:17px;opacity:.92;margin-bottom:8px}
      #ksview table{width:100%;border-collapse:collapse;margin:6px 0 8px;font-size:13px}#ksview td{padding:3px 0;border-bottom:1px solid rgba(255,255,255,.08);vertical-align:top}#ksview td:first-child{opacity:.6;width:38%;font-family:Arial,sans-serif;font-size:11px;letter-spacing:.08em;text-transform:uppercase;padding-top:5px}
      #ksview .ksq{margin:8px 0;padding:8px 10px;border-left:3px solid currentColor;background:rgba(255,255,255,.05);font-style:italic}#ksview .ksq b{font-style:normal;font-family:Arial,sans-serif;font-size:11px;letter-spacing:.08em;text-transform:uppercase;opacity:.7;display:block}
      #ksview .ksp{font-size:22px;margin:6px 0 10px}#ksview .ksp s{opacity:.5;font-size:15px;margin-left:8px}
      #ksview .ksbt{display:flex;flex-wrap:wrap;gap:8px}#ksview button{font:700 13px Arial,sans-serif;padding:9px 13px;border-radius:8px;border:1px solid rgba(216,196,138,.7);background:rgba(255,255,255,.06);color:#f4efe4;cursor:pointer;min-height:40px}
      #ksview button.go{background:#d8c48a;color:#14140f;border-color:#d8c48a}#ksview button:disabled{opacity:.4;cursor:default}#ksview .kst{font:11px Arial,sans-serif;opacity:.55;margin-top:9px}
      #ksview-rot{position:fixed;right:16px;bottom:16px;z-index:60;display:flex;gap:6px}#ksview-rot button{font:700 18px Arial;width:46px;height:46px;border-radius:50%;border:1px solid rgba(216,196,138,.7);background:rgba(10,10,14,.75);color:#f4efe4}
      body.ksviewing #objective,body.ksviewing #area,body.ksviewing #help,body.ksviewing #prompt,body.ksviewing #kit,body.ksviewing #weapon,body.ksviewing #toast{opacity:0!important;pointer-events:none}
      @media (max-width:700px){#ksview{left:8px;right:8px;width:auto;bottom:8px;max-height:42vh;padding:12px 14px;font-size:13px}#ksview .ksb{font-size:22px}#ksview table{font-size:12px}#ksview-rot{bottom:calc(42vh + 26px);right:8px}}`;
    document.head.appendChild(s);
  }
  function card() {
    const it = V.it, own = ctx.owns(it.id), p = ctx.priceOf(it), F = FONT[it.brand] || FONT.Kaassan, [bg, fg] = COL[it.brand] || COL.Kaassan;
    const who = V.who.name, said = V.arrived ? it.talk[V.line % it.talk.length] : `${who.split(' ').pop()} is coming over with the key to the case…`;
    const rows = Object.entries(it.spec).map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join('');
    const lock = !ctx.rankOK(it), can = state.money >= p;
    el.style.borderColor = fg; el.style.background = `linear-gradient(180deg, ${bg}f0, rgba(6,6,10,.96) 70%)`;
    el.innerHTML = `<div class="ksb" style="font-family:'${F[0]}',Georgia,serif;font-weight:${F[1]};letter-spacing:${F[2]};color:${fg}">${it.brand === 'Kaartier' ? it.brand : it.brand.toUpperCase()}</div>
      <div class="ksn">${it.name.replace(it.brand + ' ', '')}</div><table>${rows}</table>
      <div class="ksq" style="color:${fg}"><b>${who}</b><span style="color:#f4efe4">${said}</span></div>
      <div class="ksp" style="font-family:'${F[0]}',Georgia,serif;color:${fg}">${own ? 'Yours' : fmt(p)}${!own && p !== it.price ? `<s>${fmt(it.price)}</s>` : ''}</div>
      <div class="ksbt">${V.arrived ? `<button data-a="more">Tell me more</button><button data-a="try">${V.trying ? 'Back to the tray' : 'Try it on'}</button>` : ''}
      ${own ? `<button data-a="wear" class="go">${ctx.wearing(it) ? 'Take it off' : 'Wear it'}</button>` : lock ? `<button disabled>For established clients (${ctx.rankName(it)})</button>` : `<button data-a="buy" class="go" ${can && V.arrived ? '' : 'disabled'}>${can ? `Buy it · ${fmt(p)}` : `${fmt(p)} (you have ${fmt(state.money)})`}</button>`}
      <button data-a="back">Put it back</button></div>
      <div class="kst">Drag or A/D to turn it · W/S or the wheel to come closer · Esc to put it back</div>`;
    el.querySelectorAll('button[data-a]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); act(b.dataset.a); }));
  }
  function act(a) {
    if (!V) return; const it = V.it;
    if (a === 'more') { V.line++; ctx.say(V.who.p, it.talk[V.line % it.talk.length].slice(0, 60) + (it.talk[V.line % it.talk.length].length > 60 ? '…' : ''), '#d8c48a'); ctx.beep(660, 0.04, 'sine', 0.02); }
    else if (a === 'try') { V.trying = !V.trying; if (V.trying) { ctx.tryIt(it, true); V.piece.visible = false; ctx.say(V.who.p, it.slot === 'horloge' ? 'Lift your wrist. Like that. Look at it.' : it.slot === 'ring' ? 'Hold your hand up to the light.' : 'Have a look in the mirror. Chin up.', '#d8c48a'); } else { ctx.endTry(); V.piece.visible = true; } }
    else if (a === 'buy') { const p = ctx.priceOf(it); if (state.money < p || !ctx.rankOK(it) || ctx.owns(it.id)) return; ctx.buy(it, p); V.trying = false; ctx.say(V.who.p, it.slot === 'horloge' ? 'Congratulations. Wear it in good health. Wind it on Sundays.' : 'It suits you. It really does. Here is the certificate.', '#d8c48a'); V.piece.visible = true; }
    else if (a === 'wear') { ctx.wearAcc(it.id, !ctx.wearing(it)); }
    else if (a === 'back') { stop(); return; }
    card();
  }
  // ---- the pieces, built for the close look: a watch with a painted dial (its house's name in its own type, indices, the hands
  // at the game's time, a chronograph's subdials, the Eik's waffle, the Nautikaas's lines, a tourbillon you can see through), a
  // proper bracelet or strap draped over a velvet cushion; a ring with a brilliant you can turn in the light; a pendant on its chain
  const hex = (n) => '#' + (n >>> 0).toString(16).padStart(6, '0');
  function dialPainter(it) {
    const L = it.look, S = ctx.low ? 256 : 512, cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d');
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const F = FONT[it.brand] || FONT.Kaassan, dial = hex(L.dial), light = /^#(f|e|d|c|b)/i.test(dial), ink = light ? '#1a1a1a' : '#f4f2ec', gold = '#d8b040', c = S / 2;
    const name = it.brand === 'Kaartier' ? 'Kaartier' : it.brand.toUpperCase(), model = it.name.replace(it.brand + ' ', '').replace(/"/g, '').split(',')[0];
    function draw(t) {
      g.clearRect(0, 0, S, S); const sb = g.createRadialGradient(c * 0.8, c * 0.7, 0, c, c, c * 1.05); sb.addColorStop(0, light ? '#ffffff' : '#5a6a7a'); sb.addColorStop(0.12, dial); sb.addColorStop(1, dial); g.fillStyle = sb; g.fillRect(0, 0, S, S);
      if (it.id === 'ks_eik') { g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = S * 0.006; for (let k = 0; k < S; k += S * 0.035) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, S); g.moveTo(0, k); g.lineTo(S, k); g.stroke(); } }
      if (it.id === 'ks_nautikaas') { g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = S * 0.008; for (let k = 0; k < S; k += S * 0.03) { g.beginPath(); g.moveTo(0, k); g.lineTo(S, k); g.stroke(); } }
      if (it.id === 'ks_rijkaard') { g.strokeStyle = '#3a3a3e'; g.lineWidth = S * 0.03; for (const [a, b] of [[0.2, 0.8], [0.8, 0.2], [0.15, 0.3], [0.85, 0.7]]) { g.beginPath(); g.moveTo(S * a, S * 0.1); g.lineTo(S * b, S * 0.9); g.stroke(); } // the skeleton's bridges
        for (const [x, y, r, n] of [[0.5, 0.72, 0.13, 14], [0.32, 0.38, 0.08, 10], [0.68, 0.36, 0.07, 9]]) { g.save(); g.translate(S * x, S * y); g.rotate(t * (n % 2 ? 1 : -1) * 0.8); g.fillStyle = '#c8a050'; g.beginPath(); for (let i = 0; i < n * 2; i++) { const rr = i % 2 ? r * 0.82 : r; g.lineTo(Math.cos(i / n * Math.PI) * rr * S, Math.sin(i / n * Math.PI) * rr * S); } g.closePath(); g.fill(); g.fillStyle = '#2a2a2e'; g.beginPath(); g.arc(0, 0, r * S * 0.35, 0, 7); g.fill(); g.restore(); }
        g.save(); g.translate(S * 0.5, S * 0.72); g.rotate(t * 1.0); g.strokeStyle = '#e8e8ec'; g.lineWidth = S * 0.01; g.beginPath(); g.arc(0, 0, S * 0.1, 0, 7); g.moveTo(-S * 0.1, 0); g.lineTo(S * 0.1, 0); g.stroke(); g.restore(); } // the tourbillon cage turning
      // indices: batons, Roman numerals for the Tenk, Arabic on the diver at 12/6/9 in lume
      g.save(); g.translate(c, c);
      for (let i = 0; i < 60; i++) { g.save(); g.rotate(i / 60 * Math.PI * 2); g.fillStyle = ink; g.globalAlpha = 0.55; g.fillRect(-S * 0.002, -S * 0.47, S * 0.004, S * 0.025); g.restore(); } g.globalAlpha = 1;
      if (it.id === 'ks_tenk') { g.fillStyle = '#1a1a1a'; g.font = `600 ${S * 0.07}px "KS Cormorant", Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((n, i) => { const a = i / 12 * Math.PI * 2; g.save(); g.translate(Math.sin(a) * S * 0.38, -Math.cos(a) * S * 0.38); g.rotate(a); g.fillText(n, 0, 0); g.restore(); }); }
      else for (let i = 0; i < 12; i++) { g.save(); g.rotate(i / 12 * Math.PI * 2); g.fillStyle = it.id === 'ks_onderzeeer' ? '#e8f0d0' : i % 3 ? ink : gold; const w = S * (i % 3 ? 0.018 : 0.03); g.fillRect(-w / 2, -S * 0.44, w, S * (i % 3 ? 0.07 : 0.1)); if (it.id === 'ks_onderzeeer' && i % 3) { g.beginPath(); g.arc(0, -S * 0.4, S * 0.022, 0, 7); g.fill(); } g.restore(); }
      if (it.id === 'ks_zeemeester') { g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = S * 0.012; for (let k = -S; k < S; k += S * 0.05) { g.beginPath(); g.moveTo(k - c, -c); g.quadraticCurveTo(k - c + S * 0.1, 0, k - c, c); g.stroke(); } } // the wave dial
      if (it.id === 'ks_maan') { // three subdials: running seconds at 9, the hours counter at 6, and at 3 the moonphase, showing the game's moon
        for (const [x, y] of [[-0.2, 0], [0, 0.2]]) { g.fillStyle = 'rgba(255,255,255,.05)'; g.beginPath(); g.arc(x * S, y * S, S * 0.085, 0, 7); g.fill(); g.strokeStyle = '#8a8a90'; g.lineWidth = S * 0.005; g.stroke(); for (let k = 0; k < 12; k++) { g.save(); g.translate(x * S, y * S); g.rotate(k / 12 * Math.PI * 2); g.fillStyle = '#c8ccd2'; g.fillRect(-S * 0.002, -S * 0.08, S * 0.004, S * 0.016); g.restore(); } g.save(); g.translate(x * S, y * S); g.rotate(x ? t * 0.105 : t / 43200 * Math.PI * 2); g.fillStyle = '#f4f2ec'; g.fillRect(-S * 0.003, -S * 0.07, S * 0.006, S * 0.072); g.restore(); }
        const mx = 0.2 * S, mr = S * 0.085, ph = (((t / 86400) % 29.53) + 29.53) % 29.53 / 29.53; g.save(); g.beginPath(); g.arc(mx, 0, mr, 0, 7); g.clip(); g.fillStyle = '#0e1e4a'; g.fillRect(mx - mr, -mr, mr * 2, mr * 2);
        for (const [sx, sy] of [[-0.5, -0.5], [0.5, -0.3], [0.1, 0.55], [-0.6, 0.3]]) { g.fillStyle = '#e8d49a'; g.beginPath(); g.arc(mx + sx * mr, sy * mr, S * 0.006, 0, 7); g.fill(); }
        const mmr = mr * 0.62, lit = '#f2c84a'; g.fillStyle = lit; g.beginPath(); g.arc(mx, 0, mmr, 0, 7); g.fill(); for (const [hx, hy, hr] of [[-0.3, -0.25, 0.18], [0.25, 0.2, 0.14], [0.1, -0.4, 0.1]]) { g.fillStyle = '#c8962a'; g.beginPath(); g.arc(mx + hx * mmr, hy * mmr, hr * mmr, 0, 7); g.fill(); } // a moon of cheese, with holes
        const off = (ph < 0.5 ? -1 : 1) * (1 - Math.abs(ph - 0.5) * 2) * 2 * mmr; g.fillStyle = 'rgba(14,30,74,.92)'; g.beginPath(); g.arc(mx + off, 0, mmr * 1.04, 0, 7); g.fill(); // the earth's shadow: new moon covered, full moon clear
        g.restore(); g.strokeStyle = '#c8ccd2'; g.lineWidth = S * 0.006; g.beginPath(); g.arc(mx, 0, mr, 0, 7); g.stroke(); g.fillStyle = '#c8ccd2'; g.font = `700 ${S * 0.022}px Arial, sans-serif`; g.textAlign = 'center'; g.fillText('MAAN', mx, mr + S * 0.025);
        g.font = `700 ${S * 0.026}px Arial, sans-serif`; g.fillText('MAANWANDELAAR', 0, -S * 0.1); g.fillText('AUTOMATIC CHRONOMETER', 0, S * 0.33); }
      if (it.id === 'ks_hutspot') for (const [x, y] of [[-0.18, 0.05], [0.18, 0.05], [0, 0.22]]) { g.strokeStyle = '#8a8a90'; g.lineWidth = S * 0.006; g.beginPath(); g.arc(x * S, y * S, S * 0.08, 0, 7); g.stroke(); g.save(); g.translate(x * S, y * S); g.rotate(t * (x ? 0.5 : 0.05)); g.fillStyle = '#f2c81a'; g.fillRect(-S * 0.003, -S * 0.07, S * 0.006, S * 0.07); g.restore(); } // chronograph subdials
      // the name and the model, in the house's type
      g.fillStyle = it.brand === 'Rolkaas' || it.brand === 'Kaartier' ? (light ? '#1a1a1a' : gold) : ink; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `${F[1]} ${S * (it.brand === 'Kaartier' ? 0.075 : 0.05)}px "${F[0]}", Georgia, serif`; if ('letterSpacing' in g) g.letterSpacing = `${(parseFloat(F[2]) || 0) * S * 0.05}px`; g.fillText(name, 0, -S * 0.2);
      g.font = `italic 400 ${S * 0.032}px "KS Bodoni", Georgia, serif`; if ('letterSpacing' in g) g.letterSpacing = '0px'; if (it.id !== 'ks_rijkaard' && it.id !== 'ks_maan') g.fillText(model.slice(0, 22), 0, S * (it.id === 'ks_hutspot' ? 0.36 : 0.2));
      if (['ks_president', 'ks_eik', 'ks_nautikaas', 'ks_onderzeeer'].includes(it.id)) { g.fillStyle = '#ffffff'; g.fillRect(S * 0.27, -S * 0.04, S * 0.11, S * 0.08); g.fillStyle = '#1a1a1a'; g.font = `700 ${S * 0.05}px Arial, sans-serif`; g.fillText(String((Math.floor(t / 86400) % 28) + 1), S * 0.325, 0); } // the date
      if (it.id === 'ks_president') { g.fillStyle = '#ffffff'; g.fillRect(-S * 0.11, -S * 0.36, S * 0.22, S * 0.07); g.fillStyle = '#1a1a1a'; g.font = `700 ${S * 0.04}px Arial, sans-serif`; g.fillText('ZONDAG', 0, -S * 0.325); }
      // the hands
      const hh = (t / 3600) % 12, mm = (t / 60) % 60, ss = t % 60, hand = (ang, len, w, col, tail = 0.1) => { g.save(); g.rotate(ang); g.fillStyle = col; g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = S * 0.003; g.beginPath(); g.moveTo(-w / 2, S * tail); g.lineTo(-w / 2, -len + w); g.lineTo(0, -len); g.lineTo(w / 2, -len + w); g.lineTo(w / 2, S * tail); g.closePath(); g.fill(); g.stroke(); g.restore(); };
      const hc = it.look.hand != null ? hex(it.look.hand) : light ? '#1a1a1a' : '#f4f2ec';
      hand(hh / 12 * Math.PI * 2, S * 0.24, S * 0.035, hc); hand(mm / 60 * Math.PI * 2, S * 0.36, S * 0.026, hc); hand(ss / 60 * Math.PI * 2, S * 0.42, S * 0.008, '#e8302a', 0.12);
      g.fillStyle = gold; g.beginPath(); g.arc(0, 0, S * 0.018, 0, 7); g.fill(); g.restore();
      tex.needsUpdate = true;
    }
    return { tex, draw };
  }
  // the bezel, printed: a tachymeter (the Maanwandelaar), a 60-minute dive scale (the divers), fluted gold (the President)
  const BEZEL = { ks_maan: 'tachy', ks_onderzeeer: 'dive', ks_zeemeester: 'dive', ks_president: 'fluted', ks_hutspot: 'screws' };
  function bezelTex(it) {
    const kind = BEZEL[it.id], S = ctx.low ? 256 : 512, cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d'), c = S / 2, R1 = S / 2, R0 = S / 2 * 0.8;
    const col = hex(it.look.bz != null ? it.look.bz : it.look.cs); g.fillStyle = col; g.beginPath(); g.arc(c, c, R1, 0, 7); g.fill();
    g.translate(c, c); g.fillStyle = '#f4f2ec'; g.strokeStyle = '#f4f2ec'; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (kind === 'tachy') { const nums = [500, 400, 300, 250, 200, 175, 150, 125, 110, 100, 90, 80, 70, 60]; nums.forEach((n) => { const a = 3600 / n / 60 * Math.PI * 2; g.save(); g.rotate(a); g.font = `700 ${S * 0.042}px Arial, sans-serif`; g.fillText(String(n), 0, -(R0 + R1) / 2); g.fillRect(-S * 0.003, -R1 + S * 0.01, S * 0.006, S * 0.025); g.restore(); });
      g.save(); g.rotate(-0.55); g.font = `700 ${S * 0.03}px Arial, sans-serif`; g.fillText('TACHYMETRE', 0, -(R0 + R1) / 2); g.restore(); }
    else if (kind === 'dive') { for (let i = 0; i < 60; i++) { g.save(); g.rotate(i / 60 * Math.PI * 2); const big = i % 5 === 0; if (i === 0) { g.beginPath(); g.moveTo(0, -R0 - S * 0.012); g.lineTo(-S * 0.035, -R1 + S * 0.012); g.lineTo(S * 0.035, -R1 + S * 0.012); g.closePath(); g.fill(); g.fillStyle = '#d8f0c8'; g.beginPath(); g.arc(0, -(R0 + R1) / 2 - S * 0.008, S * 0.012, 0, 7); g.fill(); g.fillStyle = '#f4f2ec'; }
        else if (big && i % 10 === 0) { g.font = `700 ${S * 0.05}px Arial, sans-serif`; g.fillText(String(i), 0, -(R0 + R1) / 2); } else if (i < 15 || big) g.fillRect(-S * (big ? 0.008 : 0.003), -R1 + S * 0.012, S * (big ? 0.016 : 0.006), S * (big ? 0.05 : 0.03)); g.restore(); } }
    else if (kind === 'fluted') { for (let i = 0; i < 90; i++) { g.save(); g.rotate(i / 90 * Math.PI * 2); g.fillStyle = i % 2 ? 'rgba(0,0,0,.28)' : 'rgba(255,255,255,.3)'; g.fillRect(-S * 0.008, -R1, S * 0.016, R1 - R0); g.restore(); } }
    else if (kind === 'screws') { for (let i = 0; i < 6; i++) { g.save(); g.rotate(i / 6 * Math.PI * 2 + Math.PI / 6); g.fillStyle = '#c8ccd2'; g.beginPath(); g.arc(0, -(R0 + R1) / 2, S * 0.022, 0, 7); g.fill(); g.strokeStyle = '#3a3a3e'; g.lineWidth = S * 0.006; g.beginPath(); g.moveTo(-S * 0.014, -(R0 + R1) / 2); g.lineTo(S * 0.014, -(R0 + R1) / 2); g.stroke(); g.restore(); } }
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; return tex;
  }
  // the outline of a case, flat in x/y: round, octagonal, a rounded square (the Tenk), a tonneau
  function outline(sh, r) {
    const s = new THREE.Shape();
    if (sh === 'oct') { for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); }
    else if (sh === 'square') { const w = r * 0.82, hh = r * 1.05, k = r * 0.12; s.moveTo(-w + k, -hh); s.lineTo(w - k, -hh); s.quadraticCurveTo(w, -hh, w, -hh + k); s.lineTo(w, hh - k); s.quadraticCurveTo(w, hh, w - k, hh); s.lineTo(-w + k, hh); s.quadraticCurveTo(-w, hh, -w, hh - k); s.lineTo(-w, -hh + k); s.quadraticCurveTo(-w, -hh, -w + k, -hh); }
    else if (sh === 'tonneau') { const n = 48; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a), e = 2.6; s[i ? 'lineTo' : 'moveTo'](Math.sign(c) * Math.pow(Math.abs(c), 2 / e) * r * 0.86, Math.sign(sn) * Math.pow(Math.abs(sn), 2 / e) * r * 1.12); } }
    else s.absarc(0, 0, r, 0, Math.PI * 2, false);
    return s;
  }
  function closeWatch(it) {
    const L = it.look, g = new THREE.Group(), sh = L.shape || 'round', r = 0.1, h = 0.026, chrono = it.id === 'ks_maan' || it.id === 'ks_hutspot', diver = it.id === 'ks_onderzeeer' || it.id === 'ks_zeemeester';
    const metal = (c, rough = 0.28) => new THREE.MeshStandardMaterial({ color: c, metalness: 0.6, roughness: rough, emissive: new THREE.Color(c).multiplyScalar(0.1) });
    const caseM = metal(L.cs, 0.22), caseB = metal(new THREE.Color(L.cs).multiplyScalar(0.85).getHex(), 0.5), metalBand = /c8ccd2|d0d4da|e8c050/.test(hex(L.band));
    const flatUp = (geo) => { geo.rotateX(-Math.PI / 2); return geo; };
    const add = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
    const uvMap = (tex, rr) => { tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping; tex.repeat.set(1 / (2 * rr), 1 / (2 * rr)); tex.offset.set(0.5, 0.5); return tex; };
    // the case: its outline, extruded with a polished bevel all round
    add(flatUp(new THREE.ExtrudeGeometry(outline(sh, r), { depth: h - 0.008, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.005, bevelSegments: ctx.low ? 1 : 3, curveSegments: ctx.low ? 20 : 40 })), [caseM, caseB], 0, -h / 2 + 0.004, 0);
    const top = h / 2 + 0.002;
    // the bezel: a ring on top, printed, or set with diamonds, or (the Eik) the octagon with its eight screws
    if (sh !== 'square') { const ring = outline(sh, r * 0.99), hole = outline(sh, r * 0.8); ring.holes.push(hole);
      const bt = BEZEL[it.id] ? uvMap(bezelTex(it), r * 0.99) : null, bm = bt ? new THREE.MeshStandardMaterial({ map: bt, metalness: 0.3, roughness: 0.35 }) : metal(L.bz != null ? L.bz : L.cs, 0.2);
      add(flatUp(new THREE.ExtrudeGeometry(ring, { depth: 0.005, bevelEnabled: true, bevelThickness: 0.0015, bevelSize: 0.0015, bevelSegments: 1, curveSegments: ctx.low ? 24 : 48 })), [bm, metal(L.bz != null ? L.bz : L.cs, 0.3)], 0, top, 0);
      if (L.ice) { const ice = ctx.iceMaterial(); for (let i = 0; i < 30; i++) { const a = i / 30 * Math.PI * 2, d = new THREE.Mesh(new THREE.OctahedronGeometry(0.0075, 0), ice); d.position.set(Math.cos(a) * r * 0.89 * (sh === 'tonneau' ? 0.86 : 1), top + 0.008, Math.sin(a) * r * 0.89 * (sh === 'tonneau' ? 1.12 : 1)); g.add(d); } }
      if (sh === 'oct' && L.screws !== false) for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2; const sc = add(new THREE.CylinderGeometry(0.0055, 0.0055, 0.003, 10), metal(0xf2f2f2, 0.15), Math.cos(a) * r * 0.9, top + 0.007, Math.sin(a) * r * 0.9); sc.rotation.y = a; add(new THREE.BoxGeometry(0.008, 0.0012, 0.0015), metal(0x5a5a5e), sc.position.x, top + 0.0088, sc.position.z).rotation.y = a + 0.6; } }
    else add(flatUp(new THREE.ExtrudeGeometry((() => { const o = outline(sh, r); o.holes.push(outline(sh, r * 0.84)); return o; })(), { depth: 0.004, bevelEnabled: false, curveSegments: 12 })), caseM, 0, top, 0);
    // the dial, painted (the house's name in its type, the hands at the game's time), and the sapphire over it
    const D = dialPainter(it), dr = sh === 'square' ? r * 0.84 : r * 0.8, dg = new THREE.ShapeGeometry(outline(sh, dr), 48); dg.rotateX(-Math.PI / 2);
    { const uv = dg.attributes.uv, pos = dg.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / (2 * dr * (sh === 'square' ? 1.05 : sh === 'tonneau' ? 1.12 : 1)) + 0.5, -pos.getZ(i) / (2 * dr * (sh === 'square' ? 1.05 : sh === 'tonneau' ? 1.12 : 1)) + 0.5); }
    add(dg, new THREE.MeshBasicMaterial({ map: D.tex, toneMapped: false, color: 0xe6e6e6 }), 0, top + 0.001, 0);
    { const gg = new THREE.ShapeGeometry(outline(sh, dr * 1.02), 48); gg.rotateX(-Math.PI / 2); add(gg, new THREE.MeshStandardMaterial({ color: 0xe8f4ff, transparent: true, opacity: 0.12, roughness: 0.02, metalness: 0.5 }), 0, top + 0.0075, 0); }
    // the crown with its fluting (and a sapphire on the Tenk), guards on the divers, pushers on the chronographs
    const cx = (sh === 'square' ? r * 0.82 : sh === 'tonneau' ? r * 0.86 : r) + 0.004;
    add(new THREE.CylinderGeometry(0.004, 0.004, 0.01, 8), caseM, cx + 0.004, 0, 0).rotation.z = Math.PI / 2;
    add(new THREE.CylinderGeometry(0.011, 0.011, 0.011, 18), caseB, cx + 0.013, 0, 0).rotation.z = Math.PI / 2;
    if (it.id === 'ks_tenk') { const cb = new THREE.Mesh(new THREE.SphereGeometry(0.0075, 12, 8), new THREE.MeshStandardMaterial({ color: 0x2a4ab8, roughness: 0.05, metalness: 0.2, emissive: 0x0a1440 })); cb.position.set(cx + 0.02, 0, 0); g.add(cb); }
    if (diver) for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.012, 0.012, 0.008), caseM, cx + 0.004, 0, s * 0.015);
    if (chrono) for (const s of [-1, 1]) { const a = s * 0.6, px = Math.cos(a) * (r + 0.006), pz = Math.sin(a) * (r + 0.006); const pu = add(new THREE.CylinderGeometry(0.0065, 0.0065, 0.016, 12), caseM, px, 0, pz); pu.rotation.set(0, -a, Math.PI / 2); }
    // the lugs: four horns from the case to the bracelet (the Eik and the Tenk have theirs built in)
    const zEdge = sh === 'square' ? r * 1.05 : sh === 'tonneau' ? r * 1.12 : r * 0.92, lw = sh === 'oct' ? r * 1.15 : sh === 'square' ? r * 1.25 : r * 1.0;
    if (sh === 'round') for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const lg = add(new THREE.BoxGeometry(0.016, 0.016, 0.05), caseM, sx * (lw / 2 + 0.004), -0.002, sz * (zEdge + 0.018)); lg.rotation.x = sz * 0.22; }
    // the bracelet: small links, brushed outers and a polished middle, over the cushion; or a stitched strap that tapers
    const KB = ctx.kit(), KM = ctx.kit(), KS = ctx.kit(), len = metalBand ? 0.018 : 0.024, n = metalBand ? 16 : 12, start = sh === 'round' ? zEdge + 0.038 : zEdge + 0.004;
    for (const s of [-1, 1]) { let z = s * start, y = -0.002, a = 0;
      for (let i = 0; i < n; i++) { const zc = z + s * len / 2 * Math.cos(a), yc = y - len / 2 * Math.sin(a), wd = lw * (1 - i * (metalBand ? 0.006 : 0.012));
        if (metalBand) { for (const sx of [-1, 1]) KB.geo(new THREE.BoxGeometry(wd * 0.31, 0.011, len * 0.9), 0xffffff, sx * wd * 0.335, yc, zc, s * a); KM.geo(new THREE.BoxGeometry(wd * 0.33, 0.012, len * 0.82), 0xffffff, 0, yc + 0.0008, zc, s * a); }
        else { KB.geo(new THREE.BoxGeometry(wd, 0.009, len * 1.02), 0xffffff, 0, yc, zc, s * a); if (it.id === 'ks_tenk' || it.id === 'ks_rijkaard') for (const sx of [-1, 1]) KS.geo(new THREE.BoxGeometry(0.0016, 0.0012, len * 0.7), 0xffffff, sx * (wd / 2 - 0.004), yc + 0.005 * Math.cos(a), zc + s * 0.005 * Math.sin(a), s * a); }
        z += s * len * Math.cos(a); y -= len * Math.sin(a); a = Math.min(1.5, a + (i < 3 ? 0.02 : 0.2)); } }
    const bandM = metal(L.band, metalBand ? 0.45 : 0.85), polM = metal(new THREE.Color(L.band).multiplyScalar(1.1).getHex(), 0.12), stitch = new THREE.MeshStandardMaterial({ color: it.id === 'ks_rijkaard' ? 0x1a1a1c : 0xe8dcc0, roughness: 0.9 });
    for (const [kk, m] of [[KB, bandM], [KM, polM], [KS, stitch]]) { const mm = kk.build(m); if (mm) { mm.castShadow = false; g.add(mm); } }
    return { g, tick: (t) => D.draw(t), dial: D };
  }
  function closeRing(it) {
    const L = it.look, g = new THREE.Group(), gold = new THREE.MeshStandardMaterial({ color: L.metal, metalness: 0.6, roughness: 0.25, emissive: new THREE.Color(L.metal).multiplyScalar(0.12) }), ice = new THREE.MeshStandardMaterial({ color: 0xeef6ff, roughness: 0.04, metalness: 0.15, emissive: 0x1a2028, flatShading: true }); // facets that catch the light, not a glow
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 14, 40), gold); band.position.y = 0.06; g.add(band); // standing up in its slot
    const top = 0.06 + 0.06;
    if (L.signet) { const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.012, 24), gold); plate.position.y = top + 0.004; g.add(plate); const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.006, 0), ice); st.position.set(0.012, top + 0.012, 0.006); g.add(st); return { g }; }
    const ct = L.ct || 1, rr = 0.012 + 0.008 * Math.cbrt(ct);
    if (L.wedge) { const shp = new THREE.Shape(); shp.moveTo(-rr * 1.3, -rr * 0.5); shp.lineTo(rr * 1.3, -rr * 0.9); shp.lineTo(rr * 1.3, rr * 0.7); shp.closePath(); const wg = new THREE.ExtrudeGeometry(shp, { depth: rr * 1.2, bevelEnabled: true, bevelSize: rr * 0.12, bevelThickness: rr * 0.12, bevelSegments: 1 }); wg.translate(0, 0, -rr * 0.6);
      const st = new THREE.Mesh(wg, new THREE.MeshStandardMaterial({ color: L.stone, roughness: 0.06, metalness: 0.15, emissive: 0x2a2208, flatShading: true })); st.position.y = top + rr * 0.7; g.add(st); const hole = new THREE.Mesh(new THREE.SphereGeometry(rr * 0.22, 10, 8), new THREE.MeshBasicMaterial({ color: 0x6a5410 })); hole.position.set(rr * 0.5, top + rr * 0.8, rr * 0.62); g.add(hole); }
    else { const crown = new THREE.Mesh(new THREE.CylinderGeometry(rr * 0.58, rr, rr * 0.38, 16), ice); crown.position.y = top + rr * 0.55; g.add(crown); const pav = new THREE.Mesh(new THREE.ConeGeometry(rr, rr * 0.9, 16), ice); pav.rotation.x = Math.PI; pav.position.y = top + rr * 0.36 - rr * 0.45 + 0.004; g.add(pav); }
    for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + Math.PI / 4, pr = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.003, rr * 1.1, 6), gold); pr.position.set(Math.cos(a) * rr * 0.92, top + rr * 0.35, Math.sin(a) * rr * 0.92); pr.rotation.set(Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3); g.add(pr); }
    return { g };
  }

  // ---- the tray, the piece on it, and the little table
  function buildTray(it, plate, trim) {
    const R = ctx.room(), g = new THREE.Group(), K = ctx.kit(), T = ctx.kit(), I = ctx.kit();
    K.cyl(0.07, 0.1, 0.9, 0x2a1a10, 0, 0.45, 0, 10); K.cyl(0.3, 0.32, 0.04, 0x2a1a10, 0, 0.02, 0, 16); K.cyl(0.36, 0.36, 0.04, 0x2a1a10, 0, 0.92, 0, 18); // the table
    K.box(0.62, 0.04, 0.44, trim, 0, 0.96, 0); K.box(0.56, 0.03, 0.38, plate, 0, 0.985, 0); // the tray: a brass rim, velvet inside
    const piece = new THREE.Group(); piece.position.set(0, 1.0, 0); let tick = null;
    const inner = new THREE.Group();
    if (it.slot === 'horloge') { K.box(0.2, 0.09, 0.13, plate, 0, 1.045, 0); K.cyl(0.065, 0.065, 0.2, plate, 0, 1.09, 0, 16, 0, 0, Math.PI / 2); const w = closeWatch(it); w.g.position.y = 0.17; inner.add(w.g); tick = w.tick; } // the watch on its cushion
    else if (it.slot === 'ring') { K.box(0.14, 0.05, 0.1, plate, 0, 1.025, 0); const rg = closeRing(it); rg.g.position.y = 0.02; inner.add(rg.g); } // the ring in its slot
    else { ctx.kits.pendantKit(T, it.look, 0, 0, 0, I, 2.2); inner.rotation.x = -1.2; inner.position.y = 0.03; for (const [kk, mt] of [[T, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.45, emissive: 0x1a1612 })], [I, ctx.iceMaterial()]]) { const m = kk.build(mt); if (m) inner.add(m); } }
    piece.add(inner);
    const km = K.build(); if (km) g.add(km);
    g.add(piece); R.g.add(g); return { g, piece, tick };
  }
  // ---- start, stop
  function start(it, at, who, plate, trim) {
    if (V) return; css();
    const R = ctx.room(); V = { it, at, who: { p: R.staff[who], name: who === 'bram' ? 'Horlogier Bram' : 'Mevrouw Diamantina', key: who }, line: 0, arrived: false, trying: false, rotY: 0.5, tilt: 0, dist: it.slot === 'horloge' ? 0.9 : 0.7, t: 0 };
    const tx = at[0], tz = at[1] + 1.15; V.table = [tx, tz];
    const tr = buildTray(it, plate, trim); V.trayG = tr.g; V.piece = tr.piece; V.tick = tr.tick; V.tickT = 1; V.trayG.position.set(tx, 0, tz); V.piece.scale.setScalar(0.001); if (V.tick) V.tick(ctx.clock ? ctx.clock() : 36000); // (drawn and compiled now, shown when it is on the tray)
    if (R.spot) { V.spot0 = { p: R.spot.position.clone(), i: R.spot.intensity, d: R.spot.distance }; R.spot.position.set(tx + 0.2, 1.8, tz + 0.4); R.spot.intensity = 1.6; R.spot.distance = 2.6; } // the Kaasster's light comes over to the tray (no new light: no shader rebuild, no hitch)
    if (R.shafts) R.shafts.visible = false;
    V.spin = R.spin.find((s) => s.id === it.id); if (V.spin) V.spin.g.visible = false; // out of its case
    // Eddy steps back a pace and faces the table; the assistant walks over along the aisles
    player.position.set(ctx.OX + tx, 0, ctx.OZ + tz + 0.95); player.rotation.y = Math.PI;
    const ap = V.who.p; V.home = [ap.position.x, ap.position.z, ap.rotation.y]; V.walk = ctx.path([ap.position.x, ap.position.z], [tx + 0.8, tz + 0.05]); V.walkT = 0;
    state.inPC = true; document.body.classList.add('ksviewing'); el = document.createElement('div'); el.id = 'ksview'; document.body.appendChild(el);
    const rot = document.createElement('div'); rot.id = 'ksview-rot'; rot.innerHTML = '<button data-r="-1">⟲</button><button data-z="-1">+</button><button data-z="1">−</button><button data-r="1">⟳</button>'; document.body.appendChild(rot); V.rotEl = rot;
    rot.querySelectorAll('button').forEach((b) => { const hold = (on) => { V && (V.hold = on ? { r: +(b.dataset.r || 0), z: +(b.dataset.z || 0) } : null); }; b.addEventListener('pointerdown', (e) => { e.stopPropagation(); hold(true); }); for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, () => hold(false)); });
    addEventListener('keydown', onKey, true); addEventListener('keyup', onKeyUp, true); addEventListener('pointerdown', onDown, true); addEventListener('pointermove', onMove, true); addEventListener('pointerup', onUp, true); addEventListener('wheel', onWheel, { capture: true, passive: false });
    ctx.beep(988, 0.05, 'sine', 0.03); card();
  }
  function stop() {
    if (!V) return; const v = V;
    if (v.trying) ctx.endTry();
    if (ctx.camera && v.near) { ctx.camera.near = v.near; ctx.camera.updateProjectionMatrix(); }
    if (v.spin) v.spin.g.visible = true;
    { const R = ctx.room(); if (R && R.shafts) R.shafts.visible = true; if (R && R.spot && v.spot0) { R.spot.position.copy(v.spot0.p); R.spot.intensity = v.spot0.i; R.spot.distance = v.spot0.d; } }
    v.trayG.parent && v.trayG.parent.remove(v.trayG); v.trayG.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    el && el.remove(); el = null; v.rotEl && v.rotEl.remove();
    removeEventListener('keydown', onKey, true); removeEventListener('keyup', onKeyUp, true); removeEventListener('pointerdown', onDown, true); removeEventListener('pointermove', onMove, true); removeEventListener('pointerup', onUp, true); removeEventListener('wheel', onWheel, { capture: true });
    state.inPC = false; document.body.classList.remove('ksviewing'); V = null; held.clear();
    // the assistant takes it back and walks home
    back = { p: v.who.p, walk: ctx.path([v.who.p.position.x, v.who.p.position.z], [v.home[0], v.home[1]]), t: 0, ry: v.home[2] };
    ctx.beep(784, 0.05, 'sine', 0.025);
  }
  let back = null;
  // ---- input while the card is open
  const held = new Set();
  function onKey(e) { if (!V) return; const c = e.code;
    if (c === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); stop(); return; }
    if (['KeyA', 'KeyD', 'KeyW', 'KeyS', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Equal', 'Minus', 'NumpadAdd', 'NumpadSubtract'].includes(c)) { held.add(c); e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (c === 'KeyE' || c === 'Space' || c === 'Enter' || c === 'Tab' || c === 'KeyM' || c === 'KeyF' || /^Digit/.test(c)) { e.stopImmediatePropagation(); if (c === 'Tab') e.preventDefault(); }
  }
  function onKeyUp(e) { held.delete(e.code); }
  const inCard = (e) => (el && el.contains(e.target)) || (V && V.rotEl && V.rotEl.contains(e.target));
  function onDown(e) { if (!V || inCard(e)) return; drag = { x: e.clientX, y: e.clientY }; e.stopImmediatePropagation(); }
  function onMove(e) { if (!V || !drag) return; V.rotY += (e.clientX - drag.x) * 0.012; V.tilt = Math.max(-0.7, Math.min(0.9, V.tilt + (e.clientY - drag.y) * 0.008)); drag = { x: e.clientX, y: e.clientY }; e.stopImmediatePropagation(); }
  function onUp() { drag = null; }
  function onWheel(e) { if (!V || inCard(e)) return; V.dist = Math.max(0.35, Math.min(2.0, V.dist + Math.sign(e.deltaY) * 0.08)); e.preventDefault(); e.stopImmediatePropagation(); }

  // ---- every frame
  function walkAlong(p, w, dt) { if (!w.walk || !w.walk.length) return true; const [tx, tz] = w.walk[0], dx = tx - p.position.x, dz = tz - p.position.z, d = Math.hypot(dx, dz);
    if (d < 0.06) { w.walk.shift(); return !w.walk.length; } const s = Math.min(d, 2.6 * dt); p.position.x += dx / d * s; p.position.z += dz / d * s; p.rotation.y = Math.atan2(dx, dz); ctx.animate(p, 2.6, dt); return false; }
  function update(dt) {
    if (back) { if (walkAlong(back.p, back, dt)) { back.p.rotation.y = back.ry; ctx.animate(back.p, 0, dt); back = null; } }
    if (!V) return; V.t += dt;
    const ap = V.who.p;
    if (!V.arrived) { V.walkT += dt; if (walkAlong(ap, V, dt) || V.walkT > 3.2) { V.walk = null; ap.position.set(V.table[0] + 0.8, 0, V.table[1] + 0.05); V.arrived = true; V.grow = 0; V.piece.visible = !V.trying; ctx.beep(1320, 0.05, 'triangle', 0.03); setTimeout(() => ctx.beep(1760, 0.08, 'triangle', 0.025), 80); ctx.say(ap, V.it.talk[0].slice(0, 60) + (V.it.talk[0].length > 60 ? '…' : ''), '#d8c48a'); card(); } }
    else { ap.rotation.y = Math.atan2(player.position.x - ctx.OX - ap.position.x, player.position.z - ctx.OZ - ap.position.z); ctx.animate(ap, 0, dt); }
    const r = (held.has('KeyA') || held.has('ArrowLeft') ? -1 : 0) + (held.has('KeyD') || held.has('ArrowRight') ? 1 : 0) + (V.hold ? V.hold.r : 0), z = (held.has('KeyW') || held.has('ArrowUp') || held.has('Equal') || held.has('NumpadAdd') ? -1 : 0) + (held.has('KeyS') || held.has('ArrowDown') || held.has('Minus') || held.has('NumpadSubtract') ? 1 : 0) + (V.hold ? V.hold.z : 0);
    V.rotY += r * dt * 1.8; V.dist = Math.max(0.35, Math.min(2.0, V.dist + z * dt * 0.9));
    if (!drag && !r) V.rotY += dt * 0.25; // it turns slowly by itself
    if (V.grow != null && V.grow < 1) { V.grow = Math.min(1, V.grow + dt * 3.5); V.piece.scale.setScalar(0.001 + V.grow * 0.999); }
    V.piece.rotation.set(V.tilt * 0.6, V.rotY, 0, 'YXZ');
    if (V.tick) { V.tickT += dt; if (V.tickT > 0.5) { V.tickT = 0; V.tick(ctx.clock ? ctx.clock() : 36000 + V.t); } } // the hands move
    // Eddy, trying it on, faces the camera and lifts his wrist / hand / chin
    if (V.trying) { player.rotation.y = 0; const u = player.userData; if (V.it.slot === 'horloge' && u.arms) { u.arms[1].rotation.x = -1.35; u.arms[1].rotation.z = 0.55; } else if (V.it.slot === 'ring' && u.arms) { u.arms[0].rotation.x = -1.5; u.arms[0].rotation.z = -0.35; } }
    else player.rotation.y = Math.PI;
  }
  // the camera: on the tray (or on Eddy while he tries it on); main.js eases into it and out of it
  function cam(dt, cp, cl) {
    if (!V) return false;
    if (!V.cp) { V.cp = cp.clone(); V.cl = cl.clone(); if (ctx.camera) { V.near = ctx.camera.near; ctx.camera.near = 0.03; ctx.camera.updateProjectionMatrix(); } } // from wherever the room camera was: a smooth way down (and a near plane for close work)
    const k = 1 - Math.exp(-dt * 3.2);
    if (V.trying) { const P = player.position, u = player.userData;
      if (V.it.slot === 'horloge' && u.arms) tmpL.set(0, -0.62, 0.02).applyMatrix4(u.arms[1].matrixWorld); else if (V.it.slot === 'ring' && u.arms) tmpL.set(0, -0.72, 0.05).applyMatrix4(u.arms[0].matrixWorld); else tmpL.set(P.x, 1.32, P.z + 0.12);
      tmpV.set(tmpL.x + 0.35, tmpL.y + 0.25, tmpL.z + 1.0 * V.dist + 0.35); }
    else { const tall = innerHeight > innerWidth * 1.15, d = V.dist * (tall ? 1.35 : 1); tmpL.set(ctx.OX + V.table[0], (V.it.slot === 'horloge' ? 1.17 : 1.12) - (tall ? 0.16 * d : 0), ctx.OZ + V.table[1]); tmpV.set(tmpL.x + 0.1 * d, tmpL.y + 0.55 * d + (tall ? 0.16 * d : 0), tmpL.z + 0.62 * d); } // on an upright phone the card fills the bottom: the piece sits higher in the frame
    V.cp.lerp(tmpV, k); V.cl.lerp(tmpL, k); cp.copy(V.cp); cl.copy(V.cl); return true;
  }
  // while the fade into the shop still covers the screen: put a watch and a ring in front of the camera for a moment, so their
  // shaders and textures are ready before anybody asks to see one (the first close look then opens without a stall)
  function warm(items, at) { const R = ctx.room(); if (!R) return; const g = new THREE.Group(); g.position.set(at[0], 1.1, at[1]);
    for (const [i, it] of items.entries()) { const o = it.slot === 'horloge' ? closeWatch(it) : closeRing(it); if (o.tick) o.tick(36000); o.g.position.x = (i - 0.5) * 0.4; g.add(o.g); }
    R.g.add(g); setTimeout(() => { R.g.remove(g); g.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }, 900); }
  const busyWith = (k) => (V && V.who.key === k) || (back && V == null && back.p === (ctx.room() && ctx.room().staff[k]));
  // a watch for a vitrine: the same model as the close look, its dial painted once at ten past ten, as the houses show them
  function displayWatch(it, scale = 2.0) { const w = closeWatch(it); w.tick(10 * 3600 + 9 * 60 + 36); w.g.scale.setScalar(scale); return w.g; }
  return { start, stop, update, cam, warm, displayWatch, active: () => !!V, busyWith };
}
