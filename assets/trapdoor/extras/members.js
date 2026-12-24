// THE MEMBERS: regulars who pay by the month (venue.json's `members`): bowling, climbing, karts, or the lot. Pure, and the same for the crowd, the money and the
// boards: who joined on which day is worked out from the date, so the number only grows and shrinks as people really join and leave. docs/trapdoor/extras.md.
//   const M = makeMembers(venue); M.at('2027-03-10') → { n, by: { walls: 31, … }, joined, left, bills: [{ id, name, price, n }], month, all }     M.visits(key, q, open) → who comes that day
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13; return (h >>> 0) / 4294967296; };
const pad = v => String(v).padStart(2, '0'), keyOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, dateOf = k => new Date(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8), 12), plus = (k, n) => { const d = dateOf(k); d.setDate(d.getDate() + n); return keyOf(d); }, isDate = k => typeof k === 'string' && /^\d{4}-\d\d-\d\d$/.test(k);
const NAMES = ['Ada', 'Bea', 'Cal', 'Dot', 'Eli', 'Fay', 'Gus', 'Hana', 'Ivo', 'Joss', 'Kei', 'Lou', 'Mina', 'Ned', 'Oona', 'Pia', 'Quin', 'Rae', 'Sol', 'Tariq', 'Uma', 'Vera', 'Wilf', 'Xenia', 'Yusuf', 'Zora'];
export const MEMBER_KEY = 'midtown.trapdoor.member';
export function makeMembers(V) {
  const J = V.members, runs = new Map(); if (!J) return null; const plan = Object.fromEntries(J.plans.map(p => [p.id, p]));
  // a month later on the same day of the month (never past the 28th, so that every month has one)
  const later = (k, m) => { const d = dateOf(k); return keyOf(new Date(d.getFullYear(), d.getMonth() + m, Math.min(28, d.getDate()), 12)); };
  // the first day there can be a member: the opening; for a look at an open day before there is one, as if it had been open eight weeks
  const start = key => isDate(V.opens) && key >= V.opens ? V.opens : plus(key, -56);
  function upTo(s, key) {
    let R = runs.get(s); if (!R) { if (runs.size > 6) runs.clear(); runs.set(s, R = { next: s, list: [], days: new Map() }); } let i = Math.round((dateOf(R.next) - dateOf(s)) / 864e5);
    while (R.next <= key) { const k = R.next, day = { joined: 0, left: 0, bills: {} }, we = [0, 6].includes(dateOf(k).getDay()); let n = {}; for (const m of R.list) { if (m.to === k) day.left++; if (m.to > k) n[m.plan] = (n[m.plan] || 0) + 1; }
      for (const p of J.plans) { const room = Math.max(0, 1 - (n[p.id] || 0) / p.most), want = p.join * room * (we ? 1.5 : 0.8) * (i < 21 ? J.first : 1), c = Math.floor(want + hash(`member|${k}|${p.id}`)); for (let q = 0; q < c; q++) { const id = `mb${k}|${p.id}|${q}`, months = 1 + Math.floor(-Math.log(1 - 0.98 * hash(id + 'stay')) * p.stay); R.list.push({ id, plan: p.id, from: k, months, to: later(k, months), name: NAMES[Math.floor(hash(id + 'name') * NAMES.length)] }); day.joined++; } }
      for (const m of R.list) if (m.from <= k && k < m.to && (m.from === k || (dateOf(k).getDate() === Math.min(28, dateOf(m.from).getDate()) && k > m.from))) day.bills[m.plan] = (day.bills[m.plan] || 0) + 1;
      R.days.set(k, day); R.next = plus(k, 1); i++; } return R; }
  function at(key) {
    if (isDate(V.opens) && key < V.opens) return null; const s = start(key), R = upTo(s, key), on = R.list.filter(m => m.from <= key && key < m.to), D = R.days.get(key), by = {}, bill = d => J.plans.map(p => ({ id: p.id, name: p.name, price: p.price, n: (d && d.bills[p.id]) || 0 })).filter(b => b.n), cash = d => bill(d).reduce((n, b) => n + b.n * b.price, 0); for (const p of J.plans) by[p.id] = 0; for (const m of on) by[m.plan]++;
    let month = 0, all = 0; for (const [k, d] of R.days) { if (k > key) break; const c = cash(d); all += c; if (k.slice(0, 7) === key.slice(0, 7)) month += c; } return { n: on.length, by, joined: D.joined, left: D.left, bills: bill(D), today: cash(D), month, all, since: s }; }
  // who comes on a day: mostly on the quiet evenings of the week. [{ id, plan, names, size, does, at (minutes; about when) }]
  function visits(key, q, open) {
    if (isDate(V.opens) && key < V.opens) return []; const R = upTo(start(key), key), dow = dateOf(key).getDay(), busy = q.type === 'weekend', out = [], wait = {}; for (const m of R.list) { if (!(m.from <= key && key < m.to)) continue; const p = plan[m.plan], h = w => hash(`${m.id}|${key}|${w}`), can = p.does.filter(k => open.has(k)); if (!can.length) continue; const does = can[Math.floor(h('what') * can.length)], karts = does === 'karts'; if (h('come') > p.week * (karts ? J.kartDay : busy ? J.busyDay : J.day[dow])) continue;
      const two = wait[does]; if (two && h('two') < J.pairs) { two.size = 2; two.names.push(m.name); wait[does] = null; continue; } const from = karts ? q.open + 15 : busy ? q.open + 20 : Math.max(q.open + 15, 1010), to = karts ? q.open + 150 : busy ? q.open + 170 : Math.max(from + 60, Math.min(q.close - 75, 1190)), g = { id: m.id, plan: m.plan, names: [m.name], size: 1, does, at: Math.round(from + (to - from) * h('when')) }; out.push(g); wait[does] = g; } return out.sort((a, b) => a.at - b.at); }
  return { J, plan, at, visits, first: () => isDate(V.opens) ? V.opens : null };
}
// Jack's own card: free, his to take or hand back. { since } or null; get and put of a text by key
export const readMine = get => { try { const j = JSON.parse(get(MEMBER_KEY) || 'null'); return j && isDate(j.since) ? { since: j.since } : null; } catch (e) { return null; } };
