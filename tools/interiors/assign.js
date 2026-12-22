/* The building-insides assignment, run in the browser (tools/interiors/generate.py drives it; city-interiors.html's check()
   re-runs it for determinism). For each section, in the index's order, every lot's programme by assets/city/interiors/plan.js
   assignLot(), with the businesses from the signs kit's generator (assets/city/signs.js makeBusiness), written compact:
   doors as arrays [x0, z0, x1, z1, y0, y1, kind (0 door, 1 glass door, 2 a glass wall's derived door), unit (−1: a service
   door), depth], units with short keys (r role, t type, f face, b bays, c cells, s seed, z business [kind, name, hours], st street, y floor height). One env (district name sets, the last kind on each street side) runs across the sections
   in order, as the signs kit's registry would. */
import { assignLot, TYPES, VERSION } from '/assets/city/interiors/plan.js';
import * as SIGNS from '/assets/city/signs.js';
export const ORDER = ['s01-theatre-district', 's02-the-exchange-south', 's03-the-exchange-north', 's04-old-town', 's05-bayside', 's06-eastside-north', 's07-eastside-south'];
const KIND = { door: 0, 'glass-door': 1, 'glass-wall': 2 };
export function compact(a) {
  if (!a.enter) return { use: a.use, why: a.why };
  const u = a.units.map((x, i) => { const o = { r: x.role, t: x.type, f: x.face, b: x.bays, c: x.cells, s: x.seed }; if (x.floor) o.y = x.floor; if (x.biz) o.z = [x.biz.k, x.biz.n, x.biz.h]; if (x.street) o.st = x.street; void i; return o; });
  const d = a.doors.map(x => [x.x0, x.z0, x.x1, x.z1, x.y0, x.y1, KIND[x.kind] ?? 0, x.unit, x.depth]);
  const o = { use: a.use, st: a.style, s: a.storeys, W: a.W, D: a.D, u, d }; if (a.up) o.up = a.up; return o;
}
export async function assignAll(ids = ORDER, made = '2026-12-22') {
  const map = await (await fetch('/assets/city/city-map.json')).json();
  const env = { map, signs: SIGNS, names: new Map(), lastKind: new Map() }, out = {};
  for (const id of ids) {
    const sec = await (await fetch('/assets/city/sections/' + id + '.json')).json(); env.section = sec;
    const lots = {}, count = {}, why = {}; let n = 0, enter = 0, floors = 0, t0 = performance.now();
    for (const lot of sec.lots) { const a = assignLot(lot, env); lots[lot.id] = compact(a); n++;
      if (a.enter) { enter++; for (const x of a.units) count[x.type] = (count[x.type] || 0) + 1; if (a.up && !a.up.none) floors += a.up.floors[1]; } else why[a.why] = (why[a.why] || 0) + 1; }
    out[id] = { format: 'midtown-city-interiors', version: VERSION, section: id, made, generator: 'tools/interiors/generate.py (assets/city/interiors/plan.js assignLot)',
      summary: { lots: n, enterable: enter, units: count, upperFloorsReachable: floors, notEnterable: why, ms: Math.round(performance.now() - t0) }, lots };
  }
  return out;
}
export { TYPES };
