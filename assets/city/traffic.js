// CITY TRAFFIC: drivable cars and simulated traffic for the city (assets/city/city-map.json). docs/city-traffic.md is the
// manual. An ES module, three.js through the page's importmap; nothing here touches midtown.html yet.
//
//   const T = await createTraffic({ scene, camera, map, seed })   // map: the parsed city-map.json
//   each frame:  T.update(dt, { focus: {x, z} })                    // dt from the frame clock (never setTimeout)
//   T.setTime(date, { snap })      the time of day drives the demand curve (more cars at the peaks)
//   T.tripRequest({ from, to, depart, kind, onArrive })   a car that drives somewhere and parks there
//   T.enterCar({ x, z }) / T.exitCar()                    the hook the walk code calls to get in and out
//   T.check()                                             the pass/fail table
//
// THE PARTS, in order below: THE CLASSES (lanes, widths, speeds) · THE DEMAND CURVE · GEOMETRY HELPERS · THE ROAD GRAPH
// (roads from the map and the downtown grid's rule, junctions, links = one direction of a road between junctions with its
// lanes, movements and lane connectors, signals, kerb spaces and car parks) · THE CARS (one pool, structure of arrays: far
// cars move as queues at flow speed, near cars run a car-following model) · THE SIMULATION · THE PLAYER'S CAR · THE
// DRAWING · THE SOUND · THE CHECKS.
import * as THREE from 'three';
import { TYPES, TYPE_KEYS, bodyGeometry, wheelGeometry, carMaterial, instanceAttrs, paletteRGB } from './car-models.js';

// =====================================================================================================================
// THE CLASSES. Widths are the map's (building line to building line); the carriageway inside them is laid out here.
//   lanes: per direction; lw: lane width; med: the gap between the two directions (a painted or kerbed median);
//   park: a parking lane each kerb (m, 0 none); speed: the limit (m/s); oneway: downtown's numbered streets.
// =====================================================================================================================
const MPH = 0.44704;
export const CLASSES = {
  expressway: { lanes: 3, lw: 3.65, med: 6.0, park: 0, speed: 65 * MPH, density: 20, rank: 5, shoulder: 2.5 },
  arterial:   { lanes: 2, lw: 3.4, med: 3.4, park: 0, speed: 45 * MPH, density: 15, rank: 4, shoulder: 0.6 },
  causeway:   { lanes: 2, lw: 3.5, med: 1.2, park: 0, speed: 45 * MPH, density: 11, rank: 4, shoulder: 1.2 },
  broadway:   { lanes: 1, lw: 3.5, med: 0.0, park: 2.5, speed: 25 * MPH, density: 13, rank: 3, shoulder: 0 },
  avenue:     { lanes: 2, lw: 3.3, med: 0.4, park: 2.5, speed: 25 * MPH, density: 14, rank: 3, shoulder: 0 },
  main:       { lanes: 1, lw: 3.5, med: 0.0, park: 0, speed: 35 * MPH, density: 8, rank: 2, shoulder: 0.8 },
  street:     { lanes: 2, lw: 3.2, med: 0.0, park: 2.4, speed: 25 * MPH, density: 10, rank: 1, shoulder: 0, oneway: true },
};
export function carriageHalf(c) {   // half the kerb-to-kerb width
  const C = CLASSES[c];
  return C.oneway ? (C.lanes * C.lw) / 2 + C.park + C.shoulder : C.med / 2 + C.lanes * C.lw + C.park + C.shoulder;
}

