// THE CITY'S SIGNS — the painters: every sign face, awning, neon, poster and advert is drawn at run time with canvas 2D
// onto atlas pages (signs.js Atlas), in the fonts of signs/fonts/. Also the emblems (simple invented pictures, kept as
// strokes so the same drawing makes a neon tube), the text fitting that the legibility rule checks, and the shop interiors.
import { FONTS, STYLES } from './kinds.js';

// ---------------------------------------------------------------- small helpers
export function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
export function rgba(h, a = 1) { const [r, g, b] = hexRgb(h); return `rgba(${r},${g},${b},${a})`; }
export function shade(h, k) {   // k < 0 darker, > 0 lighter
  const c = hexRgb(h).map(v => k < 0 ? v * (1 + k) : v + (255 - v) * k);
  return '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}
export function lum(h) { const [r, g, b] = hexRgb(h); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; }
export const fontCss = (key, px) => { const f = FONTS[key] || FONTS.oswald; return `${f.weight || 400} ${Math.max(1, px).toFixed(2)}px "${f.family}", sans-serif`; };
function rr(ctx, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
// a cheap seeded random for painting
export function prng(seed) { let a = seed >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---------------------------------------------------------------- TEXT FITTING (the legibility rule reads its log)
const capCache = new Map();
function capOf(ctx, key) {   // the height of a capital H at 100 px in this font
  if (capCache.has(key)) return capCache.get(key);
  ctx.save(); ctx.font = fontCss(key, 100); ctx.letterSpacing = '0px'; const m = ctx.measureText('H'); ctx.restore();
  const v = m.actualBoundingBoxAscent || 70; capCache.set(key, v); return v;
}
// Fit one line into maxW × maxH px. → { px, w, asc, desc, left, cap (cap height px), text, key, track }
export function fitLine(ctx, text, key, maxW, maxH, o = {}) {
  const track = o.track || 0;
  ctx.save(); ctx.font = fontCss(key, 100); ctx.letterSpacing = (track * 100).toFixed(1) + 'px';
  const m = ctx.measureText(text); ctx.restore();
  const asc = Math.max(m.actualBoundingBoxAscent, 1), desc = Math.max(m.actualBoundingBoxDescent, 0);
  const left = m.actualBoundingBoxLeft, w = Math.max(m.width - track * 100, m.actualBoundingBoxLeft + m.actualBoundingBoxRight, 1);
  let s = Math.min(maxW / w, maxH / (asc + desc));
  if (o.maxPx) s = Math.min(s, o.maxPx / 100);
  return { px: 100 * s, w: w * s, asc: asc * s, desc: desc * s, left: left * s, cap: capOf(ctx, key) * s, text, key, track };
}
// Draw a fitted line centred on (cx, cy) with a treatment. pal: { fg, accent, bg, glow }
export function drawLine(ctx, f, cx, cy, fx, pal, o = {}) {
  ctx.save();
  ctx.font = fontCss(f.key, f.px); ctx.letterSpacing = (f.track * f.px).toFixed(2) + 'px'; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  const x = cx - f.w / 2 + f.left, y = cy + (f.asc - f.desc) / 2;
  const t = f.text;
  if (fx === 'gilt') {
    const g = ctx.createLinearGradient(0, y - f.asc, 0, y + f.desc);
    g.addColorStop(0, '#fff4c4'); g.addColorStop(0.45, '#d8a940'); g.addColorStop(0.55, '#a87a24'); g.addColorStop(1, '#f2d482');
    ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(1.5, f.px * 0.07); ctx.strokeStyle = 'rgba(20,12,4,0.95)'; ctx.strokeText(t, x + f.px * 0.03, y + f.px * 0.03);
    ctx.strokeText(t, x, y); ctx.fillStyle = g; ctx.fillText(t, x, y);
  } else if (fx === 'shadow') {
    ctx.fillStyle = o.shadow || 'rgba(0,0,0,0.38)'; ctx.fillText(t, x + Math.max(1, f.px * 0.045), y + Math.max(1, f.px * 0.045));
    ctx.fillStyle = pal.fg; ctx.fillText(t, x, y);
  } else if (fx === 'outline') {
    ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(2, f.px * 0.12); ctx.strokeStyle = pal.accent; ctx.strokeText(t, x, y);
    ctx.fillStyle = pal.fg; ctx.fillText(t, x, y);
  } else if (fx === 'neon') {
    neonText(ctx, t, x, y, f, pal.glow || pal.fg, false);
  } else if (fx === 'faded') {
    ctx.globalAlpha = o.alpha ?? 0.7; ctx.fillStyle = pal.fg; ctx.fillText(t, x, y);
  } else { ctx.fillStyle = pal.fg; ctx.fillText(t, x, y); }
  ctx.restore();
  return { x0: cx - f.w / 2, x1: cx + f.w / 2, y0: y - f.asc, y1: y + f.desc };
}
// Neon lettering: a coloured tube with a pale hot core (the glow itself is the halo layer: drawn by halo=true).
export function neonText(ctx, t, x, y, f, col, halo) {
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (halo) {
    ctx.shadowColor = col; ctx.shadowBlur = f.px * 0.35; ctx.strokeStyle = col; ctx.lineWidth = f.px * 0.12; ctx.strokeText(t, x, y); ctx.fillStyle = col; ctx.fillText(t, x, y);
    ctx.shadowBlur = f.px * 0.7; ctx.strokeText(t, x, y);
    return;
  }
  ctx.strokeStyle = shade(col, -0.25); ctx.lineWidth = Math.max(1.5, f.px * 0.05); ctx.strokeText(t, x, y);
  ctx.fillStyle = col; ctx.fillText(t, x, y);
  ctx.globalAlpha = 0.75; ctx.lineWidth = Math.max(0.8, f.px * 0.018); ctx.strokeStyle = shade(col, 0.75); ctx.strokeText(t, x, y); ctx.globalAlpha = 1;
}
// Fit a name into a box: one line if the cap height stays above minCapPx, else two lines, else the short name. Logged.
export function fitName(ctx, b, key, W, H, o = {}) {
  const minCap = o.minCapPx || 14, track = o.track || 0;
  const tries = [];
  const t1 = o.upper ? b.name.toUpperCase() : b.name;
  tries.push([t1]);
  const words = t1.split(' ');
  if (words.length > 1 && !o.oneLine) { let best = null; for (let i = 1; i < words.length; i++) { const a = words.slice(0, i).join(' '), c = words.slice(i).join(' '); const d = Math.abs(a.length - c.length); if (!best || d < best.d) best = { d, l: [a, c] }; } tries.push(best.l); }
  if (b.shortName && b.shortName !== b.name) tries.push([o.upper ? b.shortName.toUpperCase() : b.shortName]);
  let pick = null;
  for (const lines of tries) {
    const lh = H / lines.length * (lines.length > 1 ? 0.92 : 1);
    const fits = lines.map(l => fitLine(ctx, l, key, W, lh, { track, maxPx: o.maxPx }));
    const px = Math.min(...fits.map(f => f.px));
    const ff = lines.map(l => fitLine(ctx, l, key, W, lh, { track, maxPx: px }));
    const cap = Math.min(...ff.map(f => f.cap));
    const cand = { lines: ff, cap, lh };
    if (cap >= minCap) { pick = cand; break; }
    if (!pick || cap > pick.cap) pick = cand;
  }
  return pick;
}
export function drawFitted(ctx, fit, cx, cy, fx, pal, o) {
  const n = fit.lines.length, boxes = [];
  for (let i = 0; i < n; i++) boxes.push(drawLine(ctx, fit.lines[i], cx, cy + (i - (n - 1) / 2) * fit.lh, fx, pal, o));
  return { x0: Math.min(...boxes.map(b => b.x0)), x1: Math.max(...boxes.map(b => b.x1)), y0: Math.min(...boxes.map(b => b.y0)), y1: Math.max(...boxes.map(b => b.y1)) };
}

// ---------------------------------------------------------------- EMBLEMS: strokes in a -1..1 box (y down). Closed strokes may be filled.
const C = (cx, cy, r, a0 = 0, a1 = Math.PI * 2, n = 20, ry = r) => { const p = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * ry]); } return p; };
const L = (...p) => ({ p, c: false });
const Z = (...p) => ({ p, c: true });
const ZP = (p) => ({ p, c: true });
const LP = (p) => ({ p, c: false });
const star = (cx, cy, r, k = 0.45, n = 5) => { const p = []; for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, rr2 = i % 2 ? r * k : r; p.push([cx + Math.cos(a) * rr2, cy + Math.sin(a) * rr2]); } return p; };
export const EMBLEMS = {
  cup: () => [Z([-0.6, -0.25], [0.45, -0.25], [0.35, 0.55], [-0.5, 0.55]), LP(C(0.48, 0.12, 0.22, -Math.PI / 2, Math.PI / 2, 10)), L([-0.85, 0.72], [0.7, 0.72]), LP([[-0.25, -0.45], [-0.15, -0.62], [-0.25, -0.8]]), LP([[0.05, -0.45], [0.15, -0.62], [0.05, -0.8]])],
  glass: () => [Z([-0.7, -0.7], [0.7, -0.7], [0, 0.05]), L([0, 0.05], [0, 0.7]), L([-0.4, 0.75], [0.4, 0.75]), LP(C(0.38, -0.75, 0.12, 0, Math.PI * 2, 10)), L([0.05, -0.45], [0.45, -0.95])],
  fish: () => [ZP([...C(-0.1, 0, 0.62, -2.5, 2.5, 18, 0.38), [-0.95, 0.4], [-0.95, -0.4]]), LP(C(0.25, -0.08, 0.06, 0, 6.3, 8))],
  star: () => [ZP(star(0, 0, 0.9))],
  pizza: () => [Z([0, -0.9], [0.75, 0.6], [-0.75, 0.6]), LP(C(0, -0.9, 1.5, Math.PI / 2 - 0.46, Math.PI / 2 + 0.46, 10)), LP(C(0, 0.15, 0.13, 0, 6.3, 8)), LP(C(-0.25, 0.4, 0.1, 0, 6.3, 8)), LP(C(0.27, 0.38, 0.1, 0, 6.3, 8))],
  scissors: () => [LP(C(-0.45, 0.5, 0.25, 0, 6.3, 12)), LP(C(0.45, 0.5, 0.25, 0, 6.3, 12)), L([-0.3, 0.3], [0.45, -0.9]), L([0.3, 0.3], [-0.45, -0.9])],
  key: () => [LP(C(-0.5, 0, 0.35, 0, 6.3, 14)), L([-0.15, 0], [0.9, 0]), L([0.6, 0], [0.6, 0.3]), L([0.8, 0], [0.8, 0.25])],
  book: () => [Z([-0.85, -0.6], [0, -0.45], [0, 0.75], [-0.85, 0.6]), Z([0.85, -0.6], [0, -0.45], [0, 0.75], [0.85, 0.6])],
  note: () => [LP(C(-0.45, 0.55, 0.25, 0, 6.3, 12, 0.19)), LP(C(0.45, 0.4, 0.25, 0, 6.3, 12, 0.19)), L([-0.22, 0.5], [-0.22, -0.75], [0.68, -0.9], [0.68, 0.35])],
  flower: () => { const s = []; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; s.push(LP(C(Math.cos(a) * 0.45, Math.sin(a) * 0.45 - 0.15, 0.28, 0, 6.3, 10))); } s.push(LP(C(0, -0.15, 0.2, 0, 6.3, 8))); s.push(L([0, 0.3], [0, 0.95])); return s; },
  wave: () => [LP(C(-0.2, 0.2, 0.7, Math.PI, Math.PI * 1.85, 14)), LP([[0.37, -0.25], [0.15, -0.2], [0.05, 0.05], [0.25, 0.2]]), L([-0.95, 0.55], [-0.5, 0.45], [0, 0.6], [0.5, 0.45], [0.95, 0.6])],
  sun: () => { const s = [LP(C(0, 0, 0.42, 0, 6.3, 18))]; for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; s.push(L([Math.cos(a) * 0.58, Math.sin(a) * 0.58], [Math.cos(a) * 0.92, Math.sin(a) * 0.92])); } return s; },
  palm: () => [LP([[0.05, 0.95], [0.1, 0.4], [0.05, -0.1], [-0.05, -0.45]]), LP([[-0.05, -0.45], [-0.5, -0.6], [-0.9, -0.35]]), LP([[-0.05, -0.45], [0.4, -0.65], [0.85, -0.4]]), LP([[-0.05, -0.45], [-0.3, -0.85], [-0.65, -0.95]]), LP([[-0.05, -0.45], [0.25, -0.85], [0.55, -0.95]]), LP([[-0.05, -0.45], [-0.55, -0.2], [-0.7, 0.1]]), LP([[-0.05, -0.45], [0.45, -0.2], [0.65, 0.1]])],
  anchor: () => [LP(C(0, -0.72, 0.16, 0, 6.3, 10)), L([0, -0.56], [0, 0.85]), L([-0.4, -0.3], [0.4, -0.3]), LP(C(0, 0.25, 0.65, 0.15, Math.PI - 0.15, 14))],
  tooth: () => [ZP([[-0.6, -0.7], [-0.2, -0.8], [0, -0.65], [0.2, -0.8], [0.6, -0.7], [0.65, -0.2], [0.45, 0.2], [0.35, 0.85], [0.1, 0.85], [0, 0.35], [-0.1, 0.85], [-0.35, 0.85], [-0.45, 0.2], [-0.65, -0.2]])],
  diamond: () => [Z([-0.8, -0.3], [-0.45, -0.75], [0.45, -0.75], [0.8, -0.3], [0, 0.85]), L([-0.8, -0.3], [0.8, -0.3]), L([-0.2, -0.75], [0, 0.85], [0.2, -0.75])],
  shoe: () => [ZP([[-0.85, 0.45], [-0.85, -0.45], [-0.45, -0.45], [-0.3, -0.05], [0.4, 0.1], [0.85, 0.25], [0.85, 0.45]])],
  car: () => [ZP([[-0.95, 0.35], [-0.9, 0.0], [-0.55, -0.05], [-0.3, -0.45], [0.35, -0.45], [0.6, -0.05], [0.92, 0.05], [0.95, 0.35]]), LP(C(-0.5, 0.38, 0.18, 0, 6.3, 10)), LP(C(0.5, 0.38, 0.18, 0, 6.3, 10))],
  fuel: () => [Z([-0.6, -0.8], [0.25, -0.8], [0.25, 0.85], [-0.6, 0.85]), Z([-0.45, -0.6], [0.1, -0.6], [0.1, -0.2], [-0.45, -0.2]), LP([[0.25, -0.3], [0.55, -0.3], [0.6, 0.5], [0.8, 0.5], [0.8, -0.5], [0.6, -0.75]])],
  moon: () => [ZP([...C(0, 0, 0.8, Math.PI * 0.35, Math.PI * 1.65, 18), ...C(0.38, 0, 0.62, Math.PI * 1.45, Math.PI * 0.55, 14).slice(1)]), ZP(star(0.55, -0.5, 0.22))],
  wheat: () => { const s = [L([0, 0.95], [0, -0.9])]; for (let i = 0; i < 4; i++) { const y = -0.7 + i * 0.35; s.push(LP(C(-0.2, y, 0.2, 0, 6.3, 8, 0.12))); s.push(LP(C(0.2, y, 0.2, 0, 6.3, 8, 0.12))); } return s; },
  cone: () => [Z([-0.45, -0.1], [0.45, -0.1], [0, 0.95]), LP(C(0, -0.25, 0.48, Math.PI, Math.PI * 2, 12)), LP(C(0, -0.6, 0.32, Math.PI, Math.PI * 2, 10))],
  cross: () => [Z([-0.3, -0.85], [0.3, -0.85], [0.3, -0.3], [0.85, -0.3], [0.85, 0.3], [0.3, 0.3], [0.3, 0.85], [-0.3, 0.85], [-0.3, 0.3], [-0.85, 0.3], [-0.85, -0.3], [-0.3, -0.3])],
  wrench: () => [LP([[-0.75, 0.75], [0.3, -0.3]]), LP(C(0.45, -0.45, 0.3, Math.PI * 0.9, Math.PI * 2.6, 14))],
  heart: () => [ZP([[0, 0.85], ...C(-0.4, -0.3, 0.42, Math.PI * 0.75, Math.PI * 2, 12), ...C(0.4, -0.3, 0.42, Math.PI, Math.PI * 2.25, 12)])],
  crown: () => [Z([-0.85, 0.6], [-0.85, -0.5], [-0.4, 0.0], [0, -0.75], [0.4, 0.0], [0.85, -0.5], [0.85, 0.6])],
  bolt: () => [Z([0.15, -0.95], [-0.55, 0.15], [-0.05, 0.15], [-0.2, 0.95], [0.55, -0.2], [0.05, -0.2])],
  mask: () => [ZP([[-0.75, -0.6], [0.75, -0.6], [0.7, 0.1], [0.4, 0.6], [0, 0.8], [-0.4, 0.6], [-0.7, 0.1]]), LP(C(-0.32, -0.15, 0.14, 0, 6.3, 8)), LP(C(0.32, -0.15, 0.14, 0, 6.3, 8)), LP(C(0, 0.15, 0.3, 0.3, Math.PI - 0.3, 8))],
  ticket: () => [ZP([[-0.9, -0.5], [0.9, -0.5], [0.9, -0.15], ...C(0.9, 0, 0.15, -Math.PI / 2, -Math.PI * 1.5, 6, 0.15).slice(1, -1), [0.9, 0.15], [0.9, 0.5], [-0.9, 0.5], [-0.9, 0.15], [-0.9, -0.15]]), L([-0.5, -0.5], [-0.5, 0.5])],
  lens: () => [LP(C(0, 0, 0.8, 0, 6.3, 20)), LP(C(0, 0, 0.45, 0, 6.3, 16)), LP(C(-0.15, -0.15, 0.12, 0, 6.3, 6))],
  plate: () => [LP(C(0, 0, 0.55, 0, 6.3, 18)), L([-0.85, -0.75], [-0.85, 0.85]), L([-0.95, -0.75], [-0.95, -0.25], [-0.75, -0.25], [-0.75, -0.75]), L([0.85, -0.75], [0.85, 0.85]), LP([[0.85, -0.75], [0.97, -0.3], [0.85, -0.1]])],
  drop: () => [ZP([[0, -0.9], ...C(0, 0.25, 0.55, -0.3, Math.PI + 0.3, 16)])],
  leaf: () => [ZP([[-0.7, 0.7], ...C(0.0, 0.0, 0.95, Math.PI * 0.75, Math.PI * 1.75, 12).map(([x, y]) => [x * 0.75 + 0.05, y * 0.75 - 0.05])]), L([-0.7, 0.7], [0.5, -0.5])],
  bowl: () => [ZP([[-0.9, -0.1], [0.9, -0.1], ...C(0, -0.1, 0.9, 0, Math.PI, 14).slice(1)]), L([-0.3, 0.8], [0.3, 0.8]), L([0.2, -0.95], [0.5, -0.2]), L([0.45, -0.95], [0.65, -0.2])],
  ring: () => [LP(C(0, 0, 0.8, 0, 6.3, 22)), LP(C(0, 0, 0.32, 0, 6.3, 14))],
  orange: () => [LP(C(0, 0.1, 0.75, 0, 6.3, 22)), ZP([[0, -0.6], [0.35, -0.95], [0.55, -0.7]])],
  pig: () => [ZP(C(0, 0.05, 0.8, 0, 6.3, 22, 0.55)), Z([-0.5, -0.4], [-0.35, -0.85], [-0.15, -0.5]), LP(C(0.6, 0.05, 0.12, 0, 6.3, 8)), L([-0.5, 0.55], [-0.5, 0.85]), L([0.4, 0.55], [0.4, 0.85])],
  disc: () => [LP(C(0, 0, 0.9, 0, 6.3, 24)), LP(C(0, 0, 0.6, 0, 6.3, 20)), LP(C(0, 0, 0.15, 0, 6.3, 8))],
  shell: () => { const s = [ZP([[0, 0.8], ...C(0, 0.8, 1.5, -Math.PI * 0.72, -Math.PI * 0.28, 14)])]; for (let i = -2; i <= 2; i++) s.push(L([0, 0.8], [i * 0.33, -0.55])); return s; },
  flag: () => [L([-0.6, 0.95], [-0.6, -0.9]), Z([-0.6, -0.9], [0.75, -0.6], [-0.6, -0.25])],
  wheel: () => { const s = [LP(C(0, 0, 0.85, 0, 6.3, 22)), LP(C(0, 0, 0.12, 0, 6.3, 8))]; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; s.push(L([0, 0], [Math.cos(a) * 0.85, Math.sin(a) * 0.85])); } return s; },
  frame: () => [Z([-0.85, -0.65], [0.85, -0.65], [0.85, 0.65], [-0.85, 0.65]), Z([-0.6, -0.4], [0.6, -0.4], [0.6, 0.4], [-0.6, 0.4]), L([-0.6, 0.4], [-0.1, -0.1], [0.2, 0.2], [0.6, -0.2])],
  hanger: () => [LP(C(0, -0.6, 0.18, Math.PI, Math.PI * 2.6, 10)), Z([0, -0.35], [0.9, 0.45], [-0.9, 0.45])],
  chair: () => [L([-0.4, -0.9], [-0.4, 0.9]), L([-0.4, 0.1], [0.5, 0.1], [0.5, 0.9]), L([-0.4, -0.9], [0.1, -0.9], [0.1, 0.1])],
  pen: () => [Z([-0.7, 0.8], [-0.85, 0.95], [-0.6, 0.5], [0.6, -0.7], [0.75, -0.55], [-0.45, 0.65])],
  hat: () => [ZP([[-0.95, 0.4], [0.95, 0.4], [0.6, 0.2], [0.5, -0.6], [0, -0.45], [-0.5, -0.6], [-0.6, 0.2]]), L([-0.58, 0.05], [0.58, 0.05])],
  paw: () => [ZP(C(0, 0.35, 0.42, 0, 6.3, 16, 0.35)), ZP(C(-0.55, -0.15, 0.16, 0, 6.3, 8, 0.2)), ZP(C(-0.2, -0.5, 0.16, 0, 6.3, 8, 0.2)), ZP(C(0.2, -0.5, 0.16, 0, 6.3, 8, 0.2)), ZP(C(0.55, -0.15, 0.16, 0, 6.3, 8, 0.2))],
  columns: () => [Z([-0.9, -0.45], [0, -0.9], [0.9, -0.45]), L([-0.9, 0.8], [0.9, 0.8]), L([-0.6, -0.35], [-0.6, 0.7]), L([-0.2, -0.35], [-0.2, 0.7]), L([0.2, -0.35], [0.2, 0.7]), L([0.6, -0.35], [0.6, 0.7])],
  shield: () => [ZP([[-0.75, -0.8], [0.75, -0.8], [0.75, 0], ...C(0, 0, 0.75, 0, Math.PI, 12).slice(1)])],
  house: () => [Z([-0.9, -0.05], [0, -0.85], [0.9, -0.05]), Z([-0.65, -0.05], [0.65, -0.05], [0.65, 0.85], [-0.65, 0.85]), Z([-0.15, 0.35], [0.15, 0.35], [0.15, 0.85], [-0.15, 0.85])],
  plane: () => [ZP([[-0.95, 0], [-0.8, -0.1], [0.75, -0.1], [0.95, 0], [0.75, 0.1], [-0.8, 0.1]]), Z([-0.1, -0.08], [0.25, -0.75], [0.35, -0.75], [0.25, -0.08]), Z([-0.1, 0.08], [0.25, 0.75], [0.35, 0.75], [0.25, 0.08]), Z([-0.8, -0.08], [-0.7, -0.4], [-0.6, -0.08])],
  saw: () => [ZP([[-0.9, 0.3], [0.7, -0.3], [0.9, 0.1], [-0.9, 0.6]]), L([-0.9, 0.3], [-0.95, 0.65])],
  spot: () => [Z([-0.9, 0.9], [-0.2, -0.9], [0.1, -0.9]), Z([0.9, 0.9], [0.2, -0.9], [-0.1, -0.9]), ZP(star(0, -0.2, 0.25))],
  lanterns: () => { const s = [L([-0.95, -0.85], [0.95, -0.85])]; for (let i = 0; i < 3; i++) { const x = -0.6 + i * 0.6; s.push(L([x, -0.85], [x, -0.55])); s.push(ZP(C(x, -0.2, 0.22, 0, 6.3, 12, 0.33))); } return s; },
  stripes: () => { const s = []; for (let i = 0; i < 5; i++) s.push(Z([-0.9, -0.9 + i * 0.36], [0.9, -0.9 + i * 0.36], [0.9, -0.72 + i * 0.36], [-0.9, -0.72 + i * 0.36])); return s; },
  bottle: () => [ZP([[-0.18, -0.95], [0.18, -0.95], [0.2, -0.45], [0.4, -0.15], [0.4, 0.9], [-0.4, 0.9], [-0.4, -0.15], [-0.2, -0.45]])],
  waves: () => [LP(C(0, 0.3, 0.3, Math.PI * 1.2, Math.PI * 1.8, 8)), LP(C(0, 0.3, 0.6, Math.PI * 1.2, Math.PI * 1.8, 10)), LP(C(0, 0.3, 0.9, Math.PI * 1.2, Math.PI * 1.8, 12)), ZP(C(0, 0.45, 0.12, 0, 6.3, 8))],
  ball: () => [LP(C(0, 0, 0.85, 0, 6.3, 22)), LP(C(-1.25, 0, 0.75, -0.75, 0.75, 10)), LP(C(1.25, 0, 0.75, Math.PI - 0.75, Math.PI + 0.75, 10))],
  paper: () => [Z([-0.75, -0.9], [0.75, -0.9], [0.75, 0.9], [-0.75, 0.9]), L([-0.55, -0.6], [0.55, -0.6]), L([-0.55, -0.3], [0.55, -0.3]), L([-0.55, 0], [0.05, 0]), L([-0.55, 0.3], [0.05, 0.3]), L([-0.55, 0.6], [0.05, 0.6])],
  heron: () => [LP([[-0.2, 0.95], [-0.1, 0.25]]), LP([[0.1, 0.95], [0.05, 0.25]]), ZP([[-0.55, 0.0], [0.4, 0.3], [0.1, -0.05], [0.15, -0.55], [0.35, -0.8], [0.95, -0.75], [0.35, -0.68], [0.25, -0.5], [0.3, 0.05]])],
  bubble: () => [ZP(C(0, -0.1, 0.75, 0, 6.3, 22)), LP(C(-0.25, -0.35, 0.2, Math.PI, Math.PI * 1.6, 6))],
  ship: () => [ZP([[-0.95, 0.2], [0.95, 0.2], [0.7, 0.65], [-0.75, 0.65]]), Z([-0.6, 0.2], [-0.6, -0.15], [0.5, -0.15], [0.5, 0.2]), Z([-0.15, -0.15], [-0.15, -0.6], [0.2, -0.6], [0.2, -0.15])],
  bus: () => [Z([-0.95, -0.6], [0.95, -0.6], [0.95, 0.5], [-0.95, 0.5]), L([-0.95, -0.1], [0.95, -0.1]), LP(C(-0.55, 0.55, 0.16, 0, 6.3, 8)), LP(C(0.55, 0.55, 0.16, 0, 6.3, 8))],
};
export function emblemStrokes(id) { return (EMBLEMS[id] || EMBLEMS.star)(); }
// Draw an emblem centred at (cx, cy) of half-size s. mode 'fill' | 'line' | 'neon' | 'halo'
export function drawEmblem(ctx, id, cx, cy, s, col, mode = 'fill', o = {}) {
  const strokes = emblemStrokes(id);
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const lw = (o.lw || 0.09) * s;
  for (const st of strokes) {
    ctx.beginPath(); st.p.forEach(([x, y], i) => i ? ctx.lineTo(cx + x * s, cy + y * s) : ctx.moveTo(cx + x * s, cy + y * s)); if (st.c) ctx.closePath();
    if (mode === 'fill') { if (st.c) { ctx.fillStyle = col; ctx.fill(); if (o.edge) { ctx.strokeStyle = o.edge; ctx.lineWidth = lw * 0.6; ctx.stroke(); } } else { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.stroke(); } }
    else if (mode === 'line') { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.stroke(); }
    else if (mode === 'neon') { ctx.strokeStyle = shade(col, -0.2); ctx.lineWidth = lw * 1.25; ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.stroke(); ctx.strokeStyle = shade(col, 0.75); ctx.lineWidth = lw * 0.35; ctx.stroke(); }
    else if (mode === 'halo') { ctx.shadowColor = col; ctx.shadowBlur = s * 0.5; ctx.strokeStyle = col; ctx.lineWidth = lw * 2.5; ctx.stroke(); }
  }
  ctx.restore();
}

