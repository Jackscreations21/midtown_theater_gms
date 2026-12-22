/* THE BUILDING INSIDES  (assets/city/interiors.js)
   Real interiors behind the kit buildings' real doors and windows, for the downtown sections. An ES module (three.js 0.160 from
   the page's importmap); nothing here is wired into midtown.html yet. docs/city-interiors.md is the manual.

     import { Interiors } from './assets/city/interiors.js';
     const I = new Interiors({ renderer });
     I.addSection(sectionJson, assignmentJson);         // assets/city/sections/<id>.json + assets/city/interiors/<id>.json
     I.doorsNear([x, y, z], 6)                          // the doors the engine can offer (world positions, the kit's door bays)
     const h = I.enter(lotId, doorId);                  // builds that interior over the next frames (I.update(dt) each frame)
     I.floors(); I.goFloor(n);                          // the lift: the same building's upper floors (built on demand)
     I.leave();                                         // disposes everything it built
     renderer.render(city, cam); renderer.autoClear = false; renderer.render(I.scene, cam);   // the interiors' own scene, after the city

   The pieces: interiors/plan.js (the kit read back: outlines, openings, doors; the assignment rules), build.js (the room kit:
   geometry buckets, materials, the bake, the shell, doors that open), props.js (furniture, fittings, lamps), paint.js
   (painted patterns and the goods atlas), rooms.js (the unit and room framework), types.js (the interior types).
   TIME: nothing uses setTimeout; building is sliced by a per-frame budget measured with performance.now(), animation by dt. */
import * as THREE from 'three';
import * as KIT from './segments.js';
import { analyse, assignLot, storeyY, storeyH, TYPES, ERA, BAY, WALL_T, rectPoly, clipConvex, polyArea, insetConvex, r2, seedOf, inPoly, hoursText } from './interiors/plan.js';
import { library, U as UNI, finishGB, GB, doorMeshes } from './interiors/build.js';
import { Unit } from './interiors/rooms.js';
import { GEN, LETTER_ROWS } from './interiors/types.js';
import { paintLettering } from './interiors/paint.js';
import { protoCount } from './interiors/props.js';

export { TYPES, assignLot, analyse };
export const BUDGET = { buildMsPerFrame: 6, trianglesPerInterior: 400000, drawCallsPerInterior: 40, MBPerInterior: 40, buildMsPerInterior: 1500 };
const FACE_V = [[0, 1], [1, 0], [0, -1], [-1, 0]];
const frameOfFace = f => { const v = FACE_V[f] || FACE_V[0]; return { O: [0, 0], u: [v[1], -v[0]], v }; };

