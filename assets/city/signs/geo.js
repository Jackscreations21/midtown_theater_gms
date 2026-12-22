// THE CITY'S SIGNS — geometry: the batch every lot is built into (merged per material, few draw calls) and the shapes.
// Every piece carries the same attributes so a batch merges into one BufferGeometry per material:
//   position, normal, uv, uvAlt (a second set: an LED board's next advert, a ticker's region), color (rgb, multiplies the map;
//   for props it IS the colour), aGlow (x mode, y business index or -1, z param, w strength — signs.js GLOW), aMat (roughness,
//   metalness: props only, ignored by the sign shaders).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const GLOW = { NONE: 0, NIGHT: 1, OPEN_NIGHT: 2, NEON: 3, OPEN_SIGN: 4, CLOSED_CARD: 5, CHASE: 6, SCREEN: 7, LAMP: 8, TICKER: 9 };

const _m = new THREE.Matrix4(), _n = new THREE.Matrix3();

// Give a geometry the full attribute set. o: { color:[r,g,b] or hex, glow:[mode, biz, param, strength], uv:[u0,v0,u1,v1] (remaps 0..1),
// uvAlt: same (or [u0,u1,…] raw), mat:[rough, metal] }
export function finish(g, o = {}) {
  if (g.index) g = g.toNonIndexed();
  const n = g.attributes.position.count;
  if (!g.attributes.normal) g.computeVertexNormals();
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  const uv = g.attributes.uv;
  if (o.uv) { const [u0, v0, u1, v1] = o.uv; for (let i = 0; i < n; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0)); }
  const alt = new Float32Array(n * 2);
  if (o.uvAlt) { const [u0, v0, u1, v1] = o.uvAlt, base = g.attributes.uv;
    if (o.uvAltRaw) for (let i = 0; i < n; i++) { alt[i * 2] = u0; alt[i * 2 + 1] = v0; }
    else for (let i = 0; i < n; i++) { const fu = (base.getX(i) - (o.uv ? o.uv[0] : 0)) / ((o.uv ? o.uv[2] - o.uv[0] : 1) || 1), fv = (base.getY(i) - (o.uv ? o.uv[1] : 0)) / ((o.uv ? o.uv[3] - o.uv[1] : 1) || 1);
      alt[i * 2] = u0 + fu * (u1 - u0); alt[i * 2 + 1] = v0 + fv * (v1 - v0); } }
  else alt.set(uv.array);
  g.setAttribute('uvAlt', new THREE.BufferAttribute(alt, 2));
  const c = col3(o.color ?? 0xffffff), cols = new Float32Array(n * 3);
  if (!(o.keepColor && g.attributes.color)) { for (let i = 0; i < n; i++) cols.set(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); }
  const gl = o.glow || [0, -1, 0, 0], ga = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) ga.set(gl, i * 4);
  g.setAttribute('aGlow', new THREE.BufferAttribute(ga, 4));
  const mt = o.mat || [0.6, 0.1], ma = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) ma.set(mt, i * 2);
  g.setAttribute('aMat', new THREE.BufferAttribute(ma, 2));
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'uvAlt', 'color', 'aGlow', 'aMat'].includes(k)) g.deleteAttribute(k);
  g.morphAttributes = {};
  return g;
}
export function col3(c) {
  if (Array.isArray(c)) return c;
  const k = new THREE.Color(c); return [k.r, k.g, k.b];   // linear (THREE.Color converts sRGB hex to linear)
}

// A batch: pieces by material key, each already placed (in the chunk's frame). build() merges each key into one mesh.
export class Batch {
  constructor(origin) { this.parts = new Map(); this.origin = origin || new THREE.Vector3(); this.tris = 0; this.windows = []; }
  add(key, g, M) {
    if (M) { _m.copy(M); g.applyMatrix4(_m); }
    if (this.origin.lengthSq()) g.translate(-this.origin.x, -this.origin.y, -this.origin.z);
    if (!this.parts.has(key)) this.parts.set(key, []);
    this.parts.get(key).push(g);
    this.tris += g.attributes.position.count / 3;
    return g;
  }
  // → [{ key, geometry }]
  merge() {
    const out = [];
    for (const [key, list] of this.parts) {
      if (!list.length) continue;
      const g = list.length === 1 ? list[0] : mergeGeometries(list, false);
      if (!g) { console.warn('city signs: merge failed for', key); continue; }
      g.computeBoundingSphere(); g.computeBoundingBox();
      out.push({ key, geometry: g });
      if (list.length > 1) for (const p of list) p.dispose();
    }
    this.parts.clear();
    return out;
  }
}

// ---- the frame of a front: local x along the front (to the right as you face it), y up, z out of the wall.
export function frameMatrix(x, y, z, yaw) {
  const N = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), Y = new THREE.Vector3(0, 1, 0), U = new THREE.Vector3().crossVectors(Y, N);
  return new THREE.Matrix4().makeBasis(U, Y, N).setPosition(x, y, z);
}
export const local = (F, x, y, z, ry = 0, rx = 0, rz = 0) => {
  const M = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(1, 1, 1));
  return new THREE.Matrix4().multiplyMatrices(F, M);
};

