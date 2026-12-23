// WAYS THROUGH THE MAZE: a net of standing points over the arena's floor, its deck and its ramps, who can see whom from where, and the shortest way between any two. Pure numbers: made once from
// plan.js (about a tenth of a second, in slices) and kept for both builds of the floor.
import * as P from './plan.js';
export const EYE = 1.34, CHEST = 1.18, DUCK = 0.62;
const STEP = 0.95, R = 0.3, INF = 1e9;
const BLOCK = [...P.ARENA, ...P.PARTITIONS, P.PANE], NB = BLOCK.length, B = new Float64Array(NB * 6); BLOCK.forEach((b, i) => B.set(b, i * 6));
// the ray from a along d (length 1 = the whole segment) → how far it gets (1: nothing in the way)
export function cast(ax, ay, az, dx, dy, dz) {
  let best = 1; const ix = 1 / (dx || 1e-9), iy = 1 / (dy || 1e-9), iz = 1 / (dz || 1e-9);
  for (let i = 0; i < NB * 6; i += 6) {
    let a = (B[i] - ax) * ix, b = (B[i + 1] - ax) * ix, t0, t1; if (a > b) { t0 = b; t1 = a; } else { t0 = a; t1 = b; } if (t1 < 0 || t0 > best) continue;
    a = (B[i + 4] - az) * iz; b = (B[i + 5] - az) * iz; if (a > b) { const q = a; a = b; b = q; } if (a > t0) t0 = a; if (b < t1) t1 = b; if (t0 > t1 || t1 < 0 || t0 > best) continue;
    a = (B[i + 2] - ay) * iy; b = (B[i + 3] - ay) * iy; if (a > b) { const q = a; a = b; b = q; } if (a > t0) t0 = a; if (b < t1) t1 = b; if (t0 > t1 || t1 < 0 || t0 < 0) continue; if (t0 < best) best = t0;
  } return best;
}
export const sees = (ax, ay, az, bx, by, bz) => cast(ax, ay, az, bx - ax, by - ay, bz - az) >= 1;
// can a body walk straight from a to b on the level whose feet are at height y (all boxes fattened by R)?
export function clear(ax, az, bx, bz, y, r = R) {
  const dx = bx - ax, dz = bz - az, ix = 1 / (dx || 1e-9), iz = 1 / (dz || 1e-9);
  for (let i = 0; i < NB * 6; i += 6) { if (B[i + 3] < y + 0.25 || B[i + 2] > y + 1.7) continue; let a = (B[i] - r - ax) * ix, b = (B[i + 1] + r - ax) * ix; if (a > b) { const q = a; a = b; b = q; } let c = (B[i + 4] - r - az) * iz, d = (B[i + 5] + r - az) * iz; if (c > d) { const q = c; c = d; d = q; } if (Math.max(a, c, 0) <= Math.min(b, d, 1)) return false; } return true;
}
export const groundAt = (x, z, up) => { if (up) for (const r of P.RAMPS) if (x >= r.rect[0] && x <= r.rect[1] && z >= r.rect[2] && z <= r.rect[3]) return P.rampY(r, z); return up ? P.DECK : 0; };
let NAV = null, making = null;
export const nav = (breathe = async () => {}) => NAV ? Promise.resolve(NAV) : making ??= make(breathe).then(n => NAV = n);
async function make(breathe) {
  const N = [], E = [], add = (x, z, y, kind) => { N.push({ i: N.length, x, z, y, kind, near: 0 }); E.push([]); return N.length - 1; }, link = (a, b) => { const l = Math.hypot(N[a].x - N[b].x, N[a].z - N[b].z, N[a].y - N[b].y); E[a].push([b, l]); E[b].push([a, l]); };
  const onRamp = (x, z, m) => P.RAMPS.some(r => x > r.rect[0] - m && x < r.rect[1] + m && z > r.rect[2] - 0.05 && z < r.rect[3] + 0.05), key = (i, j) => i * 100 + j, G = new Map(), D = new Map();
  for (let i = 0; i < 26; i++) for (let j = 0; j < 27; j++) { const x = 0.95 + i * STEP, z = 14.4 + j * STEP; if (!P.inside(x, z, 0.42) || !P.inArena(x, z) || onRamp(x, z, 0.3)) continue; if (z < 20.6 && x > 10.4) continue; if (clear(x, z, x, z, 0, 0.36)) G.set(key(i, j), add(x, z, 0, 'floor')); }
  for (const [r0, r1, n, m] of [[P.DECKS[0], P.DECKS[0], 6, 6], [P.DECKS[1], P.DECKS[1], 7, 1], [P.DECKS[2], P.DECKS[2], 7, 1]]) for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const x = r0[0] + (i + 0.5) * (r1[1] - r0[0]) / n, z = r0[2] + (j + 0.5) * (r1[3] - r0[2]) / m; if (clear(x, z, x, z, P.DECK, 0.36)) D.set(D.size, add(x, z, P.DECK, 'deck')); }
  for (const [k, n] of G) for (const [a, b] of [[1, 0], [0, 1], [1, 1], [1, -1]]) { const m = G.get(k + a * 100 + b); if (m !== undefined && clear(N[n].x, N[n].z, N[m].x, N[m].z, 0)) link(n, m); }
  { const L = [...D.values()]; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = N[L[i]], b = N[L[j]]; if (Math.hypot(a.x - b.x, a.z - b.z) < 1.55 && clear(a.x, a.z, b.x, b.z, P.DECK)) link(L[i], L[j]); } }
  for (const r of P.RAMPS) { const x = (r.rect[0] + r.rect[1]) / 2, n = 6; let last = -1; for (let i = 0; i <= n; i++) { const up = r.y1 > r.y0, k = i / n, z = up ? r.rect[2] - 0.35 + k * (r.rect[3] - r.rect[2] + 0.65) : r.rect[3] + 0.35 - k * (r.rect[3] - r.rect[2] + 0.65), y = Math.max(0, Math.min(P.DECK, P.rampY(r, z))), q = add(x, z, y, i === 0 ? 'floor' : 'ramp'); if (last >= 0) link(last, q); else for (const g of G.values()) if (Math.hypot(N[g].x - x, N[g].z - z) < 1.5 && clear(N[g].x, N[g].z, x, z, 0)) link(g, q); last = q; } for (const d of D.values()) if (Math.hypot(N[d].x - N[last].x, N[d].z - N[last].z) < 1.5) link(last, d); }
  await breathe();
  // the piece everybody can reach; what is cut off is dropped
  const seen = new Set(), Q = [0]; { let best = null; for (const n of N) { if (seen.has(n.i)) continue; const s = [n.i], c = []; seen.add(n.i); while (s.length) { const a = s.pop(); c.push(a); for (const [b] of E[a]) if (!seen.has(b)) { seen.add(b); s.push(b); } } if (!best || c.length > best.length) best = c; } Q.length = 0; Q.push(...best.sort((a, b) => a - b)); }
  const map = new Map(Q.map((o, i) => [o, i])), n = Q.length, NN = Q.map((o, i) => ({ ...N[o], i })), EE = Q.map(o => E[o].filter(([b]) => map.has(b)).map(([b, l]) => [map.get(b), l])), next = new Uint16Array(n * n), dist = new Float32Array(n * n).fill(INF), vis = new Uint8Array(n * n);
  // the shortest ways: from every point to all others (a heap by buckets of 0.1 m)
  for (let s = 0; s < n; s++) { const o = s * n, bk = [[s]]; dist[o + s] = 0; next[o + s] = s; for (let k = 0; k < bk.length; k++) { const L = bk[k]; if (!L) continue; for (let q = 0; q < L.length; q++) { const a = L[q], d = dist[o + a]; if (Math.floor(d * 10) !== k) continue; for (const [b, l] of EE[a]) { const e = d + l; if (e < dist[o + b] - 1e-6) { dist[o + b] = e; next[o + b] = a; (bk[Math.floor(e * 10)] ??= []).push(b); } } } } if (s % 60 === 59) await breathe(); }   // next[s, b]: the point before b on the way from s, so read backwards it is the way from b to s
  for (let a = 0; a < n; a++) { for (let b = a + 1; b < n; b++) { const p = NN[a], q = NN[b], d = Math.hypot(p.x - q.x, p.z - q.z); if (d < 17 && sees(p.x, p.y + EYE, p.z, q.x, q.y + EYE - 0.1, q.z)) vis[a * n + b] = vis[b * n + a] = 1; } if (a % 40 === 39) await breathe(); }
  for (const p of NN) { p.open = 0; for (let b = 0; b < n; b++) p.open += vis[p.i * n + b]; p.low = false; for (const b of P.BARS) if (!p.y && p.x > b[0] - 0.75 && p.x < b[1] + 0.75 && p.z > b[2] - 0.75 && p.z < b[3] + 0.75) p.low = true; if (p.y === P.DECK) p.low = true; }
  const nearest = (x, z, y) => { let b = 0, m = INF; for (const p of NN) { const d = (p.x - x) ** 2 + (p.z - z) ** 2 + 9 * (p.y - y) ** 2; if (d < m) { m = d; b = p.i; } } return b; };
  const T = { n, nodes: NN, edges: EE, dist, vis, nearest,
    // the way from a to b as points [x, z, y], corners cut where a body can walk straight
    path(a, b, x = NN[a].x, z = NN[a].z, y = NN[a].y) { const L = [[x, z, y, NN[a].kind === 'ramp']]; let c = a; const ids = [a]; while (c !== b && ids.length < 200) { c = next[b * n + c]; ids.push(c); } let i = 0, px = x, pz = z; while (i < ids.length) { let j = i; const base = L[L.length - 1]; if (NN[ids[i]].kind !== 'ramp') for (let k = Math.min(ids.length - 1, i + 6); k > i; k--) { let flat = !base[3] && Math.abs(base[2] - NN[ids[k]].y) < 0.05; for (let m = i; m <= k && flat; m++) flat = NN[ids[m]].kind !== 'ramp' && Math.abs(NN[ids[m]].y - base[2]) < 0.05; if (flat && clear(px, pz, NN[ids[k]].x, NN[ids[k]].z, base[2])) { j = k; break; } } const q = NN[ids[j]]; if (Math.hypot(q.x - px, q.z - pz) > 0.02) { L.push([q.x, q.z, q.y, q.kind === 'ramp']); px = q.x; pz = q.z; } i = j + 1; } return L; } };
  const pick = f => NN.filter(f).map(p => p.i), dt = (p, b) => Math.hypot(p.x - P.BASES[b].target[0], p.z - P.BASES[b].target[2]);
  T.home = [0, 1].map(t => pick(p => { const r = P.BASES[t].rect; return !p.y && p.x > r[0] + 0.9 && p.x < r[1] - 0.6 && p.z > r[2] + 0.4 && p.z < r[3] - 0.8 && dt(p, t) > 1.4; }));
  T.assault = [0, 1].map(t => pick(p => { const q = P.BASES[t].target; return dt(p, t) < 8.5 && dt(p, t) > 2.6 && sees(p.x, p.y + EYE, p.z, q[0] + (t ? 0 : 0.2), q[1], q[2] - (t ? 0.2 : 0)); }));
  T.guard = [0, 1].map(t => pick(p => { const d = T.dist[p.i * n + T.nearest(...[P.BASES[t].out[0], P.BASES[t].out[1], 0])]; return d < 8 && p.open > 14 && p.open < 150; }));
  T.mid = pick(p => { const a = T.dist[p.i * n + T.home[0][0]], b = T.dist[p.i * n + T.home[1][0]]; return Math.abs(a - b) < 17 && p.open > 16; });
  return T;
}
