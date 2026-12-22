// THE CITY'S SIGNS AND SHOPFRONT DRESSING (assets/city/signs.js) — docs/city-signs.md is the manual.
// The invented businesses of the city (a generator from a seed, a zone and a lot), their signs drawn at run time onto atlas
// pages (fascias, blades, awnings, neon, box and channel letters, rooftop frames, ghost signs, theatre verticals and marquees,
// strip-mall pylons, roadside signs, A-boards, OPEN/CLOSED), billboards and posters from a library of invented adverts,
// shop windows with an interior-mapping shader, all lit by a time of day and each business's own hours.
//   const kit = await createSignKit({ renderer, map });            // fonts, banned list, shared atlases
//   const chunk = kit.dressLot(lotSpec, seed, { hour: 20.5, day: 5 }); scene.add(chunk.object);
//   kit.setTime({ hour, day }); kit.update(dt) each frame;  kit.registry.list → every business placed (destinations)
// Not loaded by midtown.html yet. No setTimeout: time comes from update(dt).
import * as THREE from 'three';
import { KINDS, ZONE_CODES, NO_BUSINESS_ZONES, FONTS, STYLES, SCHEMES, HOURS, FAMILY, FIRST, THEMES, PLACE_FALLBACK, TAGLINES, ADVERTS, THEATRE_DISTRICT_KINDS_CORE } from './signs/kinds.js';
import * as P from './signs/paint.js';
import { GLOW, Batch, finish, frameMatrix, local, quad, box, cyl, sphere, lathe, tube, extrude, flatShape, roundRectShape, bladeShape, awningCloth, col3 } from './signs/geo.js';
export { KINDS, ADVERTS, SCHEMES, FONTS, GLOW };

// ---------------------------------------------------------------- CONVENTIONS (shared with the building segments)
// A front's frame: local x along the front, to the right as you face the building from the street; y up from the pavement;
// z out of the wall face (the face is z 0). A lot's front starts at (x, z) on the ground, its outward normal at yaw (radians
// about +y; yaw 0 faces +z). Bays 6 m, the ground storey 5 m, upper storeys 4 m (assets/city/city-map.json buildingGrid).
export const ANCHORS = {
  bay: 6, ground: 5, upper: 4,
  fascia:   { y0: 3.6, y1: 4.5, inset: 0.15, z: 0.06, note: 'the sign band over the shop glass; boards stand 6 cm proud of the face' },
  awning:   { yTop: 3.5, proj: [1.1, 1.6], drop: [0.5, 0.85], valance: 0.3, minClear: 2.3, note: 'hung under the band; its valance clears 2.3 m' },
  window:   { y0: 0.55, y1: 3.3, z: -0.12, note: 'the shop glass: interiors are drawn on a plane 12 cm behind the face; the opening (x0+0.1 … x1-0.1, y 0 … 3.45) is the segment\'s' },
  door:     { w: 1.1, h: 2.45, edge: 0.35, note: 'a unit\'s door stands 35 cm in from one end (seeded); wide units (≥ 9 m) have it in the middle' },
  transom:  { y: 2.55 },
  blade:    { y: [4.75, 6.45], edge: 0.4, arm: 0.28, note: 'projecting signs on the unit\'s door end, on the second storey' },
  upperWindows: { xs: [[0.9, 2.5], [3.5, 5.1]], sill: 0.9, head: 3.1, z: -0.1, note: 'per 6 m bay of an upper storey: two windows; office lettering is drawn on their glass' },
  roof:     { setback: 1.2, note: 'rooftop signs and billboards stand this far back from the front, on the roof at lot.roof' },
  marquee:  { y0: 3.75, y1: 5.65, proj: 3.4, note: 'a theatre marquee: soffit at 3.75 m, 1.9 m tall (letter boards 1.37 m, the name band over them), 3.4 m out' },
  vertical: { y0: 5.6, edge: 0.6, proj: 1.4, note: 'a vertical name sign from 5.6 m up to the roof (at most 16 m tall)' },
};
// The legibility rule: the name (and every main word) of a sign has a capital height of at least `main` metres, so it is
// at least 12 px tall on a 1080-px-high screen from 15 m with a 60° vertical field of view (12 px = 0.192 m there);
// secondary words (awning valances, window lettering) at least `near` (12 px from 6 m); small print (door hours, decals,
// A-boards, menus, plaques) at least `close` (12 px from 2 m). On the atlas every main word is at least 9 px tall, the rest 6 px.
export const LEGIBILITY = { screenPx: 12, screenH: 1080, fovDeg: 60, distMain: 15, distNear: 6, distClose: 2, minAtlasPx: 9, minAtlasPxSmall: 6 };
const capAt = d => LEGIBILITY.screenPx * 2 * d * Math.tan(LEGIBILITY.fovDeg / 2 * Math.PI / 180) / LEGIBILITY.screenH;
LEGIBILITY.main = capAt(LEGIBILITY.distMain); LEGIBILITY.near = capAt(LEGIBILITY.distNear); LEGIBILITY.close = capAt(LEGIBILITY.distClose);
// Budgets the check holds the dressing to.
export const BUDGET = { atlasBytesPerBusiness: 464 * 1024, trisPerBusinessL0: 3500, drawCallsPerChunkL0: 12, sharedAtlasBytes: 48 * 1024 * 1024 };
export const LOD_DIST = [0, 70, 220];   // metres: near (everything), mid (no interiors or small print), far (baked to colour)

const DOWNTOWN = new Set(['downtown-tower', 'downtown-midrise', 'theatre-district', 'downtown-shopfront']);
const D = 48;           // atlas px per metre for boards (a main capital of 0.192 m is 9.2 px)
const D_CLOSE = 150;    // for small print

