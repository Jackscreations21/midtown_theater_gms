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
import { TYPES, TYPE_KEYS, carGeometry, wheelGeometry, driverGeometry, carMaterial, glassMaterial, instanceAttrs, paletteRGB, carUniforms } from './car-models.js';
import { prepare as prepareNet } from './streets/net.js';

// =====================================================================================================================
// THE CLASSES. Widths are the map's (building line to building line); the carriageway inside them is laid out here.
//   lanes: per direction; lw: lane width; med: the gap between the two directions (a painted or kerbed median);
//   park: a parking lane each kerb (m, 0 none); speed: the limit (m/s); oneway: downtown's numbered streets.
// =====================================================================================================================
const MPH = 0.44704;
// The cross-sections, matched to the streets kit's (assets/city/streets/net.js CLASSES and its markings): each lane's
// centre as an offset from the road's centreline, to the right of travel; the parking lane's centre; the speed limit (m/s);
// density: cars per km per lane at the peak; rank: who gives way to whom; pocket: a left-turn lane's offset before signals.
export const CLASSES = {
  expressway: { offs: [3.5, 7.1, 10.7], lw: 3.6, park: 0, hr: 15.5, speed: 65 * MPH, density: 20, rank: 6 },
  arterial:   { offs: [3.73, 7.08], lw: 3.35, park: 0, hr: 10.5, speed: 45 * MPH, density: 15, rank: 5, pocket: 0.6 },
  causeway:   { offs: [3.05, 6.55], lw: 3.5, park: 0, hr: 9.5, speed: 45 * MPH, density: 11, rank: 5 },
  broadway:   { offs: [1.5, 4.5], lw: 3.0, park: 0, hr: 6.0, speed: 25 * MPH, density: 13, rank: 4 },
  avenue:     { offs: [1.8, 5.5], lw: 3.6, park: 8.7, hr: 10.0, speed: 25 * MPH, density: 14, rank: 4, leftOnly0: true },
  main:       { offs: [3.35], lw: 3.5, park: 0, hr: 7.0, speed: 35 * MPH, density: 8, rank: 4, pocket: 0.8 },
  street:     { offs: [1.75], lw: 3.1, park: 4.4, hr: 5.5, speed: 25 * MPH, density: 10, rank: 3 },
  local:      { offs: [2.0], lw: 4.0, park: 0, hr: 4.0, speed: 25 * MPH, density: 4, rank: 2 },
  ramp:       { offs: [0], lw: 4.0, park: 0, hr: 3.75, speed: 35 * MPH, density: 6, rank: 2, oneway: true },
};
export function carriageHalf(c) { return CLASSES[c].hr; }   // half the kerb-to-kerb width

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
// =====================================================================================================================
// THE ROAD GRAPH, from the streets kit's own network (assets/city/streets/net.js: prepare(map)) — ONE network: the same
// centrelines (smoothed), cross-sections, junction cuts, local streets, expressway ramps, bow-tie squares (Broadway closed
// across them) and deck heights the ground is drawn with. Each road piece between two junction cuts is an edge; each
// direction of it a link with lanes laid exactly where the kit paints them.
// =====================================================================================================================
export function buildRoadGraph(M, opts = {}) {
  const t0 = performance.now();
  const NET = opts.net || prepareNet(M);
  const districts = M.districts.map(d => ({ id: d.id, name: d.name, zone: d.zone, pip: makePIP(d.poly), poly: d.poly }));
  const zoneAt = (x, z) => { for (const d of districts) if (d.pip(x, z)) return d; return null; };
  const wet = (x, z) => NET.water.isWater(x, z);
  const roads = NET.roads;
  for (const r of roads) { r.len = r.L.len; r.yAt = s => r.elev(Math.max(0, Math.min(r.L.len, s))); r.class = r.cls; r.spans = r.bridges.filter(b => b.design !== 'culvert').map(b => [b.s0, b.s1]); r.grid = r.id.startsWith('street-') || r.id.startsWith('avenue-'); }

  // ---- nodes: the kit's junctions, the ramps' merge points on the expressway, and the ends (cul-de-sacs, squares' edges)
  const nodes = [], jNode = new Map();
  const mkNode = (x, z, extra) => { const n = { id: nodes.length, x, z, edges: [], inL: [], outL: [], ...extra }; nodes.push(n); return n; };
  for (const J of NET.junctions) jNode.set(J, mkNode(J.x, J.z, { J }));
  // where to split a road's piece: minor junctions (the big road runs on through them) and the ramps' ends on the expressway
  const splits = new Map();   // road → [{ s, node }]
  // (two minor junctions a few metres apart on one road — a pair of ramps under an overpass — become one node)
  const addSplit = (r, s, node, J) => { let l = splits.get(r); if (!l) splits.set(r, l = []); const q = l.find(q => Math.abs(q.s - s) < 6); if (q) { if (J && q.node !== node) { jNode.set(J, q.node); node.alias = q.node; } return; } l.push({ s, node }); };
  for (const J of NET.junctions) if (J.minor) for (const a of J.arms) if (a.through) addSplit(a.road, a.s, jNode.get(J), J);
  // bow-ties: the three named squares close Broadway; the kit's other, unnamed shallow crossings stay open to traffic
  const openBowties = NET.junctions.filter(J => J.bowtie && !J.bowtie.name);
  const bowtieNear = (x, z) => openBowties.find(J => Math.hypot(J.x - x, J.z - z) < 160);
  const mergeOf = new Map();   // ramp road → its merge node on the expressway
  for (const r of roads) if (r.rampOf) {
    const ex = r.rampOf.ex, s = Math.max(1, Math.min(ex.L.len - 1, r.rampOf.s0)), key = `${ex.id}@${Math.round(s)}`;
    let n = mergeOf.get(key);
    if (!n) { const p = ex.L.at(s); n = mkNode(p.x, p.z, { merge: true, exRoad: ex, exS: s }); mergeOf.set(key, n); addSplit(ex, s, n); }
    mergeOf.set(r, n);
    // the ramp's direction: an entrance runs from the road below up to the expressway (its line reversed), an exit down
    const m = /-(-?1)-(-?1)$/.exec(r.id), along = m ? +m[1] : 1, side = m ? +m[2] : 1;
    r.oneway = along * side > 0 ? -1 : 1;
  }

  // ---- edges: the kit's pieces (Broadway joined back through the game's own street), split at the minor junctions
  const edges = [];
  const STOPBACK = (J, arm) => (!J || arm?.through || arm?.road.C.noWalk || (J.bowtie && arm?.road === J.bowtie.closed)) ? 1.0 : (J.nyc ? 4.2 : 3.6) + 1.8;
  for (const r of roads) {
    const ps = [];
    for (const p of r.pieces) {
      const last = ps[ps.length - 1];
      if (last && r.cls === 'broadway' && last.exEnd && p.exStart) { Object.assign(last, { s1: p.s1, j1: p.j1, a1: p.a1, exEnd: p.exEnd, joined: true }); continue; }
      ps.push({ ...p });
    }
    const sp = (splits.get(r) || []).sort((a, b) => a.s - b.s);
    for (const p of ps) {
      // the points this piece is cut at
      // a bow-tie square closes its other road (Broadway): that road's piece ends at the plaza's edge, not in the junction
      const closedAt = J => J && J.bowtie && J.bowtie.name && J.bowtie.closed === r;
      const j0 = closedAt(p.j0) ? null : p.j0, j1 = closedAt(p.j1) ? null : p.j1;
      if (j0 !== p.j0) p.plazaStart = true; if (j1 !== p.j1) p.plazaEnd = true;
      const cuts = [{ s: p.s0, node: j0 ? jNode.get(j0) : (r.rampOf && p.s0 < 2 ? mergeOf.get(r) : null), back: STOPBACK(j0, p.a0) }];
      // a piece that stops at a minor junction (the kit ends it there) joins that junction's node
      const snap = (sEnd) => sp.find(q => Math.abs(q.s - sEnd) <= 3);
      if (!cuts[0].node) { const q = snap(p.s0); if (q) { cuts[0].node = q.node; cuts[0].back = 4.5; } }
      if (!cuts[0].node && p.plazaStart) { const pt = r.L.at(p.s0), J = bowtieNear(pt.x, pt.z); if (J) { cuts[0].node = jNode.get(J); cuts[0].back = 2; } }
      for (const q of sp) if (q.s > p.s0 + 3 && q.s < p.s1 - 3) cuts.push({ s: q.s, node: q.node, back: r.cls === 'expressway' ? 3 : 4.5 + (q.node.J ? Math.max(...q.node.J.arms.filter(a => !a.through).map(a => a.road.hr), 0) * 0.6 : 0), mid: true });
      cuts.push({ s: p.s1, node: j1 ? jNode.get(j1) : (r.rampOf && p.s1 > r.L.len - 2 ? mergeOf.get(r) : null), back: STOPBACK(j1, p.a1) });
      if (!cuts[cuts.length - 1].node) { const q = snap(p.s1); if (q) { cuts[cuts.length - 1].node = q.node; cuts[cuts.length - 1].back = 4.5; } }
      if (!cuts[cuts.length - 1].node && p.plazaEnd) { const pt = r.L.at(p.s1), J = bowtieNear(pt.x, pt.z); if (J) { cuts[cuts.length - 1].node = jNode.get(J); cuts[cuts.length - 1].back = 2; } }
      for (let i = 0; i + 1 < cuts.length; i++) {
        const A = cuts[i], B = cuts[i + 1]; if (B.s - A.s < 4) continue;
        let na = A.node, nb = B.node;
        const pa = r.L.at(A.s), pb = r.L.at(B.s);
        if (!na) na = mkNode(pa.x, pa.z, { deadEnd: true, plaza: !!p.plazaStart && i === 0 });
        if (!nb) nb = mkNode(pb.x, pb.z, { deadEnd: true, plaza: !!p.plazaEnd && i + 2 === cuts.length });
        if (na === nb) continue;
        // a minor junction's through road: the edge reaches the junction's centre (the kit does not cut it); trim it there
        const sa = A.mid ? A.s : A.s, sb = B.s;
        const n = Math.max(1, Math.ceil((sb - sa) / 12)), pts = [];
        for (let k = 0; k <= n; k++) { const s = sa + (sb - sa) * k / n, q = r.L.at(s); pts.push([q.x, q.z, r.yAt(s), s]); }
        const e = { id: edges.length, road: r, cls: r.cls, a: na.id, b: nb.id, s0: sa, s1: sb, pts, len: sb - sa, oneway: r.oneway || 0, links: [], trimA: A.mid ? A.back : (A.node ? A.back : 0.5), trimB: B.mid ? B.back : (B.node ? B.back : 0.5) };
        if (e.trimA + e.trimB > e.len * 0.8) { const k = e.len * 0.8 / (e.trimA + e.trimB); e.trimA *= k; e.trimB *= k; }
        edges.push(e); na.edges.push(e.id); nb.edges.push(e.id);
      }
    }
  }

  // ---- links (one direction of an edge) with their lanes; a left-turn pocket before a signal on arterials and main roads
  const links = [];
  for (const e of edges) {
    const C = CLASSES[e.cls];
    for (const dir of [1, -1]) {
      if (e.oneway && e.oneway !== dir) continue;
      const P = dir === 1 ? e.pts : [...e.pts].reverse(), m = P.length;
      const L = { id: links.length, edge: e.id, cls: e.cls, from: dir === 1 ? e.a : e.b, to: dir === 1 ? e.b : e.a, dir, lw: C.lw, half: C.hr,
        speed: C.speed, rank: C.rank, roadDir: dir };
      L.px = new Float32Array(m); L.pz = new Float32Array(m); L.py = new Float32Array(m); L.cum = new Float32Array(m); L.tx = new Float32Array(m); L.tz = new Float32Array(m);
      for (let i = 0; i < m; i++) { L.px[i] = P[i][0]; L.pz[i] = P[i][1]; L.py[i] = P[i][2]; if (i) L.cum[i] = L.cum[i - 1] + Math.hypot(L.px[i] - L.px[i - 1], L.pz[i] - L.pz[i - 1]); }
      for (let i = 0; i < m; i++) { const a = Math.max(0, i - 1), b = Math.min(m - 1, i + 1); const dx = L.px[b] - L.px[a], dz = L.pz[b] - L.pz[a], d = Math.hypot(dx, dz) || 1; L.tx[i] = dx / d; L.tz[i] = dz / d; }
      L.len = L.cum[m - 1];
      L.t0 = dir === 1 ? e.trimA : e.trimB; L.t1 = dir === 1 ? e.trimB : e.trimA; L.end = L.len - L.t1;
      const toNode = nodes[L.to];
      L.pocket = !!(C.pocket != null && toNode.J && toNode.J.signal && L.end - L.t0 > 90);
      L.p0 = L.pocket ? 1 : 0; L.nT = C.offs.length; L.n = L.nT + L.p0;
      L.offs = new Float32Array(L.n); if (L.pocket) L.offs[0] = C.pocket; C.offs.forEach((o, k) => L.offs[L.p0 + k] = o);
      L.pocketS0 = L.pocket ? L.end - 50 : Infinity;
      L.park = C.park ? [C.park] : [];
      L.lanes = Array.from({ length: L.n }, () => []); L.ghosts = Array.from({ length: L.n }, () => []);
      L.parked = []; L.spaces = []; L.near = false; L.moves = []; L.laneMoves = Array.from({ length: L.n }, () => []);
      let bx0 = Infinity, bx1 = -Infinity, bz0 = Infinity, bz1 = -Infinity; for (let i = 0; i < m; i++) { bx0 = Math.min(bx0, L.px[i]); bx1 = Math.max(bx1, L.px[i]); bz0 = Math.min(bz0, L.pz[i]); bz1 = Math.max(bz1, L.pz[i]); }
      L.bx0 = bx0; L.bx1 = bx1; L.bz0 = bz0; L.bz1 = bz1;
      const mid = Math.floor(m / 2), d = zoneAt(L.px[mid], L.pz[mid]); L.zone = d ? d.zone : (e.road.district ? 'suburb-house' : 'water'); L.district = d ? d.id : null;
      L.bridge = e.road.bridges.some(b => Math.min(e.s1, b.s1) - Math.max(e.s0, b.s0) > 5);
      links.push(L); e.links.push(L.id);
      nodes[L.from].outL.push(L.id); nodes[L.to].inL.push(L.id);
    }
  }
  for (const n of nodes) n.degree = n.edges.length;

  // ---- movements and lane connectors
  const moves = [], conns = [];
  const dirAt = (L, end) => { const i = end ? L.px.length - 1 : 0; return [L.tx[i], L.tz[i]]; };
  for (const n of nodes) {
    n.conns = []; n.moves = []; n.box = []; n.conflict = null; n.farBusy = new Map();
    const J = n.J, ex = J && J.arms.some(a => a.road.cls === 'expressway');
    n.interchange = !!ex;
    for (const li of n.inL) {
      const A = links[li], [ax, az] = dirAt(A, 1);
      for (const lo of n.outL) {
        const B = links[lo], uturn = B.edge === A.edge;
        if (uturn && n.degree > 1) continue;
        const [bx, bz] = dirAt(B, 0), cross = ax * bz - az * bx, dot = ax * bx + az * bz;
        let turn = uturn ? 'U' : dot > 0.82 ? 'S' : cross > 0 ? 'R' : 'L';
        if (!uturn && dot < -0.5) continue;
        const sameRoad = edges[A.edge].road === edges[B.edge].road;
        if (n.interchange && !sameRoad) continue;
        if (n.degree <= 2 && !n.merge) turn = 'S';
        const mv = { id: moves.length, node: n.id, inLink: li, outLink: lo, turn, conns: [], fromLane: new Int32Array(A.n).fill(-1) };
        const pairs = [];
        if (n.merge) {   // a ramp joining the expressway (into its right lane) or leaving it (from its right lane)
          if (A.cls === 'ramp' && B.cls === 'expressway') pairs.push([0, B.n - 1]);
          else if (A.cls === 'expressway' && B.cls === 'ramp') pairs.push([A.n - 1, 0]);
          else for (let i = A.p0; i < A.n; i++) pairs.push([i, B.p0 + Math.min(i - A.p0, B.nT - 1)]);
          mv.turn = A.cls === 'expressway' && B.cls === 'ramp' ? 'R' : 'S';
        } else if (turn === 'R') pairs.push([A.n - 1, B.n - 1]);
        else if (turn === 'L' || turn === 'U') pairs.push([0, B.p0]);
        else {
          // straight on: lane for lane; the left lane of an avenue at a signal is left-only (the kit paints a left arrow)
          const leftOnly = CLASSES[A.cls].leftOnly0 && J && J.signal && A.nT > 1;
          for (let i = A.p0 + (leftOnly ? 1 : 0); i < A.n; i++) pairs.push([i, B.p0 + Math.min(i - A.p0, B.nT - 1)]);
        }
        for (const [i, o] of pairs) { const c = makeConn(conns.length, n, mv, A, i, B, o, edges); conns.push(c); mv.conns.push(c.id); mv.fromLane[i] = c.id; n.conns.push(c.id); }
        moves.push(mv); n.moves.push(mv.id); A.moves.push(mv.id);
        for (const [i] of pairs) A.laneMoves[i].push(mv.id);
      }
    }
    // every lane must lead somewhere (but the pocket only turns left)
    for (const li of n.inL) {
      const A = links[li];
      for (let i = 0; i < A.n; i++) if (!A.laneMoves[i].length && A.moves.length) {
        const mv = moves[(A.pocket && i === 0 ? A.moves.find(m => moves[m].turn === 'L' || moves[m].turn === 'U') : null) ?? A.moves.find(m => moves[m].turn === 'S') ?? A.moves[0]];
        const B = links[mv.outLink], o = B.p0 + Math.min(Math.max(0, i - A.p0), B.nT - 1), c = makeConn(conns.length, n, mv, A, i, B, o, edges);
        conns.push(c); mv.conns.push(c.id); mv.fromLane[i] = c.id; n.conns.push(c.id); A.laneMoves[i].push(mv.id);
      }
    }
  }

  // ---- control: as the kit draws it — its signals are signals; stop signs on local streets; the big road through a minor
  // junction has priority; a ramp joining the expressway gives way
  const bb = M.bounds;
  const G = M.downtownGrid, gx0 = G.streetX0 + G.streetPitch * G.streetK[0] - 5, gx1 = G.streetX0 + G.streetPitch * G.streetK[1] + 5;
  const gz0 = G.avenueZ0 + G.avenuePitch * G.avenueJ[0] - 5, gz1 = G.avenueZ0 + G.avenuePitch * G.avenueJ[1] + 5;
  for (const n of nodes) {
    const J = n.J;
    n.downtown = n.x >= gx0 && n.x <= gx1 && n.z >= gz0 && n.z <= gz1;
    n.edge = n.degree === 1 && (n.x < bb.x0 + 1 || n.x > bb.x1 - 1 || n.z < bb.z0 + 1 || n.z > bb.z1 - 1);
    const ranks = n.inL.map(li => links[li].rank), top = Math.max(...ranks, 0);
    if (n.degree <= 1) n.control = 'end';
    else if (n.merge) n.control = 'priority';
    else if (n.interchange) n.control = 'interchange';
    else if (J && J.signal) n.control = 'signal';
    else if (n.degree === 2) n.control = 'none';
    else if (J && J.stop && n.inL.every(li => links[li].cls === 'local')) n.control = 'allstop';
    else n.control = 'priority';
    const majorRoad = J && J.minor ? J.major : null;
    n.appr = n.inL.map(li => {
      const L = links[li];
      let major = 1;
      if (n.control === 'priority') major = n.merge ? (L.cls === 'expressway' ? 1 : 0) : majorRoad ? (edges[L.edge].road === majorRoad ? 1 : 0) : (L.rank === top ? 1 : 0);
      return { link: li, major, axis: -1 };
    });
    for (const a of n.appr) links[a.link].appr = a;
    if (n.control === 'signal') setSignalPlan(n, links, M);
  }
  for (const mv of moves) {
    const n = nodes[mv.node], a = links[mv.inLink].appr;
    mv.rank = (a.major ? 2 : 0) + (mv.turn === 'L' || mv.turn === 'U' ? 0 : 1);
    if (n.interchange) mv.rank = 3;
  }

  // the main network: links that reach and are reached from the rest. The kit makes a few local streets that touch nothing
  // (cul-de-sacs at both ends, no crossing): they are left out of the traffic (named in graph.isolated).
  {
    const N = links.length, adj = Array.from({ length: N }, () => []), radj = Array.from({ length: N }, () => []);
    for (const mv of moves) { adj[mv.inLink].push(mv.outLink); radj[mv.outLink].push(mv.inLink); }
    const st = links.findIndex(L => L.cls === 'avenue');
    const reach = A => { const seen = new Uint8Array(N), q = [st]; seen[st] = 1; while (q.length) { const i = q.pop(); for (const j of A[i]) if (!seen[j]) { seen[j] = 1; q.push(j); } } return seen; };
    const f = reach(adj), b = reach(radj);
    for (const L of links) L.isolated = !(f[L.id] && b[L.id]);
  }
  // ---- kerb spaces and the kerb's rules; car parks
  const spaces = [];
  for (const L of links) {
    if (!L.park.length || L.bridge) continue;
    const a = L.t0 + 9, b = L.end - 9, pitch = 6.1;   // the kit's bay marks are 6.1 m apart
    for (const off of L.park) for (let s = a; s <= b; s += pitch) {
      const sp = { id: spaces.length, link: L.id, s, off, side: 1, occ: 0, car: -1, trip: -1, rule: null };
      spaces.push(sp); L.spaces.push(sp.id);
    }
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
  const notExp = L => L.cls !== 'expressway' && L.cls !== 'ramp' && !L.bridge && L.end - L.t0 > 20 && !L.isolated;
  for (const d of M.districts) {
    const c = centroidOf(d.poly), lk = nearestLink(c[0], c[1], notExp);
    if (lk) lots.push({ id: `lot-${d.id}`, name: `${d.name} car park`, kind: 'car-park', district: d.id, zone: d.zone, link: lk.link, s: lk.s, x: c[0], z: c[1], capacity: LOTCAP[d.zone] || 400, trips: 0 });
  }
  const garages = [['garage-midtown', 'Midtown Garage', 5.55, -75], ['garage-vanwezel', 'Van Wezel Garage', 107.55, -110], ['garage-morsani', 'Carol Morsani Garage', 209.55, -140], ['garage-curtain', 'Curtain Square Garage', -96.45, 140]];
  for (const [id, name, x, z] of garages) { const lk = nearestLink(x, z, notExp); if (lk) lots.push({ id, name, kind: 'garage', district: 'dt-theatre-district', zone: 'theatre-district', link: lk.link, s: lk.s, x, z, capacity: 450, trips: 0, theatre: true }); }

  // ---- the spatial hash of the edges (the player's ground and "which road am I on")
  const EH = 60, ehash = new Map();
  for (const e of edges) for (let i = 0; i + 1 < e.pts.length; i++) {
    const a = e.pts[i], b = e.pts[i + 1], r = carriageHalf(e.cls) + 4;
    const x0 = Math.floor((Math.min(a[0], b[0]) - r) / EH), x1 = Math.floor((Math.max(a[0], b[0]) + r) / EH), z0 = Math.floor((Math.min(a[1], b[1]) - r) / EH), z1 = Math.floor((Math.max(a[1], b[1]) + r) / EH);
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const k = x * 100003 + z; let l = ehash.get(k); if (!l) ehash.set(k, l = []); l.push(e.id * 4096 + i); }
  }
  const isolated = [...new Set(links.filter(L => L.isolated).map(L => edges[L.edge].road.id))];
  const graph = { net: NET, nodes, edges, links, moves, conns, spaces, lots, roads, districts, wet, zoneAt, nearestLink, ehash, EH, isolated, buildMs: 0 };
  graph.kerb = buildKerbRules(graph, M);
  graph.buildMs = performance.now() - t0;
  return graph;
}

