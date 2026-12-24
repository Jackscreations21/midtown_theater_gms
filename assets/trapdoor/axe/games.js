// THE GAMES THEMSELVES: how a hatchet and a dart fly, what they score, whose turn it is. Pure: no three.js, no clock.
// A hit is [h, v]: metres to the thrower's right of the middle of the board, and up.
import { FACE, BULL, DFACE, DBULL } from './plan.js';
const TAU = Math.PI * 2, G = 9.81, cl = (v, a, b) => v < a ? a : v > b ? b : v;
/* ---- the axe target: four rings, a bull, two blue dots. The better mark counts when the blade touches it */
export const RINGS = [[0.09, 6], [0.19, 4], [0.29, 3], [0.39, 2], [0.49, 1]], DOTS = [[-0.36, 0.38], [0.36, 0.38]], DOT_R = 0.045, TOUCH = 0.015, HALF = 0.6, THROWS = 10, CALLED = [5, 10];
// called: he said "blue dot" (allowed on the fifth throw and the tenth): 8 for the dot, nothing for anything else
export function axeScore(h, v, called = false) { for (const [a, b] of DOTS) if (Math.hypot(h - a, v - b) <= DOT_R + TOUCH) return called ? 8 : ringOf(h, v); return called ? 0 : ringOf(h, v); }
const ringOf = (h, v) => { const d = Math.hypot(h, v); for (const [r, p] of RINGS) if (d <= r + TOUCH) return p; return 0; };
export class AxeGame {
  constructor(names) { this.names = names; this.cards = names.map(() => []); }
  get turn() { let k = 0; for (let i = 1; i < this.cards.length; i++) if (this.cards[i].length < this.cards[k].length) k = i; return k; }
  get round() { return this.cards[this.turn].length + 1; }
  get over() { return this.cards.every(c => c.length >= THROWS); }
  add(p) { if (this.over) return null; const who = this.turn; this.cards[who].push(p); return { who, points: p }; }
  total(i) { return this.cards[i].reduce((a, b) => a + b, 0); }
  leader() { let k = 0; for (let i = 1; i < this.cards.length; i++) if (this.total(i) > this.total(k)) k = i; return k; }
}
/* ---- a hatchet's flight. It leaves the hand at [x, y, z]; one whole turn in the air over `REACH` metres. th: how far it has turned (0 upright, + head over toward the board) */
export const REACH = 4.0, V0 = 7.2, Y0 = 1.72, LAID = -0.2, IN = 0.24, STICK = 0.45, DEEP = 0.075;                       // DEEP: the head's middle stands off the face when it is in
export const speedOf = power => 6.4 + 1.6 * cl(power, 0, 1);
// aim: where he looks on the board [h, v]; power 0…1 (a half is right); from: the head as it leaves the hand, metres before the face
export function throwAxe({ aim, power = 0.5, from, h0 = 0, y0 = Y0, slack = 0 }) {
  const d = from, v = speedOf(power), T0 = d / V0, T = d / v, vy = (BULL + aim[1] - y0) / T0 + G * T0 / 2, s = v / V0, y = y0 + vy * s * T - G * T * T / 2, h = h0 + (aim[0] - h0);
  const turned = LAID + (TAU + IN - LAID) * (d / REACH) / (0.85 + 0.3 * power) + slack, off = turned - (TAU + IN), on = Math.abs(h) <= HALF && Math.abs(y - BULL) <= HALF, stuck = on && Math.abs(off) < STICK; return land({ T, d, h0, y0, vy: vy * s, h, v: y - BULL, turned, off, on, stuck });
}
// after it: stays in, or falls, hops once and lies on the matting
export function land(q) { if (!q.stuck) { const y = BULL + q.v, vx = 0.9 + 0.8 * Math.abs(Math.sin(q.off * 3 + q.h * 9)), vy = 0.5; q.vx = vx; q.fall = (vy + Math.sqrt(vy * vy + 2 * G * Math.max(0.02, y - 0.04))) / G; q.hop = 0.3; q.rest = DEEP + vx * (q.fall + q.hop * 0.7); } return q; }
// where it is `t` seconds after it left → out: { d: metres before the face, h, y, th, lie: 0…1 laid flat }
export function axeAt(q, t, o = {}) {
  if (t < q.T) { const k = Math.max(0, t) / q.T; o.d = q.d + (DEEP - q.d) * k; o.h = q.h0 + (q.h - q.h0) * k; o.y = q.y0 + q.vy * t - G * t * t / 2; o.th = LAID + (q.turned - LAID) * k; o.lie = 0; return o; }
  o.h = q.h; o.lie = 0; if (q.stuck) { o.d = DEEP; o.y = BULL + q.v; const w = t - q.T; o.th = q.turned + (w < 0.35 ? 0.05 * Math.sin(w * 60) * (1 - w / 0.35) : 0); return o; }
  const w = t - q.T, y1 = BULL + q.v, spin = -5; if (w < q.fall) { o.d = DEEP + q.vx * w; o.y = y1 + 0.5 * w - G * w * w / 2; o.th = q.turned + spin * w; o.lie = 0.3 * w / q.fall; return o; }
  const e = Math.min(1, (w - q.fall) / q.hop), a = q.turned + spin * q.fall, b = Math.round((a - Math.PI / 2) / Math.PI) * Math.PI + Math.PI / 2; o.d = DEEP + q.vx * (q.fall + q.hop * 0.7 * e); o.y = 0.035 + 0.22 * 4 * e * (1 - e) * 0.5; o.th = a + (b - a) * e; o.lie = 0.3 + 0.7 * e; return o;
}
/* ---- the dart board */
export const ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5], R = { bull: 0.00635, outer: 0.0159, t0: 0.099, t1: 0.107, d0: 0.162, d1: 0.170, board: 0.2255 };
export function dartScore(h, v) { const d = Math.hypot(h, v); if (d <= R.bull) return { n: 25, m: 2, p: 50 }; if (d <= R.outer) return { n: 25, m: 1, p: 25 }; if (d > R.d1) return { n: 0, m: 0, p: 0 }; const a = Math.atan2(h, v), n = ORDER[Math.floor(((a / TAU * 20 + 0.5) % 20 + 20) % 20)], m = d >= R.d0 ? 2 : d >= R.t0 && d <= R.t1 ? 3 : 1; return { n, m, p: n * m }; }
export const bed = (n, m = 1) => { if (n === 25) return m === 2 ? [0, 0] : [0, 0.011]; const a = ORDER.indexOf(n) / 20 * TAU, r = m === 3 ? 0.103 : m === 2 ? 0.166 : 0.134; return [Math.sin(a) * r, Math.cos(a) * r]; };
export const nameOf = s => !s.m ? 'miss' : s.n === 25 ? (s.m === 2 ? 'bull' : '25') : 'TDS'[[3, 2, 1].indexOf(s.m)].replace('S', '') + s.n;
// 501 or 301, or `high`: eight rounds, the most points. double: the last dart must be a double
export class DartGame {
  constructor(names, { start = 301, double = false, high = false } = {}) { Object.assign(this, { names, start, double, high }); this.left = names.map(() => high ? 0 : start); this.turns = names.map(() => []); this.turn = 0; this.now = []; this.won = -1; }
  get over() { return this.won >= 0; }
  // one dart → { who, s, bust, win, end: the turn is over }
  add(s) {
    if (this.over) return null; const who = this.turn, had = this.now.reduce((a, q) => a + q.p, 0) + s.p; this.now.push(s); let bust = false, win = false;
    if (!this.high) { const r = this.left[who] - had; bust = r < 0 || (this.double && (r === 1 || (r === 0 && s.m !== 2))); win = r === 0 && !bust; }
    const end = bust || win || this.now.length === 3; if (end) { const p = bust ? 0 : had; this.left[who] += this.high ? p : -p; this.turns[who].push({ p, bust, darts: this.now }); this.now = []; if (win) this.won = who; this.turn = (who + 1) % this.names.length; if (this.high && this.turns.every(t => t.length >= 8)) { this.won = 0; for (let i = 1; i < this.left.length; i++) if (this.left[i] > this.left[this.won]) this.won = i; } } return { who, s, bust, win, end };
  }
  need(i = this.turn) { return this.high ? 1e9 : this.left[i] - (i === this.turn ? this.now.reduce((a, q) => a + q.p, 0) : 0); }
  thrown(i) { return this.turns[i].reduce((a, t) => a + t.darts.length, 0) + (i === this.turn ? this.now.length : 0); }
}
// what somebody sensible throws at with `need` left → [n, m]
export function aimFor(need, double, k) {
  if (double) { if (need <= 40 && need % 2 === 0) return [need / 2, 2]; if (need === 50) return [25, 2]; if (need < 40) return [need % 2 && need > 2 ? (need - 32 > 0 ? need - 32 : need <= 20 ? 1 : need - 16) : 1, 1]; if (need <= 60) return [need - 40 > 0 && need - 40 <= 20 ? need - 40 : 20, 1]; return [20, 3]; }
  if (need <= 20) return [need, 1]; if (need <= 40 && need % 2 === 0) return [need / 2, 2]; if (need <= 40) return [need - 20, 1]; return k > 1 ? [20, 3] : [25, 1];
}
export const DV0 = 13, DY0 = 1.62;
export function throwDart({ aim, power = 0.5, from = 1.95, h0 = 0, y0 = DY0 }) { const v = 11 + 4 * cl(power, 0, 1), T0 = from / DV0, T = from / v, vy = (DBULL + aim[1] - y0) / T0 + G * T0 / 2, y = y0 + vy * (v / DV0) * T - G * T * T / 2; return { T, d: from, h0, y0, vy: vy * v / DV0, h: aim[0], v: y - DBULL, on: Math.hypot(aim[0], y - DBULL) <= R.board }; }
export function dartAt(q, t, o = {}) { const k = Math.min(1, Math.max(0, t) / q.T), w = Math.min(t, q.T); o.d = q.d * (1 - k); o.h = q.h0 + (q.h - q.h0) * k; o.y = q.y0 + q.vy * w - G * w * w / 2; o.tilt = Math.atan2(q.vy - G * w, q.d / q.T); if (t > q.T && !q.on) { const f = Math.min(t - q.T, 0.56); o.y = Math.max(0.02, o.y - G * f * f / 2); o.d = 0.05 + 0.5 * f; o.tilt = -1.4; } return o; }
void FACE; void DFACE;
