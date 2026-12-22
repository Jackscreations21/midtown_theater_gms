// THE CITY'S STREETS: the kit. Every piece of street furniture, every tree and every small structure as a three.js geometry
// built in code (curves, lathes, bevels: nothing blocky), each built once and drawn instanced. The shared materials (the kit's
// vertex-coloured PBR with per-vertex roughness/metalness and a night glow; the trees' wind sway; the foliage atlas painted
// on a canvas; the ground's texture array; the water) live here too. See docs/city-streets.md for the catalogue.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { rng } from './net.js';

// ---------------------------------------------------------------- shared uniforms (the page drives them)
export const U = {
  uTime: { value: 0 },
  uNight: { value: 0 },                                      // 0 day … 1 night: lamps, glows, lit windows
  uSunDir: { value: new THREE.Vector3(0.4, 0.8, 0.3).normalize() },
  uSky: { value: new THREE.Color(0x9ec4e8) },
  uHorizon: { value: new THREE.Color(0xdfe8f0) },
  uWind: { value: 1 },
};

// ---------------------------------------------------------------- the geometry builder
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
export function T(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  return new THREE.Matrix4().compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s.set(sx, sy, sz));
}
export const C = h => new THREE.Color(h);
const WHITE_RECT = [0.02, 0.77, 0.2, 0.2];   // the atlas's white cell (top left; the canvas is flipped into v)
// the foliage atlas: 4 x 4 cells
export const CELL = { white: [0, 0], frond: [1, 0], fan: [2, 0], leaves: [3, 0], pine: [0, 1], flowers: [1, 1], mangrove: [2, 1], grass: [3, 1],
  farRoyal: [0, 2], farSabal: [1, 2], farCoconut: [2, 2], farOak: [3, 2], farPine: [0, 3], farStreet: [1, 3], farMangrove: [2, 3], farShrub: [3, 3] };
export const cellRect = (k, pad = 0.004) => { const [i, j] = CELL[k]; return [i / 4 + pad, 1 - (j + 1) / 4 + pad, 0.25 - 2 * pad, 0.25 - 2 * pad]; };

