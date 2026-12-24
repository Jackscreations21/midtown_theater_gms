// EVERYBODY'S AFTERNOON AT THE WALL: a SESSION is forty-five minutes with everybody booked on it (several parties). In at the door, the desk, a harness fitted, the briefing, then
// goes at the lines with rests between, the harness back, out. Worked out whole from the visits the first time it is asked, looked up by the clock after that. The house's rules are
// kept here: twelve on the wall at the very most, one to a line, nobody under 1.10 m on a rope, nobody off the ground unclipped, nobody on the floor under a climber. No three.js.
import * as P from './plan.js'; import { ROUTES, beta } from './routes.js'; import { makeGo, goAt, newState } from './climb.js';
const { clamp, ease, rng, hash, LANES } = P, NORTH = Math.PI, SOUTH = 0;
export const RULES = { most: 12, npc: 9, ropes: 6, minHeight: 1.1, arrive: 540, leave: 360 };
const len = L => { let n = 0; for (let i = 1; i < L.length; i++) n += Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]); return n; };
const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

/* ---------------------------------------------------------------- a list of walks, stands and goes at the wall, looked up by the clock */
export class Track {
  constructor(t, at) { this.S = []; this.t = this.a = t; this.p = at; this.d = 0; this.yaw = 0; }
  go(L, v = 1.25, pose = 'walk') { const pts = [this.p]; for (const q of L) if (Math.hypot(q[0] - pts[pts.length - 1][0], q[1] - pts[pts.length - 1][1]) > 0.01) pts.push(q); const l = len(pts); if (l < 0.02) return this; this.S.push({ a: this.t, b: this.t + l / v, L: pts, l, v, d: this.d, pose }); this.t += l / v; this.d += l; this.p = pts[pts.length - 1]; const q = pts[pts.length - 2]; this.yaw = Math.atan2(this.p[0] - q[0], this.p[1] - q[1]); return this; }
  way(to, v, pose) { return this.go(P.way(this.p, to).slice(1), v, pose); }
  be(until, pose, yaw = this.yaw, q = {}) { if (until <= this.t + 0.001) return this; this.S.push({ a: this.t, b: until, x: this.p[0], z: this.p[1], y: q.y ?? null, yaw, from: this.yaw, pose, prop: q.prop || null, d: this.d }); this.t = until; this.yaw = yaw; return this; }
  climb(G) { G.c0 = this.t; this.S.push({ a: this.t, b: this.t + G.over, G, d: this.d, yaw: G.lane.yaw, pose: 'stand' }); this.t += G.over; this.p = G.land; this.yaw = G.lane.yaw; return this; }
  seg(t) { const S = this.S; let a = 0, b = S.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (S[m].a <= t) a = m; else b = m - 1; } return S[a]; }
  at(t, o) {
    if (t < this.a || t > this.t || !this.S.length) return false; const s = this.seg(t); o.prop = null; o.go = null; o.since = t - s.a; o.pose = s.pose;
    if (s.L) { let m = Math.min(s.l, (t - s.a) * s.v), i = 1; o.d = s.d + m; for (; i < s.L.length - 1; i++) { const l = Math.hypot(s.L[i][0] - s.L[i - 1][0], s.L[i][1] - s.L[i - 1][1]); if (m <= l) break; m -= l; } const p = s.L[i - 1], q = s.L[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1e-6, k = Math.min(1, m / l); o.x = p[0] + (q[0] - p[0]) * k; o.z = p[1] + (q[1] - p[1]) * k; o.y = P.floorY(o.x, o.z); let y = Math.atan2(q[0] - p[0], q[1] - p[1]); if (i > 1 && m < 0.3) { const w = s.L[i - 2]; y = turn(Math.atan2(p[0] - w[0], p[1] - w[1]), y, 0.5 + m / 0.6); } if (i < s.L.length - 1 && l - m < 0.3) { const w = s.L[i + 1]; y = turn(y, Math.atan2(w[0] - q[0], w[1] - q[1]), 0.5 - (l - m) / 0.6); } o.yaw = y; return true; }
    o.d = s.d; if (s.G) { o.go = s.G; o.x = s.G.land[0]; o.z = s.G.land[1]; o.y = 0; o.yaw = s.yaw; return true; } o.x = s.x; o.z = s.z; o.y = s.y ?? P.floorY(s.x, s.z); o.yaw = turn(s.from, s.yaw, ease((t - s.a) / 0.45)); o.prop = s.prop; return true;
  }
}

