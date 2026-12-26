// De Grote Kraak: Eddy's Naknikim inside the job (js/mission.js runs it, js/kraak.js plans it). Two of them, each at a post. Z and X (or
// their buttons on a screen) call them; how often depends on their stars and mood (callsOf). They stand still on purpose: helpers who
// follow you get stuck in doorways.
//   uitkijk      whistles: the guard nearest to Eddy walks to the sound
//   stoppenkast  the lights go out for 20 seconds
//   sjouwer      comes to Eddy, takes the bag and up to a bagful of crates lying near him, and carries it all to the van. He wears a yellow
//                vest: nobody stops a small man carrying boxes
//   chauffeur    sits in the Oofmobiel and moves it to the other door. He always gets home
// The alarm: the politie is there in POLITIE seconds. Whoever is still at his post by then stays behind (a week at the police station).
export const POSTS = {
  uitkijk: { name: 'Uitkijk', call: 'WHISTLE', text: 'Whistles. The guard nearest to you walks to the sound.', at: 'on a crate at the far end of the hall' },
  stoppenkast: { name: 'Stoppenkast', call: 'LIGHTS OUT', text: 'Lights out for 20 seconds.', at: 'at the fuse box, left in the hall' },
  sjouwer: { name: 'Sjouwer', call: 'CARRY', text: 'Comes to you and carries two bags to the van: yours, and the crates lying near you.', gold: 'Comes to you and carries two gold bars to the van, one on each shoulder.', at: 'in reception, by the front door' },
  chauffeur: { name: 'Chauffeur', call: 'MOVE THE VAN', text: 'Drives the van to the other door. He is always home safe.', at: 'behind the wheel' },
};
export const POLITIE = 75, DARK = 20, politieIn = (h) => (h && h.pol) || (h && h.gold ? 110 : POLITIE); // the bank: slow feet, and the chase comes after. The museum: the police station is round the corner (js/kraak.js JOBS pol)
// how often he can be called: one at 1-2 stars, two at 3-4, three at 5; one less in a bad mood
export const callsOf = (m) => Math.max(0, (m.skill >= 5 ? 3 : m.skill >= 3 ? 2 : 1) - (m.mood < 30 ? 1 : 0));

