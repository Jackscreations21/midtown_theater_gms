// THE RE-RIG: what is moved to turn one layout into another (plastic barriers, kerbs, tyre stacks, arrow boards), where each thing stands on each layout, and the crew's work of a changeover, second by
// second. Every thing is the same thing all day: barrier 57 has a place on A, on B and on C (or in the store, stacked two high, when a layout needs fewer). No three.js.
import * as P from './plan.js'; import { ITEMS as DATA, PLANS, PADS, COUNTS } from './rigdata.js';
const { clamp, lerp, turn } = P; export { COUNTS };
export const KINDS = ['block', 'kerb', 'tyre', 'board'], TOWER = [34.3, 82.7], FIX = [[TOWER[0], TOWER[1], 1.5], ...[[-5.9, 60.9], [-5.9, 86.35], [12.4, 86.45], [24.7, 86.45], [51.6, 60.3], [51.6, 86.35]].map(p => [...p, 0.35])], MASTS = FIX.slice(1).map(p => [p[0], p[1]]), CROSS = 25.4;
// how far a point is from a layout's road, where that is up in the yard
export const roadAt = (T, x, z) => { let b = 1e9; for (let i = 0; i < T.N; i++) { if (T.y[i] < -0.9) continue; const dx = x - T.x[i], dz = z - T.z[i], q = dx * dx + dz * dz; if (q < b) b = q; } return Math.sqrt(b); };
/* ---- who stands where: ITEMS[kind][i] = { c, A, B, C }, each { x, z, a, y, store } (worked out by tests/make-rigs.mjs) */
export const ITEMS = Object.fromEntries(KINDS.map(k => [k, DATA[k].map(d => { const at = i => ({ x: d[i] / 100, z: d[i + 1] / 100, a: d[i + 2] / 100, y: d[i + 3] / 100, store: !!d[i + 4] }); return { c: d[0], A: at(1), B: at(6), C: at(11) }; })]));
// what stands on a layout, as boxes for a walker: blocks and tyres that are out on the ground
export const boxesOf = id => { const o = []; for (const it of ITEMS.block) { const p = it[id]; if (p.y > 0.1 || p.y < -1) continue; const s = Math.abs(Math.sin(p.a)), c = Math.abs(Math.cos(p.a)), hx = 0.17 * c + 0.5 * s, hz = 0.17 * s + 0.5 * c; o.push([p.x - hx, p.x + hx, 0, p.store ? 1.1 : 0.56, p.z - hz, p.z + hz]); } return o; };
/* ---- a changeover: the loads worked out by tests/make-rigs.mjs, every trip round what is standing at that moment, hung on the crew's own lines. crew: up to five Lines free about t0
   → { from, to, t0, t1, batches: [{ L: [{ kind, i }], c, a0, a1, b0, b1, A, B, … }], moves: { kind: Map(i → { b, m }) }, count } */
