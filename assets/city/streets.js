// THE CITY'S STREETS AND LANDSCAPE (the ground kit). Everything on the ground that is not a building or a car, built from the
// outline map (assets/city/city-map.json) for any rectangle of the world:
//
//   import * as STREETS from './assets/city/streets.js';
//   await STREETS.ready;                                    // the ground textures (it works before, with flat greys)
//   const chunk = STREETS.buildGround(map, { x0, z0, x1, z1 }, seed, lod);
//   scene.add(chunk.group);  …  chunk.dispose();
//   STREETS.U.uTime.value += dt; STREETS.setNight(0…1);    // wind, water, lamps
//
// buildGround returns { group, lots (empty building lots' outlines), signals (traffic.js's hook), stats, dispose, debug }.
// A chunk owns what lies in it: a road's stretch by its middle, a junction by its centre, a piece of furniture by where it
// stands; the terrain and water exactly to the rectangle — so chunks tile with no gaps and nothing drawn twice. Same map,
// region, seed and lod → the same geometry, byte for byte. Never builds inside the existing street (THE STREET in
// midtown.html builds Broadway from u -130 to 320 and its two rows of fronts; the theatre superblock is the page's too).
// The contract, the catalogue, the measured costs and the weak points: docs/city-streets.md.
import * as THREE from 'three';
import { prepare, LEVEL, CLASSES, hash2, hashStr, rng, pip, smooth, polyArea, geo } from './streets/net.js';
import { U, GB, T, materials, foliageAtlas, decalAtlas, decalRect, geometryOf, pieceList, pieceInfo, nameAtlas, SIGNAL_LENS_Y, cyl, rbox, box, lathe, sweep, tube, sph } from './streets/kit.js';
export { prepare, LEVEL, CLASSES, U, pieceList, geometryOf, pieceInfo };

const clamp = THREE.MathUtils.clamp;
const BASE = new URL('./streets/', import.meta.url).href;
const ASSET = new URL('./', import.meta.url).href;

