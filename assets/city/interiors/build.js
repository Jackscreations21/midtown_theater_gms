/* THE BUILDING INSIDES: THE ROOM KIT  (assets/city/interiors/build.js)
   GEOMETRY. A room is built into a GB (geometry buckets): one bucket per material, positions in the building frame. Props
   are PROTOS (cached geometry per material, made once) stamped in with a matrix and a tint; at the end every bucket becomes
   one mesh, so a whole interior is one draw call per material used (about 12–20), whatever the number of chairs.
   LIGHT. Cheap and good-looking: every vertex gets two baked values, DAY (the sky through the room's real windows, as area
   lights, with soft corner and contact darkening) and FIXTURES (its lamps, pendants, panels and coves), mixed in the shader by
   two uniforms (sky, fixtures on). A few real PointLights near the camera add highlights; the environment map gives reflections.
   The materials are MeshStandardMaterial with the bake added to the indirect light; they belong to the interiors' own scene
   (drawn after the city, so the sun never reaches inside). */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { SURF, paintGoods, GOODS, goodsUV } from './paint.js';
import { inPoly, polyArea, clamp, WALL_T } from './plan.js';

/* ------------------------------------------------------------------------------------------------ MATERIALS */
export const U = { uSky: { value: 1 }, uFix: { value: 1 }, uAmb: { value: new THREE.Color(0.02, 0.02, 0.022) }, uLamp: { value: 1 } };
const BASE = 'assets/understudy/textures-s/', FULL = 'assets/understudy/textures/', STREETS = 'assets/city/streets/';
// key → { tex (painted or a file), scale (metres per repeat), rough, metal, normal, ... }
export const MAT = {
  paint:     { surf: 'plaster', scale: 2.5, rough: 0.92 },
  paper0:    { surf: 'wallpaper', arg: [0, 1], scale: 1.2, rough: 0.85 }, paper1: { surf: 'wallpaper', arg: [1, 1], scale: 1.0, rough: 0.85 }, paper2: { surf: 'wallpaper', arg: [2, 1], scale: 0.9, rough: 0.85 },
  paper3:    { surf: 'wallpaper', arg: [3, 1], scale: 1.0, rough: 0.85 }, paper4: { surf: 'wallpaper', arg: [4, 1], scale: 1.1, rough: 0.85 },
  brick:     { surf: 'brick', scale: 2.4, rough: 0.9, nscale: 1 },
  subway:    { surf: 'subway', scale: 0.6, rough: 0.25, nscale: 0.7 },
  tin:       { surf: 'tin', scale: 0.61, rough: 0.45, metal: 0.25, nscale: 1.2 },
  grid:      { surf: 'grid', scale: 0.61, rough: 0.9, nscale: 0.6 },
  plank:     { file: BASE + 'wood_floor_worn/wood_floor_worn_diff_2k@512.jpg', nfile: BASE + 'wood_floor_worn/wood_floor_worn_nor_gl_2k@256.jpg', scale: 2.2, rough: 0.55 },
  parquet:   { file: FULL + 'herringbone_parquet/herringbone_parquet_diff_1k.jpg', nfile: FULL + 'herringbone_parquet/herringbone_parquet_nor_gl_1k.jpg', scale: 1.6, rough: 0.45 },
  carpet:    { file: BASE + 'dirty_carpet/dirty_carpet_diff_1k@512.jpg', nfile: BASE + 'dirty_carpet/dirty_carpet_nor_gl_1k@256.jpg', scale: 1.5, rough: 0.98 },
  carpetP0:  { surf: 'carpet', arg: [1, 0], scale: 1.4, rough: 0.98 }, carpetP1: { surf: 'carpet', arg: [1, 1], scale: 1.4, rough: 0.98 }, carpetP2: { surf: 'carpet', arg: [1, 2], scale: 1.4, rough: 0.98 }, carpetP3: { surf: 'carpet', arg: [1, 3], scale: 1.4, rough: 0.98 },
  hex:       { surf: 'hex', scale: 0.55, rough: 0.35, nscale: 0.6 },
  checker:   { surf: 'checker', arg: [1, '#efeee8', '#202122', 4, true], scale: 1.2, rough: 0.3, nscale: 0.5 },
  vct:       { surf: 'checker', arg: [2, '#ece8dc', '#a52b2b', 4, false], scale: 1.2, rough: 0.45, nscale: 0.5 },
  vctBlue:   { surf: 'checker', arg: [3, '#e8e8e2', '#2b4f7a', 4, false], scale: 1.2, rough: 0.45, nscale: 0.5 },
  penny:     { surf: 'penny', scale: 0.32, rough: 0.35, nscale: 0.6 },
  terrazzo:  { surf: 'terrazzo', scale: 2.2, rough: 0.3 },
  marble:    { surf: 'marble', scale: 1.6, rough: 0.18 },
  marbleDk:  { surf: 'marble', arg: [5, '#2a2826', 'rgba(220,210,190,0.45)'], scale: 1.6, rough: 0.15 },
  quarry:    { surf: 'quarry', scale: 1.2, rough: 0.6, nscale: 0.7 },
  concrete:  { surf: 'concrete', scale: 3.0, rough: 0.85 },
  asphalt:   { file: STREETS + 'asphalt_02.jpg', scale: 4, rough: 0.9 },
  granite:   { file: STREETS + 'granite_tile.jpg', scale: 2.4, rough: 0.35 },
  rubber:    { file: BASE + 'rubber_tiles/rubber_tiles_diff_1k@256.jpg', nfile: BASE + 'rubber_tiles/rubber_tiles_nor_gl_1k@256.jpg', scale: 1.0, rough: 0.8 },
  wood:      { surf: 'wood', arg: [1, 0], scale: 1.2, rough: 0.55 },            // light grain, tinted
  woodDk:    { surf: 'wood', arg: [2, 1], scale: 1.0, rough: 0.38 },          // finished wood, tinted (walnut, cherry, ebony…)
  walnut:    { surf: 'wood', arg: [3, 1], scale: 0.9, rough: 0.42 },
  painted:   { surf: 'plaster', arg: [3], scale: 1.2, rough: 0.42 },               // gloss paint on wood (tinted)
  fabric:    { file: BASE + 'acg_Fabric079/Fabric079_1K-JPG_Color@256.jpg', nfile: BASE + 'acg_Fabric079/Fabric079_1K-JPG_NormalGL@256.jpg', scale: 0.4, rough: 0.95, grey: true },
  velvet:    { file: BASE + 'velour_velvet/velour_velvet_diff_1k@512.jpg', nfile: BASE + 'velour_velvet/velour_velvet_nor_gl_1k@256.jpg', scale: 0.6, rough: 0.8, grey: true },
  leather:   { file: BASE + 'acg_Leather027/Leather027_1K-JPG_Color@256.jpg', nfile: BASE + 'acg_Leather027/Leather027_1K-JPG_NormalGL@256.jpg', scale: 0.5, rough: 0.5, grey: true },
  metal:     { color: 0xffffff, rough: 0.35, metal: 1.0 },                 // tinted: steel, chrome, brass, bronze, black iron
  brushed:   { file: BASE + 'acg_Metal009/Metal009_1K-JPG_Color@512.jpg', scale: 0.8, rough: 0.5, metal: 0.35, grey: true },
  plastic:   { color: 0xffffff, rough: 0.45 },                             // tinted plain paint, enamel, laminate
  ceramic:   { color: 0xffffff, rough: 0.12 },
  goods:     { goods: true, rough: 0.6 },
  glass:     { glass: true },
  lamp:      { emissive: true },
  shadow:    { shadow: true },
  sign:      { sign: true },
};

