// THE TRAPDOOR'S BOOKINGS: what he books for himself on the website (the same origin on github.io), read as somebody else's text. Pure: no clock.
//   midtown.trapdoor.bookings   [{ id, kind: 'bowling' | 'lasertag' | 'minigolf' | 'party', unit (from 0), date: 'YYYY-MM-DD', start: 'HH:MM', players, team }]
//   bookedOn(text, '2027-01-06', hours, venue) → { ok: [{ id, kind, unit, start, end (seconds after midnight), players, team }], bad }
// A booking counts when its attraction is open (`ready`), its lane or room exists and its start is one that lane has that day (the rule in venue.json's
// `book`, the website's too). The escape rooms' bookings are their own (assets/escape-rooms/timetable.js).
import { parseExtended } from './hours.js';
export const BOOKED_KEY = 'midtown.trapdoor.bookings';
const HM = /^([01]\d|2[0-3]):([0-5]\d)$/, KINDS = ['bowling', 'lasertag', 'minigolf', 'party', 'karts', 'axe', 'climb', 'vr'], MAX = 500;
export const bookedText = () => { try { return localStorage.getItem(BOOKED_KEY) || ''; } catch (e) { return ''; } };
// minutes somebody is at it: a match with a minute's start, a round, an hour's lane, a party
export const lasts = (k, B) => k === 'lasertag' ? (B.playMinutes || B.slotMinutes) + 1 : k === 'karts' ? B.heatMinutes || B.slotMinutes : B.roundMinutes || B.slotMinutes;
// every start a unit has on a day, minutes after midnight: on the step, counted from the hour it opens, done (and putters or vests back) by closing
export function startsOf(k, B, q, unit = 0) { if (B.firstAfterOpen !== undefined) { const L = []; for (let m = q.open + B.firstAfterOpen; m <= q.close - (B.lastBeforeClose || 0); m += B.everyMinutes) L.push(m); return L; } const L = [], s0 = 60 * Math.floor(q.open / 60), n = B.staggerUnits || 1, tidy = k === 'lasertag' || k === 'minigolf' ? B.leaveAfter || 0 : 0; for (let i = 0, m = s0; m + lasts(k, B) + tidy <= q.close; m = s0 + ++i * B.everyMinutes) if (m >= q.open && i % n === unit % n) L.push(m); return L; }
export function bookedOn(text, key, q, V) {
  const ok = [], had = new Set(); let bad = 0, a = null; try { a = typeof text === 'string' && text && text.length < 200000 ? JSON.parse(text) : null; } catch (e) { return { ok, bad: 1 }; } if (a === null) return { ok, bad }; if (!Array.isArray(a)) return { ok, bad: 1 };
  for (const b of a.slice(0, MAX)) {
    if (!b || typeof b !== 'object' || typeof b.date !== 'string') { bad++; continue; } if (b.date !== key) continue; const k = KINDS.includes(b.kind) ? b.kind : null, A = k && V.attractions[k], B = A && A.book, m = typeof b.start === 'string' && HM.exec(b.start), at = m ? +m[1] * 60 + +m[2] : -1;
    if (!B || !A.ready || !Number.isInteger(b.unit) || b.unit < 0 || b.unit >= B.units || !startsOf(k, B, q, b.unit).includes(at)) { bad++; continue; } if (k === 'karts' && (kartType(B, q, at) === 'open' || q.karts === false)) { bad++; continue; } const id = `${k}-${b.unit}-${at}`; if (had.has(id)) continue; had.add(id);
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
