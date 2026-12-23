// THE STAFF'S WAYS: every level of the building as a grid a person can stand on, made of its walls and furniture, and the shortest clear way between any
// two places. The building's frame (assets/trapdoor/plan.js); a level is its number, 0 underground to 4. No three.js, no clock.
const C = 0.25, X0 = 0, Z0 = -0.5, NX = 204, NZ = 160, BODY = 0.21;
export const inPoly = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
const at = (x, z) => { const i = Math.floor((x - X0) / C), j = Math.floor((z - Z0) / C); return i < 0 || j < 0 || i >= NX || j >= NZ ? -1 : j * NX + i; }, mid = k => [X0 + (k % NX + 0.5) * C, Z0 + (Math.floor(k / NX) + 0.5) * C];
// levels: [{ y, boxes: [[x0, x1, y0, y1, z0, z1] over that level's floor], walk: [{ rect, y0, y1, axis }], shut: [[x0, x1, z0, z1]] never entered, front: z of the street wall at x }]
export class Nav {
  constructor(levels) { this.L = levels.map(l => this.grid(l)); this.memo = new Map(); this.H = new Float64Array(NX * NZ); this.G = new Float64Array(NX * NZ); this.F = new Int32Array(NX * NZ); this.V = new Int32Array(NX * NZ); this.done = new Int32Array(NX * NZ); this.tag = 0; this.heap = []; }
  grid(l) {
    // clear: metres from the middle of a cell to the nearest thing a body meets there (up to a metre)
    const g = { ...l, clear: new Float32Array(NX * NZ).fill(1), extra: new Float32Array(NX * NZ) }, near = (x0, x1, z0, z1, k = 1) => { for (let j = Math.max(0, Math.floor((z0 - k - Z0) / C)); j <= Math.min(NZ - 1, Math.floor((z1 + k - Z0) / C)); j++) for (let i = Math.max(0, Math.floor((x0 - k - X0) / C)); i <= Math.min(NX - 1, Math.floor((x1 + k - X0) / C)); i++) { const x = X0 + (i + 0.5) * C, z = Z0 + (j + 0.5) * C, dx = Math.max(x0 - x, 0, x - x1), dz = Math.max(z0 - z, 0, z - z1), d = dx || dz ? Math.hypot(dx, dz) : -0.1; if (d < g.clear[j * NX + i]) g.clear[j * NX + i] = d; } };
    for (const b of l.boxes) { const y = this.ground(l, (b[0] + b[1]) / 2, (b[4] + b[5]) / 2); if (b[2] < y + 1.6 && b[3] > y + 0.32) near(b[0], b[1], b[4], b[5]); } for (const s of l.shut || []) near(...s, 0.3); for (const w of l.walk || []) if (Math.max(w.y0, w.y1) > 0.6) near(...w.rect, 0.2);
    for (let i = 0; i < NX; i++) { const x = X0 + (i + 0.5) * C, zf = l.front(x); for (let j = 0; j < NZ; j++) { const d = Z0 + (j + 0.5) * C - zf; if (d < g.clear[j * NX + i]) g.clear[j * NX + i] = d; } } return g;
  }
  ground(l, x, z) { let y = 0; for (const w of l.walk || []) { const [a, b, c, d] = w.rect; if (x < a || x > b || z < c || z > d) continue; const h = w.y0 === w.y1 ? w.y0 : w.axis === 'x' ? w.y0 + (w.y1 - w.y0) * (x - a) / (b - a) : w.y0 + (w.y1 - w.y0) * (z - c) / (d - c); if (h > y && h < 0.6) y = h; } return y; }
  y(lv, x, z) { const l = this.L[lv]; return l.y + this.ground(l, x, z); }
  // places where somebody stands all day: others go round them
  keepOff(lv, x, z, r = 0.55) { const g = this.L[lv]; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const k = at(x + i * C, z + j * C); if (k >= 0) { const [a, b] = mid(k); if (Math.hypot(a - x, b - z) < r) g.extra[k] = Math.max(g.extra[k], 5); } } }
  free(lv, x, z, r = BODY) { const k = at(x, z); return k >= 0 && this.L[lv].clear[k] > r; }
  // as new: a day's plan must not depend on the days planned before it
  fresh() { this.memo.clear(); for (const g of this.L) g.extra.fill(0); return this; }
  // the nearest place to stand, [x, z] itself when it is one → null when there is none within `far`
  snap(lv, x, z, far = 2, r = BODY) { if (this.free(lv, x, z, r)) return [x, z]; let b = null, d = far; const n = Math.ceil(far / C); for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const k = at(x + i * C, z + j * C); if (k < 0 || this.L[lv].clear[k] <= r) continue; const p = mid(k), q = Math.hypot(p[0] - x, p[1] - z); if (q < d) { d = q; b = p; } } return b; }
  cost(lv, k) { const g = this.L[lv], c = g.clear[k]; return 1 + (c < 0.42 ? 1.6 * (0.42 - c) / 0.2 : 0) + g.extra[k]; }
  // a straight line a body can walk: what it costs, or Infinity
  line(lv, a, b) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / (C * 0.5))); let s = 0; for (let i = 0; i <= n; i++) { const k = at(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n); if (k < 0 || this.L[lv].clear[k] <= BODY + 0.05) return Infinity; s += this.cost(lv, k); } return s / (n + 1) * L; }
  // [x, z] to [x, z] on a level → [[x, z] …] both ends in it, or null
  route(lv, a, b) {
    const key = `${lv}|${a[0].toFixed(1)},${a[1].toFixed(1)}|${b[0].toFixed(1)},${b[1].toFixed(1)}`, m = this.memo.get(key); if (m !== undefined) return m && [a, ...m, b]; const w = this.find(lv, a, b); this.memo.set(key, w && w.slice(1, -1)); return w;
  }
  find(lv, a, b) {
    if (this.line(lv, a, b) < Math.hypot(b[0] - a[0], b[1] - a[1]) * 1.25 + 0.05) return [a, b]; const s = at(...(this.snap(lv, ...a, 1.2) || a)), e = at(...(this.snap(lv, ...b, 1.2) || b)); if (s < 0 || e < 0) return null; const { G, F, V, heap, H, done } = this, tag = ++this.tag, g = this.L[lv], ex = e % NX, ez = Math.floor(e / NX), h = k => { const dx = Math.abs(k % NX - ex), dz = Math.abs(Math.floor(k / NX) - ez); return (Math.max(dx, dz) + 0.414 * Math.min(dx, dz)) * C; };
    // (the heap may hold a cell twice: each entry carries its own figure)
    const K = this.K ??= []; let n = 0; const push = (k, f) => { let i = n++; while (i) { const p = (i - 1) >> 1; if (K[p] <= f) break; heap[i] = heap[p]; K[i] = K[p]; i = p; } heap[i] = k; K[i] = f; }, pop = () => { const r = heap[0], k = heap[--n], f = K[n]; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && K[c + 1] < K[c]) c++; if (K[c] >= f) break; heap[i] = heap[c]; K[i] = K[c]; i = c; } heap[i] = k; K[i] = f; return r; };
    G[s] = 0; F[s] = -1; V[s] = tag; push(s, h(s)); let ok = false;
    while (n) { const c = pop(); if (done[c] === tag) continue; done[c] = tag; if (c === e) { ok = true; break; } const ci = c % NX, cj = Math.floor(c / NX); for (let q = 0; q < 8; q++) { const di = [1, -1, 0, 0, 1, 1, -1, -1][q], dj = [0, 0, 1, -1, 1, -1, 1, -1][q], i = ci + di, j = cj + dj; if (i < 0 || j < 0 || i >= NX || j >= NZ) continue; const k = j * NX + i; if (done[k] === tag || g.clear[k] <= BODY) continue; if (q > 3 && (g.clear[cj * NX + i] <= BODY || g.clear[j * NX + ci] <= BODY)) continue; const v = G[c] + (q > 3 ? 1.414 : 1) * C * (this.cost(lv, c) + this.cost(lv, k)) / 2; if (V[k] === tag && v >= G[k]) continue; V[k] = tag; G[k] = v; F[k] = c; push(k, v + h(k)); } }
    if (!ok) return null; const P = []; for (let k = e; k >= 0; k = F[k]) P.unshift(k); const W = P.map(mid); W[0] = a; W[W.length - 1] = b;
    // drawn tight: a straight line wherever it costs no more than the way it replaces
    const cum = [0]; for (let i = 1; i < W.length; i++) cum.push(cum[i - 1] + Math.min(this.line(lv, W[i - 1], W[i]), 40)); const out = [a]; let i = 0; while (i < W.length - 1) { let j = Math.min(W.length - 1, i + 90); while (j > i + 1 && this.line(lv, W[i], W[j]) > (cum[j] - cum[i]) * 1.03 + 0.02) j--; out.push(W[j]); i = j; } return out;
  }
  // everywhere that can be walked to from a place, as [x, z] a step of `gap` cells apart
  reach(lv, from, gap = 14) { const s = at(...(this.snap(lv, ...from) || from)), seen = new Uint8Array(NX * NZ), Q = [s], g = this.L[lv], out = []; seen[s] = 1; while (Q.length) { const c = Q.pop(), i = c % NX, j = Math.floor(c / NX); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= NX || y >= NZ) continue; const k = y * NX + x; if (!seen[k] && g.clear[k] > BODY) { seen[k] = 1; Q.push(k); } } } for (let j = gap >> 1; j < NZ; j += gap) for (let i = gap >> 1; i < NX; i += gap) { let b = -1, d = 9; const m = gap >> 1; for (let y = -m; y < m; y++) for (let x = -m; x < m; x++) { const p = i + x, q = j + y, k = q * NX + p; if (p < 0 || q < 0 || p >= NX || q >= NZ || !seen[k] || g.clear[k] < 0.4) continue; const e = Math.abs(x) + Math.abs(y); if (b < 0 || e < d) { d = e; b = k; } } if (b >= 0) out.push(mid(b)); } return out; }
}
export const len = p => { let s = 0; for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; };
