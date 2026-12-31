// THE MONEY: the books. A game's ledger, no real money anywhere (docs/money.md). Pure: no page, no three.js, no clock of its own, so
// tools/money-check.mjs runs the same code in node. Every day's figures are worked out from its date alone (rates.json, the houses'
// timetable, the building's own crowd), so they are the same at every load and go on while nobody is watching.
//   const L = makeLedger({ rates, houses, venue });
//   L.day('2026-12-26')         the whole day      L.day('2026-12-26', secs)   that day up to a moment (seconds after midnight)
//   → { key, income, cost, net, groups: [{ id, name, note, income, cost, net, lines: [{ name, why, amount, parts: [[what, amount]] }] }] }
// houses: { vw: { show, curtain, matinee, matineeDays, opens: 'YYYY-MM-DD' | null, dark: { 'YYYY-MM-DD': why } }, … } (minutes of the day)
// venue: venue.js's days (or null: no Trapdoor). Whole dollars all through: a line is the sum of its parts, a group of its lines, a day of its groups.
import { makeOwn } from './own.js';
const DAY = /^(\d{4})-(\d{2})-(\d{2})$/, pad = n => String(n).padStart(2, '0'), R = Math.round, sum = (L, f) => L.reduce((n, x) => n + f(x), 0);
export const dateOf = k => { const m = typeof k === 'string' && DAY.exec(k); if (!m) return null; const d = new Date(+m[1], +m[2] - 1, +m[3], 12); return d.getMonth() === +m[2] - 1 && d.getDate() === +m[3] ? d : null; };
export const keyOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const plusDays = (k, n) => { const d = dateOf(k); return keyOf(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12)); };
export const daysFrom = (a, b) => Math.round((Date.UTC(...ymd(b)) - Date.UTC(...ymd(a))) / 864e5);
const ymd = k => { const m = DAY.exec(k); return [+m[1], +m[2] - 1, +m[3]]; };
export const clock12 = m => { m = ((Math.floor(m) % 1440) + 1440) % 1440; const h = Math.floor(m / 60); return `${h % 12 || 12}:${pad(m % 60)} ${h < 12 ? 'am' : 'pm'}`; };
export const money = n => `${n < 0 ? '−' : ''}$${Math.abs(R(n)).toLocaleString('en-US')}`;
const minutes = s => { const m = /^(\d{1,2}):(\d{2})$/.exec(s); return m ? +m[1] * 60 + +m[2] : NaN; };

/* ---- how many come: the game's own rule for a house (midtown.html: mdaSeed, vwaHash and each house's `fill`), so that the money is the people in the seats */
const seedOf = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const hash01 = n => { let h = (n * 2654435761) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13; return (h >>> 0) / 4294967296; };
export function fillOf(sell, h, key, C, matinee) { return sell.fixed !== undefined ? sell.fixed : sell.base + sell.spread * hash01(seedOf(`${h}|${key}|${R(C)}`) + sell.salt) + (matinee ? sell.matinee : 0); }
export function soldOf(H, h, key, C, matinee) { return Math.min(H.reach, R((H.sell.of === 'reach' ? H.reach : H.seats) * Math.min(H.sell.most ?? 1, fillOf(H.sell, h, key, C, matinee)))); }

export const FLOORS = [['f1', '1st floor: the lobby, cafe and party rooms'], ['f2', '2nd floor: the escape rooms'], ['f3', '3rd floor: the arcade'], ['f4', '4th floor: bowling'], ['f5', '5th floor: axes and darts'], ['b1', 'Underground'], ['yard', 'The courtyard: go-karts'], ['all', 'The whole building']];
const FLOOR_OF = { escape: 'f2', arcade: 'f3', bowling: 'f4', lasertag: 'b1', minigolf: 'b1', karts: 'yard', axe: 'f5', climb: 'f3', vr: 'f1' };
const line = (name, why, parts) => { parts = parts.filter(p => p[1]); return { name, why, parts, amount: sum(parts, p => p[1]) }; };
const group = (id, name, note, lines) => { const income = sum(lines, l => sum(l.parts, p => Math.max(0, p[1]))), cost = -sum(lines, l => sum(l.parts, p => Math.min(0, p[1]))); return { id, name, note, lines, income, cost, net: income - cost }; };