export class GB {
  constructor() { this.parts = []; }
  // add a geometry (any three.js BufferGeometry) with a colour and options
  add(g, col, o = {}) {
    g = g.index ? g.toNonIndexed() : g.clone();
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    if (!g.attributes.normal) g.computeVertexNormals();
    if (o.m) g.applyMatrix4(o.m);
    if (o.sphereN) {   // foliage: normals out from the crown's centre (soft, lit crowns instead of flat cards)
      const P = g.attributes.position, N = g.attributes.normal, [cx, cy, cz] = o.sphereN, up = o.up ?? 0.3;
      for (let i = 0; i < P.count; i++) { _v.set(P.getX(i) - cx, (P.getY(i) - cy) * 0.8, P.getZ(i) - cz).normalize(); _v.y += up; _v.normalize(); N.setXYZ(i, _v.x, _v.y, _v.z); }
    }
    const n = g.attributes.position.count, c = col instanceof THREE.Color ? col : new THREE.Color(col);
    const cols = new Float32Array(n * 3), rm = new Float32Array(n * 2), em = new Float32Array(n), sw = new Float32Array(n);
    const rect = o.rect || WHITE_RECT, uv = g.attributes.uv, P = g.attributes.position;
    const tint = o.tint || 0;
    for (let i = 0; i < n; i++) {
      const k = o.vary ? 1 + (Math.sin(P.getX(i) * 7.1 + P.getY(i) * 3.3 + P.getZ(i) * 5.7) * 0.5) * o.vary : 1;
      const grad = o.grad ? 1 - o.grad[0] + o.grad[0] * THREE.MathUtils.clamp((P.getY(i) - o.grad[1]) / (o.grad[2] - o.grad[1]), 0, 1) : 1;
      const cc = o.colFn ? o.colFn(P.getX(i), P.getY(i), P.getZ(i)) : c;
      cols[i * 3] = cc.r * k * grad; cols[i * 3 + 1] = cc.g * k * grad; cols[i * 3 + 2] = cc.b * k * grad;
      rm[i * 2] = o.rough ?? 0.7; rm[i * 2 + 1] = o.metal ?? 0;
      em[i] = o.emit || 0;
      sw[i] = o.sway === undefined ? 0 : typeof o.sway === 'function' ? o.sway(P.getX(i), P.getY(i), P.getZ(i)) : o.sway;
      if (o.rect || !o.keepUV) uv.setXY(i, rect[0] + (o.rect ? uv.getX(i) : 0.5) * rect[2], rect[1] + (o.rect ? uv.getY(i) : 0.5) * rect[3]);
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); g.setAttribute('aRM', new THREE.BufferAttribute(rm, 2));
    g.setAttribute('aEmit', new THREE.BufferAttribute(em, 1)); g.setAttribute('aSway', new THREE.BufferAttribute(sw, 1));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color', 'aRM', 'aEmit', 'aSway'].includes(k)) g.deleteAttribute(k);
    g.morphAttributes = {};
    this.parts.push(g); return this;
  }
  build() { const g = this.parts.length ? mergeGeometries(this.parts, false) : new THREE.BufferGeometry(); this.parts.forEach(p => p.dispose()); this.parts = []; g.computeBoundingSphere(); g.computeBoundingBox(); return g; }
}
// shapes
export const cyl = (rt, rb, h, seg = 12, open = false) => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open).translate(0, h / 2, 0);
export const rbox = (w, h, d, r = 0.02, seg = 1) => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2.01, h / 2.01, d / 2.01)).translate(0, h / 2, 0);
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0);
export const lathe = (pts, seg = 16) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
export const sph = (r, ws = 12, hs = 8) => new THREE.SphereGeometry(r, ws, hs);
export function tube(pts, r, seg = 8, rad = 8, closed = false) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
  const g = new THREE.TubeGeometry(c, seg, typeof r === 'number' ? r : 1, rad, closed);
  if (typeof r === 'function') {   // tapered: scale each ring about the curve
    const P = g.attributes.position, frames = c.computeFrenetFrames(seg, closed);
    for (let i = 0; i <= seg; i++) { const ctr = c.getPointAt(i / seg), k = r(i / seg); for (let j = 0; j <= rad; j++) { const idx = i * (rad + 1) + j; _v.fromBufferAttribute(P, idx).sub(ctr).multiplyScalar(k).add(ctr); P.setXYZ(idx, _v.x, _v.y, _v.z); } }
    g.computeVertexNormals();
  }
  return g;
}
// a profile (x across, y up) swept along a polyline of [x, y, z] (with up = +y)
export function sweep(profile, path, closedProfile = false) {
  const pos = [], nP = profile.length, nS = path.length;
  for (let i = 0; i < nS; i++) {
    const a = path[Math.max(0, i - 1)], b = path[Math.min(nS - 1, i + 1)], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, nx = dz / l, nz = -dx / l;
    for (const [px, py] of profile) pos.push(path[i][0] + nx * px, path[i][1] + py, path[i][2] + nz * px);
  }
  const idx = [], np = closedProfile ? nP : nP - 1;
  for (let i = 0; i < nS - 1; i++) for (let j = 0; j < np; j++) { const a = i * nP + j, b = i * nP + (j + 1) % nP, c = (i + 1) * nP + j, d = (i + 1) * nP + (j + 1) % nP; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// a quad card (w x h) standing on its bottom edge, in the xy plane, for leaves; bend: droop along x
export function card(w, h, segs = 1, bend = 0, fold = 0) {
  const g = new THREE.PlaneGeometry(w, h, segs, 1).translate(0, h / 2, 0);
  if (bend || fold) { const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), t = x / (w / 2); P.setZ(i, fold * Math.abs(t) * 0); P.setY(i, P.getY(i) - bend * t * t); } g.computeVertexNormals(); }
  return g;
}
// a frond: a strip along +x from the base, drooping (arc), V-folded about its rachis; uv along/ across
export function frond(len, wid, droop, segs = 8, fold = 0.25) {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs, x = len * t, y = -droop * t * t, w = wid * Math.sin(Math.PI * Math.min(1, t * 1.15 + 0.05)) * 0.5 + 0.02;
    for (const [k, s] of [[0, -1], [1, 0], [2, 1]]) { pos.push(x, y + (s === 0 ? fold * w * 0.6 : 0) - (s !== 0 ? fold * w * 0.2 : 0), s * w); uv.push(t, k / 2); }
  }
  for (let i = 0; i < segs; i++) for (let k = 0; k < 2; k++) { const a = i * 3 + k, b = a + 1, c = a + 3, d = a + 4; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// a clump of leaves: n crossed cards round a point (a cheap volumetric crown piece)
function clump(gb, x, y, z, s, cell, col, rnd, n = 3, sway = 1, ctr = null) {
  const c = ctr || [x, y - s * 0.3, z];
  for (let i = 0; i < n; i++) {
    const g = card(s, s * 0.9, 1).translate(0, -s * 0.45, 0);
    gb.add(g, col, { m: T(x + (rnd() - 0.5) * s * 0.3, y + (rnd() - 0.5) * s * 0.2, z + (rnd() - 0.5) * s * 0.3, rnd() * Math.PI, (rnd() - 0.5) * 1.4, (rnd() - 0.5) * 0.9), rect: cellRect(cell), sway: () => sway, vary: 0.14, rough: 0.75, sphereN: c, up: 0.35 });
  }
}

// ---------------------------------------------------------------- colours
const COL = {
  poleNYC: 0x2c3034, poleGreen: 0x2f4a3a, steel: 0x8a9096, galv: 0xa7adb2, concrete: 0xb9b3a8, concreteDk: 0x8f8a82, yellow: 0xe5b822, signalY: 0xd9a514,
  black: 0x1b1c1e, red: 0xb3261e, blue: 0x2556a8, uspsBlue: 0x1f3f8c, green: 0x1f6a3c, wood: 0x8a6a48, woodDk: 0x5e4630, white: 0xeeeeea,
  bark: 0x6b5a4a, barkGrey: 0x9a958c, palmTrunk: 0xa9a196, crownshaft: 0x7d9a4c, leaf: 0x4f7a32, leafDk: 0x3b5e26, pineBark: 0x8c5a3a, glass: 0x9fb8c4, lensWarm: 0xffd9a0, lensCool: 0xf2f4ff,
};

// ---------------------------------------------------------------- THE PIECES. Each: () => BufferGeometry; origin at the base, +z = "front".
const PIECES = {};
const piece = (id, family, set, name, make, info = {}) => { PIECES[id] = { id, family, set, name, make, ...info }; };

// -- street lights
piece('nyc-davit', 'light', 'nyc', 'NYC davit street light (LED cobra)', () => {
  const g = new GB();
  g.add(lathe([[0.2, 0], [0.2, 0.08], [0.15, 0.12], [0.13, 0.9], [0.11, 1.0], [0.1, 1.05], [0.085, 1.1]], 16), COL.poleNYC, { rough: 0.45, metal: 0.6 });   // the base
  g.add(cyl(0.065, 0.085, 7.4, 12), COL.poleNYC, { m: T(0, 1.0, 0), rough: 0.45, metal: 0.6 });
  g.add(tube([[0, 8.2, 0], [0, 8.9, 0.15], [0, 9.15, 0.8], [0, 9.0, 2.2]], 0.055, 16, 8), COL.poleNYC, { rough: 0.45, metal: 0.6 });   // the davit arm
  g.add(lathe([[0, 0], [0.24, 0.02], [0.27, 0.07], [0.22, 0.14], [0.08, 0.18], [0, 0.18]], 16), COL.poleNYC, { m: T(0, 8.86, 2.35, 0, 0, 0, 1.6, 1, 1), rough: 0.4, metal: 0.5 });   // the head
  g.add(sph(0.2, 14, 6), COL.lensCool, { m: T(0, 8.86, 2.35, 0, 0, 0, 1.5, 0.3, 1), emit: 1 });
  return g.build();
}, { lamp: { h: 8.85, reach: 2.35, col: 0xfff2e0, r: 9 } });
piece('nyc-bishop', 'light', 'nyc', "Bishop's crook (heritage, Broadway and parks)", () => {
  const g = new GB(), c = COL.poleGreen;
  g.add(lathe([[0.24, 0], [0.24, 0.1], [0.19, 0.18], [0.17, 0.5], [0.2, 0.56], [0.14, 0.66], [0.12, 1.4], [0.1, 1.5], [0.085, 1.6]], 20), c, { rough: 0.4, metal: 0.55 });
  g.add(cyl(0.06, 0.075, 4.6, 12), c, { m: T(0, 1.55, 0), rough: 0.4, metal: 0.55 });
  for (let k = 0; k < 4; k++) g.add(new THREE.TorusGeometry(0.075, 0.014, 6, 16), c, { m: T(0, 1.9 + k * 1.1, 0, 0, Math.PI / 2), rough: 0.4, metal: 0.55 });
  g.add(tube([[0, 6.0, 0], [0, 6.55, 0.05], [0, 6.75, 0.45], [0, 6.55, 0.85], [0, 6.1, 0.95]], 0.045, 20, 8), c, { rough: 0.4, metal: 0.55 });   // the crook
  g.add(lathe([[0, 0], [0.05, 0.0], [0.2, -0.12], [0.24, -0.28], [0.14, -0.3], [0, -0.3]], 16), c, { m: T(0, 6.12, 0.95), rough: 0.4, metal: 0.5 });   // the shade
  g.add(sph(0.12, 12, 8), COL.lensWarm, { m: T(0, 5.86, 0.95, 0, 0, 0, 1, 0.8, 1), emit: 1 });
  return g.build();
}, { lamp: { h: 5.8, reach: 0.95, col: 0xffd9a0, r: 7 } });
piece('fl-cobra', 'light', 'fl', 'Florida cobra-head on a spun-concrete pole', () => {
  const g = new GB();
  g.add(lathe([[0.17, 0], [0.165, 0.4], [0.11, 9.4], [0.1, 9.6]], 16), COL.concrete, { rough: 0.85, vary: 0.04 });
  g.add(tube([[0, 9.0, 0], [0, 9.55, 0.6], [0, 9.7, 2.0], [0, 9.65, 3.1]], 0.05, 14, 8), COL.galv, { rough: 0.35, metal: 0.8 });
  g.add(lathe([[0, 0], [0.22, 0.01], [0.26, 0.06], [0.2, 0.13], [0.06, 0.17], [0, 0.17]], 16), COL.galv, { m: T(0, 9.52, 3.3, 0, 0, 0, 1.7, 1, 1), rough: 0.35, metal: 0.7 });
  g.add(sph(0.19, 14, 6), COL.lensWarm, { m: T(0, 9.52, 3.3, 0, 0, 0, 1.55, 0.3, 1), emit: 1 });
  return g.build();
}, { lamp: { h: 9.5, reach: 3.3, col: 0xffe0b0, r: 11 } });
piece('fl-cobra-twin', 'light', 'fl', 'Twin-arm cobra-head (medians)', () => {
  const g = new GB();
  g.add(lathe([[0.18, 0], [0.17, 0.4], [0.11, 10.4], [0.1, 10.6]], 16), COL.concrete, { rough: 0.85, vary: 0.04 });
  for (const s of [1, -1]) {
    g.add(tube([[0, 10.0, 0], [0, 10.55, 0.6 * s], [0, 10.7, 2.2 * s], [0, 10.65, 3.3 * s]], 0.05, 14, 8), COL.galv, { rough: 0.35, metal: 0.8 });
    g.add(lathe([[0, 0], [0.22, 0.01], [0.26, 0.06], [0.2, 0.13], [0.06, 0.17], [0, 0.17]], 16), COL.galv, { m: T(0, 10.52, 3.5 * s, 0, 0, 0, 1.7, 1, 1), rough: 0.35, metal: 0.7 });
    g.add(sph(0.19, 14, 6), COL.lensWarm, { m: T(0, 10.52, 3.5 * s, 0, 0, 0, 1.55, 0.3, 1), emit: 1 });
  }
  return g.build();
}, { lamp: { h: 10.5, reach: 3.5, twin: true, col: 0xffe0b0, r: 12 } });
piece('fl-acorn', 'light', 'fl', 'Acorn post-top (Florida main streets, promenades)', () => {
  const g = new GB(), c = 0x1d2a24;
  g.add(lathe([[0.2, 0], [0.2, 0.12], [0.16, 0.2], [0.15, 0.6], [0.18, 0.66], [0.11, 0.8], [0.08, 0.9]], 20), c, { rough: 0.4, metal: 0.55 });
  g.add(lathe([[0.065, 0], [0.06, 3.2], [0.09, 3.3], [0.1, 3.42], [0.07, 3.48]], 12), c, { m: T(0, 0.9, 0), rough: 0.4, metal: 0.55 });   // fluted look by lathe
  g.add(lathe([[0.08, 0], [0.17, 0.08], [0.22, 0.32], [0.2, 0.55], [0.12, 0.7], [0.03, 0.76], [0, 0.78]], 16), COL.lensWarm, { m: T(0, 4.38, 0), emit: 1, rough: 0.1 });
  g.add(lathe([[0.13, 0], [0.13, 0.04], [0.05, 0.12], [0.015, 0.25], [0, 0.26]], 12), c, { m: T(0, 5.14, 0), rough: 0.4, metal: 0.55 });
  return g.build();
}, { lamp: { h: 4.7, reach: 0, col: 0xffd49a, r: 6 } });
piece('bridge-lamp', 'light', 'fl', 'Bridge lamp standard (on the parapet)', () => {
  const g = new GB();
  g.add(lathe([[0.16, 0], [0.16, 0.3], [0.1, 0.4], [0.085, 7.5], [0.07, 7.7]], 12), COL.galv, { rough: 0.35, metal: 0.8 });
  g.add(tube([[0, 7.4, 0], [0, 7.9, 0.4], [0, 8.0, 1.6]], 0.045, 10, 8), COL.galv, { rough: 0.35, metal: 0.8 });
  g.add(lathe([[0, 0], [0.18, 0.01], [0.21, 0.05], [0.16, 0.11], [0, 0.13]], 14), COL.galv, { m: T(0, 7.88, 1.75, 0, 0, 0, 1.6, 1, 1), rough: 0.35, metal: 0.7 });
  g.add(sph(0.16, 12, 6), COL.lensWarm, { m: T(0, 7.88, 1.75, 0, 0, 0, 1.5, 0.3, 1), emit: 1 });
  return g.build();
}, { lamp: { h: 7.85, reach: 1.75, col: 0xffdfb0, r: 9 } });
piece('park-lamp', 'light', 'both', 'Park lantern (post-top, four panes)', () => {
  const g = new GB(), c = 0x22262a;
  g.add(lathe([[0.15, 0], [0.15, 0.1], [0.1, 0.18], [0.06, 0.4], [0.055, 3.0], [0.08, 3.05]], 12), c, { rough: 0.4, metal: 0.55 });
  g.add(lathe([[0.1, 0], [0.18, 0.05], [0.2, 0.5], [0.12, 0.55]], 4), COL.lensWarm, { m: T(0, 3.05, 0, Math.PI / 4), emit: 1, rough: 0.1 });
  g.add(lathe([[0.24, 0], [0.2, 0.08], [0.04, 0.3], [0, 0.34]], 4), c, { m: T(0, 3.58, 0, Math.PI / 4), rough: 0.4, metal: 0.5 });
  return g.build();
}, { lamp: { h: 3.3, reach: 0, col: 0xffd49a, r: 5 } });

// -- traffic signals (geometry only: the lenses are a separate instanced mesh traffic.js can colour)
function signalPole(armLen, nyc) {
  const g = new GB(), c = nyc ? COL.poleNYC : COL.galv, o = { rough: nyc ? 0.45 : 0.35, metal: nyc ? 0.6 : 0.8 };
  g.add(lathe([[0.22, 0], [0.22, 0.15], [0.17, 0.25], [0.16, 0.6], [0.13, 0.7]], 16), c, o);
  g.add(cyl(0.11, 0.14, 6.6, 14), c, { ...o, m: T(0, 0.7, 0) });
  if (armLen > 0) {
    g.add(tube([[0, 6.0, 0], [0, 6.15, armLen * 0.35], [0, 6.25, armLen]], 0.1, 12, 10), c, o);
    g.add(tube([[0, 7.2, 0], [0, 6.6, armLen * 0.3]], 0.03, 4, 6), c, o);   // the tie
  }
  g.add(rbox(0.32, 0.36, 0.2, 0.03), COL.black, { m: T(0, 2.6, 0.18), rough: 0.5 });   // pedestrian signal box
  g.add(box(0.26, 0.28, 0.01), 0xff7a2a, { m: T(0, 2.64, 0.285), emit: 0.6, rough: 0.3 });
  g.add(rbox(0.12, 0.16, 0.12, 0.02), COL.yellow, { m: T(0.18, 1.1, 0), rough: 0.5 });   // push button
  return g.build();
}
piece('signal-mast-short', 'signal', 'nyc', 'Signal pole with bracket (NYC side streets)', () => signalPole(2.2, true), { signal: { arm: 2.2, heads: 1 } });
piece('signal-mast', 'signal', 'both', 'Signal mast arm (8 m)', () => signalPole(8, false), { signal: { arm: 8, heads: 2 } });
piece('signal-mast-long', 'signal', 'fl', 'Signal mast arm (13 m, arterials)', () => signalPole(13, false), { signal: { arm: 13, heads: 3 } });
piece('signal-head', 'signal', 'both', 'Signal head (three lenses, visors, backplate)', () => {
  const g = new GB();
  g.add(rbox(0.36, 1.0, 0.26, 0.04), COL.signalY, { m: T(0, -1.0, 0), rough: 0.5 });
  g.add(rbox(0.56, 1.2, 0.03, 0.03), COL.black, { m: T(0, -1.1, -0.14), rough: 0.6 });   // the backplate (with its yellow edge)
  g.add(rbox(0.6, 1.24, 0.02, 0.03), COL.yellow, { m: T(0, -1.12, -0.16), rough: 0.6 });
  for (let k = 0; k < 3; k++) {
    g.add(cyl(0.13, 0.13, 0.2, 10, true), COL.black, { m: T(0, -0.33 - k * 0.32, 0.2, 0, Math.PI / 2 - 0.25), rough: 0.6 });
    g.add(cyl(0.135, 0.135, 0.015, 10), 0x101010, { m: T(0, -0.33 - k * 0.32, 0.13, 0, Math.PI / 2), rough: 0.2 });
  }
  g.add(cyl(0.02, 0.02, 0.25, 6), COL.black, { m: T(0, -0.02, 0) });
  return g.build();
});
export const SIGNAL_LENS_Y = [-0.33, -0.65, -0.97];   // red, amber, green: lens centres in the head's frame (z +0.14)

// -- signs
piece('name-sign', 'sign', 'both', 'Street name sign (two blades on a post; names from the map)', () => {
  const g = new GB();
  g.add(cyl(0.04, 0.045, 3.4, 10), COL.galv, { rough: 0.35, metal: 0.8 });
  g.add(lathe([[0.05, 0], [0.05, 0.05], [0.03, 0.08], [0, 0.09]], 8), COL.galv, { m: T(0, 3.4, 0), rough: 0.35, metal: 0.8 });
  return g.build();
}, { blades: [[3.15, 0], [2.88, Math.PI / 2]] });   // the blades are their own instanced mesh (their names from an atlas)
piece('stop-sign', 'sign', 'fl', 'Stop sign (octagon on a square post)', () => {
  const g = new GB();
  g.add(box(0.06, 2.6, 0.06), COL.galv, { rough: 0.4, metal: 0.7 });
  g.add(new THREE.CylinderGeometry(0.38, 0.38, 0.02, 8).rotateX(Math.PI / 2).rotateZ(Math.PI / 8), COL.red, { m: T(0, 2.3, 0.05), rough: 0.35 });
  g.add(new THREE.CylinderGeometry(0.4, 0.4, 0.015, 8).rotateX(Math.PI / 2).rotateZ(Math.PI / 8), COL.white, { m: T(0, 2.3, 0.04), rough: 0.35 });
  g.add(box(0.44, 0.1, 0.005), COL.white, { m: T(0, 2.25, 0.065), rough: 0.35 });   // the word, as a bar
  return g.build();
});
piece('bus-stop-sign', 'sign', 'both', 'Bus stop sign', () => {
  const g = new GB();
  g.add(cyl(0.04, 0.04, 3.0, 8), COL.galv, { rough: 0.35, metal: 0.8 });
  g.add(rbox(0.5, 0.7, 0.03, 0.02), 0x1e4fa0, { m: T(0, 2.25, 0.04), rough: 0.4 });
  g.add(rbox(0.42, 0.18, 0.035, 0.01), COL.white, { m: T(0, 2.68, 0.04), rough: 0.4 });
  return g.build();
});

// -- small furniture
piece('hydrant-nyc', 'furniture', 'nyc', 'Fire hydrant (NYC)', () => {
  const g = new GB(), c = 0xc8c2a8;
  g.add(lathe([[0.17, 0], [0.17, 0.05], [0.13, 0.08], [0.12, 0.55], [0.14, 0.58], [0.14, 0.62], [0.1, 0.66], [0.11, 0.74], [0.06, 0.82], [0.03, 0.86], [0, 0.87]], 16), c, { rough: 0.55, metal: 0.3 });
  for (const a of [0, Math.PI]) g.add(cyl(0.05, 0.05, 0.12, 10), c, { m: T(Math.cos(a) * 0.1, 0.44, Math.sin(a) * 0.1, a, 0, Math.PI / 2), rough: 0.55 });
  g.add(cyl(0.07, 0.07, 0.1, 10), c, { m: T(0, 0.44, 0.08, 0, Math.PI / 2), rough: 0.55 });
  return g.build();
});
piece('hydrant-fl', 'furniture', 'fl', 'Fire hydrant (Florida yellow, silver caps)', () => {
  const g = new GB();
  g.add(lathe([[0.16, 0], [0.16, 0.05], [0.12, 0.08], [0.11, 0.5], [0.13, 0.53], [0.09, 0.58], [0.1, 0.65], [0.05, 0.72], [0, 0.74]], 16), COL.yellow, { rough: 0.45, metal: 0.2 });
  for (const a of [0, Math.PI]) g.add(cyl(0.045, 0.045, 0.12, 10), COL.galv, { m: T(Math.cos(a) * 0.1, 0.4, Math.sin(a) * 0.1, a, 0, Math.PI / 2), rough: 0.4, metal: 0.6 });
  g.add(lathe([[0.06, 0], [0.06, 0.04], [0.03, 0.06], [0, 0.065]], 8), COL.galv, { m: T(0, 0.72, 0), rough: 0.4, metal: 0.6 });
  return g.build();
});
piece('bench-nyc', 'furniture', 'nyc', 'Bench (NYC CityBench, steel)', () => {
  const g = new GB(), c = 0x2c3a44;
  for (const x of [-0.8, 0.8]) { g.add(tube([[x, 0, 0.2], [x, 0.44, 0.18], [x, 0.44, -0.2], [x, 0.85, -0.3]], 0.025, 8, 6), c, { rough: 0.4, metal: 0.7 }); g.add(tube([[x, 0, -0.22], [x, 0.44, -0.2]], 0.025, 2, 6), c, { rough: 0.4, metal: 0.7 }); }
  for (let k = 0; k < 5; k++) g.add(rbox(1.8, 0.025, 0.07, 0.01), c, { m: T(0, 0.43, 0.15 - k * 0.085), rough: 0.4, metal: 0.7 });
  for (let k = 0; k < 4; k++) g.add(rbox(1.8, 0.07, 0.025, 0.01), c, { m: T(0, 0.5 + k * 0.09, -0.24 - k * 0.018, 0, -0.18), rough: 0.4, metal: 0.7 });
  return g.build();
});
piece('bench-fl', 'furniture', 'fl', 'Bench (slatted wood, cast ends)', () => {
  const g = new GB(), c = 0x1f2622;
  for (const x of [-0.85, 0.85]) { g.add(tube([[x, 0, 0.25], [x, 0.42, 0.2], [x, 0.43, -0.22], [x, 0.9, -0.32]], 0.03, 10, 6), c, { rough: 0.5, metal: 0.6 }); g.add(tube([[x, 0, -0.25], [x, 0.42, -0.2]], 0.03, 2, 6), c, { rough: 0.5, metal: 0.6 }); g.add(tube([[x, 0.6, 0.25], [x, 0.62, 0.05], [x, 0.43, -0.05]], 0.025, 6, 6), c, { rough: 0.5, metal: 0.6 }); }
  for (let k = 0; k < 4; k++) g.add(rbox(1.9, 0.035, 0.09, 0.012), COL.wood, { m: T(0, 0.42, 0.17 - k * 0.105), rough: 0.7, vary: 0.08 });
  for (let k = 0; k < 3; k++) g.add(rbox(1.9, 0.09, 0.035, 0.012), COL.wood, { m: T(0, 0.55 + k * 0.12, -0.26 - k * 0.025, 0, -0.2), rough: 0.7, vary: 0.08 });
  return g.build();
});
piece('bin-nyc', 'furniture', 'nyc', 'Litter basket (wire, green)', () => {
  const g = new GB(), c = 0x2a4a34;
  g.add(lathe([[0.2, 0.05], [0.26, 0.9], [0.27, 0.92]], 18, ), c, { rough: 0.5, metal: 0.5 });
  g.add(lathe([[0.0, 0.0], [0.2, 0.0], [0.2, 0.05]], 18), c, { rough: 0.5, metal: 0.5 });
  for (const y of [0.3, 0.6, 0.9]) g.add(new THREE.TorusGeometry(0.21 + y * 0.065, 0.012, 6, 20), c, { m: T(0, y, 0, 0, Math.PI / 2), rough: 0.5, metal: 0.6 });
  return g.build();
});
piece('bin-fl', 'furniture', 'fl', 'Litter bin (cast concrete with lid)', () => {
  const g = new GB();
  g.add(lathe([[0.27, 0], [0.28, 0.05], [0.27, 0.8], [0.29, 0.83], [0.29, 0.88]], 20), 0xc9bfa9, { rough: 0.85, vary: 0.06 });
  g.add(lathe([[0.3, 0], [0.3, 0.04], [0.22, 0.1], [0.1, 0.14], [0, 0.15]], 20), 0x3a3f3c, { m: T(0, 0.88, 0), rough: 0.5, metal: 0.3 });
  return g.build();
});
piece('bollard', 'furniture', 'both', 'Bollard (steel, domed)', () => { const g = new GB(); g.add(lathe([[0.12, 0], [0.12, 0.85], [0.1, 0.92], [0.05, 0.97], [0, 0.98]], 16), 0x34383c, { rough: 0.4, metal: 0.7 }); g.add(new THREE.TorusGeometry(0.122, 0.012, 6, 20), 0xc0c4c8, { m: T(0, 0.75, 0, 0, Math.PI / 2), rough: 0.3, metal: 0.9 }); return g.build(); });
piece('bollard-concrete', 'furniture', 'fl', 'Bollard (concrete, promenade)', () => { const g = new GB(); g.add(lathe([[0.2, 0], [0.2, 0.6], [0.17, 0.7], [0.08, 0.78], [0, 0.8]], 16), 0xd2cbbc, { rough: 0.9, vary: 0.05 }); return g.build(); });
piece('newsbox-row', 'furniture', 'nyc', 'Newspaper boxes (a row of three)', () => {
  const g = new GB(), cols = [0x2d58a8, 0xd23b2a, 0xe8e2d0];
  cols.forEach((c, i) => { const x = (i - 1) * 0.5; g.add(rbox(0.44, 0.5, 0.42, 0.02), c, { m: T(x, 0.42, 0), rough: 0.5 }); g.add(cyl(0.02, 0.02, 0.42, 6), 0x333333, { m: T(x - 0.15, 0, 0.12) }); g.add(cyl(0.02, 0.02, 0.42, 6), 0x333333, { m: T(x + 0.15, 0, 0.12) }); g.add(box(0.36, 0.22, 0.01), COL.glass, { m: T(x, 0.62, 0.211), rough: 0.1, metal: 0.2 }); g.add(rbox(0.46, 0.05, 0.44, 0.02), c, { m: T(x, 0.92, 0, 0, -0.12), rough: 0.5 }); });
  return g.build();
});
piece('link-kiosk', 'furniture', 'nyc', 'Link kiosk (Wi-Fi, screens lit at night)', () => {
  const g = new GB();
  g.add(rbox(0.9, 2.9, 0.32, 0.06), 0xb8bcc0, { rough: 0.3, metal: 0.8 });
  for (const s of [1, -1]) g.add(box(0.7, 1.35, 0.01), 0x2a4a7a, { m: T(0, 1.15, 0.162 * s, s > 0 ? 0 : Math.PI), emit: 0.8, rough: 0.15 });
  g.add(box(0.6, 0.1, 0.01), 0x111111, { m: T(0, 2.65, 0.162), rough: 0.3 });
  return g.build();
});
piece('subway-entrance', 'furniture', 'nyc', 'Subway entrance (decorative: railings, green globes, the stair well)', () => {
  const g = new GB(), c = 0x2f4a3a, L = 4.6, W = 1.9;
  g.add(box(W - 0.1, 0.02, L), 0x141516, { m: T(0, -0.01, 0), rough: 0.9 });   // the well (dark)
  for (let k = 0; k < 8; k++) g.add(box(W - 0.2, 0.02, 0.05), 0x6a6a66, { m: T(0, 0.006, -L / 2 + 0.4 + k * 0.5), rough: 0.8 });   // the nosings, catching light
  for (const s of [1, -1]) {
    g.add(box(0.06, 1.0, L), c, { m: T(s * W / 2, 0, 0), rough: 0.45, metal: 0.6 });
    for (let k = 0; k <= 10; k++) g.add(cyl(0.012, 0.012, 1.0, 6), c, { m: T(s * W / 2, 0, -L / 2 + k * L / 10), rough: 0.45, metal: 0.6 });
    g.add(cyl(0.05, 0.06, 2.3, 10), c, { m: T(s * W / 2, 0, L / 2), rough: 0.45, metal: 0.6 });
    g.add(sph(0.17, 14, 10), 0x2f9a4a, { m: T(s * W / 2, 2.45, L / 2), emit: 0.9, rough: 0.2 });
  }
  g.add(box(W, 1.0, 0.06), c, { m: T(0, 0, -L / 2), rough: 0.45, metal: 0.6 });
  g.add(rbox(1.2, 0.35, 0.05, 0.02), 0x161616, { m: T(0, 2.0, L / 2 + 0.05), rough: 0.4 });
  return g.build();
});
piece('parking-meter', 'furniture', 'nyc', 'Muni-meter (pay station)', () => { const g = new GB(); g.add(cyl(0.05, 0.05, 1.0, 8), 0x333333, { rough: 0.4, metal: 0.6 }); g.add(rbox(0.3, 0.55, 0.22, 0.05), 0x2c6db0, { m: T(0, 1.0, 0), rough: 0.4, metal: 0.3 }); g.add(box(0.2, 0.12, 0.01), 0xa8d0ff, { m: T(0, 1.32, 0.111), emit: 0.4, rough: 0.1 }); return g.build(); });
piece('mailbox-usps', 'furniture', 'both', 'Mailbox (USPS blue collection box)', () => {
  const g = new GB();
  const s = new THREE.Shape(); s.moveTo(-0.26, 0); s.lineTo(0.26, 0); s.lineTo(0.26, 0.8); s.absarc(0, 0.8, 0.26, 0, Math.PI, false); s.lineTo(-0.26, 0);
  g.add(new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, curveSegments: 12 }).translate(0, 0.3, -0.25), COL.uspsBlue, { rough: 0.45, metal: 0.3 });
  for (const x of [-0.22, 0.22]) for (const z of [-0.2, 0.2]) g.add(box(0.05, 0.3, 0.05), COL.uspsBlue, { m: T(x, 0, z), rough: 0.5 });
  g.add(rbox(0.3, 0.06, 0.04, 0.01), 0x111111, { m: T(0, 0.95, 0.27), rough: 0.4 });
  return g.build();
});
piece('mailbox-post', 'furniture', 'fl', 'Residential mailbox on a post', () => {
  const g = new GB();
  g.add(box(0.1, 1.05, 0.1), 0xf0ece2, { rough: 0.8 });
  g.add(box(0.42, 0.06, 0.2), 0xf0ece2, { m: T(0, 1.02, 0.0), rough: 0.8 });
  const s = new THREE.Shape(); s.moveTo(-0.09, 0); s.lineTo(0.09, 0); s.lineTo(0.09, 0.12); s.absarc(0, 0.12, 0.09, 0, Math.PI, false); s.lineTo(-0.09, 0);
  g.add(new THREE.ExtrudeGeometry(s, { depth: 0.48, bevelEnabled: false, curveSegments: 10 }).translate(0, 1.08, -0.24).rotateY(Math.PI / 2), 0x2a2d2f, { rough: 0.4, metal: 0.6 });
  g.add(box(0.02, 0.14, 0.05), COL.red, { m: T(0.07, 1.22, -0.1), rough: 0.4 });
  return g.build();
});
piece('bus-shelter-nyc', 'furniture', 'nyc', 'Bus shelter (glass, lit advertising panel)', () => {
  const g = new GB(), c = 0x6d7378, L = 4.2, D = 1.5;
  for (const x of [-L / 2, L / 2]) for (const z of [-D / 2, D / 2 - 0.2]) g.add(rbox(0.08, 2.5, 0.08, 0.02), c, { m: T(x, 0, z), rough: 0.35, metal: 0.8 });
  g.add(rbox(L + 0.3, 0.1, D + 0.3, 0.04), c, { m: T(0, 2.5, -0.05, 0, 0.04), rough: 0.35, metal: 0.8 });
  g.add(box(L, 2.1, 0.02), COL.glass, { m: T(0, 0.25, -D / 2), rough: 0.05, metal: 0.1 });
  g.add(box(0.02, 2.1, D - 0.3), COL.glass, { m: T(-L / 2, 0.25, -0.1), rough: 0.05 });
  g.add(rbox(0.12, 1.85, D - 0.2, 0.02), c, { m: T(L / 2, 0.3, -0.1), rough: 0.35, metal: 0.8 });
  g.add(box(0.02, 1.65, D - 0.4), 0xe8d8b0, { m: T(L / 2 + 0.07, 0.4, -0.1), emit: 0.9, rough: 0.2 });
  g.add(rbox(1.6, 0.04, 0.35, 0.01), 0x8a8f94, { m: T(-0.6, 0.45, -D / 2 + 0.25), rough: 0.3, metal: 0.8 });
  return g.build();
});
piece('bus-shelter-fl', 'furniture', 'fl', 'Bus stop (Florida: shade roof, bench)', () => {
  const g = new GB(), c = 0x2b5b4a, L = 3.6, D = 1.6;
  for (const x of [-L / 2, L / 2]) g.add(cyl(0.06, 0.06, 2.6, 10), c, { m: T(x, 0, -D / 2 + 0.1), rough: 0.4, metal: 0.6 });
  const s = new THREE.Shape(); s.moveTo(-D / 2, 0); s.quadraticCurveTo(0, 0.45, D / 2, 0.05); s.lineTo(D / 2, 0.1); s.quadraticCurveTo(0, 0.5, -D / 2, 0.06); s.lineTo(-D / 2, 0);
  g.add(new THREE.ExtrudeGeometry(s, { depth: L + 0.4, bevelEnabled: false, curveSegments: 12 }).translate(0, 2.5, -(L + 0.4) / 2).rotateY(Math.PI / 2), c, { rough: 0.4, metal: 0.5 });
  g.add(box(L, 1.4, 0.03), 0x1a2a24, { m: T(0, 1.0, -D / 2 + 0.1), rough: 0.6 });
  for (let k = 0; k < 3; k++) g.add(rbox(2.2, 0.035, 0.09, 0.01), COL.wood, { m: T(0, 0.45, -D / 2 + 0.35 + k * 0.1), rough: 0.7 });
  return g.build();
});
piece('utility-pole', 'utility', 'fl', 'Utility pole (wood, crossarm, insulators, transformer, streetlight)', () => {
  const g = new GB();
  g.add(lathe([[0.16, 0], [0.15, 6], [0.12, 11.5], [0.11, 11.6]], 12), 0x6d5a45, { rough: 0.95, vary: 0.08 });
  g.add(rbox(2.4, 0.12, 0.12, 0.02), 0x6a5640, { m: T(0, 10.8, 0.14), rough: 0.9 });
  for (const x of [-1.05, 0, 1.05]) g.add(lathe([[0.04, 0], [0.06, 0.04], [0.04, 0.08], [0.06, 0.12], [0.03, 0.18], [0, 0.19]], 8), 0x9aa49a, { m: T(x, 10.92, 0.14), rough: 0.3 });
  g.add(cyl(0.24, 0.24, 0.9, 14), 0x8d949a, { m: T(0, 8.4, 0.34), rough: 0.4, metal: 0.6 });
  g.add(tube([[0, 7.6, 0.1], [0, 7.75, 1.0], [0, 7.7, 1.6]], 0.035, 6, 6), COL.galv, { rough: 0.4, metal: 0.7 });
  g.add(lathe([[0, 0], [0.15, 0.01], [0.17, 0.05], [0.12, 0.1], [0, 0.12]], 12), COL.galv, { m: T(0, 7.58, 1.7, 0, 0, 0, 1.5, 1, 1), rough: 0.4, metal: 0.7 });
  g.add(sph(0.13, 12, 6), COL.lensWarm, { m: T(0, 7.58, 1.7, 0, 0, 0, 1.4, 0.3, 1), emit: 1 });
  return g.build();
}, { lamp: { h: 7.55, reach: 1.7, col: 0xffcf8a, r: 7, dim: 0.7 }, wires: [[-1.05, 11.08, 0.14], [0, 11.08, 0.14], [1.05, 11.08, 0.14]] });
piece('tree-pit', 'planting', 'nyc', 'Tree pit with guard (granite edge, soil, iron guard)', () => {
  const g = new GB();
  for (const [x, z, w, d] of [[0, -0.75, 1.6, 0.12], [0, 0.75, 1.6, 0.12], [-0.75, 0, 0.12, 1.4], [0.75, 0, 0.12, 1.4]]) g.add(box(w, 0.06, d), 0x9c9a94, { m: T(x, -0.02, z), rough: 0.8 });
  g.add(box(1.4, 0.01, 1.4), 0x3a2e22, { m: T(0, -0.005, 0), rough: 1 });
  for (const [x, z] of [[-0.7, -0.7], [0.7, -0.7], [0.7, 0.7], [-0.7, 0.7]]) g.add(cyl(0.015, 0.015, 0.45, 4), 0x1e2a22, { m: T(x, 0, z), rough: 0.5, metal: 0.6 });
  for (const s of [-1, 1]) { g.add(box(1.42, 0.02, 0.02), 0x1e2a22, { m: T(0, 0.43, s * 0.7), rough: 0.5, metal: 0.6 }); g.add(box(0.02, 0.02, 1.42), 0x1e2a22, { m: T(s * 0.7, 0.43, 0), rough: 0.5, metal: 0.6 }); }
  return g.build();
});
// fences, hedges and railings (2.5 m segments along +x, centred)
piece('fence-picket', 'fence', 'fl', 'Picket fence (2.5 m)', () => { const g = new GB(); for (let k = 0; k < 17; k++) { const x = -1.2 + k * 0.15; g.add(box(0.08, 1.0, 0.02), COL.white, { m: T(x, 0, 0), rough: 0.7 }); g.add(new THREE.ConeGeometry(0.056, 0.08, 4).rotateY(Math.PI / 4).translate(0, 1.04, 0), COL.white, { m: T(x, 0, 0), rough: 0.7 }); } for (const y of [0.25, 0.75]) g.add(box(2.5, 0.07, 0.03), COL.white, { m: T(0, y, -0.025), rough: 0.7 }); g.add(box(0.09, 1.1, 0.09), COL.white, { m: T(-1.25, 0, -0.03), rough: 0.7 }); return g.build(); });
piece('fence-chain', 'fence', 'both', 'Chain-link fence (2.5 m)', () => { const g = new GB(); g.add(cyl(0.03, 0.03, 2.0, 8), COL.galv, { m: T(-1.25, 0, 0), rough: 0.4, metal: 0.8 }); g.add(tube([[-1.25, 1.95, 0], [1.25, 1.95, 0]], 0.02, 2, 6), COL.galv, { rough: 0.4, metal: 0.8 }); const p = box(2.5, 1.9, 0.005); g.add(p, 0x8f969c, { m: T(0, 0.05, 0), rough: 0.5, metal: 0.6 }); return g.build(); }, { mesh: true });
piece('fence-iron', 'fence', 'nyc', 'Iron park railing (2.5 m, finials)', () => { const g = new GB(), c = 0x1c1f1d; for (let k = 0; k < 20; k++) { const x = -1.2 + k * 0.125; g.add(cyl(0.012, 0.012, 1.15, 6), c, { m: T(x, 0, 0), rough: 0.4, metal: 0.6 }); g.add(new THREE.ConeGeometry(0.03, 0.09, 6).translate(0, 1.19, 0), c, { m: T(x, 0, 0), rough: 0.4, metal: 0.6 }); } for (const y of [0.12, 1.0]) g.add(box(2.5, 0.04, 0.02), c, { m: T(0, y, 0), rough: 0.4, metal: 0.6 }); g.add(rbox(0.12, 1.3, 0.12, 0.02), c, { m: T(-1.25, 0, 0), rough: 0.4, metal: 0.6 }); g.add(sph(0.07, 10, 8), c, { m: T(-1.25, 1.36, 0) }); return g.build(); });
piece('fence-dune', 'fence', 'fl', 'Dune fence (split slats, 2.5 m)', () => { const g = new GB(), r = rng(7); for (let k = 0; k < 24; k++) g.add(box(0.04, 1.0 + r() * 0.2, 0.012), 0x9a8566, { m: T(-1.2 + k * 0.105, -0.1, 0, 0, 0, (r() - 0.5) * 0.08), rough: 0.9 }); for (const y of [0.2, 0.75]) g.add(cyl(0.008, 0.008, 2.5, 4), 0x6a6a6a, { m: T(-1.25, y, 0.01, 0, 0, -Math.PI / 2), metal: 0.6 }); g.add(cyl(0.04, 0.04, 1.2, 6), 0x7a6648, { m: T(-1.25, -0.15, 0.03), rough: 0.9 }); return g.build(); });
piece('hedge', 'fence', 'both', 'Hedge (clipped, 2.5 m)', () => {
  const g = new GB(), s = new RoundedBoxGeometry(2.55, 1.2, 0.9, 3, 0.25).translate(0, 0.6, 0), P = s.attributes.position;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), n = Math.sin(x * 5.3 + y * 3.1) * 0.04 + Math.sin(z * 7.7 + x * 2.1) * 0.035 + Math.sin(y * 9.1 + z * 4.3) * 0.03; P.setXYZ(i, x, y + (y > 0.6 ? n : 0), z + Math.sign(z) * n); }
  s.computeVertexNormals(); g.add(s, 0x3f6a2c, { rough: 0.95, vary: 0.2 });
  return g.build();
});
piece('railing-promenade', 'fence', 'fl', 'Promenade balustrade (2.5 m, concrete posts, steel rail)', () => { const g = new GB(); g.add(rbox(0.24, 1.05, 0.24, 0.03), 0xd8d0c0, { m: T(-1.25, 0, 0), rough: 0.85 }); g.add(sph(0.1, 10, 8), 0xd8d0c0, { m: T(-1.25, 1.12, 0, 0, 0, 0, 1, 0.7, 1), rough: 0.85 }); for (const y of [0.35, 0.7]) g.add(tube([[-1.25, y, 0], [1.25, y, 0]], 0.022, 2, 8), COL.steel, { rough: 0.25, metal: 0.9 }); g.add(tube([[-1.25, 1.02, 0], [1.25, 1.02, 0]], 0.035, 2, 8), COL.steel, { rough: 0.25, metal: 0.9 }); return g.build(); });
piece('railing-bridge', 'fence', 'fl', 'Bridge railing on parapet (2.5 m)', () => { const g = new GB(); g.add(rbox(2.5, 0.55, 0.35, 0.05), 0xc8c2b4, { m: T(0, 0, 0), rough: 0.85, vary: 0.04 }); g.add(box(0.12, 0.5, 0.12), COL.galv, { m: T(-1.25, 0.55, 0), rough: 0.35, metal: 0.8 }); for (const y of [0.78, 1.02]) g.add(tube([[-1.25, y, 0], [1.25, y, 0]], 0.04, 2, 8), COL.galv, { rough: 0.35, metal: 0.8 }); return g.build(); });

