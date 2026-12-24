// THE LEAGUES: who plays whom, every game's plays and goals, and the tables. Pure. A game is planned face-off by face-off from its date and teams alone; match.js moves the players through the same plan.
//   const L = makeLeague(data, week);  L.gameOf(date, session) → { home, away, plays, score } · L.table(date, t, { youth, since, his }) → rows · his: his own team, put in place of one of them: { name, c, from }
import { hash, rng, plus, dow, monday, isDate, between } from './when.js';
export const PERIOD = 900, STARTS = [300, 1320, 2340], RESET = 15, OVER = 3240;    // s from the session's start: three periods of fifteen minutes, run straight through, two minutes between
export function makeLeague(data, week) {
  const Q = data.league, plans = new Map(), seasons = new Map();
  // the season a date is in: its Mondays, holiday weeks left out
  function season(date) {
    const y = +date.slice(0, 4); for (const [yy, k] of [[y, 'summer'], [y, 'winter'], [y - 1, 'winter']]) { const w = Q[k], id = `${yy} ${k}`; let S = seasons.get(id); if (!S) { S = { id, name: `${k === 'winter' ? 'Winter' : 'Summer'} ${yy}`, weeks: [] }; let m = monday(plus(`${yy}-${w.from}`, 6)); S.from = m; while (S.weeks.length < w.weeks) { if (!week.cal.holiday(m) && !week.cal.holiday(plus(m, 5))) S.weeks.push(m); m = plus(m, 7); } S.to = plus(S.weeks[S.weeks.length - 1], 6); seasons.set(id, S); } if (date >= S.from && date <= S.to) return S; }
    return null;
  }
  // everybody against everybody, home and away by turns: the circle method
  function round(teams, n) { const L = teams.length, R = L - 1, r = n % R, turn = Math.floor(n / R) % 2, out = []; for (let i = 0; i < L / 2; i++) { let a = i === 0 ? L - 1 : (r + i) % R, b = (r - i + R * 2) % R; if (i === 0) b = r; if ((i + turn + r) % 2) [a, b] = [b, a]; out.push([teams[a], teams[b]]); } return out; }
  function lineUp(youth, his, date) { const T = youth ? Q.youth : Q.teams; if (youth || !his || !his.from || date < his.from) return T; return T.map(t => t.id === Q.his.instead ? { ...Q.his, ...his, id: 'his' } : t); }
  // a week's games, in the order of its league sessions
  function fixtures(mon, youth, his) { const S = season(plus(mon, 3)); if (!S) return []; const n = S.weeks.indexOf(mon); if (n < 0) return []; const out = [], R = round(youth ? Q.youth : Q.teams, n); for (let d = 0; d < 7; d++) { const date = plus(mon, d); for (const s of week.day(date).sessions) if (s.kind === (youth ? 'youth' : 'league')) { const p = R[out.length]; if (!p) continue; const T = lineUp(youth, his, mon); out.push({ date, s, home: T.find(t => t.id === p[0].id) || T.find(t => t.id === 'his'), away: T.find(t => t.id === p[1].id) || T.find(t => t.id === 'his'), youth, season: S, week: n + 1 }); } } return out; }
  function gameOf(date, s, his = null) { if (s.kind !== 'league' && s.kind !== 'youth') return null; const F = fixtures(monday(date), s.kind === 'youth', his), f = F.find(g => g.s.id === s.id); return f ? { ...f, ...plan(s.id, f.home, f.away, f.youth) } : null; }
  // ---- a game: { plays: [{ from, to (s from the session's start), end (the whistle), spot: [side, z], out: 'goal' | 'save' | 'offside' | 'icing' | 'out' | 'time', by: 0 home 1 away, who, assist, pen }], goals, shots, score }
  function plan(id, home, away, youth = false) {
    const key = `${id}|${home.id}|${away.id}`; if (plans.has(key)) return plans.get(key); const r = rng(hash(key + '|game')), hot = [0.8 + 0.4 * r(), 0.8 + 0.4 * r()], k = [home.k * hot[0] * 1.03, away.k * hot[1]], pg = 0.135 * (youth ? 0.92 : 1), plays = [], goals = [], shots = [0, 0], pens = [], score = [0, 0]; let spot = [0, 0];
    STARTS.forEach((p0, per) => { let t = p0; spot = [0, 0]; while (t < p0 + PERIOD - 1) {
      let len = 16 + 44 * r(), q = r(), by = r() < k[0] / (k[0] + k[1]) ? 0 : 1, out, who = 0, assist = -1, pen = null; if (q < pg * (k[by] + 0.1)) out = 'goal'; else if (q < 0.52) out = 'save'; else if (q < 0.70) out = 'offside'; else if (q < 0.82) out = 'icing'; else if (q < 0.94) out = 'out'; else { out = 'save'; pen = { by: 1 - by, until: t + len + 120 }; } if (t + len > p0 + PERIOD - 6) { len = p0 + PERIOD - t; if (out !== 'goal') { out = 'time'; pen = null; } }
      const line = plays.length % 2; who = Math.floor(r() * 4) + line * 4; if (r() < 0.7) assist = ((who % 4) + 1 + Math.floor(r() * 3)) % 4 + line * 4; const end = t + len, P = { i: plays.length, per, from: t, end, to: Math.min(p0 + PERIOD, end + RESET), spot, out, by, who, assist, line, seed: hash(`${key}|${plays.length}`), pen, short: [0, 0] }; for (const q of pens) if (q.until > t + 5) P.short[q.by] = 1; if (pen) { pen.who = Math.floor(r() * 4) + line * 4; pens.push(pen); } plays.push(P);
      const extra = Math.floor(len / 26 * (0.5 + r())); shots[by] += (out === 'goal' || out === 'save' ? 1 : 0) + (r() < 0.5 ? extra : 0); shots[1 - by] += r() < 0.4 ? extra : 0; if (out === 'goal') { score[by]++; goals.push({ t: end, per, by, who, assist, clock: p0 + PERIOD - end }); }
      const z = r() < 0.5 ? -1 : 1, dir = by ? -1 : 1; spot = out === 'goal' || out === 'time' ? [0, 0] : out === 'save' ? [dir, z] : out === 'icing' ? [-dir, z] : [r() < 0.5 ? 1 : -1, z]; if (out === 'offside') spot = [dir * 0.32, z]; t = P.to; } });
    const R = { id: key, plays, goals, shots, score, pens }; plans.set(key, R); if (plans.size > 900) plans.delete(plans.keys().next().value); return R;
  }
  // the score as it stands t seconds into the session
  const scoreAt = (g, t) => { const s = [0, 0]; for (const q of g.goals) if (q.t <= t) s[q.by]++; return s; };
  // ---- the table of a date's season, every game finished by then. results: his own games as he really played them, { [game id]: [home, away] }
  function table(date, t = 86400, { youth = false, since = null, his = null, results = {} } = {}) {
    const S = season(date); if (!S) return null; const T = new Map(), games = [], row = q => { if (!T.has(q.id)) T.set(q.id, { id: q.id, name: q.name, short: q.short, c: q.c, p: 0, w: 0, l: 0, d: 0, f: 0, a: 0, pts: 0 }); return T.get(q.id); }; for (const q of lineUp(youth, his, date)) row(q);
    for (const m of S.weeks) { if (m > date) break; for (const g of fixtures(m, youth, his)) { if (g.date > date || (since && g.date < since) || (g.date === date && g.s.from + OVER > t)) continue; const G = plan(g.s.id, g.home, g.away, youth), real = results[g.s.id], sc = real && (g.home.id === 'his' || g.away.id === 'his') ? real : G.score; const swap = id => id === Q.his.instead && his && his.from && date >= his.from && !youth ? 'his' : id, a = T.get(swap(g.home.id)), b = T.get(swap(g.away.id)); games.push({ ...g, score: sc }); if (!a || !b) continue; a.p++; b.p++; a.f += sc[0]; a.a += sc[1]; b.f += sc[1]; b.a += sc[0]; if (sc[0] === sc[1]) { a.d++; b.d++; a.pts++; b.pts++; } else { const w = sc[0] > sc[1] ? a : b, l = w === a ? b : a; w.w++; l.l++; w.pts += 2; } } }
    return { season: S.name, week: S.weeks.filter(m => m <= date).length, weeks: S.weeks.length, games, rows: [...T.values()].sort((a, b) => b.pts - a.pts || (b.f - b.a) - (a.f - a.a) || b.f - a.f || (a.name < b.name ? -1 : 1)) };
  }
  // the next game of a team, his by default
  function next(date, t, his, id = 'his') { for (let i = 0, m = monday(date); i < 6; i++, m = plus(m, 7)) for (const g of fixtures(m, false, his)) if ((g.home.id === id || g.away.id === id) && (g.date > date || (g.date === date && g.s.from + OVER > t))) return g; return null; }
  // names: a squad of eight and a goalkeeper, the same all season
  function squad(team) { const r = rng(hash(team.id + '|squad')), N = data.surnames, out = [], used = new Set(); while (out.length < 9) { const n = Math.floor(r() * N.length); if (used.has(n)) continue; used.add(n); out.push({ name: N[n], n: out.length === 8 ? 1 + 29 * (r() < 0.5) : 2 + Math.floor(r() * 90) }); } return out; }
  void between; void isDate; void dow; return { season, fixtures, gameOf, plan, scoreAt, table, next, squad, lineUp };
}