// ---------------------------------------------------------------- SURFACES
function grain(ctx, w, h, r, alpha = 0.06, n = 0) {   // a light paint/wood grain so panels are not flat
  ctx.save(); ctx.globalAlpha = alpha;
  const N = n || Math.round(w * h / 90);
  for (let i = 0; i < N; i++) { ctx.fillStyle = r() < 0.5 ? '#000' : '#fff'; ctx.fillRect(r() * w, r() * h, 1 + r() * 2.5, 1); }
  ctx.restore();
}
function weather(ctx, w, h, r, k = 0.12) {   // grime at the bottom edge, sun fade at the top
  ctx.save();
  let g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, `rgba(255,255,255,${k * 0.6})`); g.addColorStop(0.3, 'rgba(255,255,255,0)'); g.addColorStop(0.8, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(20,14,8,${k})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = k * 0.6; for (let i = 0; i < 6; i++) { const x = r() * w; const gg = ctx.createLinearGradient(x, 0, x, h); gg.addColorStop(0, 'rgba(30,20,10,0)'); gg.addColorStop(1, 'rgba(30,20,10,0.5)'); ctx.fillStyle = gg; ctx.fillRect(x, h * 0.5, 1 + r() * 2, h * 0.5); }
  ctx.restore();
}

// ---------------------------------------------------------------- SIGN FACES. Each takes (ctx, w, h, b, o) in px and returns
// { fits: [{ text, capPx }] , bbox } so the caller logs legibility. b: the business. o.D: px per metre.
const pal = b => ({ fg: b.scheme.fg, accent: b.scheme.accent, bg: b.scheme.bg, glow: b.scheme.neon });

