// THE BIRTHDAY PACKAGES: one booking that takes a party through two attractions with their party room between, a host in front of them. venue.json's
// attractions.party.packages says what each is; this says when every leg of it falls. Pure: the crowd, his own bookings and the website all ask here.
//   packageStarts(pkg, V, q) → [{ start (minutes: when the first leg begins, what a booking says), room (0, 1), at (the room's own start), legs }]
//   a leg: { do, starts: [minutes …], end (minutes, the last of it) }: more than one start when a big party goes off in two
import { startsOf, kartType } from '../bookings.js';
export const ROOM = [8, 52];                                                    // minutes after the room's own start that they sit down, and get up
export const packageOf = (V, id) => { const L = V.attractions.party && V.attractions.party.packages; return (L && L.find(p => p.id === id)) || null; };
const TEE = 8;
// a leg before the room's start m, or after it; two: whether the party is too big to go off together
function leg(k, m, after, two, V, q) {
  const B = V.attractions[k].book, s0 = 60 * Math.floor(q.open / 60);
  if (k === 'bowling') { const st = after ? m + 60 : m - 60; return { do: k, starts: [st], end: st + B.slotMinutes, half: ((st - s0) / B.everyMinutes) % B.staggerUnits }; }
  if (k === 'lasertag') { const st = after ? m + 60 : m - 30; return { do: k, starts: [st], end: st + B.playMinutes + 1 }; }
  if (k === 'arcade') return after ? { do: k, starts: [m + 57], end: m + 102 } : { do: k, starts: [m - 47], end: m - 5 };
  if (k === 'minigolf') { const n = two ? 2 : 1, st = after ? s0 + Math.ceil((m + 58 - s0) / TEE) * TEE : s0 + Math.floor((m - 5 - B.roundMinutes - B.leaveAfter - s0) / TEE) * TEE - TEE * (n - 1); return { do: k, starts: Array.from({ length: n }, (_, i) => st + i * TEE), end: st + (n - 1) * TEE + B.roundMinutes }; }
  if (k === 'karts') { const L = startsOf('karts', B, q).filter(x => kartType(B, q, x) !== 'open'), st = after ? L.find(x => x >= m + 60 + 7) : L.filter(x => x + B.heatMinutes + B.leaveAfter + 3 <= m).pop(); return st === undefined ? null : { do: k, starts: [st], end: st + B.heatMinutes }; } return null;
}
export function packageStarts(pkg, V, q, size = pkg.maxParty) {
  const out = [], R = V.attractions.party.book, i = pkg.route.indexOf('party'); if (i < 0 || !pkg.route.every(k => k === 'party' || (V.attractions[k] && V.attractions[k].ready))) return out;
  for (let u = 0; u < R.units; u++) for (const m of startsOf('party', R, q, u)) { const legs = pkg.route.map((k, j) => j === i ? { do: 'party', starts: [m + ROOM[0]], end: m + ROOM[1], room: u } : leg(k, m, j > i, k === 'minigolf' && size > V.attractions[k].book.maxParty, V, q)); if (legs.some(l => !l)) continue; const a = legs[0].starts[0], z = legs[legs.length - 1]; if (a < q.open + 20 || z.end + 8 > q.close) continue; out.push({ start: a, room: u, at: m, legs }); }
  return out.sort((a, b) => a.start - b.start || a.room - b.room);
}
// the lanes a package of his has: two of the same half hour, his own and his guests' (room 2's packages have the next two)
export const lanesOf = (half, room) => [half + room * 4, half + room * 4 + 2];
// the parties of a package (two when they go off in two), as crowd.js makes parties. take(k, starts, n) → { unit, slot } or null, which books it
export function packageParties({ id, pkg, slot, size, kids, tall, name, child, V, q, take, hash, his }) {
  const M = 60, big = size > 6 || (slot.legs.some(l => l.do === 'minigolf') && size > 4), n = big ? 2 : 1, G = Array.from({ length: n }, () => []); for (let i = 0; i < size; i++) G[i % n].push(i); const got = [];
  for (const l of slot.legs) { if (l.do === 'party') { got.push(null); continue; } const row = []; for (let g = 0; g < n; g++) { const st = l.starts[Math.min(g, l.starts.length - 1)], x = take(l.do, st * M, G[g].length, g); if (!x) return null; row.push({ st, ...x }); } got.push(row); }
  let seat = 0; return G.map((L, g) => { const gid = n > 1 ? `${id}${'ab'[g]}` : id, p = { id: gid, seed: hash(gid), size: L.length, kids: L.map(i => kids[i]), tall: L.map(i => tall[i]), name, child, package: pkg.id, group: id, all: size, host: g === 0, seat, his, bags: false, plan: [] }; seat += L.length;
    slot.legs.forEach((l, j) => { if (l.do === 'party') p.plan.push({ do: 'party', unit: slot.room, from: l.starts[0] * M - 40, start: l.starts[0] * M, end: l.end * M, to: l.end * M, slot: `party|${slot.room}|${slot.at}` }); else { const B = V.attractions[l.do].book, x = got[j][g], st = x.st * M, len = l.do === 'bowling' ? B.slotMinutes : l.do === 'lasertag' ? B.playMinutes + 1 : l.do === 'minigolf' ? B.roundMinutes : l.do === 'karts' ? B.heatMinutes : l.end - l.starts[0]; p.plan.push({ do: l.do, unit: x.unit, from: st - (B.arriveBefore || 0) * M, start: st, end: st + len * M, to: st + (len + (B.leaveAfter || 0)) * M, slot: x.slot || `${l.do}|${gid}` }); } });
    const a = p.plan[0].from - 470 - 12 * g; p.plan.unshift({ do: 'desk', from: a + 45, to: a + 140 }); p.arrive = Math.round(a); p.leave = Math.round(p.plan[p.plan.length - 1].to + 250); return p; });
}
