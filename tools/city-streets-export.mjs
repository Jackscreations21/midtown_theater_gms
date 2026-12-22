// THE STREETS KIT, EXPORTED FOR A SECTION (format v1.2, 2026-12-22; generalises section 8's s08-streets-export.mjs).
// The streets kit (assets/city/streets/net.js, pure data) makes the suburbs' local streets and their lots on demand, in
// JavaScript. The checker (tools/city-section.py, Python) and the section scripts (tools/sections/sNN.py) need them too:
// this runs the kit in node and writes, for one section,
//
//   .claude/city-streets/<id>.streets.json    the roads (local streets too) round the section's bounds, the kit's lots
//                                             there (exactly NET.lotsIn, box dropped), its parks and junctions
//   .claude/city-streets/<id>.expanded.json   the section file's street-lot rules laid out by the ONE shared function
//                                             (assets/city/street-lots.js expandSection): every house, its spec, `at`,
//                                             `rot`, footprint and trees; the kit lots the section claims; a hash
//
// Both are deterministic and gitignored (.claude/), and the checker makes them again when they are missing or when any
// input changed (each file records the sha1 of its inputs).
//
//   node tools/city-streets-export.mjs <section id | section file> [--streets-only] [--out-dir DIR]
//
// streets.json: { made, id, bbox, inputs, stats, dropped, roads: [{ id, name, cls, local, district, hw, hr, line, ends, lotKind,
//   pieces, raised }], lots: [{ id, kind, zone, district, road, poly, front, driveway?, carpark?, whole? }], parks, junctions }
// expanded.json: { made, id, inputs, hash, houses: [...], claimed: [...], skipped: [...], rules: {...} }
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join, resolve, basename, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { prepare } from '../assets/city/streets/net.js';
import { expandSection, expansionHash, streetLotRules } from '../assets/city/street-lots.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2), flag = k => args.includes(k), val = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const target = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--out-dir');
if (!target) { console.error('usage: node tools/city-streets-export.mjs <section id | file> [--streets-only] [--out-dir DIR]'); process.exit(2); }
const outDir = resolve(val('--out-dir') || join(ROOT, '.claude', 'city-streets'));
const index = JSON.parse(readFileSync(join(ROOT, 'assets', 'city', 'sections', 'index.json'), 'utf8'));
const file = existsSync(target) ? resolve(target) : join(ROOT, 'assets', 'city', 'sections', `${target}.json`);
const sid = existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')).id || basename(file, '.json')) : target;
const sec = index.sections.find(s => s.id === sid);
const sha = p => createHash('sha1').update(readFileSync(p)).digest('hex');
const rel = p => relative(ROOT, p).replace(/\\/g, '/');
const KIT_IN = ['assets/city/city-map.json', 'assets/city/streets/net.js', 'tools/city-streets-export.mjs'];
const kitInputs = Object.fromEntries(KIT_IN.map(p => [p, sha(join(ROOT, p))]));
const map = JSON.parse(readFileSync(join(ROOT, 'assets', 'city', 'city-map.json'), 'utf8'));
const NET = prepare(map);
mkdirSync(outDir, { recursive: true });

// 1. the streets round the section's bounds (its index bbox, or the file's own lots' and rules' bounds for a sample)
let bbox = sec ? sec.bbox : null;
if (!bbox && existsSync(file)) {
  const S = JSON.parse(readFileSync(file, 'utf8')), pts = [...(S.lots || []).flatMap(l => l.poly || []), ...(S.rules || []).flatMap(r => r.poly || [])];
  for (const id of S.districts || []) { const d = map.districts.find(x => x.id === id); if (d) pts.push(...d.poly); }
  if (pts.length) bbox = [Math.min(...pts.map(p => p[0])), Math.min(...pts.map(p => p[1])), Math.max(...pts.map(p => p[0])), Math.max(...pts.map(p => p[1]))];
}
if (!bbox) { console.error('no bounds for', sid); process.exit(2); }
const [x0, z0, x1, z1] = bbox, M = 200;
const r3 = v => Math.round(v * 1000) / 1000, pt = p => [r3(p[0]), r3(p[1])];
const inBox = P => P.some(([x, z]) => x >= x0 - M && x <= x1 + M && z >= z0 - M && z <= z1 + M);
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
const dropped = NET.roads.filter(r => inBox(r.L.P)).flatMap(r => (NET.lotsOf(r), r.droppedLots || []));
const parks = NET.parks.filter(p => inBox(p.poly)).map(p => ({ id: p.id, name: p.name, style: p.style, district: !!p.district, poly: p.poly.map(pt) }));
const junctions = NET.junctions.filter(J => J.x >= x0 - M && J.x <= x1 + M && J.z >= z0 - M && J.z <= z1 + M)
  .map(J => ({ id: J.id, x: r3(J.x), z: r3(J.z), names: J.names, signal: !!J.signal, stop: !!J.stop, minor: !!J.minor, roads: [...new Set(J.arms.map(a => a.road.id))] }));
const sOut = join(outDir, `${sid}.streets.json`);
writeFileSync(sOut, JSON.stringify({ made: 'tools/city-streets-export.mjs', id: sid, bbox, inputs: kitInputs, stats: NET.stats, dropped: dropped.length, roads, lots, parks, junctions }));
console.log('wrote', rel(sOut), { roads: roads.length, locals: roads.filter(r => r.local).length, lots: lots.length, droppedAtCorners: dropped.length, parks: parks.length, junctions: junctions.length });

// 2. the section's street-lot rules, laid out by the shared function
if (!flag('--streets-only') && existsSync(file)) {
  const S = JSON.parse(readFileSync(file, 'utf8'));
  const inputs = { ...kitInputs, 'assets/city/street-lots.js': sha(join(ROOT, 'assets', 'city', 'street-lots.js')), [rel(file)]: sha(file) };
  const t0 = performance.now(), X = expandSection(S, NET), ms = Math.round(performance.now() - t0), hash = expansionHash(X);
  const eOut = join(outDir, `${sid}.expanded.json`);
  writeFileSync(eOut, JSON.stringify({ made: 'tools/city-streets-export.mjs', id: sid, file: rel(file), inputs, hash, ms, rulesLaidOut: streetLotRules(S).length, ...X }));
  console.log('wrote', rel(eOut), { rules: streetLotRules(S).length, houses: X.houses.length, claimed: X.claimed.length, skipped: X.skipped.length, ms, hash });
}
