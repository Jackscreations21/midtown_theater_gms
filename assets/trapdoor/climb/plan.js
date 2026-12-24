// THE OVERHANG: where everything stands. The shape of the climbing walls (a rope wall of eight lines, a boulder in the east corner), the lines on them, the floor, the
// places people use and the ways between them. Numbers only, no three.js. The hall's frame (venue.json, `climb`): x east, y up, z towards the glass; metres.
export const X0 = 1.4, X1 = 20.6, Z0 = 39.6, Z1 = 45.9, CEIL = 7.72;           // (the hall is 8.1 high; the building's beams hang to 7.75)
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k, ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
export const rng = seed => { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
export const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

/* ---------------------------------------------------------------- the walls: flat panels between the corners of a net. A face stands on a line of the floor, u along it, d out of it.
   at(u, v) → d; a point of the wall is o + u·a + d·n, v up */
class Face {
  constructor(id, o, a, n, U, V, D) { Object.assign(this, { id, o, a, n, U, V, D }); }
  cell(u, v) { const { U, V } = this; let i = 0, j = 0; while (i < U.length - 2 && u > U[i + 1]) i++; while (j < V.length - 2 && v > V[j + 1]) j++; return [i, j, (u - U[i]) / (U[i + 1] - U[i]), (v - V[j]) / (V[j + 1] - V[j])]; }
  // each cell is two flat triangles, cut along the diagonal that `turn` says
  turn(i, j) { return (i + j) & 1; }
  tri(u, v) { const [i, j, p, q] = this.cell(clamp(u, this.U[0], this.U[this.U.length - 1]), clamp(v, 0, this.V[this.V.length - 1])), D = this.D, a = D[i][j], b = D[i + 1][j], c = D[i][j + 1], e = D[i + 1][j + 1], w = this.U[i + 1] - this.U[i], h = this.V[j + 1] - this.V[j];
    if (this.turn(i, j)) return p + q < 1 ? [a + (b - a) * p + (c - a) * q, (b - a) / w, (c - a) / h] : [e + (c - e) * (1 - p) + (b - e) * (1 - q), (e - c) / w, (e - b) / h]; return q > p ? [a + (c - a) * q + (e - c) * p, (e - c) / w, (c - a) / h] : [a + (b - a) * p + (e - b) * q, (b - a) / w, (e - b) / h]; }
  d(u, v) { return this.tri(u, v)[0]; }
  // out of the wall: [x, y, z], the panel's own
  normal(u, v, out = [0, 0, 0]) { const t = this.tri(u, v), l = Math.hypot(1, t[1], t[2]); out[0] = (this.n[0] - this.a[0] * t[1]) / l; out[1] = -t[2] / l; out[2] = (this.n[1] - this.a[1] * t[1]) / l; return out; }
  // the same, soft over a body's width
  soft(u, v, out = [0, 0, 0]) { let x = 0, y = 0, z = 0; for (const [a, b] of [[0, 0], [-0.3, 0], [0.3, 0], [0, 0.45], [0, -0.45]]) { this.normal(u + a, v + b, out); x += out[0]; y += out[1]; z += out[2]; } const l = Math.hypot(x, y, z); out[0] = x / l; out[1] = y / l; out[2] = z / l; return out; }
  at(u, v, off = 0, out = [0, 0, 0]) { const d = this.d(u, v) + off; out[0] = this.o[0] + u * this.a[0] + d * this.n[0]; out[1] = v; out[2] = this.o[1] + u * this.a[1] + d * this.n[1]; return out; }
  // a point of the hall → [u, height, how far out of the building's wall]
  uv(x, y, z) { const p = x - this.o[0], q = z - this.o[1]; return [p * this.a[0] + q * this.a[1], y, p * this.n[0] + q * this.n[1]]; }
}
const RV = [0, 1.3, 2.6, 3.9, 5.1, 6.3, 7.5], BV = [0, 1.1, 2.2, 3.2, 4.2];
export const ROPES = new Face('ropes', [0, Z0], [1, 0], [0, 1], [7.0, 8.37, 9.61, 10.23, 10.85, 12.09, 13.33, 14.57, 15.81, 17.1], RV, [
  [1.0, 0.87, 0.74, 0.61, 0.5, 0.42, 0.36], [1.05, 0.92, 0.78, 0.64, 0.52, 0.42, 0.36],                             // the slab: it leans away from you
  [0.9, 0.82, 0.72, 0.62, 0.54, 0.45, 0.38], [1.08, 1.06, 1.04, 0.99, 0.91, 0.82, 0.72], [0.5, 0.5, 0.52, 0.52, 0.5, 0.5, 0.5],       // the arete: a prow, its edge on line 3
  [0.42, 0.42, 0.5, 0.62, 0.7, 0.62, 0.5], [0.4, 0.42, 0.6, 0.95, 1.22, 1.25, 1.1], [0.4, 0.5, 0.85, 1.32, 1.7, 1.75, 1.55], [0.4, 0.55, 0.98, 1.55, 1.95, 1.98, 1.78], [0.5, 0.7, 1.1, 1.5, 1.72, 1.66, 1.45]]);  // and the overhang the place is named after
export const NORTH = new Face('north', [0, Z0], [1, 0], [0, 1], [17.22, 18.2, 19.2, 20.6], BV, [[0.5, 0.55, 0.62, 0.62, 0.58], [0.55, 0.68, 0.92, 1.02, 0.9], [0.6, 0.7, 0.8, 0.85, 0.8], [0.7, 0.75, 0.8, 0.8, 0.8]]);
export const EAST = new Face('east', [X1, 0], [0, 1], [-1, 0], [39.6, 41.15, 42.25, 43.3, 44.5], BV, [[0.62, 0.68, 0.72, 0.72, 0.7], [0.55, 0.6, 0.7, 0.78, 0.76], [0.5, 0.66, 1.0, 1.22, 1.2], [0.45, 0.72, 1.12, 1.42, 1.4], [0.5, 0.6, 0.74, 0.82, 0.8]]);
export const FACES = [ROPES, NORTH, EAST];
export const ROPE_H = 7.5, BOULDER_H = 4.2;

/* ---------------------------------------------------------------- the lines: eight on ropes, four on the boulder */
export const MAT = 0.05, PAD = 0.3;                                             // how thick the ropes' matting is, and the boulders' pads
export const EDGE = 42.72, PADX = 17.3, PADZ = 44.6;                            // where the matting ends towards the glass; the pads' west and south edges
export const LANES = [];
for (let i = 0; i < 8; i++) { const u = 7.75 + 1.24 * i, top = Math.max(...RV.map(v => ROPES.d(u, v))), foot = Z0 + ROPES.d(u, 0.8) + 0.52, hang = Z0 + Math.max(ROPES.d(u, 7.4) + 0.42, top + 0.5); LANES.push({ id: i, kind: 'rope', face: ROPES, u, x: u, y: MAT, foot: [u, foot], gate: [u, 43.12], hang: [u, 7.42, Math.min(hang, Z0 + 2.52)], yaw: Math.PI, name: `Line ${i + 1}` }); }
// the gate at each line's foot stands where the webbing, let down to it, hangs clear of the wall: out under the roof on the steep lines
for (const L of LANES) { let z = Z0 + ROPES.d(L.u, 0.1) + 0.36; for (let v = 1.2; v < 7.3; v += 0.1) { const k = (7.42 - v) / (7.42 - 1.05), w = Z0 + ROPES.d(L.u, v) + 0.07; if (k > 0.02) z = Math.max(z, (w - L.hang[2] * (1 - k)) / k + 0.2); } L.board = [L.u, MAT + 0.012, Math.min(z, 41.6)]; }
[[NORTH, 18.2], [EAST, 41.75], [EAST, 42.75], [EAST, 43.75]].forEach(([face, u], k) => { const p = face.at(u, 0.9, 0.55); LANES.push({ id: 8 + k, kind: 'boulder', face, u, y: PAD, foot: [p[0], p[2]], gate: [17.02, 43.3], strip: k ? [17.72, u] : [17.72, 42.05], yaw: k ? Math.PI / 2 : Math.PI, name: `Boulder ${k + 1}` }); });
// where somebody comes down: under the belay on a rope (never in the wall), at the foot of a boulder
export const landing = L => L.kind === 'rope' ? [L.u, Math.max(L.foot[1], Math.min(L.hang[2], Z0 + ROPES.d(L.u, 1.0) + 0.95))] : L.foot;

/* ---------------------------------------------------------------- the furniture and the places */
export const DESK = { x0: 2.55, x1: 3.2, z0: 42.35, z1: 45.0, staff: [2.12, 43.6], serve: [[3.68, 42.75], [3.68, 43.6], [3.68, 44.45]] };
export const RACK = { x0: 5.25, x1: 6.85, z: Z0 };                              // the harnesses' rail, on the building's wall
export const FIT = [[5.7, 41.55], [6.45, 41.55]], FITTER = [[5.7, 40.82], [6.45, 40.82]], TALK = [5.55, 41.2];
export const BRIEF = Array.from({ length: 12 }, (_, i) => [4.45 + 0.64 * (i % 4) + (i >> 2 & 1) * 0.12, 42.55 + 0.66 * (i >> 2)]);
export const BENCHES = [[8.0, 9.9], [11.0, 12.9], [14.0, 15.9]], BENCH = { z0: 43.86, z1: 44.28, y: 0.45 };
export const SEATS = BENCHES.flatMap(([a]) => [0, 1, 2, 3].map(i => [a + 0.24 + 0.475 * i, 44.07]));
export const GLASS = Array.from({ length: 12 }, (_, i) => [7.4 + 0.78 * i, 45.48]);
export const CHALK = [16.62, 44.08], SPOT = 17.72;
export const CUBBY = { x0: X0, x1: 1.82, z0: 39.72, z1: 41.3 }, STOOL = { x0: 2.15, x1: 2.52, z0: 39.85, z1: 41.25 };
export const ENTRY = [4.0, 40.3];

// solid: [x0, x1, y0, y1, z0, z1]
const wallBoxes = () => { const L = []; for (let i = 0; i + 1 < ROPES.U.length; i++) for (const [j, y0, y1] of [[0, 0, 1.95], [2, 1.95, 7.5]]) { const a = ROPES.U[i], b = ROPES.U[i + 1], v = j ? [2.6, 3.9, 5.1, 6.3, 7.5] : [0, 1.3, 1.95]; let d = 9; for (const q of v) d = Math.min(d, ROPES.d(a, q), ROPES.d(b, q)); L.push([a, b, y0, y1, Z0, Z0 + d]); } for (const [F, k] of [[NORTH, 0], [EAST, 1]]) for (let i = 0; i + 1 < F.U.length; i++) { const a = F.U[i], b = F.U[i + 1]; let d = 9; for (const q of [0, 1.1, 1.9]) d = Math.min(d, F.d(a, q), F.d(b, q)); L.push(k ? [X1 - d, X1, 0, 4.2, a, b] : [a, b, 0, 4.2, Z0, Z0 + d]); } return L; };
export const solids = [...wallBoxes(), [DESK.x0, DESK.x1, 0, 1.08, DESK.z0, DESK.z1], [X0, 1.86, 0, 2.3, 41.6, 45.2], [RACK.x0, RACK.x1, 0, 2.0, Z0, Z0 + 0.42], ...BENCHES.map(([a, b]) => [a, b, 0, BENCH.y, BENCH.z0, BENCH.z1]), [CUBBY.x0, CUBBY.x1, 0, 1.9, CUBBY.z0, CUBBY.z1], [STOOL.x0, STOOL.x1, 0, 0.45, STOOL.z0, STOOL.z1], [CHALK[0] - 0.24, CHALK[0] + 0.24, 0, 0.8, CHALK[1] - 0.24, CHALK[1] + 0.24], [PADX, X1, 0, PAD, Z0, PADZ]];
export const walk = [{ rect: [7.0, PADX, Z0, EDGE - 0.12], y: MAT }, { rect: [7.0, PADX, EDGE - 0.12, EDGE], y0: MAT, y1: 0, axis: 'z' }, { rect: [PADX, X1, Z0, PADZ], y: PAD }];
export const floorY = (x, z) => x > PADX - 0.14 && z < PADZ ? PAD * ease((x - PADX + 0.14) / 0.28) : x > 7 && x <= PADX && z < EDGE ? MAT * ease((EDGE - z) / 0.12) : 0;

/* ---------------------------------------------------------------- ways: a net of 0.15 m over the open floor. The matting and the pads are shut: who climbs goes on to them at the line's own gate */
const G = 0.15, NX = Math.round((X1 - X0) / G), NZ = Math.round((Z1 - Z0) / G), cells = new Uint8Array(NX * NZ), R = 0.24;
const shut = (x, z) => x < X0 + R || x > X1 - R || z < Z0 + R || z > Z1 - R || (x > 7 - R && z < EDGE + 0.12) || (x > 17.0 && z < PADZ + 0.1) || solids.some(b => b[2] < 1.7 && b[3] > 0.32 && x > b[0] - R && x < b[1] + R && z > b[4] - R && z < b[5] + R);
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) cells[j * NX + i] = shut(X0 + (i + 0.5) * G, Z0 + (j + 0.5) * G) ? 1 : 0;
export const open = (x, z) => !shut(x, z);
const cellOf = p => { let i = clamp(Math.floor((p[0] - X0) / G), 0, NX - 1), j = clamp(Math.floor((p[1] - Z0) / G), 0, NZ - 1); if (!cells[j * NX + i]) return j * NX + i; let b = -1, bd = 1e9; for (let q = Math.max(0, j - 7); q <= Math.min(NZ - 1, j + 7); q++) for (let k = Math.max(0, i - 7); k <= Math.min(NX - 1, i + 7); k++) if (!cells[q * NX + k]) { const d = Math.hypot(X0 + (k + 0.5) * G - p[0], Z0 + (q + 0.5) * G - p[1]); if (d < bd) { bd = d; b = q * NX + k; } } return b; };
const clearLine = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.07); for (let i = 1; i < n; i++) { const k = i / n, x = a[0] + (b[0] - a[0]) * k, z = a[1] + (b[1] - a[1]) * k; if (cells[clamp(Math.floor((z - Z0) / G), 0, NZ - 1) * NX + clamp(Math.floor((x - X0) / G), 0, NX - 1)]) return false; } return true; };
const ways = new Map();
// from a to b over the open floor: [[x, z], …], a and b with it
export function way(a, b) {
  const key = `${a[0].toFixed(2)},${a[1].toFixed(2)},${b[0].toFixed(2)},${b[1].toFixed(2)}`; let W = ways.get(key); if (W) return W; if (clearLine(a, b)) W = [a, b]; else {
    const s = cellOf(a), e = cellOf(b), g = new Float32Array(NX * NZ).fill(1e9), from = new Int32Array(NX * NZ).fill(-1), ex = e % NX, ez = (e / NX) | 0, Q = [[0, s]]; g[s] = 0; const push = q => { Q.push(q); let i = Q.length - 1; while (i) { const p = (i - 1) >> 1; if (Q[p][0] <= Q[i][0]) break; [Q[p], Q[i]] = [Q[i], Q[p]]; i = p; } }, pop = () => { const t = Q[0], l = Q.pop(); if (Q.length) { Q[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= Q.length) break; if (c + 1 < Q.length && Q[c + 1][0] < Q[c][0]) c++; if (Q[i][0] <= Q[c][0]) break; [Q[i], Q[c]] = [Q[c], Q[i]]; i = c; } } return t; };
    while (Q.length) { const [, c] = pop(); if (c === e) break; const x = c % NX, z = (c / NX) | 0; for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dz) continue; const i = x + dx, j = z + dz; if (i < 0 || j < 0 || i >= NX || j >= NZ) continue; const n = j * NX + i; if (cells[n] || (dx && dz && (cells[z * NX + i] || cells[j * NX + x]))) continue; const d = g[c] + (dx && dz ? 1.4142 : 1); if (d < g[n] - 1e-4) { g[n] = d; from[n] = c; push([d + Math.hypot(i - ex, j - ez), n]); } } }
    const P = []; for (let c = e; c >= 0; c = from[c]) P.push([X0 + (c % NX + 0.5) * G, Z0 + (((c / NX) | 0) + 0.5) * G]); P.reverse(); if (P.length < 2) W = [a, b]; else { P[0] = a; P[P.length - 1] = b; W = [a]; let i = 0; while (i < P.length - 1) { let j = P.length - 1; while (j > i + 1 && !clearLine(P[i], P[j])) j--; W.push(P[j]); i = j; } } } if (ways.size > 4000) ways.clear(); ways.set(key, W); return W;
}
// from the floor's edge to a line's foot, and back from where one came down
export const inTo = L => L.kind === 'rope' ? [L.gate, L.foot] : [L.gate, [17.5, 43.1], ...(L.id === 8 ? [L.strip] : L.id === 11 ? [L.strip] : [L.strip]), L.foot];
export const outOf = (L, at) => L.kind === 'rope' ? [at, L.gate] : [at, L.strip, [17.5, 43.1], L.gate];
