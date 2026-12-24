// WHO MAY HAVE WHICH LANE: the booking rule of venue.json (`attractions.axe.book`) as a function, in the shape of crowd.js's own, for the building to call and for this floor's tests.
// Units 0 to 5 are the axes: grown-ups only, never a party with a child in it. 6 to 11 are the darts, for anybody. Half an hour, on the hour and the half. Pure.
const M = 60;
export const mayHave = (B, u, kids) => u >= 0 && u < B.units && !(B.adultsOnly && u >= B.adultsOnly[0] && u <= B.adultsOnly[1] && (kids || []).some(Boolean));
// p: { size, kids }, t: not before this second, q: { open, close } in minutes, taken: { 'unit|start': 1 } (filled in), r: a random function, kind: 'axe' | 'darts' | null → the step of the party's plan, or null
export function bookAxe(B, p, t, { q, taken, r, kind = null, within = 60 }) {
  if (p.size < B.minParty || p.size > B.maxParty) return null; const kids = (p.kids || []).some(Boolean), want = kids ? 'darts' : kind || (r() < 0.62 ? 'axe' : 'darts'), s0 = 3600 * Math.floor(q.open / 60), end = q.close * M, step = B.everyMinutes * M;
  for (let st = Math.ceil((t + B.arriveBefore * M - s0) / step) * step + s0; st <= Math.min(end - B.slotMinutes * M, t + within * M); st += step) for (const k of kids ? ['darts'] : [want, want === 'axe' ? 'darts' : 'axe']) { const [a, b] = B.kinds[k], U = []; for (let u = a; u <= b; u++) if (!taken[u + '|' + st] && mayHave(B, u, p.kids)) U.push(u); if (!U.length) continue; const u = U[Math.floor(r() * U.length)]; taken[u + '|' + st] = 1; return { do: 'axe', unit: u, from: st - B.arriveBefore * M, start: st, end: st + B.slotMinutes * M, to: st + (B.slotMinutes + B.leaveAfter) * M, slot: `axe|${u}|${st}` }; }
  return null;
}
// a day of parties for this floor alone: for the tests and the preview page, until crowd.js sells its tickets. busy: 0…1
export function sampleDay(B, key, q, busy, { hash, rng }) {
  const r = rng(hash(key + '|the bullseye')), taken = {}, out = []; let n = 0; const names = 'Abbott Bianchi Chen Danso Eriksen Farouk Garland Haddad Ibarra Kapoor Lindqvist Moreau Novak Okafor Petrov Ramos Sato Tran Varga Walsh'.split(' ');
  for (let m = q.open; m < q.close - 36; m += 30) { const h = m / 60, k = busy * (h < 12 ? 0.55 : h < 16 ? 0.7 : 1); for (let j = 0; j < 12; j++) { if (r() > k) continue; const id = `${key}|a${n++}|axe`, fam = r() < (h < 19 ? 0.42 : 0.12), size = 2 + Math.floor(5 * r() ** 1.25), kids = Array.from({ length: size }, (_, i) => fam && i >= Math.min(2, size - 1)), s = bookAxe(B, { size, kids }, m * M - 1, { q, taken, r, within: 45 }); if (!s) continue; out.push({ id, party: id, seed: hash(id), name: 'The ' + names[Math.floor(r() * names.length)] + 's', size, kids, tall: kids.map(c => c ? 1.12 + 0.36 * r() : 1.58 + 0.26 * r()), from: s.from, to: s.to, start: s.start, end: s.end, unit: s.unit, slot: s.slot }); } }
  return out.sort((a, b) => a.from - b.from);
}