/* ------------------------------------------------------------------------------------------------ THE UNITS of a lot (geometry inputs) */
export function unitInputs(A, asg, unit, o = {}) {
  const G = A.storey(0), [cx0, cz0, cx1, cz1] = unit.cells, f = unit.face;
  let x0 = cx0 * BAY, z0 = cz0 * BAY, x1 = cx1 * BAY, z1 = cz1 * BAY; const t = 0.075;
  if (x0 > 0.01) x0 += t; if (z0 > 0.01) z0 += t; if (x1 < A.W - 0.01) x1 -= t; if (z1 < A.D - 0.01) z1 -= t;
  // a face glazed deep and wide (an arcade, a set-back glass front): the room's front moves back behind the glass
  const fe = G.edges.findIndex(e => e.face === f);
  let shift = 0; for (const op of G.openings) { if (op.edge !== fe) continue; const e = G.edges[fe], m = (op.t0 + op.t1) / 2, px = e.a[0] + e.d[0] * m, pz = e.a[1] + e.d[1] * m; if (px < x0 - 0.5 || px > x1 + 0.5 || pz < z0 - 0.5 || pz > z1 + 0.5) continue; if (op.depth > WALL_T + 0.1 && op.t1 - op.t0 >= 2.4 && op.y0 < 0.3) shift = Math.max(shift, op.depth + 0.04); }
  if (shift) { if (f === 0) z0 = Math.max(z0, shift); if (f === 1) x0 = Math.max(x0, shift); if (f === 2) z1 = Math.min(z1, A.D - shift); if (f === 3) x1 = Math.min(x1, A.W - shift); }
  let poly = clipConvex(rectPoly(x0, z0, x1, z1), G.inner); if (polyArea(poly) > 0) poly = poly.slice().reverse();
  const doors = asg.doors.filter(d => unit.doors.includes(d.id)).map(d => ({ id: d.id, a: [d.x0, d.z0], b: [d.x1, d.z1], y0: d.y0, y1: d.y1, kind: d.kind, derived: d.derived }));
  const floor = doors.length ? Math.min(...doors.map(d => d.y0)) : 0;
  let top = 0; for (const op of G.openings) top = Math.max(top, op.y1);
  const def = { 'hotel-lobby': 4.6, 'office-lobby': 4.6, 'theatre-foyer': 4.6, bank: 4.6, garage: 3.2, brownstone: 4.75, loft: 4.4 }[unit.type] || 3.9;
  const y1 = Math.min(storeyH(0) - 0.22, Math.max(def, Math.min(top + 0.15, storeyH(0) - 0.22)));
  return { poly, frame: frameOfFace(f), edges: G.edges, openings: G.openings, y0: floor, y1: Math.max(floor + 2.6, y1), doors, yOff: 0 };
}
// the core (lifts and stairs) in the building frame: the lobby's column at the building's middle depth
export function coreOf(A, asg) {
  const L = asg.units.find(u => u.role === 'lobby'); if (!L || !L.cells) return null;
  const f = L.face, [cx0, cz0, cx1, cz1] = L.cells, depth = f % 2 === 0 ? cz1 - cz0 : cx1 - cx0, k = Math.min(depth - 1, Math.floor((f % 2 === 0 ? A.D : A.W) / BAY / 2));
  let c; if (f === 0) c = [cx0, k]; else if (f === 2) c = [cx0, Math.round(A.D / BAY) - 1 - k]; else if (f === 1) c = [k, cz0]; else c = [Math.round(A.W / BAY) - 1 - k, cz0];
  return [c[0] * BAY + 0.9, c[1] * BAY + 0.9, c[0] * BAY + BAY - 0.9, c[1] * BAY + BAY - 0.9];
}
export function floorInputs(A, asg, s) {
  const S = A.storey(s), L = asg.units.find(u => u.role === 'lobby'); const f = L ? L.face : 0;
  let poly = S.inner.slice(); if (polyArea(poly) > 0) poly = poly.reverse();
  const y0 = storeyY(s), y1 = y0 + storeyH(s) - 0.55;
  return { poly, frame: frameOfFace(f), edges: S.edges, openings: S.openings, y0, y1, doors: [], yOff: y0 };
}

/* ------------------------------------------------------------------------------------------------ BUILDING ONE INTERIOR (a generator) */
function* buildUnit(lib, inp, type, seed, ctx, budget) {
  const t0 = performance.now();
  const U = new Unit({ ...inp, seed, meta: { type, era: ctx.era, style: ctx.style, biz: ctx.biz } });
  U.yBase = 0; U.storeyY = 0;
  // the openings on an upper storey are relative to that storey's floor
  if (inp.yOff) U.openings = inp.openings.map(o => ({ ...o, y0: o.y0 + inp.yOff, y1: o.y1 + inp.yOff, leaf: o.leaf ? { ...o.leaf, y0: o.leaf.y0 + inp.yOff, y1: o.leaf.y1 + inp.yOff } : null }));
  const gen = GEN[type]; if (!gen) throw new Error('interiors: no generator for ' + type);
  if (ctx.core) { const P = [[ctx.core[0], ctx.core[1]], [ctx.core[2], ctx.core[3]]].map(([x, z]) => U.toUV(x, z)); ctx.coreUV = [Math.min(P[0][0], P[1][0]), Math.min(P[0][1], P[1][1]), Math.max(P[0][0], P[1][0]), Math.max(P[0][1], P[1][1])]; }
  gen(U, { ...ctx, core: ctx.coreUV });
  yield;
  const rooms = U.buildShells(); yield;
  // the lettering: one canvas per interior (6 rows), a material of its own
  let signMat = null, signTex = null;
  if (U.letters.length) { const c = paintLettering(U.letters.concat(Array(LETTER_ROWS - U.letters.length).fill({ text: '', bg: '#222' }))); signTex = new THREE.CanvasTexture(c); signTex.colorSpace = THREE.SRGBColorSpace; signTex.anisotropy = 4; signMat = new THREE.MeshBasicMaterial({ map: signTex, toneMapped: true }); signMat.color.setScalar(0.85); }
  const fin = finishGB(U.gb, lib, rooms, { signMat }); let r; while (!(r = fin.next()).done) yield; const res = r.value;
  const doors = U.makeDoors(lib), DM = doorMeshes(lib, doors); res.group.add(DM.group);
  res.group.updateMatrixWorld(true);
  return { U, rooms, group: res.group, tris: res.tris, calls: res.calls + DM.calls, bytes: res.bytes + DM.bytes, doors, doorMeshes: DM, signMat, signTex, ms: performance.now() - t0, budget };
}

