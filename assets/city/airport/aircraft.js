// TAMARIND INTERNATIONAL — the aircraft: geometry built in code (lofted fuselages, airfoil wings, nacelles with fans,
// moving flaps/slats/spoilers/reversers/gear/propellers) and invented liveries painted on canvases.
//
// Local frame of every aircraft: x forward (the nose is at +x), y up, z to starboard (right). The origin is the ground point
// under the main-gear midpoint, so a pose (main gear position, heading, pitch) places it directly.
// Three levels: near (articulated parts, each an InstancedMesh per type), mid (one merged mesh + a gear mesh), far
// (a few hundred triangles). Every part of every type shares that type's one material, whose map is a livery atlas
// (one horizontal slot per livery, chosen per instance by the attribute aLiv).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TYPES } from './layout.js';
import { AIRLINES, FLEET } from './ops.js';

const DEG = Math.PI / 180;
// ------------------------------------------------------------------------------------------------------------ airframes
// fus: radius (side, vertical), centre height at the main gear, nose and tail-cone lengths, tail upsweep;
// wing: root leading edge x, root chord, tip chord, LE sweep, dihedral, y of the root (relative to the fuselage centre),
// high (wing on top), winglet height; eng: nacelles; tail: fin and tailplane; gear.
export const AIRFRAMES = {
  narrow: {
    fus: { rz: 1.98, ry: 2.07, hc: 3.62, nose: 6.0, tail: 11.5, up: 0.62 },
    wing: { x: 6.4, root: 7.2, tip: 1.6, sweep: 27, dih: 5.5, y: -1.25, span: 35.8, winglet: 2.4, thick: 0.13, flapSpan: [0.12, 0.72], high: false },
    eng: [{ z: 5.75, dia: 2.05, len: 4.5, ahead: 2.4, drop: 1.45, kind: 'fan' }],
    fin: { x: -10.8, root: 5.8, tip: 2.0, h: 6.4, sweep: 36 },
    stab: { x: -12.6, root: 3.8, tip: 1.3, span: 12.4, sweep: 30, dih: 6, y: 0.35, tTail: false },
    gear: { noseR: 0.38, mainR: 0.58, mainPairs: 1, bogie: false, legH: 2.9 },
  },
  regional: {
    fus: { rz: 1.5, ry: 1.58, hc: 2.95, nose: 4.8, tail: 9.0, up: 0.55 },
    wing: { x: 5.1, root: 5.2, tip: 1.35, sweep: 24, dih: 5, y: -0.95, span: 28.7, winglet: 1.9, thick: 0.13, flapSpan: [0.12, 0.7], high: false },
    eng: [{ z: 4.4, dia: 1.6, len: 3.7, ahead: 2.0, drop: 1.15, kind: 'fan' }],
    fin: { x: -9.2, root: 4.9, tip: 1.8, h: 5.4, sweep: 38 },
    stab: { x: -10.8, root: 3.0, tip: 1.1, span: 10.0, sweep: 30, dih: 5, y: 0.25, tTail: false },
    gear: { noseR: 0.32, mainR: 0.5, mainPairs: 1, bogie: false, legH: 2.3 },
  },
  turboprop: {
    fus: { rz: 1.4, ry: 1.46, hc: 2.62, nose: 3.9, tail: 8.5, up: 0.75 },
    wing: { x: 2.2, root: 2.6, tip: 1.55, sweep: 3, dih: -1, y: 1.22, span: 27.05, winglet: 0, thick: 0.16, flapSpan: [0.08, 0.62], high: true },
    eng: [{ z: 4.1, dia: 1.25, len: 5.8, ahead: 2.6, drop: 0.15, kind: 'prop', blades: 6, propD: 3.93 }],
    fin: { x: -8.3, root: 4.4, tip: 2.4, h: 5.6, sweep: 32 },
    stab: { x: -10.7, root: 1.9, tip: 1.2, span: 7.3, sweep: 12, dih: 0, y: 5.55, tTail: true },
    gear: { noseR: 0.3, mainR: 0.45, mainPairs: 1, bogie: false, legH: 1.25, pods: true },
  },
  wide: {
    fus: { rz: 2.9, ry: 3.02, hc: 5.45, nose: 9.0, tail: 17.0, up: 0.6 },
    wing: { x: 11.8, root: 11.8, tip: 2.1, sweep: 32, dih: 6, y: -1.9, span: 60.1, winglet: 0, raked: 4.5, thick: 0.12, flapSpan: [0.1, 0.7], high: false },
    eng: [{ z: 9.8, dia: 3.3, len: 7.4, ahead: 3.8, drop: 2.2, kind: 'fan' }],
    fin: { x: -21.0, root: 9.2, tip: 3.0, h: 10.0, sweep: 38 },
    stab: { x: -23.2, root: 6.1, tip: 2.0, span: 19.8, sweep: 33, dih: 6, y: 0.6, tTail: false },
    gear: { noseR: 0.5, mainR: 0.66, mainPairs: 2, bogie: true, legH: 4.1 },
  },
  biz: {
    fus: { rz: 1.15, ry: 1.2, hc: 1.92, nose: 3.6, tail: 6.0, up: 0.5 },
    wing: { x: 3.0, root: 3.9, tip: 1.15, sweep: 26, dih: 3.5, y: -0.72, span: 21.0, winglet: 1.5, thick: 0.13, flapSpan: [0.1, 0.68], high: false },
    eng: [{ z: 1.95, dia: 1.15, len: 3.4, rear: true, x: -6.4, y: 0.55, kind: 'fan' }],
    fin: { x: -7.4, root: 3.6, tip: 2.3, h: 3.7, sweep: 42 },
    stab: { x: -9.3, root: 1.9, tip: 0.95, span: 6.8, sweep: 30, dih: 2, y: 3.65, tTail: true },
    gear: { noseR: 0.25, mainR: 0.38, mainPairs: 1, bogie: false, legH: 1.0 },
  },
  piston: {
    fus: { rz: 0.56, ry: 0.72, hc: 1.28, nose: 1.4, tail: 4.2, up: 0.45, boxy: true },
    wing: { x: 1.55, root: 1.62, tip: 1.12, sweep: 0, dih: 1.5, y: 0.72, span: 11.0, winglet: 0, thick: 0.13, flapSpan: [0.08, 0.5], high: true, strut: true },
    eng: [{ z: 0, kind: 'nose', propD: 1.9, blades: 2 }],
    fin: { x: -5.4, root: 1.6, tip: 0.8, h: 1.55, sweep: 35 },
    stab: { x: -5.85, root: 1.05, tip: 0.75, span: 3.45, sweep: 5, dih: 0, y: 0.05, tTail: false },
    gear: { noseR: 0.2, mainR: 0.26, mainPairs: 1, bogie: false, legH: 0.6, fixed: true },
  },
};

// ------------------------------------------------------------------------------------------------------------ the atlas layout
// Each livery slot (u 0..1, v 0..1 within the slot):
//   fuselage u 0..0.80 (nose .. tail), v around the body: 0 = top, 0.25 starboard, 0.5 bottom, 0.75 port;
//   tail fin u 0.80..0.94 (chord), v 0..1 (root..tip);  patches u 0.94..1: wing grey, nacelle, dark metal, glass, white, accent.
const FU = 0.80, FIN0 = 0.80, FIN1 = 0.94;
const PATCH = { wing: 0.10, nacelle: 0.30, metal: 0.475, glass: 0.625, white: 0.775, accent: 0.925 };
const patchUV = (k) => [0.97, PATCH[k]];
export const SLOTS = 6;

