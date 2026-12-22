/* THE BUILDING INSIDES: ROOMS  (assets/city/interiors/rooms.js)
   The framework every interior type is written in. A UNIT (a shop, a lobby, a floor) is a convex polygon in the building
   frame; the type generator works in the unit's own frame: u along the street face, v inward from it (v = 0 is the inner
   face of the front wall). It may SPLIT the unit into rooms (a kitchen behind a dining room, a bathroom off a bedroom): each
   room is clipped to the unit's polygon, so chamfered and rounded corners carry through. A room knows its walls: every edge
   that lies along the building's face carries the kit's real openings (read in plan.js), every partition carries the doors
   put in it. Furniture goes in through place(), which keeps an occupancy grid (0.25 m) so nothing blocks a door or the
   way between doors, and records the footprint for collision and the anchors for the people simulation. */
import * as THREE from 'three';
import { GB, shell, makeDoor, WHITE, col, strip } from './build.js';
import { proto, PROPS, LIGHT, Rand, PAL } from './props.js';
import { clipConvex, rectPoly, inPoly, polyArea, WALL_T, PART_T, r2 } from './plan.js';

const OCC = 0.25;
export class Unit {
  /* poly: the unit's polygon (building frame); frame: { O: [x,z], u: [ux,uz], v: [vx,vz] }; outline/edges/openings: the storey's
     (plan.js storeyOf); y0, y1: floor and ceiling; doors: the street doors that open into it ({ a: [x,z], b: [x,z], y0, y1, kind,
     opening index, id }); seed; meta: { type, era, style, biz, lot }. */
  constructor(o) {
    Object.assign(this, o); this.gb = o.gb || new GB(); this.r = new Rand(o.seed || 1); this.rooms = []; this.doorObjs = []; this.anchors = []; this.solids = []; this.lifts = []; this.stairs = [];
    this.innerDoors = []; this.signs = []; this.letters = [];
    const P = o.poly.map(([x, z]) => this.toUV(x, z)); this.U0 = Math.min(...P.map(p => p[0])); this.U1 = Math.max(...P.map(p => p[0])); this.V0 = Math.min(...P.map(p => p[1])); this.V1 = Math.max(...P.map(p => p[1]));
  }
  toUV(x, z) { const { O, u, v } = this.frame; const dx = x - O[0], dz = z - O[1]; return [dx * u[0] + dz * u[1], dx * v[0] + dz * v[1]]; }
  to(u, v) { const { O, u: U, v: V } = this.frame; return [O[0] + U[0] * u + V[0] * v, O[1] + U[1] * u + V[1] * v]; }
  dir(du, dv) { const { u: U, v: V } = this.frame; return [U[0] * du + V[0] * dv, U[1] * du + V[1] * dv]; }
  yaw(du, dv) { const d = this.dir(du, dv); return Math.atan2(d[0], d[1]); }        // a prop's front (+z) turned to face (du, dv)
  get W() { return this.U1 - this.U0; } get D() { return this.V1 - this.V0; }

