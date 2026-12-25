// THE TOUR'S SECOND SET: what has come so far, where each piece stands, and the load-out (or the unloading, when the tour is over), second by second.
// Pure: the same show and the same second always give the same picture, whatever was asked before.
//   const R = makeRoad(data)
//   R.stock(show)                 → [{ i, kind, w, d, h, x, z, tint, truck, slot }]: every wheeled piece of the show's touring stock and its place in the dock's floor
//   R.state(job, date, t)         → { phase: 'none' | 'building' | 'ready' | 'leaving' | 'away' | 'back', count, ... }: what the dock is doing at second t of a date
//   R.day(jobs)                   → the day's loads of one theatre side by side: [{ show, t0, t1, back }]: two shows out of one lane go one after the other
//   const L = R.load(show, t0, back); L.t0, L.t1; L.units(t, out); L.trucks(t, out); L.crew(t, out)
// Kept by the frame of the dock (the world's, or Carol Morsani Hall's own). A yaw is that of a three.js object that faces its own +z.
import { dateOf, daysFrom, clamp, lerp, smooth } from './when.js';
const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), yawOf = (dx, dz) => Math.atan2(dx, dz), turnTo = (a, b, k) => { let q = (b - a) % 6.283185307; if (q > Math.PI) q -= 6.283185307; if (q < -Math.PI) q += 6.283185307; return a + q * k; };
// a way over the floor: points [x, z, y]; at(m) → where m metres along it, and which way it goes there (turned over the last and first 0.7 m of a corner)
export function makeWay(pts) {
  const P = pts.filter((p, i) => !i || len(p, pts[i - 1]) > 0.02), cum = [0]; for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + len(P[i - 1], P[i])); const yaw = P.slice(1).map((p, i) => yawOf(p[0] - P[i][0], p[1] - P[i][1])), L = cum[cum.length - 1];
  return { L, P, at(m, out = {}) { m = clamp(m, 0, L); let i = 1; while (i < P.length - 1 && cum[i] < m) i++; const s = cum[i] - cum[i - 1], k = s ? (m - cum[i - 1]) / s : 0, a = P[i - 1], b = P[i]; out.x = lerp(a[0], b[0], k); out.z = lerp(a[1], b[1], k); out.y = lerp(a[2], b[2], k); let q = yaw[i - 1]; const c = Math.min(0.7, s / 2), u = m - cum[i - 1], v = cum[i] - m; if (u < c && i > 1) q = turnTo(yaw[i - 2], q, 0.5 + 0.5 * u / c); else if (v < c && i < P.length - 1) q = turnTo(q, yaw[i], 0.5 - 0.5 * v / c); out.yaw = q; return out; } };
}
// the line a truck drives: the dock's straight, a bend, the street
export function makeDrive(l) {
  const [rx, rz] = l.rear, a0 = Math.atan2(l.dir[1], l.dir[0]), n = [-Math.sin(a0), Math.cos(a0)], P = [rx + l.dir[0] * l.straight, rz + l.dir[1] * l.straight], C = [P[0] + n[0] * l.r * l.turn, P[1] + n[1] * l.r * l.turn], arc = l.r * Math.PI / 2, L = l.straight + arc + l.after;
  const at = (s, o) => { if (s <= l.straight) { o[0] = rx + l.dir[0] * s; o[1] = rz + l.dir[1] * s; return o; } const u = Math.min(1, (s - l.straight) / arc), a = a0 + l.turn * u * Math.PI / 2; o[0] = C[0] + Math.sin(a) * l.r * l.turn; o[1] = C[1] - Math.cos(a) * l.r * l.turn; const more = s - l.straight - arc; if (more > 0) { o[0] += Math.cos(a) * more; o[1] += Math.sin(a) * more; } return o; };
  return { L, at };
}
export function makeRoad(data) {
  const T = data.times, V = data.truck, stocks = new Map(), loads = new Map(), dockOf = show => Object.values(data.docks).find(d => d.zones[data.shows[show].house]);
  const dockKey = show => Object.keys(data.docks).find(k => data.docks[k].zones[data.shows[show].house]);
  /* ---- the stock: packed in the dock's rows, front and back of each, from the far end of the aisle */
  function stock(show) {
    if (stocks.has(show)) return stocks.get(show); const S = data.shows[show], D = dockOf(show), [u0, u1] = D.zones[S.house], lanes = []; D.rows.forEach((r, ri) => { for (const k of ['front', 'back']) lanes.push({ row: ri, k, z0: r[k][0], z1: r[k][1], at: u0 }); });
    const out = [], miss = [], put = (kind, n) => { const K = data.kinds[kind]; for (let i = 0; i < n; i++) { let best = null; if (kind === 'wagon') { const [f, b] = [lanes[0], lanes[1]], u = Math.max(f.at, b.at); if (u + K.w <= u1 + 1e-6) { f.at = b.at = u + K.w + 0.06; best = { u, z0: b.z0, z1: f.z1 }; } } else { const fit = lanes.filter(l => l.z1 - l.z0 >= K.d - 1e-6 && l.at + K.w <= u1 + 1e-6); if (fit.length) { const l = fit.reduce((a, b) => (kind === 'flats' ? b.at < a.at : b.at < a.at - 0.01) ? b : a); best = { u: l.at, z0: l.z0, z1: l.z1 }; l.at += K.w + 0.06; } }
      if (!best) { miss.push(kind); continue; } out.push({ kind, w: K.w, d: K.d, h: K.h, x: best.u + K.w / 2, z: (best.z0 + best.z1) / 2 }); } };
    for (const k of ['wagon', 'flats', 'truss', 'floor', 'rail', 'crate', 'lamps', 'stack', 'case', 'hamper']) put(k, S.mix[k] || 0);
    // the order they go in: the cases and the lights last off a stage are first on a truck; nearest the way out first, the aisle side before the wall
    const mid = (D.aisle[0] + D.aisle[1]) / 2, far = p => Math.abs(p.z - mid) > 1.45 ? 1 : 0; out.sort((a, b) => far(a) - far(b) || b.x - a.x || a.z - b.z); const n = out.length; out.forEach((p, i) => { p.i = i; p.tint = i % S.tints.length; p.truck = Math.min(S.trucks - 1, Math.floor(i * S.trucks / n)); }); const by = {}; for (const p of out) p.slot = (by[p.truck] = (by[p.truck] ?? -1) + 1); out.each = Object.values(by).map(k => k + 1); out.miss = miss;
    // the order they came: the crates and flats from the shops first, then the rest, by a fixed shuffle
    const first = { crate: 0, flats: 1, truss: 1, case: 2, stack: 3, lamps: 3, hamper: 4, rail: 5, floor: 5, wagon: 6 }; out.slice().sort((a, b) => first[a.kind] - first[b.kind] || (a.i * 7 + 3) % 11 - (b.i * 7 + 3) % 11 || a.i - b.i).forEach((p, k) => { p.came = k; }); stocks.set(show, out); return out;
  }
  /* ---- how the job stands on a date */
  const span = show => load(show, 0).t1;
  function state(job, date, t, after = 0) {
    const N = stock(job.show).length, t0 = T.first + after, end = t0 + span(job.show), o = { show: job.show, phase: 'none', count: 0, of: N, leaves: null }; if (!dateOf(date) || date < job.from) return o; const next = job.trips.find(x => x.from >= date); o.leaves = next ? next.from : null;
    for (const x of job.trips) { if (date === x.from) return { ...o, phase: 'leaving', count: t < end ? N : 0, t0, end }; if (date > x.from && date < x.end) return { ...o, phase: 'away', back: x.end }; if (date === x.end) return { ...o, phase: 'back', count: t >= end ? N : 0, t0, end }; }
    const days = Math.max(1, daysFrom(job.from, job.ready) - 1), d = daysFrom(job.from, date) - (t < T.delivery ? 1 : 0); return { ...o, phase: d >= days ? 'ready' : 'building', count: d <= 0 ? 0 : Math.min(N, Math.ceil(N * d / days)) };
  }
  // the loads of a day from one dock, one after the other (in the order of data.shows)
  function day(jobs, date) { const out = {}; for (const show of Object.keys(data.shows)) for (const j of jobs) { if (j.show !== show) continue; const back = j.trips.some(x => x.end === date), go = j.trips.some(x => x.from === date); if (!back && !go) continue; const k = dockKey(show), after = out[k] ? out[k].next : 0; (out[k] ??= { loads: [], next: 0 }).loads.push({ show, after, back, t0: T.first + after, t1: T.first + after + span(show) }); out[k].next = after + span(show) + 900; } return out; }
  /* ---- the load */
  function load(show, t0 = T.first, back = false) {
    const key = `${show}|${t0}|${back}`; if (loads.has(key)) return loads.get(key); const S = data.shows[show], D = dockOf(show), U = stock(show), lines = D.lines.map(makeDrive), nd = lines.length, W1 = 1.25, W2 = 0.92, W3 = 0.7, W4 = 1.3, bed = D.ground + V.floor;
    const each = [...Array(S.trucks)].map((_, k) => U.filter(u => u.truck === k)), most = Math.max(...each.map(e => e.length)), round = T.arrive + T.open + most * T.unit + T.shut + T.leave + T.turn, off = nd > 1 ? Math.round(round / 2 / T.unit) * T.unit + T.unit / 2 : 0, trucks = each.map((e, k) => { const d = k % nd, a = Math.floor(k / nd) * round + d * off, docked = a + T.arrive, open = docked + T.open, done = open + e.length * T.unit, shut = done + T.shut; return { k, dock: d, a, docked, open, done, shut, gone: shut + T.leave }; }), end = Math.max(...trucks.map(q => q.gone)) + 60, feet = D.lines.map(l => [l.rear[0] - l.dir[0] * D.ramps, l.rear[1] - l.dir[1] * D.ramps, D.floor]);
    const jobs = U.map(u => { const q = trucks[u.truck], l = D.lines[q.dock], foot = feet[q.dock]; let z = V.inside - 0.1; for (const e of each[u.truck]) { if (e === u) break; z -= e.w + 0.12; } z -= u.w / 2; const y = D.floor, start = q.open + u.slot * T.unit;
      const way = [[D.exit[0], D.push, y], [...D.exit, y], ...l.spots.map(p => [...p, y]), foot], n = [-l.dir[1], l.dir[0]], bk = u.w / 2 + 0.42, x0 = Math.max(D.zones[S.house][0] + 0.15, u.x - bk), end = m => [l.rear[0] + l.dir[0] * m, l.rear[1] + l.dir[1] * m, bed], beside = (p, k) => [p[0] + n[0] * k, p[1] + n[1] * k, p[2]];
      const go = makeWay([[u.x, u.z, y], [u.x, D.push, y], ...way, end(0), end(z)]), trail = makeWay([[x0, D.push, y], ...way, end(0), end(z)]), cross = Math.abs(u.z - D.push), side = [-0.27, 0.27];
      // each loader's own ways: from where he waits to behind the piece; out of the truck and back to where he waits (n points to his right hand in the truck, so the sides do not cross)
      const come = side.map((q, k) => makeWay([[...l.rest[k], y], ...l.spots.slice().reverse().map(p => [...p, y]), [...D.exit, y], [D.exit[0], D.walk, y], [x0, D.walk, y], [x0, D.push - q, y]])), away = side.map((q, k) => makeWay([beside(end(z - bk), q), beside(end(0), q), beside(foot, q), [...l.rest[k], y]]));
      const up = z + D.ramps, flat = go.L - up, a = start + 2, b = a + Math.max(come[0].L, come[1].L + 0.85) / W1, c = b + 5, d = c + flat / W2 + up / W3, e = d + 5, f = e + Math.max(away[0].L, away[1].L) / W4; return { u, q, l, z, go, trail, come, away, bk, cross, x0, flat, up, start, a, b, c, d, e, f, end: start + T.unit, foot }; });
    const along = (j, t) => { const m = (t - j.c) * W2; return m < j.flat ? Math.max(0, m) : Math.min(j.go.L, j.flat + (t - j.c - j.flat / W2) * W3); };
    const Tm = t => back ? t0 + end - t : t - t0, A = [0, 0], B = [0, 0], F = [0, 0], doorWay = [];
    const drive = (q, t) => { const Sx = lines[q.dock].L; if (t < q.docked) { const k = clamp((t - q.a) / T.arrive, 0, 1); return Sx * (1 - (k < 0.8 ? k / 0.8 * 0.93 : 0.93 + 0.07 * smooth((k - 0.8) / 0.2))); } if (t < q.shut) return 0; const k = clamp((t - q.shut) / T.leave, 0, 1); return Sx * k * k * (1.6 - 0.6 * k); };
    const L = { show, dock: dockKey(show), t0, t1: t0 + end, back, jobs, plan: trucks, feet, round,
      // every truck about at t: the trailer's tail on the ground, its heading, the tractor's, the back doors (0 shut … 1 open), the ramp out or not
      trucks(t, out = []) { const s = Tm(t); out.length = 0; for (const q of trucks) { if (s < q.a || s > q.gone) continue; const m = drive(q, s), X = lines[q.dock]; X.at(m + V.axle, A); X.at(m + V.pin, B); X.at(m + V.front, F); const h = yawOf(B[0] - A[0], B[1] - A[1]); out.push({ k: q.k, dock: q.dock, m, x: A[0] - Math.sin(h) * V.axle, z: A[1] - Math.cos(h) * V.axle, y: D.ground, yaw: h, px: B[0], pz: B[1], tyaw: yawOf(F[0] - B[0], F[1] - B[1]), door: smooth((s - q.docked) / (T.open * 0.6)) * (1 - smooth((s - q.done - 12) / (T.shut * 0.5))), ramp: s > q.docked + T.open * 0.8 && s < q.done + 12 }); } return out; },
      // every piece: at: 'dock', 'way', 'truck' or 'gone'
      units(t, out = []) { const s = Tm(t), pos = {}; out.length = jobs.length; jobs.forEach((j, i) => { const o = out[i] ??= {}; o.u = j.u; o.i = j.u.i; if (s <= j.c) { o.at = 'dock'; o.x = j.u.x; o.z = j.u.z; o.y = D.floor; o.yaw = Math.PI / 2; } else if (s < j.d) { const m = along(j, s); j.go.at(m, pos); o.at = 'way'; o.x = pos.x; o.z = pos.z; o.y = pos.y; const f = Math.abs(j.u.z - D.push); o.yaw = m < f ? Math.PI / 2 : m < f + 0.7 ? Math.PI / 2 : pos.yaw; } else if (s <= j.q.gone) { o.at = 'truck'; } else o.at = 'gone';
        if (o.at === 'truck') { const q = L.one(j.q, s); o.x = q.x + Math.sin(q.yaw) * j.z; o.z = q.z + Math.cos(q.yaw) * j.z; o.y = bed; o.yaw = q.yaw; } }); return out; },
      one(q, s) { const m = drive(q, s), X = lines[q.dock]; X.at(m + V.axle, A); X.at(m + V.pin, B); const h = yawOf(B[0] - A[0], B[1] - A[1]); return { x: A[0] - Math.sin(h) * V.axle, z: A[1] - Math.cos(h) * V.axle, yaw: h }; },
      // the crew: two loaders to a dock, and whoever guides the trucks in and counts the pieces off
      crew(t, out = []) {
        const s = Tm(t), p = {}; out.length = 0; const put = (id, x, y, z, yaw, pose, d = 0) => out.push({ id, x, y, z, yaw: back && (pose === 'walk' || pose === 'push') ? yaw + Math.PI : yaw, pose: back && pose === 'push' ? 'walk' : pose, d: back ? -d : d });
        for (let d = 0; d < nd; d++) { const l = D.lines[d], j = jobs.find(q => q.q.dock === d && s >= q.a && s < q.f), door = j ? null : trucks.find(q => q.dock === d && (s > q.docked + 1 && s < q.docked + T.open || s > q.done + 12 && s < q.shut));
          for (let k = 0; k < 2; k++) { const id = `load${d}${k}`, r = l.rest[k], o = l.rest[1 - k], idle = () => put(id, r[0], D.floor, r[1], yawOf(o[0] - r[0], o[1] - r[1]), k ? 'talk' : 'fold');
            // the doors: over to a corner of the trailer, a hand on the leaf, back
            if (door) { const g = (doorWay[d] ??= [0, 1].map(i => makeWay([[...l.rest[i], D.floor], [l.rear[0] - l.dir[0] * 0.6 + (-l.dir[1]) * (i ? 1.6 : -1.6), l.rear[1] - l.dir[1] * 0.6 + l.dir[0] * (i ? 1.6 : -1.6), D.floor]])))[k], u = s < door.done ? s - door.docked - 1 : s - door.done - 12, work = s < door.done ? T.open * 0.6 : T.shut * 0.55, m = u < work ? u * W1 : g.L - (u - work) * W1; if (m <= 0) idle(); else { g.at(m, p); put(id, p.x, p.y, p.z, m >= g.L ? yawOf(l.dir[0], l.dir[1]) : p.yaw + (u < work ? 0 : Math.PI), m >= g.L ? 'reach' : 'walk', m); } continue; }
            if (!j) { idle(); continue; }
            if (s < j.b) { const m = Math.max(0, (s - j.a) * W1 - k * 0.85), g = j.come[k]; g.at(m, p); put(id, p.x, p.y, p.z, m >= g.L ? Math.PI / 2 : p.yaw, m > 0 && m < g.L ? 'walk' : 'stand', m); }
            else if (s < j.e) { const m = s < j.c ? 0 : s < j.d ? along(j, s) : j.go.L, v = Math.max(0, m - j.cross), q = k ? 0.27 : -0.27; j.trail.at(Math.max(0, v - (j.u.x - j.bk < j.x0 ? j.bk - (j.u.x - j.x0) : 0)), p); const h = v > 0 ? p.yaw : Math.PI / 2; put(id, p.x + Math.cos(h) * q, p.y, p.z - Math.sin(h) * q, h, v > 0 && s < j.d ? 'push' : 'reach', v); }
            else { const g = j.away[k], m = (s - j.e) * W4; g.at(m, p); if (m >= g.L) idle(); else put(id, p.x, p.y, p.z, p.yaw, 'walk', m); } } }
        const q = trucks.filter(k => s >= k.a - 20 && (s < k.docked || s > k.shut - 10 && s < k.gone)).sort((a, b) => Math.abs(s - a.a) - Math.abs(s - b.a))[0], g = D.boss, l0 = q ? D.lines[q.dock] : null; if (g) put('boss', g[0], D.floor, g[1], l0 ? yawOf(l0.rear[0] + l0.dir[0] * 8 - g[0], l0.rear[1] + l0.dir[1] * 8 - g[1]) : yawOf(feet[0][0] - g[0], feet[0][1] - g[1]), q ? 'talk' : 'fold'); return out;
      } };
    loads.set(key, L); return L;
  }
  return { data, stock, state, day, load, dockOf, dockKey, span };
}