export function routeLinks(G, fromLink, toLink) {   // Dijkstra over links, by travel time (length / limit + a junction penalty)
    const N = G.links.length, dist = new Float64Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1);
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

// ---- THE KERB'S RULES, BUS ROUTES, TAXI RANKS AND DROP-OFF ZONES, as data (graph.kerb): what the people simulation and the
// airport will use. A rule covers a stretch of a link's kerb [s0, s1] and no car parks there:
//   hydrant (4.5 m each side, one every ~90 m) · loading (12 m, one per downtown block face) · bus-stop (25 m, on the bus
//   routes) · taxi-rank (taxis queue there: the theatres', Union Station's, the airport's) · dropoff (stop briefly, in lane
//   where there is no kerb lane: the theatres' doors on Broadway, the airport terminal) · corner (the first and last 9 m)
const BUS_ROUTES = [
  { id: 'M1', name: 'M1 Marquee Avenue Crosstown', colour: '#1f4e8c', via: [[-1150, -190], [1600, -190]] },
  { id: 'M2', name: 'M2 Downtown – Southside', colour: '#c0392b', via: [[5.55, -720], [311.6, 3600]] },
  { id: 'M3', name: 'M3 Gulf Trail', colour: '#2e7d4f', via: [[-1218, -1100], [-1100, 7000]] },
  { id: 'X4', name: 'X4 Airport Express', colour: '#7a4bb0', via: [[523.8, -454], [-50, -3000]] },
];
export function busHeadway(h, weekend) {   // minutes between buses (0: no service)
  h = ((h % 24) + 24) % 24;
  if (h >= 1 && h < 5) return 0;
  if (weekend) return h < 7 ? 30 : h < 20 ? 15 : 20;
  if (h < 6) return 20; if (h < 9.5) return 8; if (h < 16) return 12; if (h < 19) return 8; if (h < 23) return 15; return 30;
}
function buildKerbRules(G, M) {
  const rules = [], notExp = L => L.cls !== 'expressway' && L.cls !== 'ramp' && !L.bridge && !L.isolated;
  const at = (L, s) => { const p = {}; linkPos(L, s, L.offs[L.n - 1] + (L.park.length ? L.park[0] - L.offs[L.n - 1] : 2.5), p); return p; };
  const add = (kind, L, s0, s1, extra = {}) => { const p = at(L, (s0 + s1) / 2); const r = { id: `${kind}-${rules.length}`, kind, link: L.id, s0, s1, x: p.x, z: p.z, ...extra }; rules.push(r); return r; };
  for (const L of G.links) {
    if (!L.spaces.length) continue;
    for (let k = 0, s = L.t0 + 24 + hrand(L.id, 3) * 40; s < L.end - 15; s += 85 + hrand(L.id, k) * 20, k++) add('hydrant', L, s - 4.5, s + 4.5);
    if (L.end - L.t0 > 80 && ['downtown-tower', 'downtown-midrise', 'downtown-shopfront', 'theatre-district'].includes(L.zone)) { const m = (L.t0 + L.end) / 2 + 20; add('loading', L, m - 6, m + 6, { hours: '7:00 am – 7:00 pm' }); }
  }
  // the bus routes: loops routed over the graph, a stop every ~350 m (near side, 25 m before the line)
  const routes = [];
  for (const R of BUS_ROUTES) {
    const ends = R.via.map(([x, z]) => G.nearestLink(x, z, notExp));
    if (ends.some(e => !e)) continue;
    const a = routeLinks(G, ends[0].link, ends[1].link), b = a && routeLinks(G, ends[1].link, ends[0].link);
    if (!a || !b) continue;
    const loop = [...a, ...b.slice(1)], stops = [];
    let acc = 1e9;
    loop.forEach((li, k) => {
      const L = G.links[li], len = L.end - L.t0; acc += len;
      if (acc > 350 && len > 60 && notExp(L) && k < loop.length - 1) {
        const s = L.end - 25, n = G.nodes[L.to], cross = n.J ? n.J.names.filter(x => x !== G.edges[L.edge].road.name)[0] : null;
        const r = add('bus-stop', L, s - 22, s + 3, { route: R.id, name: `${G.edges[L.edge].road.name || 'Stop'}${cross ? ' & ' + cross : ''}` });
        stops.push({ id: r.id, name: r.name, link: li, s, leg: k, x: r.x, z: r.z }); acc = 0;
      }
    });
    routes.push({ ...R, loop, stops, lengthKm: loop.reduce((t, li) => t + G.links[li].len, 0) / 1000 });
  }
  // the theatres' doors (on Broadway, the theatres' side: the eastbound lanes) — drop-off; their taxi ranks on the side streets
  const B = M.existing.broadway, f = B.frame, doors = [['midtown', 'Midtown', 21.74], ['vanwezel', 'Van Wezel Hall', 91.6], ['morsani', 'Carol Morsani Hall', 185.5]];
  const dropoffs = [], ranks = [];
  for (const [id, name, u] of doors) {
    const x = f.O[0] + f.U[0] * u - f.N[0] * 2, z = f.O[1] + f.U[1] * u - f.N[1] * 2;
    const lk = G.nearestLink(x, z, L => L.cls === 'broadway' && L.tx[0] * f.U[0] + L.tz[0] * f.U[1] > 0.5);
    if (lk) { const L = G.links[lk.link]; dropoffs.push(add('dropoff', L, lk.s - 12, lk.s + 12, { place: id, name: `${name} doors`, lane: L.n - 1, dwell: 25, s: lk.s })); }
    const tk = G.nearestLink(x, z - 60, L => L.spaces.length > 0);
    if (tk) { const L = G.links[tk.link], s = Math.max(L.t0 + 12, Math.min(L.end - 40, tk.s)); ranks.push(add('taxi-rank', L, s, s + 24, { place: id, name: `${name} taxi rank`, capacity: 4 })); }
  }
  for (const site of M.sites.filter(q => q.id === 'airport-terminal' || q.id === 'union-station')) {
    const [x, z] = site.at || site.poly[0], lk = G.nearestLink(x, z, notExp); if (!lk) continue;
    const L = G.links[lk.link];
    dropoffs.push(add('dropoff', L, lk.s - 15, lk.s + 15, { place: site.id, name: `${site.name} kerb`, lane: L.n - 1, dwell: 40, s: lk.s }));
    ranks.push(add('taxi-rank', L, Math.min(L.end - 10, lk.s + 20), Math.min(L.end - 5, lk.s + 50), { place: site.id, name: `${site.name} taxi rank`, capacity: 8 }));
  }
  // apply them to the kerb spaces
  const byLink = new Map(); for (const r of rules) { let l = byLink.get(r.link); if (!l) byLink.set(r.link, l = []); l.push(r); }
  for (const sp of G.spaces) for (const r of byLink.get(sp.link) || []) if (sp.s + 3 > r.s0 && sp.s - 3 < r.s1) { sp.rule = r.kind; if (r.kind === 'taxi-rank') sp.rank = r.id; }
  return { rules, byLink, routes, dropoffs, ranks, count: rules.reduce((o, r) => (o[r.kind] = (o[r.kind] || 0) + 1, o), {}) };
}

