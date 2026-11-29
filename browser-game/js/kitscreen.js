// The inventory (Tristan 2026-11-29), laid out like S.T.A.L.K.E.R.: on the left what Eddy wears and carries into a raid,
// slot by slot (helmet, body armour, one pistol, one main gun, melee, grenades, gear), on the right his rugzak: a grid of
// everything else he bought, long guns two cells wide. Click to look at a piece (stats as bars), double-click or press
// the button to put it on or take it off. Swapping works anywhere off a mission; on a raid the screen only shows.
// I opens it everywhere; the kluis in Eddy's room opens the same screen.
//
// api (from js/mission.js): el, state, WD, CAL, ARMOUR, HELMET, NADES, GEAR_X, MODS, PLATE, WDESC, gunStats, meshFor(id),
//   iconKey(id), hasMod, capOf, armourOf, slotOf(id) (0 pistol, 1 main gun), live() (null off a mission), equip(i), unequip(k),
//   cap (rugzak size), extras() (pocket items), glyph, inputMode, beep, changed()
import { gunIcon, flatIcon } from './gearicons.js';

const CSS = `
#nvInv.stk{background:rgba(6,8,5,.84)}
#nvInv.stk .box{width:min(1080px,97vw);max-height:94vh;padding:12px 14px 10px;background:linear-gradient(#262720,#1a1b16);border:2px solid #5d5c48;box-shadow:0 0 0 1px #0c0c0a,inset 0 0 0 1px #33342b,0 12px 40px rgba(0,0,0,.6);color:#d9d4bf;font:18px 'VT323',monospace}
#nvInv.stk h2{font:13px 'Press Start 2P',monospace;color:#e2c87a;text-shadow:1px 1px 0 #000;margin:0;letter-spacing:1px}
.kHead{display:flex;justify-content:space-between;align-items:flex-end;gap:10px;border-bottom:1px solid #3c3d32;padding-bottom:6px;margin-bottom:8px;flex-wrap:wrap}
.kHead .who{color:#a8a38c}.kHead .wal{color:#e2c87a}
.kArm{display:flex;gap:4px;align-items:center;font:9px 'Press Start 2P',monospace;color:#a8a38c}
.kArm i{width:12px;height:16px;background:#2a2b24;border:1px solid #4c4d40;display:inline-block}.kArm i.on{background:#c8b45a;border-color:#e2c87a}.kArm i.h{background:#8aa05a;border-color:#a9c46a}
.kCols{display:grid;grid-template-columns:minmax(300px,380px) 1fr;gap:12px}
@media (max-width:760px){.kCols{grid-template-columns:1fr}}
.kPan{background:#141511;border:1px solid #3b3c33;box-shadow:inset 0 0 18px rgba(0,0,0,.6);padding:8px}
.kPan>.t{font:9px 'Press Start 2P',monospace;color:#8f8a72;margin:0 0 6px;letter-spacing:1px}
.kEq{display:grid;grid-template-columns:1fr 1fr;gap:6px;position:relative}
.kEq:before{content:'';position:absolute;left:50%;top:4px;width:120px;height:250px;transform:translateX(-50%);opacity:.07;pointer-events:none;
  background:radial-gradient(circle at 50% 12%,#fff 0 22px,transparent 23px),linear-gradient(#fff,#fff) 50% 60px/70px 110px no-repeat,linear-gradient(#fff,#fff) 30% 170px/22px 80px no-repeat,linear-gradient(#fff,#fff) 70% 170px/22px 80px no-repeat}
.kS{position:relative;min-height:74px;background:repeating-linear-gradient(0deg,#191a15 0 15px,#1d1e18 15px 16px),repeating-linear-gradient(90deg,transparent 0 15px,rgba(255,255,255,.025) 15px 16px);border:1px solid #4a4b3e;cursor:pointer;display:flex;align-items:center;justify-content:center;overflow:hidden}
.kS:hover{border-color:#8f8a72}.kS.sel{outline:2px solid #e2c87a;outline-offset:-2px}
.kS.full{grid-column:1/-1}.kS.tall{min-height:96px}
.kS .lb{position:absolute;left:5px;top:3px;font:8px 'Press Start 2P',monospace;color:#8f8a72;letter-spacing:.5px}
.kS .nm{position:absolute;left:5px;bottom:3px;right:5px;font:16px 'VT323',monospace;color:#e8e2cc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:1px 1px 0 #000}
.kS .rt{position:absolute;right:5px;top:3px;font:15px 'VT323',monospace;color:#c8b45a}
.kS img{max-width:88%;max-height:64%;image-rendering:auto;filter:drop-shadow(2px 3px 2px rgba(0,0,0,.7));margin-top:4px}
.kS .em{font:9px 'Press Start 2P',monospace;color:#4f5042}
.kS.no{border-color:#7a3a2a;background:repeating-linear-gradient(45deg,#1c1512 0 8px,#201713 8px 16px)}.kS.no .em{color:#c2614d}
.kS.small{min-height:58px}
.kRow{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;grid-column:1/-1}
.kBag{display:grid;grid-template-columns:repeat(6,1fr);grid-auto-rows:66px;grid-auto-flow:dense;gap:3px}
.kBag .kS{min-height:0}.kBag .w2{grid-column:span 2}
.kBag .kS.empty{cursor:default;opacity:.55}.kBag .kS.empty:hover{border-color:#4a4b3e}
.kPk{display:flex;flex-wrap:wrap;gap:5px;margin-top:6px}
.kPk span{background:#1b1c17;border:1px solid #3b3c33;padding:1px 6px 0;color:#c9c3aa;display:flex;align-items:center;gap:4px}.kPk img{height:18px}
.kDet{display:grid;grid-template-columns:150px 1fr;gap:10px;margin-top:8px;min-height:120px}
.kDet .pic{background:#10110d;border:1px solid #3b3c33;display:flex;align-items:center;justify-content:center;min-height:90px}.kDet .pic img{max-width:92%;max-height:80px}
.kDet .dn{font:11px 'Press Start 2P',monospace;color:#e2c87a;line-height:1.4}.kDet .ds{color:#a8a38c;line-height:1.05;margin:2px 0 4px}.kDet .dq{color:#c9c3aa;line-height:1.05;font-style:italic}
.kBar{display:grid;grid-template-columns:96px 1fr;align-items:center;gap:6px;font:8px 'Press Start 2P',monospace;color:#8f8a72;margin:3px 0}
.kBar i{height:7px;background:#23241e;border:1px solid #3b3c33;position:relative;display:block}.kBar b{position:absolute;inset:0 auto 0 0;background:linear-gradient(90deg,#8a9a4a,#c8c45a)}
.kAct{margin-top:6px;display:flex;gap:6px;flex-wrap:wrap}
.kAct button{font:9px 'Press Start 2P',monospace;background:#4a5a2a;color:#f2ead8;border:1px solid #8a9a4a;padding:8px 10px;cursor:pointer}.kAct button:hover{background:#5a6c34}.kAct button.off{background:#5a2a1e;border-color:#a2513a}
.kAct button:disabled{opacity:.4;cursor:default}
.kMsg{color:#e2c87a;min-height:18px}
.kFoot{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;color:#7f7a64;margin-top:6px;border-top:1px solid #3c3d32;padding-top:5px}
`;