let LIB = null;
export function library(renderer) {
  if (LIB) return LIB;
  const loader = new THREE.TextureLoader(), mats = new Map(), tex = new Map(), aniso = renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 4;
  const fromCanvas = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const fromFile = (f, srgb) => { const k = f + srgb; if (tex.has(k)) return tex.get(k); const t = loader.load(f); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; tex.set(k, t); return t; };
  let goodsTex = null;
  // a photo texture turned to grey with its mean at 0.8 (so the tint sets the colour): drawn on a canvas once loaded
  const greyFile = (f, mat) => { const img = new Image(); img.onload = () => {
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0); const id = x.getImageData(0, 0, c.width, c.height), a = id.data; let m = 0; for (let i = 0; i < a.length; i += 4) m += 0.3 * a[i] + 0.59 * a[i + 1] + 0.11 * a[i + 2]; m /= a.length / 4;
      const k = 205 / Math.max(1, m); for (let i = 0; i < a.length; i += 4) { const v = Math.min(255, (0.3 * a[i] + 0.59 * a[i + 1] + 0.11 * a[i + 2]) * k); a[i] = a[i + 1] = a[i + 2] = v; } x.putImageData(id, 0, 0);
      const t = fromCanvas(c, true); tex.set(f + 'grey', t); mat.map = t; mat.needsUpdate = true; }; img.src = f; return null; };
  function bake(m, key) {
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, { uSky: U.uSky, uFix: U.uFix, uAmb: U.uAmb });
      sh.vertexShader = 'attribute vec3 aDay;\nattribute vec3 aNight;\nvarying vec3 vBake;\nuniform float uSky;\nuniform float uFix;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vBake = (aDay * uSky + aNight * uFix) * 4.0;');
      sh.fragmentShader = 'varying vec3 vBake;\nuniform vec3 uAmb;\n' + sh.fragmentShader.replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n  irradiance += vBake * 3.14159 + uAmb;');
    };
    m.customProgramCacheKey = () => 'int-bake-' + key;
  }
  function get(key) {
    if (mats.has(key)) return mats.get(key);
    const d = MAT[key]; if (!d) throw new Error('interiors: no material ' + key);
    let m;
    if (d.glass) { m = new THREE.MeshStandardMaterial({ color: 0xdfe9ee, roughness: 0.04, metalness: 0.0, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.4 }); }
    else if (d.emissive) { m = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: true });
      m.onBeforeCompile = sh => { sh.uniforms.uLamp = U.uLamp; sh.fragmentShader = 'uniform float uLamp;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.rgb *= mix(0.08, 1.0, uLamp) * 1.6;'); }; m.customProgramCacheKey = () => 'int-lamp'; }
    else if (d.shadow) { m = new THREE.MeshBasicMaterial({ color: 0x000000, alphaMap: fromCanvas(SURF.shadow().map, false), transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); }
    else {
      m = new THREE.MeshStandardMaterial({ color: d.color ?? 0xffffff, roughness: d.rough ?? 0.6, metalness: d.metal ?? 0, vertexColors: true, envMapIntensity: 0.6 });
      if (d.surf) { const S = SURF[d.surf](...(Array.isArray(d.arg) ? d.arg : [1])); m.map = fromCanvas(S.map, true); if (S.normal) { m.normalMap = fromCanvas(S.normal, false); m.normalScale.set(d.nscale ?? 1, d.nscale ?? 1); } }
      if (d.file && d.grey) { greyFile(d.file, m); if (d.nfile) { m.normalMap = fromFile(d.nfile, false); m.normalScale.set(0.8, 0.8); } }
      else if (d.file) { m.map = fromFile(d.file, true); if (d.nfile) { m.normalMap = fromFile(d.nfile, false); m.normalScale.set(0.8, 0.8); } }
      if (d.goods) { goodsTex = goodsTex || fromCanvas(paintGoods(), true); m.map = goodsTex; }
      if (d.metal) m.envMapIntensity = 1.0;
      bake(m, key);
    }
    m.name = 'int:' + key; mats.set(key, m); return m;
  }
  LIB = { get, mats, scaleOf: k => MAT[k]?.scale || 1, dispose() { for (const m of mats.values()) { for (const t of ['map', 'normalMap', 'alphaMap']) if (m[t]) m[t].dispose(); m.dispose(); } mats.clear(); for (const t of tex.values()) t.dispose(); tex.clear(); if (goodsTex) goodsTex.dispose(); LIB = null; } };
  return LIB;
}

/* ------------------------------------------------------------------------------------------------ COLOURS (linear) */
const _c = new THREE.Color();
export const col = hex => { _c.set(hex); return [_c.r, _c.g, _c.b]; };       // css/hex (sRGB) → linear
export const WHITE = [1, 1, 1];

