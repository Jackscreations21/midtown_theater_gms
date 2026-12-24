// WHERE SOMEBODY IS AT ANY SECOND: a list of walks and stands, looked up by the time alone. Pure.
//   const W = new Way(t0, [x, y, z]); W.walk(points, speed); W.be(until, pose, { x, y, z, yaw }); W.end(); at(W, t, out) → bool
export const SPEED = 1.15;
export class Way {
  constructor(t0, p, yaw = 0) { this.t = t0; this.p = p.slice(); this.yaw = yaw; this.S = []; this.d = 0; this.i = 0; }
  // points: [x, y, z] …; from where they are
  walk(pts, speed = SPEED, pose = 'walk') {
    const P = [this.p], cum = [0]; for (const q of pts) { const a = P[P.length - 1], L = Math.hypot(q[0] - a[0], q[1] - a[1], q[2] - a[2]); if (L < 0.02) continue; P.push(q.slice()); cum.push(cum[cum.length - 1] + L); }
    if (P.length < 2) return this; const len = cum[cum.length - 1], t1 = this.t + len / speed; this.S.push({ a: this.t, b: t1, P, cum, len, d0: this.d, pose }); this.t = t1; this.d += len; this.p = P[P.length - 1]; const a = P[P.length - 2]; this.yaw = Math.atan2(this.p[0] - a[0], this.p[2] - a[2]); return this;
  }
  be(until, pose, o = {}) { if (until <= this.t) return this; const at = o.at || this.p; this.S.push({ a: this.t, b: until, x: at[0], y: at[1], z: at[2], yaw: o.yaw ?? this.yaw, pose, d: this.d, o: o.more || null }); this.t = until; if (o.yaw !== undefined) this.yaw = o.yaw; return this; }
}
export function at(W, t, out) {
  const S = W.S; if (!S.length || t < S[0].a || t >= S[S.length - 1].b) return false; let i = W.i; if (i >= S.length || t < S[i].a) i = 0; while (t >= S[i].b) i++; W.i = i; const s = S[i]; out.more = null; out.since = t - s.a; out.left = s.b - t; out.seg = s;
  if (s.P) { const u = Math.min(s.len, (t - s.a) / (s.b - s.a) * s.len), c = s.cum; let k = 1; while (k < c.length - 1 && c[k] < u) k++; const a = s.P[k - 1], b = s.P[k], q = (u - c[k - 1]) / Math.max(1e-6, c[k] - c[k - 1]); out.x = a[0] + (b[0] - a[0]) * q; out.y = a[1] + (b[1] - a[1]) * q; out.z = a[2] + (b[2] - a[2]) * q; const flat = Math.hypot(b[0] - a[0], b[2] - a[2]);
    let yaw = Math.atan2(b[0] - a[0], b[2] - a[2]); if (k < c.length - 1) { const n = s.P[k + 1], left = c[k] - u, r = 0.35; if (left < r) { const y2 = Math.atan2(n[0] - b[0], n[2] - b[2]); let dy = y2 - yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); yaw += dy * 0.5 * (1 - left / r); } } if (k > 1) { const n = s.P[k - 2], gone = u - c[k - 1], r = 0.35; if (gone < r) { const y0 = Math.atan2(a[0] - n[0], a[2] - n[2]); let dy = y0 - yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); yaw += dy * 0.5 * (1 - gone / r); } }
    out.yaw = yaw; out.d = s.d0 + u; const rise = (b[1] - a[1]) / Math.max(0.01, flat); out.pose = s.pose === 'walk' && Math.abs(rise) > 0.25 ? rise > 0 ? 'stairs-up' : 'stairs-down' : s.pose; return true; }
  out.x = s.x; out.y = s.y; out.z = s.z; out.yaw = s.yaw; out.pose = s.pose; out.d = s.d; out.more = s.o; return true;
}
// is a point (at foot height y) inside one of the boxes [x0, x1, y0, y1, z0, z1]?
export const inside = (S, x, y, z, m = 0) => S.find(b => x > b[0] + m && x < b[1] - m && z > b[4] + m && z < b[5] - m && y + 0.5 > b[2] && y + 0.5 < b[3]) || null;
