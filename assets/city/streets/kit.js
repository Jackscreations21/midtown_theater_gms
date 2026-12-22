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
const WHITE_RECT = [0.02, 0.77, 0.2, 0.2];   // (the atlas's white cell)   // the atlas's white cell (top left; the canvas is flipped into v)
// the foliage atlas: 4 x 4 cells
export const CELL = { white: [0, 0], spray: [1, 0], broadleaf: [2, 0], oakleaf: [3, 0], leaflet: [0, 1], frond: [1, 1], fan: [2, 1], pine: [3, 1], flowers: [0, 2], grass: [1, 2], moss: [2, 2], mangrove: [3, 2],
  farStreet: [0, 3, 1], farRoyal: [1, 3, 1], farCoconut: [2, 3, 1], farSabal: [3, 3, 1], farOak: [4, 3, 1], farPine: [5, 3, 1], farMangrove: [6, 3, 1], farShrub: [7, 3, 1],
  leaves: [3, 0] };   // (rows 0-2: 4 cells of 512 px in a 2048 atlas; row 3: 8 tall cells of 256 x 512 — tools/city-foliage-atlas.py)
export const cellRect = (k, pad = 0.003) => { const [i, j, half] = CELL[k], w = half ? 0.125 : 0.25; return [i * w + pad, 1 - (j + 1) / 4 + pad, w - 2 * pad, 0.25 - 2 * pad]; };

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
      if (!o.uvAsIs && (o.rect || !o.keepUV)) uv.setXY(i, rect[0] + (o.rect ? uv.getX(i) : 0.5) * rect[2], rect[1] + (o.rect ? uv.getY(i) : 0.5) * rect[3]);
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
piece('hedge', 'fence', 'both', 'Hedge (clipped, 2.5 m, leaf cards on a core)', () => {
  const g = new GB(), r = rng(151), s = new RoundedBoxGeometry(2.5, 1.1, 0.8, 2, 0.22).translate(0, 0.55, 0);
  g.add(s, 0x3e5a2c, { rough: 0.95, vary: 0.2, sphereN: [0, 0.2, 0], up: 0.4 });
  for (let k = 0; k < 34; k++) { const x = -1.2 + r() * 2.4, top = r() < 0.45, z = top ? (r() - 0.5) * 0.7 : (r() < 0.5 ? -0.42 : 0.42), y = top ? 1.12 : 0.15 + r() * 0.9; leafCard(g, 'oakleaf', x, y - 0.3, z, 0.65, new THREE.Color(0x7d9a56).offsetHSL(0, 0, (r() - 0.5) * 0.08), r, [0, 0.3, 0], 0.1, 0.4); }
  return g.build();
}, { tree: true });
piece('railing-promenade', 'fence', 'fl', 'Promenade balustrade (2.5 m: plinth, turned balusters, coped rail, a post)', () => {
  const g = new GB(), stone = 0xdcd3c2;
  g.add(rbox(2.5, 0.16, 0.3, 0.03), stone, { m: T(0, 0, 0), rough: 0.85, vary: 0.04 });   // the plinth
  for (let k = 0; k < 9; k++) g.add(lathe([[0.055, 0], [0.06, 0.05], [0.04, 0.12], [0.075, 0.32], [0.085, 0.42], [0.05, 0.6], [0.04, 0.66], [0.06, 0.7]], 8), stone, { m: T(-1.0 + k * 0.25, 0.16, 0), rough: 0.8 });
  g.add(rbox(2.5, 0.14, 0.32, 0.04), stone, { m: T(0, 0.86, 0), rough: 0.8 });   // the coped rail
  g.add(rbox(0.36, 1.08, 0.36, 0.04), stone, { m: T(-1.25, 0, 0), rough: 0.85 });   // the post, its cap
  g.add(rbox(0.44, 0.08, 0.44, 0.03), stone, { m: T(-1.25, 1.08, 0), rough: 0.85 });
  return g.build();
});
piece('planter-round', 'planting', 'both', 'Planter (round, cast stone, for a palm)', () => { const g = new GB(); g.add(lathe([[0, 0.05], [0.8, 0.05], [0.85, 0.1], [0.95, 0.55], [1.0, 0.6], [0.88, 0.62], [0, 0.6]], 24), 0xd6ccb8, { rough: 0.85, vary: 0.04 }); g.add(cyl(0.86, 0.86, 0.01, 24), 0x3a2e22, { m: T(0, 0.58, 0), rough: 1 }); return g.build(); });
piece('seawall-ladder', 'water', 'fl', 'Seawall ladder (galvanised, over the cap into the water)', () => { const g = new GB(), c = 0xa7adb2, o = { rough: 0.35, metal: 0.8 }; for (const x of [-0.22, 0.22]) g.add(tube([[x, -3.2, -0.05], [x, 0.1, -0.05], [x, 0.45, 0.1], [x, 0.4, 0.45]], 0.025, 10, 6), c, o); for (let k = 0; k < 10; k++) g.add(cyl(0.016, 0.016, 0.44, 6), c, { ...o, m: T(0, -3.0 + k * 0.32, -0.05, 0, 0, Math.PI / 2) }); return g.build(); });
piece('bollard-lit', 'furniture', 'both', 'Lit bollard (a glowing band at night)', () => { const g = new GB(); g.add(lathe([[0.11, 0], [0.11, 0.7], [0.1, 0.78], [0.05, 0.86], [0, 0.87]], 14), 0x30343a, { rough: 0.4, metal: 0.7 }); g.add(cyl(0.112, 0.112, 0.08, 14, true), 0xfff0d0, { m: T(0, 0.6, 0), emit: 1, rough: 0.2 }); return g.build(); }, { lamp: { h: 0.65, reach: 0, col: 0xffe2b0, r: 1.6 } });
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

