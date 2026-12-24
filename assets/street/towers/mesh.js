// THE TOWERS: their geometry, as plain arrays (no three.js: node counts and checks it too).
//   new Buf(); body(t, buf, sign) — walls, roofs, crowns (always drawn); detail(t, buf) — piers, courses, cornices, balconies, fire escapes (drawn when near)
// A vertex: where; aFac (a wall with windows: bays along it, floors up it; anything else: metres); aBay (a bay's and a floor's size, m); aN (normal, and how open to the sky it
// is); aId (which tower, what it is made of, the share of its columns that have windows, how much of the crown's light it takes).
import { LOOKS, pts, inset, centre, rnd } from './plan.js';
export const PART = { face: 0, wall: 1, trim: 2, roof: 3, dark: 4, wood: 5, rail: 6, beacon: 7, sign: 8, lamp: 9, louvre: 10, copper: 11, screen: 12, brass: 13 };
export class Buf {
  constructor(n = 4096) { this.n = 0; this.i = 0; this.cap = n; this.p = new Float32Array(n * 3); this.f = new Float32Array(n * 4); this.a = new Int8Array(n * 4); this.d = new Uint8Array(n * 4); this.x = new Uint32Array(n * 2); }
  grow() { const g = (A, k) => { const B = new A.constructor(A.length * k); B.set(A); return B; }; this.cap *= 2; for (const k of ['p', 'f', 'a', 'd']) this[k] = g(this[k], 2); }
  v(x, y, z, s, h, bw, fh, nx, ny, nz, o, id, part, den, wash) {
    if (this.n >= this.cap) this.grow(); const i = this.n++, a = i * 3, b = i * 4;
    this.p[a] = x; this.p[a + 1] = y; this.p[a + 2] = z; this.f[b] = s; this.f[b + 1] = h; this.f[b + 2] = bw; this.f[b + 3] = fh;
    this.a[b] = nx * 127; this.a[b + 1] = ny * 127; this.a[b + 2] = nz * 127; this.a[b + 3] = o * 127; this.d[b] = id; this.d[b + 1] = part; this.d[b + 2] = den * 255; this.d[b + 3] = wash * 255; return i;
  }
  tri(a, b, c) { if (this.i + 3 > this.x.length) { const X = new Uint32Array(this.x.length * 2); X.set(this.x); this.x = X; } this.x[this.i++] = a; this.x[this.i++] = b; this.x[this.i++] = c; }
  // a b c d anticlockwise seen from its front; each [x, y, z]; uv: [s0, h0, s1, h1]
  quad(id, part, a, b, c, d, uv, o = {}) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const L = Math.hypot(nx, ny, nz) || 1; nx /= L; ny /= L; nz /= L;
    const lu = Math.hypot(ux, uy, uz), lv = Math.hypot(vx, vy, vz), [s0, h0, s1, h1] = uv || [0, 0, lu, lv], bw = o.bw || 1, fh = o.fh || 1, den = o.den ?? 1, w0 = o.w0 ?? o.wash ?? 0, w1 = o.w1 ?? o.wash ?? 0, k0 = o.k0 ?? o.k ?? 1, k1 = o.k1 ?? o.k ?? 1;
    const i = this.v(...a, s0, h0, bw, fh, nx, ny, nz, k0, id, part, den, w0); this.v(...b, s1, h0, bw, fh, nx, ny, nz, k0, id, part, den, w0); this.v(...c, s1, h1, bw, fh, nx, ny, nz, k1, id, part, den, w1); this.v(...d, s0, h1, bw, fh, nx, ny, nz, k1, id, part, den, w1);
    this.tri(i, i + 1, i + 2); this.tri(i, i + 2, i + 3);
  }
  get tris() { return this.i / 3; }
  done() { return { position: this.p.slice(0, this.n * 3), aFac: this.f.slice(0, this.n * 4), aN: this.a.slice(0, this.n * 4), aId: this.d.slice(0, this.n * 4), index: this.n < 65536 ? new Uint16Array(this.x.subarray(0, this.i)) : this.x.slice(0, this.i) }; }
}
// the edges of a plan: from p to q, length, along (T), out (N), tag
const edges = P => P.map((e, i) => { const q = P[(i + 1) % P.length].p, dx = q[0] - e.p[0], dz = q[1] - e.p[1], L = Math.hypot(dx, dz) || 1e-6; return { p: e.p, q, L, T: [dx / L, dz / L], N: [-dz / L, dx / L], t: e.t }; });
const at = (e, s, out) => [e.p[0] + e.T[0] * s + e.N[0] * out, e.p[1] + e.T[1] * s + e.N[1] * out];
function lid(b, id, part, P, y, up = true, o = {}) { const q = pts(P); for (let i = 1; i + 1 < q.length; i++) { const A = up ? [q[0], q[i], q[i + 1]] : [q[0], q[i + 1], q[i]], k = b.n; for (const p of A) b.v(p[0], y, p[1], p[0], p[1], 1, 1, 0, up ? 1 : -1, 0, o.k ?? 1, id, part, 1, o.wash || 0); b.tri(k, k + 1, k + 2); } }
// a moulding round a plan: prof [[out, y] …] from the bottom up
function sweep(b, id, part, P, prof, o = {}) {
  const loops = prof.map(([out]) => pts(inset(P, () => -out))), n = P.length;
  for (let k = 0; k + 1 < prof.length; k++) for (let i = 0; i < n; i++) { if (o.only && !o.only.includes(P[i].t)) continue; const j = (i + 1) % n, A = loops[k], C = loops[k + 1], y0 = prof[k][1], y1 = prof[k + 1][1]; b.quad(id, part, [A[i][0], y0, A[i][1]], [A[j][0], y0, A[j][1]], [C[j][0], y1, C[j][1]], [C[i][0], y1, C[i][1]], null, o); }
}
// an upright box on a wall: from s0 to s1 along edge e, standing `out` off it, its corners taken off by c
function rib(b, id, part, e, s0, s1, y0, y1, out, c = 0, o = {}) {
  const prof = c ? [[s0, 0], [s0, out - c], [s0 + c, out], [s1 - c, out], [s1, out - c], [s1, 0]] : [[s0, 0], [s0, out], [s1, out], [s1, 0]];
  for (let i = 0; i + 1 < prof.length; i++) { const A = at(e, ...prof[i]), C = at(e, ...prof[i + 1]); b.quad(id, part, [A[0], y0, A[1]], [C[0], y0, C[1]], [C[0], y1, C[1]], [A[0], y1, A[1]], null, o); }
  if (o.cap) { const q = prof.map(p => at(e, ...p)); for (let i = 1; i + 1 < q.length; i++) { const k = b.n; for (const p of [q[0], q[i], q[i + 1]]) b.v(p[0], y1, p[1], p[0], p[1], 1, 1, 0, 1, 0, 1, id, part, 1, o.wash || 0); b.tri(k, k + 1, k + 2); } }
}
// a box: centre, its x axis u, half sizes, heights
function box(b, id, part, cx, cz, u, hx, hz, y0, y1, o = {}) {
  const w = [-u[1], u[0]], c = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, d]) => [cx + u[0] * hx * a + w[0] * hz * d, cz + u[1] * hx * a + w[1] * hz * d]);
  for (let i = 0; i < 4; i++) { const p = c[i], q = c[(i + 1) % 4]; b.quad(id, part, [p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], null, o); }
  b.quad(id, o.top ?? part, [c[0][0], y1, c[0][1]], [c[1][0], y1, c[1][1]], [c[2][0], y1, c[2][1]], [c[3][0], y1, c[3][1]], null, o);
  if (o.under) b.quad(id, part, [c[3][0], y0, c[3][1]], [c[2][0], y0, c[2][1]], [c[1][0], y0, c[1][1]], [c[0][0], y0, c[0][1]], null, { ...o, k: 0.5 });
}
// a turned thing: prof [[r, y] …] bottom to top, n sides
function lathe(b, id, part, cx, cz, prof, n = 12, o = {}) {
  for (let k = 0; k + 1 < prof.length; k++) { const [r0, y0] = prof[k], [r1, y1] = prof[k + 1], L = Math.hypot(y1 - y0, r0 - r1) || 1, ny = (r0 - r1) / L, nr = (y1 - y0) / L, i0 = b.n;
    for (let i = 0; i <= n; i++) { const a = -i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), m = (r0 + r1) / 2 * 6.283 * i / n; b.v(cx + c * r0, y0, cz + s * r0, m, y0, 1, 1, c * nr, ny, s * nr, 1, id, part, 1, o.wash || 0); b.v(cx + c * r1, y1, cz + s * r1, m, y1, 1, 1, c * nr, ny, s * nr, 1, id, part, 1, o.wash || 0); }
    for (let i = 0; i < n; i++) { const j = i0 + i * 2; if (r0 > 1e-3) b.tri(j, j + 2, j + 3); if (r1 > 1e-3) b.tri(j, j + 3, j + 1); } }
}
const beacon = (b, id, x, y, z) => { lathe(b, id, PART.dark, x, z, [[0.12, y - 0.5], [0.12, y]], 6); lathe(b, id, PART.beacon, x, z, [[0.0, y], [0.3, y + 0.05], [0.3, y + 0.5], [0, y + 0.72]], 8); };
// the open middle of a plan: centre, its long way, half the room along and across
function room(P) { const E = edges(P), f = E.reduce((a, e) => e.L > a.L ? e : a, E[0]), c = centre(pts(P)), u = f.T, w = f.N; let a = 1e9, d = 1e9; for (const e of E) { const k = (e.p[0] - c[0]) * e.N[0] + (e.p[1] - c[1]) * e.N[1], al = Math.abs(e.N[0] * u[0] + e.N[1] * u[1]); if (al > 0.5) a = Math.min(a, k); else d = Math.min(d, k); } return { c, u, w, a: Math.max(1.2, a), d: Math.max(1.2, d) }; }

