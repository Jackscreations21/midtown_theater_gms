// The Trapdoor's birthday packages and league nights, checked without a page: every party of a package goes round together and in time, a league keeps its
// lanes and heats, his own package and his own entry are laid over the day.  node tools/trapdoor/extras-check.mjs
import { readFileSync } from 'node:fs';
const J = p => JSON.parse(readFileSync(new URL('../../assets/trapdoor/' + p, import.meta.url))), imp = p => import(new URL('../../assets/trapdoor/' + p, import.meta.url));
const V = J('venue.json'), { makeHours } = await imp('hours.js'), { makeCrowd } = await imp('crowd.js'), { makeWays } = await imp('ways.js'), { makeHouse } = await imp('plan.js'), B = await imp('bookings.js'), K = await imp('extras/packages.js'), L = await imp('extras/leagues.js'), H = makeHours(J('hours.json')), P = makeHouse(V);
let bad = 0;
const say = (ok, w) => { if (!ok) bad++; console.log((ok ? 'PASS ' : 'FAIL ') + w); }, h = s => `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}`, open = Object.keys(V.attractions).filter(k => V.attractions[k].ready);
const day = (key, text = '', his = null) => makeCrowd(V, H, { open, booked: (k, q) => B.bookedOn(text, k, q, V, { H, marks: new Set(), leagues: his }).ok, leagues: () => his || { bowling: null, karts: null }, kartDays: () => new Set() }).day(key, new Set());
// anything given to two parties at once
const clash = D => {
  const out = [], by = {};
  for (const k of ['bowling', 'minigolf', 'party', 'axe', 'vr']) { const A = D.visits[k] || []; for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) { const a = A[i], b = A[j]; if (a.unit !== b.unit || (a.group && a.group === b.group && k === 'party')) continue; if (k === 'minigolf' ? a.start === b.start : a.start < b.end && b.start < a.end) out.push(`${k} ${a.unit} ${h(a.start)}`); } }
  for (const v of [...D.visits.lasertag, ...(D.visits.karts || [])]) by[v.slot] = (by[v.slot] || 0) + v.size; for (const k in by) if (by[k] > (k[0] === 'l' ? 16 : 8)) out.push(`${k}: ${by[k]}`); return out;
};
for (const key of ['2026-12-26', '2027-01-09', '2027-01-06', '2027-01-12']) {
  const D = day(key), Q = D.parties.filter(p => p.package), g = new Set(Q.map(p => p.group)), c = clash(D), ids = new Set(), dup = []; for (const k in D.visits) for (const v of D.visits[k]) { if (ids.has(v.id)) dup.push(v.id); ids.add(v.id); }
  const over = D.parties.filter(p => p.plan.some((s, i) => i && s.from < p.plan[i - 1].to - 1));
  say(!c.length && !dup.length && !over.length, `${key}: ${g.size} packages (${[...new Set(Q.map(p => p.package))].join(', ')}), ${D.parties.filter(p => p.league).length} league parties; no lane, tee, room or heat twice${c.length ? ': ' + c.slice(0, 4).join('; ') : ''}${dup.length ? ' SAME ID ' + dup.slice(0, 3) : ''}${over.length ? ' OVERLAPS ' + JSON.stringify(over[0].plan) : ''}`);
  const ways = makeWays(P, V), W = ways.build(D); while (!W.done) W.more(100); const hosts = W.people.filter(w => w.host), o = {}; let gap = 0, w0 = '', jump = 0, jw = '';
  for (const w of W.people) if (w.p.package || w.p.league) for (let i = 1; i < w.S.length; i++) { const a = w.S[i - 1], b = w.S[i]; if (b.a < a.b - 0.02) { gap++; w0 ||= `${w.key} ${i} ${a.k}${b.k} ${h(a.b)} ${(a.b - b.a).toFixed(1)} s`; } }
  for (const w of hosts) { let q = null; for (let t = w.a; t < w.b; t += 0.5) { if (!ways.at(w, t, o)) continue; if (q && Math.hypot(o.x - q[0], o.z - q[1]) > 1.6) { jump++; jw ||= `${w.key} ${h(t)} ${q.map(n => n.toFixed(1))} to ${o.x.toFixed(1)},${o.z.toFixed(1)}`; } q = [o.x, o.z]; } }
  say(hosts.length === g.size, `${key}: a host for every package (${hosts.length}); ${W.late.n} late in the building, the worst ${W.late.worst.toFixed(0)} s`);
  say(!gap && !jump, `${key}: nobody of theirs in two places, no host jumps${gap ? ` ${gap}: ${w0}` : ''}${jump ? ` ${jump} jumps, ${jw}` : ''}`);
}
{
  const key = '2027-01-12', q = H.day(key), N = L.nightOn('bowling', key, q, V), D = day(key), T = D.visits.bowling.filter(v => v.league); say(T.length === 8 && T.every(v => v.names.length === 4), `the Tuesday league: ${T.length} teams, ${h(N.start * 60)} to ${h(N.end * 60)}, lanes ${T.map(v => v.unit + 1).sort((a, b) => a - b).join(' ')}`);
  const D2 = day(key, '', { bowling: { team: 'Us', since: '2027-01-01' }, karts: null }), m = D2.visits.bowling.filter(v => v.league); say(m.length === 8 && m.some(v => v.size === 3) && !D2.visits.bowling.some(v => v.unit === V.leagues.bowling.his && v.end > N.start * 60 && v.start < N.end * 60), 'he enters: three team-mates on the team\'s lane, his own lane kept for him');
  const t = JSON.stringify([{ id: 'x', kind: 'bowling', unit: 4, date: key, start: h(N.start * 60), players: 2 }]); say(B.bookedOn(t, key, q, V, { H }).bad === 1, 'a booking on a league lane is refused');
}
{ let n = 0, m = 0, w = ''; for (const a of ['2027-01-09', '2027-01-10', '2026-12-28', '2026-12-29']) { const q = H.day(a), N = L.nightOn('karts', a, q, V, H, new Set()); if (N) { n++; w ||= N.heats.map(x => h(x * 60)).join(' '); const v = day(a).visits.karts.filter(x => x.league); if (v.length === 32) m++; } } say(n === 2 && m === 2, `the kart league: the week's first open day only, eight drivers in four heats at ${w}`); }
{
  const key = '2027-01-09', q = H.day(key); let n = 0, ok = 0; for (const p of V.attractions.party.packages) for (const s of K.packageStarts(p, V, q)) { if (s.room || s.legs.some(l => l.do !== 'party' && L.holdsOf(key, q, V, H, new Set(), null).some(x => x.kind === l.do && x.unit === null && x.from < l.end * 60 && x.to > l.starts[0] * 60))) continue; n++; const t = JSON.stringify([{ id: 'x', kind: 'package', package: p.id, date: key, start: h(s.start * 60).padStart(5, '0'), players: p.maxParty, team: 'Jack' }]), D = day(key, t), c = clash(D), mine = D.parties.filter(x => x.his && x.package);
    if (D.his.length >= 2 && mine.length && !c.length && !D.parties.some(x => !x.his && x.plan.some(y => y.do === 'party' && y.unit === s.room && y.start < (s.at + 90) * 60 && y.end > s.at * 60))) ok++; else console.log(' ', p.id, h(s.start * 60), D.his.length, mine.length, c.slice(0, 3)); } say(n === ok && n > 6, `his own packages: ${ok} of ${n} starts laid over the day`);
}
{ const S = L.nights('bowling', '2027-02-23', V, H, new Set()), T = L.table('bowling', V, null, S.map(s => ({ ...s, R: { games: [0, 1].map(g => Object.fromEntries(V.leagues.bowling.teams.map((t, i) => [t.id, 400 + 10 * i + g]))) } }))), all = T.reduce((s, r) => s + r.pts, 0); say(S.length === 13 && T.every(r => r.played === 13) && all === 13 * 4 * 3, `the table: ${S.length} nights, every team ${T[0].played}, ${all} points given`); }
console.log(bad ? `${bad} FAILED` : 'all pass'); process.exit(bad ? 1 : 0);
