/* THE CITY ENGINE (2026-12-22) — the part that lets Midtown hold a 13 x 25 km city without slowing down.
 *
 * An ES module (three 0.160 through the page's importmap). It does not touch midtown.html; the test page is
 * /city-engine.html, the design and the integration plan are docs/city-engine.md. Everything is in the game's world
 * metres: x east, north is -z, y up; the city's ground (its datum) is y 0.71, Broadway's road surface.
 *
 * Banners in this file:
 *   THE NUMBERS ........ tile size, rings, budgets (CITY)
 *   THE MAP RASTER ..... the map as 10 m grids (zone, water, roads), built once by scanline; roads, bridges, water edges per tile
 *   THE STAND-IN LOTS .. seeded lots for any tile from the real map (downtown blocks cut into lots; jittered lots elsewhere)
 *   THE SECTIONS ....... section files (assets/city/sections/<id>.json) loaded on demand; their lots replace the stand-in ones
 *   THE WRITER ......... typed-array geometry writer (prisms, gables, palms, decks) — one draw call per tile per level
 *   THE STAND-IN BUILDER the default building adapter (near / mid / far / horizon); a real one plugs in (BUILDING ADAPTER)
 *   THE MATERIALS ...... the shared pool: Lambert + a patch (procedural windows, night glow, the city's own fog, tile masks)
 *   THE ENVIRONMENT .... sky, sun, moon, fog, night glow, near-only shadows, by the game clock
 *   THE COLLISION ...... a streamed 2.5D layer: solids (outline + top), walls (water edge, parapets), bridges' deck height
 *   THE STREAMER ....... rings, hysteresis, look-ahead, view priority, the ms budget, memory cap, eviction, the governor
 *   THE TRAVEL ......... fast travel: prefetch, progress, land on walkable ground
 *   THE API ............ createCityEngine(opts) → engine (onTileLoad/Unload, queryCollision, heightAt, near, …)
 *
 * Rules kept from the page (CLAUDE.md, TRAPS): no setTimeout for timing — everything runs off update(dt); the page's own
 * scene is never given a light or a fog (they would recompile every material in it): the city draws in its own scenes.
 */
import * as THREE from 'three';
import { prepare as prepareStreets } from './streets/net.js';
import { expandSection, streetLotRules } from './street-lots.js';

// ============================================================================================== THE NUMBERS
export const CITY = {
  tile: 250,              // m. A downtown block is 84 x 234: a tile holds ~3 blocks; 52 x 100 tiles cover the map
  superTile: 4,           // far level is built per 4 x 4 tiles (1 km): ~40 draw calls for the far ring, not ~400
  hzBlock: 4,             // horizon meshes merge 4 x 4 super-tiles (4 km)
  datum: 0.71,            // the city's ground = Broadway's road surface (STREET.top 0.86 - kerb 0.15)
  rings: { near: 330, mid: 950, far: 2700 },      // to the nearest point of the tile; × the governor's scale
  kitR: 170,              // m: inside this the building kit draws section buildings at full detail (its own ring is 150 m)
  kitLow: 5,              // storeys of a tower drawn at full detail from the street (plus its top rows and crown);
  kitTop: 14,             //   m at the top kept at full detail; the shaft between is the kit's own mid-level box
  kitSplitH: 34,          // m: buildings taller than this are split so
  kitTriBudget: 1.4e6,    // triangles the kit may draw; over it the kit ring shrinks (to 60 m), under 60 % it grows back
  kitPerTile: true,       // one kit pool per tile: the kit's instanced meshes are culled whole, so a tile-sized pool culls by tile
  hyst: { near: 80, mid: 150, far: 350 },         // drop a level only this much further out (no thrash on a tile edge)
  dwell: 1.5,             // s: a level stays at least this long before it is dropped
  split: 2400,            // m: the depth split — the main pass draws 0..split, the horizon pass split..40 km
  collisionR: 420,        // collision data kept this far (cars need it ahead of them)
  lookAhead: 4.0,         // s of travel ahead the rings are stretched to (70 mph → 125 m)
  budgetMs: 4.0,          // ms of streaming work a frame (measured, not counted)
  travelBudgetMs: 16,     // behind the loading card
  memCapMB: 700,          // the city's geometry + textures (estimate); over it, eviction
  lotCache: 2600,         // tiles' lots kept in memory (LRU)
  triBudget: 2.2e6,       // triangles drawn; over it, the governor shrinks the rings
  frameTarget: 1 / 40,    // the page's own PERF_SLOW line (midtown.html PERF_SLOW); the city acts at 85 % of it
  cell: 10,               // m: the raster
  nearTex: 512, midTex: 128,                      // ground texture per near / mid tile (0.49 m / 1.95 m a pixel)
  shadowR: 150,           // m: the sun's shadow box round the camera (near only)
  fogDensity: 0.00026,    // exponential: 92 % clear at 300 m, 53 % at 2.4 km, 35 % at 4 km (the skyline from the keys)
  lat: 27.4,              // Sarasota's latitude, for the sun
};
const LV = { NONE: 0, FAR: 1, MID: 2, NEAR: 3 };

// small helpers
const hash2 = (a, b) => { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return (h ^ (h >>> 16)) >>> 0; };
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const strSeed = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const now = () => performance.now();
function bboxOf(P) { let a = [Infinity, Infinity, -Infinity, -Infinity]; for (const p of P) { if (p[0] < a[0]) a[0] = p[0]; if (p[1] < a[1]) a[1] = p[1]; if (p[0] > a[2]) a[2] = p[0]; if (p[1] > a[3]) a[3] = p[1]; } return a; }
function areaOf(P) { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; }
function centroidOf(P) { let a = 0, cx = 0, cz = 0; for (let i = 0; i < P.length; i++) { const [x0, z0] = P[i], [x1, z1] = P[(i + 1) % P.length], k = x0 * z1 - x1 * z0; a += k; cx += (x0 + x1) * k; cz += (z0 + z1) * k; } if (Math.abs(a) < 1e-9) { const b = bboxOf(P); return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; } return [cx / (3 * a), cz / (3 * a)]; }
function inPoly(x, z, P) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const xi = P[i][0], zi = P[i][1], xj = P[j][0], zj = P[j][1]; if ((zi > z) !== (zj > z) && x < xi + (z - zi) * (xj - xi) / (zj - zi)) c = !c; } return c; }
function segDist2(px, pz, ax, az, bx, bz) { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz; let t = L > 0 ? ((px - ax) * dx + (pz - az) * dz) / L : 0; t = t < 0 ? 0 : t > 1 ? 1 : t; const qx = ax + t * dx - px, qz = az + t * dz - pz; return qx * qx + qz * qz; }
function aabbDist(px, pz, b) { const dx = Math.max(b[0] - px, 0, px - b[2]), dz = Math.max(b[1] - pz, 0, pz - b[3]); return Math.hypot(dx, dz); }
function clipSlab(P, ax, lo, hi) {   // Sutherland–Hodgman against lo <= p[ax] <= hi
  const cut = (Q, keep, val) => { const out = []; for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length], ia = keep(a[ax]), ib = keep(b[ax]); if (ia) out.push(a); if (ia !== ib) { const t = (val - a[ax]) / (b[ax] - a[ax]); out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]); } } return out; };
  let Q = cut(P, v => v >= lo, lo); if (Q.length < 3) return Q; return cut(Q, v => v <= hi, hi);
}
function scalePoly(P, k, c) { c = c || centroidOf(P); return P.map(p => [c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k]); }
function insetPoly(P, d) { // inset by d metres (approximately, toward the centroid by the poly's own size)
  const b = bboxOf(P), s = Math.min(b[2] - b[0], b[3] - b[1]); if (s <= 2 * d + 0.5) return scalePoly(P, 0.6); return scalePoly(P, 1 - 2 * d / s);
}

// ============================================================================================== THE MAP RASTER
const ZONES = ['downtown-tower', 'downtown-midrise', 'theatre-district', 'downtown-shopfront', 'fl-commercial-strip', 'fl-civic',
  'fl-waterfront', 'fl-resort', 'suburb-house', 'suburb-apartment', 'industrial', 'park', 'water'];
const ROAD_CODE = { street: 1, avenue: 2, main: 3, arterial: 4, causeway: 5, broadway: 6, expressway: 7, runway: 8 };
const BRIDGE_CLEAR = { street: 3, avenue: 3, main: 4.5, arterial: 5.5, causeway: 6.5, broadway: 6, expressway: 9, runway: 0 };

function gridRoads(M) {   // the downtown grid from its rule (as city-map.html's gridRoads and tools/city-map.py's grid_roads)
  const G = M.downtownGrid, B = M.existing.broadway.frame, out = [];
  const xs = {}, zs = {};
  for (let k = G.streetK[0]; k <= G.streetK[1]; k++) xs[k] = G.streetX0 + G.streetPitch * k;
  for (let j = G.avenueJ[0]; j <= G.avenueJ[1]; j++) zs[j] = G.avenueZ0 + G.avenuePitch * j;
  const zN = zs[G.avenueJ[0]], zS = zs[G.avenueJ[1]], sup = G.exceptions[0].streetsK;
  const bx = B.O[0] - 11 * B.N[0], bz = B.O[1] - 11 * B.N[1];
  for (const k in xs) {
    const x = xs[k], name = G.streetNames[k] || ('street ' + k);
    if (sup.includes(+k)) { const u = (x - bx) / B.U[0], zb = bz + u * B.U[1]; out.push({ id: 'street' + k + 'a', name, class: 'street', width: G.streetWidth, line: [[x, zN], [x, zb]] }, { id: 'street' + k + 'b', name, class: 'street', width: G.streetWidth, line: [[x, zs[1]], [x, zS]] }); }
    else out.push({ id: 'street' + k, name, class: 'street', width: G.streetWidth, line: [[x, zN], [x, zS]] });
  }
  for (const j in zs) out.push({ id: 'avenue' + j, name: G.avenueNames[j] || ('avenue ' + j), class: 'avenue', width: G.avenueWidth, line: [[xs[G.streetK[0]], zs[j]], [xs[G.streetK[1]], zs[j]]] });
  return out;
}

class MapRaster {
  constructor(M) {
    this.M = M; const B = M.bounds, c = CITY.cell;
    this.B = B; this.c = c; this.W = Math.ceil((B.x1 - B.x0) / c); this.H = Math.ceil((B.z1 - B.z0) / c);
    const n = this.W * this.H;
    this.zone = new Uint8Array(n);    // district index + 1
    this.water = new Uint8Array(n);   // 255 water (gulf, bay, river, pond, creek)
    this.road = new Uint8Array(n);    // road class code
    this.roadCov = new Uint8Array(n); // road coverage 0..255 (smooth, for the night glow and the far ground)
    this.tilesX = Math.ceil((B.x1 - B.x0) / CITY.tile); this.tilesZ = Math.ceil((B.z1 - B.z0) / CITY.tile);
    this.ix0 = Math.floor(B.x0 / CITY.tile); this.iz0 = Math.floor(B.z0 / CITY.tile);
  }
  *build() {   // a generator: each yield is a slice of a few ms (the loading card shows the progress)
    const M = this.M;
    this.districts = M.districts.map((d, i) => ({ ...d, idx: i, zoneIdx: ZONES.indexOf(d.zone), bb: bboxOf(d.poly) }));
    for (const d of this.districts) { this.fill(this.zone, d.poly, d.idx + 1); yield 'districts'; }
    const open = M.water.filter(w => ['gulf', 'bay', 'river'].includes(w.kind));
    for (const w of open) { this.fill(this.water, w.poly, 255); yield 'water'; }
    for (const i of M.islands) { this.fill(this.water, i.poly, 0); yield 'islands'; }
    for (const w of M.water) if (w.kind === 'lake' || w.kind === 'pond') this.fill(this.water, w.poly, 255);
    for (const w of M.water) if (w.kind === 'creek') this.stampLine(w.line, w.width / 2, (i, d2, h) => { this.water[i] = 255; });
    yield 'ponds';
    // roads: the outline network, the downtown grid, the runways (as no-build strips)
    this.roads = [...M.roads.map(r => ({ ...r })), ...gridRoads(M)];
    for (const s of M.sites) if (s.kind === 'runway' && s.line) this.roads.push({ id: s.id, name: s.name, class: 'runway', width: 45, line: s.line, noTraffic: true });
    for (const r of this.roads) {
      r.code = ROAD_CODE[r.class] || 3; r.bb = bboxOf(r.line);
      const h = r.width / 2;
      this.stampLine(r.line, h + 6, (i, d2) => {
        const d = Math.sqrt(d2);
        if (d <= h && this.road[i] < r.code) this.road[i] = r.code;
        const cov = d <= h ? 255 : Math.round(255 * (1 - (d - h) / 6));
        if (cov > this.roadCov[i]) this.roadCov[i] = cov;
      });
      yield 'roads';
    }
    // per-tile indices: road segments, water edges
    this.tileRoads = new Map(); this.tileEdges = new Map();
    const T = CITY.tile;
    const addSeg = (map, key, item) => { let a = map.get(key); if (!a) map.set(key, a = []); a.push(item); };
    for (const r of this.roads) for (let i = 0; i + 1 < r.line.length; i++) {
      const [ax, az] = r.line[i], [bx, bz] = r.line[i + 1], m = r.width / 2 + 60;
      for (let ix = Math.floor((Math.min(ax, bx) - m) / T); ix <= Math.floor((Math.max(ax, bx) + m) / T); ix++)
        for (let iz = Math.floor((Math.min(az, bz) - m) / T); iz <= Math.floor((Math.max(az, bz) + m) / T); iz++) {
          const tb = [ix * T - m, iz * T - m, ix * T + T + m, iz * T + T + m];
          if (segDist2((tb[0] + tb[2]) / 2, (tb[1] + tb[3]) / 2, ax, az, bx, bz) > (T / 2 + m) * (T / 2 + m) * 2) continue;
          addSeg(this.tileRoads, ix + ',' + iz, { r, ax, az, bx, bz });
        }
    }
    yield 'road index';
    const edgeRings = [...open.map(w => w.poly), ...M.islands.map(i => i.poly), ...M.water.filter(w => w.kind === 'lake' || w.kind === 'pond').map(w => w.poly)];
    for (const P of edgeRings) for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length];
      // keep only the edges that are a real shore: water on one side, land on the other (the gulf's frame edges are not)
      const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1;
      const w1 = this.isWater(mx + dz / L * 12, mz - dx / L * 12), w2 = this.isWater(mx - dz / L * 12, mz + dx / L * 12);
      if (w1 === w2) continue;
      const ix = Math.floor(mx / T), iz = Math.floor(mz / T);
      addSeg(this.tileEdges, ix + ',' + iz, { ax: a[0], az: a[1], bx: b[0], bz: b[1], kind: 'water-edge' });
      const ix2 = Math.floor(a[0] / T), iz2 = Math.floor(a[1] / T); if (ix2 !== ix || iz2 !== iz) addSeg(this.tileEdges, ix2 + ',' + iz2, { ax: a[0], az: a[1], bx: b[0], bz: b[1], kind: 'water-edge' });
    }
    yield 'shore index';
    this.buildBridges(); yield 'bridges';
    this.pageZone = this.makePageZone();
  }
  idx(x, z) { const i = Math.floor((x - this.B.x0) / this.c), j = Math.floor((z - this.B.z0) / this.c); return i < 0 || j < 0 || i >= this.W || j >= this.H ? -1 : j * this.W + i; }
  isWater(x, z) { const i = this.idx(x, z); return i < 0 ? true : this.water[i] === 255; }
  districtAt(x, z) { const i = this.idx(x, z); if (i < 0) return null; const v = this.zone[i]; return v ? this.districts[v - 1] : null; }
  roadAt(x, z) { const i = this.idx(x, z); return i < 0 ? 0 : this.road[i]; }
  fill(grid, P, val) {   // scanline, edges bucketed by row: exact at cell centres, deterministic
    const B = this.B, c = this.c, W = this.W, H = this.H, rows = new Map();
    for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length]; if (a[1] === b[1]) continue;
      const z0 = Math.min(a[1], b[1]), z1 = Math.max(a[1], b[1]);
      const r0 = Math.max(0, Math.ceil((z0 - B.z0) / c - 0.5)), r1 = Math.min(H - 1, Math.floor((z1 - B.z0) / c - 0.5));
      for (let r = r0; r <= r1; r++) {
        const zc = B.z0 + (r + 0.5) * c; if (zc < z0 || zc >= z1) continue;
        const x = a[0] + (zc - a[1]) * (b[0] - a[0]) / (b[1] - a[1]);
        let L = rows.get(r); if (!L) rows.set(r, L = []); L.push(x);
      }
    }
    for (const [r, xs] of rows) {
      xs.sort((p, q) => p - q);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const c0 = Math.max(0, Math.ceil((xs[k] - B.x0) / c - 0.5)), c1 = Math.min(W - 1, Math.floor((xs[k + 1] - B.x0) / c - 0.5));
        if (c1 >= c0) grid.fill(val, r * W + c0, r * W + c1 + 1);
      }
    }
  }
  stampLine(L, rad, fn) {
    const B = this.B, c = this.c;
    for (let i = 0; i + 1 < L.length; i++) {
      const [ax, az] = L[i], [bx, bz] = L[i + 1];
      const c0 = Math.max(0, Math.floor((Math.min(ax, bx) - rad - B.x0) / c)), c1 = Math.min(this.W - 1, Math.floor((Math.max(ax, bx) + rad - B.x0) / c));
      const r0 = Math.max(0, Math.floor((Math.min(az, bz) - rad - B.z0) / c)), r1 = Math.min(this.H - 1, Math.floor((Math.max(az, bz) + rad - B.z0) / c));
      for (let r = r0; r <= r1; r++) for (let q = c0; q <= c1; q++) {
        const d2 = segDist2(B.x0 + (q + 0.5) * c, B.z0 + (r + 0.5) * c, ax, az, bx, bz);
        if (d2 <= rad * rad) fn(r * this.W + q, d2);
      }
    }
  }
  buildBridges() {
    // where a road's line is over water: a deck with ramps either side; height = datum + clear × the ramp profile
    this.bridges = []; this.tileBridges = new Map();
    const names = {}; for (const r of this.M.roads) if (r.bridgeNames) names[r.id] = [...r.bridgeNames];
    for (const r of this.roads) {
      if (r.class === 'runway') continue;
      const L = r.line, pts = []; let s = 0;
      for (let i = 0; i + 1 < L.length; i++) {
        const [ax, az] = L[i], [bx, bz] = L[i + 1], len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(len / 5));
        for (let k = (i ? 1 : 0); k <= n; k++) { const t = k / n; pts.push({ x: ax + (bx - ax) * t, z: az + (bz - az) * t, s: s + len * t }); }
        s += len;
      }
      for (const p of pts) p.wet = this.isWater(p.x, p.z);
      const spans = []; let cur = null;
      for (const p of pts) { if (p.wet) { if (!cur) spans.push(cur = { s0: p.s, s1: p.s }); cur.s1 = p.s; } else cur = null; }
      const nm = names[r.id] || [];
      for (const sp of spans) {
        if (sp.s1 - sp.s0 < 4) continue;
        const C = Math.min(BRIDGE_CLEAR[r.class] || 4, 1.6 + (sp.s1 - sp.s0) * 0.06), R = clamp(C * 12, 18, 90);
        const a = sp.s0 - R, b = sp.s1 + R;
        const prof = s => { const u = s < sp.s0 ? (s - a) / R : s > sp.s1 ? (b - s) / R : 1; const t = clamp(u, 0, 1); return C * t * t * (3 - 2 * t); };
        const seg = pts.filter(p => p.s >= a - 2.5 && p.s <= b + 2.5).map(p => ({ x: p.x, z: p.z, s: p.s, h: prof(p.s) }));
        if (seg.length < 2) continue;
        const br = { id: r.id + '@' + Math.round(sp.s0), name: (sp.s1 - sp.s0 > 60 ? nm.shift() : null) || (r.name + ' bridge'), road: r, width: r.width, clear: C, pts: seg, span: [sp.s0, sp.s1] };
        this.bridges.push(br);
        for (let i = 0; i + 1 < seg.length; i++) {
          const p = seg[i], q = seg[i + 1];
          const ks = new Set([Math.floor(p.x / CITY.tile) + ',' + Math.floor(p.z / CITY.tile), Math.floor(q.x / CITY.tile) + ',' + Math.floor(q.z / CITY.tile)]);
          for (const k of ks) { let A = this.tileBridges.get(k); if (!A) this.tileBridges.set(k, A = []); A.push({ br, i }); }
        }
      }
    }
  }
  makePageZone() {   // where the page's own street and theatres are (its collider rules there; the city builds nothing)
    const ex = this.M.existing, B = ex.broadway, polys = [];
    const sup = this.M.blocks.find(b => b.id === 'block-super'); if (sup) polys.push(sup.poly);
    polys.push([B.northLine[0], B.northLine[1], B.southLine[1], B.southLine[0]]);
    for (const t of ex.theatres) polys.push(t.poly);
    for (const f of ex.fronts) polys.push(f.poly);
    return polys.map(P => ({ P, bb: bboxOf(P) }));
  }
  inPageZone(x, z, pad = 0) { for (const q of this.pageZone) if (x >= q.bb[0] - pad && x <= q.bb[2] + pad && z >= q.bb[1] - pad && z <= q.bb[3] + pad && inPoly(x, z, q.P)) return true; return false; }
  roadsNear(ix, iz) { return this.tileRoads.get(ix + ',' + iz) || []; }
  nearestRoad(x, z, segs) { let best = null, bd = Infinity; for (const s of segs) { const d = segDist2(x, z, s.ax, s.az, s.bx, s.bz); if (d < bd) { bd = d; best = s; } } return best ? { seg: best, d: Math.sqrt(bd) } : null; }
}

