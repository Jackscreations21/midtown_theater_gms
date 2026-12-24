// GROUP AND COMPANY BOOKINGS: fifteen to thirty people out together on a weekday, a whole attraction or two to themselves, one price a head with a platter from
// the café and a host. venue.json's `groups` says what can be had; this says when, and makes the people. Pure: the crowd, his own bookings and the website ask here.
//   groupStarts(option, venue, hoursOfTheDay, size) → [minutes after midnight …]       legsOf(option, start, size, venue, hours) → [{ do, start, units: [unit …], end }]
import { startsOf } from '../bookings.js';
const per = n => Math.max(3, Math.ceil(n / 5));                                   // how many go together: fives, never fewer than three parties
export const groupOf = (V, id) => (V.groups && V.groups.options.find(g => g.id === id)) || null;
// the day's hours as a company may use them: from `earliest`, before the doors
export const longer = (V, q) => q && q.type === 'weekday' && V.groups && V.groups.earliest < q.open ? { ...q, open: Math.max(V.groups.earliest, 60 * Math.ceil((q.open - 360 + 30) / 60)) > q.open ? q.open : Math.max(V.groups.earliest, 60 * Math.ceil((q.open - 360 + 30) / 60)), doors: q.doors ?? q.open } : q;
// the attractions a day opens before the doors, and when: [{ place, open (seconds) }] (the staff's plan, the lights and the lifts go by it). steps: [{ do, start (seconds) }]
export function earlyOf(steps, V, q) { const E = {}; for (const s of steps) { const A = V.attractions[s.do]; if (!A || !A.book) continue; const o = Math.floor((s.start - ((A.book.arriveBefore || 0) + 10) * 60) / 300) * 300; if (o < q.open * 60) E[s.do] = Math.min(E[s.do] ?? 1e9, o); } return Object.entries(E).map(([place, open]) => ({ place, open })).sort((a, b) => a.open - b.open); }
export function legsOf(g, start, size, V, q0) {
  const q = q0.doors ? q0 : longer(V, q0);
  const n = per(size), out = []; let m = start; for (const k of g.kinds) {
    const B = V.attractions[k].book, s0 = 60 * Math.floor(q.open / 60);
    if (k === 'bowling') { const half = ((m - s0) / B.everyMinutes) % B.staggerUnits; if (!Number.isInteger(half)) return null; const U = Array.from({ length: B.units }, (_, u) => u).filter(u => u % B.staggerUnits === half); if (U.length < n) return null; out.push({ do: k, start: m, units: U.slice(0, n), end: m + B.slotMinutes }); m += B.slotMinutes + 30; }
    else if (k === 'axe') { out.push({ do: k, start: m, units: Array.from({ length: n }, (_, i) => i), end: m + 30 }, { do: k, start: m + 60, units: Array.from({ length: n }, (_, i) => 6 + i), end: m + 90 }); m += 120; }      // (axes first, a bite to eat, then the darts)
    else if (k === 'lasertag') { const a = Math.ceil(n / 2); out.push({ do: k, start: m, units: [0], who: [0, a], end: m + B.playMinutes + 1 }, { do: k, start: m + 30, units: [0], who: [a, n], end: m + 31 + B.playMinutes }); m += 60; }      // (sixteen at the most in a match: half of them, then the others)
  } return out.every(l => startsOf(l.do, V.attractions[l.do].book, q, l.units[0]).includes(l.start)) ? out : null;
}
// now: { date is today, second of the day }: nothing that the early team could not be called in for (45 minutes before the place opens)
export function groupStarts(g, V, q0, size = V.groups.max, { now = null } = {}) { if (!q0 || q0.type !== 'weekday' || !g.kinds.every(k => V.attractions[k] && V.attractions[k].ready)) return []; const q = longer(V, q0), late = l => { if (now === null) return false; const e = earlyOf(l.map(x => ({ do: x.do, start: x.start * 60 })), V, q0)[0]; return !!e && now > e.open - 45 * 60; }; const L = []; for (let m = Math.ceil((q.open + 30) / 30) * 30; m < q.close; m += 30) { const l = legsOf(g, m, size, V, q); if (l && l[l.length - 1].end + 10 <= q.close && !late(l)) L.push(m); } return L; }
// the people, in parties of about five, as crowd.js makes parties; the first of them has the host. from: which party to begin with (his own place is the first one's)
export function groupParties({ id, g, start, size, tall, name, V, q, hash, his, from = 0 }) {
  const L = legsOf(g, start, size + from, V, q), M = 60; if (!L) return null; const n = per(size + from), G = Array.from({ length: n }, () => 0); for (let i = 0; i < size; i++) G[(i % (n - from)) + from]++; let at = 0;
  return G.map((k, i) => { if (!k) return null; const gid = `${id}${i}`, p = { id: gid, seed: hash(gid), size: k, kids: Array(k).fill(false), tall: Array.from({ length: k }, () => tall(at++)), name, corp: g.id, group: id, all: size, host: i === from, his, bags: false, plan: [] }; let c = 0;
    for (const l of L) { if (l.who && !(i >= l.who[0] && i < l.who[1])) continue; const B = V.attractions[l.do].book, u = l.do === 'lasertag' ? 0 : l.units[i], st = l.start * M, len = (l.end - l.start) * M; p.plan.push({ do: l.do, unit: u, from: st - (B.arriveBefore || 0) * M, start: st, end: st + len, to: st + len + (B.leaveAfter || 0) * M, slot: l.do === 'lasertag' ? `${l.do}|${st}` : `${l.do}|${u}|${st}`, ...(l.do === 'axe' ? { n: ++c } : {}) }); }
    const a = p.plan[0].from - 400 - 14 * i; if (p.host) p.plan.unshift({ do: 'desk', from: a + 45, to: a + 130 }); p.arrive = Math.round(a); p.leave = Math.round(p.plan[p.plan.length - 1].to + 250); return p; }).filter(Boolean);
}
