/* THE BUILDING INSIDES: THE PROPS  (assets/city/interiors/props.js)
   Furniture, fittings, lamps and clutter, each built once per set of parameters into a PROTO (geometry per material) and
   stamped into a room as often as it is needed. Every prop is made in its own frame: x across, z towards its front (the
   side you use), y up from the floor, centred on its footprint. PROPS[name] = { size(p) → [w, d, h], build(gb, p) }.
   Bevels come from rounded boxes; turned parts from lathes; the goods on shelves from the goods atlas (paint.js). */
import * as THREE from 'three';
import { GB, shape, lathe, T, WHITE, col } from './build.js';

const C = {
  chrome: [0.78, 0.79, 0.8], steel: [0.55, 0.56, 0.57], black: [0.04, 0.04, 0.045], brass: [0.78, 0.56, 0.24], bronze: [0.42, 0.28, 0.14], iron: [0.08, 0.08, 0.085],
  walnut: [0.36, 0.22, 0.12], oak: [0.62, 0.45, 0.28], cherry: [0.48, 0.24, 0.14], ebony: [0.08, 0.06, 0.05], pine: [0.78, 0.6, 0.38], cream: [0.92, 0.88, 0.8], white: [0.92, 0.92, 0.9],
  marble: [1, 1, 1], red: [0.55, 0.06, 0.06], green: [0.1, 0.3, 0.16], teal: [0.08, 0.35, 0.38], mustard: [0.78, 0.55, 0.12], leaf: [0.16, 0.36, 0.1],
};
export { C as PAL };
const PROTO = new Map(), CAR = new Map();
export function proto(name, p = {}) {
  const key = name + JSON.stringify(p); let q = PROTO.get(key); if (q) return q;
  const def = PROPS[name]; if (!def) throw new Error('interiors: no prop ' + name);
  const gb = new GB(); def.build(gb, p); q = gb.freeze(); q.size = def.size(p); q.name = name; PROTO.set(key, q); return q;
}
export function protoCount() { return PROTO.size; }
export function clearProtos() { PROTO.clear(); }

const rb = (gb, key, x, y, z, w, h, d, r, c, seg = 1) => { gb.push(T(x, y, z)); gb.geo(key, shape('rbox', +w.toFixed(3), +h.toFixed(3), +d.toFixed(3), Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001).toFixed(3), seg), c, 1, true); gb.pop(); };
const cyl = (gb, key, x, y0, z, r0, r1, h, c, seg = 10, yaw = 0, rx = 0) => { const m = T(x, y0 + h / 2, z, yaw); if (rx) m.multiply(new THREE.Matrix4().makeRotationX(rx)); gb.push(m); gb.geo(key, shape('cyl', r0, r1, h, seg), c, 1, true); gb.pop(); };
const tube = (gb, key, a, b, r, c, seg = 6) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz); const m = new THREE.Matrix4(); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / L, dy / L, dz / L)); m.compose(new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), q, new THREE.Vector3(1, 1, 1)); gb.push(m); gb.geo(key, shape('cyl', r, r, +L.toFixed(3), seg, true), c, 1, true); gb.pop(); };
const sph = (gb, key, x, y, z, r, c, sx = 1, sy = 1, sz = 1) => { gb.push(T(x, y, z, 0, sx, sy, sz)); gb.geo(key, shape('sphere', r, 10, 6), c, 1, true); gb.pop(); };
const lth = (gb, key, x, y, z, pts, c, seg = 20) => { gb.push(T(x, y, z)); gb.geo(key, lathe(pts, seg), c, 1, true); gb.pop(); };
// legs at the corners of a w × d rectangle
const legs4 = (gb, key, w, d, h, r, c, inset = 0.04, taper = 0.75) => { for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(gb, key, sx * (w / 2 - inset), 0, sz * (d / 2 - inset), r * taper, r, h, c, 8); };
// a shelf bay of goods: shelves from y0 up, each with a row of goods boxes facing +z
function goodsShelves(gb, w, d, y0, y1, n, names, frameKey, frameCol, back = true) {
  const step = (y1 - y0) / n;
  for (let k = 0; k < n; k++) { const y = y0 + k * step;
    gb.box(frameKey, -w / 2, y - 0.025, -d / 2, w / 2, y, d / 2, frameCol);
    const gh = step * 0.78, nm = names[k % names.length];
    if (nm) gb.goodsBox(-w / 2 + 0.02, y, -d / 2 + 0.04, w / 2 - 0.02, y + gh, d / 2 - 0.03, nm, WHITE, [0.2, 0.18, 0.16]); }
  gb.box(frameKey, -w / 2, y1 - 0.03, -d / 2, w / 2, y1, d / 2, frameCol);
  for (const sx of [-1, 1]) gb.box(frameKey, sx * w / 2 - 0.02, 0, -d / 2, sx * w / 2 + 0.02, y1, d / 2, frameCol);
  if (back) gb.box(frameKey, -w / 2, 0, -d / 2 - 0.015, w / 2, y1, -d / 2, frameCol.map(v => v * 0.8));
}