/* ------------------------------------------------------------------------------------------------ THE GEOMETRY BUCKETS */
const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _m3 = new THREE.Matrix3();
export class GB {
  constructor() { this.B = new Map(); this.M = new THREE.Matrix4(); this.stack = []; this.key = 'paint'; this.col = WHITE; this.tris = 0; }
  bucket(k) { let b = this.B.get(k); if (!b) this.B.set(k, b = { p: [], n: [], u: [], c: [], i: [] }); return b; }
  push(m) { this.stack.push(this.M.clone()); this.M.multiply(m); return this; }
  pop() { this.M.copy(this.stack.pop()); return this; }
  at(x, y, z, yaw = 0, s = 1) { const m = new THREE.Matrix4().makeRotationY(yaw); m.setPosition(x, y, z); if (s !== 1) m.scale(new THREE.Vector3(s, s, s)); return this.push(m); }
  // vertices in the current frame; n is the face normal in the current frame; uv explicit
  vert(b, x, y, z, nx, ny, nz, u, v, c) {
    _v.set(x, y, z).applyMatrix4(this.M); _m3.getNormalMatrix(this.M); _n.set(nx, ny, nz).applyMatrix3(_m3).normalize();
    b.p.push(_v.x, _v.y, _v.z); b.n.push(_n.x, _n.y, _n.z); b.u.push(u, v); b.c.push(c[0], c[1], c[2]); return b.p.length / 3 - 1;
  }
  // a planar convex polygon [[x,y,z]…] (counter-clockwise seen from its front); uv: 'auto' (metres, by its normal) or a list; s: metres per repeat
  poly(key, pts, c = this.col, uvs = 'auto', s = 1) {
    const b = this.bucket(key), a = pts[0], e1 = [pts[1][0] - a[0], pts[1][1] - a[1], pts[1][2] - a[2]], e2 = [pts[pts.length - 1][0] - a[0], pts[pts.length - 1][1] - a[1], pts[pts.length - 1][2] - a[2]];
    let nx = e1[1] * e2[2] - e1[2] * e2[1], ny = e1[2] * e2[0] - e1[0] * e2[2], nz = e1[0] * e2[1] - e1[1] * e2[0]; const l = Math.hypot(nx, ny, nz); if (l < 1e-12) return; nx /= l; ny /= l; nz /= l;
    const base = b.p.length / 3;
    for (let k = 0; k < pts.length; k++) { const p = pts[k]; let u, v;
      if (uvs !== 'auto') { u = uvs[k][0]; v = uvs[k][1]; }
      else if (Math.abs(ny) > 0.7) { u = p[0] / s; v = p[2] / s; } else if (Math.abs(nx) > Math.abs(nz)) { u = p[2] / s; v = p[1] / s; } else { u = p[0] / s; v = p[1] / s; }
      this.vert(b, p[0], p[1], p[2], nx, ny, nz, u, v, c); }
    for (let k = 1; k + 1 < pts.length; k++) b.i.push(base, base + k, base + k + 1);
    this.tris += pts.length - 2;
  }
  // a polygon turned to face `want` (a direction): reversed if its winding faces away
  facing(key, pts, want, c = this.col, uvs = 'auto', s = 1) {
    const a = pts[0], b = pts[1], l = pts[pts.length - 1], e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [l[0] - a[0], l[1] - a[1], l[2] - a[2]];
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    if (n[0] * want[0] + n[1] * want[1] + n[2] * want[2] < 0) { pts = pts.slice().reverse(); if (uvs !== 'auto') uvs = uvs.slice().reverse(); }
    this.poly(key, pts, c, uvs, s);
  }
  quad(key, a, b, c, d, cl, uvs, s) { this.poly(key, [a, b, c, d], cl, uvs, s); }
  // an axis-aligned box in the current frame; skip: faces left out (x- x+ y- y+ z- z+ as 'lrdubf')
  box(key, x0, y0, z0, x1, y1, z1, c = this.col, s = 1, skip = '') {
    if (x1 - x0 < 1e-5 || y1 - y0 < 1e-5 || z1 - z0 < 1e-5) return;
    if (!skip.includes('f')) this.poly(key, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], c, 'auto', s);
    if (!skip.includes('b')) this.poly(key, [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], c, 'auto', s);
    if (!skip.includes('l')) this.poly(key, [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], c, 'auto', s);
    if (!skip.includes('r')) this.poly(key, [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], c, 'auto', s);
    if (!skip.includes('u')) this.poly(key, [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], c, 'auto', s);
    if (!skip.includes('d')) this.poly(key, [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], c, 'auto', s);
  }
  // a box textured with a goods cell on its front (+z) face, plain elsewhere
  goodsBox(x0, y0, z0, x1, y1, z1, name, c = WHITE, side = [0.25, 0.22, 0.2]) {
    const [u0, v0, u1, v1] = goodsUV(name);
    this.poly('goods', [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], c, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
    this.box('plastic', x0, y0, z0, x1, y1, z1, side, 1, 'f');
  }
  goodsQuad(pts, name, c = WHITE) { const [u0, v0, u1, v1] = goodsUV(name); this.poly('goods', pts, c, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]); }
  // any three.js geometry (indexed or not), in the current frame, uv scaled (or box-projected with s > 0 and proj)
  geo(key, g, c = this.col, s = 1, proj = false) {
    const b = this.bucket(key), P = g.attributes.position, N = g.attributes.normal, UV = g.attributes.uv, base = b.p.length / 3;
    for (let k = 0; k < P.count; k++) { const x = P.getX(k), y = P.getY(k), z = P.getZ(k), nx = N.getX(k), ny = N.getY(k), nz = N.getZ(k);
      let u = UV ? UV.getX(k) * s : 0, v = UV ? UV.getY(k) * s : 0;
      if (proj) { if (Math.abs(ny) > 0.7) { u = x / s; v = z / s; } else if (Math.abs(nx) > Math.abs(nz)) { u = z / s; v = y / s; } else { u = x / s; v = y / s; } }
      this.vert(b, x, y, z, nx, ny, nz, u, v, c); }
    if (g.index) { const I = g.index.array; for (let k = 0; k < I.length; k++) b.i.push(base + I[k]); this.tris += I.length / 3; }
    else { for (let k = 0; k < P.count; k++) b.i.push(base + k); this.tris += P.count / 3; }
  }
  // a stamped proto: every bucket copied through matrix m (and the current frame), colours multiplied by tint[key] or tint.all
  stamp(proto, m, tint) {
    const M = this.M.clone().multiply(m); _m3.getNormalMatrix(M); const e = M.elements, ne = _m3.elements;
    for (const [key, q] of proto.B) {
      const b = this.bucket(key), base = b.p.length / 3, t = tint ? (tint[key] || tint.all || null) : null;
      for (let k = 0; k < q.p.length; k += 3) { const x = q.p[k], y = q.p[k + 1], z = q.p[k + 2];
        b.p.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]);
        const nx = q.n[k], ny = q.n[k + 1], nz = q.n[k + 2]; let ax = ne[0] * nx + ne[3] * ny + ne[6] * nz, ay = ne[1] * nx + ne[4] * ny + ne[7] * nz, az = ne[2] * nx + ne[5] * ny + ne[8] * nz; const l = Math.hypot(ax, ay, az) || 1; b.n.push(ax / l, ay / l, az / l);
        if (t) b.c.push(q.c[k] * t[0], q.c[k + 1] * t[1], q.c[k + 2] * t[2]); else b.c.push(q.c[k], q.c[k + 1], q.c[k + 2]); }
      for (let k = 0; k < q.u.length; k++) b.u.push(q.u[k]);
      for (let k = 0; k < q.i.length; k++) b.i.push(base + q.i[k]);
      this.tris += q.i.length / 3;
    }
  }
  // freeze into a proto (typed arrays)
  freeze() { const P = { B: new Map(), tris: this.tris }; for (const [k, b] of this.B) P.B.set(k, { p: Float32Array.from(b.p), n: Float32Array.from(b.n), u: Float32Array.from(b.u), c: Float32Array.from(b.c), i: Uint32Array.from(b.i) }); return P; }
}

