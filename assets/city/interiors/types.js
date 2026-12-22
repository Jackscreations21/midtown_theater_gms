/* THE BUILDING INSIDES: THE TYPES  (assets/city/interiors/types.js)
   One generator per interior type, each parametric over any unit on the 6 m grid and the building's real openings, seeded
   (layout, palette, furniture, clutter), finished by era (tin and tile in tenement shops, terrazzo and brass in deco
   lobbies, quiet granite in glass towers, quarry tile in the Florida halls). A generator receives the Unit (rooms.js) and
   furnishes it; the room kit (build.js) makes the shell. GEN[type](U, ctx). */
import * as THREE from 'three';
import { WHITE, col, GB } from './build.js';
import { PAL, Rand, proto } from './props.js';
import { finishes, HEX } from './rooms.js';
import { r2 } from './plan.js';

const LETTER_ROWS = 6;
export { LETTER_ROWS };
const ART = ['art0', 'art1', 'art2', 'art3', 'art4', 'art5', 'art6', 'art7'];
const SEATCOLS = [[0.45, 0.06, 0.07], [0.12, 0.25, 0.18], [0.16, 0.2, 0.35], [0.5, 0.32, 0.12], [0.3, 0.12, 0.25], [0.1, 0.1, 0.1]];

/* ------------------------------------------------------------------------------------------------ helpers */
function lightsGrid(U, R, name, p, sx = 2.4, sv = 2.4, opt = {}) {
  const nu = Math.max(1, Math.round((R.u1 - R.u0) / sx)), nv = Math.max(1, Math.round((R.v1 - R.v0) / sv));
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) U.lamp(R, name, p, R.u0 + (i + 0.5) * (R.u1 - R.u0) / nu, R.v0 + (j + 0.5) * (R.v1 - R.v0) / nv, { rose: true, ...opt });
}
function art(U, R, which, y = 1.5, r = U.r, max = 3) {
  let n = 0; for (const [s0, s1] of U.wallSpans(R, which, 1.2)) { const k = Math.min(max - n, Math.floor((s1 - s0) / 1.6)); for (let i = 0; i < k; i++) { const s = s0 + (i + 0.5) * (s1 - s0) / k, big = r.f() < 0.4;
    U.onWall(R, which, s, y, 'frame-art', { w: big ? 1.0 : 0.6, h: big ? 0.75 : 0.8, art: r.pick(ART), fc: r.pick([PAL.brass, PAL.ebony, PAL.walnut, [0.9, 0.88, 0.82]]), fk: 'metal' }); n++; } if (n >= max) break; }
}
function sconces(U, R, which, y = 1.95, gap = 2.4, p = {}) { for (const [s0, s1] of U.wallSpans(R, which, 0.6)) { const k = Math.max(1, Math.floor((s1 - s0) / gap)); for (let i = 0; i < k; i++) { const s = s0 + (i + 0.5) * (s1 - s0) / k; const [u, v, fu, fv] = wallUV(R, which, s); U.lamp(R, 'sconce', p, u + fu * 0.02, v + fv * 0.02, { y: R.y0 + y, fu, fv, I: 1 }); } } }
const wallUV = (R, which, s) => which === 'back' ? [s, R.v1, 0, -1] : which === 'front' ? [s, R.v0, 0, 1] : which === 'left' ? [R.u0, s, 1, 0] : [R.u1, s, -1, 0];
// fill the free spans of a wall with a prop repeated along it (name, p, its width along the wall, its depth)
function alongWall(U, R, which, name, pf, width, depth, opt = {}) {
  const out = []; for (const [s0, s1] of U.wallSpans(R, which, width)) { const k = Math.floor((s1 - s0 + 0.01) / (width + (opt.gap || 0))); const used = k * width + (k - 1) * (opt.gap || 0), st = s0 + (s1 - s0 - used) / 2;
    for (let i = 0; i < k; i++) { const s = st + i * (width + (opt.gap || 0)) + width / 2, [u, v, fu, fv] = wallUV(R, which, s); const rec = U.place(R, typeof name === 'function' ? name(i) : name, typeof pf === 'function' ? pf(i) : pf, u + fu * (depth / 2 + (opt.off || 0.02)), v + fv * (depth / 2 + (opt.off || 0.02)), fu, fv, opt); if (rec) out.push(rec); } }
  return out;
}
// tables with chairs in a uv rectangle: kind 'two' | 'four' | 'round'
function seating(U, R, rect, kind, o = {}) {
  const [u0, v0, u1, v1] = rect, cell = kind === 'four' ? [1.9, 1.9] : kind === 'round' ? [1.6, 1.6] : [1.5, 1.6];
  const nu = Math.floor((u1 - u0) / cell[0]), nv = Math.floor((v1 - v0) / cell[1]); let n = 0; const cap = o.max ?? Math.min(14, Math.max(2, Math.round((u1 - u0) * (v1 - v0) / 6.5)));
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { if (n >= cap) break; if (o.skip && U.r.f() < o.skip) continue;
    const u = u0 + (i + 0.5) * (u1 - u0) / nu, v = v0 + (j + 0.5) * (v1 - v0) / nv;
    if (!U.free(R, u - cell[0] / 2 + 0.1, v - cell[1] / 2 + 0.1, u + cell[0] / 2 - 0.1, v + cell[1] / 2 - 0.1)) continue;
    const tp = kind === 'round' ? { r: 0.38, top: o.top || 'marble', base: o.base, cloth: o.cloth } : { w: kind === 'four' ? 0.9 : 0.7, d: 0.7, key: 'wood', c: o.tableCol || PAL.walnut, cloth: o.cloth, topKey: o.topKey, topCol: o.topCol };
    const T = U.place(R, kind === 'round' ? 'table-round' : 'table-sq', tp, u, v, 0, 1, { pad: 0 }); if (!T) continue; n++;
    U.shadow(R, u, v, 1.3, 1.3);
    const ch = o.chair || 'chair-bentwood', seats = kind === 'four' ? [[0, -0.62, 0, 1], [0, 0.62, 0, -1], [-0.62, 0, 1, 0], [0.62, 0, -1, 0]] : [[0, -0.55, 0, 1], [0, 0.55, 0, -1]];
    for (const [du, dv, fu, fv] of seats) { const c = U.place(R, ch, o.chairP || {}, u + du, v + dv, fu, fv, { check: false, markAnyway: true }); if (c) U.anchorUV(R, 'sit', u + du, v + dv, fu, fv, { table: T.name + n }); }
    if (o.dress !== false) dressTable(U, R, u, v, R.y0 + (tp.h || 0.75), o);
  }
  return n;
}
function dressTable(U, R, u, v, y, o) { const g = U.gb, [x, z] = U.to(u, v), r = U.r;
  g.push(new THREE.Matrix4().makeTranslation(x, y, z));
  if (o.setting !== false) for (const [dx, dz] of [[0, -0.2], [0, 0.2]]) { g.push(new THREE.Matrix4().makeTranslation(dx, 0, dz)); g.geo('ceramic', cylG(0.11, 0.1, 0.015), WHITE); g.pop(); }
  if (r.f() < 0.6) { g.push(new THREE.Matrix4().makeTranslation(0.05, 0, 0.02)); g.geo('glass', cylG(0.035, 0.03, 0.12), WHITE); g.pop(); }
  if (o.candle || r.f() < 0.25) { g.push(new THREE.Matrix4().makeTranslation(-0.05, 0, 0)); g.geo('lamp', cylG(0.02, 0.02, 0.08), [1, 0.85, 0.5]); g.pop(); }
  g.pop(); }
const CG = new Map(); function cylG(r0, r1, h) { const k = r0 + ',' + r1 + ',' + h; let gg = CG.get(k); if (!gg) { gg = new THREE.CylinderGeometry(r0, r1, h, 12); gg.translate(0, h / 2, 0); CG.set(k, gg); } return gg; }
// a back room behind a partition at depth `depth` from the back wall (kitchen, stock room, office); returns [front, back]
function backRoom(U, R, depth, kind, finB) {
  if (R.v1 - R.v0 < depth + 4) return [R, null];
  const at = R.v1 - depth, s = U.r.f() < 0.5 ? R.u0 + 1.0 : R.u1 - 1.0;
  const [a, b] = U.split(R, 'v', at, finB, kind, { s, w: 0.9, kind: kind === 'kitchen' ? 'steel' : 'panel', into: 'b' });
  return [a, b];
}
function furnishBack(U, B, kind) {
  if (!B) return;
  U.keepDoors(B, 0); const r = U.r;
  if (kind === 'kitchen') { alongWall(U, B, 'back', 'kitchen-run', { w: 2.4, c: [0.75, 0.76, 0.76], key: 'brushed', top: 'brushed', topCol: [0.8, 0.8, 0.8], upper: false }, 2.4, 0.65); alongWall(U, B, 'left', 'shelf-wall', { w: 1.2, goods: ['jars', 'crockery', 'cans'], c: [0.7, 0.7, 0.7] }, 1.2, 0.4); lightsGrid(U, B, 'tube', {}, 2.6, 2.4); }
  else if (kind === 'store') { for (const w of ['back', 'left', 'right']) alongWall(U, B, w, 'shelf-wall', { w: 1.2, goods: ['boxes', 'detergent', 'cans', 'paint'], c: [0.55, 0.42, 0.3], key: 'wood' }, 1.2, 0.4); lightsGrid(U, B, 'pendant-dome', { L: 0.5, c: [0.3, 0.3, 0.3] }, 3, 3); }
  else { const d = U.place(B, 'desk', { w: 1.4 }, (B.u0 + B.u1) / 2, B.v1 - 1.2, 0, -1); if (d) { U.place(B, 'chair-office', {}, (B.u0 + B.u1) / 2, B.v1 - 0.55, 0, -1, { check: false }); U.anchorUV(B, 'work', (B.u0 + B.u1) / 2, B.v1 - 0.55, 0, -1); } alongWall(U, B, 'left', 'bookcase', { w: 1.0, goods: ['binders', 'books'] }, 1.0, 0.35); lightsGrid(U, B, 'pendant-school', { L: 0.6 }, 3, 3); }
  B.ambDay = 0.06;
}
function frontWindowDisplay(U, R, goods, prop = 'table-display') {
  const ops = U.wallOpenings(R, 'front').filter(o => o.kind === 'window' || (o.kind === 'glass-wall') || (o.kind === 'glass-door' && false));
  for (const o of ops) { const [a, b] = U.edgeSToUV(R, 'front', o.t0, o.t1); if (b - a < 1.4) continue; U.place(R, prop, { w: Math.min(2.4, b - a - 0.4), d: 0.7, goods, h: 0.5 }, (a + b) / 2, R.v0 + 0.55, 0, 1, { pad: 0 }); }
}
// booths against a side wall: the table end to the wall, the benches running along it
function boothsAlong(U, R, which, p, opt = {}) { const out = [], fu = which === 'left' ? 1 : -1, u = which === 'left' ? R.u0 + 0.66 : R.u1 - 0.66;
  for (const [s0, s1] of U.wallSpans(R, which, 2.4)) { const k = Math.floor((s1 - s0) / 2.45); for (let i = 0; i < k; i++) { const v = s0 + 1.2 + i * 2.45 + ((s1 - s0) - k * 2.45) / 2; const b = U.place(R, 'booth', p, u, v, 0, 1, { pad: 0 }); if (b) { out.push(b); U.anchorUV(R, 'sit', u, v - 0.82, 0, 1); U.anchorUV(R, 'sit', u, v + 0.82, 0, -1); U.shadow(R, u, v, 1.6, 2.6); if (opt.lamp) U.lamp(R, opt.lamp, { L: 0.7 }, u + fu * 0.1, v, {}); } } }
  return out; }
// a coffered ceiling: a grid of beams under the ceiling, in the cornice's colour
function coffers(U, R, step = 2.4, depth = 0.32, c = null) { const g = U.gb, col2 = c || R.fin.ceilCol || [0.93, 0.92, 0.9], y = R.y1 - depth;
  for (let u = R.u0 + step; u < R.u1 - 0.3; u += step) { const [a, b] = [U.to(u - 0.14, R.v0), U.to(u + 0.14, R.v1)]; g.box('paint', Math.min(a[0], b[0]), y, Math.min(a[1], b[1]), Math.max(a[0], b[0]), R.y1, Math.max(a[1], b[1]), col2); }
  for (let v = R.v0 + step; v < R.v1 - 0.3; v += step) { const [a, b] = [U.to(R.u0, v - 0.14), U.to(R.u1, v + 0.14)]; g.box('paint', Math.min(a[0], b[0]), y, Math.min(a[1], b[1]), Math.max(a[0], b[0]), R.y1, Math.max(a[1], b[1]), col2); } }
// a seating group round a rug: a sofa, two armchairs, a low table, two table lamps
function lounge(U, R, lu, lv, r, o = {}) {
  if (!U.free(R, lu - 1.7, lv - 1.5, lu + 1.7, lv + 1.5)) return false;
  U.place(R, 'rug', { w: 3.4, d: 2.8, key: 'carpetP' + (r.f() * 4 | 0) }, lu, lv, 0, 1, { check: false, solid: false });
  U.place(R, 'sofa', { w: 2.2, c: o.sofa || r.pick([[0.42, 0.1, 0.12], [0.16, 0.3, 0.24], [0.8, 0.72, 0.58], [0.2, 0.25, 0.4]]), key: 'velvet', pillows: [0.85, 0.7, 0.35] }, lu, lv + 1.0, 0, -1, { check: false, markAnyway: true });
  U.place(R, 'table-coffee', { w: 1.1 }, lu, lv, 0, 1, { check: false, markAnyway: true });
  for (const du of [-1.35, 1.35]) { U.place(R, 'chair-lounge', { c: o.chair || [0.55, 0.38, 0.22], key: 'leather' }, lu + du, lv - 0.2, -Math.sign(du), 0, { check: false, markAnyway: true }); U.anchorUV(R, 'sit', lu + du, lv - 0.2, -Math.sign(du), 0); }
  U.anchorUV(R, 'sit', lu - 0.5, lv + 1.0, 0, -1); U.anchorUV(R, 'sit', lu + 0.5, lv + 1.0, 0, -1);
  for (const du of [-1.4, 1.4]) { if (!U.place(R, 'nightstand', { c: PAL.walnut }, lu + du, lv + 1.05, 0, -1, { check: false, markAnyway: true })) continue; const [x, z] = U.to(lu + du, lv + 1.05); U.gb.stamp(proto('lamp-table', { c: [0.72, 0.6, 0.32] }), new THREE.Matrix4().makeTranslation(x, R.y0 + 0.55, z)); R.lights.push({ p: [x, R.y0 + 1.0, z], c: [1, 0.8, 0.55], I: 1.4, kind: 'omni' }); }
  U.shadow(R, lu, lv + 1.0, 2.4, 1.0); U.shadow(R, lu, lv, 1.4, 0.8); return true; }
function menuBoard(U, R, which, s, y, row, w = 2.2, h = 0.6) { signBoard(U, R, which, s, y, w, h, row); }
// a lettering board on a wall (row of the interior's lettering canvas)
export function signBoard(U, R, which, s, y, w, h, row, depth = 0.04) {
  y = R.y0 + y; const [u, v, fu, fv] = wallUV(R, which, s), [x, z] = U.to(u + fu * depth, v + fv * depth), al = U.dir(-fv, fu), g = U.gb, inn = U.dir(fu, fv);
  const a = [x - al[0] * w / 2, z - al[1] * w / 2], b = [x + al[0] * w / 2, z + al[1] * w / 2], vv0 = 1 - (row + 1) / LETTER_ROWS, vv1 = 1 - row / LETTER_ROWS;
  g.facing('sign', [[a[0], y, a[1]], [b[0], y, b[1]], [b[0], y + h, b[1]], [a[0], y + h, a[1]]], [inn[0], 0, inn[1]], WHITE, [[1, vv0], [0, vv0], [0, vv1], [1, vv1]]);
  const c = [0.12, 0.1, 0.08]; g.push(new THREE.Matrix4()); const back = 0.03;
  g.facing('woodDk', [[a[0] - inn[0] * back, y - 0.04, a[1] - inn[1] * back], [b[0] - inn[0] * back, y - 0.04, b[1] - inn[1] * back], [b[0], y - 0.04, b[1]], [a[0], y - 0.04, a[1]]], [0, -1, 0], c); g.pop();
}
const lettersOf = (U, items) => { U.letters = items.slice(0, LETTER_ROWS); };
const nameOf = (ctx, fallback) => (ctx.biz && ctx.biz.n) || fallback;
const menuLines = kind => ({ cafe: [['Espresso', '$3.25'], ['Cappuccino', '$4.50'], ['Latte', '$4.75'], ['Drip coffee', '$2.75'], ['Croissant', '$3.50'], ['Muffin', '$3.25'], ['Bagel & schmear', '$4.00'], ['Iced tea', '$3.00']],
  diner: [['Two eggs any style', '$7.95'], ['Pancakes', '$8.50'], ['Club sandwich', '$11.25'], ['Burger deluxe', '$12.50'], ['Tuna melt', '$10.75'], ['Coffee', '$2.25'], ['Pie a la mode', '$6.50'], ['Milkshake', '$6.95']],
  counter: [['Cheese slice', '$3.50'], ['Pepperoni slice', '$4.25'], ['Whole pie', '$22.00'], ['Hero', '$11.50'], ['Pastrami on rye', '$14.95'], ['Turkey club', '$12.50'], ['Soup of the day', '$6.00'], ['Soda', '$2.00']],
  bakery: [['Rye loaf', '$6.50'], ['Challah', '$7.00'], ['Croissant', '$3.50'], ['Black & white', '$3.25'], ['Rugelach (lb)', '$14.00'], ['Layer cake', '$38.00'], ['Coffee', '$2.50'], ['Danish', '$3.75']],
  bar: [['Draught beer', '$8'], ['House red', '$11'], ['Old fashioned', '$15'], ['Martini', '$16'], ['Manhattan', '$15'], ['Club soda', '$3'], ['Shot & a beer', '$12'], ['Happy hour 4 – 7 pm', '']] }[kind] || []);

