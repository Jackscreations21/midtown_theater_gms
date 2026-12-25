// THE HOURS PLANNER: for each day, when The Trapdoor had best open and shut (or whether to open at all), from the money books' own sums for that day. Pure: no page,
// no three.js, no clock. planner.json has the limits. The page's part (when to plan, and keeping it) is assets/money/planner.js.
//   localStorage midtown.trapdoor.planned   { v: 1, on, days: { '2027-01-06': { open: 1020, close: 1260 } | { shut: 1 }, with what was reckoned beside it } }
// hours.js reads the days out of it (planned(), below, as entries of the same set his calendar's days are in: '2027-01-06 plan 1020-1260'), so whoever asks what
// hours a day keeps gets the planned ones: the doors, the crowd, the staff, the boards, the books and the website's calendar. A day he marked himself keeps his hours.
export const PLAN_KEY = 'midtown.trapdoor.planned';
const DAY = /^\d{4}-\d{2}-\d{2}$/, whole = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, HM = s => +s.slice(0, 2) * 60 + +s.slice(3, 5);
// what is kept, read as somebody else's text
export function parsePlans(text) {
  const out = { on: true, days: {} }; let j = null; try { j = typeof text === 'string' && text && text.length < 2e6 ? JSON.parse(text) : null; } catch (e) { return out; } if (!j || typeof j !== 'object' || Array.isArray(j)) return out; out.on = j.on !== false;
  for (const k of Object.keys(j.days && typeof j.days === 'object' ? j.days : {}).slice(0, 4000)) { const d = j.days[k]; if (!DAY.test(k) || !d || typeof d !== 'object') continue; const num = v => Number.isSafeInteger(v) ? v : 0, q = { sig: typeof d.sig === 'string' ? d.sig.slice(0, 40) : '', in: num(d.in), out: num(d.out), was: num(d.was), wasOpen: num(d.wasOpen), wasClose: num(d.wasClose), ...(typeof d.why === 'string' ? { why: d.why.slice(0, 20) } : {}), ...(Array.isArray(d.by) ? { by: d.by.slice(0, 24).filter(h => Array.isArray(h) && h.length === 3 && h.every(Number.isSafeInteger)) } : {}) };
    if (d.shut) out.days[k] = { shut: 1, ...q }; else if (whole(d.open, 0, 1439) && whole(d.close, 1, 1440) && d.close > d.open) out.days[k] = { open: d.open, close: d.close, ...q }; else if (d.same) out.days[k] = { same: 1, ...q }; }
  return out;
}
export const entryOf = (k, p) => p.shut ? `${k} plan shut` : `${k} plan ${p.open}-${p.close}`;
export const planned = text => Object.entries(parsePlans(text).days).filter(([, p]) => !p.same).map(([k, p]) => entryOf(k, p));
// the plan for a day out of the set: { open, close } | { shut: true } | null
const maps = new WeakMap(); export function planIn(set, k) { if (!set) return null; let m = maps.get(set); if (!m || m.n !== set.size) { m = { n: set.size, by: new Map() }; for (const s of set) { const q = typeof s === 'string' && /^(\d{4}-\d{2}-\d{2}) plan (shut|(\d{1,4})-(\d{1,4}))$/.exec(s); if (q) m.by.set(q[1], q[2] === 'shut' ? { shut: true } : { open: +q[3], close: +q[4] }); } maps.set(set, m); } return m.by.get(k) || null; }
// a day's hours (hours.js) with the plan laid over them. A weekday opened before its evening has a whole weekday's people until then and its own evening after
export function withPlan(q, p, curves) {
  if (!q || !p || q.extended || q.full) return q; if (p.shut) return { ...q, close: q.open, shut: true, planned: true, was: { open: q.open, close: q.close } }; const out = { ...q, open: p.open, close: p.close, planned: true, was: { open: q.open, close: q.close } }, name = q.crowd || q.curve, C = curves && curves[name];
  if (C && q.type === 'weekday' && q.curve === 'evening' && p.open < 60 * Math.min(...Object.keys(C).map(Number))) { out.crowd = 'long ' + name; out.curve = 'weekday'; } return out;
}
// the curves of such long days, made once from the building's own
export function longCurves(crowd) { const C = crowd && crowd.curve; if (!C || !C.weekday) return; for (const n of ['evening', 'friday']) if (C[n] && !C['long ' + n]) C['long ' + n] = { ...C[n], ...Object.fromEntries(Object.entries(C.weekday).filter(([h]) => +h < 20)) }; }

// ---- THE SEARCH. now: the ordinary { open, close }; may(c): is anybody's booking lost by it; net(c): the books' own answer (dollars) for { open, close } or { shut: true }.
// First on a coarse grid, then half hours round the best two; every choice worked out once. → { best, value, tried }
export function search(J, now, may, net) {
  const a = HM(J.earliest), b = HM(J.latest), st = J.stepMinutes, least = J.leastHours * 60, had = new Map(), id = c => c.shut ? 'shut' : `${c.open}-${c.close}`;
  const ask = c => { const k = id(c); if (!had.has(k)) had.set(k, { c, v: !c.shut && (c.open < a || c.close > b || c.close - c.open < least || c.close % (J.closeMinutes || st)) && k !== id(now) ? -Infinity : may(c) ? net(c) : -Infinity }); return had.get(k).v; }, top = n => [...had.values()].filter(x => x.v > -Infinity && !x.c.shut).sort((x, y) => y.v - x.v).slice(0, n);
  const base = ask(now); for (let o = a; o <= b - least; o += 120) for (let c = b; c - o >= least; c -= 120) ask({ open: o, close: c }); for (const o of [now.open - 60, now.open + 60]) ask({ open: o, close: now.close }); for (const c of [now.close - 60, now.close + 60]) ask({ open: now.open, close: c });
  for (const s of [60, st]) for (let turn = 0; turn < 6; turn++) { const n = had.size; for (const { c } of top(2)) for (const [x, y] of [[-s, 0], [s, 0], [0, -60], [0, 60], [s, 60], [-s, -60]]) ask({ open: c.open + x, close: c.close + y }); if (had.size === n) break; }
  if (J.mayShut) ask({ shut: true }); let best = { c: now, v: base }; for (const x of had.values()) if (x.v > best.v) best = x; if (best.v - base < J.worthMoving && base > -Infinity) best = { c: now, v: base }; return { best: best.c, value: best.v, base, tried: had.size };
}

