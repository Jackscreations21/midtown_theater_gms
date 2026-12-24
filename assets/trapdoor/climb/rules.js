// HIS CLIMB, THE RULES: which holds he can reach, what they cost his grip, the slip, the top. No three.js, no clock of its own: tick(dt). his.js gives it a camera, hands and a screen.
import { clamp, ease, lerp } from './plan.js'; import { costOf, FINISH } from './routes.js';
export const REACH = 1.12, H = 1.75, MOVE = 0.78;
const dist = (a, b) => Math.hypot(a.u - b.u, a.v - b.v);
export class Climber {
  constructor(R, { clipped = false } = {}) { Object.assign(this, { R, clipped, grip: 1, time: 0, off: false, done: null, moves: 0, k: 1, shake: false }); const l = R.lane, y = l.y + 1.05; this.hand = [{ u: l.u - 0.2, v: y, free: true }, { u: l.u + 0.2, v: y, free: true }]; this.was = this.hand.slice(); this.turn = -1; this.mv = -1; }
  // the hand that would go: the lower one, or the one on that side
  handFor(h) { if (!this.off) { const f = this.hand.findIndex(q => q.free && (h.u <= this.R.lane.u ? q === this.hand[0] : q === this.hand[1])); if (f >= 0) return f; } const [a, b] = this.hand; if (a.free !== b.free) return a.free ? 0 : 1; if (Math.abs(a.v - b.v) < 0.1) return h.u < (a.u + b.u) / 2 ? 0 : 1; return a.v < b.v ? 0 : 1; }
  height() { return clamp((Math.max(this.hand[0].v, this.hand[1].v) - this.R.hands[0].v) / (FINISH(this.R).v - this.R.hands[0].v), 0, 1); }
  // may he go for it? → null or why not
  why(h) { if (this.done) return 'done'; if (this.R.rope && !this.clipped) return 'Clip in first.'; if (this.k < 1) return 'moving'; if (h.route !== this.R.id) return 'That hold is another route’s.'; if (h.kind === 'chip') return 'That one is for the feet.'; const i = this.handFor(h), o = this.hand[1 - i]; if (this.hand[0] === h || this.hand[1] === h) return 'You have that one.'; if (!this.off && o.free) return h.v < 1.95 ? null : 'Too high to start from.'; if (o.free) return h.v < 2.1 ? null : 'Too far.'; return dist(o, h) > REACH ? 'Too far.' : null; }
  can(h) { return this.why(h) === null; }
  grab(h) { if (!this.can(h)) return false; const i = this.handFor(h), a = this.hand[i], o = this.hand[1 - i]; this.was = this.hand.slice(); this.hand[i] = h; this.turn = i; this.k = 0; this.shake = false; this.moves++; const far = o.free ? 0 : Math.max(0, dist(o, h) - 0.62); this.len = MOVE * (1 + far * 0.8); this.grip -= 0.02 + 0.064 * costOf(h) + 0.24 * far * (0.4 + costOf(h)); this.off = true; void a; if (this.grip <= 0) this.fall(); return true; }
  rest(on) { this.shake = on && this.off && !this.done && this.k >= 1; }
  fall() { if (!this.done) { this.grip = 0; this.done = 'fall'; } }
  // how good the best thing he holds is: 0.05 … 1.5
  hold() { const L = this.hand.filter(q => !q.free); return L.length ? L.reduce((n, q) => n + costOf(q), 0) / L.length : 0; }
  // the level a rest can bring him back to: nearly all of it on a jug, not much on a sloper under a roof
  most() { return clamp(1.12 - 0.85 * this.hold(), 0.15, 1); }
  tick(dt) { if (this.done || !this.off) return; this.time += dt; if (this.k < 1) { this.k = Math.min(1, this.k + dt / this.len); if (this.k >= 1 && this.hand[this.turn] === FINISH(this.R)) { this.done = 'top'; return; } } const c = this.hold(); if (this.shake) { const m = this.most(); if (this.grip < m) this.grip = Math.min(m, this.grip + dt * 0.11 * (1.15 - 0.6 * c)); else this.grip -= dt * 0.004; } else this.grip -= dt * (0.009 + 0.07 * c); if (this.grip <= 0) this.fall(); }
  at(i) { const a = this.was[i], b = this.hand[i], k = i === this.turn ? ease(this.k) : 1; return { u: lerp(a.u, b.u, k), v: lerp(a.v, b.v, k), out: i === this.turn ? Math.sin(Math.PI * this.k) * 0.12 : 0, h: b }; }
  next() { let b = null, bc = 1e9; const top = Math.max(this.hand[0].free ? 0 : this.hand[0].v, this.hand[1].free ? 0 : this.hand[1].v); for (const h of this.R.hands) { if (!this.can(h) || h.v < top - 0.05) continue; const c = h.v; if (c < bc) { bc = c; b = h; } } return b; }
  // the tests' own climbers: a steady one, who shakes out on good holds, and one who only pulls
  auto() { if (this.k < 1 || this.done) return; if (this.shake) { if (this.grip < this.most() - 0.02) return; this.rest(false); } else if (this.grip < 0.55 && this.off && this.grip < this.most() - 0.12) { this.rest(true); return; } this.wait = (this.wait || 0) + 1 / 30; if (this.wait < 0.7) return; this.wait = 0; const h = this.next(); if (h) this.grab(h); }
  rush() { if (this.k < 1 || this.done) return; const L = this.R.hands.filter(h => this.can(h)); let b = null; for (const h of L) if (!b || h.v > b.v) b = h; if (b) this.grab(b); }
}