// -- beach and water
piece('lifeguard-tower', 'beach', 'fl', 'Lifeguard tower (stilts, ramp, painted hut)', () => {
  const g = new GB(), cHut = 0x4fb3c9;
  for (const x of [-1.1, 1.1]) for (const z of [-1.1, 1.1]) g.add(cyl(0.1, 0.12, 2.4, 8), 0xe8e4da, { m: T(x, 0, z), rough: 0.8 });
  g.add(rbox(2.8, 0.15, 2.8, 0.03), 0xb49a72, { m: T(0, 2.4, 0), rough: 0.85 });
  g.add(rbox(2.4, 2.0, 2.2, 0.05), cHut, { m: T(0, 2.55, -0.1), rough: 0.6 });
  g.add(box(1.8, 0.7, 0.02), 0x223040, { m: T(0, 3.4, 1.0), rough: 0.1, metal: 0.2 });
  const roof = new THREE.ConeGeometry(2.3, 0.9, 4).rotateY(Math.PI / 4).translate(0, 4.98, -0.1); g.add(roof, 0xf2c94c, { rough: 0.6 });
  const ramp = []; for (let k = 0; k <= 8; k++) ramp.push([0, 2.45 - k * 0.3, 1.4 + k * 0.6]);
  g.add(sweep([[-0.5, 0], [0.5, 0], [0.5, 0.06], [-0.5, 0.06]], ramp, true), 0xb49a72, { rough: 0.85 });
  for (const x of [-1.25, 1.25]) g.add(tube([[x, 3.4, 1.35], [x, 3.4, -1.35]], 0.03, 2, 6), COL.white, { rough: 0.5 });
  g.add(cyl(0.02, 0.02, 2.0, 6), COL.white, { m: T(1.2, 4.5, -1.0) }); g.add(box(0.7, 0.45, 0.01), COL.red, { m: T(1.55, 6.1, -1.0), rough: 0.6 });
  return g.build();
});
piece('beach-umbrella', 'beach', 'fl', 'Beach umbrella and two loungers', () => {
  const g = new GB(), r = rng(3);
  g.add(cyl(0.025, 0.025, 2.3, 6), 0xdddddd, { rough: 0.4, metal: 0.5 });
  for (let k = 0; k < 8; k++) { const a0 = k / 8 * Math.PI * 2, s = new THREE.ConeGeometry(1.3, 0.45, 2, 1, true, a0, Math.PI / 4).translate(0, 2.25, 0); g.add(s, k % 2 ? 0xf3f0e6 : 0xd8433a, { rough: 0.7 }); }
  for (const x of [-0.9, 0.9]) { g.add(rbox(0.65, 0.08, 1.8, 0.03), 0xf3f0e6, { m: T(x, 0.3, 0.6), rough: 0.6 }); g.add(rbox(0.65, 0.08, 0.7, 0.03), 0xf3f0e6, { m: T(x, 0.35, -0.45, 0, 0.9), rough: 0.6 }); for (const z of [0, 1.3]) g.add(box(0.6, 0.3, 0.04), 0xb0b0b0, { m: T(x, 0, z), rough: 0.4, metal: 0.6 }); }
  return g.build();
});
piece('dock-deck', 'water', 'fl', 'Dock deck (3 m, planks on stringers)', () => { const g = new GB(), r = rng(11); for (let k = 0; k < 12; k++) g.add(box(0.23, 0.05, 2.0), k % 3 ? 0x8f7454 : 0x7d6448, { m: T(-1.38 + k * 0.25, 0.25, 0), rough: 0.9, vary: 0.1 }); for (const z of [-0.85, 0.85]) g.add(box(3.0, 0.22, 0.12), 0x6a5540, { m: T(0, 0.03, z), rough: 0.9 }); return g.build(); });
piece('dock-pile', 'water', 'fl', 'Dock piling (with a cap)', () => { const g = new GB(); g.add(cyl(0.15, 0.16, 4.2, 10), 0x5a4a3a, { m: T(0, -3.0, 0), rough: 0.95, grad: [0.5, -3, -0.6] }); g.add(lathe([[0.17, 0], [0.17, 0.05], [0.08, 0.14], [0, 0.16]], 10), 0xeeeeee, { m: T(0, 1.2, 0), rough: 0.5 }); return g.build(); });
piece('boat-motor', 'water', 'fl', 'Motor yacht (12 m)', () => hull(12, 3.8, 1.3, 'motor'));
piece('boat-sail', 'water', 'fl', 'Sailboat (10 m, sails furled)', () => hull(10, 3.2, 1.1, 'sail'));
piece('boat-skiff', 'water', 'fl', 'Center-console skiff (7 m)', () => hull(7, 2.5, 0.8, 'skiff'));
piece('boat-trawler', 'water', 'fl', 'Shrimp trawler (18 m, outriggers)', () => hull(18, 5.5, 1.8, 'trawler'));
function hull(L, B, D, kind) {
  const g = new GB(), white = 0xf4f3ee, secs = 14, pos = [], idx = [], N = 9;
  // the hull: sections along x from stern (-L/2) to bow (+L/2); each a curve from the keel to the sheer, both sides
  for (let i = 0; i <= secs; i++) {
    const t = i / secs, x = -L / 2 + L * t, bowT = Math.max(0, (t - 0.55) / 0.45), half = B / 2 * (1 - Math.pow(bowT, 1.8)) * (t < 0.05 ? 0.92 : 1), sheer = D * (0.95 + 0.5 * bowT * bowT), keel = -D * 0.55 * (1 - Math.pow(bowT, 0.8) * 0.95) * (t < 0.08 ? 0.75 : 1);
    for (let j = 0; j <= N; j++) {
      const a = j / N, s = a * 2 - 1, yy = keel + (sheer - keel) * Math.pow(Math.abs(s), 0.6 + (kind === 'sail' ? 0.4 : 0)), zz = half * Math.sin(s * Math.PI / 2) * (0.35 + 0.65 * Math.pow(Math.abs(s), 0.3));
      pos.push(x, Math.abs(s) < 1e-6 ? keel : yy, zz);
    }
  }
  for (let i = 0; i < secs; i++) for (let j = 0; j < N; j++) { const a = i * (N + 1) + j, b = a + 1, c = a + N + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
  const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); hg.setIndex(idx); hg.computeVertexNormals();
  const hullC = new THREE.Color(kind === 'trawler' ? 0x3a5a7a : white), bootC = new THREE.Color(kind === 'sail' ? 0x1d3a6a : kind === 'skiff' ? 0x2a6a8a : 0x20242a), antiC = new THREE.Color(kind === 'trawler' ? 0x7a2a22 : 0x2a3550);
  g.add(hg, hullC, { rough: 0.25, colFn: (x, y) => y < -0.02 ? antiC : y < 0.14 ? bootC : hullC });
  // a rub rail along the sheer
  for (const sd of [1, -1]) { const path = []; for (let i = 1; i < secs; i++) { const t = i / secs, x = -L / 2 + L * t, bowT = Math.max(0, (t - 0.55) / 0.45), half = B / 2 * (1 - Math.pow(bowT, 1.8)); path.push([x, D * (0.95 + 0.5 * bowT * bowT) - 0.06, sd * (half + 0.02)]); } g.add(tube(path, 0.04, 24, 5), 0xb8bcc0, { rough: 0.3, metal: 0.8 }); }
  // boot stripe and deck
  const deck = new THREE.Shape(); for (let i = 0; i <= secs; i++) { const t = i / secs, x = -L / 2 + L * t, bowT = Math.max(0, (t - 0.55) / 0.45), half = B / 2 * (1 - Math.pow(bowT, 1.8)) * 0.98; i ? deck.lineTo(x, half) : deck.moveTo(x, half); } for (let i = secs; i >= 0; i--) { const t = i / secs, x = -L / 2 + L * t, bowT = Math.max(0, (t - 0.55) / 0.45), half = B / 2 * (1 - Math.pow(bowT, 1.8)) * 0.98; deck.lineTo(x, -half); }
  g.add(new THREE.ShapeGeometry(deck, 2).rotateX(Math.PI / 2).translate(0, D * 0.97, 0), kind === 'trawler' ? 0x9a9286 : 0xd9cfba, { rough: 0.6 });
  if (kind === 'motor') {
    g.add(rbox(L * 0.45, 1.1, B * 0.78, 0.25), white, { m: T(-L * 0.05, D * 0.97, 0), rough: 0.3 });
    g.add(rbox(L * 0.46, 0.45, B * 0.8, 0.1), 0x20262c, { m: T(-L * 0.05, D * 0.97 + 0.5, 0), rough: 0.05, metal: 0.4 });
    g.add(rbox(L * 0.28, 0.8, B * 0.6, 0.2), white, { m: T(-L * 0.12, D * 0.97 + 1.1, 0), rough: 0.3 });
    g.add(rbox(L * 0.29, 0.3, B * 0.62, 0.08), 0x20262c, { m: T(-L * 0.12, D * 0.97 + 1.35, 0), rough: 0.05, metal: 0.4 });
  } else if (kind === 'sail') {
    g.add(rbox(L * 0.3, 0.55, B * 0.55, 0.15), white, { m: T(-L * 0.05, D * 0.97, 0), rough: 0.3 });
    g.add(rbox(L * 0.31, 0.15, B * 0.56, 0.05), 0x20262c, { m: T(-L * 0.05, D * 0.97 + 0.3, 0), rough: 0.05, metal: 0.4 });
    g.add(cyl(0.07, 0.09, L * 1.3, 10), 0xd8dadc, { m: T(L * 0.1, D, 0), rough: 0.3, metal: 0.8 });
    g.add(cyl(0.05, 0.05, L * 0.42, 8), 0xd8dadc, { m: T(L * 0.1, D + 1.4, 0, 0, 0, Math.PI / 2 + 0.03), rough: 0.3, metal: 0.8 });
    g.add(cyl(0.22, 0.16, L * 0.4, 12), 0x2d4f7a, { m: T(L * 0.1 - 0.05, D + 1.55, 0, 0, 0, Math.PI / 2 + 0.03), rough: 0.7 });   // the furled main in its cover
    for (const s of [1, -1]) g.add(tube([[L * 0.1, D + L * 1.25, 0], [L * 0.1 - 0.6, D + 0.2, s * B * 0.48]], 0.006, 2, 4), 0x888888, {});
    g.add(tube([[L * 0.1, D + L * 1.25, 0], [L * 0.5, D + 0.4, 0]], 0.006, 2, 4), 0x888888, {});
  } else if (kind === 'skiff') {
    g.add(rbox(0.9, 1.0, 0.9, 0.12), white, { m: T(0, D * 0.97, 0), rough: 0.35 });
    g.add(cyl(0.02, 0.02, 0.9, 6), COL.steel, { m: T(0, D + 1.0, 0) }); g.add(rbox(1.2, 0.05, 1.3, 0.02), 0x2a5070, { m: T(0, D + 1.9, 0), rough: 0.6 });
    g.add(rbox(0.5, 0.9, 0.6, 0.08), 0x2a2a2a, { m: T(-L / 2 - 0.25, D * 0.2, 0), rough: 0.4 });
  } else if (kind === 'trawler') {
    g.add(rbox(L * 0.22, 2.4, B * 0.7, 0.15), white, { m: T(L * 0.2, D * 0.97, 0), rough: 0.4, vary: 0.08 });
    g.add(box(L * 0.2, 0.5, B * 0.72), 0x20262c, { m: T(L * 0.2, D * 0.97 + 1.6, 0), rough: 0.1, metal: 0.3 });
    g.add(cyl(0.12, 0.14, 9, 10), 0x7a7a72, { m: T(L * 0.05, D, 0), rough: 0.6, metal: 0.4 });
    for (const s of [1, -1]) g.add(tube([[L * 0.05, D + 7, 0], [L * 0.05, D + 5.5, s * B * 1.3]], 0.07, 2, 6), 0x7a7a72, { rough: 0.6, metal: 0.4 });
  }
  return g.build();
}

