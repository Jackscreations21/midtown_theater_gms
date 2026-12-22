// assets/city/people/pedestrians.js — STREET LIFE: people walking the pavements (round four of the city's people).
//
// pedestrians(opts) keeps a set number of people near the camera on given pavements: each with somewhere to go, walking at its
// own pace on its own side, passing others without touching, waiting at the kerb while a crossing is red, and stopping to stand
// in small groups, sit on benches, look in shop windows, wait at bus stops and queue. A theatre crowd (theatreQueue) brings
// people dressed for an evening out to a door and lines them up. Drawn by crowd() in mode 'ext' (near / mid / far, cross-faded).
// docs/city-people.md "Round four" is the manual, with a one-street example.
//
// Rules kept: time only from update(dt) (never setTimeout); deterministic for a seed and the same camera path; positions are
// world metres (put peds.group in the scene untransformed); yaw 0 faces +z, as the game's people.
import * as THREE from 'three';
import { crowd, makeLook, rng, hashStr, gaitBlend, seatOffset, pumpBuilds, _internal } from '../people.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const angDiff = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

// walker states
const OFF = 0, WALK = 1, WAIT = 2, CROSS = 3, STEP = 4, ACT = 5;
export const PED_STATES = ['off', 'walk', 'wait', 'cross', 'step', 'act'];
const MIN_SEP = 0.55;                 // metres between two people's centres that a move may not close below
const FADE = 0.35;                    // s, clip cross-fade

// the default density by hour (0..1 of `count`): quiet nights, the morning and evening rushes, lunch, the theatre evening
export function defaultDensity(h) {
  const k = [0.08, 0.06, 0.05, 0.04, 0.05, 0.1, 0.25, 0.55, 0.75, 0.6, 0.55, 0.65, 0.85, 0.8, 0.6, 0.6, 0.7, 0.9, 0.95, 0.85, 0.75, 0.6, 0.4, 0.2];
  h = ((h % 24) + 24) % 24; const i = Math.floor(h), f = h - i; return lerp(k[i], k[(i + 1) % 24], f);
}

// ------------------------------------------------------------------------------------------------ pavements (paths with a width)
function makePave(def, i) {
  const pts = def.pts, n = pts.length; if (n < 2) throw new Error('pedestrians: a pavement needs two points');
  const cum = new Float64Array(n), tx = new Float64Array(n - 1), tz = new Float64Array(n - 1);
  for (let k = 0; k < n - 1; k++) { const dx = pts[k + 1][0] - pts[k][0], dz = pts[k + 1][1] - pts[k][1], L = Math.hypot(dx, dz) || 1e-6; tx[k] = dx / L; tz[k] = dz / L; cum[k + 1] = cum[k] + L; }
  const w = def.width ?? 4;
  return { id: def.id ?? 'p' + i, i, pts, cum, tx, tz, len: cum[n - 1], w, half: w / 2, y: def.y ?? 0, kerb: def.kerb ?? 1, nseg: n - 1, closed: false };
}
// the point at arc length s and lateral offset d (metres to the right of the pavement's direction); the direction eased round
// corners over 1.5 m, so walkers turn along a curve
function paveAt(P, s, d, o) {
  s = clamp(s, 0, P.len);
  let lo = 0, hi = P.nseg - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (P.cum[m] <= s) lo = m; else hi = m - 1; }
  const k = lo, u = s - P.cum[k], L = P.cum[k + 1] - P.cum[k], R = Math.min(1.5, L / 2);
  let tx = P.tx[k], tz = P.tz[k];
  if (u < R && k > 0) { const w = 0.5 * (1 - u / R); tx = lerp(tx, P.tx[k - 1], w); tz = lerp(tz, P.tz[k - 1], w); }
  else if (L - u < R && k < P.nseg - 1) { const w = 0.5 * (1 - (L - u) / R); tx = lerp(tx, P.tx[k + 1], w); tz = lerp(tz, P.tz[k + 1], w); }
  const n = Math.hypot(tx, tz) || 1; tx /= n; tz /= n;
  o.x = P.pts[k][0] + P.tx[k] * u - tz * d; o.z = P.pts[k][1] + P.tz[k] * u + tx * d; o.tx = tx; o.tz = tz; o.y = P.y;
  return o;
}
// the nearest pavement point to (x, z): { p, s, d, dist }
function project(paves, x, z, o = {}) {
  o.dist = Infinity;
  for (const P of paves) for (let k = 0; k < P.nseg; k++) {
    const ax = P.pts[k][0], az = P.pts[k][1], L = P.cum[k + 1] - P.cum[k], u = clamp((x - ax) * P.tx[k] + (z - az) * P.tz[k], 0, L);
    const bx = ax + P.tx[k] * u, bz = az + P.tz[k] * u, dist = Math.hypot(x - bx, z - bz);
    if (dist < o.dist) { o.dist = dist; o.p = P.i; o.s = P.cum[k] + u; o.d = (x - bx) * -P.tz[k] + (z - bz) * P.tx[k]; }
  }
  return o;
}

// ------------------------------------------------------------------------------------------------ exclusion zones
// { poly: [[x,z],…] } | { x0, z0, x1, z1 } | { seg: [[x,z],[x,z]], r }  (a capsule). Walkers never step into one.
function makeZone(id, z) {
  if (!z) return null;
  const o = { id, poly: null, box: null, seg: null, r: 0, owner: z.owner || null, bb: [Infinity, Infinity, -Infinity, -Infinity] };
  if (z.poly) { o.poly = z.poly.map(p => [p[0], p[1]]); for (const p of o.poly) { o.bb[0] = Math.min(o.bb[0], p[0]); o.bb[1] = Math.min(o.bb[1], p[1]); o.bb[2] = Math.max(o.bb[2], p[0]); o.bb[3] = Math.max(o.bb[3], p[1]); } }
  else if (z.seg) { o.seg = z.seg; o.r = z.r ?? 0.45; o.bb = [Math.min(z.seg[0][0], z.seg[1][0]) - o.r, Math.min(z.seg[0][1], z.seg[1][1]) - o.r, Math.max(z.seg[0][0], z.seg[1][0]) + o.r, Math.max(z.seg[0][1], z.seg[1][1]) + o.r]; }
  else { o.box = [Math.min(z.x0, z.x1), Math.min(z.z0, z.z1), Math.max(z.x0, z.x1), Math.max(z.z0, z.z1)]; o.bb = o.box.slice(); }
  return o;
}
function segDist(x, z, ax, az, bx, bz) { const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1e-9, u = clamp(((x - ax) * dx + (z - az) * dz) / L2, 0, 1); return Math.hypot(x - ax - dx * u, z - az - dz * u); }
function inZone(Z, x, z) {
  if (x < Z.bb[0] || x > Z.bb[2] || z < Z.bb[1] || z > Z.bb[3]) return false;
  if (Z.box) return true;
  if (Z.seg) return segDist(x, z, Z.seg[0][0], Z.seg[0][1], Z.seg[1][0], Z.seg[1][1]) < Z.r;
  let c = false; const P = Z.poly; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; }
  return c;
}

