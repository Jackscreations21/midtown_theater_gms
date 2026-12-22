// THE LANDMARKS' KIT (2026-12-22): the shared materials, textures and geometry helpers that assets/city/landmarks.js builds
// every landmark from. Exteriors only. One material per surface kind, shared by every landmark (so a landmark is one draw
// call per material it uses); colour comes from vertex colours over a neutral CC0 texture. Night is faked: lit windows
// through emissive maps and vertex colours, floodlighting through a shader patch that lifts the walls near the ground,
// lamps (crowns, signs, bulbs) through vertex colours, never a real light. Deterministic: every random draw comes from a
// seeded generator; the canvases are drawn from fixed seeds.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const TEX_BASE = new URL('./landmarks-tex/', import.meta.url).href;

// ------------------------------------------------------------------------------------------------ seeded randomness
export function hashStr(s) { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; }
export function rng(seed) {
  let a = (typeof seed === 'string' ? hashStr(seed) : seed) >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ------------------------------------------------------------------------------------------------ night uniforms
export const NIGHT = { value: 0 };          // 0 day … 1 night: lit windows, lamps
export const FLOOD = { value: 0 };          // floodlighting on masonry (follows NIGHT)
const nightMats = [];                        // materials whose emissiveIntensity follows the night
const beamMats = [];                         // additive beams: their opacity follows the night
export function setNight(v) {
  NIGHT.value = v; FLOOD.value = v;
  for (const [m, k] of nightMats) m.emissiveIntensity = v * k;
  for (const m of beamMats) { m.opacity = v * 0.5; m.visible = v > 0.01; }
}

// ------------------------------------------------------------------------------------------------ canvas textures
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function texFrom(c, srgb = true) {
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}
// A curtain wall: 4 x 4 panels per tile (u: 4 panels, v: 4 floors); mullions, spandrels, glass with a sky gradient.
function curtainTex(seed) {
  const R = rng(seed), W = 1024, c = canvas(W, W), g = c.getContext('2d'), e = canvas(W, W), ge = e.getContext('2d');
  ge.fillStyle = '#000'; ge.fillRect(0, 0, W, W);
  const cw = W / 8, ch = W / 8;
  for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
    const x = i * cw, y = j * ch;
    const grd = g.createLinearGradient(0, y, 0, y + ch);
    const b = 0.85 + R() * 0.3;
    grd.addColorStop(0, `rgb(${150 * b | 0},${178 * b | 0},${196 * b | 0})`); grd.addColorStop(1, `rgb(${70 * b | 0},${96 * b | 0},${118 * b | 0})`);
    g.fillStyle = grd; g.fillRect(x, y, cw, ch);
    g.fillStyle = 'rgba(40,48,56,0.85)'; g.fillRect(x, y + ch * 0.80, cw, ch * 0.20);              // spandrel
    if (R() < 0.3) {                                                                              // a lit office: warm or cool
      const warm = R() < 0.6, k = 0.3 + R() * 0.5;
      ge.fillStyle = warm ? `rgb(${255 * k | 0},${205 * k | 0},${140 * k | 0})` : `rgb(${200 * k | 0},${225 * k | 0},${255 * k | 0})`;
      ge.fillRect(x + 3, y + 3, cw - 6, ch * 0.78 - 3);
    }
  }
  g.fillStyle = '#d9dde0';
  for (let i = 0; i <= 8; i++) { g.fillRect(i * cw - 3, 0, 6, W); }
  for (let j = 0; j <= 8; j++) { g.fillRect(0, j * ch - 3, W, 6); g.fillRect(0, j * ch + ch * 0.8 - 1, W, 2); }
  return [half(texFrom(c)), half(texFrom(e))];
}
// Punched windows in a wall: 4 x 4 per tile. style 'rect' or 'arch'. Wall light (tinted by vertex colour), glass dark.
function half(t) { t.repeat.set(0.5, 0.5); return t; }        // 8 x 8 cells per image, so one UV unit still spans 4 cells
function punchedTex(seed, style) {
  const R = rng(seed), W = 1024, c = canvas(W, W), g = c.getContext('2d'), e = canvas(W, W), ge = e.getContext('2d');
  g.fillStyle = '#e6e2da'; g.fillRect(0, 0, W, W);
  for (let i = 0; i < 10000; i++) { const v = 200 + R() * 50 | 0; g.fillStyle = `rgba(${v},${v - 4},${v - 10},0.25)`; g.fillRect(R() * W, R() * W, 2 + R() * 5, 2 + R() * 5); }
  ge.fillStyle = '#000'; ge.fillRect(0, 0, W, W);
  const cw = W / 8, ch = W / 8;
  for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
    const x = i * cw, y = j * ch;
    const ww = cw * (style === 'arch' ? 0.46 : 0.52), wh = ch * (style === 'arch' ? 0.62 : 0.56);
    const x0 = x + (cw - ww) / 2, y0 = y + ch * 0.18;
    const path = (gg, inset) => {
      gg.beginPath();
      if (style === 'arch') {
        const r = ww / 2 - inset;
        gg.moveTo(x0 + inset, y0 + wh - inset); gg.lineTo(x0 + inset, y0 + r + inset);
        gg.arc(x0 + ww / 2, y0 + r + inset, r, Math.PI, 0); gg.lineTo(x0 + ww - inset, y0 + wh - inset); gg.closePath();
      } else gg.rect(x0 + inset, y0 + inset, ww - 2 * inset, wh - 2 * inset);
    };
    g.fillStyle = '#b9b2a6'; path(g, -5); g.fill();                                                // surround
    const grd = g.createLinearGradient(0, y0, 0, y0 + wh); grd.addColorStop(0, '#5d6d78'); grd.addColorStop(1, '#27313a');
    g.fillStyle = grd; path(g, 0); g.fill();
    g.fillStyle = 'rgba(225,225,220,0.9)'; g.fillRect(x0 + ww / 2 - 1.5, y0, 3, wh); g.fillRect(x0, y0 + wh * 0.55, ww, 3);   // glazing bars
    g.fillStyle = '#cfc8bb'; g.fillRect(x0 - 7, y0 + wh, ww + 14, 7);                                // sill
    if (R() < 0.3) { const k = 0.5 + R() * 0.5; ge.fillStyle = `rgb(${255 * k | 0},${196 * k | 0},${120 * k | 0})`; path(ge, 1); ge.fill(); }
  }
  return [half(texFrom(c)), half(texFrom(e))];
}
// Car park asphalt: one tile = 2 rows of 10 bays (25 m x 12 m in UV metres set by the caller).
function asphaltTex(seed) {
  const R = rng(seed), W = 512, c = canvas(W, W), g = c.getContext('2d');
  g.fillStyle = '#4a4b4d'; g.fillRect(0, 0, W, W);
  for (let i = 0; i < 9000; i++) { const v = 55 + R() * 40 | 0; g.fillStyle = `rgba(${v},${v},${v + 2},0.5)`; g.fillRect(R() * W, R() * W, 2, 2); }
  g.fillStyle = 'rgba(235,235,225,0.85)';
  for (let i = 0; i <= 10; i++) { g.fillRect(i * W / 10 - 2, 0, 4, W * 0.42); g.fillRect(i * W / 10 - 2, W * 0.58, 4, W * 0.42); }
  return texFrom(c);
}
// The lettering atlas: each landmark's own name, white on clear, one row per string.
const LETTERS = { rows: [], canvas: null, tex: null, H: 96, W: 2048 };
export function registerLetters(list) {
  for (const s of list) if (!LETTERS.rows.find(r => r.s === s)) LETTERS.rows.push({ s });
}
function lettersTex() {
  if (LETTERS.tex) return LETTERS.tex;
  const n = Math.max(1, LETTERS.rows.length), rowsH = 1 << Math.ceil(Math.log2(n * LETTERS.H));
  const c = canvas(LETTERS.W, rowsH), g = c.getContext('2d');
  g.clearRect(0, 0, LETTERS.W, rowsH);
  LETTERS.rows.forEach((r, i) => {
    let size = 76; g.font = `600 ${size}px Georgia, "Times New Roman", serif`;
    let w = g.measureText(r.s).width; if (w > LETTERS.W - 16) { size = size * (LETTERS.W - 16) / w; g.font = `600 ${size}px Georgia, serif`; w = g.measureText(r.s).width; }
    g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(r.s, 8, i * LETTERS.H + LETTERS.H / 2);
    r.u0 = 8 / LETTERS.W; r.u1 = (8 + w) / LETTERS.W; r.v1 = 1 - (i * LETTERS.H + 8) / rowsH; r.v0 = 1 - ((i + 1) * LETTERS.H - 8) / rowsH; r.aspect = w / (LETTERS.H - 16);
  });
  LETTERS.canvas = c; LETTERS.tex = texFrom(c); LETTERS.tex.wrapS = LETTERS.tex.wrapT = THREE.ClampToEdgeWrapping;
  return LETTERS.tex;
}

