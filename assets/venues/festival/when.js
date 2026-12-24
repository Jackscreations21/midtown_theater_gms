// THE FESTIVAL'S DATES: which weekends the street closes, what he moved, what he added, and what hour of a festival day it is. Pure: no clock of its own.
//   const C = makeCalendar(data);  C.year(2027, since, choices) → [{ id, year, sat, sun, name, moved, … }] · C.on('2027-04-24', since, choices) → that festival with { day: 0 | 1 } or null
//   C.openings(['2027-01-17', …]): the opening nights, told by whoever knows them: no festival falls on one
//   choices (kept in the browser, read as somebody else's text): { moves: { '2027-spring': { to, on } }, extra: { '2027': { to, on } } }; on: the day he decided
import { dateOf, keyOf, clock12 as clockM } from '../../trapdoor/hours.js';
export { dateOf, keyOf };
export const isDate = k => !!dateOf(k), plus = (k, n) => { const d = dateOf(k); d.setDate(d.getDate() + n); return keyOf(d); }, dow = k => dateOf(k).getDay(), between = (a, b) => Math.round((dateOf(b) - dateOf(a)) / 864e5);
export const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
export const rng = seed => { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
export const clock12 = secs => clockM(Math.floor(secs / 60)), hm = s => { const [h, m] = s.split(':'); return (+h * 60 + +m) * 60; };
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v, smooth = u => { u = u < 0 ? 0 : u > 1 ? 1 : u; return u * u * (3 - 2 * u); };
const MONTHS = 'January February March April May June July August September October November December'.split(' '), DAYS = 'Sunday Monday Tuesday Wednesday Thursday Friday Saturday'.split(' ');
export const longDate = k => { const d = dateOf(k); return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`; }, weekend = k => { const a = dateOf(k), b = dateOf(plus(k, 1)); return a.getMonth() === b.getMonth() ? `${a.getDate()} and ${b.getDate()} ${MONTHS[a.getMonth()]}` : `${a.getDate()} ${MONTHS[a.getMonth()]} and ${b.getDate()} ${MONTHS[b.getMonth()]}`; };
export const nth = (y, q) => { if (q.n > 0) { const d = new Date(y, q.month - 1, 1, 12); d.setDate(1 + (q.weekday - d.getDay() + 7) % 7 + (q.n - 1) * 7); return keyOf(d); } const d = new Date(y, q.month, 0, 12); d.setDate(d.getDate() - (d.getDay() - q.weekday + 7) % 7); return keyOf(d); };
export const KEY = 'midtown.festival', NONE = { moves: {}, extra: {} }, clean0 = () => ({ moves: {}, extra: {} });
export function makeCalendar(data) {
  const Q = data.calendar, D = Object.fromEntries(Object.entries(data.day).filter(([, v]) => typeof v === 'string').map(([k, v]) => [k, hm(v)]));
  const spans = {}, never = y => spans[y] ??= Q.never.map(n => { if (n.nth) { const k = nth(y, n.nth); return { why: n.why, a: plus(k, -n.before), b: plus(k, n.after) }; } return { why: n.why, a: `${y}-${n.from}`, b: `${n.to < n.from ? y + 1 : y}-${n.to}` }; });
  let nights = []; const night = sat => nights.includes(sat) || nights.includes(plus(sat, 1)), memo = new Map(), openings = L => { if (L) { const k = [...new Set(L.filter(isDate))].sort(); if (k.join() !== nights.join()) { nights = k; memo.clear(); } } return nights; };
  // why a weekend (its Saturday) cannot have a festival, or null
  const barred = sat => shutTo(sat) || (night(sat) ? 'Not that weekend: an opening night' : null);
  function shutTo(sat) { if (!isDate(sat) || dow(sat) !== 6) return 'It has to be a Saturday and a Sunday'; const y = +sat.slice(0, 4), sun = plus(sat, 1), m = +sat.slice(5, 7); if (m < Q.months[0] || m > Q.months[1]) return 'Too cold: nobody takes a pitch in January or February'; for (const n of [...never(y - 1), ...never(y)]) if (sun >= n.a && sat <= n.b) return `Not that weekend: ${n.why}`; return null; }
  const apart = (a, L) => L.every(f => Math.abs(between(a, f.sat)) >= Q.clear);
  // the text he keeps, put right: only real dates, only what the calendar allows
  function clean(o) { const out = { moves: {}, extra: {} }; if (!o || typeof o !== 'object') return out; const ok = q => q && typeof q === 'object' && isDate(q.to) && isDate(q.on) && !shutTo(q.to) && between(q.on, q.to) >= Q.notice; for (const k of Object.keys(o.moves || {}).slice(0, 200)) { const m = /^(\d{4})-(spring|summer|autumn|winter|extra)$/.exec(k), q = o.moves[k]; if (m && ok(q) && q.to.slice(0, 4) === m[1]) out.moves[k] = { to: q.to, on: q.on }; } for (const k of Object.keys(o.extra || {}).slice(0, 60)) if (/^\d{4}$/.test(k) && ok(o.extra[k]) && o.extra[k].to.slice(0, 4) === k) out.extra[k] = { to: o.extra[k].to, on: o.extra[k].on }; return out; }
  const usual = (y, f) => { let k = nth(y, f.nth); for (let i = 0; i < 6 && barred(k); i++) k = plus(k, 7); return k; };
  // a year's festivals in order. since: the day he bought it (true: always his; false: never)
  function year(y, since = true, ch = NONE) {
    if (!since) return []; const mk = `${y}|${since}|${JSON.stringify(ch)}`; if (memo.has(mk)) return memo.get(mk); const C = clean(ch), first = since === true ? '0000-00-00' : plus(since, Q.lead), L = [];
    for (const f of data.festivals) { const id = `${y}-${f.id}`, x = f.extra ? C.extra[y] : null; if (f.extra && !x) continue; const was = x ? x.to : usual(y, f); L.push({ id, key: f.id, year: y, name: f.name, line: f.line, sign: f.sign, crowd: f.crowd, usual: was, sat: was, added: x ? x.on : null, moved: null, paid: 0 }); }
    // (in the order he decided them, so that a later decision never undoes an earlier one)
    for (const [id, m] of Object.entries(C.moves).sort((a, b) => a[1].on < b[1].on ? -1 : a[1].on > b[1].on ? 1 : 0)) { const f = L.find(q => q.id === id); if (!f || between(m.on, f.usual) < Q.notice || f.added && m.on < f.added) continue; if (apart(m.to, L.filter(g => g !== f))) { f.sat = m.to; f.moved = m.on; } }
    // an opening night put, since, on a weekend he had chosen: the festival gives way, to the next weekend it can have
    for (const f of L) if (night(f.sat)) { const o = L.filter(g => g !== f); let k = plus(f.sat, 7); for (let i = 0; i < 8 && (barred(k) || !apart(k, o)); i++) k = plus(k, 7); f.sat = k; }
    const out = L.filter(f => f.sat >= first).sort((a, b) => a.sat < b.sat ? -1 : 1).map(f => ({ ...f, sun: plus(f.sat, 1) })); if (memo.size > 80) memo.clear(); memo.set(mk, out); return out;
  }
  const on = (key, since = true, ch = NONE) => { if (!isDate(key)) return null; const d = dow(key); if (d !== 6 && d !== 0) return null; const sat = d === 6 ? key : plus(key, -1), f = year(+sat.slice(0, 4), since, ch).find(q => q.sat === sat); return f ? { ...f, day: d === 6 ? 0 : 1, date: key } : null; };
  const next = (key, since = true, ch = NONE) => { for (let y = +key.slice(0, 4); y < +key.slice(0, 4) + 3; y++) { const f = year(y, since, ch).find(q => q.sun >= key); if (f) return f; } return null; };
  // the weekends a festival (or a new one: id null) could go to, from today
  function free(y, id, today, since = true, ch = NONE) { const L = year(y, since, ch).filter(f => f.id !== id), out = [], lo = plus(today, Q.notice), first = since && since !== true ? plus(since, Q.lead) : lo; for (let k = nth(y, { n: 1, weekday: 6, month: 1 }); +k.slice(0, 4) === y; k = plus(k, 7)) if (k >= lo && k >= first && !barred(k) && apart(k, L)) out.push(k); return out; }
  /* ---- THE DAY. The kit stands over the Saturday night with the road still shut; only the stock goes home. t: seconds after midnight; a day before or after runs into it */
  // how far each stall is: up 0…1 the tent, stock 0…1, lamp; night: its sides are down
  const N = 64, r0 = i => ((i * 37) % N) / N, r1 = i => ((i * 23 + 11) % N) / N;
  function stall(i, day, t, o = {}) { const set = D.up + r0(i) * (hm('08:20') - D.up), S = 8.1 * 3600 + r1(i) * 5400, pack = D.close + 240 + r1(i) * 2400, strike = D.down + 1200 + r0(i) * 4300; o.up = day ? 1 - smooth((t - strike) / 200) : smooth((t - set) / 240); o.stock = smooth((t - S) / 420) * (1 - smooth((t - pack) / 420)); o.set = set; o.stockAt = S; o.pack = pack; o.strike = strike; o.side = day ? (t < S - 200 || t > pack + 420 && o.up > 0.5) ? 1 : 0 : t > pack + 500 ? 1 : 0; o.up = clamp(o.up, 0, 1); return o; }
  // what the street is like: null: nothing; else { shut, open, phase, words }
  function state(day, t) { if (day ? t >= D.clear : t < D.shut) return null; const open = t >= D.open && t < D.close, w = !day && t < D.vans ? 'The road is being closed' : t < D.vansOut && !day ? 'Setting up' : t < D.open ? (day && t < 7.5 * 3600 ? 'Shut for the night' : 'Nearly ready') : open ? `Open until ${clock12(D.close)}` : t < D.sweep ? (day ? 'Packing up' : t > 21.7 * 3600 ? 'Shut for the night' : 'Closing for the night') : day ? 'Sweeping the street' : 'Shut for the night'; return { shut: true, open, phase: w, t, day }; }
  return { D, barred, openings, clean, year, on, next, free, usual, stall, state, never, weather(key) { let r = rng(hash(key + '|weather'))(); for (const w of data.weather) { if (r < w[1]) return { name: w[0], k: w[2] }; r -= w[1]; } return { name: data.weather[0][0], k: data.weather[0][2] }; } };
}