// ------------------------------------------------------------------------------------------------------------ geometry helpers
class GB {
  constructor() { this.p = []; this.uv = []; this.i = []; }
  get n() { return this.p.length / 3; }
  v(x, y, z, u, w) { this.p.push(x, y, z); this.uv.push(u, w); return this.n - 1; }
  tri(a, b, c) { this.i.push(a, b, c); }
  quad(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  // a grid of rings: rings[r][k] = [x, y, z, u, v]; closed around if 'closed'
  rings(R, closed = true, flip = false) {
    const base = this.n, K = R[0].length;
    for (const ring of R) for (const q of ring) this.v(q[0], q[1], q[2], q[3], q[4]);
    const kk = closed ? K : K - 1;
    for (let r = 0; r + 1 < R.length; r++) for (let k = 0; k < kk; k++) {
      const a = base + r * K + k, b = base + r * K + (k + 1) % K, c = base + (r + 1) * K + (k + 1) % K, d = base + (r + 1) * K + k;
      if (flip) this.quad(a, d, c, b); else this.quad(a, b, c, d);
    }
  }
  cap(ringIdxStart, K, cx, cy, cz, u, w, flip = false) {   // a fan to close a ring
    const c = this.v(cx, cy, cz, u, w);
    for (let k = 0; k < K; k++) { const a = ringIdxStart + k, b = ringIdxStart + (k + 1) % K; if (flip) this.tri(c, b, a); else this.tri(c, a, b); }
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.i); g.computeVertexNormals(); return g;
  }
}
// NACA-like symmetric-ish airfoil (slight camber), points around from the trailing edge over the top and back under
function airfoil(m, thick, camber = 0.02) {
  const pts = [];
  for (let i = 0; i <= m; i++) {         // top: TE -> LE
    const x = 0.5 * (1 + Math.cos(Math.PI * i / m));
    const yt = 5 * thick * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4);
    const yc = camber * 4 * x * (1 - x);
    pts.push([x, yc + yt]);
  }
  for (let i = m - 1; i >= 1; i--) {      // bottom: LE -> TE
    const x = 0.5 * (1 + Math.cos(Math.PI * i / m));
    const yt = 5 * thick * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4);
    const yc = camber * 4 * x * (1 - x);
    pts.push([x, yc - yt]);
  }
  return pts;   // x 0 (LE) .. 1 (TE), y in chords
}
function placeGeo(g, m) { g.applyMatrix4(m); return g; }

// fuselage cross-section radius factors along t (0 nose tip .. 1 tail tip)
function fusShape(F, len, t) {
  const tn = F.nose / len, tt = 1 - F.tail / len;
  let r = 1, cy = 0, squash = 1;
  if (t < tn) { const u = t / tn; r = Math.pow(Math.sin(Math.min(1, u) * Math.PI / 2), F.boxy ? 0.8 : 0.62) * (F.boxy ? 1 : 1); cy = -0.22 * (1 - u) ** 2; squash = 1 - 0.08 * (1 - u); }
  else if (t > tt) { const u = (t - tt) / (1 - tt); r = 1 - 0.86 * Math.pow(u, 1.25); cy = F.up * Math.pow(u, 1.6); }
  return { r: Math.max(r, 0.02), cy, squash };
}
function buildFuselage(T, A, q) {
  const F = A.fus, len = T.len, xNose = T.mainX;
  const NR = [16, 34, 70][q], NK = [8, 16, 28][q];
  const R = [];
  for (let i = 0; i <= NR; i++) {
    let t = i / NR; t = t < 0.5 ? 0.5 * Math.pow(2 * t, 1.35) : t;   // more rings at the nose
    const x = xNose - t * len, sh = fusShape(F, len, t);
    const ring = [];
    for (let k = 0; k <= NK; k++) {
      const th = k / NK * Math.PI * 2;
      let cz = Math.sin(th), cyy = Math.cos(th);
      if (F.boxy) { cz = Math.sign(cz) * Math.pow(Math.abs(cz), 0.7); cyy = Math.sign(cyy) * Math.pow(Math.abs(cyy), 0.75); }
      // a flatter belly on the airliners
      const belly = !F.boxy && cyy < 0 ? 1 - 0.05 * cyy * cyy : 1;
      ring.push([x, F.hc + (sh.cy * F.ry) + cyy * F.ry * sh.r * sh.squash * belly, cz * F.rz * sh.r, t * FU, k / NK]);
    }
    R.push(ring);
  }
  const g = new GB(); g.rings(R, false, true);
  // close the tail tip
  const last = g.n - (NK + 1); const tl = R[R.length - 1][0];
  g.cap(last, NK, tl[0] - 0.05, F.hc + fusShape(F, len, 1).cy * F.ry, 0, FU, 0.5, true);
  return g.geo();
}
// a lofted lifting surface from stations [{x (LE), y, z, c (chord), th (thickness)}], uv from fn
function liftSurface(stations, m, uvFn, chord0 = 0, chord1 = 1, closeEnds = true) {
  const af = airfoil(m, 0.12);
  const R = stations.map((st, si) => {
    const pts = airfoil(m, st.th ?? 0.12);
    return pts.map(([ax, ay], k) => {
      const cx = chord0 + (chord1 - chord0) * ax;
      const [u, v] = uvFn(si, cx, k, pts.length, ay);
      return [st.x - cx * st.c, st.y + ay * st.c, st.z, u, v];
    });
  });
  void af;
  const g = new GB(); g.rings(R, true, stations[1].z < stations[0].z);
  if (closeEnds) {
    const K = R[0].length;
    const s0 = stations[0], s1 = stations[stations.length - 1];
    const flip = stations[1].z < stations[0].z;
    g.cap(0, K, s0.x - 0.4 * s0.c, s0.y, s0.z, ...R[0][0].slice(3), !flip);
    g.cap((R.length - 1) * K, K, s1.x - 0.4 * s1.c, s1.y, s1.z, ...R[R.length - 1][0].slice(3), flip);
  }
  return g.geo();
}
function wingStations(T, A, side, q, f0, f1) {
  const W = A.wing, half = W.span / 2, F = A.fus;
  const zr = W.high ? F.rz * 0.5 : F.rz * 0.85;              // the root, at the fuselage side
  const n = [3, 5, 9][q], st = [];
  for (let i = 0; i <= n; i++) {
    const f = f0 + (f1 - f0) * i / n;                          // fraction of the semi-span from the centreline
    const z = Math.max(zr, f * half);
    const fr = (z - zr) / (half - zr);
    let c = W.root + (W.tip - W.root) * fr;
    if (W.raked && fr > 0.88) c *= 1 - (fr - 0.88) * 2.2;
    const x = W.x - (z - zr) * Math.tan(W.sweep * DEG) - (W.raked && fr > 0.88 ? (fr - 0.88) * 9 : 0);
    const y = F.hc + W.y + (z - zr) * Math.tan(W.dih * DEG) + (W.raked && fr > 0.9 ? (fr - 0.9) ** 2 * 40 : 0);
    st.push({ x, y, z: side * z, c, th: W.thick * (1 - 0.3 * fr), fr });
  }
  return st;
}
// chord position along a station
const atChord = (st, f) => [st.x - f * st.c, st.y, st.z];