// -- park pieces
piece('fountain', 'park', 'both', 'Fountain (two basins, jets)', () => {
  const g = new GB(), stone = 0xd8cfbd;
  g.add(lathe([[0, 0], [4.2, 0], [4.3, 0.1], [4.35, 0.55], [4.1, 0.65], [3.95, 0.6], [3.9, 0.25], [0, 0.25]], 48), stone, { rough: 0.8, vary: 0.04 });
  g.add(cyl(3.9, 3.9, 0.02, 40), 0x2a5a6a, { m: T(0, 0.48, 0), rough: 0.05, metal: 0.3 });
  g.add(lathe([[0.4, 0], [0.32, 0.6], [0.28, 1.2], [0.5, 1.5], [1.4, 1.55], [1.5, 1.75], [1.3, 1.8], [0.3, 1.9], [0.2, 2.5], [0.35, 2.6], [0.6, 2.75], [0.55, 2.85], [0.12, 2.95], [0.1, 3.3], [0, 3.35]], 32), stone, { rough: 0.75 });
  g.add(cyl(1.35, 1.35, 0.02, 32), 0x2a5a6a, { m: T(0, 1.74, 0), rough: 0.05, metal: 0.3 });
  // the jets: thin translucent-looking arcs (a fan of tubes)
  for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; g.add(tube([[0, 3.3, 0], [Math.cos(a) * 0.5, 4.1, Math.sin(a) * 0.5], [Math.cos(a) * 1.0, 3.0, Math.sin(a) * 1.0], [Math.cos(a) * 1.25, 1.8, Math.sin(a) * 1.25]], 0.035, 10, 5), 0xd8eef8, { rough: 0.05, emit: 0.15 }); }
  for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; g.add(tube([[Math.cos(a) * 3.8, 0.55, Math.sin(a) * 3.8], [Math.cos(a) * 3.1, 1.6, Math.sin(a) * 3.1], [Math.cos(a) * 2.3, 0.5, Math.sin(a) * 2.3]], 0.03, 8, 5), 0xd8eef8, { rough: 0.05, emit: 0.15 }); }
  return g.build();
});
piece('bandstand', 'park', 'both', 'Bandstand (octagonal, domed roof)', () => {
  const g = new GB(), R = 5;
  g.add(lathe([[0, 0], [R + 0.3, 0], [R + 0.3, 0.9], [R + 0.1, 1.0], [0, 1.0]], 8), 0xd6cebf, { m: T(0, 0, 0, Math.PI / 8), rough: 0.85 });
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; g.add(lathe([[0.16, 0], [0.13, 0.15], [0.11, 3.2], [0.16, 3.35]], 12), COL.white, { m: T(Math.cos(a) * R, 1.0, Math.sin(a) * R), rough: 0.6 }); g.add(tube([[Math.cos(a) * R, 1.9, Math.sin(a) * R], [Math.cos(a + Math.PI / 4) * R, 1.9, Math.sin(a + Math.PI / 4) * R]], 0.04, 2, 6), COL.white, { rough: 0.6 }); }
  g.add(lathe([[0, 0], [R + 0.8, 0], [R + 0.8, 0.25], [R * 0.7, 1.4], [R * 0.3, 2.3], [0.3, 2.8], [0.15, 3.4], [0, 3.5]], 8), 0x6b8f7a, { m: T(0, 4.35, 0, Math.PI / 8), rough: 0.55, metal: 0.3 });
  return g.build();
});
piece('playground', 'park', 'both', 'Playground (climbing frame, slide, swings)', () => {
  const g = new GB(), red = 0xd2452e, blue = 0x2a6fb8, yel = 0xf0c030;
  for (const x of [0, 2.2]) for (const z of [0, 2.2]) g.add(cyl(0.07, 0.07, 3.0, 10), blue, { m: T(x, 0, z), rough: 0.4, metal: 0.5 });
  g.add(rbox(2.4, 0.1, 2.4, 0.03), yel, { m: T(1.1, 1.5, 1.1), rough: 0.6 });
  g.add(new THREE.ConeGeometry(1.9, 1.0, 4).rotateY(Math.PI / 4).translate(1.1, 3.4, 1.1), red, { rough: 0.5 });
  const sl = []; for (let k = 0; k <= 10; k++) { const t = k / 10; sl.push([1.1, 1.55 - 1.4 * t + 0.2 * Math.sin(t * Math.PI), 2.3 + 3.0 * t]); }
  g.add(sweep([[-0.45, 0.3], [-0.45, 0], [0.45, 0], [0.45, 0.3]], sl), yel, { rough: 0.3 });
  for (const x of [5, 8]) { g.add(tube([[x - 0.9, 0, -0.9], [x, 2.6, 0], [x - 0.9, 0, 0.9]], 0.06, 6, 6), blue, { rough: 0.4, metal: 0.5 }); }
  g.add(tube([[4.1, 2.6, 0], [8.9, 2.6, 0]], 0.06, 2, 6), blue, { rough: 0.4, metal: 0.5 });
  for (const x of [5.8, 7.2]) { for (const z of [-0.2, 0.2]) g.add(cyl(0.008, 0.008, 2.0, 4), 0x999999, { m: T(x, 0.6, z), metal: 0.8 }); g.add(rbox(0.5, 0.05, 0.22, 0.02), 0x222222, { m: T(x, 0.55, 0), rough: 0.6 }); }
  g.add(lathe([[0, 0], [1.3, 0], [1.1, 0.8], [0.7, 1.3], [0, 1.5]], 8), red, { m: T(-2.5, 0, 3.0), rough: 0.5 });
  return g.build();
});
piece('picnic-table', 'park', 'both', 'Picnic table', () => { const g = new GB(); g.add(rbox(1.9, 0.05, 0.8, 0.015), COL.wood, { m: T(0, 0.72, 0), rough: 0.7 }); for (const z of [-0.7, 0.7]) g.add(rbox(1.9, 0.04, 0.3, 0.015), COL.wood, { m: T(0, 0.42, z), rough: 0.7 }); for (const x of [-0.75, 0.75]) for (const s of [1, -1]) g.add(box(0.06, 0.9, 0.06), COL.woodDk, { m: T(x, 0, s * 0.45, 0, s * 0.55), rough: 0.8 }); return g.build(); });
piece('backstop', 'park', 'both', 'Ball-field backstop and bleachers', () => {
  const g = new GB();
  for (let k = 0; k < 7; k++) { const a = (k / 6 - 0.5) * 2.0; g.add(cyl(0.05, 0.05, 5.5, 8), COL.galv, { m: T(Math.sin(a) * 8, 0, Math.cos(a) * 8), rough: 0.4, metal: 0.8 }); if (k < 6) { const b = ((k + 0.5) / 6 - 0.5) * 2.0; g.add(box(8 * 2 * Math.sin(1 / 6), 5.3, 0.01), 0x8f969c, { m: T(Math.sin(b) * 8, 0.1, Math.cos(b) * 8, b), rough: 0.5, metal: 0.6 }); } }
  for (const s of [1, -1]) for (let r = 0; r < 4; r++) g.add(rbox(6, 0.06, 0.4, 0.02), 0xb8bcc0, { m: T(s * 9, 0.45 + r * 0.42, 6 - r * 0.6, s * -0.5), rough: 0.35, metal: 0.8 });
  return g.build();
});

