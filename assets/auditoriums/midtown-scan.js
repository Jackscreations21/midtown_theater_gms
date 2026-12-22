/* THE AUDITORIUMS' DETAIL: HOUSE 1 AND THEATRE 2 (the scan)  (assets/auditoriums/midtown-scan.js; docs/auditoriums-detail.md)
   The same module for both: Theatre 2 is a copy of house 1's scan (THE SECOND HOUSE), HOUSE2.dx to house left. Loaded by HOUSE
   WORKS: THE HOUSE'S DETAIL (house 1) and THE SECOND HOUSE (Theatre 2) the first time the camera is in that house. ctx: {
   mergeGeometries, base, renderer, requestRender, seats (THE MIDTOWN AUDIENCES' seat map of the house: x, y its floor, z, yaw,
   row, side), name, doors (THE DOORS' entries of the house's doorways), walls (the scan's meshes) }.
   The scan's seats are lumps of the photographed chairs, fused with its floor: they cannot be taken out. THE CHAIR of common.js
   is set on every seat of the map over its lump (the map's own floor, facing and the row's spacing), its back and standards
   taller and wider than the lump so the lump is inside it; the row ends lettered with an aisle light; a number on every seat.
   EXIT signs over the house's doorways, on the hall's side. */
import { buildChairs, rowsOf, exitSigns, exitAtDoors } from './common.js';

export function build(THREE, ctx) {
  const t0 = performance.now(), { mergeGeometries } = ctx, out = { group: new THREE.Group(), lamps: new THREE.Group(), dimmed: [], textures: [] };
  out.group.name = 'aud detail: ' + ctx.name; out.lamps.name = 'aud detail: ' + ctx.name + ' lamps';
  const seats = ctx.seats.map(s => ({ x: s.x, y: s.y, z: s.z, yaw: s.yaw, w: 0.52, row: 0, n: 0, end: 0 }));
  const R = rowsOf(seats, 0.75);
  // rows lettered from the stage back (by their mean z: the stage is +z), numbered from house right
  const rows = R.rows.map(r => ({ r, z: r.reduce((a, j) => a + seats[j].z, 0) / r.length })).sort((a, b) => b.z - a.z);
  let letter = -1, lastZ = 1e9;
  for (const { r, z } of rows) {
    if (lastZ - z > 0.45) { letter++; lastZ = z; }
    r.forEach((j, k) => { const s = seats[j]; s.row = letter; s.n = k + 1; if (k === 0) s.end = -1; else if (k === r.length - 1) s.end = 1;
      const nb = [r[k - 1], r[k + 1]].filter(x => x !== undefined).map(i => Math.hypot(seats[i].x - s.x, seats[i].z - s.z)); s.w = Math.min(0.6, Math.max(0.46, nb.length ? Math.min(...nb) : 0.52)); });
  }
  const red = new THREE.Color(0x6e1f26);
  const ch = buildChairs(THREE, mergeGeometries, ctx, seats, {
    name: ctx.name + ' chairs', colour: (i, c) => c.copy(red),
    shell: new THREE.Color(0x1d1718), std: new THREE.Color(0x231c1d), wood: new THREE.Color(0x6a4128), lamp: [1.0, 0.62, 0.28],
  });
  out.group.add(ch.group); out.lamps.add(ch.lampGroup);
  out.dimmed.push(...ch.dimmed); out.textures.push(...ch.textures);
  out.chairs = ch;
  const ex = exitSigns(THREE, mergeGeometries, exitAtDoors(THREE, ctx.doors || [], ctx.centre, ctx.walls || [], { up: 0.30 }), ctx.name + ' exits');
  out.lamps.add(ex);
  out.tick = (taken) => ch.set(taken);
  out.ms = performance.now() - t0;
  out.stats = { seats: seats.length, rows: R.rows.length, letters: letter + 1, ends: ch.nEnds, chairTris: ch.tris, exits: (ctx.doors || []).length };
  return out;
}
