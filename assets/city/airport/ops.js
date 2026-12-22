// TAMARIND INTERNATIONAL — flight operations (pure JS, no three.js; runs in Node for the checks).
//
// The day is SIMULATED ONCE, ahead of time, from (seed, day, wind schedule): a timetable is drawn, stands are planned,
// and then every aircraft is flown and taxied through the day on a fixed 0.5 s step (landing slots, go-arounds,
// departure releases, pushbacks, locks on the pier lanes and junctions, following distance). What each aircraft did is
// recorded as PHASES (air samples, ground samples along a path, parked), so that the page can ask "where is everything at
// 3:47 pm" at any time, in any order, for free: the animated layer (near the camera) and the statistical layer (far away:
// only stand occupancy and the timetable) read the same record, so they cannot disagree and nothing pops.
import { C, D, R, TYPES, RUNWAYS, NODES, EDGES, STANDS, STAND_BY_ID, B_N, H_N, P_S, LANE_TOP, APRONS, fits, laneFlow, rwyDir, rwyEnd, toWorld, bearingOf, taxiWidth } from './layout.js';

const DEG = Math.PI / 180, G = 9.81, DT = 0.5, TAN3 = Math.tan(3 * DEG);
export const DAY = 86400;

// ------------------------------------------------------------------------------------------------------------ helpers
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const wrapPi = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
export function clock12(t, withSec = false) {            // seconds since midnight -> "7:05 am"
  t = ((Math.floor(t) % DAY) + DAY) % DAY;
  const h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s = t % 60;
  const ap = h < 12 ? 'am' : 'pm', hh = h % 12 === 0 ? 12 : h % 12;
  return hh + ':' + String(m).padStart(2, '0') + (withSec ? ':' + String(s).padStart(2, '0') : '') + ' ' + ap;
}

// ------------------------------------------------------------------------------------------------------------ the world's cast
// Invented airlines (no real names, codes are only letters on a board) and invented cities with a bearing (where the
// flight comes from / goes to, true degrees from the field) and a stage length.
export const AIRLINES = {
  TQ: { name: 'Tamarind Air', home: true },
  TC: { name: 'Tamarind Connect' },
  OY: { name: 'Ospreyline' },
  HN: { name: 'Heron Atlantic' },
  BV: { name: 'Bellamar Airways' },
  SG: { name: 'Sunglade Holidays' },
  CQ: { name: 'Coquina Air' },
  HX: { name: 'Heron Express' },
  SM: { name: 'Saltmarsh Air' },
  KI: { name: 'Keys Island Air' },
  AU: { name: 'Aurelia International' },
  MG: { name: 'Mangrove Cargo', cargo: true },
};
// per type: the liveries it is painted in (index = livery slot in that type's atlas)
export const FLEET = {
  narrow: ['TQ', 'OY', 'HN', 'BV', 'SG', 'MG'],
  regional: ['TC', 'CQ', 'HX', 'SM'],
  turboprop: ['CQ', 'TC', 'KI', 'MG'],
  wide: ['BV', 'HN', 'AU', 'MG'],
  biz: ['PK', 'TE', 'P1', 'P2'],
  piston: ['FA', 'R1', 'R2', 'R3', 'R4'],
};
export const CITIES = [
  { name: 'Port Calloway', brg: 10, stage: 's' }, { name: 'Marisol Bay', brg: 140, stage: 's' }, { name: 'Ashby Springs', brg: 50, stage: 's' },
  { name: 'Cypress Landing', brg: 95, stage: 's' }, { name: 'Halvorsen', brg: 355, stage: 's' }, { name: 'Santa Corinna', brg: 170, stage: 's' },
  { name: 'Lake Arbelo', brg: 80, stage: 's' }, { name: 'Kestrel Harbor', brg: 320, stage: 's' }, { name: 'Brightwater', brg: 25, stage: 's' },
  { name: 'Merriton', brg: 40, stage: 's' }, { name: 'New Halden', brg: 20, stage: 'm' }, { name: 'Corvallo', brg: 280, stage: 'm' },
  { name: 'Ravenmoor', brg: 5, stage: 'm' }, { name: 'Glenmora', brg: 300, stage: 'm' }, { name: 'Isla Paloma', brg: 150, stage: 'm' },
  { name: 'Saint Dorian', brg: 125, stage: 'm' }, { name: 'Lisvara', brg: 60, stage: 'l' }, { name: 'Orlenne', brg: 45, stage: 'l' },
  { name: 'Port Severin', brg: 100, stage: 'l' }, { name: 'Estrella del Mar', brg: 175, stage: 'l' }, { name: 'Aurelia City', brg: 230, stage: 'l' },
];
// frame direction (unit, in s/n) toward a true bearing
function bearingDir(brg) {
  const a = brg * DEG, wx = Math.sin(a), wz = -Math.cos(a);                 // world (x, z) of that bearing
  return [wx * D[0] + wz * D[1], wx * R[0] + wz * R[1]];
}

// ------------------------------------------------------------------------------------------------------------ paths
// A ground path: a polyline filleted at its corners, sampled every metre: s, n, heading (unwrapped), curvature, kind.
const KIND = { runway: 0, taxiway: 1, rapid: 2, taxilane: 3, leadin: 4, push: 5, crossing: 6 };
export class Path {
  constructor(pts, radii, kinds) {
    const pieces = []; let total = 0;
    const m = pts.length, seg = [];
    for (let i = 0; i + 1 < m; i++) { const ds = pts[i + 1][0] - pts[i][0], dn = pts[i + 1][1] - pts[i][1], L = Math.hypot(ds, dn); seg.push({ L, u: [ds / L, dn / L] }); }
    // tangent lengths at each corner
    const tl = new Array(m).fill(0), rr = new Array(m).fill(0), th = new Array(m).fill(0);
    for (let i = 1; i + 1 < m; i++) {
      const u1 = seg[i - 1].u, u2 = seg[i].u, cr = u1[0] * u2[1] - u1[1] * u2[0], dt = u1[0] * u2[0] + u1[1] * u2[1];
      const a = Math.atan2(cr, dt); th[i] = a;
      if (Math.abs(a) < 1e-4) continue;
      let t = radii[i] * Math.tan(Math.abs(a) / 2);
      const lim1 = i - 1 === 0 ? seg[i - 1].L * 0.98 : seg[i - 1].L * 0.5, lim2 = i + 1 === m - 1 ? seg[i].L * 0.98 : seg[i].L * 0.5;
      t = Math.min(t, lim1, lim2); tl[i] = t; rr[i] = t / Math.tan(Math.abs(a) / 2);
    }
    let p = pts[0].slice(), h = Math.atan2(seg[0].u[1], seg[0].u[0]);
    for (let i = 0; i + 1 < m; i++) {
      const L = seg[i].L - tl[i] - tl[i + 1];
      if (L > 1e-6) { pieces.push({ t: 'L', p: p.slice(), h, len: L, kind: kinds[i] }); total += L; }
      p = [pts[i + 1][0] - seg[i].u[0] * tl[i + 1], pts[i + 1][1] - seg[i].u[1] * tl[i + 1]];
      if (i + 2 < m && tl[i + 1] > 0) {
        const r = rr[i + 1], a = th[i + 1], sg = Math.sign(a);
        const right = [-Math.sin(h), Math.cos(h)];
        const c = [p[0] + sg * right[0] * r, p[1] + sg * right[1] * r];
        pieces.push({ t: 'A', c, r, sg, h0: h, len: r * Math.abs(a), kind: kinds[i + 1] === KIND.runway ? kinds[i] : kinds[i + 1] });
        total += r * Math.abs(a); h += a;
        p = [pts[i + 1][0] + seg[i + 1].u[0] * tl[i + 1], pts[i + 1][1] + seg[i + 1].u[1] * tl[i + 1]];
      } else if (i + 2 < m) h = Math.atan2(seg[i + 1].u[1], seg[i + 1].u[0]);
    }
    const N = Math.max(2, Math.ceil(total) + 1);
    this.len = total; this.n = N;
    this.S = new Float32Array(N); this.Nn = new Float32Array(N); this.H = new Float32Array(N); this.K = new Float32Array(N); this.KIND = new Uint8Array(N);
    let pi = 0, acc = 0;
    for (let k = 0; k < N; k++) {
      let d = Math.min(k, total);
      while (pi < pieces.length - 1 && d > acc + pieces[pi].len) { acc += pieces[pi].len; pi++; }
      const pc = pieces[pi], l = clamp(d - acc, 0, pc.len);
      if (pc.t === 'L') { this.S[k] = pc.p[0] + Math.cos(pc.h) * l; this.Nn[k] = pc.p[1] + Math.sin(pc.h) * l; this.H[k] = pc.h; this.K[k] = 0; }
      else {
        const hh = pc.h0 + pc.sg * l / pc.r, rx = -Math.sin(hh), ry = Math.cos(hh);
        this.S[k] = pc.c[0] - pc.sg * rx * pc.r; this.Nn[k] = pc.c[1] - pc.sg * ry * pc.r; this.H[k] = hh; this.K[k] = pc.sg / pc.r;
      }
      this.KIND[k] = pc.kind;
    }
  }
  at(d, out) {                                            // out = [s, n, heading]
    const x = clamp(d, 0, this.len), i = Math.min(this.n - 2, Math.floor(x)), f = x - i;
    out[0] = this.S[i] + (this.S[i + 1] - this.S[i]) * f; out[1] = this.Nn[i] + (this.Nn[i + 1] - this.Nn[i]) * f; out[2] = this.H[i] + (this.H[i + 1] - this.H[i]) * f;
    return out;
  }
  idx(d) { return clamp(Math.round(d), 0, this.n - 1); }
}

// directed routing per configuration
const ADJ = {};
function adj(cfg) {
  if (ADJ[cfg]) return ADJ[cfg];
  const A = {};
  for (const e of EDGES) {
    const dr = e.dir[cfg]; if (!dr) continue;
    const L = Math.hypot(NODES[e.a][0] - NODES[e.b][0], NODES[e.a][1] - NODES[e.b][1]);
    if (dr === '+' || dr === '=') (A[e.a] = A[e.a] || []).push({ to: e.b, L, e });
    if (dr === '-' || dr === '=') (A[e.b] = A[e.b] || []).push({ to: e.a, L, e });
  }
  return (ADJ[cfg] = A);
}
export function route(from, to, cfg, avoidKinds = ['runway', 'crossing']) {
  if (from === to) return [from];
  const A = adj(cfg), dist = { [from]: 0 }, prev = {}, edgeTo = {}, done = new Set(), q = [from];
  while (q.length) {
    let bi = 0; for (let i = 1; i < q.length; i++) if (dist[q[i]] < dist[q[bi]]) bi = i;
    const u = q.splice(bi, 1)[0]; if (done.has(u)) continue; done.add(u);
    if (u === to) break;
    for (const { to: v, L, e } of A[u] || []) {
      if (avoidKinds.includes(e.kind) && v !== to) continue;
      const nd = dist[u] + L; if (dist[v] === undefined || nd < dist[v] - 1e-9) { dist[v] = nd; prev[v] = u; edgeTo[v] = e; q.push(v); }
    }
  }
  if (dist[to] === undefined) return null;
  const out = [to]; while (out[0] !== from) out.unshift(prev[out[0]]);
  out.edges = out.slice(1).map(v => edgeTo[v]);
  return out;
}
function edgeBetween(a, b) { return EDGES.find(e => (e.a === a && e.b === b) || (e.a === b && e.b === a)); }

// ------------------------------------------------------------------------------------------------------------ zones (locks)
// Pier lanes P / Q (with their mouths on B), the merge junctions, and the whole GA ground network.
const ZONES = [
  { id: 'P', test: (s, n) => (Math.abs(s + P_S) < 24 && n > B_N && n < LANE_TOP + 5) || (Math.abs(s + P_S) < 55 && Math.abs(n - B_N) < 30) },
  { id: 'Q', test: (s, n) => (Math.abs(s - P_S) < 24 && n > B_N && n < LANE_TOP + 5) || (Math.abs(s - P_S) < 55 && Math.abs(n - B_N) < 30) },
  { id: 'GA', test: (s, n) => n < -372 },
  ...[['B', -600, B_N], ['B', 600, B_N], ['A', -950, 180], ['A', -762, 180], ['A', 762, 180], ['A', 950, 180]].map(([l, s0, n0]) =>
    ({ id: 'J' + l + s0, test: (s, n) => Math.hypot(s - s0, n - n0) < 75 })),
];
function zoneIntervals(path, len) {      // [{z, d0, d1}] where the nose is inside a zone (d1 extended by the aircraft's length)
  const out = [];
  for (let zi = 0; zi < ZONES.length; zi++) {
    const z = ZONES[zi]; let inside = false, d0 = 0;
    for (let k = 0; k < path.n; k++) {
      const t = z.test(path.S[k], path.Nn[k]);
      if (t && !inside) { inside = true; d0 = k; }
      if (!t && inside) { inside = false; out.push({ z: zi, d0, d1: k + len }); }
    }
    if (inside) out.push({ z: zi, d0, d1: Infinity });
  }
  return out;
}

// ------------------------------------------------------------------------------------------------------------ footprints
// Three boxes per aircraft in the field frame: fuselage, wing, tailplane. box = [cx, cy, ux, uy, halfL, halfW].
function footprint(T, ms, mn, psi, out, inflate = 0, fwd = 0) {
  const ux = Math.cos(psi), uy = Math.sin(psi);
  const fc = T.mainX - T.len / 2;
  out[0][0] = ms + ux * (fc + fwd / 2); out[0][1] = mn + uy * (fc + fwd / 2); out[0][2] = ux; out[0][3] = uy; out[0][4] = T.len / 2 + fwd / 2 + inflate; out[0][5] = T.dia / 2 + 0.4 + inflate;
  const wx = T.cls === 'turboprop' || T.cls === 'piston' ? 2.0 : T.cls === 'biz' ? -1.2 : 1.2;
  out[1][0] = ms + ux * wx; out[1][1] = mn + uy * wx; out[1][2] = ux; out[1][3] = uy; out[1][4] = T.len * 0.075 + inflate; out[1][5] = T.span / 2 + inflate;
  const tx = -(T.len - T.mainX) + T.len * 0.07;
  out[2][0] = ms + ux * tx; out[2][1] = mn + uy * tx; out[2][2] = ux; out[2][3] = uy; out[2][4] = T.len * 0.045 + inflate; out[2][5] = T.span * (T.cls === 'piston' ? 0.16 : 0.18) + inflate;
  return out;
}
function boxHit(a, b) {               // separating axis test, two oriented rectangles
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const axes = [[a[2], a[3]], [-a[3], a[2]], [b[2], b[3]], [-b[3], b[2]]];
  for (const [ax, ay] of axes) {
    const ra = a[4] * Math.abs(a[2] * ax + a[3] * ay) + a[5] * Math.abs(-a[3] * ax + a[2] * ay);
    const rb = b[4] * Math.abs(b[2] * ax + b[3] * ay) + b[5] * Math.abs(-b[3] * ax + b[2] * ay);
    if (Math.abs(dx * ax + dy * ay) > ra + rb) return false;
  }
  return true;
}
export function fpHit(fa, fb) { for (const a of fa) for (const b of fb) if (boxHit(a, b)) return true; return false; }
const newFP = () => [new Array(6).fill(0), new Array(6).fill(0), new Array(6).fill(0)];