/* ------------------------------------------------------------------------------------------------ THE DATA
   assets/city/interiors/<section>.json is compact (tools/interiors/assign.js): expand() gives the full records addSection uses. */
const DOOR_KINDS = ['door', 'glass-door', 'glass-wall'];
export function expandAssignment(J) {
  if (J.expanded) return J; const lots = {};
  for (const [id, L] of Object.entries(J.lots)) {
    if (L.units) { lots[id] = L; continue; }   // already expanded (the gallery's own lots)
    if (!L.u) { lots[id] = { use: L.use, enter: false, why: L.why, units: [], doors: [] }; continue; }
    const doors = (L.d || []).map((a, i) => ({ id: 'd' + i, x0: a[0], z0: a[1], x1: a[2], z1: a[3], y0: a[4], y1: a[5], kind: DOOR_KINDS[a[6]], unit: a[7], derived: a[6] === 2, service: a[7] < 0, depth: a[8] }));
    const units = L.u.map((u, i) => ({ id: 'u' + i, role: u.r, type: u.t, face: u.f, bays: u.b, cells: u.c, seed: u.s, doors: doors.filter(d => d.unit === i).map(d => d.id),
      biz: u.z ? { k: u.z[0], n: u.z[1], h: u.z[2], ht: hoursText(u.z[2]) } : null, street: u.st || null, floor: u.y || 0 }));
    lots[id] = { use: L.use, style: L.st, storeys: L.s, W: L.W, D: L.D, units, doors, up: L.up || null, enter: true };
  }
  return { ...J, lots, expanded: true };
}