/* ------------------------------------------------------------------------------------------------ THE GENERATORS */
export const GEN = {};

GEN.restaurant = (U, ctx) => {
  const r = U.r, F = finishes(ctx.era, 'restaurant', r); if (r.f() < 0.5) F.wainscot = { key: 'woodDk', h: 1.1, col: PAL.walnut };
  let R = U.room(U.U0, U.V0, U.U1, U.V1, F);
  const [D, K] = backRoom(U, R, Math.min(5, (U.D) * 0.3), 'kitchen', { ...F, floor: 'checker', wall: 'subway', wallCol: WHITE, ceil: 'plaster', cornice: null, wainscot: null }); R = D;
  U.keepDoors(R, 1.8); furnishBack(U, K, 'kitchen');
  // a host stand by the door, banquettes along the longer side wall, tables in the room
  const side = r.f() < 0.5 ? 'left' : 'right';
  const bq = alongWall(U, R, side, 'banquette', { w: 2.4, c: r.pick(SEATCOLS), key: r.f() < 0.5 ? 'leather' : 'velvet' }, 2.4, 0.65);
  for (const b of bq) { const n = b; void n; }
  // tables in front of the banquettes
  for (const b of bq) { const off = 0.75, du = side === 'left' ? off : -off; const tu = b.u + du; for (const dv of [-0.6, 0.6]) { const T = U.place(R, 'table-sq', { w: 0.7, d: 0.7, cloth: [0.96, 0.95, 0.92] }, tu, b.v + dv, 0, 1); if (T) { U.place(R, 'chair-wood', { c: PAL.walnut, key: 'woodDk' }, tu + du * 0.85, b.v + dv, side === 'left' ? -1 : 1, 0, { check: false, markAnyway: true }); U.anchorUV(R, 'sit', b.u, b.v + dv, side === 'left' ? 1 : -1, 0); dressTable(U, R, tu, b.v + dv, R.y0 + 0.75, { candle: true }); U.shadow(R, tu, b.v + dv, 1.1, 1.1); } } }
  seating(U, R, [R.u0 + 1, R.v0 + 2.2, R.u1 - 1, R.v1 - 0.8], r.f() < 0.5 ? 'four' : 'round', { cloth: [0.96, 0.95, 0.92], chair: 'chair-wood', chairP: { c: PAL.walnut, key: 'woodDk', cushion: r.pick(SEATCOLS) }, candle: true });
  const host = U.place(R, 'counter', { w: 1.0, d: 0.5, h: 1.1, c: PAL.walnut }, (R.u0 + R.u1) / 2 + (side === 'left' ? 1.6 : -1.6), R.v0 + 1.4, 0, 1); if (host) U.anchorUV(R, 'staff', host.u, host.v + 0.5, 0, -1, { role: 'host' });
  const lamp = ctx.era === 'deco' || ctx.era === 'prewar' ? 'chandelier' : r.pick(['pendant-globe', 'pendant-school']);
  lightsGrid(U, R, lamp, { L: lamp === 'chandelier' ? 0.5 : 0.9, n: 6, r: 0.35 }, lamp === 'chandelier' ? 4.5 : 2.6, lamp === 'chandelier' ? 4.5 : 2.6);
  sconces(U, R, side === 'left' ? 'right' : 'left'); art(U, R, side === 'left' ? 'right' : 'left', 1.6); art(U, R, 'back', 1.6);
  for (const w of [side]) for (const [s0, s1] of U.wallSpans(R, w, 1.2)) U.onWall(R, w, (s0 + s1) / 2, 1.3, 'frame-art', { w: Math.min(2.2, s1 - s0 - 0.4), h: 0.8, art: 'art4', fc: PAL.brass, mat: false });
  lettersOf(U, [{ text: nameOf(ctx, 'Restaurant'), fg: '#f2d27a', bg: '#1a1410', rule: true }, { kind: 'hours', title: 'HOURS', lines: ctx.biz?.ht ? ctx.biz.ht.split('; ') : [] }]);
  signBoard(U, R, 'back', (R.u0 + R.u1) / 2, Math.min(R.y1 - R.y0 - 0.9, 2.8), Math.min(3.2, R.u1 - R.u0 - 1), 0.4, 0);
  U.plants = 2; U.place(R, 'plant', { s: 1.3, seed: 5 }, R.u0 + 0.5, R.v0 + 0.6, 0, 1);
};

GEN.diner = (U, ctx) => {
  const r = U.r, F = { ...finishes('midcentury', 'diner', r), floor: r.pick(['vct', 'checker']), wall: 'paint', wallCol: col(r.pick(['#f3ecd8', '#e8f1ef', '#f5e3d8'])), wainscot: { key: 'subway', h: 1.15, col: WHITE, capKey: 'metal', capCol: PAL.chrome }, ceil: r.pick(['tin', 'plaster']), cornice: 'step', trim: 'metal', trimCol: PAL.chrome };
  let R = U.room(U.U0, U.V0, U.U1, U.V1, F);
  const [D, K] = backRoom(U, R, 4, 'kitchen', { ...F, floor: 'checker', wall: 'subway', wainscot: null, ceil: 'plaster' }); R = D;
  U.keepDoors(R, 1.6); furnishBack(U, K, 'kitchen');
  const side = r.f() < 0.5 ? 'left' : 'right', other = side === 'left' ? 'right' : 'left';
  // the counter along one side, stools in front, the pie case and coffee on it
  const cu = side === 'left' ? R.u0 + 1.1 : R.u1 - 1.1, len = Math.min(R.v1 - R.v0 - 2.6, 8), cv = R.v0 + 1.8 + len / 2;
  const seatCol = r.pick([PAL.red, PAL.teal, [0.85, 0.75, 0.2]]);
  if (len > 2) { const c = U.place(R, 'counter', { w: len, d: 0.7, h: 1.05, key: 'plastic', c: col(r.pick(['#b22222', '#e7e0cf', '#2b6a6f'])), top: 'plastic', topCol: col('#e9e3d2') }, cu, cv, side === 'left' ? 1 : -1, 0);
    if (c) { const fu = side === 'left' ? 1 : -1; for (let k = 0; k < Math.floor(len / 0.65); k++) { const sv = cv - len / 2 + 0.35 + k * 0.65; U.place(R, 'stool-bar', { c: seatCol }, cu + fu * 0.75, sv, -fu, 0, { check: false, markAnyway: true }); U.anchorUV(R, 'sit', cu + fu * 0.75, sv, -fu, 0, { at: 'counter' }); U.anchorUV(R, 'staff', cu - fu * 0.6, sv, fu, 0); }
      const [x, z] = U.to(cu, cv - len / 2 + 0.6); U.gb.push(new THREE.Matrix4().makeTranslation(x, R.y0 + 1.07, z)); U.gb.stamp(proto('case-glass', { w: 0.8, goods: 'cakes', c: [0.85, 0.85, 0.85], trim: PAL.chrome }), new THREE.Matrix4().makeRotationY(U.yaw(fu, 0)).scale(new THREE.Vector3(0.6, 0.45, 0.6))); U.gb.pop();
      const [x2, z2] = U.to(cu, cv + len / 2 - 0.6); U.gb.push(new THREE.Matrix4().makeTranslation(x2, R.y0 + 1.07, z2)); U.gb.stamp(proto('register'), new THREE.Matrix4().makeRotationY(U.yaw(fu, 0))); U.gb.pop(); }
    // the back counter behind: the coffee urns and the pass to the kitchen
    const bu = side === 'left' ? R.u0 + 0.35 : R.u1 - 0.35;
    U.place(R, 'kitchen-run', { w: Math.min(len, 4), c: [0.82, 0.82, 0.8], key: 'brushed', top: 'brushed', topCol: [0.85, 0.85, 0.85] }, bu, cv, side === 'left' ? 1 : -1, 0, { check: false, markAnyway: true }); }
  // booths along the other wall
  boothsAlong(U, R, other, { c: seatCol, top: col(r.pick(['#e9e3d2', '#d84a4a', '#f2d27a'])) }, { lamp: 'pendant-globe' });
  lightsGrid(U, R, 'pendant-school', { L: 0.5, glow: [1, 0.95, 0.85], metal: PAL.chrome }, 3.0, 2.6);
  for (const w of [other, 'back']) for (const [s0, s1] of U.wallSpans(R, w, 1)) { const [a, , fu, fv] = wallUV(R, w, s0); void a; void fu; void fv; }
  R.fin.rail = 2.35;
  lettersOf(U, [{ text: nameOf(ctx, 'Diner'), fg: '#ffffff', bg: '#b3121a', font: 'Georgia', weight: 'italic bold' }, { kind: 'menu', title: 'TODAY', lines: menuLines('diner') }, { kind: 'hours', lines: ctx.biz?.ht ? ctx.biz.ht.split('; ') : ['Open 24 hours'] }]);
  const bw = side === 'left' ? 'left' : 'right'; void bw;
  signBoard(U, R, 'back', (R.u0 + R.u1) / 2, Math.min(R.y1 - R.y0 - 0.8, 2.75), Math.min(3, R.u1 - R.u0 - 1.4), 0.42, 0);
  for (const [s0, s1] of U.wallSpans(R, 'back', 2.6).slice(0, 1)) signBoard(U, R, 'back', s1 - 1.3, 2.0, 2.2, 0.55, 1);
  U.onWall(R, other, (R.v0 + R.v1) / 2, 2.4, 'clock-wall', { c: PAL.chrome });
};

GEN.cafe = (U, ctx) => {
  const r = U.r, F = finishes(ctx.era, 'cafe', r); F.floor = r.pick(['hex', 'terrazzo', 'plank', 'penny']); if (r.f() < 0.4) F.wainscot = { key: r.pick(['subway', 'painted']), h: 1.1, col: col(r.pick(['#2f4a3a', '#efe9dc', '#1f2b3a'])) };
  const R = U.room(U.U0, U.V0, U.U1, U.V1, F);
  U.keepDoors(R, 1.6);
  const side = r.f() < 0.5 ? 'left' : 'right', fu = side === 'left' ? 1 : -1, cu = side === 'left' ? R.u0 + 1.25 : R.u1 - 1.25;
  const len = Math.min(4.2, R.v1 - R.v0 - 3), cv = R.v1 - 0.8 - len / 2;
  if (len > 1.5) { const c = U.place(R, 'counter', { w: len, d: 0.7, h: 1.02, c: r.pick([PAL.walnut, PAL.oak, [0.15, 0.25, 0.22]]), top: r.pick(['marble', 'woodDk']) }, cu, cv, fu, 0);
    if (c) { const top = R.y0 + 1.04, put = (name, p, dv, s = 1) => { const [x, z] = U.to(cu, cv + dv); const m = new THREE.Matrix4().makeRotationY(U.yaw(fu, 0)); m.setPosition(x, top, z); if (s !== 1) m.scale(new THREE.Vector3(s, s, s)); U.gb.stamp(proto(name, p), m); };
      put('espresso', {}, len / 2 - 0.55); put('register', {}, -len / 2 + 0.4); put('case-glass', { w: 1.0, goods: 'pastry', c: [0.9, 0.9, 0.88], trim: PAL.brass }, 0, 0.55);
      U.anchorUV(R, 'staff', cu - fu * 0.65, cv, fu, 0, { role: 'barista' }); U.anchorUV(R, 'queue', cu + fu * 0.95, cv - len / 2 + 0.4, -fu, 0, { line: 0 }); for (let k = 1; k < 4; k++) U.anchorUV(R, 'queue', cu + fu * 0.95, cv - len / 2 + 0.4 - k * 0.7, 0, 1, { line: k });
      U.place(R, 'shelf-wall', { w: Math.min(len, 2.4), d: 0.35, goods: ['coffee', 'mugs', 'jars', 'crockery'], key: 'woodDk', c: PAL.walnut, h: 2.0, n: 4 }, side === 'left' ? R.u0 + 0.2 : R.u1 - 0.2, cv, fu, 0, { check: false, markAnyway: true }); } }
  seating(U, R, side === 'left' ? [R.u0 + 2.4, R.v0 + 1.2, R.u1 - 0.3, R.v1 - 0.3] : [R.u0 + 0.3, R.v0 + 1.2, R.u1 - 2.4, R.v1 - 0.3], 'round', { top: 'marble', chair: 'chair-bentwood', setting: false });
  alongWall(U, R, side === 'left' ? 'right' : 'left', 'bench', { w: 1.6, c: PAL.walnut }, 1.6, 0.45);
  lightsGrid(U, R, r.pick(['pendant-school', 'pendant-globe', 'pendant-dome']), { L: 0.9, c: r.pick([[0.1, 0.25, 0.2], [0.05, 0.05, 0.05], [0.6, 0.45, 0.2]]) }, 2.2, 2.4);
  for (const p of [[R.u0 + 0.45, R.v0 + 0.5], [R.u1 - 0.45, R.v0 + 0.5]]) U.place(R, 'plant', { s: 1.2, seed: Math.floor(r.f() * 99) }, p[0], p[1], 0, 1);
  lettersOf(U, [{ text: nameOf(ctx, 'Café'), fg: '#f0d9a8', bg: '#2b1b12', font: 'Georgia', weight: 'italic' }, { kind: 'menu', title: 'COFFEE & PASTRY', lines: menuLines('cafe'), bg: '#1d211d' }]);
  signBoard(U, R, side, cv, 2.35, Math.min(2.4, len), 0.55, 1); art(U, R, side === 'left' ? 'right' : 'left', 1.7);
  signBoard(U, R, 'back', (R.u0 + R.u1) / 2, Math.min(R.y1 - R.y0 - 0.75, 2.9), Math.min(2.6, R.u1 - R.u0 - 1), 0.35, 0);
};

GEN.bar = (U, ctx) => {
  const r = U.r, F = { ...finishes(ctx.era === 'modern' ? 'deco' : ctx.era, 'bar', r), floor: r.pick(['plank', 'hex', 'checker']), wall: r.pick(['paint', 'paper2', 'brick']), wallCol: col(r.pick(['#5a1e1e', '#2a3a2e', '#3a2c22', '#d8c8a8'])), wainscot: { key: 'woodDk', h: 1.2, col: PAL.cherry }, ceil: 'tin', ceilCol: col('#8a7a5a') };
  let R = U.room(U.U0, U.V0, U.U1, U.V1, F, 'main', { ambDay: 0.05, ambNight: 0.02 });
  const [D, B] = backRoom(U, R, 3.5, 'store', { ...F, wainscot: null, wall: 'paint', wallCol: col('#cfc8b8') }); R = D; furnishBack(U, B, 'store');
  U.keepDoors(R, 1.6);
  const bd = U.innerDoors[0], bdu = bd ? U.toUV(...bd.a)[0] : null, side = bdu !== null ? (bdu < (R.u0 + R.u1) / 2 ? 'right' : 'left') : r.f() < 0.5 ? 'left' : 'right', fu = side === 'left' ? 1 : -1, len = Math.min(R.v1 - R.v0 - 3.2, 9);
  if (len > 2) { const cv = R.v1 - 1.5 - len / 2, bu = side === 'left' ? R.u0 + 0.3 : R.u1 - 0.3, cu = bu + fu * 1.55;
    U.place(R, 'backbar', { w: len, h: Math.min(2.8, R.y1 - R.y0 - 0.4), c: PAL.cherry }, bu, cv, fu, 0, { check: false, markAnyway: true });
    const b = U.place(R, 'bar', { w: len, c: PAL.cherry }, cu, cv, fu, 0, { check: false, markAnyway: true });
    if (b) U.mark(R, Math.min(bu, cu) - 0.5, cv - len / 2, Math.max(bu, cu) + 0.4, cv + len / 2, 2);
    if (b) for (let k = 0; k < Math.floor(len / 0.62); k++) { const sv = cv - len / 2 + 0.31 + k * 0.62; U.place(R, 'stool-bar', { c: r.pick([[0.12, 0.08, 0.06], [0.45, 0.06, 0.07]]) }, cu + fu * 0.72, sv, -fu, 0, { check: false, markAnyway: true }); U.anchorUV(R, 'sit', cu + fu * 0.72, sv, -fu, 0, { at: 'bar' }); if (k % 3 === 1) U.anchorUV(R, 'staff', cu - fu * 0.75, sv, fu, 0, { role: 'bartender' }); }
    for (let k = 0; k < Math.floor(len / 1.8); k++) U.lamp(R, 'pendant-school', { L: 1.0, glow: [1, 0.8, 0.55] }, cu - fu * 0.1, cv - len / 2 + 0.9 + k * 1.8, { I: 0.8 }); }
  const other = side === 'left' ? 'right' : 'left';
  const bq = R.u1 - R.u0 < 7.5 ? [] : boothsAlong(U, R, other, { c: [0.42, 0.12, 0.08], top: PAL.walnut });
  for (const b of bq) U.lamp(R, 'sconce', {}, b.u + (other === 'left' ? -0.62 : 0.62), b.v, { y: R.y0 + 1.75, fu: other === 'left' ? 1 : -1, fv: 0 });
  if (ctx.biz && ctx.biz.k === 'pianobar') U.place(R, 'piano', {}, (R.u0 + R.u1) / 2, R.v0 + 2.6, 0, -1);
  seating(U, R, [R.u0 + 2.3, R.v0 + 1.5, R.u1 - 2.3, R.v1 - 0.5], 'two', { chair: 'chair-bentwood', tableCol: PAL.ebony, setting: false });
  for (const w of [other, 'back']) art(U, R, w, 1.75, r, 2);
  U.onWall(R, other, R.v0 + 0.9, 2.25, 'clock-wall', {});
  lettersOf(U, [{ text: nameOf(ctx, 'Bar'), fg: '#ff9a4a', bg: '#120a08', font: 'Georgia', weight: 'italic bold' }, { kind: 'menu', title: 'ON TAP', lines: menuLines('bar'), bg: '#161616' }]);
  signBoard(U, R, 'back', (R.u0 + R.u1) / 2, Math.min(R.y1 - R.y0 - 0.8, 2.6), Math.min(2.8, R.u1 - R.u0 - 1.2), 0.42, 0);
  R.ambNight = 0.02;
};