// ------------------------------------------------------------------------------------------------------------ air paths
// Horizontal track pieces from a start point/heading: {line: len} or {arc: r, ang (signed, + = right turn)}.
function track(p0, h0, pieces, step = 4) {
  const pts = [[p0[0], p0[1], h0, 0]]; let p = p0.slice(), h = h0, L = 0;
  for (const pc of pieces) {
    if (pc.line !== undefined) {
      const n = Math.max(1, Math.ceil(pc.line / step));
      for (let i = 1; i <= n; i++) { const l = pc.line * i / n; pts.push([p[0] + Math.cos(h) * l, p[1] + Math.sin(h) * l, h, L + l]); }
      p = [p[0] + Math.cos(h) * pc.line, p[1] + Math.sin(h) * pc.line]; L += pc.line;
    } else {
      const sg = Math.sign(pc.ang), len = pc.arc * Math.abs(pc.ang), n = Math.max(2, Math.ceil(len / step));
      const right = [-Math.sin(h), Math.cos(h)], c = [p[0] + sg * right[0] * pc.arc, p[1] + sg * right[1] * pc.arc];
      for (let i = 1; i <= n; i++) {
        const l = len * i / n, hh = h + sg * l / pc.arc;
        pts.push([c[0] - sg * (-Math.sin(hh)) * pc.arc, c[1] - sg * Math.cos(hh) * pc.arc, hh, L + l]);
      }
      h += pc.ang; p = [pts[pts.length - 1][0], pts[pts.length - 1][1]]; L += len;
    }
  }
  return pts;
}
function bezierPts(P0, P1, P2, P3, n = 400) {
  const pts = []; let L = 0, prev = null;
  for (let i = 0; i <= n; i++) {
    const t = i / n, a = (1 - t) ** 3, b = 3 * (1 - t) ** 2 * t, c = 3 * (1 - t) * t * t, d = t ** 3;
    const x = a * P0[0] + b * P1[0] + c * P2[0] + d * P3[0], y = a * P0[1] + b * P1[1] + c * P2[1] + d * P3[1];
    if (prev) L += Math.hypot(x - prev[0], y - prev[1]);
    pts.push([x, y, 0, L]); prev = [x, y];
  }
  for (let i = 0; i < pts.length; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; pts[i][2] = Math.atan2(b[1] - a[1], b[0] - a[0]); }
  return pts;
}
// Turn a horizontal track (pts with cumulative length) + height(l) + speed(l) + pitch(l) into 0.5 s samples
// [s, n, h, yaw, pitch, roll, v]. Returns { data: Float32Array, n, dur, tAt(l) }.
function sampleAir(pts, hOf, vOf, pitchOf, maxBank = 30) {
  // unwrap headings
  for (let i = 1; i < pts.length; i++) pts[i][2] = pts[i - 1][2] + wrapPi(pts[i][2] - pts[i - 1][2]);
  const Ltot = pts[pts.length - 1][3];
  const NL = Math.ceil(Ltot / 5) + 1, tl = new Float64Array(NL);       // time at each 5 m of track
  for (let i = 1; i < NL; i++) { const l0 = (i - 1) * 5, l1 = Math.min(Ltot, i * 5); tl[i] = tl[i - 1] + (l1 - l0) * 0.5 * (1 / vOf(l0) + 1 / vOf(l1)); }
  const dur = tl[NL - 1], ns = Math.floor(dur / DT) + 2;
  const data = new Float32Array(ns * 7);
  const lOfT = (t) => { let lo = 0, hi = NL - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (tl[m] <= t) lo = m; else hi = m; } const f = (t - tl[lo]) / Math.max(1e-9, tl[hi] - tl[lo]); return Math.min(Ltot, (lo + clamp(f, 0, 1)) * 5); };
  let pi = 0; const P = [0, 0, 0];
  const posAt = (l) => { while (pi > 0 && pts[pi][3] > l) pi--; while (pi < pts.length - 2 && pts[pi + 1][3] < l) pi++; const a = pts[pi], b = pts[pi + 1], f = clamp((l - a[3]) / Math.max(1e-9, b[3] - a[3]), 0, 1); P[0] = a[0] + (b[0] - a[0]) * f; P[1] = a[1] + (b[1] - a[1]) * f; P[2] = a[2] + (b[2] - a[2]) * f; return P; };
  for (let k = 0; k < ns; k++) {
    const t = Math.min(dur, k * DT), l = lOfT(t); posAt(l);
    const o = k * 7; data[o] = P[0]; data[o + 1] = P[1]; data[o + 2] = hOf(l); data[o + 3] = P[2]; data[o + 4] = pitchOf(l) * DEG; data[o + 6] = vOf(l);
  }
  // roll from the rate of turn (bank = atan(v * yawRate / g)), smoothed
  for (let k = 0; k < ns; k++) {
    const a = Math.max(0, k - 2), b = Math.min(ns - 1, k + 2);
    const rate = (data[b * 7 + 3] - data[a * 7 + 3]) / Math.max(DT, (b - a) * DT);
    data[k * 7 + 5] = clamp(Math.atan(data[k * 7 + 6] * rate / G), -maxBank * DEG, maxBank * DEG);
  }
  return { data, n: ns, dur, tAt: (l) => { const i = clamp(l / 5, 0, NL - 1), i0 = Math.floor(i), i1 = Math.min(NL - 1, i0 + 1); return tl[i0] + (tl[i1] - tl[i0]) * (i - i0); } };
}

// The approach to a runway end: from an entry point toward the origin city, a curve onto a 10 km final, a 3 degree glide
// to the aiming point 300 m past the threshold, a flare. Returns samples + times of threshold and touchdown.
function finalGeometry(rw, cfg, T) {
  const dir = rwyDir(cfg), thr = rw.thr[rwyEnd(rw, cfg)];
  const piston = T.cls === 'piston';
  const aim = piston ? 150 : 300, slope = piston ? Math.tan(4 * DEG) : TAN3;
  // flare: from height hf, shape (1-p)^1.5, matched to the glide slope's gradient
  const hf = piston ? 4 : T.cls === 'wide' ? 10 : 8;
  const xf = aim - hf / slope, Lf = 1.5 * hf / slope, xtd = xf + Lf;
  const hAt = (x) => x < xf ? (aim - x) * slope : hf * Math.pow(Math.max(0, 1 - (x - xf) / Lf), 1.5);
  return { dir, thr, aim, slope, xf, xtd, hAt };
}
function approachAir(rw, cfg, T, entryDir, opts = {}) {
  const fg = finalGeometry(rw, cfg, T), dir = fg.dir, u = [dir, 0];
  const piston = T.cls === 'piston', biz = T.cls === 'biz';
  const xFaf = piston ? -2500 : -10000;
  const F = [fg.thr + dir * xFaf, rw.n];
  const Er = piston ? 9000 : 22000;
  const E = [entryDir[0] * Er, rw.n + entryDir[1] * Er];
  const P2 = [F[0] - u[0] * (piston ? 2000 : 5000), F[1]];
  const dE = Math.hypot(P2[0] - E[0], P2[1] - E[1]);
  const P1 = [E[0] + (P2[0] - E[0]) / dE * Math.min(8000, dE * 0.4), E[1] + (P2[1] - E[1]) / dE * Math.min(8000, dE * 0.4)];
  const bz = bezierPts(E, P1, P2, F);
  const Lb = bz[bz.length - 1][3];
  const fin = track(F, dir > 0 ? 0 : Math.PI, [{ line: fg.xtd - xFaf }], 5);
  const pts = bz.concat(fin.slice(1).map(p => [p[0], p[1], p[2], p[3] + Lb]));
  const Ltot = pts[pts.length - 1][3];
  const hE = piston ? 450 : biz ? 1300 : 1600, hF = fg.hAt(xFaf);
  const xOf = (l) => xFaf + (l - Lb);                      // distance past the threshold on the final
  const hOf = (l) => l < Lb ? lerp(hE, hF, Math.pow(l / Lb, 0.8)) : fg.hAt(xOf(l));
  const vE = piston ? 50 : biz ? 105 : T.cls === 'turboprop' ? 95 : 118, vF = T.vapp + (piston ? 4 : 12);
  const vOf = (l) => {
    if (l < Lb) return lerp(vE, vF, l / Lb);
    const x = xOf(l);
    if (x < xFaf + 6000) return lerp(vF, T.vapp, clamp((x - xFaf) / 6000, 0, 1));
    if (x < fg.xf) return T.vapp;
    return T.vapp - 3.5 * clamp((x - fg.xf) / (fg.xtd - fg.xf), 0, 1);
  };
  const pitchOf = (l) => { if (l < Lb) return piston ? 2 : 1.5; const x = xOf(l); if (x < fg.xf) return piston ? 1 : 2.4; return lerp(piston ? 1 : 2.4, piston ? 7 : 5.8, clamp((x - fg.xf) / (fg.xtd - fg.xf), 0, 1)); };
  const smp = sampleAir(pts, hOf, vOf, pitchOf);
  const lThr = Lb - xFaf;                                   // track length at the threshold
  return { smp, tThr: smp.tAt(lThr), tTd: smp.dur, tGear: smp.tAt(Math.max(0, Lb - xFaf - (piston ? 99999 : 9000))), tFaf: smp.tAt(Lb), fg };
}
// A missed approach (or a circuit): climb out ahead, turn, fly a downwind of a chosen length, turn back onto final.
// From (p, h, heading, v) at the start. 'side' -1 = turn left, +1 right. Returns samples and threshold/touchdown times.
function racetrack(rw, cfg, T, start, side, extra = 0, circuit = false) {
  const fg = finalGeometry(rw, cfg, T), dir = fg.dir, piston = T.cls === 'piston';
  const hdg = dir > 0 ? 0 : Math.PI;
  const alt = circuit ? 300 : 600, vC = piston ? 42 : T.vapp + 25;
  const r = vC * vC / (G * Math.tan((piston ? 20 : 25) * DEG));
  const xNow = (start.p[0] - fg.thr) * dir;                  // along the runway from the threshold
  const farEnd = ((dir > 0 ? rw.s1 : rw.s0) - fg.thr) * dir;
  const xTurn = Math.max(xNow + (piston ? 500 : 3000), farEnd + (piston ? 200 : 1000));
  const finalLen = circuit ? 1500 : 10000;                  // the final leg (x from -finalLen to the touchdown)
  const leg = circuit ? 700 : 0;                            // crosswind and base legs (circuit only)
  const lateral = start.p[1] - rw.n;                        // a go-around starts on the centreline
  let pieces;
  if (circuit) {
    pieces = [{ line: xTurn - xNow }, { arc: r, ang: side * Math.PI / 2 }, { line: leg }, { arc: r, ang: side * Math.PI / 2 }];
    const dw = xTurn + finalLen + extra;                      // downwind length so the base ends on a final of finalLen
    pieces.push({ line: dw }, { arc: r, ang: side * Math.PI / 2 }, { line: leg }, { arc: r, ang: side * Math.PI / 2 });
  } else {
    pieces = [{ line: xTurn - xNow }, { arc: r, ang: side * Math.PI }];
    const dw = xTurn - (-finalLen) + extra;
    pieces.push({ line: dw }, { arc: r, ang: side * Math.PI });
  }
  let pts = track([start.p[0], start.p[1] - lateral * 0], hdg, pieces, 6);
  const endP = pts[pts.length - 1], L0 = endP[3];
  // final straight from where the turns put us to the touchdown
  const xEnd = (endP[0] - fg.thr) * dir;
  const fin = track([endP[0], endP[1]], hdg, [{ line: fg.xtd - xEnd }], 5);
  pts = pts.concat(fin.slice(1).map(p => [p[0], p[1], p[2], p[3] + L0]));
  // (the turns are exact half/quarter circles, so the final lies on the centreline offset by 2r*0 when 'side' is symmetric)
  const Ltot = pts[pts.length - 1][3];
  const lClimb = Math.max(1, xTurn - xNow);
  const xOf = (l) => xEnd + (l - L0);
  const hFinalStart = fg.hAt(xEnd);
  const hOf = (l) => {
    if (l < lClimb) return lerp(start.h, alt, Math.min(1, Math.pow(l / lClimb, 0.7)));
    if (l < L0) { const k = (l - lClimb) / (L0 - lClimb); return circuit ? (k < 0.55 ? alt : lerp(alt, hFinalStart, (k - 0.55) / 0.45)) : (k < 0.6 ? alt : lerp(alt, hFinalStart, (k - 0.6) / 0.4)); }
    return fg.hAt(xOf(l));
  };
  const vOf = (l) => {
    if (l < lClimb) return lerp(start.v, vC, Math.min(1, l / 1500));
    if (l < L0) return lerp(vC, T.vapp + (piston ? 3 : 8), clamp((l - lClimb) / (L0 - lClimb), 0, 1) ** 2);
    const x = xOf(l); if (x < fg.xf) return lerp(T.vapp + (piston ? 3 : 8), T.vapp, clamp((x - xEnd) / Math.max(1, -xEnd * 0.6), 0, 1));
    return T.vapp - 3.5 * clamp((x - fg.xf) / (fg.xtd - fg.xf), 0, 1);
  };
  const pitchOf = (l) => { if (l < lClimb) return lerp(start.pitch || 3, piston ? 8 : 11, Math.min(1, l / 600)) * (l < lClimb * 0.8 ? 1 : 0.6); if (l < L0) return 2; const x = xOf(l); if (x < fg.xf) return piston ? 1 : 2.4; return lerp(piston ? 1 : 2.4, piston ? 7 : 5.8, clamp((x - fg.xf) / (fg.xtd - fg.xf), 0, 1)); };
  const smp = sampleAir(pts, hOf, vOf, pitchOf);
  return { smp, tThr: smp.tAt(L0 + (0 - xEnd)), tTd: smp.dur, lClimb, tGearUp: circuit ? null : 4, tGearDown: smp.tAt(L0 * 0.75), fg };
}
// Climb-out after lift-off: integrated (gamma, speed, turn toward the destination), until 21 km out or 3,000 m up.
function climbAir(T, p0, hdg0, v0, destDir) {
  const piston = T.cls === 'piston', heavy = T.cls === 'wide';
  const gam = { narrow: 8, regional: 8.5, turboprop: 6.5, wide: 6.5, biz: 10, piston: 5.5 }[T.cls] * DEG;
  const vCl = piston ? 40 : T.cls === 'turboprop' ? 80 : T.vr + 45;
  const bankMax = (piston ? 15 : 22) * DEG;
  const arr = []; let s = p0[0], n = p0[1], h = 0, yaw = hdg0, v = v0, g = 0, bank = 0, t = 0, pitch = 8.5 * DEG;
  const want = Math.atan2(destDir[1], destDir[0]);
  while (t < 600) {
    const o = arr.length; arr.push(s, n, h, yaw, pitch, bank, v);
    // flight path
    const gT = h < 450 ? gam : gam * 0.55;
    g += clamp(gT - g, -0.6 * DEG * DT, 2.2 * DEG * DT);
    v += (h < 450 ? 1.0 : 1.6) * DT * (v < vCl ? 1 : 0) * (piston ? 0.4 : 1);
    const aoa = lerp(7.5, 3.5, clamp((v - v0) / 30, 0, 1)) * DEG;
    pitch += clamp(g + aoa - pitch, -2 * DEG * DT, 2.5 * DEG * DT);
    // turn toward the destination once above 300 m (150 m for a piston)
    let bT = 0;
    if (h > (piston ? 150 : 300)) { const e = wrapPi(want - yaw); bT = clamp(e * 2.0, -bankMax, bankMax); if (Math.abs(e) < 0.3 * DEG) bT = 0; }
    bank += clamp(bT - bank, -5 * DEG * DT, 5 * DEG * DT);
    yaw += G * Math.tan(bank) / v * DT;
    s += Math.cos(yaw) * Math.cos(g) * v * DT; n += Math.sin(yaw) * Math.cos(g) * v * DT; h += Math.sin(g) * v * DT;
    t += DT;
    if (Math.hypot(s, n) > (piston ? 9000 : 21000) || h > 3200) break;
    void o; void heavy;
  }
  const data = new Float32Array(arr), ns = data.length / 7;
  return { data, n: ns, dur: (ns - 1) * DT };
}

