// THE CITY'S STREETS: the network. Turns the outline map (assets/city/city-map.json) into everything the ground builder needs:
// the downtown grid expanded from its rule, the outline roads smoothed (round curves, no polyline kinks), suburban local
// streets and their lots (the map's local streets are a sketch, not data: they are made here, deterministically), junctions
// with their corner fillets and cut distances, bridges and overpasses with an elevation profile, the shore with its kinds
// (beach, seawall, mangrove, grassy bank), and fast spatial queries (water, district, shore distance, roads near a point).
// Pure data, no three.js. World metres, x east, north is -z, y up. See docs/city-streets.md.

export const LEVEL = {
  road: 0.71,          // the carriageway (THE STREET: pavement top 0.86, kerb 0.15)
  walk: 0.86,          // pavement top
  kerb: 0.15,
  ground: 0.70,        // open land (lawns, lots, plazas' base) — just under the road surface
  water: -0.45,        // the bay, gulf, river, creeks and ponds
  lot: 0.855,          // an empty downtown lot's pad
};

// Cross-sections. width = building line to building line (the map's width classes). road = kerb to kerb.
// lanes: per direction, from the centre out. park: parking lane width (each side). median: raised median width (0 = painted).
// verge: grass strip between kerb and sidewalk (FL); walk = (width - road) / 2.
export const CLASSES = {
  street:     { width: 18, road: 11, lanes: 1, laneW: 3.3, park: 2.2, median: 0, verge: 0, set: 'nyc', r: 4.5, centre: 'double-yellow', lampGap: 30, tree: 'street', treeGap: 9, signal: 'post' },
  avenue:     { width: 30, road: 20, lanes: 2, laneW: 3.6, park: 2.6, median: 0, verge: 0, set: 'nyc', r: 5.5, centre: 'double-yellow', lampGap: 32, tree: 'street', treeGap: 10, signal: 'mast' },
  broadway:   { width: 22, road: 12, lanes: 2, laneW: 3.0, park: 0, median: 0, verge: 0, set: 'nyc', r: 5.0, centre: 'double-yellow', lampGap: 26, tree: 'street', treeGap: 12, signal: 'mast' },
  main:       { width: 20, road: 14, lanes: 1, laneW: 3.5, park: 0, bike: 1.6, turn: 3.2, median: 0, verge: 1.2, set: 'fl', r: 9, centre: 'turn-lane', lampGap: 45, tree: 'oak', treeGap: 18, signal: 'mast' },
  arterial:   { width: 30, road: 21, lanes: 2, laneW: 3.35, park: 0, bike: 1.5, median: 4.1, verge: 2.4, set: 'fl', r: 12, centre: 'median', lampGap: 48, tree: 'palm', treeGap: 15, signal: 'mast' },
  causeway:   { width: 24, road: 19, lanes: 2, laneW: 3.5, park: 0, shoulder: 1.5, median: 2.0, medianKind: 'barrier', verge: 0, set: 'fl', r: 14, centre: 'median', lampGap: 40, tree: 'palm', treeGap: 20, signal: 'mast' },
  expressway: { width: 40, road: 31, lanes: 3, laneW: 3.6, park: 0, shoulder: 3.0, inner: 1.2, median: 1.0, medianKind: 'barrier', verge: 4.5, set: 'fl', r: 30, centre: 'median', lampGap: 60, tree: null, treeGap: 0, signal: null, noWalk: true },
  local:      { width: 15, road: 8, lanes: 1, laneW: 4.0, park: 0, median: 0, verge: 2.0, set: 'fl', r: 7, centre: 'none', lampGap: 0, tree: 'oak', treeGap: 16, signal: null },
  ramp:       { width: 11, road: 7.5, lanes: 1, laneW: 4.0, park: 0, median: 0, verge: 0, set: 'fl', r: 10, centre: 'none', lampGap: 55, tree: null, treeGap: 0, signal: null, noWalk: true, oneWay: true },
};
for (const k in CLASSES) { const C = CLASSES[k]; C.id = k; C.hr = C.road / 2; C.hw = C.width / 2; C.walkW = C.hw - C.hr; }

const SMOOTH_R = { expressway: 700, arterial: 260, causeway: 450, broadway: 0, main: 70, street: 0, avenue: 0, local: 40, ramp: 60 };

// ---------------------------------------------------------------- small maths
export const hashStr = s => { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; };
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const hash2 = (a, b, c = 0) => { let h = Math.imul((a | 0) ^ 0x9E3779B9, 0x85EBCA6B) ^ Math.imul((b | 0) + 0x632BE5AB, 0xC2B2AE35) ^ Math.imul((c | 0) + 0x1B873593, 0x27D4EB2F); h ^= h >>> 15; h = Math.imul(h, 0x2C1B3C6D); h ^= h >>> 12; return (h >>> 0) / 4294967296; };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const smooth = t => { t = clamp(t, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); };
export function pip(P, x, z) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > z) !== (b[1] > z) && x < a[0] + (z - a[1]) * (b[0] - a[0]) / (b[1] - a[1])) c = !c; } return c; }
export function segDist2(px, pz, ax, az, bx, bz) { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz; let t = L ? ((px - ax) * dx + (pz - az) * dz) / L : 0; t = clamp(t, 0, 1); const x = ax + t * dx - px, z = az + t * dz - pz; return [x * x + z * z, t]; }
// the distance from a segment to a polygon (0 when it touches or enters it)
export function segPolyDist(ax, az, bx, bz, P) {
  if (pip(P, ax, az) || pip(P, bx, bz)) return 0;
  let d2 = Infinity;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const p = P[j], q = P[i];
    if (lineX([ax, az], [bx, bz], p, q)?.every(t => t >= 0 && t <= 1)) return 0;
    d2 = Math.min(d2, segDist2(p[0], p[1], ax, az, bx, bz)[0], segDist2(ax, az, p[0], p[1], q[0], q[1])[0], segDist2(bx, bz, p[0], p[1], q[0], q[1])[0]);
  }
  return Math.sqrt(d2);
}
// convex polygons overlapping by more than eps (separating axes; touching edges do not count)
export function convexOverlap(A, B, eps = 0.05) {
  for (const P of [A, B]) for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const nx = -(P[i][1] - P[j][1]), nz = P[i][0] - P[j][0], l = Math.hypot(nx, nz); if (!l) continue;
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
    for (const p of A) { const v = (p[0] * nx + p[1] * nz) / l; a0 = Math.min(a0, v); a1 = Math.max(a1, v); }
    for (const p of B) { const v = (p[0] * nx + p[1] * nz) / l; b0 = Math.min(b0, v); b1 = Math.max(b1, v); }
    if (Math.min(a1, b1) - Math.max(a0, b0) <= eps) return false;
  }
  return true;
}
// any two simple polygons sharing interior (proper edge crossings, or a point well inside one in the other; touching does not count)
export function polysOverlap(A, B) {
  const ba = bboxOf(A), bb = bboxOf(B);
  if (ba.x1 <= bb.x0 || bb.x1 <= ba.x0 || ba.z1 <= bb.z0 || bb.z1 <= ba.z0) return false;
  const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  for (let i = 0, j = A.length - 1; i < A.length; j = i++) for (let k = 0, m = B.length - 1; k < B.length; m = k++) {
    const a = A[j], b = A[i], c = B[m], d = B[k], d1 = o(c, d, a), d2 = o(c, d, b), d3 = o(a, b, c), d4 = o(a, b, d);
    if (d1 * d2 < -1e-6 && d3 * d4 < -1e-6) return true;
  }
  const inner = P => { const c = [P.reduce((s, p) => s + p[0], 0) / P.length, P.reduce((s, p) => s + p[1], 0) / P.length]; return [c, ...P.map(p => [p[0] + (c[0] - p[0]) * 0.02, p[1] + (c[1] - p[1]) * 0.02])].filter(q => pip(P, q[0], q[1])); };
  return inner(A).some(q => pip(B, q[0], q[1])) || inner(B).some(q => pip(A, q[0], q[1]));
}
export function polyArea(P) { let a = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) a += (P[j][0] + P[i][0]) * (P[j][1] - P[i][1]); return a / 2; }
const bboxOf = P => { let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const [x, z] of P) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; } return { x0, x1, z0, z1 }; };
const inBox = (b, x, z, m = 0) => x >= b.x0 - m && x <= b.x1 + m && z >= b.z0 - m && z <= b.z1 + m;
function lineX(a, b, c, d) {   // intersection of p = a + t(b-a) and q = c + u(d-c): [t, u] or null
  const r0 = b[0] - a[0], r1 = b[1] - a[1], s0 = d[0] - c[0], s1 = d[1] - c[1], den = r0 * s1 - r1 * s0;
  if (Math.abs(den) < 1e-9) return null;
  const qx = c[0] - a[0], qz = c[1] - a[1];
  return [(qx * s1 - qz * s0) / den, (qx * r1 - qz * r0) / den];
}

// A big polygon with a band index (64 m bands in z) for fast inside tests.
class BandPoly {
  constructor(P, band = 64) {
    this.P = P; this.box = bboxOf(P); this.band = band; this.bands = new Map();
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const z0 = Math.min(P[i][1], P[j][1]), z1 = Math.max(P[i][1], P[j][1]);
      for (let k = Math.floor(z0 / band); k <= Math.floor(z1 / band); k++) { let L = this.bands.get(k); if (!L) this.bands.set(k, L = []); L.push(i); }
    }
  }
  inside(x, z) {
    if (!inBox(this.box, x, z)) return false;
    const L = this.bands.get(Math.floor(z / this.band)); if (!L) return false;
    const P = this.P, n = P.length; let c = false;
    for (const i of L) { const a = P[i], b = P[(i + n - 1) % n]; if ((a[1] > z) !== (b[1] > z) && x < a[0] + (z - a[1]) * (b[0] - a[0]) / (b[1] - a[1])) c = !c; }
    return c;
  }
}