/* ------------------------------------------------------------------------------------------------ THE MANAGER */
export class Interiors {
  constructor(o = {}) {
    this.renderer = o.renderer || null; this.lib = library(this.renderer); this.scene = new THREE.Scene(); this.scene.name = 'interiors';
    this.root = new THREE.Group(); this.root.name = 'interiors root'; this.scene.add(this.root);
    this.lots = new Map(); this.grid = new Map(); this.cell = 32; this.current = null; this.job = null; this.budgetMs = o.budgetMs ?? BUDGET.buildMsPerFrame;
    this.lights = []; for (let k = 0; k < 3; k++) { const L = new THREE.PointLight(0xffe2b8, 0, 7, 2); L.visible = false; this.scene.add(L); this.lights.push(L); }
    this.time = { hour: 12, day: 3 }; this.setTime(this.time); this.envMap = null;
    if (this.renderer) { import('three/addons/environments/RoomEnvironment.js').then(({ RoomEnvironment }) => { const pm = new THREE.PMREMGenerator(this.renderer); this.envMap = pm.fromScene(new RoomEnvironment(), 0.04).texture; this.scene.environment = this.envMap; pm.dispose(); }).catch(() => {}); }
  }
  /* a section and its assignment: lots, their placement, their doors in the world */
  addSection(section, assign) {
    assign = expandAssignment(assign); const id = section.id; let n = 0;
    for (const lot of section.lots) { const a = assign.lots[lot.id]; if (!a || !lot.building) continue;
      const rec = { id: lot.id, section: id, lot, asg: a, at: lot.building.at, rot: lot.building.rot, doors: [] };
      const c = Math.cos(rec.rot), s = Math.sin(rec.rot), W = (x, z) => [rec.at[0] + c * x + s * z, rec.at[1] - s * x + c * z];
      for (const d of a.doors || []) { const mx = (d.x0 + d.x1) / 2, mz = (d.z0 + d.z1) / 2, [wx, wz] = W(mx, mz), u = a.units.find(q => q.doors.includes(d.id));
        const ex = d.x1 - d.x0, ez = d.z1 - d.z0, L = Math.hypot(ex, ez) || 1; let nx = ez / L, nz = -ex / L; // pick the normal pointing out of the footprint
        if (mx + nx * 0.5 > 0 && mx + nx * 0.5 < a.W && mz + nz * 0.5 > 0 && mz + nz * 0.5 < a.D) { nx = -nx; nz = -nz; }
        const [ox, oz] = [c * nx + s * nz, -s * nx + c * nz];
        rec.doors.push({ lot: lot.id, door: d.id, unit: u ? u.id : null, type: u ? u.type : null, name: u && u.biz ? u.biz.n : (lot.name || null), pos: [r2(wx), r2(d.y0), r2(wz)], out: [r2(ox), 0, r2(oz)], yaw: r2(Math.atan2(ox, oz)), w: r2(L), h: r2(d.y1 - d.y0), kind: d.kind, enterable: !d.service, hours: u && u.biz ? u.biz.h : null });
        n++; }
      this.lots.set(lot.id, rec);
      for (const dr of rec.doors) { const k = Math.floor(dr.pos[0] / this.cell) + ',' + Math.floor(dr.pos[2] / this.cell); if (!this.grid.has(k)) this.grid.set(k, []); this.grid.get(k).push(dr); }
    }
    return n;
  }
  /* the doors within r of a world position (no allocation when out is passed) */
  doorsNear(p, r = 5, out = []) { out.length = 0; const x0 = Math.floor((p[0] - r) / this.cell), x1 = Math.floor((p[0] + r) / this.cell), z0 = Math.floor((p[2] - r) / this.cell), z1 = Math.floor((p[2] + r) / this.cell);
    for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) { const L = this.grid.get(i + ',' + j); if (!L) continue; for (const d of L) { const dx = d.pos[0] - p[0], dz = d.pos[2] - p[2]; if (dx * dx + dz * dz <= r * r) out.push(d); } } return out; }
  /* enter a lot's unit through a door (or { unit } / { floor }) */
  enter(lotId, doorId, o = {}) {
    this.leave(); const rec = this.lots.get(lotId); if (!rec) throw new Error('interiors: no lot ' + lotId);
    const A = rec.A || (rec.A = analyse(rec.lot.building.spec)), asg = rec.asg;
    let unit = o.unit ? asg.units.find(u => u.id === o.unit) : asg.units.find(u => u.doors.includes(doorId));
    if (!unit && o.floor === undefined) throw new Error('interiors: the door ' + doorId + ' opens into nothing enterable');
    const ctx = this.ctxFor(rec, A, unit);
    let inp, type, seed;
    if (o.floor !== undefined && o.floor > 0) { const fam = asg.up?.fam; type = { office: 'office-floor', apartment: 'apartment-floor', hotel: 'hotel-floor', garage: 'garage-floor', loft: 'loft-floor' }[fam] || 'apartment-floor';
      const band = (asg.up?.plans || []).find(([a, b]) => o.floor >= a && o.floor <= b) || [0, 0, 1]; seed = band[2] ^ (o.floor * 2654435761 >>> 0) & 0xff; inp = floorInputs(A, asg, o.floor); ctx.floor = o.floor; ctx.core = coreOf(A, asg) || [A.W / 2 - 2, A.D / 2 - 2, A.W / 2 + 2, A.D / 2 + 2]; }
    else { inp = unitInputs(A, asg, unit); type = unit.type; seed = unit.seed; ctx.floor = 0; }
    const job = { rec, unit, type, floor: o.floor || 0, it: buildUnit(this.lib, inp, type, seed, ctx), done: false, t0: performance.now(), work: 0, frames: 0 };
    job.ready = new Promise(res => { job.resolve = res; });
    this.job = job; if (o.sync) { while (!this.step(1e9)); }
    return job;
  }
  ctxFor(rec, A, unit) { const asg = rec.asg; return { era: ERA[A.style] || 'prewar', style: A.style, storeys: A.storeys, lifts: asg.up?.lifts || 0, biz: unit?.biz || null, lotName: rec.lot.name || null, address: unit?.street || null }; }
  step(ms = this.budgetMs) {
    const j = this.job; if (!j || j.done) return true; const t0 = performance.now();
    while (performance.now() - t0 < ms) { const r = j.it.next(); if (r.done) { this.finish(j, r.value); return true; } }
    j.work += performance.now() - t0; j.frames++; return false;
  }
  finish(j, res) {
    j.work += 0; j.done = true; this.job = null;
    const g = res.group, c = Math.cos(j.rec.rot), s = Math.sin(j.rec.rot); void c; void s;
    const holder = new THREE.Group(); holder.name = 'interior ' + j.rec.id + ' ' + j.type; holder.position.set(j.rec.at[0], this.groundY || 0, j.rec.at[1]); holder.rotation.y = j.rec.rot; holder.add(g); this.root.add(holder); holder.updateMatrixWorld(true);
    this.current = { ...res, holder, rec: j.rec, type: j.type, floor: j.floor, unit: j.unit, buildMs: res.ms, buildFrames: j.frames };
    j.resolve(this.current);
  }
  leave() {
    if (this.job) { this.job = null; } this.leaveWhole();
    const C = this.current; if (!C) return;
    C.holder.removeFromParent(); C.group.traverse(o => { if (o.isMesh) o.geometry.dispose(); });
    C.doorMeshes.dispose(); if (C.signTex) C.signTex.dispose(); if (C.signMat) C.signMat.dispose();
    for (const L of this.lights) { L.visible = false; L.intensity = 0; }
    this.current = null;
  }
  /* every unit of a lot's ground floor at once (an inspection view, not for the game: the game builds only the room it is in) */
  buildWhole(lotId) {
    this.leave(); const rec = this.lots.get(lotId), A = rec.A || (rec.A = analyse(rec.lot.building.spec)), hold = new THREE.Group(); hold.name = 'whole ground floor ' + lotId;
    hold.position.set(rec.at[0], 0, rec.at[1]); hold.rotation.y = rec.rot; const parts = [];
    for (const u of rec.asg.units) { if (!u.cells) continue; const it = buildUnit(this.lib, unitInputs(A, rec.asg, u), u.type, u.seed, { ...this.ctxFor(rec, A, u), floor: 0 }); let r; while (!(r = it.next()).done); hold.add(r.value.group); parts.push(r.value); }
    this.root.add(hold); hold.updateMatrixWorld(true); this.whole = { hold, parts };
    return { units: parts.length, tris: parts.reduce((a, p) => a + p.tris, 0) };
  }
  leaveWhole() { const W = this.whole; if (!W) return; W.hold.removeFromParent(); for (const p of W.parts) { p.group.traverse(o => { if (o.isMesh && !o.isInstancedMesh) o.geometry.dispose(); }); p.doorMeshes.dispose(); if (p.signTex) p.signTex.dispose(); if (p.signMat) p.signMat.dispose(); } this.whole = null; }
  /* the lift: floors of the current lot, and going to one */
  floors() { const C = this.current; if (!C) return []; const up = C.rec.asg.up; const out = [{ n: 0, label: 'Ground (lobby)' }]; if (up && !up.none) for (let k = up.floors[0]; k <= up.floors[1]; k++) out.push({ n: k, label: 'Floor ' + (k + 1) }); return out; }
  goFloor(n, o = {}) { const C = this.current; if (!C) return null; const lot = C.rec.id; if (n === 0) { const L = C.rec.asg.units.find(u => u.role === 'lobby'); return this.enter(lot, null, { unit: L ? L.id : C.rec.asg.units[0].id, ...o }); } return this.enter(lot, null, { floor: n, ...o }); }
  /* each frame: the build slice, the doors, the few real lights near the camera */
  update(dt, cam) {
    this.step(); const C = this.current; if (!C) return;
    let moved = false; for (const d of C.doors) if (d.update(dt)) moved = true; if (moved) C.doorMeshes.sync(false);
    if (cam) { const p = new THREE.Vector3(); const inv = new THREE.Matrix4().copy(C.holder.matrixWorld).invert(); p.copy(cam.position).applyMatrix4(inv);
      const all = []; for (const R of C.rooms) for (const L of R.lights) all.push(L);
      all.sort((a, b) => ((a.p[0] - p.x) ** 2 + (a.p[2] - p.z) ** 2) - ((b.p[0] - p.x) ** 2 + (b.p[2] - p.z) ** 2));
      for (let k = 0; k < this.lights.length; k++) { const L = this.lights[k], s = all[k]; if (!s) { L.visible = false; continue; } L.visible = true; L.position.set(s.p[0], s.p[1], s.p[2]).applyMatrix4(C.holder.matrixWorld); L.color.setRGB(s.c[0], s.c[1], s.c[2]); L.intensity = Math.min(3, s.I * 0.35) * UNI.uLamp.value; } }
  }
  /* the clock: the sky through the windows, and the lamps on while the place is open (or someone is home) */
  setTime(t) { this.time = { ...this.time, ...t }; const h = this.time.hour, sky = Math.max(0, Math.min(1, (Math.min(h - 6.3, 18.6 - h)) / 1.2)); UNI.uSky.value = 0.03 + 0.97 * sky; this.setLights(this.lightsOn ?? true); return this; }
  setLights(on) { this.lightsOn = on; UNI.uFix.value = on ? 1 : 0.04; UNI.uLamp.value = on ? 1 : 0; }
  /* collision for the walk: segments (walls with gaps where doors are open) and boxes, in the world */
  colliders() {
    const C = this.current; if (!C) return { segs: [], boxes: [] }; const M = C.holder.matrixWorld, v = new THREE.Vector3(), W = (x, z) => { v.set(x, 0, z).applyMatrix4(M); return [r2(v.x), r2(v.z)]; };
    const segs = [], boxes = [];
    for (const R of C.rooms) { const P = R.poly; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.05) continue;
      const W2 = C.U.rooms.find(q => q.poly === P)?.walls[i]; const gaps = (W2 ? W2.open : []).filter(o => o.door && o.y0 < R.y0 + 0.4).map(o => [o.t0, o.t1]).sort((p, q) => p[0] - q[0]);
      let s = 0; for (const [g0, g1] of gaps) { if (g0 > s) segs.push([...W(a[0] + (b[0] - a[0]) * s / L, a[1] + (b[1] - a[1]) * s / L), ...W(a[0] + (b[0] - a[0]) * g0 / L, a[1] + (b[1] - a[1]) * g0 / L), R.y0, R.y1]); s = Math.max(s, g1); }
      if (s < L) segs.push([...W(a[0] + (b[0] - a[0]) * s / L, a[1] + (b[1] - a[1]) * s / L), ...W(b[0], b[1]), R.y0, R.y1]); } }
    for (const d of C.doors) if (d.open < 0.5 && !d.lift) segs.push([...W(...d.a), ...W(...d.b), d.y0, d.y1]);
    for (const s of C.U.solids) { const [x, z] = W(s.x, s.z); boxes.push({ x, z, w: s.w, d: s.d, h: s.h, y: s.y, yaw: s.yaw + C.rec.rot, name: s.name }); }
    return { segs, boxes };
  }
  /* the anchors for the people simulation, in the world */
  anchors() { const C = this.current; if (!C) return []; const v = new THREE.Vector3(); return C.U.anchors.map(a => { v.set(a.pos[0], a.pos[1], a.pos[2]).applyMatrix4(C.holder.matrixWorld); return { ...a, pos: [r2(v.x), r2(v.y), r2(v.z)], yaw: r2(a.yaw + C.rec.rot), lot: C.rec.id }; }); }
  /* staff for a business: a seeded list (names from the signs kit's lists when given) */
  staffOf(lotId, unitId, names = null) { const rec = this.lots.get(lotId), u = rec && rec.asg.units.find(q => q.id === unitId); if (!u) return []; return staffList(u, names); }
  stats() { const C = this.current; if (!C) return null; return { lot: C.rec.id, type: C.type, floor: C.floor, tris: C.tris, calls: C.calls, MB: +(C.bytes / 1e6).toFixed(2), buildMs: Math.round(C.buildMs), buildFrames: C.buildFrames, rooms: C.rooms.length, anchors: C.U.anchors.length, doors: C.doors.length, protos: protoCount() }; }
  dispose() { this.leave(); this.lib.dispose(); if (this.envMap) this.envMap.dispose(); for (const L of this.lights) L.dispose(); }
}
const STAFF_FIRST = ['Rosa', 'Sal', 'Benny', 'Lou', 'Marge', 'Vinnie', 'Dot', 'Gus', 'Nell', 'Artie', 'Ida', 'Tony', 'Flo', 'Mac', 'Bea', 'Hank', 'Lena', 'Omar', 'Priya', 'Theo', 'June', 'Ray', 'Maya', 'Eli'];
const STAFF_ROLES = { restaurant: ['host', 'server', 'server', 'cook', 'dishwasher'], diner: ['cook', 'server', 'server'], cafe: ['barista', 'barista'], bar: ['bartender', 'bartender', 'doorman'], counter: ['counter', 'counter', 'cook'], grocery: ['cashier', 'stock'],
  bank: ['teller', 'teller', 'teller', 'manager', 'guard'], 'hotel-lobby': ['reception', 'reception', 'concierge', 'bellhop', 'doorman'], 'office-lobby': ['security', 'security'], 'apartment-lobby': ['super'], pharmacy: ['pharmacist', 'cashier'], 'theatre-foyer': ['usher', 'usher', 'concessions', 'house manager'], 'box-office': ['box office', 'box office'] };