// ------------------------------------------------------------------------------------------------------------ the timetable
// Pax departures per hour (the morning and evening banks), the night is quiet but for cargo.
const DEP_CURVE = [0, 0, 0, 0, 0, 2, 7, 8, 7, 6, 5, 5, 5, 5, 5, 5, 6, 7, 7, 6, 5, 3, 1, 0];
const TURN = { narrow: [55, 105], regional: [40, 80], turboprop: [35, 70], wide: [125, 160] };
function pick(r, a) { return a[Math.floor(r() * a.length)]; }

export function planDay(seed = 1, day = 0) {
  const rs = rng(seed * 7919 + 13);                       // seed only: what must be the same every day (night-stoppers, the bank)
  const rd = rng(seed * 104729 + day * 31337 + 7);         // seed and day: delays, small changes
  const visits = []; let num = 0;
  const fnum = {};                                           // flight numbers per airline
  const nextNo = (al) => { fnum[al] = (fnum[al] || (al === 'TQ' || al === 'TC' ? 100 : 300) + Math.floor(rs() * 40) * 2); const v = fnum[al]; fnum[al] += 2 + 2 * Math.floor(rs() * 3); return v; };
  const mkFlight = (al, no) => al + ' ' + no;
  const tail = (al, i) => 'TQ-' + String.fromCharCode(65 + (al.charCodeAt(0) + i) % 26) + String.fromCharCode(65 + (al.charCodeAt(1) * 3 + i * 7) % 26) + String.fromCharCode(65 + (i * 11 + 3) % 26);
  const typeFor = (r) => { const x = r(); return x < 0.58 ? 'narrow' : x < 0.80 ? 'regional' : 'turboprop'; };
  const airlineFor = (type, r) => {
    if (type === 'narrow') { const x = r(); return x < 0.38 ? 'TQ' : x < 0.62 ? 'OY' : x < 0.76 ? 'HN' : x < 0.88 ? 'BV' : 'SG'; }
    if (type === 'regional') { const x = r(); return x < 0.4 ? 'TC' : x < 0.65 ? 'CQ' : x < 0.85 ? 'HX' : 'SM'; }
    if (type === 'turboprop') { const x = r(); return x < 0.45 ? 'CQ' : x < 0.75 ? 'TC' : 'KI'; }
    return 'BV';
  };
  const cityFor = (type, r) => { const pool = CITIES.filter(c => type === 'wide' ? c.stage === 'l' : type === 'narrow' ? c.stage !== 'l' : c.stage === 's'); return pick(r, pool); };
  // departures from the curve (seed only: the same bank every day)
  const deps = [];
  for (let hr = 0; hr < 24; hr++) for (let k = 0; k < DEP_CURVE[hr]; k++) deps.push(hr * 3600 + Math.floor((k + rs() * 0.8) / DEP_CURVE[hr] * 60) * 60);
  deps.sort((a, b) => a - b);
  // night-stoppers: the first nine departures of the morning; they come back late the night before (same tail, same stand)
  const NS = 9;
  for (let i = 0; i < deps.length; i++) {
    const type = typeFor(rs), al = airlineFor(type, rs), city = cityFor(type, rs);
    const v = { id: 'v' + (num++), type, al, liv: FLEET[type].indexOf(al), city: city.name, brg: city.brg };
    v.depSched = deps[i]; v.depNo = mkFlight(al, nextNo(al));
    if (i < NS) { v.nightstop = true; v.arrSched = null; v.tail = tail(al, i); }
    else {
      const [a, b] = TURN[type]; v.turn = (a + rs() * (b - a)) * 60;
      v.arrSched = Math.round((deps[i] - v.turn - rs() * 600) / 300) * 300; v.arrNo = mkFlight(al, nextNo(al)); v.tail = tail(al, i);
      const c2 = cityFor(type, rs); v.fromCity = c2.name; v.fromBrg = c2.brg;
    }
    visits.push(v);
  }
  // the night-stoppers' evening arrivals (seed only)
  const ns = visits.filter(v => v.nightstop);
  ns.forEach((v, i) => {
    const e = { id: 'v' + (num++), type: v.type, al: v.al, liv: v.liv, tail: v.tail, eveningOf: v.id, arrSched: 21 * 3600 + 1800 + Math.floor(i * (6300 / NS) / 300) * 300, depSched: null };
    const c2 = cityFor(v.type, rs); e.fromCity = c2.name; e.fromBrg = c2.brg; e.arrNo = mkFlight(v.al, nextNo(v.al));
    visits.push(e);
  });
  // wide-bodies and cargo (seed only)
  const wides = [
    { al: 'HN', arr: 9 * 3600 + 1200, dep: 11 * 3600 + 3000, from: 'Orlenne', to: 'Orlenne' },
    { al: 'BV', arr: 14 * 3600 + 600, dep: 16 * 3600 + 2400, from: 'Lisvara', to: 'Lisvara' },
    { al: 'AU', arr: 17 * 3600 + 1500, dep: 19 * 3600 + 3300, from: 'Aurelia City', to: 'Aurelia City' },
  ];
  for (const w of wides) {
    const c = CITIES.find(c => c.name === w.from);
    visits.push({ id: 'v' + (num++), type: 'wide', al: w.al, liv: FLEET.wide.indexOf(w.al), tail: tail(w.al, 40 + num), arrSched: w.arr, depSched: w.dep, arrNo: mkFlight(w.al, nextNo(w.al)), depNo: mkFlight(w.al, nextNo(w.al)), fromCity: c.name, fromBrg: c.brg, city: c.name, brg: c.brg });
  }
  const cargo = [
    { type: 'wide', arr: 1 * 3600 + 600, dep: 3 * 3600 + 2400, from: 'Port Severin', to: 'New Halden', stand: 'C1' },
    { type: 'narrow', arr: 2 * 3600 + 1200, dep: 4 * 3600 + 3000, from: 'Corvallo', to: 'Ravenmoor', stand: 'C2' },
    { type: 'turboprop', arr: 13 * 3600 + 1800, dep: 15 * 3600 + 900, from: 'Marisol Bay', to: 'Kestrel Harbor', stand: 'C2' },
  ];
  for (const c of cargo) {
    const a = CITIES.find(x => x.name === c.from), b = CITIES.find(x => x.name === c.to);
    visits.push({ id: 'v' + (num++), type: c.type, al: 'MG', liv: FLEET[c.type].indexOf('MG'), tail: tail('MG', num), arrSched: c.arr, depSched: c.dep, arrNo: mkFlight('MG', nextNo('MG')), depNo: mkFlight('MG', nextNo('MG')), fromCity: a.name, fromBrg: a.brg, city: b.name, brg: b.brg, cargo: true, wantStand: c.stand });
  }
  // delays (seed and day): arrivals -8..+25 min, departures off-block mostly on time, sometimes late (more in the evening)
  for (const v of visits) {
    if (v.arrSched != null) v.arrTarget = v.arrSched + Math.round((-480 + Math.pow(rd(), 2.2) * 1980) / 30) * 30;
    if (v.depSched != null) {
      const x = rd(), late = v.depSched > 16 * 3600 ? 1.5 : 1;
      v.offPlan = v.depSched + Math.round((x < 0.7 ? rd() * 300 : x < 0.92 ? 300 + rd() * 900 * late : 1200 + rd() * 1500 * late) / 30) * 30;
      if (v.arrTarget != null) v.offPlan = Math.max(v.offPlan, v.arrTarget + 600 + (TURN[v.type] ? TURN[v.type][0] * 60 : 1800));
    }
    if (v.depSched == null && v.eveningOf) v.offPlan = DAY + 6 * 3600;     // stays the night
  }
  // late arrivals must stay inside the day (nothing crosses midnight)
  for (const v of visits) if (v.arrTarget != null) v.arrTarget = Math.min(v.arrTarget, 23 * 3600 + 1500);
  // GA: three school aircraft doing circuits, four business jets (one stays the night)
  const ga = [];
  const sessions = [[8 * 3600 + 600, 'T3', 5], [9 * 3600 + 1800, 'T5', 4], [11 * 3600, 'T3', 6], [13 * 3600 + 1200, 'T7', 5], [15 * 3600, 'T5', 4], [16 * 3600 + 1800, 'T9', 5], [18 * 3600 + 300, 'T7', 3]];
  for (const stand of ['T3', 'T5', 'T7', 'T9']) {
    const ss = sessions.filter(x => x[1] === stand).map(([t0, , laps]) => [t0 + Math.round(rd() * 600 / 30) * 30, laps]);
    if (!ss.length) continue;
    ga.push({ id: 'v' + (num++), type: 'piston', al: 'FA', liv: ['T3', 'T5', 'T7', 'T9'].indexOf(stand), tail: 'TQ-F' + stand.slice(1).padStart(2, '0'), ga: 'circuits', stand, wantStand: stand, nightstop: true, sessions: ss, sessionIdx: 0, offPlan: ss[0][0], laps: ss[0][1], depSched: ss[0][0], arrSched: null });
  }
  const biz = [['J1', 9 * 3600 + 900, 13 * 3600 + 1800, 0, 'Ashby Springs', 'Port Calloway'], ['J2', 11 * 3600 + 2400, 17 * 3600 + 1200, 1, 'Glenmora', 'Glenmora'], ['J4', 14 * 3600 + 600, 17 * 3600 + 3300, 3, 'Saint Dorian', 'Brightwater']];
  for (const [st, a, d, li, fr, to] of biz) {
    const f = CITIES.find(c => c.name === fr), g = CITIES.find(c => c.name === to);
    ga.push({ id: 'v' + (num++), type: 'biz', al: 'PK', liv: li, tail: 'TQ-J' + st.slice(1) + 'X', ga: 'visit', stand: st, wantStand: st, arrSched: a, arrTarget: a + Math.round(rd() * 600 / 30) * 30, depSched: d, offPlan: d + Math.round(rd() * 900 / 30) * 30, fromCity: f.name, fromBrg: f.brg, city: g.name, brg: g.brg });
  }
  // the business jet that lives here: out in the morning, back in the evening (same stand J3)
  { const f = CITIES.find(c => c.name === 'New Halden');
    ga.push({ id: 'v' + (num++), type: 'biz', al: 'TE', liv: 2, tail: 'TQ-J3X', ga: 'visit', stand: 'J3', wantStand: 'J3', nightstop: true, arrSched: null, depSched: 8 * 3600 + 300, offPlan: 8 * 3600 + 300 + Math.round(rd() * 600 / 30) * 30, city: f.name, brg: f.brg });
    ga.push({ id: 'v' + (num++), type: 'biz', al: 'TE', liv: 2, tail: 'TQ-J3X', ga: 'visit', stand: 'J3', wantStand: 'J3', arrSched: 19 * 3600 + 2400, arrTarget: 19 * 3600 + 2400 + Math.round(rd() * 600 / 30) * 30, depSched: null, offPlan: DAY + 3600 * 8, fromCity: f.name, fromBrg: f.brg }); }
  visits.push(...ga);
  // stand plan: greedy by arrival (the board shows it); night-stoppers are seeded first, on the same stands every day
  allocate(visits, rs);
  return visits;
}
function standPrefs(v) {
  if (v.wantStand) return [STAND_BY_ID[v.wantStand]];
  const t = v.type;
  const contact = STANDS.filter(s => s.kind === 'contact'), remote = STANDS.filter(s => s.kind === 'remote');
  if (v.cargo) return STANDS.filter(s => s.kind === 'cargo' && fits(s, t));
  const cargoSt = STANDS.filter(s => s.kind === 'cargo');
  if (t === 'wide') return contact.filter(s => s.cls === 'wide').concat(cargoSt);                         // overflow: the cargo stands
  if (t === 'narrow') return contact.filter(s => s.cls === 'narrow').concat(contact.filter(s => s.cls === 'wide'), remote, cargoSt);
  return remote.concat(contact.filter(s => s.cls === 'narrow'), contact.filter(s => s.cls === 'wide'));
}
function allocate(visits, r) {
  const res = {};      // stand id -> [[t0, t1, visit id]]
  const free = (sid, t0, t1) => !(res[sid] || []).some(([a, b]) => t0 < b && a < t1);
  const book = (sid, t0, t1, v) => (res[sid] = res[sid] || []).push([t0, t1, v.id]);
  // night-stoppers first, morning and evening on one stand
  const ns = visits.filter(v => v.nightstop && !v.ga);
  const usedNS = new Set();
  for (const v of ns) {
    const prefs = standPrefs(v).filter(s => !usedNS.has(s.id));
    const s = prefs[Math.floor(r() * Math.min(3, prefs.length))] || prefs[0];
    usedNS.add(s.id); v.stand = s.id; book(s.id, 0, v.offPlan + 1200, v);
    const e = visits.find(x => x.eveningOf === v.id); e.stand = s.id; e.wantStand = s.id; book(s.id, e.arrTarget - 900, DAY, e);
  }
  const rest = visits.filter(v => !v.stand && !v.ga).sort((a, b) => a.arrTarget - b.arrTarget);
  const lastUse = {};
  for (const v of rest) {
    const t0 = v.arrTarget - 600, t1 = v.offPlan + 1500;
    const prefs = standPrefs(v);
    let best = null;
    for (const s of prefs) if (free(s.id, t0, t1)) { if (!best || (lastUse[s.id] || 0) < (lastUse[best.id] || 0)) best = s; }
    if (!best) best = prefs[0];
    v.stand = best.id; book(best.id, t0, t1, v); lastUse[best.id] = t1;
  }
  for (const v of visits) if (v.ga) v.stand = v.stand || v.wantStand;
  visits.reservations = res;
}