// sales: the theatres' bars, stands, premium and rush seats (assets/foh/sales/takings.js; venue.js brings it), or left out
// own: what he owns and owes (own.js; venue.js brings it), or left out: then only the loan he started with
// sponsors: () → { due(key) → [{ name, company, amount, n, of }] }, what is paid on a date (sponsors.js), or left out
export function makeLedger({ rates, houses, venue = null, start = rates.start.date, sponsors = null, sales = venue && venue.sales || null, own = venue && venue.own || null }) {
  own ??= bareOwn(rates); const cache = new Map(), S = { ...rates.start, date: start }, loan = S.how === 'loan' ? S.loan : null, seed = loan ? loan.amount : S.cash;
  const holidayOf = key => { const md = key.slice(5); for (const [a, b, n] of rates.calendar.holidays) if (a <= b ? md >= a && md <= b : md >= a || md <= b) return n; return null; };
  // what the day does to a seat's price
  function priceDay(key, matinee) { const C = rates.calendar, h = holidayOf(key), d = dateOf(key).getDay(); return h ? [C.holiday, h + ' prices'] : matinee || d === 5 || d === 6 ? [C.weekend, 'weekend prices'] : [C.weekday, 'weekday prices']; }
  // a house's performances on a date (the page's own rule: hsPerfs), or the reason there is none
  function perfs(h, key) {
    const H = houses[h]; if (!H.opens) return { why: 'No opening date yet' }; if (key < H.opens) return { why: `Opens ${longDate(H.opens)}` }; if (H.closes && key > H.closes) return { why: `Closed ${longDate(H.closes)}` }; const off = H.dark && H.dark[key]; if (off) return { why: `No show today (${off})` };
    const two = (H.matineeDays.includes(dateOf(key).getDay()) || !!(venue && venue.H && venue.H.matinee && venue.H.matinee(key))) && key !== H.opens;      /* (weekends, and every day of a holiday week: assets/trapdoor/hours.json) */ return { at: two ? [H.matinee, H.curtain] : [H.curtain] };
  }
  const bandsOf = (Q, n, k) => { let left = n; return Q.bands.map((b, i) => { const m = i === Q.bands.length - 1 ? left : Math.min(left, R(n * b.share)); left -= m; return [b, m, R(b.price * k)]; }); };
  // the performances played by second t: tickets sold, seats there are to sell, takings, and what is left of a dollar after royalties and fees (for the online businesses, assets/money/online/)
  const gate = (key, t = 86400) => { const out = []; for (const h of Object.keys(rates.houses)) if (houses[h]) { const Q = rates.houses[h], A = perfs(h, key).at || [], keep = 1 - sum(Q.share, c => c.pct) / 100; A.forEach((C, i) => { if (t < C * 60) return; const m = i < A.length - 1, n = soldOf(Q, h, key, C, m); if (n) out.push({ h, C, sold: n, reach: Q.reach, takes: sum(bandsOf(Q, n, priceDay(key, m)[0]), b => b[1] * b[2]), keep }); }); } return out; };
  function show(h, key, C, matinee) {
    const Q = rates.houses[h], n = soldOf(Q, h, key, C, matinee), [k, say] = priceDay(key, matinee), parts = bandsOf(Q, n, k).map(([b, m, p]) => [`${m.toLocaleString('en-US')} × ${b.name.toLowerCase()} at ${money(p)}`, m * p]);
    const takes = sum(parts, p => p[1]), costs = Q.show.map(c => [c.name, -c.amount]).concat(Q.share.map(c => [`${c.name} (${c.pct}% of the tickets)`, -R(takes * c.pct / 100)])), at = clock12(C), more = sales ? sales.lines({ house: h, date: key, curtain: C, matinee, sold: n, seats: Q.sell.of === 'reach' ? Q.reach : Q.seats, reach: Q.reach, k }).map(l => line(...l)) : [];
    return { sold: n, takes, lines: [line(`Tickets, the ${at} show`, `${n.toLocaleString('en-US')} of ${(Q.sell.of === 'reach' ? Q.reach : Q.seats).toLocaleString('en-US')} seats sold, ${say}`, parts), line(`Running the ${at} show`, 'Paid at every performance', costs), ...more] };
  }
  function house(h, key, t) {
    const Q = rates.houses[h], P = perfs(h, key), f = Math.min(1, t / 86400), lines = []; let to = null;
    (P.at || []).forEach((C, i) => { if (t < C * 60) { to ??= C; return; } lines.push(...show(h, key, C, P.at.length > 1 && i < P.at.length - 1).lines); });
    lines.push(line('Keeping the building', P.at ? 'Every day, show or not' : 'Paid even with no show', Q.day.map(c => [c.name, -R(c.amount * f)])));
    const note = !P.at ? P.why + ': nothing coming in' : to !== null ? `Next show ${clock12(to)}` : `${P.at.length} show${P.at.length > 1 ? 's' : ''}${t < 86400 ? ' played' : ''}`;
    return group(h, `${Q.name} · ${houses[h].show}`, note, lines);
  }
  function trapdoor(key, t) {
    if (!venue) return []; const V = venue.day(key), T = rates.trapdoor, D = V.hours; if (V.shut) {      // not open yet: what an owner pays, the insurance and a little power, nobody's wages
      const B = T.building, f = Math.min(1, t / 86400), n = V.floors, yr = B.floorSqFt * n / 365, N = x => x.toLocaleString('en-US'); return [group('td-all', 'The Trapdoor', `Not open yet: ${V.shut === 'tba' ? 'opening to be announced' : 'opens ' + longDate(V.shut)}`, [line('Owning the building', `His own: no rent. ${N(B.floorSqFt * n)} square feet on ${n} floors`, B.owner.map(o => [o.name, -R(yr * o.sqFtYear * f)])), line('Power and insurance', 'A closed building: the heating low, a few lights', [[`Electricity, gas and water, at ${B.shutPowerPct}% of an open day`, -R(yr * B.powerSqFtYear * B.shutPowerPct / 100 * f)], ['Insurance', -R(B.insuranceDay * f)]])])]; }
    const we = D.type === 'weekend', A = new Set(V.open), f = Math.min(1, t / 86400), G = {}, add = (k, l) => { if (l.parts.length) (G[k] ??= []).push(l); };
    const L = k => (V.visits[k] || []).filter(v => v.at <= t), heads = l => sum(l, v => v.size), N = n => n.toLocaleString('en-US'); let takes = 0;
    const sale = (k, floor, name, why, parts) => { const l = line(name, why, parts); takes += l.amount; add(floor, l); const s = T.stock[k]; if (s && l.amount) add(floor, line(s.name, `${s.pct}% of what it takes`, [[s.name, -R(l.amount * s.pct / 100)]])); };
    const each = (k, floor, name, what) => { const l = L(k), n = heads(l); sale(k, floor, name, `${N(n)} people in ${N(l.length)} groups${t < 86400 ? ' so far' : ''}`, [[`${N(n)} × ${what} at ${money(T.sales[k].each)}`, n * T.sales[k].each]]); };
    if (A.has('escape')) { const E = T.sales.escape, l = L('escape'), pk = v => we || (dateOf(key).getDay() === 5 && v.at >= minutes(E.peakFrom) * 60), a = heads(l.filter(v => !pk(v))), b = heads(l.filter(pk)); sale('escape', 'f2', 'Escape-room tickets', `${N(a + b)} people in ${N(l.length)} groups${t < 86400 ? ' so far' : ''}`, [[`${N(a)} × players at ${money(E.each)}`, a * E.each], [`${N(b)} × players at the busy times' ${money(E.peak)}`, b * E.peak]]); }
    if (A.has('arcade')) { each('arcade', 'f3', 'Arcade play cards', 'players'); const q = V.gift && V.gift(t); if (q) sale('gift', 'f3', 'The Keyhole, the arcade\'s gift shop', `${N(q.buyers)} groups bought something`, q.items.map(i => [`${q.sold[i.id] || 0} × ${i.name} at ${money(i.price)}`, (q.sold[i.id] || 0) * i.price])); }
    if (A.has('bowling')) { const B = T.sales.bowling, l = L('bowling'), ev = minutes(B.eveningFrom) * 60, tier = { weekday: 0, evening: 0, weekend: 0 }; for (const v of l) tier[we ? 'weekend' : v.at >= ev ? 'evening' : 'weekday']++; const n = heads(l);
      sale('bowling', 'f4', 'Lanes and shoes', `${N(n)} people on ${N(l.length)} lane bookings`, [...Object.entries(tier).map(([k, m]) => [`${N(m)} × a lane for an hour, ${k === 'weekend' ? 'weekend or holiday' : k === 'evening' ? 'weekday evening' : 'weekday'}, at ${money(B[k])}`, m * B[k]]), [`${N(n)} × shoe hire at ${money(B.shoes)}`, n * B.shoes]]); }
    if (A.has('lasertag')) each('lasertag', 'b1', 'Laser tag', 'players'); if (A.has('minigolf')) each('minigolf', 'b1', 'Glow mini golf', 'rounds'); if (A.has('axe')) each('axe', 'f5', 'Axes and darts', 'half hours'); if (A.has('climb')) each('climb', 'f3', 'Climbing', 'sessions'); if (A.has('vr')) each('vr', 'f1', 'Virtual reality', 'goes'); if (A.has('karts')) each('karts', 'yard', 'Go-kart heats', 'drivers'); if (V.yard) add('yard', line('The courtyard, open or not', 'Every day', [['Property tax on the land', -R(T.yard.taxDay * f)], ['Extra insurance for a kart track', -R(T.yard.insuranceDay * f)], ['Chargers and yard lights', -R(T.yard.powerDay * f)]]));
    if (V.building) { each('cafe', 'f1', 'The cafe', 'customers'); const P = T.sales.party, l = L('party'), n = heads(l); sale('party', 'f1', 'Party rooms', `${N(l.length)} parties, ${N(n)} people`, [[`${l.length} × a party room at ${money(P.room)}`, l.length * P.room], [`${N(n)} × party food and a host at ${money(P.each)}`, n * P.each]]); each('shop', 'f1', 'The shop', 'customers');
      { const l = L('package'), by = {}; for (const v of l) { const q = by[v.name] ??= { n: 0, each: v.each, g: new Set() }; q.n += v.size; q.g.add(v.group); } if (l.length) sale('package', 'f1', 'Birthday packages', `${new Set(l.map(v => v.group)).size} parties, ${N(heads(l))} people, everything in one price`, Object.entries(by).map(([k, q]) => [`${N(q.n)} × ${k} at ${money(q.each)}`, q.n * q.each])); }
      { const by = {}; for (const v of L('corp')) { const q = by[v.group] ??= { n: 0, v }; q.n += v.size; } for (const q of Object.values(by)) { const o = q.v.option, sum1 = q.n * o.each; sale('corp', FLOOR_OF[o.kinds[0]], `Company booking: ${q.v.name}`, `${o.name}, ${q.n} people`, [[`${q.n} × ${o.name.toLowerCase()} at ${money(o.each)}`, sum1], ...(sum1 < o.least ? [[`Made up to the least for an evening, ${money(o.least)}`, o.least - sum1]] : []), ...(q.v.fee && q.v.at < D.open * 60 ? [['Opening up early for them', q.v.fee]] : [])]); } }
      // the summer camps (assets/trapdoor/extras/camps.js)
      { const l = L('camp'), E = venue.V && venue.V.camps, by = {}; for (const v of l) { const g = by[v.group] ??= { n: 0, name: v.name }; g.n += v.size; } if (l.length && E) sale('camp', 'f1', 'Summer camps', `${Object.keys(by).length} camp${Object.keys(by).length === 1 ? '' : 's'}, ${N(heads(l))} children, two things to do and lunch in one price`, Object.values(by).map(g => [`${g.name}: ${N(g.n)} children at ${money(E.each)}`, g.n * E.each])); }
      // pictures, lockers, socks (assets/trapdoor/extras/sundries.js)
      { const by = {}; for (const q of V.visits.sundries || []) if (q.at <= t) { const o = (by[q.k] ??= {})[q.where] ??= { n: 0, price: q.price }; o.n += q.n; } const at = { f1: 'the machine by the photo wall', yard: 'the kart hut', f3: 'the climbing desk', f4: 'the shoe counter' }; for (const [k, name, what] of [['photo', 'Photographs', 'pictures'], ['locker', 'Lockers', 'lockers'], ['sock', 'Socks', 'pairs of socks']]) if (by[k]) { const E = Object.entries(by[k]), n = sum(E, e => e[1].n); sale(k, 'f1', name, `${N(n)} ${what}${t < 86400 ? ' so far' : ''}`, E.map(([w, o]) => [k === 'locker' ? `${N(o.n)} lockers at ${money(o.price)}` : `${N(o.n)} ${o.n === 1 ? what.replace('pictures', 'picture').replace('pairs', 'pair') : what} at ${at[w]}, ${money(o.price)} each`, o.n * o.price])); } }
      // the combo wristbands: every ticket is counted on its own floor at its full price, and what the band takes off is here
      { const l = L('pass'), worth = v => sum(v.does, d => d.k === 'bowling' ? (we ? T.sales.bowling.weekend : d.at >= minutes(T.sales.bowling.eveningFrom) * 60 ? T.sales.bowling.evening : T.sales.bowling.weekday) + v.size * T.sales.bowling.shoes : v.size * ((T.sales[d.k] || {}).each || 0)), by = {}; for (const v of l) { const q = by[v.name] ??= { n: 0, off: v.off, w: 0 }; q.n += v.size; q.w += worth(v); } if (l.length) add('f1', line('Combo wristbands: the discount', `${N(heads(l))} people bought two or three things together`, Object.entries(by).map(([k, q]) => [`${N(q.n)} × ${k}, ${q.off}% off ${money(q.w)}`, -R(q.w * q.off / 100)]))); }
      // the members: each pays on the day of the month they joined, taken from their cards at 9:00 am
      if (V.members && t >= 32400 && V.members.bills.length) { const m = V.members; sale('members', 'f1', 'Members', `${N(m.n)} members; ${N(sum(m.bills, b => b.n))} of them pay today`, m.bills.map(b => [`${N(b.n)} × ${b.name}, a month, at ${money(b.price)}`, b.n * b.price])); }
      for (const [k, fl, name, who] of [['bowling', 'f4', 'The bowling league', 'bowlers'], ['karts', 'yard', 'The kart league', 'drivers']]) { const l = L('league').filter(v => v.kind === k); if (l.length) sale('league', fl, name, 'League night', [[`${N(heads(l))} ${who} at ${money(l[0].each)} for the night`, heads(l) * l[0].each]]); } }
    // the wages: the hours really worked up to now, role by role (V.wages: the staff's own roster and their quiet-day rules), times the rate; and the people the
    // roster has not got (rates.json's roles: the go-kart crew), for the hours the building is open and a little round them
    const W = T.wages, a = (D.open - W.aroundHours * 30) * 60, b = (D.close + W.aroundHours * 30) * 60, hrs = (b - a) / 3600, wf = Math.max(0, Math.min(1, (t - a) / (b - a))), worked = V.wages ? V.wages(t) : [], H1 = n => (Math.round(n * 10) / 10).toLocaleString('en-US');
    if (!V.off) for (const [fl] of FLOORS) { const rows = worked.filter(r => r.floor === fl).concat(W.roles.filter(r => r.floor === fl && (!r.for || A.has(r.for))).map(r => ({ ...r, hours: (we ? r.weekend : r.weekday) * hrs * wf }))); if (!rows.length) continue; const parts = rows.map(r => [`${r.name}: ${H1(r.hours)} hours at $${r.rate.toFixed(2)}`, -R(r.hours * r.rate)]); parts.push([`Payroll tax and insurance (${W.extraPct}%)`, R(sum(parts, p => p[1]) * W.extraPct / 100)]); add(fl, line('Wages', `${H1(sum(rows, r => r.hours))} hours worked${t < 86400 ? ' so far' : ''}; when it is quiet some go home`, parts)); }
    // upkeep: every day, all day
    const Q = T.repairs, B = T.building, fix = (k, fl, name) => { if (Q[k]) add(fl, line(name, V.off && k !== 'all' ? 'Shut today: nothing to mend, but the money put by goes on' : 'Every day', Q[k].filter(c => !V.off || k === 'all' || /^Put by/.test(c.name)).map(c => [c.name, -R(c.amount * f)]))); }; for (const k of A) fix(k, FLOOR_OF[k], `Repairs: ${{ escape: 'the escape rooms', arcade: 'the arcade', bowling: 'bowling', lasertag: 'laser tag', minigolf: 'mini golf', karts: 'the go-karts', axe: 'axes and darts', climb: 'the climbing hall', vr: 'virtual reality' }[k]}`); if (V.building) fix('f1', 'f1', 'Repairs: the lobby and cafe'); fix('all', 'all', 'Looking after the building');
    const used = new Set([...A].filter(k => k !== 'karts').map(k => FLOOR_OF[k])); if (V.building) used.add('f1'); const yr = B.floorSqFt / 365, n = used.size;
    { const all = venue.floors; add('all', line('Owning the building', `His own: no rent. ${N(B.floorSqFt * all)} square feet on ${all} floors`, B.owner.map(o => [o.name, -R(yr * all * o.sqFtYear * f)]))); }
    add('all', line('Power, water and insurance', 'Every day', [[V.off ? `Electricity, gas and water, at ${B.shutPowerPct}% of an open day` : 'Electricity, gas and water', -R(yr * n * B.powerSqFtYear * (V.off ? B.shutPowerPct / 100 : 1) * f)], ['Insurance', -R(B.insuranceDay * f)]]));
    add('all', line('Card fees and advertising', 'A share of what the building takes', [[`Card fees (${B.cardPct}%)`, -R(takes * B.cardPct / 100)], [`Advertising (${B.advertisingPct}%)`, -R(takes * B.advertisingPct / 100)]]));
    const open = `${clock12(D.open)} to ${clock12(D.close)}`; return FLOORS.filter(([k]) => G[k]).map(([k, name]) => group('td-' + k, name, k === 'all' ? V.off ? 'Shut today: the hours planner reckoned every opening would lose more' : `Open ${open}${D.why ? ', ' + D.why.replace(/^weekend$/, 'the weekend') : ''}${D.planned ? ', by the hours planner' : ''}` : '', G[k]));
  }
  // the loan he started with (its payments, with every other loan's, are own.js's)
  const pay = (() => { if (!loan) return null; const r = loan.ratePct / 1200, n = loan.years * 12; return { n, r, each: R(loan.amount * r / (1 - (1 + r) ** -n)) }; })();
  // the sponsors: a payment on the day of the month each began
  const due = key => sponsors && key >= S.date ? sponsors().due(key) : [], sponsorDay = (key, t) => { const L = t < 9 * 3600 ? [] : due(key); return L.length ? group('sponsors', 'The sponsors', `${L.length} payment${L.length > 1 ? 's' : ''} today`, L.map(d => line(d.company, `For their name on ${d.name}`, [[`Month ${d.n} of ${d.of}`, d.amount]]))) : null; }, dueK = key => { const L = due(key); return L.length ? '|s' + sum(L, d => d.amount) : ''; };
  // ---- a day
  // the shows, The Trapdoor and the sponsors: kept once worked out. What he owns and owes (own.js) is added to them afresh: it is quick, and he changes it
  function plainDay(key, t) {
    const whole = t >= 86400, ck = stamp(key); if (whole && cache.has(ck)) return cache.get(ck);
    const groups = key < S.date ? [] : [...Object.keys(rates.houses).filter(h => houses[h]).map(h => house(h, key, t)), ...trapdoor(key, t), sponsorDay(key, t)].filter(Boolean);
    if (whole) { if (cache.size > 20) cache.delete(cache.keys().next().value); cache.set(ck, groups); totals.set(ck, [sum(groups, g => g.income), sum(groups, g => g.cost)]); } return groups;
  }
  function day(key, t = 86400) { t = Math.min(t, 86400); const groups = key < S.date ? [] : plainDay(key, t).concat(own.groups(key, t)), income = sum(groups, g => g.income), cost = sum(groups, g => g.cost); return { key, t, income, cost, net: income - cost, groups }; }
  // a finished day's two numbers: kept once worked out (keep, below), its lines worked out again when they are asked for
  const totals = new Map(), stamp = key => key + (venue ? venue.stamp(key) : '') + dueK(key), plain = key => { const k = stamp(key); if (!totals.has(k)) plainDay(key, 86400); return totals.get(k); }, total = key => { if (key < S.date) return { key, income: 0, cost: 0, net: 0 }; const [a, b] = plain(key), o = own.total(key), income = a + o.income, cost = b + o.cost; return { key, income, cost, net: income - cost }; };
  // from … to, both in; now: { key, t } the day that is still going on (later days are left out)
  function range(from, to, now) { const days = []; if (from < S.date) from = S.date; for (let k = from; k <= to && (!now || k <= now.key); k = plusDays(k, 1)) { const D = now && k === now.key ? day(k, now.t) : total(k); days.push({ key: k, income: D.income, cost: D.cost, net: D.net, going: !!(now && k === now.key) }); } return tally(days, from, to); }
  const tally = (days, from, to) => { let best = null, worst = null; for (const d of days) if (!d.going) { if (!best || d.net > best.net) best = d; if (!worst || d.net < worst.net) worst = d; } return { from, to, days, income: sum(days, d => d.income), cost: sum(days, d => d.cost), net: sum(days, d => d.net), best, worst }; };
  const L = { rates, seed, loan, pay, own, members: key => venue && venue.members ? { plans: venue.members.J.plans, first: venue.members.first(), now: venue.members.first() && key >= venue.members.first() ? venue.members.at(key) : null } : null, day, total, range, perfs, show, holidayOf, start: S.date, known: key => totals.has(stamp(key)), forget: () => { totals.clear(); cache.clear(); own.forget(); },
    // the finished days before `before`, for the page to put away, and back in (only whole numbers under the same marks count)
    keep: before => Object.fromEntries([...totals].filter(([k]) => k.slice(0, 10) < before)), restore: o => { let n = 0; for (const k in o) { const v = o[k]; if (dateOf(k.slice(0, 10)) && Array.isArray(v) && v.length === 2 && v.every(Number.isSafeInteger) && !totals.has(k)) { totals.set(k, [v[0], v[1]]); n++; } } return n; },
    print: seedOf(JSON.stringify(['own', rates, start, Object.entries(houses).map(([h, H]) => [h, H.curtain, H.matinee, H.matineeDays, H.opens, H.dark]), venue && venue.print, sales && sales.print])).toString(36),
    // what the builder took at his word (rates.json's `charged`), from its date on
    charged: now => (Array.isArray(rates.charged) ? rates.charged : []).filter(c => c && Number.isSafeInteger(c.price) && c.price >= 0 && dateOf(c.date) && (!now || c.date <= now.key)),
    balance(now, buys = []) { if (own.street) own.street(now); if (own.hours) own.hours.tick(now); return seed + (now.key < S.date ? 0 : range(S.date, now.key, now).net) - sum(buys, b => b.price) - sum(this.charged(now), c => c.price) + own.capital(now); } };
  own.bind({ start: S.date, seed, loan, gate, net: k => { const [a, b] = plain(k); return a - b; }, holidayOf, opens: h => houses[h] && houses[h].opens || null, curtain: (h, k) => { const p = houses[h] ? perfs(h, k).at : null; return p ? p[p.length - 1] : null; }, charged: k => sum(L.charged({ key: k }), c => c.price), balance: now => L.balance(now, own.projects(now)) }); if (own.checkWith) own.check = () => own.checkWith(houses); return L;
}
// (no catalogue: the loan he started with and nothing else)
const bareOwn = rates => makeOwn({ cat: { property: { buildings: {} }, bank: { finance: {}, savings: { ratePct: 0 } }, tours: { shows: {}, weeks: [] }, items: [] }, io: { get: () => null, put: () => false }, rates });
export function longDate(k) { const d = dateOf(k); return `${'Sunday Monday Tuesday Wednesday Thursday Friday Saturday'.split(' ')[d.getDay()]} ${d.getDate()} ${'January February March April May June July August September October November December'.split(' ')[d.getMonth()]}`; }
// days → weeks (Monday to Sunday): [{ key: the Monday, to, income, cost, net, n }]
export function byWeek(days) { const out = []; for (const d of days) { const m = plusDays(d.key, -((dateOf(d.key).getDay() + 6) % 7)); let w = out[out.length - 1]; if (!w || w.key !== m) out.push(w = { key: m, to: d.key, income: 0, cost: 0, net: 0, n: 0, going: false }); w.to = d.key; w.income += d.income; w.cost += d.cost; w.net += d.net; w.n++; w.going ||= !!d.going; } return out; }

