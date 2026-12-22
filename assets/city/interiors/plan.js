/* THE BUILDING INSIDES: THE PLAN  (assets/city/interiors/plan.js)
   What the building kit (assets/city/segments.js) actually built, read back from its own geometry, and the rules that turn a
   section's lot into an interior programme. No drawing here: the room kit is in build.js, the interior types in types.js.

   FRAMES. Everything is in the BUILDING frame of the kit: x 0..W along the front, z 0..D back, the front on z = 0 facing -z,
   y up from the building's ground. A lot's world position is the kit's: world = (at.x + cos(rot)·x + sin(rot)·z,
   at.z − sin(rot)·x + cos(rot)·z), i.e. an Object3D at (at.x, ground, at.z) with rotation.y = rot.

   THE OUTLINE of a storey is the face line of its tier (the footprint inset by the tier's setback), with the corner pieces'
   chamfers (2 m) and rounds (3 m, six facets) cut in: the polygon runs front → west → back → east, i.e.
   (W,0) → (0,0) → (0,D) → (W,D) (clockwise in x,z), so the INWARD normal of an edge running (ex, ez) is (ez, −ex).

   THE OPENINGS of a storey are read from the kit's own geometry: every glass pane (its window id, its kind) and every door
   leaf (the atlas's door decal) of every placement on that storey, transformed into the building frame and matched to the
   outline edge they sit in. Each gets t0..t1 along that edge (metres from the edge's start), y0..y1 above the storey's
   floor, and its depth behind the face line. A DOOR is a door decal, or a glass pane of the shop/door kind that reaches the
   floor and is at most 2.7 m wide; a GLASS WALL is such a pane wider than that (a lobby's glazing): its door is DERIVED, a
   pair of leaves in the middle of the pane (said so in the data: `derived: true`). Everything else is a window. */
import * as KIT from '../segments.js';

export const BAY = 6, GH = 5, UH = 4, WALL_T = 0.3, PART_T = 0.15;
export const VERSION = 1;

/* ------------------------------------------------------------------------------------------------ small things */
export function rng(seed) { let a = (seed >>> 0) || 1; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function hashStr(s) { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export const seedOf = (...parts) => hashStr(parts.join('|'));
export const r2 = v => Math.round(v * 100) / 100;
export const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
export const pick = (r, a) => a[Math.floor(r() * a.length) % a.length];
export function wpick(r, pairs) { let s = 0; for (const [, w] of pairs) s += w; let x = r() * s; for (const [v, w] of pairs) { x -= w; if (x <= 0) return v; } return pairs[pairs.length - 1][0]; }

/* polygons in (x, z) */
export function polyArea(P) { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; }
export function inPoly(P, x, z) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, zi] = P[i], [xj, zj] = P[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; }
// clip a polygon by the half-plane on the inside of edge a→b of a polygon wound like the outline (inside = (ez, −ex) side)
function clipHalf(P, a, b, sgn) {
  const out = [], ex = b[0] - a[0], ez = b[1] - a[1], side = p => sgn * ((p[0] - a[0]) * ez - (p[1] - a[1]) * ex);
  for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], sp = side(p), sq = side(q);
    if (sp >= -1e-9) out.push(p);
    if ((sp >= -1e-9) !== (sq >= -1e-9)) { const t = sp / (sp - sq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }
  return out;
}
// convex clip: P ∩ C (C convex, either winding)
export function clipConvex(P, C) { const sgn = polyArea(C) < 0 ? 1 : -1; let R = P; for (let i = 0; i < C.length && R.length; i++) R = clipHalf(R, C[i], C[(i + 1) % C.length], sgn); return dedupe(R); }
function dedupe(P) { const o = []; for (const p of P) { const q = o[o.length - 1]; if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-4) o.push(p); } if (o.length > 1 && Math.hypot(o[0][0] - o[o.length - 1][0], o[0][1] - o[o.length - 1][1]) < 1e-4) o.pop(); return o; }
// inset a convex polygon by d (inward), any winding
export function insetConvex(P, d) {
  const sgn = polyArea(P) < 0 ? 1 : -1, n = P.length, L = [];
  for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], ex = b[0] - a[0], ez = b[1] - a[1], l = Math.hypot(ex, ez); const nx = sgn * ez / l, nz = -sgn * ex / l; L.push([a[0] + nx * d, a[1] + nz * d, ex / l, ez / l]); }
  const out = [];
  for (let i = 0; i < n; i++) { const A = L[(i + n - 1) % n], B = L[i]; const den = A[2] * B[3] - A[3] * B[2];
    if (Math.abs(den) < 1e-9) { out.push([B[0], B[1]]); continue; }
    const t = ((B[0] - A[0]) * B[3] - (B[1] - A[1]) * B[2]) / den; out.push([A[0] + A[2] * t, A[1] + A[3] * t]); }
  return out;
}
export const rectPoly = (x0, z0, x1, z1) => [[x1, z0], [x0, z0], [x0, z1], [x1, z1]];   // the outline's winding

