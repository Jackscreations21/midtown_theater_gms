// WHO WORKS AT THE FESTIVAL: the stallholders, the stewards, first aid, the acts on the stage, those who build it before dawn and sweep it up at night, and the vans. Pure, by the second.
import { rng, hash, clamp, smooth, hm } from './when.js'; import { STAGE, STEPS, LIGHT, INFO, AID, SZ, NZ, WEST, EAST, BINS } from './plan.js';
// the acts: invented. roles are the movements of the clubs' people (assets/venues/clubs/moves.js) and the city's
const ACTS = [
  { id: 'brass', name: 'The Fire Escape Brass Band', roles: ['trumpet', 'trumpet', 'sax', 'sax', 'drums', 'trumpet'], bpm: 112 }, { id: 'dance', name: 'Miss Tamsin’s Tap and Jazz', roles: ['dance', 'dance', 'dance', 'dance', 'dance', 'dance', 'dance', 'teach'], bpm: 118, kids: 7 },
  { id: 'duo', name: 'Marrow & Finch', roles: ['guitar', 'voice'], bpm: 92 }, { id: 'magic', name: 'Mister Umbrella and His Hat', roles: ['mic-act'], bpm: 100 }, { id: 'choir', name: 'The Third Floor Choir', roles: ['sway', 'sway', 'voice', 'sway', 'sway', 'sway', 'sway'], bpm: 84 }, { id: 'band', name: 'Paper Umbrellas', roles: ['guitar', 'bass', 'drums', 'voice'], bpm: 120 },
];
const HOURS = ['10:45', '12:00', '13:15', '14:30', '15:45', '17:00', '18:15'], FOR = { winter: ['choir', 'brass', 'magic', 'dance', 'duo', 'choir', 'brass'] };
export const NAMES = Object.fromEntries(ACTS.map(a => [a.id, a.name]));
const memoA = new Map();
export function actsOf(F) {
  const k = F.date + F.id; if (memoA.has(k)) return memoA.get(k); const r = rng(hash(k + '|acts')); let order = FOR[F.key]; if (!order) { order = ['magic', 'dance', 'duo', 'brass', 'choir', 'band', 'brass'].map(x => [r(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]); for (let i = 1; i < 7; i++) if (order[i] === order[i - 1]) [order[i], order[(i + 2) % 7]] = [order[(i + 2) % 7], order[i]]; }
  const L = HOURS.map((h, i) => { const A = ACTS.find(a => a.id === order[i]), a = hm(h), b = a + 40 * 60, one = A.id === 'magic' ? 300 : 210, gap = 22; return { ...A, a, b, i, song(t) { const u = (t - a) % (one + gap); return { on: u < one, u, n: Math.floor((t - a) / (one + gap)), beat: u * A.bpm / 60 }; } }; }); if (memoA.size > 6) memoA.clear(); memoA.set(k, L); return L;
}
// where the members of an act stand on the stage: [u, z]
const SPOTS = { 1: [[0, 0.45]], 2: [[-0.75, 0.4], [0.6, 0.4]], 4: [[-1.7, 0.35], [1.75, 0.3], [0.1, -0.55], [0, 0.6]], 6: [[-1.9, 0.35], [-1.0, 0.5], [1.0, 0.5], [1.9, 0.35], [0, -0.6], [0, 0.65]], 7: [[-1.9, 0], [-1.2, 0.05], [0, 0.6], [1.2, 0.05], [1.9, 0], [-0.62, -0.35], [0.62, -0.35]], 8: [[-2, 0.55], [-0.7, 0.55], [0.7, 0.55], [2, 0.55], [-1.4, -0.35], [0, -0.35], [1.4, -0.35], [2.75, -0.2]] };
export function makeWork(data, cal) {
  const D = cal.D, o = {}, S = {};
  const way = (P, d, q) => { let s = d; for (let i = 1; i < P.length; i++) { const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (s <= l || i === P.length - 1) { const f = clamp(s / l, 0, 1); q.x = P[i - 1][0] + (P[i][0] - P[i - 1][0]) * f; q.z = P[i - 1][1] + (P[i][1] - P[i - 1][1]) * f; q.yaw = Math.atan2(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return s > l + 0.01; } s -= l; } return true; };
  const say = (seed, t, L, n = 11) => L[hash(seed + '|' + Math.floor(t / n + (seed % 89) / 89)) % L.length], put0 = (id, w, put) => { o.y ??= 0; put(id, w, o); };
  const still = (id, w, x, z, yaw, pose, put, y = 0, d = 0) => { o.x = x; o.y = y; o.z = z; o.yaw = yaw; o.pose = pose; o.d = d; o.sit = false; o.eats = false; put(id, w, o); };
  const HOT = new Set(['hot', 'drink', 'treat']);
  // Everybody who works, at t. busy(i): is anybody at stall i's counter
  function people(F, stalls, t, put, busy = () => false) {
    const day = F.day; let n = 0; const P = (...a) => { n++; still(...a, ); };
    /* the stallholders: there from just before their tent goes up, gone when it is down. They come and go along the road from the east */
    stalls.forEach(s => {
      cal.stall(s.i, day, t, S); const a = day ? S.stockAt - 420 : S.set - 120, b = day ? S.strike + 260 : S.pack + 620, N = s.side === 'n' ? 1 : -1, bz = s.z + N * 0.62, w = { seed: hash(s.name), work: s.kind, i: s.i, kid: false }; const side = s.u + (BINS.some(q => Math.abs(q[0] - s.u - 1.75) < 0.6 && (q[1] > -10) === (N > 0)) ? -1.75 : 1.75), E = [[330 + (s.i % 5) * 3, WEST + 0.9], [side, WEST + 0.9], [side, bz]], len = 330 - s.u + 4; const gap = N > 0 ? E : [[330 + (s.i % 5) * 3, EAST - 0.7], [side, EAST - 0.7], [side, bz]];
      if (t < a - len / 1.35 || t > b + len / 1.35) return; if (t < a || t > b) { const d = t < a ? 1.35 * (t - (a - len / 1.35)) : len - 1.35 * (t - b); const q = { }; way(gap, Math.max(0, d), q); if (q.x > 322) return; P('s' + s.i, w, q.x, q.z, t < a ? q.yaw : q.yaw + Math.PI, 'walk', put, 0, t < a ? d : len - d); return; }
      const face = N > 0 ? Math.PI : 0, open = S.stock > 0.95, k = open ? (busy(s.i) ? say(w.seed, t, HOT.has(s.kind) ? ['serve', 'serve', 'reach'] : ['talk', 'reach', 'talk'], 6) : say(w.seed, t, ['stand', 'fold', 'serve', 'stand', 'talk'], 14)) : say(w.seed, t, ['reach', 'serve', 'carry', 'reach'], 8), dx = open ? 0.55 * Math.sin(Math.floor(t / 23 + w.seed % 7) * 2.1 + w.seed) * 0.6 : 0; P('s' + s.i, w, s.u - 0.35 * N + dx, bz - N * 0.45, open || k === 'carry' ? face : face + 1.2 * Math.sin(Math.floor(t / 13) + w.seed), k === 'carry' ? 'reach' : k, put); if (s.q && s.kind === 'hot' && t > S.stockAt - 300 && t < S.pack + 400) P('t' + s.i, { ...w, seed: w.seed + 5 }, s.u + 0.75, bz + N * 0.3, face + 0.5 * Math.sin(t / 17 + s.i), say(w.seed + 5, t, ['serve', 'serve', 'reach'], 9), put);
    });
    const on = t > D.shut + 300 && (day ? t < D.clear - 60 : true), O2 = t > 8.6 * 3600 && t < 20.4 * 3600;
    /* the stewards at the two closures; two who walk the street through the day */
    if (on || day) LIGHT.forEach((l, e) => { if (day && t > D.clear - 60) return; const out = e ? 1 : -1; for (const k of O2 ? [0, 1] : [0]) P(`st${e}${k}`, { seed: 71 + e * 2 + k, work: 'steward' }, l.u + out * 0.35, l.z + (k ? -0.75 : 0.75) * 0.93, (e ? Math.PI / 2 : -Math.PI / 2) + 0.4 * Math.sin(Math.floor(t / 19) + k), say(71 + k + e * 2, t, ['stand', 'fold', 'talk', 'stand']), put); });
    if (O2) { P('info', { seed: 91, work: 'info' }, INFO.u - 0.4, INFO.z + 0.3, Math.PI, say(91, t, ['talk', 'stand', 'point', 'stand']), put); P('aid0', { seed: 93, work: 'aid' }, AID.u - 0.5, AID.z + 0.4, Math.PI, say(93, t, ['stand', 'fold', 'talk']), put); P('aid1', { seed: 96, work: 'aid' }, AID.u + 0.6, AID.z + 0.7, Math.PI - 0.5, say(96, t, ['stand', 'write', 'stand']), put); }
    /* the acts */
    for (const A of actsOf(F)) { if (t < A.a - 60 || t > A.b + 45) continue; const L = SPOTS[A.roles.length], sg = A.song(clamp(t, A.a, A.b - 1)), playing = t >= A.a && t < A.b && sg.on; A.roles.forEach((R, i) => { const [du, dz] = L[i], x = STAGE.u + du, z = STAGE.z + dz, w = { seed: hash(A.name + i), kid: A.kids > i, act: A.id, role: R }, id = 'a' + A.i + '.' + i, Q = [[STEPS[0], STEPS[1] + 0.9], [STEPS[0], STEPS[1]], [STAGE.u + STAGE.w / 2 - 0.35, STEPS[1]], [x, STEPS[1] + 0.1 + 0.02 * i], [x, z]], q = {}; const lead = t < A.a ? A.a - 8 - i * 1.6 : A.b + 4 + i * 1.6, len = 1 + Math.abs(STEPS[0] - x) + Math.abs(z - STEPS[1]) + 0.6; let d = t < A.a ? len - (lead - t) * 1.0 : len - (t - lead) * 1.0;
      if (t < A.a || t > A.b) { if (d < 0) return; if (d < len) { way(Q, d, q); const up = STAGE.h * clamp((STAGE.u + STAGE.w / 2 + 0.75 - q.x) / 0.7, 0, 1); P(id, w, q.x, q.z, t < A.a ? q.yaw : q.yaw + Math.PI, 'walk', put, up, d); return; } }
      let pose = R === 'teach' ? (playing ? 'bop' : 'clap') : playing ? R : R === 'drums' ? 'drums' : R === 'voice' ? 'mic-tell' : R === 'mic-act' ? 'mic-act' : 'stand'; o.off = 0; P(id, w, x, z, R === 'drums' ? 0 : 0.10 * -du, pose, put, STAGE.h, 0); }); }
    /* before dawn: eight put out the barriers and the arches; after ten at night: four with brooms, in step along the road */
    if (!day && t > D.shut - 200 && t < D.shut + 2400) for (let i = 0; i < 6; i++) { const L = i % 2 ? 1 : -1, u = i < 3 ? 1 + i * 0.4 : 164.5 + i * 0.3, T = 26 + i * 3, ph = ((t + i * 9) % T) / T, a = -6.2 - (i % 3) * 3.3, z = a - 1.6 * (ph < 0.5 ? ph * 2 : 2 - ph * 2); void L; P('c' + i, { seed: 300 + i, work: 'crew' }, u + (i < 3 ? 1.6 : -1.6), z, ph < 0.5 ? Math.PI : 0, ph < 0.5 ? 'carry' : 'walk', put, 0, t * 1.2); }
    if (day && t > D.sweep && t < D.clear - 300) for (let i = 0; i < 4; i++) { const v = 0.6, T = 160 / v, u = (t - D.sweep) / T; if (u > 1.05) continue; P('w' + i, { seed: 320 + i, work: 'crew' }, 163 - 157 * u - i * 1.6, [-6.9, -9.2, -11.6, -13.6][i], -Math.PI / 2, 'push', put, 0, (t - D.sweep) * v); }
    return n;
  }
  /* ---- THE VANS: three convoys of seven, in before dawn and back at night. A convoy never overtakes: the first in goes furthest. In from the east, out to the west */
  const WAVES = [['05:02', 1500], ['06:05', 1500], ['07:20', 1700]], BACK = [['20:36', 1300], ['21:00', 1300]], NV = 7, VZ = -10.35;
  const spot = (w, i) => 26 + i * 19.5 + w * 4.6;      // where van i of wave w stops (0: the furthest in, at the west)
  // q[i]: { on, x, z, yaw, lights, id }
  function vans(F, t, q) {
    for (const v of q) v.on = false; const L = F.day ? BACK : WAVES; if (!F.day && t > D.vansOut + 200 || F.day && (t < 20 * 3600 || t > 22.2 * 3600)) return 0; let n = 0;
    L.forEach(([h, stay], w) => { const t0 = hm(h); if (t < t0 - 60 || t > t0 + stay + 260) return; for (let i = 0; i < NV; i++) { const x1 = spot(w % 3, i), a = t0 + i * 9, vin = 9, slow = 3.2, X0 = 318, far = X0 - 176, tFar = far / vin, tin = tFar + (176 - x1) / slow, out = t0 + stay + i * 6, v = q[n]; if (!v || t < a) continue; let x, mv = true; const u = t - a; if (u < tFar) x = X0 - vin * u; else if (u < tin) x = 176 - slow * (u - tFar); else if (t < out) { x = x1; mv = false; } else { const e = t - out, tw = (x1 + 6) / slow; x = e < tw ? x1 - slow * e : -6 - vin * (e - tw); } if (x < -118) continue; v.on = true; v.x = x; v.z = VZ; v.yaw = -Math.PI / 2; v.lights = mv ? 1 : 0.35; v.stop = !mv; v.id = w * 7 + i; v.roll = X0 - x; n++; } }); return n;
  }
  return { people, vans, actsOf, NV: 14, BINS, SZ, NZ };
}