const denOf = (t, T, e, K) => K.tex === 4 || K.geo.balcony || t.side === 'yard' ? 1 : T.y0 < t.yA + 0.01 && (e.t === 'l' || e.t === 'r') && t.shop ? 0.34 : (e.t === 'l' || e.t === 'r') && K.tex === 0 ? 0.8 : 1;
const bays = (e, K) => Math.max(1, Math.round(e.L / K.bay));

export function body(t, b, sign) {
  const K = LOOKS[t.look], id = t.index, G = K.geo, last = t.tiers.length - 1, fy = y => 2 + (y - t.yA) / t.fh;
  t.tiers.forEach((T, i) => {
    const wash = i === last ? 1 : 0, ex = i === last && G.cornice === 'glass' ? 2.6 : 0, pr = G.cornice === 'glass' ? 0.25 : G.cornice === 'deco' ? 1.35 : 1.05, yF = T.y0 + Math.max(0, (T.f0 - fy(T.y0)) * t.fh);
    for (const e of edges(T.P)) {
      const n = bays(e, K), den = denOf(t, T, e, K), A = [e.p[0], e.p[1]], C = [e.q[0], e.q[1]], H = T.y1 - T.y0;
      if (yF - T.y0 > 0.05) b.quad(id, PART.wall, [A[0], T.y0, A[1]], [C[0], T.y0, C[1]], [C[0], yF, C[1]], [A[0], yF, A[1]], [0, T.y0, e.L, yF], { k0: 0.8 });
      if (e.t === 'c' && e.L < K.bay * 0.8) b.quad(id, PART.wall, [A[0], yF, A[1]], [C[0], yF, C[1]], [C[0], T.y1, C[1]], [A[0], T.y1, A[1]], [0, yF, e.L, T.y1], { w0: wash * 0.15, w1: wash });
      else b.quad(id, PART.face, [A[0], yF, A[1]], [C[0], yF, C[1]], [C[0], T.y1 + ex, C[1]], [A[0], T.y1 + ex, A[1]], [0, T.f0, n, T.f1 + 1 + ex / t.fh], { bw: e.L / n, fh: t.fh, den, w0: wash * 0.15, w1: wash, k0: T.y0 < 40 ? 0.86 : 1 }); void H;
    }
    const y = T.y1 + ex; lid(b, id, PART.roof, T.P, T.y1);
    // the parapet and its coping
    sweep(b, id, PART.wall, T.P, [[0, y], [0, y + pr]], { wash }); sweep(b, id, PART.trim, T.P, [[0, y + pr], [0.1, y + pr], [0.1, y + pr + 0.18], [-0.35, y + pr + 0.18]], { wash }); sweep(b, id, PART.wall, T.P, [[-0.35, y + pr + 0.18], [-0.35, T.y1]], { k: 0.7 });
    if (i === 0 && t.shop) { lid(b, id, PART.trim, T.P, T.y0, false, { k: 0.55 }); }
    else if (i === 0 && T.y0 > 5 && t.side !== 'yard') lid(b, id, PART.trim, T.P, T.y0, false, { k: 0.5 });
  });
  for (const f of t.feet) for (const e of edges(f.P)) {   // down to a lower roof beside: windows from the first whole floor
    const n = bays(e, K), f0 = Math.ceil(fy(f.y0) - 0.02), yF = Math.min(f.y1, t.yA + (f0 - 2) * t.fh), A = e.p, C = e.q;
    b.quad(id, PART.wall, [A[0], f.y0, A[1]], [C[0], f.y0, C[1]], [C[0], yF, C[1]], [A[0], yF, A[1]], [0, f.y0, e.L, yF], { k0: 0.7, k1: 0.85 });
    if (f.y1 - yF > 0.5) b.quad(id, PART.face, [A[0], yF, A[1]], [C[0], yF, C[1]], [C[0], f.y1, C[1]], [A[0], f.y1, A[1]], [0, f0, n, fy(f.y1)], { bw: e.L / n, fh: t.fh, k0: 0.86 });
  }
  crown(t, b, K);
  if (t.buy && sign) { const T = t.tiers[0], e = edges(T.P).find(x => x.t === 'f'), w = Math.min(e.L - 2.2, 8.4), s0 = (e.L - w) / 2, y0 = t.yA + 0.1, y1 = y0 + w / 14, r = sign.name, o = 0.12 + (G.pier ? G.pier[2] : G.fin ? G.fin[2] : G.ledge || 0) + (G.course ? 0.2 : 0);
    rib(b, id, PART.brass, e, s0 - 0.08, s0 + w + 0.08, y0 - 0.06, y1 + 0.06, o, 0.02, { cap: true }); const A = at(e, s0, o + 0.008), C = at(e, s0 + w, o + 0.008); b.quad(id, PART.sign, [A[0], y0, A[1]], [C[0], y0, C[1]], [C[0], y1, C[1]], [A[0], y1, A[1]], r);
    const B = t.board; if (B) { const f = { p: B.wall, T: B.T, N: B.N }; rib(b, id, PART.brass, f, -B.w / 2 - 0.03, B.w / 2 + 0.03, B.y - B.h / 2 - 0.03, B.y + B.h / 2 + 0.03, B.out, 0.012, { cap: true }); const p = at(f, -B.w / 2, B.out + 0.006), q = at(f, B.w / 2, B.out + 0.006); b.quad(id, PART.sign, [p[0], B.y - B.h / 2, p[1]], [q[0], B.y - B.h / 2, q[1]], [q[0], B.y + B.h / 2, q[1]], [p[0], B.y + B.h / 2, p[1]], sign.board); } }
}

