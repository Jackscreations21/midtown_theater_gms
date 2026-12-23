// WHO PLAYS WHAT, AND WHERE EVERYBODY IS: a party's whole round worked out from its seed the first time it is asked for. The putts come out of plays.json (made by the real ball), each struck
// at the second of the clock that suits what moves, so every result is known and nothing is broken by skipping about. The walks are worked out a hole at a time, when somebody looks. Pure. Seconds after midnight.
import { HOLES, LIMIT, floorY, mod } from './course.js'; import * as P from './plan.js';
export const mul = seed => { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const FIRST = ['Ada', 'Ben', 'Cleo', 'Dev', 'Edie', 'Finn', 'Gus', 'Hana', 'Ivy', 'Jo', 'Kit', 'Lou', 'Mo', 'Nia', 'Otto', 'Pia', 'Quin', 'Ray', 'Sol', 'Tess', 'Uma', 'Vic', 'Wren', 'Xan', 'Yas', 'Zed', 'Bea', 'Cal', 'Dot', 'Eli', 'Fay', 'Gil', 'Hal', 'Ines', 'Jem', 'Kai', 'Lena', 'Max', 'Nell', 'Omar'];
export const COLOURS = ['#ff2f9a', '#2fe0ff', '#a6ff2a', '#ff8a1f', '#c86bff', '#ffe92e', '#ff4b4b', '#35ff9e'], HIT = 0.8, V = 1.25;
export const strokes = p => { let n = 0; for (const s of p) n += s[6] === 2 ? 2 : 1; return p[p.length - 1][6] === 1 ? Math.min(n, LIMIT) : LIMIT; };
export const ace = p => p.length === 1 && p[0][6] === 1;
// how the wait for the moment and the roll add up, for choosing plays that fit the time there is
const lasts = (h, p) => p.reduce((s, q) => s + 4.6 + q[3] + (q[0] >= 0 ? h.P * 0.4 : 0), 0);
export function prepare(lib) { for (const [i, q] of lib.holes.entries()) q.plays = q.plays.map(L => L.filter(p => p.every(s => s[3] < 9.5)).map(p => { p.n = strokes(p); p.secs = lasts(HOLES[i], p); return p; })); return lib; }
// the ball before stroke j of a play
export const lie = (h, p, j) => { for (let k = j - 1; k >= 0; k--) if (p[k][6] === 0) return [p[k][4], p[k][5]]; return h.tee; };
const stand = (h, p, j) => (p[j].st ??= P.stance(h, ...lie(h, p, j), p[j][1]));
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/* ---- a list of what one person does */
export function track(t = 0, at = [0, 0]) {
  const S = []; let [x, z] = at, d = 0; const T = { S, get t() { return t; }, get at() { return [x, z]; }, set(a, q) { t = a; [x, z] = q; return T; },
    // walk to q; by: there by then if it can be (no faster than a trot)
    go(q, by, v = V) { const p = P.path([x, z], q), l = P.len(p); if (l < 0.02) return T; let u = v; if (by !== undefined && t + l / v > by) u = Math.min(1.75, l / Math.max(0.1, by - t)); S.push({ a: t, b: t + l / u, pts: p, v: u, d }); t += l / u; d += l; x = q[0]; z = q[1]; return T; },
    be(pose, until, yaw, q = {}) { if (until <= t + 1e-6) return T; S.push({ a: t, b: until, pose, x, z, yaw, y: q.y, prop: q.prop || null, from: q.from }); t = until; return T; } };
  return T;
}
export function look(S, t, o) {
  if (!S.length) return false; let lo = 0, hi = S.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (S[m].a <= t) lo = m; else hi = m - 1; } const s = S[lo]; o.prop = null; o.d = 0; o.since = Math.max(0, t - (s.from ?? s.a));
  if (s.pts) { const d = Math.max(0, Math.min((t - s.a) * s.v, (s.b - s.a) * s.v)), q = P.along(s.pts, d), A = s.pts[q[2] - 1], B = s.pts[q[2]]; o.x = q[0]; o.z = q[1]; o.pose = t > s.b ? 'stand' : 'walk'; o.d = s.d + d; o.y = floorY(q[0], q[1]);
    let yaw = Math.atan2(B[0] - A[0], B[1] - A[1]); const n = P.along(s.pts, d + 0.35), m = P.along(s.pts, Math.max(0, d - 0.1)); if (far(n, m) > 0.05) yaw = Math.atan2(n[0] - m[0], n[1] - m[1]); o.yaw = yaw; }
  else { o.x = s.x; o.z = s.z; o.yaw = s.yaw; o.pose = s.pose; o.y = s.y ?? floorY(s.x, s.z); o.prop = s.prop; } return true;
}

