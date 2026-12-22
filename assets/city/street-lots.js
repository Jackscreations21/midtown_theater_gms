// THE STREET-LOT RULES (format v1.2, 2026-12-22; docs/city-sections.md, "Rules on the streets kit's lots").
// One pure function lays a section's `layout: "street-lots"` rules out on the streets kit's own lots, so that the section
// viewer (city-section.html), the checker (tools/city-section.py, through tools/city-streets-export.mjs in node) and the
// streaming engine all build exactly the same houses. No three.js, no DOM, no randomness but the seeds: an ES module that
// node and the browser both import.
//
//   import { prepare } from './streets/net.js';
//   import { expandSection } from './street-lots.js';
//   const NET = prepare(map), X = expandSection(section, NET);
//   NET.claim(X.claimed);              // the lots the section took for something else: no driveway apron, no mailbox
//   for (const h of X.houses) pool.add(KIT.planBuilding(h.spec), h.at[0], h.at[1], h.rot);
//
// A rule (in a section's `rules`):
//   { "id": "s08-R001", "kind": "houses", "layout": "street-lots",
//     "districts": ["bayou-oaks-north"], "poly": [[x, z], …],      // either or both: the lot's centroid must be in all given
//     "seed": 8001, "mix": [ { "weight": 4, "spec": { "piece": "house/ranch" } }, … ],
//     "variants": 7,                    // palettes per piece (the kit's houses have 7); a style entry may give its own
//     "setback": [5.5, 10.5],           // metres from the lot's front edge to the building's front, chosen per lot
//     "sideYard": 1.5 | [1.5, 4],       // the least clear yard each side (a range: the left yard's span)
//     "join": 2,                        // optional: pairs of neighbouring lots on a street side become one wider lot
//     "maxHeight": 6,                   // optional: kit pieces/styles taller than this are not chosen (under a runway)
//     "treesPerLot": [1, 2], "trees": ["live-oak", "sabal-palm"],
//     "use": "house", "styleOverride": false, "note": "…" }
// kind → the kit's lots it fills: houses → "house", apartments → "apartment", strip → "strip", industrial → "industrial".
//
// How a lot is filled (all from a hash of (lot id, rule seed), never from the order lots are asked for):
//   1. The rule's lots: the kit's lots of its kind whose centroid is in its districts and poly and in the section's own
//      districts, less every lot an earlier rule took, a listed lot names in `streetsLot`, the section's `claims` lists or
//      covers, or a listed lot's polygon overlaps (hand-placed lots win).
//   2. Per lot, in order along each street side: a mix entry by weight; a variant; if that is the same piece and variant as
//      the lot before it on the same side (built by this rule), the next variant (or, with one variant, the next entry).
//      An entry that does not fit the lot (its width plus both side yards, its depth plus the setback) gives way to the
//      next that does; a lot nothing fits stays empty (counted in `skipped`).
//   3. The front faces the lot's `front` (its street), set back by the setback, moved along the front within the side yards.
import { hashStr, rng, pip, polysOverlap } from './streets/net.js';

export const VERSION = 1.2;
export const BAY = 6;
// the kit's whole pieces: [front bays, side bays], height m (assets/city/segments.js defWhole; the checker's KIT_PIECES).
// The viewer checks these against KIT.planBuilding's own footprints.
export const PIECES = {
  'house/ranch': [3, 2, 5.4], 'house/ranch-tile': [3, 2, 5.8], 'house/bungalow': [2, 2, 6.6], 'house/cracker': [2, 2, 7.6],
  'house/midcentury': [3, 2, 3.8], 'house/mediterranean': [3, 2, 8.8], 'house/colonial': [3, 2, 9.2], 'house/duplex': [3, 2, 5.0],
  'apartment/townhouses': [4, 2, 9.5], 'apartment/garden': [5, 2, 9.2], 'commercial/motel': [5, 2, 8.0], 'commercial/gas-station': [4, 3, 5.6],
  'commercial/outparcel': [3, 3, 5.6], 'industrial/shed': [5, 4, 9.0], 'industrial/sawtooth': [5, 4, 10.5], 'industrial/tanks': [2, 2, 11.0],
  'civic/portico': [3, 1, 12.5],
};
export const RULE_LOT_KIND = { houses: 'house', apartments: 'apartment', strip: 'strip', industrial: 'industrial' };
const USE_OF = { 'apartment/townhouses': 'townhouse', 'apartment/garden': 'apartments', 'commercial/motel': 'motel', 'commercial/gas-station': 'petrol',
  'commercial/outparcel': 'shop', 'industrial/shed': 'warehouse', 'industrial/sawtooth': 'factory', 'industrial/tanks': 'warehouse' };
