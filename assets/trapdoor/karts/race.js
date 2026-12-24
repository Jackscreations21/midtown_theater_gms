// THE RACE: eight karts round the circuit on the seconds of the clock, worked out in small even steps so that the same day and heat always race the same race. No three.js.
// A heat runs: out of the pits in a line, round behind the pace, two by two on to the straight at a roll, the lights go out (GREEN), eight minutes, the flag, a slow lap, home.
// He may be in it: his kart is not driven here (his.js drives it) but the others see it, go round it, and are held up by it.
import { T as TA, TRACKS, HALF, clamp, lerp, ease, BAYS, turn, TAU } from './plan.js';
import { hash, rng } from '../crowd.js'; import { HEAT, RACE } from './rule.js';
export const DT = 0.05, KIND = { gas: { top: 13.6, pull: 4.0, brake: 7.0, grip: 1.0 }, electric: { top: 11.9, pull: 5.6, brake: 7.6, grip: 1.0 } }, G = 9.4;
// the speed a line allows at each point, and the time round it. k: how much of the grip is used
export function speeds(b, k, top, out = null, pull = 4.4, brake = 6.5, T = TA) { out ??= new Float64Array(T.N); const N = T.N, h = T.h; for (let i = 0; i < N; i++) out[i] = Math.min(top, Math.sqrt((G * k + 9.81 * Math.abs(T.bank[i])) / Math.max(1e-3, Math.abs(b.lc[i])))); for (let r = 0; r < 2; r++) { for (let i = N - 1; i >= 0; i--) { const n = out[(i + 1) % N]; out[i] = Math.min(out[i], Math.sqrt(n * n + 2 * (brake * k + 9.81 * T.g[i]) * h * b.ls[i])); } for (let i = 0; i < N; i++) { const p = out[(i + N - 1) % N]; out[i] = Math.min(out[i], Math.sqrt(p * p + 2 * Math.max(-2, pull * (1 - p / (top * 1.12)) - 9.81 * T.g[i]) * h * b.ls[i])); } } return out; }
const tmp = {}; export function lapTime(b, k, top, T = TA) { const v = speeds(b, k, top, tmp[T.id] ??= new Float64Array(T.N), 4.4, 6.5, T); let t = 0; for (let i = 0; i < T.N; i++) t += T.h * b.ls[i] / v[i]; return t; }
export const F = 8, SAMPLE = 2;                                                    // numbers kept of a kart ten times a second: x, z, heading, speed, progress, phase, slide
export const PH = { bay: 0, out: 1, track: 2, in: 3 }, SPIN = 8;                      // (the phase number + 8 while it spins)
const VR = 6.6, NEV = 1e9;
const VT = {}; export const table = (type, T = TA) => VT[type + T.id] ??= speeds(T, 0.97, KIND[type].top, null, KIND[type].pull, KIND[type].brake, T);
// a heat's length on a layout: the underground lap is twice the others, so its flag comes a little sooner and everybody goes straight in
export const raceOf = layout => layout === 'C' ? RACE - 28 : RACE;
export class Heat {
  // drivers: [{ name, seed, kid, pace? }]; karts: their numbers 0…19; S the session's start; spare: the kart kept for him, which stands in its bay unless he joins
  constructor(q) { this.q = q; this.live = false; this.make(q); }
  make({ id, S, type, drivers, karts, layout = 'A', race = raceOf(layout), green = HEAT.green, spare = null }) {
    const T = this.T = TRACKS[layout], L = T.L, S_OUT = T.out; this.layout = layout; Object.assign(this, { id, S, type, drivers, race, T0: S + green, T1: S + green + race, n: 0, K: KIND[type], vt: table(type, T), flagged: NEV, ext: null, events: [], him: null }); if (spare !== null) { drivers = drivers.concat([{ name: 'YOU', seed: 1, him: true, pace: 0.87 }]); karts = karts.concat([spare]); } const N = drivers.length; this.N = N;
    this.karts = drivers.map((d, i) => { const r = rng(hash(id + '|' + i + '|' + d.seed)), b = BAYS[karts[i]]; const pace = d.pace ?? (d.kid ? 0.76 + 0.13 * r() : 0.81 + 0.155 * Math.pow(r(), 0.8)); return { i, r, d, b, pin: T.ins[karts[i]], pout: T.outs[karts[i]], y: 0, kart: karts[i], pace, bold: r(), wob: r() * TAU, bias: (r() - 0.5) * 0.5, err: 0.012 + 0.06 * (0.98 - pace), ph: 0, u: 0, x: b.x, z: b.z, a: b.a, v: 0, prog: S_OUT - L, off: 0.9, want: 0, side: 0, sideT: 0, slip: 0, spin: 0, spinT: 0, spinD: 1, cross: [], best: NEV, fin: 0, lapF: 1, bump: 0, him: !!d.him, late: 0 }; });
    this.him = this.karts.find(k => k.him) || null; const byX = this.karts.filter(k => !k.him).sort((p, q) => q.b.x - p.b.x); byX.forEach((k, i) => { k.go = S + 1 + i * 1.7; }); byX.forEach((k, i) => { k.grid = i; }); if (this.him) { this.him.grid = byX.length; this.him.go = NEV; }       // (the bay nearest the way out goes first, and so has the front of the grid)
    this.max = Math.ceil((HEAT.back + 60 + race - RACE) / DT / SAMPLE); this.buf = new Float32Array(this.max * N * F); this.write(0);
  }
  // he joins: the race is run again as far as now, and from here only as the clock goes
  join(t, name) { this.make(this.q); this.live = false; this.to(Math.max(this.S, t)); this.live = true; this.him.go = Math.max(t + 1.5, this.S + 1 + this.him.grid * 1.7); if (name) this.him.d.name = name; return this.him; }
  get home() { return this.karts.every(k => k.home || k.go === NEV); }
  get now() { return this.S + this.n * DT; }
  write(j) { if (j >= this.max) return; const B = this.buf; for (const k of this.karts) { const o = (j * this.N + k.i) * F; B[o] = k.x; B[o + 1] = k.z; B[o + 2] = k.a; B[o + 3] = k.v; B[o + 4] = k.prog; B[o + 5] = k.ph + (k.spin > 0 ? SPIN : 0); B[o + 6] = k.slip; B[o + 7] = k.y; } }
  // the race worked out as far as second t
  to(t) { const end = Math.min((this.max - 1) * SAMPLE, Math.floor((t - this.S) / DT) + 1); while (this.n < end) { this.step(); this.n++; if (this.n % SAMPLE === 0) this.write(this.n / SAMPLE); } return this; }
  step() {
    const T = this.T, L = T.L, { at, wrap } = T, t = this.now + DT, KS = this.karts, K = this.K; this.yellow = -1; for (const k of KS) if (k.spin > 0) this.yellow = Math.floor(wrap(k.prog) / L * 3);
    if (this.ext) { const h = this.ext; for (const k of KS) if (k.him) { k.ph = h.ph; k.x = h.x; k.z = h.z; k.a = h.a; k.v = h.v; k.y = h.y || 0; k.slip = h.slip || 0; k.spin = h.spin || 0; if (h.ph === PH.track) this.move(k, h.prog, t); k.off = h.off; } }
    for (const k of KS) if (!(k.him && this.ext)) this.drive(k, t, K);
    // nobody through anybody
    for (let i = 0; i < KS.length; i++) for (let j = i + 1; j < KS.length; j++) { const p = KS[i], q = KS[j]; if (p.ph !== PH.track || q.ph !== PH.track) continue; let ds = wrap(q.prog - p.prog); if (ds > L / 2) ds -= L; if (Math.abs(ds) > 5) continue; ds *= clamp(1 + at(T.c, wrap(p.prog)) * (p.off + q.off) / 2, 0.45, 1.1); const dd = q.off - p.off; if (Math.abs(ds) > 1.9 || Math.abs(dd) > 1.36) continue; const over = 1.36 - Math.abs(dd), deep = 1.9 - Math.abs(ds), sg = dd >= 0 ? 1 : -1, pe = p.him && this.ext, qe = q.him && this.ext; if (over < deep * 1.4) { const m = over * 0.5; if (!pe) p.off = clamp(p.off - sg * m * (qe ? 1.6 : 1), -HALF + 0.5, HALF - 0.5); if (!qe) q.off = clamp(q.off + sg * m * (pe ? 1.6 : 1), -HALF + 0.5, HALF - 0.5); } else { const back = ds > 0 ? p : q, front = ds > 0 ? q : p; if (!(back.him && this.ext)) { back.v = Math.min(back.v, front.v * (deep > 0.5 ? 0.85 : 0.96)); } } if (Math.abs(p.v - q.v) > 1.6 && t - Math.max(p.bump, q.bump) > 5) { p.bump = q.bump = t; this.events.push({ t, what: 'bump', a: p.i, b: q.i }); } }
  }
  // k's progress becomes p at second t: laps counted at the line
  move(k, p, t) { const L = this.T.L, was = k.prog; k.prog = p; const lap = k.cross.length; if (was < lap * L && p >= lap * L && t >= this.T0) { const c = t - DT * (p - lap * L) / Math.max(1e-6, p - was); if (k.cross.length) { const q = c - k.cross[k.cross.length - 1]; k.best = Math.min(k.best, q); } k.cross.push(c); if (c >= this.T1 && lap > 0) { if (this.flagged === NEV) { this.flagged = c; this.events.push({ t: c, what: 'flag', a: k.i }); } } if (c >= this.flagged && !k.fin) { k.fin = c; } k.lapF = 1 + (k.r() - 0.6) * k.err; if (!k.him && k.spinLap === undefined && !k.fin && lap > 0 && k.r() < 0.012 + 0.03 * (1 - k.pace) * 2) { k.spinAt = L * [0.23, 0.36, 0.48, 0.61, 0.73][Math.floor(k.r() * 5)] + lap * L; } } }
  drive(k, t, K) {
    const T = this.T, L = T.L, { at, wrap, place } = T, S_OUT = T.out, S_IN = T.in;
    const say = (what, x) => this.events.push({ t, what, a: k.i, ...x });
    if (k.ph === PH.bay) { if (t >= k.go && !k.fin && t < this.T1 && !k.away) { k.ph = PH.out; k.u = 0; } return; }
    if (k.ph === PH.out) { const p = k.pout; k.v = Math.min(5.2, k.v + 2.4 * DT); if (this.near(k, 2.6)) k.v = Math.max(0, k.v - 8 * DT); k.u += k.v * DT; p.at(k.u, k); if (k.u >= p.L) { k.ph = PH.track; k.off = T.outOff; k.prog = S_OUT - L; k.late = t > this.T0 ? 1 : 0; k.a = place(S_OUT, 0, tP).a; } return; }
    if (k.ph === PH.in) { const p = k.pin, rest = p.L - k.u, vm = Math.min(5.0, Math.sqrt(2 * 2.2 * Math.max(0, rest)) + 0.12); k.v = k.v > vm ? Math.max(vm, k.v - 5 * DT) : Math.min(vm, k.v + 2 * DT); if (this.near(k, 2.7)) k.v = Math.max(0, k.v - 9 * DT); k.u += k.v * DT; p.at(k.u, k); k.slip = 0; if (rest < 0.03) { k.ph = PH.bay; k.v = 0; k.away = true; k.home = t; k.x = k.b.x; k.z = k.b.z; k.a = k.b.a; } return; }
    const s = wrap(k.prog), line = at(T.d, s), form = t < this.T0; let want = line * 0.92 + k.bias * 0.6 + 0.16 * Math.sin(t * 0.7 + k.wob), top;
    if (k.spin > 0) { k.spin -= DT; k.v = Math.max(0, k.v - 7.5 * DT); const u = 1 - Math.max(0, k.spin) / k.spinT; k.slip = k.spinD * TAU * ease(Math.min(1, u * 1.25)); if (k.spin <= 0) { k.slip = 0; k.spin = 0; } }
    else {
      if (form) { const g = T.stand ? -(3.2 + (k.grid >> 1) * 2.9) : -(3.2 + k.grid * 2.5) + VR * (t - this.T0); top = T.stand ? clamp((g - k.prog) * 1.3, 0, 4.4) : t < this.T0 ? clamp(VR + (g - k.prog) * 0.55, 0, 7.6) : 99; if (k.prog > -46) want = (k.grid % 2 ? 1 : -1) * 1.15; } else if (k.fin) { top = 7.4; } else top = 99;
      let vt = at(this.vt, s) * k.pace * k.lapF * (1 - 0.05 * Math.min(2, Math.abs(k.off - line))); if (k.fin) vt = Math.min(vt * 0.8, top); else if (form) vt = Math.min(top, at(this.vt, s) * 0.9);
      if (this.yellow >= 0 && this.yellow === Math.floor(s / L * 3)) vt = Math.min(vt, 6.2);
      // who is just ahead, who is just behind
      let ahead = null, gap = 99, behind = null, bg = 99; for (const o of this.karts) { if (o === k || o.ph !== PH.track) continue; let ds = wrap(o.prog - k.prog); if (ds > L / 2) ds -= L; if (ds > 0 && ds < gap) { gap = ds; ahead = o; } else if (ds <= 0 && -ds < bg) { bg = -ds; behind = o; } }
      if (ahead) gap *= clamp(1 + at(T.c, s) * (k.off + ahead.off) / 2, 0.45, 1); let pull = K.pull; if (ahead && gap < 9 && !k.fin) {
        const dd = ahead.off - k.off, faster = vt - ahead.v; if (gap > 2.4 && gap < 7 && Math.abs(dd) < 1.1 && k.v > 7) pull *= 1.12;       // (a tow)
        const pass = !form && this.yellow < 0; if (pass && gap < 2.4 + k.v * 0.5 && (faster > 0.25 || ahead.spin > 0 || k.side)) { if (!k.side || t > k.sideT) { const rR = HALF - 0.6 - ahead.off, rL = ahead.off + HALF - 0.6; k.side = rR > 1.38 && (rR >= rL || rL <= 1.38 || line > ahead.off) ? 1 : rL > 1.38 ? -1 : 0; k.sideT = t + 1.6; } if (k.side) want = clamp(ahead.off + k.side * 1.45, -HALF + 0.55, HALF - 0.55); }
        if (Math.abs(dd) < 1.32) { const lim = ahead.v + (gap - 2.25) * (form ? 0.9 : 1.6); if (gap < 2.3 + Math.max(0, k.v - ahead.v) * 0.7) vt = Math.min(vt, Math.max(ahead.spin > 0 ? 1.5 : 0, lim)); }
      } else if (t > k.sideT) k.side = 0;
      if (behind && bg < 5 && !form && !k.fin) { if (behind.prog - k.prog > L * 0.5) { want = clamp(line + (line > 0 ? -1.3 : 1.3), -HALF + 0.6, HALF - 0.6); vt *= 0.94; k.blue = t; } else if (k.bold > 0.55 && bg < 3.4 && Math.abs(at(T.c, s + 9)) > 0.1) want = lerp(want, Math.sign(at(T.c, s + 9)) * (HALF - 0.9) * -1, 0.35); }      // (blue flag; holding the inside)
      k.v = k.v > vt ? Math.max(vt, k.v - K.brake * DT) : Math.min(vt, k.v + (pull * (1 - k.v / (K.top * 1.12)) - 9.81 * at(T.g, s)) * DT);
      if (k.fin) { const r = wrap(S_IN - 4 - s); if (r < (T.home ? 14 : 30)) want = T.inOff; }
      const c = at(T.lc, s) * k.v * k.v; k.slip += (clamp(c * (this.type === 'gas' ? 0.011 : 0.007) * (k.pace > 0.9 ? 1.5 : 1), -0.2, 0.2) - k.slip) * Math.min(1, DT * 4);
      if (k.spinAt !== undefined && k.prog >= k.spinAt && !k.fin) { k.spinAt = undefined; k.spinLap = k.cross.length; k.spinT = k.spin = 3.2; k.spinD = c > 0 ? 1 : -1; say('spin', { x: k.x, z: k.z }); }
    }
    const rate = Math.min(2.6, 0.24 * k.v + 0.1), dd = clamp((want - k.off) * 2.4, -rate, rate); k.do = (k.do || 0) + (dd - (k.do || 0)) * Math.min(1, DT * 5); k.off = clamp(k.off + k.do * DT, -HALF + 0.45, HALF - 0.45);
    const ds = k.v * DT / Math.max(0.4, 1 + at(T.c, s) * k.off), p = k.prog + ds; this.move(k, p, t); if (t < this.T0 && T.stand && this.T0 - t > 0 && k.v < 0.01) k.v = 0; place(p, k.off, k); k.a -= Math.atan2(k.do, Math.max(2, k.v));
    if (k.fin) { const r = wrap(S_IN - 4 - wrap(p)); if (r > L - 3 && t - k.fin > (T.home ? 0.4 : 4)) { k.ph = PH.in; k.u = 0; } }
  }
  // is there a kart just in front of this one in the pits?
  near(k, r) { const sx = Math.sin(k.a), sz = Math.cos(k.a); for (const o of this.karts) { if (o === k || o.ph === PH.bay) continue; const dx = o.x - k.x, dz = o.z - k.z, f = dx * sx + dz * sz; if (f > 0.3 && f < r && Math.abs(dx * sz - dz * sx) < 1.0) return true; } return false; }
  // kart i at second t, smoothly → out { x, z, a, v, prog, ph, spin, slip, bend }
  get(i, t, o = {}) {
    if (t > this.now && !this.live) this.to(t); const u = clamp((t - this.S) / (DT * SAMPLE), 0, Math.min(this.max - 1.001, Math.floor(this.n / SAMPLE) - 0.001)), j = Math.max(0, Math.floor(u)), k = u - j, B = this.buf, p = (j * this.N + i) * F, q = this.n >= SAMPLE ? p + this.N * F : p; if (this.n < SAMPLE) { const b = this.karts[i]; o.x = b.x; o.z = b.z; o.a = b.a; o.y = 0; o.v = 0; o.prog = b.prog; o.ph = b.ph; o.slip = o.bend = o.climb = 0; o.spin = false; return o; }
    o.x = lerp(B[p], B[q], k); o.z = lerp(B[p + 1], B[q + 1], k); o.y = lerp(B[p + 7], B[q + 7], k); o.climb = Math.hypot(B[q] - B[p], B[q + 1] - B[p + 1]) > 0.02 ? (B[q + 7] - B[p + 7]) / Math.hypot(B[q] - B[p], B[q + 1] - B[p + 1]) : 0; const da = turn(B[q + 2] - B[p + 2]); o.a = B[p + 2] + da * k; o.v = lerp(B[p + 3], B[q + 3], k); o.prog = lerp(B[p + 4], B[q + 4], k); const ph = B[p + 5]; o.spin = ph >= SPIN; o.ph = ph % SPIN; const s0 = B[p + 6], s1 = B[q + 6]; o.slip = Math.abs(s1 - s0) > 1 ? s0 : lerp(s0, s1, k); o.bend = o.v > 0.3 ? clamp(da / (DT * SAMPLE) / o.v, -0.4, 0.4) : 0; o.acc = (B[q + 3] - B[p + 3]) / (DT * SAMPLE); return o; }
  // the order at second t: [{ i, name, kart, laps, last, best, gap, fin }]
  board(t) { if (!this.live) this.to(t); const R = this.karts.filter(k => k.go !== NEV).map(k => { const c = k.cross.filter(x => x <= t), laps = Math.max(0, c.length - 1), L2 = c.map((x, i) => i ? x - c[i - 1] : 0).slice(1), o = this.get(k.i, t, tO), fin = k.fin && k.fin <= t ? k.fin : 0; return { i: k.i, name: k.d.name, him: k.him, kart: k.kart, laps, last: L2[L2.length - 1] || 0, best: L2.length ? Math.min(...L2) : 0, fin, prog: fin ? 1e6 * laps + (1e5 - (fin - this.T1)) : o.prog, p: o.prog, late: k.late }; }); const F2 = R.filter(r => r.fin).sort((a, b) => b.laps - a.laps || a.fin - b.fin), O = R.filter(r => !r.fin).sort((a, b) => b.p - a.p); return F2.concat(O).map((r, n) => (r.pos = n + 1, r)); }
}
const tP = {}, tO = {};
