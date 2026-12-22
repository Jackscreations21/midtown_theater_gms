/* THE BUILDING INSIDES: THE PAINTERS  (assets/city/interiors/paint.js)
   Every pattern the rooms need that is regular enough to paint in code: plaster, wallpapers, pressed tin, hex and checker
   tiles, penny rounds, subway tile, terrazzo, marble, quarry tile, vinyl, carpets, a dropped ceiling's grid, wood grain, and
   THE GOODS ATLAS (8 × 8 cells of what stands on shelves: cans, books, bottles, records, folded clothes, flowers, bread…,
   and eight paintings). Painted once when the kit starts; nothing is downloaded for these. Photographic floors, fabrics and
   leather are the repository's CC0 sets (assets/understudy/, credited there and in assets/city/CREDITS.md, "Interiors"). */
import { rng } from './plan.js';

export function canvas(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
function noise(ctx, w, h, r, amt, size = 1, light = true) {
  const id = ctx.getImageData(0, 0, w, h), d = id.data;
  for (let y = 0; y < h; y += size) for (let x = 0; x < w; x += size) { const v = (r() - 0.5) * amt; for (let yy = 0; yy < size; yy++) for (let xx = 0; xx < size; xx++) { const i = ((y + yy) * w + x + xx) * 4; d[i] += v; d[i + 1] += v; d[i + 2] += v; } }
  ctx.putImageData(id, 0, 0); void light;
}
// soft value noise (tileable) blended over the canvas
function clouds(ctx, w, h, r, alpha, cells = 8, dark = '#000', lightC = '#fff') {
  const g = []; for (let i = 0; i < cells * cells; i++) g.push(r());
  const at = (x, y) => g[((y % cells + cells) % cells) * cells + ((x % cells + cells) % cells)];
  const id = ctx.getImageData(0, 0, w, h), d = id.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const fx = x / w * cells, fy = y / h * cells, ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    const v = (at(ix, iy) * (1 - sx) + at(ix + 1, iy) * sx) * (1 - sy) + (at(ix, iy + 1) * (1 - sx) + at(ix + 1, iy + 1) * sx) * sy;
    const k = (v - 0.5) * 2 * alpha * 255, i = (y * w + x) * 4; d[i] += k; d[i + 1] += k; d[i + 2] += k;
  }
  ctx.putImageData(id, 0, 0); void dark; void lightC;
}
// a normal map from a height canvas (its red channel), strength k
export function normalFrom(src, k = 2) {
  const w = src.width, h = src.height, s = src.getContext('2d').getImageData(0, 0, w, h).data, c = canvas(w, h), ctx = c.getContext('2d'), out = ctx.createImageData(w, h), o = out.data;
  const H = (x, y) => s[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = (H(x + 1, y) - H(x - 1, y)) * k, dy = (H(x, y + 1) - H(x, y - 1)) * k, l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
    o[i] = (-dx / l * 0.5 + 0.5) * 255; o[i + 1] = (dy / l * 0.5 + 0.5) * 255; o[i + 2] = (1 / l * 0.5 + 0.5) * 255; o[i + 3] = 255; }
  ctx.putImageData(out, 0, 0); return c;
}

