// WHO IS WHERE: everybody of a day, worked out whole from the day's tickets (times.js), so any second can be asked for. In off Broadway, some to a ticket machine or the
// box office, one of a party to the popcorn stand while the rest go on, past the ticket desk, along the corridor, down the aisle, along the row, sitting, a few out to the
// toilets and back, and home by the hall's way out. Pure: no three.js, no clock. Seconds after midnight of the day's own date (past 24 h: after midnight).
import { rng, lerp, clamp, upper } from './util.js'; import { AUDS, STAND, KIOSK, CHECK, TOILET, CORR, ax, seat, rowWalk, toSeat, doorB, floorAt, onFront } from './plan.js';
export const IN = [-1.9, 0], OUT = 1.9;                                                  // the doors in and out, along the front
const len = P => { let n = 0; for (let i = 1; i < P.length; i++) n += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return n; };
// a single line at a counter: whoever comes is served after everybody before them; where they stand is how many are still ahead
export class Line { constructor(at, dir, step) { this.at = at; this.dir = dir; this.step = step; this.L = []; this.longest = 0; } ahead(t) { let n = 0; for (let i = this.L.length - 1; i >= 0 && this.L[i].end > t; i--) n++; return n; } slot(k) { return [this.at[0] + this.dir[0] * this.step * k, this.at[1] + this.dir[1] * this.step * k]; } join(t, dur) { const L = this.L, last = L.length ? L[L.length - 1].end : -1e9, start = Math.max(t + 0.1, last + 0.9), k = this.ahead(t), e = { t, start, end: start + dur, k, ends: k ? L.slice(-k).map(q => q.end) : [] }; L.push(e); this.longest = Math.max(this.longest, k); return e; } }
export class Walker {
  constructor(id, u) { this.id = id; this.S = []; this.t = 0; this.at = null; this.v = u; this.d = 0; }
  begin(t, p) { this.t = t; this.at = p; return this; }
  walk(P, v = this.v, till = null, tag = 0) { const Q = [this.at, ...P].filter((p, i, L) => !i || Math.hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]) > 1e-4), n = len(Q); this.at = Q[Q.length - 1]; if (n < 1e-3) { if (till !== null && till > this.t) this.stand(till, null, 'stand'); return this; } const b = till !== null ? Math.max(this.t + n / 2.4, till) : this.t + n / v, c = [0]; for (let i = 1; i < Q.length; i++) c.push(c[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1])); this.S.push({ k: 'w', a: this.t, b, P: Q, c, L: n, d0: this.d, tag }); this.d += n; this.t = b; return this; }
  stand(till, face, pose = 'stand', o = null) { if (till <= this.t) return this; const p = this.at, yaw = face === null || face === undefined ? null : typeof face === 'number' ? face : Math.atan2(face[0] - p[0], face[1] - p[1]); this.S.push({ k: 's', a: this.t, b: till, x: p[0], z: p[1], yaw, pose, ...(o || {}) }); this.t = till; return this; }
  queue(line, e, face, pose, o) { for (let i = 0; i < e.k; i++) { this.stand(Math.max(this.t, e.ends[i] + 0.25), face, 'stand', o && o.wait); this.walk([line.slot(e.k - 1 - i)], 0.95); } this.stand(e.start, face, 'stand'); return this.stand(e.end, face, pose, o && o.serve); }
  get from() { return this.S[0].a; } get to() { return this.t; }
  // where at second t → fills o { x, y, z, yaw, pose, d, since, prop }; false: not here
  pose(t, o) {
    const S = this.S; if (!S.length || t < S[0].a || t >= this.t) return false; const s = S[Math.max(0, upper(S, t, q => q.a) - 1)]; o.prop = s.prop || null; o.since = t - s.a; o.tag = s.tag || 0; if (s.pose === 'gone') return false;
    if (s.k === 'w') { const x = clamp((t - s.a) / (s.b - s.a), 0, 1) * s.L, c = s.c; let i = 1; while (i < c.length - 1 && c[i] < x) i++; const u = (x - c[i - 1]) / Math.max(1e-6, c[i] - c[i - 1]), p = s.P[i - 1], q = s.P[i]; o.x = lerp(p[0], q[0], u); o.z = lerp(p[1], q[1], u); o.yaw = Math.atan2(q[0] - p[0], q[1] - p[1]);
      const w = c[i] - x, n = s.P[i + 1]; if (n && w < 0.4) o.yaw = turn(o.yaw, Math.atan2(n[0] - q[0], n[1] - q[1]), 0.5 * (1 - w / 0.4)); const w2 = x - c[i - 1], m = s.P[i - 2]; if (m && w2 < 0.4) o.yaw = turn(o.yaw, Math.atan2(p[0] - m[0], p[1] - m[1]), 0.5 * (1 - w2 / 0.4)); o.pose = 'walk'; o.d = s.d0 + x; o.y = floorAt(o.x, s.up ? 4 : 0.2, o.z) ?? 0; o.seat = null; return true; }
    o.x = s.x; o.z = s.z; o.yaw = s.yaw ?? this.lastYaw(s); o.pose = s.pose; o.d = 0; o.seat = s.seat || null; o.y = s.y ?? floorAt(s.x, s.up ? 4 : 0.2, s.z) ?? 0; return true;
  }
  lastYaw(s) { const i = this.S.indexOf(s), w = this.S[i - 1]; if (!w || !w.P) return 0; const P = w.P, n = P.length; return s.yaw = Math.atan2(P[n - 1][0] - P[n - 2][0], P[n - 1][1] - P[n - 2][1]); }
}
const turn = (a, b, k) => { let d = b - a; d = Math.atan2(Math.sin(d), Math.cos(d)); return a + d * k; };
export const SEATTOP = 0.46;
export function makeVisitors(D, tillsAt) {
  const X = STAND.x0 - STAND.reach, tills = STAND.tills.map(z => new Line([X, z], [-1, 0], STAND.step)), lanes = CHECK.lanes.map(x => new Line([x, 23.05], [0, -1], 0.7)), kiosks = KIOSK.z.map(z => new Line([1.42, z], [1, 0], 0.7)), box = new Line(onFront(4.75, 0.62), [-0.957, 0.279], 0.75), people = [], jobs = [];
  for (const S of D.shows) for (const p of S.parties) jobs.push([p, S]); jobs.sort((a, b) => a[0].at - b[0].at || (a[0].id < b[0].id ? -1 : 1));
  const stage2 = [], stage3 = [];
  for (const [p, S] of jobs) {
    const r = rng(p.seed + 5), dir = r() < 0.5 ? -1 : 1, door = IN[r() < 0.5 ? 0 : 1], v = 1.16 + 0.22 * r();
    for (let i = 0; i < p.n; i++) {
      const q = rng(p.seed + 101 * (i + 1)), w = new Walker(`${p.id}|${i}`, v), side = (i % 2 ? 1 : -1) * 0.2, jx = side + 0.16 * (q() - 0.5); w.who = p.who[i]; w.p = p; w.show = S; w.i = i; w.q = q; w.dir = dir; w.tall = p.who[i] === 'child' ? 1.05 + 0.4 * q() : 1.58 + 0.26 * q();
      const A0 = onFront(dir * 30, 2.0 + dir * 0.75 + jx), A1 = onFront(door + dir * 2.2, 2.0 + dir * 0.75 + jx), D0 = onFront(door + jx, 0.75), D1 = onFront(door + jx, -0.95), lag = i * 0.62; w.begin(p.at - len([A0, A1, D0, D1]) / v + lag, A0);
      if (p.buys === 'box' && i === 0) { const P = [A1, onFront(4.75 - 1.6, 1.2), box.at], e = box.join(w.t + len([A0, ...P]) / v, 24 + 16 * q()); w.walk([A1, onFront(4.75 - 1.6, 1.5), box.slot(e.k)], v, e.t).queue(box, e, onFront(4.75, -1), 'reach').walk([onFront(4.3, 1.45), D0, D1]); }
      else w.walk([A1, D0, D1]);
      if (p.buys === 'kiosk' && i === 0) { const kk = kiosks.map((k, j) => [k.ahead(w.t + 5), j]).sort((a, b) => a[0] - b[0])[0][1], K = kiosks[kk], P = [[5.0, 5.6], [2.9, KIOSK.z[kk] - 0.75], K.at], e = K.join(w.t + len([w.at, ...P]) / v, 26 + 22 * q()); w.walk([P[0], P[1], K.slot(e.k)], v, e.t).queue(K, e, [0, KIOSK.z[kk]], 'reach').walk([[1.8, KIOSK.z[kk] + 0.62], [3.3, KIOSK.z[kk] + 0.75]]); }
      else w.walk([[5.2 + jx, 5.4], [3.75 + jx, 8.2 + 0.2 * jx]]);
      people.push(w); (p.order.length && i === 0 ? stage2 : stage3).push(w);
    }
  }
  // the stand: the shortest of the lines that are open; the popcorn is in their hands from here on
  stage2.sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : 1)); for (const w of stage2) { const open = tillsAt(w.t), k = open.map(j => [tills[j].ahead(w.t + 4) + w.q() * 0.5, j]).sort((a, b) => a[0] - b[0])[0][1], T = tills[k], z = STAND.tills[k], P = [[3.8, Math.max(w.at[1] + 0.1, z - 1.2)], [4.6, z - 0.35], T.at], e = T.join(w.t + len([w.at, ...P]) / w.v, 36 + 9 * w.p.order.length + 22 * w.q()); w.till = k; w.served = e; w.walk([P[0], P[1], T.slot(e.k)], w.v, e.t).queue(T, e, [STAND.x1, z], 'reach'); w.bag = w.t; w.walk([[8.35, z + 0.85], [7.6, z + 1.22], [4.5, z + 1.25], [4.05, Math.min(19.6, z + 2.4)]]); stage3.push(w); }
  stage3.sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : 1)); for (const w of stage3) {
    const k = lanes[0].ahead(w.t + 8) <= lanes[1].ahead(w.t + 8) ? 0 : 1, L = lanes[k], P = [[4.0, Math.max(w.at[1], 19.4)], [L.at[0], 20.6], L.at], e = L.join(w.t + len([w.at, ...P]) / w.v, 1.6 + 0.9 * w.q()), at = L.slot(e.k); w.walk(at[1] < 20.3 ? [[4.2, at[1] - 0.6], at] : [P[0], P[1], at], w.v, e.t).queue(L, e, [CHECK.podium[0], CHECK.podium[1]], 'stand');
    // past the desk, along the corridor on the right, in by the door, down the aisle and along the row
    const p = w.p, S = w.show, A = AUDS[S.screen - 1], c = p.c + w.i, Q = seat(A, p.r, c), jx = 0.3 * (w.q() - 0.5), dz = A.z0 + doorB(A); w.seat = { A, r: p.r, c, ...Q };
    w.walk([[L.at[0], 25.0], [7.25 + jx, 26.9], [7.25 + jx, Math.max(27.0, dz - 0.9)], ...toSeat(A, p.r, c)], w.v * 0.96); w.walk([[ax(A, Q.a + 0.26), Q.z]], 0.55, null, 1); w.at = [Q.x, Q.z]; w.sat = w.t;
  }
  // home: some as the credits run, most when the lights come up; one at a time through each door
  for (const S of D.shows) { const L = people.filter(w => w.show === S), A = AUDS[S.screen - 1]; for (const w of L) { const f = rng(w.p.seed + 7); w.go = (f() < 0.34 ? lerp(S.credits + 40, S.end, f()) : S.end + 6 + 70 * f() * f()) + w.i * 0.9; w.lane = w.seat.c < A.cols / 2 ? 0 : 1; w.aisle = w.lane ? A.cols - 1 - w.seat.c : w.seat.c; w.home = len(way(w)) / 1.12; }
    let door = 0; L.sort((a, b) => a.go + a.home * 0.5 - b.go - b.home * 0.5 || (a.id < b.id ? -1 : 1)); for (const w of L) { const at = Math.max(w.go + w.home, door + 0.85); w.go = at - w.home; door = at; }
    for (const w of L) { const Q = w.seat, f = rng(w.p.seed + 31 * w.i + 9), y = Q.y + SEATTOP, sit = (till, pose) => { w.S.push({ k: 's', a: w.t, b: till, x: Q.x, z: Q.z, y, yaw: Q.yaw, pose, seat: Q, prop: null }); w.t = till; }, poses = ['sit', 'sit', 'sit-lean', 'sit-cross', 'sit'], own = poses[Math.floor(f() * 5)];
      const trip = f() < 0.05 && w.p.who[w.i] !== 'child' ? lerp(S.feature + 1500, S.credits - 1300, f()) : 0; if (w.t < S.start - 30) sit(S.start - 30, w.p.n > 1 && f() < 0.6 ? 'sit-talk' : own);
      if (trip) { sit(trip, own); const z = TOILET.z[f() < 0.5 ? 0 : 1], o = way(w); w.at = [ax(A, Q.a + 0.26), Q.z]; w.walk([...o, [5.35, 26.9], [4.95, 25.5], [3.75, 24.7], [3.55, 21.6], [2.0, z], [TOILET.x + 0.42, z]]); w.stand(w.t + 110 + 110 * f(), null, 'gone'); w.walk([[2.1, z], [3.95, 21.8], [3.95, 24.7], [5.0, 25.4], [7.2, 27], [7.2, Math.max(27.05, A.z0 + doorB(A) - 0.9)], ...toSeat(A, Q.r, Q.c), [ax(A, Q.a + 0.26), Q.z]]); w.trip = trip; }
      const go = Math.max(w.go, w.t + 5); sit(go, own); w.at = [ax(A, Q.a + 0.26), Q.z]; const jx = 0.3 * (f() - 0.5), h = f() < 0.5 ? -1 : 1; w.walk(way(w), 1.12); w.walk([[5.35 + jx, Math.max(27.1, w.at[1] - 0.8)], [5.35 + jx, 26.9], [4.95 + jx, 25.4], [3.75 + jx * 0.6, 24.7], [3.55 + jx * 0.6, 21.7], [2.4 + jx, 19.6], [2.45 + jx, 8.4], [3.95 + jx, 5.9], onFront(OUT + jx, -0.95), onFront(OUT + jx, 0.8), onFront(OUT + h * 2.4, 2.0 - h * 0.75 + jx), onFront(h * 30, 2.0 - h * 0.75 + jx)], 1.12 + 0.2 * f()); } }
  function way(w) { const A = w.seat.A, P = toSeat(A, w.seat.r, w.seat.c).reverse(); P[P.length - 1] = [CORR.x + A.side * 0.9, P[P.length - 1][1]]; return P; }
  people.sort((a, b) => a.from - b.from); let run = 0; const last = people.map(w => run = Math.max(run, w.to));
  return { people, tills, lanes, kiosks, box, longest: { tills: Math.max(...tills.map(l => l.longest)), lanes: Math.max(...lanes.map(l => l.longest)), kiosks: Math.max(...kiosks.map(l => l.longest)), box: box.longest },
    // everybody who is about at second t (their walk in or home included)
    about(t, out = []) { out.length = 0; const n = upper(people, t, w => w.from); for (let i = n - 1; i >= 0 && last[i] > t; i--) if (people[i].to > t) out.push(people[i]); return out; },
    serving: (k, t) => { const L = tills[k].L, i = upper(L, t, e => e.start) - 1; return i >= 0 && L[i].end > t ? L[i] : null; } };
}
