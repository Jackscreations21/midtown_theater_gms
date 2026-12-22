// SECTION 8's EXPORT FROM THE STREETS KIT (2026-12-22). The streets kit (assets/city/streets/net.js, pure data, no three.js)
// makes the suburbs' local streets and their empty lots on demand; section 8's houses must stand on THOSE lots, facing THOSE
// streets. This asks the kit, in node, for everything inside section 8's bounds and writes it as one JSON file that
// tools/sections/s08.py reads. The export is deterministic (the kit is) and is not committed (about 4 MB): run this first.
//
//   node tools/sections/s08-streets-export.mjs [out.json]      (default: .claude/s08-streets.json, gitignored)
//
// What it writes: { made, bbox, roads: [{ id, name, cls, local, district, hw, hr, line, ends, lotKind }],
//   lots: [{ id, kind, zone, district, road, poly, front, driveway?, carpark?, whole? }], parks: [{ id, name, poly, style }],
//   junctions: [{ id, x, z, names, signal, stop, minor }] } — lots exactly as NET.lotsIn returns them (box dropped).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { prepare } from '../../assets/city/streets/net.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const out = process.argv[2] || join(ROOT, '.claude', 's08-streets.json');
const map = JSON.parse(readFileSync(join(ROOT, 'assets', 'city', 'city-map.json'), 'utf8'));
const index = JSON.parse(readFileSync(join(ROOT, 'assets', 'city', 'sections', 'index.json'), 'utf8'));
const sec = index.sections.find(s => s.id === 's08-tamarind-international-airport');
const [x0, z0, x1, z1] = sec.bbox, M = 200;
const NET = prepare(map);
const r3 = v => Math.round(v * 1000) / 1000, pt = p => [r3(p[0]), r3(p[1])];
const inBox = (P) => P.some(([x, z]) => x >= x0 - M && x <= x1 + M && z >= z0 - M && z <= z1 + M);
const roads = NET.roads.filter(r => inBox(r.L.P)).map(r => ({ id: r.id, name: r.name, cls: r.cls, local: r.local, district: r.district,
  hw: r.hw, hr: r.hr, line: r.L.P.map(pt), ends: r.ends, lotKind: r.lotKind || null,
  pieces: (r.pieces || []).map(p => [r3(p.s0), r3(p.s1)]), raised: (r.bridges || []).map(b => [r3(b.s0), r3(b.s1), b.design]) }));
const lots = NET.lotsIn(x0 - M, z0 - M, x1 + M, z1 + M).filter(l => l.kind !== 'block' && l.kind !== 'existing' && l.kind !== 'park').map(l => {
  const o = { id: l.id, kind: l.kind, zone: l.zone, district: l.district, road: l.road, poly: l.poly.map(pt), front: { x: r3(l.front.x), z: r3(l.front.z), dx: r3(l.front.dx), dz: r3(l.front.dz) } };
  if (l.driveway) o.driveway = { s: r3(l.driveway.s), side: l.driveway.side };
  if (l.carpark) o.carpark = l.carpark.map(pt);
  if (l.whole) o.whole = l.whole.map(pt);
  return o;
});
const parks = NET.parks.filter(p => inBox(p.poly)).map(p => ({ id: p.id, name: p.name, style: p.style, district: !!p.district, poly: p.poly.map(pt) }));
const junctions = NET.junctions.filter(J => J.x >= x0 - M && J.x <= x1 + M && J.z >= z0 - M && J.z <= z1 + M)
  .map(J => ({ id: J.id, x: r3(J.x), z: r3(J.z), names: J.names, signal: !!J.signal, stop: !!J.stop, minor: !!J.minor, roads: [...new Set(J.arms.map(a => a.road.id))] }));
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify({ made: 'tools/sections/s08-streets-export.mjs', bbox: sec.bbox, stats: NET.stats, roads, lots, parks, junctions }));
const byKind = {}; for (const l of lots) byKind[l.kind + ':' + l.district] = (byKind[l.kind + ':' + l.district] || 0) + 1;
console.log('wrote', out, { roads: roads.length, locals: roads.filter(r => r.local).length, lots: lots.length, parks: parks.length, junctions: junctions.length }, byKind);