export function staffList(u, names) { const r = (() => { let a = (u.seed >>> 0) || 1; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })();
  const roles = STAFF_ROLES[u.type] || ['owner', 'clerk']; const N = names || STAFF_FIRST; return roles.map(role => ({ name: N[Math.floor(r() * N.length)], role, hours: u.biz ? u.biz.ht : null })); }

/* ------------------------------------------------------------------------------------------------ THE EXTERIOR, cut for a visit
   The kit's own building with the visited storey's glass and door leaves left out (so the room behind shows through and its
   doors can open), as a merged LOD-less group. The engine's pool keeps drawing every other building. A pool-level switch for
   this belongs in the kit (docs/city-interiors.md, "changes needed"). */
export function exteriorFor(spec, storey = 0, o = {}) {
  const plan = KIT.planBuilding(spec), y = storeyY(storey);
  // the storey's pieces (only those over o.region [x0, z0, x1, z1] in the building frame, when given: the unit being visited)
  const inReg = p => { if (!o.region) return true; const s = KIT.segment(p.id), L = s.row.startsWith('corner') ? 3 : 3, mx = p.o[0] + p.a[0] * L, mz = p.o[2] + p.a[1] * L, [x0, z0, x1, z1] = o.region; return mx > x0 - 0.5 && mx < x1 + 0.5 && mz > z0 - 3.5 && mz < z1 + 3.5 || (s.row.startsWith('corner') && (() => { const ex = p.o[0] + p.a[0] * 6, ez = p.o[2] + p.a[1] * 6; return ex > x0 - 0.5 && ex < x1 + 0.5 && ez > z0 - 0.5 && ez < z1 + 0.5; })()); };
  const cutP = plan.placements.filter(p => Math.abs(p.o[1] - y) < 1e-3 && /ground|upper/.test((KIT.segment(p.id) || {}).row) && inReg(p));
  const keepP = plan.placements.filter(p => !cutP.includes(p));
  const a = new KIT.Batch().add({ ...plan, placements: keepP }, o.x || 0, o.z || 0, o.rot || 0).buildFull();
  const b = new KIT.Batch().add({ ...plan, placements: cutP }, o.x || 0, o.z || 0, o.rot || 0).buildFull();
  const doorCell = 64 + KIT.cellIndex('door');
  const cut = [];
  for (const m of [...b.children]) { if (m.name === 'city-glass') { m.name = 'cut glass'; cut.push(m); continue; }
    const g = m.geometry, misc = g.getAttribute('aMisc'), I = g.index.array, keep = [], leaf = []; for (let t = 0; t < I.length; t += 3) (misc.getX(I[t]) !== doorCell ? keep : leaf).push(I[t], I[t + 1], I[t + 2]);
    g.setIndex(keep); if (leaf.length) { const g2 = g.clone(); g2.setIndex(leaf); const m2 = new THREE.Mesh(g2, m.material); m2.name = 'cut door leaves'; b.add(m2); cut.push(m2); } }
  const grp = new THREE.Group(); grp.name = 'exterior (cut)'; grp.add(a, b);
  // cut(true): the storey's glass and door leaves hidden (the interior is in); cut(false): the kit's own glass (nothing inside yet)
  grp.userData.cut = on => { for (const m of cut) m.visible = !on; }; grp.userData.cut(false); return grp;
}