// ---------------------------------------------------------------- THE GROUND'S TEXTURES: one array texture, a layer each
// Poly Haven CC0 (assets/city/CREDITS.md), shrunk to 512 px; the paint layer is drawn here.
export const LAYERS = [
  { id: 'asphalt', file: 'asphalt_02.jpg', scale: 3.0, rough: 0.92, bump: 0.9, sat: 0.4 },
  { id: 'flags', file: 'concrete_pavement.jpg', scale: 1.8, rough: 0.85, bump: 1.0, sat: 0.25 },
  { id: 'granite', file: 'granite_tile.jpg', scale: 2.3, rough: 0.6, bump: 0.5, sat: 0.5 },
  { id: 'pavers', file: 'herringbone_pavement.jpg', scale: 2.0, rough: 0.8, bump: 1.2 },
  { id: 'grass', file: 'leafy_grass.jpg', scale: 3.2, rough: 0.95, bump: 0.8 },
  { id: 'sand', file: 'coast_sand_01.jpg', scale: 5.0, rough: 0.95, bump: 0.8 },
  { id: 'mud', file: 'brown_mud.jpg', scale: 2.6, rough: 0.7, bump: 0.8 },
  { id: 'gravel', file: 'tarred_gravel.jpg', scale: 2.2, rough: 0.9, bump: 0.9, sat: 0.5 },
  { id: 'paint', file: null, scale: 1.2, rough: 0.6, bump: 0.2 },
];
export const LY = Object.fromEntries(LAYERS.map((l, i) => [l.id, i]));
const TS = 512;
let ARR = null;
function textureArray() {
  if (ARR) return ARR;
  const data = new Uint8Array(TS * TS * 4 * LAYERS.length), r = rng(5);
  // placeholders until the photos load: flat tones with a little grain
  const base = [[70, 70, 72], [168, 163, 154], [150, 148, 142], [160, 140, 120], [86, 116, 60], [214, 200, 170], [110, 92, 70], [80, 78, 74], [235, 235, 230]];
  for (let l = 0; l < LAYERS.length; l++) for (let i = 0; i < TS * TS; i++) { const k = (l * TS * TS + i) * 4, n = (r() - 0.5) * 18; data[k] = base[l][0] + n; data[k + 1] = base[l][1] + n; data[k + 2] = base[l][2] + n; data[k + 3] = 255; }
  const tex = new THREE.DataArrayTexture(data, TS, TS, LAYERS.length);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace; tex.needsUpdate = true;
  ARR = { tex, data };
  return ARR;
}
async function loadLayers() {
  const A = textureArray(), cv = document.createElement('canvas'); cv.width = cv.height = TS; const x = cv.getContext('2d', { willReadFrequently: true });
  await Promise.all(LAYERS.map(async (L, l) => {
    if (!L.file) {   // paint: white with wear
      const r = rng(77); x.fillStyle = '#f2f2ee'; x.fillRect(0, 0, TS, TS);
      for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(90,90,90,${0.04 + r() * 0.12})`; x.beginPath(); x.arc(r() * TS, r() * TS, 1 + r() * 5, 0, 7); x.fill(); }
    } else {
      const img = new Image(); img.src = BASE + L.file; await img.decode(); x.drawImage(img, 0, 0, TS, TS);
    }
    const px = x.getImageData(0, 0, TS, TS).data;
    if (L.sat !== undefined) for (let i = 0; i < px.length; i += 4) { const g = px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11; px[i] = g + (px[i] - g) * L.sat; px[i + 1] = g + (px[i + 1] - g) * L.sat; px[i + 2] = g + (px[i + 2] - g) * L.sat; }
    A.data.set(px, l * TS * TS * 4);
  }));
  A.tex.needsUpdate = true;
  return true;
}
export const ready = (typeof document !== 'undefined') ? Promise.all([loadLayers().catch(e => { console.warn('streets: ground textures not loaded —', e); return false; }), foliageAtlas().ready]).then(r => r.every(Boolean)) : Promise.resolve(false);

const SURF_GLSL = `
float sN_h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float sN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(sN_h(i), sN_h(i+vec2(1,0)), f.x), mix(sN_h(i+vec2(0,1)), sN_h(i+vec2(1,1)), f.x), f.y); }
vec3 sPerturb(vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection) {
  vec3 vSigmaX = dFdx(surf_pos), vSigmaY = dFdy(surf_pos), vN = surf_norm, R1 = cross(vSigmaY, vN), R2 = cross(vN, vSigmaX);
  float fDet = dot(vSigmaX, R1) * faceDirection; vec3 vGrad = sign(fDet) * (dHdxy.x * R1 + dHdxy.y * R2);
  return normalize(abs(fDet) * surf_norm - vGrad);
}`;
const SURF_MATS = new Map();
function surfaceMaterial(kind = 'ground') {
  if (SURF_MATS.has(kind)) return SURF_MATS.get(kind);
  const A = textureArray();
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
  if (kind === 'terrain') { m.polygonOffset = true; m.polygonOffsetFactor = 2; m.polygonOffsetUnits = 4; }
  if (kind === 'paint') { m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -4; }
  m.onBeforeCompile = sh => {
    sh.uniforms.uArr = { value: A.tex };
    sh.uniforms.uScale = { value: LAYERS.map(l => l.scale) };
    sh.uniforms.uRough = { value: LAYERS.map(l => l.rough) };
    sh.uniforms.uBump = { value: LAYERS.map(l => l.bump) };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aLay; attribute vec2 aUVm; varying vec3 vLay; varying vec2 vUVm; varying vec3 vWPs;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLay = aLay; vUVm = aUVm;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWPs = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
precision highp sampler2DArray;
uniform sampler2DArray uArr; uniform float uScale[${LAYERS.length}]; uniform float uRough[${LAYERS.length}]; uniform float uBump[${LAYERS.length}];
varying vec3 vLay; varying vec2 vUVm; varying vec3 vWPs; ${SURF_GLSL}
vec3 sLayer(float l, vec2 uvm) {
  int li = int(l + 0.5); float sc = uScale[li];
  vec3 a = texture(uArr, vec3(uvm / sc, l)).rgb;
  vec2 r = mat2(0.8, -0.6, 0.6, 0.8) * uvm / (sc * 3.7) + 0.37;   // a second, rotated and larger sample breaks the tiling
  vec3 b = texture(uArr, vec3(r, l)).rgb;
  return mix(a, b, 0.35);
}`)
      .replace('#include <map_fragment>', `
float sLa = vLay.x, sLb = vLay.y, sBl = clamp(vLay.z, 0.0, 1.0);
vec3 sCol = sLayer(sLa, vUVm);
if (sBl > 0.004) sCol = mix(sCol, sLayer(sLb, vUVm), sBl);
float sMac = sN(vWPs.xz * 0.045) * 0.6 + sN(vWPs.xz * 0.17) * 0.4;
sCol *= 0.86 + 0.28 * sMac;
float sBig = sN(vWPs.xz * 0.011) * 0.65 + sN(vWPs.xz * 0.043 + 7.1) * 0.35;
if (abs(sLa - 4.0) < 0.5) sCol *= mix(vec3(1.1, 1.03, 0.78), vec3(0.82, 1.02, 0.86), smoothstep(0.25, 0.75, sBig));   // lawns: dry patches and lush ones
else if (abs(sLa - 0.0) < 0.5) sCol *= 0.9 + 0.2 * sBig + 0.06 * sN(vWPs.xz * 0.6);                                       // asphalt: old and new stretches
else sCol *= 0.92 + 0.16 * sBig;
float sH = dot(sCol, vec3(0.3, 0.59, 0.11));
diffuseColor.rgb *= sCol * 1.6;`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = mix(uRough[int(sLa + 0.5)], uRough[int(sLb + 0.5)], sBl) * (0.9 + 0.2 * sMac);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
normal = sPerturb(-vViewPosition, normal, vec2(dFdx(sH), dFdy(sH)) * mix(uBump[int(sLa + 0.5)], uBump[int(sLb + 0.5)], sBl) * 0.6 * clamp(1.0 - length(vViewPosition) / 45.0, 0.0, 1.0) * clamp(length(vViewPosition) / 7.0, 0.12, 1.0) * pow(abs(dot(normalize(vNormal), normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz))), 4.0), faceDirection);`);
  };
  m.customProgramCacheKey = () => 'city-surface-' + kind;
  SURF_MATS.set(kind, m);
  return m;
}

// ---------------------------------------------------------------- THE WATER
let WATER_MAT = null;
function waterMaterial() {
  if (WATER_MAT) return WATER_MAT;
  const N = 256, d = new Uint8Array(N * N * 4), waves = [];
  const r = rng(31); for (let i = 0; i < 24; i++) { const a = r() * Math.PI * 2, f = 1 + Math.floor(r() * 9); waves.push([Math.round(Math.cos(a) * f), Math.round(Math.sin(a) * f), r() * 6.28, 1 / (1 + f * 0.6)]); }
  const h = (x, y) => waves.reduce((s, [kx, ky, p, A]) => s + A * Math.sin((kx * x + ky * y) * Math.PI * 2 / N + p), 0);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const dx = h(x + 1, y) - h(x - 1, y), dy = h(x, y + 1) - h(x, y - 1), k = (y * N + x) * 4; d[k] = clamp(128 + dx * 160, 0, 255); d[k + 1] = clamp(128 + dy * 160, 0, 255); d[k + 2] = 255; d[k + 3] = 255; }
  const nt = new THREE.DataTexture(d, N, N); nt.wrapS = nt.wrapT = THREE.RepeatWrapping; nt.magFilter = THREE.LinearFilter; nt.minFilter = THREE.LinearMipmapLinearFilter; nt.generateMipmaps = true; nt.needsUpdate = true;
  WATER_MAT = new THREE.ShaderMaterial({
    fog: true, polygonOffset: true, polygonOffsetFactor: 4, polygonOffsetUnits: 8,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uNormal: { value: null } }]),
    vertexShader: `attribute float aDepth; varying float vDepth; varying vec3 vWP;
#include <fog_pars_vertex>
void main() { vDepth = aDepth; vec4 wp = modelMatrix * vec4(position, 1.0); vWP = wp.xyz; vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`,
    fragmentShader: `uniform sampler2D uNormal; uniform float uTime; uniform float uNight; uniform vec3 uSunDir; uniform vec3 uSky; uniform vec3 uHorizon; varying float vDepth; varying vec3 vWP;
#include <fog_pars_fragment>
void main() {
  vec2 a = texture2D(uNormal, vWP.xz / 23.0 + vec2(uTime * 0.012, uTime * 0.007)).xy * 2.0 - 1.0;
  vec2 b = texture2D(uNormal, vWP.xz / 8.3 + vec2(-uTime * 0.019, uTime * 0.013)).xy * 2.0 - 1.0;
  vec2 c = texture2D(uNormal, vWP.xz / 97.0 + vec2(uTime * 0.004, -uTime * 0.006)).xy * 2.0 - 1.0;
  float dist = length(cameraPosition - vWP);
  float calm = clamp(dist / 900.0, 0.0, 0.8);
  vec2 g = (a * 0.55 + b * 0.35 + c * 0.6) * (1.0 - calm);
  vec3 N = normalize(vec3(g.x, 3.2, g.y));
  vec3 V = normalize(cameraPosition - vWP);
  float fres = 0.02 + 0.98 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
  vec3 R = reflect(-V, N);
  vec3 sky = mix(uHorizon, uSky, clamp(R.y * 1.6, 0.0, 1.0));
  float dT = clamp(vDepth / 3.5, 0.0, 1.0);
  vec3 shallow = mix(vec3(0.10, 0.36, 0.34), vec3(0.32, 0.46, 0.38), clamp(0.6 - vDepth, 0.0, 1.0));
  vec3 deep = vec3(0.020, 0.085, 0.115);
  vec3 body = mix(shallow, deep, dT) * (1.0 - 0.88 * uNight);
  vec3 col = mix(body, sky, fres * 0.85);
  float sunUp = clamp(uSunDir.y * 4.0, 0.0, 1.0);
  col += pow(max(dot(R, uSunDir), 0.0), 380.0) * 5.0 * vec3(1.0, 0.95, 0.85) * sunUp * (1.0 - uNight);
  col += pow(max(dot(R, normalize(vec3(-0.3, 0.5, -0.8))), 0.0), 200.0) * 0.6 * vec3(0.7, 0.75, 0.9) * uNight;
  col += vec3(1.0, 0.72, 0.38) * uNight * 0.05 * pow(max(b.x * a.y + 0.2, 0.0), 2.0);   // the city's lights broken on the ripples
  float foam = smoothstep(0.22, 0.0, vDepth) * (0.55 + 0.45 * sin(vDepth * 40.0 - uTime * 1.7 + a.x * 4.0));
  col = mix(col, vec3(0.92, 0.94, 0.92) * (1.0 - 0.8 * uNight), clamp(foam, 0.0, 1.0) * 0.55);
  gl_FragColor = vec4(col, 1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}`,
  });
  WATER_MAT.uniforms.uNormal.value = nt;
  for (const k of ['uTime', 'uNight', 'uSunDir', 'uSky', 'uHorizon']) WATER_MAT.uniforms[k] = U[k];
  return WATER_MAT;
}

export function setNight(v) {
  U.uNight.value = v; const M = materials();
  M.glow.opacity = 0.05 + 0.95 * v;
}
export function update(dt) { U.uTime.value += dt; }

// ---------------------------------------------------------------- accumulators
class Surf {   // the ground's surfaces: position, normal, uv in metres, tint, layers (a, b, blend)
  constructor() { this.p = []; this.n = []; this.uv = []; this.c = []; this.l = []; }
  v(x, y, z, nx, ny, nz, u, w, col, la, lb = la, bl = 0) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.uv.push(u, w); this.c.push(col[0], col[1], col[2]); this.l.push(la, lb, bl); }
  // a triangle (each vertex [x, y, z]); uv from world xz unless given; the normal from the winding, turned up if want > 0
  tri(a, b, c, col, la, uvs, lb, bls, up = true) {
    let ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (up && ny < 0) { [b, c] = [c, b]; if (uvs) uvs = [uvs[0], uvs[2], uvs[1]]; if (bls) bls = [bls[0], bls[2], bls[1]]; nx = -nx; ny = -ny; nz = -nz; }
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const P = [a, b, c];
    for (let i = 0; i < 3; i++) { const q = P[i], uv = uvs ? uvs[i] : [q[0], q[2]]; this.v(q[0], q[1], q[2], nx, ny, nz, uv[0], uv[1], col, la, lb ?? la, bls ? bls[i] : 0); }
  }
  quad(a, b, c, d, col, la, uvs, up = true) { if (uvs) { this.tri(a, b, c, col, la, [uvs[0], uvs[1], uvs[2]], null, null, up); this.tri(a, c, d, col, la, [uvs[0], uvs[2], uvs[3]], null, null, up); } else { this.tri(a, b, c, col, la, null, null, null, up); this.tri(a, c, d, col, la, null, null, null, up); } }
  // a vertical-ish face (no turning up): a b c d in order, its outward normal given
  wall(a, b, c, d, col, la, out) {
    for (const [p, q, r] of [[a, b, c], [a, c, d]]) {
      let ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = r[0] - p[0], vy = r[1] - p[1], vz = r[2] - p[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; let Q = q, R = r;
      if (nx * out[0] + ny * out[1] + nz * out[2] < 0) { Q = r; R = q; nx = -nx; ny = -ny; nz = -nz; }
      const l = Math.hypot(nx, ny, nz) || 1;
      for (const s of [p, Q, R]) this.v(s[0], s[1], s[2], nx / l, ny / l, nz / l, (s[0] + s[2]) * 0.7, s[1] * 1.0, col, la);
    }
  }
  get tris() { return this.p.length / 9; }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('aUVm', new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aLay', new THREE.Float32BufferAttribute(this.l, 3));
    g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}
// instances: piece id → [{ m: Matrix4, c?: Color }]
class Inst {
  constructor() { this.m = new Map(); this.items = []; }
  add(id, x, y, z, ry = 0, s = 1, tint = null, fam = null, extra = null) {
    if (this.lod >= 2) { if (FAR_SKIP.has(id)) return T(x, y, z); if (pieceInfo(id + '@far')) id = id + '@far'; }
    let L = this.m.get(id); if (!L) this.m.set(id, L = []);
    const mat = T(x, y, z, ry, 0, 0, s, s, s); L.push({ m: mat, c: tint });
    this.items.push({ id, x, y, z, ry, fam: fam || (pieceInfo(id) || {}).family, ...extra });
    return mat;
  }
  addM(id, mat, tint = null, x = 0, z = 0, fam = null) { let L = this.m.get(id); if (!L) this.m.set(id, L = []); L.push({ m: mat, c: tint }); this.items.push({ id, x, z, fam: fam || (pieceInfo(id) || {}).family }); }
}

// (lod 2: the small things are left out, lights and signals use their far level)
const FAR_SKIP = new Set(['seawall-ladder', 'railing-promenade', 'bollard-lit', 'tree-pit', 'newsbox-row', 'parking-meter', 'hydrant-nyc', 'hydrant-fl', 'mailbox-usps', 'mailbox-post', 'bin-nyc', 'bin-fl', 'bollard', 'bollard-concrete', 'name-sign', 'stop-sign', 'bus-stop-sign', 'link-kiosk', 'dock-pile', 'beach-umbrella', 'picnic-table', 'flower-bed', 'sea-oats', 'palmetto']);
const RGB = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const TINT = { asphalt: RGB(0x8c8c8c), asphaltNYC: RGB(0x808082), flags: RGB(0xa3a39f), concrete: RGB(0xbab8b2), granite: RGB(0x8e8e8c), pavers: RGB(0xc2b2a4), grass: RGB(0x7f9a5e), sand: RGB(0xc2b8a2), mud: RGB(0x8a8478), gravel: RGB(0xc0bab0), white: RGB(0xe8e8e2), yellow: RGB(0xd8b23a), tactile: RGB(0xd8b23a), lot: RGB(0x8e8a84), clay: RGB(0xb06a48), gutter: RGB(0xc4c0b8), plaza: RGB(0xb6aaa0) };

// ================================================================ THE BUILD
export function buildGround(map, region, seed = 1, lod = 0, opts = {}) {
  const t0 = performance.now(), NET = prepare(map), M = materials();
  const R = { x0: region.x0, z0: region.z0, x1: region.x1, z1: region.z1 };
  const own = (x, z) => x >= R.x0 && x < R.x1 && z >= R.z0 && z < R.z1;
  const near = (x, z, m) => x >= R.x0 - m && x < R.x1 + m && z >= R.z0 - m && z < R.z1 + m;
  const S = new Surf(), MK = new Surf(), I = new Inst(), ST = new GB(), W = NET.water; I.lod = lod;
  const H = (a, b, c = 0) => hash2(a + seed * 7919, b, c);
  const dbg = { carriage: [], kerbs: [], walks: [], bridges: [], decks: [], jmarks: {}, laneLines: {} };
  const lights = [];   // lamp heads: { x, y, z, col, r } — the glows
  const signals = [];
  const furnitureOK = [];   // [x, z, id] placed beside a road: the checks look at them
  const ROADS = new Set();
  NET.roadSegs.inBox(R.x0 - 60, R.z0 - 60, R.x1 + 60, R.z1 + 60, s => ROADS.add(s.road));
  const nameRect = (NET._names ||= (() => { const names = [...new Set(NET.roads.map(r => r.name).filter(Boolean))].sort(); return nameAtlas(names); })());
  const P3 = (x, y, z) => [x, y, z];
  const treeId = sp => lod === 0 ? sp : `${sp}@${lod}`;
  const tint = (a, b) => { const h = H(a, Math.round(b * 10), 77); return new THREE.Color().setRGB(0.88 + h * 0.2, 0.9 + H(a, b, 78) * 0.16, 0.86 + H(a, b, 79) * 0.18); };
  const BL = [], LENS = [], DC = [];
  const decal = (kind, x, y, z, ry, sx, sz) => { if (lod < 2 && own(x, z)) DC.push({ kind, x, y, z, ry, sx, sz }); };

  // ---------------------------------------------------------------- roads
  // the stations of a piece (deterministic: from the piece's own ends)
  const stationsOf = (r, s0, s1) => r.L.stations(s0, s1, r.cls === 'local' ? 6 : 4);
  const at = (r, s, o) => { const p = r.L.at(s); return [p.x + p.nx * o, p.z + p.nz * o]; };
  const free = (a, b, blocked) => { let out = [[a, b]]; for (const [p, q] of blocked) out = out.flatMap(([x, y]) => (q <= x || p >= y) ? [[x, y]] : [[x, p], [q, y]].filter(([u, v]) => v - u > 0.05)); return out; };

  for (const r of ROADS) {
    const C = r.C, hr = r.hr, hw = r.hw, e = r.elev, fl = C.set === 'fl', nyc = !fl;
    const lotsHere = r.local || r.cls === 'arterial' || r.cls === 'main' ? NET.lotsOf(r) : null;
    for (const pc of r.pieces) {
      const st = stationsOf(r, pc.s0, pc.s1);
      const endJ0 = !!pc.j0, endJ1 = !!pc.j1;
      // the median (arterials): raised between the ends' turn lanes
      let med = null;
      if (C.median > 0 && C.medianKind !== 'barrier') { const a = pc.s0 + (endJ0 ? 34 : 0), b = pc.s1 - (endJ1 ? 34 : 0); if (b - a > 25) med = [a, b]; }
      const mh = C.median / 2;
      // aprons on each side (the lots' driveways)
      const aprons = { 1: [], [-1]: [] };
      for (const a of lotsHere ? NET.apronsOf(r) : r.aprons || []) if (a.s > pc.s0 + 4 && a.s < pc.s1 - 4) aprons[a.side].push(a);   // (not a claimed lot's: v1.2)
      // kerb ramps where a crossing meets the kerb (both sides, both ends that have a junction)
      const ramps = { 1: [], [-1]: [] };
      if (!C.noWalk) for (const [J, s0, dirIn, arm] of [[pc.j0, pc.s0, 1, pc.a0], [pc.j1, pc.s1, -1, pc.a1]]) {
        if (!J || !arm || arm.through || J.bowtie) continue;
        if (Math.max(arm.wcL || 0, arm.wcR || 0) > arm.cut + 0.7) continue;   // (acute corners: the crossing meets the corner's walk)
        const cw = J.nyc ? 4.2 : 3.6, s = s0 + dirIn * (0.6 + cw / 2);
        for (const side of [1, -1]) ramps[side].push({ s, w: cw - 0.6, ramp: true });
      }
      const blockedSide = side => [...aprons[side].map(a => [a.s - a.w / 2 - 0.8, a.s + a.w / 2 + 0.8]), ...ramps[side].map(a => [a.s - a.w / 2 - 0.8, a.s + a.w / 2 + 0.8]), ...r.walkBlocks.filter(b => b.side === side).map(b => [b.s0, b.s1])];
      // cul-de-sac ends
      const bulb0 = !endJ0 && pc.s0 < 0.5 && r.ends[0] === 'cul-de-sac', bulb1 = !endJ1 && pc.s1 > r.L.len - 0.5 && r.ends[1] === 'cul-de-sac';
      const RB = 11.5;
      const sA = bulb0 ? pc.s0 + RB : pc.s0, sB = bulb1 ? pc.s1 - RB : pc.s1;   // the bulbs are centred RB in from the end
      const aE = Math.sqrt(RB * RB - hr * hr);
      const lo = bulb0 ? sA + aE : pc.s0, hi = bulb1 ? sB - aE : pc.s1, stn = (bulb0 || bulb1) ? stationsOf(r, Math.max(pc.s0, lo), Math.min(pc.s1, hi)) : st;
      for (let i = 0; i + 1 < stn.length; i++) {
        const sa = stn[i], sb = stn[i + 1], sm = (sa + sb) / 2, pm = r.L.at(sm);
        if (!own(pm.x, pm.z)) continue;
        const ea = e(sa), eb = e(sb), raised = r.raised(sm) || r.raised(sa) || r.raised(sb);
        const wet = W.isWater(pm.x, pm.z), onBridge = r.bridges.find(b => sm >= b.s0 - 0.5 && sm <= b.s1 + 0.5);
        const pa = r.L.at(sa), pb = r.L.at(sb);
        const PT = (p, o, y) => [p.x + p.nx * o, y, p.z + p.nz * o];
        // the carriageway bands (with the median, two)
        const bands = med && sm > med[0] && sm < med[1] ? [[-hr, -mh], [mh, hr]] : [[-hr, hr]];
        for (const [o0, o1] of bands) {
          // FL: a concrete gutter pan at the kerb
          const g0 = fl && !C.noWalk && o0 === -hr ? -hr + 0.45 : o0, g1 = fl && !C.noWalk && o1 === hr ? hr - 0.45 : o1;
          S.quad(PT(pa, g0, ea), PT(pb, g0, eb), PT(pb, g1, eb), PT(pa, g1, ea), nyc ? TINT.asphaltNYC : TINT.asphalt, LY.asphalt, [[sa, g0], [sb, g0], [sb, g1], [sa, g1]]);
          dbg.carriage.push(Object.assign([PT(pa, o0, ea), PT(pb, o0, eb), PT(pb, o1, eb)], { src: r.id }), Object.assign([PT(pa, o0, ea), PT(pb, o1, eb), PT(pa, o1, ea)], { src: r.id }));
          if (g0 !== o0) S.quad(PT(pa, o0, ea + 0.01), PT(pb, o0, eb + 0.01), PT(pb, g0, eb), PT(pa, g0, ea), TINT.gutter, LY.flags, [[sa, o0], [sb, o0], [sb, g0], [sa, g0]]);
          if (g1 !== o1) S.quad(PT(pa, g1, ea), PT(pb, g1, eb), PT(pb, o1, eb + 0.01), PT(pa, o1, ea + 0.01), TINT.gutter, LY.flags, [[sa, g1], [sb, g1], [sb, o1], [sa, o1]]);
        }
        // the median: kerbs and grass
        if (bands.length === 2) {
          for (const s of [1, -1]) kerbFace(S, PT(pa, s * mh, ea), PT(pb, s * mh, eb), s > 0 ? [pa.nx, 0, pa.nz] : [-pa.nx, 0, -pa.nz], ea, eb, fl, dbg);
          S.quad(PT(pa, -mh + 0.3, ea + 0.15), PT(pb, -mh + 0.3, eb + 0.15), PT(pb, mh - 0.3, eb + 0.15), PT(pa, mh - 0.3, ea + 0.15), TINT.grass, LY.grass, [[sa, -mh], [sb, -mh], [sb, mh], [sa, mh]]);
          for (const s of [1, -1]) S.quad(PT(pa, s * mh, ea + 0.15), PT(pb, s * mh, eb + 0.15), PT(pb, s * (mh - 0.3), eb + 0.15), PT(pa, s * (mh - 0.3), ea + 0.15), TINT.concrete, LY.flags, [[sa, s * mh], [sb, s * mh], [sb, s * (mh - 0.3)], [sa, s * (mh - 0.3)]]);
        }
        // the sides: kerb, kerb top, verge, walk (outside the aprons), the outer edge
        if (!C.noWalk) for (const side of [1, -1]) {
          const parts = free(sa, sb, blockedSide(side));
          for (const [a, b] of parts) {
            const qa = r.L.at(a), qb = r.L.at(b), ya = e(a), yb = e(b), out = [qa.nx * side, 0, qa.nz * side];
            kerbFace(S, PT(qa, side * hr, ya), PT(qb, side * hr, yb), out, ya, yb, fl, dbg);
            const bandsW = walkBands(C);
            for (const [w0, w1, ly, tint] of bandsW) S.quad(PT(qa, side * w0, ya + 0.15), PT(qb, side * w0, yb + 0.15), PT(qb, side * w1, yb + 0.15), PT(qa, side * w1, ya + 0.15), tint, ly, [[a, side * w0], [b, side * w0], [b, side * w1], [a, side * w1]]);
            dbg.walks.push([PT(qa, side * hr, ya + 0.15), PT(qb, side * hw, yb + 0.15)]);
            // the outer edge: down to the ground (a 0.16 m step, bevelled for lawns) unless raised (walls and decks do it)
            if (!raised) {
              if (fl) S.quad(PT(qa, side * hw, ya + 0.15), PT(qb, side * hw, yb + 0.15), PT(qb, side * (hw + 0.45), LEVEL.ground), PT(qa, side * (hw + 0.45), LEVEL.ground), TINT.grass, LY.grass, [[a, 0], [b, 0], [b, 0.45], [a, 0.45]]);
              else S.wall(PT(qa, side * hw, ya + 0.15), PT(qb, side * hw, yb + 0.15), PT(qb, side * hw, LEVEL.ground), PT(qa, side * hw, LEVEL.ground), TINT.flags, LY.flags, out);
            }
          }
        } else if (!raised) {
          // expressway and ramps at grade: shoulders' edge straight onto the verge
          for (const side of [1, -1]) S.wall(PT(pa, side * hr, ea), PT(pb, side * hr, eb), PT(pb, side * hr, LEVEL.ground - 0.05), PT(pa, side * hr, LEVEL.ground - 0.05), TINT.asphalt, LY.asphalt, [pa.nx * side, 0, pa.nz * side]);
        }
        // raised: decks over water, walls over land
        if (raised || wet) structureSpan(r, sa, sb, ea, eb, wet, onBridge);
      }
      // aprons (driveways): concrete from the road to the walk, flared
      if (!C.noWalk) for (const side of [1, -1]) for (const a of [...aprons[side], ...ramps[side]]) {
        const pm = r.L.at(a.s); if (!own(pm.x, pm.z)) continue;
        apron(r, a, side);
      }
      // cul-de-sacs
      if (bulb0) bulb(r, sA, -1); if (bulb1) bulb(r, sB, 1);
      // a street stopped at a square's edge: a kerb across its end
      for (const [flag, s, dir] of [[pc.plazaStart, pc.s0, -1], [pc.plazaEnd, pc.s1, 1]]) if (flag) { const p = r.L.at(s); if (own(p.x, p.z)) { const y = e(s); kerbFace(S, [p.x - p.nx * hr, y, p.z - p.nz * hr], [p.x + p.nx * hr, y, p.z + p.nz * hr], [p.dx * dir, 0, p.dz * dir], y, y, fl, dbg); S.quad([p.x - p.nx * hw, y + 0.15, p.z - p.nz * hw], [p.x + p.nx * hw, y + 0.15, p.z + p.nz * hw], [p.x + p.nx * hw + p.dx * dir * 0.5, y + 0.15, p.z + p.nz * hw + p.dz * dir * 0.5], [p.x - p.nx * hw + p.dx * dir * 0.5, y + 0.15, p.z - p.nz * hw + p.dz * dir * 0.5], nyc ? TINT.flags : TINT.concrete, LY.flags); } }
      // markings
      markings(r, pc, med, stn);
      // furniture, lamps, trees along the piece
      furnish(r, pc, med, aprons, lotsHere);
      // expressway / causeway barriers
      if (C.medianKind === 'barrier' || C.noWalk) barriers(r, pc, stn);
    }
  }

  function walkBands(C) {
    const hr = C.hr, hw = C.hw;
    if (C.set === 'nyc') return [[hr, hr + 0.3, LY.flags, TINT.granite], [hr + 0.3, hw, LY.flags, TINT.flags]];
    if (C.id === 'causeway') return [[hr, hr + 0.3, LY.flags, TINT.concrete], [hr + 0.3, hw, LY.flags, TINT.concrete]];
    const v = C.verge || 0;
    return [[hr, hr + 0.3, LY.flags, TINT.concrete], ...(v ? [[hr + 0.3, hr + 0.3 + v, LY.grass, TINT.grass]] : []), [hr + 0.3 + v, hw, LY.flags, TINT.concrete]];
  }
  // a kerb's face: from the road (y) up to the walk (y + 0.15), its arris rounded (two facets)
  function kerbFace(A, a, b, out, ya, yb, fl, dbgL) {
    const ox = out[0], oz = out[2], K = 0.15, rr = 0.035;
    const P = (p, dy, dout, y0) => [p[0] + ox * dout, y0 + dy, p[2] + oz * dout];
    const col = fl ? TINT.concrete : TINT.granite, ly = LY.flags;
    A.wall(P(a, 0, 0, ya), P(b, 0, 0, yb), P(b, K - rr, 0, yb), P(a, K - rr, 0, ya), col, ly, [-ox, 0, -oz]);
    const q1 = [P(a, K - rr, 0, ya), P(b, K - rr, 0, yb), P(b, K - rr * 0.3, rr * 0.3, yb), P(a, K - rr * 0.3, rr * 0.3, ya)];
    A.wall(...q1, col, ly, [-ox * 0.7, 0.7, -oz * 0.7]);
    A.quad(P(a, K - rr * 0.3, rr * 0.3, ya), P(b, K - rr * 0.3, rr * 0.3, yb), P(b, K, rr, yb), P(a, K, rr, ya), col, ly);
    dbgL.kerbs.push({ h: K, x: (a[0] + b[0]) / 2, z: (a[2] + b[2]) / 2 });
  }
  // a chain of kerb points (junction corners): kerb faces along it, the walk side to the left of travel × side
  function kerbChain(A, pts, y, outSign, fl) {
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, out = [-dz / l * outSign, 0, dx / l * outSign];
      kerbFace(S, [a[0], y, a[1]], [b[0], y, b[1]], out, y, y, fl, dbg);
    }
  }

  // ---------------------------------------------------------------- structures (bridges, embankments, culverts)
  function structureSpan(r, sa, sb, ea, eb, wet, br) {
    const C = r.C, hw = C.noWalk ? r.hr + 0.6 : r.hw, pa = r.L.at(sa), pb = r.L.at(sb);
    const PT = (p, o, y) => [p.x + p.nx * o, y, p.z + p.nz * o];
    const design = br ? br.design : (r.over.length ? 'overpass' : 'embankment');
    const overSpan = r.over.find(o => Math.abs((sa + sb) / 2 - o.s) < o.span);
    const asDeck = wet || overSpan;
    const conc = RGB(0xb8b2a6), concDk = RGB(0x8e897f);
    const top = C.noWalk ? 0 : 0.15;
    const th0 = design === 'girder' || overSpan ? 1.9 : design === 'culvert' ? 0.6 : 1.05;
    const fill = wet && !overSpan && design !== 'culvert' && Math.min(ea, eb) - th0 < LEVEL.water + 1.4;   // a causeway's low end: built on fill
    if (fill) {
      for (const side of [1, -1]) S.wall(PT(pa, side * hw, ea + top), PT(pb, side * hw, eb + top), PT(pb, side * hw, -2.5), PT(pa, side * hw, -2.5), conc, LY.flags, [pa.nx * side, 0, pa.nz * side]);
      // rip-rap at the waterline
      for (const side of [1, -1]) S.quad(PT(pa, side * hw, LEVEL.water + 0.6), PT(pb, side * hw, LEVEL.water + 0.6), PT(pb, side * (hw + 3.5), -1.6), PT(pa, side * (hw + 3.5), -1.6), RGB(0x8d877c), LY.gravel);
      dbg.decks.push({ s: (sa + sb) / 2, road: r.id, design: 'fill', under: null, wet, x: (pa.x + pb.x) / 2, z: (pa.z + pb.z) / 2, bridge: br ? br.name : null });
    } else if (asDeck) {
      const th = th0;
      for (const side of [1, -1]) S.wall(PT(pa, side * hw, ea + top), PT(pb, side * hw, eb + top), PT(pb, side * hw, eb - th), PT(pa, side * hw, ea - th), conc, LY.flags, [pa.nx * side, 0, pa.nz * side]);
      S.quad(PT(pa, -hw, ea - th), PT(pb, -hw, eb - th), PT(pb, hw, eb - th), PT(pa, hw, ea - th), concDk, LY.flags, null, false);   // soffit (faces down)
      const last = S.n.length; for (let k = last - 18; k < last; k += 3) { if (S.n[k + 1] > 0) { S.n[k] *= -1; S.n[k + 1] *= -1; S.n[k + 2] *= -1; } }
      dbg.decks.push({ s: (sa + sb) / 2, road: r.id, design, under: Math.min(ea, eb) - th, wet, x: (pa.x + pb.x) / 2, z: (pa.z + pb.z) / 2, bridge: br ? br.name : null, clearance: br ? br.clearance : null });
    } else {
      // an embankment's retaining walls down to the ground, a coping on top
      for (const side of [1, -1]) {
        S.wall(PT(pa, side * hw, ea + top), PT(pb, side * hw, eb + top), PT(pb, side * hw, LEVEL.ground - 0.1), PT(pa, side * hw, LEVEL.ground - 0.1), conc, LY.flags, [pa.nx * side, 0, pa.nz * side]);
      }
    }
  }
  // piers, arches, parapets, lamps for a bridge, owned by where each sits
  function bridgeDressing(br) {
    const r = br.road, C = r.C, hw = C.noWalk ? r.hr + 0.6 : r.hw, e = r.elev, d = br.design;
    const sTop = C.noWalk ? 0 : 0.15;
    // parapets: a continuous sweep along each edge (the deck's whole length incl. ramps over water), lamps every 40 m
    const s0 = Math.max(0, br.s0 - (d === 'culvert' ? 2 : 0)), s1 = Math.min(r.L.len, br.s1 + (d === 'culvert' ? 2 : 0));
    for (const side of [1, -1]) {
      let path = [];
      const flush = () => { if (path.length > 1) { const prof = [[-0.18, 0], [-0.17, 0.5], [-0.12, 0.62], [0.12, 0.62], [0.17, 0.5], [0.18, 0]]; ST.add(sweep(prof, path, true), 0xc8c2b4, { rough: 0.85 }); ST.add(sweep([[0, 0.98], [0.035, 1.01], [0, 1.04], [-0.035, 1.01]], path, true), 0xa7adb2, { rough: 0.35, metal: 0.8 }); for (let k = 0; k < path.length; k += 2) ST.add(cyl(0.025, 0.025, 0.42, 6), 0xa7adb2, { m: T(path[k][0], path[k][1] + 0.6, path[k][2]), rough: 0.35, metal: 0.8 }); } path = []; };
      for (let s = s0; s <= s1; s += 2.5) {
        const p = r.L.at(s), x = p.x + p.nx * side * (hw - 0.18), z = p.z + p.nz * side * (hw - 0.18);
        if (own(x, z)) path.push([x, e(s) + sTop, z]); else { if (path.length) path.push([x, e(s) + sTop, z]); flush(); }
        if (Math.round((s - s0) / 2.5) % 16 === (side > 0 ? 0 : 8) && own(x, z) && d !== 'culvert' && C.lampGap) { const ry = Math.atan2(-p.nx * side, -p.nz * side); I.add('bridge-lamp', x, e(s) + sTop + 0.62, z, ry); lamp('bridge-lamp', x, e(s) + sTop + 0.62, z, -p.nx * side, -p.nz * side); }
      }
      flush();
    }
    if (d === 'culvert') {   // headwalls and the box's dark mouths
      const m = (br.s0 + br.s1) / 2, p = r.L.at(m);
      for (const side of [1, -1]) { const x = p.x + p.nx * side * (hw + 0.25), z = p.z + p.nz * side * (hw + 0.25); if (!own(x, z)) continue; const ry = Math.atan2(p.dx, p.dz); ST.add(rbox(br.len + 4, 3.2, 0.5, 0.06), 0xb3ad9f, { m: T(x, LEVEL.water - 2.0, z, ry + Math.PI / 2), rough: 0.9 }); ST.add(box(Math.max(2, br.len - 2), 1.4, 0.05), 0x15181a, { m: T(x + p.nx * side * 0.27, LEVEL.water - 0.9, z + p.nz * side * 0.27, ry + Math.PI / 2), rough: 1 }); }
      return;
    }
    // piers along the wet part
    const spacing = { arch: 36, causeway: 24, bascule: 24, 'arch-hump': 24, girder: 42 }[d] || 30;
    const start = Math.ceil(br.s0 / spacing) * spacing;
    for (let s = start; s <= br.s1; s += spacing) {
      const p = r.L.at(s); if (!own(p.x, p.z) || !W.isWater(p.x, p.z)) continue;
      if (br.nav && Math.abs(s - br.nav.s) < br.nav.half + 2) continue;
      const y = e(s), ry = Math.atan2(p.dx, p.dz), under = y - (d === 'girder' ? 1.9 : 1.05);
      if (d === 'girder') { ST.add(rbox(2.4, under + 6, 3.0, 0.4), 0xb5afa3, { m: T(p.x, -6, p.z, ry), rough: 0.85, vary: 0.03 }); ST.add(rbox(hw * 1.7, 1.6, 2.6, 0.3), 0xb5afa3, { m: T(p.x, under - 1.6, p.z, ry), rough: 0.85 }); }
      else if (d === 'arch') { ST.add(rbox(hw * 2 + 1, under + 4, 2.4, 0.5), 0xbab3a4, { m: T(p.x, -4, p.z, ry), rough: 0.85, vary: 0.03 }); }
      else { for (const o of [-hw * 0.7, 0, hw * 0.7]) ST.add(cyl(0.42, 0.42, under + 5, 14), 0xb5afa3, { m: T(p.x + p.nx * o, -5, p.z + p.nz * o), rough: 0.85, grad: [0.35, -5, LEVEL.water + 0.3] }); ST.add(rbox(hw * 2 - 0.6, 0.9, 1.3, 0.12), 0xb5afa3, { m: T(p.x, under - 0.9, p.z, ry), rough: 0.85 }); }
    }
    // the arch bridge: a barrel arch between each pair of piers (spandrel faces and the soffit)
    if (d === 'arch') {
      for (let s = start; s + spacing <= br.s1 + 0.1; s += spacing) {
        const pm = r.L.at(s + spacing / 2); if (!own(pm.x, pm.z)) continue;
        for (const side of [1, -1]) {
          const pts = [];
          for (let k = 0; k <= 16; k++) { const t = k / 16, ss = s + spacing * t, p = r.L.at(ss), yA = LEVEL.water + 0.5 + (e(ss) - 1.05 - LEVEL.water - 0.9) * Math.sin(Math.PI * t) ** 0.6; pts.push([p, ss, yA]); }
          for (let k = 0; k < 16; k++) { const [p, ss, yA] = pts[k], [q, tt, yB] = pts[k + 1], o = side * (hw + 0.05); S.wall([p.x + p.nx * o, yA, p.z + p.nz * o], [q.x + q.nx * o, yB, q.z + q.nz * o], [q.x + q.nx * o, e(tt) - 1.0, q.z + q.nz * o], [p.x + p.nx * o, e(ss) - 1.0, p.z + p.nz * o], RGB(0xc4bcab), LY.flags, [p.nx * side, 0, p.nz * side]); }
          if (side > 0) for (let k = 0; k < 16; k++) { const [p, , yA] = pts[k], [q, , yB] = pts[k + 1]; S.quad([p.x - p.nx * hw, yA, p.z - p.nz * hw], [q.x - q.nx * hw, yB, q.z - q.nz * hw], [q.x + q.nx * hw, yB, q.z + q.nz * hw], [p.x + p.nx * hw, yA, p.z + p.nz * hw], RGB(0x9a9488), LY.flags, null, false); }
        }
      }
    }
    // the navigation span
    if (br.nav) {
      const n = br.nav, pc = r.L.at(n.s);
      if (d === 'bascule') {
        for (const k of [-1, 1]) {
          const s = n.s + k * n.half, p = r.L.at(s); if (!own(p.x, p.z)) continue;
          const y = e(s), ry = Math.atan2(p.dx, p.dz);
          const pier = (along, w, d, h0, h1, col, rad) => ST.add(rbox(w, h1 - h0, d, rad, 4), col, { m: T(p.x + p.dx * along, h0, p.z + p.dz * along, ry), rough: 0.85, vary: 0.03, grad: [0.4, h0, LEVEL.water + 0.4] });
          pier(k * 4.0, hw * 2 + 15, 8.5, -4.5, y - 1.05, 0xbcb5a7, 3.0);                       // the leaf's pier, rounded at both ends
          pier(k * 11.5, hw * 2 + 1, 11, -4.5, y - 1.3, 0xa9a294, 0.6);                        // the counterweight's housing behind it, landward
          for (const yy of [y - 2.2, y - 3.6]) pier(-k * 0.35, hw * 2 + 15.4, 0.22, yy, yy + 0.4, 0x8a5a36, 0.05);   // timber wales across the channel face
          { // the fender: timber piles along the channel face of the pier
            const fx = p.x - p.dx * k * 0.2, fz = p.z - p.dz * k * 0.2;
            for (let o = -hw - 7.4; o <= hw + 7.4; o += 1.2) ST.add(cyl(0.18, 0.2, y + 3.4, 8), 0x7a5232, { m: T(fx + p.nx * o, -4.4, fz + p.nz * o), rough: 0.95, grad: [0.5, -4, LEVEL.water + 0.5] });
          }
          for (const side of [1, -1]) {   // the tender houses: a stucco base, the operator's glazed cabin, deep hipped eaves, a lantern
            const hx = p.x + p.nx * side * (hw + 4.2) + p.dx * k * 4.2, hz = p.z + p.nz * side * (hw + 4.2) + p.dz * k * 4.2, M = (dy, extra = 0) => T(hx, y + dy, hz, ry + extra);
            ST.add(rbox(6.4, 0.5, 6.4, 0.08), 0xbcb5a7, { m: T(hx, y - 0.5, hz, ry), rough: 0.85 });   // the cantilevered landing
            ST.add(rbox(5.2, 3.0, 4.6, 0.1, 2), 0xece2c8, { m: M(0), rough: 0.75, vary: 0.03 });
            for (const f of [0, 1, 2, 3]) { const fx = Math.sin(ry + f * Math.PI / 2), fz = Math.cos(ry + f * Math.PI / 2), half = f % 2 ? 2.62 : 2.32; ST.add(box(f % 2 ? 3.6 : 4.0, 1.1, 0.06), 0x34495a, { m: T(hx + fx * half, y + 1.2, hz + fz * half, ry + f * Math.PI / 2), rough: 0.08, metal: 0.4, emit: 0.55 }); }
            ST.add(rbox(5.6, 0.22, 5.0, 0.05), 0xd8ceb6, { m: M(3.0), rough: 0.8 });                // the floor band
            ST.add(rbox(4.6, 2.2, 4.0, 0.08), 0xf2ead6, { m: M(3.2), rough: 0.7 });                 // the cabin
            ST.add(box(4.7, 1.3, 4.1), 0x2c4152, { m: M(3.65), rough: 0.05, metal: 0.5, emit: 0.7 });  // its glazing all round
            for (const cx of [-2.25, 2.25]) for (const cz of [-1.95, 1.95]) ST.add(box(0.16, 1.35, 0.16), 0xf2ead6, { m: T(hx + Math.cos(ry) * cx + Math.sin(ry) * cz, y + 3.62, hz - Math.sin(ry) * cx + Math.cos(ry) * cz, ry), rough: 0.7 });
            ST.add(new THREE.ConeGeometry(4.3, 1.5, 4, 1).rotateY(Math.PI / 4).scale(1.08, 1, 0.96), 0x8f3e2a, { m: M(5.4 + 0.75), rough: 0.6 });   // the hipped roof, its eaves well out
            ST.add(cyl(0.35, 0.35, 0.7, 8), 0xf2ead6, { m: M(6.9), rough: 0.7 }); ST.add(new THREE.ConeGeometry(0.5, 0.6, 8), 0x8f3e2a, { m: M(7.6 + 0.3), rough: 0.6 });
            ST.add(sph(0.18, 10, 8), 0xfff0c0, { m: M(7.2), emit: 1 });                              // the lantern's lamp
            for (let t = -2.4; t <= 2.4; t += 0.4) for (const q of [[t, 2.55], [t, -2.55], [2.85, t * 0.9], [-2.85, t * 0.9]]) ST.add(cyl(0.025, 0.025, 1.0, 5), 0xe8e2d0, { m: T(hx + Math.cos(ry) * q[0] + Math.sin(ry) * q[1], y + 3.2, hz - Math.sin(ry) * q[0] + Math.cos(ry) * q[1]), rough: 0.5 });
            ST.add(box(5.8, 0.06, 5.2), 0xe8e2d0, { m: M(4.2), rough: 0.5 });   // the balcony's rail (as a thin frame)
            ST.add(box(1.0, 2.1, 0.08), 0x5a3a26, { m: T(hx - Math.sin(ry) * side * 2.3, y, hz - Math.cos(ry) * side * 2.3, ry), rough: 0.6 });
          }
          // the leaves' meeting joint over the channel's middle
          if (k > 0) { const pm = r.L.at(n.s), q0 = [pm.x - pm.nx * r.hr, pm.z - pm.nz * r.hr], q1 = [pm.x + pm.nx * r.hr, pm.z + pm.nz * r.hr], ym = e(n.s) + 0.007; MK.quad([q0[0] - pm.dx * 0.06, ym, q0[1] - pm.dz * 0.06], [q1[0] - pm.dx * 0.06, ym, q1[1] - pm.dz * 0.06], [q1[0] + pm.dx * 0.06, ym, q1[1] + pm.dz * 0.06], [q0[0] + pm.dx * 0.06, ym, q0[1] + pm.dz * 0.06], RGB(0x16171a), LY.asphalt); }
          // the leaf's seam and the gates' booms
          const q0 = [p.x - p.nx * r.hr, p.z - p.nz * r.hr], q1 = [p.x + p.nx * r.hr, p.z + p.nz * r.hr];
          MK.quad([q0[0] - p.dx * 0.1, y + 0.006, q0[1] - p.dz * 0.1], [q1[0] - p.dx * 0.1, y + 0.006, q1[1] - p.dz * 0.1], [q1[0] + p.dx * 0.1, y + 0.006, q1[1] + p.dz * 0.1], [q0[0] + p.dx * 0.1, y + 0.006, q0[1] + p.dz * 0.1], RGB(0x202020), LY.asphalt);
          for (const side of [1, -1]) { const gx = p.x + p.nx * side * (r.hr + 0.4) + p.dx * k * 9, gz = p.z + p.nz * side * (r.hr + 0.4) + p.dz * k * 9; ST.add(rbox(0.5, 1.1, 0.5, 0.05), 0xe8e2d0, { m: T(gx, e(s + k * 9) + 0.15, gz, ry), rough: 0.6 }); ST.add(box(0.08, 0.08, r.hr * 0.95), 0xd23a2a, { m: T(gx - p.nx * side * r.hr * 0.48, e(s + k * 9) + 1.05, gz - p.nz * side * r.hr * 0.48, ry + Math.PI / 2), rough: 0.5 }); }
        }
        // the open-grid steel deck of the leaves: darker
        const sa = n.s - n.half, sb = n.s + n.half;
        for (let s = sa; s < sb - 0.01; s += 4) { const p = r.L.at(s + 2); if (!own(p.x, p.z)) continue; const a = r.L.at(s), b = r.L.at(Math.min(sb, s + 4)); MK.quad([a.x - a.nx * r.hr, e(s) + 0.005, a.z - a.nz * r.hr], [b.x - b.nx * r.hr, e(s + 4) + 0.005, b.z - b.nz * r.hr], [b.x + b.nx * r.hr, e(s + 4) + 0.005, b.z + b.nz * r.hr], [a.x + a.nx * r.hr, e(s) + 0.005, a.z + a.nz * r.hr], RGB(0x4a4c50), LY.gravel); }
      } else if (d === 'arch-hump') {
        // a pair of concrete arch ribs under the hump, spandrel columns up to the deck
        const L = n.half + n.ramp * 0.55, a0 = n.s - L, a1 = n.s + L;
        if (near(pc.x, pc.z, L)) for (const side of [1, -1]) {
          const path = [];
          for (let k = 0; k <= 32; k++) { const t = k / 32, s = a0 + (a1 - a0) * t, p = r.L.at(s), yc = LEVEL.water + 0.3 + (e(n.s) - 2.2 - LEVEL.water) * Math.sin(Math.PI * t); path.push([p.x + p.nx * side * (hw * 0.62), yc, p.z + p.nz * side * (hw * 0.62)]); }
          const mid = path[16]; if (!own(mid[0], mid[2])) continue;
          ST.add(sweep([[-0.7, -0.9], [0.7, -0.9], [0.7, 0.9], [-0.7, 0.9]], path, true), 0xc2bbab, { rough: 0.8, vary: 0.03 });
          for (let k = 3; k <= 29; k += 2) { const [x, y, z] = path[k], s = a0 + (a1 - a0) * k / 32, top = e(s) - 1.05; if (top - y > 0.5) ST.add(rbox(0.6, top - y, 0.6, 0.08), 0xc2bbab, { m: T(x, y, z), rough: 0.8 }); }
        }
      }
    }
  }
  const BRIDGES = new Set(); for (const r of ROADS) for (const b of r.bridges) BRIDGES.add(b);
  for (const b of BRIDGES) { bridgeDressing(b); dbg.bridges.push(b); }

  // ---------------------------------------------------------------- junctions
  for (const J of NET.junctions) {
    if (!own(J.x, J.z)) continue;
    const y = LEVEL.road, arms = J.arms, n = arms.length;
    const A = (a, t, o) => [a.ox + a.dx * t + a.nx * o, a.oz + a.dz * t + a.nz * o];
    const fl = !J.nyc;
    // a corner without a fillet: where the two kerb lines (and the two building lines) meet, when they meet ahead of both arms
    const meet = (K, oa, ob) => { const a = arms[K.a], b = arms[K.b]; const X = geo.lineX(A(a, 0, oa), A(a, 1, oa), A(b, 0, -ob), A(b, 1, -ob)); return X && (X[0] > 0.05 || X[1] > 0.05) && Math.abs(X[0]) < 400 && Math.abs(X[1]) < 400 ? { p: A(a, X[0], oa), ta: X[0], tb: X[1] } : null; };
    // the carriageway polygon
    const poly = [];
    const arcPts = K => { const a = arms[K.a], b = arms[K.b], pts = [], Ta = [K.C[0] - a.nx * K.r, K.C[1] - a.nz * K.r], Tb = [K.C[0] + b.nx * K.r, K.C[1] + b.nz * K.r]; let a0 = Math.atan2(Ta[1] - K.C[1], Ta[0] - K.C[0]), a1 = Math.atan2(Tb[1] - K.C[1], Tb[0] - K.C[0]); let da = a1 - a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; const N = Math.max(3, Math.ceil(Math.abs(da) * K.r / 0.8)); for (let k = 0; k <= N; k++) { const ang = a0 + da * k / N; pts.push([K.C[0] + Math.cos(ang) * K.r, K.C[1] + Math.sin(ang) * K.r]); } return pts; };
    const rings = [];
    if (!J.minor) {
      for (let i = 0; i < n; i++) {
        const a = arms[i], K = J.corners[i];
        poly.push(A(a, a.cut, -a.hr), A(a, a.cut, a.hr));
        if (K.straight) { const m = meet(K, a.hr, arms[K.b].hr); if (m && m.ta < a.cut && m.tb < arms[K.b].cut) poly.push(m.p); }
        if (!K.straight) { const pts = arcPts(K); if (K.ta < a.cut - 0.01) poly.push(pts[0]); for (let k = 1; k < pts.length - 1; k++) poly.push(pts[k]); const b = arms[K.b]; if (K.tb < b.cut - 0.01) poly.push(pts[pts.length - 1]); }
      }
      if (!J.bowtie) rings.push(dedupe(poly));
      else {
        // a bow-tie square: the avenue straight through as carriageway; the rest of the junction a paved square at the walk's
        // level (the closed road's arms end at its edge with a kerb across)
        const keep = arms.filter(a => a.road === J.bowtie.keep), [aw, ae] = keep;
        rings.push([A(aw, aw.cut, -aw.hr), A(aw, aw.cut, aw.hr), A(ae, ae.cut, -ae.hr), A(ae, ae.cut, ae.hr)]);
        const ring = dedupe(poly), dist = (x, z) => (x - aw.ox) * aw.nx + (z - aw.oz) * aw.nz;
        J._plazas = [clipHalfP(ring, (x, z) => dist(x, z) - aw.hr), clipHalfP(ring, (x, z) => -aw.hr - dist(x, z))].filter(P => P.length >= 3 && Math.abs(polyArea(P)) > 5);
        J._dist = dist; J._hr = aw.hr;
      }
    } else {
      // a mouth for each minor arm, from the major road's kerb line
      for (let i = 0; i < n; i++) {
        const m = arms[i]; if (m.through) continue;
        const Kp = J.corners[(i - 1 + n) % n], Kn = J.corners[i], p = arms[Kp.a], q = arms[Kn.b], mouth = [];
        const kerbX = (arm, side, other, oside) => { const X = geo.lineX(A(arm, 0, side * arm.hr), A(arm, 1, side * arm.hr), A(other, 0, oside * other.hr), A(other, 1, oside * other.hr)); return X ? A(arm, X[0], side * arm.hr) : A(arm, m.cut, side * arm.hr); };
        if (!Kp.straight) { const pts = arcPts(Kp); mouth.push(...pts); } else mouth.push(kerbX(m, -1, p, 1));
        mouth.push(A(m, m.cut, -m.hr), A(m, m.cut, m.hr));
        if (!Kn.straight) { const pts = arcPts(Kn); mouth.push(...pts); } else mouth.push(kerbX(m, 1, q, -1));
        rings.push(dedupe(mouth));
      }
    }
    for (const ring of rings) {
      if (ring.length < 3) continue;
      const tris = THREE.ShapeUtils.triangulateShape(ring.map(p => new THREE.Vector2(p[0], p[1])), []);
      for (const [i0, i1, i2] of tris) { const a = [ring[i0][0], y, ring[i0][1]], b = [ring[i1][0], y, ring[i1][1]], c = [ring[i2][0], y, ring[i2][1]]; S.tri(a, b, c, J.nyc ? TINT.asphaltNYC : TINT.asphalt, LY.asphalt); dbg.carriage.push(Object.assign([a, b, c], { src: J.id })); }
    }
    // the square's two halves: pavers at the walk's level, a kerb along the avenue, the closed road's ends kerbed across
    if (J.bowtie) squareDressing(J, A, y);
    // the corners: kerb chains and walk polygons
    for (let i = 0; i < n; i++) {
      const K = J.corners[i], a = arms[K.a], b = arms[K.b];
      if (a.road.C.noWalk || b.road.C.noWalk || K.skip) continue;
      const chain = [A(a, a.wcL, a.hr)];
      if (K.straight) { const m = meet(K, a.hr, b.hr); if (m && m.ta < a.wcL && m.tb < b.wcR) chain.push(m.p); }
      if (!K.straight) { const pts = arcPts(K); if (K.ta < a.wcL - 0.01) chain.push(pts[0]); for (let k = 1; k < pts.length - 1; k++) chain.push(pts[k]); if (K.tb < b.wcR - 0.01) chain.push(pts[pts.length - 1]); }
      chain.push(A(b, b.wcR, -b.hr));
      const ch = dedupe(chain);
      // kerb faces: the walk is on the left of the chain's travel (a's left side to b's right side, round the corner); in a
      // square only along the avenue (the rest of the chain meets the square's paving at the same level)
      if (!J.bowtie) kerbChainOut(ch, y);
      else for (let k = 0; k + 1 < ch.length; k++) if (Math.abs(Math.abs(J._dist(...ch[k])) - J._hr) < 0.06 && Math.abs(Math.abs(J._dist(...ch[k + 1])) - J._hr) < 0.06) kerbChainOut([ch[k], ch[k + 1]], y);
      // the walk: the chain offset 0.3 (the kerb stone), then the building lines
      const inner = offsetChain(ch, 0.3);
      const outer = [A(b, b.wcR, -b.hw)];
      if (!K.straight && K.tOa && K.tOa <= a.wcL + 0.05 && K.tOb <= b.wcR + 0.05) outer.push(A(a, K.tOa, a.hw));
      else if (K.straight) { const m = meet(K, a.hw, b.hw); if (m && m.ta < a.wcL && m.tb < b.wcR) outer.push(m.p); }
      outer.push(A(a, a.wcL, a.hw));
      const wpoly = dedupe([...inner, ...outer]);
      if (wpoly.length >= 3 && Math.abs(polyArea(wpoly)) > 0.05) {
        const tr = THREE.ShapeUtils.triangulateShape(wpoly.map(p => new THREE.Vector2(p[0], p[1])), []);
        const tint = J.bowtie ? TINT.plaza : fl ? TINT.concrete : TINT.flags;
        for (const [i0, i1, i2] of tr) S.tri([wpoly[i0][0], y + 0.15, wpoly[i0][1]], [wpoly[i1][0], y + 0.15, wpoly[i1][1]], [wpoly[i2][0], y + 0.15, wpoly[i2][1]], tint, J.bowtie ? LY.pavers : LY.flags);
        // the kerb stone ring
        for (let k = 0; k + 1 < ch.length; k++) S.quad([ch[k][0], y + 0.15, ch[k][1]], [ch[k + 1][0], y + 0.15, ch[k + 1][1]], [inner[k + 1][0], y + 0.15, inner[k + 1][1]], [inner[k][0], y + 0.15, inner[k][1]], fl ? TINT.concrete : TINT.granite, LY.flags);
        // the outer step (NYC: down to the lot pad / ground)
        dbg.walks.push(wpoly.map(p => [p[0], y + 0.15, p[1]]));
      }
    }
    // crossings, stop bars, signals, signs
    junctionDressing(J);
  }
  function dedupe(P) { const out = []; for (const p of P) { const l = out[out.length - 1]; if (!l || Math.hypot(l[0] - p[0], l[1] - p[1]) > 0.02) out.push(p); } if (out.length > 2 && Math.hypot(out[0][0] - out.at(-1)[0], out[0][1] - out.at(-1)[1]) < 0.02) out.pop(); return out; }
  function offsetChain(ch, d) {
    return ch.map((p, i) => { const a = ch[Math.max(0, i - 1)], b = ch[Math.min(ch.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [p[0] + (dz / l) * -d * -1 * -1, p[1] + (-dx / l) * -d * -1 * -1]; }).map((q, i) => {
      // the walk side is to the travel's right in x/z terms (n = (-dz, dx) is the right of travel): offset along n
      const p = ch[i], a = ch[Math.max(0, i - 1)], b = ch[Math.min(ch.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
      return [p[0] + dz / l * d, p[1] - dx / l * d];   // the walk is on the travel's −n side (n = (−dz, dx))
    });
  }
  function kerbChainOut(ch, y) {
    for (let k = 0; k + 1 < ch.length; k++) {
      const a = ch[k], b = ch[k + 1], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
      // the walk is on n = (-dz, dx); the kerb's face looks the other way (onto the road): kerbFace's out is toward the walk
      kerbFace(S, [a[0], y, a[1]], [b[0], y, b[1]], [dz / l, 0, -dx / l], y, y, false, dbg);
    }
  }

  function clipHalfP(P, f) { const out = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], fa = f(a[0], a[1]), fb = f(b[0], b[1]); if (fa >= 0) out.push(a); if ((fa >= 0) !== (fb >= 0)) { const t = fa / (fa - fb); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } return dedupe(out); }
  function squareDressing(J, A, y) {
    const yw = y + 0.15, name = J.bowtie.name || '', closed = J.bowtie.closed, keep = J.bowtie.keep;
    const feature = /Marquee/.test(name) ? 'tkts-steps' : /Curtain/.test(name) ? 'statue' : 'clock-column';
    let biggest = null;
    for (const P of J._plazas) {
      const tr = THREE.ShapeUtils.triangulateShape(P.map(p => new THREE.Vector2(p[0], p[1])), []);
      for (const [a, b, c] of tr) S.tri([P[a][0], yw, P[a][1]], [P[b][0], yw, P[b][1]], [P[c][0], yw, P[c][1]], TINT.plaza, LY.pavers);
      dbg.walks.push(P.map(p => [p[0], yw, p[1]]));
      // the kerb along the avenue: the edges that lie on its kerb line
      for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; if (Math.abs(Math.abs(J._dist(...a)) - J._hr) < 0.05 && Math.abs(Math.abs(J._dist(...b)) - J._hr) < 0.05) { const sgn = Math.sign(J._dist((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)), aw = J.arms.find(q => q.road === keep); kerbFace(S, [a[0], y, a[1]], [b[0], y, b[1]], [aw.nx * sgn, 0, aw.nz * sgn], y, y, false, dbg); } }
      const area = Math.abs(polyArea(P)); if (!biggest || area > biggest.area) biggest = { P, area };
      // a paving pattern: granite bands across the square every 7.5 m, square to the avenue
      const aw = J.arms.find(q => q.road === keep), ux = aw.dx, uz = aw.dz, ts = P.map(p => (p[0] - J.x) * ux + (p[1] - J.z) * uz), t0 = Math.min(...ts), t1 = Math.max(...ts);
      for (let t = Math.ceil(t0 / 7.5) * 7.5; t < t1; t += 7.5) { const band = clipHalfP(clipHalfP(P, (x, z) => (x - J.x) * ux + (z - J.z) * uz - (t - 0.35)), (x, z) => (t + 0.35) - ((x - J.x) * ux + (z - J.z) * uz)); if (band.length < 3) continue; const tb = THREE.ShapeUtils.triangulateShape(band.map(p => new THREE.Vector2(p[0], p[1])), []); for (const [a, b, c] of tb) MK.tri([band[a][0], yw + 0.003, band[a][1]], [band[b][0], yw + 0.003, band[b][1]], [band[c][0], yw + 0.003, band[c][1]], RGB(0x8e8c88), LY.granite); }
      // planters with trees down the long axis, café tables, benches, lit bollards along the avenue's kerb
      const cx = P.reduce((q, p) => q + p[0], 0) / P.length, cz = P.reduce((q, p) => q + p[1], 0) / P.length, rr = rng(hashStr(J.id) + Math.round(cx));
      const inside = (x, z, m) => pip(P, x, z) && edgeDist(P, x, z) > m;
      for (let t = Math.ceil(t0 / 15) * 15 + 7.5; t < t1; t += 15) for (const o of [-1, 1]) { const off = (J._dist(cx, cz) > 0 ? 1 : -1) * (J._hr + 4 + (o > 0 ? 7 : 0)), x = J.x + ux * t + aw.nx * off, z = J.z + uz * t + aw.nz * off; if (!inside(x, z, 1.8)) continue; I.add('planter-box', x, yw, z, Math.atan2(ux, uz)); I.add(treeId('tree-street'), x, yw + 0.5, z, rr() * 6.28, 0.9 + rr() * 0.2, tint(Math.round(x), Math.round(z))); furnitureOK.push([x, z, 'planter-box']); }
      for (let k = 0; k < Math.min(14, area / 120); k++) { const x = cx + (rr() - 0.5) * 30, z = cz + (rr() - 0.5) * 30; if (!inside(x, z, 2.5) || Math.hypot(x - cx, z - cz) < 9) continue; I.add(rr() < 0.65 ? 'cafe-set' : 'bench-nyc', x, yw, z, rr() * 6.28); furnitureOK.push([x, z, 'cafe-set']); }
      for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; if (!(Math.abs(Math.abs(J._dist(...a)) - J._hr) < 0.05 && Math.abs(Math.abs(J._dist(...b)) - J._hr) < 0.05)) continue; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let t = 2.25; t < L - 1; t += 4.5) { const x = a[0] + (b[0] - a[0]) * t / L, z = a[1] + (b[1] - a[1]) * t / L, sg = Math.sign(J._dist(x, z)), bx = x + aw.nx * sg * 0.6, bz = z + aw.nz * sg * 0.6; if (Math.round(t / 4.5) % 7 === 3) { I.add('nyc-bishop', bx, yw, bz, Math.atan2(-aw.nx * sg, -aw.nz * sg)); lamp('nyc-bishop', bx, yw, bz, -aw.nx * sg, -aw.nz * sg); } else { I.add('bollard-lit', bx, yw, bz, 0); lamp('bollard-lit', bx, yw, bz, 0, 0); } } }
    }
    if (biggest) { const P = biggest.P, cx = P.reduce((q, p) => q + p[0], 0) / P.length, cz = P.reduce((q, p) => q + p[1], 0) / P.length, aw = J.arms.find(q => q.road === keep); const cl = J.arms.find(q => q.road === closed); I.add(feature, cx, yw, cz, Math.atan2(cl.dx, cl.dz) + (feature === 'tkts-steps' ? Math.PI / 2 : 0)); furnitureOK.push([cx, cz, feature]); (dbg.features ||= []).push({ id: feature, x: cx, z: cz, square: name }); }
    // the avenue's markings through the square: a double yellow centre, dashed lane lines
    { const aw = J.arms.find(q => q.road === keep), ae = J.arms.find(q => q.road === keep && q !== aw), E0 = A(aw, aw.cut, 0), E1 = A(ae, ae.cut, 0), L = Math.hypot(E1[0] - E0[0], E1[1] - E0[1]), ux = (E1[0] - E0[0]) / L, uz = (E1[1] - E0[1]) / L, nx = -uz, nz = ux, ym = y + 0.004;
      const strip = (t0, t1, o0, o1, col) => MK.quad([E0[0] + ux * t0 + nx * o0, ym, E0[1] + uz * t0 + nz * o0], [E0[0] + ux * t1 + nx * o0, ym, E0[1] + uz * t1 + nz * o0], [E0[0] + ux * t1 + nx * o1, ym, E0[1] + uz * t1 + nz * o1], [E0[0] + ux * t0 + nx * o1, ym, E0[1] + uz * t0 + nz * o1], col, LY.paint);
      strip(2, L - 2, 0.08, 0.2, TINT.yellow); strip(2, L - 2, -0.2, -0.08, TINT.yellow);
      for (const o of [keep.C.laneW, -keep.C.laneW]) for (let t = 4; t + 3 < L - 4; t += 9) strip(t, t + 3, o - 0.06, o + 0.06, TINT.white); }
    // the closed road's ends: a kerb across, at the square's edge
    for (const a of J.arms) if (a.road === closed) { const L0 = A(a, a.cut, -a.hr), L1 = A(a, a.cut, a.hr); kerbFace(S, [L0[0], y, L0[1]], [L1[0], y, L1[1]], [-a.dx, 0, -a.dz], y, y, false, dbg); }
  }
  function edgeDist(P, x, z) { let d = Infinity; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const dx = P[i][0] - P[j][0], dz = P[i][1] - P[j][1], L = dx * dx + dz * dz; let t = L ? ((x - P[j][0]) * dx + (z - P[j][1]) * dz) / L : 0; t = clamp(t, 0, 1); d = Math.min(d, Math.hypot(P[j][0] + dx * t - x, P[j][1] + dz * t - z)); } return d; }
  function junctionDressing(J) {
    const arms = J.arms, y = LEVEL.road;
    const A = (a, t, o) => [a.ox + a.dx * t + a.nx * o, a.oz + a.dz * t + a.nz * o];
    const quadT = (a, t0, t1, o0, o1, col, ly = LY.paint, yy = y + 0.004) => { const p = [A(a, t0, o0), A(a, t1, o0), A(a, t1, o1), A(a, t0, o1)]; MK.quad(...p.map(q => [q[0], yy, q[1]]), col, ly); };
    for (const a of arms) {
      const C = a.road.C; if (C.noWalk || a.through || (J.bowtie && a.road === J.bowtie.closed)) continue;
      const cw = J.nyc ? 4.2 : 3.6, t0 = a.cut + 0.6, jm = (dbg.jmarks[J.id] ||= { signal: !!J.signal, arms: 0, crossings: 0, stopBars: 0, poles: 0, heads: 0 }); jm.arms++; jm.crossings++;
      // the crossing: continental bars
      for (let o = -a.hr + 0.45; o + 0.55 <= a.hr - 0.3; o += 1.15) quadT(a, t0, t0 + cw, o, o + 0.55, TINT.white);
      // tactile pads at both ends, on the walk
      if (Math.max(a.wcL || 0, a.wcR || 0) > a.cut + 0.7) for (const s of [1, -1]) quadT(a, t0 + 0.4, t0 + cw - 0.4, s * (a.hr + 0.32), s * (a.hr + 0.95), TINT.tactile, LY.paint, y + 0.154);   // (no ramp there: pads on the walk)
      // the stop bar on the approach side (−n)
      const ts = t0 + cw + 1.2, inner = C.median && C.medianKind !== 'barrier' ? 0.15 : (C.centre === 'double-yellow' ? 0.25 : 0.15);
      if (a.road.C.lanes) { quadT(a, ts, ts + 0.6, -a.hr + (C.set === 'fl' ? 0.5 : 0.3), -inner, TINT.white); jm.stopBars++; }
      // arrows on the approach lanes of the big roads
      if ((a.road.cls === 'arterial' || a.road.cls === 'avenue' || a.road.cls === 'main') && J.signal) {
        const lanes = a.road.cls === 'main' ? 1 : C.lanes, lw = C.laneW, base = C.median ? C.median / 2 : 0;
        for (let k = 0; k < lanes; k++) arrow(a, ts + 7, -(base + lw * (k + 0.5)), k === 0 && lanes > 1 ? 'left' : 'straight');
      }
      // a stop sign on the local approaches
      if (J.stop && a.road.cls === 'local') { const [x, z] = A(a, a.cut + 1.2, -(a.hr + 0.7)); I.add('stop-sign', x, y + 0.15, z, Math.atan2(a.dx, a.dz)); furnitureOK.push([x, z, 'stop-sign']); }
    }
    // signals: on each arm's departure-side corner, heads over the departing lanes facing back into the junction
    if (J.signal) arms.forEach((b, bi) => {
      const C = b.road.C; if (C.noWalk) return;
      const kind = J.nyc && b.road.cls === 'street' ? 'signal-mast-short' : (b.hr > 9 ? 'signal-mast-long' : 'signal-mast');
      const info = pieceInfo(kind).signal, t = b.cut + (J.nyc ? 4.2 : 3.6) + 1.4, o = b.hr + 0.75;
      const [x, z] = A(b, t, o);
      const ry = Math.atan2(-b.nx, -b.nz);   // local +z toward the road's centre
      I.add(kind, x, y + 0.15, z, ry);
      furnitureOK.push([x, z, kind]); (dbg.jmarks[J.id] ||= { signal: true, arms: 0, crossings: 0, stopBars: 0, poles: 0, heads: 0 }).poles++;
      const reach = Math.min(info.arm, o - C.laneW * 0.5), lanes = Math.max(1, Math.min(info.heads, Math.floor((reach - 0.3) / C.laneW) + 1));
      for (let k = 0; k < lanes; k++) {
        const along = Math.min(info.arm - 0.2, o - C.laneW * (k + 0.5) - (C.median ? C.median / 2 : 0)), hx = x - b.nx * along, hz = z - b.nz * along, hy = y + 0.15 + 6.25 + along * 0.0;
        const hry = Math.atan2(-b.dx, -b.dz);   // the head faces back into the junction (toward drivers coming at it across the junction)
        const hm = I.add('signal-head', hx, hy, hz, hry); dbg.jmarks[J.id].heads++;
        const lens = {};
        if (lod < 2) ['red', 'amber', 'green'].forEach((c, li) => { lens[c] = signalLens(hx, hy + SIGNAL_LENS_Y[li], hz, hry); });
        signals.push({ id: `${J.id}:${bi}:${k}`, junction: J.id, arm: bi, road: b.road.id, x: hx, y: hy, z: hz, heading: hry, lens, state: null });
      }
    });
    // street-name signs on the corners (alternate corners)
    J.corners.forEach((K, ci) => {
      if (K.straight || ci % 2) return;
      const a = J.arms[K.a], b = J.arms[K.b]; if (a.road.C.noWalk || b.road.C.noWalk || !a.road.name || !b.road.name || a.road.name === b.road.name) return;
      // simplest robust spot: the arc's middle point pushed 1.2 m away from the fillet centre (onto the corner walk)
      const arcMid = (() => { const Ta = [K.C[0] - a.nx * K.r, K.C[1] - a.nz * K.r], Tb = [K.C[0] + b.nx * K.r, K.C[1] + b.nz * K.r], mx = (Ta[0] + Tb[0]) / 2 - K.C[0], mz = (Ta[1] + Tb[1]) / 2 - K.C[1], ml = Math.hypot(mx, mz) || 1; return [K.C[0] + mx / ml * (K.r - 1.3), K.C[1] + mz / ml * (K.r - 1.3)]; })();
      I.add('name-sign', arcMid[0], y + 0.15, arcMid[1], 0); furnitureOK.push([arcMid[0], arcMid[1], 'name-sign']);
      blade(arcMid[0], y + 0.15 + 3.15, arcMid[1], Math.atan2(a.dz, -a.dx) , a.road.name);
      blade(arcMid[0], y + 0.15 + 2.88, arcMid[1], Math.atan2(b.dz, -b.dx), b.road.name);
    });
  }
  function arrow(a, t, o, kind) {
    const A = (tt, oo) => { const p = [a.ox + a.dx * tt + a.nx * (o + oo), a.oz + a.dz * tt + a.nz * (o + oo)]; return [p[0], LEVEL.road + 0.004, p[1]]; };
    // drawn in the arm's frame: traffic comes toward the junction, i.e. toward −t
    MK.quad(A(t, -0.1), A(t + 3.2, -0.1), A(t + 3.2, 0.1), A(t, 0.1), TINT.white, LY.paint);
    if (kind === 'straight') MK.tri(A(t - 1.4, 0), A(t, -0.5), A(t, 0.5), TINT.white, LY.paint);
    else { MK.quad(A(t, 0.1), A(t - 0.2, 0.1), A(t - 0.2, 1.0), A(t, 1.0), TINT.white, LY.paint); MK.tri(A(t - 0.1, 1.6), A(t - 0.6, 0.9), A(t + 0.4, 0.9), TINT.white, LY.paint); MK.tri(A(t - 1.4, 0), A(t, -0.5), A(t, 0.5), TINT.white, LY.paint); }
  }
  function blade(x, y, z, ry, name) { if (lod < 2) BL.push({ x, y, z, ry, name }); }
  function signalLens(x, y, z, ry) { LENS.push({ x: x + Math.sin(ry) * 0.142, y, z: z + Math.cos(ry) * 0.142, ry }); return LENS.length - 1; }

  // ---------------------------------------------------------------- markings along a piece
  function markings(r, pc, med, stn) {
    const C = r.C, e = r.elev, hr = r.hr;
    const strip = (s0, s1, o0, o1, col) => {
      const st = r.L.stations(s0, s1, 4);
      for (let i = 0; i + 1 < st.length; i++) {
        const a = st[i], b = st[i + 1], pm = r.L.at((a + b) / 2); if (!own(pm.x, pm.z)) continue;
        const pa = r.L.at(a), pb = r.L.at(b), ya = e(a) + 0.004, yb = e(b) + 0.004;
        MK.quad([pa.x + pa.nx * o0, ya, pa.z + pa.nz * o0], [pb.x + pb.nx * o0, yb, pb.z + pb.nz * o0], [pb.x + pb.nx * o1, yb, pb.z + pb.nz * o1], [pa.x + pa.nx * o1, ya, pa.z + pa.nz * o1], col, LY.paint, [[a, o0], [b, o0], [b, o1], [a, o1]]);
      }
    };
    const dashes = (s0, s1, o, w, on, off, col) => { for (let s = s0 + 2; s + on <= s1 - 2; s += on + off) strip(s, s + on, o - w / 2, o + w / 2, col); };
    const mk0 = MK.p.length; const pm0 = r.L.at((pc.s0 + pc.s1) / 2), ownPc = own(pm0.x, pm0.z);
    // keep clear of the crossings and stop bars at junction ends
    const a0 = pc.s0 + (pc.j0 ? 9 : 0.5), a1 = pc.s1 - (pc.j1 ? 9 : 0.5);
    if (a1 <= a0) return;
    if (C.centre === 'double-yellow') { strip(a0, a1, 0.08, 0.2, TINT.yellow); strip(a0, a1, -0.2, -0.08, TINT.yellow); }
    const yel = TINT.yellow, wht = TINT.white;
    if (r.cls === 'broadway' || r.cls === 'avenue') for (const s of [1, -1]) dashes(a0, a1, s * (C.laneW + (C.centre === 'double-yellow' ? 0 : 0)), 0.12, 3, 6, wht);
    if (C.park) for (const s of [1, -1]) {   // the parking lane's line and its bays' T marks
      const o = s * (hr - C.park); strip(a0, a1, o - 0.06, o + 0.06, wht);
      for (let t = a0 + 3; t < a1 - 3; t += 6.1) strip(t - 0.06, t + 0.06, s > 0 ? o : o - (C.park - 0.6), s > 0 ? o + (C.park - 0.6) : o, wht);
    }
    if (r.cls === 'main') { for (const s of [1, -1]) { const o = s * C.turn / 2; strip(a0, a1, o - 0.07 * s - 0.05, o + 0.05 - 0.07 * s, yel); dashes(a0, a1, o + 0.12 * s, 0.1, 3, 6, yel); const b = s * (hr - 0.45 - C.bike); strip(a0, a1, b - 0.08, b + 0.08, wht); } }
    if (r.cls === 'arterial') {
      for (const s of [1, -1]) {
        const m = C.median / 2;
        strip(a0, a1, s * (m + 0.15) - 0.06, s * (m + 0.15) + 0.06, yel);
        dashes(a0, a1, s * (m + C.laneW), 0.12, 3, 9, wht);
        const b = s * (hr - 0.45 - C.bike); strip(a0, a1, b - 0.08, b + 0.08, wht);
      }
      // the turn lanes where the median ends: yellow hatching between the median's end and the stop bar
      for (const [s0, s1] of [[a0, med ? med[0] - 6 : a0], [med ? med[1] + 6 : a1, a1]]) if (s1 - s0 > 4) for (let t = s0; t < s1; t += 3) strip(t, t + 0.5, -C.median / 2 + 0.15, C.median / 2 - 0.15, yel);
    }
    if (r.cls === 'causeway' || r.cls === 'expressway') {
      const m = C.median / 2;
      for (const s of [1, -1]) {
        strip(a0, a1, s * (m + (C.inner || 0.3)) - 0.07, s * (m + (C.inner || 0.3)) + 0.07, yel);
        for (let k = 1; k < C.lanes; k++) dashes(a0, a1, s * (m + (C.inner || 0.3) + C.laneW * k), 0.14, 3, 9, wht);
        const ed = s * (m + (C.inner || 0.3) + C.laneW * C.lanes); strip(a0, a1, ed - 0.08, ed + 0.08, wht);
      }
    }
    if (r.cls === 'ramp') { strip(a0, a1, -hr + 1.0 - 0.07, -hr + 1.0 + 0.07, yel); strip(a0, a1, hr - 1.0 - 0.08, hr - 1.0 + 0.08, wht); }
    if (ownPc) dbg.laneLines[`${r.id}@${pc.s0.toFixed(1)}`] = { road: r.id, cls: r.cls, len: a1 - a0, tris: (MK.p.length - mk0) / 9 };
    // the road's wear: manholes, drains at the kerbs, patches, oil in the parking lanes and at the stop lines, cracks, tyre marks
    if (lod >= 2) return;
    const at = (s, o) => { const p = r.L.at(s); return [p.x + p.nx * o, e(s) + 0.008, p.z + p.nz * o, Math.atan2(p.dx, p.dz)]; };
    const lw = C.laneW || 3.5, off = (C.median || 0) / 2 + (C.centre === 'double-yellow' ? 0.2 : 0);
    for (let s = a0 + 12, k = 0; s < a1 - 6; s += 37, k++) { const side = hash2(r.idx, k, 1) < 0.5 ? 1 : -1, [x, y, z, ry] = at(s, side * (off + lw * 0.5)); decal('manhole', x, y, z, ry + k, 0.85, 0.85); }
    if (!C.noWalk) for (const side of [1, -1]) { for (let s = a0 + 2.5; s < a1 - 1; s += 58) { const [x, y, z, ry] = at(s, side * (hr - 0.32)); decal('drain', x, y, z, ry + Math.PI / 2, 1.15, 1.15); } const [x, y, z, ry] = at(a1 - 2.5, side * (hr - 0.32)); if (a1 - a0 > 8) decal('drain', x, y, z, ry + Math.PI / 2, 1.15, 1.15); }
    for (let s = a0 + 18, k = 0; s < a1 - 10; s += 23, k++) {
      const h = hash2(r.idx, k, 7); if (h > 0.55) continue;
      const o = (hash2(r.idx, k, 8) - 0.5) * (2 * hr - 2), [x, y, z, ry] = at(s, o);
      decal(h < 0.25 ? 'patch' : h < 0.42 ? 'crack' : 'oil', x, y, z, ry + (h < 0.25 ? 0 : k), h < 0.25 ? 2.5 + hash2(r.idx, k, 9) * 3.5 : 2.2, h < 0.25 ? 1.6 + hash2(r.idx, k, 10) * 2 : 2.2);
    }
    if (C.park) for (const side of [1, -1]) for (let s = a0 + 6, k = 0; s < a1 - 4; s += 6.1, k++) if (hash2(r.idx, k, side + 20) < 0.35) { const [x, y, z, ry] = at(s, side * (hr - C.park / 2)); decal('oil', x, y, z, ry + k, 1.4, 2.8); }
    if (C.lanes && pc.j1) for (let k = 0; k < C.lanes; k++) { const [x, y, z, ry] = at(a1 - 3, (off + lw * (k + 0.5))); decal('oil', x, y, z, ry, 1.6, 3.2); const [x2, y2, z2, ry2] = at(a1 - 12, (off + lw * (k + 0.5))); decal('tyre', x2, y2, z2, ry2, 2.0, 9); }
    if (C.lanes && pc.j0) for (let k = 0; k < C.lanes; k++) { const [x, y, z, ry] = at(a0 + 3, -(off + lw * (k + 0.5))); decal('oil', x, y, z, ry, 1.6, 3.2); }
  }

  // ---------------------------------------------------------------- furniture along a piece
  function lamp(id, x, y, z, ix, iz) {
    const L = pieceInfo(id).lamp; if (!L) return;
    const hx = x + ix * L.reach, hz = z + iz * L.reach;
    lights.push({ x: hx, y, z: hz, col: L.col, r: L.r, dim: L.dim || 1, ground: null });
    if (L.twin) lights.push({ x: x - ix * L.reach, y, z: z - iz * L.reach, col: L.col, r: L.r, dim: L.dim || 1 });
  }
  function furnish(r, pc, med, aprons, lots) {
    const C = r.C, e = r.elev, hr = r.hr, hw = r.hw, nyc = C.set === 'nyc', len = pc.s1 - pc.s0;
    const clear = pc.j0 ? 9 : 2, clear1 = pc.j1 ? 9 : 2;
    const a0 = pc.s0 + clear, a1 = pc.s1 - clear1;
    if (a1 - a0 < 3) return;
    const busy = { 1: [], [-1]: [] };   // [s0, s1] taken on each side
    for (const side of [1, -1]) for (const a of aprons[side]) busy[side].push([a.s - a.w / 2 - 1.5, a.s + a.w / 2 + 1.5]);
    for (const b of r.walkBlocks) busy[b.side].push([b.s0 - 2, b.s1 + 2]);
    const isFree = (side, s, w = 1) => !busy[side].some(([p, q]) => s + w > p && s - w < q);
    const take = (side, s, w = 1) => busy[side].push([s - w, s + w]);
    const placeAt = (side, s, o, id, face = 'road', extra = {}) => {
      const p = r.L.at(s), x = p.x + p.nx * side * o, z = p.z + p.nz * side * o;
      if (!own(x, z) || NET.excluded(x, z, 0.5)) return null;
      if (W.isWater(x, z) || r.raised(s) || r.bridges.some(b => s > b.s0 - 3 && s < b.s1 + 3)) return null;
      const y = e(s) + (o > hr ? 0.15 : (C.median && Math.abs(o) < C.median / 2 ? 0.15 : 0));
      const ry = face === 'road' ? Math.atan2(-p.nx * side, -p.nz * side) : face === 'along' ? Math.atan2(p.dx, p.dz) : face === 'out' ? Math.atan2(p.nx * side, p.nz * side) : face;
      I.add(id, x, y, z, ry, extra.scale || 1, extra.tint || null);
      furnitureOK.push([x, z, id]);
      return { x, y, z, ix: -p.nx * side, iz: -p.nz * side, ry };
    };
    if (r.raised((pc.s0 + pc.s1) / 2) && r.bridges.some(b => (pc.s0 + pc.s1) / 2 > b.s0 && (pc.s0 + pc.s1) / 2 < b.s1)) return;   // bridges have their own
    const walkMid = hr + 0.3 + (C.verge || 0) / 2;
    // 1. lamps
    if (C.lampGap) {
      if (med && C.id === 'arterial') {
        for (let s = Math.max(a0, med[0] + 6); s < Math.min(a1, med[1] - 6); s += C.lampGap) { const p = r.L.at(s), x = p.x, z = p.z; if (!own(x, z)) continue; const ry = Math.atan2(p.nx, p.nz); I.add('fl-cobra-twin', x, e(s) + 0.15, z, ry); furnitureOK.push([x, z, 'fl-cobra-twin']); lamp('fl-cobra-twin', x, e(s) + 0.15, z, p.nx, p.nz); }
      } else if (C.medianKind === 'barrier') {
        for (let s = a0 + 10; s < a1; s += C.lampGap) { const p = r.L.at(s); if (!own(p.x, p.z) || r.raised(s)) continue; const ry = Math.atan2(p.nx, p.nz); I.add('fl-cobra-twin', p.x, e(s) + 0.82, p.z, ry); lamp('fl-cobra-twin', p.x, e(s) + 0.82, p.z, p.nx, p.nz); }
      } else if (!C.noWalk) {
        const id = r.cls === 'broadway' ? 'nyc-bishop' : nyc ? 'nyc-davit' : r.cls === 'main' ? 'fl-acorn' : 'fl-cobra';
        for (const side of [1, -1]) for (let s = a0 + (side > 0 ? 4 : 4 + C.lampGap / 2); s < a1 - 2; s += C.lampGap) {
          if (!isFree(side, s, 1.5)) continue;
          const q = placeAt(side, s, id === 'fl-acorn' ? hw - 0.6 : hr + 0.55, id);
          if (q) { lamp(id, q.x, q.y, q.z, q.ix, q.iz); take(side, s, 2.5); }
        }
      } else {
        for (let s = a0 + 10; s < a1; s += C.lampGap) { const side = 1, p = r.L.at(s); const x = p.x + p.nx * (hr + 1.2), z = p.z + p.nz * (hr + 1.2); if (!own(x, z) || r.raised(s)) continue; const ry = Math.atan2(-p.nx, -p.nz); I.add('fl-cobra', x, e(s), z, ry); lamp('fl-cobra', x, e(s), z, -p.nx, -p.nz); }
      }
    }
    if (C.noWalk) return;
    // 2. utility poles and their wires (Florida locals and mains: one side)
    if (C.set === 'fl' && (r.cls === 'local' || r.cls === 'main')) {
      const side = (r.idx & 1) ? 1 : -1, poles = [];
      for (let s = a0 + 6; s < a1 - 4; s += 38) { let ss = s; for (let k = 0; k < 6 && !isFree(side, ss, 0.8); k++) ss += 2.5; const q = placeAt(side, ss, hw - 0.35, 'utility-pole', 'road'); if (q) { poles.push(q); take(side, ss, 1.2); lamp('utility-pole', q.x, q.y, q.z, q.ix, q.iz); } else poles.push(null); }
      const W3 = pieceInfo('utility-pole').wires;
      for (let k = 0; k + 1 < poles.length; k++) { const p = poles[k], q = poles[k + 1]; if (!p || !q || Math.hypot(p.x - q.x, p.z - q.z) > 55) continue; wires(p, q, W3); }
    }
    // 3. trees
    if (C.tree && C.treeGap) {
      const species = (side, s) => {
        if (C.tree === 'street') return 'tree-street';
        const dz = NET.districts.at(...at(r, s, side * hw)), zone = dz ? dz.zone : '';
        if (zone === 'fl-resort' || zone === 'fl-waterfront') return H(r.idx, Math.round(s)) < 0.6 ? 'palm-coconut' : 'palm-sabal';
        if (C.tree === 'palm') return C.id === 'causeway' ? 'palm-coconut' : (r.idx % 3 ? 'palm-sabal' : 'palm-royal');
        const h = H(r.idx, Math.round(s), side); return h < 0.55 ? 'oak-live' : h < 0.85 ? 'palm-sabal' : 'palm-royal';
      };
      for (const side of [1, -1]) for (let s = a0 + C.treeGap / 2; s < a1 - 2; s += C.treeGap) {
        if (!isFree(side, s, nyc ? 1.4 : 2.5)) continue;
        if (C.tree !== 'street' && H(r.idx, Math.round(s), side + 5) < 0.35) continue;
        const sp = species(side, s), o = nyc ? hr + 1.15 : hr + 0.3 + (C.verge || 1) / 2;
        const q = placeAt(side, s, o, treeId(sp), H(r.idx, s, 9) * 6.28, { scale: 0.85 + H(r.idx, s, 3) * 0.35, tint: tint(r.idx, s) });
        if (q) { take(side, s, nyc ? 1.5 : 3); if (nyc) { const ry = Math.atan2(r.L.at(s).dx, r.L.at(s).dz); I.add('tree-pit', q.x, q.y, q.z, ry); decal('treegrate', q.x, q.y + 0.012, q.z, ry, 1.42, 1.42); } }
      }
      // median palms
      if (med) for (let s = med[0] + 7; s < med[1] - 5; s += 15) { const p = r.L.at(s); if (!own(p.x, p.z)) continue; if (Math.abs(((s - med[0]) % C.lampGap)) < 3) continue; const sp = (r.idx % 3) ? 'palm-royal' : 'palm-sabal'; I.add(treeId(sp), p.x, e(s) + 0.15, p.z, H(r.idx, s) * 6.28, 0.9 + H(r.idx, s, 2) * 0.25, tint(r.idx, s)); furnitureOK.push([p.x, p.z, sp]); }
    }
    // 4. the small things
    const small = lod < 2;
    if (nyc && small) {
      for (const side of [1, -1]) {
        // a hydrant near each end, a litter basket at each corner, newsboxes and a mailbox now and then
        if (isFree(side, a0 + 2)) { placeAt(side, a0 + 2, hr + 0.6, 'hydrant-nyc', 'road'); take(side, a0 + 2, 1); }
        if (isFree(side, a1 - 1.5)) { placeAt(side, a1 - 1.5, hr + 0.7, 'bin-nyc', 'road'); take(side, a1 - 1.5, 1); }
        if (H(r.idx, pc.s0, side) < 0.45 && isFree(side, a1 - 4.5, 1.4) && lod === 0) { placeAt(side, a1 - 4.5, hw - 0.6, 'newsbox-row', 'road'); take(side, a1 - 4.5, 1.4); }
        if (H(r.idx, pc.s0, side + 3) < 0.25 && isFree(side, a0 + 5)) { placeAt(side, a0 + 5, hr + 0.7, 'mailbox-usps', 'road'); take(side, a0 + 5, 1); }
        if (C.park && lod === 0) for (let s = a0 + 12; s < a1 - 10; s += 30) if (isFree(side, s)) { placeAt(side, s, hr + 0.45, 'parking-meter', 'road'); take(side, s, 0.8); }
        for (let s = a0 + 7, k = 0; s < a1 - 4; s += 19, k++) if (hash2(r.idx, k, side + 40) < 0.4) { const p = r.L.at(s), o = side * (hr + 2.2 + hash2(r.idx, k, 41) * (hw - hr - 3)); decal(hash2(r.idx, k, 42) < 0.5 ? 'utility' : 'manhole', p.x + p.nx * o, e(s) + 0.158, p.z + p.nz * o, Math.atan2(p.dx, p.dz), 0.75, 0.75); }
      }
      if (r.cls === 'avenue' || r.cls === 'broadway') {
        // Link kiosks, bus shelters, subway entrances
        for (let s = a0 + 40; s < a1 - 30; s += 120) { const side = H(r.idx, s) < 0.5 ? 1 : -1; if (isFree(side, s, 1)) { placeAt(side, s, hr + 0.8, 'link-kiosk', 'along'); take(side, s, 1.5); } }
        if (H(r.idx, pc.s0, 11) < 0.45 && len > 60) { const s = (a0 + a1) / 2, side = H(r.idx, pc.s0, 12) < 0.5 ? 1 : -1; if (isFree(side, s, 3)) { placeAt(side, s, hr + 1.6, 'bus-shelter-nyc', 'out'); placeAt(side, s - 3.5, hr + 0.5, 'bus-stop-sign', 'road'); take(side, s, 4); } }
        if (H(r.idx, pc.s0, 13) < 0.3 && len > 50) { const side = H(r.idx, pc.s0, 14) < 0.5 ? 1 : -1, s = a1 - 9; if (isFree(side, s, 3)) { placeAt(side, s, hw - 1.3, 'subway-entrance', 'along'); take(side, s, 3.5); } }
      }
    } else if (small) {
      for (const side of [1, -1]) {
        if (r.cls !== 'local' || H(r.idx, pc.s0, side) < 0.5) for (let s = a0 + 3; s < a1; s += 160) if (isFree(side, s)) { placeAt(side, s, hr + 0.3 + (C.verge || 0.6) / 2, 'hydrant-fl', 'road'); take(side, s, 1); }
        // mailboxes at the driveways
        if (r.cls === 'local') for (const a of aprons[side]) { const s = a.s + a.w / 2 + 1.2; if (s < a1 && isFree(side, s, 0.4)) { placeAt(side, s, hr + 0.45, 'mailbox-post', 'road'); take(side, s, 0.5); } }
      }
      // bus stops on the arterials and mains
      if ((r.cls === 'arterial' || r.cls === 'main') && len > 120) for (let s = a0 + 60; s < a1 - 40; s += 420) { const side = H(r.idx, s) < 0.5 ? 1 : -1; if (!isFree(side, s, 3)) continue; const q = placeAt(side, s, hw - 1.0, 'bus-shelter-fl', 'out'); if (q) { { const P = (ss, o) => { const p = r.L.at(ss); return [p.x + p.nx * side * o, e(ss) + 0.155, p.z + p.nz * side * o]; }; MK.quad(P(s - 3, hr + 0.3), P(s + 3, hr + 0.3), P(s + 3, hw), P(s - 3, hw), TINT.concrete, LY.flags); } placeAt(side, s - 3, hr + 0.6, 'bus-stop-sign', 'road'); placeAt(side, s + 2.8, hw - 0.5, 'bin-fl', 'road'); take(side, s, 4); } }
    }
  }
  function wires(p, q, W3) {
    const ra = p.ry, rb = q.ry;
    for (const [lx, ly, lz] of W3) {
      const A = [p.x + Math.cos(ra) * lx + Math.sin(ra) * lz, p.y + ly, p.z - Math.sin(ra) * lx + Math.cos(ra) * lz];
      const B = [q.x + Math.cos(rb) * lx + Math.sin(rb) * lz, q.y + ly, q.z - Math.sin(rb) * lx + Math.cos(rb) * lz];
      const pts = []; for (let k = 0; k <= 8; k++) { const t = k / 8; pts.push([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t - 0.7 * 4 * t * (1 - t), A[2] + (B[2] - A[2]) * t]); }
      ST.add(sweep([[-0.012, -0.012], [0.012, -0.012], [0.012, 0.012], [-0.012, 0.012]], pts, true), 0x1a1a1a, { rough: 0.6, metal: 0.3 });
    }
  }
  // the barriers: jersey profile, continuous, along the edges and the median (expressway, ramps, causeway)
  function barriers(r, pc, stn) {
    const C = r.C, e = r.elev, jersey = [[-0.3, 0], [-0.25, 0.08], [-0.11, 0.33], [-0.08, 0.81], [0.08, 0.81], [0.11, 0.33], [0.25, 0.08], [0.3, 0]];
    const lines = [];
    if (C.medianKind === 'barrier') lines.push([0, null]);
    if (C.noWalk) for (const side of [1, -1]) lines.push([side * (r.hr + 0.3), side]);
    for (const [o, side] of lines) {
      let path = [];
      const flush = () => { if (path.length > 1) ST.add(sweep(jersey, path, true), 0xc9c3b6, { rough: 0.85, vary: 0.03 }); path = []; };
      const gaps = side ? (r.gaps || []).filter(g => g.side === side) : [];
      for (let i = 0; i < stn.length; i++) {
        const s = stn[i], p = r.L.at(s), x = p.x + p.nx * o, z = p.z + p.nz * o;
        const inGap = gaps.some(g => s > g.s0 && s < g.s1) || (pc.j0 && s < pc.s0 + 2) || (pc.j1 && s > pc.s1 - 2);
        const sm = i + 1 < stn.length ? (s + stn[i + 1]) / 2 : s, pm = r.L.at(sm);
        if (inGap) { flush(); continue; }
        path.push([x, e(s), z]);
        if (!own(pm.x, pm.z) || i + 1 === stn.length) { flush(); if (own(pm.x, pm.z)) path = []; else path = []; if (i + 1 < stn.length && own(r.L.at((stn[i + 1] + (stn[i + 2] ?? stn[i + 1])) / 2).x, r.L.at((stn[i + 1] + (stn[i + 2] ?? stn[i + 1])) / 2).z)) path.push([x, e(s), z]); }
      }
      flush();
    }
  }

  // ---------------------------------------------------------------- driveway aprons, cul-de-sac bulbs
  function apron(r, a, side) {
    const e = r.elev, hr = r.hr, hw = r.hw, w = a.w;
    const P = (s, o, dy) => { const p = r.L.at(s); return [p.x + p.nx * side * o, e(s) + dy, p.z + p.nz * side * o]; };
    const s0 = a.s - w / 2, s1 = a.s + w / 2, f = 0.8, col = TINT.concrete;
    // the ramp up from the gutter, the flat to the lot line, the flares
    S.quad(P(s0, hr, 0.02), P(s1, hr, 0.02), P(s1, hr + 1.0, 0.15), P(s0, hr + 1.0, 0.15), col, LY.flags);
    S.quad(P(s0, hr + 1.0, 0.15), P(s1, hr + 1.0, 0.15), P(s1, hw, 0.15), P(s0, hw, 0.15), col, LY.flags);
    for (const [sa, sb] of [[s0 - f, s0], [s1 + f, s1]]) {
      S.tri(P(sb, hr, 0.02), P(sa, hr, 0.15), P(sb, hr + 1.0, 0.15), col, LY.flags);
      S.tri(P(sa, hr, 0.15), P(sa, hr + 1.0, 0.15), P(sb, hr + 1.0, 0.15), col, LY.flags);
      S.quad(P(sa, hr + 1.0, 0.15), P(sb, hr + 1.0, 0.15), P(sb, hw, 0.15), P(sa, hw, 0.15), col, LY.flags);
      const out = (() => { const p = r.L.at(sb); return [-p.nx * side, 0, -p.nz * side]; })();
      S.wall(P(sb, hr, 0), P(sa, hr, 0), P(sa, hr, 0.15), P(sb, hr, 0.02), col, LY.flags, out);
    }
    if (a.ramp) {   // the tactile pad down the ramp, its yellow truncated domes as a paint
      const y = o => 0.02 + Math.min(1, (o - hr) / 1.0) * 0.13 + 0.006;
      MK.quad(P(s0 + 0.2, hr + 0.12, y(hr + 0.12)), P(s1 - 0.2, hr + 0.12, y(hr + 0.12)), P(s1 - 0.2, hr + 0.75, y(hr + 0.75)), P(s0 + 0.2, hr + 0.75, y(hr + 0.75)), TINT.tactile, LY.paint);
    }
    if (!r.C.noWalk) { const p = r.L.at(a.s); S.wall(P(s0 - f, hw, 0.15), P(s1 + f, hw, 0.15), P(s1 + f, hw, LEVEL.ground - r.elev(a.s)), P(s0 - f, hw, LEVEL.ground - r.elev(a.s)), col, LY.flags, [p.nx * side, 0, p.nz * side]); }
  }
  function bulb(r, sc, dir) {
    const C = r.C, hr = r.hr, hw = r.hw, RB = 11.5, p = r.L.at(sc), y = r.elev(sc);
    if (!own(p.x, p.z)) return;
    const aE = Math.sqrt(RB * RB - hr * hr), fwd = [p.dx * dir, p.dz * dir], nrm = [p.nx * dir, p.nz * dir];
    // angles round the bulb's centre, measured from the road's forward direction: the chord where the road enters is at
    // along −aE, so the kerb arc runs from θ = π − asin(hr/RB) through 0 to −(π − asin(hr/RB))
    const th0 = Math.PI - Math.asin(hr / RB), N = 28, Pp = (rad, th) => [p.x + (fwd[0] * Math.cos(th) + nrm[0] * Math.sin(th)) * rad, p.z + (fwd[1] * Math.cos(th) + nrm[1] * Math.sin(th)) * rad];
    const ring = [];
    for (let k = 0; k <= N; k++) ring.push(Pp(RB, th0 - (2 * th0) * k / N));
    const tri = [[p.x - fwd[0] * aE, p.z - fwd[1] * aE], ...ring], RI = 3.6, hole = [];
    for (let k = 0; k < 20; k++) { const t = -k / 20 * Math.PI * 2; hole.push([p.x + Math.cos(t) * RI, p.z + Math.sin(t) * RI]); }
    const all = [...tri, ...hole], tr = THREE.ShapeUtils.triangulateShape(tri.map(q => new THREE.Vector2(q[0], q[1])), [hole.map(q => new THREE.Vector2(q[0], q[1]))]);
    for (const [a, b, c] of tr) { const A = [all[a][0], y, all[a][1]], B = [all[b][0], y, all[b][1]], Cc = [all[c][0], y, all[c][1]]; S.tri(A, B, Cc, TINT.asphalt, LY.asphalt); dbg.carriage.push([A, B, Cc]); }
    // the island: a kerb round it, grass on top
    for (let k = 0; k < 20; k++) { const a = hole[k], b = hole[(k + 1) % 20], mo = [(a[0] + b[0]) / 2 - p.x, 0, (a[1] + b[1]) / 2 - p.z], ml = Math.hypot(mo[0], mo[2]); kerbFace(S, [a[0], y, a[1]], [b[0], y, b[1]], [-mo[0] / ml, 0, -mo[2] / ml], y, y, true, dbg); S.tri([p.x, y + 0.15, p.z], [a[0], y + 0.15, a[1]], [b[0], y + 0.15, b[1]], TINT.grass, LY.grass); }
    // the kerb round it and the walk bands as rings through the straight walk's band edges
    const bands = walkBands(C);
    for (let k = 0; k < N; k++) {
      const ta = th0 - 2 * th0 * k / N, tb = th0 - 2 * th0 * (k + 1) / N, A = Pp(RB, ta), B = Pp(RB, tb), dx = B[0] - A[0], dz = B[1] - A[1], l = Math.hypot(dx, dz);
      const mid = Pp(RB, (ta + tb) / 2), out = [mid[0] - p.x, 0, mid[1] - p.z], ol = Math.hypot(out[0], out[2]); out[0] /= ol; out[2] /= ol;
      kerbFace(S, [A[0], y, A[1]], [B[0], y, B[1]], out, y, y, true, dbg);
      for (const [w0, w1, ly, tn] of bands) {
        const r0 = Math.hypot(aE, w0), r1 = Math.hypot(aE, w1), t0a = Math.PI - Math.atan2(w0, aE), t1a = Math.PI - Math.atan2(w1, aE);
        const s0 = th => th0 + (t0a - th0) * 0, f = (rad, tth, base) => Pp(rad, base * (tth / th0));
        const a0 = Pp(r0, t0a * (ta / th0)), b0 = Pp(r0, t0a * (tb / th0)), a1 = Pp(r1, t1a * (ta / th0)), b1 = Pp(r1, t1a * (tb / th0));
        S.quad([a0[0], y + 0.15, a0[1]], [b0[0], y + 0.15, b0[1]], [b1[0], y + 0.15, b1[1]], [a1[0], y + 0.15, a1[1]], tn, ly);
        void s0; void f;
      }
      const ro = Math.hypot(aE, hw), to = Math.PI - Math.atan2(hw, aE), oa = Pp(ro, to * (ta / th0)), ob = Pp(ro, to * (tb / th0));
      S.quad([oa[0], y + 0.15, oa[1]], [ob[0], y + 0.15, ob[1]], [p.x + (ob[0] - p.x) * (ro + 0.45) / ro, LEVEL.ground, p.z + (ob[1] - p.z) * (ro + 0.45) / ro], [p.x + (oa[0] - p.x) * (ro + 0.45) / ro, LEVEL.ground, p.z + (oa[1] - p.z) * (ro + 0.45) / ro], TINT.grass, LY.grass);
    }
    // a palm island in the middle of the bigger bulbs
    I.add(treeId('palm-sabal'), p.x, y + 0.15, p.z, H(r.idx, sc) * 6.28, 0.9, tint(r.idx, sc)); furnitureOK.push([p.x, p.z, 'palm-sabal']);
  }

  // ---------------------------------------------------------------- lots: pads downtown, car parks on the strips
  const lots = NET.lotsIn(R.x0, R.z0, R.x1, R.z1);
  const lotsOwned = [];
  // the rectangle clips the pads (a big block spans chunks: each builds its own part); a lot is returned by the chunk that
  // holds its centre
  const clipR = P => { let Q = P; for (const f of [(x) => x[0] - R.x0, (x) => R.x1 - x[0], (x) => x[1] - R.z0, (x) => R.z1 - x[1]]) { const out = []; for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length], fa = f(a), fb = f(b); if (fa >= 0) out.push(a); if ((fa >= 0) !== (fb >= 0)) { const t = fa / (fa - fb); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } Q = out; if (Q.length < 3) return Q; } return Q; };
  for (const l of lots) {
    const P = l.poly, cx = P.reduce((s, p) => s + p[0], 0) / P.length, cz = P.reduce((s, p) => s + p[1], 0) / P.length;
    if (l.kind === 'block' || l.kind === 'park') { const Q = clipR(P); if (Q.length >= 3 && Math.abs(polyArea(Q)) > 0.5) pad(Q, LEVEL.lot, l.kind === 'park' ? LY.grass : LY.flags, l.kind === 'park' ? TINT.grass : TINT.lot, P); }
    if (!own(cx, cz)) continue;
    const claimed = NET.claimed ? NET.claimed(l.id) : false;
    lotsOwned.push({ id: l.id, kind: l.kind, zone: l.zone, district: l.district, poly: l.poly.map(p => [p[0], p[1]]), front: l.front || null, storeys: l.storeys || null, name: l.name || null, groundY: l.kind === 'block' || l.kind === 'park' ? LEVEL.lot : LEVEL.ground, ...(claimed ? { claimed: true } : {}) });
    if (l.carpark && !claimed) carpark(l);   // (a section claimed it for something else: its own ground, v1.2)
  }
  for (const sv of NET.slivers) { const P = sv.poly, cx = P.reduce((s, p) => s + p[0], 0) / P.length, cz = P.reduce((s, p) => s + p[1], 0) / P.length; const Q = clipR(P); if (Q.length >= 3 && Math.abs(polyArea(Q)) > 0.5) pad(Q, LEVEL.lot + 0.004, LY.pavers, TINT.plaza, P); if (!own(cx, cz)) continue; plazaDressing(sv); }
  function pad(P, y, ly, tn, whole = P) {
    const ring = dedupe(P.map(p => [p[0], p[1]]));
    const tr = THREE.ShapeUtils.triangulateShape(ring.map(p => new THREE.Vector2(p[0], p[1])), []);
    for (const [a, b, c] of tr) S.tri([ring[a][0], y, ring[a][1]], [ring[b][0], y, ring[b][1]], [ring[c][0], y, ring[c][1]], tn, ly);
    const cx = ring.reduce((s, p) => s + p[0], 0) / ring.length, cz = ring.reduce((s, p) => s + p[1], 0) / ring.length;
    // its sides down to the ground: only the lot's own edges (not the cuts the chunk's rectangle made)
    const onEdge = (x, z) => { for (let i = 0, j = whole.length - 1; i < whole.length; j = i++) if (segD2(x, z, whole[j], whole[i])[0] < 0.01) return true; return false; };
    for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length]; if (!onEdge((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)) continue; S.wall([a[0], y, a[1]], [b[0], y, b[1]], [b[0], LEVEL.ground, b[1]], [a[0], LEVEL.ground, a[1]], RGB(0x8a8780), LY.granite, [(a[0] + b[0]) / 2 - cx, 0, (a[1] + b[1]) / 2 - cz]); }
  }
  function plazaDressing(sv) {
    const P = sv.poly, r = rng(hashStr(sv.id) + seed), bb = geo.bboxOf(P);
    for (let k = 0; k < Math.min(30, sv.area / 60); k++) {
      const x = bb.x0 + r() * (bb.x1 - bb.x0), z = bb.z0 + r() * (bb.z1 - bb.z0); if (!pip(P, x, z)) continue;
      if (inset(P, x, z) < 2.0) continue;
      const pick = r(); const y = LEVEL.lot + 0.004;
      if (pick < 0.35) { I.add(treeId('tree-street'), x, y, z, r() * 6.28, 0.9 + r() * 0.3, tint(k, x)); I.add('tree-pit', x, y, z, 0); }
      else if (pick < 0.65) I.add('bench-nyc', x, y, z, r() * 6.28);
      else if (pick < 0.75) { I.add('nyc-bishop', x, y, z, r() * 6.28); lamp('nyc-bishop', x, y, z, 0, 0); }
      else I.add('flower-bed', x, y, z, r() * 6.28);
    }
    // bollards along the edges facing the roads
    for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let t = 1; t < L - 1; t += 2.2) { const x = a[0] + (b[0] - a[0]) * t / L, z = a[1] + (b[1] - a[1]) * t / L, ix = -(b[1] - a[1]) / L, iz = (b[0] - a[0]) / L, sgn = pip(P, x + ix * 0.6, z + iz * 0.6) ? 1 : -1; const bx = x + ix * sgn * 0.5, bz = z + iz * sgn * 0.5; if (lod < 2 && !roadNear(bx, bz, 0.3)) I.add('bollard', bx, LEVEL.lot + 0.004, bz, 0); } }
  }
  function inset(P, x, z) { let d = Infinity; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [d2] = segD2(x, z, P[j], P[i]); d = Math.min(d, Math.sqrt(d2)); } return d; }
  function segD2(x, z, a, b) { const dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz; let t = L ? ((x - a[0]) * dx + (z - a[1]) * dz) / L : 0; t = clamp(t, 0, 1); const ex = a[0] + dx * t - x, ez = a[1] + dz * t - z; return [ex * ex + ez * ez, t]; }
  function carpark(l) {
    const P = l.carpark, y = LEVEL.road + 0.003, ind = l.kind === 'industrial';
    S.quad([P[0][0], y, P[0][1]], [P[1][0], y, P[1][1]], [P[2][0], y, P[2][1]], [P[3][0], y, P[3][1]], ind ? TINT.gravel : TINT.asphalt, ind ? LY.gravel : LY.asphalt);
    // edges: a low concrete kerb on the lot's sides
    const along = [P[1][0] - P[0][0], P[1][1] - P[0][1]], L = Math.hypot(...along), u = [along[0] / L, along[1] / L], depth = Math.hypot(P[3][0] - P[0][0], P[3][1] - P[0][1]), v = [(P[3][0] - P[0][0]) / depth, (P[3][1] - P[0][1]) / depth];
    const Q = (a, b) => [P[0][0] + u[0] * a + v[0] * b, P[0][1] + u[1] * a + v[1] * b];
    if (ind) { for (let t = 3; t < L - 3; t += 2.5) { const [x, z] = Q(t, depth - 0.3); if (lod < 2) I.add('fence-chain', x, LEVEL.ground, z, Math.atan2(-u[1], u[0])); } return; }
    // two rows of bays facing a drive aisle, a planted island at each end with palms, light poles
    const rowA = 3, rowB = depth - 8.5, bayW = 2.75;
    for (const [b0, b1] of [[rowA, rowA + 5.5], [rowB, rowB + 5.5]]) for (let t = 10; t + bayW <= L - 10; t += bayW) {
      const a = Q(t, b0), b = Q(t, b1), d = Q(t + 0.1, b1), c = Q(t + 0.1, b0);
      MK.quad([a[0], y + 0.004, a[1]], [c[0], y + 0.004, c[1]], [d[0], y + 0.004, d[1]], [b[0], y + 0.004, b[1]], TINT.white, LY.paint);
    }
    for (const t of [5, L - 5]) { const [x, z] = Q(t, depth / 2); I.add(treeId('palm-sabal'), x, y, z, H(x | 0, z | 0) * 6.28, 0.9, tint(x, z)); I.add('hedge', x, y, z, Math.atan2(-v[1], v[0])); }
    for (let t = 20; t < L - 10; t += 30) { const [x, z] = Q(t, depth / 2); I.add('fl-cobra-twin', x, y, z, Math.atan2(u[0], u[1])); lamp('fl-cobra-twin', x, y, z, u[0], u[1]); }
    // a hedge along the frontage, broken at the driveways
    for (let t = 1.25; t < L - 1; t += 2.5) { if (Math.abs(t - 18) < 6 || Math.abs(t - 62) < 6) continue; const [x, z] = Q(t, 0.8); if (lod < 2) I.add('hedge', x, LEVEL.ground, z, Math.atan2(-u[1], u[0])); }
  }

  // ---------------------------------------------------------------- the shore: seawalls, the promenade, mangroves, beaches
  NET.water.shore.inBox(R.x0 - 2, R.z0 - 2, R.x1 + 2, R.z1 + 2, (sg) => {
    const L = sg.line, i = sg.i, t = L.types[i], a = L.P[i], b = L.P[(i + 1) % L.P.length];
    const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; if (!own(mx, mz)) return;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < 0.1) return;
    let nx = -(b[1] - a[1]) / len, nz = (b[0] - a[0]) / len;
    if (W.isWater(mx + nx * 8, mz + nz * 8)) { nx = -nx; nz = -nz; }   // n: toward the land
    const zone = (NET.districts.at(mx + nx * 20, mz + nz * 20) || {});
    if (t === 'seawall') {
      // the wall: a cast cap over a face down into the water, along this edge (and to the next, mitred by the sweep)
      const prev = L.P[(i - 1 + L.P.length) % L.P.length], next = L.P[(i + 2) % L.P.length];
      const path = [[a[0], 0, a[1]], [b[0], 0, b[1]]];
      const pathO = path.map(p => p);   // profile x is +toward land when the path runs with land on its right (sweep's side)
      const sx = (b[1] - a[1]) / len, sz = -(b[0] - a[0]) / len, landOnSweep = sx * nx + sz * nz > 0;
      const prof = [[-0.25, LEVEL.water - 2.4], [-0.25, LEVEL.ground + 0.12], [-0.2, LEVEL.ground + 0.2], [0.35, LEVEL.ground + 0.2], [0.4, LEVEL.ground + 0.14], [0.4, LEVEL.ground]].map(([x, y]) => [landOnSweep ? x : -x, y]);
      ST.add(sweep(landOnSweep ? prof : prof.slice().reverse(), pathO, false), 0xc6bfb0, { rough: 0.85, grad: [0.45, LEVEL.water - 0.6, LEVEL.water + 0.9] });
      void prev; void next;
      // downtown's bayfront: the promenade (pavers raised to the walk), its balustrade, lamps, benches, palms
      if (!roadNear(mx, mz, 3) && !roadNear(mx + nx * 9, mz + nz * 9, 1) && (zone.id === 'bayfront' || (zone.zone && (zone.zone.startsWith('downtown') || zone.zone === 'theatre-district')) || NET.parkAt(mx + nx * 6, mz + nz * 6))) {
        const o0 = 0.4, o1 = 9.5, Pq = (p, o, yy) => [p[0] + nx * o, yy, p[1] + nz * o];
        S.quad(Pq(a, o0, LEVEL.walk), Pq(b, o0, LEVEL.walk), Pq(b, o1, LEVEL.walk), Pq(a, o1, LEVEL.walk), TINT.pavers, LY.pavers, [[0, 0], [len, 0], [len, o1], [0, o1]].map(([u, v]) => [u + hashStr(L.id) % 7 + i * len, v]));
        S.wall(Pq(a, o1, LEVEL.walk), Pq(b, o1, LEVEL.walk), Pq(b, o1, LEVEL.ground), Pq(a, o1, LEVEL.ground), TINT.granite, LY.granite, [nx, 0, nz]);
        S.quad(Pq(a, 0, LEVEL.ground + 0.2), Pq(b, 0, LEVEL.ground + 0.2), Pq(b, o0, LEVEL.walk), Pq(a, o0, LEVEL.walk), TINT.granite, LY.granite);
        const ry = Math.atan2(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / len, uz = (b[1] - a[1]) / len;
        for (let s = 1.25; s < len; s += 2.5) { const x = a[0] + ux * s + nx * 0.35, z = a[1] + uz * s + nz * 0.35; I.add('railing-promenade', x, LEVEL.walk, z, ry + Math.PI / 2); }
        // the rhythm by distance along the shore (not by edge): lamps every 18 m, a bench between, planters with palms
        // every 36 m, a granite band every 6 m in the paving, ladders down the wall every 54 m
        const cum = L.cum || (L.cum = (() => { const c = [0]; for (let k = 1; k <= L.P.length; k++) { const p0 = L.P[k - 1], p1 = L.P[k % L.P.length]; c.push(c[k - 1] + Math.hypot(p1[0] - p0[0], p1[1] - p0[1])); } return c; })());
        const c0 = cum[i], at = (d, o) => [a[0] + ux * (d - c0) + nx * o, a[1] + uz * (d - c0) + nz * o];
        for (let d = Math.ceil(c0 / 6) * 6; d < c0 + len; d += 6) { const p0 = at(d - 0.2, 0.4), p1 = at(d + 0.2, 0.4), p2 = at(d + 0.2, o1), p3 = at(d - 0.2, o1); MK.quad([p0[0], LEVEL.walk + 0.004, p0[1]], [p1[0], LEVEL.walk + 0.004, p1[1]], [p2[0], LEVEL.walk + 0.004, p2[1]], [p3[0], LEVEL.walk + 0.004, p3[1]], RGB(0xc9c1b4), LY.flags); }
        for (let d = Math.ceil(c0 / 18) * 18; d < c0 + len; d += 18) { const [x, z] = at(d, 1.3); I.add('fl-acorn', x, LEVEL.walk, z, 0); lamp('fl-acorn', x, LEVEL.walk, z, 0, 0); furnitureOK.push([x, z, 'fl-acorn']); const [bx, bz] = at(d, 8.2); I.add('bollard-lit', bx, LEVEL.walk, bz, 0); lamp('bollard-lit', bx, LEVEL.walk, bz, 0, 0); }
        for (let d = Math.ceil((c0 - 9) / 18) * 18 + 9; d < c0 + len; d += 18) { if (d < c0) continue; const [x, z] = at(d, 2.2); I.add('bench-fl', x, LEVEL.walk, z, Math.atan2(-nx, -nz)); furnitureOK.push([x, z, 'bench-fl']); }
        for (let d = Math.ceil((c0 - 4.5) / 36) * 36 + 4.5; d < c0 + len; d += 36) { if (d < c0) continue; const [x, z] = at(d, 6.6); I.add('planter-round', x, LEVEL.walk, z, 0); I.add(treeId('palm-royal'), x, LEVEL.walk + 0.6, z, H(Math.round(d), 3) * 6.28, 0.8 + H(Math.round(d), 4) * 0.3, tint(Math.round(d), 5)); furnitureOK.push([x, z, 'planter-round']); }
        for (let d = Math.ceil(c0 / 54) * 54 + 27; d < c0 + len; d += 54) { if (d < c0) continue; const [x, z] = at(d, -0.32); I.add('seawall-ladder', x, LEVEL.ground + 0.2, z, Math.atan2(nx, nz)); }
      }
    } else if (t === 'mangrove') {
      for (let s = 2; s < len; s += 6.5) {
        const k = Math.round(s * 10) + i * 1000 + hashStr(L.id); if (H(k, 1) < 0.25) continue;
        const off = -3.5 + H(k, 2) * 4.5, x = a[0] + (b[0] - a[0]) * s / len + nx * off, z = a[1] + (b[1] - a[1]) * s / len + nz * off;
        I.add(treeId('mangrove'), x, LEVEL.water + 0.15, z, H(k, 3) * 6.28, 0.7 + H(k, 4) * 0.6, tint(k, 6));
      }
    } else if (t === 'beach') {
      // dune fence along the dune's foot, sea oats on the dune, a coconut palm or a sea grape now and then behind
      const fa = [a[0] + nx * 34, a[1] + nz * 34], fb = [b[0] + nx * 34, b[1] + nz * 34], fl = Math.hypot(fb[0] - fa[0], fb[1] - fa[1]);
      if (lod < 2) for (let s = 1.25; s < fl; s += 2.5) { if (((i + Math.floor(s / 2.5)) % 14) === 0) continue; const x = fa[0] + (fb[0] - fa[0]) * s / fl, z = fa[1] + (fb[1] - fa[1]) * s / fl; if (!roadNear(x, z, 3)) I.add('fence-dune', x, terrainH(x, z), z, Math.atan2(fb[0] - fa[0], fb[1] - fa[1]) + Math.PI / 2); }
      for (let s = 3; s < len; s += 5) { const k = Math.round(s) + i * 100 + hashStr(L.id); const off = 38 + H(k, 1) * 18, x = a[0] + (b[0] - a[0]) * s / len + nx * off, z = a[1] + (b[1] - a[1]) * s / len + nz * off; if (roadNear(x, z, 2)) continue; I.add('sea-oats', x, terrainH(x, z), z, H(k, 2) * 6.28, 0.8 + H(k, 3) * 0.6, tint(k, 4)); if (H(k, 5) < 0.12) { const xx = x + nx * 14, zz = z + nz * 14; if (!roadNear(xx, zz, 4) && !lotNear(xx, zz)) I.add(treeId(H(k, 6) < 0.6 ? 'palm-coconut' : 'shrub'), xx, terrainH(xx, zz), zz, H(k, 7) * 6.28, 0.8 + H(k, 8) * 0.4, tint(k, 9)); } }
    } else if (t === 'reeds' || t === 'grass') {
      if (t === 'reeds') for (let s = 1; s < len; s += 2.2) { const k = Math.round(s * 10) + i * 977 + hashStr(L.id); const off = -1.5 + H(k, 1) * 2.5, x = a[0] + (b[0] - a[0]) * s / len + nx * off, z = a[1] + (b[1] - a[1]) * s / len + nz * off; I.add('sea-oats', x, LEVEL.water + 0.05, z, H(k, 2) * 6.28, 0.9 + H(k, 3) * 0.5, new THREE.Color(0.55, 0.7, 0.45)); }
    }
  });
  function roadNear(x, z, m) { let hit = false; NET.roadSegs.near(x, z, 26, (sg, d2) => { if (d2 < (sg.road.hw + m) ** 2) hit = true; }); return hit; }
  function lotNear(x, z) { for (const l of lots) if (geo.inBox(l.box, x, z, 1) && pip(l.whole || l.poly, x, z)) return true; return false; }

  // ---------------------------------------------------------------- marinas
  for (const site of map.sites.filter(s => s.kind === 'marina')) {
    const [sx, sz] = site.at; if (!near(sx, sz, 400)) continue;
    marina(site);
  }
  function marina(site) {
    // the shore point nearest the site, the way out to open water
    const [sx, sz] = site.at, near0 = W.shore.nearest(sx, sz, 600); if (!near0) return;
    const sg = near0.seg, t = near0.t, px = sg.ax + (sg.bx - sg.ax) * t, pz = sg.az + (sg.bz - sg.az) * t, l = Math.hypot(sg.bx - sg.ax, sg.bz - sg.az) || 1;
    let nx = -(sg.bz - sg.az) / l, nz = (sg.bx - sg.ax) / l; if (!W.isWater(px + nx * 10, pz + nz * 10)) { nx = -nx; nz = -nz; }
    const ux = -nz, uz = nx, r = rng(hashStr(site.id) + seed), fish = site.id === 'snapper-docks';
    const deckY = LEVEL.water + 1.0, ry = Math.atan2(nx, nz);
    const mainL = fish ? 60 : 150;
    // the main pier
    for (let s = 1.5; s < mainL; s += 3) { const x = px + nx * s, z = pz + nz * s; if (!own(x, z) || !W.isWater(x, z)) continue; I.add('dock-deck', x, deckY - 0.3, z, ry + Math.PI / 2); for (const o of [-1.1, 1.1]) if (Math.round(s / 3) % 2 === 0) I.add('dock-pile', x + ux * o, deckY - 0.3, z + uz * o, 0); }
    // finger piers either side, boats in the slips
    const boats = fish ? ['boat-trawler'] : ['boat-motor', 'boat-sail', 'boat-sail', 'boat-skiff', 'boat-motor'];
    for (let s = 18; s < mainL - 6; s += fish ? 26 : 13) for (const side of [1, -1]) {
      const bx = px + nx * s + ux * side * 1.5, bz = pz + nz * s + uz * side * 1.5;
      const fingerL = fish ? 0 : 11;
      for (let f = 1.5; f < fingerL; f += 3) { const x = bx + ux * side * f, z = bz + uz * side * f; if (!own(x, z) || !W.isWater(x, z)) continue; I.add('dock-deck', x, deckY - 0.35, z, ry, 0.6); if (Math.round(f) % 6 < 3) I.add('dock-pile', x + nx * 0.7, deckY - 0.3, z + nz * 0.7, 0); }
      for (const off of fish ? [0] : [-3.6, 3.6]) {
        if (r() < (fish ? 0.1 : 0.25)) continue;
        const kind = boats[Math.floor(r() * boats.length)], L = { 'boat-motor': 12, 'boat-sail': 10, 'boat-skiff': 7, 'boat-trawler': 18 }[kind];
        const x = bx + ux * side * (fish ? 4 : L / 2 + 1.2) + nx * off, z = bz + uz * side * (fish ? 4 : L / 2 + 1.2) + nz * off;
        if (!own(x, z) || !W.isWater(x, z)) continue;
        I.add(kind, x, LEVEL.water - 0.05, z, (fish ? ry : Math.atan2(ux * side, uz * side)) - Math.PI / 2 + (r() - 0.5) * 0.06);
      }
    }
  }

  // ---------------------------------------------------------------- parks
  for (const pk of NET.parks) {
    if (pk.box.x1 < R.x0 || pk.box.x0 > R.x1 || pk.box.z1 < R.z0 || pk.box.z0 > R.z1) continue;
    park(pk);
  }
  function park(pk) {
    const r = rng(hashStr(pk.id) + seed), P = pk.poly, bb = pk.box, downtownPad = pk.style === 'formal';
    const gy = downtownPad ? LEVEL.lot + 0.004 : LEVEL.ground;
    const okAt = (x, z, m = 2) => own(x, z) && pip(P, x, z) && !W.isWater(x, z) && !roadNear(x, z, m) && !NET.excluded(x, z, 1) && (pk.style !== 'beach' || true);
    const yAt = (x, z) => downtownPad ? gy : Math.max(gy, terrainH(x, z));
    const path = (pts, w, ly, tn) => {   // a ribbon path (closed or open) just over the ground
      for (let i = 0; i + 1 < pts.length; i++) {
        const a = pts[i], b = pts[i + 1], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (!own(m[0], m[1])) continue;
        if (!pip(P, m[0], m[1]) || W.isWater(m[0], m[1]) || roadNear(m[0], m[1], 0.5)) continue;
        const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l * w / 2, nz = dx / l * w / 2;
        const pa = i ? pts[i - 1] : a, pb2 = pts[i + 2] || b;
        const n0 = (() => { const ddx = b[0] - pa[0], ddz = b[1] - pa[1], ll = Math.hypot(ddx, ddz) || 1; return [-ddz / ll * w / 2, ddx / ll * w / 2]; })();
        const n1 = (() => { const ddx = pb2[0] - a[0], ddz = pb2[1] - a[1], ll = Math.hypot(ddx, ddz) || 1; return [-ddz / ll * w / 2, ddx / ll * w / 2]; })();
        const ya = yAt(a[0], a[1]) + 0.025, yb = yAt(b[0], b[1]) + 0.025;
        S.quad([a[0] + n0[0], ya, a[1] + n0[1]], [b[0] + n1[0], yb, b[1] + n1[1]], [b[0] - n1[0], yb, b[1] - n1[1]], [a[0] - n0[0], ya, a[1] - n0[1]], tn, ly);
        void nx; void nz;
      }
    };
    const cx = (bb.x0 + bb.x1) / 2, cz = (bb.z0 + bb.z1) / 2, wx = bb.x1 - bb.x0, wz = bb.z1 - bb.z0;
    if (pk.style === 'formal') {
      // Bryant-Park style: a ring path, a cross of paths to a fountain, rows of plane trees, an iron railing round it
      const ring = []; for (let k = 0; k <= 64; k++) { const t = k / 64 * Math.PI * 2, rx = wx / 2 - 9, rz = wz / 2 - 9, c = Math.cos(t), s = Math.sin(t), p = 6; ring.push([cx + Math.sign(c) * Math.pow(Math.abs(c), 2 / p) * rx, cz + Math.sign(s) * Math.pow(Math.abs(s), 2 / p) * rz]); }
      path(ring, 6, LY.pavers, TINT.pavers);
      path([[cx - wx / 2 + 2, cz], [cx - 16, cz]], 6, LY.pavers, TINT.pavers); path([[cx + 16, cz], [cx + wx / 2 - 2, cz]], 6, LY.pavers, TINT.pavers);
      path([[cx, cz - wz / 2 + 2], [cx, cz - 16]], 6, LY.pavers, TINT.pavers); path([[cx, cz + 16], [cx, cz + wz / 2 - 2]], 6, LY.pavers, TINT.pavers);
      const plaza = []; for (let k = 0; k <= 48; k++) { const t = k / 48 * Math.PI * 2; plaza.push([cx + Math.cos(t) * 13, cz + Math.sin(t) * 13]); }
      if (own(cx, cz)) { const ctr = [cx, gy + 0.025, cz]; for (let k = 0; k < 48; k++) S.tri(ctr, [plaza[k][0], gy + 0.025, plaza[k][1]], [plaza[k + 1][0], gy + 0.025, plaza[k + 1][1]], TINT.pavers, LY.pavers); I.add('fountain', cx, gy + 0.025, cz, 0); }
      for (const k of [0, 1, 2, 3]) { const t = k * Math.PI / 2 + Math.PI / 4, x = cx + Math.cos(t) * 17, z = cz + Math.sin(t) * 17; if (own(x, z)) I.add('flower-bed', x, gy, z, t); }
      for (let k = 0; k < 64; k += 2) { const [x, z] = ring[k], [x2, z2] = ring[k + 1], dx = x2 - x, dz = z2 - z, l = Math.hypot(dx, dz) || 1; for (const s of [1, -1]) { const tx = x - dz / l * 4.8 * s, tz = z + dx / l * 4.8 * s; if (own(tx, tz) && pip(P, tx, tz)) I.add(treeId('tree-street'), tx, gy, tz, r() * 6.28, 0.9 + r() * 0.3, tint(k, s)); } if (k % 4 === 0 && own(x, z)) { I.add('bench-nyc', x - dz / l * 3.6, gy + 0.025, z + dx / l * 3.6, Math.atan2(dz, -dx) * 0 + Math.atan2(-dz / l, dx / l) + Math.PI / 2); I.add('park-lamp', x + dz / l * 3.4, gy + 0.025, z - dx / l * 3.4, 0); lamp('park-lamp', x + dz / l * 3.4, gy + 0.025, z - dx / l * 3.4, 0, 0); } }
      // the railing round the edge (gaps at the four paths)
      for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L; for (let s = 1.25; s < L - 1; s += 2.5) { const x = a[0] + ux * s - uz * -0.6, z = a[1] + uz * s + ux * -0.6; if (Math.abs(x - cx) < 4 || Math.abs(z - cz) < 4) continue; if (own(x, z) && lod < 2) I.add('fence-iron', x, gy, z, Math.atan2(-uz, ux)); } }
      return;
    }
    if (pk.style === 'beach') {
      // lifeguard towers along the beach, umbrellas on the sand, a boardwalk over the dune
      for (let x = bb.x0; x < bb.x1; x += 9) for (let z = bb.z0; z < bb.z1; z += 9) {
        const jx = x + r() * 9, jz = z + r() * 9; if (!own(jx, jz) || !pip(P, jx, jz)) continue;
        const sh = W.shoreAt(jx, jz, 90); if (sh.type !== 'beach' || sh.d < 4) continue;
        if (sh.d < 26 && r() < 0.07) I.add('beach-umbrella', jx, terrainH(jx, jz), jz, r() * 6.28);
        if (sh.d > 18 && sh.d < 22 && Math.round(jz / 120) % 1 === 0 && r() < 0.05) I.add('lifeguard-tower', jx, terrainH(jx, jz), jz, Math.atan2(jx - (jx + 1), 0) + Math.PI / 2);
      }
      return;
    }
    // bay / neighbourhood / golf / wild: paths, the set pieces, trees
    if (pk.style === 'bay' || pk.style === 'neighbourhood') {
      const loop = []; for (let k = 0; k <= 72; k++) { const t = k / 72 * Math.PI * 2; loop.push([cx + Math.cos(t) * (wx / 2 - 14) * (1 + 0.08 * Math.sin(t * 3 + 1)), cz + Math.sin(t) * (wz / 2 - 14) * (1 + 0.08 * Math.cos(t * 2))]); }
      path(loop, pk.style === 'bay' ? 4 : 2.5, LY.flags, TINT.concrete);
      const spots = pk.style === 'bay' ? [['bandstand', 0.2, -0.25], ['fountain', 0.05, 0.1], ['playground', -0.2, 0.32], ['picnic-table', 0.25, 0.3]] : [['playground', -0.18, -0.15], ['picnic-table', 0.2, -0.2], ['picnic-table', 0.25, -0.05], ['backstop', 0.15, 0.2]];
      for (const [id, fx, fz] of spots) { const x = cx + fx * wx, z = cz + fz * wz; if (okAt(x, z, 4)) I.add(id, x, yAt(x, z), z, id === 'backstop' ? Math.PI : r() * 0.4); if (id === 'backstop' && own(x, z)) { const dia = []; const hx = x, hz = z - 0; for (let k = 0; k <= 24; k++) { const t = -Math.PI / 4 + k / 24 * Math.PI / 2; dia.push([hx + Math.sin(t) * 28 * 0, hz]); } const C0 = [x, z + 1], pts = [[x, z + 1], [x - 19, z + 20], [x, z + 39], [x + 19, z + 20]]; const yy = yAt(x, z) + 0.02; for (const [a, b, c] of [[0, 1, 2], [0, 2, 3]]) S.tri([pts[a][0], yy, pts[a][1]], [pts[b][0], yy, pts[b][1]], [pts[c][0], yy, pts[c][1]], TINT.clay, LY.sand); void C0; void dia; } }
      for (let k = 0; k < 72; k += 6) { const [x, z] = loop[k]; if (okAt(x + 3, z, 1)) { I.add('bench-fl', x + 3, yAt(x, z), z, r() * 6.28); } if (k % 12 === 0 && okAt(x - 3, z, 1)) { I.add('park-lamp', x - 3, yAt(x, z), z, 0); lamp('park-lamp', x - 3, yAt(x, z), z, 0, 0); } }
    }
    const dens = { bay: 380, neighbourhood: 260, golf: 900, wild: 300 }[pk.style] || 400;
    const n = Math.min(lod ? 600 : 1500, Math.round(wx * wz / dens));
    const species = { bay: ['oak-live', 'oak-live', 'palm-royal', 'palm-sabal', 'palm-coconut', 'shrub'], neighbourhood: ['oak-live', 'oak-live', 'palm-sabal', 'shrub'], golf: ['palm-royal', 'oak-live', 'pine-slash', 'palm-sabal'], wild: ['pine-slash', 'pine-slash', 'palm-sabal', 'shrub', 'palmetto', 'palmetto', 'oak-live'] }[pk.style] || ['oak-live'];
    // a stable grid of candidate spots (so chunk edges do not change the result)
    const step = Math.sqrt(dens);
    for (let gx = Math.floor(bb.x0 / step); gx <= Math.floor(bb.x1 / step); gx++) for (let gz = Math.floor(bb.z0 / step); gz <= Math.floor(bb.z1 / step); gz++) {
      const h = hash2(gx, gz, hashStr(pk.id) + seed), x = (gx + hash2(gx, gz, 1)) * step, z = (gz + hash2(gx, gz, 2)) * step;
      if (!okAt(x, z, 3)) continue;
      if (pk.style === 'bay' || pk.style === 'neighbourhood') { if (Math.hypot((x - cx) / (wx / 2 - 14), (z - cz) / (wz / 2 - 14)) > 0.85 && Math.hypot((x - cx) / (wx / 2 - 14), (z - cz) / (wz / 2 - 14)) < 1.15) continue; if (Math.abs(x - (cx + 0.15 * wx)) < 22 && z > cz + 0.2 * wz - 4 && z < cz + 0.2 * wz + 42 && pk.style === 'neighbourhood') continue; }
      if (pk.style === 'golf' && h < 0.55) continue;
      const sp = species[Math.floor(h * species.length)];
      I.add(sp === 'palmetto' ? 'palmetto' : treeId(sp), x, yAt(x, z), z, hash2(gx, gz, 3) * 6.28, 0.75 + hash2(gx, gz, 4) * 0.5, tint(gx, gz));
    }
    void n;
  }

  // ---------------------------------------------------------------- open land: a sparse scatter of trees outside the lots
  {
    const step = lod === 2 ? 60 : 34;
    for (let gx = Math.floor(R.x0 / step); gx <= Math.floor(R.x1 / step); gx++) for (let gz = Math.floor(R.z0 / step); gz <= Math.floor(R.z1 / step); gz++) {
      const x = (gx + hash2(gx, gz, 11 + seed)) * step, z = (gz + hash2(gx, gz, 12 + seed)) * step;
      if (!own(x, z)) continue;
      const D = NET.districts.at(x, z); if (!D) continue;
      const zone = D.zone; if (zone.startsWith('downtown') || zone === 'theatre-district' || zone === 'park' || zone === 'industrial') continue;
      if (W.isWater(x, z) || NET.excluded(x, z, 2) || NET.parkAt(x, z, 2) || roadNear(x, z, 3) || lotNear(x, z)) continue;
      const sh = W.shoreAt(x, z, 40); if (sh.d < 6) continue;
      const h = hash2(gx, gz, 13 + seed);
      const sp = zone === 'fl-resort' || zone === 'fl-waterfront' ? (h < 0.5 ? 'palm-coconut' : h < 0.8 ? 'palm-sabal' : 'shrub') : (h < 0.45 ? 'oak-live' : h < 0.7 ? 'palm-sabal' : h < 0.85 ? 'pine-slash' : 'shrub');
      I.add(treeId(sp), x, terrainH(x, z), z, h * 6.28, 0.7 + hash2(gx, gz, 14) * 0.5, tint(gx, gz));
    }
  }

  // ---------------------------------------------------------------- TERRAIN AND WATER
  function terrainH(x, z) {
    const sh = W.shoreAt(x, z, 90), d = sh.d, t = sh.type, w = LEVEL.water, g = LEVEL.ground;
    if (d >= 90) return g;
    if (t === 'seawall') return d > 0 ? g : -2.6;
    if (t === 'beach') { if (d > 0) return w + (g + 0.15 - w) * smooth(d / 32) + 0.7 * Math.exp(-(((d - 44) / 11) ** 2)) - 0.15 * smooth((d - 60) / 20); return Math.max(-5, w + d * 0.04); }
    if (t === 'mangrove') return d > 0 ? w + 0.2 + (g - w - 0.2) * smooth(d / 12) : Math.max(-2.2, w - 0.12 + d * 0.05);
    if (d > 0) return w + 0.15 + (g - w - 0.15) * smooth(d / 6);
    return Math.max(t === 'creek' ? -1.8 : -3.5, w + d * 0.35);
  }
  const terrainLayer = (x, z, h, sh) => {
    if (sh.d < 0 || h < LEVEL.water + 0.05) return sh.type === 'beach' || sh.kind === 'gulf' ? LY.sand : LY.mud;
    if (sh.type === 'beach' && sh.d < 75) return LY.sand;
    if ((sh.type === 'mangrove' || sh.type === 'reeds') && sh.d < 5) return LY.mud;
    const D = NET.districts.at(x, z), zone = D ? D.zone : '';
    if (zone.startsWith('downtown') || zone === 'theatre-district') return LY.pavers;
    if (zone === 'industrial') return LY.gravel;
    if (zone === 'fl-resort' && hash2(Math.floor(x / 9), Math.floor(z / 9), 5) < 0.3) return LY.sand;
    return LY.grass;
  };
  const TSTEP = [6, 12, 24][lod] || 6;
  const nxC = Math.max(1, Math.ceil((R.x1 - R.x0) / TSTEP)), nzC = Math.max(1, Math.ceil((R.z1 - R.z0) / TSTEP));
  const gxs = Array.from({ length: nxC + 1 }, (_, i) => Math.min(R.x1, R.x0 + i * TSTEP)), gzs = Array.from({ length: nzC + 1 }, (_, j) => Math.min(R.z1, R.z0 + j * TSTEP));
  const TH = new Float32Array((nxC + 1) * (nzC + 1)), TL = new Uint8Array(TH.length), EX = new Uint8Array(TH.length);
  for (let j = 0; j <= nzC; j++) for (let i = 0; i <= nxC; i++) {
    const x = gxs[i], z = gzs[j], k = j * (nxC + 1) + i, sh = W.shoreAt(x, z, 90);
    let h = terrainH(x, z);
    // never under a road on land (its ribbons would float), never over one
    if (h < LEVEL.ground - 0.01 && sh.d > -20) { let lift = false; NET.roadSegs.near(x, z, 30, (sg, d2) => { if (d2 < (sg.road.hw + 4) ** 2 && !sg.road.raised(sg.road.L.cum[sg.i])) lift = true; }); if (lift) h = LEVEL.ground; }
    TH[k] = Math.min(h, LEVEL.ground + 1.2); TL[k] = terrainLayer(x, z, h, sh); EX[k] = NET.excluded(x, z, -0) ? 1 : 0;
  }
  const T3 = new Surf(), WP = [], WD = [];
  const terrTint = { [LY.grass]: TINT.grass, [LY.sand]: TINT.sand, [LY.mud]: TINT.mud, [LY.pavers]: TINT.plaza, [LY.gravel]: TINT.gravel };
  for (let j = 0; j < nzC; j++) for (let i = 0; i < nxC; i++) {
    const ks = [j * (nxC + 1) + i, j * (nxC + 1) + i + 1, (j + 1) * (nxC + 1) + i + 1, (j + 1) * (nxC + 1) + i];
    if (ks.every(k => EX[k])) continue;
    const pts = ks.map((k, q) => [gxs[i + (q === 1 || q === 2 ? 1 : 0)], TH[k], gzs[j + (q >= 2 ? 1 : 0)]]);
    // the two layers of the cell: the commonest and the next
    const cnt = new Map(); for (const k of ks) cnt.set(TL[k], (cnt.get(TL[k]) || 0) + 1);
    const ord = [...cnt.entries()].sort((p, q) => q[1] - p[1] || p[0] - q[0]), la = ord[0][0], lb = ord[1] ? ord[1][0] : la;
    const bl = ks.map(k => TL[k] === la ? 0 : TL[k] === lb ? 1 : 0.5);
    const tn = terrTint[la] || TINT.grass;
    for (const [a, b, c] of [[0, 1, 2], [0, 2, 3]]) T3.tri(pts[a], pts[b], pts[c], tn, la, null, lb, [bl[a], bl[b], bl[c]]);
    // water over any cell that dips under it
    if (ks.some(k => TH[k] < LEVEL.water + 0.02)) {
      for (const [a, b, c] of [[0, 1, 2], [0, 2, 3]]) for (const q of [a, c, b]) { WP.push(pts[q][0], LEVEL.water, pts[q][2]); WD.push(Math.max(0, LEVEL.water - TH[ks[q]])); }
    }
  }
  // the terrain's normals: smooth them (shared positions) so the beaches and banks shade softly
  smoothNormals(T3);

  // ---------------------------------------------------------------- MESHES
  const group = new THREE.Group(); group.name = `city ground ${R.x0},${R.z0}`;
  const meshes = [], ownedGeoms = [];
  const addMesh = (geo2, mat, name, order = 0) => { if (!geo2.attributes.position || !geo2.attributes.position.count) { geo2.dispose(); return null; } const m = new THREE.Mesh(geo2, mat); m.name = name; m.renderOrder = order; m.matrixAutoUpdate = false; m.updateMatrix(); group.add(m); meshes.push(m); ownedGeoms.push(geo2); return m; };
  addMesh(T3.geometry(), surfaceMaterial('terrain'), 'terrain');
  addMesh(S.geometry(), surfaceMaterial('ground'), 'surfaces');
  addMesh(MK.geometry(), surfaceMaterial('paint'), 'markings', 1);
  if (WP.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(WP, 3)); g.setAttribute('aDepth', new THREE.Float32BufferAttribute(WD, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); addMesh(g, waterMaterial(), 'water'); }
  if (ST.parts.length) addMesh(ST.build(), M.kit, 'structures');
  // the instanced pieces
  const famCount = {};
  for (const [id, L] of I.m) {
    const info = pieceInfo(id), geom = geometryOf(id), mat = info.tree ? M.tree : M.kit;
    const im = new THREE.InstancedMesh(geom, mat, L.length); im.name = 'kit: ' + id;
    let tinted = false;
    L.forEach((q, i) => { im.setMatrixAt(i, q.m); if (q.c) tinted = true; });
    if (tinted) L.forEach((q, i) => im.setColorAt(i, q.c || new THREE.Color(1, 1, 1)));
    im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); im.computeBoundingBox && im.computeBoundingBox();
    group.add(im); meshes.push(im);
    famCount[info.family] = (famCount[info.family] || 0) + L.length;
  }
  // the street-name blades: one instanced mesh, each its name's rect
  if (BL.length) {
    const g = new THREE.BoxGeometry(0.95, 0.2, 0.02); const uv = g.attributes.uv; // all faces show the name (the edges are tiny)
    const im = new THREE.InstancedMesh(g, M.blade.clone(), BL.length); im.material.map = nameRect.tex; im.material.onBeforeCompile = M.blade.onBeforeCompile; im.material.customProgramCacheKey = M.blade.customProgramCacheKey;
    const rects = new Float32Array(BL.length * 4);
    BL.forEach((b, i) => { im.setMatrixAt(i, T(b.x, b.y, b.z, b.ry)); const rc = nameRect.rect.get(b.name) || [0, 0, 0.01, 0.01]; rects.set(rc, i * 4); });
    g.setAttribute('aRect', new THREE.InstancedBufferAttribute(rects, 4));
    im.name = 'kit: name blades'; group.add(im); meshes.push(im); ownedGeoms.push(g); void uv;
    famCount.sign = (famCount.sign || 0) + BL.length;
  }
  // the decals: one instanced mesh, each its cell of the decal atlas
  if (DC.length) {
    const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), D = decalAtlas(), rects = new Float32Array(DC.length * 4);
    const im = new THREE.InstancedMesh(g, D.mat, DC.length); im.name = 'kit: ground decals'; im.renderOrder = 2;
    DC.forEach((d, i) => { im.setMatrixAt(i, T(d.x, d.y, d.z, d.ry, 0, 0, d.sx, 1, d.sz)); rects.set(decalRect(d.kind), i * 4); });
    g.setAttribute('aRect', new THREE.InstancedBufferAttribute(rects, 4)); group.add(im); meshes.push(im); ownedGeoms.push(g);
    famCount.decal = DC.length;
  }
  // the signal lenses: one instanced mesh, coloured per instance (the hook traffic.js drives)
  let lensMesh = null;
  if (LENS.length) {
    const g = new THREE.CircleGeometry(0.115, 16);
    lensMesh = new THREE.InstancedMesh(g, M.lens, LENS.length); lensMesh.name = 'kit: signal lenses';
    LENS.forEach((l, i) => { lensMesh.setMatrixAt(i, T(l.x, l.y, l.z, l.ry)); lensMesh.setColorAt(i, new THREE.Color(0x1a1a1a)); });
    group.add(lensMesh); meshes.push(lensMesh); ownedGeoms.push(g);
  }
  const LIT = { red: new THREE.Color(4, 0.25, 0.15), amber: new THREE.Color(4, 2.2, 0.2), green: new THREE.Color(0.3, 4, 1.6) }, DARK = { red: new THREE.Color(0.18, 0.04, 0.03), amber: new THREE.Color(0.2, 0.12, 0.02), green: new THREE.Color(0.03, 0.15, 0.08) };
  const setSignal = (i, state) => { const sg = signals[i]; if (!sg || !lensMesh || sg.lens.red === undefined) { if (sg) sg.state = state; return !!sg; } for (const c of ['red', 'amber', 'green']) lensMesh.setColorAt(sg.lens[c], c === state ? LIT[c] : DARK[c]); sg.state = state; lensMesh.instanceColor.needsUpdate = true; return true; };
  signals.forEach((sg, i) => setSignal(i, (sg.arm % 2) ? 'red' : 'green'));
  // the lamps' pools on the ground
  let glowMesh = null;
  if (lights.length) {
    const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    glowMesh = new THREE.InstancedMesh(g, M.glow, lights.length); glowMesh.name = 'kit: lamp pools'; glowMesh.renderOrder = 3;
    lights.forEach((l, i) => { const gy = groundY(l.x, l.z); glowMesh.setMatrixAt(i, T(l.x, gy + 0.03, l.z, 0, 0, 0, l.r * 3.2, 1, l.r * 3.2)); glowMesh.setColorAt(i, new THREE.Color(l.col).multiplyScalar(0.42 * l.dim)); });
    group.add(glowMesh); meshes.push(glowMesh); ownedGeoms.push(g);
  }
  function groundY(x, z) { let y = LEVEL.ground; NET.roadSegs.near(x, z, 30, (sg, d2, t) => { const r = sg.road, s = r.L.cum[sg.i] + t * (r.L.cum[sg.i + 1] - r.L.cum[sg.i]), d = Math.sqrt(d2); if (d < r.hr + 0.2) y = Math.max(y, r.elev(s)); else if (d < r.hw) y = Math.max(y, r.elev(s) + 0.15); }); return y; }

  // ---------------------------------------------------------------- stats
  let tris = 0, draws = 0, inst = 0;
  for (const m of meshes) { const g = m.geometry, t = (g.index ? g.index.count : g.attributes.position.count) / 3; if (m.isInstancedMesh) { tris += t * m.count; inst += m.count; } else tris += t; draws++; }
  const stats = { ms: Math.round(performance.now() - t0), tris: Math.round(tris), drawCalls: draws, instances: inst, byFamily: famCount, pieceTypes: I.m.size, roads: ROADS.size, junctions: NET.junctions.filter(J => own(J.x, J.z)).length, lots: lotsOwned.length, signals: signals.length, lamps: lights.length, terrainCells: nxC * nzC, waterTris: WP.length / 9 };
  return {
    group, region: R, seed, lod, lots: lotsOwned, signals, setSignal, lensMesh, stats,
    debug: { ...dbg, furniture: I.items, furnitureOK, lights },
    dispose() { for (const g of ownedGeoms) g.dispose(); for (const m of meshes) { if (m.isInstancedMesh) m.dispose(); } group.clear(); group.removeFromParent(); },
  };
}

function smoothNormals(A) {
  const key = (i) => `${Math.round(A.p[i] * 10)},${Math.round(A.p[i + 2] * 10)}`, acc = new Map();
  for (let i = 0; i < A.p.length; i += 3) { const k = key(i); let v = acc.get(k); if (!v) acc.set(k, v = [0, 0, 0]); v[0] += A.n[i]; v[1] += A.n[i + 1]; v[2] += A.n[i + 2]; }
  for (let i = 0; i < A.p.length; i += 3) { const v = acc.get(key(i)), l = Math.hypot(...v) || 1; A.n[i] = v[0] / l; A.n[i + 1] = v[1] / l; A.n[i + 2] = v[2] / l; }
}

// the ground's height at a point (a walking camera, a person, a car): the road's deck or walk where there is one, else the land
export function groundHeight(map, x, z) {
  const NET = prepare(map); let y = null;
  NET.roadSegs.near(x, z, 30, (sg, d2, t) => { const r = sg.road, s = r.L.cum[sg.i] + t * (r.L.cum[sg.i + 1] - r.L.cum[sg.i]), d = Math.sqrt(d2); if (NET.excluded(x, z)) return; if (d < r.hr) y = Math.max(y ?? -99, r.elev(s)); else if (d < r.hw && !r.C.noWalk) y = Math.max(y ?? -99, r.elev(s) + 0.15); });
  if (y !== null) return y;
  for (const l of NET.blockLots) if (l.kind !== 'existing' && geo.inBox(l.box, x, z) && pip(l.poly, x, z)) return LEVEL.lot;
  const sh = NET.water.shoreAt(x, z, 90);
  return sh.d < 0 ? LEVEL.water : LEVEL.ground;
}

// ---------------------------------------------------------------- THE CATALOGUE (for the preview page)
export function catalogue() {
  const fam = {}; for (const p of pieceList()) { (fam[p.family] ||= []).push(p); }
  return fam;
}
export const materialsOf = materials;