// ============================================================================================== THE STAND-IN LOTS
// A lot: { id, poly [[x,z]…], c [x,z], zone, kind, storeys, h (m), seed, style, col (palette index), district, src }
const STOREY = { ground: 5, upper: 4, house: 3.2 };
const lotHeight = (kind, st) => kind === 'house' || kind === 'townhouse' ? STOREY.house * st + 0.4 : kind === 'warehouse' ? 4.5 * st + 1 : st <= 1 ? STOREY.ground + 0.6 : STOREY.ground + STOREY.upper * (st - 1) + 0.6;
const STYLE = { none: 0, office: 1, masonry: 2, shop: 3, house: 4, industrial: 5, theatre: 6, hotel: 7 };
const ZONE_LOTS = {   // outside downtown: pitch of the jittered grid, footprint ranges (w along the road, d back), storeys, kinds
  'suburb-house': { pitch: 30, w: [11, 16], d: [10, 14], st: [[1, 0.78], [2, 1]], kind: 'house', set: 7 },
  'suburb-apartment': { pitch: 55, w: [28, 42], d: [13, 18], st: [[2, 0.35], [3, 0.8], [4, 1]], kind: 'apartments', set: 10 },
  'fl-commercial-strip': { pitch: 72, w: [30, 64], d: [20, 36], st: [[1, 0.75], [2, 0.93], [8, 1]], kind: 'shop', set: 18 },
  'fl-civic': { pitch: 95, w: [40, 72], d: [30, 50], st: [[2, 0.4], [3, 0.75], [5, 1]], kind: 'civic', set: 16 },
  'fl-waterfront': { pitch: 38, w: [12, 18], d: [11, 15], st: [[1, 0.5], [2, 0.84], [9, 1]], kind: 'house', set: 7, tallKind: 'apartments', tallW: [20, 28] },
  'fl-resort': { pitch: 58, w: [24, 42], d: [15, 24], st: [[3, 0.3], [6, 0.65], [12, 1]], kind: 'hotel', set: 12 },
  'industrial': { pitch: 82, w: [40, 72], d: [30, 52], st: [[1, 0.55], [2, 1]], kind: 'warehouse', set: 14 },
};
const RULE_ZONE = { houses: 'suburb-house', apartments: 'suburb-apartment', strip: 'fl-commercial-strip', civic: 'fl-civic', industrial: 'industrial', resort: 'fl-resort', waterfront: 'fl-waterfront' };
const DT_BAYS = { 'downtown-tower': [5, 9], 'downtown-midrise': [3, 6], 'theatre-district': [3, 6], 'downtown-shopfront': [2, 4] };

class StandInLots {
  constructor(R) { this.R = R; this.dt = new Map(); }   // tile key → downtown lots (made once at start)
  *buildDowntown() {
    const M = this.R.M; let n = 0;
    for (const b of M.blocks) {
      if (b.id === 'block-super') continue;
      for (const lot of this.cutBlock(b)) {
        const k = Math.floor(lot.c[0] / CITY.tile) + ',' + Math.floor(lot.c[1] / CITY.tile);
        let a = this.dt.get(k); if (!a) this.dt.set(k, a = []); a.push(lot);
      }
      if (++n % 12 === 0) yield 'downtown';
    }
  }
  cutBlock(b) {
    const R = rng(strSeed(b.id)), P = b.poly, bb = bboxOf(P), zone = b.zone, out = [];
    if (zone === 'park') return out;
    const longZ = (bb[3] - bb[1]) >= (bb[2] - bb[0]), la = longZ ? 1 : 0, sa = 1 - la;
    const L0 = bb[la], L1 = bb[la + 2], S0 = bb[sa], S1 = bb[sa + 2], depth = S1 - S0;
    const rows = depth > 50 ? [[S0, (S0 + S1) / 2], [(S0 + S1) / 2, S1]] : [[S0, S1]];
    const [b0, b1] = DT_BAYS[zone] || [3, 6], g = 0.2;
    const dist = this.R.districtAt((bb[0] + bb[2]) / 2, (bb[1] + bb[3]) / 2);
    let li = 0;
    for (const [r0, r1] of rows) {
      let a = L0;
      while (a < L1 - 1) {
        let w = 6 * (b0 + Math.floor(R() * (b1 - b0 + 1)));
        if (L1 - (a + w) < 14) w = L1 - a;
        const cell = clipSlab(clipSlab(P, la, a + g, a + w - g), sa, r0 + g, r1 - g);
        a += w;
        if (cell.length < 3 || Math.abs(areaOf(cell)) < 60) continue;
        const c = centroidOf(cell), s = R();
        if (this.R.roadAt(c[0], c[1])) continue;   // a sliver along Broadway's slant: its middle is on the road
        if (s < 0.05) continue;   // an open lot (a plaza, a car park)
        const [lo, hi] = b.storeys, t = Math.pow(R(), zone === 'downtown-tower' ? 1.4 : 2.0);
        const st = Math.max(1, Math.round(lo + (hi - lo) * t));
        const kind = zone === 'downtown-tower' ? 'office' : zone === 'downtown-shopfront' ? 'mixed' : zone === 'theatre-district' ? (R() < 0.3 ? 'hotel' : 'office') : (R() < 0.6 ? 'apartments' : 'office');
        const style = kind === 'office' && st > 12 ? STYLE.office : kind === 'hotel' ? STYLE.hotel : kind === 'mixed' ? STYLE.shop : STYLE.masonry;
        out.push({ id: b.id + '/' + (li++), poly: cell, c, zone, kind, storeys: st, h: lotHeight(kind, st), seed: (R() * 65535) | 0, style, col: (R() * 8) | 0, district: dist ? dist.idx : -1, block: b.id, src: 'stand-in' });
      }
    }
    return out;
  }
  tileLots(ix, iz, rule = null) {   // deterministic from (ix, iz), the map and (for a section's RULE) the rule only
    const T = CITY.tile, out = [], key = ix + ',' + iz;
    const dt = rule ? null : this.dt.get(key); if (dt) out.push(...dt);
    const RZ = rule ? ZONE_LOTS[RULE_ZONE[rule.kind]] : null;
    if (rule && rule.bb && !aabbOverlap(rule.bb, [ix * T, iz * T, ix * T + T, iz * T + T])) return { lots: out, trees: [] };
    const R = this.R, segs = R.roadsNear(ix, iz);
    // the jittered grid: cells keyed on world positions (so a lot's seed never depends on which tile asked)
    const x0 = ix * T, z0 = iz * T;
    const d0 = R.districtAt(x0 + T / 2, z0 + T / 2);
    const pitchMin = 30;
    for (let gx = Math.floor(x0 / pitchMin); gx * pitchMin < x0 + T; gx++) for (let gz = Math.floor(z0 / pitchMin); gz * pitchMin < z0 + T; gz++) {
      const cx = (gx + 0.5) * pitchMin, cz = (gz + 0.5) * pitchMin;
      const d = R.districtAt(cx, cz); if (!d || (d.downtown && !rule)) continue;
      if (rule && !(rule.dset.has(d.id) || (rule.poly && inPoly(cx, cz, rule.poly)))) continue;
      const Z = rule ? { ...RZ, pitch: rule.pitch || RZ.pitch, set: rule.setback ?? RZ.set } : ZONE_LOTS[d.zone]; if (!Z) continue;
      const step = Math.max(1, Math.round(Z.pitch / pitchMin));          // coarser zones use every step-th cell
      if (((gx % step) + step) % step || ((gz % step) + step) % step) continue;
      const r = rng(hash2(gx, gz) ^ (rule ? rule.seed * 2654435761 : 0x9e3779b9));
      const px = (gx + 0.5 * step) * pitchMin + (r() - 0.5) * Z.pitch * 0.3, pz = (gz + 0.5 * step) * pitchMin + (r() - 0.5) * Z.pitch * 0.3;
      if (px < x0 || px >= x0 + T || pz < z0 || pz >= z0 + T) continue;   // the lot belongs to the tile holding its centre
      const dd = R.districtAt(px, pz); if (!dd || dd.idx !== d.idx) continue;
      if (R.isWater(px, pz) || R.roadAt(px, pz)) continue;
      if (R.inPageZone(px, pz, 30)) continue;
      // storeys and kind
      let u = r(), st = 1; for (const [s, p] of Z.st) { if (u <= p) { st = s; break; } }
      let kind = Z.kind, wr = Z.w;
      if (Z.tallKind && st >= 6) { kind = Z.tallKind; wr = Z.tallW; }
      if (kind === 'house' && st >= 2 && r() < 0.2) kind = 'townhouse';
      const w = wr[0] + r() * (wr[1] - wr[0]), dep = Z.d[0] + r() * (Z.d[1] - Z.d[0]);
      // face the nearest road, kept back from it
      const nr = R.nearestRoad(px, pz, segs);
      let ang = (r() - 0.5) * 0.3;
      if (nr && nr.d < 120) { const s = nr.seg; ang = Math.atan2(s.bz - s.az, s.bx - s.ax); }
      const half = Math.hypot(w, dep) / 2;
      if (nr && nr.d < nr.seg.r.width / 2 + Z.set * 0.4 + half * 0.7) continue;
      const ca = Math.cos(ang), sa = Math.sin(ang), hw = w / 2, hd = dep / 2;
      const poly = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([a, b]) => [px + a * ca - b * sa, pz + a * sa + b * ca]);
      if (poly.some(p => R.isWater(p[0], p[1]) || R.roadAt(p[0], p[1]) >= 1)) continue;
      if (rule) {   // a kit building from the rule's weighted mix, its front turned to the nearest road
        const mix = rule.mix || [], tot = mix.reduce((a, m) => a + (m.weight ?? 1), 0); let pick = r() * tot, m = mix[0];
        for (const q of mix) { pick -= (q.weight ?? 1); if (pick <= 0) { m = q; break; } }
        if (!m) continue;
        const sp = { lettering: false, ...m.spec, seed: (rule.seed * 7919 + gx * 31 + gz * 17) >>> 0 };
        if (Array.isArray(sp.storeys)) sp.storeys = sp.storeys[0] + Math.floor(r() * (sp.storeys[1] - sp.storeys[0] + 1));
        const pc = KIT_PIECES[sp.piece], W = (pc ? pc[0] : sp.w || 3) * 6, D = (pc ? pc[1] : sp.d || 3) * 6;
        let vx = 0, vz = -1; if (nr) { const q = nr.seg, L2 = (q.bx - q.ax) ** 2 + (q.bz - q.az) ** 2; let t = L2 ? ((px - q.ax) * (q.bx - q.ax) + (pz - q.az) * (q.bz - q.az)) / L2 : 0; t = clamp(t, 0, 1); vx = q.ax + t * (q.bx - q.ax) - px; vz = q.az + t * (q.bz - q.az) - pz; const l = Math.hypot(vx, vz) || 1; vx /= l; vz /= l; }
        const rot = Math.atan2(-vx, -vz), c = Math.cos(rot), sn = Math.sin(rot);
        const at = [px - (c * W / 2 + sn * D / 2), pz - (-sn * W / 2 + c * D / 2)];
        const lot = kitLot({ id: 'r' + rule.id + ':' + gx + '_' + gz, poly: [[0, 0], [1, 0], [1, 1]], use: rule.kind === 'houses' ? 'house' : rule.kind, building: { spec: sp, at, rot } }, 'rule', R);
        if (lot.poly.some(p => R.isWater(p[0], p[1]) || R.roadAt(p[0], p[1]) >= 1)) continue;
        lot.lotPoly = lot.poly; lot.trees = rule.treesPerLot ? rule.treesPerLot[0] + ((r() * (rule.treesPerLot[1] - rule.treesPerLot[0] + 1)) | 0) : 0;
        out.push(lot); continue;
      }
      const style = kind === 'house' || kind === 'townhouse' ? STYLE.house : kind === 'warehouse' ? STYLE.industrial : kind === 'shop' ? STYLE.shop : kind === 'hotel' ? STYLE.hotel : STYLE.masonry;
      out.push({ id: 'g' + gx + '_' + gz, poly, c: [px, pz], ang, w, d: dep, zone: d.zone, kind, storeys: st, h: lotHeight(kind, st), seed: (r() * 65535) | 0, style, col: (r() * 8) | 0, district: d.idx, src: 'stand-in', trees: kind === 'house' || kind === 'townhouse' ? 1 + ((r() * 2) | 0) : 0 });
    }
    // trees in parks, preserves and along the keys' beaches (near level only draws them)
    const trees = [];
    if (!rule) {
      const rt = rng(hash2(ix * 7 + 3, iz * 13 + 5));
      for (let k = 0; k < 70; k++) {
        const x = x0 + rt() * T, z = z0 + rt() * T, d = R.districtAt(x, z);
        if (!d || R.isWater(x, z) || R.roadAt(x, z) || R.inPageZone(x, z, 4)) continue;
        const dense = d.zone === 'park' ? 1 : d.zone === 'fl-resort' || d.zone === 'fl-waterfront' ? 0.35 : d.zone === 'suburb-house' ? 0.25 : d.zone === 'fl-civic' ? 0.3 : 0.04;
        if (rt() > dense) continue;
        trees.push({ x, z, kind: d.zone === 'park' && rt() < 0.55 ? 'oak' : 'palm', s: 0.8 + rt() * 0.5, seed: (rt() * 65535) | 0 });
      }
    }
    return { lots: out, trees };
  }
}

// A section lot (docs/city-sections.md, format v1) as an engine lot. Its building is the kit's SPEC, placed at `at` turned
// by `rot` exactly as KIT.pool().add places it; the footprint, height and stand-in look come from the spec.
const KIT_PIECES = { 'house/ranch': [3, 2, 5.4], 'house/ranch-tile': [3, 2, 5.8], 'house/bungalow': [2, 2, 6.6], 'house/cracker': [2, 2, 7.6], 'house/midcentury': [3, 2, 3.8],
  'house/mediterranean': [3, 2, 8.8], 'house/colonial': [3, 2, 9.2], 'house/duplex': [3, 2, 5.0], 'apartment/townhouses': [4, 2, 9.5], 'apartment/garden': [5, 2, 9.2],
  'commercial/motel': [5, 2, 8.0], 'commercial/gas-station': [4, 3, 5.6], 'commercial/outparcel': [3, 3, 5.6], 'industrial/shed': [5, 4, 9.0], 'industrial/sawtooth': [5, 4, 10.5],
  'industrial/tanks': [2, 2, 11.0], 'civic/portico': [3, 1, 12.5] };
const KIT_STYLE_LOOK = { glass: STYLE.office, deco: STYLE.masonry, prewar: STYLE.masonry, tenement: STYLE.masonry, brownstone: STYLE.masonry, castiron: STYLE.shop, theatre: STYLE.theatre,
  medrev: STYLE.shop, modern: STYLE.office, strip: STYLE.shop, condo: STYLE.hotel, civic: STYLE.masonry, industrial: STYLE.industrial };
export function kitRect(b) {   // the world footprint of a placed kit building: [[x, z] x 4], W, D
  const sp = b.spec || {}, pc = KIT_PIECES[sp.piece];
  const W = (pc ? pc[0] : Math.max(2, sp.w | 0 || 3)) * 6, D = (pc ? pc[1] : Math.max(2, sp.d | 0 || 3)) * 6;
  const [x, z] = b.at, r = b.rot || 0, c = Math.cos(r), s = Math.sin(r), P = (px, pz) => [x + c * px + s * pz, z - s * px + c * pz];
  return { P: [P(0, 0), P(W, 0), P(W, D), P(0, D)], W, D };
}
export function kitHeight(sp) { const pc = KIT_PIECES[sp.piece]; return pc ? pc[2] : 5 + 4 * ((sp.storeys || 1) - 1) + 2; }
function kitLot(L, src, R) {
  const c = centroidOf(L.poly), dist = R.districtAt(c[0], c[1]), b = L.building;
  const base = { id: L.id, lotPoly: L.poly, c, zone: L.zone || (dist ? dist.zone : 'downtown-midrise'), district: dist ? dist.idx : -1, block: L.block, src, name: L.name, use: L.use, seed: strSeed(L.id) & 65535, col: strSeed(L.id) & 7 };
  if (!b || !b.spec || !b.at) return { ...base, poly: L.poly, kind: 'empty', storeys: 0, h: 0, style: 0, empty: true };
  const sp = b.spec, R4 = kitRect(b), piece = KIT_PIECES[sp.piece];
  const house = sp.piece && /^house\//.test(sp.piece);
  return { ...base, poly: R4.P, c: centroidOf(R4.P), kind: house ? 'house' : (L.use || 'office'), storeys: sp.storeys || (piece ? Math.max(1, Math.round(piece[2] / 4)) : 1), h: kitHeight(sp),
    style: house ? STYLE.house : sp.piece ? (/industrial/.test(sp.piece) ? STYLE.industrial : STYLE.shop) : (KIT_STYLE_LOOK[sp.style] ?? STYLE.masonry),
    w: R4.W, d: R4.D, ang: -(b.rot || 0), kit: { spec: { lettering: false, ...sp }, at: b.at, rot: b.rot || 0 } };
}
const aabbOverlap = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

