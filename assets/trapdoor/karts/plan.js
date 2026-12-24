// THE BACK LOT AS NUMBERS: the circuit, the pits, the garage, the paths karts and people take. No three.js: the race, the day and the drawing all read this.
// Frame: x east, z away from the street, y = 0 the paving. Heading a: dx = sin a, dz = cos a.
export const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k, ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, turn = d => { d = (d + Math.PI) % TAU; return (d < 0 ? d + TAU : d) - Math.PI; };
export const YARD = [-7, 52.6, 46.7, 86.7], GARAGE = [-16.5, -7, 52, 78], HALF = 2.6, WALL = 3.12, KART = { L: 1.84, W: 1.28, base: 1.05, track: 1.08, seatY: 0.13, eye: 0.86 };
export const Z = { fence: 51.85, walk: 52.3, inLane: 53.6, bay: 56.05, outLane: 58.35, pitWall: 59.75 };
/* ---------------------------------------------------------------- the three layouts (tracks.js); what is said here without naming one is layout A, the circuit as first built */
import { makeTracks } from './tracks.js';
export const TRACKS = makeTracks(), T = TRACKS.A, STEP = 0.5, bending = (T, d) => T.bend(d);
export const at = (A, s) => T.at(A, s), wrap = s => T.wrap(s), place = (s, d, o) => T.place(s, d, o), find = (x, z, near, o) => T.find(x, z, near, o);
/* ---------------------------------------------------------------- paths: lines with rounded corners, walked or driven, by length */
export function path(pts, r = 1.5) {
  const P = [], push = (x, z) => { const l = P[P.length - 1]; if (!l || Math.hypot(l[0] - x, l[1] - z) > 1e-4) P.push([x, z]); }; pts.forEach((p, i) => { if (!i || i === pts.length - 1) return push(p[0], p[1]); const a = pts[i - 1], b = pts[i + 1], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), R = Math.min(p[2] ?? r, la * 0.49, lb * 0.49); const A = [p[0] + (a[0] - p[0]) / la * R, p[1] + (a[1] - p[1]) / la * R], B = [p[0] + (b[0] - p[0]) / lb * R, p[1] + (b[1] - p[1]) / lb * R]; for (let k = 0; k <= 8; k++) { const t = k / 8, u = 1 - t; push(u * u * A[0] + 2 * u * t * p[0] + t * t * B[0], u * u * A[1] + 2 * u * t * p[1] + t * t * B[1]); } });
  const cum = [0], ang = []; for (let i = 1; i < P.length; i++) { cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); ang.push(Math.atan2(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); }
  return { P, cum, ang, L: cum[cum.length - 1], at(l, o = {}) { l = clamp(l, 0, cum[cum.length - 1]); let lo = 0, hi = P.length - 2; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (cum[m] <= l) lo = m; else hi = m - 1; } const k = (l - cum[lo]) / (cum[lo + 1] - cum[lo] || 1), a0 = ang[lo], a1 = k < 0.5 ? ang[Math.max(0, lo - 1)] : ang[Math.min(ang.length - 1, lo + 1)]; o.x = lerp(P[lo][0], P[lo + 1][0], k); o.z = lerp(P[lo][1], P[lo + 1][1], k); o.a = a0 + turn(a1 - a0) * Math.abs(k - 0.5); return o; } };
}
/* ---------------------------------------------------------------- the pits: twenty bays, driven through: in from the lane behind, out to the lane in front */
export const BAY_A = 25 * Math.PI / 180, BAYS = Array.from({ length: 20 }, (_, i) => ({ n: i, type: i < 10 ? 'gas' : 'electric', x: -0.6 + i * 2.08, z: Z.bay, a: BAY_A }));      // heading 65° off the lane
const COT = Math.tan(BAY_A), near = (T, p, d, a, b) => { let r = 0, bd = 1e9; for (let s = a; s < b; s += 0.5) { const q = T.place(s, d), e = Math.hypot(q.x - p[0], q.z - p[1]); if (e < bd) { bd = e; r = s; } } return r; };
// each layout's way out of the pits and in again. A: out along the lane and into the first bend. B and C run the other way: out round to the right on to the straight, in round to the left at its far end
{ const Q = TRACKS.A; Q.out = near(Q, [47.0, 66.6], 1.2, 0, 60); Q.in = near(Q, [-2.9, 69.0], 0, Q.L - 60, Q.L); Q.stand = false; Q.inOff = -0.4; Q.outOff = 0.9; for (const k of ['B', 'C']) { const Q = TRACKS[k]; Q.out = near(Q, [41.4, 63], 0, Q.L - 30, Q.L); Q.in = near(Q, [1.2, 63.2], 0, 5, 60); Q.stand = true; Q.inOff = 0.9; Q.outOff = -0.6; Q.home = k === 'C'; } }
for (const k in TRACKS) { const T = TRACKS[k]; T.outs = []; T.ins = []; for (const b of BAYS) { const back = (b.z - Z.inLane) * COT, fwd = (Z.outLane - b.z) * COT, pi = T.place(T.out, T.outOff), sj = T.place(T.in - 4, T.inOff);
  if (k === 'A') { const pa = T.place(T.out - 5, 1.9), si = T.place(T.in, -0.6); T.outs.push(path([[b.x, b.z], [b.x + fwd, Z.outLane, 1.6], [41.8, Z.outLane, 3], [pa.x + 0.6, pa.z - 1.2, 4], [pi.x, pi.z]])); T.ins.push(path([[sj.x, sj.z], [si.x, si.z, 2], [-4.6, 62.0, 3.4], [-5.0, Z.inLane, 2.6], [b.x - back, Z.inLane, 1.5], [b.x, b.z]])); }
  else { T.outs.push(path([[b.x, b.z], [b.x + fwd, Z.outLane, 1.6], [45.3, Z.outLane, 2.6], [45.3, pi.z, 2.4], [pi.x, pi.z]])); T.ins.push(path([[sj.x, sj.z], [-4.6, sj.z - 0.1, 4.6], [-4.75, Z.inLane, 3.2], [b.x - back, Z.inLane, 1.5], [b.x, b.z]])); } } }
export const S_OUT = TRACKS.A.out, S_IN = TRACKS.A.in; BAYS.forEach((b, i) => { b.out = TRACKS.A.outs[i]; b.in = TRACKS.A.ins[i]; });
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
export const POSTS = { start: [25.4, 59.15], pitOut: [40.6, 56.6], east: [51.2, 62.4], west: [-6.35, 59.4], brief: [40.3, 48.1], desk: [31.6, 47.75], fuel: [-4.6, 58.9], charge: [40.4, 54.9] };
export const GAP = 66.5;                                                             // the marshals' way through the infield, between the straight and the hairpins
// from the public gate to the two corner marshals' posts, clear of every layout's road: for whoever walks somebody there (assets/trapdoor/staff/yard.js)
export const POST_WAYS = { 'marshal-east': [[22.8, 48.6], [22.8, 51.2], [22.2, 51.85], [22.0, Z.walk], [41.2, Z.walk], [42.6, 58.0], [48.6, 60.4], POSTS.east], 'marshal-west': [[22.8, 48.6], [22.8, 51.2], [22.2, 51.85], [22.0, Z.walk], [-4.3, Z.walk], [-4.3, 58.6], POSTS.west] };