// -- planting. The leaves are photographs (Poly Haven CC0 leaf sheets, composed into assets/city/streets/foliage-*.* by
// tools/city-foliage-atlas.py); palms are built leaflet by leaflet; every crown's normals point out from its centre so it
// shades as a mass. Three levels each: near (full), mid (fewer cards, fronds as textured strips), far (three crossed cards).
const sw = h => (x, y) => Math.pow(Math.max(0, y / h), 1.6);
// a leaf card: w x h, centred on (x, y, z), turned at random, its normals from the crown's centre c
function leafCard(g, cell, x, y, z, s, col, rnd, c, sway, up = 0.3) {
  const q = card(s, s, 1).translate(0, -s / 2, 0);
  g.add(q, col, { m: T(x, y + s * 0.45, z, rnd() * Math.PI * 2, (rnd() - 0.5) * 1.6, (rnd() - 0.5) * 1.0), rect: cellRect(cell), sway: () => sway, vary: 0.1, rough: 0.72, sphereN: c, up });
}
// a crown: n cards scattered in an ellipsoid (rx, ry, rz) about (cx, cy, cz), colours varied card by card
function crown(g, cell, cx, cy, cz, rx, ry, rz, n, s, base, rnd, sway = 0.35, flat = 0) {
  const C = new THREE.Color(base);
  for (let i = 0; i < n; i++) {
    let x, y, z; do { x = rnd() * 2 - 1; y = rnd() * 2 - 1; z = rnd() * 2 - 1; } while (x * x + y * y + z * z > 1);
    const shell = 0.55 + 0.45 * Math.sqrt(x * x + y * y + z * z);   // more on the outside
    const k = 0.82 + rnd() * 0.3, hue = (rnd() - 0.5) * 0.05;
    const col = C.clone().offsetHSL(hue, (rnd() - 0.5) * 0.1, (rnd() - 0.5) * 0.06).multiplyScalar(k * (0.85 + 0.25 * (y * 0.5 + 0.5)));
    leafCard(g, cell, cx + x * rx * shell, cy + y * ry * shell - flat * Math.abs(y), cz + z * rz * shell, s * (0.8 + rnd() * 0.45), col, rnd, [cx, cy - ry * 0.4, cz], sway);
  }
}
function branch(g, a, b, r0, r1, col, rad = 6, sway = 0) {
  const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.15 * Math.hypot(b[0] - a[0], b[2] - a[2]) * 0.2, (a[2] + b[2]) / 2];
  g.add(tube([a, mid, b], t => r0 + (r1 - r0) * t, 4, rad), col, { rough: 0.95, vary: 0.15, sway: (x, y, z) => sway * Math.hypot(x, z) / 12 });
}
// one pinnate frond, leaflet by leaflet: rachis along local +x drooping, leaflets in a V, swept toward the tip
function pinnate(len, droop, n, maxL, lift = 0.25) {
  const pos = [], uv = [], idx = [], R = cellRect('leaflet'), rach = [];
  const P = t => [len * t, lift * len * Math.sin(Math.PI * t * 0.7) - droop * t * t, 0];
  for (let i = 0; i < n; i++) {
    const t = 0.08 + 0.9 * i / n, b = P(t), L = maxL * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.05 + 0.03)), 0.75);
    const t2 = Math.min(1, t + 0.02), b2 = P(t2), fx = b2[0] - b[0], fy = b2[1] - b[1], fl = Math.hypot(fx, fy) || 1;
    for (const s of [1, -1]) {
      const sweep = 0.9 - 0.4 * t, hang = 0.45 + 0.5 * t;   // forward angle, droop of the leaflet
      const dx = Math.cos(sweep) * fx / fl, dy = Math.cos(sweep) * fy / fl - Math.sin(hang) * 0.6, dz = s * Math.sin(sweep) * Math.cos(hang);
      const dl = Math.hypot(dx, dy, dz), tip = [b[0] + dx / dl * L, b[1] + dy / dl * L, b[2] + dz / dl * L];
      const w = 0.055 + 0.03 * Math.sin(Math.PI * t), wx = 0, wy = w * 0.9, wz = 0;   // width across, mostly vertical so it reads from the side and above
      const k = pos.length / 3;
      pos.push(b[0] - wx, b[1] - wy, b[2], b[0] + wx, b[1] + wy, b[2], tip[0] + wx, tip[1] + wy, tip[2], tip[0] - wx, tip[1] - wy, tip[2]);
      uv.push(R[0], R[1], R[0], R[1] + R[3], R[0] + R[2], R[1] + R[3], R[0] + R[2], R[1]);
      idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const rg = tube([P(0), P(0.33), P(0.66), P(1)], t => 0.05 * (1 - 0.75 * t), 8, 4);
  return { leaves: g, rachis: rg, P };
}
const PALM_BARK = (lo, hi, ring = 0.22) => (x, y) => { const k = (y % ring) / ring, c = new THREE.Color(lo).lerp(new THREE.Color(hi), 0.5 + 0.5 * Math.sin(y * 1.7)); return k < 0.12 ? c.clone().multiplyScalar(0.72) : c; };
function palmCrown(g, cx, cy, cz, n, len, droop, maxL, lod, col, rnd, tilt = 0) {
  for (let k = 0; k < n; k++) {
    const a = k / n * Math.PI * 2 + rnd() * 0.25, up = (k % 3 === 0 ? 0.55 : k % 3 === 1 ? 0.15 : -0.15) + (rnd() - 0.5) * 0.25;
    const L = len * (0.85 + rnd() * 0.25), m = T(cx, cy, cz, a, 0, up + tilt);
    if (lod === 0) {
      const f = pinnate(L, droop * (1.1 - up), 28, maxL);
      g.add(f.leaves, new THREE.Color(col).offsetHSL((rnd() - 0.5) * 0.03, 0, (rnd() - 0.5) * 0.05), { m, keepUV: true, rect: null, sway: (x, y) => 0.6 + Math.max(0, cy - y) * 0.25, rough: 0.6, sphereN: [cx, cy - 1.2, cz], up: 0.7, uvAsIs: true });
      g.add(f.rachis, 0x9a9468, { m, rough: 0.7, sway: (x, y) => 0.6 + Math.max(0, cy - y) * 0.25 });
    } else {
      const fr = frond(L, maxL * 1.7, droop * (1.1 - up), 6, 0.35);
      g.add(fr, col, { m, rect: cellRect('frond'), sway: (x, y) => 0.6 + Math.max(0, cy - y) * 0.25, rough: 0.6, sphereN: [cx, cy - 1.2, cz], up: 0.7 });
    }
  }
}
function palmRoyal(lod) {
  if (lod >= 2) return farCard('farRoyal', 8, 17.5);
  const g = new GB(), r = rng(21), H = 13.2;
  g.add(lathe([[0.48, 0], [0.4, 0.5], [0.33, 2], [0.36, 6.5], [0.4, 9], [0.33, 11.5], [0.29, H]], lod ? 10 : 16), 0x8e8a82, { rough: 0.85, sway: sw(H * 2), colFn: PALM_BARK(0x86827a, 0x9c988e, 0.3) });
  g.add(lathe([[0.29, 0], [0.33, 0.4], [0.33, 2.0], [0.26, 2.5], [0.12, 2.75]], lod ? 8 : 14), 0x6f8f46, { m: T(0, H, 0), rough: 0.55, sway: sw(H * 1.6) });
  palmCrown(g, 0, H + 2.3, 0, lod ? 10 : 16, 4.6, 2.6, 1.05, lod, 0x86a85a, r);
  return g.build();
}
function palmCoconut(lod) {
  if (lod >= 2) return farCard('farCoconut', 8, 12.5);
  const g = new GB(), r = rng(33);
  const pts = [[0, 0, 0], [0.35, 3, 0], [1.1, 6, 0], [2.1, 8.5, 0], [2.85, 10.4, 0]];
  g.add(tube(pts, t => 0.3 - t * 0.11, lod ? 8 : 18, lod ? 7 : 12), 0x8f8070, { rough: 0.9, sway: (x, y) => Math.pow(y / 22, 1.6), colFn: PALM_BARK(0x857868, 0x9c8e7c, 0.2) });
  palmCrown(g, 2.85, 10.5, 0, lod ? 11 : 18, 4.4, 3.4, 0.95, lod, 0x8cab5c, r, -0.1);
  // the dead fronds hanging under the crown and the nuts
  for (let k = 0; k < (lod ? 2 : 4); k++) g.add(frond(3.0, 0.9, 2.6, 5, 0.4), 0x8a6e44, { m: T(2.85, 10.2, 0, k * 1.6 + 0.4, 0, -0.9), rect: cellRect('frond'), sway: 0.6, rough: 0.9 });
  if (!lod) for (let k = 0; k < 7; k++) g.add(sph(0.15, 8, 6), k % 3 ? 0x7a6a2a : 0x5e7a2a, { m: T(2.85 + Math.cos(k * 0.9) * 0.28, 10.15 - (k % 2) * 0.18, Math.sin(k * 0.9) * 0.28), rough: 0.5, sway: 0.5 });
  return g.build();
}
function pleatedFan(R, segs) {   // a costapalmate fan: a half disc, its segments folded up and down, split at the rim
  const pos = [], uv = [], idx = [], C = cellRect('fan');
  pos.push(0, 0, 0); uv.push(C[0] + C[2] * 0.5, C[1] + C[3] * 0.5);
  for (let i = 0; i <= segs * 2; i++) {
    const a = -Math.PI / 2 + i / (segs * 2) * Math.PI, rr = i % 2 ? R * 0.96 : R, fold = (i % 2 ? 1 : -1) * R * 0.07;
    pos.push(Math.cos(a) * rr, Math.sin(a) * rr * 0.98, fold + Math.cos(a) * R * 0.12);
    uv.push(C[0] + C[2] * (0.5 + 0.5 * Math.cos(a) * rr / R), C[1] + C[3] * (0.5 + 0.5 * Math.sin(a) * rr / R));
  }
  for (let i = 1; i <= segs * 2; i++) idx.push(0, i, i + 1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function palmSabal(lod) {
  if (lod >= 2) return farCard('farSabal', 6, 10.5);
  const g = new GB(), r = rng(45), H = 8.4;
  g.add(lathe([[0.32, 0], [0.28, 1], [0.27, 6], [0.3, 7.5], [0.34, H]], lod ? 8 : 14), 0x8c8170, { rough: 0.95, vary: 0.18, sway: sw(H * 2), colFn: PALM_BARK(0x7c7262, 0x968a78, 0.35) });
  if (!lod) for (let k = 0; k < 40; k++) { const y = 2.5 + k * 0.15, a = k * 2.4; g.add(box(0.12, 0.38, 0.07), k % 2 ? 0x7a6a56 : 0x6a5c4a, { m: T(Math.cos(a) * 0.3, y, Math.sin(a) * 0.3, -a, 0.55), rough: 0.95, sway: sw(H * 2) }); }
  const n = lod ? 14 : 26;
  for (let k = 0; k < n; k++) {
    const u = (k + 0.5) / n, el = Math.acos(1 - u * 1.5) - 0.15, a = k * 2.399, L = 1.6 + r() * 0.4;
    const ex = Math.cos(a) * Math.sin(el), ez = Math.sin(a) * Math.sin(el), ey = Math.cos(el);
    g.add(tube([[0, H + 0.2, 0], [ex * L * 0.5, H + 0.2 + ey * L * 0.5, ez * L * 0.5], [ex * L, H + 0.2 + ey * L * 0.75, ez * L]], 0.025, 3, 4), 0x7a8a4a, { sway: 0.5, rough: 0.7 });
    const dead = !lod && el > 1.9 && k % 2;
    g.add(pleatedFan(1.4, lod ? 6 : 11), dead ? 0x8f7a50 : new THREE.Color(0x8aa65a).offsetHSL((r() - 0.5) * 0.03, 0, (r() - 0.5) * 0.06), { m: T(ex * L, H + 0.2 + ey * L * 0.75, ez * L, -a + Math.PI / 2, -(Math.PI / 2 - el) * 0.95, 0), keepUV: true, uvAsIs: true, sway: 0.9, rough: 0.65, sphereN: [0, H, 0], up: 0.4 });
  }
  return g.build();
}
function liveOak(lod) {
  if (lod >= 2) return farCard('farOak', 20, 11, 3);
  const g = new GB(), r = rng(57), bark = 0x5c5046;
  g.add(lathe([[1.0, 0], [0.75, 0.35], [0.62, 1.4], [0.68, 2.4], [0.45, 3.0]], lod ? 8 : 14), bark, { rough: 0.95, vary: 0.25 });
  const limbs = lod ? 5 : 8;
  for (let k = 0; k < limbs; k++) {
    const a = k / limbs * Math.PI * 2 + r() * 0.5, L = 6.5 + r() * 3.5, dx = Math.cos(a), dz = Math.sin(a);
    const p0 = [0, 2.4, 0], p1 = [dx * L * 0.35, 3.6 + r() * 0.6, dz * L * 0.35], p2 = [dx * L * 0.7, 3.6 + r() * 0.8, dz * L * 0.7], p3 = [dx * L, 4.6 + r() * 1.6, dz * L];
    g.add(tube([p0, p1, p2, p3], t => 0.36 * (1 - t * 0.78), lod ? 5 : 9, lod ? 5 : 7), bark, { rough: 0.95, vary: 0.25, sway: (x, y, z) => Math.hypot(x, z) / 40 });
    if (!lod) for (const t of [0.5, 0.8]) { const b = [dx * L * t, 4 + t * 1.2, dz * L * t], a2 = a + (r() - 0.5) * 1.8, l2 = 2.5 + r() * 2; branch(g, b, [b[0] + Math.cos(a2) * l2, b[1] + 1.2 + r() * 1.2, b[2] + Math.sin(a2) * l2], 0.12, 0.04, bark, 5, 0.5); }
    crown(g, 'oakleaf', dx * L * 0.72, 6.0 + r() * 0.8, dz * L * 0.72, 3.6, 1.6, 3.6, lod ? 18 : 48, 2.3, 0x8aa262, r, 0.3);
    if (!lod) for (let m = 0; m < 3; m++) { const t = 0.4 + r() * 0.5; g.add(card(0.7, 1.9, 1).translate(0, -1.9, 0), 0xa8ae96, { m: T(dx * L * t + (r() - 0.5), 4.3 + t * 1.3, dz * L * t + (r() - 0.5), r() * 3), rect: cellRect('moss'), sway: 0.8, rough: 0.9 }); }
  }
  crown(g, 'oakleaf', 0, 7.6, 0, 5, 1.9, 5, lod ? 16 : 50, 2.5, 0x86a060, r, 0.3);
  return g.build();
}
function streetTree(lod) {
  if (lod >= 2) return farCard('farStreet', 6.5, 10);
  const g = new GB(), r = rng(69), bark = 0x6a6258;
  g.add(lathe([[0.22, 0], [0.17, 0.3], [0.15, 2.4], [0.12, 3.0]], lod ? 6 : 10), bark, { rough: 0.95, vary: 0.2, colFn: (x, y, z) => new THREE.Color(Math.sin(x * 40 + y * 3) > 0.3 ? 0x8a8474 : 0x5e564c) });
  const tips = [];
  for (let k = 0; k < (lod ? 3 : 4); k++) {
    const a = k / 4 * Math.PI * 2 + r() * 0.6, dx = Math.cos(a), dz = Math.sin(a), b = [dx * 1.3, 5.0, dz * 1.3];
    branch(g, [0, 2.8, 0], b, 0.11, 0.06, bark, 6, 0.3);
    for (let j = 0; j < (lod ? 1 : 3); j++) { const a2 = a + (r() - 0.5) * 1.6, t = [b[0] + Math.cos(a2) * 1.4, b[1] + 1.2 + r() * 1.6, b[2] + Math.sin(a2) * 1.4]; if (!lod) branch(g, b, t, 0.05, 0.02, bark, 4, 0.5); tips.push(t); }
  }
  crown(g, 'broadleaf', 0, 6.4, 0, 2.8, 2.5, 2.8, lod ? 34 : 84, 1.9, 0x9ab46a, r, 0.4);
  for (const t of tips) crown(g, 'broadleaf', t[0], t[1], t[2], 0.9, 0.8, 0.9, lod ? 2 : 5, 1.4, 0x92ae64, r, 0.45);
  return g.build();
}
function slashPine(lod) {
  if (lod >= 2) return farCard('farPine', 6.5, 18);
  const g = new GB(), r = rng(81);
  g.add(lathe([[0.32, 0], [0.25, 1], [0.17, 10], [0.1, 15], [0.04, 17.5]], lod ? 6 : 12), 0x8a5a3c, { rough: 0.95, sway: sw(36), colFn: (x, y, z) => new THREE.Color(Math.sin(y * 9 + Math.atan2(z, x) * 3) > 0.2 ? 0x9a6a48 : 0x6a4430) });
  for (let k = 0; k < (lod ? 7 : 14); k++) {
    const y = 10.5 + k * 0.48, a = k * 2.4, L = 1.6 + r() * 1.4 - k * 0.06, dx = Math.cos(a), dz = Math.sin(a), tip = [dx * L, y + 0.5, dz * L];
    branch(g, [0, y, 0], tip, 0.07, 0.03, 0x6a4a34, 4, 0.4);
    crown(g, 'pine', tip[0], tip[1] + 0.3, tip[2], 0.7, 0.35, 0.7, lod ? 2 : 4, 1.5, 0x7d9a58, r, y / 25);
  }
  crown(g, 'pine', 0, 17.2, 0, 0.7, 0.6, 0.7, 4, 1.8, 0x7d9a58, r, 0.8);
  return g.build();
}
function mangrove(lod) {
  if (lod >= 2) return farCard('farMangrove', 6.5, 4.8);
  const g = new GB(), r = rng(93);
  for (let k = 0; k < (lod ? 5 : 12); k++) { const a = k / 12 * Math.PI * 2 + r() * 0.4, R = 1.3 + r() * 1.1; g.add(tube([[Math.cos(a) * R, -0.7, Math.sin(a) * R], [Math.cos(a) * R * 0.75, 0.5 + r() * 0.4, Math.sin(a) * R * 0.75], [Math.cos(a) * R * 0.3, 1.2, Math.sin(a) * R * 0.3], [0, 1.4, 0]], t => 0.055 * (1 - t * 0.3), 6, 5), 0x6a5c4a, { rough: 0.95, vary: 0.2 }); }
  g.add(tube([[0, 1.3, 0], [0.2, 2.2, 0.1], [0.1, 3.0, -0.1]], 0.13, 4, 6), 0x5e5040, { rough: 0.95 });
  crown(g, 'mangrove', 0, 3.2, 0, 2.6, 1.2, 2.6, lod ? 18 : 60, 1.7, 0x7a9858, r, 0.3);
  return g.build();
}
function shrub(lod) {
  if (lod >= 2) return farCard('farShrub', 1.8, 1.5);
  const g = new GB(), r = rng(105);
  crown(g, 'oakleaf', 0, 0.8, 0, 0.85, 0.6, 0.85, lod ? 10 : 30, 1.0, 0x86a25e, r, 0.15);
  return g.build();
}
function palmetto(lod) {
  const g = new GB(), r = rng(117);
  for (let k = 0; k < (lod ? 6 : 12); k++) { const a = k * 2.4, el = 0.5 + r() * 0.8, ex = Math.cos(a) * Math.sin(el), ez = Math.sin(a) * Math.sin(el); g.add(pleatedFan(0.6, 7), new THREE.Color(0x98a868).offsetHSL(0, 0, (r() - 0.5) * 0.08), { m: T(ex * 0.8, 0.35 + Math.cos(el) * 0.7, ez * 0.8, -a + Math.PI / 2, -(Math.PI / 2 - el)), keepUV: true, uvAsIs: true, sway: 0.4, sphereN: [0, 0, 0], up: 0.5 }); }
  return g.build();
}
function flowerBed() {
  const g = new GB(), r = rng(129);
  g.add(rbox(3.0, 0.45, 1.4, 0.08, 2), 0xcfc6b4, { rough: 0.85 });
  g.add(box(2.8, 0.02, 1.2), 0x3a2e22, { m: T(0, 0.42, 0), rough: 1 });
  for (let k = 0; k < 16; k++) leafCard(g, 'flowers', -1.2 + (k % 8) * 0.34, 0.55 + r() * 0.15, k < 8 ? -0.28 : 0.28, 0.7, 0xffffff, r, [0, 0, 0], 0.15, 0.7);
  return g.build();
}
function seaOats() { const g = new GB(), r = rng(141); for (let k = 0; k < 6; k++) g.add(card(0.9, 1.15), 0xffffff, { m: T((r() - 0.5) * 0.6, 0, (r() - 0.5) * 0.6, r() * 3), rect: cellRect('grass'), sway: (x, y) => y * 0.6, sphereN: [0, -0.5, 0], up: 0.8 }); return g.build(); }
function farCard(cell, w, h, n = 3) { const g = new GB(); for (let i = 0; i < n; i++) g.add(card(w, h), 0xffffff, { m: T(0, 0, 0, i * Math.PI / n), rect: cellRect(cell), sway: (x, y) => (y / h) * 0.4, sphereN: [0, h * 0.35, 0], up: 0.5 }); return g.build(); }

const TREES = {
  'palm-royal': ['Royal palm (ringed grey trunk, green crownshaft, leaflet fronds)', palmRoyal], 'palm-coconut': ['Coconut palm (leaning, nuts, dead fronds)', palmCoconut], 'palm-sabal': ['Sabal (cabbage) palm (bootjacks, pleated fans)', palmSabal],
  'oak-live': ['Live oak (low spreading limbs, Spanish moss)', liveOak], 'tree-street': ['Street tree (plane / honey locust, branched)', streetTree], 'pine-slash': ['Slash pine', slashPine],
  'mangrove': ['Red mangrove (prop roots)', mangrove], 'shrub': ['Shrub (sea grape / pittosporum)', shrub],
};
for (const [id, [name, f]] of Object.entries(TREES)) for (const lod of [0, 1, 2]) piece(lod ? `${id}@${lod}` : id, 'planting', 'both', name + (lod ? ` (${['', 'mid', 'far card'][lod]})` : ''), () => f(lod), { tree: true, lod, base: id });
piece('palmetto', 'planting', 'fl', 'Saw palmetto (low pleated fans)', () => palmetto(0), { tree: true });
piece('flower-bed', 'planting', 'both', 'Flower bed (raised planter, hibiscus and bougainvillea)', () => flowerBed(), { tree: true });
piece('sea-oats', 'planting', 'fl', 'Sea oats / dune grass tuft', () => seaOats(), { tree: true });


// -- far levels for the lights and signals (lod 2): a few prisms each, the lens still lit
function farLamp(h, reach, col, poleC, twin = false, post = false) {
  const g = new GB(), o = { rough: 0.5, metal: 0.5 };
  g.add(cyl(0.07, 0.11, h, 5), poleC, o);
  for (const s of twin ? [1, -1] : [1]) {
    if (!post) g.add(box(0.06, 0.06, reach), poleC, { ...o, m: T(0, h, s * reach / 2) });
    g.add(box(0.36, 0.14, 0.5), poleC, { ...o, m: T(0, h - 0.12, s * reach) });
    g.add(box(0.3, 0.02, 0.42), col, { m: T(0, h - 0.13, s * reach), emit: 1 });
  }
  return g.build();
}
piece('nyc-davit@far', 'light', 'nyc', 'NYC davit (far)', () => farLamp(8.9, 2.35, COL.lensCool, COL.poleNYC), { lod: 2, lamp: PIECES['nyc-davit'].lamp });
piece('nyc-bishop@far', 'light', 'nyc', "Bishop's crook (far)", () => farLamp(6.0, 0.95, COL.lensWarm, COL.poleGreen), { lod: 2, lamp: PIECES['nyc-bishop'].lamp });
piece('fl-cobra@far', 'light', 'fl', 'Cobra-head (far)', () => farLamp(9.6, 3.3, COL.lensWarm, COL.concrete), { lod: 2, lamp: PIECES['fl-cobra'].lamp });
piece('fl-cobra-twin@far', 'light', 'fl', 'Twin cobra-head (far)', () => farLamp(10.6, 3.5, COL.lensWarm, COL.concrete, true), { lod: 2, lamp: PIECES['fl-cobra-twin'].lamp });
piece('fl-acorn@far', 'light', 'fl', 'Acorn (far)', () => farLamp(4.9, 0, COL.lensWarm, 0x1d2a24, false, true), { lod: 2, lamp: PIECES['fl-acorn'].lamp });
piece('bridge-lamp@far', 'light', 'fl', 'Bridge lamp (far)', () => farLamp(8.0, 1.75, COL.lensWarm, COL.galv), { lod: 2, lamp: PIECES['bridge-lamp'].lamp });
piece('park-lamp@far', 'light', 'both', 'Park lantern (far)', () => farLamp(3.5, 0, COL.lensWarm, 0x22262a, false, true), { lod: 2, lamp: PIECES['park-lamp'].lamp });
piece('utility-pole@far', 'utility', 'fl', 'Utility pole (far)', () => { const g = new GB(); g.add(cyl(0.12, 0.16, 11.6, 5), 0x6d5a45, { rough: 0.95 }); g.add(box(2.4, 0.12, 0.12), 0x6a5640, { m: T(0, 10.8, 0.14) }); return g.build(); }, { lod: 2, lamp: PIECES['utility-pole'].lamp, wires: PIECES['utility-pole'].wires });
for (const [id, arm] of [['signal-mast-short', 2.2], ['signal-mast', 8], ['signal-mast-long', 13]]) piece(id + '@far', 'signal', 'both', 'Signal pole (far)', () => { const g = new GB(); g.add(cyl(0.11, 0.15, 7.3, 5), COL.galv, { rough: 0.4, metal: 0.7 }); g.add(box(0.12, 0.12, arm), COL.galv, { m: T(0, 6.2, arm / 2), rough: 0.4, metal: 0.7 }); return g.build(); }, { lod: 2, signal: PIECES[id].signal });
piece('signal-head@far', 'signal', 'both', 'Signal head (far)', () => { const g = new GB(); g.add(box(0.5, 1.1, 0.25), COL.signalY, { m: T(0, -1.1, 0), rough: 0.5 }); return g.build(); }, { lod: 2 });


// -- the squares' set pieces
piece('tkts-steps', 'square', 'nyc', 'Red steps (a stepped glass grandstand over a ticket booth, lit from inside)', () => {
  const g = new GB(), W = 9, D = 13, n = 14;
  for (let k = 0; k < n; k++) { const y = k * 0.33, z = -D / 2 + k * (D / n); g.add(box(W, 0.06, D / n + 0.02), 0xc4202a, { m: T(0, y + 0.3, z + D / n / 2), rough: 0.15, metal: 0.1, emit: 0.6 }); g.add(box(W, 0.33, 0.04), 0xd83038, { m: T(0, y, z), rough: 0.1, emit: 0.85 }); }
  g.add(box(W + 0.2, 0.08, 0.1), 0xb8bcc0, { m: T(0, n * 0.33 + 0.35, D / 2), rough: 0.3, metal: 0.8 });
  for (const s of [1, -1]) { g.add(box(0.1, n * 0.33 + 1.2, D), 0x9fb8c4, { m: T(s * (W / 2 + 0.05), 0, 0), rough: 0.05, metal: 0.2 }); for (let k = 0; k <= 6; k++) g.add(cyl(0.03, 0.03, 1.0, 6), 0xb8bcc0, { m: T(s * (W / 2 - 0.1), (k / 6) * n * 0.33 + 0.3, -D / 2 + k / 6 * D), rough: 0.3, metal: 0.8 }); }
  g.add(box(W - 0.4, 2.6, 3.2), 0x1c1c22, { m: T(0, 0, -D / 2 + 1.7), rough: 0.4 });
  g.add(box(W - 0.6, 0.6, 0.05), 0xff3a3a, { m: T(0, 2.0, -D / 2 + 0.08), emit: 1.2 });
  return g.build();
});
piece('statue', 'square', 'both', 'Statue on a granite plinth (bronze, a figure with a raised arm)', () => {
  const g = new GB(), granite = 0x8e8a84, bronze = 0x5a4a32, o = { rough: 0.35, metal: 0.9 };
  g.add(rbox(4.2, 0.5, 4.2, 0.06), granite, { rough: 0.55 }); g.add(rbox(3.2, 0.4, 3.2, 0.05), granite, { m: T(0, 0.5, 0), rough: 0.55 }); g.add(rbox(2.2, 2.6, 2.2, 0.08), 0x9a958e, { m: T(0, 0.9, 0), rough: 0.5 }); g.add(rbox(2.6, 0.35, 2.6, 0.06), granite, { m: T(0, 3.5, 0), rough: 0.55 });
  const y = 3.85; g.add(lathe([[0.32, 0], [0.36, 0.9], [0.3, 1.0], [0.36, 1.6], [0.42, 2.1], [0.2, 2.3], [0.17, 2.45], [0.2, 2.6], [0.17, 2.85], [0, 2.9]], 14), bronze, { ...o, m: T(0, y, 0, 0, 0, 0, 1, 1, 0.75) });
  g.add(tube([[0.35, y + 2.05, 0], [0.6, y + 2.6, 0.1], [0.75, y + 3.25, 0.15]], 0.09, 6, 6), bronze, o); g.add(tube([[-0.35, y + 2.0, 0], [-0.5, y + 1.5, 0.15], [-0.45, y + 1.05, 0.25]], 0.09, 6, 6), bronze, o);
  g.add(lathe([[0, 0], [0.5, 0.05], [0.55, 0.3], [0.3, 1.4], [0, 1.45]], 12), bronze, { ...o, m: T(0.35, y + 0.0, 0.05, 0, 0, 0, 0.5, 1, 0.5) });
  return g.build();
});
piece('clock-column', 'square', 'nyc', 'Four-faced street clock on a fluted column', () => {
  const g = new GB(), c = 0x2b3a32, o = { rough: 0.35, metal: 0.7 };
  g.add(lathe([[0.55, 0], [0.55, 0.3], [0.4, 0.45], [0.3, 0.7], [0.22, 0.9], [0.2, 4.6], [0.28, 4.8], [0.3, 5.0]], 20), c, o);
  for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; g.add(cyl(0.025, 0.025, 3.6, 4), 0x3a4a42, { ...o, m: T(Math.cos(a) * 0.2, 1.0, Math.sin(a) * 0.2) }); }
  g.add(rbox(1.3, 1.3, 1.3, 0.12, 2), c, { ...o, m: T(0, 5.0, 0) });
  for (const f of [0, 1, 2, 3]) { const a = f * Math.PI / 2; g.add(cyl(0.52, 0.52, 0.04, 28).rotateX(Math.PI / 2), 0xf4efe0, { m: T(Math.sin(a) * 0.66, 5.65, Math.cos(a) * 0.66, a), emit: 0.5, rough: 0.3 }); g.add(box(0.04, 0.4, 0.02), 0x111111, { m: T(Math.sin(a) * 0.69, 5.62, Math.cos(a) * 0.69, a, 0, 0.6) }); g.add(box(0.03, 0.3, 0.02), 0x111111, { m: T(Math.sin(a) * 0.69, 5.62, Math.cos(a) * 0.69, a, 0, -1.9) }); }
  g.add(lathe([[0.75, 0], [0.5, 0.3], [0.2, 0.6], [0.08, 0.9], [0, 1.0]], 16), c, { ...o, m: T(0, 6.3, 0) }); g.add(sph(0.12, 10, 8), 0xc8a040, { m: T(0, 7.35, 0), rough: 0.3, metal: 1 });
  return g.build();
});
piece('cafe-set', 'square', 'both', 'Café table and four chairs (bistro, the squares)', () => {
  const g = new GB(), c = 0x3a4a3e, o = { rough: 0.4, metal: 0.7 };
  g.add(cyl(0.38, 0.38, 0.03, 18), c, { ...o, m: T(0, 0.72, 0) }); g.add(cyl(0.03, 0.03, 0.72, 6), c, o); g.add(cyl(0.22, 0.24, 0.03, 12), c, o);
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.4, x = Math.cos(a) * 0.72, z = Math.sin(a) * 0.72; g.add(rbox(0.42, 0.03, 0.42, 0.01), c, { ...o, m: T(x, 0.45, z, -a) }); g.add(rbox(0.42, 0.42, 0.03, 0.01), c, { ...o, m: T(x + Math.cos(a) * 0.2, 0.47, z + Math.sin(a) * 0.2, -a + Math.PI / 2, -0.15) }); for (const d of [[-0.17, -0.17], [0.17, -0.17], [0.17, 0.17], [-0.17, 0.17]]) g.add(cyl(0.012, 0.012, 0.45, 4), c, { ...o, m: T(x + d[0], 0, z + d[1]) }); }
  g.add(cyl(0.025, 0.025, 2.4, 6), 0xdddddd, { m: T(0, 0.72, 0) }); for (let k = 0; k < 8; k++) g.add(new THREE.ConeGeometry(1.25, 0.4, 2, 1, true, k / 8 * Math.PI * 2, Math.PI / 4).translate(0, 2.95, 0), k % 2 ? 0xf2ede0 : 0x2f5a4a, { rough: 0.7 });
  return g.build();
});
piece('planter-box', 'square', 'both', 'Planter box (granite, 2.4 m, with a tree pit)', () => { const g = new GB(); g.add(rbox(2.4, 0.55, 2.4, 0.06, 2), 0x9a958e, { rough: 0.55 }); g.add(box(2.1, 0.02, 2.1), 0x3a2e22, { m: T(0, 0.52, 0), rough: 1 }); return g.build(); });

