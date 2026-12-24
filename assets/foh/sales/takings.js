// WHAT A PERFORMANCE SELLS beside its ordinary tickets. Pure: from the house, the date, the curtain and how many are in, the same figures every time. Nothing here
// draws or knows the time; the lobbies (service.js) take their number of orders and what is in them from the same book, so what he sees is what is counted.
//   const K = makeSales(rates);
//   K.performance({ house: 'h1', date: '2027-01-02', curtain: 1200, matinee: false, sold: 301, seats: 340, reach: 325, k: 1.15 })
//   → { house, sold, bar: { orders, turned, takes, stock, wages, fees, rows }, merch: { … }, premium: { n, takes, rows }, rush: { n, price, takes }, income, cost, net, book }
import { seedOf, rng } from './maths.js'; import { Counter } from './queue.js'; import { STANDS } from './layout.js';
const R = Math.round, sum = (L, f) => L.reduce((n, x) => n + f(x), 0), lerp = (a, b, u) => a + (b - a) * u;
const pick = (list, u) => { let x = u * sum(list, q => q.of); for (const q of list) { x -= q.of; if (x <= 0) return q; } return list[list.length - 1]; };
export const priceOf = (g, W) => (W.prices && W.prices[g.name]) ?? R(g.price * W.price);
export const DOORS = -1800, INTERVAL = 900;                                   // s from the curtain; s
export function makeSales(Q) {
  const cache = new Map();
  // the counters a house has, by what they do
  const at = h => STANDS.filter(s => s.houses.includes(h));
  const windows = { pre: [DOORS + 50, -Q.holds.lastBefore], interval: [25, INTERVAL - Q.holds.lastBefore], after: [20, 840] };
  function basket(kind, r, show) {
    if (kind === 'merch') { const W = Q.merch.shows[show], one = () => { const g = pick(Q.merch.goods, r()); return { name: g.name, price: priceOf(g, W), bag: g.bag }; }, L = [one()]; if (r() < Q.merch.second) L.push(one()); return { items: L, takes: sum(L, i => i.price), bag: Math.max(...L.map(i => i.bag)) }; }
    const B = Q.bar, L = []; if (kind === 'sweets') { L.push(pick(B.snacks, r())); if (r() < 0.7) L.push(pick(B.snacks, r())); return { items: L, takes: sum(L, i => i.price), snack: true }; }
    const n = r() < B.headsPerOrder - 1 ? 2 : 1; for (let i = 0; i < n; i++) L.push(pick(B.drinks, r())); if (r() < B.snackWith) L.push(pick(B.snacks, r())); return { items: L, takes: sum(L, i => i.price), cup: L[0].cup };
  }
  const secs = (kind, r) => { const [a, b] = kind === 'merch' ? Q.merch.service : kind === 'collect' ? Q.bar.collect : kind === 'sweets' ? Q.bar.sweets : Q.bar.service; return lerp(a, b, r()); };
  // THE BOOK: every order of a performance in turn. who comes, when they would reach a counter, and whether it could serve them
  function book({ house, date, curtain, sold, show = house, matinee = false }) {
    const key = `${house}|${date}|${R(curtain)}|${sold}|${show}`, had = cache.get(key); if (had) return had; const B = Q.bar, M = Q.merch, H = B.houses[house], W = M.shows[show], r = rng(seedOf('sales|' + key)), all = at(house), out = { key, orders: [], turned: 0, clear: {}, longest: 0 };
    void matinee; const run = (phase, kinds, want) => {
      const [w0, w1] = windows[phase], T = {}; for (const s of all) T[s.id] = { s, main: new Counter({ lanes: s.lanes.length, slots: s.slots, last: w1, from: w0 }), pick: s.collect === undefined || s.collect === null ? null : new Counter({ lanes: 1, slots: s.slots, last: w1, from: w0 }) };
      // before the show they come in over the half hour; at the interval most come at once and some later; after the show as the house empties
      const when = () => { const u = r(); return phase === 'pre' ? lerp(w0, w1 - 150, Math.pow(u, 0.9)) : phase === 'interval' ? (u < 0.62 ? lerp(35, 230, Math.pow(r(), 0.8)) : lerp(200, 640, r())) : lerp(35, 470, Math.pow(u, 0.85)); };
      const L = []; for (const [kind, n] of kinds) for (let i = 0; i < n; i++) L.push({ phase, kind, t: when() + (kind === 'collect' ? -10 : 0), dur: secs(kind, r), ...basket(kind === 'collect' ? 'bar' : kind, r, show) }); L.sort((a, b) => a.t - b.t); void want;
      for (const o of L) {
        const can = all.filter(s => o.kind === 'collect' ? T[s.id].pick : o.kind === 'merch' ? s.kind === 'merch' : o.kind === 'sweets' ? s.kind === 'sweets' : s.kind === 'bar'); if (!can.length) continue;
        const C = s => o.kind === 'collect' ? T[s.id].pick : T[s.id].main, load = s => { const c = C(s); let n = 0; for (let k = 0; k < c.L.length; k++) n += c.waiting(k, o.t); return n / c.L.length + r() * 0.8; }; const S = can.map(s => [load(s), s]).sort((a, b) => a[0] - b[0])[0][1], v = C(S).join(o.t, o.dur);
        if (v) out.orders.push({ ...o, stand: S.id, start: v.start, end: v.end }); else if (o.kind === 'collect') out.orders.push({ ...o, stand: S.id, start: null, end: null }); else out.turned++; }      // (an order already paid for is taken in to them if they do not come)
      out.clear[phase] = Math.max(-Infinity, ...Object.values(T).flatMap(q => [q.main.clear, q.pick ? q.pick.clear : -Infinity])); out.longest = Math.max(out.longest, ...Object.values(T).map(q => q.main.longest)); };
    const heads = n => R(n * sold / B.headsPerOrder), mh = n => R(n * sold * W.k / M.headsPerOrder), wob = () => 0.92 + 0.16 * r(), split = n => all.some(s => s.kind === 'sweets') ? [['bar', R(n * (1 - B.sweetsShare))], ['sweets', R(n * B.sweetsShare)]] : [['bar', n]];
    run('pre', [...split(heads(B.share.pre * H.pre * wob())), ['merch', mh(M.share.pre * wob())]]);
    if (H.interval) run('interval', [...split(heads(B.share.interval * H.interval * wob())), ['collect', heads(B.share.ordered * wob())], ['merch', mh(M.share.interval * wob())]]);
    run('after', [['merch', mh((M.share.after + (H.interval ? 0 : M.share.interval)) * wob())]]);
    if (cache.size > 40) cache.delete(cache.keys().next().value); cache.set(key, out); return out;
  }
  const staff = h => { const L = at(h), n = f => sum(L.filter(f), s => s.lanes.length + (s.collect !== undefined && s.collect !== null ? 1 : 0)); return { bar: n(s => s.kind !== 'merch'), merch: n(s => s.kind === 'merch') }; };
  // the better seats, and the last ones cheap. k: the day's price factor, as the money books have it (1.15, 1.05 or 0.95)
  function seats({ house, date, curtain, sold, seats: total, reach, k = 1 }) {
    const r = rng(seedOf(`seats|${house}|${date}|${R(curtain)}`)), full = sold / total, rows = Q.premium.houses[house].map(p => { const n = Math.min(sold, R(p.seats * Math.min(1, lerp(...Q.premium.sells, r()) * Math.min(1, full + 0.1)))), more = R(p.price * k) - R(p.was * k); return { id: p.id, name: p.name, n, of: p.seats, price: R(p.price * k), more, takes: n * more }; });
    const H = Q.rush.houses[house], left = Math.max(0, Math.min(reach, total) - sold), out = Math.min(H.most, Math.floor(left * Q.rush.of)), n = Math.min(out, R(out * lerp(...Q.rush.takes, r()))); return { premium: { n: sum(rows, q => q.n), takes: sum(rows, q => q.takes), rows }, rush: { left, released: out, n, price: H.price, takes: n * H.price } };
  }
  function performance(p) {
    const B = book(p), T = seats(p), W = staff(p.house), O = B.orders, bar = O.filter(o => o.kind !== 'merch'), mer = O.filter(o => o.kind === 'merch'), pay = (S, n) => R(n * S.rate * S.hours * (1 + S.extraPct / 100)), by = (L, k) => { const L2 = L.filter(o => o.phase === k); return [L2.length, sum(L2, o => o.takes)]; };
    const side = (L, S, n) => { const takes = sum(L, o => o.takes); return { orders: L.length, takes, stock: R(takes * S.stockPct / 100), wages: pay(S.staff, n), staff: n, fees: R(takes * Q.feesPct / 100), pre: by(L, 'pre'), interval: by(L, 'interval'), after: by(L, 'after') }; };
    const b = side(bar, Q.bar, W.bar), m = side(mer, Q.merch, W.merch), tick = T.premium.takes + T.rush.takes, tax = R(tick * (Q.feesPct + Q.royaltyPct[p.house]) / 100), income = b.takes + m.takes + tick, cost = b.stock + b.wages + b.fees + m.stock + m.wages + m.fees + tax;
    return { house: p.house, date: p.date, sold: p.sold, bar: b, merch: m, premium: T.premium, rush: T.rush, share: tax, income, cost, net: income - cost, perHead: { bar: b.takes / p.sold, merch: m.takes / p.sold }, turned: B.turned, book: B };
  }
  // the money books' own shape: [[line name, why, [[what, amount], …]], …], money in above nought, money out below
  function lines(p) {
    if (Q.opened && p.date < Q.opened) return [];
    const q = performance(p), $ = n => n.toLocaleString('en-US'), when = o => [['before the show', o.pre], ['at the interval', o.interval], ['after the show', o.after]].filter(w => w[1][0]).map(([w, [n, t]]) => [`${$(n)} orders ${w}`, t]);
    return [
      ['Bar and snacks', `${$(q.bar.orders)} orders from ${$(p.sold)} people`, when(q.bar)], ['Merchandise', `${$(q.merch.orders)} orders`, when(q.merch)],
      ['Premium seats', 'What the best seats bring over their usual price', q.premium.rows.map(r => [`${$(r.n)} of ${$(r.of)} at $${r.price}, $${r.more} more each`, r.takes])],
      ['Rush tickets', `${$(q.rush.left)} seats unsold when the doors opened, ${$(q.rush.released)} let go cheap`, [[`${$(q.rush.n)} × a rush ticket at $${q.rush.price}`, q.rush.takes]]],
      ['Running the bar and the stands', 'Stock by what is sold, wages at every performance', [['Drinks and food bought in', -q.bar.stock], ['Merchandise bought in', -q.merch.stock], [`Bar staff (${q.bar.staff})`, -q.bar.wages], [`Merchandise sellers (${q.merch.staff})`, -q.merch.wages], ['Card fees', -(q.bar.fees + q.merch.fees)], ['Royalties and fees on premium and rush seats', -q.share]]],
    ].filter(l => l[2].some(x => x[1]));
  }
  return { rates: Q, print: seedOf(JSON.stringify(Q)).toString(36), performance, book, seats, lines, staff, windows, rush: p => seats(p).rush.n };
}