GEN.counter = (U, ctx) => {
  const r = U.r, pizza = ctx.biz && /pizza|calzone/.test(ctx.biz.k + (ctx.biz.n || '').toLowerCase());
  const F = { ...finishes(ctx.era, 'counter', r), floor: r.pick(['hex', 'checker', 'quarry']), wainscot: { key: 'subway', h: 1.4, col: col(r.pick(['#f3f1ea', '#e8efe8', '#f6efe0'])) }, ceil: r.pick(['tin', 'plaster']) };
  let R = U.room(U.U0, U.V0, U.U1, U.V1, F);
  const [D, K] = backRoom(U, R, 3.5, 'kitchen', { ...F, wall: 'subway', wainscot: null }); R = D; furnishBack(U, K, 'kitchen');
  U.keepDoors(R, 1.6);
  const cvv = Math.max(R.v0 + 3.2, R.v1 - 2.6), w = R.u1 - R.u0 - 1.4;
  const dc = U.place(R, 'deli-case', { w: Math.min(3.2, w * 0.6), goods: pizza ? 'pizza' : 'deli' }, R.u0 + 0.6 + Math.min(3.2, w * 0.6) / 2, cvv, 0, -1);
  if (dc) { U.place(R, 'counter', { w: Math.max(0.8, w - Math.min(3.2, w * 0.6)), d: 0.7, h: 1.05, key: 'plastic', c: col('#b8b2a2') }, dc.u + dc.w / 2 + Math.max(0.8, w - dc.w) / 2, cvv, 0, -1);
    const [x, z] = U.to(dc.u + dc.w / 2 + 0.5, cvv); const m = new THREE.Matrix4().makeRotationY(U.yaw(0, -1)); m.setPosition(x, R.y0 + 1.06, z); U.gb.stamp(proto('register'), m);
    U.anchorUV(R, 'staff', dc.u, cvv + 0.9, 0, -1, { role: 'counter' }); for (let k = 0; k < 4; k++) U.anchorUV(R, 'queue', dc.u + dc.w / 2 + 0.5, cvv - 1.0 - k * 0.7, 0, 1, { line: k }); }
  const bk = R.v1 - 0.4;
  if (pizza && R.u1 - R.u0 > 3.5) U.place(R, 'oven-pizza', {}, R.u0 + 1.2, bk - 0.3, 0, -1, { check: false, markAnyway: true });
  else U.place(R, 'shelf-wall', { w: Math.min(2.4, R.u1 - R.u0 - 2), goods: ['cans', 'jars', 'chips'], key: 'woodDk', c: PAL.walnut, h: 2.1 }, (R.u0 + R.u1) / 2, bk - 0.2, 0, -1, { check: false, markAnyway: true });
  U.place(R, 'fridge', { w: 1.6, doors: 2, goods: r.pick(['beer', 'dairy']) }, R.u1 - 1.0, cvv - 1.6, -1, 0);
  // a ledge with stools along the front window
  const fo = U.wallOpenings(R, 'front').find(o => o.kind === 'window'); if (fo) { const [a, b] = U.edgeSToUV(R, 'front', fo.t0, fo.t1); if (b - a > 1.6) { U.place(R, 'counter', { w: b - a - 0.2, d: 0.35, h: 1.05, c: PAL.walnut }, (a + b) / 2, R.v0 + 0.35, 0, 1, { check: false, markAnyway: true }); for (let k = 0; k < Math.floor((b - a) / 0.7); k++) { U.place(R, 'stool-bar', { c: PAL.red }, a + 0.45 + k * 0.7, R.v0 + 0.95, 0, -1, { check: false }); U.anchorUV(R, 'sit', a + 0.45 + k * 0.7, R.v0 + 0.95, 0, -1); } } }
  lightsGrid(U, R, r.pick(['pendant-globe', 'tube']), { L: 0.7 }, 2.4, 2.2);
  lettersOf(U, [{ text: nameOf(ctx, pizza ? 'Pizza' : 'Deli'), fg: '#fff4dc', bg: pizza ? '#0f5a2a' : '#7a1414' }, { kind: 'menu', title: pizza ? 'BY THE SLICE' : 'SANDWICHES', lines: menuLines('counter') }]);
  signBoard(U, R, 'back', (R.u0 + R.u1) / 2 + 0.6, Math.min(R.y1 - R.y0 - 0.9, 2.5), Math.min(3.2, R.u1 - R.u0 - 0.8), 0.7, 1);
  signBoard(U, R, 'back', (R.u0 + R.u1) / 2, Math.min(R.y1 - R.y0 - 0.55, 3.3), Math.min(3, R.u1 - R.u0 - 1), 0.4, 0);
};

function shopShell(U, ctx, typeFin, back = 'store') {
  const r = U.r, F = { ...finishes(ctx.era, 'shop', r), ...typeFin };
  let R = U.room(U.U0, U.V0, U.U1, U.V1, F);
  if (back) { const [D, B] = backRoom(U, R, 3.2, back, { ...F, wall: 'paint', wallCol: col('#d8d4c8'), wainscot: null }); R = D; furnishBack(U, B, back); }
  U.keepDoors(R, 1.6); return R;
}
function tillNearDoor(U, R, o = {}) {
  const d = U.doors[0]; const du = d ? U.toUV(...d.a)[0] : R.u0 + 1.5, right = du < (R.u0 + R.u1) / 2;
  const cu = right ? Math.min(R.u1 - 1.1, du + 2.4) : Math.max(R.u0 + 1.1, du - 2.4), cv = R.v0 + 2.4;
  const c = U.place(R, o.case ? 'case-glass' : 'counter', o.case ? { w: 1.6, goods: o.goods || 'jewels' } : { w: 1.6, d: 0.65, h: 1.0, c: o.c || PAL.walnut, top: o.top || 'woodDk' }, cu, cv, right ? -1 : 1, 0);
  if (c) { const [x, z] = U.to(cu, cv - 0.3); const m = new THREE.Matrix4().makeRotationY(U.yaw(right ? -1 : 1, 0)); m.setPosition(x, R.y0 + 1.0, z); U.gb.stamp(proto('register'), m); U.anchorUV(R, 'staff', cu + (right ? 0.7 : -0.7), cv, right ? -1 : 1, 0, { role: 'till' }); U.anchorUV(R, 'queue', cu + (right ? -0.9 : 0.9), cv, right ? 1 : -1, 0, { line: 0 }); }
  return c;
}
function aisles(U, R, goodsSets, opt = {}) {
  const len = Math.min(opt.len || 3.6, R.v1 - R.v0 - 4.2); if (len < 1.2) return;
  const v = (R.v0 + 3.2 + R.v1 - 0.9) / 2; let u = R.u0 + 1.9; let k = 0;
  while (u + 0.5 < R.u1 - 1.6) { const g = U.place(R, 'gondola', { w: len, goods: goodsSets[k % goodsSets.length], h: opt.h || 1.55, c: opt.c }, u, v, 1, 0); if (g) { U.anchorUV(R, 'browse', u - 0.8, v, 1, 0); U.anchorUV(R, 'browse', u + 0.8, v, -1, 0); U.shadow(R, u, v, 1.2, len + 0.3); } u += 2.1; k++; }
}

GEN.grocery = (U, ctx) => {
  const wine = ctx.biz && /wine|liquor/.test(ctx.biz.k);
  const R = shopShell(U, ctx, { floor: wine ? 'plank' : U.r.pick(['vct', 'vctBlue', 'checker']), ceil: wine ? 'tin' : 'grid', cornice: null, wall: 'paint', wallCol: col('#ece9e0') });
  tillNearDoor(U, R, { c: [0.75, 0.75, 0.72], top: 'plastic' });
  for (const w of ['left', 'right']) alongWall(U, R, w, wine ? 'shelf-wall' : (i => i % 3 === 2 ? 'fridge' : 'shelf-wall'), i => wine ? { w: 1.2, goods: ['wine', 'liquor', 'wine'], key: 'woodDk', c: PAL.walnut, h: 2.2 } : { w: 1.2, goods: [['cans', 'boxes', 'chips', 'candy'], ['detergent', 'cleaning', 'cans', 'jars']][i % 2], h: 2.1 }, 1.2, 0.42);
  alongWall(U, R, 'back', 'fridge', i => ({ w: 1.6, doors: 2, goods: i % 2 ? 'dairy' : 'beer' }), 1.6, 0.75);
  aisles(U, R, wine ? [['wine', 'wine', 'liquor', 'wine']] : [['cans', 'boxes', 'chips', 'candy'], ['jars', 'spices', 'coffee', 'cans'], ['detergent', 'cleaning', 'toiletries', 'pharma']], { h: wine ? 1.4 : 1.55, c: wine ? PAL.walnut : undefined });
  const fo = U.r.f() < 0.7 && !wine; if (fo) for (const u of [R.u0 + 0.9, R.u1 - 0.9]) U.place(R, 'table-display', { w: 1.2, d: 0.7, goods: ['fruit', 'veg', 'fruit'], h: 0.72, stackH: 0.08 }, u, R.v0 + 0.6, 0, 1);
  lightsGrid(U, R, wine ? 'pendant-school' : 'tube', { w: 1.22 }, 2.2, 2.0);
  lettersOf(U, [{ text: nameOf(ctx, 'Grocery'), fg: '#ffffff', bg: '#1a4f7a' }]); signBoard(U, R, 'back', (R.u0 + R.u1) / 2, Math.min(R.y1 - R.y0 - 0.6, 2.9), 2.6, 0.32, 0);
};

GEN.bookshop = (U, ctx) => {
  const r = U.r, R = shopShell(U, ctx, { floor: r.pick(['plank', 'parquet']), wall: 'paint', wallCol: col(r.pick(['#2f3d33', '#e9e1d0', '#3a2a22'])), ceil: 'tin' }, 'office');
  tillNearDoor(U, R, { c: PAL.walnut });
  for (const w of ['left', 'right', 'back']) alongWall(U, R, w, 'bookcase', { w: 1.0, h: Math.min(2.6, R.y1 - R.y0 - 0.3), n: 6, goods: ['books', 'books2', 'paperbacks', 'books'] }, 1.0, 0.35);
  const n = Math.floor((R.v1 - R.v0 - 4) / 2.2); for (let k = 0; k < n; k++) U.place(R, 'table-display', { w: 1.5, d: 0.85, goods: ['paperbacks', 'books2', 'magazines'], c: PAL.walnut }, (R.u0 + R.u1) / 2, R.v0 + 3.4 + k * 2.2, 0, 1);
  const bd = U.innerDoors[0], far = bd && U.toUV(...bd.a)[0] > (R.u0 + R.u1) / 2, au = far ? R.u0 + 1.4 : R.u1 - 1.4, af = far ? 1 : -1;
  const a = U.place(R, 'chair-lounge', { c: [0.35, 0.22, 0.14], key: 'leather' }, au, R.v1 - 1.9, af, 0); if (a) { U.anchorUV(R, 'sit', a.u, a.v, af, 0); if (U.place(R, 'lamp-floor', {}, au, R.v1 - 1.0, 0, 1)) R.lights.push({ p: [...(() => { const [x, z] = U.to(au, R.v1 - 1.0); return [x, R.y0 + 1.5, z]; })()], c: [1, 0.8, 0.55], I: 2, kind: 'omni' }); }
  U.place(R, 'rug', { w: 2.2, d: 1.6, key: 'carpetP' + (r.f() * 4 | 0) }, (R.u0 + R.u1) / 2, R.v0 + 2.0, 0, 1, { check: false, solid: false });
  lightsGrid(U, R, 'pendant-school', { L: 0.9 }, 2.6, 2.6); frontWindowDisplay(U, R, ['books2', 'paperbacks']);
  lettersOf(U, [{ text: nameOf(ctx, 'Books'), fg: '#e8d9a0', bg: '#1f3a2a', font: 'Georgia' }]);
};

GEN.clothes = (U, ctx) => {
  const r = U.r, R = shopShell(U, ctx, { floor: r.pick(['plank', 'concrete', 'parquet']), wall: 'paint', wallCol: col(r.pick(['#f2efe8', '#e8e2d6', '#dfe3e0'])), ceil: r.pick(['plaster', 'tin']) });
  tillNearDoor(U, R, { c: [0.9, 0.9, 0.88], top: 'marble' });
  for (const w of ['left', 'right']) alongWall(U, R, w, 'rack-clothes', i => ({ w: 1.4, seed: i * 7 + (r.f() * 100 | 0) }), 1.4, 0.6, { gap: 0.2 });
  const n = Math.floor((R.v1 - R.v0 - 4) / 2.4); for (let k = 0; k < n; k++) { U.place(R, k % 2 ? 'table-display' : 'rack-clothes', k % 2 ? { w: 1.4, d: 0.8, goods: ['folded', 'tees'], c: PAL.oak } : { w: 1.6, seed: k * 13 }, (R.u0 + R.u1) / 2, R.v0 + 3.4 + k * 2.4, 1, 0); }
  alongWall(U, R, 'back', 'shelf-wall', { w: 1.2, goods: ['shoes', 'folded', 'hats'], c: [0.95, 0.94, 0.9], key: 'painted', h: 2.0, n: 4 }, 1.2, 0.4);
  for (const [s0, s1] of U.wallSpans(R, 'back', 1).slice(0, 1)) U.onWall(R, 'back', s0 + 0.5, 0.2, 'frame-art', { w: 0.7, h: 1.8, art: 'art1', fc: PAL.brass, mat: false });
  lightsGrid(U, R, r.pick(['can', 'pendant-globe']), { L: 0.6 }, 1.8, 1.8); frontWindowDisplay(U, R, ['folded', 'shoes', 'hats']);
  lettersOf(U, [{ text: nameOf(ctx, 'Boutique'), fg: '#222222', bg: '#f4f0e8', font: 'Georgia' }]); signBoard(U, R, 'back', (R.u0 + R.u1) / 2, Math.min(R.y1 - R.y0 - 0.6, 2.7), 2.4, 0.32, 0);
};

GEN.records = (U, ctx) => {
  const r = U.r, R = shopShell(U, ctx, { floor: r.pick(['plank', 'vct']), wall: r.pick(['brick', 'paint']), wallCol: col('#d9d2c4'), ceil: 'tin' });
  tillNearDoor(U, R, { c: [0.2, 0.2, 0.22] });
  for (const w of ['left', 'right']) for (const [s0, s1] of U.wallSpans(R, w, 1.2)) { const k = Math.floor((s1 - s0) / 1.0); for (let i = 0; i < k; i++) U.onWall(R, w, s0 + 0.5 + i * 1.0, 1.55, 'frame-art', { w: 0.9, h: 0.9, art: 'art2', fc: PAL.black, mat: false }); }
  for (const w of ['left', 'right']) alongWall(U, R, w, 'bins-records', { w: 1.6 }, 1.6, 0.8);
  const n = Math.floor((R.v1 - R.v0 - 4) / 2.0); for (let k = 0; k < n; k++) U.place(R, 'bins-records', { w: 2.0 }, (R.u0 + R.u1) / 2, R.v0 + 3.4 + k * 2.0, 0, 1);
  lightsGrid(U, R, 'pendant-dome', { L: 1.0, c: [0.75, 0.2, 0.12] }, 2.4, 2.4);
  lettersOf(U, [{ text: nameOf(ctx, 'Records'), fg: '#f2d27a', bg: '#1a1a1a' }]);
};

