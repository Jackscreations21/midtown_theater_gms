/* WRONG WAY: the concert's ironmongery (assets/wrong-way/concert-gear.js) — the lighting truss, its fixings, the big amps, the
   pedalboards, the cables. Fills the loft's Build in the contract frame (+x the audience's left, +z upstage, y up). It flies in
   with the loft. No name on anything. What moves and what shines is concert.js. */
const Y = 2.8;                                                                          // the loft's deck
/* where the lights hang: [x…], the height of the clamp, z. The heads' pivot is `drop` from it (up for the floor row) */
export const RIG = {
  back: { x: [-6.65, -4.75, -2.85, -0.95, 0.95, 2.85, 4.75, 6.65], y: 6.95, z: 4.93, up: -1 },
  front: { x: [-6.9, -4.2, -1.5, 1.5, 4.2, 6.9], y: 7.18, z: 2.45, up: -1 },
  floor: { x: [-6.55, -5.75, -2.95, -2.15, 2.15, 2.95, 5.75, 6.55], y: Y + 0.42, z: 4.88, up: 1 },
  blind: { x: [-5.55, -2.85, 0, 2.85, 5.55], y: 6.88, z: 2.36 },
};
export const BANNERS = [-5.95, -4.55, -3.15, 3.15, 4.55, 5.95].map(x => { const k = (Math.abs(x) - 3.15) / 1.4; return { x, w: 1.12, y0: 4.28 + k * 0.17, y1: 6.5 - k * 0.15, z: 5.07 }; });
export const TUBES = [-6.68, -5.25, -3.85, -2.42, 2.42, 3.85, 5.25, 6.68].map(x => ({ x, y0: 4.2, y1: 6.6, z: 5.09 }));
export const RISER = { x: 1.5, z0: 3.12, z1: 5.1, h: 0.3 };

