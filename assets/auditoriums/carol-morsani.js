/* THE AUDITORIUMS' DETAIL: CAROL MORSANI HALL  (assets/auditoriums/carol-morsani.js; docs/auditoriums-detail.md)
   Loaded by THE FOURTH HOUSE: THE HALL'S DETAIL (midtown.html) the first time the camera is in or by the hall. ctx: { mergeGeometries,
   base, renderer, requestRender, table (the file's seat table: 9 numbers a seat — its floor x, y, z in the file's frame, its
   facing's sin and cos, its width, its red), frame (the file's root: its matrixWorld), level(i) → 0…3 (orchestra, mezzanine,
   balcony, gallery), old (THE CHAIRS' group, hidden once these are shown) }.
   THE CHAIRS: the 3,203 seats of THE FOURTH HOUSE: THE CHAIRS (boxes and a roll, one draw each) become THE CHAIR of common.js —
   on the same floor point, facing and width — in the file's own reds, drawn a little closer together (each seat 40 % its own and
   60 % the house's mean: the file's red varied seat to seat like a sample card); dark shells and standards, wooden armrests; the
   rows found by their neighbours, lettered from the stage back in each tier, an end panel with the row's letter and an aisle
   light at each row's end; a number on every seat. The pans are down where someone sits. */
import { buildChairs, rowsOf } from './common.js';

export function build(THREE, ctx) {
  const t0 = performance.now(), { mergeGeometries } = ctx, out = { group: new THREE.Group(), lamps: new THREE.Group(), dimmed: [], textures: [] };
  out.group.name = 'aud detail: carol morsani'; out.lamps.name = 'aud detail: carol morsani lamps';
  for (const g of [out.group, out.lamps]) { g.matrixAutoUpdate = false; g.matrix.copy(ctx.frame.matrixWorld); }
  const T = ctx.table, n = T.length / 9, seats = [], mean = new THREE.Color(0, 0, 0), cols = [];
  for (let i = 0; i < n; i++) {
    const o = 9 * i; seats.push({ x: T[o], y: T[o + 1], z: T[o + 2], yaw: Math.atan2(T[o + 3], T[o + 4]), w: T[o + 5], row: 0, n: 0, end: 0 });
    const c = new THREE.Color(T[o + 6], T[o + 7], T[o + 8]); cols.push(c); mean.r += c.r / n; mean.g += c.g / n; mean.b += c.b / n;
  }
  for (const c of cols) c.lerp(mean, 0.6).multiplyScalar(1.25);
  // the rows: chains of neighbours; lettered from the stage back within each tier; numbered from house right
  const R = rowsOf(seats, 0.7), byLevel = [[], [], [], []];
  for (const r of R.rows) { const s0 = seats[r[0]]; let d = 0; for (const j of r) d += Math.hypot(seats[j].x, seats[j].z) / r.length; byLevel[ctx.level(s0.y)].push({ r, d }); }
  for (const L of byLevel) {
    L.sort((a, b) => a.d - b.d);
    let letter = -1, lastD = -1;
    for (const { r, d } of L) {
      if (d - lastD > 0.45) { letter++; lastD = d; }                     // (a row split by aisles is one row: its pieces share a letter)
      r.forEach((j, k) => { const s = seats[j]; s.row = letter; s.n = k + 1; if (r.length > 1 || true) { if (k === 0) s.end = -1; if (k === r.length - 1) s.end = s.end ? s.end : 1; } });
    }
  }
  const ch = buildChairs(THREE, mergeGeometries, ctx, seats, {
    name: 'cmh chairs', colour: (i, c) => c.copy(cols[i]),
    shell: new THREE.Color(0x221a1c), std: new THREE.Color(0x2a2224), wood: new THREE.Color(0x6e4428), lamp: [1.0, 0.64, 0.30],
  });
  out.group.add(ch.group); out.lamps.add(ch.lampGroup);
  out.dimmed.push(...ch.dimmed); out.textures.push(...ch.textures);
  out.chairs = ch;
  out.swap = () => { if (ctx.old) ctx.old.visible = false; };
  out.unswap = () => { if (ctx.old) ctx.old.visible = true; };          // THE CHAIRS' boxes go (the walk keeps the file's blocks, as it did)
  out.tick = (taken) => ch.set(taken);
  out.ms = performance.now() - t0;
  out.stats = { seats: n, rows: R.rows.length, ends: ch.nEnds, chairTris: ch.tris, byLevel: byLevel.map(L => L.length) };
  return out;
}