// ------------------------------------------------------------------------------------------------------------ the simulation
// wind: [[time, cfg]] (cfg 14 or 32); 'auto' = a land breeze from the south-east in the morning, the sea breeze from the
// west after 11:30 am, back to the south-east at 8:45 pm.
export const AUTO_WIND = [[0, 14], [11.5 * 3600, 32], [20.75 * 3600, 14]];
export function cfgAt(wind, t) { let c = wind[0][1]; for (const [ts, cf] of wind) if (t >= ts) c = cf; return c; }

export function simulate(visits, wind = AUTO_WIND, opts = {}) {
  const r = rng((opts.seed || 1) * 977 + (opts.day || 0) * 101 + 5);
  const out = { visits, log: [], goArounds: 0, events: [], changes: [[0, wind[0][1]]], movements: { arr: 0, dep: 0, tng: 0 } };
  const pathCache = new Map();
  const movers = [];                 // ground movers
  const parked = new Map();          // stand id -> visit
  const zoneOwner = new Array(ZONES.length).fill(null), zoneQueue = ZONES.map(() => []);
  const rw = { main: { ...RUNWAYS.main, arrivals: [], lastLift: -1e9, lastLiftWake: 'M', released: null, lastLandWake: 'M' }, ga: { ...RUNWAYS.ga, arrivals: [], lastLift: -1e9, lastLiftWake: 'L', released: null } };
  const queue = [];                  // events [t, fn]
  const at = (t, fn) => { if (!(t >= -1e9)) throw new Error('event at NaN'); let lo = 0, hi = queue.length; while (lo < hi) { const m = (lo + hi) >> 1; if (queue[m][0] <= t) lo = m + 1; else hi = m; } queue.splice(lo, 0, [t, fn]); };
  const ph = (v, p) => { v.phases.push(p); return p; };
  const chan = (v, k, t, val) => { (v.ch[k] = v.ch[k] || []).push(t, val); };
  // runway change bookkeeping (a change is "announced" 10 min ahead in the auto schedule, at once for a user change)
  const announce = wind.map(([t, c], i) => [i === 0 ? -1 : (opts.userChangeAt === t ? t : t - 600), t, c]);
  let cfgActive = wind[0][1], changeDone = true, ci = 1;
  const pendingCfg = () => { while (ci < announce.length && announce[ci][2] === cfgActive) ci++; if (ci < announce.length && announce[ci][0] <= now) return { t: announce[ci][1], c: announce[ci][2] }; return null; };
  let now = 0;

  for (const v of visits) { v.phases = []; v.ch = {}; v.events = {}; v._push = null; }
  // ---------- initial state: everyone who spends the night here is parked at midnight
  for (const v of visits) if (v.nightstop) {
    const st = STAND_BY_ID[v.stand], T = TYPES[v.type];
    const stop = st.stopFor(T), psi = st.hdg;
    v.park = { s: stop[0] - Math.cos(psi) * T.wb, n: stop[1] - Math.sin(psi) * T.wb, psi };
    v.onBlock = -1; v.t0 = 0; parked.set(st.id, v);
    v.fp = footprint(T, v.park.s, v.park.n, psi, newFP());
    v.events.onBlock = null;
    v.lastPark = { k: 'park', t0: 0, t1: DAY, s: v.park.s, n: v.park.n, psi }; v.phases.push(v.lastPark);
  }
  // ---------- schedule: arrival decisions 15 min ahead of the target; pushback requests at the planned off-block
  for (const v of visits) {
    if (v.arrTarget != null) at(Math.max(0, v.arrTarget - 900), () => decideArrival(v));
    if (v.offPlan != null && v.offPlan < DAY) at(v.offPlan, () => { v.wantPush = true; pushQueue.push(v); });
  }
  const pushQueue = [];
  const rwFor = (v) => v.ga ? rw.ga : rw.main;

  // ---------- arrivals: a landing slot, the approach flown to it, a check 25 s out, touchdown
  function sepArr(lead, foll) { let s = foll.type === 'piston' || lead.type === 'piston' ? 50 : 95; if (TYPES[lead.type].wake === 'H' && TYPES[foll.type].wake !== 'H') s += 45; return s; }
  function depDemand(L, R) { let c = 0; for (const v of visits) if (v.offPlan != null && rwFor(v) === R && !v.ga && v.offPlan > L - 1000 && v.offPlan < L - 240) c++; return c; }
  function findSlot(R, v, target) {
    let L = Math.max(target, now + 60);
    const gap = R === rw.main && depDemand(L, R) > 0 ? 170 : 0;
    for (let iter = 0; iter < 200; iter++) {
      let ok = true;
      for (const a of R.arrivals) {
        if (a.done) continue;
        const s1 = Math.max(sepArr(a.v, v), a.L < L ? gap : 0), s2 = Math.max(sepArr(v, a.v), a.L > L ? gap : 0);
        if (L > a.L - s2 && L < a.L + s1) { ok = false; L = a.L + s1; }
      }
      // keep clear of a departure already released (it must be airborne first)
      if (R.released && L < now + 100) { ok = false; L = now + 100; }
      if (ok) return L;
    }
    return L;
  }
  function decideArrival(v) {
    const R = rwFor(v), pend = pendingCfg();
    if (pend && !changeDone) { at(now + 30, () => decideArrival(v)); return; }
    if (pend && v.arrTarget + 60 > pend.t - 120) { at(now + 30, () => decideArrival(v)); return; }   // wait for the change
    const cfg = cfgActive;
    const L = findSlot(R, v, v.arrTarget);
    flyApproach(v, R, cfg, L, null);
  }
  // shift a landing time (by < 0.5 s) so that its touchdown falls on the simulation's 0.5 s grid
  function gridTd(L, a) { const td = L - a.tThr + a.tTd; return L + (Math.ceil(td / DT - 1e-9) * DT - td); }
  // a missed approach or a circuit whose downwind is stretched until the time actually flown lands it in a free slot
  function fitRacetrack(R, cfg, T, start, side, circuit, t0, v, vEst) {
    let extra = 0, g = racetrack(R, cfg, T, start, side, 0, circuit);
    for (let it = 0; it < 8; it++) {
      const Lnow = t0 + g.tThr, slotL = findSlot(R, v, Lnow);
      if (slotL - Lnow < 1.5) return g;                       // the time flown is itself a free slot
      extra += (slotL - Lnow) * vEst + 30;
      g = racetrack(R, cfg, T, start, side, extra, circuit);
    }
    return g;
  }
  function flyApproach(v, R, cfg, L, fromGA) {
    const T = TYPES[v.type];
    const entry = bearingDir(v.fromBrg != null ? v.fromBrg : 0);
    let a, tStart;
    a = fromGA || approachAir(R, cfg, T, entry);
    L = gridTd(L, a); tStart = L - a.tThr;
    const slot = { v, L, cfg, done: false, a, tStart };
    R.arrivals.push(slot);
    v.slot = slot; v.cfg = cfg;
    if (v.t0 == null) v.t0 = tStart;
    at(L - 25, () => landingCheck(v, R, slot));
    return slot;
  }
  function runwayBusy(R, except) {
    for (const m of movers) if (m.v !== except && m.R === R && m.onRunway) return true;
    if (R.released && R.released !== except) return true;
    return false;
  }
  function landingCheck(v, R, slot) {
    const T = TYPES[v.type], a = slot.a;
    if (runwayBusy(R, v)) {
      // go around: the approach is cut 25 s before the threshold and a missed approach and a circuit flown
      out.goArounds++; v.goArounds = (v.goArounds || 0) + 1; slot.done = true;
      const k = clamp(Math.floor((a.tThr - 25) / DT), 0, a.smp.n - 1), d = a.smp.data, o = k * 7;
      const cut = { t0: slot.tStart, data: d.slice(0, (k + 1) * 7), n: k + 1 };
      const start = { p: [d[o], d[o + 1]], h: d[o + 2], v: d[o + 6], pitch: d[o + 4] / DEG };
      const side = R === rw.main ? (slot.cfg === 14 ? -1 : 1) : (slot.cfg === 14 ? -1 : 1);
      const tGA = slot.tStart + k * DT;
      const g = fitRacetrack(R, slot.cfg, T, start, side, v.type === 'piston', tGA, v, T.vapp + 20);
      // splice: approach part + go-around part
      const data = new Float32Array(cut.data.length + g.smp.data.length - 7);
      data.set(cut.data); data.set(g.smp.data.subarray(7), cut.data.length);
      const merged = { smp: { data, n: data.length / 7, dur: (data.length / 7 - 1) * DT }, tThr: k * DT + g.tThr, tTd: k * DT + g.tTd, fg: g.fg };
      // the landing time follows from the go-around flown (its start is fixed), then nudged onto the grid by a hold of < 0.5 s
      let L2 = slot.tStart + merged.tThr; const td2 = slot.tStart + merged.tTd, adj = Math.ceil(td2 / DT - 1e-9) * DT - td2;
      if (adj > 1e-6) { const nn = merged.smp.n, d2 = new Float32Array((nn + 1) * 7); d2.set(merged.smp.data); d2.set(merged.smp.data.subarray((nn - 1) * 7), nn * 7); merged.smp = { data: d2, n: nn + 1, dur: merged.smp.dur + DT }; }
      merged.tTd += adj; L2 += 0;
      chan(v, 'gear', tGA + 4, 1); chan(v, 'gear', tGA + 5, 0); chan(v, 'gear', tGA + g.tGearDown, 0); chan(v, 'gear', tGA + g.tGearDown + 1, 1);
      chan(v, 'eng', tGA, 0.4); chan(v, 'eng', tGA + 3, 1); chan(v, 'eng', tGA + 60, 0.7); chan(v, 'flaps', tGA + 8, 1); chan(v, 'flaps', tGA + 40, 0.5);
      v.slots = (v.slots || 0) + 1;
      R.arrivals.push({ v, L: L2, cfg: slot.cfg, done: false, a: merged, tStart: slot.tStart });
      const s2 = R.arrivals[R.arrivals.length - 1]; v.slot = s2;
      out.log.push(['go-around', clock12(now), v.arrNo || v.tail]);
      at(L2 - 25, () => landingCheck(v, R, s2));
      return;
    }
    // cleared to land: the approach phase is final; touchdown at tStart + tTd
    const tTd = slot.tStart + a.tTd;
    ph(v, { k: 'air', t0: slot.tStart, t1: tTd, data: a.smp.data, n: a.smp.n });
    if (!v.goArounds) { chan(v, 'gear', slot.tStart, 0); chan(v, 'gear', slot.tStart + (a.tGear || 0), 0); chan(v, 'gear', slot.tStart + (a.tGear || 0) + 1, 1); }
    chan(v, 'flaps', slot.tStart, 0.25); chan(v, 'flaps', slot.tStart + (a.tFaf || a.tThr * 0.6), 0.6); chan(v, 'flaps', slot.tStart + a.tThr - 90, 1);
    chan(v, 'eng', slot.tStart, 0.35); chan(v, 'eng', tTd, 0.25);
    v.tThr = slot.tStart + a.tThr; v.tTd = tTd; v.cfg = slot.cfg;
    const d = a.smp.data, o = (a.smp.n - 1) * 7;
    v.td = { s: d[o], n: d[o + 1], v: d[o + 6], pitch: d[o + 4] };
    v.tdX = (d[o] - a.fg.thr) * a.fg.dir;
    R.landingSoon = slot;
    at(tTd, () => touchdown(v, R, slot));
  }
  function exitsFor(R, cfg) {
    if (R === rw.main) return cfg === 14 ? [['R:150', 'A:462', 18], ['R:450', 'A:762', 18], ['R:1250', 'A:1250', 8]] : [['R:-150', 'A:-462', 18], ['R:-450', 'A:-762', 18], ['R:-1250', 'A:-1250', 8]];
    return cfg === 14 ? [['GR:-250', 'G:-250', 7], ['GR:250', 'G:250', 7], ['GR:750', 'G:750', 7]] : [['GR:250', 'G:250', 7], ['GR:-250', 'G:-250', 7], ['GR:-750', 'G:-750', 7]];
  }
  function touchdown(v, R, slot) {
    slot.done = true; out.movements.arr++;
    const T = TYPES[v.type], cfg = slot.cfg, dir = rwyDir(cfg);
    const noseS = v.td.s + dir * T.wb;
    if (v.ga === 'circuits' && v.lapsLeft > 0) { touchAndGo(v, R, cfg); return; }
    // choose the exit by braking: the first one reachable at its speed, now and then the next
    const ex = exitsFor(R, cfg);
    let pickE = ex[ex.length - 1];
    for (const e of ex) {
      const sx = NODES[e[0]][0], need = (v.td.v ** 2 - e[2] ** 2) / (2 * T.dec * 0.8) + 3 * v.td.v;
      if ((sx - noseS) * dir >= need) { pickE = e; break; }
    }
    if (r() < 0.15) { const i = ex.indexOf(pickE); if (i + 1 < ex.length) pickE = ex[i + 1]; }
    // stand: planned unless taken; otherwise another one free until well after this visit's departure; else wait for it
    let st = STAND_BY_ID[v.stand];
    const busy = (sid) => parked.has(sid) || movers.some(m => m.v.stand === sid && m.v !== v && (m.kind === 'push' || m.kind === 'in'));
    if (busy(st.id) && !v.ga && !v.eveningOf) {            // (a night-stopper waits for its own stand: it is there again tomorrow morning)
      const prefsV = v.cargo ? STANDS.filter(s => s.kind === 'cargo' || (s.kind === 'remote' && fits(s, v.type)) || (s.kind === 'contact' && fits(s, v.type))) : standPrefs(v);
      const res = visits.reservations;
      const alt = prefsV.find(s => !busy(s.id) && !(res[s.id] || []).some(([a, b, id]) => id !== v.id && a < (v.offPlan || DAY) + 1200 && b > now));
      const nightRes = (sid) => (res[sid] || []).some(([a, b, id]) => id !== v.id && b >= DAY);       // never a night-stopper's stand
      const fixedRes = (sid) => (res[sid] || []).some(([a, b, id]) => { if (id === v.id || !(a < (v.offPlan || DAY) + 1800 && b > now)) return false; const w = visits.find(x => x.id === id); return w && w.wantStand; });
      const alt2 = alt || prefsV.find(s => !busy(s.id) && !(res[s.id] || []).some(([a, b, id]) => id !== v.id && a < now + 1800 && b > now))
        || prefsV.find(s => !busy(s.id) && !nightRes(s.id) && !fixedRes(s.id));               // any free one: later arrivals move on in turn
      if (alt2) { out.log.push(['stand change', clock12(now), v.arrNo, v.stand + ' -> ' + alt2.id]); v.stand = alt2.id; st = alt2; (res[alt2.id] = res[alt2.id] || []).push([now, (v.offPlan || DAY) + 1500, v.id]); v.gateChanged = true; }
    }
    const nodes = [];
    const rt = route(pickE[1], st.node, cfg);
    if (!rt) throw new Error('no route ' + pickE[1] + ' -> ' + st.node + ' cfg ' + cfg);
    const stop = st.stopFor(T);
    const pts = [[noseS, R.n], NODES[pickE[0]], ...rt.map(id => NODES[id]), stop];
    const radii = pts.map(() => 40), kinds = [];
    const ek = edgeBetween(pickE[0], pickE[1]);
    kinds.push(KIND.runway, ek.kind === 'rapid' ? KIND.rapid : KIND.taxiway);
    for (const e of rt.edges) kinds.push(KIND[e.kind] ?? KIND.taxiway);
    kinds.push(KIND.leadin);
    radii[1] = ek.radius || 40; radii[2] = ek.kind === 'rapid' ? 300 : 40;
    for (let i = 0; i < rt.edges.length; i++) radii[3 + i] = Math.max(rt.edges[i].radius || 30, 0);
    radii[pts.length - 2] = { wide: 42, narrow: 32, regional: 30, turboprop: 26, biz: 16, piston: 7 }[v.type];
    // stand corner radius for lane bends
    const path = new Path(pts, radii, kinds);
    const prof = profile(path, T, 'arr', v.td.v);
    const m = newMover(v, R, path, prof, 'in', T);
    m.d = 0; m.vel = v.td.v; m.psi = dir > 0 ? 0 : Math.PI; m.t0 = now; m.cfg = cfg;
    m.rec = ph(v, { k: 'gnd', t0: now, mode: 'nose', path, wb: T.wb, d: [], psi: [] });
    // the stand-clear wait: at the point the path joins the stand's lane
    m.standWait = waitPointForStand(path, st);
    for (const z of m.zones) if (z.d0 > 200 && z.d0 - 8 < m.standWait) m.standWait = z.d0 - 8;
    m.stand = st;
    chan(v, 'pitch', now, v.td.pitch); chan(v, 'pitch', now + 4.5, 0);
    chan(v, 'spoil', now + 0.8, 0); chan(v, 'spoil', now + 1.6, 1);
    if (v.type !== 'piston') { chan(v, 'rev', now + 1.5, 0); chan(v, 'rev', now + 3, 1); }
    chan(v, 'eng', now + 1.5, 0.25); if (v.type !== 'piston') chan(v, 'eng', now + 3, 0.7);
    m.revOn = v.type !== 'piston';
    movers.push(m); poseMover(m);
  }
  function touchAndGo(v, R, cfg) {
    const T = TYPES[v.type], dir = rwyDir(cfg);
    const noseS = v.td.s + dir * T.wb;
    const endS = dir > 0 ? R.s1 : R.s0;
    const path = new Path([[noseS, R.n], [endS, R.n]], [0, 0], [KIND.runway]);
    const m = newMover(v, R, path, null, 'tng', T);
    m.d = 0; m.vel = v.td.v; m.psi = dir > 0 ? 0 : Math.PI; m.t0 = now; m.cfg = cfg; m.tngT = now;
    m.rec = ph(v, { k: 'gnd', t0: now, mode: 'nose', path, wb: T.wb, d: [], psi: [] });
    chan(v, 'pitch', now, v.td.pitch); chan(v, 'pitch', now + 3, 0);
    chan(v, 'eng', now, 0.2); chan(v, 'eng', now + 4, 1);
    v.lapsLeft--; out.movements.tng++;
    movers.push(m); poseMover(m);
  }
  function waitPointForStand(path, st) {   // first sample on the stand's own lane (B/P/Q/H) within 25 m of its lead-in node
    const [ls, ln] = NODES[st.node];
    for (let k = 0; k < path.n; k++) if (Math.hypot(path.S[k] - ls, path.Nn[k] - ln) < 90) return Math.max(0, k - 5);
    return 0;
  }
  // speed limits along a path for a type: corner limits, kinds, a stop at the end; arrivals brake from touchdown
  function profile(path, T, purpose, v0 = 0) {
    const N = path.n, lim = new Float32Array(N);
    const aLat = T.cls === 'piston' ? 1.2 : 0.9;
    const kl = [10, 13, 20, 7, 4, 1.3, 9];
    for (let k = 0; k < N; k++) {
      let l = kl[path.KIND[k]];
      if (T.cls === 'piston') l = Math.min(l, 7);
      if (path.K[k] !== 0) l = Math.min(l, Math.sqrt(aLat / Math.abs(path.K[k])));
      if (purpose === 'arr' && path.KIND[k] === KIND.runway) l = Math.min(Math.sqrt(Math.max(0, v0 * v0 - 2 * T.dec * k)) + 0.0, 1e9), l = Math.max(l, 13);
      lim[k] = l;
    }
    lim[N - 1] = 0;
    for (let k = N - 2; k >= 0; k--) {
      const a = purpose === 'arr' && path.KIND[k] === KIND.runway ? T.dec : path.KIND[k] === KIND.leadin ? 0.35 : 0.8;
      lim[k] = Math.min(lim[k], Math.sqrt(lim[k + 1] * lim[k + 1] + 2 * a));
    }
    if (purpose === 'arr') lim[0] = Math.max(lim[0], v0);
    return lim;
  }
  function newMover(v, R, path, prof, kind, T) {
    const mv = { v, R, path, prof, kind, T, d: 0, vel: 0, psi: 0, hold: Infinity, zones: zoneIntervals(path, T.len), owned: new Set(), rec: null, fp: newFP(), onRunway: false, waitT: 0, tmp: newFP() };
    v.mover = mv; return mv;
  }

  // ---------- departures: pushback (when the lane is clear), start-up, taxi to the hold, release, take-off, climb
  function pushPath(v, st, T, cfg) {
    const psi = v.park.psi, m0 = [-Math.cos(psi), -Math.sin(psi)];
    const flow = laneFlow(st.lane, cfg), m1 = [-Math.cos(flow), -Math.sin(flow)];
    const Rp = { wide: 36, narrow: 28, regional: 26, turboprop: 22, biz: 14, piston: 5 }[v.type];
    const [ls, ln] = NODES[st.node];
    // distance from the main gear to the lane line along m0
    const D0 = (ls - v.park.s) * m0[0] + (ln - v.park.n) * m0[1];
    const X = [v.park.s + m0[0] * D0, v.park.n + m0[1] * D0];             // where the push meets the lane's centreline
    const pts = [[v.park.s, v.park.n], X, [X[0] + m1[0] * (Rp + 4), X[1] + m1[1] * (Rp + 4)]];
    const path = new Path(pts, [0, Rp, 0], [KIND.push, KIND.push]);
    const e = [path.S[path.n - 1], path.Nn[path.n - 1]];
    return { path, end: e, heading: flow };
  }
  function taxiOutPath(v, st, T, cfg, from, heading) {
    const R = rwFor(v), flow = [Math.cos(heading), Math.sin(heading)];
    const nose = [from[0] + flow[0] * T.wb, from[1] + flow[1] * T.wb];
    // the next node on this lane ahead of the nose
    const lanePrefix = st.lane === 'B' ? 'B:' : st.lane === 'H' ? 'H:' : st.lane + ':';
    let best = null, bd = Infinity;
    for (const id in NODES) {
      if (!id.startsWith(lanePrefix) && !(st.lane !== 'B' && st.lane !== 'H' && id === 'B:' + (st.lane === 'P' ? -P_S : P_S))) continue;
      const p = NODES[id], ahead = (p[0] - nose[0]) * flow[0] + (p[1] - nose[1]) * flow[1], side = Math.abs((p[0] - nose[0]) * -flow[1] + (p[1] - nose[1]) * flow[0]);
      if (ahead > 6 && side < 2 && ahead < bd) { bd = ahead; best = id; }
    }
    const entry = R === rw.main ? (cfg === 14 ? 'R:-1250' : 'R:1250') : (cfg === 14 ? 'GR:-750' : 'GR:750');
    const far = R === rw.main ? (cfg === 14 ? [R.s1 + 60, R.n] : [R.s0 - 60, R.n]) : (cfg === 14 ? [R.s1 + 30, R.n] : [R.s0 - 30, R.n]);
    const rt = route(best, entry, cfg);
    if (!rt) throw new Error('no route out ' + best + ' -> ' + entry + ' cfg ' + cfg + ' ' + v.id);
    const pts = [nose, ...rt.map(id => NODES[id]), far];
    const kinds = [KIND[st.lane === 'B' || st.lane === 'H' ? 'taxilane' : 'taxilane']];
    for (const e of rt.edges) kinds.push(KIND[e.kind] ?? KIND.taxiway);
    kinds.push(KIND.runway);
    const radii = pts.map(() => 40);
    for (let i = 0; i < rt.edges.length; i++) radii[1 + i] = rt.edges[i].radius || 40;
    radii[rt.length] = R === rw.main ? 40 : 20;
    if (v.type === 'piston') for (let i = 0; i < radii.length; i++) radii[i] = Math.min(radii[i], 12);
    const path = new Path(pts, radii, kinds);
    // the hold-short point and the take-off start
    let dHold = 0, dStart = 0;
    for (let k = 0; k < path.n; k++) if (Math.abs(path.Nn[k] - R.n) < R.holdN) { dHold = Math.max(0, k - 2); break; }
    const rh = cfg === 14 ? 0 : Math.PI;
    for (let k = dHold; k < path.n; k++) if (path.KIND[k] === KIND.runway && Math.abs(path.Nn[k] - R.n) < 0.2 && Math.abs(wrapPi(path.H[k] - rh)) < 0.01) { dStart = k; break; }
    return { path, dHold, dStart };
  }
  function tryPush(v) {
    if (now < v.offPlan) return false;
    if (!v.park || parked.get(v.stand) !== v) return false;                    // not in yet
    const minTurn = { narrow: 1800, regional: 1500, turboprop: 1200, wide: 4800, biz: 1200, piston: 300 }[v.type];
    if (v.onBlock > 0 && now < v.onBlock + minTurn) return false;
    const pend = pendingCfg();
    if (pend && !changeDone) return false;
    if (!changeDone) return false;
    const st = STAND_BY_ID[v.stand], T = TYPES[v.type], cfg = cfgActive;
    if (v.ga === 'circuits') v.lapsLeft = v.laps;
    const key = cfg + ':' + v.park.s.toFixed(2) + ':' + v.park.n.toFixed(2);
    if (!v._push || v._push.key !== key) {
      const pp0 = pushPath(v, st, T, cfg), res0 = [];
      for (let d = 0; d <= pp0.path.len; d += 5) { pp0.path.at(d, tmpP); res0.push(footprint(T, tmpP[0], tmpP[1], tmpP[2] + Math.PI, newFP(), 2)); }
      v._push = { key, pp: pp0, res: res0, zs: zoneIntervals(pp0.path, T.len) };
    }
    const pp = v._push.pp;
    // clearance: nothing moving within the push area or coming down the lane toward it
    const zs = v._push.zs;
    for (const z of zs) if (zoneOwner[z.z] && zoneOwner[z.z] !== v) return false;
    const flow = laneFlow(st.lane, cfg), fx = Math.cos(flow), fy = Math.sin(flow);
    const [ls, ln] = NODES[st.node];
    for (const m of movers) {
      if (m.v === v || m.ms === undefined) continue;
      const ds = m.ms - ls, dn = m.mn - ln;
      const along = ds * fx + dn * fy, side = Math.abs(-ds * fy + dn * fx);
      if (side < 40 + T.span / 2 && along > -(T.len + 280) && along < 80) return false;
      if (Math.hypot(ds, dn) < 90) return false;
    }
    // nobody (moving, starting up, or with a push area of its own) inside this push's area
    const myRes = v._push.res;
    for (const m of movers) {
      if (m.v === v || m.ms === undefined) continue;
      if (Math.abs(m.ms - v.park.s) > 400 || Math.abs(m.mn - v.park.n) > 400) continue;
      for (const f of myRes) { if (fpHit(f, m.fp)) return false; if (m.reserve) for (let j = Math.floor(m.d / 5); j < m.reserve.length; j++) if (fpHit(f, m.reserve[j])) return false; }
      // a mover whose next 250 m of path crosses this push area: let it pass first
      if (m.kind === 'in' || m.kind === 'out') {
        const fp2 = m.tmp;
        for (let dd = m.d; dd < Math.min(m.path.len, m.d + 250); dd += 10) {
          m.path.at(dd, tmpP); m.path.at(Math.max(0, dd - m.T.wb), tmpQ); const ps = Math.atan2(tmpP[1] - tmpQ[1], tmpP[0] - tmpQ[0]);
          footprint(m.T, tmpP[0] - Math.cos(ps) * m.T.wb, tmpP[1] - Math.sin(ps) * m.T.wb, ps, fp2, 2);
          let hit = false; for (const f of myRes) if (fpHit(f, fp2)) { hit = true; break; }
          if (hit) return false;
        }
      }
    }
    // the taxi-out route must exist; build it now so its zones can be held from the start
    const to = taxiOutPath(v, st, T, cfg, pp.end, pp.heading);
    for (const z of zs) { zoneOwner[z.z] = v; }
    parked.delete(st.id);
    v.offBlock = now; v.cfg = cfg;
    const m = newMover(v, rwFor(v), pp.path, null, 'push', T);
    m.d = 0; m.vel = 0; m.psi = v.park.psi; m.next = to; m.st = st; m.cfg = cfg;
    for (const z of zs) m.owned.add(z.z);
    m.reserve = myRes;
    { let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity; for (let d = 0; d <= pp.path.len; d += 5) { pp.path.at(d, tmpP); a0 = Math.min(a0, tmpP[0]); a1 = Math.max(a1, tmpP[0]); b0 = Math.min(b0, tmpP[1]); b1 = Math.max(b1, tmpP[1]); } m.rbox = [a0, a1, b0, b1]; }
    m.rec = ph(v, { k: 'gnd', t0: now, mode: 'main', path: pp.path, wb: T.wb, d: [], psi: [] });
    if (v.lastPark) v.lastPark.t1 = now;
    const tug = v.type !== 'piston';
    if (tug) { chan(v, 'tug', now - 240, 0); chan(v, 'tug', now - 200, 1); }
    chan(v, 'beacon', now - 120, 1); chan(v, 'eng', now, 0); chan(v, 'eng', now + 50, 0); chan(v, 'eng', now + 80, 0.25);
    movers.push(m);
    return true;
  }
  function startTaxiOut(m) {
    void 0;
    const v = m.v, T = m.T, to = m.next;
    const tm = newMover(v, m.R, to.path, profile(to.path, T, 'dep'), 'out', T);
    tm.d = 0; tm.vel = 0; tm.psi = to.path.H[0]; tm.dHold = to.dHold; tm.dStart = to.dStart; tm.hold = to.dHold; tm.cfg = v.cfg;
    for (const z of m.owned) {
      const iz = tm.zones.find(q => q.z === z);
      if (iz && iz.d0 <= 1) tm.owned.add(z); else if (zoneOwner[z] === v) zoneOwner[z] = null;    // a lock the taxi-out no longer needs
    }
    tm.rec = ph(v, { k: 'gnd', t0: now, mode: 'nose', path: to.path, wb: T.wb, d: [], psi: [] });
    chan(v, 'tug', now - 30, 1); chan(v, 'tug', now - 29, 0);
    movers.push(tm);
    if (v.ga === 'circuits') out.log.push(['circuits', clock12(now), v.tail]);
  }
  function release(R) {
    // the first departure waiting at (or rolling up to) the hold point
    let cand = null;
    for (const m of movers) if (m.kind === 'out' && m.R === R && m.hold === m.dHold && m.d > m.dHold - 150) { if (!cand || m.dHold - m.d < cand.dHold - cand.d) cand = m; }
    if (!cand) return;
    if (runwayBusy(R, cand.v)) return;
    const T = cand.T;
    const sep = R === rw.ga ? 45 : (R.lastLiftWake === 'H' ? (T.wake === 'H' ? 90 : 120) : 60);
    if (now - R.lastLift < sep) return;
    const tRoll = T.vr / (0.8 * T.a0), need = (cand.dStart - cand.d) / 7 + tRoll + (R === rw.ga ? 12 : 18) + 10;
    for (const a of R.arrivals) if (!a.done && a.L > now - 40 && a.L - now < need) return;
    // a lander still rolling out on the runway
    cand.hold = Infinity; R.released = cand.v; cand.released = now;
    cand.v.released = now;
  }

  // ---------- the step
  const tmpP = [0, 0, 0], tmpQ = [0, 0, 0];
  function poseMover(m) {
    if (m.kind === 'push' || m.kind === 'start') { m.path.at(m.d, tmpP); m.ms = tmpP[0]; m.mn = tmpP[1]; }
    else { m.path.at(m.d, tmpP); m.ms = tmpP[0] - Math.cos(m.psi) * m.T.wb; m.mn = tmpP[1] - Math.sin(m.psi) * m.T.wb; }
    footprint(m.T, m.ms, m.mn, m.psi, m.fp);
    const R = m.R;
    m.onRunway = (m.kind === 'in' || m.kind === 'out' || m.kind === 'tng') && Math.abs(m.mn - R.n) < (R === rw.main ? 60 : 35) && m.ms > R.s0 - 80 && m.ms < R.s1 + 80;
  }
  function blockedAhead(m, look = null) {          // the free distance ahead along the path before something is in the way
    const T = m.T, L = look ?? m.vel * m.vel / (2 * 0.8) + 30;
    const step = 6, K = Math.ceil(L / step);
    const fp = m.tmp;
    for (let k = 1; k <= K; k++) {
      const d = m.d + k * step; if (d > m.path.len + 2) break;
      let ms, mn, psi;
      if (m.kind === 'push') { m.path.at(Math.min(d, m.path.len), tmpP); ms = tmpP[0]; mn = tmpP[1]; psi = tmpP[2] + Math.PI; }
      else { m.path.at(d, tmpP); m.path.at(Math.max(0, d - T.wb * 0.8), tmpQ); psi = Math.atan2(tmpP[1] - tmpQ[1], tmpP[0] - tmpQ[0]); ms = tmpP[0] - Math.cos(psi) * T.wb; mn = tmpP[1] - Math.sin(psi) * T.wb; }
      footprint(T, ms, mn, psi, fp, 2.5, m.kind === 'push' ? 0 : 18);
      for (const o of movers) {
        if (o === m || o.v === m.v) continue;
        if (o.reserve && o.rbox && ms > o.rbox[0] - 70 && ms < o.rbox[1] + 70 && mn > o.rbox[2] - 70 && mn < o.rbox[3] + 70) {
          for (let j = Math.floor(o.d / 5); j < o.reserve.length; j++) if (fpHit(fp, o.reserve[j])) { m.blockBy = o.v.id + ':pusharea'; m.blockByM = o; return (k - 1) * step; }
        }
        if (Math.abs(o.ms - ms) > 160 || Math.abs(o.mn - mn) > 160) continue;
        if (fpHit(fp, o.fp)) { m.blockBy = o.v.id + ':' + o.kind; m.blockByM = o; return (k - 1) * step; }
        if (o.reserve && !o.rbox) for (let j = Math.floor(o.d / 5); j < o.reserve.length; j++) if (fpHit(fp, o.reserve[j])) { m.blockBy = o.v.id + ':pusharea'; m.blockByM = o; return (k - 1) * step; }
      }
      for (const pv of parked.values()) { if (pv === m.v) continue; if (Math.abs(pv.park.s - ms) > 120 || Math.abs(pv.park.n - mn) > 120) continue; if (fpHit(fp, pv.fp)) { m.blockBy = pv.id + ':parked@' + pv.stand; m.blockByM = null; return (k - 1) * step; } }
    }
    m.blockByM = null;
    return Infinity;
  }
  function stepMover(m) {
    const T = m.T;
    // locks: request every zone whose entry is close; stop short of one not held
    let cap = m.hold, waitingStand = false;
    if (m.kind === 'in' && m.standWait != null && m.d <= m.standWait + 1) {
      const st = m.stand, occ = parked.get(st.id), pushing = movers.some(o => o !== m && (o.kind === 'push' || o.kind === 'start') && o.v.stand === st.id);
      if ((occ && occ !== m.v) || pushing) { cap = Math.min(cap, m.standWait); waitingStand = true; }
    }
    m.waitingStand = waitingStand && m.d >= m.standWait - 30;
    for (const z of m.zones) {
      // waiting for a stand: hold nothing ahead (the aircraft that has to leave that stand may need it)
      if (waitingStand && z.d0 > m.d) { if (m.owned.has(z.z)) { m.owned.delete(z.z); if (zoneOwner[z.z] === m.v) zoneOwner[z.z] = null; } cap = Math.min(cap, z.d0 - 3); continue; }
      if (m.owned.has(z.z)) continue;
      if (m.d > z.d1) continue;
      if (z.d0 - m.d < m.vel * m.vel / 1.6 + 12) {      // just in time: the lock goes to whoever is about to enter
        // granted to whoever can actually go: free, and this mover is not stuck behind someone else
        if (!zoneOwner[z.z] && !m.blockedNow) { zoneOwner[z.z] = m.v; m.owned.add(z.z); }
        else if (zoneOwner[z.z] && zoneOwner[z.z] !== m.v) {
          // the holder has not entered and is stuck behind this mover: hand the lock over
          const om = zoneOwner[z.z].mover;
          let c = om && om.blockByM, hops = 0; while (c && c !== m && hops++ < 8) c = c.blockByM;
          if (om && c === m) { const oz = om.zones.find(q => q.z === z.z); if (oz && om.d < oz.d0 - 0.5) { om.owned.delete(z.z); zoneOwner[z.z] = m.v; m.owned.add(z.z); } }
        }
      }
      if (!m.owned.has(z.z)) cap = Math.min(cap, z.d0 - 3);
    }
    // takeoff roll / touch-and-go: their own speed law, no following check on the runway
    let target;
    if (m.kind === 'start') { m.vel = 0; return; }
    if (m.kind === 'tng') {
      const el = now - m.tngT;
      if (el < 3) m.vel = Math.max(0, m.vel - 1.0 * DT); else m.vel += T.a0 * (1 - 0.3 * (m.vel / T.vr) ** 2) * DT;
      target = m.vel;
    } else if (m.kind === 'out' && m.hold === Infinity && m.d >= m.dStart - 1) {
      m.vel += T.a0 * (1 - 0.3 * (m.vel / T.vr) ** 2) * DT; target = m.vel;
      if (!m.rolling) { m.rolling = now; chan(m.v, 'eng', now, 0.3); chan(m.v, 'eng', now + 4, 1); chan(m.v, 'strobe', now, 1); chan(m.v, 'land', now - 1, 1); }
    } else {
      const free = m.kind === 'push' ? Infinity : blockedAhead(m, m.kind === 'in' && m.onRunway ? Math.min(400, m.vel * m.vel / (2 * T.dec) + 60) : null);
      m.blockedNow = free < 20;
      cap = Math.min(cap, m.d + free);
      const lim = m.kind === 'push' ? Math.min(1.25, m.d < 4 ? 0.4 : 1.25) : m.prof[m.path.idx(m.d)];
      const bk = m.kind === 'push' ? 0.25 : m.kind === 'in' && m.onRunway ? T.dec : 0.8;
      const stopV = Math.sqrt(Math.max(0, 2 * bk * (cap - m.d)));
      target = Math.min(lim, stopV, m.kind === 'push' ? 1.25 : 99);
      if (m.kind === 'push' && m.path.len - m.d < 6) target = Math.min(target, Math.sqrt(2 * 0.12 * Math.max(0, m.path.len - m.d)) + 0.05);
      const acc = m.kind === 'push' ? 0.15 : T.cls === 'piston' ? 0.8 : 0.55;
      if (m.vel < target) m.vel = Math.min(target, m.vel + acc * DT);
      else m.vel = Math.max(target, m.vel - (m.kind === 'in' && m.onRunway ? T.dec * 1.6 : 2.5) * DT);
      if (m.vel < 0.05 && target < 0.05) { m.vel = 0; m.waitT += DT; } else m.waitT = 0;
    }
    // move
    let dd = m.vel * DT;
    if (m.kind !== 'tng' && !(m.kind === 'out' && m.rolling)) dd = Math.min(dd, Math.max(0, cap - m.d));
    m.d = Math.min(m.path.len, m.d + dd);
    // heading
    if (m.kind === 'push') { m.path.at(m.d, tmpP); m.psi = tmpP[2] + Math.PI; }
    else {
      const sub = Math.max(1, Math.ceil(dd / (T.wb * 0.15)));
      for (let i = 0; i < sub; i++) { m.path.at(m.d - dd + dd * (i + 1) / sub, tmpP); m.psi += (dd / sub) / (T.wb * 0.6) * Math.sin(tmpP[2] - m.psi); }
      m.psi = tmpP[2] + wrapPi(m.psi - tmpP[2]);
    }
    if (m.kind === 'in' && m.d >= m.path.len - 1e-6) m.vel = 0;
    // release locks left behind
    for (const z of m.zones) if (m.owned.has(z.z) && m.d > z.d1) { m.owned.delete(z.z); if (zoneOwner[z.z] === m.v) zoneOwner[z.z] = null; }
    // reversers stowed at 30 m/s; spoilers in when vacating
    if (m.kind === 'in' && m.revOn && m.vel < 30) { m.revOn = false; chan(m.v, 'rev', now, 1); chan(m.v, 'rev', now + 2, 0); chan(m.v, 'eng', now, 0.7); chan(m.v, 'eng', now + 3, 0.25); }
    if (m.kind === 'in' && !m.spoilIn && !m.onRunway && m.d > 50) { m.spoilIn = true; chan(m.v, 'strobe', now, 0); chan(m.v, 'spoil', now, 1); chan(m.v, 'spoil', now + 2, 0); chan(m.v, 'flaps', now + 10, 1); chan(m.v, 'flaps', now + 30, 0); chan(m.v, 'land', now, 1); chan(m.v, 'land', now + 1, 0); }
    if (m.kind === 'out' && !m.flapsSet && m.d > 100) { m.flapsSet = true; chan(m.v, 'flaps', now, 0); chan(m.v, 'flaps', now + 20, 0.5); }
  }
  function finishMover(m, i) {
    const v = m.v, T = m.T;
    m.rec.t1 = now;
    if (m.kind === 'in') {
      // parked
      const st = m.stand;
      v.park = { s: m.ms, n: m.mn, psi: m.psi };
      v.fp = footprint(T, m.ms, m.mn, m.psi, newFP());
      parked.set(st.id, v); v.onBlock = now; v.stand = st.id;
      v.lastPark = ph(v, { k: 'park', t0: now, t1: DAY, s: m.ms, n: m.mn, psi: m.psi });
      for (const z of m.owned) if (zoneOwner[z] === v) zoneOwner[z] = null;
      chan(v, 'eng', now + 20, 0.25); chan(v, 'eng', now + 60, 0); chan(v, 'beacon', now + 70, 0); chan(v, 'strobe', now, 0); chan(v, 'land', now, 0);
      out.events.push([now, 'onBlock', v.id]);
      if (v.ga === 'circuits') {
        v.sessionIdx = (v.sessionIdx || 0) + 1;
        const nx = v.sessions[v.sessionIdx];
        if (nx) { v.offPlan = Math.max(nx[0], now + 600); v.laps = nx[1]; at(v.offPlan, () => { pushQueue.push(v); }); } else v.offPlan = DAY + 1e6;
      }
      return true;
    }
    return true;
    return true;
  }
  function liftoff(m) {
    const v = m.v, T = m.T, R = m.R;
    for (const z of m.owned) if (zoneOwner[z] === v) zoneOwner[z] = null;
    m.rec.t1 = now;
    const dest = bearingDir(v.brg != null ? v.brg : 0);
    // circuit traffic flies a circuit and asks for its next landing
    if (v.ga === 'circuits') {
      const start = { p: [m.ms, m.mn], h: 0, v: m.vel, pitch: 7 };
      const side = m.cfg === 14 ? -1 : -1;     // left-hand on 14L, right-hand on 32R: both on the north-east side
      const sideTurn = m.cfg === 14 ? -1 : 1;
      if (v.lapsLeft > 0 || true) {
        const g = fitRacetrack(R, m.cfg, T, start, sideTurn, true, now, v, 42);
        const tdc = now + g.tTd, adjc = Math.ceil(tdc / DT - 1e-9) * DT - tdc;
        if (adjc > 1e-6) { const nn = g.smp.n, d2 = new Float32Array((nn + 1) * 7); d2.set(g.smp.data); d2.set(g.smp.data.subarray((nn - 1) * 7), nn * 7); g.smp = { data: d2, n: nn + 1, dur: g.smp.dur + DT }; g.tTd += adjc; }
        const L = now + g.tThr;
        R.lastLift = now; R.lastLiftWake = T.wake; R.released = null; out.movements.dep++;
        const slot = { v, L, cfg: m.cfg, done: false, a: { smp: g.smp, tThr: g.tThr, tTd: g.tTd, fg: g.fg }, tStart: now };
        // its record: the air phase is added by landingCheck when it is cleared
        R.arrivals.push(slot); v.slot = slot; void side;
        at(L - 25, () => landingCheck(v, R, slot));
        return;
      }
    }
    const c = climbAir(T, [m.ms, m.mn], m.psi, m.vel, dest);
    ph(v, { k: 'air', t0: now, t1: now + c.dur, data: c.data, n: c.n });
    chan(v, 'gear', now + 3, 1); chan(v, 'gear', now + 4, 0);
    chan(v, 'flaps', now + 25, 0.5); chan(v, 'flaps', now + 70, 0);
    chan(v, 'eng', now + 40, 1); chan(v, 'eng', now + 60, 0.85);
    v.tLift = now; v.t1 = now + c.dur; out.movements.dep++;
    R.lastLift = now; R.lastLiftWake = T.wake; R.released = null;
    out.events.push([now, 'takeoff', v.id]);
  }

  function noteRotate(m) {
    const R = m.R, dir = rwyDir(m.cfg), left = dir > 0 ? R.s1 - m.ms : m.ms - R.s0;
    if (!m.v.rotate || left < m.v.rotate.left) m.v.rotate = { left, rk: R.id, s: m.ms };
  }
  // ---------- run the day
  for (let k = 0; k * DT < DAY + 1800; k++) {
    now = k * DT;
    while (queue.length && queue[0][0] <= now + 1e-9) { const [, fn] = queue.shift(); fn(); }
    // runway configuration change: complete when nothing of the old configuration moves or is still to land
    const pend = pendingCfg();
    if (pend && now >= pend.t && cfgActive !== pend.c) {
      const oldBusy = movers.some(m => m.cfg !== pend.c) || rw.main.arrivals.some(a => !a.done && a.cfg === cfgActive) || rw.ga.arrivals.some(a => !a.done && a.cfg === cfgActive);
      changeDone = false;
      if (!oldBusy) { cfgActive = pend.c; changeDone = true; ci++; out.changes.push([now, pend.c]); out.log.push(['runway change', clock12(now), 'now ' + pend.c]); }
    }
    // pushbacks in the order asked
    if (k % 4 === 0) for (let i = 0; i < pushQueue.length; i++) { if (tryPush(pushQueue[i])) { pushQueue.splice(i, 1); i--; } }
    release(rw.main); release(rw.ga);
    for (const m of movers) poseMover(m);
    for (let i = 0; i < movers.length; i++) {
      const m = movers[i];
      stepMover(m);
      poseMover(m);
      m.rec.d.push(m.d); m.rec.psi.push(m.psi);
      // ends
      if (m.kind === 'out' && m.rolling && m.vel >= m.T.vr) {
        if (!m.rotateT) { m.rotateT = now; chan(m.v, 'pitch', now, 0); chan(m.v, 'pitch', now + 3, (m.T.cls === 'piston' ? 7 : 8.5) * DEG); noteRotate(m); }
        if (now - m.rotateT >= 3) { liftoff(m); movers.splice(i, 1); i--; continue; }
      }
      if (m.kind === 'tng' && m.vel >= m.T.vr) {
        if (!m.rotateT) { m.rotateT = now; chan(m.v, 'pitch', now, 0); chan(m.v, 'pitch', now + 2, 7 * DEG); noteRotate(m); }
        if (now - m.rotateT >= 2) { liftoff(m); movers.splice(i, 1); i--; continue; }
      }
      if (m.kind === 'in' && m.d >= m.path.len - 0.6 && m.vel < 0.6) { finishMover(m, i); movers.splice(i, 1); i--; continue; }
      // pushed back: the tug is unhooked and the engines started where it stopped (it stays an obstacle meanwhile)
      if (m.kind === 'push' && m.d >= m.path.len - 0.6 && m.vel < 0.6) { m.kind = 'start'; m.vel = 0; m.startUntil = now + 45; m.reserve = null; }
      if (m.kind === 'start' && now >= m.startUntil) { m.rec.t1 = now; startTaxiOut(m); movers.splice(i, 1); i--; continue; }
      if (m.waitingStand) { m.standWaitT = (m.standWaitT || 0) + DT; m.v.heldForStand = m.standWaitT; }
      if ((m.waitingStand ? m.standWaitT > 2700 : m.waitT > 1200) && !m.stuckLogged) { m.stuckLogged = true; out.log.push(['STUCK', clock12(now), m.v.id, m.kind, m.v.arrNo || m.v.depNo || m.v.tail, 'd', m.d.toFixed(1), '/', m.path.len.toFixed(1), 'hold', m.hold, 'sw', m.standWait, 'at', m.ms.toFixed(0), m.mn.toFixed(0), 'zones', JSON.stringify(m.zones.map(z => [ZONES[z.z].id, z.d0, Math.round(z.d1), m.owned.has(z.z), zoneOwner[z.z] && zoneOwner[z.z].id])), 'free', blockedAhead(m), m.blockBy || '']); if (!out.dump) out.dump = movers.map(o => [o.v.id, o.kind, o.d.toFixed(0), o.path.len.toFixed(0), o.vel.toFixed(1), 'at', o.ms.toFixed(0), o.mn.toFixed(0), 'own', [...o.owned].map(z => ZONES[z].id).join(','), 'by', o.blockBy, 'cap?', o.hold, o.waitT]); }
    }
  }
  // finish records
  for (const v of visits) {
    for (const p of v.phases) if (p.k === 'gnd') { p.d = Float32Array.from(p.d); p.psi = Float32Array.from(p.psi); if (p.t1 == null) p.t1 = p.t0 + (p.d.length - 1) * DT; }
    for (const k in v.ch) { const a = v.ch[k], pairs = []; for (let i = 0; i < a.length; i += 2) pairs.push([a[i], a[i + 1]]); pairs.sort((x, y) => x[0] - y[0]); v.ch[k] = Float32Array.from(pairs.flat()); }
    v.phases.sort((a, b) => a.t0 - b.t0);
    if (v.t0 == null) v.t0 = v.phases.length ? v.phases[0].t0 : 0;
    if (v.t1 == null) v.t1 = v.phases.length ? Math.max(...v.phases.map(p => p.t1)) : DAY;
    if (v.lastPark && v.lastPark.t1 === DAY) v.t1 = DAY;
    if (v.nightstop && !v.offBlock) v.t1 = DAY;
  }
  out.stuck = out.log.filter(l => l[0] === 'STUCK');
  out.debug = { movers: movers.map(m => [m.v.id, m.kind, m.d, m.path.len, m.vel, m.hold, m.ms, m.mn]), main: rw.main.arrivals.filter(a => !a.done).map(a => [a.v.id, a.L]), rel: rw.main.released && rw.main.released.id, relga: rw.ga.released && rw.ga.released.id, queue: queue.length, pushQ: pushQueue.map(v => v.id) };
  return out;
}