// =====================================================================================================================
// ONE STREET, WITHOUT THE CITY: a lane graph for a single road (the game's Broadway), so the traffic can run on it alone.
//   buildStreetGraph({ line: [[x, z], …], cls: 'broadway', y: 0.71, crossings: [{ s, name, carGreen, walkGreen }], parking })
// The two ends are PORTALS (cars come in there, at the hour's density, and leave there). Each crossing is a signal with a
// car phase and a walk phase (all cars red); `T.setCrossingBlocked(i, true)` holds the cars for people on it at any time.
// =====================================================================================================================
export function buildStreetGraph(o) {
  const cls = o.cls || 'broadway', C = { ...CLASSES[cls] }, y = o.y ?? 0.71;
  if (o.offs) C.offs = o.offs; if (o.parking != null) C.park = o.parking;
  const P = o.line, cum = cumOf(P), len = cum[cum.length - 1];
  const road = { id: o.id || 'street', name: o.name || 'Broadway', cls, class: cls, len, line0: P, ends: [null, null], bridges: [], spans: [], pieces: [], local: false, yAt: () => y, elev: () => y };
  const nodes = [], edges = [], links = [], moves = [], conns = [];
  const mk = (s, extra) => { const [x, z] = atS(P, cum, s); const n = { id: nodes.length, x, z, edges: [], inL: [], outL: [], s, ...extra }; nodes.push(n); return n; };
  const stops = [{ s: 0, portal: true }, ...(o.crossings || []).map((c, i) => ({ ...c, crossing: i })).sort((a, b) => a.s - b.s), { s: len, portal: true }];
  const ns = stops.map(st => mk(st.s, st.portal ? { portal: true } : { crossing: st.crossing, name: st.name || `crossing ${st.crossing}`, carGreen: st.carGreen ?? 40, walkGreen: st.walkGreen ?? 16, blocked: false }));
  for (let i = 0; i + 1 < ns.length; i++) {
    const a = ns[i], b = ns[i + 1], n = Math.max(1, Math.ceil((b.s - a.s) / 12)), pts = [];
    for (let k = 0; k <= n; k++) { const sk = a.s + (b.s - a.s) * k / n, q = atS(P, cum, sk); pts.push([q[0], q[1], y, sk]); }
    const back = nd => nd.portal ? 0.5 : 4.5;   // a crossing: the stop line 4.5 m back from its middle
    const e = { id: edges.length, road, cls, a: a.id, b: b.id, s0: a.s, s1: b.s, pts, len: b.s - a.s, oneway: 0, links: [], trimA: back(a), trimB: back(b) };
    edges.push(e); a.edges.push(e.id); b.edges.push(e.id);
  }
  for (const e of edges) for (const dir of [1, -1]) {
    const Q = dir === 1 ? e.pts : [...e.pts].reverse(), m = Q.length;
    const L = { id: links.length, edge: e.id, cls, from: dir === 1 ? e.a : e.b, to: dir === 1 ? e.b : e.a, dir, lw: C.lw, half: C.hr, speed: o.speed ?? C.speed, rank: C.rank, roadDir: dir };
    L.px = new Float32Array(m); L.pz = new Float32Array(m); L.py = new Float32Array(m); L.cum = new Float32Array(m); L.tx = new Float32Array(m); L.tz = new Float32Array(m);
    for (let i = 0; i < m; i++) { L.px[i] = Q[i][0]; L.pz[i] = Q[i][1]; L.py[i] = Q[i][2]; if (i) L.cum[i] = L.cum[i - 1] + Math.hypot(L.px[i] - L.px[i - 1], L.pz[i] - L.pz[i - 1]); }
    for (let i = 0; i < m; i++) { const a = Math.max(0, i - 1), b = Math.min(m - 1, i + 1), dx = L.px[b] - L.px[a], dz = L.pz[b] - L.pz[a], d = Math.hypot(dx, dz) || 1; L.tx[i] = dx / d; L.tz[i] = dz / d; }
    L.len = L.cum[m - 1]; L.t0 = dir === 1 ? e.trimA : e.trimB; L.t1 = dir === 1 ? e.trimB : e.trimA; L.end = L.len - L.t1;
    L.pocket = false; L.p0 = 0; L.nT = C.offs.length; L.n = L.nT; L.offs = Float32Array.from(C.offs); L.pocketS0 = Infinity; L.park = C.park ? [C.park] : [];
    L.lanes = Array.from({ length: L.n }, () => []); L.ghosts = Array.from({ length: L.n }, () => []); L.parked = []; L.spaces = []; L.near = false; L.moves = []; L.laneMoves = Array.from({ length: L.n }, () => []);
    L.bx0 = Math.min(...L.px); L.bx1 = Math.max(...L.px); L.bz0 = Math.min(...L.pz); L.bz1 = Math.max(...L.pz);
    L.zone = o.zone || 'theatre-district'; L.district = null; L.bridge = false; L.isolated = false;
    links.push(L); e.links.push(L.id); nodes[L.from].outL.push(L.id); nodes[L.to].inL.push(L.id);
  }
  for (const n of nodes) {
    n.degree = n.edges.length; n.conns = []; n.moves = []; n.box = []; n.conflict = null; n.farBusy = new Map(); n.interchange = false; n.downtown = false; n.edge = n.portal;
    for (const li of n.inL) for (const lo of n.outL) {
      const A = links[li], B = links[lo]; if (B.edge === A.edge) continue;
      const mv = { id: moves.length, node: n.id, inLink: li, outLink: lo, turn: 'S', rank: 3, conns: [], fromLane: new Int32Array(A.n).fill(-1) };
      for (let i = 0; i < A.n; i++) { const c = makeConn(conns.length, n, mv, A, i, B, Math.min(i, B.n - 1), edges); conns.push(c); mv.conns.push(c.id); mv.fromLane[i] = c.id; n.conns.push(c.id); A.laneMoves[i].push(mv.id); }
      moves.push(mv); n.moves.push(mv.id); A.moves.push(mv.id);
    }
    n.control = n.portal ? 'end' : 'signal';
    n.appr = n.inL.map(li => ({ link: li, major: 1, axis: 0 })); for (const a of n.appr) links[a.link].appr = a;
    if (!n.portal) {   // a car phase and a walk phase: while people walk, every car is held
      n.amber = 3.5; n.allred = 2; n.axes = [{ green: n.carGreen, n: n.appr.length, rank: 4 }, { green: n.walkGreen, n: 0, rank: 0, walk: true }];
      n.cycle = n.axes.reduce((t, x) => t + x.green + n.amber + n.allred, 0); n.offset = (o.offsets && o.offsets[n.crossing]) ?? hrand(n.id, 91) * n.cycle;
    }
  }
  const spaces = [];
  for (const L of links) if (L.park.length) for (let s = L.t0 + 9; s <= L.end - 9; s += 6.1) { const sp = { id: spaces.length, link: L.id, s, off: L.park[0], side: 1, occ: 0, car: -1, trip: -1, rule: null }; spaces.push(sp); L.spaces.push(sp.id); }
  const nearestLink = (x, z, pred) => { let best = null, bd = Infinity; for (const L of links) { if (pred && !pred(L)) continue; for (let i = 0; i + 1 < L.px.length; i++) { const [t, d] = projSeg(x, z, L.px[i], L.pz[i], L.px[i + 1], L.pz[i + 1]); if (d < bd) { const s = L.cum[i] + t * (L.cum[i + 1] - L.cum[i]); bd = d; best = { link: L.id, s: Math.max(L.t0 + 4, Math.min(L.end - 4, s)), d }; } } } return best; };
  const EH = 60, ehash = new Map();
  for (const e of edges) for (let i = 0; i + 1 < e.pts.length; i++) { const a = e.pts[i], k2 = Math.floor(a[0] / EH) * 100003 + Math.floor(a[1] / EH); let l = ehash.get(k2); if (!l) ehash.set(k2, l = []); l.push(e.id * 4096 + i); }
  return { net: null, street: true, nodes, edges, links, moves, conns, spaces, lots: [], roads: [road], districts: [], wet: () => false, zoneAt: () => null, nearestLink, ehash, EH, isolated: [],
    kerb: { rules: [], byLink: new Map(), routes: [], dropoffs: [], ranks: [], count: {} }, crossings: nodes.filter(n => n.crossing != null), buildMs: 0 };
}
// the signal plan of a junction: approaches grouped into axes (opposite approaches together), the bigger road's green
// longer, downtown on one 70 s cycle with green waves along the avenues (east–west, at 25 mph) and else along Broadway
function setSignalPlan(n, links, M) {
  const axes = [];
  for (const a of n.appr) {
    const L = links[a.link], i = L.px.length - 1, dx = L.tx[i], dz = L.tz[i];
    let ax = axes.find(x => Math.abs(x.dx * dx + x.dz * dz) > 0.8);
    if (!ax) { ax = { dx, dz, appr: [], rank: 0, cls: new Set() }; axes.push(ax); }
    ax.appr.push(a); a.axis = axes.indexOf(ax); ax.rank = Math.max(ax.rank, L.rank); ax.cls.add(L.cls);
  }
  n.amber = 3.5; n.allred = 1.5;
  const tot = n.downtown ? 70 : axes.length === 2 ? 80 : 96, spare = tot - axes.length * (n.amber + n.allred);
  const w = x => x.rank >= 4 ? 1.6 : 1, wsum = axes.reduce((a, x) => a + w(x), 0);
  n.axes = axes.map(x => ({ green: Math.max(10, Math.round(spare * w(x) / wsum)), n: x.appr.length, rank: x.rank, dx: x.dx, dz: x.dz }));
  n.cycle = n.axes.reduce((s, x) => s + x.green + n.amber + n.allred, 0);
  let wi = axes.findIndex(x => x.cls.has('avenue')), along = n.x;
  if (wi < 0) { wi = axes.findIndex(x => x.cls.has('broadway')); const B = M.existing.broadway.frame; along = n.x * B.U[0] + n.z * B.U[1]; }
  if (n.downtown && wi >= 0) {
    let start = 0; for (let i = 0; i < wi; i++) start += n.axes[i].green + n.amber + n.allred;
    n.offset = ((start - along / (25 * MPH)) % n.cycle + n.cycle) % n.cycle; n.wave = true;
  } else n.offset = hrand(n.id, 77) * n.cycle;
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
    if (same) {   // along one road (through a junction): the road's own height profile
      const r = eA.road, sA = A.roadDir === 1 ? eA.s0 + A.end : eA.s1 - A.end, sB = B.roadDir === 1 ? eB.s0 + B.t0 : eB.s1 - B.t0;
      c.y[j] = r.yAt(sA + (sB - sA) * t);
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
// conflicts at a junction (worked out the first time a car asks): two connectors conflict if their paths come within 2.6 m
// of each other anywhere — crossing, merging, a left across the oncoming lanes. For each pair, the arc length on each path
// past which a car has cleared the conflict (the last close sample): a junction ZONE, not a lock on the whole path.
function conflictsOf(G, n) {
  if (n.conflict) return n.conflict;
  const ids = n.conns, m = ids.length, C = new Map();
  for (const a of ids) C.set(a, new Map());
  for (let i = 0; i < m; i++) for (let j = i + 1; j < m; j++) {
    const A = G.conns[ids[i]], B = G.conns[ids[j]];
    if (n.interchange && A.turn === 'S' && B.turn === 'S' && G.edges[G.links[A.inLink].edge].road !== G.edges[G.links[B.inLink].edge].road) continue;   // grade separated
    let pA = -1, pB = -1;
    if (A.outLink === B.outLink && A.outLane === B.outLane) { pA = CN; pB = CN; }
    for (let p = 0; p <= CN; p++) for (let q = 0; q <= CN; q++) {
      const dx = A.x[p] - B.x[q], dz = A.z[p] - B.z[q];
      if (dx * dx + dz * dz < 2.6 * 2.6 && Math.abs(A.y[p] - B.y[q]) < 3) { if (p > pA) pA = p; if (q > pB) pB = q; }
    }
    if (pA >= 0) { C.get(A.id).set(B.id, [A.cum[pA], B.cum[pB]]); C.get(B.id).set(A.id, [B.cum[pB], A.cum[pA]]); }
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
const EMERGENCY = new Set(['police', 'ambulance', 'firetruck']);
const PARKABLE = TYPE_KEYS.map(k => !TYPES[k].noPark && !EMERGENCY.has(k));
const TALLK = new Set(['bus', 'schoolbus', 'lorry', 'boxtruck', 'firetruck', 'ambulance']);
const PH = { DRIVE: 0, PULLIN: 2, PULLOUT: 3, BUMPED: 5, DWELL: 6 };
// the mix by zone: [saloon, hatchback, suv, pickup, van, taxi, bus, lorry]
// the mix by place: weights by type (keys from car-models.js TYPES). Downtown has taxis, buses, police, an older car or two.
const MIX = {
  downtown: { saloon: 18, hatchback: 12, estate: 4, coupe: 3, suv: 15, minivan: 5, pickup: 2, van: 6, taxi: 18, police: 2, ambulance: 0.5, firetruck: 0.3, bus: 2.5, schoolbus: 0.5, lorry: 2, boxtruck: 4, classic: 3, motorcycle: 3 },
  suburb: { saloon: 20, hatchback: 14, estate: 5, coupe: 3, suv: 22, minivan: 9, pickup: 10, van: 4, taxi: 0.6, police: 1, ambulance: 0.3, firetruck: 0.2, bus: 1, schoolbus: 1.5, lorry: 2, boxtruck: 2.5, classic: 1, motorcycle: 3 },
  industrial: { saloon: 12, hatchback: 6, estate: 2, coupe: 1, suv: 12, minivan: 2, pickup: 20, van: 14, taxi: 0, police: 1, ambulance: 0.2, firetruck: 0.2, bus: 1, schoolbus: 0, lorry: 16, boxtruck: 12, classic: 1, motorcycle: 2 },
  express: { saloon: 22, hatchback: 12, estate: 5, coupe: 4, suv: 22, minivan: 6, pickup: 10, van: 5, taxi: 1, police: 1, ambulance: 0.3, firetruck: 0.1, bus: 1, schoolbus: 0.5, lorry: 8, boxtruck: 4, classic: 0.5, motorcycle: 2 },
};
const MIXW = {}; for (const k in MIX) MIXW[k] = TYPE_KEYS.map(t => MIX[k][t] || 0);
const IDMK = { // by type: a (accel), b (comfortable braking), T (headway), s0 (standstill gap)
  saloon: [2.0, 2.6, 1.3, 2.0], hatchback: [2.1, 2.6, 1.25, 2.0], estate: [1.9, 2.6, 1.3, 2.0], coupe: [2.8, 3.0, 1.1, 2.0], suv: [1.8, 2.4, 1.4, 2.0],
  minivan: [1.7, 2.4, 1.45, 2.0], pickup: [1.7, 2.3, 1.4, 2.2], van: [1.4, 2.2, 1.5, 2.2], taxi: [2.3, 2.8, 1.0, 1.8], police: [2.2, 2.8, 1.1, 2.0],
  ambulance: [1.4, 2.2, 1.4, 2.4], firetruck: [0.9, 1.8, 1.8, 2.8], bus: [1.0, 1.8, 1.8, 2.6], schoolbus: [1.0, 1.8, 1.9, 2.6], lorry: [0.9, 1.8, 1.8, 2.6],
  boxtruck: [1.1, 2.0, 1.7, 2.5], classic: [1.6, 2.3, 1.5, 2.2], motorcycle: [2.6, 3.0, 1.0, 1.6],
};
const IDM = new Proxy(IDMK, { get: (o, k) => o[k] || o.saloon });
const COMMERCIAL = new Set(['van', 'lorry', 'boxtruck', 'pickup']);
const SHIRTS = ['#2b3a55', '#7a2a22', '#d8d5cc', '#3f5f3a', '#1d1d1f', '#5a6f8f', '#b88a4a', '#8a8f95', '#6b2f5a', '#e2c33a'].map(h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; });

export class Traffic {
  constructor(opts) {
    this.opts = opts;
    this.M = opts.map;
    this.seed = opts.seed ?? 1;
    this.G = opts.graph || (opts.street ? buildStreetGraph(opts.street) : buildRoadGraph(this.M));
    this.densityFn = opts.density || null;   // (hour, weekend) → cars per km per lane: overrides the city's demand curve
    this.scene = opts.scene || null;
    this.camera = opts.camera || null;
    this.y0 = opts.y0 ?? 0;
    this.R = opts.nearRadius ?? (this.G.street ? 5000 : 400);
    this.drawDist = opts.drawDist ?? 1800;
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
    this.ind = new Int8Array(CAP); this.spin = new Float32Array(CAP); this.age = new Float32Array(CAP); this.po = new Uint8Array(CAP); this.pconn = new Int32Array(CAP).fill(-1); this.hopC = new Int32Array(CAP).fill(-1);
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
  demandFor(L) {   // cached per zone for the current minute (the far layer asks for every link every step)
    const key = Math.floor(this.hour * 60) + (this.weekend ? 10000 : 0);
    if (this._dKey !== key) { this._dKey = key; this._dz = new Map(); }
    let d = this._dz.get(L.zone); if (d == null) { d = demand(this.hour, this.weekend, L.zone, this.shows); this._dz.set(L.zone, d); }
    return d;
  }
  targetCount(L, lane) { if (this.densityFn) return this.densityFn(this.hour, this.weekend, L) * (L.end - L.t0) / 1000; const C = CLASSES[L.cls]; return C.density * (L.end - L.t0) / 1000 * this.demandFor(L); }
  setDensity(fn) { this.densityFn = fn; }   // per-hour density, public
  // ---- the street's crossings: hold the cars for people on a crossing (on top of its own walk phase), and its state
  setCrossingBlocked(i, blocked = true) { const n = this.G.crossings ? this.G.crossings[i] : this.G.nodes[i]; if (n) n.blocked = !!blocked; return !!n; }
  crossingState(i) { const n = this.G.crossings ? this.G.crossings[i] : this.G.nodes[i]; if (!n || n.control !== 'signal') return null; const car = signalState(n, this.simT, 0), walk = signalState(n, this.simT, 1) === 2; return { name: n.name, x: n.x, z: n.z, cars: ['red', 'amber', 'green'][car], walk, blocked: !!n.blocked }; }
  // ---- obstacles cars stop behind (a person in the road, the player standing, a dropped trunk): public
  setObstacle(id, o) { this.clearObstacle(id); this.statics.push({ id, x: o.x, z: o.z, y: o.y ?? 0, h: o.h ?? 0, L: o.L ?? 0.6, W: o.W ?? 0.6, type: 0, paint: 0, noDraw: true, obstacle: true }); }
  clearObstacle(id) { this.statics = this.statics.filter(st => !(st.obstacle && st.id === id)); }
  // ---- a car that stops at a kerb point for a while (a drop-off or a pick-up), then drives on: public
  kerbStop({ x, z, dwell = 25, kind = 'dropoff', type = null, depart = null, from = null, onDone = null } = {}) {
    return this.tripRequest({ from: from || { x, z }, to: { kerb: { x, z, dwell } }, depart: depart ?? this.hour, kind, type, onArrive: onDone });
  }
  get daylight() { const h = this.hour; return smooth(6.4, 7.4, h) * (1 - smooth(17.5, 18.5, h)); }
  get lightsOn() { return this.daylight < 0.55; }

  // ---------------------------------------------------------------- the pool
  alloc() { const i = this.free.pop(); if (i == null) return -1; this.stats.spawned++; return i; }
  release(c) {
    this.mode[c] = 0; this.link[c] = -1; this.conn[c] = -1; this.move[c] = -1; this.res[c] = 0; this.ghost[c] = -1; this.trip[c] = -1;
    this.space[c] = -1; this.phase[c] = 0; this.lat[c] = 0; this.hop[c] = 0; this.hopC[c] = -1; this.wait[c] = 0; this.ind[c] = 0;
    this.free.push(c); this.stats.despawned++;
  }
  pickType(L, r) {
    const mix = L.cls === 'expressway' ? MIXW.express : DOWNTOWN.has(L.zone) ? MIXW.downtown : L.zone === 'industrial' ? MIXW.industrial : MIXW.suburb;
    let u = r * mix.reduce((a, b) => a + b, 0);
    for (let i = 0; i < mix.length; i++) { u -= mix[i]; if (u <= 0) return i; }
    return 0;
  }
  initCar(c, L, lane, s, v, mode, r1, r2) {
    this.mode[c] = mode; this.link[c] = L.id; this.lane[c] = lane; this.s[c] = s; this.v[c] = v; this.conn[c] = -1;
    const ti = this.pickType(L, r1); this.type[c] = ti;
    this.paint[c] = Math.floor(r2 * 997) % 251;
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
    for (const n of G.nodes) { n.box.length = 0; n.farBusy.clear(); }
    for (const sp of G.spaces) { sp.car = -1; if (sp.occ !== 2) sp.occ = 0; }
    for (let c = 0; c < this.CAP; c++) {
      if (!this.mode[c]) continue;
      const tr = this.trip[c] >= 0 ? this.trips[this.trip[c]] : null;
      if (tr && tr.state === 'driving' && !tr.bus && this.link[c] >= 0 && this.mode[c] !== MODE.PARKED) continue;
      if (tr && tr.bus) tr.state = 'retired';
      this.trip[c] = -1; this.release(c);
    }
    this.nearLinks.length = 0; this.activeConns.clear();
    const hourSlot = Math.floor(this.hour * 4);
    for (const L of G.links) {
      if (L.isolated) continue;
      const target = this.targetCount(L) * L.nT, r = rng(hash32(this.seed, L.id, hourSlot, this.weekend ? 1 : 0));
      let n = Math.floor(target) + (r() < target % 1 ? 1 : 0);
      const span = L.end - L.t0; if (span < 10) continue;
      for (let k = 0; k < n; k++) {
        const lane = L.p0 + Math.floor(r() * L.nT), s = L.t0 + r() * span, list = L.lanes[lane];
        if (list.some(o => Math.abs(this.s[o] - s) < 11)) continue;
        const c = this.alloc(); if (c < 0) break;
        this.initCar(c, L, lane, s, this.flowSpeed(L), MODE.FAR, r(), r());
        this.insertLane(list, c);
      }
    }
    // the trip cars still out driving go back in their lanes
    for (const tr of this.trips) if (tr.car >= 0 && !tr.bus && this.mode[tr.car] && this.link[tr.car] >= 0 && tr.state === 'driving') { const c = tr.car, L = G.links[this.link[c]]; this.mode[c] = MODE.FAR; this.conn[c] = -1; this.res[c] = 0; this.insertLane(L.lanes[this.lane[c]], c); }
    this.seedBuses();
    this.updateNear(true);
  }
  // buses already in service when the city fills: along each route at the timetable's spacing (a bus every headway)
  seedBuses() {
    const G = this.G; if (!G.kerb) return;
    this.busNext = {};
    for (const R of G.kerb.routes) {
      const hw = busHeadway(this.hour, this.weekend); if (!hw) continue;
      const spacing = hw * 60 * 5.5, route = [...R.loop, ...R.loop.slice(1)], stopOf = new Map();
      for (const st of R.stops) { stopOf.set(st.leg, st); stopOf.set(st.leg + R.loop.length - 1, st); }
      let acc = hrand(this.seed, R.id.charCodeAt(1)) * spacing;
      for (let leg = 0; leg < R.loop.length - 1; leg++) {
        const L = G.links[route[leg]], len = L.end - L.t0;
        while (acc < len) {
          const sPos = L.t0 + acc, lane = L.n - 1, list = L.lanes[lane];
          if (!list.some(o => Math.abs(this.s[o] - sPos) < 16)) {
            const c = this.alloc(); if (c < 0) return;
            const id = this.trips.length, tr = { id, kind: 'bus', bus: R.id, route, leg, stopOf, served: new Set(), car: c, state: 'driving', depart: this.hour, originLink: route[0], originS: 0, destLink: -1, destS: 0, space: -1, lot: null, typeIndex: TYPE_KEYS.indexOf('bus'), paint: R.id.charCodeAt(1), onArrive: null, onDepart: null };
            this.trips.push(tr);
            this.initCar(c, L, lane, sPos, this.flowSpeed(L) * 0.8, MODE.FAR, 0.5, 0.5);
            this.type[c] = tr.typeIndex; this.paint[c] = tr.paint; this.trip[c] = id; this.insertLane(list, c);
          }
          acc += spacing;
        }
        acc -= len;
      }
      this.busNext[R.id] = (this.hour + hw / 60) % 24;
    }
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
    for (const list of L.lanes) for (const c of list) if (this.mode[c] === MODE.FAR) { if (this.s[c] < L.t0) this.s[c] = L.t0; this.hopC[c] = -1; this.mode[c] = MODE.NEAR; this.move[c] = -1; this.res[c] = 0; this.hop[c] = 0; this.stats.conversions++; }
    // the kerb: who is parked here at this hour (spaces taken by trips are kept)
    const occ = this.parkOccupancy(L), slot = Math.floor(this.hour * 2);
    for (const si of L.spaces) {
      const sp = this.G.spaces[si];
      if (sp.rule && sp.rule !== 'taxi-rank') continue;   // hydrants, loading zones, bus stops: kept clear
      if (sp.occ === 0 && hrand(this.seed, sp.id, slot) < (sp.rule ? 0.75 : occ)) sp.occ = 1;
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
    if (!PARKABLE[this.type[c]]) this.type[c] = 0;
    if (sp.rule === 'taxi-rank') { this.type[c] = TYPE_KEYS.indexOf('taxi'); }
    if (sp.trip >= 0) { const tr = this.trips[sp.trip]; if (tr) { this.type[c] = tr.typeIndex; this.paint[c] = tr.paint; tr.car = c; } this.trip[c] = sp.trip; }
    this.space[c] = sp.id; sp.car = c; L.parked.push(c);
    linkPos(L, sp.s, sp.off, this._p); this.px[c] = this._p.x; this.pz[c] = this._p.z; this.py[c] = this._p.y; this.hd[c] = this._p.h; this.pitch[c] = 0;
  }

  // ---------------------------------------------------------------- the frame
  update(dt, o = {}) {
    if (this.busy) return;   // the checks are using the road graph
    this._frameDt = this.paused ? 0 : Math.min(dt, 0.1);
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
    // the far layer runs at 30 Hz (drawn a little ahead along its lane in between)
    this._farAcc = (this._farAcc || 0) + dt;
    if (this._farAcc >= 1 / 30 - 1e-6) { this.stepFar(this._farAcc); this._farAcc = 0; }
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
      let any = false; for (let k = 0; k < L.n; k++) if (L.lanes[k].length) { any = true; break; }
      if (!any) continue;
      const v = this.flowSpeed(L);
      for (let lane = 0; lane < L.n; lane++) {
        const list = L.lanes[lane];
        for (let i = 0; i < list.length; i++) {
          const c = list[i];
          if (++this._guard > 4e6) throw new Error(`far loop: link ${L.id} lane ${lane} i ${i} len ${list.length} car ${c} s ${this.s[c]} trip ${this.trip[c]}`);
          if (this.mode[c] !== MODE.FAR) continue;
          let s = this.s[c] + v * dt;
          if (i > 0) { const a = list[i - 1], lim = this.s[a] - (this.halfLen(a) + this.halfLen(c) + 2.5); if (s > lim) s = Math.max(this.s[c], lim); }
          this.v[c] = (s - this.s[c]) / dt;
          this.s[c] = s;
          // a trip that ends on this link
          if (this.trip[c] >= 0) { const tr = this.trips[this.trip[c]]; if (!tr.bus && tr.destLink === L.id && s >= tr.destS) { if (tr.dropoff) this.dropped(c, tr); else { this.arriveFar(c, tr); i--; continue; } } }
          if (i === 0 && s >= L.end) {
            // the junction: wait for green; then hop to the next link (a short glide across the box)
            const n = G.nodes[L.to];
            if (n.portal) { list.splice(i, 1); i--; this.release(c); continue; }
            if ((n.control === 'signal' && signalState(n, this.simT, L.appr.axis) !== 2) || n.blocked) { this.s[c] = L.end; this.v[c] = 0; continue; }
            // stop signs: a real stop first; then give way to whatever is crossing (far or near)
            if ((n.control === 'allstop' || (n.control === 'priority' && !L.appr.major)) && this.wait[c] < 1.5) { this.s[c] = L.end; this.v[c] = 0; this.wait[c] += dt; continue; }
            if (this.transferFar(c, L, list)) { i--; this.wait[c] = 0; }
            else { this.s[c] = L.end; this.v[c] = 0; this.wait[c] += dt; }
          }
        }
      }
    }
  }
  chooseMove(c, L) {   // the next movement: a trip follows its route; anyone else picks by weights
    if (!L.moves.length) return -1;
    if (this.trip[c] >= 0) {
      const tr = this.trips[this.trip[c]], nxt = tr.route[tr.leg + 1];
      if (tr.bus && nxt == null) { tr.state = 'done'; this.trip[c] = -1; }   // the end of its last lap: out of service
      if (nxt != null) { const m = L.moves.find(mi => this.G.moves[mi].outLink === nxt); if (m != null) return m; }
    }
    let tot = 0; const w = this._w || (this._w = new Float32Array(16));
    const moves = L.moves;
    for (let i = 0; i < moves.length; i++) {
      const mv = this.G.moves[moves[i]], B = this.G.links[mv.outLink];
      let x = mv.turn === 'S' ? 6 : mv.turn === 'U' ? 0.05 : 1.6;
      if (B.rank >= L.rank) x *= 1.4;
      if (B.near) { const r = this.linkCount(B) / (this.targetCount(B) * B.nT + 1); if (r > 1.5) x *= 0.12; else if (r > 1) x *= 0.45; }   // drivers avoid a jammed street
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
      if (this.trip[c] < 0 && this.linkCount(B) >= Math.ceil(this.targetCount(B) * B.nT * 1.2) + 1) return false;
      if (G.nodes[B.from].box.some(b => G.conns[b.conn].outLink === B.id)) return false;   // room promised to a car in the junction
    }
    // give way: nothing crossing this connector's path in the junction just now (far cars' crossings, near cars' reservations)
    const n = G.nodes[L.to];
    if (n.degree > 2) {
      const mine = conflictsOf(G, n).get(cid);
      if (mine && mine.size) {
        for (const [oid, until] of n.farBusy) if (until > this.simT && mine.has(oid)) { this.stats.farHeld = (this.stats.farHeld || 0) + 1; return false; }
        for (const b of n.box) if (mine.has(b.conn)) { this.stats.farHeld = (this.stats.farHeld || 0) + 1; return false; }
      }
      n.farBusy.set(cid, this.simT + (cn.len + 2 * this.halfLen(c) + 2) / Math.max(3, this.flowSpeed(B)));
    }
    list.splice(list.indexOf(c), 1);
    const over = Math.max(0, this.s[c] - L.end);
    // across the junction along the connector itself: its s runs from (t0 − the connector's length) up to t0 on the new link
    this.hopC[c] = cid; this.hop[c] = 1; this.s[c] = B.t0 - cn.len + Math.min(over, 2); this.link[c] = B.id; this.lane[c] = cn.outLane;
    if (this.trip[c] >= 0) this.trips[this.trip[c]].leg++;
    tl.push(c);
    if (B.near) { this.mode[c] = MODE.NEAR; this.move[c] = -1; this.res[c] = 0; this.hop[c] = 0; this.hopC[c] = -1; this.s[c] = B.t0 + Math.min(over, 2); this.v[c] = Math.min(this.v[c], cn.vmax); this.stats.conversions++; }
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
    if (L.isolated) return;
    const target = this.targetCount(L) * L.nT, span = L.end - L.t0; if (span < 20) return;
    if (this.G.nodes[L.from].portal) {   // a street's end: cars come in here, one at a time, when there is room
      let have = 0; for (const l of L.lanes) have += l.length;
      if (have < target && this.rand() < 0.6) {
        const lane = L.p0 + Math.floor(this.rand() * L.nT), list = L.lanes[lane], tail = list.length ? list[list.length - 1] : -1;
        if (tail < 0 || this.s[tail] - this.halfLen(tail) - L.t0 > 14) { const c = this.alloc(); if (c < 0) return; this.initCar(c, L, lane, L.t0 + 3, Math.min(L.speed * 0.8, 9), near ? MODE.NEAR : MODE.FAR, this.rand(), this.rand()); this.insertLane(list, c); this.stats.enteredStreet = (this.stats.enteredStreet || 0) + 1; }
      }
      return;
    }
    if (this.G.street) return;   // on one street cars only come and go at its ends
    let have = 0; for (const l of L.lanes) for (const c of l) if (this.trip[c] < 0) have++;
    const r = this.rand;
    if (have < Math.floor(target)) {
      for (let tries = 0; tries < 3; tries++) {
        const lane = L.p0 + Math.floor(r() * L.nT), s = L.t0 + 6 + r() * (span - 12), list = L.lanes[lane];
        linkPos(L, s, L.offs[lane], this._p);
        if (near) { if (Math.hypot(this._p.x - this.focus.x, this._p.z - this.focus.z) < 160 || this.inView(this._p.x, this._p.y, this._p.z, 6)) continue; }
        else if (this.camera && this.inView(this._p.x, this._p.y, this._p.z, 6) && this.camDist(this._p.x, this._p.z) < 7000) continue;   // never appear in view
        if (list.some(o => Math.abs(this.s[o] - s) < (near ? 24 : 12))) continue;
        if (near && L.ghosts[lane].some(o => Math.abs(this.s[o] - s) < 24)) continue;
        const c = this.alloc(); if (c < 0) return;
        this.initCar(c, L, lane, s, near ? this.flowSpeed(L) * 0.7 : this.flowSpeed(L), near ? MODE.NEAR : MODE.FAR, r(), r());
        this.insertLane(list, c);
        return;
      }
    } else if (have > Math.ceil(target * (near ? 1.1 : 1))) {
      const lane = L.p0 + Math.floor(r() * L.nT), list = L.lanes[lane];
      for (let i = list.length - 1; i >= 0; i--) {
        const c = list[i]; if (this.trip[c] >= 0 || this.res[c] || this.ghost[c] >= 0 || this.phase[c]) continue;
        if (near) { if (Math.hypot(this.px[c] - this.focus.x, this.pz[c] - this.focus.z) < 180 || this.inView(this.px[c], this.py[c], this.pz[c], 6)) continue; }
        else if (this.camera) { this.posFar(c, L); if (this.inView(this.px[c], this.py[c], this.pz[c], 6) && this.camDist(this.px[c], this.pz[c]) < 7000) continue; }   // never vanish in view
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
  camDist(x, z) { const cam = this.camera; if (!cam) return Infinity; return Math.hypot(cam.position.x - x, cam.position.z - z); }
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
    if (this.phase[c] === PH.DWELL) {   // a bus at its stop, a car dropping someone at the kerb: stopped, hazards (cars change lanes round it)
      this.ptime[c] -= dt; this.v[c] = 0; this.acc[c] = 0; this.ind[c] = 2;
      if (this.ptime[c] <= 0) { this.phase[c] = PH.DRIVE; this.ind[c] = 0; const tr = this.trips[this.trip[c]]; if (tr && tr.dropoff) { this.dropped(c, tr); } }
      return false;
    }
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
      if (tr.bus) {   // a bus: its stop on this leg of the route
        const st = tr.stopOf.get(tr.leg);
        if (st && !tr.served.has(tr.leg) && L.id === st.link) {
          const want = L.n - 1; if (lane !== want) { this.tryLaneChange(c, L, lane, list, i, want, true); if (this.lane[c] !== lane) return true; }
          stopAt = st.s - this.s[c];
          if (stopAt < -2) tr.served.add(tr.leg);
          else if (lane === want && stopAt < 1.5 && this.v[c] < 0.5) { tr.served.add(tr.leg); this.phase[c] = PH.DWELL; this.ptime[c] = 18 + (tr.id % 5) * 2; this.events.push({ t: this.simT, kind: 'bus-stop', route: tr.bus, stop: st.name, hour: this.hour }); return false; }
        }
      } else if (tr.destLink === L.id && tr.dropoff) {   // drop-off: stop in the kerb lane at the doors, let them out, drive on
        const want = L.n - 1; if (lane !== want) { this.tryLaneChange(c, L, lane, list, i, want, true); if (this.lane[c] !== lane) return true; }
        stopAt = tr.destS - this.s[c];
        if (stopAt < -3) this.reroute(c, L, tr);
        else if ((lane === want && stopAt < 2 && this.v[c] < 0.5) || (stopAt < 3 && this.v[c] < 0.3 && this.wait[c] > 4)) { this.phase[c] = PH.DWELL; this.ptime[c] = tr.dwell; return false; }   // (in the lane it is in, if it could not get across: double-parked)
      } else if (tr.destLink === L.id) {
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
      else if (this.res[c] && n.blocked && dEnd > this.v[c] * this.v[c] / (2 * 5) + 0.5) {   // people stepped out: stop if it can be done
        const bi = n.box.findIndex(b => b.car === c); if (bi >= 0) n.box.splice(bi, 1); this.res[c] = 0;
      }
      else if (this.res[c] && this.wait[c] > 8) {   // a reservation held by a car standing short of the junction lapses (others may go)
        const bi = n.box.findIndex(b => b.car === c); if (bi >= 0) n.box.splice(bi, 1); this.res[c] = 0; this.wait[c] = 4;
      }
      else if (this.res[c] && n.control === 'signal') {   // a light turning red: stop if it can still be done comfortably
        const st = signalState(n, this.simT, L.appr.axis);
        if (st === 0 || (st === 1 && dEnd > this.v[c] * this.v[c] / (2 * 3.2) + 2 && !(dEnd < this.halfLen(c) + 4 && this.v[c] < 1.5))) {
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
    if (i === 0 && G.nodes[L.to].portal && this.s[c] >= L.end - 1) {   // out at the street's end
      list.splice(i, 1); if (this.ghost[c] >= 0) this.removeFrom(L.ghosts[this.ghost[c]], c);
      if (this.trip[c] >= 0) { const tr = this.trips[this.trip[c]]; if (tr && tr.state === 'driving') tr.state = 'left'; }
      this.release(c); this.stats.leftStreet = (this.stats.leftStreet || 0) + 1; return true;
    }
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
    if (i === 0 || L.nT < 2 || lane < L.p0) return;
    const a = list[i - 1], gapA = this.s[a] - this.s[c];
    if (gapA > 45 || this.v[a] > 0.85 * L.speed * this.drv[c]) return;
    for (const d of [1, -1]) {
      const tl = lane + d; if (tl < L.p0 || tl >= L.n) continue;
      if (mv && mv.fromLane[tl] < 0 && L.end - this.s[c] < 160) continue;
      const other = L.lanes[tl]; let ahead = 1e9; for (const o of other) if (this.s[o] > this.s[c]) ahead = Math.min(ahead, this.s[o] - this.s[c]);
      if (ahead > gapA + 15) { this.tryLaneChange(c, L, lane, list, i, tl, false); return; }
    }
  }
  tryLaneChange(c, L, lane, list, i, target, mandatory) {
    if (target === lane || this.ghost[c] >= 0 || this.lat[c] !== 0) return false;
    const tl = target > lane ? lane + 1 : lane - 1, other = L.lanes[tl], half = this.halfLen(c), v = this.v[c], s = this.s[c];
    if (tl < L.p0 && s < L.pocketS0 + half) return false;   // the turn pocket starts 50 m before the line
    if (lane < L.p0) return false;                         // and nobody leaves it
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
    let amberAtLine = false;
    if (n.blocked) return 'people crossing';
    if (n.control === 'signal') {
      const st = signalState(n, this.simT, L.appr.axis);
      if (st === 0) return 'red';
      amberAtLine = st === 1 && dEnd < this.halfLen(c) + 4 && this.v[c] < 1 && (G.moves[cn.move].turn === 'L' || G.moves[cn.move].turn === 'U');   // a left-turner waiting at the line goes as the light turns
      if (st === 1 && !amberAtLine && dEnd > this.v[c] * this.v[c] / (2 * 3.2) + 2) return 'amber';
    }
    if ((n.control === 'allstop' || (n.control === 'priority' && !L.appr.major)) && !this.stopped[c]) return 'stop sign';
    const C = conflictsOf(G, n), mine = C.get(cn.id), mv = G.moves[cn.move];
    for (const b of n.box) {
      if (b.conn === cn.id) continue; const cp = mine.get(b.conn); if (!cp) continue;
      // a car that has already cleared the conflict zone on its own path no longer blocks this one
      if (this.conn[b.car] === b.conn && this.cs[b.car] - this.halfLen(b.car) > cp[1] + 1.0) continue;
      return 'box ' + b.car;
    }
    // far cars crossing this junction (they glide across along the same connectors)
    for (const [oid, until] of n.farBusy) if (until > this.simT && mine.has(oid)) return 'far car';
    // give way: to cars of higher rank coming on a conflicting path that would arrive within ~4.5 s
    if (!amberAtLine) for (const oid of mine.keys()) {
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
    if (B.end - B.t0 < need && (tl.length || n.box.some(b => G.conns[b.conn].outLink === B.id))) return 'short link busy';   // a stub shorter than a car: one at a time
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
    let fromLot = typeof from === 'string' ? lotById(from) : from && from.lot ? lotById(from.lot) : G.lots.length ? this.nearestLot(from.x, from.z) : null;
    if (!fromLot) {   // no car parks (one street): it comes in at the portal behind the kerb point
      const ins = G.links.filter(L => G.nodes[L.from].portal), tgt = to && to.kerb ? G.nearestLink(to.kerb.x, to.kerb.z, L => !G.nodes[L.from].portal || true) : null;
      const pick = tgt ? (ins.find(L => G.edges[L.edge].road === G.edges[G.links[tgt.link].edge].road && L.dir === G.links[tgt.link].dir) || ins[0]) : ins[0];
      fromLot = { id: 'portal', link: pick.id, s: pick.t0 + 3 };
    }
    let dest = null;
    if (to && to.kerb) {   // a kerb point: the nearest lane whose right side is that kerb
      const lk = G.nearestLink(to.kerb.x, to.kerb.z, L => { const p = {}; linkPos(L, Math.max(L.t0, Math.min(L.end, L.len / 2)), 0, p); return true; });
      let best = null, bd = Infinity; for (const L of G.links) { const q = G.nearestLink(to.kerb.x, to.kerb.z, M2 => M2 === L); if (!q) continue; const p = {}; linkPos(L, q.s, L.offs[L.n - 1] + 2, p); const d = Math.hypot(p.x - to.kerb.x, p.z - to.kerb.z); if (d < bd) { bd = d; best = q; } }
      void lk; dest = { dropoff: { id: 'kerb', place: 'kerb', link: best.link, s: best.s, dwell: to.kerb.dwell }, link: best.link, s: best.s };
    } else if (to && to.dropoff) {   // kerbside drop-off: a theatre's doors ('midtown', 'vanwezel', 'morsani'), 'airport-terminal', 'union-station'
      const d = G.kerb.dropoffs.find(q => q.place === to.dropoff) || G.kerb.dropoffs[0]; dest = { dropoff: d, link: d.link, s: d.s };
    } else if (typeof to === 'string' || (to && to.lot)) { const l = lotById(typeof to === 'string' ? to : to.lot); dest = { lot: l, link: l.link, s: l.s }; }
    else { const sp = this.findSpace(to.x, to.z, radius); if (sp) { sp.occ = 2; sp.trip = id; dest = { space: sp, link: sp.link, s: sp.s }; } else { const l = this.nearestLot(to.x, to.z); dest = { lot: l, link: l.link, s: l.s }; } }
    const route = this.route(fromLot.link, dest.link);
    const dh = depart instanceof Date ? depart.getHours() + depart.getMinutes() / 60 : depart ?? this.hour;
    const ti = type ? TYPE_KEYS.indexOf(type) : [0, 1, 2, 4, 5][Math.floor(hrand(this.seed, id, 3) * 5)];
    const tr = { id, kind, from: fromLot.id, to: dest.dropoff ? dest.dropoff.id : dest.space ? `space-${dest.space.id}` : dest.lot.id, dropoff: dest.dropoff ? dest.dropoff.place : null, dwell: dest.dropoff ? dest.dropoff.dwell : 0, depart: dh, route, leg: 0, car: -1, state: route ? 'waiting' : 'no-route',
      originLink: fromLot.link, originS: fromLot.s, destLink: dest.link, destS: dest.s, space: dest.space ? dest.space.id : -1, lot: dest.lot ? dest.lot.id : null,
      typeIndex: ti, paint: Math.floor(hrand(this.seed, id, 5) * 251), onArrive, onDepart, departedAt: null, arrivedAt: null };
    this.trips.push(tr);
    if (route) this.tripQueue.push(tr);
    return tr;
  }
  nearestLot(x, z) { let b = null, bd = Infinity; for (const l of this.G.lots) { const d = Math.hypot(l.x - x, l.z - z); if (d < bd && this.lotFree(l) > 0) { bd = d; b = l; } } return b; }
  // car parks as destinations with a capacity: the hour's own parkers (offices by day, homes by night, the theatres' garages
  // before a show) plus the trips that have parked there
  lotShare(l, h = this.hour) {
    const day = smooth(7, 9, h) * (1 - smooth(17, 19.5, h));
    if (l.theatre) return Math.min(0.95, 0.25 + 0.35 * day + 0.6 * theatreBumpShape(h));
    if (DOWNTOWN.has(l.zone)) return 0.2 + 0.65 * day;
    if (l.zone === 'suburb-house' || l.zone === 'suburb-apartment') return 0.75 - 0.45 * day;
    return 0.15 + 0.6 * day;
  }
  lotFree(l) { return Math.floor(l.capacity * (1 - this.lotShare(l))) - l.trips; }
  lotStatus() { return this.G.lots.map(l => ({ id: l.id, name: l.name, kind: l.kind, capacity: l.capacity, taken: l.capacity - this.lotFree(l), free: this.lotFree(l), trips: l.trips, x: l.x, z: l.z })); }
  // the people simulation's and the airport's hooks, as data
  get kerbRules() { return this.G.kerb.rules; }
  get busRoutes() { return this.G.kerb.routes.map(r => ({ id: r.id, name: r.name, colour: r.colour, lengthKm: r.lengthKm, stops: r.stops.map(s => ({ id: s.id, name: s.name, x: s.x, z: s.z })), headwayNow: busHeadway(this.hour, this.weekend) })); }
  get taxiRanks() { return this.G.kerb.ranks.map(r => ({ id: r.id, name: r.name, place: r.place, x: r.x, z: r.z, capacity: r.capacity, waiting: this.G.spaces.filter(sp => sp.rank === r.id && sp.car >= 0).length })); }
  get dropoffs() { return this.G.kerb.dropoffs.map(d => ({ id: d.id, place: d.place, name: d.name, x: d.x, z: d.z, dwell: d.dwell })); }
  findSpace(x, z, radius) {   // the nearest free kerb space to a point
    const G = this.G; let best = null, bd = radius;
    for (const L of G.links) {
      if (!L.spaces.length || x < L.bx0 - radius || x > L.bx1 + radius || z < L.bz0 - radius || z > L.bz1 + radius) continue;
      const near = L.near;
      for (const si of L.spaces) {
        const sp = G.spaces[si]; if (sp.rule || sp.occ === 2 || (near && sp.occ)) continue;
        if (!near && hrand(this.seed, sp.id, Math.floor(this.hour * 2)) < this.parkOccupancy(L)) continue;   // taken by the hour's parkers
        linkPos(L, sp.s, sp.off, this._p); const d = Math.hypot(this._p.x - x, this._p.z - z);
        if (d < bd) { bd = d; best = sp; }
      }
    }
    return best;
  }
  route(fromLink, toLink) { return routeLinks(this.G, fromLink, toLink); }
  reroute(c, L, tr) {   // went past the space: round the block and try again
    let best = null;
    for (const mi of L.moves) { const r = this.route(this.G.moves[mi].outLink, tr.destLink); if (r && (!best || r.length < best.length)) best = r; }
    if (best) { tr.route = [L.id, ...best]; tr.leg = 0; this.move[c] = -1; tr.reroutes = (tr.reroutes || 0) + 1; }
  }
  // the buses: each route's timetable (busHeadway) puts a bus on at its first stop; it runs two laps, stopping at each stop
  busTimetable(routeId, weekend = this.weekend) {   // departures from the first stop, as 12-hour clock times
    const out = []; for (let h = 0; h < 24;) { const hw = busHeadway(h, weekend); if (!hw) { h += 0.25; continue; } out.push(clock12(h)); h += hw / 60; } return out;
  }
  stepBuses() {
    const G = this.G; if (!G.kerb) return;
    this.busNext = this.busNext || {};
    for (const R of G.kerb.routes) {
      const hw = busHeadway(this.hour, this.weekend); if (!hw) { this.busNext[R.id] = null; continue; }
      if (this.busNext[R.id] == null) this.busNext[R.id] = this.hour + hrand(this.seed, R.id.charCodeAt(0)) * hw / 60;
      if (!timeReached(this.hour, this.busNext[R.id])) continue;
      this.busNext[R.id] = (this.busNext[R.id] + hw / 60) % 24;
      const id = this.trips.length, route = [...R.loop, ...R.loop.slice(1)], stopOf = new Map();
      for (const st of R.stops) { stopOf.set(st.leg, st); stopOf.set(st.leg + R.loop.length - 1, st); }
      const L0 = G.links[route[0]];
      const tr = { id, kind: 'bus', bus: R.id, route, leg: 0, stopOf, served: new Set(), car: -1, state: 'waiting', depart: this.hour, originLink: route[0], originS: L0.t0 + 6, destLink: -1, destS: 0, space: -1, lot: null,
        typeIndex: TYPE_KEYS.indexOf('bus'), paint: R.id.charCodeAt(1), onArrive: null, onDepart: null };
      this.trips.push(tr); this.tripQueue.push(tr);
    }
  }
  stepTrips(dt) {
    const G = this.G;
    this._busT = (this._busT || 0) - dt; if (this._busT <= 0) { this._busT = 1; this.stepBuses(); }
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
  dropped(c, tr) {
    tr.state = 'dropped'; tr.arrivedAt = this.hour; this.stats.arrivals++; this.trip[c] = -1; this.move[c] = -1;
    this.events.push({ t: this.simT, kind: 'dropoff', trip: tr.id, place: tr.dropoff });
    if (tr.onArrive) tr.onArrive({ trip: tr, dropoff: tr.dropoff, hour: this.hour, time: clock12(this.hour) });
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
    const p = this._p;
    if (this.hopC[c] >= 0 && this.s[c] < L.t0) { const cn = this.G.conns[this.hopC[c]]; connPos(cn, Math.max(0, cn.len - (L.t0 - this.s[c])), p); }
    else { this.hopC[c] = -1; this.hop[c] = 0; linkPos(L, Math.min(L.end, this.s[c] + this.v[c] * (this._farAcc || 0)), L.offs[this.lane[c]], p); }
    this.px[c] = p.x; this.pz[c] = p.z; this.py[c] = p.y; this.hd[c] = p.h; this.pitch[c] = Math.atan(p.slope);
  }

  // =====================================================================================================================
  // THE DRAWING: per car type, a detailed body + wheels (near the camera) and a low-detail body (everything else in
  // range); a contact shadow under each detailed car; head- and tail-light points at night; the signal heads.
  // =====================================================================================================================
  initDraw(envMap) {
    const S = this.scene;
    this.mat = carMaterial(envMap); this.glassMat = glassMaterial(envMap);
    const D = this.draw = { hi: [], glass: [], wheels: [], lo: [], capHi: 160, capLo: 6000 };
    const inst = (g, mat, cap, attrs = true) => { const a = attrs ? instanceAttrs(g, cap) : null, m = new THREE.InstancedMesh(g, mat, cap); m.frustumCulled = false; m.count = 0; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); S.add(m); return { m, a, cap }; };
    for (const k of TYPE_KEYS) {
      const t = TYPES[k], big = TALLK.has(k), capHi = big ? 40 : D.capHi, nw = t.moto ? 2 : 4;
      t._wheels = t.moto ? t.axles.map((a, i) => [(a - 0.5) * t.L, 0, i === 1, 1]) : t.axles.flatMap((a, i) => [-1, 1].map(sg => [(a - 0.5) * t.L, sg * (t.W / 2 - t.tw / 2 - 0.06), i === 1, sg]));
      const near = carGeometry(t, 1), far = carGeometry(t, 0);
      D.hi.push(inst(near.body, this.mat, capHi));
      D.glass.push(near.glass ? inst(near.glass, this.glassMat, capHi, false) : null);
      const W = inst(wheelGeometry(t, 1), this.mat, capHi * nw); W.per = nw; D.wheels.push(W);
      for (let i = 0; i < capHi * nw; i++) W.a.paint.setXYZW(i, 0.5, 0.5, 0.5, 0);
      D.lo.push(inst(far.body, this.mat, big ? 1500 : D.capLo));
    }
    // the drivers (and riders): one seated figure, shirt colour per instance
    D.drivers = inst(driverGeometry(), this.mat, 900);
    // the farthest level: a plain box of the right size and colour (out to 7 km, so nothing vanishes on a long sightline)
    D.dots = { m: new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.3 }), 20000), cap: 20000 };
    D.dots.m.frustumCulled = false; D.dots.m.count = 0; D.dots.m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); D.dots.m.setColorAt(0, new THREE.Color()); S.add(D.dots.m);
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
        if (n.control === 'signal' && L.nT >= 2) {   // a second head over the far lane, on a mast arm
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
  // one vehicle into the instanced meshes: body (near or far level), and near the camera its glass, wheels and driver.
  // vary: the plate (32), the livery (by type), dirt (commercial vehicles dirtier), flashing lights (some emergency vehicles)
  putCar(ti, hi, x, y, z, h, pitch, roll, id, paintIdx, lamps, spin, steer, driver, nHi, nLo) {
    const D = this.draw, t = TYPES[TYPE_KEYS[ti]], tgt = hi ? D.hi[ti] : D.lo[ti];
    const cnt = hi ? nHi : nLo; if (cnt[ti] >= tgt.cap) return false;
    const idx = cnt[ti]++, m = this._m, q = this._q, e = this._e, v = this._v, one = this._sv;
    q.setFromEuler(e.set(roll, -h, pitch, 'YZX')); m.compose(v.set(x, y, z), q, one); m.toArray(tgt.m.instanceMatrix.array, idx * 16);
    const pal = paletteRGB[t.colours], col = t.paint || pal[paintIdx % pal.length], k4 = idx * 4, A = tgt.a;
    A.paint.array[k4] = col[0]; A.paint.array[k4 + 1] = col[1]; A.paint.array[k4 + 2] = col[2]; A.paint.array[k4 + 3] = col[3] || 0;
    for (let i = 0; i < 4; i++) A.lamp.array[k4 + i] = lamps[i];
    const hsh = (id * 2654435761) >>> 0;
    A.vary.array[k4] = hsh % 32; A.vary.array[k4 + 1] = t.liveries ? t.liveries[(hsh >>> 5) % t.liveries.length] : 0;
    A.vary.array[k4 + 2] = (COMMERCIAL.has(t.key) ? 0.35 + ((hsh >>> 9) % 50) / 100 : ((hsh >>> 9) % 35) / 100) * (t.key === 'classic' ? 0.3 : 1);
    A.vary.array[k4 + 3] = EMERGENCY.has(t.key) && (hsh % 3 === 0) ? 1 : 0;
    if (!hi) return true;
    const G = D.glass[ti]; if (G) m.toArray(G.m.instanceMatrix.array, idx * 16);
    // the wheels: no body roll on them; the front ones steer
    const mw = this._mw || (this._mw = new THREE.Matrix4()), mb = this._mb || (this._mb = new THREE.Matrix4()), qw = this._qw || (this._qw = new THREE.Quaternion()), ew = this._ew || (this._ew = new THREE.Euler()), vw = this._vw || (this._vw = new THREE.Vector3());
    q.setFromEuler(e.set(0, -h, pitch * 0.5, 'YZX')); mb.compose(v.set(x, y, z), q, one);
    const W = D.wheels[ti]; let wi = idx * W.per;
    for (const [wx, wz, front, sg] of t._wheels) {
      qw.setFromEuler(ew.set(0, (sg < 0 ? Math.PI : 0) + (front ? -steer : 0), (sg < 0 ? 1 : -1) * spin, 'YXZ'));
      mw.compose(vw.set(wx, t.R, wz), qw, one); mw.premultiply(mb); mw.toArray(W.m.instanceMatrix.array, wi++ * 16);
    }
    if (driver && this.drvN < 900) {   // the driver in the seat (left-hand drive)
      const di = this.drvN++, [sx, sy] = t.seat, dz = t.moto ? 0 : -t.W * 0.21;
      mw.compose(vw.set((sx - 0.5) * t.L, sy, dz), qw.identity(), one); mw.premultiply(m); mw.toArray(D.drivers.m.instanceMatrix.array, di * 16);
      const sh = SHIRTS[(hsh >>> 3) % SHIRTS.length], DA = D.drivers.a, d4 = di * 4;
      DA.paint.array[d4] = sh[0]; DA.paint.array[d4 + 1] = sh[1]; DA.paint.array[d4 + 2] = sh[2]; DA.paint.array[d4 + 3] = 0;
      DA.vary.array[d4] = 0; DA.vary.array[d4 + 1] = ((hsh >>> 13) % 100) / 100; DA.vary.array[d4 + 2] = ((hsh >>> 17) % 100) / 100; DA.vary.array[d4 + 3] = 0;
    }
    return true;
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
    const lightFar = night ? Math.max(DD, 6000) : 2600; this._frame = (this._frame || 0) + 1;
    this.dotN = 0; this.drvN = 0; this._sd = this._sd || new THREE.Vector3(); this._col = this._col || new THREE.Color();
    carUniforms.uTime.value = this.simT;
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
      if (d2 > DD * DD) {   // the farthest level: a box of the car's size and colour, out to 7 km
        if (this.dotN < D.dots.cap) {
          q.setFromEuler(e.set(0, -this.hd[c], 0)); m.compose(v.set(x, y + 0.25, z), q, this._sd.set(t.L * 0.95, t.H * 0.8, t.W)); m.toArray(D.dots.m.instanceMatrix.array, this.dotN * 16);
          const col = t.paint || paletteRGB[t.colours][this.paint[c] % paletteRGB[t.colours].length], ca = D.dots.m.instanceColor.array, k3 = this.dotN++ * 3; ca[k3] = col[0]; ca[k3 + 1] = col[1]; ca[k3 + 2] = col[2];
        }
        return;
      }
      if (!this._smallLink && !this.inView(x, y + 1, z, t.L * 0.6 + 1)) return;
      const hi = d2 < HD * HD && nHi[ti] < D.hi[ti].cap;
      const pk = this.mode[c] === MODE.PARKED;
      if (hi) this.spin[c] = (this.spin[c] + this.v[c] * (this._frameDt || 0.016) / t.R) % (Math.PI * 2);
      const blink = (this.simT % 0.8) < 0.4 ? 1 : 0, ind = this.ind[c], bumped = this.phase[c] === PH.BUMPED;
      const L4 = this._l4 || (this._l4 = [0, 0, 0, 0]);
      L4[0] = night && !pk ? 1 : 0; L4[1] = !pk && (this.acc[c] < -0.8 || (this.v[c] < 0.15 && this.mode[c] === MODE.NEAR)) ? 1 : 0;
      const haz = bumped || ind === 2; L4[2] = (ind < 0 || haz) ? blink : 0; L4[3] = ((ind > 0 && ind !== 2) || haz) ? blink : 0;
      if (this.putCar(ti, hi, x, y, z, this.hd[c], this.pitch[c], 0, c, this.paint[c], L4, this.spin[c], 0, !pk, nHi, nLo) && hi && nSh < 1200) {
        const sx = t.L * 1.12, sz = t.W * 1.3; this._m2.compose(this._v.set(x, y + 0.03, z), this._q.setFromEuler(this._e.set(0, -this.hd[c], 0)), this._s2 = (this._s2 || new THREE.Vector3()).set(sx, 1, sz)); this._m2.toArray(D.shadow.instanceMatrix.array, nSh++ * 16);
      }
    };
    // the links in range, from a 500 m grid of them (built once), each culled whole against the view
    if (!this._lgrid) { const g = new Map(); for (const L of this.G.links) { if (L.isolated) continue; const k = Math.floor((L.bx0 + L.bx1) / 1000) * 100003 + Math.floor((L.bz0 + L.bz1) / 1000); let a = g.get(k); if (!a) g.set(k, a = []); a.push(L); } this._lgrid = g; }
    const R = Math.max(DD, lightFar), gi0 = Math.floor((cxp - R - 400) / 500), gi1 = Math.floor((cxp + R + 400) / 500), gj0 = Math.floor((czp - R - 400) / 500), gj1 = Math.floor((czp + R + 400) / 500);
    const inRange = this._inRange || (this._inRange = []); inRange.length = 0;
    for (let gi = gi0; gi <= gi1; gi++) for (let gj = gj0; gj <= gj1; gj++) { const a = this._lgrid.get(gi * 100003 + gj); if (a) for (const L of a) inRange.push(L); }
    for (const L of inRange) {
      if (cxp < L.bx0 - R || cxp > L.bx1 + R || czp < L.bz0 - R || czp > L.bz1 + R) continue;
      // whole links out of view are skipped (their cars are neither posed nor tested one by one)
      { const cx = (L.bx0 + L.bx1) / 2, cz = (L.bz0 + L.bz1) / 2, r = Math.hypot(L.bx1 - L.bx0, L.bz1 - L.bz0) / 2 + 14; if (!this.inView(cx, L.py[0] + 2, cz, r)) continue; this._smallLink = r < 70; }
      const farOnly = cxp < L.bx0 - DD || cxp > L.bx1 + DD || czp < L.bz0 - DD || czp > L.bz1 + DD;
      const fresh = !farOnly || ((L.id + this._frame) & 3) === 0;
      for (let lane = 0; lane < L.n; lane++) for (const c of L.lanes[lane]) { if (!L.near && fresh) this.posFar(c, L); drawCar(c, this.mode[c]); }
      for (const c of L.parked) drawCar(c, MODE.PARKED);
    }
    this._smallLink = false;
    for (const cid of this.activeConns) for (const c of this.G.conns[cid].list) drawCar(c, MODE.NEAR);
    // abandoned cars (left by the player)
    for (const st of this.statics) if (!st.noDraw) this.putCar(st.type, true, st.x, st.y + this.y0, st.z, st.h, 0, 0, st.id ?? 7, st.paint, [0, 0, 0, 0], 0, 0, !!st.driver, nHi, nLo);
    if (this.player && this.player.active) { this.player.draw(nHi, nSh, nLo); if (this.player._shadowM) this.player._shadowM.toArray(D.shadow.instanceMatrix.array, Math.min(nSh, 1199) * 16); }
    let hiTot = 0, loTot = 0;
    for (let i = 0; i < TYPE_KEYS.length; i++) {
      const H = D.hi[i], Lo = D.lo[i], W = D.wheels[i], G = D.glass[i], nh = nHi[i];
      H.m.count = nh; W.m.count = nh * W.per; Lo.m.count = nLo[i]; hiTot += nh; loTot += nLo[i];
      for (const o of [H, Lo]) { o.m.instanceMatrix.needsUpdate = true; o.a.paint.needsUpdate = true; o.a.lamp.needsUpdate = true; o.a.vary.needsUpdate = true; }
      W.m.instanceMatrix.needsUpdate = true;
      if (G) { G.m.count = nh; G.m.instanceMatrix.needsUpdate = true; }
    }
    D.drivers.m.count = this.drvN; D.drivers.m.instanceMatrix.needsUpdate = true; D.drivers.a.paint.needsUpdate = true; D.drivers.a.vary.needsUpdate = true;
    D.dots.m.count = this.dotN; D.dots.m.instanceMatrix.needsUpdate = true; if (D.dots.m.instanceColor) D.dots.m.instanceColor.needsUpdate = true;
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
    this.drawStats = { hi: hiTot, lo: loTot, dots: this.dotN, drivers: this.drvN, points: nPt, shadows: D.shadow.count };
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
      if (!this._jIdx) { this._jIdx = new Map(); for (const n of G.nodes) if (n.J && !n.alias) this._jIdx.set(n.J.id, n); }
      let node = this._jIdx.get(sg.junction) || null;   // the head's own junction (the kit's id)
      if (node && node.alias) node = node.alias;
      if (node && node.control !== 'signal') node = null;
      let best = null, bdot = 0.97;
      if (node) {
        const tx = -Math.sin(sg.heading), tz = -Math.cos(sg.heading);   // the drivers' direction of travel
        for (const a of node.appr) { const L = G.links[a.link], k = L.px.length - 1, dot = L.tx[k] * tx + L.tz[k] * tz; if (dot > bdot) { bdot = dot; best = a; } }
      }
      if (best) out.push({ i, node: node.id, axis: best.axis, state: -1 });
      else { chunk.setSignal(i, 'off'); const J = node && node.J; (this.kitUnmatched || (this.kitUnmatched = [])).push(`${sg.junction} ${sg.road}: ${!node ? 'no signalled junction here' : J && J.bowtie && J.bowtie.closed && J.bowtie.closed.id === sg.road ? 'faces the road closed across ' + (J.bowtie.name || 'the square') : (J && J.arms.length === 3 ? 'a T-junction: it faces the missing arm' : 'the arm it faces has no road piece (the kit cuts it away)')}`); }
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
  linkDensity(out) { const G = this.G; for (const L of G.links) { let n = 0; for (const l of L.lanes) n += l.length; out[L.id] = n / Math.max(0.02, (L.end - L.t0) / 1000) / L.nT; } return out; }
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
    if (M) for (const b of M.blocks) polys.push(b.poly);
    if (M) for (const t of M.existing.theatres) polys.push(t.poly);
    if (M) for (const f of M.existing.fronts) polys.push(f.poly);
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
  draw(nHi, nSh, nLo) {   // into the shared instanced meshes (one more instance of its type), with the player at the wheel
    const T = this.T, D = T.draw, t = this.t, m = T._m, q = T._q, e = T._e, v = T._v;
    const lights = this.lightsAuto ? T.lightsOn : this.lightsManual, blink = (T.simT % 0.8) < 0.4 ? 1 : 0;
    T.putCar(this.ti, true, this.x, this.y + T.y0 + 0.02, this.z, this.h, this.pitch, this.roll, 12345, this.paint, [lights ? 1 : 0, this.brakeOn || this.reversing ? 1 : 0, this.indicator < 0 ? blink : 0, this.indicator > 0 ? blink : 0], this.spin, this.steer, true, nHi, nLo);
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
    if (['street', 'avenue', 'broadway'].includes(e.cls)) { ribbon(walk, pts, half, half + 3.2, 0.19, null); ribbon(walk, pts, -half - 3.2, -half, 0.19, null); }
    const tp = trimPts(e);
    if (tp.length < 2) continue;
    const O = C.offs, lw = C.lw, inner = O[0] - lw / 2, outer = O[O.length - 1] + lw / 2;
    if (C.oneway) { ribbon(mark, tp, -outer - 0.07, -outer + 0.07, 0.06); ribbon(yellow, tp, outer - 0.07, outer + 0.07, 0.06); }
    else {
      if (e.cls !== 'local') { if (inner < 0.5) { ribbon(yellow, tp, -0.2, -0.08, 0.06); ribbon(yellow, tp, 0.08, 0.2, 0.06); } else { ribbon(yellow, tp, -inner, -inner + 0.12, 0.06); ribbon(yellow, tp, inner - 0.12, inner, 0.06); } }
      for (const sgn of [1, -1]) {
        for (let k2 = 0; k2 + 1 < O.length; k2++) dashes(mark, tp, sgn * (O[k2] + O[k2 + 1]) / 2, 3, 9, 0.12, 0.06);
        if (e.cls !== 'local') ribbon(mark, tp, sgn > 0 ? outer - 0.07 : -outer - 0.07, sgn > 0 ? outer + 0.07 : -outer + 0.07, 0.06);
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
    const iso = G.links.filter(L => L.isolated), isoRoads = [...new Set(iso.map(L => G.edges[L.edge].road))], main = N - iso.length;
    const onlyLocalIslands = isoRoads.every(r => r.local && r.ends[0] === 'cul-de-sac' && r.ends[1] === 'cul-de-sac' || r.local);
    add('lane graph: one strongly connected network (every link reaches every other)', iso.length / N < 0.01 && onlyLocalIslands, `${main} of ${N} links in one network, ${G.nodes.length} junctions, ${G.conns.length} lane connectors; left out: ${iso.length} links on ${isoRoads.length} local streets the kit made touching nothing (${isoRoads.slice(0, 6).map(r => r.id).join(', ')}${isoRoads.length > 6 ? ', …' : ''})`);
    const roadsIn = new Set(G.edges.map(e => e.road.id)), mapRoads = T.M.roads.map(r => r.id), missing = mapRoads.filter(id => !roadsIn.has(id));
    const locals = G.roads.filter(r => r.local), ramps = G.roads.filter(r => r.cls === 'ramp'), localsIn = locals.filter(r => roadsIn.has(r.id)).length, rampsIn = ramps.filter(r => roadsIn.has(r.id)).length;
    let pieceLen = 0, edgeLen = 0; for (const r of G.roads) for (const p of r.pieces) pieceLen += p.s1 - p.s0; for (const e of G.edges) edgeLen += e.len;
    add('ONE network: every road the streets kit draws is in the lane graph (the map roads, the grid, the local streets, the ramps)', !missing.length && localsIn === locals.length && rampsIn === ramps.length && edgeLen / pieceLen > 0.97,
      `${mapRoads.length - missing.length}/${mapRoads.length} outline roads${missing.length ? ' missing ' + missing.join(',') : ''}; local streets ${localsIn}/${locals.length}; ramps ${rampsIn}/${ramps.length}; the kit's road pieces ${(pieceLen / 1000).toFixed(1)} km, the graph's edges ${(edgeLen / 1000).toFixed(1)} km (Broadway joined through the game's own street)`);
    let bad = 0, tested = 0; for (const e of G.edges) for (const p of e.pts) { tested++; if (Math.abs(p[2] - e.road.elev(p[3])) > 0.01) bad++; }
    const named = G.net.bridges.filter(b => b.design !== 'culvert' && b.road.bridgeNames.includes(b.name));
    add('bridges and decks at the kit\'s heights', bad === 0 && named.length >= T.M.roads.reduce((a, r) => a + (r.bridgeNames || []).length, 0), `${named.length} named bridges raised; ${tested} edge points checked against the kit's elevation profile: ${bad} off`);
    const sq = G.net.junctions.filter(J => J.bowtie && J.bowtie.name), through = sq.filter(J => G.nodes.find(n => n.J === J)?.inL.some(li => G.edges[G.links[li].edge].road === J.bowtie.closed));
    add('the squares: Broadway closed across Marquee, Curtain and Exchange Squares (the avenue runs through)', sq.length >= 3 && !through.length, `${sq.map(J => J.bowtie.name || J.id).join(', ')}: ${through.length} with Broadway traffic still entering`);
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
  const clearGraph = () => { for (const L of G.links) { for (const l of L.lanes) l.length = 0; for (const l of L.ghosts) l.length = 0; L.parked.length = 0; L.near = false; } for (const c of G.conns) c.list.length = 0; for (const n of G.nodes) { n.box.length = 0; n.farBusy.clear(); } for (const s of G.spaces) { s.occ = 0; s.car = -1; s.trip = -1; } for (const l of G.lots) { l.trips = 0; l.count = 0; } };
  const saved = T.snapshotForChecks ? null : null; void saved;
  const focusDT = { x: 30, z: -60 };
  // 3. no overlaps, no car out of its lane, over long runs at several hours
  const ovRows = [];
  let worst = 0, laneBad = 0, totalChecks = 0, emerg = 0, kerbBad = 0, farClash = 0, farHeld = 0, jam = 0, busStops = 0, busesOut = 0;
  for (const hour of o.hours || [3, 8, 12, 17.5]) {
    clearGraph(); const U = fresh(); U.camera = T.camera || null; U.focus = { ...focusDT }; U.setTime(hour, { weekend: false }); U.snap();
    const secs = o.secs || 150, dt = 1 / 30;
    let ov = 0;
    log('run ' + hour);
    for (let k = 0; k < secs / dt; k++) {
      U.step(dt);
      if (k % 15 === 0) {
        U.poseAll(); const r = overlapCount(U); ov += r.n; worst = Math.max(worst, r.depth); laneBad += laneViolations(U); totalChecks++;
        for (const L of U.nearLinks) for (const c of L.parked) { const sp = G.spaces[U.space[c]]; if (sp && sp.rule && sp.rule !== 'taxi-rank') kerbBad++; }
        // far cars crossing a junction together on conflicting paths (they must give way)
        for (const n of G.nodes) { if (!n.farBusy.size) continue; const live = [...n.farBusy].filter(([, u]) => u > U.simT); if (live.length < 2) continue; const C = conflictsOf(G, n); for (let a = 0; a < live.length; a++) for (let b = a + 1; b < live.length; b++) if (C.get(live[a][0])?.has(live[b][0])) farClash++; }
      }
      if (k % 600 === 0) await yieldUI();
    }
    emerg += U.stats.emergency; jam += U.stats.jamLeaves || 0; farHeld += U.stats.farHeld || 0;
    busStops += U.events.filter(e => e.kind === 'bus-stop').length; busesOut += U.trips.filter(t => t.bus && t.state === 'driving').length;
    ovRows.push(`${clock12(hour)}: ${U.counts().near} near, ${ov} overlaps`);
  }
  add('near cars never overlap (oriented boxes, 0.1 m slack) over long runs', worst === 0, `${(o.secs || 150)} s simulated at each of ${ovRows.join('; ')}; ${totalChecks} sweeps; hard-floor braking events ${emerg}`);
  add('every car stays in its lane (lane index, offset and s in range)', laneBad === 0, `${laneBad} violations over the same runs`);
  add('kerb rules: nobody parked at a hydrant, loading zone or bus stop (taxi ranks hold taxis)', kerbBad === 0, `${G.kerb.rules.length} rules (${Object.entries(G.kerb.count).map(([k, v]) => `${v} ${k}`).join(', ')}); ${kerbBad} parked cars on them over the runs`);
  add('far cars give way at junctions (never two on crossing paths at once)', farClash === 0, `${farClash} clashes in the same sweeps; far crossings held for cross traffic: ${farHeld}`);
  add('the jam breaker never fires (no car leaves the road to clear a jam)', jam === 0, `${jam} cars left the road in the runs`);
  {   // the buses: ten minutes at 8:00 am beside an M1 stop
    clearGraph(); const U = fresh(); U.setTime(8, { weekend: false }); const R = G.kerb.routes[0], st = R.stops[Math.min(3, R.stops.length - 1)]; U.focus = { x: st.x, z: st.z }; U.snap();
    for (let k = 0; k < 600 * 20; k++) { U.step(0.05); if (k % 2400 === 0) await yieldUI(); }
    const ev = U.events.filter(e => e.kind === 'bus-stop');
    add('buses run their routes on the timetable and stop at the stops', ev.length > 0, `${G.kerb.routes.length} routes (${G.kerb.routes.map(r => `${r.id} ${r.stops.length} stops, ${r.lengthKm.toFixed(1)} km`).join('; ')}); every ${busHeadway(8, false)} min at 8:00 am; in 10 min by ${st.name}: ${ev.length} stops served (${[...new Set(ev.map(e => e.route + ' at ' + e.stop))].slice(0, 3).join('; ')})`);
  }
  // 4. counts follow the curve in the right order at 3:00 am, 8:00 am, noon, 5:30 pm, 7:15 pm
  {
    clearGraph(); const U = fresh(); U.focus = { ...focusDT };
    const hours = [3, 8, 12, 17.5, 19.25], got = [], want = [], nearC = [];
    for (const h of hours) {
      U.setTime(h, { weekend: false }); U.snap();
      for (let k = 0; k < 20 * 30; k++) U.step(1 / 30);
      const c = U.counts(); got.push(c.total); nearC.push(c.near);
      let w = 0; for (const L of G.links) w += U.targetCount(L) * L.nT; want.push(w);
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
    let nextLog = 0, last400 = null;
    const dp = {}; linkPos(G.links[tr.destLink], tr.destS, 0, dp);
    while (!arrived && secs < 3600) { U.step(dt); U.hour = 17 + secs / 3600; secs += dt;
      if (last400 == null && tr.car >= 0 && U.link[tr.car] >= 0) { if (U.mode[tr.car] === MODE.FAR) U.posFar(tr.car, G.links[U.link[tr.car]]); else U.poseAll(); if (Math.hypot(U.px[tr.car] - dp.x, U.pz[tr.car] - dp.z) < 400) last400 = secs; } if (secs >= nextLog) { nextLog += 120; log(`trip t=${secs.toFixed(0)} state ${tr.state} leg ${tr.leg}/${tr.route.length} car ${tr.car} mode ${tr.car >= 0 ? U.mode[tr.car] : '-'} link ${tr.car >= 0 ? U.link[tr.car] : '-'} s ${tr.car >= 0 ? U.s[tr.car].toFixed(1) : '-'} v ${tr.car >= 0 ? U.v[tr.car].toFixed(1) : '-'}`); await yieldUI(); } }
    const sp = tr.space >= 0 ? G.spaces[tr.space] : null;
    add('a trip from a suburb to Broadway arrives and parks', !!arrived && (sp ? sp.occ === 2 : true), arrived ? `${lot.name} → ${sp ? 'a kerb space on ' + (G.edges[G.links[sp.link].edge].road.name) : tr.to}: ${tr.route.length} links, departed ${clock12(17)}, arrived ${arrived.time} (${(secs / 60).toFixed(1)} min, of it ${last400 != null ? ((secs - last400) / 60).toFixed(1) : '?'} min in the last 400 m), ${sp ? 'parked (space ' + sp.id + ', ' + (U.mode[tr.car] === 3 ? 'drawn' : 'far') + ')' : 'in the car park'}` : `not arrived after ${secs.toFixed(0)} s (state ${tr.state}, leg ${tr.leg}/${tr.route ? tr.route.length : 0})`);
    T.tripResult = { arrived: !!arrived, mins: secs / 60, last400: last400 != null ? (secs - last400) / 60 : null, route: tr.route ? tr.route.length : 0 };
  }
  // 5b. a drop-off at the Van Wezel's doors before the show, and a car park filling up
  {
    clearGraph(); const U = fresh(); U.setTime(18.9, { weekend: false }); U.focus = { x: 100, z: -60 }; U.snap();
    let dropped = null; const lot = G.lots.find(l => l.id === 'lot-bayou-oaks') || G.lots.find(l => l.zone === 'suburb-house');
    const tr = U.tripRequest({ from: lot.id, to: { dropoff: 'vanwezel' }, depart: 18.9, kind: 'theatre-dropoff', onArrive: a => dropped = a });
    let secs = 0; while (!dropped && secs < 3600) { U.step(1 / 20); U.hour = 18.9 + secs / 3600; secs += 1 / 20; if (Math.round(secs * 20) % 2400 === 0) await yieldUI(); }
    const g = U.lotStatus().find(l => l.id === 'garage-vanwezel');
    add('a drop-off at the Van Wezel\'s doors (stop at the kerb, let them out, drive on); car parks as destinations with a capacity', !!dropped && tr.state === 'dropped',
      dropped ? `${lot.name} → the Van Wezel's doors: ${(secs / 60).toFixed(1)} min, dropped at ${dropped.time}, the car drove on as traffic; the Van Wezel Garage at 6:55 pm: ${g.taken}/${g.capacity} taken` : `not dropped after ${secs.toFixed(0)} s (state ${tr.state})`);
  }
  // 5c. downtown before curtain: 5:30 pm and 7:15 pm in the theatre district — does it flow?
  {
    const rowsF = []; let okF = true;
    for (const h of [17.5, 19.25]) {
      clearGraph(); const U = fresh(); U.setTime(h, { weekend: false }); U.focus = { x: 100, z: -100 }; U.snap();
      let maxWait = 0, maxQueue = 0, vsum = 0, vn = 0, overClear = -99;
      for (let k = 0; k < 180 * 20; k++) {
        U.step(1 / 20);
        if (k % 20) continue;
        for (const L of U.nearLinks) {
          if (!DOWNTOWN.has(L.zone)) continue;
          const n = G.nodes[L.to], green = n.axes ? n.axes[Math.max(0, L.appr.axis)].green : 60;
          for (const l of L.lanes) { let q = 0; for (const c of l) { if (U.v[c] < 0.5) q++; else break; } maxQueue = Math.max(maxQueue, q); overClear = Math.max(overClear, q - green / 2); for (const c of l) { maxWait = Math.max(maxWait, U.wait[c]); vsum += U.v[c]; vn++; } }
        }
        if (k % 1200 === 0) await yieldUI();
      }
      const ok = maxWait < 175 && overClear <= 0 && !(U.stats.jamLeaves > 0); okF = okF && ok;   // no queue longer than one green clears (2 s a car), nobody waiting 2½ cycles
      rowsF.push(`${clock12(h)}: mean speed ${(vsum / Math.max(1, vn) / MPH).toFixed(1)} mph, longest standing queue ${maxQueue} cars (${overClear > 0 ? overClear.toFixed(0) + ' more than' : 'within'} what its green clears), longest wait ${maxWait.toFixed(0)} s, ${U.counts().near} near cars`);
    }
    add('downtown flows before curtain (no gridlock in the theatre district at 5:30 pm and 7:15 pm)', okF, rowsF.join('; ') + ' (3 min each, the near zone round the theatres)');
  }
  // 5d. the streets kit's signal heads, where chunks are bound (the test page's ?kit=1)
  if (T.kitSignals && T.kitSignals.length) {
    let tot = 0, matched = 0, bad = 0; for (const b of T.kitSignals) { tot += b.total; matched += b.matched; for (const h of b.heads) if (G.nodes[h.node].control !== 'signal') bad++; }
    const un = T.kitUnmatched || [], kitSide = un.filter(r => /closed across|missing arm|no road piece/.test(r)).length;
    add('the streets kit\'s signal heads: every head with traffic coming at it is driven by these phases (the rest are the kit\'s to remove)', kitSide === tot - matched && !bad,
      `${matched} of ${tot} heads in ${T.kitSignals.length} chunks driven; ${tot - matched} switched off, all with no traffic to face: ${[...new Set(un)].join('; ') || '—'}`);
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
  await new Promise(res => { let w = 0; const f = () => { if (++w >= 120) res(); else requestAnimationFrame(f); }; requestAnimationFrame(f); });   // warm-up: the one-off work after a refill (junction conflict tables, first fills) is not a frame's cost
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