/* ---- ONE DAY PLANNED, on the books. W: assets/money/venue.js's days made with `extended: () => S.ext`; makeLedger: assets/money/ledger.js's. S (the state) is what the page knows:
   { ext: his calendar's entries and the plans that stand, marks, booked, escape, leagues } → plan(key) → { key, open, close | shut | same, in, out, was, wasOpen, wasClose, by, why } */
export function makePlanner({ J, W, S, makeLedger, rates, B, L }) {
  const books = makeLedger({ rates, houses: {}, venue: W, own: null, sales: null }), V = W.V, H = W.H, td = (k, t) => books.day(k, t).groups.filter(g => g.id.startsWith('td-')), sum = (a, f) => a.reduce((n, x) => n + f(x), 0);
  const bare = k => [...S.base].filter(e => !e.startsWith(k + ' plan ')), use = (k, c) => { S.ext = new Set(c ? [...bare(k), entryOf(k, c)] : bare(k)); };
  // what is promised on a day under the hours it keeps now: his bookings by their time and place, his league night, that there is a league; the summer camps, by the minute each comes
  const marks = () => new Set(S.marks), his = () => S.leagues || {}; function promised(k) { const q = H.day(k, S.ext), out = { b: new Set(), n: {}, camps: '' }; if (V.camps && q.summer) out.camps = q.shut ? 'none' : (W.day(k).visits.camp || []).map(c => `${c.group}@${Math.floor(c.at / 60)}`).filter((x, i, A) => A.findIndex(y => y.split('@')[0] === x.split('@')[0]) === i).join(); for (const b of B.bookedOn(S.booked, k, q, V, { H, marks: marks(), leagues: his() }).ok) out.b.add(`${b.kind}|${b.unit}|${b.start}|${b.end}`); for (const e of Object.keys(W.TT.parse(S.escape).ok)) { const [d, n, i] = e.split('|'); if (d === k) out.b.add(`escape|${n}|${W.TT.start(+n, +i, k)}`); }
    for (const kind of ['bowling', 'karts']) { const N = L.nightOn(kind, k, q, V, H, marks()); if (N) out.n[kind] = his()[kind] && his()[kind].since <= k ? N.start : true; } return out; }
  return { plan(k, was = null) {      // was: the plan the day has already (what is booked is booked under that)
    use(k, null); const q = H.day(k, S.ext); if (!q) return null; if (q.extended || q.full || S.marks.includes(k)) return { key: k, same: 1, why: 'his', in: 0, out: 0, was: 0, wasOpen: q.open, wasClose: q.close };
    const now = { open: q.open, close: q.close }; const corpOn = () => (W.day(k).visits.corp || []).length > 0; const corp = corpOn(); if (was && !was.same) use(k, was); const P = promised(k), bookings = P.b.size > 0;
    const may = c => { use(k, c); if (c.shut) return !P.b.size && !Object.keys(P.n).length && !corp && !P.camps; const z = promised(k); if (z.camps !== P.camps) return false; for (const b of P.b) if (!z.b.has(b)) return false; for (const n in P.n) if (z.n[n] !== P.n[n] && !(P.n[n] === true && z.n[n])) return false; return true; };
    const net = c => { use(k, c); if (corp && !c.shut && !corpOn()) return -Infinity; return sum(td(k), g => g.net); };
    const R = search(B.kartsOn(k, H, marks()) ? { ...J, stepMinutes: J.kartStepMinutes || J.stepMinutes } : J, now, may, net); let best = R.best, v = R.value; if (v === -Infinity) { best = was && !was.same ? was : now; }      // (nothing keeps every promise but the hours they were made under)
    const at = (c, f) => { use(k, c); return f(); }, whole = at(best, () => { const G = td(k); return { in: Math.round(sum(G, g => g.income)), out: Math.round(sum(G, g => g.cost)) }; }), base = at(now, () => Math.round(sum(td(k), g => g.net)));
    const by = at(best, () => { const out = []; let a = 0, b = 0; const from = best.shut ? 24 : Math.max(0, Math.floor(best.open / 60) - 1), to = best.shut ? 23 : Math.min(23, Math.ceil(best.close / 60)); for (let h = from; h <= to; h++) { const G = td(k, (h + 1) * 3600), x = Math.round(sum(G, g => g.income)), y = Math.round(sum(G, g => g.cost)); if (h === from) { const G0 = td(k, h * 3600); a = Math.round(sum(G0, g => g.income)); b = Math.round(sum(G0, g => g.cost)); } out.push([h, x - a, y - b]); a = x; b = y; } return out; });
    const same = !best.shut && best.open === now.open && best.close === now.close; use(k, null); return { key: k, ...(same ? { same: 1 } : best.shut ? { shut: 1 } : { open: best.open, close: best.close }), ...whole, was: base, wasOpen: now.open, wasClose: now.close, by, ...(bookings ? { why: 'booked' } : {}), tried: R.tried };
  }, promised };
}