/* ------------------------------------------------------------------------------------------------ the kit's pieces, read back */
const PIECE = new Map();
let DOOR_CELL = -1;
// every opening of a piece in its own frame: { kind ('glass' | 'leaf'), gkind (the glass shader's kind), verts: [[x,y,z]…], n: [nx,ny,nz] }
export function pieceOpenings(id, param) {
  const key = param && param.length ? id + ':' + param.join(',') : id;
  let r = PIECE.get(key); if (r) return r;
  if (DOOR_CELL < 0) DOOR_CELL = 64 + KIT.cellIndex('door');
  const g = KIT.segmentGeometry(id, ...(param || [])); r = [];
  const W = new Map();
  for (let t = 0; t < g.gi.length; t++) { const v = g.gi[t], wid = g.gw[v * 4 + 2]; let w = W.get(wid);
    if (!w) W.set(wid, w = { kind: 'glass', gkind: g.gw[v * 4 + 3], verts: [], n: [g.gn[v * 3], g.gn[v * 3 + 1], g.gn[v * 3 + 2]], seen: new Set() });
    if (!w.seen.has(v)) { w.seen.add(v); w.verts.push([g.gp[v * 3], g.gp[v * 3 + 1], g.gp[v * 3 + 2]]); } }
  for (const w of W.values()) { delete w.seen; if (Math.abs(w.n[1]) < 0.5) r.push(w); }
  // door leaves: triangles of the door decal, clustered by plane and by overlap along it
  const leaves = [];
  for (let t = 0; t < g.i.length; t += 3) {
    const a = g.i[t]; if (g.m[a * 3] !== DOOR_CELL) continue;
    const n = [g.n[a * 3], g.n[a * 3 + 1], g.n[a * 3 + 2]]; if (Math.abs(n[1]) > 0.5) continue;
    const vs = [0, 1, 2].map(k => { const v = g.i[t + k]; return [g.p[v * 3], g.p[v * 3 + 1], g.p[v * 3 + 2]]; });
    const tx = -n[2], tz = n[0], off = vs[0][0] * n[0] + vs[0][2] * n[2];
    const s0 = Math.min(...vs.map(p => p[0] * tx + p[2] * tz)), s1 = Math.max(...vs.map(p => p[0] * tx + p[2] * tz));
    let L = leaves.find(l => Math.abs(l.off - off) < 0.02 && l.n[0] * n[0] + l.n[2] * n[2] > 0.98 && s0 < l.s1 + 0.01 && s1 > l.s0 - 0.01);
    if (!L) leaves.push(L = { kind: 'leaf', gkind: -1, verts: [], n, off, s0, s1 });
    L.verts.push(...vs); L.s0 = Math.min(L.s0, s0); L.s1 = Math.max(L.s1, s1);
  }
  for (const l of leaves) { delete l.off; delete l.s0; delete l.s1; r.push(l); }
  PIECE.set(key, r); return r;
}

/* a corner piece's face path in its own frame (the kit's cornerLegs) */
function cornerPath(type) {
  if (type === 'chamfer') return [[0, 0], [4, 0], [6, -2], [6, -6]];
  if (type === 'round') { const P = [[0, 0], [3, 0]]; for (let k = 1; k < 6; k++) { const a = Math.PI / 2 - k / 6 * Math.PI / 2; P.push([3 + 3 * Math.cos(a), -3 + 3 * Math.sin(a)]); } P.push([6, -3], [6, -6]); return P; }
  return [[0, 0], [6, 0], [6, -6]];
}
const toB = (p, px, pz) => [p.o[0] + p.a[0] * px - p.a[1] * pz, p.o[2] + p.a[1] * px + p.a[0] * pz];

/* ------------------------------------------------------------------------------------------------ ANALYSE A BUILDING
   analyse(spec) → { plan, W, D, storeys, whole, style, tiers, storey(s) } where storey(s) (cached) gives
   { s, y0, h, tier, inset, outline (face line), inner (inset by the wall), edges: [{ a, b, face, len, n (inward) }],
     openings: [...], bays: [{ face, bay, id, role, tags, x0, z0, x1, z1 (its face line), openings: [indices] }] } */
export function analyse(spec) {
  const plan = KIT.planBuilding(spec), [W, D] = plan.footprint, info = plan.info;
  const A = { spec, plan, W, D, info, whole: !!info.piece, style: info.style || null, storeys: info.storeys || 1, cache: new Map() };
  if (A.whole) return A;
  // storeys → tiers
  A.tierOf = []; let s = 0;
  info.tiers.forEach(([n, inset], ti) => { const bw = Math.round((W - 2 * inset * BAY) / BAY), bd = Math.round((D - 2 * inset * BAY) / BAY); for (let k = 0; k < n; k++) A.tierOf.push(bw >= 2 && bd >= 2 ? { ti, inset } : A.tierOf[A.tierOf.length - 1] || { ti, inset: 0 }); s += n; });
  A.storey = k => { if (!A.cache.has(k)) A.cache.set(k, storeyOf(A, k)); return A.cache.get(k); };
  return A;
}
export const storeyY = s => s === 0 ? 0 : GH + UH * (s - 1);
export const storeyH = s => s === 0 ? GH : UH;