/* shared shape makers (cached three.js geometry) */
const GC = new Map();
export function shape(kind, ...a) {
  const k = kind + ':' + a.join(','); let g = GC.get(k); if (g) return g;
  if (kind === 'rbox') g = new RoundedBoxGeometry(a[0], a[1], a[2], a[4] ?? 2, a[3]);
  else if (kind === 'cyl') g = new THREE.CylinderGeometry(a[0], a[1], a[2], a[3] ?? 16, 1, !!a[4]);
  else if (kind === 'sphere') g = new THREE.SphereGeometry(a[0], a[1] ?? 16, a[2] ?? 10, 0, Math.PI * 2, a[3] ?? 0, a[4] ?? Math.PI);
  else if (kind === 'torus') g = new THREE.TorusGeometry(a[0], a[1], a[2] ?? 8, a[3] ?? 24, a[4] ?? Math.PI * 2);
  else if (kind === 'lathe') g = new THREE.LatheGeometry(a[0].map(([x, y]) => new THREE.Vector2(x, y)), a[1] ?? 20);
  else throw new Error('shape ' + kind);
  GC.set(k, g); return g;
}
export function lathe(pts, seg = 20) { const k = 'lathe:' + JSON.stringify(pts) + seg; let g = GC.get(k); if (!g) { g = new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg); GC.set(k, g); } return g; }
export const T = (x, y, z, yaw = 0, sx = 1, sy = sx, sz = sx) => { const m = new THREE.Matrix4().makeRotationY(yaw); m.scale(new THREE.Vector3(sx, sy, sz)); m.setPosition(x, y, z); return m; };

/* ------------------------------------------------------------------------------------------------ THE BAKE */
// lights: [{ p: [x,y,z], c: [r,g,b], I, kind: 'down' | 'omni' | 'up' }]; windows: [{ o: [x,y,z], u: [ux,uy,uz] (along), v: [0,h,0], n: [nx,0,nz] (inward), L }]
// rooms: [{ poly, y0, y1, lights: [..], windows: [..] }]: a vertex takes its own room's light (by point in polygon), so walls stop light
export function bakeVertices(pos, nor, rooms, out, from = 0, to = pos.length / 3) {
  const { day, night } = out;
  for (let k = from; k < to; k++) {
    const x = pos[k * 3], y = pos[k * 3 + 1], z = pos[k * 3 + 2], nx = nor[k * 3], ny = nor[k * 3 + 1], nz = nor[k * 3 + 2];
    let R = null; for (const r of rooms) if (inPoly(r.poly, x, z) && y >= r.y0 - 0.3 && y <= r.y1 + 0.3) { R = r; break; }
    if (!R) { let bd = 1e9; for (const r of rooms) { const d = distPoly(r.poly, x, z) + (y < r.y0 - 0.3 || y > r.y1 + 0.3 ? 5 : 0); if (d < bd) { bd = d; R = r; } } }
    let dr = 0, dg = 0, db = 0, fr = 0, fg = 0, fb = 0;
    if (R) {
      // sky through the windows: each window as 2 × 3 samples of an area light
      for (const w of R.windows) { const A = w.area / 6;
        for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) { const sx = w.o[0] + w.u[0] * (i + 0.5) / 2 + w.v[0] * (j + 0.5) / 3, sy = w.o[1] + w.u[1] * (i + 0.5) / 2 + w.v[1] * (j + 0.5) / 3, sz = w.o[2] + w.u[2] * (i + 0.5) / 2 + w.v[2] * (j + 0.5) / 3;
          let lx = sx - x, ly = sy - y, lz = sz - z; const d2 = lx * lx + ly * ly + lz * lz + 0.05, d = Math.sqrt(d2); lx /= d; ly /= d; lz /= d;
          const cv = nx * lx + ny * ly + nz * lz; if (cv <= 0) continue; const cw = -(w.n[0] * lx + w.n[2] * lz); if (cw <= 0) continue;
          const e = A * cv * cw / (Math.PI * d2) * w.L; dr += e * w.c[0]; dg += e * w.c[1]; db += e * w.c[2]; } }
      for (const L of R.lights) { let lx = L.p[0] - x, ly = L.p[1] - y, lz = L.p[2] - z; const d2 = lx * lx + ly * ly + lz * lz, d = Math.sqrt(d2) || 1; lx /= d; ly /= d; lz /= d;
        let cv = nx * lx + ny * ly + nz * lz; if (L.kind === 'cove') cv = Math.max(cv, 0.25); if (cv <= 0) continue;
        let sh = 1; if (L.kind === 'down') sh = 0.18 + 0.82 * Math.pow(Math.max(0, -ly), 1.5); else if (L.kind === 'up') sh = 0.2 + 0.8 * Math.max(0, ly);
        const e = L.I * cv * sh / (d2 + 0.35); fr += e * L.c[0]; fg += e * L.c[1]; fb += e * L.c[2]; }
      // corners and contact: darker near where walls meet the floor and ceiling, and low down
      const dw = distPoly(R.poly, x, z), lo = y - R.y0, hi = R.y1 - y;
      let ao = 1 - 0.32 * Math.exp(-dw / 0.35) * (Math.exp(-lo / 0.5) + Math.exp(-hi / 0.5));
      ao *= 0.72 + 0.28 * clamp(lo / 0.45, 0, 1);
      if (ny > 0.7 && lo < 0.05) ao *= 1 - 0.18 * Math.exp(-dw / 0.6);
      const ambD = R.ambDay ?? 0.09, ambN = R.ambNight ?? 0.035;
      if (ny < -0.3) { const k = -ny; dr += (R.bounceD || 0) * k; dg += (R.bounceD || 0) * k; db += (R.bounceD || 0) * k; fr += (R.bounceN || 0) * k; fg += (R.bounceN || 0) * k * 0.95; fb += (R.bounceN || 0) * k * 0.85; }
      dr = (dr + ambD) * ao; dg = (dg + ambD) * ao; db = (db + ambD * 1.05) * ao; fr = (fr + ambN) * ao; fg = (fg + ambN) * ao; fb = (fb + ambN) * ao;
    }
    const q = v => Math.min(65535, Math.round(Math.max(0, v) / 4 * 65535));   // Uint16, normalised over 0..4
    day[k * 3] = q(dr); day[k * 3 + 1] = q(dg); day[k * 3 + 2] = q(db); night[k * 3] = q(fr); night[k * 3 + 1] = q(fg); night[k * 3 + 2] = q(fb);
  }
}
export function distPoly(P, x, z) { let best = 1e9; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], ex = b[0] - a[0], ez = b[1] - a[1], L2 = ex * ex + ez * ez || 1; let t = ((x - a[0]) * ex + (z - a[1]) * ez) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t; const d = Math.hypot(x - a[0] - ex * t, z - a[1] - ez * t); if (d < best) best = d; } return best; }

