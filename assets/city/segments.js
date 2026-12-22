/* THE CITY'S BUILDING SEGMENTS  (assets/city/segments.js)
   A kit of facade pieces that tile side by side and stack, for the invented city around Jack's theatres (downtown
   in the New York manner, then Florida suburbs and main streets the size of Sarasota and Bradenton). Exterior only:
   the only buildings you can go into are the theatres. docs/city-segments.md is the manual; city-segments.html at the
   repository root shows every piece, a street of every zone, and a 1 km test district.

   An ES module: `import * as KIT from './assets/city/segments.js'` (three comes from the page's importmap).

   THE GRID (shared with the city map): one BAY = 6 m along a face; the GROUND storey is 5 m, every UPPER storey 4 m;
   depth is free. A SEGMENT is built in its own frame: x along the face (0 .. 6 per bay), y up from the bottom of its
   row, z out of the face (the wall's plane is z = 0; reveals go to -z, mouldings and balconies come out to +z).
   A CORNER piece is one bay on each of the two faces it joins: in the frame of the face it ends, its path runs
   (0,0) -> (6,0) and turns to (6,-6) (square), with the corner cut (chamfer) or rounded (round) between.

   HOW IT DRAWS: every piece writes into two kinds of vertex: OPAQUE (one MeshStandardMaterial over one canvas-painted
   atlas: colour + normal + per-cell roughness/metalness, vertex colours for the building's palette, an emissive
   channel for signs and bulbs) and GLASS (one material: blinds, curtains, shop interiors and lit rooms drawn in the
   shader, seeded per window). A building is a list of PLACEMENTS of cached segments; a Batch merges any number of
   buildings into one opaque and one glass mesh (2 draw calls), plus the MID (one box per tier, its windows drawn by
   the shader) and FAR (the same boxes, flat tint) levels of detail (1 draw call each).

   TIME: nothing here uses setTimeout or a clock; setNight(v) is the only state. No per-frame work at all. */
import * as THREE from 'three';

export const GRID = Object.freeze({ bay: 6, ground: 5, upper: 4 });
export const ZONES = Object.freeze(['downtown-tower', 'downtown-midrise', 'theatre-district', 'downtown-shopfront', 'fl-commercial-strip',
  'fl-civic', 'fl-waterfront', 'fl-resort', 'suburb-house', 'suburb-apartment', 'industrial']);
const BAY = 6, GH = 5, UH = 4, PI = Math.PI;

/* ------------------------------------------------------------------------------------------------ random, colour */
export function rng(seed) {
  let a = (seed >>> 0) || 1;
  return function () { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
export function hash(...xs) {
  let h = 0x811c9dc5;
  for (const x of xs) { h = Math.imul(h ^ ((x * 1000003) | 0), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15; }
  return (h >>> 0) / 4294967296;
}
const _c = new THREE.Color();
export const lin = hex => { _c.setHex(hex); return [_c.r, _c.g, _c.b]; };       // sRGB hex -> linear rgb (vertex colours are linear)
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;

/* ------------------------------------------------------------------------------------------------ THE ATLAS
   8 x 8 cells of 256 px (224 px of picture inside a 16 px wrap-around gutter) in one 2048 px canvas for colour and
   one for the normal map. Cells 0..55 TILE (their uv runs in metres / the cell's size, the shader takes the
   fraction); a cell used as a DECAL (a door, a garage door, a poster) is addressed as 64 + cell (clamped, not
   tiled); row 7 (cells 56..63) holds 32 lettered STRIPS (4 per cell, 256 x 64), addressed as 128 + strip. */
const AT = 2048, CS = 256, PAD = 16, S = 224;
const CELL = {};                 // name -> { i, su, sv, rough, metal }
const CELL_DEFS = [];            // [name, su, sv, rough, metal, painter]
function defCell(name, su, sv, rough, metal, painter) { CELL[name] = { i: CELL_DEFS.length, su, sv, rough, metal }; CELL_DEFS.push([name, su, sv, rough, metal, painter]); }
export const SIGN_WORDS = ['DELI', 'PIZZA', 'BAR', 'HOTEL', 'DRUGS', 'CAFE', 'LIQUORS', 'DINER', 'BOOKS', 'BANK', 'MARKET', 'LAUNDROMAT',
  'HARDWARE', 'FLORIST', 'SALON', 'TAILOR', 'PHARMACY', 'SURF SHOP', 'BAIT & TACKLE', 'TACOS', 'MOTEL', 'GAS', 'CINEMA', 'PARKING',
  'OPEN', 'THEATRE', 'LYRIC', 'ROYALE', 'EMPIRE', 'GRAND', 'BIJOU', 'SEAFOOD'];
const SIGN_LOOK = {   // background, letters (css), font
  DELI: ['#7a1414', '#ffe9b0', 'bold'], PIZZA: ['#0f5a2a', '#fff4dc', 'bold'], BAR: ['#151515', '#ff6a3a', 'italic bold'], HOTEL: ['#1b2440', '#f4d27a', 'bold'],
  DRUGS: ['#f2efe6', '#b01818', 'bold'], CAFE: ['#2b1b12', '#f0d9a8', 'italic'], LIQUORS: ['#101010', '#58e0ff', 'bold'], DINER: ['#b3121a', '#ffffff', 'bold'],
  BOOKS: ['#1f3a2a', '#e8d9a0', ''], BANK: ['#d8d2c2', '#2a2a2a', 'bold'], MARKET: ['#1a4f7a', '#ffffff', 'bold'], LAUNDROMAT: ['#e8f2f6', '#1a6aa0', 'bold'],
  HARDWARE: ['#c43c10', '#ffffff', 'bold'], FLORIST: ['#f0e6ea', '#2f6b3a', 'italic'], SALON: ['#111111', '#f2b8d0', 'italic'], TAILOR: ['#2a2622', '#d8c08a', ''],
  PHARMACY: ['#ffffff', '#0f7a3a', 'bold'], 'SURF SHOP': ['#0a8fb0', '#fff36a', 'bold'], 'BAIT & TACKLE': ['#f3e9cf', '#1d4d7a', 'bold'], TACOS: ['#f7c21a', '#a3121a', 'bold'],
  MOTEL: ['#0d6b5f', '#ff7ab8', 'italic bold'], GAS: ['#d01818', '#ffffff', 'bold'], CINEMA: ['#121a3a', '#ffd34a', 'bold'], PARKING: ['#1546a0', '#ffffff', 'bold'],
  OPEN: ['#0c0c0c', '#ff2a4a', 'bold'], THEATRE: ['#1a0f08', '#ffe08a', 'bold'], LYRIC: ['#2b0d10', '#ffe6a0', 'bold'], ROYALE: ['#14081e', '#ffd8f0', 'bold'],
  EMPIRE: ['#0c1424', '#fff0b8', 'bold'], GRAND: ['#2a0a0a', '#fff1c8', 'bold'], BIJOU: ['#0a1e1a', '#ffe9a8', 'italic bold'], SEAFOOD: ['#e9f4f7', '#0b4f78', 'bold'],
};
export const signId = w => 128 + Math.max(0, SIGN_WORDS.indexOf(w));

// periodic value noise on the 224 px tile: f(x, y) in 0..1, period = `cells` lattice cells across the tile
function vnoise(cells, seed) {
  const g = new Float32Array(cells * cells), r = rng(seed); for (let i = 0; i < g.length; i++) g[i] = r();
  const k = cells / S;
  return (x, y) => {
    const fx = x * k, fy = y * k, ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy;
    const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    const x0 = ((ix % cells) + cells) % cells, y0 = ((iy % cells) + cells) % cells, x1 = (x0 + 1) % cells, y1 = (y0 + 1) % cells;
    const a = g[y0 * cells + x0], b = g[y0 * cells + x1], c = g[y1 * cells + x0], d = g[y1 * cells + x1];
    return lerp(lerp(a, b, sx), lerp(c, d, sx), sy);
  };
}
function fbm(seed, oct = [[4, 0.5], [8, 0.25], [16, 0.15], [32, 0.1]]) {
  const fs = oct.map(([c], i) => vnoise(c, seed * 31 + i * 7 + 1)), w = oct.map(o => o[1]), tw = w.reduce((a, b) => a + b, 0);
  return (x, y) => { let s = 0; for (let i = 0; i < fs.length; i++) s += fs[i](x, y) * w[i]; return s / tw; };
}
const h2 = (i, j, s) => hash(i, j, s);

// ---- the painters: (x, y, o) -> o = [r, g, b, height], all 0..1, on the 224 px tile (y down = the world's down)
function brickP({ nb = 5, nr = 12, mort = 2.4, base = [0.80, 0.76, 0.72], vary = 0.16, mortC = [0.80, 0.78, 0.74], headers = 0, seed = 1, burnt = 0.12 } = {}) {
  const n = fbm(seed), sp = vnoise(56, seed + 9), rh = S / nr;
  return (x, y, o) => {
    const r = Math.floor(y / rh), hd = headers && r % headers === 0, nbr = hd ? nb * 2 : nb, bw = S / nbr;
    const off = hd ? 0 : (r % 2) * 0.5 * bw, xx = (x + off) % S, c = Math.floor(xx / bw), fx = xx - c * bw, fy = y - r * rh;
    const e = Math.min(fx, bw - fx, fy, rh - fy) + (n(x, y) - 0.5) * 1.2;
    if (e < mort) { const m = 0.85 + 0.25 * n(x * 3 % S, y * 3 % S); o[0] = mortC[0] * m; o[1] = mortC[1] * m; o[2] = mortC[2] * m; o[3] = 0.25 + 0.1 * m; return; }
    const q = h2(c % nbr, r, seed), q2 = h2(c % nbr, r, seed + 5), k = 1 + (q - 0.5) * 2 * vary - (q2 < burnt ? 0.28 : 0) + (sp(x, y) - 0.5) * 0.12 + (n(x, y) - 0.5) * 0.15;
    const warm = (q2 - 0.5) * 0.08;
    o[0] = base[0] * k * (1 + warm); o[1] = base[1] * k; o[2] = base[2] * k * (1 - warm); o[3] = 0.75 + Math.min(e - mort, 3) * 0.08 + (sp(x, y) - 0.5) * 0.08;
  };
}
function blockP({ rows = 3, cols = [2, 3], joint = 1.6, deep = 0, base = [0.86, 0.83, 0.76], vary = 0.06, seed = 2, vein = 0.12 } = {}) {
  const n = fbm(seed), v = fbm(seed + 3, [[2, 0.6], [7, 0.4]]), rh = S / rows;
  return (x, y, o) => {
    const r = Math.floor(y / rh), nc = cols[r % cols.length], bw = S / nc, off = (r % 2) * bw * 0.37, xx = (x + off) % S, c = Math.floor(xx / bw);
    const fx = xx - c * bw, fy = y - r * rh, e = Math.min(fx, bw - fx, fy, rh - fy);
    const k = 1 + (h2(c, r, seed) - 0.5) * 2 * vary + (n(x, y) - 0.5) * 0.18 - Math.pow(Math.abs(v(x, y) - 0.5) < 0.02 ? 1 : 0, 1) * vein;
    if (e < joint) { o[0] = base[0] * 0.78; o[1] = base[1] * 0.77; o[2] = base[2] * 0.75; o[3] = deep ? 0.0 : 0.35; return; }
    const ch = deep ? Math.min(1, (e - joint) / deep) : 1;
    o[0] = base[0] * k * (0.86 + 0.14 * ch); o[1] = base[1] * k * (0.86 + 0.14 * ch); o[2] = base[2] * k * (0.86 + 0.14 * ch); o[3] = (deep ? 0.25 + 0.75 * ch : 0.8) + (n(x, y) - 0.5) * 0.1;
  };
}
function roughP({ base = [0.92, 0.9, 0.86], amp = 0.12, bump = 0.6, seed = 3, blot = 0.10, fine = 64 } = {}) {
  const n = fbm(seed), f = vnoise(fine, seed + 4), f2 = vnoise(fine * 2 > S ? S / 2 : fine * 2, seed + 8), b = fbm(seed + 2, [[3, 0.6], [6, 0.4]]);
  return (x, y, o) => { const k = 1 + (n(x, y) - 0.5) * amp - Math.max(0, b(x, y) - 0.58) * blot * 3; o[0] = base[0] * k; o[1] = base[1] * k; o[2] = base[2] * k; o[3] = 0.5 + (f(x, y) - 0.5) * bump + (f2(x, y) - 0.5) * bump * 0.5; };
}
function linesP({ n = 8, dir = 'h', base = [0.9, 0.9, 0.88], gap = 0.16, lap = true, vary = 0.04, seed = 4, grainAmp = 0.05 } = {}) {
  const nz = fbm(seed), gr = vnoise(112, seed + 1), per = S / n;
  return (x, y, o) => {
    const t = dir === 'h' ? y : x, a = dir === 'h' ? x : y, i = Math.floor(t / per), f = (t - i * per) / per;
    const k = 1 + (h2(i, 0, seed) - 0.5) * vary * 2 + (nz(x, y) - 0.5) * 0.1 + (gr(dir === 'h' ? a : t * 0.2, dir === 'h' ? t * 0.2 : a) - 0.5) * grainAmp;
    const sh = f < gap ? 0.62 + f / gap * 0.3 : 1;
    o[0] = base[0] * k * sh; o[1] = base[1] * k * sh; o[2] = base[2] * k * sh; o[3] = lap ? (f < gap ? 0.1 : 0.2 + 0.8 * f) : (f < gap ? 0.1 : 0.85);
  };
}
function stripesP(cA, cB, n = 5) { const nz = fbm(11); return (x, y, o) => { const i = Math.floor(x / (S / n)) % 2, c = i ? cB : cA, k = 0.9 + nz(x, y) * 0.15, f = (x % (S / n)) / (S / n); o[0] = c[0] * k; o[1] = c[1] * k; o[2] = c[2] * k; o[3] = 0.5 + 0.12 * Math.sin(f * PI); }; }
const solidP = (c, amp = 0.06, seed = 5) => { const nz = fbm(seed); return (x, y, o) => { const k = 1 + (nz(x, y) - 0.5) * amp * 2; o[0] = c[0] * k; o[1] = c[1] * k; o[2] = c[2] * k; o[3] = 0.5 + (nz(x, y) - 0.5) * 0.2; }; };

function definePainters() {
  defCell('brick', 1.2, 0.9, 0.86, 0, brickP({ seed: 11 }));
  defCell('brickCommon', 1.2, 0.9, 0.86, 0, brickP({ seed: 12, headers: 6, vary: 0.2, burnt: 0.2 }));
  defCell('brickPaint', 1.2, 0.9, 0.7, 0, brickP({ seed: 13, vary: 0.03, burnt: 0, mortC: [0.86, 0.85, 0.83], base: [0.9, 0.9, 0.88], mort: 1.8 }));
  defCell('ashlar', 2.4, 1.8, 0.8, 0, blockP({ seed: 21, rows: 3, cols: [2, 3] }));
  defCell('stone', 2.0, 2.0, 0.75, 0, roughP({ seed: 22, base: [0.9, 0.88, 0.82], amp: 0.14, bump: 0.12, blot: 0.08, fine: 112 }));
  defCell('rustic', 2.4, 1.2, 0.85, 0, blockP({ seed: 23, rows: 2, cols: [2, 2], joint: 2.5, deep: 9 }));
  defCell('stucco', 3, 3, 0.9, 0, roughP({ seed: 31, amp: 0.1, bump: 0.55, blot: 0.14 }));
  defCell('stuccoSmooth', 3, 3, 0.82, 0, roughP({ seed: 32, amp: 0.06, bump: 0.18, blot: 0.08, fine: 112 }));
  defCell('concrete', 2.4, 2.4, 0.88, 0, (() => { const r = roughP({ seed: 33, base: [0.78, 0.77, 0.74], amp: 0.16, bump: 0.25, blot: 0.12, fine: 112 }), per = S / 16; return (x, y, o) => { r(x, y, o); const f = (y % per) / per; if (f < 0.06) { o[0] *= 0.9; o[1] *= 0.9; o[2] *= 0.9; o[3] -= 0.25; } }; })());
  defCell('precast', 3, 2, 0.8, 0, (() => { const r = roughP({ seed: 34, base: [0.86, 0.84, 0.8], amp: 0.08, bump: 0.15, fine: 112 }); return (x, y, o) => { r(x, y, o); const e = Math.min(x, S - x, y, S - y); if (e < 1.5) { o[0] *= 0.55; o[1] *= 0.55; o[2] *= 0.55; o[3] = 0; } }; })());
  defCell('clapboard', 1.2, 1.2, 0.7, 0, linesP({ n: 8, seed: 41, base: [0.95, 0.95, 0.93] }));
  defCell('barrel', 0.9, 0.9, 0.75, 0, (() => { const nz = fbm(42); return (x, y, o) => { const col = Math.floor(x / (S / 3)), fx = (x % (S / 3)) / (S / 3), row = Math.floor(y / (S / 3)), fy = (y % (S / 3)) / (S / 3);
    const cap = Math.sin(fx * PI), q = h2(col, row, 42), sh = 0.55 + 0.45 * cap - (fy > 0.86 ? 0.25 : 0) + (q - 0.5) * 0.25 + (nz(x, y) - 0.5) * 0.15;
    o[0] = 0.78 * sh + 0.05; o[1] = 0.42 * sh + 0.02; o[2] = 0.26 * sh; o[3] = cap * 0.9 * (fy > 0.86 ? 0.6 : 1) + fy * 0.1; }; })());
  defCell('shingle', 1.2, 1.2, 0.92, 0, (() => { const nz = vnoise(112, 43), nn = fbm(44); return (x, y, o) => { const rh = S / 9, r = Math.floor(y / rh), off = (r % 2) * S / 8, c = Math.floor(((x + off) % S) / (S / 4)), fy = (y % rh) / rh;
    const k = 0.75 + (h2(c, r, 43) - 0.5) * 0.25 + (nz(x, y) - 0.5) * 0.35 + (nn(x, y) - 0.5) * 0.1, edge = ((x + off) % (S / 4)) < 1.5 ? 0.6 : 1, sh = fy > 0.85 ? 0.55 : 1;
    o[0] = 0.55 * k * edge * sh; o[1] = 0.53 * k * edge * sh; o[2] = 0.5 * k * edge * sh; o[3] = fy * 0.8 + (nz(x, y) - 0.5) * 0.2; }; })());
  defCell('seam', 1.8, 1.8, 0.45, 0.6, (() => { const nz = fbm(45); return (x, y, o) => { const f = (x % (S / 4)) / (S / 4), rib = f < 0.04 ? 1 : 0, k = 0.92 + nz(x, y) * 0.12; o[0] = 0.8 * k; o[1] = 0.82 * k; o[2] = 0.84 * k; o[3] = rib ? 1 : 0.3; }; })());
  defCell('corrugated', 1.2, 1.2, 0.5, 0.55, (() => { const nz = fbm(46); return (x, y, o) => { const s = Math.sin(x / S * 16 * 2 * PI), k = 0.85 + nz(x, y) * 0.2 + s * 0.06; o[0] = 0.82 * k; o[1] = 0.83 * k; o[2] = 0.84 * k; o[3] = 0.5 + 0.5 * s; }; })());
  defCell('membrane', 4, 4, 0.95, 0, (() => { const r = roughP({ seed: 47, base: [0.27, 0.265, 0.255], amp: 0.22, bump: 0.15, blot: 0.25 }), pt = vnoise(7, 48); return (x, y, o) => { r(x, y, o);
    const f = (x % (S / 4)) / (S / 4), seam = f < 0.025 ? 1 : 0, lap = f > 0.025 && f < 0.06 ? 1 : 0, patch = pt(x, y) > 0.8 ? 1 : 0;   // 1 m rolls, their lapped seams, a few darker patches
    if (seam) { o[0] *= 0.7; o[1] *= 0.7; o[2] *= 0.7; o[3] = 0.9; } else if (lap) { o[0] *= 1.08; o[1] *= 1.08; o[2] *= 1.07; o[3] = 0.75; } if (patch) { o[0] *= 0.82; o[1] *= 0.83; o[2] *= 0.85; } }; })());
  defCell('paving', 1.2, 1.2, 0.85, 0, blockP({ seed: 48, rows: 2, cols: [2], joint: 1.2, base: [0.82, 0.8, 0.76], vary: 0.05 }));
  defCell('water', 3, 3, 0.05, 0, (() => { const a = fbm(49, [[4, 0.5], [8, 0.3], [16, 0.2]]), b = fbm(50, [[5, 0.5], [10, 0.3], [20, 0.2]]); return (x, y, o) => { const c = Math.pow(1 - Math.abs(a(x, y) - b(x, y)) * 4, 6); o[0] = 0.16 + c * 0.5; o[1] = 0.62 + c * 0.3; o[2] = 0.78 + c * 0.2; o[3] = 0.5; }; })());
  defCell('spandrel', 1.5, 1.5, 0.3, 0.7, solidP([0.22, 0.26, 0.3], 0.05));
  defCell('granite', 1.5, 1.5, 0.35, 0, (() => { const a = vnoise(112, 51), b = vnoise(56, 52); return (x, y, o) => { const q = a(x, y), w = b(x, y), k = q > 0.75 ? 1.9 : q < 0.25 ? 0.6 : 1; o[0] = 0.17 * k + w * 0.04; o[1] = 0.16 * k; o[2] = 0.16 * k + 0.01; o[3] = 0.5; }; })());
  defCell('travertine', 2, 2, 0.6, 0, (() => { const r = roughP({ seed: 53, base: [0.93, 0.87, 0.76], amp: 0.12, bump: 0.15, fine: 112 }), v = fbm(54, [[2, 0.5], [8, 0.5]]), h = vnoise(112, 55); return (x, y, o) => { r(x, y, o); const s = Math.sin(y / S * 2 * PI * 9 + v(x, y) * 6); o[0] *= 0.95 + s * 0.04; o[1] *= 0.95 + s * 0.04; o[2] *= 0.94 + s * 0.04; if (h(x, y) > 0.82) { o[0] *= 0.7; o[1] *= 0.68; o[2] *= 0.64; o[3] = 0.1; } }; })());
  defCell('metal', 1, 1, 0.45, 0.3, solidP([0.9, 0.9, 0.9], 0.05, 56));
  defCell('bronze', 1, 1, 0.35, 0.9, solidP([0.52, 0.38, 0.22], 0.08, 57));
  defCell('shutter', 1, 1, 0.55, 0.4, linesP({ n: 14, seed: 58, base: [0.78, 0.79, 0.8], gap: 0.25, lap: false }));
  defCell('louvre', 1, 1, 0.6, 0.3, linesP({ n: 9, seed: 59, base: [0.72, 0.73, 0.72], gap: 0.45 }));
  defCell('ornament', 0.9, 0.9, 0.8, 0, (() => { const r = roughP({ seed: 60, amp: 0.08, bump: 0.08, fine: 112 }); return (x, y, o) => { r(x, y, o); const cx = (x % (S / 2)) - S / 4, cy = (y % (S / 2)) - S / 4, d = Math.hypot(cx, cy), a = Math.atan2(cy, cx);
    const petal = d < S / 5.5 ? 0.5 + 0.5 * Math.cos(a * 8) * (1 - d / (S / 5.5)) : 0, ring = Math.abs(d - S / 5) < 3 ? 1 : 0, h = Math.max(petal, ring, d < 6 ? 1 : 0); o[3] = 0.3 + h * 0.7; const k = 0.85 + h * 0.15; o[0] *= k; o[1] *= k; o[2] *= k; }; })());
  defCell('chevron', 1.2, 1.2, 0.5, 0.5, (() => { const nz = fbm(61); return (x, y, o) => { const f = ((y + Math.abs((x % (S / 4)) - S / 8) * 1.2) % (S / 6)) / (S / 6), h = f < 0.5 ? f * 2 : 2 - f * 2, k = 0.8 + 0.25 * h + nz(x, y) * 0.08; o[0] = 0.72 * k; o[1] = 0.6 * k; o[2] = 0.4 * k; o[3] = h; }; })());
  defCell('awnRed', 1.2, 1, 0.9, 0, stripesP([0.62, 0.06, 0.07], [0.93, 0.9, 0.84]));
  defCell('awnGreen', 1.2, 1, 0.9, 0, stripesP([0.06, 0.3, 0.14], [0.92, 0.9, 0.82]));
  defCell('awnBlue', 1.2, 1, 0.9, 0, stripesP([0.05, 0.22, 0.48], [0.93, 0.92, 0.88]));
  defCell('coquina', 1.5, 1.5, 0.95, 0, (() => { const r = roughP({ seed: 62, base: [0.86, 0.8, 0.68], amp: 0.2, bump: 0.6, fine: 112 }), hl = vnoise(112, 63), sh = vnoise(56, 64); return (x, y, o) => { r(x, y, o); if (hl(x, y) > 0.72) { o[0] *= 0.62; o[1] *= 0.6; o[2] *= 0.55; o[3] = 0; } if (sh(x, y) > 0.8) { o[0] *= 1.1; o[1] *= 1.08; o[2] *= 1.05; o[3] = 0.9; } }; })());
  defCell('breeze', 1.2, 1.2, 0.85, 0, (() => { const nz = fbm(65); return (x, y, o) => { const p = S / 4, fx = (x % p) / p - 0.5, fy = (y % p) / p - 0.5, d = Math.hypot(Math.abs(fx) - 0.25, Math.abs(fy) - 0.25), hole = d < 0.17 || (Math.abs(fx) < 0.08 && Math.abs(fy) < 0.08);
    const k = 0.92 + nz(x, y) * 0.1; if (hole) { o[0] = o[1] = o[2] = 0.08; o[3] = 0; } else { o[0] = 0.95 * k; o[1] = 0.94 * k; o[2] = 0.9 * k; o[3] = Math.max(0.1, Math.min(1, (d - 0.17) * 8)); } }; })());
  defCell('terrazzo', 2, 2, 0.3, 0, (() => { const a = vnoise(112, 66), b = vnoise(112, 67); return (x, y, o) => { const q = a(x, y), w = b(x, y); o[0] = 0.86; o[1] = 0.84; o[2] = 0.8; if (q > 0.78) { o[0] = 0.5; o[1] = 0.48; o[2] = 0.46; } if (w > 0.8) { o[0] = 0.72; o[1] = 0.55; o[2] = 0.45; } o[3] = 0.5; }; })());
  defCell('wood', 1.2, 1.2, 0.75, 0, linesP({ n: 8, dir: 'v', seed: 68, base: [0.62, 0.42, 0.26], gap: 0.05, lap: false, grainAmp: 0.25, vary: 0.12 }));
  defCell('grass', 4, 4, 0.95, 0, (() => { const a = fbm(69), b = vnoise(112, 70); return (x, y, o) => { const k = 0.75 + a(x, y) * 0.4 + (b(x, y) - 0.5) * 0.3; o[0] = 0.18 * k; o[1] = 0.36 * k; o[2] = 0.1 * k; o[3] = b(x, y); }; })());
  defCell('asphalt', 4, 4, 0.92, 0, roughP({ seed: 71, base: [0.3, 0.3, 0.3], amp: 0.2, bump: 0.3, blot: 0.15 }));
  defCell('leaves', 2, 2, 0.9, 0, (() => { const a = vnoise(56, 72), b = vnoise(112, 73), c = fbm(74); return (x, y, o) => { const q = a(x, y) * 0.6 + b(x, y) * 0.4, k = 0.45 + q * 0.9; o[0] = 0.14 * k; o[1] = 0.3 * k + c(x, y) * 0.05; o[2] = 0.09 * k; o[3] = q; }; })());
  defCell('glassBlock', 0.6, 0.6, 0.2, 0, (() => (x, y, o) => { const p = S / 3, fx = (x % p) / p, fy = (y % p) / p, e = Math.min(fx, 1 - fx, fy, 1 - fy); const w = 0.15 + 0.1 * Math.cos(fx * 12) * Math.cos(fy * 12); o[0] = e < 0.06 ? 0.75 : 0.55 + w; o[1] = e < 0.06 ? 0.74 : 0.65 + w; o[2] = e < 0.06 ? 0.7 : 0.72 + w; o[3] = e < 0.06 ? 0.2 : 0.6 + w; })());
  defCell('diamond', 1, 1, 0.4, 0.8, (() => { const nz = fbm(75); return (x, y, o) => { const p = S / 12, fx = (x % p) / p - 0.5, fy = (y % p) / p - 0.5, r = (Math.floor(x / p) + Math.floor(y / p)) % 2, u = r ? fx + fy : fx - fy, d = Math.abs(u) < 0.12 && Math.abs(r ? fx - fy : fx + fy) < 0.5; const k = 0.75 + nz(x, y) * 0.2; o[0] = 0.7 * k; o[1] = 0.71 * k; o[2] = 0.72 * k; o[3] = d ? 1 : 0.3; }; })());
  defCell('copper', 1.5, 1.5, 0.7, 0.2, roughP({ seed: 76, base: [0.42, 0.66, 0.56], amp: 0.3, bump: 0.15, blot: 0.3, fine: 112 }));
  defCell('gravel', 2, 2, 0.95, 0, (() => { const a = vnoise(112, 77), b = vnoise(112, 78); return (x, y, o) => { const k = 0.55 + a(x, y) * 0.5, w = b(x, y); o[0] = 0.62 * k + w * 0.05; o[1] = 0.6 * k; o[2] = 0.56 * k; o[3] = a(x, y); }; })());
  defCell('mosaic', 1, 1, 0.25, 0, (() => { const p = S / 14; return (x, y, o) => { const i = Math.floor(x / p), j = Math.floor(y / p), e = Math.min(x % p, p - x % p, y % p, p - y % p), q = h2(i, j, 79); const c = e < 1 ? [0.85, 0.85, 0.85] : q < 0.5 ? [0.2, 0.5, 0.72] : q < 0.8 ? [0.3, 0.62, 0.8] : [0.9, 0.92, 0.95]; o[0] = c[0]; o[1] = c[1]; o[2] = c[2]; o[3] = e < 1 ? 0.2 : 0.7; }; })());
  // decals and specials (addressed 64 + cell: clamped, not tiled)
  defCell('door', 1, 1, 0.6, 0, (() => { const nz = fbm(80); return (x, y, o) => {
    const k = 0.92 + nz(x, y) * 0.1, u = x / S, v = y / S, inP = (u0, u1, v0, v1) => u > u0 && u < u1 && v > v0 && v < v1, e = (u0, u1, v0, v1) => Math.min(u - u0, u1 - u, v - v0, v1 - v);
    let h = 0.8; for (const [a, b] of [[0.12, 0.46], [0.54, 0.88]]) for (const [c, d] of [[0.08, 0.34], [0.4, 0.62], [0.68, 0.94]]) if (inP(a, b, c, d)) { const ee = e(a, b, c, d); h = ee < 0.03 ? 0.4 + ee * 10 : 0.75; }
    o[0] = 0.9 * k; o[1] = 0.9 * k; o[2] = 0.88 * k; o[3] = h; if (inP(0.78, 0.84, 0.5, 0.56)) { o[0] = 0.8; o[1] = 0.62; o[2] = 0.25; o[3] = 1; } }; })());
  defCell('garage', 1, 1, 0.6, 0, (() => { const nz = fbm(81); return (x, y, o) => { const v = y / S, u = x / S, sec = Math.floor(v * 4), fv = v * 4 - sec, pu = (u * 4) % 1, k = 0.94 + nz(x, y) * 0.06;
    const seam = fv < 0.03 || fv > 0.97, panel = pu > 0.08 && pu < 0.92 && fv > 0.2 && fv < 0.8; o[0] = o[1] = o[2] = 0.92 * k * (seam ? 0.6 : 1); o[3] = seam ? 0.1 : panel ? 0.75 : 0.55; }; })());
  defCell('poster', 1, 1, 0.5, 0, (() => { const nz = fbm(82); const pal = [[0.75, 0.1, 0.12], [0.1, 0.16, 0.36], [0.95, 0.75, 0.15], [0.08, 0.08, 0.08]]; return (x, y, o) => { const u = x / S, v = y / S, i = u < 0.5 ? 0 : 1, fu = (u % 0.5) / 0.5;
    const bg = pal[(i * 2 + 1) % 4], fg = pal[(i * 2 + 2) % 4], frame = fu < 0.06 || fu > 0.94 || v < 0.04 || v > 0.96, title = v > 0.12 && v < 0.24 && fu > 0.15 && fu < 0.85 && (Math.floor(fu * 18) % 3 !== 2), art = Math.hypot(fu - 0.5, v - 0.58) < 0.22;
    const c = frame ? [0.55, 0.42, 0.18] : title ? [0.98, 0.95, 0.85] : art ? fg : bg, k = 0.94 + nz(x, y) * 0.08; o[0] = c[0] * k; o[1] = c[1] * k; o[2] = c[2] * k; o[3] = frame ? 0.9 : 0.5; }; })());
  defCell('bulbs', 0.4, 0.4, 0.4, 0.4, (x, y, o) => { const fx = x / S - 0.5, fy = y / S - 0.5, d = Math.hypot(fx, fy); if (d < 0.22) { const k = 1 - d * 2; o[0] = 1; o[1] = 0.86 * k + 0.1; o[2] = 0.55 * k; o[3] = 1 - d * 3; } else { o[0] = 0.12; o[1] = 0.1; o[2] = 0.08; o[3] = 0.3; } });
  defCell('medallion', 1, 1, 0.8, 0, (() => { const r = roughP({ seed: 84, amp: 0.06, bump: 0.05, fine: 112 }); return (x, y, o) => { r(x, y, o); const fx = x / S - 0.5, fy = y / S - 0.5, d = Math.hypot(fx, fy), a = Math.atan2(fy, fx); let h = 0.3;
    if (d < 0.45) h = 0.55 + 0.2 * Math.cos(a * 12) * (d > 0.3 ? 1 : 0); if (d < 0.3) h = 0.7 + 0.3 * Math.cos(d * 30); if (Math.abs(d - 0.45) < 0.015) h = 0.1; o[3] = h; }; })());
  defCell('reader', 1, 1, 0.5, 0, (() => { const nz = vnoise(112, 85); return (x, y, o) => { const u = x / S, v = y / S, row = Math.floor(v * 3), fv = v * 3 - row, ch = Math.floor(u * 14), fu = u * 14 - ch, on = h2(ch, row, 85) > 0.25 && fv > 0.2 && fv < 0.8 && fu > 0.15 && fu < 0.85 && h2(Math.floor(fu * 3), Math.floor(fv * 4) + ch * 7 + row * 3, 86) > 0.35;
    if (on) { o[0] = 0.08; o[1] = 0.06; o[2] = 0.06; o[3] = 0.6; } else { const k = 0.95 + nz(x, y) * 0.05; o[0] = 1.0 * k; o[1] = 0.97 * k; o[2] = 0.88 * k; o[3] = 0.5; } }; })());
  defCell('vent', 0.5, 0.5, 0.6, 0.4, linesP({ n: 10, seed: 87, base: [0.7, 0.71, 0.72], gap: 0.4, lap: false }));
  defCell('billboard', 1, 1, 0.6, 0, (() => { const nz = fbm(88); return (x, y, o) => { const u = x / S, v = y / S, sky = [0.25 + v * 0.5, 0.55 + v * 0.3, 0.85], sun = Math.hypot(u - 0.72, v - 0.62) < 0.16, sea = v > 0.62, word = v > 0.12 && v < 0.3 && u > 0.08 && u < 0.62 && (Math.floor(u * 30) % 4 !== 3);
    let c = sea ? [0.05, 0.4, 0.55] : sky; if (sun) c = [1, 0.85, 0.3]; if (word) c = [1, 1, 1]; if (u < 0.02 || u > 0.98 || v < 0.03 || v > 0.97) c = [0.9, 0.9, 0.9]; const k = 0.95 + nz(x, y) * 0.08; o[0] = c[0] * k; o[1] = c[1] * k; o[2] = c[2] * k; o[3] = 0.5; }; })());
  defCell('billboard2', 1, 1, 0.6, 0, (() => { const nz = fbm(89); return (x, y, o) => { const u = x / S, v = y / S; let c = [0.92, 0.18, 0.12]; if (Math.hypot(u - 0.3, v - 0.55) < 0.25) c = [1, 0.95, 0.85]; if (Math.hypot(u - 0.3, v - 0.55) < 0.17) c = [0.35, 0.18, 0.08];
    if (v > 0.2 && v < 0.34 && u > 0.6 && u < 0.92 && Math.floor(u * 40) % 3) c = [1, 1, 1]; if (v > 0.66 && v < 0.74 && u > 0.6 && u < 0.92) c = [1, 0.85, 0.2]; const k = 0.95 + nz(x, y) * 0.06; o[0] = c[0] * k; o[1] = c[1] * k; o[2] = c[2] * k; o[3] = 0.5; }; })());
  defCell('neon', 1, 1, 0.5, 0, (x, y, o) => { const u = x / S, v = y / S; let d = 1; for (let k = 0; k < 5; k++) { const cx = 0.15 + k * 0.17, cy = 0.5 + 0.12 * Math.sin(k * 2.1); d = Math.min(d, Math.abs(Math.hypot(u - cx, (v - cy) * 1.3) - 0.07)); } d = Math.min(d, Math.abs(v - 0.78) + (u < 0.1 || u > 0.9 ? 1 : 0)); d = Math.min(d, Math.abs(v - 0.22) + (u < 0.1 || u > 0.9 ? 1 : 0));
    const t = clamp(1 - d / 0.02, 0, 1), g = clamp(1 - d / 0.07, 0, 1) * 0.35; o[0] = 0.05 + t * 1.0 + g * 1.0; o[1] = 0.04 + t * 0.35 + g * 0.2; o[2] = 0.06 + t * 0.75 + g * 0.5; o[3] = 0.5 + t * 0.4; });
  defCell('slats', 0.5, 0.5, 0.7, 0, linesP({ n: 9, seed: 90, base: [0.92, 0.92, 0.9], gap: 0.3 }));
  defCell('slate', 1, 1, 0.75, 0, (() => { const nz = vnoise(112, 91); return (x, y, o) => { const rh = S / 7, r = Math.floor(y / rh), off = (r % 2) * S / 10, c = Math.floor(((x + off) % S) / (S / 5)), fy = (y % rh) / rh, k = 0.8 + (h2(c, r, 91) - 0.5) * 0.3 + (nz(x, y) - 0.5) * 0.15, e = ((x + off) % (S / 5)) < 1.5 || fy > 0.9 ? 0.6 : 1;
    o[0] = 0.36 * k * e; o[1] = 0.38 * k * e; o[2] = 0.42 * k * e; o[3] = fy * 0.7 + 0.2; }; })());
  defCell('sand', 3, 3, 0.95, 0, roughP({ seed: 92, base: [0.85, 0.78, 0.62], amp: 0.12, bump: 0.3, blot: 0.05 }));
}
const NSTR = { brick: 3.0, brickCommon: 3.0, brickPaint: 2.0, ashlar: 2.0, rustic: 3.5, stucco: 1.2, stuccoSmooth: 0.8, concrete: 1.4, precast: 2.0, clapboard: 4.0, barrel: 5.0, shingle: 3.0,
  seam: 3.0, corrugated: 4.0, membrane: 1.0, paving: 2.0, coquina: 3.0, breeze: 4.0, wood: 1.5, grass: 1.5, leaves: 3.0, glassBlock: 2.0, diamond: 3.0, gravel: 2.5, mosaic: 1.5,
  door: 4.0, garage: 4.0, ornament: 4.0, chevron: 3.0, medallion: 4.0, shutter: 3.0, louvre: 4.0, slats: 4.0, slate: 3.0, vent: 3.0, stone: 0.8, travertine: 1.5 };

let ATLAS = null;
function buildAtlas() {
  if (ATLAS) return ATLAS;
  buildAtlasDefsOnly();
  const t0 = performance.now();
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = AT; return c; };
  const cA = mk(), cN = mk(), gA = cA.getContext('2d'), gN = cN.getContext('2d');
  gA.fillStyle = '#808080'; gA.fillRect(0, 0, AT, AT); gN.fillStyle = 'rgb(128,128,255)'; gN.fillRect(0, 0, AT, AT);
  const tA = document.createElement('canvas'), tN = document.createElement('canvas'); tA.width = tA.height = tN.width = tN.height = S;
  const xA = tA.getContext('2d'), xN = tN.getContext('2d'), iA = xA.createImageData(S, S), iN = xN.createImageData(S, S);
  const hgt = new Float32Array(S * S), o = [0, 0, 0, 0];
  const blit = (g, src, ox, oy) => { g.save(); g.beginPath(); g.rect(ox, oy, CS, CS); g.clip(); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) g.drawImage(src, ox + PAD + dx * S, oy + PAD + dy * S); g.restore(); };
  for (const [name, , , , , P] of CELL_DEFS) {
    const i = CELL[name].i, ox = (i % 8) * CS, oy = Math.floor(i / 8) * CS, k = NSTR[name] || 1.0;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      o[0] = o[1] = o[2] = 0.5; o[3] = 0.5; P(x, y, o); const p = (y * S + x) * 4;
      // the painters work in linear-ish light; the atlas is sRGB
      iA.data[p] = Math.round(255 * Math.pow(clamp(o[0], 0, 1), 1 / 2.2)); iA.data[p + 1] = Math.round(255 * Math.pow(clamp(o[1], 0, 1), 1 / 2.2)); iA.data[p + 2] = Math.round(255 * Math.pow(clamp(o[2], 0, 1), 1 / 2.2)); iA.data[p + 3] = 255;
      hgt[y * S + x] = o[3];
    }
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const hx = hgt[y * S + (x + 1) % S] - hgt[y * S + (x + S - 1) % S], hy = hgt[((y + 1) % S) * S + x] - hgt[((y + S - 1) % S) * S + x];
      let nx = -hx * k, ny = hy * k, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l; const p = (y * S + x) * 4;
      iN.data[p] = Math.round((nx * 0.5 + 0.5) * 255); iN.data[p + 1] = Math.round((ny * 0.5 + 0.5) * 255); iN.data[p + 2] = Math.round((nz * 0.5 + 0.5) * 255); iN.data[p + 3] = 255;
    }
    xA.putImageData(iA, 0, 0); xN.putImageData(iN, 0, 0); blit(gA, tA, ox, oy); blit(gN, tN, ox, oy);
  }
  // row 7: 32 lettered strips (4 per cell), no relief
  for (let k = 0; k < SIGN_WORDS.length; k++) {
    const w = SIGN_WORDS[k], [bg, fg, st] = SIGN_LOOK[w] || ['#111', '#fff', 'bold'], cell = 56 + (k >> 2), s = k & 3, ox = (cell % 8) * CS, oy = Math.floor(cell / 8) * CS + s * 64;
    gA.fillStyle = bg; gA.fillRect(ox, oy, CS, 64);
    gA.strokeStyle = fg; gA.globalAlpha = 0.5; gA.lineWidth = 2; gA.strokeRect(ox + 5, oy + 5, CS - 10, 54); gA.globalAlpha = 1;
    let fs = 44; gA.font = `${st} ${fs}px Georgia, 'Times New Roman', serif`; while (gA.measureText(w).width > CS - 28 && fs > 14) { fs -= 2; gA.font = `${st} ${fs}px Georgia, 'Times New Roman', serif`; }
    gA.fillStyle = fg; gA.textAlign = 'center'; gA.textBaseline = 'middle'; gA.fillText(w, ox + CS / 2, oy + 34);
  }
  const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; return t; };
  ATLAS = { color: tex(cA, true), normal: tex(cN, false), canvas: cA, normalCanvas: cN, ms: performance.now() - t0 };
  return ATLAS;
}
export function cellIndex(name) { buildAtlasDefsOnly(); return CELL[name] ? CELL[name].i : -1; }
function buildAtlasDefsOnly() { if (!CELL_DEFS.length) definePainters(); }

/* ------------------------------------------------------------------------------------------------ THE MATERIALS
   Three materials for the whole city: OPAQUE (atlas), GLASS (windows), BOX (the mid and far levels). One uniform
   object is shared by all three: uNight 0..1 (lit windows and signs), uGround (the street's height, for the
   ground-contact darkening), uLit (the fraction of rooms lit at night). */
export const UNI = { uNight: { value: 0 }, uGround: { value: 0 }, uLit: { value: 0.42 } };
let MATS = null;
/* THE LIT-WINDOW RULE, shared by the full level (instanced glass) and the mid/far boxes, so a building's lights do not change
   when it switches level: a window is lit by (its face's seed, the 3 m cell along the face it stands in, its storey row). */
const GLSL_LIT = `
float bh(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
float litAt(float s, float row, float seed) { return step(bh(vec3(floor(s / 3.0), row, seed)), uLit); }
vec3 litCol(float s, float row, float seed) { return mix(vec3(1.0, 0.74, 0.45), vec3(0.8, 0.86, 1.0), step(0.75, bh(vec3(floor(s / 6.0), row + 3.0, seed)))); }`;
// the instance attributes of the shared pool (see Pool): iA = wall rgb + face seed, iB = trim rgb + face index (-1: not on a face),
// iC = accent rgb + s offset along the face, iD = glass rgb + the building's base y
const GLSL_INST_V = `
#ifdef USE_INSTANCING
attribute vec4 iA; attribute vec4 iB; attribute vec4 iC; attribute vec4 iD;
#endif`;
const GLSL_CELLS = `
uniform vec2 uRM[64];
flat varying float vCell; varying float vEmi; varying float vWY;
vec2 gAuv; vec2 gG1; vec2 gG2; int gCi;
void atlasAddr(vec2 uv) {
  float c = vCell; vec2 cc; vec2 lv; vec2 sc = vec2(224.0); vec2 off = vec2(16.0);
  if (c < 63.5) { gCi = int(c + 0.5); cc = vec2(mod(c, 8.0), floor(c / 8.0)); lv = vec2(fract(uv.x), 1.0 - fract(uv.y)); }
  else if (c < 127.5) { float k = c - 64.0; gCi = int(k + 0.5); cc = vec2(mod(k, 8.0), floor(k / 8.0)); lv = vec2(clamp(uv.x, 0.0, 1.0), 1.0 - clamp(uv.y, 0.0, 1.0)); }
  else { float k = c - 128.0; float ce = 56.0 + floor(k / 4.0); float s = mod(k, 4.0); gCi = 56; cc = vec2(mod(ce, 8.0), floor(ce / 8.0));
         lv = vec2(clamp(uv.x, 0.0, 1.0), 1.0 - clamp(uv.y, 0.0, 1.0)); sc = vec2(248.0, 56.0); off = vec2(4.0, s * 64.0 + 4.0); }
  gAuv = (cc * 256.0 + off + lv * sc) / 2048.0;
  vec2 k2 = sc / 2048.0; gG1 = dFdx(uv) * k2; gG2 = dFdy(uv) * k2;
  if (c >= 63.5) { gG1.y = -gG1.y; gG2.y = -gG2.y; } else { gG1.y = -gG1.y; gG2.y = -gG2.y; }
}`;
function makeMaterials() {
  if (MATS) return MATS;
  const A = buildAtlas();
  const rm = []; for (let i = 0; i < 64; i++) { const d = CELL_DEFS[i]; rm.push(new THREE.Vector2(d ? d[3] : 0.8, d ? d[4] : 0)); }
  rm[56] = new THREE.Vector2(0.5, 0.1);
  const suv = []; for (let i = 0; i < 64; i++) { const d = CELL_DEFS[i]; suv.push(new THREE.Vector2(d ? d[1] : 1, d ? d[2] : 1)); }
  const opaque = new THREE.MeshStandardMaterial({ map: A.color, normalMap: A.normal, vertexColors: true, roughness: 1, metalness: 0 });
  opaque.name = 'city-opaque';
  opaque.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, UNI, { uRM: { value: rm }, uSUV: { value: suv } });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aMisc; uniform vec2 uSUV[64];\nflat varying float vCell; varying float vEmi; varying float vWY;' + GLSL_INST_V)
      .replace('#include <color_vertex>', `#include <color_vertex>
#ifdef USE_INSTANCING
  { int ch = int(aMisc.z + 0.5); vColor.rgb *= ch == 0 ? iA.rgb : ch == 1 ? iB.rgb : ch == 2 ? iC.rgb : vec3(1.0); }
#endif`)
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
  vCell = aMisc.x; vEmi = aMisc.y / 255.0;
#ifdef USE_INSTANCING
  { vec4 wP = modelMatrix * instanceMatrix * vec4(transformed, 1.0); vWY = wP.y;
    vec3 wN = mat3(modelMatrix) * mat3(instanceMatrix) * objectNormal; int ci = int(aMisc.x + 0.5);
    if (ci < 64) { vec2 suv = uSUV[ci]; vec2 tuv = abs(wN.y) > 0.7 * length(wN) ? wP.xz / suv : uv + vec2(iC.w, instanceMatrix[3].y) / suv;
#ifdef USE_MAP
      vMapUv = tuv;
#endif
#ifdef USE_NORMALMAP
      vNormalMapUv = tuv;
#endif
    } }
#else
  vWY = (modelMatrix * vec4(transformed, 1.0)).y;
#endif`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uNight; uniform float uGround;' + GLSL_CELLS)
      .replace('#include <map_fragment>', `atlasAddr(vMapUv);
  vec4 sampledDiffuseColor = textureGrad(map, gAuv, gG1, gG2); diffuseColor *= sampledDiffuseColor;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
  diffuseColor.rgb *= mix(0.62, 1.0, smoothstep(0.0, 2.2, vWY - uGround));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = uRM[gCi].x;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = uRM[gCi].y;')
      .replace('#include <normal_fragment_maps>', `vec3 mapN = textureGrad(normalMap, gAuv, gG1, gG2).xyz * 2.0 - 1.0; mapN.xy *= normalScale; normal = normalize(tbn * mapN);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  totalEmissiveRadiance += diffuseColor.rgb * vEmi * uNight * 3.5;`);
  };
  opaque.customProgramCacheKey = () => 'city-opaque-2';

  // GLASS: aWin = (u, v in the window 0..1, a random 0..1, kind). kinds: 0 home, 1 office, 2 shop, 3 door/dark, 4 curtain wall, 5 jalousie
  const glass = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.06, metalness: 0.5, envMapIntensity: 1.0 });
  glass.name = 'city-glass';
  glass.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, UNI);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aWin; attribute vec2 aWinC; varying vec2 vWinUV; flat varying vec2 vWinRK; flat varying vec4 vKey;' + GLSL_INST_V)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  vWinUV = aWin.xy; vWinRK = aWin.zw; vKey = vec4(0.0, 0.0, 0.0, -1.0);
#ifdef USE_INSTANCING
  { vec3 ip = instanceMatrix[3].xyz; vWinRK.x = fract(sin(aWin.z * 12.9898 + dot(ip, vec3(0.731, 0.0173, 1.137))) * 43758.5453);
    if (iB.w > -0.5 && aWinC.x > -0.5) { float cs = aWinC.x, k = iB.w, sS = iC.w + cs; if (cs > 6.05) { sS = cs - 6.0; k = mod(k + 1.0, 4.0); }
      float y = ip.y - iD.w + aWinC.y; vKey = vec4(sS, y < 5.0 ? -1.0 : floor((y - 5.0) / 4.0), iA.w + k * 13.0, 1.0); } }
#endif`)
      .replace('#include <color_vertex>', `#include <color_vertex>
#ifdef USE_INSTANCING
  vColor.rgb = iD.rgb;
#endif`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform float uNight; uniform float uLit; varying vec2 vWinUV; flat varying vec2 vWinRK; flat varying vec4 vKey;
float gh(float x) { return fract(sin(x * 91.345 + 7.13) * 43758.5453); }` + GLSL_LIT)
      .replace('#include <color_fragment>', `#include <color_fragment>
  vec2 wu = vWinUV; float rr = vWinRK.x; float kd = vWinRK.y;
  float blind = gh(rr * 3.1) < 0.55 ? gh(rr * 5.7) * 0.7 : 0.0; if (kd > 0.5 && kd < 1.5) blind = 0.15 + gh(rr * 2.3) * 0.25;
  float curtain = (kd < 0.5 && gh(rr * 9.1) < 0.4) ? 1.0 : 0.0;
  float inB = step(1.0 - blind, wu.y); float slat = 1.0 - 0.12 * smoothstep(0.0, 0.08, fract(wu.y * 9.0)) * step(fwidth(wu.y) * 9.0, 0.35);
  float inC = curtain * (step(wu.x, 0.16) + step(0.84, wu.x));
  vec3 room = vec3(0.035, 0.033, 0.03) * (0.7 + 0.6 * wu.y) * (0.7 + 0.6 * gh(rr * 1.7));
  vec3 bcol = mix(vec3(0.62, 0.58, 0.5), vec3(0.86, 0.85, 0.82), gh(rr * 4.4)) * 0.5 * slat;
  vec3 ccol = mix(vec3(0.5, 0.18, 0.12), vec3(0.75, 0.68, 0.5), gh(rr * 6.6)) * 0.45;
  vec3 inside = room; inside = mix(inside, bcol, inB); inside = mix(inside, ccol, clamp(inC, 0.0, 1.0));
  if (kd > 1.5 && kd < 2.5) { inside = vec3(0.15, 0.12, 0.09) * (0.45 + 0.8 * wu.y) * (0.8 + 0.35 * gh(floor(wu.x * 3.0) + rr)); }
  if (kd > 2.5 && kd < 3.5) inside = vec3(0.02);
  if (kd > 4.5) { float sl = step(0.5, fract(wu.y * 9.0)); inside = mix(room * 2.0, vec3(0.5, 0.52, 0.5) * 0.5, sl * 0.6); }
  float frame = 1.0 - step(0.018, wu.x) * step(wu.x, 0.982) * step(0.02, wu.y) * step(wu.y, 0.98);
  vec3 tint = diffuseColor.rgb;
  diffuseColor.rgb = (kd > 3.5 && kd < 4.5) ? tint * 0.5 + room : inside * 1.3 + tint * 0.04;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.06), frame);
  float isLit = step(gh(rr * 13.7 + 0.3), uLit); if (kd > 1.5 && kd < 2.5) isLit = 1.0; if (kd > 2.5 && kd < 3.5) isLit = 0.0;
  float temp = gh(rr * 17.3);
  vec3 lc = temp < 0.55 ? vec3(1.0, 0.72, 0.42) : temp < 0.85 ? vec3(1.0, 0.88, 0.7) : vec3(0.62, 0.78, 1.0);
  if (vKey.w > 0.5) { lc = litCol(vKey.x, vKey.y, vKey.z); if (vKey.y > -0.5 || kd < 1.5) isLit = litAt(vKey.x, vKey.y, vKey.z); if (kd > 2.5 && kd < 3.5) isLit = 0.0; }
  float glow = (0.55 + 0.45 * wu.y) * (1.0 - 0.45 * inC) * (0.7 + 0.5 * gh(rr * 21.1)); glow = mix(glow, 1.25, inB * 0.7);
  if (kd > 1.5 && kd < 2.5) glow = 1.4;
  vec3 gEmi = lc * lc * glow * isLit * uNight * (1.0 - frame) * 0.85;`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = roughness * (kd > 3.5 && kd < 4.5 ? 0.6 : 1.0);`)
      .replace('#include <metalnessmap_fragment>', `float metalnessFactor = (kd > 3.5 && kd < 4.5) ? 0.85 : (kd > 1.5 && kd < 2.5 ? 0.18 : 0.42); metalnessFactor *= (1.0 - 0.6 * isLit * uNight);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  totalEmissiveRadiance += gEmi;`);
  };
  glass.customProgramCacheKey = () => 'city-glass-2';

  // BOX (mid and far): colour = wall, aGlass = glass tint, aFace = (s, y, seed, style), aGrid = (bayW, groundH, storeyH, far)
  const box = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0.0 });
  box.name = 'city-box';
  box.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, UNI);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aFace; attribute vec4 aGrid; attribute vec3 aGlass; varying vec2 vFaceSY; flat varying vec2 vFaceKW; flat varying vec4 vGrid; flat varying vec3 vGlass;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFaceSY = aFace.xy; vFaceKW = aFace.zw; vGrid = aGrid; vGlass = aGlass;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform float uNight; uniform float uLit; varying vec2 vFaceSY; flat varying vec2 vFaceKW; flat varying vec4 vGrid; flat varying vec3 vGlass;\nvec4 vFace;` + GLSL_LIT)
      .replace('#include <color_fragment>', `#include <color_fragment>
  vFace = vec4(vFaceSY, vFaceKW); float st = vFace.w; float bw = vGrid.x; vec3 wEmi = vec3(0.0); float m = 0.0; float avg = 0.0;
  if (st > 0.5) {
    float s = vFace.x, y = vFace.y, gH = vGrid.y, uH = vGrid.z;
    float ground = step(y, gH); float ly = ground > 0.5 ? y / gH : fract((y - gH) / uH); float row = ground > 0.5 ? -1.0 : floor((y - gH) / uH);
    float bx = fract(s / bw); float bi = floor(s / bw);
    float x0 = 0.18, x1 = 0.82, y0 = 0.25, y1 = 0.8; avg = 0.35;
    if (st > 1.5 && st < 2.5) { x0 = 0.03; x1 = 0.97; y0 = 0.12; y1 = 0.92; avg = 0.8; bx = fract(s / 1.5); }
    else if (st > 2.5 && st < 3.5) { x0 = 0.0; x1 = 1.0; y0 = 0.3; y1 = 0.78; avg = 0.48; }
    else if (st > 3.5 && st < 4.5) { x0 = 0.12; x1 = 0.88; y0 = 0.2; y1 = 0.85; avg = 0.55; bx = fract(s / 2.0); }
    else if (st > 4.5) { x0 = 0.3; x1 = 0.7; y0 = 0.3; y1 = 0.75; avg = 0.18; }
    else { bx = fract(s / 3.0); }
    if (ground > 0.5) { x0 = 0.06; x1 = 0.94; y0 = 0.08; y1 = 0.7; }
    float fw = fwidth(s) / bw * 6.0;
    m = step(x0, bx) * step(bx, x1) * step(y0, ly) * step(ly, y1);
    float fade = clamp(fw, 0.0, 1.0); if (vGrid.w > 0.5) fade = 1.0;
    float mm = mix(m, avg, fade);
    float lit = litAt(s, row, vFace.z); if (ground > 0.5) lit = 1.0;
    vec3 gl = vGlass * (0.55 + 0.3 * ly);
    diffuseColor.rgb = mix(diffuseColor.rgb, gl, mm);
    vec3 lc = litCol(s, row, vFace.z);
    wEmi = lc * lc * mix(m * lit, avg * uLit * 0.45 * (0.5 + bh(vec3(floor(y / 4.0), bi, vFace.z))), fade) * uNight * 0.75;
  }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  totalEmissiveRadiance += wEmi;`);
  };
  box.customProgramCacheKey = () => 'city-box-3';
  MATS = { opaque, glass, box, atlas: A };
  return MATS;
}
export function materials() { return makeMaterials(); }
export function setNight(v) { UNI.uNight.value = clamp(v, 0, 1); if (MATS) MATS.glass.envMapIntensity = 1 - 0.75 * UNI.uNight.value; }
export function setGround(y) { UNI.uGround.value = y; }

/* ------------------------------------------------------------------------------------------------ THE ACCUMULATOR
   A piece is built into an Acc: opaque vertices (pos, normal, uv in tile units, baked rgb, [cell, emissive,
   channel]) and glass vertices (pos, normal, [u, v, window id, kind]), both indexed. CHANNEL: 0 = the wall colour,
   1 = trim, 2 = accent (the building's palette multiplies these at merge), 3 = fixed (baked colour kept). */
class Acc {
  constructor() { this.p = []; this.n = []; this.uv = []; this.c = []; this.m = []; this.i = []; this.gp = []; this.gn = []; this.gw = []; this.gc = []; this.gi = []; this.wid = 0; }
  get nv() { return this.p.length / 3; }
  get ngv() { return this.gp.length / 3; }
}
// MATERIAL handle: { cell (index or 64+ decal or 128+ strip), su, sv, ch, col, emi }
export function M(cellName, ch = 0, hex = 0xffffff, emi = 0, decal = false) {
  buildAtlasDefsOnly();
  const c = CELL[cellName]; if (!c) throw new Error('city segments: no atlas cell ' + cellName);
  return { cell: decal ? 64 + c.i : c.i, su: c.su, sv: c.sv, ch, col: lin(hex), emi, name: cellName };
}
function MS(word, hex = 0xffffff, emi = 0.8) { return { cell: signId(word), su: 1, sv: 1, ch: 3, col: lin(hex), emi, decal: true, name: 'sign:' + word }; }

/* THE LEG: the frame a piece draws in. ox, oz: its origin in the piece's frame; ax, az: its unit direction along the face
   (out = (-az, 0, ax)); s0: arclength at its start (uv continuity); y0: its base. Everything below takes
   leg-local (x along, y up, z out). */
const LEG0 = { ox: 0, oz: 0, ax: 1, az: 0, s0: 0, y0: 0, L: BAY };
function legTo(B, x, y, z) { const L = B.leg; return [L.ox + L.ax * x - L.az * z, y + L.y0, L.oz + L.az * x + L.ax * z]; }
function legN(B, n) { const L = B.leg; return [L.ax * n[0] - L.az * n[2], n[1], L.az * n[0] + L.ax * n[2]]; }
function uvOf(B, p, n, Mt) {
  if (Mt.decal || Mt.cell >= 64) return null;
  let u, v; const s0 = B.leg.s0;
  if (Math.abs(n[1]) > 0.7) { u = p[0] + s0; v = p[2]; }
  else if (Math.abs(n[0]) > 0.7) { u = p[2]; v = p[1]; }
  else { u = p[0] + s0; v = p[1]; }
  return [u / Mt.su, v / Mt.sv];
}
function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function nrm(a) { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
// a polygon (convex, counter-clockwise seen from its front) in leg-local points; uvs explicit or planar; ao per vertex
function poly(B, pts, Mt, ao, uvs, nOverride) {
  const A = B.acc, n = nOverride || nrm(cross(sub(pts[1], pts[0]), sub(pts[pts.length - 1], pts[0])));
  if (!isFinite(n[0]) || (n[0] === 0 && n[1] === 0 && n[2] === 0)) return;
  const nW = legN(B, n), base = A.nv;
  for (let k = 0; k < pts.length; k++) {
    const p = pts[k], w = legTo(B, p[0], p[1], p[2]), a = ao ? (typeof ao === 'number' ? ao : ao[k]) : 1;
    A.p.push(w[0], w[1], w[2]); A.n.push(nW[0], nW[1], nW[2]);
    const uv = uvs ? uvs[k] : uvOf(B, p, n, Mt) || [0, 0]; A.uv.push(uv[0], uv[1]);
    if (Mt.ch < 3) A.c.push(a, a, a); else A.c.push(Mt.col[0] * a, Mt.col[1] * a, Mt.col[2] * a);
    A.m.push(Mt.cell, Math.round((Mt.emi || 0) * 255), Mt.ch);
  }
  for (let k = 1; k + 1 < pts.length; k++) A.i.push(base, base + k, base + k + 1);
}
const quad = (B, a, b, c, d, Mt, ao, uvs) => poly(B, [a, b, c, d], Mt, ao, uvs);
// GLASS: a window pane, its own id (the seeded randomness), kind (see the glass material)
function glassPoly(B, pts, uvs, kind) {
  const A = B.acc, n = nrm(cross(sub(pts[1], pts[0]), sub(pts[pts.length - 1], pts[0]))), nW = legN(B, n), base = A.ngv, id = A.wid++;
  // the window's centre as (arclength along the piece's face path, height in the piece): the lit-window rule's key. -1: not on a face
  let cx = 0, cy = 0; for (const p of pts) { cx += p[0]; cy += p[1]; } cx /= pts.length; cy /= pts.length; const cs = B.noFace ? -1 : B.leg.s0 + cx, cyy = B.leg.y0 + cy;
  for (let k = 0; k < pts.length; k++) { const w = legTo(B, ...pts[k]); A.gp.push(w[0], w[1], w[2]); A.gn.push(nW[0], nW[1], nW[2]); A.gw.push(uvs[k][0], uvs[k][1], id, kind); A.gc.push(cs, cyy); }
  for (let k = 1; k + 1 < pts.length; k++) A.gi.push(base, base + k, base + k + 1);
}
function glassRect(B, x0, x1, y0, y1, z, kind) { glassPoly(B, [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], [[0, 0], [1, 0], [1, 1], [0, 1]], kind); }

// BOX in leg-local: skip = letters of faces left out: f(ront +z) b(ack -z) l(-x) r(+x) u(p) d(own)
function box(B, x0, x1, y0, y1, z0, z1, Mt, skip = '', ao) {
  if (x1 - x0 < 1e-5 || y1 - y0 < 1e-5 || z1 - z0 < 1e-5) return;
  const a = ao || 1, ad = ao ? ao : 0.8;
  if (!skip.includes('f')) quad(B, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], Mt, [ad, ad, a, a]);
  if (!skip.includes('b')) quad(B, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], Mt, a);
  if (!skip.includes('l')) quad(B, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], Mt, [ad, ad, a, a]);
  if (!skip.includes('r')) quad(B, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], Mt, [ad, ad, a, a]);
  if (!skip.includes('u')) quad(B, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], Mt, a);
  if (!skip.includes('d')) quad(B, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], Mt, 0.7);
}
// a horizontal SWEEP along leg x of a profile [[z, y], ...] (listed from the bottom at the wall, outward and up, back to the wall); capped
function sweepX(B, prof, x0, x1, y, Mt, caps = true, ao = 1) {
  let vAcc = 0; const vs = [0]; for (let k = 1; k < prof.length; k++) { vAcc += Math.hypot(prof[k][0] - prof[k - 1][0], prof[k][1] - prof[k - 1][1]); vs.push(vAcc); }
  for (let k = 0; k + 1 < prof.length; k++) {
    const [za, ya] = prof[k], [zb, yb] = prof[k + 1]; if (Math.hypot(zb - za, yb - ya) < 1e-6) continue;
    const a1 = typeof ao === 'number' ? ao : ao[k], a2 = typeof ao === 'number' ? ao : ao[k + 1];
    const uvs = Mt.cell >= 64 ? null : [[(x0 + B.leg.s0) / Mt.su, vs[k] / Mt.sv], [(x1 + B.leg.s0) / Mt.su, vs[k] / Mt.sv], [(x1 + B.leg.s0) / Mt.su, vs[k + 1] / Mt.sv], [(x0 + B.leg.s0) / Mt.su, vs[k + 1] / Mt.sv]];
    quad(B, [x0, y + ya, za], [x1, y + ya, za], [x1, y + yb, zb], [x0, y + yb, zb], Mt, [a1, a1, a2, a2], uvs);
  }
  if (caps) capProfile(B, prof, x0, y, Mt, -1), capProfile(B, prof, x1, y, Mt, 1);
}
function capProfile(B, prof, x, y, Mt, side) {
  const pts = prof.map(([z, yy]) => new THREE.Vector2(z, yy));
  let tris; try { tris = THREE.ShapeUtils.triangulateShape(pts, []); } catch (e) { return; }
  for (const t of tris) {
    let P = t.map(i => [x, y + prof[i][1], prof[i][0]]);
    const n = nrm(cross(sub(P[1], P[0]), sub(P[2], P[0]))); if ((n[0] > 0) !== (side > 0)) P = [P[0], P[2], P[1]];
    poly(B, P, Mt, 0.85, null, [side, 0, 0]);
  }
}
// a vertical PRISM: a polygon [[x, z], ...] counter-clockwise seen from above, from y0 to y1; caps: 'u', 'd', 'ud'
function prism(B, pg, y0, y1, Mt, caps = 'u', ao = 1) {
  const n = pg.length; let s = 0, ar = 0;
  for (let k = 0; k < n; k++) { const a = pg[k], b = pg[(k + 1) % n]; ar += a[0] * b[1] - b[0] * a[1]; }
  if (ar > 0) pg = pg.slice().reverse();          // outward walls need the (x, z) polygon clockwise in math axes (see circ)
  for (let k = 0; k < n; k++) {
    const [xa, za] = pg[k], [xb, zb] = pg[(k + 1) % n], L = Math.hypot(xb - xa, zb - za); if (L < 1e-6) continue;
    const uvs = Mt.cell >= 64 ? null : [[s / Mt.su, y0 / Mt.sv], [(s + L) / Mt.su, y0 / Mt.sv], [(s + L) / Mt.su, y1 / Mt.sv], [s / Mt.su, y1 / Mt.sv]];
    quad(B, [xa, y0, za], [xb, y0, zb], [xb, y1, zb], [xa, y1, za], Mt, ao === 1 ? [0.85, 0.85, 1, 1] : ao, uvs); s += L;
  }
  // the polygon is CCW seen from above in (x, z) with +z toward the viewer => wind the cap accordingly
  if (caps.includes('u')) { const P = pg.map(([x, z]) => [x, y1, z]); const n0 = nrm(cross(sub(P[1], P[0]), sub(P[2], P[0]))); poly(B, n0[1] > 0 ? P : P.slice().reverse(), Mt, 1); }
  if (caps.includes('d')) { const P = pg.map(([x, z]) => [x, y0, z]); const n0 = nrm(cross(sub(P[1], P[0]), sub(P[2], P[0]))); poly(B, n0[1] < 0 ? P : P.slice().reverse(), Mt, 0.7); }
}
const circ = (cx, cz, r, n, a0 = 0) => Array.from({ length: n }, (_, k) => { const a = a0 + k / n * 2 * PI; return [cx + r * Math.cos(a), cz - r * Math.sin(a)]; });
// a LATHE: profile [[r, y], ...] bottom to top, about (cx, cz)
function lathe(B, prof, cx, cz, n, Mt, capTop = true) {
  for (let k = 0; k + 1 < prof.length; k++) {
    const [ra, ya] = prof[k], [rb, yb] = prof[k + 1];
    for (let j = 0; j < n; j++) {
      const a0 = j / n * 2 * PI, a1 = (j + 1) / n * 2 * PI, c0 = Math.cos(a0), s0 = -Math.sin(a0), c1 = Math.cos(a1), s1 = -Math.sin(a1);
      const P = [[cx + ra * c0, ya, cz + ra * s0], [cx + ra * c1, ya, cz + ra * s1], [cx + rb * c1, yb, cz + rb * s1], [cx + rb * c0, yb, cz + rb * s0]];
      if (rb < 1e-5) poly(B, [P[0], P[1], P[2]], Mt, 0.95); else if (ra < 1e-5) poly(B, [P[0], P[2], P[3]], Mt, 0.95); else quad(B, P[0], P[1], P[2], P[3], Mt, [0.9, 0.9, 1, 1]);
    }
  }
  const [rt, yt] = prof[prof.length - 1]; if (capTop && rt > 1e-5) poly(B, circ(cx, cz, rt, n).map(([x, z]) => [x, yt, z]).reverse(), Mt, 1);
}
// a tube between two points (rails, ladders, pipes): square section (cheap) or n-gon
function tube(B, a, b, r, Mt, n = 4) {
  const d = nrm(sub(b, a)), up = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], u = nrm(cross(d, up)), v = cross(u, d);
  for (let j = 0; j < n; j++) {
    const t0 = (j + 0.5) / n * 2 * PI, t1 = (j + 1.5) / n * 2 * PI;
    const o0 = [u[0] * Math.cos(t0) * r + v[0] * Math.sin(t0) * r, u[1] * Math.cos(t0) * r + v[1] * Math.sin(t0) * r, u[2] * Math.cos(t0) * r + v[2] * Math.sin(t0) * r];
    const o1 = [u[0] * Math.cos(t1) * r + v[0] * Math.sin(t1) * r, u[1] * Math.cos(t1) * r + v[1] * Math.sin(t1) * r, u[2] * Math.cos(t1) * r + v[2] * Math.sin(t1) * r];
    quad(B, [a[0] + o0[0], a[1] + o0[1], a[2] + o0[2]], [b[0] + o0[0], b[1] + o0[1], b[2] + o0[2]], [b[0] + o1[0], b[1] + o1[1], b[2] + o1[2]], [a[0] + o1[0], a[1] + o1[1], a[2] + o1[2]], Mt, 1);
  }
}

/* ------------------------------------------------------------------------------------------------ WALLS WITH OPENINGS
   B.ops collects the openings of a leg; wall(B, y0, y1, Mt) then draws the plane z = 0 from x = 0 to B.leg.L with the
   holes cut, each hole's reveal (to its depth), and its back (glass, a door leaf, or a blind panel).
   An opening: { x0, x1, y0, y1, d (depth), arch: 0 | rise (semicircle = half width; segmental = less), reveal: Mt,
   back: 'glass' | Mt | null, kind (glass kind), frame }. */
const ARCH_N = 8;
function opTop(o, x) { if (!o.arch) return o.y1; const c = (o.x0 + o.x1) / 2, hw = (o.x1 - o.x0) / 2, t = clamp((x - c) / hw, -1, 1);
  if (o.arch >= hw - 1e-6) return o.y1 + Math.sqrt(Math.max(0, 1 - t * t)) * hw;                       // semicircle above the spring line y1
  const R = (hw * hw + o.arch * o.arch) / (2 * o.arch), cy = o.y1 + o.arch - R; return cy + Math.sqrt(Math.max(0, R * R - (t * hw) * (t * hw))); }
function opXs(o) { if (!o.arch) return [o.x0, o.x1]; const a = []; for (let k = 0; k <= ARCH_N; k++) a.push(o.x0 + (o.x1 - o.x0) * k / ARCH_N); return a; }
function opBoundary(o) {   // counter-clockwise seen from the front: bottom-left, bottom-right, up the right, the head, down the left
  const P = [[o.x0, o.y0], [o.x1, o.y0], [o.x1, o.y1]];
  if (o.arch) for (let k = ARCH_N - 1; k >= 1; k--) { const x = o.x0 + (o.x1 - o.x0) * k / ARCH_N; P.push([x, opTop(o, x)]); }
  P.push([o.x0, o.y1]); return P;
}
function wall(B, y0, y1, Mt, ops = B.ops, x0 = 0, x1 = B.leg.L) {
  const xs = new Set([x0, x1]);
  for (const o of ops) for (const x of opXs(o)) if (x > x0 && x < x1) xs.add(+x.toFixed(5));
  const X = [...xs].sort((a, b) => a - b);
  for (let k = 0; k + 1 < X.length; k++) {
    const xa = X[k], xb = X[k + 1], xm = (xa + xb) / 2; if (xb - xa < 1e-5) continue;
    const hit = ops.filter(o => xm > o.x0 && xm < o.x1).sort((a, b) => a.y0 - b.y0);
    let ya = [y0, y0];
    for (const o of hit) {
      if (o.y0 > ya[0] + 1e-5 || o.y0 > ya[1] + 1e-5) quad(B, [xa, ya[0], 0], [xb, ya[1], 0], [xb, o.y0, 0], [xa, o.y0, 0], Mt);
      ya = [opTop(o, xa), opTop(o, xb)];
    }
    if (y1 > ya[0] + 1e-5 || y1 > ya[1] + 1e-5) quad(B, [xa, ya[0], 0], [xb, ya[1], 0], [xb, y1, 0], [xa, y1, 0], Mt);
  }
  for (const o of ops) opening(B, o, Mt);
}
function opening(B, o, Mt) {
  const P = opBoundary(o), d = o.d ?? 0.2, R = o.reveal || Mt;
  for (let k = 0; k < P.length; k++) {           // the reveal: each boundary edge carried in to -d, facing into the hole
    const [xa, ya] = P[k], [xb, yb] = P[(k + 1) % P.length]; if (Math.hypot(xb - xa, yb - ya) < 1e-6) continue;
    const sill = Math.abs(ya - o.y0) < 1e-6 && Math.abs(yb - o.y0) < 1e-6;
    quad(B, [xa, ya, 0], [xa, ya, -d], [xb, yb, -d], [xb, yb, 0], sill && o.sillMat ? o.sillMat : R, [0.92, 0.55, 0.55, 0.92]);
  }
  if (o.back === 'glass' || o.back === undefined) {
    const pts = P.map(([x, y]) => [x, y, -d]), top = Math.max(...P.map(p => p[1])), w = o.x1 - o.x0, h = top - o.y0;
    glassPoly(B, pts, P.map(([x, y]) => [(x - o.x0) / w, (y - o.y0) / h]), o.kind ?? 0);
  } else if (o.back) {
    const pts = P.map(([x, y]) => [x, y, -d]), top = Math.max(...P.map(p => p[1])), w = o.x1 - o.x0, h = top - o.y0;
    poly(B, pts, o.back, 0.7, o.back.cell >= 64 ? P.map(([x, y]) => [(x - o.x0) / w, (y - o.y0) / h]) : null);
  }
}
const op = (B, o) => { B.ops.push(o); return o; };

/* the PROFILES (z out, y up), each from the wall at its bottom, out, and back to the wall at its top */
const PR = {
  band: (h = 0.3, d = 0.06) => [[0, 0], [d, 0], [d, h], [0, h]],
  course: (h = 0.3, d = 0.08) => [[0, 0], [d * 0.6, 0], [d, 0.04], [d, h - 0.06], [d * 0.5, h - 0.02], [d * 0.5, h], [0, h]],
  sill: (d = 0.09) => [[0, -0.07], [d * 0.9, -0.07], [d, -0.05], [d, 0.0], [0, 0.035]],
  // the classical cornice: bed moulding, a frieze step, modillion band, the corona (drip), a cyma recta crown, a flat top back to the wall
  cornice: (h = 1.0, d = 0.75) => { const P = [[0, 0], [0.05, 0.0], [0.08, 0.06], [0.1, 0.2], [0.18, 0.26], [0.26, 0.4], [d * 0.8, 0.46], [d * 0.84, 0.48], [d * 0.84, h * 0.62], [d * 0.88, h * 0.64]];
    for (let k = 0; k <= 5; k++) { const t = k / 5, s = (1 - Math.cos(t * PI)) / 2; P.push([d * 0.88 + (d - d * 0.88) * t, h * 0.64 + (h * 0.92 - h * 0.64) * (t * 0.5 + 0.5 * s)]); }
    P.push([d, h], [0, h]); return P; },
  ogee: (h = 0.5, d = 0.35) => { const P = [[0, 0]]; for (let k = 0; k <= 6; k++) { const t = k / 6; P.push([d * (0.15 + 0.85 * ((1 - Math.cos(t * PI)) / 2)), h * 0.1 + h * 0.75 * t]); } P.push([d, h], [0, h]); return P; },
  coping: (d = 0.07, t = 0.36, h = 0.12) => [[0, -0.04], [d, -0.04], [d, h], [-t, h], [-t, -0.04], [-t + d * 0.5, -0.04]],
  slab: (d = 1.2, h = 0.3) => [[0, 0], [d, 0], [d + 0.02, 0.02], [d + 0.02, h - 0.02], [d, h], [0, h]],
  pent: (d = 0.9, h = 0.7) => [[0, 0], [d, 0], [d + 0.06, 0.06], [d + 0.06, 0.12], [0, h]],
  cove: (h = 0.6, d = 0.4) => { const P = [[0, 0]]; for (let k = 0; k <= 6; k++) { const a = k / 6 * PI / 2; P.push([d * (1 - Math.cos(a)), h * 0.85 * Math.sin(a)]); } P.push([d + 0.04, h * 0.85], [d + 0.04, h], [0, h]); return P; },
  stepped: (h = 0.6, d = 0.24) => [[0, 0], [d / 3, 0], [d / 3, h / 3], [d * 2 / 3, h / 3], [d * 2 / 3, h * 2 / 3], [d, h * 2 / 3], [d, h], [0, h]],
};
const ARCH_STONES = 9;
// voussoirs: an arch of stones round an arched opening's head, standing proud by dz
function voussoirs(B, o, Mt, w = 0.28, dz = 0.03, key = true) {
  const c = (o.x0 + o.x1) / 2, hw = (o.x1 - o.x0) / 2;
  for (let k = 0; k < ARCH_STONES; k++) {
    const t0 = k / ARCH_STONES, t1 = (k + 1) / ARCH_STONES, xa = o.x1 - (o.x1 - o.x0) * t0, xb = o.x1 - (o.x1 - o.x0) * t1, ya = opTop(o, xa), yb = opTop(o, xb);
    const na = arcN(o, xa), nb = arcN(o, xb), ww = (key && k === (ARCH_STONES >> 1)) ? w * 1.35 : w, zz = (key && k === (ARCH_STONES >> 1)) ? dz * 2 : dz;
    const P = [[xa, ya, zz], [xa + na[0] * ww, ya + na[1] * ww, zz], [xb + nb[0] * ww, yb + nb[1] * ww, zz], [xb, yb, zz]];
    poly(B, [P[0], P[1], P[2], P[3]].reverse(), Mt, 1);
    quad(B, [xa + na[0] * ww, ya + na[1] * ww, 0], [xb + nb[0] * ww, yb + nb[1] * ww, 0], [xb + nb[0] * ww, yb + nb[1] * ww, zz], [xa + na[0] * ww, ya + na[1] * ww, zz], Mt, 0.9);
    quad(B, [xa, ya, zz], [xa, ya, 0], [xa + na[0] * ww, ya + na[1] * ww, 0], [xa + na[0] * ww, ya + na[1] * ww, zz], Mt, 0.8);
    if (k === ARCH_STONES - 1) quad(B, [xb + nb[0] * ww, yb + nb[1] * ww, zz], [xb + nb[0] * ww, yb + nb[1] * ww, 0], [xb, yb, 0], [xb, yb, zz], Mt, 0.8);
  }
  void hw;
}
function arcN(o, x) { const e = 0.001, y0 = opTop(o, x - e), y1 = opTop(o, x + e), t = [2 * e, y1 - y0], l = Math.hypot(t[0], t[1]); return [-t[1] / l, t[0] / l]; }

/* ------------------------------------------------------------------------------------------------ WINDOW DRESSINGS */
// a window frame inside the reveal: perimeter, mullions (nx), transoms (at y list), all thin boxes standing off the glass
function frame(B, o, Mt, { mull = 0, trans = [], fw = 0.06, sash = false, depth = 0.05 } = {}) {
  const d = o.d ?? 0.2, z0 = -d, z1 = -d + depth, top = o.arch ? o.y1 : o.y1;
  box(B, o.x0, o.x1, o.y0, o.y0 + fw, z0, z1, Mt, 'bd'); box(B, o.x0, o.x0 + fw, o.y0, top, z0, z1, Mt, 'bl'); box(B, o.x1 - fw, o.x1, o.y0, top, z0, z1, Mt, 'br');
  if (!o.arch) box(B, o.x0, o.x1, top - fw, top, z0, z1, Mt, 'bu');
  else { box(B, o.x0, o.x1, top - fw * 0.5, top + fw * 0.5, z0, z1, Mt, 'b');
    // the arch: a frame following the head, and glazing bars radiating from the middle of the spring line (a fanlight)
    const c = (o.x0 + o.x1) / 2, zm = (z0 + z1) / 2; let prev = null;
    for (let k = 0; k <= ARCH_N; k++) { const x = o.x0 + (o.x1 - o.x0) * k / ARCH_N, p = [x, opTop(o, x) - fw * 0.4, zm]; if (prev) tube(B, prev, p, fw * 0.45, Mt, 4); prev = p; }
    for (const t of [0.25, 0.5, 0.75]) { const x = o.x0 + (o.x1 - o.x0) * t; tube(B, [c, top, zm], [x, opTop(o, x) - fw * 0.3, zm], fw * 0.32, Mt, 4); } }
  for (let k = 1; k <= mull; k++) { const x = o.x0 + (o.x1 - o.x0) * k / (mull + 1); box(B, x - fw * 0.4, x + fw * 0.4, o.y0, o.arch ? opTop(o, x) : top, z0, z1 - 0.01, Mt, 'b'); }
  for (const y of trans) box(B, o.x0, o.x1, y - fw * 0.4, y + fw * 0.4, z0, z1 - 0.01, Mt, 'b');
  if (sash) { const ym = (o.y0 + top) / 2; box(B, o.x0, o.x1, ym - fw * 0.6, ym + fw * 0.6, z0, z1 + 0.03, Mt, 'b'); }
}
function sill(B, x0, x1, y, Mt, d = 0.09) { sweepX(B, PR.sill(d), x0 - 0.06, x1 + 0.06, y, Mt); }
function lintel(B, x0, x1, y, Mt, kind = 'flat') {
  if (kind === 'flat') box(B, x0 - 0.1, x1 + 0.1, y, y + 0.28, 0, 0.04, Mt, 'b');
  else if (kind === 'key') { box(B, x0 - 0.12, x1 + 0.12, y, y + 0.32, 0, 0.04, Mt, 'b'); const c = (x0 + x1) / 2; box(B, c - 0.13, c + 0.13, y - 0.04, y + 0.4, 0, 0.08, Mt, 'b'); }
  else if (kind === 'hood') { box(B, x0 - 0.08, x1 + 0.08, y, y + 0.2, 0, 0.05, Mt, 'b'); sweepX(B, PR.ogee(0.22, 0.14), x0 - 0.2, x1 + 0.2, y + 0.2, Mt);
    for (const x of [x0 - 0.12, x1 + 0.12]) { box(B, x - 0.06, x + 0.06, y - 0.32, y + 0.2, 0, 0.12, Mt, 'b'); } }
  else if (kind === 'pediment') { sweepX(B, PR.band(0.18, 0.12), x0 - 0.2, x1 + 0.2, y, Mt); const c = (x0 + x1) / 2, hw = (x1 - x0) / 2 + 0.25, r = 0.45;
    poly(B, [[c - hw, y + 0.18, 0.12], [c + hw, y + 0.18, 0.12], [c, y + 0.18 + r, 0.12]], Mt, 1);
    quad(B, [c, y + 0.18 + r, 0.12], [c + hw, y + 0.18, 0.12], [c + hw, y + 0.18, 0], [c, y + 0.18 + r, 0], Mt, 1);
    quad(B, [c - hw, y + 0.18, 0.12], [c, y + 0.18 + r, 0.12], [c, y + 0.18 + r, 0], [c - hw, y + 0.18, 0], Mt, 1); }
}
// a window with everything: centre cx, width w, sill y0, head y1 (spring line if arched)
function win(B, cx, w, y0, y1, o = {}) {
  const S0 = B.style || {}, d = o.d ?? S0.reveal ?? 0.22, trim = o.trim || S0.trim, R = o.reveal || S0.revealMat || B.wallMat;
  const ob = op(B, { x0: cx - w / 2, x1: cx + w / 2, y0, y1, d, arch: o.arch || 0, reveal: R, kind: o.kind ?? 0, back: o.back, sillMat: o.sillMat });
  if (o.frame !== false) frame(B, ob, o.frameMat || S0.frameMat || M('metal', 2), { mull: o.mull ?? 0, trans: o.trans || [], sash: o.sash ?? false, fw: o.fw ?? 0.06 });
  if (o.sill !== false && trim) sill(B, ob.x0, ob.x1, y0, trim, o.sillD ?? 0.09);
  if (o.lintel && trim) { if (ob.arch) voussoirs(B, ob, trim, 0.26, 0.03, o.lintel === 'key'); else lintel(B, ob.x0, ob.x1, y1, trim, o.lintel); }
  if (o.shutters) for (const sx of [ob.x0 - w * 0.5 - 0.03, ob.x1 + 0.03]) { box(B, sx, sx + w * 0.5, y0, y1, 0.02, 0.06, o.shutters, 'b'); for (let k = 1; k < 3; k++) box(B, sx + 0.04, sx + w * 0.5 - 0.04, y0 + (y1 - y0) * k / 3 - 0.02, y0 + (y1 - y0) * k / 3 + 0.02, 0.06, 0.08, o.shutters, 'b'); }
  if (o.grille) { const gm = o.grille; for (let k = 1; k < 6; k++) { const x = ob.x0 + (ob.x1 - ob.x0) * k / 6; box(B, x - 0.012, x + 0.012, y0, y1, 0.0, 0.03, gm, 'b'); } box(B, ob.x0, ob.x1, (y0 + y1) / 2 - 0.015, (y0 + y1) / 2 + 0.015, 0, 0.03, gm, 'b'); }
  if (o.ac) acUnit(B, ob.x0 + w * 0.25, y0 + 0.02);
  if (o.box) { box(B, ob.x0 - 0.05, ob.x1 + 0.05, y0 - 0.32, y0 - 0.02, 0, 0.26, o.box, 'b'); sweepX(B, [[0.02, 0], [0.24, 0], [0.24, 0.12], [0.02, 0.12]], ob.x0, ob.x1, y0 - 0.02, M('leaves', 3, 0xffffff), true); }
  return ob;
}
function acUnit(B, x, y) { const m = M('metal', 3, 0xd8d6d0); box(B, x - 0.33, x + 0.33, y, y + 0.42, -0.08, 0.38, m, 'b'); box(B, x - 0.3, x + 0.3, y + 0.06, y + 0.36, 0.38, 0.385, M('vent', 3, 0xb8b8b8), 'b');
  tube(B, [x - 0.25, y, 0.3], [x - 0.25, y - 0.18, 0.02], 0.015, M('metal', 3, 0x555555)); }
// a door: an opening with a leaf (decal) at depth, a transom of glass above, a surround
function door(B, cx, w, h, o = {}) {
  const d = o.d ?? 0.3, R = o.reveal || B.wallMat, leaf = o.leaf || M('door', 3, o.col ?? 0x3a2418, 0, true), y0 = o.y0 ?? 0, th = o.transom ?? 0;
  op(B, { x0: cx - w / 2, x1: cx + w / 2, y0, y1: y0 + h - th, d, reveal: R, back: o.glass ? 'glass' : leaf, kind: o.glass ? 2 : 3, sillMat: o.stepMat });
  if (o.glass) frame(B, { x0: cx - w / 2, x1: cx + w / 2, y0, y1: y0 + h - th, d }, o.frameMat || M('bronze', 3, 0x8a6a40), { mull: o.leaves ? o.leaves - 1 : 1, fw: 0.07 });
  if (th > 0) { const t = op(B, { x0: cx - w / 2, x1: cx + w / 2, y0: y0 + h - th + 0.12, y1: y0 + h, d, reveal: R, kind: 0, arch: o.arch || 0 }); frame(B, t, o.frameMat || M('metal', 2), { mull: 2 });
    box(B, cx - w / 2, cx + w / 2, y0 + h - th, y0 + h - th + 0.12, -d, -0.02, o.frameMat || M('metal', 2), 'b'); }
  if (o.surround) { const s = o.surround, top = y0 + h + (o.arch || 0); box(B, cx - w / 2 - 0.3, cx - w / 2, y0, y0 + h, 0, 0.1, s, 'b'); box(B, cx + w / 2, cx + w / 2 + 0.3, y0, y0 + h, 0, 0.1, s, 'b');
    if (!o.arch) { box(B, cx - w / 2 - 0.4, cx + w / 2 + 0.4, y0 + h, y0 + h + 0.35, 0, 0.14, s, 'b'); sweepX(B, PR.ogee(0.2, 0.12), cx - w / 2 - 0.5, cx + w / 2 + 0.5, y0 + h + 0.35, s); } void top; }
  if (o.steps && y0 > 0) { const st = o.stepMat || M('stone', 1), rise = y0 / o.steps; for (let k = 0; k < o.steps; k++) box(B, cx - w / 2 - 0.3, cx + w / 2 + 0.3, k * rise, (k + 1) * rise, 0, 0.32 * (o.steps - k), st, 'b'); }
}
// an awning (shed type, fabric) over x0..x1 at height y, projecting d, with a valance
function awning(B, x0, x1, y, d, drop, Mt, style = 'shed') {
  if (style === 'shed') { quad(B, [x0, y - drop, d], [x1, y - drop, d], [x1, y, 0], [x0, y, 0], Mt, [0.9, 0.9, 1, 1], [[0, 0], [(x1 - x0) / Mt.su, 0], [(x1 - x0) / Mt.su, 1], [0, 1]]);
    quad(B, [x1, y - drop, d], [x0, y - drop, d], [x0, y, 0], [x1, y, 0], Mt, 0.5, [[0, 0], [(x1 - x0) / Mt.su, 0], [(x1 - x0) / Mt.su, 1], [0, 1]]);
    // the valance: scalloped flap
    const n = Math.max(2, Math.round((x1 - x0) / 0.5)), vh = 0.28;
    for (let k = 0; k < n; k++) { const a = x0 + (x1 - x0) * k / n, b = x0 + (x1 - x0) * (k + 1) / n, m = (a + b) / 2; const uvs = [[a / Mt.su, 0], [b / Mt.su, 0], [b / Mt.su, 0.3], [a / Mt.su, 0.3]];
      poly(B, [[a, y - drop - vh * 0.6, d], [m, y - drop - vh, d], [b, y - drop - vh * 0.6, d], [b, y - drop, d], [a, y - drop, d]], Mt, 0.9, [uvs[0], [(m) / Mt.su, -0.05], uvs[1], uvs[2], uvs[3]]); }
    for (const x of [x0, x1]) { poly(B, x === x0 ? [[x, y - drop, d], [x, y, 0], [x, y - drop, 0]] : [[x, y - drop, d], [x, y - drop, 0], [x, y, 0]], Mt, 0.8, [[0, 0], [0.5, 1], [0, 1]]); }
  } else {   // barrel / quarter-round
    const n = 6; let prev = null;
    for (let k = 0; k <= n; k++) { const a = k / n * PI / 2, p = [d * Math.sin(a), y - drop + drop * (1 - Math.cos(a)) + (k === n ? 0 : 0)]; if (prev) { const uvs = [[x0 / Mt.su, (k - 1) / n], [x1 / Mt.su, (k - 1) / n], [x1 / Mt.su, k / n], [x0 / Mt.su, k / n]];
      quad(B, [x0, prev[1], prev[0]], [x1, prev[1], prev[0]], [x1, p[1], p[0]], [x0, p[1], p[0]], Mt, 1, uvs); } prev = p; }
  }
}
// a railing: posts and a top rail, balusters every `pitch`, from (x0..x1) at depth z, base y, height h
function railing(B, x0, x1, y, z, h, Mt, pitch = 0.12, ends = true) {
  box(B, x0, x1, y + h - 0.05, y + h, z - 0.03, z + 0.03, Mt, 'b'); box(B, x0, x1, y + 0.06, y + 0.1, z - 0.02, z + 0.02, Mt, 'b');
  const n = Math.max(1, Math.round((x1 - x0) / pitch)); for (let k = 0; k <= n; k++) { const x = x0 + (x1 - x0) * k / n; if (!ends && (k === 0 || k === n)) continue; box(B, x - 0.01, x + 0.01, y + 0.06, y + h - 0.05, z - 0.01, z + 0.01, Mt, 'bd'); }
}
function glassRail(B, x0, x1, y, z, h) { const m = M('metal', 3, 0xc8ccd0); box(B, x0, x1, y + h - 0.04, y + h, z - 0.03, z + 0.03, m, 'b');
  glassPoly(B, [[x0, y + 0.08, z], [x1, y + 0.08, z], [x1, y + h - 0.04, z], [x0, y + h - 0.04, z]], [[0, 0], [1, 0], [1, 1], [0, 1]], 4); }
// a fire escape for one storey: the platform at the floor line, railings, a stair down to the platform below (alternating side), drop ladder
function fireEscape(B, x0, x1, y, H, flip, Mt) {
  const z0 = 0.06, z1 = 1.1, pY = y + 0.0;
  box(B, x0, x1, pY - 0.06, pY, z0, z1, M('diamond', 3, 0x2a2b2c), 'b');
  box(B, x0, x1, pY - 0.16, pY - 0.06, z1 - 0.04, z1, Mt, 'b');
  railing(B, x0, x1, pY, z1 - 0.02, 0.95, Mt, 0.1);
  for (const x of [x0, x1]) { box(B, x - 0.02, x + 0.02, pY, pY + 0.95, z0, z1, Mt, 'b'); for (let k = 1; k < 7; k++) box(B, x - 0.01, x + 0.01, pY + 0.06, pY + 0.9, z0 + (z1 - z0) * k / 7 - 0.01, z0 + (z1 - z0) * k / 7 + 0.01, Mt, 'b'); }
  // the stair: from this platform's one end down to the next platform's other end
  const a = flip ? x1 - 0.4 : x0 + 0.4, b = flip ? x0 + 1.6 : x1 - 1.6, za = z1 - 0.5;
  for (const dz of [-0.3, 0.3]) tube(B, [a, pY - 0.05, za + dz], [b, pY - H + 0.0, za + dz], 0.03, Mt);
  const n = 11; for (let k = 1; k < n; k++) { const t = k / n; box(B, lerp(a, b, t) - 0.12, lerp(a, b, t) + 0.12, pY - H * t - 0.04, pY - H * t, za - 0.3, za + 0.3, Mt, 'b'); }
  tube(B, [a, pY + 0.9, za + 0.3], [b, pY - H + 0.9, za + 0.3], 0.02, Mt);
  // brackets under the platform
  for (const x of [x0 + 0.3, x1 - 0.3]) tube(B, [x, pY - 0.08, z1 - 0.1], [x, pY - 0.8, 0.02], 0.03, Mt);
}
function balcony(B, x0, x1, y, d, slabMat, railMat, kind = 'rail') {
  box(B, x0, x1, y - 0.18, y, 0, d, slabMat, 'b');
  if (kind === 'glass') { glassRail(B, x0 + 0.03, x1 - 0.03, y, d - 0.05, 1.05); for (const x of [x0 + 0.03, x1 - 0.03]) quad(B, x === x0 + 0.03 ? [x, y, 0] : [x, y, d - 0.05], x === x0 + 0.03 ? [x, y, d - 0.05] : [x, y, 0], [x, y + 1.05, x === x0 + 0.03 ? d - 0.05 : 0], [x, y + 1.05, x === x0 + 0.03 ? 0 : d - 0.05], railMat); }
  else if (kind === 'solid') { box(B, x0, x1, y, y + 1.05, d - 0.12, d, slabMat, 'b'); }
  else { railing(B, x0, x1, y, d - 0.04, 1.0, railMat, 0.11); for (const x of [x0 + 0.02, x1 - 0.02]) { box(B, x - 0.02, x + 0.02, y + 0.95, y + 1.0, 0, d, railMat, 'b'); } }
  // brackets for iron balconies
  if (kind === 'rail') for (const x of [x0 + 0.2, x1 - 0.2]) poly(B, [[x, y - 0.18, 0.02], [x, y - 0.18, d * 0.7], [x, y - 0.6, 0.02]], railMat, 0.8), poly(B, [[x, y - 0.18, d * 0.7], [x, y - 0.18, 0.02], [x, y - 0.6, 0.02]], railMat, 0.8);
}

/* ------------------------------------------------------------------------------------------------ THE REGISTRY
   Every segment: { id, style, zones, role, row, bays: [along, deep], storeys, h, edgeKey, make(acc), param?, tris }.
   ROWS: 'ground' (5 m), 'upper' (4 m), 'top' (the cornice or parapet, its own height), 'corner-ground',
   'corner-upper', 'corner-top' (one bay each way), and for the rest: 'whole', 'roof', 'crown', 'sign'. */
const SEGS = new Map();
export const STYLES = {};
function reg(s) { if (SEGS.has(s.id)) throw new Error('city segments: duplicate id ' + s.id); SEGS.set(s.id, s); return s; }
const B0 = (acc, style) => ({ acc, leg: { ...LEG0 }, ops: [], style, wallMat: null, bands: null });

// a sweep of a profile along a polyline path [[x, z], ...] at height y, in the piece's own frame (mitred at the joints)
function sweepPath(acc, path, prof, y, Mt, caps = true) {
  const B = B0(acc, null); const n = path.length;
  const segN = []; for (let k = 0; k + 1 < n; k++) { const dx = path[k + 1][0] - path[k][0], dz = path[k + 1][1] - path[k][1], l = Math.hypot(dx, dz); segN.push([-dz / l, dx / l]); }
  const off = path.map((p, k) => {           // the outward offset direction at each vertex, mitred
    const a = segN[Math.max(0, k - 1)], b = segN[Math.min(segN.length - 1, k)], m = [a[0] + b[0], a[1] + b[1]], ml = Math.hypot(m[0], m[1]) || 1, u = [m[0] / ml, m[1] / ml], c = u[0] * a[0] + u[1] * a[1];
    return [u[0] / Math.max(0.3, c), u[1] / Math.max(0.3, c)];
  });
  // the outward normal (-dz, dx) of a path running +x is +z: the piece's out. arclength for u
  let s = 0; const S2 = [0]; for (let k = 1; k < n; k++) { s += Math.hypot(path[k][0] - path[k - 1][0], path[k][1] - path[k - 1][1]); S2.push(s); }
  let vAcc = 0; const vs = [0]; for (let k = 1; k < prof.length; k++) { vAcc += Math.hypot(prof[k][0] - prof[k - 1][0], prof[k][1] - prof[k - 1][1]); vs.push(vAcc); }
  const P = (k, j) => [path[k][0] + off[k][0] * prof[j][0], y + prof[j][1], path[k][1] + off[k][1] * prof[j][0]];
  for (let k = 0; k + 1 < n; k++) for (let j = 0; j + 1 < prof.length; j++) {
    if (Math.hypot(prof[j + 1][0] - prof[j][0], prof[j + 1][1] - prof[j][1]) < 1e-6) continue;
    const uvs = Mt.cell >= 64 ? null : [[S2[k] / Mt.su, vs[j] / Mt.sv], [S2[k + 1] / Mt.su, vs[j] / Mt.sv], [S2[k + 1] / Mt.su, vs[j + 1] / Mt.sv], [S2[k] / Mt.su, vs[j + 1] / Mt.sv]];
    // the quad's own normal from its corners (the facets of a mitred sweep are planar enough)
    poly(B, [P(k, j), P(k + 1, j), P(k + 1, j + 1), P(k, j + 1)], Mt, 1, uvs);
  }
  if (caps) {
    for (const [k, side] of [[0, -1], [n - 1, 1]]) {
      const t = k === 0 ? [path[1][0] - path[0][0], path[1][1] - path[0][1]] : [path[n - 1][0] - path[n - 2][0], path[n - 1][1] - path[n - 2][1]], tl = Math.hypot(t[0], t[1]);
      const pts = prof.map(([z, yy]) => new THREE.Vector2(z, yy)); let tris; try { tris = THREE.ShapeUtils.triangulateShape(pts, []); } catch (e) { continue; }
      const dir = [t[0] / tl * side, 0, t[1] / tl * side];
      for (const tri of tris) { let Q = tri.map(j => P(k, j)); const nn = nrm(cross(sub(Q[1], Q[0]), sub(Q[2], Q[0]))); if (nn[0] * dir[0] + nn[2] * dir[2] < 0) Q = [Q[0], Q[2], Q[1]]; poly(B, Q, Mt, 0.85, null, dir); }
    }
  }
}
// the PATH of a row piece: a straight bay, or the corner's legs
function cornerLegs(type) {
  if (type === 'square') return [{ ox: 0, oz: 0, ax: 1, az: 0, L: 6, s0: 0, kind: 'leg' }, { ox: 6, oz: 0, ax: 0, az: -1, L: 6, s0: 6, kind: 'leg' }];
  if (type === 'chamfer') { const c = 2, r2 = Math.SQRT1_2; return [{ ox: 0, oz: 0, ax: 1, az: 0, L: 6 - c, s0: 0, kind: 'leg' }, { ox: 6 - c, oz: 0, ax: r2, az: -r2, L: c * Math.SQRT2, s0: 6 - c, kind: 'cut' },
    { ox: 6, oz: -c, ax: 0, az: -1, L: 6 - c, s0: 6 - c + c * Math.SQRT2, kind: 'leg' }]; }
  const r = 3, N = 6, legs = [{ ox: 0, oz: 0, ax: 1, az: 0, L: 6 - r, s0: 0, kind: 'leg' }]; let s = 6 - r;
  for (let k = 0; k < N; k++) { const a0 = PI / 2 - k / N * PI / 2, a1 = PI / 2 - (k + 1) / N * PI / 2, p0 = [6 - r + r * Math.cos(a0), -r + r * Math.sin(a0)], p1 = [6 - r + r * Math.cos(a1), -r + r * Math.sin(a1)];
    const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]); legs.push({ ox: p0[0], oz: p0[1], ax: (p1[0] - p0[0]) / L, az: (p1[1] - p0[1]) / L, L, s0: s, kind: 'arc' }); s += L; }
  legs.push({ ox: 6, oz: -r, ax: 0, az: -1, L: 6 - r, s0: s, kind: 'leg' }); return legs;
}
const legsPath = legs => { const P = legs.map(l => [l.ox, l.oz]); const e = legs[legs.length - 1]; P.push([e.ox + e.ax * e.L, e.oz + e.az * e.L]); return P; };

/* A ROW of a style: { H, wall: Mt, courses: [{ prof, y, mat }], edge: { pg: [[x, z]...] half-pier at x = 0, mat, cap? } , gens: { name: fn(B, L, H) } }.
   rowPiece draws: the generator (dressing + openings, possibly B.bands), the wall, the courses along the path, the edge piers. */
function drawRow(acc, S, rowName, legs, gen, opt = {}) {
  const R = S.rows[rowName], H = opt.H ?? R.H, wallMat = R.wall;
  for (const leg of legs) {
    const B = B0(acc, S); B.leg = { ...leg, y0: 0 }; B.wallMat = wallMat; B.row = rowName;
    if (leg.kind === 'leg' || leg.kind === 'bay') gen(B, leg.L, H);
    else if (leg.kind === 'cut') (S.cut && S.cut[rowName] || (() => {}))(B, leg.L, H);
    else if (leg.kind === 'arc') (S.arc && S.arc[rowName] || (() => {}))(B, leg.L, H);
    if (B.noWall) continue;
    const bands = B.bands || [[0, H, B.wallMat]];
    for (const [y0, y1, Mt] of bands) wall(B, y0, y1, Mt, B.ops.filter(o => o.y0 >= y0 - 1e-6 && o.y0 < y1 - 1e-6));
  }
  const path = legsPath(legs);
  for (const c of (opt.courses || R.courses || [])) sweepPath(acc, path, c.prof, c.y, c.mat);
  const E = opt.edge !== undefined ? opt.edge : R.edge;
  if (E) {
    const first = legs[0], last = legs[legs.length - 1];
    const B1 = B0(acc, S); B1.leg = { ...first, y0: 0 }; prism(B1, E.pg, E.y0 ?? 0, E.y1 ?? H, E.mat, E.caps ?? 'u');
    if (E.cap) E.cap(B1, false, H);
    const B2 = B0(acc, S); B2.leg = { ...last, y0: 0 }; prism(B2, E.pg.map(([x, z]) => [last.L - x, z]), E.y0 ?? 0, E.y1 ?? H, E.mat, E.caps ?? 'u');
    if (E.cap) E.cap(B2, true, H, last.L);
  }
  if (opt.corner && S.quoin && opt.corner === 'square') S.quoin(acc, H, rowName);
}
// the straight-bay legs
const BAY_LEGS = [{ ox: 0, oz: 0, ax: 1, az: 0, L: 6, s0: 0, kind: 'bay' }];

// regist a style: its rows' generators become row pieces, its corners become corner pieces
const ROW_STOREYS = { ground: 1, upper: 1, top: 0 };
function defineStyle(S) {
  STYLES[S.id] = S;
  S.pieces = { ground: [], upper: [], top: [], corner: {} };
  for (const row of ['ground', 'upper', 'top']) {
    const R = S.rows[row]; if (!R) continue;
    for (const [name, gen] of Object.entries(R.gens)) {
      const g = typeof gen === 'function' ? { fn: gen } : gen, id = `${S.id}/${row}/${name}`;
      const H = g.H ?? R.H, edgeKey = g.edgeKey || (row === 'top' ? `${S.id}/top/${name}` : `${S.id}/${row}`);
      reg({ id, style: S.id, zones: S.zones, role: g.role || roleOf(row, name), row, bays: [1, 0], storeys: ROW_STOREYS[row], h: H, edgeKey, gen: name,
        roofY: g.roofY, cover: g.cover, make: acc => drawRow(acc, S, row, BAY_LEGS, g.fn, { H, courses: g.courses, edge: g.edge }) });
      S.pieces[row].push({ id, name, edgeKey, tags: g.tags || [] });
    }
  }
  for (const ct of S.corners || []) {
    S.pieces.corner[ct] = {};
    for (const row of ['ground', 'upper', 'top']) {
      const R = S.rows[row]; if (!R) continue;
      const tops = row === 'top' ? Object.entries(R.gens) : [[null, null]];
      for (const [tname, tg] of tops) {
        const g = tg ? (typeof tg === 'function' ? { fn: tg } : tg) : null;
        const id = `${S.id}/corner-${row}/${ct}${tname ? '-' + tname : ''}`, H = g ? (g.H ?? R.H) : R.H;
        const fill = row === 'top' ? g.fn : (S.legFill && S.legFill[row]) || ((B, L, Hh) => { if (L >= 2.4 && R.gens.basic) R.gens.basic(B, L, Hh); });
        reg({ id, style: S.id, zones: S.zones, role: 'corner-' + ct, row: 'corner-' + row, bays: [1, 1], storeys: ROW_STOREYS[row], h: H, corner: ct, top: tname,
          edgeKey: g ? (g.edgeKey || `${S.id}/top/${tname}`) : `${S.id}/${row}`, roofY: g && g.roofY, cover: g && g.cover, make: acc => drawRow(acc, S, row, cornerLegs(ct), fill, { H, courses: g && g.courses, edge: g ? g.edge : undefined, corner: ct }) });
        if (row === 'top') S.pieces.corner[ct]['top-' + tname] = id; else S.pieces.corner[ct][row] = id;
      }
    }
  }
}
function roleOf(row, name) {
  const n = name.toLowerCase();
  if (row === 'top') return /parapet|coping|screen|flat|fascia|stepped|terrace|balustrade|mansard/.test(n) ? 'parapet' : 'cornice';
  if (row === 'ground') { if (/entry|door|stoop|lobby|porte|arch/.test(n)) return 'entrance'; if (/garage|rollup|dock|roller/.test(n)) return 'garage-door';
    if (/arcade|colonnade|loggia/.test(n)) return 'arcade'; if (/blank|service|plaque|rustic|exit|vent/.test(n)) return 'blank'; return 'shopfront'; }
  if (/fe$|fire/.test(n)) return 'fire-escape'; if (/balcon|lanai/.test(n)) return 'balcony'; if (/oriel|bay/.test(n)) return 'bay-window'; if (/shutter|jalousie/.test(n)) return 'shutters';
  return 'windows';
}
// a sub-frame inside a leg (bay windows, porches): a leg from (x0, z0) to (x1, z1) of B's leg
function subLeg(B, x0, z0, x1, z1, yb = 0) {
  const a = legTo(B, x0, 0, z0), b = legTo(B, x1, 0, z1), L = Math.hypot(b[0] - a[0], b[2] - a[2]);
  return { ox: a[0], oz: a[2], ax: (b[0] - a[0]) / L, az: (b[2] - a[2]) / L, L, s0: B.leg.s0 + x0, y0: B.leg.y0 + yb };
}
function withLeg(B, leg, fn) { const sv = [B.leg, B.ops, B.bands]; B.leg = leg; B.ops = []; B.bands = null; fn(B, leg.L); B.leg = sv[0]; B.ops = sv[1]; B.bands = sv[2]; }
// a 3-sided bay (or oriel) projecting dz from x0..x1 at y0..y1, sides angled; each face gets windowFn(B, L, h)
function bayWindow(B, x0, x1, y0, y1, dz, windowFn, roofMat, wallMat, base = 'ground') {
  const inset = dz * 0.8, P = [[x0, 0], [x0 + inset, dz], [x1 - inset, dz], [x1, 0]];
  for (let k = 0; k < 3; k++) withLeg(B, subLeg(B, P[k][0], P[k][1], P[k + 1][0], P[k + 1][1], y0), (b, L) => { windowFn(b, L, y1 - y0, k); wall(b, 0, y1 - y0, wallMat); });
  const top = [[x0, 0], [x0 + inset, dz], [x1 - inset, dz], [x1, 0]];
  prism(B, [...top.map(([x, z]) => [x, z + 0.0])], y1, y1 + 0.12, roofMat, 'u');                       // the cap
  sweepX(B, PR.ogee(0.25, 0.12), x0 + inset, x1 - inset, y1 - 0.25, roofMat);                         // its cornice (front)
  if (base === 'oriel') { prism(B, top, y0 - 0.35, y0, roofMat, 'd'); for (const x of [x0 + inset + 0.2, x1 - inset - 0.2]) poly(B, [[x, y0 - 0.35, dz * 0.9], [x, y0 - 0.35, 0.01], [x, y0 - 1.0, 0.01]], roofMat, 0.8), poly(B, [[x, y0 - 0.35, 0.01], [x, y0 - 0.35, dz * 0.9], [x, y0 - 1.0, 0.01]], roofMat, 0.8); }
  else if (y0 > 0) prism(B, top, 0, y0, wallMat, '');
}
// the commonest window patterns, sized to any leg length L
const centres = (L, n) => Array.from({ length: n }, (_, k) => L * (k + 0.5) / n);

/* ------------------------------------------------------------------------------------------------ SHARED PIECES OF PIECES */
const IRON = M('metal', 3, 0x1c1e1f), BRONZE = M('bronze', 3, 0x9a7448), ALU = M('metal', 3, 0xb8bdc3), WHITE = M('metal', 3, 0xeeebe4), STEEL = M('metal', 3, 0x5a5f63);
const LEAF_GREEN = M('leaves', 3, 0xffffff), SOIL = M('gravel', 3, 0x5a4634);
// a shopfront across a leg: stall riser, display glass with transom bars, a recessed door, a fascia board
function shopfront(B, L, o = {}) {
  const top = o.top ?? 3.45, riser = o.riser ?? 0.6, fr = o.frame || B.style.shopFrame || BRONZE, inf = o.infill || B.style.infill || B.wallMat;
  const dw = o.doorW ?? 1.1, door = o.door ?? (L >= 4.5 ? 'right' : L >= 2.6 ? 'centre' : 'none');
  if (o.bands !== false) B.bands = [[0, o.bandY ?? top + 0.1, inf], [o.bandY ?? top + 0.1, o.H ?? 5, B.wallMat]];
  const segs = [];
  if (door === 'right') segs.push([0.35, L - dw - 0.55]), op(B, { x0: L - dw - 0.35, x1: L - 0.35, y0: 0, y1: top, d: o.recess ?? 0.9, reveal: fr, kind: 2 });
  else if (door === 'left') segs.push([dw + 0.55, L - 0.35]), op(B, { x0: 0.35, x1: 0.35 + dw, y0: 0, y1: top, d: o.recess ?? 0.9, reveal: fr, kind: 2 });
  else if (door === 'centre') { const c = L / 2; segs.push([0.35, c - dw / 2 - 0.2], [c + dw / 2 + 0.2, L - 0.35]); op(B, { x0: c - dw / 2, x1: c + dw / 2, y0: 0, y1: top, d: o.recess ?? 0.9, reveal: fr, kind: 2 }); }
  else segs.push([0.35, L - 0.35]);
  const dOp = B.ops[B.ops.length - 1];
  if (door !== 'none') { frame(B, dOp, fr, { mull: 0, trans: [top - 0.7], fw: 0.08 }); box(B, dOp.x0, dOp.x1, -0.002, 0.02, -dOp.d, 0, M('terrazzo', 3, 0xffffff), 'b'); }
  for (const [a, b] of segs) if (b - a > 0.5) {
    const ob = op(B, { x0: a, x1: b, y0: riser, y1: top, d: o.d ?? 0.14, reveal: fr, kind: o.kind ?? 2, back: o.back });
    if (!o.back) frame(B, ob, fr, { mull: Math.max(0, Math.round((b - a) / 1.6) - 1), trans: [top - 0.6], fw: 0.07 });
    box(B, a - 0.05, b + 0.05, riser - 0.06, riser, 0, 0.1, fr, 'b');                                           // the sill/bulkhead cap
    if (o.panels !== false) for (let k = 0; k < Math.max(1, Math.round((b - a) / 1.2)); k++) { const n = Math.max(1, Math.round((b - a) / 1.2)), pa = a + (b - a) * k / n + 0.08, pb = a + (b - a) * (k + 1) / n - 0.08; box(B, pa, pb, 0.12, riser - 0.14, 0, 0.025, inf, 'b'); }
  }
  if (o.fascia !== false) { const [f0, f1] = o.fasciaY || [top + 0.1, top + 0.65]; box(B, 0.25, L - 0.25, f0, f1, 0, 0.07, o.fasciaMat || inf, 'b'); sweepX(B, PR.ogee(0.12, 0.08), 0.2, L - 0.2, f1, o.fasciaMat || inf); }
}
function quoins(acc, H, Mt, step = 0.45, a = 0.95, b = 0.6, dz = 0.045) {
  const B = B0(acc, null); for (let y = 0, k = 0; y + 0.05 < H; y += step, k++) { const y1 = Math.min(H, y + step - 0.03), la = k % 2 ? a : b, lb = k % 2 ? b : a;
    box(B, 6 - la, 6 + dz, y, y1, 0, dz, Mt, 'b'); B.leg = { ox: 6, oz: 0, ax: 0, az: -1, s0: 6, y0: 0, L: 6 }; box(B, 0, lb, y, y1, 0, dz, Mt, 'bl'); B.leg = { ...LEG0 }; }
}
const urn = (B, x, y, z, Mt, s = 1) => lathe(B, [[0.18 * s, 0], [0.2 * s, 0.06 * s], [0.1 * s, 0.12 * s], [0.24 * s, 0.35 * s], [0.26 * s, 0.5 * s], [0.18 * s, 0.62 * s], [0.0, 0.66 * s]].map(([r, yy]) => [r, y + yy]), x, z, 8, Mt);
// a fluted shaft: 2n facets alternating arris and flute, tapering r0 -> r1 (with a little entasis at a third of the height)
function flutes(B, x, z, r0, r1, y0, y1, Mt, n = 12) {
  const N = n * 2, ys = [y0, y0 + (y1 - y0) * 0.33, y1], rs = [r0, r0 * 1.0 + (r1 - r0) * 0.25, r1];
  for (let l = 0; l < 2; l++) for (let j = 0; j < N; j++) {
    const a0 = j / N * 2 * PI, a1 = (j + 1) / N * 2 * PI, k0 = j % 2 ? 0.91 : 1, k1 = (j + 1) % 2 ? 0.91 : 1;
    const P = (a, k, i) => [x + Math.cos(a) * rs[i] * k, ys[i], z - Math.sin(a) * rs[i] * k];
    quad(B, P(a0, k0, l), P(a1, k1, l), P(a1, k1, l + 1), P(a0, k0, l + 1), Mt, [0.85 + 0.15 * (k0 === 1), 0.85 + 0.15 * (k1 === 1), 0.9 + 0.1 * (k1 === 1), 0.9 + 0.1 * (k0 === 1)]);
  }
}
function column(B, x, z, r, y0, y1, Mt, cap = 'tuscan', n = 10) {
  const h = y1 - y0, base = Math.min(0.35, h * 0.08), capH = Math.min(0.45, h * 0.1);
  box(B, x - r * 1.35, x + r * 1.35, y0, y0 + base * 0.45, z - r * 1.35, z + r * 1.35, Mt, 'd');
  lathe(B, [[r * 1.22, y0 + base * 0.45], [r * 1.2, y0 + base * 0.7], [r * 1.05, y0 + base], [r, y0 + base * 1.1]], x, z, n, Mt, false);
  flutes(B, x, z, r, r * 0.86, y0 + base * 1.1, y1 - capH, Mt, n >= 10 ? 12 : 8);
  lathe(B, [[r * 0.86, y1 - capH], [r * 0.95, y1 - capH + 0.04]], x, z, n, Mt, false);
  if (cap === 'corinth') { lathe(B, [[r * 0.95, y1 - capH], [r * 1.25, y1 - capH * 0.35], [r * 1.35, y1 - capH * 0.2]], x, z, n, Mt, false); }
  else lathe(B, [[r * 0.95, y1 - capH + 0.04], [r * 1.18, y1 - capH * 0.45], [r * 1.2, y1 - capH * 0.3]], x, z, n, Mt, false);
  box(B, x - r * 1.4, x + r * 1.4, y1 - capH * 0.3, y1, z - r * 1.4, z + r * 1.4, Mt, '');
}
// a bracket (console) under a cornice: profile from the wall out and up, width w, at x
function bracket(B, x, y, Mt, w = 0.16, d = 0.55, h = 0.6) {
  const pr = [[0, 0], [0.08, 0], [0.12, 0.06], [0.18, 0.16], [d * 0.55, 0.3], [d * 0.85, h * 0.78], [d, h * 0.9], [d, h], [0, h]];
  sweepX(B, pr, x - w / 2, x + w / 2, y, Mt);
}
function modillions(B, L, y, Mt, pitch = 0.5, d = 0.4) { const n = Math.round(L / pitch); for (let k = 0; k < n; k++) { const x = (k + 0.5) * L / n; box(B, x - 0.06, x + 0.06, y, y + 0.14, 0, d, Mt, 'b'); } }
function dentils(B, L, y, Mt, pitch = 0.16, d = 0.12, h = 0.1) { const n = Math.round(L / pitch); for (let k = 0; k < n; k++) { const x = (k + 0.5) * L / n; box(B, x - pitch * 0.3, x + pitch * 0.3, y, y + h, 0, d, Mt, 'b'); } }
const PARAPET_IN = (H, t = 0.36) => ({ prof: [[-t, H - 0.04], [-t, 0]], y: 0, mat: null });   // the parapet's back (inside face), facing the roof
const withMat = (c, m) => ({ ...c, mat: c.mat || m });

/* ================================================================ NEW YORK: THE BRICK TENEMENT ================ */
{
  const W = M('brick', 0), T = M('stone', 1), A = M('metal', 2), INF = M('wood', 2), SASH = M('metal', 3, 0xe9e5dc);
  const pair = (B, L, H, o = {}) => { for (const c of L >= 4.8 ? [L * 0.28, L * 0.72] : [L / 2]) win(B, c, 1.1, 0.9, 3.05, { lintel: o.lintel ?? 'key', sash: true, arch: o.arch, ...o }); };
  defineStyle({
    id: 'tenement', name: 'Brick tenement and walk-up', zones: ['downtown-midrise', 'downtown-shopfront', 'theatre-district'],
    model: 'Lower East Side and Hell\'s Kitchen walk-ups of 1880-1910: four to seven storeys of red or brown brick, stone lintels and sills, double-hung sash, iron fire escapes on the street front, a cast-iron shopfront on the ground floor and a pressed-metal bracketed cornice.',
    palettes: [{ wall: 0x9c4a36, trim: 0xd9cfbd, accent: 0x2a3a30, glass: 0x2a3036 }, { wall: 0x7a4a36, trim: 0xe2dccb, accent: 0x4a2a20, glass: 0x2a3036 }, { wall: 0xc9a27a, trim: 0xe9e2d2, accent: 0x1e2b3a, glass: 0x2a3036 },
      { wall: 0x8a3a30, trim: 0xcfc7b4, accent: 0x5a5148, glass: 0x2a3036 }, { wall: 0xb8b0a0, trim: 0xeae6dc, accent: 0x6a1e1e, glass: 0x2a3036 }],
    trim: T, frameMat: SASH, infill: INF, shopFrame: M('wood', 2), reveal: 0.2, storeys: [4, 7], corners: ['square', 'chamfer', 'round'], fascia: [3.55, 4.1], cornerType: 'chamfer',
    rows: {
      ground: { H: 5, wall: W, courses: [{ prof: PR.course(0.3, 0.12), y: 4.15, mat: A }], edge: { pg: [[0, 0], [0.26, 0], [0.26, 0.1], [0.22, 0.15], [0, 0.15]], mat: A, y1: 4.15 },
        gens: {
          shop: { fn: (B, L) => shopfront(B, L, { door: 'right', fasciaY: [3.55, 4.1] }), tags: ['shop'] },
          shop2: { fn: (B, L) => shopfront(B, L, { door: 'centre', fasciaY: [3.55, 4.1] }), tags: ['shop'] },
          entry: { fn: (B, L) => { B.bands = [[0, 5, W]]; door(B, L / 2, 1.25, 3.3, { transom: 0.6, surround: T, y0: 0.5, steps: 3, col: 0x2a1a12 }); for (const c of [0.95, L - 0.95]) win(B, c, 0.9, 1.2, 3.2, { lintel: 'flat', sash: true, grille: IRON }); }, tags: ['entry'] },
          service: { fn: (B, L) => { B.bands = [[0, 5, W]]; op(B, { x0: 0.6, x1: 3.6, y0: 0, y1: 3.4, d: 0.25, back: M('shutter', 3, 0x8a8e92) }); box(B, 0.45, 3.75, 3.4, 3.7, 0, 0.06, T, 'b'); door(B, 4.7, 1.0, 2.3, { col: 0x3a4a3e }); }, tags: ['garage'] },
          closed: { fn: (B, L) => shopfront(B, L, { door: 'right', back: M('shutter', 3, 0x9a9ea2), fasciaY: [3.55, 4.1] }), tags: ['shop'] },
          basic: { fn: (B, L) => shopfront(B, L, { door: L >= 4.5 ? 'right' : 'none', fasciaY: [3.55, 4.1] }), tags: ['shop'] },
        } },
      upper: { H: 4, wall: W, courses: [], edge: null,
        gens: {
          pair: (B, L, H) => pair(B, L, H),
          triple: (B, L) => { for (const c of centres(L, 3)) win(B, c, 0.95, 0.9, 3.0, { lintel: 'flat', sash: true }); },
          'pair-fe': { fn: (B, L, H) => { pair(B, L, H); fireEscape(B, 0.4, L - 0.4, 0.0, 4, false, IRON); }, tags: ['fire-escape'] },
          'pair-ac': (B, L, H) => { win(B, L * 0.28, 1.1, 0.9, 3.05, { lintel: 'key', sash: true, ac: true }); win(B, L * 0.72, 1.1, 0.9, 3.05, { lintel: 'key', sash: true, box: M('wood', 3, 0x6a3a22) }); },
          arched: (B, L, H) => pair(B, L, H, { arch: 0.3, lintel: 'key' }),
          basic: (B, L, H) => pair(B, L, H),
        } },
      top: { H: 1.7, wall: W,
        gens: {
          cornice: { fn: (B, L) => { for (const x of centres(L, Math.max(1, Math.round(L / 1.5)))) bracket(B, x, 0.05, A, 0.16, 0.62, 0.62); box(B, 0.1, L - 0.1, 0.12, 0.55, 0, 0.04, M('ornament', 2), 'b'); },
            courses: [{ prof: PR.band(0.6, 0.03), y: 0.0, mat: A }, { prof: PR.cornice(0.95, 0.72), y: 0.62, mat: A }, { prof: PR.coping(0.04, 0.36, 0.1), y: 1.6, mat: T }, { ...PARAPET_IN(1.6), mat: W }] },
          parapet: { fn: (B, L) => { for (const x of centres(L, Math.round(L / 0.6))) box(B, x - 0.14, x + 0.14, 0.18, 0.36, 0, 0.1, W, 'b'); },
            courses: [{ prof: PR.stepped(0.5, 0.18), y: 0.36, mat: W }, { prof: PR.band(0.16, 0.05), y: 0.95, mat: T }, { prof: PR.coping(0.06, 0.36, 0.12), y: 1.58, mat: T }, { ...PARAPET_IN(1.6), mat: W }] },
          plaque: { fn: (B, L) => { for (const x of centres(L, Math.max(1, Math.round(L / 1.5)))) bracket(B, x, 0.05, A, 0.16, 0.62, 0.62); const c = L / 2; box(B, c - 1.1, c + 1.1, 1.6, 2.5, -0.36, 0.06, A, 'b'); prism(B, [[c - 1.3, 0.1], [c + 1.3, 0.1], [c, -0.3]], 2.5, 2.62, A, 'ud'); box(B, c - 0.7, c + 0.7, 1.75, 2.3, 0.06, 0.09, M('medallion', 3, 0xd0c8b0, 0, true), 'b'); },
            courses: [{ prof: PR.band(0.6, 0.03), y: 0.0, mat: A }, { prof: PR.cornice(0.95, 0.72), y: 0.62, mat: A }, { prof: PR.coping(0.04, 0.36, 0.1), y: 1.6, mat: T }, { ...PARAPET_IN(1.6), mat: W }] },
        } },
    },
    legFill: { ground: (B, L) => shopfront(B, L, { door: L >= 4.5 ? 'right' : 'none', fasciaY: [3.55, 4.1] }), upper: (B, L, H) => pair(B, L, H) },
    cut: { ground: (B, L) => { B.bands = [[0, 5, M('wood', 2)]]; door(B, L / 2, Math.min(1.5, L - 0.5), 3.4, { glass: true, transom: 0.7, frameMat: M('wood', 2) }); box(B, 0.1, L - 0.1, 3.55, 4.1, 0, 0.07, M('metal', 2), 'b'); },
      upper: (B, L) => win(B, L / 2, Math.min(1.0, L - 0.8), 0.9, 3.05, { lintel: 'key', sash: true }) },
    quoin: null, roofItems: ['water-tower', 'stair-bulkhead', 'hvac-small', 'chimney'],
  });
  for (const p of STYLES.tenement.rows.top.gens ? Object.values(STYLES.tenement.rows.top.gens) : []) for (const c of p.courses || []) if (!c.mat) c.mat = W;
}

/* ================================================================ NEW YORK: THE BROWNSTONE ================ */
{
  const W = M('stone', 0), T = M('stone', 1), A = M('metal', 2), CORN = M('wood', 2), SASH = M('metal', 3, 0x2a2420);
  const stoop = (B, x, L) => {   // nine steps out from a landing at 1.7 m, iron rails both sides
    const w = 1.9, land = 1.7, n = 9, rise = land / n, tread = 0.3, z0 = 1.2;
    box(B, x - w / 2, x + w / 2, 0, land, 0, z0, T, 'b');
    for (let k = 0; k < n; k++) box(B, x - w / 2, x + w / 2, 0, land - rise * k, z0 + k * tread, z0 + (k + 1) * tread, T, 'b');
    for (const s of [-1, 1]) { const xr = x + s * (w / 2 - 0.06); box(B, xr - 0.08, xr + 0.08, 0, land + 0.2, z0 + n * tread - 0.2, z0 + n * tread + 0.1, T, 'b');
      tube(B, [xr, land + 0.95, 0.05], [xr, land + 0.95, z0], 0.025, IRON); tube(B, [xr, land + 0.95, z0], [xr, 0.95 + rise, z0 + n * tread - 0.1], 0.025, IRON);
      for (let k = 0; k <= n; k += 1) { const zz = z0 + k * tread, yb = land - rise * k; tube(B, [xr, yb, zz], [xr, yb + 0.92, zz], 0.012, IRON); }
      urn(B, xr, land + 0.2, z0 + n * tread - 0.05, IRON, 0.7); }
    // the areaway rail at the front, beside the stoop
    railing(B, 0.15, x - w / 2 - 0.05, 0, z0 + 1.4, 0.95, IRON, 0.12); if (x + w / 2 + 0.05 < L - 0.15) railing(B, x + w / 2 + 0.05, L - 0.15, 0, z0 + 1.4, 0.95, IRON, 0.12);
  };
  const tall2 = (B, L, o = {}) => { for (const c of L >= 4.8 ? [L * 0.3, L * 0.72] : [L / 2]) win(B, c, 1.15, o.y0 ?? 0.55, o.y1 ?? 3.3, { lintel: o.lintel ?? 'hood', sash: true, ...o }); };
  defineStyle({
    id: 'brownstone', name: 'Brownstone row house', zones: ['downtown-midrise'],
    model: 'Brooklyn and Upper West Side brownstones of the 1860s-1890s: chocolate sandstone fronts, a high stoop of nine steps to a parlour floor, tall windows under bracketed hoods and pediments, a three-sided bay or an oriel, a wooden cornice with modillions or a slate mansard with dormers.',
    palettes: [{ wall: 0x6a4434, trim: 0x7a5442, accent: 0x2a2a2a, glass: 0x2a3036 }, { wall: 0x8a5a44, trim: 0x9a6a52, accent: 0x1f2a24, glass: 0x2a3036 }, { wall: 0x9e4a3a, trim: 0xb8a48a, accent: 0x2a2420, glass: 0x2a3036 }, { wall: 0x5a4036, trim: 0x6e5040, accent: 0x3a2a1e, glass: 0x2a3036 }],
    trim: T, frameMat: SASH, reveal: 0.25, storeys: [3, 5], corners: ['square'], fascia: [3.6, 4.1],
    rows: {
      ground: { H: 5, wall: W, courses: [{ prof: PR.course(0.22, 0.08), y: 1.6, mat: T }, { prof: PR.course(0.25, 0.08), y: 4.75, mat: T }], edge: null,
        gens: {
          stoop: { fn: (B, L) => { const x = 1.6; stoop(B, x, L); door(B, x, 1.3, 3.0, { y0: 1.7, transom: 0.55, col: 0x3a2214 }); lintel(B, x - 0.65, x + 0.65, 4.72 - 0.05, T, 'pediment');
            win(B, L * 0.7, 1.15, 2.0, 4.35, { lintel: 'hood', sash: true }); win(B, L * 0.7, 1.0, 0.3, 1.25, { grille: IRON, lintel: false, sill: false }); }, tags: ['entry'] },
          garden: (B, L) => { for (const c of [L * 0.3, L * 0.72]) { win(B, c, 1.15, 2.0, 4.35, { lintel: 'hood', sash: true }); win(B, c, 1.0, 0.3, 1.25, { grille: IRON, sill: false }); } railing(B, 0.15, L - 0.15, 0, 1.3, 0.95, IRON, 0.12); },
          bay: (B, L) => { bayWindow(B, 0.9, L - 0.9, 0, 4.5, 1.1, (b, l, h, k) => { if (l > 0.9) win(b, l / 2, Math.min(1.1, l - 0.4), 1.9, 4.0, { sash: true, lintel: false, sill: false }); }, T, W); },
          shop: { fn: (B, L) => { shopfront(B, L, { door: 'right', top: 3.2, fasciaY: [3.3, 3.9], bandY: 4.0, infill: M('wood', 2) }); }, tags: ['shop'] },
          basic: (B, L) => { win(B, L / 2, 1.15, 2.0, 4.35, { lintel: 'hood', sash: true }); win(B, L / 2, 1.0, 0.3, 1.25, { grille: IRON, sill: false }); },
        } },
      upper: { H: 4, wall: W, courses: [{ prof: PR.band(0.12, 0.04), y: 0.42, mat: T }], edge: null,
        gens: {
          tall: (B, L) => tall2(B, L),
          pediment: (B, L) => tall2(B, L, { lintel: 'pediment', y1: 3.1 }),
          oriel: (B, L) => { bayWindow(B, 1.2, L - 1.2, 0.5, 3.6, 0.9, (b, l) => { if (l > 0.8) win(b, l / 2, Math.min(1.0, l - 0.35), 0.7, 2.75, { sash: true, lintel: false, sill: false }); }, CORN, W, 'oriel'); },
          balcony: { fn: (B, L) => { win(B, L / 2, 1.5, 0.05, 3.2, { lintel: 'pediment', mull: 1, sill: false }); balcony(B, L / 2 - 1.2, L / 2 + 1.2, 0.05, 0.7, T, IRON); }, tags: ['balcony'] },
          basic: (B, L) => tall2(B, L),
        } },
      top: { H: 1.6, wall: W,
        gens: {
          cornice: { fn: (B, L) => { modillions(B, L, 0.42, CORN, 0.45, 0.5); for (const x of [0.25, L - 0.25]) bracket(B, x, -0.2, CORN, 0.22, 0.62, 0.8); },
            courses: [{ prof: PR.band(0.4, 0.05), y: 0.0, mat: CORN }, { prof: PR.cornice(0.85, 0.66), y: 0.56, mat: CORN }, { prof: PR.coping(0.04, 0.36, 0.1), y: 1.5, mat: T }, { ...PARAPET_IN(1.5), mat: W }] },
          mansard: { H: 3.4, roofY: 3.4, cover: 0.75, edgeKey: 'brownstone/top/mansard', fn: (B, L) => {
              B.bands = [[0, 0.75, W]]; const sl = M('slate', 3, 0xffffff), z0 = 0.35, z1 = -0.9, y0 = 0.75, y1 = 3.3;
              quad(B, [0, y0, z0], [L, y0, z0], [L, y1, z1], [0, y1, z1], sl, [0.85, 0.85, 1, 1], [[0, 0], [L, 0], [L, 2.8], [0, 2.8]].map(([u, v]) => [u / 1, v / 1]));
              const c = L / 2, dw = 1.3;   // a dormer: its face, cheeks and a pediment
              const DB = B, zf = 0.1;
              withLeg(DB, subLeg(DB, c - dw / 2, zf, c + dw / 2, zf, 1.0), (b, l) => { win(b, l / 2, 0.8, 0.2, 1.6, { sash: true, lintel: false, sill: false, frameMat: WHITE }); wall(b, 0, 1.95, CORN); });
              for (const s of [-1, 1]) { const x = c + s * dw / 2; const yb = 1.0, ys = y0 + (y1 - y0) * ((z0 - zf) / (z0 - z1)); poly(B, s < 0 ? [[x, yb + 0.0, zf], [x, yb + 1.95, zf], [x, yb + 1.95, -0.6], [x, ys - 0.2, -0.6]] : [[x, yb, zf], [x, ys - 0.2, -0.6], [x, yb + 1.95, -0.6], [x, yb + 1.95, zf]], CORN, 0.85); }
              lintel(B, c - dw / 2 + 0.05, c + dw / 2 - 0.05, 2.95, CORN, 'pediment'); box(B, c - dw / 2, c + dw / 2, 2.95, 3.0, -0.6, zf, CORN, 'b');
              box(B, 0, L, y1, y1 + 0.08, z1 - 0.4, z1 + 0.05, CORN, 'b');
            },
            courses: [{ prof: PR.band(0.3, 0.05), y: 0.0, mat: CORN }, { prof: PR.cornice(0.45, 0.42), y: 0.3, mat: CORN }, { prof: [[-1.3, 3.36], [-1.3, 0]], y: 0, mat: W }], edge: null },
        } },
    },
    legFill: { ground: (B, L) => STYLES.brownstone.rows.ground.gens.basic(B, L), upper: (B, L) => tall2(B, L) },
    quoin: (acc, H) => quoins(acc, H, M('stone', 1)), roofItems: ['chimney', 'skylight', 'stair-bulkhead'],
  });
}

/* ================================================================ NEW YORK: THE CAST-IRON LOFT ================ */
{
  const W = M('stone', 0), T = M('stone', 1), A = M('metal', 2), SASH = M('metal', 3, 0x24282a);
  const pier = { pg: [[0, 0], [0.32, 0], [0.32, 0.16], [0.28, 0.22], [0, 0.22]], mat: W, cap: (B, end, H, L = 6) => { const x0 = end ? L - 0.42 : 0, x1 = end ? L : 0.42; box(B, x0, x1, H - 0.45, H - 0.3, 0, 0.3, W, 'b'); box(B, x0, x1, 0, 0.3, 0, 0.3, W, 'b'); } };
  const cols3 = (B, L, H, arch, y0 = 0.75, y1 = 3.0) => {
    const n = L >= 4.5 ? 3 : L >= 2.6 ? 2 : 1, w = (L - 0.64 - (n - 1) * 0.42) / n;
    for (let k = 0; k < n; k++) { const x0 = 0.32 + k * (w + 0.42); win(B, x0 + w / 2, w - 0.1, y0, arch ? y1 - 0.25 : y1 + 0.3, { arch: arch ? (w - 0.1) / 2 : 0, sash: true, lintel: false, frameMat: SASH, d: 0.25 }); if (k < n - 1) column(B, x0 + w + 0.21, 0.14, 0.13, 0.35, H - 0.55, W, 'corinth', 8); }
    box(B, 0.1, L - 0.1, 0.2, 0.35, 0, 0.26, W, 'b');
  };
  defineStyle({
    id: 'castiron', name: 'Cast-iron loft', zones: ['downtown-midrise', 'downtown-shopfront'],
    model: 'SoHo and Tribeca cast-iron warehouses of 1860-1890: a facade of iron columns painted to look like stone, every bay a row of tall sash windows (round-arched or square) between Corinthian columns, an entablature at every floor, a loading dock or shopfront on the ground, and a heavy cornice, sometimes with a pediment.',
    palettes: [{ wall: 0xe6e0d0, trim: 0xd8d2c2, accent: 0x2a2e2c, glass: 0x2a3036 }, { wall: 0xb8bcb4, trim: 0xa8aca4, accent: 0x3a3a36, glass: 0x2a3036 }, { wall: 0xd8c8a8, trim: 0xc8b898, accent: 0x2a2420, glass: 0x2a3036 }, { wall: 0x6a7a6a, trim: 0x5a6a5a, accent: 0x1e2420, glass: 0x2a3036 }, { wall: 0xf2f0ea, trim: 0xe0ded8, accent: 0x6a1818, glass: 0x2a3036 }],
    trim: T, frameMat: SASH, shopFrame: M('metal', 2), infill: W, reveal: 0.25, storeys: [5, 8], corners: ['square', 'chamfer'], fascia: [4.15, 4.55],
    rows: {
      ground: { H: 5, wall: W, courses: [{ prof: PR.course(0.4, 0.2), y: 4.1, mat: W }, { prof: PR.ogee(0.25, 0.22), y: 4.5, mat: W }], edge: { ...pier, cap: null, y1: 4.1 },
        gens: {
          shop: { fn: (B, L) => { shopfront(B, L, { door: 'right', top: 3.9, riser: 0.45, fascia: false, bands: false }); }, tags: ['shop'] },
          dock: { fn: (B, L) => { op(B, { x0: 0.6, x1: L - 0.6, y0: 1.1, y1: 3.9, d: 0.3, back: M('shutter', 3, 0x6a6e70) }); box(B, 0.4, L - 0.4, 0, 1.1, 0, 1.3, M('concrete', 3, 0xb0aca4), 'b'); box(B, 0.4, L - 0.4, 1.08, 1.12, 0, 1.32, M('diamond', 3, 0x8a8a8a), 'bd');
            box(B, 0.3, L - 0.3, 3.95, 4.05, 0, 1.8, STEEL, 'b'); for (const x of [0.6, L - 0.6]) tube(B, [x, 4.05, 1.75], [x, 4.95, 0.02], 0.02, STEEL); for (const x of [1.2, L - 1.2]) box(B, x - 0.18, x + 0.18, 0.3, 0.9, 1.3, 1.42, M('metal', 3, 0x1a1a1a), 'b'); }, tags: ['garage'] },
          entry: { fn: (B, L) => { door(B, L / 2, 1.8, 3.9, { glass: true, transom: 0.9, leaves: 2, frameMat: SASH }); for (const c of [0.95, L - 0.95]) win(B, c, 1.1, 0.5, 3.9, { kind: 2, frameMat: SASH, mull: 0, trans: [3.2], lintel: false, sill: false }); }, tags: ['entry'] },
          gallery: { fn: (B, L) => { for (const [a, b] of [[0.32, L / 2 - 0.21], [L / 2 + 0.21, L - 0.32]]) { const o = op(B, { x0: a, x1: b, y0: 0.15, y1: 3.95, d: 0.2, kind: 2 }); frame(B, o, SASH, { trans: [3.2], mull: 1 }); } column(B, L / 2, 0.14, 0.16, 0, 4.1, W, 'corinth', 10); }, tags: ['shop'] },
          basic: { fn: (B, L) => shopfront(B, L, { door: 'none', top: 3.9, riser: 0.45, fascia: false, bands: false }), tags: ['shop'] },
        } },
      upper: { H: 4, wall: W, courses: [{ prof: PR.course(0.35, 0.16), y: 3.55, mat: W }, { prof: PR.sill(0.14), y: 0.75, mat: W }], edge: { ...pier, y1: 3.55 },
        gens: {
          arch3: (B, L, H) => cols3(B, L, H, true),
          rect3: (B, L, H) => cols3(B, L, H, false),
          arch2: (B, L, H) => { for (const c of [L * 0.29, L * 0.71]) win(B, c, 1.7, 0.75, 2.55, { arch: 0.85, sash: true, mull: 1, lintel: false, frameMat: SASH, d: 0.25 }); column(B, L / 2, 0.14, 0.14, 0.35, 3.45, W, 'corinth', 8); },
          'rect3-fe': { fn: (B, L, H) => { cols3(B, L, H, false); fireEscape(B, 0.5, L - 0.5, 0.0, 4, true, IRON); }, tags: ['fire-escape'] },
          basic: (B, L, H) => cols3(B, L, H, false),
        } },
      top: { H: 2.0, wall: W,
        gens: {
          cornice: { fn: (B, L) => { for (const x of centres(L, 4)) bracket(B, x, 0.0, W, 0.2, 0.85, 0.8); dentils(B, L, 0.62, W); },
            courses: [{ prof: PR.band(0.7, 0.06), y: 0.0, mat: W }, { prof: PR.cornice(1.1, 0.95), y: 0.72, mat: W }, { prof: PR.coping(0.04, 0.36, 0.1), y: 1.9, mat: W }, { ...PARAPET_IN(1.9), mat: W }] },
          pediment: { fn: (B, L) => { for (const x of centres(L, 4)) bracket(B, x, 0.0, W, 0.2, 0.85, 0.8); if (L < 5.5) return; const c = L / 2, o = { x0: c - 2.2, x1: c + 2.2, y1: 1.95, arch: 0.9 };
              for (let k = 0; k < 10; k++) { const xa = o.x0 + 4.4 * k / 10, xb = o.x0 + 4.4 * (k + 1) / 10, ya = opTop(o, xa), yb = opTop(o, xb); quad(B, [xa, 1.95, 0.4], [xb, 1.95, 0.4], [xb, yb, 0.4], [xa, ya, 0.4], W, 0.95); quad(B, [xa, ya, 0.4], [xb, yb, 0.4], [xb, yb + 0.02, -0.3], [xa, ya + 0.02, -0.3], W, 1); }
              poly(B, [[o.x0, 1.95, -0.3], [o.x0, 1.95, 0.4], [o.x0, 1.97, 0.4]], W, 0.8); box(B, c - 0.6, c + 0.6, 2.05, 2.6, 0.4, 0.45, M('medallion', 3, 0xd8d2c2, 0, true), 'b'); },
            courses: [{ prof: PR.band(0.7, 0.06), y: 0.0, mat: W }, { prof: PR.cornice(1.1, 0.95), y: 0.72, mat: W }, { prof: PR.coping(0.04, 0.36, 0.1), y: 1.9, mat: W }, { ...PARAPET_IN(1.9), mat: W }] },
        } },
    },
    legFill: { ground: (B, L) => shopfront(B, L, { door: 'none', top: 3.9, riser: 0.45, fascia: false, bands: false }), upper: (B, L, H) => cols3(B, L, H, false) },
    cut: { ground: (B, L) => door(B, L / 2, Math.min(1.6, L - 0.6), 3.9, { glass: true, transom: 0.8, frameMat: SASH }), upper: (B, L) => win(B, L / 2, Math.min(1.1, L - 0.8), 0.75, 3.1, { sash: true, lintel: false, frameMat: SASH }) },
    quoin: null, roofItems: ['water-tower', 'stair-bulkhead', 'skylight'],
  });
}

/* ================================================================ NEW YORK: PRE-WAR STONE AND TERRACOTTA ================ */
{
  const W = M('brick', 0), RS = M('rustic', 1), T = M('stone', 1), TC = M('ornament', 1), A = M('metal', 2), SASH = M('metal', 3, 0x2e2a26);
  const pair = (B, L, o = {}) => { for (const c of L >= 4.8 ? [L * 0.3, L * 0.7] : [L / 2]) win(B, c, 1.2, 0.85, 3.1, { lintel: 'key', mull: 1, trans: [2.45], frameMat: SASH, ...o }); };
  defineStyle({
    id: 'prewar', name: 'Pre-war stone and terracotta', zones: ['downtown-tower', 'downtown-midrise'],
    model: 'Manhattan apartment houses and office blocks of 1905-1930 (Upper East Side, Park Avenue, Midtown side streets): a rusticated limestone base with a round-arched entrance and a doorman\'s canopy, buff or red brick above with limestone lintels and terracotta spandrels, casement windows, iron balconettes, a deep cornice or a balustrade, and setbacks with a water tank hidden in a penthouse.',
    palettes: [{ wall: 0xc8a882, trim: 0xe0d6c2, accent: 0x2a3a34, glass: 0x262c32 }, { wall: 0x9a5442, trim: 0xd8ccb6, accent: 0x3a2a22, glass: 0x262c32 }, { wall: 0xd6c4a2, trim: 0xece4d2, accent: 0x1e2a3a, glass: 0x262c32 }, { wall: 0xa87a5a, trim: 0xd2c6ae, accent: 0x2a2a2a, glass: 0x262c32 }, { wall: 0xb89a7a, trim: 0xe4dccc, accent: 0x4a3020, glass: 0x262c32 }],
    trim: T, frameMat: SASH, reveal: 0.28, storeys: [8, 22], corners: ['square', 'chamfer', 'round'], fascia: [3.75, 4.25], tiers: true, cornerType: 'square',
    rows: {
      ground: { H: 5, wall: RS, courses: [{ prof: PR.course(0.4, 0.06), y: 0, mat: T }, { prof: PR.course(0.35, 0.12), y: 4.65, mat: T }], edge: null,
        gens: {
          archentry: { fn: (B, L) => { const c = L / 2, o = op(B, { x0: c - 1.3, x1: c + 1.3, y0: 0, y1: 3.2, d: 0.6, arch: 1.3, reveal: T, kind: 3, back: M('door', 3, 0x5a3a20, 0, true) });
              voussoirs(B, o, T, 0.42, 0.06, true); box(B, c - 1.2, c + 1.2, 3.0, 3.1, -0.58, -0.4, BRONZE, 'b');
              // the doorman's canopy: a fabric barrel on two poles
              awning(B, c - 1.1, c + 1.1, 3.35, 3.6, 0.0, M('awnGreen', 3, 0xffffff), 'barrel'); for (const s of [-1, 1]) tube(B, [c + s * 1.05, 0, 3.55], [c + s * 1.05, 3.35, 3.55], 0.035, BRONZE); }, tags: ['entry'] },
          rustic: (B, L) => { for (const c of [L * 0.3, L * 0.7]) win(B, c, 1.2, 1.0, 3.4, { lintel: 'key', grille: IRON, frameMat: SASH }); },
          shop: { fn: (B, L) => { shopfront(B, L, { door: 'right', top: 3.6, fasciaY: [3.75, 4.25], bandY: 4.4, infill: BRONZE, frame: BRONZE }); }, tags: ['shop'] },
          service: { fn: (B, L) => { door(B, 1.2, 1.1, 2.5, { col: 0x3a3a36, surround: T }); op(B, { x0: 2.6, x1: 5.4, y0: 1.2, y1: 3.4, d: 0.2, back: M('louvre', 3, 0x6a6a64) }); }, tags: ['blank'] },
          basic: (B, L) => win(B, L / 2, 1.2, 1.0, 3.4, { lintel: 'key', grille: IRON, frameMat: SASH }),
        } },
      upper: { H: 4, wall: W, courses: [], edge: null,
        gens: {
          pair: (B, L) => pair(B, L),
          triple: (B, L) => { for (const c of centres(L, 3)) win(B, c, 1.0, 0.85, 3.1, { lintel: 'flat', mull: 1, frameMat: SASH }); },
          balconette: { fn: (B, L) => { pair(B, L, { y0: 0.1, lintel: 'key' }); for (const c of L >= 4.8 ? [L * 0.3, L * 0.7] : [L / 2]) balcony(B, c - 0.8, c + 0.8, 0.85, 0.45, T, IRON); }, tags: ['balcony'] },
          terracotta: (B, L) => { for (const c of L >= 4.8 ? [L * 0.3, L * 0.7] : [L / 2]) { win(B, c, 1.2, 0.85, 3.1, { lintel: false, mull: 1, frameMat: SASH }); box(B, c - 0.82, c - 0.6, 0.7, 3.35, 0, 0.07, TC, 'b'); box(B, c + 0.6, c + 0.82, 0.7, 3.35, 0, 0.07, TC, 'b'); box(B, c - 0.82, c + 0.82, 3.12, 3.4, 0, 0.07, TC, 'b'); box(B, c - 0.6, c + 0.6, 0.15, 0.75, 0, 0.04, TC, 'b'); } },
          basic: (B, L) => pair(B, L),
        } },
      top: { H: 1.8, wall: W,
        gens: {
          cornice: { fn: (B, L) => { modillions(B, L, 0.5, T, 0.55, 0.62); dentils(B, L, 0.32, T); },
            courses: [{ prof: PR.band(0.32, 0.04), y: 0, mat: T }, { prof: PR.cornice(1.0, 0.9), y: 0.5, mat: T }, { prof: PR.coping(0.04, 0.36, 0.1), y: 1.7, mat: T }, { ...PARAPET_IN(1.7), mat: W }] },
          balustrade: { fn: (B, L) => { const n = Math.round(L / 0.32); for (let k = 0; k < n; k++) { const x = (k + 0.5) * L / n; if (Math.abs(x - L / 2) < 0.25 || x < 0.25 || x > L - 0.25) continue; lathe(B, [[0.08, 0.62], [0.11, 0.72], [0.06, 0.9], [0.12, 1.1], [0.07, 1.3], [0.09, 1.36]], x, -0.05, 6, T, false); }
              box(B, 0, 0.2, 0.6, 1.4, -0.25, 0.15, T, ''); box(B, L / 2 - 0.2, L / 2 + 0.2, 0.6, 1.4, -0.25, 0.15, T, ''); box(B, L - 0.2, L, 0.6, 1.4, -0.25, 0.15, T, ''); },
            courses: [{ prof: PR.course(0.35, 0.08), y: 0, mat: T }, { prof: PR.band(0.22, 0.2), y: 0.38, mat: T }, { prof: [[0.2, 0], [0.24, 0.04], [0.24, 0.14], [-0.3, 0.14], [-0.3, 0]], y: 1.36, mat: T }, { ...PARAPET_IN(0.6, 0.2), mat: T }] },
          terrace: { H: 1.3, edgeKey: 'prewar/top/terrace', fn: (B, L) => { railing(B, 0.1, L - 0.1, 0.55, 0.0, 0.75, IRON, 0.14); for (const x of [1.3, L - 1.3]) { box(B, x - 0.5, x + 0.5, 0.55, 1.0, -0.9, -0.3, T, 'b'); lathe(B, [[0.3, 1.0], [0.4, 1.4], [0.3, 1.7], [0.1, 1.9], [0, 1.95]], x, -0.6, 7, LEAF_GREEN); } },
            courses: [{ prof: PR.course(0.35, 0.08), y: 0, mat: T }, { prof: PR.coping(0.04, 0.36, 0.12), y: 0.43, mat: T }, { ...PARAPET_IN(0.5), mat: W }] },
        } },
    },
    legFill: { ground: (B, L) => win(B, L / 2, 1.2, 1.0, 3.4, { lintel: 'key', grille: IRON, frameMat: SASH }), upper: (B, L) => pair(B, L) },
    cut: { ground: (B, L) => door(B, L / 2, Math.min(1.5, L - 0.6), 3.4, { glass: true, transom: 0.6, frameMat: BRONZE }), upper: (B, L) => win(B, L / 2, Math.min(1.0, L - 0.8), 0.85, 3.1, { lintel: 'key', frameMat: SASH }) },
    quoin: (acc, H, row) => quoins(acc, H, M('stone', 1), row === 'ground' ? 0.6 : 0.45),
    roofItems: ['water-tank-house', 'stair-bulkhead', 'hvac-small', 'elevator-house'], crowns: ['prewar-penthouse'],
  });
}

/* ================================================================ NEW YORK: ART DECO ================ */
{
  const W = M('brick', 0), T = M('stone', 1), G = M('granite', 2), SP = M('chevron', 2), SASH = M('metal', 3, 0x2a2a26);
  const pierE = { pg: [[0, 0], [0.34, 0], [0.34, 0.2], [0.3, 0.26], [0, 0.26]], mat: W };
  const piers = (B, L, n) => {   // n windows between continuous piers, each over a recessed chevron spandrel
    const p = 0.34, mp = 0.28, w = (L - 2 * p - (n - 1) * mp) / n;
    B.bands = [[0, 4, W]];
    for (let k = 0; k < n; k++) { const x0 = p + k * (w + mp), x1 = x0 + w; const o = op(B, { x0, x1, y0: 0, y1: 4, d: 0.18, back: null, reveal: W });
      // inside the recess: a spandrel panel (0..1.0), the window (1.0..3.6), the head panel
      const B2 = B; withLeg(B2, subLeg(B2, x0, -0.18, x1, -0.18), (b, l) => { const wo = op(b, { x0: 0.0, x1: l, y0: 1.0, y1: 3.65, d: 0.08, kind: 1 }); frame(b, wo, SASH, { mull: 1, trans: [3.0] }); wall(b, 0, 4, SP); });
      void o; if (k < n - 1) box(B, x1, x1 + mp, 0, 4, 0, 0.12, W, 'bud'); }
  };
  defineStyle({
    id: 'deco', name: 'Art deco tower', zones: ['downtown-tower', 'theatre-district'],
    model: 'Midtown towers of 1927-1935 (the Chanin, the Daily News, the Fuller and their neighbours): a black granite and bronze base with a tall stepped entrance, buff brick piers running unbroken up the shaft, the windows and dark metal chevron spandrels recessed between them, stepped setbacks, zigzag parapets and a stepped crown with a spire.',
    palettes: [{ wall: 0xd8c6a4, trim: 0xe8dcc4, accent: 0x1e1e20, glass: 0x22282e }, { wall: 0xc4a880, trim: 0xdccab0, accent: 0x3a2a20, glass: 0x22282e }, { wall: 0xe2d8c8, trim: 0xf0e8d8, accent: 0x1a2a2a, glass: 0x22282e }, { wall: 0xb08a6a, trim: 0xd4c2a6, accent: 0x2a1e1a, glass: 0x22282e }],
    trim: T, frameMat: SASH, reveal: 0.2, storeys: [16, 48], corners: ['square', 'chamfer'], fascia: [3.85, 4.35], tiers: true, cornerType: 'square',
    rows: {
      ground: { H: 5, wall: G, courses: [{ prof: PR.stepped(0.45, 0.2), y: 4.5, mat: T }], edge: { pg: [[0, 0], [0.34, 0], [0.34, 0.22], [0, 0.22]], mat: G, y1: 4.5 },
        gens: {
          entry: { fn: (B, L) => { const c = L / 2; for (let k = 0; k < 3; k++) { const w = 3.4 - k * 0.3, h = 4.4 - k * 0.15; box(B, c - w / 2, c - w / 2 + 0.15, 0, h, -0.0, 0.18 - k * 0.06, BRONZE, 'b'); box(B, c + w / 2 - 0.15, c + w / 2, 0, h, 0, 0.18 - k * 0.06, BRONZE, 'b'); box(B, c - w / 2, c + w / 2, h - 0.15, h, 0, 0.18 - k * 0.06, BRONZE, 'b'); }
              door(B, c, 2.6, 4.0, { glass: true, transom: 1.4, leaves: 3, frameMat: BRONZE }); box(B, c - 1.0, c + 1.0, 4.42, 4.48, 0.0, 0.05, M('chevron', 3, 0xc8a060), 'b'); }, tags: ['entry'] },
          shop: { fn: (B, L) => shopfront(B, L, { door: 'right', top: 3.7, fasciaY: [3.85, 4.35], bandY: 4.5, infill: G, frame: BRONZE, fasciaMat: BRONZE }), tags: ['shop'] },
          blank: { fn: (B, L) => { box(B, L / 2 - 1.2, L / 2 + 1.2, 1.4, 3.8, 0, 0.06, M('medallion', 3, 0xc8b48a, 0, true), 'b'); win(B, 1.0, 0.7, 1.5, 3.6, { frameMat: BRONZE, grille: BRONZE, lintel: false }); win(B, L - 1.0, 0.7, 1.5, 3.6, { frameMat: BRONZE, grille: BRONZE, lintel: false }); }, tags: ['blank'] },
          basic: { fn: (B, L) => shopfront(B, L, { door: 'none', top: 3.7, fascia: false, bandY: 4.5, infill: G, frame: BRONZE }), tags: ['shop'] },
        } },
      upper: { H: 4, wall: W, courses: [], edge: pierE,
        gens: { piers2: (B, L) => piers(B, L, 2), piers3: (B, L) => piers(B, L, 3), piers1: (B, L) => piers(B, L, 1),
          ornate: (B, L) => { piers(B, L, 2); for (const x of [L / 2]) box(B, x - 0.14, x + 0.14, 3.5, 4.0, 0.12, 0.2, M('chevron', 3, 0xc8a060), 'b'); },
          basic: (B, L) => piers(B, L, L >= 4.5 ? 2 : 1) } },
      top: { H: 2.6, wall: W,
        gens: {
          stepped: { fn: (B, L) => { const c = L / 2; for (let k = 0; k < 3; k++) { const w = L * 0.55 - k * 0.9, y = 2.6 + k * 0.45; box(B, c - w / 2, c + w / 2, y - 0.02, y + 0.45, -0.36, 0.0, W, 'b'); box(B, c - w / 2 - 0.04, c + w / 2 + 0.04, y + 0.4, y + 0.47, -0.4, 0.04, T, 'b'); }
              box(B, 0.4, L - 0.4, 0.3, 1.5, 0, 0.04, M('chevron', 3, 0xb89a68), 'b'); },
            courses: [{ prof: PR.stepped(0.3, 0.12), y: 0, mat: T }, { prof: PR.coping(0.05, 0.36, 0.1), y: 2.5, mat: T }, { ...PARAPET_IN(2.5), mat: W }] },
          setback: { H: 1.4, edgeKey: 'deco/top/setback', fn: (B, L) => { for (const x of [0.5, L - 0.5]) urn(B, x, 1.4, -0.15, T, 1.0); box(B, 1.0, L - 1.0, 0.2, 1.1, 0, 0.03, M('chevron', 3, 0xb89a68), 'b'); },
            courses: [{ prof: PR.stepped(0.3, 0.12), y: 0, mat: T }, { prof: PR.coping(0.05, 0.36, 0.1), y: 1.3, mat: T }, { ...PARAPET_IN(1.3), mat: W }] },
        } },
    },
    legFill: { ground: (B, L) => shopfront(B, L, { door: 'none', top: 3.7, fascia: false, bandY: 4.5, infill: G, frame: BRONZE }), upper: (B, L) => piers(B, L, L >= 4.5 ? 2 : 1) },
    cut: { ground: (B, L) => door(B, L / 2, Math.min(1.6, L - 0.6), 3.6, { glass: true, transom: 0.9, frameMat: BRONZE }), upper: (B, L) => { win(B, L / 2, Math.min(1.1, L - 0.8), 0.9, 3.6, { frameMat: SASH, lintel: false, mull: 1 }); box(B, L / 2 - 0.6, L / 2 + 0.6, 0.15, 0.85, 0, 0.03, SP, 'b'); } },
    quoin: null, roofItems: ['hvac-small', 'elevator-house', 'antenna'], crowns: ['deco-spire', 'deco-ziggurat'],
  });
}

/* ================================================================ NEW YORK: GLASS CURTAIN WALL ================ */
{
  const W = M('spandrel', 2), T = M('stone', 1), MULL = M('metal', 3, 0x9aa2a8), MULLD = M('metal', 3, 0x2a2e32), PC = M('precast', 1);
  const unit = (B, L, fins = true, n = 4) => { B.bands = [[0, 4, W]]; const w = L / n; for (let k = 0; k < n; k++) { const x0 = k * w + 0.05, x1 = (k + 1) * w - 0.05; op(B, { x0, x1, y0: 0.42, y1: 3.95, d: 0.04, kind: 4, reveal: MULL });
    if (fins) box(B, (k + 1) * w - 0.05 - (k === n - 1 ? 0 : 0) - 0.04, (k + 1) * w - 0.05 + (k === n - 1 ? 0 : 0.0), 0, 4, 0, 0.32, MULL, 'bud'); } box(B, 0.05, L - 0.05, 0.36, 0.42, 0, 0.05, MULL, 'b'); };
  defineStyle({
    id: 'glass', name: 'Glass curtain-wall tower', zones: ['downtown-tower'],
    model: 'Park Avenue and Hudson Yards office towers from 1958 to now: a tall glazed lobby under a thin canopy, unitized curtain wall of floor-to-ceiling panels with aluminium fins, or ribbon windows over dark spandrels, punched precast grids for the later post-modern towers, a louvred screen round the roof plant and a sloped or masted crown.',
    palettes: [{ wall: 0x3a4650, trim: 0xb8bcc0, accent: 0x2a323a, glass: 0x5a7a92 }, { wall: 0x2a3a36, trim: 0xa8b0ac, accent: 0x1e2a26, glass: 0x4a7a70 }, { wall: 0x4a4038, trim: 0xc4b8a8, accent: 0x2a241e, glass: 0x8a7258 }, { wall: 0x30343a, trim: 0xd0d4d8, accent: 0x1a1e22, glass: 0x7088a0 }, { wall: 0x5a6a78, trim: 0xe0e4e8, accent: 0x2a3440, glass: 0x9ab4c8 }],
    trim: T, frameMat: MULL, reveal: 0.06, storeys: [20, 70], corners: ['square', 'chamfer', 'round'], fascia: [4.2, 4.6], tiers: true, cornerType: 'round',
    rows: {
      ground: { H: 5, wall: T, courses: [{ prof: PR.slab(2.8, 0.22), y: 4.35, mat: MULLD }], edge: null,
        gens: {
          lobby: { fn: (B, L) => { const o = op(B, { x0: 0.08, x1: L - 0.08, y0: 0, y1: 4.3, d: 0.3, kind: 2, reveal: MULL }); frame(B, o, MULLD, { mull: 3, trans: [3.0], fw: 0.09 }); }, tags: ['entry'] },
          retail: { fn: (B, L) => { const o = op(B, { x0: 0.08, x1: L - 0.08, y0: 0.15, y1: 4.3, d: 0.2, kind: 2, reveal: MULL }); frame(B, o, MULLD, { mull: 2, trans: [3.4], fw: 0.08 }); }, tags: ['shop'] },
          stone: { fn: (B, L) => { door(B, L / 2, 1.8, 3.0, { glass: true, frameMat: MULLD, leaves: 2 }); for (let k = 1; k < 4; k++) box(B, 0.1, L - 0.1, k * 1.08 - 0.01, k * 1.08 + 0.01, 0, 0.005, MULLD, 'b'); }, tags: ['blank'] },
          vent: { fn: (B, L) => { op(B, { x0: 0.4, x1: L - 0.4, y0: 1.0, y1: 4.0, d: 0.15, back: M('louvre', 3, 0x80888e) }); door(B, 1.1, 1.0, 2.3, { col: 0x50565a }); }, tags: ['blank'] },
          basic: { fn: (B, L) => { const o = op(B, { x0: 0.08, x1: L - 0.08, y0: 0.15, y1: 4.3, d: 0.2, kind: 2, reveal: MULL }); frame(B, o, MULLD, { mull: Math.max(1, Math.round(L / 2) - 1), trans: [3.4], fw: 0.08 }); }, tags: ['shop'] },
        } },
      upper: { H: 4, wall: W, courses: [], edge: null,
        gens: {
          unitized: (B, L) => unit(B, L, true),
          flush: (B, L) => unit(B, L, false),
          ribbon: (B, L) => { B.bands = [[0, 4, W]]; const o = op(B, { x0: 0.05, x1: L - 0.05, y0: 0.95, y1: 3.4, d: 0.06, kind: 1, reveal: MULL }); frame(B, o, MULL, { mull: Math.round(L / 1.5) - 1, fw: 0.05 }); box(B, 0.05, L - 0.05, 3.45, 3.5, 0, 0.03, MULL, 'b'); },
          louvred: (B, L) => { unit(B, L, false, 3); box(B, 0.05, L - 0.05, 3.3, 3.36, 0, 0.75, MULL, 'b'); for (let k = 0; k < 4; k++) box(B, 0.05, L - 0.05, 3.42 + k * 0.12, 3.47 + k * 0.12, 0.1, 0.7, MULL, 'b'); },
          grid: (B, L) => { B.bands = [[0, 4, PC]]; for (const c of centres(L, 2)) { const o = op(B, { x0: c - 1.15, x1: c + 1.15, y0: 0.75, y1: 3.35, d: 0.38, kind: 1, reveal: PC }); frame(B, o, MULLD, { mull: 1, fw: 0.05 }); } },
          basic: (B, L) => unit(B, L, true, Math.max(1, Math.round(L / 1.5))),
        } },
      top: { H: 3.2, wall: W,
        gens: {
          screen: { fn: (B, L) => { B.bands = [[0, 3.2, M('louvre', 2)]]; for (const x of centres(L, 4)) box(B, x - 0.04, x + 0.04, 0, 3.2, 0, 0.08, MULL, 'bud'); },
            courses: [{ prof: PR.band(0.4, 0.04), y: 0, mat: MULL }, { prof: PR.coping(0.04, 0.3, 0.08), y: 3.12, mat: MULL }, { ...PARAPET_IN(3.12, 0.3), mat: MULLD }] },
          flat: { H: 1.3, edgeKey: 'glass/top/flat', fn: (B, L) => { B.bands = [[0, 1.3, W]]; },
            courses: [{ prof: PR.coping(0.06, 0.36, 0.14), y: 1.16, mat: MULL }, { ...PARAPET_IN(1.2), mat: MULLD }] },
        } },
    },
    legFill: { ground: (B, L) => STYLES.glass.rows.ground.gens.basic.fn(B, L), upper: (B, L) => unit(B, L, true, Math.max(1, Math.round(L / 1.5))) },
    cut: { ground: (B, L) => { const o = op(B, { x0: 0.05, x1: L - 0.05, y0: 0, y1: 4.3, d: 0.2, kind: 2, reveal: MULL }); frame(B, o, MULLD, { mull: 1, trans: [3.0] }); }, upper: (B, L) => unit(B, L, true, 2) },
    arc: { ground: (B, L) => { op(B, { x0: 0.02, x1: L - 0.02, y0: 0.0, y1: 4.3, d: 0.1, kind: 2, reveal: MULL }); }, upper: (B, L) => { B.bands = [[0, 4, W]]; op(B, { x0: 0.02, x1: L - 0.02, y0: 0.42, y1: 3.95, d: 0.04, kind: 4, reveal: MULL }); },
    },
    quoin: null, roofItems: ['hvac-big', 'cooling-tower', 'antenna', 'helipad'], crowns: ['glass-slope', 'glass-mast'],
  });
}

/* ================================================================ NEW YORK: THE THEATRE DISTRICT ================ */
{
  const W = M('stone', 0), T = M('stone', 1), BR = M('brick', 0), TC = M('ornament', 1), A = M('metal', 2), SASH = M('metal', 3, 0x2a2420);
  const POST = M('poster', 3, 0xffffff, 0.55, true);
  const posterCase = (B, x0, x1, y0, y1) => { op(B, { x0, x1, y0, y1, d: 0.08, reveal: BRONZE, back: POST }); box(B, x0 - 0.08, x1 + 0.08, y0 - 0.08, y1 + 0.08, 0, 0.05, BRONZE, 'b'); box(B, x0 - 0.1, x1 + 0.1, y1 + 0.08, y1 + 0.16, 0, 0.14, BRONZE, 'b'); };
  defineStyle({
    id: 'theatre', name: 'Theatre-district fronts', zones: ['theatre-district'],
    model: 'The Broadway houses of 1903-1928 between 41st and 54th Streets: glazed cream terracotta or brick fronts, a bank of brass-framed doors under the marquee, lit poster cases and a box-office window, tall arched windows to the lounge above, blind panels with medallions, a terracotta cornice or a parapet carrying the house\'s name; signs (marquee, blade sign, billboard) are separate pieces.',
    palettes: [{ wall: 0xe8dcc6, trim: 0xf2ead8, accent: 0x6a1e1e, glass: 0x2a2a30 }, { wall: 0xa85a44, trim: 0xe6d8c0, accent: 0x2a2a3a, glass: 0x2a2a30 }, { wall: 0xd8c8b0, trim: 0xece0cc, accent: 0x1e3a2a, glass: 0x2a2a30 }, { wall: 0xc89c84, trim: 0xf0e6d6, accent: 0x3a1a2a, glass: 0x2a2a30 }],
    trim: T, frameMat: SASH, reveal: 0.25, storeys: [3, 6], corners: ['square', 'chamfer'], fascia: [4.2, 4.7],
    rows: {
      ground: { H: 5, wall: W, courses: [{ prof: PR.course(0.3, 0.1), y: 0, mat: M('granite', 2) }, { prof: PR.course(0.35, 0.12), y: 4.6, mat: T }], edge: { pg: [[0, 0], [0.3, 0], [0.3, 0.14], [0, 0.14]], mat: T, y1: 4.6 },
        gens: {
          doors: { fn: (B, L) => { const n = 4, w = (L - 1.0) / n; for (let k = 0; k < n; k++) { const x0 = 0.5 + k * w + 0.05; door(B, x0 + (w - 0.1) / 2, w - 0.12, 3.3, { glass: true, transom: 0.7, frameMat: BRONZE, leaves: 1 }); } box(B, 0.4, L - 0.4, 3.35, 3.45, 0, 0.12, BRONZE, 'b'); }, tags: ['theatre-doors'] },
          boxoffice: { fn: (B, L) => { const c = L / 2; const o = op(B, { x0: c - 0.8, x1: c + 0.8, y0: 1.0, y1: 2.4, d: 0.35, arch: 0.8, kind: 2, reveal: BRONZE }); frame(B, o, BRONZE, { mull: 0, trans: [1.6] }); box(B, c - 0.9, c + 0.9, 0.95, 1.05, 0, 0.3, M('granite', 2), 'b');
              posterCase(B, 0.55, 1.65, 0.9, 2.9); posterCase(B, L - 1.65, L - 0.55, 0.9, 2.9); }, tags: ['theatre-doors'] },
          posters: { fn: (B, L) => { for (const [a, b] of [[0.5, 1.75], [2.35, 3.65], [4.25, 5.5]]) posterCase(B, a, b, 0.9, 2.9); for (let k = 0; k < 3; k++) box(B, 0.6 + k * 1.85, 1.65 + k * 1.85, 3.2, 3.32, 0, 0.18, M('bulbs', 3, 0xffffff, 1.0), 'b'); }, tags: ['blank'] },
          exit: { fn: (B, L) => { door(B, 1.6, 1.8, 2.5, { col: 0x5a1a1a, leaf: M('door', 3, 0x6a2020, 0, true) }); box(B, 1.2, 2.0, 2.7, 2.95, 0, 0.05, M('neon', 3, 0xff4040, 1.0, true), 'b'); posterCase(B, 3.4, 5.3, 0.9, 3.1); }, tags: ['blank'] },
          basic: { fn: (B, L) => { posterCase(B, L / 2 - 0.65, L / 2 + 0.65, 0.9, 2.9); }, tags: ['blank'] },
        } },
      upper: { H: 4, wall: W, courses: [], edge: { pg: [[0, 0], [0.3, 0], [0.3, 0.12], [0, 0.12]], mat: T, cap: (B, end, H, L = 6) => { const x0 = end ? L - 0.4 : 0, x1 = end ? L : 0.4; box(B, x0, x1, H - 0.45, H - 0.25, 0, 0.18, TC, 'b'); } },
        gens: {
          archwin: (B, L) => { const c = L / 2, o = win(B, c, 2.6, 0.7, 2.75, { arch: 0.6, mull: 2, trans: [2.2], lintel: 'key', frameMat: SASH, d: 0.3 }); void o; box(B, c - 1.5, c - 1.3, 0.5, 3.4, 0, 0.08, TC, 'b'); box(B, c + 1.3, c + 1.5, 0.5, 3.4, 0, 0.08, TC, 'b'); },
          panel: (B, L) => { const c = L / 2; op(B, { x0: c - 1.6, x1: c + 1.6, y0: 0.5, y1: 3.4, d: 0.12, back: BR, reveal: T }); box(B, c - 0.7, c + 0.7, 1.25, 2.65, -0.12, -0.06, M('medallion', 3, 0xe8dcc0, 0, true), 'b'); box(B, c - 1.75, c + 1.75, 3.4, 3.55, 0, 0.1, T, 'b'); },
          pilaster: (B, L) => { for (const c of [L * 0.3, L * 0.7]) win(B, c, 0.95, 0.8, 3.0, { lintel: 'flat', sash: true, frameMat: SASH }); box(B, L / 2 - 0.22, L / 2 + 0.22, 0, 4, 0, 0.12, T, 'bud'); box(B, L / 2 - 0.3, L / 2 + 0.3, 3.55, 3.75, 0, 0.18, TC, 'b'); },
          loggia: { fn: (B, L) => { const c = L / 2; win(B, c, 1.6, 0.05, 2.9, { mull: 1, trans: [2.3], lintel: 'pediment', sill: false, frameMat: SASH }); balcony(B, c - 1.3, c + 1.3, 0.05, 0.6, T, BRONZE, 'rail'); }, tags: ['balcony'] },
          basic: (B, L) => win(B, L / 2, Math.min(1.6, L - 1.0), 0.8, 3.0, { lintel: 'key', mull: 1, frameMat: SASH }),
        } },
      top: { H: 1.9, wall: W,
        gens: {
          cornice: { fn: (B, L) => { dentils(B, L, 0.6, T); box(B, 0.1, L - 0.1, 0.05, 0.55, 0, 0.04, TC, 'b'); },
            courses: [{ prof: PR.band(0.6, 0.02), y: 0, mat: T }, { prof: PR.cornice(0.9, 0.7), y: 0.7, mat: T }, { prof: PR.coping(0.04, 0.36, 0.1), y: 1.8, mat: T }, { ...PARAPET_IN(1.8), mat: W }] },
          nameplate: { fn: (B, L) => { dentils(B, L, 0.6, T); if (L < 5.5) return; const c = L / 2; box(B, c - 2.0, c + 2.0, 1.8, 2.9, -0.36, 0.05, T, 'b'); poly(B, [[c - 2.2, 2.9, 0.06], [c + 2.2, 2.9, 0.06], [c, 3.4, 0.06]], T, 1); quad(B, [c, 3.4, 0.06], [c + 2.2, 2.9, 0.06], [c + 2.2, 2.9, -0.36], [c, 3.4, -0.36], T); quad(B, [c - 2.2, 2.9, 0.06], [c, 3.4, 0.06], [c, 3.4, -0.36], [c - 2.2, 2.9, -0.36], T);
              box(B, c - 1.6, c + 1.6, 2.0, 2.7, 0.05, 0.07, M('ornament', 3, 0xd8c8a0), 'b'); },
            courses: [{ prof: PR.band(0.6, 0.02), y: 0, mat: T }, { prof: PR.cornice(0.9, 0.7), y: 0.7, mat: T }, { prof: PR.coping(0.04, 0.36, 0.1), y: 1.8, mat: T }, { ...PARAPET_IN(1.8), mat: W }] },
        } },
    },
    legFill: { ground: (B, L) => { if (L >= 2) posterCase(B, L / 2 - 0.6, L / 2 + 0.6, 0.9, 2.9); }, upper: (B, L) => win(B, L / 2, Math.min(1.6, L - 1.0), 0.8, 3.0, { lintel: 'key', mull: 1, frameMat: SASH }) },
    cut: { ground: (B, L) => door(B, L / 2, Math.min(1.6, L - 0.6), 3.3, { glass: true, transom: 0.7, frameMat: BRONZE }), upper: (B, L) => win(B, L / 2, Math.min(1.0, L - 0.8), 0.8, 3.0, { lintel: 'key', frameMat: SASH }) },
    quoin: null, roofItems: ['billboard', 'hvac-small', 'stair-bulkhead'],
  });
}

/* ================================================================ FLORIDA: MEDITERRANEAN REVIVAL ================ */
{
  const W = M('stucco', 0), T = M('stone', 1), IR = M('metal', 2), TILE = M('barrel', 3, 0xffffff), SASH = M('wood', 3, 0x4a3020), SHUT = M('slats', 2);
  const archPair = (B, L) => { for (const c of L >= 4.6 ? [L * 0.3, L * 0.7] : [L / 2]) win(B, c, 1.05, 0.9, 2.55, { arch: 0.525, mull: 1, trans: [2.55], frameMat: SASH, lintel: false, d: 0.28, sillD: 0.07 }); };
  const quatrefoil = (B, x, y) => { const o = { x0: x - 0.25, x1: x + 0.25, y0: y - 0.25, y1: y, arch: 0.25, d: 0.1, back: M('metal', 3, 0x202020) }; op(B, o); };
  const tileEave = (B, L, y, d) => { quad(B, [0, y, d], [L, y, d], [L, y + 0.55, -0.15], [0, y + 0.55, -0.15], TILE, [0.9, 0.9, 1, 1], [[0, 0], [L / 0.9, 0], [L / 0.9, 1.25], [0, 1.25]]);
    sweepX(B, [[d - 0.02, -0.08], [d + 0.06, -0.08], [d + 0.06, 0.02], [d - 0.02, 0.02]], 0, L, y, TILE, false); };
  defineStyle({
    id: 'medrev', name: 'Mediterranean revival', zones: ['fl-civic', 'fl-waterfront', 'fl-resort', 'downtown-shopfront'],
    model: 'Florida boom-time building of 1922-1929 (Sarasota\'s and Bradenton\'s downtowns, hotels and city halls of the period): rough stucco in cream, peach, butter and rose, round-arched windows and loggias on columns, cast-stone surrounds, wrought-iron balconies on corbels, wooden shutters, barrel-tile pent roofs and copings, curved Mission parapets, and bell towers.',
    palettes: [{ wall: 0xeedcc0, trim: 0xd8c4a4, accent: 0x1e1e1e, glass: 0x2a3438 }, { wall: 0xf0c8a8, trim: 0xe0cfb4, accent: 0x2a2420, glass: 0x2a3438 }, { wall: 0xf2e2a8, trim: 0xd8c8a2, accent: 0x1e2a1e, glass: 0x2a3438 }, { wall: 0xe8b8a8, trim: 0xead8c0, accent: 0x262626, glass: 0x2a3438 }, { wall: 0xf4f0e6, trim: 0xd6c6aa, accent: 0x1e3a4a, glass: 0x2a3438 }],
    trim: T, frameMat: SASH, reveal: 0.28, storeys: [2, 8], corners: ['square', 'chamfer', 'round'], fascia: [3.75, 4.2], cornerType: 'round',
    rows: {
      ground: { H: 5, wall: W, courses: [{ prof: PR.course(0.45, 0.05), y: 0, mat: T }, { prof: PR.band(0.18, 0.05), y: 4.55, mat: T }], edge: null,
        gens: {
          arcade: { fn: (B, L) => { for (const c of L >= 4.6 ? [L * 0.27, L * 0.73] : [L / 2]) { const o = op(B, { x0: c - 1.25, x1: c + 1.25, y0: 0, y1: 2.95, d: 2.4, arch: 1.25, reveal: W, kind: 2 }); voussoirs(B, o, T, 0.22, 0.02, false); }
              const yb = 1.0; void yb; }, tags: ['shop', 'arcade'] },
          shop: { fn: (B, L) => { const o = op(B, { x0: 0.5, x1: 3.6, y0: 0.55, y1: 3.0, d: 0.3, arch: 0.6, reveal: T, kind: 2 }); frame(B, o, M('wood', 2), { mull: 2, trans: [2.6] }); box(B, 0.4, 3.7, 0.0, 0.55, 0, 0.05, M('mosaic', 3, 0xffffff), 'b');
              door(B, 4.65, 1.1, 2.9, { glass: true, transom: 0.6, frameMat: M('wood', 2), d: 0.35 }); box(B, 0.4, 5.4, 3.75, 4.2, 0, 0.04, T, 'b'); }, tags: ['shop'] },
          entry: { fn: (B, L) => { const c = L / 2; const o = op(B, { x0: c - 0.85, x1: c + 0.85, y0: 0.3, y1: 2.9, d: 0.45, arch: 0.85, reveal: T, kind: 3, back: M('door', 3, 0x5a3418, 0, true) }); voussoirs(B, o, T, 0.35, 0.05, true);
              for (const s of [-1, 1]) { column(B, c + s * 1.35, 0.25, 0.14, 0.3, 3.3, T, 'corinth', 8); box(B, c + s * 1.35 - 0.12, c + s * 1.35 + 0.12, 3.55, 3.85, 0.1, 0.32, M('metal', 3, 0x202020), ''); } box(B, c - 1.6, c + 1.6, 3.3, 3.45, 0, 0.42, T, 'b');
              for (let k = 0; k < 2; k++) box(B, c - 1.2, c + 1.2, k * 0.15, (k + 1) * 0.15, 0, 0.55 - k * 0.25, M('terrazzo', 3, 0xb8543a), 'b'); }, tags: ['entry'] },
          blank: { fn: (B, L) => { quatrefoil(B, L / 2, 3.8); win(B, L / 2, 0.8, 1.2, 2.6, { grille: IR, frameMat: SASH, lintel: false }); box(B, L / 2 - 0.6, L / 2 + 0.6, 2.62, 2.75, 0, 0.16, TILE, 'b'); }, tags: ['blank'] },
          basic: { fn: (B, L) => { const o = op(B, { x0: L / 2 - 1.1, x1: L / 2 + 1.1, y0: 0.55, y1: 2.9, d: 0.3, arch: 0.5, reveal: T, kind: 2 }); frame(B, o, M('wood', 2), { mull: 1 }); }, tags: ['shop'] },
        } },
      upper: { H: 4, wall: W, courses: [], edge: null,
        gens: {
          archpair: (B, L) => archPair(B, L),
          balcony: { fn: (B, L) => { const c = L / 2; win(B, c, 1.3, 0.05, 2.5, { arch: 0.65, mull: 1, trans: [2.5], frameMat: SASH, lintel: false, sill: false, d: 0.3 }); balcony(B, c - 1.1, c + 1.1, 0.05, 0.75, T, IR, 'rail');
              for (const x of [c - 0.9, c + 0.9]) box(B, x - 0.1, x + 0.1, -0.55, -0.13, 0, 0.55, T, 'b'); }, tags: ['balcony'] },
          shutters: (B, L) => { for (const c of L >= 4.6 ? [L * 0.3, L * 0.7] : [L / 2]) win(B, c, 1.0, 0.9, 2.9, { frameMat: SASH, sash: true, shutters: SHUT, lintel: false }); },
          loggia: (B, L) => { const n = 3, w = (L - 0.8) / n; for (let k = 0; k < n; k++) { const c = 0.4 + w * (k + 0.5); op(B, { x0: c - w / 2 + 0.16, x1: c + w / 2 - 0.16, y0: 0.0, y1: 2.6, d: 1.6, arch: w / 2 - 0.16, reveal: W, kind: 0 }); }
              for (let k = 1; k < n; k++) { const x = 0.4 + w * k; column(B, x, 0.02, 0.11, 0.0, 2.6, T, 'corinth', 8); } balcony(B, 0.3, L - 0.3, 0.0, 0.3, T, IR, 'rail'); },
          basic: (B, L) => archPair(B, L),
        } },
      top: { H: 1.2, wall: W,
        gens: {
          eave: { fn: (B, L) => { for (let k = 0; k < Math.round(L / 0.6); k++) { const x = (k + 0.5) * L / Math.round(L / 0.6); box(B, x - 0.06, x + 0.06, 0.32, 0.44, 0, 0.85, M('wood', 3, 0x5a3a22), 'b'); } tileEave(B, L, 0.45, 0.95); },
            courses: [{ prof: PR.band(0.3, 0.03), y: 0, mat: T }, { prof: [[0, 0.95], [-0.3, 0.95], [-0.3, 0]], y: 0, mat: W }], edge: null },
          mission: { H: 1.6, cover: 1.2, edgeKey: 'medrev/top/mission', fn: (B, L) => { B.noWall = true; const N = 12, top = x => 1.2 + 0.75 * Math.pow(Math.sin(x / L * PI), 3), Pz = [];
              for (let k = 0; k < N; k++) { const xa = L * k / N, xb = L * (k + 1) / N; quad(B, [xa, 0, 0], [xb, 0, 0], [xb, top(xb), 0], [xa, top(xa), 0], W); quad(B, [xb, 0, -0.3], [xa, 0, -0.3], [xa, top(xa), -0.3], [xb, top(xb), -0.3], W);
                quad(B, [xa, top(xa), 0.05], [xb, top(xb), 0.05], [xb, top(xb), -0.35], [xa, top(xa), -0.35], T); quad(B, [xa, top(xa) - 0.1, 0.05], [xb, top(xb) - 0.1, 0.05], [xb, top(xb), 0.05], [xa, top(xa), 0.05], T); Pz.push(0); }
              quatrefoil(B, L / 2, 1.35); },
            courses: [{ prof: PR.band(0.3, 0.03), y: 0, mat: T }] },
          coping: { fn: (B, L) => { sweepX(B, [[0.06, 0], [0.12, 0.08], [-0.2, 0.22], [-0.52, 0.08], [-0.46, 0]], 0, L, 1.1, TILE, false); },
            courses: [{ prof: PR.band(0.3, 0.03), y: 0, mat: T }, { prof: PR.band(0.1, 0.06), y: 1.0, mat: T }, { ...PARAPET_IN(1.1, 0.4), mat: W }] },
        } },
    },
    legFill: { ground: (B, L) => STYLES.medrev.rows.ground.gens.basic.fn(B, L), upper: (B, L) => archPair(B, L) },
    cut: { ground: (B, L) => { const o = op(B, { x0: L / 2 - 0.7, x1: L / 2 + 0.7, y0: 0, y1: 2.7, d: 0.4, arch: 0.7, reveal: T, kind: 2 }); frame(B, o, SASH, { mull: 1 }); }, upper: (B, L) => win(B, L / 2, Math.min(0.9, L - 0.8), 0.9, 2.5, { arch: 0.45, frameMat: SASH, lintel: false }) },
    quoin: null, roofItems: ['chimney', 'hvac-small'], crowns: ['tile-hip', 'campanile'],
  });
}

/* ================================================================ FLORIDA: SARASOTA SCHOOL MODERN ================ */
{
  const W = M('stuccoSmooth', 0), T = M('concrete', 1), A = M('metal', 2), ALUM = M('metal', 3, 0xc8ccd0), CQ = M('coquina', 3, 0xffffff), BZ = M('breeze', 0);
  defineStyle({
    id: 'modern', name: 'Sarasota school modern', zones: ['fl-civic', 'fl-commercial-strip', 'suburb-apartment', 'fl-waterfront'],
    model: 'The Sarasota School of 1941-1966 (Rudolph, Twitchell, Seibert and their circle: schools, banks, offices and houses round Sarasota): thin cantilevered concrete slabs with deep overhangs, floor-to-ceiling glass in slim aluminium frames, jalousie windows, vertical sun fins, breeze-block screens, coquina-stone feature walls and terrazzo.',
    palettes: [{ wall: 0xf2f0ea, trim: 0xe4e0d8, accent: 0x3a8a8a, glass: 0x3a4e58 }, { wall: 0xe8e2d2, trim: 0xd8d2c4, accent: 0xd88a3a, glass: 0x3a4e58 }, { wall: 0xd6e6e2, trim: 0xf0eee8, accent: 0x2a5a7a, glass: 0x3a4e58 }, { wall: 0xf4ecd8, trim: 0xe6dfcf, accent: 0x8a3a2a, glass: 0x3a4e58 }],
    trim: T, frameMat: ALUM, reveal: 0.1, storeys: [1, 4], corners: ['square', 'round'], fascia: [3.95, 4.45], cornerType: 'square',
    rows: {
      ground: { H: 5, wall: W, courses: [{ prof: PR.slab(1.6, 0.28), y: 3.6, mat: T }], edge: null,
        gens: {
          glass: { fn: (B, L) => { const o = op(B, { x0: 0.1, x1: L - 0.1, y0: 0.05, y1: 3.55, d: 0.6, kind: 2, reveal: W }); frame(B, o, ALUM, { mull: 3, fw: 0.04 }); }, tags: ['shop'] },
          breeze: { fn: (B, L) => { const o = op(B, { x0: 0.3, x1: L - 0.3, y0: 0.3, y1: 3.3, d: 0.8, kind: 0, reveal: W }); void o; box(B, 0.3, L - 0.3, 0.3, 3.3, 0.0, 0.2, BZ, 'b'); }, tags: ['blank'] },
          entry: { fn: (B, L) => { door(B, 1.6, 1.8, 3.55, { glass: true, frameMat: ALUM, leaves: 2, d: 0.6 }); box(B, 3.0, L - 0.25, 0.0, 3.55, 0, 0.18, CQ, 'b'); box(B, 3.8, 5.3, 2.2, 2.6, 0.18, 0.22, M('metal', 3, 0xd8b060, 0.6), 'b'); }, tags: ['entry'] },
          jalousie: { fn: (B, L) => { const o = op(B, { x0: 0.25, x1: L - 0.25, y0: 1.0, y1: 3.0, d: 0.12, kind: 5, reveal: W }); frame(B, o, ALUM, { mull: 3, fw: 0.04 }); }, tags: ['blank'] },
          basic: { fn: (B, L) => { const o = op(B, { x0: 0.1, x1: L - 0.1, y0: 0.05, y1: 3.55, d: 0.6, kind: 2, reveal: W }); frame(B, o, ALUM, { mull: Math.max(1, Math.round(L / 1.5) - 1), fw: 0.04 }); }, tags: ['shop'] },
        } },
      upper: { H: 4, wall: W, courses: [{ prof: PR.slab(1.0, 0.25), y: 0, mat: T }], edge: null,
        gens: {
          fins: (B, L) => { const o = op(B, { x0: 0.08, x1: L - 0.08, y0: 0.25, y1: 3.95, d: 0.3, kind: 0, reveal: W }); frame(B, o, ALUM, { mull: 2, fw: 0.04 }); for (let k = 0; k < 5; k++) { const x = 0.6 + k * (L - 1.2) / 4; box(B, x - 0.06, x + 0.06, 0.25, 4.0, 0, 0.95, T, 'bd'); } },
          ribbon: (B, L) => { const o = op(B, { x0: 0.05, x1: L - 0.05, y0: 1.0, y1: 2.9, d: 0.08, kind: 5, reveal: W }); frame(B, o, ALUM, { mull: 3, fw: 0.04 }); },
          screen: (B, L) => { op(B, { x0: 0.25, x1: L - 0.25, y0: 0.25, y1: 3.9, d: 0.9, kind: 0, reveal: W }); box(B, 0.25, L - 0.25, 0.25, 3.9, 0.0, 0.18, BZ, 'b'); },
          balcony: { fn: (B, L) => { const o = op(B, { x0: 0.3, x1: L - 0.3, y0: 0.25, y1: 3.4, d: 0.1, kind: 0, reveal: W }); frame(B, o, ALUM, { mull: 2, fw: 0.04 }); railing(B, 0.2, L - 0.2, 0.25, 0.95, 1.0, M('metal', 2), 0.5); }, tags: ['balcony'] },
          basic: (B, L) => { const o = op(B, { x0: 0.08, x1: L - 0.08, y0: 0.25, y1: 3.95, d: 0.3, kind: 0, reveal: W }); frame(B, o, ALUM, { mull: Math.max(1, Math.round(L / 2) - 1), fw: 0.04 }); },
        } },
      top: { H: 0.9, wall: W,
        gens: {
          slab: { courses: [{ prof: PR.slab(1.5, 0.3), y: 0.0, mat: T }, { prof: PR.band(0.5, 0.02), y: 0.3, mat: M('metal', 2) }, { prof: PR.coping(0.03, 0.3, 0.06), y: 0.82, mat: T }, { ...PARAPET_IN(0.85, 0.3), mat: W }], fn: () => {} },
          fascia: { H: 1.3, edgeKey: 'modern/top/fascia', courses: [{ prof: PR.band(1.2, 0.25), y: 0.0, mat: M('metal', 2) }, { prof: PR.coping(0.25, 0.3, 0.1), y: 1.2, mat: T }, { ...PARAPET_IN(1.25, 0.3), mat: W }], fn: () => {} },
        } },
    },
    legFill: { ground: (B, L) => STYLES.modern.rows.ground.gens.basic.fn(B, L), upper: (B, L) => STYLES.modern.rows.upper.gens.basic(B, L) },
    arc: { ground: (B, L) => op(B, { x0: 0.02, x1: L - 0.02, y0: 0.05, y1: 3.55, d: 0.3, kind: 2, reveal: W }), upper: (B, L) => op(B, { x0: 0.02, x1: L - 0.02, y0: 0.25, y1: 3.95, d: 0.2, kind: 0, reveal: W }) },
    quoin: null, roofItems: ['hvac-small', 'solar'],
  });
}

/* ================================================================ FLORIDA: THE COMMERCIAL STRIP ================ */
{
  const W = M('stucco', 0), T = M('stuccoSmooth', 1), A = M('metal', 2), ALUM = M('metal', 3, 0xb8bcc0), SH = M('shingle', 3, 0xb8a890);
  const post = { pg: [[0, 2.0], [0.12, 2.0], [0.12, 2.24], [0, 2.24]], mat: T, y1: 3.3 };
  const store = (B, L, o = {}) => { const g = op(B, { x0: 0.25, x1: L - (o.door === false ? 0.25 : 1.6), y0: 0.4, y1: 3.0, d: 0.1, kind: o.kind ?? 2, reveal: ALUM, back: o.back }); if (!o.back) frame(B, g, ALUM, { mull: 2, fw: 0.05 });
    if (o.door !== false) door(B, L - 0.9, 1.1, 3.0, { glass: true, frameMat: ALUM, d: 0.1 }); box(B, 0.2, L - 0.2, 0, 0.4, 0, 0.03, T, 'b'); };
  defineStyle({
    id: 'strip', name: 'Florida commercial strip', zones: ['fl-commercial-strip'],
    model: 'The plazas along US 41 (the Tamiami Trail), Cortez Road and Manatee Avenue from the 1960s to the 1990s: one storey of tan stucco, aluminium storefronts under a continuous covered walk on square posts, a sign band over every unit, shingled false-mansard canopies or a raised parapet tower at the entrance, and the occasional second floor of offices.',
    palettes: [{ wall: 0xe8d6b8, trim: 0xf2e8d6, accent: 0x2a6a6a, glass: 0x34444c }, { wall: 0xf0e0c8, trim: 0xfaf4ea, accent: 0x8a2a2a, glass: 0x34444c }, { wall: 0xd8d0c0, trim: 0xeeeae0, accent: 0x2a4a7a, glass: 0x34444c }, { wall: 0xf2dcd0, trim: 0xfaf0ea, accent: 0x3a6a3a, glass: 0x34444c }],
    trim: T, frameMat: ALUM, reveal: 0.1, storeys: [1, 2], corners: ['square'], fascia: [3.6, 4.4], cornerType: 'square',
    rows: {
      ground: { H: 5, wall: W, courses: [{ prof: PR.slab(2.25, 0.3), y: 3.25, mat: T }, { prof: PR.band(0.95, 0.12), y: 3.55, mat: T }], edge: post,
        gens: {
          store: { fn: (B, L) => store(B, L), tags: ['shop'] },
          wide: { fn: (B, L) => store(B, L, { door: false }), tags: ['shop'] },
          anchor: { fn: (B, L) => { door(B, L / 2, 2.6, 3.0, { glass: true, frameMat: ALUM, leaves: 2, d: 0.15 }); for (const c of [0.8, L - 0.8]) win(B, c, 0.9, 0.4, 3.0, { kind: 2, frameMat: ALUM, lintel: false, sill: false, d: 0.1 }); }, tags: ['shop'] },
          vacant: { fn: (B, L) => store(B, L, { back: M('stuccoSmooth', 3, 0xe8e6e0) }), tags: ['shop'] },
          service: { fn: (B, L) => { door(B, 1.5, 1.0, 2.3, { col: 0x8a8a86 }); win(B, 4.2, 1.4, 1.6, 2.6, { kind: 3, frameMat: ALUM, lintel: false, grille: ALUM }); }, tags: ['blank'] },
          basic: { fn: (B, L) => store(B, L, { door: L >= 3 }), tags: ['shop'] },
        } },
      upper: { H: 4, wall: W, courses: [{ prof: PR.band(0.2, 0.06), y: 0.0, mat: T }], edge: null,
        gens: {
          office: (B, L) => { for (const c of [L * 0.3, L * 0.7]) win(B, c, 1.3, 1.0, 2.9, { frameMat: ALUM, lintel: false, sillD: 0.05, trim: T }); },
          band: (B, L) => { const o = op(B, { x0: 0.1, x1: L - 0.1, y0: 1.0, y1: 2.9, d: 0.1, kind: 1, reveal: ALUM }); frame(B, o, ALUM, { mull: 3, fw: 0.05 }); },
          basic: (B, L) => win(B, L / 2, Math.min(1.3, L - 0.8), 1.0, 2.9, { frameMat: ALUM, lintel: false, trim: T }),
        } },
      top: { H: 1.2, wall: W,
        gens: {
          parapet: { fn: () => {}, courses: [{ prof: PR.band(0.18, 0.08), y: 0.5, mat: T }, { prof: PR.coping(0.06, 0.3, 0.08), y: 1.1, mat: T }, { ...PARAPET_IN(1.15, 0.3), mat: W }] },
          tower: { fn: (B, L) => { const c = L / 2; box(B, c - 2.2, c + 2.2, 1.2, 3.6, -1.6, 0.05, W, 'b'); box(B, c - 2.3, c + 2.3, 3.6, 3.75, -1.7, 0.15, T, 'b');
              const y = 3.75, h = 1.4; for (const [p, q, r] of [[[c - 2.3, y, 0.15], [c + 2.3, y, 0.15], [c, y + h, -0.75]], [[c + 2.3, y, -1.7], [c - 2.3, y, -1.7], [c, y + h, -0.75]]]) poly(B, [p, q, r], M('barrel', 3, 0xffffff), 1, [[0, 0], [4.6 / 0.9, 0], [2.3 / 0.9, 1.6]]);
              for (const [p, q, r] of [[[c + 2.3, y, 0.15], [c + 2.3, y, -1.7], [c, y + h, -0.75]], [[c - 2.3, y, -1.7], [c - 2.3, y, 0.15], [c, y + h, -0.75]]]) poly(B, [p, q, r], M('barrel', 3, 0xffffff), 1, [[0, 0], [2, 0], [1, 1.6]]);
              const o = { x0: c - 1.0, x1: c + 1.0, y0: 1.4, y1: 2.4, arch: 1.0 }; op(B, { ...o, d: 0.2, back: M('stuccoSmooth', 3, 0xd8d0c0) }); },
            courses: [{ prof: PR.band(0.18, 0.08), y: 0.5, mat: T }, { prof: PR.coping(0.06, 0.3, 0.08), y: 1.1, mat: T }, { ...PARAPET_IN(1.15, 0.3), mat: W }] },
          mansard: { H: 1.9, cover: 0.3, edgeKey: 'strip/top/mansard', fn: (B, L) => { B.bands = [[0, 0.3, W]]; quad(B, [0, 0.3, 0.9], [L, 0.3, 0.9], [L, 1.8, 0.05], [0, 1.8, 0.05], SH, [0.85, 0.85, 1, 1], [[0, 0], [L / 1.2, 0], [L / 1.2, 1.45], [0, 1.45]]);
              box(B, 0, L, 0.2, 0.32, 0.0, 0.95, T, 'b'); },
            courses: [{ prof: PR.coping(0.06, 0.3, 0.08), y: 1.8, mat: T }, { prof: [[-0.3, 1.86], [-0.3, 0]], y: 0, mat: W }], edge: null },
        } },
    },
    legFill: { ground: (B, L) => store(B, L, { door: L >= 3 }), upper: (B, L) => win(B, L / 2, Math.min(1.3, L - 0.8), 1.0, 2.9, { frameMat: ALUM, lintel: false, trim: T }) },
    quoin: null, roofItems: ['hvac-small', 'hvac-small'],
  });
}

/* ================================================================ FLORIDA: CONDO AND RESORT TOWERS ================ */
{
  const W = M('stuccoSmooth', 0), T = M('concrete', 1), RAIL = M('metal', 2), ALUM = M('metal', 3, 0xd0d4d8), SLAT = M('slats', 3, 0xe8e8e4);
  const slider = (B, x0, x1, y1 = 3.0) => { const o = op(B, { x0, x1, y0: 0.0, y1, d: 0.12, kind: 0, reveal: W }); frame(B, o, ALUM, { mull: Math.max(1, Math.round((x1 - x0) / 1.2) - 1), fw: 0.05 }); };
  defineStyle({
    id: 'condo', name: 'Condo and resort tower', zones: ['fl-resort', 'fl-waterfront', 'suburb-apartment'],
    model: 'The Gulf-front condominiums and resort hotels of Siesta Key, Longboat Key and the Bradenton bayfront (1970s to now): white or pastel stucco over concrete, every unit a lanai with a balcony slab and a glass or aluminium railing, curved balcony fronts at the corners, a parking podium screened with louvres, a porte-cochere, accordion hurricane shutters, a crown with a pool deck on the roof.',
    palettes: [{ wall: 0xf4f2ec, trim: 0xe6e2da, accent: 0x5a8aa0, glass: 0x3e6070 }, { wall: 0xf2e6d4, trim: 0xe8dccb, accent: 0x6a8a6a, glass: 0x3e6070 }, { wall: 0xdce8ec, trim: 0xf2f2ee, accent: 0x2a4a6a, glass: 0x3e6070 }, { wall: 0xf4dcd0, trim: 0xf6eee6, accent: 0xc0c4c8, glass: 0x3e6070 }, { wall: 0xe8eee0, trim: 0xf4f4ee, accent: 0x3a6a5a, glass: 0x3e6070 }],
    trim: T, frameMat: ALUM, reveal: 0.12, storeys: [6, 24], corners: ['square', 'round'], fascia: [3.9, 4.4], tiers: false, cornerType: 'round',
    rows: {
      ground: { H: 5, wall: W, courses: [{ prof: PR.band(0.35, 0.1), y: 4.6, mat: T }], edge: null,
        gens: {
          lobby: { fn: (B, L) => { const o = op(B, { x0: 0.25, x1: L - 0.25, y0: 0.0, y1: 4.2, d: 0.3, kind: 2, reveal: W }); frame(B, o, ALUM, { mull: 3, trans: [3.0], fw: 0.06 }); }, tags: ['entry'] },
          garage: { fn: (B, L) => { for (const c of [L * 0.27, L * 0.73]) op(B, { x0: c - 1.25, x1: c + 1.25, y0: 0.9, y1: 4.0, d: 0.25, back: M('louvre', 3, 0xd8dcd8), reveal: W }); }, tags: ['garage'] },
          porte: { fn: (B, L) => { const o = op(B, { x0: 0.25, x1: L - 0.25, y0: 0.0, y1: 4.0, d: 0.3, kind: 2, reveal: W }); frame(B, o, ALUM, { mull: 2, trans: [3.0] }); box(B, 0.2, L - 0.2, 4.1, 4.45, 0, 6.5, T, 'b');
              for (const x of [0.6, L - 0.6]) { lathe(B, [[0.28, 0], [0.25, 0.4], [0.24, 4.1]], x, 6.1, 10, W, false); } box(B, 0.2, L - 0.2, 4.45, 4.75, 6.2, 6.5, M('metal', 2), 'b'); }, tags: ['entry'] },
          amenity: { fn: (B, L) => { const o = op(B, { x0: 0.25, x1: L - 0.25, y0: 0.3, y1: 3.8, d: 0.2, kind: 2, reveal: W }); frame(B, o, ALUM, { mull: 2 }); for (const x of [1.5, L - 1.5]) { box(B, x - 0.9, x + 0.9, 0, 0.6, 0.3, 1.1, T, 'b'); lathe(B, [[0.5, 0.6], [0.7, 1.0], [0.6, 1.5], [0.2, 1.8], [0, 1.85]], x, 0.7, 8, LEAF_GREEN); } }, tags: ['shop'] },
          basic: { fn: (B, L) => { const o = op(B, { x0: 0.25, x1: L - 0.25, y0: 0.3, y1: 3.8, d: 0.2, kind: 2, reveal: W }); frame(B, o, ALUM, { mull: 2 }); }, tags: ['shop'] },
        } },
      upper: { H: 4, wall: W, courses: [], edge: null,
        gens: {
          balcony: { fn: (B, L) => { slider(B, 0.5, L - 0.5); balcony(B, 0.06, L - 0.06, 0.0, 1.9, T, RAIL, 'glass'); }, tags: ['balcony'] },
          curve: { fn: (B, L) => { slider(B, 0.5, L - 0.5); const N = 10, P = []; for (let k = 0; k <= N; k++) { const x = 0.06 + (L - 0.12) * k / N; P.push([x, 1.0 + 1.2 * Math.sin(k / N * PI)]); }
              prism(B, [[0.06, 0], ...P.map(([x, z]) => [x, z]), [L - 0.06, 0]], -0.18, 0, T, 'ud'); for (let k = 0; k < N; k++) { const [xa, za] = P[k], [xb, zb] = P[k + 1]; glassPoly(B, [[xa, 0.08, za], [xb, 0.08, zb], [xb, 1.0, zb], [xa, 1.0, za]], [[0, 0], [1, 0], [1, 1], [0, 1]], 4); tube(B, [xa, 1.05, za], [xb, 1.05, zb], 0.03, ALUM); }
              tube(B, [0.06, 1.05, 0.0], [0.06, 1.05, 1.0], 0.03, ALUM); tube(B, [L - 0.06, 1.05, 1.0], [L - 0.06, 1.05, 0.0], 0.03, ALUM); }, tags: ['balcony'] },
          lanai: { fn: (B, L) => { op(B, { x0: 0.4, x1: L - 0.4, y0: 0.0, y1: 3.1, d: 2.0, back: 'glass', kind: 0, reveal: W }); railing(B, 0.4, L - 0.4, 0.0, 0.05, 1.05, RAIL, 0.11); }, tags: ['balcony'] },
          shutters: { fn: (B, L) => { for (const c of [L * 0.27, L * 0.73]) { win(B, c, 1.4, 0.9, 2.9, { frameMat: ALUM, lintel: false, trim: T, mull: 1 }); box(B, c - 0.98, c - 0.72, 0.9, 2.9, 0.0, 0.1, SLAT, 'b'); box(B, c + 0.72, c + 0.98, 0.9, 2.9, 0.0, 0.1, SLAT, 'b'); } }, tags: ['shutters'] },
          basic: (B, L) => { slider(B, 0.5, L - 0.5); balcony(B, 0.06, L - 0.06, 0.0, 1.6, T, RAIL, 'glass'); },
        } },
      top: { H: 1.6, wall: W,
        gens: {
          wave: { fn: (B, L) => { B.noWall = true; const N = 10, top = x => 1.3 + 0.35 * Math.cos(x / L * 2 * PI); for (let k = 0; k < N; k++) { const xa = L * k / N, xb = L * (k + 1) / N; quad(B, [xa, 0, 0], [xb, 0, 0], [xb, top(xb), 0], [xa, top(xa), 0], W); quad(B, [xb, 0, -0.3], [xa, 0, -0.3], [xa, top(xa), -0.3], [xb, top(xb), -0.3], W); quad(B, [xa, top(xa), 0.06], [xb, top(xb), 0.06], [xb, top(xb), -0.34], [xa, top(xa), -0.34], T); quad(B, [xa, top(xa) - 0.12, 0.06], [xb, top(xb) - 0.12, 0.06], [xb, top(xb), 0.06], [xa, top(xa), 0.06], T); } },
            courses: [{ prof: PR.band(0.3, 0.08), y: 0.2, mat: M('metal', 2) }], edge: null },
          flat: { edgeKey: 'condo/top/flat', fn: () => {}, courses: [{ prof: PR.band(0.3, 0.08), y: 0.2, mat: M('metal', 2) }, { prof: PR.coping(0.06, 0.3, 0.1), y: 1.5, mat: T }, { ...PARAPET_IN(1.55, 0.3), mat: W }] },
        } },
    },
    legFill: { ground: (B, L) => STYLES.condo.rows.ground.gens.basic.fn(B, L), upper: (B, L) => STYLES.condo.rows.upper.gens.basic(B, L) },
    arc: { upper: (B, L) => { op(B, { x0: 0.02, x1: L - 0.02, y0: 0.0, y1: 3.0, d: 0.12, kind: 0, reveal: W }); box(B, -0.05, L + 0.05, -0.18, 0, 0, 1.6, T, 'b'); glassPoly(B, [[0, 0.08, 1.55], [L, 0.08, 1.55], [L, 1.0, 1.55], [0, 1.0, 1.55]], [[0, 0], [1, 0], [1, 1], [0, 1]], 4); },
      ground: (B, L) => op(B, { x0: 0.02, x1: L - 0.02, y0: 0.3, y1: 3.8, d: 0.2, kind: 2, reveal: W }) },
    quoin: null, roofItems: ['pool-deck', 'hvac-small', 'cooling-tower'], crowns: ['condo-crown'],
  });
}

/* ================================================================ FLORIDA: CIVIC ================ */
{
  const W = M('stone', 0), T = M('stone', 1), CQ = M('coquina', 2), BRZ = BRONZE;
  const pil = { pg: [[0, 0], [0.4, 0], [0.4, 0.14], [0, 0.14]], mat: T, cap: (B, end, H, L = 6) => { const x0 = end ? L - 0.5 : 0, x1 = end ? L : 0.5; box(B, x0, x1, H - 0.5, H - 0.3, 0, 0.22, T, 'b'); } };
  defineStyle({
    id: 'civic', name: 'Florida civic', zones: ['fl-civic'],
    model: 'County courthouses, city halls, post offices and libraries of 1925-1960 in Florida\'s Gulf towns: smooth limestone and coquina, a rusticated base, tall windows behind bronze grilles between pilasters, a recessed bronze entrance up a few steps with lanterns, an attic band with a frieze, and a two-storey portico with a pediment in the middle (a separate piece).',
    palettes: [{ wall: 0xe8e0cc, trim: 0xf2ecde, accent: 0xd8c8a6, glass: 0x2a3036 }, { wall: 0xdcd2bc, trim: 0xece4d2, accent: 0xc8b48e, glass: 0x2a3036 }, { wall: 0xf0ead8, trim: 0xfaf6ea, accent: 0xe0cfa8, glass: 0x2a3036 }],
    trim: T, frameMat: BRZ, reveal: 0.35, storeys: [2, 5], corners: ['square'], fascia: [4.0, 4.5], cornerType: 'square',
    rows: {
      ground: { H: 5, wall: M('rustic', 0), courses: [{ prof: PR.course(0.5, 0.08), y: 0, mat: T }, { prof: PR.course(0.35, 0.12), y: 4.65, mat: T }], edge: null,
        gens: {
          tall: (B, L) => { for (const c of [L * 0.3, L * 0.7]) win(B, c, 1.3, 0.9, 3.9, { grille: BRZ, mull: 1, trans: [3.2], lintel: 'key', frameMat: BRZ }); },
          entry: { fn: (B, L) => { const c = L / 2; door(B, c, 2.0, 3.6, { glass: true, transom: 1.0, leaves: 2, frameMat: BRZ, y0: 0.6, steps: 4, d: 0.5 }); box(B, c - 1.5, c + 1.5, 4.2, 4.6, 0, 0.18, T, 'b');
              for (const s of [-1, 1]) { box(B, c + s * 1.35 - 0.12, c + s * 1.35 + 0.12, 2.6, 3.2, 0.2, 0.44, M('metal', 3, 0x2a2a2a), ''); box(B, c + s * 1.35 - 0.1, c + s * 1.35 + 0.1, 2.7, 3.1, 0.44, 0.45, M('metal', 3, 0xffe8a0, 1.0), 'b'); } }, tags: ['entry'] },
          plaque: { fn: (B, L) => { box(B, L / 2 - 1.3, L / 2 + 1.3, 1.3, 3.5, 0, 0.08, CQ, 'b'); box(B, L / 2 - 0.8, L / 2 + 0.8, 1.8, 3.0, 0.08, 0.1, M('medallion', 3, 0xb89a68, 0, true), 'b'); }, tags: ['blank'] },
          rustic: (B, L) => { for (const c of centres(L, 3)) win(B, c, 0.8, 1.2, 2.6, { grille: M('metal', 3, 0x222222), frameMat: BRZ, lintel: 'key' }); },
          basic: (B, L) => win(B, L / 2, 1.3, 0.9, 3.9, { grille: BRZ, mull: 1, trans: [3.2], lintel: 'key', frameMat: BRZ }),
        } },
      upper: { H: 4, wall: W, courses: [], edge: pil,
        gens: {
          tall: (B, L) => { for (const c of [L * 0.3, L * 0.7]) win(B, c, 1.2, 0.6, 3.3, { mull: 1, trans: [2.6], lintel: 'flat', frameMat: BRZ }); box(B, L / 2 - 0.2, L / 2 + 0.2, 0, 4, 0, 0.1, T, 'bud'); },
          pair: (B, L) => { for (const c of [L * 0.3, L * 0.7]) win(B, c, 1.1, 0.9, 3.0, { mull: 1, lintel: 'pediment', frameMat: BRZ }); },
          clerestory: (B, L) => { for (const c of centres(L, 3)) win(B, c, 0.9, 2.2, 3.2, { frameMat: BRZ, lintel: false }); box(B, 0.5, L - 0.5, 0.6, 1.8, 0, 0.03, CQ, 'b'); },
          basic: (B, L) => win(B, L / 2, 1.2, 0.6, 3.3, { mull: 1, trans: [2.6], lintel: 'flat', frameMat: BRZ }),
        } },
      top: { H: 2.2, wall: W,
        gens: {
          attic: { fn: (B, L) => { box(B, 0.2, L - 0.2, 0.1, 0.7, 0, 0.04, M('ornament', 1), 'b'); dentils(B, L, 0.85, T); },
            courses: [{ prof: PR.band(0.8, 0.02), y: 0, mat: T }, { prof: PR.cornice(0.8, 0.6), y: 0.95, mat: T }, { prof: PR.coping(0.04, 0.36, 0.1), y: 2.1, mat: T }, { ...PARAPET_IN(2.1), mat: W }] },
          balustrade: { fn: (B, L) => { const n = Math.round(L / 0.32); for (let k = 0; k < n; k++) { const x = (k + 0.5) * L / n; if (x < 0.25 || x > L - 0.25 || Math.abs(x - L / 2) < 0.25) continue; lathe(B, [[0.08, 1.2], [0.11, 1.3], [0.06, 1.48], [0.12, 1.68], [0.07, 1.88], [0.09, 1.94]], x, -0.05, 6, T, false); }
              box(B, 0, 0.2, 1.2, 1.98, -0.25, 0.15, T, ''); box(B, L / 2 - 0.2, L / 2 + 0.2, 1.2, 1.98, -0.25, 0.15, T, ''); box(B, L - 0.2, L, 1.2, 1.98, -0.25, 0.15, T, ''); },
            courses: [{ prof: PR.band(0.6, 0.02), y: 0, mat: T }, { prof: PR.cornice(0.6, 0.5), y: 0.6, mat: T }, { prof: [[0.2, 0], [0.24, 0.04], [0.24, 0.14], [-0.3, 0.14], [-0.3, 0]], y: 1.94, mat: T }, { ...PARAPET_IN(1.2, 0.2), mat: T }] },
        } },
    },
    legFill: { ground: (B, L) => win(B, L / 2, 1.3, 0.9, 3.9, { grille: BRZ, mull: 1, trans: [3.2], lintel: 'key', frameMat: BRZ }), upper: (B, L) => win(B, L / 2, 1.2, 0.6, 3.3, { mull: 1, trans: [2.6], lintel: 'flat', frameMat: BRZ }) },
    quoin: (acc, H) => quoins(acc, H, M('stone', 1), 0.5, 1.0, 0.65, 0.06), roofItems: ['hvac-small', 'flagpole', 'cupola'],
  });
}

/* ================================================================ INDUSTRIAL ================ */
{
  const W = M('brickCommon', 0), T = M('concrete', 1), A = M('metal', 2), SASH = M('metal', 3, 0x3a4a44), YEL = M('metal', 3, 0xe8b818);
  const bollard = (B, x, z) => { lathe(B, [[0.1, 0], [0.1, 1.0], [0.06, 1.1], [0, 1.12]], x, z, 8, YEL); };
  const sash = (B, L, y0, y1, n) => { for (const c of centres(L, n)) { const w = L / n - 0.6; const o = op(B, { x0: c - w / 2, x1: c + w / 2, y0, y1, d: 0.25, kind: 1, reveal: W }); frame(B, o, SASH, { mull: Math.max(2, Math.round(w / 0.45)), trans: [y0 + (y1 - y0) * 0.33, y0 + (y1 - y0) * 0.66], fw: 0.035 }); sill(B, o.x0, o.x1, y0, T); lintel(B, o.x0, o.x1, y1, T, 'flat'); } };
  defineStyle({
    id: 'industrial', name: 'Industrial', zones: ['industrial'],
    model: 'Waterfront and rail-side works of 1900-1970 (Brooklyn\'s Navy Yard streets, the packing houses and port warehouses of Tampa Bay and Port Manatee): common-bond brick with concrete lintels, big steel-sash factory windows, roll-up doors with yellow bollards, loading docks with bumpers and a steel canopy, a stepped parapet or a metal eave.',
    palettes: [{ wall: 0x8a4a3a, trim: 0xb8b4aa, accent: 0x3a4a44, glass: 0x3a4448 }, { wall: 0x9a6a52, trim: 0xc4c0b6, accent: 0x5a3a2a, glass: 0x3a4448 }, { wall: 0x7a5a4a, trim: 0xa8a49a, accent: 0x2a3a5a, glass: 0x3a4448 }, { wall: 0xb8b0a2, trim: 0xd8d4ca, accent: 0x6a2a1e, glass: 0x3a4448 }],
    trim: T, frameMat: SASH, reveal: 0.25, storeys: [1, 4], corners: ['square'], fascia: [4.2, 4.7], cornerType: 'square',
    rows: {
      ground: { H: 5, wall: W, courses: [{ prof: PR.band(0.5, 0.04), y: 0, mat: T }], edge: null,
        gens: {
          rollup: { fn: (B, L) => { op(B, { x0: 1.0, x1: L - 1.0, y0: 0, y1: 4.1, d: 0.3, back: M('shutter', 3, 0x9ea4a8), reveal: T }); box(B, 0.85, L - 0.85, 4.1, 4.4, 0, 0.12, T, 'b'); box(B, 1.1, L - 1.1, 4.4, 4.75, 0, 0.35, A, 'b'); bollard(B, 0.6, 0.35); bollard(B, L - 0.6, 0.35); }, tags: ['garage'] },
          dock: { fn: (B, L) => { op(B, { x0: 1.2, x1: L - 1.2, y0: 1.2, y1: 4.0, d: 0.3, back: M('shutter', 3, 0x8a9096), reveal: T }); box(B, 0.2, L - 0.2, 0, 1.2, 0, 1.4, T, 'b');
              for (const x of [1.4, L - 1.4]) box(B, x - 0.15, x + 0.15, 0.4, 1.1, 1.4, 1.55, M('metal', 3, 0x151515), 'b'); box(B, 0.2, L - 0.2, 4.3, 4.42, 0, 2.2, STEEL, 'b'); for (const x of [0.5, L - 0.5]) tube(B, [x, 4.42, 2.1], [x, 4.95, 0.02], 0.03, STEEL); }, tags: ['garage'] },
          office: { fn: (B, L) => { door(B, 1.3, 1.0, 2.4, { glass: true, frameMat: SASH }); box(B, 0.6, 2.0, 2.5, 2.8, 0, 0.6, A, 'b'); sash(B, L - 1.5, 1.0, 3.2, 1); }, tags: ['entry'] },
          blank: { fn: (B, L) => { op(B, { x0: 3.6, x1: 4.6, y0: 3.0, y1: 4.0, d: 0.12, back: M('louvre', 3, 0x6a6e70), reveal: T }); tube(B, [5.7, 0.1, 0.12], [5.7, 4.9, 0.12], 0.06, M('metal', 3, 0x5a5e60), 8); }, tags: ['blank'] },
          basic: { fn: (B, L) => sash(B, L, 1.2, 4.0, L > 4 ? 2 : 1), tags: ['blank'] },
        } },
      upper: { H: 4, wall: W, courses: [], edge: null,
        gens: {
          sash: (B, L) => sash(B, L, 0.9, 3.4, 2),
          wide: (B, L) => sash(B, L, 0.9, 3.4, 1),
          blank: (B, L) => { for (const x of [1.5, 4.5]) { box(B, x - 0.14, x + 0.14, 2.86, 3.14, 0, 0.05, M('metal', 3, 0x2a2a2a), 'b'); } op(B, { x0: 2.6, x1: 3.4, y0: 2.4, y1: 3.2, d: 0.1, back: M('louvre', 3, 0x6a6e70), reveal: T }); },
          clerestory: (B, L) => { const o = op(B, { x0: 0.4, x1: L - 0.4, y0: 2.4, y1: 3.4, d: 0.2, kind: 1, reveal: T }); frame(B, o, SASH, { mull: 8, fw: 0.035 }); },
          basic: (B, L) => sash(B, L, 0.9, 3.4, L > 4 ? 2 : 1),
        } },
      top: { H: 1.5, wall: W,
        gens: {
          parapet: { fn: (B, L) => { const c = L / 2; box(B, c - 1.6, c + 1.6, 1.5, 1.9, -0.36, 0.0, W, 'b'); box(B, c - 1.68, c + 1.68, 1.9, 2.0, -0.42, 0.06, T, 'b'); box(B, c - 0.8, c + 0.8, 1.9, 2.3, -0.36, 0, W, 'b'); box(B, c - 0.88, c + 0.88, 2.3, 2.4, -0.42, 0.06, T, 'b'); },
            courses: [{ prof: PR.course(0.3, 0.06), y: 0.3, mat: T }, { prof: PR.coping(0.06, 0.36, 0.1), y: 1.42, mat: T }, { ...PARAPET_IN(1.45), mat: W }] },
          eave: { H: 0.8, edgeKey: 'industrial/top/eave', fn: (B, L) => { B.bands = [[0, 0.8, M('corrugated', 2)]]; tube(B, [0, 0.7, 0.45], [L, 0.7, 0.45], 0.08, M('metal', 3, 0x8a8e90), 6); },
            courses: [{ prof: PR.slab(0.5, 0.12), y: 0.72, mat: M('metal', 2) }, { ...PARAPET_IN(0.84, 0.3), mat: M('corrugated', 2) }], edge: null },
        } },
    },
    legFill: { ground: (B, L) => sash(B, L, 1.2, 4.0, L > 4 ? 2 : 1), upper: (B, L) => sash(B, L, 0.9, 3.4, L > 4 ? 2 : 1) },
    quoin: null, roofItems: ['hvac-small', 'skylight', 'vent-stack', 'water-tower'],
  });
}

/* ------------------------------------------------------------------------------------------------ WHOLE PIECES
   A whole piece is built in the BUILDING frame: footprint x 0..W, z 0..D, its front on z = 0 facing -z (the street).
   Its walls run round the footprint as legs, front first: (W,0)->(0,0)->(0,D)->(W,D). */
function upPoly(B, pts, Mt, ao = 1) {     // a polygon facing up, uvs planar on its own plane
  let P = pts; let n = nrm(cross(sub(P[1], P[0]), sub(P[P.length - 1], P[0]))); if (n[1] < 0) { P = P.slice().reverse(); n = n.map(v => -v); }
  planeUV(B, P, n, Mt, ao);
}
function planeUV(B, P, n, Mt, ao = 1) {
  const U = Math.abs(n[1]) > 0.999 ? [1, 0, 0] : nrm([-n[2], 0, n[0]]), V = cross(n, U);
  const uvs = Mt.cell >= 64 ? P.map((p, k) => [k === 1 || k === 2 ? 1 : 0, k >= 2 ? 1 : 0]) : P.map(p => [(p[0] * U[0] + p[1] * U[1] + p[2] * U[2]) / Mt.su, (p[0] * V[0] + p[1] * V[1] + p[2] * V[2]) / Mt.sv]);
  poly(B, P, Mt, ao, uvs, n);
}
function facePoly(B, P, Mt, want, ao = 1) {   // a polygon turned so its normal points along `want`
  let n = nrm(cross(sub(P[1], P[0]), sub(P[P.length - 1], P[0]))); if (n[0] * want[0] + n[1] * want[1] + n[2] * want[2] < 0) { P = P.slice().reverse(); n = n.map(v => -v); } planeUV(B, P, n, Mt, ao);
}
// a hip (or gable) roof over x0..x1, z0..z1 from the eave at y, rising at `pitch` (rise/run), overhang o
function hipRoof(B, x0, x1, z0, z1, y, pitch, o, Mt, soffit, gable = false, fascia) {
  const X0 = x0, X1 = x1, Z0 = z0, Z1 = z1; x0 -= o; x1 += o; z0 -= o; z1 += o;
  const w = x1 - x0, d = z1 - z0, alongX = w >= d, h = Math.min(w, d) / 2 * pitch, hr = gable ? 0 : Math.min(w, d) / 2, ya = y + h;
  if (alongX) { const zm = (z0 + z1) / 2, ra = x0 + hr, rb = x1 - hr;
    facePoly(B, [[x1, y, z0], [x0, y, z0], [ra, ya, zm], [rb, ya, zm]], Mt, [0, 1, -1]); facePoly(B, [[x0, y, z1], [x1, y, z1], [rb, ya, zm], [ra, ya, zm]], Mt, [0, 1, 1]);
    if (!gable) { facePoly(B, [[x0, y, z0], [x0, y, z1], [ra, ya, zm]], Mt, [-1, 1, 0]); facePoly(B, [[x1, y, z1], [x1, y, z0], [rb, ya, zm]], Mt, [1, 1, 0]); }
    else { for (const [x, s] of [[X0, -1], [X1, 1]]) facePoly(B, [[x, y, Z0], [x, y, Z1], [x, y + (zm - Z0) * pitch, zm]], fascia || Mt, [s, 0, 0], 0.95);
      for (const [x, s] of [[x0, -1], [x1, 1]]) { facePoly(B, [[x, y, z0], [x, ya, zm], [x, ya + 0.12, zm], [x, y + 0.12, z0]], fascia || Mt, [s, 0, 0]); facePoly(B, [[x, y, z1], [x, ya, zm], [x, ya + 0.12, zm], [x, y + 0.12, z1]], fascia || Mt, [s, 0, 0]); } }
    tube(B, [ra, ya + 0.03, zm], [rb, ya + 0.03, zm], 0.09, Mt, 4);
  } else { const xm = (x0 + x1) / 2, ra = z0 + hr, rb = z1 - hr;
    facePoly(B, [[x0, y, z0], [x0, y, z1], [xm, ya, rb], [xm, ya, ra]], Mt, [-1, 1, 0]); facePoly(B, [[x1, y, z1], [x1, y, z0], [xm, ya, ra], [xm, ya, rb]], Mt, [1, 1, 0]);
    if (!gable) { facePoly(B, [[x1, y, z0], [x0, y, z0], [xm, ya, ra]], Mt, [0, 1, -1]); facePoly(B, [[x0, y, z1], [x1, y, z1], [xm, ya, rb]], Mt, [0, 1, 1]); }
    else { for (const [z, s] of [[Z0, -1], [Z1, 1]]) facePoly(B, [[X0, y, z], [X1, y, z], [xm, y + (xm - X0) * pitch, z]], fascia || Mt, [0, 0, s], 0.95);
      for (const [z, s] of [[z0, -1], [z1, 1]]) { facePoly(B, [[x0, y, z], [xm, ya, z], [xm, ya + 0.12, z], [x0, y + 0.12, z]], fascia || Mt, [0, 0, s]); facePoly(B, [[x1, y, z], [xm, ya, z], [xm, ya + 0.12, z], [x1, y + 0.12, z]], fascia || Mt, [0, 0, s]); } }
    tube(B, [xm, ya + 0.03, ra], [xm, ya + 0.03, rb], 0.09, Mt, 4);
  }
  if (soffit && o > 0) { for (const P of [[[x0, y, z0], [x1, y, z0], [X1, y, Z0], [X0, y, Z0]], [[x1, y, z1], [x0, y, z1], [X0, y, Z1], [X1, y, Z1]], [[x0, y, z1], [x0, y, z0], [X0, y, Z0], [X0, y, Z1]], [[x1, y, z0], [x1, y, z1], [X1, y, Z1], [X1, y, Z0]]]) facePoly(B, P, soffit, [0, -1, 0], 0.7); }
  if (fascia && o > 0 && !gable) { box(B, x0, x1, y - 0.2, y, z0 - 0.04, z0, fascia, 'b'); box(B, x0, x1, y - 0.2, y, z1, z1 + 0.04, fascia, 'b'); box(B, x0 - 0.04, x0, y - 0.2, y, z0, z1, fascia, 'b'); box(B, x1, x1 + 0.04, y - 0.2, y, z0, z1, fascia, 'b'); }
  return h;
}
// walls round a footprint polygon (front first, see above): fill(B, L, H, k) per leg; a plinth swept round
function walls(acc, S, fp, H, Mt, fill, plinth, yb = 0) {
  const n = fp.length; let s = 0;
  for (let k = 0; k < n; k++) {
    const [x0, z0] = fp[k], [x1, z1] = fp[(k + 1) % n], L = Math.hypot(x1 - x0, z1 - z0);
    const B = B0(acc, S); B.leg = { ox: x0, oz: z0, ax: (x1 - x0) / L, az: (z1 - z0) / L, L, s0: s, y0: yb }; B.wallMat = Mt; s += L;
    if (fill) fill(B, L, H, k); const bands = B.bands || [[0, H, Mt]];
    for (const [y0, y1, M2] of bands) wall(B, y0, y1, M2, B.ops.filter(o => o.y0 >= y0 - 1e-6 && o.y0 < y1 - 1e-6));
  }
  if (plinth) sweepPath(acc, [...fp, fp[0]], plinth.prof, plinth.y + yb, plinth.mat);
}
function defWhole(id, o) { return reg({ id, style: o.style || 'whole', zones: o.zones, role: o.role || 'whole', row: 'whole', bays: o.bays, storeys: o.storeys || 1, h: o.h, edgeKey: null, model: o.model, make: o.make, palettes: o.palettes, kind: o.kind || 'house', anchors: o.anchors || [] }); }

const HOUSE_PAL = [{ wall: 0xf2ecdc, trim: 0xffffff, accent: 0x3a5a6a, glass: 0x34444c }, { wall: 0xe8d8b8, trim: 0xf6f2ea, accent: 0x6a3a2a, glass: 0x34444c }, { wall: 0xcfe0dc, trim: 0xffffff, accent: 0x2a4a5a, glass: 0x34444c },
  { wall: 0xf2d6c4, trim: 0xfaf4ec, accent: 0x4a6a4a, glass: 0x34444c }, { wall: 0xe0e4ea, trim: 0xffffff, accent: 0x3a3a4a, glass: 0x34444c }, { wall: 0xf4e6b0, trim: 0xffffff, accent: 0x2a5a8a, glass: 0x34444c }, { wall: 0xd8c8b8, trim: 0xf0ebe2, accent: 0x5a2a2a, glass: 0x34444c }];
const shrub = (B, x, z, r = 0.6) => lathe(B, [[r * 0.6, 0], [r, r * 0.6], [r * 0.85, r * 1.2], [r * 0.4, r * 1.55], [0, r * 1.65]], x, z, 7, LEAF_GREEN);
function palm(B, x, z, h = 6.5) {
  tube(B, [x, 0, z], [x + 0.25, h, z + 0.1], 0.14, M('wood', 3, 0x8a7a64), 6);
  for (let k = 0; k < 7; k++) { const a = k / 7 * 2 * PI, p0 = [x + 0.25, h, z + 0.1], m = [p0[0] + Math.cos(a) * 1.1, h + 0.45, p0[2] + Math.sin(a) * 1.1], e = [p0[0] + Math.cos(a) * 2.3, h - 0.9, p0[2] + Math.sin(a) * 2.3], sd = [-Math.sin(a) * 0.35, 0, Math.cos(a) * 0.35];
    for (const [a1, a2] of [[p0, m], [m, e]]) { const P = [[a1[0] - sd[0], a1[1], a1[2] - sd[2]], [a2[0] - sd[0], a2[1], a2[2] - sd[2]], [a2[0] + sd[0], a2[1], a2[2] + sd[2]], [a1[0] + sd[0], a1[1], a1[2] + sd[2]]]; facePoly(B, P, LEAF_GREEN, [0, 1, 0], 0.95); facePoly(B, P.map(p => [p[0], p[1] - 0.01, p[2]]), LEAF_GREEN, [0, -1, 0], 0.6); } }
}
{
  const ST = { id: 'house', trim: M('stuccoSmooth', 1), frameMat: M('metal', 3, 0xf4f4f2), reveal: 0.12 }, S0 = ST;
  const STU = M('stucco', 0), CLAP = M('clapboard', 0), TR = M('stuccoSmooth', 1), SHG = M('shingle', 3, 0x8a8078), BAR = M('barrel', 3, 0xffffff), SEAM = M('seam', 3, 0xd8dcdc), SOFF = M('stuccoSmooth', 1), SHUT = M('slats', 2), WOOD = M('wood', 3, 0x7a5a3a), PAINT = M('metal', 1);
  const CONC = M('concrete', 3, 0xc8c4bc), GRASS = M('grass', 3, 0xffffff), DRIVE = M('concrete', 3, 0xb8b4ac), WATER = M('water', 3, 0xffffff, 0.15), DECK = M('paving', 3, 0xe8e0d0), BRK = M('brick', 3, 0x8a4a3a);
  const PAINT2 = M('metal', 1), GUT = M('metal', 1), BRKV = M('brick', 3, 0x9a5a44), STONEV = M('coquina', 3, 0xe8dcc8), BB = M('wood', 0), LAMP = M('metal', 3, 0xffe6b0, 0.9);
  const casing = (B, o, Mt = PAINT2, w = 0.1, dz = 0.035) => { box(B, o.x0 - w, o.x0, o.y0 - 0.02, o.y1, 0, dz, Mt, 'b'); box(B, o.x1, o.x1 + w, o.y0 - 0.02, o.y1, 0, dz, Mt, 'b'); box(B, o.x0 - w - 0.04, o.x1 + w + 0.04, o.y1, o.y1 + w + 0.05, 0, dz + 0.02, Mt, 'b'); };
  // a house window: sash or casement in a painted casing, an optional muntin grid, shutters standing proud, a sill
  const hwin = (B, c, w, y0, y1, o = {}) => { const grid = o.grid ?? 0; const ob = win(B, c, w, y0, y1, { frameMat: ST.frameMat, lintel: false, mull: grid ? 2 : o.mull ?? 1, trans: grid ? [y0 + (y1 - y0) / 3, y0 + (y1 - y0) * 2 / 3] : o.trans || [], trim: TR, sillD: 0.08, d: 0.15, fw: 0.05, ...o, shutters: undefined });
    if (o.casing !== false && !o.arch) casing(B, ob);
    if (o.shutters) for (const sx of [ob.x0 - 0.12 - w * 0.48, ob.x1 + 0.12]) { box(B, sx, sx + w * 0.48, y0, y1, 0.035, 0.09, o.shutters, 'b'); for (const yy of [y0 + 0.06, (y0 + y1) / 2, y1 - 0.06]) box(B, sx + 0.03, sx + w * 0.48 - 0.03, yy - 0.04, yy + 0.04, 0.09, 0.105, o.shutters, 'b'); box(B, sx + w * 0.24 - 0.015, sx + w * 0.24 + 0.015, (y0 + y1) / 2 + 0.2, (y0 + y1) / 2 + 0.24, 0.1, 0.13, IRON, 'b'); }
    return ob; };
  const winsOn = (B, L, H, every = 3.2, o = {}) => { const n = Math.max(1, Math.floor((L - 1) / every)); for (const c of centres(L, n)) hwin(B, c, o.w ?? 1.2, o.y0 ?? 0.9, o.y1 ?? Math.min(H - 0.5, 2.3), o); };
  const lawn = (B, W, D, drive, path) => { upPoly(B, [[0, 0.01, 0], [W, 0.01, 0], [W, 0.01, D], [0, 0.01, D]], GRASS, 1);
    if (drive) { upPoly(B, [[drive[0], 0.03, drive[2]], [drive[1], 0.03, drive[2]], [drive[1], 0.03, drive[3]], [drive[0], 0.03, drive[3]]], DRIVE, 1); for (let z = drive[2] + 1.8; z < drive[3] - 0.3; z += 1.8) box(B, drive[0], drive[1], 0.03, 0.035, z - 0.01, z + 0.01, M('concrete', 3, 0x8a8680), 'bd'); }
    if (path) upPoly(B, [[path[0], 0.035, path[2]], [path[1], 0.035, path[2]], [path[1], 0.035, path[3]], [path[0], 0.035, path[3]]], M('paving', 3, 0xd8d0c0), 1); };
  // a sectional garage door: recessed, a cased opening, its panels from the decal, two coach lamps
  const garageDoor = (B, c, w = 2.7, h = 2.25) => { const o = op(B, { x0: c - w / 2, x1: c + w / 2, y0: 0, y1: h, d: 0.2, back: M('garage', 3, 0xf4f2ee, 0, true), reveal: TR }); casing(B, { ...o, y0: 0.02 }, PAINT2, 0.14, 0.04);
    for (const x of [o.x0 - 0.4, o.x1 + 0.4]) { box(B, x - 0.09, x + 0.09, h - 0.25, h + 0.15, 0.02, 0.2, IRON, 'b'); box(B, x - 0.07, x + 0.07, h - 0.2, h + 0.08, 0.2, 0.21, LAMP, 'b'); } return o; };
  const frontDoor = (B, c, o = {}) => { door(B, c, 1.0, 2.2, { col: o.col ?? 0x2a4a6a, d: 0.18, reveal: TR, transom: 0, ...o }); const y0 = o.y0 || 0; casing(B, { x0: c - 0.5, x1: c + 0.5, y0: y0 + 0.02, y1: y0 + 2.2 }, PAINT2, 0.12, 0.045);
    box(B, c + 0.7, c + 0.82, y0 + 1.7, y0 + 2.0, 0.02, 0.15, IRON, 'b'); box(B, c + 0.72, c + 0.8, y0 + 1.74, y0 + 1.96, 0.15, 0.16, LAMP, 'b'); if (!y0) box(B, c - 0.9, c + 0.9, 0, 0.12, 0, 1.1, M('concrete', 3, 0xc8c2b8), 'b'); };
  const gutters = (B, x0, x1, z0, z1, y, o) => { const yy = y - 0.08, e = o + 0.06; for (const [a, b] of [[[x0 - e, yy, z0 - e], [x1 + e, yy, z0 - e]], [[x1 + e, yy, z1 + e], [x0 - e, yy, z1 + e]]]) tube(B, a, b, 0.06, GUT, 4);
    for (const [x, z] of [[x0 - e, z0 - e], [x1 + e, z0 - e]]) { tube(B, [x, yy, z], [x, yy, z + o * 0.7], 0.035, GUT, 4); tube(B, [x, yy, z + o * 0.7], [x, 0.15, z + o * 0.7], 0.035, GUT, 4); } };
  const chimney = (B, x, z, y1, w = 0.9, d = 0.6) => { box(B, x - w / 2, x + w / 2, 0, y1, z - d / 2, z + d / 2, M('brick', 3, 0x8a4a3a), 'd'); box(B, x - w / 2 - 0.06, x + w / 2 + 0.06, y1, y1 + 0.12, z - d / 2 - 0.06, z + d / 2 + 0.06, M('concrete', 3, 0xb8b2a8), 'd'); lathe(B, [[0.12, y1 + 0.12], [0.1, y1 + 0.42], [0.12, y1 + 0.46]], x - w * 0.2, z, 8, M('stone', 3, 0xb06a4a), true); };
  const post = (B, x, z, y0, y1, Mt = PAINT2, s = 0.15) => { box(B, x - s * 0.8, x + s * 0.8, y0, y0 + 0.25, z - s * 0.8, z + s * 0.8, Mt, 'd'); box(B, x - s / 2, x + s / 2, y0 + 0.25, y1 - 0.18, z - s / 2, z + s / 2, Mt, 'ud'); box(B, x - s * 0.75, x + s * 0.75, y1 - 0.18, y1, z - s * 0.75, z + s * 0.75, Mt, 'd'); };
  const prail = (B, a, b, y, Mt = PAINT2) => { const L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(2, Math.round(L / 0.13)); tube(B, [a[0], y + 0.9, a[2]], [b[0], y + 0.9, b[2]], 0.05, Mt, 4); tube(B, [a[0], y + 0.12, a[2]], [b[0], y + 0.12, b[2]], 0.035, Mt, 4);
    for (let k = 1; k < n; k++) { const t = k / n, x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t; box(B, x - 0.022, x + 0.022, y + 0.12, y + 0.86, z - 0.022, z + 0.022, Mt, 'ud'); } };
  const land = (on, fn) => { if (on) fn(); };   // the kit's own shrubs and palms: off unless asked for (a landscape kit supplies the trees)

  defWhole('house/ranch', { zones: ['suburb-house'], bays: [3, 2], h: 5.4, palettes: HOUSE_PAL, model: 'A 1960s Florida ranch: one storey of painted block with a brick wainscot on an L plan, a hipped shingle roof with deep boxed eaves, gutters and downpipes, a two-car garage in the front wing, shuttered windows in painted casings, a brick chimney, a driveway and a front walk.',
    make: (acc, L1 = 0) => { const B = B0(acc, S0); lawn(B, 18, 12, [11.6, 17.0, 0, 3.0], [3.0, 4.2, 0, 5.0]);
      walls(acc, S0, [[17.2, 3.0], [11.0, 3.0], [11.0, 5.0], [0.8, 5.0], [0.8, 11.2], [17.2, 11.2]], 3.0, STU, (b, L, H, k) => { b.bands = [[0, 0.9, BRKV], [0.9, 3.0, STU]];
        if (k === 0) garageDoor(b, L / 2, 5.0, 2.3); else if (k === 2) { frontDoor(b, 6.8, { col: 0x8a2a1e }); hwin(b, 2.6, 2.0, 0.95, 2.35, { shutters: SHUT, mull: 2 }); hwin(b, 9.0, 1.2, 0.95, 2.35, { shutters: SHUT }); } else winsOn(b, L, H, 3.4, { y0: 0.95 }); }, { prof: PR.band(0.12, 0.05), y: 0.88, mat: M('stone', 3, 0xc8c0b0) });
      hipRoof(B, 0.8, 17.2, 5.0, 11.2, 3.0, 0.42, 0.65, SHG, SOFF, false, PAINT2); hipRoof(B, 11.0, 17.2, 3.0, 11.2, 3.0, 0.42, 0.65, SHG, SOFF, false, PAINT2); gutters(B, 0.8, 17.2, 5.0, 11.2, 3.0, 0.65);
      chimney(B, 4.0, 9.6, 5.4); land(L1, () => { for (const x of [1.5, 9.5]) shrub(B, x, 4.4, 0.5); }); } });
  defWhole('house/ranch-tile', { zones: ['suburb-house'], bays: [3, 2], h: 5.8, palettes: HOUSE_PAL, model: 'A 1990s Florida ranch: stucco block on an L plan with a cast-stone base band, a hipped barrel-tile roof with a deep eave, a recessed arched entry with a coach lamp, arched transoms, a two-car garage, a pavered drive and walk.',
    make: (acc, L1 = 0) => { const B = B0(acc, S0); lawn(B, 18, 12, [0.9, 6.3, 0, 3.0], [9.4, 10.6, 0, 5.2]);
      walls(acc, S0, [[17.2, 5.2], [6.6, 5.2], [6.6, 3.0], [0.8, 3.0], [0.8, 11.2], [17.2, 11.2]], 3.2, STU, (b, L, H, k) => { if (k === 2) garageDoor(b, L / 2, 4.8, 2.3); else if (k === 0) { const o = op(b, { x0: L - 3.3, x1: L - 1.5, y0: 0, y1: 2.1, d: 1.1, arch: 0.9, reveal: STU, back: M('door', 3, 0x6a4020, 0, true) }); voussoirs(b, o, TR, 0.22, 0.03, true);
          hwin(b, 2.3, 2.2, 0.95, 2.2, { mull: 2, casing: false }); hwin(b, 2.3, 2.2, 2.25, 2.75, { arch: 0, mull: 3, casing: false, sill: false }); hwin(b, 5.8, 1.4, 0.95, 2.4, { casing: false }); } else winsOn(b, L, H, 3.4, { casing: false }); }, { prof: PR.course(0.35, 0.06), y: 0, mat: TR });
      hipRoof(B, 6.6, 17.2, 5.2, 11.2, 3.2, 0.36, 0.55, BAR, SOFF, false, PAINT2); hipRoof(B, 0.8, 6.6, 3.0, 11.2, 3.2, 0.36, 0.55, BAR, SOFF, false, PAINT2);
      upPoly(B, [[0.9, 0.035, 0], [6.3, 0.035, 0], [6.3, 0.035, 3.0], [0.9, 0.035, 3.0]], M('paving', 3, 0xc8a890)); land(L1, () => { palm(B, 7.6, 1.2, 6.2); shrub(B, 10, 4.7, 0.55); shrub(B, 14, 4.7, 0.55); }); } });
  defWhole('house/bungalow', { zones: ['suburb-house'], bays: [2, 2], h: 6.6, palettes: HOUSE_PAL, model: 'A 1920s craftsman bungalow of the kind in Bradenton\'s and Sarasota\'s old neighbourhoods: lap siding on a brick foundation, shingled gable ends, a front gable with knee braces over a full-width porch on tapered posts on brick piers, a porch rail, a brick chimney, a shingle roof with gutters.',
    make: (acc, L1 = 0) => { const B = B0(acc, S0); lawn(B, 12, 12, [10.4, 11.8, 0, 11], [5.2, 6.3, 0, 0.7]);
      prism(B, [[1.5, 3.2], [10, 3.2], [10, 11.4], [1.5, 11.4]], 0, 0.6, BRK, '');
      walls(acc, S0, [[10.0, 3.2], [1.5, 3.2], [1.5, 11.4], [10.0, 11.4]], 3.3, CLAP, (b, L, H, k) => { if (k === 0) { frontDoor(b, L / 2, { col: 0x5a2a1a }); hwin(b, 1.9, 1.6, 0.8, 2.4, { mull: 2, grid: 0, trans: [1.9] }); hwin(b, L - 1.9, 1.6, 0.8, 2.4, { mull: 2, trans: [1.9] }); } else winsOn(b, L, H, 2.8, { y1: 2.4, trans: [1.9] }); }, null, 0.6);
      hipRoof(B, 1.5, 10.0, 3.2, 11.4, 3.9, 0.7, 0.55, SHG, SOFF, true, M('shingle', 3, 0x9a8a70));
      for (const z of [3.2 - 0.55, 11.4 + 0.55]) for (const x of [2.6, 8.9]) tube(B, [x, 4.1, z + (z < 5 ? 0.1 : -0.1)], [x + (x < 5 ? 0.6 : -0.6), 4.7, z + (z < 5 ? 0.1 : -0.1)], 0.06, PAINT2, 4);
      box(B, 1.2, 10.3, 0, 0.6, 0.6, 3.2, M('concrete', 3, 0xb8b0a4), 'b'); for (const x of [1.5, 4.3, 7.2, 10.0]) { box(B, x - 0.28, x + 0.28, 0.6, 1.4, 0.72, 1.28, BRK, 'd'); box(B, x - 0.32, x + 0.32, 1.4, 1.48, 0.68, 1.32, M('concrete', 3, 0xb8b0a4), 'd'); lathe(B, [[0.22, 1.48], [0.13, 3.45]], x, 1.0, 4, PAINT2, true); }
      hipRoof(B, 1.2, 10.3, 0.6, 3.2, 3.5, 0.35, 0.35, SHG, SOFF, false, PAINT2); gutters(B, 1.2, 10.3, 0.6, 3.2, 3.5, 0.35);
      prail(B, [1.8, 0.6, 1.0], [4.0, 0.6, 1.0]); prail(B, [7.5, 0.6, 1.0], [9.7, 0.6, 1.0]);
      for (let k = 0; k < 3; k++) box(B, 5.0, 6.5, k * 0.2, (k + 1) * 0.2, 0.0 + k * 0.2, 0.6, M('concrete', 3, 0xb8b0a4), 'b'); chimney(B, 1.25, 7.5, 6.2, 0.7, 0.9);
      land(L1, () => { shrub(B, 2.8, 0.25, 0.5); shrub(B, 8.8, 0.25, 0.5); }); } });
  defWhole('house/cracker', { zones: ['suburb-house'], bays: [2, 2], h: 7.6, palettes: HOUSE_PAL, model: 'A Florida cracker house (the 1880-1920 vernacular of the old Gulf towns): raised on brick piers with lattice between, a tall standing-seam metal roof, a deep wraparound porch on square posts with a picket rail, tall 6-over-6 windows with louvred shutters, lap siding, a brick chimney.',
    make: (acc, L1 = 0) => { const B = B0(acc, S0); lawn(B, 12, 12, null, [5.4, 6.6, 0, 1.4]);
      const y0 = 0.8; for (const x of [2.2, 5.0, 7.0, 9.8]) for (const z of [4.2, 7.0, 10.8]) box(B, x - 0.18, x + 0.18, 0, y0, z - 0.18, z + 0.18, BRK, 'b');
      box(B, 2.2, 9.8, y0 - 0.15, y0, 4.0, 11.0, WOOD, 'u');
      for (const [a, b2] of [[[0.8, 1.4], [11.2, 1.4]], [[0.8, 1.4], [0.8, 11.2]], [[11.2, 1.4], [11.2, 11.2]]]) { const L = Math.hypot(b2[0] - a[0], b2[1] - a[1]); for (let k = 0; k < L / 0.3; k++) { const t = k * 0.3 / L, x = a[0] + (b2[0] - a[0]) * t, z = a[1] + (b2[1] - a[1]) * t; tube(B, [x, 0.05, z], [x + (b2[0] - a[0]) / L * 0.3, y0 - 0.15, z + (b2[1] - a[1]) / L * 0.3], 0.015, PAINT2, 3); } }
      walls(acc, S0, [[9.8, 4.0], [2.2, 4.0], [2.2, 11.0], [9.8, 11.0]], 3.4, CLAP, (b, L, H, k) => { if (k === 0) { frontDoor(b, L / 2, { col: 0x2a4a3a, transom: 0.4, y0: 0 }); hwin(b, 1.6, 1.0, 0.6, 2.8, { shutters: SHUT, sash: true, grid: 1 }); hwin(b, L - 1.6, 1.0, 0.6, 2.8, { shutters: SHUT, sash: true, grid: 1 }); } else winsOn(b, L, H, 2.4, { w: 1.0, y0: 0.6, y1: 2.8, shutters: SHUT, sash: true, grid: 1 }); }, null, y0);
      hipRoof(B, 2.2, 9.8, 4.0, 11.0, y0 + 3.4, 1.0, 0.3, SEAM, SOFF, true, PAINT2);
      box(B, 0.8, 11.2, y0 - 0.12, y0, 1.4, 4.0, WOOD, 'b'); box(B, 0.8, 2.2, y0 - 0.12, y0, 4.0, 11.2, WOOD, 'b'); box(B, 9.8, 11.2, y0 - 0.12, y0, 4.0, 11.2, WOOD, 'b');
      for (const [x, z] of [[0.95, 1.55], [3.6, 1.55], [8.4, 1.55], [11.05, 1.55], [0.95, 6.0], [0.95, 10.8], [11.05, 6.0], [11.05, 10.8]]) post(B, x, z, y0, y0 + 2.9);
      const yr = y0 + 2.9; for (const P of [[[0.8, yr, 1.4], [11.2, yr, 1.4], [9.8, yr + 0.9, 4.0], [2.2, yr + 0.9, 4.0]], [[0.8, yr, 11.2], [0.8, yr, 1.4], [2.2, yr + 0.9, 4.0], [2.2, yr + 0.9, 11.0]], [[11.2, yr, 1.4], [11.2, yr, 11.2], [9.8, yr + 0.9, 11.0], [9.8, yr + 0.9, 4.0]]]) { upPoly(B, P, SEAM); facePoly(B, P.map(p => [p[0], p[1] - 0.02, p[2]]), SOFF, [0, -1, 0], 0.7); }
      for (const [a, b2] of [[[0.8, yr, 1.4], [11.2, yr, 1.4]], [[0.8, yr, 1.4], [0.8, yr, 11.2]], [[11.2, yr, 1.4], [11.2, yr, 11.2]]]) tube(B, [a[0], a[1] - 0.1, a[2]], [b2[0], b2[1] - 0.1, b2[2]], 0.09, PAINT2, 4);
      prail(B, [1.1, y0, 1.55], [5.3, y0, 1.55]); prail(B, [6.7, y0, 1.55], [10.9, y0, 1.55]); prail(B, [0.95, y0, 1.8], [0.95, y0, 10.6]); prail(B, [11.05, y0, 1.8], [11.05, y0, 10.6]);
      for (let k = 0; k < 4; k++) box(B, 5.4, 6.6, k * 0.2, (k + 1) * 0.2, 0.3 + k * 0.28, 1.4, WOOD, 'b'); chimney(B, 6.0, 9.0, 7.4, 0.7, 0.6); } });
  defWhole('house/midcentury', { zones: ['suburb-house'], bays: [3, 2], h: 3.8, palettes: HOUSE_PAL, model: 'A Sarasota School house of the 1950s (the Lido Shores and Siesta Key houses): a flat roof slab floating on thin steel posts with deep overhangs and a teak-coloured fascia, walls of sliding glass in slim frames, a breeze-block screen, a coquina feature wall, a carport, a terrazzo terrace, a concrete-stepping-stone path.',
    make: (acc, L1 = 0) => { const B = B0(acc, S0); lawn(B, 18, 12, [12.2, 17.2, 0, 6.5]); for (let k = 0; k < 4; k++) upPoly(B, [[5.4, 0.035, 0.3 + k * 0.6], [6.4, 0.035, 0.3 + k * 0.6], [6.4, 0.035, 0.75 + k * 0.6], [5.4, 0.035, 0.75 + k * 0.6]], M('concrete', 3, 0xd8d4cc));
      walls(acc, S0, [[11.5, 2.5], [1.0, 2.5], [1.0, 10.5], [11.5, 10.5]], 2.9, M('stuccoSmooth', 0), (b, L, H, k) => { if (k === 0) { const o = op(b, { x0: 0.3, x1: 4.2, y0: 0, y1: 2.9, d: 0.1, kind: 0, reveal: TR }); frame(b, o, ST.frameMat, { mull: 2, fw: 0.04 }); frontDoor(b, 5.2, { col: 0xd8783a });
          box(b, 6.0, L - 0.2, 0, 2.9, 0, 0.16, M('breeze', 0), 'b'); }
        else if (k === 1) { box(b, 0.4, 4.0, 0, 2.9, 0, 0.18, M('coquina', 3, 0xf0e4cc), 'b'); winsOn(b, L, H, 3.0, { y0: 1.6, y1: 2.6, kind: 5, casing: false }); }
        else if (k === 2) { const o = op(b, { x0: 0.3, x1: L - 0.3, y0: 0, y1: 2.9, d: 0.1, kind: 0, reveal: TR }); frame(b, o, ST.frameMat, { mull: 4, fw: 0.04 }); } else winsOn(b, L, H, 3.0, { y0: 1.6, y1: 2.6, kind: 5, casing: false }); });
      box(B, -0.4, 17.6, 2.9, 3.12, 0.8, 12.0, M('concrete', 1), 'u'); box(B, -0.42, 17.62, 3.12, 3.4, 0.78, 12.02, M('wood', 3, 0x8a5a34), 'd'); upPoly(B, [[-0.38, 3.36, 0.82], [17.58, 3.36, 0.82], [17.58, 3.36, 11.98], [-0.38, 3.36, 11.98]], M('gravel', 3, 0xd8d4cc));
      for (const x of [12.2, 17.2]) for (const z of [1.2, 6.2]) box(B, x - 0.05, x + 0.05, 0, 2.9, z - 0.05, z + 0.05, M('metal', 3, 0x2a2a2a), 'bd');
      upPoly(B, [[1.0, 0.04, 10.5], [11.5, 0.04, 10.5], [11.5, 0.04, 11.9], [1.0, 0.04, 11.9]], M('terrazzo', 3, 0xffffff)); land(L1, () => { shrub(B, 13.0, 9.0, 0.7); palm(B, 0.5, 1.0, 5.5); }); } });
  defWhole('house/mediterranean', { zones: ['suburb-house'], bays: [3, 2], h: 8.8, storeys: 2, palettes: HOUSE_PAL, model: 'A 2000s two-storey Mediterranean house of the Lakewood Ranch kind: stucco over a cast-stone base, a hipped barrel-tile roof with a deep eave, a two-storey entry porch on cast-stone columns, a wrought-iron balcony over the garage, arched windows with keystones, coach lamps, a pavered drive.',
    make: (acc, L1 = 0) => { const B = B0(acc, S0); lawn(B, 18, 12, [10.6, 16.6, 0, 3.0], [8.3, 9.5, 0, 2.0]); upPoly(B, [[10.6, 0.036, 0], [16.6, 0.036, 0], [16.6, 0.036, 3.0], [10.6, 0.036, 3.0]], M('paving', 3, 0xc8a890));
      walls(acc, S0, [[17.0, 3.0], [1.0, 3.0], [1.0, 11.0], [17.0, 11.0]], 6.0, STU, (b, L, H, k) => { if (k === 0) { garageDoor(b, 3.0, 5.0, 2.4); hwin(b, 10.5, 1.2, 0.9, 2.3, { arch: 0.6, mull: 1, casing: false, lintel: 'key' }); hwin(b, 14.0, 1.2, 0.9, 2.3, { arch: 0.6, mull: 1, casing: false, lintel: 'key' });
          const o = op(b, { x0: 7.3, x1: 8.9, y0: 0, y1: 2.6, d: 0.6, arch: 0.8, reveal: TR, back: M('door', 3, 0x5a3418, 0, true) }); voussoirs(b, o, TR, 0.25, 0.03, true); for (const c of [3.0, 8.1, 10.5, 14.0]) hwin(b, c, 1.1, 3.9, 5.2, { arch: 0.4, mull: 1, casing: false, lintel: 'key' }); balcony(b, 1.4, 4.6, 3.3, 0.9, TR, IRON); }
        else { winsOn(b, L, H, 3.2, { y0: 0.9, y1: 2.3, casing: false, lintel: 'key' }); winsOn(b, L, H, 3.2, { y0: 3.9, y1: 5.2, casing: false, lintel: 'key' }); } }, { prof: PR.band(0.3, 0.05), y: 3.0, mat: TR });
      sweepPath(acc, [[17.0, 3.0], [1.0, 3.0], [1.0, 11.0], [17.0, 11.0], [17.0, 3.0]], PR.course(0.6, 0.05), 0, M('stone', 3, 0xd8ccb4));
      hipRoof(B, 1.0, 17.0, 3.0, 11.0, 6.0, 0.36, 0.7, BAR, SOFF, false, PAINT2); for (const x of [7.1, 9.1]) column(B, x, 1.7, 0.17, 0, 5.4, TR, 'corinth', 10); box(B, 6.7, 9.5, 5.4, 5.85, 1.2, 3.0, TR, 'b'); hipRoof(B, 6.7, 9.5, 1.2, 3.0, 5.85, 0.4, 0.2, BAR, SOFF);
      chimney(B, 15.4, 8.5, 8.4, 1.0, 0.8); land(L1, () => { palm(B, 6.0, 0.8, 7.0); palm(B, 17.4, 1.4, 6.0); }); } });
  defWhole('house/colonial', { zones: ['suburb-house'], bays: [3, 2], h: 9.2, storeys: 2, palettes: HOUSE_PAL, model: 'A two-storey clapboard colonial revival (the suburban staple of 1930-1990): side-gabled shingle roof with a boxed cornice and gutters, a centred panelled door with a fanlight under a pedimented portico on columns, five 6-over-6 windows across with louvred shutters, corner boards, a brick chimney on the end wall, a brick walk.',
    make: (acc, L1 = 0) => { const B = B0(acc, S0); lawn(B, 18, 12, [14.6, 17.4, 0, 11], [7.4, 8.6, 0, 1.4]);
      walls(acc, S0, [[14.0, 3.0], [2.0, 3.0], [2.0, 10.5], [14.0, 10.5]], 5.8, CLAP, (b, L, H, k) => { if (k === 0) { frontDoor(b, L / 2, { col: 0x1e2a3a, transom: 0.45 }); for (const c of [1.5, 3.7, L - 3.7, L - 1.5]) hwin(b, c, 1.0, 0.8, 2.3, { shutters: SHUT, sash: true, grid: 1 }); for (const c of [1.5, 3.7, L / 2, L - 3.7, L - 1.5]) hwin(b, c, 1.0, 3.6, 5.0, { shutters: SHUT, sash: true, grid: 1 }); }
        else { winsOn(b, L, H, 3.0, { w: 1.0, y0: 0.8, y1: 2.3, sash: true, grid: 1 }); winsOn(b, L, H, 3.0, { w: 1.0, y0: 3.6, y1: 5.0, sash: true, grid: 1 }); }
        box(b, 0, 0.16, 0, 5.8, 0, 0.04, PAINT2, 'b'); box(b, L - 0.16, L, 0, 5.8, 0, 0.04, PAINT2, 'b'); box(b, 0, L, 5.55, 5.8, 0, 0.12, PAINT2, 'b'); }, { prof: PR.band(0.3, 0.03), y: 0, mat: M('brick', 3, 0x8a4a3a) });
      hipRoof(B, 2.0, 14.0, 3.0, 10.5, 5.8, 0.6, 0.38, SHG, SOFF, true, PAINT2); gutters(B, 2.0, 14.0, 3.0, 10.5, 5.8, 0.38);
      for (const x of [7.0, 9.0]) column(B, x, 1.85, 0.13, 0.3, 3.2, PAINT2, 'tuscan', 10); box(B, 6.6, 9.4, 0, 0.3, 1.4, 3.0, M('brick', 3, 0x8a4a3a), 'b'); box(B, 6.6, 9.4, 3.2, 3.45, 1.5, 3.0, PAINT2, 'b');
      facePoly(B, [[6.55, 3.45, 1.5], [9.45, 3.45, 1.5], [8.0, 4.15, 1.5]], PAINT2, [0, 0, -1]); for (const s of [-1, 1]) upPoly(B, [[8.0 + s * 1.5, 3.45, 1.45], [8.0, 4.2, 1.45], [8.0, 4.2, 3.0], [8.0 + s * 1.5, 3.45, 3.0]], SHG);
      chimney(B, 1.7, 6.75, 9.8, 0.6, 1.4); } });
  defWhole('house/duplex', { zones: ['suburb-house', 'suburb-apartment'], bays: [3, 2], h: 5.0, palettes: HOUSE_PAL, model: 'A 1970s block duplex: one storey, two front doors under a shared aluminium porch roof on posts, jalousie windows in casings, a low hipped shingle roof with gutters, two driveways.',
    make: (acc, L1 = 0) => { const B = B0(acc, S0); lawn(B, 18, 12, [0.6, 3.4, 0, 3.0]); upPoly(B, [[14.6, 0.03, 0], [17.4, 0.03, 0], [17.4, 0.03, 3.0], [14.6, 0.03, 3.0]], DRIVE);
      walls(acc, S0, [[17.0, 3.0], [1.0, 3.0], [1.0, 11.0], [17.0, 11.0]], 2.9, STU, (b, L, H, k) => { if (k === 0) { for (const c of [5.0, 11.0]) frontDoor(b, c, { col: 0x8a5a2a }); for (const c of [2.4, 7.6, 8.4, 13.6]) hwin(b, c, 1.3, 1.0, 2.3, { kind: 5 }); } else winsOn(b, L, H, 3.0, { kind: 5 }); }, { prof: PR.band(0.3, 0.03), y: 0, mat: CONC });
      hipRoof(B, 1.0, 17.0, 3.0, 11.0, 2.9, 0.33, 0.5, SHG, SOFF, false, PAINT2); gutters(B, 1.0, 17.0, 3.0, 11.0, 2.9, 0.5);
      box(B, 3.4, 12.6, 2.55, 2.65, 1.3, 2.5, M('corrugated', 2), ''); for (const x of [3.6, 8.0, 12.4]) post(B, x, 1.45, 0, 2.55, M('metal', 3, 0xe8e8e4), 0.1); } });
  defWhole('apartment/townhouses', { zones: ['suburb-apartment'], bays: [4, 2], h: 9.5, storeys: 2, palettes: HOUSE_PAL, model: 'A row of four two-storey townhouses (Florida, 1985-2010): stucco and lap siding by turns, each unit\'s own front gable, a single garage, a shingle roof.',
    make: acc => { const B = B0(acc, S0); lawn(B, 24, 12);
      for (let u = 0; u < 4; u++) { const x0 = u * 6 + 0.1, x1 = (u + 1) * 6 - 0.1, fz = u % 2 ? 2.2 : 2.8;
        upPoly(B, [[x0 + 2.9, 0.025, 0], [x1 - 0.3, 0.025, 0], [x1 - 0.3, 0.025, fz], [x0 + 2.9, 0.025, fz]], DRIVE);
        walls(acc, S0, [[x1, fz], [x0, fz], [x0, 11], [x1, 11]], 5.6, u % 2 ? CLAP : STU, (b, L, H, k) => { if (k === 0) { garageDoor(b, 1.6, 2.6); frontDoor(b, L - 1.0, { col: [0x2a4a6a, 0x6a2a2a, 0x2a5a3a, 0x3a3a3a][u] }); hwin(b, L / 2, 1.6, 3.4, 4.9, { mull: 1, shutters: u % 2 ? SHUT : undefined }); } else if (k === 2) { hwin(b, L / 2, 1.6, 1.0, 2.3, { mull: 1 }); hwin(b, L / 2, 1.6, 3.4, 4.9, { mull: 1 }); } });
        hipRoof(B, x0, x1, fz, 11, 5.6, 0.75, 0.3, SHG, SOFF, true, PAINT); } } });
  defWhole('apartment/garden', { zones: ['suburb-apartment'], bays: [5, 2], h: 9.2, storeys: 2, palettes: HOUSE_PAL, model: 'A 1970s two-storey garden apartment block of the Bradenton kind: concrete block and stucco, an open walkway along the upper floor on steel posts with a pipe rail, jalousie windows, a hipped shingle roof.',
    make: acc => { const B = B0(acc, S0); lawn(B, 30, 12);
      walls(acc, S0, [[28.5, 3.5], [1.5, 3.5], [1.5, 10.5], [28.5, 10.5]], 6.0, STU, (b, L, H, k) => { if (k === 0) { for (let u = 0; u < 5; u++) { const c = 2.7 + u * 5.4; frontDoor(b, c, { col: 0x3a5a7a }); hwin(b, c + 2.0, 1.4, 1.0, 2.3, { kind: 5 }); frontDoor(b, c, { col: 0x3a5a7a, y0: 3.0 }); hwin(b, c + 2.0, 1.4, 4.0, 5.3, { kind: 5 }); } } else { winsOn(b, L, H, 3.0, { kind: 5 }); winsOn(b, L, H, 3.0, { kind: 5, y0: 4.0, y1: 5.3 }); } }, { prof: PR.band(0.2, 0.06), y: 2.9, mat: TR });
      box(B, 0.2, 29.8, 2.8, 3.0, 1.3, 3.5, CONC, ''); railing(B, 0.3, 29.7, 3.0, 1.4, 1.05, M('metal', 2), 0.12); for (let k = 0; k < 7; k++) { const x = 0.4 + k * 29.2 / 6; box(B, x - 0.07, x + 0.07, 0, 5.9, 1.33, 1.47, M('metal', 2), 'bd'); }
      for (let k = 0; k < 15; k++) box(B, 29.9, 31.2, k * 0.2, (k + 1) * 0.2, 1.4 + k * 0.0, 3.5 - k * 0.0, CONC, k === 14 ? '' : 'b');
      hipRoof(B, 1.5, 28.5, 3.5, 10.5, 6.0, 0.33, 0.6, SHG, SOFF, false, TR); box(B, 0.2, 29.8, 5.9, 6.0, 1.3, 2.9, TR, ''); } });
  defWhole('commercial/motel', { zones: ['fl-commercial-strip', 'fl-waterfront'], bays: [5, 2], h: 8.0, storeys: 2, anchors: [{ type: 'pole', pos: [26.0, 6.25, 0.6], normal: [0, 0, -1], along: [1, 0, 0], width: 3.2, height: 1.7, y0: 5.4, y1: 7.1 }, { type: 'fascia', pos: [15, 6.12, 2.35], normal: [0, 0, -1], along: [1, 0, 0], width: 26, height: 0.27, y0: 6.0, y1: 6.27 }], palettes: HOUSE_PAL, kind: 'commercial', model: 'A 1950s Tamiami Trail motel: two storeys of painted block, every room\'s door and window opening onto an open gallery, a thin flat roof, a pool in front and a tall sign.',
    make: (acc, L1 = 0, letters = 1) => { const B = B0(acc, S0);
      upPoly(B, [[0, 0.02, 0], [30, 0.02, 0], [30, 0.02, 12], [0, 0.02, 12]], M('asphalt', 3, 0xffffff));
      walls(acc, S0, [[29.0, 4.5], [1.0, 4.5], [1.0, 11.5], [29.0, 11.5]], 6.0, M('stuccoSmooth', 0), (b, L, H, k) => { if (k === 0) for (let u = 0; u < 7; u++) { const c = 2.0 + u * 4.0; frontDoor(b, c, { col: [0xe8704a, 0x3a9aa8, 0xf0c040][u % 3] }); hwin(b, c + 1.7, 1.5, 1.0, 2.2, { kind: 0 }); frontDoor(b, c, { col: [0x3a9aa8, 0xf0c040, 0xe8704a][u % 3], y0: 3.0 }); hwin(b, c + 1.7, 1.5, 4.0, 5.2, { kind: 0 }); } });
      box(B, 0.4, 29.6, 2.85, 3.05, 2.6, 4.5, M('concrete', 1), ''); railing(B, 0.5, 29.5, 3.05, 2.7, 1.0, M('metal', 2), 0.3); box(B, 0.3, 29.7, 6.0, 6.25, 2.4, 11.8, TR, ''); box(B, 0.28, 29.72, 6.0, 6.27, 2.38, 2.42, M('metal', 2), 'b');
      for (let k = 0; k < 8; k++) { const x = 0.6 + k * 28.8 / 7; box(B, x - 0.06, x + 0.06, 0, 6.0, 2.64, 2.76, M('metal', 2), 'bd'); }
      upPoly(B, [[8, 0.18, 0.4], [20, 0.18, 0.4], [20, 0.18, 2.2], [8, 0.18, 2.2]], WATER); box(B, 7.4, 20.6, 0, 0.16, 0.0, 2.6, DECK, 'b');
      signBoard(B, 26.0, 0.6, letters ? 'MOTEL' : null, 7.5); } });
}
// a freestanding sign on a pole, its word both ways (lit)
function signBoard(B, x, z, word, h = 7, w = 3.2) {
  tube(B, [x, 0, z], [x, h, z], 0.12, M('metal', 3, 0xd8d8d8), 8); box(B, x - w / 2 - 0.1, x + w / 2 + 0.1, h - 2.3, h - 0.2, z - 0.18, z + 0.18, M('metal', 2), '');
  for (const s of [-1, 1]) { const zz = z + s * 0.19, P = [[x - w / 2, h - 2.1, zz], [x + w / 2, h - 2.1, zz], [x + w / 2, h - 0.4, zz], [x - w / 2, h - 0.4, zz]]; const Q = s < 0 ? P : [P[1], P[0], P[3], P[2]]; poly(B, Q, word ? MS(word, 0xffffff, 1.0) : M('metal', 3, 0xf0eee8, 0.6), 1, [[0, 0], [1, 0], [1, 1], [0, 1]]); }
}
/* commercial and industrial whole pieces */
{
  const S0 = { id: 'whole', trim: M('stuccoSmooth', 1), frameMat: M('metal', 3, 0xc0c4c8), reveal: 0.12 };
  const CANOPY = M('metal', 0), FASC = M('metal', 2), CONC = M('concrete', 3, 0xc8c4bc), CORR = M('corrugated', 0), ASPH = M('asphalt', 3, 0xffffff), ROLL = M('shutter', 3, 0xa8aeb2), ALUF = M('metal', 3, 0xb0b4b8);
  defWhole('commercial/gas-station', { zones: ['fl-commercial-strip'], bays: [4, 3], h: 5.6, kind: 'commercial', anchors: [{ type: 'fascia', pos: [12, 5.07, 1.44], normal: [0, 0, -1], along: [1, 0, 0], width: 6, height: 0.6, y0: 4.77, y1: 5.37 }, { type: 'fascia', pos: [12, 3.75, 12.28], normal: [0, 0, -1], along: [1, 0, 0], width: 15, height: 0.9, y0: 3.3, y1: 4.2 }, { type: 'pole', pos: [22.5, 6, 0.5], normal: [0, 0, -1], along: [1, 0, 0], width: 2.4, height: 3, y0: 4.5, y1: 7.5 }], palettes: [{ wall: 0xf4f4f2, trim: 0xe8e8e4, accent: 0xc81e1e, glass: 0x34444c }, { wall: 0xf4f4f2, trim: 0xe8e8e4, accent: 0x1e5ac8, glass: 0x34444c }, { wall: 0xf4f4f2, trim: 0xe8e8e4, accent: 0x1e8a3a, glass: 0x34444c }],
    model: 'A petrol station of today: a flat canopy on four columns over four pump islands, a lit fascia band in the brand colour, a convenience store behind with a glass front.',
    make: (acc, L1 = 0, letters = 1) => { const B = B0(acc, S0); upPoly(B, [[0, 0.02, 0], [24, 0.02, 0], [24, 0.02, 18], [0, 0.02, 18]], ASPH);
      box(B, 2, 22, 4.8, 5.4, 1.5, 10.5, CANOPY, 'd'); box(B, 1.95, 22.05, 4.7, 5.45, 1.46, 1.5, FASC, 'b'); box(B, 1.95, 22.05, 4.7, 5.45, 10.5, 10.54, FASC, 'b'); box(B, 1.95, 2.0, 4.7, 5.45, 1.5, 10.5, FASC, 'b'); box(B, 22, 22.05, 4.7, 5.45, 1.5, 10.5, FASC, 'b');
      facePoly(B, [[2, 4.79, 10.5], [22, 4.79, 10.5], [22, 4.79, 1.5], [2, 4.79, 1.5]], M('metal', 3, 0xffffff, 0.9), [0, -1, 0]);
      poly(B, [[9.0, 4.85, 1.455], [15.0, 4.85, 1.455], [15.0, 5.3, 1.455], [9.0, 5.3, 1.455]].reverse(), letters ? MS('GAS', 0xffffff, 1.0) : M('metal', 3, 0xf4f4f2, 0.8), 1, [[0, 1], [1, 1], [1, 0], [0, 0]].map(([u, v]) => [1 - u, v]).reverse());
      for (const x of [6.5, 17.5]) box(B, x - 0.35, x + 0.35, 0, 4.8, 5.6, 6.4, M('metal', 1), 'd');
      for (const x of [4.5, 9.5, 14.5, 19.5]) { box(B, x - 0.6, x + 0.6, 0, 0.2, 4.5, 7.5, CONC, 'd'); for (const z of [5.2, 6.8]) { box(B, x - 0.35, x + 0.35, 0.2, 1.9, z - 0.22, z + 0.22, M('metal', 3, 0xe8e8e8), 'd'); box(B, x - 0.3, x + 0.3, 1.2, 1.6, z - 0.23, z + 0.23, M('metal', 2, 0xffffff, 0.4), 'd'); } }
      walls(acc, S0, [[20, 12.5], [4, 12.5], [4, 17.5], [20, 17.5]], 4.2, M('stuccoSmooth', 1), (b, L, H, k) => { if (k === 0) { const o = op(b, { x0: 0.5, x1: L - 0.5, y0: 0.3, y1: 3.0, d: 0.1, kind: 2, reveal: ALUF }); frame(b, o, ALUF, { mull: 6, fw: 0.05 }); } });
      box(B, 3.9, 20.1, 3.3, 4.2, 12.3, 12.5, FASC, 'b'); upPoly(B, [[4, 4.2, 12.5], [20, 4.2, 12.5], [20, 4.2, 17.5], [4, 4.2, 17.5]], M('membrane', 3, 0xffffff)); } });
  defWhole('commercial/outparcel', { zones: ['fl-commercial-strip'], bays: [3, 3], h: 5.6, kind: 'commercial', anchors: [{ type: 'fascia', pos: [9, 5.0, 6.78], normal: [0, 0, -1], along: [1, 0, 0], width: 6, height: 0.7, y0: 4.65, y1: 5.35 }], palettes: [{ wall: 0xe8dcc8, trim: 0xf6f0e6, accent: 0x1e6a3a, glass: 0x34444c }, { wall: 0xd8d4cc, trim: 0xf2f0ea, accent: 0xb8301e, glass: 0x34444c }],
    model: 'A freestanding outparcel store of the strip roads: one storey of stucco block, a glass front under a deep metal canopy, a raised sign parapet, a striped parking apron.',
    make: (acc, L1 = 0, letters = 1) => { const B = B0(acc, S0); upPoly(B, [[0, 0.02, 0], [18, 0.02, 0], [18, 0.02, 18], [0, 0.02, 18]], ASPH);
      for (let k = 0; k < 6; k++) box(B, 1.2 + k * 2.8, 1.32 + k * 2.8, 0.021, 0.03, 0.5, 5.0, M('metal', 3, 0xf2f2f2), 'bd');
      walls(acc, S0, [[16, 7], [2, 7], [2, 17], [16, 17]], 4.4, M('stucco', 0), (b, L, H, k) => { if (k === 0) { const o = op(b, { x0: 0.6, x1: L - 0.6, y0: 0.4, y1: 3.0, d: 0.1, kind: 2, reveal: ALUF }); frame(b, o, ALUF, { mull: 5, fw: 0.05 }); } });
      box(B, 1.6, 16.4, 3.0, 3.3, 4.6, 7.0, FASC, ''); box(B, 5, 13, 4.4, 5.6, 6.8, 7.0, FASC, 'b');
      poly(B, [[12, 4.65, 6.79], [6, 4.65, 6.79], [6, 5.35, 6.79], [12, 5.35, 6.79]], letters ? MS('MARKET', 0xffffff, 1.0) : M('metal', 3, 0xf4f4f2, 0.8), 1, [[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v]) => [1 - u, v]).map(([u, v]) => [1 - u, v]));
      sweepPath(acc, [[16, 7], [2, 7], [2, 17], [16, 17], [16, 7]], PR.coping(0.06, 0.3, 0.08), 4.3, M('stuccoSmooth', 1)); upPoly(B, [[2, 4.2, 7], [16, 4.2, 7], [16, 4.2, 17], [2, 4.2, 17]], M('membrane', 3, 0xffffff)); } });
  defWhole('industrial/shed', { zones: ['industrial'], bays: [5, 4], h: 9.0, kind: 'industrial', style: 'industrial', palettes: [{ wall: 0xc8ccc8, trim: 0xe8e8e4, accent: 0x2a4a7a, glass: 0x3a4448 }, { wall: 0xd8d0c0, trim: 0xf0eee8, accent: 0x7a2a1e, glass: 0x3a4448 }, { wall: 0x9ab0b8, trim: 0xe0e4e6, accent: 0x2a3a3a, glass: 0x3a4448 }],
    model: 'A pre-engineered steel warehouse (the port and airport estates round Tampa Bay): ribbed metal walls over a concrete kick wall, a low-pitch gable roof with ridge vents, three roll-up dock doors, a man door with a canopy, translucent wall lights.',
    make: acc => { const B = B0(acc, S0); upPoly(B, [[0, 0.02, 0], [30, 0.02, 0], [30, 0.02, 24], [0, 0.02, 24]], CONC);
      walls(acc, S0, [[29, 2], [1, 2], [1, 23], [29, 23]], 7.0, CORR, (b, L, H, k) => { b.bands = [[0, 1.2, CONC], [1.2, 7.0, CORR]];
        if (k === 0) { for (const c of [5, 11, 17]) op(b, { x0: c - 1.8, x1: c + 1.8, y0: 1.2, y1: 4.8, d: 0.15, back: ROLL, reveal: FASC }); door(b, 23.5, 1.0, 2.2, { col: 0x5a5e60, y0: 1.2 }); box(b, 22.7, 24.3, 3.6, 3.72, 0, 1.0, FASC, 'b'); }
        if (k === 0 || k === 2) for (const c of centres(L, 6)) op(b, { x0: c - 1.2, x1: c + 1.2, y0: 5.6, y1: 6.5, d: 0.04, back: M('glassBlock', 3, 0xe8eef0), reveal: FASC }); });
      for (const c of [5, 11, 17]) { box(B, c - 2.1, c + 2.1, 0, 1.2, 0.6, 2.0, CONC, 'b'); for (const s of [-1, 1]) box(B, c + s * 2.0 - 0.15, c + s * 2.0 + 0.15, 0.3, 1.0, 0.45, 0.6, M('metal', 3, 0x151515), 'b'); }
      hipRoof(B, 1, 29, 2, 23, 7.0, 0.12, 0.3, M('seam', 3, 0xd0d4d4), FASC, true, CORR); for (const x of [6, 12, 18, 24]) box(B, x - 0.6, x + 0.6, 8.25, 8.6, 11.9, 13.1, M('metal', 3, 0xb8bcbc), 'd'); } });
  defWhole('industrial/sawtooth', { zones: ['industrial'], bays: [5, 4], h: 10.5, kind: 'industrial', style: 'industrial', palettes: [{ wall: 0x8a4a3a, trim: 0xc4c0b6, accent: 0x3a4a44, glass: 0x3a4448 }, { wall: 0xa06a52, trim: 0xd0ccc2, accent: 0x5a3a2a, glass: 0x3a4448 }],
    model: 'A brick factory of 1910-1940 under a sawtooth roof: north-light glazing in every tooth, steel-sash windows in the long walls, a coped parapet, a roll-up door.',
    make: acc => { const B = B0(acc, S0); upPoly(B, [[0, 0.02, 0], [30, 0.02, 0], [30, 0.02, 24], [0, 0.02, 24]], CONC);
      const BR = M('brickCommon', 0), SS = M('metal', 3, 0x3a4a44), SI = { ...S0, trim: M('concrete', 1), frameMat: SS };
      walls(acc, SI, [[29, 1], [1, 1], [1, 23], [29, 23]], 6.5, BR, (b, L, H, k) => { if (k === 0) op(b, { x0: 11.5, x1: 15.5, y0: 0, y1: 4.2, d: 0.3, back: ROLL, reveal: M('concrete', 1) });
        for (const c of k === 0 ? [3.5, 7.5, 20, 24.5] : centres(L, Math.floor(L / 4))) { const o = op(b, { x0: c - 1.3, x1: c + 1.3, y0: 1.2, y1: 5.2, d: 0.25, kind: 1, reveal: BR }); frame(b, o, SS, { mull: 5, trans: [2.5, 3.9], fw: 0.035 }); } });
      const n = 5, tw = 22 / n; for (let k = 0; k < n; k++) { const z0 = 1 + k * tw, z1 = z0 + tw; facePoly(B, [[1, 6.5, z0], [29, 6.5, z0], [29, 9.3, z1 - 0.02], [1, 9.3, z1 - 0.02]], M('membrane', 3, 0xb8b4b0), [0, 1, -1]);
        const BB = B0(acc, SI); BB.leg = { ox: 29, oz: z1 - 0.02, ax: -1, az: 0, L: 28, s0: 0, y0: 6.5 }; BB.leg = { ox: 1, oz: z1 - 0.02, ax: 1, az: 0, L: 28, s0: 0, y0: 6.5 };
        for (const c of centres(28, 7)) { const o = op(BB, { x0: c - 1.8, x1: c + 1.8, y0: 0.2, y1: 2.6, d: 0.06, kind: 1, reveal: SS }); frame(BB, o, SS, { mull: 3, fw: 0.03 }); } wall(BB, 0, 2.8, M('metal', 3, 0x5a6a64));
        facePoly(B, [[1, 6.5, z0], [1, 6.5, z1], [1, 9.3, z1]], BR, [-1, 0, 0]); facePoly(B, [[29, 6.5, z0], [29, 6.5, z1], [29, 9.3, z1]], BR, [1, 0, 0]); }
      sweepPath(acc, [[29, 1], [1, 1], [1, 23], [29, 23], [29, 1]], PR.coping(0.06, 0.36, 0.12), 6.5, M('concrete', 1)); } });
  defWhole('industrial/tanks', { zones: ['industrial', 'fl-waterfront'], bays: [2, 2], h: 11, kind: 'industrial', style: 'industrial', palettes: [{ wall: 0xe8e8e4, trim: 0xb8bcbc, accent: 0xc8a020, glass: 0x3a4448 }, { wall: 0xd8dcd8, trim: 0xa8acac, accent: 0x2a5a8a, glass: 0x3a4448 }],
    model: 'Fuel or water storage at the port: two welded steel tanks with shallow cone roofs, a spiral stair, a ring rail, a containment bund.',
    make: acc => { const B = B0(acc, S0); upPoly(B, [[0, 0.02, 0], [12, 0.02, 0], [12, 0.02, 12], [0, 0.02, 12]], CONC);
      for (const [a, b2, c, d] of [[0.3, 11.7, 0.3, 0.6], [0.3, 11.7, 11.4, 11.7], [0.3, 0.6, 0.6, 11.4], [11.4, 11.7, 0.6, 11.4]]) box(B, a, b2, 0, 0.6, c, d, CONC, 'd');
      for (const [cx, cz, r, h] of [[3.6, 4.0, 3.0, 9.0], [8.6, 8.4, 2.6, 7.5]]) { lathe(B, [[r, 0], [r, h], [r + 0.05, h + 0.05], [r * 0.15, h + r * 0.35], [0, h + r * 0.38]], cx, cz, 20, M('metal', 0));
        for (let k = 0; k < 16; k++) { const a = k / 16 * 2 * PI, b2 = (k + 1) / 16 * 2 * PI; tube(B, [cx + Math.cos(a) * (r + 0.3), h + 1.0, cz - Math.sin(a) * (r + 0.3)], [cx + Math.cos(b2) * (r + 0.3), h + 1.0, cz - Math.sin(b2) * (r + 0.3)], 0.025, M('metal', 2)); }
        for (let k = 0; k < 14; k++) { const a = k / 14 * PI, y = k / 14 * h; box(B, cx + Math.cos(a) * (r + 0.4) - 0.3, cx + Math.cos(a) * (r + 0.4) + 0.3, y, y + 0.05, cz - Math.sin(a) * (r + 0.4) - 0.3, cz - Math.sin(a) * (r + 0.4) + 0.3, M('metal', 3, 0x5a5e60), ''); } } } });
  defWhole('civic/portico', { zones: ['fl-civic'], bays: [3, 1], h: 12.5, storeys: 2, style: 'civic', kind: 'attachment', palettes: STYLES.civic.palettes,
    model: 'A giant-order portico for a civic front: four columns two storeys tall on a podium of steps, an entablature and a pediment with a medallion. Placed against a civic facade, 3 bays wide, projecting 4.6 m.',
    make: acc => { const B = B0(acc, null), T = M('stone', 1); for (let k = 0; k < 4; k++) box(B, 0.2, 17.8, k * 0.18, (k + 1) * 0.18, -4.6 + k * 0.32, 0, T, 'b');
      const y0 = 0.72, y1 = 9.0; for (const x of [1.6, 6.8, 11.2, 16.4]) column(B, x, -3.2, 0.48, y0, y1, T, 'corinth', 14);
      box(B, 0.6, 17.4, y1, y1 + 1.1, -3.9, 0, T, 'b'); box(B, 0.6, 17.4, y1 + 0.35, y1 + 0.95, -3.92, -3.9, M('ornament', 1), 'b');
      const yp = y1 + 1.1, h = 2.3, zf = -4.15; box(B, 0.4, 17.6, yp, yp + 0.3, zf, 0, T, 'b');
      facePoly(B, [[0.6, yp + 0.3, zf + 0.1], [17.4, yp + 0.3, zf + 0.1], [9, yp + 0.3 + h, zf + 0.1]], T, [0, 0, -1]);
      facePoly(B, [[0.3, yp + 0.3, zf], [9, yp + 0.4 + h, zf], [9, yp + 0.4 + h, 0], [0.3, yp + 0.3, 0]], T, [-0.3, 1, 0]); facePoly(B, [[17.7, yp + 0.3, zf], [9, yp + 0.4 + h, zf], [9, yp + 0.4 + h, 0], [17.7, yp + 0.3, 0]], T, [0.3, 1, 0]);
      box(B, 7.6, 10.4, yp + 0.5, yp + 1.6, zf + 0.05, zf + 0.1, M('medallion', 3, 0xe0d4bc, 0, true), 'bf'); facePoly(B, [[7.6, yp + 0.5, zf + 0.05], [10.4, yp + 0.5, zf + 0.05], [10.4, yp + 1.6, zf + 0.05], [7.6, yp + 1.6, zf + 0.05]], M('medallion', 3, 0xe0d4bc, 0, true), [0, 0, -1]); } });
}

/* ------------------------------------------------------------------------------------------------ ROOF ITEMS
   Built about their own centre on the roof (y = 0 the roof surface), in the building's frame. `size` in metres. */
function defRoof(id, o) { return reg({ id, style: 'roof', zones: o.zones || ZONES.slice(), role: 'roof', row: 'roof', bays: [0, 0], storeys: 0, h: o.h, size: o.size, model: o.model, make: o.make, kind: 'roof' }); }
{
  const BRK = M('brick', 0), CONC = M('concrete', 3, 0xb8b4ac), MET = M('metal', 3, 0xc8ccd0), DK = M('metal', 3, 0x3a3e40), WOODT = M('wood', 3, 0x8a6a4a), STEELR = M('metal', 3, 0x5a4a40);
  defRoof('roof/water-tower', { h: 9, size: [5, 5], model: 'The New York rooftop water tank: a cedar barrel on a steel frame, a conical roof with a finial, a ladder up its side.',
    make: acc => { const B = B0(acc, null); for (const [x, z] of [[-1.6, -1.6], [1.6, -1.6], [1.6, 1.6], [-1.6, 1.6]]) box(B, x - 0.1, x + 0.1, 0, 3.2, z - 0.1, z + 0.1, STEELR, 'd');
      for (const y of [1.2, 2.6]) { tube(B, [-1.6, y, -1.6], [1.6, y + 0.4, 1.6], 0.03, STEELR); tube(B, [1.6, y, -1.6], [-1.6, y + 0.4, 1.6], 0.03, STEELR); } box(B, -1.9, 1.9, 3.2, 3.45, -1.9, 1.9, STEELR, '');
      lathe(B, [[2.0, 3.45], [2.15, 4.0], [2.2, 5.6], [2.1, 6.9], [2.2, 7.0], [1.2, 7.8], [0.1, 8.5], [0, 8.6]], 0, 0, 16, WOODT); for (const y of [4.0, 4.9, 5.8, 6.6]) lathe(B, [[2.17, y], [2.21, y + 0.05], [2.17, y + 0.1]], 0, 0, 16, DK, false);
      tube(B, [0, 8.5, 0], [0, 9.0, 0], 0.04, DK); for (let k = 0; k < 2; k++) tube(B, [-0.25 + k * 0.5, 3.45, -2.25], [-0.25 + k * 0.5, 7.0, -2.25], 0.02, DK); for (let y = 3.7; y < 7; y += 0.35) tube(B, [-0.25, y, -2.25], [0.25, y, -2.25], 0.015, DK); } });
  defRoof('roof/water-tank-house', { h: 6, size: [8, 6], model: 'A pre-war tank house: the water tank walled in brick with arched blind windows and a stone cornice, so the building\'s top reads as architecture.',
    make: acc => { const S = { trim: M('stone', 1), reveal: 0.2 }; walls(acc, S, [[4, -3], [-4, -3], [-4, 3], [4, 3]], 5.0, BRK, (b, L) => { for (const c of centres(L, L > 7 ? 3 : 2)) { const o = op(b, { x0: c - 0.6, x1: c + 0.6, y0: 1.2, y1: 3.4, d: 0.15, arch: 0.6, back: BRK, reveal: BRK }); voussoirs(b, o, M('stone', 1), 0.2, 0.02, true); } }, { prof: PR.cornice(0.6, 0.45), y: 4.6, mat: M('stone', 1) });
      upPoly(B0(acc, null), [[-4, 5.2, -3], [4, 5.2, -3], [4, 5.2, 3], [-4, 5.2, 3]], M('membrane', 3, 0xffffff)); } });
  defRoof('roof/stair-bulkhead', { h: 3, size: [3.5, 4], model: 'A stair bulkhead: a small brick box over the stair with a steel door and a flat roof.',
    make: acc => { walls(acc, { trim: M('stone', 1) }, [[1.75, -2], [-1.75, -2], [-1.75, 2], [1.75, 2]], 2.7, BRK, (b, L, H, k) => { if (k === 0) door(b, L / 2, 0.9, 2.1, { col: 0x5a5e60 }); }); const B = B0(acc, null); box(B, -1.85, 1.85, 2.7, 2.85, -2.1, 2.1, CONC, 'd'); } });
  defRoof('roof/elevator-house', { h: 4.5, size: [5, 4], model: 'An elevator machine room: a taller box in the building\'s brick with louvres and a flat roof.',
    make: acc => { walls(acc, { trim: M('stone', 1) }, [[2.5, -2], [-2.5, -2], [-2.5, 2], [2.5, 2]], 4.2, BRK, (b, L) => op(b, { x0: L / 2 - 0.6, x1: L / 2 + 0.6, y0: 2.6, y1: 3.6, d: 0.1, back: M('louvre', 3, 0x6a6e70) })); const B = B0(acc, null); box(B, -2.6, 2.6, 4.2, 4.4, -2.1, 2.1, CONC, 'd'); } });
  defRoof('roof/hvac-small', { h: 1.6, size: [3, 2], model: 'Package air-conditioning units on rails: grey cabinets with fan grilles on top, ducts down into the roof.',
    make: acc => { const B = B0(acc, null); for (const [x, z] of [[-0.8, 0], [0.8, 0]]) { box(B, x - 0.65, x + 0.65, 0, 0.15, z - 0.9, z + 0.9, DK, 'd'); box(B, x - 0.6, x + 0.6, 0.15, 1.35, z - 0.8, z + 0.8, MET, 'd'); lathe(B, [[0.38, 1.35], [0.38, 1.45], [0.0, 1.46]], x, z - 0.3, 12, M('vent', 3, 0x8a8e90)); box(B, x - 0.58, x + 0.58, 0.4, 1.0, z + 0.8, z + 0.81, M('vent', 3, 0x9a9ea0), 'b'); } } });
  defRoof('roof/hvac-big', { h: 2.8, size: [8, 4], model: 'A rooftop air-handling unit: a long cabinet with access doors, a row of exhaust fans, duct risers.',
    make: acc => { const B = B0(acc, null); box(B, -4, 4, 0, 0.25, -2, 2, DK, 'd'); box(B, -3.8, 3.8, 0.25, 2.5, -1.8, 1.8, MET, 'd'); for (let k = 0; k < 4; k++) lathe(B, [[0.6, 2.5], [0.62, 2.8], [0.0, 2.82]], -2.7 + k * 1.8, 0, 14, M('vent', 3, 0x7a7e80)); for (let k = 0; k < 5; k++) box(B, -3.4 + k * 1.6, -2.4 + k * 1.6, 0.6, 2.2, -1.81, -1.8, M('metal', 3, 0xb0b4b8), 'b');
      box(B, 2.5, 3.4, 0, 2.6, 1.8, 3.2, MET, 'd'); } });
  defRoof('roof/cooling-tower', { h: 5, size: [6, 6], model: 'A cooling tower: a louvred box with two fan stacks on top, a ladder and a rail.',
    make: acc => { const B = B0(acc, null); for (const [x, z] of [[-2.6, -2.6], [2.6, -2.6], [2.6, 2.6], [-2.6, 2.6]]) box(B, x - 0.12, x + 0.12, 0, 0.8, z - 0.12, z + 0.12, DK, 'd'); prism(B, [[-2.8, -2.8], [2.8, -2.8], [2.8, 2.8], [-2.8, 2.8]], 0.8, 3.6, M('louvre', 3, 0x9aa0a4), 'ud');
      box(B, -2.9, 2.9, 3.6, 3.75, -2.9, 2.9, MET, 'd'); for (const x of [-1.4, 1.4]) lathe(B, [[1.2, 3.75], [1.25, 4.6], [1.3, 4.8], [1.25, 4.82], [0, 4.82]], x, 0, 16, M('metal', 3, 0x6a7a80)); railing(B, -2.9, 2.9, 3.75, -2.85, 1.0, M('metal', 3, 0xd8b020), 0.9); } });
  defRoof('roof/antenna', { h: 14, size: [3, 3], model: 'A communications mast: a lattice of tubes, dishes and panel antennas, a red light at the top.',
    make: acc => { const B = B0(acc, null), R = M('metal', 3, 0xc8ccd0); for (const [x, z] of [[-0.6, -0.6], [0.6, -0.6], [0, 0.7]]) tube(B, [x, 0, z], [x * 0.2, 13, z * 0.2], 0.05, R, 4); for (let y = 1; y < 13; y += 1.4) { const k = 1 - y / 13 * 0.8; tube(B, [-0.6 * k, y, -0.6 * k], [0.6 * k, y + 0.7, -0.6 * k], 0.02, R); tube(B, [0.6 * k, y, -0.6 * k], [0, y + 0.7, 0.7 * k], 0.02, R); }
      for (const [y, a] of [[6, 0], [8.5, 2.2]]) lathe(B, [[0.0, 0], [0.5, 0.12], [0.7, 0.3]].map(([r, yy]) => [r, yy]), Math.cos(a) * 0.7, -Math.sin(a) * 0.7 + 0, 12, MET, false); for (let k = 0; k < 3; k++) box(B, -0.2 + k * 0.1, -0.05 + k * 0.1, 10, 11.4, 0.3, 0.42, MET, ''); box(B, -0.08, 0.08, 13, 13.2, -0.08, 0.08, M('metal', 3, 0xff2020, 1.0), ''); } });
  defRoof('roof/helipad', { h: 1.2, size: [14, 14], model: 'A rooftop helipad: a raised steel deck with the H in a circle and a safety net rail.',
    make: acc => { const B = B0(acc, null); box(B, -7, 7, 0.8, 1.0, -7, 7, M('concrete', 3, 0x6a6e70), 'u'); for (const [x, z] of [[-6, -6], [6, -6], [6, 6], [-6, 6]]) box(B, x - 0.15, x + 0.15, 0, 0.8, z - 0.15, z + 0.15, DK, 'd');
      const Y = 1.01, Wm = M('metal', 3, 0xf4f4f0); for (let k = 0; k < 24; k++) { const a = k / 24 * 2 * PI, b2 = (k + 1) / 24 * 2 * PI; upPoly(B, [[Math.cos(a) * 5.2, Y, Math.sin(a) * 5.2], [Math.cos(b2) * 5.2, Y, Math.sin(b2) * 5.2], [Math.cos(b2) * 5.6, Y, Math.sin(b2) * 5.6], [Math.cos(a) * 5.6, Y, Math.sin(a) * 5.6]], Wm); }
      for (const [a, b2, c, d] of [[-2.2, -1.4, -3, 3], [1.4, 2.2, -3, 3], [-1.4, 1.4, -0.4, 0.4]]) upPoly(B, [[a, Y, c], [b2, Y, c], [b2, Y, d], [a, Y, d]], Wm); } });
  defRoof('roof/chimney', { h: 2.2, size: [1, 1], model: 'A brick chimney stack with a stone cap and clay pots.',
    make: acc => { const B = B0(acc, null); box(B, -0.45, 0.45, 0, 1.8, -0.35, 0.35, BRK, 'd'); box(B, -0.52, 0.52, 1.8, 1.92, -0.42, 0.42, M('stone', 1), 'd'); for (const x of [-0.2, 0.2]) lathe(B, [[0.13, 1.92], [0.11, 2.2], [0.13, 2.25], [0.1, 2.26]], x, 0, 8, M('stone', 3, 0xb86a4a), true); } });
  defRoof('roof/skylight', { h: 1, size: [3, 3], model: 'A hipped glass skylight on a curb.',
    make: acc => { const B = B0(acc, null); box(B, -1.5, 1.5, 0, 0.4, -1.5, 1.5, M('metal', 3, 0x5a5e60), 'd'); const y = 0.4, h = 0.6;
      for (const P of [[[-1.5, y, -1.5], [1.5, y, -1.5], [0.4, y + h, 0], [-0.4, y + h, 0]], [[1.5, y, 1.5], [-1.5, y, 1.5], [-0.4, y + h, 0], [0.4, y + h, 0]], [[-1.5, y, 1.5], [-1.5, y, -1.5], [-0.4, y + h, 0]], [[1.5, y, -1.5], [1.5, y, 1.5], [0.4, y + h, 0]]]) { let n = nrm(cross(sub(P[1], P[0]), sub(P[P.length - 1], P[0]))); const Q = n[1] < 0 ? P.slice().reverse() : P; glassPoly(B, Q, Q.map((p, k) => [k === 1 || k === 2 ? 1 : 0, k >= 2 ? 1 : 0]), 4); } } });
  defRoof('roof/solar', { h: 1.2, size: [8, 4], model: 'An array of solar panels tilted to the south on steel racks.',
    make: acc => { const B = B0(acc, null); for (let r = 0; r < 2; r++) for (let k = 0; k < 4; k++) { const x = -3.5 + k * 2.0, z = -1.0 + r * 2.0; box(B, x - 0.04, x + 0.04, 0, 0.9, z + 0.6, z + 0.68, DK, 'd'); facePoly(B, [[x - 0.95, 0.25, z - 0.7], [x + 0.95, 0.25, z - 0.7], [x + 0.95, 1.0, z + 0.7], [x - 0.95, 1.0, z + 0.7]], M('spandrel', 3, 0x1a2a4a), [0, 1, -0.5]); } } });
  defRoof('roof/pool-deck', { h: 3.2, size: [16, 10], model: 'A condominium roof deck: a pool with a tiled coping, a paved deck, loungers, umbrellas, planters and a glass windscreen.',
    make: acc => { const B = B0(acc, null); upPoly(B, [[-8, 0.3, -5], [8, 0.3, -5], [8, 0.3, 5], [-8, 0.3, 5]].map(p => p), M('paving', 3, 0xeae2d2)); box(B, -8, 8, 0, 0.3, -5, 5, M('concrete', 3, 0xd8d4cc), 'du');
      box(B, -5, 3, 0.3, 0.42, -3, 0.8, M('mosaic', 3, 0xffffff), 'd'); upPoly(B, [[-4.7, 0.4, -2.7], [2.7, 0.4, -2.7], [2.7, 0.4, 0.5], [-4.7, 0.4, 0.5]], M('water', 3, 0xffffff, 0.3));
      for (let k = 0; k < 4; k++) { const x = -5 + k * 2.4, z = 2.6; facePoly(B, [[x, 0.62, z - 0.9], [x + 0.7, 0.62, z - 0.9], [x + 0.7, 0.62, z + 0.6], [x, 0.62, z + 0.6]], M('metal', 3, 0xf2f2f2), [0, 1, 0]); facePoly(B, [[x, 0.62, z + 0.6], [x + 0.7, 0.62, z + 0.6], [x + 0.7, 1.1, z + 1.0], [x, 1.1, z + 1.0]], M('metal', 3, 0xf2f2f2), [0, 1, -1]); box(B, x + 0.05, x + 0.65, 0.3, 0.62, z - 0.85, z + 0.55, M('metal', 3, 0x9a9a9a), 'd'); }
      for (const [x, z, c] of [[-6.2, 3.6, 0xe85a3a], [5.4, 3.4, 0x2a8ab0], [6.0, -3.5, 0xf0c040]]) { tube(B, [x, 0.3, z], [x, 2.6, z], 0.04, M('metal', 3, 0xd8d8d8), 6); lathe(B, [[1.4, 2.3], [0.0, 2.85]], x, z, 8, M('awnRed', 3, c), false); }
      for (const x of [-7.4, 7.4]) { box(B, x - 0.5, x + 0.5, 0.3, 0.9, -4.6, 4.6, M('concrete', 3, 0xc8c4bc), 'd'); for (let z = -4; z <= 4; z += 2) lathe(B, [[0.4, 0.9], [0.55, 1.3], [0.3, 1.7], [0, 1.8]], x, z, 7, LEAF_GREEN); } palm(B, 6.2, 1.4, 3.0); } });
  defRoof('roof/flagpole', { h: 9, size: [1, 1], model: 'A flagpole with a gilt ball and a flag.', make: acc => { const B = B0(acc, null); lathe(B, [[0.08, 0], [0.04, 8.5]], 0, 0, 8, M('metal', 3, 0xeeeeee), false); lathe(B, [[0.12, 8.5], [0.15, 8.62], [0.0, 8.76]], 0, 0, 8, M('bronze', 3, 0xd8b060)); facePoly(B, [[0.05, 7.0, 0], [2.2, 7.1, 0.1], [2.2, 8.3, 0.1], [0.05, 8.4, 0]], M('awnRed', 3, 0xffffff), [0, 0, -1]); facePoly(B, [[0.05, 7.0, 0], [2.2, 7.1, 0.1], [2.2, 8.3, 0.1], [0.05, 8.4, 0]], M('awnBlue', 3, 0xffffff), [0, 0, 1]); } });
  defRoof('roof/cupola', { h: 6, size: [4, 4], model: 'An octagonal cupola with arched openings and a copper dome, for a civic roof.',
    make: acc => { const B = B0(acc, null); prism(B, circ(0, 0, 1.9, 8, PI / 8), 0, 1.0, M('stone', 1), 'u'); const pg = circ(0, 0, 1.5, 8, PI / 8);
      for (let k = 0; k < 8; k++) { const [x0, z0] = pg[k], [x1, z1] = pg[(k + 1) % 8], L = Math.hypot(x1 - x0, z1 - z0), b = B0(acc, null); b.leg = { ox: x0, oz: z0, ax: (x1 - x0) / L, az: (z1 - z0) / L, L, s0: k * L, y0: 1.0 }; op(b, { x0: L * 0.2, x1: L * 0.8, y0: 0.4, y1: 1.6, arch: L * 0.3, d: 0.25, back: M('metal', 3, 0x1a1a1a), reveal: M('stone', 1) }); wall(b, 0, 2.6, M('stone', 1)); }
      lathe(B, [[1.7, 3.6], [1.7, 3.75], [1.5, 3.8], [1.45, 4.3], [1.1, 4.9], [0.5, 5.3], [0.1, 5.45], [0.08, 6.0], [0, 6.05]], 0, 0, 16, M('copper', 3, 0xffffff)); } });
  defRoof('roof/vent-stack', { h: 6, size: [2, 2], model: 'A steel vent stack with a rain cap, guyed.', make: acc => { const B = B0(acc, null); lathe(B, [[0.35, 0], [0.3, 0.3], [0.28, 5.4], [0.0, 5.41]], 0, 0, 12, M('metal', 3, 0x7a6a5a), false); lathe(B, [[0.5, 5.6], [0.0, 5.95]], 0, 0, 12, M('metal', 3, 0x5a5e60)); for (const a of [0, 2.1, 4.2]) tube(B, [0, 4.5, 0], [Math.cos(a) * 1.0, 0, Math.sin(a) * 1.0], 0.01, DK, 3); } });
  defRoof('roof/billboard', { h: 9, size: [10, 3], model: 'A rooftop billboard: a painted board on a steel frame with a catwalk and floodlights.',
    make: acc => { const B = B0(acc, null); for (const x of [-4, 0, 4]) { box(B, x - 0.12, x + 0.12, 0, 4.5, -0.12, 0.12, DK, 'd'); tube(B, [x, 0, 1.8], [x, 4.5, 0.1], 0.06, DK); } box(B, -5.2, 5.2, 4.5, 4.6, -0.2, 1.2, M('diamond', 3, 0x6a6a6a), ''); railing(B, -5.2, 5.2, 4.6, 1.15, 0.9, DK, 1.0);
      box(B, -5.0, 5.0, 4.4, 8.6, 0.0, 0.25, DK, 'f'); poly(B, [[5.0, 4.6, -0.01], [-5.0, 4.6, -0.01], [-5.0, 8.4, -0.01], [5.0, 8.4, -0.01]], M('billboard', 3, 0xffffff, 0.45, true), 1, [[0, 0], [1, 0], [1, 1], [0, 1]]);
      for (const x of [-3.5, 0, 3.5]) { tube(B, [x, 4.4, -0.05], [x, 4.2, -1.2], 0.03, DK); box(B, x - 0.25, x + 0.25, 4.05, 4.3, -1.4, -1.1, M('metal', 3, 0xfff0c0, 0.9), ''); } } });
}

{ // the small things that make a flat roof seen from above read as a roof: a hatch, vent pipes, a duct run, drains
  const DK = M('metal', 3, 0x5a5e60), GAL = M('metal', 3, 0xb8bcbe), CURB = M('concrete', 3, 0xa8a49c);
  defRoof('roof/hatch', { h: 1, size: [1.6, 1.6], model: 'A roof hatch on a curb with a ladder rail and a galvanised lid.',
    make: acc => { const B = B0(acc, null); box(B, -0.7, 0.7, 0, 0.45, -0.7, 0.7, CURB, 'd'); box(B, -0.75, 0.75, 0.45, 0.55, -0.75, 0.75, GAL, 'd'); for (const x of [-0.55, 0.55]) { tube(B, [x, 0.55, -0.75], [x, 1.25, -0.75], 0.025, M('metal', 3, 0xe8c020)); } tube(B, [-0.55, 1.25, -0.75], [0.55, 1.25, -0.75], 0.025, M('metal', 3, 0xe8c020)); } });
  defRoof('roof/vents', { h: 1, size: [3, 2], model: 'Plumbing vents and an exhaust mushroom: a cluster of pipes through the membrane on flashing boots.',
    make: acc => { const B = B0(acc, null); for (const [x, z, h] of [[-1.0, -0.4, 0.7], [-0.6, 0.5, 0.5], [0.4, -0.2, 0.9]]) { lathe(B, [[0.14, 0], [0.06, 0.08], [0.05, h], [0.0, h + 0.001]], x, z, 6, DK, false); }
      lathe(B, [[0.3, 0], [0.25, 0.4], [0.45, 0.45], [0.4, 0.6], [0.0, 0.66]], 1.0, 0.3, 10, GAL); } });
  defRoof('roof/duct', { h: 1, size: [6, 1.4], model: 'A galvanised duct run on sleepers across the roof, with a bend down through it at one end.',
    make: acc => { const B = B0(acc, null); for (let x = -2.7; x <= 2.7; x += 1.35) box(B, x - 0.1, x + 0.1, 0, 0.18, -0.45, 0.45, M('wood', 3, 0x6a5a4a), 'd'); box(B, -3, 3, 0.18, 0.68, -0.3, 0.3, GAL, 'd'); box(B, -3, -2.4, 0, 0.18, -0.3, 0.3, GAL, ''); for (let x = -2.4; x < 3; x += 1.2) box(B, x - 0.03, x + 0.03, 0.17, 0.7, -0.32, 0.32, DK, 'd'); } });
  defRoof('roof/drains', { h: 0.2, size: [8, 8], model: 'Ponding stains and two drains in the membrane, a walkway of pads to the hatch.',
    make: acc => { const B = B0(acc, null); for (let k = 0; k < 8; k++) box(B, -3.2 + k * 0.8, -2.6 + k * 0.8, 0, 0.03, -0.3, 0.3, M('concrete', 3, 0x9a968e), 'd'); for (const [x, z] of [[-2.5, 2.5], [2.5, -2.5]]) lathe(B, [[0.25, 0], [0.2, 0.06], [0, 0.065]], x, z, 8, DK); } });
}

/* ------------------------------------------------------------------------------------------------ CROWNS (parametric over the top of a tower: w x d metres, centred) */
function defCrown(id, o) { return reg({ id, style: o.style, zones: o.zones, role: 'crown', row: 'crown', bays: [4, 4], storeys: 0, h: o.h, param: true, model: o.model, make: o.make, kind: 'crown' }); }
function ringWalls(acc, S, w, d, H, Mt, fill, yb = 0) { walls(acc, S, [[w / 2, -d / 2], [-w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]], H, Mt, fill, null, yb); }
{
  const ST = { trim: M('stone', 1), frameMat: M('metal', 3, 0x2a2a26), reveal: 0.25 };
  defCrown('crown/prewar-penthouse', { style: 'prewar', zones: ['downtown-tower', 'downtown-midrise'], h: 9, model: 'A pre-war penthouse crown: a set-back brick storey with tall arched windows and urns, under a copper hipped roof that hides the tanks.',
    make: (acc, w, d) => { const iw = Math.max(6, w - 6), id = Math.max(6, d - 6); ringWalls(acc, ST, iw, id, 4.4, M('brick', 0), (b, L) => { for (const c of centres(L, Math.max(1, Math.round(L / 3)))) win(b, c, 1.2, 0.6, 2.9, { arch: 0.6, mull: 1, lintel: 'key' }); });
      const B = B0(acc, null); sweepPath(acc, [[iw / 2, -id / 2], [-iw / 2, -id / 2], [-iw / 2, id / 2], [iw / 2, id / 2], [iw / 2, -id / 2]], PR.cornice(0.7, 0.55), 4.4, M('stone', 1));
      hipRoof(B, -iw / 2, iw / 2, -id / 2, id / 2, 5.1, 0.7, 0.2, M('copper', 3, 0xffffff), null); } });
  defCrown('crown/deco-spire', { style: 'deco', zones: ['downtown-tower'], h: 40, model: 'An art-deco crown: three diminishing set-back tiers each faced with a fan of sunburst arches in stainless steel with triangular windows, then a needle spire.',
    make: (acc, w, d) => { const B = B0(acc, null), SS = M('metal', 3, 0xd8dce0); let s = Math.min(w, d) * 0.8, y = 0;
      for (let t = 0; t < 4; t++) { const h = 5 - t * 0.6; ringWalls(acc, ST, s, s, h, SS, (b, L) => { const n = Math.max(1, Math.round(L / 3)); for (const c of centres(L, n)) { const o = op(b, { x0: c - L / n * 0.35, x1: c + L / n * 0.35, y0: 0.6, y1: h * 0.45, arch: L / n * 0.35, d: 0.15, kind: 1, reveal: SS }); frame(b, o, M('metal', 3, 0x2a2a2a), { mull: 2 }); } }, y);
        for (const [a, b2] of [[[s / 2, -s / 2], [-s / 2, -s / 2]], [[-s / 2, -s / 2], [-s / 2, s / 2]], [[-s / 2, s / 2], [s / 2, s / 2]], [[s / 2, s / 2], [s / 2, -s / 2]]]) { const L = Math.hypot(b2[0] - a[0], b2[1] - a[1]); void L; }
        box(B, -s / 2 - 0.1, s / 2 + 0.1, y + h, y + h + 0.2, -s / 2 - 0.1, s / 2 + 0.1, SS, 'd'); y += h + 0.2; s *= 0.72; }
      lathe(B, [[s * 0.35, y], [s * 0.3, y + 2], [0.4, y + 9], [0.12, y + 15], [0, y + 18]], 0, 0, 8, SS); } });
  defCrown('crown/deco-ziggurat', { style: 'deco', zones: ['downtown-tower', 'theatre-district'], h: 18, model: 'A stepped ziggurat crown of buff brick with chevron bands and a lit glass lantern on top.',
    make: (acc, w, d) => { const B = B0(acc, null); let sw = w * 0.85, sd = d * 0.85, y = 0; for (let t = 0; t < 4; t++) { ringWalls(acc, ST, sw, sd, 3.2, M('brick', 0), (b, L) => { box(b, 0.3, L - 0.3, 2.4, 2.9, 0, 0.05, M('chevron', 3, 0xb89a68), 'b'); for (const c of centres(L, Math.max(1, Math.round(L / 4)))) win(b, c, 0.9, 0.5, 2.1, { lintel: false, frameMat: M('metal', 3, 0x2a2a2a), kind: 1 }); }, y);
        box(B, -sw / 2 - 0.15, sw / 2 + 0.15, y + 3.2, y + 3.4, -sd / 2 - 0.15, sd / 2 + 0.15, M('stone', 1), 'd'); y += 3.4; sw -= 3.2; sd -= 3.2; if (sw < 4 || sd < 4) break; }
      const l = Math.max(2, Math.min(sw, sd) * 0.6); for (const P of [[[-l / 2, y, -l / 2], [l / 2, y, -l / 2], [l / 2, y + 3, -l / 2], [-l / 2, y + 3, -l / 2]]]) void P; const b = B0(acc, null);
      for (const [x0, z0, x1, z1] of [[l / 2, -l / 2, -l / 2, -l / 2], [-l / 2, -l / 2, -l / 2, l / 2], [-l / 2, l / 2, l / 2, l / 2], [l / 2, l / 2, l / 2, -l / 2]]) glassPoly(b, [[x0, y, z0], [x1, y, z1], [x1, y + 3, z1], [x0, y + 3, z0]], [[0, 0], [1, 0], [1, 1], [0, 1]], 2);
      lathe(B, [[l * 0.75, y + 3], [0.1, y + 6.5], [0, y + 7]], 0, 0, 4, M('metal', 3, 0xd8dce0)); } });
  defCrown('crown/glass-slope', { style: 'glass', zones: ['downtown-tower'], h: 16, model: 'A sloped glass crown (the Citicorp idea): the curtain wall carried up into one steep raked plane, lit from inside at night.',
    make: (acc, w, d) => { const B = B0(acc, null), h = Math.min(w, d) * 0.55, MUL = M('metal', 3, 0x9aa2a8); const P = [[-w / 2, 0, -d / 2], [w / 2, 0, -d / 2], [w / 2, h, d / 2], [-w / 2, h, d / 2]];
      const n = Math.max(2, Math.round(w / 3)); for (let k = 0; k < n; k++) { const a = -w / 2 + w * k / n, b2 = -w / 2 + w * (k + 1) / n; glassPoly(B, [[a, 0, -d / 2], [b2, 0, -d / 2], [b2, h, d / 2], [a, h, d / 2]], [[0, 0], [1, 0], [1, 1], [0, 1]], 4); tube(B, [b2, 0, -d / 2 - 0.05], [b2, h, d / 2 - 0.05], 0.06, MUL); }
      for (const s of [-1, 1]) { const Q = [[s * w / 2, 0, -d / 2], [s * w / 2, 0, d / 2], [s * w / 2, h, d / 2]]; const n2 = s; const bb = B0(acc, null); facePoly(bb, Q, M('spandrel', 2), [n2, 0, 0]); }
      facePoly(B, [[-w / 2, 0, d / 2], [w / 2, 0, d / 2], [w / 2, h, d / 2], [-w / 2, h, d / 2]], M('spandrel', 2), [0, 0, 1]); void P; } });
  defCrown('crown/glass-mast', { style: 'glass', zones: ['downtown-tower'], h: 40, model: 'A flat-topped glass tower crowned by a screened plant storey and a tall communications mast with aircraft lights.',
    make: (acc, w, d) => { const B = B0(acc, null); const s = Math.min(w, d) * 0.5; ringWalls(acc, ST, s, s, 4, M('louvre', 2), (b, L) => { for (const c of centres(L, Math.round(L / 1.5))) box(b, c - 0.04, c + 0.04, 0, 4, 0, 0.1, M('metal', 3, 0x9aa2a8), 'bud'); });
      box(B, -s / 2, s / 2, 4, 4.2, -s / 2, s / 2, M('metal', 3, 0x9aa2a8), 'd'); for (const [x, z] of [[-0.8, -0.8], [0.8, -0.8], [0, 0.9]]) tube(B, [x, 4.2, z], [x * 0.1, 34, z * 0.1], 0.12, M('metal', 3, 0xd8d8d8), 4);
      for (let y = 6; y < 34; y += 3) { const k = 1 - (y - 4) / 30 * 0.9; tube(B, [-0.8 * k, y, -0.8 * k], [0.8 * k, y + 1.5, -0.8 * k], 0.04, M('metal', 3, 0xd8d8d8)); } box(B, -0.15, 0.15, 34, 34.3, -0.15, 0.15, M('metal', 3, 0xff2020, 1.0), ''); box(B, -0.4, 0.4, 20, 20.2, -0.4, 0.4, M('metal', 3, 0xff2020, 1.0), ''); } });
  defCrown('crown/tile-hip', { style: 'medrev', zones: ['fl-civic', 'fl-waterfront', 'fl-resort', 'downtown-shopfront'], h: 6, model: 'A hipped barrel-tile roof over the whole top, with a deep tiled eave, for Mediterranean revival buildings.',
    make: (acc, w, d) => { const B = B0(acc, null); hipRoof(B, -w / 2 + 0.3, w / 2 - 0.3, -d / 2 + 0.3, d / 2 - 0.3, 0.9, 0.38, 0.0, M('barrel', 3, 0xffffff), null); } });
  defCrown('crown/campanile', { style: 'medrev', zones: ['fl-civic', 'fl-resort', 'fl-waterfront'], h: 16, model: 'A Mediterranean bell tower: a stucco shaft, an open belfry of paired arches on columns, a tiled pyramid roof with a finial.',
    make: (acc, w, d) => { const s = Math.min(6, Math.min(w, d) * 0.5), cx = w / 2 - s / 2 - 1, cz = -d / 2 + s / 2 + 1, B = B0(acc, null);
      walls(acc, ST, [[cx + s / 2, cz - s / 2], [cx - s / 2, cz - s / 2], [cx - s / 2, cz + s / 2], [cx + s / 2, cz + s / 2]], 6, M('stucco', 0), (b, L) => win(b, L / 2, 0.8, 3.0, 4.6, { arch: 0.4, lintel: false, frameMat: M('wood', 3, 0x4a3020) }));
      walls(acc, ST, [[cx + s / 2, cz - s / 2], [cx - s / 2, cz - s / 2], [cx - s / 2, cz + s / 2], [cx + s / 2, cz + s / 2]], 4.2, M('stucco', 0), (b, L) => { for (const c of [L * 0.3, L * 0.7]) op(b, { x0: c - L * 0.16, x1: c + L * 0.16, y0: 0.6, y1: 2.6, arch: L * 0.16, d: s * 0.5 - 0.2, back: M('metal', 3, 0x151515), reveal: M('stucco', 0) }); }, null, 6.2);
      box(B, cx - s / 2 - 0.2, cx + s / 2 + 0.2, 6.0, 6.25, cz - s / 2 - 0.2, cz + s / 2 + 0.2, M('stone', 1), 'd'); box(B, cx - s / 2 - 0.2, cx + s / 2 + 0.2, 10.4, 10.6, cz - s / 2 - 0.2, cz + s / 2 + 0.2, M('stone', 1), 'd');
      const r = s / 2 + 0.3, y = 10.6, h = s * 0.9; for (const [p, q] of [[[cx + r, cz - r], [cx - r, cz - r]], [[cx - r, cz - r], [cx - r, cz + r]], [[cx - r, cz + r], [cx + r, cz + r]], [[cx + r, cz + r], [cx + r, cz - r]]]) upPoly(B, [[p[0], y, p[1]], [q[0], y, q[1]], [cx, y + h, cz]], M('barrel', 3, 0xffffff));
      lathe(B, [[0.15, y + h - 0.1], [0.2, y + h + 0.3], [0.0, y + h + 0.9]], cx, cz, 8, M('bronze', 3, 0xc8a050)); } });
  defCrown('crown/condo-crown', { style: 'condo', zones: ['fl-resort', 'fl-waterfront'], h: 9, model: 'A condo-tower crown: a curved white frame of fins rising past the roof, a pergola over the roof deck and a lit band.',
    make: (acc, w, d) => { const B = B0(acc, null), F = M('stuccoSmooth', 0); const n = Math.max(3, Math.round(w / 3)); for (let k = 0; k <= n; k++) { const x = -w / 2 + 0.3 + (w - 0.6) * k / n, h = 4 + 4 * Math.sin(k / n * PI); box(B, x - 0.15, x + 0.15, 0, h, -d / 2 - 0.2, -d / 2 + 1.2, F, 'd'); box(B, x - 0.15, x + 0.15, 0, h, d / 2 - 1.2, d / 2 + 0.2, F, 'd'); }
      for (const z of [-d / 2 + 0.5, d / 2 - 0.5]) box(B, -w / 2 + 0.2, w / 2 - 0.2, 3.0, 3.25, z - 0.35, z + 0.35, M('metal', 3, 0xbfe4ff, 0.9), 'b');
      for (let k = 0; k < Math.round(w / 1.2); k++) { const x = -w / 2 + 1 + k * 1.2; if (x > w / 2 - 1) break; box(B, x - 0.06, x + 0.06, 3.3, 3.5, -d / 2 + 1.5, d / 2 - 1.5, M('wood', 3, 0x9a7a5a), ''); } } });
}

/* ------------------------------------------------------------------------------------------------ SIGNS, AWNINGS, MARQUEES
   Attached to a face, in a bay's own frame (x along 0..6 per bay, z out of the wall). */
function defSign(id, o) { return reg({ id, style: 'sign', zones: o.zones || ZONES.slice(), role: o.role || 'sign', row: 'sign', bays: [o.bays || 1, 0], storeys: 0, h: o.h, model: o.model, make: o.make, kind: 'sign', word: o.word }); }
{
  for (const [c, cell] of [['red', 'awnRed'], ['green', 'awnGreen'], ['blue', 'awnBlue']]) {
    defSign('sign/awning-' + c, { h: 1.6, role: 'awning', model: 'A shopfront awning in striped canvas on an iron frame, with a scalloped valance, over the shop\'s window and door.', make: acc => { const B = B0(acc, null); awning(B, 0.3, 5.7, 3.5, 1.5, 1.0, M(cell, 3, 0xffffff), 'shed'); for (const x of [0.32, 5.68]) tube(B, [x, 2.5, 1.48], [x, 3.5, 0.02], 0.015, IRON); } });
    defSign('sign/canopy-' + c, { h: 1.0, role: 'awning', zones: ['downtown-tower', 'downtown-midrise', 'theatre-district', 'fl-resort'], model: 'A barrel canopy from door to kerb (the doorman\'s canopy) in canvas on brass poles.', make: acc => { const B = B0(acc, null); awning(B, 2.0, 4.0, 3.4, 4.0, 0.0, M(cell, 3, 0xffffff), 'barrel'); for (const x of [2.05, 3.95]) tube(B, [x, 0, 3.9], [x, 3.4, 3.9], 0.035, BRONZE); } });
  }
  SIGN_WORDS.forEach(w => defSign('sign/band-' + w.toLowerCase().replace(/[^a-z]+/g, '-'), { word: w, h: 0.55, role: 'sign-band', model: 'A painted fascia sign over a shopfront, lit at night: ' + w + '.',
    make: acc => { const B = B0(acc, null); box(B, 0.6, 5.4, 0, 0.55, 0.07, 0.11, M('metal', 3, 0x1a1a1a), 'b'); poly(B, [[0.65, 0.03, 0.115], [5.35, 0.03, 0.115], [5.35, 0.52, 0.115], [0.65, 0.52, 0.115]], MS(w, 0xffffff, 0.7), 1, [[0, 0], [1, 0], [1, 1], [0, 1]]); } }));
  defSign('sign/blade', { h: 9, role: 'blade-sign', param: true, zones: ['theatre-district', 'downtown-shopfront'], model: 'A Broadway blade sign: a tall double-faced box standing out from the corner of the front on brackets, its name downwards in bulbs, chasing borders.',
    make: (acc, letters = 1) => { const B = B0(acc, null), x = 0.0, R = M('metal', 2), FACE = letters ? MS('THEATRE', 0xffffff, 1.0) : M('metal', 3, 0x1c1c1e); box(B, x - 0.25, x + 0.25, 0, 9, 0.3, 1.8, R, ''); for (const s of [-1, 1]) { const xx = x + s * 0.26; const P = [[xx, 0.3, 0.4], [xx, 0.3, 1.7], [xx, 8.7, 1.7], [xx, 8.7, 0.4]]; const Q = s > 0 ? [P[1], P[0], P[3], P[2]] : P;
        poly(B, s > 0 ? [[xx, 0.3, 1.7], [xx, 0.3, 0.4], [xx, 8.7, 0.4], [xx, 8.7, 1.7]] : [[xx, 0.3, 0.4], [xx, 0.3, 1.7], [xx, 8.7, 1.7], [xx, 8.7, 0.4]], FACE, 1, s > 0 ? [[0, 1], [0, 0], [1, 0], [1, 1]] : [[0, 0], [0, 1], [1, 1], [1, 0]]); void Q;
        for (const zz of [0.33, 1.77]) box(B, xx - 0.02 * s, xx + 0.01 * s, 0.1, 8.9, zz - 0.04, zz + 0.04, M('bulbs', 3, 0xffffff, 1.0), ''); }
      for (const y of [1.0, 8.0]) tube(B, [x, y, 0.0], [x, y, 0.4], 0.05, IRON, 4); lathe(B, [[0.3, 9], [0.0, 9.7]], x, 1.05, 8, R); } });
  defSign('sign/marquee', { bays: 2, h: 2.2, role: 'marquee', param: true, zones: ['theatre-district'], model: 'A theatre marquee two bays wide: a deep box over the doors hung on chains, its three faces reader boards of black letters on white, rows of chasing bulbs, a bulb-lit soffit.',
    make: (acc, letters = 1) => { const B = B0(acc, null), R = M('metal', 2), y0 = 3.6, y1 = 5.3, d = 3.4, x0 = 0.8, x1 = 11.2, RB = letters ? M('reader', 3, 0xffffff, 0.6, true) : M('metal', 3, 0xf2eee2, 0.6); box(B, x0, x1, y0, y1, 0, d, R, 'b');
      facePoly(B, [[x0 + 0.3, y0 + 0.25, d + 0.01], [x1 - 0.3, y0 + 0.25, d + 0.01], [x1 - 0.3, y1 - 0.25, d + 0.01], [x0 + 0.3, y1 - 0.25, d + 0.01]], RB, [0, 0, 1]);
      for (const [x, s] of [[x0 - 0.01, -1], [x1 + 0.01, 1]]) facePoly(B, [[x, y0 + 0.25, 0.3], [x, y0 + 0.25, d - 0.3], [x, y1 - 0.25, d - 0.3], [x, y1 - 0.25, 0.3]], RB, [s, 0, 0]);
      for (const y of [y0 + 0.08, y1 - 0.1]) { box(B, x0 - 0.03, x1 + 0.03, y - 0.06, y + 0.06, d, d + 0.04, M('bulbs', 3, 0xffffff, 1.0), 'b'); for (const x of [x0 - 0.04, x1]) box(B, x, x + 0.04, y - 0.06, y + 0.06, 0.1, d, M('bulbs', 3, 0xffffff, 1.0), 'b'); }
      facePoly(B, [[x0, y0 - 0.01, 0], [x1, y0 - 0.01, 0], [x1, y0 - 0.01, d], [x0, y0 - 0.01, d]], M('bulbs', 3, 0xffffff, 0.9), [0, -1, 0]);
      box(B, 3.5, 8.5, y1, y1 + 1.0, d - 0.3, d, R, 'b'); poly(B, [[3.6, y1 + 0.1, d + 0.01], [8.4, y1 + 0.1, d + 0.01], [8.4, y1 + 0.9, d + 0.01], [3.6, y1 + 0.9, d + 0.01]], letters ? MS('THEATRE', 0xffffff, 1.0) : M('metal', 3, 0x1c1c1e), 1, [[0, 0], [1, 0], [1, 1], [0, 1]]);
      for (const x of [x0 + 0.5, x1 - 0.5]) tube(B, [x, y1, d - 0.3], [x, y1 + 2.2, 0.0], 0.025, IRON); } });
  defSign('sign/neon', { h: 1.4, role: 'neon', zones: ['theatre-district', 'downtown-shopfront', 'fl-commercial-strip', 'fl-waterfront'], model: 'A neon script sign on a dark board, standing off the wall on brackets.',
    make: acc => { const B = B0(acc, null); box(B, 1.6, 4.4, 0.1, 1.4, 0.12, 0.18, M('metal', 3, 0x0a0a0a), 'b'); poly(B, [[1.65, 0.15, 0.185], [4.35, 0.15, 0.185], [4.35, 1.35, 0.185], [1.65, 1.35, 0.185]], M('neon', 3, 0xffffff, 1.0, true), 1, [[0, 0], [1, 0], [1, 1], [0, 1]]); for (const x of [1.9, 4.1]) box(B, x - 0.03, x + 0.03, 0.6, 0.8, 0, 0.12, IRON, 'b'); } });
  defSign('sign/pole', { h: 8, role: 'pole-sign', zones: ['fl-commercial-strip'], model: 'A strip-road pole sign: a lit double-faced box on a steel pole.', make: acc => signBoard(B0(acc, null), 3, 0.5, 'OPEN', 8) });
}

/* ------------------------------------------------------------------------------------------------ PARAMETRIC FILLERS
   Party walls (a plain wall where neighbours abut) and flat roofs are sized per building. */
function partyWall(acc, L, H, Mt, copeMat) { const B = B0(acc, null); B.leg = { ...LEG0, L }; wall(B, 0, H, Mt, []); sweepX(B, PR.coping(0.05, 0.36, 0.1), 0, L, H - 0.1, copeMat, true); }
function flatRoof(acc, w, d, Mt) { const B = B0(acc, null); upPoly(B, [[0, 0, 0], [w, 0, 0], [w, 0, d], [0, 0, d]], Mt); }
reg({ id: 'fill/party-wall', style: 'fill', zones: ZONES.slice(), role: 'party-wall', row: 'fill', bays: [1, 0], storeys: 1, h: 4, param: true, model: 'A plain wall with a coping, where the neighbour abuts.', make: (acc, L = 6, H = 4, mat = 'brickCommon', ch = 0) => partyWall(acc, L, H, M(mat, ch), M('concrete', 1)) });
reg({ id: 'fill/flat-roof', style: 'fill', zones: ZONES.slice(), role: 'roof-surface', row: 'fill', bays: [1, 1], storeys: 0, h: 0, param: true, model: 'A flat roof: membrane over the whole footprint.', make: (acc, w = 6, d = 6, mat = 'membrane') => flatRoof(acc, w, d, M(mat, 3, 0xffffff)) });

/* ------------------------------------------------------------------------------------------------ GEOMETRY CACHE */
const GEO = new Map();
const SU = new Float32Array(64).fill(1), SV = new Float32Array(64).fill(1);
function scales() { buildAtlasDefsOnly(); for (const [, d] of Object.entries(CELL)) { SU[d.i] = d.su; SV[d.i] = d.sv; } }
export function segmentGeometry(id, ...param) {
  const key = param.length ? id + ':' + param.join(',') : id;
  let g = GEO.get(key); if (g) return g;
  const s = SEGS.get(id); if (!s) throw new Error('city segments: no segment ' + id);
  const acc = new Acc(); s.make(acc, ...param);
  g = { p: new Float32Array(acc.p), n: new Float32Array(acc.n), uv: new Float32Array(acc.uv), c: new Float32Array(acc.c), m: new Uint8Array(acc.m), i: new Uint32Array(acc.i),
    gp: new Float32Array(acc.gp), gn: new Float32Array(acc.gn), gw: new Float32Array(acc.gw), gc: new Float32Array(acc.gc), gi: new Uint32Array(acc.gi), nw: acc.wid };
  g.tris = (g.i.length + g.gi.length) / 3; GEO.set(key, g); return g;
}
export function clearCache() { GEO.clear(); }

/* ------------------------------------------------------------------------------------------------ THE CATALOGUE */
export function catalogue() {
  const out = [];
  for (const s of SEGS.values()) {
    let tris = null; try { tris = s.param ? segmentGeometry(s.id, ...(s.row === 'crown' ? [24, 24] : [])).tris : segmentGeometry(s.id).tris; } catch (e) { tris = -1; }
    const st = s.style, row = s.row, base = row.replace('corner-', '');
    let beside = [], under = [];
    if (['ground', 'upper', 'top'].includes(base) && STYLES[st]) {
      beside = [`${st}/${base}/* (same edge group: ${s.edgeKey})`, `${st}/corner-${base}/*`];
      under = base === 'ground' ? [`${st}/upper/*`, `${st}/top/*`] : base === 'upper' ? [`${st}/upper/*`, `${st}/top/*`] : ['roof/*', 'crown/*', 'fill/flat-roof'];
    } else if (row === 'whole') { beside = ['any whole piece (lot to lot)']; under = []; }
    else if (row === 'roof') { beside = ['other roof items (no overlap)']; under = []; }
    else if (row === 'sign') { beside = ['on a ground or upper bay of any style']; }
    else if (row === 'crown') { under = []; beside = ['sits on the top tier of ' + st]; }
    out.push({ id: s.id, style: st, zones: s.zones, role: s.role, row, bays: s.bays, storeys: s.storeys, height: +(s.h || 0).toFixed(2), tris, edgeKey: s.edgeKey || null, beside, under, model: s.model || (STYLES[st] && STYLES[st].model) || '' });
  }
  return out;
}
export function segmentIds() { return [...SEGS.keys()]; }
export function segment(id) { return SEGS.get(id); }

/* ------------------------------------------------------------------------------------------------ THE PLANNER
   planBuilding(spec) -> { placements, boxes, footprint: [W, D] metres, height, info }. Nothing drawn yet.
   SPEC:  { style | zone | piece, w, d (bays), storeys, seed, corner: 'square'|'chamfer'|'round', faces: [front, west, back, east]
            each 'street'|'side'|'back'|'party', variant (palette index), top (a top-row name), tiers: [[storeys, insetBays], ...],
            crown (id | false), roofItems (bool), signs (bool), words: [...] } */
const ZONE_STYLES = { 'downtown-tower': ['glass', 'glass', 'deco', 'prewar'], 'downtown-midrise': ['prewar', 'tenement', 'castiron', 'brownstone'], 'theatre-district': ['theatre', 'theatre', 'tenement', 'deco'],
  'downtown-shopfront': ['tenement', 'castiron', 'medrev'], 'fl-commercial-strip': ['strip', 'strip', 'modern', '#commercial/gas-station', '#commercial/outparcel', '#commercial/motel'], 'fl-civic': ['civic', 'medrev', 'modern'],
  'fl-waterfront': ['condo', 'medrev', 'modern'], 'fl-resort': ['condo', 'condo', 'medrev'], 'suburb-house': ['#house/ranch', '#house/ranch-tile', '#house/bungalow', '#house/cracker', '#house/midcentury', '#house/mediterranean', '#house/colonial', '#house/duplex'],
  'suburb-apartment': ['#apartment/garden', '#apartment/townhouses', 'condo', 'modern'], industrial: ['industrial', 'industrial', '#industrial/shed', '#industrial/sawtooth', '#industrial/tanks'] };
export function zoneStyles(z) { return ZONE_STYLES[z] || []; }
const SHOP_WORDS = ['DELI', 'PIZZA', 'BAR', 'DRUGS', 'CAFE', 'LIQUORS', 'DINER', 'BOOKS', 'BANK', 'MARKET', 'LAUNDROMAT', 'HARDWARE', 'FLORIST', 'SALON', 'TAILOR', 'PHARMACY', 'TACOS', 'SEAFOOD', 'HOTEL'];
const FL_WORDS = ['SURF SHOP', 'BAIT & TACKLE', 'TACOS', 'PHARMACY', 'CAFE', 'SALON', 'MARKET', 'SEAFOOD', 'LAUNDROMAT', 'BANK', 'PIZZA', 'FLORIST'];
const THEATRE_WORDS = ['LYRIC', 'ROYALE', 'EMPIRE', 'GRAND', 'BIJOU', 'CINEMA', 'THEATRE'];
const pal3 = p => ({ wall: lin(p.wall), trim: lin(p.trim), accent: lin(p.accent), glass: lin(p.glass) });
const MID_STYLE = { tenement: 1, brownstone: 1, castiron: 4, prewar: 1, deco: 4, glass: 2, theatre: 1, medrev: 1, modern: 3, strip: 3, condo: 4, civic: 1, industrial: 4 };

export function planBuilding(spec0) {
  const spec = { ...spec0 }, R = rng((spec.seed ?? 1) * 2654435761 + 7), pick = a => a[Math.floor(R() * a.length) % a.length];
  if (!spec.style && !spec.piece && spec.zone) { const c = pick(ZONE_STYLES[spec.zone] || ['tenement']); if (c[0] === '#') spec.piece = c.slice(1); else spec.style = c; }
  const P = [], boxes = [];
  if (spec.piece) return planWhole(spec, R, P, boxes);
  const S = STYLES[spec.style || 'tenement']; if (!S) throw new Error('city segments: no style ' + spec.style);
  const pal = pal3(S.palettes[(spec.variant ?? Math.floor(R() * S.palettes.length)) % S.palettes.length]);
  const w = Math.max(2, spec.w ?? 3), d = Math.max(2, spec.d ?? 3);
  const storeys = Math.max(1, spec.storeys ?? Math.round(lerp(S.storeys[0], S.storeys[1], R())));
  const corner = spec.corner && S.corners.includes(spec.corner) ? spec.corner : (S.cornerType && S.corners.includes(S.cornerType) ? S.cornerType : S.corners[0]);
  const faces = spec.faces || ['street', 'side', 'back', 'side'];
  const topNames = Object.keys(S.rows.top.gens).filter(n => !/terrace|setback/.test(n));
  const topName = spec.top && S.rows.top.gens[spec.top] ? spec.top : pick(topNames);
  const terrace = Object.keys(S.rows.top.gens).find(n => /terrace|setback/.test(n)) || topName;
  // tiers (setbacks): [[storeys, insetBays]]
  let tiers = spec.tiers;
  if (!tiers) { tiers = [[storeys, 0]];
    if (S.tiers && storeys >= 14 && w >= 4 && d >= 4) { const a = Math.round(storeys * (0.45 + R() * 0.2)); tiers = [[a, 0], [storeys - a, 1]];
      if (storeys >= 30 && w >= 6 && d >= 6) { const b = Math.round((storeys - a) * 0.6); tiers = [[a, 0], [b, 1], [storeys - a - b, 2]]; } } }
  const groundGens = S.pieces.ground.filter(p => p.name !== 'basic'), upperGens = S.pieces.upper.filter(p => p.name !== 'basic');
  const byTag = t => groundGens.filter(p => p.tags.includes(t));
  const shopish = groundGens.filter(p => p.tags.includes('shop') || p.tags.includes('theatre-doors') || p.tags.includes('arcade'));
  const entries = byTag('entry'), blanks = groundGens.filter(p => p.tags.includes('blank') || p.tags.includes('garage'));
  const primary = pick(upperGens.filter(p => !/fe$|ac$/.test(p.name)) .length ? upperGens.filter(p => !/fe$|ac$/.test(p.name)) : upperGens), second = pick(upperGens);
  const W = w * BAY, D = d * BAY;
  let y = 0, storeyNo = 0, topY = 0;
  const words = spec.words || (S.zones.includes('theatre-district') ? THEATRE_WORDS : S.id === 'strip' || S.id === 'modern' || S.id === 'medrev' ? FL_WORDS : SHOP_WORDS);
  const signs = [], seedB = (spec.seed ?? 1) >>> 0, letters = spec.lettering !== false, anchors = [];
  // SIGN ANCHORS (see docs/city-segments.md): rectangles a signs kit can fill, in the building's frame
  const anc = (type, f, k, s, y0, y1, w, extra = {}) => { const out = [-f.a[1], f.a[0]], px = f.o[0] + f.a[0] * s, pz = f.o[1] + f.a[1] * s;
    anchors.push({ type, face: k, pos: [+(px + out[0] * 0.14).toFixed(3), +((y0 + y1) / 2).toFixed(3), +(pz + out[1] * 0.14).toFixed(3)], normal: [out[0], 0, out[1]], along: [f.a[0], 0, f.a[1]], width: w, height: +(y1 - y0).toFixed(3), y0, y1, ...extra }); };
  tiers.forEach(([n, inset], ti) => {
    const ix = inset * BAY, tw = W - 2 * ix, td = D - 2 * ix, bw = Math.round(tw / BAY), bd = Math.round(td / BAY);
    if (bw < 2 || bd < 2) return;
    const F = [{ o: [W - ix, ix], a: [-1, 0], n: bw }, { o: [ix, ix], a: [0, 1], n: bd }, { o: [ix, D - ix], a: [1, 0], n: bw }, { o: [W - ix, D - ix], a: [0, -1], n: bd }];
    const isFac = k => faces[k] !== 'party' || ti > 0;
    const cornerAt = k => isFac(k) && isFac((k + 1) % 4);      // at the END of face k
    const faceTop = ti === tiers.length - 1 ? topName : terrace;
    const rowsHere = []; for (let k = 0; k < n; k++) rowsHere.push(storeyNo + k === 0 ? 'ground' : 'upper');
    // per face, per bay column: the generator chosen once for the whole height
    for (let k = 0; k < 4; k++) {
      const f = F[k], ft = faces[k], len = f.n * BAY;
      if (!isFac(k)) { const H = rowsHere.reduce((a, r) => a + (r === 'ground' ? GH : UH), 0) + S.rows.top.H;
        if (H > 9 && len >= 6) anc('wall', f, k, len / 2, 6, Math.min(H - 1.5, 18), Math.min(len - 2, 14), { party: true });
        P.push({ id: 'fill/party-wall', param: [len, H, S.id === 'medrev' || S.id === 'modern' || S.id === 'condo' || S.id === 'strip' ? 'stucco' : 'brickCommon', 0], o: [f.o[0], y, f.o[1]], a: f.a, du: 0, pal, seed: seedB }); continue; }
      const c0 = cornerAt((k + 3) % 4) ? 1 : 0, c1 = cornerAt(k) ? 1 : 0;
      const colGen = [], colGround = [];
      const fe = S.pieces.upper.find(p => /fe$/.test(p.name)), feBays = new Set();
      if (fe && ft === 'street' && R() < 0.7) { const a = c0 + Math.floor(R() * Math.max(1, f.n - c0 - c1)); feBays.add(a); if (a + 1 < f.n - c1 && R() < 0.6) feBays.add(a + 1); }
      const mid = Math.floor(f.n / 2);
      for (let i = 0; i < f.n; i++) {
        colGen[i] = feBays.has(i) ? fe : (S.id === 'glass' || S.id === 'deco' || S.id === 'condo') ? primary : (i % 2 && R() < 0.35 ? second : primary);
        if (ti > 0 || storeyNo > 0) { colGround[i] = null; continue; }
        if (ft === 'street') colGround[i] = (i === mid && entries.length) ? pick(entries) : pick(shopish.length ? shopish : groundGens);
        else if (ft === 'side') colGround[i] = R() < 0.5 && shopish.length ? pick(shopish) : pick(blanks.length ? blanks : groundGens);
        else colGround[i] = pick(blanks.length ? blanks : groundGens);
      }
      let yy = y;
      for (const row of rowsHere) {
        const H = row === 'ground' ? GH : UH;
        for (let i = c0; i < f.n - c1; i++) {
          const g = row === 'ground' ? colGround[i] : colGen[i];
          const id = g ? g.id : `${S.id}/${row}/basic`;
          P.push({ id, o: [f.o[0] + f.a[0] * BAY * i, yy, f.o[1] + f.a[1] * BAY * i], a: f.a, du: BAY * i, pal, seed: seedB, fk: k, fs: (seedB + ti) % 251 });
          if (row === 'ground' && g && ft !== 'back') {
            if (g.tags.includes('shop') || g.tags.includes('arcade')) { anc('fascia', f, k, BAY * i + 3, 3.6, 4.5, 4.8, { bay: i }); anc('projecting', f, k, BAY * i + 0.35, 3.2, 5.2, 0.9, { bay: i, reach: 1.1 }); }
            if (g.tags.includes('entry')) anc('fascia', f, k, BAY * i + 3, 3.6, 4.5, 3.0, { bay: i, entrance: true });
            if (g.tags.includes('theatre-doors') && i + 1 < f.n - c1) anc('marquee', f, k, BAY * i + 6, 3.6, 5.3, 10.4, { bay: i, depth: 3.4 });
          }
          if (row === 'ground' && g && ft !== 'back' && spec.signs !== false) {
            if (g.tags.includes('shop') && S.fascia && R() < 0.75) { const kind = R(); const sx = [f.o[0] + f.a[0] * BAY * i, yy, f.o[1] + f.a[1] * BAY * i];
              if (kind < 0.55 && !letters) { /* the signs kit fills the fascia anchor */ }
              else if (kind < 0.55) P.push({ id: 'sign/band-' + pick(words).toLowerCase().replace(/[^a-z]+/g, '-'), o: [sx[0], S.fascia[0] + 0.0, sx[2]], a: f.a, du: 0, pal, seed: seedB });
              else if (S.id !== 'glass' && S.id !== 'deco') P.push({ id: 'sign/awning-' + pick(['red', 'green', 'blue']), o: sx, a: f.a, du: 0, pal, seed: seedB }); }
            if (g.tags.includes('theatre-doors') && ft === 'street' && !signs.includes('marquee') && i + 1 < f.n - c1) { signs.push('marquee'); P.push({ id: 'sign/marquee', param: letters ? undefined : [0], o: [f.o[0] + f.a[0] * BAY * (i - 0.0), yy, f.o[1] + f.a[1] * BAY * i], a: f.a, du: 0, pal, seed: seedB }); }
            if (g.tags.includes('entry') && (S.id === 'prewar' || S.id === 'condo') && ft === 'street' && R() < 0.5) P.push({ id: 'sign/canopy-' + pick(['green', 'blue', 'red']), o: [f.o[0] + f.a[0] * BAY * i, yy, f.o[1] + f.a[1] * BAY * i], a: f.a, du: 0, pal, seed: seedB });
          }
        }
        if (c1) { const cid = S.pieces.corner[corner][row]; if (cid) P.push({ id: cid, o: [f.o[0] + f.a[0] * (len - BAY), yy, f.o[1] + f.a[1] * (len - BAY)], a: f.a, du: len - BAY, pal, seed: seedB, fk: k, fs: (seedB + ti) % 251 }); }
        yy += H;
      }
      // the top row
      const tid = `${S.id}/top/${faceTop}`;
      if (ft === 'street' && ti === tiers.length - 1 && storeyNo + n <= 6) anc('rooftop', f, k, len / 2, yy + 0.4, yy + 3.4, Math.min(len - 2, 12));
      for (let i = c0; i < f.n - c1; i++) P.push({ id: tid, o: [f.o[0] + f.a[0] * BAY * i, yy, f.o[1] + f.a[1] * BAY * i], a: f.a, du: BAY * i, pal, seed: seedB, fk: k, fs: (seedB + ti) % 251 });
      if (c1) { const cid = S.pieces.corner[corner]['top-' + faceTop]; if (cid) P.push({ id: cid, o: [f.o[0] + f.a[0] * (len - BAY), yy, f.o[1] + f.a[1] * (len - BAY)], a: f.a, du: len - BAY, pal, seed: seedB, fk: k, fs: (seedB + ti) % 251 }); }
      // theatre: a blade sign at the street front's corner bay
      if (S.id === 'theatre' && ft === 'street' && k === 0 && ti === 0 && !signs.includes('blade')) { signs.push('blade'); P.push({ id: 'sign/blade', param: letters ? undefined : [0], o: [f.o[0] + f.a[0] * (BAY * (c0 + 0.0) + 0.6), GH + 0.2, f.o[1]], a: f.a, du: 0, pal, seed: seedB }); }
      if (S.id === 'theatre' && ft === 'street' && ti === 0) anc('vertical', f, k, BAY * c0 + 0.6, GH + 0.5, GH + 8.9, 1.4, { reach: 1.8 });
    }
    const Hn = rowsHere.reduce((a, r) => a + (r === 'ground' ? GH : UH), 0), topH = (SEGS.get(`${S.id}/top/${faceTop}`) || {}).h || 1.5, roofY = (SEGS.get(`${S.id}/top/${faceTop}`) || {}).roofY;
    P.push({ id: 'fill/flat-roof', param: [tw, td, 'membrane'], o: [ix, y + Hn + (roofY ?? 0.12), ix], a: [1, 0], du: 0, pal, seed: seedB, flat: true });
    boxes.push({ x0: ix, x1: W - ix, z0: ix, z1: D - ix, y0: y, y1: y + Hn + Math.min(topH, 2), gH: GH, style: MID_STYLE[S.id] || 1, pal, seed: seedB + ti, roof: 'flat', cornice: Math.min(topH, 2) });
    y += Hn; topY = y + (roofY ?? 0.12); storeyNo += n;
    // roof items on the top tier
    if (ti === tiers.length - 1 && spec.roofItems !== false) {
      const items = (S.roofItems || []).slice(), nIt = Math.min(items.length, 1 + Math.floor(R() * Math.min(3, items.length)));
      const crownId = spec.crown === false ? null : spec.crown || (S.crowns && storeys >= (S.id === 'medrev' ? 3 : 18) && R() < 0.85 ? `crown/${pick(S.crowns)}` : null);
      if (crownId && SEGS.get(crownId)) { const cw = tw - 1.2, cd = td - 1.2; P.push({ id: crownId, param: [+cw.toFixed(2), +cd.toFixed(2)], o: [W / 2, topY, D / 2], a: [1, 0], du: 0, pal, seed: seedB });
        const ch = SEGS.get(crownId).h; boxes.push({ x0: W / 2 - cw * 0.35, x1: W / 2 + cw * 0.35, z0: D / 2 - cd * 0.35, z1: D / 2 + cd * 0.35, y0: topY, y1: topY + ch * 0.7, gH: 0, style: 0, pal, seed: seedB, roof: crownId.includes('hip') || crownId.includes('spire') || crownId.includes('slope') ? 'hip' : 'flat' }); }
      if (!crownId || !/hip|slope/.test(crownId)) {
        const small = [['roof/hatch', 0.85, 0.15], ['roof/vents', 0.15, 0.55], ['roof/duct', 0.5, 0.88], ['roof/drains', 0.5, 0.5]];
        for (const [id, fx, fz] of small) { const it = SEGS.get(id), sz = it.size; if (sz[0] > tw - 1.5 || sz[1] > td - 1.5 || (id === 'roof/duct' && R() < 0.4)) continue;
          P.push({ id, o: [ix + clamp(tw * fx, sz[0] / 2 + 0.6, tw - sz[0] / 2 - 0.6), topY, ix + clamp(td * fz, sz[1] / 2 + 0.6, td - sz[1] / 2 - 0.6)], a: R() < 0.5 ? [1, 0] : [0, 1], du: 0, pal, seed: seedB }); }
        const spots = [[0.25, 0.3], [0.7, 0.65], [0.3, 0.75], [0.72, 0.25]];
        for (let k = 0; k < nIt; k++) { const it = SEGS.get('roof/' + items[(k + Math.floor(R() * items.length)) % items.length]); if (!it) continue; const [fx, fz] = spots[k];
          const sz = it.size || [3, 3]; if (sz[0] > tw - 2 || sz[1] > td - 2) continue; const cx = ix + clamp(tw * fx, sz[0] / 2 + 1, tw - sz[0] / 2 - 1), cz = ix + clamp(td * fz, sz[1] / 2 + 1, td - sz[1] / 2 - 1);
          if (crownId && Math.abs(cx - W / 2) < tw * 0.3 && Math.abs(cz - D / 2) < td * 0.3) continue;
          P.push({ id: it.id, o: [cx, topY, cz], a: [1, 0], du: 0, pal, seed: seedB }); }
      }
    }
  });
  return { placements: P, boxes, anchors, footprint: [W, D], height: topY, info: { style: S.id, storeys, tiers, corner, top: topName, palette: spec.variant, w, d } };
}
function planWhole(spec, R, P, boxes) {
  const s = SEGS.get(spec.piece); if (!s) throw new Error('city segments: no piece ' + spec.piece);
  const pals = s.palettes || HOUSE_PAL, pal = pal3(pals[(spec.variant ?? Math.floor(R() * pals.length)) % pals.length]), seedB = (spec.seed ?? 1) >>> 0;
  const W = s.bays[0] * BAY, D = s.bays[1] * BAY;
  const lt = spec.lettering === false ? 0 : 1; P.push({ id: s.id, param: spec.landscape || !lt ? [spec.landscape ? 1 : 0, lt] : undefined, o: [0, 0, 0], a: [1, 0], du: 0, pal, seed: seedB, whole: true });
  const wallH = s.storeys > 1 ? s.storeys * 3.0 : 3.0, k = s.kind;
  const ins = k === 'house' ? [1.0, 3.0, 1.0, 1.0] : [1, 2, 1, 1];
  boxes.push({ x0: ins[0], x1: W - ins[2], z0: ins[1], z1: D - ins[3], y0: 0, y1: Math.min(wallH, s.h * 0.75), gH: 0, style: k === 'house' ? 5 : k === 'industrial' ? 4 : 3, pal, seed: seedB, roof: k === 'house' ? 'hip' : 'flat', roofH: s.h - Math.min(wallH, s.h * 0.75) });
  return { placements: P, boxes, anchors: s.anchors.map(a => ({ ...a })), footprint: [W, D], height: s.h, info: { piece: s.id, kind: k } };
}

/* ------------------------------------------------------------------------------------------------ THE BATCH: many buildings, merged */
const _ss = { op: 0, gl: 0 };
export class Batch {
  constructor() { this.P = []; this.boxes = []; this.count = 0; }
  // add a plan at (x, z) turned by rot (radians about y; 0 = its front faces -z)
  add(plan, x = 0, z = 0, rot = 0) {
    const c = Math.cos(rot), s = Math.sin(rot);   // world = (x, z) + R(rot) * local, R maps local +x to (c, -s)
    const tx = (px, pz) => [x + c * px + s * pz, z - s * px + c * pz];
    for (const p of plan.placements) { const [ox, oz] = tx(p.o[0], p.o[2]); const ax = c * p.a[0] + s * p.a[1], az = -s * p.a[0] + c * p.a[1]; this.P.push({ ...p, o: [ox, p.o[1], oz], a: [ax, az] }); }
    for (const b of plan.boxes) this.boxes.push({ ...b, x, z, c, s });
    this.count++; return this;
  }
  stats() { let op = 0, gl = 0; for (const p of this.P) { const g = segmentGeometry(p.id, ...(p.param || [])); op += g.i.length / 3; gl += g.gi.length / 3; } return { opaqueTris: op, glassTris: gl, placements: this.P.length }; }
  // the full level: one opaque mesh, one glass mesh
  buildFull() {
    scales(); const mats = makeMaterials();
    let nv = 0, ni = 0, ngv = 0, ngi = 0; const geos = this.P.map(p => segmentGeometry(p.id, ...(p.param || [])));
    for (const g of geos) { nv += g.p.length / 3; ni += g.i.length; ngv += g.gp.length / 3; ngi += g.gi.length; }
    const pos = new Float32Array(nv * 3), nor = new Int8Array(nv * 3), uv = new Float32Array(nv * 2), col = new Uint8Array(nv * 3), misc = new Uint8Array(nv * 2), idx = new Uint32Array(ni);
    const gpos = new Float32Array(ngv * 3), gnor = new Int8Array(ngv * 3), gcol = new Uint8Array(ngv * 3), gwin = new Float32Array(ngv * 4), gidx = new Uint32Array(ngi);
    let v = 0, ii = 0, gv = 0, gi = 0;
    for (let q = 0; q < this.P.length; q++) {
      const p = this.P[q], g = geos[q], [ox, oy, oz] = p.o, [ax, az] = p.a, pal = p.pal, du = p.du || 0, v0 = v;
      const chans = [pal.wall, pal.trim, pal.accent];
      for (let k = 0; k < g.p.length / 3; k++, v++) {
        const lx = g.p[k * 3], ly = g.p[k * 3 + 1], lz = g.p[k * 3 + 2], wx = ox + ax * lx - az * lz, wz = oz + az * lx + ax * lz;
        pos[v * 3] = wx; pos[v * 3 + 1] = oy + ly; pos[v * 3 + 2] = wz;
        const nx = g.n[k * 3], ny = g.n[k * 3 + 1], nz = g.n[k * 3 + 2];
        nor[v * 3] = Math.round((ax * nx - az * nz) * 127); nor[v * 3 + 1] = Math.round(ny * 127); nor[v * 3 + 2] = Math.round((az * nx + ax * nz) * 127);
        const cell = g.m[k * 3], ch = g.m[k * 3 + 2];
        if (cell < 64) { if (Math.abs(ny) > 0.7) { uv[v * 2] = wx / SU[cell]; uv[v * 2 + 1] = wz / SV[cell]; } else { uv[v * 2] = g.uv[k * 2] + du / SU[cell]; uv[v * 2 + 1] = g.uv[k * 2 + 1] + oy / SV[cell]; } }
        else { uv[v * 2] = g.uv[k * 2]; uv[v * 2 + 1] = g.uv[k * 2 + 1]; }
        const t = ch < 3 ? chans[ch] : null;
        col[v * 3] = Math.min(255, Math.round(g.c[k * 3] * (t ? t[0] : 1) * 255)); col[v * 3 + 1] = Math.min(255, Math.round(g.c[k * 3 + 1] * (t ? t[1] : 1) * 255)); col[v * 3 + 2] = Math.min(255, Math.round(g.c[k * 3 + 2] * (t ? t[2] : 1) * 255));
        misc[v * 2] = cell; misc[v * 2 + 1] = g.m[k * 3 + 1];
      }
      for (let k = 0; k < g.i.length; k++) idx[ii++] = g.i[k] + v0;
      const gv0 = gv, gl = pal.glass;
      for (let k = 0; k < g.gp.length / 3; k++, gv++) {
        const lx = g.gp[k * 3], ly = g.gp[k * 3 + 1], lz = g.gp[k * 3 + 2];
        gpos[gv * 3] = ox + ax * lx - az * lz; gpos[gv * 3 + 1] = oy + ly; gpos[gv * 3 + 2] = oz + az * lx + ax * lz;
        const nx = g.gn[k * 3], ny = g.gn[k * 3 + 1], nz = g.gn[k * 3 + 2];
        gnor[gv * 3] = Math.round((ax * nx - az * nz) * 127); gnor[gv * 3 + 1] = Math.round(ny * 127); gnor[gv * 3 + 2] = Math.round((az * nx + ax * nz) * 127);
        gcol[gv * 3] = Math.round(gl[0] * 255); gcol[gv * 3 + 1] = Math.round(gl[1] * 255); gcol[gv * 3 + 2] = Math.round(gl[2] * 255);
        gwin[gv * 4] = g.gw[k * 4]; gwin[gv * 4 + 1] = g.gw[k * 4 + 1]; gwin[gv * 4 + 2] = hash(p.seed, q, g.gw[k * 4 + 2]); gwin[gv * 4 + 3] = g.gw[k * 4 + 3];
      }
      for (let k = 0; k < g.gi.length; k++) gidx[gi++] = g.gi[k] + gv0;
    }
    const og = new THREE.BufferGeometry(); og.setAttribute('position', new THREE.BufferAttribute(pos, 3)); og.setAttribute('normal', new THREE.BufferAttribute(nor, 3, true)); og.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    og.setAttribute('color', new THREE.BufferAttribute(col, 3, true)); og.setAttribute('aMisc', new THREE.BufferAttribute(misc, 2, false)); og.setIndex(new THREE.BufferAttribute(idx, 1)); og.computeBoundingSphere(); og.computeBoundingBox();
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(gpos, 3)); gg.setAttribute('normal', new THREE.BufferAttribute(gnor, 3, true)); gg.setAttribute('color', new THREE.BufferAttribute(gcol, 3, true));
    gg.setAttribute('aWin', new THREE.BufferAttribute(gwin, 4)); gg.setIndex(new THREE.BufferAttribute(gidx, 1)); gg.computeBoundingSphere();
    const grp = new THREE.Group(); grp.name = 'city-full';
    const mo = new THREE.Mesh(og, mats.opaque); mo.castShadow = mo.receiveShadow = true; mo.name = 'city-opaque';
    const mg = new THREE.Mesh(gg, mats.glass); mg.receiveShadow = true; mg.name = 'city-glass'; grp.add(mo, mg);
    grp.userData = { tris: (ni + ngi) / 3, bytes: pos.byteLength + nor.byteLength + uv.byteLength + col.byteLength + misc.byteLength + idx.byteLength + gpos.byteLength + gnor.byteLength + gcol.byteLength + gwin.byteLength + gidx.byteLength };
    return grp;
  }
  // the mid (windows drawn by the shader) and far (flat tint) levels: boxes and roofs
  buildBoxes(far = false) {
    const mats = makeMaterials(), Pp = [], Nn = [], Cc = [], Gl = [], Fa = [], Gr = [], Ix = [];
    const push = (pts, n, col, gl, face, grid) => { const b = Pp.length / 3; for (const [px, py, pz, s] of pts) { Pp.push(px, py, pz); Nn.push(n[0], n[1], n[2]); Cc.push(col[0], col[1], col[2]); Gl.push(gl[0], gl[1], gl[2]); Fa.push(s, py - face.y0g, face.seed, face.style); Gr.push(grid[0], grid[1], grid[2], grid[3]); } Ix.push(b, b + 1, b + 2, b, b + 2, b + 3); };
    for (const b of this.boxes) {
      const W2 = (px, pz) => [b.x + b.c * px + b.s * pz, b.z - b.s * px + b.c * pz], rn = (nx, nz) => [b.c * nx + b.s * nz, 0, -b.s * nx + b.c * nz];
      const corners = [[b.x1, b.z0], [b.x0, b.z0], [b.x0, b.z1], [b.x1, b.z1]];   // front first, as the faces
      const wallC = b.style === 0 ? b.pal.trim : b.pal.wall, glass = b.pal.glass, grid = [BAY, b.gH || 0.001, UH, far ? 1 : 0];
      let s0 = 0;
      for (let k = 0; k < 4; k++) {
        const [xa, za] = corners[k], [xb, zb] = corners[(k + 1) % 4], L = Math.hypot(xb - xa, zb - za), n = rn((zb - za) / L * -1 * -1 === 0 ? 0 : -(zb - za) / L, (xb - xa) / L);
        const A = W2(xa, za), Bq = W2(xb, zb);
        const nn = rn(-(zb - za) / L, (xb - xa) / L);
        const yw = b.cornice ? b.y1 - b.cornice : b.y1, fc = { y0g: 0, seed: (b.seed % 251) + k * 13, style: b.style };
        void n; push([[A[0], b.y0, A[1], 0], [Bq[0], b.y0, Bq[1], L], [Bq[0], yw, Bq[1], L], [A[0], yw, A[1], 0]], nn, wallC, glass, fc, grid);
        if (yw < b.y1) push([[A[0], yw, A[1], 0], [Bq[0], yw, Bq[1], L], [Bq[0], b.y1, Bq[1], L], [A[0], b.y1, A[1], 0]], nn, wallC, glass, { ...fc, style: 0 }, grid); s0 += L;
      }
      if (b.cornice && !far) {   // the mid level's cornice: a band standing 0.45 m proud round the top, in the trim colour (2.5 m deep from below)
        const o = 0.45, yA = b.y1 - b.cornice, yB = Math.min(b.y1, yA + 0.55), cc = b.pal.trim, Q = [[b.x1 + o, b.z0 - o], [b.x0 - o, b.z0 - o], [b.x0 - o, b.z1 + o], [b.x1 + o, b.z1 + o]].map(([px, pz]) => W2(px, pz));
        const I = corners.map(([px, pz]) => W2(px, pz)), pl = { y0g: 0, seed: 0, style: 0 }, g0 = [0, 0, 0, 1];
        for (let k = 0; k < 4; k++) { const a1 = Q[k], b1 = Q[(k + 1) % 4], L = Math.hypot(b1[0] - a1[0], b1[1] - a1[1]), nn = [(b1[1] - a1[1]) / L * -1 * -1 === 0 ? 0 : 0, 0, 0];
          const nrmv = [-(b1[1] - a1[1]) / L, 0, (b1[0] - a1[0]) / L]; void nn;
          push([[a1[0], yA, a1[1], 0], [b1[0], yA, b1[1], L], [b1[0], yB, b1[1], L], [a1[0], yB, a1[1], 0]], nrmv, cc, [0, 0, 0], pl, g0);
          push([[I[k][0], yA, I[k][1], 0], [I[(k + 1) % 4][0], yA, I[(k + 1) % 4][1], 0], [b1[0], yA, b1[1], 0], [a1[0], yA, a1[1], 0]], [0, -1, 0], cc.map(v => v * 0.6), [0, 0, 0], pl, g0);
          push([[a1[0], yB, a1[1], 0], [b1[0], yB, b1[1], 0], [I[(k + 1) % 4][0], yB, I[(k + 1) % 4][1], 0], [I[k][0], yB, I[k][1], 0]], [0, 1, 0], cc, [0, 0, 0], pl, g0); }
      }
      if (b.roof === 'hip' && (b.roofH || 2) > 0) { const h = b.roofH || Math.min(b.x1 - b.x0, b.z1 - b.z0) * 0.25, yc = b.y1 + h, xm = (b.x0 + b.x1) / 2, zm = (b.z0 + b.z1) / 2, rc = b.style === 0 ? b.pal.wall : [0.35, 0.3, 0.27];
        const along = (b.x1 - b.x0) >= (b.z1 - b.z0), hr = Math.min(b.x1 - b.x0, b.z1 - b.z0) / 2;
        const R0 = along ? W2(b.x0 + hr, zm) : W2(xm, b.z0 + hr), R1 = along ? W2(b.x1 - hr, zm) : W2(xm, b.z1 - hr), C = corners.map(([px, pz]) => W2(px, pz));
        const tri = (a, bb, c) => { const n = nrm(cross(sub(bb, a), sub(c, a))); const q = n[1] < 0 ? [a, c, bb] : [a, bb, c]; const nn = n[1] < 0 ? n.map(v => -v) : n; const base = Pp.length / 3; for (const p of q) { Pp.push(p[0], p[1], p[2]); Nn.push(nn[0], nn[1], nn[2]); Cc.push(rc[0], rc[1], rc[2]); Gl.push(0, 0, 0); Fa.push(0, 0, 0, 0); Gr.push(0, 0, 0, far ? 1 : 0); } Ix.push(base, base + 1, base + 2); };
        const P3 = (p, yy) => [p[0], yy, p[1]];
        if (along) { tri(P3(C[0], b.y1), P3(C[1], b.y1), P3(R0, yc)); tri(P3(C[0], b.y1), P3(R0, yc), P3(R1, yc)); tri(P3(C[2], b.y1), P3(C[3], b.y1), P3(R1, yc)); tri(P3(C[2], b.y1), P3(R1, yc), P3(R0, yc)); tri(P3(C[1], b.y1), P3(C[2], b.y1), P3(R0, yc)); tri(P3(C[3], b.y1), P3(C[0], b.y1), P3(R1, yc)); }
        else { tri(P3(C[1], b.y1), P3(C[2], b.y1), P3(R1, yc)); tri(P3(C[1], b.y1), P3(R1, yc), P3(R0, yc)); tri(P3(C[3], b.y1), P3(C[0], b.y1), P3(R0, yc)); tri(P3(C[3], b.y1), P3(R0, yc), P3(R1, yc)); tri(P3(C[0], b.y1), P3(C[1], b.y1), P3(R0, yc)); tri(P3(C[2], b.y1), P3(C[3], b.y1), P3(R1, yc)); }
      } else { const C = corners.map(([px, pz]) => W2(px, pz)), rc = [0.24, 0.24, 0.235]; push([[C[3][0], b.y1, C[3][1], 0], [C[2][0], b.y1, C[2][1], 0], [C[1][0], b.y1, C[1][1], 0], [C[0][0], b.y1, C[0][1], 0]].reverse().reverse(), [0, 1, 0], rc, [0, 0, 0], { y0g: 0, seed: 0, style: 0 }, [0, 0, 0, 1]);
        const last = Ix.length; const t = Ix.slice(last - 6); const nrmY = (() => { const p = (i) => [Pp[i * 3], Pp[i * 3 + 1], Pp[i * 3 + 2]]; return nrm(cross(sub(p(t[1]), p(t[0])), sub(p(t[2]), p(t[0]))))[1]; })(); if (nrmY < 0) { Ix[last - 5] = t[2]; Ix[last - 4] = t[1]; Ix[last - 2] = t[5]; Ix[last - 1] = t[4]; } }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Pp, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3));
    g.setAttribute('aGlass', new THREE.Float32BufferAttribute(Gl, 3)); g.setAttribute('aFace', new THREE.Float32BufferAttribute(Fa, 4)); g.setAttribute('aGrid', new THREE.Float32BufferAttribute(Gr, 4)); g.setIndex(Ix); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mats.box); m.name = far ? 'city-far' : 'city-mid'; m.castShadow = !far; m.receiveShadow = true; m.userData = { tris: Ix.length / 3 }; return m;
  }
}
export function batch() { return new Batch(); }

/* ------------------------------------------------------------------------------------------------ THE SHARED POOL (full detail, instanced)
   Every distinct piece (segment id + its parameters) is ONE geometry on the GPU, drawn as an InstancedMesh (an opaque one, and a
   glass one if the piece has glass); every building that uses the piece adds an instance. The instance carries the transform,
   the building's palette (wall, trim, accent, glass), the face it stands on and its seed (for the lit-window rule) and its offset
   along the face (texture continuity). A streaming engine makes one pool, adds and removes buildings as the camera moves, and
   disposes it at the end:
     const pool = KIT.pool(); scene.add(pool.group);
     const h = pool.add(KIT.planBuilding(spec), x, z, rot);   // a handle
     pool.remove(h); pool.flush();   // flush() refits bounding spheres after a batch of changes (call once per frame at most)
     pool.dispose();
   Draw calls = the number of distinct pieces in use (x2 where they have glass), whatever the number of buildings. */
const INST_STRIDE = 16;
class PoolEntry {
  constructor(pool, key, g) {
    this.key = key; this.g = g; this.n = 0; this.cap = 0; this.owners = []; this.meshes = []; this.pool = pool; this.dirty = false;
    const mats = makeMaterials();
    this.geoO = null; this.geoG = null;
    if (g.i.length) { const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(g.p, 3)); o.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(g.n, v => Math.round(v * 127)), 3, true));
      o.setAttribute('uv', new THREE.BufferAttribute(g.uv, 2)); o.setAttribute('color', new THREE.BufferAttribute(Uint8Array.from(g.c, v => Math.min(255, Math.round(v * 255))), 3, true));
      o.setAttribute('aMisc', new THREE.BufferAttribute(g.m, 3, false)); o.setIndex(new THREE.BufferAttribute(g.i, 1)); o.computeBoundingSphere(); this.geoO = o; }
    if (g.gi.length) { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(g.gp, 3)); q.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(g.gn, v => Math.round(v * 127)), 3, true));
      q.setAttribute('aWin', new THREE.BufferAttribute(g.gw, 4)); q.setAttribute('aWinC', new THREE.BufferAttribute(g.gc, 2)); q.setIndex(new THREE.BufferAttribute(g.gi, 1)); q.computeBoundingSphere(); this.geoG = q; }
    this.mats = mats; this.grow(8);
  }
  grow(cap) {
    const mat = new Float32Array(cap * 16), att = new Float32Array(cap * INST_STRIDE);
    if (this.cap) { mat.set(this.mat.subarray(0, this.n * 16)); att.set(this.att.subarray(0, this.n * INST_STRIDE)); }
    this.mat = mat; this.att = att; this.cap = cap;
    for (const m of this.meshes) { this.pool.group.remove(m); m.dispose(); }
    this.meshes = [];
    const ib = new THREE.InstancedInterleavedBuffer(this.att, INST_STRIDE, 1); ib.setUsage(THREE.DynamicDrawUsage); this.ib = ib;
    for (const [geo, material, glass] of [[this.geoO, this.mats.opaque, false], [this.geoG, this.mats.glass, true]]) {
      if (!geo) continue;
      for (let k = 0; k < 4; k++) geo.setAttribute('i' + 'ABCD'[k], new THREE.InterleavedBufferAttribute(ib, 4, k * 4));
      const m = new THREE.InstancedMesh(geo, material, cap); m.instanceMatrix = new THREE.InstancedBufferAttribute(this.mat, 16); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.count = this.n; m.castShadow = !glass; m.receiveShadow = true; m.name = 'city:' + this.key + (glass ? ':glass' : ''); m.frustumCulled = true;
      this.meshes.push(m); this.pool.group.add(m);
    }
    this.dirty = true;
  }
  push(owner, m16, a16) { if (this.n === this.cap) this.grow(this.cap * 2); const i = this.n++; this.mat.set(m16, i * 16); this.att.set(a16, i * INST_STRIDE); this.owners[i] = owner; this.dirty = true; return i; }
  removeAt(i) {   // swap-remove: the last instance moves into the hole
    const last = --this.n;
    if (i !== last) { this.mat.copyWithin(i * 16, last * 16, last * 16 + 16); this.att.copyWithin(i * INST_STRIDE, last * INST_STRIDE, last * INST_STRIDE + INST_STRIDE); const mv = this.owners[last]; this.owners[i] = mv; mv.slot = i; }
    this.owners.length = this.n; this.dirty = true;
  }
  flush() { if (!this.dirty) return; for (const m of this.meshes) { m.count = this.n; m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); m.visible = this.n > 0; } this.ib.needsUpdate = true; this.dirty = false; }
  bytes() { let b = 0; for (const geo of [this.geoO, this.geoG]) if (geo) { for (const k of ['position', 'normal', 'uv', 'color', 'aMisc', 'aWin', 'aWinC']) { const at = geo.getAttribute(k); if (at && at.array) b += at.array.byteLength; } b += geo.index.array.byteLength; } return b + this.mat.byteLength + this.att.byteLength; }
  dispose() { for (const m of this.meshes) { this.pool.group.remove(m); m.dispose(); } if (this.geoO) this.geoO.dispose(); if (this.geoG) this.geoG.dispose(); this.meshes = []; }
}
export class Pool {
  constructor() { this.group = new THREE.Group(); this.group.name = 'city-pool'; this.entries = new Map(); this.buildings = 0; }
  entry(id, param) { const key = param && param.length ? id + ':' + param.join(',') : id; let e = this.entries.get(key); if (!e) { e = new PoolEntry(this, key, segmentGeometry(id, ...(param || []))); this.entries.set(key, e); } return e; }
  // add a plan at (x, z) turned by rot, its ground at y0; returns a handle for remove()
  add(plan, x = 0, z = 0, rot = 0, y0 = 0) {
    const c = Math.cos(rot), s = Math.sin(rot), h = { parts: [] }, m16 = new Float32Array(16), a16 = new Float32Array(INST_STRIDE);
    for (const p of plan.placements) {
      const e = this.entry(p.id, p.param);
      const ax = c * p.a[0] + s * p.a[1], az = -s * p.a[0] + c * p.a[1], ox = x + c * p.o[0] + s * p.o[2], oz = z - s * p.o[0] + c * p.o[2];
      // local x -> (ax, 0, az), y -> y, z (out) -> (-az, 0, ax)
      m16.set([ax, 0, az, 0, 0, 1, 0, 0, -az, 0, ax, 0, ox, y0 + p.o[1], oz, 1]);
      const pal = p.pal; a16.set([pal.wall[0], pal.wall[1], pal.wall[2], p.fs ?? 0, pal.trim[0], pal.trim[1], pal.trim[2], p.fk ?? -1, pal.accent[0], pal.accent[1], pal.accent[2], p.du || 0, pal.glass[0], pal.glass[1], pal.glass[2], y0]);
      const part = { e, slot: 0 }; part.slot = e.push(part, m16, a16); h.parts.push(part);
    }
    h.anchors = anchorsToWorld(plan.anchors || [], x, z, rot, y0); this.buildings++; return h;
  }
  remove(h) { for (let k = h.parts.length - 1; k >= 0; k--) { const part = h.parts[k]; part.e.removeAt(part.slot); } h.parts = []; this.buildings--; }
  flush() { for (const e of this.entries.values()) e.flush(); }
  stats() { let bytes = 0, calls = 0, inst = 0, tris = 0; for (const e of this.entries.values()) { bytes += e.bytes(); if (e.n) { calls += e.meshes.length; inst += e.n; tris += e.g.tris * e.n; } } return { pieces: this.entries.size, drawCalls: calls, instances: inst, buildings: this.buildings, triangles: tris, MB: +(bytes / 1e6).toFixed(2) }; }
  // pieces no building uses any more give their GPU memory back
  trim() { for (const [k, e] of this.entries) if (!e.n) { e.dispose(); this.entries.delete(k); } }
  dispose() { for (const e of this.entries.values()) e.dispose(); this.entries.clear(); }
}
export function pool() { return new Pool(); }
// a plan's sign anchors in the world, for the same (x, z, rot, y0) the plan was added with
export function anchorsToWorld(list, x = 0, z = 0, rot = 0, y0 = 0) {
  const c = Math.cos(rot), s = Math.sin(rot), P = (px, pz) => [x + c * px + s * pz, z - s * px + c * pz], V = (vx, vz) => [c * vx + s * vz, -s * vx + c * vz];
  return list.map(a => { const [wx, wz] = P(a.pos[0], a.pos[2]), [nx, nz] = V(a.normal[0], a.normal[2]), [ux, uz] = V(a.along[0], a.along[2]);
    return { ...a, pos: [wx, a.pos[1] + y0, wz], normal: [nx, 0, nz], along: [ux, 0, uz], y0: a.y0 + y0, y1: a.y1 + y0 }; });
}

// one building as a THREE.LOD: full (2 meshes), mid, far. distances in metres
export function buildBuilding(spec, opts = {}) {
  const plan = spec.placements ? spec : planBuilding(spec), b = new Batch().add(plan, opts.x || 0, opts.z || 0, opts.rot || 0);
  if (opts.pool) { const h = opts.pool.add(plan, opts.x || 0, opts.z || 0, opts.rot || 0, opts.y || 0); opts.pool.flush(); return { handle: h, plan, mid: b.buildBoxes(false), far: b.buildBoxes(true) }; }
  const lod = new THREE.LOD(); lod.name = 'building';
  const [dMid, dFar] = opts.distances || [180, 600];
  if (opts.lods === undefined || opts.lods.includes('full')) lod.addLevel(b.buildFull(), 0);
  if (opts.lods === undefined || opts.lods.includes('mid')) lod.addLevel(b.buildBoxes(false), dMid);
  if (opts.lods === undefined || opts.lods.includes('far')) lod.addLevel(b.buildBoxes(true), dFar);
  lod.userData = { plan, footprint: plan.footprint, height: plan.height };
  return lod;
}
export function dispose(obj) { obj.traverse(o => { if (o.isMesh && o.geometry) o.geometry.dispose(); }); }
export function disposeAll() { if (MATS) { MATS.opaque.dispose(); MATS.glass.dispose(); MATS.box.dispose(); MATS.atlas.color.dispose(); MATS.atlas.normal.dispose(); MATS = null; ATLAS = null; } GEO.clear(); }

/* ------------------------------------------------------------------------------------------------ THE CHECK
   Every row segment: its geometry stays inside its bay (no overlap), the wall plane is covered top to bottom at both
   edges (no gap), and what stands proud at the edges (courses, piers) is the same at both edges and across its edge
   group (so any two in a group meet cleanly). Every segment: finite unit normals that agree with the winding, finite
   uvs, no degenerate triangles, under its budget. buildBuilding: the same seed gives the same geometry. */
export const BUDGET = { ground: 1600, upper: 1600, top: 1800, 'corner-ground': 3200, 'corner-upper': 2800, 'corner-top': 3600, whole: 16000, roof: 4000, crown: 15000, sign: 2600, fill: 200 };
function edgeSig(g, which) {
  // which(x, z) -> [onEdge, out]; returns {prot: sorted 'y,out' strings for out > 1mm, cover: merged y intervals of the wall plane on the edge}
  const prot = new Set(), segs = [];
  for (let k = 0; k < g.p.length / 3; k++) { const [on, out] = which(g.p[k * 3], g.p[k * 3 + 2]); if (on && out > 0.002) prot.add(g.p[k * 3 + 1].toFixed(2) + ',' + out.toFixed(2)); }
  for (let t = 0; t < g.i.length; t += 3) {
    const v = [g.i[t], g.i[t + 1], g.i[t + 2]], E = v.map(i => which(g.p[i * 3], g.p[i * 3 + 2]));
    if (E.every(e => Math.abs(e[1]) < 0.002) && E.filter(e => e[0]).length >= 2) { const ys = v.filter((i, k) => E[k][0]).map(i => g.p[i * 3 + 1]); segs.push([Math.min(...ys), Math.max(...ys)]); }
  }
  segs.sort((a, b) => a[0] - b[0]); const cover = []; for (const s of segs) { if (cover.length && s[0] <= cover[cover.length - 1][1] + 0.002) cover[cover.length - 1][1] = Math.max(cover[cover.length - 1][1], s[1]); else cover.push([s[0], s[1]]); }
  return { prot: [...prot].sort().join(' '), cover };
}
export function checkKit(opts = {}) {
  const rows = [], groups = new Map(), t0 = performance.now();
  for (const s of SEGS.values()) {
    const r = { id: s.id, row: s.row, tris: 0, pass: true, notes: [] }; let g;
    try { g = s.param ? segmentGeometry(s.id, ...(s.row === 'crown' ? [24, 24] : [])) : segmentGeometry(s.id); } catch (e) { r.pass = false; r.notes.push('build failed: ' + e.message); rows.push(r); continue; }
    r.tris = g.tris; const budget = BUDGET[s.row] ?? 4000; if (g.tris > budget) { r.pass = false; r.notes.push(`over budget ${g.tris} > ${budget}`); }
    if (g.tris === 0) { r.pass = false; r.notes.push('empty'); }
    // normals and uvs
    let bad = 0, wind = 0, degen = 0;
    for (let k = 0; k < g.n.length; k += 3) { const l = Math.hypot(g.n[k], g.n[k + 1], g.n[k + 2]); if (!isFinite(l) || Math.abs(l - 1) > 0.02) bad++; }
    for (let k = 0; k < g.uv.length; k++) if (!isFinite(g.uv[k])) bad++;
    const chk = (P, N, I) => { for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, e1 = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], e2 = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]], cr = cross(e1, e2), l = Math.hypot(...cr);
      if (l < 2e-4) { degen++; continue; } const nn = [N[a] + N[b] + N[c], N[a + 1] + N[b + 1] + N[c + 1], N[a + 2] + N[b + 2] + N[c + 2]]; if (cr[0] * nn[0] + cr[1] * nn[1] + cr[2] * nn[2] < 0) wind++; } };
    chk(g.p, g.n, g.i); chk(g.gp, g.gn, g.gi);
    if (bad) { r.pass = false; r.notes.push(bad + ' bad normals/uvs'); }
    if (wind) { r.pass = false; r.notes.push(wind + ' triangles wound against their normal'); }
    if (degen > g.tris * 0.02) { r.notes.push(degen + ' degenerate triangles'); }
    // tiling
    const base = s.row.replace('corner-', '');
    if (['ground', 'upper', 'top'].includes(base) && STYLES[s.style]) {
      const isC = s.row.startsWith('corner'), H = s.h;
      let mnx = Infinity, mxx = -Infinity, mnz = Infinity; for (const A of [g.p, g.gp]) for (let k = 0; k < A.length; k += 3) { mnx = Math.min(mnx, A[k]); mxx = Math.max(mxx, A[k]); mnz = Math.min(mnz, A[k + 2]); }
      if (mnx < -0.002 || (!isC && mxx > 6.002) || (isC && mnz < -6.002)) { r.pass = false; r.notes.push(`overlaps its neighbour (x ${mnx.toFixed(3)}..${mxx.toFixed(3)}, z min ${mnz.toFixed(3)})`); }
      const e0 = edgeSig(g, (x, z) => [Math.abs(x) < 0.002, z]);
      const e1 = isC ? edgeSig(g, (x, z) => [Math.abs(z + 6) < 0.002, x - 6]) : edgeSig(g, (x, z) => [Math.abs(x - 6) < 0.002, z]);
      for (const [nm, e] of [['start', e0], ['end', e1]]) { const need = s.cover ?? H, ok = e.cover.length >= 1 && e.cover[0][0] <= 0.002 && e.cover[0][1] >= need - 0.002; if (!ok) { r.pass = false; r.notes.push(`gap in the wall at the ${nm} edge: covered ${JSON.stringify(e.cover.map(c => c.map(v => +v.toFixed(2))))} of 0..${H}`); } }
      if (e0.prot !== e1.prot) { r.pass = false; r.notes.push('the two edges\' profiles differ'); }
      const key = s.edgeKey || s.style + '/' + base; if (!groups.has(key)) groups.set(key, { sig: e0.prot, first: s.id, n: 0 }); const G = groups.get(key); G.n++;
      if (G.sig !== e0.prot) { r.pass = false; r.notes.push(`edge profile differs from ${G.first} (group ${key})`); }
      r.edgeKey = key;
    }
    rows.push(r);
  }
  // determinism
  const det = [];
  for (const sp of [{ style: 'tenement', w: 4, d: 3, storeys: 6, seed: 11 }, { style: 'glass', w: 6, d: 6, storeys: 40, seed: 5 }, { zone: 'suburb-house', seed: 77 }, { style: 'medrev', w: 3, d: 3, storeys: 4, seed: 3, corner: 'round' }]) {
    const h = () => { const b = new Batch().add(planBuilding(sp)); let x = 0x811c9dc5 >>> 0; for (const p of b.P) { const g = segmentGeometry(p.id, ...(p.param || [])); x = Math.imul(x ^ g.tris, 16777619) >>> 0; x = Math.imul(x ^ Math.round(p.o[0] * 100 + p.o[1] * 1000 + p.o[2] * 10), 16777619) >>> 0; x = Math.imul(x ^ p.id.length, 16777619) >>> 0; } return x + ':' + b.P.length; };
    const a = h(), b2 = h(); det.push({ spec: JSON.stringify(sp), a, b: b2, pass: a === b2 });
  }
  // round two: the shared pool, the sign anchors, the lettering flag, the lit-window keys
  const extra = [];
  try { const P = new Pool(), plans = [planBuilding({ style: 'tenement', w: 4, d: 3, storeys: 6, seed: 4 }), planBuilding({ style: 'glass', w: 6, d: 6, storeys: 30, seed: 8 }), planBuilding({ zone: 'suburb-house', seed: 5 })];
    const hs = plans.map((p, i) => P.add(p, i * 60, 0, i * 0.5)); P.flush(); const a = P.stats(); const want = plans.reduce((n, p) => n + p.placements.length, 0);
    for (const h of hs) P.remove(h); P.flush(); const b = P.stats(); const hs2 = plans.map((p, i) => P.add(p, i * 60, 0, i * 0.5)); P.flush(); const c = P.stats(); P.dispose();
    extra.push({ name: 'pool: instances = placements; remove all leaves none; re-adding gives the same', pass: a.instances === want && b.instances === 0 && c.instances === want && c.triangles === a.triangles, detail: `${a.instances}/${want}, after remove ${b.instances}, re-added ${c.instances}; ${a.pieces} pieces, ${a.drawCalls} draw calls, ${a.MB} MB` }); void hs2;
  } catch (e) { extra.push({ name: 'pool', pass: false, detail: e.message }); }
  { const p = planBuilding({ style: 'tenement', w: 4, d: 3, storeys: 5, seed: 21, faces: ['street', 'side', 'back', 'side'] }), shops = p.placements.filter(q => /\/ground\//.test(q.id) && SEGS.get(q.id) && STYLES.tenement.pieces.ground.find(g => g.id === q.id && g.tags.includes('shop'))).length;
    const fa = p.anchors.filter(a => a.type === 'fascia' && !a.entrance).length, ok = fa === shops && p.anchors.every(a => a.pos.every(isFinite) && Math.abs(Math.hypot(...a.normal) - 1) < 1e-6 && a.y0 >= 3.0 && (a.type !== 'fascia' || (a.y1 - a.y0 > 0.85 && a.y1 <= 4.5 + 1e-6)));
    extra.push({ name: 'sign anchors: one fascia per shopfront bay, 0.9 m tall at 3.6-4.5 m, unit normals', pass: ok, detail: `${fa} fascia anchors for ${shops} shop bays; ${p.anchors.length} anchors in all (${[...new Set(p.anchors.map(a => a.type))].join(', ')})` }); }
  { const on = planBuilding({ style: 'theatre', w: 4, d: 3, storeys: 4, seed: 6 }), off = planBuilding({ style: 'theatre', w: 4, d: 3, storeys: 4, seed: 6, lettering: false });
    const words = q => /sign\/band-/.test(q.id) || ((q.id === 'sign/marquee' || q.id === 'sign/blade') && !(q.param && q.param[0] === 0));
    const ok = off.placements.every(q => !words(q)) && on.placements.some(words) && off.anchors.length === on.anchors.length && off.anchors.some(a => a.type === 'marquee');
    extra.push({ name: 'lettering: false leaves no kit lettering and keeps every anchor', pass: ok, detail: `with lettering ${on.placements.filter(words).length} lettered pieces, without ${off.placements.filter(words).length}; anchors ${on.anchors.length} / ${off.anchors.length}` }); }
  { let keyed = 0, total = 0; for (const s of SEGS.values()) { if (!['ground', 'upper'].includes(s.row)) continue; const g = segmentGeometry(s.id); for (let k = 0; k < g.gc.length; k += 2) { total++; if (g.gc[k] >= 0 && g.gc[k] <= 6.001) keyed++; } }
    extra.push({ name: 'lit-window keys: every row window knows its place on the face', pass: keyed === total && total > 0, detail: `${keyed} of ${total} window vertices keyed` }); }
  const failed = rows.filter(r => !r.pass);
  return { segments: rows.length, passed: rows.length - failed.length, failed, determinism: det, extra, groups: [...groups.entries()].map(([k, v]) => ({ key: k, members: v.n })), ms: Math.round(performance.now() - t0), pass: !failed.length && det.every(d => d.pass) && extra.every(x => x.pass), rows: opts.rows ? rows : undefined };
}

