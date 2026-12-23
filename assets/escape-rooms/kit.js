// THE ESCAPE ROOMS' KIT: the materials (one shader for every room and the building, lit by the room's own eight lamps, so the
// look does not depend on the theatre's rig), shaped geometry filed by material and merged, the print page, lamps, screens,
// light in the air, the wall skins and soft goods every set has, and the room's shell. The contract is docs/escape-rooms/room-module.md:
// add to this file, never rename. three is handed in; nothing here reads a clock.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const ASSETS = new URL('../', import.meta.url).href;
export const NL = 8;

/* ---------------------------------------------------------------- textures shared by every kit (counted, freed with the last one) */
const SH = { tex: {}, users: 0, fonts: null, imgs: {}, onImage: null };
const cnv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const loadImg = url => (SH.imgs[url] ??= new Promise(res => { const im = new Image(); im.onload = () => (im.decode ? im.decode() : Promise.resolve()).then(() => res(im), () => res(im)); im.onerror = () => { console.warn('escape kit: missing ' + url); res(null); }; im.src = url; }));
const FONTS = [['ESC Limelight', 'Limelight-Regular'], ['ESC Oswald', 'Oswald-Variable'], ['ESC Playfair', 'PlayfairDisplay-Variable'], ['ESC Yellowtail', 'Yellowtail-Regular'], ['ESC Bebas', 'BebasNeue-Regular'], ['ESC Rye', 'Rye-Regular'], ['ESC Abril', 'AbrilFatface-Regular']];
function fonts() { return SH.fonts ??= Promise.all(FONTS.map(([n, f]) => { const F = new FontFace(n, `url(${ASSETS}city/signs/fonts/${f}.ttf)`); return F.load().then(x => { document.fonts.add(x); }, () => console.warn('escape kit: font ' + f)); })); }
export const FONT = { serif: '"ESC Playfair", Georgia, serif', sans: '"ESC Oswald", "Arial Narrow", sans-serif', mono: '"Courier New", monospace', hand: '"ESC Yellowtail", cursive', deco: '"ESC Limelight", serif', stencil: '"ESC Bebas", Impact, sans-serif', west: '"ESC Rye", serif', fat: '"ESC Abril", serif' };

