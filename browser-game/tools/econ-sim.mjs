// Economy balance check: reads the real numbers from js/economy.js and reports, for the end of District 1, what each
// grade earns per client and per blend, whether the biggest news swing (NEWS_MAX) changes a choice, and the daily trade profit against the
// rules before 2026-12-06 (spice / SPICE_COST, everyone paying 0.6 + 0.15 x stars, news moving every grade). Now Lampas ignores the news but never costs more than Standaard.
//   node tools/econ-sim.mjs            (from browser-game/)
// Assumptions (edit below): every client at trust 80, turf joints at control 70, all orders filled, no events or haggling.
// A half-and-half mix (e.g. lampas+std) is what the Mengkamer's "Spread evenly" grade setting makes; Cheapest/Best first use up one grade at a time.
// Not covered: a different grade per spice (e.g. Lampas komijn only), which the player can also stock.
import { INGREDIENTS, GRADES, BLENDS, CLIENTS, SPICE_COST, qualityPay, NEWS_MIN, NEWS_MAX } from '../js/economy.js';

const CONTROL = 70, OWNED = ['schmatzel', 'spekbuurt', 'kroketkade', 'uitjesbuurt', 'bram'];
const OPEN_BLENDS = ['kip', 'lams', 'slager']; // open by the end of District 1 (kebab comes with Act 2: Uitjesbuurt takes Kip)
const NOT_TURF = ['schmatzel', 'bram'];
const base = Object.fromEntries(INGREDIENTS.map((g) => [g.id, g]));
const grade = Object.fromEntries(GRADES.map((g) => [g.id, g]));
const RULES = {
  now: { name: 'current rules', cost: (id) => base[id].base, pay: (kind, q) => qualityPay(kind, q), news: (g) => grade[g].news !== false },
  old: { name: 'before 2026-12-06', cost: (id) => (base[id].fixedBase ? base[id].base : base[id].base / SPICE_COST), pay: (kind, q) => 0.6 + 0.15 * q, news: () => true },
};
const blendOf = (c) => (OPEN_BLENDS.includes(c.blend) ? c.blend : c.alt);
const clients = CLIENTS.filter((c) => OWNED.includes(c.id)).map((c) => ({ ...c, b: blendOf(c) }));
const ctl = (c) => (NOT_TURF.includes(c.id) ? 1.1 : 0.5 + 0.7 * CONTROL / 100);
const costKg = (R, b, mixGrades, spike = {}) => Object.entries(BLENDS.find((x) => x.id === b).mix).reduce((a, [id, w]) => a + w / 10 * R.cost(id) * mixGrades.reduce((s, [g, f]) => s + f * (R.news(g) ? grade[g].mult * (spike[id] || 1) : Math.min(grade[g].mult, spike[id] || 1)), 0), 0);
const payKg = (R, c, q) => { const v = BLENDS.find((x) => x.id === c.b).value * R.pay(c.kind, q) * ctl(c); return q < c.minQ && c.kind !== 'loyal' ? v / 2 : v; };
const MIXES = { lampas: [['lampas', 1]], 'lampas+std': [['lampas', 0.5], ['std', 0.5]], std: [['std', 1]], 'std+bio': [['std', 0.5], ['bio', 0.5]], bio: [['bio', 1]] };
const qOf = (m) => m.reduce((a, [g, f]) => a + grade[g].stars * f, 0);

function blendChoices(R, open, spike) { // one quality per blend, shared by its clients
  const out = {};
  for (const b of new Set(clients.map((c) => c.b))) {
    const cs = clients.filter((c) => c.b === b), rows = [];
    for (const [name, m] of Object.entries(MIXES)) {
      if (!m.every(([g]) => open.includes(g))) continue;
      const q = qOf(m), cost = costKg(R, b, m, spike);
      rows.push([name, cs.reduce((a, c) => a + (payKg(R, c, q) - cost) * c.kg, 0)]);
    }
    rows.sort((x, y) => y[1] - x[1]); out[b] = { best: rows[0], rows, who: cs.map((c) => c.kind).join('+') };
  }
  return out;
}
const W = (n) => 'W ' + Math.round(n).toLocaleString('nl-NL');
for (const open of [['lampas', 'std'], ['lampas', 'std', 'bio']]) {
  console.log(`\n=== grades open: ${open.join(', ')}  (${open.includes('bio') ? 'after Act 1' : 'District 1'})`);
  const profit = {};
  for (const R of [RULES.old, RULES.now]) {
    const ch = blendChoices(R, open);
    console.log(`\n${R.name}`);
    for (const [b, x] of Object.entries(ch)) console.log(`  ${b.padEnd(7)} (${x.who}) ${x.rows.map(([n, p]) => `${n} ${W(p)}`).join(' | ')}  -> ${x.best[0]}`);
    profit[R.name] = Object.values(ch).reduce((a, x) => a + x.best[1], 0);
    const flips = [];
    for (const sp of Object.keys(base)) for (const f of [1 + NEWS_MAX, 1 - NEWS_MAX]) { const s = blendChoices(R, open, { [sp]: f }); for (const b in s) if (s[b].best[0] !== ch[b].best[0]) flips.push(`${sp} ${f > 1 ? '+' : '-'}${Math.round(NEWS_MAX * 100)}%: ${b} -> ${s[b].best[0]}`); }
    let least = null; // the smallest one-spice swing that changes a blend's best mix (news runs NEWS_MIN-NEWS_MAX)
    for (let f = 0.05; f <= 0.9 && !least; f += 0.05) for (const sp of Object.keys(base)) for (const m of [1 + f, 1 - f]) { if (least) break; const s = blendChoices(R, open, { [sp]: m }); for (const b in s) if (!least && s[b].best[0] !== ch[b].best[0]) least = `${sp} ${m > 1 ? '+' : '-'}${Math.round(f * 100)}%: ${b} -> ${s[b].best[0]}`; }
    console.log(`  smallest one-spice swing that flips a mix: ${least || 'none up to 90%'}`);
    const perClient = new Set(clients.map((c) => open.map((g) => [g, payKg(R, c, grade[g].stars) - costKg(R, c.b, [[g, 1]])]).sort((a, b) => b[1] - a[1])[0][0]));
    console.log(`  best grade per client: ${[...perClient].join(', ')} · best mix per blend: ${[...new Set(Object.values(ch).map((x) => x.best[0]))].join(', ')} · the biggest news swing (${Math.round(NEWS_MAX * 100)}%) flips: ${flips.length ? flips.join('; ') : 'nothing'}`);
  }
  const [a, b] = Object.values(profit); console.log(`\n  daily trade profit (best choices, all orders filled): ${W(a)} before, ${W(b)} now (${((b / a - 1) * 100).toFixed(0)}%)`);
}