export function pieceList() { return Object.values(PIECES); }
const GEOM = new Map();
export function geometryOf(id) { let g = GEOM.get(id); if (!g) { const P = PIECES[id]; if (!P) throw new Error('streets: no piece ' + id); g = P.make(); g.userData.piece = id; GEOM.set(id, g); } return g; }
export const pieceInfo = id => PIECES[id];

// ---------------------------------------------------------------- the foliage atlas (painted once on a canvas)
let ATLAS = null;
const ASSETS = new URL('./', import.meta.url).href;
// the foliage atlas: photographed leaves (assets/city/streets/foliage-color.jpg + foliage-alpha.png, built by
// tools/city-foliage-atlas.py), joined on a canvas at load. Until it arrives the trees are invisible (alpha 0).
export function foliageAtlas() {
  if (ATLAS) return ATLAS;
  const cv = document.createElement('canvas'); cv.width = cv.height = 2048;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter;
  const ready = (async () => {
    const load = async f => { const i = new Image(); i.src = ASSETS + f; await i.decode(); return i; };
    const [col, alp] = await Promise.all([load('foliage-color.jpg'), load('foliage-alpha.png')]);
    const x = cv.getContext('2d'); x.drawImage(col, 0, 0, 2048, 2048);
    const a = document.createElement('canvas'); a.width = a.height = 2048; const ax = a.getContext('2d'); ax.drawImage(alp, 0, 0, 2048, 2048);
    const C = x.getImageData(0, 0, 2048, 2048), A = ax.getImageData(0, 0, 2048, 2048).data;
    for (let i = 0; i < A.length; i += 4) C.data[i + 3] = A[i];
    // the white cell stays opaque white (trunks and stems sample it)
    for (let y = 0; y < 512; y++) for (let xx = 0; xx < 512; xx++) { const k = (y * 2048 + xx) * 4; C.data[k] = C.data[k + 1] = C.data[k + 2] = C.data[k + 3] = 255; }
    x.putImageData(C, 0, 0); tex.needsUpdate = true; return true;
  })().catch(e => { console.warn('streets: foliage atlas not loaded —', e); return false; });
  ATLAS = { tex, canvas: cv, ready }; return ATLAS;
}