// ============================================================================================== THE WRITER
// vertex colours are linear in three; every colour in this file is written as sRGB 0..255 and goes through this table
const SRGB = new Uint8Array(256); for (let i = 0; i < 256; i++) SRGB[i] = Math.round(Math.pow(i / 255, 2.2) * 255);
class GeoWriter {
  constructor(cap = 2048) { this.cap = 0; this.n = 0; this.ni = 0; this.grow(cap, cap * 2); this.tris = 0; }
  grow(nv, ni) {
    const cp = (A, T, k) => { const B = new T(nv * k); if (A) B.set(A.subarray(0, this.n * k)); return B; };
    if (nv > this.cap) { this.pos = cp(this.pos, Float32Array, 3); this.nrm = cp(this.nrm, Int8Array, 3); this.col = cp(this.col, Uint8Array, 3); this.win = cp(this.win, Uint16Array, 2); this.tile = cp(this.tile, Uint8Array, 1); this.cap = nv; }
    if (!this.idx || ni > this.idx.length) { const I = new Uint32Array(ni); if (this.idx) I.set(this.idx.subarray(0, this.ni)); this.idx = I; }
  }
  v(x, y, z, nx, ny, nz, c, style, seed, tile) {
    if (this.n >= this.cap) this.grow(this.cap * 2, this.idx.length);
    const i = this.n++, p = i * 3;
    this.pos[p] = x; this.pos[p + 1] = y; this.pos[p + 2] = z;
    this.nrm[p] = Math.round(nx * 127); this.nrm[p + 1] = Math.round(ny * 127); this.nrm[p + 2] = Math.round(nz * 127);
    this.col[p] = SRGB[c[0] | 0]; this.col[p + 1] = SRGB[c[1] | 0]; this.col[p + 2] = SRGB[c[2] | 0];
    this.win[i * 2] = style; this.win[i * 2 + 1] = seed; this.tile[i] = tile || 0;
    return i;
  }
  t(a, b, c) { if (this.ni + 3 > this.idx.length) this.grow(this.cap, this.idx.length * 2); this.idx[this.ni++] = a; this.idx[this.ni++] = b; this.idx[this.ni++] = c; this.tris++; }
  q(a, b, c, d) { this.t(a, b, c); this.t(a, c, d); }
  get bytes() { return this.n * (12 + 3 + 3 + 4 + 1) + this.ni * 4; }
  geometry(withTile) {
    const g = new THREE.BufferGeometry(), n = this.n;
    g.setAttribute('position', new THREE.BufferAttribute(this.pos.slice(0, n * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(this.nrm.slice(0, n * 3), 3, true));
    g.setAttribute('color', new THREE.BufferAttribute(this.col.slice(0, n * 3), 3, true));
    g.setAttribute('aWin', new THREE.BufferAttribute(this.win.slice(0, n * 2), 2));
    if (withTile) g.setAttribute('aTile', new THREE.BufferAttribute(this.tile.slice(0, n), 1));
    g.setIndex(new THREE.BufferAttribute(this.idx.slice(0, this.ni), 1));
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  }
  // a prism: polygon footprint from y0 to y1, walls + flat roof (fan; lots are convex or near enough)
  prism(P, y0, y1, wall, roof, style, seed, tile, walls = true, top = true) {
    const s = areaOf(P) > 0 ? 1 : -1, n = P.length;
    if (walls) for (let i = 0; i < n; i++) {
      const a = P[i], b = P[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 0.01) continue;
      const nx = s * dz / L, nz = -s * dx / L;
      const a0 = this.v(a[0], y0, a[1], nx, 0, nz, wall, style, seed, tile), b0 = this.v(b[0], y0, b[1], nx, 0, nz, wall, style, seed, tile);
      const b1 = this.v(b[0], y1, b[1], nx, 0, nz, wall, style, seed, tile), a1 = this.v(a[0], y1, a[1], nx, 0, nz, wall, style, seed, tile);
      if (s > 0) this.q(a0, a1, b1, b0); else this.q(a0, b0, b1, a1);
    }
    if (top) {
      const base = this.n; for (const p of P) this.v(p[0], y1, p[1], 0, 1, 0, roof, 0, seed, tile);
      for (let i = 1; i + 1 < n; i++) s > 0 ? this.t(base, base + i + 1, base + i) : this.t(base, base + i, base + i + 1);
    }
  }
  box(cx, cz, w, d, ang, y0, y1, wall, roof, style, seed, tile) {
    const ca = Math.cos(ang), sa = Math.sin(ang), hw = w / 2, hd = d / 2;
    this.prism([[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([a, b]) => [cx + a * ca - b * sa, cz + a * sa + b * ca]), y0, y1, wall, roof, style, seed, tile);
  }
  cyl(cx, cz, r, y0, y1, sides, wall, roof, tile) { const P = []; for (let i = 0; i < sides; i++) { const a = i / sides * Math.PI * 2; P.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } this.prism(P, y0, y1, wall, roof, 0, 0, tile); }
  gable(cx, cz, w, d, ang, y0, y1, ridge, wall, roof, style, seed, tile) {   // walls to y1, a gable roof to ridge
    this.box(cx, cz, w, d, ang, y0, y1, wall, roof, style, seed, tile);
    const ca = Math.cos(ang), sa = Math.sin(ang), hw = w / 2 + 0.4, hd = d / 2 + 0.4;
    const P = (a, b) => [cx + a * ca - b * sa, cz + a * sa + b * ca];
    const A = P(-hw, -hd), B = P(hw, -hd), C = P(hw, hd), D = P(-hw, hd), E = P(-hw, 0), F = P(hw, 0);
    const up = (ridge - y1), run = hd, Ln = Math.hypot(up, run);
    // slope 1 (the -d side): A, B up to F, E
    const n1x = sa * up / Ln, n1z = -ca * up / Ln, n1y = run / Ln;
    let i0 = this.v(A[0], y1, A[1], n1x, n1y, n1z, roof, 0, seed, tile), i1 = this.v(B[0], y1, B[1], n1x, n1y, n1z, roof, 0, seed, tile);
    let i2 = this.v(F[0], ridge, F[1], n1x, n1y, n1z, roof, 0, seed, tile), i3 = this.v(E[0], ridge, E[1], n1x, n1y, n1z, roof, 0, seed, tile);
    this.q(i0, i3, i2, i1);
    const n2x = -n1x, n2z = -n1z;
    i0 = this.v(D[0], y1, D[1], n2x, n1y, n2z, roof, 0, seed, tile); i1 = this.v(C[0], y1, C[1], n2x, n1y, n2z, roof, 0, seed, tile);
    i2 = this.v(F[0], ridge, F[1], n2x, n1y, n2z, roof, 0, seed, tile); i3 = this.v(E[0], ridge, E[1], n2x, n1y, n2z, roof, 0, seed, tile);
    this.q(i0, i1, i2, i3);
    // the gable ends
    const g1 = [-ca, 0, -sa], g2 = [ca, 0, sa];
    const a = this.v(A[0], y1, A[1], ...g1, wall, 0, seed, tile), e = this.v(E[0], ridge, E[1], ...g1, wall, 0, seed, tile), dd = this.v(D[0], y1, D[1], ...g1, wall, 0, seed, tile);
    this.t(a, dd, e);
    const b = this.v(B[0], y1, B[1], ...g2, wall, 0, seed, tile), f = this.v(F[0], ridge, F[1], ...g2, wall, 0, seed, tile), c = this.v(C[0], y1, C[1], ...g2, wall, 0, seed, tile);
    this.t(b, f, c);
  }
  palm(x, z, s, seed, tile) {
    const h = (6 + (seed % 5)) * s, lean = ((seed >> 3) % 7 - 3) * 0.08, top = [x + lean * h * 0.3, CITY.datum + h, z + lean * h * 0.2];
    const trunk = [120, 100, 78], leaf = [62, 108, 48];
    const tb = []; for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; tb.push([Math.cos(a), Math.sin(a)]); }
    for (let i = 0; i < 5; i++) {
      const [c0, s0] = tb[i], [c1, s1] = tb[(i + 1) % 5], r0 = 0.22 * s, r1 = 0.15 * s;
      const a = this.v(x + c0 * r0, CITY.datum, z + s0 * r0, c0, 0, s0, trunk, 0, 0, tile), b = this.v(x + c1 * r0, CITY.datum, z + s1 * r0, c1, 0, s1, trunk, 0, 0, tile);
      const c = this.v(top[0] + c1 * r1, top[1], top[2] + s1 * r1, c1, 0, s1, trunk, 0, 0, tile), d = this.v(top[0] + c0 * r1, top[1], top[2] + s0 * r1, c0, 0, s0, trunk, 0, 0, tile);
      this.q(a, d, c, b);
    }
    for (let i = 0; i < 7; i++) {
      const a = (i / 7 + (seed % 13) / 13) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), L = 3.0 * s, w = 0.55 * s;
      const tip = [top[0] + ca * L, top[1] - 1.3 * s, top[2] + sa * L], mid = [top[0] + ca * L * 0.5, top[1] + 0.35 * s, top[2] + sa * L * 0.5];
      const l = [mid[0] - sa * w, mid[1], mid[2] + ca * w], r = [mid[0] + sa * w, mid[1], mid[2] - ca * w];
      for (const sg of [1, -1]) {
        const o = this.v(top[0], top[1], top[2], 0, sg, 0, leaf, 0, 0, tile), p = this.v(l[0], l[1], l[2], 0, sg, 0, leaf, 0, 0, tile);
        const t = this.v(tip[0], tip[1], tip[2], 0, sg, 0, leaf, 0, 0, tile), q = this.v(r[0], r[1], r[2], 0, sg, 0, leaf, 0, 0, tile);
        sg > 0 ? this.q(o, p, t, q) : this.q(o, q, t, p);
      }
    }
  }
  oak(x, z, s, seed, tile) {
    const trunk = [96, 78, 60], leaf = [[58, 92, 44], [70, 104, 50], [52, 84, 40]][seed % 3];
    this.cyl(x, z, 0.3 * s, CITY.datum, CITY.datum + 2.6 * s, 5, trunk, trunk, tile);
    const cy = CITY.datum + 4.6 * s, r = 3.2 * s * (0.85 + (seed % 7) / 20);
    // an octahedron, squashed: 8 faces
    const P = [[r, 0, 0], [0, 0, r], [-r, 0, 0], [0, 0, -r]], T = [0, r * 0.7, 0], B = [0, -r * 0.55, 0];
    for (let i = 0; i < 4; i++) {
      const a = P[i], b = P[(i + 1) % 4];
      for (const [apex, up] of [[T, 1], [B, -1]]) {
        const nx = (a[0] + b[0]) / 2, nz = (a[2] + b[2]) / 2, L = Math.hypot(nx, up * r * 0.5, nz);
        const ia = this.v(x + a[0], cy + a[1], z + a[2], nx / L, up * r * 0.5 / L, nz / L, leaf, 0, 0, tile);
        const ib = this.v(x + b[0], cy + b[1], z + b[2], nx / L, up * r * 0.5 / L, nz / L, leaf, 0, 0, tile);
        const ic = this.v(x + apex[0], cy + apex[1], z + apex[2], nx / L, up * r * 0.5 / L, nz / L, leaf, 0, 0, tile);
        up > 0 ? this.t(ia, ic, ib) : this.t(ia, ib, ic);
      }
    }
  }
}

// ============================================================================================== THE STAND-IN BUILDER
// The default BUILDING ADAPTER: draws a lot at a level into a writer. A real adapter (assets/city/segments.js's
// buildBuilding, when it lands) has the same shape: build(lot, level, writer, ctx) → { tris } — or returns geometries
// per material key, which the tile merges (see docs/city-engine.md, THE BUILDING ADAPTER).
const PAL = {
  'downtown-tower': [[150, 158, 168], [126, 138, 150], [176, 170, 160], [110, 122, 136], [190, 184, 172], [96, 108, 122], [164, 150, 132], [138, 146, 150]],
  'downtown-midrise': [[150, 92, 74], [176, 156, 128], [132, 84, 70], [196, 182, 156], [160, 118, 92], [118, 104, 96], [184, 166, 140], [142, 100, 82]],
  'theatre-district': [[160, 96, 78], [186, 170, 146], [124, 88, 80], [200, 186, 160], [150, 128, 110], [108, 112, 124], [172, 150, 128], [140, 96, 86]],
  'downtown-shopfront': [[168, 98, 76], [196, 176, 140], [150, 110, 86], [210, 194, 160], [178, 132, 96], [136, 96, 80], [204, 170, 130], [156, 120, 98]],
  fl: [[236, 226, 204], [226, 214, 186], [240, 222, 208], [214, 226, 220], [236, 216, 186], [226, 232, 238], [242, 232, 214], [222, 206, 196]],
  industrial: [[176, 176, 170], [160, 162, 160], [190, 186, 176], [150, 156, 160], [170, 164, 150], [184, 184, 180], [146, 148, 146], [196, 192, 184]],
};
const ROOF = { flat: [96, 96, 98], tower: [82, 86, 92], tile: [168, 92, 70], shingle: [92, 88, 86], metal: [150, 154, 158], gravel: [120, 116, 108] };

const palette = lot => (PAL[lot.zone] || (lot.zone === 'industrial' ? PAL.industrial : PAL.fl))[lot.col & 7];

export const standInAdapter = {
  name: 'stand-in',
  build(lot, level, w, tile = 0) {
    const t0 = w.tris, D = CITY.datum, wall = palette(lot), h = lot.h, seed = lot.seed, P = lot.poly;
    if (lot.kind === 'page-standin') { w.prism(P, D, D + h, wall, ROOF.flat, STYLE.theatre, seed, tile); return w.tris - t0; }
    if (lot.kind === 'landmark') { w.prism(P, D, D + h, wall, ROOF.flat, STYLE.masonry, seed, tile); if (level >= LV.MID) w.prism(insetPoly(P, 2), D + h, D + h + 4, wall, ROOF.flat, 0, seed, tile); return w.tris - t0; }
    const house = lot.kind === 'house' || lot.kind === 'townhouse';
    if (level === LV.FAR || level === 0) {   // massing: one prism (houses are left out at far)
      if (!house) w.prism(P, D, D + h, wall, lot.storeys > 12 ? ROOF.tower : ROOF.flat, lot.style, seed, tile);
      return w.tris - t0;
    }
    if (house) {
      const roof = (seed & 1) ? ROOF.tile : ROOF.shingle;
      if (level === LV.MID) { w.box(lot.c[0], lot.c[1], lot.w, lot.d, lot.ang, D, D + h, wall, roof, lot.style, seed, tile); return w.tris - t0; }
      w.gable(lot.c[0], lot.c[1], lot.w, lot.d, lot.ang, D, D + h, D + h + 1.8 + (seed % 3) * 0.4, wall, roof, lot.style, seed, tile);
      if (lot.kind === 'house' && (seed & 6) === 0) w.box(lot.c[0] + Math.cos(lot.ang) * (lot.w / 2 + 3.2), lot.c[1] + Math.sin(lot.ang) * (lot.w / 2 + 3.2), 6, lot.d * 0.8, lot.ang, D, D + 3, wall, roof, 0, seed, tile);   // a garage
      return w.tris - t0;
    }
    // towers: a podium, a shaft set back, a crown set back again
    const tall = lot.storeys >= 15, mid = lot.storeys >= 5;
    if (tall) {
      const pod = D + lotHeight(lot.kind, Math.min(6, Math.round(lot.storeys * 0.22)));
      w.prism(P, D, pod, wall, ROOF.gravel, lot.style === STYLE.office ? STYLE.shop : lot.style, seed, tile);
      const shaft = insetPoly(P, 3.5), crownY = D + h * 0.86;
      w.prism(shaft, pod, crownY, wall, ROOF.tower, lot.style, seed, tile);
      const crown = insetPoly(shaft, 3);
      w.prism(crown, crownY, D + h, wall, ROOF.tower, lot.style, seed, tile);
      if (level === LV.NEAR) {
        w.prism(scalePoly(shaft, 1.02), crownY - 0.6, crownY, [wall[0] * 0.8, wall[1] * 0.8, wall[2] * 0.8], ROOF.tower, 0, seed, tile);   // a ledge
        const c = centroidOf(crown); w.box(c[0], c[1], 6, 5, 0, D + h, D + h + 3.2, [90, 92, 96], ROOF.metal, 0, seed, tile);
        if (lot.storeys > 40) w.cyl(c[0], c[1], 0.6, D + h + 3.2, D + h + 22, 4, [200, 200, 205], [200, 200, 205], tile);
      }
      return w.tris - t0;
    }
    const shop = lot.style === STYLE.shop;
    w.prism(P, D, D + h, wall, ROOF.flat, lot.style, seed, tile);
    if (level === LV.NEAR) {
      // a cornice, roof plant, a water tank on the midrises (New York), an awning band on the shopfronts
      w.prism(scalePoly(P, 1.015), D + h - 0.7, D + h + 0.25, [wall[0] * 0.82, wall[1] * 0.82, wall[2] * 0.82], ROOF.flat, 0, seed, tile);
      const c = centroidOf(P), A = Math.abs(areaOf(P));
      if (mid && A > 250 && (seed % 3) === 0 && lot.zone.startsWith('downtown')) {
        w.cyl(c[0] + 3, c[1] + 2, 2.2, D + h + 3, D + h + 7.5, 8, [118, 90, 66], [100, 80, 60], tile);
        w.box(c[0] + 3, c[1] + 2, 3.2, 3.2, 0, D + h, D + h + 3, [70, 70, 72], [70, 70, 72], 0, 0, tile);
      } else if (A > 200) w.box(c[0], c[1], 4 + (seed % 4), 3 + (seed % 3), 0, D + h, D + h + 2.4, [150, 150, 150], ROOF.metal, 0, 0, tile);
      if (shop || lot.zone === 'downtown-shopfront' || lot.zone === 'theatre-district') w.prism(scalePoly(P, 1.03), D + 3.6, D + 4.0, [ [150, 40, 36], [40, 80, 60], [30, 50, 110], [120, 90, 40] ][seed & 3], [60, 60, 60], 0, seed, tile);
    }
    return w.tris - t0;
  },
};

// ============================================================================================== THE MATERIALS
// One uniform block for every city material (sun, fog, night): changing the time costs a few uniform writes, no recompile.
export function makeUniforms() {
  return {
    uFogCol: { value: new THREE.Color(0.75, 0.82, 0.9) }, uFogDen: { value: CITY.fogDensity }, uSunDir: { value: new THREE.Vector3(0.3, 0.8, -0.4) },
    uSunCol: { value: new THREE.Color(1, 0.95, 0.85) }, uNight: { value: 0 }, uLit: { value: 0.2 }, uDatum: { value: CITY.datum },
    uRoadTex: { value: null }, uMapB: { value: new THREE.Vector4(0, 0, 1, 1) }, uTime: { value: 0 },
  };
}
const GLSL_HASH = `
float cityHash(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
`;
// patch a Lambert material: the city's windows (buildings), its fog, its night road glow (ground), its tile mask (far)
function patchCity(mat, U, kind) {
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    if (kind === 'far') sh.uniforms.uHide = mat.userData.uHide;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec2 aWin; flat varying vec2 vWin; varying vec3 vWPos; varying vec3 vWNrm; varying float vCityDist;
        ${kind === 'far' ? 'attribute float aTile; uniform float uHide[16]; ' : ''}`)
      .replace('#include <fog_vertex>', `#include <fog_vertex>
        vWin = ${kind === 'ground' || kind === 'globalGround' ? 'vec2(0.0)' : 'aWin'};
        vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz; vWNrm = normalize(mat3(modelMatrix) * objectNormal);
        vCityDist = length(mvPosition.xyz);
        ${kind === 'far' ? 'if (uHide[int(aTile + 0.5)] > 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);' : ''}`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        flat varying vec2 vWin; varying vec3 vWPos; varying vec3 vWNrm; varying float vCityDist;
        uniform vec3 uFogCol; uniform float uFogDen; uniform vec3 uSunDir; uniform vec3 uSunCol; uniform float uNight; uniform float uLit; uniform float uDatum;
        uniform sampler2D uRoadTex; uniform vec4 uMapB; uniform float uTime;
        ${GLSL_HASH}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 cityGlow = vec3(0.0);
        ${kind === 'building' || kind === 'far' || kind === 'horizon' ? `
        {
          int style = int(vWin.x + 0.5);
          float wall = 1.0 - smoothstep(0.35, 0.6, abs(vWNrm.y));
          if (style > 0 && wall > 0.5) {
            vec3 n = normalize(vec3(vWNrm.x, 0.0, vWNrm.z)); vec3 t = vec3(-n.z, 0.0, n.x);
            float u = dot(vWPos, t), y = vWPos.y - uDatum;
            float sth = style == 4 ? 3.2 : 4.0, bay = style == 4 ? 4.0 : style == 1 ? 1.6 : 3.0;
            float st, fy;
            if (style == 4) { st = floor(y / sth); fy = fract(y / sth); }
            else if (y < 5.0) { st = 0.0; fy = y / 5.0; } else { st = 1.0 + floor((y - 5.0) / sth); fy = fract((y - 5.0) / sth); }
            float cu = floor(u / bay), fu = fract(u / bay);
            float win;
            if (style == 1) win = step(0.06, fu) * step(fu, 0.94) * step(0.12, fy) * step(fy, 0.94);
            else if (style == 5) win = step(0.1, fu) * step(fu, 0.9) * step(0.72, fy) * step(fy, 0.9);
            else if ((style == 3 || style == 6 || style == 7) && st < 0.5) win = step(0.05, fu) * step(fu, 0.95) * step(0.12, fy) * step(fy, 0.7);
            else win = step(0.25, fu) * step(fu, 0.75) * step(0.3, fy) * step(fy, 0.82);
            float px = max(fwidth(u) / bay, fwidth(y) / sth);
            float aa = 1.0 - smoothstep(0.18, 0.6, px);
            float cover = style == 1 ? 0.78 : style == 5 ? 0.14 : 0.28;
            float seed = floor(vWin.y + 0.5);   // flat, and rounded: an interpolated constant is not constant enough for a hash
            float bk = cityHash(vec3(seed, 1.3, 9.1)); float lit = step(cityHash(vec3(cu, st, seed)), uLit * (style == 7 ? 1.25 : style == 5 ? 0.3 : style == 1 ? 0.55 : 1.0) * (0.35 + 1.3 * bk));
            float bldLit = (0.35 + 1.3 * bk) * uLit * (style == 1 ? 0.55 : 1.0);
            vec3 glass = style == 1 ? vec3(0.16, 0.22, 0.30) : vec3(0.10, 0.12, 0.15);
            glass += vec3(0.25, 0.28, 0.32) * pow(max(dot(reflect(normalize(vWPos - cameraPosition), n), normalize(uSunDir)), 0.0), 6.0) * (1.0 - uNight);
            float wmix = mix(cover, win, aa);
            diffuseColor.rgb = mix(diffuseColor.rgb, glass, wmix * (1.0 - 0.15 * uNight));
            vec3 warm = mix(vec3(1.0, 0.78, 0.45), vec3(0.85, 0.9, 1.0), cityHash(vec3(cu, st, seed + 1.7)) * 0.6);
            float glowAmt = mix(cover * bldLit, win * lit, aa);
            cityGlow = warm * glowAmt * uNight * (style == 6 ? 1.6 : 0.85);
          }
        }` : ''}
        ${kind === 'ground' || kind === 'globalGround' ? `
        {
          vec2 mu = (vWPos.xz - uMapB.xy) / uMapB.zw;
          vec4 rt = texture2D(uRoadTex, mu);
          ${kind === 'globalGround' ? `
          float water = rt.g; float road = rt.r;
          vec3 land = diffuseColor.rgb;
          diffuseColor.rgb = mix(land, vec3(0.20, 0.22, 0.24), road * 0.9);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.36, 0.46), water);` : 'float road = rt.r; float water = rt.g;'}
          cityGlow = vec3(1.0, 0.62, 0.26) * road * uNight * 0.11 * (1.0 - water);
        }` : ''}`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += cityGlow;')
      .replace('#include <fog_fragment>', `
        {
          vec3 vdir = vWPos - cameraPosition;   // per fragment: a distance interpolated over a big triangle is wrong
          float fogT = exp(-length(vdir) * uFogDen);
          vec3 vd = normalize(vdir);
          vec3 fc = uFogCol + uSunCol * 0.22 * pow(max(dot(vd, normalize(uSunDir)), 0.0), 8.0) * (1.0 - uNight);
          gl_FragColor.rgb = mix(fc, gl_FragColor.rgb, fogT);
        }`);
  };
  mat.customProgramCacheKey = () => 'city-' + kind;
  return mat;
}
export class MaterialPool {
  constructor(U) { this.U = U; this.m = new Map(); }
  get(key, make) { let m = this.m.get(key); if (!m) { m = make(); this.m.set(key, m); } return m; }
  building() { return this.get('building', () => patchCity(new THREE.MeshLambertMaterial({ vertexColors: true }), this.U, 'building')); }
  horizon() { return this.get('horizon', () => patchCity(new THREE.MeshLambertMaterial({ vertexColors: true }), this.U, 'horizon')); }
  far() {   // one clone per far mesh (its own tile mask); they share the program
    const m = patchCity(new THREE.MeshLambertMaterial({ vertexColors: true }), this.U, 'far');
    m.userData.uHide = { value: new Float32Array(16) }; return m;
  }
  ground(tex) { const m = patchCity(new THREE.MeshLambertMaterial({ map: tex, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }), this.U, 'ground'); return m; }
  globalGround(tex, key) { return this.get(key || 'globalGround', () => patchCity(new THREE.MeshLambertMaterial({ map: tex }), this.U, 'globalGround')); }
}