function storeyOf(A, s) {
  const y0 = storeyY(s), H = storeyH(s), T = A.tierOf[s] || { ti: 0, inset: 0 }, ix = T.inset * BAY;
  const rows = s === 0 ? ['ground', 'corner-ground'] : ['upper', 'corner-upper'];
  const P = A.plan.placements.filter(p => Math.abs(p.o[1] - y0) < 1e-3 && rows.includes((KIT.segment(p.id) || {}).row));
  // the outline: the tier's rectangle, its corners cut where a corner piece is
  const corners = [[A.W - ix, ix], [ix, ix], [ix, A.D - ix], [A.W - ix, A.D - ix]].map(c => [c]);
  for (const p of P) { const seg = KIT.segment(p.id); if (!seg.row.startsWith('corner')) continue;
    const path = cornerPath(seg.corner).map(([px, pz]) => toB(p, px, pz)), cp = toB(p, 6, 0);
    let best = 0, bd = 1e9; corners.forEach((c, i) => { const d = Math.hypot(c[0][0] - cp[0], c[0][1] - cp[1]); if (d < bd) { bd = d; best = i; } });
    if (bd < 0.05 && path.length > 3) corners[best] = path.slice(1, -1); }
  const outline = dedupe(corners.flat().map(p => [r2(p[0] * 100) / 100, r2(p[1] * 100) / 100]));
  // edges with the face they belong to (cut edges belong to the corner: face 'c<k>')
  const faceOfDir = (ex, ez) => Math.abs(ez) < 1e-6 ? (ex < 0 ? 0 : 2) : Math.abs(ex) < 1e-6 ? (ez > 0 ? 1 : 3) : -1;
  const edges = outline.map((a, i) => { const b = outline[(i + 1) % outline.length], ex = b[0] - a[0], ez = b[1] - a[1], len = Math.hypot(ex, ez);
    const f = faceOfDir(ex / len, ez / len); return { a, b, len, d: [ex / len, ez / len], n: [ez / len, -ex / len], face: f >= 0 ? f : 'cut' }; });
  // openings
  const openings = [];
  for (const p of P) {
    const seg = KIT.segment(p.id), list = pieceOpenings(p.id, p.param);
    for (const o of list) {
      const vb = o.verts.map(([px, py, pz]) => { const [bx, bz] = toB(p, px, pz); return [bx, py, bz]; });
      const nb = [p.a[0] * o.n[0] - p.a[1] * o.n[2], p.a[1] * o.n[0] + p.a[0] * o.n[2]];        // outward
      // the outline edge it sits in: parallel, nearest plane, overlapping
      let best = -1, bd = 1e9, cx = 0, cz = 0; for (const v of vb) { cx += v[0]; cz += v[2]; } cx /= vb.length; cz /= vb.length;
      edges.forEach((e, i) => { if (-(e.n[0] * nb[0] + e.n[1] * nb[1]) < 0.95) return;
        const dist = (cx - e.a[0]) * e.n[0] + (cz - e.a[1]) * e.n[1], along = (cx - e.a[0]) * e.d[0] + (cz - e.a[1]) * e.d[1];
        if (along < -0.2 || along > e.len + 0.2 || dist < -1.2 || dist > 3.2) return;
        if (Math.abs(dist) < bd) { bd = Math.abs(dist); best = i; } });
      if (best < 0) continue;
      const e = edges[best]; let t0 = 1e9, t1 = -1e9, y_0 = 1e9, y_1 = -1e9, dep = 0;
      for (const v of vb) { const t = (v[0] - e.a[0]) * e.d[0] + (v[2] - e.a[1]) * e.d[1]; t0 = Math.min(t0, t); t1 = Math.max(t1, t); y_0 = Math.min(y_0, v[1]); y_1 = Math.max(y_1, v[1]); dep += (v[0] - e.a[0]) * e.n[0] + (v[2] - e.a[1]) * e.n[1]; }
      dep /= vb.length;
      if (t1 - t0 < 0.25 || y_1 - y_0 < 0.25) continue;
      openings.push({ edge: best, t0: r2(Math.max(0, t0)), t1: r2(Math.min(e.len, t1)), y0: r2(y_0), y1: r2(y_1), depth: r2(dep), src: o.kind, gkind: o.gkind, piece: p.id, role: seg.role, fk: p.fk ?? -1 });
    }
  }
  // which openings are doors
  classify(openings, s);
  // bays: the storey's straight pieces on each face (corner pieces count as the last bay of their face)
  const bays = [];
  for (const p of P) { const seg = KIT.segment(p.id), k = p.fk; if (k === undefined || k < 0) continue;
    const t = KIT.STYLES[seg.style]?.pieces[seg.row.replace('corner-', '')]?.find(q => q.id === p.id);
    const [x0, z0] = toB(p, 0, 0), [x1, z1] = toB(p, 6, 0);
    bays.push({ face: k, bay: Math.round((p.du || 0) / BAY), id: p.id, role: seg.role, corner: seg.row.startsWith('corner') ? seg.corner : null, tags: t ? t.tags : [], x0: r2(x0), z0: r2(z0), x1: r2(x1), z1: r2(z1) }); }
  bays.sort((a, b) => a.face - b.face || a.bay - b.bay);
  const inner = insetConvex(outline, WALL_T);
  return { s, y0, h: H, tier: T.ti, inset: ix, outline, inner, edges, openings, bays };
}