// ---------------------------------------------------------------- the ground's decals (painted once): manhole covers, drain
// grates, oil stains, asphalt patches, tree grates, cracks — flat quads over the surfaces, alpha-blended
export const DECAL = { manhole: 0, drain: 1, oil: 2, patch: 3, treegrate: 4, crack: 5, tyre: 6, utility: 7 };
export const decalRect = k => { const i = DECAL[k] % 4, j = Math.floor(DECAL[k] / 4); return [i / 4 + 0.002, 1 - (j + 1) / 2 + 0.002, 0.25 - 0.004, 0.5 - 0.004]; };
let DECALS = null;
export function decalAtlas() {
  if (DECALS) return DECALS;
  const S = 256, cv = document.createElement('canvas'); cv.width = S * 4; cv.height = S * 2; const x = cv.getContext('2d'), r = rng(404);
  const cell = (k, f) => { const i = DECAL[k] % 4, j = Math.floor(DECAL[k] / 4); x.save(); x.translate(i * S, j * S); x.beginPath(); x.rect(0, 0, S, S); x.clip(); f(); x.restore(); };
  cell('manhole', () => {   // a cast-iron cover: rim, a diamond tread, the word
    const c = S / 2; x.fillStyle = '#2f2c29'; x.beginPath(); x.arc(c, c, S * 0.47, 0, 7); x.fill();
    x.fillStyle = '#4a4640'; x.beginPath(); x.arc(c, c, S * 0.42, 0, 7); x.fill();
    x.strokeStyle = '#2c2925'; x.lineWidth = 3; for (let k = -12; k <= 12; k++) { x.beginPath(); x.moveTo(c + k * 14 - 120, c - 120); x.lineTo(c + k * 14 + 120, c + 120); x.stroke(); x.beginPath(); x.moveTo(c + k * 14 + 120, c - 120); x.lineTo(c + k * 14 - 120, c + 120); x.stroke(); }
    x.fillStyle = '#5a554d'; x.beginPath(); x.arc(c, c, S * 0.13, 0, 7); x.fill(); x.fillStyle = '#28251f'; x.font = 'bold 20px Arial'; x.textAlign = 'center'; x.fillText('SEWER', c, c + 7);
    const g = x.createRadialGradient(c, c, S * 0.3, c, c, S * 0.5); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(20,18,15,0.0)'); x.fillStyle = g; x.fillRect(0, 0, S, S);
  });
  cell('drain', () => { x.fillStyle = '#3a3733'; x.fillRect(S * 0.08, S * 0.3, S * 0.84, S * 0.4); x.fillStyle = '#0e0d0c'; for (let k = 0; k < 11; k++) x.fillRect(S * 0.13 + k * S * 0.07, S * 0.34, S * 0.035, S * 0.32); x.strokeStyle = '#55504a'; x.lineWidth = 4; x.strokeRect(S * 0.08, S * 0.3, S * 0.84, S * 0.4); });
  cell('oil', () => { for (let k = 0; k < 14; k++) { const g = x.createRadialGradient(S / 2 + (r() - 0.5) * 90, S / 2 + (r() - 0.5) * 60, 2, S / 2, S / 2, S * (0.15 + r() * 0.25)); g.addColorStop(0, 'rgba(14,12,10,0.22)'); g.addColorStop(1, 'rgba(14,12,10,0)'); x.fillStyle = g; x.fillRect(0, 0, S, S); } });
  cell('patch', () => { x.fillStyle = 'rgba(40,40,42,0.78)'; x.beginPath(); const n = 14; for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, rr = S * (0.34 + r() * 0.12); x.lineTo(S / 2 + Math.cos(a) * rr * 1.15, S / 2 + Math.sin(a) * rr * 0.8); } x.closePath(); x.fill(); x.strokeStyle = 'rgba(20,20,20,0.6)'; x.lineWidth = 4; x.stroke(); for (let k = 0; k < 400; k++) { x.fillStyle = `rgba(${90 + r() * 60},${90 + r() * 60},${90 + r() * 60},0.25)`; x.fillRect(S * 0.2 + r() * S * 0.6, S * 0.25 + r() * S * 0.5, 2, 2); } });
  cell('treegrate', () => { const c = S / 2; x.fillStyle = '#25221f'; x.fillRect(4, 4, S - 8, S - 8); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(c, c, S * 0.13, 0, 7); x.fill(); for (let ring = 0; ring < 5; ring++) for (let k = 0; k < 16 + ring * 6; k++) { const a = k / (16 + ring * 6) * Math.PI * 2, rr = S * (0.18 + ring * 0.065); x.beginPath(); x.ellipse(c + Math.cos(a) * rr, c + Math.sin(a) * rr, 6, 2.5, a, 0, 7); x.fill(); } x.globalCompositeOperation = 'source-over'; });
  cell('crack', () => { x.strokeStyle = 'rgba(15,15,15,0.7)'; x.lineWidth = 2; for (let k = 0; k < 5; k++) { let px = r() * S, py = 0; x.beginPath(); x.moveTo(px, py); while (py < S) { px += (r() - 0.5) * 30; py += 10 + r() * 14; x.lineTo(px, py); } x.stroke(); } });
  cell('tyre', () => { for (const cx0 of [S * 0.3, S * 0.7]) { const g = x.createLinearGradient(cx0 - 22, 0, cx0 + 22, 0); g.addColorStop(0, 'rgba(10,10,10,0)'); g.addColorStop(0.5, 'rgba(10,10,10,0.16)'); g.addColorStop(1, 'rgba(10,10,10,0)'); x.fillStyle = g; x.fillRect(cx0 - 22, 0, 44, S); } });
  cell('utility', () => { x.fillStyle = '#3d3a36'; x.fillRect(S * 0.2, S * 0.2, S * 0.6, S * 0.6); x.strokeStyle = '#26231f'; x.lineWidth = 6; x.strokeRect(S * 0.22, S * 0.22, S * 0.56, S * 0.56); x.fillStyle = '#2a2723'; x.font = 'bold 22px Arial'; x.textAlign = 'center'; x.fillText('WATER', S / 2, S / 2 + 8); });
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: 0.75, metalness: 0.15, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
  mat.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aRect;').replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\nvMapUv = aRect.xy + uv * aRect.zw;\n#endif'); };
  mat.customProgramCacheKey = () => 'city-decal';
  DECALS = { tex, mat }; return DECALS;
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
  const tree = patchKit(new THREE.MeshStandardMaterial({ vertexColors: true, map: atlas.tex, alphaTest: 0.5, alphaToCoverage: true, side: THREE.DoubleSide, roughness: 1, metalness: 1 }), { sway: true });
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