/* ---- one party's round. prev: the round of the party ahead, or null */
// holds: { hole index: second } a tee they were kept waiting at, and when they were let go
export function makeRound(v, lib, prev = null, holds = null) {
  const r = mul(v.seed ^ 0x601f), n = v.size, names = [], used = new Set(); for (let i = 0; i < n; i++) { let k; do k = Math.floor(r() * FIRST.length); while (used.has(k)); used.add(k); names.push(FIRST[k]); }
  const c0 = Math.floor(r() * 8), colours = Array.from({ length: n }, (_, i) => (c0 + i * 3) % 8), kind = Array.from({ length: n }, (_, i) => { const q = r(); return v.kids && v.kids[i] ? (q < 0.75 ? 0 : 1) : q < 0.18 ? 0 : q < 0.62 ? 1 : q < 0.92 ? 2 : 3; });
  const R = { v, n, names, colours, kind, holes: [], people: [], frz: Infinity, seed: v.seed, prev }, slot = (v.end - v.start) / 18; let t = v.start, order = names.map((_, i) => i);
  for (const h of HOLES) {
    const H = { h, plays: [], strokes: [], done: [], scores: [] }; let from = Math.max(t, v.start + h.i * slot - 40); if (prev && prev.holes[h.i]) from = Math.max(from, prev.holes[h.i].end + 2); if (holds && holds[h.i]) from = Math.max(from, holds[h.i]); H.from = t; H.tee = from;
    const late = from - (v.start + h.i * slot), room = slot - 14 - Math.max(0, late) * 0.6; const L = lib.holes[h.i].plays;
    for (let i = 0; i < n; i++) { let p; for (let q = 0; q < 6; q++) { p = L[kind[i]][Math.floor(r() * L[kind[i]].length)]; if (!ace(p) || r() < 0.2) break; } H.plays.push(p); }
    for (let q = 0; q < 14 && H.plays.reduce((s, p) => s + p.secs, 0) > room; q++) { let w = 0; for (let i = 1; i < n; i++) if (H.plays[i].secs > H.plays[w].secs) w = i; const now = H.plays[w], C = L[Math.min(3, kind[w] + (q > 6 ? 1 : 0))].filter(p => p.secs < now.secs - 2 && !ace(p)); if (!C.length) break; H.plays[w] = C[Math.floor(r() * C.length)]; }
    // the strokes in turn: off the tee in order (the last hole's best first), then whoever is farthest out
    const at = names.map((_, i) => h.teeSpots[i % 4]), k = Array(n).fill(0), ball = Array(n).fill(null), out = new Set(order); let queue = order.slice(), stop = from, free = from + 1.2 + 2 * r();
    while (out.size) { let i = queue.shift(); if (i === undefined) { let d = -1; for (const j of out) { const q = Math.hypot(ball[j][0] - h.cup[0], ball[j][1] - h.cup[1]); if (q > d) { d = q; i = j; } } }
      const p = H.plays[i], j = k[i]++, s = p[j], st = stand(h, p, j), walk = far(at[i], st.at) * 1.45 / V + 0.35; let T = Math.max(free + walk + 0.9 + 1.2 * r() + HIT, stop + 0.5 + HIT); for (const q of H.strokes) if (q.i !== i && far(q.st.at, st.at) < P.APART) T = Math.max(T, q.T + HIT + 2.6 + HIT); if (s[0] >= 0) T += mod(s[0] - T, h.P); const [x, z] = lie(h, p, j);
      H.strokes.push({ T, i, j, s, st, x, z, t1: T + s[3], how: s[6] }); at[i] = st.at; free = T; stop = T + s[3]; if (s[6] === 1) { out.delete(i); H.done[i] = stop; stop += 1.4; } else if (j === p.length - 1) { out.delete(i); H.done[i] = stop + 0.8; stop += 0.8; } else ball[i] = lie(h, p, j + 1); }
    H.scores = H.plays.map(p => p.n); H.last = stop; H.end = Math.max(stop + 3.4, ...H.strokes.map(s => s.t1 + (s.how === 1 ? s.j ? 5.6 : 8.6 : 3.8))); order = names.map((_, i) => i).sort((a, b) => H.scores[a] - H.scores[b] || order.indexOf(a) - order.indexOf(b));
    let arrive = H.end; if (h.n < 18) { const q = HOLES[h.i + 1]; R.ways ??= []; for (let i = 0; i < n; i++) arrive = Math.max(arrive, H.end + i * 0.5 + 0.6 + lib.hops[h.i][i % 4] / V); } H.next = arrive; t = arrive; R.holes.push(H); }
  R.over = R.holes[17].end; R.total = names.map((_, i) => R.holes.reduce((s, H) => s + H.scores[i], 0));
  R.at = t => { let lo = -1, hi = 17; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (R.holes[m].from <= t) lo = m; else hi = m - 1; } return lo; };
  R.person = (i, k) => { const id = k < 0 ? 76 + i : k * 4 + i; if (!R.people[id]) { if (k < 0 || k > 17) R.people[id] = part(R, i, k); else hole(R, k).forEach((S, j) => { R.people[k * 4 + j] = S; }); } return R.people[id]; };
  return R;
}
// the walk from each hole's cup side to the next tee, once
export function hops(lib) { lib.hops = HOLES.slice(0, 17).map((h, k) => [0, 1, 2, 3].map(i => Math.max(...h.spots.slice(0, 13).map(q => P.len(P.path(q, HOLES[k + 1].teeSpots[i])))) * 0.85)); return lib; }

