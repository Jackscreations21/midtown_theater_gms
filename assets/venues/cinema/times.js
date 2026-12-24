// THE DAY AT THE PERSIMMON: its showings, who bought which seat, and what they bought at the stand, all from the date and his own choices of film. Pure: the same every time it is asked.
//   const D = makeDays(rates, { holiday }); D.day('2026-12-26', choices) → { key, type, open, close, shows: [show …] }
//   show: { id, screen, film, week, share, doors, start, feature, credits, end, clear, sold, parties, tickets, takes } seconds after midnight (past 24 h: after midnight)
import { hash, rng, dateOf, clamp, lerp, plusDays } from './util.js'; import { programme, appeal } from './films.js'; import { AUDS, missing } from './plan.js';
export const PRE = 16 * 60, SLIDES = 25 * 60, CLEAN = { large: 20 * 60, medium: 17 * 60, small: 15 * 60 };      // advertisements and trailers before the film; the slides before those; the sweep after it (at least)
export const CREDITS = 4.5 * 60, LATEST = 25.25 * 3600;
const M = 60, DAYS = [1.12, 0.52, 0.86, 0.56, 0.62, 0.98, 1.42], LEVEL = 62;                                  // Sunday first; LEVEL: people a middling film draws to a middling show
const HOL = [['12-20', '01-03', 'Christmas and New Year'], ['02-14', '02-21', "Presidents' Day week"], ['03-15', '03-21', 'Spring break'], ['07-01', '07-07', 'Week of July 4'], ['11-22', '11-29', 'Thanksgiving week']];
export const holidayOf = key => { const md = key.slice(5); for (const [a, b, n] of HOL) if (a <= b ? md >= a && md <= b : md >= a || md <= b) return n; return null; };
// how a film's crowd falls over the day: families early, horror late
const part = (f, m) => { const h = m / 60, base = h < 12.5 ? 0.42 : h < 15 ? 0.66 : h < 17.5 ? 0.84 : h < 20.6 ? 1.38 : h < 21.8 ? 0.92 : 0.5, kids = /animated/.test(f.genre) || f.rating === 'G' ? (h < 17.5 ? 1.55 : h < 19.5 ? 0.8 : 0.22) : f.genre === 'horror' ? (h < 17 ? 0.6 : h < 20 ? 0.95 : 1.4) : f.rating === 'PG' ? (h < 17.5 ? 1.18 : 0.9) : 1; return base * kids; };
export function timetable(key, choices = null) {
  const P = programme(key, choices), d = dateOf(key).getDay(), hol = holidayOf(key), big = d === 0 || d === 6 || !!hol, r = rng('times|' + key), first = big ? 640 : 710, last = big ? 1365 : d === 5 ? 1350 : 1325, shows = [], starts = [];
  // the screens in an order of their own each day, each opening a little after the one before, then as often as film, sweep and doors allow; no two films begin within ten minutes
  const order = [0, 1, 2, 3, 4, 5].map(i => [r(), i]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  order.forEach((i, k) => {
    const A = AUDS[i], Q = P[i].films; let t = first + k * 15 + 5 * Math.floor(2 * r());
    for (let n = 0; n < 9; n++) {
      const q = Q[Q.length > 1 && t >= 1020 ? 1 : 0], f = q.film; let s = Math.ceil(t / 5) * 5; for (let j = 0; j < 24 && starts.some(x => Math.abs(x - s) < (j < 9 ? 10 : 5)); j++) s += 5; if (s > last || (s + f.min) * M + PRE > LATEST) break; starts.push(s);
      const start = s * M, feature = start + PRE, end = feature + f.min * M; shows.push({ id: `${key}|${A.n}|${s}`, key, screen: A.n, film: f, week: q.week, share: q.share, his: P[i].his, doors: start - SLIDES, start, feature, credits: end - CREDITS, end, clear: end + CLEAN[A.size] }); t = (end + CLEAN[A.size]) / M + 5 + 5 * Math.floor(2 * r());
    }
  });
  shows.sort((a, b) => a.start - b.start || a.screen - b.screen); return { key, type: big ? 'big' : 'plain', holiday: hol, day: d, shows, open: shows[0].start - 35 * M, close: shows.reduce((m, s) => Math.max(m, s.end), 0) + 25 * M, programme: P };
}
export function makeDays(rates) {
  const cache = new Map(), B = rates.stand, T = rates.tickets, pick = (L, u) => { let x = u * L.reduce((n, q) => n + q.of, 0); for (const q of L) if ((x -= q.of) <= 0) return q; return L[L.length - 1]; };
  const priceOf = (D, m, who) => D.day === T.bargainDay && !D.holiday ? T.bargain : T[who][m < T.matineeBefore ? 'matinee' : 'evening'];
  function sell(D, S) {
    const A = AUDS[S.screen - 1], f = S.film, m = S.start / M, r = rng('sold|' + S.id), rival = D.shows.filter(x => x !== S && x.film === f && Math.abs(x.start - S.start) < 80 * M).length, kidDay = D.holiday && D.day > 0 && D.day < 6 ? Math.max(DAYS[D.day], 1.12) : DAYS[D.day] * (D.day === 5 && m < 1020 ? 0.68 : 1), want = LEVEL * appeal(f, S.week) * part(f, m) * kidDay * (0.8 + 0.4 * r()) * (rival ? 0.68 : 1) * (S.week === 0 && (D.day === 5 || D.day === 6) ? 1.12 : 1); S.sold0 = clamp(Math.round(want), 1, Math.floor(A.cap * 0.97));
    // the parties, and the seats they chose: the middle, two thirds back, first; a seat left between strangers while there is room
    const row = Array.from({ length: A.rows }, (_, k) => Array.from({ length: A.cols }, (_, c) => missing(A, k, c) ? 2 : 0)), L = []; let left = S.sold0; const fam = f.rating === 'G' || f.rating === 'PG';
    while (left > 0) {
      const id = `${S.id}|${L.length}`, q = rng(id), u = q(), n = Math.min(left, fam && m < 1140 ? (u < 0.1 ? 1 : u < 0.34 ? 2 : u < 0.62 ? 3 : u < 0.9 ? 4 : 5) : (u < 0.24 ? 1 : u < 0.76 ? 2 : u < 0.88 ? 3 : u < 0.96 ? 4 : 5)); let best = null; const fr = 0.36 + 0.16 * q(), fc = 0.5 + 0.12 * (q() - 0.5);
      for (const gap of [1, 0]) { for (let k = 0; k < A.rows; k++) for (let c = 0; c + n <= A.cols; c++) { let ok = true; for (let j = -gap; j < n + gap && ok; j++) { const v = row[k][c + j]; if (v === undefined) continue; if (j >= 0 && j < n ? v !== 0 : v === 1) ok = false; } if (!ok) continue; const s = Math.abs(k / (A.rows - 1) - fr) * 1.9 + Math.abs((c + n / 2) / A.cols - fc) * 1.15 + q() * 0.16; if (!best || s < best[0]) best = [s, k, c]; } if (best) break; }
      if (!best) { if (n === 1) break; left -= 0; const one = row.findIndex(x => x.includes(0)); if (one < 0) break; const c = row[one].indexOf(0); row[one][c] = 1; L.push(party(id, q, 1, one, c)); left--; continue; }
      for (let j = 0; j < n; j++) row[best[1]][best[2] + j] = 1; L.push(party(id, q, n, best[1], best[2])); left -= n;
    }
    function party(id, q, n, k, c) {
      const kids = fam && n > 1 ? Math.max(0, n - (q() < 0.55 ? 1 : 2)) : fam && n === 1 ? 0 : 0, old = !kids && q() < (m < 1020 ? 0.24 : 0.07), who = Array.from({ length: n }, (_, i) => i >= n - kids ? 'child' : old ? 'senior' : 'adult'), tickets = who.reduce((s, w) => s + priceOf(D, m, w), 0);
      // when they come, whether they stop at the stand and for what (what is on the order is what is counted)
      const early = q(), at = S.start - lerp(23, -7, Math.pow(early, 0.82)) * M, stops = q() < B.share && at < S.start + 3 * M, order = []; if (stops) { let h = n; while (h > 0) { if (h >= 2 && q() < 0.3) { order.push(B.combos[0]); h -= 2; } else if (q() < 0.4) { order.push(B.combos[1]); h--; } else { order.push(pick(B.items.filter(i => i.kind === 'popcorn' || i.kind === 'drink'), q())); if (q() < 0.55) order.push(pick(B.items, q())); h--; } } }
      return { id, seed: hash(id), n, who, r: k, c, tickets, at, order, spend: order.reduce((s, o) => s + o.price, 0), buys: q() < 0.16 && n < 3 ? (q() < 0.35 ? 'box' : 'kiosk') : null, screen: S.screen };
    }
    S.parties = L; S.sold = L.reduce((s, p) => s + p.n, 0); S.tickets = L.reduce((s, p) => s + p.tickets, 0); S.cap = A.cap; S.stand = L.reduce((s, p) => s + p.spend, 0); return S;
  }
  function day(key, choices = null) { const c = choices && JSON.stringify(programme(key, choices).map(p => p.his ? p.films[0].film.id : 0)), k = key + '|' + (c || ''); const had = cache.get(k); if (had) return had; const D = timetable(key, choices); for (const S of D.shows) sell(D, S); D.sold = D.shows.reduce((n, s) => n + s.sold, 0); if (cache.size > 12) cache.delete(cache.keys().next().value); cache.set(k, D); return D; }
  return { rates, day, priceOf, yesterday: (key, ch) => day(plusDays(key, -1), ch) };
}