/* ------------------------------------------------------------------------------------------------ THE GALLERY: any type on a real kit building
   type, size: [bays, depth cells], style, seed → { lot, asg } as if the type stood in a section (the kit's real openings). */
export function galleryLot(type, size = [2, 3], style = 'tenement', seed = 1, o = {}) {
  const upper = TYPES[type]?.upper, lobby = /lobby|foyer|brownstone|garage/.test(type) || upper;
  const [bw, dd] = size, w = Math.max(2, lobby ? bw + 2 : 2 * bw + 1), d = Math.max(2, dd + 1), storeys = upper ? Math.max(4, o.storeys || 8) : o.storeys || (style === 'brownstone' ? 4 : 6);
  for (let k = 0; k < 40; k++) {
    const sd = seed * 97 + k, spec = { style, w: Math.max(w, upper ? 4 : w), d: Math.max(d, upper ? 4 : d), storeys, seed: sd, faces: ['street', 'party', 'back', 'party'], lettering: false, roofItems: true };
    const lot = { id: 'g-' + type + '-' + sd, use: { 'hotel-lobby': 'hotel', 'office-lobby': 'office', 'apartment-lobby': 'apartments', 'theatre-foyer': 'theatre-front', brownstone: 'townhouse', garage: 'garage', 'office-floor': 'office', 'hotel-floor': 'hotel', 'apartment-floor': 'apartments' }[type] || 'shop', name: o.name || null,
      building: { spec, at: [0, 0], rot: 0 } };
    const A = analyse(spec), G = A.storey(0), bays = G.bays.filter(b => b.face === 0);
    const doorBay = b => G.openings.some(op => op.door && op.edge === G.edges.findIndex(e => e.face === 0) && (() => { const e = G.edges[op.edge], m = (op.t0 + op.t1) / 2, px = e.a[0] + e.d[0] * m; return px <= Math.max(b.x0, b.x1) + 0.01 && px >= Math.min(b.x0, b.x1) - 0.01; })());
    let pick;
    if (lobby && !upper) { const e = bays.filter(b => b.role === 'entrance' && doorBay(b)); if (!e.length) continue; const m = e[0].bay, lo = Math.max(0, m - Math.floor((bw - 1) / 2)); pick = bays.filter(b => b.bay >= lo && b.bay < lo + bw); }
    else if (upper) { const e = bays.filter(b => b.role === 'entrance' && doorBay(b)); if (!e.length) continue; pick = e.slice(0, 1); }
    else { const run = []; for (const b of bays) { if (!(b.role === 'shopfront' || b.role === 'arcade') ) { if (run.length >= bw) break; run.length = 0; continue; } run.push(b); if (run.length >= bw) break; } if (run.length < bw || !run.some(doorBay)) continue; pick = run.slice(0, bw); }
    const cols = pick.map(b => Math.round(A.W / BAY) - 1 - b.bay), cells = [Math.min(...cols), 0, Math.max(...cols) + 1, Math.min(dd, type === 'office-lobby' ? 3 : type === 'hotel-lobby' ? 4 : 99, Math.round(A.D / BAY) - (upper ? 1 : 0))];
    const doors = []; const fe = G.edges.findIndex(e => e.face === 0);
    G.openings.forEach((op, i) => { if (!op.door || op.edge !== fe) return; const e = G.edges[op.edge], L = op.leaf, m = (op.t0 + op.t1) / 2, px = e.a[0] + e.d[0] * m; if (px < cells[0] * BAY || px > cells[2] * BAY) return;
      const p0 = [e.a[0] + e.d[0] * L.t0, e.a[1] + e.d[1] * L.t0], p1 = [e.a[0] + e.d[0] * L.t1, e.a[1] + e.d[1] * L.t1];
      doors.push({ id: 'd' + doors.length, o: i, unit: 0, kind: op.kind, derived: !!op.derived, x0: r2(p0[0] + e.n[0] * op.depth), z0: r2(p0[1] + e.n[1] * op.depth), x1: r2(p1[0] + e.n[0] * op.depth), z1: r2(p1[1] + e.n[1] * op.depth), y0: L.y0, y1: L.y1, depth: op.depth }); });
    const gtype = upper ? { 'office-floor': 'office-lobby', 'hotel-floor': 'hotel-lobby', 'apartment-floor': 'apartment-lobby' }[type] : type;
    const unit = { id: 'u0', role: lobby ? 'lobby' : 'biz', type: gtype, face: 0, bays: pick.map(b => b.bay), cells, seed: seedOf('gallery', type, seed) >>> 0, doors: doors.map(d => d.id), biz: o.biz || null, street: o.street || 'Marquee Avenue', floor: Math.min(...doors.map(d => d.y0)) };
    const asg = { use: lot.use, style, storeys, W: A.W, D: A.D, units: [unit], doors, up: upper || lobby ? { fam: { 'office-floor': 'office', 'hotel-floor': 'hotel', 'apartment-floor': 'apartment' }[type] || 'apartment', floors: [1, storeys - 1], plans: [[1, storeys - 1, seed]], lifts: storeys >= 7 ? 2 : 0 } : null, enter: true };
    return { lot, asg, A, tries: k };
  }
  return null;
}
export { inPoly, insetConvex, GB };