// ------------------------------------------------------------------------------------------------------------ playback
// pose(v, t, P): fills P = { s, n, h, psi, pitch, roll, v, steer, gear, flaps, spoil, rev, eng, lights..., tug } and returns
// true if the aircraft exists at t. Pure: depends only on the record.
export function newPose() { return { s: 0, n: 0, h: 0, psi: 0, pitch: 0, roll: 0, v: 0, steer: 0, gear: 1, flaps: 0, spoil: 0, rev: 0, eng: 0, beacon: 0, strobe: 0, land: 0, nav: 1, tug: 0, phase: '', onGround: true, stand: null }; }
function chanAt(a, t, dflt) {
  if (!a || a.length === 0) return dflt;
  if (t <= a[0]) return a[1];
  for (let i = 2; i < a.length; i += 2) if (t < a[i]) { const t0 = a[i - 2], t1 = a[i]; return a[i - 1] + (a[i + 1] - a[i - 1]) * (t - t0) / Math.max(1e-6, t1 - t0); }
  return a[a.length - 1];
}
const _p = [0, 0, 0];
export function pose(v, t, P) {
  if (t < v.t0 || t > v.t1) return false;
  let ph = null;
  for (const p of v.phases) if (t >= p.t0 && t <= p.t1) { ph = p; }
  if (!ph) {        // between phases (a short gap): hold the last phase that ended before t
    for (const p of v.phases) if (p.t1 <= t) ph = p;
    if (!ph) return false;
  }
  const T = TYPES[v.type];
  P.phase = ph.k; P.stand = null; P.roll = 0;
  if (ph.k === 'air') {
    const f = clamp((t - ph.t0) / DT, 0, ph.n - 1), i = Math.min(ph.n - 2, Math.floor(f)), w = f - i, d = ph.data, o = i * 7, q = o + 7;
    P.s = d[o] + (d[q] - d[o]) * w; P.n = d[o + 1] + (d[q + 1] - d[o + 1]) * w; P.h = d[o + 2] + (d[q + 2] - d[o + 2]) * w;
    P.psi = d[o + 3] + wrapPi(d[q + 3] - d[o + 3]) * w; P.pitch = d[o + 4] + (d[q + 4] - d[o + 4]) * w; P.roll = d[o + 5] + (d[q + 5] - d[o + 5]) * w; P.v = d[o + 6] + (d[q + 6] - d[o + 6]) * w;
    P.steer = 0; P.onGround = P.h < 0.05;
  } else if (ph.k === 'park') {
    P.s = ph.s; P.n = ph.n; P.h = 0; P.psi = ph.psi; P.pitch = 0; P.v = 0; P.steer = 0; P.onGround = true; P.stand = v.stand;
  } else {
    const f = clamp((t - ph.t0) / DT - 1, -1, ph.d.length - 1);      // sample k was taken at t0 + (k+1)*DT
    let dd, ps;
    if (f < 0) { dd = ph.d[0] * (1 + f); ps = ph.psi[0]; }
    else { const i = Math.min(ph.d.length - 2, Math.floor(f)), w = f - i; dd = ph.d[i] + (ph.d[i + 1] - ph.d[i]) * w; ps = ph.psi[i] + wrapPi(ph.psi[i + 1] - ph.psi[i]) * w; if (ph.d.length < 2) { dd = ph.d[0]; ps = ph.psi[0]; } }
    ph.path.at(dd, _p);
    if (ph.mode === 'main') { P.s = _p[0]; P.n = _p[1]; P.psi = _p[2] + Math.PI; P.steer = 0; }
    else { P.psi = ps; P.s = _p[0] - Math.cos(ps) * T.wb; P.n = _p[1] - Math.sin(ps) * T.wb; P.steer = clamp(wrapPi(_p[2] - ps), -1.2, 1.2); }
    const k = Math.max(0, Math.min(ph.d.length - 1, Math.floor(f)));
    { const k1 = Math.min(ph.d.length - 1, k + 1), k0 = Math.max(0, k - 1); P.v = k1 > k0 ? Math.abs(ph.d[k1] - ph.d[k0]) / (DT * (k1 - k0)) : 0; }
    P.h = 0; P.pitch = chanAt(v.ch.pitch, t, 0); P.onGround = true;
  }
  const ch = v.ch;
  P.gear = T.cls === 'piston' ? 1 : chanAt(ch.gear, t, 1); P.flaps = chanAt(ch.flaps, t, 0); P.spoil = chanAt(ch.spoil, t, 0); P.rev = chanAt(ch.rev, t, 0);
  P.eng = chanAt(ch.eng, t, 0); P.beacon = chanAt(ch.beacon, t, 0) > 0.5 || P.eng > 0.05 ? 1 : 0; P.strobe = (ph.k === 'air' || chanAt(ch.strobe, t, 0) > 0.5) ? 1 : 0;
  P.land = ph.k === 'air' ? (P.h < 3000 ? 1 : 0) : chanAt(ch.land, t, 0) > 0.5 ? 1 : 0; P.tug = chanAt(ch.tug, t, 0);
  if (ph.k === 'gnd' && ph.mode === 'nose' && P.v > 0.5 && P.v < 25) P.taxiL = 1; else P.taxiL = 0;
  if (ph.k === 'gnd' && ph.mode === 'main') P.tug = 1;
  return true;
}

