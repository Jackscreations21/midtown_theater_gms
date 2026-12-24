// THE BACK LOT AS NUMBERS: the circuit, the pits, the garage, the paths karts and people take. No three.js: the race, the day and the drawing all read this.
// Frame: x east, z away from the street, y = 0 the paving. Heading a: dx = sin a, dz = cos a.
import { LINE } from './line.js';
export const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k, ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, turn = d => { d = (d + Math.PI) % TAU; return (d < 0 ? d + TAU : d) - Math.PI; };
export const YARD = [-7, 52.6, 46.7, 86.7], GARAGE = [-16.5, -7, 52, 78], HALF = 2.6, WALL = 3.12, KART = { L: 1.84, W: 1.28, base: 1.05, track: 1.08, seatY: 0.13, eye: 0.86 };
export const Z = { fence: 51.85, walk: 52.3, inLane: 53.6, bay: 56.05, outLane: 58.35, pitWall: 59.75 };
/* ---------------------------------------------------------------- the circuit */
const CP = [[12, 63.0], [24, 63.0], [35, 63.0], [43.2, 63.6], [48.0, 67.2], [49.2, 73.0], [48.6, 78.8], [44.4, 83.2], [39.8, 80.8], [39.0, 76], [37.8, 71.4], [34.3, 69.6], [31.0, 71.8], [30.4, 76.6], [28.8, 81.4], [24.6, 83.4], [20.4, 80.6], [19.2, 75.6], [16.2, 71.2], [11.2, 69.9], [7.2, 72.6], [6.4, 77.4], [4.6, 81.8], [1.0, 83.2], [-2.5, 80.6], [-3.4, 74], [-3.0, 67.6], [0.6, 63.8], [6, 63.0]];
export const STEP = 0.5;
function makeTrack() {
  const n = CP.length, raw = [], cr = (a, b, c, d, t) => { const f = (p, q) => Math.pow(Math.hypot(q[0] - p[0], q[1] - p[1]), 0.5), t0 = 0, t1 = f(a, b), t2 = t1 + f(b, c), t3 = t2 + f(c, d), u = t1 + (t2 - t1) * t, L = (p, q, x, y) => [0, 1].map(i => ((y - u) * p[i] + (u - x) * q[i]) / (y - x)), A1 = L(a, b, t0, t1), A2 = L(b, c, t1, t2), A3 = L(c, d, t2, t3), B1 = L(A1, A2, t0, t2), B2 = L(A2, A3, t1, t3); return L(B1, B2, t1, t2); };
  for (let i = 0; i < n; i++) for (let k = 0; k < 40; k++) raw.push(cr(CP[(i + n - 1) % n], CP[i], CP[(i + 1) % n], CP[(i + 2) % n], k / 40));
  let P = raw; const even = (P, N) => { const cum = [0]; for (let i = 0; i < P.length; i++) cum.push(cum[i] + Math.hypot(P[(i + 1) % P.length][0] - P[i][0], P[(i + 1) % P.length][1] - P[i][1])); const L = cum[P.length], o = []; let j = 0; for (let i = 0; i < N; i++) { const s = L * i / N; while (cum[j + 1] < s) j++; const k = (s - cum[j]) / (cum[j + 1] - cum[j]), a = P[j], b = P[(j + 1) % P.length]; o.push([lerp(a[0], b[0], k), lerp(a[1], b[1], k)]); } o.L = L; return o; };
  let N = Math.round(even(P, 10).L / STEP); P = even(P, N); for (let k = 0; k < 24; k++) P = P.map((p, i) => { const a = P[(i + N - 1) % N], b = P[(i + 1) % N]; return [p[0] * 0.5 + (a[0] + b[0]) * 0.25, p[1] * 0.5 + (a[1] + b[1]) * 0.25]; }); P = even(P, N); const L = P.L, h = L / N;
  // turned round so that s = 0 is the start line, x = 27 on the straight
  let z0 = 0, bd = 1e9; P.forEach((p, i) => { const d = Math.hypot(p[0] - 27, p[1] - 63); if (d < bd) { bd = d; z0 = i; } }); P = P.map((_, i) => P[(i + z0) % N]);
  const x = new Float64Array(N), z = new Float64Array(N), a = new Float64Array(N), c = new Float64Array(N); P.forEach((p, i) => { x[i] = p[0]; z[i] = p[1]; }); for (let i = 0; i < N; i++) { const p = P[(i + N - 1) % N], q = P[(i + 1) % N]; a[i] = Math.atan2(q[0] - p[0], q[1] - p[1]); } for (let i = 0; i < N; i++) c[i] = turn(a[(i + 1) % N] - a[(i + N - 1) % N]) / (2 * h);
  const T = { N, L, h, x, z, a, c };
  // the racing line: the offset d(s) (to the right +) that makes the quickest lap, found by tests/make-line.mjs (which writes line.js)
  const d = new Float64Array(N), M = LINE.length; for (let i = 0; i < N; i++) { const u = i / N * M, j = Math.floor(u), k = u - j; d[i] = lerp(LINE[j % M], LINE[(j + 1) % M], k); }
  return Object.assign(T, { d }, bending(T, d));
}
export function bending(T, d) {
  const { N, h, x, z, a } = T, pt = i => { i = (i + N) % N; return [x[i] - Math.cos(a[i]) * d[i], z[i] + Math.sin(a[i]) * d[i]]; };
  // its bending, its own length
  const lc = new Float64Array(N), ls = new Float64Array(N); for (let i = 0; i < N; i++) { const p = pt(i - 2), q = pt(i), r = pt(i + 2), a1 = Math.atan2(q[0] - p[0], q[1] - p[1]), a2 = Math.atan2(r[0] - q[0], r[1] - q[1]); lc[i] = turn(a2 - a1) / (Math.hypot(r[0] - p[0], r[1] - p[1]) / 2); ls[i] = Math.hypot(pt(i + 1)[0] - q[0], pt(i + 1)[1] - q[1]) / h; }
  return { lc, ls };
}
export const T = makeTrack();
// heading a: right of travel is (-cos a, sin a). (At a = 90° heading +x the right hand is +z.)
export const at = (A, s) => { const u = (((s % T.L) + T.L) % T.L) / T.h, i = Math.floor(u) % T.N, k = u - Math.floor(u), j = (i + 1) % T.N; return A[i] + (A[j] - A[i]) * k; };
export const wrap = s => ((s % T.L) + T.L) % T.L;
export function place(s, d, o = {}) { const u = wrap(s) / T.h, i = Math.floor(u) % T.N, k = u - Math.floor(u), j = (i + 1) % T.N; o.a = T.a[i] + turn(T.a[j] - T.a[i]) * k; o.x = lerp(T.x[i], T.x[j], k) - Math.cos(o.a) * d; o.z = lerp(T.z[i], T.z[j], k) + Math.sin(o.a) * d; return o; }
// where a point is on the circuit: s, d. `near`: the s it had a moment ago (then only looked for close by)
export function find(x, z, near = null, o = {}) { let b = -1, bd = 1e9; const test = i => { i = (i + T.N) % T.N; const dx = x - T.x[i], dz = z - T.z[i], q = dx * dx + dz * dz; if (q < bd) { bd = q; b = i; } }; if (near === null) for (let i = 0; i < T.N; i++) test(i); else { const c = Math.round(wrap(near) / T.h); for (let i = c - 14; i <= c + 14; i++) test(i); } const dx = x - T.x[b], dz = z - T.z[b], a = T.a[b]; o.s = wrap(b * T.h + dx * Math.sin(a) + dz * Math.cos(a)); o.d = -dx * Math.cos(a) + dz * Math.sin(a); o.dist = Math.sqrt(bd); return o; }
/* ---------------------------------------------------------------- paths: lines with rounded corners, walked or driven, by length */
export function path(pts, r = 1.5) {
  const P = [], push = (x, z) => { const l = P[P.length - 1]; if (!l || Math.hypot(l[0] - x, l[1] - z) > 1e-4) P.push([x, z]); }; pts.forEach((p, i) => { if (!i || i === pts.length - 1) return push(p[0], p[1]); const a = pts[i - 1], b = pts[i + 1], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), R = Math.min(p[2] ?? r, la * 0.49, lb * 0.49); const A = [p[0] + (a[0] - p[0]) / la * R, p[1] + (a[1] - p[1]) / la * R], B = [p[0] + (b[0] - p[0]) / lb * R, p[1] + (b[1] - p[1]) / lb * R]; for (let k = 0; k <= 8; k++) { const t = k / 8, u = 1 - t; push(u * u * A[0] + 2 * u * t * p[0] + t * t * B[0], u * u * A[1] + 2 * u * t * p[1] + t * t * B[1]); } });
  const cum = [0], ang = []; for (let i = 1; i < P.length; i++) { cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); ang.push(Math.atan2(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); }
  return { P, cum, ang, L: cum[cum.length - 1], at(l, o = {}) { l = clamp(l, 0, cum[cum.length - 1]); let lo = 0, hi = P.length - 2; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (cum[m] <= l) lo = m; else hi = m - 1; } const k = (l - cum[lo]) / (cum[lo + 1] - cum[lo] || 1), a0 = ang[lo], a1 = k < 0.5 ? ang[Math.max(0, lo - 1)] : ang[Math.min(ang.length - 1, lo + 1)]; o.x = lerp(P[lo][0], P[lo + 1][0], k); o.z = lerp(P[lo][1], P[lo + 1][1], k); o.a = a0 + turn(a1 - a0) * Math.abs(k - 0.5); return o; } };
}
/* ---------------------------------------------------------------- the pits: twenty bays, driven through: in from the lane behind, out to the lane in front */
export const BAY_A = 25 * Math.PI / 180, BAYS = Array.from({ length: 20 }, (_, i) => ({ n: i, type: i < 10 ? 'gas' : 'electric', x: -0.6 + i * 2.08, z: Z.bay, a: BAY_A }));      // heading 65° off the lane
const COT = Math.tan(BAY_A), S_OUT = (() => { let b = 0, bd = 1e9; for (let i = 0; i < T.N; i++) { const s = i * T.h; if (s > 60) break; const p = place(s, 1.2), q = Math.hypot(p.x - 47.0, p.z - 66.6); if (q < bd) { bd = q; b = s; } } return b; })(), S_IN = (() => { let b = 0, bd = 1e9; for (let s = T.L - 60; s < T.L; s += 0.5) { const p = place(s, 0), q = Math.hypot(p.x + 2.9, p.z - 69.0); if (q < bd) { bd = q; b = s; } } return b; })();
export { S_OUT, S_IN };
for (const b of BAYS) {
  const back = (b.z - Z.inLane) * COT, fwd = (Z.outLane - b.z) * COT, pi = place(S_OUT, 0.9), pa = place(S_OUT - 5, 1.9), si = place(S_IN, -0.6), sj = place(S_IN - 4, -0.4); b.out = path([[b.x, b.z], [b.x + fwd, Z.outLane, 1.6], [41.8, Z.outLane, 3], [pa.x + 0.6, pa.z - 1.2, 4], [pi.x, pi.z]]); b.in = path([[sj.x, sj.z], [si.x, si.z, 2], [-4.6, 62.0, 3.4], [-5.0, Z.inLane, 2.6], [b.x - back, Z.inLane, 1.5], [b.x, b.z]]);
}
/* ---------------------------------------------------------------- the garage: ten bays a side of an aisle, the workshop at the south end, two roller doors to the pits */
export const DOORS = [{ z: 53.75, w: 3.0 }, { z: 57.35, w: 3.0 }], AISLE = -11.75;
export const STALLS = Array.from({ length: 20 }, (_, i) => { const row = i % 10, west = i < 10, z = 60.6 + row * 1.76, x = west ? -14.9 : -8.65; return { n: i, x, z, a: west ? Math.PI / 2 : -Math.PI / 2 }; });
for (const q of STALLS) { const b = BAYS[q.n], back = (b.z - Z.inLane) * COT; q.out = path([[q.x, q.z], [AISLE, q.z, 1.5], [AISLE, Z.inLane + 0.15, 1.6], [-7, Z.inLane + 0.15, 1], [-4.5, Z.inLane, 1], [b.x - back, Z.inLane, 1.5], [b.x, b.z]]); }
export const side = (b, k = 0.95) => [b.x + Math.cos(b.a) * k, b.z - Math.sin(b.a) * k];                    // beside a kart in its bay (its driver's left)
/* ---------------------------------------------------------------- where people go */
export const GATE = [25.4, 46.5], HUT = [28.5, 43.0, 47.2, 51.2], HUTDOOR = [28.5, 49.6], PITDOOR = [36.6, 51.2], STAND = [4.4, 21.4, 47.0, 50.7], PODIUM = [[48.8, 48.4, 0.55], [47.6, 48.4, 0.38], [50.0, 48.4, 0.27]], PODGATE = [45.2, Z.fence];
export const TIERS = [[50.0, 0], [49.0, 0.42], [48.0, 0.84]];                             // seat rows: z of the seat, height of the step it stands on
export const SEATS = []; for (let i = 0; i < 48; i++) { const h = i < 24 ? 0 : 1, j = i % 24, r = j % 3; SEATS.push({ x: (h ? 5.4 : 13.4) + Math.floor(j / 3) * 0.86 + r * 0.2, z: TIERS[r][0], y: TIERS[r][1] }); }
export const RAIL = Array.from({ length: 12 }, (_, i) => ({ x: 22.0 + (i % 6) * 0.95 - (i > 5 ? 23.5 : 0), z: Z.fence - 0.5 }));
export const DESK = i => [30.7 + (i % 4) * 0.72, 49.45 + Math.floor(i / 4) * 0.75], CUBE = i => [34.45 + (i % 4) * 0.92, 47.95], RACK = i => [31.3 + (i % 7) * 0.62, 50.55], BENCH = i => ({ x: 39.0 + (i % 4) * 0.86, z: i < 4 ? 49.3 : 50.25, y: 0.45 });
export const POSTS = { start: [25.4, 59.15], pitOut: [40.6, 56.6], east: [43.4, 72.4], west: [0.2, 72.4], brief: [40.3, 48.1], desk: [31.6, 47.75], fuel: [-4.6, 58.9], charge: [40.4, 54.9] };
export const GAP = 66.5;                                                             // the marshals' way through the infield, between the straight and the hairpins
