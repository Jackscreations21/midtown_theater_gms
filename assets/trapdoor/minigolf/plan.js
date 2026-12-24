// WHERE THINGS STAND AND WHERE PEOPLE WALK: the solid pieces of every hole's set and of the room, a grid of the free floor, the shortest way over it, the places to wait at each hole.
import { HOLES, BASE, holeAt } from './course.js';
export const OUT = [[24.4, 19.2], [50.2, 19.2], [50.2, 29.2], [34.2, 29.2], [34.2, 37.0], [24.4, 37.0]];
// boxes in a hole's own frame [x0, x1, y0, y1, z0, z1]; the sets are drawn to fill them
export const SET = {
  1: [[-0.12, 1.2, 0, 0.62, 0.36, 0.5], [-0.12, 1.2, 0, 0.62, 1.75, 1.89], [-0.14, 0, 0, 1.3, 0.36, 1.89]],
  2: [[1.5, 3.9, 0, 2.1, 0, 0.2], [1.65, 3.75, 0, 0.8, 0.2, 0.68]],
  3: [[1.5, 3.9, 0, 1.15, 0.2, 1.12]],
  4: [[0.3, 1.45, 0, 2.3, 1.5, 2.42], [1.8, 2.0, 0, 2.3, -0.16, -0.04]],
  5: [[1.57, 2.48, 0, 1.6, 0.88, 1.64], [3.38, 3.95, 0, 1.7, 2.02, 2.5], [3.38, 3.95, 0, 1.7, 0.02, 0.5]],
  6: [[0.35, 1.45, 0, 2.7, 0.02, 1.12]],
  7: [[-0.32, -0.06, 0, 2.2, 0.45, 2.05]],
  8: [[1.76, 2.04, 0, 1.75, 0, 0.85], [1.76, 2.04, 0, 1.75, 1.65, 2.5], [4.06, 4.3, 0, 1.6, 0.05, 2.45]],
  9: [[1.7, 3.8, 0, 1.6, 0.1, 1.06], [2.62, 2.88, 0, 1.5, 2.56, 2.7], [1.62, 1.88, 0, 1.5, 2.56, 2.7]],
  10: [[0.2, 1.85, 0, 1.9, 0.1, 1.02], [2.0, 2.26, 0, 2.5, 2.56, 2.74], [2.0, 2.26, 0, 2.5, 1.04, 1.24]],
  11: [[1.08, 1.5, 0, 2.0, 1.52, 2.0]],
  12: [[-0.14, -0.02, 0, 2.1, 1.75, 2.65], [1.27, 1.39, 0, 2.1, 1.75, 2.65]],
  13: [[0.5, 0.75, 0, 1.4, 2.37, 2.63]],
  14: [[-0.2, -0.08, 0, 2.2, 2.34, 2.46]],
  15: [[-0.16, -0.04, 0, 2.3, 1.3, 1.44], [1.29, 1.41, 0, 2.3, 1.3, 1.44]],
  16: [[-0.18, -0.04, 0, 1.0, 2.5, 3.06], [1.29, 1.43, 0, 1.0, 2.5, 3.06]],
  17: [[-0.18, -0.04, 0, 2.2, 3.36, 3.54], [1.44, 1.58, 0, 2.2, 3.36, 3.54], [-0.18, -0.04, 0, 2.2, 1.76, 1.94], [1.44, 1.58, 0, 2.2, 1.76, 1.94]],
  18: [[0.1, 2.2, 0, 2.3, -0.3, 0.02]],
};
// where nobody stands, though a ball may roll there: under what moves
export const KEEP = { 1: [0, 1.3, 0.5, 1.75], 2: [2.2, 2.5, 1.28, 2.5], 3: [1.9, 2.1, 1.28, 2.5], 4: [1.7, 2.1, 0, 1.2], 5: [1.5, 2.5, 0, 2.5], 6: [1.5, 1.7, 1.3, 2.5], 7: [2.6, 3.15, 0.1, 1.9], 8: [1.76, 2.8, 0.8, 1.7], 9: [1.65, 2.85, 1.28, 2.5], 10: [2.0, 2.25, 1.3, 2.5], 11: [1.05, 1.5, 1.3, 2.5], 12: [0, 1.25, 1.7, 2.7], 13: [0, 1.25, 1.98, 3.02], 14: [0, 1.25, 1.65, 3.15], 15: [0, 1.25, 1.94, 3.06], 16: [0, 1.25, 2.1, 3.45], 17: [0, 1.4, 1.75, 3.55], 18: [0.4, 1.9, 0.55, 1.95] };
export const DESK = { counter: [42.2, 45.2, 20.72, 21.22], staff: [43.7, 20.2], serve: i => [42.8 + 0.62 * i, 21.62], back: i => [37.35 + 0.56 * i, 20.02], shelf: [42.2, 45.5, 19.2, 19.52] };
export const SEATS = Array.from({ length: 5 }, (_, i) => ({ x: 34.92, z: 24.2 + 0.62 * i, y: 0.46, yaw: Math.PI / 2 }));
export const ROOM = [[42.2, 45.2, 0, 1.08, 20.72, 21.22], [42.2, 45.5, 0, 2.2, 19.2, 19.52], [37.72, 38.66, 0, 1.5, 19.2, 19.56], [34.44, 35.12, 0, 0.46, 23.9, 27.0]];
export const solids = ROOM.concat(HOLES.flatMap(h => SET[h.n].map(b => [b[0] + h.o[0], b[1] + h.o[0], b[2], b[3], b[4] + h.o[1], b[5] + h.o[1]])));