// A grid of line segments for nearest queries. seg: { ax, az, bx, bz, ...payload }
class SegGrid {
  constructor(cell = 60) { this.cell = cell; this.m = new Map(); this.segs = []; }
  add(seg) {
    const i = this.segs.length; this.segs.push(seg); const c = this.cell;
    const x0 = Math.floor(Math.min(seg.ax, seg.bx) / c), x1 = Math.floor(Math.max(seg.ax, seg.bx) / c), z0 = Math.floor(Math.min(seg.az, seg.bz) / c), z1 = Math.floor(Math.max(seg.az, seg.bz) / c);
    for (let X = x0; X <= x1; X++) for (let Z = z0; Z <= z1; Z++) { const k = X * 100003 + Z; let L = this.m.get(k); if (!L) this.m.set(k, L = []); L.push(i); }
  }
  // every segment within r of (x, z): calls f(seg, d2, t)
  near(x, z, r, f) {
    const c = this.cell, seen = new Set();
    for (let X = Math.floor((x - r) / c); X <= Math.floor((x + r) / c); X++) for (let Z = Math.floor((z - r) / c); Z <= Math.floor((z + r) / c); Z++) {
      const L = this.m.get(X * 100003 + Z); if (!L) continue;
      for (const i of L) { if (seen.has(i)) continue; seen.add(i); const s = this.segs[i], [d2, t] = segDist2(x, z, s.ax, s.az, s.bx, s.bz); if (d2 <= r * r) f(s, d2, t); }
    }
  }
  nearest(x, z, r) { let best = null, bd = Infinity, bt = 0; this.near(x, z, r, (s, d2, t) => { if (d2 < bd) { bd = d2; best = s; bt = t; } }); return best ? { seg: best, d: Math.sqrt(bd), t: bt } : null; }
  inBox(x0, z0, x1, z1, f) {
    const c = this.cell, seen = new Set();
    for (let X = Math.floor(x0 / c); X <= Math.floor(x1 / c); X++) for (let Z = Math.floor(z0 / c); Z <= Math.floor(z1 / c); Z++) {
      const L = this.m.get(X * 100003 + Z); if (!L) continue; for (const i of L) if (!seen.has(i)) { seen.add(i); f(this.segs[i], i); }
    }
  }
}

// ---------------------------------------------------------------- polylines
// round every interior corner with an arc of radius R (cut back where segments are short); dense output
export function filletLine(P, R, step = 4) {
  if (P.length < 3 || !R) return P.map(p => [p[0], p[1]]);
  const out = [[P[0][0], P[0][1]]];
  for (let i = 1; i < P.length - 1; i++) {
    const A = P[i - 1], B = P[i], C = P[i + 1];
    let d1 = [B[0] - A[0], B[1] - A[1]], d2 = [C[0] - B[0], C[1] - B[1]]; const l1 = Math.hypot(...d1), l2 = Math.hypot(...d2);
    d1 = [d1[0] / l1, d1[1] / l1]; d2 = [d2[0] / l2, d2[1] / l2];
    const cr = d1[0] * d2[1] - d1[1] * d2[0], dot = clamp(d1[0] * d2[0] + d1[1] * d2[1], -1, 1), th = Math.acos(dot);
    if (th < 0.002) { out.push([B[0], B[1]]); continue; }
    let t = R * Math.tan(th / 2); t = Math.min(t, l1 * 0.48, l2 * 0.48); const r = t / Math.tan(th / 2);
    const T1 = [B[0] - d1[0] * t, B[1] - d1[1] * t], s = Math.sign(cr) || 1, n1 = [-d1[1] * s, d1[0] * s];
    const Cc = [T1[0] + n1[0] * r, T1[1] + n1[1] * r], a0 = Math.atan2(T1[1] - Cc[1], T1[0] - Cc[0]);
    const n = Math.max(2, Math.ceil(r * th / step));
    for (let k = 0; k <= n; k++) { const a = a0 + s * th * k / n; out.push([Cc[0] + Math.cos(a) * r, Cc[1] + Math.sin(a) * r]); }
  }
  out.push([P[P.length - 1][0], P[P.length - 1][1]]);
  // resample long straights so stations are never more than ~step*6 apart (elevation profiles bend there)
  const res = [out[0]];
  for (let i = 1; i < out.length; i++) { const a = out[i - 1], b = out[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 24); for (let k = 1; k <= n; k++) res.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
  return res;
}
export class Line {
  constructor(P) {
    this.P = P; this.cum = [0];
    for (let i = 1; i < P.length; i++) this.cum.push(this.cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    this.len = this.cum[this.cum.length - 1];
  }
  seg(s) { const C = this.cum; let lo = 0, hi = C.length - 1; if (s <= 0) return 0; if (s >= this.len) return C.length - 2; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (C[m] <= s) lo = m; else hi = m; } return lo; }
  // point, unit tangent (smoothed across vertices), left normal
  at(s) {
    const i = this.seg(s), P = this.P, C = this.cum, a = P[i], b = P[i + 1], L = C[i + 1] - C[i] || 1, t = clamp((s - C[i]) / L, 0, 1);
    const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t;
    let dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L;
    // blend toward the neighbouring segment's direction near the vertices (the fillets are dense, this removes the last facet)
    const blend = (j, w) => { if (j < 0 || j >= P.length - 1) return; const p = P[j], q = P[j + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; dx = dx * (1 - w) + (q[0] - p[0]) / l * w; dz = dz * (1 - w) + (q[1] - p[1]) / l * w; };
    if (t < 0.5) blend(i - 1, 0.5 - t); else blend(i + 1, t - 0.5);
    const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    return { x, z, dx, dz, nx: -dz, nz: dx };
  }
  // stations between s0 and s1: every vertex plus at most `step` apart
  stations(s0, s1, step = 4) {
    const out = [s0], C = this.cum;
    for (let i = this.seg(s0) + 1; i < C.length && C[i] < s1; i++) { if (C[i] > s0 + 0.05) { const last = out[out.length - 1], n = Math.ceil((C[i] - last) / step); for (let k = 1; k < n; k++) out.push(last + (C[i] - last) * k / n); out.push(C[i]); } }
    const last = out[out.length - 1], n = Math.max(1, Math.ceil((s1 - last) / step)); for (let k = 1; k <= n; k++) out.push(last + (s1 - last) * k / n);
    return out;
  }
}

// ---------------------------------------------------------------- the street's frame (THE STREET's stFrame, from the map)
function broadwayFrame(map) {
  const F = map.existing.broadway.frame, [ox, oz] = F.O, U = F.U, N = F.N;
  return { U, N, O: F.O, P: (u, w) => [ox + u * U[0] + w * N[0], oz + u * U[1] + w * N[1]], uw: (x, z) => [(x - ox) * U[0] + (z - oz) * U[1], (x - ox) * N[0] + (z - oz) * N[1]] };
}

// ---------------------------------------------------------------- the water and the shore
class Water {
  constructor(map, districts) {
    this.polys = []; this.islands = []; this.creeks = []; this.ponds = [];
    for (const w of map.water) {
      if (w.poly && (w.kind === 'gulf' || w.kind === 'bay' || w.kind === 'river')) this.polys.push({ id: w.id, kind: w.kind, bp: new BandPoly(w.poly) });
      else if (w.poly) this.ponds.push({ id: w.id, kind: 'pond', P: w.poly, box: bboxOf(w.poly) });
      else if (w.line) { const c = { id: w.id, kind: 'creek', line: w.line, width: w.width || 14, grid: new SegGrid(80) }; for (let i = 1; i < w.line.length; i++) c.grid.add({ ax: w.line[i - 1][0], az: w.line[i - 1][1], bx: w.line[i][0], bz: w.line[i][1] }); this.creeks.push(c); }
    }
    for (const I of map.islands) this.islands.push({ id: I.id, name: I.name, bp: new BandPoly(I.poly), P: I.poly });
    // the shore: the mainland's coastlines, the islands, the ponds and the creeks' banks (water-to-water edges are not shores)
    this.shore = new SegGrid(50); this.lines = [];
    const addLine = (id, P, closed, src) => {
      const L = { id, P, closed, src, types: [] }; this.lines.push(L);
      const n = closed ? P.length : P.length - 1;
      for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % P.length]; this.shore.add({ ax: a[0], az: a[1], bx: b[0], bz: b[1], line: L, i, src }); }
    };
    for (const c of map.coastlines) addLine(c.id, c.line, false, 'coast');
    for (const I of map.islands) addLine(I.id, I.poly, true, 'island');
    for (const p of this.ponds) addLine(p.id, p.P, true, 'pond');
    this.districts = districts;
    // each shore edge's kind, from the water beside it and the land's zone
    for (const L of this.lines) {
      const n = L.closed ? L.P.length : L.P.length - 1;
      for (let i = 0; i < n; i++) {
        const a = L.P[i], b = L.P[(i + 1) % L.P.length], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l;
        let k1 = this.kindAt(mx + nx * 30, mz + nz * 30), k2 = this.kindAt(mx - nx * 30, mz - nz * 30);
        const wk = k1 || k2, land = k1 ? [mx - nx * 30, mz - nz * 30] : [mx + nx * 30, mz + nz * 30], D = districts.at(land[0], land[1]);
        const zone = D ? D.zone : null, run = hash2(hashStr(L.id), Math.floor(i / 14));
        let t = 'grass';
        if (L.src === 'pond') t = run < 0.5 ? 'grass' : 'reeds';
        else if (wk === 'gulf') t = 'beach';
        else if (wk === 'bay' || wk === 'river') {
          if (zone && (zone.startsWith('downtown') || zone === 'theatre-district' || zone === 'industrial' || zone === 'fl-waterfront' || zone === 'fl-civic')) t = 'seawall';
          else if (zone === 'park') t = 'mangrove';
          else if (zone === 'suburb-house' || zone === 'suburb-apartment') t = run < 0.62 ? 'seawall' : 'mangrove';
          else if (zone === 'fl-resort') t = run < 0.3 ? 'seawall' : 'mangrove';
          else t = 'mangrove';
        }
        L.types.push(t);
      }
    }
  }
  kindAt(x, z) {
    for (const I of this.islands) if (I.bp.inside(x, z)) return null;
    for (const p of this.ponds) if (inBox(p.box, x, z) && pip(p.P, x, z)) return 'pond';
    for (const c of this.creeks) { let hit = false; c.grid.near(x, z, c.width / 2, () => { hit = true; }); if (hit) return 'creek'; }
    for (const w of this.polys) if (w.bp.inside(x, z)) return w.kind;
    return null;
  }
  isWater(x, z) { return this.kindAt(x, z) !== null; }
  // signed distance to the nearest shore (positive on land), capped at R; and that shore's kind
  shoreAt(x, z, R = 90) {
    let bd = R * R, type = null, src = null;
    this.shore.near(x, z, R, (s, d2) => { if (d2 < bd) { bd = d2; type = s.line.types[s.i]; src = s.src; } });
    let d = Math.sqrt(bd);
    for (const c of this.creeks) c.grid.near(x, z, R + c.width / 2, (s, d2) => { const e = Math.sqrt(d2) - c.width / 2; if (Math.abs(e) < d) { d = Math.abs(e); type = 'creek'; src = 'creek'; } });
    const wet = this.kindAt(x, z);
    return { d: wet ? -d : d, type: type || (wet ? 'open' : 'inland'), kind: wet };
  }
}