// ---------------------------------------------------------------- random, hashing
export function rng(seed) { return P.prng(seed); }
export function hashStr(s) { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export const seedOf = (...parts) => hashStr(parts.join('|'));
const pick = (r, a) => a[Math.floor(r() * a.length) % a.length];
function wpick(r, entries) { let t = 0; for (const [, w] of entries) t += w; let x = r() * t; for (const [k, w] of entries) { x -= w; if (x <= 0) return k; } return entries[entries.length - 1][0]; }

// ---------------------------------------------------------------- the banned list
let BANNED = null;
export function normName(s) { return ' ' + s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’`.]/g, '').replace(/[^a-z0-9]+/g, ' ').trim() + ' '; }
export function bannedHit(text, banned = BANNED) {
  if (!banned) return null; const n = normName(text);
  for (const k of ['brands', 'theatres', 'places', 'rude']) for (const w of banned[k]) if (n.includes(' ' + normName(w).trim() + ' ')) return `${k}: ${w}`;
  return null;
}

// ---------------------------------------------------------------- OPENING HOURS (12-hour on every sign)
const DAYN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export function fmt12(h) {
  h = ((h % 24) + 24) % 24; let H = Math.floor(h), M = Math.round((h - H) * 60); if (M === 60) { H = (H + 1) % 24; M = 0; }
  const ap = H < 12 ? 'am' : 'pm', h12 = H % 12 === 0 ? 12 : H % 12;
  return M ? `${h12}:${String(M).padStart(2, '0')} ${ap}` : `${h12} ${ap}`;
}
function expandHours(v) {   // → [7] of [open, close] or null
  const days = new Array(7).fill(null);
  if (v.all) for (let d = 0; d < 7; d++) days[d] = v.all.slice();
  if (v.d) for (let i = 0; i < v.d.length; i += 2) days[v.d[i]] = v.d[i + 1].slice();
  return days;
}
export function hoursLines(days) {
  if (days.every(d => d && d[0] === 0 && d[1] === 24)) return ['Open 24 hours'];
  const key = d => d ? `${fmt12(d[0])} – ${d[1] >= 24 && d[1] % 24 === 0 ? (d[1] === 24 && d[0] === 0 ? '12 am' : 'midnight') : fmt12(d[1])}` : 'Closed';
  const order = [1, 2, 3, 4, 5, 6, 0], groups = [];
  for (const d of order) { const k = key(days[d]); const g = groups[groups.length - 1]; if (g && g.k === k) g.to = d; else groups.push({ k, from: d, to: d }); }
  return groups.map(g => `${DAYN[g.from]}${g.to !== g.from ? '–' + DAYN[g.to] : ''} ${g.k}`);
}
export function isOpenAt(days, hour, day) {
  const t = days[day]; if (t && hour >= t[0] && hour < t[1]) return true;
  const y = days[(day + 6) % 7]; if (y && y[1] > 24 && hour + 24 < y[1]) return true;
  return false;
}

// ---------------------------------------------------------------- THE BUSINESS GENERATOR
const KIND_BY_ID = Object.fromEntries(KINDS.map(k => [k.id, k]));
export const kindById = id => KIND_BY_ID[id];
function placeWord(s) { const w = s.replace(/^The /, '').replace(/\b(Street|Avenue|Road|Boulevard|Drive|Way|Lane|Trail|Causeway)\b/g, '').replace(/\s+/g, ' ').trim(); return w.split(' ').length > 1 || w.length >= 5 ? w : ''; }
// ctx: { names: Set (the district's names so far), avoid: [kind ids of the neighbours], places: [words], street: '5th Street' }
export function makeBusiness(seed, zone, lot = {}, ctx = {}) {
  if (NO_BUSINESS_ZONES.includes(zone)) return null;
  const r = rng(seed);
  let pool = KINDS.filter(k => k.zones[zone] > 0);
  if (!pool.length) return null;
  const avoid = new Set(ctx.avoid || []);
  if (lot.kinds) pool = pool.filter(k => lot.kinds.includes(k.id));
  if (!pool.length && !lot.kind) return null;
  const choice = pool.filter(k => !avoid.has(k.id) && !(ctx.exclude || []).includes(k.id));
  let kind = lot.kind ? KIND_BY_ID[lot.kind] : null;
  if (!kind) kind = KIND_BY_ID[wpick(r, (choice.length ? choice : pool).map(k => [k.id, k.zones[zone]]))];
  const names = ctx.names || new Set();
  const places = (ctx.places && ctx.places.length ? ctx.places : PLACE_FALLBACK).map(placeWord).filter(Boolean);
  let name = null, tagline = null;
  for (let attempt = 0; attempt < 40 && !name; attempt++) {
    const n = nameFor(kind, r, places, ctx.street, zone);
    if (!n) continue;
    if (n.name.length > 30) continue;
    if (names.has(normName(n.name))) continue;
    if (bannedHit(n.name) || (n.tagline && bannedHit(n.tagline))) continue;
    name = n.name; tagline = n.tagline;
  }
  if (!name) {   // a last resort that is always new: a family name not yet used with this trade
    for (const f of FAMILY) { const n = `${f} ${kind.nouns[0]}`; if (!names.has(normName(n)) && !bannedHit(n)) { name = n; break; } }
  }
  names.add(normName(name));
  const style = pick(r, kind.styles || ['gothic']);
  const schemeKey = pick(r, kind.schemes || ['charcoal']);
  const scheme = SCHEMES[schemeKey];
  const hv = pick(r, HOURS[kind.hours || 'shop']);
  const days = expandHours(hv);
  if (!tagline) tagline = r() < 0.45 ? pick(r, r() < 0.6 ? TAGLINES.old : TAGLINES.new) : null;
  const decals = (kind.decals || []).slice();   // shuffled by hand (a sort with a random comparator was not reliably repeatable)
  for (let i = decals.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [decals[i], decals[j]] = [decals[j], decals[i]]; }
  decals.length = Math.min(decals.length, 2 + Math.floor(r() * 2));
  return {
    seed, kind: kind.id, label: kind.label, cat: kind.cat, zone, name, shortName: shortOf(name, kind), tagline,
    style, schemeKey, scheme, emblem: kind.emblem || 'star', interior: kind.interior || 'shelves', days,
    hoursLines: hoursLines(days), hoursText: hoursLines(days).join('; '), decals, signs: kind.signs || {}, upper: !!kind.upper,
    flicker: r() < 0.18,
  };
}
function nameFor(kind, r, places, street, zone) {
  const pat = { ...(kind.pat || { F: 3, N: 2, P: 2, A: 2 }) };
  if (kind.puns && pat.U === undefined) pat.U = 1;
  if (street && DOWNTOWN.has(zone) && pat.S === undefined) pat.S = 0.6;
  const p = wpick(r, Object.entries(pat).filter(([, w]) => w > 0));
  const noun = pick(r, kind.nouns), th = THEMES[kind.theme || 'urban'];
  const drink = kind.cat === 'drink' || kind.id === 'playhouse';
  switch (p) {
    case 'F': {
      const f = pick(r, FAMILY);
      if (kind.id === 'law') { let g = pick(r, FAMILY); if (g === f) g = pick(r, FAMILY); return { name: `${f} & ${g}`, tagline: noun }; }
      const v = r();
      if (v < 0.55) return { name: `${f}'s ${noun}` };
      if (v < 0.85) return { name: `${f} ${noun}` };
      return { name: `${f} & Sons ${noun}`.length <= 26 ? `${f} & Sons ${noun}` : `${f} ${noun}` };
    }
    case 'N': return { name: `${pick(r, FIRST)}'s ${noun}` };
    case 'P': return { name: `${pick(r, places)} ${noun}` };
    case 'S': return street ? { name: `${street.replace(/\bStreet\b/, 'St.').replace(/\bAvenue\b/, 'Ave.')} ${noun}`.replace(/\s+/g, ' ') } : { name: `${pick(r, places)} ${noun}` };
    case 'A': {
      const a = pick(r, th.adj); const t = th.thing.length ? pick(r, th.thing) : null;
      if (!t) return { name: `${a} ${noun}` };
      if (drink && r() < 0.7) return { name: `The ${a} ${t}`, tagline: noun };
      return { name: r() < 0.5 ? `${a} ${t} ${noun}` : `The ${t} ${noun}` };
    }
    case 'U': return kind.puns ? { name: pick(r, kind.puns) } : { name: `${pick(r, FAMILY)}'s ${noun}` };
  }
  return null;
}
function shortOf(name, kind) {
  if (name.length <= 14) return name;
  const m = name.match(/^(.+?'s)\b/); if (m && m[1].length <= 16) return m[1];
  if (name.startsWith('The ')) { const w = name.split(' '); if (w.slice(0, 3).join(' ').length <= 16) return w.slice(0, 3).join(' '); }
  const w = name.split(' '); let s = w[0]; for (let i = 1; i < w.length && (s + ' ' + w[i]).length <= 14; i++) s += ' ' + w[i];
  return s.length >= 3 ? s : kind.label;
}

// ---------------------------------------------------------------- THE ATLAS (pages of canvas; shelf packing)
class Atlas {
  constructor(size, aniso, label) { this.size = size; this.aniso = aniso; this.pages = []; this.label = label; this.pad = 4; }
  page() {
    const cv = document.createElement('canvas'); cv.width = cv.height = this.size;
    const ctx = cv.getContext('2d'); ctx.clearRect(0, 0, this.size, this.size);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = this.aniso; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter;
    const p = { cv, ctx, tex, shelves: [], y: 0, index: this.pages.length, used: 0, dirty: true };
    this.pages.push(p); return p;
  }
  alloc(w, h) {
    const S = this.size, pad = this.pad; w = Math.min(Math.ceil(w), S - 2 * pad); h = Math.min(Math.ceil(h), S - 2 * pad);
    for (const p of this.pages) {
      for (const s of p.shelves) if (h <= s.h && h >= s.h * 0.6 && s.x + w + pad <= S) { const r = { p, x: s.x, y: s.y, w, h }; s.x += w + 2 * pad; p.used += w * h; return r; }
      if (p.y + h + 2 * pad <= S) { const s = { y: p.y + pad, h, x: pad }; p.shelves.push(s); p.y += h + 2 * pad; const r = { p, x: s.x, y: s.y, w, h }; s.x += w + 2 * pad; p.used += w * h; return r; }
    }
    this.page(); return this.alloc(w, h);
  }
  // draw(fn) in a fresh region; bleed: a colour run under the region's edges (opaque boards) so mips do not eat them
  draw(w, h, fn, o = {}) {
    const a = this.alloc(w, h), ctx = a.p.ctx;
    ctx.save(); ctx.translate(a.x, a.y);
    if (o.bleed) { ctx.fillStyle = o.bleed; ctx.fillRect(-3, -3, a.w + 6, a.h + 6); }
    ctx.beginPath(); ctx.rect(0, 0, a.w, a.h); ctx.clip();
    const res = fn(ctx, a.w, a.h) || {};
    ctx.restore(); a.p.dirty = true;
    const S = this.size;
    return { page: a.p.index, uv: [a.x / S, 1 - (a.y + a.h) / S, (a.x + a.w) / S, 1 - a.y / S], w: a.w, h: a.h, res };
  }
  flush() { for (const p of this.pages) if (p.dirty) { p.tex.needsUpdate = true; p.dirty = false; } }
  // Crop each page to the height it used (rounded to 16 px): → [page index → scale for v] (v' = 1 - (1 - v) * k)
  crop() {
    const out = [];
    for (const p of this.pages) {
      const S = this.size, Hc = Math.min(S, Math.ceil((p.y + this.pad) / 16) * 16);
      if (Hc >= S) { out.push(1); continue; }
      const cv = document.createElement('canvas'); cv.width = S; cv.height = Hc; cv.getContext('2d').drawImage(p.cv, 0, 0);
      p.cv.width = p.cv.height = 0; p.cv = cv; p.ctx = cv.getContext('2d'); p.tex.image = cv; p.dirty = true;
      out.push(S / Hc);
    }
    return out;
  }
  bytes() { return this.pages.reduce((n, p) => n + p.cv.width * p.cv.height * 4 * 4 / 3, 0); }
  dispose() { for (const p of this.pages) { p.tex.dispose(); p.cv.width = p.cv.height = 0; } this.pages = []; }
}

// ---------------------------------------------------------------- SHADERS
const GLSL_COMMON = /* glsl */`
uniform float uNight; uniform float uTime; uniform sampler2D uState; uniform vec2 uStateSize;
float csHash(float n) { return fract(sin(n) * 43758.5453123); }
vec4 csState(float biz) { if (biz < 0.0) return vec4(1.0, 0.0, 0.0, 0.0); vec2 s = uStateSize; return texture2D(uState, vec2((mod(biz, s.x) + 0.5) / s.x, (floor(biz / s.x) + 0.5) / s.y)); }
// → x glow, y visible, z cycle (0/1: an LED board's second picture)
vec3 csGlowOf(vec4 g) {
  float mode = g.x; vec4 st = csState(g.y); float open = st.r, flick = st.g;
  float k = 0.0, vis = 1.0, cyc = 0.0;
  if (mode < 0.5) k = 0.0;
  else if (mode < 1.5) k = uNight;
  else if (mode < 2.5) k = uNight * mix(0.12, 1.0, open);
  else if (mode < 3.5) { k = open * mix(0.3, 1.0, uNight);
    if (flick > 0.5) { float burst = step(0.7, csHash(floor(uTime * 0.4 + g.y * 7.0))); float f = step(0.5, csHash(floor(uTime * 14.0) + g.y)); k *= 1.0 - burst * f * 0.9; } }
  else if (mode < 4.5) k = open * mix(0.55, 1.0, uNight);
  else if (mode < 5.5) { vis = 1.0 - step(0.5, open); k = 0.0; }
  else if (mode < 6.5) { float c = fract(uTime * 1.6 - g.z); k = mix(0.18, 1.0, step(c, 0.34)) * mix(0.15, 1.0, uNight); }
  else if (mode < 7.5) { k = mix(0.6, 1.0, uNight); cyc = step(0.5, fract(uTime / 14.0 + g.z)); }
  else if (mode < 8.5) k = uNight * open;
  else k = mix(0.6, 1.0, uNight);
  return vec3(k * g.w, vis, cyc);
}`;
function patchStandard(mat, kind) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, kind.uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${GLSL_COMMON}\nattribute vec4 aGlow; attribute vec2 uvAlt; attribute vec2 aMat;\nvarying float vCsGlow; varying float vCsVis; varying float vCsCycle; varying vec2 vCsAlt; varying vec2 vCsMat; varying float vCsMode;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvec3 csg = csGlowOf(aGlow); vCsGlow = csg.x; vCsVis = csg.y; vCsCycle = csg.z; vCsAlt = uvAlt; vCsMat = aMat; vCsMode = aGlow.x;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform float uTime;\nvarying float vCsGlow; varying float vCsVis; varying float vCsCycle; varying vec2 vCsAlt; varying vec2 vCsMat; varying float vCsMode;`)
      .replace('#include <map_fragment>', `
        #ifdef USE_MAP
          vec2 csUv = vMapUv;
          if (vCsMode > 8.5) { float span = max(vCsAlt.y - vCsAlt.x, 1e-5); csUv.x = vCsAlt.x + fract((vMapUv.x - vCsAlt.x) / span + uTime * 0.035) * span; }
          else csUv = mix(vMapUv, vCsAlt, vCsCycle);
          vec4 sampledDiffuseColor = texture2D(map, csUv);
          diffuseColor *= sampledDiffuseColor;
        #endif
        if (vCsVis < 0.5) discard;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nroughnessFactor = vCsMat.x;`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\nmetalnessFactor = vCsMat.y;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vCsGlow;`);
  };
  mat.customProgramCacheKey = () => 'city-signs-' + kind.key;
  return mat;
}
const HALO_VS = /* glsl */`${GLSL_COMMON}
attribute vec4 aGlow; varying vec2 vUv; varying float vG; varying vec3 vCol;
void main() { vUv = uv; vec3 g = csGlowOf(aGlow); vG = g.x * g.y; vCol = color; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const HALO_FS = /* glsl */`uniform sampler2D map; uniform float uHalo; uniform float uNight; varying vec2 vUv; varying float vG; varying vec3 vCol;
void main() { vec4 t = texture2D(map, vUv); vec3 c = t.rgb * t.a * vCol * vG * uHalo * mix(0.12, 1.0, uNight);   // a glow is a night thing: faint by day if (max(c.r, max(c.g, c.b)) < 0.002) discard; gl_FragColor = vec4(c, 1.0);
#include <colorspace_fragment>
}`;
// The shop window: a room behind the glass by interior mapping (back wall, two sides, floor and ceiling, a furniture card),
// lit when the business is open at night, dim (or shuttered) when closed, the sky reflected on the glass.
const WIN_VS = /* glsl */`${GLSL_COMMON}
attribute vec4 aWin; attribute vec4 aWin2; attribute vec3 aRight;
varying vec2 vUv; varying vec3 vV; varying vec4 vWin; varying vec4 vWin2; varying float vOpen;
void main() {
  vUv = uv; vWin = aWin; vWin2 = aWin2; vOpen = csState(aWin2.x).r;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vec3 n = normalize(mat3(modelMatrix) * normal), rt = normalize(mat3(modelMatrix) * aRight), up = cross(n, rt);
  vec3 V = wp.xyz - cameraPosition;
  vV = vec3(dot(V, rt), dot(V, up), dot(V, n));
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;
const WIN_FS = /* glsl */`uniform sampler2D uInt; uniform float uNight; uniform float uTime; uniform vec3 uSkyTop; uniform vec3 uSkyHor; uniform vec2 uGrid; uniform vec3 uLights[16];
varying vec2 vUv; varying vec3 vV; varying vec4 vWin; varying vec4 vWin2; varying float vOpen;
vec4 tileTex(float type, float k, vec2 uv, vec2 dx, vec2 dy) {
  float t = type * 4.0 + k; float cy = floor((t + 0.5) / uGrid.x), cx = t - cy * uGrid.x;
  uv = clamp(uv, 0.01, 0.99);
  return textureGrad(uInt, vec2((cx + uv.x) / uGrid.x, 1.0 - (cy + 1.0 - uv.y) / uGrid.y), dx / uGrid, dy / uGrid);
}
float h1(float n) { return fract(sin(n) * 43758.5453); }
void main() {
  // type and seed are rounded: interpolation can turn 8.0 into 7.9999 (the wrong tile), and the hashes below are chaotic, so an
  // unrounded seed gave every pixel its own furniture depth (sparkle)
  float type = floor(vWin.x + 0.5), W = vWin.y, H = vWin.z, Dp = vWin.w, seed = floor(vWin2.y + 0.5);   // (rounded: an interpolated 8.0 can arrive as 7.9999 and pick the wrong tile)
  vec3 r = vec3(vV.x / W, vV.y / H, vV.z / Dp);
  vec3 p = vec3(vUv, 0.0);
  float tx = r.x > 0.0 ? (1.0 - p.x) / r.x : -p.x / min(r.x, -1e-5);
  float ty = r.y > 0.0 ? (1.0 - p.y) / r.y : -p.y / min(r.y, -1e-5);
  float tz = -1.0 / min(r.z, -1e-5);
  float t = min(min(tx, ty), tz); vec3 hp = p + r * t;
  // every face's uv worked out unconditionally, so the derivatives are taken in uniform control flow; then clamped (they jump
  // at the room's corners) to a few times the window's own, which keeps grazing ceilings and floors filtered without seams
  float face = t == tz ? 0.0 : (t == tx ? 1.0 : 2.0);
  vec2 uvS = vec2(r.x > 0.0 ? -hp.z : 1.0 + hp.z, hp.y);
  vec2 uvF = vec2(hp.x, r.y < 0.0 ? 0.5 * (1.0 + hp.z) : 0.5 + 0.5 * (1.0 + hp.z));
  vec2 fuv = face < 0.5 ? hp.xy : face < 1.5 ? uvS : uvF;
  vec2 lim2 = abs(dFdx(vUv)) + abs(dFdy(vUv)); float Lm = 40.0 * max(lim2.x, lim2.y) + 1e-6;
  vec2 dx = clamp(dFdx(fuv), -Lm, Lm), dy = clamp(dFdy(fuv), -Lm, Lm);
  float cz = 0.32 + 0.2 * h1(seed * 3.1);
  float tc = cz / max(-r.z, 1e-5); vec3 q = p + r * tc;
  vec2 cdx = clamp(dFdx(q.xy), -Lm, Lm), cdy = clamp(dFdy(q.xy), -Lm, Lm);
  vec3 col = tileTex(type, face, fuv, dx, dy).rgb;
  float sh = face < 0.5 ? 1.0 : face < 1.5 ? 0.78 : (r.y < 0.0 ? 0.72 : 0.95);
  float depth = -hp.z;
  col *= sh * mix(1.0, 0.55, clamp(depth, 0.0, 1.0));
  vec4 card = tileTex(type, 3.0, q.xy, cdx, cdy);
  float inCard = step(tc, t) * step(0.0, q.x) * step(q.x, 1.0) * step(0.0, q.y) * step(q.y, 1.0);
  col = mix(col, card.rgb * 0.92 * mix(1.0, 0.55, cz), inCard * smoothstep(0.25, 0.75, card.a));
  vec3 L = uLights[int(type)];
  float open = vOpen;
  vec3 dayL = mix(vec3(0.30), L * 0.55, open);
  vec3 nightL = open > 0.5 ? L * 1.25 : vec3(0.025, 0.03, 0.04) + L * 0.06 * step(0.6, h1(seed * 7.7));
  vec3 c = col * mix(dayL, nightL, uNight);
  // a blind part-drawn on some windows
  float blind = step(0.72, h1(seed * 11.3)) * (0.12 + 0.25 * h1(seed * 5.1));
  if (vUv.y > 1.0 - blind) { float ph = vUv.y * H * 40.0; float slat = mix(0.5, 0.5 + 0.5 * sin(ph), clamp(1.0 - fwidth(ph) * 0.4, 0.0, 1.0)); c = mix(vec3(0.78, 0.74, 0.66), vec3(0.6, 0.57, 0.5), slat) * mix(vec3(0.7), nightL * 0.8 + 0.02, uNight); }
  // the roll-down shutter of a closed downtown shop at night
  if (vWin2.z > 0.5 && open < 0.5 && uNight > 0.5) { float rib = 0.5 + 0.5 * sin(vUv.y * H * 52.0); c = vec3(0.32, 0.33, 0.34) * (0.55 + 0.45 * rib) * 0.25; }
  // the glass: the sky reflected (Fresnel), a faint smear
  vec3 Vn = normalize(vV); float cosT = clamp(-Vn.z, 0.0, 1.0);
  float F = 0.04 + 0.96 * pow(1.0 - cosT, 5.0);
  vec3 refl = mix(uSkyHor, uSkyTop, clamp(-Vn.y * 0.5 + 0.5 + 0.3, 0.0, 1.0));
  float smear = 0.03 * h1(floor(vUv.x * 9.0 + seed * 40.0)) * (1.0 - uNight);
  c = mix(c, refl, clamp(F * mix(1.0, 0.5, uNight) + 0.06 * (1.0 - uNight) + smear, 0.0, 1.0));
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// ---------------------------------------------------------------- THE KIT
export async function createSignKit(opts = {}) { const k = new SignKit(opts); await k.init(); return k; }

export class SignKit {
  constructor(o = {}) {
    this.renderer = o.renderer || null;
    this.base = o.base || new URL('./signs/', import.meta.url).href;
    this.map = o.map || null;
    this.pageSize = o.pageSize || 1024;
    this.aniso = this.renderer ? Math.min(8, this.renderer.capabilities.getMaxAnisotropy()) : 4;
    this.msaa = o.alphaToCoverage ?? !!(this.renderer && this.renderer.getContext().getContextAttributes().antialias);
    this.registry = new Registry(this);
    this.time = { hour: 12, day: 3 };
    this.uniforms = {
      uNight: { value: 0 }, uTime: { value: 0 }, uHalo: { value: 1.4 },
      uState: { value: null }, uStateSize: { value: new THREE.Vector2(256, 64) },
      uSkyTop: { value: new THREE.Color(0x6a98c8) }, uSkyHor: { value: new THREE.Color(0xc8d8e4) },
    };
    this.chunks = new Set();
    this.fitLog = [];
    this.districtNames = new Map();   // district id → Set of names
    this.lastKind = new Map();        // street → last kind placed (no two neighbours alike)
  }
  async init() {
    // fonts
    const jobs = [];
    for (const f of Object.values(FONTS)) {
      const ff = new FontFace(f.family, `url(${this.base}fonts/${f.file})`, f.weight ? { weight: '100 900' } : {});
      jobs.push(ff.load().then(x => { document.fonts.add(x); }).catch(e => console.warn('city signs: font', f.file, e)));
    }
    await Promise.all(jobs);
    for (const f of Object.values(FONTS)) await document.fonts.load(`${f.weight || 400} 40px "${f.family}"`);
    BANNED = await (await fetch(this.base + 'banned.json')).json();
    this.banned = BANNED;
    // the business state texture: r open, g flickers
    const W = 256, H = 64; this.stateData = new Uint8Array(W * H * 4);
    this.state = new THREE.DataTexture(this.stateData, W, H, THREE.RGBAFormat); this.state.magFilter = this.state.minFilter = THREE.NearestFilter; this.state.needsUpdate = true;
    this.uniforms.uState.value = this.state;
    // the shared atlases: interiors, and the adverts with the small shared pieces (OPEN, CLOSED, pools, glows, pole)
    this.buildInteriors();
    this.shared = new Atlas(2048, this.aniso, 'shared');
    this.common = new Atlas(1024, this.aniso, 'common'); this.commonCache = new Map();   // small print that repeats (door hours): drawn once, shared by every chunk
    this.buildShared();
    // materials
    this.mats = new Map();
    this.propMat = patchStandard(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.2 }), { uniforms: this.uniforms, key: 'prop' });
    this.glassMat = new THREE.MeshPhysicalMaterial({ color: 0xbfd6dc, roughness: 0.05, metalness: 0, transmission: 0, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide });
    this.winMat = new THREE.ShaderMaterial({
      uniforms: { ...this.uniforms, uInt: { value: this.interiorTex }, uGrid: { value: new THREE.Vector2(this.intGrid, this.intGrid) }, uLights: { value: P.INTERIORS.map(t => new THREE.Color(...P.INTERIOR_LIGHT[t]).convertSRGBToLinear()) } },
      vertexShader: WIN_VS, fragmentShader: WIN_FS,
    });
    return this;
  }
  signMat(atlas, page, kind = 'sign') {
    const key = `${kind}:${atlas.label}:${page}`;
    if (this.mats.has(key)) return this.mats.get(key);
    const tex = atlas.pages[page].tex;
    let m;
    if (kind === 'halo') m = new THREE.ShaderMaterial({ uniforms: { ...this.uniforms, map: { value: tex } }, vertexShader: HALO_VS, fragmentShader: HALO_FS, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    else if (kind === 'paint') m = patchStandard(new THREE.MeshStandardMaterial({ map: tex, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { uniforms: this.uniforms, key: 'paint' });
    // cut-out lettering: alpha to coverage where the renderer has MSAA (smooth, no sparkle on small text far off), else a plain cut
    else m = patchStandard(new THREE.MeshStandardMaterial({ map: tex, vertexColors: true, alphaTest: this.msaa ? 0.08 : 0.5, alphaToCoverage: this.msaa, side: THREE.FrontSide }), { uniforms: this.uniforms, key: 'sign' + (this.msaa ? '-a2c' : '') });
    if ('envMapIntensity' in m && this.envK !== undefined) m.envMapIntensity = this.envK;
    this.mats.set(key, m);
    return m;
  }
  // ---- the interiors atlas: 16 types × 4 tiles of 192 px
  buildInteriors() {
    const T = 192, n = P.INTERIORS.length * 4; this.intGrid = Math.ceil(Math.sqrt(n));
    const cv = document.createElement('canvas'); cv.width = cv.height = T * this.intGrid; const ctx = cv.getContext('2d');
    P.INTERIORS.forEach((type, i) => {
      for (let k = 0; k < 4; k++) {
        const t = i * 4 + k, cx = t % this.intGrid, cy = Math.floor(t / this.intGrid);
        ctx.save(); ctx.translate(cx * T, cy * T); ctx.beginPath(); ctx.rect(0, 0, T, T); ctx.clip();
        // paint all four, keep tile k: the painter draws tiles side by side at x = k*T
        ctx.translate(-k * T, 0); P.paintInteriorTiles(ctx, T, type, 1000 + i * 17); ctx.restore();
      }
    });
    this.interiorTex = new THREE.CanvasTexture(cv); this.interiorTex.colorSpace = THREE.SRGBColorSpace; this.interiorTex.anisotropy = this.aniso;
    this.interiorBytes = cv.width * cv.height * 4 * 4 / 3;
  }
  buildShared() {
    const A = this.shared; this.ad = {}; this.misc = {}; this.adFits = [];
    // big screens first, so they share the first page (a screen swaps between two of them in one material)
    this.screens = {};
    for (const id of ['hamilton', 'understudy', 'heist', 'beetlejuice', 'saltwater', 'lanterns', 'air', 'cola', 'aquarium', 'tincan', 'hotel', 'jazz']) {
      const ad = ADVERTS.find(a => a.id === id);
      this.screens[id] = A.draw(320, 160, (c, w, h) => P.paintAdvert(c, w, h, ad, {}), { bleed: ad.bg });
    }
    for (const ad of ADVERTS) {
      const L = A.draw(416, 121, (c, w, h) => P.paintAdvert(c, w, h, ad, { paper: true }), { bleed: ad.bg });
      const Pt = A.draw(144, 216, (c, w, h) => P.paintAdvert(c, w, h, ad, {}), { bleed: ad.bg });
      this.ad[ad.id] = { land: L, port: Pt };
      for (const f of [...L.res.fits, ...Pt.res.fits]) this.adFits.push({ ad: ad.id, ...f });
    }
    this.misc.openRed = A.draw(160, 64, (c, w, h) => P.paintOpen(c, w, h, '#ff3b30', false));
    this.misc.openRedH = A.draw(160, 64, (c, w, h) => P.paintOpen(c, w, h, '#ff3b30', true));
    this.misc.closed = A.draw(96, 48, (c, w, h) => P.paintClosed(c, w, h));
    this.misc.pool = A.draw(64, 64, (c, w, h) => P.paintPool(c, w, h, '#ffffff'));
    this.misc.glow = A.draw(64, 64, (c, w, h) => P.paintGlow(c, w, h, '#ffffff'));
    this.misc.white = A.draw(16, 16, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); });
    this.misc.pole = A.draw(64, 128, (c, w, h) => P.paintPole(c, w, h));
    const news = ['TAMARIND TARPONS WIN 4–2 IN TENTH', 'CAUSEWAY RUN SATURDAY AT SUNRISE', 'HAMILTON TONIGHT AT 8 PM · THE MIDTOWN', 'THE UNDERSTUDY · EVENINGS 7:30 PM', 'BAY LINE BUSES EVERY 10 MINUTES', "THE HEIST AT PEMBERTON'S · NIGHTLY 7 PM", 'BEACHES CLEAR · GULF 74°F'];
    this.misc.ticker = A.draw(2000, 40, (c, w, h) => P.paintTicker(c, w, h, news.join('   ·   ') + '   ·   '));
    const k = A.crop();
    const fix = reg => { const f = k[reg.page]; if (f !== 1) { reg.uv[1] = 1 - (1 - reg.uv[1]) * f; reg.uv[3] = 1 - (1 - reg.uv[3]) * f; } };
    for (const a of Object.values(this.ad)) { fix(a.land); fix(a.port); }
    for (const a of Object.values(this.screens)) fix(a);
    for (const a of Object.values(this.misc)) fix(a);
    A.flush();
  }

  // ---- TIME: { hour (0–24, fractional), day (0 Sunday … 6) } or an hour
  setTime(t) {
    if (typeof t === 'number') t = { hour: t, day: this.time.day };
    this.time = { hour: t.hour, day: t.day ?? this.time.day };
    const h = this.time.hour;
    const dusk = THREE.MathUtils.smoothstep(h, 17.4, 18.7), dawn = 1 - THREE.MathUtils.smoothstep(h, 6.2, 7.3);
    const night = t.night ?? Math.max(dusk, dawn);
    this.uniforms.uNight.value = night;
    this.uniforms.uSkyTop.value.setRGB(0.36, 0.52, 0.76).lerp(new THREE.Color(0.01, 0.015, 0.04), night);
    this.uniforms.uSkyHor.value.setRGB(0.75, 0.82, 0.88).lerp(new THREE.Color(0.1, 0.07, 0.09), night);
    this.registry.refreshState(this.time);
  }
  update(dt) { this.uniforms.uTime.value += Math.min(dt, 0.25); }
  // The page's environment map lights the kit's materials too: scale their reflections (e.g. down at night). three r160 has
  // no scene-wide environment intensity, so it is per material.
  setEnvIntensity(k) { this.envK = k; for (const m of [this.propMat, ...this.mats.values()]) if ('envMapIntensity' in m) m.envMapIntensity = k; }
  get night() { return this.uniforms.uNight.value; }

  // ---- THE BUSINESSES for a lot (deterministic: the same lot, seed and order give the same businesses)
  business(seed, zone, lot, unitIndex = 0, o = {}) {
    const did = lot.district?.id || lot.districtId || zone;
    if (!this.districtNames.has(did)) this.districtNames.set(did, new Set());
    const street = lot.street || (this.map ? nearestStreet(this.map, lot.x, lot.z).name : null);
    const hp = hashStr(did + '|' + (street || ''));
    const near = this.map ? this.map.districts.map(d => d.name).filter(n => n.length <= 16 && !/Club|Preserve|International|Airport|&|Works|Yards/.test(n)) : [];
    const extra = [...PLACE_FALLBACK, ...near]; const pickN = k => extra[(hp + k * 7919) % extra.length];
    const places = [lot.district?.name, street, pickN(1), pickN(2), pickN(3), ...(lot.places || [])].filter(Boolean);
    const avoid = [this.lastKind.get(street + '|' + (lot.side || 0)), ...(o.avoid || [])].filter(Boolean);
    const b = makeBusiness(seedOf(seed, lot.id, unitIndex, o.tag || ''), zone, { kind: o.kind, kinds: o.kinds }, { names: this.districtNames.get(did), avoid, places, street, exclude: o.exclude });
    if (!b) return null;
    this.lastKind.set(street + '|' + (lot.side || 0), b.kind);
    b.street = street || 'Unnamed street';
    b.district = lot.district?.name || did; b.districtId = did;
    return b;
  }

  // ---- DRESSING. lots: lot specs (docs/city-signs.md); one chunk with three levels of detail, few draw calls.
  dressLot(lot, seed = 1, time) { return this.dressLots([lot], seed, time, { name: lot.id }); }
  dressLots(lots, seed = 1, time, o = {}) {
    const C = this.newChunk(lots, o.name);
    for (const lot of lots) dressOneLot(this, C, lot, seed);
    return this.finishChunk(C, time);
  }
  // Street furniture with posters: { type: 'shelter' | 'column' | 'boards', x, z, yaw, … }
  dressFurniture(items, seed = 1, time, o = {}) {
    const C = this.newChunk(items, o.name || 'furniture');
    for (const it of items) dressFurnitureItem(this, C, it, seed);
    return this.finishChunk(C, time);
  }
  newChunk(lots, name) {
    let cx = 0, cy = 0, cz = 0; for (const l of lots) { cx += l.x; cy += l.y || 0; cz += l.z; } cx /= lots.length || 1; cy /= lots.length || 1; cz /= lots.length || 1;
    const origin = new THREE.Vector3(cx, cy, cz);
    return { name, origin, atlas: new Atlas(this.pageSize, this.aniso, 'chunk' + (this._chunkN = (this._chunkN || 0) + 1)), b: [new Batch(origin), new Batch(origin), new Batch(origin)], businesses: [], fits: [], counts: {} };
  }
  finishChunk(C, time) {
    const k = C.atlas.crop();
    for (const B of C.b) for (const [key, list] of B.parts) {
      const m = key.match(/:chunk:(\d+)$/); if (!m || k[+m[1]] === 1) continue; const f = k[+m[1]];
      for (const g of list) for (const an of ['uv', 'uvAlt']) { const a = g.attributes[an]; for (let i = 0; i < a.count; i++) a.setY(i, 1 - (1 - a.getY(i)) * f); }
    }
    C.atlas.flush();
    const lod = new THREE.LOD(); lod.name = 'city signs ' + (C.name || ''); lod.position.copy(C.origin);
    const stats = { tris: [0, 0, 0], calls: [0, 0, 0] };
    const levels = [];
    C.b.forEach((B, li) => {
      const g = new THREE.Group(); g.name = 'L' + li;
      for (const { key, geometry } of B.merge()) {
        const [kind, atlasName, page] = key.split(':');
        let mat;
        if (kind === 'prop') mat = this.propMat;
        else if (kind === 'glass') mat = this.glassMat;
        else if (kind === 'win') mat = this.winMat;
        else { const atlas = atlasName === 'shared' ? this.shared : atlasName === 'common' ? this.common : C.atlas; mat = this.signMat(atlas, +page, kind); }
        const m = new THREE.Mesh(geometry, mat); m.name = key; m.matrixAutoUpdate = false; m.updateMatrix();
        if (kind === 'halo' || kind === 'paint' || kind === 'glass') m.renderOrder = kind === 'halo' ? 2 : 1;
        g.add(m);
        stats.tris[li] += (geometry.index ? geometry.index.count : geometry.attributes.position.count) / 3; stats.calls[li]++;
      }
      levels.push(g); lod.addLevel(g, LOD_DIST[li]);
    });
    const chunk = {
      object: lod, levels, businesses: C.businesses, fits: C.fits, counts: C.counts, stats,
      atlasBytes: C.atlas.bytes(), atlasPages: C.atlas.pages.length,
      dispose: () => {
        lod.removeFromParent();
        for (const g of levels) for (const m of g.children) m.geometry.dispose();
        for (let i = 0; i < C.atlas.pages.length; i++) for (const k of ['sign', 'halo', 'paint']) { const key = `${k}:${C.atlas.label}:${i}`; if (this.mats.has(key)) { this.mats.get(key).dispose(); this.mats.delete(key); } }
        C.atlas.dispose(); this.registry.remove(C.businesses); this.chunks.delete(chunk);
      },
    };
    this.chunks.add(chunk);
    this.fitLog.push(...C.fits);
    if (time) this.setTime(time); else this.registry.refreshState(this.time);
    return chunk;
  }
  stats() {
    let chunkBytes = 0, pages = 0; for (const c of this.chunks) { chunkBytes += c.atlasBytes; pages += c.atlasPages; }
    const sharedBytes = this.shared.bytes() + this.interiorBytes + this.common.bytes();
    return { businesses: this.registry.list.filter(Boolean).length, chunks: this.chunks.size, chunkAtlasBytes: chunkBytes, chunkPages: pages, sharedBytes, commonBytes: this.common.bytes(), totalAtlasBytes: chunkBytes + sharedBytes };
  }
  dispose() { for (const c of [...this.chunks]) c.dispose(); this.shared.dispose(); this.common.dispose(); this.interiorTex.dispose(); this.state.dispose(); for (const m of this.mats.values()) m.dispose(); this.propMat.dispose(); this.winMat.dispose(); this.glassMat.dispose(); }
}

// ---------------------------------------------------------------- THE REGISTRY (destinations for people later)
class Registry {
  constructor(kit) { this.kit = kit; this.list = []; this.byId = new Map(); this.free = []; }
  add(b, where) {
    const idx = this.free.length ? this.free.pop() : this.list.length;
    const e = {
      id: `biz-${idx}-${(b.seed >>> 0).toString(36)}`, index: idx, name: b.name, kind: b.kind, label: b.label, cat: b.cat, zone: b.zone,
      district: b.district, districtId: b.districtId, street: b.street, number: where.number, address: `${where.number} ${b.street}`,
      floor: where.floor || 0, door: where.door, facing: where.facing, lot: where.lot,
      hours: b.days, hoursText: b.hoursText, hoursLines: b.hoursLines, biz: b,
    };
    b.index = idx; b.entry = e;
    if (idx === this.list.length) this.list.push(e); else this.list[idx] = e;
    this.byId.set(e.id, e);
    return e;
  }
  remove(bs) { for (const b of bs) { const e = b.entry; if (!e) continue; this.byId.delete(e.id); this.list[e.index] = null; this.free.push(e.index); } this.list = this.list.slice(); }
  isOpen(e, t = this.kit.time) { return isOpenAt(e.hours, t.hour, t.day); }
  near(x, z, r) { return this.list.filter(e => e && Math.hypot(e.door[0] - x, e.door[2] - z) <= r); }
  open(t = this.kit.time) { return this.list.filter(e => e && this.isOpen(e, t)); }
  refreshState(t) {
    const d = this.kit.stateData; if (!d) return;
    for (const e of this.list) { if (!e) continue; const i = e.index * 4; if (i >= d.length) continue; d[i] = isOpenAt(e.hours, t.hour, t.day) ? 255 : 0; d[i + 1] = e.biz.flicker ? 255 : 0; d[i + 2] = 0; d[i + 3] = 255; }
    this.kit.state.needsUpdate = true;
  }
  toJSON() { return this.list.filter(Boolean).map(({ biz, ...e }) => e); }
}

// ---------------------------------------------------------------- the nearest named street (from the city map)
export function nearestStreet(map, x, z) {
  let best = { name: null, d: 1e9, along: 0 };
  const seg = (ax, az, bx, bz, name) => { const vx = bx - ax, vz = bz - az, L = vx * vx + vz * vz || 1; let t = ((x - ax) * vx + (z - az) * vz) / L; t = Math.max(0, Math.min(1, t)); const px = ax + vx * t, pz = az + vz * t, d = Math.hypot(x - px, z - pz); if (d < best.d) best = { name, d, along: Math.hypot(px - ax, pz - az) }; };
  for (const r of map.roads || []) for (let i = 0; i < r.line.length - 1; i++) seg(...r.line[i], ...r.line[i + 1], r.name);
  const g = map.downtownGrid;
  if (g) {
    const z0 = g.avenueZ0 + g.avenuePitch * g.avenueJ[0] - 132, z1 = g.avenueZ0 + g.avenuePitch * g.avenueJ[1] + 132;
    const x0 = g.streetX0 + g.streetPitch * g.streetK[0], x1 = g.streetX0 + g.streetPitch * g.streetK[1];
    for (let k = g.streetK[0]; k <= g.streetK[1]; k++) { const sx = g.streetX0 + g.streetPitch * k; seg(sx, z0, sx, z1, g.streetNames[k]); }
    for (let j = g.avenueJ[0]; j <= g.avenueJ[1]; j++) { const az = g.avenueZ0 + g.avenuePitch * j; seg(x0, az, x1, az, g.avenueNames[j]); }
  }
  return best;
}

// ================================================================= DRESSING A LOT
// lot: { id, zone, district: { id, name }, street, number, x, z, yaw, bays, storeys, depth, roof, units: [bays…],
//        side (0/1: which side of its street, for "no neighbours alike"), frames (true), kind (force the first unit's kind),
//        theatre: { name, rows: [lines], vertical: 'WORD' }, mall: { name, pylon: { x, z, yaw } }, roadside: { x, z, yaw },
//        rooftop: 'billboard' | 'sign' | false, wall: { side: 'left' | 'right', kind: 'ghost' | 'billboard' | 'mural' },
//        boards: 'square' (a theatre square's big screens and ticker on the upper front), gas: true }
// (each level gets its own copy, cloned BEFORE any is placed: Batch.add transforms in place)
const add = (C, mask, key, g, M) => { const lv = [0, 1, 2].filter(i => mask & (1 << i)); const copies = lv.map((_, j) => j ? g.clone() : g); lv.forEach((i, j) => C.b[i].add(key, copies[j], M)); };
const ALL = 7, NEAR = 1, NEAR_MID = 3, MID_FAR = 6, FAR = 4;
const sk = (reg) => `sign:${reg.atlasName || 'chunk'}:${reg.page}`;
const hk = (reg) => `halo:${reg.atlasName || 'chunk'}:${reg.page}`;
function sharedReg(r) { return { ...r, atlasName: 'shared' }; }
function logFits(C, res, b, type, D0, cls) { for (const f of res.fits || []) C.fits.push({ name: b ? b.name : f.text, type, text: f.text, capPx: f.capPx, capM: f.capPx / D0, cls: f.minor ? 'close' : cls }); }
function countSign(C, type) { C.counts[type] = (C.counts[type] || 0) + 1; }

function dressOneLot(kit, C, lot, seed) {
  const r = rng(seedOf(seed, lot.id, 'lot'));
  const zone = lot.zone, yaw = lot.yaw || 0;
  const F = frameMatrix(lot.x, lot.y || 0, lot.z, yaw);
  const W = (lot.bays || 1) * ANCHORS.bay, storeys = lot.storeys || 1;
  const roof = lot.roof ?? (ANCHORS.ground + (storeys - 1) * ANCHORS.upper);
  if (NO_BUSINESS_ZONES.includes(zone)) return;
  // units along the front
  let units = lot.units;
  if (!units) {
    units = []; let left = lot.bays || 1;
    const strip = zone === 'fl-commercial-strip' || zone === 'industrial';
    while (left > 0) { const n = Math.min(left, strip ? (r() < 0.5 ? 2 : 1) : zone === 'downtown-tower' && r() < 0.5 ? 2 : 1); units.push(n); left -= n; }
  }
  const unitBiz = [];
  let x = 0;
  units.forEach((n, i) => {
    const w = n * ANCHORS.bay;
    const o = {};
    if (i === 0 && lot.kind) o.kind = lot.kind;
    if (lot.kinds) o.kinds = lot.kinds;
    if (lot.theatre && i === 0) o.kind = 'playhouse';
    if (lot.gas && i === 0) o.kind = 'gas';
    const b = kit.business(seed, zone, lot, i, o);
    if (!b) { x += w; return; }
    const number = (lot.number || (100 + (hashStr(lot.id) % 80) * 10)) + i * 2;
    const door = new THREE.Vector3(x + w / 2, 0, 0.6).applyMatrix4(F);
    kit.registry.add(b, { number, door: [door.x, door.y, door.z], facing: yaw, lot: lot.id });
    C.businesses.push(b); unitBiz.push({ b, x, w });
    const Fu = new THREE.Matrix4().multiplyMatrices(F, new THREE.Matrix4().makeTranslation(x, 0, 0));
    if (lot.theatre && i === 0) dressTheatre(kit, C, lot, Fu, w, b, r, roof);
    else if (lot.gas && i === 0) dressGas(kit, C, lot, Fu, w, b, r);
    else dressShopfront(kit, C, lot, Fu, w, b, r, { mall: !!lot.mall, storeys, roof });
    x += w;
  });
  // the upper storeys
  if (storeys > 1 && DOWNTOWN.has(zone)) dressUpper(kit, C, lot, F, W, storeys, r, seed, unitBiz);
  if (lot.boards === 'square') dressSquareFront(kit, C, lot, F, W, roof, r);
  // the roof
  const wantRoof = lot.rooftop ?? (DOWNTOWN.has(zone) ? (r() < (zone === 'theatre-district' ? 0.5 : 0.25) ? (r() < 0.6 ? 'billboard' : 'sign') : false) : false);
  if (wantRoof === 'billboard') dressRoofBillboard(kit, C, lot, F, W, roof, r);
  else if (wantRoof === 'sign' && unitBiz.length) dressRoofSign(kit, C, lot, F, W, roof, unitBiz[0].b, r);
  // a blank side wall
  if (lot.wall) dressWall(kit, C, lot, F, W, roof, r, unitBiz[0]?.b);
  // the strip mall's pylon, the roadside sign
  if (lot.mall && lot.mall.pylon) dressPylon(kit, C, lot, unitBiz.map(u => u.b), r);
  if (lot.roadside && unitBiz.length) dressRoadside(kit, C, lot, unitBiz[0].b, r);
}

// ---- the shop glass: interior-mapped rooms (near), flat lit glass (mid and far)
function addWindow(kit, C, F, x0, x1, y0, y1, b, r, o = {}) {
  const w = x1 - x0, h = y1 - y0; if (w < 0.3 || h < 0.3) return;
  const g = new THREE.PlaneGeometry(w, h); g.translate(x0 + w / 2, y0 + h / 2, o.z ?? ANCHORS.window.z);
  const n = g.attributes.position.count;
  const type = P.INTERIORS.indexOf(P.INTERIOR_ALIAS[b.interior] || b.interior);
  const depth = o.depth || (3.5 + r() * 4), seedv = Math.floor(r() * 1000);
  const aWin = new Float32Array(n * 4), aWin2 = new Float32Array(n * 4), aRight = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { aWin.set([Math.max(0, type), w, h, depth], i * 4); aWin2.set([b.index, seedv, o.shutter ? 1 : 0, 0], i * 4); aRight.set([1, 0, 0], i * 3); }
  g.setAttribute('aWin', new THREE.BufferAttribute(aWin, 4)); g.setAttribute('aWin2', new THREE.BufferAttribute(aWin2, 4)); g.setAttribute('aRight', new THREE.BufferAttribute(aRight, 3));
  g.deleteAttribute('uv'); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 0, 0, 1, 0], 2));
  // aRight goes through the chunk's matrix with the positions: carry it as a direction by hand
  const M = F.clone(); const dir = new THREE.Vector3(1, 0, 0).transformDirection(M);
  for (let i = 0; i < n; i++) aRight.set([dir.x, dir.y, dir.z], i * 3);
  C.b[0].add('win', g, M);
  // mid and far: dark glass that glows warm when the shop is open at night
  const fq = quad(w, h, { color: [0.035, 0.045, 0.055], mat: [0.1, 0.0] }); fq.translate(x0 + w / 2, y0 + h / 2, (o.z ?? ANCHORS.window.z));
  add(C, MID_FAR, 'prop', fq, F);
  const L = P.INTERIOR_LIGHT[P.INTERIOR_ALIAS[b.interior] || b.interior] || [1, 0.9, 0.7];
  const hq = quad(w * 0.98, h * 0.98, { uv: kit.misc.white.uv, color: L.map(v => v * 0.55), glow: [GLOW.LAMP, b.index, 0, 1] }); hq.translate(x0 + w / 2, y0 + h / 2, (o.z ?? ANCHORS.window.z) + 0.01);
  add(C, MID_FAR, hk(sharedReg(kit.misc.white)), hq, F);
}

// ---- A SHOPFRONT: glass, door, frames, fascia, awning, blade, neon, lettering, OPEN, hours, A-board
function dressShopfront(kit, C, lot, F, w, b, r, o) {
  const zone = lot.zone, downtown = DOWNTOWN.has(zone), s = b.signs, A = C.atlas, f = lot.force || {};
  const want = (k, base = 0.3) => f[k] !== undefined ? !!f[k] : r() < Math.min(0.92, (s[k] || 0) * base);
  // the door and the glass
  const doorW = ANCHORS.door.w, mid = w >= 9;
  const doorX = mid ? w / 2 - doorW / 2 : (r() < 0.5 ? ANCHORS.door.edge : w - ANCHORS.door.edge - doorW);
  const wy0 = ANCHORS.window.y0, wy1 = ANCHORS.window.y1, tr = ANCHORS.transom.y;
  const panes = [];
  if (doorX > 0.6) panes.push([0.25, doorX - 0.12]);
  if (doorX + doorW < w - 0.6) panes.push([doorX + doorW + 0.12, w - 0.25]);
  const shutter = downtown && r() < 0.45;
  for (const [a, c] of panes) addWindow(kit, C, F, a, c, wy0, wy1, b, r, { shutter });
  addWindow(kit, C, F, doorX + 0.08, doorX + doorW - 0.08, 0.06, ANCHORS.door.h - 0.06, b, r, { depth: 5, shutter });
  addWindow(kit, C, F, doorX, doorX + doorW, ANCHORS.door.h + 0.1, wy1, b, r, { shutter });
  const neonP = zone === 'theatre-district' ? 0.35 : 0.25;
  const doNeon = panes.length > 0 && (want('neon', neonP) || (f.neon === undefined && s.neon >= 3 && r() < 0.7));
  const doLetter = panes.length > 0 && (f.window || (!(doNeon && panes.length < 2) && f.window === undefined && (want('window', 0.3) || (downtown && r() < 0.15))));
  if (lot.frames !== false) shopFrames(kit, C, F, w, panes, doorX, doorW, b, r, zone, doLetter ? panes.length - 1 : -1);
  // the fascia (every shop has a sign band)
  const variant = f.fascia ? f.fascia : o.mall || s.channel && r() < 0.6 ? 'channel'
    : s.box && r() < 0.5 ? 'box'
    : (['gilt-serif', 'deco'].includes(b.style) && downtown && r() < 0.5) ? 'gilt-glass'
    : zone === 'fl-commercial-strip' || zone === 'industrial' ? (r() < 0.5 ? 'band' : 'enamel') : (r() < 0.75 ? 'painted' : 'enamel');
  fascia(kit, C, F, w, b, r, variant, lot);
  // the awning
  const awnP = downtown ? 0.32 : zone === 'fl-resort' || zone === 'fl-waterfront' ? 0.3 : 0.18;
  if (want('awning', awnP) || (f.awning === undefined && downtown && r() < 0.18 && !['bank', 'law'].includes(b.kind))) awning(kit, C, F, w, b, r, panes, doorX, zone, f.awning);
  // the blade (downtown, two storeys or more)
  if ((downtown || f.blade) && (o.storeys || 1) > 1 && (want('blade', 0.3) || (f.blade === undefined && r() < 0.12))) blade(kit, C, F, w, b, r, doorX < w / 2 ? 0 : 1, f.blade);
  // neon in the window; gilt or white lettering on the glass
  if (doNeon) windowNeon(kit, C, F, panes[0], b, r);
  if (doLetter) windowLettering(kit, C, F, panes[panes.length - 1], b, r);
  // OPEN neon or the CLOSED card; the hours on the door; decals low on the glass
  if (!['bank', 'law', 'insurance', 'tax', 'realty', 'playhouse', 'hotel', 'warehouse', 'lumber', 'welding', 'storage', 'plumbing', 'boatyard'].includes(b.kind)) openSign(kit, C, F, panes, doorX, doorW, b, r);
  hoursCard(kit, C, F, doorX, doorW, b);
  if (panes.length && b.decals.length && (f.decals ?? r() < 0.55)) decals(kit, C, F, panes[panes.length - 1], b, r);
  // the pavement
  if (f.abroad ?? ((s.abroad && r() < 0.25 * s.abroad) || (b.cat === 'food' && r() < 0.25))) aBoard(kit, C, F, doorX < w / 2 ? doorX + doorW + 0.5 : doorX - 0.9, b, r);
  if (f.menu ?? (s.menu && r() < 0.3 * s.menu)) menuStand(kit, C, F, doorX < w / 2 ? doorX + doorW + 0.25 : doorX - 0.5, b);
  if (f.pole ?? s.pole) barberPole(kit, C, F, doorX < w / 2 ? doorX + doorW + 0.25 : doorX - 0.25);
  if (f.plaque ?? s.plaque) plaque(kit, C, F, doorX < w / 2 ? doorX + doorW + 0.35 : doorX - 0.35, b);
  if (s.pennants && zone === 'fl-commercial-strip') pennants(kit, C, F, w, r);
}

function shopFrames(kit, C, F, w, panes, doorX, doorW, b, r, zone, clearPane = -1) {
  const downtown = DOWNTOWN.has(zone);
  const fc = downtown ? (r() < 0.5 ? [0.05, 0.045, 0.04] : col3(P.shade(b.scheme.trim, 0.1))) : [0.55, 0.56, 0.57];
  const mat = downtown ? [0.45, 0.6] : [0.35, 0.8];
  const z = ANCHORS.window.z, t = 0.06, wy0 = ANCHORS.window.y0, wy1 = ANCHORS.window.y1;
  const bar = (x0, y0, x1, y1, d = 0.08) => { const g = box(Math.max(0.02, x1 - x0), Math.max(0.02, y1 - y0), d, { color: fc, mat, r: 0.008 }); g.translate((x0 + x1) / 2, (y0 + y1) / 2, z + d / 2); add(C, NEAR_MID, 'prop', g, F); };
  panes.forEach(([a, c], pi) => {
    bar(a - t, wy0 - t, c + t, wy0); bar(a - t, wy1, c + t, wy1 + t); bar(a - t, wy0, a, wy1); bar(c, wy0, c + t, wy1);
    bar(a, ANCHORS.transom.y - 0.03, c, ANCHORS.transom.y + 0.03);
    const n = pi === clearPane ? 1 : Math.max(1, Math.round((c - a) / 1.6)); for (let i = 1; i < n; i++) { const xm = a + (c - a) * i / n; bar(xm - 0.025, wy0, xm + 0.025, wy1); }
    // the bulkhead under the glass: a panel with a raised field (painted timber downtown, tile elsewhere)
    const bc = downtown ? col3(P.shade(b.scheme.bg, -0.2)) : [0.42, 0.43, 0.45];
    const bk = box(c - a + 2 * t, wy0 - t, 0.1, { color: bc, mat: [0.6, 0.05], r: 0.01 }); bk.translate((a + c) / 2, (wy0 - t) / 2, z + 0.05); add(C, ALL, 'prop', bk, F);
    if (downtown) { const pf = box(c - a - 0.3, wy0 - t - 0.2, 0.03, { color: col3(P.shade(b.scheme.bg, -0.05)), mat: [0.5, 0.05], r: 0.01 }); pf.translate((a + c) / 2, (wy0 - t) / 2, z + 0.11); add(C, NEAR, 'prop', pf, F); }
  });
  // the door: its frame, a push bar, a kick plate
  bar(doorX - t, 0, doorX, ANCHORS.door.h + t); bar(doorX + doorW, 0, doorX + doorW + t, ANCHORS.door.h + t); bar(doorX - t, ANCHORS.door.h, doorX + doorW + t, ANCHORS.door.h + 0.1);
  const leaf = box(doorW, 0.25, 0.04, { color: fc, mat }); leaf.translate(doorX + doorW / 2, 0.14, z + 0.04); add(C, NEAR, 'prop', leaf, F);
  const push = tube([[doorX + 0.15, 1.05, z + 0.1], [doorX + doorW - 0.15, 1.05, z + 0.1]], 0.016, { color: [0.75, 0.72, 0.66], mat: [0.25, 1] }); add(C, NEAR, 'prop', push, F);
  bar(doorX, ANCHORS.door.h + 0.1, doorX + doorW, ANCHORS.door.h + 0.14);
}

function fascia(kit, C, F, w, b, r, variant, lot) {
  const a = ANCHORS.fascia, bw = w - 2 * a.inset, bh = a.y1 - a.y0, A = C.atlas;
  const minMain = LEGIBILITY.main * D;
  if (variant === 'channel') {
    // channel letters on a raceway: the face, and two darker copies behind it for the letters' returns
    const letterCol = lum3(b.scheme.bg) < 0.25 ? b.scheme.accent : b.scheme.bg;
    const reg = A.draw(bw * D, bh * D, (c, W, H) => P.paintFascia(c, W, H, { ...b, scheme: { ...b.scheme } }, { variant: 'channel', minCapPx: minMain, letter: lum3(letterCol) > 0.85 ? b.scheme.fg : letterCol }));
    logFits(C, reg.res, b, 'fascia-channel', D, 'main');
    for (const [dz, k] of [[0.0, 1], [-0.025, 0.45], [-0.05, 0.35]]) { const q = quad(bw, bh, { uv: reg.uv, color: [k, k, k], glow: k === 1 ? [GLOW.OPEN_NIGHT, b.index, 0, 1.6] : [0, -1, 0, 0] }); q.translate(w / 2, (a.y0 + a.y1) / 2, a.z + 0.08 + dz); add(C, NEAR_MID, sk(reg), q, F); }
    const rw = box(bw * 0.92, 0.12, 0.08, { color: col3(b.scheme.trim), mat: [0.4, 0.6], r: 0.02 }); rw.translate(w / 2, (a.y0 + a.y1) / 2, a.z + 0.04); add(C, NEAR_MID, 'prop', rw, F);
    const far = quad(bw * 0.7, bh * 0.5, { color: col3(letterCol), glow: [GLOW.OPEN_NIGHT, b.index, 0, 0.8] }); far.translate(w / 2, (a.y0 + a.y1) / 2, a.z + 0.06); add(C, FAR, 'prop', far, F);
    countSign(C, 'fascia: channel letters'); return;
  }
  const reg = A.draw(bw * D, bh * D, (c, W, H) => P.paintFascia(c, W, H, b, { variant, minCapPx: minMain }), { bleed: b.scheme.bg });
  logFits(C, reg.res, b, 'fascia-' + variant, D, 'main');
  const lit = variant === 'box' ? [GLOW.OPEN_NIGHT, b.index, 0, 1.3] : [GLOW.LAMP, b.index, 0, 0.32];
  const q = quad(bw, bh, { uv: reg.uv, glow: lit, mat: variant === 'gilt-glass' ? [0.08, 0.2] : [0.6, 0.05] }); q.translate(w / 2, (a.y0 + a.y1) / 2, a.z + 0.045); add(C, NEAR_MID, sk(reg), q, F);
  // the board's edge and a moulded cornice over it
  const body = box(bw + 0.04, bh + 0.04, 0.06, { color: col3(variant === 'box' ? '#d8d8d8' : b.scheme.trim), mat: [0.5, variant === 'box' ? 0.7 : 0.1], r: 0.015 }); body.translate(w / 2, (a.y0 + a.y1) / 2, a.z); add(C, NEAR_MID, 'prop', body, F);
  if (variant !== 'box') {
    const cor = new THREE.Shape(); cor.moveTo(0, 0); cor.lineTo(0.16, 0); cor.quadraticCurveTo(0.16, 0.06, 0.11, 0.08); cor.lineTo(0.06, 0.12); cor.lineTo(0, 0.12); cor.lineTo(0, 0);
    const cg = new THREE.ExtrudeGeometry(cor, { depth: bw + 0.2, bevelEnabled: false, curveSegments: 6 }); cg.rotateY(Math.PI / 2); cg.translate(w / 2 - (bw + 0.2) / 2, a.y1 + 0.02, a.z - 0.03);
    // ExtrudeGeometry lies along +z; turned, it runs along +x: its profile's x is now -z, so flip it outward
    cg.scale(1, 1, -1); cg.translate(0, 0, 2 * (a.z - 0.03));
    add(C, NEAR_MID, 'prop', finish(cg, { color: col3(P.shade(b.scheme.trim, 0.15)), mat: [0.55, 0.1] }), F);
    // gooseneck lamps over painted boards
    if (variant === 'painted' || variant === 'enamel' || variant === 'band') {
      const n = Math.max(2, Math.round(bw / 2.2));
      for (let i = 0; i < n; i++) {
        const lx = a.inset + bw * (i + 0.5) / n;
        const arm = tube([[lx, a.y1 + 0.05, a.z], [lx, a.y1 + 0.3, a.z + 0.12], [lx, a.y1 + 0.38, a.z + 0.38], [lx, a.y1 + 0.3, a.z + 0.55]], 0.014, { smooth: true, color: [0.12, 0.12, 0.12], mat: [0.4, 0.8] }); add(C, NEAR, 'prop', arm, F);
        const sh = lathe([[0.01, 0], [0.05, -0.03], [0.1, -0.1], [0.115, -0.13], [0.0, -0.13]], { seg: 14, color: [0.1, 0.11, 0.1], mat: [0.4, 0.7] }); sh.rotateX(-0.6); sh.translate(lx, a.y1 + 0.3, a.z + 0.55); add(C, NEAR, 'prop', sh, F);
        const bulb = sphere(0.035, { detail: 1, color: [1, 0.86, 0.6], glow: [GLOW.LAMP, b.index, 0, 3] }); bulb.translate(lx, a.y1 + 0.22, a.z + 0.5); add(C, NEAR, 'prop', bulb, F);
      }
    }
  }
  const far = quad(bw, bh, { color: col3(b.scheme.bg), glow: variant === 'box' ? [GLOW.OPEN_NIGHT, b.index, 0, 0.8] : [0, -1, 0, 0] }); far.translate(w / 2, (a.y0 + a.y1) / 2, a.z + 0.04); add(C, FAR, 'prop', far, F);
  if (variant === 'box') { const hq = quad(bw * 1.25, bh * 2.4, { uv: kit.misc.glow.uv, color: col3(b.scheme.bg).map(v => v * 0.25 + 0.1), glow: [GLOW.OPEN_NIGHT, b.index, 0, 0.7] }); hq.translate(w / 2, (a.y0 + a.y1) / 2, a.z + 0.2); add(C, NEAR_MID, hk(sharedReg(kit.misc.glow)), hq, F); }
  countSign(C, 'fascia: ' + variant);
}
const lum3 = h => P.lum(h);

function awning(kit, C, F, w, b, r, panes, doorX, zone, force) {
  const a = ANCHORS.awning, A = C.atlas;
  const shape = typeof force === 'string' ? force : pick(r, zone === 'fl-resort' || zone === 'fl-waterfront' ? ['shed', 'scallop', 'dome', 'box'] : ['shed', 'shed', 'scallop', 'dome', 'box']);
  const aw = w - 0.3, proj = a.proj[0] + r() * (a.proj[1] - a.proj[0]), drop = a.drop[0] + r() * (a.drop[1] - a.drop[0]), val = a.valance;
  const slopeLen = shape === 'dome' ? Math.PI / 4 * (proj + drop) : Math.hypot(proj, drop);
  const striped = r() < 0.6, slopeText = !striped || r() < 0.4 || shape === 'dome';
  const sH = Math.max(24, slopeLen * 36), vH = Math.max(22, val * 90), wpx = aw * 48;
  const reg = A.draw(wpx, sH + vH, (c, W, H) => P.paintAwning(c, W, H, b, { slopeFrac: sH / (sH + vH), striped, slopeText, scallop: shape === 'scallop', valText: slopeText ? (b.decals[0] || b.label) : b.name, minCapPx: LEGIBILITY.main * 36, stripePx: wpx / Math.round(aw / 0.3) }));
  for (const f of reg.res.fits) C.fits.push({ name: b.name, type: 'awning', text: f.text, capPx: f.capPx, capM: f.text === b.name && slopeText ? f.capPx / 36 : f.capPx / 90, cls: f.text === b.name && slopeText ? 'main' : (slopeText && f.text !== b.name ? 'near' : 'near') });
  const [u0, v0, u1, v1] = reg.uv, vs = v0 + (v1 - v0) * (vH / (sH + vH));
  const side = A.draw(Math.max(16, proj * 40), Math.max(16, drop * 40), (c, W, H) => P.paintStripes(c, W, H, b, striped));
  const cloth = awningCloth(aw, proj, drop, val, shape === 'scallop' ? 'shed' : shape, [u0, vs, u1, v1], [u0, v0, u1, vs], side.uv, Math.max(2, Math.round(aw / 1.6)), { mat: [0.85, 0], glow: [GLOW.LAMP, b.index, 0, 0.12] });
  const M = local(F, 0.15, a.yTop, 0.02);
  // the cloth's underside reads as cloth because it is double-faced: a darker copy (cloned before anything is placed)
  const under = cloth.slope.clone(); { const idx = under.attributes.position; for (let i = 0; i < idx.count; i++) idx.setY(i, idx.getY(i) - 0.004); }
  flipFaces(under); { const c = under.attributes.color; for (let i = 0; i < c.count; i++) c.setXYZ(i, 0.55, 0.55, 0.55); }
  const uv2 = cloth.valance.clone(); flipFaces(uv2); { const c = uv2.attributes.color; for (let i = 0; i < c.count; i++) c.setXYZ(i, 0.5, 0.5, 0.5); }
  add(C, NEAR_MID, sk(reg), cloth.slope, M); add(C, NEAR_MID, sk(reg), cloth.valance, M);
  for (const sg of cloth.sides) add(C, NEAR_MID, sk(side), sg, M);
  add(C, NEAR_MID, sk(reg), under, M); add(C, NEAR_MID, sk(reg), uv2, M);
  // its frame: ribs and the front bar
  for (const pts of cloth.frame) add(C, NEAR, 'prop', tube(pts, 0.012, { color: [0.15, 0.15, 0.15], mat: [0.4, 0.8] }), M);
  // far: one coloured slope
  const fq = quad(aw, Math.hypot(proj, drop), { color: col3(b.scheme.stripe[0]), mat: [0.85, 0] }); fq.rotateX(-Math.atan2(proj, drop) + Math.PI / 2 - Math.PI); fq.rotateX(Math.PI); fq.translate(aw / 2, -drop / 2, proj / 2);
  add(C, FAR, 'prop', fq, M);
  // a soft pool of light on the pavement under it at night (shop light spilling)
  const pool = quad(aw * 0.9, 2.2, { uv: kit.misc.pool.uv, color: [0.5, 0.42, 0.3], glow: [GLOW.LAMP, b.index, 0, 0.7] }); pool.rotateX(-Math.PI / 2); pool.translate(aw / 2, -a.yTop + 0.02, 1.0);
  add(C, NEAR_MID, hk(sharedReg(kit.misc.pool)), pool, M);
  countSign(C, 'awning: ' + shape + (striped ? ' striped' : ''));
}
function flipFaces(g) { const p = g.attributes.position; for (let i = 0; i < p.count; i += 3) for (const k of Object.keys(g.attributes)) { const a = g.attributes[k], s = a.itemSize; for (let j = 0; j < s; j++) { const t = a.array[(i + 1) * s + j]; a.array[(i + 1) * s + j] = a.array[(i + 2) * s + j]; a.array[(i + 2) * s + j] = t; } } const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); }

function blade(kit, C, F, w, b, r, end, force) {
  const a = ANCHORS.blade, A = C.atlas;
  const shape = typeof force === 'string' ? force : pick(r, ['rect', 'round', 'oval', 'arch', 'shield', 'flag', 'round', 'rect']);
  const vertical = shape !== 'oval' && r() < 0.55;
  const bw = vertical ? 0.66 : 1.2, bh = vertical ? 1.6 : (shape === 'oval' ? 0.9 : 0.9);
  const reg = A.draw(bw * 90, bh * 90, (c, W, H) => P.paintBlade(c, W, H, b, { shape, minCapPx: LEGIBILITY.near * 90, lit: false }), { bleed: b.scheme.bg });
  logFits(C, reg.res, b, 'blade', 90, 'near');
  const x = end === 0 ? a.edge : w - a.edge, cy = (a.y[0] + a.y[1]) / 2, out = a.arm + bw / 2 + 0.06;
  const M = local(F, x, cy, out, -Math.PI / 2 * (end === 0 ? 1 : -1) * 0 - Math.PI / 2);
  const sh = bladeShape(shape, bw, bh);
  const body = extrude(sh, 0.06, { color: col3(b.scheme.trim), mat: [0.5, 0.3], bevel: 0.01 }); add(C, NEAR_MID, 'prop', body, M);
  const glow = [GLOW.LAMP, b.index, 0, 0.25];
  add(C, NEAR_MID, sk(reg), flatShape(sh, { uv: reg.uv, z: 0.032, glow }), M);
  add(C, NEAR_MID, sk(reg), flatShape(sh, { uv: reg.uv, z: -0.032, back: true, glow }), M);
  // the bracket: a scrolled iron arm from the wall, the sign hung on two rings
  const top = bh / 2 + 0.12;
  const arm = tube([[x, cy + top, 0], [x, cy + top, out + bw / 2 + 0.05]], 0.018, { color: [0.08, 0.08, 0.08], mat: [0.5, 0.8] }); add(C, NEAR, 'prop', arm, F);
  const scroll = []; for (let i = 0; i <= 16; i++) { const t = i / 16, ang = t * Math.PI * 1.5; scroll.push([x, cy + top - 0.32 + 0.1 * Math.cos(ang) * (1 - t * 0.5), 0.05 + t * 0.38 + 0.08 * Math.sin(ang)]); }
  add(C, NEAR, 'prop', tube(scroll, 0.012, { smooth: true, color: [0.08, 0.08, 0.08], mat: [0.5, 0.8] }), F);
  add(C, NEAR, 'prop', tube([[x, cy + top - 0.32, 0], [x, cy + top, out * 0.6]], 0.012, { color: [0.08, 0.08, 0.08], mat: [0.5, 0.8] }), F);
  const plate = box(0.04, 0.4, 0.2, { color: [0.08, 0.08, 0.08], mat: [0.5, 0.8], r: 0.01 }); plate.translate(x, cy + top - 0.15, 0.03); add(C, NEAR, 'prop', plate, F);
  for (const s of [-1, 1]) add(C, NEAR, 'prop', tube([[x, cy + top, out + s * bw * 0.3], [x, cy + bh / 2 - 0.02, out + s * bw * 0.3]], 0.008, { color: [0.1, 0.1, 0.1], mat: [0.5, 0.8] }), F);
  countSign(C, 'blade: ' + shape);
}

function windowNeon(kit, C, F, pane, b, r) {
  const A = C.atlas, [x0, x1] = pane, pw = Math.min(x1 - x0 - 0.3, 2.0), ph = Math.min(0.9, pw * 0.45);
  const nf = b.style === 'neon-caps' ? 'monoton' : pick(r, ['yellowtail', 'lobster', 'monoton', 'yellowtail']);
  const words = b.cat === 'drink' ? [pick(r, ['Cocktails', 'Cold Beer', 'Bar', 'Lounge', 'Live Music', 'Open Late'])] : b.kind === 'diner' ? ['Diner'] : [b.label.length <= 12 ? b.label : b.shortName];
  const lines = r() < 0.35 && b.decals[0] && b.decals[0].length < 16 ? [words[0], b.decals[0]] : words;
  const col = b.scheme.neon, emb = r() < 0.6 ? b.emblem : null;
  const o = { lines, font: nf, emblem: emb, col, col2: P.shade(col, 0.2) };
  const reg = A.draw(pw * 80, ph * 80, (c, W, H) => P.paintNeon(c, W, H, b, o));
  const hreg = A.draw(pw * 32, ph * 32, (c, W, H) => P.paintNeon(c, W, H, b, { ...o, halo: true }));
  logFits(C, reg.res, b, 'neon', 80, 'near');
  const cx = (x0 + x1) / 2, cy = 2.3;
  const q = quad(pw, ph, { uv: reg.uv, glow: [GLOW.NEON, b.index, 0, 2.6], mat: [0.2, 0] }); q.translate(cx, cy, ANCHORS.window.z + 0.05); add(C, NEAR_MID, sk(reg), q, F);
  const h = quad(pw * 1.15, ph * 1.3, { uv: hreg.uv, color: [1, 1, 1], glow: [GLOW.NEON, b.index, 0, 1] }); h.translate(cx, cy, ANCHORS.window.z + 0.08); add(C, ALL, hk(hreg), h, F);
  // hanging chains
  for (const s of [-1, 1]) add(C, NEAR, 'prop', tube([[cx + s * pw * 0.4, cy + ph / 2, ANCHORS.window.z + 0.05], [cx + s * pw * 0.4, ANCHORS.window.y1, ANCHORS.window.z + 0.05]], 0.004, { color: [0.3, 0.3, 0.3], mat: [0.4, 1] }), F);
  countSign(C, 'neon: window');
}

function windowLettering(kit, C, F, pane, b, r) {
  const A = C.atlas, [x0, x1] = pane, pw = Math.min(x1 - x0 - 0.2, 3.0), ph = 0.85;
  const white = r() < 0.3;
  const reg = A.draw(pw * 64, ph * 64, (c, W, H) => P.paintWindowLettering(c, W, H, b, { white, minCapPx: LEGIBILITY.near * 64 }));
  logFits(C, reg.res, b, 'window-lettering', 64, 'near');
  const q = quad(pw, ph, { uv: reg.uv, mat: [0.25, white ? 0 : 0.9], glow: [GLOW.LAMP, b.index, 0, 0.15] }); q.translate((x0 + x1) / 2, 2.45, ANCHORS.window.z + 0.02); add(C, NEAR_MID, sk(reg), q, F);
  countSign(C, white ? 'window lettering: white' : 'window lettering: gilt');
}

function openSign(kit, C, F, panes, doorX, doorW, b, r) {
  const M = kit.misc;
  if (panes.length) {
    const [x0, x1] = panes[0], cx = doorX > x0 ? x1 - 0.45 : x0 + 0.45;
    const q = quad(0.62, 0.25, { uv: M.openRed.uv, glow: [GLOW.OPEN_SIGN, b.index, 0, 2.6], mat: [0.2, 0] }); q.translate(cx, 1.15, ANCHORS.window.z + 0.04); add(C, NEAR_MID, sk(sharedReg(M.openRed)), q, F);
    const h = quad(0.8, 0.36, { uv: M.openRedH.uv, glow: [GLOW.OPEN_SIGN, b.index, 0, 1] }); h.translate(cx, 1.15, ANCHORS.window.z + 0.07); add(C, NEAR_MID, hk(sharedReg(M.openRedH)), h, F);
    countSign(C, 'OPEN neon');
  }
  const q = quad(0.32, 0.16, { uv: M.closed.uv, glow: [GLOW.CLOSED_CARD, b.index, 0, 0] }); q.translate(doorX + doorW / 2, 2.02, ANCHORS.window.z + 0.03); add(C, NEAR, sk(sharedReg(M.closed)), q, F);
  countSign(C, 'CLOSED card');
}
function hoursCard(kit, C, F, doorX, doorW, b) {
  const lines = b.hoursLines.length, hgt = 0.18 + lines * 0.085, wid = 0.5;
  const key = b.hoursLines.join('|');
  let reg = kit.commonCache.get(key);
  if (!reg) { reg = { ...kit.common.draw(wid * 240, hgt * 240, (c, W, H) => P.paintHours(c, W, H, b)), atlasName: 'common' }; kit.common.flush(); kit.commonCache.set(key, reg); }
  logFits(C, reg.res, b, 'hours', 240, 'close');
  const q = quad(wid, hgt, { uv: reg.uv, mat: [0.3, 0] }); q.translate(doorX + doorW / 2, 1.82 - hgt / 2, ANCHORS.window.z + 0.025); add(C, NEAR, sk(reg), q, F);
  countSign(C, 'hours on the door');
}
function decals(kit, C, F, pane, b, r) {
  const [x0, x1] = pane, pw = Math.min(x1 - x0 - 0.3, 2.2), ph = 0.16 * Math.min(3, b.decals.length) + 0.06;
  const col = r() < 0.5 ? '#ffffff' : (P.lum(b.scheme.accent) > 0.35 ? b.scheme.accent : '#ffffff');
  const reg = C.atlas.draw(pw * 64, ph * 64, (c, W, H) => P.paintDecals(c, W, H, b, { col }));
  logFits(C, reg.res, b, 'decals', 64, 'close');
  const q = quad(pw, ph, { uv: reg.uv, mat: [0.4, 0] }); q.translate((x0 + x1) / 2 + (r() - 0.5) * 0.2, ANCHORS.window.y0 + 0.12 + ph / 2, ANCHORS.window.z + 0.015); add(C, NEAR, sk(reg), q, F);
  countSign(C, 'window decals');
}
function aBoard(kit, C, F, x, b, r) {
  const lines = [pick(r, ['Today', 'Specials', 'Welcome!', 'Come in!', 'Fresh today']), ...b.decals.slice(0, 1).map(s => s.toLowerCase().replace(/\b\w/g, m => m.toUpperCase())), pick(r, [b.hoursLines[0] === 'Open 24 hours' ? 'Open 24 hours' : 'Open daily', 'Take-out', 'Since ' + (1950 + (b.seed % 60)), 'Come on in'])];
  const reg = C.atlas.draw(0.55 * 160, 0.8 * 160, (c, W, H) => P.paintABoard(c, W, H, b, { lines }), { bleed: '#7a5532' });
  logFits(C, reg.res, b, 'a-board', 160, 'close');
  const z = 0.9 + r() * 0.3, ang = 0.18;
  const M = local(F, x, 0, z, (r() - 0.5) * 0.6);
  for (const s of [-1, 1]) {
    const q = quad(0.55, 0.8, { uv: reg.uv, mat: [0.8, 0] });
    if (s < 0) q.rotateY(Math.PI);
    q.translate(0, 0.42, 0); q.rotateX(-s * ang); q.translate(0, 0, s * 0.08);
    add(C, NEAR, sk(reg), q, M);
  }
  for (const s of [-1, 1]) for (const sx of [-1, 1]) add(C, NEAR, 'prop', tube([[sx * 0.29, 0.85, 0], [sx * 0.29, 0, s * 0.24]], 0.015, { color: [0.4, 0.27, 0.15], mat: [0.7, 0] }), M);
  countSign(C, 'A-board');
}
function menuStand(kit, C, F, x, b) {
  const reg = C.atlas.draw(0.32 * 260, 0.45 * 260, (c, W, H) => P.paintMenu(c, W, H, b), { bleed: '#f7f1e1' });
  logFits(C, reg.res, b, 'menu', 260, 'close');
  const M = local(F, x, 0, 0.55, 0);
  add(C, NEAR, 'prop', cyl(0.02, 0.02, 1.0, { at: [0, 0.5, 0], color: [0.55, 0.42, 0.18], mat: [0.3, 1] }), M);
  add(C, NEAR, 'prop', cyl(0.16, 0.18, 0.03, { at: [0, 0.015, 0], color: [0.15, 0.15, 0.15], mat: [0.4, 0.8], seg: 18 }), M);
  const cs = box(0.4, 0.55, 0.06, { color: [0.55, 0.42, 0.18], mat: [0.3, 1], r: 0.01 }); cs.rotateX(-0.35); cs.translate(0, 1.2, 0); add(C, NEAR, 'prop', cs, M);
  const q = quad(0.32, 0.45, { uv: reg.uv, glow: [GLOW.LAMP, b.index, 0, 0.8] }); q.translate(0, 0, 0.032); q.rotateX(-0.35); q.translate(0, 1.2, 0); add(C, NEAR, sk(reg), q, M);
  countSign(C, 'menu stand');
}
function barberPole(kit, C, F, x) {
  const M = local(F, x, 2.3, 0.22);
  const g = new THREE.CylinderGeometry(0.075, 0.075, 0.7, 20, 1, true); const pole = finish(g, { uv: kit.misc.pole.uv, mat: [0.15, 0], glow: [GLOW.NIGHT, -1, 0, 0.6] });
  add(C, NEAR_MID, sk(sharedReg(kit.misc.pole)), pole, M);
  add(C, NEAR_MID, 'prop', lathe([[0, 0.5], [0.06, 0.48], [0.09, 0.42], [0.09, 0.36], [0.1, 0.35], [0, 0.35]], { seg: 18, color: [0.85, 0.85, 0.85], mat: [0.2, 1] }), M);
  add(C, NEAR_MID, 'prop', lathe([[0, -0.35], [0.1, -0.35], [0.09, -0.4], [0.05, -0.46], [0, -0.48]], { seg: 18, color: [0.85, 0.85, 0.85], mat: [0.2, 1] }), M);
  add(C, NEAR, 'prop', tube([[0, 0.2, -0.22], [0, 0.2, -0.05]], 0.015, { color: [0.8, 0.8, 0.8], mat: [0.2, 1] }), M);
  add(C, NEAR, 'prop', tube([[0, -0.2, -0.22], [0, -0.2, -0.05]], 0.015, { color: [0.8, 0.8, 0.8], mat: [0.2, 1] }), M);
  countSign(C, 'barber pole');
}
function plaque(kit, C, F, x, b) {
  const reg = C.atlas.draw(0.45 * 220, 0.3 * 220, (c, W, H) => P.paintPlaque(c, W, H, b));
  logFits(C, reg.res, b, 'plaque', 220, 'close');
  const q = quad(0.45, 0.3, { uv: reg.uv, mat: [0.25, 1] }); q.translate(x, 1.55, 0.025); add(C, NEAR, sk(reg), q, F);
  countSign(C, 'brass plaque');
}
function pennants(kit, C, F, w, r) {
  const cols = [[0.8, 0.1, 0.1], [0.95, 0.95, 0.95], [0.1, 0.25, 0.7], [0.95, 0.8, 0.1]];
  const pts = []; for (let i = 0; i <= 20; i++) { const t = i / 20; pts.push([t * w, 5.6 - Math.sin(t * Math.PI) * 0.6, 6]); }
  add(C, NEAR, 'prop', tube(pts, 0.006, { color: [0.2, 0.2, 0.2], mat: [0.5, 0.5] }), F);
  for (let i = 0; i < 40; i++) { const t = (i + 0.5) / 40, x = t * w, y = 5.6 - Math.sin(t * Math.PI) * 0.6; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([x - 0.1, y, 6, x + 0.1, y, 6, x, y - 0.3, 6.02], 3)); g.computeVertexNormals(); const f = finish(g, { color: cols[i % 4], mat: [0.8, 0] }); const f2 = f.clone(); flipFaces(f2); add(C, NEAR, 'prop', f, F); add(C, NEAR, 'prop', f2, F); }
  for (const x of [0, w]) add(C, NEAR_MID, 'prop', cyl(0.05, 0.06, 6.2, { at: [x, 3.1, 6], color: [0.6, 0.6, 0.6], mat: [0.4, 0.8] }), F);
  countSign(C, 'pennant strings');
}

// ---- THE UPPER STOREYS: office lettering on second-floor glass; a hotel's vertical sign
function dressUpper(kit, C, lot, F, W, storeys, r, seed, unitBiz) {
  const zone = lot.zone, uw = ANCHORS.upperWindows;
  const hotel = unitBiz.find(u => u.b.kind === 'hotel');
  if (hotel && storeys >= 3) verticalSign(kit, C, F, hotel.x + (r() < 0.5 ? ANCHORS.vertical.edge : hotel.w - ANCHORS.vertical.edge), Math.min(ANCHORS.ground + (storeys - 1) * ANCHORS.upper - 0.6, 16), { text: hotel.b.name.replace(/^The /, '').split(' ')[0], bg: hotel.b.scheme.bg, fg: hotel.b.scheme.fg, accent: hotel.b.scheme.accent }, hotel.b.index, r);
  // an office upstairs: a business of its own, its name in gilt on the second-floor windows
  if (r() < (zone === 'downtown-tower' ? 0.6 : 0.4)) {
    const b = kit.business(seed, zone, lot, 99, { kinds: ['law', 'insurance', 'tax', 'realty', 'travel', 'dentist', 'yoga', 'tailor', 'printing'].filter(k => KIND_BY_ID[k].zones[zone]), tag: 'upper' })
      || kit.business(seed, zone, lot, 98, { tag: 'upper2' });
    if (!b) return;
    const bay = Math.floor(r() * (lot.bays || 1)), [wx0, wx1] = uw.xs[Math.floor(r() * 2)];
    const x0 = bay * 6 + wx0, x1 = bay * 6 + wx1, y = ANCHORS.ground + uw.sill;
    const door = new THREE.Vector3(x0, 0, 0.6).applyMatrix4(F);
    kit.registry.add(b, { number: (lot.number || 100) + 1, floor: 2, door: [door.x, 0, door.z], facing: lot.yaw || 0, lot: lot.id });
    C.businesses.push(b);
    const pw = x1 - x0 - 0.1, ph = 1.0;
    const reg = C.atlas.draw(pw * 90, ph * 90, (c, Wd, H) => P.paintWindowLettering(c, Wd, H, b, { white: r() < 0.3, minCapPx: LEGIBILITY.near * 90 }));
    logFits(C, reg.res, b, 'upper-lettering', 90, 'near');
    const q = quad(pw, ph, { uv: reg.uv, mat: [0.25, 0.9], glow: [GLOW.LAMP, b.index, 0, 0.3] }); q.translate((x0 + x1) / 2, y + 1.3, uw.z + 0.02); add(C, NEAR_MID, sk(reg), q, F);
    countSign(C, 'upper-floor lettering');
  }
}
function verticalSign(kit, C, F, x, top, o, biz, r) {
  const y0 = ANCHORS.vertical.y0, h = Math.max(4, top - y0), w = 1.15, proj = ANCHORS.vertical.proj;
  const reg = C.atlas.draw(w * 50, h * 50, (c, W, H) => P.paintVertical(c, W, H, { ...o, font: 'limelight' }), { bleed: o.bg });
  logFits(C, reg.res, null, 'vertical', 50, 'main');
  const M = local(F, x, y0 + h / 2, proj / 2 + 0.25, Math.PI / 2);
  const body = box(w + 0.1, h + 0.1, 0.4, { color: col3(P.shade(o.bg, -0.3)), mat: [0.5, 0.5], r: 0.04 }); add(C, ALL, 'prop', body, M);
  const glow = [GLOW.NIGHT, biz, 0, 0.9];
  const f1 = quad(w, h, { uv: reg.uv, glow }); f1.translate(0, 0, 0.205); add(C, ALL, sk(reg), f1, M);
  const f2 = quad(w, h, { uv: reg.uv, glow, back: true }); f2.translate(0, 0, -0.205); add(C, ALL, sk(reg), f2, M);
  // chasing bulbs down both edges of both faces
  bulbsAlong(C, M, [[-w / 2 - 0.08, -h / 2, 0.22], [-w / 2 - 0.08, h / 2, 0.22]], Math.round(h / 0.22), NEAR_MID);
  bulbsAlong(C, M, [[w / 2 + 0.08, -h / 2, 0.22], [w / 2 + 0.08, h / 2, 0.22]], Math.round(h / 0.22), NEAR_MID);
  bulbsAlong(C, M, [[-w / 2 - 0.08, -h / 2, -0.22], [-w / 2 - 0.08, h / 2, -0.22]], Math.round(h / 0.22), NEAR_MID);
  bulbsAlong(C, M, [[w / 2 + 0.08, -h / 2, -0.22], [w / 2 + 0.08, h / 2, -0.22]], Math.round(h / 0.22), NEAR_MID);
  const hq = quad(w * 2.2, h * 1.1, { uv: kit.misc.glow.uv, color: col3(o.accent).map(v => v * 0.28), glow }); const hq2 = hq.clone(); hq2.rotateY(Math.PI);
  add(C, ALL, hk(sharedReg(kit.misc.glow)), hq, M); add(C, ALL, hk(sharedReg(kit.misc.glow)), hq2, M);
  // the brackets into the wall
  for (const yy of [0.15, 0.85]) add(C, NEAR, 'prop', tube([[x, y0 + h * yy, 0], [x, y0 + h * yy, 0.35]], 0.04, { color: [0.15, 0.15, 0.15], mat: [0.5, 0.8] }), F);
  countSign(C, 'vertical sign with chasing bulbs');
}
function bulbsAlong(C, M, [a, b], n, mask = NEAR_MID, o = {}) {
  for (let i = 0; i <= n; i++) {
    const t = i / Math.max(1, n), p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    const g = sphere(o.r || 0.045, { detail: 0, color: o.color || [1, 0.85, 0.55], glow: [GLOW.CHASE, -1, (i % 3) / 3, o.k || 3.2], mat: [0.2, 0] }); g.translate(...p);
    add(C, mask, 'prop', g, M);
  }
}

// ---- THE THEATRE: a marquee with changeable letters, a vertical sign, poster cases
function dressTheatre(kit, C, lot, F, w, b, r, roof) {
  const t = lot.theatre || {}, a = ANCHORS.marquee;
  const name = t.name || b.name, rows = t.rows || ['NOW PLAYING', pick(r, ['SALTWATER BLUE', 'TWELVE LANTERNS', 'TIN CAN SERENADE', "THE LIGHTHOUSE KEEPER'S DAUGHTER"]), 'TONIGHT 8 PM'];
  const mw = Math.min(w - 0.6, 11), mh = a.y1 - a.y0, proj = a.proj, cx = w / 2;
  const sch = b.scheme;
  const board = C.atlas.draw(mw * 50, mh * 0.72 * 50, (c, W, H) => P.paintMarquee(c, W, H, rows, { seed: b.seed, redFirst: true }));
  const side = C.atlas.draw(proj * 50, mh * 0.72 * 50, (c, W, H) => P.paintMarquee(c, W, H, [rows[0], 'TICKETS'], { seed: b.seed + 1 }));
  const band = C.atlas.draw(mw * 50, mh * 0.28 * 50, (c, W, H) => P.paintBand(c, W, H, name, { bg: sch.bg, fg: sch.fg, accent: sch.accent }), { bleed: sch.bg });
  logFits(C, board.res, b, 'marquee', 50, 'main'); logFits(C, band.res, b, 'marquee-band', 50, 'main');
  const M = local(F, cx, a.y0, proj);
  const glow = [GLOW.NIGHT, b.index, 0, 1.1];
  // the body: a bevelled box, the soffit lit
  const body = box(mw + 0.2, mh + 0.15, proj + 0.1, { color: col3(sch.trim), mat: [0.35, 0.7], r: 0.06 }); body.translate(0, mh / 2, -proj / 2); add(C, ALL, 'prop', body, M);
  const fb = quad(mw, mh * 0.72, { uv: board.uv, glow }); fb.translate(0, mh * 0.36 + 0.04, 0.06); add(C, ALL, sk(board), fb, M);
  const fband = quad(mw, mh * 0.26, { uv: band.uv, glow }); fband.translate(0, mh * 0.86, 0.06); add(C, ALL, sk(band), fband, M);
  for (const s of [-1, 1]) { const q = quad(proj, mh * 0.72, { uv: side.uv, glow }); q.rotateY(s * Math.PI / 2); q.translate(s * (mw / 2 + 0.111), mh * 0.36 + 0.04, -proj / 2); add(C, ALL, sk(side), q, M); }
  const soffit = quad(mw, proj, { color: [1, 0.9, 0.7], glow: [GLOW.NIGHT, b.index, 0, 0.9], mat: [0.5, 0] }); soffit.rotateX(Math.PI / 2); soffit.translate(0, -0.08, -proj / 2); add(C, ALL, 'prop', soffit, M);
  // bulbs: along the bottom edges and a grid in the soffit; a row along the top
  bulbsAlong(C, M, [[-mw / 2 - 0.1, -0.12, 0.08], [mw / 2 + 0.1, -0.12, 0.08]], Math.round(mw / 0.2));
  bulbsAlong(C, M, [[-mw / 2 - 0.1, mh + 0.12, 0.08], [mw / 2 + 0.1, mh + 0.12, 0.08]], Math.round(mw / 0.2));
  for (const s of [-1, 1]) bulbsAlong(C, M, [[s * (mw / 2 + 0.14), -0.12, 0.08], [s * (mw / 2 + 0.14), -0.12, -proj]], Math.round(proj / 0.2));
  for (let i = 0; i < 3; i++) bulbsAlong(C, M, [[-mw / 2 + 0.3, -0.14, -0.5 - i * (proj - 1) / 2], [mw / 2 - 0.3, -0.14, -0.5 - i * (proj - 1) / 2]], Math.round(mw / 0.45), NEAR, { color: [1, 0.95, 0.85], k: 2.2 });
  // tie rods to the wall
  for (const s of [-1, 1]) add(C, NEAR_MID, 'prop', tube([[s * mw * 0.4, mh + 0.05, -0.2], [s * mw * 0.4, mh + 1.9, -proj + 0.05]], 0.02, { color: [0.12, 0.12, 0.12], mat: [0.4, 0.9] }), M);
  // light on the pavement under it
  const pool = quad(mw + 2, proj + 2.5, { uv: kit.misc.pool.uv, color: [0.7, 0.55, 0.35], glow: [GLOW.NIGHT, -1, 0, 1] }); pool.rotateX(-Math.PI / 2); pool.translate(0, -a.y0 + 0.03, -proj / 2 + 0.6); add(C, ALL, hk(sharedReg(kit.misc.pool)), pool, M);
  // the doors under it: glass with the lobby behind
  addWindow(kit, C, F, cx - mw / 2 + 0.4, cx + mw / 2 - 0.4, 0.05, 2.9, { ...b, interior: 'dining' }, r, { depth: 9 });
  // poster cases either side
  const shows = ['hamilton', 'understudy', 'heist', 'beetlejuice', 'saltwater', 'lanterns', 'lighthouse', 'tincan'];
  for (const s of [-1, 1]) {
    const px = cx + s * (mw / 2 + 0.2) + (s < 0 ? -0.35 : 0.35); if (px < 0.4 || px > w - 0.4) continue;
    const ad = kit.ad[pick(r, shows)].port;
    const q = quad(0.6, 0.9, { uv: ad.uv, glow: [GLOW.NIGHT, -1, 0, 0.7] }); q.translate(px, 1.5, 0.07); add(C, ALL, sk(sharedReg(ad)), q, F);
    const fr = box(0.72, 1.02, 0.08, { color: [0.6, 0.48, 0.22], mat: [0.3, 1], r: 0.015 }); fr.translate(px, 1.5, 0.03); add(C, NEAR_MID, 'prop', fr, F);
  }
  verticalSign(kit, C, F, w - 0.7, Math.min(roof - 0.5, 15), { text: t.vertical || name.replace(/^The /, '').split(' ')[0], bg: sch.bg, fg: '#fff4d0', accent: sch.accent }, b.index, r);
  countSign(C, 'theatre marquee with changeable letters');
}

// ---- A FILLING STATION: a canopy with its band, pumps, lights; its price sign by the road
function dressGas(kit, C, lot, F, w, b, r) {
  const cw = Math.min(w, 14), cd = 9, ch = 4.8, cz = 7;
  const band = C.atlas.draw(cw * 40, 0.8 * 40, (c, W, H) => P.paintFascia(c, W, H, { ...b, tagline: null }, { variant: 'band', minCapPx: LEGIBILITY.main * 40 }), { bleed: b.scheme.bg });
  logFits(C, band.res, b, 'canopy', 40, 'main');
  const M = local(F, w / 2, ch, cz);
  const slab = box(cw, 0.8, cd, { color: [0.93, 0.93, 0.92], mat: [0.4, 0.3], r: 0.06 }); add(C, ALL, 'prop', slab, M);
  for (const [s, ry] of [[1, 0], [-1, Math.PI]]) { const q = quad(cw - 0.1, 0.72, { uv: band.uv, glow: [GLOW.NIGHT, b.index, 0, 1.2] }); q.rotateY(ry); q.translate(0, 0, s * (cd / 2 + 0.012)); add(C, ALL, sk(band), q, M); }
  const under = quad(cw - 0.4, cd - 0.4, { color: [1, 0.98, 0.92], glow: [GLOW.NIGHT, -1, 0, 0.6] }); under.rotateX(Math.PI / 2); under.translate(0, -0.41, 0); add(C, ALL, 'prop', under, M);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(C, ALL, 'prop', box(0.4, ch, 0.4, { color: [0.9, 0.9, 0.88], mat: [0.5, 0.2], r: 0.05, at: [sx * cw * 0.3, -ch / 2, sz * cd * 0.25] }), M);
  for (const sx of [-1, 1]) { const p = box(0.7, 1.7, 0.45, { color: col3(b.scheme.bg), mat: [0.4, 0.3], r: 0.06 }); p.translate(sx * cw * 0.3, -ch + 0.85, 0); add(C, NEAR_MID, 'prop', p, M); const scr = quad(0.4, 0.25, { color: [0.2, 0.5, 0.9], glow: [GLOW.NIGHT, -1, 0, 1.5] }); scr.translate(sx * cw * 0.3, -ch + 1.3, 0.23); add(C, NEAR, 'prop', scr, M); const is = box(1.2, 0.2, 3, { color: [0.6, 0.6, 0.58], mat: [0.8, 0] }); is.translate(sx * cw * 0.3, -ch + 0.1, 0); add(C, NEAR_MID, 'prop', is, M); }
  const pool = quad(cw + 4, cd + 4, { uv: kit.misc.pool.uv, color: [0.55, 0.6, 0.65], glow: [GLOW.NIGHT, -1, 0, 1] }); pool.rotateX(-Math.PI / 2); pool.translate(0, -ch + 0.03, 0); add(C, ALL, hk(sharedReg(kit.misc.pool)), pool, M);
  // the shop behind
  dressShopfront(kit, C, { ...lot, frames: true }, F, w, b, r, { storeys: 1 });
  // the price sign
  const rs = lot.roadside || { x: 0, z: 0 };
  const pr = ['3.' + (39 + (b.seed % 50)) + '⁹', '3.' + (69 + (b.seed % 25)) + '⁹', '4.' + (19 + (b.seed % 60)) + '⁹'];
  const reg = C.atlas.draw(2.8 * 60, 3.6 * 60, (c, W, H) => P.paintPrices(c, W, H, b, pr), { bleed: b.scheme.bg });
  logFits(C, reg.res, b, 'price sign', 60, 'main');
  const R = lot.roadside ? frameMatrix(rs.x, 0, rs.z, rs.yaw || lot.yaw || 0) : local(F, w * 0.9, 0, 14);
  const cab = box(3.0, 3.8, 0.4, { color: [0.2, 0.2, 0.2], mat: [0.4, 0.6], r: 0.05, at: [0, 4.6, 0] }); add(C, ALL, 'prop', cab, R);
  for (const s of [1, -1]) { const q = quad(2.8, 3.6, { uv: reg.uv, glow: [GLOW.NIGHT, b.index, 0, 1.3], back: s < 0 }); q.translate(0, 4.6, s * 0.205); add(C, ALL, sk(reg), q, R); }
  add(C, ALL, 'prop', box(0.5, 2.8, 0.4, { color: [0.55, 0.55, 0.52], mat: [0.8, 0], r: 0.04, at: [0, 1.4, 0] }), R);
  countSign(C, 'filling-station canopy'); countSign(C, 'price sign');
}

// ---- ROOFS
function dressRoofBillboard(kit, C, lot, F, W, roof, r) {
  const bw = Math.min(W - 1, 14.6), bh = bw / 3.43, set = ANCHORS.roof.setback, base = roof + 1.8;
  const ad = kit.ad[pick(r, Object.keys(kit.ad))].land;
  const M = local(F, W / 2, base, -set);
  board(kit, C, M, bw, bh, ad, r, { lights: true });
  // the steel: posts, braces, a catwalk with a rail
  for (let i = 0; i <= 3; i++) { const x = -bw / 2 + bw * i / 3; add(C, ALL, 'prop', box(0.18, base - roof + bh, 0.18, { color: [0.3, 0.32, 0.33], mat: [0.6, 0.8], at: [x, (roof - base + bh) / 2, -0.6] }), M); add(C, NEAR_MID, 'prop', tube([[x, roof - base, -2.2], [x, bh * 0.6, -0.6]], 0.05, { color: [0.3, 0.32, 0.33], mat: [0.6, 0.8] }), M); }
  for (let i = 0; i < 3; i++) { const x0 = -bw / 2 + bw * i / 3, x1 = x0 + bw / 3; add(C, NEAR, 'prop', tube([[x0, 0, -0.5], [x1, bh * 0.9, -0.5]], 0.03, { color: [0.3, 0.32, 0.33], mat: [0.6, 0.8] }), M); add(C, NEAR, 'prop', tube([[x1, 0, -0.5], [x0, bh * 0.9, -0.5]], 0.03, { color: [0.3, 0.32, 0.33], mat: [0.6, 0.8] }), M); }
  add(C, NEAR_MID, 'prop', box(bw, 0.08, 0.9, { color: [0.35, 0.36, 0.36], mat: [0.7, 0.6], at: [0, -0.15, 0.45] }), M);
  add(C, NEAR, 'prop', tube([[-bw / 2, 0.85, 0.88], [bw / 2, 0.85, 0.88]], 0.025, { color: [0.35, 0.36, 0.36], mat: [0.6, 0.8] }), M);
  for (let i = 0; i <= 6; i++) add(C, NEAR, 'prop', tube([[-bw / 2 + bw * i / 6, -0.1, 0.88], [-bw / 2 + bw * i / 6, 0.85, 0.88]], 0.02, { color: [0.35, 0.36, 0.36], mat: [0.6, 0.8] }), M);
  countSign(C, 'rooftop billboard');
}
// A board with its frame (and floodlights on arms): M at the board's bottom middle, facing +z.
function board(kit, C, M, bw, bh, reg, r, o = {}) {
  const glow = o.screen ? [GLOW.SCREEN, -1, r() * 0.5, 0.8] : [GLOW.NIGHT, -1, 0, o.lights ? 0.55 : 0.4];
  const q = quad(bw, bh, { uv: reg.uv, uvAlt: o.alt ? o.alt.uv : undefined, glow, mat: o.screen ? [0.3, 0] : [0.85, 0] }); q.translate(0, bh / 2, 0.03); add(C, ALL, sk(sharedReg(reg)), q, M);
  const fc = o.screen ? [0.05, 0.05, 0.06] : [0.92, 0.92, 0.9];
  for (const [x, y, ww, hh] of [[0, -0.07, bw + 0.3, 0.14], [0, bh + 0.07, bw + 0.3, 0.14], [-bw / 2 - 0.08, bh / 2, 0.16, bh], [bw / 2 + 0.08, bh / 2, 0.16, bh]]) add(C, o.screen ? ALL : NEAR_MID, 'prop', box(ww, hh, 0.22, { color: fc, mat: [0.5, 0.4], r: 0.03, at: [x, y, -0.05] }), M);
  add(C, ALL, 'prop', box(bw + 0.2, bh + 0.2, 0.08, { color: [0.2, 0.21, 0.22], mat: [0.7, 0.5], at: [0, bh / 2, -0.12] }), M);
  if (o.lights) {
    const n = Math.max(2, Math.round(bw / 3.6));
    for (let i = 0; i < n; i++) {
      const x = -bw / 2 + bw * (i + 0.5) / n;
      add(C, NEAR, 'prop', tube([[x, -0.1, 0.05], [x, -0.25, 0.9], [x, -0.2, 1.5]], 0.025, { smooth: true, color: [0.25, 0.25, 0.25], mat: [0.5, 0.8] }), M);
      const hd = box(0.45, 0.18, 0.3, { color: [0.25, 0.25, 0.27], mat: [0.4, 0.8], r: 0.03 }); hd.rotateX(0.9); hd.translate(x, -0.15, 1.55); add(C, NEAR_MID, 'prop', hd, M);
      const lens = quad(0.38, 0.22, { color: [1, 0.95, 0.85], glow: [GLOW.NIGHT, -1, 0, 3] }); lens.rotateX(-Math.PI / 2 + 0.9); lens.translate(x, -0.05, 1.45); add(C, NEAR_MID, 'prop', lens, M);
    }
    const wash = quad(bw * 1.05, bh * 1.2, { uv: kit.misc.glow.uv, color: [0.35, 0.32, 0.26], glow: [GLOW.NIGHT, -1, 0, 0.6] }); wash.translate(0, bh * 0.45, 0.06); add(C, ALL, hk(sharedReg(kit.misc.glow)), wash, M);
  }
}
function dressRoofSign(kit, C, lot, F, W, roof, b, r) {
  const sw = Math.min(W - 1.5, Math.max(6, b.name.length * 0.9)), sh = 1.7, base = roof + 0.9, set = ANCHORS.roof.setback;
  const reg = C.atlas.draw(sw * 48, sh * 48, (c, Wd, H) => P.paintFascia(c, Wd, H, b, { variant: 'channel', minCapPx: LEGIBILITY.main * 48, letter: P.lum(b.scheme.fg) > 0.6 ? b.scheme.fg : b.scheme.accent }));
  logFits(C, reg.res, b, 'rooftop sign', 48, 'main');
  const M = local(F, W / 2, base, -set);
  for (const [dz, k] of [[0, 1], [-0.06, 0.4], [-0.12, 0.3]]) { const q = quad(sw, sh, { uv: reg.uv, color: [k, k, k], glow: k === 1 ? [GLOW.NIGHT, b.index, 0, 1.8] : [0, -1, 0, 0] }); q.translate(0, sh / 2, 0.15 + dz); add(C, ALL, sk(reg), q, M); }
  // the lattice frame behind the letters
  const n = Math.max(3, Math.round(sw / 1.5));
  for (let i = 0; i <= n; i++) { const x = -sw / 2 + sw * i / n; add(C, NEAR_MID, 'prop', box(0.08, sh + base - roof, 0.08, { color: [0.22, 0.22, 0.22], mat: [0.6, 0.8], at: [x, (sh - (base - roof)) / 2, -0.1] }), M); if (i < n) { const x1 = x + sw / n; add(C, NEAR, 'prop', tube([[x, 0, -0.1], [x1, sh, -0.1]], 0.025, { color: [0.22, 0.22, 0.22], mat: [0.6, 0.8] }), M); add(C, NEAR, 'prop', tube([[x1, 0, -0.1], [x, sh, -0.1]], 0.025, { color: [0.22, 0.22, 0.22], mat: [0.6, 0.8] }), M); } }
  for (const y of [0, sh]) add(C, NEAR_MID, 'prop', box(sw, 0.07, 0.07, { color: [0.22, 0.22, 0.22], mat: [0.6, 0.8], at: [0, y, -0.1] }), M);
  const hq = quad(sw * 1.1, sh * 1.7, { uv: kit.misc.glow.uv, color: col3(b.scheme.neon).map(v => v * 0.18), glow: [GLOW.NIGHT, b.index, 0, 0.6] }); hq.translate(0, sh / 2, 0.3); add(C, ALL, hk(sharedReg(kit.misc.glow)), hq, M);
  countSign(C, 'rooftop sign frame');
}
// ---- A BLANK SIDE WALL: a ghost sign, a painted wall advert or a wall billboard
function dressWall(kit, C, lot, F, W, roof, r, b) {
  const wall = lot.wall, depth = lot.depth || 20;
  const side = wall.side === 'right' ? 1 : 0;
  // the wall's own frame: x along the wall from the front corner back, facing out sideways
  const Fw = new THREE.Matrix4().multiplyMatrices(F, side ? new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(W, 0, 0) : new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(0, 0, -depth));
  const kind = wall.kind || pick(r, ['ghost', 'ghost', 'billboard']);
  if (kind === 'ghost') {
    const gw = Math.min(depth - 3, 14), gh = Math.min(roof - 6, gw * 0.55);
    if (gh < 2) return;
    const ghostAds = [
      { lines: ['Moretti Bros. Furniture', 'EST. 1921 · BEDS · PARLOR SETS'], bg: '#e8dcc0', fg: '#7a2a1e', fg2: '#2a3a5a' },
      { lines: ['Sunmeadow Flour', 'THE BAKER\'S CHOICE'], bg: '#1d3a5a', fg: '#f0e4c4', fg2: '#e0b24a' },
      { lines: ['Coral Pop 5¢', 'DRINK IT ICE COLD'], bg: '#9a2a22', fg: '#f6ecd4', fg2: '#f6ecd4' },
      { lines: ['Hargrove Hotel', 'ROOMS $2 · BATHS'], bg: '#2a2a2a', fg: '#e8e0c8', fg2: '#c9a24a' },
      { lines: ['Tamarind Tobacco Warehouse', 'WHOLESALE · RETAIL'], bg: '#e0d2a8', fg: '#2a4a2a', fg2: '#7a2a1e' },
      { lines: ['Pelican Ice & Coal', 'DELIVERED DAILY'], bg: '#3a5a3a', fg: '#f2ead2', fg2: '#f2ead2' },
    ];
    const g = pick(r, ghostAds);
    const reg = C.atlas.draw(gw * 22, gh * 22, (c, Wd, H) => P.paintGhost(c, Wd, H, { ...g, seed: (r() * 1e9) | 0 }));
    logFits(C, reg.res, null, 'ghost sign', 22, 'main');
    const q = quad(gw, gh, { uv: reg.uv, mat: [0.95, 0] }); q.translate(depth * 0.45, roof - gh / 2 - 1.2, 0.012);
    add(C, ALL, `paint:chunk:${reg.page}`, q, Fw);
    countSign(C, 'ghost sign on brick');
  } else {
    const bw = Math.min(depth - 3, 12.2), bh = bw / 3.43;
    const ad = kit.ad[pick(r, Object.keys(kit.ad))].land;
    board(kit, C, local(Fw, depth * 0.45, roof - bh - 2, 0.3), bw, bh, ad, r, { lights: true });
    countSign(C, 'wall billboard');
  }
}

// ---- THE SQUARE: big screens cycling adverts, a ticker band, a wall board over the ground storey
function dressSquareFront(kit, C, lot, F, W, roof, r) {
  const g = ANCHORS.ground;
  // the ticker just over the ground storey
  const tk = kit.misc.ticker;
  const tq = quad(W - 0.6, 0.75, { uv: [tk.uv[0], tk.uv[1], tk.uv[0] + (tk.uv[2] - tk.uv[0]) * Math.min(1, (W - 0.6) / 30), tk.uv[3]], uvAlt: [tk.uv[0], tk.uv[2], 0, 0], uvAltRaw: true, glow: [GLOW.TICKER, -1, 0, 1.4], mat: [0.3, 0] });
  tq.translate(W / 2, g + 0.6, 0.35); add(C, ALL, sk(sharedReg(tk)), tq, F);
  add(C, ALL, 'prop', box(W - 0.4, 0.95, 0.5, { color: [0.06, 0.06, 0.07], mat: [0.4, 0.5], r: 0.04, at: [W / 2, g + 0.6, 0.08] }), F);
  countSign(C, 'news ticker');
  // a big screen (two adverts in turn) and a board above it
  const ids = Object.keys(kit.screens);
  const sw = Math.min(W - 1.5, 14), sh = sw / 2, sy = g + 1.6;
  if (sy + sh < roof - 0.5) {
    const a1 = kit.screens[pick(r, ids)]; let a2 = kit.screens[pick(r, ids)];
    if (a2.page !== a1.page || a2 === a1) a2 = Object.values(kit.screens).find(x => x.page === a1.page && x !== a1) || a1;
    board(kit, C, local(F, W / 2, sy, 0.35), sw, sh, a1, r, { screen: true, alt: a2 });
    const glow = quad(sw * 1.3, sh * 1.3, { uv: kit.misc.glow.uv, color: [0.25, 0.25, 0.3], glow: [GLOW.SCREEN, -1, 0, 0.8] }); glow.translate(W / 2, sy + sh / 2, 0.5); add(C, ALL, hk(sharedReg(kit.misc.glow)), glow, F);
    countSign(C, 'LED screen (two adverts in turn)');
    const by = sy + sh + 1.2, bw2 = Math.min(W - 2, 12), bh2 = bw2 / 3.43;
    if (by + bh2 < roof - 0.3) { board(kit, C, local(F, W / 2, by, 0.3), bw2, bh2, kit.ad[pick(r, Object.keys(kit.ad))].land, r, { lights: true }); countSign(C, 'illuminated wall board'); }
  }
}

// ---- THE STRIP MALL'S PYLON and THE ROADSIDE SIGNS
function dressPylon(kit, C, lot, tenants, r) {
  const p = lot.mall.pylon, list = tenants.slice(0, 6), plaza = lot.mall.name || 'Sabal Plaza';
  const pw = 3.4, ph = 2.2 + list.length * 1.1, base = 2.4;
  const reg = C.atlas.draw(pw * 60, ph * 60, (c, W, H) => P.paintPylon(c, W, H, plaza, list, { bg: '#1d3a5a', fg: '#f4efe0', font: 'righteous' }), { bleed: '#1d3a5a' });
  logFits(C, reg.res, null, 'pylon', 60, 'main');
  const M = frameMatrix(p.x, 0, p.z, p.yaw || 0);
  const cab = box(pw + 0.2, ph + 0.2, 0.55, { color: [0.85, 0.82, 0.76], mat: [0.7, 0.1], r: 0.06, at: [0, base + ph / 2, 0] }); add(C, ALL, 'prop', cab, M);
  for (const s of [1, -1]) { const q = quad(pw, ph, { uv: reg.uv, glow: [GLOW.NIGHT, -1, 0, 1.2], back: s < 0 }); q.translate(0, base + ph / 2, s * 0.28); add(C, ALL, sk(reg), q, M); }
  // a crown with a curve, a stone base
  const crown = new THREE.Shape(); crown.moveTo(-pw / 2 - 0.2, 0); crown.lineTo(pw / 2 + 0.2, 0); crown.lineTo(pw / 2 + 0.2, 0.3); crown.quadraticCurveTo(0, 1.3, -pw / 2 - 0.2, 0.3); crown.lineTo(-pw / 2 - 0.2, 0);
  const cg = extrude(crown, 0.6, { color: [0.75, 0.25, 0.18], mat: [0.6, 0.1], bevel: 0.03 }); cg.translate(0, base + ph + 0.1, 0); add(C, ALL, 'prop', cg, M);
  add(C, ALL, 'prop', box(pw * 0.7, base, 0.7, { color: [0.62, 0.58, 0.5], mat: [0.9, 0], r: 0.04, at: [0, base / 2, 0] }), M);
  add(C, NEAR, 'prop', box(pw * 1.1, 0.35, 1.2, { color: [0.4, 0.38, 0.33], mat: [0.9, 0], r: 0.04, at: [0, 0.17, 0] }), M);
  countSign(C, 'strip-mall pylon');
}
function dressRoadside(kit, C, lot, b, r) {
  const p = lot.roadside, kind = b.kind;
  const shape = kind === 'motel' ? pick(r, ['boomerang', 'arrow', 'starburst']) : kind === 'diner' || kind === 'burgers' || kind === 'donuts' ? pick(r, ['circle', 'arrow', 'starburst']) : pick(r, ['shield', 'arrow', 'circle']);
  const sw = shape === 'circle' || shape === 'starburst' ? 4.4 : 5.2, sh = shape === 'circle' || shape === 'starburst' ? 4.4 : 3.0, base = kind === 'motel' ? 4.2 : 3.4;
  const reg = C.atlas.draw(sw * 50, sh * 50, (c, W, H) => P.paintRoadside(c, W, H, b, { shape, minCapPx: LEGIBILITY.main * 50 }));
  const hreg = C.atlas.draw(sw * 25, sh * 25, (c, W, H) => P.paintRoadside(c, W, H, b, { shape, halo: true }));
  logFits(C, reg.res, b, 'roadside', 50, 'main');
  const M = frameMatrix(p.x, 0, p.z, p.yaw ?? lot.yaw ?? 0);
  for (const s of [1, -1]) { const q = quad(sw, sh, { uv: reg.uv, glow: [GLOW.NEON, b.index, 0, 0.9], back: s < 0 }); q.translate(0, base + sh / 2, s * 0.012); add(C, ALL, sk(reg), q, M); }
  const hq = quad(sw * 1.1, sh * 1.1, { uv: hreg.uv, glow: [GLOW.NEON, b.index, 0, 1] }); hq.translate(0, base + sh / 2, 0.05); const hq2 = hq.clone(); hq2.rotateY(Math.PI);
  add(C, ALL, hk(hreg), hq, M); add(C, ALL, hk(hreg), hq2, M);
  for (const x of [-sw * 0.22, sw * 0.22]) add(C, ALL, 'prop', cyl(0.09, 0.11, base + sh * 0.6, { at: [x, (base + sh * 0.6) / 2, -0.12], color: [0.85, 0.85, 0.82], mat: [0.4, 0.7], seg: 14 }), M);
  // chasing bulbs along the bottom
  bulbsAlong(C, M, [[-sw * 0.42, base + 0.12, 0.1], [sw * 0.42, base + 0.12, 0.1]], Math.round(sw / 0.25), NEAR_MID);
  bulbsAlong(C, M, [[-sw * 0.42, base + 0.12, -0.1], [sw * 0.42, base + 0.12, -0.1]], Math.round(sw / 0.25), NEAR_MID);
  // the motel's VACANCY box, the diner's OPEN 24 HRS
  const sub = kind === 'motel' ? ['VACANCY'] : (b.hoursLines[0] === 'Open 24 hours' ? ['OPEN 24 HRS'] : [b.label.toUpperCase()]);
  const vreg = C.atlas.draw(2.4 * 60, 0.7 * 60, (c, W, H) => P.paintNeon(c, W, H, b, { lines: sub, font: 'monoton', col: kind === 'motel' ? '#ff3b30' : b.scheme.neon, backing: true }), { bleed: '#121214' });
  const vh = C.atlas.draw(2.4 * 30, 0.7 * 30, (c, W, H) => P.paintNeon(c, W, H, b, { lines: sub, font: 'monoton', col: kind === 'motel' ? '#ff3b30' : b.scheme.neon, halo: true }));
  logFits(C, vreg.res, b, 'roadside-sub', 60, 'main');
  for (const s of [1, -1]) { const q = quad(2.4, 0.7, { uv: vreg.uv, glow: [GLOW.NEON, b.index, 0, 2.2], back: s < 0 }); q.translate(0, base - 0.6, s * 0.06); add(C, ALL, sk(vreg), q, M); const h = quad(2.9, 1.1, { uv: vh.uv, glow: [GLOW.NEON, b.index, 0, 1], back: s < 0 }); h.translate(0, base - 0.6, s * 0.12); add(C, ALL, hk(vh), h, M); }
  add(C, NEAR_MID, 'prop', box(2.5, 0.8, 0.1, { color: [0.1, 0.1, 0.1], mat: [0.5, 0.5], at: [0, base - 0.6, 0] }), M);
  countSign(C, 'roadside sign: ' + shape);
}

// ---- STREET FURNITURE WITH POSTERS: bus shelters, poster columns
function dressFurnitureItem(kit, C, it, seed) {
  const r = rng(seedOf(seed, it.id || `${it.x},${it.z}`, it.type));
  const M = frameMatrix(it.x, it.y || 0, it.z, it.yaw || 0);
  const ads = Object.keys(kit.ad);
  if (it.type === 'shelter') {
    const L = 4.2, Dd = 1.5, H = 2.5, steel = [0.16, 0.17, 0.18];
    for (const x of [-L / 2, L / 2]) for (const z of [-Dd / 2]) add(C, ALL, 'prop', box(0.08, H, 0.08, { color: steel, mat: [0.4, 0.8], at: [x, H / 2, z] }), M);
    add(C, ALL, 'prop', box(0.08, H, 0.08, { color: steel, mat: [0.4, 0.8], at: [L / 2, H / 2, Dd / 2] }), M);
    const roofS = new THREE.Shape(); roofS.moveTo(-Dd / 2 - 0.2, 0); roofS.quadraticCurveTo(0, 0.35, Dd / 2 + 0.2, 0); roofS.lineTo(Dd / 2 + 0.2, 0.06); roofS.quadraticCurveTo(0, 0.41, -Dd / 2 - 0.2, 0.06); roofS.lineTo(-Dd / 2 - 0.2, 0);
    const rg = extrude(roofS, L + 0.3, { color: [0.75, 0.78, 0.8], mat: [0.3, 0.6], bevel: 0.01 }); rg.rotateY(Math.PI / 2); rg.translate(0, H, 0); add(C, ALL, 'prop', rg, M);
    const gl = box(L, H - 0.3, 0.02, { color: [0.75, 0.85, 0.88], mat: [0.05, 0] }); gl.translate(0, H / 2 + 0.05, -Dd / 2); add(C, NEAR_MID, 'glass', gl, M);
    // the lightbox at the end: a poster each side
    const ad = kit.ad[pick(r, ads)].port;
    add(C, ALL, 'prop', box(0.16, 1.9, 1.3, { color: steel, mat: [0.4, 0.8], r: 0.02, at: [L / 2 + 0.06, 1.25, 0] }), M);
    for (const s of [1, -1]) { const q = quad(1.18, 1.77, { uv: ad.uv, glow: [GLOW.NIGHT, -1, 0, 1.1], back: s < 0 }); q.rotateY(Math.PI / 2); q.translate(L / 2 + 0.06 + s * 0.085, 1.25, 0); add(C, ALL, sk(sharedReg(ad)), q, M); }
    add(C, NEAR, 'prop', box(2.4, 0.06, 0.4, { color: [0.6, 0.45, 0.3], mat: [0.7, 0], r: 0.02, at: [-0.4, 0.46, -Dd / 2 + 0.3] }), M);
    for (const x of [-1.4, 0.6]) add(C, NEAR, 'prop', box(0.05, 0.45, 0.35, { color: steel, mat: [0.4, 0.8], at: [x, 0.23, -Dd / 2 + 0.3] }), M);
    // the route sign on its own post
    const rr2 = C.atlas.draw(0.6 * 100, 0.9 * 100, (c, W, Hh) => { c.fillStyle = '#00897b'; c.fillRect(0, 0, W, Hh); const f = P.fitLine(c, 'BAY LINE', 'bebas', W * 0.86, Hh * 0.2); P.drawLine(c, f, W / 2, Hh * 0.15, 'plain', { fg: '#fff' }); c.fillStyle = '#fff'; c.fillRect(W * 0.08, Hh * 0.3, W * 0.84, Hh * 0.62); const routes = ['4', '11', '18', 'X2'].slice(0, 2 + (seed & 1) + 1); routes.forEach((t, i) => { const g = P.fitLine(c, t, 'archivo', W * 0.3, Hh * 0.16); c.fillStyle = '#00897b'; c.fillRect(W * 0.14, Hh * (0.34 + i * 0.15), W * 0.32, Hh * 0.13); P.drawLine(c, g, W * 0.3, Hh * (0.405 + i * 0.15), 'plain', { fg: '#fff' }); const h2 = P.fitLine(c, ['DOWNTOWN', 'BEACHES', 'RIVERTON', 'AIRPORT'][i], 'oswald', W * 0.4, Hh * 0.07); P.drawLine(c, h2, W * 0.7, Hh * (0.405 + i * 0.15), 'plain', { fg: '#1a1a1a' }); }); return { fits: [{ text: 'BAY LINE', capPx: f.cap }] }; });
    logFits(C, rr2.res, null, 'bus stop sign', 100, 'near');
    add(C, ALL, 'prop', cyl(0.035, 0.035, 3, { at: [-L / 2 - 0.6, 1.5, Dd / 2], color: [0.5, 0.5, 0.5], mat: [0.4, 0.8] }), M);
    for (const s of [1, -1]) { const q = quad(0.6, 0.9, { uv: rr2.uv, back: s < 0 }); q.translate(-L / 2 - 0.6, 2.45, Dd / 2 + s * 0.04); add(C, ALL, sk(rr2), q, M); }
    countSign(C, 'bus shelter with poster lightbox');
  } else if (it.type === 'column') {
    const Rr = 0.55, H = 3.0;
    const three = [pick(r, ads), pick(r, ads), pick(r, ads)];
    const reg = C.atlas.draw(3 * 120, 180, (c, W, Hh) => { const res = { fits: [] }; three.forEach((id, i) => { c.save(); c.translate(i * W / 3, 0); const ad = ADVERTS.find(a => a.id === id); const f = P.paintAdvert(c, W / 3, Hh, ad, {}); c.restore(); res.fits.push(...f.fits); }); return res; });
    const g = new THREE.CylinderGeometry(Rr, Rr, 1.9, 36, 1, true); g.translate(0, 1.45, 0);
    add(C, ALL, sk(reg), finish(g, { uv: reg.uv, glow: [GLOW.NIGHT, -1, 0, 0.5], mat: [0.85, 0] }), M);
    add(C, ALL, 'prop', lathe([[0.0, 0], [0.68, 0], [0.68, 0.12], [0.6, 0.18], [0.58, 0.5], [0.565, 0.5], [0.0, 0.5]], { seg: 36, color: [0.12, 0.3, 0.2], mat: [0.4, 0.6] }), M);
    add(C, ALL, 'prop', lathe([[0.0, H - 0.6], [0.58, H - 0.6], [0.7, H - 0.5], [0.72, H - 0.42], [0.6, H - 0.38], [0.5, H - 0.2], [0.3, H - 0.05], [0.1, H + 0.05], [0.06, H + 0.35], [0.0, H + 0.42]], { seg: 36, color: [0.12, 0.3, 0.2], mat: [0.4, 0.6] }), M);
    countSign(C, 'poster column');
  }
}

// ================================================================= THE CHECKS (CITY_SIGNS.check() in city-signs.html adds the scene's)
export function runGeneratorChecks(kit, o = {}) {
  const rows = [], N = o.n || 2000;
  const map = kit.map;
  const districts = map ? map.districts.filter(d => !NO_BUSINESS_ZONES.includes(d.zone)) : Object.values(ZONE_CODES).map(z => ({ id: z, name: z, zone: z }));
  const sets = new Map(), all = [];
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const ctx = cv.getContext('2d');
  for (let i = 0; i < N; i++) {
    const d = districts[i % districts.length];
    if (!sets.has(d.id)) sets.set(d.id, { names: new Set(), last: null });
    const s = sets.get(d.id);
    const b = makeBusiness(seedOf('check', i), d.zone, {}, { names: s.names, avoid: s.last ? [s.last] : [], places: [d.name] });
    if (!b) continue; s.last = b.kind; b.districtId = d.id; all.push(b);
  }
  // 1. no duplicate names within a district (looked for again from scratch)
  const seen = new Map(); let dup = 0; const dupList = [];
  for (const b of all) { const k = b.districtId + '|' + normName(b.name); if (seen.has(k)) { dup++; dupList.push(b.name); } else seen.set(k, 1); }
  rows.push({ check: `no duplicate names within a district (${all.length} businesses, ${districts.length} districts)`, pass: dup === 0, detail: dup ? dupList.slice(0, 5).join(', ') : `${seen.size} names` });
  // 2. banned words and names
  const texts = [];
  for (const b of all) texts.push(b.name, b.tagline || '', ...b.decals, b.label);
  for (const a of ADVERTS) texts.push(a.title, a.sub, a.line);
  for (const k of KINDS) texts.push(...k.nouns, ...(k.puns || []), ...(k.decals || []));
  const hits = []; for (const t of texts) { if (!t) continue; const h = bannedHit(t); if (h) hits.push(`${t} (${h})`); }
  rows.push({ check: `every name, tagline, decal and advert passes the banned list (${texts.filter(Boolean).length} texts; ${Object.values(kit.banned).filter(Array.isArray).reduce((s, a) => s + a.length, 0)} banned entries)`, pass: hits.length === 0, detail: hits.slice(0, 5).join('; ') || 'none hit' });
  // 3. names fit their signs: a 6 m fascia, a 12 m fascia, the awning's slope, a blade, a pylon cabinet — none clipped, none below the rule
  const boxes = [['fascia 6 m', 5.7 * D, 0.9 * D * 0.55, LEGIBILITY.main * D], ['fascia 12 m', 11.7 * D, 0.9 * D * 0.55, LEGIBILITY.main * D], ['pylon cabinet', 3.4 * 0.88 * 60, 1.1 * 0.66 * 60, LEGIBILITY.main * 60], ['rooftop frame', 8 * 48 * 0.96, 1.7 * 48 * 0.9, LEGIBILITY.main * 48]];
  let worst = { cap: 1e9 }, fail = 0, clipped = 0;
  for (const b of all) for (const [label, W, H, min] of boxes) {
    const st = STYLES[b.style];
    const f = P.fitName(ctx, b, st.font, W, H, { upper: st.upper, track: st.track, minCapPx: min, oneLine: false });
    const lineW = Math.max(...f.lines.map(l => l.w)), totH = f.lines.length * f.lh;
    if (lineW > W + 0.5 || f.lines.reduce((s, l) => s + l.asc + l.desc, 0) > totH + 0.5) clipped++;
    if (f.cap < min * 0.995) { fail++; if (f.cap / min < worst.cap) worst = { cap: f.cap / min, name: b.name, label }; }
  }
  rows.push({ check: `no name overflows or clips its sign (${all.length} × ${boxes.length} boards)`, pass: clipped === 0, detail: `${clipped} clipped` });
  rows.push({ check: `every name meets the legibility rule on those boards (capital ≥ ${(LEGIBILITY.main * 100).toFixed(1)} cm: ${LEGIBILITY.screenPx} px from ${LEGIBILITY.distMain} m)`, pass: fail === 0, detail: fail ? `${fail} short; worst ${worst.name} on ${worst.label} (${(worst.cap * 100).toFixed(0)}% of the rule)` : 'all' });
  // 4. the zone mix
  let wrongZone = 0, houses = 0;
  for (const b of all) if (!(KIND_BY_ID[b.kind].zones[b.zone] > 0)) wrongZone++;
  for (const z of NO_BUSINESS_ZONES) if (makeBusiness(1, z, {}, {})) houses++;
  const td = all.filter(b => b.zone === 'theatre-district'), tdCore = td.filter(b => THEATRE_DISTRICT_KINDS_CORE.includes(b.kind)).length;
  const strip = all.filter(b => b.zone === 'fl-commercial-strip'), stripAuto = strip.filter(b => ['auto', 'lodging'].includes(b.cat) || ['dealer', 'gas', 'motel'].includes(b.kind)).length;
  const beach = all.filter(b => b.zone === 'fl-resort' || b.zone === 'fl-waterfront'), beachy = beach.filter(b => KIND_BY_ID[b.kind].theme === 'coastal').length;
  const neigh = []; for (const [, s] of sets) {} // (neighbours are checked on the dressed streets below)
  rows.push({ check: 'zone mix: every kind belongs to its zone; nothing in suburb-house, parks or water', pass: wrongZone === 0 && houses === 0, detail: `${wrongZone} out of zone, ${houses} in no-business zones` });
  rows.push({ check: 'zone mix: the theatre district is mostly restaurants, bars, tickets, souvenirs, hotels (≥ 75%)', pass: td.length > 0 && tdCore / td.length >= 0.75, detail: `${tdCore} / ${td.length} = ${(100 * tdCore / Math.max(1, td.length)).toFixed(0)}%` });
  rows.push({ check: 'zone mix: the commercial strips have dealers, filling stations and motels (≥ 10%); the beaches are coastal (≥ 70%)', pass: strip.length && stripAuto / strip.length >= 0.1 && beach.length && beachy / beach.length >= 0.7, detail: `strip ${stripAuto}/${strip.length}; beach ${beachy}/${beach.length}` });
  let adjacent = 0, adjTotal = 0;
  for (const [, s] of sets) {}
  { const perD = new Map(); for (const b of all) { if (!perD.has(b.districtId)) perD.set(b.districtId, []); perD.get(b.districtId).push(b); } for (const [, l] of perD) for (let i = 1; i < l.length; i++) { adjTotal++; if (l[i].kind === l[i - 1].kind) adjacent++; } }
  rows.push({ check: 'no two neighbours alike (each business against the one generated before it in its district)', pass: adjacent === 0, detail: `${adjacent} of ${adjTotal}` });
  // 5. hours are 12-hour
  let bad = 0; const badEx = [];
  for (const b of all) for (const l of b.hoursLines) { const ok = /^Open 24 hours$/.test(l) || /^(Sun|Mon|Tue|Wed|Thu|Fri|Sat)(–(Sun|Mon|Tue|Wed|Thu|Fri|Sat))? (Closed|(1[0-2]|[1-9])(:[0-5]\d)? (am|pm) – ((1[0-2]|[1-9])(:[0-5]\d)? (am|pm)|midnight))$/.test(l); if (!ok) { bad++; if (badEx.length < 3) badEx.push(l); } }
  rows.push({ check: 'every opening-hours line is 12-hour (am/pm, no 24-hour clock)', pass: bad === 0, detail: bad ? badEx.join(' | ') : `${all.reduce((s, b) => s + b.hoursLines.length, 0)} lines` });
  // 6. deterministic: the same seeds give the same businesses
  const a1 = [], a2 = [];
  for (const arr of [a1, a2]) { const names = new Set(); for (let i = 0; i < 300; i++) arr.push(JSON.stringify(makeBusiness(seedOf('det', i), 'theatre-district', {}, { names }), (k, v) => k === 'scheme' ? undefined : v)); }
  const di = a1.findIndex((x, i) => x !== a2[i]);
  let dd = ''; if (di >= 0) { const x = a1[di], y = a2[di]; let j = 0; while (j < x.length && x[j] === y[j]) j++; dd = `#${di}: …${x.slice(Math.max(0, j - 40), j + 40)} ≠ …${y.slice(Math.max(0, j - 40), j + 40)}`; }
  rows.push({ check: 'deterministic: 300 businesses generated twice from the same seeds are identical', pass: di < 0, detail: dd });
  // 7. kinds and adverts
  rows.push({ check: 'business kinds ≥ 80', pass: KINDS.length >= 80, detail: `${KINDS.length} kinds` });
  rows.push({ check: "the advert library has Jack's four shows and invented adverts", pass: ['hamilton', 'understudy', 'heist', 'beetlejuice'].every(id => ADVERTS.some(a => a.id === id)) && ADVERTS.length >= 30, detail: `${ADVERTS.length} adverts` });
  return { rows, sample: all };
}
// The legibility of what was actually drawn (the fit log), by class.
export function legibilityRows(fits) {
  const rows = [];
  for (const cls of ['main', 'near', 'close']) {
    const list = fits.filter(f => f.cls === cls); if (!list.length) continue;
    const min = LEGIBILITY[cls];
    const bad = list.filter(f => f.capM < min * 0.995 || f.capPx < (cls === 'main' ? LEGIBILITY.minAtlasPx : LEGIBILITY.minAtlasPxSmall) * 0.995);
    const worst = list.reduce((a, f) => f.capM / min < a.k ? { k: f.capM / min, f } : a, { k: 1e9 });
    rows.push({ check: `drawn ${cls} text meets the rule (capital ≥ ${(min * 100).toFixed(1)} cm, 12 px from ${LEGIBILITY['dist' + cls[0].toUpperCase() + cls.slice(1)]} m)`, pass: bad.length === 0, detail: bad.length ? `${bad.length} of ${list.length} short, e.g. ${bad.slice(0, 3).map(f => `${f.type} "${f.text.slice(0, 24)}" ${(f.capM * 100).toFixed(1)} cm`).join('; ')}` : `${list.length} texts, smallest ${(worst.f.capM * 100).toFixed(1)} cm (${worst.f.type})` });
  }
  return rows;
}