GEN.pharmacy = (U, ctx) => {
  const R = shopShell(U, ctx, { floor: U.r.pick(['vct', 'vctBlue', 'terrazzo']), ceil: 'grid', cornice: null, wall: 'paint', wallCol: col('#f1f1ee'), trim: 'plastic', trimCol: col('#cfd2d4') }, null);
  tillNearDoor(U, R, { c: [0.92, 0.92, 0.9], top: 'plastic' });
  const pv = R.v1 - 0.9; const pc = U.place(R, 'counter', { w: Math.min(3.6, R.u1 - R.u0 - 2), d: 0.7, h: 1.05, key: 'plastic', c: col('#f0f0ee'), top: 'plastic', topCol: col('#2b5ea8') }, (R.u0 + R.u1) / 2, pv - 0.6, 0, -1);
  if (pc) { U.anchorUV(R, 'staff', pc.u, pv, 0, -1, { role: 'pharmacist' }); U.anchorUV(R, 'queue', pc.u, pv - 1.6, 0, 1, { line: 0 }); }
  alongWall(U, R, 'back', 'shelf-wall', { w: 1.2, goods: ['pharma', 'pharma', 'toiletries'], c: [0.95, 0.95, 0.94], h: 2.2 }, 1.2, 0.4);
  for (const w of ['left', 'right']) alongWall(U, R, w, 'shelf-wall', i => ({ w: 1.2, goods: [['pharma', 'toiletries', 'pharma', 'hair'], ['cleaning', 'candy', 'toiletries', 'pharma']][i % 2], c: [0.95, 0.95, 0.94], h: 2.0 }), 1.2, 0.42);
  aisles(U, R, [['pharma', 'toiletries', 'hair', 'pharma'], ['candy', 'chips', 'cleaning', 'stationery']], { len: 3.2 });
  lightsGrid(U, R, 'panel', {}, 1.8, 1.8);
  lettersOf(U, [{ text: 'PHARMACY', fg: '#ffffff', bg: '#2b5ea8' }, { text: nameOf(ctx, 'Drugs'), fg: '#b01818', bg: '#f2efe6' }]);
  signBoard(U, R, 'back', (R.u0 + R.u1) / 2, Math.min(R.y1 - R.y0 - 0.6, 2.75), 2.6, 0.32, 0);
};

GEN.hardware = (U, ctx) => {
  const R = shopShell(U, ctx, { floor: 'plank', ceil: 'tin', wall: 'paint', wallCol: col('#e4dccb') });
  tillNearDoor(U, R, { c: PAL.oak });
  for (const w of ['left', 'right']) for (const [s0, s1] of U.wallSpans(R, w, 1.2)) { const k = Math.floor((s1 - s0) / 1.2); for (let i = 0; i < k; i++) U.onWall(R, w, s0 + 0.6 + i * 1.2, 1.1, 'frame-art', { w: 1.18, h: 1.2, art: 'pegboard', fc: PAL.oak, mat: false, f: 0.03 }); }
  alongWall(U, R, 'back', 'shelf-wall', { w: 1.2, goods: ['paint', 'paint', 'bins'], key: 'wood', c: PAL.pine, h: 2.2 }, 1.2, 0.42);
  aisles(U, R, [['bins', 'paint', 'cleaning', 'bins'], ['paint', 'bins', 'detergent', 'paint']], { c: [0.7, 0.55, 0.35] });
  lightsGrid(U, R, 'pendant-dome', { L: 0.9, c: [0.2, 0.3, 0.25] }, 2.4, 2.4);
  lettersOf(U, [{ text: nameOf(ctx, 'Hardware'), fg: '#ffd24a', bg: '#2a2a2a' }]); signBoard(U, R, 'back', (R.u0 + R.u1) / 2, Math.min(R.y1 - R.y0 - 0.6, 2.75), 2.6, 0.32, 0);
};

GEN.florist = (U, ctx) => {
  const R = shopShell(U, ctx, { floor: U.r.pick(['concrete', 'quarry', 'hex']), wall: 'paint', wallCol: col('#eef0e6'), ceil: 'plaster' }, 'store');
  tillNearDoor(U, R, { c: [0.85, 0.85, 0.8], top: 'woodDk' });
  for (const w of ['left', 'right']) alongWall(U, R, w, 'buckets', { w: 1.6 }, 1.6, 0.4);
  alongWall(U, R, 'back', 'fridge', { w: 1.6, doors: 2, goods: 'flowers' }, 1.6, 0.75);
  const n = Math.max(1, Math.floor((R.v1 - R.v0 - 4) / 2.4)); for (let k = 0; k < n; k++) { const t = U.place(R, 'table-sq', { w: 1.6, d: 0.9, key: 'wood', c: PAL.pine }, (R.u0 + R.u1) / 2, R.v0 + 3.4 + k * 2.4, 0, 1); if (t) for (const du of [-0.5, 0, 0.5]) { const [x, z] = U.to(t.u + du, t.v); const m = new THREE.Matrix4().makeTranslation(x, R.y0 + 0.75, z); U.gb.stamp(proto('plant', { s: 0.7, seed: (du * 10 + k) | 0, leaf: U.r.f() < 0.5 ? [0.2, 0.4, 0.12] : undefined }), m); } }
  for (const p of [[R.u0 + 0.75, R.v0 + 0.75], [R.u1 - 0.75, R.v0 + 0.75]]) U.place(R, 'palm', { seed: p[0] | 0 }, p[0], p[1], 0, 1);
  lightsGrid(U, R, 'pendant-globe', { L: 0.9 }, 2.4, 2.4);
  lettersOf(U, [{ text: nameOf(ctx, 'Florist'), fg: '#2f5a2a', bg: '#f4f1e8', font: 'Georgia', weight: 'italic' }]); signBoard(U, R, 'back', (R.u0 + R.u1) / 2, Math.min(R.y1 - R.y0 - 0.6, 2.75), 2.4, 0.32, 0);
};

GEN.bakery = (U, ctx) => {
  const r = U.r, F = { ...finishes(ctx.era, 'bakery', r), floor: r.pick(['checker', 'hex', 'penny']), wainscot: { key: 'subway', h: 1.2, col: col(r.pick(['#f6e8ea', '#eef3ea', '#f5efe0'])) } };
  let R = U.room(U.U0, U.V0, U.U1, U.V1, F);
  const [D, K] = backRoom(U, R, 3.6, 'kitchen', { ...F, wall: 'subway', wainscot: null }); R = D; furnishBack(U, K, 'kitchen');
  U.keepDoors(R, 1.6);
  const cv = Math.max(R.v0 + 3.0, R.v1 - 2.6), w = Math.min(4.8, R.u1 - R.u0 - 1.8);
  for (let i = 0; i < Math.floor(w / 1.6); i++) { const c = U.place(R, 'case-glass', { w: 1.55, goods: ['pastry', 'cakes', 'donuts', 'bagels'][(i + (r.f() * 4 | 0)) % 4], c: [0.92, 0.9, 0.86], trim: PAL.chrome }, R.u0 + 0.9 + 0.8 + i * 1.6, cv, 0, -1); if (c) { U.anchorUV(R, 'staff', c.u, cv + 0.8, 0, -1); U.anchorUV(R, 'queue', c.u, cv - 0.9, 0, 1); } }
  alongWall(U, R, 'back', 'shelf-wall', { w: 1.2, goods: ['bread', 'bread', 'bagels'], key: 'woodDk', c: PAL.walnut, h: 2.0, n: 4 }, 1.2, 0.42);
  seating(U, R, [R.u0 + 0.4, R.v0 + 1.4, R.u1 - 0.4, cv - 1.3], 'round', { top: 'marble', chair: 'chair-bentwood', setting: false });
  lightsGrid(U, R, 'pendant-globe', { L: 0.8 }, 2.2, 2.2);
  lettersOf(U, [{ text: nameOf(ctx, 'Bakery'), fg: '#7a3a1a', bg: '#f6efe0', font: 'Georgia', weight: 'italic bold' }, { kind: 'menu', title: 'FRESH TODAY', lines: menuLines('bakery') }]);
  signBoard(U, R, 'back', (R.u0 + R.u1) / 2, Math.min(R.y1 - R.y0 - 0.6, 2.8), 2.6, 0.36, 0);
};

GEN.laundromat = (U, ctx) => {
  const R = shopShell(U, ctx, { floor: U.r.pick(['vctBlue', 'vct', 'rubber']), ceil: 'grid', cornice: null, wall: 'paint', wallCol: col(U.r.pick(['#e8f2f6', '#f4f0dc', '#e8eee8'])), trim: 'plastic', trimCol: col('#cfd2d4') }, null);
  alongWall(U, R, 'left', 'washer', {}, 0.72, 0.7, { gap: 0.04 }); alongWall(U, R, 'right', 'dryer', {}, 0.78, 0.75, { gap: 0.04 }); alongWall(U, R, 'back', 'dryer', {}, 0.78, 0.75, { gap: 0.04 });
  const n = Math.floor((R.v1 - R.v0 - 4) / 2.0); for (let k = 0; k < n; k++) { const t = U.place(R, 'table-sq', { w: 1.8, d: 0.8, h: 0.9, key: 'plastic', c: col('#d8d4c8'), topKey: 'plastic', topCol: col('#f2f0ea') }, (R.u0 + R.u1) / 2, R.v0 + 3.4 + k * 2.0, 0, 1); if (t) U.anchorUV(R, 'stand', t.u, t.v - 0.7, 0, 1, { at: 'folding' }); }
  alongWall(U, R, 'front', 'chair-diner', { c: [0.85, 0.6, 0.15] }, 0.5, 0.5, { gap: 0.05 });
  lightsGrid(U, R, 'tube', { w: 1.22 }, 2.0, 2.0);
  lettersOf(U, [{ text: nameOf(ctx, 'Laundromat'), fg: '#1a6aa0', bg: '#e8f2f6' }]); signBoard(U, R, 'back', (R.u0 + R.u1) / 2, Math.min(R.y1 - R.y0 - 0.5, 2.85), 2.6, 0.3, 0);
};

GEN.salon = (U, ctx) => {
  const r = U.r, R = shopShell(U, ctx, { floor: r.pick(['checker', 'terrazzo', 'plank']), wall: 'paint', wallCol: col(r.pick(['#f4efe8', '#e8eef0', '#f2e4e4'])), ceil: 'plaster' });
  tillNearDoor(U, R, { c: [0.95, 0.95, 0.93], top: 'marble' });
  const side = r.f() < 0.5 ? 'left' : 'right', fu = side === 'left' ? 1 : -1;
  for (const m of alongWall(U, R, side, 'mirror-station', { w: 1.1 }, 1.1, 0.4, { gap: 0.4 })) { const c = U.place(R, 'barber-chair', { c: r.pick([[0.55, 0.08, 0.08], [0.1, 0.1, 0.1], [0.85, 0.85, 0.82]]) }, m.u + fu * 0.95, m.v, -fu, 0, { check: false, markAnyway: true }); if (c) { U.anchorUV(R, 'sit', c.u, c.v, -fu, 0, { at: 'chair' }); U.anchorUV(R, 'staff', c.u + fu * 0.7, c.v + 0.3, -fu, 0); } }
  const s = U.place(R, 'sofa', { w: 1.8, c: [0.75, 0.68, 0.6], key: 'leather' }, side === 'left' ? R.u1 - 0.5 : R.u0 + 0.5, R.v0 + 2.8, -fu, 0); if (s) U.anchorUV(R, 'sit', s.u, s.v, -fu, 0, { at: 'waiting' });
  lightsGrid(U, R, 'can', {}, 1.6, 1.6); U.place(R, 'plant', { s: 1.2, seed: 9 }, R.u0 + 0.5, R.v0 + 0.6, 0, 1);
  lettersOf(U, [{ text: nameOf(ctx, 'Salon'), fg: '#222222', bg: '#f4efe8', font: 'Georgia', weight: 'italic' }]); signBoard(U, R, 'back', (R.u0 + R.u1) / 2, Math.min(R.y1 - R.y0 - 0.6, 2.8), 2.4, 0.32, 0);
};

GEN.shop = (U, ctx) => {
  const k = ctx.biz ? ctx.biz.k : '', cases = /jewel|camera|hats|pawn|optical|watch|phone/.test(k), souvenir = /souvenir/.test(k);
  const r = U.r, R = shopShell(U, ctx, { floor: r.pick(['plank', 'terrazzo', 'checker']), wall: 'paint', wallCol: col(r.pick(['#efe9dd', '#e4e8e4', '#f2ece0'])), ceil: r.pick(['tin', 'plaster']) });
  if (cases) { const n = Math.floor((R.v1 - R.v0 - 3) / 1.7); for (const u of [R.u0 + 0.6, R.u1 - 0.6]) for (let i = 0; i < n; i++) { const c = U.place(R, 'case-glass', { w: 1.6, goods: r.pick(['jewels', 'watches', 'frames']) }, u, R.v0 + 2.6 + i * 1.7, u < (R.u0 + R.u1) / 2 ? 1 : -1, 0); if (c) U.anchorUV(R, 'browse', c.u + (u < (R.u0 + R.u1) / 2 ? 0.8 : -0.8), c.v, u < (R.u0 + R.u1) / 2 ? -1 : 1, 0); }
    const bc = U.place(R, 'case-glass', { w: Math.min(2.4, R.u1 - R.u0 - 2.5), goods: 'watches' }, (R.u0 + R.u1) / 2, R.v1 - 1.2, 0, -1); if (bc) U.anchorUV(R, 'staff', bc.u, R.v1 - 0.6, 0, -1);
    lightsGrid(U, R, 'chandelier', { L: 0.4, r: 0.35, n: 6 }, 3.6, 3.6); }
  else { tillNearDoor(U, R, {}); const g = souvenir ? [['mugs', 'tees', 'posters'], ['tees', 'mugs', 'candy']] : k === 'newsstand' ? [['magazines', 'papers', 'candy', 'cigs']] : k === 'toys' ? [['toys', 'toys', 'candy']] : k === 'shoes' ? [['shoes', 'shoes']] : k === 'stationery' ? [['stationery', 'paperbacks', 'frames']] : [['boxes', 'toys', 'stationery', 'mugs'], ['frames', 'jars', 'crockery', 'candy']];
    for (const w of ['left', 'right', 'back']) alongWall(U, R, w, 'shelf-wall', i => ({ w: 1.2, goods: g[i % g.length], h: 2.1, c: [0.9, 0.88, 0.84], key: 'painted' }), 1.2, 0.42);
    const n = Math.floor((R.v1 - R.v0 - 4) / 2.2); for (let i = 0; i < n; i++) U.place(R, 'table-display', { w: 1.4, d: 0.8, goods: g[0] }, (R.u0 + R.u1) / 2, R.v0 + 3.4 + i * 2.2, 0, 1);
    lightsGrid(U, R, r.pick(['pendant-globe', 'can', 'pendant-school']), { L: 0.8 }, 2.2, 2.2); }
  frontWindowDisplay(U, R, cases ? ['watches', 'jewels', 'frames'] : ['mugs', 'tees', 'toys']);
  lettersOf(U, [{ text: nameOf(ctx, 'Shop'), fg: '#2a2a2a', bg: '#efe6d0', font: 'Georgia' }]); signBoard(U, R, 'back', (R.u0 + R.u1) / 2, Math.min(R.y1 - R.y0 - 0.5, 2.85), 2.4, 0.3, 0);
};

GEN.bank = (U, ctx) => {
  const r = U.r, F = { ...finishes(ctx.era === 'modern' ? 'deco' : ctx.era, 'bank', r), floor: r.pick(['marble', 'checker', 'terrazzo']), wall: 'paint', wallCol: col('#e9e1cf'), wainscot: { key: 'marble', h: 1.3, col: col('#d8cfbc'), capKey: 'metal', capCol: PAL.brass }, cornice: 'crown' };
  const R = U.room(U.U0, U.V0, U.U1, U.V1, F); U.keepDoors(R, 2.2);
  const tv = R.v1 - 2.2, tw = Math.min(R.u1 - R.u0 - 1.2, 9); const t = U.place(R, 'teller', { w: tw }, (R.u0 + R.u1) / 2, tv, 0, -1, { check: false, markAnyway: true });
  U.mark(R, R.u0, tv - 0.5, R.u1, R.v1, 2);
  if (t) for (let k = 0; k < Math.max(2, Math.round(tw / 1.4)); k++) { const u = (R.u0 + R.u1) / 2 - tw / 2 + (k + 0.5) * tw / Math.max(2, Math.round(tw / 1.4)); U.anchorUV(R, 'staff', u, tv + 0.7, 0, -1, { role: 'teller' }); U.anchorUV(R, 'queue', u, tv - 0.9, 0, 1, { line: 0 }); }
  // the queue's ropes and the writing tables
  const qv = tv - 2.2; for (let k = 0; k < 4; k++) U.place(R, 'stanchion', {}, (R.u0 + R.u1) / 2 - 1.5 + k * 1.0, qv, 0, 1, { check: false });
  for (let k = 0; k < 3; k++) U.place(R, 'rope', { w: 1.0 }, (R.u0 + R.u1) / 2 - 1.0 + k * 1.0, qv, 0, 1, { check: false, solid: false });
  for (const u of [R.u0 + 1.4, R.u1 - 1.4]) { const d = U.place(R, 'desk', { w: 1.5, c: PAL.walnut }, u, (R.v0 + qv) / 2 + 0.5, u < (R.u0 + R.u1) / 2 ? 1 : -1, 0); if (d) U.anchorUV(R, 'stand', u + (u < (R.u0 + R.u1) / 2 ? 0.7 : -0.7), d.v, u < (R.u0 + R.u1) / 2 ? -1 : 1, 0, { at: 'writing desk' }); }
  coffers(U, R, 3.0, 0.34, col('#e9e1cf')); lightsGrid(U, R, 'chandelier', { L: 0.6, r: 0.6, n: 10 }, 6, 6); sconces(U, R, 'left', 2.5, 3); sconces(U, R, 'right', 2.5, 3);
  U.onWall(R, 'back', (R.u0 + R.u1) / 2, Math.min(R.y1 - R.y0 - 0.6, 2.6), 'clock-wall', { c: PAL.brass });
  lettersOf(U, [{ text: nameOf(ctx, 'Savings Bank'), fg: '#c9a24a', bg: '#1a1a18', font: 'Georgia', rule: true }]); signBoard(U, R, 'front', (R.u0 + R.u1) / 2, Math.min(R.y1 - R.y0 - 0.5, 3.9), 3, 0.35, 0);
};

