// WHO BOWLS WHAT, AND WHERE EVERYBODY IS: a visit's whole hour worked out from its seed the first time it is asked for (every throw out of shots.json, so its result is
// known; every walk, seat, snack and cheer), then looked up by the clock. Pure: skipping the clock, a reload and a monitor all agree. Seconds after midnight.
import { newMatch, bits, total } from './scoring.js'; import { LEN, FAULTS } from './cycle.js'; import * as P from './plan.js';
export const mul = seed => { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
export const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const FIRST = ['Ada', 'Ben', 'Cleo', 'Dev', 'Edie', 'Finn', 'Gus', 'Hana', 'Ivy', 'Jo', 'Kit', 'Lou', 'Mo', 'Nia', 'Otto', 'Pia', 'Quin', 'Ray', 'Sol', 'Tess', 'Uma', 'Vic', 'Wren', 'Xan', 'Yas', 'Zed', 'Bea', 'Cal', 'Dot', 'Eli', 'Fay', 'Gil', 'Hal', 'Ines', 'Jem', 'Kai', 'Lena', 'Max', 'Nell', 'Omar'];
export const WEST = -Math.PI / 2, V = 1.3, RELEASE = 1.15, FIRE = 23.42;         // where a bowler lets go
export const shotOf = (lib, k, r) => ({ x: r[0], aim: r[1], speed: r[2], side: r[3], mass: lib.kg[k] });

/* ---- a list of what one person does */
export function track() {
  const S = []; let t = 0, x = 0, z = 0, d = 0; const T = { S, get t() { return t; }, get at() { return [x, z]; },
    begin(a, q) { t = a; [x, z] = q; return T; },
    go(pts, q = {}) { const p = [[x, z], ...pts], l = P.len(p), v = q.v || V; if (l < 0.02) return T; S.push({ a: t, b: t + l / v, k: 'walk', pose: q.pose || 'walk', pts: p, v, d, prop: q.prop || null }); t += l / v; d += l; [x, z] = p[p.length - 1]; return T; },
    be(pose, until, q = {}) { if (until <= t) return T; S.push({ a: t, b: until, k: 'be', pose, x, z, y: q.y, yaw: q.yaw ?? 0, prop: q.prop || null }); t = until; return T; },
    sit(s, until, r, q = {}) { while (t < until) { const n = Math.min(until, t + 7 + 14 * r()); S.push({ a: t, b: n, k: 'be', pose: q.pose || ['sit', 'sit-talk', 'sit-lean', 'sit-cross', 'sit-talk'][Math.floor(r() * 5)], x: s.x, z: s.z, y: s.y, yaw: s.yaw, prop: q.prop || null }); t = n; } return T; } };
  return T;
}
export function look(S, t, o) {
  if (!S.length || t < S[0].a || t > S[S.length - 1].b) return false; let lo = 0, hi = S.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (S[m].a <= t) lo = m; else hi = m - 1; }
  const s = S[lo]; o.since = t - s.a; o.prop = s.prop; o.pose = s.pose;
  if (s.k === 'walk') { const d = Math.min((t - s.a) * s.v, (s.b - s.a) * s.v), q = P.along(s.pts, d), A = s.pts[q[2] - 1], B = s.pts[q[2]]; o.x = q[0]; o.z = q[1]; o.yaw = Math.atan2(B[0] - A[0], B[1] - A[1]); o.d = s.d + d; o.y = P.height(q[0], q[1]); }
  else { o.x = s.x; o.z = s.z; o.yaw = s.yaw; o.d = 0; o.y = s.y ?? P.height(s.x, s.z); } return true;
}

/* ---- the machine man's round: the same every day by the clock, so where he is when a lamp comes on is known */
const ROUND = (() => { const L = []; let t = 0, at = P.BENCH; const go = (q, pose, s, yaw, task) => { const p = P.techPath(at, q), w = P.len(p) / 1.15; L.push({ a: t, b: t + w, pts: p, w: true, task: 'walking the machines' }); t += w; L.push({ a: t, b: t + s, at: q, pose, yaw, task }); t += s; at = q; };
  go(P.BENCH, 'reach', 70, 0, 'mending a pin table grip at the bench'); for (const u of [11, 9, 7]) go(P.behind(u), u % 4 === 1 ? 'crouch' : 'reach', 22, Math.PI / 2, 'oiling the elevator bearings'); go(P.SHELF, 'reach', 16, 0, 'fetching a belt'); for (const u of [6, 4, 2]) go(P.behind(u), 'crouch', 26, Math.PI / 2, 'checking the drive belts'); go(P.RACK, 'reach', 18, 0, 'taking a fresh pin off the spare rack');
  for (const u of [0, 1, 3]) go(P.behind(u), 'reach', 20, Math.PI / 2, 'swapping a worn pin'); for (const u of [5, 8, 10]) go(P.behind(u), 'think', 15, Math.PI / 2, 'listening to the gearbox'); go(P.BENCH, 'think', 30, 0, 'writing up the log'); L.T = t; return L; })();