/* ------------------------------------------------------------------------------------------------ SURFACES (each: { map, normal?, rough? } canvases) */
export const SURF = {
  plaster(seed = 1) { const c = canvas(256), x = c.getContext('2d'), r = rng(seed); x.fillStyle = '#ebe9e4'; x.fillRect(0, 0, 256, 256); clouds(x, 256, 256, r, 0.035, 6); noise(x, 256, 256, r, 6); return { map: c }; },
  wallpaper(kind = 0, seed = 1) {
    const c = canvas(512), x = c.getContext('2d'), r = rng(seed + kind * 7);
    const pal = [['#e8dfc8', '#c9b88f'], ['#d9e2d6', '#9fb39b'], ['#efe2d8', '#c28f84'], ['#dfe3ea', '#8e9db6'], ['#f0e7cf', '#b39a5e']][kind % 5];
    x.fillStyle = pal[0]; x.fillRect(0, 0, 512, 512);
    if (kind % 3 === 0) { for (let i = 0; i < 8; i++) { x.fillStyle = pal[1]; x.globalAlpha = 0.55; x.fillRect(i * 64 + 18, 0, 6, 512); x.fillRect(i * 64 + 30, 0, 2, 512); } x.globalAlpha = 1; }
    else if (kind % 3 === 1) {   // damask: mirrored curls on a half-drop
      x.strokeStyle = pal[1]; x.fillStyle = pal[1]; x.lineWidth = 3;
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const cx = i * 128 + (j % 2) * 64 + 32, cy = j * 128 + 64;
        for (const s of [-1, 1]) { x.beginPath(); x.moveTo(cx, cy - 46); x.bezierCurveTo(cx + 30 * s, cy - 30, cx + 34 * s, cy + 10, cx + 8 * s, cy + 22); x.bezierCurveTo(cx - 6 * s, cy + 30, cx + 16 * s, cy + 46, cx, cy + 50); x.stroke();
          x.beginPath(); x.ellipse(cx + 18 * s, cy - 10, 7, 12, s * 0.5, 0, Math.PI * 2); x.fill(); }
        x.beginPath(); x.arc(cx, cy - 4, 6, 0, Math.PI * 2); x.fill(); } }
    else { for (let k = 0; k < 120; k++) { const px = r() * 512, py = r() * 512; x.fillStyle = r() < 0.5 ? pal[1] : hsl(100 + r() * 40, 25, 45, 0.8);
      for (let p = 0; p < 5; p++) { const a = p / 5 * Math.PI * 2; x.beginPath(); x.ellipse(px + Math.cos(a) * 5, py + Math.sin(a) * 5, 4, 2.4, a, 0, Math.PI * 2); x.fill(); } } }
    noise(x, 512, 512, r, 8); return { map: c };
  },
  tin(seed = 1) {   // pressed tin ceiling: a 2 ft square with a medallion, beads and a border (height → normal)
    const c = canvas(256), x = c.getContext('2d'); x.fillStyle = '#808080'; x.fillRect(0, 0, 256, 256);
    x.strokeStyle = '#d0d0d0'; x.lineWidth = 6; x.strokeRect(10, 10, 236, 236); x.strokeStyle = '#404040'; x.lineWidth = 3; x.strokeRect(22, 22, 212, 212);
    const g = x.createRadialGradient(128, 128, 4, 128, 128, 70); g.addColorStop(0, '#f0f0f0'); g.addColorStop(0.5, '#a0a0a0'); g.addColorStop(0.7, '#e0e0e0'); g.addColorStop(1, '#808080'); x.fillStyle = g; x.beginPath(); x.arc(128, 128, 72, 0, Math.PI * 2); x.fill();
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; x.fillStyle = '#d8d8d8'; x.beginPath(); x.ellipse(128 + Math.cos(a) * 95, 128 + Math.sin(a) * 95, 14, 6, a, 0, Math.PI * 2); x.fill(); }
    for (let k = 0; k < 24; k++) { x.fillStyle = '#e8e8e8'; x.beginPath(); x.arc(16 + k * 9.6, 16, 2.5, 0, 7); x.arc(16, 16 + k * 9.6, 2.5, 0, 7); x.fill(); }
    const map = canvas(256), m = map.getContext('2d'), r = rng(seed); m.fillStyle = '#efece4'; m.fillRect(0, 0, 256, 256); m.globalAlpha = 0.25; m.drawImage(c, 0, 0); m.globalAlpha = 1; noise(m, 256, 256, r, 5);
    return { map, normal: normalFrom(c, 3) };
  },
  grid(seed = 1) {   // a dropped ceiling's 2 ft tiles (one tile per texture repeat): fissured mineral board inside a white tee
    const c = canvas(256), x = c.getContext('2d'), r = rng(seed); x.fillStyle = '#e6e4dd'; x.fillRect(0, 0, 256, 256); noise(x, 256, 256, r, 14, 2);
    x.fillStyle = 'rgba(120,115,105,0.35)'; for (let k = 0; k < 220; k++) { x.fillRect(r() * 256, r() * 256, 1 + r() * 3, 1); }
    x.fillStyle = '#f7f6f2'; x.fillRect(0, 0, 256, 8); x.fillRect(0, 0, 8, 256); x.fillStyle = '#c9c6bd'; x.fillRect(0, 7, 256, 2); x.fillRect(7, 0, 2, 256);
    const h = canvas(256), hx = h.getContext('2d'); hx.fillStyle = '#666'; hx.fillRect(0, 0, 256, 256); hx.fillStyle = '#fff'; hx.fillRect(0, 0, 256, 9); hx.fillRect(0, 0, 9, 256);
    return { map: c, normal: normalFrom(h, 2) };
  },
  hex(seed = 1, col = ['#f1efe9', '#1c1c1c']) {   // 1 inch hex mosaic, with black rosettes (tenement floors)
    const c = canvas(512), x = c.getContext('2d'), r = rng(seed), hgt = canvas(512), hx = hgt.getContext('2d');
    x.fillStyle = '#8a8780'; x.fillRect(0, 0, 512, 512); hx.fillStyle = '#000'; hx.fillRect(0, 0, 512, 512);
    const s = 16, w = s * Math.sqrt(3);
    for (let j = -1; j < 512 / (s * 1.5) + 1; j++) for (let i = -1; i < 512 / w + 1; i++) {
      const cx = i * w + (j % 2 ? w / 2 : 0), cy = j * s * 1.5, rose = ((i * 3 + j * 5) % 11 === 0);
      for (const [px, py] of [[cx, cy], [cx - 512, cy], [cx, cy - 512]]) {
        x.fillStyle = rose ? col[1] : col[0]; const sh = (r() - 0.5) * 10; x.beginPath(); hx.beginPath();
        for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; const X = px + Math.cos(a) * (s - 1.3), Y = py + Math.sin(a) * (s - 1.3); k ? x.lineTo(X, Y) : x.moveTo(X, Y); k ? hx.lineTo(X, Y) : hx.moveTo(X, Y); }
        x.fill(); x.fillStyle = `rgba(${sh > 0 ? 255 : 0},${sh > 0 ? 255 : 0},${sh > 0 ? 255 : 0},${Math.abs(sh) / 60})`; x.fill(); hx.fillStyle = '#fff'; hx.fill(); }
    }
    return { map: c, normal: normalFrom(hgt, 1.2) };
  },
  checker(seed = 1, a = '#efeee8', b = '#202122', n = 4, marble = false) {
    const c = canvas(512), x = c.getContext('2d'), r = rng(seed), t = 512 / n, hgt = canvas(512), hx = hgt.getContext('2d');
    hx.fillStyle = '#fff'; hx.fillRect(0, 0, 512, 512);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { x.fillStyle = (i + j) % 2 ? b : a; x.fillRect(i * t, j * t, t, t); hx.fillStyle = '#000'; hx.fillRect(i * t, j * t, t, 2); hx.fillRect(i * t, j * t, 2, t); }
    if (marble) veins(x, 512, r, 'rgba(120,120,125,0.25)', 14);
    noise(x, 512, 512, r, 7); return { map: c, normal: normalFrom(hgt, 1) };
  },
  penny(seed = 1, base = '#f2f0ea', dots = '#3c5f86') {
    const c = canvas(256), x = c.getContext('2d'), r = rng(seed), hgt = canvas(256), hx = hgt.getContext('2d'); x.fillStyle = '#9c988e'; x.fillRect(0, 0, 256, 256); hx.fillStyle = '#000'; hx.fillRect(0, 0, 256, 256);
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { const cx = i * 16 + 8 + (j % 2) * 8, cy = j * 16 + 8; x.fillStyle = r() < 0.06 ? dots : base; x.beginPath(); x.arc(cx % 256, cy, 7, 0, 7); x.fill(); hx.fillStyle = '#fff'; hx.beginPath(); hx.arc(cx % 256, cy, 7, 0, 7); hx.fill(); }
    noise(x, 256, 256, r, 8); return { map: c, normal: normalFrom(hgt, 1.2) };
  },
  subway(seed = 1, col = '#f3f1ea', grout = '#bdb8ac') {   // 3 × 6 inch tiles, 4 rows × 2 columns per repeat
    const c = canvas(512), x = c.getContext('2d'), r = rng(seed), hgt = canvas(512), hx = hgt.getContext('2d'); x.fillStyle = grout; x.fillRect(0, 0, 512, 512); hx.fillStyle = '#000'; hx.fillRect(0, 0, 512, 512);
    for (let j = 0; j < 8; j++) for (let i = -1; i < 3; i++) { const X = i * 256 + (j % 2) * 128 + 3, Y = j * 64 + 3; const k = (r() - 0.5) * 12; x.fillStyle = col; x.fillRect(X, Y, 250, 58); x.fillStyle = `rgba(${k > 0 ? 255 : 0},${k > 0 ? 255 : 0},${k > 0 ? 255 : 0},${Math.abs(k) / 80})`; x.fillRect(X, Y, 250, 58);
      const g = hx.createLinearGradient(0, Y, 0, Y + 58); g.addColorStop(0, '#999'); g.addColorStop(0.15, '#fff'); g.addColorStop(0.85, '#fff'); g.addColorStop(1, '#999'); hx.fillStyle = g; hx.fillRect(X, Y, 250, 58);
      x.fillStyle = 'rgba(255,255,255,0.25)'; x.fillRect(X + 6, Y + 6, 238, 6); }
    return { map: c, normal: normalFrom(hgt, 1.5) };
  },
  terrazzo(seed = 1, base = '#d9d2c4', chips = ['#8a7f6e', '#b8ab92', '#5e5a55', '#efe8da', '#a87b5c']) {
    const c = canvas(512), x = c.getContext('2d'), r = rng(seed); x.fillStyle = base; x.fillRect(0, 0, 512, 512); clouds(x, 512, 512, r, 0.03, 5);
    for (let k = 0; k < 2600; k++) { const s = 1 + r() * r() * 7; x.fillStyle = chips[Math.floor(r() * chips.length)]; x.beginPath(); const px = r() * 512, py = r() * 512;
      for (let q = 0; q < 5; q++) { const a = q / 5 * 6.28 + r(); const R = s * (0.6 + r() * 0.5); q ? x.lineTo(px + Math.cos(a) * R, py + Math.sin(a) * R) : x.moveTo(px + Math.cos(a) * R, py + Math.sin(a) * R); } x.fill(); }
    noise(x, 512, 512, r, 6); return { map: c };
  },
  marble(seed = 1, base = '#ece9e2', vein = 'rgba(90,88,92,0.5)') { const c = canvas(512), x = c.getContext('2d'), r = rng(seed); x.fillStyle = base; x.fillRect(0, 0, 512, 512); clouds(x, 512, 512, r, 0.05, 4); veins(x, 512, r, vein, 9); noise(x, 512, 512, r, 4); return { map: c }; },
  quarry(seed = 1) {   // terracotta squares in a running grid (Florida halls)
    const c = canvas(512), x = c.getContext('2d'), r = rng(seed), hgt = canvas(512), hx = hgt.getContext('2d'); x.fillStyle = '#7d6b5c'; x.fillRect(0, 0, 512, 512); hx.fillStyle = '#000'; hx.fillRect(0, 0, 512, 512);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { x.fillStyle = hsl(16 + r() * 8, 45 + r() * 10, 38 + r() * 8); x.fillRect(i * 128 + 4, j * 128 + 4, 120, 120); hx.fillStyle = '#fff'; hx.fillRect(i * 128 + 4, j * 128 + 4, 120, 120); }
    clouds(x, 512, 512, r, 0.06, 8); noise(x, 512, 512, r, 10, 2); return { map: c, normal: normalFrom(hgt, 1.2) };
  },
  vct(seed = 1, a = '#e9e6dc', b = '#9d2f2f') { return SURF.checker(seed, a, b, 4); },
  carpet(seed = 1, kind = 0) {
    const c = canvas(512), x = c.getContext('2d'), r = rng(seed + kind * 13);
    const P = [['#6b1f24', '#c79a4a', '#2c1a14'], ['#1f3a52', '#c9b277', '#152434'], ['#3d4a3a', '#b9a678', '#22281f'], ['#5a4a6a', '#d6b98a', '#2a2233']][kind % 4];
    x.fillStyle = P[0]; x.fillRect(0, 0, 512, 512);
    x.strokeStyle = P[1]; x.lineWidth = 5;
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const cx = i * 128 + 64, cy = j * 128 + 64; x.beginPath(); x.moveTo(cx, cy - 40); x.lineTo(cx + 40, cy); x.lineTo(cx, cy + 40); x.lineTo(cx - 40, cy); x.closePath(); x.stroke();
      x.fillStyle = P[1]; x.beginPath(); x.arc(cx, cy, 8, 0, 7); x.fill(); x.fillStyle = P[2]; x.fillRect(cx - 64, cy - 64, 10, 10); }
    noise(x, 512, 512, r, 22, 1); return { map: c };
  },
  wood(seed = 1, tone = 0) {   // long grain for furniture (tinted by vertex colour; tone 0 light, 1 mid)
    const c = canvas(512), x = c.getContext('2d'), r = rng(seed + tone);
    x.fillStyle = tone ? '#e0c8a8' : '#ecdcc0'; x.fillRect(0, 0, 512, 512);
    for (let k = 0; k < 90; k++) { const y0 = r() * 512, amp = 2 + r() * 6, f = 0.004 + r() * 0.01, a = 0.05 + r() * 0.12; x.strokeStyle = `rgba(60,35,15,${a})`; x.lineWidth = 0.6 + r() * 2.2; x.beginPath();
      for (let px = 0; px <= 512; px += 8) { const py = y0 + Math.sin(px * f * 6.28 + k) * amp; px ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); }
    noise(x, 512, 512, r, 10); return { map: c };
  },
  fabric(seed = 1) { const c = canvas(256), x = c.getContext('2d'), r = rng(seed); x.fillStyle = '#c8c8c8'; x.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 2) { x.fillStyle = `rgba(0,0,0,${0.04 + r() * 0.05})`; x.fillRect(0, y, 256, 1); } for (let xx = 0; xx < 256; xx += 2) { x.fillStyle = `rgba(255,255,255,${0.03 + r() * 0.04})`; x.fillRect(xx, 0, 1, 256); } noise(x, 256, 256, r, 14); return { map: c }; },
  concrete(seed = 1) { const c = canvas(512), x = c.getContext('2d'), r = rng(seed); x.fillStyle = '#9a9891'; x.fillRect(0, 0, 512, 512); clouds(x, 512, 512, r, 0.08, 6); clouds(x, 512, 512, r, 0.04, 24); noise(x, 512, 512, r, 12);
    x.strokeStyle = 'rgba(40,40,40,0.35)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(0, 1); x.lineTo(512, 1); x.moveTo(1, 0); x.lineTo(1, 512); x.stroke(); return { map: c }; },
  brick(seed = 1) { const c = canvas(512), x = c.getContext('2d'), r = rng(seed), hgt = canvas(512), hx = hgt.getContext('2d'); x.fillStyle = '#b9ab98'; x.fillRect(0, 0, 512, 512); hx.fillStyle = '#000'; hx.fillRect(0, 0, 512, 512);
    for (let j = 0; j < 16; j++) for (let i = -1; i < 5; i++) { const X = i * 128 + (j % 2) * 64 + 3, Y = j * 32 + 3; x.fillStyle = hsl(10 + r() * 14, 40 + r() * 20, 30 + r() * 14); x.fillRect(X, Y, 122, 26); hx.fillStyle = '#fff'; hx.fillRect(X, Y, 122, 26); }
    clouds(x, 512, 512, r, 0.08, 10); noise(x, 512, 512, r, 16, 2); return { map: c, normal: normalFrom(hgt, 1.5) };
  },
  shadow() { const c = canvas(128), x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.55, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return { map: c }; },
};
function veins(x, S, r, col, n) { x.strokeStyle = col; for (let k = 0; k < n; k++) { x.lineWidth = 0.5 + r() * 2.2; x.beginPath(); let px = r() * S, py = r() * S, a = r() * 6.28; x.moveTo(px, py); for (let s = 0; s < 40; s++) { a += (r() - 0.5) * 0.7; px += Math.cos(a) * 14; py += Math.sin(a) * 14; x.lineTo(px, py); } x.stroke(); } }