// ---- shapes (all return finished geometry in local coordinates; place with batch.add(key, g, M))
// A quad w × h centred on (0, 0) facing +z (or its back, flipped so a picture reads correctly from behind).
export function quad(w, h, o = {}) {
  const g = new THREE.PlaneGeometry(w, h, o.sx || 1, o.sy || 1);
  if (o.back) { g.rotateY(Math.PI); }
  if (o.ax || o.ay) g.translate(o.ax ? w / 2 * o.ax : 0, o.ay ? h / 2 * o.ay : 0, 0);
  return finish(g, o);
}
export function box(w, h, d, o = {}) {
  const small = Math.min(w, h, d) < 0.12;   // thin bars: a plain box (a rounded one costs ~100 triangles more)
  const g = o.r && !small ? new RoundedBoxGeometry(w, h, d, o.seg || 2, Math.min(o.r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4)) : new THREE.BoxGeometry(w, h, d);
  if (o.at) g.translate(...o.at);
  return finish(g, o);
}
export function cyl(r0, r1, h, o = {}) {
  const g = new THREE.CylinderGeometry(r0, r1, h, o.seg || 12, 1, !!o.open);
  if (o.at) g.translate(...o.at);
  return finish(g, o);
}
export function sphere(r, o = {}) {
  const g = new THREE.IcosahedronGeometry(r, o.detail ?? 1);
  if (o.at) g.translate(...o.at);
  return finish(g, o);
}
export function lathe(profile, o = {}) {   // profile: [[r, y], …]
  const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), o.seg || 16);
  if (o.at) g.translate(...o.at);
  return finish(g, o);
}
// A tube along points (straight segments, or a smooth curve with o.smooth).
export function tube(pts, r, o = {}) {
  const P = pts.map(p => new THREE.Vector3(...p));
  let curve;
  if (o.smooth) curve = new THREE.CatmullRomCurve3(P, !!o.closed, 'centripetal');
  else { curve = new THREE.CurvePath(); for (let i = 0; i < P.length - 1; i++) curve.add(new THREE.LineCurve3(P[i], P[i + 1])); if (o.closed) curve.add(new THREE.LineCurve3(P[P.length - 1], P[0])); }
  const segs = o.segs || (o.smooth ? Math.max(6, Math.round(curve.getLength() / (o.step || 0.1))) : Math.max(1, (P.length - 1) * (P.length > 2 ? 4 : 1)));
  const g = new THREE.TubeGeometry(curve, segs, r, o.radial || (r < 0.02 ? 5 : 8), false);
  return finish(g, o);
}
// An extruded outline (THREE.Shape) depth d with a small bevel, centred on z.
export function extrude(shape, d, o = {}) {
  const bev = o.bevel ?? Math.min(0.012, d * 0.3);
  const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(1e-3, d - 2 * bev), bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: o.bevelSegments || 2, curveSegments: o.curveSegments || 16 });
  g.translate(0, 0, -(d - 2 * bev) / 2);
  return finish(g, o);
}
// A flat outline (THREE.Shape) facing +z with its uv spread over the shape's bounds (then remapped to o.uv).
export function flatShape(shape, o = {}) {
  const g = new THREE.ShapeGeometry(shape, o.curveSegments || 24);
  g.computeBoundingBox(); const b = g.boundingBox, uv = g.attributes.uv, p = g.attributes.position;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - b.min.x) / (b.max.x - b.min.x), (p.getY(i) - b.min.y) / (b.max.y - b.min.y));
  if (o.back) { g.rotateY(Math.PI); }
  if (o.z) g.translate(0, 0, o.z);
  return finish(g, o);
}
export function roundRectShape(w, h, r, cx = 0, cy = 0) {
  const s = new THREE.Shape(), x = cx - w / 2, y = cy - h / 2; r = Math.min(r, w / 2, h / 2);
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
// A blade sign's outline: 'rect' | 'round' | 'oval' | 'arch' | 'shield' | 'flag'
export function bladeShape(kind, w, h) {
  if (kind === 'oval') { const s = new THREE.Shape(); s.absellipse(0, 0, w / 2, h / 2, 0, Math.PI * 2, false, 0); return s; }
  if (kind === 'round') return roundRectShape(w, h, Math.min(w, h) * 0.18);
  if (kind === 'arch') { const s = new THREE.Shape(), r = w / 2; s.moveTo(-r, -h / 2); s.lineTo(r, -h / 2); s.lineTo(r, h / 2 - r); s.absarc(0, h / 2 - r, r, 0, Math.PI, false); s.lineTo(-r, -h / 2); return s; }
  if (kind === 'shield') { const s = new THREE.Shape(); s.moveTo(-w / 2, h / 2); s.lineTo(w / 2, h / 2); s.lineTo(w / 2, -h * 0.1); s.quadraticCurveTo(w / 2, -h * 0.4, 0, -h / 2); s.quadraticCurveTo(-w / 2, -h * 0.4, -w / 2, -h * 0.1); s.lineTo(-w / 2, h / 2); return s; }
  if (kind === 'flag') { const s = new THREE.Shape(); s.moveTo(-w / 2, h / 2); s.lineTo(w / 2, h / 2); s.lineTo(w / 2, -h / 2); s.lineTo(0, -h / 2 + h * 0.14); s.lineTo(-w / 2, -h / 2); s.lineTo(-w / 2, h / 2); return s; }
  return roundRectShape(w, h, Math.min(w, h) * 0.04);
}

// ---- AWNING CLOTH. A grid over the slope (and the valance hanging from its front edge), sagging between the frame's ribs.
// shape: 'shed' (straight slope), 'dome' (quarter-barrel), 'box' (slope then a short flat top), 'scallop' (shed, valance cut by
// the texture). Returns { slope, valance, sides, frame:[[pts],…] } in local frame: x 0..w along the wall, y down from the top
// edge at the wall (0), z out.
export function awningCloth(w, proj, drop, valH, shape, uvSlope, uvVal, uvSide, ribs, o = {}) {
  const nu = Math.max(8, Math.round(w / 0.25)), nv = shape === 'dome' ? 10 : 5;
  const prof = t => {   // t 0 (wall) … 1 (front edge) → [z, y]
    if (shape === 'dome') { const a = t * Math.PI / 2; return [proj * Math.sin(a), -drop * (1 - Math.cos(a))]; }
    if (shape === 'box') { const k = 0.25; return t < k ? [0.12 * t / k, -drop * t / k] : [0.12 + (proj - 0.12) * (t - k) / (1 - k), -drop]; }
    return [proj * t, -drop * t];
  };
  const ribX = []; for (let i = 0; i <= ribs; i++) ribX.push(w * i / ribs);
  const sagAt = x => { let d = 1e9; for (const r of ribX) d = Math.min(d, Math.abs(x - r)); const span = w / ribs / 2; return Math.sin(Math.min(1, d / span) * Math.PI / 2); };
  const sagK = o.sag ?? 0.035;
  const pos = [], uv = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const t = j / nv, x = w * i / nu, [z, y] = prof(t);
    const s = sagAt(x) * Math.sin(t * Math.PI) * sagK;   // sags most mid-span, mid-slope
    pos.push(x, y - s, z - s * 0.3); uv.push(i / nu, 1 - t);
  }
  const idx = []; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const sl = new THREE.BufferGeometry(); sl.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sl.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); sl.setIndex(idx); sl.computeVertexNormals();
  // the valance hangs from the front edge, a little wavy
  const [fz, fy] = prof(1), vp = [], vu = [], vi = [];
  for (let j = 0; j <= 1; j++) for (let i = 0; i <= nu; i++) { const x = w * i / nu, s = sagAt(x) * sagK * 0.25; vp.push(x, fy - s - j * valH, fz + 0.004 + Math.sin(i * 0.9) * 0.004 * j); vu.push(i / nu, 1 - j); }
  for (let i = 0; i < nu; i++) { const a = i, b = i + 1, c = i + nu + 1, d = c + 1; vi.push(a, c, b, b, c, d); }
  const va = new THREE.BufferGeometry(); va.setAttribute('position', new THREE.Float32BufferAttribute(vp, 3)); va.setAttribute('uv', new THREE.Float32BufferAttribute(vu, 2)); va.setIndex(vi); va.computeVertexNormals();
  // the two side panels (the slope's profile closed to the wall)
  const sides = [];
  for (const sx of [0, w]) {
    const sp = [], su = [], si = []; const N = shape === 'dome' ? 10 : 4;
    sp.push(sx, 0, 0); su.push(0, 1);
    for (let k = 0; k <= N; k++) { const [z, y] = prof(k / N); sp.push(sx, y, z); su.push(z / proj, 1 + y / (drop + 1e-6)); }
    sp.push(sx, prof(1)[1], 0); su.push(0, 0);
    for (let k = 1; k <= N; k++) si.push(0, k, k + 1);
    si.push(0, N + 1, N + 2);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(su, 2)); g.setIndex(si);
    if (sx === 0) { const a = g.index.array; for (let k = 0; k < a.length; k += 3) { const t = a[k + 1]; a[k + 1] = a[k + 2]; a[k + 2] = t; } }
    g.computeVertexNormals(); sides.push(g);
  }
  const frame = ribX.map(x => { const pts = []; for (let k = 0; k <= 6; k++) { const [z, y] = prof(k / 6); pts.push([x, y - 0.015, z - 0.01]); } return pts; });
  frame.push([[0, fy - 0.015, fz - 0.01], [w, fy - 0.015, fz - 0.01]]);
  return {
    slope: finish(sl, { ...o, uv: uvSlope }), valance: finish(va, { ...o, uv: uvVal }),
    sides: sides.map(g => finish(g, { ...o, uv: uvSide })), frame, front: [fz, fy],
  };
}