// ------------------------------------------------------------------------------------------------ materials
let MATS = null;
const loader = new THREE.TextureLoader();
function photo(name, srgb, rep) {
  const t = loader.load(TEX_BASE + name); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (rep) t.repeat.set(rep, rep); return t;
}
// The patches: 'flood' lifts the walls near the ground at night (a floodlight's wash); 'pane' takes its emissive from the
// vertex colour (the lit room behind the glass) and its diffuse from the material alone; 'lamp' glows its vertex colour.
function patch(m, kind) {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uNight = NIGHT; sh.uniforms.uFlood = FLOOD;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vLY;\nattribute vec3 night;\nvarying vec3 vNt;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLY = position.y; vNt = night;');
    let f = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLY;\nvarying vec3 vNt;\nuniform float uNight;\nuniform float uFlood;');
    // the floodlight: strength vNt.x, fading over vNt.y metres up from the height vNt.z (and fast below it)
    if (kind === 'flood') f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' +
      'float fdy = vLY - vNt.z; float fw = fdy >= 0.0 ? exp(-fdy / max(vNt.y, 0.5)) : exp(fdy / 1.5);\n' +
      'totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0,0.84,0.64) * uFlood * vNt.x * (0.75 * fw + 0.05);');
    if (kind === 'pane') f = f.replace('#include <color_fragment>', '').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' +
      'totalEmissiveRadiance += vColor.rgb * uNight * 1.6;');
    if (kind === 'lamp') f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' +
      'totalEmissiveRadiance += vColor.rgb * uNight * 2.2;');
    if (kind === 'tintEm') f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vColor.rgb;');
    sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'lm-' + kind;
  return m;
}
export function materials() {
  if (MATS) return MATS;
  const std = (o, kind) => patch(new THREE.MeshStandardMaterial({ vertexColors: true, ...o }), kind || 'flood');
  const [cMap, cEm] = curtainTex(7), [pMap, pEm] = punchedTex(11, 'rect'), [aMap, aEm] = punchedTex(13, 'arch');
  MATS = {
    stucco: std({ map: photo('plaster_color.jpg', true), normalMap: photo('plaster_normal.jpg', false), normalScale: new THREE.Vector2(0.6, 0.6), roughness: 0.92 }),
    brick: std({ map: photo('brick_color.jpg', true), normalMap: photo('brick_normal.jpg', false), roughness: 0.9 }),
    tile: std({ map: photo('rooftile_color.jpg', true), normalMap: photo('rooftile_normal.jpg', false), roughness: 0.75 }),
    metal: std({ map: photo('corrugated_color.jpg', true), normalMap: photo('corrugated_normal.jpg', false), roughness: 0.5, metalness: 0.55 }),
    concrete: std({ map: photo('concrete_color.jpg', true), normalMap: photo('concrete_normal.jpg', false), normalScale: new THREE.Vector2(0.5, 0.5), roughness: 0.95 }),
    trim: std({ roughness: 0.6 }),                                                                 // smooth painted mouldings, columns, frames
    paint: std({ roughness: 0.42, metalness: 0.35 }),                                             // painted steel: cranes, the wheel, rails
    glass: patch(new THREE.MeshStandardMaterial({ vertexColors: true, map: cMap, emissiveMap: cEm, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.12, metalness: 0.65 }), 'none'),
    win: std({ map: pMap, emissiveMap: pEm, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.8 }),
    winArch: std({ map: aMap, emissiveMap: aEm, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.8 }),
    pane: patch(new THREE.MeshStandardMaterial({ vertexColors: true, color: 0x6a7f8e, roughness: 0.14, metalness: 0.55 }), 'pane'),
    lamp: patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }), 'lamp'),
    asphalt: patch(new THREE.MeshStandardMaterial({ vertexColors: true, map: asphaltTex(5), roughness: 0.95 }), 'none'),
    letters: null,
    beam: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }),
  };
  MATS.beam.visible = false; beamMats.push(MATS.beam);
  for (const k of ['glass', 'win', 'winArch']) nightMats.push([MATS[k], k === 'glass' ? 0.8 : 1.0]);
  for (const k in MATS) if (MATS[k]) MATS[k].name = 'lm-' + k;
  return MATS;
}
function lettersMat() {
  const M = materials();
  if (!M.letters) {
    const t = lettersTex();
    M.letters = patch(new THREE.MeshStandardMaterial({ vertexColors: true, map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0, transparent: true, alphaTest: 0.35, roughness: 0.4, metalness: 0.2, side: THREE.DoubleSide, depthWrite: false }), 'tintEm');
    M.letters.name = 'lm-letters'; nightMats.push([M.letters, 1.6]);
  }
  return M.letters;
}
export function disposeShared() {
  if (!MATS) return;
  for (const k in MATS) { const m = MATS[k]; if (!m) continue; for (const p of ['map', 'normalMap', 'emissiveMap']) m[p] && m[p].dispose(); m.dispose(); }
  MATS = null; nightMats.length = 0; beamMats.length = 0; LETTERS.tex = null;
}