/* ------------------------------------------------------------------------------------------------ THE GOODS ATLAS
   2048 px, 8 × 8 cells of 256 px. Each cell is a shelf's worth seen from the front (or a crate from above), painted to fill
   its cell; props map a face to a cell (GOODS[name] → index). Rows of tins and boxes get printed-looking labels. */
export const GOODS = {};
const GOODS_LIST = ['cans', 'boxes', 'soda', 'wine', 'liquor', 'books', 'books2', 'paperbacks', 'records', 'sleeves', 'folded', 'shoes', 'pharma', 'toiletries', 'paint', 'pegboard',
  'bins', 'flowers', 'plants', 'bread', 'pastry', 'cakes', 'candy', 'chips', 'magazines', 'papers', 'mugs', 'tees', 'posters', 'jewels', 'watches', 'frames',
  'detergent', 'deli', 'pizza', 'coffee', 'jars', 'spices', 'cleaning', 'toys', 'stationery', 'hats', 'binders', 'crockery', 'fruit', 'veg', 'beer', 'dairy',
  'icecream', 'donuts', 'bagels', 'cigs', 'hair', 'polish', 'art0', 'art1', 'art2', 'art3', 'art4', 'art5', 'art6', 'art7'];
GOODS_LIST.forEach((n, i) => { GOODS[n] = i; });
export const GOODS_N = 8, GOODS_PX = 256;
export function goodsUV(name) { const i = GOODS[name] ?? 0, cx = i % 8, cy = Math.floor(i / 8), m = 2 / 2048; return [cx / 8 + m, 1 - (cy + 1) / 8 + m, (cx + 1) / 8 - m, 1 - cy / 8 - m]; }