/* finishing a GB into meshes: returns { group, tris, bytes, calls }; a generator, so the bake runs in slices and a frame budget holds.
   The bake is stored as Uint16 (normalised, range 0..4), colours as Uint8 (linear). */
export function* finishGB(gb, lib, rooms, opts = {}) {
  const group = new THREE.Group(); let tris = 0, bytes = 0, calls = 0;
  for (const [key, b] of gb.B) {
    if (!b.i.length) continue;
    const n = b.p.length / 3, pos = new Float32Array(b.p), nor = new Float32Array(b.n);
    const d = MAT[key], plain = d.glass || d.emissive || d.shadow || d.sign;
    let day = null, night = null;
    if (!plain) { day = new Uint16Array(n * 3); night = new Uint16Array(n * 3); for (let k = 0; k < n; k += 2500) { bakeVertices(pos, nor, rooms, { day, night }, k, Math.min(n, k + 2500)); yield; } }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const n8 = new Int8Array(n * 3); for (let k = 0; k < n * 3; k++) n8[k] = Math.round(nor[k] * 127); g.setAttribute('normal', new THREE.BufferAttribute(n8, 3, true));
    const s = lib.scaleOf(key), uv = new Float32Array(b.u); if (s !== 1 && !d.goods && !d.sign) for (let k = 0; k < uv.length; k++) uv[k] /= s;
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const c = new Uint8Array(n * 3); for (let k = 0; k < n * 3; k++) c[k] = Math.min(255, Math.round(Math.max(0, b.c[k]) * 255));
    g.setAttribute('color', new THREE.BufferAttribute(c, 3, true));
    if (!plain) { g.setAttribute('aDay', new THREE.BufferAttribute(day, 3, true)); g.setAttribute('aNight', new THREE.BufferAttribute(night, 3, true)); }
    g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(b.i) : new Uint16Array(b.i), 1));
    g.computeBoundingSphere();
    const mat = key === 'sign' && opts.signMat ? opts.signMat : lib.get(key);
    const m = new THREE.Mesh(g, mat); m.name = 'int:' + key; m.matrixAutoUpdate = false; if (d.glass) m.renderOrder = 3; if (d.shadow) m.renderOrder = 1;
    group.add(m); tris += b.i.length / 3; calls++; for (const a of Object.values(g.attributes)) bytes += a.array.byteLength; bytes += g.index.array.byteLength;
    yield;
  }
  return { group, tris, bytes, calls };
}

/* ------------------------------------------------------------------------------------------------ THE SHELL
   A room: { poly (convex, inner faces), y0 (floor), y1 (ceiling), fin: { floor, floorCol, wall, wallCol, ceil ('plaster' | 'tin' |
   'grid' | 'slab' | 'open'), ceilCol, trim, trimCol, skirt (height), cornice ('crown' | 'cove' | 'step'), wainscot: { key, h, col },
   rail (picture-rail height), casing… }, walls: [ per edge: { open: [{ t0, t1 (metres from the edge's start), y0, y1, d (the pane's
   distance OUT from the inner face; < 0: the pane stands inside the room, a recessed door's vestibule), kind: 'window' | 'door' |
   'glass-door' | 'glass-wall' | 'inner', pane }], solid: false (no wall: open to the next room) }] }.
   Every face is turned to face where it should (facing()), so either winding of the polygon works. */