function classify(O, s) {
  for (const o of O) {
    const w = o.t1 - o.t0, h = o.y1 - o.y0;
    o.door = false; o.kind = 'window';
    if (s > 0) continue;                                                       // upper storeys: windows only (balcony doors stay shut)
    if (o.src === 'leaf') { o.door = true; o.kind = 'door'; o.leaf = { t0: o.t0, t1: o.t1, y0: o.y0, y1: o.y1 }; continue; }
    if (o.gkind === 2 && o.y0 < 0.2) {
      if (w <= 2.7 && o.y0 < 0.06) { o.door = true; o.kind = 'glass-door'; o.leaf = { t0: o.t0, t1: o.t1, y0: o.y0 < 0.06 ? o.y0 : 0, y1: h > 3.0 ? r2(o.y1 - 0.7) : o.y1 }; }
      else { o.kind = 'glass-wall'; o.door = true; o.derived = true; const c = (o.t0 + o.t1) / 2, dw = Math.min(2.0, w - 0.6); o.leaf = { t0: r2(c - dw / 2), t1: r2(c + dw / 2), y0: 0, y1: r2(Math.min(2.6, o.y1 - 0.2)) }; }
    }
  }
  // an entrance piece whose only way in is raised (the civic stair): its lowest door-sized shop glass is the door
  const byPiece = new Map(); for (const o of O) { if (o.role !== 'entrance') continue; const k = o.piece + ':' + o.edge + ':' + Math.floor((o.t0 + o.t1) / 12); if (!byPiece.has(k)) byPiece.set(k, []); byPiece.get(k).push(o); }
  for (const L of byPiece.values()) { if (L.some(o => o.door)) continue; const c = L.filter(o => o.gkind === 2 && o.t1 - o.t0 <= 2.2 && o.y1 - o.y0 >= 2.0).sort((a, b) => a.y0 - b.y0)[0];
    if (c) { c.door = true; c.kind = 'glass-door'; c.leaf = { t0: c.t0, t1: c.t1, y0: c.y0, y1: c.y1 }; } }
}

/* ------------------------------------------------------------------------------------------------ THE INTERIOR TYPES (meta)
   Each type: the signs kit's interior codes it takes, its minimum bays, what it is. The generators are in types.js. */