/* ---- RECEIPTS: MT-XXXX-XXXX-XXXX, 60 bits: the project (6), the day since 1 January 2026 (13), the price in thousands (18), which of that day's (4), and a
   check over all of it (19). An honour system, not a lock: a mistyped code fails. No I, L, O or U in a code; typed as 1, 1 and 0 they are read right. */
const ABC = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', EPOCH = '2026-01-01', checkOf = p => { let h = seedOf('midtown.money|' + p.toString(36)); h = Math.imul(h ^ h >>> 15, 2246822519) >>> 0; h = Math.imul(h ^ h >>> 13, 3266489917) >>> 0; return (h ^ h >>> 16) & 0x7FFFF; };
export function makeReceipt({ n, price, date, seq = 0 }) {
  const d = daysFrom(EPOCH, date); if (!(n > 0 && n < 64 && d >= 0 && d < 8192 && price > 0 && price % 1000 === 0 && price / 1000 < 262144 && seq >= 0 && seq < 16)) throw new Error('a receipt cannot hold this');
  const p = ((BigInt(n) << 13n | BigInt(d)) << 18n | BigInt(price / 1000)) << 4n | BigInt(seq), c = checkOf(p), mix = BigInt(seedOf('mix' + c)) * 0x155n & 0x1FFFFFFFFFFn; let v = (p ^ mix) << 19n | BigInt(c), s = ''; for (let i = 0; i < 12; i++) { s = ABC[Number(v & 31n)] + s; v >>= 5n; } return `MT-${s.slice(0, 4)}-${s.slice(4, 8)}-${s.slice(8)}`;
}
// → { n, price, date, seq, code } or null
export function readReceipt(text) {
  const s = String(text ?? '').toUpperCase().replace(/[\s\u2010-\u2015-]/g, '').replace(/^MT/, '').replace(/[IL]/g, '1').replace(/O/g, '0'); if (!/^[0-9A-HJKMNP-TV-Z]{12}$/.test(s)) return null;
  let v = 0n; for (const c of s) v = v << 5n | BigInt(ABC.indexOf(c)); const c = Number(v & 0x7FFFFn), p = (v >> 19n) ^ (BigInt(seedOf('mix' + c)) * 0x155n & 0x1FFFFFFFFFFn); if (checkOf(p) !== c) return null;
  const seq = Number(p & 15n), price = Number(p >> 4n & 0x3FFFFn) * 1000, d = Number(p >> 22n & 0x1FFFn), n = Number(p >> 35n); if (!n || !price) return null; const date = plusDays(EPOCH, d); return { n, price, date, seq, code: makeReceipt({ n, price, date, seq }) };
}