function plant(b, id, R, y, r, wall) {   // the lift house, cooling towers, ducts
  const s = r() < 0.5 ? 1 : -1, hx = Math.min(R.a * 0.45, 4.2), hz = Math.min(R.d * 0.42, 3), cx = R.c[0] + R.u[0] * s * R.a * 0.3, cz = R.c[1] + R.u[1] * s * R.a * 0.3;
  box(b, id, wall ? PART.wall : PART.louvre, cx, cz, R.u, hx, hz, y, y + 3.6, { top: PART.roof }); box(b, id, PART.trim, cx, cz, R.u, hx + 0.15, hz + 0.15, y + 3.6, y + 3.8, { under: 1 });
  for (let i = 0; i < 2; i++) { const a = -s * R.a * (0.35 + 0.33 * i), d = (i ? 0.3 : -0.25) * R.d, x = R.c[0] + R.u[0] * a + R.w[0] * d, z = R.c[1] + R.u[1] * a + R.w[1] * d; box(b, id, PART.louvre, x, z, R.u, 1.1, 1.1, y + 0.4, y + 2.4, {}); lathe(b, id, PART.dark, x, z, [[0.8, y + 2.4], [0.8, y + 2.85], [0.62, y + 2.85], [0, y + 2.7]], 10); }
  return { x: cx, z: cz, top: y + 3.8, s };
}
function tank(b, id, x, z, y, u) {
  const w = [-u[1], u[0]], r = 1.75, y0 = y + 3.1; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) box(b, id, PART.dark, x + (u[0] * i + w[0] * j) * 1.15, z + (u[1] * i + w[1] * j) * 1.15, u, 0.1, 0.1, y, y0);
  for (const h of [0.9, 2.1]) { box(b, id, PART.dark, x, z, u, 1.2, 0.05, y + h, y + h + 0.1); box(b, id, PART.dark, x, z, w, 1.2, 0.05, y + h, y + h + 0.1); }
  lathe(b, id, PART.dark, x, z, [[r + 0.15, y0 - 0.15], [r + 0.15, y0]], 14); lathe(b, id, PART.wood, x, z, [[r, y0], [r * 0.97, y0 + 3.7]], 14); for (const h of [0.5, 1.4, 2.4, 3.3]) lathe(b, id, PART.dark, x, z, [[r + 0.03, y0 + h], [r + 0.03, y0 + h + 0.09]], 14);
  lathe(b, id, PART.dark, x, z, [[r + 0.2, y0 + 3.7], [0.15, y0 + 5], [0, y0 + 5.2]], 14);
}
// stacked boxes with ribs, the deco top
function stack(b, id, R, y, lv, part, wash = 1) { let k = 1; for (const [f, h] of lv) { k = f; const a = R.a * k, d = R.d * k; box(b, id, part, ...R.c, R.u, a, d, y, y + h, { top: PART.roof, wash }); box(b, id, PART.trim, ...R.c, R.u, a + 0.12, d + 0.12, y + h - 0.35, y + h + 0.1, { wash, under: 1 });
  for (const [u, L, D] of [[R.u, a, d], [R.w, d, a]]) for (const s of [-1, 1]) { const v = [-u[1], u[0]], n = Math.max(2, Math.round(L / 1.3)); for (let i = 0; i <= n; i++) { const q = -L + 2 * L * i / n; box(b, id, PART.trim, R.c[0] + u[0] * q + v[0] * s * (D + 0.12), R.c[1] + u[1] * q + v[1] * s * (D + 0.12), u, 0.2, 0.16, y, y + h + 0.7, { wash }); } } y += h; } return y; }
