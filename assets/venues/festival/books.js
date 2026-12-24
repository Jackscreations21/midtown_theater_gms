// WHAT A FESTIVAL BRINGS AND COSTS. Pure: from the date, since when it is his, and what he moved or added. Days with no festival are nought (but the storeroom on the 1st of a month and the day he pays to move or add one).
//   const B = makeBooks(data);  B.takings('2027-04-24', since, choices, { t }) → { open, visitors, income, cost, net, lines }   lines: [[name, why, [[what, dollars in (or out, below nought)] …]] …], as the ledger takes them
import { makeCalendar, isDate, hash, rng, plus, clamp, NONE, longDate } from './when.js';
import { stallsOf } from './plan.js';
import { actsOf } from './work.js';
const R = Math.round, N = n => R(n).toLocaleString('en-US');
const WHAT = { hot: 'hot food', treat: 'cakes, sweets and ices', drink: 'drinks', craft: 'makers', goods: 'food to take home, toys and clothes', plants: 'plants', books: 'books and records', faces: 'face painting', charity: 'charities, free' };
export function makeBooks(data, cal = makeCalendar(data)) {
  const M = data.money, D = cal.D, none = () => ({ open: false, visitors: 0, income: 0, cost: 0, net: 0, lines: [] });
  // how many come: the festival's own size, the day, the weather of that date, and chance
  const visitors = F => R(F.crowd * (F.day ? 0.94 : 1.06) * cal.weather(F.date).k * (0.95 + 0.1 * rng(hash(F.date + '|come'))()) / 10) * 10;
  // the share of the day's visitors who have come by t
  const by = t => { const u = clamp((t - D.open) / (D.close - D.open - 1800), 0, 1); return u * u * (3 - 2 * u) * 0.35 + u * 0.65; };
  function festival(F, t) {
    if (!F.day && t < D.shut) return none();
    const n = visitors(F), f = by(t), L = [], S = stallsOf(F.key), k = {}, half = x => F.day ? x - R(x / 2) : R(x / 2), wx = cal.weather(F.date).name;
    for (const s of S) k[s.kind] = (k[s.kind] || 0) + 1;
    const fees = Object.entries(k).filter(q => M.pitch[q[0]]), paid = t >= D.open || F.day, feeSum = fees.reduce((a, q) => a + q[1] * M.pitch[q[0]], 0);
    if (paid) L.push(['Pitch fees', `${S.length} stalls, ${k.charity || 0} of them charities who pay nothing`, fees.map(([q, m]) => [`${m} × ${WHAT[q]} at $${M.pitch[q]} the day`, m * M.pitch[q]])]);
    const sales = Object.entries(M.buys).map(([q, [sh, each]]) => [q, n * f * sh * each]), share = sales.reduce((a, q) => a + q[1], 0) * M.sharePct / 100;
    L.push(['A share of the food and drink', `${M.sharePct}% of what those stalls take`, sales.map(([q, v]) => [`${M.sharePct}% of $${N(v)}: ${WHAT[q]}`, R(v * M.sharePct / 100)])]);
    L.push(['Sponsors', 'Half on each day', M.sponsors.map(([w, v]) => [w, half(v)])]);
    const X = M.next, went = R(n * f * X.share), sp = went * X.spend;
    L.push(['People who went on to your other places', 'The Trapdoor’s cafe and shop, a theatre’s box office. An estimate', [[`${N(went)} people, $${X.spend.toFixed(2)} each`, R(sp)], [`What that cost to serve (${X.costPct}%)`, -R(sp * X.costPct / 100)]]]);
    L.push(['The permit', `The city takes ${M.permitPct}% of the pitch fees`, [[`${M.permitPct}% of $${N(feeSum)}`, -R(feeSum * M.permitPct / 100)], ['The application', F.day ? 0 : -M.permitForm]]]);
    L.push(['Building it', 'The weekend’s hire, half on each day', Object.entries(M.costs).map(([w, v]) => [w, -half(v)])]);
    const A = actsOf(F).filter(a => a.a <= t);
    L.push(['The stage', `${A.length} acts${t < D.close ? ' so far' : ''}`, [[`${A.length} × $${M.acts}`, -A.length * M.acts]]]);
    const g = clamp((t - D.shut) / ((F.day ? D.clear : D.close + 5400) - D.shut), 0, 1);
    const part = w => w[4] === 'sat' ? clamp((t - 75600) / 10800, 0, 1) : w[4] === 'sun' ? clamp((t - D.sweep) / 3600, 0, 1) : g;
    const W = M.wages.filter(w => !w[4] || w[4] === (F.day ? 'sun' : 'sat')).map(w => [w[0], w[1] * w[2] * part(w), w[3]]), pay = W.reduce((a, w) => a + w[1] * w[2], 0);
    L.push(['The people who run it', 'Hours really worked', [...W.map(w => [`${w[0]}: ${w[1].toFixed(0)} hours at $${w[2].toFixed(2)}`, -R(w[1] * w[2])]), [`Payroll tax and insurance (${M.payrollPct}%)`, -R(pay * M.payrollPct / 100)]]]);
    L.push(['Card fees', `${M.cardPct}% of the fees and the share`, [['The bank', -R(((paid ? feeSum : 0) + share) * M.cardPct / 100)]]]);
    return { open: t >= D.open && t < D.close, visitors: R(n * f), all: n, weather: wx, lines: L };
  }
  function takings(date, since, ch = NONE, o = {}) {
    if (!isDate(date) || !since || since !== true && date < since) return none();
    const t = Math.min(86400, o.t ?? 86400), C = cal.clean(ch), F = cal.on(date, since, C), q = F ? festival(F, t) : none(), L = q.lines.slice();
    if (date.slice(8) === '01' && t >= 32400) L.push(['The storeroom', 'The arches, the bunting and the lamps', [['A month', -M.storage]]]);
    for (const k in C.moves) if (C.moves[k].on === date) L.push(['Moving a festival', `To ${longDate(C.moves[k].to)}`, [['New permits and posters, deposits lost', -M.move]]]);
    for (const y in C.extra) if (C.extra[y].on === date) L.push(['A fifth festival', `Added for ${longDate(C.extra[y].to)}`, [['The application, posters and deposits', -M.add]]]);
    const lines = L.map(l => [l[0], l[1], l[2].filter(p => p[1])]).filter(l => l[2].length); let income = 0, cost = 0;
    for (const l of lines) for (const p of l[2]) if (p[1] > 0) income += p[1]; else cost -= p[1];
    return { ...q, F, income, cost, net: income - cost, lines };
  }
  const weekend = (sat, since = true, ch = NONE) => { const a = takings(sat, since, ch), b = takings(plus(sat, 1), since, ch); return { income: a.income + b.income, cost: a.cost + b.cost, net: a.net + b.net, visitors: a.visitors + b.visitors, weather: [a.weather, b.weather] }; };
  const year = (y, since = true, ch = NONE) => { const o = { income: 0, cost: 0, net: 0, visitors: 0 }; for (let k = `${y}-01-01`; k < `${y + 1}-01-01`; k = plus(k, 1)) { const q = takings(k, since, ch); for (const f in o) o[f] += q[f]; } return o; };
  // the same as the ledger's groups want it
  function groups(since, date, t = 86400, ch = NONE) {
    const q = takings(date, since, ch, { t }); if (!q.lines.length) return [];
    const note = !q.F ? 'Between festivals' : t < D.open && !q.F.day ? 'Broadway is shut to cars; it opens at 10:00 am' : `${N(q.visitors)} visitors${t < D.close ? ' so far' : ''}, ${q.weather}`;
    return [{ id: 'festival', name: q.F ? q.F.name : 'The street festival', note, lines: q.lines }];
  }
  return { takings, weekend, year, groups, visitors, calendar: cal };
}