/* ---------------------------------------------------------------- a session */
const NAMES3 = ['sit', 'sit-talk', 'sit-lean', 'sit-cross'];
export class Session {
  constructor(visits, key) {
    const V = visits.slice().sort((a, b) => a.id < b.id ? -1 : 1), q = V[0]; Object.assign(this, { key, V, start: q.start, end: q.end, from: q.from, to: q.to }); const r = rng(hash(q.slot || String(q.start)) ^ 0x5bd1), who = this.who = []; this.lanes = LANES.map(() => []); this.fits = [[], []]; this.backs = [[], []]; this.goes = 0; this.tops = 0;
    V.forEach((v, pi) => { const L = []; for (let i = 0; i < v.size; i++) { const kid = !!(v.kids && v.kids[i]), tall = (v.tall && v.tall[i]) || (kid ? 1.3 : 1.7), w = { v, i, pi, n: who.length, kid, tall, small: tall < RULES.minHeight, r: rng(hash(v.id + '|' + i) ^ v.seed), done: [], guard: null }; w.skill = clamp((kid ? 0.2 : 0.42) + 0.5 * (w.r() - 0.35), 0.03, 0.95); w.pace = 0.72 + 0.4 * w.r() + 0.12 * w.skill; L.push(w); who.push(w); }
      const little = L.filter(w => w.small); if (little.length) { const g = L.find(w => !w.kid && !w.small); for (const w of little) w.guard = g || w; if (g) { g.minds = little; } } });
    this.by = new Map(who.map(w => [w.v.id + '|' + w.i, w])); this.before(); this.climbs(r); this.after();
  }
  before() {
    const chan = [this.start - 436, this.start - 436], brief = this.start - 178; for (const w of this.who) {
      const n = w.n, T = w.T = new Track(this.from + 1.1 * n, P.ENTRY), spot = P.BRIEF[n % 12], v = w.v0 = 1.16 + 0.2 * w.r(); if (w.i === 0) { const s = P.DESK.serve[w.pi % 3]; T.way(s, v).be(this.from + 40 + 13 * (w.pi % 3) + 8 * w.r(), 'reach', -Math.PI / 2); T.be(T.t + 9, 'talk', -Math.PI / 2); } T.way(spot, v); w.face = n;
    }
    for (const w of this.who) { const T = w.T, spot = P.BRIEF[w.n % 12], poses = ['stand', 'talk', 'fold', 'phone', 'stand'], idle = t => { while (T.t < t - 0.5) T.be(Math.min(t, T.t + 9 + 16 * w.r()), poses[Math.floor(5 * w.r())], NORTH + 1.6 * (w.r() - 0.5)); };
      w.rig = !w.small && !w.minds; if (w.rig) { const c = chan[0] <= chan[1] ? 0 : 1, l = len(P.way(spot, P.FIT[c])) / w.v0, a = Math.max(chan[c], T.t + l + 0.5); idle(a - l); T.way(P.FIT[c], w.v0); const on = T.t + 9; T.be(T.t + 17 + 6 * w.r(), 'stand', NORTH); w.on = on; this.fits[c].push([a, T.t]); chan[c] = T.t + 1.6; T.way(spot, w.v0); }
      idle(brief); while (T.t < this.start - 34) T.be(Math.min(this.start - 34, T.t + 8 + 14 * w.r()), ['stand', 'fold', 'stand', 'yes', 'think'][Math.floor(5 * w.r())], Math.atan2(P.TALK[0] - spot[0], P.TALK[1] - spot[1])); }
  }
  // is a line free from a to b, and room for one more on the wall?
  free(L, a, b) {
    const hit = (l, m) => this.lanes[l].some(q => q.a < b + m && q.b > a - m); if (hit(L.id, 4)) return false; if (L.id > 8 && hit(L.id - 1, 1)) return false; if (L.id >= 8 && L.id < 11 && hit(L.id + 1, 1)) return false;      // (the pads are not wide enough for two side by side)
    if (L.kind === 'rope') { for (let t = Math.floor((a - this.start) / 720); t <= Math.floor((b - this.start) / 720); t++) if (((t * 3 + this.start / 900) % 4 + 4) % 4 === L.id % 4) return false; }      // two lines are always kept for whoever walks up
    let n = 0, ro = 0; for (const M of this.lanes) for (const q of M) if (q.a < b && q.b > a) { n++; if (q.G.rope) ro++; } return n < RULES.npc && (L.kind !== 'rope' || ro < RULES.ropes);
  }
  rest(w, first) { return first || w.r() < 0.72 ? { at: P.SEATS[w.n % 12], seat: true } : { at: P.GLASS[w.n % 12] }; }
  settle(w, s) { const T = w.T; if (s.seat) { T.way([s.at[0], 43.6], w.v0).go([s.at], 0.8); T.yaw = NORTH; } else T.way(s.at, w.v0); w.spot = s; }
  idle(w, t) { const T = w.T, s = w.spot; while (T.t < t - 0.2) { const b = Math.min(t, T.t + 12 + 26 * w.r()); if (s.seat) { const drink = w.r() < 0.2; T.be(b, drink ? 'sit' : NAMES3[Math.floor(4 * w.r())], NORTH, { y: P.BENCH.y, prop: drink ? 'cup' : null }); } else if (s.brief) T.be(b, 'stand', NORTH); else T.be(b, ['rail', 'rail', 'point', 'talk'][Math.floor(4 * w.r())], SOUTH + 0.5 * (w.r() - 0.5)); } }
  leaveSpot(w) { const T = w.T; if (w.spot.seat) T.go([[w.spot.at[0], 43.6]], 0.9); }
  climbs(r) {
    const last = this.end - 25, act = this.who.filter(w => !w.minds && !(w.small && w.guard === w)); for (const w of this.who) { w.spot = { at: w.T.p, brief: true }; w.ready = this.start + 1 + 4.5 * w.n + 20 * w.r(); if (!act.includes(w) && !w.minds) w.ready = 1e12; }
    // those with nobody to wait for sit down first when the lines are full
    let guard = 0; const Q = act.slice(); while (Q.length && guard++ < 900) {
      Q.sort((a, b) => a.ready - b.ready || a.n - b.n); const w = Q[0]; const pick = this.choose(w, last); if (!pick) { Q.shift(); continue; } this.goOn(w, pick); w.ready = w.T.t + (w.kid ? 45 : 70) + 165 * w.r() + (pick.G.rope ? 40 : 0); if (w.guard) w.guard.ready = w.ready; }
    for (const w of this.who) if (w.spot.brief && w.T.t < this.start + 40) { this.idle(w, this.start + 2 + w.n); this.leaveSpot(w); this.settle(w, { at: P.SEATS[w.n % 12], seat: true }); }
  }
  choose(w, last) {
    const only = w.small, C = []; for (const R of ROUTES) { const L = R.lane; if (only && (L.kind === 'rope' || L.id === 8 || R.hard > 0.35)) continue; if (w.kid && (R.hard > 0.42 || L.id === 2)) continue; if (!only && w.tall < 1.22 && R.hard > 0.3) continue; const seen = w.done.filter(q => q.R === R), topped = seen.some(q => q.G.top); if (seen.length > 1 || (topped && w.r() < 0.9)) continue; const gap = R.hard - w.skill; if (gap > 0.42) continue; C.push([R, Math.abs(gap - 0.03) * 2.2 + (L.kind === 'rope' ? 0 : w.kid ? 0.25 : 0.42) + (seen.length ? 0.25 : 0) + (w.done.length && w.done[w.done.length - 1].R.lane === L ? 0.3 : 0) + 0.45 * w.r()]); }
    if (w.ready > last - 60) return null; C.sort((a, b) => a[1] - b[1]); let best = null; for (const [R, c] of C.slice(0, 9)) {
      const G = this.attempt(w, R), L = R.lane, wayIn = P.way(w.spot.seat ? [w.spot.at[0], 43.6] : w.spot.at, L.gate), t1 = len(wayIn) / w.v0 + 1, t2 = len([L.gate, ...P.inTo(L).slice(1)]) / 1.0, prep = G.rope ? 8.7 : 3.2, off = G.rope ? 6.6 : 0.4, t3 = len(P.outOf(L, G.land)) / 1.05; const lane = t2 + prep + G.over + off + t3;
      for (let s = w.ready; s < last && (!best || s + c * 60 < best.score); s += 9) { if (s + t1 + lane > last) break; if (!this.free(L, s + t1 - 2, s + t1 + lane)) continue; best = { s, R, G, a: s + t1 - 2, b: s + t1 + lane, prep, off, score: s + c * 60 }; break; } } return best;
  }
  attempt(w, R) {
    const g = w.skill + 0.16 - R.hard, again = w.done.filter(q => q.R === R).length, p = 1 / (1 + Math.exp(-g * 8 - again * 0.7)), top = w.r() < p, r = rng(Math.floor(w.r() * 1e9)), n = 60, q = { lane: R.lane, route: R, tall: w.tall, speed: clamp(w.pace * (1.05 - 0.3 * R.hard + 0.25 * g), 0.55, 1.3), r }; if (!top) { q.upto = null; q.frac = 0.3 + 0.6 * r(); q.slip = r() < 0.62; } if (r() < 0.45 + (g < 0.1 ? 0.3 : 0)) q.rest = [0, 4 + 5 * r()];
    const M = beta(R, w.tall).moves.length; if (!top) q.upto = Math.max(6, Math.floor(M * q.frac)); if (q.rest) q.rest[0] = Math.floor((q.upto ?? M) * (0.35 + 0.35 * r())); return makeGo(q);
  }
  goOn(w, k) {
    const T = w.T, L = k.R.lane, G = k.G; this.idle(w, k.s); this.leaveSpot(w); T.way(L.gate, w.v0); const g = w.guard; if (g && g !== w) { this.idle(g, k.s + 1.4); this.leaveSpot(g); g.T.way(L.gate, w.v0).go([[17.5, 43.1], [P.SPOT, L.u]], 1.0); }
    if (G.rope) { T.be(T.t + 1.2, 'reach', L.yaw); G.gate = [T.t - 0.9, 0]; } T.go(P.inTo(L).slice(1), 1.0); const a1 = T.t; if (G.rope) { T.be(a1 + 2.4, 'reach', L.yaw); T.be(a1 + 6.4, 'reach', L.yaw); T.be(a1 + 7.5, 'stand', L.yaw); G.clip = a1 + 4.6; } else T.be(a1 + k.prep, 'reach', L.yaw); T.climb(G); G.c2 = T.t; if (G.rope) { T.be(T.t + 1.6, 'reach', L.yaw); G.unclip = T.t; T.be(T.t + 3.9, 'reach', L.yaw); } else T.be(T.t + k.off, 'stand', L.yaw);
    if (g && g !== w) { g.T.be(T.t + 0.3, 'stand', Math.PI / 2); g.T.go([[17.5, 43.1], L.gate], 1.05); } T.go(P.outOf(L, G.land).slice(1), 1.05); if (G.rope) { G.gate[1] = T.t - 0.2; T.be(T.t + 1.1, 'reach', L.yaw); } G.who = w; this.lanes[L.id].push({ a: k.a, b: Math.max(T.t, k.a), G }); w.done.push({ R: k.R, G }); this.goes++; if (G.top) this.tops++; const s = this.rest(w, w.done.length === 1); this.settle(w, s); if (g && g !== w) this.settle(g, { at: P.SEATS[g.n % 12], seat: true });
  }
  after() {
    const chan = [this.end + 1, this.end + 1], L = this.who.slice().sort((a, b) => a.T.t - b.T.t || a.n - b.n), out = [P.ENTRY[0], P.ENTRY[1]]; for (const w of L) { const T = w.T, from = w.spot.seat ? [w.spot.at[0], 43.6] : w.spot.at;
      if (w.rig) { const c = chan[0] <= chan[1] ? 0 : 1, l = len(P.way(from, P.FIT[c])) / w.v0 + 1, a = Math.max(chan[c], T.t + l); this.idle(w, a - l); this.leaveSpot(w); T.way(P.FIT[c], w.v0); w.off = T.t + 4; T.be(T.t + 6.5 + 2 * w.r(), 'reach', NORTH); this.backs[c].push([a, T.t]); chan[c] = T.t + 1.6; } else { this.idle(w, this.end + 4 + 3 * w.n); this.leaveSpot(w); w.on = w.off = -1; }
      T.way(out, w.v0 * 1.05); }
  }
  pose(v, i, t, o) { const w = this.by.get(v.id + '|' + i); return !!w && w.T.at(t, o) && (o.who = w, true); }
  // the next time a line is wanted after t; how many are on the wall at t
  next(l, t) { let b = 1e12; for (const q of this.lanes[l]) if (q.b > t) b = Math.min(b, Math.max(t, q.a)); return b; }
  on(t) { let n = 0; for (const M of this.lanes) for (const q of M) if (t >= q.G.c0 && t < q.G.c0 + q.G.over) n++; return n; }
}