export function createPosts(a) { // a: what js/mission.js lends out
  const { THREE, player, HS, popup, toast, say, beep, sfx, banner } = a;
  let H = null, men = [], darkT = 0, pol = 0, vanAt = 0, vanMove = null, warned = 0;
  const v0 = new THREE.Vector3(), near = (p, r) => Math.hypot(p.x - player.position.x, p.z - player.position.z) < r;
  const el = document.createElement('div'); el.id = 'krCalls'; el.style.cssText = 'position:fixed;z-index:7;display:none;gap:8px;pointer-events:none';
  { const st = document.createElement('style'); st.textContent = 'body:not(.touch) #krCalls{left:50%;transform:translateX(-50%);bottom:24px}#krCalls button{pointer-events:auto;font:9px "Press Start 2P",monospace;line-height:1.5;color:#fff;background:rgba(24,34,26,.86);border:2px solid #8ad84a;border-radius:8px;padding:7px 10px;min-height:44px;text-align:center;cursor:pointer;touch-action:manipulation}#krCalls button.off{border-color:#555;color:#999}#krCalls button.left{border-color:#ff5a40}#krCalls b{color:#8ad84a;font-weight:400}#krCalls .off b{color:#999}body.touch #krCalls{left:auto;transform:none;top:auto}body.touch #krCalls button{min-height:54px}'; document.head.appendChild(st); }
  document.body.appendChild(el);
  el.addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-kr]'); if (!b) return; e.preventDefault(); e.stopPropagation(); call(+b.dataset.kr); });
  const spotOf = (p) => { const L = a.LV().posts[p]; return L ? a.at(L[0], L[1]) : null; };
  function clear() { for (const m of men) if (m.g) a.root().remove(m.g); men = []; H = null; darkT = pol = 0; vanMove = null; warned = 0; el.style.display = 'none'; el._h = ''; }
  function setup(heist) {
    clear(); const LV = a.LV(); if (LV.van.park2) { vanAt = 0; a.vanSolid(LV.van.solid[0], LV.van.solid[1]); }
    if (!heist || heist.kind !== 'kraak') return; H = heist;
    men = (H.crew || []).map((c) => {
      const m = { ...c, left: c.calls, state: c.post === 'chauffeur' ? 'in' : 'post', g: null, load: [], path: null, pt: 0 }, at = spotOf(c.post);
      if (at) { const g = a.makeNaknik(); g.position.copy(at); g.rotation.y = LV.posts[c.post][2]; a.root().add(g); m.g = g; m.home = at.clone();
        if (c.post === 'sjouwer' && g.userData.body) { const vest = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.42, 0.36), new THREE.MeshLambertMaterial({ color: 0xe8e020, emissive: 0x3a3800 })); vest.position.y = 1.12; g.userData.body.add(vest); }
        m.box = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 0.45), a.crateM); m.box.position.set(0, 0.95, 0.42); m.box.visible = false; g.add(m.box); }
      return m; });
  }
  const word = (n) => { const w = a.LV().lootWord || ['crate', 'crates']; return w[n === 1 ? 0 : 1]; };
  const live = () => !!H && a.active();
  function call(i) {
    const m = men[i]; if (!live() || !m || a.dead() || a.arriving()) return false;
    if (m.state === 'gone') { popup(player.position, `${m.name.toUpperCase()} IS OUT`, '#c9ae86'); return false; }
    if (m.left <= 0) { popup(player.position, `${m.name.toUpperCase()}: NO MORE TONIGHT`, '#c9ae86'); return false; }
    if (!DO[m.post](m)) return false;
    m.left--; html(true); return true;
  }
  const DO = {
    uitkijk(m) {
      const e = a.nearestGuard(player.position); if (!e) { popup(player.position, 'NOBODY TO WHISTLE AT', '#c9ae86'); return false; }
      beep(1900, 0.12, 'sine', 0.05); setTimeout(() => beep(2500, 0.2, 'sine', 0.05), 130); say(m.g.userData.bubble, 'Fuiiiit!', '#8ad84a');
      const f = e.userData.foe; f.state = 'search'; f.sx = m.home.x - 1; f.sz = m.home.z; f.searchT = -5; f.path = null; popup(e.position, 'HUH?', '#ffd36b', true); say(e.userData.bubble, 'Wie fluit daar?', '#ffb36b'); popup(player.position, `${m.name.toUpperCase()} WHISTLES`, '#8ad84a', true); return true; },
    stoppenkast(m) {
      if (HS.dark) { popup(player.position, 'ALREADY DARK', '#c9ae86'); return false; }
      HS.dark = true; a.setPower(true); darkT = DARK; beep(160, 0.18, 'sawtooth', 0.05); beep(90, 0.3, 'square', 0.03); popup(player.position, `LIGHTS OUT · ${DARK} S`, '#9fb0d8', true); say(m.g.userData.bubble, 'Klik.', '#8ad84a'); return true; },
    sjouwer(m) {
      if (m.state !== 'post') { popup(player.position, `${m.name.toUpperCase()} IS ALREADY WALKING`, '#c9ae86'); return false; }
      if (!HS.bag.length && !a.cratesNear(player.position, 6).length) { popup(player.position, 'NOTHING TO CARRY HERE', '#c9ae86'); return false; }
      m.state = 'come'; m.to = player.position.clone(); m.path = null; say(m.g.userData.bubble, 'Kom eraan, baas!', '#8ad84a'); popup(player.position, `${m.name.toUpperCase()} IS COMING`, '#8ad84a', true); return true; },
    chauffeur(m) {
      if (!H.plan) { popup(player.position, 'THE OTHER DOOR IS SHUT', '#c9ae86', true); toast('THE SHUTTER IS DOWN', 'Without the floor plan there is no second way out.', 2.6); return false; }
      if (vanMove) return false; vanMove = { t: 0, from: a.van().position.x }; vanAt = 1 - vanAt; beep(70, 1.6, 'sawtooth', 0.04); popup(player.position, `${m.name.toUpperCase()} MOVES THE VAN ${vanAt ? 'TO THE DOCK DOOR' : 'BACK TO THE FRONT DOOR'}`, '#8ad84a', true); return true; },
  };
  // walks m to a spot (guards and carts are walked round); true once he is there
  function walk(m, to, v, dt) {
    const p = m.g.position, out = to.z > 0, goal = out ? v0.set(to.x, 0, -0.6) : to; m.pt -= dt;
    if (out && p.z > -1.1) { m.path = [to]; } else if (!m.path || !m.path.length || m.pt <= 0) { m.pt = 0.6; m.path = a.path(p, goal) || [goal.clone()]; }
    const t = m.path[0]; if (!t) return true; const dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz);
    if (d < 0.35) { m.path.shift(); if (!m.path.length && Math.hypot(to.x - p.x, to.z - p.z) < 1.4) return true; }
    else { const s = Math.min(d, v * dt); p.x += dx / d * s; p.z += dz / d * s; m.g.rotation.y = Math.atan2(dx, dz); }
    a.animate(m.g, v, dt); return Math.hypot(to.x - p.x, to.z - p.z) < 1.2;
  }
  function tick(dt) {
    if (!live()) { if (el.style.display !== 'none') el.style.display = 'none'; return; }
    if (vanMove) { const u = Math.min(1, (vanMove.t += dt) / 1.6), k = u * u * (3 - 2 * u), P2 = a.LV().van, x1 = a.at(vanAt ? P2.park2[0] : P2.park[0], 0).x; a.van().position.x = vanMove.from + (x1 - vanMove.from) * k; const s = vanAt ? [P2.park2[1], P2.park2[2]] : P2.solid; a.vanSolid(s[0], s[1]); if (u >= 1) vanMove = null; }
    if (darkT > 0 && (darkT -= dt) <= 0 && HS.dark) { HS.dark = false; a.setPower(false); popup(player.position, 'THE LIGHTS ARE BACK', '#ffe27a', true); }
    if (HS.loud) { if (!pol) { pol = politieIn(H); const n = inside().length; banner('ALARM!', n ? `The politie is here in ${politieIn(H)} seconds. ${inside().map((m) => m.name).join(' and ')} ${n > 1 ? 'are' : 'is'} still at ${n > 1 ? 'their posts' : 'the post'}: ${a.LV().clamp ? `the small paintings are clamped to the wall now, so fetch ${n > 1 ? 'them' : 'your Naknik'} and go.` : `fetch ${n > 1 ? 'them' : 'your Naknik'}, or carry one more bag.`}` : `The politie is here in ${politieIn(H)} seconds. ${a.LV().clamp ? 'Steel clamps hold the small paintings to the wall.' : 'Grab what you can.'}`, 4.5); }
      else if (pol > 0 && !a.dead()) { const p0 = pol; pol -= dt; if (pol < 10.5 && Math.ceil(p0) !== Math.ceil(pol)) beep(880, 0.06, 'square', 0.03); if (pol <= 0) { pol = -1; a.bust(); return; } } }
    for (const m of men) { if (!m.g) continue;
      if (m.state === 'come') { if (near(m.g.position, 6)) m.to.copy(player.position); if (walk(m, m.to, 4.2, dt)) { const got = a.takeFor(m.to); if (got.length) { m.load = got; m.box.visible = true; m.state = 'carry'; popup(m.g.position, `+${got.length} · TO THE VAN`, '#ffd23a', true); sfx('pick'); } else { m.state = 'back'; m.left++; say(m.g.userData.bubble, 'Niks te sjouwen, baas.', '#8ad84a'); } m.path = null; } }
      else if (m.state === 'carry' || m.state === 'flee') { if (walk(m, v0.copy(a.van().position).setZ(3.2).clone(), m.state === 'flee' ? 4.6 : 3.4, dt)) { if (m.load.length) { HS.banked.push(...m.load); toast('IN THE VAN', `${m.name} put ${m.load.length} ${word(m.load.length)} in the Oofmobiel.`, 2.2); m.load = []; m.box.visible = false; } m.path = null;
        if (m.state === 'flee' || HS.loud) { m.state = 'gone'; m.g.visible = false; popup(a.van().position, `${m.name.toUpperCase()} IS IN THE VAN`, '#8ad84a', true); } else m.state = 'back'; } }
      else if (m.state === 'back') { if (walk(m, m.home, 3.4, dt)) { m.state = 'post'; m.path = null; m.g.position.copy(m.home); m.g.rotation.y = a.LV().posts[m.post][2]; } }
      else if (m.state === 'post') { a.animate(m.g, 0, dt); if (HS.loud && Math.random() < dt * 0.25) say(m.g.userData.bubble, ['Baas?', 'Baas! De bel gaat!', 'Gaan we nog?', 'Ik wil niet naar het bureau.'][Math.floor(Math.random() * 4)], '#ff7a1a'); } }
    html();
  }
  const inside = () => men.filter((m) => m.g && m.state !== 'gone' && m.state !== 'flee' && !(HS.loud && m.state === 'carry')); // one on his way to the van makes it
  const fetch = () => { if (!live() || !HS.loud || a.dead() || a.arriving()) return null; let b = null, bd = 1.7; for (const m of men) if (m.g && (m.state === 'post' || m.state === 'back' || m.state === 'come')) { const d = Math.hypot(m.g.position.x - player.position.x, m.g.position.z - player.position.z); if (d < bd) { bd = d; b = m; } } return b; };
  function send(m) { m.state = 'flee'; m.path = null; say(m.g.userData.bubble, 'Rennen!', '#8ad84a'); popup(m.g.position, `${m.name.toUpperCase()} RUNS FOR THE VAN`, '#8ad84a', true); sfx('pick'); html(true); }
  // the van's last press: true = go. With someone still in there it warns once
  function leaveOK() { const n = HS.loud && !HS.died ? inside() : []; if (!n.length || performance.now() - warned < 6000) return true; warned = performance.now(); banner(`${n.map((m) => m.name.toUpperCase()).join(' AND ')} ${n.length > 1 ? 'ARE' : 'IS'} STILL INSIDE`, 'Press again to drive off without them. A week at the police station.', 3.2); beep(220, 0.2, 'square', 0.04); return false; }
  const result = () => { const all = !HS.loud && !HS.died, inn = inside(); return men.map((m) => ({ name: m.name, post: m.post, out: !m.g || all || !inn.includes(m) })); }; // nobody saw anything: they stroll out behind you
  function html(force) {
    const on = live() && !a.arriving() && !a.dead(); el.style.display = on ? 'flex' : 'none'; if (!on) return;
    const h = men.map((m, i) => `<button data-kr="${i}" class="${m.state === 'gone' || m.left <= 0 ? 'off' : ''}${HS.loud && inside().includes(m) ? ' left' : ''}"><b>${document.body.classList.contains('touch') ? '' : `[${a.key(i)}] `}${POSTS[m.post].call}</b><br>${m.name} · ${m.state === 'gone' || (HS.loud && m.post === 'chauffeur' && m.left <= 0) ? 'in the van' : HS.loud && inside().includes(m) ? 'still inside!' : `${m.left}×`}</button>`).join('');
    if (force || h !== el._h) { el._h = h; el.innerHTML = h; }
  }
  const line = () => { if (!H) return ''; if (HS.loud) return pol > 0 ? `POLITIE IN ${Math.ceil(pol)} S` : 'POLITIE!'; return `${(a.LV().lootWord || ['', '', 'SAFFRON'])[2]} ${HS.banked.filter((x) => x === 'crate').length}/${H.lootN} IN THE VAN${darkT > 0 ? ` · DARK ${Math.ceil(darkT)} S` : ''}`; };
  return { setup, clear, tick, call, fetch, send, leaveOK, result, line, inside, get men() { return men; }, get on() { return !!H; }, get pol() { return pol; }, set pol(v) { pol = v; } };
}