GEN['office-suite'] = (U, ctx) => {
  const r = U.r, F = { ...finishes(ctx.era, 'office', r), floor: r.pick(['carpet', 'plank', 'carpetP1']), ceil: r.f() < 0.5 ? 'grid' : 'plaster' };
  const R = U.room(U.U0, U.V0, U.U1, U.V1, F); U.keepDoors(R, 1.8);
  const rc = U.place(R, 'reception', { w: 2.0, c: PAL.walnut, top: 'woodDk', topCol: PAL.walnut }, (R.u0 + R.u1) / 2, R.v0 + 3.2, 0, 1); if (rc) { U.anchorUV(R, 'staff', rc.u, rc.v + 0.8, 0, 1, { role: 'reception' }); U.place(R, 'chair-office', {}, rc.u, rc.v + 0.9, 0, 1, { check: false }); }
  alongWall(U, R, 'left', 'chair-lounge', { c: [0.3, 0.32, 0.36], key: 'fabric', w: 0.8 }, 0.85, 0.85, { gap: 0.1 });
  for (let k = 0; k < Math.floor((R.v1 - R.v0 - 5) / 2.6); k++) { const v = R.v0 + 5.2 + k * 2.6; for (const u of [R.u0 + 1.5, R.u1 - 1.5]) { const d = U.place(R, 'desk', { w: 1.5 }, u, v, 0, -1); if (d) { U.place(R, 'chair-office', {}, u, v + 0.65, 0, -1, { check: false }); const [x, z] = U.to(u, v); const m = new THREE.Matrix4().makeRotationY(U.yaw(0, -1)); m.setPosition(x, R.y0 + 0.76, z); U.gb.stamp(proto('monitor'), m); U.anchorUV(R, 'work', u, v + 0.65, 0, -1); } } }
  alongWall(U, R, 'back', 'bookcase', { w: 1.0, goods: ['binders', 'binders', 'books'] }, 1.0, 0.35); art(U, R, 'right', 1.6);
  lightsGrid(U, R, F.ceil === 'grid' ? 'panel' : 'pendant-school', { L: 0.6 }, 2.4, 2.4); U.place(R, 'plant', { s: 1.4, seed: 2 }, R.u1 - 0.5, R.v0 + 0.6, 0, 1);
  lettersOf(U, [{ text: nameOf(ctx, 'Associates'), fg: '#c9a24a', bg: '#1d2a36', font: 'Georgia' }]); signBoard(U, R, 'back', (R.u0 + R.u1) / 2, Math.min(R.y1 - R.y0 - 0.7, 2.6), 2.6, 0.34, 0);
};

GEN.loft = (U, ctx) => {
  const r = U.r, gallery = !ctx.biz || /gallery|frames|guitars/.test(ctx.biz.k) || r.f() < 0.5;
  const F = { ...finishes('loft', 'loft', r), floor: r.pick(['plank', 'concrete']), wall: gallery ? 'paint' : 'brick', wallCol: col('#f4f3f0'), ceil: 'plaster', cornice: null };
  const R = U.room(U.U0, U.V0, U.U1, U.V1, F); U.keepDoors(R, 1.6);
  // cast-iron columns on the 6 m grid inside the room
  for (let u = Math.ceil((R.u0 + 1) / 6) * 6; u < R.u1 - 1; u += 6) for (let v = Math.ceil((R.v0 + 1) / 6) * 6; v < R.v1 - 1; v += 6) U.place(R, 'column-round', { h: R.y1 - R.y0, key: 'metal', c: [0.85, 0.85, 0.82], capital: true }, u, v, 0, 1, { check: false, markAnyway: true });
  if (gallery) { for (const w of ['left', 'right', 'back']) art(U, R, w, 1.45, r, 4); const b = U.place(R, 'bench', { w: 1.8, c: PAL.oak }, (R.u0 + R.u1) / 2, (R.v0 + R.v1) / 2, 0, 1); if (b) U.anchorUV(R, 'sit', b.u, b.v, 0, 1);
    const d = U.place(R, 'desk', { w: 1.4, c: [0.92, 0.92, 0.9], key: 'plastic' }, R.u1 - 1.4, R.v1 - 1.4, 0, -1); if (d) U.anchorUV(R, 'staff', d.u, d.v + 0.6, 0, -1);
    lightsGrid(U, R, 'can', { glow: [1, 0.96, 0.9] }, 1.8, 1.8); }
  else { U.place(R, 'sofa', { w: 2.4, c: [0.55, 0.45, 0.35], key: 'leather' }, (R.u0 + R.u1) / 2, R.v0 + 3.0, 0, 1); U.place(R, 'rug', { w: 3, d: 2.2, key: 'carpetP2' }, (R.u0 + R.u1) / 2, R.v0 + 4.0, 0, 1, { check: false, solid: false });
    U.place(R, 'table-sq', { w: 2.2, d: 0.9, key: 'woodDk', c: PAL.walnut }, (R.u0 + R.u1) / 2, R.v1 - 2.4, 0, 1); alongWall(U, R, 'left', 'bookcase', { w: 1.0, h: 2.4 }, 1.0, 0.35);
    lightsGrid(U, R, 'pendant-dome', { L: 1.2, c: [0.15, 0.15, 0.15] }, 3, 3); }
  lettersOf(U, [{ text: nameOf(ctx, 'Gallery'), fg: '#1a1a1a', bg: '#f4f3f0', font: 'Georgia' }]); signBoard(U, R, 'back', (R.u0 + R.u1) / 2, Math.min(R.y1 - R.y0 - 0.8, 2.9), 2.6, 0.3, 0);
};

GEN['box-office'] = (U, ctx) => {
  const r = U.r, F = { ...finishes('deco', 'box-office', r), floor: r.pick(['carpetP0', 'carpetP1', 'terrazzo']), wall: 'paper1', wallCol: WHITE, wainscot: { key: 'woodDk', h: 1.1, col: PAL.cherry } };
  const R = U.room(U.U0, U.V0, U.U1, U.V1, F); U.keepDoors(R, 1.6);
  const tw = Math.min(3, R.u1 - R.u0 - 1.4), t = U.place(R, 'teller', { w: tw }, (R.u0 + R.u1) / 2, R.v1 - 1.2, 0, -1, { check: false, markAnyway: true }); U.mark(R, R.u0, R.v1 - 1.7, R.u1, R.v1, 2);
  if (t) { U.anchorUV(R, 'staff', t.u, R.v1 - 0.5, 0, -1, { role: 'box office' }); for (let k = 0; k < 5; k++) U.anchorUV(R, 'queue', t.u, R.v1 - 2.1 - k * 0.7, 0, 1, { line: k }); }
  for (let k = 0; k < 3; k++) U.place(R, 'stanchion', {}, t ? t.u - 0.7 : (R.u0 + R.u1) / 2, R.v1 - 2.4 - k * 1.2, 0, 1, { check: false });
  for (const w of ['left', 'right']) for (const [s0, s1] of U.wallSpans(R, w, 1.2)) { const k = Math.floor((s1 - s0) / 1.3); for (let i = 0; i < k; i++) U.onWall(R, w, s0 + 0.65 + i * 1.3, 1.25, 'frame-art', { w: 1.0, h: 1.4, art: 'posters', fc: PAL.brass }); }
  if (R.u1 - R.u0 > 5) alongWall(U, R, 'front', 'shelf-wall', { w: 1.2, goods: ['mugs', 'tees', 'posters'], h: 1.8, n: 3, c: PAL.cherry, key: 'woodDk' }, 1.2, 0.42);
  lightsGrid(U, R, 'chandelier', { L: 0.4, r: 0.35, n: 6 }, 3.2, 3.2);
  lettersOf(U, [{ text: 'BOX OFFICE', fg: '#f4d27a', bg: '#3a0a10', rule: true }, { text: nameOf(ctx, 'Tickets'), fg: '#f4d27a', bg: '#1a1a1a' }]);
  signBoard(U, R, 'back', (R.u0 + R.u1) / 2, Math.min(R.y1 - R.y0 - 0.6, 2.7), Math.min(3, R.u1 - R.u0 - 1), 0.4, 0);
};

GEN['theatre-foyer'] = (U, ctx) => {
  const r = U.r, F = { ...finishes('deco', 'foyer', r), floor: 'carpetP' + (r.f() * 4 | 0), wall: r.pick(['paper1', 'paper4', 'paint']), wallCol: col('#e9d9b8'), wainscot: { key: 'woodDk', h: 1.2, col: PAL.cherry }, cornice: 'crown', ceilCol: col('#efe2c4') };
  const R = U.room(U.U0, U.V0, U.U1, U.V1, F); U.keepDoors(R, 2.2);
  // the auditorium's doors in the back wall (locked: the house is not built), the concession bar on one side
  const nD = Math.max(1, Math.min(3, Math.floor((R.u1 - R.u0) / 3.2)));
  for (let k = 0; k < nD; k++) { const u = R.u0 + (k + 0.5) * (R.u1 - R.u0) / nD; U.innerDoor([u - 0.8, R.v1 + 0.075], [u + 0.8, R.v1 + 0.075], R.y0, R.y0 + 2.5, 'panel', R, { locked: true, label: 'To the house (not open)', leafCol: [0.35, 0.06, 0.08] }); U.keep(R, u - 1, R.v1 - 1.3, u + 1, R.v1); }
  const side = r.f() < 0.5 ? 'left' : 'right', fu = side === 'left' ? 1 : -1, len = Math.min(5, R.v1 - R.v0 - 4);
  if (len > 2) { const cu = side === 'left' ? R.u0 + 0.75 : R.u1 - 0.75; U.place(R, 'bar', { w: len, c: PAL.cherry, top: 'marble', topCol: WHITE }, cu, (R.v0 + R.v1) / 2, fu, 0); U.anchorUV(R, 'staff', cu - fu * 0.5, (R.v0 + R.v1) / 2, fu, 0, { role: 'concessions' }); }
  for (const w of [side === 'left' ? 'right' : 'left']) for (const [s0, s1] of U.wallSpans(R, w, 1.2)) { const k = Math.floor((s1 - s0) / 1.4); for (let i = 0; i < k; i++) U.onWall(R, w, s0 + 0.7 + i * 1.4, 1.3, 'frame-art', { w: 1.0, h: 1.4, art: 'posters', fc: PAL.brass }); }
  for (let k = 0; k < 4; k++) U.place(R, 'stanchion', {}, (R.u0 + R.u1) / 2 - 1.5 + k, R.v0 + 3.0, 0, 1, { check: false });
  lightsGrid(U, R, 'chandelier', { L: 0.7, r: 0.6, n: 10 }, 4.5, 4.5); sconces(U, R, side === 'left' ? 'right' : 'left', 2.3, 2.2);
  lettersOf(U, [{ text: nameOf(ctx, 'The Playhouse'), fg: '#f4d27a', bg: '#3a0a10', rule: true }]); signBoard(U, R, 'back', (R.u0 + R.u1) / 2, Math.min(R.y1 - R.y0 - 0.7, 3.0), Math.min(3.6, R.u1 - R.u0 - 1), 0.4, 0);
};

/* ---------------- lobbies: lifts and stairs */
function liftBank(U, R, n, which = 'back', o = {}) {
  const lw = 1.1, gap = 0.7, total = n * lw + (n - 1) * gap, mid = which === 'back' || which === 'front' ? (R.u0 + R.u1) / 2 : (R.v0 + R.v1) / 2, s0 = mid - total / 2;
  const out = [];
  for (let k = 0; k < n; k++) { const s = s0 + k * (lw + gap); const vv = which === 'back' ? R.v1 + 0.075 : R.v0 - 0.075;
    const d = U.innerDoor([s, vv], [s + lw, vv], R.y0, R.y0 + 2.2, 'lift', R, { lift: true, label: 'Lift ' + (k + 1) }); out.push(d);
    // the call panel and the floor indicator
    const [u, v, fu, fv] = [s + lw + 0.25, R.v1, 0, -1]; const [x, z] = U.to(u, v - 0.02); const g = U.gb, m = new THREE.Matrix4().makeRotationY(U.yaw(fu, fv)); m.setPosition(x, R.y0 + 1.0, z);
    g.push(m); g.box('brushed', -0.06, 0, -0.01, 0.06, 0.25, 0.012, [0.7, 0.7, 0.7]); g.box('lamp', -0.02, 0.15, 0.012, 0.02, 0.19, 0.02, [1, 0.8, 0.3]); g.box('lamp', -0.02, 0.06, 0.012, 0.02, 0.1, 0.02, [0.9, 0.9, 0.9]); g.pop();
    const [x2, z2] = U.to(s + lw / 2, v - 0.02); const m2 = new THREE.Matrix4().makeRotationY(U.yaw(fu, fv)); m2.setPosition(x2, R.y0 + 2.35, z2); g.push(m2); g.box('metal', -0.35, 0, -0.01, 0.35, 0.16, 0.02, o.trim || PAL.brass); g.box('lamp', -0.3, 0.03, 0.02, 0.3, 0.13, 0.022, [0.85, 0.55, 0.2]); g.pop();
    U.keep(R, s - 0.4, R.v1 - 1.6, s + lw + 0.4, R.v1); }
  U.lifts.push(...out); return out;
}
function stairDoor(U, R, which = 'right', label = 'Stairs') { const v = R.v1 - 1.2, uu = which === 'right' ? R.u1 + 0.075 : R.u0 - 0.075; const d = U.innerDoor([uu, v - 0.45], [uu, v + 0.45], R.y0, R.y0 + 2.1, 'steel', R, { stair: true, label }); U.stairs.push(d); U.keep(R, which === 'right' ? R.u1 - 1.4 : R.u0, v - 0.7, which === 'right' ? R.u1 : R.u0 + 1.4, v + 0.7); return d; }
// a visible stair flight up along a wall (walk-ups): treads, stringer, a newel and a handrail; reaches the ceiling
function stairFlight(U, R, which, s0, len, o = {}) {
  const H = R.y1 - R.y0 - 0.02, n = Math.round(H / 0.18), run = len / n, w = o.w || 1.1, g = U.gb, tc = o.tread || PAL.oak, rc = o.rail || PAL.walnut;
  const side = which === 'left' ? 1 : -1, uw = which === 'left' ? R.u0 : R.u1;
  for (let k = 0; k < n; k++) { const v = s0 + k * run, y = R.y0 + (k + 1) * (H / n); const pts = [[uw, v], [uw + side * w, v], [uw + side * w, v + run], [uw, v + run]].map(([u, vv]) => U.to(u, vv));
    const [a, b, c, d] = pts; g.facing('wood', [[a[0], y, a[1]], [b[0], y, b[1]], [c[0], y, c[1]], [d[0], y, d[1]]], [0, 1, 0], tc); g.facing('painted', [[a[0], y - H / n, a[1]], [b[0], y - H / n, b[1]], [b[0], y, b[1]], [a[0], y, a[1]]], [...(() => { const q = U.dir(0, -1); return [q[0], 0, q[1]]; })()], [0.92, 0.9, 0.85]);
    const pu = uw + side * (w - 0.05), [px, pz] = U.to(pu, v + run / 2); g.push(new THREE.Matrix4().makeTranslation(px, y, pz)); g.box('woodDk', -0.015, 0, -0.015, 0.015, Math.max(0.05, Math.min(0.9, R.y1 - 0.12 - y)), 0.015, rc); g.pop(); }
  // the stringer and the rail
  const a0 = U.to(uw + side * w, s0), a1 = U.to(uw + side * w, s0 + len); const sg = (p, q, y0, y1, dy) => g.facing('painted', [[p[0], y0 - dy, p[1]], [q[0], y1 - dy, q[1]], [q[0], y1, q[1]], [p[0], y0, p[1]]], [...(() => { const d = U.dir(side, 0); return [d[0], 0, d[1]]; })()], [0.9, 0.88, 0.82]);
  sg(a0, a1, R.y0 + 0.3, R.y0 + H, 0.28);
  const r0 = U.to(uw + side * (w - 0.05), s0), r1 = U.to(uw + side * (w - 0.05), s0 + len); g.push(new THREE.Matrix4()); const t0 = [r0[0], R.y0 + 0.95, r0[1]], t1 = [r1[0], Math.min(R.y1 - R.y0 - 0.1, R.y0 + H + 0.9), r1[1]]; g.facing('woodDk', [[t0[0], t0[1], t0[2]], [t1[0], t1[1], t1[2]], [t1[0], t1[1] + 0.06, t1[2]], [t0[0], t0[1] + 0.06, t0[2]]], [...(() => { const d = U.dir(side, 0); return [d[0], 0, d[1]]; })()], rc); g.pop();
  const [nx, nz] = U.to(uw + side * (w - 0.05), s0); g.push(new THREE.Matrix4().makeTranslation(nx, R.y0, nz)); g.box('woodDk', -0.06, 0, -0.06, 0.06, 1.15, 0.06, rc); g.box('woodDk', -0.08, 1.15, -0.08, 0.08, 1.22, 0.08, rc); g.pop();
  U.mark(R, Math.min(uw, uw + side * w), s0 - 0.1, Math.max(uw, uw + side * w), s0 + len, 2); U.solids.push({ name: 'stair', ...(() => { const [x, z] = U.to(uw + side * w / 2, s0 + len / 2); return { x, z }; })(), y: R.y0, yaw: U.yaw(0, 1), w, d: len, h: H });
  U.stairs.push({ visible: true, flight: true, a: U.to(uw + side * w / 2, s0), label: 'Stairs up' });
}

