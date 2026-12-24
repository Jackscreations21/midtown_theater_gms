// THE PERSIMMON'S MONEY. Pure: a day's figures from its date, his choices of film and the day he bought it. What is counted is what is seen: every ticket is somebody's seat, every order somebody's popcorn.
//   const K = makeBooks(rates); K.lines('2027-01-02', { t: 86400, since: '2026-12-26', choices }) → [[name, why, [[what, amount] …]] …]: money in above nought, money out below
import { makeDays } from './times.js'; import { AREA } from './plan.js'; import { dateOf, plusDays, money, clock12 } from './util.js'; import { weekOf } from './films.js';
const R = Math.round, N = n => n.toLocaleString('en-US');
export const SQFT = R(AREA * 10.7639);
export function makeBooks(rates, days = makeDays(rates)) {
  const Q = rates;
  // people at work at second t, and the hours paid up to it
  const crew = (D, role, t) => role.hours ? 0 : D.type === 'big' || (D.day === 5 && t >= 61200) ? role.busy : role.quiet;
  function hours(D, role, t) { const a = D.open - 1800, b = D.close + 1800; if (role.hours) return role.hours * Math.max(0, Math.min(1, t / 86400)); const cut = D.type !== 'big' && D.day === 5 ? 61200 : null, seg = (x, y, n) => Math.max(0, Math.min(t, y) - x) / 3600 * n; return cut ? seg(a, cut, role.quiet) + seg(cut, b, role.busy) : seg(a, b, crew(D, role, a)); }
  function day(key, { t = 86400, since = null, choices = null } = {}) {
    if (since !== null && key < since) return null; const D = days.day(key, choices), end = t >= 86400 ? 1e9 : t, f = Math.min(1, t / 86400), S = D.shows.filter(s => s.start <= end), films = {}, who = { adult: 0, child: 0, senior: 0 };      // (a whole day takes its last shows with it, past midnight)
    let tickets = 0, share = 0, heads = 0, stand = 0, orders = 0; for (const s of S) { const q = films[s.film.id] ??= { film: s.film, week: s.week, pct: s.share, shows: 0, sold: 0, cap: 0, takes: 0 }; q.shows++; q.sold += s.sold; q.cap += s.cap; q.takes += s.tickets; tickets += s.tickets; share += s.tickets * s.share / 100; heads += s.sold; for (const p of s.parties) { for (const w of p.who) who[w]++; if (p.order.length) { orders++; stand += p.spend; } } }
    const ads = heads * Q.screenAds, takes = tickets + stand, wages = Q.staff.roles.map(r => ({ name: r.name, h: hours(D, r, end), rate: r.rate })), pay = wages.reduce((n, w) => n + w.h * w.rate, 0), yr = SQFT / 365;
    return { key, D, shows: S, films: Object.values(films).sort((a, b) => b.takes - a.takes), heads, who, tickets, share, stand, orders, ads, takes, wages, pay, extra: pay * Q.staff.extraPct / 100, rent: yr * Q.place.sqFtYear * f, power: yr * Q.powerSqFtYear * f, insurance: Q.insuranceDay * f, upkeep: Q.upkeep.map(u => [u.name, u.amount * f]), stock: stand * Q.stand.stockPct / 100, card: takes * Q.cardPct / 100, advertising: takes * Q.advertisingPct / 100 };
  }
  function lines(key, o = {}) {
    const d = day(key, o); if (!d) return []; const so = (o.t ?? 86400) < 86400 ? ' so far' : '', L = [];
    L.push(['Cinema tickets', `${N(d.heads)} people at ${d.shows.length} showings${so}`, d.films.map(q => [`${q.film.title}: ${N(q.sold)} tickets at ${q.shows} showing${q.shows > 1 ? 's' : ''}`, R(q.takes)])]);
    L.push(['The films’ share', 'What the distributors take of each film’s tickets: most in its first weeks', d.films.map(q => [`${q.film.title}, week ${q.week + 1}: ${q.pct}%`, -R(q.takes * q.pct / 100)])]);
    L.push(['Popcorn, drinks and sweets', `${N(d.orders)} orders${so}`, [[`${N(d.orders)} orders, ${money(d.heads ? d.stand / d.heads : 0)} a head`, R(d.stand)]]]); L.push(['Popcorn, syrup and cups bought in', `${Q.stand.stockPct}% of the stand`, [['Stock for the stand', -R(d.stock)]]]); L.push(['Advertisements on the screens', 'Paid by the head', [['Local advertisers', R(d.ads)]]]);
    L.push(['Cinema staff', 'Hours really worked', [...d.wages.map(w => [`${w.name}: ${N(R(w.h * 10) / 10)} hours at $${w.rate.toFixed(2)}`, -R(w.h * w.rate)]), [`Payroll tax and insurance (${Q.staff.extraPct}%)`, -R(d.extra)]]]);
    L.push(['Rent, power and insurance', `${N(SQFT)} square feet, rented: the price bought the business, not the space`, [['Rent', -R(d.rent)], ['Electricity, gas and water', -R(d.power)], ['Insurance', -R(d.insurance)]]]); L.push(['Repairs and new machines', 'Every day', d.upkeep.map(([n, a]) => [n, -R(a)])]); L.push(['Card fees and advertising', 'A share of what it takes', [[`Card fees (${Q.cardPct}%)`, -R(d.card)], [`Advertising (${Q.advertisingPct}%)`, -R(d.advertising)]]]);
    return L.map(l => [l[0], l[1], l[2].filter(p => p[1])]).filter(l => l[2].length);
  }
  const net = (key, o) => lines(key, o).reduce((n, l) => n + l[2].reduce((m, p) => m + p[1], 0), 0);
  const week = (key, o = {}) => { const a = weekOf(key); let n = 0; for (let i = 0; i < 7; i++) n += net(plusDays(a, i), o); return n; };
  // what a week's choice would do, before he makes it: the seven days added up
  function forecast(key, choices) { const a = weekOf(key), by = {}; let n = 0, heads = 0; for (let i = 0; i < 7; i++) { const k = plusDays(a, i), d = day(k, { choices }); n += net(k, { choices }); heads += d.heads; for (const s of d.shows) { const q = by[s.screen] ??= { sold: 0, cap: 0, takes: 0, share: 0, stand: 0, shows: 0 }; q.sold += s.sold; q.cap += s.cap; q.takes += s.tickets; q.share += s.tickets * s.share / 100; q.stand += s.stand; q.shows++; } } return { net: n, heads, screens: by }; }
  return { rates: Q, days, day, lines, net, week, forecast, crew, hours, clock12, dateOf, print: JSON.stringify(Q).length + '|' + AREA };
}