export const TYPES = {
  restaurant:      { label: 'Restaurant', minBays: 2, ground: true },
  diner:           { label: 'Diner', minBays: 1, ground: true },
  cafe:            { label: 'Café', minBays: 1, ground: true },
  bar:             { label: 'Bar', minBays: 1, ground: true },
  counter:         { label: 'Pizzeria / deli counter', minBays: 1, ground: true },
  grocery:         { label: 'Bodega / grocery', minBays: 1, ground: true },
  bookshop:        { label: 'Bookshop', minBays: 1, ground: true },
  clothes:         { label: 'Clothes shop', minBays: 1, ground: true },
  records:         { label: 'Record shop', minBays: 1, ground: true },
  pharmacy:        { label: 'Pharmacy', minBays: 1, ground: true },
  hardware:        { label: 'Hardware', minBays: 1, ground: true },
  florist:         { label: 'Florist', minBays: 1, ground: true },
  bakery:          { label: 'Bakery', minBays: 1, ground: true },
  laundromat:      { label: 'Laundromat', minBays: 1, ground: true },
  salon:           { label: 'Salon / barber', minBays: 1, ground: true },
  shop:            { label: 'Shop (shelves and cases)', minBays: 1, ground: true },
  bank:            { label: 'Bank hall', minBays: 2, ground: true },
  'office-suite':  { label: 'Street office', minBays: 1, ground: true },
  'box-office':    { label: 'Box office and souvenir shop', minBays: 1, ground: true },
  'theatre-foyer': { label: 'Theatre foyer', minBays: 1, ground: true },
  'hotel-lobby':   { label: 'Hotel lobby', minBays: 1, ground: true },
  'office-lobby':  { label: 'Office lobby', minBays: 1, ground: true },
  'apartment-lobby': { label: 'Apartment lobby and stair', minBays: 1, ground: true },
  'brownstone':    { label: 'Brownstone parlour floor', minBays: 1, ground: true },
  loft:            { label: 'Loft / studio / gallery', minBays: 1, ground: true },
  garage:          { label: 'Parking garage level', minBays: 2, ground: true },
  'office-floor':  { label: 'Office floor', upper: true },
  'apartment-floor': { label: 'Apartment floor', upper: true },
  'hotel-floor':   { label: 'Hotel floor', upper: true },
  apartment:       { label: 'Apartment (studio, one-bed, family)', upper: true },
};
// the signs kit's interior codes (assets/city/signs/kinds.js) → ours, with per-kind exceptions
const FROM_SIGNS = { counter: 'counter', diner: 'diner', grocery: 'grocery', bakery: 'bakery', icecream: 'bakery', cafe: 'cafe', dining: 'restaurant', bar: 'bar',
  shelves: 'shop', rails: 'clothes', books: 'bookshop', lobby: 'hotel-lobby', pharmacy: 'pharmacy', bins: 'records', cases: 'shop', hardware: 'hardware',
  florist: 'florist', laundry: 'laundromat', office: 'office-suite', gallery: 'loft', showroom: 'shop', salon: 'salon', gym: 'loft', garage: 'garage', warehouse: 'loft' };
const KIND_TYPE = { bank: 'bank', tickets: 'box-office', souvenir: 'box-office', playhouse: 'theatre-foyer', wine: 'grocery', liquor: 'grocery', newsstand: 'shop',
  shoerepair: 'shop', butcher: 'counter', cheese: 'counter', supermarket: 'grocery', records: 'records', hotel: 'hotel-lobby' };
export function typeForKind(kind, interior) { return KIND_TYPE[kind] || FROM_SIGNS[interior] || 'shop'; }

/* opening hours: the signs kit's days ([7] of [open, close] or null, 0 = Sunday) as 12-hour text (the same wording as its hoursLines) */
const DAYN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export function fmt12(h) { h = ((h % 24) + 24) % 24; let H = Math.floor(h), M = Math.round((h - H) * 60); if (M === 60) { H = (H + 1) % 24; M = 0; } const ap = H < 12 ? 'am' : 'pm', h12 = H % 12 === 0 ? 12 : H % 12; return M ? `${h12}:${String(M).padStart(2, '0')} ${ap}` : `${h12} ${ap}`; }
export function hoursText(days) {
  if (!days) return ''; if (days.every(d => d && d[0] === 0 && d[1] === 24)) return 'Open 24 hours';
  const key = d => d ? `${fmt12(d[0])} – ${d[1] >= 24 && d[1] % 24 === 0 ? (d[1] === 24 && d[0] === 0 ? '12 am' : 'midnight') : fmt12(d[1])}` : 'Closed';
  const groups = []; for (const d of [1, 2, 3, 4, 5, 6, 0]) { const k = key(days[d]), g = groups[groups.length - 1]; if (g && g.k === k) g.to = d; else groups.push({ k, from: d, to: d }); }
  return groups.map(g => `${DAYN[g.from]}${g.to !== g.from ? '–' + DAYN[g.to] : ''} ${g.k}`).join('; ');
}

/* the styles' eras (furniture and finishes follow them) */
export const ERA = { tenement: 'tenement', brownstone: 'victorian', castiron: 'loft', prewar: 'prewar', deco: 'deco', glass: 'modern', theatre: 'deco',
  medrev: 'florida', modern: 'midcentury', strip: 'midcentury', condo: 'modern', civic: 'prewar', industrial: 'loft' };

/* ------------------------------------------------------------------------------------------------ THE ASSIGNMENT
   assignLot(lot, env) → the lot's programme (data, no geometry): its ground units and their businesses and doors, what is
   upstairs and how it is reached. env: { map (city-map.json), signs (the signs kit module, for makeBusiness), names (Map
   district → Set), lastKind (Map street|side → kind), section }. Deterministic for the same lots in the same order. */
