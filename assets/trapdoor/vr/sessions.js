// WHO WEARS WHICH HEADSET WHEN, AND WHERE EVERYBODY IS: a party's whole visit from its seed the first time it is asked for, then looked up by the clock. Pure, seconds after midnight.
// In: one of them checks in, the rest sit on the spine opposite their bay. At their time they go in, the host puts the headsets on them and explains; rounds, with turns swapped between them;
// off with the headsets, on their hooks, out; the host cleans what was worn; they look at the day's scores and go.
// A headset is only ever put on or taken off standing at the player's own spot. While a round is on, nobody but its players is on the soft floor.
import * as P from './plan.js'; import * as G from './games.js';
const V = P.V, ON = 2.6, ON_AT = 1.6, OFF_AT = 1.1, HANG = 1.8, WIPE = 6.0;
export const CLEAN = 13;
export const FIT = { pick: 2.4, fit: 4.6, on: 2.8, talk: 5.2 };
/* ---- a list of what one person does */
export function track() {
  const S = []; let t = 0, x = 0, z = 0, d = 0, yaw = 0; const T = { S, get t() { return t; }, get at() { return [x, z]; }, get yaw() { return yaw; },
    begin(a, p, y = 0) { t = a; [x, z] = p; yaw = y; return T; }, jump(p) { [x, z] = p; return T; },
    go(pts, q = {}) { const p = [[x, z], ...pts].filter((a, i, L) => !i || Math.hypot(a[0] - L[i - 1][0], a[1] - L[i - 1][1]) > 0.02), l = P.len(p), v = q.v || V; if (l < 0.03) return T; S.push({ a: t, b: t + l / v, k: 'walk', pose: q.pose || 'walk', pts: p, v, d }); t += l / v; d += l; [x, z] = p[p.length - 1]; yaw = Math.atan2(x - p[p.length - 2][0], z - p[p.length - 2][1]); return T; },
    be(pose, until, q = {}) { if (until <= t + 1e-6) return T; if (q.yaw !== undefined) yaw = q.yaw; S.push({ a: t, b: until, k: 'be', pose, x, z, y: q.y || 0, yaw, prop: q.prop || null }); t = until; return T; },
    // a round of a game in bay b, standing at spot s
    play(run, a, b, s, end) { S.push({ a, b: end, k: 'play', run, t0: a, bay: b, spot: s, pose: 'vr-ready' }); t = end; [x, z] = P.at(b, ...s); yaw = P.fwd(b); return T; } }; return T;
}
const g_ = {}, HP = Math.PI / 2;
export const segAt = (S, t) => { if (!S.length || t < S[0].a || t > S[S.length - 1].b) return null; let lo = 0, hi = S.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (S[m].a <= t) lo = m; else hi = m - 1; } return S[lo]; };
export function look(S, t, o) {
  const s = segAt(S, t); if (!s) return false; o.since = t - s.a; o.prop = s.prop || null; o.pose = s.pose; o.y = 0; o.d = 0;
  if (s.k === 'walk') { let d = Math.min(t - s.a, s.b - s.a) * s.v, i = 1; o.d = s.d + d; const p = s.pts; for (; i < p.length - 1; i++) { const l = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (d <= l) break; d -= l; } const A = p[i - 1], B = p[i], l = Math.hypot(B[0] - A[0], B[1] - A[1]), k = Math.min(1, d / l); o.x = A[0] + (B[0] - A[0]) * k; o.z = A[1] + (B[1] - A[1]) * k; o.yaw = Math.atan2(B[0] - A[0], B[1] - A[1]); }
  else if (s.k === 'play') { const b = G.bodyAt(s.run, t - s.t0, g_), p = P.fromGame(s.bay, s.spot[0], s.spot[1], b.x, b.z); o.x = p[0]; o.z = p[1]; o.yaw = P.yawOf(s.bay, b.q); o.pose = b.pose; o.since = b.since; o.d = b.d; }
  else { o.x = s.x; o.z = s.z; o.yaw = s.yaw; o.y = s.y; } return true;
}
/* ---- the host's fitting: headset h of bay b, from the hook at T0 → { pick, on, done, S } (the host's own steps) */
export function fitting(b, h, T0, s) {
  const T = track(), A = (f, l) => P.at(b, f, l), dockY = 0, d = A(...P.D); T.begin(T0, d); const pick = T0 + 1.3; T.be('reach', T0 + FIT.pick, { yaw: dockY }); const face = A(s[0] + 0.56, s[1] + (h ? -0.06 : 0.04)); const way = h ? [A(2.86, 0.02), A(3.62, -0.10), face] : s[0] > 4 ? [A(2.86, 0.10), A(3.62, 0.0), A(4.62, 0.02), face] : [A(2.86, 0.12), A(3.55, 0.02), face];
  T.go(way, { v: 1.1, pose: 'carry' }); const me = T.at, to = A(...s), y = Math.atan2(to[0] - me[0], to[1] - me[1]), a = T.t; T.be('vr-fit', a + FIT.fit, { yaw: y }); T.be('talk', T.t + FIT.talk, { yaw: y }); T.go([...way.slice(0, -1).reverse(), d], { v: 1.1 }); return { h, pick, at: a, on: a + FIT.on, done: T.t, S: T.S };
}
const ORDER = { 1: [[0]], 2: [[0, 1]], 3: [[0, 1], [2, 1], [2, 0], [1, 0], [1, 2], [0, 2]], 4: [[0, 1], [2, 3]] };
export function makeSession(v) {
  const r = G.mul(v.seed ^ 0x3e15e), b = v.unit, n = v.size, o = P.order(b), A = (f, l) => P.at(b, f, l), s0 = v.start, e = v.end, S = { v, b, rounds: [], wear: [[], []], fits: [], people: [] };
  const kids = v.kids || [], kk = i => ((v.tall && v.tall[i]) || 1.72) / 1.79, skill = Array.from({ length: n }, (_, i) => { const q = r(); return kids[i] ? (q < 0.45 ? 0 : q < 0.85 ? 1 : 2) : q < 0.25 ? 0 : q < 0.65 ? 1 : q < 0.92 ? 2 : 3; });
  /* the games, shuffled; who is up in each round, on which headset */
  const bag = G.KEYS.slice(); for (let i = 3; i; i--) { const j = Math.floor(r() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } const K = n < 3 ? 5 : n === 3 ? 5 : 4, who = Array.from({ length: K }, (_, i) => ORDER[n][i % ORDER[n].length]), game = Array.from({ length: K }, (_, i) => bag[(n === 4 ? i >> 1 : i) % 4]), swaps = i => i && i < K ? who[i].filter((p, h) => who[i - 1][h] !== p).length : 0;
  /* the host puts them on */
  let t = s0 + (o ? 64 : 17); for (let h = 0; h < Math.min(2, n); h++) { const f = fitting(b, h, t, P.spot(h, game[0])); S.fits.push(f); t = f.done; }
  const begin = t + 4, over = e - (o ? 72 : 112), gap = i => swaps(i) === 0 ? 20 : swaps(i) === 1 ? 34 : 56; let gaps = 0; for (let i = 1; i < K; i++) gaps += gap(i); const len = Math.floor((over - begin - gaps) / K); S.over = over; S.begin = begin;
  for (let i = 0, a = begin; i < K; i++) { const R = { i, a, b: a + len, g: game[i], who: who[i], runs: who[i].map((p, h) => G.makeRun(game[i], (v.seed ^ (i * 977 + h * 131 + 7)) >>> 0, { skill: skill[p], T: len, k: kk(p) })) }; S.rounds.push(R); a = R.b + (i + 1 < K ? gap(i + 1) : 0); }
  /* everybody's steps */
  const T = Array.from({ length: n }, () => track()), fw = P.fwd(b), back = pts => pts.slice().reverse(), q = Math.min(1, (v.start - v.from) / 300);
  const seated = (X, i, until) => { const u = P.seatUp(b, i), p = P.seat(b, i); X.go([u]); X.jump(p); while (X.t < until - 1e-6) X.be(['sit', 'sit-talk', 'sit-lean', 'sit-talk'][Math.floor(r() * 4)], Math.min(until, X.t + 8 + 14 * r()), { y: 0.45, yaw: fw }); X.jump(u); };
  T.forEach((X, i) => {
    const t0 = v.from + (b * 3.2 + i * 1.3) * q, wx = P.walkX(b), z = P.seat(b, i)[1]; X.begin(t0, [P.ENTRY[0] + 0.18 * (i % 2), P.ENTRY[1] - 0.12 * (i >> 1)]);
    if (!i) { let k = b; const T1 = k => v.from + (22 + 14 * (b - k)) * q; X.go([[10.95, 30.02], P.queue(k)]); while (k > 0) { X.be(['stand', 'phone', 'fold'][Math.floor(3 * r())], Math.max(X.t, T1(k - 1) - 1), { yaw: HP }); k--; X.go([P.queue(k)], { v: 0.7 }); } X.be('talk', T1(0) + 5 * q, { yaw: HP }); X.be('reach', Math.max(X.t, T1(0) + 9 * q)); X.go([[13.95, 31.1], [13.6, P.CROSS]]); }
    else X.go([[10.75, 31.1], [11.3, 31.75]]);
    X.go(P.west(b) ? [[wx, P.CROSS], [wx, z]] : [[wx, P.CROSS], [wx, z]]); seated(X, i, Math.max(X.t + 1, s0 + 1.5 + 1.5 * i));
  });
  const IN = A(P.F.front, 0.38), seatWay = j => [A(P.F.front, P.bench(j)[1])];
  const sitBench = (X, j, until) => { X.jump(A(...P.bench(j))); while (X.t < until - 1e-6) X.be(['sit', 'sit-talk', 'sit-lean', 'sit-talk'][Math.floor(r() * 4)], Math.min(until, X.t + 6 + 9 * r()), { y: 0.45, yaw: fw }); X.jump(A(P.F.front, P.bench(j)[1])); };
  const seatOf = [], P0 = i => [A(P.F.walk, 0.38), IN]; T.forEach((X, i) => { X.go(P0(i)); if (i < 2) { const s = P.spot(i, game[0]); X.go(P.toSpot(i, game[0]).map(p => A(...p))); X.be('vr-idle', S.fits[i].at, { yaw: fw }); X.be('vr-idle', S.fits[i].on, { yaw: fw }); S.wear[i].push({ a: S.fits[i].on, who: i }); void s; } else { seatOf[i] = i - 2; X.go(seatWay(i - 2)); } });
  for (let k = 0; k < K; k++) {
    const R = S.rounds[k], N = S.rounds[k + 1], up = R.who; up.forEach((p, h) => { const X = T[p]; if (X.t < R.a) X.be('vr-idle', R.a, { yaw: fw }); X.play(R.runs[h], R.a, b, P.spot(h, R.g), R.b); });
    /* off, on the hook, a seat; the next one takes it, wipes it, puts it on */
    const outs = up.map((p, h) => [p, h]).filter(([p, h]) => !N || N.who[h] !== p).reverse(); let D = R.b + 1.2; const w = S.wear;
    const ins = N ? N.who.map((p, h) => [p, h]).filter(([p, h]) => up[h] !== p) : []; ins.forEach(([p], j) => { if (seatOf[p] === undefined || up.includes(p)) return; const X = T[p]; sitBench(X, seatOf[p], R.b + 0.4 + 1.4 * (ins.length - 1 - j)); X.go([IN, A(...P.waitAt(j))]); seatOf[p] = undefined; });
    for (const [p, h] of outs) {
      const X = T[p]; X.be('vr-ready', D, { yaw: fw }); const a = X.t; X.be('vr-off', a + ON, { yaw: fw }); const W = w[h][w[h].length - 1]; W.b = a + OFF_AT; X.go([...back(P.toSpot(h, R.g).slice(0, -1)).map(p => A(...p)), A(...P.D)], { pose: 'carry' }); X.be('reach', X.t + HANG, { yaw: 0 }); W.hung = X.t - 0.7; D = X.t + 0.4 - ON;
      if (N && !N.who.includes(p)) { const j = [0, 1].find(j => !seatOf.includes(j)); seatOf[p] = j; X.go(seatWay(j)); } else if (N) { X.go([A(...P.waitAt(1))]); }
    }
    D = Math.max(D + ON, ...ins.map(([p]) => T[p].t)); for (const [p, h] of ins) { const X = T[p], way = P.toSpot(h, N.g).map(p => A(...p)); X.be('stand', Math.max(X.t, D), { yaw: fw }); X.go([A(...P.D)]); const pick = X.t + 1.0; X.be('reach', X.t + 1.6 + WIPE, { yaw: 0 }); X.go(way, { pose: 'carry' }); D = X.t; const on = X.t + ON_AT; X.be('vr-on', X.t + ON, { yaw: fw }); w[h].push({ a: on, who: p, pick, wiped: pick + WIPE }); }
    // whoever stays on goes to where the next game begins, once the others are off the soft floor
    if (N) up.forEach((p, h) => { if (N.who[h] !== p) return; const X = T[p], a = P.spot(h, R.g), c = P.spot(h, N.g); X.be('vr-idle', Math.max(X.t, N.a - 5), { yaw: fw }); if (a[0] !== c[0]) X.go([A(...c)], { v: 0.5, pose: 'vr-edge' }); });
  }
  /* out: the scores by the door, then home */
  const ends = T.map((X, i) => ({ X, i })).sort((a, c) => (seatOf[a.i] ?? 9) - (seatOf[c.i] ?? 9)); const hung = Math.max(...S.wear.flat().map(w => w.hung || 0)); let last = over; ends.forEach(({ X, i }, j) => { if (seatOf[i] !== undefined) sitBench(X, seatOf[i], hung + 2.4 + 1.7 * j); const wx = P.walkX(b), L = P.linger(b, i); if (seatOf[i] !== undefined) X.go([IN]); X.go([A(P.F.walk, 0.38), [wx, P.CROSS], [L[0], P.CROSS], L]); last = Math.max(last, X.t); const go = v.end + 56 + 11 * b + 1.4 * i; X.be(['talk', 'think', 'phone', 'talk'][i % 4], X.t + 9, { yaw: Math.PI + 0.3 * (r() - 0.5) }); while (X.t < go) X.be(['stand', 'talk', 'yes', 'phone', 'fold', 'talk'][Math.floor(6 * r())], Math.min(go, X.t + 6 + 9 * r()), { yaw: Math.PI + 0.9 * (r() - 0.5) }); X.go([[11.25, L[1]], P.EXIT]); });
  S.out = last; S.people = T.map(X => X.S); S.person = i => S.people[i];
  /* the host cleans what was worn, before anybody else comes */
  S.clean = Array.from({ length: Math.min(2, n) }, (_, h) => ({ h, a: e - (o ? 40 : 82) + h * CLEAN, b: e - (o ? 40 : 82) + (h + 1) * CLEAN }));
  S.round = t => S.rounds.find(R => t >= R.a && t < R.b) || null; return S;
}
/* ---- where headset h of a session is at t: o = { mode: 'hook' | 'carried' | 'on' | 'host', who, k } */
export function headset(S, h, t, o = {}) {
  o.mode = 'hook'; o.who = -1; o.k = 0; const f = S.fits[h]; if (!f) return o; if (t >= f.pick && t < f.on) { o.mode = 'host'; o.k = t < f.at ? 0 : (t - f.at) / FIT.on; o.who = S.wear[h][0].who; return o; }
  for (const w of S.wear[h]) { if (w.pick && t >= w.pick && t < w.a) { o.mode = 'carried'; o.who = w.who; o.k = G.cl((t - w.a + 1.4) / 1.4); return o; } if (t >= w.a && t < w.b) { o.mode = 'on'; o.who = w.who; return o; } if (t >= w.b && t < w.hung) { o.mode = 'carried'; o.who = w.who; o.k = G.cl(1 - (t - w.b) / 0.9); return o; } }
  for (const c of S.clean) if (c.h === h && t >= c.a + 0.8 && t < c.b - 0.8) { o.mode = 'host'; o.k = -1; return o; } return o;
}
