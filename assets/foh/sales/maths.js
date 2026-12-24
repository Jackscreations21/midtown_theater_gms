// Small things the rest share: the game's own hashes and random numbers, the two lobbies' frames, a way over a grid of floor. Pure.
export function seedOf(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// the Van Wezel's side foyers (midtown.html, vwfFrame: side −1 house right, +1 house left its mirror about x 77)
export function mirrorOf(side) {
  const o = [77 + side * (77 - 67.34), -2.0], al = [-side * 0.531, 0.847], out = [side * 0.847, 0.531];
  return { toW: (a, d) => [o[0] + al[0] * a + out[0] * d, o[1] + al[1] * a + out[1] * d], toP: (x, z) => { const u = x - o[0], v = z - o[1]; return [u * al[0] + v * al[1], u * out[0] + v * out[1]]; }, dir: (a, d) => [al[0] * a + out[0] * d, al[1] * a + out[1] * d], y: 0.875, mirrored: side < 0 };
}
export function turnOf(at, th, floor) {
  const c = Math.cos(th), s = Math.sin(th);
  return { toW: (x, z) => [at[0] + c * x + s * z, at[2] - s * x + c * z], toP: (X, Z) => { const u = X - at[0], v = Z - at[2]; return [c * u - s * v, s * u + c * v]; }, dir: (x, z) => [c * x + s * z, -s * x + c * z], y: at[1] + floor };
}

/* ---- A FLOOR as cells: G = { x0, z0, cell, nx, nz, open: Uint8Array } (lobbies.json, measured in the page). block(x, z, r) shuts a disc. */
export function unpack(L) { const open = new Uint8Array(L.nx * L.nz); for (let i = 0, k = 0, v = 0; k < L.runs.length; k++, v ^= 1) for (let n = L.runs[k]; n > 0; n--) open[i++] = v; return { x0: L.x0, z0: L.z0, cell: L.cell, nx: L.nx, nz: L.nz, open }; }
export const copyGrid = G => ({ ...G, open: G.open.slice(), cost: G.cost && G.cost.slice() });
// somebody is standing at (x, z): a way may squeeze by, and goes round if it can (cost: how much longer a cell counts)
export function crowd(G, x, z, r = 0.46) { G.cost ??= new Uint8Array(G.nx * G.nz).fill(1); const R = Math.ceil(r / G.cell), i0 = Math.round((x - G.x0) / G.cell), j0 = Math.round((z - G.z0) / G.cell); for (let j = j0 - R; j <= j0 + R; j++) for (let i = i0 - R; i <= i0 + R; i++) if (i >= 0 && j >= 0 && i < G.nx && j < G.nz) { const d = Math.hypot(G.x0 + i * G.cell - x, G.z0 + j * G.cell - z); if (d < r) G.cost[j * G.nx + i] = Math.max(G.cost[j * G.nx + i], d < 0.24 ? 30 : 8); } }
export function shutDisc(G, x, z, r) { const R = Math.ceil(r / G.cell), i0 = Math.round((x - G.x0) / G.cell), j0 = Math.round((z - G.z0) / G.cell); for (let j = j0 - R; j <= j0 + R; j++) for (let i = i0 - R; i <= i0 + R; i++) if (i >= 0 && j >= 0 && i < G.nx && j < G.nz && Math.hypot(G.x0 + i * G.cell - x, G.z0 + j * G.cell - z) < r) G.open[j * G.nx + i] = 0; }
export function shutRect(G, r, g) { for (let j = 0; j < G.nz; j++) { const z = G.z0 + j * G.cell; if (z < r[1] - g || z > r[3] + g) continue; for (let i = 0; i < G.nx; i++) { const x = G.x0 + i * G.cell; if (x > r[0] - g && x < r[2] + g) G.open[j * G.nx + i] = 0; } } }
export const isOpen = (G, x, z) => { const i = Math.round((x - G.x0) / G.cell), j = Math.round((z - G.z0) / G.cell); return i >= 0 && j >= 0 && i < G.nx && j < G.nz && G.open[j * G.nx + i] === 1; };
export function near(G, x, z, m = 1.2) { const i0 = Math.round((x - G.x0) / G.cell), j0 = Math.round((z - G.z0) / G.cell), R = Math.ceil(m / G.cell); let b = -1, bd = Infinity; for (let j = j0 - R; j <= j0 + R; j++) for (let i = i0 - R; i <= i0 + R; i++) { if (i < 0 || j < 0 || i >= G.nx || j >= G.nz || !G.open[j * G.nx + i]) continue; const d = (i - i0) ** 2 + (j - j0) ** 2; if (d < bd) { bd = d; b = j * G.nx + i; } } return b; }
// every open cell's shortest way to (x, z)
const N8 = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]];
let HK = new Float32Array(0), HV = new Int32Array(0);
export function field(G, x, z) {
  const n = G.nx * G.nz, d = new Float32Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1), src = near(G, x, z), hk = HK.length < n * 4 ? (HK = new Float32Array(n * 4)) : HK, hv = HV.length < n * 4 ? (HV = new Int32Array(n * 4)) : HV; let hn = 0; if (src < 0) return { G, d, prev, src };
  const push = (k, v) => { let i = hn++; while (i > 0) { const p = (i - 1) >> 1; if (hk[p] <= k) break; hk[i] = hk[p]; hv[i] = hv[p]; i = p; } hk[i] = k; hv[i] = v; };
  const pop = () => { const v = hv[0], k = hk[--hn], w = hv[hn], m = hn; if (m) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= m) break; if (c + 1 < m && hk[c + 1] < hk[c]) c++; if (hk[c] >= k) break; hk[i] = hk[c]; hv[i] = hv[c]; i = c; } hk[i] = k; hv[i] = w; } return v; };
  d[src] = 0; push(0, src); while (hn) { const c = pop(), i = c % G.nx, j = (c - i) / G.nx, dc = d[c]; for (const [a, b, w] of N8) { const u = i + a, v = j + b; if (u < 0 || v < 0 || u >= G.nx || v >= G.nz) continue; const q = v * G.nx + u; if (!G.open[q] || (a && b && (!G.open[j * G.nx + u] || !G.open[v * G.nx + i]))) continue; const e = dc + w * (G.cost ? G.cost[q] : 1); if (e < d[q] - 1e-5) { d[q] = e; prev[q] = c; push(e, q); } } }
  return { G, d, prev, src };
}
const xz = (G, c) => [G.x0 + (c % G.nx) * G.cell, G.z0 + Math.floor(c / G.nx) * G.cell];
export function clearLine(G, a, b) { const C = G.cost; const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (G.cell * 0.5))); for (let k = 0; k <= n; k++) { const i = Math.round((a[0] + (b[0] - a[0]) * k / n - G.x0) / G.cell), j = Math.round((a[1] + (b[1] - a[1]) * k / n - G.z0) / G.cell); if (i < 0 || j < 0 || i >= G.nx || j >= G.nz || !G.open[j * G.nx + i] || (C && C[j * G.nx + i] > 1)) return false; } return true; }
// from (x, z) to the field's own point, pulled straight: [[x, z], …] or null
export function walkTo(F, x, z) {
  const G = F.G; let c = near(G, x, z); if (c < 0 || !(F.d[c] < Infinity)) return null; const cells = []; for (let q = c, k = 0; q >= 0 && k < 1e5; q = F.prev[q], k++) cells.push(xz(G, q));
  const out = [[x, z]]; let a = 0; if (Math.hypot(cells[0][0] - x, cells[0][1] - z) > G.cell) out.push(cells[0]);
  while (a < cells.length - 1) { let lo = a + 1, step = 2; while (a + step < cells.length && clearLine(G, cells[a], cells[a + step])) { lo = a + step; step *= 2; } let hi = Math.min(cells.length - 1, a + step); while (hi > lo + 1) { const m = (lo + hi) >> 1; if (clearLine(G, cells[a], cells[m])) lo = m; else hi = m; } if (hi > lo && clearLine(G, cells[a], cells[hi])) lo = hi; out.push(cells[lo]); a = lo; }
  return out;
}
export const lenOf = p => { let n = 0; for (let i = 1; i < p.length; i++) n += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return n; };
