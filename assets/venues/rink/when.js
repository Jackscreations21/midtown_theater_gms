// THE RINK'S CALENDAR: dates, repeatable chance, and how busy a day is. Pure; no clock of its own. The holiday weeks are The Trapdoor's (assets/trapdoor/hours.json), copied in data.json.
import { makeHours, dateOf, keyOf, clock12 as clockM } from '../../trapdoor/hours.js';
export { dateOf, keyOf };
export const isDate = k => !!dateOf(k);
export const plus = (k, n) => { const d = dateOf(k); d.setDate(d.getDate() + n); return keyOf(d); };
export const dow = k => dateOf(k).getDay();                                   // 0 Sunday
export const monday = k => plus(k, -((dow(k) + 6) % 7));
export const between = (a, b) => Math.round((dateOf(b) - dateOf(a)) / 864e5);
export const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
export const rng = seed => { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
export const clock12 = secs => clockM(Math.floor(secs / 60));                 // '7:05 pm'
export const hm = s => { const [h, m] = s.split(':'); return (+h * 60 + +m) * 60; };
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const smooth = u => { u = u < 0 ? 0 : u > 1 ? 1 : u; return u * u * (3 - 2 * u); };
export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export function makeCalendar(data) {
  const H = makeHours({ holidayWeeks: data.holidayWeeks });
  const holiday = k => H.holiday(k), month = k => +k.slice(5, 7);
  const summer = k => month(k) >= 5 && month(k) <= 9;
  // which row of the timetable a day follows
  const type = k => { const d = dow(k), s = summer(k); if (d === 6 || d === 0) return (s ? 'summer ' : '') + (d ? 'saturday' : 'sunday'); if (holiday(k)) return 'holiday'; return (s ? 'summer ' : '') + ['', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday'][d]; };
  return { holiday, month, summer, type, pull: k => data.pull[month(k) - 1] };
}