GEN['hotel-lobby'] = (U, ctx) => {
  const r = U.r, era = ctx.era === 'modern' ? 'deco' : ctx.era, big = ctx.storeys >= 12 || U.W >= 11;
  const F = { ...finishes(era, 'hotel', r), floor: r.pick(['marble', 'checker', 'terrazzo']), wall: r.pick(['paper1', 'paper4', 'paint']), wallCol: col('#efe4cc'), wainscot: { key: 'woodDk', h: 1.1, col: PAL.walnut }, cornice: era === 'deco' ? 'cove' : 'crown' };
  const R = U.room(U.U0, U.V0, U.U1, U.V1, F); U.keepDoors(R, 2.4);
  if (ctx.lifts) liftBank(U, R, ctx.lifts, 'back'); stairDoor(U, R, r.f() < 0.5 ? 'left' : 'right');
  const side = r.f() < 0.5 ? 'left' : 'right', fu = side === 'left' ? 1 : -1, rv = R.v0 + Math.min(4.5, (R.v1 - R.v0) * 0.45);
  const rec = U.place(R, 'reception', { w: Math.min(3.6, R.v1 - R.v0 - 6), c: PAL.walnut }, side === 'left' ? R.u0 + 1.4 : R.u1 - 1.4, rv + 1.2, fu, 0);
  if (rec) { for (let k = 0; k < 2; k++) U.anchorUV(R, 'staff', rec.u - fu * 0.8, rec.v - 0.6 + k * 1.2, fu, 0, { role: 'reception' }); U.anchorUV(R, 'queue', rec.u + fu * 1.0, rec.v, -fu, 0, { line: 0 }); U.onWall(R, side, rec.v, 1.5, 'frame-art', { w: 1.6, h: 0.9, art: 'art0', fc: PAL.brass }); }
  // columns in two rows, a round table with flowers in the middle, lounges between the columns
  if (R.u1 - R.u0 > 9) for (const cu of [R.u0 + (R.u1 - R.u0) / 3, R.u0 + 2 * (R.u1 - R.u0) / 3]) for (let v = R.v0 + 4.5; v < R.v1 - 3; v += 5) U.place(R, 'column-round', { h: R.y1 - R.y0, key: 'marble', c: col('#efe8dc'), capital: true }, cu, v, 0, 1);
  const mt = U.place(R, 'table-round', { r: 0.7, top: 'marble', base: PAL.brass, h: 0.78 }, (R.u0 + R.u1) / 2, R.v0 + Math.min(6, (R.v1 - R.v0) * 0.4), 0, 1);
  if (mt) { const [x, z] = U.to(mt.u, mt.v); U.gb.stamp(proto('plant', { s: 1.2, seed: 11, leaf: [0.75, 0.2, 0.3], pot: [0.85, 0.82, 0.75] }), new THREE.Matrix4().makeTranslation(x, R.y0 + 0.78, z)); U.shadow(R, mt.u, mt.v, 1.8, 1.8); }
  if (ctx.era === 'deco' || ctx.era === 'prewar') coffers(U, R, 3.0, 0.3);
  for (const [fu2, fv2] of [[0.25, 0.65], [0.75, 0.65], [0.25, 0.85]]) lounge(U, R, R.u0 + (R.u1 - R.u0) * fu2, R.v0 + (R.v1 - R.v0) * fv2, r);
  const lu = side === 'left' ? R.u1 - 2.4 : R.u0 + 2.4, lv = (R.v0 + R.v1) / 2;
  if (U.free(R, lu - 1.6, lv - 1.6, lu + 1.6, lv + 1.6)) { U.place(R, 'rug', { w: 3.2, d: 2.6, key: 'carpetP' + (r.f() * 4 | 0) }, lu, lv, 0, 1, { check: false, solid: false });
    const s = U.place(R, 'sofa', { w: 2.2, c: r.pick([[0.35, 0.12, 0.14], [0.2, 0.28, 0.22], [0.75, 0.68, 0.55]]), key: 'velvet', pillows: [0.8, 0.65, 0.3] }, lu, lv + 1.0, 0, -1, { check: false, markAnyway: true });
    U.place(R, 'table-coffee', { w: 1.1 }, lu, lv, 0, 1, { check: false, markAnyway: true });
    for (const du of [-1.3, 1.3]) { U.place(R, 'chair-lounge', { c: [0.55, 0.45, 0.3], key: 'leather' }, lu + du, lv - 0.4, -Math.sign(du), 0.4, { check: false, markAnyway: true }); U.anchorUV(R, 'sit', lu + du, lv - 0.4, -Math.sign(du), 0); }
    if (s) { U.anchorUV(R, 'sit', lu - 0.5, lv + 1.0, 0, -1); U.anchorUV(R, 'sit', lu + 0.5, lv + 1.0, 0, -1); }
    for (const du of [-1.4, 1.4]) { if (!U.place(R, 'nightstand', { c: PAL.walnut }, lu + du, lv + 1.0, 0, -1)) continue; const [x, z] = U.to(lu + du, lv + 1.0); U.gb.stamp(proto('lamp-table', { c: [0.7, 0.6, 0.35] }), new THREE.Matrix4().makeTranslation(x, R.y0 + 0.55, z)); R.lights.push({ p: [x, R.y0 + 1.0, z], c: [1, 0.8, 0.55], I: 1.4, kind: 'omni' }); }
    U.shadow(R, lu, lv + 1.0, 2.4, 1.0); }
  if (big && R.v1 - R.v0 > 11) stairFlight(U, R, side === 'left' ? 'right' : 'left', R.v1 - 7.5, 5.0, { w: 1.6, tread: col('#e8e2d4'), rail: PAL.brass });
  for (const p of [[R.u0 + 0.9, R.v0 + 0.9], [R.u1 - 0.9, R.v0 + 0.9], [lu + 2.0 * Math.sign(lu - (R.u0 + R.u1) / 2 || 1), lv - 1.6]]) U.place(R, 'palm', { seed: p[0] | 0, pot: [0.82, 0.8, 0.72] }, p[0], p[1], 0, 1);
  lightsGrid(U, R, 'chandelier', { L: 0.9, r: 0.7, n: 12 }, 5.5, 5.5); sconces(U, R, side === 'left' ? 'right' : 'left', 2.2, 2.6);
  lettersOf(U, [{ text: (ctx.lotName || 'The Hotel').toUpperCase(), fg: '#e9c46a', bg: '#141210', rule: true }]); if (rec) signBoard(U, R, side, rec.v, Math.min(R.y1 - R.y0 - 0.7, 2.6), 2.6, 0.36, 0);
};

GEN['office-lobby'] = (U, ctx) => {
  const r = U.r, deco = ctx.era === 'deco' || ctx.era === 'prewar';
  const F = { ...finishes(ctx.era, 'office-lobby', r), floor: deco ? r.pick(['terrazzo', 'marble', 'checker']) : r.pick(['granite', 'terrazzo']), wall: deco ? 'marble' : 'paint', wallCol: deco ? col('#e6d9c0') : col('#e8e8e4'), cornice: deco ? 'cove' : null, ceil: deco ? 'plaster' : 'grid' };
  if (deco) F.wainscot = { key: 'marbleDk', h: 1.0, col: WHITE, capKey: 'metal', capCol: PAL.brass };
  const R = U.room(U.U0, U.V0, U.U1, U.V1, F); U.keepDoors(R, 2.4);
  liftBank(U, R, Math.max(2, ctx.lifts || 2), 'back', { trim: deco ? PAL.brass : PAL.chrome }); stairDoor(U, R, r.f() < 0.5 ? 'left' : 'right');
  const sv = R.v0 + Math.min(5, (R.v1 - R.v0) * 0.5), side = r.f() < 0.5 ? 'left' : 'right', fu = side === 'left' ? 1 : -1;
  const sd = U.place(R, 'security-desk', { w: 2.4, key: deco ? 'walnut' : 'plastic', c: deco ? [0.55, 0.4, 0.26] : [0.85, 0.85, 0.85] }, side === 'left' ? R.u0 + 1.3 : R.u1 - 1.3, sv - 1.2, fu, 0);
  if (sd) U.anchorUV(R, 'staff', sd.u - fu * 0.6, sd.v, fu, 0, { role: 'security' });
  const tu = (R.u0 + R.u1) / 2 - fu * 0.4; for (let k = 0; k < 3; k++) { const u = tu - 1.0 + k * 1.0; if (U.place(R, 'turnstile', {}, u, sv + 0.5, 0, 1)) U.anchorUV(R, 'queue', u + 0.5, sv - 0.6, 0, 1, { line: k }); }
  U.keep(R, tu - 1.5, sv - 0.2, tu + 1.5, sv + 1.2);
  const other = side === 'left' ? 'right' : 'left'; for (const [s0, s1] of U.wallSpans(R, other, 1.6).slice(0, 1)) U.onWall(R, other, (s0 + s1) / 2, 1.2, 'frame-art', { w: 1.4, h: 1.6, art: 'binders', fc: deco ? PAL.brass : PAL.chrome, mat: false });
  alongWall(U, R, other, 'bench', { w: 1.8, c: deco ? PAL.walnut : [0.3, 0.3, 0.32], legs: deco ? PAL.brass : PAL.chrome }, 1.8, 0.45, { gap: 1.5 });
  for (const p of [[R.u0 + 0.6, R.v0 + 0.7], [R.u1 - 0.6, R.v0 + 0.7]]) U.place(R, 'plant', { s: 1.6, seed: p[0] | 0, pot: [0.2, 0.2, 0.22] }, p[0], p[1], 0, 1);
  // a waiting group, a row of planters with benches down the middle, the building's name in metal on the wall
  lounge(U, R, side === 'left' ? R.u1 - 2.6 : R.u0 + 2.6, R.v0 + (R.v1 - R.v0) * 0.55, r, { sofa: deco ? [0.3, 0.12, 0.1] : [0.25, 0.27, 0.3], chair: deco ? [0.55, 0.38, 0.2] : [0.15, 0.15, 0.16] });
  for (let v = R.v0 + 3.0; v < R.v1 - 4.5 && R.u1 - R.u0 > 10; v += 4.5) { U.place(R, 'plant', { s: 1.3, seed: v | 0, pot: deco ? [0.7, 0.55, 0.3] : [0.25, 0.25, 0.27] }, (R.u0 + R.u1) / 2, v, 0, 1); U.place(R, 'bench', { w: 1.6, c: deco ? PAL.walnut : [0.3, 0.3, 0.32], legs: deco ? PAL.brass : PAL.chrome }, (R.u0 + R.u1) / 2, v + 1.2, 0, 1); }
  if (deco) coffers(U, R, 2.8, 0.28, col('#e6dcc6')); if (R.u1 - R.u0 > 9) for (const cu of [R.u0 + (R.u1 - R.u0) / 3, R.u0 + 2 * (R.u1 - R.u0) / 3]) U.place(R, 'column-round', { h: R.y1 - R.y0, key: deco ? 'marble' : 'brushed', c: deco ? col('#e6dcc6') : [0.75, 0.76, 0.78], capital: deco }, cu, R.v0 + 3.2, 0, 1);
  lightsGrid(U, R, deco ? 'chandelier' : 'can', deco ? { L: 0.5, r: 0.45, n: 8, metal: PAL.brass } : {}, deco ? 4.5 : 2.0, deco ? 4.5 : 2.0);
  lettersOf(U, [{ text: (ctx.lotName || ctx.address || 'Lobby').toUpperCase(), fg: deco ? '#e9c46a' : '#e8e8e8', bg: '#141414', rule: deco }]); signBoard(U, R, 'back', (R.u0 + R.u1) / 2, Math.min(R.y1 - R.y0 - 0.6, 3.0), 3, 0.36, 0);
};

GEN['apartment-lobby'] = (U, ctx) => {
  const r = U.r, walk = !ctx.lifts, F = { ...finishes(ctx.era, 'apartment-lobby', r), floor: r.pick(['hex', 'terrazzo', 'checker']), wainscot: r.f() < 0.6 ? { key: r.pick(['marble', 'subway', 'painted']), h: 1.1, col: col(r.pick(['#e0d8c8', '#f1efe8', '#3a4a3a'])) } : null };
  const R = U.room(U.U0, U.V0, U.U1, U.V1, F); U.keepDoors(R, 1.8);
  if (!walk) liftBank(U, R, Math.min(2, ctx.lifts), 'back');
  const side = r.f() < 0.5 ? 'left' : 'right';
  if (walk && R.v1 - R.v0 > 6.5) stairFlight(U, R, side, R.v0 + 2.6, Math.min(4.6, R.v1 - R.v0 - 3.4), { w: Math.min(1.15, (R.u1 - R.u0) * 0.4) });
  else stairDoor(U, R, side);
  const other = side === 'left' ? 'right' : 'left';
  const mb = U.wallSpans(R, other, 1.2)[0]; if (mb) U.onWall(R, other, Math.min(mb[1] - 0.8, R.v0 + 2.2), 0, 'mailboxes', { w: 1.2 });
  U.onWall(R, other, Math.min(R.v1 - 1.2, R.v0 + 4.0), 1.2, 'frame-art', { w: 0.9, h: 1.1, art: 'art5', fc: PAL.walnut }, { off: 0.01 });
  alongWall(U, R, other, 'radiator', { w: 0.9 }, 0.9, 0.22, { gap: 3 });
  lightsGrid(U, R, r.pick(['pendant-globe', 'can', 'sconce']) === 'sconce' ? 'pendant-globe' : 'pendant-globe', { L: 0.5 }, 3, 3);
  lettersOf(U, [{ text: ctx.address || 'Residents only', fg: '#e8d9a0', bg: '#1a1a1a' }]);
};