// stand occupancy from the record (the statistical layer): visit id parked on each stand at t (on-block .. off-block)
export function standsAt(visits, t) {
  const out = {};
  for (const v of visits) for (const p of v.phases) if (p.k === 'park' && t >= p.t0 && t < p.t1 && v.stand && p.t1 - p.t0 > 60) {
    // a park phase that is the pause after a pushback is not a stand occupancy
    const st = STAND_BY_ID[v.stand], stop = st.stopFor(TYPES[v.type]);
    if (Math.hypot(p.s + Math.cos(p.psi) * TYPES[v.type].wb - stop[0], p.n + Math.sin(p.psi) * TYPES[v.type].wb - stop[1]) < 3) out[st.id] = v.id;
  }
  return out;
}

// ------------------------------------------------------------------------------------------------------------ the timetable
export function timetable(visits, t) {
  const rows = [];
  const al = (c) => (AIRLINES[c] || { name: c }).name;
  for (const v of visits) {
    if (v.ga) continue;
    const st = STAND_BY_ID[v.stand]; const gate = st ? (st.kind === 'cargo' ? 'Cargo ' + st.id : st.id) : '';
    if (v.arrNo) {
      let status = 'Scheduled', est = v.arrTarget;
      const land = v.tTd, on = v.onBlock;
      if (on != null && t >= on) status = 'At gate ' + clock12(on);
      else if (land != null && t >= land) status = 'Landed ' + clock12(land);
      else if (v.slot && t >= v.slot.tStart) status = v.goArounds && t > (v.tThr || 0) - 600 ? 'Approaching (go-around)' : 'Approaching';
      else if (est - v.arrSched > 600) status = 'Delayed, expected ' + clock12(est);
      else if (v.arrSched - est > 300) status = 'Early, expected ' + clock12(est);
      else status = 'On time';
      rows.push({ kind: 'arrival', flight: v.arrNo, airline: al(v.al), from: v.fromCity, sched: v.arrSched, schedText: clock12(v.arrSched), est, estText: clock12(est), landed: land, onBlock: on, gate, stand: v.stand, status, type: TYPES[v.type].name, tail: v.tail, cargo: !!v.cargo, visit: v.id });
    }
    if (v.depNo) {
      const off = v.offBlock, up = v.tLift;
      let status;
      if (up != null && t >= up) status = 'Departed ' + clock12(up);
      else if (off != null && t >= off) status = 'Taxiing';
      else if (t >= v.offPlan - 300) status = 'Gate closed';
      else if (t >= v.offPlan - 900) status = 'Final call';
      else if (t >= v.offPlan - 2400) status = v.cargo ? 'Loading' : 'Boarding';
      else if (v.offPlan - v.depSched > 600) status = 'Delayed, new time ' + clock12(v.offPlan);
      else status = 'On time';
      rows.push({ kind: 'departure', flight: v.depNo, airline: al(v.al), to: v.city, sched: v.depSched, schedText: clock12(v.depSched), est: v.offPlan, estText: clock12(v.offPlan), offBlock: off, takeoff: up, gate, stand: v.stand, status, type: TYPES[v.type].name, tail: v.tail, cargo: !!v.cargo, visit: v.id });
    }
  }
  rows.sort((a, b) => a.sched - b.sched);
  return rows;
}

