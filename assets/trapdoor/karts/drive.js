// HIS KART: how it drives. Two axles, tyres that give up gently, the weight going forward under the brake and to the outside in a corner, a solid driven back axle; gas and electric pull differently.
// Forgiving by design: it slides, it can be spun if thrown about, it never turns over, and the barriers push it back. No three.js, no clock: step(dt, input). Heading a grows to the LEFT.
import { TRACKS, HALF, WALL, KART, clamp, lerp, turn } from './plan.js';
const M = 235, LF = 0.60, LR = 0.45, WB = LF + LR, IZ = 62, H = 0.27, GR = 9.81, SUB = 1 / 240;
export const SPEC = {
  gas: { top: 13.6, pull: 4.6, low: 0.5, idle: 1800, max: 6400, brake: 7.4, mu: 1.03, rearMu: 1.0, name: 'Gas' },          // slow off the line (the clutch bites), strong in the middle, loose on power
  electric: { top: 11.9, pull: 5.9, low: 1.0, idle: 0, max: 8200, brake: 7.8, mu: 1.03, rearMu: 1.05, name: 'Electric' } };     // everything at once from standstill, then it is spent
const tyre = al => Math.sin(1.42 * Math.atan(8.5 * al));                                                 // grip against slip: a rounded top, a soft fall
export class Drive {
  constructor(type, layout = 'A') { this.type = type; this.K = SPEC[type]; this.T = TRACKS[layout]; this.reset(0, 0, 0); }
  reset(x, z, a, v = 0, near = null) { Object.assign(this, { x, z, a, vx: v, vy: 0, r: 0, st: 0, thr: 0, brk: 0, ax: 0, ay: 0, rpm: this.K.idle, slide: 0, under: 0, kerb: 0, hit: 0, hitSide: 0, tow: 0, dist: 0, near: null, pitch: 0, roll: 0, shake: 0, y: 0, climb: 0 }); this.loc = this.T.find(x, z, near, {}, near === null ? 0 : null); this.near = this.loc.s; return this; }
  get v() { return Math.hypot(this.vx, this.vy); }
  // input: { steer −1 right … 1 left, gas 0…1, brake 0…1, limit (m/s or 0) }; others: [{ x, z, a, v }] he can bump
  step(dt, q, others) { this.hit = 0; this.bumped = -1; let n = Math.max(1, Math.round(dt / SUB)); const h = dt / n; while (n--) this.sub(h, q, others); return this; }
  sub(h, q, others) {
    const T = this.T, K = this.K, v = Math.abs(this.vx), kph = v; // the wheel turns at a hand's speed, and less far the faster he goes
    const most = lerp(0.52, 0.17, clamp((v - 2) / 11, 0, 1)) , want = clamp(q.steer, -1, 1) * most, rate = (Math.abs(want) < Math.abs(this.st) ? 3.4 : 2.1) * h; this.st += clamp(want - this.st, -rate, rate); this.thr += clamp(q.gas - this.thr, -8 * h, (this.type === 'gas' ? 4 : 9) * h); this.brk += clamp(q.brake - this.brk, -9 * h, 7 * h);
    // weight
    const kerbMu = this.kerb ? 0.9 : 1, Fzf = clamp(M * (GR * LR / WB - this.ax * H / WB), M * 1.2, M * 8.4), Fzr = M * GR - Fzf, mu = K.mu * kerbMu;
    // along
    let F = 0; const lim = q.limit || 99, x = v / K.top; if (this.thr > 0.01 && v < lim) { const curve = this.type === 'gas' ? Math.min(1, K.low + 0.22 * v) * (1 - Math.max(0, x - 0.45) * 0.95) : Math.min(1, 1.35 - x * 0.92); F = M * K.pull * this.thr * Math.max(0, curve) * (1 + 0.1 * this.tow); if (v > K.top * (1 + 0.04 * this.tow)) F = 0; } F -= M * (0.12 + 0.0035 * v * v * (1 - 0.3 * this.tow) + (this.thr < 0.05 ? (this.type === 'gas' ? 0.55 : 0.85) : 0)) * Math.sign(this.vx) * Math.min(1, v * 2); if (v > lim + 0.3) F -= M * 2.5;
    const B = this.brk * M * K.brake * Math.min(1, v * 3) * Math.sign(this.vx); if (q.brake > 0.5 && this.vx < 0.4 && !q.gas) F = this.vx > -1.6 ? -M * 1.6 : 0; let Fr = clamp(F - B * 0.62, -mu * Fzr * 0.96, mu * Fzr * 0.96), Ff = clamp(-B * 0.38, -mu * Fzf * 0.8, mu * Fzf * 0.8);
    // the hill and the banking
    { const t = T.a[Math.round(this.near / T.h) % T.N], up = T.at(T.g, this.near) * Math.cos(turn(this.a - t)); this.climb = up; Fr -= M * GR * up; }
    // across
    const u = Math.max(2.2, v), dir = this.vx < -0.2 ? -1 : 1, af = Math.atan2(this.vy + LF * this.r, u) - this.st * dir, ar = Math.atan2(this.vy - LR * this.r, u), cr = Math.sqrt(Math.max(0.12, 1 - (Fr / (mu * Fzr)) ** 2 * (this.type === 'gas' && Fr > 0 ? 1.25 : 1))), cf = Math.sqrt(Math.max(0.2, 1 - (Ff / (mu * Fzf)) ** 2)); let Yf = -mu * Fzf * tyre(af) * cf, Yr = -mu * K.rearMu * Fzr * tyre(ar * 1.12) * cr;
    const slow = clamp(v / 2.4, 0, 1); this.under = clamp(Math.abs(af) - 0.16, 0, 0.4) / 0.4 * slow; this.slide = clamp((Math.abs(ar) - 0.13) / 0.4, 0, 1) * slow;
    const ax = (Fr + Ff * Math.cos(this.st) - Yf * Math.sin(this.st)) / M, ay = (Yf * Math.cos(this.st) + Yr) / M + GR * T.at(T.bank, this.near) * Math.cos(turn(this.a - T.a[Math.round(this.near / T.h) % T.N])); this.ax += (ax - this.ax) * Math.min(1, h * 14); this.ay += (ay - this.ay) * Math.min(1, h * 14);
    this.vx += (ax + this.vy * this.r) * h; this.vy += (ay - this.vx * this.r) * h; const help = Math.abs(ar) > 0.32 ? 5.5 : 2.4; this.r += ((LF * Yf * Math.cos(this.st) - LR * Yr) / IZ - this.r * help * (0.35 + 0.65 * slow)) * h;
    if (v < 2.4) { const k = 1 - slow, rk = this.vx * Math.tan(this.st) / WB; this.r = lerp(this.r, rk, Math.min(1, k * 12 * h)); this.vy *= 1 - Math.min(1, k * 10 * h); if (v < 0.05 && !q.gas && !(q.brake && this.vx < 0.04)) this.vx = 0; }
    this.a = turn(this.a + this.r * h); const sa = Math.sin(this.a), ca = Math.cos(this.a), dx = (this.vx * sa + this.vy * ca) * h, dz = (this.vx * ca - this.vy * sa) * h; this.x += dx; this.z += dz; this.dist += this.vx * h;
    // where on the circuit; kerbs; the barriers
    const L = T.find(this.x, this.z, this.near, this.loc); this.near = L.s; const e = Math.abs(L.d); this.kerb = e > HALF - 0.62 && e < WALL ? (e > HALF - 0.4 ? 1 : 0.6) : 0; const tq2 = T.place(L.s, L.d, tp), ta = tq2.a; this.y = tq2.y; const rel = turn(this.a - ta), reach = 0.60 * Math.abs(Math.cos(rel)) + 0.86 * Math.abs(Math.sin(rel)), over = e + reach - WALL;
    if (over > 0) { const s = Math.sign(L.d), nx = Math.cos(ta) * s, nz = -Math.sin(ta) * s; /* the way back on to the track */ this.x += nx * over; this.z += nz * over; const wx = this.vx * sa + this.vy * ca, wz = this.vx * ca - this.vy * sa, vn = wx * nx + wz * nz; if (vn < 0) { const J = -vn * 1.22, tx = -nz, tz = nx, vt = wx * tx + wz * tz, gr = Math.min(Math.abs(vt), 0.16 * J + 0.05) * Math.sign(vt), ux = wx + nx * J - tx * gr, uz = wz + nz * J - tz * gr; this.vx = ux * sa + uz * ca; this.vy = ux * ca - uz * sa; const face = turn((Math.abs(rel) < Math.PI / 2 ? ta : ta + Math.PI) - this.a); this.r += clamp(face * 1.5, -1.2, 1.2) * Math.min(1, -vn * 0.5); if (-vn > 0.5) { this.hit = Math.max(this.hit, -vn); this.hitSide = s; } } }
    // the others: two round bumpers each
    if (others) for (let i = 0; i < others.length; i++) { const o = others[i]; if (!o || Math.abs(o.x - this.x) > 2.4 || Math.abs(o.z - this.z) > 2.4) continue; const os = Math.sin(o.a), oc = Math.cos(o.a); for (const p of ENDS) for (const w of ENDS) { const ax2 = this.x + this.fx(p, 0), az2 = this.z + this.fx(p, 1), bx = o.x + os * w, bz = o.z + oc * w, ex = ax2 - bx, ez = az2 - bz, d = Math.hypot(ex, ez), pen = 1.2 - d; if (pen <= 0 || d < 1e-4) continue; const nx = ex / d, nz = ez / d; this.x += nx * pen * 0.7; this.z += nz * pen * 0.7; const s2 = Math.sin(this.a), c2 = Math.cos(this.a), wx = this.vx * s2 + this.vy * c2, wz = this.vx * c2 - this.vy * s2, vn = (wx - o.v * os) * nx + (wz - o.v * oc) * nz; if (vn < 0) { const J = -vn * 0.72, ux = wx + nx * J, uz = wz + nz * J; this.vx = ux * s2 + uz * c2; this.vy = ux * c2 - uz * s2; this.r += clamp((p > 0 ? 1 : -1) * (nx * c2 - nz * s2) * J * 0.35, -1.4, 1.4); if (-vn > 0.4 && -vn > this.hit) { this.hit = -vn; this.bumped = i; } } } }
    const rp = this.type === 'gas' ? Math.max(K.idle + 1500 * this.thr * Math.max(0, 1 - v / 4), K.max * (0.12 + 0.86 * v / K.top) + 500 * this.slide * this.thr) : K.max * v / K.top; this.rpm += (rp - this.rpm) * Math.min(1, h * 12); void kph;
  }
  fx(k, z) { return (z ? Math.cos(this.a) : Math.sin(this.a)) * k; }
}
const ENDS = [0.36, -0.36], tp = {};
// a driver who follows the racing line with the same wheel and pedals: for the tests, and for showing how it is done
export function pilot(D, vt, k = 1, o = {}) { const { place, at } = D.T, T = D.T, s = D.near, look = 1.9 + D.v * 0.26, p = place(s + look, at(T.d, s + look), tq), a = Math.atan2(p.x - D.x, p.z - D.z), e = turn(a - D.a), v = D.v, want = at(vt, s + 0.6 + v * 0.05) * k, most = lerp(0.52, 0.17, clamp((v - 2) / 11, 0, 1)); o.steer = clamp(Math.atan(2 * WB * Math.sin(e) / look) * 1.35 / most, -1, 1); o.gas = v < want - 0.1 ? clamp((want - v) * 1.4, 0.15, 1) : 0; o.brake = v > want + 0.35 ? clamp((v - want) * 0.7, 0, 1) : 0; return o; }
const tq = {};
