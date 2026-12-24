// THE FOUR GAMES, as figures: what comes at the player and when, what they do about it, what it scores. The names and the games are ours. Pure, seconds from the start of the round.
// A visitor's round (makeRun) is worked out whole from its seed: the same list moves the body in the bay (track) and draws the picture on the bay's screen (worlds.js), so the two always agree.
// His own round has the same shape, its results filled in as he plays (his.js). The game's floor: x to the player's right, z behind them, y up; q is how far they have turned to the right.
import { PLANKL } from './plan.js';
export const GAMES = {
  shard: { name: 'SHARDLINE', line: 'Cut the glass on the beat', c: '#ff9a3c', c2: '#58c8ff', how: 'Sweep your look across each shape, the way its arrow points. S ducks under a bar.' },
  plank: { name: 'NINETY FLOORS UP', line: 'One plank. One kite. Do not look down', c: '#ff7a5c', c2: '#ffd48a', how: 'W edges out, S edges back. A and D lean against the wind. Click to take what is at the end.' },
  reef: { name: 'LANTERN REEF', line: 'A slow dive among things that glow', c: '#3fe0c0', c2: '#8ab8ff', how: 'Look about you. Hold the lamp on a creature until the ring closes: the rare ones are shy.' },
  hex: { name: 'HEXES AT DAWN', line: 'Bow, turn, ten paces, wands', c: '#c88aff', c2: '#ffd070', how: 'Click to cast where you look. A and D step aside, S ducks, Space holds a ward.' } };
export const KEYS = Object.keys(GAMES);
export const mul = seed => { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
export const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ease = k => (k = cl(k), k * k * (3 - 2 * k)), mix = (a, b, k) => a + (b - a) * k;
// when in each movement of the body the thing itself happens (moves.js draws them so)
export const SLASH = { at: 0.35, dur: 0.80 }, DUCK = { dur: 1.3, drop: 0.42 }, CAST = { at: 0.45, dur: 1.0 }, REACH = { at: 1.1, dur: 2.0 }, FLINCH = 0.9;
export const EYE = 1.62;

/* ---- one list of what the body does */
function body() {
  const S = []; let t = 0, x = 0, z = 0, q = 0; const B = { S, get t() { return t; }, get x() { return x; }, get z() { return z; }, get q() { return q; },
    till(pose, b) { if (b > t + 1e-6) { S.push({ a: t, b, pose, x0: x, z0: z, x1: x, z1: z, q0: q, q1: q }); t = b; } return B; }, be: (pose, d) => B.till(pose, t + d),
    to(nx, nz, d, pose) { S.push({ a: t, b: t + d, pose, x0: x, z0: z, x1: nx, z1: nz, q0: q, q1: q }); t += d; x = nx; z = nz; return B; }, turn(nq, d, pose = 'vr-ready') { S.push({ a: t, b: t + d, pose, x0: x, z0: z, x1: x, z1: z, q0: q, q1: nq }); t += d; q = nq; return B; } }; return B;
}
export const find = (S, t) => { let lo = 0, hi = S.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (S[m].a <= t) lo = m; else hi = m - 1; } return S[lo]; };
const HITS = [0.70, 0.83, 0.92, 0.97];