// ------------------------------------------------------------------------------------------------------------ engines
function lathe(profile, seg, uvU, uvV) {
  const g = new GB(), R = [];
  for (const [x, r] of profile) { const ring = []; for (let k = 0; k <= seg; k++) { const a = k / seg * Math.PI * 2; ring.push([x, Math.cos(a) * r, Math.sin(a) * r, uvU, uvV]); } R.push(ring); }
  g.rings(R, false); return g.geo();
}
function nacelleGeo(E, q, liv) {
  const d = E.dia, L = E.len, r = d / 2, seg = [8, 14, 24][q];
  // intake lip, cowl, the fan cowl break, the exhaust cone
  const prof = [[0, r * 0.80], [0.05, r * 0.93], [0.25, r * 1.0], [L * 0.45, r * 1.0], [L * 0.72, r * 0.9], [L * 0.86, r * 0.72], [L, r * 0.6]];
  const cowl = lathe(prof.map(([x, rr]) => [-x, rr]), seg, ...patchUV('nacelle'));
  // inner intake wall (dark)
  const inner = lathe([[0, r * 0.80], [-0.6, r * 0.76], [-1.0, r * 0.74]], seg, ...patchUV('metal'));
  inner.index.array.reverse?.call(inner.index.array);
  // exhaust plug
  const plug = lathe([[-L * 0.95, r * 0.42], [-L * 1.08, r * 0.26], [-L * 1.2, 0.02]], seg, ...patchUV('metal'));
  void liv;
  return mergeGeometries([cowl, inner, plug].map(g => g.toNonIndexed()));
}
function fanGeo(E, q) {     // the fan face: a dark disc of blades and a white-tipped spinner (spins about x)
  const r = E.dia / 2 * 0.74, seg = [6, 12, 22][q];
  const g = new GB();
  const nb = q === 2 ? 22 : 12;
  // blades as thin twisted quads
  for (let b = 0; b < nb; b++) {
    const a = b / nb * Math.PI * 2, w = Math.PI / nb * 0.8;
    const p0 = g.v(0, Math.cos(a) * r * 0.25, Math.sin(a) * r * 0.25, ...patchUV('metal'));
    const p1 = g.v(-0.05, Math.cos(a + w) * r * 0.25, Math.sin(a + w) * r * 0.25, ...patchUV('metal'));
    const p2 = g.v(-0.18, Math.cos(a + w * 1.6) * r, Math.sin(a + w * 1.6) * r, ...patchUV('metal'));
    const p3 = g.v(0.05, Math.cos(a + 0.1) * r, Math.sin(a + 0.1) * r, ...patchUV('metal'));
    g.quad(p0, p1, p2, p3); g.quad(p0, p3, p2, p1);
  }
  const blades = g.geo();
  const spin = lathe([[0.55, 0.01], [0.42, r * 0.12], [0.2, r * 0.22], [0, r * 0.26]], seg, ...patchUV('white'));
  const disc = lathe([[-0.12, r * 0.98], [-0.12, r * 0.2]], seg, ...patchUV('glass'));
  return mergeGeometries([blades, spin, disc].map(x => x.index ? x.toNonIndexed() : x));
}
function propGeo(E, q, blades) {
  const R = E.propD / 2, g = new GB();
  for (let b = 0; b < blades; b++) {
    const a = b / blades * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    const pts = [[0.05, 0.1, -0.08], [0.02, R * 0.45, -0.13], [-0.02, R, -0.05], [-0.02, R, 0.05], [0.02, R * 0.45, 0.14], [0.05, 0.1, 0.08]];
    const ids = pts.map(([x, r, w]) => g.v(x, ca * r - sa * w, sa * r + ca * w, ...patchUV(r > R * 0.92 ? 'accent' : 'metal')));
    g.quad(ids[0], ids[1], ids[4], ids[5]); g.quad(ids[1], ids[2], ids[3], ids[4]);
    g.quad(ids[5], ids[4], ids[1], ids[0]); g.quad(ids[4], ids[3], ids[2], ids[1]);
  }
  const hub = lathe([[0.55, 0.02], [0.35, 0.22], [0.0, 0.3], [-0.1, 0.3]], [6, 10, 16][q], ...patchUV(E.kind === 'nose' ? 'white' : 'white'));
  return mergeGeometries([g.geo().toNonIndexed(), hub.toNonIndexed()]);
}
function propDiscGeo(E) { const g = new THREE.CircleGeometry(E.propD / 2, 32); g.rotateY(Math.PI / 2); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2).map((_, i) => i % 2 ? PATCH.glass : 0.97), 2)); return g; }

// ------------------------------------------------------------------------------------------------------------ gear
function cylinder(r, h, seg, uvk) { const g = new THREE.CylinderGeometry(r, r, h, seg, 1); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2).map((_, i) => i % 2 ? PATCH[uvk] : 0.97), 2)); return g; }
function wheelGeo(r, w, seg) {
  // a tyre with a hub: lathe about the z axis (the axle)
  const prof = [[0.55 * r, -w / 2], [0.92 * r, -w / 2], [r, -w * 0.35], [r, w * 0.35], [0.92 * r, w / 2], [0.55 * r, w / 2], [0.5 * r, w * 0.2], [0.5 * r, -w * 0.2], [0.55 * r, -w / 2]];
  const g = new GB(), R = [];
  for (const [rr, z] of prof) { const ring = []; for (let k = 0; k <= seg; k++) { const a = k / seg * Math.PI * 2; ring.push([Math.cos(a) * rr, Math.sin(a) * rr, z, 0.97, rr > 0.6 * r ? PATCH.glass : PATCH.metal]); } R.push(ring); }
  g.rings(R, false); return g.geo();
}
// nose gear: a strut from the wheel axle (origin at the axle) up to the pivot, with its wheel pair (wheels separate)
function noseLegGeo(A, T, q) {
  const G = A.gear, h = A.fus.hc - A.fus.ry * 0.85 - G.noseR, seg = [5, 8, 12][q];
  const strut = cylinder(0.09 + T.len * 0.0018, h, seg, 'metal'); strut.translate(0, h / 2, 0);
  const oleo = cylinder(0.14 + T.len * 0.002, h * 0.45, seg, 'white'); oleo.translate(0, h * 0.75, 0);
  const fork = new THREE.BoxGeometry(0.16, 0.5, G.noseR * 2.4); setUV(fork, 'metal'); fork.translate(0, 0.15, 0);
  const light = new THREE.BoxGeometry(0.2, 0.18, 0.3); setUV(light, 'white'); light.translate(0.18, h * 0.62, 0);
  return mergeGeometries([strut, oleo, fork, light].map(g => g.index ? g.toNonIndexed() : g));
}
function setUV(g, k) { g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2).map((_, i) => i % 2 ? PATCH[k] : 0.97), 2)); return g; }
function mainLegGeo(A, T, q) {
  const G = A.gear, seg = [5, 8, 12][q];
  const h = G.legH;
  const parts = [];
  const strut = cylinder(0.12 + T.len * 0.0025, h, seg, 'metal'); strut.translate(0, h / 2 + G.mainR * 0.3, 0); parts.push(strut);
  const oleo = cylinder(0.18 + T.len * 0.003, h * 0.5, seg, 'white'); oleo.translate(0, h * 0.78, 0); parts.push(oleo);
  if (G.bogie) { const beam = new THREE.BoxGeometry(G.mainR * 3.4, 0.28, 0.3); setUV(beam, 'metal'); beam.translate(0, G.mainR * 0.25, 0); parts.push(beam); }
  else { const axle = new THREE.BoxGeometry(0.22, 0.22, T.track * 0.0 + 1.1); setUV(axle, 'metal'); parts.push(axle); }
  // the side brace
  const brace = new THREE.BoxGeometry(0.1, h * 0.8, 0.1); setUV(brace, 'metal'); brace.rotateX(0.5); brace.translate(0, h * 0.55, -0.45); parts.push(brace);
  if (G.fixed) { // a spat over the wheel
    const sp = new THREE.SphereGeometry(G.mainR * 1.15, 10, 6); sp.scale(1.8, 1.05, 0.55); setUV(sp, 'white'); sp.translate(0.05, 0.05, 0); parts.length = 0;
    const leg = new THREE.BoxGeometry(0.12, 0.9, 0.06); setUV(leg, 'white'); leg.rotateX(-0.55); leg.translate(0, 0.45, -0.25); parts.push(leg, sp);
  }
  return mergeGeometries(parts.map(g => g.index ? g.toNonIndexed() : g));
}
// wheel set (at the axle origin): nose 2 wheels, main 2 wheels, bogie 2x2
function wheelSetGeo(G, which, seg) {
  const r = which === 'nose' ? G.noseR : G.mainR, w = r * 0.62, parts = [];
  const sep = which === 'nose' ? r * 0.75 : r * 0.95;
  const xs = which === 'main' && G.bogie ? [-r * 1.25, r * 1.25] : [0];
  const zs = G.fixed ? [0] : [-sep, sep];
  for (const x of xs) for (const z of zs) { const g = wheelGeo(r, w, seg); g.translate(x, 0, z); parts.push(g.toNonIndexed()); }
  return mergeGeometries(parts);
}