// A fascia: 'painted' (board with a moulded border), 'enamel', 'gilt-glass' (black glass, gilt letters), 'box' (a lit
// lightbox: pale face, coloured letters), 'channel' (letters only, transparent), 'band' (a plain painted band, strip malls).
export function paintFascia(ctx, w, h, b, o) {
  const r = prng(b.seed ^ 0x51);
  const st = STYLES[b.style], key = st.font, p = pal(b);
  const v = o.variant;
  let fx = st.fx === 'neon' ? 'shadow' : st.fx;
  if (v === 'channel') {
    const f = fitName(ctx, b, key, w * 0.96, h * 0.9, { upper: st.upper, track: st.track, minCapPx: o.minCapPx });
    const bb = drawFitted(ctx, f, w / 2, h / 2, 'plain', { fg: o.letter || p.fg, accent: p.accent });
    return { fits: [{ text: f.lines.map(l => l.text).join(' / '), capPx: f.cap }], bbox: bb };
  }
  // the panel
  let bg = p.bg, fg = p.fg;
  if (v === 'gilt-glass') { bg = '#0c0c0e'; fx = 'gilt'; }
  if (v === 'box') { bg = lum(p.bg) > 0.7 ? p.bg : shade(p.bg, 0.82); fg = lum(p.bg) > 0.7 ? p.fg : p.bg; if (lum(fg) > 0.75) fg = p.accent; fx = 'plain'; }
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  if (v === 'gilt-glass') { const g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, 'rgba(255,255,255,0.10)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,0.05)'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); }
  else if (v !== 'box') grain(ctx, w, h, r, 0.05);
  const m = Math.max(3, h * 0.08);
  if (v === 'painted' || v === 'gilt-glass') {   // a double rule inside the edge, corner flourishes
    ctx.strokeStyle = v === 'gilt-glass' ? '#c9a04a' : p.accent; ctx.lineWidth = Math.max(1.5, h * 0.035); ctx.strokeRect(m, m, w - 2 * m, h - 2 * m);
    ctx.lineWidth = Math.max(1, h * 0.015); ctx.strokeRect(m * 1.8, m * 1.8, w - 3.6 * m, h - 3.6 * m);
  } else if (v === 'enamel') { ctx.fillStyle = p.accent; ctx.fillRect(0, 0, w, m); ctx.fillRect(0, h - m, w, m); rr(ctx, m * 0.5, m * 0.5, w - m, h - m, h * 0.2); ctx.strokeStyle = p.fg; ctx.lineWidth = Math.max(1, h * 0.03); ctx.stroke(); }
  else if (v === 'band') { ctx.fillStyle = shade(bg, -0.25); ctx.fillRect(0, h - m * 0.8, w, m * 0.8); }
  // emblems either side when the board is wide enough
  let pad = m * 2.6;
  const wantEmb = b.emblem && w / h > 5.5 && v !== 'box';
  if (wantEmb) { const s = h * 0.27; drawEmblem(ctx, b.emblem, pad + s, h / 2, s, v === 'gilt-glass' ? '#d9b15c' : p.accent, 'fill'); drawEmblem(ctx, b.emblem, w - pad - s, h / 2, s, v === 'gilt-glass' ? '#d9b15c' : p.accent, 'fill'); pad += s * 2.6; }
  const hasTag = b.tagline && h > 40 && v !== 'box';
  const nameH = (h - 2 * m * 1.8) * (hasTag ? 0.68 : 0.82);
  const f = fitName(ctx, b, key, w - 2 * pad, nameH, { upper: st.upper, track: st.track, minCapPx: o.minCapPx });
  const cy = hasTag ? h * 0.44 : h / 2;
  const bb = drawFitted(ctx, f, w / 2, cy, fx, { fg, accent: p.accent }, { shadow: rgba(shade(bg, -0.6), 0.55) });
  const fits = [{ text: f.lines.map(l => l.text).join(' / '), capPx: f.cap }];
  if (hasTag) { const tf = fitLine(ctx, b.tagline.toUpperCase(), 'oswald', w * 0.5, h * 0.13, { track: 0.15 }); drawLine(ctx, tf, w / 2, h * 0.82, 'plain', { fg: v === 'gilt-glass' ? '#c9a04a' : shade(fg, -0.1) }); }
  if (v !== 'gilt-glass' && v !== 'box') weather(ctx, w, h, r, 0.1);
  return { fits, bbox: bb };
}
// A projecting blade sign face (both faces use it). shape: rect | round | oval | arch | shield | flag.
export function paintBlade(ctx, w, h, b, o) {
  const st = STYLES[b.style], p = pal(b), r = prng(b.seed ^ 0xb1);
  const lit = o.lit;
  ctx.fillStyle = lit ? shade(p.bg, 0.15) : p.bg; ctx.fillRect(0, 0, w, h);
  grain(ctx, w, h, r, 0.05);
  const m = Math.max(3, Math.min(w, h) * 0.07);
  ctx.strokeStyle = p.accent; ctx.lineWidth = Math.max(2, Math.min(w, h) * 0.04);
  if (o.shape === 'oval') { ctx.beginPath(); ctx.ellipse(w / 2, h / 2, w / 2 - m, h / 2 - m, 0, 0, Math.PI * 2); ctx.stroke(); }
  else if (o.shape === 'arch') { ctx.beginPath(); ctx.moveTo(m, h - m); ctx.lineTo(m, w / 2); ctx.arc(w / 2, w / 2, w / 2 - m, Math.PI, 0); ctx.lineTo(w - m, h - m); ctx.closePath(); ctx.stroke(); }
  else { ctx.strokeRect(m, m, w - 2 * m, h - 2 * m); }
  const fits = [];
  const vertical = h > w * 1.6;
  const em = b.emblem && (o.shape === 'oval' || o.shape === 'arch' || o.shape === 'shield' || !vertical) && (vertical || (b.shortName || b.name).length <= 10);
  let top = m * 2, bottom = h - m * 2;
  if (em && vertical) { const s = w * 0.26; drawEmblem(ctx, b.emblem, w / 2, top + s * 1.2, s, p.accent, 'fill'); top += s * 2.6; }
  let label = (o.text || b.label).toUpperCase();
  if (vertical && (label.length > 9 || /\s/.test(label))) { const w1 = label.split(/\s+/)[0]; const sn = (b.shortName || '').toUpperCase(); label = w1.length >= 3 && w1.length <= 9 && !/^(THE|LE|LA)$/.test(w1) ? w1 : (sn.length <= 9 && !/\s/.test(sn) ? sn : label); }
  if (vertical && (label.length > 9 || /\s/.test(label))) {   // a long name runs up the blade
    const f = fitName(ctx, { name: b.shortName || b.name, shortName: b.label }, st.font, (bottom - top) * 0.96, w - 4 * m, { upper: st.upper, minCapPx: o.minCapPx, oneLine: true });
    ctx.save(); ctx.translate(w / 2, (top + bottom) / 2); ctx.rotate(-Math.PI / 2); drawFitted(ctx, f, 0, 0, st.fx === 'neon' ? 'shadow' : st.fx, { fg: p.fg, accent: p.accent }); ctx.restore();
    fits.push({ text: f.lines.map(l => l.text).join(' / '), capPx: f.cap });
  } else if (vertical) {   // the letters stacked
    const n = label.length, cell = (bottom - top) / n;
    let cap = 1e9;
    for (let i = 0; i < n; i++) { const f = fitLine(ctx, label[i], 'oswald', w * 0.6, cell * 0.86); f.px = Math.min(f.px, w * 0.75); const g = fitLine(ctx, label[i], 'oswald', w * 0.6, cell * 0.86, { maxPx: Math.min(f.px, cell * 1.0) }); cap = Math.min(cap, g.cap); drawLine(ctx, g, w / 2, top + cell * (i + 0.5), 'shadow', { fg: p.fg, accent: p.accent }); }
    fits.push({ text: label, capPx: cap });
  } else {
    const f = fitName(ctx, { name: o.text || b.shortName || b.name, shortName: b.label }, st.font, w - 4 * m, (bottom - top) * (em && !vertical ? 0.5 : 0.8), { upper: st.upper, minCapPx: o.minCapPx });
    const cy = em && !vertical ? h * 0.66 : (top + bottom) / 2;
    if (em && !vertical) drawEmblem(ctx, b.emblem, w / 2, h * 0.3, Math.min(w, h) * 0.17, p.accent, 'fill');
    drawFitted(ctx, f, w / 2, cy, st.fx === 'neon' ? 'shadow' : st.fx, { fg: p.fg, accent: p.accent });
    fits.push({ text: f.lines.map(l => l.text).join(' / '), capPx: f.cap });
  }
  weather(ctx, w, h, r, 0.12);
  return { fits };
}
// Gold-leaf or white lettering on the shop glass: the name on an arc, a second line, a rule. Transparent ground.
export function paintWindowLettering(ctx, w, h, b, o) {
  const st = STYLES[b.style], p = pal(b);
  const key = ['gilt-serif', 'fat-serif', 'deco', 'script'].includes(b.style) ? st.font : 'playfair';
  const fx = o.white ? 'plain' : 'gilt';
  const f = fitName(ctx, b, key, w * 0.92, h * 0.5, { upper: st.upper || key === 'limelight', minCapPx: o.minCapPx, oneLine: true });
  const line = f.lines[0];
  // the arc: each letter set along a shallow curve
  ctx.save(); ctx.font = fontCss(line.key, line.px); ctx.letterSpacing = '0px'; ctx.textBaseline = 'alphabetic';
  const total = ctx.measureText(line.text).width, R = Math.max(w * 1.6, total * 1.2), cy = h * 0.55 + R;
  let a = -total / R / 2;
  for (const ch of line.text) {
    const cw = ctx.measureText(ch).width; const ac = a + cw / R / 2;
    ctx.save(); ctx.translate(w / 2 + Math.sin(ac) * R, cy - Math.cos(ac) * R); ctx.rotate(ac);
    if (fx === 'gilt') { const g = ctx.createLinearGradient(0, -line.asc, 0, 0); g.addColorStop(0, '#fff2c0'); g.addColorStop(0.5, '#d4a23c'); g.addColorStop(1, '#f6d98a'); ctx.lineWidth = Math.max(1.5, line.px * 0.08); ctx.strokeStyle = '#1a1208'; ctx.strokeText(ch, -cw / 2, 0); ctx.fillStyle = g; }
    else { ctx.lineWidth = Math.max(1, line.px * 0.05); ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.strokeText(ch, -cw / 2, 0); ctx.fillStyle = '#fbf8f0'; }
    ctx.fillText(ch, -cw / 2, 0); ctx.restore();
    a += cw / R;
  }
  ctx.restore();
  const fits = [{ text: line.text, capPx: f.cap }];
  const sub = (b.tagline || b.label).toUpperCase();
  const sf = fitLine(ctx, sub, 'oswald', w * 0.55, h * 0.13, { track: 0.18 });
  drawLine(ctx, sf, w / 2, h * 0.75, fx === 'gilt' ? 'gilt' : 'plain', { fg: '#fbf8f0' });
  ctx.strokeStyle = fx === 'gilt' ? '#c9982f' : 'rgba(250,248,240,0.9)'; ctx.lineWidth = Math.max(1, h * 0.012);
  ctx.beginPath(); ctx.moveTo(w * 0.3, h * 0.88); ctx.lineTo(w * 0.7, h * 0.88); ctx.stroke();
  return { fits };
}
// Vinyl decals for the lower glass: two or three words lines, white or the scheme's accent.
export function paintDecals(ctx, w, h, b, o) {
  const lines = b.decals.slice(0, 3), col = o.col || '#ffffff', n = lines.length;
  let cap = 1e9;
  for (let i = 0; i < n; i++) { const f = fitLine(ctx, lines[i], i === 0 ? 'bebas' : 'oswald', w * 0.95, h / n * 0.7, { track: 0.06 }); cap = Math.min(cap, f.cap); drawLine(ctx, f, w / 2, h * (i + 0.5) / n, 'shadow', { fg: col }, { shadow: 'rgba(0,0,0,0.35)' }); }
  return { fits: [{ text: lines.join(' / '), capPx: cap, minor: true }] };
}
// The opening hours on the door glass (12-hour lines from signs.js hoursText), white on a dark band.
export function paintHours(ctx, w, h, b) {
  ctx.fillStyle = 'rgba(15,15,18,0.82)'; rr(ctx, 0, 0, w, h, w * 0.06); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = Math.max(1, w * 0.012); rr(ctx, w * 0.04, w * 0.04, w * 0.92, h - w * 0.08, w * 0.05); ctx.stroke();
  const lines = ['HOURS', ...b.hoursLines];
  const n = lines.length, lh = (h * 0.86) / n; let cap = 1e9;
  for (let i = 0; i < n; i++) { const f = fitLine(ctx, lines[i], i ? 'oswald' : 'bebas', w * 0.84, lh * 0.7, { track: i ? 0.02 : 0.2 }); cap = Math.min(cap, f.cap); drawLine(ctx, f, w / 2, h * 0.07 + lh * (i + 0.5), 'plain', { fg: '#ffffff' }); }
  return { fits: [{ text: lines.join(' / '), capPx: cap, minor: true }] };
}
// OPEN in neon (tubes, transparent ground) or its halo; or the CLOSED card that hangs in the door.
export function paintOpen(ctx, w, h, col, halo) {
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const f = fitLine(ctx, 'OPEN', 'monoton', w * 0.78, h * 0.62);
  ctx.font = fontCss('monoton', f.px);
  const x = w / 2 - f.w / 2 + f.left, y = h / 2 + (f.asc - f.desc) / 2;
  if (halo) { neonText(ctx, 'OPEN', x, y, f, col, true); ctx.shadowBlur = h * 0.2; ctx.shadowColor = '#3a7aff'; ctx.strokeStyle = '#3a7aff'; ctx.lineWidth = h * 0.08; rr(ctx, w * 0.04, h * 0.08, w * 0.92, h * 0.84, h * 0.3); ctx.stroke(); }
  else { neonText(ctx, 'OPEN', x, y, f, col, false); ctx.strokeStyle = '#3a7aff'; ctx.lineWidth = Math.max(2, h * 0.045); rr(ctx, w * 0.04, h * 0.08, w * 0.92, h * 0.84, h * 0.3); ctx.stroke(); ctx.strokeStyle = '#d8e6ff'; ctx.lineWidth = Math.max(1, h * 0.015); ctx.stroke(); }
  ctx.restore();
  return { fits: [{ text: 'OPEN', capPx: f.cap }] };
}
export function paintClosed(ctx, w, h) {
  ctx.fillStyle = '#f6f1e4'; rr(ctx, 0, 0, w, h, w * 0.08); ctx.fill(); ctx.strokeStyle = '#b3261e'; ctx.lineWidth = Math.max(2, h * 0.06); rr(ctx, w * 0.06, h * 0.1, w * 0.88, h * 0.8, w * 0.06); ctx.stroke();
  const f = fitLine(ctx, 'CLOSED', 'bebas', w * 0.8, h * 0.55, { track: 0.08 }); drawLine(ctx, f, w / 2, h * 0.52, 'plain', { fg: '#b3261e' });
  return { fits: [{ text: 'CLOSED', capPx: f.cap }] };
}
// A neon sign: the words (and an emblem) as tubes; halo=true draws its glow instead. text lines, a font key.
export function paintNeon(ctx, w, h, b, o) {
  const col = o.col || b.scheme.neon, key = o.font || STYLES[b.style].font, halo = !!o.halo;
  const lines = o.lines;
  const emb = o.emblem ? 0.42 : 0;
  if (o.backing && !halo) { ctx.fillStyle = '#121214'; rr(ctx, 0, 0, w, h, h * 0.08); ctx.fill(); ctx.strokeStyle = '#2a2a2e'; ctx.lineWidth = Math.max(2, h * 0.03); ctx.stroke(); }
  if (o.emblem) drawEmblem(ctx, o.emblem, w * (emb / 2), h / 2, Math.min(w * emb, h) * 0.38, o.embCol || col, halo ? 'halo' : 'neon', { lw: 0.075 });
  const x0 = w * emb, W = w * (1 - emb) * 0.92, n = lines.length; let cap = 1e9;
  for (let i = 0; i < n; i++) {
    const f = fitLine(ctx, lines[i], i === 0 ? key : 'monoton', W, h / n * (i === 0 ? 0.74 : 0.55));
    cap = Math.min(cap, f.cap);
    ctx.save(); ctx.font = fontCss(f.key, f.px); ctx.letterSpacing = '0px';
    const x = x0 + (w - x0) / 2 - f.w / 2 + f.left, y = h * (i + 0.5) / n + (f.asc - f.desc) / 2;
    neonText(ctx, lines[i], x, y, f, i === 0 ? col : (o.col2 || col), halo);
    ctx.restore();
  }
  return { fits: [{ text: lines.join(' / '), capPx: cap }] };
}
// Awning cloth: the slope (stripes or a plain colour, the name across it on some) above the valance (its edge straight
// or scalloped, the name or the trade on it). Returns the slope's and valance's fractions of the drawn height.
export function paintAwning(ctx, w, h, b, o) {
  const p = pal(b), r = prng(b.seed ^ 0xa3);
  const sH = Math.round(h * o.slopeFrac), vH = h - sH;
  const [c1, c2] = b.scheme.stripe, striped = o.striped;
  const sw = Math.max(6, o.stripePx || w / 14);
  // slope
  if (striped) { for (let x = 0, i = 0; x < w; x += sw, i++) { ctx.fillStyle = i % 2 ? c2 : c1; ctx.fillRect(x, 0, sw + 0.5, sH); } }
  else { ctx.fillStyle = c1; ctx.fillRect(0, 0, w, sH); }
  // the cloth's weave and its sun-bleach toward the top
  ctx.save(); ctx.globalAlpha = 0.07; for (let y = 0; y < sH; y += 2) { ctx.fillStyle = y % 4 ? '#000' : '#fff'; ctx.fillRect(0, y, w, 1); } ctx.restore();
  let g = ctx.createLinearGradient(0, 0, 0, sH); g.addColorStop(0, 'rgba(255,255,255,0.14)'); g.addColorStop(1, 'rgba(0,0,0,0.12)'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, sH);
  const fits = [];
  if (o.slopeText) {
    const f = fitName(ctx, b, STYLES[b.style].font, w * 0.8, sH * 0.55, { upper: STYLES[b.style].upper, minCapPx: o.minCapPx });
    const fg = striped ? p.fg : (lum(c1) > 0.6 ? p.bg : '#ffffff');
    if (striped) { ctx.fillStyle = rgba(c1, 0.9); const pw = Math.min(w * 0.9, f.lines[0].w * 1.15 + sH * 0.3); rr(ctx, w / 2 - pw / 2, sH * 0.18, pw, sH * 0.64, sH * 0.12); ctx.fill(); }
    drawFitted(ctx, f, w / 2, sH * 0.5, 'shadow', { fg: striped && lum(c1) > 0.6 ? p.bg : fg }, { shadow: 'rgba(0,0,0,0.3)' });
    fits.push({ text: f.lines.map(l => l.text).join(' / '), capPx: f.cap });
  }
  // valance: a solid band with a border stitch, the edge scalloped (transparent bites) or straight
  ctx.fillStyle = striped ? c1 : shade(c1, -0.08); ctx.fillRect(0, sH, w, vH);
  ctx.strokeStyle = rgba(c2, 0.9); ctx.lineWidth = Math.max(1, vH * 0.04); ctx.setLineDash([vH * 0.08, vH * 0.06]); ctx.beginPath(); ctx.moveTo(0, sH + vH * 0.12); ctx.lineTo(w, sH + vH * 0.12); ctx.stroke(); ctx.setLineDash([]);
  const vText = o.valText;
  if (vText) {
    const f = fitLine(ctx, vText.toUpperCase(), o.valFont || 'oswald', w * 0.9, vH * 0.52, { track: 0.12 });
    drawLine(ctx, f, w / 2, sH + vH * 0.45, 'plain', { fg: lum(c1) > 0.6 ? p.bg : c2 === '#ffffff' ? '#ffffff' : shade(c2, 0.2) });
    fits.push({ text: vText, capPx: f.cap });
  }
  if (o.scallop) {
    ctx.save(); ctx.globalCompositeOperation = 'destination-out';
    const n = Math.max(6, Math.round(w / (vH * 0.9))), sw2 = w / n, rr2 = sw2 / 2;
    for (let i = 0; i < n; i++) { ctx.beginPath(); ctx.arc(sw2 * (i + 0.5), h + rr2 * 0.35, rr2 * 0.98, Math.PI, 0); ctx.lineTo(sw2 * (i + 1), h); ctx.lineTo(sw2 * i, h); ctx.fill(); }
    ctx.restore();
  }
  grain(ctx, w, h, r, 0.04);
  return { fits };
}
// The awning's side panel: its stripes only.
export function paintStripes(ctx, w, h, b, striped) {
  const [c1, c2] = b.scheme.stripe, sw = Math.max(4, w / 5);
  if (striped) for (let x = 0, i = 0; x < w; x += sw, i++) { ctx.fillStyle = i % 2 ? c2 : c1; ctx.fillRect(x, 0, sw + 0.5, h); }
  else { ctx.fillStyle = c1; ctx.fillRect(0, 0, w, h); }
  ctx.fillStyle = 'rgba(0,0,0,0.1)'; ctx.fillRect(0, 0, w, h);
}
// A chalk A-board: a black board in a wood frame, the day's specials in white and coloured chalk.
export function paintABoard(ctx, w, h, b, o) {
  const r = prng(b.seed ^ 0xab);
  ctx.fillStyle = '#7a5532'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#1d2321'; const m = w * 0.08; ctx.fillRect(m, m, w - 2 * m, h - 2 * m);
  ctx.save(); ctx.globalAlpha = 0.08; for (let i = 0; i < 260; i++) { ctx.fillStyle = '#fff'; ctx.fillRect(m + r() * (w - 2 * m), m + r() * (h - 2 * m), r() * 6, 1); } ctx.restore();
  const lines = o.lines;
  const cols = ['#ffffff', '#ffd27a', '#ff9db0', '#9be8ff', '#c6f28a'];
  const n = lines.length, lh = (h - 2.6 * m) / n; let cap = 1e9;
  for (let i = 0; i < n; i++) { const f = fitLine(ctx, lines[i], i === 0 ? 'lobster' : (i % 2 ? 'oswald' : 'righteous'), w - 2.8 * m, lh * (i === 0 ? 0.8 : 0.6)); cap = Math.min(cap, f.cap); drawLine(ctx, f, w / 2, m * 1.3 + lh * (i + 0.5), 'faded', { fg: cols[(i + (b.seed & 3)) % cols.length] }, { alpha: 0.88 }); }
  return { fits: [{ text: lines.join(' / '), capPx: cap, minor: true }] };
}
// A menu in a lit brass case on a stand.
export function paintMenu(ctx, w, h, b) {
  ctx.fillStyle = '#f7f1e1'; ctx.fillRect(0, 0, w, h);
  const st = STYLES[b.style]; let cap;
  const f = fitName(ctx, b, st.font, w * 0.88, h * 0.16, { upper: st.upper, minCapPx: 8 });
  drawFitted(ctx, f, w / 2, h * 0.11, 'plain', { fg: b.scheme.bg === '#fbfaf6' ? b.scheme.fg : b.scheme.bg }); cap = f.cap;
  ctx.fillStyle = '#5a4a3a';
  const r = prng(b.seed ^ 0x3e);
  for (let i = 0; i < 14; i++) { const y = h * 0.22 + i * h * 0.052; ctx.fillRect(w * 0.1, y, w * (0.35 + r() * 0.3), Math.max(1, h * 0.012)); ctx.fillRect(w * 0.82, y, w * 0.08, Math.max(1, h * 0.012)); }
  ctx.strokeStyle = '#b8903c'; ctx.lineWidth = Math.max(2, w * 0.02); ctx.strokeRect(w * 0.04, h * 0.02, w * 0.92, h * 0.96);
  return { fits: [{ text: f.lines[0].text, capPx: cap, minor: true }] };
}
// A brass plaque by an office door.
export function paintPlaque(ctx, w, h, b) {
  const g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#e9cf8a'); g.addColorStop(0.5, '#b8903c'); g.addColorStop(1, '#e2c27a'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#7a5a1a'; ctx.lineWidth = Math.max(1, w * 0.02); ctx.strokeRect(w * 0.05, h * 0.06, w * 0.9, h * 0.88);
  const f = fitName(ctx, b, 'playfair', w * 0.8, h * 0.45, { minCapPx: 4 }); drawFitted(ctx, f, w / 2, h * 0.42, 'plain', { fg: '#2a1a06' });
  const t = fitLine(ctx, (b.tagline || b.label).toUpperCase(), 'oswald', w * 0.8, h * 0.12, { track: 0.1 }); drawLine(ctx, t, w / 2, h * 0.78, 'plain', { fg: '#3a2a0a' });
  return { fits: [{ text: f.lines.map(l => l.text).join(' / '), capPx: f.cap, minor: true }] };
}
// A barber pole's spiral (a strip of diagonal red, white and blue; the pole's uv wraps it).
export function paintPole(ctx, w, h) {
  ctx.fillStyle = '#f8f6f0'; ctx.fillRect(0, 0, w, h);
  const cols = ['#c0272d', '#f8f6f0', '#1d3f7a', '#f8f6f0'], s = w / 2;
  for (let i = -8; i < 16; i++) { ctx.fillStyle = cols[((i % 4) + 4) % 4]; ctx.beginPath(); ctx.moveTo(i * s, 0); ctx.lineTo(i * s + s, 0); ctx.lineTo(i * s + s - h * 0.9, h); ctx.lineTo(i * s - h * 0.9, h); ctx.fill(); }
}
// A vertical theatre or hotel sign: the word's letters stacked down a tall panel (bulbs are geometry). o.text.
export function paintVertical(ctx, w, h, o) {
  const bg = o.bg, fg = o.fg, ac = o.accent, word = o.text.toUpperCase().replace(/[^A-Z0-9&' ]/g, '');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  const g = ctx.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(0,0,0,0.25)'); g.addColorStop(0.5, 'rgba(255,255,255,0.08)'); g.addColorStop(1, 'rgba(0,0,0,0.25)'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  const m = w * 0.16; ctx.strokeStyle = ac; ctx.lineWidth = w * 0.05; ctx.strokeRect(m, m, w - 2 * m, h - 2 * m);
  const letters = [...word.replace(/ /g, '')], n = letters.length, cell = (h - 4 * m) / n; let cap = 1e9;
  for (let i = 0; i < n; i++) { const f = fitLine(ctx, letters[i], o.font || 'limelight', w * 0.62, cell * 0.84); cap = Math.min(cap, f.cap); drawLine(ctx, f, w / 2, 2 * m + cell * (i + 0.5), 'outline', { fg, accent: shade(ac, -0.3) }); }
  return { fits: [{ text: word, capPx: cap }] };
}
// The marquee's changeable-letter boards: white backlit panels with rows of separate black (and red) letters on their tiles.
export function paintMarquee(ctx, w, h, rows, o = {}) {
  const r = prng(o.seed || 7);
  ctx.fillStyle = '#f4f2ea'; ctx.fillRect(0, 0, w, h);
  const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,240,0.3)'); g.addColorStop(1, 'rgba(0,0,0,0.06)'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  // the letter tracks
  const n = rows.length, rh = h / n; ctx.fillStyle = 'rgba(60,60,60,0.35)';
  for (let i = 1; i < n; i++) ctx.fillRect(0, i * rh - 1, w, 2);
  let cap = 1e9;
  for (let i = 0; i < n; i++) {
    const t = rows[i].toUpperCase(), col = i === 0 && o.redFirst ? '#b3261e' : '#141414';
    const f = fitLine(ctx, t, 'oswald', w * 0.94, rh * 0.74, { track: 0.08 });
    cap = Math.min(cap, f.cap);
    // each letter set by hand, a hair off level
    ctx.save(); ctx.font = fontCss('oswald', f.px); ctx.letterSpacing = '0px'; ctx.textBaseline = 'alphabetic';
    const tw = [...t].reduce((s, ch) => s + ctx.measureText(ch).width + f.px * 0.08, 0);
    let x = w / 2 - tw / 2; const y = rh * (i + 0.5) + (f.asc - f.desc) / 2;
    for (const ch of t) { const cw = ctx.measureText(ch).width; if (ch !== ' ') { ctx.fillStyle = 'rgba(0,0,0,0.06)'; ctx.fillRect(x - f.px * 0.03, rh * i + rh * 0.1, cw + f.px * 0.06, rh * 0.8); ctx.fillStyle = col; ctx.save(); ctx.translate(x + cw / 2, y); ctx.rotate((r() - 0.5) * 0.04); ctx.fillText(ch, -cw / 2, (r() - 0.5) * f.px * 0.04); ctx.restore(); } x += cw + f.px * 0.08; }
    ctx.restore();
  }
  return { fits: [{ text: rows.join(' / '), capPx: cap }] };
}
// The marquee's name band (over the letter boards): the house's name in lit letters on its colour.
export function paintBand(ctx, w, h, text, o) {
  ctx.fillStyle = o.bg; ctx.fillRect(0, 0, w, h);
  const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,0.15)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,0.25)'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = o.accent; ctx.lineWidth = Math.max(2, h * 0.05); ctx.strokeRect(h * 0.08, h * 0.08, w - h * 0.16, h - h * 0.16);
  const f = fitLine(ctx, text.toUpperCase(), o.font || 'limelight', w * 0.9, h * 0.62, { track: 0.06 });
  drawLine(ctx, f, w / 2, h / 2, 'outline', { fg: o.fg, accent: shade(o.accent, -0.4) });
  return { fits: [{ text, capPx: f.cap }] };
}
// A strip-mall pylon: the plaza's name in its crown, then a cabinet per tenant.
export function paintPylon(ctx, w, h, plaza, tenants, o) {
  const head = h * 0.2, rest = h - head, n = tenants.length, th = rest / n;
  ctx.fillStyle = o.bg; ctx.fillRect(0, 0, w, head);
  const hf = fitLine(ctx, plaza.toUpperCase(), o.font || 'righteous', w * 0.86, head * 0.6, { track: 0.04 }); drawLine(ctx, hf, w / 2, head / 2, 'shadow', { fg: o.fg });
  let cap = hf.cap;
  for (let i = 0; i < n; i++) {
    const t = tenants[i], y = head + i * th;
    ctx.fillStyle = t.scheme.bg; ctx.fillRect(0, y, w, th);
    ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(0, y, w, th * 0.08);
    ctx.fillStyle = '#2a2a2a'; ctx.fillRect(0, y + th - 3, w, 3);
    const f = fitName(ctx, t, STYLES[t.style].font === 'yellowtail' ? 'lobster' : STYLES[t.style].font, w * 0.88, th * 0.66, { upper: STYLES[t.style].upper, minCapPx: 0.192 * (w / 3.4) });
    drawFitted(ctx, f, w / 2, y + th / 2, 'plain', { fg: t.scheme.fg });
    cap = Math.min(cap, f.cap);
  }
  return { fits: [{ text: tenants.map(t => t.name).join(' / '), capPx: cap }] };
}
// A filling station's price sign: its name over three lit price rows.
export function paintPrices(ctx, w, h, b, prices) {
  const head = h * 0.32;
  ctx.fillStyle = b.scheme.bg; ctx.fillRect(0, 0, w, head);
  const f = fitName(ctx, b, STYLES[b.style].font === 'yellowtail' ? 'righteous' : STYLES[b.style].font, w * 0.88, head * 0.72, { upper: true, minCapPx: 12 }); drawFitted(ctx, f, w / 2, head / 2, 'shadow', { fg: b.scheme.fg });
  const rows = [['REGULAR', prices[0]], ['PLUS', prices[1]], ['DIESEL', prices[2]]], rh = (h - head) / 3;
  for (let i = 0; i < 3; i++) {
    const y = head + i * rh; ctx.fillStyle = i % 2 ? '#1c1c1c' : '#232323'; ctx.fillRect(0, y, w, rh);
    const lf = fitLine(ctx, rows[i][0], 'oswald', w * 0.36, rh * 0.34, { track: 0.1 }); drawLine(ctx, lf, w * 0.22, y + rh / 2, 'plain', { fg: '#ffffff' });
    const pf = fitLine(ctx, rows[i][1], 'bebas', w * 0.5, rh * 0.72); drawLine(ctx, pf, w * 0.7, y + rh / 2, 'plain', { fg: i === 2 ? '#6aff6a' : '#ff5a3a' });
  }
  return { fits: [{ text: f.lines.map(l => l.text).join(' / '), capPx: f.cap }] };
}
// A roadside sign in a mid-century shape: 'boomerang', 'starburst', 'arrow', 'circle', 'shield'; returns the face (the
// shape filled, its words) or its halo. VACANCY lines in neon below for motels.
export function paintRoadside(ctx, w, h, b, o) {
  const p = pal(b), halo = !!o.halo, sh = o.shape;
  const path = new Path2D();
  if (sh === 'boomerang') { path.moveTo(w * 0.02, h * 0.62); path.quadraticCurveTo(w * 0.35, h * 0.02, w * 0.98, h * 0.08); path.quadraticCurveTo(w * 0.62, h * 0.3, w * 0.6, h * 0.98); path.quadraticCurveTo(w * 0.35, h * 0.6, w * 0.02, h * 0.62); }
  else if (sh === 'arrow') { path.moveTo(w * 0.02, h * 0.25); path.lineTo(w * 0.78, h * 0.25); path.lineTo(w * 0.78, h * 0.05); path.lineTo(w * 0.99, h * 0.5); path.lineTo(w * 0.78, h * 0.95); path.lineTo(w * 0.78, h * 0.75); path.lineTo(w * 0.02, h * 0.75); path.closePath(); }
  else if (sh === 'circle') { path.ellipse(w / 2, h / 2, w * 0.48, h * 0.48, 0, 0, Math.PI * 2); }
  else if (sh === 'starburst') { const n = 14; for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n, rad = i % 2 ? 0.3 : 0.49; const x = w / 2 + Math.cos(a) * w * rad, y = h / 2 + Math.sin(a) * h * rad; i ? path.lineTo(x, y) : path.moveTo(x, y); } path.closePath(); }
  else { path.moveTo(w * 0.04, h * 0.04); path.lineTo(w * 0.96, h * 0.04); path.lineTo(w * 0.96, h * 0.6); path.quadraticCurveTo(w * 0.96, h * 0.9, w / 2, h * 0.98); path.quadraticCurveTo(w * 0.04, h * 0.9, w * 0.04, h * 0.6); path.closePath(); }
  if (halo) { ctx.save(); ctx.shadowColor = p.glow; ctx.shadowBlur = Math.min(w, h) * 0.08; ctx.strokeStyle = p.glow; ctx.lineWidth = Math.min(w, h) * 0.04; ctx.stroke(path); ctx.restore(); }
  else {
    ctx.fillStyle = p.bg; ctx.fill(path);
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,0.18)'); g.addColorStop(1, 'rgba(0,0,0,0.18)'); ctx.fillStyle = g; ctx.fill(path);
    ctx.strokeStyle = p.accent; ctx.lineWidth = Math.min(w, h) * 0.035; ctx.stroke(path);
    ctx.strokeStyle = shade(p.glow, 0.5); ctx.lineWidth = Math.min(w, h) * 0.008; ctx.stroke(path);
  }
  const box = sh === 'boomerang' ? [w * 0.12, h * 0.2, w * 0.62, h * 0.32] : sh === 'arrow' ? [w * 0.06, h * 0.3, w * 0.68, h * 0.4] : sh === 'circle' || sh === 'starburst' ? [w * 0.13, h * 0.28, w * 0.74, h * 0.44] : [w * 0.1, h * 0.12, w * 0.8, h * 0.5];
  const key = STYLES[b.style].font;
  const f = fitName(ctx, b, key, box[2], box[3], { upper: STYLES[b.style].upper, minCapPx: o.minCapPx || 12 });
  const cx = box[0] + box[2] / 2, cy = box[1] + box[3] / 2;
  if (halo) { for (const l of f.lines) { ctx.save(); ctx.font = fontCss(l.key, l.px); ctx.restore(); } drawFitted(ctx, f, cx, cy, 'neon', { fg: p.glow, glow: p.glow }); ctx.save(); ctx.globalCompositeOperation = 'source-over'; ctx.restore(); }
  else drawFitted(ctx, f, cx, cy, 'outline', { fg: p.fg, accent: shade(p.bg, -0.45) });
  return { fits: [{ text: f.lines.map(l => l.text).join(' / '), capPx: f.cap }] };
}
// A painted "ghost" advert on a brick wall: faded paint with the mortar joints knocked out so the wall shows through.
export function paintGhost(ctx, w, h, o) {
  const r = prng(o.seed || 3);
  ctx.fillStyle = o.bg; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = o.fg; ctx.lineWidth = h * 0.025; ctx.strokeRect(h * 0.05, h * 0.05, w - h * 0.1, h - h * 0.1);
  const n = o.lines.length; let cap = 1e9;
  for (let i = 0; i < n; i++) { const f = fitLine(ctx, o.lines[i].toUpperCase(), i === 0 ? (o.font || 'alfa') : 'oswald', w * 0.86, h / n * (i === 0 ? 0.62 : 0.42), { track: i ? 0.12 : 0.02 }); cap = Math.min(cap, f.cap); drawLine(ctx, f, w / 2, h * 0.1 + (h * 0.8) * (i + 0.5) / n, 'plain', { fg: i === 0 ? o.fg : o.fg2 || o.fg }); }
  // flaking: random bites of the paint gone, faded overall
  ctx.save(); ctx.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < w * h / 600; i++) { ctx.globalAlpha = 0.25 + r() * 0.6; ctx.beginPath(); ctx.ellipse(r() * w, r() * h, 2 + r() * w * 0.02, 1 + r() * h * 0.015, r() * 3, 0, Math.PI * 2); ctx.fill(); }
  // the mortar: a brick course every 1/14 of the height, the head joints staggered
  ctx.globalAlpha = 0.85; const course = h / 14, brick = course * 3.4;
  for (let y = 0, k = 0; y < h; y += course, k++) { ctx.fillRect(0, y, w, Math.max(1, course * 0.14)); for (let x = (k % 2) * brick / 2; x < w; x += brick) ctx.fillRect(x, y, Math.max(1, course * 0.14), course); }
  ctx.globalAlpha = 0.35; ctx.fillRect(0, 0, w, h);
  ctx.restore();
  return { fits: [{ text: o.lines.join(' / '), capPx: cap }] };
}
// The radial pool of light a lamp throws on the pavement (halo material, additive).
export function paintPool(ctx, w, h, col) {
  const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  g.addColorStop(0, rgba(col, 0.55)); g.addColorStop(0.5, rgba(col, 0.2)); g.addColorStop(1, rgba(col, 0)); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
}
// A soft glow blob (for a box sign or bulbs' halo).
export function paintGlow(ctx, w, h, col) {
  const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.1, w / 2, h / 2, Math.max(w, h) * 0.5);
  g.addColorStop(0, rgba(col, 0.5)); g.addColorStop(1, rgba(col, 0)); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
}