const USE_KIND = { houses: 'house', apartments: 'apartments', strip: 'shop', industrial: 'warehouse' };

export function sizeOf(spec) {
  const p = spec.piece && PIECES[spec.piece];
  if (p) return [p[0] * BAY, p[1] * BAY];
  return [Math.max(2, spec.w | 0) * BAY, Math.max(2, spec.d | 0) * BAY];
}
export function heightOf(spec) {
  const p = spec.piece && PIECES[spec.piece];
  if (p) return p[2];
  const n = Array.isArray(spec.storeys) ? spec.storeys[1] : (spec.storeys || 1);
  return 5 + 4 * (n - 1) + 2;   // the checker's reckoning (ground 5 m, upper 4 m, a top row)
}
// the kit's frame: local x 0..W along the front, z 0..D back, at `at`, turned by rot (docs/city-sections.md)
export function footprint(at, rot, W, D) {
  const c = Math.cos(rot), s = Math.sin(rot), P = (px, pz) => [at[0] + c * px + s * pz, at[1] - s * px + c * pz];
  return [P(0, 0), P(W, 0), P(W, D), P(0, D)];
}
const r2 = v => Math.round(v * 100) / 100, r6 = v => Math.round(v * 1e6) / 1e6;
const centroid = P => [P.reduce((s, p) => s + p[0], 0) / P.length, P.reduce((s, p) => s + p[1], 0) / P.length];
const bboxOf = P => { let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (const [x, z] of P) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; } return [x0, z0, x1, z1]; };
const hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
// a kit lot id is lot-<road index>-<l|r>-<station>: the street side and the order along it
const parseId = id => { const m = /^lot-(\d+)-([lr])-(-?\d+)$/.exec(id); return m ? { road: +m[1], side: m[2], s: +m[3] } : null; };
const listOf = v => v == null ? [] : Array.isArray(v) ? v : [v];

// A small grid of polygons, for "does this lot overlap a listed lot / a claimed area"
function polyGrid(list, cell = 120) {
  const m = new Map(), key = (i, j) => i * 100003 + j;
  list.forEach((o, n) => { const b = o.bb = bboxOf(o.P); for (let i = Math.floor(b[0] / cell); i <= Math.floor(b[2] / cell); i++) for (let j = Math.floor(b[1] / cell); j <= Math.floor(b[3] / cell); j++) { const k = key(i, j); if (!m.has(k)) m.set(k, []); m.get(k).push(n); } });
  return (P, f) => { const b = bboxOf(P), seen = new Set(); for (let i = Math.floor(b[0] / cell); i <= Math.floor(b[2] / cell); i++) for (let j = Math.floor(b[1] / cell); j <= Math.floor(b[3] / cell); j++) for (const n of m.get(key(i, j)) || []) { if (seen.has(n)) continue; seen.add(n); const o = list[n]; if (hit(b, o.bb) && polysOverlap(P, o.P) && f(o)) return true; } return false; };
}

// a rule's areas: `poly` (one ring) and/or `polys` (a list of rings); a lot's centroid must be in one of them
export const rulePolys = r => [...(r.poly ? [r.poly] : []), ...(r.polys || [])].filter(P => P && P.length >= 3);
// The rules of a section that this function lays out
export const streetLotRules = section => (section.rules || []).filter(r => r.layout === 'street-lots');

