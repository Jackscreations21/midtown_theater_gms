// THE LEAGUES: a bowling league and a kart league, one night a week each, the same teams and drivers all season. Who plays whom, on which lanes and at which
// heats, and the table from the season's start, all worked out from the date. Pure: no three.js, no clock. What each night's scores were is played by the lanes'
// and the track's own files (records.js), so the board and the lanes agree. The figures are venue.json's `leagues`.
//   localStorage midtown.trapdoor.leagues   { bowling: { team, since: 'YYYY-MM-DD' } | null, karts: { name, since } | null }: he has entered
import { dateOf, keyOf } from '../hours.js';
import { startsOf, kartType, kartsOn } from '../bookings.js';
export const LEAGUES_KEY = 'midtown.trapdoor.leagues', BLIND = 100;      // (BLIND: the pins a team is given for a bowler who did not come)
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const plus = (k, n) => { const d = dateOf(k); return keyOf(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12)); }, days = (a, b) => Math.round((dateOf(b) - dateOf(a)) / 864e5);
export const mondayOf = k => plus(k, -((dateOf(k).getDay() + 6) % 7));
const clean = s => typeof s === 'string' ? s.replace(/[^\p{L}\p{N} &'!?.,-]/gu, '').trim().slice(0, 24) : '';
// what he wrote (or the website), read as somebody else's text
export function parseLeagues(text) { const out = { bowling: null, karts: null }; let j = null; try { j = typeof text === 'string' && text && text.length < 4000 ? JSON.parse(text) : null; } catch (e) { return out; } if (!j || typeof j !== 'object' || Array.isArray(j)) return out; for (const [k, f] of [['bowling', 'team'], ['karts', 'name']]) { const q = j[k]; if (!q || typeof q !== 'object') continue; const n = clean(q[f]); if (n && dateOf(q.since)) out[k] = { [f]: n, since: q.since }; } return out; }
export const leaguesText = () => { try { return localStorage.getItem(LEAGUES_KEY) || ''; } catch (e) { return ''; } };
// the first Monday there is a league: the first one the building is open on (so no night of a season falls before the opening); before there is a date, a season that is only for looking at (the preview)
const FIRST = '2026-11-30';
export const anchor = V => mondayOf(typeof V.opens === 'string' && dateOf(V.opens) ? plus(V.opens, 6) : FIRST);
export function seasonAt(key, V) { const W = V.leagues.weeks, w = Math.floor(days(anchor(V), mondayOf(key)) / 7); if (w < 0) return null; const n = Math.floor(w / W); return { n: n + 1, week: w % W, weeks: W, from: plus(anchor(V), n * W * 7) }; }
// is there a league night on this date: { kind, start, end (minutes), heats? }. q: hours.js's day; marks: the days he opened the track
export function nightOn(kind, key, q, V, H, marks = new Set()) {
  const L = V.leagues && V.leagues[kind], A = V.attractions[kind]; if (!L || !A || !A.ready || !q || !seasonAt(key, V)) return null;
  if (kind === 'bowling') { if (dateOf(key).getDay() !== L.day) return null; const start = Math.floor(Math.min(L.latest, q.close - L.minutes - 30) / 60) * 60; return start < q.open + 60 ? null : { kind, start, end: start + L.minutes }; }
  if (!H || !kartsOn(key, H, marks)) return null; for (let k = mondayOf(key); k < key; k = plus(k, 1)) if (kartsOn(k, H, marks)) return null;      // (the week's first day with the karts out)
  const S = startsOf('karts', A.book, q), z = S.length - 1; for (let i = z; i >= 6; i--) { const heats = [S[i - 6], S[i - 4], S[i - 2], S[i]]; if (heats.every(m => kartType(A.book, q, m) !== 'open')) return { kind, start: heats[0], end: heats[3] + A.book.heatMinutes, heats }; } return null;
}
export const teamsOf = (kind, V, his, key) => V.leagues[kind].teams.map((t, i) => i === V.leagues[kind].teams.length - 1 && his && his[kind] && his[kind].since <= key ? { ...t, name: his[kind].team || his[kind].name, his: true } : t);
// who meets whom in week w (a circle: everybody meets everybody in seven weeks): [[a, b] × 4]
export function pairs(w, n = 8) { const c = [0, ...Array.from({ length: n - 1 }, (_, i) => 1 + (i + w) % (n - 1))]; return Array.from({ length: n / 2 }, (_, i) => [c[i], c[n - 1 - i]]); }
// the lanes and heats a league keeps on a night: [{ kind, unit, from, to (seconds) }]. A booking of his on one is refused (bookings.js)
export function holdsOf(key, q, V, H, marks, his) { const out = []; { const n = nightOn('bowling', key, q, V); if (n) for (const u of V.leagues.bowling.lanes.concat(his && his.bowling && his.bowling.since <= key ? [V.leagues.bowling.his] : [])) out.push({ kind: 'bowling', unit: u, from: n.start * 60, to: n.end * 60 }); } { const n = nightOn('karts', key, q, V, H, marks); if (n) for (const m of n.heats) out.push({ kind: 'karts', unit: null, from: m * 60, to: m * 60 + 600 }); } return out; }
// the parties of a league night, as crowd.js makes parties: a bowling team of four on its own lane; a driver is a party of one with four heats
export function leagueParties(kind, key, q, V, H, marks, his) {
  const N = nightOn(kind, key, q, V, H, marks); if (!N) return []; const L = V.leagues[kind], T = teamsOf(kind, V, his, key), B = V.attractions[kind].book, S = seasonAt(key, V), M = 60, out = [];
  const mk = (i, size, skill, extra) => { const id = `${key}|${kind === 'bowling' ? 'lb' : 'lk'}${i}`; return { id, seed: hash(id), size, kids: Array(size).fill(false), tall: Array.from({ length: size }, (_, j) => 1.58 + 0.26 * ((hash(T[i].id + j) % 100) / 100)), name: T[i].name, league: kind, team: T[i].id, bags: false, leave: 0, ...extra }; };
  if (kind === 'bowling') pairs(S.week).forEach(([a, b], p) => { for (const [i, u] of [[a, L.lanes[2 * p]], [b, L.lanes[2 * p + 1]]]) { const t = T[i], him = t.his, n = him ? 3 : 4, from = N.start * M - B.arriveBefore * M, to = N.end * M + B.leaveAfter * M, a0 = from - 520 - 35 * p - (u % 2) * 20; out.push(mk(i, n, 0, { names: t.players.slice(0, n), skill: t.skill.slice(0, n), arrive: a0, leave: to + 230, plan: [{ do: 'desk', from: a0 + 45, to: a0 + 140 }, { do: kind, unit: u, from, start: N.start * M, end: N.end * M, to, slot: `${kind}|${u}|${N.start * M}` }] })); } });
  else T.forEach((t, i) => { if (t.his) return; const leg = (m, n) => { const st = m * M, e = st + B.heatMinutes * M; return { do: kind, unit: kartType(B, q, m) === 'gas' ? 0 : 1, from: st - B.arriveBefore * M, start: st, end: e, to: e + B.leaveAfter * M, slot: `${kind}|${st}`, n }; }, plan = N.heats.map(leg), a0 = plan[0].from - 480 - 22 * i; out.push(mk(i, 1, 0, { pace: t.pace, arrive: a0, leave: plan[3].to + 260, plan: [{ do: 'desk', from: a0 + 45, to: a0 + 130 }, ...plan] })); });
  return out;
}
// the nights of a season up to and with a date, in order: [{ key, week }]
export function nights(kind, key, V, H, marks, ext) { const S = seasonAt(key, V), out = []; if (!S) return out; for (let k = S.from; k <= key; k = plus(k, 1)) { const q = H.day(k, ext); if (nightOn(kind, k, q, V, H, marks)) out.push({ key: k, week: seasonAt(k, V).week }); } return out; }
// THE TABLE. bowling: a night's R = { games: [[pins by team id] …] }: a point a game, a point for the three together (half each when level). karts: R = { order: [[team id …] × heats] }: 10, 8, 6 …, the final double
export const KPTS = [10, 8, 6, 5, 4, 3, 2, 1];
export function table(kind, V, his, played) {      // played: [{ key, week, R }]
  const last = played.length ? played[played.length - 1].key : '9999', T = teamsOf(kind, V, his, last), row = new Map(T.map((t, i) => [t.id, { id: t.id, name: t.name, his: !!t.his, played: 0, pts: 0, won: 0, pins: 0, best: 0, form: [], i }]));
  for (const { week, R } of played) if (kind === 'bowling') for (const [a, b] of pairs(week)) { const A = row.get(T[a].id), Z = row.get(T[b].id), g = R.games.map(G => [G[A.id] || 0, G[Z.id] || 0]), sum = g.reduce((s, x) => [s[0] + x[0], s[1] + x[1]], [0, 0]); let p = [0, 0]; for (const [x, y] of [...g, sum]) p = x === y ? [p[0] + 0.5, p[1] + 0.5] : x > y ? [p[0] + 1, p[1]] : [p[0], p[1] + 1]; [[A, 0], [Z, 1]].forEach(([q, k]) => { q.played++; q.pts += p[k]; q.pins += sum[k]; q.best = Math.max(q.best, ...g.map(x => x[k])); if (p[k] > p[1 - k]) q.won++; q.form.push(p[k] > p[1 - k] ? 'W' : p[k] < p[1 - k] ? 'L' : 'D'); }); }
  else { const got = new Map(); R.order.forEach((O, h) => O.forEach((id, i) => { const q = row.get(id); if (q) got.set(id, (got.get(id) || 0) + (KPTS[i] || 0) * (h === R.order.length - 1 ? 2 : 1)); })); const best = Math.max(...got.values()); for (const [id, n] of got) { const q = row.get(id); q.played++; q.pts += n; q.best = Math.max(q.best, n); const w = n === best; if (w) q.won++; q.form.push(String(n)); } }
  return [...row.values()].sort((a, b) => b.pts - a.pts || b.pins - a.pins || b.won - a.won || a.i - b.i);
}