/* ---- SHARDLINE: glass on the beat, a hundred to the minute */
export const BEAT = 0.6, FLY = 2.2, SPEED = 11, PLANE = -0.80;
const DIRS = [[0, -1], [0, 1], [-1, 0], [1, 0], [-0.707, -0.707], [0.707, -0.707]];
export function chart(seed, T, every = 2) {        // every: beats between shapes
  const r = mul(seed ^ 0x51a4d), notes = [], bars = []; let hand = 1, x = 0, n = 0;
  for (let i = 5; i * BEAT < T - 3; i += every) { n++; if (n % 13 === 0) { bars.push({ t: i * BEAT }); i += every > 1 ? 1 : 2; continue; } if (n % 7 === 0) x = [-0.16, 0, 0.16][Math.floor(3 * r())]; hand = r() < 0.82 ? 1 - hand : hand; const d = DIRS[Math.floor(DIRS.length * r())], y = [1.12, 1.36, 1.58][Math.floor(3 * r())]; notes.push({ t: i * BEAT, hand, x: x + (hand ? 1 : -1) * (0.12 + 0.26 * r()), y, d, base: x }); }
  return { notes, bars };
}
function shardRun(R, r) {
  const { notes, bars } = R.chart = chart(R.seed, R.T), B = body(), L = notes.concat(bars).sort((a, b) => a.t - b.t); let combo = 0;
  for (const e of L) {
    if (!e.d) { B.till('vr-ready', e.t - 0.62); B.be('vr-duck', DUCK.dur); R.ducks.push(e.t - 0.62); if (r() < HITS[R.skill] + 0.03) R.pts.push({ t: e.t, n: 50, w: 'Under' }); else { combo = 0; R.pts.push({ t: e.t, n: 0, w: 'Bonk', bad: 1 }); } continue; }
    if (Math.abs(B.x - e.base) > 0.01) B.to(e.base, 0, Math.min(0.36, e.t - SLASH.at - B.t), 'vr-ready'); B.till('vr-ready', e.t - SLASH.at); B.be(e.hand ? 'vr-slash-r' : 'vr-slash-l', SLASH.dur);
    e.hit = r() < HITS[R.skill]; e.at = e.t + 0.05 * (r() - 0.5); if (e.hit) { combo++; const m = combo > 16 ? 4 : combo > 8 ? 3 : combo > 3 ? 2 : 1; R.pts.push({ t: e.at, n: Math.round((60 + 40 * r()) * m), w: m > 1 ? '×' + m : 'Cut', x: e.x, y: e.y }); } else { combo = 0; e.off = r() < 0.5 ? -1 : 1; }
  }
  B.till('vr-ready', R.T); R.track = B.S;
}
/* ---- NINETY FLOORS UP: along the plank, take the thing at the end, bring it back */
export const FETCH = ['kite', 'birdcage', 'teapot', 'balloon'];
function plankRun(R, r) {
  const B = body(); R.trips = []; R.gusts = []; let n = 0; B.be('vr-ready', 2.5);
  while (true) {
    const v = 0.075 + 0.018 * R.skill + 0.02 * r(), need = 2 * PLANKL / v + 26; if (B.t + need > R.T - 3) break; const T = { a: B.t, thing: FETCH[n++ % 4] };
    const go = (from, to) => { const legs = 3; for (let i = 1; i <= legs; i++) { const z = from + (to - from) * i / legs; B.to(0, z, Math.abs(to - from) / legs / v, 'vr-edge'); if (i < legs) { const w = { t: B.t + 0.5, d: r() < 0.5 ? -1 : 1, k: 0.5 + 0.5 * r() }; R.gusts.push(w); B.be('vr-balance', 0.6); w.scare = r() > 0.35 + 0.15 * R.skill; B.be(w.scare ? 'vr-flinch' : 'vr-balance', FLINCH); B.be('vr-balance', 0.8 + 1.4 * r()); if (w.scare) R.pts.push({ t: w.t + 0.4, n: -10, w: 'Wobble', bad: 1 }); } } };
    go(0, -PLANKL); B.be('vr-balance', 0.8); T.got = B.t + REACH.at; B.be('vr-reach', REACH.dur); R.pts.push({ t: T.got, n: 150, w: 'Got it' }); B.turn(Math.PI, 2.4, 'vr-balance'); go(-PLANKL, 0); T.home = B.t; R.pts.push({ t: B.t, n: 100, w: 'Safe' }); B.turn(2 * Math.PI, 2.0); S0(B); B.be('vr-ready', 2.2); T.b = B.t; R.trips.push(T);
  }
  B.till('vr-ready', R.T); R.track = B.S;
}
const S0 = B => { B.turn(0, 0); B.S.pop(); };
/* ---- LANTERN REEF: things swim by, near enough for the lamp */
export const FAUNA = [['moonfish', 40], ['ribbon eel', 60], ['paper ray', 80], ['lantern jelly', 70], ['glass seahorse', 120], ['old turtle', 90], ['the whale', 200]];
export function creatures(seed, T, gap = 8) { const r = mul(seed ^ 0x77e1), L = []; let q = 0; for (let t = 6, i = 0; t < T - 6; t += gap * (0.85 + 0.4 * r()), i++) { const k = i % 7 === 5 ? 6 : Math.floor(6 * r()); q = cl(q + (r() < 0.5 ? -1 : 1) * (0.5 + 0.8 * r()), -1.35, 1.35); L.push({ t, k, q, d: k === 6 ? 13 : 2.6 + 1.6 * r(), y: k === 6 ? 3.6 : 1.2 + 0.9 * r(), w: (r() < 0.5 ? -1 : 1) * (k === 6 ? 0.05 : 0.07), span: gap * 1.15, ph: r() * 6 }); } return L; }
export const creatureAt = (c, t, o) => { const u = t - c.t, q = c.q + c.w * u, d = c.d + (Math.abs(u) > 3 ? (Math.abs(u) - 3) ** 1.6 * 1.1 : 0); o.x = Math.sin(q) * d; o.z = -Math.cos(q) * d; o.y = c.y + 0.12 * Math.sin(u * 0.9 + c.ph); o.q = q; o.on = Math.abs(u) < c.span; o.yaw = q + (c.w > 0 ? 1 : -1) * Math.PI / 2; return o.on; };
function reefRun(R, r) {
  const B = body(); R.fauna = creatures(R.seed, R.T); B.be('vr-swim', 3); for (const c of R.fauna) { B.till('vr-swim', c.t - 1.7); if (c.k === 6) { B.turn(c.q, 1.1, 'vr-swim'); B.be('vr-flinch', FLINCH); } else B.turn(c.q, 1.3); const got = c.t + 1.7 + 0.5 * r(); c.got = r() < 0.6 + 0.12 * R.skill ? got : null; B.till('vr-ready', got - 0.6); B.be('vr-reach', REACH.dur); if (c.got) R.pts.push({ t: got, n: FAUNA[c.k][1], w: FAUNA[c.k][0] }); }
  B.till('vr-swim', R.T); R.track = B.S;
}
/* ---- HEXES AT DAWN: his bolt, then yours; out of the way or behind the ward */
export const BOLT = 0.9, FOE = -8.5, HEARTS = 4;
export const foeX = (seed, t) => 1.5 * Math.sin(t * 0.43 + seed % 7) + 0.9 * Math.sin(t * 0.97 + seed % 5);
function hexRun(R, r) {
  const B = body(); R.bolts = []; R.bouts = []; let me = HEARTS, foe = HEARTS, a = 2; B.be('vr-ready', 3);
  while (B.t < R.T - 6) {
    if (r() < 0.5) {       // the foe casts
      const how = ['left', 'right', 'duck', 'ward'][Math.floor(4 * r())], t = B.t + 0.75, ok = r() < 0.5 + 0.14 * R.skill, land = t + BOLT, lx = how === 'left' ? 0.14 : how === 'right' ? -0.14 : 0; R.bolts.push({ t, land, foe: true, hit: !ok, x: B.x + lx, y: how === 'duck' ? 1.62 : 1.35, how }); const late = ok ? 0 : 0.3;
      if (how === 'duck') { B.till('vr-ready', land - 0.5 + late); R.ducks.push(B.t); B.be('vr-duck', DUCK.dur); } else if (how === 'ward') { B.till('vr-ready', land - 0.45 + late); R.wards.push([B.t, B.t + 1]); B.be('vr-ward', 1.0); } else { B.till('vr-ready', land - 0.42 + late); const nx = cl(B.x + (how === 'left' ? -0.3 : 0.3), -0.3, 0.3); B.to(nx, 0, 0.4, 'vr-ready'); B.be(ok ? 'vr-ready' : 'vr-flinch', FLINCH); }
      if (!ok) { me--; R.pts.push({ t: land, n: 0, w: 'Ouch', bad: 1 }); } else R.pts.push({ t: land, n: 20, w: how === 'ward' ? 'Warded' : 'Missed you' });
    } else { B.be('vr-cast', CAST.dur); const t = B.t - CAST.dur + CAST.at, hit = r() < 0.45 + 0.13 * R.skill; R.bolts.push({ t, land: t + BOLT, foe: false, hit }); if (hit) { foe--; R.pts.push({ t: t + BOLT, n: 60, w: 'Hit' }); } }
    if (!foe || !me) { const t = Math.max(B.t, R.bolts[R.bolts.length - 1].land); R.bouts.push({ a, b: t, won: !foe }); if (!foe) R.pts.push({ t: t + 0.01, n: 200, w: 'Duel won' }); a = t + 3.2; me = foe = HEARTS; B.till('vr-ready', t + 4); } else B.be('vr-ready', 0.4 + 0.7 * r());
  }
  R.bouts.push({ a, b: 1e9, won: false }); B.till('vr-ready', R.T); R.track = B.S;
}
export function makeRun(g, seed, { skill = 1, T = 150, k = 1 } = {}) { const R = { g, seed, skill, T, k, track: [], pts: [], ducks: [], wards: [] }, r = mul(seed); ({ shard: shardRun, plank: plankRun, reef: reefRun, hex: hexRun })[g](R, r); R.pts.sort((a, b) => a.t - b.t); return R; }
export function scoreAt(R, t) { let n = 0; for (const p of R.pts) { if (p.t > t) break; n = Math.max(0, n + p.n); } return n; }
export const lastPt = (R, t, w = 1.2) => { let q = null; for (const p of R.pts) { if (p.t > t) break; q = p; } return q && t - q.t < w ? q : null; };
export const heartsAt = (R, t) => { let a = 0; for (const b of R.bouts) if (b.b < t - 3.2) a = b.b; let me = HEARTS, foe = HEARTS; for (const b of R.bolts) if (b.land <= t && b.land > a && b.hit) b.foe ? me-- : foe--; return [Math.max(0, me), Math.max(0, foe)]; };
export const duckAt = (R, t) => { let d = 0; for (const a of R.ducks) { const u = t - a; if (u > 0 && u < DUCK.dur) d = Math.max(d, ease(u / 0.3) * (1 - ease((u - 0.9) / 0.4))); } return d; };