// ------------------------------------------------------------------------------------------------------------ the parts of one type
// Returns { parts: { name: { geo, inst: [ {pivot, ...} ] } } } where each part's instances are positioned by the renderer.
export function buildType(type, q) {
  const T = TYPES[type], A = AIRFRAMES[type], F = A.fus, W = A.wing, half = W.span / 2;
  const body = [], parts = {};
  body.push(buildFuselage(T, A, q).toNonIndexed());
  const m = [5, 9, 16][q];
  const fl0 = W.flapSpan[0], fl1 = W.flapSpan[1];
  const flapC0 = 0.74, spoilC0 = 0.56, slatC = 0.12;
  const wingSide = (side) => {
    const st = wingStations(T, A, side, q, 0, 1);
    // main box: from the slat line (0.12) to the flap line over the flap span, full chord outboard (ailerons drawn in)
    const wingUV = () => patchUV('wing');
    const mainSt = st.map(s => ({ ...s }));
    body.push(liftSurface(mainSt, m, wingUV, 0, 1).toNonIndexed());
    // winglet
    if (W.winglet) {
      const tip = st[st.length - 1], h = W.winglet;
      const ws = [{ x: tip.x - 0.05, y: tip.y, z: tip.z, c: tip.c * 0.95, th: 0.1 }, { x: tip.x - tip.c * 0.55 - h * 0.35, y: tip.y + h, z: tip.z + side * h * 0.28, c: tip.c * 0.42, th: 0.08 }];
      // a vertical surface: build in (x, z) then rotate the section frame: use a lofted pair with the airfoil in the x-z plane
      const wl = new GB(), K = airfoil(m, 0.1).length, R2 = [];
      for (const s of ws) R2.push(airfoil(m, s.th).map(([ax, ay]) => [s.x - ax * s.c, s.y, s.z + side * ay * s.c, ...patchUV('accent')]));
      wl.rings(R2, true, side < 0); body.push(wl.geo().toNonIndexed()); void K;
    }
    // flaps (separate), spoilers (separate), slats (separate)
    const fs = st.filter(s => s.fr === undefined || true).filter((s, i) => { const f = Math.abs(s.z) / half; return f >= fl0 - 1e-6 && f <= fl1 + 0.08; });
    const flapStations = wingStations(T, A, side, q, fl0, fl1);
    const flap = liftSurface(flapStations.map(s => ({ ...s, x: s.x - flapC0 * s.c + 0.02, y: s.y - 0.03, c: s.c * (1 - flapC0) * 1.02, th: 0.11 })), Math.max(3, m >> 1), () => patchUV('wing'));
    const spoil = new GB();
    {
      const sp = wingStations(T, A, side, q, (fl0 + fl1) * 0.35 + 0.08, fl1 - 0.04);
      const a = atChord(sp[0], spoilC0), b = atChord(sp[0], flapC0), c = atChord(sp[sp.length - 1], flapC0), d = atChord(sp[sp.length - 1], spoilC0);
      const lift = (s) => s.c * W.thick * 0.55 + 0.02;
      const ids = [a, b, c, d].map((p, i) => spoil.v(p[0], p[1] + lift(i < 2 ? sp[0] : sp[sp.length - 1]) * (i === 1 || i === 2 ? 0.75 : 1), p[2], ...patchUV('wing')));
      if (side > 0) spoil.quad(ids[0], ids[1], ids[2], ids[3]); else spoil.quad(ids[0], ids[3], ids[2], ids[1]);
      // thickness (underside) so it reads when raised
      const ids2 = [a, b, c, d].map((p, i) => spoil.v(p[0], p[1] + lift(i < 2 ? sp[0] : sp[sp.length - 1]) * 0.6, p[2], ...patchUV('metal')));
      if (side > 0) spoil.quad(ids2[3], ids2[2], ids2[1], ids2[0]); else spoil.quad(ids2[1], ids2[2], ids2[3], ids2[0]);
      spoil.hinge = [a, d];
    }
    const slatSt = wingStations(T, A, side, q, 0.18, 0.95);
    const slat = liftSurface(slatSt.map(s => ({ ...s, x: s.x + 0.01, c: s.c * slatC * 1.05, th: 0.2 })), Math.max(3, m >> 1), () => patchUV('wing'), 0, 1);
    const fh = [atChord(flapStations[0], flapC0), atChord(flapStations[flapStations.length - 1], flapC0)];
    return { flap, spoil: spoil.geo(), spoilHinge: spoil.hinge, flapHinge: fh, slat, flapMid: flapStations[flapStations.length >> 1] };
  };
  const R = wingSide(1), L = wingSide(-1);
  // wing-body fairing (belly) for the low-wing jets
  if (!W.high && type !== 'piston') {
    const fair = new THREE.SphereGeometry(1, [6, 10, 16][q], [4, 6, 10][q]);
    fair.scale(W.root * 0.75, F.ry * 0.42, F.rz * 1.02); fair.translate(W.x - W.root * 0.5, F.hc - F.ry * 0.58, 0); setUV(fair, 'white'); body.push(fair.toNonIndexed());
  }
  if (W.high && type === 'turboprop') {     // the gear sponsons along the belly
    for (const s of [1, -1]) { const sp = new THREE.CapsuleGeometry(0.62, 3.0, 4, [6, 8, 12][q]); sp.rotateZ(Math.PI / 2); sp.scale(1, 0.85, 0.9); sp.translate(-0.3, F.hc - F.ry * 0.62, s * (F.rz * 0.82)); setUV(sp, 'white'); body.push(sp.toNonIndexed()); }
    const fair = new THREE.BoxGeometry(W.root * 1.2, 0.5, F.rz * 1.4); fair.translate(W.x - W.root * 0.5, F.hc + F.ry * 0.88, 0); setUV(fair, 'white'); body.push(fair.toNonIndexed());
  }
  if (W.strut) {          // the piston's wing struts
    for (const s of [1, -1]) { const g = new THREE.CylinderGeometry(0.035, 0.035, 2.9, 5); g.rotateX(s * -1.07); g.translate(W.x - 0.6, F.hc + 0.05, s * 1.75); setUV(g, 'white'); body.push(g.toNonIndexed()); }
  }
  // tail fin (livery art on its sides: u FIN0..FIN1 by chord, v by height)
  {
    const fin = A.fin, top = F.hc + F.ry * (1 + F.up * 0.5) - 0.15;
    const st = [{ x: fin.x, y: top - 0.5, c: fin.root }, { x: fin.x - fin.h * Math.tan(fin.sweep * DEG), y: top + fin.h, c: fin.tip }];
    const g = new GB(), Rr = [];
    st.forEach((s, si) => {
      Rr.push(airfoil(m, 0.11).map(([ax, ay]) => {
        const x = s.x - ax * s.c, y = s.y, z = ay * s.c;
        const fx = x, u = FIN0 + (FIN1 - FIN0) * (1 - clamp01((fx - (fin.x - fin.h * Math.tan(fin.sweep * DEG) - fin.root * 1.0)) / (fin.root + fin.h * Math.tan(fin.sweep * DEG)))), v = clamp01((y - (top - 0.5)) / (fin.h + 0.5));
        return [x, y, z, u, v];
      }));
    });
    g.rings(Rr, true, false); body.push(g.geo().toNonIndexed());
    // a dorsal fillet
    const df = new THREE.BoxGeometry(fin.root * 1.0, 0.25, 0.25); df.translate(fin.x - fin.root * 0.1 + fin.root * 0.5, top - 0.1, 0); setUV(df, 'accent'); body.push(df.toNonIndexed());
  }
  // tailplane
  for (const side of [1, -1]) {
    const S = A.stab, top = A.stab.tTail ? 1 : 0;
    const y0 = F.hc + S.y, rootZ = S.tTail ? 0.15 : F.rz * 0.35;
    const st = [{ x: S.x, y: y0, z: side * rootZ, c: S.root, th: 0.1 }, { x: S.x - (S.span / 2 - rootZ) * Math.tan(S.sweep * DEG), y: y0 + (S.span / 2) * Math.tan(S.dih * DEG), z: side * S.span / 2, c: S.tip, th: 0.09 }];
    body.push(liftSurface(st, m, () => patchUV(A.stab.tTail ? 'accent' : 'wing')).toNonIndexed()); void top;
  }
  // engines
  const fans = [], props = [], sleeves = [];
  for (const E of A.eng) {
    if (E.kind === 'nose') {
      const cowl = lathe([[0.0, 0.42], [-0.25, 0.5], [-1.0, 0.55]].map(([x, r]) => [T.mainX + x - 0.1, r]), [6, 10, 16][q], ...patchUV('white'));
      cowl.translate(0, F.hc - 0.05, 0); body.push(cowl.toNonIndexed());
      props.push({ at: [T.mainX + 0.15, F.hc - 0.05, 0], kind: 'nose' });
      continue;
    }
    for (const side of [1, -1]) {
      let ex, ey, ez;
      if (E.rear) { ex = E.x; ey = F.hc + E.y; ez = side * E.z; }
      else {
        const st = wingStations(T, A, side, 1, Math.abs(E.z) / half, Math.abs(E.z) / half + 0.001)[0];
        ex = st.x + E.ahead; ey = st.y - E.drop; ez = side * E.z;
      }
      if (E.kind === 'prop') {
        const nac = lathe([[0.3, 0.2], [0, E.dia * 0.42], [-1.2, E.dia * 0.55], [-E.len * 0.7, E.dia * 0.5], [-E.len, 0.12]], [8, 12, 18][q], ...patchUV('nacelle'));
        nac.translate(ex, ey, ez); body.push(nac.toNonIndexed());
        props.push({ at: [ex + 0.45, ey, ez], kind: 'prop' });
        continue;
      }
      const nac = nacelleGeo(E, q); nac.translate(ex, ey, ez); body.push(nac);
      fans.push([ex - 0.35, ey, ez, E]);
      sleeves.push([ex - E.len * 0.5, ey, ez, E]);
      // the pylon
      if (E.rear) { const py = new THREE.BoxGeometry(E.len * 0.55, 0.22, Math.abs(E.z) - F.rz * 0.8); py.translate(ex - E.len * 0.45, ey, side * (F.rz * 0.8 + (Math.abs(E.z) - F.rz * 0.8) / 2)); setUV(py, 'white'); body.push(py.toNonIndexed()); }
      else { const ph = E.drop - E.dia * 0.45; const py = new THREE.BoxGeometry(E.len * 0.95, Math.max(0.3, ph + 0.4), 0.32); py.translate(ex - E.len * 0.55, ey + E.dia * 0.4 + ph / 2, ez); setUV(py, 'white'); body.push(py.toNonIndexed()); }
    }
  }
  const E0 = A.eng[0];
  if (fans.length) { parts.fan = { geo: fanGeo(E0, q), inst: fans.map(f => ({ at: [f[0], f[1], f[2]] })) }; }
  if (sleeves.length) {
    // the thrust-reverser sleeve: a short cylinder band that slides aft
    const r = E0.dia / 2, seg = [8, 14, 24][q];
    const g = lathe([[-0.0, r * 1.005], [-E0.len * 0.2, r * 0.985]], seg, ...patchUV('nacelle'));
    const blocker = lathe([[-0.01, r * 0.96], [-E0.len * 0.2, r * 0.94]], seg, ...patchUV('metal'));
    parts.sleeve = { geo: mergeGeometries([g.toNonIndexed(), blocker.toNonIndexed()]), inst: sleeves.map(s => ({ at: [s[0], s[1], s[2]] })) };
  }
  if (props.length) {
    const E = A.eng[0];
    parts.prop = { geo: propGeo(E, q, E.blades), inst: props.map(p => ({ at: p.at })) };
    parts.disc = { geo: propDiscGeo(E), inst: props.map(p => ({ at: p.at })), transparent: true };
  }
  parts.body = { geo: mergeGeometries(body), inst: [{ at: [0, 0, 0] }] };
  parts.flapR = { geo: R.flap.toNonIndexed(), inst: [{ hinge: R.flapHinge }] };
  parts.flapL = { geo: L.flap.toNonIndexed(), inst: [{ hinge: L.flapHinge }] };
  parts.spoilR = { geo: R.spoil, inst: [{ hinge: R.spoilHinge }] };
  parts.spoilL = { geo: L.spoil, inst: [{ hinge: L.spoilHinge }] };
  if (type !== 'turboprop' && type !== 'piston') {
    parts.slatR = { geo: R.slat.toNonIndexed(), inst: [{}] };
    parts.slatL = { geo: L.slat.toNonIndexed(), inst: [{}] };
  }
  // gear
  const G = A.gear, wseg = [6, 10, 16][q];
  const noseX = T.wb;
  parts.noseLeg = { geo: noseLegGeo(A, T, q), inst: [{ at: [noseX, G.noseR, 0] }] };
  parts.noseWheels = { geo: wheelSetGeo(G, 'nose', wseg), inst: [{ at: [noseX, G.noseR, 0] }] };
  const mz = T.track / 2;
  parts.mainLeg = { geo: mainLegGeo(A, T, q), inst: [{ at: [0, G.mainR, mz], side: 1 }, { at: [0, G.mainR, -mz], side: -1 }] };
  parts.mainWheels = { geo: wheelSetGeo(G, 'main', wseg), inst: [{ at: [0, G.mainR, mz], side: 1 }, { at: [0, G.mainR, -mz], side: -1 }] };
  if (G.bogie) {         // the wide-body has a centre pair too? (two bogies only, as the real twins)
  }
  return { parts, A, T };
}
function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }

