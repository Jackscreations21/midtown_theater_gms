// A MATCH'S PEOPLE, FROM THE DOOR TO THE DOOR: in at the foyer, the briefing, a vest and a phaser off the rack, through the gate to the base, the match (match.js), back, vest off, the scores on the wall,
// out. A SLOT is one match with everybody in it; each person's afternoon is a list of walks and stands worked out once, looked up by the clock. No three.js. Seconds after midnight.
import * as P from './plan.js'; import { Match, rng } from './match.js';
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }, H = Math.PI / 2, EN = [23.0, 17.8];
const len = L => { let n = 0; for (let i = 1; i < L.length; i++) n += Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]); return n; };
const spread = q => [(q % 3 - 1) * 0.16, ((q * 2) % 5 - 2) * 0.13];
// from the foyer or the briefing to a peg, from a peg to its gate, and home again
const round = (team, k, from) => { const z = P.pegZ(k), peg = P.pegAt(team, k); if (team) return [[15.75, from], [15.75, z], peg]; return z < 14.9 ? [[15.6, from], [15.5, 11.9], [13.4, 11.75], [12.4, 12.2], [12.4, z], peg] : [[15.6, from], [15.6, 18.1], [12.5, 18.1], [12.4, z], peg]; };
const toGate = (team, k) => team ? [[15.6, P.pegZ(k)], [15.5, 19.2], [15.4, 20.1], [15.4, 21.0]] : [[12.4, P.pegZ(k)], [12.0, 15.0], [10.9, 15.0], [9.9, 15.0]];
// a shoulder that cut a corner too fine (a straightened way, one second in a long match): stood back beside the wall, never more than a hand's breadth or two
const off = o => { const y = (o.y || 0) + 0.5; for (const b of P.solids) if (o.x > b[0] - 0.1 && o.x < b[1] + 0.1 && o.z > b[4] - 0.1 && o.z < b[5] + 0.1 && y > b[2] && y < b[3]) { const m = [o.x - b[0] + 0.1, b[1] + 0.1 - o.x, o.z - b[4] + 0.1, b[5] + 0.1 - o.z], k = m.indexOf(Math.min(...m)); if (m[k] > 0.35) return; if (k === 0) o.x -= m[0]; else if (k === 1) o.x += m[1]; else if (k === 2) o.z -= m[2]; else o.z += m[3]; return; } };
export class Slot {
  // q: { key, seed, start, play0, play1, from, to, brief, extra: [roster entries with no visit] }; visits: contract section 4
  constructor(T, visits, q) {
    Object.assign(this, q); this.T = T; this.vs = visits; this.live = false; const r = rng(q.seed), n = visits.reduce((a, v) => a + v.size, 0), team = [0, 0], who = this.who = []; const V = visits.slice().sort((a, b) => b.size - a.size || (a.id < b.id ? -1 : 1)), cap = Math.ceil(n / 2);
    for (const v of V) { const lean = q.side ?? (team[0] <= team[1] ? 0 : 1); for (let i = 0; i < v.size; i++) { let t = lean; if (q.sides) t = q.sides[who.length % q.sides.length]; else if (team[t] >= cap) t = 1 - t; team[t]++; const kid = !!(v.kids && v.kids[i]); who.push({ v, i, id: v.id, team: t, k: team[t] - 1, kid, tall: (v.tall && v.tall[i]) || (kid ? 1.3 : 1.7), skill: Math.max(0, Math.min(1, (kid ? 0.28 : 0.45) + 0.62 * (r() + r() - 1))), r: rng(hash(v.id + i)) }); } }
    { const m = [0, 1].map(k => { const L = who.filter(w => w.team === k); return L.length ? L.reduce((a, w) => a + w.skill, 0) / L.length : 0.5; }), c = (m[0] + m[1]) / 2; for (const w of who) w.skill = Math.max(0, Math.min(1, w.skill + 0.85 * (c - m[w.team]))); }      // the marshal evens the sides out
    const parties = [...new Set(visits.map(v => v.id))]; who.forEach((w, g) => { w.g = g; w.q = parties.indexOf(w.id); }); this.by = new Map(who.map(w => [w.id + '|' + w.i, w])); this.match = new Match(T, q.seed, who, q.play1 - q.play0); this.before(); this.back = null;
  }
  // everything up to the first whistle
  before() {
    const seats = [7, 15, 6, 14, 5, 13, 4, 12, 3, 11, 2, 10, 1, 9, 0, 8], N = this.who.length;
    for (const w of this.who) {
      const S = w.S = [], r = w.r, o = spread(w.q), v = 1.28 + 0.14 * r(); let t = this.from + (this.brief ? 0.9 : 1.0) * w.i, at = [EN[0] + o[0], EN[1] + o[1]], d = 0; w.a = t; const go = (L, q = {}) => { const p = [at, ...L], l = len(p), u = q.v || v; S.push({ a: t, b: t + l / u, p, v: u, d, pose: q.pose || 'walk' }); d += l; t += l / u; at = p[p.length - 1]; }, stay = (b, pose, yaw, q = {}) => { if (b <= t) return; S.push({ a: t, b, x: at[0], z: at[1], y: q.y || 0, yaw, pose, d }); t = b; };
      const c = w.k & 7; if (this.brief) {
        // down the aisle to a seat; the screen and the marshal; up in turn, those by the aisle first
        const s = seats[(N - 1 - w.g) % 16], [bx, bz] = P.seatAt(s), fx = bx + 0.62, wait = 0.55 * w.g; go([[22.35 + o[0], 16.4]]); go([[22.3 + o[0], 14.75 + 0.1 * o[1]], [fx, 14.7], [fx, bz]]); go([[bx, bz]]);
        const up = this.play0 - 140 + 1.15 * ((N - 1 - w.g) % 16) + 0.3 * r(); let half = t + (up - t) * (0.3 + 0.4 * r()); stay(half, r() < 0.3 ? 'sit-lean' : 'sit', H, { y: P.FRONT.seat }); stay(Math.max(half, up), r() < 0.35 ? 'sit-talk' : 'sit', H, { y: P.FRONT.seat }); go([[fx, bz]]); go([[fx, 14.72], [18.5, 14.6], [17.5, 14.0], ...round(w.team, c, 14.0)]);
      } else go([[21.6, 18.0 + o[1]], [17.5, 18.1], ...round(w.team, c, 18.1)]);
      const face = w.team ? -H : H; w.on = t + 3.4; stay(t + 6 + 1.5 * r(), 'reach', face); const g = this.play0 - (this.brief ? 44 : 21) + 0.75 * c; if (t < g - 3) { stay(t + 1.2, 'stand', face); stay(g, ['talk', 'aim', 'stand', 'yes'][Math.floor(4 * r())], w.team ? 0.4 : Math.PI + 0.5 * r()); }
      const m = this.match.P[w.g], start = this.T.nodes[m.node], G = P.BASES[w.team], first = toGate(w.team, c), e = first[first.length - 1], way = this.T.path(this.T.nearest(e[0], e[1], 0), m.node, e[0], e[1], 0).map(q => [q[0], q[1]]); { const L = [...first, ...way.slice(1)], l = len([at, ...L]); go(L, { v: Math.min(2.5, Math.max(1.35, l / Math.max(1, this.play0 - 1.5 - t))), pose: 'aim-walk' }); } if (t > this.play0) S[S.length - 1].v *= 1; stay(this.play0, r() < 0.3 ? 'cheer' : 'aim', Math.atan2(G.out[0] - start.x, G.out[1] - start.z)); w.d0 = d; w.late = Math.max(0, t - this.play0);
    }
  }
  // and after the last one
  after() {
    this.back = true; this.match.to(1e9); const win = this.match.pts[0] === this.match.pts[1] ? -1 : this.match.pts[0] > this.match.pts[1] ? 0 : 1, o = {};
    for (const w of this.who) {
      const S = w.E = [], r = w.r, m = this.match.at(w.g, 1e9, o), v = 1.28 + 0.16 * r(), sp = spread(w.q); let t = this.play1, at = [o.x, o.z, o.y], d = w.d0 + o.d; const go = (L, q = {}) => { const p = [at, ...L], l = len(p), u = q.v || v; S.push({ a: t, b: t + l / u, p, v: u, d, pose: q.pose || 'walk' }); d += l; t += l / u; at = p[p.length - 1]; }, stay = (b, pose, yaw) => { if (b <= t) return; S.push({ a: t, b, x: at[0], z: at[1], y: at[2] || 0, yaw, pose, d }); t = b; };
      stay(t + 1.5 + 2.5 * r(), w.team === win ? 'cheer' : 'stand', m.yaw); const g = w.team ? [15.4, 21.0] : [9.9, 15.0], c = w.k & 7; stay(t + 0.5 * c, 'talk', m.yaw); const n0 = this.match.nodeOf(at[0], at[1], at[2] || 0), way = this.T.path(n0, this.T.nearest(g[0], g[1], 0), at[0], at[1], at[2] || 0).slice(1).map(q => [q[0], q[1], q[2]]); go([...way, ...toGate(w.team, c).reverse()], { pose: 'aim-walk', v }); go([P.pegAt(w.team, c)]); w.off = t + 3; stay(t + 5.5 + 2 * r(), 'reach', w.team ? -H : H);
      const L = w.team ? [[15.75, P.pegZ(c)], [15.75, 18.1]] : P.pegZ(c) < 14.9 ? [[12.4, P.pegZ(c)], [12.4, 12.2], [13.4, 11.75], [15.5, 11.9], [15.75, 18.1]] : [[12.4, P.pegZ(c)], [12.5, 18.1], [15.75, 18.1]], sx = 19.7 + 0.68 * (w.g & 3), sz = 17.3 + 0.7 * (w.g >> 2 & 3); go([...L, [17.5, 18.1], [18.6, 18.0], [sx, sz]]);
      const ex = [EN[0] + sp[0] * 0.8, EN[1] + sp[1] * 0.8], out = this.to - 0.6 - len([at, ex]) / v - 0.12 * (w.g % 5), look = Math.atan2(17.6 - at[0], 17.7 - at[1]); if (out > t) { const h = t + (out - t) * (0.25 + 0.35 * r()); stay(h, ['point', 'think', 'stand', 'phone'][Math.floor(4 * r())], look); stay(h + (out - h) * 0.5, w.team === win ? 'cheer' : 'talk', look); stay(out, 'talk', look + 1.6 * (r() - 0.5)); } go([ex], { v: Math.min(1.9, Math.max(v, len([at, ex]) / Math.max(0.5, this.to - 0.2 - t))) }); stay(this.to + 30, 'stand', H);
    }
  }
  vest(w, t) { return t >= w.on && (t < this.play1 || (this.back ? t < w.off : true)); }
  pose(v, i, t, o) { const w = this.by.get(v.id + '|' + i); return !!w && this.of(w, t, o); }
  of(w, t, o) {
    if (t < w.a || t > this.to + 0.5) return false; o.dark = false;
    if (t >= this.play0 && t < this.play1) { this.match.at(w.g, t - this.play0, o); off(o); o.d += w.d0; o.since = t - this.play0; return true; }
    if (t >= this.play1 && !this.back) { if (this.live && !this.match.done) { this.match.at(w.g, this.play1 - this.play0, o); return true; } this.after(); }
    const S = t < this.play0 ? w.S : w.E; let a = 0, b = S.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (S[m].a <= t) a = m; else b = m - 1; } const s = S[a]; o.pose = s.pose; o.since = t - s.a;
    if (!s.p) { o.x = s.x; o.z = s.z; o.y = s.y; o.yaw = s.yaw; o.d = s.d; if (a && t - s.a < 0.35) { const q = S[a - 1]; if (q.p) { const n = q.p.length, y0 = Math.atan2(q.p[n - 1][0] - q.p[n - 2][0], q.p[n - 1][1] - q.p[n - 2][1]); o.yaw = y0 + Math.atan2(Math.sin(s.yaw - y0), Math.cos(s.yaw - y0)) * (t - s.a) / 0.35; } } return true; }
    if (!s.L) { s.L = [0]; for (let i = 1; i < s.p.length; i++) s.L.push(s.L[i - 1] + Math.hypot(s.p[i][0] - s.p[i - 1][0], s.p[i][1] - s.p[i - 1][1])); } const all = s.L[s.L.length - 1], l = Math.min(all, (t - s.a) * s.v); let i = 1; while (i < s.p.length - 1 && s.L[i] < l) i++; const p = s.p[i - 1], q = s.p[i], g = s.L[i] - s.L[i - 1], k = g > 1e-6 ? (l - s.L[i - 1]) / g : 1; o.x = p[0] + (q[0] - p[0]) * k; o.z = p[1] + (q[1] - p[1]) * k; o.y = (p[2] || 0) + ((q[2] || 0) - (p[2] || 0)) * k; o.yaw = g > 1e-6 ? Math.atan2(q[0] - p[0], q[1] - p[1]) : o.yaw || 0; if (i < s.p.length - 1) { const u = s.p[i + 1], left = s.L[i] - l; if (left < 0.4) { const y = Math.atan2(u[0] - q[0], u[1] - q[1]); o.yaw += Math.atan2(Math.sin(y - o.yaw), Math.cos(y - o.yaw)) * 0.5 * (1 - left / 0.4); } } o.d = s.d + l; if (l >= all) o.pose = s.pose === 'aim-walk' ? 'aim' : 'stand'; return true;
  }
  phase(t) { return t < this.from ? 'before' : t < this.play0 - 140 ? 'brief' : t < this.play0 - 45 ? 'vests' : t < this.play0 ? 'gates' : t < this.play1 ? 'play' : t < this.to ? 'after' : 'over'; }
}
// every slot anybody has asked about, kept a while; one book for both builds of the floor
export class Book {
  constructor(T) { this.T = T; this.S = new Map(); this.of = new Map(); this.now = []; }
  // the visits in the zone now → their slots. Visits of one match share `slot`
  accept(L) { const G = new Map(); for (const v of L) { const k = v.slot || v.id; if (!G.has(k)) G.set(k, []); G.get(k).push(v); } this.now = []; for (const [k, vs] of G) { vs.sort((a, b) => a.id < b.id ? -1 : 1); const S = this.slot(vs, k); this.now.push(S); for (const v of vs) this.of.set(v.id, S); } if (this.of.size > 200) { const keep = new Set([...this.S.values()]); for (const [id, S] of this.of) if (!keep.has(S)) this.of.delete(id); } return this.now; }
  slot(vs, k) { const key = k + '#' + vs.map(v => v.id).join(); let S = this.S.get(key); if (!S) { for (const [q, x] of this.S) if (this.S.size > 5 && !x.live) { this.S.delete(q); } const v = vs[0]; S = new Slot(this.T, vs, { key, seed: hash(key), start: v.start, play0: v.start + 60, play1: v.end, from: v.from, to: v.to, brief: true }); this.S.set(key, S); } return S; }
  pose(v, i, t, o) { const S = this.of.get(v.id) || (this.accept([v]), this.of.get(v.id)); return S.pose(v, i, t, o); }
  forget(S) { for (const [k, x] of this.S) if (x === S) this.S.delete(k); for (const [k, x] of this.of) if (x === S) this.of.delete(k); this.now = this.now.filter(x => x !== S); }
}