// -- planting
const sw = h => (x, y) => Math.pow(Math.max(0, y / h), 1.6);
function palmRoyal(lod) {
  const g = new GB(), r = rng(21), H = 15;
  if (lod >= 2) return farCard('farRoyal', 7, 17);
  g.add(lathe([[0.42, 0], [0.36, 0.6], [0.3, 2], [0.33, 6], [0.38, 8.5], [0.3, 11], [0.26, 12.5]], lod ? 10 : 18), 0x9e998e, { rough: 0.85, vary: 0.05, sway: sw(H * 2) });
  g.add(lathe([[0.26, 0], [0.3, 0.5], [0.3, 1.8], [0.22, 2.4], [0.1, 2.7]], lod ? 8 : 14), 0x6f8a44, { m: T(0, 12.5, 0), rough: 0.6, sway: sw(H * 1.5) });
  const n = lod ? 9 : 16;
  for (let k = 0; k < n; k++) {
    const a = k / n * Math.PI * 2 + r() * 0.3, up = k % 3 === 0 ? 0.6 : (r() - 0.2) * 0.5;
    g.add(frond(4.2, 1.6, 2.2 - up * 1.5, lod ? 5 : 8, 0.3), 0x8cae5c, { m: T(0, 15.0, 0, a, 0, up), rect: cellRect('frond'), sway: (x, y) => 0.6 + Math.max(0, 15 - y) * 0.2, vary: 0.1, rough: 0.7, sphereN: [0, 13.5, 0], up: 0.6 });
  }
  return g.build();
}
function palmCoconut(lod) {
  const g = new GB(), r = rng(33);
  if (lod >= 2) return farCard('farCoconut', 7, 12);
  const pts = [[0, 0, 0], [0.3, 3, 0], [1.1, 6, 0], [2.2, 8.5, 0], [2.9, 10.5, 0]];
  g.add(tube(pts, t => 0.24 - t * 0.08, lod ? 8 : 16, lod ? 6 : 10), 0x8f8070, { rough: 0.9, vary: 0.1, sway: (x, y) => Math.pow(y / 22, 1.6) });
  const n = lod ? 9 : 15;
  for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2 + r(), up = (r() - 0.4) * 0.5; g.add(frond(4.4, 1.5, 2.8 - up, lod ? 5 : 8, 0.35), 0x8aaa58, { m: T(2.9, 10.6, 0, a, 0, up), rect: cellRect('frond'), sway: (x, y) => 0.7 + Math.max(0, 10.6 - y) * 0.2, vary: 0.12, rough: 0.7, sphereN: [2.9, 9.4, 0], up: 0.6 }); }
  if (!lod) for (let k = 0; k < 5; k++) g.add(sph(0.16, 8, 6), 0x7a6a2a, { m: T(2.9 + Math.cos(k * 1.3) * 0.25, 10.3, Math.sin(k * 1.3) * 0.25), rough: 0.6, sway: 0.5 });
  return g.build();
}
function palmSabal(lod) {
  const g = new GB(), r = rng(45), H = 9;
  if (lod >= 2) return farCard('farSabal', 5.5, 10.5);
  g.add(lathe([[0.3, 0], [0.27, 1], [0.27, 6], [0.3, 7.5], [0.34, 8.5]], lod ? 8 : 14), 0x8c8170, { rough: 0.95, vary: 0.18, sway: sw(H * 2) });
  if (!lod) for (let k = 0; k < 26; k++) { const y = 3.5 + k * 0.19, a = k * 2.4; g.add(box(0.1, 0.35, 0.06), 0x7a6a56, { m: T(Math.cos(a) * 0.3, y, Math.sin(a) * 0.3, -a, 0.5), rough: 0.95, sway: sw(H * 2) }); }   // the bootjacks
  const n = lod ? 12 : 24;
  for (let k = 0; k < n; k++) {
    const u = (k + 0.5) / n, el = Math.acos(1 - u * 1.4) - 0.2, a = k * 2.399;
    const L = 1.7, ex = Math.cos(a) * Math.sin(el), ez = Math.sin(a) * Math.sin(el), ey = Math.cos(el);
    g.add(tube([[0, 8.6, 0], [ex * L * 0.5, 8.6 + ey * L * 0.5, ez * L * 0.5], [ex * L, 8.6 + ey * L * 0.8, ez * L]], 0.02, 3, 4), 0x6f7a46, { sway: 0.5 });
    const fan = new THREE.CircleGeometry(1.35, lod ? 6 : 10, 0, Math.PI).rotateZ(-Math.PI / 2);
    const P = fan.attributes.position, uv = fan.attributes.uv; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i); P.setZ(i, Math.abs(y) * 0.25 + x * x * 0.18); uv.setXY(i, x / 1.35 * 0.5 + 0.5 * 0 + 0.5, y / 2.7 + 0.5); }
    fan.computeVertexNormals();
    g.add(fan, 0x86a256, { m: T(ex * L, 8.6 + ey * L * 0.8, ez * L, -a + Math.PI / 2, -(Math.PI / 2 - el) * 0.9, 0), rect: cellRect('fan'), sway: 0.9, vary: 0.12, rough: 0.7, sphereN: [0, 8.8, 0], up: 0.3 });
  }
  return g.build();
}
function liveOak(lod) {
  const g = new GB(), r = rng(57);
  if (lod >= 2) return farCard('farOak', 18, 11);
  g.add(lathe([[0.9, 0], [0.7, 0.4], [0.6, 1.5], [0.65, 2.6], [0.4, 3.2]], lod ? 8 : 14), 0x5a4c40, { rough: 0.95, vary: 0.2 });
  const limbs = lod ? 5 : 8;
  for (let k = 0; k < limbs; k++) {
    const a = k / limbs * Math.PI * 2 + r() * 0.5, L = 6 + r() * 3.5, dx = Math.cos(a), dz = Math.sin(a);
    const pts = [[0, 2.6, 0], [dx * L * 0.35, 3.6 + r(), dz * L * 0.35], [dx * L * 0.7, 4.6 + r() * 1.5, dz * L * 0.7], [dx * L, 4.2 + r() * 2.5, dz * L]];
    g.add(tube(pts, t => 0.35 * (1 - t * 0.75), lod ? 5 : 8, lod ? 5 : 7), 0x5a4c40, { rough: 0.95, vary: 0.2, sway: (x, y, z) => Math.hypot(x, z) / 30 });
    for (let c = 0; c < (lod ? 3 : 5); c++) { const t = 0.45 + c * 0.14, p = [dx * L * t, 5.2 + r() * 2.5 + t * 1.2, dz * L * t]; clump(g, p[0] + (r() - 0.5) * 2, p[1], p[2] + (r() - 0.5) * 2, 3.2 + r() * 1.6, 'leaves', r() < 0.5 ? 0x6e8a4c : 0x7a9452, r, lod ? 2 : 3, 0.35); }
    if (!lod) for (let m = 0; m < 2; m++) { const t = 0.5 + r() * 0.4; g.add(card(0.5, 1.6, 1).translate(0, -1.6, 0), 0x9aa48a, { m: T(dx * L * t, 4.0 + t * 1.5, dz * L * t, r() * 3), rect: cellRect('grass'), sway: 0.8, rough: 0.9 }); }   // Spanish moss
  }
  clump(g, 0, 7.5, 0, 5, 'leaves', 0x74904e, r, lod ? 2 : 4, 0.3);
  return g.build();
}
function streetTree(lod) {
  const g = new GB(), r = rng(69);
  if (lod >= 2) return farCard('farStreet', 6, 9.5);
  g.add(lathe([[0.2, 0], [0.16, 0.3], [0.14, 2.5], [0.1, 3.2]], lod ? 6 : 10), 0x5a5048, { rough: 0.95, vary: 0.15 });
  for (let k = 0; k < (lod ? 3 : 5); k++) { const a = k * 2.3, dx = Math.cos(a), dz = Math.sin(a); g.add(tube([[0, 2.8, 0], [dx * 0.8, 4.2, dz * 0.8], [dx * 1.6, 6.0, dz * 1.6]], t => 0.09 * (1 - t * 0.6), 4, 5), 0x5a5048, { rough: 0.95, sway: (x, y) => y / 40 }); }
  for (let k = 0; k < (lod ? 5 : 10); k++) { const a = r() * Math.PI * 2, rr = r() * 1.8, y = 4.5 + r() * 3.5; clump(g, Math.cos(a) * rr, y, Math.sin(a) * rr, 2.4 + r(), 'leaves', r() < 0.5 ? 0x7a9650 : 0x6e8a4a, r, lod ? 2 : 3, 0.4); }
  return g.build();
}
function slashPine(lod) {
  const g = new GB(), r = rng(81);
  if (lod >= 2) return farCard('farPine', 6.5, 18);
  g.add(lathe([[0.3, 0], [0.24, 1], [0.16, 10], [0.1, 15], [0.04, 17.5]], lod ? 6 : 10), 0x8a5a3c, { rough: 0.95, vary: 0.25, sway: sw(36) });
  for (let k = 0; k < (lod ? 6 : 12); k++) { const y = 11 + k * 0.5, a = k * 2.4, L = 1.4 + r() * 1.4 - k * 0.06, dx = Math.cos(a), dz = Math.sin(a); g.add(tube([[0, y, 0], [dx * L, y + 0.4, dz * L]], 0.05, 2, 4), 0x6a4a34, { sway: y / 30 }); clump(g, dx * L, y + 0.9, dz * L, 1.9, 'pine', 0x7f9a5c, r, 2, y / 25); }
  clump(g, 0, 17.2, 0, 2.2, 'pine', 0x7f9a5c, r, 3, 0.8);
  return g.build();
}
function mangrove(lod) {
  const g = new GB(), r = rng(93);
  if (lod >= 2) return farCard('farMangrove', 6, 4.5);
  for (let k = 0; k < (lod ? 4 : 9); k++) { const a = k / 9 * Math.PI * 2 + r() * 0.4, R = 1.2 + r() * 1.0; g.add(tube([[Math.cos(a) * R, -0.6, Math.sin(a) * R], [Math.cos(a) * R * 0.6, 0.6 + r() * 0.3, Math.sin(a) * R * 0.6], [Math.cos(a) * 0.2, 1.3, Math.sin(a) * 0.2]], t => 0.06 * (1 - t * 0.3), 5, 5), 0x6a5a48, { rough: 0.95 }); }
  g.add(tube([[0, 1.2, 0], [0.2, 2.2, 0.1], [0.1, 3.0, -0.1]], 0.12, 4, 6), 0x5e5040, { rough: 0.95 });
  for (let k = 0; k < (lod ? 4 : 8); k++) { const a = r() * Math.PI * 2, rr = r() * 2.0; clump(g, Math.cos(a) * rr, 2.4 + r() * 1.6, Math.sin(a) * rr, 2.4, 'mangrove', 0x7d9e58, r, 2, 0.3); }
  return g.build();
}
function shrub(lod, col = 0x86aa5e) {
  const g = new GB(), r = rng(105);
  if (lod >= 2) return farCard('farShrub', 1.6, 1.3);
  for (let k = 0; k < (lod ? 2 : 4); k++) clump(g, (r() - 0.5) * 0.6, 0.9 + r() * 0.3, (r() - 0.5) * 0.6, 1.4, 'leaves', col, r, 2, 0.2);
  return g.build();
}
function palmetto(lod) {
  const g = new GB(), r = rng(117);
  for (let k = 0; k < (lod ? 5 : 10); k++) { const a = k * 2.4, el = 0.5 + r() * 0.7, ex = Math.cos(a) * Math.sin(el), ez = Math.sin(a) * Math.sin(el); const fan = new THREE.CircleGeometry(0.7, 8, 0, Math.PI).rotateZ(-Math.PI / 2); const uv = fan.attributes.uv, P = fan.attributes.position; for (let i = 0; i < P.count; i++) uv.setXY(i, P.getX(i) / 0.7 * 0.5 + 0.5, P.getY(i) / 1.4 + 0.5); g.add(fan, 0x9aae66, { m: T(ex * 0.9, 0.5 + Math.cos(el) * 0.8, ez * 0.9, -a + Math.PI / 2, -(Math.PI / 2 - el)), rect: cellRect('fan'), sway: 0.4, sphereN: [0, 0.3, 0], up: 0.5 }); }
  return g.build();
}
function flowerBed() {
  const g = new GB(), r = rng(129);
  g.add(rbox(3.0, 0.45, 1.4, 0.08), 0xcfc6b4, { rough: 0.85 });
  g.add(box(2.8, 0.02, 1.2), 0x3a2e22, { m: T(0, 0.42, 0), rough: 1 });
  for (let k = 0; k < 9; k++) g.add(card(0.7, 0.55), 0xffffff, { m: T(-1.1 + (k % 5) * 0.55, 0.42, (k < 5 ? -0.25 : 0.25), r() * 3), rect: cellRect('flowers'), sway: 0.15 });
  return g.build();
}
function seaOats() { const g = new GB(), r = rng(141); for (let k = 0; k < 5; k++) g.add(card(0.9, 1.1), 0xd8cf98, { m: T((r() - 0.5) * 0.6, 0, (r() - 0.5) * 0.6, r() * 3), rect: cellRect('grass'), sway: (x, y) => y * 0.6, sphereN: [0, -0.5, 0], up: 0.8 }); return g.build(); }
function farCard(cell, w, h) { const g = new GB(); for (const a of [0, Math.PI / 2, Math.PI / 4, -Math.PI / 4].slice(0, 3)) g.add(card(w, h), 0xe8f0dc, { m: T(0, 0, 0, a), rect: cellRect(cell), sway: (x, y) => (y / h) * 0.4, sphereN: [0, h * 0.35, 0], up: 0.5 }); return g.build(); }