const LOAD = 0.55, pairs = (F, k = 100) => { const o = []; for (let i = 0; i < F.length; i += 2) o.push([F[i] / k, F[i + 1] / k]); return o; }, lay = P2 => { const cum = [0]; for (let i = 1; i < P2.length; i++) cum.push(cum[i - 1] + Math.hypot(P2[i][0] - P2[i - 1][0], P2[i][1] - P2[i - 1][1])); return { P: P2, cum, L: cum[cum.length - 1] }; };
const along = (W, l, o) => { let i = 1; while (i < W.cum.length - 1 && W.cum[i] < l) i++; if (W.P.length < 2) { o.x = W.P[0][0]; o.z = W.P[0][1]; return o; } const k = clamp((l - W.cum[i - 1]) / (W.cum[i] - W.cum[i - 1] || 1), 0, 1), a = W.P[i - 1], b = W.P[i]; o.x = lerp(a[0], b[0], k); o.z = lerp(a[1], b[1], k); if (W.L > 0.05) o.yaw = Math.atan2(b[0] - a[0], b[1] - a[1]); return o; };
export const padWay = (p, pad) => p[1] > 57.4 && Math.abs(p[0] - pad[0]) < 14 ? [pad] : [[p[0], P.Z.walk], [25.4 + (pad[0] - 25.4) * 0.12, P.Z.walk], [25.6 + (pad[0] - 25.6) * 0.12, 54.4], [25.4, 57.4], pad];
export function changeover(from, to, t0, crew) {
  const hands = crew.length > 6 ? 7 : 5, D = PLANS[from + to + hands], plan = { from, to, t0, count: D.n, batches: [], moves: Object.fromEntries(KINDS.map(k => [k, new Map()])) };
  // everybody to the pit lane by the gap in the wall; the work starts when the last is there. 
  crew.forEach((c, i) => { if (c.t < t0) c.be('stand', t0); c.go(padWay(c.p, PADS[i]), 1.7); }); const T = Math.max(...crew.map(c => c.t)) + 1; plan.go = T;
  D.loads.forEach((d, bi) => { const s = v => T + v / 10, b = { id: bi, c: d[0], s: s(d[1]), a0: s(d[2]), a1: s(d[3]), b0: s(d[4]), b1: s(d[5]), A: lay(pairs(d[6])), B: lay(pairs(d[7])), n: d[8].length }; b.L = d[8].map((v, j) => ({ kind: KINDS[Math.floor(v / 1000)], i: v % 1000, j, to: d[9][j], off: d[10][j] })); const e = along(b.B, 0, { yaw: 0 }); b.yaw = e.yaw || 0; for (const m of b.L) plan.moves[m.kind].set(m.i, { b, m }); plan.batches.push(b); });
  // the trolley goes where the way goes and its pusher a metre behind, on the same way
  crew.forEach((c, i) => { const mine = plan.batches.filter(b => b.c === i).sort((x, y) => x.a0 - y.a0); for (const b of mine) { if (c.t < b.s) c.be('stand', b.s); if (b.A.L > 0.05) c.go(b.A.P.slice(1), Math.max(0.4, b.A.L / Math.max(0.3, b.a0 - c.t))); c.t = b.a0; c.be('crouch', b.a1, b.yaw); if (b.B.L > 0.05) c.go(b.B.P.slice(1), Math.max(0.2, b.B.L / Math.max(0.3, b.b0 - b.a1)), 'push', { trolley: true }); c.t = b.b0; c.be('crouch', b.b1); } const h = D.homes[i]; c.go(pairs(h[1]).slice(1), 1.7); });
  plan.t1 = T + D.end / 10; plan.home = Math.max(...crew.map(c => c.t)); return plan;
}
// the trolley of a load at second t: a metre in front of whoever pushes it, along the way
const TR = 1.05; function trolley(b, t, o) { const k = clamp((t - b.a1) / Math.max(0.1, b.b0 - b.a1), 0, 1), l = k * b.B.L; o.yaw = b.yaw; along(b.B, l, o); o.x += Math.sin(o.yaw) * TR; o.z += Math.cos(o.yaw) * TR; o.a = o.yaw; return o; }
// where thing i of a kind is at second t (things of a kind and colour are alike: when all is done thing i may stand where thing j belongs, and nobody can tell) of a changeover → out { x, z, a, y }
export function itemAt(plan, kind, i, t, o) { const mv = plan.moves[kind].get(i), P0 = ITEMS[kind][i][plan.from], set = p => { o.x = p.x; o.z = p.z; o.a = p.a; o.y = p.y; return o; }; if (!mv) return set(P0); const { b, m } = mv, P1 = ITEMS[kind][m.to][plan.to], up = b.a0 + m.j * LOAD, dn = b.b0 + m.off * LOAD; if (t <= up) return set(P0); if (t >= dn + 1.1) return set(P1);
  trolley(b, t, tr); const row = m.j % 5, lay2 = Math.floor(m.j / 5), u = (row - 2) * 0.2; sO.x = tr.x + Math.cos(tr.a) * u; sO.z = tr.z - Math.sin(tr.a) * u; sO.y = 0.24 + lay2 * (kind === 'block' ? 0.3 : 0.2); sO.a = tr.a; const mix = (A, B, k) => { k = P.ease(k); o.x = lerp(A.x, B.x, k); o.z = lerp(A.z, B.z, k); o.y = lerp(A.y, B.y, k) + 0.35 * Math.sin(Math.PI * k); o.a = A.a + turn(B.a - A.a) * k; }; if (t < up + 1.1) mix(P0, sO, (t - up) / 1.1); else if (t > dn) mix(sO, P1, (t - dn) / 1.1); else set(sO); return o; }
const sO = {}, tr = {};
// the trolleys about at second t: [{ x, z, a }]
export function trolleys(plan, t, out = []) { out.length = 0; for (const b of plan.batches) { if (t < b.a0 - 0.5 || t > b.b1 + 0.3) continue; out.push(trolley(b, t, {})); } return out; }
// the doors of the underground run at second t of a changeover: 1 open
export const portalOf = (plan, t) => plan.to === 'C' ? P.ease((t - plan.t1 + 25) / 14) : plan.from === 'C' ? 1 - P.ease((t - plan.t0 - 4) / 14) : 0;