/* ---- where the body is: the pose, the place, the turn */
export function bodyAt(R, t, o) { const s = find(R.track, t), u = cl((t - s.a) / Math.max(1e-6, s.b - s.a)), e = s.pose === 'vr-edge' ? u : ease(u); o.pose = s.pose; o.since = t - s.a; o.x = mix(s.x0, s.x1, e); o.z = mix(s.z0, s.z1, e); o.q = mix(s.q0, s.q1, ease(u)); o.d = s.pose === 'vr-edge' ? Math.abs(o.z) : 0; return o; }
/* ---- what their eyes and hands are doing, for the picture on the screen: { x, y, z, q, p, R: { p, d }, L: { p, d } } */
const b_ = {}, c_ = {}, set3 = (a, x, y, z) => { a[0] = x; a[1] = y; a[2] = z; return a; }, nrm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; a[0] /= l; a[1] /= l; a[2] /= l; return a; };
export const newView = () => ({ x: 0, y: EYE, z: 0, q: 0, p: 0, roll: 0, R: { p: [0.2, 1.1, -0.4], d: [0, 0, -1] }, L: { p: [-0.2, 1.1, -0.4], d: [0, 0, -1] }, ward: 0, lamp: 0 });
// a blade's tip as it goes through a shape at n.at, along its arrow; the hand follows
export function swing(H, n, w, side, x, y) { const u = cl((w) / 0.24, -1, 1), k = 1 - ease(Math.abs(w) / 0.5), off = n.hit === false ? 0.32 * n.off : 0, tx = n.x + n.d[0] * u * 0.55 - n.d[1] * off, ty = n.y + n.d[1] * u * 0.55 + n.d[0] * off, px = x + side * 0.22 + (n.x - x) * 0.35 * k, py = y - 0.46 + (n.y - y + 0.3) * 0.4 * k, pz = -0.30 - 0.12 * k; set3(H.p, px, py, pz); set3(H.d, mix(side * 0.18, tx - px, k), mix(0.55, ty - py, k), mix(-0.8, PLANE - pz, k)); nrm(H.d); }
export function viewAt(R, t, v) {
  const b = bodyAt(R, t, b_), dr = duckAt(R, t); v.x = b.x; v.z = b.z; v.q = b.q; v.p = 0; v.roll = 0; v.ward = 0; v.lamp = 0; v.y = EYE - DUCK.drop * dr + 0.008 * Math.sin(t * 1.9);
  const rest = (H, s, dy = 0) => { const c = Math.cos(v.q), sn = Math.sin(v.q), rx = s * 0.21, rz = -0.40; set3(H.p, v.x + c * rx - sn * rz, v.y - 0.44 + dy + 0.01 * Math.sin(t * 2.3 + s), v.z + sn * rx + c * rz); set3(H.d, Math.sin(v.q) + 0.05 * s, 0.05, -Math.cos(v.q)); nrm(H.d); }; rest(v.R, 1); rest(v.L, -1);
  if (R.g === 'shard') { v.p = -0.08 - 0.05 * dr; for (const [s, H] of [[1, v.R], [0, v.L]]) { let n = null, bw = 9; for (const e of R.chart.notes) { if (e.t > t + 0.6) break; if ((e.hand ? 1 : 0) === s && Math.abs(e.at - t) < bw) { bw = Math.abs(e.at - t); n = e; } } if (n && bw < 0.5) { swing(H, n, t - n.at, s ? 1 : -1, v.x, v.y); v.q += (n.x - v.x) * 0.10 * (1 - ease(bw / 0.5)); } else { H.d[1] = 0.55; nrm(H.d); } } }
  else if (R.g === 'plank') { let w = 0; for (const g of R.gusts) { const u = t - g.t; if (u > 0 && u < 2.2) w += g.d * g.k * Math.sin(Math.min(1, u / 0.3) * 1.57) * (1 - u / 2.2) * (g.scare ? 1 : 0.4); } v.roll = 0.12 * w + 0.012 * Math.sin(t * 1.1); v.x += 0.05 * w; const out = cl(-v.z / PLANKL); v.p = -0.16 - 0.30 * out + (b.pose === 'vr-reach' ? 0.34 : 0) + 0.05 * Math.sin(t * 0.7); const c = Math.cos(v.q), s = Math.sin(v.q); for (const [k, H] of [[1, v.R], [-1, v.L]]) if (b.pose !== 'vr-ready') { const rx = k * 0.52, rz = -0.34; set3(H.p, v.x + c * rx - s * rz, v.y - 0.36 + 0.09 * k * w + 0.02 * Math.sin(t * 2 + k), v.z + s * rx + c * rz); } if (b.pose === 'vr-reach') { const u = ease(b.since / REACH.at) * (1 - ease((b.since - 1.4) / 0.6)); set3(v.R.p, mix(v.R.p[0], v.x + 0.05, u), mix(v.R.p[1], v.y - 0.10, u), mix(v.R.p[2], v.z - 0.60, u)); } }
  else if (R.g === 'reef') { v.p = 0.05 + 0.08 * Math.sin(t * 0.31); let n = null; for (const c of R.fauna) if (t > c.t - 1.7 && t < c.t + 3.4) n = c; if (n) { creatureAt(n, t, c_); const k = ease((t - n.t + 1.7) / 1.2) * (1 - ease((t - n.t - 2.8) / 0.6)); v.p = mix(v.p, Math.atan2(c_.y - v.y, n.d), k); v.lamp = k; const dq = c_.q - v.q; set3(v.R.d, Math.sin(v.q + dq * k), Math.sin(v.p) * k, -Math.cos(v.q + dq * k)); nrm(v.R.d); } if (b.pose === 'vr-swim') { const u = Math.sin(b.since * 1.57); v.L.p[0] -= 0.22 * u * Math.cos(v.q); v.L.p[1] += 0.12; } }
  else { const fx = foeX(R.seed, t); v.q = Math.atan2(fx - v.x, -FOE) * 0.8; v.p = -0.03; for (const H of [v.R, v.L]) set3(H.d, Math.sin(v.q), 0.12, -Math.cos(v.q)); if (b.pose === 'vr-cast') { const u = b.since, k = u < CAST.at ? -ease(u / 0.3) * (1 - ease((u - 0.3) / 0.15)) : 1 - ease((u - CAST.at) / 0.5); v.R.p[2] -= 0.24 * k; v.R.p[1] += 0.16 * Math.abs(k); v.R.d[1] = k < 0 ? 0.9 : 0.05; nrm(v.R.d); } for (const [a, e] of R.wards) if (t > a && t < e) { const k = ease((t - a) / 0.2) * (1 - ease((t - e + 0.25) / 0.25)); v.ward = k; v.L.p[2] -= 0.18 * k; v.L.p[1] += 0.2 * k; } }
  return v;
}