/* ---------------------------------------------------------------- the two instructors: along the lines and back; fitting harnesses and giving the briefing before a session, taking harnesses in after one */
const STOPS = [[[8.4, 43.35], [12.2, 43.35], [16.2, 43.3], [12.2, 43.35]], [[15.0, 43.35], [16.7, 43.35], [15.0, 43.35], [10.4, 43.35]]], STOPT = 34;
const patrol = STOPS.map(S => { const T = new Track(0, S[0]), marks = []; for (let i = 0; i < S.length; i++) { marks.push(T.t); T.be(T.t + STOPT * 0.55, i & 1 ? 'fold' : 'stand', NORTH).be(T.t + STOPT * 0.45, i & 1 ? 'point' : 'stand', NORTH + (i & 1 ? 0.3 : -0.3)); T.go([S[(i + 1) % S.length]], 0.95); } return { T, marks, S, P: T.t }; });
const patrolAt = (k, t, o) => { const q = patrol[k], T = Math.floor(t / q.P), ok = q.T.at(Math.min(t - T * q.P, q.P - 1e-6), o); o.d += 0; return ok; };
const tmp = {};
export class Book {
  constructor() { this.list = new Map(); this.now = []; this.by = new Map(); this.crews = new Map(); }
  accept(visits) { const S = new Map(); for (const v of visits) { const k = v.slot || String(v.start); if (!S.has(k)) S.set(k, []); S.get(k).push(v); } this.now = []; this.by.clear(); for (const [k, L] of S) { const key = k + '|' + L.map(v => v.id).sort().join(); let s = this.list.get(key); if (!s) { if (this.list.size > 24) this.list.delete(this.list.keys().next().value); s = new Session(L, key); this.list.set(key, s); } this.now.push(s); for (const v of L) this.by.set(v.id, s); } return this.now; }
  pose(v, i, t, o) { const s = this.by.get(v.id); return !!s && s.pose(v, i, t, o); }
  next(l, t) { let b = 1e12; for (const s of this.now) b = Math.min(b, s.next(l, t)); return b; }
  on(t) { return this.now.reduce((n, s) => n + s.on(t), 0); }
  // instructor k at second t
  crew(k, t, o) {
    o.y = 0; for (const s of this.now) for (const at of [s.start, s.end]) if (t > at - 486 && t < at + 400) { const T = this.shift(k, at); if (T && t >= T.a && t <= T.t) return T.at(t, o); } return patrolAt(k, t, o);
  }
  shift(k, at) { const A = this.now.find(s => s.end === at), B = this.now.find(s => s.start === at), key = k + '|' + at + '|' + (A ? A.key : '') + '#' + (B ? B.key : ''); if (this.crews.has(key)) return this.crews.get(key); if (this.crews.size > 40) this.crews.clear();
    const jobs = [...(B ? B.fits[k] : []).map(q => [q[0] - 0.5, q[1], 1]), ...(A ? A.backs[k] : []).map(q => [q[0] - 0.5, q[1], 1])]; if (B && !k) jobs.push([at - 178, at - 36, 2]); jobs.sort((a, b) => a[0] - b[0]); let T = null; if (jobs.length) { const t0 = jobs[0][0] - 26; patrolAt(k, t0, tmp); T = new Track(t0, [tmp.x, tmp.z]); T.yaw = tmp.yaw; for (const [a, b, what] of jobs) { const spot = what === 2 ? P.TALK : P.FITTER[k]; T.way(spot, 1.25); if (T.t < a) T.be(a, 'stand', SOUTH); if (what === 2) while (T.t < b) T.be(Math.min(b, T.t + 13), ['talk', 'point', 'talk', 'yes'][Math.floor((T.t - a) / 13) & 3], SOUTH + 0.2 * Math.sin(T.t)); else T.be(Math.max(b, T.t + 1), 'reach', SOUTH); }
      const q = patrol[k], S = q.S[0]; T.way(S, 1.2); const next = Math.ceil(T.t / q.P) * q.P; T.be(next, 'fold', NORTH); } this.crews.set(key, T); return T; }
}
// what was notable, for the lobby's photo wall (records.js plays the floors' pure files again; `ctx.feat` is for what HE does): the quickest up every rope and boulder of a session, and
// whoever got up something hard. visits: everybody of one slot → [{ k: 'climb', v seconds, who, more, route, grade, rope, t, seed, kid }]
export function featsOf(visits) { const S = new Session(visits, 'feats'), L = []; for (const w of S.who) for (const q of w.done) if (q.G.top) { const n = q.G.back ? q.G.n - q.G.back : q.G.n; L.push({ k: 'climb', v: +(q.G.T[n - 1][1] - q.G.T[0][0]).toFixed(1), who: w.v.name, more: `${q.R.name}, ${q.R.grade}`, route: q.R.name, grade: q.R.grade, hard: q.R.hard, rope: q.R.rope, t: q.G.c0 + q.G.T[n - 1][1], seed: w.v.seed + w.i, i: w.i, kid: w.kid }); } return L.sort((a, b) => a.t - b.t); }
export { goAt, newState };