/**
 * Lay out a section's street-lot rules on the kit's lots.
 * @param section  the section file's object
 * @param NET      prepare(map) from assets/city/streets/net.js
 * @param opts     { owns(x, z) → bool }: the section's own ground (default: its `districts`, by the kit's district of a lot)
 * @returns { houses: [{ id, rule, lots, poly, use, spec, at, rot, foot, trees }], claimed: [kit lot ids], skipped: [{ rule, lot, why }],
 *            rules: { <rule id>: { lots, built, skipped } } }
 */
export function expandSection(section, NET, opts = {}) {
  const rules = streetLotRules(section), out = { version: VERSION, houses: [], claimed: [], skipped: [], rules: {} };
  // what the section took: listed lots by streetsLot (used as they are: they keep their aprons), its claims (lot ids and
  // areas), and kit lots under a listed lot's polygon (claimed: no apron)
  const usedBy = new Set(), claimIds = new Set(listOf(section.claims?.lots)), listed = [];
  for (const l of section.lots || []) { for (const id of listOf(l.streetsLot)) usedBy.add(id); if (l.poly && l.poly.length >= 3) listed.push({ P: l.poly, names: new Set(listOf(l.streetsLot)) }); }
  const areas = (section.claims?.areas || []).filter(P => P && P.length >= 3).map(P => ({ P }));
  const listedHit = polyGrid(listed), areaHit = polyGrid(areas);
  const sdist = new Set(section.districts || []);
  const owns = opts.owns || ((x, z, l) => !sdist.size || sdist.has(l.district));
  // every kit lot in the section's ground (the union of the rules' areas is enough): decide once which are taken
  const box = [Infinity, Infinity, -Infinity, -Infinity];
  const districtPoly = id => (NET.map.districts.find(d => d.id === id) || {}).poly;
  for (const r of rules) for (const P of [...rulePolys(r), ...listOf(r.districts).map(districtPoly)]) if (P) { const b = bboxOf(P); box[0] = Math.min(box[0], b[0]); box[1] = Math.min(box[1], b[1]); box[2] = Math.max(box[2], b[2]); box[3] = Math.max(box[3], b[3]); }
  if (!rules.length || !(box[0] < box[2])) return out;
  const kit = NET.lotsIn(box[0], box[1], box[2], box[3]).filter(l => l.road && parseId(l.id));
  const taken = new Set(), claimed = new Set();
  for (const l of kit) {
    const A = l.whole || l.poly;
    if (usedBy.has(l.id)) { taken.add(l.id); continue; }
    if (claimIds.has(l.id) || areaHit(A, () => true) || listedHit(A, o => !o.names.has(l.id))) { taken.add(l.id); claimed.add(l.id); }
  }
  out.claimed = [...claimed].sort();
  // the lots in kit order: road, side, station
  kit.sort((a, b) => { const p = parseId(a.id), q = parseId(b.id); return p.road - q.road || (p.side < q.side ? -1 : p.side > q.side ? 1 : 0) || p.s - q.s; });
  for (const r of rules) {
    const want = RULE_LOT_KIND[r.kind], dists = new Set(listOf(r.districts)), seed = r.seed | 0, stat = out.rules[r.id] = { lots: 0, built: 0, skipped: 0 };
    if (!want) { out.skipped.push({ rule: r.id, lot: null, why: `kind ${r.kind} has no street lots` }); continue; }
    const polys = rulePolys(r);
    const mine = kit.filter(l => {
      if (l.kind !== want || taken.has(l.id)) return false;
      const c = centroid(l.poly);
      if (dists.size && !dists.has(l.district)) return false;
      if (polys.length && !polys.some(P => pip(P, c[0], c[1]))) return false;
      return owns(c[0], c[1], l);
    });
    // street sides, each in order along the street; with join 2, neighbouring pairs (a lot left without a neighbour is left
    // for the rules after this one)
    const sides = new Map();
    for (const l of mine) { const p = parseId(l.id), k = p.road + p.side; if (!sides.has(k)) sides.set(k, []); sides.get(k).push({ l, p }); }
    const groupsOf = new Map();
    for (const [k, list] of sides) {
      const groups = [];
      for (let i = 0; i < list.length; i++) {
        const a = list[i], b = list[i + 1];
        if ((r.join | 0) === 2) { if (b && b.p.s - a.p.s === Math.round(dist(a.l.poly[0], a.l.poly[1]))) { groups.push([a, b]); i++; } }
        else groups.push([a]);
      }
      for (const g of groups) for (const x of g) { taken.add(x.l.id); stat.lots++; }
      groupsOf.set(k, groups);
    }
    for (const groups of groupsOf.values()) {
      let prev = null;   // { key, variant, s1 }: the lot before on this side, as built
      for (const g of groups) {
        const h = layLot(r, seed, g, prev);
        if (!h) { stat.skipped++; out.skipped.push({ rule: r.id, lot: g.map(x => x.l.id).join('+'), why: 'nothing in the mix fits' }); prev = null; continue; }
        out.houses.push(h.house); stat.built++; prev = h.prev;
      }
    }
  }
  return out;
}
const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