export const PROPS = {
  /* ---------------- seating */
  'chair-bentwood': { size: () => [0.45, 0.5, 0.9], build(gb, p) { const c = p.c || C.ebony;
    for (const [x, z] of [[-0.17, 0.17], [0.17, 0.17], [-0.15, -0.15], [0.15, -0.15]]) tube(gb, 'woodDk', [x * 1.15, 0, z * 1.2], [x, 0.45, z], 0.014, c);
    cyl(gb, 'woodDk', 0, 0.44, 0, 0.21, 0.21, 0.035, c, 20); gb.push(T(0, 0.2, 0)); gb.geo('woodDk', shape('torus', 0.16, 0.008, 6, 20), c, 1, true); gb.pop();
    gb.push(T(0, 0.72, -0.17).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2 - 0.12))); gb.geo('woodDk', shape('torus', 0.17, 0.012, 6, 18, Math.PI), c, 1, true); gb.pop();
    for (const x of [-0.17, 0.17]) tube(gb, 'woodDk', [x, 0.45, -0.17], [x, 0.74, -0.2], 0.013, c); } },
  'chair-wood': { size: () => [0.46, 0.5, 0.92], build(gb, p) { const c = p.c || C.oak, k = p.key || 'wood';
    legs4(gb, k, 0.42, 0.42, 0.44, 0.02, c, 0.03, 0.8); rb(gb, k, 0, 0.46, 0, 0.44, 0.04, 0.44, 0.01, c);
    for (const x of [-0.19, 0.19]) gb.box(k, x - 0.02, 0.46, -0.22, x + 0.02, 0.92, -0.18, c);
    for (const y of [0.62, 0.74, 0.86]) gb.box(k, -0.19, y, -0.215, 0.19, y + 0.05, -0.19, c);
    if (p.cushion) rb(gb, 'fabric', 0, 0.49, 0.01, 0.4, 0.04, 0.4, 0.015, p.cushion); } },
  'chair-diner': { size: () => [0.45, 0.5, 0.86], build(gb, p) { const c = p.c || C.red;
    for (const [x, z] of [[-0.18, 0.18], [0.18, 0.18], [-0.18, -0.18], [0.18, -0.18]]) cyl(gb, 'metal', x, 0, z, 0.012, 0.012, 0.44, C.chrome, 8);
    rb(gb, 'leather', 0, 0.48, 0, 0.44, 0.08, 0.44, 0.03, c); rb(gb, 'leather', 0, 0.72, -0.2, 0.42, 0.3, 0.06, 0.03, c);
    for (const x of [-0.18, 0.18]) tube(gb, 'metal', [x, 0.44, -0.2], [x, 0.6, -0.21], 0.011, C.chrome); } },
  'chair-office': { size: () => [0.6, 0.6, 1.0], build(gb, p) { const c = p.c || [0.12, 0.12, 0.13];
    for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; tube(gb, 'plastic', [0, 0.07, 0], [Math.cos(a) * 0.3, 0.05, Math.sin(a) * 0.3], 0.018, C.black); sph(gb, 'plastic', Math.cos(a) * 0.3, 0.03, Math.sin(a) * 0.3, 0.028, C.black); }
    cyl(gb, 'metal', 0, 0.07, 0, 0.025, 0.025, 0.35, C.chrome); rb(gb, 'fabric', 0, 0.47, 0.02, 0.48, 0.08, 0.46, 0.03, c); rb(gb, 'fabric', 0, 0.78, -0.22, 0.44, 0.5, 0.06, 0.03, c);
    tube(gb, 'plastic', [0, 0.45, -0.18], [0, 0.6, -0.24], 0.02, C.black); for (const x of [-0.24, 0.24]) { tube(gb, 'plastic', [x, 0.48, 0], [x, 0.66, 0], 0.012, C.black); rb(gb, 'plastic', x, 0.67, 0.02, 0.05, 0.03, 0.24, 0.01, C.black); } } },
  'chair-lounge': { size: p => [p.w || 0.85, 0.85, 0.82], build(gb, p) { const w = p.w || 0.85, c = p.c || [0.25, 0.32, 0.22], k = p.key || 'velvet';
    rb(gb, k, 0, 0.2, 0.0, w, 0.22, 0.8, 0.05, c); rb(gb, k, 0, 0.36, 0.06, w - 0.26, 0.14, 0.66, 0.06, c.map(v => v * 1.08)); rb(gb, k, 0, 0.55, -0.31, w, 0.55, 0.18, 0.06, c);
    for (const x of [-1, 1]) rb(gb, k, x * (w / 2 - 0.08), 0.45, 0.0, 0.16, 0.32, 0.8, 0.06, c);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(gb, 'woodDk', sx * (w / 2 - 0.08), 0, sz * 0.32, 0.02, 0.025, 0.1, C.walnut, 8); } },
  sofa: { size: p => [p.w || 2.0, 0.9, 0.85], build(gb, p) { const w = p.w || 2.0, c = p.c || [0.3, 0.28, 0.4], k = p.key || 'fabric', n = Math.max(2, Math.round(w / 0.7));
    rb(gb, k, 0, 0.2, 0.02, w, 0.22, 0.86, 0.04, c); for (let i = 0; i < n; i++) { const cw = (w - 0.3) / n; rb(gb, k, -w / 2 + 0.15 + cw * (i + 0.5), 0.38, 0.08, cw - 0.02, 0.15, 0.68, 0.06, c.map(v => v * 1.06)); rb(gb, k, -w / 2 + 0.15 + cw * (i + 0.5), 0.62, -0.28, cw - 0.03, 0.42, 0.2, 0.08, c.map(v => v * 1.04)); }
    rb(gb, k, 0, 0.5, -0.38, w, 0.6, 0.14, 0.05, c); for (const x of [-1, 1]) rb(gb, k, x * (w / 2 - 0.07), 0.42, 0.02, 0.14, 0.4, 0.86, 0.05, c);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(gb, 'woodDk', sx * (w / 2 - 0.08), 0, sz * 0.34, 0.02, 0.025, 0.09, C.walnut, 8);
    if (p.pillows) for (const x of [-1, 1]) { gb.push(T(x * (w / 2 - 0.35), 0.62, -0.16, x * 0.2)); gb.push(new THREE.Matrix4().makeRotationX(-0.25)); gb.geo('fabric', shape('rbox', 0.4, 0.36, 0.12, 0.05, 2), p.pillows, 1, true); gb.pop(); gb.pop(); } } },
  'stool-bar': { size: () => [0.42, 0.42, 0.78], build(gb, p) { const c = p.c || C.red;
    lth(gb, 'metal', 0, 0, 0, [[0.001, 0], [0.2, 0], [0.2, 0.02], [0.05, 0.04], [0.03, 0.06], [0.001, 0.06]], C.chrome); cyl(gb, 'metal', 0, 0.05, 0, 0.025, 0.025, 0.66, C.chrome);
    gb.push(T(0, 0.32, 0).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2))); gb.geo('metal', shape('torus', 0.15, 0.01, 6, 20), C.chrome, 1, true); gb.pop();
    cyl(gb, 'metal', 0, 0.69, 0, 0.19, 0.17, 0.03, C.chrome, 20); rb(gb, 'leather', 0, 0.74, 0, 0.38, 0.08, 0.38, 0.035, c, 3); } },
  banquette: { size: p => [p.w || 2.4, 0.65, 1.05], build(gb, p) { const w = p.w || 2.4, c = p.c || [0.45, 0.08, 0.1], k = p.key || 'leather', n = Math.max(1, Math.round(w / 0.55));
    gb.box('woodDk', -w / 2, 0, -0.3, w / 2, 0.36, 0.3, p.wood || C.walnut); rb(gb, k, 0, 0.43, 0.02, w, 0.12, 0.56, 0.04, c);
    for (let i = 0; i < n; i++) { const cw = w / n; rb(gb, k, -w / 2 + cw * (i + 0.5), 0.78, -0.26, cw - 0.015, 0.55, 0.12, 0.05, c); }
    gb.box('woodDk', -w / 2, 1.04, -0.34, w / 2, 1.08, -0.18, p.wood || C.walnut); } },
  booth: { size: () => [1.25, 2.3, 1.2], build(gb, p) { const c = p.c || C.red, tc = p.top || [0.9, 0.86, 0.78];
    for (const s of [-1, 1]) { gb.push(T(0, 0, s * 0.82, s > 0 ? Math.PI : 0)); gb.box('plastic', -0.62, 0, -0.32, 0.62, 0.4, 0.3, [0.2, 0.2, 0.2]); rb(gb, 'leather', 0, 0.46, 0.0, 1.22, 0.12, 0.58, 0.04, c); rb(gb, 'leather', 0, 0.86, -0.3, 1.22, 0.7, 0.16, 0.06, c); gb.box('metal', -0.62, 1.2, -0.39, 0.62, 1.22, -0.21, C.chrome); gb.pop(); }
    cyl(gb, 'metal', 0, 0, 0, 0.05, 0.22, 0.04, C.chrome, 16); cyl(gb, 'metal', 0, 0.03, 0, 0.04, 0.04, 0.7, C.chrome); rb(gb, 'plastic', 0, 0.74, 0, 1.15, 0.035, 0.72, 0.012, tc, 3); gb.box('metal', -0.575, 0.725, -0.36, 0.575, 0.76, 0.36, C.chrome, 1, 'ud'); } },
  bench: { size: p => [p.w || 1.6, 0.45, 0.46], build(gb, p) { const w = p.w || 1.6, c = p.c || C.oak;
    for (let i = 0; i < 4; i++) rb(gb, 'wood', 0, 0.43, -0.16 + i * 0.105, w, 0.035, 0.09, 0.01, c); for (const x of [-1, 1]) { gb.box('metal', x * (w / 2 - 0.12) - 0.03, 0, -0.2, x * (w / 2 - 0.12) + 0.03, 0.42, 0.2, p.legs || C.iron); } } },
  /* ---------------- tables */
  'table-round': { size: p => [(p.r || 0.4) * 2, (p.r || 0.4) * 2, p.h || 0.75], build(gb, p) { const r = p.r || 0.4, h = p.h || 0.75, top = p.top || 'marble';
    lth(gb, 'metal', 0, 0, 0, [[0.001, 0], [0.26, 0], [0.26, 0.015], [0.06, 0.05], [0.035, 0.08], [0.001, 0.08]], p.base || C.iron); cyl(gb, 'metal', 0, 0.06, 0, 0.03, 0.035, h - 0.08, p.base || C.iron, 12);
    if (p.cloth) { lth(gb, 'fabric', 0, h - 0.3, 0, [[r + 0.08, 0], [r + 0.05, 0.27], [r, 0.3], [0.001, 0.31]], p.cloth, 28); }
    else cyl(gb, top, 0, h - 0.03, 0, r, r - 0.005, 0.03, p.topCol || WHITE, 28); } },
  'table-sq': { size: p => [p.w || 0.7, p.d || 0.7, p.h || 0.75], build(gb, p) { const w = p.w || 0.7, d = p.d || 0.7, h = p.h || 0.75, k = p.key || 'wood', c = p.c || C.walnut;
    legs4(gb, k, w - 0.04, d - 0.04, h - 0.04, 0.025, c, 0.04, 0.7); gb.box(k, -w / 2 + 0.05, h - 0.12, -d / 2 + 0.05, w / 2 - 0.05, h - 0.04, d / 2 - 0.05, c);
    if (p.cloth) { gb.box('fabric', -w / 2 - 0.02, h - 0.04, -d / 2 - 0.02, w / 2 + 0.02, h, d / 2 + 0.02, p.cloth); for (const s of [-1, 1]) { gb.box('fabric', -w / 2 - 0.02, h - 0.28, s * (d / 2 + 0.02) - 0.005, w / 2 + 0.02, h, s * (d / 2 + 0.02) + 0.005, p.cloth); gb.box('fabric', s * (w / 2 + 0.02) - 0.005, h - 0.28, -d / 2 - 0.02, s * (w / 2 + 0.02) + 0.005, h, d / 2 + 0.02, p.cloth); } }
    else rb(gb, p.topKey || k, 0, h - 0.02, 0, w, 0.04, d, 0.01, p.topCol || c); } },
  desk: { size: p => [p.w || 1.5, p.d || 0.75, 0.76], build(gb, p) { const w = p.w || 1.5, d = p.d || 0.75, c = p.c || C.walnut, k = p.key || 'woodDk';
    rb(gb, k, 0, 0.74, 0, w, 0.04, d, 0.01, c); gb.box(k, -w / 2 + 0.02, 0, -d / 2 + 0.02, -w / 2 + 0.45, 0.72, d / 2 - 0.02, c);
    for (let i = 0; i < 3; i++) { gb.box(k, -w / 2 + 0.04, 0.06 + i * 0.22, d / 2 - 0.02, -w / 2 + 0.43, 0.25 + i * 0.22, d / 2, c.map(v => v * 0.92)); gb.box('metal', -w / 2 + 0.2, 0.17 + i * 0.22, d / 2, -w / 2 + 0.27, 0.19 + i * 0.22, d / 2 + 0.02, C.brass); }
    gb.box(k, w / 2 - 0.05, 0, -d / 2 + 0.02, w / 2 - 0.02, 0.72, d / 2 - 0.02, c); gb.box(k, -w / 2 + 0.45, 0.3, -d / 2 + 0.03, w / 2 - 0.05, 0.72, -d / 2 + 0.05, c); } },
  'table-coffee': { size: p => [p.w || 1.1, 0.6, 0.42], build(gb, p) { const w = p.w || 1.1; legs4(gb, 'woodDk', w - 0.06, 0.54, 0.38, 0.02, p.c || C.walnut, 0.03, 0.8); rb(gb, p.topKey || 'woodDk', 0, 0.4, 0, w, 0.04, 0.6, 0.012, p.topCol || p.c || C.walnut);
    gb.goodsBox(-0.25, 0.42, -0.12, 0.05, 0.45, 0.1, 'magazines'); } },
  /* ---------------- counters, bars, shelving */
  counter: { size: p => [p.w || 2, p.d || 0.7, p.h || 1.0], build(gb, p) { const w = p.w || 2, d = p.d || 0.7, h = p.h || 1.0, k = p.key || 'woodDk', c = p.c || C.walnut, n = Math.max(1, Math.round(w / 0.8));
    gb.box(k, -w / 2 + 0.03, 0.1, -d / 2, w / 2 - 0.03, h - 0.04, d / 2 - 0.04, c); gb.box(k, -w / 2 + 0.06, 0, -d / 2, w / 2 - 0.06, 0.1, d / 2 - 0.09, c.map(v => v * 0.5));
    for (let i = 0; i < n; i++) { const pw = (w - 0.06) / n, x0 = -w / 2 + 0.03 + i * pw; gb.box(k, x0 + 0.06, 0.18, d / 2 - 0.04, x0 + pw - 0.06, h - 0.14, d / 2 - 0.02, c.map(v => v * 0.88)); gb.box(k, x0 + 0.1, 0.22, d / 2 - 0.02, x0 + pw - 0.1, h - 0.18, d / 2 - 0.01, c); }
    rb(gb, p.top || 'marble', 0, h - 0.02, 0.0, w, 0.045, d + 0.02, 0.008, p.topCol || WHITE); } },
  bar: { size: p => [p.w || 3, 0.75, 1.12], build(gb, p) { const w = p.w || 3, c = p.c || C.cherry, n = Math.max(1, Math.round(w / 0.9));
    PROPS.counter.build(gb, { w, d: 0.62, h: 1.06, key: 'woodDk', c, top: p.top || 'woodDk', topCol: p.topCol || c.map(v => v * 0.8) });
    rb(gb, 'woodDk', 0, 1.08, 0.24, w, 0.06, 0.2, 0.025, c.map(v => v * 0.75), 3);
    tube(gb, 'metal', [-w / 2 + 0.05, 0.2, 0.42], [w / 2 - 0.05, 0.2, 0.42], 0.025, C.brass); for (let i = 0; i <= n; i++) tube(gb, 'metal', [-w / 2 + 0.05 + i * (w - 0.1) / n, 0.2, 0.42], [-w / 2 + 0.05 + i * (w - 0.1) / n, 0.2, 0.28], 0.015, C.brass); } },
  backbar: { size: p => [p.w || 3, 0.5, p.h || 2.6], build(gb, p) { const w = p.w || 3, h = p.h || 2.6, c = p.c || C.cherry, n = Math.max(1, Math.round(w / 1.2));
    gb.box('woodDk', -w / 2, 0, -0.25, w / 2, 0.95, 0.25, c); rb(gb, 'marble', 0, 0.97, 0, w, 0.04, 0.52, 0.008, p.topCol || WHITE);
    for (let i = 0; i < n; i++) { const bw = w / n, x0 = -w / 2 + i * bw; gb.box('woodDk', x0 + 0.06, 0.12, 0.25, x0 + bw - 0.06, 0.85, 0.27, c.map(v => v * 0.85));
      gb.box('ceramic', x0 + 0.08, 1.05, -0.245, x0 + bw - 0.08, h - 0.4, -0.24, [0.45, 0.47, 0.5]);   // the mirror
      for (const y of [1.2, 1.62]) { gb.box('woodDk', x0 + 0.05, y - 0.025, -0.24, x0 + bw - 0.05, y, 0.02, c); gb.goodsBox(x0 + 0.08, y, -0.2, x0 + bw - 0.08, y + 0.36, -0.02, i % 2 ? 'liquor' : 'wine', WHITE); } }
    for (let i = 0; i <= n; i++) gb.box('woodDk', -w / 2 + i * w / n - 0.05, 0.97, -0.25, -w / 2 + i * w / n + 0.05, h, 0.06, c);
    gb.box('woodDk', -w / 2 - 0.05, h - 0.3, -0.25, w / 2 + 0.05, h, 0.12, c); rb(gb, 'woodDk', 0, h, -0.06, w + 0.2, 0.08, 0.4, 0.03, c.map(v => v * 0.8)); } },
  'shelf-wall': { size: p => [p.w || 1.2, p.d || 0.4, p.h || 2.1], build(gb, p) { const w = p.w || 1.2, d = p.d || 0.4, h = p.h || 2.1, n = p.n || 5;
    gb.box(p.key || 'plastic', -w / 2, 0, -d / 2, w / 2, 0.12, d / 2, (p.c || [0.85, 0.85, 0.83]).map(v => v * 0.7));
    goodsShelves(gb, w, d, 0.12, h, n, p.goods || ['cans', 'boxes'], p.key || 'plastic', p.c || [0.85, 0.85, 0.83]);
    if (p.sign) gb.goodsBox(-w / 2, h, -d / 2, w / 2, h + 0.18, d / 2, p.sign); } },
  gondola: { size: p => [p.w || 2.4, 1.0, p.h || 1.55], build(gb, p) { const w = p.w || 2.4, h = p.h || 1.55, n = 4, c = p.c || [0.88, 0.88, 0.86];
    for (const s of [-1, 1]) { gb.push(T(0, 0, s * 0.24, s > 0 ? 0 : Math.PI)); goodsShelves(gb, w, 0.46, 0.12, h, n, p.goods || ['cans', 'boxes', 'chips'], 'plastic', c, false); gb.pop(); }
    gb.box('plastic', -w / 2, 0, -0.03, w / 2, h, 0.03, c.map(v => v * 0.9)); gb.box('plastic', -w / 2, 0, -0.47, w / 2, 0.12, 0.47, c.map(v => v * 0.6)); } },
  'case-glass': { size: p => [p.w || 1.6, 0.6, 1.0], build(gb, p) { const w = p.w || 1.6, c = p.c || C.walnut, k = p.key || 'woodDk';
    gb.box(k, -w / 2, 0, -0.3, w / 2, 0.55, 0.3, c); gb.box('metal', -w / 2, 0.55, -0.3, w / 2, 0.58, 0.3, p.trim || C.brass);
    gb.goodsQuad([[-w / 2 + 0.04, 0.59, 0.26], [w / 2 - 0.04, 0.59, 0.26], [w / 2 - 0.04, 0.59, -0.26], [-w / 2 + 0.04, 0.59, -0.26]], p.goods || 'jewels');
    gb.box('glass', -w / 2 + 0.01, 0.58, -0.29, w / 2 - 0.01, 0.98, 0.29, WHITE);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) gb.box('metal', sx * w / 2 - 0.015, 0.58, sz * 0.3 - 0.015, sx * w / 2 + 0.015, 1.0, sz * 0.3 + 0.015, p.trim || C.brass);
    gb.box('metal', -w / 2, 0.98, -0.3, w / 2, 1.0, 0.3, p.trim || C.brass, 1, 'd'); } },
  'deli-case': { size: p => [p.w || 2.2, 0.95, 1.3], build(gb, p) { const w = p.w || 2.2, c = p.c || [0.85, 0.86, 0.85];
    gb.box('plastic', -w / 2, 0, -0.45, w / 2, 0.85, 0.42, c); gb.box('brushed', -w / 2, 0, 0.42, w / 2, 0.15, 0.46, C.steel);
    gb.goodsQuad([[-w / 2 + 0.05, 0.86, 0.35], [w / 2 - 0.05, 0.86, 0.35], [w / 2 - 0.05, 0.86, -0.35], [-w / 2 + 0.05, 0.86, -0.35]], p.goods || 'deli');
    const N = 6; for (let i = 0; i < N; i++) { const a0 = i / N * Math.PI / 2, a1 = (i + 1) / N * Math.PI / 2, R = 0.42;
      const P = a => [0.42 - (1 - Math.cos(a)) * 0.05, 0.86 + Math.sin(a) * R * 0.95]; void P;
      const z0 = 0.42 - Math.sin(a0) * 0.12, y0 = 0.86 + Math.sin(a0) * 0.4, z1 = 0.42 - Math.sin(a1) * 0.12 - (a1 / (Math.PI / 2)) * 0.3, y1 = 0.86 + Math.sin(a1) * 0.4;
      gb.poly('glass', [[-w / 2, y0, z0 - (a0 / (Math.PI / 2)) * 0.3], [w / 2, y0, z0 - (a0 / (Math.PI / 2)) * 0.3], [w / 2, y1, z1], [-w / 2, y1, z1]], WHITE); }
    gb.box('plastic', -w / 2, 1.26, -0.45, w / 2, 1.3, -0.1, c); for (const x of [-w / 2, w / 2]) gb.box('plastic', x - 0.02, 0.85, -0.45, x + 0.02, 1.3, 0.42, c);
    gb.box('lamp', -w / 2 + 0.05, 1.255, -0.4, w / 2 - 0.05, 1.26, -0.15, [1, 0.97, 0.9]); } },
  fridge: { size: p => [p.w || 0.8, 0.75, 2.05], build(gb, p) { const w = p.w || 0.8, n = p.doors || 1, g = p.goods || 'beer';
    gb.box('plastic', -w / 2, 0, -0.37, w / 2, 2.05, 0.3, [0.15, 0.15, 0.16]);
    for (let i = 0; i < n; i++) { const dw = w / n, x0 = -w / 2 + i * dw; gb.goodsQuad([[x0 + 0.05, 0.12, 0.2], [x0 + dw - 0.05, 0.12, 0.2], [x0 + dw - 0.05, 1.85, 0.2], [x0 + 0.05, 1.85, 0.2]], g, [1.1, 1.1, 1.1]);
      gb.box('lamp', x0 + 0.06, 1.86, 0.1, x0 + dw - 0.06, 1.88, 0.25, [0.9, 0.95, 1.0]);
      gb.box('metal', x0 + 0.01, 0.08, 0.3, x0 + 0.04, 1.92, 0.33, C.steel); gb.box('metal', x0 + dw - 0.04, 0.08, 0.3, x0 + dw - 0.01, 1.92, 0.33, C.steel); gb.box('metal', x0 + 0.01, 0.06, 0.3, x0 + dw - 0.01, 0.1, 0.33, C.steel); gb.box('metal', x0 + 0.01, 1.9, 0.3, x0 + dw - 0.01, 1.94, 0.33, C.steel);
      gb.poly('glass', [[x0 + 0.03, 0.1, 0.32], [x0 + dw - 0.03, 0.1, 0.32], [x0 + dw - 0.03, 1.91, 0.32], [x0 + 0.03, 1.91, 0.32]], WHITE); gb.box('metal', x0 + dw - 0.09, 0.8, 0.33, x0 + dw - 0.07, 1.3, 0.37, C.chrome); }
    gb.goodsBox(-w / 2, 1.95, 0.3, w / 2, 2.05, 0.31, 'candy'); } },
  'rack-clothes': { size: p => [p.w || 1.4, 0.6, 1.6], build(gb, p) { const w = p.w || 1.4, r = new Rand(p.seed || 1);
    for (const x of [-w / 2, w / 2]) { tube(gb, 'metal', [x, 0.04, 0], [x, 1.55, 0], 0.014, C.chrome); tube(gb, 'metal', [x, 0.04, -0.28], [x, 0.04, 0.28], 0.014, C.chrome); }
    tube(gb, 'metal', [-w / 2, 1.55, 0], [w / 2, 1.55, 0], 0.012, C.chrome);
    const n = Math.round(w / 0.09); for (let i = 0; i < n; i++) { const x = -w / 2 + 0.08 + i * (w - 0.16) / (n - 1), c = r.pick(p.cols || [[0.15, 0.2, 0.35], [0.5, 0.1, 0.12], [0.85, 0.82, 0.76], [0.12, 0.12, 0.12], [0.35, 0.45, 0.3], [0.7, 0.55, 0.4]]); const L = 0.7 + r.f() * 0.4;
      gb.push(T(x, 1.5, 0, (r.f() - 0.5) * 0.12)); rb(gb, 'fabric', 0, -L / 2, 0, 0.035, L, 0.48, 0.015, c, 1); gb.box('plastic', -0.01, -0.02, -0.2, 0.01, 0.05, 0.2, C.black); gb.pop(); } } },
  'table-display': { size: p => [p.w || 1.4, p.d || 0.8, 0.8], build(gb, p) { const w = p.w || 1.4, d = p.d || 0.8, h = p.h || 0.78;
    PROPS['table-sq'].build(gb, { w, d, h, key: 'wood', c: p.c || C.oak }); const g = p.goods || ['folded'];
    for (let i = 0; i < 3; i++) { const x0 = -w / 2 + 0.08 + i * (w - 0.16) / 3, x1 = x0 + (w - 0.16) / 3 - 0.06, y1 = h + (p.stackH || 0.18); gb.goodsBox(x0, h, -d / 2 + 0.1, x1, y1, d / 2 - 0.1, g[i % g.length]); gb.goodsQuad([[x0, y1 + 0.002, d / 2 - 0.1], [x1, y1 + 0.002, d / 2 - 0.1], [x1, y1 + 0.002, -d / 2 + 0.1], [x0, y1 + 0.002, -d / 2 + 0.1]], p.top || (g[i % g.length] === 'folded' || g[i % g.length] === 'tees' ? 'tees' : 'magazines')); } } },
  'bins-records': { size: p => [p.w || 1.6, 0.8, 0.95], build(gb, p) { const w = p.w || 1.6, c = p.c || C.oak;
    gb.box('wood', -w / 2, 0, -0.4, w / 2, 0.55, 0.4, c); for (const s of [-1, 1]) { gb.push(T(0, 0.55, s * 0.2)); gb.push(new THREE.Matrix4().makeRotationX(-s * 0.35));
      gb.goodsQuad([[-w / 2 + 0.04, 0.32, 0.18 * s], [w / 2 - 0.04, 0.32, 0.18 * s], [w / 2 - 0.04, 0.32, -0.18 * s], [-w / 2 + 0.04, 0.32, -0.18 * s]].map(q => s > 0 ? q : q), 'records');
      gb.box('wood', -w / 2, 0, -0.19, w / 2, 0.3, 0.19, c.map(v => v * 0.9), 1, 'u'); gb.pop(); gb.pop(); }
    for (const x of [-w / 2, 0, w / 2]) gb.box('wood', x - 0.02, 0.55, -0.4, x + 0.02, 0.92, 0.4, c); } },
  washer: { size: () => [0.68, 0.7, 0.95], build(gb, p) { const c = p.c || [0.93, 0.93, 0.92];
    rb(gb, 'plastic', 0, 0.47, 0, 0.68, 0.94, 0.68, 0.03, c); gb.box('plastic', -0.33, 0.8, 0.3, 0.33, 0.93, 0.35, [0.25, 0.27, 0.3]); gb.box('lamp', 0.1, 0.84, 0.35, 0.22, 0.88, 0.352, [0.3, 1, 0.4]);
    gb.push(T(0, 0.45, 0.345).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2))); gb.geo('metal', shape('torus', 0.19, 0.03, 8, 24), C.chrome, 1, true); gb.pop();
    gb.push(T(0, 0.45, 0.35).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2))); gb.geo('glass', shape('cyl', 0.18, 0.18, 0.01, 24), WHITE); gb.pop(); cyl(gb, 'plastic', 0, 0.45, 0.25, 0.17, 0.17, 0.02, [0.2, 0.2, 0.22], 20, 0, Math.PI / 2);
    gb.box('metal', -0.12, 0.88, 0.3, -0.04, 0.91, 0.36, C.chrome); } },
  dryer: { size: () => [0.75, 0.75, 1.9], build(gb, p) { const c = p.c || [0.85, 0.86, 0.86];
    for (const y of [0, 0.95]) { gb.push(T(0, y, 0)); rb(gb, 'plastic', 0, 0.47, 0, 0.74, 0.94, 0.72, 0.02, c); gb.push(T(0, 0.48, 0.365).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2))); gb.geo('metal', shape('torus', 0.25, 0.03, 8, 24), C.steel, 1, true); gb.pop();
      gb.push(T(0, 0.48, 0.37).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2))); gb.geo('glass', shape('cyl', 0.24, 0.24, 0.01, 24), WHITE); gb.pop(); cyl(gb, 'plastic', 0, 0.48, 0.2, 0.24, 0.24, 0.02, [0.1, 0.1, 0.12], 20, 0, Math.PI / 2); gb.box('lamp', 0.2, 0.85, 0.36, 0.32, 0.89, 0.37, [1, 0.3, 0.2]); gb.pop(); } } },
  teller: { size: p => [p.w || 4, 0.8, 2.3], build(gb, p) { const w = p.w || 4, n = Math.max(2, Math.round(w / 1.4));
    PROPS.counter.build(gb, { w, d: 0.7, h: 1.1, key: 'woodDk', c: C.walnut, top: 'marble' });
    for (let i = 0; i < n; i++) { const x0 = -w / 2 + i * w / n; gb.box('metal', x0 - 0.04, 1.12, -0.04, x0 + 0.04, 2.3, 0.04, C.bronze);
      for (let k = 1; k < 9; k++) { const x = x0 + k * (w / n) / 9; tube(gb, 'metal', [x, 1.55, 0], [x, 2.15, 0], 0.008, C.brass); }
      gb.box('metal', x0, 1.12, -0.03, x0 + w / n, 1.18, 0.03, C.bronze); gb.box('metal', x0, 2.12, -0.03, x0 + w / n, 2.18, 0.03, C.bronze); gb.box('metal', x0, 1.5, -0.03, x0 + w / n, 1.55, 0.03, C.bronze);
      gb.box('lamp', x0 + 0.3, 1.2, -0.02, x0 + w / n - 0.3, 1.42, 0.02, [0.9, 0.85, 0.6]); }
    gb.box('metal', w / 2 - 0.04, 1.12, -0.04, w / 2 + 0.04, 2.3, 0.04, C.bronze); gb.box('woodDk', -w / 2 - 0.05, 2.18, -0.06, w / 2 + 0.05, 2.32, 0.06, C.walnut); } },
  reception: { size: p => [p.w || 3, 0.9, 1.15], build(gb, p) { const w = p.w || 3, c = p.c || C.walnut;
    PROPS.counter.build(gb, { w, d: 0.85, h: 1.12, key: 'woodDk', c, top: p.top || 'marble', topCol: p.topCol });
    gb.box('woodDk', -w / 2 + 0.1, 0, -0.45, w / 2 - 0.1, 0.76, -0.1, c.map(v => v * 0.8)); gb.box('metal', -w / 2, 0.95, 0.42, w / 2, 0.98, 0.45, C.brass);
    sph(gb, 'metal', -w / 2 + 0.3, 1.2, 0.1, 0.05, C.brass); } },
  'security-desk': { size: p => [p.w || 2.4, 0.9, 1.1], build(gb, p) { const w = p.w || 2.4; PROPS.counter.build(gb, { w, d: 0.8, h: 1.08, key: p.key || 'walnut', c: p.c || [0.6, 0.45, 0.3], top: 'marbleDk' });
    for (const x of [-0.5, 0.4]) { gb.push(T(x, 0.78, -0.2, Math.PI)); PROPS.monitor.build(gb, {}); gb.pop(); } gb.box('woodDk', -w / 2 + 0.1, 0, -0.42, w / 2 - 0.1, 0.76, -0.1, [0.3, 0.2, 0.12]); } },
  turnstile: { size: () => [0.25, 1.2, 1.0], build(gb) { rb(gb, 'brushed', 0, 0.5, 0, 0.22, 1.0, 1.15, 0.04, C.steel); gb.box('lamp', -0.08, 1.0, 0.45, 0.08, 1.01, 0.52, [0.2, 1, 0.4]); gb.poly('glass', [[0.12, 0.35, -0.5], [0.12, 0.35, 0.5], [0.12, 1.25, 0.5], [0.12, 1.25, -0.5]], WHITE); } },
  mailboxes: { size: p => [p.w || 1.2, 0.12, 1.4], build(gb, p) { const w = p.w || 1.2, nx = Math.round(w / 0.16), ny = 7;
    gb.box('metal', -w / 2 - 0.04, 0.5, -0.06, w / 2 + 0.04, 1.95, 0.06, C.bronze);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x0 = -w / 2 + i * w / nx + 0.01, y0 = 0.55 + j * 0.2; gb.box('metal', x0, y0, 0.06, x0 + w / nx - 0.02, y0 + 0.17, 0.07, C.brass); gb.box('plastic', x0 + 0.03, y0 + 0.11, 0.07, x0 + w / nx - 0.05, y0 + 0.14, 0.075, [0.95, 0.94, 0.9]); } } },
  'barber-chair': { size: () => [0.7, 0.9, 1.2], build(gb, p) { const c = p.c || [0.55, 0.08, 0.08];
    lth(gb, 'metal', 0, 0, 0, [[0.001, 0], [0.32, 0], [0.32, 0.04], [0.12, 0.08], [0.08, 0.35], [0.001, 0.35]], C.chrome); rb(gb, 'leather', 0, 0.52, 0.05, 0.56, 0.16, 0.55, 0.05, c);
    rb(gb, 'leather', 0, 0.9, -0.22, 0.52, 0.65, 0.14, 0.06, c); rb(gb, 'leather', 0, 1.3, -0.24, 0.26, 0.14, 0.12, 0.05, c); for (const x of [-0.3, 0.3]) rb(gb, 'metal', x, 0.72, 0.05, 0.06, 0.05, 0.5, 0.02, C.chrome);
    gb.box('metal', -0.2, 0.2, 0.35, 0.2, 0.24, 0.6, C.chrome); } },
  'mirror-station': { size: p => [p.w || 1.1, 0.4, 2.1], build(gb, p) { const w = p.w || 1.1; gb.box('woodDk', -w / 2, 0, -0.2, w / 2, 0.85, 0.2, p.c || C.walnut); rb(gb, 'marble', 0, 0.86, 0, w, 0.04, 0.42, 0.01, WHITE);
    gb.box('metal', -w / 2 + 0.05, 1.0, -0.2, w / 2 - 0.05, 2.05, -0.17, C.chrome); gb.box('ceramic', -w / 2 + 0.08, 1.03, -0.17, w / 2 - 0.08, 2.02, -0.165, [0.5, 0.52, 0.55]);
    gb.goodsBox(-w / 2 + 0.1, 0.88, -0.1, w / 2 - 0.1, 1.05, 0.05, 'hair'); for (const x of [-w / 2 + 0.02, w / 2 - 0.02]) { gb.box('lamp', x - 0.025, 1.1, -0.18, x + 0.025, 1.95, -0.14, [1, 0.95, 0.85]); } } },
  'oven-pizza': { size: () => [1.6, 1.4, 2.2], build(gb, p) { gb.box('brick', -0.8, 0, -0.7, 0.8, 1.0, 0.7, [0.85, 0.75, 0.7]);
    lth(gb, 'brick', 0, 1.0, 0, [[0.78, 0], [0.75, 0.35], [0.55, 0.75], [0.25, 0.95], [0.001, 1.0]], p.c || [0.8, 0.45, 0.3], 24);
    gb.box('plastic', -0.3, 1.05, 0.62, 0.3, 1.45, 0.72, [0.04, 0.03, 0.02]); gb.box('lamp', -0.26, 1.06, 0.6, 0.26, 1.2, 0.61, [1, 0.45, 0.12]); cyl(gb, 'metal', 0.35, 1.95, -0.3, 0.12, 0.12, 0.8, C.steel); gb.box('metal', -0.35, 1.0, 0.68, 0.35, 1.04, 0.85, C.steel); } },
  espresso: { size: () => [0.7, 0.5, 0.55], build(gb) { rb(gb, 'brushed', 0, 0.22, 0, 0.7, 0.44, 0.5, 0.03, C.chrome); rb(gb, 'plastic', 0, 0.47, -0.05, 0.6, 0.06, 0.38, 0.02, C.red);
    for (const x of [-0.18, 0.18]) { cyl(gb, 'metal', x, 0.18, 0.28, 0.04, 0.04, 0.06, C.black); tube(gb, 'metal', [x, 0.21, 0.31], [x, 0.21, 0.42], 0.012, C.black); }
    for (let i = 0; i < 6; i++) cyl(gb, 'ceramic', -0.25 + i * 0.1, 0.5, -0.1, 0.035, 0.03, 0.07, WHITE, 10); gb.box('metal', -0.3, 0.06, 0.25, 0.3, 0.08, 0.38, C.steel); } },
  register: { size: () => [0.45, 0.4, 0.4], build(gb) { rb(gb, 'plastic', 0, 0.06, 0, 0.42, 0.12, 0.38, 0.02, [0.12, 0.12, 0.13]); gb.push(T(0, 0.12, 0.05).multiply(new THREE.Matrix4().makeRotationX(-0.4))); gb.box('plastic', -0.16, 0, -0.08, 0.16, 0.03, 0.1, [0.2, 0.2, 0.22]); gb.pop();
    gb.box('plastic', -0.02, 0.12, -0.12, 0.02, 0.28, -0.09, [0.15, 0.15, 0.15]); gb.box('plastic', -0.12, 0.25, -0.13, 0.12, 0.38, -0.1, [0.1, 0.1, 0.1]); gb.box('lamp', -0.11, 0.26, -0.1, 0.11, 0.37, -0.099, [0.35, 0.6, 0.9]); } },
  monitor: { size: () => [0.55, 0.2, 0.45], build(gb) { gb.box('plastic', -0.1, 0, -0.08, 0.1, 0.015, 0.08, C.black); gb.box('plastic', -0.015, 0, -0.02, 0.015, 0.2, 0.01, C.black); gb.box('plastic', -0.27, 0.12, -0.02, 0.27, 0.44, 0.0, C.black); gb.box('lamp', -0.26, 0.13, 0.0, 0.26, 0.43, 0.002, [0.35, 0.5, 0.75]);
    gb.box('plastic', -0.22, 0, 0.15, 0.22, 0.015, 0.3, [0.18, 0.18, 0.19]); } },
  plant: { size: p => [0.5 * (p.s || 1), 0.5 * (p.s || 1), 1.2 * (p.s || 1)], build(gb, p) { const s = p.s || 1, r = new Rand(p.seed || 3), pot = p.pot || [0.62, 0.32, 0.2];
    lth(gb, 'ceramic', 0, 0, 0, [[0.001, 0], [0.13 * s, 0], [0.17 * s, 0.3 * s], [0.18 * s, 0.32 * s], [0.001, 0.32 * s]], pot, 16); cyl(gb, 'plastic', 0, 0.3 * s, 0, 0.16 * s, 0.16 * s, 0.015, [0.2, 0.14, 0.1], 14);
    const n = Math.round(26 * s); for (let i = 0; i < n; i++) { const a = r.f() * Math.PI * 2, h = (0.45 + r.f() * 0.75) * s, rr = (0.08 + r.f() * 0.25) * s; const tip = [Math.cos(a) * rr, 0.3 * s + h, Math.sin(a) * rr];
      tube(gb, 'plastic', [0, 0.3 * s, 0], tip, 0.006, [0.2, 0.3, 0.12], 4); gb.push(T(tip[0], tip[1], tip[2], a)); gb.push(new THREE.Matrix4().makeRotationZ(-0.5 - r.f() * 0.7)); gb.push(new THREE.Matrix4().makeTranslation(0.08 * s, 0, 0).scale(new THREE.Vector3(1.9, 0.22, 0.85))); gb.geo('plastic', shape('sphere', 0.08 * s, 8, 5), p.leaf || [0.1 + r.f() * 0.08, 0.28 + r.f() * 0.14, 0.07], 1, true); gb.pop(); gb.pop(); gb.pop(); } } },
  palm: { size: () => [1.3, 1.3, 1.9], build(gb, p) { const r = new Rand(p.seed || 4); lth(gb, 'ceramic', 0, 0, 0, [[0.001, 0], [0.2, 0], [0.24, 0.42], [0.001, 0.42]], p.pot || [0.85, 0.82, 0.75], 16);
    for (let i = 0; i < 4; i++) { const a = i * 1.7, top = [Math.cos(a) * 0.08, 1.4 + r.f() * 0.4, Math.sin(a) * 0.08]; tube(gb, 'wood', [0, 0.4, 0], top, 0.025, [0.5, 0.4, 0.25], 6);
      for (let k = 0; k < 6; k++) { const b = k / 6 * Math.PI * 2 + i; gb.push(T(top[0], top[1], top[2], b)); gb.push(new THREE.Matrix4().makeRotationZ(-0.6 - r.f() * 0.4)); gb.box('plastic', 0, -0.01, -0.06, 0.6, 0.01, 0.06, [0.15, 0.38, 0.12]); gb.pop(); gb.pop(); } } } },
  buckets: { size: p => [p.w || 1.6, 0.4, 0.9], build(gb, p) { const w = p.w || 1.6; gb.box('wood', -w / 2, 0, -0.2, w / 2, 0.35, 0.2, C.pine); gb.goodsQuad([[-w / 2, 0.35, 0.15], [w / 2, 0.35, 0.15], [w / 2, 1.2, -0.1], [-w / 2, 1.2, -0.1]], 'flowers'); } },
  'kitchen-run': { size: p => [p.w || 3, 0.65, 2.3], build(gb, p) { const w = p.w || 3, c = p.c || [0.9, 0.9, 0.87], top = p.top || 'marble', n = Math.max(2, Math.round(w / 0.6));
    gb.box('plastic', -w / 2, 0, -0.3, w / 2, 0.1, 0.25, [0.15, 0.15, 0.15]);
    for (let i = 0; i < n; i++) { const dw = w / n, x0 = -w / 2 + i * dw; gb.box(p.key || 'painted', x0 + 0.005, 0.1, -0.3, x0 + dw - 0.005, 0.88, 0.3, c); gb.box('metal', x0 + dw / 2 - 0.08, 0.78, 0.3, x0 + dw / 2 + 0.08, 0.8, 0.32, C.chrome);
      if (p.upper !== false) { gb.box(p.key || 'painted', x0 + 0.005, 1.45, -0.3, x0 + dw - 0.005, 2.2, 0.03, c); gb.box('metal', x0 + dw / 2 - 0.08, 1.5, 0.03, x0 + dw / 2 + 0.08, 1.52, 0.05, C.chrome); } }
    rb(gb, top, 0, 0.9, 0, w + 0.02, 0.04, 0.64, 0.008, p.topCol || WHITE); gb.box('subway', -w / 2, 0.92, -0.32, w / 2, 1.45, -0.3, WHITE);
    // a sink and a cooker
    gb.box('brushed', -w / 2 + 0.6, 0.86, -0.2, -w / 2 + 1.1, 0.925, 0.15, C.steel); tube(gb, 'metal', [-w / 2 + 0.85, 0.92, -0.25], [-w / 2 + 0.85, 1.15, -0.2], 0.012, C.chrome); tube(gb, 'metal', [-w / 2 + 0.85, 1.15, -0.2], [-w / 2 + 0.85, 1.12, -0.05], 0.012, C.chrome);
    if (w > 1.8) { const x = w / 2 - 0.9; gb.box('brushed', x - 0.3, 0.1, -0.29, x + 0.3, 0.9, 0.31, [0.7, 0.7, 0.7]); gb.box('plastic', x - 0.26, 0.2, 0.31, x + 0.26, 0.6, 0.32, [0.05, 0.05, 0.05]); for (const [dx, dz] of [[-0.14, -0.1], [0.14, -0.1], [-0.14, 0.12], [0.14, 0.12]]) gb.push(T(x + dx, 0.93, dz)), gb.geo('metal', shape('torus', 0.07, 0.008, 4, 16), C.black, 1, true), gb.pop(); }
    if (p.fridge) { gb.box('plastic', w / 2 + 0.02, 0, -0.32, w / 2 + 0.72, 1.95, 0.32, p.fridgeCol || [0.85, 0.85, 0.84]); gb.box('metal', w / 2 + 0.06, 1.0, 0.32, w / 2 + 0.08, 1.6, 0.35, C.chrome); } } },
  bed: { size: p => [p.w || 1.5, 2.1, 1.1], build(gb, p) { const w = p.w || 1.5, c = p.c || [0.85, 0.85, 0.82], wood = p.wood || C.walnut;
    gb.box('woodDk', -w / 2 - 0.04, 0, -1.05, w / 2 + 0.04, 0.35, 1.0, wood); rb(gb, 'fabric', 0, 0.47, -0.02, w, 0.24, 1.98, 0.06, [0.95, 0.95, 0.94]);
    rb(gb, 'fabric', 0, 0.58, 0.2, w + 0.06, 0.06, 1.5, 0.03, c); gb.push(T(0, 0.52, 0.94)); gb.box('fabric', -w / 2 - 0.03, -0.3, -0.02, w / 2 + 0.03, 0.08, 0.02, c); gb.pop();
    for (const x of w > 1.1 ? [-w / 4, w / 4] : [0]) rb(gb, 'fabric', x, 0.66, -0.78, w > 1.1 ? w / 2 - 0.1 : w - 0.2, 0.16, 0.38, 0.07, [0.96, 0.96, 0.95]);
    gb.box('woodDk', -w / 2 - 0.06, 0, -1.1, w / 2 + 0.06, 1.15, -1.02, wood); rb(gb, p.headKey || 'velvet', 0, 0.85, -1.0, w, 0.55, 0.06, 0.03, p.head || [0.3, 0.35, 0.45]); } },
  nightstand: { size: () => [0.5, 0.4, 0.55], build(gb, p) { gb.box('woodDk', -0.25, 0.05, -0.2, 0.25, 0.55, 0.2, p.c || C.walnut); gb.box('woodDk', -0.22, 0.3, 0.2, 0.22, 0.5, 0.21, (p.c || C.walnut).map(v => v * 0.85)); gb.box('metal', -0.04, 0.39, 0.21, 0.04, 0.41, 0.23, C.brass); legs4(gb, 'woodDk', 0.48, 0.38, 0.06, 0.015, p.c || C.walnut, 0.02); } },
  wardrobe: { size: p => [p.w || 1.2, 0.6, 2.1], build(gb, p) { const w = p.w || 1.2, c = p.c || C.walnut; gb.box(p.key || 'woodDk', -w / 2, 0.06, -0.3, w / 2, 2.05, 0.28, c); for (const s of [-1, 1]) { gb.box(p.key || 'woodDk', s > 0 ? 0.005 : -w / 2 + 0.02, 0.1, 0.28, s > 0 ? w / 2 - 0.02 : -0.005, 2.0, 0.3, c.map(v => v * 0.9)); gb.box('metal', s * 0.05 - 0.01, 1.0, 0.3, s * 0.05 + 0.01, 1.25, 0.32, C.brass); } gb.box(p.key || 'woodDk', -w / 2 - 0.02, 2.02, -0.32, w / 2 + 0.02, 2.1, 0.32, c); } },
  dresser: { size: p => [p.w || 1.1, 0.5, 0.85], build(gb, p) { const w = p.w || 1.1, c = p.c || C.oak; gb.box('wood', -w / 2, 0.08, -0.24, w / 2, 0.82, 0.24, c); for (let i = 0; i < 3; i++) { gb.box('wood', -w / 2 + 0.03, 0.12 + i * 0.23, 0.24, w / 2 - 0.03, 0.32 + i * 0.23, 0.26, c.map(v => v * 0.9)); for (const x of [-w / 4, w / 4]) gb.box('metal', x - 0.04, 0.21 + i * 0.23, 0.26, x + 0.04, 0.23 + i * 0.23, 0.28, C.brass); } rb(gb, 'wood', 0, 0.83, 0, w + 0.04, 0.03, 0.52, 0.01, c); legs4(gb, 'wood', w - 0.04, 0.44, 0.08, 0.02, c, 0.02); } },
  tub: { size: () => [0.8, 1.7, 0.6], build(gb, p) { lth(gb, 'ceramic', 0, 0.12, 0, [[0.001, 0.0], [0.32, 0.0], [0.38, 0.2], [0.4, 0.45], [0.37, 0.46], [0.34, 0.22], [0.001, 0.08]], WHITE, 28); for (const s of [-1, 1]) for (const t of [-1, 1]) sph(gb, 'metal', s * 0.3, 0.06, t * 0.25, 0.05, C.brass); /* scaled long */ } },
  'tub-built': { size: () => [1.7, 0.75, 0.58], build(gb) { gb.box('subway', -0.85, 0, 0.32, 0.85, 0.55, 0.375, WHITE); gb.box('ceramic', -0.85, 0.5, -0.375, 0.85, 0.58, 0.375, WHITE, 1, 'd'); gb.box('ceramic', -0.78, 0.15, -0.3, 0.78, 0.5, 0.3, [0.8, 0.85, 0.88], 1, 'u'); tube(gb, 'metal', [0.72, 0.8, -0.37], [0.72, 0.62, -0.25], 0.015, C.chrome); } },
  wc: { size: () => [0.4, 0.7, 0.8], build(gb) { lth(gb, 'ceramic', 0, 0, 0.08, [[0.001, 0], [0.12, 0], [0.15, 0.25], [0.2, 0.38], [0.19, 0.4], [0.001, 0.4]], WHITE, 20); rb(gb, 'ceramic', 0, 0.6, -0.25, 0.4, 0.38, 0.18, 0.03, WHITE); rb(gb, 'plastic', 0, 0.41, 0.08, 0.38, 0.025, 0.44, 0.01, WHITE); } },
  basin: { size: () => [0.6, 0.45, 0.9], build(gb) { lth(gb, 'ceramic', 0, 0, -0.05, [[0.001, 0], [0.08, 0], [0.06, 0.65], [0.001, 0.65]], WHITE, 14); gb.box('ceramic', -0.3, 0.68, -0.22, 0.3, 0.85, 0.22, WHITE); gb.box('ceramic', -0.24, 0.8, -0.15, 0.24, 0.851, 0.17, [0.8, 0.85, 0.88]); tube(gb, 'metal', [0, 0.85, -0.18], [0, 1.0, -0.12], 0.012, C.chrome);
    gb.box('ceramic', -0.28, 1.15, -0.23, 0.28, 1.75, -0.21, [0.55, 0.58, 0.6]); gb.box('metal', -0.3, 1.13, -0.235, 0.3, 1.77, -0.22, C.chrome); } },
  'tv-unit': { size: p => [p.w || 1.6, 0.45, 1.3], build(gb, p) { const w = p.w || 1.6; gb.box('woodDk', -w / 2, 0.1, -0.22, w / 2, 0.55, 0.22, p.c || C.walnut); legs4(gb, 'metal', w - 0.06, 0.4, 0.1, 0.012, C.black, 0.03, 1);
    gb.box('plastic', -0.6, 0.62, -0.04, 0.6, 1.3, 0.0, C.black); gb.box('lamp', -0.58, 0.64, 0.0, 0.58, 1.28, 0.002, p.on ? [0.3, 0.42, 0.6] : [0.04, 0.045, 0.05]); gb.box('plastic', -0.15, 0.55, -0.08, 0.15, 0.62, 0.02, C.black);
    gb.goodsBox(0.25, 0.55, -0.15, 0.7, 0.78, 0.1, 'books2'); } },
  bookcase: { size: p => [p.w || 1.0, 0.35, p.h || 2.0], build(gb, p) { const w = p.w || 1.0, h = p.h || 2.0; goodsShelves(gb, w, 0.33, 0.08, h, p.n || 5, p.goods || ['books', 'books2', 'paperbacks'], p.key || 'woodDk', p.c || C.walnut); gb.box(p.key || 'woodDk', -w / 2, 0, -0.165, w / 2, 0.08, 0.165, (p.c || C.walnut).map(v => v * 0.8)); } },
  rug: { size: p => [p.w || 2, p.d || 1.4, 0.01], build(gb, p) { const w = p.w || 2, d = p.d || 1.4; gb.box(p.key || 'carpetP0', -w / 2, 0, -d / 2, w / 2, 0.012, d / 2, p.c || WHITE); } },
  radiator: { size: p => [p.w || 0.9, 0.22, 0.75], build(gb, p) { const w = p.w || 0.9, n = Math.round(w / 0.07), c = p.c || [0.82, 0.8, 0.74];
    for (let i = 0; i < n; i++) { const x = -w / 2 + (i + 0.5) * w / n; rb(gb, 'metal', x, 0.42, 0, 0.055, 0.6, 0.18, 0.025, c); cyl(gb, 'metal', x, 0.0, 0, 0.012, 0.012, 0.12, c, 6); }
    tube(gb, 'metal', [-w / 2, 0.16, 0], [w / 2, 0.16, 0], 0.025, c); tube(gb, 'metal', [-w / 2, 0.68, 0], [w / 2, 0.68, 0], 0.025, c); for (const x of [-w / 2 - 0.05]) tube(gb, 'metal', [x, 0.16, 0], [x, 0.0, 0], 0.02, c); } },
  'frame-art': { size: p => [p.w || 0.8, 0.05, p.h || 0.6], build(gb, p) { const w = p.w || 0.8, h = p.h || 0.6, f = p.f || 0.05, fc = p.fc || [0.75, 0.56, 0.24];
    gb.box(p.fk || 'metal', -w / 2, 0, 0, w / 2, f, 0.04, fc); gb.box(p.fk || 'metal', -w / 2, h - f, 0, w / 2, h, 0.04, fc); gb.box(p.fk || 'metal', -w / 2, f, 0, -w / 2 + f, h - f, 0.04, fc); gb.box(p.fk || 'metal', w / 2 - f, f, 0, w / 2, h - f, 0.04, fc);
    if (p.mat !== false) gb.box('plastic', -w / 2 + f, f, 0.005, w / 2 - f, h - f, 0.01, [0.92, 0.9, 0.85]); const m = p.mat === false ? 0 : 0.06; gb.goodsQuad([[-w / 2 + f + m, f + m, 0.015], [w / 2 - f - m, f + m, 0.015], [w / 2 - f - m, h - f - m, 0.015], [-w / 2 + f + m, h - f - m, 0.015]], p.art || 'art0'); } },
  'clock-wall': { size: () => [0.4, 0.06, 0.4], build(gb, p) { gb.push(T(0, 0.2, 0.03).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2))); gb.geo('metal', shape('cyl', 0.2, 0.2, 0.05, 28), p.c || C.black, 1, true); gb.pop(); gb.box('ceramic', -0.17, 0.03, 0.056, 0.17, 0.37, 0.057, [0.96, 0.95, 0.9]); gb.box('plastic', -0.005, 0.2, 0.06, 0.005, 0.34, 0.065, C.black); gb.box('plastic', -0.005, 0.2, 0.06, 0.1, 0.21, 0.065, C.black); } },
  'coat-rack': { size: () => [0.5, 0.5, 1.8], build(gb) { lth(gb, 'woodDk', 0, 0, 0, [[0.001, 0], [0.2, 0], [0.18, 0.05], [0.03, 0.08], [0.025, 1.75], [0.04, 1.78], [0.001, 1.8]], C.walnut, 12); for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2; tube(gb, 'woodDk', [0, 1.62, 0], [Math.cos(a) * 0.16, 1.72, Math.sin(a) * 0.16], 0.012, C.walnut); } rb(gb, 'fabric', 0.14, 1.2, 0, 0.12, 0.8, 0.4, 0.05, [0.2, 0.18, 0.25]); } },
  'car': { size: () => [1.85, 4.5, 1.45], build(gb, p) { const c = p.c || [0.55, 0.06, 0.06], r = new Rand(p.seed || 1), sedan = r.f() < 0.7;
    // the body: a side silhouette (z along the car, y up) extruded across with a bevel
    const S = new THREE.Shape(), pts = sedan ? [[2.22, 0.32], [2.24, 0.62], [2.12, 0.78], [1.2, 0.92], [0.62, 0.98], [0.18, 1.38], [-0.95, 1.4], [-1.55, 1.02], [-2.18, 0.96], [-2.24, 0.62], [-2.2, 0.32]]
      : [[2.2, 0.34], [2.22, 0.66], [2.08, 0.82], [1.35, 0.95], [0.75, 1.02], [0.3, 1.55], [-2.05, 1.58], [-2.2, 1.2], [-2.22, 0.34]];
    S.moveTo(pts[0][0], pts[0][1]); for (const [z, y] of pts.slice(1)) S.lineTo(z, y); S.closePath();
    const key = 'car:' + sedan; let g = CAR.get(key); if (!g) { g = new THREE.ExtrudeGeometry(S, { depth: 1.62, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 2, curveSegments: 4 }); g.rotateY(-Math.PI / 2); g.translate(0.81, 0, 0); g.computeVertexNormals(); CAR.set(key, g); }
    gb.geo('plastic', g, c, 1, true);
    // the glass: windscreen, rear window and the side windows (dark, on the greenhouse's faces)
    const gl = [0.1, 0.12, 0.15], q = (a, b2, cc, d) => gb.poly('ceramic', [a, b2, cc, d], gl);
    const W = 0.83, top = pts.slice(5, 7), ws = [pts[4], pts[5]], rw = sedan ? [pts[6], pts[7]] : [pts[6], pts[7]];
    q([-W + 0.06, ws[0][1] + 0.03, ws[0][0] - 0.02], [W - 0.06, ws[0][1] + 0.03, ws[0][0] - 0.02], [W - 0.1, ws[1][1] - 0.02, ws[1][0] - 0.02], [-W + 0.1, ws[1][1] - 0.02, ws[1][0] - 0.02]);
    q([W - 0.1, rw[0][1] - 0.02, rw[0][0] + 0.02], [W - 0.06, rw[1][1] + 0.03, rw[1][0] + 0.02], [-W + 0.06, rw[1][1] + 0.03, rw[1][0] + 0.02], [-W + 0.1, rw[0][1] - 0.02, rw[0][0] + 0.02]);
    for (const sx of [-1, 1]) { const x = sx * (W + 0.065); const a = [x, ws[0][1] + 0.04, ws[0][0] - 0.05], b2 = [x, top[0][1] - 0.04, top[0][0] - 0.03], cc = [x, top[1][1] - 0.04, top[1][0] + 0.03], d = [x, rw[1][1] + 0.04, rw[1][0] + 0.05];
      if (sx > 0) gb.poly('ceramic', [a, d, cc, b2], gl); else gb.poly('ceramic', [a, b2, cc, d], gl);
      gb.box('plastic', x - 0.01 * sx, 0.5, -1.9, x + 0.005 * sx, 0.52, 1.9, c.map(v => v * 0.6)); }
    for (const sx of [-1, 1]) for (const z of [-1.38, 1.38]) { gb.push(T(sx * 0.8, 0.33, z).multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2))); gb.geo('rubber', shape('cyl', 0.33, 0.33, 0.24, 18), [0.25, 0.25, 0.25], 1, true); gb.pop(); gb.push(T(sx * 0.925, 0.33, z).multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2))); gb.geo('metal', shape('cyl', 0.2, 0.2, 0.02, 14), C.chrome, 1, true); gb.pop(); }
    for (const sx of [-1, 1]) { gb.box('lamp', sx * 0.62 - 0.17, 0.66, 2.2, sx * 0.62 + 0.17, 0.76, 2.27, [1, 0.96, 0.85]); gb.box('lamp', sx * 0.66 - 0.18, 0.72, -2.3, sx * 0.66 + 0.18, 0.84, -2.24, [0.85, 0.05, 0.04]); }
    gb.box('metal', -0.85, 0.32, 2.2, 0.85, 0.46, 2.32, C.chrome); gb.box('metal', -0.85, 0.32, -2.34, 0.85, 0.46, -2.22, C.chrome); gb.box('plastic', -0.4, 0.48, 2.24, 0.4, 0.62, 2.3, [0.08, 0.08, 0.08]); } },
  'column-round': { size: p => [0.6, 0.6, p.h || 4], build(gb, p) { const h = p.h || 4; cyl(gb, p.key || 'paint', 0, 0, 0, 0.28, 0.28, h, p.c || WHITE, 20); if (p.capital) { cyl(gb, p.key || 'paint', 0, h - 0.25, 0, 0.36, 0.3, 0.25, p.c || WHITE, 20); cyl(gb, p.key || 'paint', 0, 0, 0, 0.34, 0.36, 0.2, p.c || WHITE, 20); } } },
  stanchion: { size: () => [0.3, 0.3, 1.0], build(gb) { lth(gb, 'metal', 0, 0, 0, [[0.001, 0], [0.15, 0], [0.15, 0.02], [0.03, 0.05], [0.025, 0.92], [0.04, 0.95], [0.001, 1.0]], C.brass, 14); } },
  rope: { size: p => [p.w || 1.5, 0.05, 0.9], build(gb, p) { const w = p.w || 1.5; for (let i = 0; i < 8; i++) { const t0 = i / 8, t1 = (i + 1) / 8, s = t => 0.9 - Math.sin(t * Math.PI) * 0.18; tube(gb, 'velvet', [-w / 2 + w * t0, s(t0), 0], [-w / 2 + w * t1, s(t1), 0], 0.02, [0.55, 0.05, 0.08], 6); } } },
  piano: { size: () => [1.5, 0.65, 1.3], build(gb) { gb.box('woodDk', -0.75, 0.0, -0.32, 0.75, 1.3, 0.1, C.ebony); gb.box('woodDk', -0.75, 0.68, 0.1, 0.75, 0.75, 0.32, C.ebony); gb.box('ceramic', -0.7, 0.75, 0.12, 0.7, 0.78, 0.3, [0.95, 0.94, 0.9]); for (let i = 0; i < 36; i++) if (i % 7 !== 2 && i % 7 !== 6) gb.box('plastic', -0.68 + i * 0.039, 0.78, 0.12, -0.66 + i * 0.039, 0.8, 0.22, C.black);
    for (const x of [-0.68, 0.68]) gb.box('woodDk', x - 0.04, 0, 0.1, x + 0.04, 0.68, 0.3, C.ebony); gb.box('woodDk', -0.5, 0.0, 0.1, 0.5, 0.06, 0.3, C.ebony); } },
  /* ---------------- lamps (each placed with a light for the bake: see LIGHT below) */
  'pendant-globe': { size: () => [0.3, 0.3, 1.0], build(gb, p) { const L = p.L || 0.8; cyl(gb, 'metal', 0, -L, 0, 0.004, 0.004, L, C.black, 4); cyl(gb, 'metal', 0, -L - 0.04, 0, 0.04, 0.05, 0.05, p.metal || C.brass, 12); sph(gb, 'lamp', 0, -L - 0.17, 0, 0.14, p.glow || [1, 0.9, 0.72]); } },
  'pendant-school': { size: () => [0.36, 0.36, 1.0], build(gb, p) { const L = p.L || 0.8; cyl(gb, 'metal', 0, -L, 0, 0.005, 0.005, L, C.black, 4); cyl(gb, 'metal', 0, -L - 0.05, 0, 0.05, 0.06, 0.06, p.metal || C.brass, 12);
    lth(gb, 'lamp', 0, -L - 0.38, 0, [[0.001, 0], [0.12, 0.02], [0.17, 0.12], [0.16, 0.22], [0.08, 0.3], [0.06, 0.33], [0.001, 0.33]], p.glow || [1, 0.9, 0.75], 16); } },
  'pendant-dome': { size: () => [0.5, 0.5, 1.0], build(gb, p) { const L = p.L || 1.0; cyl(gb, 'metal', 0, -L, 0, 0.005, 0.005, L, C.black, 4);
    gb.push(T(0, -L - 0.28, 0)); gb.geo('metal', lathe([[0.001, 0.28], [0.06, 0.27], [0.1, 0.2], [0.22, 0.06], [0.26, 0.0], [0.255, 0.0], [0.215, 0.055], [0.095, 0.195], [0.055, 0.265], [0.001, 0.275]], 20), p.c || [0.12, 0.25, 0.2], 1, true); gb.pop();
    sph(gb, 'lamp', 0, -L - 0.2, 0, 0.07, p.glow || [1, 0.88, 0.65]); } },
  chandelier: { size: () => [1.2, 1.2, 1.4], build(gb, p) { const L = p.L || 0.6, n = p.n || 8, R = p.r || 0.5, mc = p.metal || C.brass;
    cyl(gb, 'metal', 0, -L, 0, 0.01, 0.01, L, mc, 6); lth(gb, 'metal', 0, -L - 0.45, 0, [[0.001, 0], [0.06, 0.05], [0.04, 0.2], [0.08, 0.3], [0.03, 0.45], [0.001, 0.45]], mc, 14);
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, x = Math.cos(a) * R, z = Math.sin(a) * R; tube(gb, 'metal', [0, -L - 0.32, 0], [x * 0.6, -L - 0.42, z * 0.6], 0.01, mc); tube(gb, 'metal', [x * 0.6, -L - 0.42, z * 0.6], [x, -L - 0.32, z], 0.01, mc);
      cyl(gb, 'metal', x, -L - 0.33, z, 0.03, 0.025, 0.04, mc, 8); cyl(gb, 'lamp', x, -L - 0.29, z, 0.012, 0.012, 0.09, [1, 0.95, 0.85], 6); sph(gb, 'lamp', x, -L - 0.17, z, 0.03, [1, 0.88, 0.6], 1, 1.6, 1); }
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; sph(gb, 'glass', Math.cos(a) * 0.25, -L - 0.55, Math.sin(a) * 0.25, 0.025, WHITE); } } },
  sconce: { size: () => [0.2, 0.2, 0.4], build(gb, p) { gb.box('metal', -0.05, -0.1, 0, 0.05, 0.1, 0.02, p.metal || C.brass); tube(gb, 'metal', [0, 0, 0.02], [0, 0.05, 0.14], 0.01, p.metal || C.brass);
    lth(gb, 'lamp', 0, 0.05, 0.14, [[0.03, 0], [0.09, 0.16], [0.001, 0.16]], p.glow || [1, 0.88, 0.7], 12); } },
  tube: { size: p => [p.w || 1.22, 0.2, 0.1], build(gb, p) { const w = p.w || 1.22; gb.box('plastic', -w / 2, -0.06, -0.08, w / 2, 0, 0.08, [0.9, 0.9, 0.9]); gb.box('lamp', -w / 2 + 0.03, -0.08, -0.05, w / 2 - 0.03, -0.06, 0.05, [0.95, 0.98, 1]); } },
  panel: { size: () => [0.6, 0.6, 0.02], build(gb, p) { gb.box('lamp', -0.28, -0.022, -0.28, 0.28, -0.008, 0.28, p.glow || [0.95, 0.97, 1]); for (const [x0, z0, x1, z1] of [[-0.305, -0.305, 0.305, -0.28], [-0.305, 0.28, 0.305, 0.305], [-0.305, -0.28, -0.28, 0.28], [0.28, -0.28, 0.305, 0.28]]) gb.box('metal', x0, -0.02, z0, x1, -0.004, z1, [0.85, 0.85, 0.85]); } },
  can: { size: () => [0.18, 0.18, 0.02], build(gb, p) { gb.push(T(0, -0.005, 0)); gb.geo('lamp', shape('cyl', 0.07, 0.07, 0.01, 16), p.glow || [1, 0.92, 0.78]); gb.pop(); gb.push(T(0, -0.008, 0)); gb.geo('metal', shape('torus', 0.08, 0.012, 4, 20), [0.9, 0.9, 0.9], 1, true); gb.pop(); } },
  'lamp-table': { size: () => [0.35, 0.35, 0.6], build(gb, p) { lth(gb, 'ceramic', 0, 0, 0, [[0.001, 0], [0.08, 0], [0.11, 0.12], [0.07, 0.3], [0.02, 0.36], [0.001, 0.36]], p.c || [0.25, 0.35, 0.4], 14); cyl(gb, 'metal', 0, 0.36, 0, 0.008, 0.008, 0.1, C.brass, 6);
    lth(gb, 'lamp', 0, 0.42, 0, [[0.17, 0], [0.11, 0.2], [0.001, 0.2]], p.glow || [1, 0.88, 0.7], 16); } },
  'lamp-floor': { size: () => [0.45, 0.45, 1.65], build(gb, p) { lth(gb, 'metal', 0, 0, 0, [[0.001, 0], [0.16, 0], [0.16, 0.02], [0.02, 0.04], [0.001, 0.04]], C.brass, 14); cyl(gb, 'metal', 0, 0.03, 0, 0.012, 0.012, 1.35, C.brass, 6);
    lth(gb, 'lamp', 0, 1.35, 0, [[0.22, 0], [0.14, 0.3], [0.001, 0.3]], p.glow || [1, 0.88, 0.7], 16); } },
  fan: { size: () => [1.3, 1.3, 0.5], build(gb, p) { cyl(gb, 'metal', 0, -0.4, 0, 0.012, 0.012, 0.4, C.bronze, 6); cyl(gb, 'metal', 0, -0.52, 0, 0.09, 0.07, 0.14, C.bronze, 14); for (let k = 0; k < 4; k++) { gb.push(T(0, -0.47, 0, k * Math.PI / 2 + 0.3)); gb.box('woodDk', 0.08, -0.008, -0.07, 0.65, 0.008, 0.07, C.walnut); gb.pop(); } sph(gb, 'lamp', 0, -0.6, 0, 0.07, [1, 0.9, 0.75]); } },
};
// the light a lamp gives the bake: [kind, colour, I, drop below its mount]
export const LIGHT = { 'pendant-globe': ['omni', [1, 0.82, 0.6], 4.5, 0.97], 'pendant-school': ['down', [1, 0.84, 0.62], 6, 1.0], 'pendant-dome': ['down', [1, 0.82, 0.58], 7, 1.1], chandelier: ['omni', [1, 0.8, 0.55], 9, 0.9],
  sconce: ['up', [1, 0.8, 0.58], 1.8, -0.15], tube: ['down', [0.92, 0.97, 1.0], 5, 0.1], panel: ['down', [0.95, 0.97, 1.0], 5.5, 0.05], can: ['down', [1, 0.86, 0.66], 3.2, 0.05], 'lamp-table': ['omni', [1, 0.8, 0.55], 1.4, -0.5], 'lamp-floor': ['omni', [1, 0.8, 0.55], 2.2, -1.5], fan: ['omni', [1, 0.84, 0.62], 3, 0.6] };

/* a tiny seeded random for props */
export class Rand { constructor(s) { let a = (s >>> 0) || 1; this.f = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; } pick(a) { return a[Math.floor(this.f() * a.length) % a.length]; } range(a, b) { return a + (b - a) * this.f(); } }
void col;