export function round(t, o = {}) { const k = ((t % ROUND.T) + ROUND.T) % ROUND.T; let i = 0; while (i < ROUND.length - 1 && ROUND[i].b <= k) i++; const s = ROUND[i]; o.task = s.task; o.y = 0; o.prop = null; if (s.w) { const d = (k - s.a) * 1.15, q = P.along(s.pts, d), A = s.pts[q[2] - 1], B = s.pts[q[2]]; o.x = q[0]; o.z = q[1]; o.yaw = Math.atan2(B[0] - A[0], B[1] - A[1]); o.pose = 'walk'; o.d = t * 1.15; o.since = 0; } else { o.x = s.at[0]; o.z = s.at[1]; o.yaw = s.yaw; o.pose = s.pose; o.d = 0; o.since = k - s.a; } return o; }
// a fault that stops the machine at second `t`: when he sets off, is there, has cleared it, has watched it run
export function repair(u, type, t) { const q = round(t + 4), from = [q.x, q.z], to = P.behind(u), path = P.techPath(from, to), there = t + 4 + P.len(path) / 1.45; return { u, type, t, go: t + 4, from, path, there, stop: there + 4, clear: there + 4 + FAULTS[type].work, end: there + 4 + FAULTS[type].work + 6 }; }
// his whole way through a list of faults: one after another when they come close together (straight from one machine to the next, at a walk), and
// each time back to where his round has got to by then
const ways = new Map(); function way(faults) {
  const key = faults.map(f => `${f.u}|${f.t}|${f.end}`).join(); let L = ways.get(key); if (L) return L; L = []; if (ways.size > 40) ways.clear(); ways.set(key, L);
  for (const f of faults.slice().sort((a, b) => a.t - b.t)) {
    const z = L[L.length - 1], busy = z && f.go < z.back, to = P.behind(f.u), q = { f, to, s: f.go, path: f.path, there: f.there, stop: f.stop, clear: f.clear, done: Math.max(f.end, f.there + 3) };
    if (busy) { q.s = Math.max(f.go, z.done); const p = q.s > z.done ? P.along(z.home, (q.s - z.done) * z.pace) : z.to; z.back = q.s; q.path = P.techPath([p[0], p[1]], to); q.there = q.s + P.len(q.path) / 1.45; const late = q.there >= f.end - 6; q.stop = late ? q.there : q.there + 4; q.clear = late ? q.there : Math.max(q.there + 6, f.clear); q.done = Math.max(q.clear + 6, f.end); }
    let T = 1; for (; T < 240; T++) { const b = round(q.done + T), l = P.len(P.techPath(to, [b.x, b.z])); if (l / 1.3 <= T) { q.home = P.techPath(to, [b.x, b.z]); q.pace = l / T; break; } } q.back = q.done + T; q.home ??= [to, to]; q.pace ??= 0; L.push(q); }
  return L;
}
export function tech(t, faults, o = {}) {
  let q = null; for (const w of way(faults)) if (w.s <= t && t < w.back) q = w; if (!q) return round(t, o); const f = q.f;
  o.y = 0; o.prop = null; o.d = 0; o.since = 0; o.yaw = Math.PI / 2; [o.x, o.z] = q.to; const walk = (p, d) => { const e = P.along(p, d), A = p[e[2] - 1], B = p[e[2]]; o.x = e[0]; o.z = e[1]; o.yaw = Math.atan2(B[0] - A[0], B[1] - A[1]); o.pose = 'walk'; o.d = d; };
  if (t < q.there) { walk(q.path, (t - q.s) * 1.45); o.task = `going to lane ${f.u + 1}`; } else if (t < q.stop) { o.pose = 'reach'; o.since = t - q.there; o.task = `stopping lane ${f.u + 1} at its panel`; }
  else if (t < q.clear) { const k = Math.floor((t - q.stop) / 13) % 3; o.pose = ['crouch', 'reach', 'crouch'][k]; o.task = FAULTS[f.type].hand; o.since = (t - q.stop) % 13; } else if (t < q.done) { o.pose = t < q.clear + 2.5 ? 'reach' : 'think'; o.task = 'watching a cycle'; }
  else { walk(q.home, (t - q.done) * q.pace); o.task = 'back to his round'; } return o;
}
export function backBy(f) { let T = 1; for (; T < 240; T++) { const b = round(f.end + T); if (P.len(P.techPath(P.behind(f.u), [b.x, b.z])) / 1.3 <= T) break; } f.back = f.end + T; return f; }

