// THE SCHOOL'S YEAR: three terms, a half-term in each, the holidays with their workshop weeks, and the showcase that ends a term. Pure, from the date alone.
//   dayOf('2027-02-16') → { date, kind: 'term' | 'workshop' | 'showcase' | 'closed', term, week, name, why }
import { plus, dow, daysBetween, hash, words } from './when.js';
const pad = n => String(n).padStart(2, '0'), ymd = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`, mondayFrom = k => plus(k, (8 - dow(k)) % 7);
const nth = (y, m, wd, n) => { const a = ymd(y, m, 1); return plus(a, (wd - dow(a) + 7) % 7 + (n - 1) * 7); };
const memo = new Map();
// the terms that begin in a year. weeks counts the half-term; its number is `half` (from 1); the last weekend is the showcase
export function termsOf(y) {
  if (memo.has(y)) return memo.get(y); const T = [], add = (id, name, start, weeks, half) => T.push({ id: `${y}-${id}`, name: `${name} term ${y}`, short: name, start, weeks, half, halfStart: plus(start, (half - 1) * 7), end: plus(start, weeks * 7 - 1), shows: [plus(start, weeks * 7 - 2), plus(start, weeks * 7 - 1)], teaching: weeks - 1 });
  add('winter', 'Winter', mondayFrom(ymd(y, 1, 3)), 11, 7);
  const spring = mondayFrom(ymd(y, 4, 5)), lastMonMay = plus(nth(y, 6, 1, 1), -7), memorial = lastMonMay.slice(5, 7) === '05' ? lastMonMay : plus(lastMonMay, 7); add('spring', 'Spring', spring, 12, daysBetween(spring, memorial) / 7 + 1);
  add('autumn', 'Autumn', plus(nth(y, 9, 1, 1), 7), 14, 7); memo.set(y, T); return T;
}
export const termAt = k => { const y = +k.slice(0, 4); return termsOf(y).find(t => k >= t.start && k <= t.end) || null; };
export const termById = id => { const [y] = String(id).split('-'); return /^\d{4}-(winter|spring|autumn)$/.test(id) ? termsOf(+y).find(t => t.id === id) : null; };
export const nextTerm = k => { const y = +k.slice(0, 4); return [...termsOf(y), ...termsOf(y + 1)].find(t => t.start > k); };
export const lastTerm = k => { const y = +k.slice(0, 4); return [...termsOf(y - 1), ...termsOf(y)].filter(t => t.start <= k).pop(); };
// workshop weeks outside the terms: the summer's five, one at Easter's end, three days after Christmas
export function holidayWeeks(y) { const T = termsOf(y), a = mondayFrom(plus(T[1].end, 6)), L = []; for (let i = 0; i < 5; i++) L.push({ id: `${y}-summer-${i + 1}`, name: `Summer workshop, week ${i + 1} of 5`, start: plus(a, i * 7), days: 5 }); L.push({ id: `${y}-spring-break`, name: 'Spring break workshop', start: plus(T[1].start, -7), days: 5 }); const m = mondayFrom(ymd(y, 12, 26)); if (m.slice(0, 4) === String(y) && +m.slice(8) <= 29) L.push({ id: `${y}-new-year`, name: 'New Year workshop', start: m, days: 3 }); return L; }
export function closedWhy(k) { const md = k.slice(5), y = +k.slice(0, 4); if (md >= '12-24' && md <= '12-26') return 'Christmas'; if (md === '12-31' || md === '01-01') return 'New Year'; if (md === '07-04') return 'Independence Day'; const th = nth(y, 11, 4, 4); if (k >= th && k <= plus(th, 3)) return 'Thanksgiving'; return null; }
export function dayOf(k) {
  const why = closedWhy(k), t = termAt(k), wd = dow(k); if (why) return { date: k, kind: 'closed', term: t, name: why, why };
  if (t) { const week = Math.floor(daysBetween(t.start, k) / 7) + 1; if (week === t.half) return wd >= 1 && wd <= 5 ? { date: k, kind: 'workshop', term: t, week, shop: { id: `${t.id}-half`, name: 'Half-term workshop', start: t.halfStart, days: 5 }, day: wd, name: `Half-term workshop, day ${wd} of 5` } : { date: k, kind: 'closed', term: t, week, name: 'Half-term', why: 'Half-term weekend' }; if (week === t.weeks && (wd === 6 || wd === 0)) return { date: k, kind: 'showcase', term: t, week, name: 'Showcase weekend' }; return { date: k, kind: 'term', term: t, week, name: `${t.name}, week ${week}` }; }
  const y = +k.slice(0, 4), w = holidayWeeks(y).find(q => k >= q.start && daysBetween(q.start, k) < q.days); if (w) { const day = daysBetween(w.start, k) + 1; return { date: k, kind: 'workshop', term: null, shop: w, day, name: `${w.name}, day ${day} of ${w.days}` }; }
  return { date: k, kind: 'closed', term: null, name: 'Holidays', why: 'The holidays' };
}
// the last-but-one night's ordinary reading for the board outside
export const showcaseWords = t => `${words(t.shows[0]).replace(/^\w+ /, '')} and ${words(t.shows[1]).replace(/^\w+ /, '')}`; void hash;