// ---------------------------------------------------------------- ADVERTS (billboards, posters, screens)
export function drawPic(ctx, id, cx, cy, s, cols) {
  if (id === 'spot') { ctx.save(); for (const [a, c] of [[-0.35, cols[0]], [0.35, cols[1]]]) { const g = ctx.createLinearGradient(cx, cy + s, cx + Math.sin(a) * s * 2, cy - s); g.addColorStop(0, rgba(c, 0.0)); g.addColorStop(1, rgba(c, 0.7)); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(cx + Math.sin(a) * s * 1.6 - s * 0.05, cy + s); ctx.lineTo(cx + Math.sin(a) * s * 1.6 + s * 0.05, cy + s); ctx.lineTo(cx + s * 0.4, cy - s); ctx.lineTo(cx - s * 0.4, cy - s); ctx.fill(); } ctx.restore(); drawEmblem(ctx, 'star', cx, cy - s * 0.6, s * 0.3, cols[1], 'fill'); return; }
  if (id === 'beam') { ctx.save(); ctx.fillStyle = rgba(cols[1], 0.5); ctx.beginPath(); ctx.moveTo(cx, cy - s * 0.4); ctx.lineTo(cx + s * 2, cy - s); ctx.lineTo(cx + s * 2, cy - s * 0.1); ctx.fill(); ctx.fillStyle = cols[0]; ctx.fillRect(cx - s * 0.12, cy - s * 0.4, s * 0.24, s * 1.3); ctx.fillStyle = cols[1]; ctx.fillRect(cx - s * 0.18, cy - s * 0.6, s * 0.36, s * 0.22); ctx.restore(); return; }
  drawEmblem(ctx, id, cx, cy, s, cols[0], 'fill', { edge: cols[1] });
}
export function paintAdvert(ctx, w, h, ad, o = {}) {
  const r = prng(o.seed || ad.id.length * 977);
  const portrait = h > w;
  ctx.fillStyle = ad.bg; ctx.fillRect(0, 0, w, h);
  const titleKey = ad.layout === 'show' ? (ad.title.length > 16 ? 'playfair' : 'abril') : ad.layout === 'product' ? 'archivo' : ad.layout === 'travel' ? 'righteous' : 'oswald';
  const fits = [];
  const put = (t, key, x, y, W, H, col, fx = 'plain', track = 0) => {
    if (t === ad.title && t.includes(' ')) {   // a title may take two lines if that makes it bigger
      const f = fitName(ctx, { name: t }, key, W, H * 1.5, { track, minCapPx: 1e9 });
      const one = fitLine(ctx, t, key, W, H, { track });
      if (f.lines.length > 1 && f.cap > one.cap * 1.15) { drawFitted(ctx, f, x, y, fx, { fg: col, accent: shade(ad.bg, -0.5) }); fits.push({ text: t, capPx: f.cap }); return f; }
    }
    const f = fitLine(ctx, t, key, W, H, { track }); drawLine(ctx, f, x, y, fx, { fg: col, accent: shade(ad.bg, -0.5) }); fits.push({ text: t, capPx: f.cap }); return f; };
  if (ad.layout === 'show') {
    const g = ctx.createRadialGradient(w / 2, h * 0.35, 0, w / 2, h * 0.35, Math.max(w, h) * 0.7); g.addColorStop(0, rgba(shade(ad.bg, 0.25), 1)); g.addColorStop(1, ad.bg); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    if (portrait) { drawPic(ctx, ad.pic, w / 2, h * 0.3, w * 0.28, [ad.accent, ad.fg]); put(ad.title, titleKey, w / 2, h * 0.6, w * 0.88, h * 0.13, ad.fg, 'shadow'); put(ad.sub, 'oswald', w / 2, h * 0.72, w * 0.8, h * 0.04, ad.accent, 'plain', 0.2); put(ad.line, 'oswald', w / 2, h * 0.88, w * 0.8, h * 0.035, ad.fg); }
    else { drawPic(ctx, ad.pic, w * 0.15, h * 0.5, h * 0.36, [ad.accent, ad.fg]); put(ad.title, titleKey, w * 0.6, h * 0.42, w * 0.7, h * 0.42, ad.fg, 'shadow'); put(ad.sub, 'oswald', w * 0.6, h * 0.73, w * 0.6, h * 0.1, ad.accent, 'plain', 0.2); put(ad.line, 'oswald', w * 0.6, h * 0.87, w * 0.6, h * 0.08, ad.fg); }
    ctx.strokeStyle = ad.accent; ctx.lineWidth = Math.min(w, h) * 0.015; ctx.strokeRect(Math.min(w, h) * 0.03, Math.min(w, h) * 0.03, w - Math.min(w, h) * 0.06, h - Math.min(w, h) * 0.06);
  } else if (ad.layout === 'product') {
    ctx.fillStyle = rgba(shade(ad.bg, 0.25), 1); ctx.beginPath(); ctx.arc(portrait ? w / 2 : w * 0.2, portrait ? h * 0.32 : h * 0.5, Math.min(w, h) * 0.36, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 12; i++) { ctx.fillStyle = rgba('#ffffff', 0.05 + r() * 0.05); ctx.beginPath(); ctx.arc(r() * w, r() * h, Math.min(w, h) * (0.05 + r() * 0.12), 0, Math.PI * 2); ctx.fill(); }
    if (portrait) { drawPic(ctx, ad.pic, w / 2, h * 0.32, w * 0.24, [ad.accent, shade(ad.accent, -0.4)]); put(ad.title, titleKey, w / 2, h * 0.64, w * 0.88, h * 0.12, ad.fg, 'shadow'); put(ad.sub, 'oswald', w / 2, h * 0.75, w * 0.8, h * 0.045, ad.fg, 'plain', 0.15); put(ad.line, 'lobster', w / 2, h * 0.87, w * 0.8, h * 0.05, ad.accent); }
    else { drawPic(ctx, ad.pic, w * 0.2, h * 0.5, h * 0.3, [ad.accent, shade(ad.accent, -0.4)]); put(ad.title, titleKey, w * 0.64, h * 0.38, w * 0.62, h * 0.36, ad.fg, 'shadow'); put(ad.sub, 'oswald', w * 0.64, h * 0.66, w * 0.56, h * 0.11, ad.fg, 'plain', 0.15); put(ad.line, 'lobster', w * 0.64, h * 0.84, w * 0.5, h * 0.12, ad.accent); }
  } else if (ad.layout === 'travel') {
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, shade(ad.bg, 0.25)); g.addColorStop(0.6, ad.bg); g.addColorStop(0.6, shade(ad.bg, -0.35)); g.addColorStop(1, shade(ad.bg, -0.5)); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = rgba(ad.accent, 0.9); ctx.beginPath(); ctx.arc(w * 0.8, h * 0.6, Math.min(w, h) * 0.22, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = rgba('#ffffff', 0.35); ctx.lineWidth = Math.max(1, h * 0.008); for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(w * 0.55, h * (0.6 + i * 0.07)); ctx.lineTo(w * 0.98, h * (0.6 + i * 0.07)); ctx.stroke(); }
    if (portrait) { drawPic(ctx, ad.pic, w / 2, h * 0.3, w * 0.2, ['#ffffff', shade(ad.bg, -0.4)]); put(ad.title, titleKey, w / 2, h * 0.53, w * 0.88, h * 0.13, ad.fg, 'shadow'); put(ad.sub, 'oswald', w / 2, h * 0.75, w * 0.8, h * 0.04, ad.accent, 'plain', 0.15); put(ad.line, 'oswald', w / 2, h * 0.86, w * 0.8, h * 0.03, ad.fg); }
    else { drawPic(ctx, ad.pic, w * 0.12, h * 0.36, h * 0.22, ['#ffffff', shade(ad.bg, -0.4)]); put(ad.title, titleKey, w * 0.45, h * 0.3, w * 0.62, h * 0.3, ad.fg, 'shadow'); put(ad.sub, 'oswald', w * 0.42, h * 0.72, w * 0.56, h * 0.1, ad.accent, 'plain', 0.15); put(ad.line, 'oswald', w * 0.42, h * 0.86, w * 0.56, h * 0.08, ad.fg); }
  } else {   // split
    ctx.fillStyle = ad.accent; if (portrait) ctx.fillRect(0, h * 0.62, w, h * 0.38); else ctx.fillRect(w * 0.66, 0, w * 0.34, h);
    if (portrait) { drawPic(ctx, ad.pic, w / 2, h * 0.8, w * 0.17, [ad.bg, shade(ad.accent, -0.4)]); put(ad.title, titleKey, w / 2, h * 0.28, w * 0.86, h * 0.2, ad.fg, 'shadow'); put(ad.sub, 'oswald', w / 2, h * 0.46, w * 0.8, h * 0.045, ad.fg, 'plain', 0.15); put(ad.line, 'oswald', w / 2, h * 0.55, w * 0.8, h * 0.035, ad.fg); }
    else { drawPic(ctx, ad.pic, w * 0.83, h * 0.5, h * 0.3, [ad.bg, shade(ad.accent, -0.4)]); put(ad.title, titleKey, w * 0.33, h * 0.36, w * 0.6, h * 0.36, ad.fg, 'shadow'); put(ad.sub, 'oswald', w * 0.33, h * 0.66, w * 0.56, h * 0.1, ad.fg, 'plain', 0.15); put(ad.line, 'oswald', w * 0.33, h * 0.83, w * 0.56, h * 0.08, ad.fg); }
  }
  // paper seams on posted boards
  if (o.paper) { ctx.strokeStyle = 'rgba(0,0,0,0.12)'; ctx.lineWidth = 1; const k = Math.round(w / (h * 0.6)); for (let i = 1; i < k; i++) { ctx.beginPath(); ctx.moveTo(w * i / k, 0); ctx.lineTo(w * i / k, h); ctx.stroke(); } }
  return { fits };
}
// A news ticker strip: amber LED dots spelling the line (the shader scrolls it inside its region).
export function paintTicker(ctx, w, h, text) {
  ctx.fillStyle = '#0a0a0a'; ctx.fillRect(0, 0, w, h);
  const f = fitLine(ctx, text, 'oswald', w * 0.98, h * 0.7, { track: 0.05 });
  drawLine(ctx, f, w / 2, h / 2, 'plain', { fg: '#ffb43a' });
  // the LED grid
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; const d = Math.max(2, h / 14); for (let x = 0; x < w; x += d) ctx.fillRect(x, 0, 1, h); for (let y = 0; y < h; y += d) ctx.fillRect(0, y, w, 1);
  return { fits: [{ text, capPx: f.cap }] };
}