function layLot(r, seed, g, prev) {
  const A = g[0].l, ids = g.map(x => x.l.id);
  let P = A.poly;
  if (g.length === 2) {
    const B = g[1].l.poly, Q = A.poly;
    P = dist(Q[1], B[0]) < 0.05 ? [Q[0], B[1], B[2], Q[3]] : dist(B[1], Q[0]) < 0.05 ? [B[0], Q[1], Q[2], B[3]] : Q;
  }
  const R = rng((hashStr(ids[0]) ^ Math.imul(seed, 0x9E3779B1)) >>> 0);
  const fr = A.front, nf = [fr.dx, fr.dz], rot = Math.atan2(-nf[0], -nf[1]), u = [Math.cos(rot), -Math.sin(rot)];
  const F0 = P[0], F1 = P[1], fmid = [(F0[0] + F1[0]) / 2, (F0[1] + F1[1]) / 2], frontage = dist(F0, F1);
  const depth = Math.min(dist(P[0], P[3]), dist(P[1], P[2]));
  const sbR = Array.isArray(r.setback) ? r.setback : [r.setback ?? 6, r.setback ?? 6];
  const syR = Array.isArray(r.sideYard) ? r.sideYard : [r.sideYard ?? 1.5, null];
  const mix = (r.mix || []).filter(m => m && m.spec && (r.maxHeight == null || heightOf(m.spec) <= r.maxHeight)), tot = mix.reduce((s, m) => s + (m.weight ?? 1), 0);
  if (!mix.length) return null;
  // the draws, always the same count and order (so one choice never shifts another)
  const dPick = R(), dVar = R(), dSb = R(), dSide = R(), dSt = R(), dTrees = R(), dTreeK = [R(), R(), R(), R()], dTreeS = [R(), R(), R(), R()];
  let e = mix.length - 1, acc = 0; for (let i = 0; i < mix.length; i++) { acc += mix[i].weight ?? 1; if (dPick * tot < acc) { e = i; break; } }
  const sb0 = sbR[0] + dSb * (sbR[1] - sbR[0]);
  const fits = m => { const [W, D] = sizeOf(m.spec); return W + 2 * syR[0] <= frontage + 1e-6 && sbR[0] + D + 1 <= depth + 1e-6; };
  let k = 0; while (k < mix.length && !fits(mix[(e + k) % mix.length])) k++;
  if (k === mix.length) return null;
  e = (e + k) % mix.length;
  const nVar = m => m.variants ?? r.variants ?? 1, keyOf = m => m.spec.piece || m.spec.style;
  let v = Math.floor(dVar * nVar(mix[e]));
  const adjacent = prev && Math.abs(prev.s1 - g[0].p.s) <= 1;
  if (adjacent && prev.key === keyOf(mix[e]) && prev.variant === v) {
    if (nVar(mix[e]) > 1) v = (v + 1) % nVar(mix[e]);
    else for (let j = 1; j < mix.length; j++) { const m = mix[(e + j) % mix.length]; if (keyOf(m) !== prev.key && fits(m)) { e = (e + j) % mix.length; v = Math.floor(dVar * nVar(m)); break; } }
  }
  const m = mix[e], spec = { ...m.spec };
  if (Array.isArray(spec.storeys)) spec.storeys = spec.storeys[0] + Math.floor(dSt * (spec.storeys[1] - spec.storeys[0] + 1));
  if (nVar(m) > 1) spec.variant = v;
  spec.seed = (hashStr(ids.join('+')) ^ Math.imul(seed, 0x85EBCA6B)) & 0x7fffffff;
  spec.faces = spec.faces || ['street', 'side', 'back', 'side'];
  spec.lettering = false;
  const [W, D] = sizeOf(spec);
  const sb = Math.min(sb0, depth - D - 1);
  const yMax = syR[1] == null ? frontage - W - syR[0] : Math.min(syR[1], frontage - W - syR[0]);
  const left = syR[0] + dSide * Math.max(0, yMax - syR[0]);   // the yard from the front edge's start (P[0]) to the building
  // the building's local x runs along u; the front edge from P[0] to P[1] runs along +u or −u
  const along = ((F1[0] - F0[0]) * u[0] + (F1[1] - F0[1]) * u[1]) >= 0 ? 1 : -1;
  const lat = along > 0 ? left - frontage / 2 + W / 2 : frontage / 2 - left - W / 2;   // the building's middle along u from fmid
  const at = [r2(fmid[0] - nf[0] * sb + u[0] * (lat - W / 2)), r2(fmid[1] - nf[1] * sb + u[1] * (lat - W / 2))], rotR = r6(rot);
  const foot = footprint(at, rotR, W, D).map(p => [r2(p[0]), r2(p[1])]);
  // trees: in the front yard, 2.5 m in from the lot's sides (the side away from the house first); more go behind it
  const kinds = r.trees && r.trees.length ? r.trees : ['live-oak', 'sabal-palm'];
  const tp = Array.isArray(r.treesPerLot) ? r.treesPerLot : [r.treesPerLot ?? 0, r.treesPerLot ?? 0];
  const nt = Math.min(4, tp[0] + Math.floor(dTrees * (tp[1] - tp[0] + 1))), trees = [];
  const yardDepth = Math.max(1.5, Math.min(sb, 6) * 0.5);
  const away = lat > 0 ? -1 : 1;   // (u-coordinates from fmid: the side the house has moved away from)
  const spots = [[away * (frontage / 2 - 2.5), yardDepth], [-away * (frontage / 2 - 2.5), yardDepth], [0, sb + D + 4], [away * (frontage / 2 - 3), sb + D + 4]];
  for (let i = 0; i < nt; i++) {
    const [a, b] = spots[i];
    if (b > depth - 1.5) continue;
    trees.push({ kind: kinds[Math.floor(dTreeK[i] * kinds.length)], at: [r2(fmid[0] + u[0] * a - nf[0] * b), r2(fmid[1] + u[1] * a - nf[1] * b)], scale: Math.round((0.8 + dTreeS[i] * 0.45) * 100) / 100 });
  }
  const use = r.use || USE_OF[spec.piece] || USE_KIND[r.kind] || 'other';
  const house = { id: `${r.id}:${ids.join('+')}`, rule: r.id, lots: ids, poly: P.map(p => [r2(p[0]), r2(p[1])]), use, spec, at, rot: rotR, foot, trees };
  return { house, prev: { key: keyOf(m), variant: v, s1: g[g.length - 1].p.s + Math.round(frontage / g.length) } };
}

// a hash of the expansion's result (for the determinism test: node and the browser must agree)
export function expansionHash(X) {
  let h = 2166136261 >>> 0;
  const mix = s => { for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } };
  for (const H of X.houses) mix(JSON.stringify([H.id, H.spec, H.at, H.rot, H.trees]));
  mix(JSON.stringify(X.claimed));
  return (h >>> 0).toString(16).padStart(8, '0');
}