const TREES = {
  'palm-royal': ['Royal palm', palmRoyal], 'palm-coconut': ['Coconut palm (leaning)', palmCoconut], 'palm-sabal': ['Sabal (cabbage) palm', palmSabal],
  'oak-live': ['Live oak (spreading, Spanish moss)', liveOak], 'tree-street': ['Street tree (honey locust / plane)', streetTree], 'pine-slash': ['Slash pine', slashPine],
  'mangrove': ['Red mangrove (prop roots)', mangrove], 'shrub': ['Shrub (sea grape / pittosporum)', shrub],
};
for (const [id, [name, f]] of Object.entries(TREES)) for (const lod of [0, 1, 2]) piece(lod ? `${id}@${lod}` : id, 'planting', 'both', name + (lod ? ` (${['', 'mid', 'far card'][lod]})` : ''), () => f(lod), { tree: true, lod, base: id });
piece('palmetto', 'planting', 'fl', 'Saw palmetto (low fans)', () => palmetto(0), { tree: true });
piece('flower-bed', 'planting', 'both', 'Flower bed (raised planter)', () => flowerBed(), { tree: true });
piece('sea-oats', 'planting', 'fl', 'Sea oats / dune grass tuft', () => seaOats(), { tree: true });

export function pieceList() { return Object.values(PIECES); }
const GEOM = new Map();
export function geometryOf(id) { let g = GEOM.get(id); if (!g) { const P = PIECES[id]; if (!P) throw new Error('streets: no piece ' + id); g = P.make(); g.userData.piece = id; GEOM.set(id, g); } return g; }
export const pieceInfo = id => PIECES[id];