export function assignLot(lot, env) {
  const b = lot.building;
  const out = { use: lot.use };
  if (!b) { out.enter = false; out.why = lot.landmark ? 'landmark (the landmarks kit draws it; no kit building)' : 'open lot'; return out; }
  const spec = b.spec;
  if (spec.piece) { out.enter = false; out.why = 'a whole piece (' + spec.piece + '): its openings are not on the bay grid'; return out; }
  const A = analyse(spec), G = A.storey(0), r = rng(seedOf('interiors', lot.id, spec.seed));
  const zone = lot.zone || blockZone(env, lot) || 'downtown-midrise', did = districtOf(env, lot);
  out.style = A.style; out.storeys = A.storeys; out.W = A.W; out.D = A.D; out.zone = zone;
  const w = Math.round(A.W / BAY), d = Math.round(A.D / BAY), faces = spec.faces || ['street', 'side', 'back', 'side'];
  // the ground's cells: owner per 6 m cell (−1 free)
  const own = new Int16Array(w * d).fill(-1), cellOfBay = (f, i) => f === 0 ? [w - 1 - i, 0] : f === 1 ? [0, i] : f === 2 ? [i, d - 1] : [w - 1, d - 1 - i];
  // frontage: the bays of the street and side faces, in order; each with its doors
  const doorsOf = bay => G.openings.filter(o => o.door && inBay(G, o, bay));
  const front = [];
  for (let f = 0; f < 4; f++) { if (faces[f] !== 'street' && faces[f] !== 'side') continue;
    const L = G.bays.filter(x => x.face === f); for (const x of L) front.push({ ...x, doors: doorsOf(x), cell: cellOfBay(f, x.bay), street: faces[f] === 'street' }); }
  const units = [];
  const use = lot.use, era = ERA[A.style] || 'prewar', tall = A.storeys >= 7;
  const upFam = upperFamily(use, A, r);
  // 1. the building's own entrance: the street front's entrance bays (or the theatre's door bank)
  const isEntry = x => x.role === 'entrance' && x.doors.length && x.street;
  let entry = front.filter(isEntry);
  if (use === 'theatre-front') entry = front.filter(x => x.id.includes('/ground/doors') && x.street);
  const lobbyType = use === 'theatre-front' ? 'theatre-foyer' : use === 'townhouse' && A.style === 'brownstone' ? 'brownstone'
    : use === 'hotel' ? 'hotel-lobby' : use === 'garage' ? 'garage' : use === 'office' || (use === 'mixed' && upFam === 'office') || use === 'civic' ? 'office-lobby'
    : use === 'warehouse' ? 'loft' : 'apartment-lobby';
  // group consecutive entry bays on one face into one lobby
  if (entry.length) {
    const f0 = entry[0].face, grp = entry.filter(x => x.face === f0);
    // a big building's lobby takes the bays either side of its door too (their glass becomes the lobby's windows)
    const wide = (lobbyType === 'hotel-lobby' || lobbyType === 'office-lobby') && w >= 5 ? (w >= 7 ? 2 : 1) : 0;
    if (wide && use !== 'theatre-front') { const lo = Math.min(...grp.map(x => x.bay)) - wide, hi = Math.max(...grp.map(x => x.bay)) + wide;
      for (const x of front) if (x.face === f0 && x.bay >= lo && x.bay <= hi && !grp.includes(x) && !x.corner) grp.push(x); grp.sort((a, b) => a.bay - b.bay); }
    units.push(mkUnit('lobby', lobbyType, grp, r));
  }
  // 2. the shop bays: runs of consecutive door-bearing (or glazed) bays, cut into units of a seeded size
  const taken = new Set(units.flatMap(u => u.bays.map(x => x.face + ':' + x.bay)));
  for (let f = 0; f < 4; f++) {
    const L = front.filter(x => x.face === f && !taken.has(x.face + ':' + x.bay));
    let run = [];
    const flush = () => { if (run.length) cutRun(run); run = []; };
    for (const x of L) {
      const ok = (x.role === 'shopfront' || x.role === 'arcade' || x.role === 'entrance') && (x.doors.length || G.openings.some(o => inBay(G, o, x) && o.y1 - o.y0 > 1.5));
      if (!ok) { flush(); continue; }
      if (run.length && x.bay !== run[run.length - 1].bay + 1) flush();
      run.push(x);
    }
    flush();
  }
  function cutRun(run) {
    let i = 0;
    while (i < run.length) {
      const left = run.length - i;
      let n = use === 'restaurant' && units.filter(u => u.role === 'biz').length === 0 ? Math.min(left, 2 + (r() < 0.4 ? 1 : 0))
        : use === 'shop' && left >= 3 && r() < 0.25 ? 3 : left >= 2 && r() < (zone === 'downtown-tower' ? 0.55 : 0.35) ? 2 : 1;
      n = Math.min(n, left);
      let seg = run.slice(i, i + n);
      // a unit must have a door: take the next bay in, or give the bays to the unit before
      while (!seg.some(x => x.doors.length) && i + seg.length < run.length) seg = run.slice(i, i + seg.length + 1);
      if (!seg.some(x => x.doors.length)) { const prev = units[units.length - 1]; if (prev && prev.role === 'biz' && prev.bays[prev.bays.length - 1].face === seg[0].face) prev.bays.push(...seg); i += seg.length; continue; }
      units.push(mkUnit('biz', null, seg, r)); i += seg.length;
    }
  }
  // 3. depth: each unit takes cells from its face inward; the lobby to the back (its core behind), the businesses to 3 cells
  //    (keeping a strip at the back for the stores, the bins and the stair), first come first served
  const maxDepth = u => u.role === 'lobby' ? Math.max(1, Math.min(u.face % 2 === 0 ? d : w, lobbyType === 'garage' ? 99 : lobbyType === 'hotel-lobby' ? 4 : lobbyType === 'office-lobby' ? 3 : u.face % 2 === 0 ? d - (d >= 4 ? 1 : 0) : w - 1))
    : Math.max(1, Math.min((u.face % 2 === 0 ? d : w) - (((u.face % 2 === 0 ? d : w)) >= 4 ? 1 : 0), 3 + (r() < 0.3 ? 1 : 0)));
  units.forEach((u, ui) => {
    const cols = [...new Set(u.bays.map(x => x.cell.join(',')))].map(s => s.split(',').map(Number));
    const md = maxDepth(u), inward = [[0, 1], [1, 0], [0, -1], [-1, 0]][u.face];
    let depth = 0;
    for (let k = 0; k < md; k++) {
      const cells = cols.map(([cx, cz]) => [cx + inward[0] * k, cz + inward[1] * k]);
      if (cells.some(([cx, cz]) => cx < 0 || cz < 0 || cx >= w || cz >= d || own[cz * w + cx] >= 0)) break;
      for (const [cx, cz] of cells) own[cz * w + cx] = ui; depth++;
    }
    u.depthCells = depth;
    const xs = [], zs = []; for (let k = 0; k < own.length; k++) if (own[k] === ui) { xs.push(k % w); zs.push(Math.floor(k / w)); }
    u.cells = xs.length ? [Math.min(...xs), Math.min(...zs), Math.max(...xs) + 1, Math.max(...zs) + 1] : null;
  });
  // 4. businesses: kinds from the signs kit's generator (so the sign over the door is the room behind it), sized to the unit
  const names = env.names, last = env.lastKind;
  if (!names.has(did.id)) names.set(did.id, new Set());
  units.forEach((u, ui) => {
    u.seed = seedOf('unit', lot.id, ui, spec.seed) >>> 0;
    if (u.role === 'lobby') { u.type = u.lobbyType; return; }
    const street = streetName(env, lot, A, u), nb = u.bays.length, kinds = allowedKinds(env, zone, nb, use, ui, units);
    const key = street + '|' + u.face, avoid = [last.get(key)].filter(Boolean);
    let biz = null;
    if (env.signs && kinds.length) biz = env.signs.makeBusiness(seedOf(1, lot.id, ui, ''), zone, { kinds }, { names: names.get(did.id), avoid, street, places: [did.name, street] });
    if (biz) { last.set(key, biz.kind); u.biz = { k: biz.kind, n: biz.name, l: biz.label, h: biz.days, ht: biz.hoursText, sc: biz.schemeKey }; u.type = typeForKind(biz.kind, biz.interior); u.street = street; }
    else { u.type = 'shop'; }
    if ((TYPES[u.type]?.minBays || 1) > nb) u.type = 'shop';
  });
  // 5. the doors: every door of the storey with the unit it opens into (none: a closed service door)
  const doors = [];
  G.openings.forEach((o, i) => { if (!o.door) return;
    const bay = G.bays.find(x => inBay(G, o, x)); const ui = units.findIndex(u => u.bays.some(x => bay && x.face === bay.face && x.bay === bay.bay));
    const e = G.edges[o.edge], L = o.leaf;
    const p0 = [e.a[0] + e.d[0] * L.t0, e.a[1] + e.d[1] * L.t0], p1 = [e.a[0] + e.d[0] * L.t1, e.a[1] + e.d[1] * L.t1];
    const dep = o.depth;
    doors.push({ id: 'd' + doors.length, o: i, unit: ui, face: bay ? bay.face : -1, bay: bay ? bay.bay : -1, kind: o.kind, derived: !!o.derived,
      x0: r2(p0[0] + e.n[0] * dep), z0: r2(p0[1] + e.n[1] * dep), x1: r2(p1[0] + e.n[0] * dep), z1: r2(p1[1] + e.n[1] * dep), y0: L.y0, y1: L.y1, depth: dep,
      service: ui < 0 });
  });
  out.units = units.map((u, ui) => ({ id: 'u' + ui, role: u.role, type: u.type, face: u.face, bays: u.bays.map(x => x.bay), cells: u.cells, seed: u.seed,
    doors: doors.filter(dd => dd.unit === ui).map(dd => dd.id), biz: u.biz || null, street: u.street || null, floor: r2(Math.min(...doors.filter(dd => dd.unit === ui).map(dd => dd.y0).concat([9])) === 9 ? 0 : Math.min(...doors.filter(dd => dd.unit === ui).map(dd => dd.y0))) }));
  out.doors = doors;
  // 6. upstairs
  const lobby = out.units.find(u => u.role === 'lobby');
  if (A.storeys > 1 && upFam && lobby && lobby.cells) {
    const plans = [], n = A.storeys - 1, bands = n <= 3 ? 1 : n <= 12 ? 2 : 3;
    let s0 = 1; for (let k = 0; k < bands; k++) { const s1 = k === bands - 1 ? A.storeys - 1 : s0 + Math.floor(n / bands) - 1; plans.push([s0, s1, seedOf('plan', lot.id, k) >>> 0]); s0 = s1 + 1; }
    const lifts = !tall ? 0 : A.storeys >= 40 ? 4 : A.storeys >= 20 ? 3 : 2;
    out.up = { fam: upFam, floors: [1, A.storeys - 1], plans, lifts, stair: true, via: lobby.id };
  } else if (A.storeys > 1) out.up = { fam: upFam, none: !lobby ? 'no street entrance on the ground floor (the upper floors are reached from a neighbour or not at all)' : 'no lobby room' };
  out.enter = out.units.length > 0;
  if (!out.enter) out.why = 'no street door on the kit building (blank, service and garage bays only)';
  return out;

  function mkUnit(role, lobbyType, bays, r) { return { role, lobbyType, bays: bays.slice(), face: bays[0].face }; }
}
function inBay(G, o, x) {
  const e = G.edges[o.edge], c = (o.t0 + o.t1) / 2, px = e.a[0] + e.d[0] * c, pz = e.a[1] + e.d[1] * c;
  // the bay's straight leg (6 m on its face); a corner piece's other leg and its cut belong to it too
  const bx = x.x1 - x.x0, bz = x.z1 - x.z0, L = Math.hypot(bx, bz), t = ((px - x.x0) * bx + (pz - x.z0) * bz) / L, dist = Math.abs((px - x.x0) * bz - (pz - x.z0) * bx) / L;
  if (t >= -0.01 && t <= 6.01 && dist < 3.5) return true;
  if (x.corner) { const ex = x.x1 + (x.x1 - x.x0) / 6 * 0, ez = x.z1; return Math.hypot(px - ex, pz - ez) < 6.1 && dist < 6.5; }
  return false;
}
function upperFamily(use, A, r) {
  if (use === 'office' || use === 'civic') return 'office';
  if (use === 'hotel') return 'hotel';
  if (use === 'garage') return 'garage';
  if (use === 'theatre-front') return 'office';
  if (use === 'warehouse') return 'loft';
  if (use === 'townhouse') return 'apartment';
  if (use === 'mixed') return (A.style === 'prewar' || A.style === 'deco' || A.style === 'glass') && r() < 0.5 ? 'office' : 'apartment';
  return 'apartment';
}
function blockZone(env, lot) { const b = env.map && env.map.blocks.find(x => x.id === lot.block); if (b && b.zone) return b.zone; const d = districtOf(env, lot); return d.zone; }
function districtOf(env, lot) {
  const ids = env.section?.districts || [];
  const D = env.map ? env.map.districts.find(x => x.id === ((env.map.blocks.find(b => b.id === lot.block) || {}).district || ids[0])) : null;
  return D ? { id: D.id, name: D.name, zone: D.zone } : { id: ids[0] || 'district', name: 'Downtown', zone: 'downtown-midrise' };
}
function streetName(env, lot, A, u) {
  if (!env.signs || !env.map) return null;
  const x0 = u.bays[0], c = Math.cos(lot.building.rot), s = Math.sin(lot.building.rot), at = lot.building.at;
  const mx = (x0.x0 + x0.x1) / 2, mz = (x0.z0 + x0.z1) / 2;
  const wx = at[0] + c * mx + s * mz, wz = at[1] - s * mx + c * mz;
  return env.signs.nearestStreet(env.map, wx, wz).name;
}
// the kinds a unit may take: the zone's (the signs kit filters by zone), then by what fits the unit's size and the building
function allowedKinds(env, zone, nb, use, ui, units) {
  const K = env.signs ? env.signs.KINDS : [];
  const ok = K.filter(k => (k.zones[zone] || 0) > 0).filter(k => {
    const t = typeForKind(k.id, k.interior); if ((TYPES[t]?.minBays || 1) > nb) return false;
    if (t === 'hotel-lobby' || t === 'theatre-foyer' || t === 'garage') return false;        // those come from the building, not a shop unit
    if (k.cat === 'auto' || k.cat === 'industry') return false;
    if (use === 'restaurant' && ui === units.findIndex(u => u.role === 'biz')) return k.cat === 'food' || k.cat === 'drink';
    if (use === 'hotel' && ui === units.findIndex(u => u.role === 'biz')) return t === 'restaurant' || t === 'bar' || t === 'cafe';
    return true;
  });
  return ok.map(k => k.id);
}