// ------------------------------------------------------------------------------------------------ queues (theatre doors, kiosks)
class Queue {
  constructor(peds, def) {
    this.peds = peds; this.id = def.id; this.def = def; this.door = def.door; this.spacing = def.spacing ?? 0.75;
    this.line = def.line && def.line.length >= 2 ? def.line : [def.door, [def.door[0], def.door[1] + 10]];
    this.cum = [0]; for (let k = 1; k < this.line.length; k++) this.cum.push(this.cum[k - 1] + Math.hypot(this.line[k][0] - this.line[k - 1][0], this.line[k][1] - this.line[k - 1][1]));
    this.members = []; this.coming = 0; this.rate = def.admitPerMin ?? 0; this.acc = 0; this.admitted = 0; this.arrived = 0;
    this.zone = { id: 'queue:' + this.id, owner: this, seg: null, r: 0.5, bb: [0, 0, 0, 0], segs: [] };
    this.peds.zones.push(this.zone); this._zone();
  }
  // the k-th place (0 at the door): position on the line and the yaw facing toward the door
  spot(k, o) {
    const s = (k + 0.6) * this.spacing, L = this.line, n = L.length;
    let i = 0; while (i < n - 2 && this.cum[i + 1] < s) i++;
    const a = L[i], b = L[i + 1], seg = this.cum[i + 1] - this.cum[i] || 1e-6, u = (s - this.cum[i]) / seg;
    o.x = lerp(a[0], b[0], u); o.z = lerp(a[1], b[1], u); o.yaw = Math.atan2(a[0] - b[0], a[1] - b[1]);
    return o;
  }
  _zone() {                                                     // the line, from the door to one place past its tail, as capsules
    const Z = this.zone, L = this.line, n = L.length, end = (this.members.length + 1) * this.spacing + 0.3;
    Z.segs.length = 0; Z.bb = [Infinity, Infinity, -Infinity, -Infinity];
    for (let i = 0; i < n - 1 && this.cum[i] < end; i++) {
      const a = L[i], b0 = L[i + 1], seg = this.cum[i + 1] - this.cum[i] || 1e-6, last = i === n - 2;
      const u = last ? (end - this.cum[i]) / seg : Math.min(1, (end - this.cum[i]) / seg), b = [lerp(a[0], b0[0], u), lerp(a[1], b0[1], u)];
      Z.segs.push([a, b]); Z.bb[0] = Math.min(Z.bb[0], a[0] - Z.r, b[0] - Z.r); Z.bb[1] = Math.min(Z.bb[1], a[1] - Z.r, b[1] - Z.r); Z.bb[2] = Math.max(Z.bb[2], a[0] + Z.r, b[0] + Z.r); Z.bb[3] = Math.max(Z.bb[3], a[1] + Z.r, b[1] + Z.r);
    }
  }
  tick(dt) {
    if (this.rate > 0 && this.members.length) { this.acc += dt * this.rate / 60; while (this.acc >= 1 && this.members.length) { this.acc -= 1; this.admit(1); } }
    else this.acc = 0;
  }
  admit(n = 1) {
    for (let k = 0; k < n && this.members.length; k++) {
      const w = this.members.shift(); this.admitted++;
      w.goal.kind = 'door'; this.peds._stepTo(w, this.door[0], this.door[1], null, true);
    }
    this.members.forEach((w, k) => { this.spot(k, _q); w.qk = k; this.peds._stepTo(w, _q.x, _q.z, _q.yaw, false, 0.6); });
    this._zone();
  }
  join(w) { const k = this.members.length; this.members.push(w); w.qk = k; this.arrived++; this.spot(k, _q); const x = _q.x, z = _q.z, yaw = _q.yaw; this._zone(); this._clear(); _q.x = x; _q.z = z; _q.yaw = yaw; return _q; }
  _clear() { for (const o of this.peds.W) if (o.state === ACT && o.goal.q !== this && inQueueZone(this.zone, o.x, o.z)) o.timer = 0; }   // (anyone standing where the line has grown moves on)
  leave(w) { const i = this.members.indexOf(w); if (i >= 0) { this.members.splice(i, 1); this.members.forEach((m, k) => { if (k >= i) { this.spot(k, _q); m.qk = k; this.peds._stepTo(m, _q.x, _q.z, _q.yaw, false, 0.6); } }); this._zone(); } }
}
const _q = { x: 0, z: 0, yaw: 0 };
function inQueueZone(Z, x, z) {
  if (x < Z.bb[0] || x > Z.bb[2] || z < Z.bb[1] || z > Z.bb[3]) return false;
  for (const [a, b] of Z.segs) if (segDist(x, z, a[0], a[1], b[0], b[1]) < Z.r) return true;
  return false;
}

// ------------------------------------------------------------------------------------------------ the pedestrians
export function pedestrians(opts = {}) { return new Pedestrians(opts); }

class Pedestrians {
  constructor(o) {
    this.opts = o; this.seed = o.seed ?? 1; this.r = rng(hashStr('peds' + this.seed));
    this.paves = (o.pavements || []).map(makePave);
    if (!this.paves.length) throw new Error('pedestrians: give opts.pavements');
    this.count = o.count ?? 300; this.radius = o.radius ?? 80; this.density = typeof o.density === 'function' ? o.density : Array.isArray(o.density) ? (h => { const k = o.density; h = ((h % 24) + 24) % 24; const i = Math.floor(h); return lerp(k[i % k.length], k[(i + 1) % k.length], h - i); }) : defaultDensity;
    this.hour = o.hour ?? 12; this.rain = !!o.rain; this.time = 0; this.roadY = o.roadY ?? 0;
    this.group = new THREE.Group(); this.group.name = 'city pedestrians'; this.group.userData.noCollide = true; this.group.userData.body = true;
    this.zones = []; for (const z of o.exclude || []) { const Z = makeZone(z.id, z); if (Z) this.zones.push(Z); }
    // crossings: each end projected onto its pavement; the pavements' adjacency for routes
    this.crossings = (o.crossings || []).map((c, i) => {
      const a = project(this.paves, c.a[0], c.a[1], {}), b = project(this.paves, c.b[0], c.b[1], {});
      const dx = c.b[0] - c.a[0], dz = c.b[1] - c.a[1], L = Math.hypot(dx, dz);
      return { id: c.id ?? 'x' + i, i, a: c.a, b: c.b, pa: a.p, sa: a.s, pb: b.p, sb: b.s, w: c.width ?? 3, walk: c.walk ?? true, ux: dx / L, uz: dz / L, L, slots: [[], []], n: 0, cap: c.cap ?? 10, y: c.y ?? this.roadY };
    });
    this.adj = this.paves.map(() => []); for (const c of this.crossings) { this.adj[c.pa].push(c); this.adj[c.pb].push(c); }
    // anchors
    this.anchors = (o.anchors || []).map((a, i) => this._anchor(a, i));
    this.queues = new Map(); for (const a of this.anchors) if (a.kind === 'queue') this.queues.set(a.id, a.q);
    // the city crowd: one member per walker slot
    this.crowds = [];
    this.near = o.near ?? 30;
    const main = this._crowd(this.count, o.context || 'city', this.seed, this.near);
    this.W = [];
    for (let i = 0; i < this.count; i++) { const w = this._walker(main, i); w.gi = this.W.length; this.W.push(w); }
    // scratch
    this.frustum = new THREE.Frustum(); this.pm = new THREE.Matrix4(); this._sph = new THREE.Sphere(new THREE.Vector3(), 1.2);
    this.head = new Int32Array(4096); this.next = new Int32Array(this.W.length + 4096);
    this.first = true; this.stats = {};
    this._p = {}; this._p2 = {}; this._pr = {};
  }
  _crowd(n, context, seed, nearPool, lookOpts) {
    const looks = []; for (let i = 0; i < n; i++) looks.push(makeLook((hashStr('pedlook' + seed + context) + i * 7919) >>> 0, { context, ...(lookOpts || {}) }));
    const c = crowd(n, { mode: 'ext', looks, nearPool, poolDist: this.opts.nearDist ?? 16, midDist: this.opts.midDist ?? 32, pump: false });
    this.group.add(c.group);
    const e = { crowd: c, n, context, looks, base: looks.map(l => l.flags) };
    this.crowds.push(e); return e;
  }
  _walker(cr, i) {
    const lk = cr.looks[i], S = cr.crowd.L.sexes[lk.body], r = rng(hashStr('ped' + this.seed + cr.context + i));
    const age = lk.age, vBase = age > 72 ? 0.95 : age > 60 ? 1.15 : age < 12 ? 1.2 : 1.36;
    return { cr, ci: i, S, look: lk, sc: lk.height / S.lm.height, r, state: OFF, p: 0, s: 0, d: 0, dir: 1, v: 0, vPref: vBase + (r() - 0.5) * 0.36, lane: 0.25 + 0.6 * r(),
      x: 0, z: 0, y: 0, yaw: 0, vx: 0, vz: 0, goal: { kind: 'end', p: 0, s: 0, d: 0, a: null, slot: -1, q: null, cx: null, side: 0 }, route: [], timer: 0, stuck: 0,
      moving: false, still: 0, clip: 'Idle_Loop', t: 0, once: false, ph: r(), rate: 0.85 + 0.3 * r(), fromClip: 'Idle_Loop', fromT: 0, fade: 1, vary: 0, acts: null, steerK: 1 + (i % 3), cvs: 0, cvd: 0, vr: 0,
      noCross: 0, crossAge: 0, tx: 0, tz: 0, tyaw: null, stepV: 0.9, after: null, qk: -1, theatre: null, crossT: 0, cx0: 0, cz0: 0, cx1: 0, cz1: 0, waited: 0, seatY: 0, enteredRed: false };
  }
  _anchor(a, i) {
    const o = { ...a, id: a.id ?? 'a' + i, kind: a.kind, x: a.x, z: a.z, yaw: a.yaw ?? 0, spots: [], used: [] };
    const fx = Math.sin(o.yaw), fz = Math.cos(o.yaw), rx = -fz, rz = fx;
    if (o.kind === 'bench') { const n = a.seats ?? 3; o.seatH = a.seatH ?? 0.45; for (let k = 0; k < n; k++) { const off = (k - (n - 1) / 2) * (a.pitch ?? 0.62); o.spots.push([o.x + rx * off, o.z + rz * off]); } }
    else if (o.kind === 'window') { const w = a.width ?? 3, n = Math.max(1, Math.floor(w / 0.85)); for (let k = 0; k < n; k++) { const off = (k - (n - 1) / 2) * (w / n); o.spots.push([o.x + rx * off, o.z + rz * off]); } }
    else if (o.kind === 'bus') { const w = a.width ?? 3.5, n = Math.max(2, Math.floor(w / 0.8)); for (let row = 0; row < (a.rows ?? 1); row++) for (let k = 0; k < n; k++) { const off = (k - (n - 1) / 2) * (w / n) + (row ? 0.35 : 0); o.spots.push([o.x + rx * off - fx * row * 0.8, o.z + rz * off - fz * row * 0.8]); } }
    else if (o.kind === 'queue') { o.q = new Queue(this, { id: o.id, door: [o.x, o.z], line: a.line, admitPerMin: a.admitPerMin ?? 2, spacing: a.spacing }); }
    o.used = o.spots.map(() => null);
    o.cap = o.kind === 'queue' ? (a.cap ?? 20) : o.spots.length;
    o.proj = project(this.paves, o.x, o.z, {});
    return o;
  }