// the card as it stands at t, played again from the throws of that game (kept until the next ball is down)
export function cardAt(S, t) { const { throws, names } = S, i = S.at(t); let n = i >= 0 && !(throws[i].t0 <= t) ? i - 1 : i; if (n >= 0 && throws[n + 1] && throws[n + 1].game > throws[n].game && t > throws[n].end + 14) return S._c0 && S._c0.g === throws[n + 1].game ? S._c0 : (S._c0 = { M: newMatch(names), n: -1, g: throws[n + 1].game, game: throws[n + 1].game }); if (S._c && S._c.n === n) return S._c; if (n < 0) return S._c = { M: newMatch(names), n: -1, game: 0 }; const g = throws[n].game, M = newMatch(names); for (let k = 0; k <= n; k++) if (throws[k].game === g) M.roll(throws[k].res.pins); return S._c = { M, n, game: g, last: throws[n] }; }
/* ---- one party's hour */
export function makeSession(v, lib, over = {}) {
  const r = mul(v.seed ^ 0x51f15e), n = v.size, u = v.unit, names = [], used = new Set(); for (let i = 0; i < n; i++) { let k; do k = Math.floor(r() * FIRST.length); while (used.has(k)); used.add(k); names.push(v.names && v.names[i] || FIRST[k]); }
  const skill = Array.from({ length: n }, (_, i) => { const q = r(); if (v.skill) return v.skill[i]; return v.kids && v.kids[i] ? (q < 0.8 ? 0 : 1) : q < 0.24 ? 0 : q < 0.58 ? 1 : q < 0.84 ? 2 : q < 0.96 ? 3 : 4; });
  const throws = [], games = [], breaks = [], w0 = r() < 0.09 ? 6 + Math.floor(r() * 30) : -1, t0 = ['jam', 'ball', 'pick'][Math.floor(r() * 3)], wants = over.fault ? over.fault.n : w0, type = over.fault ? over.fault.type : t0, slow = (n < 3 ? 8 : n < 5 ? 3.5 : 0.5) + 3 * r(); let fault = null, R = v.start + 78 + 25 * r(), last = v.end - 70;
  for (let g = 0; g < 6 && R < last - 240; g++) { const M = newMatch(names), G = { from: R, M }; games.push(G);
    while (!M.over && R < last) { const who = M.turn, k = skill[who], a = Math.floor(r() * lib.shots[k].length), A = lib.shots[k][a]; let up = 1023, b = -1;
      for (;;) { const row = b < 0 ? A : A[6][b], res = M.roll(bits(up) - bits(row[4])), kind = row[4] && !res.done ? 'keep' : 'clear', T = { R, who, k, a, b, up, left: row[4], res, kind, t0: R + row[5] + 0.5, game: g, side: b < 0 ? 0 : 1 }; T.end = T.t0 + LEN[kind]; T.pause = 0; throws.push(T);
        if (throws.length - 1 === wants && (!(type === 'pick' && kind === 'clear') || over.fault)) { const f = backBy(repair(u, type, T.t0 + FAULTS[type].at[kind])); if (over.end) { f.end = over.end; f.clear = Math.min(f.clear, f.end); f.stop = Math.min(f.stop, f.end); f.him = true; backBy(f); } T.pause = f.end - f.t; T.end += T.pause; fault = { ...f, throw: throws.length - 1, kind }; }
        T.next = T.end; R = T.end + 1.6 + (0.4 + 0.6 * r()) * slow * (kind === 'keep' ? 0.5 : 1.2) + (kind === 'keep' ? 0 : 1.6); up = kind === 'keep' ? row[4] : 1023; if (kind !== 'keep') break; b = Math.floor(r() * 3); if (R >= last) break; } }
    G.to = throws.length ? throws[throws.length - 1].end : R; G.whole = M.over; if (M.over) { breaks.push([G.to, R + 100 + 80 * r()]); R = breaks[breaks.length - 1][1]; } }
  const S = { v, names, skill, throws, games, fault, breaks, people: [], lib: q => lib.shots[q.k][q.a] };
  // which throw is the last one let go by t (−1 none)
  S.at = t => { let lo = -1, hi = throws.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (throws[m].R <= t) lo = m; else hi = m - 1; } return lo; };
  S.cycleTime = (T, t) => { const c = t - T.t0; if (!T.pause) return c; const h = fault.t - T.t0; return c < h ? c : c < h + T.pause ? h : c - T.pause; };
  // the card as it stands at t, played again from the throws of that game
  S.card = t => cardAt(S, t);
  S.person = i => S.people[i] ??= person(S, i); return S;
}
// one ball by person i: up from the seat (idleTo fills the time before), the ball off the return, the walk, the swing, the look, the cheer. Ends at the foul line
export function bowlOne(T, S, q, i, r, stayed, idleTo) {
  const u = S.v.unit, zc = P.laneZ(u), sg = P.side(u), pk = P.pick(u), st = P.seat(u, i), aisle = [st.x, zc + (i % 2 ? 0.12 : -0.12)], row = q.b < 0 ? S.lib(q) : S.lib(q)[6][q.b], stand = [FIRE, zc + row[0] + 0.25], stance = [25.7, zc + row[0] * 0.8 + 0.14 - sg * 0.12], go1 = P.len([stance, [24.6, stand[1]], stand]) / 1.5, B = q.R - RELEASE, S0 = B - go1 - 0.7, w = P.len([pk, stance]) / V;
  if (!stayed) { const up = S0 - (P.len([aisle, [28.35, zc], pk]) + 0.5) / V - 1.8 - w; if (up > T.t) idleTo(up); T.go([aisle, [28.35, zc], pk]); }
  T.be('fold', S0 - 1.8 - w, { yaw: WEST }); q.lift = Math.max(T.t, S0 - 0.9 - w); T.be('reach', S0 - w, { yaw: sg > 0 ? 0 : Math.PI }); T.go([stance], { pose: 'carry' }); T.be('stand', B - go1, { yaw: WEST }); T.go([[24.6, stand[1]], stand], { pose: 'carry', v: 1.5 }); T.be('bowl', T.t + 2.2, { yaw: WEST });
  const good = q.res.strike || q.res.spare; T.be('stand', q.t0 - 0.6, { yaw: WEST }); if (good) T.be(r() < 0.3 ? 'dance' : 'cheer', q.t0 + 2.2, { yaw: r() < 0.5 ? WEST : Math.PI / 2 }); else if (!q.res.pins) T.be('no', q.t0 + 1.0, { yaw: Math.PI / 2 }); else T.be('stand', q.t0 + 0.5, { yaw: WEST });
}
function person(S, i) {
  const { v, throws, breaks } = S, u = v.unit, n = v.size, r = mul(v.seed + 7919 * (i + 1)), zc = P.laneZ(u), T = track(), st = P.seat(u, i), wt = P.isle(u, i), nap = 480 - (v.start - v.from) ;
  /* in: shoes, a seat in the lounge, the lane */
  const e = [38.6 + 0.28 * ((i % 3) - 1), 13.6 - 0.1 * (i % 2)]; T.begin(v.from + i * 1.7, e); const sh = P.shoe(u, i), quick = v.start - v.from < 200;
  T.go([[38.7 + 0.2 * (i % 2), 15.0], [sh[0] - 0.35, sh[1] - 0.45], sh]); const served = v.from + (quick ? 24 : 38 + 60 * r()) + i * 3; T.be(i ? ['talk', 'stand', 'fold'][Math.floor(r() * 3)] : 'talk', served - 4, { yaw: 0 }); T.be('reach', served, { yaw: 0 });
  const leave = v.start + 6 + i * 1.6;
  if (!quick) { T.go([[sh[0] - 0.35, 14.3], ...(v.unit % 3 === 2 && i % 2 ? [] : [[P.ISLES[u][0] + 1.3, 13.2], [P.ISLES[u][0] + 1.3, wt.out]]), [wt.x, wt.out]].filter(Boolean)); T.go([[wt.x, wt.z + (wt.out - wt.z) * 0.35]]); T.sit(wt, T.t + 38 + 20 * r(), r, { pose: 'sit-lean' }); T.sit(wt, leave, r); T.go([[wt.x, wt.out], ...(v.unit % 3 === 2 && i % 2 ? [[wt.x, 13.4]] : [[P.ISLES[u][0] + 1.3, wt.out], [P.ISLES[u][0] + 1.3, 13.4]]), [39.2, 14.6], ...P.lanePath(u)]); } else T.go([[sh[0] - 0.35, sh[1] - 0.6], [39.4, 16.6], ...P.lanePath(u)]);
  const aisle = [st.x, zc + (i % 2 ? 0.12 : -0.12)], sitDown = () => { T.go([[Math.min(30.6, st.x + 0.15), aisle[1]], aisle, [st.x, zc + (st.z - zc) * 0.55]]); }, back = () => { T.go([[25.6, zc - P.side(u) * 0.15], [28.35, zc], [28.45, zc + (i % 2 ? 0.12 : -0.12)], aisle, [st.x, zc + (st.z - zc) * 0.55]]); };
  sitDown(); let cup = null, cupTill = 0;
  /* the lane: my throws, in between a seat, a snack, a cheer for a strike */
  const mine = throws.map((t, k) => [t, k]).filter(q => q[0].who === i), treat = 1 + Math.floor(2 * r()), pk = P.pick(u), sg = P.side(u); let trips = 0, away = false;
  const idleTo = until => {
    while (T.t < until - 0.05) { const gap = until - T.t;
      if (gap > 150 && trips < treat && r() < 0.5) { trips++; const k = Math.floor(r() * 8), way = P.barPath(u, k), w = way.slice(1), w0 = P.len([[st.x, zc], ...way]) / V; T.go([aisle, [30.7, aisle[1]], way[0], ...w]); T.be('talk', T.t + 6 + 10 * r(), { yaw: Math.PI / 2 }); T.be('reach', T.t + 3.5, { yaw: Math.PI / 2 }); cup = r() < 0.6 ? 'cup' : 'box'; cupTill = T.t + w0 + 160; T.go([...way.slice(0, -1).reverse(), [30.7, aisle[1]], aisle, [st.x, zc + (st.z - zc) * 0.55]], { prop: cup }); continue; }
      const nextStrike = throws.find(q => q.who !== i && q.res.strike && q.t0 - 0.9 > T.t && q.t0 + 5 < until); const cheer = nextStrike && r() < 0.45;
      const stop = Math.min(until, cheer ? nextStrike.t0 - 0.9 : T.t + 30 + 40 * r()); T.sit(st, stop, r, { prop: T.t < cupTill ? cup : null }); if (cheer) { T.go([[st.x, zc + (st.z - zc) * 0.42]], { v: 0.8 }); T.be('cheer', T.t + 2.6, { yaw: WEST }); T.go([[st.x, zc + (st.z - zc) * 0.55]], { v: 0.8 }); } } };
  for (let m = 0; m < mine.length; m++) { const [q] = mine[m], nx = mine[m + 1] && mine[m + 1][0], more = nx && nx.side === 1 && throws.indexOf(nx) === throws.indexOf(q) + 1, stay = !!(more || nx && nx.R - q.t0 < 26); bowlOne(T, S, q, i, r, mine[m - 1] && mine[m - 1].stay, idleTo); mine[m].stay = stay; if (!stay) back(); else T.go([[25.6, zc - sg * 0.1], pk]); }
  /* home */
  const end = Math.max(T.t, v.end + 2 + i * 1.5); idleTo(end); const h = [P.shoe(u, 0)[0] + (i % 2) * 0.3, 18.4 - 0.62 * (i >> 1)]; T.go([aisle, [30.7, aisle[1]], ...[...P.lanePath(u)].reverse(), [h[0] - 0.35, h[1] - 0.35], h]); T.be('reach', T.t + 5 + i, { yaw: 0 }); T.go([[h[0] - 0.4, h[1] - 0.9], [39.3, 15.7], [38.6 + 0.2 * (i % 3), 15.4]]); T.be('stand', Math.min(v.to, T.t + 2), { yaw: Math.PI }); return T.S;
}
