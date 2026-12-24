// THE STAFF'S ROSTER: who works on a date, worked out from the date alone. No three.js, no clock. roster.json is the list everybody reads.
//   const R = makeRoster(json); R.company → everybody employed (the same people and faces every day); R.day('2026-12-26', { open, close, type }) → who is on
//   (open and close in minutes, as hours.js gives them). Times are seconds after midnight; a night cleaner's shift may end after midnight (over 86400).
import { hash, rng } from './util.js';
const M = 60;
export function makeRoster(J) {
  const S = J.shifts, F = J.first.split(' '), L = J.last.split(' '), company = [], by = {}, usedF = new Set(), usedL = new Set(), role = Object.fromEntries(J.roles.map(r => [r.id, r]));
  // the company: for every role an early and a late team with somebody to spare for days off, always in this order, so a name keeps its face
  for (const r of J.roles) for (const sh of r.night ? ['night'] : r.once ? ['day'] : ['early', 'late']) { const n = Math.ceil(r.weekend * 1.3) + 1, list = by[r.id + '|' + sh] = []; for (let i = 0; i < n; i++) { const id = `${r.id}-${sh}-${i + 1}`, q = rng(hash('trapdoor staff ' + id)), take = (A, U) => { if (U.size >= A.length) U.clear(); let k = Math.floor(q() * A.length); while (U.has(A[k])) k = (k + 1) % A.length; U.add(A[k]); return A[k]; }; const first = take(F, usedF), e = { id, ix: company.length, role: r.id, title: r.name, team: r.team, shift: sh, first, name: `${first} ${take(L, usedL)}`, seed: hash('face ' + id), v: 1.18 + 0.2 * q() }; company.push(e); list.push(e); } }
  const places = (r, H, need = 0) => Math.max(H.type === 'weekend' ? r.weekend : r.weekday, need || 0);
  return { J, role, company, places,
    // need: { roleId: least places } from the attractions' posts; open: the attractions that are open (a Set, with 'escape' in it), all of them when left out
    day(key, H, need = {}, open = null) {
      const people = [], O = H.open * M, C = H.close * M, half = (O + C) / 2, r0 = rng(hash(key + ' arrivals')); for (const r of J.roles) { if (r.for && open && !open.has(r.for)) continue; const n = places(r, H, need[r.id]), mid = half + (r.swap || 0) * M; for (const sh of r.night ? ['night'] : r.once ? ['day'] : ['early', 'late']) { const pool = by[r.id + '|' + sh].slice(), q = rng(hash(key + r.id + sh)); for (let i = 0; i < n && pool.length; i++) { const e = pool.splice(Math.floor(q() * pool.length), 1)[0], from = sh === 'early' ? O - S.beforeOpen * M : sh === 'late' ? mid - S.overlap * M : sh === 'day' ? Math.max(O - 30 * M, 9 * 3600) : C - 4 * M, to = sh === 'early' ? mid + 4 * M : sh === 'late' ? C + (r.after ?? S.afterClose) * M : sh === 'day' ? Math.min(from + 8.5 * 3600, C) : C + 3 * 3600; people.push({ ...e, place: `${r.id}-${i + 1}`, n: i, of: n, floor: r.floor, for: r.for || null, from, to, mid, brk: ((to - from) / 3600 > S.longFrom ? S.breakLong : S.breakShort) * M, night: !!r.night }); } } }
      // they come one after another, not in a lump, the managers first
      const late = {}; for (const sh of ['early', 'late', 'day', 'night']) people.filter(p => p.shift === sh).sort((a, b) => (b.team === 'manager') - (a.team === 'manager') || hash(key + a.id) - hash(key + b.id)).forEach((p, i) => { const k = sh === 'late' ? late[p.role] = (late[p.role] ?? -1) + 1 : i; p.arrive = p.from - (sh === 'night' ? 0 : (sh === 'late' ? 6 : 5) * M) + (sh === 'late' ? 40 : 11) * k + 5 * r0(); }); return people;
    },
    // for the money: people and paid hours on a date, one line a role
    hours(key, H, open = null) { const G = {}; for (const p of this.day(key, H, {}, open)) { const r = role[p.role], g = G[p.role] ??= { role: r.id, name: r.name, floor: r.floor, for: r.for || null, rate: r.rate, places: places(r, H), people: 0, hours: 0 }; g.people++; g.hours += (p.to - p.from) / 3600; } return Object.values(G).map(g => ({ ...g, hours: Math.round(g.hours * 10) / 10 })); } };
}