// ------------------------------------------------------------------------------------------------------------ one call
export function buildOps({ seed = 1, day = 0, wind = AUTO_WIND, userChangeAt } = {}) {
  const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
  const visits = planDay(seed, day);
  const sim = simulate(visits, wind, { seed, day, userChangeAt });
  sim.ms = (typeof performance !== 'undefined' ? performance.now() : 0) - t0;
  sim.seed = seed; sim.day = day; sim.wind = wind;
  return sim;
}
export { ZONES, footprint, newFP, KIND, racetrack, approachAir, climbAir };

// ------------------------------------------------------------------------------------------------------------ the pavement
// Shared by the renderer and the check: straight taxiway ribbons, the fillets at every node for every pair of edges that
// meet there (paved wider on the inside of the turn, where a main gear cuts the corner), aprons and runways.
let PAVE = null;
export function pavement() {
  if (PAVE) return PAVE;
  const ribbons = [];             // {pts: [[s,n]...] (sampled), w}
  for (const e of EDGES) {
    if (e.kind === 'runway') continue;
    const a = NODES[e.a], b = NODES[e.b];
    ribbons.push({ pts: [a, b], w: taxiWidth(e), name: e.name, kind: e.kind });
  }
  const inc = {};
  for (const e of EDGES) { (inc[e.a] = inc[e.a] || []).push(e); (inc[e.b] = inc[e.b] || []).push(e); }
  const fillets = [];
  for (const id in inc) {
    const es = inc[id]; if (es.length < 2) continue;
    for (let i = 0; i < es.length; i++) for (let j = i + 1; j < es.length; j++) {
      const ea = es[i], eb = es[j];
      if (ea.kind === 'runway' && eb.kind === 'runway') continue;
      const pa = NODES[ea.a === id ? ea.b : ea.a], pb = NODES[eb.a === id ? eb.b : eb.a], pn = NODES[id];
      const u1 = [pn[0] - pa[0], pn[1] - pa[1]], u2 = [pb[0] - pn[0], pb[1] - pn[1]];
      const l1 = Math.hypot(...u1), l2 = Math.hypot(...u2);
      const ang = Math.acos(clamp((u1[0] * u2[0] + u1[1] * u2[1]) / (l1 * l2), -1, 1));
      if (ang < 0.05 || ang > 2.6) continue;
      const rad = Math.max(ea.kind === 'runway' ? 0 : ea.radius || 30, eb.kind === 'runway' ? 0 : eb.radius || 30);
      const w = Math.max(taxiWidth(ea), taxiWidth(eb));
      const path = new Path([pa, pn, pb], [0, rad, 0], [1, 1]);
      const pts = []; for (let k = 0; k < path.n; k += 3) pts.push([path.S[k], path.Nn[k]]); pts.push([path.S[path.n - 1], path.Nn[path.n - 1]]);
      // keep only the curved part (and a little either side)
      const curved = []; for (let k = 0; k < path.n; k += 2) if (path.K[k] !== 0) curved.push(k);
      if (!curved.length) continue;
      const k0 = Math.max(0, curved[0] - 12), k1 = Math.min(path.n - 1, curved[curved.length - 1] + 12);
      const cp = []; for (let k = k0; k <= k1; k += 2) cp.push([path.S[k], path.Nn[k], path.K[k]]);
      fillets.push({ pts: cp, w, widen: 8, node: id });
    }
  }
  const runways = Object.values(RUNWAYS).map(r => ({ id: r.id, s0: r.s0, s1: r.s1, n: r.n, w: r.width, shoulder: r.shoulder, blast: r.blast }));
  PAVE = { ribbons, fillets, aprons: APRONS, runways };
  return PAVE;
}
function segDist(p, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy; const t = L2 ? clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2, 0, 1) : 0; return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t); }
export function onPavement(s, n, tol = 1.5) {
  const P = pavement(), p = [s, n];
  for (const r of P.runways) if (s >= r.s0 - r.blast && s <= r.s1 + r.blast && Math.abs(n - r.n) <= r.w / 2 + r.shoulder + tol) return true;
  for (const a of P.aprons) if (s >= a.r[0] - tol && s <= a.r[1] + tol && n >= a.r[2] - tol && n <= a.r[3] + tol) return true;
  for (const r of P.ribbons) if (segDist(p, r.pts[0], r.pts[1]) <= r.w / 2 + tol) return true;
  for (const f of P.fillets) for (let i = 0; i + 1 < f.pts.length; i++) if (segDist(p, f.pts[i], f.pts[i + 1]) <= f.w / 2 + f.widen + tol) return true;
  return false;
}