class Districts {
  constructor(map) { this.list = map.districts.map(D => ({ ...D, box: bboxOf(D.poly) })); }
  at(x, z) { for (const D of this.list) if (inBox(D.box, x, z) && pip(D.poly, x, z)) return D; return null; }
}

// ---------------------------------------------------------------- local street names (the map has none for them)
const LOCAL_NAMES = ['Sea Grape Ln', 'Heron Way', 'Pelican Dr', 'Coral Ave', 'Mango St', 'Ibis Ct', 'Osprey Ln', 'Hibiscus Dr', 'Bougainvillea Ave', 'Jasmine Way', 'Gardenia St', 'Poinciana Dr', 'Tarpon Ln', 'Snook Ct', 'Manatee Ave', 'Dolphin Dr', 'Egret Way', 'Spoonbill Ln', 'Seagull St', 'Sandpiper Ct',
  'Cypress Dr', 'Magnolia Ave', 'Live Oak Ln', 'Sabal Palm Dr', 'Banyan Way', 'Gumbo Limbo Ln', 'Cocoplum Ct', 'Royal Palm Way', 'Mahogany Dr', 'Orchid Ln', 'Citrus St', 'Key Lime Ct', 'Grove St', 'Orange Blossom Ln', 'Kumquat Ct', 'Avocado Ave',
  'Sunset Dr', 'Bayview Ave', 'Tidewater Ln', 'Shell Rd', 'Driftwood Dr', 'Sand Dollar Ln', 'Conch Ct', 'Starfish Way', 'Lagoon Dr', 'Harbor Ln', 'Anchor Way', 'Mariner Ct', 'Seaside Ave', 'Gulfview Dr', 'Breakwater Ln', 'Beacon St',
  'Palmetto Ln', 'Myrtle St', 'Laurel Ct', 'Hickory Ln', 'Pine Needle Dr', 'Saw Palmetto Ln', 'Wiregrass Ct', 'Cardinal Dr', 'Mockingbird Ln', 'Bluejay Way', 'Kingfisher Ct', 'Wren St', 'Tanager Ln', 'Whippoorwill Dr', 'Pinecone Ct', 'Shady Oak Ln', 'Fern St', 'Bamboo Ln', 'Coconut Grove Dr', 'Tamarind Ln'];