  /* a room over the uv rectangle (clipped to the unit); fin: its finishes. Returns the room. */
  room(u0, v0, u1, v1, fin, kind = 'main', opt = {}) {
    const pts = [this.to(u1, v0), this.to(u0, v0), this.to(u0, v1), this.to(u1, v1)];
    let poly = clipConvex(polyArea(pts) < 0 ? pts : pts.slice().reverse(), this.poly);
    if (polyArea(poly) > 0) poly = poly.slice().reverse();
    const R = { id: this.rooms.length, kind, u0, v0, u1, v1, poly, y0: opt.y0 ?? this.y0, y1: opt.y1 ?? this.y1, fin, lights: [], windows: [], occ: null, places: [], ambDay: opt.ambDay, ambNight: opt.ambNight, unit: this };
    R.walls = this.wallsOf(R);
    // occupancy: cells outside the polygon are blocked
    const nu = Math.max(1, Math.ceil((u1 - u0) / OCC)), nv = Math.max(1, Math.ceil((v1 - v0) / OCC)); R.occ = { nu, nv, a: new Uint8Array(nu * nv) };
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const [x, z] = this.to(Math.min(u1 - 0.06, u0 + (i + 0.5) * OCC), Math.min(v1 - 0.06, v0 + (j + 0.5) * OCC)); if (!inPoly(poly, x, z)) R.occ.a[j * nu + i] = 1; }
    this.rooms.push(R); return R;
  }
  /* the exterior openings along each edge of a room's polygon: the storey's openings on the outline edge it runs along */
  wallsOf(R) {
    const out = [], P = R.poly;
    for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length], ex = b[0] - a[0], ez = b[1] - a[1], L = Math.hypot(ex, ez), dx = ex / L, dz = ez / L;
      const W = { open: [], ext: false, L, a, b, dx, dz };
      for (let k = 0; k < (this.edges || []).length; k++) {
        const e = this.edges[k]; if (Math.abs(e.d[0] * dx + e.d[1] * dz) < 0.995) continue;
        const da = (a[0] - e.a[0]) * e.n[0] + (a[1] - e.a[1]) * e.n[1], db = (b[0] - e.a[0]) * e.n[0] + (b[1] - e.a[1]) * e.n[1];
        if (Math.abs(da - db) > 0.02 || da < 0.2 || da > 3.2) continue;
        W.ext = true; W.extDist = da;
        for (const o of this.openings) { if (o.edge !== k) continue;
          const P0 = [e.a[0] + e.d[0] * o.t0, e.a[1] + e.d[1] * o.t0], P1 = [e.a[0] + e.d[0] * o.t1, e.a[1] + e.d[1] * o.t1];
          let s0 = (P0[0] - a[0]) * dx + (P0[1] - a[1]) * dz, s1 = (P1[0] - a[0]) * dx + (P1[1] - a[1]) * dz; if (s0 > s1) [s0, s1] = [s1, s0];
          if (s1 < 0.05 || s0 > L - 0.05) continue;
          const d = da - o.depth;
          if (d > 0.65) continue;                                                     // a pane far out beyond a moved wall: solid here
          const rec = { t0: s0, t1: s1, y0: o.y0, y1: o.y1, d, kind: o.kind, door: o.door, src: o };
          if (o.leaf) { let l0 = (e.a[0] + e.d[0] * o.leaf.t0 - a[0]) * dx + (e.a[1] + e.d[1] * o.leaf.t0 - a[1]) * dz, l1 = (e.a[0] + e.d[0] * o.leaf.t1 - a[0]) * dx + (e.a[1] + e.d[1] * o.leaf.t1 - a[1]) * dz; if (l0 > l1) [l0, l1] = [l1, l0]; rec.leaf = { t0: l0, t1: l1, y0: o.leaf.y0, y1: o.leaf.y1 }; }
          W.open.push(rec); }
        break;
      }
      out.push(W);
    }
    return out;
  }
  /* split a room in two along u (at) or v (at); the partition gets a door at s (uv along the partition) if door !== false */
  split(R, axis, at, finB, kindB, door = { s: null, w: 0.9 }) {
    const t = PART_T / 2;
    const A = axis === 'v' ? [R.u0, R.v0, R.u1, at - t] : [R.u0, R.v0, at - t, R.v1], B = axis === 'v' ? [R.u0, at + t, R.u1, R.v1] : [at + t, R.v0, R.u1, R.v1];
    this.rooms.splice(this.rooms.indexOf(R), 1);
    const ra = this.room(...A, R.fin, R.kind, { y0: R.y0, y1: R.y1 }), rb = this.room(...B, finB || R.fin, kindB || 'back', { y0: R.y0, y1: R.y1 });
    if (door) { const s = door.s ?? (axis === 'v' ? (R.u0 + R.u1) / 2 : (R.v0 + R.v1) / 2), w = door.w || 0.9;
      const p0 = axis === 'v' ? [s - w / 2, at] : [at, s - w / 2], p1 = axis === 'v' ? [s + w / 2, at] : [at, s + w / 2];
      this.innerDoor(p0, p1, R.y0, Math.min(R.y0 + 2.15, R.y1 - 0.2), door.kind || 'panel', door.into === 'a' ? ra : rb, door); }
    return [ra, rb];
  }
  /* a door in a partition between two rooms (uv points on the partition's centre line) */
  innerDoor(p0, p1, y0, y1, kind, into, o = {}) {
    const a = this.to(...p0), b = this.to(...p1); let inn = this.dir(0, 1);
    if (into) { const cu = (into.u0 + into.u1) / 2, cv = (into.v0 + into.v1) / 2, mu = (p0[0] + p1[0]) / 2, mv = (p0[1] + p1[1]) / 2, tu = p1[0] - p0[0], tv = p1[1] - p0[1], L = Math.hypot(tu, tv) || 1;
      let nu = -tv / L, nv = tu / L; if ((cu - mu) * nu + (cv - mv) * nv < 0) { nu = -nu; nv = -nv; } inn = this.dir(nu, nv); }
    this.innerDoors.push({ a, b, y0, y1, kind, inn, locked: !!o.locked, label: o.label || null, lift: !!o.lift, stair: !!o.stair, leafCol: o.leafCol, id: 'i' + this.innerDoors.length, solidOpening: !!o.opening });
    return this.innerDoors[this.innerDoors.length - 1];
  }
  /* occupancy: is the uv rectangle free in room R? mark it */
  cells(R, u0, v0, u1, v1) { const o = R.occ; return [Math.max(0, Math.floor((u0 - R.u0) / OCC)), Math.max(0, Math.floor((v0 - R.v0) / OCC)), Math.min(o.nu - 1, Math.ceil((u1 - R.u0) / OCC) - 1), Math.min(o.nv - 1, Math.ceil((v1 - R.v0) / OCC) - 1)]; }
  // the approach to every door (both sides, 0.9 m deep, its width + 0.3): nothing may stand there
  doorZones() { const Z = []; const add = (a, b, inn) => { const A = this.toUV(...a), B = this.toUV(...b), [iu, iv] = (() => { const d = inn, U2 = this.frame.u, V2 = this.frame.v; return [d[0] * U2[0] + d[1] * U2[1], d[0] * V2[0] + d[1] * V2[1]]; })();
      const u0 = Math.min(A[0], B[0]), u1 = Math.max(A[0], B[0]), v0 = Math.min(A[1], B[1]), v1 = Math.max(A[1], B[1]), al = Math.abs(iu) > Math.abs(iv);
      Z.push(al ? [u0 - 1.1, v0 - 0.3, u1 + 1.1, v1 + 0.3] : [u0 - 0.3, v0 - 1.1, u1 + 0.3, v1 + 1.1]); };
    for (const d of this.doors) add(d.a, d.b, this.dir(0, 1)); for (const d of this.innerDoors) add(d.a, d.b, d.inn); return Z; }
  inDoorZone(u0, v0, u1, v1) { for (const z of this.doorZones()) if (u0 < z[2] && u1 > z[0] && v0 < z[3] && v1 > z[1]) return true; return false; }
  free(R, u0, v0, u1, v1) { if (this.inDoorZone(u0, v0, u1, v1)) return false; return this.free0(R, u0, v0, u1, v1); }
  free0(R, u0, v0, u1, v1) { if (u0 < R.u0 - 0.01 || v0 < R.v0 - 0.01 || u1 > R.u1 + 0.01 || v1 > R.v1 + 0.01) return false; const [i0, j0, i1, j1] = this.cells(R, u0 + 0.02, v0 + 0.02, u1 - 0.02, v1 - 0.02); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (R.occ.a[j * R.occ.nu + i]) return false; return true; }
  mark(R, u0, v0, u1, v1, val = 2) { const [i0, j0, i1, j1] = this.cells(R, u0 + 0.02, v0 + 0.02, u1 - 0.02, v1 - 0.02); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (R.occ.a[j * R.occ.nu + i] !== 1) R.occ.a[j * R.occ.nu + i] = val; }
  keep(R, u0, v0, u1, v1) { this.mark(R, u0, v0, u1, v1, 3); }                         // a walkway: nothing may stand here
  /* place a prop: its footprint centred at (u, v), its front facing (fu, fv). opt: { y, tint, solid (default true), check (default true), pad } */
  place(R, name, p, u, v, fu = 0, fv = 1, opt = {}) {
    const q = proto(name, p), [w, d, h] = q.size, rot = Math.abs(fu) > Math.abs(fv);
    const hw = (rot ? d : w) / 2, hd = (rot ? w : d) / 2, pad = opt.pad ?? 0;
    if (opt.check !== false && !(opt.noZone ? this.free0 : this.free).call(this, R, u - hw - pad, v - hd - pad, u + hw + pad, v + hd + pad)) return null;
    if (opt.check === false && !opt.force && opt.solid !== false && q.size[2] > 0.25 && (opt.y ?? R.y0) < R.y0 + 1.2 && this.inDoorZone(u - hw, v - hd, u + hw, v + hd)) return null;
    if (opt.check !== false || opt.markAnyway) this.mark(R, u - hw, v - hd, u + hw, v + hd, opt.solid === false ? 4 : 2);
    const [x, z] = this.to(u, v), y = opt.y ?? R.y0, yaw = this.yaw(fu, fv);
    const m = new THREE.Matrix4().makeRotationY(yaw); m.setPosition(x, y, z);
    this.gb.stamp(q, m, opt.tint);
    const rec = { name, x, z, y, yaw, w, d, h, room: R.id, u, v, fu, fv };
    if (opt.solid !== false && h > 0.25 && y < R.y0 + 1.2) this.solids.push(rec);
    R.places.push(rec); return rec;
  }
  /* a lamp hung from the ceiling (or a wall lamp at y): adds its light to the room's bake */
  lamp(R, name, p, u, v, opt = {}) {
    const [x, z] = this.to(u, v), y = opt.y ?? R.y1, yaw = this.yaw(opt.fu ?? 0, opt.fv ?? 1);
    const m = new THREE.Matrix4().makeRotationY(yaw); m.setPosition(x, y, z); this.gb.stamp(proto(name, p), m, opt.tint);
    const L = LIGHT[name]; if (L) { const drop = name.startsWith('pendant') || name === 'chandelier' ? (p.L || 0.8) + L[3] * 0.3 : L[3];
      const fwd = this.dir(opt.fu ?? 0, opt.fv ?? 1), off = name === 'sconce' ? 0.15 : 0;
      R.lights.push({ p: [x + fwd[0] * off, y - drop, z + fwd[1] * off], c: p.lc || L[1], I: (opt.I ?? 1) * L[2], kind: L[0] }); }
    if (opt.rose && R.fin.ceil === 'plaster') { const g = this.gb; g.push(new THREE.Matrix4().makeTranslation(x, y - 0.012, z)); g.box('paint', -0.18, 0, -0.18, 0.18, 0.012, 0.18, R.fin.ceilCol || WHITE); g.box('paint', -0.11, -0.02, -0.11, 0.11, 0, 0.11, R.fin.ceilCol || WHITE); g.pop(); }
  }
  /* a contact shadow under a footprint (uv centre, size) */
  shadow(R, u, v, w, d, k = 1) { const [x, z] = this.to(u, v), D = this.dir(1, 0), E = this.dir(0, 1), y = R.y0 + 0.004;
    const P = [[-w / 2 * k, -d / 2 * k], [w / 2 * k, -d / 2 * k], [w / 2 * k, d / 2 * k], [-w / 2 * k, d / 2 * k]].map(([a, b]) => [x + D[0] * a + E[0] * b, y, z + D[1] * a + E[1] * b]);
    this.gb.facing('shadow', P, [0, 1, 0], WHITE, [[0, 0], [1, 0], [1, 1], [0, 1]]); }
  /* something flat on a wall: the frame of a wall (which: 'front' | 'back' | 'left' | 'right') → fn(F, L) with the room's wall frame */
  onWall(R, which, s, y, name, p = {}, opt = {}) {
    const [u, v, fu, fv] = which === 'back' ? [s, R.v1, 0, -1] : which === 'front' ? [s, R.v0, 0, 1] : which === 'left' ? [R.u0, s, 1, 0] : [R.u1, s, -1, 0];
    return this.place(R, name, p, u + fu * (opt.off ?? 0.01), v + fv * (opt.off ?? 0.01), fu, fv, { y: R.y0 + y, check: false, solid: false, ...opt });
  }
  anchor(kind, x, y, z, yaw, extra = {}) { const a = { id: 'a' + this.anchors.length, kind, pos: [r2(x), r2(y), r2(z)], yaw: r2(yaw), ...extra }; this.anchors.push(a); return a; }
  anchorUV(R, kind, u, v, fu, fv, extra) { const [x, z] = this.to(u, v); return this.anchor(kind, x, R.y0, z, this.yaw(fu, fv), extra); }
  /* is there a window (an exterior opening) along the room's wall at s? */
  wallOpenings(R, which) { const i = this.edgeIndex(R, which); return i < 0 ? [] : R.walls[i].open; }
  edgeIndex(R, which) { // the polygon edge facing a side of the uv rectangle
    const want = which === 'front' ? [0, -1] : which === 'back' ? [0, 1] : which === 'left' ? [-1, 0] : [1, 0], wd = this.dir(...want);
    let best = -1, bd = -2; R.poly.forEach((a, i) => { const b = R.poly[(i + 1) % R.poly.length], ex = b[0] - a[0], ez = b[1] - a[1], L = Math.hypot(ex, ez); if (L < 0.5) return;
      const sg = polyArea(R.poly) < 0 ? 1 : -1, nx = -sg * ez / L, nz = sg * ex / L, dd = nx * wd[0] + nz * wd[1]; if (dd > bd) { bd = dd; best = i; } }); return bd > 0.9 ? best : -1; }
  /* uv spans of a wall free of openings and doors (for shelving and pictures): [[s0, s1]…] in the wall's uv coordinate */
  wallSpans(R, which, minLen = 0.8) {
    const ops = this.wallOpenings(R, which).map(o => this.edgeSToUV(R, which, o.t0, o.t1));
    for (const d of this.innerDoors) { const A = this.toUV(...d.a), B = this.toUV(...d.b); if (which === 'back' && Math.abs(A[1] - R.v1) < 0.2 && Math.abs(B[1] - R.v1) < 0.2) ops.push([Math.min(A[0], B[0]), Math.max(A[0], B[0])]);
      if (which === 'front' && Math.abs(A[1] - R.v0) < 0.2 && Math.abs(B[1] - R.v0) < 0.2) ops.push([Math.min(A[0], B[0]), Math.max(A[0], B[0])]);
      if (which === 'left' && Math.abs(A[0] - R.u0) < 0.2 && Math.abs(B[0] - R.u0) < 0.2) ops.push([Math.min(A[1], B[1]), Math.max(A[1], B[1])]);
      if (which === 'right' && Math.abs(A[0] - R.u1) < 0.2 && Math.abs(B[0] - R.u1) < 0.2) ops.push([Math.min(A[1], B[1]), Math.max(A[1], B[1])]); }
    const lo = which === 'front' || which === 'back' ? R.u0 : R.v0, hi = which === 'front' || which === 'back' ? R.u1 : R.v1;
    ops.sort((a, b) => a[0] - b[0]); const out = []; let s = lo + 0.1;
    for (const [a, b] of ops) { if (a - 0.15 - s >= minLen) out.push([s, a - 0.15]); s = Math.max(s, b + 0.15); }
    if (hi - 0.1 - s >= minLen) out.push([s, hi - 0.1]);
    return out;
  }
  edgeSToUV(R, which, t0, t1) { const i = this.edgeIndex(R, which); const a = R.poly[i], b = R.poly[(i + 1) % R.poly.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const p0 = this.toUV(a[0] + (b[0] - a[0]) * t0 / L, a[1] + (b[1] - a[1]) * t0 / L), p1 = this.toUV(a[0] + (b[0] - a[0]) * t1 / L, a[1] + (b[1] - a[1]) * t1 / L);
    const k = which === 'front' || which === 'back' ? 0 : 1; return [Math.min(p0[k], p1[k]), Math.max(p0[k], p1[k])]; }
  /* the street doors' approach: keep a walkway in from each door to depth d (so the route in stays open) */
  keepDoors(R, d = 1.6) { for (const D of this.doors) { const A = this.toUV(...D.a), B = this.toUV(...D.b); const u0 = Math.min(A[0], B[0]) - 0.3, u1 = Math.max(A[0], B[0]) + 0.3, vd = Math.max(A[1], B[1]);
      if (vd < R.v0 + 1.2 && u1 > R.u0 && u0 < R.u1) this.keep(R, u0, R.v0, u1, Math.max(vd, R.v0) + d); } }
  /* the way between two uv points (an L of keep-cells, 1.1 m wide) */
  keepPath(R, a, b, w = 1.1) { this.keep(R, Math.min(a[0], b[0]) - w / 2, a[1] - w / 2, Math.max(a[0], b[0]) + w / 2, a[1] + w / 2); this.keep(R, b[0] - w / 2, Math.min(a[1], b[1]) - w / 2, b[0] + w / 2, Math.max(a[1], b[1]) + w / 2); }

  /* BUILD: every room's shell, the doors, the lettering → into gb; returns the bake's rooms */
  buildShells() {
    const bakeRooms = [];
    for (const R of this.rooms) {
      // the inner doors on this room's edges become openings
      R.walls.forEach((W, i) => { for (const d of this.innerDoors) {
        const ex = W.b[0] - W.a[0], ez = W.b[1] - W.a[1], L = W.L; const off = p => Math.abs((p[0] - W.a[0]) * ez - (p[1] - W.a[1]) * ex) / L;
        if (off(d.a) > PART_T * 0.75 || off(d.b) > PART_T * 0.75) continue;
        let s0 = ((d.a[0] - W.a[0]) * ex + (d.a[1] - W.a[1]) * ez) / L, s1 = ((d.b[0] - W.a[0]) * ex + (d.b[1] - W.a[1]) * ez) / L; if (s0 > s1) [s0, s1] = [s1, s0];
        if (s1 < 0 || s0 > L) continue;
        W.open.push({ t0: s0, t1: s1, y0: d.y0, y1: d.y1, d: PART_T / 2, kind: 'inner', door: true }); } });
      shell(this.gb, R, R);
      const area = Math.max(4, (R.u1 - R.u0) * (R.v1 - R.v0)), fix = R.lights.reduce((s, L) => s + L.I, 0), sky = R.windows.reduce((s, w) => s + w.area * w.L, 0);
      bakeRooms.push({ poly: R.poly, y0: R.y0, y1: R.y1, lights: R.lights, windows: R.windows, ambDay: R.ambDay, ambNight: R.ambNight, bounceD: Math.min(0.35, 0.05 + sky / area * 0.25), bounceN: Math.min(0.4, fix / area * 0.18) });
    }
    return bakeRooms;
  }
  makeDoors(lib) {
    const out = [];
    for (const D of this.doors) {   // street doors: glass or panelled, opening inward
      const inn = this.dir(0, 1), kind = D.kind === 'door' ? (this.meta.style === 'glass' || this.meta.style === 'modern' ? 'glass' : 'panel') : 'glass';
      const d = makeDoor(lib, { a: D.a, b: D.b, y0: D.y0, y1: D.y1, inward: inn, kind, metalCol: this.meta.era === 'modern' ? [0.7, 0.72, 0.74] : PAL.bronze.map(v => v * 1.6), leafCol: [0.2, 0.12, 0.07] });
      d.street = true; d.id = D.id; out.push(d);
    }
    for (const D of this.innerDoors) { if (D.solidOpening) continue; const d = makeDoor(lib, { a: D.a, b: D.b, y0: D.y0, y1: D.y1, inward: D.inn, kind: D.lift ? 'lift' : D.kind, leafCol: D.leafCol });
      d.locked = D.locked; d.lift = D.lift; d.stair = D.stair; d.label = D.label; d.id = D.id; out.push(d); }
    return out;
  }
}