/* ---- WHAT IS KEPT (localStorage `midtown.money`): only what cannot be worked out again. Read as somebody else's text: a purchase stands only if its code says the same */
export const STORE_KEY = 'midtown.money';
export function readStore(text, rates, today) {
  const out = { start: rates.start.date, buys: [], seen: {}, bad: 0 }; let a = null; try { a = typeof text === 'string' && text.length < 200000 ? JSON.parse(text) : null; } catch (e) { out.bad++; } if (!a || typeof a !== 'object' || Array.isArray(a)) return out;
  if (a.start !== undefined && dateOf(a.start) && a.start >= rates.start.date && a.start <= today) out.start = a.start; else if (a.start !== undefined) out.bad++;
  const have = new Set(); for (const b of (Array.isArray(a.buys) ? a.buys : []).slice(0, 1000)) { const q = b && readReceipt(b.code), P = q && rates.projects.find(p => p.n === q.n); if (!P || q.date < out.start || have.has(q.code)) { out.bad++; continue; } have.add(q.code); out.buys.push({ code: q.code, n: q.n, id: P.id, name: P.name, price: q.price, date: q.date, seq: q.seq, for: typeof b.for === 'string' ? b.for.replace(/[^\p{L}\p{N} &'!?.,:-]/gu, '').trim().slice(0, 60) : '' }); }
  for (const k of Object.keys(rates.trapdoor.opened)) if (a.seen && typeof a.seen === 'object' && dateOf(a.seen[k]) && a.seen[k] <= today) out.seen[k] = a.seen[k];
  return out;
}
export const writeStore = s => JSON.stringify({ v: 1, start: s.start, buys: s.buys.map(b => ({ code: b.code, item: b.id, price: b.price, date: b.date, ...(b.for ? { for: b.for } : {}) })), seen: s.seen });