/* ---- the floor as a grid */
const S = 0.12, X0 = 24.4, Z0 = 19.2, W = 215, H = 149, FREE = new Uint8Array(W * H), COST = new Float32Array(W * H).fill(1), CX = i => X0 + (i % W + 0.5) * S, CZ = i => Z0 + (Math.floor(i / W) + 0.5) * S;
{ const PAD = 0.19; for (let i = 0; i < W * H; i++) { const x = CX(i), z = CZ(i), out = x < 24.68 || x > 49.95 || z < 19.45 || (x > 33.95 && z > 28.95) || z > 36.75; let ok = !out; if (ok) for (const b of solids) if (x > b[0] - PAD && x < b[1] + PAD && z > b[4] - PAD && z < b[5] + PAD) { ok = false; break; } if (ok) for (const h of HOLES) { const k = KEEP[h.n], a = x - h.o[0], c = z - h.o[1]; if (a > k[0] - 0.05 && a < k[1] + 0.05 && c > k[2] - 0.05 && c < k[3] + 0.05) { ok = false; break; } } FREE[i] = ok ? 1 : 0; COST[i] = holeAt(x, z) ? 2.2 : 1; } 
  // only what can be reached from the door
  const at = idx(40, 20.4), seen = new Uint8Array(W * H), Q = [at]; seen[at] = 1; while (Q.length) { const c = Q.pop(); for (const d of [1, -1, W, -W]) { const n = c + d; if (n >= 0 && n < W * H && FREE[n] && !seen[n]) { seen[n] = 1; Q.push(n); } } } for (let i = 0; i < W * H; i++) if (!seen[i]) FREE[i] = 0; }