const ALU = 0x8b9097, BLK = 0x141518;
/* a box truss between two points along x or y: four chords, a zigzag on every face, end frames */
function truss(b, axis, a, c, u, v, s = 0.29) {
  const h = s / 2, P = (q, i, j) => axis === 'x' ? [q, u + i * h, v + j * h] : [u + i * h, q, v + j * h], n = Math.round((c - a) / 0.46), st = (c - a) / n;
  for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.bar('steel', ALU, P(a, i, j), P(c, i, j), 0.024, 6);
  for (let k = 0; k < n; k++) { const q0 = a + k * st, q1 = q0 + st, f = k % 2 ? 1 : -1;
    b.bar('steel', ALU, P(q0, f, -1), P(q1, -f, -1), 0.0125, 3); b.bar('steel', ALU, P(q0, -f, 1), P(q1, f, 1), 0.0125, 3); b.bar('steel', ALU, P(q0, -1, f), P(q1, -1, -f), 0.0125, 3); if (axis === 'y') b.bar('steel', ALU, P(q0, 1, -f), P(q1, 1, f), 0.0125, 3); }
  for (const q of [a, c]) for (const [i, j, k, l] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) b.bar('steel', ALU, P(q, i, j), P(q, k, l), 0.02, 5);
}
export function rig(b, k) {
  const { back: B, front: F, floor: L, blind: N } = RIG;
  // over the back: bolted to brackets on the wall's top rail. Over the front: on two towers standing on the deck's corners
  truss(b, 'x', -7.42, 7.42, B.y + 0.18, B.z); for (const x of [-6.9, -4.1, -1.4, 1.4, 4.1, 6.9]) { b.slab('steel', BLK, x - 0.04, x + 0.04, 6.9, 7.3, 5.2, 5.24, 0.004); b.slab('steel', BLK, x - 0.03, x + 0.03, B.y + 0.12, B.y + 0.18, B.z + 0.14, 5.22, 0.004); }
  truss(b, 'x', -7.7, 7.7, F.y + 0.18, F.z);
  for (const s of [-1, 1]) { truss(b, 'y', Y + 0.03, F.y + 0.33, s * 7.86, F.z - 0.02); b.slab('steel', BLK, s * 7.86 - 0.24, s * 7.86 + 0.24, Y, Y + 0.02, F.z - 0.26, F.z + 0.22, 0.004); b.slab('steel', ALU, s * 7.86 - 0.17, s * 7.86 + 0.17, F.y + 0.33, F.y + 0.345, F.z - 0.19, F.z + 0.15, 0.003); }
  // a base and a clamp for every moving head; the floor row stands on low cases
  const base = (x, y, z, up) => { b.box('gloss', BLK, 0.3, 0.1, 0.25, x, y - up * 0.05, z, 0, 0, 0, 0.02); b.box('steel', 0x2c2f34, 0.12, 0.04, 0.012, x, y - up * 0.05, z - 0.128, 0, 0, 0, 0.004); if (up < 0) for (const q of [-0.09, 0.09]) b.box('steel', ALU, 0.03, 0.1, 0.06, x + q, y + 0.13, z, 0, 0, 0, 0.006); };
  for (const x of B.x) base(x, B.y, B.z, -1); for (const x of F.x) base(x, F.y, F.z, -1);
  for (const x of L.x) { base(x, L.y, L.z, 1); b.box('paint', 0x24262a, 0.4, L.y - 0.1 - Y, 0.34, x, (Y + L.y - 0.1) / 2, L.z, 0, 0, 0, 0.012); for (const q of [-1, 1]) b.box('steel', ALU, 0.02, L.y - 0.1 - Y, 0.345, x + q * 0.195, (Y + L.y - 0.1) / 2, L.z, 0, 0, 0, 0.004); }
  // the blinders: four big lamps to a frame, turned to the house (their glass is concert.js's)
  for (const x of N.x) b.at(x, N.y, N.z, 0, () => { b.box('paint', 0x0e0f11, 0.52, 0.52, 0.12, 0, 0, 0.075, 0, 0, 0, 0.03); for (const i of [-1, 1]) for (const j of [-1, 1]) b.add('paint', 0x26282c, k.ring(0.105, 0.012, 4, 14), i * 0.125, j * 0.125, 0.012); for (const s of [-1, 1]) b.bar('steel', BLK, [s * 0.28, 0, 0.07], [s * 0.28, 0.34, 0.09], 0.012, 6); b.bar('steel', BLK, [-0.28, 0.34, 0.09], [0.28, 0.34, 0.09], 0.012, 6); }, 0.12);
  // looms along the trusses, a drop down each tower
  for (const [y, z] of [[B.y + 0.35, B.z - 0.1], [F.y + 0.35, F.z + 0.08]]) { const p = []; for (let i = 0; i <= 20; i++) p.push([-7.3 + i * 0.73, y + 0.012 * Math.sin(i * 2.3), z + 0.02 * Math.cos(i * 1.7)]); b.tube('gloss', 0x0c0c0e, p, 0.022, 24, 4); }
  for (const s of [-1, 1]) b.tube('gloss', 0x0c0c0e, [[s * 7.7, F.y + 0.36, F.z + 0.1], [s * 7.74, F.y, F.z + 0.16], [s * 7.75, 5, F.z + 0.17], [s * 7.74, Y + 0.3, F.z + 0.18], [s * 7.5, Y + 0.02, F.z + 0.5], [s * 7.3, Y + 0.02, 4.0]], 0.024, 24, 5);
  // the banners' cases and hangers, the tubes' channels
  for (const p of BANNERS) { const h = p.y1 - p.y0, y = (p.y0 + p.y1) / 2; b.box('gloss', 0x0b0c0e, p.w + 0.07, h + 0.07, 0.1, p.x, y, p.z + 0.055, 0, 0, 0, 0.012); for (const q of [-0.4, 0.4]) b.bar('steel', 0x3a3d42, [p.x + q, p.y1 + 0.03, p.z + 0.05], [p.x + q, B.y + 0.05, p.z - 0.05], 0.008, 5); }
  for (const p of TUBES) b.slab('gloss', 0x0b0c0e, p.x - 0.045, p.x + 0.045, p.y0 - 0.03, p.y1 + 0.03, p.z + 0.004, p.z + 0.05, 0.008);
}

