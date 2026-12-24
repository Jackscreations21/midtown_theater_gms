// THE TRAPDOOR'S HOURS: hours.json worked out for a day. No three.js, no clock of its own: the game and the website both import this.
//   const H = makeHours(json); H.day('2026-12-23', H.extended()) → { open: 480, close: 1380, type: 'weekend', why: 'Christmas and New Year' }   (minutes after midnight)
const HM = /^([01]\d|2[0-3]):([0-5]\d)$/, DAY = /^(\d{4})-(\d{2})-(\d{2})$/, pad = v => String(v).padStart(2, '0');
export const EXTENDED_KEY = 'midtown.trapdoor.extended';
const min = (s, d) => { const m = HM.exec(s); return m ? +m[1] * 60 + +m[2] : d; };
// a date key read with care → a local Date at noon (so no clock change moves the day), or null when there is no such day
export const dateOf = k => { const m = typeof k === 'string' && DAY.exec(k); if (!m) return null; const d = new Date(+m[1], +m[2] - 1, +m[3], 12); return d.getMonth() === +m[2] - 1 && d.getDate() === +m[3] ? d : null; };
export const keyOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const clock12 = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; const h = Math.floor(m / 60); return `${h % 12 || 12}:${pad(m % 60)} ${h < 12 ? 'am' : 'pm'}`; };
const plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12), monday = d => plus(d, -((d.getDay() + 6) % 7));
// what the website wrote, read as somebody else's text: only real days, no more than max of them
export function parseExtended(text, max = 400) { const ok = new Set(); let bad = 0, a = null; try { a = typeof text === 'string' && text.length < 20000 ? JSON.parse(text) : null; } catch (e) { return { ok, bad: 1 }; } if (a === null) return { ok, bad: 0 }; if (!Array.isArray(a)) return { ok, bad: 1 }; for (const k of a.slice(0, max)) { if (dateOf(k)) ok.add(k); else if (typeof k === 'string' && k.endsWith(' full') && dateOf(k.slice(0, 10)) && k.length === 15) ok.add(k); else bad++; } return { ok, bad }; }
export function makeHours(J) {
  J = J && typeof J === 'object' ? J : {}; const wd = J.weekday || {}, we = J.weekend || {}, W = { weekday: { open: min(wd.open, 600), close: min(wd.close, 1200) }, weekend: { open: min(we.open, 480), close: min(we.close, 1380) }, full: { open: min((J.fullWeekday || {}).open, 600), close: min((J.fullWeekday || {}).close, 1200) } }, ends = Array.isArray(J.weekendDays) ? J.weekendDays : [6, 0], cache = {};
  const from = (r, y) => { if (typeof r === 'string') return dateOf(`${y}-${r}`); if (r && r.weekOf) { const d = dateOf(`${y}-${r.weekOf}`); return d && monday(d); } const q = r && r.weekOfNth; if (!q) return null; let d; if (q.n > 0) { d = new Date(y, q.month - 1, 1, 12); d = plus(d, (q.weekday - d.getDay() + 7) % 7 + 7 * (q.n - 1)); } else { d = new Date(y, q.month, 0, 12); d = plus(d, -((d.getDay() - q.weekday + 7) % 7) + 7 * (q.n + 1)); } return monday(d); };
  const weeks = y => cache[y] ??= (J.holidayWeeks || []).map(h => { const a = from(h.from, y); if (!a) return null; let b = plus(a, 6); if (h.to) { b = dateOf(`${y}-${h.to}`); if (b && b < a) b = dateOf(`${y + 1}-${h.to}`); } return b && { name: String(h.name), from: keyOf(a), to: keyOf(b) }; }).filter(Boolean);
  const holiday = k => { const y = +k.slice(0, 4); for (const h of weeks(y).concat(weeks(y - 1))) if (k >= h.from && k <= h.to) return h.name; return null; };
  return { weekday: W.weekday, weekend: W.weekend, weeks, holiday, crowd: J.crowd || {}, key: (J.extended && J.extended.key) || EXTENDED_KEY,
    extended() { try { return parseExtended(localStorage.getItem(this.key), (J.extended && J.extended.max) || 400).ok; } catch (e) { return new Set(); } },
    // type: which hours it keeps ('weekday' | 'weekend'); why: null, 'weekend', the holiday week's name, or 'extended hours'
    day(k, ext) { const d = dateOf(k); if (!d) return null; const h = holiday(k), w = ends.includes(d.getDay()), x = !!(ext && ext.has(k)), type = h || w || x ? 'weekend' : 'weekday', full = type === 'weekday' && !!(ext && ext.has(k + ' full')); return { key: k, ...(full ? W.full : W[type]), type, curve: type === 'weekday' && !full && wd.curve || type, why: h || (w ? 'weekend' : x ? 'extended hours' : full ? 'full day' : null), holiday: h, extended: x, full }; },
    words(k, ext) { const q = this.day(k, ext); return q ? `${clock12(q.open)} to ${clock12(q.close)}` : ''; } };
}