// ------------------------------------------------------------------------------------------------ geometry helpers
const _v = new THREE.Vector3(), _c = new THREE.Color();
export function col(hex) { return new THREE.Color(hex); }         // sRGB hex -> working (linear) colour
function areaXZ(P) { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; }
export function rectPoly(cx, cz, w, d) { return [[cx - w / 2, cz - d / 2], [cx + w / 2, cz - d / 2], [cx + w / 2, cz + d / 2], [cx - w / 2, cz + d / 2]]; }
export function circlePoly(cx, cz, r, n = 24, a0 = 0) { const P = []; for (let i = 0; i < n; i++) { const a = a0 + i / n * Math.PI * 2; P.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } return P; }
// Round a polygon's corners (r metres, n segments per corner): real buildings have no razor corners.
export function roundPoly(P, r, n = 3) {
  if (r <= 0 || n < 1) return P.slice();
  const out = [];
  for (let i = 0; i < P.length; i++) {
    const a = P[(i - 1 + P.length) % P.length], b = P[i], c = P[(i + 1) % P.length];
    const d1 = [a[0] - b[0], a[1] - b[1]], d2 = [c[0] - b[0], c[1] - b[1]];
    const l1 = Math.hypot(...d1), l2 = Math.hypot(...d2), rr = Math.min(r, l1 * 0.45, l2 * 0.45);
    const p1 = [b[0] + d1[0] / l1 * rr, b[1] + d1[1] / l1 * rr], p2 = [b[0] + d2[0] / l2 * rr, b[1] + d2[1] / l2 * rr];
    for (let k = 0; k <= n; k++) {                                   // a quadratic bezier through the corner
      const t = k / n, u = 1 - t;
      out.push([u * u * p1[0] + 2 * u * t * b[0] + t * t * p2[0], u * u * p1[1] + 2 * u * t * b[1] + t * t * p2[1]]);
    }
  }
  return out;
}
export function offsetPoly(P, d) {                                   // grow (+) or shrink (-) a CCW-or-CW polygon by d
  const s = areaXZ(P) > 0 ? 1 : -1, out = [];
  for (let i = 0; i < P.length; i++) {
    const a = P[(i - 1 + P.length) % P.length], b = P[i], c = P[(i + 1) % P.length];
    const n1 = norm2([(b[1] - a[1]) * s, -(b[0] - a[0]) * s]), n2 = norm2([(c[1] - b[1]) * s, -(c[0] - b[0]) * s]);
    const m = norm2([n1[0] + n2[0], n1[1] + n2[1]]), k = d / Math.max(0.3, m[0] * n1[0] + m[1] * n1[1]);
    out.push([b[0] + m[0] * k, b[1] + m[1] * k]);
  }
  return out;
}
function norm2(v) { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; }