/* ------------------------------------------------------------------------------------------------ FINISHES by era (and type) */
const PAINTS = { tenement: ['#e8dcc0', '#cfd8c4', '#e9e1d0', '#d8c7a8', '#7c2a24', '#2f4a3a'], victorian: ['#e4d8c0', '#c9cdb8', '#efe7d4', '#b7c3c7'], loft: ['#efede8', '#e9e6df'],
  prewar: ['#ece6d8', '#e4dccb', '#dcd9cc', '#d8e0dc'], deco: ['#e9dfc8', '#d8c8a8', '#e7e2d6', '#c9b89a'], modern: ['#f2f1ee', '#ebeae6', '#e2e3e0'], florida: ['#f1e3c8', '#efd8c0', '#e6ede4', '#f3e9d6'], midcentury: ['#efe8d8', '#d9e7e2', '#f2ddc8', '#e3e8ef'] };
export function finishes(era, type, r) {
  const c = h => col(h), pk = a => a[Math.floor(r.f() * a.length) % a.length];
  const wallCol = c(pk(PAINTS[era] || PAINTS.prewar)), trimDark = [0.24, 0.15, 0.09], trimWhite = c('#f1eee6');
  const F = { floor: 'plank', floorCol: WHITE, wall: 'paint', wallCol, ceil: 'plaster', ceilCol: c('#efece6'), trim: 'woodDk', trimCol: trimDark, skirt: 0.18, cornice: 'crown', casingW: 0.08 };
  if (era === 'tenement') Object.assign(F, { floor: pk(['hex', 'plank', 'hex']), ceil: 'tin', ceilCol: c(pk(['#efece4', '#e9e2cf', '#d9d6cc'])), cornice: 'crown', trim: 'painted', trimCol: c(pk(['#2f3a30', '#3a2a22', '#efece6'])), rail: null });
  if (era === 'victorian') Object.assign(F, { floor: 'parquet', wall: pk(['paper0', 'paper1', 'paper2', 'paper3']), wallCol: WHITE, ceil: 'plaster', cornice: 'crown', rail: 2.9, skirt: 0.26, casingW: 0.11 });
  if (era === 'loft') Object.assign(F, { floor: 'plank', wall: pk(['brick', 'paint']), wallCol: WHITE, ceil: pk(['tin', 'plaster']), cornice: null, trim: 'woodDk', skirt: 0.14 });
  if (era === 'prewar') Object.assign(F, { floor: pk(['terrazzo', 'parquet', 'plank']), cornice: 'crown', trim: 'painted', trimCol: trimWhite });
  if (era === 'deco') Object.assign(F, { floor: pk(['terrazzo', 'checker', 'marble']), cornice: 'cove', trim: 'walnut', trimCol: c('#6a4a30'), casing: 'metal', casingCol: PAL.brass, casingW: 0.06 });
  if (era === 'modern') Object.assign(F, { floor: pk(['granite', 'concrete', 'terrazzo']), ceil: 'grid', cornice: null, trim: 'plastic', trimCol: c('#d8d8d4'), skirt: 0.08, casings: false, wallCol: c(pk(PAINTS.modern)) });
  if (era === 'florida') Object.assign(F, { floor: 'quarry', ceil: 'plaster', cornice: 'step', trim: 'woodDk', trimCol: c('#5a3a22'), skirt: 0.12 });
  if (era === 'midcentury') Object.assign(F, { floor: pk(['terrazzo', 'vct']), cornice: null, trim: 'plastic', trimCol: c('#cfc8b8'), skirt: 0.1, casings: false });
  return F;
}
export const HEX = col;