// mid: everything merged (gear separate so it can retract); far: a few boxes and wedges
export function buildMid(type) {
  const b = buildType(type, 0);
  const P = b.parts, list = [P.body.geo];
  const push = (k) => { if (!P[k]) return; for (const it of P[k].inst) { const g = P[k].geo.clone(); if (it.at) g.translate(...it.at); list.push(g.index ? g.toNonIndexed() : g); } };
  for (const k of ['flapR', 'flapL', 'spoilR', 'spoilL', 'slatR', 'slatL']) if (P[k]) list.push(P[k].geo.index ? P[k].geo.toNonIndexed() : P[k].geo);
  push('fan'); push('prop');
  const gear = [];
  for (const k of ['noseLeg', 'noseWheels', 'mainLeg', 'mainWheels']) for (const it of P[k].inst) { const g = P[k].geo.clone(); g.translate(...it.at); gear.push(g.index ? g.toNonIndexed() : g); }
  return { body: mergeGeometries(list), gear: mergeGeometries(gear) };
}
export function buildFar(type) {
  const T = TYPES[type], A = AIRFRAMES[type], F = A.fus, W = A.wing;
  const g = [];
  const fus = new THREE.CylinderGeometry(F.rz * 0.95, F.rz * 0.6, T.len, 6, 1); fus.rotateZ(Math.PI / 2); fus.translate(T.mainX - T.len / 2, F.hc, 0);
  setFarUV(fus, 0.4, 0.5); g.push(fus.toNonIndexed());
  const wing = new THREE.BufferGeometry(); const half = W.span / 2, sw = Math.tan(W.sweep * DEG);
  const wy = F.hc + W.y;
  const P = [W.x, wy, 0, W.x - half * sw, wy + half * 0.06, half, W.x - half * sw - W.tip, wy + half * 0.06, half, W.x - W.root, wy, 0, W.x - half * sw, wy + half * 0.06, -half, W.x - half * sw - W.tip, wy + half * 0.06, -half];
  wing.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); wing.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 5, 0, 5, 4, 0, 2, 1, 0, 3, 2, 0, 5, 3, 0, 4, 5]);
  setUV(wing, 'wing'); wing.computeVertexNormals(); g.push(wing.toNonIndexed());
  const fin = new THREE.BufferGeometry(), fx = A.fin.x, top = F.hc + F.ry;
  fin.setAttribute('position', new THREE.Float32BufferAttribute([fx, top, 0, fx - A.fin.h * Math.tan(A.fin.sweep * DEG), top + A.fin.h, 0, fx - A.fin.h * Math.tan(A.fin.sweep * DEG) - A.fin.tip, top + A.fin.h, 0, fx - A.fin.root, top, 0], 3));
  fin.setIndex([0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2]); fin.setAttribute('uv', new THREE.Float32BufferAttribute([0.87, 0.2, 0.87, 0.8, 0.87, 0.8, 0.87, 0.2], 2)); fin.computeVertexNormals(); g.push(fin.toNonIndexed());
  const st = new THREE.BoxGeometry(A.stab.root, 0.15, A.stab.span); st.translate(A.stab.x - A.stab.root / 2, F.hc + A.stab.y, 0); setUV(st, 'wing'); g.push(st.toNonIndexed());
  return mergeGeometries(g);
}
function setFarUV(g, u, v) { g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2).map((_, i) => i % 2 ? v : u * FU), 2)); }