  // -------------------------------------------------------------------------------- the public controls
  setCrossing(id, canWalk) { const c = this.crossings.find(c => c.id === id); if (!c) throw new Error('pedestrians: no crossing ' + id); c.walk = !!canWalk; return this; }
  setExclusion(id, zone) { const i = this.zones.findIndex(z => z.id === id && !z.segs); if (i >= 0) this.zones.splice(i, 1); const Z = makeZone(id, zone); if (Z) this.zones.push(Z); return this; }
  setHour(h) { this.hour = h; return this; }
  setRain(on) { this.rain = !!on; return this; }
  admit(queueId, n = 1) { const q = this.queues.get(queueId); if (q) q.admit(n); return this; }
  bus(anchorId) { const a = this.anchors.find(a => a.id === anchorId); if (!a) return this; a.used.forEach((w, k) => { if (w) { a.used[k] = null; w.goal.kind = 'door'; this._stepTo(w, a.board ? a.board[0] : a.x, a.board ? a.board[1] : a.z, null, true); } }); return this; }
  // a theatre's audience arriving: `count` people dressed for an evening out converge on `door` over `over` seconds and form a
  // line along `line` (a polyline from the door outward, on the pavement). handle.open(perMin) lets them in; handle.admit(n).
  theatreQueue(def) {
    const id = def.id ?? 'theatre' + this.queues.size, n = def.count ?? 80;
    const cr = this._crowd(n, def.context || 'theatre', hashStr(id) + this.seed, def.near ?? 10);
    const q = new Queue(this, { id, door: def.door, line: def.line, admitPerMin: def.admitPerMin ?? 0, spacing: def.spacing });
    this.queues.set(id, q);
    const ws = []; for (let i = 0; i < n; i++) { const w = this._walker(cr, i); w.theatre = q; w.vPref = Math.min(w.vPref, 1.25); w.gi = this.W.length; this.W.push(w); ws.push(w); }
    this.next = new Int32Array(this.W.length + 4096);
    const r = rng(hashStr('arrive' + id + this.seed)), over = def.over ?? 900, start = def.at ?? 0;
    q.arrivals = ws.map(w => ({ w, t: this.time + start + Math.pow(r(), 0.8) * over })).sort((a, b) => a.t - b.t);
    q.spawnR = def.from ?? [12, 60];
    const h = { id, queue: q, open: (perMin = 25) => { q.rate = perMin; return h; }, close: () => { q.rate = 0; return h; }, admit: n => { q.admit(n); return h; },
      get stats() { return { coming: q.arrivals.length + ws.filter(w => w.state !== OFF && w.goal.q === q && q.members.indexOf(w) < 0).length, queued: q.members.length, admitted: q.admitted } } };
    return h;
  }
  positions() { return this.W.filter(w => w.state !== OFF).map(w => ({ x: w.x, z: w.z, y: w.y, state: PED_STATES[w.state], kind: w.goal.kind, theatre: !!w.theatre, v: w.v, w })); }