// ============================================================================================== THE ENVIRONMENT
// The sun by the game clock (date and hour), Sarasota's latitude; the moon a phase behind; the sky a shader dome in the
// horizon pass; the fog colour is the sky's own horizon colour so the far city fades into it.
export function sunAt(date, lat = CITY.lat) {
  const start = Date.UTC(date.getFullYear(), 0, 0), N = Math.floor((date - start) / 864e5);
  const decl = 23.44 * Math.sin(2 * Math.PI * (284 + N) / 365) * Math.PI / 180;
  const hrs = date.getHours() + date.getMinutes() / 60 + date.getSeconds() / 3600;
  const solar = hrs - 0.5;                       // EST clock time to solar time at 82.5° W (no daylight saving)
  return dirFrom(decl, (solar - 12) * 15 * Math.PI / 180, lat * Math.PI / 180);
}
function dirFrom(decl, H, phi) {
  const el = Math.asin(Math.sin(phi) * Math.sin(decl) + Math.cos(phi) * Math.cos(decl) * Math.cos(H));
  let az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(decl) * Math.cos(phi));   // from south, west positive
  // world: x east, -z north. South = +z. West positive azimuth from south → toward -x.
  const ce = Math.cos(el);
  return new THREE.Vector3(-Math.sin(az) * ce, Math.sin(el), Math.cos(az) * ce);
}
export function moonAt(date, lat = CITY.lat) {
  const phase = (((date - Date.UTC(2000, 0, 6, 18, 14)) / 864e5) % 29.530589 + 29.530589) % 29.530589 / 29.530589;   // 0 new, .5 full
  const d = new Date(date.getTime() - phase * 24.84 * 3600e3);    // the moon runs that far behind the sun
  const v = sunAt(d, lat); return { dir: v, phase };
}
const SKY_VS = `varying vec3 vDir; void main(){ vDir = normalize((modelMatrix * vec4(position, 0.0)).xyz); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`;
const SKY_FS = `
varying vec3 vDir; uniform vec3 uSunDir; uniform vec3 uMoonDir; uniform float uPhase; uniform float uNight; uniform vec3 uZen; uniform vec3 uHor; uniform vec3 uSunCol; uniform vec2 uGlowDir; uniform float uGlow;
${GLSL_HASH}
void main(){
  vec3 d = normalize(vDir); float el = d.y;
  vec3 col = mix(uHor, uZen, pow(clamp(el, 0.0, 1.0), 0.55));
  if (el < 0.0) col = mix(uHor, uHor * 0.55, clamp(-el * 6.0, 0.0, 1.0));
  float sd = max(dot(d, normalize(uSunDir)), 0.0);
  col += uSunCol * (pow(sd, 900.0) * 30.0 + pow(sd, 12.0) * 0.35) * smoothstep(-0.05, 0.02, uSunDir.y);
  // the moon: a disc with its phase as a terminator, faint halo
  float md = dot(d, normalize(uMoonDir));
  if (md > 0.99985 && uMoonDir.y > -0.02) {
    vec3 mx = normalize(cross(uMoonDir, vec3(0.0, 1.0, 0.0))); float lx = dot(d - uMoonDir * md, mx) / 0.0173;
    float lit = step(cos(uPhase * 6.2832) * sqrt(max(0.0, 1.0 - lx * lx)) , -lx * sign(uPhase - 0.5) + 0.0001);
    col += vec3(0.9, 0.92, 1.0) * (0.25 + 0.95 * lit) * uNight;
  }
  col += vec3(0.6, 0.65, 0.8) * pow(max(md, 0.0), 40.0) * 0.12 * uNight;
  // stars
  if (uNight > 0.3 && el > 0.02) { vec3 q = floor(d * 420.0); float h = cityHash(q); col += vec3(step(0.9975, h) * (h - 0.9975) * 300.0) * uNight * smoothstep(0.02, 0.3, el); }
  // the city's own glow on the horizon at night, strongest toward downtown
  float toward = max(dot(normalize(vec2(d.x, d.z) + 1e-5), uGlowDir), 0.0);
  col += vec3(1.0, 0.55, 0.25) * uNight * uGlow * exp(-max(el, 0.0) * 9.0) * (0.25 + 0.75 * toward * toward);
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
function skyColours(sunY, night) {   // zenith / horizon by the sun's height: day, golden hour, dusk, night
  const day = { z: [0.22, 0.42, 0.78], h: [0.72, 0.82, 0.92] }, gold = { z: [0.26, 0.36, 0.62], h: [0.98, 0.68, 0.42] }, dusk = { z: [0.08, 0.10, 0.24], h: [0.42, 0.30, 0.36] }, nt = { z: [0.008, 0.012, 0.03], h: [0.04, 0.05, 0.08] };
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  let z, h;
  if (sunY > 0.25) { z = day.z; h = day.h; }
  else if (sunY > 0.04) { const t = (0.25 - sunY) / 0.21; z = mix(day.z, gold.z, t); h = mix(day.h, gold.h, t); }
  else if (sunY > -0.1) { const t = (0.04 - sunY) / 0.14; z = mix(gold.z, dusk.z, t); h = mix(gold.h, dusk.h, t); }
  else { const t = clamp((-0.1 - sunY) / 0.12, 0, 1); z = mix(dusk.z, nt.z, t); h = mix(dusk.h, nt.h, t); }
  return { z, h };
}
// ACES filmic (three's) and linear → sRGB, so the fog colour matches the sky's output exactly
function acesSRGB(c, exposure = 1) {
  const m1 = [[0.59719, 0.07600, 0.02840], [0.35458, 0.90834, 0.13383], [0.04823, 0.01566, 0.83777]];
  const m2 = [[1.60475, -0.10208, -0.00327], [-0.53108, 1.10813, -0.07276], [-0.07367, -0.00605, 1.07602]];
  const mul = (m, v) => [m[0][0] * v[0] + m[1][0] * v[1] + m[2][0] * v[2], m[0][1] * v[0] + m[1][1] * v[1] + m[2][1] * v[2], m[0][2] * v[0] + m[1][2] * v[1] + m[2][2] * v[2]];
  let v = c.map(x => x * exposure / 0.6); v = mul(m1, v);
  v = v.map(x => (x * (x + 0.0245786) - 0.000090537) / (x * (0.983729 * x + 0.4329510) + 0.238081)); v = mul(m2, v);
  return v.map(x => { x = clamp(x, 0, 1); return x <= 0.0031308 ? x * 12.92 : 1.055 * Math.pow(x, 1 / 2.4) - 0.055; });
}

// ============================================================================================== THE GROUND
// Near and mid tiles draw their ground into a canvas (0.49 / 1.95 m a pixel) from the map's own polygons; everything
// else is one city-wide quad whose colour comes from the 10 m raster (zone colour, road and water coverage).
const ZONE_GROUND = { 'downtown-tower': '#8e8b86', 'downtown-midrise': '#908c85', 'theatre-district': '#938d86', 'downtown-shopfront': '#948e84',
  'fl-commercial-strip': '#8f8f8a', 'fl-civic': '#86a065', 'fl-waterfront': '#8aa766', 'fl-resort': '#cdbf98', 'suburb-house': '#7e9c5a',
  'suburb-apartment': '#849e62', 'industrial': '#8f8c86', 'park': '#6d9450', 'water': '#2b5f78' };
const WATER = '#2f6478', ROAD_W = { street: '#4a4a4c', avenue: '#47474a', main: '#4a4a4c', arterial: '#48484b', causeway: '#4c4c4e', broadway: '#454547', expressway: '#4e4e50', runway: '#6a6a6a' };
class GroundPainter {
  constructor(R) {
    this.R = R; const M = R.M;
    const P = (poly) => { const p = new Path2D(); poly.forEach(([x, z], i) => i ? p.lineTo(x, z) : p.moveTo(x, z)); p.closePath(); return p; };
    const Lp = (line) => { const p = new Path2D(); line.forEach(([x, z], i) => i ? p.lineTo(x, z) : p.moveTo(x, z)); return p; };
    this.districts = R.districts.map(d => ({ path: P(d.poly), col: ZONE_GROUND[d.zone] || '#8a9a6a', bb: d.bb, downtown: d.downtown }));
    this.blocks = M.blocks.map(b => ({ path: P(b.poly), bb: bboxOf(b.poly), park: b.zone === 'park' }));
    this.open = M.water.filter(w => ['gulf', 'bay', 'river'].includes(w.kind)).map(w => ({ path: P(w.poly), bb: bboxOf(w.poly) }));
    this.ponds = M.water.filter(w => w.kind === 'lake' || w.kind === 'pond').map(w => ({ path: P(w.poly), bb: bboxOf(w.poly) }));
    this.creeks = M.water.filter(w => w.kind === 'creek').map(w => ({ path: Lp(w.line), w: w.width, bb: bboxOf(w.line) }));
    this.islands = M.islands.map(i => ({ path: P(i.poly), bb: bboxOf(i.poly) }));
    this.roads = R.roads.map(r => ({ path: Lp(r.line), r, bb: bboxOf(r.line) }));
  }
  draw(ctx, x0, z0, size, px, near) {
    const s = px / size, hit = (bb, m = 60) => bb[0] < x0 + size + m && bb[2] > x0 - m && bb[1] < z0 + size + m && bb[3] > z0 - m;
    ctx.setTransform(s, 0, 0, s, -x0 * s, -z0 * s); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.fillStyle = '#86996a'; ctx.fillRect(x0, z0, size, size);
    const land = () => {
      for (const d of this.districts) if (hit(d.bb, 0)) { ctx.fillStyle = d.col; ctx.fill(d.path); }
      for (const b of this.blocks) if (hit(b.bb, 0)) { ctx.fillStyle = b.park ? '#6d9450' : '#a29d94'; ctx.fill(b.path); }
      for (const c of this.creeks) if (hit(c.bb, 30)) { ctx.strokeStyle = WATER; ctx.lineWidth = c.w; ctx.stroke(c.path); }
      const order = ['runway', 'street', 'avenue', 'main', 'arterial', 'causeway', 'broadway', 'expressway'];
      for (const cls of order) for (const r of this.roads) if (r.r.class === cls && hit(r.bb)) {
        if (near && (cls === 'street' || cls === 'avenue' || cls === 'broadway' || cls === 'main')) { ctx.strokeStyle = '#b3ada3'; ctx.lineWidth = r.r.width + (cls === 'main' ? 4 : 0); ctx.lineCap = 'butt'; ctx.stroke(r.path); ctx.lineCap = 'round'; }
        ctx.strokeStyle = ROAD_W[cls] || '#4a4a4c'; ctx.lineWidth = cls === 'street' || cls === 'avenue' || cls === 'broadway' ? r.r.width - 8 : r.r.width; ctx.stroke(r.path);
      }
      if (near) for (const r of this.roads) if (hit(r.bb) && r.r.class !== 'street' && r.r.class !== 'runway') {
        ctx.setLineDash([3, 6]); ctx.strokeStyle = r.r.class === 'expressway' || r.r.class === 'arterial' ? '#d9b548' : '#d8d6d0'; ctx.lineWidth = 0.18; ctx.stroke(r.path); ctx.setLineDash([]);
      }
    };
    land();
    ctx.fillStyle = WATER;
    let isl = false;
    for (const w of this.open) if (hit(w.bb, 0)) ctx.fill(w.path);
    for (const i of this.islands) if (hit(i.bb, 0)) isl = true;
    if (isl) { ctx.save(); const clip = new Path2D(); for (const i of this.islands) if (hit(i.bb, 0)) clip.addPath(i.path); ctx.clip(clip); land(); ctx.restore(); }
    for (const w of this.ponds) if (hit(w.bb, 0)) { ctx.fillStyle = WATER; ctx.fill(w.path); }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
  globalTextures() {   // the city-wide ground: zone colour (RGBA) and road / water coverage (RG), from the raster
    const R = this.R, n = R.W * R.H, col = new Uint8Array(n * 4), rg = new Uint8Array(n * 2);
    const cache = R.districts.map(d => { const h = ZONE_GROUND[d.zone] || '#86996a'; return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; });
    for (let i = 0; i < n; i++) {
      const z = R.zone[i], c = z ? cache[z - 1] : [134, 153, 106];
      col[i * 4] = c[0]; col[i * 4 + 1] = c[1]; col[i * 4 + 2] = c[2]; col[i * 4 + 3] = 255;
      rg[i * 2] = R.roadCov[i]; rg[i * 2 + 1] = R.water[i];
    }
    const t1 = new THREE.DataTexture(col, R.W, R.H, THREE.RGBAFormat); t1.colorSpace = THREE.SRGBColorSpace;
    const t2 = new THREE.DataTexture(rg, R.W, R.H, THREE.RGFormat);
    for (const t of [t1, t2]) { t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; }
    return { color: t1, roads: t2, bytes: n * 6 * 1.33 };
  }
}

// ============================================================================================== THE COLLISION
// Per tile: solids (a footprint ring, y0..y1: buildings, landmarks, page stand-ins, tree trunks) and walls (segments with
// y0..y1: the shore, bridge parapets, a section's walls/kerbs/fences), bucketed in 25 m cells. The game's walk and the
// cars ask through queryCollision / moveCircle / heightAt; nothing here is a triangle (the page's own collider stays for
// the theatres and the street: inPageZone says where).
class ColTile {
  constructor(ix, iz) { this.ix = ix; this.iz = iz; this.key = ix + ',' + iz; this.solids = []; this.walls = []; this.cells = new Map(); this.x0 = ix * CITY.tile; this.z0 = iz * CITY.tile; }
  addSolid(o) { o.bb = o.bb || bboxOf(o.P); const i = this.solids.length; this.solids.push(o); this.bucket(o.bb, 's', i); }
  addWall(o) { const i = this.walls.length; this.walls.push(o); this.bucket([Math.min(o.ax, o.bx), Math.min(o.az, o.bz), Math.max(o.ax, o.bx), Math.max(o.az, o.bz)], 'w', i); }
  bucket(bb, kind, i) {
    const C = 25, c0 = Math.max(0, Math.floor((bb[0] - this.x0) / C)), c1 = Math.min(9, Math.floor((bb[2] - this.x0) / C));
    const r0 = Math.max(0, Math.floor((bb[1] - this.z0) / C)), r1 = Math.min(9, Math.floor((bb[3] - this.z0) / C));
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) { const k = r * 10 + c; let a = this.cells.get(k); if (!a) this.cells.set(k, a = { s: [], w: [] }); a[kind].push(i); }
  }
  get bytes() { return 200 + this.solids.reduce((a, s) => a + 40 + s.P.length * 24, 0) + this.walls.length * 80; }
}

// ============================================================================================== THE STREAMER (and THE API)
export async function loadCityData(base = 'assets/city/') {
  const j = async u => { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); };
  const map = await j(base + 'city-map.json');
  let index = null; try { index = await j(base + 'sections/index.json'); } catch (e) { index = null; }
  return { map, index };
}

/** createCityEngine(opts) → engine.
 *  opts: { map, index?, renderer, adapter? (default the stand-in), sections?: [urls to load], pageStandIns?: bool (draw the
 *  theatres and the street's fronts as prisms — true on the test page, false in the game), pageLevel?: () => 'full' |
 *  'lite' | 'lighter' (MIDTOWN.perf's step), governor?: bool, budgetMs?, memCapMB? }.
 *  Then: engine.init() is a generator (step it under the loading card) or `await engine.initAsync()`; each frame
 *  engine.update(dt, camera, { realDt }) and engine.render(renderer, camera). */
export function createCityEngine(opts) { return new CityEngine(opts); }

class CityEngine {
  constructor(o) {
    this.o = Object.assign({ budgetMs: CITY.budgetMs, memCapMB: CITY.memCapMB, adapter: standInAdapter, pageStandIns: true, sections: [], governor: true }, o);
    this.M = o.map; this.index = o.index || null; this.renderer = o.renderer;
    this.U = makeUniforms(); this.mats = new MaterialPool(this.U);
    this.main = new THREE.Scene(); this.main.name = 'city: main pass'; this.main.matrixWorldAutoUpdate = true;
    this.hz = new THREE.Scene(); this.hz.name = 'city: horizon pass';
    this.hzCam = new THREE.PerspectiveCamera();
    this.tiles = new Map(); this.supers = new Map(); this.cols = new Map(); this.hzBlocks = new Map();
    this.lotCache = new Map(); this.sections = new Map(); this.jobs = []; this.jobsDirty = false;
    this.listeners = { load: [], unload: [] };
    this.t = 0; this.frame = 0; this.where = 'street'; this.ready = false; this.split = CITY.split;
    this.gov = { scale: 1, cap: 1, over: 0, under: 0, hold: 0, ema: 1 / 60, log: [] };
    this.est = {};   // ms per step kind (EMA): the scheduler starts a step only if it fits the budget left
    this.stats = { workMs: 0, workLog: [], jobsDone: 0, commits: 0, thrash: 0, thrashTiles: [], tris: { main: 0, hz: 0 }, calls: { main: 0, hz: 0 }, aborted: 0, uploadsMB: 0 };
    this.focus = { p: new THREE.Vector3(), v: new THREE.Vector3(), last: null, wantAt: new THREE.Vector3(1e9, 0, 0), wantT: -1, dir: new THREE.Vector3(0, 0, -1), q: new THREE.Vector3() };
    this.travelState = null; this.shadow = { at: new THREE.Vector3(1e9, 0, 0), sun: new THREE.Vector3(), t: -1e9, want: true };
    this.places = []; this.date = new Date(2026, 11, 22, 12, 0); this.envT = -1;
    this.groundGeo = new THREE.PlaneGeometry(CITY.tile, CITY.tile).rotateX(-Math.PI / 2);
    this.models = new Map();
  }
  // ------------------------------------------------------------------ init (a generator: each yield is a few ms)
  *init() {
    const t0 = now();
    this.R = new MapRaster(this.M); yield* this.R.build();
    this.stand = new StandInLots(this.R); yield* this.stand.buildDowntown();
    this.painter = new GroundPainter(this.R); yield 'painter';
    const gt = this.painter.globalTextures(); this.globalTex = gt; yield 'global ground';
    this.U.uRoadTex.value = gt.roads;
    const B = this.M.bounds; this.U.uMapB.value.set(B.x0, B.z0, B.x1 - B.x0, B.z1 - B.z0);
    this.makeGlobalGround(); this.makeSky(); this.makeLights(); this.makePlaces(); yield 'scene';
    for (const u of this.o.sections) this.sectionFetch(u);
    this.initMs = now() - t0; this.ready = true;
    return 'ready';
  }
  async initAsync(sliceMs = 30) {   // for test pages: step the generator between animation frames
    const g = this.init(); let r;
    for (;;) { const t = now(); do { r = g.next(); } while (!r.done && now() - t < sliceMs); if (r.done) break; await new Promise(res => requestAnimationFrame(res)); }
  }
  makeGlobalGround() {
    const B = this.M.bounds, geo = new THREE.BufferGeometry();
    const pos = [], uv = [], nrm = [];
    for (const [x, z] of [[B.x0, B.z0], [B.x1, B.z0], [B.x1, B.z1], [B.x0, B.z1]]) { pos.push(x, CITY.datum - 0.03, z); nrm.push(0, 1, 0); uv.push((x - B.x0) / (B.x1 - B.x0), (z - B.z0) / (B.z1 - B.z0)); }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex([0, 3, 2, 0, 2, 1]);
    this.ground = new THREE.Mesh(geo, this.mats.globalGround(this.globalTex.color, 'globalGround')); this.ground.name = 'city: ground (city-wide)'; this.ground.receiveShadow = true; this.ground.renderOrder = -2; this.main.add(this.ground);
    this.groundHz = new THREE.Mesh(geo, this.mats.globalGround(this.globalTex.color, 'globalGroundHz')); this.groundHz.name = 'city: ground (horizon)'; this.hz.add(this.groundHz);
    // beyond the map: the gulf's colour to the horizon (a skirt just below the ground, so the world has no edge)
    const sm = patchCity(new THREE.MeshLambertMaterial({ color: 0x2f6478 }), this.U, 'plain');
    const sk = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), sm); sk.scale.set(80000, 1, 80000); sk.position.set((B.x0 + B.x1) / 2, CITY.datum - 0.5, (B.z0 + B.z1) / 2); sk.name = 'city: sea skirt'; this.hz.add(sk);
    const sk2 = new THREE.Mesh(sk.geometry, patchCity(new THREE.MeshLambertMaterial({ color: 0x2f6478 }), this.U, 'plain')); sk2.scale.copy(sk.scale); sk2.position.copy(sk.position); sk2.renderOrder = -3; this.main.add(sk2);
  }
  makeSky() {
    this.skyU = { uSunDir: this.U.uSunDir, uMoonDir: { value: new THREE.Vector3(0, -1, 0) }, uPhase: { value: 0.5 }, uNight: this.U.uNight, uZen: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uSunCol: this.U.uSunCol, uGlowDir: { value: new THREE.Vector2(1, 0) }, uGlow: { value: 0.35 } };
    const m = new THREE.ShaderMaterial({ uniforms: this.skyU, vertexShader: SKY_VS, fragmentShader: SKY_FS, side: THREE.BackSide, depthWrite: false, depthTest: false });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(30000, 48, 24), m); this.sky.name = 'city: sky'; this.sky.renderOrder = -10; this.sky.frustumCulled = false; this.hz.add(this.sky);
  }
  makeLights() {
    // the same two lights in each pass (only the main pass's sun casts): the sun (or the moon) and the sky's fill
    this.sun = new THREE.DirectionalLight(0xffffff, 2.5); this.sun.name = 'city: sun'; this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048); const c = this.sun.shadow.camera; c.left = c.bottom = -CITY.shadowR; c.right = c.top = CITY.shadowR; c.near = 100; c.far = 1500;
    this.sun.shadow.bias = -0.0008; this.sun.shadow.normalBias = 1.2;
    this.hemi = new THREE.HemisphereLight(0xbcd4ff, 0x6b5f4a, 0.9); this.hemi.name = 'city: sky light';
    this.main.add(this.sun, this.sun.target, this.hemi);
    this.sunHz = new THREE.DirectionalLight(0xffffff, 2.5); this.hemiHz = new THREE.HemisphereLight(0xbcd4ff, 0x6b5f4a, 0.9);
    this.hz.add(this.sunHz, this.sunHz.target, this.hemiHz);
  }
  makePlaces() {   // fast-travel spots: the theatres' doors, the map's sites, each district's middle (sections add theirs)
    const M = this.M, F = M.existing.broadway.frame, P = (u, w) => [F.O[0] + u * F.U[0] + w * F.N[0], F.O[1] + u * F.U[1] + w * F.N[1]];
    const face = Math.atan2(F.N[0], F.N[1]);   // looking at the theatre fronts
    const out = [
      { id: 'door-midtown', name: "The Midtown's doors", kind: 'theatre-door', at: P(21.74, -2.5), facing: face, page: true },
      { id: 'door-vw', name: "The Van Wezel's doors", kind: 'theatre-door', at: P(91.6, -2.5), facing: face, page: true },
      { id: 'door-cm', name: "Carol Morsani Hall's doors", kind: 'theatre-door', at: P(185.5, -2.5), facing: face, page: true },
    ];
    for (const s of M.sites) if (s.at && s.kind !== 'pass') out.push({ id: 'site-' + s.id, name: s.name, kind: s.kind === 'square' ? 'square' : s.kind === 'beach' ? 'beach' : s.kind === 'park' ? 'park' : 'landmark', at: s.at });
    for (const d of this.R.districts) { const c = centroidOf(d.poly); if (!this.R.isWater(c[0], c[1])) out.push({ id: 'district-' + d.id, name: d.name, kind: 'district', at: c, district: d.id }); }
    this.places = out;
  }
  // ------------------------------------------------------------------ THE SECTIONS
  sectionFetch(url) {
    if (this.sections.has(url)) return this.sections.get(url);
    const S = { url, state: 'loading', data: null }; this.sections.set(url, S);
    fetch(url).then(r => r.ok ? r.json() : Promise.reject(new Error(url + ' ' + r.status))).then(d => this.sectionAdd(S, d)).catch(e => { S.state = 'error'; S.error = String(e); });
    return S;
  }
  sectionAdd(S, d) {
    S.data = d; S.tileLots = new Map();
    S.report = this.validateSection(d); S.valid = S.report.ok;
    const cov = d.coverage || {};
    S.covBlocks = cov.blocks ? new Set(cov.blocks) : null; S.covPoly = cov.poly || null;
    const sec = this.index && this.index.sections.find(s => s.id === d.id);
    S.districts = new Set(d.districts || (sec ? sec.districts : [])); S.clip = sec ? sec.clip : null;
    const put = (k, x, tree) => { let a = S.tileLots.get(k); if (!a) S.tileLots.set(k, a = { lots: [], trees: [] }); (tree ? a.trees : a.lots).push(x); };
    const key = c => Math.floor(c[0] / CITY.tile) + ',' + Math.floor(c[1] / CITY.tile);
    for (const L of d.lots || []) {
      if (!L.poly || L.poly.length < 3) continue;
      const lot = kitLot(L, d.id, this.R);
      if (lot) put(key(lot.c), lot);
    }
    // RULES. Format v1.2's `layout: "street-lots"` rules are laid out by the shared expander (assets/city/street-lots.js) on
    // the streets kit's own lots, so the viewer, the checker and the engine build the same houses; older grid rules (no layout)
    // still go through this engine's own jittered grid (StandInLots.tileLots(ix, iz, rule)).
    if (streetLotRules(d).length) {
      const t0 = now(); this.NET = this.NET || prepareStreets(this.M); const X = expandSection(d, this.NET); this.NET.claim(X.claimed);
      for (const h of X.houses) { const lot = kitLot({ id: h.id, poly: h.poly, use: h.use, building: { spec: h.spec, at: h.at, rot: h.rot } }, d.id, this.R); if (lot) { lot.lotPoly = h.poly; put(key(lot.c), lot); } for (const t of h.trees || []) put(key(t.at), { x: t.at[0], z: t.at[1], kind: /oak|banyan/.test(t.kind) ? 'oak' : 'palm', s: t.scale || 1, seed: strSeed(t.at.join(',')) & 65535 }, true); }
      S.streetLots = { houses: X.houses.length, skipped: X.skipped.length, ms: Math.round(now() - t0) };
    }
    S.rules = (d.rules || []).filter(r => r.layout !== 'street-lots').map(r => ({ ...r, bb: r.poly ? bboxOf(r.poly) : null, dset: new Set(r.districts || []) }));
    for (const L of d.landmarks || []) {   // v1.1: a landmark with a kit stand-in (spec at specAt / specRot) is a kit building until the landmarks kit draws it
      if (L.spec && (L.spec.style || L.spec.piece) && (L.specAt || L.at)) { const lot = kitLot({ id: L.id, poly: L.footprint, use: 'office', name: L.name, building: { spec: L.spec, at: L.specAt || L.at, rot: L.specRot ?? L.rot ?? 0 } }, d.id, this.R); if (lot) { lot.landmark = L.landmarkKit || L.landmarkId || null; put(key(lot.c), lot); continue; } }
      const c = L.at || centroidOf(L.footprint); put(key(c), { id: L.id, poly: L.footprint, c, zone: 'landmark', kind: 'landmark', storeys: Math.round(L.height / 4), h: L.height, seed: strSeed(L.id) & 65535, style: STYLE.masonry, col: 3, src: d.id, name: L.name, model: L.model, spec: L.spec, district: -1 }); }
    for (const p of d.planting || []) if (p.at) put(key(p.at), { x: p.at[0], z: p.at[1], kind: /oak|banyan/.test(p.kind) ? 'oak' : 'palm', s: p.scale || 1, seed: strSeed(p.at.join(',')) & 65535 }, true);
    for (const p of d.places || []) if (!this.places.some(q => q.id === p.id)) this.places.push({ id: p.id, name: p.name, kind: p.kind, at: p.at, facing: p.facing, section: d.id });
    S.extra = { parking: d.parking || [], furniture: d.furniture || [], collision: d.collision || [], ground: d.ground || [] };
    S.state = 'loaded';
    // what it touches rebuilds: its tiles' lots, built levels, collision and the far super-tiles
    const touched = new Set(S.tileLots.keys());
    if (S.covBlocks || S.covPoly || S.districts.size) for (const [k] of this.tiles) touched.add(k);
    for (const k of touched) { this.lotCache.delete(k); const t = this.tiles.get(k); if (t) t.stale = true; const c = this.cols.get(k); if (c) c.stale = true; }
    for (const st of this.supers.values()) st.stale = true;
    this.focus.wantT = -1;
  }
  sectionCovers(S, lot) {
    if (lot.src === 'page') return false;
    if (S.covBlocks) return lot.block ? S.covBlocks.has(lot.block) : false;
    if (S.covPoly) return inPoly(lot.c[0], lot.c[1], S.covPoly);
    const d = lot.district >= 0 ? this.R.districts[lot.district] : null;
    if (!d || !S.districts.has(d.id)) return false;
    return !S.clip || (lot.c[1] >= S.clip.z0 && lot.c[1] < S.clip.z1);
  }
  validateSection(d) {   // the in-page subset of tools/city-section.py check (the Python one is the full one)
    const rows = [], row = (n, ok, det = '') => rows.push({ check: n, pass: !!ok, detail: det });
    row('format and version', d.format === 'midtown-city-section' && [1, 1.1, 1.2].includes(d.version), `${d.format} v${d.version}`);
    const pre = String(d.id || '').split('-')[0] + '-', ids = [];
    for (const k of ['lots', 'landmarks', 'places', 'parking']) for (const o of d[k] || []) ids.push(o.id);
    const dup = ids.filter((x, i) => ids.indexOf(x) !== i);
    row('ids unique and prefixed', !dup.length && ids.every(i => typeof i === 'string' && i.startsWith(pre)), dup.slice(0, 3).join(', '));
    const bad = (d.lots || []).filter(L => !L.poly || L.poly.length < 3 || Math.abs(areaOf(L.poly)) < 1).map(L => L.id);
    row('lot rings', !bad.length, bad.slice(0, 3).join(', '));
    const wet = (d.lots || []).filter(L => L.poly && this.R.isWater(...centroidOf(L.poly))).map(L => L.id);
    row('no lot on water', !wet.length, wet.slice(0, 3).join(', '));
    const pz = (d.lots || []).filter(L => L.poly && scalePoly(L.poly, 0.9).some(p => this.R.inPageZone(p[0], p[1]))).map(L => L.id);   // corners pulled in a little: a lot may share an edge with the superblock
    row("nothing on the page's street or theatres", !pz.length, pz.slice(0, 3).join(', '));
    const rd = (d.lots || []).filter(L => L.poly && L.building && this.R.roadAt(...centroidOf(L.poly))).map(L => L.id);
    row('no building on a road', !rd.length, rd.slice(0, 3).join(', '));
    const pl = (d.places || []).filter(p => !p.at || this.R.isWater(p.at[0], p.at[1])).map(p => p.id);
    row('places on land', !pl.length, pl.slice(0, 3).join(', '));
    const lp = (d.lots || []).filter(L => L.poly && L.building).map(L => ({ P: L.poly, bb: bboxOf(L.poly) })); let ov = 0;
    for (let i = 0; i < lp.length; i++) for (let j = i + 1; j < lp.length; j++) { const a = lp[i], b = lp[j]; if (a.bb[0] < b.bb[2] - 0.05 && b.bb[0] < a.bb[2] - 0.05 && a.bb[1] < b.bb[3] - 0.05 && b.bb[1] < a.bb[3] - 0.05) { if (inPoly(...centroidOf(a.P), b.P) || inPoly(...centroidOf(b.P), a.P)) ov++; } }
    row('no two building lots overlap (centroid test)', !ov, ov ? ov + ' pairs' : '');
    return { ok: rows.every(r => r.pass), rows };
  }
  // ------------------------------------------------------------------ lots for a tile (cached, LRU)
  lotsFor(ix, iz, cache = true) {
    const k = ix + ',' + iz;
    let L = this.lotCache.get(k);
    if (L) { this.lotCache.delete(k); this.lotCache.set(k, L); return L; }
    const base = this.stand.tileLots(ix, iz);
    let lots = base.lots, trees = base.trees;
    for (const S of this.sections.values()) {
      if (S.state !== 'loaded') continue;
      lots = lots.filter(l => !this.sectionCovers(S, l));
      const tl = S.tileLots.get(k), mine = tl ? tl.lots : [];
      if (tl) { lots = lots.concat(mine.filter(l => !l.empty)); trees = trees.concat(tl.trees); }
      for (const r of S.rules || []) {   // RULES: lots laid out here from the rule, kept clear of the listed ones
        const got = this.stand.tileLots(ix, iz, r);
        const clear = got.lots.filter(l => !mine.some(m => m.poly && aabbOverlap(bboxOf(m.poly), bboxOf(l.poly))));
        lots = lots.concat(clear); trees = trees.concat(got.trees);
      }
    }
    if (this.o.pageStandIns) lots = lots.concat(this.pageStandIns(ix, iz));
    L = { lots, trees, key: k };
    if (cache) { this.lotCache.set(k, L); while (this.lotCache.size > CITY.lotCache) this.lotCache.delete(this.lotCache.keys().next().value); }
    return L;
  }
  pageStandIns(ix, iz) {   // the four theatres and the street's 45 fronts as plain prisms (the page builds the real ones)
    if (!this._psi) {
      const ex = this.M.existing, out = [], tops = { midtown: 18, 'van-wezel': 29, 'carol-morsani': 28 };
      for (const t of ex.theatres) out.push({ id: 'page:' + t.id, poly: t.poly, c: centroidOf(t.poly), zone: 'theatre-district', kind: 'page-standin', storeys: 5, h: tops[t.id] || 20, seed: strSeed(t.id) & 65535, style: STYLE.theatre, col: 1, src: 'page', name: t.name, district: -1 });
      for (const f of ex.fronts) out.push({ id: 'page:' + f.name, poly: f.poly, c: centroidOf(f.poly), zone: 'theatre-district', kind: 'page-standin', storeys: 5, h: f.top, seed: strSeed(f.name) & 65535, style: STYLE.theatre, col: 0, src: 'page', name: f.name, district: -1 });
      this._psi = new Map();
      for (const l of out) { const k = Math.floor(l.c[0] / CITY.tile) + ',' + Math.floor(l.c[1] / CITY.tile); let a = this._psi.get(k); if (!a) this._psi.set(k, a = []); a.push(l); }
    }
    return this._psi.get(ix + ',' + iz) || [];
  }
  // ------------------------------------------------------------------ the builds (generators; each yield ≈ ≤ 1 ms)
  *buildTile(T, level) {
    const L = this.lotsFor(T.ix, T.iz); yield 'lots';
    const w = new GeoWriter(level === LV.NEAR ? 8192 : 2048), A = this.o.adapter;
    let n = 0; const plans = [], K = this.o.kit;
    for (const lot of L.lots) {
      if (level === LV.NEAR && K && lot.kit && T.kitOn) {   // THE BUILDING KIT draws this one at full detail, in its shared pool
        let plan = null;
        try { plan = K.planBuilding(lot.kit.spec); const sp = this.kitSplit(plan); plans.push({ lot, plan: sp.full, shaft: sp.shaft }); plan = sp.full; } catch (e) { console.warn('city: kit plan failed for', lot.id, e); A.build(lot, level, w); }
        yield 'kit-plan';
        // warm the kit's piece cache here, a few pieces a step, so the commit (pool.add) only places instances
        if (plan && K.segmentGeometry) { let k = 0; for (const pl of plan.placements) { K.segmentGeometry(pl.id, ...(pl.param || [])); if (++k % 6 === 0) yield 'kit-piece'; } }
        continue;
      }
      A.build(lot, level, w); if (++n % (level === LV.NEAR ? 8 : 32) === 0) yield level === LV.NEAR ? 'lot-near' : 'lot-mid';
    }
    if (level === LV.NEAR) {
      for (const t of L.trees) t.kind === 'oak' ? w.oak(t.x, t.z, t.s, t.seed) : w.palm(t.x, t.z, t.s, t.seed);
      for (const l of L.lots) if (l.trees) for (let i = 0; i < l.trees; i++) { const a = l.ang + (i ? 2.2 : -0.9), r = Math.max(l.w, l.d) * 0.78; w.palm(l.c[0] + Math.cos(a) * r, l.c[1] + Math.sin(a) * r, 0.8, l.seed + i * 7); }
      yield 'trees';
    }
    this.writeBridges(T, w, level); yield 'bridges';
    const geo = w.n ? w.geometry(false) : null; yield 'geom';
    let tex = null, texBytes = 0;
    if (!T.blank) {
      const px = level === LV.NEAR ? CITY.nearTex : CITY.midTex;
      const cv = document.createElement('canvas'); cv.width = cv.height = px;
      this.painter.draw(cv.getContext('2d'), T.ix * CITY.tile, T.iz * CITY.tile, CITY.tile, px, level === LV.NEAR);
      yield level === LV.NEAR ? 'paint-near' : 'paint-mid';
      tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = level === LV.NEAR ? 8 : 2; tex.minFilter = THREE.LinearMipmapLinearFilter;
      texBytes = px * px * 4 * 2.33;   // the canvas, and the texture with its mips
    }
    // the kit's part, built off-scene a building a step (a pool per tile is not in the scene until the commit swaps it in)
    let kitPool = null, kitShaft = null;
    if (plans.length && K && CITY.kitPerTile && K.makePool) {
      kitPool = K.makePool(); kitPool.group.name = 'city: kit ' + T.key;
      const sh = K.batch ? K.batch() : null; let ns = 0, done = false;
      try {   // an aborted build (the tile no longer wants this level) gives its pool back
        for (const p of plans) {   // a big building's placements go in a few chunks, one a step (a single pool.add of a tower ran to 12 ms)
          const at = p.lot.kit.at, rot = p.lot.kit.rot, PL = p.plan.placements, CH = 40; p.handles = [];
          for (let i = 0; i < Math.max(1, PL.length); i += CH) { p.handles.push(kitPool.add({ ...p.plan, placements: PL.slice(i, i + CH), boxes: i ? [] : p.plan.boxes, anchors: i ? [] : p.plan.anchors }, at[0], at[1], rot, CITY.datum)); yield 'kit-add'; }
          if (p.shaft && sh) { sh.add(p.shaft, at[0], at[1], rot); ns++; }
        }
        kitPool.flush(); yield 'kit-flush'; done = true;
      } finally { if (!done) kitPool.dispose(); }
      if (ns) { kitShaft = sh.buildBoxes(false); kitShaft.position.y += CITY.datum; kitShaft.updateMatrix(); kitShaft.name = 'city: kit shafts ' + T.key; yield 'kit-shafts'; }
    }
    return { geo, tex, tris: w.tris, bytes: (geo ? w.bytes : 0) + texBytes, lots: L, plans, kitPool, kitShaft };
  }
  // A TALL BUILDING FROM THE STREET: full detail for its lowest storeys and its top (rows, crown, roof items), the kit's
  // own mid-level box for the shaft between (clipped from the plan's boxes, so its windows and lights follow the kit's rule)
  kitSplit(plan) {
    if (!CITY.kitSplitH || plan.height <= CITY.kitSplitH || !plan.boxes || !plan.boxes.length || (plan.info && plan.info.piece)) return { full: plan, shaft: null };
    const lowY = 5 + 4 * (CITY.kitLow - 1);
    const starts = plan.placements.map(p => p.o[1]).filter(y => y >= plan.height - CITY.kitTop - 2 * 0);
    let hiY = Infinity; for (const p of plan.placements) { const y = p.o[1]; if (y >= Math.max(lowY + 4, (plan.boxes.filter(b => b.style !== 0).reduce((m, b) => Math.max(m, b.y1), 0)) - CITY.kitTop) && y < hiY) hiY = y; }
    if (!(hiY > lowY + 4)) return { full: plan, shaft: null };
    const full = { ...plan, placements: plan.placements.filter(p => p.o[1] < lowY - 0.01 || p.o[1] >= hiY - 0.01), boxes: [] };
    const shaft = plan.boxes.filter(b => b.style !== 0).map(b => ({ ...b, y0: Math.max(b.y0, lowY), y1: Math.min(b.y1, hiY), cornice: b.y1 <= hiY ? b.cornice : 0 })).filter(b => b.y1 - b.y0 > 1);
    void starts;
    return { full, shaft: shaft.length ? { placements: [], boxes: shaft, anchors: [] } : null };
  }
  writeBridges(T, w, level) {
    const segs = this.R.tileBridges.get(T.key); if (!segs) return;
    const deck = [152, 150, 144], side = [134, 132, 128];
    for (const { br, i } of segs) {
      const p = br.pts[i], q = br.pts[i + 1]; if (!q) continue;
      const mx = (p.x + q.x) / 2, mz = (p.z + q.z) / 2;
      if (Math.floor(mx / CITY.tile) !== T.ix || Math.floor(mz / CITY.tile) !== T.iz) continue;   // each segment once: in the tile holding its middle
      const dx = q.x - p.x, dz = q.z - p.z, L = Math.hypot(dx, dz) || 1, nx = -dz / L * br.width / 2, nz = dx / L * br.width / 2;
      const y0 = CITY.datum + p.h + 0.04, y1 = CITY.datum + q.h + 0.04, th = Math.min(1.2, 0.2 + Math.max(p.h, q.h));
      const a = w.v(p.x + nx, y0, p.z + nz, 0, 1, 0, deck, 0, 0), b = w.v(q.x + nx, y1, q.z + nz, 0, 1, 0, deck, 0, 0), c = w.v(q.x - nx, y1, q.z - nz, 0, 1, 0, deck, 0, 0), d = w.v(p.x - nx, y0, p.z - nz, 0, 1, 0, deck, 0, 0);
      w.q(a, b, c, d); w.q(a, d, c, b);   // both faces (from under it too)
      for (const s of [1, -1]) {
        const ox = nx * s, oz = nz * s, L2 = Math.hypot(ox, oz), ux = ox / L2, uz = oz / L2;
        const e = w.v(p.x + ox, y0 - th, p.z + oz, ux, 0, uz, side, 0, 0), f = w.v(q.x + ox, y1 - th, q.z + oz, ux, 0, uz, side, 0, 0), g = w.v(q.x + ox, y1 + 1.0, q.z + oz, ux, 0, uz, side, 0, 0), h = w.v(p.x + ox, y0 + 1.0, p.z + oz, ux, 0, uz, side, 0, 0);
        w.q(e, f, g, h); w.q(e, h, g, f);
      }
      if (level === LV.NEAR && p.h > 2 && (Math.round(p.s) % 40) < 5) w.box(p.x, p.z, 2.2, br.width * 0.6, Math.atan2(dz, dx), CITY.datum - 1, y0 - th, side, side, 0, 0);   // a pier
    }
  }
  *buildFar(S) {   // a super-tile (1 km): every tile's lots at far level, one mesh; each vertex knows its tile (the mask)
    const w = new GeoWriter(4096), A = this.o.adapter, n = CITY.superTile;
    for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) {
      const L = this.lotsFor(S.sx * n + a, S.sz * n + b, false);
      for (const lot of L.lots) if (lot.h >= 7 || lot.kind === 'page-standin') A.build(lot, LV.FAR, w, b * n + a);
      yield 'far-tile';
    }
    const geo = w.n ? w.geometry(true) : null; yield 'geom';
    return { geo, tris: w.tris, bytes: geo ? w.bytes : 0 };
  }
  *buildHorizon(H) {   // a 4 km horizon block: lots 12 m and taller, massing, one mesh (the horizon pass only)
    const w = new GeoWriter(4096), A = this.o.adapter, n = CITY.superTile * CITY.hzBlock, B = this.M.bounds;
    for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) {
      const ix = H.hx * n + a, iz = H.hz * n + b, x = (ix + 0.5) * CITY.tile, z = (iz + 0.5) * CITY.tile;
      if (x < B.x0 || x > B.x1 || z < B.z0 || z > B.z1) continue;
      const L = this.lotsFor(ix, iz, false);
      for (const lot of L.lots) if (lot.h >= 12) A.build(lot, 0, w);
      yield 'hz-tile';
    }
    const geo = w.n ? w.geometry(false) : null; yield 'geom';
    return { geo, tris: w.tris, bytes: geo ? w.bytes : 0 };
  }
  *buildCollision(C) {
    const L = this.lotsFor(C.ix, C.iz); yield 'lots';
    for (const l of L.lots) if (!l.empty && l.h > 0) C.addSolid({ P: l.poly, y0: CITY.datum - 1, y1: CITY.datum + l.h + (l.kind === 'house' || l.kind === 'townhouse' ? 2.4 : 0), id: l.id, kind: l.kind, lot: l });
    for (const t of L.trees) { const r = t.kind === 'oak' ? 0.35 : 0.22; C.addSolid({ P: [[t.x - r, t.z - r], [t.x + r, t.z - r], [t.x + r, t.z + r], [t.x - r, t.z + r]], y0: CITY.datum - 1, y1: CITY.datum + 4, id: 'tree', kind: 'tree' }); }
    for (const l of L.lots) if (l.trees) for (let i = 0; i < l.trees; i++) { const a = l.ang + (i ? 2.2 : -0.9), r = Math.max(l.w, l.d) * 0.78, x = l.c[0] + Math.cos(a) * r, z = l.c[1] + Math.sin(a) * r; C.addSolid({ P: [[x - 0.2, z - 0.2], [x + 0.2, z - 0.2], [x + 0.2, z + 0.2], [x - 0.2, z + 0.2]], y0: CITY.datum - 1, y1: CITY.datum + 4, id: 'tree', kind: 'tree' }); }
    for (const e of this.R.tileEdges.get(C.key) || []) C.addWall({ ...e, y0: CITY.datum - 5, y1: CITY.datum + 1.2 });
    for (const { br, i } of this.R.tileBridges.get(C.key) || []) {
      const p = br.pts[i], q = br.pts[i + 1]; if (!q) continue;
      const dx = q.x - p.x, dz = q.z - p.z, L2 = Math.hypot(dx, dz) || 1, nx = -dz / L2 * (br.width / 2 + 0.2), nz = dx / L2 * (br.width / 2 + 0.2);
      const lo = Math.min(p.h, q.h), hi = Math.max(p.h, q.h);
      if (hi < 1.2) continue;   // the foot of a ramp: open (you drive on from the road)
      for (const s of [1, -1]) C.addWall({ ax: p.x + nx * s, az: p.z + nz * s, bx: q.x + nx * s, bz: q.z + nz * s, y0: CITY.datum + lo - 0.6, y1: CITY.datum + hi + 1.1, kind: 'parapet' });
    }
    for (const S of this.sections.values()) if (S.extra) for (const c of S.extra.collision) {
      if (c.line) for (let i = 0; i + 1 < c.line.length; i++) { const a = c.line[i], b = c.line[i + 1]; if (Math.floor((a[0] + b[0]) / 2 / CITY.tile) === C.ix && Math.floor((a[1] + b[1]) / 2 / CITY.tile) === C.iz) C.addWall({ ax: a[0], az: a[1], bx: b[0], bz: b[1], y0: CITY.datum - 1, y1: CITY.datum + (c.height || 1), kind: c.kind }); }
      else if (c.poly) { const cc = centroidOf(c.poly); if (Math.floor(cc[0] / CITY.tile) === C.ix && Math.floor(cc[1] / CITY.tile) === C.iz) C.addSolid({ P: c.poly, y0: CITY.datum - 1, y1: CITY.datum + (c.top || 3), id: c.id || c.kind, kind: c.kind }); }
    }
    yield 'solids';
    return C;
  }
  // ------------------------------------------------------------------ the rings: what each tile should be
  ringRadii() {
    const s = this.where === 'foyer' || this.where === 'lobby' ? Math.min(this.gov.scale, 0.35) : this.gov.scale;
    const near = Math.max(140, CITY.rings.near * s), mid = Math.max(near + 150, CITY.rings.mid * s), far = Math.max(mid + 400, CITY.rings.far * s);
    return { near, mid, far, split: Math.min(CITY.split, far - 280), s };
  }
  tileRec(ix, iz) {
    const k = ix + ',' + iz; let T = this.tiles.get(k);
    if (!T) {
      const x0 = ix * CITY.tile, z0 = iz * CITY.tile;
      T = { key: k, ix, iz, bb: [x0, z0, x0 + CITY.tile, z0 + CITY.tile], have: 0, want: 0, job: null, mesh: null, gmesh: null, bytes: 0, tris: 0, since: -1e9, hist: [] };
      // a tile of open water with no bridge needs no ground canvas of its own
      let wet = 0; for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) wet += this.R.isWater(x0 + (a + 0.5) * 50, z0 + (b + 0.5) * 50) ? 1 : 0;
      T.blank = wet === 25 && !this.R.tileBridges.get(k);
      this.tiles.set(k, T);
    }
    return T;
  }
  computeWants() {
    const F = this.focus, p = F.p, q = F.q, Rr = this.ringRadii(); this.radii = Rr;
    const dSeg = (bb) => Math.min(aabbDist(p.x, p.z, bb), aabbDist(q.x, q.z, bb), aabbDist((p.x + q.x) / 2, (p.z + q.z) / 2, bb));
    const view = (bb) => { const cx = (bb[0] + bb[2]) / 2 - p.x, cz = (bb[1] + bb[3]) / 2 - p.z, L = Math.hypot(cx, cz) || 1; return Math.max(0, (cx * F.dir.x + cz * F.dir.z) / L / Math.hypot(F.dir.x, F.dir.z || 1e-9)); };
    const T0 = CITY.tile, B = this.M.bounds, t = this.t;
    const inMap = bb => bb[2] > B.x0 && bb[0] < B.x1 && bb[3] > B.z0 && bb[1] < B.z1;
    // near and mid tiles
    const reach = Rr.mid + CITY.hyst.mid + T0;
    const seen = new Set();
    const ix0 = Math.floor((Math.min(p.x, q.x) - reach) / T0), ix1 = Math.floor((Math.max(p.x, q.x) + reach) / T0);
    const iz0 = Math.floor((Math.min(p.z, q.z) - reach) / T0), iz1 = Math.floor((Math.max(p.z, q.z) + reach) / T0);
    for (let ix = ix0; ix <= ix1; ix++) for (let iz = iz0; iz <= iz1; iz++) {
      const bb = [ix * T0, iz * T0, ix * T0 + T0, iz * T0 + T0]; if (!inMap(bb)) continue;
      const d = dSeg(bb); if (d > reach) continue;
      const T = this.tileRec(ix, iz); seen.add(T.key);
      let want = d < Rr.near ? LV.NEAR : d < Rr.mid ? LV.MID : LV.NONE;
      if (T.have === LV.NEAR && want < LV.NEAR && (d < Rr.near + CITY.hyst.near || t - T.since < CITY.dwell)) want = LV.NEAR;
      if (T.have >= LV.MID && want < LV.MID && (d < Rr.mid + CITY.hyst.mid || t - T.since < CITY.dwell)) want = LV.MID;
      if (T.stale && T.have && want === T.have) { T.stale = false; T.rebuild = true; }
      const kr = (this.kitR ?? CITY.kitR) * Math.min(1, Rr.s / 0.8), d3 = Math.hypot(d, Math.max(0, (this.focusY ?? 0) - CITY.datum - 30)), kitOn = d3 < kr || (T.kitOn && d3 < kr + 40);   // from the air, the kit's detail is further away
      if (kitOn !== !!T.kitOn) { T.kitOn = kitOn; if (T.have === LV.NEAR && want === LV.NEAR && this.o.kit && T.lots && T.lots.lots.some(l => l.kit)) T.rebuild = true; }
      T.want = want; T.d = d; T.prio = (want === LV.NEAR ? 0 : 1500) + d * (1 - 0.45 * view(bb));
    }
    for (const T of this.tiles.values()) if (!seen.has(T.key)) { T.want = 0; T.d = 1e9; }
    // far super-tiles (1 km)
    const S0 = T0 * CITY.superTile, freach = Rr.far + CITY.hyst.far + S0, fseen = new Set();
    for (let sx = Math.floor((Math.min(p.x, q.x) - freach) / S0); sx <= Math.floor((Math.max(p.x, q.x) + freach) / S0); sx++)
      for (let sz = Math.floor((Math.min(p.z, q.z) - freach) / S0); sz <= Math.floor((Math.max(p.z, q.z) + freach) / S0); sz++) {
        const bb = [sx * S0, sz * S0, sx * S0 + S0, sz * S0 + S0]; if (!inMap(bb)) continue;
        const d = dSeg(bb); const k = sx + ',' + sz;
        let S = this.supers.get(k);
        const want = d < Rr.far || (S && S.have && (d < Rr.far + CITY.hyst.far || t - S.since < CITY.dwell));
        if (!want && !S) continue;
        if (!S) this.supers.set(k, S = { key: k, sx, sz, bb, have: false, want: false, mesh: null, bytes: 0, tris: 0, since: -1e9, hist: [] });
        fseen.add(k); S.want = !!want; S.d = d; S.prio = 3000 + d * (1 - 0.45 * view(bb));
        if (S.stale && S.have) { S.stale = false; S.rebuild = true; }
      }
    for (const S of this.supers.values()) if (!fseen.has(S.key)) { S.want = false; S.d = 1e9; }
    // collision tiles
    const cr = CITY.collisionR + T0, cseen = new Set();
    for (let ix = Math.floor((Math.min(p.x, q.x) - cr) / T0); ix <= Math.floor((Math.max(p.x, q.x) + cr) / T0); ix++)
      for (let iz = Math.floor((Math.min(p.z, q.z) - cr) / T0); iz <= Math.floor((Math.max(p.z, q.z) + cr) / T0); iz++) {
        const bb = [ix * T0, iz * T0, ix * T0 + T0, iz * T0 + T0]; if (!inMap(bb)) continue;
        const d = dSeg(bb), k = ix + ',' + iz; let C = this.cols.get(k);
        const want = d < CITY.collisionR || (C && C.ready && d < CITY.collisionR + 120);
        if (!want) continue;
        if (!C) this.cols.set(k, C = Object.assign(new ColTile(ix, iz), { ready: false, want: true }));
        cseen.add(k); C.want = true; C.d = d; C.prio = (d < 40 ? -1000 : 200) + d;
        if (C.stale && C.ready) { C.stale = false; C.rebuild = true; }
      }
    for (const C of this.cols.values()) if (!cseen.has(C.key)) C.want = false;
    this.schedule();
  }
  // the queue: one job per thing that needs work, best first
  schedule() {
    const J = this.jobs, has = new Set(J.map(j => j.id));
    for (const T of this.tiles.values()) {
      if (T.want < T.have && T.want === LV.NONE) { this.unloadTile(T); continue; }
      if ((T.want > T.have || (T.want && T.want < T.have) || (T.rebuild && T.want)) && !has.has('t' + T.key + ':' + T.want)) {
        T.rebuild = false;
        const j = { id: 't' + T.key + ':' + T.want, kind: 'tile', T, level: T.want, gen: this.buildTile(T, T.want) };
        j.valid = () => T.want === j.level; Object.defineProperty(j, 'prio', { get: () => T.prio }); J.push(j);
      }
    }
    for (const S of this.supers.values()) {
      if (!S.want && S.have) { this.unloadSuper(S); continue; }
      if (S.want && (!S.have || S.rebuild) && !has.has('f' + S.key)) { S.rebuild = false; const j = { id: 'f' + S.key, kind: 'far', S, gen: this.buildFar(S) }; j.valid = () => S.want; Object.defineProperty(j, 'prio', { get: () => S.prio }); J.push(j); }
    }
    for (const C of this.cols.values()) {
      if (!C.want) { if (C.ready) this.unloadCol(C); else this.cols.delete(C.key); continue; }
      if ((!C.ready || C.rebuild) && !has.has('c' + C.key)) { C.rebuild = false; const fresh = Object.assign(new ColTile(C.ix, C.iz), { ready: false, want: true }); const j = { id: 'c' + C.key, kind: 'col', C, fresh, gen: this.buildCollision(fresh) }; j.valid = () => C.want; Object.defineProperty(j, 'prio', { get: () => C.prio }); J.push(j); }
    }
    // the horizon: built in the background, nearest block first, once and for good
    if (!J.some(j => j.kind === 'hz')) {
      const H = this.nextHorizon(); if (H) { const j = { id: 'h' + H.key, kind: 'hz', H, gen: this.buildHorizon(H), prio: 1e6 + H.d }; j.valid = () => true; J.push(j); }
    }
    J.sort((a, b) => a.prio - b.prio);
  }
  nextHorizon() {
    const B = this.M.bounds, S = CITY.tile * CITY.superTile * CITY.hzBlock, p = this.focus.p;
    if (!this._hzAll) { this._hzAll = []; for (let hx = Math.floor(B.x0 / S); hx * S < B.x1; hx++) for (let hz = Math.floor(B.z0 / S); hz * S < B.z1; hz++) this._hzAll.push({ key: hx + ',' + hz, hx, hz, bb: [hx * S, hz * S, hx * S + S, hz * S + S], done: false }); }
    let best = null;
    for (const H of this._hzAll) if (!H.done && !H.busy) { H.d = aabbDist(p.x, p.z, H.bb); if (!best || H.d < best.d) best = H; }
    if (best) best.busy = true;
    return best;
  }
  runJobs(budget) {
    const t0 = now(), J = this.jobs; let steps = 0, uploads = 0;
    while (J.length) {
      const j = J[0];
      if (!j.valid()) { J.shift(); j.gen.return && j.gen.return(); if (j.H) j.H.busy = false; if (j.result && j.result.kitPool) { j.result.kitPool.dispose(); if (j.result.kitShaft) j.result.kitShaft.geometry.dispose(); } this.stats.aborted++; continue; }
      const kind = j.result ? 'commit-' + j.kind + (j.level === LV.NEAR ? '-near' : '') : (j.next || 'start-' + j.kind);
      const est = this.est[kind] ?? 0.6, spent = now() - t0;
      if (spent > 0 && spent + est > budget) break;
      if (j.result && j.kind === 'tile' && uploads >= 1 && spent > budget * 0.3) break;   // one texture upload a frame unless the frame is idle
      const ts = now();
      if (j.result) { this.commit(j); J.shift(); if (j.kind === 'tile') uploads++; }
      else { const r = j.gen.next(); if (r.done) j.result = r.value || true; else j.next = r.value; }
      const dt = now() - ts; this.est[kind] = this.est[kind] === undefined ? dt : this.est[kind] * 0.8 + dt * 0.2;
      if (dt > (this.stats.worstStep?.ms || 0) && this.t > 3) this.stats.worstStep = { kind, ms: dt };
      steps++;
    }
    if (this.kitDirty && this.o.kit) { for (const P of this.kitDirtyPools || []) P.flush(); this.kitDirtyPools = new Set(); this.kitDirty = false; }
    return now() - t0;
  }
  commit(j) {
    this.stats.jobsDone++; this.stats.commits++;
    if (j.kind === 'tile') {
      const T = j.T, r = j.result, old = { mesh: T.mesh, gmesh: T.gmesh };
      const near = j.level === LV.NEAR;
      if (r.geo) { const m = new THREE.Mesh(r.geo, this.mats.building()); m.castShadow = m.receiveShadow = near; m.matrixAutoUpdate = false; m.name = 'city: tile ' + T.key + (near ? ' near' : ' mid'); this.main.add(m); T.mesh = m; } else T.mesh = null;
      if (r.tex) { this.renderer && this.renderer.initTexture(r.tex); const g = new THREE.Mesh(this.groundGeo, this.mats.ground(r.tex)); g.position.set(T.bb[0] + CITY.tile / 2, CITY.datum, T.bb[1] + CITY.tile / 2); g.updateMatrix(); g.matrixAutoUpdate = false; g.receiveShadow = near; g.renderOrder = -1; g.name = 'city: ground ' + T.key; this.main.add(g); T.gmesh = g; } else T.gmesh = null;
      this.disposeMeshes(old);
      if (this.o.kit) this.kitCommit(T, r.plans || [], r);
      this.stats.uploadsMB += r.bytes / 1048576;
      this.transition(T, j.level); T.have = j.level; T.bytes = r.bytes; T.tris = r.tris; T.lots = r.lots;
      this.farMask(T); if (near) this.shadow.want = true;
      this.emit('load', { key: T.key, ix: T.ix, iz: T.iz, level: near ? 'near' : 'mid', bbox: T.bb, lots: r.lots.lots, roads: this.R.roadsNear(T.ix, T.iz), bridges: this.R.tileBridges.get(T.key) || [] });
    } else if (j.kind === 'far') {
      const S = j.S, r = j.result;
      if (S.mesh) this.disposeMeshes({ mesh: S.mesh });
      if (r.geo) { const mat = this.mats.far(); const m = new THREE.Mesh(r.geo, mat); m.matrixAutoUpdate = false; m.name = 'city: far ' + S.key; this.main.add(m); S.mesh = m; S.mat = mat; } else S.mesh = null;
      if (!S.have) { S.since = this.t; S.hist.push([this.t, 1]); }
      S.have = true; S.bytes = r.bytes; S.tris = r.tris;
      for (let b = 0; b < CITY.superTile; b++) for (let a = 0; a < CITY.superTile; a++) { const T = this.tiles.get((S.sx * CITY.superTile + a) + ',' + (S.sz * CITY.superTile + b)); if (T) this.farMask(T); }
    } else if (j.kind === 'col') {
      const C = this.cols.get(j.C.key) || j.C; Object.assign(C, { solids: j.fresh.solids, walls: j.fresh.walls, cells: j.fresh.cells, ready: true });
      this.emit('load', { key: C.key, ix: C.ix, iz: C.iz, level: 'collision', bbox: [C.x0, C.z0, C.x0 + CITY.tile, C.z0 + CITY.tile] });
    } else if (j.kind === 'hz') {
      const H = j.H, r = j.result; H.done = true; H.busy = false;
      if (r.geo) { const m = new THREE.Mesh(r.geo, this.mats.horizon()); m.matrixAutoUpdate = false; m.name = 'city: horizon ' + H.key; this.hz.add(m); H.mesh = m; }
      H.bytes = r.bytes; H.tris = r.tris; this.hzBlocks.set(H.key, H);
    }
  }
  // the kit's part of a tile: its pool (one per tile, or the shared one) and the tall buildings' shaft boxes
  kitCommit(T, plans, r = null) {
    const K = this.o.kit, per = CITY.kitPerTile && K.makePool;
    if (r && r.kitPool) {   // built off-scene already: swap it in
      if (T.kitPool) { T.kitPool.group.parent && T.kitPool.group.parent.remove(T.kitPool.group); T.kitPool.dispose(); }
      if (T.kitShaft) { T.kitShaft.parent && T.kitShaft.parent.remove(T.kitShaft); T.kitShaft.geometry.dispose(); }
      T.kitPool = r.kitPool; this.main.add(r.kitPool.group); T.kit = plans.flatMap(p => p.handles || [p.handle]);
      T.kitShaft = r.kitShaft || null; if (T.kitShaft) this.main.add(T.kitShaft);
      return;
    }
    this.kitDirtyPools = this.kitDirtyPools || new Set();
    // out with the old
    if (T.kitPool && per) { T.kitPool.group.parent && T.kitPool.group.parent.remove(T.kitPool.group); T.kitPool.dispose(); T.kitPool = null; }
    else if (T.kit && T.kit.length) { for (const h of T.kit) K.pool.remove(h); this.kitDirtyPools.add(K.pool); }
    T.kit = [];
    if (T.kitShaft) { T.kitShaft.parent && T.kitShaft.parent.remove(T.kitShaft); T.kitShaft.geometry.dispose(); T.kitShaft = null; }
    if (!plans.length) { this.kitDirty = true; return; }
    const P = per ? (T.kitPool = K.makePool()) : K.pool;
    if (per) { P.group.name = 'city: kit ' + T.key; this.main.add(P.group); }
    const shafts = K.batch ? K.batch() : null; let ns = 0;
    for (const p of plans) {
      T.kit.push(P.add(p.plan, p.lot.kit.at[0], p.lot.kit.at[1], p.lot.kit.rot, CITY.datum));
      if (p.shaft && shafts) { shafts.add(p.shaft, p.lot.kit.at[0], p.lot.kit.at[1], p.lot.kit.rot); ns++; }
    }
    if (ns) { const m = shafts.buildBoxes(false); m.position.y += CITY.datum; m.updateMatrix(); m.name = 'city: kit shafts ' + T.key; this.main.add(m); T.kitShaft = m; }
    this.kitDirtyPools.add(P); this.kitDirty = true;
  }
  kitStats() { const K = this.o.kit; if (!K) return null; const pools = CITY.kitPerTile && K.makePool ? [...this.tiles.values()].map(T => T.kitPool).filter(Boolean) : [K.pool]; const o = { pools: pools.length, drawCalls: 0, triangles: 0, instances: 0, buildings: 0, MB: 0 }; for (const P of pools) { const st = P.stats(); for (const k of ['drawCalls', 'triangles', 'instances', 'buildings', 'MB']) o[k] += st[k] || 0; } return o; }
  transition(T, level) {   // thrash watch: a tile that goes up, down and up again (or the reverse) inside 6 s
    T.hist.push([this.t, level]); while (T.hist.length > 4) T.hist.shift();
    if (this.stats.transLog) { this.stats.transLog.push([+this.t.toFixed(2), T.key, T.have, level, Math.round(T.d), T.want]); if (this.stats.transLog.length > 4000) this.stats.transLog.shift(); }
    T.since = this.t;
    const h = T.hist; if (h.length >= 3) { const [a, b, c] = h.slice(-3); if (c[0] - a[0] < 6 && Math.sign(b[1] - a[1]) === -Math.sign(c[1] - b[1]) && b[1] !== a[1] && c[1] !== b[1]) { this.stats.thrash++; this.stats.thrashTiles.push(T.key + '@' + this.t.toFixed(1)); } }
  }
  farMask(T) {
    const n = CITY.superTile, sx = Math.floor(T.ix / n), sz = Math.floor(T.iz / n), S = this.supers.get(sx + ',' + sz);
    if (!S || !S.mat) return;
    S.mat.userData.uHide.value[(T.iz - sz * n) * n + (T.ix - sx * n)] = T.have >= LV.MID ? 1 : 0;
  }
  disposeMeshes(o) { for (const k in o) { const m = o[k]; if (!m) continue; m.parent && m.parent.remove(m); if (m.geometry !== this.groundGeo) m.geometry.dispose(); if (m.material && m.material.map) m.material.map.dispose(); if (m.material && ![...this.mats.m.values()].includes(m.material)) m.material.dispose(); } }
  unloadTile(T) {
    this.disposeMeshes({ mesh: T.mesh, gmesh: T.gmesh }); T.mesh = T.gmesh = null;
    if (this.o.kit) this.kitCommit(T, []);
    if (T.have) { this.transition(T, 0); this.emit('unload', { key: T.key, ix: T.ix, iz: T.iz, level: 'tile' }); }
    T.have = 0; T.bytes = 0; T.tris = 0; T.lots = null; this.farMask(T);
    if (T.want === 0 && T.d > 1e8) this.tiles.delete(T.key);
  }
  unloadSuper(S) { this.disposeMeshes({ mesh: S.mesh }); S.mesh = null; S.mat = null; S.have = false; S.bytes = 0; S.tris = 0; S.hist.push([this.t, 0]); this.supers.delete(S.key); }
  unloadCol(C) { this.cols.delete(C.key); this.emit('unload', { key: C.key, ix: C.ix, iz: C.iz, level: 'collision' }); }
  // ------------------------------------------------------------------ THE GOVERNOR (cooperates with MIDTOWN.perf)
  govern(realDt) {
    const g = this.gov; if (!this.o.governor) return;
    g.ema += (Math.min(realDt, 0.25) - g.ema) * 0.06;
    const lvl = this.o.pageLevel ? this.o.pageLevel() : 'full';
    g.cap = lvl === 'lighter' ? 0.6 : lvl === 'lite' ? 0.8 : 1;
    const mem = this.memMB(), tris = this.stats.tris.main + this.stats.tris.hz;
    const hot = g.ema > CITY.frameTarget * 0.85 || tris > CITY.triBudget || mem > this.o.memCapMB;
    const cool = g.ema < CITY.frameTarget * 0.6 && tris < CITY.triBudget * 0.75 && mem < this.o.memCapMB * 0.8;
    g.hold -= realDt;
    if (hot) { g.over += realDt; g.under = 0; } else if (cool) { g.under += realDt; g.over = 0; } else { g.over = 0; g.under = 0; }
    const was = g.scale;
    if (g.over > 1.5 && g.hold <= 0 && g.scale > 0.45) { g.scale = Math.max(0.45, +(g.scale - 0.1).toFixed(2)); g.hold = 4; g.over = 0; }
    if (g.under > 8 && g.hold <= 0 && g.scale < g.cap) { g.scale = Math.min(g.cap, +(g.scale + 0.05).toFixed(2)); g.hold = 4; g.under = 0; }
    if (g.scale > g.cap) g.scale = g.cap;
    if (this.o.kit && (this._kitT = (this._kitT || 0) + realDt) > 0.5) {   // the kit's ring answers to its own triangle budget
      this._kitT = 0; const ks = this.kitStats(), kr = this.kitR ?? CITY.kitR; this.kitTris = ks ? ks.triangles : 0;
      if (this.kitTris > CITY.kitTriBudget && kr > 60) { this.kitR = Math.max(60, kr * 0.85); this.focus.wantT = -1; g.log.push({ t: +this.t.toFixed(1), kitR: Math.round(this.kitR), why: 'kit triangles ' + (this.kitTris / 1e6).toFixed(2) + ' M' }); this._kitCool = 0; }
      else if (this.kitTris < CITY.kitTriBudget * 0.6 && kr < CITY.kitR) { this._kitCool = (this._kitCool || 0) + 0.5; if (this._kitCool > 8) { this.kitR = Math.min(CITY.kitR, kr * 1.1); this._kitCool = 0; this.focus.wantT = -1; } }
    }
    if (g.scale !== was) { g.log.push({ t: +this.t.toFixed(1), from: was, to: g.scale, why: hot ? (g.ema > CITY.frameTarget * 0.85 ? 'frame ' + (g.ema * 1000).toFixed(1) + ' ms' : tris > CITY.triBudget ? 'triangles' : 'memory') : 'cool' }); this.focus.wantT = -1; }
  }
  memMB() {
    let b = this.globalTex ? this.globalTex.bytes : 0;
    for (const T of this.tiles.values()) b += T.bytes;
    for (const S of this.supers.values()) b += S.bytes;
    for (const H of this.hzBlocks.values()) b += H.bytes;
    for (const C of this.cols.values()) if (C.ready) b += C.bytes;
    for (const L of this.lotCache.values()) b += 400 + L.lots.length * 260 + L.trees.length * 48;
    if (this.R) b += this.R.W * this.R.H * 4;
    return b / 1048576;
  }
  // ------------------------------------------------------------------ THE ENVIRONMENT, each frame (cheap) and on a time jump
  setTime(date) { this.date = date instanceof Date ? date : new Date(date); this.envT = -1; }
  setWhere(w) { if (w !== this.where) { this.where = w; this.focus.wantT = -1; } }
  updateEnv(camera) {
    const sun = sunAt(this.date), m = moonAt(this.date), sy = sun.y;
    const night = 1 - THREE.MathUtils.smoothstep(sy, -0.12, 0.04);
    this.U.uNight.value = night;
    const sc = skyColours(sy, night);
    this.skyU.uZen.value.setRGB(...sc.z); this.skyU.uHor.value.setRGB(...sc.h);
    this.skyU.uMoonDir.value.copy(m.dir); this.skyU.uPhase.value = m.phase;
    const fc = acesSRGB(sc.h);
    this.U.uFogCol.value.setRGB(fc[0], fc[1], fc[2]);   // output space: the fog is mixed after tone mapping (three 0.160's Lambert)
    this.U.uSunDir.value.copy(sun);
    const low = THREE.MathUtils.smoothstep(sy, 0.0, 0.35);
    this.U.uSunCol.value.setRGB(1, 0.62 + 0.33 * low, 0.38 + 0.5 * low);
    const moonUp = THREE.MathUtils.smoothstep(m.dir.y, -0.02, 0.1), moonLight = (0.5 - Math.abs(m.phase - 0.5)) * 2;
    const useSun = sy > -0.04, dir = useSun ? sun : m.dir;
    const I = useSun ? 2.4 * THREE.MathUtils.smoothstep(sy, -0.04, 0.2) : 0.22 * moonUp * (0.3 + 0.7 * moonLight);
    const col = useSun ? this.U.uSunCol.value : new THREE.Color(0.62, 0.7, 1.0);
    for (const L of [this.sun, this.sunHz]) { L.color.copy(col); L.intensity = I; }
    const day = 1 - night;
    for (const H of [this.hemi, this.hemiHz]) { H.color.setRGB(0.55 + sc.z[0] * 0.5, 0.6 + sc.z[1] * 0.5, 0.66 + sc.z[2] * 0.45); H.groundColor.setRGB(0.32 * day + 0.03, 0.28 * day + 0.03, 0.22 * day + 0.04); H.intensity = 0.3 + 0.62 * day; }
    const hr = this.date.getHours() + this.date.getMinutes() / 60;
    this.U.uLit.value = night < 0.2 ? 0.06 : hr >= 17 && hr < 23 ? 0.42 : hr >= 23 || hr < 1 ? 0.3 : hr < 5 ? 0.16 : 0.3;
    if (camera) { const gx = 300 - camera.position.x, gz = -300 - camera.position.z, L = Math.hypot(gx, gz) || 1; this.skyU.uGlowDir.value.set(gx / L, gz / L); this.skyU.uGlow.value = 0.3 + 0.25 * Math.exp(-L / 6000); }
    this.U.uTime.value = this.t;
    if (this.o.kit) { this.o.kit.setNight && this.o.kit.setNight(night); if (this.o.kit.UNI) this.o.kit.UNI.uLit.value = this.U.uLit.value; }
  }
  updateShadow(camera) {
    const S = this.shadow, sun = this.sun, dir = this.U.uSunDir.value.y > -0.04 ? this.U.uSunDir.value : this.skyU.uMoonDir.value;
    const p = camera.position, moved = Math.hypot(p.x - S.at.x, p.z - S.at.z), turned = S.sun.angleTo(dir);
    if (moved > 8 || turned > 0.004 || S.want || this.t - S.t > 4) {
      // centre on the camera, snapped to the shadow map's texels (no shimmer as you walk)
      const texel = 2 * CITY.shadowR / sun.shadow.mapSize.x, d = dir.clone().normalize();
      const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), d).normalize(), up = new THREE.Vector3().crossVectors(d, right).normalize();
      const c = new THREE.Vector3(p.x, CITY.datum, p.z), r = Math.round(c.dot(right) / texel) * texel, u = Math.round(c.dot(up) / texel) * texel, f = c.dot(d);
      c.copy(right).multiplyScalar(r).addScaledVector(up, u).addScaledVector(d, f);
      sun.target.position.copy(c); sun.position.copy(c).addScaledVector(d, 700); sun.target.updateMatrixWorld(); sun.updateMatrixWorld();
      this.sunHz.position.copy(sun.position); this.sunHz.target.position.copy(c); this.sunHz.target.updateMatrixWorld();
      S.at.copy(p); S.sun.copy(dir); S.t = this.t; S.want = false; this.shadowNeed = true; this.stats.shadowUpdates = (this.stats.shadowUpdates || 0) + 1;
    }
  }
  // ------------------------------------------------------------------ each frame
  update(dt, camera, info = {}) {
    if (!this.ready) return;
    this.t += dt; this.frame++;
    const F = this.focus, p = camera.position;
    if (F.last) {
      const jump = p.distanceTo(F.last);
      if (jump > 300) F.v.set(0, 0, 0); else if (dt > 0) { const v = new THREE.Vector3().subVectors(p, F.last).divideScalar(dt); v.y = 0; if (v.length() > 70) v.setLength(70); F.v.lerp(v, 1 - Math.exp(-dt * 3)); }   // a hop is not a speed: look-ahead stops at 70 m/s
    }
    F.last = (F.last || new THREE.Vector3()).copy(p);
    camera.getWorldDirection(F.dir);
    this.govern(info.realDt ?? dt);
    if (this.where === 'in') { this.stats.workMs = 0; return; }
    const T = this.travelState;
    this.focusY = T ? CITY.datum : p.y;
    if (T) { F.p.set(T.target[0], CITY.datum, T.target[1]); F.q.copy(F.p); }
    else { F.p.copy(p); F.q.copy(p).addScaledVector(F.v, CITY.lookAhead); }
    if (this.t - F.wantT > 0.2 || F.p.distanceTo(F.wantAt) > 12) { F.wantT = this.t; F.wantAt.copy(F.p); this.computeWants(); }
    const budget = T ? CITY.travelBudgetMs : (info.budgetMs ?? this.o.budgetMs);
    this.stats.workMs = this.runJobs(budget);
    this.stats.workLog.push([this.t, this.stats.workMs]); while (this.stats.workLog.length && this.stats.workLog[0][0] < this.t - 10) this.stats.workLog.shift();
    if (this.t - this.envT > 0.5 || this.envT < 0) { this.envT = this.t; this.updateEnv(camera); }
    this.updateShadow(camera);
    this.split = this.radii ? this.radii.split : CITY.split;
    if (T) this.travelTick(dt);
  }
  render(renderer, camera, o = {}) {
    if (!this.ready || this.where === 'in') return false;
    const hc = this.hzCam, split = this.split;
    camera.updateMatrixWorld();
    hc.fov = camera.fov; hc.aspect = camera.aspect; hc.near = split * 0.998; hc.far = 60000; hc.updateProjectionMatrix();
    camera.matrixWorld.decompose(hc.position, hc.quaternion, hc.scale); hc.updateMatrixWorld(true);
    this.sky.position.copy(hc.position);
    const ac = renderer.autoClear; renderer.autoClear = false;
    if (o.clear !== false) renderer.clear();
    const info = renderer.info, ar = info.autoReset; info.autoReset = true;
    renderer.render(this.hz, hc); this.stats.calls.hz = info.render.calls; this.stats.tris.hz = info.render.triangles;
    renderer.clearDepth();
    const f0 = camera.far; camera.far = split; camera.updateProjectionMatrix();
    const su = renderer.shadowMap.needsUpdate; renderer.shadowMap.needsUpdate = !!this.shadowNeed; this.shadowNeed = false;
    renderer.render(this.main, camera); this.stats.calls.main = info.render.calls; this.stats.tris.main = info.render.triangles;
    renderer.shadowMap.needsUpdate = su;
    if (!o.keepFar) { camera.far = f0; camera.updateProjectionMatrix(); }
    renderer.autoClear = ac; info.autoReset = ar;
    return true;
  }
  // ------------------------------------------------------------------ THE COLLISION: queries
  heightAt(x, z, y) {
    const T0 = CITY.tile, ix = Math.floor(x / T0), iz = Math.floor(z / T0), water = this.R.isWater(x, z);
    let best = null, bestErr = Infinity;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const segs = this.R.tileBridges.get((ix + a) + ',' + (iz + b)); if (!segs) continue;
      for (const { br, i } of segs) {
        const p = br.pts[i], q = br.pts[i + 1]; if (!q) continue;
        const dx = q.x - p.x, dz = q.z - p.z, L2 = dx * dx + dz * dz; if (!L2) continue;
        const t = ((x - p.x) * dx + (z - p.z) * dz) / L2; if (t < 0 || t > 1) continue;
        const lat = Math.abs((x - p.x) * dz - (z - p.z) * dx) / Math.sqrt(L2); if (lat > br.width / 2 + 0.3) continue;
        const h = CITY.datum + p.h + (q.h - p.h) * t;
        if (h - CITY.datum < 0.05) continue;
        if (y !== undefined && y < h - 2.5) continue;   // under the deck
        const err = y === undefined ? -h : Math.abs(y - h);
        if (err < bestErr) { bestErr = err; best = { y: h, kind: 'bridge', water, bridge: br.name }; }
      }
    }
    return best || { y: CITY.datum, kind: water ? 'water' : 'ground', water };
  }
  queryCollision(x, z, r = 0.3, y = CITY.datum, h = 1.7) {
    const out = { hit: false, push: [0, 0], hits: [], unknown: false, page: this.R.inPageZone(x, z) };
    const T0 = CITY.tile, seenS = new Set(), seenW = new Set();
    for (let ix = Math.floor((x - r) / T0); ix <= Math.floor((x + r) / T0); ix++) for (let iz = Math.floor((z - r) / T0); iz <= Math.floor((z + r) / T0); iz++) {
      const C = this.cols.get(ix + ',' + iz); if (!C || !C.ready) { out.unknown = true; continue; }
      const c0 = Math.max(0, Math.floor((x - r - C.x0) / 25)), c1 = Math.min(9, Math.floor((x + r - C.x0) / 25)), r0 = Math.max(0, Math.floor((z - r - C.z0) / 25)), r1 = Math.min(9, Math.floor((z + r - C.z0) / 25));
      for (let rr = r0; rr <= r1; rr++) for (let cc = c0; cc <= c1; cc++) {
        const cell = C.cells.get(rr * 10 + cc); if (!cell) continue;
        for (const si of cell.s) {
          const k = C.key + 's' + si; if (seenS.has(k)) continue; seenS.add(k);
          const s = C.solids[si]; if (y > s.y1 || y + h < s.y0) continue;
          if (x < s.bb[0] - r || x > s.bb[2] + r || z < s.bb[1] - r || z > s.bb[3] + r) continue;
          let bd = Infinity, bx = 0, bz = 0; const P = s.P;
          for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz; let t = L ? ((x - a[0]) * dx + (z - a[1]) * dz) / L : 0; t = clamp(t, 0, 1); const qx = a[0] + t * dx, qz = a[1] + t * dz, d = (qx - x) ** 2 + (qz - z) ** 2; if (d < bd) { bd = d; bx = qx; bz = qz; } }
          const d = Math.sqrt(bd), inside = inPoly(x, z, P);
          if (!inside && d >= r) continue;
          const nx = d > 1e-6 ? (x - bx) / d : 1, nz = d > 1e-6 ? (z - bz) / d : 0;
          const push = inside ? -(d + r) : (r - d);
          out.push[0] += nx * push; out.push[1] += nz * push; out.hit = true; out.hits.push({ kind: s.kind, id: s.id, depth: inside ? d + r : r - d });
        }
        for (const wi of cell.w) {
          const k = C.key + 'w' + wi; if (seenW.has(k)) continue; seenW.add(k);
          const w = C.walls[wi]; if (y > w.y1 || y + h < w.y0) continue;
          const dx = w.bx - w.ax, dz = w.bz - w.az, L = dx * dx + dz * dz; let t = L ? ((x - w.ax) * dx + (z - w.az) * dz) / L : 0; t = clamp(t, 0, 1);
          const qx = w.ax + t * dx, qz = w.az + t * dz, d = Math.hypot(x - qx, z - qz); if (d >= r) continue;
          const nx = d > 1e-6 ? (x - qx) / d : 1, nz = d > 1e-6 ? (z - qz) / d : 0;
          out.push[0] += nx * (r - d); out.push[1] += nz * (r - d); out.hit = true; out.hits.push({ kind: w.kind, depth: r - d });
        }
      }
    }
    // the water itself (a point already past the shore wall, e.g. a teleport): solid at ground level
    if (y < CITY.datum + 1.2 && this.R.isWater(x, z) && this.heightAt(x, z, y + 3).kind !== 'bridge') { out.hit = true; out.water = true; out.hits.push({ kind: 'water', depth: r }); }
    return out;
  }
  moveCircle(x, z, dx, dz, r = 0.3, y = CITY.datum, h = 1.7) {   // slide a circle; returns where it ends
    const L = Math.hypot(dx, dz), n = Math.max(1, Math.ceil(L / (r * 0.8))); let blocked = false;
    for (let i = 0; i < n; i++) {
      const px = x, pz = z; x += dx / n; z += dz / n;
      for (let k = 0; k < 3; k++) {
        const q = this.queryCollision(x, z, r, y, h); if (!q.hit) break;
        if (q.water) { x = px; z = pz; blocked = true; break; }
        x += q.push[0]; z += q.push[1]; blocked = true;
      }
    }
    return { x, z, blocked };
  }
  rayCollision(x, z, dx, dz, maxD = 60, y = CITY.datum, h = 1.5) {   // for cars' sensors: first distance a 0.5 m probe hits something
    const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
    for (let d = 1; d <= maxD; d += 1.5) { const q = this.queryCollision(x + dx * d, z + dz * d, 0.5, y, h); if (q.hit) return d; }
    return Infinity;
  }
  near(x, z, r = 50) {   // lots and places within r (loaded or cached tiles only)
    const out = [], T0 = CITY.tile;
    for (let ix = Math.floor((x - r) / T0); ix <= Math.floor((x + r) / T0); ix++) for (let iz = Math.floor((z - r) / T0); iz <= Math.floor((z + r) / T0); iz++) {
      const L = this.lotCache.get(ix + ',' + iz); if (!L) continue;
      for (const l of L.lots) { const d = Math.hypot(l.c[0] - x, l.c[1] - z); if (d <= r) out.push({ type: 'lot', id: l.id, kind: l.kind, name: l.name || null, c: l.c, d, h: l.h, src: l.src }); }
    }
    for (const p of this.places) { const d = Math.hypot(p.at[0] - x, p.at[1] - z); if (d <= r) out.push({ type: 'place', id: p.id, kind: p.kind, name: p.name, c: p.at, d }); }
    return out.sort((a, b) => a.d - b.d);
  }
  roadsNear(x, z, r = 120) {   // road segments (with their road: id, name, class, width) near a point — for traffic and people
    const T0 = CITY.tile, seen = new Set(), out = [];
    for (let ix = Math.floor((x - r) / T0); ix <= Math.floor((x + r) / T0); ix++) for (let iz = Math.floor((z - r) / T0); iz <= Math.floor((z + r) / T0); iz++)
      for (const s of this.R.roadsNear(ix, iz)) { if (seen.has(s)) continue; seen.add(s); if (segDist2(x, z, s.ax, s.az, s.bx, s.bz) <= r * r) out.push(s); }
    return out;
  }
  inPageZone(x, z) { return this.R.inPageZone(x, z); }
  walkable(x, z, r = 0.4) { const hgt = this.heightAt(x, z); if (hgt.kind === 'water') return false; const q = this.queryCollision(x, z, r, hgt.y, 1.7); return !q.hit && !q.unknown; }
  findWalkable(x, z, maxR = 90, avoidRoads = true) {
    for (const pass of avoidRoads ? [true, false] : [false]) for (let rr = 0; rr <= maxR; rr += 2) {
      const n = Math.max(1, Math.round(rr * Math.PI / 2));
      for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, px = x + Math.cos(a) * rr, pz = z + Math.sin(a) * rr; if (pass && this.R.roadAt(px, pz) >= 2) continue; if (this.walkable(px, pz)) return { x: px, z: pz, y: this.heightAt(px, pz).y, moved: rr }; }
    }
    return null;
  }
  // ------------------------------------------------------------------ THE TRAVEL
  travel(target, o = {}) {   // target: a place ({ at:[x,z] }) or [x, z]; the page shows a card until travelState.done
    const at = Array.isArray(target) ? target : target.at;
    this.travelState = { target: at, place: Array.isArray(target) ? null : target, t: 0, done: false, landed: null, progress: 0, facing: target.facing };
    this.focus.wantT = -1; return this.travelState;
  }
  travelProgress() {
    const S = this.travelState; if (!S) return 1;
    const [x, z] = S.target; let need = 0, have = 0;
    for (const T of this.tiles.values()) { const d = aabbDist(x, z, T.bb); if (d < 220 && T.want === LV.NEAR) { need++; if (T.have === LV.NEAR) have++; } else if (d < 700 && T.want >= LV.MID) { need++; if (T.have >= LV.MID) have++; } }
    for (const C of this.cols.values()) if (aabbDist(x, z, [C.x0, C.z0, C.x0 + CITY.tile, C.z0 + CITY.tile]) < 260) { need++; if (C.ready) have++; }
    for (const S2 of this.supers.values()) if (S2.want && S2.d < 1500) { need++; if (S2.have) have++; }
    return need ? have / need : 0;
  }
  travelTick(dt) {
    const S = this.travelState; S.t += dt; S.progress = this.travelProgress();
    if (S.progress >= 1 && !S.landed && S.t > 0.25) {
      const p = this.findWalkable(S.target[0], S.target[1], 250);
      S.landed = p || { x: S.target[0], z: S.target[1], y: CITY.datum, moved: 0, failed: true };
      S.done = true;
    }
  }
  travelEnd() { const S = this.travelState; this.travelState = null; this.focus.last = null; this.focus.wantT = -1; return S; }
  // ------------------------------------------------------------------ hooks for traffic, people, sound…
  onTileLoad(fn) { this.listeners.load.push(fn); return () => { this.listeners.load = this.listeners.load.filter(f => f !== fn); }; }
  onTileUnload(fn) { this.listeners.unload.push(fn); return () => { this.listeners.unload = this.listeners.unload.filter(f => f !== fn); }; }
  emit(kind, e) { for (const f of this.listeners[kind]) { try { f(e); } catch (err) { console.error('city engine listener', err); } } }
  // ------------------------------------------------------------------ readouts and the determinism check
  readout() {
    let near = 0, mid = 0, far = 0, hzDone = 0, cols = 0;
    for (const T of this.tiles.values()) { if (T.have === LV.NEAR) near++; else if (T.have === LV.MID) mid++; }
    for (const S of this.supers.values()) if (S.have) far++;
    for (const H of this.hzBlocks.values()) if (H.done) hzDone++;
    for (const C of this.cols.values()) if (C.ready) cols++;
    const work = this.stats.workLog.reduce((m, w) => Math.max(m, w[1]), 0);
    return { near, mid, far, horizon: hzDone + '/' + (this._hzAll ? this._hzAll.length : '?'), collision: cols, queue: this.jobs.length, memMB: +this.memMB().toFixed(1), workMs: +this.stats.workMs.toFixed(2), worstWork10s: +work.toFixed(2),
      tris: this.stats.tris.main + this.stats.tris.hz, calls: this.stats.calls.main + this.stats.calls.hz, scale: this.gov.scale, split: Math.round(this.split), radii: this.radii, thrash: this.stats.thrash, lotCache: this.lotCache.size };
  }
  tileHash(ix, iz, level = LV.NEAR) {   // geometry of one tile, built fresh twice must hash the same
    this.lotCache.delete(ix + ',' + iz);
    const T = { key: ix + ',' + iz, ix, iz, bb: [ix * CITY.tile, iz * CITY.tile, ix * CITY.tile + CITY.tile, iz * CITY.tile + CITY.tile], blank: true };
    const g = this.buildTile(T, level); let r; do { r = g.next(); } while (!r.done);
    const geo = r.value.geo; let h = 2166136261 >>> 0;
    if (geo) { const a = new Uint8Array(geo.attributes.position.array.buffer); for (let i = 0; i < a.length; i++) h = Math.imul(h ^ a[i], 16777619) >>> 0; geo.dispose(); }
    return { hash: h.toString(16), tris: r.value.tris, lots: r.value.lots.lots.length };
  }
  dispose() {
    for (const T of [...this.tiles.values()]) this.unloadTile(T);
    for (const S of [...this.supers.values()]) this.unloadSuper(S);
    for (const H of this.hzBlocks.values()) if (H.mesh) this.disposeMeshes({ mesh: H.mesh });
    this.cols.clear(); this.lotCache.clear(); this.jobs.length = 0;
  }
}
export { LV, MapRaster, StandInLots, GeoWriter, ColTile, inPoly, centroidOf, bboxOf, areaOf };