// ------------------------------------------------------------------------------------------------------------ liveries
// Every scheme is invented. top/belly/cheat: colours; art: the tail's motif; title: the words on the side.
export const LIVERIES = {
  TQ: { top: '#fbfbf8', belly: '#0f5d63', cheat: ['#e8734a', '#f2b33d'], tail: '#0f5d63', art: 'tamarind', title: 'Tamarind', font: '600 italic', titleCol: '#0f5d63', eng: '#0f5d63' },
  TC: { top: '#fbfbf8', belly: '#f3f3ef', cheat: ['#0f5d63'], tail: '#e8734a', art: 'tamarind', title: 'Tamarind Connect', font: '600 italic', titleCol: '#0f5d63', eng: '#e8734a' },
  OY: { top: '#fdd835', belly: '#1d2b3a', cheat: ['#1d2b3a'], tail: '#1d2b3a', art: 'osprey', title: 'ospreyline', font: '800', titleCol: '#1d2b3a', eng: '#fdd835', bellyFrom: 0.62 },
  HN: { top: '#f6f7f9', belly: '#c9ced6', cheat: ['#163a70', '#5ab0e0'], tail: '#163a70', art: 'heron', title: 'HERON ATLANTIC', font: '500', titleCol: '#163a70', eng: '#163a70', serif: true },
  BV: { top: '#ffffff', belly: '#7b1e3b', cheat: ['#c9a14a'], tail: '#7b1e3b', art: 'sun', title: 'BELLAMAR', font: '600', titleCol: '#7b1e3b', eng: '#ffffff', serif: true, swoosh: true },
  SG: { top: '#ffffff', belly: '#ffffff', cheat: ['#ff7a59', '#ffb259', '#7ad3c3'], tail: '#ff7a59', art: 'wave', title: 'sunglade', font: '700', titleCol: '#ff7a59', eng: '#7ad3c3', swoosh: true },
  CQ: { top: '#ffffff', belly: '#2a8c82', cheat: ['#2a8c82'], tail: '#2a8c82', art: 'shell', title: 'Coquina Air', font: '600 italic', titleCol: '#2a8c82', eng: '#ffffff' },
  HX: { top: '#f6f7f9', belly: '#f6f7f9', cheat: ['#5ab0e0'], tail: '#5ab0e0', art: 'heron', title: 'HERON EXPRESS', font: '500', titleCol: '#163a70', eng: '#5ab0e0', serif: true },
  SM: { top: '#f4efe4', belly: '#5d7a3a', cheat: ['#5d7a3a', '#a9c26a'], tail: '#5d7a3a', art: 'reed', title: 'Saltmarsh', font: '600', titleCol: '#5d7a3a', eng: '#5d7a3a' },
  KI: { top: '#ffffff', belly: '#ffffff', cheat: ['#1fa3c9', '#ffd23f'], tail: '#1fa3c9', art: 'palm', title: 'Keys Island Air', font: '700 italic', titleCol: '#1fa3c9', eng: '#ffd23f', swoosh: true },
  AU: { top: '#fbfbfb', belly: '#2b2d42', cheat: ['#b08d57'], tail: '#2b2d42', art: 'star', title: 'AURELIA', font: '300', titleCol: '#2b2d42', eng: '#2b2d42', serif: true, spaced: true },
  MG: { top: '#f2f2ee', belly: '#9aa3a8', cheat: ['#2e6b3f'], tail: '#2e6b3f', art: 'mangrove', title: 'MANGROVE CARGO', font: '800', titleCol: '#2e6b3f', eng: '#9aa3a8', cargo: true },
  PK: { top: '#ffffff', belly: '#ffffff', cheat: ['#13315c', '#d4a24c'], tail: '#ffffff', art: 'stripe', title: 'PALM KEY JETS', font: '600', titleCol: '#13315c', eng: '#ffffff' },
  TE: { top: '#ffffff', belly: '#3d4a57', cheat: ['#c0c6cc'], tail: '#3d4a57', art: 'stripe', title: '', titleCol: '#3d4a57', eng: '#ffffff' },
  P1: { top: '#f7f3ea', belly: '#f7f3ea', cheat: ['#8c6b2f'], tail: '#f7f3ea', art: 'stripe', title: '', titleCol: '#8c6b2f', eng: '#f7f3ea' },
  P2: { top: '#1f2a44', belly: '#1f2a44', cheat: ['#b9c2cc'], tail: '#1f2a44', art: 'stripe', title: '', titleCol: '#b9c2cc', eng: '#b9c2cc' },
  FA: { top: '#ffffff', belly: '#ffffff', cheat: ['#1e5aa8', '#e23b3b'], tail: '#ffffff', art: 'stripe', title: 'Tamarind Flight Academy', font: '600', titleCol: '#1e5aa8', eng: '#ffffff' },
  R1: { top: '#ffffff', belly: '#ffffff', cheat: ['#c62828'], tail: '#ffffff', art: 'stripe', title: '', titleCol: '#c62828', eng: '#ffffff' },
  R2: { top: '#ffd84a', belly: '#ffd84a', cheat: ['#222222'], tail: '#ffd84a', art: 'stripe', title: '', titleCol: '#222', eng: '#ffd84a' },
  R3: { top: '#f4efe0', belly: '#f4efe0', cheat: ['#2f6d4b'], tail: '#f4efe0', art: 'stripe', title: '', titleCol: '#2f6d4b', eng: '#f4efe0' },
  R4: { top: '#eaf3fb', belly: '#eaf3fb', cheat: ['#4a90c8'], tail: '#eaf3fb', art: 'stripe', title: '', titleCol: '#4a90c8', eng: '#eaf3fb' },
};
// window/door layout per type (in metres from the nose)
const CABIN = {
  narrow: { w0: 7.6, w1: 31.0, pitch: 0.53, doors: [3.8, 33.5], wing: [12.3, 14.6], wy: 0.33, ow: 0.24, oh: 0.36 },
  regional: { w0: 6.2, w1: 25.4, pitch: 0.79, doors: [3.2, 27.0], wing: [], wy: 0.3, ow: 0.23, oh: 0.34 },
  turboprop: { w0: 5.2, w1: 20.4, pitch: 0.78, doors: [3.4, 21.8], wing: [], wy: 0.3, ow: 0.23, oh: 0.32 },
  wide: { w0: 10.0, w1: 54.0, pitch: 0.97, doors: [5.4, 15.2, 34.0, 52.4], wing: [], wy: 0.36, ow: 0.28, oh: 0.47 },
  biz: { w0: 4.6, w1: 11.6, pitch: 0.92, doors: [2.6], wing: [], wy: 0.2, ow: 0.36, oh: 0.36, oval: true },
  piston: { w0: 1.9, w1: 3.5, pitch: 0.9, doors: [], wing: [], wy: 0.15, ow: 0.8, oh: 0.45 },
};
function tailArt(ctx, kind, x, y, w, h, L) {
  // x,y top-left of the fin area in canvas px (fin root at the bottom), w by h
  ctx.save(); ctx.translate(x, y);
  const acc = L.cheat[0], acc2 = L.cheat[1] || '#ffffff';
  ctx.fillStyle = L.tail; ctx.fillRect(0, 0, w, h);
  const cx = w * 0.45, cy = h * 0.42;
  ctx.lineCap = 'round';
  if (kind === 'tamarind') {        // a curved tamarind pod with two leaflets, and a sun
    ctx.fillStyle = acc2; ctx.beginPath(); ctx.arc(cx + w * 0.12, cy - h * 0.12, h * 0.11, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = acc; ctx.lineWidth = h * 0.09; ctx.beginPath(); ctx.moveTo(cx - w * 0.3, cy + h * 0.28); ctx.quadraticCurveTo(cx + w * 0.05, cy + h * 0.32, cx + w * 0.26, cy + h * 0.02); ctx.stroke();
    ctx.fillStyle = '#ffffff'; for (let i = 0; i < 6; i++) { const t = i / 6, px = cx - w * 0.28 + t * w * 0.5, py = cy + h * 0.24 - t * t * h * 0.24; ctx.beginPath(); ctx.ellipse(px, py - h * 0.07, w * 0.035, h * 0.05, -0.6, 0, Math.PI * 2); ctx.fill(); }
  } else if (kind === 'osprey') {
    ctx.fillStyle = L.top; ctx.beginPath(); ctx.moveTo(cx - w * 0.35, cy); ctx.quadraticCurveTo(cx - w * 0.1, cy - h * 0.22, cx, cy - h * 0.02); ctx.quadraticCurveTo(cx + w * 0.1, cy - h * 0.22, cx + w * 0.35, cy); ctx.quadraticCurveTo(cx + w * 0.1, cy - h * 0.08, cx, cy + h * 0.06); ctx.quadraticCurveTo(cx - w * 0.1, cy - h * 0.08, cx - w * 0.35, cy); ctx.fill();
  } else if (kind === 'heron') {
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = h * 0.035; ctx.beginPath(); ctx.moveTo(cx - w * 0.05, cy + h * 0.38); ctx.lineTo(cx - w * 0.02, cy + h * 0.08); ctx.quadraticCurveTo(cx - w * 0.2, cy - h * 0.05, cx - w * 0.02, cy - h * 0.18); ctx.quadraticCurveTo(cx + w * 0.08, cy - h * 0.25, cx + w * 0.3, cy - h * 0.2); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(cx + w * 0.02, cy + h * 0.06, w * 0.18, h * 0.08, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = acc2; ctx.fillRect(0, h * 0.86, w, h * 0.05);
  } else if (kind === 'sun') {
    ctx.fillStyle = acc; ctx.beginPath(); ctx.arc(cx, cy + h * 0.05, h * 0.16, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = acc; ctx.lineWidth = h * 0.018; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * h * 0.2, cy + h * 0.05 + Math.sin(a) * h * 0.2); ctx.lineTo(cx + Math.cos(a) * h * 0.28, cy + h * 0.05 + Math.sin(a) * h * 0.28); ctx.stroke(); }
  } else if (kind === 'wave') {
    const cols = L.cheat; for (let i = 0; i < cols.length; i++) { ctx.fillStyle = cols[i]; ctx.beginPath(); ctx.moveTo(0, h * (0.55 + i * 0.15)); ctx.bezierCurveTo(w * 0.3, h * (0.35 + i * 0.15), w * 0.6, h * (0.75 + i * 0.15), w, h * (0.45 + i * 0.15)); ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.fill(); }
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(cx + w * 0.1, cy - h * 0.12, h * 0.1, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'shell') {
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(cx, cy + h * 0.25); for (let i = 0; i <= 8; i++) { const a = Math.PI + i / 8 * Math.PI; ctx.lineTo(cx + Math.cos(a) * h * 0.22, cy + h * 0.05 + Math.sin(a) * h * 0.22); } ctx.closePath(); ctx.fill();
    ctx.strokeStyle = L.tail; ctx.lineWidth = h * 0.012; for (let i = 1; i < 8; i++) { const a = Math.PI + i / 8 * Math.PI; ctx.beginPath(); ctx.moveTo(cx, cy + h * 0.25); ctx.lineTo(cx + Math.cos(a) * h * 0.22, cy + h * 0.05 + Math.sin(a) * h * 0.22); ctx.stroke(); }
  } else if (kind === 'reed') {
    ctx.strokeStyle = '#f4efe4'; ctx.lineWidth = h * 0.02; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(cx - w * 0.2 + i * w * 0.1, h * 0.9); ctx.quadraticCurveTo(cx - w * 0.2 + i * w * 0.1 + w * 0.08, h * 0.5, cx - w * 0.1 + i * w * 0.12, h * 0.2); ctx.stroke(); }
  } else if (kind === 'palm') {
    ctx.fillStyle = acc2; ctx.beginPath(); ctx.arc(cx + w * 0.1, cy - h * 0.05, h * 0.14, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = h * 0.025; ctx.beginPath(); ctx.moveTo(cx - w * 0.15, h * 0.9); ctx.quadraticCurveTo(cx - w * 0.1, cy + h * 0.15, cx, cy); ctx.stroke();
    for (let i = 0; i < 5; i++) { const a = -Math.PI * 0.9 + i * 0.45; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.quadraticCurveTo(cx + Math.cos(a) * h * 0.12, cy + Math.sin(a) * h * 0.12 - h * 0.04, cx + Math.cos(a) * h * 0.2, cy + Math.sin(a) * h * 0.2 + h * 0.05); ctx.stroke(); }
  } else if (kind === 'star') {
    ctx.fillStyle = acc; ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? h * 0.07 : h * 0.18; ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } ctx.closePath(); ctx.fill();
    ctx.fillRect(0, h * 0.72, w, h * 0.025);
  } else if (kind === 'mangrove') {
    ctx.strokeStyle = '#f2f2ee'; ctx.lineWidth = h * 0.02; for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(cx, cy); ctx.quadraticCurveTo(cx + i * w * 0.05, cy + h * 0.2, cx + i * w * 0.1, h * 0.85); ctx.stroke(); }
    ctx.fillStyle = '#f2f2ee'; ctx.beginPath(); ctx.ellipse(cx, cy - h * 0.04, w * 0.25, h * 0.12, 0, 0, Math.PI * 2); ctx.fill();
  } else {                           // stripes (GA and business)
    ctx.fillStyle = L.cheat[0]; ctx.beginPath(); ctx.moveTo(0, h * 0.55); ctx.lineTo(w, h * 0.3); ctx.lineTo(w, h * 0.4); ctx.lineTo(0, h * 0.68); ctx.fill();
    if (L.cheat[1]) { ctx.fillStyle = L.cheat[1]; ctx.beginPath(); ctx.moveTo(0, h * 0.72); ctx.lineTo(w, h * 0.46); ctx.lineTo(w, h * 0.5); ctx.lineTo(0, h * 0.77); ctx.fill(); }
  }
  ctx.restore();
}
// paint one livery slot into ctx at (0, y0) of size W x H (the canvas is drawn flipY: v = 0 at the bottom of the slot)
function paintSlot(ctx, emi, type, code, y0, W, H, reg) {
  const L = LIVERIES[code] || LIVERIES.TQ, T = TYPES[type], cab = CABIN[type];
  const FW = W * FU;
  const vy = (v) => y0 + (1 - v) * H;                      // v (0 top of fuselage .. 1) -> canvas y
  const ux = (m) => (m / T.len) * FW;                       // metres from the nose -> canvas x
  ctx.save(); ctx.beginPath(); ctx.rect(0, y0, W, H); ctx.clip();
  // base: top colour, belly from the cheatline down (v 0.25..0.75 is the lower half via the bottom at 0.5)
  ctx.fillStyle = L.top; ctx.fillRect(0, y0, FW, H);
  const bf = L.bellyFrom || 0.68;                           // fraction of the half-height where the belly colour starts
  const bandV = 0.25 * bf;                                  // distance in v from the bottom (0.5) where the belly starts... per side
  ctx.fillStyle = L.belly; ctx.fillRect(0, vy(0.5 + (0.5 - bf * 0.5)), FW, vy(0.5 - (0.5 - bf * 0.5)) - vy(0.5 + (0.5 - bf * 0.5)));
  // cheatlines either side (at v = 0.25 +- and 0.75 +-, just under the windows)
  const lines = L.cheat;
  for (const side of [0.25, 0.75]) {
    const sgn = side < 0.5 ? 1 : -1;
    lines.forEach((c, i) => {
      ctx.fillStyle = c;
      const vv = side + sgn * (0.055 + i * 0.03);
      if (L.swoosh) {
        ctx.beginPath(); ctx.moveTo(ux(T.len * 0.25), vy(vv)); ctx.bezierCurveTo(ux(T.len * 0.55), vy(vv), ux(T.len * 0.7), vy(vv - sgn * 0.12), FW, vy(side - sgn * 0.2 + i * 0.03 * sgn));
        ctx.lineTo(FW, vy(side - sgn * 0.2 + i * 0.03 * sgn) + (sgn > 0 ? 1 : -1) * H * 0.022); ctx.bezierCurveTo(ux(T.len * 0.7), vy(vv - sgn * 0.12) + sgn * H * 0.022, ux(T.len * 0.55), vy(vv) + sgn * H * 0.022, ux(T.len * 0.25), vy(vv) + sgn * H * 0.022); ctx.fill();
      } else ctx.fillRect(0, Math.min(vy(vv), vy(vv + sgn * 0.016)), FW, Math.abs(vy(vv) - vy(vv + sgn * 0.016)) + 1);
    });
  }
  // the tail cone in the tail colour, swept up the fin
  ctx.fillStyle = L.tail; ctx.beginPath(); ctx.moveTo(ux(T.len * 0.86), vy(0)); ctx.lineTo(FW, vy(0)); ctx.lineTo(FW, vy(0.2)); ctx.quadraticCurveTo(ux(T.len * 0.93), vy(0.12), ux(T.len * 0.84), vy(0)); ctx.fill();
  ctx.beginPath(); ctx.moveTo(ux(T.len * 0.86), vy(1)); ctx.lineTo(FW, vy(1)); ctx.lineTo(FW, vy(0.8)); ctx.quadraticCurveTo(ux(T.len * 0.93), vy(0.88), ux(T.len * 0.84), vy(1)); ctx.fill();
  // nose: radome grey, cockpit windows
  ctx.fillStyle = type === 'piston' ? L.top : '#c9ccd0'; ctx.fillRect(0, y0, ux(0.25), H);
  ctx.fillStyle = '#20262c';
  // cockpit: the windscreen and two side panes each side, a slim band above the cabin window line
  const ck0 = type === 'piston' ? 1.0 : type === 'biz' ? 1.3 : T.len * 0.055, ckL = type === 'piston' ? 1.2 : A0dia(type) * 0.62;
  for (const side of [0.25, 0.75]) {
    const sgn = side < 0.5 ? 1 : -1, lo = side - sgn * 0.062, hi = side - sgn * 0.102;
    const panes = [[ck0, ck0 + ckL * 0.38], [ck0 + ckL * 0.42, ck0 + ckL * 0.75], [ck0 + ckL * 0.79, ck0 + ckL]];
    for (const [a, b] of panes) { ctx.beginPath(); ctx.moveTo(ux(a), vy(lo)); ctx.lineTo(ux(a + 0.08), vy(hi)); ctx.lineTo(ux(b), vy(hi + sgn * 0.004)); ctx.lineTo(ux(b), vy(lo + sgn * 0.01)); ctx.closePath(); ctx.fill(); }
  }
  for (const [v0, v1] of [[0.015, 0.105], [0.895, 0.985]]) { ctx.beginPath(); ctx.moveTo(ux(ck0 - 0.25), vy(v0)); ctx.lineTo(ux(ck0 + ckL * 0.3), vy(v0)); ctx.lineTo(ux(ck0 + ckL * 0.3), vy(v1)); ctx.lineTo(ux(ck0 - 0.25), vy(v1)); ctx.closePath(); ctx.fill(); }
  // windows and doors (and on the emissive canvas, the windows glowing)
  const cargo = L.cargo;
  emi.save(); emi.beginPath(); emi.rect(0, y0, W, H); emi.clip();
  for (const side of [0.25, 0.75]) {
    const sgn = side < 0.5 ? 1 : -1, vv = side - sgn * cab.wy * 0.25;
    if (!cargo) for (let m = cab.w0; m < cab.w1; m += cab.pitch) {
      if (cab.doors.some(d => Math.abs(m - d) < 1.2)) continue;
      const x = ux(m), w = Math.max(2, ux(cab.ow) - ux(0)), h = Math.max(2, Math.abs(vy(vv) - vy(vv + cab.oh / (Math.PI * 2 * 2) * 0.9)));
      ctx.fillStyle = '#1b232b'; emi.fillStyle = '#ffe6b0';
      const r = Math.min(w, h) * 0.45;
      ctx.beginPath(); ctx.roundRect(x - w / 2, vy(vv) - h / 2, w, h, r); ctx.fill();
      emi.beginPath(); emi.roundRect(x - w / 2, vy(vv) - h / 2, w, h, r); emi.fill();
    }
    ctx.strokeStyle = 'rgba(40,46,52,0.65)'; ctx.lineWidth = Math.max(1, H * 0.004);
    for (const d of cab.doors) { const x = ux(d), w = ux(0.95), h = Math.abs(vy(vv - sgn * 0.02) - vy(vv + sgn * 0.13)); ctx.beginPath(); ctx.roundRect(x - w / 2, Math.min(vy(vv - sgn * 0.035), vy(vv + sgn * 0.12)), w, h, w * 0.2); ctx.stroke(); }
    if (cargo) { const x = ux(T.len * 0.12), w = ux(3.4); ctx.strokeRect(x, Math.min(vy(side - sgn * 0.06), vy(side + sgn * 0.08)), w, Math.abs(vy(side - sgn * 0.06) - vy(side + sgn * 0.08))); }
  }
  emi.restore();
  // titles: port side reads nose->tail, starboard side is drawn rotated so it reads from outside
  if (L.title) {
    const fs = Math.min(H * 0.09, (FW * 0.42) / Math.max(6, L.title.length) * 1.7);
    for (const side of [0.25, 0.75]) {
      const sgn = side < 0.5 ? 1 : -1, vv = side - sgn * 0.13;
      ctx.save(); ctx.translate(ux(T.len * (type === 'piston' ? 0.42 : 0.3)) , vy(vv));
      // on the starboard side fuselage 'up' is canvas down and the text runs right-to-left (turned 180 deg); port reads as drawn
      if (side < 0.5) ctx.scale(-1, -1);
      ctx.font = `${L.font || '600'} ${fs}px ${L.serif ? 'Georgia, serif' : '"Segoe UI", Arial, sans-serif'}`;
      ctx.fillStyle = L.titleCol; ctx.textAlign = side < 0.5 ? 'right' : 'left'; ctx.textBaseline = 'middle';
      if (L.spaced) ctx.letterSpacing = (fs * 0.3) + 'px';
      ctx.fillText(L.title, side < 0.5 ? -ux(T.len * 0.0) : 0, 0);
      ctx.restore();
    }
  }
  // registration near the tail
  for (const side of [0.25, 0.75]) {
    const sgn = side < 0.5 ? 1 : -1;
    ctx.save(); ctx.translate(ux(T.len * 0.8), vy(side - sgn * 0.12)); if (side < 0.5) ctx.scale(-1, -1);
    ctx.font = `600 ${H * 0.035}px "Segoe UI", Arial, sans-serif`; ctx.fillStyle = 'rgba(30,34,40,0.75)'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(reg, 0, 0); ctx.restore();
  }
  // tail fin region
  tailArt(ctx, L.art, W * FIN0, y0, W * (FIN1 - FIN0), H, L);
  // patches
  const px = W * FIN1, pw = W - px;
  const patch = (k, col) => { ctx.fillStyle = col; ctx.fillRect(px, vy(PATCH[k] + 0.07), pw, H * 0.14); };
  patch('wing', type === 'piston' || type === 'biz' ? L.top : '#c8ccd0'); patch('nacelle', L.eng); patch('metal', '#4a5058'); patch('glass', '#14191e'); patch('white', '#f2f2ef'); patch('accent', L.tail === '#ffffff' ? L.cheat[0] : L.tail);
  // a light panel-line grain over the paint
  ctx.globalAlpha = 0.06; ctx.strokeStyle = '#000';
  for (let m = 2; m < T.len; m += 2.3) { ctx.beginPath(); ctx.moveTo(ux(m), y0); ctx.lineTo(ux(m), y0 + H); ctx.stroke(); }
  ctx.globalAlpha = 1;
  ctx.restore();
}
function A0dia(type) { return TYPES[type].dia; }
// the atlas of one type: SLOTS horizontal slots (FLEET[type][i] in slot i)
export function makeAtlas(type) {
  const big = type === 'narrow' || type === 'wide' || type === 'regional';
  const W = big ? 2048 : 1024, SH = big ? 256 : 160;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = SH * SLOTS;
  const ev = document.createElement('canvas'); ev.width = W; ev.height = SH * SLOTS;
  const ctx = cv.getContext('2d'), emi = ev.getContext('2d');
  emi.fillStyle = '#000'; emi.fillRect(0, 0, W, SH * SLOTS);
  const list = FLEET[type];
  for (let i = 0; i < SLOTS; i++) {
    const code = list[i % list.length];
    const y0 = (SLOTS - 1 - i) * SH;                     // slot 0 at the bottom (flipY)
    paintSlot(ctx, emi, type, code, y0, W, SH, 'TQ-' + code + String.fromCharCode(65 + i) + (type[0].toUpperCase()));
  }
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const emissiveMap = new THREE.CanvasTexture(ev); emissiveMap.colorSpace = THREE.SRGBColorSpace;
  return { map, emissiveMap, canvas: cv };
}
// the shared material of a type: per-instance livery slot (aLiv) picks the slot
export function makeMaterial(atlas) {
  const m = new THREE.MeshStandardMaterial({ map: atlas.map, emissiveMap: atlas.emissiveMap, emissive: new THREE.Color(0xffffff), emissiveIntensity: 0, roughness: 0.42, metalness: 0.12, envMapIntensity: 0.9 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aLiv;')
      .replace('#include <uv_vertex>', `#include <uv_vertex>\n#ifdef USE_MAP\n vMapUv.y = (vMapUv.y + aLiv) / ${SLOTS}.0;\n#endif\n#ifdef USE_EMISSIVEMAP\n vEmissiveMapUv.y = (vEmissiveMapUv.y + aLiv) / ${SLOTS}.0;\n#endif`);
  };
  m.customProgramCacheKey = () => 'aircraft-livery-' + SLOTS;
  return m;
}