export function paintGoods(seed = 7) {
  const C = canvas(2048), X = C.getContext('2d'), r = rng(seed), S = 256;
  const bright = () => hsl(Math.floor(r() * 360), 45 + r() * 40, 35 + r() * 30);
  const cell = (name, fn) => { const i = GOODS[name], cx = (i % 8) * S, cy = Math.floor(i / 8) * S; X.save(); X.translate(cx, cy); X.beginPath(); X.rect(0, 0, S, S); X.clip(); fn(X); X.restore(); };
  const shelfBack = (x, c = '#2a2622') => { x.fillStyle = c; x.fillRect(0, 0, S, S); };
  const row = (x, y0, h, wMin, wMax, draw) => { let px = 2; while (px < S - 4) { const w = wMin + r() * (wMax - wMin); draw(x, px, y0, Math.min(w, S - 2 - px), h); px += w + 1 + r() * 2; } };
  const label = (x, px, py, w, h, col) => { x.fillStyle = col; x.fillRect(px, py, w, h); x.fillStyle = 'rgba(255,255,255,0.8)'; x.fillRect(px + w * 0.15, py + h * 0.35, w * 0.7, h * 0.12); x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(px, py + h - 3, w, 3); };
  const shade = (x, px, py, w, h) => { const g = x.createLinearGradient(px, 0, px + w, 0); g.addColorStop(0, 'rgba(0,0,0,0.35)'); g.addColorStop(0.3, 'rgba(255,255,255,0.12)'); g.addColorStop(1, 'rgba(0,0,0,0.3)'); x.fillStyle = g; x.fillRect(px, py, w, h); };
  // shelves of things standing in rows (two rows per cell: the cell is one shelf bay of two shelves)
  const shelves = (name, draw, back = '#2a2622') => cell(name, x => { shelfBack(x, back); for (const y of [8, 136]) { draw(x, y, 116); x.fillStyle = 'rgba(0,0,0,0.5)'; x.fillRect(0, y + 116, S, 6); } });
  shelves('cans', (x, y, h) => row(x, y + h - 60, 60, 22, 26, (x, px, py, w, hh) => { label(x, px, py + 6, w, hh - 10, bright()); x.fillStyle = '#c8c8c8'; x.fillRect(px, py, w, 6); shade(x, px, py, w, hh); }));
  shelves('boxes', (x, y, h) => row(x, y + 10, h - 10, 26, 40, (x, px, py, w, hh) => { const hh2 = hh * (0.7 + r() * 0.3); label(x, px, py + hh - hh2, w, hh2, bright()); x.fillStyle = 'rgba(255,255,255,0.7)'; x.font = 'bold 9px sans-serif'; x.fillText(['OATS', 'CRISP', 'BRAN', 'RICE', 'MIX', 'TEA'][Math.floor(r() * 6)], px + 3, py + hh - hh2 + 14); shade(x, px, py + hh - hh2, w, hh2); }));
  const bottle = (x, px, py, w, h, glass, lab) => { x.fillStyle = glass; x.beginPath(); x.moveTo(px + w * 0.38, py); x.lineTo(px + w * 0.62, py); x.lineTo(px + w * 0.62, py + h * 0.25); x.quadraticCurveTo(px + w, py + h * 0.32, px + w, py + h * 0.45); x.lineTo(px + w, py + h); x.lineTo(px, py + h); x.lineTo(px, py + h * 0.45); x.quadraticCurveTo(px, py + h * 0.32, px + w * 0.38, py + h * 0.25); x.fill();
    if (lab) { x.fillStyle = lab; x.fillRect(px + 1, py + h * 0.55, w - 2, h * 0.28); } x.fillStyle = 'rgba(255,255,255,0.3)'; x.fillRect(px + w * 0.2, py + h * 0.4, 2, h * 0.5); };
  shelves('soda', (x, y, h) => row(x, y + 30, h - 30, 18, 22, (x, px, py, w, hh) => bottle(x, px, py, w, hh, hsl(r() < 0.5 ? 120 : 20, 40, 30, 0.95), bright())));
  shelves('wine', (x, y, h) => row(x, y + 4, h - 4, 18, 20, (x, px, py, w, hh) => bottle(x, px, py, w, hh, r() < 0.6 ? '#1f2a16' : '#3a1418', '#efe6d0')), '#3b2a1c');
  shelves('liquor', (x, y, h) => row(x, y + 20, h - 20, 20, 30, (x, px, py, w, hh) => bottle(x, px, py + r() * 20, w, hh - 20, hsl(25 + r() * 20, 60, 30 + r() * 20, 0.95), r() < 0.5 ? '#111' : '#f2ead2')), '#1d1612');
  const spines = (x, y, h, pal, thin) => row(x, y + 6, h - 6, thin ? 6 : 9, thin ? 11 : 18, (x, px, py, w, hh) => { const t = hh * (0.72 + r() * 0.28); x.fillStyle = pal(); x.fillRect(px, py + hh - t, w, t);
    x.fillStyle = 'rgba(240,220,160,0.7)'; x.fillRect(px + 1, py + hh - t + 8, w - 2, 2); x.fillRect(px + 1, py + hh - 12, w - 2, 2); x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(px + w - 1, py + hh - t, 1, t); });
  shelves('books', (x, y, h) => spines(x, y, h, () => hsl([0, 20, 210, 120, 40, 280][Math.floor(r() * 6)], 35 + r() * 30, 18 + r() * 25)), '#3a2a1c');
  shelves('books2', (x, y, h) => spines(x, y, h, () => hsl(r() * 360, 20 + r() * 50, 40 + r() * 35)), '#43311f');
  shelves('paperbacks', (x, y, h) => spines(x, y, h, () => hsl(r() * 360, 50 + r() * 40, 45 + r() * 25), true), '#3a2a1c');
  cell('records', x => { shelfBack(x, '#3a2c20'); for (let k = 0; k < 40; k++) { const y = 20 + k * 5.6; x.fillStyle = hsl(r() * 360, 30 + r() * 50, 20 + r() * 50); x.fillRect(4, y, S - 8, 5); x.fillStyle = 'rgba(0,0,0,0.4)'; x.fillRect(4, y + 4, S - 8, 1); } });
  cell('sleeves', x => { shelfBack(x, '#222'); for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const px = 6 + i * 83, py = 6 + j * 83; x.fillStyle = hsl(r() * 360, 30 + r() * 60, 25 + r() * 50); x.fillRect(px, py, 78, 78);
    const t = r(); x.fillStyle = hsl(r() * 360, 60, 70); if (t < 0.33) { x.beginPath(); x.arc(px + 39, py + 39, 22, 0, 7); x.fill(); } else if (t < 0.66) { x.fillRect(px + 10, py + 30, 58, 18); } else { for (let q = 0; q < 5; q++) x.fillRect(px + 8, py + 10 + q * 13, 62, 5); }
    x.fillStyle = 'rgba(255,255,255,0.85)'; x.font = 'bold 10px sans-serif'; x.fillText(['BLUE', 'LIVE', 'SOUL', 'JAZZ', 'GOLD', 'NIGHT'][Math.floor(r() * 6)], px + 6, py + 72); } });
  shelves('folded', (x, y, h) => row(x, y + 8, h - 8, 50, 62, (x, px, py, w, hh) => { const c = r(); for (let k = 0; k < 8; k++) { x.fillStyle = hsl(c * 360, 25 + r() * 30, 30 + r() * 40); x.fillRect(px, py + hh - (k + 1) * 13, w, 12); x.fillStyle = 'rgba(0,0,0,0.2)'; x.fillRect(px, py + hh - (k + 1) * 13 + 10, w, 2); } }), '#e8e2d6');
  shelves('shoes', (x, y, h) => row(x, y + h - 40, 40, 44, 52, (x, px, py, w, hh) => { x.fillStyle = hsl(r() * 40, 30, 15 + r() * 30); x.beginPath(); x.moveTo(px, py + hh); x.lineTo(px, py + 12); x.quadraticCurveTo(px + w * 0.5, py + 6, px + w * 0.6, py + 20); x.quadraticCurveTo(px + w, py + 22, px + w, py + hh); x.fill(); x.fillStyle = '#ddd'; x.fillRect(px, py + hh - 5, w, 5); }), '#efe9dd');
  shelves('pharma', (x, y, h) => row(x, y + 40, h - 40, 16, 30, (x, px, py, w, hh) => { const hh2 = hh * (0.5 + r() * 0.5); x.fillStyle = r() < 0.6 ? '#f4f4f2' : bright(); x.fillRect(px, py + hh - hh2, w, hh2); x.fillStyle = bright(); x.fillRect(px, py + hh - hh2 + 4, w, 8); x.fillRect(px + 2, py + hh - 14, w - 4, 3); shade(x, px, py + hh - hh2, w, hh2); }), '#f2f2f0');
  shelves('toiletries', (x, y, h) => row(x, y + 30, h - 30, 14, 22, (x, px, py, w, hh) => { x.fillStyle = bright(); const t = hh * (0.6 + r() * 0.4); x.fillRect(px, py + hh - t, w, t); x.fillStyle = '#fff'; x.fillRect(px + 2, py + hh - t * 0.6, w - 4, t * 0.25); x.fillStyle = '#333'; x.fillRect(px + w * 0.3, py + hh - t - 6, w * 0.4, 6); }), '#f2f2f0');
  shelves('paint', (x, y, h) => row(x, y + h - 62, 62, 52, 56, (x, px, py, w, hh) => { x.fillStyle = '#c9cbcd'; x.fillRect(px, py, w, hh); label(x, px, py + 14, w, 34, bright()); x.fillStyle = '#9a9c9e'; x.fillRect(px, py, w, 4); shade(x, px, py, w, hh); }), '#d8d4cc');
  cell('pegboard', x => { x.fillStyle = '#b8936a'; x.fillRect(0, 0, S, S); x.fillStyle = '#5a4330'; for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { x.beginPath(); x.arc(8 + i * 16, 8 + j * 16, 1.6, 0, 7); x.fill(); }
    for (let k = 0; k < 14; k++) { const px = 12 + r() * 220, py = 14 + r() * 200; x.fillStyle = r() < 0.5 ? '#c43a2a' : r() < 0.5 ? '#2b5ea8' : '#333'; x.fillRect(px, py + 30, 10, 26); x.fillStyle = '#9a9ea2'; x.fillRect(px + 3, py, 4, 32); x.fillRect(px - 4, py, 18, 6); } });
  cell('bins', x => { x.fillStyle = '#2b4f7a'; x.fillRect(0, 0, S, S); for (let j = 0; j < 6; j++) for (let i = 0; i < 5; i++) { x.fillStyle = '#e8e4da'; x.fillRect(4 + i * 50, 4 + j * 42, 46, 38); x.fillStyle = '#8a8a8a'; for (let q = 0; q < 12; q++) x.fillRect(8 + i * 50 + r() * 38, 16 + j * 42 + r() * 22, 3, 2); x.fillStyle = '#fff'; x.fillRect(10 + i * 50, 8 + j * 42, 34, 6); } });
  cell('flowers', x => { x.fillStyle = '#2e3a24'; x.fillRect(0, 0, S, S); for (let k = 0; k < 6; k++) { const px = 10 + k * 42; x.fillStyle = '#6d7277'; x.fillRect(px, 170, 36, 80); x.fillStyle = 'rgba(255,255,255,0.2)'; x.fillRect(px + 4, 172, 4, 76);
    const c = [0, 330, 50, 280, 20, 200][Math.floor(r() * 6)]; for (let q = 0; q < 26; q++) { x.strokeStyle = '#3c6a2a'; x.lineWidth = 2; const fx = px + 18 + (r() - 0.5) * 50, fy = 20 + r() * 130; x.beginPath(); x.moveTo(px + 18, 175); x.lineTo(fx, fy); x.stroke(); x.fillStyle = hsl(c + r() * 20, 70, 50 + r() * 25); x.beginPath(); x.arc(fx, fy, 6 + r() * 5, 0, 7); x.fill(); } } });
  cell('plants', x => { x.fillStyle = '#1f2a1a'; x.fillRect(0, 0, S, S); for (let k = 0; k < 220; k++) { x.fillStyle = hsl(90 + r() * 40, 40 + r() * 20, 18 + r() * 25); x.beginPath(); x.ellipse(r() * S, r() * S, 10 + r() * 16, 4 + r() * 6, r() * 3, 0, 7); x.fill(); } });
  shelves('bread', (x, y, h) => row(x, y + h - 50, 50, 46, 70, (x, px, py, w, hh) => { const g = x.createRadialGradient(px + w / 2, py + 10, 4, px + w / 2, py + 25, w * 0.7); g.addColorStop(0, '#e8b86e'); g.addColorStop(0.6, '#b9773a'); g.addColorStop(1, '#6e3f1c'); x.fillStyle = g; x.beginPath(); x.ellipse(px + w / 2, py + hh - 18, w / 2, 20, 0, Math.PI, 0); x.lineTo(px + w, py + hh); x.lineTo(px, py + hh); x.fill();
    x.strokeStyle = 'rgba(250,220,170,0.6)'; x.lineWidth = 2; for (let q = 1; q < 4; q++) { x.beginPath(); x.moveTo(px + w * q / 4 - 6, py + hh - 30); x.lineTo(px + w * q / 4 + 6, py + hh - 14); x.stroke(); } }), '#5a4128');
  const top = (name, bg, draw) => cell(name, x => { x.fillStyle = bg; x.fillRect(0, 0, S, S); draw(x); });
  top('pastry', '#eeeae2', x => { for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { const px = 26 + i * 51, py = 26 + j * 51; x.fillStyle = ['#d89b55', '#c1772f', '#e7c58c', '#a5532a'][Math.floor(r() * 4)]; x.beginPath(); x.ellipse(px, py, 20, 14, r(), 0, 7); x.fill(); x.fillStyle = 'rgba(255,240,200,0.6)'; x.beginPath(); x.ellipse(px - 5, py - 4, 7, 4, 0, 0, 7); x.fill(); } });
  top('cakes', '#f4efe8', x => { for (let i = 0; i < 4; i++) { const px = 32 + (i % 2) * 128, py = 32 + Math.floor(i / 2) * 128; x.fillStyle = ['#f6d9e6', '#5a3220', '#fff6e0', '#e9b23a'][i]; x.beginPath(); x.arc(px + 32, py + 32, 52, 0, 7); x.fill(); for (let q = 0; q < 10; q++) { x.fillStyle = '#c0283a'; x.beginPath(); x.arc(px + 32 + Math.cos(q) * 40, py + 32 + Math.sin(q) * 40, 5, 0, 7); x.fill(); } } });
  shelves('candy', (x, y, h) => row(x, y + 60, h - 60, 30, 40, (x, px, py, w, hh) => { label(x, px, py, w, hh, bright()); }), '#f0ece4');
  shelves('chips', (x, y, h) => row(x, y + 10, h - 10, 36, 46, (x, px, py, w, hh) => { x.fillStyle = bright(); x.beginPath(); x.moveTo(px, py + 8); x.lineTo(px + w, py + 8); x.lineTo(px + w - 3, py + hh); x.lineTo(px + 3, py + hh); x.fill(); x.fillStyle = 'rgba(255,255,255,0.7)'; x.beginPath(); x.arc(px + w / 2, py + hh * 0.5, w * 0.25, 0, 7); x.fill(); }), '#e8e4dc');
  const covers = (name, bg, n = 4) => cell(name, x => { x.fillStyle = bg; x.fillRect(0, 0, S, S); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const w = S / n; x.fillStyle = bright(); x.fillRect(i * w + 3, j * w + 3, w - 6, w - 6); x.fillStyle = '#fff'; x.fillRect(i * w + 6, j * w + 8, w - 12, 8); x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(i * w + 8, j * w + w * 0.45, w * 0.6, w * 0.3); } });
  covers('magazines', '#ddd'); covers('papers', '#e8e4d8', 3); covers('posters', '#1a1a1a', 2);
  cell('posters', x => { x.fillStyle = '#111'; x.fillRect(0, 0, S, S); const T = ['THE UNDERSTUDY', 'HAMILTON', "THE HEIST AT PEMBERTON'S", 'BEETLEJUICE']; for (let i = 0; i < 4; i++) { const px = (i % 2) * 128 + 4, py = Math.floor(i / 2) * 128 + 4; x.fillStyle = ['#7a1424', '#c8a24a', '#1e3554', '#3a6a2a'][i]; x.fillRect(px, py, 120, 120); x.fillStyle = 'rgba(255,255,255,0.9)'; x.font = 'bold 12px Georgia,serif'; const words = T[i].split(' '); words.forEach((w2, k) => x.fillText(w2, px + 8, py + 80 + k * 14 - words.length * 7)); x.fillStyle = 'rgba(255,255,255,0.4)'; x.beginPath(); x.arc(px + 60, py + 36, 20, 0, 7); x.fill(); } });
  shelves('mugs', (x, y, h) => row(x, y + h - 46, 46, 36, 40, (x, px, py, w, hh) => { x.fillStyle = r() < 0.5 ? '#f4f2ec' : bright(); x.fillRect(px, py, w - 8, hh); x.strokeStyle = x.fillStyle; x.lineWidth = 5; x.beginPath(); x.arc(px + w - 8, py + hh / 2, 8, -1.5, 1.5); x.stroke(); x.fillStyle = '#b01c2a'; x.fillRect(px + 6, py + 14, w - 20, 12); }), '#ece6da');
  shelves('tees', (x, y, h) => row(x, y + 8, h - 8, 56, 62, (x, px, py, w, hh) => { x.fillStyle = bright(); x.fillRect(px, py + 20, w, hh - 20); x.fillRect(px - 4, py + 20, w + 8, 18); x.fillStyle = 'rgba(255,255,255,0.75)'; x.fillRect(px + w * 0.25, py + 50, w * 0.5, 22); }), '#e9e3d6');
  top('jewels', '#1b1f3a', x => { for (let k = 0; k < 40; k++) { const px = 20 + r() * 216, py = 20 + r() * 216; x.strokeStyle = r() < 0.6 ? '#e5c56a' : '#d6d9de'; x.lineWidth = 3; x.beginPath(); x.arc(px, py, 6 + r() * 5, 0, 7); x.stroke(); if (r() < 0.5) { x.fillStyle = hsl(r() * 360, 70, 60); x.beginPath(); x.arc(px, py - 7, 3, 0, 7); x.fill(); } } });
  top('watches', '#26232a', x => { for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const px = 32 + i * 64, py = 32 + j * 64; x.fillStyle = '#4a3a2a'; x.fillRect(px - 8, py - 30, 16, 60); x.fillStyle = r() < 0.5 ? '#d9c27a' : '#c9ccd0'; x.beginPath(); x.arc(px, py, 16, 0, 7); x.fill(); x.fillStyle = '#f4f2ea'; x.beginPath(); x.arc(px, py, 12, 0, 7); x.fill(); } });
  top('frames', '#e9e5dc', x => { for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const px = 6 + i * 63, py = 6 + j * 63; x.fillStyle = '#2a2420'; x.fillRect(px + 6, py + 20, 50, 18); x.fillStyle = '#8fb2c4'; x.fillRect(px + 9, py + 23, 18, 12); x.fillRect(px + 34, py + 23, 18, 12); } });
  shelves('detergent', (x, y, h) => row(x, y + 30, h - 30, 34, 44, (x, px, py, w, hh) => { label(x, px, py, w, hh, r() < 0.5 ? '#f08a1a' : r() < 0.5 ? '#1e6ad0' : '#2aa05a'); }), '#ece9e2');
  top('deli', '#e9e4dc', x => { for (let i = 0; i < 6; i++) { const px = (i % 3) * 85 + 4, py = Math.floor(i / 3) * 128 + 4; x.fillStyle = ['#c9545a', '#e9cf8a', '#b0352f', '#f0e2b6', '#d8746a', '#9a6a3a'][i]; x.fillRect(px, py, 80, 120); for (let q = 0; q < 6; q++) { x.fillStyle = 'rgba(255,255,255,0.25)'; x.beginPath(); x.arc(px + 20 + r() * 40, py + 20 + r() * 80, 6, 0, 7); x.fill(); } } });
  top('pizza', '#d6cbb8', x => { for (let i = 0; i < 4; i++) { const px = 64 + (i % 2) * 128, py = 64 + Math.floor(i / 2) * 128; x.fillStyle = '#c98a3e'; x.beginPath(); x.arc(px, py, 60, 0, 7); x.fill(); x.fillStyle = '#d24a24'; x.beginPath(); x.arc(px, py, 52, 0, 7); x.fill(); x.fillStyle = '#f2d88a'; for (let q = 0; q < 14; q++) { x.beginPath(); x.arc(px + (r() - 0.5) * 80, py + (r() - 0.5) * 80, 8, 0, 7); x.fill(); } x.fillStyle = '#7a1c14'; for (let q = 0; q < 10; q++) { x.beginPath(); x.arc(px + (r() - 0.5) * 80, py + (r() - 0.5) * 80, 5, 0, 7); x.fill(); } } });
  shelves('coffee', (x, y, h) => row(x, y + 30, h - 30, 34, 40, (x, px, py, w, hh) => { label(x, px, py, w, hh, r() < 0.5 ? '#3a2a1f' : '#7a3a22'); x.fillStyle = '#d8b57a'; x.fillRect(px + 4, py + 10, w - 8, 10); }), '#2f2a24');
  shelves('jars', (x, y, h) => row(x, y + 40, h - 40, 26, 32, (x, px, py, w, hh) => { x.fillStyle = hsl(r() * 60, 50, 35); x.fillRect(px, py + 10, w, hh - 10); x.fillStyle = '#d8d8d8'; x.fillRect(px - 1, py, w + 2, 10); x.fillStyle = '#f2ead6'; x.fillRect(px + 2, py + 30, w - 4, 20); }), '#3a2e24');
  shelves('spices', (x, y, h) => row(x, y + 60, h - 60, 14, 16, (x, px, py, w, hh) => { x.fillStyle = hsl(10 + r() * 40, 60, 30 + r() * 30); x.fillRect(px, py + 10, w, hh - 10); x.fillStyle = '#222'; x.fillRect(px, py, w, 10); }), '#3a2e24');
  shelves('cleaning', (x, y, h) => row(x, y + 10, h - 10, 22, 34, (x, px, py, w, hh) => { bottle(x, px, py, w, hh, hsl(r() * 360, 60, 55), '#fff'); }), '#ece9e2');
  shelves('toys', (x, y, h) => row(x, y + 20, h - 20, 30, 50, (x, px, py, w, hh) => { label(x, px, py + r() * 30, w, hh - 30, bright()); x.fillStyle = 'rgba(255,255,255,0.5)'; x.fillRect(px + 6, py + 40, w - 12, 30); }), '#efe9dd');
  shelves('stationery', (x, y, h) => row(x, y + 30, h - 30, 22, 34, (x, px, py, w, hh) => { label(x, px, py, w, hh, bright()); }), '#efe9dd');
  cell('hats', x => { x.fillStyle = '#d9d2c4'; x.fillRect(0, 0, S, S); for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const px = 42 + i * 86, py = 60 + j * 84; x.fillStyle = hsl(r() * 40, 20 + r() * 30, 15 + r() * 40); x.beginPath(); x.ellipse(px, py + 16, 38, 9, 0, 0, 7); x.fill(); x.fillRect(px - 22, py - 16, 44, 32); x.fillStyle = '#222'; x.fillRect(px - 22, py + 6, 44, 6); } });
  shelves('binders', (x, y, h) => row(x, y + 10, h - 10, 18, 22, (x, px, py, w, hh) => { x.fillStyle = r() < 0.4 ? '#1d2f4f' : r() < 0.5 ? '#2c2c2c' : '#7a1e1e'; x.fillRect(px, py, w, hh); x.fillStyle = '#fff'; x.fillRect(px + 3, py + 16, w - 6, 16); x.fillStyle = '#bbb'; x.beginPath(); x.arc(px + w / 2, py + hh - 18, 4, 0, 7); x.fill(); }), '#9a9a96');
  shelves('crockery', (x, y, h) => { for (let k = 0; k < 9; k++) { x.fillStyle = '#f2f0ea'; x.beginPath(); x.ellipse(30 + k * 26, y + h - 50, 12, 44, 0, 0, 7); x.fill(); x.strokeStyle = '#3a5a8a'; x.lineWidth = 2; x.stroke(); } }, '#e9e2d4');
  const crate = (name, cols) => top(name, '#6a4a2c', x => { for (let i = 0; i < 4; i++) { const px = (i % 2) * 128, py = Math.floor(i / 2) * 128; x.fillStyle = '#8a6440'; x.fillRect(px + 2, py + 2, 124, 124); const c = cols[i % cols.length];
    for (let q = 0; q < 40; q++) { x.fillStyle = hsl(c[0] + r() * 12, c[1], c[2] + r() * 12); x.beginPath(); x.ellipse(px + 14 + r() * 100, py + 14 + r() * 100, c[3], c[3] * (c[4] || 1), r() * 3, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,0.25)'; x.beginPath(); x.arc(px + 14 + r() * 100, py + 14 + r() * 100, 2, 0, 7); x.fill(); } } });
  crate('fruit', [[0, 75, 40, 11], [30, 85, 50, 11], [52, 90, 55, 16, 0.35], [100, 55, 40, 11]]); crate('veg', [[110, 50, 30, 12], [10, 70, 45, 10], [30, 70, 35, 18, 0.4], [90, 40, 45, 14]]);
  const fridge = (name, draw) => cell(name, x => { x.fillStyle = '#dfe6ea'; x.fillRect(0, 0, S, S); for (let k = 0; k < 4; k++) { const y = 8 + k * 62; draw(x, y, 54); x.fillStyle = '#9aa2a8'; x.fillRect(0, y + 54, S, 4); } const g = x.createLinearGradient(0, 0, S, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,0.18)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, S, S); });
  fridge('beer', (x, y, h) => row(x, y + 6, h - 6, 14, 18, (x, px, py, w, hh) => { label(x, px, py, w, hh, bright()); x.fillStyle = '#ccc'; x.fillRect(px, py, w, 3); }));
  fridge('dairy', (x, y, h) => row(x, y + 4, h - 4, 18, 26, (x, px, py, w, hh) => { x.fillStyle = '#f7f7f4'; x.fillRect(px, py + 8, w, hh - 8); x.fillStyle = bright(); x.fillRect(px, py + hh * 0.5, w, 10); x.fillStyle = '#ddd'; x.beginPath(); x.moveTo(px, py + 8); x.lineTo(px + w / 2, py); x.lineTo(px + w, py + 8); x.fill(); }));
  top('icecream', '#bfc7cc', x => { for (let i = 0; i < 8; i++) { const px = (i % 4) * 64, py = Math.floor(i / 4) * 128; x.fillStyle = '#9aa'; x.fillRect(px + 2, py + 2, 60, 124); x.fillStyle = ['#f3e6c8', '#6a3a22', '#f4b8c8', '#bfe3c0', '#f6e27a', '#e9e2d8', '#c45a7a', '#8fd0e8'][i]; x.fillRect(px + 6, py + 6, 52, 116); x.fillStyle = 'rgba(255,255,255,0.3)'; x.beginPath(); x.ellipse(px + 30, py + 40, 18, 10, 0, 0, 7); x.fill(); } });
  top('donuts', '#f1ebe0', x => { for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const px = 32 + i * 64, py = 32 + j * 64; x.fillStyle = '#c98c4a'; x.beginPath(); x.arc(px, py, 26, 0, 7); x.fill(); x.fillStyle = ['#f4b8c8', '#5a3220', '#f6f0e0', '#c98c4a'][Math.floor(r() * 4)]; x.beginPath(); x.arc(px, py, 22, 0, 7); x.fill(); x.fillStyle = '#f1ebe0'; x.beginPath(); x.arc(px, py, 8, 0, 7); x.fill(); } });
  top('bagels', '#8a6a44', x => { for (let k = 0; k < 18; k++) { const px = 30 + r() * 196, py = 30 + r() * 196; x.fillStyle = '#c88a48'; x.beginPath(); x.arc(px, py, 26, 0, 7); x.fill(); x.fillStyle = '#e8b878'; x.beginPath(); x.arc(px - 4, py - 4, 16, 0, 7); x.fill(); x.fillStyle = '#6a4a2a'; x.beginPath(); x.arc(px, py, 7, 0, 7); x.fill(); } });
  shelves('cigs', (x, y, h) => row(x, y + 30, h - 30, 14, 16, (x, px, py, w, hh) => { x.fillStyle = r() < 0.5 ? '#f4f2ee' : '#c8202a'; x.fillRect(px, py, w, hh); x.fillStyle = '#c8a24a'; x.fillRect(px, py + 6, w, 4); }), '#2a2420');
  shelves('hair', (x, y, h) => row(x, y + 30, h - 30, 16, 24, (x, px, py, w, hh) => bottle(x, px, py, w, hh, hsl(r() * 360, 30, 30), '#eee')), '#f2efe8');
  shelves('polish', (x, y, h) => row(x, y + 70, h - 70, 12, 13, (x, px, py, w, hh) => { x.fillStyle = hsl(330 + r() * 60, 70, 30 + r() * 40); x.fillRect(px, py + 14, w, hh - 14); x.fillStyle = '#222'; x.fillRect(px + 3, py, w - 6, 14); }), '#f2efe8');
  // eight paintings for walls (abstract and landscapes), each filling its cell
  for (let k = 0; k < 8; k++) cell('art' + k, x => {
    const t = k % 4;
    if (t === 0) { const g = x.createLinearGradient(0, 0, 0, S); g.addColorStop(0, hsl(200 + r() * 30, 40, 70)); g.addColorStop(0.6, hsl(30, 50, 80)); g.addColorStop(1, hsl(100, 30, 40)); x.fillStyle = g; x.fillRect(0, 0, S, S); x.fillStyle = hsl(120, 25, 30); x.beginPath(); x.moveTo(0, 170); for (let px = 0; px <= S; px += 16) x.lineTo(px, 150 + Math.sin(px * 0.03 + k) * 20); x.lineTo(S, S); x.lineTo(0, S); x.fill(); }
    else if (t === 1) { x.fillStyle = hsl(r() * 360, 20, 85); x.fillRect(0, 0, S, S); for (let q = 0; q < 6; q++) { x.fillStyle = hsl(r() * 360, 60, 30 + r() * 40, 0.85); x.fillRect(r() * 180, r() * 180, 40 + r() * 100, 40 + r() * 100); } }
    else if (t === 2) { x.fillStyle = '#1a1a22'; x.fillRect(0, 0, S, S); for (let q = 0; q < 5; q++) { x.strokeStyle = hsl(r() * 360, 70, 60); x.lineWidth = 6 + r() * 12; x.beginPath(); x.arc(r() * S, r() * S, 30 + r() * 90, 0, Math.PI * (0.5 + r())); x.stroke(); } }
    else { x.fillStyle = '#e9e1cf'; x.fillRect(0, 0, S, S); x.fillStyle = hsl(r() * 40, 30, 30); x.beginPath(); x.ellipse(128, 120, 50, 64, 0, 0, 7); x.fill(); x.fillStyle = hsl(r() * 40, 20, 20); x.fillRect(60, 170, 136, 86); }
    x.strokeStyle = 'rgba(0,0,0,0.15)'; x.lineWidth = 2; x.strokeRect(1, 1, S - 2, S - 2); noise(x, S, S, r, 8);
  });
  return C;
}

/* ------------------------------------------------------------------------------------------------ the room's own lettering
   A canvas per interior (512 × 256 cells, 4 rows): the business's name for its back-wall sign, a menu or price board, the
   hours card, a floor directory or a lift's floor numbers. Disposed with the interior. */
export function paintLettering(items, fonts = {}) {
  const H = 128, c = canvas(1024, H * items.length), x = c.getContext('2d');
  items.forEach((it, i) => {
    const y = i * H; x.save(); x.translate(0, y); x.beginPath(); x.rect(0, 0, 1024, H); x.clip();
    x.fillStyle = it.bg || '#1a1a1a'; x.fillRect(0, 0, 1024, H);
    if (it.kind === 'menu') {   // a chalk board: a heading and prices
      x.fillStyle = '#e9e6dc'; x.font = `bold 26px ${fonts.serif || 'Georgia,serif'}`; x.fillText(it.title || 'MENU', 20, 32);
      x.font = `18px ${fonts.sans || 'sans-serif'}`; (it.lines || []).slice(0, 8).forEach((l, k) => { const cx = k < 4 ? 20 : 530, cy = 58 + (k % 4) * 18; x.fillText(l[0], cx, cy); x.fillText(l[1], cx + 400, cy); });
    } else if (it.kind === 'hours') {
      x.fillStyle = '#f4f2ec'; x.fillRect(0, 0, 1024, H); x.fillStyle = '#222'; x.font = `bold 22px ${fonts.sans || 'sans-serif'}`; x.fillText(it.title || 'HOURS', 20, 30); x.font = `16px ${fonts.sans || 'sans-serif'}`; (it.lines || []).slice(0, 5).forEach((l, k) => x.fillText(l, 20, 54 + k * 18));
    } else {
      x.fillStyle = it.fg || '#f2d27a'; let size = 86; const f = it.font || fonts.serif || 'Georgia,serif';
      do { x.font = `${it.weight || 'bold'} ${size}px ${f}`; size -= 4; } while (x.measureText(it.text).width > 980 && size > 20);
      x.textBaseline = 'middle'; x.textAlign = 'center'; x.fillText(it.text, 512, H / 2 + 4);
      if (it.rule) { x.fillRect(120, H - 16, 784, 3); x.fillRect(120, 12, 784, 3); }
    }
    x.restore();
  });
  return c;
}