// The kit: collects triangles per material in the landmark's own frame, then merges each material into one mesh.
// q is the level: 2 near, 1 mid, 0 far. A part given {min: 1} appears only at mid and near; {min: 2} near only.
export class Kit {
  constructor(id, q) {
    this.id = id; this.q = q; this.R = rng(id + ':' + 7); this.buckets = {}; this.M = new THREE.Matrix4(); this.stack = [];
    this.night = [0.6, 11, 0];                                     // the floodlight on what is added next: strength, fade (m), from height
  }
  seg(n, floor = 3) { return Math.max(floor, Math.round(this.q === 2 ? n : this.q === 1 ? n / 2 : n / 4)); }
  at(x, y, z, rotY = 0, s = 1) {                                     // push a local frame
    this.stack.push(this.M.clone());
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rotY), new THREE.Vector3(s, s, s));
    this.M = this.M.clone().multiply(m); return this;
  }
  pop() { this.M = this.stack.pop(); return this; }
  ok(o) { return !o || o.min === undefined || this.q >= o.min; }
  flood(strength, fade = 11, from = 0) { this.night = [strength, fade, from]; return this; }
  // Raw triangles: arrays of [x,y,z] / [u,v]. normals computed flat unless given.
  push(mat, pos, nor, uv, color) {
    const b = this.buckets[mat] || (this.buckets[mat] = { pos: [], nor: [], uv: [], col: [], nt: [] });
    const [n0, n1, n2] = this.night;
    const c = color instanceof THREE.Color ? color : col(color);
    const nm = new THREE.Matrix3().getNormalMatrix(this.M);
    for (let i = 0; i < pos.length; i++) {
      _v.set(pos[i][0], pos[i][1], pos[i][2]).applyMatrix4(this.M); b.pos.push(_v.x, _v.y, _v.z);
      _v.set(nor[i][0], nor[i][1], nor[i][2]).applyMatrix3(nm).normalize(); b.nor.push(_v.x, _v.y, _v.z);
      b.uv.push(uv[i][0], uv[i][1]); b.col.push(c.r, c.g, c.b); b.nt.push(n0, n1, n2);
    }
  }
  // A planar polygon (3D points, convex or fan-able from the first point), normal by Newell, UVs projected in metres.
  face(P, mat, color, su = 1, sv = 1, o) {
    if (!this.ok(o)) return;
    const n = [0, 0, 0];
    for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; n[0] += (a[1] - b[1]) * (a[2] + b[2]); n[1] += (a[2] - b[2]) * (a[0] + b[0]); n[2] += (a[0] - b[0]) * (a[1] + b[1]); }
    const nl = Math.hypot(...n) || 1; n[0] /= nl; n[1] /= nl; n[2] /= nl;
    let ux = [-n[2], 0, n[0]]; let ul = Math.hypot(ux[0], ux[2]);
    if (ul < 0.2) { ux = [1, 0, 0]; ul = 1; } ux = [ux[0] / ul, 0, ux[2] / ul];
    const vx = [n[1] * ux[2] - n[2] * ux[1], n[2] * ux[0] - n[0] * ux[2], n[0] * ux[1] - n[1] * ux[0]];
    const uvOf = p => [(p[0] * ux[0] + p[1] * ux[1] + p[2] * ux[2]) / su + (o && o.u0 || 0), (p[0] * vx[0] + p[1] * vx[1] + p[2] * vx[2]) / sv + (o && o.v0 || 0)];
    const pos = [], nor = [], uv = [];
    for (let i = 1; i < P.length - 1; i++) for (const p of [P[0], P[i], P[i + 1]]) { pos.push(p); nor.push(n); uv.push(uvOf(p)); }
    this.push(mat, pos, nor, uv, color);
  }
  quad(a, b, c, d, mat, color, su, sv, o) { this.face([a, b, c, d], mat, color, su, sv, o); }
  // A vertical prism over a polygon in plan (x,z): walls, top cap, optional bottom. uv: [su, sv] metres per texture repeat;
  // vy0: the height texture v=0 sits at (for windows lined up with floors).
  prism(P, y0, y1, mat, color, o = {}) {
    if (!this.ok(o)) return;
    if (areaXZ(P) < 0) P = P.slice().reverse();
    const su = o.uv ? o.uv[0] : 2, sv = o.uv ? o.uv[1] : 2, vy0 = o.vy0 === undefined ? y0 : o.vy0, smooth = o.smooth === undefined ? 28 : o.smooth;
    const N = P.length, pos = [], nor = [], uv = [];
    const en = []; for (let i = 0; i < N; i++) { const a = P[i], b = P[(i + 1) % N]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; en.push([(b[1] - a[1]) / l, 0, -(b[0] - a[0]) / l]); }
    const cosT = Math.cos(smooth * Math.PI / 180);
    let s = o.u0 || 0;
    for (let i = 0; i < N; i++) {
      const a = P[i], b = P[(i + 1) % N], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l < 1e-6) continue;
      const n0 = en[i], nPrev = en[(i - 1 + N) % N], nNext = en[(i + 1) % N];
      const avg = (m) => { const d = m[0] * n0[0] + m[2] * n0[2]; if (d < cosT) return n0; const v = [m[0] + n0[0], 0, m[2] + n0[2]]; const k = Math.hypot(v[0], v[2]); return [v[0] / k, 0, v[2] / k]; };
      const na = avg(nPrev), nb = avg(nNext);
      const A0 = [a[0], y0, a[1]], B0 = [b[0], y0, b[1]], A1 = [a[0], y1, a[1]], B1 = [b[0], y1, b[1]];
      const ua = s / su, ub = (s + l) / su, va = (y0 - vy0) / sv, vb = (y1 - vy0) / sv;
      pos.push(A0, B0, B1, A0, B1, A1); nor.push(na, nb, nb, na, nb, na);
      uv.push([ua, va], [ub, va], [ub, vb], [ua, va], [ub, vb], [ua, vb]);
      s += l;
    }
    // walls wind A0,B0,B1: outward for a CCW (positive area) ring with x right, z down — check once and flip if needed
    if (pos.length) this.pushWound(mat, pos, nor, uv, color);
    if (o.cap !== false) this.cap(P, y1, o.capMat || mat, o.capColor || color, 1, o.capUV || su);
    if (o.bottom) this.cap(P, y0, mat, color, -1, su);
  }
  pushWound(mat, pos, nor, uv, color) {
    for (let i = 0; i < pos.length; i += 3) {
      const a = pos[i], b = pos[i + 1], c = pos[i + 2];
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
      const nn = nor[i]; if (cx * nn[0] + cy * nn[1] + cz * nn[2] < 0) {
        [pos[i + 1], pos[i + 2]] = [pos[i + 2], pos[i + 1]]; [nor[i + 1], nor[i + 2]] = [nor[i + 2], nor[i + 1]]; [uv[i + 1], uv[i + 2]] = [uv[i + 2], uv[i + 1]];
      }
    }
    this.push(mat, pos, nor, uv, color);
  }
  cap(P, y, mat, color, dir = 1, su = 2, holes = []) {
    const contour = P.map(p => new THREE.Vector2(p[0], p[1])), hs = holes.map(h => h.map(p => new THREE.Vector2(p[0], p[1])));
    const all = contour.concat(...hs);
    const tris = THREE.ShapeUtils.triangulateShape(contour, hs);
    const pos = [], nor = [], uv = [], n = [0, dir, 0];
    for (const t of tris) for (const k of t) { const p = all[k]; pos.push([p.x, y, p.y]); nor.push(n); uv.push([p.x / su, p.y / su]); }
    this.pushWound(mat, pos, nor, uv, color);
  }
  box(cx, cy, cz, w, h, d, mat, color, o = {}) {                  // cy = the bottom
    const r = o.r || 0, P = r > 0 ? roundPoly(rectPoly(cx, cz, w, d), r, o.rn || this.seg(3, 1)) : rectPoly(cx, cz, w, d);
    this.prism(P, cy, cy + h, mat, color, o);
  }
  // A body of revolution: profile [[r, y], …] bottom to top. Smooth round the axis; along the profile each segment is
  // flat-shaded (crisp mouldings) unless o.smooth. o.flat: faceted round the axis too (octagonal spires).
  lathe(prof, segs, mat, color, o = {}) {
    if (!this.ok(o)) return;
    const n = segs, p0 = o.phi0 || 0, pl = o.phiLen || Math.PI * 2, su = o.su || 2, sv = o.sv || 2;
    const pos = [], nor = [], uv = [];
    const cum = [0]; for (let i = 1; i < prof.length; i++) cum.push(cum[i - 1] + Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]));
    const Rm = Math.max(...prof.map(p => p[0]));
    const pn = []; for (let i = 0; i < prof.length - 1; i++) { const dr = prof[i + 1][0] - prof[i][0], dy = prof[i + 1][1] - prof[i][1], l = Math.hypot(dr, dy) || 1; pn.push([dy / l, -dr / l]); }
    const pnAt = (i, seg) => { if (!o.smooth) return pn[seg]; const a = pn[Math.max(0, i - 1)], b = pn[Math.min(pn.length - 1, i)]; const v = [a[0] + b[0], a[1] + b[1]]; const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l]; };
    for (let j = 0; j < n; j++) {
      const a0 = p0 + pl * j / n, a1 = p0 + pl * (j + 1) / n, am = (a0 + a1) / 2;
      for (let i = 0; i < prof.length - 1; i++) {
        const P = (k, a) => [prof[k][0] * Math.sin(a), prof[k][1], prof[k][0] * Math.cos(a)];
        const N = (k, a) => { const q = pnAt(k, i); const aa = o.flat ? am : a; return [q[0] * Math.sin(aa), q[1], q[0] * Math.cos(aa)]; };
        const U = (a) => a * Rm / su, V = (k) => cum[k] / sv;
        const A = P(i, a0), B = P(i, a1), C = P(i + 1, a1), D = P(i + 1, a0);
        if (prof[i][0] > 1e-6) { pos.push(A, B, C); nor.push(N(i, a0), N(i, a1), N(i + 1, a1)); uv.push([U(a0), V(i)], [U(a1), V(i)], [U(a1), V(i + 1)]); }
        if (prof[i + 1][0] > 1e-6) { pos.push(A, C, D); nor.push(N(i, a0), N(i + 1, a1), N(i + 1, a0)); uv.push([U(a0), V(i)], [U(a1), V(i + 1)], [U(a0), V(i + 1)]); }
      }
    }
    this.at(o.x || 0, o.y || 0, o.z || 0, o.rot || 0, o.s || 1); this.pushWound(mat, pos, nor, uv, color); this.pop();
  }
  cyl(x, y, z, r, h, segs, mat, color, o = {}) { this.lathe([[0, 0], [r, 0], [r, h], [0, h]], segs, mat, color, { ...o, x, y, z }); }
  // A Shape (plan in its x,y) extruded along +z by depth, then placed by the matrix m (or the current frame).
  extrude(shape, depth, mat, color, m, o = {}) {
    if (!this.ok(o)) return;
    const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: !!o.bevel && this.q > 0, bevelSize: o.bevel || 0, bevelThickness: o.bevel || 0, bevelSegments: this.q === 2 ? 2 : 1, curveSegments: this.seg(o.curve || 12, 2) });
    this.geom(g, mat, color, m, o.su || 2);
  }
  geom(g, mat, color, m, su = 2) {                                  // any BufferGeometry (UVs taken as metres / su)
    const gg = g.index ? g.toNonIndexed() : g; if (!gg.attributes.normal) gg.computeVertexNormals();
    const P = gg.attributes.position, Nn = gg.attributes.normal, U = gg.attributes.uv;
    const pos = [], nor = [], uv = [], v = new THREE.Vector3(), nm = m ? new THREE.Matrix3().getNormalMatrix(m) : null;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i); if (m) v.applyMatrix4(m); pos.push([v.x, v.y, v.z]);
      v.fromBufferAttribute(Nn, i); if (nm) v.applyMatrix3(nm); nor.push([v.x, v.y, v.z]);
      uv.push(U ? [U.getX(i) / su, U.getY(i) / su] : [0, 0]);
    }
    // drop degenerate triangles; mend zero or NaN normals from the face
    const P2 = [], N2 = [], U2 = [];
    for (let i = 0; i + 2 < pos.length; i += 3) {
      const a = pos[i], b = pos[i + 1], c = pos[i + 2];
      const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const fn = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], fl = Math.hypot(...fn);
      if (!(fl > 1e-9)) continue;
      for (let j = 0; j < 3; j++) {
        let n = nor[i + j], l = Math.hypot(...n);
        if (!(l > 1e-6)) { n = fn; l = fl; }
        N2.push([n[0] / l, n[1] / l, n[2] / l]); P2.push(pos[i + j]); U2.push(uv[i + j]);
      }
    }
    this.push(mat, P2, N2, U2, color); g.dispose(); if (gg !== g) gg.dispose();
  }
  tube(pts, r, mat, color, o = {}) {                                  // a pipe / rail along points [[x,y,z],…]
    if (!this.ok(o)) return;
    const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), !!o.closed, 'centripetal');
    this.geom(new THREE.TubeGeometry(curve, this.seg(o.segs || pts.length * 4, 2), r, this.seg(o.radial || 8, 3), !!o.closed), mat, color, null, o.su || 1);
  }
  // A straight strut between two points (square or n-gon section): lattice members, cables, legs.
  strut(a, b, r, mat, color, o = {}) {
    if (!this.ok(o)) return;
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B); if (L < 1e-4) return;
    const g = new THREE.CylinderGeometry(o.r1 === undefined ? r : o.r1, r, L, o.sides || (this.q === 2 ? 6 : 4), 1, !!o.open);
    const m = new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()), new THREE.Vector3(1, 1, 1));
    this.geom(g, mat, color, m, 1);
  }
  // Roofs over a w x d rectangle centred on (cx, cz) with eaves at y; h the rise. Ridge along the longer side.
  hipRoof(cx, y, cz, w, d, h, mat, color, o = {}) {
    if (!this.ok(o)) return;
    const ov = o.over || 0; w += 2 * ov; d += 2 * ov;
    const along = w >= d, L = along ? w : d, S = along ? d : w, rl = Math.max(0, (L - S) / 2) * (o.ridge === undefined ? 1 : o.ridge);
    const P = (a, s, yy) => along ? [cx + a, yy, cz + s] : [cx + s, yy, cz + a];
    const c = [P(-L / 2, -S / 2, y), P(L / 2, -S / 2, y), P(L / 2, S / 2, y), P(-L / 2, S / 2, y)], r0 = P(-rl, 0, y + h), r1 = P(rl, 0, y + h);
    const su = o.su || 3, F = (P) => this.face(along ? P.slice().reverse() : P, mat, color, su, su);
    F([c[0], c[1], r1, r0]); F([c[2], c[3], r0, r1]); F([c[1], c[2], r1]); F([c[3], c[0], r0]);
    if (o.fascia !== false) this.prism(rectPoly(cx, cz, w, d), y - (o.fascia || 0.45), y, o.fasciaMat || 'trim', o.fasciaColor || 0xf2ede2, { cap: false, min: 1 });
  }
  gableRoof(cx, y, cz, w, d, h, mat, color, o = {}) {                // ridge along x (rotate the frame for z)
    if (!this.ok(o)) return;
    const ov = o.over || 0, W = w / 2 + ov, D = d / 2 + ov, su = o.su || 3;
    this.face([[cx - W, y, cz + D], [cx + W, y, cz + D], [cx + W, y + h, cz], [cx - W, y + h, cz]], mat, color, su, su);
    this.face([[cx + W, y, cz - D], [cx - W, y, cz - D], [cx - W, y + h, cz], [cx + W, y + h, cz]], mat, color, su, su);
    const gm = o.gableMat || 'stucco', gc = o.gableColor || 0xeeeeee;
    this.face([[cx - w / 2, y, cz - d / 2], [cx - w / 2, y, cz + d / 2], [cx - w / 2, y + h * (d / 2) / D, cz]], gm, gc, 2, 2);
    this.face([[cx + w / 2, y, cz + d / 2], [cx + w / 2, y, cz - d / 2], [cx + w / 2, y + h * (d / 2) / D, cz]], gm, gc, 2, 2);
  }
  // A barrel vault along x over a w (x) by d (z) rectangle, springing at y with rise h.
  barrel(cx, y, cz, w, d, h, mat, color, o = {}) {
    if (!this.ok(o)) return;
    const n = this.seg(o.segs || 16, 4), pts = [];
    for (let i = 0; i <= n; i++) { const t = i / n, a = Math.PI * t; pts.push([cz - Math.cos(a) * d / 2, y + Math.sin(a) * h]); }
    const su = o.su || 3, pos = [], nor = [], uv = [];
    let s = 0;
    for (let i = 0; i < n; i++) {
      const [z0, y0] = pts[i], [z1, y1] = pts[i + 1], l = Math.hypot(z1 - z0, y1 - y0);
      const nn = (k) => { const a = Math.PI * k / n; const v = [0, Math.sin(a) / h, -Math.cos(a) / (d / 2)]; const L = Math.hypot(...v); return [0, v[1] / L, v[2] / L]; };
      const A = [cx - w / 2, y0, z0], B = [cx + w / 2, y0, z0], C = [cx + w / 2, y1, z1], D = [cx - w / 2, y1, z1];
      pos.push(A, B, C, A, C, D); nor.push(nn(i), nn(i), nn(i + 1), nn(i), nn(i + 1), nn(i + 1));
      uv.push([A[0] / su, s / su], [B[0] / su, s / su], [B[0] / su, (s + l) / su], [A[0] / su, s / su], [B[0] / su, (s + l) / su], [A[0] / su, (s + l) / su]);
      s += l;
    }
    this.pushWound(mat, pos, nor, uv, color);
    if (o.ends !== false) for (const sx of [-1, 1]) {                 // the end lunettes
      const E = pts.map(p => [cx + sx * w / 2, p[1], p[0]]);
      this.face(sx > 0 ? E.slice().reverse() : E, o.endMat || mat, o.endColor || color, 2, 2);
    }
  }
  // Windows as geometry on a wall face (near level): frames, sills and panes standing just proud of a facade plane.
  // The plane: origin o3 at the bottom-left of the run, along unit vector ax (in x,z), outward normal nx; n windows of
  // width ww, height wh, at pitch p, starting at offset s0, sill height yb. arch: round heads.
  windows(o3, ax, nx, n, p, s0, yb, ww, wh, opt = {}) {
    if (this.q < (opt.min === undefined ? 1 : opt.min)) return;
    const fr = opt.frame || 0xf4f1ea, pc = opt.paneColor, R = this.R, out = opt.out || 0.06;
    for (let i = 0; i < n; i++) {
      const c = s0 + i * p;
      const at = (u, y, w) => [o3[0] + ax[0] * u + nx[0] * w, y, o3[1] + ax[1] * u + nx[1] * w];
      const lit = R() < (opt.lit || 0.4) ? col(0xffc98a).multiplyScalar(0.45 + R() * 0.55) : col(0x000000);
      const x0 = c - ww / 2, x1 = c + ww / 2, y0 = yb, y1 = yb + wh;
      if (opt.arch) {
        const r = ww / 2, m = this.q === 2 ? 6 : 3, P = [at(x0, y0, out), at(x1, y0, out)];
        for (let k = 0; k <= m; k++) { const a = Math.PI * k / m; P.push(at(c + Math.cos(a) * r, y1 - r + Math.sin(a) * r, out)); }
        this.face(P, 'pane', pc || lit);
      } else this.face([at(x0, y0, out), at(x1, y0, out), at(x1, y1, out), at(x0, y1, out)], 'pane', pc || lit);
      if (this.q < 2) continue;
      // frame and sill
      const t = opt.ft || 0.16, dd = out + 0.08;
      this.face([at(x0 - t, y0 - 0.12, dd + 0.1), at(x1 + t, y0 - 0.12, dd + 0.1), at(x1 + t, y0, dd + 0.1), at(x0 - t, y0, dd + 0.1)], 'trim', fr);    // sill front
      this.face([at(x0 - t, y0, out), at(x1 + t, y0, out), at(x1 + t, y0, dd + 0.1), at(x0 - t, y0, dd + 0.1)], 'trim', fr);                            // sill top
      const yh = opt.arch ? y1 - ww / 2 : y1;
      this.face([at(x0 - t, y0, dd), at(x0, y0, dd), at(x0, yh, dd), at(x0 - t, yh, dd)], 'trim', fr);
      this.face([at(x1, y0, dd), at(x1 + t, y0, dd), at(x1 + t, yh, dd), at(x1, yh, dd)], 'trim', fr);
      if (!opt.arch) this.face([at(x0 - t, y1, dd), at(x1 + t, y1, dd), at(x1 + t, y1 + t * 1.2, dd), at(x0 - t, y1 + t * 1.2, dd)], 'trim', fr);
      else { const r = ww / 2, m = this.q === 2 ? 6 : 3; for (let k = 0; k < m; k++) { const a0 = Math.PI * k / m, a1 = Math.PI * (k + 1) / m; this.face([at(c + Math.cos(a0) * r, yh + Math.sin(a0) * r, dd), at(c + Math.cos(a0) * (r + t), yh + Math.sin(a0) * (r + t), dd), at(c + Math.cos(a1) * (r + t), yh + Math.sin(a1) * (r + t), dd), at(c + Math.cos(a1) * r, yh + Math.sin(a1) * r, dd)], 'trim', fr); } }
      if (opt.shutters) for (const sd of [-1, 1]) { const xa = sd < 0 ? x0 - t - ww * 0.5 : x1 + t, xb = xa + ww * 0.5; this.face([at(xa, y0, out + 0.04), at(xb, y0, out + 0.04), at(xb, yh, out + 0.04), at(xa, yh, out + 0.04)], 'trim', opt.shutters); }
    }
  }
  // Every window of a rectangular plan's faces at once: plan w x d centred at (cx, cz); floors from y0 at pitch fh.
  windowsBox(cx, cz, w, d, y0, floors, fh, bay, ww, wh, opt = {}) {
    if (this.q < (opt.min === undefined ? 1 : opt.min)) return;
    const faces = [[[cx - w / 2, cz + d / 2], [1, 0], [0, 1], w], [[cx + w / 2, cz - d / 2], [-1, 0], [0, -1], w], [[cx + w / 2, cz + d / 2], [0, -1], [1, 0], d], [[cx - w / 2, cz - d / 2], [0, 1], [-1, 0], d]];
    for (let fi = 0; fi < 4; fi++) {
      const [o3, ax, nx, L] = faces[fi];
      if (opt.skip && opt.skip.includes(fi)) continue;
      const n = Math.floor(L / bay), s0 = (L - (n - 1) * bay) / 2;
      for (let f = 0; f < floors; f++) this.windows(o3, ax, nx, n, bay, s0, y0 + f * fh + (opt.sill || 0.9), ww, wh, opt);
    }
  }
  // A colonnade: n columns from a to b (plan points), height h, radius r, on the current frame.
  colonnade(a, b, n, y, h, r, color, o = {}) {
    if (!this.ok(o)) return;
    const segs = this.seg(o.segs || 16, 6);
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0.5 : i / (n - 1), x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t;
      this.column(x, y, z, h, r, color, segs, o);
    }
  }
  column(x, y, z, h, r, color, segs, o = {}) {
    const mat = o.mat || 'trim';
    if (this.q === 0) { this.cyl(x, y, z, r, h, 6, mat, color); return; }
    const pr = [[0, 0], [r * 1.45, 0], [r * 1.45, h * 0.025], [r * 1.25, h * 0.04], [r * 1.12, h * 0.06], [r * 1.02, h * 0.065]];
    for (let k = 1; k <= 4; k++) { const t = k / 4; pr.push([r * (1 - 0.13 * t * t), h * (0.065 + 0.83 * t)]); }   // entasis
    pr.push([r * 0.95, h * 0.9], [r * 1.2, h * 0.93], [r * 1.35, h * 0.955], [r * 1.42, h * 0.96], [r * 1.42, h], [0, h]);
    this.lathe(pr, segs, mat, color, { x, y, z, smooth: false });
  }
  // A balustrade along a polyline of plan points at height y.
  balustrade(pts, y, h, color, o = {}) {
    if (!this.ok(o)) return;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.floor(L / (o.pitch || 0.45)));
      const ang = Math.atan2(b[0] - a[0], b[1] - a[1]);
      this.at((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, ang);
      this.box(0, h - 0.14, 0, 0.32, 0.14, L, 'trim', color);
      this.box(0, 0, 0, 0.36, 0.12, L, 'trim', color);
      if (this.q === 2) for (let k = 0; k < n; k++) { const z = -L / 2 + (k + 0.5) * L / n; this.lathe([[0, 0], [0.07, 0], [0.11, 0.25], [0.06, 0.45], [0.08, h - 0.26], [0, h - 0.26]], 6, 'trim', color, { x: 0, y: 0.12, z, smooth: true }); }
      else this.box(0, 0.12, 0, 0.18, h - 0.26, L, 'trim', color, { min: 1 });
      this.pop();
    }
  }
  // Lettering from the shared atlas on a vertical plane: centred at (x,y,z) facing rotY (0: +z), height h.
  letters(text, x, y, z, h, rotY, color, o = {}) {
    if (this.q < (o.min === undefined ? 1 : o.min)) return;
    registerLetters([text]); lettersTex();
    const r = LETTERS.rows.find(rr => rr.s === text); if (!r.aspect) { LETTERS.tex = null; lettersTex(); }
    const R2 = LETTERS.rows.find(rr => rr.s === text), w = h * R2.aspect;
    this.at(x, y, z, rotY);
    const n = o.curve ? 12 : 1, pos = [], nor = [], uv = [];
    const P = (t, yy) => { const u = -w / 2 + w * t; if (!o.curve) return [[u, yy, 0.05], [0, 0, 1]]; const a = u / o.curve; return [[Math.sin(a) * o.curve, yy, Math.cos(a) * o.curve - o.curve + 0.05], [Math.sin(a), 0, Math.cos(a)]]; };
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n, U0 = R2.u0 + (R2.u1 - R2.u0) * t0, U1 = R2.u0 + (R2.u1 - R2.u0) * t1;
      const a = P(t0, -h / 2), b = P(t1, -h / 2), c = P(t1, h / 2), d = P(t0, h / 2);
      pos.push(a[0], b[0], c[0], a[0], c[0], d[0]); nor.push(a[1], b[1], c[1], a[1], c[1], d[1]);
      uv.push([U0, R2.v0], [U1, R2.v0], [U1, R2.v1], [U0, R2.v0], [U1, R2.v1], [U0, R2.v1]);
    }
    this.push('letters', pos, nor, uv, color);
    this.pop();
  }
  // The finished level: one mesh per material, merged; stats.
  finish() {
    const M = materials(), group = new THREE.Group(); let tris = 0;
    for (const k of Object.keys(this.buckets).sort()) {
      const b = this.buckets[k]; if (!b.pos.length) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3));
      g.setAttribute('night', new THREE.Float32BufferAttribute(b.nt, 3));
      g.computeBoundingBox(); g.computeBoundingSphere();
      const mat = k === 'letters' ? lettersMat() : M[k];
      if (!mat) throw new Error('no material ' + k);
      const mesh = new THREE.Mesh(g, mat); mesh.name = this.id + ':' + k; mesh.castShadow = !['letters', 'asphalt', 'beam'].includes(k); mesh.receiveShadow = k !== 'beam';
      if (k === 'letters') mesh.renderOrder = 2;
      group.add(mesh); tris += b.pos.length / 9;
    }
    this.buckets = {};
    return { group, tris, draws: group.children.length };
  }
}
export { mergeGeometries };