// ---------------------------------------------------------------- the foliage atlas (painted once on a canvas)
let ATLAS = null;
export function foliageAtlas() {
  if (ATLAS) return ATLAS;
  const S = 256, cv = document.createElement('canvas'); cv.width = cv.height = S * 4; const x = cv.getContext('2d'), r = rng(2026);
  const cell = (k, f) => { const [i, j] = CELL[k]; x.save(); x.translate(i * S, j * S); x.beginPath(); x.rect(0, 0, S, S); x.clip(); f(); x.restore(); };
  const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
  cell('white', () => { x.fillStyle = '#fff'; x.fillRect(0, 0, S, S); });
  cell('frond', () => {   // along u (x) the rachis, leaflets either side (v 0..1)
    x.strokeStyle = hsl(70, 35, 45); x.lineWidth = 3; x.beginPath(); x.moveTo(0, S / 2); x.lineTo(S, S / 2); x.stroke();
    for (let i = 0; i < 70; i++) { const t = i / 70, u = t * S, L = S * 0.48 * Math.sin(Math.PI * Math.min(1, t * 1.1 + 0.05)); for (const s of [1, -1]) { x.strokeStyle = hsl(80 + r() * 25, 45 + r() * 15, 36 + r() * 16); x.lineWidth = 2.2 + r() * 1.5; x.beginPath(); x.moveTo(u, S / 2); x.quadraticCurveTo(u + 10, S / 2 + s * L * 0.5, u + 22, S / 2 + s * L); x.stroke(); } }
  });
  cell('fan', () => {   // a fan: segments radiating from the left middle over a half disc
    for (let i = 0; i < 46; i++) { const a = -Math.PI / 2 + i / 45 * Math.PI, L = S * (0.46 + r() * 0.04); x.strokeStyle = hsl(78 + r() * 25, 40 + r() * 15, 34 + r() * 16); x.lineWidth = 6; x.beginPath(); x.moveTo(S / 2, S / 2); x.lineTo(S / 2 + Math.cos(a) * L, S / 2 + Math.sin(a) * L); x.stroke(); }
  });
  const blobLeaves = (h0, hr, l0, n, sz) => { for (let i = 0; i < n; i++) { const a = r() * Math.PI * 2, rr = Math.sqrt(r()) * S * 0.44, cx = S / 2 + Math.cos(a) * rr, cy = S / 2 + Math.sin(a) * rr * 0.9; x.fillStyle = hsl(h0 + r() * hr, 40 + r() * 20, l0 + r() * 16 + (1 - cy / S) * 10); x.beginPath(); x.ellipse(cx, cy, sz * (0.6 + r() * 0.6), sz * (0.3 + r() * 0.3), r() * 3, 0, Math.PI * 2); x.fill(); } };
  const twigs = (h0, hr, l0, n, per, sz) => {
    for (let t = 0; t < n; t++) {
      const a = (t / n) * Math.PI * 2 + r() * 0.4, L = S * (0.25 + r() * 0.22), bx = S / 2 + (r() - 0.5) * 30, by = S / 2 + (r() - 0.5) * 30;
      x.strokeStyle = hsl(30, 25, 30); x.lineWidth = 2; x.beginPath(); x.moveTo(bx, by); x.lineTo(bx + Math.cos(a) * L, by + Math.sin(a) * L); x.stroke();
      for (let k = 0; k < per; k++) { const u = 0.15 + 0.85 * k / per, px = bx + Math.cos(a) * L * u, py = by + Math.sin(a) * L * u, side = k % 2 ? 1 : -1, la = a + side * (0.7 + r() * 0.5);
        x.fillStyle = hsl(h0 + r() * hr, 38 + r() * 22, l0 + r() * 18 + (1 - py / S) * 12); x.beginPath(); x.ellipse(px + Math.cos(la) * sz, py + Math.sin(la) * sz, sz * (1 + r() * 0.5), sz * (0.45 + r() * 0.2), la, 0, Math.PI * 2); x.fill(); }
    }
  };
  cell('leaves', () => twigs(78, 34, 34, 16, 26, 9));
  cell('mangrove', () => twigs(92, 22, 28, 14, 22, 11));
  cell('pine', () => { for (let i = 0; i < 500; i++) { const a = r() * Math.PI * 2, L = S * (0.2 + r() * 0.28); x.strokeStyle = hsl(80 + r() * 20, 35, 30 + r() * 20); x.lineWidth = 1.6; x.beginPath(); x.moveTo(S / 2, S / 2); x.lineTo(S / 2 + Math.cos(a) * L, S / 2 + Math.sin(a) * L); x.stroke(); } });
  cell('flowers', () => { blobLeaves(90, 25, 34, 250, 9); for (let i = 0; i < 160; i++) { x.fillStyle = [hsl(340, 80, 55), hsl(0, 75, 50), hsl(48, 90, 60), hsl(300, 60, 60), hsl(20, 85, 60)][i % 5]; x.beginPath(); x.arc(S * 0.1 + r() * S * 0.8, S * 0.05 + r() * S * 0.6, 4 + r() * 4, 0, Math.PI * 2); x.fill(); } });
  cell('grass', () => { for (let i = 0; i < 140; i++) { const bx = S * 0.1 + r() * S * 0.8, h = S * (0.5 + r() * 0.48); x.strokeStyle = hsl(55 + r() * 25, 30 + r() * 20, 45 + r() * 20); x.lineWidth = 2; x.beginPath(); x.moveTo(bx, S); x.quadraticCurveTo(bx + (r() - 0.5) * 30, S - h * 0.6, bx + (r() - 0.5) * 60, S - h); x.stroke(); } });
  // far cards: silhouettes with shading (bottom of the cell = the ground)
  const trunk = (w, h, col) => { x.fillStyle = col; x.fillRect(S / 2 - w / 2, S - h, w, h); };
  const crown = (cx, cy, rx, ry, h0, n) => { for (let i = 0; i < n; i++) { const a = r() * Math.PI * 2, rr = Math.sqrt(r()), px = cx + Math.cos(a) * rr * rx, py = cy + Math.sin(a) * rr * ry; x.fillStyle = hsl(h0 + r() * 20, 35 + r() * 15, 28 + r() * 16 + (cy - py) / ry * 12); x.beginPath(); x.arc(px, py, 6 + r() * 8, 0, Math.PI * 2); x.fill(); } };
  const palmTop = (cx, cy, L, droop, h0) => { for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, dx = Math.cos(a), up = Math.sin(a); x.strokeStyle = hsl(h0 + r() * 20, 45, 28 + r() * 10); x.lineWidth = 7; x.beginPath(); x.moveTo(cx, cy); x.quadraticCurveTo(cx + dx * L * 0.6, cy - up * L * 0.4 - 8, cx + dx * L, cy + droop - up * L * 0.2); x.stroke(); } };
  cell('farRoyal', () => { trunk(10, S * 0.78, '#b2ada2'); x.fillStyle = hsl(80, 40, 35); x.fillRect(S / 2 - 6, S * 0.12, 12, S * 0.12); palmTop(S / 2, S * 0.14, S * 0.4, 40, 80); });
  cell('farCoconut', () => { x.strokeStyle = '#8f8070'; x.lineWidth = 12; x.beginPath(); x.moveTo(S * 0.45, S); x.quadraticCurveTo(S * 0.5, S * 0.4, S * 0.62, S * 0.2); x.stroke(); palmTop(S * 0.62, S * 0.2, S * 0.36, 45, 78); });
  cell('farSabal', () => { trunk(14, S * 0.75, '#857a6a'); for (let i = 0; i < 26; i++) { const a = r() * Math.PI * 2, L = S * (0.18 + r() * 0.12); x.fillStyle = hsl(80 + r() * 20, 35, 26 + r() * 12); x.beginPath(); x.moveTo(S / 2, S * 0.22); x.arc(S / 2 + Math.cos(a) * L * 0.6, S * 0.22 + Math.sin(a) * L * 0.6, L * 0.5, a - 0.6, a + 0.6); x.fill(); } });
  cell('farOak', () => { trunk(18, S * 0.45, '#5a4c40'); crown(S / 2, S * 0.38, S * 0.48, S * 0.3, 85, 520); });
  cell('farPine', () => { trunk(8, S * 0.9, '#8a5a3c'); crown(S / 2, S * 0.2, S * 0.2, S * 0.17, 85, 220); });
  cell('farStreet', () => { trunk(10, S * 0.45, '#5a5048'); crown(S / 2, S * 0.36, S * 0.32, S * 0.32, 85, 420); });
  cell('farMangrove', () => { crown(S / 2, S * 0.45, S * 0.46, S * 0.32, 95, 500); });
  cell('farShrub', () => { crown(S / 2, S * 0.6, S * 0.45, S * 0.36, 90, 300); });
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter;
  ATLAS = { tex, canvas: cv }; return ATLAS;
}