export function createKitScreen(api) {
  const { el, state, WD, CAL, ARMOUR, HELMET, NADES, GEAR_X, MODS, PLATE, WDESC } = api;
  if (!document.getElementById('kitCss')) { const s = document.createElement('style'); s.id = 'kitCss'; s.textContent = CSS; document.head.appendChild(s); }
  let open = false, mode = 'inv', sel = null, msg = '';
  const L = () => state.loadout;
  const isGun = (id) => !!(WD[id] && !WD[id].melee);
  const pic = (id) => {
    if (id === 'helmet') return flatIcon('helmet');
    if (ARMOUR[id]) return flatIcon(id);
    if (WD[id]) return (id === 'maboota' && flatIcon('maboota')) || gunIcon(id, api.meshFor, api.iconKey(id)) || flatIcon('ammo');
    return flatIcon(id);
  };
  const nameOf = (id) => (id === 'helmet' ? HELMET.name : ARMOUR[id] ? ARMOUR[id].name : WD[id] ? WD[id].name : id.toUpperCase());
  const span = (id) => (isGun(id) && api.slotOf(id) === 1) || ARMOUR[id] || (WD[id] && WD[id].melee && ['katana', 'machete', 'bat'].includes(id)) ? 2 : 1;

  // what is worn right now: from the live raid when on a mission, else the loadout
  function worn() {
    const lv = api.live(), l = L();
    if (lv) return { guns: lv.guns, melee: lv.melee, arm: lv.armT, plates: lv.plates, helm: lv.helmWorn, helmLeft: lv.helm, live: true };
    return { guns: l.guns, melee: l.melee, arm: api.armourOf(l), plates: l.vest | 0, helm: !!l.helmet, helmLeft: l.helmet ? HELMET.hits : 0, live: false };
  }
  // the selected thing: { where: 'slot', k } or { where: 'bag', i }
  function itemOf(s, w) {
    if (!s) return null;
    if (s.where === 'bag') { const it = state.stash[s.i]; return it ? { ...it, bag: true } : null; }
    if (s.k === 'pistol' || s.k === 'main') { const g = w.guns[s.k === 'pistol' ? 0 : 1]; return g ? { id: g.id, ammo: g.ammo } : null; }
    if (s.k === 'melee') return w.melee ? { id: w.melee } : { id: 'maboota' };
    if (s.k === 'armour') return w.arm ? { id: w.arm, ammo: w.plates } : null;
    if (s.k === 'helmet') return w.helm ? { id: 'helmet' } : null;
    return null;
  }
  const bars = (id) => (api.gunStats(id) || []).map(([n, v]) => `<div class="kBar"><span>${n}</span><i><b style="width:${Math.round(v * 100)}%"></b></i></div>`).join('');
  function detail(w) {
    const it = itemOf(sel, w);
    if (!it) return `<div class="kDet"><div class="pic"></div><div><div class="dn">${sel && sel.where === 'slot' ? 'EMPTY SLOT' : 'RUGZAK'}</div><div class="ds">${sel && sel.k === 'armour' ? 'No body armour: every bullet goes straight into Eddy. The Russian sells a kevlar vest and a plate carrier.' : sel && sel.k === 'helmet' ? 'No helmet. The Russian has a ballistic helmet: it stops the first hit of every mission.' : sel && sel.where === 'slot' ? 'Pick something from the rugzak to put here.' : 'Click a piece to look at it. Double-click to put it on or take it off.'}</div></div></div>`;
    const id = it.id, w0 = WD[id];
    let sub = '', stats = '', quote = WDESC[id] || '';
    if (id === 'helmet') { sub = `HELMET · STOPS THE FIRST HIT OF EVERY MISSION${w.live && sel.where === 'slot' ? (w.helmLeft ? ' · INTACT' : ' · DENTED') : ''}`; quote = 'Soviet steel, Kevlar inside. Your head will thank you. Your hair, not.'; }
    else if (ARMOUR[id]) { const A = ARMOUR[id]; sub = `BODY ARMOUR · ${id === 'carrier' ? `${it.ammo | 0}/${A.plates} CERAMIC PLATES` : `${(it.ammo | 0) > 0 ? 'WHOLE' : 'SHOT THROUGH'} · STOPS 1 HIT`}${A.spd ? ' · A LITTLE SLOWER' : ''}`; quote = id === 'carrier' ? 'Each plate stops one bullet. Spare plates go in with H on a mission.' : 'Soft kevlar. The Russian repairs it.'; }
    else if (w0) {
      const slot = w0.melee ? 'MELEE · SLOT 1' : api.slotOf(id) === 0 ? 'PISTOL · SLOT 2' : 'MAIN GUN · SLOT 3';
      sub = slot + (w0.cal ? ' · ' + CAL[w0.cal].name : '') + (w0.melee ? '' : ` · LOADED ${it.ammo | 0}/${w0.mag}`) + (w0.cal ? ` · POCKET ${state.pool[w0.cal] | 0}` : '');
      stats = bars(id);
      const mods = Object.keys(MODS).filter((m) => api.hasMod(m) && (MODS[m].gun === id || (MODS[m].also || []).includes(id) || (!MODS[m].gun && !w0.melee)));
      if (mods.length) sub += ' · ' + mods.map((m) => MODS[m].name).join(', ');
    }
    let act = '';
    if (!w.live) {
      if (sel.where === 'bag') act = `<button data-kact="equip">${id === 'helmet' ? 'PUT ON' : ARMOUR[id] ? 'WEAR' : 'EQUIP'}</button>`;
      else if (sel.k !== 'melee' || w.melee) act = `<button class="off" data-kact="unequip" ${state.stash.length >= api.cap ? 'disabled' : ''}>${state.stash.length >= api.cap ? 'RUGZAK FULL' : 'INTO THE RUGZAK'}</button>`;
    }
    return `<div class="kDet"><div class="pic">${pic(id) ? `<img src="${pic(id)}">` : ''}</div><div><div class="dn">${nameOf(id)}</div><div class="ds">${sub}</div>${stats}${quote ? `<div class="dq">"${quote}"</div>` : ''}${act ? `<div class="kAct">${act}</div>` : ''}</div></div>`;
  }
  function slot(k, label, it, cls, extra) {
    const s = sel && sel.where === 'slot' && sel.k === k ? ' sel' : '';
    if (!it) return `<div class="kS ${cls || ''}${k === 'armour' ? ' no' : ''}${s}" data-ksel="s:${k}"><span class="lb">${label}</span><span class="em">${k === 'armour' ? 'NO BODY ARMOUR' : 'EMPTY'}</span></div>`;
    return `<div class="kS ${cls || ''}${s}" data-ksel="s:${k}"><span class="lb">${label}</span>${extra ? `<span class="rt">${extra}</span>` : ''}${pic(it.id) ? `<img src="${pic(it.id)}">` : ''}<span class="nm">${nameOf(it.id)}</span></div>`;
  }
  function render() {
    const w = worn(), l = L(), st = state.stash;
    const pist = w.guns[0], main = w.guns[1];
    const armA = w.arm && ARMOUR[w.arm];
    const pips = (w.helm ? `<i class="h${w.helmLeft ? '' : ''}" title="helmet" style="${w.helmLeft ? '' : 'opacity:.35'}"></i>` : '') + (armA ? Array.from({ length: armA.plates }, (_, i) => `<i class="${i < w.plates ? 'on' : ''}"></i>`).join('') : '');
    const hits = (w.helmLeft ? 1 : 0) + (armA ? w.plates : 0);
    let eq = '';
    eq += slot('helmet', 'HELMET', w.helm ? { id: 'helmet' } : null, 'full small', w.helm ? (w.live ? (w.helmLeft ? 'INTACT' : 'DENTED') : '+1') : '');
    eq += slot('armour', 'BODY ARMOUR', w.arm ? { id: w.arm } : null, 'full tall', armA ? `${w.plates}/${armA.plates}` : '');
    eq += slot('pistol', 'PISTOL · 2', pist, '', pist ? `${pist.ammo | 0}/${WD[pist.id].mag}` : '');
    eq += slot('melee', 'MELEE · 1', w.melee ? { id: w.melee } : { id: 'maboota' }, '', w.melee ? '+ MABOOTA' : '');
    eq += slot('main', 'MAIN GUN · 3', main, 'full', main ? `${main.ammo | 0}/${WD[main.id].mag}` : '');
    const sm = (k, label, n, url) => `<div class="kS small" title="${label}"><span class="lb">${label}</span>${n ? `<span class="rt">×${n}</span>` : ''}${n && url ? `<img src="${url}" style="max-height:52%">` : '<span class="em">—</span>'}</div>`;
    eq += `<div class="kRow">${Object.keys(NADES).map((k) => sm(k, { flash: 'FLASH', smoke: 'SMOKE', he: 'HE' }[k] || k.toUpperCase(), state.nades[k] | 0, flatIcon(k))).join('')}${sm('nvg', 'NVG', state.gear.nvg ? 1 : 0, flatIcon('nvg'))}${sm('plate', 'PLATES', state.spares | 0, flatIcon('plate'))}</div>`;
    // the rugzak: items in order, long ones two cells wide, then the empty cells
    let bag = '', used = 0;
    st.forEach((it, i) => { const sp = span(it.id); used += sp; const s = sel && sel.where === 'bag' && sel.i === i ? ' sel' : '';
      bag += `<div class="kS${sp > 1 ? ' w2' : ''}${s}" data-ksel="b:${i}">${pic(it.id) ? `<img src="${pic(it.id)}">` : ''}<span class="nm">${nameOf(it.id)}</span>${isGun(it.id) ? `<span class="rt">${it.ammo | 0}</span>` : ARMOUR[it.id] && ARMOUR[it.id].plates > 1 ? `<span class="rt">${it.ammo | 0}/${ARMOUR[it.id].plates}</span>` : ''}</div>`; });
    for (let i = used; i < 18; i++) bag += '<div class="kS empty"></div>';
    const pockets = Object.keys(CAL).filter((c) => state.pool[c]).map((c) => `<span><img src="${flatIcon(c === '12ga' ? 'shells' : 'ammo')}">${CAL[c].name} ${state.pool[c]}/${api.capOf(c)}</span>`).join('');
    const other = api.extras().map((x) => `<span title="${x.desc.replace(/"/g, '&quot;')}">${x.icon && flatIcon(x.icon) ? `<img src="${flatIcon(x.icon)}">` : ''}${x.name}${x.n > 1 ? ' ×' + x.n : ''}</span>`).join('');
    const touch = api.inputMode() === 'touch';
    el.innerHTML = `<div class="box">
      <div class="kHead"><div><h2>${mode === 'kluis' ? 'DE KLUIS · INVENTORY' : 'INVENTORY'}</h2><span class="who">Eddy de Kruidenmeester Jr.</span> · <span class="wal">W ${(state.money || 0).toLocaleString('nl-NL')}</span></div>
        <div class="kArm">ARMOUR ${pips || '<span style="color:#c2614d">NONE</span>'} <span style="margin-left:6px">${hits ? `STOPS ${hits} HIT${hits > 1 ? 'S' : ''}` : ''}</span></div></div>
      <div class="kCols">
        <div class="kPan"><div class="t">EQUIPMENT${w.live ? ' · ON A RAID' : ''}</div><div class="kEq">${eq}</div></div>
        <div class="kPan"><div class="t">RUGZAK · ${st.length}/${api.cap}</div><div class="kBag">${bag}</div>
          <div class="kPk">${pockets || '<span>No rounds in your pockets</span>'}${other}</div>
          ${detail(w)}<div class="kMsg">${msg}</div></div>
      </div>
      <div class="kFoot"><span>${w.live ? 'On a raid you fight with what you brought. Swap at home, in the street, anywhere else.' : 'One pistol, one main gun. Double-click a piece to swap it in: what was there goes into the rugzak.'}</span><span data-close style="cursor:pointer">${touch ? '✕ tap here or outside to close' : '[Esc] / [I] close'}</span></div></div>`;
    el.classList.add('stk');
  }
  function act(a) {
    if (api.live()) return;
    msg = '';
    if (a === 'equip' && sel && sel.where === 'bag') { const it = state.stash[sel.i]; if (!it) return; const r = api.equip(sel.i); if (r) msg = r; else { sel = { where: 'slot', k: kOf(it.id) }; api.beep(520, 0.05, 'square', 0.03); } }
    else if (a === 'unequip' && sel && sel.where === 'slot') { const r = api.unequip(sel.k); if (r) msg = r; else { sel = { where: 'bag', i: state.stash.length - 1 }; api.beep(420, 0.05, 'square', 0.03); } }
    api.changed(); render();
  }
  const kOf = (id) => (id === 'helmet' ? 'helmet' : ARMOUR[id] ? 'armour' : WD[id] && WD[id].melee ? 'melee' : api.slotOf(id) === 0 ? 'pistol' : 'main');
  el.addEventListener('click', (e) => {
    if (!open) return;
    const b = e.target.closest('[data-kact]'); if (b && !b.disabled) { act(b.dataset.kact); return; }
    const s = e.target.closest('[data-ksel]'); if (!s) return;
    const [w, k] = s.dataset.ksel.split(':'); sel = w === 's' ? { where: 'slot', k } : { where: 'bag', i: +k }; msg = ''; render();
  });
  el.addEventListener('dblclick', (e) => {
    if (!open) return; const s = e.target.closest('[data-ksel]'); if (!s) return;
    const [w, k] = s.dataset.ksel.split(':'); sel = w === 's' ? { where: 'slot', k } : { where: 'bag', i: +k }; act(w === 's' ? 'unequip' : 'equip');
  });
  return {
    open(m = 'inv', note) { mode = m; msg = note || ''; open = true; if (!sel) sel = { where: 'slot', k: 'main' }; render(); el.style.display = 'flex'; },
    close() { open = false; el.style.display = 'none'; el.classList.remove('stk'); },
    refresh() { if (open) render(); },
    get isOpen() { return open; },
  };
}