/* ---------------------------------------------------------------- the shader */
const VERT = `
centroid varying vec3 vP; centroid varying vec3 vN; centroid varying vec3 vC; centroid varying vec2 vUv2; centroid varying vec3 vO; flat varying vec4 vA; flat varying vec4 vB;
uniform mat4 uInv; uniform vec4 uTab[NT];
#ifdef TABLE
attribute float aK;
#else
uniform float uK; uniform float uRough, uMetal, uGrime;
#endif
#ifdef BILL
uniform vec2 uBill;
#endif
void main() {
  vec3 p = position; vec3 n = normal; mat4 m = modelMatrix;
  #ifdef USE_INSTANCING
    m = m * instanceMatrix;
  #endif
  vC = vec3(1.0);
  #ifdef USE_COLOR
    vC *= color;
  #endif
  #ifdef USE_INSTANCING_COLOR
    vC *= instanceColor;
  #endif
  #ifdef TABLE
    int k = int(aK + 0.5) * 2; vA = uTab[k]; vB = uTab[k + 1];
  #else
    int k = int(uK + 0.5) * 2; vA = uTab[k]; vB = uTab[k + 1]; vA.z = uRough; vA.w = uMetal; vB.y = uGrime;
  #endif
  vUv2 = uv; vO = p;
  #ifdef BILL
    vec4 c = viewMatrix * m * vec4(0.0, 0.0, 0.0, 1.0); float s = length(m[0].xyz);
    c.xy += p.xy * s; c.z += 0.02; vP = c.xyz; vN = vec3(0.0, 0.0, 1.0); gl_Position = projectionMatrix * c;
  #else
    vec4 w = m * vec4(p, 1.0); vP = (uInv * w).xyz; vN = normalize(mat3(uInv) * mat3(m) * n); gl_Position = projectionMatrix * viewMatrix * w;
  #endif
}`;
// (rooms 4 to 6 put a relief of their own in by replacing the text `texture(uNorA, vec3(vUv2, max(vA.y, 0.0))).xyz`: leave that expression as it is)
const FRAG = `
precision highp sampler2DArray;
centroid varying vec3 vP; centroid varying vec3 vN; centroid varying vec3 vC; centroid varying vec2 vUv2; centroid varying vec3 vO; flat varying vec4 vA; flat varying vec4 vB;
uniform vec3 uColor; uniform float uGlow, uOpacity;
uniform sampler2D uMap; uniform sampler2DArray uScan; uniform sampler2DArray uNorA;
uniform vec3 uUp, uDn; uniform float uAmb, uHouse, uLampK; uniform vec3 uBox; uniform mat4 uInv;
uniform vec4 uLP[${NL}]; uniform vec3 uLC[${NL}]; uniform vec4 uLD[${NL}]; uniform float uLS[${NL}];
float h3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vnoise(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
vec3 studio(vec3 R, float r, vec3 up, vec3 dn) {       // what a shiny thing mirrors: a soft room with two long windows of light in it
  vec3 c = mix(dn, up, smoothstep(-0.5 - r, 0.5 + r, R.y)); float L = dot(up, vec3(0.4));
  float a = (R.y - 0.42 + 0.12 * sin(R.x * 3.0 + R.z * 2.0)) / (0.09 + 0.5 * r), b = (dot(R, normalize(vec3(0.75, 0.15, 0.6))) - 0.86) / (0.05 + 0.45 * r), d = (dot(R, normalize(vec3(-0.7, 0.05, -0.65))) - 0.9) / (0.05 + 0.4 * r);
  return c * 0.75 + up * (1.5 * exp(-a * a) + 1.2 * exp(-b * b) + 0.8 * exp(-d * d)) + vec3(L * 0.05);
}
void main() {
  vec4 tx = vec4(1.0);
  #ifdef MAP
    tx = texture2D(uMap, vUv2);
  #else
    #ifndef UNLIT
      vec3 q3 = vec3(vUv2, max(vA.x, 0.0)); float sc = texture(uScan, q3).r; if (vA.x > -0.5) tx.rgb = vec3(sc * sc * (sc * 0.305 + 0.682) + sc * 0.0125);
    #endif
  #endif
  #ifdef UNLIT
    vec3 col = uColor * vC * tx.rgb * uGlow; float al = uOpacity * tx.a;
    if (al < 0.004) discard;
  #else
  vec3 N = normalize(vN); vec3 cam = (uInv * vec4(cameraPosition, 1.0)).xyz, V = normalize(cam - vP);
  if (dot(N, V) < 0.0 && !gl_FrontFacing) N = -N;
  vec3 Ng = N;
  #ifdef NMAP
    vec3 dp1 = dFdx(vP), dp2 = dFdy(vP); vec2 du1 = dFdx(vUv2), du2 = dFdy(vUv2);
    vec3 p2 = cross(dp2, N), p1 = cross(N, dp1); vec3 T = p2 * du1.x + p1 * du2.x, B = p2 * du1.y + p1 * du2.y; float mx = max(dot(T, T), dot(B, B));
    vec3 nt = texture(uNorA, vec3(vUv2, max(vA.y, 0.0))).xyz;
    if (mx > 1e-12 && vA.y > -0.5) { float iv = inversesqrt(mx); vec3 t = nt * 2.0 - 1.0; t.xy *= vB.x; N = normalize(mat3(T * iv, B * iv, N) * t); }
  #endif
  vec3 alb = uColor * vC * tx.rgb; float g = vnoise(vO * 2.3) * 0.6 + vnoise(vO * 9.1) * 0.4; float uGrime = vB.y, uMetal = vA.w; alb *= 1.0 + uGrime * (g - 0.62);
  float ro = clamp(vA.z + uGrime * 0.5 * (g - 0.5), 0.05, 1.0), al = uOpacity * tx.a;
  if (al < 0.004) discard;
  // the corners of the room are darker: how near the floor, the walls, by what the surface can see of them
  float ao = 1.0;
  if (uBox.x > 0.0 && vP.x > -0.02 && vP.x < uBox.x + 0.02 && vP.z > -0.02 && vP.z < uBox.z + 0.02) {
    vec3 a = abs(Ng); ao *= 1.0 - 0.42 * exp(-max(vP.y, 0.0) / 0.16) * (1.0 - a.y);
    ao *= 1.0 - 0.40 * (exp(-vP.x / 0.22) + exp(-(uBox.x - vP.x) / 0.22)) * (1.0 - a.x); ao *= 1.0 - 0.40 * (exp(-vP.z / 0.22) + exp(-(uBox.z - vP.z) / 0.22)) * (1.0 - a.z);
  }
  vec3 up = uUp * uAmb + vec3(0.95, 0.97, 1.0) * uHouse, dn = uDn * uAmb + vec3(0.45, 0.43, 0.40) * uHouse;
  vec3 F0 = mix(vec3(0.04), alb, uMetal), dif = alb * (1.0 - uMetal); float nv = max(dot(N, V), 0.02);
  vec3 F = F0 + (max(vec3(1.0 - ro), F0) - F0) * pow(1.0 - nv, 5.0);
  vec3 lit = mix(dn, up, N.y * 0.5 + 0.5) * ao; vec3 seen = vec3(0.0); float a2 = ro * ro * ro * ro + 1e-4;
  vec3 sum = up;
  for (int i = 0; i < ${NL}; i++) {
    if (uLC[i].r + uLC[i].g + uLC[i].b < 0.002) continue;
    vec3 Lv = uLP[i].xyz - vP; float d = length(Lv); if (d > uLP[i].w) continue; vec3 L = Lv / max(d, 1e-3);
    float w = d / uLP[i].w; w *= w; w = clamp(1.0 - w * w, 0.0, 1.0); float at = w * w * 1.35 / (d * d + 0.35);
    if (uLD[i].w > -1.5) at *= smoothstep(uLD[i].w, uLS[i], dot(-L, uLD[i].xyz));
    if (at < 1e-4) continue;
    float nl = max(dot(N, L), 0.0); vec3 H = normalize(L + V); float nh = max(dot(N, H), 0.0), q = nh * nh * (a2 - 1.0) + 1.0;
    float D = a2 / (3.14159 * q * q), k = (ro + 1.0) * (ro + 1.0) * 0.125, G = 1.0 / (4.0 * (nl * (1.0 - k) + k) * (nv * (1.0 - k) + k));
    vec3 c = uLC[i] * at * uLampK; lit += c * (nl * 0.92 + 0.05) * mix(1.0, ao, 0.5); seen += c * nl * min(D * G, 6.0) * (F0 + (1.0 - F0) * pow(1.0 - max(dot(H, V), 0.0), 5.0)); sum += c * 0.22;
  }
  vec3 R = reflect(-V, N); seen += studio(R, ro, sum, dn + sum * 0.12) * F * ao * (1.0 - 0.45 * ro);
  vec3 col = dif * lit + seen + uGlow * alb;
  #ifdef GLASSY
    al = clamp(al + dot(seen, vec3(0.4)), 0.0, 1.0);
  #endif
  #endif
  gl_FragColor = vec4(col, al);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/* ---------------------------------------------------------------- materials: [grey scan, normal, tile (m), rough, metal, normal strength, grime, contrast of the scan, extra] */
const US = 'understudy/textures-s/', WW = 'wrong-way/textures/', LT = 'city/landmarks-tex/';
const u_ = (d, c, n) => [US + d + '/' + c, US + d + '/' + n];
const TX = {
  wood:    [...u_('wood_floor_worn', 'wood_floor_worn_diff_2k@512.jpg', 'wood_floor_worn_nor_gl_2k@256.jpg'), 1.1, 0.55, 0, 0.6, 0.35, 1.2],
  planks:  [...u_('wood_floor_worn', 'wood_floor_worn_diff_2k@512.jpg', 'wood_floor_worn_nor_gl_2k@256.jpg'), 1.6, 0.6, 0, 0.9, 0.45, 1.3],
  walnut:  [WW + 'dark_paneled_wood_diff.jpg', WW + 'dark_paneled_wood_nor.jpg', 1.2, 0.36, 0, 0.35, 0.25, 1.3],
  oak:     [WW + 'oak_veneer_01_diff.jpg', WW + 'oak_veneer_01_nor.jpg', 0.9, 0.45, 0, 0.5, 0.25, 1.3],
  ply:     [...u_('plywood', 'plywood_diff_1k@512.jpg', 'plywood_nor_gl_1k@256.jpg'), 1.2, 0.75, 0, 0.5, 0.35, 1.3],
  painted: [...u_('acg_PaintedWood006B', 'PaintedWood006B_1K-JPG_Color@512.jpg', 'PaintedWood006B_1K-JPG_NormalGL@256.jpg'), 1.0, 0.55, 0, 0.6, 0.35, 0.9],
  plaster: [WW + 'painted_plaster_wall_diff.jpg', WW + 'painted_plaster_wall_nor.jpg', 1.6, 0.9, 0, 0.8, 0.3, 1.2],
  brick:   [LT + 'brick_color.jpg', LT + 'brick_normal.jpg', 1.5, 0.88, 0, 1.0, 0.45, 1.3],
  concrete: [WW + 'concrete_floor_worn_001_diff.jpg', WW + 'concrete_floor_worn_001_nor.jpg', 2.2, 0.85, 0, 0.8, 0.35, 1.4],
  stone:   [LT + 'concrete_color.jpg', LT + 'concrete_normal.jpg', 1.3, 0.8, 0, 1.0, 0.45, 1.5],
  steel:   [null, US + 'acg_Metal049C/Metal049C_1K-JPG_NormalGL@256.jpg', 0.7, 0.38, 0.85, 0.3, 0.3],
  iron:    [null, US + 'acg_Metal049C/Metal049C_1K-JPG_NormalGL@256.jpg', 0.6, 0.5, 0.45, 0.7, 0.55],
  corrugated: [WW + 'rusty_painted_metal_diff.jpg', WW + 'rusty_painted_metal_nor.jpg', 0.9, 0.5, 0.45, 0.8, 0.4, 0.8],
  rust:    [WW + 'rusty_painted_metal_diff.jpg', WW + 'rusty_painted_metal_nor.jpg', 0.7, 0.85, 0.15, 1.0, 0.6, 1.4],
  metal:   [null, US + 'acg_Metal049C/Metal049C_1K-JPG_NormalGL@256.jpg', 0.9, 0.42, 0.4, 0.3, 0.45],
  brass:   [null, US + 'acg_Metal049C/Metal049C_1K-JPG_NormalGL@256.jpg', 0.8, 0.26, 1, 0.12, 0.35, 1, { c: '#d6a95c' }],
  copper:  [null, US + 'acg_Metal049C/Metal049C_1K-JPG_NormalGL@256.jpg', 0.8, 0.3, 1, 0.15, 0.4, 1, { c: '#c8794f' }],
  gold:    [null, null, 1, 0.22, 1, 0, 0.25, 1, { c: '#e8bd62' }],
  chrome:  [null, null, 1, 0.1, 1, 0, 0.1, 1, { c: '#dfe3e8' }],
  fabric:  [...u_('acg_Fabric079', 'Fabric079_1K-JPG_Color@256.jpg', 'Fabric079_1K-JPG_NormalGL@256.jpg'), 0.4, 0.95, 0, 1.0, 0.3, 1.3, { side: 2 }],
  velvet:  [US + 'velour_velvet/velour_velvet_diff_1k@1024k.jpg', US + 'velour_velvet/velour_velvet_nor_gl_1k@256.jpg', 0.6, 0.9, 0, 0.8, 0.3, 1.2, { side: 2 }],
  leather: [...u_('acg_Leather027', 'Leather027_1K-JPG_Color@256.jpg', 'Leather027_1K-JPG_NormalGL@256.jpg'), 0.5, 0.45, 0, 0.8, 0.35, 1.3],
  carpet:  [...u_('dirty_carpet', 'dirty_carpet_diff_1k@512.jpg', 'dirty_carpet_nor_gl_1k@256.jpg'), 1.6, 1, 0, 1.1, 0.3, 1.4],
  rubber:  [...u_('acg_Rubber004', 'Rubber004_1K-JPG_Color@512.jpg', 'Rubber004_1K-JPG_NormalGL@256.jpg'), 0.6, 0.85, 0, 0.8, 0.3, 1.0],
  plastic: [...u_('acg_Plastic012B', 'Plastic012B_1K-JPG_Color@256.jpg', 'Plastic012B_1K-JPG_NormalGL@256.jpg'), 0.4, 0.42, 0, 0.35, 0.2, 0.8],
  gloss:   [null, null, 1, 0.22, 0, 0, 0.18], enamel: [null, null, 1, 0.14, 0, 0, 0.25],
  paper:   [null, null, 1, 0.92, 0, 0, 0.22, 1, { side: 2 }], card: [null, null, 1, 0.8, 0, 0, 0.22],
  skin:    [null, null, 1, 0.55, 0, 0, 0.12],
  glass:   [null, null, 1, 0.05, 0, 0, 0, 1, { opacity: 0.14, glassy: true }], water: [null, US + 'acg_Metal049C/Metal049C_1K-JPG_NormalGL@256.jpg', 0.5, 0.06, 0, 0.5, 0, 1, { opacity: 0.5, glassy: true }],
  glow:    [null, null, 1, 1, 0, 0, 0, 1, { unlit: true }],
};
export const MATERIALS = Object.keys(TX).concat('print');
const ease = k => { k = k < 0 ? 0 : k > 1 ? 1 : k; return k * k * (3 - 2 * k); };
export const rng = seed => { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

const KEYS = Object.keys(TX), ALONE = { glow: 1, glass: 1, water: 1, print: 1, solid: 1 };
function scans(THREE, renderer) {
  if (SH.arr) return SH.arr; const D = [], N = [], ix = (L, k) => { let i = L.findIndex(x => x.k === k); if (i < 0) { i = L.length; L.push({ k }); } return i; }, table = [];
  for (const k of KEYS) { const T = TX[k], d = T[0] ? ix(D, T[0] + '|' + (T[7] ?? 1.2)) : -1, n = T[1] ? ix(N, T[1]) : -1; table.push(new THREE.Vector4(d, n, T[3], T[4]), new THREE.Vector4(T[5], T[6], 0, 0)); }
  const Z = 512, z = 256, dd = new Uint8Array(Z * Z * D.length).fill(214), nn = new Uint8Array(z * z * 4 * N.length); for (let i = 0; i < nn.length; i += 4) { nn[i] = nn[i + 1] = 128; nn[i + 2] = nn[i + 3] = 255; }
  const mk = (a, s, n, f) => { const t = new THREE.DataArrayTexture(a, s, s, n); t.format = f; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.unpackAlignment = 1; return t; };
  const dif = mk(dd, Z, D.length, THREE.RedFormat), nor = mk(nn, z, N.length, THREE.RGBAFormat), px = (im, s) => { const q = cnv(s, s), x = q.getContext('2d', { willReadFrequently: true }); x.translate(0, s); x.scale(1, -1); x.drawImage(im, 0, 0, s, s); return x.getImageData(0, 0, s, s).data; };
  const jobs = D.map(async (e, i) => { const [f, k] = e.k.split('|'), im = await loadImg(ASSETS + f); if (!im) return; const d = px(im, Z), o = i * Z * Z; let m = 0; for (let j = 0, q = o; j < d.length; j += 4) { const l = 0.3 * d[j] + 0.59 * d[j + 1] + 0.11 * d[j + 2]; dd[q++] = l; m += l; } m /= Z * Z; for (let q = o; q < o + Z * Z; q++) dd[q] = Math.max(50, Math.min(255, 214 + (dd[q] - m) * k)); })
    .concat(N.map(async (e, i) => { const im = await loadImg(ASSETS + e.k); if (im) nn.set(px(im, z), i * z * z * 4); }));
  const ready = Promise.all(jobs).then(() => { dif.needsUpdate = nor.needsUpdate = true; if (renderer.initTexture) { renderer.initTexture(dif); renderer.initTexture(nor); } SH.imgs = {}; }); return SH.arr = { dif, nor, table, ready, layers: [D.length, N.length] };
}

/* ---------------------------------------------------------------- a kit: one a room (or one a part of the building) */
export function makeKit(THREE, renderer, o = {}) {
  const detail = o.detail ?? 1, shell = o.shell || null, data = o.data || null, name = o.name || (data && data.id) || 'escape';
  SH.users++;
  const own = [], keep = x => (own.push(x), x), waits = [], V3 = THREE.Vector3, warn = [];
  const col = c => c && c.isColor ? c : new THREE.Color(c ?? '#ffffff');
  const S = n => Math.max(4, Math.round(n * (detail ? 1 : 0.45)));   // round things' sides

  // the scans: grey light and shade in one stack of pictures (tinted by vertex), the normals in another; once for every kit
  const A = scans(THREE, renderer); waits.push(A.ready);

  /* ---- the light: shared uniforms, the room's frame */
  const vec = n => Array.from({ length: n }, () => new THREE.Vector4());
  const U = { uInv: { value: new THREE.Matrix4() }, uUp: { value: new THREE.Color(0.6, 0.6, 0.65) }, uDn: { value: new THREE.Color(0.3, 0.27, 0.24) }, uAmb: { value: 0.5 }, uHouse: { value: 0 }, uLampK: { value: 1 },
    uTab: { value: A.table }, uScan: { value: A.dif }, uNorA: { value: A.nor },
    uBox: { value: new V3(...(o.box || (shell ? [shell.size.width, shell.size.height, shell.size.depth] : [0, 0, 0]))) },
    uLP: { value: vec(NL) }, uLC: { value: Array.from({ length: NL }, () => new V3()) }, uLD: { value: vec(NL).map(v => v.set(0, -1, 0, -2)) }, uLS: { value: new Float32Array(NL) } };
  const lights = [];
  function ambient(up, dn, k) { U.uUp.value.copy(col(up)); if (dn) U.uDn.value.copy(col(dn)); if (k !== undefined) U.uAmb.value = k; }
  function light(p) {
    const i = lights.length; if (i >= NL) { warn.push('more than eight lamps'); return { set() {}, k: 0 }; }
    const L = { at: [0, 2, 0], c: '#ffffff', k: 1, range: 5, cone: 0, soft: 0.35, to: null, i, set(q) {
      for (const n in q) L[n] = q[n]; const c = q.c !== undefined || !L._c ? (L._c = col(L.c).clone()) : L._c;
      U.uLP.value[i].set(L.at[0], L.at[1], L.at[2], L.range); U.uLC.value[i].set(c.r * L.k, c.g * L.k, c.b * L.k);
      if (L.cone) { const d = L._d ??= new V3(); d.set((L.to || [L.at[0], 0, L.at[2]])[0] - L.at[0], (L.to || [0, 0, 0])[1] - L.at[1], (L.to || [L.at[0], 0, L.at[2]])[2] - L.at[2]).normalize(); const a = L.cone * Math.PI / 180; U.uLD.value[i].set(d.x, d.y, d.z, Math.cos(a)); U.uLS.value[i] = Math.cos(a * (1 - L.soft)); } else U.uLD.value[i].w = -2;
      return L; } };
    lights.push(L); return L.set(p);
  }

  /* ---- materials */
  const mats = {};
  function make(key, p = {}) {
    const T = TX[key]; if (!T) throw new Error(`escape kit: no material '${key}'`);
    const x = { ...(T[8] || {}), ...p }, map = p.map || null, op = x.opacity ?? 1;
    const defines = { NT: 2 * KEYS.length }; if (map) defines.MAP = ''; if (detail && T[1] && !x.unlit || x.table) defines.NMAP = ''; if (x.unlit) defines.UNLIT = ''; if (x.glassy) defines.GLASSY = ''; if (x.table) defines.TABLE = '';
    const m = keep(new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, defines, vertexColors: true, transparent: op < 1 || !!x.transparent, depthWrite: !(op < 1 || x.transparent), side: x.side ?? THREE.FrontSide,
      uniforms: { ...U, uK: { value: KEYS.indexOf(key) }, uColor: { value: col(x.table ? '#ffffff' : x.c).clone() }, uRough: { value: x.rough ?? T[3] }, uMetal: { value: x.metal ?? T[4] }, uGlow: { value: x.glow ?? (x.unlit ? 1 : 0) }, uOpacity: { value: op }, uGrime: { value: x.grime ?? T[6] }, uMap: { value: map } } }));
    m.name = 'esc: ' + key; m.userData = { esc: true, tile: T[2] || 1, key };
    m.set = q => { const u = m.uniforms; if (q.c !== undefined) u.uColor.value.copy(col(q.c)); if (q.glow !== undefined) u.uGlow.value = q.glow; if (q.opacity !== undefined) u.uOpacity.value = q.opacity; if (q.rough !== undefined) u.uRough.value = q.rough; if (q.metal !== undefined) u.uMetal.value = q.metal; if (q.map) u.uMap.value = q.map; return m; };
    return m;
  }
  const solid = () => mats.solid ??= Object.assign(make('plaster', { table: true, side: 2 }), { name: 'esc: solid' });
  const mat = new Proxy(mats, { get: (t, k) => typeof k !== 'string' ? undefined : t[k] ?? (k === 'print' ? printMat() : k === 'solid' ? solid() : TX[k] ? (t[k] = make(k)) : undefined) });
  const material = (key, p = {}) => key === 'print' ? printClone(p) : make(key, p);

  /* ---- the print page: names and sizes now, drawn when the fonts are in */
  const PG = { size: 1024, list: {}, x: 2, y: 2, h: 0, tex: null, cv: null, drawn: false };
  const pageTex = () => { if (!PG.tex) { PG.cv = cnv(4, 4); PG.tex = keep(new THREE.CanvasTexture(PG.cv)); PG.tex.colorSpace = THREE.SRGBColorSpace; PG.tex.anisotropy = 8; } return PG.tex; };
  const PQ = { transparent: true, map: null, rough: 0.7, grime: 0.12 };
  const printExtra = m => { m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; m.name = 'esc: print'; m.userData.key = 'print'; return m; };
  const printMat = () => mats.print = printExtra(make('card', { ...PQ, map: pageTex() }));
  const printClone = p => printExtra(make('card', { ...PQ, map: pageTex(), ...p }));
  function printPage(px) { PG.size = px; }
  function print(n, w, h, draw) {
    if (PG.list[n]) return PG.list[n]; if (PG.drawn) warn.push(`print '${n}' asked for after ready()`);
    return PG.list[n] = { name: n, w, h, draw, uv: [0, 0, 0, 0] };
  }
  function placePrints() {
    const L = Object.values(PG.list).sort((a, b) => b.h - a.h || b.w - a.w), P = PG.size; let sky = [[2, 2, P - 4]];        // the skyline: [x, y, width]
    for (const q of L) { const w = q.w + 4, h = q.h + 4; let best = null;
      for (let i = 0; i < sky.length; i++) { const x = sky[i][0]; if (x + w > P - 2) break; let y = 0, left = w; for (let j = i; left > 0 && j < sky.length; j++) { y = Math.max(y, sky[j][1]); left -= sky[j][2]; } if (left <= 0 && y + h <= P - 2 && (!best || y < best[1])) best = [x, y]; }
      if (!best) { warn.push(`the print page is full at '${q.name}'`); q.x = q.y = 0; q.lost = true; continue; }
      const [x, y] = best, N = []; for (const [a, b, c] of sky) { if (a + c <= x || a >= x + w) { N.push([a, b, c]); continue; } if (a < x) N.push([a, b, x - a]); if (a + c > x + w) N.push([x + w, b, a + c - x - w]); } N.push([x, y + h, w]); sky = N.sort((a, b) => a[0] - b[0]);
      q.x = x; q.y = y; q.uv = [(q.x + 0.5) / P, 1 - (q.y + q.h - 0.5) / P, (q.x + q.w - 0.5) / P, 1 - (q.y + 0.5) / P]; }
  }
  const printFix = [];                   // [uv attribute, first vertex, count, print]: uvs written 0…1 until the page is laid
  function drawPrints() {
    if (!Object.keys(PG.list).length) return; PG.drawn = true; placePrints(); pageTex(); const k = detail ? 1 : 0.5, c = cnv(PG.size * k, PG.size * k), g = c.getContext('2d'); g.scale(k, k);
    for (const q of Object.values(PG.list)) if (!q.lost) { g.save(); g.translate(q.x, q.y); g.beginPath(); g.rect(0, 0, q.w, q.h); g.clip(); try { q.draw(g, q.w, q.h); } catch (e) { warn.push(`print '${q.name}': ${e.message}`); } g.restore(); }
    PG.tex.dispose(); PG.tex.image = c; PG.cv = c; PG.tex.needsUpdate = true;
    for (const [a, i0, n, q] of printFix) { const [u0, v0, u1, v1] = q.uv; for (let i = i0; i < i0 + n; i++) a.setXY(i, u0 + (u1 - u0) * a.getX(i), v0 + (v1 - v0) * a.getY(i)); a.needsUpdate = true; } printFix.length = 0;
  }

  /* ---- the builder */
  const M4 = () => new THREE.Matrix4(), _e = new THREE.Euler();
  function builder() {
    const parts = {}; let top = M4(); const stack = [];
    function put(key, g, pos = [0, 0, 0], q = {}, pr = null) {
      if (typeof key !== 'string') throw new Error('escape kit: a builder takes a material key (use kit.pivot or a clone for a part of its own)');
      if (g.index) { const n = g.toNonIndexed(); g.dispose(); g = n; }
      for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a);
      const n = g.attributes.position.count; if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); g.morphAttributes = {};
      const T = TX[key], tile = (T ? T[2] : 1) * (q.uv || 1);
      if (!pr && T && (T[0] || T[1]) && !q.keepUv) { const p = g.attributes.position, m = g.attributes.normal, u = g.attributes.uv, ox = (pos[0] * 7.3 + pos[2] * 3.1) % 1, oy = (pos[1] * 5.7) % 1;   // metres on the face, by its direction, before it is turned (the grain follows the part)
        if (q.nat) { const [A, B] = q.nat; for (let i = 0; i < n; i++) u.setXY(i, u.getX(i) * A / tile + ox, u.getY(i) * B / tile + oy); } else for (let i = 0; i < n; i++) { const ax = Math.abs(m.getX(i)), ay = Math.abs(m.getY(i)), az = Math.abs(m.getZ(i)), X = p.getX(i), Y = p.getY(i), Z = p.getZ(i); let a, b; if (ay >= ax && ay >= az) { a = X; b = Z; } else if (ax >= az) { a = Z; b = Y; } else { a = X; b = Y; } if (q.turn) [a, b] = [b, a]; u.setXY(i, a / tile + ox, b / tile + oy); } }
      const m = M4(); if (q.rot) m.makeRotationFromEuler(_e.set(q.rot[0], q.rot[1], q.rot[2], 'XYZ')); if (q.scale) m.scale(new V3(...q.scale)); m.setPosition(pos[0], pos[1], pos[2]); g.applyMatrix4(m.premultiply(top));
      const base = T && T[8] && T[8].c && !ALONE[key] && !q.raw ? col(T[8].c) : null, c = q.c || !base ? col(q.c) : base, cs = new Float32Array(n * 3), c2 = q.c2 ? col(q.c2) : null; let y0 = 0, y1 = 1; if (c2) { g.computeBoundingBox(); y0 = g.boundingBox.min.y; y1 = g.boundingBox.max.y; }
      for (let i = 0; i < n; i++) { let r = c.r, gg = c.g, bb = c.b; if (c2) { const k = (g.attributes.position.getY(i) - y0) / Math.max(1e-6, y1 - y0); r += (c2.r - r) * k; gg += (c2.g - gg) * k; bb += (c2.b - bb) * k; } cs[i * 3] = r; cs[i * 3 + 1] = gg; cs[i * 3 + 2] = bb; }
      g.setAttribute('color', new THREE.BufferAttribute(cs, 3)); g.userData.pr = pr; (parts[key] ??= []).push(g); return b;
    }
    const curve = (pts, q) => { const v = pts.map(p => new V3(...p)); if (q.straight || v.length === 2) { const C = new THREE.CurvePath(); for (let i = 1; i < v.length; i++) C.add(new THREE.LineCurve3(v[i - 1], v[i])); if (q.closed) C.add(new THREE.LineCurve3(v[v.length - 1], v[0])); return C; } return new THREE.CatmullRomCurve3(v, !!q.closed, 'catmullrom', q.tension ?? 0.5); };
    const shapeOf = s => { if (s.isShape || typeof s.getPoints === 'function') return s; const h = new THREE.Shape(s.map(p => new THREE.Vector2(p[0], p[1]))); return h; };
    const b = {
      put, geo: (k, g, p, q) => put(k, g, p, q),
      at(x, y, z, ry, fn) { if (typeof ry === 'function') { fn = ry; ry = 0; } stack.push(top); top = top.clone().multiply(M4().makeRotationY(ry || 0).setPosition(x, y, z)); try { fn(b); } finally { top = stack.pop(); } return b; },
      box(k, [w, h, d], p, q = {}) { const r = Math.min(q.r ?? 0.006, w / 2.01, h / 2.01, d / 2.01); return put(k, r > 0.0012 && detail ? new RoundedBoxGeometry(w, h, d, q.soft || 1, r) : new THREE.BoxGeometry(w, h, d), p, q); },
      cyl(k, [a, c, h], p, q = {}) { return put(k, new THREE.CylinderGeometry(a, c, h, S(q.seg || (Math.max(a, c) < 0.02 ? 8 : Math.max(a, c) < 0.08 ? 14 : 24)), 1, !!q.open), p, { nat: [6.283 * Math.max(a, c), h], ...q }); },
      lathe(k, prof, p, q = {}) { return put(k, new THREE.LatheGeometry(prof.map(v => new THREE.Vector2(Math.max(0, v[0]), v[1])), S(q.seg || 20)), p, { nat: [6.283 * Math.max(...prof.map(v => v[0])), prof.reduce((a, v, i) => i ? a + Math.hypot(v[0] - prof[i - 1][0], v[1] - prof[i - 1][1]) : 0, 0)], ...q }); },
      tube(k, pts, r, q = {}) { const C = curve(pts, q), L = C.getLength(), n = q.straight || pts.length === 2 ? Math.max(1, (pts.length - 1) * (pts.length > 2 ? 6 : 1)) : Math.max(4, Math.min(120, Math.round((detail ? 1 : 0.4) * L / Math.max(0.02, r * 3)))); return put(k, new THREE.TubeGeometry(C, n, r, S(q.seg || (r < 0.012 ? 6 : 10)), !!q.closed), q.pos || [0, 0, 0], { nat: [L, 6.283 * r], ...q }); },
      torus(k, [R, r], p, q = {}) { return put(k, new THREE.TorusGeometry(R, r, S(q.seg2 || 8), S(q.seg || 28), q.arc || Math.PI * 2), p, { nat: [6.283 * R, 6.283 * r], ...q }); },
      sphere(k, r, p, q = {}) { return put(k, new THREE.SphereGeometry(r, S(q.seg || (r < 0.03 ? 10 : 20)), S((q.seg || (r < 0.03 ? 10 : 20)) * 0.6), 0, Math.PI * 2, 0, q.half ? Math.PI / 2 : Math.PI), p, q); },
      extrude(k, s, depth, p, q = {}) { const h = shapeOf(s); if (q.holes) for (const x of q.holes) h.holes.push(x.isPath ? x : new THREE.Path(x.map(v => new THREE.Vector2(v[0], v[1])))); const r = detail ? Math.min(q.r ?? 0.004, depth / 2.2) : 0, g = new THREE.ExtrudeGeometry(h, { depth: Math.max(0.0005, depth - 2 * r), bevelEnabled: r > 0, bevelThickness: r, bevelSize: r, bevelOffset: -r, bevelSegments: 1, curveSegments: S(q.seg || 14) }); g.translate(0, 0, r); return put(k, g, p, q); },
      moulding(k, prof, path, q = {}) {      // profile [d out, h up] swept along a level path; mitred at the corners
        const P = path.map(v => new V3(...v)), n = P.length, closed = !!q.closed, rows = [];
        for (let i = 0; i < n; i++) { const a = P[i].clone().sub(P[(i - 1 + n) % n]), c = P[(i + 1) % n].clone().sub(P[i]); if (!closed && i === 0) a.copy(c); if (!closed && i === n - 1) c.copy(a); a.normalize(); c.normalize(); const na = new V3(-a.z, 0, a.x), nc = new V3(-c.z, 0, c.x), m = na.clone().add(nc).normalize(), s = 1 / Math.max(0.3, m.dot(na)); rows.push(prof.map(([d, h]) => P[i].clone().addScaledVector(m, d * s * (q.flip ? -1 : 1)).add(new V3(0, h, 0)))); }
        const pos = [], N = closed ? n : n - 1; for (let i = 0; i < N; i++) { const A = rows[i], B = rows[(i + 1) % n]; for (let j = 0; j + 1 < prof.length; j++) { const q4 = q.flip ? [A[j], A[j + 1], B[j + 1], B[j]] : [A[j], B[j], B[j + 1], A[j + 1]]; for (const t of [0, 1, 2, 0, 2, 3]) pos.push(q4[t].x, q4[t].y, q4[t].z); } }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return put(k, g, [0, 0, 0], q);
      },
      frame(k, [w, h], p, q = {}) { const t = q.bar || 0.05, d = q.depth || 0.03, W = w / 2, H = h / 2, r = Math.min(0.012, t / 4); const o4 = [[-W, -H], [W, -H], [W, H], [-W, H]], i4 = [[-W + t, -H + t], [-W + t, H - t], [W - t, H - t], [W - t, -H + t]]; b.extrude(k, o4, d, p, { r, ...q, holes: [i4] }); if (detail && q.lip !== false) { const l = t * 0.35; b.extrude(k, [[-W + t - l, -H + t - l], [W - t + l, -H + t - l], [W - t + l, H - t + l], [-W + t - l, H - t + l]], d * 0.5, [p[0], p[1], p[2] + d * 0.8], { ...q, r: 0.003, holes: [i4], c: q.c2 || q.c }); } return b; },
      cloth(k, [w, h], p, q = {}) { const f = q.folds ?? Math.round(w * 7), d = q.depth ?? 0.05, nx = Math.max(8, Math.round(f * (detail ? 8 : 4))), ny = detail ? 8 : 2, g = new THREE.PlaneGeometry(w, h, nx, ny), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i) / w + 0.5, y = 0.5 - a.getY(i) / h, s = Math.sin(x * f * 6.283 + Math.sin(x * 9 + (q.seed || 0)) * 1.2); a.setZ(i, d * (0.35 + 0.65 * Math.min(1, y * 1.6 + 0.2)) * s * 0.5 + d * 0.15 * Math.sin(y * 5 + x * 13)); a.setX(i, a.getX(i) + 0.01 * Math.sin(y * 7 + x * f * 6.283)); } g.translate(0, -h / 2, 0); g.computeVertexNormals(); return put(k, g, p, q); },
      wheel(k, R, p, q = {}) { const n = q.spokes || 5; return b.at(p[0], p[1], p[2], q.ry || 0, () => { b.torus(k, [R, R * 0.1], [0, 0, 0], q); b.cyl(k, [R * 0.2, R * 0.22, R * 0.3], [0, 0, 0], { ...q, rot: [Math.PI / 2, 0, 0] }); for (let i = 0; i < n; i++) { const a = i / n * 6.2832 + 0.3; b.tube(k, [[Math.cos(a) * R * 0.15, Math.sin(a) * R * 0.15, 0], [Math.cos(a) * R * 0.55, Math.sin(a) * R * 0.55, R * 0.05], [Math.cos(a) * R * 0.98, Math.sin(a) * R * 0.98, 0]], R * 0.055, q); } if (q.knob) b.lathe(k, [[0, 0], [R * 0.09, 0], [R * 0.07, R * 0.2], [R * 0.12, R * 0.5], [0, R * 0.62]], [R * 0.95, 0, R * 0.05], { ...q, rot: [Math.PI / 2, 0, 0] }); }); },
      screws(k, pts, r = 0.006, q = {}) { if (detail) for (const p of pts) { b.cyl(k, [r * 0.8, r, r * 0.6], [p[0], p[1], p[2] + r * 0.3], { seg: 8, c: '#b9b4aa', ...q, rot: [Math.PI / 2, 0, 0] }); } return b; },
      book([w, h, d], p, q = {}) { const c = q.c || '#5a2a26', t = 0.004; return b.at(p[0], p[1], p[2], q.ry || 0, () => { b.box('leather', [w, h, d], [0, 0, 0], { c, r: Math.min(0.006, w / 4) }); if (detail) { b.box('paper', [w - 2 * t, h - 0.008, 0.004], [0, 0.0042, -d / 2 + 0.0005], { c: '#e6dcc2', r: 0 }); b.box('paper', [w - 2 * t, 0.004, d - 0.01], [0, h / 2 - 0.0008, -0.002], { c: '#e6dcc2', r: 0 }); b.box('gold', [w * 0.7, 0.004, 0.002], [0, h * 0.3, d / 2], { r: 0 }); b.box('gold', [w * 0.7, 0.004, 0.002], [0, -h * 0.32, d / 2], { r: 0 }); } }); },
      books(width, p, q = {}) { const R = rng(Math.round(p[0] * 977 + p[1] * 331 + 7)), cs = q.colours || ['#5a2a26', '#2c3d4c', '#6b5a34', '#2f4636', '#4a2f45', '#7a6a50', '#33302c', '#7d3b2a']; let x = p[0] - width / 2; const H = q.h || 0.24, D = q.d || 0.17; while (x < p[0] + width / 2 - 0.02) { const w = Math.min(p[0] + width / 2 - x, 0.018 + 0.03 * R()), h = H * (0.75 + 0.25 * R()); b.book([w, h, D * (0.85 + 0.15 * R())], [x + w / 2, p[1] + h / 2, p[2]], { c: cs[Math.floor(R() * cs.length)] }); x += w + 0.001; } return b; },
      print(n, [w, h], p, q = {}) { const pr = PG.list[n]; if (!pr) { warn.push(`no print '${n}'`); return b; } const g = q.bend ? (() => { const x = new THREE.PlaneGeometry(w, h, 10, 1), a = x.attributes.position; for (let i = 0; i < a.count; i++) { const t = a.getX(i) / q.bend; a.setXYZ(i, Math.sin(t) * q.bend, a.getY(i), (Math.cos(t) - 1) * q.bend); } x.computeVertexNormals(); return x; })() : new THREE.PlaneGeometry(w, h); return put('print', g, p, { c: '#ffffff', ...q }, pr); },
      count: () => Object.values(parts).reduce((a, l) => a + l.reduce((x, g) => x + g.attributes.position.count / 3, 0), 0),
      into(group, nm = 'part', over = {}) {
        const out = new THREE.Group(); out.name = nm;
        for (const k of Object.keys(parts)) if (!ALONE[k] && !over[k]) { const id = KEYS.indexOf(k); for (const g of parts[k]) { g.setAttribute('aK', new THREE.BufferAttribute(new Uint8Array(g.attributes.position.count).fill(id), 1)); (parts.solid ??= []).push(g); } delete parts[k]; }
        for (const [k, list] of Object.entries(parts)) {
          let at = 0; const fix = []; if (k === 'print') for (const g of list) { fix.push([at, g.attributes.uv.count, g.userData.pr]); at += g.attributes.uv.count; }
          const g = list.length > 1 ? mergeGeometries(list, false) : list[0]; if (!g) { warn.push(`${nm}: '${k}' did not merge`); continue; } if (list.length > 1) list.forEach(x => x.dispose());
          g.userData = {}; g.computeBoundingSphere(); keep(g); for (const [i, n, q] of fix) if (q) { if (PG.drawn) { const [u0, v0, u1, v1] = q.uv, a = g.attributes.uv; for (let j = i; j < i + n; j++) a.setXY(j, u0 + (u1 - u0) * a.getX(j), v0 + (v1 - v0) * a.getY(j)); } else printFix.push([g.attributes.uv, i, n, q]); }
          const m = new THREE.Mesh(g, over[k] || mat[k]); m.name = `${nm}: ${k}`; m.userData.esc = true; m.userData.noCollide = true; if (k === 'print') m.renderOrder = 2; if (k === 'glass' || k === 'water') m.renderOrder = 4; out.add(m); delete parts[k];
        }
        if (group) group.add(out); return out;
      },
    };
    return b;
  }
  function pivot(parent, p, fn, nm = 'pivot', over) { const g = new THREE.Group(); g.position.set(...p); g.name = nm; if (parent) parent.add(g); if (fn) { const b = builder(); fn(b, g); b.into(g, nm, over); } return g; }

  /* ---- light you can see */
  const radial = (() => { let t; return () => t ??= (() => { const c = cnv(128, 128), g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.3, 'rgba(255,255,255,0.55)'); r.addColorStop(0.65, 'rgba(255,255,255,0.14)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); const x = keep(new THREE.CanvasTexture(c)); x.colorSpace = THREE.NoColorSpace; return x; })(); })();
  const addMat = (p, defs = {}) => { const m = make('glow', { transparent: true, opacity: 1, ...p }); m.blending = p.normal ? THREE.NormalBlending : THREE.AdditiveBlending; m.depthWrite = false; Object.assign(m.defines, defs); m.side = THREE.DoubleSide; m.toneMapped = true; return m; };
  const whiteCol = g => { const n = g.attributes.position.count; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); return keep(g); };
  const rig = (m, nm) => { m.name = nm; m.userData.esc = m.userData.noCollide = true; m.raycast = () => {}; return m; };
  function lamps(parent, list, q = {}) {
    const n = list.length, g = whiteCol(new THREE.SphereGeometry(1, S(12), S(8))), body = new THREE.InstancedMesh(g, make('glow'), n), halo = new THREE.InstancedMesh(whiteCol(new THREE.PlaneGeometry(2, 2)), addMat({ map: radial() }, { BILL: '' }), n), m = M4(), c = new THREE.Color(), cs = list.map(l => col(l.c || q.c || '#ffd9a0').clone()), ks = new Float32Array(n);
    halo.material.uniforms.uBill = { value: new THREE.Vector2(1, 1) };
    list.forEach((l, i) => { const r = l.r || q.r || 0.02; body.setMatrixAt(i, m.makeScale(r, r * (l.tall || 1), r).setPosition(...l.p)); halo.setMatrixAt(i, m.makeScale(r * (q.halo ?? 5), r * (q.halo ?? 5), 1).setPosition(...l.p)); });
    const L = { body, halo, n, set(i, k, cc) { if (cc) cs[i].copy(col(cc)); ks[i] = k; body.setColorAt(i, c.copy(cs[i]).multiplyScalar(0.10 + 1.5 * k)); halo.setColorAt(i, c.copy(cs[i]).multiplyScalar(0.5 * k)); body.instanceColor.needsUpdate = halo.instanceColor.needsUpdate = true; return L; }, all(k, cc) { for (let i = 0; i < n; i++) L.set(i, k, cc); return L; }, get: i => ks[i] };
    rig(body, 'lamps'); rig(halo, 'halos'); halo.renderOrder = 6; L.all(q.k ?? 0); body.frustumCulled = halo.frustumCulled = false; parent.add(body); parent.add(halo); own.push({ dispose() { body.dispose(); halo.dispose(); } }); return L;
  }
  function pool(parent, q) { const m = addMat({ map: radial(), c: q.c || '#ffd9a0', opacity: 1 }), g = whiteCol(new THREE.PlaneGeometry(2 * q.r, 2 * (q.r2 || q.r))), x = rig(new THREE.Mesh(g, m), 'pool'); x.position.set(...q.p); if ((q.normal || 'up') === 'up') x.rotation.x = -Math.PI / 2; if (q.ry) x.rotation.y = q.ry; m.polygonOffset = true; m.polygonOffsetFactor = -3; m.polygonOffsetUnits = -3; x.renderOrder = 3; parent.add(x); const P = { mesh: x, set(k, c) { m.set({ glow: k, ...(c ? { c } : {}) }); x.visible = k > 0.003; return P; } }; return P.set(q.k ?? 1); }
  function beam(parent, q) {
    const g = new THREE.CylinderGeometry(1, 1, 1, S(28), 1, true).translate(0, -0.5, 0), n = g.attributes.position.count, cs = new Float32Array(n * 3), R0 = q.r0 ?? 0.05, R1 = q.r1 ?? 0.6, a = g.attributes.position;
    for (let i = 0; i < n; i++) { const t = -a.getY(i), r = R0 + (R1 - R0) * t; a.setX(i, a.getX(i) * r); a.setZ(i, a.getZ(i) * r); const f = 0.5 * (1 - t) * (1 - t) + 0.02; cs[i * 3] = cs[i * 3 + 1] = cs[i * 3 + 2] = f; } g.setAttribute('color', new THREE.BufferAttribute(cs, 3)); keep(g);
    const m = addMat({ c: q.c || '#ffffff' }), x = rig(new THREE.Mesh(g, m), 'beam'); x.renderOrder = 7; parent.add(x); const dn = new V3(0, -1, 0), d = new V3();
    const B = { mesh: x, set(k, c) { m.set({ glow: k * 0.5, ...(c ? { c } : {}) }); x.visible = k > 0.003; return B; }, aim(p, to) { x.position.set(...p); d.set(to[0] - p[0], to[1] - p[1], to[2] - p[2]); const l = d.length(); x.scale.set(1, l, 1); x.quaternion.setFromUnitVectors(dn, d.normalize()); return B; } }; B.aim(q.p, q.to); return B.set(q.k ?? 1);
  }
  function smoke(parent, q) {
    const n = Math.round((q.n || 14) * (detail ? 1 : 0.5)), R = rng(n * 77 + 5), g = whiteCol(new THREE.PlaneGeometry(2, 2)), m = addMat({ map: radial(), c: q.c || '#c9d2dc' }, { BILL: '' }); m.uniforms.uBill = { value: new THREE.Vector2(1, 1) }; const x = rig(new THREE.InstancedMesh(g, m, n), 'smoke'), [w, h, d] = q.size, P = Array.from({ length: n }, () => [R(), R(), R(), 0.5 + R()]), M = M4(); let T = 0; x.position.set(...q.p); x.renderOrder = 8; x.frustumCulled = false; parent.add(x);
    const s = { mesh: x, set(k) { m.set({ glow: k * 0.16 }); x.visible = k > 0.003; return s; }, tick(dt) { T += dt; if (!x.visible) return; for (let i = 0; i < n; i++) { const p = P[i], y = (p[1] + T * 0.05 * p[3]) % 1, r = 0.25 * Math.max(w, d) * (0.6 + y) * Math.sin(Math.PI * Math.min(1, y * 1.05)) + 0.01; x.setMatrixAt(i, M.makeScale(r, r, 1).setPosition((p[0] - 0.5) * w + 0.06 * Math.sin(T * 0.4 + i), y * h, (p[2] - 0.5) * d)); } x.instanceMatrix.needsUpdate = true; } }; s.tick(0.01); x.visible = true; s.tick(0.01); own.push({ dispose() { x.dispose(); } }); return s.set(q.k ?? 0);
  }
  let shadowM = null; function contact(parent, [w, d], [x, z] = [0, 0], y = 0.004) { if (!shadowM) { shadowM = addMat({ map: radial(), c: '#000000', normal: true, opacity: 0.75 }); shadowM.polygonOffset = true; shadowM.polygonOffsetFactor = -1; shadowM.polygonOffsetUnits = -1; } const m = rig(new THREE.Mesh(whiteCol(new THREE.PlaneGeometry(w * 1.75, d * 1.75)), shadowM), 'contact'); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.renderOrder = 1; parent.add(m); return m; }
  function screen(wpx, hpx, [w, h], q = {}) { const k = detail ? 1 : 0.5, c = cnv(Math.max(8, wpx * k), Math.max(8, hpx * k)), g = c.getContext('2d'), t = keep(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = make('glow', { map: t, glow: q.glow ?? 1 }), x = new THREE.Mesh(whiteCol(new THREE.PlaneGeometry(w, h)), m); x.name = 'screen'; x.userData.esc = x.userData.noCollide = true; const s = { mesh: x, material: m, canvas: c, draw(fn) { g.save(); g.scale(k, k); fn(g, wpx, hpx); g.restore(); t.needsUpdate = true; return s; } }; return s.draw((g, W, H) => { g.fillStyle = '#05070a'; g.fillRect(0, 0, W, H); }); }
  const hitM = keep(new THREE.MeshBasicMaterial({ visible: false })); function hit(parent, [w, h, d], p) { const m = new THREE.Mesh(keep(new THREE.BoxGeometry(w, h, d)), hitM); m.position.set(...p); m.name = 'hit'; m.userData.esc = m.userData.noCollide = m.userData.hit = true; parent.add(m); return m; }

  /* ---- stations, items, pieces */
  const RY = { right: Math.PI / 2, left: -Math.PI / 2, back: Math.PI, front: 0 };
  const station = id => { const s = shell.stations.find(q => q.id === id); return s && { ...s, x: s.centre[0], z: s.centre[1], y: s.type === 'ceiling' ? shell.size.height : 0, ry: s.wall ? RY[s.wall] : Math.PI }; };
  const group = new THREE.Group(); group.name = 'room set: ' + name; const loose = new THREE.Group(); loose.name = 'loose props'; group.add(loose); const PC = {}, items = {};
  if (data) for (const p of data.pieces) { const g = new THREE.Group(); g.name = 'piece: ' + p.id; g.userData.piece = p; group.add(g); PC[p.id] = g; }
  const pieceOf = id => data.pieces.find(p => p.items.includes(id));
  function item(id, q = {}) {
    if (items[id]) return items[id]; const it = data.items.find(x => x.id === id); if (!it) throw new Error(`escape kit: no item '${id}'`); const s = station(it.station), g = new THREE.Group();
    g.name = 'item: ' + id; g.position.set(s.x, s.y, s.z); g.rotation.y = q.face === 'back' ? 0 : s.ry; g.userData.item = it; g.userData.home = { p: g.position.clone(), ry: g.rotation.y }; const pc = pieceOf(id); (pc ? PC[pc.id] : loose).add(g); items[id] = g;
    if (q.contact !== false && s.type !== 'ceiling' && s.type !== 'floorhatch' && s.type !== 'hatch face' && !(it.base > 0)) contact(g, [it.size[0], it.size[2]], [0, s.wall ? it.size[2] / 2 : 0]); return g;
  }
  const piece = id => PC[id];

  /* ---- the wall skins: eight and eight, each its own mesh group so that it can be carried off */
  const SKH = 3.12;
  function skins(q) {
    const W = shell.size.width, D = shell.size.depth, all = q.all || { mat: 'plaster', c: '#b8ac98' }, sk = data.pieces.filter(p => /skin/.test(p.id)), A = sk[0] && PC[sk[0].id], B = (sk[1] || sk[0]) && PC[(sk[1] || sk[0]).id]; const out = [];
    const wall = (nm, len, place, holes, piece, n) => { const w = { ...all, ...(q[nm] || {}) }; if (w.window) { const [ww, wh, wy = 0.5] = w.window; holes = holes.concat([[len / 2 - ww / 2, len / 2 + ww / 2, wy, wy + wh]]); }
      const cuts = [0, len]; for (const h of holes) if (h[2] <= 0.01) cuts.push(h[0], h[1]); cuts.sort((a, b) => a - b); const spans = []; for (let i = 0; i + 1 < cuts.length; i++) if (cuts[i + 1] - cuts[i] > 0.02) { const m = Math.max(1, Math.round((cuts[i + 1] - cuts[i]) / n)); for (let j = 0; j < m; j++) spans.push([cuts[i] + (cuts[i + 1] - cuts[i]) * j / m, cuts[i] + (cuts[i + 1] - cuts[i]) * (j + 1) / m]); }
      spans.forEach(([a, c], i) => { const g = new THREE.Group(); g.name = `skin: ${nm} ${i + 1}`; const b = builder(), pw = c - a, H = holes.filter(h => h[0] < c - 0.01 && h[1] > a + 0.01).map(h => [Math.max(a, h[0]) - a, Math.min(c, h[1]) - a, h[2], h[3]]); let y0 = 0; const T = 0.03, dado = w.dado;
        // the sheet, in strips round its holes
        const strips = (lo, hi, mt, cc, z, tt) => { let r = [[0, pw, lo, hi]]; for (const h of H) r = r.flatMap(([x0, x1, y0, y1]) => { if (h[1] <= x0 || h[0] >= x1 || h[3] <= y0 || h[2] >= y1) return [[x0, x1, y0, y1]]; const o = []; if (h[2] > y0) o.push([x0, x1, y0, h[2]]); if (h[3] < y1) o.push([x0, x1, h[3], y1]); const a0 = Math.max(y0, h[2]), a1 = Math.min(y1, h[3]); if (h[0] > x0) o.push([x0, h[0], a0, a1]); if (h[1] < x1) o.push([h[1], x1, a0, a1]); return o; }); for (const [x0, x1, y0, y1] of r) if (x1 - x0 > 0.005 && y1 - y0 > 0.005) b.box(mt, [x1 - x0, y1 - y0, tt], [(x0 + x1) / 2, (y0 + y1) / 2, z], { c: cc, r: 0.0015 }); };
        if (dado) { strips(0, dado.h, dado.mat, dado.c, T / 2 + 0.004, T); strips(dado.h, SKH, w.mat, w.c, T / 2, T); if (!H.some(h => h[2] < dado.h && h[3] > dado.h)) b.box(dado.mat, [pw, 0.05, 0.055], [pw / 2, dado.h, 0.03], { c: dado.cap || dado.c, r: 0.012 }); if (dado.boards && detail) for (let x = 0.1; x < pw - 0.02; x += dado.boards) if (!H.some(h => h[2] < 0.2 && x > h[0] && x < h[1])) b.box(dado.mat, [0.012, dado.h - 0.14, 0.012], [x, dado.h / 2 + 0.05, T + 0.004], { c: dado.cap || dado.c, r: 0.004 }); } else strips(0, SKH, w.mat, w.c, T / 2, T);
        if (w.skirt !== false && !H.some(h => h[2] <= 0.01)) b.box('painted', [pw, w.skirt?.h || 0.12, 0.045], [pw / 2, (w.skirt?.h || 0.12) / 2, 0.022], { c: w.skirt?.c || '#2a2420', r: 0.008 }); if (w.cornice) b.box('painted', [pw, 0.09, 0.07], [pw / 2, SKH - 0.05, 0.035], { c: w.cornice, r: 0.02 });
        b.into(g, `skin ${nm} ${i + 1}`); place(g, (a + c) / 2, a); g.children.forEach(m => m.position.x -= pw / 2); g.userData.skin = { wall: nm, w: pw, h: SKH, a, c }; g.userData.home = { p: g.position.clone(), ry: g.rotation.y }; piece && piece.add(g); out.push(g); });
      if (w.add) { const g = new THREE.Group(); g.name = `skin: ${nm} dressing`; const b = builder(); w.add(b, len, SKH); b.into(g, `dressing ${nm}`); place(g, 0, 0); g.userData.skin = { wall: nm, w: 1.0, h: 1, dressing: true }; g.userData.home = { p: g.position.clone(), ry: g.rotation.y }; piece && piece.add(g); out.push(g); } };
    const put = (x, z, ry) => g => { g.position.set(x, 0, z); g.rotation.y = ry; }, dr = shell.doors, en = dr[0].x, ex = dr[1].x, ha = dr[2].x;
    wall('right', D, (g, m) => put(0, D - m, RY.right)(g), [], A, 1.2); wall('back', W, (g, m) => put(W - m, D, RY.back)(g), [[W - ha[1], W - ha[0], 0, dr[2].height]], A, 1.8);
    wall('left', D, (g, m) => put(W, m, RY.left)(g), [], B, 1.2); wall('front', W, (g, m) => put(m, 0, RY.front)(g), [[en[0], en[1], 0, dr[0].height], [ex[0], ex[1], 0, dr[1].height]], B, 1.6);
    return out;
  }
  const leaf = {};                         // what a set hangs on a door's inside face; doors(u): both doors as they stand, 0 shut … 1 open
  const doors = (en, ex) => { if (leaf.entry) leaf.entry.rotation.y = 2.9 * ease(en); if (leaf.exit) leaf.exit.rotation.y = -2.9 * ease(ex); };
  function softGoods(q) {
    const p = data.pieces.find(x => /soft/.test(x.id)) || data.pieces.find(x => x.kind === 'pallet') || data.pieces[data.pieces.length - 1], P = PC[p.id], W = shell.size.width, D = shell.size.depth, part = (nm, fn) => { const g = new THREE.Group(); g.name = 'soft: ' + nm; g.userData.soft = nm; const b = builder(); fn(b, g); b.into(g, 'soft ' + nm); g.userData.home = { p: g.position.clone(), ry: 0 }; P.add(g); return g; }, out = {};
    if (q.floor) out.floor = part('floor', b => { const f = q.floor, h = 0.4; const cx = 3, cz = 1.7;   // round the floor hatch
      if (data.items.some(i => i.station === 'P')) { b.box(f.mat, [W, 0.012, cz - h], [W / 2, 0.006, (cz - h) / 2], { c: f.c, r: 0 }); b.box(f.mat, [W, 0.012, D - cz - h], [W / 2, 0.006, (D + cz + h) / 2], { c: f.c, r: 0 }); b.box(f.mat, [cx - h, 0.012, 2 * h], [(cx - h) / 2, 0.006, cz], { c: f.c, r: 0 }); b.box(f.mat, [W - cx - h, 0.012, 2 * h], [(W + cx + h) / 2, 0.006, cz], { c: f.c, r: 0 }); } else b.box(f.mat, [W, 0.012, D], [W / 2, 0.006, D / 2], { c: f.c, r: 0 }); if (f.add) f.add(b, W, D); });
    if (q.ceiling) out.ceiling = part('ceiling', b => { const f = q.ceiling, y = Math.min(f.y || 3.12, 3.18), hs = (f.holes || []).map(i => station(i)).map(s => [s.x - 0.55, s.x + 0.55, s.z - 0.55, s.z + 0.55]); let r = f.open ? [] : [[0, W, 0, D]]; for (const h of hs) r = r.flatMap(([x0, x1, z0, z1]) => { if (h[1] <= x0 || h[0] >= x1 || h[3] <= z0 || h[2] >= z1) return [[x0, x1, z0, z1]]; return [[x0, x1, z0, h[2]], [x0, x1, h[3], z1], [x0, h[0], h[2], h[3]], [h[1], x1, h[2], h[3]]].filter(v => v[1] - v[0] > 0.01 && v[3] - v[2] > 0.01); }); for (const [x0, x1, z0, z1] of r) b.box(f.mat, [x1 - x0, 0.02, z1 - z0], [(x0 + x1) / 2, y + 0.01, (z0 + z1) / 2], { c: f.c, r: 0 }); if (f.beams) for (const z of [1.0, 2.6, 4.4, 6.1]) if (!hs.some(h => z > h[2] - 0.1 && z < h[3] + 0.1)) b.box('wood', [W, 0.12, 0.12], [W / 2, y - 0.05, z], { c: f.beamC || '#4a3524', r: 0.012 }); if (f.add) f.add(b, W, D, y); });
    for (const k of ['entry', 'exit']) if (q[k]) out[k] = part(k, b => { const d = shell.doors.find(x => x.id === k), [x0, x1] = d.x, c = q[k].c || '#4a3626', m = q[k].mat || 'painted', t = 0.09; b.box(m, [t, d.height + t, 0.05], [x0 - t / 2, (d.height + t) / 2, 0.055], { c, r: 0.012 }); b.box(m, [t, d.height + t, 0.05], [x1 + t / 2, (d.height + t) / 2, 0.055], { c, r: 0.012 }); b.box(m, [x1 - x0 + 2 * t + 0.06, 0.13, 0.065], [(x0 + x1) / 2, d.height + 0.09, 0.062], { c, r: 0.014 }); if (q[k].add) b.at((x0 + x1) / 2, 0, 0.06, 0, () => q[k].add(b, x1 - x0, d.height)); });
    for (const k of ['entry', 'exit']) if (q[k] && q[k].leaf) { const d = shell.doors.find(x => x.id === k), [x0, x1] = d.x, h = k === 'exit' ? x1 : x0, w = x1 - x0; leaf[k] = pivot(out[k], [h, 0, -0.07], b => b.at(k === 'exit' ? -w / 2 : w / 2, 0, 0, 0, () => q[k].leaf(b, w, d.height)), 'door leaf ' + k); leaf[k].userData.free = true; }
    out.crates = part('crates', (b, g) => { g.userData.crates = true; for (const x of [-0.5, 0.5]) b.at(x, 0.35, 0, 0, () => { b.box('ply', [0.8, 0.5, 0.6], [0, 0, 0], { c: '#c9a878', r: 0.01 }); for (const s of [-1, 1]) { b.box('steel', [0.04, 0.52, 0.62], [s * 0.37, 0, 0], { c: '#8b8f94' }); b.box('rubber', [0.18, 0.05, 0.03], [s * 0.18, 0.05, 0.31], { c: '#222' }); } }); }); out.crates.visible = false; return out;
  }

  /* ---- ready, checks, end */
  let warmed = false; async function ready() { await fonts(); await Promise.all(waits); drawPrints(); warmed = true; if (renderer.initTexture) { if (PG.tex) renderer.initTexture(PG.tex); } return kit; }
  function count(root = group) { let tris = 0, draws = 0; root.traverseVisible(m => { if (!m.isMesh || m.userData.hit) return; const g = m.geometry, n = (g.index ? g.index.count : g.attributes.position.count) / 3; tris += n * (m.isInstancedMesh ? m.count : 1); draws++; }); return { tris: Math.round(tris), draws }; }
  function check(ctx, room, extra = []) {
    const rows = [], add = (n, pass, d = '') => rows.push({ name: n, pass: !!pass, detail: String(d) }), D = data, c = count(), lim = detail ? [110000, 180] : [40000, 180];
    add('triangles', c.tris <= lim[0], `${c.tris} of ${lim[0]}`); add('draw calls', c.draws <= lim[1], `${c.draws} of ${lim[1]}`); add('no warnings', !warn.length, warn.join('; '));
    let foreign = [], lamps_ = 0; group.traverse(m => { if (m.isLight) lamps_++; if (m.isMesh && !(m.material.userData && m.material.userData.esc) && !m.userData.hit) foreign.push(m.name || m.parent.name); }); add("only the kit's materials, no THREE lights", !foreign.length && !lamps_, foreign.slice(0, 5).join(', ') + (lamps_ ? ` ${lamps_} lights` : ''));
    const mi = D.items.filter(i => !items[i.id] || !items[i.id].children.length).map(i => i.id); add('every item built', !mi.length, mi.join(', ')); const mp = D.pieces.filter(p => !PC[p.id].children.length).map(p => p.id); add('nothing missing from the nine pieces', !mp.length, mp.join(', '));
    const mech = D.puzzles.flatMap(p => p.solve.effects.map(e => e.mechanism)), mm = mech.filter(m => typeof (room.mechanisms || {})[m] !== 'function'); add('every mechanism moves', !mm.length, mm.join(', ')); const mn = D.puzzles.filter(p => !(room.inputs || {})[p.id]).map(p => p.id); add('every puzzle has an input', !mn.length, mn.join(', '));
    const mc = D.puzzles.filter(p => !(room.controls || []).some(x => x.puzzle === p.id)).map(p => p.id); add('every puzzle can be touched', !mc.length, mc.join(', ')); const mr = D.props.filter(p => !(room.props || {})[p.id]).map(p => p.id); add('every prop is there', !mr.length, mr.join(', ')); add('a finale', typeof room.finale === 'function');
    const ids = (room.controls || []).map(x => x.id), dup = ids.filter((x, i) => ids.indexOf(x) !== i); add('controls have ids of their own', !dup.length, dup.join(', ')); const dead = (room.controls || []).filter(x => !x.object || !(x.press || x.hold || x.drag || x.prop || x.read)).map(x => x.id); add('controls do something', !dead.length, dead.join(', '));
    // each item inside its box (at rest), its drawn meshes' true vertices, 0.35 m of grace sideways and out for moving parts is not needed at rest: 3 cm
    const bad = [], v = new V3(), inv = M4(); group.updateMatrixWorld(true); for (const it of D.items) { const g = items[it.id]; if (!g) continue; inv.copy(g.matrixWorld).invert(); const s = station(it.station), B = new THREE.Box3(); g.traverse(m => { if (!m.isMesh || m.isInstancedMesh || m.userData.hit || ['contact', 'pool', 'beam', 'smoke', 'halos'].includes(m.name) || m.userData.free) return; for (let o = m; o && o !== g; o = o.parent) if (!o.visible || o.userData.free) return; const a = m.geometry.attributes.position, st = Math.max(1, Math.floor(a.count / 1500)); for (let i = 0; i < a.count; i += st) B.expandByPoint(v.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld).applyMatrix4(inv)); }); if (B.isEmpty()) continue;
      const [w, h, d] = it.size, e = 0.035, y0 = s.type === 'ceiling' ? -h : s.type === 'floorhatch' ? -h : it.base || 0, y1 = s.type === 'ceiling' ? 0 : s.type === 'floorhatch' ? 0.5 : y0 + h, z0 = s.wall ? (/window/.test(s.type) ? -0.45 : 0) : -d / 2, z1 = s.wall ? d : d / 2; if (B.min.x < -w / 2 - e || B.max.x > w / 2 + e || B.min.y < y0 - e || B.max.y > y1 + e || B.min.z < z0 - e || B.max.z > z1 + e) bad.push(`${it.id} x ${B.min.x.toFixed(2)}…${B.max.x.toFixed(2)} y ${B.min.y.toFixed(2)}…${B.max.y.toFixed(2)} z ${B.min.z.toFixed(2)}…${B.max.z.toFixed(2)} (may be ±${w / 2}, ${y0}…${y1}, ${z0}…${z1})`); } add('every item inside its size', !bad.length, bad.join('; '));
    if (ctx && ctx.framework) rows.push(...ctx.framework(room)); rows.push(...(typeof extra === 'function' ? extra() : extra)); return { pass: rows.every(r => r.pass), rows };
  }
  let gone = false; function dispose() { if (gone) return; gone = true; group.removeFromParent(); for (const x of own) x.dispose(); own.length = 0; if (--SH.users <= 0) { if (SH.arr) { SH.arr.dif.dispose(); SH.arr.nor.dispose(); SH.arr = null; } SH.users = 0; } }
  function setMatrix(m) { U.uInv.value.copy(m).invert(); }
  const kit = { THREE, detail, mat, material, builder, pivot, print, printPage, font: FONT, ready, screen, lamps, pool, beam, smoke, contact, hit, station, item, items, piece, pieces: () => PC, loose, group, skins, softGoods, leaf, doors, ambient, light, lights, setMatrix, house: k => { U.uHouse.value = k; }, lampsK: k => { U.uLampK.value = k; }, uniforms: U, ease, rng, count, check, dispose, warnings: warn, col, get warmed() { return warmed; }, keep, mesh: m => m, lib: { RoundedBoxGeometry, mergeGeometries } };
  return kit;
}

/* ---------------------------------------------------------------- THE SHELL: the empty room every set goes into. Returns the group and its live parts. number: painted on the hatch wall. */
export function buildShell(kit, shell, q = {}) {
  const { THREE } = kit, g = new THREE.Group(); g.name = 'room shell'; const W = shell.size.width, D = shell.size.depth, H = shell.size.height, SL = shell.size.slab, b = kit.builder(), det = kit.detail, [en, ex, ha] = shell.doors;
  // floor: sealed ply on concrete, its sockets
  const P = 0.4, cx = 3, cz = 1.7, F = (x0, x1, z0, z1) => b.box('ply', [x1 - x0, 0.03, z1 - z0], [(x0 + x1) / 2, -0.017, (z0 + z1) / 2], { c: '#8f7a5c', r: 0 }); F(0, W, 0, cz - P); F(0, W, cz + P, D); F(0, cx - P, cz - P, cz + P); F(cx + P, W, cz - P, cz + P);
  for (const [w, d, x, z] of [[2 * P, 0.02, cx, cz - P], [2 * P, 0.02, cx, cz + P], [0.02, 2 * P, cx - P, cz], [0.02, 2 * P, cx + P, cz]]) b.box('concrete', [w, 0.42, d], [x, -0.21, z], { c: '#6d6a65', r: 0 }); b.box('concrete', [2 * P, 0.02, 2 * P], [cx, -0.42, cz], { c: '#5d5a55', r: 0 });
  if (det) for (let x = 0.6; x < W; x += 0.6) for (let z = 0.6; z < D; z += 0.6) if (Math.abs(x - cx) > P + 0.03 || Math.abs(z - cz) > P + 0.03) b.cyl('brass', [0.016, 0.016, 0.002], [x, -0.0012, z], { seg: 8 });
  // walls: painted board, a hair outside the room so the skins cover them, the openings left
  const wc = '#a9aaa6', wall = (len, holes, at) => { let r = [[0, len, 0, H]]; at(() => b.box('plaster', [len, SL - H, 0.02], [len / 2, (H + SL) / 2, -0.011], { c: '#4b4c4d', r: 0 })); for (const h of holes) r = r.flatMap(([x0, x1, y0, y1]) => h[1] <= x0 || h[0] >= x1 || h[2] <= y0 ? [[x0, x1, y0, y1]] : [[x0, h[0], y0, y1], [h[1], x1, y0, y1], [h[0], h[1], h[2], y1]].filter(v => v[1] - v[0] > 0.01 && v[3] - v[2] > 0.01)); at(() => { for (const [x0, x1, y0, y1] of r) b.box('plaster', [x1 - x0, y1 - y0, 0.02], [(x0 + x1) / 2, (y0 + y1) / 2, -0.011], { c: wc, r: 0 }); if (det) for (const y of [0.3, 1.2, 2.4]) { let s = [[0, len]]; for (const h of holes) if (y < h[2]) s = s.flatMap(([a, c]) => h[1] <= a || h[0] >= c ? [[a, c]] : [[a, Math.max(a, h[0])], [Math.min(c, h[1]), c]].filter(v => v[1] - v[0] > 0.05)); for (const [a, c] of s) b.box('steel', [c - a, 0.05, 0.012], [(a + c) / 2, y, 0.002], { c: '#8b9096', r: 0.002 }); } }); };
  if (q.walls !== false) { wall(D, [], f => b.at(0, 0, D, Math.PI / 2, f)); wall(D, [], f => b.at(W, 0, 0, -Math.PI / 2, f)); wall(W, [[en.x[0], en.x[1], en.height], [ex.x[0], ex.x[1], ex.height]], f => b.at(0, 0, 0, 0, f)); wall(W, [[W - ha.x[1], W - ha.x[0], ha.height]], f => b.at(W, 0, D, Math.PI, f)); }
  b.box('concrete', [W, 0.05, D], [W / 2, SL + 0.025, D / 2], { c: '#4c4b49', r: 0 });
  for (let x = 0.5; x < W; x += 1) b.tube('gloss', [[x, H, 0.02], [x, H, D - 0.02]], 0.024, { c: '#17181b' }); for (let z = 0.5; z < D; z += 1) b.tube('gloss', [[0.02, H + 0.05, z], [W - 0.02, H + 0.05, z]], 0.024, { c: '#17181b' });
  // what is always there
  const fx = id => shell.fixed.find(f => f.id === id).at;
  for (const id of ['speaker-1', 'speaker-2']) { const p = fx(id); b.cyl('plastic', [0.11, 0.12, 0.05], [p[0], p[1], p[2]], { c: '#e6e6e2' }); b.cyl('metal', [0.09, 0.09, 0.008], [p[0], p[1] - 0.027, p[2]], { c: '#9a9c9e' }); } { const p = fx('smoke-head'); b.lathe('plastic', [[0, -0.05], [0.04, -0.045], [0.055, -0.02], [0.05, 0]], [p[0], p[1], p[2]], { c: '#f0f0ec' }); }
  for (const c of shell.cameras) { const a = Math.atan2(c.lookAt[0] - c.at[0], c.lookAt[2] - c.at[2]); b.at(c.at[0], c.at[1], c.at[2], a, () => { b.sphere('gloss', 0.055, [0, -0.02, 0.02], { c: '#111318' }); b.cyl('plastic', [0.065, 0.065, 0.05], [0, 0.03, 0], { c: '#e2e3e2' }); }); }
  { const p = fx('intercom'); b.box('metal', [0.12, 0.2, 0.025], [p[0], p[1], p[2] + 0.03], { c: '#c9cccd', r: 0.01 }); if (det) for (let i = 0; i < 5; i++) b.box('gloss', [0.07, 0.005, 0.004], [p[0], p[1] + 0.03 + i * 0.012, p[2] + 0.044], { c: '#222', r: 0 }); b.cyl('gloss', [0.022, 0.024, 0.012], [p[0], p[1] - 0.05, p[2] + 0.046], { c: '#d9a21b', rot: [Math.PI / 2, 0, 0] }); }
  { const p = fx('exit-button'); b.box('plastic', [0.11, 0.11, 0.03], [p[0], p[1], p[2] + 0.032], { c: '#f2f2ee', r: 0.01 }); b.cyl('gloss', [0.036, 0.04, 0.022], [p[0], p[1], p[2] + 0.056], { c: '#1fa64a', rot: [Math.PI / 2, 0, 0] }); }
  b.into(g, 'shell');
  const cam = kit.lamps(g, shell.cameras.map(c => ({ p: [c.at[0] + Math.sign(3 - c.at[0]) * 0.05, c.at[1] - 0.03, c.at[2] + Math.sign(3.5 - c.at[2]) * 0.05], r: 0.004, c: '#ff3020' })), { k: 0.8 });
  // the clock and the hint screen
  const cl = fx('clock'), clock = kit.screen(288, 96, [0.84, 0.26]), cf = kit.pivot(g, [cl[0], cl[1], cl[2]], b => { b.box('plastic', [0.9, 0.32, 0.05], [0, 0, 0.0], { c: '#15161a', r: 0.012 }); }); cf.rotation.y = Math.PI; clock.mesh.position.z = 0.0275; cf.add(clock.mesh); cf.position.z -= 0.03;
  const hs = fx('hint-screen'), hint = kit.screen(512, 296, [0.86, 0.48]), hf = kit.pivot(g, [hs[0], hs[1], hs[2] + 0.02], b => { b.box('plastic', [0.92, 0.54, 0.05], [0, 0, 0], { c: '#15161a', r: 0.012 }); }); hint.mesh.position.z = 0.0275; hf.add(hint.mesh); const rim = kit.material('glow', { c: '#ffb545', glow: 0 }); const rb = kit.pivot(hf, [0, 0, 0.02], b => { b.frame('glow', [0.93, 0.55], [0, 0, 0], { bar: 0.02, depth: 0.012, lip: false }); }, 'hint rim', { glow: rim });
  let lastC = ''; const setClock = (s, k = 1) => { const n = Math.max(0, Math.ceil(s)), t = `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}` + (k ? '' : '-'); if (t === lastC) return; lastC = t; clock.draw((g, w, h) => { g.fillStyle = '#0a0506'; g.fillRect(0, 0, w, h); g.font = `bold 92px "Courier New", monospace`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(255,40,20,0.10)'; g.fillText('88:88', w / 2, h / 2 + 5); if (k) { g.fillStyle = '#ff4326'; g.fillText(t, w / 2, h / 2 + 5); } }); };
  const wrap = (g, s, w) => { const out = []; let l = ''; for (const x of s.split(' ')) { if (g.measureText(l + ' ' + x).width > w && l) { out.push(l); l = x; } else l = l ? l + ' ' + x : x; } if (l) out.push(l); return out; };
  const setHint = (text, k = 1) => { rim.set({ glow: text ? 0.9 * k : 0 }); hint.draw((g, w, h) => { const G = g.createLinearGradient(0, 0, 0, h); G.addColorStop(0, text ? '#15202c' : '#0a0c10'); G.addColorStop(1, '#07090d'); g.fillStyle = G; g.fillRect(0, 0, w, h); if (!text) return; g.fillStyle = '#ffb545'; g.font = '28px ' + FONT.sans; g.textAlign = 'center'; g.fillText('MESSAGE', w / 2, 40); g.fillStyle = '#f2ede2'; let fs = 40, L; do { g.font = `${fs}px ` + FONT.serif; L = wrap(g, text, w - 50); fs -= 3; } while (L.length * fs * 1.25 > h - 80 && fs > 16); L.forEach((s, i) => g.fillText(s, w / 2, (h + 40) / 2 + (i - (L.length - 1) / 2) * (fs + 3) * 1.22 + 6)); }); };
  setClock(3600); setHint('');
  const btn = kit.hit(g, [0.16, 0.16, 0.12], [fx('exit-button')[0], fx('exit-button')[1], 0.06]), call = kit.hit(g, [0.13, 0.2, 0.12], [fx('intercom')[0], fx('intercom')[1], 0.06]);
  return { group: g, setClock, setHint, cam, exitButton: btn, callButton: call, clock, hint };
}