// ---------------------------------------------------------------- MATERIALS
const NOISE_GLSL = `
float sN_h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float sN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(sN_h(i), sN_h(i+vec2(1,0)), f.x), mix(sN_h(i+vec2(0,1)), sN_h(i+vec2(1,1)), f.x), f.y); }
float sFbm(vec2 p){ return sN(p)*0.5 + sN(p*2.03)*0.25 + sN(p*4.01)*0.125 + sN(p*8.05)*0.0625; }`;
let MATS = null;
export function materials() {
  if (MATS) return MATS;
  const atlas = foliageAtlas();
  // the kit: vertex colour, per-vertex roughness and metalness, grime by height, night glow on aEmit
  const kit = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1 });
  const patchKit = (m, opts = {}) => {
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, { uNight: U.uNight, uTime: U.uTime, uWind: U.uWind });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
attribute vec2 aRM; attribute float aEmit; attribute float aSway; varying vec2 vRM; varying float vEmit; varying vec3 vWP; uniform float uTime; uniform float uWind;`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
vRM = aRM; vEmit = aEmit;
${opts.sway ? `#ifdef USE_INSTANCING
  float ph = instanceMatrix[3].x * 0.13 + instanceMatrix[3].z * 0.11;
#else
  float ph = 0.0;
#endif
  float s = aSway * uWind;
  transformed.x += (sin(uTime * 1.3 + ph) * 0.22 + sin(uTime * 3.7 + ph * 2.1 + position.y * 0.7) * 0.05) * s;
  transformed.z += (cos(uTime * 1.1 + ph * 1.3) * 0.16 + sin(uTime * 4.3 + ph + position.x) * 0.04) * s;
  transformed.y += sin(uTime * 2.3 + ph + position.x * 2.0) * 0.03 * s;` : ''}`)
        .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
vec4 wp4 = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
wp4 = instanceMatrix * wp4;
#endif
vWP = (modelMatrix * wp4).xyz;`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vRM; varying float vEmit; varying vec3 vWP; uniform float uNight;${NOISE_GLSL}`)
        .replace('#include <roughnessmap_fragment>', `float roughnessFactor = vRM.x;`)
        .replace('#include <metalnessmap_fragment>', `float metalnessFactor = vRM.y;`)
        .replace('#include <color_fragment>', `#include <color_fragment>
{ float gN = sFbm(vWP.xz * 0.9 + vWP.y * 0.7); float grime = clamp(1.0 - (vWP.y - 0.7) * 0.6, 0.0, 1.0);
  diffuseColor.rgb *= mix(1.0, 0.86 + 0.18 * gN, ${opts.sway ? '0.3' : '0.7'}) * (1.0 - 0.18 * grime * gN); }`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance += vColor.rgb * vEmit * (0.06 + uNight * 3.2);`);
    };
    m.customProgramCacheKey = () => 'city-kit' + (opts.sway ? '-sway' : '');
    return m;
  };
  patchKit(kit);
  const tree = patchKit(new THREE.MeshStandardMaterial({ vertexColors: true, map: atlas.tex, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 1, metalness: 1 }), { sway: true });
  { const ob = tree.onBeforeCompile; tree.onBeforeCompile = (sh, r) => { ob(sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', '')).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(0.10, 0.14, 0.05) * (1.0 - uNight);'); }; }
  // the street-name blades: an atlas of names, per-instance uv rect
  const blade = new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.2 });
  blade.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aRect;').replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\nvMapUv = aRect.xy + uv * aRect.zw;\n#endif');
    sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * 0.08;');
  };
  blade.customProgramCacheKey = () => 'city-blade';
  const lens = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  // the lamps' pools of light on the ground: additive, brighter at night
  const gc = document.createElement('canvas'); gc.width = gc.height = 128; const gx = gc.getContext('2d'), grd = gx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.35, 'rgba(255,255,255,0.55)'); grd.addColorStop(0.7, 'rgba(255,255,255,0.15)'); grd.addColorStop(1, 'rgba(255,255,255,0)'); gx.fillStyle = grd; gx.fillRect(0, 0, 128, 128);
  const glowTex = new THREE.CanvasTexture(gc);
  const glow = new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
  MATS = { kit, tree, blade, lens, glow, atlas };
  return MATS;
}
// street-name atlas: every name once (NYC green blades, white capitals)
export function nameAtlas(names) {
  const W = 512, H = 64, cols = 4, rows = Math.ceil(names.length / cols), cv = document.createElement('canvas'); cv.width = W * cols; cv.height = THREE.MathUtils.ceilPowerOfTwo(Math.max(64, rows * H));
  const x = cv.getContext('2d'), rect = new Map();
  names.forEach((n, i) => {
    const c = i % cols, r = Math.floor(i / cols), px = c * W, py = r * H;
    x.fillStyle = '#0b6a3a'; x.fillRect(px, py, W, H); x.strokeStyle = '#f4f4ee'; x.lineWidth = 4; x.strokeRect(px + 5, py + 5, W - 10, H - 10);
    x.fillStyle = '#f4f4ee'; let fs = 40; x.font = `bold ${fs}px "Highway Gothic", "Arial Narrow", Arial, sans-serif`;
    const t = n.toUpperCase(); while (x.measureText(t).width > W - 36 && fs > 16) { fs -= 2; x.font = `bold ${fs}px "Arial Narrow", Arial, sans-serif`; }
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, px + W / 2, py + H / 2 + 2);
    rect.set(n, [px / cv.width, 1 - (py + H) / cv.height, W / cv.width, H / cv.height]);
  });
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return { tex, rect, canvas: cv };
}
