// THE STAFF: where one of them is at any second, out of the day's plan (plan.js), and where the staff lift is. No three.js; nothing is played forward.
// A person's day is a list of S: 'w' a walk (p: [[x, z] …] on level l at v m/s), 'c' the staff stair or the back step (p: [[x, z, y] …]), 's' standing
// or sitting (x, z, yaw, pose, q: over the floor), 'r' riding (trip), 'f' somebody whose place is a function of the clock (a module's post.pose).
const SHUT = 1.3, LV = 1.7, LA = 1.1;
export const LIFT = { shut: SHUT, board: 5.5, alight: 5, pre: 15.5 };
export const travel = d => { d = Math.abs(d); const r = LV / LA; return d < LV * r ? 2 * Math.sqrt(d / LA) : d / LV + r; };
export const runAt = (d, t) => { const D = Math.abs(d), T = travel(d), r = LV / LA; if (t <= 0) return 0; if (t >= T) return d; let s; if (D < LV * r) { const h = T / 2; s = t < h ? LA * t * t / 2 : D - LA * (T - t) ** 2 / 2; } else s = t < r ? LA * t * t / 2 : t > T - r ? D - LA * (T - t) ** 2 / 2 : LV * (t - r / 2); return Math.sign(d) * s; };
export const groundAt = (walk, x, z) => { let y = 0; for (const w of walk) { const [a, b, c, d] = w.rect; if (x < a || x > b || z < c || z > d) continue; const h = w.y0 === w.y1 ? w.y0 : w.axis === 'x' ? w.y0 + (w.y1 - w.y0) * (x - a) / (b - a) : w.y0 + (w.y1 - w.y0) * (z - c) / (d - c); if (h > y && h < 0.6) y = h; } return y; };
// the staff stair from level i to j, keeping right: up on the outside, down on the inside → [[x, z, y] …]
export function climbY(Y, i, j, off = 0) { const w = [], up = j > i, zo = up ? 41.93 : 41.36, zi = up ? 39.87 : 40.44, xl = (up ? 42.68 : 42.2) + off * 0.6, xh = (up ? 35.75 : 36.2) + off * 0.6; w.push([42.4, 38.55, Y[i]], [42.4 + off, 39.75, Y[i]]); const f = lo => { const y0 = Y[lo], y1 = Y[lo + 1], m = (y0 + y1) / 2; return [[xl, zo, y0], [41.8, zo, y0], [36.6, zo, m], [xh, zo, m], [xh, zi, m], [36.6, zi, m], [41.8, zi, y1], [xl, zi, y1]]; }; for (let k = i; k !== j; k += up ? 1 : -1) { const q = f(Math.min(k, k + (up ? 1 : -1))); w.push(...(up ? q : q.reverse())); } w.push([42.4 - off, 39.75, Y[j]], [42.4, 38.55, Y[j]]); return w; }
const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
// D: { people, trips: [{ a, i, j }] sorted, Y: each level's height, walks: each level's raised floors, own: { postId: (t, out) => bool } }
export class Day {
  constructor(D) { Object.assign(this, D); this.by = Object.fromEntries(this.people.map(p => [p.id, p])); this.own ??= {}; for (const p of this.people) { p.a = p.S[0].a; p.b = p.S[p.S.length - 1].b; } }
  seg(p, t) { const S = p.S; let lo = 0, hi = S.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (S[m].a <= t) lo = m; else hi = m - 1; } return S[lo]; }
  // fills o { x, y, z, yaw, pose, d, since, prop, task, lv (level number; null between levels) } → false when not at work
  at(p, t, o) {
    if (t < p.a || t > p.b) return false; const s = this.seg(p, t); o.since = t - s.a; o.d = 0; o.prop = s.prop || null; o.task = s.task || ''; o.lv = s.l; o.sit = false; o.q = 0; o.way = !!s.way; o.fn = s.k === 'f';
    if (s.k === 'w' || s.k === 'c') { const P = s.p, C = s.c ??= P.reduce((L, q, i) => { L.push(i ? L[i - 1] + Math.hypot(q[0] - P[i - 1][0], q[1] - P[i - 1][1]) : 0); return L; }, []), n = P.length - 1, d = Math.min(C[n], Math.max(0, t - s.a) * s.v); let i = 1; while (i < n && C[i] < d) i++; const a = P[i - 1], b = P[i], L = C[i] - C[i - 1], k = L > 1e-6 ? (d - C[i - 1]) / L : 1; o.x = a[0] + (b[0] - a[0]) * k; o.z = a[1] + (b[1] - a[1]) * k; const y = Math.atan2(b[0] - a[0], b[1] - a[1]), e = Math.min(0.5, L / 2); o.yaw = y;
      if (i < n && C[i] - d < e) { const c = P[i + 1]; o.yaw = turn(y, Math.atan2(c[0] - b[0], c[1] - b[1]), 0.5 * (1 - (C[i] - d) / e)); } else if (i > 1 && d - C[i - 1] < e) { const c = P[i - 2]; o.yaw = turn(y, Math.atan2(a[0] - c[0], a[1] - c[1]), 0.5 * (1 - (d - C[i - 1]) / e)); }
      o.d = (s.d || 0) + d; o.pose = s.pose || 'walk'; if (s.k === 'c') { o.y = a[2] + (b[2] - a[2]) * k; const u = b[2] - a[2]; if (Math.abs(u) > 0.02 && L > 2) o.pose = u > 0 ? 'stairs-up' : 'stairs-down'; } else o.y = this.Y[s.l] + groundAt(this.walks[s.l], o.x, o.z); return true; }
    if (s.k === 'f') { o.y = 0; o.pose = 'stand'; const F = this.own[s.post]; if (F && F(t, o)) { o.y += this.Y[s.l]; o.task = o.task || s.task; o.lv = s.l; o.sit = o.pose === 'drive'; return true; } o.x = s.x; o.z = s.z; o.yaw = s.yaw; o.pose = 'reach'; o.y = this.Y[s.l]; return true; }
    o.x = s.x; o.z = s.z; o.yaw = s.yaw; o.pose = s.pose || 'stand';
    if (s.alt) { const n = 40 + (s.a * 7 + s.x * 13) % 34, u = (t - s.a) / n, i = Math.floor(u), k = (u - i) * n; if (k > n * 0.76) { const h = Math.sin(s.a * 1.7 + i * 12.9) * 4375.5; o.pose = s.alt[Math.floor((h - Math.floor(h)) * s.alt.length)]; o.since = k - n * 0.76; } else o.since = i ? k + 1 : t - s.a; }
    if (s.k === 'r') { const T = this.trips[s.trip]; o.y = this.lift(t, this._l ??= {}, T).y; o.lv = null; return true; }
    if (o.pose === 'mop') { const w = Math.sin((t - s.a) * 1.7); o.pose = 'push'; o.d = 0.05 * w; o.x += Math.sin(s.yaw) * 0.09 * w; o.z += Math.cos(s.yaw) * 0.09 * w; } if (s.from !== undefined && t - s.a < 0.6) o.yaw = turn(s.from, s.yaw, (t - s.a) / 0.6); o.y = this.Y[s.l] + groundAt(this.walks[s.l], s.x, s.z) + (s.q || 0); o.sit = !!s.q; o.q = s.q || 0; return true;
  }
  // the staff lift at second t, when a trip of theirs has it: { y, u: how far open, at: level number or null, to, from, run: seconds under way } → null when it stands free
  lift(t, o = {}, T = null) {
    if (!T) { const L = this.trips; let lo = 0, hi = L.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (L[m].a - LIFT.pre <= t) lo = m; else hi = m - 1; } T = L[lo]; if (!T || t < T.a - LIFT.pre) return null; o.prev = lo ? L[lo - 1].j : 1; }
    const Y = this.Y, y0 = Y[T.i], y1 = Y[T.j], go = T.a + LIFT.board + SHUT, there = go + travel(y1 - y0), end = there + SHUT + LIFT.alight + SHUT; o.trip = T; o.at = null; o.to = null; o.u = 0;
    if (t < T.a) { const s = T.a - SHUT, f = Y[o.prev ?? T.i], q = s - travel(y0 - f); if (t >= s) { o.y = y0; o.at = T.i; o.u = (t - s) / SHUT; } else if (t >= q && o.prev !== undefined && o.prev !== T.i) { o.y = f + runAt(y0 - f, t - q); o.to = T.i; o.from = o.prev; o.run = t - q; } else { o.y = t >= q ? y0 : f; o.at = t >= q ? T.i : o.prev ?? T.i; } return o; }
    if (t < go) { o.y = y0; o.at = T.i; o.u = t < T.a + LIFT.board ? 1 : 1 - (t - T.a - LIFT.board) / SHUT; } else if (t < there) { o.y = y0 + runAt(y1 - y0, t - go); o.to = T.j; o.from = T.i; o.run = t - go; } else if (t < end) { const q = t - there; o.y = y1; o.at = T.j; o.u = q < SHUT ? q / SHUT : q < SHUT + LIFT.alight ? 1 : 1 - (q - SHUT - LIFT.alight) / SHUT; } else return t < end + 0.01 ? Object.assign(o, { y: y1, at: T.j }) : null; return o;
  }
}