GEN.brownstone = (U, ctx) => {
  // the parlour floor: a stair hall on the stoop's side, the front parlour on the street, the back parlour (dining) behind
  const r = U.r, F = { ...finishes('victorian', 'parlour', r) }, hallW = 1.9, dside = U.doors[0] && U.toUV(...U.doors[0].a)[0] < (U.U0 + U.U1) / 2 ? 'left' : 'right';
  const hallAt = dside === 'left' ? U.U0 + hallW : U.U1 - hallW;
  const R0 = U.room(U.U0, U.V0, U.U1, U.V1, F);
  const [A, B] = U.split(R0, 'u', hallAt, F, 'parlour', { s: U.V0 + 2.6, w: 1.4, kind: 'panel', into: dside === 'left' ? 'b' : 'a' });
  const hall = dside === 'left' ? A : B, par = dside === 'left' ? B : A; hall.kind = 'hall';
  hall.fin = { ...F, floor: 'parquet', wall: 'paper3' };
  stairFlight(U, hall, dside === 'left' ? 'left' : 'right', U.V0 + 4.2, Math.min(4.8, U.D - 5), { w: hallW - 0.35 });
  U.keepDoors(hall, 2.0); U.lamp(hall, 'pendant-globe', { L: 0.7 }, (hall.u0 + hall.u1) / 2, U.V0 + 2, {}); U.onWall(hall, dside === 'left' ? 'right' : 'left', U.V0 + 1.0, 1.4, 'frame-art', { w: 0.6, h: 0.9, art: 'art3', fc: PAL.ebony });
  // split the parlour into front and back with wide pocket-door opening
  let front = par, back = null; if (par.v1 - par.v0 > 9) { [front, back] = U.split(par, 'v', par.v0 + (par.v1 - par.v0) * 0.52, F, 'dining', { w: 2.2, kind: 'panel', into: 'b' }); }
  U.keep(front, (front.u0 + front.u1) / 2 - 1.2, front.v1 - 1.3, (front.u0 + front.u1) / 2 + 1.2, front.v1);
  // the fireplace on the party wall, a sofa facing it, armchairs, a rug, a piano or bookcase
  const fw = dside === 'left' ? 'right' : 'left', fu = fw === 'left' ? 1 : -1, fv = (front.v0 + front.v1) / 2;
  const fx = fw === 'left' ? front.u0 : front.u1; { const g = U.gb, [x, z] = U.to(fx + fu * 0.2, fv), m = new THREE.Matrix4().makeRotationY(U.yaw(fu, 0)); m.setPosition(x, front.y0, z); g.push(m);
    g.box('marble', -0.8, 0, -0.2, 0.8, 1.15, 0.12, col('#e9e4da')); g.box('marble', -0.9, 1.15, -0.22, 0.9, 1.22, 0.2, col('#e9e4da')); g.box('plastic', -0.45, 0.05, -0.18, 0.45, 0.85, 0.125, [0.05, 0.04, 0.035]); g.box('metal', -0.5, 0, 0.12, 0.5, 0.04, 0.5, PAL.brass.map(v => v * 0.5));
    g.box('lamp', -0.3, 0.07, -0.1, 0.3, 0.16, 0.05, [0.9, 0.35, 0.08]); g.box('ceramic', -0.75, 1.4, -0.2, 0.75, 2.4, -0.17, [0.5, 0.52, 0.55]); g.box('metal', -0.8, 1.35, -0.21, 0.8, 2.45, -0.18, PAL.brass); g.pop();
    U.mark(front, fw === 'left' ? front.u0 : front.u1 - 0.6, fv - 1.0, fw === 'left' ? front.u0 + 0.6 : front.u1, fv + 1.0, 2); front.lights.push({ p: [x, front.y0 + 0.4, z], c: [1, 0.5, 0.2], I: 1.2, kind: 'omni' }); }
  const cu = (front.u0 + front.u1) / 2 + fu * 0.3;
  U.place(front, 'rug', { w: 3.0, d: 2.4, key: 'carpetP' + (r.f() * 4 | 0) }, cu, fv, 0, 1, { check: false, solid: false });
  const so = U.place(front, 'sofa', { w: 2.0, c: r.pick([[0.35, 0.12, 0.14], [0.2, 0.28, 0.22], [0.25, 0.25, 0.35]]), key: 'velvet', pillows: [0.8, 0.7, 0.5] }, cu + fu * 1.4, fv, -fu, 0); if (so) { U.anchorUV(front, 'sit', so.u, so.v - 0.5, -fu, 0); U.anchorUV(front, 'sit', so.u, so.v + 0.5, -fu, 0); }
  U.place(front, 'table-coffee', { w: 1.0 }, cu + fu * 0.2, fv, 0, 1, { check: false, markAnyway: true });
  for (const dv of [-1.2, 1.2]) U.place(front, 'chair-lounge', { c: [0.6, 0.5, 0.32], key: 'fabric', w: 0.8 }, cu - fu * 0.6, fv + dv, fu * 0.3, -Math.sign(dv), { check: false, markAnyway: true });
  U.place(front, r.f() < 0.5 ? 'piano' : 'bookcase', { w: 1.2, h: 2.2 }, (front.u0 + front.u1) / 2, front.v1 - 0.4, 0, -1);
  U.lamp(front, 'chandelier', { L: 0.6, r: 0.45, n: 6 }, (front.u0 + front.u1) / 2, fv, { rose: true }); sconces(U, front, fw, 1.8, 2.0);
  art(U, front, fw === 'left' ? 'right' : 'left', 1.7, r, 2);
  if (back) { U.keepPath(back, [(back.u0 + back.u1) / 2, back.v0 + 0.5], [(back.u0 + back.u1) / 2, back.v0 + 1.3]);
    const t = U.place(back, 'table-sq', { w: 1.8, d: 1.0, key: 'woodDk', c: PAL.cherry }, (back.u0 + back.u1) / 2, (back.v0 + back.v1) / 2 + 0.3, 1, 0);
    if (t) { for (const du of [-0.55, 0.55]) for (const s of [-1, 1]) { U.place(back, 'chair-wood', { c: PAL.cherry, key: 'woodDk', cushion: [0.4, 0.1, 0.12] }, t.u + du, t.v + s * 0.75, 0, -s, { check: false }); U.anchorUV(back, 'sit', t.u + du, t.v + s * 0.75, 0, -s); } dressTable(U, back, t.u, t.v, back.y0 + 0.75, { candle: true }); }
    alongWall(U, back, fw, 'dresser', { w: 1.6, c: PAL.walnut }, 1.6, 0.5); U.lamp(back, 'chandelier', { L: 0.7, r: 0.4, n: 6 }, (back.u0 + back.u1) / 2, (back.v0 + back.v1) / 2 + 0.3, { rose: true }); art(U, back, fw === 'left' ? 'right' : 'left', 1.7, r, 2); }
  lettersOf(U, [{ text: ctx.address || 'Parlour', fg: '#e8d9a0', bg: '#1a1a1a' }]);
};

GEN.garage = (U, ctx) => {
  const r = U.r, F = { floor: r.pick(['concrete', 'asphalt']), floorCol: WHITE, wall: 'paint', wallCol: col('#d8d6cc'), ceil: 'slab', ceilCol: col('#e4e2da'), trim: 'plastic', trimCol: col('#e8c22a'), skirt: 0.9, cornice: null, casings: false, wainscot: { key: 'plastic', h: 0.9, col: col('#e8c22a') } };
  const R = U.room(U.U0, U.V0, U.U1, U.V1, F, 'garage', { ambDay: 0.08, ambNight: 0.04 }); U.keepDoors(R, 3);
  // columns on the grid, bays painted, cars parked nose-in along both sides of a drive aisle
  for (let u = Math.ceil((R.u0 + 2) / 6) * 6; u < R.u1 - 1.5; u += 6) for (let v = Math.ceil((R.v0 + 2) / 6) * 6; v < R.v1 - 1.5; v += 6) U.place(R, 'column-round', { h: R.y1 - R.y0, key: 'concrete', c: [0.85, 0.85, 0.82] }, u, v, 0, 1, { check: false, markAnyway: true });
  const aisle = [(R.u0 + R.u1) / 2 - 3, (R.u0 + R.u1) / 2 + 3]; U.keep(R, aisle[0], R.v0, aisle[1], R.v1);
  const cols = [[0.55, 0.06, 0.06], [0.1, 0.12, 0.18], [0.85, 0.85, 0.82], [0.2, 0.22, 0.25], [0.1, 0.25, 0.4], [0.5, 0.45, 0.35]];
  for (const side of [-1, 1]) for (let v = R.v0 + 1.6; v < R.v1 - 1.4; v += 2.6) { const u = side < 0 ? R.u0 + 2.8 : R.u1 - 2.8; if (u < R.u0 + 2.5 || u > R.u1 - 2.5) continue; if (r.f() < 0.75) { const c = U.place(R, 'car', { c: r.pick(cols), seed: (v * 7 + side * 3) | 0 }, u, v, side, 0); if (c) U.shadow(R, u, v, 4.8, 2.2); }
    const g = U.gb, [x0, z0] = U.to(side < 0 ? R.u0 + 0.3 : R.u1 - 5.3, v - 1.3), [x1, z1] = U.to(side < 0 ? R.u0 + 5.3 : R.u1 - 0.3, v - 1.24); g.facing('plastic', [[x0, R.y0 + 0.005, z0], [x1, R.y0 + 0.005, z0], [x1, R.y0 + 0.005, z1], [x0, R.y0 + 0.005, z1]], [0, 1, 0], [0.95, 0.95, 0.92]); }
  stairDoor(U, R, r.f() < 0.5 ? 'left' : 'right', 'Stairs to the levels'); lightsGrid(U, R, 'tube', { w: 1.22 }, 4, 3);
  lettersOf(U, [{ text: 'PARKING · ALL LEVELS', fg: '#ffffff', bg: '#1d4f8a' }]); signBoard(U, R, 'back', (R.u0 + R.u1) / 2, 2.4, 3, 0.4, 0);
};

/* ------------------------------------------------------------------------------------------------ UPPER FLOORS
   An upper floor is one unit over the storey's whole inner outline; core: the uv rectangle of the lift and stair core (the
   same place as the lobby's lifts below). The plan family gives the layout; the floor number varies the dressing only. */
