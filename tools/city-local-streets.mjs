// Writes assets/city/local-streets.json: the suburbs' local streets and the expressway's ramps, exactly as
// assets/city/streets/net.js makes them from the outline map (the map's own local streets are a sketch, not data). Traffic,
// the city sections and the ground then share one set of streets. Deterministic: the same map gives the same file.
//   node tools/city-local-streets.mjs            (writes the file)
//   node tools/city-local-streets.mjs --check    (says whether the file on disk matches the map)
import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { prepare } = await import(pathToFileURL(path.join(root, 'assets/city/streets/net.js')).href);
const map = JSON.parse(fs.readFileSync(path.join(root, 'assets/city/city-map.json'), 'utf8'));
const NET = prepare(map);
const r2 = v => Math.round(v * 100) / 100;
const streets = NET.roads.filter(r => r.local || r.cls === 'ramp').map(r => ({
  id: r.id, name: r.name, class: r.cls, width: r.C.width, road: r.C.road, district: r.district,
  line: r.line0.map(([x, z]) => [r2(x), r2(z)]),
  ends: r.ends.map(e => e || null),
  ...(r.rampOf ? { rampOf: r.rampOf.ex.id } : {}),
}));
const junctions = NET.junctions.filter(J => J.arms.some(a => a.road.local || a.road.cls === 'ramp')).map(J => ({ id: J.id, at: [r2(J.x), r2(J.z)], roads: [...new Set(J.arms.map(a => a.road.id))], minor: !!J.minor, signal: !!J.signal, stop: !!J.stop }));
const out = {
  version: 1, generator: 'tools/city-local-streets.mjs (assets/city/streets/net.js)', units: 'metres, x east, north is -z (the map\'s frame)',
  note: 'Local streets (class "local", 15 m: 4 m lanes each way, verges, sidewalks; no centre line) made by rule for the suburb districts, and the expressway\'s diamond ramps (class "ramp", one-way, 11 m). Each line is the centreline as made (straight for locals; the ramps are smoothed with 60 m arcs by the ground). ends: "cul-de-sac" where a street stops short, null where it meets a road. junctions: every junction that involves one of them (minor: it meets a bigger road that runs through; stop: a stop sign on the local approaches).',
  count: { streets: streets.filter(s => s.class === 'local').length, ramps: streets.filter(s => s.class === 'ramp').length, junctions: junctions.length },
  streets, junctions,
};
const text = JSON.stringify(out) + '\n', file = path.join(root, 'assets/city/local-streets.json');
if (process.argv.includes('--check')) { const same = fs.existsSync(file) && fs.readFileSync(file, 'utf8') === text; console.log(same ? 'local-streets.json matches the map' : 'local-streets.json is STALE: run node tools/city-local-streets.mjs'); process.exit(same ? 0 : 1); }
fs.writeFileSync(file, text);
console.log(`wrote ${file}: ${out.count.streets} streets, ${out.count.ramps} ramps, ${out.count.junctions} junctions, ${(text.length / 1024).toFixed(0)} KB`);