// what person i does in part k: -1 coming in, 0 … 17 a hole (from its tee places to the next tee's), 18 going home
function part(R, i, k) {
  const { v, n } = R, r = mul(R.seed + 7919 * (i + 1) + 131 * (k + 2)), face = (q, p) => Math.atan2(p[0] - q[0], p[1] - q[1]);
  if (k === -1) { const e = [40 + 0.3 * (i - (n - 1) / 2), 20.2], s = P.DESK.serve(i), first = R.holes[0], T = track(v.from + i * 1.3, e), q = HOLES[0].teeSpots[i]; T.go([40.4 + 0.62 * i, 21.45]); T.be('stand', v.from + 9 + i * 1.5, Math.PI / 2); T.go(s); const N = Math.PI, got = v.from + 34 + i * 7; T.be(i ? 'talk' : 'stand', got - 3, N); T.be('reach', got, N); T.be(i % 2 ? 'fold' : 'talk', Math.max(got + 2, v.start - 62 + i * 2.2), N + (i % 2 ? 0.7 : -0.7)); T.go(q, first.tee - 1); T.be(['talk', 'stand', 'fold'][Math.floor(r() * 3)], first.from + 0.01, face(q, [HOLES[0].o[0] + 2, HOLES[0].o[1] + 1.1])); return T.S; }
  if (k === 18) { const H = R.holes[17], T0 = R.person(i, 17), z = T0[T0.length - 1], T = track(H.end, z.pts ? z.pts[z.pts.length - 1] : [z.x, z.z]), leave = v.to - 9 - (n - i) * 1.1; T.be('talk', H.end + i * 0.8, face(T.at, [47, 21])); if (T.t + 26 < leave) { T.go(P.DESK.serve(i)); T.be('reach', T.t + 2.4, Math.PI); T.be(i ? 'talk' : 'fold', leave - 1, Math.PI + (i % 2 ? 0.8 : -0.8)); } T.go([39.2 + 0.6 * i, 21.6], leave + 5); { const q = [40 + 0.4 * (i - (n - 1) / 2), 20.2]; T.be(i % 2 ? 'talk' : 'stand', v.to - 0.15 - far(T.at, q) / V, Math.PI + (i < n / 2 ? -0.9 : 0.9)); T.go(q, v.to - 0.1); } T.be('stand', v.to + 0.01, Math.PI); return T.S; }
}
// one hole for the whole party at once, so that nobody stands in anybody: the putts (and the room round them) are fixed; whoever is not putting stays where they are while that is clear, or goes to a
// place that stays clear until they are wanted again. → a list of walks and stands for each
function hole(R, k) { let best = null, bn = 1e9; for (let salt = 0; salt < 24 && bn > 0; salt++) { const L = plan(R, k, salt), n = close(L); if (n < bn) { bn = n; best = L; } } return best; }
// seconds in which two of them stand less than half a metre apart
export function close(L) { const st = L.map(S => S.filter(s => !s.pts)); let sum = 0; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) for (const a of st[i]) for (const b of st[j]) { if (b.a >= a.b) break; if (b.b > a.a && far([a.x, a.z], [b.x, b.z]) < 0.5) sum += Math.min(a.b, b.b) - Math.max(a.a, b.a); } return sum; }
function plan(R, k, salt) {
  const H = R.holes[k], h = H.h, n = R.n, cup = [h.o[0] + h.cup[0], h.o[1] + h.cup[1]], tee = [h.o[0] + h.tee[0], h.o[1] + h.tee[1]], face = (q, p) => Math.atan2(p[0] - q[0], p[1] - q[1]), rs = Array.from({ length: n }, (_, i) => mul(R.seed + 7919 * (i + 1) + 131 * (k + 2) + salt * 104729));
  const T = Array.from({ length: n }, (_, i) => track(H.from, h.teeSpots[i])), claims = []; const claim = (i, at, a, b) => { const c = { i, at, a, b }; claims.push(c); return c; };
  for (const s of H.strokes) claim(s.i, s.st.at, s.T - HIT - 1.0, s.T - HIT + 1.6);
  // when somebody else first wants the ground at `at` between a and b (Infinity: never), or how close it comes
  const wanted = (i, at, a, b) => { let t = Infinity; for (const c of claims) if (c.i !== i && c.b > a && c.a < b && far(c.at, at) < P.APART) t = Math.min(t, Math.max(a, c.a)); return t; };
  // looking on until `until`, standing where they are
  const idle = (i, until) => { const t = T[i], r = rs[i]; while (t.t < until - 0.05) { let s = null; for (const q of H.strokes) if (q.T - 3 <= t.t + 0.4) s = q; const nx = H.strokes.find(q => q.T - 3 > t.t + 0.4), e = Math.min(until, t.t + 3 + 5 * r(), nx ? Math.max(t.t + 0.6, nx.T - 3) : 1e12), a = H.strokes.find(q => q.how === 1 && q.j === 0 && q.t1 > t.t - 0.1 && q.t1 < e), miss = H.strokes.find(q => q.i === i && q.t1 >= t.t - 0.05 && q.t1 < e && (q.how === 2 || (q.how !== 1 && !H.strokes.some(w => w.i === i && w.T > q.T)))), yaw = face(t.at, s && t.t > s.T + 1 ? cup : s ? [h.o[0] + s.x, h.o[1] + s.z] : tee);
    if (a) { t.be('stand', a.t1 + 0.25, face(t.at, cup)); t.be(a.i === i && r() < 0.5 ? 'dance' : 'cheer', Math.min(until, a.t1 + 3.2), face(t.at, cup)); continue; } if (miss) { t.be('stand', miss.t1 + 0.05, face(t.at, cup)); t.be('no', Math.min(until, miss.t1 + 1.3), face(t.at, cup)); if (t.t < miss.t1 + 0.06) t.be('stand', miss.t1 + 0.06, yaw); continue; } t.be(['stand', 'talk', 'fold', 'stand', r() < 0.2 ? 'phone' : 'think'][Math.floor(r() * 5)], e, yaw); } };
  // from now until b (when they must be at q, or b itself when q is null)
  function fill(i, b, q) { const t = T[i]; for (let g = 0; g < 6; g++) { const out = p => q ? b - P.len(P.path(p, q)) / V : b, guess = p => q ? b - far(p, q) * 1.25 / V : b, d0 = out(t.at), w = wanted(i, t.at, t.t, Math.max(t.t, d0)); if (d0 <= t.t + 0.05) return; if (w === Infinity) { claim(i, t.at, t.t, d0); idle(i, d0); return; }
      let best = null, bc = 1e9; for (const p of h.spots) { const l = far(t.at, p) * 1.25 / V, c0 = far(t.at, p) < 0.05 ? 1e9 : 0, d = guess(p), arr = t.t + l, late = Math.max(0, arr - d), x = wanted(i, p, arr - 0.2, Math.max(arr, d)), bad = x === Infinity ? 0 : 6 + 30 / (1 + Math.max(0, x - arr)); const cost = l + late * 5 + bad + c0 + (salt ? 2.5 * rs[i]() : 0); if (cost < bc) { bc = cost; best = p; } }
      const l = P.len(P.path(t.at, best)) / V, go = w - l * 0.5 - 0.6; if (go > t.t + 1.5) { claim(i, t.at, t.t, go); idle(i, go); } if (q && t.t + l > out(best)) { const lq = P.len(P.path(t.at, q)) / 1.4, z = wanted(i, q, t.t + lq, b); if (z !== Infinity) { let e = t.t; for (const c of claims) if (c.i !== i && c.a < b - 0.2 && c.b > t.t + lq && far(c.at, q) < P.APART) e = Math.max(e, c.b); idle(i, Math.min(b - lq, e)); } t.go(q, b, 1.5); claim(i, q, t.t, b); return; } t.go(best, undefined, 1.35); } idle(i, q ? b - P.len(P.path(t.at, q)) / V : b); }
  // each one's day at the hole, in the order it comes: up to a putt, after it, the ball out of the cup, the end
  const jobs = []; for (let i = 0; i < n; i++) { const mine = H.strokes.filter(s => s.i === i); mine.forEach((s, j) => jobs.push({ t: j ? mine[j - 1].T + HIT : H.from, i, s })); const l = mine[mine.length - 1]; jobs.push({ t: l.T + HIT, i, last: l }); } jobs.sort((a, b) => a.t - b.t || a.i - b.i);
  for (const { i, s, last } of jobs) { const t = T[i]; if (s) { const by = s.T - HIT - 1.0 - 0.5 * rs[i](); fill(i, by, s.st.at); t.go(s.st.at, s.T - HIT); t.be('stand', s.T - HIT, s.st.yaw); t.be('putt', s.T - HIT + 1.6, s.st.yaw, { from: s.T - HIT }); continue; }
    if (last.how === 1) { fill(i, last.t1 + (last.j ? 0.15 : 3.2), null); let best = null, bc = 1e9; for (let w = 0; w < 12 && bc > 40; w++) for (let a = 0; a < 12; a++) for (const d of [0.4, 0.55, 0.75, 0.95, 1.15]) { const p = [cup[0] + d * Math.sin(a * 0.5236), cup[1] + d * Math.cos(a * 0.5236)]; if (!P.free(...p)) continue; const at = t.t + w * 1.2, l = far(t.at, p) * 1.1 / V, x = wanted(i, p, at + l - 0.2, at + l + 1.8), c = l + d + w * 2 + (x === Infinity ? 0 : 60); if (c < bc) { bc = c; best = [p, at]; } }
      if (best) { if (best[1] > t.t) fill(i, best[1], null); t.go(best[0]); claim(i, best[0], t.t, t.t + 1.7); t.be('crouch', t.t + 1.3, face(best[0], cup)); if (last.j > 0 && last.j < 3 && rs[i]() < 0.3 && wanted(i, t.at, t.t, t.t + 1.3) === Infinity) t.be('yes', t.t + 1.2, face(t.at, h.cupSpots[i])); } }
    const end = H.end + i * 0.5; if (i === 0 && H.end - t.t > 4) { fill(i, H.end - 3, null); if (wanted(i, t.at, t.t, end) === Infinity) { claim(i, t.at, t.t, end); t.be('think', H.end, face(t.at, cup)); } } fill(i, end, null); }
  return T.map((t, i) => { if (k < 17) { const q = HOLES[k + 1].teeSpots[i], N = HOLES[k + 1]; t.go(q, H.next); t.be(['talk', 'stand', 'fold'][Math.floor(rs[i]() * 3)], R.holes[k + 1].from + 0.01, face(q, [N.o[0] + N.tee[0], N.o[1] + N.tee[1]])); }
    // somebody behind time hurries what they do after their last putt, so nobody ever starts the next part anywhere but where they ended this one
    const mine = H.strokes.filter(s => s.i === i), end = k < 17 ? R.holes[k + 1].from : R.over, z = t.S[t.S.length - 1], a = mine[mine.length - 1].T + HIT; if (z.b > end + 0.02) { const f = (end - a) / (z.b - a), m = u => u <= a ? u : a + (u - a) * f; for (const s of t.S) { if (s.b <= a) continue; const l = s.pts ? P.len(s.pts) : 0; s.a = m(s.a); s.b = m(s.b); if (l) s.v = l / (s.b - s.a); } } return t.S; });
}
// where person i is at t → false when not here
export function pose(R, i, t, o) { t = Math.min(t, R.frz); const v = R.v; if (t < v.from || t > v.to + 0.5) return false; const k = t < v.start ? -1 : t >= R.over ? 18 : R.at(t); return look(R.person(i, k), t, o); }
// the hole a party is on and what its balls do: fn(i, mode, stroke) with mode 'tee' | 'roll' | 'lie' | 'mark' | 'cup'
export function balls(R, t, fn) { t = Math.min(t, R.frz); const k = t < R.v.start || t >= R.over ? -1 : R.at(t); if (k < 0) return null; const H = R.holes[k]; let busy = null; for (const s of H.strokes) if (t >= s.T && t < s.t1) busy = s.i; else if (t >= s.T - 2.2 && t < s.T) busy ??= s.i;
  for (let i = 0; i < R.n; i++) { let last = null, next = null; for (const s of H.strokes) if (s.i === i) { if (s.T <= t) last = s; else if (!next) next = s; } if (last && t < last.t1) fn(i, 'roll', last); else if (last && last.how === 1) { if (t < last.t1 + 3) fn(i, 'cup', last); } else if (!last) { if (next && t > next.T - 2.4) fn(i, 'tee', next); } else if (next) fn(i, busy === null || busy === i || t > next.T - 2.2 ? 'lie' : 'mark', next); } return H; }
// the card at t: scores[hole][person] or undefined, and the hole they are on
export function card(R, t) { t = Math.min(t, R.frz); const S = R.holes.map(H => H.scores.map((s, i) => H.done[i] <= t ? s : undefined)); return { hole: t < R.v.start ? 0 : Math.min(18, R.at(t) + 1), S, tot: R.names.map((_, i) => S.reduce((a, q) => a + (q[i] || 0), 0)) }; }