function coreBlock(U, R, core, ctx, o = {}) {
  // the core as a solid block in the room: its walls panelled, lift doors on the face towards the room's front
  const [u0, v0, u1, v1] = core; U.mark(R, u0, v0, u1, v1, 2);
  const g = U.gb, c = o.col || col('#d8d4c8'), y0 = R.y0, y1 = R.y1;
  const P = [[u1, v0], [u0, v0], [u0, v1], [u1, v1]].map(([u, v]) => U.to(u, v));
  for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 1) % 4], mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], cen = U.to((u0 + u1) / 2, (v0 + v1) / 2), out = [mid[0] - cen[0], 0, mid[1] - cen[1]];
    g.facing(o.key || 'paint', [[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], out, c); }
  const n = Math.max(1, ctx.lifts || 1), lw = 1.1, total = n * lw + (n - 1) * 0.6, s0 = (u0 + u1) / 2 - total / 2; o = o || {};
  for (let k = 0; k < n; k++) { const s = s0 + k * (lw + 0.6); const d = U.innerDoor([s, v0 - 0.01], [s + lw, v0 - 0.01], y0, y0 + 2.2, 'lift', null, { lift: true, label: 'Lift ' + (k + 1), opening: false }); d.inn = U.dir(0, -1); U.lifts.push(d); U.keep(R, s - 0.4, v0 - 1.8, s + lw + 0.4, v0);
    // the lift's surround, its floor indicator and its call buttons on the core's face
    const fr = (a0, a1, b0, b1) => { const [x0, z0] = U.to(a0, v0 - 0.06), [x1, z1] = U.to(a1, v0); g.box('plastic', Math.min(x0, x1), b0, Math.min(z0, z1), Math.max(x0, x1), b1, Math.max(z0, z1), o.trim || [0.42, 0.43, 0.46]); };
    fr(s - 0.12, s, y0, y0 + 2.32); fr(s + lw, s + lw + 0.12, y0, y0 + 2.32); fr(s - 0.12, s + lw + 0.12, y0 + 2.2, y0 + 2.32);
    const [ix, iz] = U.to(s + lw / 2, v0 - 0.07), m2 = new THREE.Matrix4().makeRotationY(U.yaw(0, -1)); m2.setPosition(ix, y0 + 2.42, iz); g.push(m2); g.box('metal', -0.3, 0, -0.01, 0.3, 0.14, 0.02, [0.2, 0.2, 0.2]); g.box('lamp', -0.25, 0.03, 0.02, 0.25, 0.11, 0.024, [1, 0.6, 0.2]); g.pop();
    const [bx, bz] = U.to(s + lw + 0.3, v0 - 0.02), m3 = new THREE.Matrix4().makeRotationY(U.yaw(0, -1)); m3.setPosition(bx, y0 + 1.0, bz); g.push(m3); g.box('metal', -0.06, 0, -0.01, 0.06, 0.24, 0.01, [0.75, 0.75, 0.76]); g.box('lamp', -0.02, 0.14, 0.01, 0.02, 0.18, 0.018, [1, 0.85, 0.4]); g.box('lamp', -0.02, 0.05, 0.01, 0.02, 0.09, 0.018, [0.9, 0.9, 0.9]); g.pop(); }
  { const [sx, sz] = U.to((u0 + u1) / 2, v0 - 0.02), m4 = new THREE.Matrix4().makeRotationY(U.yaw(0, -1)); m4.setPosition(sx, y0 + 2.75, sz); g.push(m4); g.box('metal', -0.9, 0, 0, 0.9, 0.24, 0.02, [0.15, 0.15, 0.16]); g.pop(); }
  const sd = U.innerDoor([u1 + 0.01, v1 - 1.4], [u1 + 0.01, v1 - 0.5], y0, y0 + 2.1, 'steel', null, { stair: true, label: 'Stairs' }); sd.inn = U.dir(1, 0); U.stairs.push(sd); U.keep(R, u1, v1 - 1.6, u1 + 1.4, v1 - 0.3);
  U.solids.push({ name: 'core', x: (P[0][0] + P[2][0]) / 2, z: (P[0][1] + P[2][1]) / 2, y: y0, yaw: U.yaw(0, 1), w: u1 - u0, d: v1 - v0, h: y1 - y0 });
}
GEN['office-floor'] = (U, ctx) => {
  const r = U.r, F = { ...finishes(ctx.era === 'deco' || ctx.era === 'prewar' ? ctx.era : 'modern', 'office', r), floor: r.pick(['carpet', 'carpetP1', 'carpet']), ceil: 'grid', cornice: null };
  const R = U.room(U.U0, U.V0, U.U1, U.V1, F); const core = ctx.core; coreBlock(U, R, core, ctx);
  // meeting rooms along the back wall where the floor is deep enough: split off a strip
  let main = R; if (R.v1 - core[3] > 7) { const [a, b] = U.split(R, 'v', R.v1 - 4.2, { ...F, floor: 'carpetP3' }, 'meeting', { s: (R.u0 + R.u1) / 2, w: 1.0, kind: 'glass', into: 'b' }); main = a;
    const t = U.place(b, 'table-sq', { w: Math.min(3.6, b.u1 - b.u0 - 2.4), d: 1.2, key: 'woodDk', c: PAL.walnut }, (b.u0 + b.u1) / 2, (b.v0 + b.v1) / 2 + 0.3, 0, 1);
    if (t) for (let k = 0; k < Math.floor(t.w / 0.8); k++) for (const s of [-1, 1]) { const u = t.u - t.w / 2 + 0.4 + k * 0.8; U.place(b, 'chair-office', { c: [0.2, 0.22, 0.26] }, u, t.v + s * 0.95, 0, -s, { check: false }); U.anchorUV(b, 'sit', u, t.v + s * 0.95, 0, -s, { at: 'meeting' }); }
    lightsGrid(U, b, 'panel', {}, 2.4, 2.4); art(U, b, 'left', 1.5, r, 1); }
  // workstations in rows of facing pairs, clear of the core and the windows
  const rowsV = []; for (let v = main.v0 + 1.6; v < main.v1 - 1.2; v += 3.2) rowsV.push(v);
  let nWs = 0; for (const v of rowsV) for (let u = main.u0 + 1.2; u < main.u1 - 1.0; u += 1.6) { if (nWs >= 48 || !U.free(main, u - 0.8, v - 1.3, u + 0.8, v + 1.3)) continue; nWs++;
    for (const s of [-1, 1]) { const d = U.place(main, 'desk', { w: 1.5, d: 0.72, key: 'plastic', c: col('#e8e6e0') }, u, v + s * 0.4, 0, s, { pad: 0 }); if (!d) continue; const [x, z] = U.to(u, v + s * 0.4); const m = new THREE.Matrix4().makeRotationY(U.yaw(0, s)); m.setPosition(x, main.y0 + 0.76, z); U.gb.stamp(proto('monitor'), m); U.place(main, 'chair-office', { c: r.pick([[0.15, 0.15, 0.16], [0.2, 0.25, 0.35], [0.35, 0.15, 0.12]]) }, u, v + s * 1.15, 0, -s, { check: false, markAnyway: true }); U.anchorUV(main, 'work', u, v + s * 1.15, 0, -s); }
    const [x, z] = U.to(u, v); U.gb.push(new THREE.Matrix4().makeTranslation(x, main.y0, z)); U.gb.box('fabric', -0.75, 0, -0.03, 0.75, 1.2, 0.03, [0.35, 0.38, 0.42]); U.gb.pop(); }
  // a kitchen corner by the core
  const kc = U.place(main, 'kitchen-run', { w: 2.4, fridge: true }, core[0] - 1.8, core[3] + 0.5, 0, 1); void kc;
  for (const p of [[main.u0 + 0.6, main.v0 + 0.6], [main.u1 - 0.6, main.v1 - 0.6]]) U.place(main, 'plant', { s: 1.5, seed: p[0] | 0 }, p[0], p[1], 0, 1);
  lightsGrid(U, main, 'panel', {}, 2.4, 2.4); main.ambDay = 0.1;
  lettersOf(U, [{ text: 'FLOOR ' + ctx.floor, fg: '#e8e8e8', bg: '#222222' }]);
};
// a home in a uv rectangle (inside the floor): studio, one-bed or family by size; the door from the corridor at (du, dv side)
export function furnishHome(U, rect, doorSide, ctx) {
  const r = U.r, [u0, v0, u1, v1] = rect, W = u1 - u0, D = v1 - v0, F = { ...finishes(ctx.era === 'deco' ? 'prewar' : ctx.era, 'home', r), floor: r.pick(['plank', 'parquet', 'plank']) };
  const kind = W * D < 40 ? 'studio' : W * D < 70 ? 'onebed' : 'family';
  const R = U.room(u0, v0, u1, v1, F, 'home');
  // the bathroom by the door, a bedroom (or two) at the window end
  const toward = doorSide < 0 ? 1 : -1;   // doorSide −1: door on v0 (rooms run +v to the windows)
  const winV = doorSide < 0 ? v1 : v0, doorV = doorSide < 0 ? v0 : v1;
  const bathD = 2.4, bathW = Math.min(2.4, W * 0.4);
  let main = R, bath = null, bed = null, bed2 = null;
  { const at = doorV + toward * bathD; const [a, b] = U.split(main, 'v', toward > 0 ? at : at, { ...F }, 'x', false); const near = toward > 0 ? a : b, far = toward > 0 ? b : a;
    const [ba, hall] = U.split(near, 'u', u0 + bathW, { ...F, floor: 'penny', wall: 'subway', wallCol: WHITE, cornice: null }, 'hall', { s: (near.v0 + near.v1) / 2, w: 0.8, into: 'a' });
    bath = ba; bath.kind = 'bath'; bath.fin = { ...F, floor: 'penny', wall: 'subway', wallCol: WHITE, cornice: null }; hall.kind = 'hall';
    // the hall opens to the main room through a wide opening
    U.innerDoor(U.toUV(...U.to(hall.u0 + 0.3, toward > 0 ? hall.v1 + 0.075 : hall.v0 - 0.075)), [hall.u1 - 0.3, toward > 0 ? hall.v1 + 0.075 : hall.v0 - 0.075], hall.y0, hall.y0 + 2.2, 'panel', far, { opening: true });
    main = far; }
  if (kind !== 'studio' && W > 5) { const at = u0 + W * (kind === 'family' ? 0.55 : 0.5); const [a, b] = U.split(main, 'u', at, { ...F, floor: 'carpet' }, 'bed', { s: (main.v0 + main.v1) / 2 + (r.f() - 0.5), w: 0.85, into: 'b' }); main = a; bed = b;
    if (kind === 'family' && bed.v1 - bed.v0 > 6) { const [c, d2] = U.split(bed, 'v', (bed.v0 + bed.v1) / 2, { ...F, floor: 'carpet' }, 'bed', { s: bed.u0 + 0.8, w: 0.85, into: 'b' }); bed = c; bed2 = d2; } }
  // bathroom
  if (bath) { if (!U.place(bath, 'tub-built', {}, bath.u0 + 0.4, (bath.v0 + bath.v1) / 2, 1, 0)) U.place(bath, 'tub-built', {}, (bath.u0 + bath.u1) / 2, doorSide < 0 ? bath.v0 + 0.4 : bath.v1 - 0.4, 0, doorSide < 0 ? 1 : -1); { const b = bath, spots = [[b.u0 + 1.2, b.v0 + 0.35, 0, 1], [b.u0 + 1.2, b.v1 - 0.35, 0, -1], [b.u0 + 1.9, b.v0 + 0.35, 0, 1], [b.u0 + 1.9, b.v1 - 0.35, 0, -1], [b.u1 - 0.35, b.v0 + 0.4, -1, 0], [b.u1 - 0.35, b.v1 - 0.4, -1, 0]];
    for (const name of ['wc', 'basin']) for (const [u, v, fu, fv] of spots) if (U.place(b, name, {}, u, v, fu, fv, { noZone: true })) break; } U.lamp(bath, 'can', {}, (bath.u0 + bath.u1) / 2, (bath.v0 + bath.v1) / 2); }
  // living: kitchen along the inner wall, a sofa and TV, a dining table
  const L = main, kv = (L.v0 + L.v1) / 2;
  U.place(L, 'kitchen-run', { w: Math.min(3.0, L.v1 - L.v0 - 1.2), fridge: true, c: col(r.pick(['#e8e4da', '#2f4a3a', '#d9e2e8', '#f2f0ea'])) }, L.u0 + 0.33, kv, 1, 0, { check: false, markAnyway: true });
  const t = U.place(L, 'table-sq', { w: 1.0, d: 0.8, key: 'woodDk', c: PAL.walnut }, L.u0 + 1.9, kv, 1, 0); if (t) for (const s of [-1, 1]) { U.place(L, 'chair-wood', { c: PAL.walnut, key: 'woodDk' }, t.u, t.v + s * 0.6, 0, -s, { check: false }); U.anchorUV(L, 'sit', t.u, t.v + s * 0.6, 0, -s); }
  const su = L.u1 - 0.55, sp = { w: 2.0, c: r.pick([[0.3, 0.32, 0.36], [0.5, 0.4, 0.3], [0.2, 0.3, 0.25], [0.45, 0.2, 0.18]]), pillows: [0.8, 0.6, 0.3] }; let sf = null;
  for (const [uu, vv, fu, fv] of [[su, kv, -1, 0], [su, kv + 1.2, -1, 0], [su, kv - 1.2, -1, 0], [(L.u0 + L.u1) / 2 + 0.6, doorSide < 0 ? L.v1 - 0.55 : L.v0 + 0.55, 0, doorSide < 0 ? -1 : 1]]) { sf = U.place(L, 'sofa', sp, uu, vv, fu, fv); if (sf) { U.anchorUV(L, 'sit', uu, vv, fu, fv); break; } }
  if (U.free(L, L.u1 - 0.6, kv - 0.8, L.u1, kv + 0.8)) U.place(L, 'tv-unit', { w: 1.4, on: r.f() < 0.4 }, L.u0 + 3.2 > L.u1 - 0.3 ? L.u1 - 0.25 : L.u1 - 0.25, kv, -1, 0);
  U.place(L, 'rug', { w: 2.0, d: 1.6, key: 'carpetP' + (r.f() * 4 | 0) }, su - 1.3, kv, 0, 1, { check: false, solid: false }); U.place(L, 'table-coffee', { w: 0.9 }, su - 1.2, kv, 1, 0);
  U.lamp(L, 'pendant-globe', { L: 0.5 }, L.u0 + 1.9, kv, { rose: true }); if (U.place(L, 'lamp-floor', {}, su, kv - 1.3, 0, 1)) { const [x, z] = U.to(su, kv - 1.3); L.lights.push({ p: [x, L.y0 + 1.5, z], c: [1, 0.8, 0.55], I: 1.6, kind: 'omni' }); }
  art(U, L, 'right', 1.6, r, 1); U.place(L, 'plant', { s: 1.1, seed: 4 }, L.u1 - 0.4, doorSide < 0 ? L.v1 - 0.4 : L.v0 + 0.4, 0, 1);
  if (kind === 'studio') { const b = U.place(L, 'bed', { w: 1.4 }, (L.u0 + L.u1) / 2 + 0.5, doorSide < 0 ? L.v1 - 1.15 : L.v0 + 1.15, 0, doorSide < 0 ? -1 : 1); if (b) U.anchorUV(L, 'sleep', b.u, b.v, 0, doorSide < 0 ? -1 : 1); }
  for (const B of [bed, bed2]) { if (!B) continue; const hp = { head: r.pick([[0.3, 0.35, 0.45], [0.5, 0.42, 0.3], [0.35, 0.2, 0.22]]) }, cu2 = (B.u0 + B.u1) / 2, cv2 = (B.v0 + B.v1) / 2; let bb = null;
    for (const [bw2, du, pad, fu] of [[B === bed ? 1.6 : 1.0, 0, 0.8, 1], [1.4, 0, 0.6, 1], [1.4, 0, 0.6, 0], [1.0, -0.4, 0.5, 1], [1.0, 0.4, 0.5, 1], [1.0, 0, 0.4, 0], [0.9, 0, 0.3, 1]]) { bb = U.place(B, 'bed', { w: bw2, ...hp }, cu2 + du, cv2, fu, fu ? 0 : 1, { pad }); if (bb) break; } if (bb) U.anchorUV(B, 'sleep', bb.u, bb.v, 1, 0);
    U.place(B, 'nightstand', {}, (B.u0 + B.u1) / 2 - 1.1, B.v0 + (B.v1 - B.v0) / 2 - 1.3, 1, 0); U.place(B, 'wardrobe', { w: 1.2 }, B.u1 - 0.35, B.v1 - 1.0, -1, 0); U.lamp(B, 'pendant-globe', { L: 0.4 }, (B.u0 + B.u1) / 2, (B.v0 + B.v1) / 2, { rose: true }); art(U, B, 'left', 1.6, r, 1); }
  return R;
}
GEN['apartment-floor'] = (U, ctx) => {
  // a corridor through the core's band; homes on both sides, each from the corridor to the windows
  const r = U.r, core = ctx.core, F = { ...finishes(ctx.era, 'corridor', r), floor: 'carpetP' + (r.f() * 4 | 0), wainscot: r.f() < 0.5 ? { key: 'painted', h: 1.0, col: col('#e8e2d4') } : null };
  const cw = 1.8, cv0 = Math.max(U.V0 + 4.5, core[1] - cw), cv1 = cv0 + cw;
  const C = U.room(U.U0, cv0, U.U1, cv1, F, 'corridor'); C.ambDay = 0.06;
  coreBlockOnCorridor(U, C, core, ctx);
  lightsGrid(U, C, 'can', {}, 3, 2);
  const homes = [], bands = [[U.V0, cv0, -1], [cv1, U.V1, 1]];
  for (const [b0, b1, side] of bands) { if (b1 - b0 < 4) continue; const w = U.U1 - U.U0, n = Math.max(1, Math.round(w / (b1 - b0 > 9 ? 9 : 7)));
    for (let k = 0; k < n; k++) { const u0 = U.U0 + k * w / n, u1 = U.U0 + (k + 1) * w / n; if (side > 0 && u1 > core[0] - 0.1 && u0 < core[2] + 0.1 && b1 - b0 < 7) continue;
      const rect = [u0 + (k > 0 ? 0.075 : 0), side < 0 ? b0 : b1 > b0 ? b0 + 0.075 : b0, u1 - (k < n - 1 ? 0.075 : 0), side < 0 ? b1 - 0.075 : b1];
      const du = (u0 + u1) / 2, dv = side < 0 ? cv0 : cv1;
      U.innerDoor([du - 0.45, dv], [du + 0.45, dv], C.y0, C.y0 + 2.15, 'panel', null, { label: 'Apartment ' + ctx.floor + String.fromCharCode(65 + homes.length), leafCol: col(r.pick(['#3a2a1e', '#2f3a30', '#5a1e1e'])) }).inn = U.dir(0, side);
      homes.push({ rect, side: side < 0 ? 1 : -1 }); } }
  for (const h of homes) furnishHome(U, h.rect, h.side === 1 ? 1 : -1, ctx);
  lettersOf(U, [{ text: 'FLOOR ' + ctx.floor, fg: '#e8d9a0', bg: '#1a1a1a' }]);
};
function coreBlockOnCorridor(U, C, core, ctx) {
  // the lifts open onto the corridor from its back side; the stair door beside them
  const n = Math.max(1, ctx.lifts || 0), lw = 1.1, total = n * lw + (n - 1) * 0.6, s0 = (core[0] + core[2]) / 2 - total / 2;
  if (ctx.lifts) for (let k = 0; k < n; k++) { const s = s0 + k * (lw + 0.6), d = U.innerDoor([s, C.v1 + 0.075], [s + lw, C.v1 + 0.075], C.y0, C.y0 + 2.2, 'lift', null, { lift: true, label: 'Lift ' + (k + 1) }); d.inn = U.dir(0, -1); U.lifts.push(d); }
  const su = ctx.lifts ? s0 + total + 0.8 : (core[0] + core[2]) / 2, sd = U.innerDoor([su, C.v1 + 0.075], [su + 0.9, C.v1 + 0.075], C.y0, C.y0 + 2.1, 'steel', null, { stair: true, label: 'Stairs' }); sd.inn = U.dir(0, -1); U.stairs.push(sd);
}
GEN['hotel-floor'] = (U, ctx) => {
  const r = U.r, core = ctx.core, F = { ...finishes(ctx.era === 'modern' ? 'deco' : ctx.era, 'corridor', r), floor: 'carpetP' + (r.f() * 4 | 0), wall: r.pick(['paper0', 'paper3', 'paper4']), wallCol: WHITE, wainscot: { key: 'painted', h: 0.95, col: col('#efe8d8') } };
  const cw = 1.8, cv0 = Math.max(U.V0 + 4.5, core[1] - cw), cv1 = cv0 + cw;
  const C = U.room(U.U0, cv0, U.U1, cv1, F, 'corridor'); C.ambDay = 0.05; coreBlockOnCorridor(U, C, core, ctx); sconcesCorr(U, C);
  let no = 1;
  for (const [b0, b1, side] of [[U.V0, cv0, -1], [cv1, U.V1, 1]]) { if (b1 - b0 < 4) continue; const w = U.U1 - U.U0, n = Math.max(1, Math.floor(w / 4.2));
    for (let k = 0; k < n; k++) { const u0 = U.U0 + k * w / n + (k > 0 ? 0.075 : 0), u1 = U.U0 + (k + 1) * w / n - (k < n - 1 ? 0.075 : 0); if (side > 0 && u1 > core[0] - 0.1 && u0 < core[2] + 0.1 && b1 - b0 < 7) continue;
      const v0 = side < 0 ? b0 : b0 + 0.075, v1 = side < 0 ? b1 - 0.075 : b1, dv = side < 0 ? cv0 : cv1, du = u0 + 0.8;
      U.innerDoor([du - 0.45, dv], [du + 0.45, dv], C.y0, C.y0 + 2.15, 'panel', null, { label: 'Room ' + ctx.floor + String(no++).padStart(2, '0'), leafCol: col('#3a2418') }).inn = U.dir(0, side);
      const G = U.room(u0, v0, u1, v1, { ...F, floor: 'carpet', wall: 'paint', wallCol: col(r.pick(['#efe6d4', '#e4e8e2', '#f0e4dc'])), wainscot: null }, 'guest');
      const toWin = side < 0 ? -1 : 1, bv = side < 0 ? (v0 + v1) / 2 - 0.5 : (v0 + v1) / 2 + 0.5;
      // a bathroom pod by the door
      const bD = 2.3, [ga, gb2] = U.split(G, 'v', side < 0 ? v1 - bD : v0 + bD, { ...F, floor: 'penny', wall: 'subway', wallCol: WHITE, wainscot: null, cornice: null }, 'bath', { s: u1 - 0.7, w: 0.8, into: side < 0 ? 'b' : 'a' });
      const room = side < 0 ? ga : gb2, bath = side < 0 ? gb2 : ga; bath.kind = 'bath'; bath.fin = { ...F, floor: 'penny', wall: 'subway', wallCol: WHITE, wainscot: null, cornice: null };
      U.place(bath, 'tub-built', {}, (bath.u0 + bath.u1) / 2 - 0.4, side < 0 ? bath.v1 - 0.4 : bath.v0 + 0.4, 0, -toWin, { check: false, markAnyway: true }); U.place(bath, 'wc', {}, bath.u1 - 0.35, (bath.v0 + bath.v1) / 2, -1, 0, { check: false }); U.place(bath, 'basin', {}, bath.u0 + 0.3, (bath.v0 + bath.v1) / 2, 1, 0, { check: false }); U.lamp(bath, 'can', {}, (bath.u0 + bath.u1) / 2, (bath.v0 + bath.v1) / 2);
      const b = U.place(room, 'bed', { w: 1.6, head: [0.35, 0.3, 0.4] }, room.u0 + 1.2, (room.v0 + room.v1) / 2, 1, 0); if (b) U.anchorUV(room, 'sleep', b.u, b.v, 1, 0);
      for (const dv of [-1.15, 1.15]) { U.place(room, 'nightstand', {}, room.u0 + 0.25, (room.v0 + room.v1) / 2 + dv, 1, 0, { check: false }); const [x, z] = U.to(room.u0 + 0.25, (room.v0 + room.v1) / 2 + dv); U.gb.stamp(proto('lamp-table', {}), new THREE.Matrix4().makeTranslation(x, room.y0 + 0.55, z)); room.lights.push({ p: [x, room.y0 + 1.0, z], c: [1, 0.8, 0.55], I: 1.2, kind: 'omni' }); }
      U.place(room, 'tv-unit', { w: 1.4 }, room.u1 - 0.25, (room.v0 + room.v1) / 2, -1, 0); U.place(room, 'chair-lounge', { c: [0.5, 0.42, 0.3] }, room.u1 - 1.0, side < 0 ? room.v0 + 0.8 : room.v1 - 0.8, -1, 0);
      U.lamp(room, 'can', {}, (room.u0 + room.u1) / 2, (room.v0 + room.v1) / 2); art(U, room, 'left', 1.6, r, 1); bv; } }
  lettersOf(U, [{ text: 'FLOOR ' + ctx.floor, fg: '#e9c46a', bg: '#141210' }]);
};
function sconcesCorr(U, C) { for (let u = C.u0 + 1.5; u < C.u1 - 1; u += 3.5) for (const which of ['front', 'back']) { const [uu, vv, fu, fv] = wallUV(C, which, u); U.lamp(C, 'sconce', {}, uu + fu * 0.02, vv + fv * 0.02, { y: C.y0 + 1.9, fu, fv, I: 1.0 }); } }
GEN['garage-floor'] = (U, ctx) => { GEN.garage(U, ctx); };
GEN['loft-floor'] = (U, ctx) => { GEN.loft(U, { ...ctx, biz: null }); };

export const TYPE_GEN = GEN;
void GB; void HEX; void r2;