/* the backline at concert size: two full stacks for the guitar, two eight-by-tens for the bass, side fills, boards of pedals */
export const LAMPS = { guitar: [3.5, Y + 1.735, 4.075], bass: [-4.03, Y + 1.6, 4.06], spare: [5.35, Y + 0.415, 4.05] };
export function stacks(b, k) {
  const CH = 0xaab0b6, TOLEX = 0x15151a, PIPE = 0xcfc8b4;
  const corners = (w, h, d) => { for (const s of [-1, 1]) for (const y of [0.035, h - 0.035]) b.box('steel', CH, 0.07, 0.07, 0.07, s * (w / 2 - 0.028), y, -d / 2 + 0.028, 0, 0, 0, 0.018); };
  const cab = (x, y, z, w, h, d, ry, rows, cols, cloth) => b.at(x, y, z, ry, () => {
    b.box('fabric', TOLEX, w, h, d, 0, h / 2, 0, 0, 0, 0, 0.022); const f = -d / 2;
    b.box('fabric', cloth, w - 0.08, h - 0.08, 0.02, 0, h / 2, f + 0.002, 0, 0, 0, 0.006);                                       // the cloth, a shade proud
    for (const s of [-1, 1]) { b.box('paint', PIPE, 0.01, h - 0.07, 0.014, s * (w / 2 - 0.038), h / 2, f - 0.006, 0, 0, 0, 0.003); b.box('paint', PIPE, w - 0.07, 0.01, 0.014, 0, h / 2 + s * (h / 2 - 0.038), f - 0.006, 0, 0, 0, 0.003); }
    const r = Math.min((w - 0.12) / cols, (h - 0.12) / rows) / 2 * 0.86; for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) b.add('fabric', cloth, k.lathe([[r, 0], [r * 0.93, 0.012], [r * 0.4, 0.004]], 12), ((i + 0.5) / cols - 0.5) * (w - 0.12), ((j + 0.5) / rows) * (h - 0.12) + 0.06, f - 0.008, 0, -Math.PI / 2);   // the speakers' rims pressing through it
    corners(w, h, d); for (const s of [-1, 1]) b.box('steel', 0x2a2c30, 0.012, 0.06, 0.18, s * (w / 2 + 0.002), h * 0.55, 0, 0, 0, 0, 0.004);
  });
  const head = (x, y, z, w, h, d, ry) => b.at(x, y, z, ry, () => { const f = -d / 2; b.box('fabric', TOLEX, w, h, d, 0, h / 2, 0, 0, 0, 0, 0.022); b.box('steel', 0x9c8448, w - 0.09, 0.085, 0.014, 0, h - 0.085, f - 0.003, 0, 0, 0, 0.004); b.decal('panel', w - 0.1, 0.08, 0, h - 0.085, f - 0.0115, Math.PI); b.box('fabric', 0x3b342a, w - 0.09, h - 0.19, 0.014, 0, (h - 0.13) / 2 + 0.015, f - 0.002, 0, 0, 0, 0.004);
    for (let i = 0; i < 7; i++) b.cyl('gloss', 0x0c0c0e, 0.013, 0.015, 0.02, -w / 2 + 0.17 + i * 0.066, h - 0.085, f - 0.02, 10, Math.PI / 2); corners(w, h, d); b.soft('gloss', 0x111113, 0.24, 0.03, 0.035, 0, h + 0.02, 0, 0, 0, 0, 0.014, 0.004); });
  // guitar: two full stacks, a little turned in; the small combo beside them on its case
  for (const [x, ry] of [[3.62, -0.1], [4.5, -0.2]]) { cab(x, Y, 4.32, 0.78, 0.74, 0.36, ry, 2, 2, 0x2a2723); cab(x, Y + 0.745, 4.32, 0.78, 0.74, 0.34, ry, 2, 2, 0x2a2723); head(x, Y + 1.49, 4.32, 0.76, 0.29, 0.26, ry); }
  b.at(5.42, Y, 4.2, -0.28, () => { b.box('fabric', 0x4a2c1c, 0.66, 0.5, 0.28, 0, 0.25, 0, 0, 0, 0, 0.022); b.box('fabric', 0x8a7a58, 0.58, 0.33, 0.016, 0, 0.2, -0.142, 0, 0, 0, 0.005); b.decal('panel', 0.58, 0.075, 0, 0.435, -0.146, Math.PI); corners(0.66, 0.5, 0.28); b.soft('gloss', 0x111113, 0.24, 0.03, 0.035, 0, 0.52, 0, 0, 0, 0, 0.014, 0.004); });
  // bass: two tall cabinets of eight, a head on each
  for (const [x, ry] of [[-3.85, 0.12], [-4.62, 0.22]]) { cab(x, Y, 4.32, 0.66, 1.3, 0.42, ry, 4, 2, 0x3a3b3e); head(x, Y + 1.31, 4.3, 0.64, 0.25, 0.32, ry); }
  // side fills: a pair of black boxes each end, turned in to the band
  for (const s of [-1, 1]) for (const [y, h] of [[0, 0.72], [0.725, 0.62]]) b.at(s * 7.2, Y + y, 3.35, s * 0.95, () => { b.box('paint', 0x1b1c1f, 0.62, h, 0.5, 0, h / 2, 0, 0, 0, 0, 0.02); b.box('steel', 0x24262a, 0.55, h - 0.07, 0.014, 0, h / 2, -0.252, 0, 0, 0, 0.006); b.decal('mesh', 0.52, h - 0.1, 0, h / 2, -0.2605, Math.PI, 0, 0, 'decal', 0x555555); });
  // a pedalboard at each front microphone: a raked frame, its boxes, their knobs and footswitches, the leads looped between
  const PC = [0xc23a28, 0x2f7f8c, 0xd8a228, 0x5a4a9a, 0x3f8f52, 0xc9c4b6, 0xd0682a];
  for (const [x, z, ry, seed] of [[3.12, 2.78, 0.16, 0], [-3.3, 2.78, -0.16, 3]]) b.at(x, Y + 0.05, z, ry, () => {
    for (const q of [-0.13, -0.045, 0.045, 0.13]) b.box('paint', 0x1a1b1e, 0.66, 0.016, 0.055, 0, 0, q, 0, 0, 0, 0.004); for (const s of [-1, 1]) b.box('paint', 0x1a1b1e, 0.018, 0.04, 0.33, s * 0.33, -0.008, 0, 0, 0, 0, 0.004);
    for (let i = 0; i < 5; i++) { const c = PC[(i + seed) % 7], px = -0.26 + i * 0.13, w = i === 2 ? 0.115 : 0.085; b.box('gloss', c, w, 0.042, 0.13, px, 0.03, 0.02 * ((i % 2) * 2 - 1), 0.03 * (i - 2), 0, 0, 0.01); for (const s of [-1, 1]) b.cyl('gloss', 0x101012, 0.011, 0.013, 0.016, px + s * w * 0.24, 0.058, 0.045 + 0.02 * ((i % 2) * 2 - 1), 10); b.cyl('steel', 0xc8ccd0, 0.012, 0.014, 0.018, px, 0.059, -0.035 + 0.02 * ((i % 2) * 2 - 1), 10); if (i) b.tube('gloss', 0x0d0d0f, [[px - 0.085, 0.04, 0.03], [px - 0.065, 0.075, 0.06], [px - 0.045, 0.04, 0.03]], 0.0045, 6, 4); }
  }, -0.2);
  // leads: taped runs across the deck, a loop of slack by every amp
  const cable = (pts, r = 0.007, c = 0x0d0d0f) => b.tube('gloss', c, pts.map(p => [p[0], Y + r, p[1]]), r, pts.length * 5, 3), tape = (x, z, ry) => b.box('paint', 0x3a3c40, 0.3, 0.002, 0.05, x, Y + 0.016, z, ry, 0, 0, 0.0008);
  cable([[3.4, 2.85], [3.8, 3.1], [3.3, 3.55], [3.75, 3.75], [3.6, 4.1]]); cable([[4.4, 4.05], [4.1, 3.7], [4.75, 3.5], [4.9, 3.95], [5.2, 4.0]]); cable([[-3.6, 2.85], [-3.95, 3.2], [-3.4, 3.6], [-3.95, 3.8], [-3.9, 4.05]], 0.007, 0x7a2018); cable([[-4.5, 4.0], [-4.9, 3.6], [-5.6, 3.8], [-6.2, 4.4], [-6.5, 4.6]]);
  cable([[7.0, 2.7], [5.6, 2.42], [4.2, 2.3], [2.4, 2.34], [0.4, 2.3], [-2.2, 2.36], [-4.4, 2.3], [-6.9, 2.7]], 0.011); for (const x of [6.2, 4.6, 3.0, 0.8, -1.2, -3.2, -5.4]) tape(x, 2.34, Math.PI / 2 + 0.1 * Math.sin(x * 5));
  cable([[2.3, 4.7], [1.8, 4.2], [1.75, 3.4], [2.1, 2.9], [2.35, 2.7]], 0.008); cable([[-2.4, 4.7], [-1.9, 4.1], [-1.75, 3.3], [-2.2, 2.9], [-2.55, 2.7]], 0.008);
}