// =====================================================================================================================
// THE DEMAND CURVE. demand(h) is 0…1 of a road's peak density (CLASSES[c].density cars per km per lane), by hour of the
// day (h, 0…24, fractional), weekday or weekend, times a factor for the district's zone, plus the theatres' bumps.
// =====================================================================================================================
export const DEMAND = {
  weekday: [[0, 0.12], [1, 0.07], [2, 0.05], [3, 0.04], [4, 0.05], [5, 0.12], [6, 0.36], [7, 0.78], [7.75, 0.93], [8.5, 0.86],
            [9.5, 0.62], [11, 0.64], [12.25, 0.76], [13.5, 0.70], [15, 0.70], [16, 0.84], [17.25, 1.0], [18, 0.90], [19, 0.64],
            [20, 0.50], [21, 0.42], [22, 0.33], [23, 0.22], [24, 0.12]],
  weekend: [[0, 0.20], [1, 0.14], [2, 0.10], [3, 0.06], [5, 0.05], [7, 0.14], [9, 0.36], [11, 0.62], [13, 0.74], [15, 0.72],
            [17, 0.66], [18.5, 0.58], [20, 0.52], [22, 0.42], [24, 0.20]],
  // multipliers by zone: [weekday day (8–18), weekday night, weekend day, weekend night]
  zone: {
    'downtown-tower': [1.25, 0.55, 0.7, 0.6], 'downtown-midrise': [1.1, 0.7, 0.85, 0.75], 'downtown-shopfront': [1.05, 0.7, 1.05, 0.8],
    'theatre-district': [1.0, 0.8, 1.0, 0.9], 'fl-commercial-strip': [1.15, 0.6, 1.3, 0.6], 'fl-civic': [1.1, 0.4, 0.7, 0.4],
    'fl-waterfront': [0.8, 0.6, 1.25, 0.7], 'fl-resort': [0.7, 0.6, 1.3, 0.8], 'suburb-house': [0.85, 0.8, 0.85, 0.8],
    'suburb-apartment': [0.95, 0.8, 0.9, 0.8], industrial: [1.25, 0.35, 0.35, 0.2], park: [0.5, 0.25, 0.8, 0.25], water: [0.5, 0.3, 0.5, 0.3],
  },
};
// The theatres (the game's timetable: Hamilton 8:00 pm, The Understudy 7:30, The Heist 7:00, Beetlejuice 7:30; weekend
// matinees about 1:00–2:30 pm; doors 30 min before). Arrivals peak 30–75 min before a curtain, the let-out at the end.
export const SHOWS = [
  { name: 'Hamilton', curtain: 20.0, runs: 2.75, matinee: 14.5 },
  { name: 'The Understudy', curtain: 19.5, runs: 2.5, matinee: 14.0 },
  { name: 'The Heist at Pemberton\'s', curtain: 19.0, runs: 1.6, matinee: 13.0 },
  { name: 'Beetlejuice', curtain: 19.5, runs: 2.5, matinee: 14.0 },
];
const DOWNTOWN = new Set(['downtown-tower', 'downtown-midrise', 'downtown-shopfront', 'theatre-district']);
function interp(keys, x) {   // linear between keys, smoothed with a cosine
  if (x <= keys[0][0]) return keys[0][1];
  for (let i = 0; i + 1 < keys.length; i++) if (x <= keys[i + 1][0]) {
    const [a, va] = keys[i], [b, vb] = keys[i + 1], t = (x - a) / (b - a), u = (1 - Math.cos(Math.PI * t)) / 2;
    return va + (vb - va) * u;
  }
  return keys[keys.length - 1][1];
}
const bump = (h, c, w) => Math.exp(-((h - c) / w) * ((h - c) / w));
export function theatreBump(h, weekend, shows = SHOWS) {   // 0…~1: how busy the theatre trips make it
  let b = 0;
  for (const s of shows) {
    b += 0.22 * bump(h, s.curtain - 0.7, 0.45) + 0.24 * bump(h, s.curtain + s.runs + 0.15, 0.35);
    if (weekend && s.matinee) b += 0.16 * bump(h, s.matinee - 0.7, 0.45) + 0.18 * bump(h, s.matinee + s.runs + 0.15, 0.35);
  }
  return b;
}
export function demand(h, weekend, zone = 'suburb-house', shows = SHOWS) {
  h = ((h % 24) + 24) % 24;
  const base = interp(weekend ? DEMAND.weekend : DEMAND.weekday, h);
  const Z = DEMAND.zone[zone] || [1, 1, 1, 1];
  const day = bump(h, 13, 5.2) > 0.3 ? 1 : 0, dayf = Math.min(1, Math.max(0, (bump(h, 13, 5.5) - 0.25) * 2));
  const zf = weekend ? Z[3] + (Z[2] - Z[3]) * dayf : Z[1] + (Z[0] - Z[1]) * dayf;
  let d = base * zf;
  if (zone === 'theatre-district') d += theatreBump(h, weekend, shows);
  else if (DOWNTOWN.has(zone)) d += 0.5 * theatreBump(h, weekend, shows);
  void day;
  return Math.min(1.5, d);
}
// the whole curve as a table (for the doc and the test page): every half hour
export function demandTable(zone = 'suburb-house') {
  const out = [];
  for (let i = 0; i < 48; i++) { const h = i / 2; out.push({ h, time: clock12(h), weekday: +demand(h, false, zone).toFixed(3), weekend: +demand(h, true, zone).toFixed(3) }); }
  return out;
}
export function clock12(h) {   // 19.25 → '7:15 pm' (never 24-hour on screen)
  h = ((h % 24) + 24) % 24; let H = Math.floor(h), m = Math.round((h - H) * 60); if (m === 60) { H = (H + 1) % 24; m = 0; }
  const ap = H < 12 ? 'am' : 'pm', h12 = H % 12 === 0 ? 12 : H % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${ap}`;
}

// =====================================================================================================================
// GEOMETRY HELPERS
// =====================================================================================================================
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function hash32(...xs) { let h = 0x811c9dc5; for (const x of xs) { h ^= (x | 0) + 0x9e3779b9 + (h << 6) + (h >>> 2); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; }
const hrand = (...xs) => hash32(...xs) / 4294967296;
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function makePIP(P) {   // a fast point-in-polygon: edges bucketed into 50 m bands of z
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const [x, z] of P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  const B = 50, nb = Math.max(1, Math.ceil((z1 - z0) / B) + 1), bands = Array.from({ length: nb }, () => []);
  for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; const lo = Math.floor((Math.min(a[1], b[1]) - z0) / B), hi = Math.floor((Math.max(a[1], b[1]) - z0) / B); for (let k = lo; k <= hi; k++) bands[k].push(i); }
  const f = (x, z) => {
    if (x < x0 || x > x1 || z < z0 || z > z1) return false;
    const band = bands[Math.floor((z - z0) / B)]; if (!band) return false; let c = false;
    for (const i of band) { const a = P[i], b = P[(i + 1) % P.length]; if ((a[1] > z) !== (b[1] > z) && x < a[0] + (z - a[1]) * (b[0] - a[0]) / (b[1] - a[1])) c = !c; }
    return c;
  };
  f.bbox = [x0, z0, x1, z1];
  return f;
}
function segInter(ax, az, bx, bz, cx, cz, dx, dz) {   // segment ab × cd → [t, u] or null
  const rx = bx - ax, rz = bz - az, sx = dx - cx, sz = dz - cz, den = rx * sz - rz * sx;
  if (Math.abs(den) < 1e-9) return null;
  const t = ((cx - ax) * sz - (cz - az) * sx) / den, u = ((cx - ax) * rz - (cz - az) * rx) / den;
  return (t >= -1e-6 && t <= 1 + 1e-6 && u >= -1e-6 && u <= 1 + 1e-6) ? [t, u] : null;
}
function projSeg(px, pz, ax, az, bx, bz) {   // → [t (0…1), distance]
  const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz; let t = L2 > 0 ? ((px - ax) * dx + (pz - az) * dz) / L2 : 0;
  t = Math.max(0, Math.min(1, t)); const x = ax + dx * t, z = az + dz * t; return [t, Math.hypot(px - x, pz - z)];
}
function polyLen(P) { let s = 0; for (let i = 1; i < P.length; i++) s += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return s; }
function cumOf(P) { const c = [0]; for (let i = 1; i < P.length; i++) c.push(c[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return c; }
function atS(P, cum, s) {   // point on a polyline at arc length s
  if (s <= 0) return [P[0][0], P[0][1]];
  const n = P.length; if (s >= cum[n - 1]) return [P[n - 1][0], P[n - 1][1]];
  let lo = 0, hi = n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= s) lo = m; else hi = m; }
  const t = (s - cum[lo]) / Math.max(1e-9, cum[hi] - cum[lo]);
  return [P[lo][0] + (P[hi][0] - P[lo][0]) * t, P[lo][1] + (P[hi][1] - P[lo][1]) * t];
}
function subLine(P, cum, s0, s1, step) {   // the polyline between s0 and s1, resampled to segments ≤ step
  const out = [], L = s1 - s0, n = Math.max(1, Math.ceil(L / step));
  // keep the original corners: sample evenly but snap in the vertices that fall inside
  const ss = []; for (let i = 0; i <= n; i++) ss.push(s0 + L * i / n);
  for (let i = 1; i < P.length - 1; i++) if (cum[i] > s0 + 0.5 && cum[i] < s1 - 0.5) ss.push(cum[i]);
  ss.sort((a, b) => a - b);
  let prev = -1e9; for (const s of ss) { if (s - prev < 0.3) continue; out.push([...atS(P, cum, s), s]); prev = s; }
  return out;
}

// =====================================================================================================================
// THE ROAD GRAPH
// =====================================================================================================================
export function gridRoads(M) {   // the downtown grid expanded from its rule (as city-map.html's gridRoads and the tool's grid_roads)
  const G = M.downtownGrid, B = M.existing.broadway.frame, out = [], xs = {}, zs = {};
  for (let k = G.streetK[0]; k <= G.streetK[1]; k++) xs[k] = G.streetX0 + G.streetPitch * k;
  for (let j = G.avenueJ[0]; j <= G.avenueJ[1]; j++) zs[j] = G.avenueZ0 + G.avenuePitch * j;
  const zN = zs[G.avenueJ[0]], zS = zs[G.avenueJ[1]], sup = G.exceptions[0].streetsK;
  const bx = B.O[0] - 11 * B.N[0], bz = B.O[1] - 11 * B.N[1];
  for (const k in xs) {
    const x = xs[k], kk = +k, edge = kk === G.streetK[0] || kk === G.streetK[1];
    const cls = edge ? 'arterial' : 'street', name = G.streetNames[k] || `Street ${k}`;
    // one-way streets alternate, as Manhattan's do: even streets run south (+z), odd ones north
    const oneway = edge ? 0 : (((kk % 2) + 2) % 2 === 0 ? 1 : -1);
    if (sup.includes(kk)) {
      const u = (x - bx) / B.U[0], zb = bz + u * B.U[1];
      out.push({ id: `st${k}a`, name, class: cls, oneway, line: [[x, zN], [x, zb]], grid: true }, { id: `st${k}b`, name, class: cls, oneway, line: [[x, zs[1]], [x, zS]], grid: true });
    } else out.push({ id: `st${k}`, name, class: cls, oneway, line: [[x, zN], [x, zS]], grid: true });
  }
  for (const j in zs) out.push({ id: `av${j}`, name: G.avenueNames[j] || `Avenue ${j}`, class: 'avenue', oneway: 0, line: [[xs[G.streetK[0]], zs[j]], [xs[G.streetK[1]], zs[j]]], grid: true });
  return out;
}

export function buildRoadGraph(M, opts = {}) {
  const t0 = performance.now();
  // ---- the water and the districts, for bridges and zones
  const open = M.water.filter(w => ['gulf', 'bay', 'river'].includes(w.kind)).map(w => makePIP(w.poly));
  const isles = M.islands.map(i => makePIP(i.poly));
  const wet = (x, z) => open.some(f => f(x, z)) && !isles.some(f => f(x, z));
  const districts = M.districts.map(d => ({ id: d.id, name: d.name, zone: d.zone, pip: makePIP(d.poly), poly: d.poly }));
  const zoneAt = (x, z) => { for (const d of districts) if (d.pip(x, z)) return d; return null; };

  // ---- the roads: the map's outline roads, then the grid from its rule
  const roads = [];
  for (const r of M.roads) roads.push({ id: r.id, name: r.name, class: r.class, oneway: 0, line: r.line.map(p => [p[0], p[1]]), bridges: r.bridgeNames || null, ends: r.ends || null });
  for (const r of gridRoads(M)) roads.push(r);
  for (const r of roads) { r.cum = cumOf(r.line); r.len = r.cum[r.cum.length - 1]; r.cross = []; }

  // ---- where they meet: every crossing and every end that lands on another road
  const hits = [];   // {r, s, x, z}
  const tol = 1.5;
  for (let a = 0; a < roads.length; a++) for (let b = a + 1; b < roads.length; b++) {
    const A = roads[a], Bq = roads[b];
    for (let i = 0; i + 1 < A.line.length; i++) for (let j = 0; j + 1 < Bq.line.length; j++) {
      const [p, q] = [A.line[i], A.line[i + 1]], [c, d] = [Bq.line[j], Bq.line[j + 1]];
      if (Math.max(p[0], q[0]) < Math.min(c[0], d[0]) - tol || Math.min(p[0], q[0]) > Math.max(c[0], d[0]) + tol || Math.max(p[1], q[1]) < Math.min(c[1], d[1]) - tol || Math.min(p[1], q[1]) > Math.max(c[1], d[1]) + tol) continue;
      const r = segInter(p[0], p[1], q[0], q[1], c[0], c[1], d[0], d[1]);
      if (r) { const x = p[0] + (q[0] - p[0]) * r[0], z = p[1] + (q[1] - p[1]) * r[0]; hits.push({ r: a, s: A.cum[i] + r[0] * (A.cum[i + 1] - A.cum[i]), x, z }, { r: b, s: Bq.cum[j] + r[1] * (Bq.cum[j + 1] - Bq.cum[j]), x, z }); }
    }
  }
  // ends touching another road (T-junctions where the lines stop a hair short)
  roads.forEach((A, a) => {
    for (const [end, s] of [[A.line[0], 0], [A.line[A.line.length - 1], A.len]]) {
      hits.push({ r: a, s, x: end[0], z: end[1], end: true });
      roads.forEach((Bq, b) => {
        if (b === a) return;
        for (let j = 0; j + 1 < Bq.line.length; j++) {
          const [t, d] = projSeg(end[0], end[1], Bq.line[j][0], Bq.line[j][1], Bq.line[j + 1][0], Bq.line[j + 1][1]);
          if (d < tol) { const sb = Bq.cum[j] + t * (Bq.cum[j + 1] - Bq.cum[j]); hits.push({ r: b, s: sb, x: end[0], z: end[1] }); }
        }
      });
    }
  });
  // ---- cluster the hits into junctions (25 m: Broadway's diagonal crossings next to a grid corner become one junction)
  const nodes = [], CL = 25;
  const cellOf = (x, z) => `${Math.floor(x / CL)},${Math.floor(z / CL)}`, cells = new Map();
  for (const h of hits) {
    let best = null, bd = CL;
    const cx = Math.floor(h.x / CL), cz = Math.floor(h.z / CL);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const n of cells.get(`${cx + i},${cz + j}`) || []) { const d = Math.hypot(n.x - h.x, n.z - h.z); if (d < bd) { bd = d; best = n; } }
    if (!best) { best = { id: nodes.length, x: h.x, z: h.z, hits: [], sx: 0, sz: 0 }; nodes.push(best); const k = cellOf(h.x, h.z); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(best); }
    best.hits.push(h);
  }
  for (const n of nodes) { n.x = n.hits.reduce((a, h) => a + h.x, 0) / n.hits.length; n.z = n.hits.reduce((a, h) => a + h.z, 0) / n.hits.length; }
  // per road: the ordered occurrences [sIn, sOut, node]
  roads.forEach(r => r.occ = []);
  for (const n of nodes) {
    const per = new Map();
    for (const h of n.hits) { const o = per.get(h.r) || { lo: Infinity, hi: -Infinity }; o.lo = Math.min(o.lo, h.s); o.hi = Math.max(o.hi, h.s); per.set(h.r, o); }
    for (const [ri, o] of per) roads[ri].occ.push({ sIn: o.lo, sOut: o.hi, node: n.id });
  }
  for (const r of roads) r.occ.sort((a, b) => a.sIn - b.sIn);

  // ---- elevations: bridges where a road is over open water, and overpasses where a road crosses the expressway
  const expressNodes = new Set();
  for (const n of nodes) { const cls = new Set(n.hits.map(h => roads[h.r].class)); if (cls.has('expressway') && cls.size > 1) expressNodes.add(n.id); }
  for (const r of roads) {
    const step = 15, ns = Math.max(2, Math.ceil(r.len / step) + 1), ys = new Float32Array(ns), wetA = new Uint8Array(ns);
    r.ystep = r.len / (ns - 1); r.spans = [];
    if (r.bridges) {
      for (let i = 0; i < ns; i++) { const [x, z] = atS(r.line, r.cum, i * r.ystep); wetA[i] = wet(x, z) ? 1 : 0; }
      let st = -1; for (let i = 0; i <= ns; i++) { const w = i < ns && wetA[i]; if (w && st < 0) st = i; if (!w && st >= 0) { if ((i - st) * r.ystep > 30) r.spans.push([st * r.ystep, (i - 1) * r.ystep]); st = -1; } }
      for (let i = 0; i < ns; i++) {
        const s = i * r.ystep; let y = 0;
        for (const [a, b] of r.spans) {
          const d = Math.min(s - a, b - s);   // into the span (negative before it)
          let yy = 6.5 * smooth(-45, 55, d);
          if (b - a > 500) yy += 9 * bump(s, (a + b) / 2, Math.min(220, (b - a) / 5));   // the navigation channel hump
          y = Math.max(y, yy);
        }
        ys[i] = y;
      }
    }
    if (r.class !== 'expressway') for (const o of r.occ) if (expressNodes.has(o.node)) {
      const sc = (o.sIn + o.sOut) / 2;
      for (let i = 0; i < ns; i++) { const d = Math.abs(i * r.ystep - sc); ys[i] = Math.max(ys[i], 7.5 * smooth(120, 38, d)); }
      o.over = true;
    }
    r.ys = ys;
  }
  const yAt = (r, s) => { const f = Math.max(0, Math.min(r.ys.length - 1.0001, s / r.ystep)), i = Math.floor(f), t = f - i; return r.ys[i] * (1 - t) + r.ys[i + 1] * t; };

  // ---- edges: each road between consecutive junctions
  const edges = [];
  for (const r of roads) {
    for (let i = 0; i + 1 < r.occ.length; i++) {
      const A = r.occ[i], Bo = r.occ[i + 1];
      if (A.node === Bo.node) continue;
      const s0 = A.sOut, s1 = Bo.sIn; if (s1 - s0 < 2) continue;
      const pts = subLine(r.line, r.cum, s0, s1, r.grid ? 1e9 : 25).map(([x, z, s]) => [x, z, yAt(r, s), s]);
      edges.push({ id: edges.length, road: r, cls: r.class, a: A.node, b: Bo.node, s0, s1, pts, len: s1 - s0, oneway: r.oneway, links: [] });
    }
  }
  for (const n of nodes) { n.edges = []; n.inL = []; n.outL = []; }
  for (const e of edges) { nodes[e.a].edges.push(e.id); nodes[e.b].edges.push(e.id); }

  // ---- links (directed) with lanes
  const links = [];
  for (const e of edges) {
    const C = CLASSES[e.cls], half = carriageHalf(e.cls);
    for (const dir of [1, -1]) {
      if (e.oneway && e.oneway !== dir) continue;
      const P = dir === 1 ? e.pts : [...e.pts].reverse();
      const n = C.lanes, offs = new Float32Array(n), park = [];
      if (e.oneway) { for (let i = 0; i < n; i++) offs[i] = -(n * C.lw) / 2 + (i + 0.5) * C.lw; if (C.park) park.push((n * C.lw) / 2 + C.park / 2, -((n * C.lw) / 2 + C.park / 2)); }
      else { for (let i = 0; i < n; i++) offs[i] = C.med / 2 + (i + 0.5) * C.lw; if (C.park) park.push(C.med / 2 + n * C.lw + C.park / 2); }
      const L = { id: links.length, edge: e.id, cls: e.cls, from: dir === 1 ? e.a : e.b, to: dir === 1 ? e.b : e.a, dir, n, lw: C.lw, offs, park, half,
        speed: C.speed, rank: C.rank, len: e.len, roadS0: dir === 1 ? e.s0 : e.s1, roadDir: dir };
      const m = P.length; L.px = new Float32Array(m); L.pz = new Float32Array(m); L.py = new Float32Array(m); L.cum = new Float32Array(m);
      L.tx = new Float32Array(m); L.tz = new Float32Array(m);
      for (let i = 0; i < m; i++) { L.px[i] = P[i][0]; L.pz[i] = P[i][1]; L.py[i] = P[i][2]; if (i) L.cum[i] = L.cum[i - 1] + Math.hypot(L.px[i] - L.px[i - 1], L.pz[i] - L.pz[i - 1]); }
      for (let i = 0; i < m; i++) { const a = Math.max(0, i - 1), b = Math.min(m - 1, i + 1); const dx = L.px[b] - L.px[a], dz = L.pz[b] - L.pz[a], d = Math.hypot(dx, dz) || 1; L.tx[i] = dx / d; L.tz[i] = dz / d; }
      L.len = L.cum[m - 1];
      L.lanes = Array.from({ length: n }, () => []); L.ghosts = Array.from({ length: n }, () => []);
      L.parked = []; L.spaces = []; L.near = false; L.moves = []; L.laneMoves = Array.from({ length: n }, () => []);
      L.bx0 = Math.min(...L.px) ; L.bx1 = Math.max(...L.px); L.bz0 = Math.min(...L.pz); L.bz1 = Math.max(...L.pz);
      const mid = Math.floor(m / 2), d = zoneAt(L.px[mid], L.pz[mid]); L.zone = d ? d.zone : 'water'; L.district = d ? d.id : null;
      L.bridge = e.road.spans.some(([a, b]) => Math.min(e.s1, b) - Math.max(e.s0, a) > 10);
      links.push(L); e.links.push(L.id);
      nodes[L.from].outL.push(L.id); nodes[L.to].inL.push(L.id);
    }
  }
  // ---- junction set-backs (trims): each link stops short of the junction by the crossing roads' half-widths
  for (const n of nodes) {
    const es = n.edges.map(i => edges[i]);
    n.degree = es.length;
    n.interchange = expressNodes.has(n.id) && new Set(es.map(e => e.cls)).size > 1;
    for (const e of es) {
      let t = 0;
      if (n.interchange) t = 34;
      else if (es.length <= 2) t = 1.5;
      else for (const o of es) if (o !== e) {
        t = Math.max(t, carriageHalf(o.cls) + (o.road.grid || e.road.grid ? 3.2 : 2));
        // a shallow crossing (Broadway's 16° across the grid): back off until the two carriageways are clear of each other
        if (o.road === e.road) continue;
        const [ex, ez] = leaveDir(e, n.id), [ox, oz] = leaveDir(o, n.id), sn = Math.abs(ex * oz - ez * ox), cs = ex * ox + ez * oz;
        if (sn > 0.12 && cs > -0.94) t = Math.max(t, (carriageHalf(e.cls) * Math.abs(cs) + carriageHalf(o.cls) + 1.5) / sn);
      }
      e[e.a === n.id ? 'trimA' : 'trimB'] = t;
    }
  }
  for (const e of edges) {
    let a = e.trimA || 0, b = e.trimB || 0; const lim = e.len * 0.42;
    if (a + b > e.len * 0.84) { const k = (e.len * 0.84) / (a + b); a *= k; b *= k; }
    e.trimA = Math.min(a, lim); e.trimB = Math.min(b, lim);
    for (const li of e.links) { const L = links[li]; L.t0 = L.dir === 1 ? e.trimA : e.trimB; L.t1 = L.dir === 1 ? e.trimB : e.trimA; L.end = L.len - L.t1; }
  }

  // ---- movements and lane connectors at every junction
  const moves = [], conns = [];
  const dirAt = (L, end) => { const i = end ? L.px.length - 1 : 0; return [L.tx[i], L.tz[i]]; };
  for (const n of nodes) {
    n.conns = []; n.moves = []; n.box = []; n.conflict = null;
    for (const li of n.inL) {
      const A = links[li], [ax, az] = dirAt(A, 1);
      for (const lo of n.outL) {
        const B = links[lo];
        const uturn = B.edge === A.edge;
        if (uturn && n.degree > 1) continue;
        const [bx, bz] = dirAt(B, 0), cross = ax * bz - az * bx, dot = ax * bx + az * bz;
        let turn = uturn ? 'U' : dot > 0.82 ? 'S' : cross > 0 ? 'R' : 'L';
        if (!uturn && dot < -0.5) continue;   // a hairpin back down a different road: not a turn anyone takes
        if (n.interchange) {   // grade-separated: through on each road, and right-turn slip roads only
          const sameRoad = edges[A.edge].road === edges[B.edge].road;
          if (sameRoad) turn = 'S'; else if (turn !== 'R') continue;
        } else if (n.degree <= 2) turn = 'S';
        const mv = { id: moves.length, node: n.id, inLink: li, outLink: lo, turn, conns: [], fromLane: new Int32Array(A.n).fill(-1) };
        // lanes: right turns from the rightmost lane, lefts from the leftmost, straight lane for lane
        const pairs = [];
        if (turn === 'R') pairs.push([A.n - 1, B.n - 1]);
        else if (turn === 'L' || turn === 'U') pairs.push([0, 0]);
        else for (let i = 0; i < A.n; i++) pairs.push([i, Math.min(i, B.n - 1)]);
        for (const [i, o] of pairs) {
          const c = makeConn(conns.length, n, mv, A, i, B, o, edges);
          conns.push(c); mv.conns.push(c.id); mv.fromLane[i] = c.id; n.conns.push(c.id);
        }
        moves.push(mv); n.moves.push(mv.id); A.moves.push(mv.id);
        for (const [i] of pairs) A.laneMoves[i].push(mv.id);
      }
    }
    // every lane must lead somewhere: give a lane with no movement the straight-on (or the nearest) one
    for (const li of n.inL) {
      const A = links[li];
      for (let i = 0; i < A.n; i++) if (!A.laneMoves[i].length && A.moves.length) {
        const mv = moves[A.moves.find(m => moves[m].turn === 'S') ?? A.moves[0]];
        const B = links[mv.outLink], o = Math.min(i, B.n - 1), c = makeConn(conns.length, n, mv, A, i, B, o, edges);
        conns.push(c); mv.conns.push(c.id); mv.fromLane[i] = c.id; n.conns.push(c.id); A.laneMoves[i].push(mv.id);
      }
    }
  }

  // ---- control: signals downtown and where arterials cross, stops on the minor road, nothing on a plain join
  const bb = M.bounds;
  const G = M.downtownGrid, gx0 = G.streetX0 + G.streetPitch * G.streetK[0] - 5, gx1 = G.streetX0 + G.streetPitch * G.streetK[1] + 5;
  const gz0 = G.avenueZ0 + G.avenuePitch * G.avenueJ[0] - 5, gz1 = G.avenueZ0 + G.avenuePitch * G.avenueJ[1] + 5;
  for (const n of nodes) {
    n.downtown = n.x >= gx0 && n.x <= gx1 && n.z >= gz0 && n.z <= gz1;
    n.edge = n.degree === 1 && (n.x < bb.x0 + 1 || n.x > bb.x1 - 1 || n.z < bb.z0 + 1 || n.z > bb.z1 - 1);
    const ranks = n.inL.map(li => links[li].rank), top = Math.max(...ranks, 0), nTop = ranks.filter(r => r === top).length;
    if (n.degree <= 1) n.control = 'end';
    else if (n.degree === 2) n.control = 'none';
    else if (n.interchange) n.control = 'interchange';
    else if (n.downtown && n.degree === 3 && n.inL.some(li => links[li].cls === 'broadway') && n.inL.every(li => ['broadway', 'street'].includes(links[li].cls))) n.control = 'priority';   // a side street ending at Broadway: stop, give way
    else if (n.downtown) n.control = 'signal';
    else if (ranks.filter(r => r >= 4).length >= 3 || (top >= 4 && n.inL.length >= 4)) n.control = 'signal';
    else if (nTop === ranks.length) n.control = 'allstop';
    else n.control = 'priority';
    // approaches: priority (1) or minor/stop (0)
    n.appr = n.inL.map(li => { const L = links[li]; return { link: li, major: n.control === 'priority' ? (L.rank === top ? 1 : 0) : 1, axis: -1 }; });
    for (const a of n.appr) links[a.link].appr = a;
    if (n.control === 'signal') {
      // axes: approaches grouped by direction, opposite ones together
      const axes = [];
      for (const a of n.appr) {
        const L = links[a.link], i = L.px.length - 1, dx = L.tx[i], dz = L.tz[i];
        let ax = axes.find(x => Math.abs(x.dx * dx + x.dz * dz) > 0.8);
        if (!ax) { ax = { dx, dz, appr: [], rank: 0 }; axes.push(ax); }
        ax.appr.push(a); a.axis = axes.indexOf(ax); ax.rank = Math.max(ax.rank, L.rank);
      }
      // greens: the bigger road longer; downtown every light on a 70 s cycle so the waves line up
      n.amber = 3.5; n.allred = 1.5;
      const tot = n.downtown ? 70 : axes.length === 2 ? 80 : 96, spare = tot - axes.length * (n.amber + n.allred);
      const wsum = axes.reduce((a, x) => a + (x.rank >= 3 ? 1.6 : 1), 0);
      n.axes = axes.map(x => ({ green: Math.round(spare * (x.rank >= 3 ? 1.6 : 1) / wsum), n: x.appr.length, rank: x.rank, dx: x.dx, dz: x.dz }));
      n.cycle = n.axes.reduce((s, x) => s + x.green + n.amber + n.allred, 0);
      // the green wave: Broadway's axis (or else the avenue's, east–west) turns green as a platoon at 25 mph arrives
      let wi = n.axes.findIndex((x, i) => axes[i].appr.some(a => links[a.link].cls === 'broadway'));
      if (wi < 0) wi = n.axes.findIndex(x => Math.abs(x.dx) > 0.9);
      if (n.downtown && wi >= 0) {
        let start = 0; for (let i = 0; i < wi; i++) start += n.axes[i].green + n.amber + n.allred;
        const B = M.existing.broadway.frame, u = n.axes[wi].dx * 0 + (n.x * B.U[0] + n.z * B.U[1]);
        const along = axes[wi].appr.some(a => links[a.link].cls === 'broadway') ? u : n.x;
        n.offset = ((start - along / (25 * MPH)) % n.cycle + n.cycle) % n.cycle;
      } else n.offset = hrand(n.id, 77) * n.cycle;
    }
  }
  // movement ranks for give-way: straight and right outrank a permissive left; majors outrank minors
  for (const mv of moves) {
    const n = nodes[mv.node], a = links[mv.inLink].appr;
    mv.rank = (a.major ? 2 : 0) + (mv.turn === 'L' || mv.turn === 'U' ? 0 : 1);
    if (n.interchange) mv.rank = edges[links[mv.inLink].edge].cls === 'expressway' || mv.turn === 'S' ? 3 : 0;
  }

  // ---- kerb spaces (on links with a parking lane) and car parks (lots: an entrance on a road and a capacity)
  const spaces = [];
  for (const L of links) {
    if (!L.park.length || L.bridge) continue;
    const a = L.t0 + 9, b = L.end - 9, pitch = 6.5;
    L.park.forEach((off, side) => {
      for (let s = a; s <= b; s += pitch) {
        const sp = { id: spaces.length, link: L.id, s, off, side: off > 0 ? 1 : -1, occ: 0, car: -1, trip: -1 };
        spaces.push(sp); L.spaces.push(sp.id);
      }
    });
  }
  const lots = [];
  const nearestLink = (x, z, pred) => {
    let best = null, bd = Infinity;
    for (const L of links) {
      if (pred && !pred(L)) continue;
      if (x < L.bx0 - bd || x > L.bx1 + bd || z < L.bz0 - bd || z > L.bz1 + bd) continue;
      for (let i = 0; i + 1 < L.px.length; i++) {
        const [t, d] = projSeg(x, z, L.px[i], L.pz[i], L.px[i + 1], L.pz[i + 1]);
        if (d < bd) { const s = L.cum[i] + t * (L.cum[i + 1] - L.cum[i]); bd = d; best = { link: L.id, s: Math.max(L.t0 + 4, Math.min(L.end - 4, s)), d }; }
      }
    }
    return best;
  };
  const LOTCAP = { 'suburb-house': 600, 'suburb-apartment': 700, 'fl-commercial-strip': 900, 'fl-civic': 900, industrial: 500, 'fl-waterfront': 400, 'fl-resort': 500, park: 150, 'downtown-tower': 1200, 'downtown-midrise': 800, 'downtown-shopfront': 500, 'theatre-district': 600 };
  for (const d of M.districts) {
    const c = centroidOf(d.poly), lk = nearestLink(c[0], c[1], L => L.cls !== 'expressway' && !L.bridge && L.end - L.t0 > 20);
    if (lk) lots.push({ id: `lot-${d.id}`, name: `${d.name} car park`, district: d.id, zone: d.zone, link: lk.link, s: lk.s, x: c[0], z: c[1], capacity: LOTCAP[d.zone] || 400, trips: 0 });
  }
  // the theatres' garages, on the side streets across Broadway from their doors (the map's crossings)
  const garages = [['garage-midtown', 'Midtown Garage', 5.55, -75], ['garage-vanwezel', 'Van Wezel Garage', 107.55, -110], ['garage-morsani', 'Carol Morsani Garage', 209.55, -140], ['garage-curtain', 'Curtain Square Garage', -96.45, 140]];
  for (const [id, name, x, z] of garages) { const lk = nearestLink(x, z, L => L.cls !== 'expressway'); if (lk) lots.push({ id, name, district: 'dt-theatre-district', zone: 'theatre-district', link: lk.link, s: lk.s, x, z, capacity: 450, trips: 0, theatre: true }); }

  // ---- a spatial hash of the edges (for "which road am I on" and the player's ground height)
  const EH = 60, ehash = new Map();
  for (const e of edges) for (let i = 0; i + 1 < e.pts.length; i++) {
    const a = e.pts[i], b = e.pts[i + 1], r = carriageHalf(e.cls) + 4;
    const x0 = Math.floor((Math.min(a[0], b[0]) - r) / EH), x1 = Math.floor((Math.max(a[0], b[0]) + r) / EH), z0 = Math.floor((Math.min(a[1], b[1]) - r) / EH), z1 = Math.floor((Math.max(a[1], b[1]) + r) / EH);
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const k = x * 100003 + z; let l = ehash.get(k); if (!l) ehash.set(k, l = []); l.push(e.id * 4096 + i); }
  }
  const graph = { nodes, edges, links, moves, conns, spaces, lots, roads, districts, wet, zoneAt, nearestLink, ehash, EH, buildMs: 0 };
  graph.buildMs = performance.now() - t0;
  return graph;
}
function leaveDir(e, nodeId) {   // the unit direction an edge leaves a junction in (over its first ~20 m)
  const P = e.pts, atA = e.a === nodeId, i0 = atA ? 0 : P.length - 1, step = atA ? 1 : -1;
  let j = i0 + step, d = 0; while (j > 0 && j < P.length - 1 && Math.hypot(P[j][0] - P[i0][0], P[j][1] - P[i0][1]) < 20) j += step;
  const dx = P[j][0] - P[i0][0], dz = P[j][1] - P[i0][1]; d = Math.hypot(dx, dz) || 1; return [dx / d, dz / d];
}
function centroidOf(P) { let a = 0, cx = 0, cz = 0; for (let i = 0; i < P.length; i++) { const [x0, z0] = P[i], [x1, z1] = P[(i + 1) % P.length], k = x0 * z1 - x1 * z0; a += k; cx += (x0 + x1) * k; cz += (z0 + z1) * k; } return a ? [cx / (3 * a), cz / (3 * a)] : P[0]; }

// a lane connector: a cubic Bézier from the in-lane's stop line to the out-lane's start, sampled into a little polyline
const CN = 16;
function makeConn(id, n, mv, A, i, B, o, edges) {
  const lp = (L, s, lat) => { const out = {}; linkPos(L, s, lat, out); return out; };
  const p0 = lp(A, A.end, A.offs[i]), p3 = lp(B, B.t0, B.offs[o]);
  const d = Math.hypot(p3.x - p0.x, p3.z - p0.z);
  let k = d * 0.42; if (mv.turn === 'U') k = Math.max(6, Math.abs(A.offs[i]) * 2.2);
  const a = [Math.cos(p0.h), Math.sin(p0.h)], b = [Math.cos(p3.h), Math.sin(p3.h)];
  const P1 = [p0.x + a[0] * k, p0.z + a[1] * k], P2 = [p3.x - b[0] * k, p3.z - b[1] * k];
  const c = { id, node: n.id, move: mv.id, inLink: A.id, inLane: i, outLink: B.id, outLane: o, turn: mv.turn, list: [] };
  c.x = new Float32Array(CN + 1); c.z = new Float32Array(CN + 1); c.y = new Float32Array(CN + 1); c.cum = new Float32Array(CN + 1);
  const eA = edges[A.edge], eB = edges[B.edge], same = eA.road === eB.road && mv.turn === 'S';
  for (let j = 0; j <= CN; j++) {
    const t = j / CN, u = 1 - t;
    c.x[j] = u * u * u * p0.x + 3 * u * u * t * P1[0] + 3 * u * t * t * P2[0] + t * t * t * p3.x;
    c.z[j] = u * u * u * p0.z + 3 * u * u * t * P1[1] + 3 * u * t * t * P2[1] + t * t * t * p3.z;
    if (same) {   // along one road (through a junction or over an interchange): the road's own height profile
      const r = eA.road, sA = A.roadDir === 1 ? eA.s0 + A.end : eA.s1 - A.end, sB = B.roadDir === 1 ? eB.s0 + B.t0 : eB.s1 - B.t0, s = sA + (sB - sA) * t;
      const f = Math.max(0, Math.min(r.ys.length - 1.0001, s / r.ystep)), ii = Math.floor(f), tt = f - ii; c.y[j] = r.ys[ii] * (1 - tt) + r.ys[ii + 1] * tt;
    } else c.y[j] = p0.y + (p3.y - p0.y) * smooth(0, 1, t);
    if (j) c.cum[j] = c.cum[j - 1] + Math.hypot(c.x[j] - c.x[j - 1], c.z[j] - c.z[j - 1], c.y[j] - c.y[j - 1]);
  }
  c.len = c.cum[CN];
  // the speed round the curve (lateral 2.5 m/s²): from the tightest radius sampled
  let minR = 1e9;
  for (let j = 1; j < CN; j++) {
    const ax = c.x[j] - c.x[j - 1], az = c.z[j] - c.z[j - 1], bx = c.x[j + 1] - c.x[j], bz = c.z[j + 1] - c.z[j];
    const ang = Math.abs(Math.atan2(ax * bz - az * bx, ax * bx + az * bz)), seg = (Math.hypot(ax, az) + Math.hypot(bx, bz)) / 2;
    if (ang > 1e-4) minR = Math.min(minR, seg / ang);
  }
  c.vmax = Math.min(Math.max(A.speed, B.speed), Math.max(3.5, Math.sqrt(2.5 * minR)));
  return c;
}

// position on a link at arc length s, lateral offset lat (+ right of travel). Writes out.x, y, z, h (heading: atan2(dz, dx)).
export function linkPos(L, s, lat, out) {
  const cum = L.cum, n = cum.length;
  let lo = 0, hi = n - 1;
  if (s <= 0) { lo = 0; hi = 1; s = Math.max(s, -50); }
  else if (s >= cum[n - 1]) { lo = n - 2; hi = n - 1; }
  else while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= s) lo = m; else hi = m; }
  const seg = cum[hi] - cum[lo] || 1, t = (s - cum[lo]) / seg;
  const dx = (L.px[hi] - L.px[lo]) / seg, dz = (L.pz[hi] - L.pz[lo]) / seg;
  // the tangent blends between the vertices' tangents (curved roads without heading jumps)
  const tx = L.tx[lo] + (L.tx[hi] - L.tx[lo]) * t, tz = L.tz[lo] + (L.tz[hi] - L.tz[lo]) * t, tl = Math.hypot(tx, tz) || 1;
  const nx = -tz / tl, nz = tx / tl;
  out.x = L.px[lo] + dx * (s - cum[lo]) + nx * lat;
  out.z = L.pz[lo] + dz * (s - cum[lo]) + nz * lat;
  out.y = L.py[lo] + (L.py[hi] - L.py[lo]) * Math.max(0, Math.min(1, t));
  out.h = Math.atan2(tz, tx);
  out.slope = (L.py[hi] - L.py[lo]) / seg;
  return out;
}
function connPos(c, cs, out) {
  let j = 0; while (j < CN - 1 && c.cum[j + 1] < cs) j++;
  const seg = c.cum[j + 1] - c.cum[j] || 1, t = Math.max(0, Math.min(1, (cs - c.cum[j]) / seg));
  out.x = c.x[j] + (c.x[j + 1] - c.x[j]) * t; out.z = c.z[j] + (c.z[j + 1] - c.z[j]) * t; out.y = c.y[j] + (c.y[j + 1] - c.y[j]) * t;
  out.h = Math.atan2(c.z[j + 1] - c.z[j], c.x[j + 1] - c.x[j]);
  out.slope = (c.y[j + 1] - c.y[j]) / seg;
  return out;
}

// conflicts at a junction (worked out the first time a car asks): two connectors conflict if their paths come within
// 2.6 m of each other anywhere — crossing, merging into one lane, or a left turn across the oncoming lanes
function conflictsOf(G, n) {
  if (n.conflict) return n.conflict;
  const ids = n.conns, m = ids.length, C = new Map();
  for (const a of ids) C.set(a, new Set());
  for (let i = 0; i < m; i++) for (let j = i + 1; j < m; j++) {
    const A = G.conns[ids[i]], B = G.conns[ids[j]];
    if (A.inLink === B.inLink && A.inLane === B.inLane && A.outLink !== B.outLink) { C.get(A.id).add(B.id); C.get(B.id).add(A.id); continue; }   // one lane splitting: the box keeps them apart
    if (n.interchange && A.turn === 'S' && B.turn === 'S' && G.edges[G.links[A.inLink].edge].road !== G.edges[G.links[B.inLink].edge].road) continue;   // grade separated
    let hit = A.outLink === B.outLink && A.outLane === B.outLane;
    for (let p = 0; p <= CN && !hit; p++) for (let q = 0; q <= CN; q++) {
      const dx = A.x[p] - B.x[q], dz = A.z[p] - B.z[q];
      if (dx * dx + dz * dz < 2.6 * 2.6 && Math.abs(A.y[p] - B.y[q]) < 3) { hit = true; break; }
    }
    if (hit) { C.get(A.id).add(B.id); C.get(B.id).add(A.id); }
  }
  n.conflict = C;
  return C;
}
// the signal: which approach axis has green, and what colour an approach shows at time t (s)
export function signalState(n, t, axis) {   // → 0 red, 1 amber, 2 green
  if (n.control !== 'signal') return 2;
  let tc = ((t + n.offset) % n.cycle + n.cycle) % n.cycle;
  for (let i = 0; i < n.axes.length; i++) {
    const g = n.axes[i].green;
    if (tc < g) return i === axis ? 2 : 0;
    tc -= g; if (tc < n.amber) return i === axis ? 1 : 0;
    tc -= n.amber; if (tc < n.allred) return 0;
    tc -= n.allred;
  }
  return 0;
}

// =====================================================================================================================
// THE CARS: one pool, structure of arrays. mode: 0 free · 1 far (moves as a queue at flow speed) · 2 near (car-following,
// lane changes, junction rules) · 3 parked (kerb, drawn when near) · 4 into-a-lot (gone, counted in the lot)
// =====================================================================================================================
const MODE = { FREE: 0, FAR: 1, NEAR: 2, PARKED: 3 };
const HALF = TYPE_KEYS.map(k => TYPES[k].L / 2);
const PH = { DRIVE: 0, PULLIN: 2, PULLOUT: 3, BUMPED: 5 };
// the mix by zone: [saloon, hatchback, suv, pickup, van, taxi, bus, lorry]
const MIX = {
  downtown: [0.25, 0.17, 0.2, 0.03, 0.07, 0.2, 0.03, 0.05],
  suburb: [0.27, 0.2, 0.27, 0.12, 0.05, 0.01, 0.02, 0.06],
  industrial: [0.15, 0.08, 0.15, 0.2, 0.15, 0.0, 0.02, 0.25],
  express: [0.27, 0.15, 0.25, 0.12, 0.06, 0.02, 0.02, 0.11],
};
const IDM = { // by type: a (accel), b (comfortable braking), T (headway), s0 (standstill gap)
  saloon: [2.0, 2.6, 1.3, 2.0], hatchback: [2.1, 2.6, 1.25, 2.0], suv: [1.8, 2.4, 1.4, 2.0], pickup: [1.7, 2.3, 1.4, 2.2],
  van: [1.4, 2.2, 1.5, 2.2], taxi: [2.3, 2.8, 1.0, 1.8], bus: [1.0, 1.8, 1.8, 2.6], lorry: [0.9, 1.8, 1.8, 2.6],
};

export class Traffic {
  constructor(opts) {
    this.opts = opts;
    this.M = opts.map;
    this.seed = opts.seed ?? 1;
    this.G = opts.graph || buildRoadGraph(this.M);
    this.scene = opts.scene || null;
    this.camera = opts.camera || null;
    this.y0 = opts.y0 ?? 0;
    this.R = opts.nearRadius ?? 400;
    this.drawDist = opts.drawDist ?? 2600;
    this.detailDist = opts.detailDist ?? 150;
    this.shows = SHOWS;
    this.simT = 0;           // seconds simulated (the signals run off it)
    this.hour = 17.5; this.weekend = false;
    this.focus = { x: 0, z: 0 };
    this.freezeDemand = false;
    this.paused = false;
    const CAP = this.CAP = opts.capacity ?? 60000;
    this.mode = new Uint8Array(CAP); this.type = new Uint8Array(CAP); this.link = new Int32Array(CAP).fill(-1); this.lane = new Int8Array(CAP);
    this.s = new Float32Array(CAP); this.v = new Float32Array(CAP); this.acc = new Float32Array(CAP);
    this.conn = new Int32Array(CAP).fill(-1); this.cs = new Float32Array(CAP); this.move = new Int32Array(CAP).fill(-1);
    this.res = new Uint8Array(CAP); this.lat = new Float32Array(CAP); this.ghost = new Int8Array(CAP).fill(-1);
    this.trip = new Int32Array(CAP).fill(-1); this.phase = new Uint8Array(CAP); this.ptime = new Float32Array(CAP);
    this.space = new Int32Array(CAP).fill(-1); this.wait = new Float32Array(CAP); this.stopped = new Uint8Array(CAP);
    this.px = new Float32Array(CAP); this.py = new Float32Array(CAP); this.pz = new Float32Array(CAP); this.hd = new Float32Array(CAP);
    this.pitch = new Float32Array(CAP); this.paint = new Uint8Array(CAP); this.drv = new Float32Array(CAP); this.lc = new Float32Array(CAP);
    this.hop = new Float32Array(CAP); this.hopX = new Float32Array(CAP); this.hopZ = new Float32Array(CAP); this.hopY = new Float32Array(CAP); this.hopL = new Float32Array(CAP);
    this.ind = new Int8Array(CAP); this.spin = new Float32Array(CAP); this.age = new Float32Array(CAP); this.po = new Uint8Array(CAP); this.pconn = new Int32Array(CAP).fill(-1);
    this.free = []; for (let i = CAP - 1; i >= 0; i--) this.free.push(i);
    this.rand = rng(this.seed * 7919 + 1);
    this.nearLinks = []; this.activeConns = new Set();
    this.trips = []; this.tripQueue = []; this.statics = [];
    this.stats = { emergency: 0, spawned: 0, despawned: 0, conversions: 0, handoffFail: 0, arrivals: 0 };
    this.player = null;
    this.events = [];
    this.adjustCursor = 0; this.nearTimer = 0; this.nearDemandTimer = 0; this.adjustTimer = 0;
    this._p = { x: 0, y: 0, z: 0, h: 0, slope: 0 };
    this.lots = this.G.lots; this.spaces = this.G.spaces;
    for (const lot of this.lots) lot.count = 0;
    if (opts.render !== false && this.scene) this.initDraw(opts.envMap);
    this.sound = new CitySound(this);
  }

  // ---------------------------------------------------------------- time and demand
  setTime(date, o = {}) {
    if (typeof date === 'number') { this.hour = date; }
    else { this.hour = date.getHours() + date.getMinutes() / 60 + date.getSeconds() / 3600; this.weekend = date.getDay() === 0 || date.getDay() === 6; }
    if (o.weekend != null) this.weekend = o.weekend;
    if (o.snap) this.snap();
  }
  setShowTimes(shows) { this.shows = shows; }
  demandFor(L) { return demand(this.hour, this.weekend, L.zone, this.shows); }
  targetCount(L, lane) { const C = CLASSES[L.cls]; return C.density * (L.end - L.t0) / 1000 * this.demandFor(L); }
  get daylight() { const h = this.hour; return smooth(6.4, 7.4, h) * (1 - smooth(17.5, 18.5, h)); }
  get lightsOn() { return this.daylight < 0.55; }

  // ---------------------------------------------------------------- the pool
  alloc() { const i = this.free.pop(); if (i == null) return -1; this.stats.spawned++; return i; }
  release(c) {
    this.mode[c] = 0; this.link[c] = -1; this.conn[c] = -1; this.move[c] = -1; this.res[c] = 0; this.ghost[c] = -1; this.trip[c] = -1;
    this.space[c] = -1; this.phase[c] = 0; this.lat[c] = 0; this.hop[c] = 0; this.wait[c] = 0; this.ind[c] = 0;
    this.free.push(c); this.stats.despawned++;
  }
  pickType(L, r) {
    const mix = L.cls === 'expressway' ? MIX.express : DOWNTOWN.has(L.zone) ? MIX.downtown : L.zone === 'industrial' ? MIX.industrial : MIX.suburb;
    let u = r * mix.reduce((a, b) => a + b, 0);
    for (let i = 0; i < mix.length; i++) { u -= mix[i]; if (u <= 0) return i; }
    return 0;
  }
  initCar(c, L, lane, s, v, mode, r1, r2) {
    this.mode[c] = mode; this.link[c] = L.id; this.lane[c] = lane; this.s[c] = s; this.v[c] = v; this.conn[c] = -1;
    const ti = this.pickType(L, r1); this.type[c] = ti;
    const pal = paletteRGB[TYPES[TYPE_KEYS[ti]].colours]; this.paint[c] = Math.floor(r2 * 997) % pal.length;
    this.drv[c] = 0.9 + ((r1 * 7919) % 1) * 0.22; this.age[c] = 0; this.move[c] = -1; this.res[c] = 0; this.lat[c] = 0; this.ghost[c] = -1;
    this.phase[c] = 0; this.wait[c] = 0; this.stopped[c] = 0; this.lc[c] = r2 * 2; this.po[c] = 0; this.pconn[c] = -1;
  }
  halfLen(c) { return HALF[this.type[c]]; }

  // lane lists are front-first (descending s)
  insertLane(list, c) {
    const s = this.s[c]; let i = list.length;
    while (i > 0 && this.s[list[i - 1]] < s) i--;
    list.splice(i, 0, c);
  }
  removeFrom(list, c) { const i = list.indexOf(c); if (i >= 0) list.splice(i, 1); }

  // ---------------------------------------------------------------- filling the city to the demand at this hour
  snap() {
    const G = this.G;
    // empty everything: the lists on the graph, and the whole pool (a trip still out driving is kept, put back below)
    for (const L of G.links) { for (const l of L.lanes) l.length = 0; for (const l of L.ghosts) l.length = 0; L.parked.length = 0; L.near = false; }
    for (const cn of G.conns) cn.list.length = 0;
    for (const n of G.nodes) n.box.length = 0;
    for (const sp of G.spaces) { sp.car = -1; if (sp.occ !== 2) sp.occ = 0; }
    for (let c = 0; c < this.CAP; c++) {
      if (!this.mode[c]) continue;
      const tr = this.trip[c] >= 0 ? this.trips[this.trip[c]] : null;
      if (tr && tr.state === 'driving' && this.link[c] >= 0 && this.mode[c] !== MODE.PARKED) continue;
      this.trip[c] = -1; this.release(c);
    }
    this.nearLinks.length = 0; this.activeConns.clear();
    const hourSlot = Math.floor(this.hour * 4);
    for (const L of G.links) {
      const target = this.targetCount(L) * L.n, r = rng(hash32(this.seed, L.id, hourSlot, this.weekend ? 1 : 0));
      let n = Math.floor(target) + (r() < target % 1 ? 1 : 0);
      const span = L.end - L.t0; if (span < 10) continue;
      for (let k = 0; k < n; k++) {
        const lane = Math.floor(r() * L.n), s = L.t0 + r() * span, list = L.lanes[lane];
        if (list.some(o => Math.abs(this.s[o] - s) < 11)) continue;
        const c = this.alloc(); if (c < 0) break;
        this.initCar(c, L, lane, s, this.flowSpeed(L), MODE.FAR, r(), r());
        this.insertLane(list, c);
      }
    }
    // the trip cars still out driving go back in their lanes
    for (const tr of this.trips) if (tr.car >= 0 && this.mode[tr.car] && this.link[tr.car] >= 0 && tr.state === 'driving') { const c = tr.car, L = G.links[this.link[c]]; this.mode[c] = MODE.FAR; this.conn[c] = -1; this.res[c] = 0; this.insertLane(L.lanes[this.lane[c]], c); }
    this.updateNear(true);
  }
  linkCount(L) { let n = 0; for (const l of L.lanes) n += l.length; return n; }
  flowSpeed(L) { const d = this.demandFor(L); return L.speed * Math.max(0.45, 1 - 0.38 * d * d); }

  // ---------------------------------------------------------------- the near zone
  linkDist(L, x, z) {
    const R = this.R + 200;
    if (x < L.bx0 - R || x > L.bx1 + R || z < L.bz0 - R || z > L.bz1 + R) return Infinity;
    let d = Infinity; for (let i = 0; i + 1 < L.px.length; i++) d = Math.min(d, projSeg(x, z, L.px[i], L.pz[i], L.px[i + 1], L.pz[i + 1])[1]);
    return d;
  }
  updateNear(force) {
    const G = this.G, fx = this.focus.x, fz = this.focus.z, R = this.R, out = [];
    for (const L of G.links) {
      const d = this.linkDist(L, fx, fz);
      const want = L.near ? d < R + 90 : d < R;
      if (want && !L.near) this.makeNear(L);
      else if (!want && L.near) this.makeFar(L);
      if (L.near) out.push(L);
    }
    this.nearLinks = out;
  }
  makeNear(L) {
    L.near = true;
    for (const list of L.lanes) for (const c of list) if (this.mode[c] === MODE.FAR) { this.mode[c] = MODE.NEAR; this.move[c] = -1; this.res[c] = 0; this.hop[c] = 0; this.stats.conversions++; }
    // the kerb: who is parked here at this hour (spaces taken by trips are kept)
    const occ = this.parkOccupancy(L), slot = Math.floor(this.hour * 2);
    for (const si of L.spaces) {
      const sp = this.G.spaces[si];
      if (sp.occ === 0 && hrand(this.seed, sp.id, slot) < occ) sp.occ = 1;
      if (sp.occ && sp.car < 0) this.spawnParked(sp);
    }
  }
  makeFar(L) {
    L.near = false;
    for (let lane = 0; lane < L.n; lane++) {
      const list = L.lanes[lane];
      for (let i = list.length - 1; i >= 0; i--) {
        const c = list[i];
        if (this.mode[c] !== MODE.NEAR) continue;
        if (this.phase[c] === PH.PULLIN || this.phase[c] === PH.PULLOUT) { this.finishParkMove(c); continue; }
        this.toFar(c);
      }
      L.ghosts[lane].length = 0;
    }
    for (const c of L.parked) { const sp = this.G.spaces[this.space[c]]; if (sp) sp.car = -1; this.mode[c] = 0; this.release(c); }
    L.parked.length = 0;
  }
  toFar(c) {
    if (this.res[c] && this.move[c] >= 0) { const n = this.G.nodes[this.G.moves[this.move[c]].node]; const i = n.box.findIndex(b => b.car === c); if (i >= 0) n.box.splice(i, 1); }
    if (this.ghost[c] >= 0) { this.removeFrom(this.G.links[this.link[c]].ghosts[this.ghost[c]], c); this.ghost[c] = -1; }
    this.mode[c] = MODE.FAR; this.res[c] = 0; this.lat[c] = 0; this.phase[c] = 0; this.stats.conversions++;
  }
  parkOccupancy(L) {   // the share of a link's kerb spaces taken at this hour
    const h = this.hour, dt = DOWNTOWN.has(L.zone);
    let o = dt ? 0.35 + 0.45 * smooth(6.5, 9, h) * (1 - smooth(17.5, 20, h)) + 0.3 * theatreBumpShape(h) : 0.3;
    if (L.zone === 'theatre-district') o += 0.15 * smooth(18, 19.5, h) * (1 - smooth(23, 24, h));
    return Math.min(0.92, o);
  }
  spawnParked(sp) {
    const c = this.alloc(); if (c < 0) return;
    const L = this.G.links[sp.link], r = rng(hash32(this.seed, sp.id, 31));
    this.initCar(c, L, sp.side > 0 ? L.n - 1 : 0, sp.s, 0, MODE.PARKED, r(), r());
    if (TYPE_KEYS[this.type[c]] === 'bus' || TYPE_KEYS[this.type[c]] === 'lorry') this.type[c] = 0;
    if (sp.trip >= 0) { const tr = this.trips[sp.trip]; if (tr) { this.type[c] = tr.typeIndex; this.paint[c] = tr.paint; tr.car = c; } this.trip[c] = sp.trip; }
    this.space[c] = sp.id; sp.car = c; L.parked.push(c);
    linkPos(L, sp.s, sp.off, this._p); this.px[c] = this._p.x; this.pz[c] = this._p.z; this.py[c] = this._p.y; this.hd[c] = this._p.h; this.pitch[c] = 0;
  }

  // ---------------------------------------------------------------- the frame
  update(dt, o = {}) {
    if (this.busy) return;   // the checks are using the road graph
    if (o.focus) { this.focus.x = o.focus.x; this.focus.z = o.focus.z; }
    if (o.camera) this.camera = o.camera;
    if (o.date) this.setTime(o.date);
    const t0 = performance.now();
    if (!this.paused && dt > 0) {
      dt = Math.min(dt, 0.25);
      const steps = Math.max(1, Math.ceil(dt / 0.05)), h = dt / steps;
      for (let k = 0; k < steps; k++) this.step(h);
      if (o.advanceClock) { this.hour = (this.hour + dt * (o.clockScale || 1) / 3600) % 24; }
    }
    const t1 = performance.now();
    if (this.player) this.player.update(dt, o.input || null);
    if (this.draw && o.render !== false) this.render();
    this.updateStreetSignals();
    this.sound.update(dt);
    this.lastMs = { sim: t1 - t0, total: performance.now() - t0 };
  }
  step(dt) {
    const G = this.G;
    this.simT += dt; this._guard = 0;
    // near zone membership (every half second, or when the focus jumps)
    this.nearTimer -= dt;
    if (this.nearTimer <= 0) { this.nearTimer = 0.5; this.updateNear(false); }
    this.stepFar(dt);
    this.stepNear(dt);
    this.stepTrips(dt);
    // demand: far links are topped up or thinned a slice at a time (sources and sinks: driveways and car parks)
    if (!this.freezeDemand) {
      this.adjustTimer -= dt;
      if (this.adjustTimer <= 0) { this.adjustTimer = 0.25; this.adjustFar(Math.ceil(G.links.length / 24)); }
      this.nearDemandTimer -= dt;
      if (this.nearDemandTimer <= 0) { this.nearDemandTimer = 1.0; this.adjustNear(); }
    }
  }

  // ---------------------------------------------------------------- THE FAR LAYER: queues at flow speed
  stepFar(dt) {
    const G = this.G;
    for (const L of G.links) {
      if (L.near) continue;
      const v = this.flowSpeed(L);
      for (let lane = 0; lane < L.n; lane++) {
        const list = L.lanes[lane];
        for (let i = 0; i < list.length; i++) {
          const c = list[i];
          if (++this._guard > 4e6) throw new Error(`far loop: link ${L.id} lane ${lane} i ${i} len ${list.length} car ${c} s ${this.s[c]} trip ${this.trip[c]}`);
          if (this.mode[c] !== MODE.FAR) continue;
          let s = this.s[c] + v * dt;
          if (this.hop[c] > 0) this.hop[c] = Math.max(0, this.hop[c] - v * dt);
          if (i > 0) { const a = list[i - 1], lim = this.s[a] - (this.halfLen(a) + this.halfLen(c) + 2.5); if (s > lim) s = Math.max(this.s[c], lim); }
          this.v[c] = (s - this.s[c]) / dt;
          this.s[c] = s;
          // a trip that ends on this link
          if (this.trip[c] >= 0) { const tr = this.trips[this.trip[c]]; if (tr.destLink === L.id && s >= tr.destS) { this.arriveFar(c, tr); i--; continue; } }
          if (i === 0 && s >= L.end) {
            // the junction: wait for green; then hop to the next link (a short glide across the box)
            const n = G.nodes[L.to];
            if (n.control === 'signal' && signalState(n, this.simT, L.appr.axis) !== 2) { this.s[c] = L.end; this.v[c] = 0; continue; }
            if (this.transferFar(c, L, list)) i--;
            else { this.s[c] = L.end; this.v[c] = 0; }
          }
        }
      }
    }
  }
  chooseMove(c, L) {   // the next movement: a trip follows its route; anyone else picks by weights
    if (!L.moves.length) return -1;
    if (this.trip[c] >= 0) {
      const tr = this.trips[this.trip[c]], nxt = tr.route[tr.leg + 1];
      if (nxt != null) { const m = L.moves.find(mi => this.G.moves[mi].outLink === nxt); if (m != null) return m; }
    }
    let tot = 0; const w = this._w || (this._w = new Float32Array(16));
    const moves = L.moves;
    for (let i = 0; i < moves.length; i++) {
      const mv = this.G.moves[moves[i]], B = this.G.links[mv.outLink];
      let x = mv.turn === 'S' ? 6 : mv.turn === 'U' ? 0.05 : 1.6;
      if (B.rank >= L.rank) x *= 1.4;
      if (B.near) { const r = this.linkCount(B) / (this.targetCount(B) * B.n + 1); if (r > 1.5) x *= 0.12; else if (r > 1) x *= 0.45; }   // drivers avoid a jammed street
      if (this.G.nodes[B.to].degree === 1 && !this.G.nodes[B.to].edge) x *= 0.15;
      w[i] = x; tot += x;
    }
    let u = hrand(c, this.seed, Math.floor(this.simT * 10), L.id) * tot;
    for (let i = 0; i < moves.length; i++) { u -= w[i]; if (u <= 0) return moves[i]; }
    return moves[moves.length - 1];
  }
  transferFar(c, L, list) {
    const G = this.G, m = this.chooseMove(c, L); if (m < 0) return false;
    const mv = G.moves[m], cid = mv.fromLane[this.lane[c]] >= 0 ? mv.fromLane[this.lane[c]] : mv.conns[0], cn = G.conns[cid], B = G.links[mv.outLink];
    const tl = B.lanes[cn.outLane], tail = tl.length ? tl[tl.length - 1] : -1;
    if (tail >= 0 && this.s[tail] - this.halfLen(tail) < B.t0 + this.halfLen(c) * 2 + 3) return false;
    if (B.near) {   // into the near zone: the car must fit there, and the near link must not be over its share already
      if (tail >= 0 && this.s[tail] - B.t0 < 14) return false;
      if (this.trip[c] < 0 && this.linkCount(B) >= Math.ceil(this.targetCount(B) * B.n * 1.2) + 1) return false;
      if (G.nodes[B.from].box.some(b => G.conns[b.conn].outLink === B.id)) return false;   // room promised to a car in the junction
    }
    list.splice(list.indexOf(c), 1);
    const over = Math.max(0, this.s[c] - L.end);
    linkPos(L, L.end, L.offs[this.lane[c]], this._p); this.hopX[c] = this._p.x; this.hopZ[c] = this._p.z; this.hopY[c] = this._p.y;
    this.hop[c] = this.hopL[c] = cn.len; this.s[c] = B.t0 + Math.min(over, 2); this.link[c] = B.id; this.lane[c] = cn.outLane;
    if (this.trip[c] >= 0) this.trips[this.trip[c]].leg++;
    tl.push(c);
    if (B.near) { this.mode[c] = MODE.NEAR; this.move[c] = -1; this.res[c] = 0; this.hop[c] = 0; this.v[c] = Math.min(this.v[c], cn.vmax); this.stats.conversions++; }
    return true;
  }
  adjustFar(nLinks) {
    const G = this.G, N = G.links.length;
    for (let k = 0; k < nLinks; k++) {
      const L = G.links[this.adjustCursor = (this.adjustCursor + 1) % N];
      if (L.near) continue;
      this.adjustLink(L, false);
    }
  }
  adjustLink(L, near) {
    const target = this.targetCount(L) * L.n, span = L.end - L.t0; if (span < 20) return;
    let have = 0; for (const l of L.lanes) for (const c of l) if (this.trip[c] < 0) have++;
    const r = this.rand;
    if (have < Math.floor(target)) {
      for (let tries = 0; tries < 3; tries++) {
        const lane = Math.floor(r() * L.n), s = L.t0 + 6 + r() * (span - 12), list = L.lanes[lane];
        if (near) { linkPos(L, s, L.offs[lane], this._p); if (Math.hypot(this._p.x - this.focus.x, this._p.z - this.focus.z) < 160 || this.inView(this._p.x, this._p.y, this._p.z, 6)) continue; }
        if (list.some(o => Math.abs(this.s[o] - s) < (near ? 24 : 12))) continue;
        if (near && L.ghosts[lane].some(o => Math.abs(this.s[o] - s) < 24)) continue;
        const c = this.alloc(); if (c < 0) return;
        this.initCar(c, L, lane, s, near ? this.flowSpeed(L) * 0.7 : this.flowSpeed(L), near ? MODE.NEAR : MODE.FAR, r(), r());
        this.insertLane(list, c);
        return;
      }
    } else if (have > Math.ceil(target * (near ? 1.1 : 1))) {
      const lane = Math.floor(r() * L.n), list = L.lanes[lane];
      for (let i = list.length - 1; i >= 0; i--) {
        const c = list[i]; if (this.trip[c] >= 0 || this.res[c] || this.ghost[c] >= 0 || this.phase[c]) continue;
        if (near) { if (Math.hypot(this.px[c] - this.focus.x, this.pz[c] - this.focus.z) < 180 || this.inView(this.px[c], this.py[c], this.pz[c], 6)) continue; }
        list.splice(i, 1); this.release(c); return;
      }
    }
  }
  adjustNear() {   // the near zone follows the curve too, but out of sight: cars join or leave beyond 160 m or behind you
    for (const L of this.nearLinks) this.adjustLink(L, true);
    // parked cars pull out (and kerb spaces fill) slowly, by the hour's occupancy
    for (const L of this.nearLinks) {
      if (!L.parked.length || this.rand() > 0.08) continue;
      const c = L.parked[Math.floor(this.rand() * L.parked.length)];
      if (this.trip[c] >= 0 || this.phase[c]) continue;
      if (this.rand() > this.parkOccupancy(L)) this.startPullOut(c);
    }
  }
  inView(x, y, z, r) {
    const cam = this.camera; if (!cam) return false;
    if (!this._frus) { this._frus = new THREE.Frustum(); this._pv = new THREE.Matrix4(); this._sph = new THREE.Sphere(); this._frusAt = -1; }
    if (this._frusAt !== this.simT) { cam.updateMatrixWorld(); this._pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this._frus.setFromProjectionMatrix(this._pv); this._frusAt = this.simT; }
    this._sph.center.set(x, y, z); this._sph.radius = r; return this._frus.intersectsSphere(this._sph);
  }

  // ---------------------------------------------------------------- THE NEAR LAYER: car following (IDM), lanes, junctions
  stepNear(dt) {
    const G = this.G;
    // cars on connectors first (they lead the queues behind them)
    for (const cid of this.activeConns) {
      const cn = G.conns[cid], list = cn.list;
      for (let i = 0; i < list.length; i++) {
        const c = list[i];
        if (++this._guard > 4e6) throw new Error(`conn loop ${cid} i ${i} len ${list.length} car ${c}`);
        const B = G.links[cn.outLink];
        let gap = 1e9, vl = 0;
        if (i > 0) { const a = list[i - 1]; gap = this.cs[a] - this.cs[c] - this.halfLen(a) - this.halfLen(c); vl = this.v[a]; }
        else { const tl = B.lanes[cn.outLane]; if (tl.length) { const a = tl[tl.length - 1]; gap = (cn.len - this.cs[c]) + (this.s[a] - B.t0) - this.halfLen(a) - this.halfLen(c); vl = this.v[a]; } }
        this.corridor(c); if (this._cg < gap) { gap = this._cg; vl = this._cv; }
        const v0 = cn.vmax * this.drv[c];
        const a = this.idm(c, v0, gap, vl);
        this.integrate(c, a, dt, gap);
        this.cs[c] += this.v[c] * dt;
        if (this.cs[c] >= cn.len) {   // off the connector onto the next link
          list.splice(i, 1); i--;
          const n = G.nodes[cn.node], bi = n.box.findIndex(b => b.car === c); if (bi >= 0) n.box.splice(bi, 1);
          this.res[c] = 0; this.conn[c] = -1; this.move[c] = -1; this.stopped[c] = 0; this.pconn[c] = cid;
          this.link[c] = B.id; this.lane[c] = cn.outLane; this.s[c] = B.t0 + (this.cs[c] - cn.len);
          if (this.trip[c] >= 0) this.trips[this.trip[c]].leg++;
          this.insertLane(B.lanes[cn.outLane], c);
          if (!B.near) this.toFar(c);
        }
      }
      if (!list.length) this.activeConns.delete(cid);
    }
    for (const L of this.nearLinks) {
      for (let lane = 0; lane < L.n; lane++) {
        const list = L.lanes[lane];
        for (let i = 0; i < list.length; i++) {
          const c = list[i];
          if (++this._guard > 4e6) throw new Error(`near loop: link ${L.id} lane ${lane} i ${i} len ${list.length} car ${c} (its link ${this.link[c]} lane ${this.lane[c]} mode ${this.mode[c]} conn ${this.conn[c]} trip ${this.trip[c]} age ${this.age[c]}) s ${this.s[c]} lat ${this.lat[c]} ghost ${this.ghost[c]} phase ${this.phase[c]}`);
          if (this.mode[c] !== MODE.NEAR) continue;
          if (this.stepCarOnLink(c, L, lane, list, i, dt)) i--;
        }
      }
      // parking manoeuvres (cars half out of their lane)
      for (let k = L.parked.length - 1; k >= 0; k--) { const c = L.parked[k]; if (this.phase[c] === PH.PULLOUT) this.stepPullOut(c, L, dt); }
    }
  }
  idm(c, v0, gap, vl) {
    const p = IDM[TYPE_KEYS[this.type[c]]], v = this.v[c], a = p[0], b = p[1], T = p[2] / this.drv[c], s0 = p[3];
    let acc = a * (1 - Math.pow(v / Math.max(0.5, v0), 4));
    if (gap < 1e8) { const ss = s0 + Math.max(0, v * T + v * (v - vl) / (2 * Math.sqrt(a * b))); acc -= a * (ss / Math.max(0.2, gap)) ** 2; }
    return Math.max(-9, Math.min(a, acc));
  }
  integrate(c, a, dt, gap) {
    let v = this.v[c] + a * dt;
    if (v < 0) v = 0;
    // the hard floor: never closer than half a metre to whatever is ahead (counted, should be rare)
    if (gap < 1e8 && v * dt > gap - 0.5) { v = Math.max(0, (gap - 0.5) / dt); if (a > -8.9) this.stats.emergency++; }
    this.acc[c] = (v - this.v[c]) / dt; this.v[c] = v;
    this.wait[c] = v < 0.3 ? this.wait[c] + dt : 0;
  }
  // the player's car and abandoned cars: obstacles in a car's path (a corridor ahead of it)
  corridor(c) {
    this._cg = 1e9; this._cv = 0;
    const P = this.player; let obs = this.statics;
    if (!(P && P.active) && !obs.length) return;
    const hx = Math.cos(this.hd[c]), hz = Math.sin(this.hd[c]), half = this.halfLen(c), w = TYPES[TYPE_KEYS[this.type[c]]].W / 2;
    const test = (x, z, L2, W2, vx, vz) => {
      const dx = x - this.px[c], dz = z - this.pz[c]; if (dx * dx + dz * dz > 70 * 70) return;
      const ax = dx * hx + dz * hz, lz = -dx * hz + dz * hx;
      if (ax > 0 && Math.abs(lz) < w + W2 + 0.4) { const g = ax - half - L2; if (g < this._cg) { this._cg = g; this._cv = Math.max(0, vx * hx + vz * hz); } }
    };
    if (P && P.active) test(P.x, P.z, P.t.L / 2, P.t.W / 2, P.vx, P.vz);
    for (const s of obs) test(s.x, s.z, s.L / 2, s.W / 2, 0, 0);
  }
  stepCarOnLink(c, L, lane, list, i, dt) {
    const G = this.G, half = this.halfLen(c);
    // lane change in progress: the lateral offset eases to zero; the old lane keeps a ghost until it is mostly across
    if (this.lat[c] !== 0 && this.phase[c] === PH.DRIVE) {
      if (this.po[c] && Math.abs(this.lat[c]) < 0.9) this.po[c] = 0;
      const d = Math.min(Math.abs(this.lat[c]), (this.po[c] ? 1.6 : 0.9 + 0.08 * this.v[c]) * dt);
      this.lat[c] -= Math.sign(this.lat[c]) * d;
      if (Math.abs(this.lat[c]) < 0.02) this.lat[c] = 0;
      if (this.ghost[c] >= 0 && Math.abs(this.lat[c]) < 0.9) { this.removeFrom(L.ghosts[this.ghost[c]], c); this.ghost[c] = -1; }
    }
    if (this.phase[c] === PH.PULLIN) return this.stepPullIn(c, L, lane, list, i, dt);
    if (this.phase[c] === PH.BUMPED) { this.ptime[c] -= dt; this.v[c] = 0; if (this.ptime[c] <= 0) this.phase[c] = PH.DRIVE; return false; }
    // plan the junction movement
    if (this.move[c] < 0) this.move[c] = this.chooseMove(c, L);
    const mv = this.move[c] >= 0 ? G.moves[this.move[c]] : null;
    const dEnd = L.end - this.s[c];
    // lanes: the movement wants certain lanes; get into one in good time (or change the plan if it is too late)
    const toPark = this.trip[c] >= 0 && this.trips[this.trip[c]].destLink === L.id;
    if (mv && mv.fromLane[lane] < 0 && !this.res[c] && !toPark) {
      if (dEnd < 22 && this.v[c] < 12) { const alt = L.laneMoves[lane]; if (alt.length) { this.move[c] = alt[Math.floor(hrand(c, this.simT * 3) * alt.length)]; } }
      else this.tryLaneChange(c, L, lane, list, i, this.wantLane(mv, lane, L), true);
    } else if (!this.res[c] && dEnd > 70 && this.ghost[c] < 0 && this.lat[c] === 0) {
      this.lc[c] -= dt;
      if (this.lc[c] <= 0) { this.lc[c] = 1.5 + hrand(c, 5, this.simT) * 2; this.discretionary(c, L, lane, list, i, mv); }
    }
    if (this.lane[c] !== lane) return true;   // it moved to another list
    // trips: the space to park in on this link
    let stopAt = 1e9;
    if (this.trip[c] >= 0) {
      const tr = this.trips[this.trip[c]];
      if (tr.destLink === L.id) {
        const want = tr.space >= 0 ? (G.spaces[tr.space].side > 0 ? L.n - 1 : 0) : L.n - 1;
        if (lane !== want) this.tryLaneChange(c, L, lane, list, i, want, true);
        if (this.lane[c] !== lane) return true;
        stopAt = tr.destS - 0.9 - this.s[c];
        if (stopAt < -1.5) { this.reroute(c, L, tr); stopAt = 1e9; }
        if (lane === want && stopAt < 1.2 && this.v[c] < 0.6) { this.startPullIn(c, L, tr); return false; }
      }
    }
    // the gap to whatever is ahead
    let gap = 1e9, vl = 0;
    if (i > 0) { const a = list[i - 1]; gap = this.s[a] - this.s[c] - this.halfLen(a) - half; vl = this.v[a]; }
    const gh = L.ghosts[lane];
    for (let k = 0; k < gh.length; k++) { const a = gh[k]; if (a === c) continue; const g = this.s[a] - this.s[c] - this.halfLen(a) - half; if (g > -half && g < gap) { gap = g; vl = this.v[a]; } }
    let v0 = this.po[c] ? 0.6 : L.speed * this.drv[c];   // pulling out from the kerb: creep until clear of the car in front
    if (i === 0 && mv) {
      const n = G.nodes[L.to], cid = mv.fromLane[lane] >= 0 ? mv.fromLane[lane] : mv.conns[0], cn = G.conns[cid];
      // slow for the turn: the speed you can still brake to at 1.6 m/s² by the stop line
      v0 = Math.min(v0, Math.sqrt(cn.vmax * cn.vmax + 2 * 1.6 * Math.max(0, dEnd - 2)));
      if (n.control === 'allstop' || (n.control === 'priority' && !L.appr.major)) { if (dEnd < 2.5 && this.v[c] < 0.4) this.stopped[c] = 1; }
      // a long wait at the line (a jam beyond the junction): try another way out; long after that, leave (a driveway)
      if (!this.res[c] && this.wait[c] > 40 && dEnd < 4) {
        const alt = L.laneMoves[lane].filter(m => m !== this.move[c]);
        if (alt.length) {
          const m = alt[Math.floor(hrand(c, this.simT) * alt.length)]; this.move[c] = m; this.wait[c] = 20;
          if (this.trip[c] >= 0) { const tr = this.trips[this.trip[c]], r = this.route(G.moves[m].outLink, tr.destLink); if (r) { tr.route = [L.id, ...r]; tr.leg = 0; } }
          return false;
        }
      }
      if (this.wait[c] > 120 && this.trip[c] < 0 && Math.hypot(this.px[c] - this.focus.x, this.pz[c] - this.focus.z) > 150 && !this.inView(this.px[c], this.py[c], this.pz[c], 6)) {
        list.splice(i, 1); if (this.ghost[c] >= 0) this.removeFrom(L.ghosts[this.ghost[c]], c); this.release(c); this.stats.jamLeaves = (this.stats.jamLeaves || 0) + 1; return true;
      }
      const reqDist = Math.max(14, this.v[c] * this.v[c] / (2 * 2.2) + 6);
      if (!this.res[c] && dEnd < reqDist) this.tryReserve(c, n, cn, dEnd);
      else if (this.res[c] && n.control === 'signal') {   // a light turning red: stop if it can still be done comfortably
        const st = signalState(n, this.simT, L.appr.axis);
        if (st === 0 || (st === 1 && dEnd > this.v[c] * this.v[c] / (2 * 3.2) + 2)) {
          if (dEnd > this.v[c] * this.v[c] / (2 * 4.5) + 1) { const bi = n.box.findIndex(b => b.car === c); if (bi >= 0) n.box.splice(bi, 1); this.res[c] = 0; }
        }
      }
      if (!this.res[c]) { const g = dEnd - half - 0.3; if (g < gap) { gap = g; vl = 0; } }
      else {   // reserved: look through the junction at the queue beyond
        let g2 = 1e9, v2 = 0;
        if (cn.list.length) { const a = cn.list[cn.list.length - 1]; g2 = dEnd + this.cs[a] - this.halfLen(a) - half; v2 = this.v[a]; }
        else { const B = G.links[cn.outLink], tl = B.lanes[cn.outLane]; if (tl.length) { const a = tl[tl.length - 1]; g2 = dEnd + cn.len + (this.s[a] - B.t0) - this.halfLen(a) - half; v2 = this.v[a]; } }
        if (g2 < gap) { gap = g2; vl = v2; }
      }
    }
    if (stopAt < 1e8) { const g = stopAt + IDM[TYPE_KEYS[this.type[c]]][3] + 0.1; if (g < gap) { gap = Math.max(0, g); vl = 0; } }   // stop AT the space (the model keeps s0 back from an obstacle)
    this.corridor(c); if (this._cg < gap) { gap = this._cg; vl = this._cv; this.honk(c); }
    const a = this.idm(c, v0, gap, vl);
    this.integrate(c, a, dt, gap);
    this.s[c] += this.v[c] * dt;
    this.age[c] += dt;
    // indicators: a turn ahead, or a lane change
    this.ind[c] = this.lat[c] > 0.05 ? -1 : this.lat[c] < -0.05 ? 1 : (mv && dEnd < 45 && (mv.turn === 'L' || mv.turn === 'R')) ? (mv.turn === 'L' ? -1 : 1) : 0;
    if (i === 0 && this.s[c] >= L.end) {
      if (!this.res[c]) { this.s[c] = L.end; this.v[c] = 0; return false; }
      const cid = mv.fromLane[lane] >= 0 ? mv.fromLane[lane] : mv.conns[0], cn = G.conns[cid];
      list.splice(i, 1);
      if (this.ghost[c] >= 0) { this.removeFrom(L.ghosts[this.ghost[c]], c); this.ghost[c] = -1; }
      this.lat[c] = 0;
      this.conn[c] = cid; this.cs[c] = this.s[c] - L.end; cn.list.push(c); this.activeConns.add(cid);
      return true;
    }
    return false;
  }
  wantLane(mv, lane, L) { let best = -1, bd = 99; for (let k = 0; k < L.n; k++) if (mv.fromLane[k] >= 0 && Math.abs(k - lane) < bd) { bd = Math.abs(k - lane); best = k; } return best < 0 ? lane : best; }
  discretionary(c, L, lane, list, i, mv) {
    if (i === 0 || L.n < 2) return;
    const a = list[i - 1], gapA = this.s[a] - this.s[c];
    if (gapA > 45 || this.v[a] > 0.85 * L.speed * this.drv[c]) return;
    for (const d of [1, -1]) {
      const tl = lane + d; if (tl < 0 || tl >= L.n) continue;
      if (mv && mv.fromLane[tl] < 0 && L.end - this.s[c] < 160) continue;
      const other = L.lanes[tl]; let ahead = 1e9; for (const o of other) if (this.s[o] > this.s[c]) ahead = Math.min(ahead, this.s[o] - this.s[c]);
      if (ahead > gapA + 15) { this.tryLaneChange(c, L, lane, list, i, tl, false); return; }
    }
  }
  tryLaneChange(c, L, lane, list, i, target, mandatory) {
    if (target === lane || this.ghost[c] >= 0 || this.lat[c] !== 0) return false;
    const tl = target > lane ? lane + 1 : lane - 1, other = L.lanes[tl], half = this.halfLen(c), v = this.v[c], s = this.s[c];
    if (L.end - s < half + 6 && this.res[c]) return false;
    // the gaps in the lane we are moving into (and its ghosts)
    const check = (o) => {
      const d = this.s[o] - s, ho = this.halfLen(o);
      if (d >= 0) return d - ho - half >= Math.max(3, v * 0.55);                                 // the one ahead
      return -d - ho - half >= Math.max(mandatory ? 3.5 : 5, this.v[o] * 0.9 + (this.v[o] - v) * 1.4);   // the one behind
    };
    for (const o of other) if (!check(o)) return false;
    for (const o of L.ghosts[tl]) if (o !== c && !check(o)) return false;
    // the player's car or an abandoned car beside us?
    if (this.player && this.player.active) { linkPos(L, s, L.offs[tl], this._p); if (Math.hypot(this._p.x - this.player.x, this._p.z - this.player.z) < half + this.player.t.L / 2 + 3) return false; }
    list.splice(i, 1);
    L.ghosts[lane].push(c); this.ghost[c] = lane;
    this.lat[c] += L.offs[lane] - L.offs[tl];
    this.lane[c] = tl; this.insertLane(other, c);
    return true;
  }
  tryReserve(c, n, cn, dEnd, dry) {   // → true, or why not (a word, for debugging: T.whyStopped(c))
    const G = this.G, L = G.links[cn.inLink];
    // the light
    if (n.control === 'signal') {
      const st = signalState(n, this.simT, L.appr.axis);
      if (st === 0) return 'red';
      if (st === 1 && dEnd > this.v[c] * this.v[c] / (2 * 3.2) + 2) return 'amber';
    }
    if ((n.control === 'allstop' || (n.control === 'priority' && !L.appr.major)) && !this.stopped[c]) return 'stop sign';
    const C = conflictsOf(G, n), mine = C.get(cn.id), mv = G.moves[cn.move];
    for (const b of n.box) if (b.conn !== cn.id && mine.has(b.conn)) return 'box ' + b.car;
    // give way: to cars of higher rank coming on a conflicting path that would arrive within ~4.5 s
    for (const oid of mine) {
      const o = G.conns[oid], om = G.moves[o.move]; if (om.rank <= mv.rank || o.inLink === cn.inLink) continue;
      if (n.control === 'signal') { const A2 = G.links[o.inLink]; if (signalState(n, this.simT, A2.appr.axis) === 0) continue; }
      const A2 = G.links[o.inLink], ol = A2.lanes[o.inLane]; if (!ol.length) continue;
      const lead = ol[0]; if (this.res[lead] || (this.move[lead] >= 0 && this.move[lead] !== o.move)) continue;
      if (this.mode[lead] !== MODE.NEAR) continue;
      const d2 = A2.end - this.s[lead]; if (d2 < 90 && d2 / Math.max(this.v[lead], 0.5) < 4.5) return 'give way ' + lead;
    }
    // room on the far side for us (and whoever else is already heading into that lane)
    const B = G.links[cn.outLink], tl = B.lanes[cn.outLane];
    let need = this.halfLen(c) * 2 + 2.5; for (const b of n.box) { const bc = G.conns[b.conn]; if (bc.outLink === B.id && bc.outLane === cn.outLane) need += this.halfLen(b.car) * 2 + 2.5; }
    if (tl.length) { const a = tl[tl.length - 1]; if (this.s[a] - this.halfLen(a) - B.t0 < need && this.v[a] < 4) return 'no room ' + a; }
    if (B.end - B.t0 < need) return 'link too short';
    if (dry) return true;
    n.box.push({ car: c, conn: cn.id }); this.res[c] = 1; this.move[c] = cn.move;
    return true;
  }
  whyStopped(c) {   // debugging: what a car at the front of its lane is waiting for
    const G = this.G; if (this.mode[c] !== MODE.NEAR) return 'not near'; if (this.conn[c] >= 0) return 'in the junction';
    const L = G.links[this.link[c]], mv = this.move[c] >= 0 ? G.moves[this.move[c]] : null; if (!mv) return 'no plan';
    const cn = G.conns[mv.fromLane[this.lane[c]] >= 0 ? mv.fromLane[this.lane[c]] : mv.conns[0]];
    if (L.lanes[this.lane[c]][0] !== c) return 'queued behind ' + L.lanes[this.lane[c]][0];
    return this.res[c] ? 'reserved' : this.tryReserve(c, G.nodes[L.to], cn, L.end - this.s[c], true);
  }
  honk(c) { if (this.wait[c] > 4 && this.player && this.player.active && !this._honked) { this._honked = 3; this.sound.horn(this.px[c], this.pz[c]); } }

  // ---------------------------------------------------------------- parking
  startPullIn(c, L, tr) {
    this.phase[c] = PH.PULLIN; this.ptime[c] = 0; this.v[c] = 0;
  }
  stepPullIn(c, L, lane, list, i, dt) {   // 3.5 s easing sideways into the space (or into the car park's entrance)
    const tr = this.trips[this.trip[c]], sp = tr && tr.space >= 0 ? this.G.spaces[tr.space] : null;
    this.ptime[c] += dt; const k = smooth(0, 3.5, this.ptime[c]);
    const off = sp ? sp.off : L.offs[L.n - 1] + 4.5;
    this.lat[c] = (off - L.offs[lane]) * k; this.v[c] = 0.45 * (1 - k); this.s[c] += this.v[c] * dt;
    this.ind[c] = off > L.offs[lane] ? 1 : -1;
    if (this.ptime[c] >= 3.5) {
      list.splice(i, 1);
      if (sp) {   // parked at the kerb
        this.mode[c] = MODE.PARKED; this.phase[c] = 0; this.space[c] = sp.id; sp.occ = 2; sp.car = c; sp.trip = tr.id; L.parked.push(c);
        this.lat[c] = 0; linkPos(L, sp.s, sp.off, this._p); this.px[c] = this._p.x; this.pz[c] = this._p.z; this.hd[c] = this._p.h; this.ind[c] = 0;
        this.arrived(tr, c);
      } else { this.arrived(tr, c); this.trip[c] = -1; this.release(c); }
      return true;
    }
    return false;
  }
  startPullOut(c) {
    const sp = this.G.spaces[this.space[c]]; if (!sp) return;
    this.phase[c] = PH.PULLOUT; this.ptime[c] = 0;
  }
  stepPullOut(c, L, dt) {
    const sp = this.G.spaces[this.space[c]], lane = sp.side > 0 ? L.n - 1 : 0, list = L.lanes[lane];
    if (this.ptime[c] === 0) {   // wait for a gap: nobody within 35 m behind, 9 m ahead
      for (const o of list) { const d = this.s[o] - sp.s; if (d > -35 && d < 9) return; }
      for (const o of L.ghosts[lane]) { const d = this.s[o] - sp.s; if (d > -35 && d < 9) return; }
      if (this.player && this.player.active && Math.hypot(this.player.x - this.px[c], this.player.z - this.pz[c]) < 25) return;
      // into the lane, offset sideways where it stands; the lane-change easing brings it across
      this.removeFrom(L.parked, c); sp.occ = 0; sp.car = -1; sp.trip = -1; this.space[c] = -1;
      this.mode[c] = MODE.NEAR; this.phase[c] = PH.DRIVE; this.lane[c] = lane; this.s[c] = sp.s; this.v[c] = 0.5;
      this.lat[c] = sp.off - L.offs[lane]; this.insertLane(list, c); this.move[c] = -1; this.trip[c] = -1; this.po[c] = 1;
      this.ind[c] = sp.side > 0 ? -1 : 1;
    }
  }
  finishParkMove(c) {
    const L = this.G.links[this.link[c]];
    if (this.phase[c] === PH.PULLIN) { const tr = this.trips[this.trip[c]]; this.removeFrom(L.lanes[this.lane[c]], c); if (tr) this.arriveFar(c, tr, true); else this.release(c); }
    else { this.phase[c] = 0; this.toFar(c); }
  }

  // ---------------------------------------------------------------- TRIPS: people driving somewhere and parking
  // from / to: {x, z} | 'lot-id' | {lot: 'lot-id'};  depart: hour of the day (number) or a Date;  kind: a label
  tripRequest({ from, to, depart, kind = 'trip', type = null, onArrive = null, onDepart = null, radius = 350 } = {}) {
    const G = this.G, id = this.trips.length;
    const lotById = id2 => G.lots.find(l => l.id === id2);
    const fromLot = typeof from === 'string' ? lotById(from) : from && from.lot ? lotById(from.lot) : this.nearestLot(from.x, from.z);
    let dest = null;
    if (typeof to === 'string' || (to && to.lot)) { const l = lotById(typeof to === 'string' ? to : to.lot); dest = { lot: l, link: l.link, s: l.s }; }
    else { const sp = this.findSpace(to.x, to.z, radius); if (sp) { sp.occ = 2; sp.trip = id; dest = { space: sp, link: sp.link, s: sp.s }; } else { const l = this.nearestLot(to.x, to.z); dest = { lot: l, link: l.link, s: l.s }; } }
    const route = this.route(fromLot.link, dest.link);
    const dh = depart instanceof Date ? depart.getHours() + depart.getMinutes() / 60 : depart ?? this.hour;
    const ti = type ? TYPE_KEYS.indexOf(type) : Math.floor(hrand(this.seed, id, 3) * 4);
    const tr = { id, kind, from: fromLot.id, to: dest.space ? `space-${dest.space.id}` : dest.lot.id, depart: dh, route, leg: 0, car: -1, state: route ? 'waiting' : 'no-route',
      originLink: fromLot.link, originS: fromLot.s, destLink: dest.link, destS: dest.s, space: dest.space ? dest.space.id : -1, lot: dest.lot ? dest.lot.id : null,
      typeIndex: ti, paint: Math.floor(hrand(this.seed, id, 5) * 20) % paletteRGB[TYPES[TYPE_KEYS[ti]].colours].length, onArrive, onDepart, departedAt: null, arrivedAt: null };
    this.trips.push(tr);
    if (route) this.tripQueue.push(tr);
    return tr;
  }
  nearestLot(x, z) { let b = null, bd = Infinity; for (const l of this.G.lots) { const d = Math.hypot(l.x - x, l.z - z); if (d < bd && l.trips < l.capacity) { bd = d; b = l; } } return b; }
  findSpace(x, z, radius) {   // the nearest free kerb space to a point
    const G = this.G; let best = null, bd = radius;
    for (const L of G.links) {
      if (!L.spaces.length || x < L.bx0 - radius || x > L.bx1 + radius || z < L.bz0 - radius || z > L.bz1 + radius) continue;
      const near = L.near;
      for (const si of L.spaces) {
        const sp = G.spaces[si]; if (sp.occ === 2 || (near && sp.occ)) continue;
        if (!near && hrand(this.seed, sp.id, Math.floor(this.hour * 2)) < this.parkOccupancy(L)) continue;   // taken by the hour's parkers
        linkPos(L, sp.s, sp.off, this._p); const d = Math.hypot(this._p.x - x, this._p.z - z);
        if (d < bd) { bd = d; best = sp; }
      }
    }
    return best;
  }
  route(fromLink, toLink) {   // Dijkstra over links, by travel time (length / limit + a junction penalty)
    const G = this.G, N = G.links.length, dist = new Float64Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1);
    const heap = [[0, fromLink]]; dist[fromLink] = 0;
    const push = (d, i) => { heap.push([d, i]); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
    while (heap.length) {
      const [d, i] = pop(); if (d > dist[i]) continue; if (i === toLink) break;
      const L = G.links[i];
      for (const mi of L.moves) {
        const mv = G.moves[mi], B = G.links[mv.outLink];
        const nd = d + (B.end - B.t0) / B.speed + (G.nodes[L.to].control === 'signal' ? 15 : G.nodes[L.to].control === 'none' ? 0 : 6) + (mv.turn === 'U' ? 30 : 0);
        if (nd < dist[mv.outLink]) { dist[mv.outLink] = nd; prev[mv.outLink] = i; push(nd, mv.outLink); }
      }
    }
    if (dist[toLink] === Infinity) return null;
    const out = []; for (let i = toLink; i >= 0; i = prev[i]) { out.push(i); if (i === fromLink) break; }
    return out.reverse();
  }
  reroute(c, L, tr) {   // went past the space: round the block and try again
    let best = null;
    for (const mi of L.moves) { const r = this.route(this.G.moves[mi].outLink, tr.destLink); if (r && (!best || r.length < best.length)) best = r; }
    if (best) { tr.route = [L.id, ...best]; tr.leg = 0; this.move[c] = -1; tr.reroutes = (tr.reroutes || 0) + 1; }
  }
  stepTrips(dt) {
    const G = this.G;
    for (let k = this.tripQueue.length - 1; k >= 0; k--) {
      const tr = this.tripQueue[k];
      if (!timeReached(this.hour, tr.depart)) continue;
      const L = G.links[tr.originLink], lane = L.n - 1, list = L.lanes[lane];
      if (list.some(o => Math.abs(this.s[o] - tr.originS) < 15)) continue;   // wait for a gap out of the car park
      const c = this.alloc(); if (c < 0) return;
      this.initCar(c, L, lane, tr.originS, 2, L.near ? MODE.NEAR : MODE.FAR, 0.5, 0.5);
      this.type[c] = tr.typeIndex; this.paint[c] = tr.paint; this.trip[c] = tr.id; tr.car = c; tr.state = 'driving'; tr.departedAt = this.hour;
      this.insertLane(list, c); this.tripQueue.splice(k, 1);
      const lot = G.lots.find(l => l.id === tr.from); if (lot) lot.count = Math.max(0, lot.count - 1);
      if (tr.onDepart) tr.onDepart(tr);
      this.events.push({ t: this.simT, kind: 'depart', trip: tr.id });
    }
    if (this._honked) this._honked = Math.max(0, this._honked - dt);
  }
  arriveFar(c, tr, already) {
    const G = this.G, L = G.links[this.link[c]];
    if (!already) this.removeFrom(L.lanes[this.lane[c]], c);
    if (tr.space >= 0) {   // parked at the kerb (drawn when you come near)
      const sp = G.spaces[tr.space]; sp.occ = 2; sp.trip = tr.id;
      if (L.near) { this.mode[c] = MODE.PARKED; this.space[c] = sp.id; sp.car = c; L.parked.push(c); linkPos(L, sp.s, sp.off, this._p); this.px[c] = this._p.x; this.pz[c] = this._p.z; this.hd[c] = this._p.h; this.lat[c] = 0; this.phase[c] = 0; }
      else { sp.car = -1; this.mode[c] = 0; this.trip[c] = -1; this.release(c); }
      this.arrived(tr, L.near ? c : -1);
    } else { this.arrived(tr, -1); this.trip[c] = -1; this.release(c); }
  }
  arrived(tr, c) {
    tr.state = 'parked'; tr.arrivedAt = this.hour; tr.car = c; this.stats.arrivals++;
    if (tr.lot) { const l = this.G.lots.find(x => x.id === tr.lot); if (l) { l.trips++; l.count++; } }
    this.events.push({ t: this.simT, kind: 'arrive', trip: tr.id });
    if (tr.onArrive) tr.onArrive({ trip: tr, space: tr.space >= 0 ? this.G.spaces[tr.space] : null, lot: tr.lot, hour: this.hour, time: clock12(this.hour) });
  }
  // the parked-car registry: who is where (kerb spaces taken by trips, and the lots' counts)
  parkedRegistry() {
    return {
      kerb: this.G.spaces.filter(s => s.occ === 2).map(s => ({ space: s.id, link: s.link, trip: s.trip })),
      lots: this.G.lots.map(l => ({ id: l.id, name: l.name, capacity: l.capacity, trips: l.trips })),
    };
  }

  // ---------------------------------------------------------------- getting in and out
  enterCar(at, o = {}) {
    if (this.player && this.player.active) return null;
    let best = -1, bd = o.radius ?? 8;
    for (let c = 0; c < this.CAP; c++) {
      const m = this.mode[c]; if (m !== MODE.NEAR && m !== MODE.PARKED) continue;
      if (o.moving && m !== MODE.NEAR) continue;
      const d = Math.hypot(this.px[c] - at.x, this.pz[c] - at.z); if (d < bd) { bd = d; best = c; }
    }
    let pose;
    if (best >= 0) {
      const c = best; pose = { x: this.px[c], z: this.pz[c], y: this.py[c], h: this.hd[c], type: TYPE_KEYS[this.type[c]], paint: this.paint[c] };
      this.removeCar(c);
    } else if (o.spawn !== false) {
      const lk = this.G.nearestLink(at.x, at.z, L => L.cls !== 'expressway');
      const L = this.G.links[lk.link]; const lane = L.n - 1;
      linkPos(L, lk.s, L.offs[lane], this._p);
      pose = { x: this._p.x, z: this._p.z, y: this._p.y, h: this._p.h, type: o.type || 'saloon', paint: o.paint ?? 9 };
    } else return null;
    // a static left behind earlier at this spot? take it away
    this.statics = this.statics.filter(s => Math.hypot(s.x - pose.x, s.z - pose.z) > 1);
    if (!this.player) this.player = new PlayerCar(this);
    this.player.start(pose);
    return this.player;
  }
  exitCar() {
    const P = this.player; if (!P || !P.active) return null;
    P.active = false;
    const t = P.t, hx = Math.cos(P.h), hz = Math.sin(P.h);
    // the car stays where it was left, as an obstacle the traffic drives round (or queues behind)
    this.statics.push({ x: P.x, z: P.z, y: P.y, h: P.h, L: t.L, W: t.W, type: TYPE_KEYS.indexOf(P.type), paint: P.paint });
    // the driver's door is on the left (−z in the car's frame): out on that side
    return { x: P.x + hz * (t.W / 2 + 0.7) - hx * 0.3, y: P.y, z: P.z - hx * (t.W / 2 + 0.7) - hz * 0.3, heading: P.h };
  }
  removeCar(c) {
    const G = this.G;
    if (this.mode[c] === MODE.PARKED) { const L = G.links[this.link[c]]; this.removeFrom(L.parked, c); const sp = G.spaces[this.space[c]]; if (sp) { sp.occ = 0; sp.car = -1; sp.trip = -1; } }
    else if (this.conn[c] >= 0) { const cn = G.conns[this.conn[c]]; this.removeFrom(cn.list, c); const n = G.nodes[cn.node]; const bi = n.box.findIndex(b => b.car === c); if (bi >= 0) n.box.splice(bi, 1); }
    else if (this.link[c] >= 0) {
      const L = G.links[this.link[c]]; this.removeFrom(L.lanes[this.lane[c]], c);
      if (this.ghost[c] >= 0) this.removeFrom(L.ghosts[this.ghost[c]], c);
      if (this.res[c] && this.move[c] >= 0) { const n = G.nodes[G.moves[this.move[c]].node]; const bi = n.box.findIndex(b => b.car === c); if (bi >= 0) n.box.splice(bi, 1); }
    }
    if (this.trip[c] >= 0) { const tr = this.trips[this.trip[c]]; if (tr) tr.state = 'taken'; }
    this.release(c);
  }

  // ---------------------------------------------------------------- poses (for drawing, the checks and the corridor test)
  // a point on a near car's path, `off` metres ahead of (or behind) where it is: across the junction connector it is on,
  // or came off, so the body can sit on the chord between its axles (long vehicles cut the corner, as they do)
  pathPoint(c, off, out) {
    const G = this.G;
    if (this.conn[c] >= 0) {
      const cn = G.conns[this.conn[c]], q = this.cs[c] + off;
      if (q < 0) { const A = G.links[cn.inLink]; return linkPos(A, A.end + q, A.offs[cn.inLane], out); }
      if (q > cn.len) { const B = G.links[cn.outLink]; return linkPos(B, B.t0 + q - cn.len, B.offs[cn.outLane], out); }
      return connPos(cn, q, out);
    }
    const L = G.links[this.link[c]], q = this.s[c] + off, lat = L.offs[this.lane[c]] + this.lat[c];
    if (q < L.t0 && this.pconn[c] >= 0) { const cn = G.conns[this.pconn[c]]; if (cn.outLink === L.id) { const r = cn.len + (q - L.t0); if (r >= 0) return connPos(cn, r, out); } }
    return linkPos(L, q, lat, out);
  }
  poseAll() {
    const G = this.G, p = this._p, f = this._pf || (this._pf = {}), r = this._pr || (this._pr = {});
    const pose = (c) => {
      const a = HALF[this.type[c]] * 0.62;
      this.pathPoint(c, a, f); this.pathPoint(c, -a, r);
      this.px[c] = (f.x + r.x) / 2; this.pz[c] = (f.z + r.z) / 2; this.py[c] = (f.y + r.y) / 2;
      let h = Math.atan2(f.z - r.z, f.x - r.x);
      if (this.conn[c] < 0 && this.lat[c] !== 0 && this.phase[c] === PH.DRIVE) h -= Math.sign(this.lat[c]) * Math.min(0.12, Math.abs(this.lat[c]) * 0.2, (this.po[c] ? 1.6 : 0.9 + 0.08 * this.v[c]) / Math.max(2, this.v[c]));
      if (this.conn[c] < 0 && this.phase[c] === PH.PULLIN) h += Math.sin(Math.PI * Math.min(1, this.ptime[c] / 3.5)) * 0.25 * Math.sign(this.lat[c] || 1);
      this.hd[c] = h; this.pitch[c] = Math.atan2(f.y - r.y, 2 * a);
    };
    for (const L of this.nearLinks) for (let lane = 0; lane < L.n; lane++) for (const c of L.lanes[lane]) pose(c);
    for (const cid of this.activeConns) for (const c of G.conns[cid].list) pose(c);
    void p;
  }
  posFar(c, L) {   // a far car's pose (with the glide across a junction)
    const p = this._p; linkPos(L, this.s[c], L.offs[this.lane[c]], p);
    let x = p.x, z = p.z, y = p.y;
    if (this.hop[c] > 0) { const k = this.hop[c] / Math.max(1, this.hopL[c]); x += (this.hopX[c] - x) * k; z += (this.hopZ[c] - z) * k; y += (this.hopY[c] - y) * k; }
    this.px[c] = x; this.pz[c] = z; this.py[c] = y; this.hd[c] = p.h; this.pitch[c] = Math.atan(p.slope);
  }

  // =====================================================================================================================
  // THE DRAWING: per car type, a detailed body + wheels (near the camera) and a low-detail body (everything else in
  // range); a contact shadow under each detailed car; head- and tail-light points at night; the signal heads.
  // =====================================================================================================================
  initDraw(envMap) {
    const S = this.scene, nT = TYPE_KEYS.length;
    this.mat = carMaterial(envMap);
    const D = this.draw = { hi: [], wheels: [], lo: [], capHi: 260, capLo: 7000 };
    for (const k of TYPE_KEYS) {
      const t = TYPES[k];
      const capHi = k === 'bus' || k === 'lorry' ? 80 : D.capHi;
      const g = bodyGeometry(t, 1), a = instanceAttrs(g, capHi), m = new THREE.InstancedMesh(g, this.mat, capHi);
      m.frustumCulled = false; m.count = 0; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); S.add(m); D.hi.push({ m, a, cap: capHi });
      const wg = wheelGeometry(t, 1), wa = instanceAttrs(wg, capHi * 4), wm = new THREE.InstancedMesh(wg, this.mat, capHi * 4);
      wm.frustumCulled = false; wm.count = 0; wm.instanceMatrix.setUsage(THREE.DynamicDrawUsage); S.add(wm); D.wheels.push({ m: wm, a: wa, cap: capHi * 4 });
      for (let i = 0; i < capHi * 4; i++) { wa.paint.setXYZ(i, 0.5, 0.5, 0.5); wa.lamp.setXYZW(i, 0, 0, 0, 0); }
      const lg = bodyGeometry(t, 0), la = instanceAttrs(lg, D.capLo), lm = new THREE.InstancedMesh(lg, this.mat, D.capLo);
      lm.frustumCulled = false; lm.count = 0; lm.instanceMatrix.setUsage(THREE.DynamicDrawUsage); S.add(lm); D.lo.push({ m: lm, a: la, cap: D.capLo });
    }
    // contact shadows
    const sc = document.createElement('canvas'); sc.width = sc.height = 64; const cx = sc.getContext('2d');
    const gr = cx.createRadialGradient(32, 32, 4, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,0.85)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    cx.fillStyle = gr; cx.fillRect(0, 0, 64, 64);
    const sg = new THREE.PlaneGeometry(1, 1); sg.rotateX(-Math.PI / 2);
    D.shadow = new THREE.InstancedMesh(sg, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false, opacity: 0.75, polygonOffset: true, polygonOffsetFactor: -2 }), 1200);
    D.shadow.frustumCulled = false; D.shadow.count = 0; D.shadow.renderOrder = 1; S.add(D.shadow);
    // lights at night: points
    const PC = 40000, pg = new THREE.BufferGeometry();
    D.ptPos = new Float32Array(PC * 3); D.ptCol = new Float32Array(PC * 3);
    pg.setAttribute('position', new THREE.BufferAttribute(D.ptPos, 3).setUsage(THREE.DynamicDrawUsage)); pg.setAttribute('color', new THREE.BufferAttribute(D.ptCol, 3).setUsage(THREE.DynamicDrawUsage));
    const gc = document.createElement('canvas'); gc.width = gc.height = 64; const gx = gc.getContext('2d');
    const g2 = gx.createRadialGradient(32, 32, 0, 32, 32, 32); g2.addColorStop(0, 'rgba(255,255,255,1)'); g2.addColorStop(0.2, 'rgba(255,255,255,0.8)'); g2.addColorStop(1, 'rgba(255,255,255,0)');
    gx.fillStyle = g2; gx.fillRect(0, 0, 64, 64);
    D.points = new THREE.Points(pg, new THREE.PointsMaterial({ size: 2.2, map: new THREE.CanvasTexture(gc), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }));
    D.points.frustumCulled = false; D.ptCap = PC; S.add(D.points);
    this.initSignals();
    // the player's headlights (two real spotlights, no shadows)
    D.beams = [];
    for (let i = 0; i < 2; i++) { const sl = new THREE.SpotLight(0xfff1d6, 0, 70, 0.42, 0.55, 1.4); sl.visible = false; S.add(sl); S.add(sl.target); D.beams.push(sl); }
    // scratch
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler(); this._v = new THREE.Vector3(); this._sv = new THREE.Vector3(1, 1, 1); this._m2 = new THREE.Matrix4();
    this._camP = new THREE.Vector3();
    this.drawStats = { hi: 0, lo: 0, points: 0, calls: 0 };
  }
  initSignals() {
    const G = this.G, S = this.scene, heads = [], stops = [];
    for (const n of G.nodes) {
      if (n.control !== 'signal' && n.control !== 'allstop' && n.control !== 'priority') continue;
      for (const a of n.appr) {
        const L = G.links[a.link];
        if (n.control !== 'signal' && a.major) continue;
        linkPos(L, L.end + 1.0, L.half + 0.9, this._p);
        (n.control === 'signal' ? heads : stops).push({ node: n.id, axis: a.axis, x: this._p.x, y: this._p.y, z: this._p.z, h: this._p.h });
        if (n.control === 'signal' && L.n >= 2) {   // a second head over the far lane, on a mast arm
          linkPos(L, L.end + 1.0, L.offs[0] - 0.5, this._p);
          heads.push({ node: n.id, axis: a.axis, x: this._p.x, y: this._p.y, z: this._p.z, h: this._p.h, arm: true });
        }
      }
    }
    this.heads = heads; this.stopSigns = stops;
    const dark = new THREE.MeshStandardMaterial({ color: 0x1d2024, roughness: 0.6, metalness: 0.4 });
    const pole = new THREE.CylinderGeometry(0.09, 0.11, 6.0, 8); pole.translate(0, 3.0, 0);
    const box = new THREE.BoxGeometry(0.32, 1.05, 0.38); box.translate(0, 0, 0);
    const visor = new THREE.CylinderGeometry(0.14, 0.14, 0.18, 10, 1, true, 0, Math.PI); visor.rotateZ(Math.PI / 2);
    const nH = heads.length;
    this.sigPole = new THREE.InstancedMesh(pole, dark, Math.max(1, nH)); this.sigBox = new THREE.InstancedMesh(box, dark, Math.max(1, nH));
    this.sigLamp = new THREE.InstancedMesh(new THREE.SphereGeometry(0.115, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), Math.max(1, nH * 3));
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
    heads.forEach((hd, i) => {
      // the head faces the traffic coming (it points back along the link's heading)
      const yaw = -hd.h + Math.PI; q.setFromEuler(e.set(0, yaw, 0));
      const hy = hd.y + this.y0 + (hd.arm ? 5.6 : 3.4);
      m.compose(v.set(hd.x, hd.y + this.y0, hd.z), q, hd.arm ? new THREE.Vector3(0.0001, 0.0001, 0.0001) : one); this.sigPole.setMatrixAt(i, m);
      m.compose(v.set(hd.x, hy, hd.z), q, one); this.sigBox.setMatrixAt(i, m);
      const fx = -Math.cos(hd.h) * 0.2, fz = -Math.sin(hd.h) * 0.2;
      for (let k = 0; k < 3; k++) { m.compose(v.set(hd.x + fx, hy + 0.33 - k * 0.33, hd.z + fz), q, one); this.sigLamp.setMatrixAt(i * 3 + k, m); this.sigLamp.setColorAt(i * 3 + k, new THREE.Color(0x111111)); }
      hd.state = -1;
    });
    // the mast arms: a horizontal tube from the kerb pole out over the road
    const armG = new THREE.CylinderGeometry(0.06, 0.07, 1, 6); armG.rotateZ(Math.PI / 2); armG.translate(0.5, 0, 0);
    const arms = heads.filter(h => h.arm);
    this.sigArm = new THREE.InstancedMesh(armG, dark, Math.max(1, arms.length));
    arms.forEach((hd, i) => {
      const base = heads.find(o => o.node === hd.node && !o.arm && o.axis === hd.axis && Math.hypot(o.x - hd.x, o.z - hd.z) < 20) || hd;
      const dx = hd.x - base.x, dz = hd.z - base.z, len = Math.hypot(dx, dz) + 0.3;
      q.setFromEuler(e.set(0, -Math.atan2(dz, dx), 0));
      m.compose(v.set(base.x, hd.y + this.y0 + 6.05, base.z), q, new THREE.Vector3(len, 1, 1)); this.sigArm.setMatrixAt(i, m);
    });
    for (const o of [this.sigPole, this.sigBox, this.sigLamp, this.sigArm]) { o.frustumCulled = false; S.add(o); }
    // stop signs: a red octagon on a post
    const oct = new THREE.CylinderGeometry(0.38, 0.38, 0.04, 8); oct.rotateX(Math.PI / 2); oct.rotateZ(Math.PI / 8); oct.translate(0, 2.3, 0);
    const post = new THREE.CylinderGeometry(0.04, 0.04, 2.2, 6); post.translate(0, 1.1, 0);
    this.stopOct = new THREE.InstancedMesh(oct, new THREE.MeshStandardMaterial({ color: 0xb3121b, roughness: 0.5 }), Math.max(1, stops.length));
    this.stopPost = new THREE.InstancedMesh(post, new THREE.MeshStandardMaterial({ color: 0x8a8d90, roughness: 0.5, metalness: 0.6 }), Math.max(1, stops.length));
    stops.forEach((sd, i) => { q.setFromEuler(e.set(0, -sd.h + Math.PI / 2, 0)); m.compose(v.set(sd.x, sd.y + this.y0, sd.z), q, one); this.stopOct.setMatrixAt(i, m); this.stopPost.setMatrixAt(i, m); });
    for (const o of [this.stopOct, this.stopPost]) { o.frustumCulled = false; S.add(o); }
    this._sigCol = [new THREE.Color(0xff2a1a), new THREE.Color(0xffaa00), new THREE.Color(0x2bff8a)];
    this._sigOff = [new THREE.Color(0x260806), new THREE.Color(0x261a04), new THREE.Color(0x05261a)];
  }
  render() {
    const D = this.draw, cam = this.camera; if (!cam) return;
    this.poseAll();
    cam.getWorldPosition(this._camP);
    const cxp = this._camP.x, czp = this._camP.z, night = this.lightsOn, DD = this.drawDist, HD = this.detailDist;
    const nHi = this._nHi || (this._nHi = new Int32Array(TYPE_KEYS.length)), nLo = this._nLo || (this._nLo = new Int32Array(TYPE_KEYS.length)); nHi.fill(0); nLo.fill(0);
    let nSh = 0, nPt = 0;
    const ptPos = D.ptPos, ptCol = D.ptCol, ptCap = D.ptCap;
    const m = this._m, q = this._q, e = this._e, v = this._v, one = this._sv;
    const lightFar = night ? Math.max(DD, 6000) : 0; this._frame = (this._frame || 0) + 1;
    const drawCar = (c, mode) => {
      const x = this.px[c], z = this.pz[c], y = this.py[c] + this.y0;
      const dx = x - cxp, dz = z - czp, d2 = dx * dx + dz * dz;
      const ti = this.type[c], t = TYPES[TYPE_KEYS[ti]];
      const hx = Math.cos(this.hd[c]), hz = Math.sin(this.hd[c]);
      // the lights as points (headlights white at the front, tails red at the back), at night, to a long way off
      if (night && d2 < lightFar * lightFar && nPt + 2 < ptCap && (d2 > 900 || mode === MODE.NEAR)) {
        const lit = this.mode[c] !== MODE.PARKED;
        if (lit) {
          const k = nPt * 3, fx = x + hx * t.L * 0.5, fz = z + hz * t.L * 0.5, rx = x - hx * t.L * 0.5, rz = z - hz * t.L * 0.5;
          ptPos[k] = fx; ptPos[k + 1] = y + 0.7; ptPos[k + 2] = fz; ptCol[k] = 1.0; ptCol[k + 1] = 0.92; ptCol[k + 2] = 0.75;
          const br = this.acc[c] < -0.8 || this.v[c] < 0.2 ? 1 : 0.45;
          ptPos[k + 3] = rx; ptPos[k + 4] = y + 0.8; ptPos[k + 5] = rz; ptCol[k + 3] = 0.9 * br; ptCol[k + 4] = 0.05 * br; ptCol[k + 5] = 0.03 * br;
          nPt += 2;
        }
      }
      if (d2 > DD * DD) return;
      if (!this.inView(x, y + 1, z, t.L * 0.6 + 1)) return;
      const hi = d2 < HD * HD && nHi[ti] < D.hi[ti].cap;
      const pk = this.mode[c] === MODE.PARKED;
      q.setFromEuler(e.set(0, -this.hd[c], this.pitch[c], 'YZX'));
      m.compose(v.set(x, y, z), q, one);
      const tgt = hi ? D.hi[ti] : D.lo[ti], idx = hi ? nHi[ti]++ : nLo[ti] < tgt.cap ? nLo[ti]++ : -1;
      if (idx < 0) return;
      m.toArray(tgt.m.instanceMatrix.array, idx * 16);
      const pal = paletteRGB[t.colours], col = t.paint || pal[this.paint[c] % pal.length];
      tgt.a.paint.array[idx * 3] = col[0]; tgt.a.paint.array[idx * 3 + 1] = col[1]; tgt.a.paint.array[idx * 3 + 2] = col[2];
      const blink = (this.simT % 0.8) < 0.4 ? 1 : 0, ind = this.ind[c], bumped = this.phase[c] === PH.BUMPED;
      const la = tgt.a.lamp.array, k4 = idx * 4;
      la[k4] = night && !pk ? 1 : 0; la[k4 + 1] = !pk && (this.acc[c] < -0.8 || (this.v[c] < 0.15 && this.mode[c] === MODE.NEAR)) ? 1 : 0;
      la[k4 + 2] = (ind < 0 || bumped) ? blink : 0; la[k4 + 3] = (ind > 0 || bumped) ? blink : 0;
      if (hi) {
        // wheels: spin with the distance driven, the front pair steered on a connector or lane change
        this.spin[c] = (this.spin[c] + this.v[c] * 0.016 / t.R) % (Math.PI * 2);
        const W = D.wheels[ti]; let wi = idx * 4;
        for (let a = 0; a < 2; a++) for (const s of [-1, 1]) {
          const lx = (t.axles[a] - 0.5) * t.L, lz = s * (t.W / 2 - t.tw / 2 - 0.02);
          this._q2 = this._q2 || new THREE.Quaternion(); this._e2 = this._e2 || new THREE.Euler();
          this._q2.setFromEuler(this._e2.set(0, s < 0 ? Math.PI : 0, (s < 0 ? 1 : -1) * this.spin[c]));
          this._m2.compose(this._v.set(lx, t.R, lz), this._q2, one);
          this._m2.premultiply(m);
          this._m2.toArray(W.m.instanceMatrix.array, wi * 16); wi++;
        }
        if (nSh < 1200) { const sx = t.L * 1.12, sz = t.W * 1.3; this._m2.compose(this._v.set(x, y + 0.03, z), this._q.setFromEuler(this._e.set(0, -this.hd[c], 0)), this._s2 = (this._s2 || new THREE.Vector3()).set(sx, 1, sz)); this._m2.toArray(D.shadow.instanceMatrix.array, nSh++ * 16); }
      }
    };
    for (const L of this.G.links) {
      // cheap reject of whole links out of range
      const R = Math.max(DD, lightFar);
      if (cxp < L.bx0 - R || cxp > L.bx1 + R || czp < L.bz0 - R || czp > L.bz1 + R) continue;
      const farOnly = cxp < L.bx0 - DD || cxp > L.bx1 + DD || czp < L.bz0 - DD || czp > L.bz1 + DD;
      const fresh = !farOnly || ((L.id + this._frame) & 3) === 0;
      for (let lane = 0; lane < L.n; lane++) for (const c of L.lanes[lane]) { if (!L.near && fresh) this.posFar(c, L); drawCar(c, this.mode[c]); }
      for (const c of L.parked) drawCar(c, MODE.PARKED);
    }
    for (const cid of this.activeConns) for (const c of this.G.conns[cid].list) drawCar(c, MODE.NEAR);
    // abandoned cars (left by the player)
    for (const s of this.statics) {
      const t = TYPES[TYPE_KEYS[s.type]], ti = s.type, tgt = D.hi[ti]; if (nHi[ti] >= tgt.cap) continue;
      const idx = nHi[ti]++; q.setFromEuler(e.set(0, -s.h, 0, 'YZX')); m.compose(v.set(s.x, s.y + this.y0, s.z), q, one); m.toArray(tgt.m.instanceMatrix.array, idx * 16);
      const pal = paletteRGB[t.colours], col = t.paint || pal[s.paint % pal.length]; tgt.a.paint.setXYZ(idx, col[0], col[1], col[2]); tgt.a.lamp.setXYZW(idx, 0, 0, 0, 0);
      const W = D.wheels[ti]; let wi = idx * 4;
      for (let a = 0; a < 2; a++) for (const sg of [-1, 1]) { this._m2.compose(this._v.set((t.axles[a] - 0.5) * t.L, t.R, sg * (t.W / 2 - t.tw / 2 - 0.02)), this._q.setFromEuler(this._e.set(0, sg < 0 ? Math.PI : 0, 0)), one); this._m2.premultiply(m); this._m2.toArray(W.m.instanceMatrix.array, wi++ * 16); }
    }
    if (this.player && this.player.active) { this.player.draw(nHi, nSh); if (this.player._shadowM) this.player._shadowM.toArray(D.shadow.instanceMatrix.array, Math.min(nSh, 1199) * 16); }
    let hiTot = 0, loTot = 0;
    for (let i = 0; i < TYPE_KEYS.length; i++) {
      const H = D.hi[i], Lo = D.lo[i], W = D.wheels[i];
      const nh = nHi[i] + (this.player && this.player.active && this.player.ti === i ? 1 : 0);
      H.m.count = nh; W.m.count = nh * 4; Lo.m.count = nLo[i]; hiTot += nh; loTot += nLo[i];
      for (const o of [H, Lo]) { o.m.instanceMatrix.needsUpdate = true; o.a.paint.needsUpdate = true; o.a.lamp.needsUpdate = true; }
      W.m.instanceMatrix.needsUpdate = true;
    }
    D.shadow.count = nSh + (this.player && this.player.active ? 1 : 0); D.shadow.instanceMatrix.needsUpdate = true;
    D.points.geometry.setDrawRange(0, nPt); D.points.geometry.attributes.position.needsUpdate = true; D.points.geometry.attributes.color.needsUpdate = true;
    D.points.visible = night && nPt > 0;
    D.points.material.size = 4.2;
    // the signals: their lamps, near the camera only (the rest keep their last colours)
    for (let i = 0; i < this.heads.length; i++) {
      const hd = this.heads[i]; if (Math.abs(hd.x - cxp) > 1500 || Math.abs(hd.z - czp) > 1500) continue;
      const st = signalState(this.G.nodes[hd.node], this.simT, hd.axis);
      if (st === hd.state) continue; hd.state = st;
      for (let k = 0; k < 3; k++) this.sigLamp.setColorAt(i * 3 + k, (k === 0 && st === 0) || (k === 1 && st === 1) || (k === 2 && st === 2) ? this._sigCol[k === 0 ? 0 : k === 1 ? 1 : 2] : this._sigOff[k]);
      this.sigLamp.instanceColor.needsUpdate = true;
    }
    this.drawStats = { hi: hiTot, lo: loTot, points: nPt, shadows: D.shadow.count };
  }

  // ---------------------------------------------------------------- THE STREETS KIT'S SIGNAL HEADS (assets/city/streets.js)
  // A ground chunk from STREETS.buildGround has `signals` (one per head: its junction, position, heading) and
  // `setSignal(i, 'red' | 'amber' | 'green' | 'off')`. Each head faces the drivers coming at it across the junction, so it
  // shows the light of the approach whose direction of travel runs into its face: the nearest signalled junction of this
  // graph (within 30 m), and of its approaches the one most nearly heading the way the head looks away. Heads with no match
  // (a kit junction this graph has no signal at: the kit's local streets) are switched off.
  bindStreetSignals(chunk) {
    const G = this.G, out = [];
    chunk.signals.forEach((sg, i) => {
      let node = null, bd = 30;
      for (const n of G.nodes) { if (n.control !== 'signal') continue; const d = Math.hypot(n.x - sg.x, n.z - sg.z); if (d < bd) { bd = d; node = n; } }
      let best = null, bdot = 0.7;
      if (node) {
        const tx = -Math.sin(sg.heading), tz = -Math.cos(sg.heading);   // the drivers' direction of travel
        for (const a of node.appr) { const L = G.links[a.link], k = L.px.length - 1, dot = L.tx[k] * tx + L.tz[k] * tz; if (dot > bdot) { bdot = dot; best = a; } }
      }
      if (best) out.push({ i, node: node.id, axis: best.axis, state: -1 }); else chunk.setSignal(i, 'off');
    });
    const b = { chunk, heads: out, matched: out.length, total: chunk.signals.length };
    (this.kitSignals || (this.kitSignals = [])).push(b);
    this.updateStreetSignals();
    return b;
  }
  unbindStreetSignals(chunk) { if (this.kitSignals) this.kitSignals = this.kitSignals.filter(b => b.chunk !== chunk); }
  updateStreetSignals() {
    if (!this.kitSignals) return;
    const names = ['red', 'amber', 'green'];
    for (const b of this.kitSignals) for (const h of b.heads) {
      const st = signalState(this.G.nodes[h.node], this.simT, h.axis);
      if (st !== h.state) { h.state = st; b.chunk.setSignal(h.i, names[st]); }
    }
  }

  // the near cars, counted
  counts() {
    let near = 0, far = 0, parked = 0, onConn = 0;
    for (let c = 0; c < this.CAP; c++) { const m = this.mode[c]; if (m === 1) far++; else if (m === 2) { near++; if (this.conn[c] >= 0) onConn++; } else if (m === 3) parked++; }
    return { near, far, parked, onConn, total: near + far, trips: this.trips.length };
  }
  // density per link, for the mini-map (cars per km per lane)
  linkDensity(out) { const G = this.G; for (const L of G.links) { let n = 0; for (const l of L.lanes) n += l.length; out[L.id] = n / Math.max(0.02, (L.end - L.t0) / 1000) / L.n; } return out; }
}
function timeReached(hour, depart) { const d = ((hour - depart) % 24 + 24) % 24; return d < 12; }
function theatreBumpShape(h) { return Math.min(1, theatreBump(h, false) * 2.2); }

// =====================================================================================================================
// THE PLAYER'S CAR: arcade-realistic. A bicycle model with the grip limited (it slides when you ask too much of it),
// power-limited acceleration, drag, brakes, reverse, a handbrake that lets the back step out, steering that tightens
// (less lock) with speed, body roll and pitch on springs, collisions with buildings, kerbs, water and other cars.
// =====================================================================================================================
const KEYS = { up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], hand: ['Space'], horn: ['KeyH'], lights: ['KeyL'], indL: ['KeyQ'], indR: ['KeyE'] };
export class PlayerCar {
  constructor(T) {
    this.T = T; this.active = false; this.keys = new Set(); this.camMode = 'chase';
    this.camPos = new THREE.Vector3(); this.camLook = new THREE.Vector3(); this.camInit = false;
    this.lightsAuto = true; this.lightsManual = false; this.indicator = 0;
    this.blocks = null;
  }
  start(p) {
    this.type = p.type; this.ti = TYPE_KEYS.indexOf(p.type); this.t = TYPES[p.type]; this.paint = p.paint ?? 0;
    this.x = p.x; this.z = p.z; this.y = p.y ?? 0; this.h = p.h; this.vx = 0; this.vz = 0; this.vf = 0; this.vr = 0; this.yawRate = 0; this.steer = 0;
    this.roll = 0; this.rollV = 0; this.pitch = 0; this.pitchV = 0; this.spin = 0; this.active = true; this.camInit = false; this.brakeOn = false; this.reversing = false;
    this.slip = 0; this.throttle = 0; this.rpm = 900; this.gear = 1; this.bumpT = 0; this.lastHit = 0; this.offRoad = 0; this.wasOnRoad = true; this.onBridge = false; this.aLong = 0; this.aLat = 0;
    const t = this.t; this.mass = t.mass; this.power = t.power * 1000; this.vmax = t.mph * MPH;
    this.kDrag = (this.power / this.vmax) / this.mass / (this.vmax * this.vmax);
    if (!this.blocks) this.buildColliders();
  }
  buildColliders() {   // the block outlines (downtown), the theatres and the street's fronts: polygons in a hash
    const M = this.T.M, polys = [];
    for (const b of M.blocks) polys.push(b.poly);
    for (const t of M.existing.theatres) polys.push(t.poly);
    for (const f of M.existing.fronts) polys.push(f.poly);
    const H = 50, hash = new Map();
    polys.forEach((P, pi) => {
      let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (const [x, z] of P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
      for (let i = Math.floor(x0 / H); i <= Math.floor(x1 / H); i++) for (let j = Math.floor(z0 / H); j <= Math.floor(z1 / H); j++) { const k = i * 100003 + j; let l = hash.get(k); if (!l) hash.set(k, l = []); l.push(pi); }
    });
    this.blocks = { polys, hash, H };
  }
  bindKeyboard(target = window) {
    target.addEventListener('keydown', e => { this.keys.add(e.code); if (e.code === 'KeyL') { this.lightsAuto = false; this.lightsManual = !this.lightsManual; } if (e.code === 'KeyQ') this.indicator = this.indicator === -1 ? 0 : -1; if (e.code === 'KeyE') this.indicator = this.indicator === 1 ? 0 : 1; if (e.code === 'KeyC') this.camMode = this.camMode === 'chase' ? 'bonnet' : 'chase'; });
    target.addEventListener('keyup', e => this.keys.delete(e.code));
    target.addEventListener('blur', () => this.keys.clear());
  }
  readInput() {
    const k = c => KEYS[c].some(x => this.keys.has(x));
    const inp = { throttle: k('up') ? 1 : 0, brake: k('down') ? 1 : 0, steer: (k('right') ? 1 : 0) - (k('left') ? 1 : 0), hand: k('hand'), horn: k('horn') };
    // a gamepad (standard mapping): left stick steers, right trigger throttle, left trigger brake, A handbrake, B horn
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const p of pads) {
      if (!p || p.mapping !== 'standard') continue;
      const sx = Math.abs(p.axes[0]) > 0.12 ? p.axes[0] : 0;
      if (sx) inp.steer = sx;
      inp.throttle = Math.max(inp.throttle, p.buttons[7] ? p.buttons[7].value : 0);
      inp.brake = Math.max(inp.brake, p.buttons[6] ? p.buttons[6].value : 0);
      inp.hand = inp.hand || !!(p.buttons[0] && p.buttons[0].pressed); inp.horn = inp.horn || !!(p.buttons[1] && p.buttons[1].pressed);
      if (p.buttons[3] && p.buttons[3].pressed && !this._padY) { this.camMode = this.camMode === 'chase' ? 'bonnet' : 'chase'; } this._padY = p.buttons[3] && p.buttons[3].pressed;
      break;
    }
    return inp;
  }
  update(dt, inp) {
    if (!this.active || dt <= 0) return;
    inp = inp || this.readInput();
    this.inp = inp;
    const steps = Math.ceil(dt / (1 / 120)), h = dt / steps;
    for (let i = 0; i < steps; i++) this.physics(h, inp);
    this.T.sound.player(this, dt);
  }
  physics(dt, inp) {
    const t = this.t, g = 9.81, mu = 1.0 * t.grip;
    const fx = Math.cos(this.h), fz = Math.sin(this.h), rx = -fz, rz = fx;
    let vf = this.vx * fx + this.vz * fz, vr = this.vx * rx + this.vz * rz;
    // longitudinal: engine (power limited), brakes, reverse, drag, rolling
    let aL = 0; this.reversing = false; this.brakeOn = false;
    if (inp.brake > 0.05 && vf < 0.6 && inp.throttle < 0.05) { this.reversing = true; aL = -inp.brake * Math.min(3.2, this.power / this.mass / 6); if (vf < -7) aL = 0; }
    else if (inp.brake > 0.05) { aL = -Math.sign(vf) * inp.brake * mu * 8.8; this.brakeOn = true; if (Math.abs(vf) < 0.4) { aL = 0; vf = 0; } }
    if (inp.throttle > 0.02 && !this.reversing) { const F = Math.min(this.mass * mu * g * 0.8, this.power / Math.max(4, Math.abs(vf))); aL += inp.throttle * F / this.mass; }
    aL -= this.kDrag * vf * Math.abs(vf) + Math.sign(vf) * (0.12 + this.offRoad * 1.6);
    if (inp.hand) { aL -= Math.sign(vf) * 3.5; this.brakeOn = true; }
    const vfNew = vf + aL * dt; if (vf !== 0 && Math.sign(vfNew) !== Math.sign(vf) && inp.throttle < 0.05 && !this.reversing) vf = 0; else vf = vfNew;
    // steering: less lock as speed rises
    const sp = Math.abs(vf), lock = t.maxSteer / (1 + (sp * sp) / (13 * 13));
    const target = inp.steer * lock, rate = 2.6;
    this.steer += Math.max(-rate * dt, Math.min(rate * dt, target - this.steer));
    const wb = (t.axles[1] - t.axles[0]) * t.L;
    let yawT = vf * Math.tan(this.steer) / wb;
    const latLim = mu * g * (inp.hand ? 1.6 : 1.05);
    if (Math.abs(vf * yawT) > latLim) yawT = Math.sign(yawT) * latLim / Math.max(0.1, Math.abs(vf));
    if (inp.hand && sp > 6) yawT *= 1.5;
    this.yawRate += (yawT - this.yawRate) * Math.min(1, dt * (inp.hand ? 4 : 9));
    this.h += this.yawRate * dt;
    // the tyres pull the sideways slide back toward the heading, up to what the grip allows
    const kG = inp.hand ? 1.4 : 11, want = vr * Math.exp(-kG * dt), dv = vr - want, cap = mu * g * dt * (inp.hand ? 0.45 : 1.1);
    vr -= Math.sign(dv) * Math.min(Math.abs(dv), cap);
    this.slip = Math.abs(vr) + (inp.brake > 0.8 && sp > 12 ? 2 : 0) + (inp.hand && sp > 5 ? 2.5 : 0);
    const nfx = Math.cos(this.h), nfz = Math.sin(this.h), nrx = -nfz, nrz = nfx;
    this.vx = nfx * vf + nrx * vr; this.vz = nfz * vf + nrz * vr;
    const ox = this.x, oz = this.z;
    this.x += this.vx * dt; this.z += this.vz * dt;
    this.vf = vf; this.vr = vr; this.aLong = aL; this.aLat = vf * this.yawRate;
    // body on springs: roll from the lateral load, pitch from braking and acceleration
    const rollT = Math.max(-0.075, Math.min(0.075, -this.aLat * 0.011)), pitchT = Math.max(-0.05, Math.min(0.05, aL * 0.0065));
    this.rollV += ((rollT - this.roll) * 90 - this.rollV * 11) * dt; this.roll += this.rollV * dt;
    this.pitchV += ((pitchT - this.pitch) * 80 - this.pitchV * 10) * dt; this.pitch += this.pitchV * dt;
    this.spin = (this.spin + vf * dt / t.R) % (Math.PI * 2);
    this.collide(ox, oz, dt);
    this.ground();
    this.bumpT = Math.max(0, this.bumpT - dt);
  }
  collide(ox, oz, dt) {
    const T = this.T, t = this.t, B = this.blocks, r = t.W / 2 + 0.05;
    const hx = Math.cos(this.h), hz = Math.sin(this.h), off = Math.max(0, t.L / 2 - r);
    let hit = 0;
    // two circles along the car against the building outlines
    for (const k of [-1, 0, 1]) {
      const cx = this.x + hx * off * k, cz = this.z + hz * off * k;
      const list = B.hash.get(Math.floor(cx / B.H) * 100003 + Math.floor(cz / B.H)); if (!list) continue;
      for (const pi of list) {
        const P = B.polys[pi]; let best = null, bd = Infinity, inside = false;
        for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
          const [xi, zi] = P[i], [xj, zj] = P[j];
          if ((zi > cz) !== (zj > cz) && cx < xi + (cz - zi) * (xj - xi) / (zj - zi)) inside = !inside;
          const [tt, d] = projSeg(cx, cz, xj, zj, xi, zi); if (d < bd) { bd = d; best = [xj + (xi - xj) * tt, zj + (zi - zj) * tt]; }
        }
        if (!inside && bd >= r) continue;
        let nx = cx - best[0], nz = cz - best[1], nl = Math.hypot(nx, nz) || 1; nx /= nl; nz /= nl; if (inside) { nx = -nx; nz = -nz; }
        const push = inside ? bd + r : r - bd;
        this.x += nx * push; this.z += nz * push; hit = Math.max(hit, this.bounce(nx, nz, 0.25));
      }
    }
    // water: you cannot drive into the bay (a seawall)
    if (T.G.wet(this.x, this.z) && !this.onBridge) { this.x = ox; this.z = oz; const sp = Math.hypot(this.vx, this.vz); this.vx *= -0.2; this.vz *= -0.2; hit = Math.max(hit, sp); }
    // other cars (and the ones the player left): oriented boxes, pushed apart; a hit AI car stops and puts its hazards on
    const check = (x, z, h, L, W, c) => {
      const dx = this.x - x, dz = this.z - z; if (dx * dx + dz * dz > 100) return;
      const n = obbPush(this.x, this.z, this.h, t.L / 2, t.W / 2, x, z, h, L / 2, W / 2); if (!n) return;
      this.x += n[0]; this.z += n[1]; const nl = Math.hypot(n[0], n[1]) || 1; hit = Math.max(hit, this.bounce(n[0] / nl, n[1] / nl, 0.3));
      if (c >= 0) { T.v[c] = 0; if (T.mode[c] === MODE.NEAR) { T.phase[c] = PH.BUMPED; T.ptime[c] = 4; } }
    };
    for (const L of T.nearLinks) {
      if (this.x < L.bx0 - 30 || this.x > L.bx1 + 30 || this.z < L.bz0 - 30 || this.z > L.bz1 + 30) continue;
      for (const l of L.lanes) for (const c of l) check(T.px[c], T.pz[c], T.hd[c], TYPES[TYPE_KEYS[T.type[c]]].L, TYPES[TYPE_KEYS[T.type[c]]].W, c);
      for (const c of L.parked) check(T.px[c], T.pz[c], T.hd[c], TYPES[TYPE_KEYS[T.type[c]]].L, TYPES[TYPE_KEYS[T.type[c]]].W, c);
    }
    for (const cid of T.activeConns) for (const c of T.G.conns[cid].list) check(T.px[c], T.pz[c], T.hd[c], TYPES[TYPE_KEYS[T.type[c]]].L, TYPES[TYPE_KEYS[T.type[c]]].W, c);
    for (const s of T.statics) check(s.x, s.z, s.h, s.L, s.W, -1);
    if (hit > 2.5 && this.bumpT <= 0) { this.bumpT = 0.4; T.sound.bump(Math.min(1, hit / 15)); }
  }
  bounce(nx, nz, e) {   // remove the velocity into the surface (with a little restitution); returns the impact speed
    const vn = this.vx * nx + this.vz * nz; if (vn >= 0) return 0;
    this.vx -= (1 + e) * vn * nx; this.vz -= (1 + e) * vn * nz; this.vx *= 0.92; this.vz *= 0.92;
    return -vn;
  }
  // the ground: the road's height where there is a road (bridges, overpasses), kerbs downtown, verges elsewhere
  ground() {
    const T = this.T, G = T.G, EH = G.EH, list = G.ehash.get(Math.floor(this.x / EH) * 100003 + Math.floor(this.z / EH));
    let best = null, bd = Infinity, by = 0;
    if (list) for (const code of list) {
      const e = G.edges[Math.floor(code / 4096)], i = code % 4096, a = e.pts[i], b = e.pts[i + 1];
      const [tt, d] = projSeg(this.x, this.z, a[0], a[1], b[0], b[1]), half = carriageHalf(e.cls);
      const y = a[2] + (b[2] - a[2]) * tt;
      if (d > half + 6) continue;
      // two roads here (an overpass): the one nearest the height we are at
      const score = d / half + Math.abs(y - this.y) * 0.6;
      if (score < bd) { bd = score; best = { e, d, half, y }; by = y; }
    }
    // the junction boxes count as road
    let onRoad = false, nodeY = null;
    if (best && best.d <= best.half) onRoad = true;
    if (!onRoad) for (const n of G.nodes) { if (Math.abs(n.x - this.x) < 30 && Math.abs(n.z - this.z) < 30 && n.degree > 2) { onRoad = true; nodeY = best ? best.y : 0; break; } }
    this.onBridge = !!(best && best.y > 0.8);
    let y = best ? (best.d <= best.half + 0.5 ? best.y : best.y * Math.max(0, 1 - (best.d - best.half) / 6)) : 0;
    if (nodeY != null) y = nodeY;
    // the kerb: downtown roads have a raised pavement; hit it hard and you bounce, gently and you mount it
    const kerbed = best && (best.e.road.grid || best.e.cls === 'broadway' || best.e.cls === 'avenue');
    if (best && !onRoad && best.d > best.half) {
      if (this.onBridge && best.y > 2) {   // the bridge rail
        const e = best.e, i = 0; void i; const n = this.awayNormal(best.e); if (n) { const over = best.d - best.half + 0.3; this.x -= n[0] * over; this.z -= n[1] * over; this.bounce(-n[0], -n[1], 0.2); }
        y = best.y;
      } else if (kerbed) {
        const n = this.awayNormal(best.e);
        if (n && this.wasOnRoad) { const vn = this.vx * n[0] + this.vz * n[1]; if (vn > 4.5) { this.x -= n[0] * (best.d - best.half + 0.05); this.z -= n[1] * (best.d - best.half + 0.05); this.bounce(-n[0], -n[1], 0.35); T.sound.bump(0.4); } }
        y += 0.15;
      }
    }
    this.offRoad = best && best.d > best.half + 1 && !kerbed && !onRoad ? 1 : 0;
    this.wasOnRoad = onRoad;
    this.y += (y - this.y) * 0.5;
  }
  awayNormal(e) {   // the unit vector from the road's centreline out to the car
    let bd = Infinity, n = null;
    for (let i = 0; i + 1 < e.pts.length; i++) { const a = e.pts[i], b = e.pts[i + 1]; const [tt, d] = projSeg(this.x, this.z, a[0], a[1], b[0], b[1]); if (d < bd) { bd = d; const px = a[0] + (b[0] - a[0]) * tt, pz = a[1] + (b[1] - a[1]) * tt; n = [(this.x - px) / (d || 1), (this.z - pz) / (d || 1)]; } }
    return n;
  }
  get speedMph() { return Math.abs(this.vf || 0) / MPH; }
  draw(nHi) {   // into the shared instanced meshes (one more instance of its type)
    const T = this.T, D = T.draw, t = this.t, ti = this.ti, tgt = D.hi[ti], idx = nHi[ti];
    if (idx >= tgt.cap) return;
    const m = T._m, q = T._q, e = T._e, v = T._v;
    q.setFromEuler(e.set(this.roll, -this.h, this.pitch, 'YZX'));
    m.compose(v.set(this.x, this.y + T.y0 + 0.02, this.z), q, T._sv); m.toArray(tgt.m.instanceMatrix.array, idx * 16);
    const pal = paletteRGB[t.colours], col = t.paint || pal[this.paint % pal.length];
    tgt.a.paint.setXYZ(idx, col[0], col[1], col[2]);
    const lights = this.lightsAuto ? T.lightsOn : this.lightsManual, blink = (T.simT % 0.8) < 0.4 ? 1 : 0;
    tgt.a.lamp.setXYZW(idx, lights ? 1 : 0, this.brakeOn || this.reversing ? 1 : 0, this.indicator < 0 ? blink : 0, this.indicator > 0 ? blink : 0);
    // wheels: no roll; front pair steered
    const W = D.wheels[ti]; let wi = idx * 4;
    const mBody = T._m2; q.setFromEuler(e.set(0, -this.h, this.pitch * 0.3, 'YZX')); mBody.compose(v.set(this.x, this.y + T.y0, this.z), q, T._sv);
    const mw = this._mw || (this._mw = new THREE.Matrix4()), qw = this._qw || (this._qw = new THREE.Quaternion()), ew = this._ew || (this._ew = new THREE.Euler()), vw = this._vw || (this._vw = new THREE.Vector3());
    for (let a = 0; a < 2; a++) for (const s of [-1, 1]) {
      const st = a === 1 ? -this.steer : 0;
      qw.setFromEuler(ew.set(0, (s < 0 ? Math.PI : 0) + st, (s < 0 ? 1 : -1) * this.spin, 'YXZ'));
      mw.compose(vw.set((t.axles[a] - 0.5) * t.L, t.R, s * (t.W / 2 - t.tw / 2 - 0.02)), qw, T._sv); mw.premultiply(mBody);
      mw.toArray(W.m.instanceMatrix.array, wi++ * 16);
    }
    const sh = D.shadow; const sIdx = T.drawStats ? 0 : 0; void sIdx;
    const ns = Math.min(1199, D.shadow.count >= 0 ? (this._shIdx = D.shadow.count) : 0); void ns;
    q.setFromEuler(e.set(0, -this.h, 0)); m.compose(v.set(this.x, this.y + T.y0 + 0.03, this.z), q, (T._s2 = T._s2 || new THREE.Vector3()).set(t.L * 1.12, 1, t.W * 1.3));
    // (the shadow slot after the traffic's)
    this._shadowM = this._shadowM || new THREE.Matrix4(); this._shadowM.copy(m);
    // headlight beams
    const on = lights, beams = D.beams;
    for (let i = 0; i < 2; i++) {
      const sl = beams[i]; sl.visible = on; sl.intensity = on ? 900 : 0;
      const side = i ? 1 : -1, hx = Math.cos(this.h), hz = Math.sin(this.h);
      sl.position.set(this.x + hx * t.L * 0.48 - hz * side * 0.6, this.y + T.y0 + 0.75, this.z + hz * t.L * 0.48 + hx * side * 0.6);
      sl.target.position.set(this.x + hx * 30 - hz * side * 1.0, this.y + T.y0 - 0.4, this.z + hz * 30 + hx * side * 1.0);
    }
  }
  // the cameras: chase (a spring arm behind, the view widening with speed) and bonnet
  updateCamera(cam, dt) {
    if (!this.active) return;
    const t = this.t, hx = Math.cos(this.h), hz = Math.sin(this.h), sp = Math.abs(this.vf), T = this.T;
    const y = this.y + T.y0;
    if (this.camMode === 'bonnet') {
      const ax = (t.gh[1] - 0.5) * t.L - 0.25, ay = (t.key === 'bus' || t.key === 'lorry' ? t.H - 0.6 : t.H - 0.12);
      cam.position.set(this.x + hx * ax, y + ay, this.z + hz * ax);
      cam.up.set(0, 1, 0);
      cam.lookAt(this.x + hx * (ax + 20), y + ay - 0.6 + this.pitch * 8, this.z + hz * (ax + 20));
      cam.rotateZ(-this.roll * 0.6);
      cam.fov = 70; cam.updateProjectionMatrix();
      this.camInit = false;
      return;
    }
    const back = t.L * 0.5 + 4.8 + Math.min(4, sp * 0.06) + (t.key === 'bus' || t.key === 'lorry' ? 5 : 0), up = t.H + 1.25 + (t.key === 'bus' ? 1.5 : 0);
    // look along the velocity a little when sliding
    const vdir = sp > 3 ? Math.atan2(this.vz, this.vx) : this.h, blend = this.h + Math.atan2(Math.sin(vdir - this.h), Math.cos(vdir - this.h)) * 0.35;
    const want = new THREE.Vector3(this.x - Math.cos(blend) * back, y + up, this.z - Math.sin(blend) * back);
    if (!this.camInit) { this.camPos.copy(want); this.camInit = true; }
    const k = 1 - Math.exp(-dt * 7);
    this.camPos.lerp(want, k);
    this.camPos.y = Math.max(this.camPos.y, y + 1.2);
    cam.position.copy(this.camPos);
    cam.up.set(0, 1, 0);
    cam.lookAt(this.x + hx * 5, y + 1.0, this.z + hz * 5);
    cam.fov = 58 + Math.min(16, sp * 0.33); cam.updateProjectionMatrix();
  }
}
// oriented-box overlap (SAT in 2D); returns the push for box A out of box B, or null
function obbPush(ax, az, ah, al, aw, bx, bz, bh, bl, bw) {
  const axes = [[Math.cos(ah), Math.sin(ah)], [-Math.sin(ah), Math.cos(ah)], [Math.cos(bh), Math.sin(bh)], [-Math.sin(bh), Math.cos(bh)]];
  const dx = ax - bx, dz = az - bz; let best = Infinity, bn = null;
  const ra = (n) => al * Math.abs(axes[0][0] * n[0] + axes[0][1] * n[1]) + aw * Math.abs(axes[1][0] * n[0] + axes[1][1] * n[1]);
  const rb = (n) => bl * Math.abs(axes[2][0] * n[0] + axes[2][1] * n[1]) + bw * Math.abs(axes[3][0] * n[0] + axes[3][1] * n[1]);
  for (const n of axes) {
    const d = dx * n[0] + dz * n[1], o = ra(n) + rb(n) - Math.abs(d);
    if (o <= 0) return null;
    if (o < best) { best = o; bn = d < 0 ? [-n[0], -n[1]] : n; }
  }
  return [bn[0] * best, bn[1] * best];
}
export { obbPush };

// =====================================================================================================================
// THE SOUND (WebAudio, synthesised: nobody has listened to it yet). Behind a mute flag, off until enable() is called
// from a click or key (browsers need a gesture). The player's engine (two oscillators, a filter that opens with the
// throttle, the pitch from the revs in an automatic gearbox), tyre squeal (filtered noise by the slide), the horn (two
// notes), a bump, and the traffic's hum (brown noise, louder with more cars near you).
// =====================================================================================================================
export class CitySound {
  constructor(T) { this.T = T; this.muted = true; this.ctx = null; this.hornT = 0; }
  enable() {
    if (this.ctx) { this.ctx.resume(); this.muted = false; this.master.gain.value = 0.7; return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const ctx = this.ctx = new AC(); this.muted = false;
    this.master = ctx.createGain(); this.master.gain.value = 0.7; this.master.connect(ctx.destination);
    const noise = (brown) => { const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = b.getChannelData(0); let last = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w; } const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.start(); return s; };
    // engine
    this.eGain = ctx.createGain(); this.eGain.gain.value = 0; this.eFilt = ctx.createBiquadFilter(); this.eFilt.type = 'lowpass'; this.eFilt.frequency.value = 500;
    this.o1 = ctx.createOscillator(); this.o1.type = 'sawtooth'; this.o2 = ctx.createOscillator(); this.o2.type = 'square';
    const g2 = ctx.createGain(); g2.gain.value = 0.35;
    this.o1.connect(this.eFilt); this.o2.connect(g2); g2.connect(this.eFilt); this.eFilt.connect(this.eGain); this.eGain.connect(this.master); this.o1.start(); this.o2.start();
    // tyres
    this.tGain = ctx.createGain(); this.tGain.gain.value = 0; const tf = ctx.createBiquadFilter(); tf.type = 'bandpass'; tf.frequency.value = 1400; tf.Q.value = 3;
    noise(false).connect(tf); tf.connect(this.tGain); this.tGain.connect(this.master);
    // the traffic's hum
    this.hGain = ctx.createGain(); this.hGain.gain.value = 0; const hf = ctx.createBiquadFilter(); hf.type = 'lowpass'; hf.frequency.value = 380;
    noise(true).connect(hf); hf.connect(this.hGain); this.hGain.connect(this.master);
    // horn
    this.hornGain = ctx.createGain(); this.hornGain.gain.value = 0; const hl = ctx.createBiquadFilter(); hl.type = 'lowpass'; hl.frequency.value = 2200;
    for (const f of [392, 494]) { const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = f; o.connect(hl); o.start(); }
    hl.connect(this.hornGain); this.hornGain.connect(this.master);
  }
  mute(m = true) { this.muted = m; if (this.master) this.master.gain.value = m ? 0 : 0.7; }
  player(P, dt) {
    if (!this.ctx || this.muted) return;
    const sp = Math.abs(P.vf), bands = [0, 7, 14, 22, 31, 42, 80]; let gI = 1; while (gI < bands.length - 1 && sp > bands[gI]) gI++;
    const lo = bands[gI - 1], hi = bands[gI], frac = (sp - lo) / (hi - lo);
    const rpm = 850 + (gI === 1 ? frac * 3500 : 1900 + frac * 3300) * (P.inp && P.inp.throttle > 0 ? 1 : 0.8);
    P.rpm = rpm; P.gear = gI;
    const f = rpm / 60 * 2, now = this.ctx.currentTime;
    this.o1.frequency.setTargetAtTime(f, now, 0.05); this.o2.frequency.setTargetAtTime(f * 0.5, now, 0.05);
    const thr = P.inp ? P.inp.throttle : 0;
    this.eFilt.frequency.setTargetAtTime(350 + thr * 1400 + rpm * 0.15, now, 0.08);
    this.eGain.gain.setTargetAtTime(P.active ? 0.05 + thr * 0.1 : 0, now, 0.1);
    this.tGain.gain.setTargetAtTime(P.slip > 2.5 && sp > 4 ? Math.min(0.25, (P.slip - 2.5) * 0.06) : 0, now, 0.05);
    this.hornGain.gain.setTargetAtTime(P.inp && P.inp.horn ? 0.12 : 0, now, 0.02);
  }
  horn(x, z) {   // an AI car's horn: short, quieter with distance
    if (!this.ctx || this.muted) return;
    const P = this.T.player, d = P ? Math.hypot(P.x - x, P.z - z) : 50, g = Math.min(0.1, 3 / Math.max(10, d)), now = this.ctx.currentTime;
    this.hornGain.gain.setTargetAtTime(g, now, 0.01); this.hornGain.gain.setTargetAtTime(0, now + 0.35, 0.03);
  }
  bump(k) { if (!this.ctx || this.muted) return; const now = this.ctx.currentTime, ctx = this.ctx; const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = 70; o.frequency.exponentialRampToValueAtTime(30, now + 0.25); g.gain.value = 0.3 * k; g.gain.exponentialRampToValueAtTime(0.001, now + 0.3); o.connect(g); g.connect(this.master); o.start(); o.stop(now + 0.32); }
  update(dt) {
    if (!this.ctx || this.muted) return;
    const T = this.T, cam = T.camera; if (!cam) return;
    const cx = T._camP ? T._camP.x : 0, cz = T._camP ? T._camP.z : 0; let s = 0;
    for (const L of T.nearLinks) for (const l of L.lanes) for (const c of l) { const d = Math.hypot(T.px[c] - cx, T.pz[c] - cz); s += T.v[c] / Math.max(12, d); }
    this.hGain.gain.setTargetAtTime(Math.min(0.35, s * 0.02), this.ctx.currentTime, 0.4);
    if (!(T.player && T.player.active) && this.eGain) this.eGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.1);
  }
}

// =====================================================================================================================
// THE ROAD MESHES (for the test page now and the game later): carriageways, junction boxes, markings, bridge decks and
// their rails and piers, overpass decks. Flat ribbons, merged into a few geometries.
// =====================================================================================================================
export function roadMeshes(G, o = {}) {
  const y0 = o.y0 ?? 0;
  const asphalt = [], mark = [], yellow = [], deck = [], walk = [];
  const ribbon = (arr, pts, offL, offR, lift, cols) => {   // a strip between lateral offsets offL…offR (+ right) along pts [[x,z,y]]
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], d = Math.hypot(dx, dz) || 1, nx = -dz / d, nz = dx / d;
      const pa = (o2, p) => [p[0] + nx * o2, p[2] + y0 + lift, p[1] + nz * o2];
      const A = pa(offL, a), B = pa(offR, a), C = pa(offR, b), Dd = pa(offL, b);
      arr.push(...A, ...B, ...C, ...A, ...C, ...Dd);
    }
  };
  const dashes = (arr, pts, off, dash, gap, w, lift) => {
    // walk along the polyline laying dashes
    let acc = 0, on = true, left = dash;
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); let s = 0;
      while (s < L) {
        const step = Math.min(left, L - s);
        if (on) { const t0 = s / L, t1 = (s + step) / L; const p0 = [a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0, a[2] + (b[2] - a[2]) * t0], p1 = [a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1, a[2] + (b[2] - a[2]) * t1]; ribbon(arr, [p0, p1], off - w / 2, off + w / 2, lift, null); }
        s += step; left -= step; if (left <= 1e-6) { on = !on; left = on ? dash : gap; }
      }
      acc += L;
    }
  };
  const trimPts = (e) => {   // the edge's points between its trims (markings stop at the junction)
    const P = e.pts, cum = [0]; for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const L = cum[cum.length - 1], s0 = e.trimA || 0, s1 = L - (e.trimB || 0), out = [];
    const at = s => { let i = 0; while (i < P.length - 2 && cum[i + 1] < s) i++; const t = (s - cum[i]) / Math.max(1e-6, cum[i + 1] - cum[i]); return [P[i][0] + (P[i + 1][0] - P[i][0]) * t, P[i][1] + (P[i + 1][1] - P[i][1]) * t, P[i][2] + (P[i + 1][2] - P[i][2]) * t]; };
    out.push(at(s0)); for (let i = 0; i < P.length; i++) if (cum[i] > s0 && cum[i] < s1) out.push(P[i]); out.push(at(s1));
    return out;
  };
  const piers = [];
  for (const e of G.edges) {
    const C = CLASSES[e.cls], half = carriageHalf(e.cls), pts = e.pts;
    ribbon(asphalt, pts, -half, half, 0.04, null);
    if (e.road.grid || e.cls === 'broadway' || e.cls === 'avenue') { ribbon(walk, pts, half, half + 3.2, 0.19, null); ribbon(walk, pts, -half - 3.2, -half, 0.19, null); }
    const tp = trimPts(e);
    if (tp.length < 2) continue;
    const n = C.lanes, lw = C.lw;
    if (e.oneway) {
      for (let i = 1; i < n; i++) dashes(mark, tp, -(n * lw) / 2 + i * lw, 3, 9, 0.12, 0.06);
      ribbon(mark, tp, (n * lw) / 2 - 0.06, (n * lw) / 2 + 0.06, 0.06); ribbon(mark, tp, -(n * lw) / 2 - 0.06, -(n * lw) / 2 + 0.06, 0.06);
    } else {
      if (C.med >= 2.5) { ribbon(yellow, tp, -C.med / 2, -C.med / 2 + 0.12, 0.06); ribbon(yellow, tp, C.med / 2 - 0.12, C.med / 2, 0.06); }
      else { ribbon(yellow, tp, -0.2, -0.08, 0.06); ribbon(yellow, tp, 0.08, 0.2, 0.06); }
      for (const sgn of [1, -1]) {
        for (let i = 1; i < n; i++) dashes(mark, tp, sgn * (C.med / 2 + i * lw), 3, 9, 0.12, 0.06);
        const edgeO = C.med / 2 + n * lw; ribbon(mark, tp, sgn > 0 ? edgeO - 0.07 : -edgeO - 0.07, sgn > 0 ? edgeO + 0.07 : -edgeO + 0.07, 0.06);
      }
    }
    // bridges and overpasses: a deck edge, rails, piers
    let inDeck = false;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      if (p[2] > 1.2) {
        if (i + 1 < pts.length && pts[i + 1][2] > 1.2) { ribbon(deck, [p, pts[i + 1]], half, half + 0.5, 0.95, null); ribbon(deck, [p, pts[i + 1]], -half - 0.5, -half, 0.95, null); }
        if (i % 2 === 0) piers.push([p[0], p[1], p[2], half, i + 1 < pts.length ? Math.atan2(pts[i + 1][1] - p[1], pts[i + 1][0] - p[0]) : 0]);
      }
      void inDeck;
    }
  }
  // junction boxes: the convex hull of the trimmed lane ends
  const junc = [];
  for (const n of G.nodes) {
    if (n.degree < 2) continue;
    const ps = [];
    for (const ei of n.edges) {
      const e = G.edges[ei], half = carriageHalf(e.cls), atA = e.a === n.id, P = e.pts, tr = atA ? e.trimA : e.trimB;
      const cum = [0]; for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
      const L = cum[cum.length - 1], s = atA ? tr + 0.3 : L - tr - 0.3;
      let i = 0; while (i < P.length - 2 && cum[i + 1] < s) i++;
      const t = (s - cum[i]) / Math.max(1e-6, cum[i + 1] - cum[i]), x = P[i][0] + (P[i + 1][0] - P[i][0]) * t, z = P[i][1] + (P[i + 1][1] - P[i][1]) * t, y = P[i][2] + (P[i + 1][2] - P[i][2]) * t;
      const dx = P[i + 1][0] - P[i][0], dz = P[i + 1][1] - P[i][1], d = Math.hypot(dx, dz) || 1, nx = -dz / d, nz = dx / d;
      ps.push([x + nx * half, z + nz * half, y], [x - nx * half, z - nz * half, y]);
      // the box's own end (the junction centre side): extend to the node
    }
    if (n.interchange) continue;
    const hull = convexHull(ps); if (hull.length < 3) continue;
    const yAvg = hull.reduce((a, p) => a + p[2], 0) / hull.length;
    for (let i = 1; i + 1 < hull.length; i++) junc.push(hull[0][0], yAvg + y0 + 0.045, hull[0][1], hull[i + 1][0], yAvg + y0 + 0.045, hull[i + 1][1], hull[i][0], yAvg + y0 + 0.045, hull[i][1]);
    // stop lines (signals and stops) and zebra crossings downtown
    if (n.control === 'signal' || n.control === 'allstop' || n.control === 'priority') {
      for (const li of n.inL) {
        const L = G.links[li]; if (n.control === 'priority' && L.appr.major) continue;
        const p = {}; linkPos(L, L.end - 0.4, 0, p);
        const ox = L.oneway ? -(L.n * L.lw) / 2 : 0, wd = L.n * L.lw; void ox;
        const hx = Math.cos(p.h), hz = Math.sin(p.h), nx = -hz, nz = hx, o0 = L.offs[0] - L.lw / 2, o1 = L.offs[L.n - 1] + L.lw / 2;
        const A = [p.x + nx * o0 - hx * 0.25, p.z + nz * o0 - hz * 0.25], B = [p.x + nx * o1 - hx * 0.25, p.z + nz * o1 - hz * 0.25], Cc = [p.x + nx * o1 + hx * 0.25, p.z + nz * o1 + hz * 0.25], D = [p.x + nx * o0 + hx * 0.25, p.z + nz * o0 + hz * 0.25];
        const y = p.y + y0 + 0.07; mark.push(A[0], y, A[1], B[0], y, B[1], Cc[0], y, Cc[1], A[0], y, A[1], Cc[0], y, Cc[1], D[0], y, D[1]);
        if (n.downtown && n.control === 'signal') {   // zebra across the whole carriageway, just past the stop line
          const half = L.half, k0 = L.oneway ? -half : -half;
          for (let off = k0 + 0.4; off < half - 0.3; off += 1.2) {
            const a0 = 1.0, a1 = 3.6;
            const P0 = [p.x + nx * off + hx * a0, p.z + nz * off + hz * a0], P1 = [p.x + nx * (off + 0.6) + hx * a0, p.z + nz * (off + 0.6) + hz * a0], P2 = [p.x + nx * (off + 0.6) + hx * a1, p.z + nz * (off + 0.6) + hz * a1], P3 = [p.x + nx * off + hx * a1, p.z + nz * off + hz * a1];
            mark.push(P0[0], y, P0[1], P1[0], y, P1[1], P2[0], y, P2[1], P0[0], y, P0[1], P2[0], y, P2[1], P3[0], y, P3[1]);
          }
        }
      }
    }
  }
  // interchange slip roads: the right-turn connectors as ribbons
  const slip = [];
  for (const c of G.conns) {
    const n = G.nodes[c.node]; if (!n.interchange || c.turn === 'S') continue;
    const P = []; for (let j = 0; j <= CN; j++) P.push([c.x[j], c.z[j], c.y[j]]);
    ribbon(slip, P, -2.4, 2.4, 0.05, null);
  }
  const mk = (arr) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); g.computeVertexNormals(); return g; };
  const out = new THREE.Group();
  const asphaltMat = new THREE.MeshStandardMaterial({ color: 0x2f3134, roughness: 0.92, metalness: 0.0 });
  out.add(new THREE.Mesh(mk([...asphalt, ...junc, ...slip]), asphaltMat));
  out.add(new THREE.Mesh(mk(walk), new THREE.MeshStandardMaterial({ color: 0x9c9890, roughness: 0.95 })));
  out.add(new THREE.Mesh(mk(mark), new THREE.MeshStandardMaterial({ color: 0xe8e6df, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -1 })));
  out.add(new THREE.Mesh(mk(yellow), new THREE.MeshStandardMaterial({ color: 0xd9a82a, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -1 })));
  out.add(new THREE.Mesh(mk(deck), new THREE.MeshStandardMaterial({ color: 0xb9b4a8, roughness: 0.8 })));
  // piers: concrete columns down to the water
  if (piers.length) {
    const pg = new THREE.BoxGeometry(1.6, 1, 1.6); pg.translate(0, 0.5, 0);
    const pm = new THREE.InstancedMesh(pg, new THREE.MeshStandardMaterial({ color: 0xa8a398, roughness: 0.9 }), piers.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
    piers.forEach(([x, z, y, half, h], i) => { q.setFromEuler(e.set(0, -h, 0)); m.compose(v.set(x, y0 - 3, z), q, s.set(1.1, y + 3 - 0.9, half * 1.25)); pm.setMatrixAt(i, m); });
    out.add(pm);
    // the deck's underside / edge beam
    const beam = [];
    for (const e of G.edges) { const half = carriageHalf(e.cls); for (let i = 0; i + 1 < e.pts.length; i++) { const a = e.pts[i], b = e.pts[i + 1]; if (a[2] > 1.2 && b[2] > 1.2) { ribbon(beam, [a, b], -half - 0.5, half + 0.5, -0.9, null); } } }
    const bg = mk(beam); out.add(new THREE.Mesh(bg, new THREE.MeshStandardMaterial({ color: 0x8f8a80, roughness: 0.9, side: THREE.DoubleSide })));
  }
  return out;
}
function convexHull(P) {
  const pts = P.map(p => p).sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (pts.length < 3) return pts;
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const p of pts) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  up.pop(); lo.pop(); return lo.concat(up);
}

// =====================================================================================================================
// THE CHECKS: T.check() → { pass, rows: [{check, pass, detail}] }. Long runs use a second, undrawn copy of the traffic.
// =====================================================================================================================
export async function runChecks(T, o = {}) {
  T.busy = true;
  try { return await runChecksInner(T, o); } finally { T.busy = false; }
}
async function runChecksInner(T, o) {
  const rows = [], G = T.G, log = o.log || (() => {}), add = (check, pass, detail) => { rows.push({ check, pass: !!pass, detail }); log((pass ? 'PASS ' : 'FAIL ') + check + ' | ' + detail); };
  const yieldUI = () => new Promise(r => { const ch = new MessageChannel(); ch.port1.onmessage = () => r(); ch.port2.postMessage(0); });   // lets the page breathe (not game timing)
  // 1. the lane graph: connected, and the map's roads all in it
  {
    const N = G.links.length, adj = Array.from({ length: N }, () => []), radj = Array.from({ length: N }, () => []);
    for (const mv of G.moves) { adj[mv.inLink].push(mv.outLink); radj[mv.outLink].push(mv.inLink); }
    const reach = (start, A) => { const seen = new Uint8Array(N), st = [start]; seen[start] = 1; let k = 1; while (st.length) { const i = st.pop(); for (const j of A[i]) if (!seen[j]) { seen[j] = 1; k++; st.push(j); } } return k; };
    const f = reach(0, adj), b = reach(0, radj);
    add('lane graph strongly connected (every link reaches every other)', f === N && b === N, `${N} links, ${G.nodes.length} junctions, ${G.conns.length} lane connectors; forward ${f}/${N}, back ${b}/${N}`);
    const roadsIn = new Set(G.edges.map(e => e.road.id)), mapRoads = T.M.roads.map(r => r.id), missing = mapRoads.filter(id => !roadsIn.has(id));
    let mapLen = 0, edgeLen = 0; for (const r of G.roads) mapLen += r.len; for (const e of G.edges) edgeLen += e.len;
    add('every map road (and the grid by its rule) is in the graph; lengths match', !missing.length && Math.abs(edgeLen / mapLen - 1) < 0.02, `${mapRoads.length - missing.length}/${mapRoads.length} outline roads${missing.length ? ' missing ' + missing.join(',') : ''}, ${G.roads.length - mapRoads.length} grid lines; road ${(mapLen / 1000).toFixed(1)} km, edges ${(edgeLen / 1000).toFixed(1)} km (junction overlaps excepted)`);
    const bridgesMap = T.M.roads.reduce((a, r) => a + (r.bridgeNames || []).length, 0), spans = G.roads.reduce((a, r) => a + r.spans.length, 0);
    add('bridges: a raised span for each named bridge', spans >= bridgesMap, `${spans} spans found over water for ${bridgesMap} named bridges`);
  }
  // 2. the signals never show conflicting greens
  {
    let bad = 0, nSig = 0, tested = 0;
    for (const n of G.nodes) {
      if (n.control !== 'signal') continue; nSig++;
      for (let t = 0; t < n.cycle * 2; t += 0.5) {
        const greens = n.appr.filter(a => signalState(n, t, a.axis) === 2).map(a => G.links[a.link]);
        tested++;
        for (let i = 0; i < greens.length; i++) for (let j = i + 1; j < greens.length; j++) {
          const A = greens[i], B = greens[j], ia = A.px.length - 1, ib = B.px.length - 1;
          if (Math.abs(A.tx[ia] * B.tx[ib] + A.tz[ia] * B.tz[ib]) < 0.75) bad++;
        }
      }
    }
    add('signals: no two crossing approaches green at once', bad === 0, `${nSig} signalled junctions sampled every 0.5 s over two cycles (${tested} samples): ${bad} conflicts`);
  }
  // a second traffic (no drawing) for the long runs, same seed
  const mk = (seed) => new Traffic({ map: T.M, graph: T.G, seed, render: false });
  const fresh = () => { const U = mk(T.seed); U.G = T.G; return U; };
  // the graph is shared: clear the runtime state on it before each run
  const clearGraph = () => { for (const L of G.links) { for (const l of L.lanes) l.length = 0; for (const l of L.ghosts) l.length = 0; L.parked.length = 0; L.near = false; } for (const c of G.conns) c.list.length = 0; for (const n of G.nodes) n.box.length = 0; for (const s of G.spaces) { s.occ = 0; s.car = -1; s.trip = -1; } for (const l of G.lots) { l.trips = 0; l.count = 0; } };
  const saved = T.snapshotForChecks ? null : null; void saved;
  const focusDT = { x: 30, z: -60 };
  // 3. no overlaps, no car out of its lane, over long runs at several hours
  const ovRows = [];
  let worst = 0, laneBad = 0, totalChecks = 0, emerg = 0;
  for (const hour of o.hours || [3, 8, 12, 17.5]) {
    clearGraph(); const U = fresh(); U.camera = null; U.focus = { ...focusDT }; U.setTime(hour, { weekend: false }); U.snap();
    const secs = o.secs || 150, dt = 1 / 30;
    let ov = 0;
    log('run ' + hour);
    for (let k = 0; k < secs / dt; k++) {
      U.step(dt);
      if (k % 15 === 0) { U.poseAll(); const r = overlapCount(U); ov += r.n; worst = Math.max(worst, r.depth); laneBad += laneViolations(U); totalChecks++; }
      if (k % 600 === 0) await yieldUI();
    }
    emerg += U.stats.emergency;
    ovRows.push(`${clock12(hour)}: ${U.counts().near} near, ${ov} overlaps`);
  }
  add('near cars never overlap (oriented boxes, 0.1 m slack) over long runs', worst === 0, `${(o.secs || 150)} s simulated at each of ${ovRows.join('; ')}; ${totalChecks} sweeps; hard-floor braking events ${emerg}`);
  add('every car stays in its lane (lane index, offset and s in range)', laneBad === 0, `${laneBad} violations over the same runs`);
  // 4. counts follow the curve in the right order at 3:00 am, 8:00 am, noon, 5:30 pm, 7:15 pm
  {
    clearGraph(); const U = fresh(); U.focus = { ...focusDT };
    const hours = [3, 8, 12, 17.5, 19.25], got = [], want = [], nearC = [];
    for (const h of hours) {
      U.setTime(h, { weekend: false }); U.snap();
      for (let k = 0; k < 20 * 30; k++) U.step(1 / 30);
      const c = U.counts(); got.push(c.total); nearC.push(c.near);
      let w = 0; for (const L of G.links) w += U.targetCount(L) * L.n; want.push(w);
    }
    const rank = a => a.map((v, i) => i).sort((i, j) => a[i] - a[j]);
    const ok = rank(got).join() === rank(want).join();
    add('car counts follow the demand curve (order at 3 am, 8 am, noon, 5:30 pm, 7:15 pm)', ok, hours.map((h, i) => `${clock12(h)} ${got[i]} (curve ${Math.round(want[i])}, near downtown ${nearC[i]})`).join('; '));
    T.countsAt = hours.map((h, i) => ({ time: clock12(h), total: got[i], curve: Math.round(want[i]), near: nearC[i] }));
  }
  // 5. a trip from a suburb to Broadway arrives and parks (followed by the near zone at the end)
  {
    clearGraph(); const U = fresh(); U.setTime(17.0, { weekend: false }); U.focus = { x: 120, z: -110 }; U.snap();
    let arrived = null;
    const lot = G.lots.find(l => l.id === 'lot-southside') || G.lots.find(l => l.zone === 'suburb-house');
    const tr = U.tripRequest({ from: lot.id, to: { x: 100, z: -60 }, depart: 17.0, kind: 'theatre', onArrive: a => arrived = a });
    let secs = 0; const dt = 1 / 20;
    let nextLog = 0;
    while (!arrived && secs < 3600) { U.step(dt); U.hour = 17 + secs / 3600; secs += dt; if (secs >= nextLog) { nextLog += 120; log(`trip t=${secs.toFixed(0)} state ${tr.state} leg ${tr.leg}/${tr.route.length} car ${tr.car} mode ${tr.car >= 0 ? U.mode[tr.car] : '-'} link ${tr.car >= 0 ? U.link[tr.car] : '-'} s ${tr.car >= 0 ? U.s[tr.car].toFixed(1) : '-'} v ${tr.car >= 0 ? U.v[tr.car].toFixed(1) : '-'}`); await yieldUI(); } }
    const sp = tr.space >= 0 ? G.spaces[tr.space] : null;
    add('a trip from a suburb to Broadway arrives and parks', !!arrived && (sp ? sp.occ === 2 : true), arrived ? `${lot.name} → ${sp ? 'a kerb space on ' + (G.edges[G.links[sp.link].edge].road.name) : tr.to}: ${tr.route.length} links, departed ${clock12(17)}, arrived ${arrived.time} (${(secs / 60).toFixed(1)} min), ${sp ? 'parked (space ' + sp.id + ', ' + (U.mode[tr.car] === 3 ? 'drawn' : 'far') + ')' : 'in the car park'}` : `not arrived after ${secs.toFixed(0)} s (state ${tr.state}, leg ${tr.leg}/${tr.route ? tr.route.length : 0})`);
    T.tripResult = { arrived: !!arrived, mins: secs / 60, route: tr.route ? tr.route.length : 0 };
  }
  // 6. the far layer conserves cars (demand frozen, the focus moving through the city)
  {
    clearGraph(); const U = fresh(); U.setTime(12, { weekend: false }); U.focus = { x: 0, z: 0 }; U.snap(); U.freezeDemand = true;
    log('conservation'); const c0 = U.counts().total; let minC = c0, maxC = c0;
    const path = [[0, 0], [-1500, 400], [-3000, 500], [1000, 3600], [4800, 2000], [4800, -3000], [0, -6200], [0, 0]];
    for (let k = 0; k < 60 * 20; k++) { if (k % 150 === 0) { log('cons ' + k); await yieldUI(); } const p = path[Math.floor(k / 150) % path.length]; U.focus = { x: p[0], z: p[1] }; if (k % 150 === 0) U.updateNear(true); U.step(1 / 20); if (k % 50 === 0) { const c = U.counts().total; minC = Math.min(minC, c); maxC = Math.max(maxC, c); } }
    const c1 = U.counts().total;
    add('far layer conserves cars (demand frozen, near zone moving)', c0 === c1 && minC === maxC, `${c0} cars at the start, ${c1} after 60 s with the near zone jumping round 8 places (min ${minC}, max ${maxC}); ${U.stats.conversions} near/far hand-overs`);
  }
  // 7. deterministic from a seed
  {
    const run = () => { clearGraph(); const U = fresh(); U.setTime(17.5, { weekend: false }); U.focus = { ...focusDT }; U.snap(); for (let k = 0; k < 40 * 30; k++) U.step(1 / 30); U.poseAll(); let h = 0; for (let c = 0; c < U.CAP; c++) if (U.mode[c]) h = (h * 31 + Math.round(U.s[c] * 100) + U.link[c] * 7 + U.mode[c]) >>> 0; return h; };
    log('determinism'); const a = run(), b = run();
    add('deterministic from the seed (two runs, 40 s at 5:30 pm)', a === b, `state hash ${a.toString(16)} / ${b.toString(16)}`);
  }
  clearGraph();
  T.snap();
  // 8. the frame cost (real requestAnimationFrame frames, counted)
  T.busy = false;
  if (o.frameCost !== false && typeof requestAnimationFrame !== 'undefined' && T.draw) {
    const fc = await frameCost(T, o.frames || 120);
    T.lastFrameCost = fc;
    add(`frame cost inside the budget (${BUDGET.ms} ms of traffic per frame at the evening peak downtown)`, fc.trafficMs <= BUDGET.ms, `${fc.frames} rAF frames in ${(fc.wallMs / 1000).toFixed(1)} s (${fc.fps.toFixed(0)} fps); traffic update ${fc.trafficMs.toFixed(2)} ms/frame (sim ${fc.simMs.toFixed(2)}, draw prep ${(fc.trafficMs - fc.simMs).toFixed(2)}); ${fc.near} near + ${fc.far} far cars, ${fc.drawn} drawn; ${fc.per100.toFixed(2)} ms per 100 near cars`);
  }
  return { pass: rows.every(r => r.pass), rows };
}
export const BUDGET = { ms: 3.0, drawCalls: 40, note: 'CPU time in T.update per frame, downtown at the evening peak, on the test machine' };
function overlapCount(U) {
  const cells = new Map(), ids = [];
  for (let c = 0; c < U.CAP; c++) { const m = U.mode[c]; if (m !== 2 && m !== 3) continue; ids.push(c); const k = Math.floor(U.px[c] / 12) * 100003 + Math.floor(U.pz[c] / 12); let l = cells.get(k); if (!l) cells.set(k, l = []); l.push(c); }
  let n = 0, depth = 0;
  for (const c of ids) {
    const kx = Math.floor(U.px[c] / 12), kz = Math.floor(U.pz[c] / 12), A = TYPES[TYPE_KEYS[U.type[c]]];
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const d of cells.get((kx + i) * 100003 + kz + j) || []) {
      if (d <= c || Math.abs(U.py[c] - U.py[d]) > 3) continue;
      const B = TYPES[TYPE_KEYS[U.type[d]]];
      const p = obbPush(U.px[c], U.pz[c], U.hd[c], A.L / 2 - 0.1, A.W / 2 - 0.1, U.px[d], U.pz[d], U.hd[d], B.L / 2 - 0.1, B.W / 2 - 0.1);
      if (p) { n++; depth = Math.max(depth, Math.hypot(p[0], p[1])); }
    }
  }
  return { n, depth };
}
function laneViolations(U) {
  let bad = 0;
  for (let c = 0; c < U.CAP; c++) {
    if (U.mode[c] !== 2) continue;
    if (U.conn[c] >= 0) { const cn = U.G.conns[U.conn[c]]; if (U.cs[c] < -0.01 || U.cs[c] > cn.len + 0.01) bad++; continue; }
    const L = U.G.links[U.link[c]];
    if (U.lane[c] < 0 || U.lane[c] >= L.n) { bad++; continue; }
    if (U.s[c] < -1 || U.s[c] > L.len + 0.01) bad++;
    const lim = U.phase[c] === PH.PULLIN ? 6 : L.lw * 1.05; if (Math.abs(U.lat[c]) > lim) bad++;
  }
  return bad;
}
async function frameCost(T, frames) {
  let n = 0, simMs = 0, totMs = 0; const t0 = performance.now();
  const near0 = T.counts();
  await new Promise(res => { const f = () => { if (T.lastMs) { simMs += T.lastMs.sim; totMs += T.lastMs.total; } n++; if (n >= frames) res(); else requestAnimationFrame(f); }; requestAnimationFrame(f); });
  const wall = performance.now() - t0, c = T.counts();
  return { frames: n, wallMs: wall, fps: n / (wall / 1000), simMs: simMs / n, trafficMs: totMs / n, near: c.near, far: c.far, drawn: (T.drawStats.hi || 0) + (T.drawStats.lo || 0), per100: (totMs / n) / Math.max(1, (c.near + near0.near) / 2) * 100 };
}
Traffic.prototype.check = function (o) { return runChecks(this, o); };

export async function createTraffic(opts) {
  let map = opts.map;
  if (!map) map = await (await fetch(opts.mapUrl || 'assets/city/city-map.json')).json();
  const T = new Traffic({ ...opts, map });
  if (opts.date) T.setTime(opts.date);
  T.snap();
  return T;
}
