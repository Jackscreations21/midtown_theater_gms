/* THE AUDITORIUMS' DETAIL: VAN WEZEL HALL  (assets/auditoriums/van-wezel.js; docs/auditoriums-detail.md)
   Loaded by THE THIRD HOUSE: THE HOUSE'S DETAIL (midtown.html) the first time the camera is in the hall. ctx: { mergeGeometries,
   base, renderer, requestRender, seats (vwAudSeats' list: the model's cushions, x, y their top, z, yaw, row), hide: the model's
   seat meshes (made collision only: the walk and the audience keep them) }.
   THE CHAIRS: the model's 1,778 stalls seats were two plain boxes each (a cushion, a back) on house_lit's flat standards. Each is
   now THE CHAIR of common.js where its cushion was, in the model's own colours (RULING GT: the hall keeps the model's palette): the
   cushions' lilac, the backs' shell a shade darker, the standards the house's dark steel, the armrests wood; the row's letter and
   an aisle light at each row's end (the rows run wall to wall: continental), a number on every seat. The pan is down where
   someone sits. */
import { buildChairs, rowLetter, exitSigns, exitAtDoors } from './common.js';

export function build(THREE, ctx) {
  const t0 = performance.now(), { mergeGeometries } = ctx, out = { group: new THREE.Group(), lamps: new THREE.Group(), dimmed: [], textures: [] };
  out.group.name = 'aud detail: van wezel'; out.lamps.name = 'aud detail: van wezel lamps';
  // the seats: the cushion's top is the sitter's; the floor 0.50 under it (the model's, measured); the width the spacing in its row
  const S = ctx.seats, rows = [];
  for (const s of S) (rows[s.row] || (rows[s.row] = [])).push(s);
  const seats = S.map(s => ({ x: s.x, y: s.y - 0.50, z: s.z, yaw: s.yaw, w: 0.5, row: s.row, n: 0, end: 0 }));
  for (const r of rows) {
    if (!r) continue;
    r.sort((a, b) => b.th - a.th);                                       // from the sitter's right (house right) along the row
    r.forEach((s, k) => {
      const q = seats[s.i], nb = [r[k - 1], r[k + 1]].filter(Boolean).map(t => Math.hypot(t.x - s.x, t.z - s.z));
      q.w = Math.min(0.58, Math.max(0.46, nb.length ? Math.min(...nb) : 0.5)); q.n = 101 + k;
      if (k === 0) q.end = 1; if (k === r.length - 1) q.end = -1;
    });
  }
  const cu = ctx.cushionColour.clone(), back = ctx.backColour.clone().multiplyScalar(0.42);
  const ch = buildChairs(THREE, mergeGeometries, ctx, seats, {
    name: 'vw chairs', colour: (i, c) => c.copy(cu),
    shell: back, std: new THREE.Color(0x2b2731), wood: new THREE.Color(0x7a4b2c), lamp: [1.0, 0.66, 0.34],
  });
  // the model's arm blocks (house_lit's: a box 0.28 m tall at each seat's side, its top over the new armrests) out of the drawn
  // copy of house_lit; the model's own mesh stays, collision only (the walk's, unchanged)
  let litCopy = null, cut = 0;
  if (ctx.lit) {
    const L = ctx.lit, g = L.geometry, P = g.attributes.position, I = g.index, nT = (I ? I.count : P.count) / 3, keep = [], v = new THREE.Vector3();
    const cell = 1.0, grid = new Map(), k = (x, z) => Math.floor(x / cell) + ',' + Math.floor(z / cell);
    for (const s of S) { const q = k(s.x, s.z); (grid.get(q) || grid.set(q, []).get(q)).push(s); }
    const near = (x, y, z) => { const cx = Math.floor(x / cell), cz = Math.floor(z / cell); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const s of grid.get((cx + a) + ',' + (cz + b)) || []) if (Math.hypot(x - s.x, z - s.z) < 0.42 && y > s.y - 0.16 && y < s.y + 0.22) return true; return false; };
    for (let t = 0; t < nT; t++) {
      let cx = 0, cy = 0, cz = 0; for (let j = 0; j < 3; j++) { v.fromBufferAttribute(P, I ? I.getX(3 * t + j) : 3 * t + j).applyMatrix4(L.matrixWorld); cx += v.x / 3; cy += v.y / 3; cz += v.z / 3; }
      if (near(cx, cy, cz)) { cut++; continue; }
      for (let j = 0; j < 3; j++) keep.push(I ? I.getX(3 * t + j) : 3 * t + j);
    }
    const ng = g.clone(); ng.setIndex(keep);
    litCopy = new THREE.Mesh(ng, L.material); litCopy.name = 'vw: house_lit (drawn, the arm blocks out)'; litCopy.matrixAutoUpdate = false; litCopy.matrix.copy(L.matrixWorld); litCopy.userData.noCollide = true;
    out.group.add(litCopy);
  }
  out.group.add(ch.group); out.lamps.add(ch.lampGroup);
  out.dimmed.push(...ch.dimmed); out.textures.push(...ch.textures);
  out.chairs = ch;
  // EXIT over every stalls door, on the hall's side, lit with the house out
  const ex = exitSigns(THREE, mergeGeometries, exitAtDoors(THREE, ctx.doors || [], [77, -20], ctx.walls || [], { up: 0.30 }), 'vw exits');
  out.lamps.add(ex); out.stats_exits = (ctx.doors || []).length;
  const orig = [...(ctx.hide || []), ctx.lit].filter(Boolean).map(m => [m, m.material]);
  out.swap = () => { for (const m of ctx.hide || []) m.material = ctx.invisible; if (litCopy) ctx.lit.material = ctx.invisible; };
  out.unswap = () => { for (const [m, mat] of orig) m.material = mat; };   // (the model as it was: MIDTOWN.auditoriums.show('vw', false))   // once it is shown: the model's boxes the walk's and the audience's, never drawn
  out.tick = (taken) => ch.set(taken);
  out.ms = performance.now() - t0;
  out.stats = { seats: seats.length, rows: rows.filter(Boolean).length, ends: ch.nEnds, chairTris: ch.tris, armBlocksCut: cut, exits: out.stats_exits };
  return out;
}
