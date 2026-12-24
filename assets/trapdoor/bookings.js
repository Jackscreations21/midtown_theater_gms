// THE TRAPDOOR'S BOOKINGS: what he books for himself on the website (the same origin on github.io), read as somebody else's text. Pure: no clock.
//   midtown.trapdoor.bookings   [{ id, kind: 'bowling' | 'lasertag' | 'minigolf' | 'party', unit (from 0), date: 'YYYY-MM-DD', start: 'HH:MM', players, team }]
//   or a birthday package (extras/packages.js): { id, kind: 'package', package: 'strike', date, start (its first leg's), players, team };
//   or a company's (extras/groups.js): { id, kind: 'group', group: 'lanes', date, start, players (15 to 30), team }. Either comes out as its
//   legs, each a booking of its own with `package` set (`friends`: the lane or tee his guests have)
//   bookedOn(text, '2027-01-06', hours, venue, { H, marks, leagues }) → { ok: [{ id, kind, unit, start, end (seconds after midnight), players, team }], bad }
// A booking counts when its attraction is open (`ready`), its lane or room exists and its start is one that lane has that day (the rule in venue.json's
// `book`, the website's too). The escape rooms' bookings are their own (assets/escape-rooms/timetable.js).
import { parseExtended } from './hours.js';
import { packageOf, packageStarts, lanesOf } from './extras/packages.js';
import { holdsOf } from './extras/leagues.js';
import { groupOf, groupStarts, legsOf } from './extras/groups.js';
export const BOOKED_KEY = 'midtown.trapdoor.bookings';
const HM = /^([01]\d|2[0-3]):([0-5]\d)$/, KINDS = ['bowling', 'lasertag', 'minigolf', 'party', 'karts', 'axe', 'climb', 'vr'], MAX = 500;
export const bookedText = () => { try { return localStorage.getItem(BOOKED_KEY) || ''; } catch (e) { return ''; } };
// minutes somebody is at it: a match with a minute's start, a round, an hour's lane, a party
export const lasts = (k, B) => k === 'lasertag' ? (B.playMinutes || B.slotMinutes) + 1 : k === 'karts' ? B.heatMinutes || B.slotMinutes : B.roundMinutes || B.slotMinutes;
// every start a unit has on a day, minutes after midnight: on the step, counted from the hour it opens, done (and putters or vests back) by closing
export function startsOf(k, B, q, unit = 0) { if (B.firstAfterOpen !== undefined) { const L = []; for (let m = q.open + B.firstAfterOpen; m <= q.close - (B.lastBeforeClose || 0); m += B.everyMinutes) L.push(m); return L; } const L = [], s0 = 60 * Math.floor(q.open / 60), n = B.staggerUnits || 1, tidy = k === 'lasertag' || k === 'minigolf' ? B.leaveAfter || 0 : 0; for (let i = 0, m = s0; m + lasts(k, B) + tidy <= q.close; m = s0 + ++i * B.everyMinutes) if (m >= q.open && i % n === unit % n) L.push(m); return L; }
export function bookedOn(text, key, q, V, o = {}) {
  const ok = [], had = new Set(); let bad = 0, a = null; try { a = typeof text === 'string' && text && text.length < 200000 ? JSON.parse(text) : null; } catch (e) { return { ok, bad: 1 }; } if (a === null) return { ok, bad }; if (!Array.isArray(a)) return { ok, bad: 1 };
  const holds = V.leagues ? holdsOf(key, q, V, o.H, o.marks, o.leagues) : [], held = (k, u, a, b) => holds.some(h => h.kind === k && (h.unit === null || h.unit === u) && h.from < b && h.to > a), team = b => typeof b.team === 'string' ? b.team.replace(/[^\p{L}\p{N} &'!?.,-]/gu, '').trim().slice(0, 40) : '';
  for (const b of a.slice(0, MAX)) {
    if (b && b.kind === 'group' && b.date === key) { const g = V.groups && groupOf(V, b.group), m = typeof b.start === 'string' && HM.exec(b.start), at = m ? +m[1] * 60 + +m[2] : -1, n = g && Number.isInteger(b.players) ? Math.max(V.groups.min, Math.min(V.groups.max, b.players)) : 0, S = g && groupStarts(g, V, q, n).includes(at) ? legsOf(g, at, n, V, q) : null; if (!S || had.has('a group')) { bad++; continue; }
      const id = `group-${g.id}-${at}`, L = []; S.forEach((l, j) => { const his0 = S.findIndex(x => x.do === l.do) === j || l.do === 'axe'; l.units.forEach((u, i) => L.push({ id: `${id}-${l.do}-${j}-${i}`, kind: l.do, unit: u, start: l.start * 60, end: l.end * 60, players: Math.min(n, V.attractions[l.do].book.maxParty), team: team(b), corp: g.id, group: id, at, all: n, ...(his0 && i === 0 ? {} : { friends: true }) })); }); if (L.some(x => held(x.kind, x.unit, x.start, x.end))) { bad++; continue; } had.add('a group'); ok.push(...L); continue; }
    if (b && b.kind === 'package' && b.date === key) { const P = packageOf(V, b.package), m = typeof b.start === 'string' && HM.exec(b.start), at = m ? +m[1] * 60 + +m[2] : -1, n = P && Number.isInteger(b.players) ? Math.max(P.minParty, Math.min(P.maxParty, b.players)) : 0, S = P && !(P.kartDays && q.karts === false) ? packageStarts(P, V, q).filter(s => s.start === at) : [], s = Number.isInteger(b.room) ? S.find(x => x.room === b.room) : S.find(x => !had.has(`room${x.room}|${x.at}`)); if (!s || had.has(`room${s.room}|${s.at}`)) { bad++; continue; }
      const id = `package-${P.id}-${s.room}-${s.at}`, L = [], leg = (l, unit, st, end, more) => L.push({ id: `${id}-${l.do}${more ? '-guests' : ''}`, kind: l.do, unit, start: st * 60, end: end * 60, players: n, team: team(b), package: P.id, group: id, room: s.room, at: s.at, ...more });
      for (const l of s.legs) { const B = V.attractions[l.do].book; if (l.do === 'party') leg(l, s.room, l.starts[0], l.end); else if (l.do === 'bowling') { const U = lanesOf(l.half, s.room); leg(l, U[0], l.starts[0], l.end); leg(l, U[1], l.starts[0], l.end, { friends: true }); } else if (l.do === 'minigolf') { leg(l, 0, l.starts[0], l.starts[0] + B.roundMinutes); if (l.starts[1]) leg(l, 0, l.starts[1], l.starts[1] + B.roundMinutes, { friends: true }); } else if (l.do !== 'arcade') leg(l, 0, l.starts[0], l.end); }
      if (L.some(x => held(x.kind, x.unit, x.start, x.end))) { bad++; continue; } had.add(`room${s.room}|${s.at}`); ok.push(...L); continue; }
    if (!b || typeof b !== 'object' || typeof b.date !== 'string') { bad++; continue; } if (b.date !== key) continue; const k = KINDS.includes(b.kind) ? b.kind : null, A = k && V.attractions[k], B = A && A.book, m = typeof b.start === 'string' && HM.exec(b.start), at = m ? +m[1] * 60 + +m[2] : -1;
    if (!B || !A.ready || !Number.isInteger(b.unit) || b.unit < 0 || b.unit >= B.units || !startsOf(k, B, q, b.unit).includes(at)) { bad++; continue; } if (k === 'karts' && (kartType(B, q, at) === 'open' || q.karts === false)) { bad++; continue; } const id = `${k}-${b.unit}-${at}`; if (had.has(id)) continue; if (held(k, b.unit, at * 60, (at + lasts(k, B)) * 60)) { bad++; continue; } had.add(id);
    ok.push({ id, kind: k, unit: b.unit, start: at * 60, end: (at + lasts(k, B)) * 60, players: Number.isInteger(b.players) ? Math.max(B.minParty, Math.min(B.maxParty, b.players)) : B.minParty, team: typeof b.team === 'string' ? b.team.replace(/[^\p{L}\p{N} &'!?.,-]/gu, '').trim().slice(0, 40) : '' });
  }
  return { ok: ok.sort((x, y) => x.start - y.start), bad };
}
// the go-karts: the days he marks for them (his text, read with care), and whether they run on a day: weekends, holiday weeks, his days. An extended day alone does not count
export const kartDays = A => { const D = A && A.days; if (!D) return new Set(); try { return parseExtended(localStorage.getItem(D.key), D.max || 400).ok; } catch (e) { return new Set(); } };
export function kartsOn(key, H, marks = new Set()) { const q = H.day(key, new Set()); return !!q && (q.type === 'weekend' || marks.has(key)); }
// what a session runs: 'gas' | 'electric' | 'open' (time trials, nobody booked)
export const kartType = (B, q, m) => B.pattern[Math.round((m - q.open - B.firstAfterOpen) / B.everyMinutes) % B.pattern.length];
export const stampOf = L => L.map(b => `${b.id}x${b.players}${b.team}`).join();