  // -------------------------------------------------------------------------------- the frame
  update(dt, camera, hour) {
    if (hour !== undefined) this.hour = hour;
    this.time += dt; const cam = camera.position;
    this.pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); this.frustum.setFromProjectionMatrix(this.pm);
    this.cam = cam;
    // how many: the density curve
    const want = Math.round(this.count * clamp(this.density(this.hour), 0, 1));
    let active = 0; for (let i = 0; i < this.count; i++) if (this.W[i].state !== OFF) active++;
    if (this.first) { this.first = false; this._grid(); for (let k = 0; k < this.count && active < want; k++) if (this._spawn(true)) active++; }
    else {
      for (let k = 0; k < 3 && active < want; k++) if (this._spawn(false)) active++; else break;
      if (active > want + 2) for (let i = 0; i < this.count && active > want; i++) { const w = this.W[i]; if (w.state === WALK && !this._seen(w)) { this._off(w); active--; } }
    }
    for (const q of this.queues.values()) { q.tick(dt); if (q.arrivals) while (q.arrivals.length && q.arrivals[0].t <= this.time) { const a = q.arrivals.shift(); this._spawnTheatre(a.w, q); } }
    this._grid();
    for (const c of this.crossings) c.n = 0;                      // how many are bound for each crossing (a crowded kerb puts others off)
    for (const w of this.W) if (w.state !== OFF) { const c = w.state === CROSS ? w.goal.cx : w.route.length ? w.route[0] : null; if (c) c.n++; }
    for (const w of this.W) if (w.state !== OFF) this._step(w, dt);
    for (const w of this.W) if (w.state !== OFF) this._animate(w, dt);
    pumpBuilds(this.opts.buildMs ?? 3);                         // (new outfits' clothes, a few ms a frame: near people appear when theirs exist)
    for (const e of this.crowds) { if (e.dirty) { e.crowd.appTex.needsUpdate = true; e.dirty = false; } e.crowd.update(dt, camera); }
    let near = 0, mid = 0, far = 0, draws = 0, tris = 0; for (const e of this.crowds) { const s = e.crowd.stats; near += s.near || 0; mid += s.mid; far += s.far; draws += s.draws; tris += s.tris; }
    this.stats = { active, want, near, mid, far, draws, tris };   // (mid, far: instances drawn at each level; one fading between two counts in both)
  }
  _seen(w) { this._sph.center.set(w.x, w.y + 0.9, w.z); return this.frustum.intersectsSphere(this._sph) && Math.hypot(w.x - this.cam.x, w.z - this.cam.z) < this.radius * 0.8; }
  _grid() {
    this.head.fill(-1); const W = this.W;
    for (let i = 0; i < W.length; i++) { const w = W[i]; if (w.state === OFF) continue; const h = cellHash(Math.floor(w.x / 2), Math.floor(w.z / 2)); this.next[i] = this.head[h]; this.head[h] = i; }
    this._gi = true;
  }
  // the nearest pavement sample within the radius that is free and (after the first frame) out of sight
  _spawnPoint(fill, o, near) {
    const cam = this.cam, R = this.radius;
    for (let tries = 0; tries < 14; tries++) {
      const P = this.paves[Math.floor(this.r() * this.paves.length)];
      project([P], cam.x, cam.z, this._pr); if (this._pr.dist > R) continue;
      const hc = Math.sqrt(Math.max(0, R * R - this._pr.dist * this._pr.dist));
      const lo = near ? near[0] : 0, hi = near ? near[1] : hc;
      const off = lerp(lo, Math.min(hi, hc), this.r()) * (this.r() < 0.5 ? -1 : 1), s = clamp(this._pr.s + off, 0, P.len);
      const d = (this.r() * 2 - 1) * (P.half - 0.35);
      paveAt(P, s, d, o);
      if (this._blocked(o.x, o.z, 0.7, null)) continue;
      this._sph.center.set(o.x, P.y + 0.9, o.z);
      if (!fill && tries < 10 && this.frustum.intersectsSphere(this._sph) && Math.hypot(o.x - cam.x, o.z - cam.z) < R * 0.75) continue;
      o.p = P.i; o.s = s; o.d = d; return o;
    }
    return null;
  }
  _blocked(x, z, sep, self, ignoreQ) {
    for (const Z of this.zones) { if (Z.segs ? (Z.owner !== ignoreQ && inQueueZone(Z, x, z)) : inZone(Z, x, z)) return true; }
    const cx = Math.floor(x / 2), cz = Math.floor(z / 2);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let j = this.head[cellHash(cx + a, cz + b)]; j >= 0; j = this.next[j]) { const o = this.W[j]; if (o === self || o.state === OFF) continue; if (Math.hypot(o.x - x, o.z - z) < sep) return true; }
    return false;
  }
  _spawn(fill) {
    let w = null; for (let i = 0; i < this.count; i++) if (this.W[i].state === OFF) { w = this.W[i]; break; } if (!w) return false;
    const o = this._spawnPoint(fill, this._p); if (!o) return false;
    const P = this.paves[o.p];
    this._dress(w);
    w.p = o.p; w.s = o.s; w.d = o.d; w.dir = this.r() < 0.5 ? 1 : -1; w.x = o.x; w.z = o.z; w.y = P.y; w.yaw = Math.atan2(o.tx * w.dir, o.tz * w.dir);
    w.v = fill ? w.vPref : w.vPref * 0.9; w.stuck = 0; w.route.length = 0; w.after = null;
    this._show(w);
    // at the first frame some are already doing something: in groups, at an anchor
    const k = this.r();
    if (fill && k < 0.14 && this._group(w, o)) return true;
    if (fill && k < 0.3) { const a = this._freeAnchor(w); if (a && (a.k < 0 || !this._blocked(a.a.spots[a.k][0], a.a.spots[a.k][1], 0.7, w))) { this._occupy(w, a.a, a.k, true); this._gridAdd(w); return true; } }
    this._gridAdd(w); this._walkOn(w);
    this._pickGoal(w, fill);
    return true;
  }
  _spawnTheatre(w, q) {
    let o = null;
    for (let tries = 0; tries < 12 && !o; tries++) {                // somewhere along the pavements 12–60 m from the door, out of sight if possible
      project(this.paves, q.door[0], q.door[1], this._pr);           // (most come along the door's own pavement; some from across the street)
      const P = this.r() < 0.75 || this.paves.length < 2 ? this.paves[this._pr.p] : this.paves[Math.floor(this.r() * this.paves.length)]; project([P], q.door[0], q.door[1], this._pr);
      const s = clamp(this._pr.s + lerp(q.spawnR[0], q.spawnR[1], this.r()) * (this.r() < 0.5 ? -1 : 1), 0, P.len), d = (this.r() * 2 - 1) * (P.half - 0.35);
      paveAt(P, s, d, this._p); if (this._blocked(this._p.x, this._p.z, 0.7, null)) continue;
      this._sph.center.set(this._p.x, P.y + 0.9, this._p.z); if (tries < 8 && this.frustum.intersectsSphere(this._sph) && Math.hypot(this._p.x - this.cam.x, this._p.z - this.cam.z) < 30) continue;
      o = this._p; o.p = P.i; o.s = s; o.d = d;
    }
    if (!o) { q.arrivals.push({ w, t: this.time + 1 }); q.arrivals.sort((a, b) => a.t - b.t); return; }
    const P = this.paves[o.p]; w.p = o.p; w.s = o.s; w.d = o.d; w.x = o.x; w.z = o.z; w.y = P.y; w.v = w.vPref; w.stuck = 0; w.route.length = 0;
    this._show(w); this._gridAdd(w); this._walkOn(w);
    const g = w.goal; g.kind = 'queue'; g.q = q; g.a = null; this._queueGoal(w, q);
    w.yaw = Math.atan2(o.tx * w.dir, o.tz * w.dir);
  }
  _gridAdd(w) { const h = cellHash(Math.floor(w.x / 2), Math.floor(w.z / 2)); this.next[w.gi] = this.head[h]; this.head[h] = w.gi; }
  // a queue's tail, as a place on the pavement beside the line (on the road side of it: the line itself is kept clear)
  _queueGoal(w, q) {
    const g = w.goal; q.spot(q.members.length, _q); const pr = project(this.paves, _q.x, _q.z, this._pr), P = this.paves[pr.p];
    const side = P.kerb, d = clamp(pr.d + side * 0.95, -P.half + 0.3, P.half - 0.3);
    g.p = pr.p; g.s = pr.s; g.d = d; this._route(w); w.dir = this._dirTo(w);
  }
  _show(w) { w.state = WALK; const M = w.cr.crowd.m; M.hide[w.ci] = 0; M.lod[w.ci] = 0; M.lodT[w.ci] = 1; w.fade = 1; w.moving = true; w.clip = 'Walk_Loop'; }
  _off(w) {
    this._release(w); w.state = OFF; w.cr.crowd.m.hide[w.ci] = 1; w.v = 0; w.vx = w.vz = 0;
  }
  _release(w) {
    const a = w.goal.a; if (a && w.goal.slot >= 0 && a.used[w.goal.slot] === w) a.used[w.goal.slot] = null;
    if (w.goal.cx && w.goal.side >= 0) { const sl = w.goal.cx.slots[w.goal.side]; const k = sl.indexOf(w); if (k >= 0) sl[k] = null; }
    if (w.goal.q && w.goal.kind !== 'door') w.goal.q.leave(w);
    w.goal.a = null; w.goal.slot = -1; w.goal.q = null; w.goal.cx = null; w.goal.side = -1;
  }
  // clothes for the hour: by day sunglasses and sun hats on some (Florida); none at night or in the rain
  _dress(w) {
    const e = w.cr, i = w.ci, base = e.base[i], F = _internal.F, r = w.r;
    let f = base;
    if (e.context !== 'theatre') {
      const day = this.hour >= 8 && this.hour < 18.5, style = w.look.style, hatOK = !/^(bun|buns|curly|ponytail)$/.test(style) && w.look.age > 4;
      f &= ~(F.sun | F.cap | F.sunhat);
      if (day && !this.rain) {
        if (!(base & F.glasses) && r() < 0.38) f |= F.sun;
        if (hatOK && ((base & (F.cap | F.sunhat)) || r() < 0.16)) f |= (base & (F.cap | F.sunhat)) || (w.look.sex === 'f' && r() < 0.6 ? F.sunhat : F.cap);
      }
    }
    this._flags(w, f);
  }
  _flags(w, f) { const e = w.cr, o = e.crowd.app, k = w.ci * _internal.NA * 4 + 36; if (o[k] !== f) { o[k] = f; e.dirty = true; } }
  _phone(w, on) { const F = _internal.F, k = w.ci * _internal.NA * 4 + 36, f = w.cr.crowd.app[k]; this._flags(w, on ? f | F.phone : f & ~F.phone); }

  // -------------------------------------------------------------------------------- goals and routes
  _walkOn(w) { w.state = WALK; w.tyaw = null; }
  _dirTo(w) { const tgtS = w.route.length ? (w.route[0].pa === w.p ? w.route[0].sa : w.route[0].sb) : w.goal.s; return tgtS >= w.s ? 1 : -1; }
  _route(w) {                                                   // crossings from w.p to w.goal.p (breadth first over the pavements)
    w.route.length = 0; if (w.goal.p === w.p) return true;
    let best = null, bc = Infinity;                               // one crossing away: the one that makes the walk shortest
    for (const c of this.adj[w.p]) { const o = c.pa === w.p ? c.pb : c.pa; if (o !== w.goal.p) continue; const sh = c.pa === w.p ? c.sa : c.sb, so = c.pa === w.p ? c.sb : c.sa, cost = Math.abs(sh - w.s) + Math.abs(so - w.goal.s); if (cost < bc) { bc = cost; best = c; } }
    if (best) { w.route.push(best); return true; }
    const prev = new Array(this.paves.length).fill(null), seen = new Set([w.p]), qq = [w.p];
    while (qq.length) { const p = qq.shift(); if (p === w.goal.p) break; for (const c of this.adj[p]) { const o = c.pa === p ? c.pb : c.pa; if (!seen.has(o)) { seen.add(o); prev[o] = [p, c]; qq.push(o); } } }
    if (!seen.has(w.goal.p)) return false;
    for (let p = w.goal.p; p !== w.p; p = prev[p][0]) w.route.unshift(prev[p][1]);
    return true;
  }
  _crossOK(w, c) {                                             // not when it just gave up crossing, nor when the kerb is crowded
    return !(w.noCross > 0) && c.n < (c.cap ?? 10);
  }
  _freeAnchor(w) {
    const cand = [];
    for (const a of this.anchors) {
      if (a.kind === 'queue') { if (a.q.members.length < a.cap && !w.theatre) cand.push([a, -1, 1]); continue; }
      if (Math.hypot(a.x - this.cam.x, a.z - this.cam.z) > this.radius) continue;
      const free = []; a.used.forEach((u, k) => { if (!u) free.push(k); }); if (!free.length) continue;
      if (a.kind === 'bench' && (w.look.age < 8)) continue;
      cand.push([a, free[Math.floor(w.r() * free.length)], (a.kind === 'window' ? 3 : a.kind === 'bench' ? 2.2 : a.kind === 'bus' ? 1.6 : 1) * (a.proj.p === w.p ? 1 : 0.25)]);
    }
    if (!cand.length) return null;
    let s = 0; for (const c of cand) s += c[2]; let x = w.r() * s; for (const c of cand) { x -= c[2]; if (x <= 0) return { a: c[0], k: c[1] }; }
    return { a: cand[0][0], k: cand[0][1] };
  }
  _pickGoal(w, fill) {
    this._release(w);
    const g = w.goal, r = w.r(), P = this.paves[w.p];
    g.a = null; g.slot = -1; g.q = null; g.cx = null; g.side = -1;
    if (r < 0.26) { const f = this._freeAnchor(w); if (f) {
      g.kind = 'anchor'; g.a = f.a; g.slot = f.k;
      if (f.a.kind === 'queue') { g.kind = 'queue'; g.q = f.a.q; this._queueGoal(w, f.a.q); }
      else { f.a.used[f.k] = w; project(this.paves, f.a.spots[f.k][0], f.a.spots[f.k][1], this._pr);
        const G = this.paves[this._pr.p]; g.p = this._pr.p; g.s = this._pr.s; g.d = clamp(this._pr.d, -G.half + 0.3, G.half - 0.3); }
      if (this._route(w) && (!w.route.length || this._crossOK(w, w.route[0]))) { w.dir = this._dirTo(w); return; }
      this._release(w); w.route.length = 0;
    } }
    if (r < 0.34 && this.adj[w.p].length && this._crossOK(w, this.adj[w.p][Math.floor(w.r() * this.adj[w.p].length)])) {   // to the other side of the street
      const c = this.adj[w.p][Math.floor(w.r() * this.adj[w.p].length)], o = c.pa === w.p ? c.pb : c.pa, so = c.pa === w.p ? c.sb : c.sa, Q = this.paves[o];
      g.kind = 'walk'; g.p = o; g.s = clamp(so + (w.r() - 0.5) * 60, 0, Q.len); g.d = (w.r() * 2 - 1) * (Q.half - 0.4);
      if (this._route(w)) { w.dir = this._dirTo(w); return; }
    }
    if (r < 0.45) {                                              // stop for a while on the building side (a phone call, a look round)
      const s = clamp(w.s + w.dir * (4 + w.r() * 16), 0.5, P.len - 0.5);
      g.kind = 'stop'; g.p = w.p; g.s = s; g.d = -P.kerb * (P.half - 0.45); w.route.length = 0; w.dir = s >= w.s ? 1 : -1;
      if (!this._zoneAt(P, s, g.d, w)) return;
    }
    g.kind = 'end'; g.p = w.p; g.s = w.dir > 0 ? P.len : 0; g.d = 0; w.route.length = 0;
    if (Math.abs(g.s - w.s) < 3) { w.dir = -w.dir; g.s = w.dir > 0 ? P.len : 0; }
  }
  _group(w, o) {                                                // a small group standing and talking on the building side
    const P = this.paves[o.p], n = 2 + Math.floor(this.r() * 2.6), rad = n === 2 ? 0.42 : 0.55;
    const d = -P.kerb * (P.half - 0.35 - rad); paveAt(P, o.s, d, this._p2); const cx = this._p2.x, cz = this._p2.z;
    const members = [w]; for (const x of this.W.slice(0, this.count)) { if (members.length >= n) break; if (x.state === OFF && x !== w) members.push(x); }
    if (members.length < 2) return false;
    const a0 = this.r() * 6.28, dur = 30 + this.r() * 120;
    for (let k = 0; k < members.length; k++) { const a = a0 + k * 6.283 / members.length, x = cx + Math.sin(a) * rad, z = cz + Math.cos(a) * rad; if (this._blocked(x, z, 0.6, null)) return false; }
    members.forEach((m, k) => {
      const a = a0 + k * 6.283 / members.length; if (m !== w) this._dress(m);
      m.x = cx + Math.sin(a) * rad; m.z = cz + Math.cos(a) * rad; m.y = P.y; m.yaw = a + Math.PI; m.p = o.p; project([P], m.x, m.z, this._pr); m.s = this._pr.s; m.d = this._pr.d; m.dir = this.r() < 0.5 ? 1 : -1;
      this._show(m); this._gridAdd(m); m.state = ACT; m.tyaw = m.yaw; m.goal.kind = 'group'; m.timer = dur + k * 4; m.acts = ACT_CLIPS.group; this._setClip(m, pickClip(m), false); m.fade = 1; m.moving = false; m.v = 0;
    });
    return true;
  }
  // a walker takes an anchor spot directly (first frame) or after walking to it
  _occupy(w, a, k, now) {
    const g = w.goal; g.kind = 'anchor'; g.a = a; g.slot = k;
    if (a.kind === 'queue') { g.kind = 'queue'; g.q = a.q; const s = a.q.join(w); if (now) { w.x = s.x; w.z = s.z; w.yaw = s.yaw; w.tyaw = s.yaw; this._arriveAct(w); } else this._stepTo(w, s.x, s.z, s.yaw, false); return; }
    a.used[k] = w; const sp = a.spots[k], yaw = a.yaw;
    if (a.kind === 'bench') {                                     // the standing place in front of the seat (the seated clip's feet)
      const o = seatOffset(w.S, w.sc), fx = Math.sin(yaw), fz = Math.cos(yaw);
      const x = sp[0] + fx * o.z, z = sp[1] + fz * o.z; w.seatY = (a.y ?? this.paves[a.proj.p].y) + a.seatH + o.y;
      if (now) { w.x = x; w.z = z; w.yaw = yaw; w.tyaw = yaw; w.y = w.seatY; w.sitting = 3; w.state = ACT; w.acts = ACT_CLIPS.bench; this._setClip(w, pickClip(w), false); w.fade = 1; w.moving = false; w.v = 0; w.timer = 20 + w.r() * 90; }
      else this._stepTo(w, x, z, yaw, false);
      return;
    }
    if (now) { w.x = sp[0]; w.z = sp[1]; w.yaw = yaw; w.tyaw = yaw; this._arriveAct(w); }
    else this._stepTo(w, sp[0], sp[1], yaw, false);
  }
  _stepTo(w, x, z, yaw, vanish, v) {
    w.state = STEP; w.tx = x; w.tz = z; w.tyaw = yaw; w.after = vanish ? 'vanish' : 'act'; w.stepV = v ?? Math.min(1.0, w.vPref); w.stuck = 0;
    if (!w.moving) this._startMove(w);
  }
  _arriveAct(w) {
    const g = w.goal, a = g.a; w.state = ACT; w.v = 0; w.moving = false;
    if (g.kind === 'queue') { w.acts = ACT_CLIPS.queue; w.timer = 1e9; }
    else if (g.kind === 'stop') { w.acts = ACT_CLIPS.stop; w.timer = 8 + w.r() * 30; }
    else if (a && a.kind === 'bench') { w.acts = ACT_CLIPS.bench; w.timer = 20 + w.r() * 90; this._setClip(w, 'Sitting_Enter', true); w.sitting = 1; return; }
    else if (a && a.kind === 'bus') { w.acts = ACT_CLIPS.bus; w.timer = 40 + w.r() * 160; }
    else if (a && a.kind === 'window') { w.acts = ACT_CLIPS.window; w.timer = 6 + w.r() * 24; }
    else { w.acts = ACT_CLIPS.stop; w.timer = 5 + w.r() * 10; }
    this._setClip(w, pickClip(w), false);
  }
  _leaveAct(w) {
    const g = w.goal;
    if (g.a && g.a.kind === 'bench' && w.sitting !== 2) { w.sitting = 2; this._setClip(w, 'Sitting_Exit', true); w.timer = w.S.clips.Sitting_Exit.dur; return; }
    w.sitting = 0; this._phone(w, false);
    const pr = project(this.paves, w.x, w.z, this._pr), P = this.paves[pr.p];
    w.p = pr.p; w.s = pr.s; w.d = clamp(pr.d, -P.half + 0.35, P.half - 0.35); w.y = P.y;
    this._pickGoal(w); this._walkOn(w); this._startMove(w);
    if (Math.abs(pr.d - w.d) > 0.05) { paveAt(P, w.s, w.d, this._p2); const keep = { ...w.goal }; w.state = STEP; w.tx = this._p2.x; w.tz = this._p2.z; w.tyaw = null; w.after = 'walk'; w.stepV = 0.8; }
  }

  // -------------------------------------------------------------------------------- one walker, one frame
  _step(w, dt) {
    const px = w.x, pz = w.z; if (w.noCross > 0) w.noCross -= dt;
    if (w.state === WALK) this._walk(w, dt);
    else if (w.state === WAIT) {
      const c = w.goal.cx; w.waited += dt;
      if (w.tyaw !== null) this._face(w, w.tyaw, dt);
      if (c.walk) {                                              // green: from a place out along the kerb, first to the stripes
        const a = w.goal.side ? c.b : c.a, ux = w.goal.side ? -c.ux : c.ux, uz = w.goal.side ? -c.uz : c.uz, lo = (w.x - a[0]) * -uz + (w.z - a[1]) * ux;
        if (Math.abs(lo) > c.w / 2 - 0.3) { const sl = c.slots[w.goal.side], k = sl.indexOf(w); if (k >= 0) sl[k] = null; w.slotK = -1; w.state = WALK; this._startMove(w); }
        else this._beginCross(w);
      }
    }
    else if (w.state === CROSS) {
      // in the crossing's own frame (along it from the near kerb, and to the walker's right): forward at its pace, drifting to
      // its own right-hand side so the two directions pass; inside the striped width whenever it is off the kerb; a sidestep
      // when someone is in the way
      w.crossAge += dt;
      const c = w.goal.cx, v = w.vPref * (c.walk ? 1 : 1.25), band = c.w / 2 - 0.35, f = v * dt, dl = clamp(w.clot - w.clo, -0.9 * dt, 0.9 * dt), sdl = 0.5 * dt;
      let moved = false;
      for (let k = 0; k < CROSS_TRY.length && !moved; k += 2) {
        const nal = w.cal + f * CROSS_TRY[k], m = CROSS_TRY[k + 1], nlo = w.clo + (m === 9 ? dl : m * sdl);
        if (Math.abs(nal - w.cal) + Math.abs(nlo - w.clo) < 1e-5) continue;   // (standing still is not a move)
        if (nal > -0.3 && nal < c.L + 0.3 && Math.abs(nlo) > band && (!(w.cal > -0.3 && w.cal < c.L + 0.3) || Math.abs(nlo) >= Math.abs(w.clo))) continue;   // (off the kerb only inside the stripes)
        const nx = w.ka[0] + w.kux * nal + w.klx * nlo, nz = w.ka[1] + w.kuz * nal + w.klz * nlo;
        if (this._free(w, nx, nz, w.stuck > 3 || w.crossAge > 20 ? 0.455 : w.stuck > 1 ? 0.47 : MIN_SEP * 0.9)) { w.x = nx; w.z = nz; w.cal = nal; w.clo = nlo; moved = true; w.v = v * CROSS_TRY[k]; }
      }
      if (moved) w.stuck = 0; else { w.v = 0; w.stuck += dt; }
      if ((w.stuck > 4 || w.crossAge > 10 || !c.walk && w.crossAge > 2) && w.cal < -0.25) {                        // can't get off the kerb (the crowd): not crossing after all
        const sl = c.slots[w.goal.side], k = sl.indexOf(w); if (k >= 0) sl[k] = null; w.goal.cx = null; w.goal.side = -1; w.route.length = 0; w.noCross = 30;
        const pr = project(this.paves, w.x, w.z, this._pr), P = this.paves[pr.p]; w.p = pr.p; w.s = pr.s; w.d = clamp(pr.d, -P.half + 0.35, P.half - 0.35); w.y = P.y; w.state = WALK; w.stuck = 0;
        this._pickGoal(w); return; }
      const along = w.cal, far = c.L - along;
      w.y = along < 0 ? w.crossY0 : along < 0.3 ? lerp(w.crossY0, c.y, along / 0.3) : far < 0 ? w.crossY1 : far < 0.3 ? lerp(w.crossY1, c.y, far / 0.3) : c.y;
      this._face(w, Math.atan2(w.kux, w.kuz), dt);
      const u = w.cal >= c.L + 0.45 || w.cal >= c.L + 0.1 && !moved ? 1 : 0;   // (up on the far kerb: walking on from there, however crowded)
      if (u >= 1) { const sl = c.slots[w.goal.side]; const k = sl.indexOf(w); if (k >= 0) sl[k] = null; w.route.shift(); w.goal.cx = null; w.goal.side = -1;
        const pr = project(this.paves, w.x, w.z, this._pr), P = this.paves[pr.p]; w.p = pr.p; w.s = pr.s; w.d = clamp(pr.d, -P.half + 0.35, P.half - 0.35); w.y = P.y; w.state = WALK; w.dir = this._dirTo(w);
        paveAt(P, w.s, w.d, this._p2); if (this._free(w, this._p2.x, this._p2.z, 0.47)) { w.x = this._p2.x; w.z = this._p2.z; } else { project([P], w.x, w.z, this._pr); w.s = this._pr.s; w.d = this._pr.d; } }
    }
    else if (w.state === STEP) {
      const dx = w.tx - w.x, dz = w.tz - w.z, dist = Math.hypot(dx, dz);
      if (dist < 0.04) {
        w.x = w.tx; w.z = w.tz;
        if (w.after === 'vanish') { if (w.goal.kind === 'door' && w.goal.a) {} this._off(w); return; }
        if (w.after === 'walk') { w.state = WALK; return; }
        this._arriveAct(w);
      } else {
        const v = Math.min(w.stepV, dist * 2 + 0.15), sx = w.x + dx / dist * v * dt, sz = w.z + dz / dist * v * dt;
        const ig = w.goal.q;
        if (this._free(w, sx, sz, w.stuck > 3 ? 0.47 : MIN_SEP * 0.9, ig)) { w.x = sx; w.z = sz; w.v = v; w.stuck = 0; } else { w.v = 0; w.stuck += dt; if (w.stuck > 8 && w.after !== 'vanish') { w.stuck = 0; this._release(w); this._leaveAct(w); } }
        this._face(w, dist > 0.4 ? Math.atan2(dx, dz) : (w.tyaw ?? w.yaw), dt);
      }
      if (w.state === STEP) { const P = this.paves[w.p]; w.y = lerp(w.y, P.y, Math.min(1, dt * 4)); }
    }
    else if (w.state === ACT) {
      w.timer -= dt;
      if (w.tyaw !== null && w.tyaw !== undefined) this._face(w, w.tyaw, dt);
      if (w.sitting === 1) { w.y = lerp(w.y, w.seatY, Math.min(1, dt * 3)); if (w.t >= w.S.clips.Sitting_Enter.dur - 0.05) { w.sitting = 3; this._setClip(w, pickClip(w), false); } }
      else if (w.sitting === 2) { w.y = lerp(w.y, this.paves[w.p].y, Math.min(1, dt * 3)); }
      else { w.vary -= dt; if (w.vary <= 0) this._setClip(w, pickClip(w), false); }
      if (w.timer <= 0) this._leaveAct(w);
    }
    // velocity (for others' steering)
    if (dt > 0) { w.vx = (w.x - px) / dt; w.vz = (w.z - pz) / dt; }
    // gone out of the circle round the camera: off (and the slot respawns elsewhere)
    if ((w.state === WALK || w.state === STEP && w.after !== 'act') && Math.hypot(w.x - this.cam.x, w.z - this.cam.z) > this.radius * 1.12 && !w.theatre) this._off(w);
  }
  _face(w, yaw, dt) { const dy = angDiff(w.yaw, yaw); w.yaw += clamp(dy, -3 * dt, 3 * dt); }
  _free(w, x, z, sep, ignoreQ) {                                 // may w move to (x, z)? not into a zone; not closer than sep to anyone it is not already closer to
    for (const Z of this.zones) { const inN = Z.segs ? Z.owner !== ignoreQ && inQueueZone(Z, x, z) : inZone(Z, x, z); if (inN) { const inO = Z.segs ? inQueueZone(Z, w.x, w.z) : inZone(Z, w.x, w.z); if (!inO) return false; } }
    const cx = Math.floor(x / 2), cz = Math.floor(z / 2);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let j = this.head[cellHash(cx + a, cz + b)]; j >= 0; j = this.next[j]) {
      const o = this.W[j]; if (o === w || o.state === OFF) continue;
      const dn = Math.hypot(o.x - x, o.z - z); if (dn >= sep) continue;
      if (dn < Math.hypot(o.x - w.x, o.z - w.z) - 1e-4) return false;
    }
    return true;
  }
  _walk(w, dt) {
    const P = this.paves[w.p], g = w.goal;
    // the target on this pavement: a crossing's kerb, or the goal
    let tS, tD, kind;
    if (w.route.length) { const c = w.route[0], side = c.pa === w.p ? 0 : 1; kind = 'kerb';
      if (!c.walk && Math.abs((side ? c.sb : c.sa) - w.s) < 9 && g.cx !== c) {      // red ahead: take a waiting place along the kerb
        const sl = c.slots[side]; let k = sl.indexOf(null); if (k < 0) { k = sl.length; sl.push(null); } sl[k] = w; g.cx = c; g.side = side; w.slotK = k; }
      // where to stand: on the walker's own right of the stripes (those coming the other way land on the other half), a row or
      // two back from the kerb, further along the kerb when it is crowded; on green the front row's place, then straight on
      const slot = g.cx === c && w.slotK >= 0, rows = Math.max(1, Math.floor((P.half - 0.3) / 0.75)), k = slot ? w.slotK : 0, row = k % rows, col = Math.floor(k / rows);
      const band = c.w / 2 - 0.35, lat = slot ? Math.min(band, 0.3 + col * 0.72) + Math.max(0, 0.3 + col * 0.72 - band) : band * (0.2 + 0.7 * w.lane);
      const a = side ? c.b : c.a, ux = side ? -c.ux : c.ux, uz = side ? -c.uz : c.uz, along = -(0.4 + row * 0.75);
      project([P], a[0] + ux * along - uz * lat, a[1] + uz * along + ux * lat, this._pr); tS = this._pr.s; tD = clamp(this._pr.d, -P.half + 0.3, P.half - 0.3);
    } else {
      if (g.kind === 'queue' && g.q && (w.qT = (w.qT || 0) - dt) <= 0) {   // (the line grows and shrinks: its tail followed, twice a second)
        w.qT = 0.5; g.q.spot(g.q.members.length, _q); project([P], _q.x, _q.z, this._pr); g.s = this._pr.s; g.d = clamp(this._pr.d + P.kerb * 0.95, -P.half + 0.3, P.half - 0.3); w.dir = g.s >= w.s ? 1 : -1; }
      tS = g.s; tD = g.d; kind = g.kind;
    }
    const rem = (tS - w.s) * w.dir;
    // arrived: at the place; or near it (within 1.2 m at a kerb, 0.8 m elsewhere) and held up there by others for a moment
    const near = Math.hypot(rem, tD - w.d), close = kind === 'kerb' ? 1.2 : kind === 'queue' ? 1.8 : 0.8;
    if (rem <= 0.06 && Math.abs(tD - w.d) < 0.15 || rem < -0.5 || near < close && w.still > (kind === 'kerb' ? 0.4 : 1.5)) { this._arrive(w, kind); return; }
    if (rem < -0.5) w.dir = -w.dir;
    // pace: one's own, slowing for a stop
    const stops = kind !== 'end' && kind !== 'walk';
    let vWant = stops ? Math.min(w.vPref, Math.sqrt(2 * 0.9 * Math.max(0, rem)) + 0.12) : w.vPref;
    // the lane: keep right (US), each at their own distance from the middle; near a stop, its place
    let dT = w.dir * w.lane * (P.half - 0.4);
    if (stops && rem < 5) dT = lerp(tD, dT, clamp((rem - 1) / 4, 0, 1));
    // a zone ahead (a door queue, a café's tables): the lane moves to the nearest free place beside it
    for (let k = 1; k <= 4; k++) { const sk = w.s + w.dir * k * 0.8; if (this._zoneAt(P, sk, dT, w)) { dT = this._freeD(P, sk, dT, w); break; } }
    const lim = P.half - 0.3; dT = clamp(dT, -lim, lim);
    paveAt(P, w.s, w.d, this._p); const fx = this._p.tx * w.dir, fz = this._p.tz * w.dir, rx = -fz, rz = fx;
    // steering: every third frame a (forward, sideways) velocity is chosen from 20 by a score — progress, the lane, and how
    // near the walk would come to each neighbour over the next 1.6 s (their velocities extrapolated); oncoming kept to the right
    if (--w.steerK <= 0) { w.steerK = 3; this._steer(w, P, fx, fz, rx, rz, vWant, dT, lim); }
    w.v = lerp(w.v, w.cvs, 1 - Math.exp(-dt * 3.5)); w.vr = lerp(w.vr || 0, w.cvd, 1 - Math.exp(-dt * 5));
    const ns = w.s + w.dir * w.v * dt, nd = clamp(w.d + w.dir * w.vr * dt, -lim, lim), dd = nd - w.d;
    const sep = w.stuck > 4 ? 0.47 : MIN_SEP, ig = null;
    const tryMove = (s, d) => { paveAt(P, s, d, this._p2); if (!this._free(w, this._p2.x, this._p2.z, sep, ig)) return false; w.s = s; w.d = d; w.x = this._p2.x; w.z = this._p2.z; w.y = P.y; return true; };
    if (tryMove(ns, nd)) w.stuck = 0;
    else if (tryMove(w.s, nd) || tryMove(ns, w.d)) { w.stuck = 0; w.v *= 0.7; }
    else { w.v *= 0.5; w.stuck += dt; w.steerK = 0; }
    if (w.still > 12 && g.kind !== 'queue' || w.still > 8 && w.route.length) {          // given up: another way (and not across, for a while)
      w.still = 0; if (w.route.length) { w.noCross = 30; const c = w.route[0]; if (g.cx === c) { const sl = c.slots[g.side], k = sl.indexOf(w); if (k >= 0) sl[k] = null; g.cx = null; } w.route.length = 0; } else w.dir = -w.dir;
      this._pickGoal(w); }
    // facing: along the pavement, turned by the sideways step
    const lat = dd / Math.max(dt, 1e-4);
    if (w.v > 0.05 || Math.abs(lat) > 0.05) this._face(w, Math.atan2(fx * w.v + rx * lat * w.dir, fz * w.v + rz * lat * w.dir), dt);
    // stopped (blocked) for a moment: still walking; for long: standing
    if (w.v < 0.12) w.still += dt; else w.still = 0;
    if (w.moving && w.still > 0.8) this._stopMove(w); else if (!w.moving && w.v > 0.2) this._startMove(w);
    if (P.len - w.s < 0.5 && w.dir > 0 || w.s < 0.5 && w.dir < 0) { if (kind === 'end') this._arrive(w, 'end'); }
  }
  _steer(w, P, fx, fz, rx, rz, vWant, dT, lim) {
    const nb = _nb; let n = 0;
    const cx = Math.floor(w.x / 2), cz = Math.floor(w.z / 2);
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (let j = this.head[cellHash(cx + a, cz + b)]; j >= 0; j = this.next[j]) {
      const o = this.W[j]; if (o === w || o.state === OFF || n >= 24) continue;
      const dx = o.x - w.x, dz = o.z - w.z; if (dx * dx + dz * dz > 16) continue;
      const k = n * 4; nb[k] = dx * fx + dz * fz; nb[k + 1] = dx * rx + dz * rz; nb[k + 2] = o.vx * fx + o.vz * fz; nb[k + 3] = o.vx * rx + o.vz * rz; n++;
    }
    const myR = w.dir * w.d, dTR = w.dir * dT;
    let best = -Infinity, bf = 0, br = 0;
    const rs = w.still > 4 ? 0.5 : w.still > 2 ? 0.62 : 0.9, rh = w.still > 4 ? 0.47 : w.still > 2 ? 0.5 : 0.56;   // (kept waiting: squeezes past closer)
    for (let c = 0; c < STEER.length; c += 2) {
      const vf = vWant * STEER[c], vr = STEER[c + 1], r1 = myR + vr * 1.0;
      if (Math.abs(r1) > lim + 0.1 && Math.abs(r1) > Math.abs(myR)) continue;
      let sc = vf * (1.2 + Math.min(2, w.still * 0.4)) - 0.55 * Math.abs(myR + vr * 1.2 - dTR) - 0.12 * Math.abs(vr);
      for (let i = 0; i < n; i++) {
        const k = i * 4, px = nb[k], py = nb[k + 1], dvx = nb[k + 2] - vf, dvy = nb[k + 3] - vr, dv2 = dvx * dvx + dvy * dvy;
        const t = dv2 > 1e-6 ? clamp(-(px * dvx + py * dvy) / dv2, 0, 1.6) : 0, ex = px + dvx * t, ey = py + dvy * t, dmin = Math.sqrt(ex * ex + ey * ey);
        const dc = Math.sqrt(px * px + py * py), d0 = Math.min(rs, dc);   // (only closing in counts: a walker already near someone may still move away)
        if (dmin < d0) sc -= ((d0 - dmin) * 7 + (dmin < rh ? (rh - dmin) * 25 : 0)) * (1 - t / 3.2);
        if (px > 0 && px < 4 && nb[k + 2] < -0.2 && vr < 0 && Math.abs(py) < 1) sc -= 0.15;       // oncoming: pass on the right
      }
      if (this.zones.length && (vf > 0.05 || vr !== 0) && this._zoneAt(P, w.s + w.dir * vf, (myR + vr) * w.dir, w)) sc -= 4;
      if (sc > best) { best = sc; bf = vf; br = vr; }
    }
    w.cvs = bf; w.cvd = br;
  }
  _zoneAt(P, s, d, w) { if (s < 0 || s > P.len) return false; paveAt(P, s, d, this._pr); for (const Z of this.zones) { if (Z.segs ? inQueueZone(Z, this._pr.x, this._pr.z) : inZone(Z, this._pr.x, this._pr.z)) return true; } return false; }
  _freeD(P, s, dT, w) { let best = dT, bd = Infinity; for (let d = -P.half + 0.3; d <= P.half - 0.3; d += 0.2) { if (this._zoneAt(P, s, d, w)) continue; const c = Math.abs(d - dT); if (c < bd) { bd = c; best = d; } } return best; }
  _arrive(w, kind) {
    const g = w.goal;
    if (kind === 'kerb') { const c = w.route[0]; if (g.cx !== c) { const side = c.pa === w.p ? 0 : 1; g.cx = c; g.side = side; const sl = c.slots[side]; let k = sl.indexOf(null); if (k < 0) { k = sl.length; sl.push(null); } sl[k] = w; w.slotK = k; }
      if (c.walk) this._beginCross(w); else { w.state = WAIT; w.waited = 0; this._stopMove(w); w.v = 0; w.tyaw = Math.atan2((g.side ? -1 : 1) * c.ux, (g.side ? -1 : 1) * c.uz); w.yaw = lerp(w.yaw, w.yaw + angDiff(w.yaw, w.tyaw), 0.5); w.acts = ACT_CLIPS.kerb; this._setClip(w, pickClip(w), false); }
      return; }
    if (kind === 'anchor' && g.a) { this._occupy(w, g.a, g.slot, false); return; }
    if (kind === 'queue' && g.q) {                              // beside the tail: join (or, the line having grown, walk on beside it)
      g.q.spot(g.q.members.length, _q); const pr = project(this.paves, _q.x, _q.z, this._pr);
      if (pr.p === w.p && Math.abs(pr.s - w.s) > 1.6) { this._queueGoal(w, g.q); return; }
      const s = g.q.join(w); this._stepTo(w, s.x, s.z, s.yaw, false, 0.8); return; }
    if (kind === 'stop') { w.tyaw = null; this._arriveAct(w); return; }
    if (kind === 'end') { if (!this._seen(w) && !w.theatre) { this._off(w); return; } }
    this._pickGoal(w);
  }
  _beginCross(w) {
    const g = w.goal, c = g.cx, side = g.side, a = side ? c.b : c.a, b = side ? c.a : c.b, ux = side ? -c.ux : c.ux, uz = side ? -c.uz : c.uz;
    const lx = -uz, lz = ux;                                     // the walker's right while crossing
    w.ka = a; w.kux = ux; w.kuz = uz; w.klx = lx; w.klz = lz;
    w.cal = (w.x - a[0]) * ux + (w.z - a[1]) * uz; w.clo = (w.x - a[0]) * lx + (w.z - a[1]) * lz;
    w.clot = (c.w / 2 - 0.35) * (0.2 + 0.7 * w.lane);              // its place across the stripes: on its own right
    w.crossY0 = this.paves[side ? c.pb : c.pa].y; w.crossY1 = this.paves[side ? c.pa : c.pb].y;
    w.state = CROSS; w.enteredRed = !c.walk; w.crossAge = 0; this._phone(w, false); this._startMove(w);
    w.d = 0; // (off the pavement while crossing)
  }

  // -------------------------------------------------------------------------------- the motion → the crowd member
  _setClip(w, clip, once) {
    const M = w.cr.crowd.m, i = w.ci;
    w.fromClip = w.cr.crowd.clipNames[M.clip[i]]; w.fromT = M.t[i]; w.fade = 0; w.fromMove = w.moving;
    w.moving = false; w.clip = clip; w.once = once; w.t = once ? 0 : w.r() * 8; w.vary = 8 + w.r() * 12;
    this._phone(w, clip === 'Idle_TalkingPhone_Loop');
  }
  _startMove(w) { if (w.moving) return; const M = w.cr.crowd.m, i = w.ci; w.fromClip = w.cr.crowd.clipNames[M.clip[i]]; w.fromT = M.t[i]; w.fade = 0; w.fromMove = false; w.moving = true; w.ph = 0.5; this._phone(w, false); }
  _stopMove(w) { if (!w.moving) return; this._setClip(w, w.state === WAIT || w.acts === ACT_CLIPS.kerb ? 'Idle_Loop' : 'Idle_Loop', false); w.still = 0; }
  _animate(w, dt) {
    const C = w.cr.crowd, M = C.m, i = w.ci, S = w.S, ci = C.ci;
    if (w.fade < 1) w.fade = Math.min(1, w.fade + dt / FADE);
    M.x[i] = w.x; M.y[i] = w.y; M.z[i] = w.z; M.yaw[i] = w.yaw;
    if (w.moving) {
      const g = gaitBlend(S, Math.max(w.v, 0.05) / w.sc, _gb); w.ph = (w.ph + dt / g.dur) % 1;
      const ca = S.clips[g.a]; M.clip[i] = ci[g.a]; M.t[i] = ((w.ph + ca.phase0) % 1) * ca.dur;
      if (g.w > 0.001 && w.fade >= 1) { const cb = S.clips[g.b]; M.clipB[i] = ci[g.b]; M.tB[i] = ((w.ph + cb.phase0) % 1) * cb.dur; M.wB[i] = g.w; } else M.wB[i] = 0;
      M.speed[i] = w.v;
    } else {
      const c = S.clips[w.clip]; w.t += dt * (w.once ? 1 : w.rate);
      M.clip[i] = ci[w.clip]; M.t[i] = w.once ? Math.min(w.t, c.dur - 1e-3) : w.t; M.wB[i] = 0; M.speed[i] = 0;
    }
    if (w.fade < 1) { if (!w.fromMove) w.fromT += dt * w.rate; M.clipB[i] = ci[w.fromClip]; M.tB[i] = w.fromT; M.wB[i] = 1 - smooth(w.fade); }
  }
  dispose() { for (const e of this.crowds) e.crowd.dispose(); this.crowds.length = 0; this.group.removeFromParent(); }
}
// crossing moves, in order of preference: (forward share, sideways: 9 = toward its lane, ±1 = a sidestep right / left)
const CROSS_TRY = [1, 9, 1, 0, 0, 9, 0.6, 1, 0.6, -1, 0, 1, 0, -1];
const _gb = {}, _nb = new Float32Array(24 * 4);
// steering candidates: (forward share of the wanted pace, sideways m/s to the walker's right)
const STEER = [1, 0, 1, 0.3, 1, -0.3, 1, 0.6, 1, -0.6, 0.6, 0, 0.6, 0.35, 0.6, -0.35, 0.6, 0.7, 0.6, -0.7, 0.25, 0, 0.25, 0.5, 0.25, -0.5, 0.25, 0.8, 0.25, -0.8, 0, 0, 0, 0.5, 0, -0.5, 0, 0.8, 0, -0.8];
function cellHash(x, z) { return ((x * 73856093) ^ (z * 19349663)) & 4095; }
// what people do while standing, by activity (clip, weight); varied every 8–20 s with a cross-fade
const ACT_CLIPS = {
  group: [['Idle_Talking_Loop', 5], ['Idle_Loop', 2], ['Idle_FoldArms_Loop', 1], ['Idle_No_Loop', 0.4]],
  queue: [['Idle_Loop', 4], ['Idle_TalkingPhone_Loop', 1.4], ['Idle_Talking_Loop', 1.6], ['Idle_FoldArms_Loop', 1]],
  bus: [['Idle_Loop', 3], ['Idle_TalkingPhone_Loop', 2], ['Idle_FoldArms_Loop', 1.4]],
  window: [['Idle_Loop', 4], ['Idle_FoldArms_Loop', 1]],
  stop: [['Idle_TalkingPhone_Loop', 3], ['Idle_Loop', 1.5]],
  kerb: [['Idle_Loop', 4], ['Idle_TalkingPhone_Loop', 0.8], ['Idle_FoldArms_Loop', 0.6]],
  bench: [['Sitting_Rest_Loop', 3], ['Sitting_Crossed_Loop', 2], ['Sitting_Talking_Loop', 1], ['Sitting_Armrest_Loop', 0.6]],
};
function pickClip(w) { const L = w.acts || ACT_CLIPS.stop; let s = 0; for (const c of L) s += c[1]; let x = w.r() * s; for (const c of L) { x -= c[1]; if (x <= 0) return c[0]; } return L[0][0]; }
export const _pedInternal = { paveAt, project, makePave, inZone, makeZone, OFF, WALK, WAIT, CROSS, STEP, ACT, MIN_SEP };