// ---------------------------------------------------------------- SHOP INTERIORS (the interior-mapping atlas)
// Sixteen types; each has four tiles: back wall, side wall, floor (lower half) + ceiling (upper half), and a card (furniture
// standing in the room, alpha). Drawn flat and simple, they read as rooms once the shader puts them in perspective.
export const INTERIORS = ['counter', 'diner', 'grocery', 'bakery', 'cafe', 'dining', 'bar', 'books', 'rails', 'salon', 'pharmacy', 'office', 'laundry', 'cases', 'hardware', 'florist'];
export const INTERIOR_ALIAS = { icecream: 'bakery', bins: 'books', gallery: 'office', showroom: 'dining', lobby: 'dining', garage: 'hardware', warehouse: 'hardware', gym: 'office', shelves: 'pharmacy' };
// the light colour each type is lit with at night (warm, neutral, cool)
export const INTERIOR_LIGHT = { counter: [1, 0.86, 0.66], diner: [1, 0.92, 0.8], grocery: [0.9, 0.96, 1], bakery: [1, 0.85, 0.62], cafe: [1, 0.8, 0.55], dining: [1, 0.72, 0.45], bar: [1, 0.62, 0.38], books: [1, 0.84, 0.6], rails: [1, 0.92, 0.82], salon: [0.95, 0.95, 1], pharmacy: [0.88, 0.95, 1], office: [0.9, 0.95, 1], laundry: [0.85, 0.95, 1], cases: [1, 0.95, 0.88], hardware: [0.95, 0.95, 0.9], florist: [1, 0.9, 0.75] };
export function paintInteriorTiles(ctx, T, type, seed) {
  const r = prng(seed), wall = ['#d9cdb4', '#c9b79a', '#e6e0d2', '#b9a58a', '#cfd6d2', '#d8c3a5'][Math.floor(r() * 6)];
  const tile = (i, fn) => { ctx.save(); ctx.translate(i * T, 0); ctx.beginPath(); ctx.rect(0, 0, T, T); ctx.clip(); fn(); ctx.restore(); };
  const rnd = (a, b) => a + r() * (b - a);
  const prod = () => `hsl(${Math.floor(r() * 360)},${50 + r() * 40}%,${35 + r() * 30}%)`;
  const shelves = (x0, x1, y0, y1, rows, fill) => { for (let k = 0; k < rows; k++) { const y = y0 + (y1 - y0) * (k + 1) / rows; ctx.fillStyle = '#5a4630'; ctx.fillRect(x0, y - 3, x1 - x0, 3); fill(x0, y - (y1 - y0) / rows + 4, x1, y - 3); } };
  const items = (x0, y0, x1, y1, f = prod) => { let x = x0; while (x < x1 - 2) { const w = rnd(3, 9), hh = rnd(0.45, 0.95) * (y1 - y0); ctx.fillStyle = f(); ctx.fillRect(x, y1 - hh, w, hh); ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fillRect(x, y1 - hh, w * 0.3, hh); x += w + rnd(0.5, 2); } };
  const books = (x0, y0, x1, y1) => items(x0, y0, x1, y1, () => `hsl(${Math.floor(r() * 360)},${30 + r() * 30}%,${20 + r() * 30}%)`);
  const garments = (x0, y0, x1, y1) => { ctx.fillStyle = '#888'; ctx.fillRect(x0, y0, x1 - x0, 2); let x = x0; while (x < x1 - 4) { const w = rnd(4, 9); ctx.fillStyle = `hsl(${Math.floor(r() * 360)},${30 + r() * 50}%,${30 + r() * 45}%)`; ctx.beginPath(); ctx.moveTo(x, y0 + 3); ctx.lineTo(x + w, y0 + 3); ctx.lineTo(x + w * 1.1, y1); ctx.lineTo(x - w * 0.1, y1); ctx.fill(); x += w * 0.8; } };
  const floor = (light) => { // floor in the lower half (checker, boards or tile), ceiling with light panels in the upper half
    ctx.fillStyle = '#dedbd2'; ctx.fillRect(0, 0, T, T / 2);
    ctx.save(); ctx.filter = 'blur(3px)'; ctx.fillStyle = light ? '#f4efdc' : '#d2d0ca'; for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) ctx.fillRect(T * (0.12 + i * 0.3), T * (0.08 + j * 0.22), T * 0.16, T * 0.06); ctx.restore();
    const kind = Math.floor(r() * 3), y0 = T / 2;
    if (kind === 0) { const s = T / 10; for (let i = 0; i < 10; i++) for (let j = 0; j < 5; j++) { ctx.fillStyle = (i + j) % 2 ? '#2a2a2a' : '#e9e4d8'; ctx.fillRect(i * s, y0 + j * s, s, s); } }
    else if (kind === 1) { for (let i = 0; i < 12; i++) { ctx.fillStyle = `hsl(28,${35 + r() * 15}%,${30 + r() * 12}%)`; ctx.fillRect(i * T / 12, y0, T / 12 - 1, T / 2); } }
    else { ctx.fillStyle = '#b8b2a6'; ctx.fillRect(0, y0, T, T / 2); ctx.strokeStyle = 'rgba(0,0,0,0.15)'; for (let i = 0; i <= 8; i++) { ctx.beginPath(); ctx.moveTo(i * T / 8, y0); ctx.lineTo(i * T / 8, T); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, y0 + i * T / 16); ctx.lineTo(T, y0 + i * T / 16); ctx.stroke(); } }
  };
  const back = () => { ctx.fillStyle = wall; ctx.fillRect(0, 0, T, T); const g = ctx.createLinearGradient(0, 0, 0, T); g.addColorStop(0, 'rgba(255,255,255,0.12)'); g.addColorStop(1, 'rgba(0,0,0,0.25)'); ctx.fillStyle = g; ctx.fillRect(0, 0, T, T); ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(0, T * 0.9, T, T * 0.1); };
  // y up in the shader means the tile's top row is the room's top: tiles are drawn with the ceiling at y 0
  const B = 0, S = 1, F = 2, K = 3;
  switch (type) {
    case 'counter': case 'bakery': case 'diner':
      tile(B, () => { back(); ctx.fillStyle = '#222'; ctx.fillRect(T * 0.1, T * 0.12, T * 0.8, T * 0.18); for (let i = 0; i < 12; i++) { ctx.fillStyle = '#ddd'; ctx.fillRect(T * (0.14 + (i % 4) * 0.19), T * (0.15 + Math.floor(i / 4) * 0.05), T * 0.12, 2); }
        if (type === 'bakery') shelves(T * 0.08, T * 0.92, T * 0.36, T * 0.78, 3, (a, b2, c, d) => items(a, b2, c, d, () => `hsl(${30 + r() * 15},${50 + r() * 30}%,${40 + r() * 25}%)`));
        else if (type === 'diner') { ctx.fillStyle = '#c0c4c8'; ctx.fillRect(T * 0.06, T * 0.4, T * 0.4, T * 0.3); ctx.fillStyle = '#8a1f1f'; for (let i = 0; i < 3; i++) ctx.fillRect(T * (0.55 + i * 0.13), T * 0.5, T * 0.1, T * 0.35); ctx.fillStyle = '#e8e2d0'; ctx.fillRect(T * 0.1, T * 0.45, T * 0.3, T * 0.18); }
        else shelves(T * 0.08, T * 0.92, T * 0.36, T * 0.78, 3, (a, b2, c, d) => items(a, b2, c, d)); });
      tile(S, () => { back(); ctx.fillStyle = 'rgba(255,255,255,0.4)'; for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) ctx.fillRect(i * T / 8 + 1, T * 0.62 + j * T / 14, T / 8 - 2, T / 14 - 2); ctx.fillStyle = '#704a2a'; ctx.fillRect(T * 0.3, T * 0.2, T * 0.25, T * 0.18); });
      tile(F, () => floor(true));
      tile(K, () => { ctx.clearRect(0, 0, T, T); ctx.fillStyle = type === 'diner' ? '#d8d8d8' : '#6a4a32'; ctx.fillRect(T * 0.05, T * 0.62, T * 0.9, T * 0.38); ctx.fillStyle = 'rgba(200,230,240,0.55)'; ctx.fillRect(T * 0.05, T * 0.5, T * 0.9, T * 0.13); ctx.fillStyle = '#ccc'; ctx.fillRect(T * 0.05, T * 0.6, T * 0.9, 3);
        if (type !== 'diner') for (let i = 0; i < 14; i++) { ctx.fillStyle = `hsl(${20 + r() * 30},60%,${40 + r() * 25}%)`; ctx.beginPath(); ctx.arc(T * (0.1 + i * 0.06), T * 0.58, T * 0.02, 0, Math.PI * 2); ctx.fill(); }
        else for (let i = 0; i < 5; i++) { ctx.fillStyle = '#8a1f1f'; ctx.beginPath(); ctx.ellipse(T * (0.15 + i * 0.17), T * 0.7, T * 0.06, T * 0.025, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#999'; ctx.fillRect(T * (0.15 + i * 0.17) - 2, T * 0.72, 4, T * 0.28); } });
      break;
    case 'grocery': case 'pharmacy':
      tile(B, () => { back(); shelves(T * 0.04, T * 0.96, T * 0.18, T * 0.9, 5, (a, b2, c, d) => items(a, b2, c, d, type === 'pharmacy' ? () => `hsl(${Math.floor(r() * 360)},${20 + r() * 40}%,${55 + r() * 30}%)` : prod)); ctx.fillStyle = type === 'pharmacy' ? '#1f6b3a' : '#b3261e'; ctx.fillRect(T * 0.3, T * 0.05, T * 0.4, T * 0.08); });
      tile(S, () => { back(); shelves(0, T, T * 0.2, T * 0.9, 5, (a, b2, c, d) => items(a, b2, c, d)); });
      tile(F, () => floor(true));
      tile(K, () => { ctx.clearRect(0, 0, T, T); for (const x0 of [0.02, 0.55]) { ctx.fillStyle = '#d8d8d4'; ctx.fillRect(T * x0, T * 0.35, T * 0.43, T * 0.65); shelves(T * x0, T * (x0 + 0.43), T * 0.38, T * 0.98, 4, (a, b2, c, d) => items(a, b2, c, d)); } });
      break;
    case 'cafe': case 'dining': case 'bar':
      tile(B, () => { back();
        if (type === 'bar') { ctx.fillStyle = '#3a2618'; ctx.fillRect(0, 0, T, T); ctx.fillStyle = 'rgba(180,200,210,0.35)'; ctx.fillRect(T * 0.1, T * 0.12, T * 0.8, T * 0.5); shelves(T * 0.1, T * 0.9, T * 0.12, T * 0.62, 3, (a, b2, c, d) => items(a, b2, c, d, () => `hsl(${20 + r() * 120},${40 + r() * 40}%,${25 + r() * 35}%)`)); }
        else { for (let i = 0; i < 3; i++) { ctx.fillStyle = '#3a2a1a'; ctx.fillRect(T * (0.12 + i * 0.28), T * 0.22, T * 0.18, T * 0.22); ctx.fillStyle = `hsl(${Math.floor(r() * 360)},30%,55%)`; ctx.fillRect(T * (0.13 + i * 0.28), T * 0.23, T * 0.16, T * 0.2); }
          ctx.fillStyle = 'rgba(255,220,150,0.9)'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(T * (0.06 + i * 0.29), T * 0.5, T * 0.03, 0, Math.PI * 2); ctx.fill(); }
          if (type === 'cafe') { ctx.fillStyle = '#1d2321'; ctx.fillRect(T * 0.2, T * 0.55, T * 0.6, T * 0.25); ctx.fillStyle = '#eee'; for (let i = 0; i < 6; i++) ctx.fillRect(T * 0.25, T * (0.6 + i * 0.03), T * (0.2 + r() * 0.3), 2); }
          ctx.fillStyle = 'rgba(70,40,20,0.6)'; ctx.fillRect(0, T * 0.62, T, T * 0.38); } });
      tile(S, () => { back(); if (type !== 'bar') { ctx.fillStyle = '#5a3a22'; ctx.fillRect(0, T * 0.6, T, T * 0.4); for (let i = 0; i < 2; i++) { ctx.fillStyle = '#2a1a10'; ctx.fillRect(T * (0.2 + i * 0.4), T * 0.25, T * 0.2, T * 0.25); } } else { ctx.fillStyle = '#2a1a10'; ctx.fillRect(0, 0, T, T); ctx.fillStyle = 'rgba(255,190,110,0.8)'; ctx.fillRect(T * 0.3, T * 0.3, T * 0.06, T * 0.06); } });
      tile(F, () => floor(type !== 'bar'));
      tile(K, () => { ctx.clearRect(0, 0, T, T);
        if (type === 'bar') { ctx.fillStyle = '#4a2a16'; ctx.fillRect(0, T * 0.58, T, T * 0.42); ctx.fillStyle = '#8a5a30'; ctx.fillRect(0, T * 0.56, T, T * 0.04); for (let i = 0; i < 5; i++) { ctx.fillStyle = '#222'; ctx.beginPath(); ctx.ellipse(T * (0.1 + i * 0.2), T * 0.78, T * 0.05, T * 0.02, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(T * (0.1 + i * 0.2) - 2, T * 0.79, 4, T * 0.21); } }
        else for (let i = 0; i < 3; i++) { const x = T * (0.17 + i * 0.33); ctx.fillStyle = type === 'dining' ? '#f4f1ea' : '#5a3a22'; ctx.beginPath(); ctx.ellipse(x, T * 0.7, T * 0.12, T * 0.03, 0, 0, Math.PI * 2); ctx.fill(); if (type === 'dining') ctx.fillRect(x - T * 0.12, T * 0.7, T * 0.24, T * 0.12); ctx.fillStyle = '#3a2a1a'; ctx.fillRect(x - 2, T * 0.72, 4, T * 0.28); for (const s of [-1, 1]) { ctx.fillRect(x + s * T * 0.15 - 2, T * 0.62, 4, T * 0.38); ctx.fillRect(x + s * T * 0.15 - T * 0.03, T * 0.8, T * 0.06, 3); } ctx.fillStyle = 'rgba(255,230,160,0.95)'; ctx.fillRect(x - 2, T * 0.64, 4, T * 0.05); } });
      break;
    case 'books': case 'cases': case 'hardware': case 'florist':
      tile(B, () => { back();
        if (type === 'books') shelves(T * 0.02, T * 0.98, T * 0.05, T * 0.95, 6, books);
        else if (type === 'hardware') { ctx.fillStyle = '#c8a878'; ctx.fillRect(T * 0.04, T * 0.1, T * 0.92, T * 0.6); ctx.fillStyle = 'rgba(0,0,0,0.25)'; for (let i = 0; i < 16; i++) for (let j = 0; j < 10; j++) ctx.fillRect(T * (0.06 + i * 0.057), T * (0.12 + j * 0.058), 1.5, 1.5); for (let i = 0; i < 26; i++) { ctx.fillStyle = prod(); ctx.fillRect(T * (0.06 + r() * 0.85), T * (0.13 + r() * 0.5), rnd(3, 8), rnd(6, 16)); } }
        else if (type === 'florist') { ctx.fillStyle = '#d8e0c8'; ctx.fillRect(0, 0, T, T); for (let i = 0; i < 40; i++) { ctx.fillStyle = `hsl(${[340, 0, 50, 280, 30, 200][Math.floor(r() * 6)]},${60 + r() * 30}%,${50 + r() * 20}%)`; ctx.beginPath(); ctx.arc(rnd(0, T), rnd(T * 0.25, T * 0.6), rnd(2, 6), 0, Math.PI * 2); ctx.fill(); } ctx.fillStyle = '#4a6a3a'; for (let i = 0; i < 30; i++) ctx.fillRect(rnd(0, T), rnd(T * 0.3, T * 0.65), 1.5, rnd(8, 20)); }
        else { ctx.fillStyle = '#2a2a30'; ctx.fillRect(0, 0, T, T); for (let i = 0; i < 4; i++) { ctx.fillStyle = 'rgba(220,235,240,0.25)'; ctx.fillRect(T * (0.04 + i * 0.24), T * 0.2, T * 0.2, T * 0.45); for (let k = 0; k < 6; k++) { ctx.fillStyle = r() < 0.5 ? '#e8d28a' : '#d8d8e0'; ctx.fillRect(T * (0.06 + i * 0.24 + r() * 0.14), T * (0.25 + r() * 0.35), 3, 3); } } } });
      tile(S, () => { back(); if (type === 'books') shelves(0, T, T * 0.05, T * 0.95, 6, books); else if (type === 'hardware') shelves(0, T, T * 0.2, T * 0.9, 5, (a, b2, c, d) => items(a, b2, c, d)); });
      tile(F, () => floor(true));
      tile(K, () => { ctx.clearRect(0, 0, T, T);
        if (type === 'books') { ctx.fillStyle = '#5a3a22'; ctx.fillRect(T * 0.15, T * 0.7, T * 0.7, T * 0.06); ctx.fillRect(T * 0.2, T * 0.76, 4, T * 0.24); ctx.fillRect(T * 0.78, T * 0.76, 4, T * 0.24); for (let i = 0; i < 6; i++) { let y = T * 0.7; for (let k = 0; k < 4; k++) { const hh = rnd(3, 6); ctx.fillStyle = prod(); ctx.fillRect(T * (0.18 + i * 0.105), y - hh, T * 0.09, hh); y -= hh; } } }
        else if (type === 'cases') { for (const x0 of [0.05, 0.53]) { ctx.fillStyle = '#3a2a20'; ctx.fillRect(T * x0, T * 0.72, T * 0.42, T * 0.28); ctx.fillStyle = 'rgba(210,230,240,0.45)'; ctx.fillRect(T * x0, T * 0.55, T * 0.42, T * 0.17); for (let k = 0; k < 6; k++) { ctx.fillStyle = r() < 0.5 ? '#f0d890' : '#e0e0ea'; ctx.fillRect(T * (x0 + 0.03 + r() * 0.35), T * 0.68, 3, 3); } } }
        else if (type === 'florist') { for (let i = 0; i < 5; i++) { const x = T * (0.1 + i * 0.2); ctx.fillStyle = '#7a8a8a'; ctx.fillRect(x - T * 0.06, T * 0.78, T * 0.12, T * 0.22); for (let k = 0; k < 9; k++) { ctx.fillStyle = `hsl(${[340, 0, 50, 280, 30][Math.floor(r() * 5)]},70%,${50 + r() * 20}%)`; ctx.beginPath(); ctx.arc(x + rnd(-T * 0.07, T * 0.07), T * rnd(0.62, 0.78), rnd(3, 6), 0, Math.PI * 2); ctx.fill(); } } }
        else { for (let i = 0; i < 4; i++) { ctx.fillStyle = '#b4b4ac'; ctx.fillRect(T * (0.04 + i * 0.25), T * 0.7, T * 0.2, T * 0.3); ctx.fillStyle = prod(); ctx.fillRect(T * (0.05 + i * 0.25), T * 0.66, T * 0.18, T * 0.05); } } });
      break;
    case 'rails': case 'salon': case 'office': case 'laundry':
      tile(B, () => { back();
        if (type === 'rails') { garments(T * 0.04, T * 0.25, T * 0.96, T * 0.55); garments(T * 0.04, T * 0.58, T * 0.96, T * 0.88); }
        else if (type === 'salon') { for (let i = 0; i < 3; i++) { ctx.fillStyle = '#e8eef2'; ctx.fillRect(T * (0.08 + i * 0.31), T * 0.18, T * 0.22, T * 0.32); ctx.strokeStyle = '#c9a04a'; ctx.lineWidth = 2; ctx.strokeRect(T * (0.08 + i * 0.31), T * 0.18, T * 0.22, T * 0.32); ctx.fillStyle = '#2a2a2a'; ctx.fillRect(T * (0.08 + i * 0.31), T * 0.55, T * 0.22, T * 0.05); } }
        else if (type === 'laundry') { ctx.fillStyle = '#9ad'; ctx.fillRect(0, T * 0.1, T, T * 0.1); for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { ctx.fillStyle = '#e4e8ec'; ctx.fillRect(T * (0.02 + i * 0.163), T * (0.3 + j * 0.3), T * 0.15, T * 0.28); ctx.fillStyle = '#334'; ctx.beginPath(); ctx.arc(T * (0.095 + i * 0.163), T * (0.45 + j * 0.3), T * 0.05, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = 'rgba(160,200,230,0.6)'; ctx.beginPath(); ctx.arc(T * (0.095 + i * 0.163), T * (0.45 + j * 0.3), T * 0.035, 0, Math.PI * 2); ctx.fill(); } }
        else { for (let i = 0; i < 4; i++) { ctx.fillStyle = '#a8b0b4'; ctx.fillRect(T * (0.02 + i * 0.25), T * 0.55, T * 0.22, T * 0.2); ctx.fillStyle = '#20242a'; ctx.fillRect(T * (0.07 + i * 0.25), T * 0.45, T * 0.1, T * 0.08); } ctx.fillStyle = '#4a6a3a'; ctx.beginPath(); ctx.arc(T * 0.92, T * 0.5, T * 0.07, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#3a4a5a'; ctx.fillRect(T * 0.3, T * 0.15, T * 0.4, T * 0.2); } });
      tile(S, () => { back(); if (type === 'rails') garments(0, T * 0.3, T, T * 0.75); if (type === 'laundry') for (let i = 0; i < 6; i++) { ctx.fillStyle = '#e4e8ec'; ctx.fillRect(i * T / 6 + 2, T * 0.55, T / 6 - 4, T * 0.4); } });
      tile(F, () => floor(true));
      tile(K, () => { ctx.clearRect(0, 0, T, T);
        if (type === 'rails') { garments(T * 0.1, T * 0.42, T * 0.45, T * 0.85); garments(T * 0.55, T * 0.42, T * 0.9, T * 0.85); ctx.fillStyle = '#777'; ctx.fillRect(T * 0.1, T * 0.42, 2, T * 0.58); ctx.fillRect(T * 0.45, T * 0.42, 2, T * 0.58); ctx.fillRect(T * 0.55, T * 0.42, 2, T * 0.58); ctx.fillRect(T * 0.9, T * 0.42, 2, T * 0.58); }
        else if (type === 'salon') for (let i = 0; i < 3; i++) { const x = T * (0.18 + i * 0.32); ctx.fillStyle = '#1a1a1a'; ctx.fillRect(x - T * 0.07, T * 0.6, T * 0.14, T * 0.18); ctx.fillRect(x - T * 0.08, T * 0.75, T * 0.16, T * 0.05); ctx.fillStyle = '#777'; ctx.fillRect(x - 2, T * 0.8, 4, T * 0.16); ctx.fillRect(x - T * 0.06, T * 0.96, T * 0.12, 4); }
        else if (type === 'laundry') { ctx.fillStyle = '#c8c8c0'; ctx.fillRect(T * 0.1, T * 0.7, T * 0.8, T * 0.05); ctx.fillRect(T * 0.12, T * 0.75, 4, T * 0.25); ctx.fillRect(T * 0.86, T * 0.75, 4, T * 0.25); ctx.fillStyle = '#e8e0f0'; ctx.fillRect(T * 0.3, T * 0.64, T * 0.2, T * 0.06); }
        else { ctx.fillStyle = '#6a5a4a'; ctx.fillRect(T * 0.15, T * 0.62, T * 0.7, T * 0.38); ctx.fillStyle = '#8a7a6a'; ctx.fillRect(T * 0.15, T * 0.6, T * 0.7, T * 0.04); ctx.fillStyle = '#20242a'; ctx.fillRect(T * 0.42, T * 0.52, T * 0.14, T * 0.08); } });
      break;
  }
}