function hip(b, id, part, R, a, d, y, h, ridge = 0.25, wash = 0) {
  const q = (i, j, k) => [R.c[0] + R.u[0] * a * i * k + R.w[0] * d * j * (k < 1 ? 0.02 : 1), R.c[1] + R.u[1] * a * i * k + R.w[1] * d * j * (k < 1 ? 0.02 : 1)], lo = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([i, j]) => q(i, j, 1)), hi = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([i, j]) => q(i, j, ridge));
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; b.quad(id, part, [lo[i][0], y, lo[i][1]], [lo[j][0], y, lo[j][1]], [hi[j][0], y + h, hi[j][1]], [hi[i][0], y + h, hi[i][1]], null, { wash }); }
}
function crown(t, b, K) {
  const T = t.tiers[t.tiers.length - 1], id = t.index, y = T.y1, R = room(T.P), r = rnd(t.seed), c = R.c; let top = y + 4, bx = c[0], bz = c[1]; const small = Math.min(R.a, R.d);
  // the lower roofs: a little plant on each terrace deep enough
  switch (t.crown) {
    case 'tank': { const p = plant(b, id, R, y, r, true), x = c[0] - R.u[0] * p.s * R.a * 0.42, z = c[1] - R.u[1] * p.s * R.a * 0.42; tank(b, id, R.a > 5 ? x : p.x, R.a > 5 ? z : p.z, R.a > 5 ? y : p.top, R.u); top = y + 8.4; break; }
    case 'slab': { const p = plant(b, id, R, y, r, false); box(b, id, PART.louvre, ...c, R.u, R.a * 0.72, R.d * 0.62, y, y + 4.6, { top: PART.roof, wash: 0.25 }); box(b, id, PART.trim, ...c, R.u, R.a * 0.72 + 0.2, R.d * 0.62 + 0.2, y + 4.6, y + 4.9, { under: 1, wash: 0.25 }); top = y + 5.4; void p; break; }
    case 'frame': { const h = 7.2, q = inset(T.P, () => 0.4), E = edges(q); for (const e of E) { const n = Math.max(1, Math.round(e.L / (K.bay * 2))); for (let i = 0; i <= n; i++) { const p = at(e, e.L * i / n, -0.35); box(b, id, PART.trim, p[0], p[1], e.T, 0.3, 0.35, y, y + h, { wash: 1 }); } }
      sweep(b, id, PART.trim, q, [[0, y + h], [0.1, y + h], [0.1, y + h + 1.1], [-0.8, y + h + 1.1], [-0.8, y + h], [0, y + h]], { wash: 1 }); box(b, id, PART.louvre, ...c, R.u, R.a * 0.62, R.d * 0.6, y, y + 5.4, { top: PART.roof, wash: 0.4 }); top = y + h + 1.2; break; }
    case 'glass': { box(b, id, PART.louvre, ...c, R.u, R.a * 0.55, R.d * 0.55, y, y + 5.2, { top: PART.roof }); const E = edges(T.P), m = 5.6; for (const e of E) if (e.t !== 'c') { const A = e.p, C = e.q; b.quad(id, PART.screen, [A[0], y + 2.6, A[1]], [C[0], y + 2.6, C[1]], [C[0], y + m, C[1]], [A[0], y + m, A[1]], [0, 0, e.L, m - 2.6], { wash: 1 }); b.quad(id, PART.screen, [C[0], y + 2.6, C[1]], [A[0], y + 2.6, A[1]], [A[0], y + m, A[1]], [C[0], y + m, C[1]], [0, 0, e.L, m - 2.6], { wash: 1 }); }
      sweep(b, id, PART.trim, T.P, [[0.06, y + m], [0.06, y + m + 0.2], [-0.16, y + m + 0.2], [-0.16, y + m], [0.06, y + m]], { wash: 1 }); top = y + m + 0.4; break; }
    case 'sawn': { const Q = pts(T.P), u = R.w, lo = Math.min(...Q.map(p => (p[0] - c[0]) * u[0] + (p[1] - c[1]) * u[1])), hi = Math.max(...Q.map(p => (p[0] - c[0]) * u[0] + (p[1] - c[1]) * u[1])), Y = p => y + 3 + 11 * (((p[0] - c[0]) * u[0] + (p[1] - c[1]) * u[1]) - lo) / (hi - lo), n = Q.length;
      for (let i = 0; i < n; i++) { const A = Q[i], C = Q[(i + 1) % n], i0 = b.n, L = Math.hypot(C[0] - A[0], C[1] - A[1]), N = [-(C[1] - A[1]) / L, 0, (C[0] - A[0]) / L]; for (const [p, yy, s] of [[A, y, 0], [C, y, L], [C, Y(C), L], [A, Y(A), 0]]) b.v(p[0], yy, p[1], s, yy - y, 1, 1, ...N, 1, id, PART.screen, 1, 1); b.tri(i0, i0 + 1, i0 + 2); b.tri(i0, i0 + 2, i0 + 3); }
      for (let i = 1; i + 1 < n; i++) { const k = b.n, sl = 11 / (hi - lo), nl = Math.hypot(sl, 1); for (const p of [Q[0], Q[i], Q[i + 1]]) b.v(p[0], Y(p), p[1], p[0], p[1], 1, 1, -u[0] * sl / nl, 1 / nl, -u[1] * sl / nl, 1, id, PART.louvre, 1, 0.3); b.tri(k, k + 1, k + 2); } top = y + 14.2; bx = c[0] + u[0] * (hi - 0.6); bz = c[1] + u[1] * (hi - 0.6); break; }
    case 'pyramid': { const h = Math.max(9, small * 1.9); box(b, id, PART.wall, ...c, R.u, R.a * 0.86, R.d * 0.86, y, y + 3.4, { wash: 1 }); box(b, id, PART.trim, ...c, R.u, R.a * 0.86 + 0.45, R.d * 0.86 + 0.45, y + 3.4, y + 3.9, { wash: 1, under: 1 }); hip(b, id, PART.copper, R, R.a * 0.86 + 0.3, R.d * 0.86 + 0.3, y + 3.9, h, 0.22, 0.55);
      for (const [u, L, D] of [[R.u, R.a, R.d], [R.w, R.d, R.a]]) for (const s of [-1, 1]) { const v = [-u[1], u[0]], n = Math.max(1, Math.round(L / 2.6)); for (let i = 0; i < n; i++) { const q = -L * 0.6 + (n > 1 ? L * 1.2 * i / (n - 1) : L * 0.6), k = 0.86 * D * 0.78; box(b, id, PART.trim, c[0] + u[0] * q + v[0] * s * k, c[1] + u[1] * q + v[1] * s * k, u, 0.55, 0.7, y + 3.9, y + 6.2, { wash: 0.8, top: PART.copper }); } }
      lathe(b, id, PART.brass, ...c, [[0.5, y + 3.7 + h], [0.35, y + 4.6 + h], [0.1, y + 5 + h], [0.06, y + 8.5 + h], [0, y + 8.6 + h]], 8); top = y + 8.8 + h; break; }
    case 'deco': { const e = stack(b, id, R, y, [[0.8, 5], [0.58, 4.4], [0.36, 3.6]], PART.wall); lathe(b, id, PART.dark, ...c, [[0.22, e], [0.1, e + 9], [0, e + 9.2]], 6); top = e + 9.2; break; }
    case 'spire': { const e = stack(b, id, R, y, [[0.84, 5.4], [0.66, 5], [0.48, 4.6], [0.32, 4]], PART.wall), q = Math.min(R.a, R.d) * 0.3; lathe(b, id, PART.copper, ...c, [[q, e], [q * 0.8, e + 3], [q * 0.42, e + 7.5], [q * 0.16, e + 12], [0.12, e + 13], [0.08, e + 21], [0, e + 21.2]], 8, { wash: 1 }); top = e + 21.2; break; }
    case 'lantern': { const q = small * 0.62; box(b, id, PART.wall, ...c, R.u, R.a * 0.82, R.d * 0.82, y, y + 2.8, { wash: 1, top: PART.roof }); box(b, id, PART.trim, ...c, R.u, R.a * 0.82 + 0.3, R.d * 0.82 + 0.3, y + 2.8, y + 3.2, { wash: 1, under: 1 }); lathe(b, id, PART.trim, ...c, [[q + 0.2, y + 3.2], [q + 0.2, y + 3.9], [q * 0.86, y + 3.9]], 16, { wash: 1 }); lathe(b, id, PART.lamp, ...c, [[q * 0.78, y + 3.9], [q * 0.78, y + 7.6]], 16); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832; box(b, id, PART.trim, c[0] + Math.cos(a) * q * 0.9, c[1] + Math.sin(a) * q * 0.9, [Math.cos(a), Math.sin(a)], 0.22, 0.22, y + 3.9, y + 7.6, { wash: 1 }); }
      lathe(b, id, PART.trim, ...c, [[q * 0.95, y + 7.6], [q * 1.12, y + 7.8], [q * 1.12, y + 8.2], [q, y + 8.3]], 16, { wash: 1 }); lathe(b, id, PART.copper, ...c, [[q, y + 8.3], [q * 0.94, y + 9.2], [q * 0.74, y + 10.4], [q * 0.4, y + 11.4], [0.3, y + 11.9], [0.18, y + 13.2], [0, y + 14.6]], 16, { wash: 0.6 }); top = y + 14.6; break; }
    case 'dome': { const p = plant(b, id, R, y, r, true); void p; const q = Math.min(2.6, small * 0.5), e = edges(T.P).find(x => x.t === 'f'), k = at(e, q + 0.5, -q - 0.5); lathe(b, id, PART.trim, ...k, [[q, y], [q, y + 3.4], [q + 0.3, y + 3.5], [q + 0.3, y + 3.9], [q, y + 4]], 14, { wash: 1 }); lathe(b, id, PART.copper, ...k, [[q, y + 4], [q * 0.95, y + 5], [q * 0.72, y + 6.2], [q * 0.36, y + 7.1], [0.16, y + 7.5], [0.1, y + 9.6], [0, y + 9.7]], 14, { wash: 0.7 }); top = y + 9.8; bx = k[0]; bz = k[1]; break; }
  }
  t.crownTop = top; if (top > 118) { beacon(b, id, bx, top, bz); t.crownTop += 0.8; t.beacon = true; }
}