export function shell(gb, R, out) {
  const P = R.poly, n = P.length, f = R.fin, y0 = R.y0, y1 = R.y1, sgn = polyArea(P) < 0 ? 1 : -1;
  gb.facing(f.floor, P.map(([x, z]) => [x, y0, z]), [0, 1, 0], f.floorCol || WHITE);
  if (f.ceil !== 'open') gb.facing(f.ceil === 'tin' ? 'tin' : f.ceil === 'grid' ? 'grid' : f.ceil === 'slab' ? 'concrete' : 'paint', P.map(([x, z]) => [x, y1, z]), [0, -1, 0], f.ceilCol || [0.93, 0.92, 0.9]);
  for (let i = 0; i < n; i++) {
    const a = P[i], b = P[(i + 1) % n], W = R.walls[i] || { open: [] }; if (W.solid === false) continue;
    const ex = b[0] - a[0], ez = b[1] - a[1], L = Math.hypot(ex, ez), dx = ex / L, dz = ez / L, inx = sgn * dz, inz = -sgn * dx;
    const F = (s, y, w = 0) => [a[0] + dx * s + inx * w, y, a[1] + dz * s + inz * w];
    F.inn = [inx, 0, inz]; F.al = [dx, 0, dz];
    const ops = W.open.filter(o => o.t1 > 0.02 && o.t0 < L - 0.02).map(o => ({ ...o, t0: Math.max(0, o.t0), t1: Math.min(L, o.t1), y0: Math.max(y0, o.y0), y1: Math.min(y1, o.y1) })).filter(o => o.y1 - o.y0 > 0.1);
    wallFace(gb, f.wall, f.wallCol || WHITE, F, L, y0, y1, ops, 0);
    if (f.wainscot) { const h = y0 + f.wainscot.h; wallFace(gb, f.wainscot.key, f.wainscot.col || WHITE, F, L, y0, h, ops.filter(o => o.y0 < h), 0.012);
      runs(L, ops, h - 0.05, (s0, s1) => strip(gb, f.wainscot.capKey || f.trim || 'wood', f.wainscot.capCol || f.trimCol || WHITE, F, s0, s1, h - 0.03, h + 0.03, 0.045)); }
    if (f.skirt) runs(L, ops, y0 + 0.05, (s0, s1) => { strip(gb, f.trim || 'wood', f.trimCol || WHITE, F, s0, s1, y0, y0 + f.skirt, 0.02); strip(gb, f.trim || 'wood', f.trimCol || WHITE, F, s0, s1, y0 + f.skirt - 0.025, y0 + f.skirt, 0.032); });
    if (f.rail) runs(L, ops, f.rail, (s0, s1) => strip(gb, f.trim || 'wood', f.trimCol || WHITE, F, s0, s1, f.rail - 0.03, f.rail + 0.02, 0.03));
    if (f.cornice && f.ceil !== 'open') cornice(gb, f, F, L, y1);
    for (const o of ops) opening(gb, R, F, o, out);
  }
}
function wallFace(gb, key, c, F, L, ya, yb, ops, w) {
  const xs = new Set([0, L]); for (const o of ops) { if (o.t0 > 0 && o.t0 < L) xs.add(+o.t0.toFixed(4)); if (o.t1 > 0 && o.t1 < L) xs.add(+o.t1.toFixed(4)); }
  const X = [...xs].sort((p, q) => p - q);
  for (let k = 0; k + 1 < X.length; k++) { const s0 = X[k], s1 = X[k + 1], sm = (s0 + s1) / 2; if (s1 - s0 < 1e-4) continue;
    const hit = ops.filter(o => sm > o.t0 && sm < o.t1 && o.y1 > ya && o.y0 < yb).sort((p, q) => p.y0 - q.y0); let y = ya;
    const q = (yA, yB) => { if (yB - yA > 1e-4) gb.facing(key, [F(s0, yA, w), F(s1, yA, w), F(s1, yB, w), F(s0, yB, w)], F.inn, c, [[s0, yA], [s1, yA], [s1, yB], [s0, yB]]); };
    for (const o of hit) { q(y, Math.max(y, o.y0)); y = Math.max(y, o.y1); }
    q(y, yb);
  }
}
function runs(L, ops, y, fn) { const cut = ops.filter(o => o.y0 <= y && o.y1 >= y).map(o => [o.t0 - 0.09, o.t1 + 0.09]).sort((p, q) => p[0] - q[0]); let s = 0; for (const [p, q] of cut) { if (p > s + 0.05) fn(s, Math.min(p, L)); s = Math.max(s, q); } if (s < L - 0.05) fn(s, L); }
const neg = v => [-v[0], -v[1], -v[2]];
// a moulding strip d proud of the wall, s0..s1 along it, ya..yb high
export function strip(gb, key, c, F, s0, s1, ya, yb, d) {
  const A = F(s0, ya, 0), B = F(s1, ya, 0), C = F(s1, yb, 0), D = F(s0, yb, 0), A2 = F(s0, ya, d), B2 = F(s1, ya, d), C2 = F(s1, yb, d), D2 = F(s0, yb, d);
  gb.facing(key, [A2, B2, C2, D2], F.inn, c); gb.facing(key, [D2, C2, C, D], [0, 1, 0], c); gb.facing(key, [A, B, B2, A2], [0, -1, 0], c);
  gb.facing(key, [A, A2, D2, D], neg(F.al), c); gb.facing(key, [B2, B, C, C2], F.al, c);
}
function cornice(gb, f, F, L, y1) {
  const k = f.trim || 'paint', c = f.corniceCol || f.ceilCol || [0.93, 0.92, 0.9];
  if (f.cornice === 'cove') { const N = 5, Rr = 0.26; let prev = null;
    for (let j = 0; j <= N; j++) { const a = j / N * Math.PI / 2, w = Rr - Math.cos(a) * Rr, y = y1 - Rr + Math.sin(a) * Rr, cur = [w, y];
      if (prev) { const [w0, h0] = prev, [w1, h1] = cur; const mid = (j - 0.5) / N * Math.PI / 2; gb.facing(k, [F(0, h0, w0), F(L, h0, w0), F(L, h1, w1), F(0, h1, w1)], [F.inn[0] * Math.sin(mid), -Math.cos(mid), F.inn[2] * Math.sin(mid)], c); }
      prev = cur; }
    // the cove's foot: a small fillet against the wall
    strip(gb, k, c, F, 0, L, y1 - Rr - 0.03, y1 - Rr, 0.02); return; }
  const steps = f.cornice === 'step' ? [[0.06, 0.05], [0.11, 0.09], [0.17, 0.13]] : [[0.05, 0.035], [0.1, 0.07], [0.16, 0.11], [0.22, 0.16]];
  let prevH = 0; for (const [h, d] of steps) { strip(gb, k, c, F, 0, L, y1 - h, y1 - prevH, d); prevH = h - 0.004; }
}
// the glass in an opening, leaving the door leaf's own place empty (the door brings its glass): a window or a glass wall's
// side lights, a door's transom
function panes(gb, F, o, w) {
  const q = (a, b, y0, y1) => { if (b - a > 0.02 && y1 - y0 > 0.02) gb.facing('glass', [F(a, y0, w), F(b, y0, w), F(b, y1, w), F(a, y1, w)], F.inn, WHITE); };
  const L = o.leaf || (o.src && o.src.leaf ? null : null);
  if (o.kind === 'window' || o.kind === 'inner' || !L) { if (o.kind !== 'door' && o.kind !== 'glass-door' && o.kind !== 'inner') q(o.t0, o.t1, o.y0, o.y1); return; }
  q(o.t0, L.t0, o.y0, o.y1); q(L.t1, o.t1, o.y0, o.y1); if (o.kind !== 'door') q(L.t0, L.t1, L.y1 + 0.06, o.y1);
}
function opening(gb, R, F, o, out) {
  const f = R.fin, trimK = f.casing || f.trim || 'wood', trimC = f.casingCol || f.trimCol || WHITE, d = o.d ?? WALL_T;
  const s0 = o.t0, s1 = o.t1, ya = o.y0, yb = o.y1, ext = o.kind !== 'inner', up = [0, 1, 0], dn = [0, -1, 0];
  if (d >= 0) {
    if (d > 0.01) {
      const w1 = -d, lk = ext ? (f.lining || f.wall) : (f.trim || 'wood'), lc = ext ? (f.liningCol || f.wallCol || WHITE) : trimC;
      gb.facing(lk, [F(s0, ya, w1), F(s0, ya, 0), F(s0, yb, 0), F(s0, yb, w1)], F.al, lc);
      gb.facing(lk, [F(s1, ya, 0), F(s1, ya, w1), F(s1, yb, w1), F(s1, yb, 0)], neg(F.al), lc);
      gb.facing(lk, [F(s0, yb, 0), F(s1, yb, 0), F(s1, yb, w1), F(s0, yb, w1)], dn, lc);
      if (ya > R.y0 + 0.05) gb.facing(f.sill || trimK, [F(s1, ya, 0), F(s0, ya, 0), F(s0, ya, w1), F(s1, ya, w1)], up, f.sillCol || trimC);
      else gb.facing(f.floor, [F(s1, ya + 0.002, 0), F(s0, ya + 0.002, 0), F(s0, ya + 0.002, w1), F(s1, ya + 0.002, w1)], up, f.floorCol || WHITE);
    }
    if (o.kind === 'window' && ya > R.y0 + 0.3) { strip(gb, f.sill || trimK, f.sillCol || trimC, F, s0 - 0.06, s1 + 0.06, ya - 0.035, ya, 0.05); strip(gb, trimK, trimC, F, s0 - 0.04, s1 + 0.04, ya - 0.12, ya - 0.035, 0.018); }
    if (f.casings !== false && !o.noCasing) { const cw = f.casingW || 0.075, top = Math.min(yb + cw, R.y1 - 0.005), low = o.kind === 'window' && ya > R.y0 + 0.3 ? ya - 0.12 : ya;
      strip(gb, trimK, trimC, F, s0 - cw, s0, low, top, 0.02); strip(gb, trimK, trimC, F, s1, s1 + cw, low, top, 0.02);
      if (yb + 0.02 < R.y1) strip(gb, trimK, trimC, F, s0 - cw - 0.01, s1 + cw + 0.01, yb, top, 0.024); }
    if (ext && o.pane !== false) panes(gb, F, o, -d + 0.004);
  } else {
    // the pane stands inside the room (a recessed shop door): a vestibule round it — two jamb panels, a head, a soffit
    const w1 = -d, k = f.vestibule || f.trim || 'wood', c = f.vestibuleCol || trimC, t = 0.08, top = yb + 0.14;
    for (const [sA, side] of [[s0 - t, -1], [s1, 1]]) {
      gb.facing(k, [F(sA, ya, 0), F(sA, ya, w1), F(sA, top, w1), F(sA, top, 0)], neg(F.al), c); gb.facing(k, [F(sA + t, ya, 0), F(sA + t, ya, w1), F(sA + t, top, w1), F(sA + t, top, 0)], F.al, c);
      gb.facing(k, [F(sA, ya, w1), F(sA + t, ya, w1), F(sA + t, top, w1), F(sA, top, w1)], F.inn, c); void side; }
    gb.facing(k, [F(s0, yb, 0), F(s1, yb, 0), F(s1, yb, w1), F(s0, yb, w1)], dn, c);
    gb.facing(k, [F(s0 - t, top, 0), F(s1 + t, top, 0), F(s1 + t, top, w1), F(s0 - t, top, w1)], up, c);
    gb.facing(k, [F(s0, yb, w1), F(s1, yb, w1), F(s1, top, w1), F(s0, top, w1)], F.inn, c);
    gb.facing(f.floor, [F(s1, ya + 0.003, 0), F(s0, ya + 0.003, 0), F(s0, ya + 0.003, w1), F(s1, ya + 0.003, w1)], up, f.floorCol || WHITE);
    if (o.pane !== false) panes(gb, F, o, w1);
  }
  // daylight: an exterior window or glazed door is an area light for the bake
  if (ext && out && o.kind !== 'door') { const pw = -d; const A = F(s0, ya, pw), B = F(s1, ya, pw), C = F(s0, yb, pw);
    out.windows.push({ o: A, u: [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v: [C[0] - A[0], C[1] - A[1], C[2] - A[2]], n: F.inn, area: (s1 - s0) * (yb - ya), L: 1.3, c: [0.95, 0.98, 1.05] }); }
}


/* ------------------------------------------------------------------------------------------------ DOORS THAT OPEN
   A door is logical: its leaves (one or two) turn about their hinges (or slide, for a lift) by open(t). The leaves are drawn
   INSTANCED: every leaf of the same kind and size in an interior shares one geometry per material, so forty apartment doors
   cost a handful of draw calls. kind: 'glass' (a framed glass leaf with push bars), 'panel' (a four-panel wooden leaf),
   'steel' (a flush painted leaf with a kick plate), 'lift' (a brushed steel panel). */
const LEAF = new Map();
function leafProto(kind, w, H, leafCol, metalCol, knobCol) {
  const key = [kind, w.toFixed(2), H.toFixed(2), JSON.stringify(leafCol), JSON.stringify(metalCol), JSON.stringify(knobCol)].join('|'); let P = LEAF.get(key); if (P) return P;
  const gb = new GB(), t = kind === 'glass' ? 0.05 : 0.045;
  if (kind === 'glass') { const f = 0.075, fc = metalCol || [0.55, 0.42, 0.26];
    gb.box('metal', 0, 0, -t / 2, w, f, t / 2, fc); gb.box('metal', 0, H - f, -t / 2, w, H, t / 2, fc); gb.box('metal', 0, f, -t / 2, f, H - f, t / 2, fc); gb.box('metal', w - f, f, -t / 2, w, H - f, t / 2, fc);
    gb.box('metal', f, 0.12, -t / 2, w - f, 0.3, t / 2, fc); gb.facing('glass', [[f, 0.3, 0], [w - f, 0.3, 0], [w - f, H - f, 0], [f, H - f, 0]], [0, 0, 1], WHITE);
    for (const zz of [-1, 1]) { const z0 = zz > 0 ? t / 2 + 0.045 : -t / 2 - 0.06, z1 = z0 + 0.015; gb.box('metal', w * 0.2, 1.0, z0, w * 0.8, 1.035, z1, [0.85, 0.85, 0.86]); for (const x of [w * 0.22, w * 0.76]) gb.box('metal', x, 1.0, Math.min(zz * t / 2, z0), x + 0.02, 1.035, Math.max(zz * t / 2, z1), [0.85, 0.85, 0.86]); } }
  else if (kind === 'lift') { const c = leafCol || [0.62, 0.63, 0.66]; gb.box('brushed', 0, 0, -0.02, w, H, 0.02, c); for (const zz of [-1, 1]) for (let y = 0.4; y < H - 0.2; y += 0.6) gb.box('plastic', 0.04, y, zz > 0 ? 0.02 : -0.026, w - 0.04, y + 0.02, zz > 0 ? 0.026 : -0.02, c.map(v => v * 0.8)); gb.box('metal', 0, 0, -0.025, 0.015, H, 0.025, [0.25, 0.25, 0.25]); }
  else { const c = leafCol || (kind === 'steel' ? [0.32, 0.36, 0.33] : [0.42, 0.28, 0.17]), key = kind === 'steel' ? 'plastic' : 'woodDk';
    gb.box(key, 0, 0, -t / 2, w, H, t / 2, c, 1);
    if (kind === 'panel') for (const [py0, py1] of [[0.2, H * 0.45], [H * 0.52, H - 0.2]]) for (const [px0, px1] of [[0.12, w / 2 - 0.05], [w / 2 + 0.05, w - 0.12]]) for (const zz of [1, -1]) {
      if (px1 - px0 < 0.08) continue; gb.box(key, px0, py0, zz > 0 ? t / 2 : -t / 2 - 0.012, px1, py1, zz > 0 ? t / 2 + 0.012 : -t / 2, c.map(v => v * 0.82)); }
    if (kind === 'steel') for (const zz of [1, -1]) gb.box('brushed', 0.02, 0.02, zz > 0 ? t / 2 : -t / 2 - 0.004, w - 0.02, 0.3, zz > 0 ? t / 2 + 0.004 : -t / 2, [0.7, 0.7, 0.7]);
    for (const zz of [1, -1]) { gb.push(T(w - 0.09, 1.0, zz * (t / 2 + 0.03))); gb.geo('metal', shape('sphere', 0.03, 10, 6), knobCol || [0.85, 0.65, 0.3]); gb.pop(); } }
  P = gb.freeze(); P.key = key; LEAF.set(key, P); return P;
}
export function makeDoor(lib, spec) {
  const { a, b, y0, y1, inward, kind = 'panel' } = spec;
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L, H = y1 - y0;
  const nLeaves = spec.double ?? (L > 1.35 ? 2 : 1), lw = L / nLeaves, leaves = [];
  for (let k = 0; k < nLeaves; k++) {
    const left = k === 0, P = leafProto(kind, lw - 0.01, H, spec.leafCol ? spec.leafCol.map(v => +v.toFixed(3)) : null, spec.metalCol ? spec.metalCol.map(v => +v.toFixed(3)) : null, null);
    // the hinge at the leaf's outer end; the leaf runs along its local +x; +angle swings its free end towards its local −z
    const base = left ? Math.atan2(-dz, dx) : Math.atan2(dz, -dx), sw = left ? [dz, -dx] : [-dz, dx], iw = inward || [0, 1];
    leaves.push({ P, left, base, sign: sw[0] * iw[0] + sw[1] * iw[1] >= 0 ? 1 : -1, slide: kind === 'lift', w: lw, pos: [left ? a[0] : b[0], y0, left ? a[1] : b[1]], yaw: base, slot: -1, set: null });
  }
  const door = { leaves, open: 0, target: 0, L, a, b, y0, y1, kind, spec, dirty: true,
    set(t) { this.open = t; for (const l of leaves) { if (l.slide) { const k2 = (l.left ? -1 : 1) * t * l.w * 0.95; l.pos[0] = (l.left ? a[0] : b[0]) + dx * k2; l.pos[2] = (l.left ? a[1] : b[1]) + dz * k2; } else l.yaw = l.base + l.sign * t * 1.62; } this.dirty = true; },
    update(dt) { if (this.open === this.target) return false; const s = Math.sign(this.target - this.open) * Math.min(Math.abs(this.target - this.open), dt * (kind === 'lift' ? 1.2 : 1.8)); this.set(this.open + s); return true; } };
  return door;
}
// every leaf of every door, drawn as InstancedMeshes (one per leaf design per material); sync() writes moved leaves
export function doorMeshes(lib, doors) {
  const group = new THREE.Group(); group.name = 'int:doors'; const byP = new Map();
  for (const d of doors) for (const l of d.leaves) { if (!byP.has(l.P.key)) byP.set(l.P.key, { P: l.P, leaves: [] }); byP.get(l.P.key).leaves.push(l); }
  const sets = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), pos = new THREE.Vector3();
  let calls = 0, bytes = 0;
  for (const { P, leaves } of byP.values()) {
    const meshes = [];
    for (const [key, b] of P.B) {
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(b.p, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(b.n, 3));
      const uv = new Float32Array(b.u), s = lib.scaleOf(key); if (s !== 1) for (let i = 0; i < uv.length; i++) uv[i] /= s; geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setAttribute('color', new THREE.BufferAttribute(b.c, 3));
      const nv = b.p.length / 3; geo.setAttribute('aDay', new THREE.BufferAttribute(new Float32Array(nv * 3).fill(0.05), 3)); geo.setAttribute('aNight', new THREE.BufferAttribute(new Float32Array(nv * 3).fill(0.04), 3));
      geo.setIndex(new THREE.BufferAttribute(b.i, 1));
      const im = new THREE.InstancedMesh(geo, lib.get(key), leaves.length); im.frustumCulled = false; if (key === 'glass') im.renderOrder = 3; group.add(im); meshes.push(im); calls++;
      for (const a of Object.values(geo.attributes)) bytes += a.array.byteLength; bytes += b.i.byteLength + leaves.length * 64;
    }
    sets.push({ meshes, leaves });
  }
  const sync = (force) => { for (const S of sets) { let any = force; for (let i = 0; i < S.leaves.length; i++) { const l = S.leaves[i]; if (!force && !l.owner.dirty) continue; any = true; e.set(0, l.yaw, 0); q.setFromEuler(e); pos.set(l.pos[0], l.pos[1], l.pos[2]); m.compose(pos, q, one); for (const im of S.meshes) im.setMatrixAt(i, m); }
    if (any) for (const im of S.meshes) { im.instanceMatrix.needsUpdate = true; } } for (const d of doors) d.dirty = false; };
  for (const d of doors) for (const l of d.leaves) l.owner = d;
  sync(true);
  return { group, sync, calls, bytes, dispose() { group.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.dispose && o.dispose(); } }); group.removeFromParent(); } };
}
