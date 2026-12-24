// WHAT HAPPENS IN A CLASS: where each pupil and the teacher are at any second of it, and what they are doing. Pure: from the session and the time alone, in the room's own
// frame (plan.js, LOCAL: a from the mirror back, b across from the windows), handed out in the school's.
//   const L = makeLesson(session);  L.at(i, t, out)  i: 0 … the pupils, −1 the teacher, −2 the pianist → out { x, y, z, yaw, pose, beat, d, since };  L.now(t) → the activity's name
import { LOCAL, ROOMS, F, RISER, UP, PSEAT, PDIST, toRoom, heading, ground } from './plan.js'; import { hash, clamp, smooth } from './when.js';
export const TEMPO = { b: 92, t: 116, j: 112, m: 120, s: 84, a: 100, lunch: 90, piano: 88, voice: 84 };
const PLANS = {
  b: [['Barre: pliés', 'barre', 'plie', 0.15], ['Barre: tendus', 'barre', 'tendu', 0.16], ['Barre: port de bras', 'barre', 'portb', 0.11], ['Centre practice', 'lines', 'arms', 0.14], ['Across the floor', 'across', 'chasse', 0.24], ['The dance', 'lines', 'waltz', 0.17], ['Reverence', 'lines', 'bow', 0.03]],
  j: [['Warm-up', 'lines', 'warm', 0.16], ['Stretching', 'spread', 'stretch', 0.14], ['Isolations', 'lines', 'groove', 0.12], ['Across the floor', 'across', 'chasse', 0.23], ['The routine', 'vee', 'routine', 0.31], ['Thank you', 'lines', 'bow', 0.04]],
  t: [['Warm-up', 'lines', 'warm', 0.12], ['Shuffles', 'lines', 'tap', 0.24], ['Across the floor', 'across', 'tapwalk', 0.22], ['The routine', 'vee', 'tap', 0.36], ['Thank you', 'lines', 'bow', 0.04]],
  m: [['Warm-up', 'lines', 'warm', 0.12], ['Singing it through', 'spread', 'sing', 0.16], ['Across the floor', 'across', 'chasse', 0.18], ['Learning the number', 'lines', 'groove', 0.16], ['The number', 'vee', 'routine', 0.32], ['Thank you', 'lines', 'bow', 0.04]],
  a: [['Circle: names', 'ring', 'warm', 0.12], ['Walking the space', 'roam', 'walk', 0.18], ['Circle: pass it on', 'ring', 'pass', 0.18], ['Scenes', 'scenes', 'scene', 0.36], ['Notes', 'sat', 'floor', 0.12], ['Thank you', 'ring', 'clap', 0.03]],
  s: [['Breathing', 'choir', 'arms', 0.12], ['Scales', 'choir', 'sing', 0.24], ['The first song', 'choir', 'sing', 0.28], ['The second song', 'choir', 'sway', 0.28], ['Thank you', 'choir', 'clap', 0.03]],
  lunch: [['Lunch', 'sat', 'floor', 1]], piano: [['At the piano', 'keys', 'keys', 1]], voice: [['A song', 'solo', 'sing', 1]],
};
const MOVE = 6, HEAR = 9, TURN = 0.9;
export function makeLesson(s, plan0 = null) {
  const Q = LOCAL[s.room] || null, plan = plan0 || PLANS[s.sub] || PLANS.j, n = Math.max(1, s.here.length), len = s.end - s.start, bps = (TEMPO[s.sub] || 100) / 60, seed = hash(s.id + s.start), y0 = ROOMS[s.room].f * F, acts = []; let t = s.start, sum = plan.reduce((v, p) => v + p[3], 0); for (const p of plan) { const d = len * p[3] / sum; acts.push({ name: p[0], shape: p[1], pose: p[2], a: t, b: t + d }); t += d; } acts[acts.length - 1].b = s.end + 1;
  const L = Q ? Q.L : 0, B = Q ? Q.B : 0, stage = s.room === 'B', big = L > 10, mid = Q ? (big ? [5.6, B / 2] : stage ? [2.6, B / 2] : [4.35, 4.35]) : null, P = { a: 0, b: 0, y: 0, da: -1, db: 0, pose: 'stand', d: 0, since: 0 };
  // rows facing the front
  const cols = m => Math.min(m, stage ? 5 : big ? 5 : 4), row = (i, m, a0, da, sb) => { const c = cols(m), r = Math.floor(i / c), k = i % c, inRow = Math.min(c, m - r * c); P.a = a0 + r * da; P.b = B / 2 + (k - (inRow - 1) / 2) * sb + (r % 2 ? sb * 0.25 : 0); P.da = -1; P.db = 0; };
  const SHAPE = {
    lines(i) { row(i, n, stage ? 0.9 : 3.3, stage ? 1.25 : big ? 1.7 : 1.15, stage ? 1.7 : big ? 1.25 : 1.2); }, spread(i) { row(i, n, stage ? 0.9 : 3.0, stage ? 1.3 : 1.9, stage ? 1.75 : 1.3); },
    // a flying V, its point at the front
    vee(i) { const r = i === 0 ? 0 : Math.ceil(i / 2), k = i === 0 ? 0 : i % 2 ? 1 : -1, w = stage ? 0.95 : 0.78, back = Math.floor(r / 5), q = back ? r - 4 : r; P.a = (stage ? 0.8 : 3.0) + q * (stage ? 0.62 : 0.95) + back * 1.15; P.b = B / 2 + k * q * w * (back ? 0.8 : 1); P.b = clamp(P.b, 0.95, B - 0.95); P.da = -1; P.db = 0; },
    // a hand on the barre: the window's first, then the one under the corridor's glass; the left hand to it, always
    barre(i) { const w = Math.ceil(n / 2), far = i >= w, k = far ? i - w : i, m = far ? n - w : w, gap = Math.min(1.35, 8.2 / Math.max(1, m - 1)); P.a = 2.0 + k * gap; P.b = far ? B - 0.62 : 0.62; const q = Q.m, lx = 0, lz = (far ? 1 : -1) * q[1]; P.yaw = Math.atan2(-lz, lx); },
    ring(i) { const r = clamp(n * 0.155 + 0.35, 1.3, 2.35), a = i / (n + 1) * Math.PI * 2 + 0.5; P.a = mid[0] + Math.sin(a) * r; P.b = mid[1] + Math.cos(a) * r; P.da = -Math.sin(a); P.db = -Math.cos(a); },
    sat(i) { const r = clamp(n * 0.15 + 0.35, 1.2, 2.3), a = i / (n + 1) * Math.PI * 2 + 0.5; P.a = mid[0] + Math.sin(a) * r; P.b = mid[1] + Math.cos(a) * r; P.da = -Math.sin(a); P.db = -Math.cos(a); P.pose = 'floor'; },
    // round and round at their own distances, each ring its own way
    roam(i, u) { const k = i % 4, r = [0.85, 1.45, 2.05, 2.65][k], m = Math.ceil((n - k) / 4), v = 0.85 + 0.06 * k, w = (k % 2 ? 1 : -1) * v / r, a = Math.floor(i / 4) / m * Math.PI * 2 + k + w * Math.max(0, u); P.a = mid[0] + Math.sin(a) * r; P.b = mid[1] + Math.cos(a) * r; const g = Math.sign(w); P.da = Math.cos(a) * g; P.db = -Math.sin(a) * g; P.d = v * Math.max(0, u); },
    // two at a time play a scene; the others sit in a half ring and watch
    scenes(i, u) { const each = 95, turns = Math.max(1, Math.floor(n / 2)), k = Math.floor(Math.max(0, u) / each) % turns, a = k * 2, b = a + 1, v = Math.max(0, u) - Math.floor(Math.max(0, u) / each) * each, on = i === a || i === b; const seat = j => { const h = clamp(n - 2, 4, 12), row2 = Math.floor(j / 7), c = j % 7, m = Math.min(7, n - row2 * 7), x = (c - (m - 1) / 2) * 0.36, r = 2.35 + row2 * 0.85; void h; return [2.55 + Math.cos(x) * r, mid[1] + Math.sin(x) * r, -Math.cos(x), -Math.sin(x)]; }, st = seat(i), on2 = [2.15, mid[1] + (i === b ? 0.62 : -0.62)];
      if (!on) { [P.a, P.b, P.da, P.db] = st; P.pose = 'floor'; return; } const w = 5, k0 = smooth(clamp(v / w, 0, 1)) * smooth(clamp((each - v) / w, 0, 1)); P.a = st[0] + (on2[0] - st[0]) * k0; P.b = st[1] + (on2[1] - st[1]) * k0; if (k0 > 0.999) { P.da = 0.35; P.db = i === b ? -1 : 1; P.pose = 'scene'; P.since = v; } else { const g = v < each / 2 ? 1 : -1; P.da = (on2[0] - st[0]) * g; P.db = (on2[1] - st[1]) * g; P.pose = 'walk'; P.d = Math.hypot(on2[0] - st[0], on2[1] - st[1]) * k0; } },
    choir(i) { if (stage) { const c = Math.min(6, Math.ceil(n / 2)), r = Math.floor(i / c), k = i % c, m = Math.min(c, n - r * c); P.a = 1.7 + r * 0.85; P.b = B / 2 + (k - (m - 1) / 2) * 0.85 + (r % 2) * 0.4; } else { const c = 6, r = Math.floor(i / c), k = i % c, m = Math.min(c, n - r * c); P.a = RISER.x0 - 18.1 + r * RISER.run + 0.36; P.b = (RISER.z0 + RISER.z1) / 2 + (k - (m - 1) / 2) * 0.82; P.y = (r + 1) * RISER.h; } P.da = -1; P.db = 0; },
    // down the room in twos and threes, back along the side, and up the line again
    across(i, u) { const g = n > 10 ? 3 : 2, G = Math.max(4, Math.ceil(n / g)), k = Math.floor(i / g), lane = i % g, X = 16 / bps, C = G * X, a0 = 10.2, a1 = 1.7, bl = B / 2 - 0.4 - (lane - (g - 1) / 2) * 1.3, side = B - 1.05 - lane * 0.5, slot = j => j <= 0 ? [a0, bl] : [Math.max(2.6, 11.0 - j * 0.95 - lane * 0.12), side], v = ((((u - k * X) % C) + C) % C);
      if (u < 0) { const p = slot(k); P.a = p[0]; P.b = p[1]; P.da = k ? 0.25 : -1; P.db = k ? -1 : 0; return; }
      if (v < X && u >= k * X) { P.a = a0 + (a1 - a0) * v / X; P.b = bl; P.da = -1; P.db = 0; P.pose = 'go'; P.d = (a0 - a1) * v / X; return; }
      if (u < k * X) { const j = (k * X - u) / X; line(j); return; }
      const w = v - X; let m = G - 1, tail = slot(m), d1 = Math.abs(side - bl), d2 = Math.abs(tail[0] - a1); while (m > 1 && (d1 + d2) / 1.45 > C - X - m * X) { m--; tail = slot(m); d2 = Math.abs(tail[0] - a1); }      // (to the end of the line as it will be when they get there)
      const e = Math.min(d1 + d2, w * Math.max(1.3, (d1 + d2) / (C - X - m * X))); if (e < d1 + d2) { if (e < d1) { P.a = a1; P.b = bl + (side - bl) * e / d1; P.da = 0; P.db = 1; } else { P.a = a1 + e - d1; P.b = side; P.da = 1; P.db = 0; } P.pose = 'walk'; P.d = e; return; } if ((C - v) / X > m) { P.a = tail[0]; P.b = tail[1]; P.da = 0.25; P.db = -1; P.pose = 'wait'; return; }
      line((C - v) / X);
      function line(j) { const hi = Math.ceil(j), lo = Math.max(0, hi - 1), p = slot(Math.min(G - 1, hi)), q = slot(Math.min(G - 1, lo)), f = clamp(1 - (j - lo) * X / Math.min(X * 0.95, Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.0 + 0.01), 0, 1); P.a = p[0] + (q[0] - p[0]) * f; P.b = p[1] + (q[1] - p[1]) * f; if (f > 0.01 && f < 0.99 && (p[0] !== q[0] || p[1] !== q[1])) { P.da = q[0] - p[0]; P.db = q[1] - p[1]; P.pose = 'walk'; P.d = Math.hypot(P.da, P.db) * f; } else { P.da = lo === 0 && f > 0.98 ? -1 : 0.25; P.db = lo === 0 && f > 0.98 ? 0 : -1; P.pose = 'wait'; } } },
    keys() {}, solo() {},
  };
  // the teacher, by the shape of the class: { a, b, da, db, pose }
  function lead(A, u) {
    const front = stage ? null : [1.75, B / 2]; if (A.shape === 'barre') { const k = 26, w = Math.floor(u / k), v = u - w * k, at = j => [2.6 + 6.2 * (0.5 + 0.5 * Math.sin(j * 2.4 + seed % 7)), B / 2 + 0.9 * Math.sin(j * 1.7 + 1)], p = at(w), q = at(w + 1), d = Math.hypot(q[0] - p[0], q[1] - p[1]), go = d / 1.0; if (v > k - go) { const f = (v - (k - go)) / go; P.a = p[0] + (q[0] - p[0]) * f; P.b = p[1] + (q[1] - p[1]) * f; P.da = q[0] - p[0]; P.db = q[1] - p[1]; P.pose = 'walk'; P.d = d * f; } else { P.a = p[0]; P.b = p[1]; P.da = 0; P.db = w % 2 ? 1 : -1; P.pose = w % 3 === 0 ? 'clap' : w % 3 === 1 ? 'arms' : 'fold'; } return; }
    if (A.shape === 'across') { P.a = 5.4; P.b = 0.95; P.da = 0.35; P.db = 1; P.pose = Math.floor(u / 11) % 3 === 2 ? 'fold' : 'clap'; return; } if (A.shape === 'ring' || A.shape === 'sat') { const r = clamp(n * 0.155 + 0.35, 1.3, 2.35), a = n / (n + 1) * Math.PI * 2 + 0.5; P.a = mid[0] + Math.sin(a) * r; P.b = mid[1] + Math.cos(a) * r; P.da = -Math.sin(a); P.db = -Math.cos(a); P.pose = A.shape === 'sat' ? 'floor' : A.pose; return; }
    if (A.shape === 'roam') { P.a = mid[0]; P.b = mid[1]; const h = u * 0.25; P.da = Math.sin(h); P.db = Math.cos(h); P.pose = 'clap'; return; } if (A.shape === 'scenes') { P.a = 6.9; P.b = 1.7; P.da = -1; P.db = 0.55; P.pose = Math.floor(u / 17) % 3 ? 'fold' : 'talk'; return; } if (A.shape === 'choir') { P.a = 3.7; P.b = (RISER.z0 + RISER.z1) / 2; P.da = 1; P.db = 0; P.pose = A.pose === 'clap' ? 'clap' : A.pose === 'arms' ? 'arms' : 'conduct'; return; }
    if (front) { P.a = front[0]; P.b = front[1]; const part = Math.floor(u / 24) % 3; if (part === 2) { P.da = 1; P.db = 0; P.pose = 'clap'; } else { P.da = -1; P.db = 0; P.pose = A.pose; } if (A.pose === 'bow') { P.da = 1; P.pose = 'bow'; } }
  }
  const actAt = t => { for (let k = acts.length - 1; k > 0; k--) if (t >= acts[k].a) return k; return 0; };
  function put(i, k, u) { P.y = 0; P.d = 0; P.since = 0; P.pose = null; P.yaw = undefined; P.da = -1; P.db = 0; if (i === -1) lead(acts[k], Math.max(0, u)); else SHAPE[acts[k].shape](i, u); }
  const outO = (o, t) => { const [x, z] = toRoom(s.room, P.a, P.b); o.x = x; o.z = z; o.y = y0 + P.y; o.yaw = P.yaw ?? heading(s.room, P.da, P.db); o.pose = P.pose; o.d = P.d; o.since = P.since; o.beat = t * bps; return o; }, tmp = { x: 0, y: 0, z: 0 };
  /* the practice rooms and the pianist: seated at the keys */
  const stool = up => [up[0] + Math.sin(up[2]) * PDIST, up[1] + Math.cos(up[2]) * PDIST];
  function atKeys(o, t, playing) { const up = UP[s.room], q = stool(up); o.x = q[0]; o.z = q[1]; o.y = y0 + PSEAT; o.yaw = up[2] + Math.PI; o.pose = playing ? 'keys' : 'sit'; o.flat = true; o.d = 0; o.since = 0; o.beat = t * bps; return o; }
  function small(i, t, o) { const up = UP[s.room], u = t - s.start, plays = i === (s.sub === 'piano' ? 0 : -1), on = Math.floor(u / 47) % 5 !== 4 && u > 40; if (plays) return atKeys(o, t, on); const q = i === -1 ? [up[0] - 1.05, up[1] - 0.75, 0.9] : [up[0] - 0.2, up[1] - 2.05, Math.PI + 0.35]; o.x = q[0]; o.z = q[1]; o.y = y0; o.yaw = q[2]; o.pose = i === -1 ? (Math.floor(u / 31) % 3 ? 'fold' : 'talk') : on ? 'sing' : 'stand'; o.d = 0; o.since = 0; o.beat = t * bps; return o; }
  const L0 = {
    s, acts, n, get playing() { return s.piano; }, now: t => t < s.start || t > s.end ? null : acts[actAt(t)].name,
    at(i, t, o) {
      o.flat = false; o.off = 0; if (s.priv) return small(i, t, o);
      const k = actAt(t), A = acts[k], u = t - A.a, soft = A.shape === 'choir' && k > 0; if (i === -2) return atKeys(o, t, t >= s.start && u > MOVE + HEAR && t < s.end && A.pose !== 'bow');
      // before the class: at their places, talking
      if (t < s.start) { put(i, 0, 0); const p = P.pose; outO(o, t); if (p !== 'floor') o.pose = i < 0 ? 'stand' : ['stand', 'talk', 'reach', 'fold'][(i * 7 + seed + Math.floor(t / 37)) % 4]; return o; }
      const still = A.shape === 'scenes' || A.shape === 'roam' || A.shape === 'across', go = MOVE + HEAR; put(i, k, still ? u - go : u); outO(o, t); const pose = P.pose;
      if (k > 0 && u < MOVE && !soft) { put(i, k, still ? -go : 0); outO(o, t); const tx = o.x, ty = o.y, tz = o.z; tmp.x = o.x; const e = acts[k - 1], sp = e.shape === 'scenes' || e.shape === 'roam' || e.shape === 'across'; put(i, k - 1, e.b - e.a - (sp ? go : 0)); outO(o, t); const d = Math.hypot(tx - o.x, tz - o.z), sec = Math.min(MOVE, Math.max(TURN, d / 1.15)); if (d > 0.15 && u < sec) { const f = u / sec, yaw = Math.atan2(tx - o.x, tz - o.z); o.x += (tx - o.x) * f; o.z += (tz - o.z) * f; o.y = ty === o.y ? ty : ground(o.x, o.z, Math.max(o.y, ty) + 0.2); o.yaw = yaw; o.pose = 'walk'; o.d = d * f; return o; } put(i, k, still ? -go : 0); outO(o, t); }
      if (u < go && k + 1 < acts.length + 1 && A.pose !== 'bow') { if (pose === 'floor') { o.pose = 'floor'; return o; } if (u < MOVE || i >= 0) o.pose = i < 0 ? 'talk' : ['stand', 'stand', 'fold'][(i + seed) % 3]; else o.pose = 'talk'; o.d = 0; if (i < 0 && !stage) { const q = heading(s.room, 1, 0); if (A.shape === 'lines' || A.shape === 'vee' || A.shape === 'spread') o.yaw = q; } return o; }
      if (pose === 'go') o.pose = A.pose; else if (pose === 'wait') o.pose = (i + Math.floor(t / 29)) % 5 === 0 ? 'fold' : 'stand'; else if (!pose) o.pose = A.pose; if (o.pose === 'bow') o.since = Math.max(0, u - 4 - 0); else if (o.pose !== 'scene') o.since = u - go;
      // the pass-it-on game: one after another
      if (o.pose === 'pass') { const w = Math.floor(o.beat / 2) % (n + 1), me = i < 0 ? n : i; o.pose = w === me ? 'clap' : 'stand'; } return o;
    },
  };
  void L; return L0;
}
// a number in the showcase: the same shapes on the stage, facing the house
export const NUMBERS = [['The opening number', 'm'], ['A song for the choir', 's'], ['Tap', 't'], ['A scene', 'a'], ['Jazz', 'j'], ['A second song', 's'], ['Ballet', 'b'], ['A scene, and what came of it', 'a'], ['Everybody', 'm']];
const STAGED = { m: [['', 'vee', 'routine', 0.6], ['', 'lines', 'groove', 0.4]], s: [['', 'choir', 'sing', 0.6], ['', 'choir', 'sway', 0.4]], t: [['', 'lines', 'tap', 0.55], ['', 'vee', 'tap', 0.45]], a: [['', 'lines', 'scene', 0.5], ['', 'vee', 'scene', 0.5]], j: [['', 'vee', 'routine', 0.5], ['', 'lines', 'warm', 0.5]], b: [['', 'lines', 'arms', 0.5], ['', 'vee', 'waltz', 0.5]] };
export const makeNumber = (id, sub, n, start, end) => makeLesson({ id, room: 'B', sub, start, end, here: Array.from({ length: n }, (_, i) => i) }, STAGED[sub]);