// ---------------------------------------------------------------- PREPARE
const CACHE = new WeakMap();
export function prepare(map, opts = {}) {
  if (CACHE.has(map) && !opts.fresh) return CACHE.get(map);
  const t0 = performance.now();
  const NET = { map, roads: [], junctions: [], lots: [], notes: [], bf: broadwayFrame(map) };
  NET.districts = new Districts(map);
  NET.water = new Water(map, NET.districts);
  const B = map.existing.broadway;
  // the existing street, as the page builds it today: the road and both rows of fronts, from the west end block's outer face
  // (u -160) to the east one's (u 350). Nothing of ours is built inside it; roads stop at its edge.
  const ex = opts.existingU || [-160, 350], bf = NET.bf;
  NET.exclude = [{ id: 'existing-street', poly: [bf.P(ex[0], 34.5), bf.P(ex[1], 34.5), bf.P(ex[1], -49), bf.P(ex[0], -49)] }];
  const sup = map.blocks.find(b => b.id === 'block-super'); if (sup) NET.exclude.push({ id: 'theatre-superblock', poly: sup.poly });
  for (const E of NET.exclude) E.box = bboxOf(E.poly);
  NET.excluded = (x, z, m = 0) => NET.exclude.some(E => inBox(E.box, x, z, m) && (pip(E.poly, x, z) || (m > 0 && edgeNear(E.poly, x, z, m))));
  const edgeNear = (P, x, z, m) => { for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (segDist2(x, z, P[j][0], P[j][1], P[i][0], P[i][1])[0] < m * m) return true; return false; };

  // 1. ROADS: the outline roads (smoothed) and the downtown grid (expanded from its rule)
  const addRoad = (r) => {
    const C = CLASSES[r.cls]; const pts = filletLine(r.line, r.smoothR ?? SMOOTH_R[r.cls] ?? 0);
    const road = { id: r.id, name: r.name || '', cls: r.cls, C, line0: r.line, L: new Line(pts), hr: C.hr, hw: C.hw, ends: r.ends || [null, null], bridgeNames: r.bridgeNames || [], local: !!r.local, district: r.district || null, cuts: [], bridges: [], over: [], under: [], aprons: [] };
    road.walkBlocks = []; road.idx = NET.roads.length; NET.roads.push(road); return road;
  };
  for (const r of map.roads) addRoad({ ...r, cls: r.class });
  const G = map.downtownGrid, xs = {}, zs = {};
  for (let k = G.streetK[0]; k <= G.streetK[1]; k++) xs[k] = G.streetX0 + G.streetPitch * k;
  for (let j = G.avenueJ[0]; j <= G.avenueJ[1]; j++) zs[j] = G.avenueZ0 + G.avenuePitch * j;
  const zN = zs[G.avenueJ[0]], zS = zs[G.avenueJ[1]], sup0 = (G.exceptions.find(e => e.id === 'theatre-superblock') || {}).streetsK || [];
  for (const k in xs) {
    const x = xs[k], name = G.streetNames[k] || `${k} Street`;
    if (sup0.includes(+k)) {
      const u = (x - bf.P(0, -11)[0]) / bf.U[0], zb = bf.P(u, -11)[1];
      addRoad({ id: `street-${k}a`, name, cls: 'street', line: [[x, zN], [x, zb]] });
      addRoad({ id: `street-${k}b`, name, cls: 'street', line: [[x, zs[1]], [x, zS]] });
    } else addRoad({ id: `street-${k}`, name, cls: 'street', line: [[x, zN], [x, zS]] });
  }
  for (const j in zs) addRoad({ id: `avenue-${j}`, name: G.avenueNames[j] || `Avenue ${j}`, cls: 'avenue', line: [[xs[G.streetK[0]], zs[j]], [xs[G.streetK[1]], zs[j]]] });
  NET.grid = { xs, zs };

  // 2. LOCAL STREETS in the suburbs (scanlines across each district, ends snapped to the arterials, cul-de-sacs at water)
  const outline = new SegGrid(120);
  for (const r of NET.roads) for (let i = 1; i < r.L.P.length; i++) outline.add({ ax: r.L.P[i - 1][0], az: r.L.P[i - 1][1], bx: r.L.P[i][0], bz: r.L.P[i][1], road: r });
  const roadAt = (x, z, R) => outline.nearest(x, z, R);
  let nameI = 0;
  const localPlan = [];
  for (const D of NET.districts.list) {
    const kind = D.zone === 'suburb-house' ? { pitch: 88, depth: 36, front: 24 } : D.zone === 'suburb-apartment' ? { pitch: 150, depth: 66, front: 56 } : null;
    if (!kind) continue;
    const bb = D.box, rr = rng(hashStr(D.id));
    const horiz = (bb.x1 - bb.x0) >= (bb.z1 - bb.z0) * 0.6;   // run the locals across the district's long way (E-W unless tall and thin)
    const scan = (along) => {
      // along: true = lines of constant z (E-W), false = constant x (N-S)
      const lo = along ? bb.z0 : bb.x0, hi = along ? bb.z1 : bb.x1, off = kind.pitch * (0.5 + rr() * 0.2);
      for (let c = lo + off; c < hi - kind.pitch * 0.4; c += kind.pitch) {
        // crossings of the line with the district's edges
        const P = D.poly, xsx = [];
        for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
          const a = P[j], b = P[i], ca = along ? a[1] : a[0], cb = along ? b[1] : b[0];
          if ((ca > c) !== (cb > c)) { const t = (c - ca) / (cb - ca); xsx.push(along ? a[0] + (b[0] - a[0]) * t : a[1] + (b[1] - a[1]) * t); }
        }
        xsx.sort((p, q) => p - q);
        for (let i = 0; i + 1 < xsx.length; i += 2) localPlan.push({ D, kind, along, c, a: xsx[i], b: xsx[i + 1] });
      }
    };
    scan(horiz);
    // a cross street every ~520 m the other way in wide districts
    const span = horiz ? bb.x1 - bb.x0 : bb.z1 - bb.z0;
    if (span > 900 && kind.pitch < 100) {
      const lo = horiz ? bb.x0 : bb.z0, n = Math.floor(span / 520);
      for (let k = 1; k <= n; k++) {
        const c = lo + span * k / (n + 1), P = D.poly, xsx = [];
        for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[j], b = P[i], ca = horiz ? a[0] : a[1], cb = horiz ? b[0] : b[1]; if ((ca > c) !== (cb > c)) { const t = (c - ca) / (cb - ca); xsx.push(horiz ? a[1] + (b[1] - a[1]) * t : a[0] + (b[0] - a[0]) * t); } }
        xsx.sort((p, q) => p - q);
        for (let i = 0; i + 1 < xsx.length; i += 2) localPlan.push({ D, kind, along: !horiz, c, a: xsx[i], b: xsx[i + 1], cross: true });
      }
    }
  }
  for (const L of localPlan) {
    const pt = v => L.along ? [v, L.c] : [L.c, v];
    // the ends: snapped to a road's centreline if one is within 40 m, else stopped short (a cul-de-sac)
    const endAt = (v, dir) => {
      // walk inward from the end looking for an outline road crossing near it
      for (let e = -30; e <= 60; e += 3) {
        const p = pt(v + dir * e), q = roadAt(p[0], p[1], 3);
        if (q && !q.seg.road.local && q.seg.road.cls !== 'expressway') return { v: v + dir * e, snap: true };
      }
      return { v: v + dir * 48, snap: false };
    };
    const A = endAt(L.a, 1), Bv = endAt(L.b, -1);
    if (Bv.v - A.v < 140) continue;
    // not along an existing road (a district's edge on an arterial): any point of it within 45 m of a road running the same way
    const alongRoad = [0.1, 0.3, 0.5, 0.7, 0.9].some(f => { const p = pt(A.v + (Bv.v - A.v) * f); let hit = false; outline.near(p[0], p[1], 45, sg => { const dx = sg.bx - sg.ax, dz = sg.bz - sg.az, l = Math.hypot(dx, dz) || 1; if (Math.abs(L.along ? dx / l : dz / l) > 0.85) hit = true; }); return hit; });
    if (alongRoad) continue;
    // split at water, at expressways and inside the existing street
    const pieces = []; let cur = A.v, curSnap = A.snap, wet = false;
    for (let v = A.v; v <= Bv.v; v += 4) {
      const p = pt(v), bad = NET.water.isWater(p[0], p[1]) || (() => { const q = roadAt(p[0], p[1], 26); return q && q.seg.road.cls === 'expressway'; })() || NET.excluded(p[0], p[1], 20);
      if (bad && !wet) { if (v - 40 - cur > 120) pieces.push([cur, v - 40, curSnap, false]); wet = true; }
      if (!bad && wet) { cur = v + 40; curSnap = false; wet = false; }
    }
    if (!wet && Bv.v - cur > 120) pieces.push([cur, Bv.v, curSnap, Bv.snap]);
    for (const [a, b, sa, sb] of pieces) {
      const name = LOCAL_NAMES[(hashStr(L.D.id) + nameI++) % LOCAL_NAMES.length];
      const r = addRoad({ id: `local-${L.D.id}-${NET.roads.length}`, name, cls: 'local', line: [pt(a), pt(b)], local: true, district: L.D.id, ends: [sa ? null : 'cul-de-sac', sb ? null : 'cul-de-sac'] });
      r.lotKind = L.kind;
      for (let i = 1; i < r.L.P.length; i++) outline.add({ ax: r.L.P[i - 1][0], az: r.L.P[i - 1][1], bx: r.L.P[i][0], bz: r.L.P[i][1], road: r });
    }
  }

  // 3. JUNCTIONS: every crossing of two roads' centrelines, every end that lands on another road
  const segs = new SegGrid(100);
  for (const r of NET.roads) for (let i = 1; i < r.L.P.length; i++) segs.add({ ax: r.L.P[i - 1][0], az: r.L.P[i - 1][1], bx: r.L.P[i][0], bz: r.L.P[i][1], road: r, i: i - 1 });
  NET.roadSegs = segs;
  const hits = [];
  for (let a = 0; a < segs.segs.length; a++) {
    const A = segs.segs[a], la = Math.hypot(A.bx - A.ax, A.bz - A.az) || 1;
    segs.inBox(Math.min(A.ax, A.bx) - 4, Math.min(A.az, A.bz) - 4, Math.max(A.ax, A.bx) + 4, Math.max(A.az, A.bz) + 4, (Bs, b) => {
      if (b <= a || Bs.road === A.road) return;
      const lb = Math.hypot(Bs.bx - Bs.ax, Bs.bz - Bs.az) || 1, X = lineX([A.ax, A.az], [A.bx, A.bz], [Bs.ax, Bs.az], [Bs.bx, Bs.bz]);
      if (!X) return;
      const tolA = 3 / la, tolB = 3 / lb, [t, u] = X;
      if (t < -tolA || t > 1 + tolA || u < -tolB || u > 1 + tolB) return;
      // a hit beyond a segment's own end must be the road's real end (not an interior vertex: that's the next segment's job)
      const ra = A.road, rb = Bs.road, sA = ra.L.cum[A.i] + clamp(t, 0, 1) * la, sB = rb.L.cum[Bs.i] + clamp(u, 0, 1) * lb;
      if ((t < 0 && A.i > 0) || (t > 1 && A.i < ra.L.P.length - 2) || (u < 0 && Bs.i > 0) || (u > 1 && Bs.i < rb.L.P.length - 2)) return;
      hits.push({ x: A.ax + (A.bx - A.ax) * t, z: A.az + (A.bz - A.az) * t, a: ra, sa: sA, b: rb, sb: sB });
    });
  }
  // ends meeting ends (continuations: Broadway into the causeway, into Broadway East)
  for (const r of NET.roads) for (const [s, P] of [[0, r.L.P[0]], [r.L.len, r.L.P[r.L.P.length - 1]]]) for (const q of NET.roads) {
    if (q.idx <= r.idx) continue;
    for (const [s2, Q] of [[0, q.L.P[0]], [q.L.len, q.L.P[q.L.P.length - 1]]]) if (Math.hypot(P[0] - Q[0], P[1] - Q[1]) < 3) hits.push({ x: P[0], z: P[1], a: r, sa: s, b: q, sb: s2 });
  }
  // cluster into nodes
  const nodes = [], nodeGrid = new Map(), nkey = (X, Z) => X * 100003 + Z;
  for (const h of hits) {
    let N = null; const X = Math.floor(h.x / 16), Z = Math.floor(h.z / 16);
    for (let i = -1; i <= 1 && !N; i++) for (let j = -1; j <= 1 && !N; j++) for (const n of nodeGrid.get(nkey(X + i, Z + j)) || []) if (Math.hypot(n.x - h.x, n.z - h.z) < 8) { N = n; break; }
    if (!N) { N = { x: h.x, z: h.z, k: 0, on: [] }; nodes.push(N); const k = nkey(X, Z); if (!nodeGrid.has(k)) nodeGrid.set(k, []); nodeGrid.get(k).push(N); }
    for (const [r, s] of [[h.a, h.sa], [h.b, h.sb]]) if (!N.on.some(o => o.road === r && Math.abs(o.s - s) < 12)) N.on.push({ road: r, s });
  }
  // grade separation: an expressway passes over everything (no junction); its own ramps meet the roads below
  NET.ramps = [];
  for (const N of nodes) {
    const ex = N.on.find(o => o.road.cls === 'expressway');
    if (!ex || N.on.length < 2) continue;
    const others = N.on.filter(o => o.road.cls !== 'expressway' && o.road.cls !== 'ramp');
    if (others.length && ex.s > 5 && ex.s < ex.road.L.len - 5) {
      const under = others[0];
      ex.road.over.push({ s: ex.s, H: 7.8, span: under.road.hw + 8, under: under.road.id });
      under.road.under.push({ s: under.s, by: ex.road.id });
      N.skip = true;
      NET.ramps.push({ ex: ex.road, s: ex.s, under: under.road, us: under.s, x: N.x, z: N.z });
    }
  }
  // 3b. RAMPS ("outline level": a diamond at each overpass): four one-way ramps from the expressway's edge to the road below
  for (const R of NET.ramps) {
    const E = R.ex.L, U = R.under.L, eu = U.at(R.us), sideSign = [1, -1];
    for (const along of [1, -1]) for (const side of sideSign) {
      const pE = s => { const p = E.at(clamp(R.s + along * s, 0, E.len)); return p; };
      const off = (p, o) => [p.x + p.nx * o * side, p.z + p.nz * o * side];
      const hE = R.ex.hr + CLASSES.ramp.hr + 0.02, wide = R.ex.hw + 16;
      const P0 = off(pE(330), hE), P1 = off(pE(250), hE + 3), P2 = off(pE(170), wide), P3 = off(pE(R.under.hw + 30), wide);
      // the last point on the under-road's centreline, so the junction finder joins them
      const P3p = pE(R.under.hw + 30), d = [P3p.x - R.x, P3p.z - R.z], l = Math.hypot(...d) || 1;
      const ux = eu.dx, uz = eu.dz, sgn = Math.sign((P3[0] - R.x) * ux + (P3[1] - R.z) * uz) || 1;
      const t = ((P3[0] - eu.x) * ux + (P3[1] - eu.z) * uz);
      const P4 = [eu.x + ux * t, eu.z + uz * t];
      if (Math.hypot(P4[0] - P3[0], P4[1] - P3[1]) > 120 || d[0] / l > 2) continue;
      const r = addRoad({ id: `ramp-${R.ex.id}-${Math.round(R.s)}-${along}-${side}`, name: `${R.ex.name} ramp`, cls: 'ramp', line: [P0, P1, P2, P3, P4], smoothR: 60 });
      r.rampOf = { ex: R.ex, s0: R.s + along * 330, side };
      for (let i = 1; i < r.L.P.length; i++) segs.add({ ax: r.L.P[i - 1][0], az: r.L.P[i - 1][1], bx: r.L.P[i][0], bz: r.L.P[i][1], road: r, i: i - 1 });
      // its end on the under-road: a node
      nodes.push({ x: P4[0], z: P4[1], on: [{ road: r, s: r.L.len }, { road: R.under, s: U.seg(0) === 0 ? nearestS(U, P4) : nearestS(U, P4) }] });
      R.ex.gaps = R.ex.gaps || []; R.ex.gaps.push({ side, s0: Math.min(R.s + along * 330, R.s + along * 240), s1: Math.max(R.s + along * 330, R.s + along * 240) });
    }
  }
  function nearestS(Lb, p) { let best = 0, bd = Infinity; for (let i = 1; i < Lb.P.length; i++) { const a = Lb.P[i - 1], b = Lb.P[i], [d2, t] = segDist2(p[0], p[1], a[0], a[1], b[0], b[1]); if (d2 < bd) { bd = d2; best = Lb.cum[i - 1] + t * (Lb.cum[i] - Lb.cum[i - 1]); } } return best; }

  // 3c. BOW-TIE SQUARES: where two roads cross at a shallow angle (Broadway over the avenues, 16°) their carriageways run
  // together for ~90 m each way. A third road crossing inside that zone (a numbered street) is not let through: it stops at
  // the square's edge (the map's squares are paved), so the square is one clean two-road junction.
  for (const N of nodes) {
    if (N.skip) continue;
    const roads = [...new Set(N.on.map(o => o.road))]; if (roads.length < 2) continue;
    // the pair that crosses at a shallow angle (a third road through the same point is cut back like the others below)
    let pair = null;
    for (let i = 0; i < roads.length && !pair; i++) for (let j = i + 1; j < roads.length; j++) { const p1 = roads[i].L.at(N.on.find(o => o.road === roads[i]).s), p2 = roads[j].L.at(N.on.find(o => o.road === roads[j]).s), cc = Math.abs(p1.dx * p2.dx + p1.dz * p2.dz); if (cc >= Math.cos(30 * Math.PI / 180) && cc < 0.9999) { pair = [roads[i], roads[j], cc]; break; } }
    if (!pair) continue;
    const [ra, rb, c] = pair;
    const R = (ra.hw + rb.hw) / Math.sqrt(1 - c * c) + 10;
    N.bowtie = { roads: [ra, rb], R };
    const inZone = (x, z) => { if (Math.hypot(x - N.x, z - N.z) > R) return false; let hit = false; segs.near(x, z, 20, (sg, d2) => { if ((sg.road === ra || sg.road === rb) && d2 < (sg.road.hw + 0.5) ** 2) hit = true; }); return hit; };
    for (const o of N.on.filter(o => o.road !== ra && o.road !== rb)) {
      let s0 = o.s, s1 = o.s; const r3 = o.road;
      while (s0 > 0 && inZone(...(q => [q.x, q.z])(r3.L.at(s0 - 1)))) s0 -= 1;
      while (s1 < r3.L.len && inZone(...(q => [q.x, q.z])(r3.L.at(s1 + 1)))) s1 += 1;
      (r3.cutOut ||= []).push([Math.max(0, s0 - 0.5), Math.min(r3.L.len, s1 + 0.5)]);
    }
    N.on = N.on.filter(o => o.road === ra || o.road === rb);
    for (const M of nodes) {
      if (M === N || M.skip || M.bowtie || Math.hypot(M.x - N.x, M.z - N.z) > R) continue;
      if (!M.on.some(o => o.road === ra || o.road === rb)) continue;
      for (const o of M.on) {
        const r3 = o.road; if (r3 === ra || r3 === rb) continue;
        let s0 = o.s, s1 = o.s;
        while (s0 > 0 && inZone(...(q => [q.x, q.z])(r3.L.at(s0 - 1)))) s0 -= 1;
        while (s1 < r3.L.len && inZone(...(q => [q.x, q.z])(r3.L.at(s1 + 1)))) s1 += 1;
        (r3.cutOut ||= []).push([Math.max(0, s0 - 0.5), Math.min(r3.L.len, s1 + 0.5)]);
      }
      M.skip = true;
    }
  }

  // 4. NODES → JUNCTIONS with arms, corner fillets and cut distances
  let jid = 0;
  const build = (N) => {
    const arms = [];
    // a road through the node once or more (merged nodes): its backward arm from its first hit, its forward arm from its last
    const by = new Map(); for (const o of N.on) { const L = by.get(o.road) || []; L.push(o.s); by.set(o.road, L); }
    for (const [r, ss] of by) {
      const s0 = Math.min(...ss), s1 = Math.max(...ss), p0 = r.L.at(s0), p1 = r.L.at(s1);
      if (s0 > 2) arms.push({ road: r, s: s0, dir: -1, ox: p0.x, oz: p0.z, dx: -p0.dx, dz: -p0.dz });
      if (s1 < r.L.len - 2) arms.push({ road: r, s: s1, dir: 1, ox: p1.x, oz: p1.z, dx: p1.dx, dz: p1.dz });
    }
    if (arms.length < 2) return null;
    if (NET.excluded(N.x, N.z, 4)) return null;
    for (const a of arms) { a.ang = Math.atan2(a.dz, a.dx); a.nx = -a.dz; a.nz = a.dx; a.hr = a.road.hr; a.hw = a.road.hw; a.cut = 2; }
    arms.sort((p, q) => p.ang - q.ang);
    const J = { id: null, x: N.x, z: N.z, arms, corners: [], node: N };
    // a bow-tie square: the avenue carries the traffic straight through; the other road (Broadway) is closed across the square
    if (N.bowtie && new Set(arms.map(a => a.road)).size === 2) { const rs = [...new Set(arms.map(a => a.road))], keep = rs.find(r => r.cls === 'avenue') || rs[0]; if (arms.filter(a => a.road === keep).length === 2) J.bowtie = { keep, closed: rs.find(r => r !== keep), name: (map.downtownGrid.squares || []).find(q => Math.hypot(q.at[0] - N.x, q.at[1] - N.z) < 60)?.name || null }; }
    const n = arms.length;
    for (let i = 0; i < n; i++) {
      const a = arms[i], b = arms[(i + 1) % n];
      let gap = b.ang - a.ang; if (n === 2 && i === 1 || gap <= 0) gap += Math.PI * 2; if (gap > Math.PI * 2) gap -= Math.PI * 2;
      const r = Math.min(a.road.C.r, b.road.C.r), K = { a: i, b: (i + 1) % n, gap, r, straight: gap >= 2.88 };
      if (!K.straight) {
        // the fillet's centre: on a's left kerb line offset r, and on b's right kerb line offset r
        const pa = [a.ox + a.nx * (a.hr + r), a.oz + a.nz * (a.hr + r)], pb = [b.ox - b.nx * (b.hr + r), b.oz - b.nz * (b.hr + r)];
        const X = lineX(pa, [pa[0] + a.dx, pa[1] + a.dz], pb, [pb[0] + b.dx, pb[1] + b.dz]);
        if (!X || X[0] < 0 || X[1] < 0 || X[0] > 150 || X[1] > 150) K.straight = true;   // (near-parallel arms: no fillet)
        else {
          K.ta = X[0]; K.tb = X[1]; K.C = [pa[0] + a.dx * X[0], pa[1] + a.dz * X[0]];
          const ob = lineX([a.ox + a.nx * a.hw, a.oz + a.nz * a.hw], [a.ox + a.nx * a.hw + a.dx, a.oz + a.nz * a.hw + a.dz], [b.ox - b.nx * b.hw, b.oz - b.nz * b.hw], [b.ox - b.nx * b.hw + b.dx, b.oz - b.nz * b.hw + b.dz]);
          if (ob && ob[0] > 0 && ob[1] > 0) { K.tOa = ob[0]; K.tOb = ob[1]; }
          a.cut = Math.max(a.cut, K.ta); b.cut = Math.max(b.cut, K.tb);
        }
      }
      if (K.straight) { a.cut = Math.max(a.cut, 6); b.cut = Math.max(b.cut, 6); }
      J.corners.push(K);
    }
    // every arm at least as far out as the widest crossing road's half width (crossings and stop bars sit beyond it)
    for (const a of arms) a.cut = Math.max(a.cut, Math.min(40, Math.max(...arms.filter(q => q !== a).map(q => q.hr)) * 0.6));
    // the walks' cuts: a's left side, b's right side (acute corners push them out to where the building lines part)
    for (const K of J.corners) {
      const a = arms[K.a], b = arms[K.b];
      a.wcL = Math.max(a.wcL || 0, a.cut, K.tOa && K.tOa < a.cut + 400 ? K.tOa : 0);
      b.wcR = Math.max(b.wcR || 0, b.cut, K.tOb && K.tOb < b.cut + 400 ? K.tOb : 0);
    }
    // a MINOR junction: a local street (or a ramp) meeting a bigger road that runs straight through. The big road is not
    // cut (its median and markings run on: right in, right out); the small one's mouth is a polygon from the big road's
    // kerb line, its corners filleted; the big road's walk gives way over the corners on that side.
    const RANK = { expressway: 6, arterial: 5, causeway: 5, broadway: 4, avenue: 4, main: 4, street: 3, local: 2, ramp: 2 };
    const thr = [...new Set(arms.map(a => a.road))].filter(rd => arms.filter(a => a.road === rd).length === 2 && RANK[rd.cls] >= 4).sort((p, q) => RANK[q.cls] - RANK[p.cls])[0];
    if (thr && arms.filter(a => a.road !== thr).every(a => RANK[a.road.cls] <= 2)) {
      J.minor = true; J.major = thr;
      for (const a of arms) if (a.road === thr) { a.through = true; a.cut = 0; a.wcL = 0; a.wcR = 0; }
      for (const K of J.corners) { const a = arms[K.a], b = arms[K.b]; if (a.through && b.through) K.skip = true; if (a.through && !K.straight) a.wcL = Math.max(a.wcL, K.ta, K.tOa && K.tOa < 400 ? K.tOa : 0); if (b.through && !K.straight) b.wcR = Math.max(b.wcR, K.tb, K.tOb && K.tOb < 400 ? K.tOb : 0); }

    }
    for (const a of arms) { if (a.through) continue; a.wcL = a.wcL || a.cut; a.wcR = a.wcR || a.cut; }
    J.signal = !J.minor && arms.length >= 3 && arms.some(a => a.road.C.signal) && !arms.every(a => a.road.cls === 'local') && !(arms.some(a => a.road.cls === 'local') && arms.length === 3);
    J.stop = arms.some(a => a.road.cls === 'local') && !J.signal;
    J.nyc = arms.some(a => a.road.C.set === 'nyc');
    J.names = [...new Set(arms.map(a => a.road.name).filter(Boolean))];
    return J;
  };
  // build them; where two junctions' cuts overlap on a road (a bow-tie square, two crossings a few metres apart), merge
  // their nodes and build again
  let live = nodes.filter(N => !N.skip);
  for (let pass = 0; pass < 4; pass++) {
    const Js = live.map(build), parent = live.map((_, i) => i), find = i => parent[i] === i ? i : (parent[i] = find(parent[i]));
    const spans = new Map();
    Js.forEach((J, i) => { if (!J) return; for (const a of J.arms) { if (a.through) continue; const L = spans.get(a.road) || []; L.push([a.dir > 0 ? a.s : a.s - a.cut, a.dir > 0 ? a.s + a.cut : a.s, i]); spans.set(a.road, L); } });
    let merged = false;
    for (const L of spans.values()) { L.sort((p, q) => p[0] - q[0]); for (let k = 1; k < L.length; k++) for (let m = 0; m < k; m++) if (L[m][1] > L[k][0] + 0.01 && find(L[m][2]) !== find(L[k][2]) && Math.hypot(live[L[m][2]].x - live[L[k][2]].x, live[L[m][2]].z - live[L[k][2]].z) < 60 && new Set([...live[L[m][2]].on, ...live[L[k][2]].on].map(o => o.road)).size <= 3) { parent[find(L[k][2])] = find(L[m][2]); merged = true; } }
    if (!merged) { live = live.map((N, i) => ({ N, J: Js[i] })); break; }
    const groups = new Map(); live.forEach((N, i) => { const r = find(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(N); });
    live = [...groups.values()].map(G => G.length === 1 ? G[0] : { x: G.reduce((s, n) => s + n.x, 0) / G.length, z: G.reduce((s, n) => s + n.z, 0) / G.length, on: G.flatMap(n => n.on) });
  }
  if (live.length && !live[0].N) live = live.map(N => ({ N, J: build(N) }));
  for (const { J } of live) {
    if (!J) continue;
    J.id = 'j' + (jid++);
    for (const a of J.arms) {
      if (a.through) {
        const thr = a.road;
        if (a.wcL > 0) { const e = a.s + a.dir * a.wcL; thr.walkBlocks.push({ side: a.dir, s0: Math.min(a.s, e), s1: Math.max(a.s, e) }); }
        if (a.wcR > 0) { const e = a.s + a.dir * a.wcR; thr.walkBlocks.push({ side: -a.dir, s0: Math.min(a.s, e), s1: Math.max(a.s, e) }); }
        continue;
      }
      const s0 = a.dir > 0 ? a.s : a.s - a.cut, s1 = a.dir > 0 ? a.s + a.cut : a.s; a.road.cuts.push({ s0, s1, J, arm: a });
    }
    NET.junctions.push(J);
  }
  // each road's pieces: what is left between its junctions' cuts and outside the existing street
  for (const r of NET.roads) {
    r.cuts.sort((p, q) => p.s0 - q.s0);
    const pieces = []; let s = 0, startJ = null, startArm = null;
    for (const c of r.cuts) { if (c.s0 > s + 0.5 && c.J !== startJ) pieces.push({ s0: s, s1: c.s0, j0: startJ, a0: startArm, j1: c.J, a1: c.arm }); if (c.s1 > s) { s = c.s1; startJ = c.J; startArm = c.arm; } }
    if (r.L.len > s + 0.5) pieces.push({ s0: s, s1: r.L.len, j0: startJ, a0: startArm, j1: null, a1: null });
    for (const [c0, c1] of r.cutOut || []) for (let i = pieces.length - 1; i >= 0; i--) {
      const p = pieces[i]; if (c1 <= p.s0 || c0 >= p.s1) continue;
      const parts = [];
      if (c0 - p.s0 > 1) parts.push({ ...p, s1: c0, j1: null, a1: null, plazaEnd: true });
      if (p.s1 - c1 > 1) parts.push({ ...p, s0: c1, j0: null, a0: null, plazaStart: true });
      pieces.splice(i, 1, ...parts);
    }
    // the existing street: cut out (stations every 2 m)
    const out = [];
    for (const p of pieces) {
      let cur = null;
      for (let t = p.s0; t <= p.s1 + 1e-6; t += 2) {
        const q = r.L.at(Math.min(t, p.s1)), bad = NET.excluded(q.x, q.z, 0);
        if (!bad && !cur) cur = { ...p, s0: t === p.s0 ? p.s0 : t, j0: t === p.s0 ? p.j0 : null, a0: t === p.s0 ? p.a0 : null, exStart: t !== p.s0 };
        if (bad && cur) { cur.s1 = Math.max(cur.s0, t - 2 + refine(r, t - 2, t)); cur.j1 = null; cur.a1 = null; cur.exEnd = true; if (cur.s1 - cur.s0 > 1) out.push(cur); cur = null; }
      }
      if (cur) { cur.s1 = p.s1; if (cur.s1 - cur.s0 > 1) out.push(cur); }
    }
    r.pieces = out;
  }
  function refine(r, a, b) { let lo = 0, hi = b - a; for (let k = 0; k < 20; k++) { const m = (lo + hi) / 2, q = r.L.at(a + m); if (NET.excluded(q.x, q.z, 0)) hi = m; else lo = m; } return lo; }

  // 5. BRIDGES: where a road's centreline crosses water. The deck's level, the design, the approach ramps.
  const BRIDGE_DESIGN = { 'Bayfront Bridge': 'bascule', 'Heron Bridge': 'arch-hump', 'Tamarind Bridge': 'bascule', 'Expressway River Bridge': 'girder', 'Long Shoal Bridge': 'arch-hump', 'Coquina Bridge': 'arch-hump' };
  NET.bridges = [];
  for (const r of NET.roads) {
    const spans = []; let a = null;
    for (let s = 0; s <= r.L.len; s += 2) { const q = r.L.at(s), w = NET.water.isWater(q.x, q.z); if (w && a === null) a = s; if (!w && a !== null) { spans.push([a, s]); a = null; } }
    if (a !== null) spans.push([a, r.L.len]);
    // merge spans with tiny land gaps (sand bars)
    const merged = []; for (const sp of spans) { const l = merged[merged.length - 1]; if (l && sp[0] - l[1] < 12) l[1] = sp[1]; else merged.push(sp.slice()); }
    let ni = 0;
    for (const [s0, s1] of merged) {
      const L = s1 - s0; if (L < 3) continue;
      const big = L > 60, name = big && r.bridgeNames[ni] ? r.bridgeNames[ni++] : (L > 60 ? `${r.name} Bridge` : `${r.name} culvert`);
      let design = L <= 48 ? 'culvert' : L <= 280 ? 'arch' : (BRIDGE_DESIGN[name] || (r.cls === 'expressway' ? 'girder' : (hashStr(name) & 1 ? 'bascule' : 'arch-hump')));
      if (r.cls === 'expressway' && design !== 'culvert') design = 'girder';
      const H = { culvert: LEVEL.road, arch: 4.6, causeway: 2.9, bascule: 2.9, 'arch-hump': 2.9, girder: 9.5 }[design];
      const br = { id: `${r.id}-br${NET.bridges.length}`, name, road: r, s0: s0 - 1, s1: s1 + 1, len: L, design, H, clearance: { culvert: 0.9, arch: 3.4, bascule: 1.8, 'arch-hump': 1.8, girder: 8.0 }[design] };
      if (design === 'bascule' || design === 'arch-hump') { const m = (s0 + s1) / 2; br.nav = { s: m, half: design === 'bascule' ? 26 : 70, H: design === 'bascule' ? 7.2 : 12.5, ramp: design === 'bascule' ? 105 : 220 }; br.clearance = design === 'bascule' ? 5.6 : 10.6; }
      r.bridges.push(br); NET.bridges.push(br);
    }
  }
  // the elevation profile: bridges' decks and navigation humps, overpasses; ramps at 4.5 % eased at both ends
  for (const r of NET.roads) {
    const bumps = [];
    for (const b of r.bridges) {
      if (b.design === 'culvert') continue;
      const rise = b.H - LEVEL.road, Lr = rise / 0.045;
      // as much of the ramp on land as the junctions allow
      const room0 = Math.max(10, b.s0 - Math.max(0, ...r.cuts.filter(c => c.s1 <= b.s0 + 1).map(c => c.s1)) - 8), room1 = Math.max(10, Math.min(r.L.len, ...r.cuts.filter(c => c.s0 >= b.s1 - 1).map(c => c.s0)) - b.s1 - 8);
      const l0 = Math.min(Lr, room0), l1 = Math.min(Lr, room1);
      bumps.push({ a: b.s0 - l0, b: b.s0 - l0 + Lr, c: b.s1 + l1 - Lr, d: b.s1 + l1, h: rise });
      if (b.nav) bumps.push({ a: b.nav.s - b.nav.half - b.nav.ramp, b: b.nav.s - b.nav.half, c: b.nav.s + b.nav.half, d: b.nav.s + b.nav.half + b.nav.ramp, h: b.nav.H - LEVEL.road });
      b.rampIn = [b.s0 - l0, b.s1 + l1];
    }
    for (const o of r.over) { const rise = o.H - LEVEL.road, Lr = rise / 0.04; bumps.push({ a: o.s - o.span - Lr, b: o.s - o.span, c: o.s + o.span, d: o.s + o.span + Lr, h: rise }); }
    r.bumps = bumps;
    r.elev = bumps.length ? (s) => { let e = 0; for (const B of bumps) { if (s <= B.a || s >= B.d) continue; const k = s < B.b ? smooth((s - B.a) / (B.b - B.a)) : s > B.c ? smooth((B.d - s) / (B.d - B.c)) : 1; e = Math.max(e, k * B.h); } return LEVEL.road + e; } : () => LEVEL.road;
    r.raised = (s) => r.elev(s) > LEVEL.road + 0.02;
  }
  // ramps follow their expressway's level at their start (both are on the ground there by construction)

  // 6. PARKS: polygons the park layout uses (map sites with a point get the block or the land round them)
  // clear of every road's corridor (half its width + 0.5 m), but `self`: the WHOLE polygon (v1.2, 2026-12-22: it tested only
  // the points given, so a park's square could straddle a street between its corners). A segment is in the way when it
  // crosses the polygon, an end of it is inside, or it passes within the corridor of an edge.
  const clearOfRoads = (P, self) => {
    const bb = bboxOf(P); let ok = true;
    segs.inBox(bb.x0 - 32, bb.z0 - 32, bb.x1 + 32, bb.z1 + 32, sg => {
      if (!ok || sg.road === self) return;
      if (segPolyDist(sg.ax, sg.az, sg.bx, sg.bz, P) < sg.road.hw + 0.5) ok = false;
    });
    return ok;
  };
  NET.clearOfRoads = clearOfRoads;
  const dry = pts => pts.every(([x, z]) => !NET.water.isWater(x, z));
  NET.parks = [];
  // Founders Park: its two blocks, each laid out (the grid's street between them stays: it is the map's)
  map.blocks.filter(b => b.zone === 'park').forEach((b, i) => NET.parks.push({ id: i ? `founders-park-${i + 1}` : 'founders-park', name: 'Founders Park', poly: b.poly, style: 'formal' }));
  const bpk = map.sites.find(s => s.id === 'bayfront-park');
  if (bpk) { const [cx, cz] = bpk.at; NET.parks.push({ id: 'bayfront-park', name: 'Bayfront Park', poly: [[cx - 120, cz - 260], [cx + 100, cz - 260], [cx + 100, cz + 260], [cx - 120, cz + 260]], style: 'bay', clipWater: true }); }
  for (const s of map.sites.filter(s => s.kind === 'beach')) NET.parks.push({ id: s.id, name: s.name, poly: [[s.at[0] - 90, s.at[1] - 150], [s.at[0] + 120, s.at[1] - 150], [s.at[0] + 120, s.at[1] + 150], [s.at[0] - 90, s.at[1] + 150]], style: 'beach', clipWater: true });
  for (const D of NET.districts.list.filter(d => d.zone === 'park')) NET.parks.push({ id: D.id, name: D.name, poly: D.poly, style: D.id === 'royal-palm' ? 'golf' : 'wild', district: true });
  // a neighbourhood park in every suburb of houses (140 x 110 m of land at its middle, if it is dry and clear of roads)
  // (v1.2: the whole green must be clear of the roads; if the middle is not, the nearest clear spot on a 4 m grid within
  // 240 m of it, its middle inside the district as before, 140 x 110 m or, failing that, a green one block deep, 150 x 62 m)
  for (const D of NET.districts.list.filter(d => d.zone === 'suburb-house')) {
    const cx0 = (D.box.x0 + D.box.x1) / 2, cz0 = (D.box.z0 + D.box.z1) / 2, P0 = [[cx0 - 70, cz0 - 55], [cx0 + 70, cz0 - 55], [cx0 + 70, cz0 + 55], [cx0 - 70, cz0 + 55]];
    // (only where the old test, the corners alone, gave the district a park: no district gains or loses one)
    if (!pip(D.poly, cx0, cz0) || !dry(P0) || !P0.every(([x, z]) => { let ok = true; segs.near(x, z, 32, (sg, d2) => { if (d2 < (sg.road.hw + 0.5) ** 2) ok = false; }); return ok; })) continue;
    let found = null;
    for (let k = 0; k <= 60 && !found; k++) {           // rings of a 4 m grid, nearest first (k: the ring, 240 m at most)
      const ring = [];
      for (let i = -k; i <= k; i++) for (let j = -k; j <= k; j++) if (Math.max(Math.abs(i), Math.abs(j)) === k) ring.push([i * 4, j * 4]);
      ring.sort((a, b) => (a[0] * a[0] + a[1] * a[1]) - (b[0] * b[0] + b[1] * b[1]) || a[0] - b[0] || a[1] - b[1]);
      for (const [ox, oz] of ring) {
        const cx = cx0 + ox, cz = cz0 + oz; if (!pip(D.poly, cx, cz)) continue;
        // the full square, or a green one block deep (the locals are 88 m apart): along either way
        for (const [hx, hz] of [[70, 55], [75, 31], [31, 75]]) {
          const P = [[cx - hx, cz - hz], [cx + hx, cz - hz], [cx + hx, cz + hz], [cx - hx, cz + hz]];
          if (dry([...P, [cx, cz]]) && clearOfRoads(P, null)) { found = P; break; }
        }
        if (found) break;
      }
    }
    if (found) NET.parks.push({ id: `park-${D.id}`, name: /park$/i.test(D.name) ? `${D.name} Green` : `${D.name} Park`, poly: found, style: 'neighbourhood' });
  }
  for (const pk of NET.parks) pk.box = bboxOf(pk.poly);
  NET.parkAt = (x, z, m = 0) => NET.parks.find(p => !p.district && inBox(p.box, x, z, m) && (pip(p.poly, x, z) || (m && edgeNearP(p.poly, x, z, m)))) || null;
  const edgeNearP = (P, x, z, m) => { for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (segDist2(x, z, P[j][0], P[j][1], P[i][0], P[i][1])[0] < m * m) return true; return false; };

  // 7. LOTS: downtown blocks (the map's), and — made on demand, road by road (100,000 of them over the whole city) —
  // suburban house and apartment lots along the locals, strip and industrial lots along the big roads. Each lot:
  // { id, kind, zone, district, poly, front: {x, z, dx, dz} (the street side, facing out), driveway?, carpark?, whole? }.
  // Every lot is clear of every road corridor, of water, of the parks and of the existing street.
  NET.blockLots = map.blocks.map(b => ({ id: b.id, kind: b.id === 'block-super' ? 'existing' : (b.zone === 'park' ? 'park' : 'block'), zone: b.zone, district: b.district, poly: b.poly, storeys: b.storeys, name: b.name || null, box: bboxOf(b.poly) }));
  // the lots of one road as it lays them out, before another road is looked at (cached)
  const rawLotsOf = (r) => {
    if (r._raw) return r._raw;
    const lots = [], aprons = [];
    for (const pc of r.pieces || []) {
      const lk = r.lotKind;
      if (r.local && lk) {
        for (const side of [1, -1]) {
          for (let s = pc.s0 + 10; s + lk.front <= pc.s1 - 10; s += lk.front) {
            const a = r.L.at(s), b = r.L.at(s + lk.front), o0 = r.hw + 0.2, o1 = r.hw + lk.depth;
            const P = [[a.x + a.nx * o0 * side, a.z + a.nz * o0 * side], [b.x + b.nx * o0 * side, b.z + b.nz * o0 * side], [b.x + b.nx * o1 * side, b.z + b.nz * o1 * side], [a.x + a.nx * o1 * side, a.z + a.nz * o1 * side]];
            const mid = [(P[0][0] + P[2][0]) / 2, (P[0][1] + P[2][1]) / 2], test = [...P, mid];
            if (!dry(test) || !clearOfRoads(P, r) || test.some(p => NET.excluded(p[0], p[1], 2) || NET.parkAt(p[0], p[1], 1))) continue;
            const D = NET.districts.at(mid[0], mid[1]); if (!D || (D.zone !== 'suburb-house' && D.zone !== 'suburb-apartment')) continue;
            const dw = s + lk.front * (hash2(r.idx, Math.round(s), side) < 0.5 ? 0.22 : 0.78);
            const lot = { id: `lot-${r.idx}-${side > 0 ? 'l' : 'r'}-${Math.round(s)}`, kind: D.zone === 'suburb-apartment' ? 'apartment' : 'house', zone: D.zone, district: D.id, poly: side > 0 ? P : [P[1], P[0], P[3], P[2]], road: r.id, front: { x: (P[0][0] + P[1][0]) / 2, z: (P[0][1] + P[1][1]) / 2, dx: -a.nx * side, dz: -a.nz * side }, driveway: { s: dw, side } };
            lots.push(lot); aprons.push({ s: dw, side, w: lk.front > 40 ? 7.5 : 4.2, lot: lot.id });
          }
        }
      } else if (!r.local && (r.cls === 'arterial' || r.cls === 'main')) {
        for (const side of [1, -1]) {
          for (let s = pc.s0 + 25; s + 80 <= pc.s1 - 25; s += 85) {
            const a = r.L.at(s + 40), D = NET.districts.at(a.x + a.nx * side * (r.hw + 50), a.z + a.nz * side * (r.hw + 50));
            if (!D || (D.zone !== 'fl-commercial-strip' && D.zone !== 'industrial')) continue;
            const ind = D.zone === 'industrial', depth = ind ? 110 : 100, park = ind ? 28 : 42;
            const q0 = r.L.at(s), q1 = r.L.at(s + 80), off = (q, o) => [q.x + q.nx * o * side, q.z + q.nz * o * side];
            const o0 = r.hw + 0.2, om = r.hw + park, o1 = r.hw + depth;
            const Pall = [off(q0, o0), off(q1, o0), off(q1, o1), off(q0, o1)], mid = off(a, (o0 + o1) / 2), test = [...Pall, mid, off(a, o1 - 2)];
            if (!dry(test) || !clearOfRoads(Pall, r) || test.some(p => NET.excluded(p[0], p[1], 2) || NET.parkAt(p[0], p[1], 1))) continue;
            const ord = P => side > 0 ? P : [P[1], P[0], P[3], P[2]];
            const lot = { id: `lot-${r.idx}-${side > 0 ? 'l' : 'r'}-${Math.round(s)}`, kind: ind ? 'industrial' : 'strip', zone: D.zone, district: D.id, road: r.id,
              poly: ord([off(q0, om), off(q1, om), off(q1, o1), off(q0, o1)]), carpark: ord([off(q0, o0), off(q1, o0), off(q1, om), off(q0, om)]), whole: Pall,
              front: { x: off(a, o0)[0], z: off(a, o0)[1], dx: -a.nx * side, dz: -a.nz * side }, driveway: { s: s + 18, side } };
            lots.push(lot); aprons.push({ s: s + 18, side, w: 9, lot: lot.id }); aprons.push({ s: s + 62, side, w: 9, lot: lot.id });
          }
        }
      }
    }
    for (const l of lots) l.box = bboxOf(l.whole || l.poly);
    return (r._raw = { lots, aprons });
  };
  // A road's lots (v1.2, 2026-12-22): its own, less any that overlaps a lot of a road made before it (a lower index: the map's
  // roads, then the locals in the order they were laid). Lots are made road by road, so at a corner a cross street's lots
  // ran into the long street's. Deterministic and order-free: a lot is tested against the other roads' lots as they lay
  // them out (rawLotsOf), whatever has been asked for before. A dropped lot draws no driveway apron and no mailbox.
  const LOT_ROADS = r => r.local ? !!r.lotKind : (r.cls === 'arterial' || r.cls === 'main');
  NET.lotsOf = (r) => {
    if (r.lots) return r.lots;
    const { lots: raw, aprons } = rawLotsOf(r), keep = [], dropped = [];
    for (const l of raw) {
      const b = l.box, A = l.whole || l.poly, lower = new Set();
      segs.inBox(b.x0 - 130, b.z0 - 130, b.x1 + 130, b.z1 + 130, sg => { if (sg.road.idx < r.idx && LOT_ROADS(sg.road)) lower.add(sg.road); });
      let hit = null;
      for (const q of [...lower].sort((p, q2) => p.idx - q2.idx)) {
        for (const m of rawLotsOf(q).lots) if (m.box.x1 > b.x0 && m.box.x0 < b.x1 && m.box.z1 > b.z0 && m.box.z0 < b.z1 && convexOverlap(A, m.whole || m.poly)) { hit = m.id; break; }
        if (hit) break;
      }
      if (hit) dropped.push({ id: l.id, by: hit }); else keep.push(l);
    }
    const ids = new Set(keep.map(l => l.id));
    r.aprons = aprons.filter(a => ids.has(a.lot)).sort((p, q) => p.s - q.s);
    r.droppedLots = dropped;
    return (r.lots = keep);
  };
  // CLAIMS (v1.2): kit lots a section has taken for something else (a school, a pond, a shopping corner). They stay in
  // lotsOf (a section's rules and listed lots refer to them by id) but draw no driveway apron and no mailbox.
  // NET.claim(ids, areas) adds lot ids, and polygons (every kit lot overlapping one is claimed). A chunk built before a
  // claim keeps what it drew. NET.claimed(lotId) and NET.apronsOf(road) are what the ground builder reads.
  NET.claims = { ids: new Set(), areas: [] };
  NET.claim = (ids = [], areas = []) => {
    for (const id of ids) NET.claims.ids.add(id);
    for (const P of areas) {
      if (!P || P.length < 3) continue;
      NET.claims.areas.push(P); const b = bboxOf(P);
      for (const l of NET.lotsIn(b.x0, b.z0, b.x1, b.z1)) if (l.road && polysOverlap(l.whole || l.poly, P)) NET.claims.ids.add(l.id);
    }
    return NET.claims.ids.size;
  };
  NET.claimed = id => NET.claims.ids.has(id);
  NET.apronsOf = r => { NET.lotsOf(r); return NET.claims.ids.size ? r.aprons.filter(a => !NET.claims.ids.has(a.lot)) : r.aprons; };
  // every lot touching a box (the blocks, and the lots of every road near it)
  NET.lotsIn = (x0, z0, x1, z1) => {
    const out = NET.blockLots.filter(l => l.box.x1 >= x0 && l.box.x0 <= x1 && l.box.z1 >= z0 && l.box.z0 <= z1), roads = new Set();
    segs.inBox(x0 - 130, z0 - 130, x1 + 130, z1 + 130, sg => roads.add(sg.road));
    for (const r of roads) for (const l of NET.lotsOf(r)) if (l.box.x1 >= x0 && l.box.x0 <= x1 && l.box.z1 >= z0 && l.box.z0 <= z1) out.push(l);
    return out;
  };

  // 8. downtown cells' slivers (Broadway's cut corners that are not blocks): paved squares
  NET.slivers = [];
  {
    const ks = Object.keys(xs).map(Number).sort((a, b) => a - b), js = Object.keys(zs).map(Number).sort((a, b) => a - b);
    const hwS = CLASSES.street.hw, hwA = CLASSES.avenue.hw, hwB = CLASSES.broadway.hw;
    for (let i = 0; i + 1 < ks.length; i++) for (let j = 0; j + 1 < js.length; j++) {
      const x0 = xs[ks[i]] + hwS, x1 = xs[ks[i + 1]] - hwS, z0 = zs[js[j]] + hwA, z1 = zs[js[j + 1]] - hwA;
      const cell = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
      // Broadway's band: its centre line at w -11 in the street frame; keep w > 0 and w < -22
      const sides = [clipHalf(cell, (x, z) => bf.uw(x, z)[1] - (-11 + hwB)), clipHalf(cell, (x, z) => (-11 - hwB) - bf.uw(x, z)[1])];
      if (sides.every(s => s.length >= 3 && Math.abs(polyArea(s)) > Math.abs(polyArea(cell)) - 1)) continue;   // not cut by Broadway
      for (const P of sides) {
        if (P.length < 3 || Math.abs(polyArea(P)) < 2) continue;
        const cx = P.reduce((s, p) => s + p[0], 0) / P.length, cz = P.reduce((s, p) => s + p[1], 0) / P.length;
        if (map.blocks.some(b => pip(b.poly, cx, cz))) continue;
        if (NET.excluded(cx, cz)) continue;
        NET.slivers.push({ id: `square-${ks[i]}-${js[j]}-${NET.slivers.length}`, poly: P, area: Math.abs(polyArea(P)) });
      }
    }
  }

  NET.stats = { roads: NET.roads.length, locals: NET.roads.filter(r => r.local).length, ramps: NET.roads.filter(r => r.cls === 'ramp').length, junctions: NET.junctions.length, bridges: NET.bridges.length, blocks: NET.blockLots.length, parks: NET.parks.length, slivers: NET.slivers.length, ms: Math.round(performance.now() - t0) };
  CACHE.set(map, NET);
  return NET;
}

// clip a convex polygon to f(x, z) >= 0
export function clipHalf(P, f) {
  const out = [];
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], fa = f(a[0], a[1]), fb = f(b[0], b[1]);
    if (fa >= 0) out.push(a);
    if ((fa >= 0) !== (fb >= 0)) { const t = fa / (fa - fb); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  }
  return out;
}
export const geo = { bboxOf, inBox, lineX, SegGrid, BandPoly, clamp };