// ------------------------------------------------------------------------------------------------------------ the checks
// Runs over a simulated day: returns rows [name, pass, detail]. Pure (no three.js).
export function checkOps(ops, opt = {}) {
  const rows = [], V = ops.visits, P = newPose(), Q = newPose();
  const step = opt.step || 2;
  // 1. no two aircraft overlap on the ground; none leaves the pavement
  let overlaps = 0, offPave = 0, firstO = '', firstOff = '';
  const fpA = newFP(), fpB = newFP();
  const ground = [];
  for (let t = 0; t < DAY; t += step) {
    ground.length = 0;
    for (const v of V) if (t >= v.t0 && t <= v.t1 && pose(v, t, P) && P.h < 0.5) ground.push([v, P.s, P.n, P.psi, P.phase]);
    for (let i = 0; i < ground.length; i++) {
      const [v, s, n, psi] = ground[i], T = TYPES[v.type];
      footprint(T, s, n, psi, fpA);
      // gear on pavement: both main wheels and the nose wheel
      const ux = Math.cos(psi), uy = Math.sin(psi), hx = T.track / 2;
      const pts = [[s - uy * hx, n + ux * hx], [s + uy * hx, n - ux * hx], [s + ux * T.wb, n + uy * T.wb]];
      for (const q of pts) if (!onPavement(q[0], q[1])) { offPave++; if (!firstOff) firstOff = `${v.arrNo || v.depNo || v.tail} at ${clock12(t, true)} (s ${q[0].toFixed(0)}, n ${q[1].toFixed(0)})`; break; }
      for (let j = i + 1; j < ground.length; j++) {
        const [w, s2, n2, psi2] = ground[j];
        if (Math.abs(s2 - s) > 90 || Math.abs(n2 - n) > 90) continue;
        footprint(TYPES[w.type], s2, n2, psi2, fpB);
        if (fpHit(fpA, fpB)) { overlaps++; if (!firstO) firstO = `${v.id}/${w.id} at ${clock12(t, true)} (s ${s.toFixed(0)}, n ${n.toFixed(0)})`; }
      }
    }
  }
  rows.push(['no two aircraft overlap (24 h, every ' + step + ' s)', overlaps === 0, overlaps ? overlaps + ' samples, first ' + firstO : 'none']);
  rows.push(['no aircraft leaves the pavement (gear points)', offPave === 0, offPave ? offPave + ' samples, first ' + firstOff : 'none']);
  // 2. never two aircraft on one runway (on its pavement, or below 60 m over it)
  let two = 0, firstTwo = '';
  for (const rk of ['main', 'ga']) {
    const r = RUNWAYS[rk];
    for (let t = 0; t < DAY; t += 1) {
      let c = 0, who = [];
      for (const v of V) {
        if (t < v.t0 || t > v.t1) continue;
        if (!pose(v, t, P)) continue;
        const onIt = P.s > r.s0 - 300 && P.s < r.s1 + 300 && Math.abs(P.n - r.n) < (P.h < 0.5 ? r.width / 2 + 2 : 100) && P.h < 60 && (P.h > 0.5 || (P.s > r.s0 - 5 && P.s < r.s1 + 5));
        if (onIt) { c++; who.push(v.arrNo || v.depNo || v.tail); }
      }
      if (c > 1) { two++; if (!firstTwo) firstTwo = rk + ' ' + clock12(t, true) + ' ' + who.join(' + '); }
    }
  }
  rows.push(['never two aircraft on one runway (every second)', two === 0, two ? two + ' s, first ' + firstTwo : 'none']);
  // 3. every arrival reaches a stand (or held for one)
  const arrivals = V.filter(v => v.arrNo || (v.ga === 'visit' && v.arrTarget != null));
  const noStand = arrivals.filter(v => v.onBlock == null);
  const held = V.filter(v => v.heldForStand > 0), longest = held.length ? Math.max(...held.map(v => v.heldForStand)) : 0;
  rows.push(['every arrival gets a stand (or holds for one)', noStand.length === 0, noStand.length ? noStand.map(v => v.arrNo || v.tail).join(', ') : `${arrivals.length} arrivals, all on stands; ${ops.log.filter(l => l[0] === 'stand change').length} stand changes; ${held.length} held for a stand (longest ${Math.round(longest / 60)} min)`]);
  // 4. landings: touchdown in the touchdown zone, on a sane glide path
  let badTd = [], badGs = [], tdx = [];
  for (const v of V) for (const ph of v.phases) {
    if (ph.k !== 'air') continue;
    const d = ph.data, o = (ph.n - 1) * 7;
    if (d[o + 2] > 0.3) continue;                                   // a climb-out, not a landing
    const rk = Math.abs(d[o + 1] - RUNWAYS.ga.n) < 20 ? 'ga' : 'main', r = RUNWAYS[rk];
    const dir = Math.cos(d[o + 3]) > 0 ? 1 : -1, thr = r.thr[dir > 0 ? r.names[0] : r.names[1]];
    const x = (d[o] - thr) * dir; tdx.push(x);
    const piston = v.type === 'piston';
    if (x < (piston ? 20 : 150) || x > (piston ? 450 : 914)) badTd.push((v.arrNo || v.tail) + ' ' + x.toFixed(0) + ' m');
    // glide: heights 1 km and 3 km before the threshold
    let h1 = null, h3 = null;
    for (let k = ph.n - 1; k >= 0; k--) { const xx = (d[k * 7] - thr) * dir; if (h1 === null && xx < -1000) h1 = [xx, d[k * 7 + 2]]; if (xx < -3000) { h3 = [xx, d[k * 7 + 2]]; break; } }
    if (!piston && h1 && h3) { const ang = Math.atan2(h3[1] - h1[1], h1[0] - h3[0]) / DEG; if (ang < 2.7 || ang > 3.3) badGs.push((v.arrNo || v.tail) + ' ' + ang.toFixed(2) + ' deg'); }
  }
  rows.push(['landings touch down in the touchdown zone', badTd.length === 0, badTd.length ? badTd.slice(0, 5).join('; ') : `${tdx.length} landings, ${Math.min(...tdx).toFixed(0)}-${Math.max(...tdx).toFixed(0)} m past the threshold`]);
  rows.push(['landings fly a sane glide path (2.7-3.3 deg, 1-3 km out)', badGs.length === 0, badGs.length ? badGs.slice(0, 5).join('; ') : 'all 3.0 deg']);
  // 5. take-offs rotate before the runway end with margin
  const rot = V.filter(v => v.rotate);
  const badRot = rot.filter(v => v.rotate.left < (v.rotate.rk === 'ga' ? 300 : 500));
  rows.push(['take-offs rotate with 500 m (GA 300 m) of runway left', badRot.length === 0, badRot.length ? badRot.slice(0, 5).map(v => (v.depNo || v.tail) + ' ' + v.rotate.left.toFixed(0) + ' m').join('; ') : `${rot.length} take-offs, least runway left ${Math.min(...rot.map(v => v.rotate.left)).toFixed(0)} m`]);
  // 6. the timetable matches what happened
  const tt = timetable(V, DAY - 1);
  let mism = [];
  for (const row of tt) {
    const v = V.find(x => x.id === row.visit);
    if (row.kind === 'departure' && row.depNo !== undefined) {}
    if (row.kind === 'departure' && (!v.tLift || !/^Departed /.test(row.status) || v.offBlock < v.depSched - 60)) mism.push(row.flight + ' ' + row.status);
    if (row.kind === 'arrival' && (!v.onBlock || !/^At gate /.test(row.status) || row.stand !== v.stand)) mism.push(row.flight + ' ' + row.status);
  }
  rows.push(['the timetable matches what happened', mism.length === 0, mism.length ? mism.slice(0, 6).join('; ') : `${tt.length} rows: every departure departed, every arrival at its gate`]);
  // 7. the statistical layer (stand occupancy) agrees with the animated one (poses)
  let dis = 0, firstDis = '';
  for (let t = 0; t < DAY; t += 300) {
    const st = standsAt(V, t);
    const anim = {};
    for (const v of V) if (pose(v, t, P) && P.phase === 'park' && v.stand) {
      const s = STAND_BY_ID[v.stand], T = TYPES[v.type], stop = s.stopFor(T);
      if (Math.hypot(P.s + Math.cos(P.psi) * T.wb - stop[0], P.n + Math.sin(P.psi) * T.wb - stop[1]) < 3) anim[s.id] = v.id;
    }
    const ks = new Set([...Object.keys(st), ...Object.keys(anim)]);
    for (const k of ks) if (st[k] !== anim[k]) { dis++; if (!firstDis) firstDis = clock12(t) + ' stand ' + k; }
  }
  rows.push(['statistical and animated stand occupancy agree (every 5 min)', dis === 0, dis ? dis + ', first ' + firstDis : 'agree']);
  // 8. no deadlock in the simulation
  rows.push(['nothing stuck on the ground (no wait over 20 min; a hold for a stand under 45 min)', ops.stuck.length === 0, ops.stuck.length ? ops.stuck.map(l => l.slice(1, 5).join(' ')).join('; ') : 'none']);
  // 9. 12-hour text only
  const texts = [];
  for (const row of tt) texts.push(row.schedText, row.estText, row.status);
  for (const l of ops.log) texts.push(l.join(' '));
  const mil = texts.filter(x => /\b([01]?\d|2[0-3]):[0-5]\d\b(?!(:[0-5]\d)? ?(am|pm))/.test(x));
  rows.push(['12-hour times only in the text', mil.length === 0, mil.length ? mil.slice(0, 3).join(' | ') : texts.length + ' strings']);
  return rows;
}
export function hashOps(ops) {           // a cheap fingerprint of everything recorded
  let h = 2166136261 >>> 0;
  const mix = (x) => { h ^= Math.round(x * 100) | 0; h = Math.imul(h, 16777619) >>> 0; };
  for (const v of ops.visits) { mix(v.phases.length); for (const p of v.phases) { mix(p.t0); mix(p.t1); if (p.data) for (let i = 0; i < p.data.length; i += 13) mix(p.data[i]); if (p.d) for (let i = 0; i < p.d.length; i += 7) { mix(p.d[i]); mix(p.psi[i]); } } }
  return h.toString(16);
}
export function reachability() {        // every stand from every runway exit, in some configuration (crossings allowed)
  const exits = ['R:150', 'R:450', 'R:1250', 'R:-150', 'R:-450', 'R:-1250', 'GR:-250', 'GR:250', 'GR:750', 'GR:-750'];
  const firstHop = { 'R:150': 'A:462', 'R:450': 'A:762', 'R:1250': 'A:1250', 'R:-150': 'A:-462', 'R:-450': 'A:-762', 'R:-1250': 'A:-1250', 'GR:-250': 'G:-250', 'GR:250': 'G:250', 'GR:750': 'G:750', 'GR:-750': 'G:-750' };
  const miss = [];
  for (const ex of exits) for (const st of STANDS) {
    let ok = false;
    for (const cfg of [14, 32]) if (route(firstHop[ex], st.node, cfg, ['runway']) || route(firstHop[ex], st.node, cfg === 14 ? 32 : 14, ['runway'])) { ok = true; break; }
    if (!ok) miss.push(ex + '->' + st.id);
  }
  return miss;
}