export function detail(t, b) {
  const K = LOOKS[t.look], id = t.index, G = K.geo, last = t.tiers.length - 1, C = 0.05;
  t.tiers.forEach((T, i) => {
    const E = edges(T.P), wash = i === last ? 0.8 : 0, y0 = T.y0, y1 = T.y1, deco = G.cornice === 'deco', yF = t.yA + (T.f0 - 2) * t.fh;
    for (const e of E) {
      const n = bays(e, K), bw = e.L / n, party = denOf(t, T, e, K) < 0.5; if (e.t === 'c' && e.L < K.bay * 0.8) continue;
      if (G.pier && !party) { const [k, w, d] = G.pier; for (let j = 0; j <= n; j += k) { const s = Math.min(e.L - w / 2, Math.max(w / 2, j * bw)); rib(b, id, deco ? PART.trim : PART.wall, e, s - w / 2, s + w / 2, Math.max(y0, yF - (i ? 0 : 0)), y1 + (deco ? 1.9 : 0.2), d, 0.07, { w0: wash * 0.2, w1: wash, cap: deco }); } }
      if (G.fin) { const [k, w, d] = G.fin; for (let j = 0; j <= n; j += k) { const s = Math.min(e.L - w / 2, Math.max(w / 2, j * bw)); rib(b, id, PART.trim, e, s - w / 2, s + w / 2, y0, y1 + (G.cornice === 'glass' ? 2.6 : 0.9), d, 0, { w0: wash * 0.2, w1: wash }); } }
      if (G.frame) { for (let j = 0; j <= n; j++) { const s = Math.min(e.L - 0.32, Math.max(0.32, j * bw)); rib(b, id, PART.trim, e, s - 0.32, s + 0.32, y0, y1 + 0.6, 0.42, 0.06, { w0: wash * 0.2, w1: wash }); } }
      if (G.balcony && e.t !== 'c' && e.L > 7 && (e.t === 'f' || e.t === 'b' || i > 0 || !t.shop)) { const [k, d] = G.balcony, m = Math.floor((n + 1) / (k + 0)) || 1, w = Math.min(bw * 1.55, 5); for (let j = 0; j < m; j++) { const s = e.L * (j + 0.5) / m; for (let f = Math.max(T.f0, 3); f <= T.f1; f++) { const y = t.yA + (f - 2) * t.fh, off = (f + j) % 2 && t.look === 'flatsDark' ? bw * 0.4 : 0, a = Math.max(0.2, s - w / 2 + off), c = Math.min(e.L - 0.2, s + w / 2 + off), A = at(e, a, 0), B2 = at(e, c, 0), Q = at(e, c, d), W = at(e, a, d);
        b.quad(id, PART.trim, [A[0], y - 0.18, A[1]], [B2[0], y - 0.18, B2[1]], [Q[0], y - 0.18, Q[1]], [W[0], y - 0.18, W[1]], null, { k: 0.5 }); b.quad(id, PART.trim, [W[0], y, W[1]], [Q[0], y, Q[1]], [B2[0], y, B2[1]], [A[0], y, A[1]]);
        rib(b, id, PART.trim, e, a, c, y - 0.18, y + 0.02, d); rib(b, id, PART.rail, e, a + 0.04, c - 0.04, y + 0.02, y + 1.12, d - 0.05); } } }
    }
    const whole = P => P;
    if (G.course) for (let f = T.f0 + (i ? G.course : 2); f < T.f1; f += G.course) { const y = t.yA + (f - 2) * t.fh; sweep(b, id, PART.trim, whole(T.P), [[0, y - 0.32], [0.16, y - 0.2], [0.2, y + 0.02], [0, y + 0.1]], { only: t.shop && i === 0 ? ['f', 'b', 'c'] : null }); }
    if (G.ledge || G.frame) for (let f = T.f0; f <= T.f1 + 1; f++) { const y = t.yA + (f - 2) * t.fh, d = G.ledge || 0.4; if (y < y0) continue; sweep(b, id, PART.trim, T.P, G.ledge ? [[0, y + t.fh * 0.05], [d * 0.6, y + t.fh * 0.05], [d * 0.6, y + t.fh * 0.05 + 0.14], [0, y + t.fh * 0.05 + 0.14]] : [[0, y - 0.24], [d, y - 0.24], [d, y + 0.2], [0, y + 0.2]], { wash: wash * 0.5, only: t.shop && i === 0 ? ['f', 'b', 'c'] : null }); }
    if (G.cornice === 'old') { const y = y1 - 0.1, big = i === last || i === 0 ? 1 : 0.6; sweep(b, id, PART.trim, T.P, [[0, y - 1.7 * big], [0.14, y - 1.62 * big], [0.14, y - 1.2 * big], [0.32 * big, y - 0.85 * big], [0.8 * big, y - 0.55 * big], [0.95 * big, y - 0.2], [0.95 * big, y], [0.05, y + 0.2]], { wash });
      for (const e of E) if (e.t === 'f' || (e.t !== 'c' && i > 0)) { const n = Math.round(e.L / 1.25); for (let j = 0; j < n; j++) { const s = e.L * (j + 0.5) / n; rib(b, id, PART.trim, e, s - 0.13, s + 0.13, y - 1.45 * big, y - 0.5 * big, 0.6 * big, 0, { wash }); } } }
    if (i === 0 && t.shop) sweep(b, id, PART.trim, T.P, [[0, y0], [0.16, y0 + 0.02], [0.16, y0 + (t.buy ? 0.05 : 0.3)], [0, y0 + (t.buy ? 0.1 : 0.45)]], { only: ['f'] });
    // a terrace: planting along its parapet where a storey steps back
    if (i > 0 && t.use === 'flats') { const P = inset(t.tiers[i - 1].P, () => 0.9), r = rnd(t.seed + i); for (const e of edges(P)) if (e.t === 'f') for (let s = 1; s < e.L - 1; s += 1.6 + r()) { const p = at(e, s, 0), y = t.tiers[i - 1].y1, h = 0.8 + r() * 1.1; lathe(b, id, PART.copper, p[0], p[1], [[0.12, y], [0.55, y + h * 0.45], [0.42, y + h * 0.8], [0, y + h]], 6, { wash: 0 }); } }
  });
  if (G.escape) { const T = t.tiers[0], e = edges(T.P).find(x => x.t === 'f'), n = bays(e, K), bw = e.L / n, s = bw * (n - 0.5) - 0.2, w = 1.7, d = 1.05; for (let f = 2; f <= T.f1; f++) { const y = t.yA + (f - 2) * t.fh + 0.5; rib(b, id, PART.dark, e, s - w, s + w, y - 0.08, y, d, 0, { cap: true }); for (const h of [0.5, 1.0]) rib(b, id, PART.dark, e, s - w, s + w, y + h - 0.03, y + h, d); for (const q of [-w, -w / 2, 0, w / 2, w]) { const p = at(e, s + q, d); box(b, id, PART.dark, p[0], p[1], e.T, 0.02, 0.02, y, y + 1); }
      if (f < T.f1) { const g = f % 2 ? 1 : -1; for (const o of [0.35, 0.8]) { const A = at(e, s - g * w * 0.75, o), C = at(e, s + g * w * 0.6, o), a = [A[0], y, A[1]], c = [C[0], y + t.fh, C[1]]; for (const m of [1, -1]) { const P = m > 0 ? [a, c] : [c, a]; b.quad(id, PART.dark, P[0], P[1], [P[1][0], P[1][1] + 0.14, P[1][2]], [P[0][0], P[0][1] + 0.14, P[0][2]]); } } for (let k = 1; k < 8; k++) { const p = at(e, s - g * w * 0.75 + g * w * 1.35 * k / 8, 0.575); box(b, id, PART.dark, p[0], p[1], e.T, 0.12, 0.22, y + t.fh * k / 8 + 0.04, y + t.fh * k / 8 + 0.08); } } } }
}