export function idx(x, z) { const i = Math.max(0, Math.min(W - 1, Math.floor((x - X0) / S))), j = Math.max(0, Math.min(H - 1, Math.floor((z - Z0) / S))); return i + j * W; }
export const free = (x, z) => FREE[idx(x, z)] === 1;
// the free place nearest to (x, z), given a wish to be near (px, pz) too
export function near(x, z, max = 1.6) { if (free(x, z)) return [x, z]; let b = null, bd = 1e9; const n = Math.ceil(max / S), c = idx(x, z), ci = c % W, cj = Math.floor(c / W); for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const a = ci + i, e = cj + j; if (a < 0 || e < 0 || a >= W || e >= H) continue; const k = a + e * W; if (!FREE[k]) continue; const d = Math.hypot(CX(k) - x, CZ(k) - z); if (d < bd) { bd = d; b = k; } } return b === null ? null : [CX(b), CZ(b)]; }
const g = new Float32Array(W * H), from = new Int32Array(W * H), mark = new Int32Array(W * H); let gen = 0;
const clear = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d / 0.05); let on = 0; for (let i = 0; i <= n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, z = a[1] + (b[1] - a[1]) * i / n, c = idx(x, z); if (!FREE[c]) return false; if (COST[c] > 1) on++; } return on * d / Math.max(1, n) < 0.9 || d < 1.6; };
// the way from a to b, round things: [[x, z] …]
export function path(a, b) {
  if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.03) return [a, b]; if (clear(a, b)) return [a, b]; const s = idx(...(near(...a) || a)), e = idx(...(near(...b) || b)), ei = e % W, ej = Math.floor(e / W), hp = [], hk = []; gen++;
  const push = (k, f) => { let i = hp.length; hp.push(k); hk.push(f); while (i) { const p = (i - 1) >> 1; if (hk[p] <= f) break; hp[i] = hp[p]; hk[i] = hk[p]; i = p; } hp[i] = k; hk[i] = f; }, pop = () => { const r = hp[0], k = hp.pop(), f = hk.pop(), n = hp.length; if (n) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && hk[c + 1] < hk[c]) c++; if (hk[c] >= f) break; hp[i] = hp[c]; hk[i] = hk[c]; i = c; } hp[i] = k; hk[i] = f; } return r; };
  mark[s] = gen; g[s] = 0; from[s] = -1; push(s, 0); const done = new Set(); while (hp.length) { const c = pop(); if (c === e) break; if (done.has(c)) continue; done.add(c); const i = c % W, j = Math.floor(c / W); for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { if (!di && !dj) continue; const a2 = i + di, b2 = j + dj; if (a2 < 0 || b2 < 0 || a2 >= W || b2 >= H) continue; const n = a2 + b2 * W; if (!FREE[n] || (di && dj && (!FREE[i + di + j * W] || !FREE[i + (j + dj) * W]))) continue; const q = g[c] + S * (di && dj ? 1.414 : 1) * COST[n]; if (mark[n] !== gen || q < g[n] - 1e-6) { mark[n] = gen; g[n] = q; from[n] = c; push(n, q + S * Math.hypot(a2 - ei, b2 - ej)); } } }
  if (mark[e] !== gen) return [a, b]; const L = []; for (let c = e; c >= 0; c = from[c]) L.push([CX(c), CZ(c)]); L.reverse(); L[0] = a; L.push(b); const o = [L[0]]; let i = 0; while (i < L.length - 1) { let j = Math.min(L.length - 1, i + 60); while (j > i + 1 && !clear(L[i], L[j])) j--; o.push(L[j]); i = j; } return o;
}
export const len = p => { let s = 0; for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; };
export function along(p, d) { let i = 1; for (; i < p.length; i++) { const l = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (d <= l || i === p.length - 1) { const k = l > 1e-9 ? Math.min(1, d / l) : 1; return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * k, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * k, i]; } d -= l; } return [p[0][0], p[0][1], 1]; }
// places to wait, off the turf, each with room round it: `n` of them by p, none within `least` of it (whoever is putting there needs the room)
export const APART = 0.55;
function spots(h, p, others, n, least) { const L = [], [px, pz] = [h.o[0] + p[0], h.o[1] + p[1]], c = []; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = i + j * W; if (!FREE[k] || COST[k] > 1) continue; const x = CX(k), z = CZ(k), d = Math.hypot(x - px, z - pz); if (d < least || d > 4.6) continue; const b = h.box, m = Math.max(b[0] + h.o[0] - x, x - b[1] - h.o[0], b[2] + h.o[1] - z, z - b[3] - h.o[1]); c.push([d + (m > 0.75 ? 1.5 : 0) + (m > 1.1 ? 2 : 0), x, z]); } c.sort((a, b) => a[0] - b[0]); for (const [, x, z] of c) if (L.concat(others).every(q => Math.hypot(q[0] - x, q[1] - z) > 0.62)) { L.push([x, z]); if (L.length === n) break; } return L; }
for (const h of HOLES) { h.teeSpots = spots(h, h.tee, [], 4, 1.08); h.cupSpots = spots(h, h.cup, h.teeSpots, 4, 0.9); h.spots = [...h.teeSpots, ...h.cupSpots, ...spots(h, h.cup, [...h.teeSpots, ...h.cupSpots], 5, 0.9)]; h.spots.push(...spots(h, h.tee, h.spots, 4, 1.08)); }
// where to stand to a ball at (x, z) of hole h to strike it along `a`: side on with the hole at the left hand (the putting clip swings that way), the other side only if there is no floor there → { at, yaw, side }
export function stance(h, x, z, a) { const wx = h.o[0] + x, wz = h.o[1] + z, D = 0.5; let best = null, bd = 1e9; for (const s of [-1, 1]) { const px = wx - Math.cos(a) * D * s, pz = wz + Math.sin(a) * D * s, q = near(px, pz); if (!q) continue; const d = Math.hypot(q[0] - px, q[1] - pz) + (s > 0 ? 0.6 : 0); if (d < bd) { bd = d; best = { at: q, side: s, off: d }; } } if (!best) best = { at: [wx, wz], side: 1, off: 9 }; best.yaw = Math.atan2(wx - best.at[0], wz - best.at[1]); return best; }
export { BASE, W as GW, H as GH, FREE, COST };
