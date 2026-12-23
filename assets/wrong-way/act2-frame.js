/* WRONG WAY, ACT TWO: the frame, the loft, the wall between, the slider, the curtain (assets/wrong-way/act2-frame.js).
   Every function fills a Build in the contract frame (+x the audience's left, +z upstage, y up; the house is −z) or, where it
   says so, in the piece's own frame. */
export const D = { x: 8.2, z0: 2.05, z1: 5.3, deck: 2.8, under: 2.5, wallTop: 6.95, boxX0: -7.9, boxX1: -0.09, slider: [2.15, 2.26], sliderW: 3.96, track: 2.42,
  curtain: { z: 1.84, w: 16.9, h: 5.35, in: 2.6, out: 9.05 }, stair: { x0: 8.2, n: 14, rise: 0.2, go: 0.26, z0: 4.38, z1: 5.22 } };
const INK = 0x17181b, STEEL = 0x34383d, DARK = 0x222326, TIMBER = 0x9a7850;

/* the loft: flies in as one thing. Under it hang the slider's track and the two ceilings */
export function loft(b) {
  const { x: X, z0, z1, deck: Y, under: U } = D;
  // the deck: 18 mm ply on boards, painted black and walked on
  for (let i = 0; i < 6; i++) b.slab('wood', i % 2 ? 0x35312c : 0x2f2c28, -X, X, Y - 0.04, Y, z0 + 0.02 + i * 0.54, z0 + 0.02 + (i + 1) * 0.54 - 0.004, 0.003);
  // the front beam: a rolled I, its flanges; the back beam; the ends; the joists between (channels)
  const I = (z) => { b.slab('steel', STEEL, -X, X, U + 0.012, Y - 0.052, z - 0.007, z + 0.007, 0.002); b.slab('steel', STEEL, -X, X, U, U + 0.014, z - 0.07, z + 0.07, 0.003); b.slab('steel', STEEL, -X, X, Y - 0.054, Y - 0.04, z - 0.07, z + 0.07, 0.003); };
  I(z0 + 0.09); I(z1 - 0.09);
  for (const s of [-1, 1]) b.slab('steel', STEEL, s * (X - 0.02), s * (X - 0.1), U, Y - 0.04, z0 + 0.02, z1 - 0.02, 0.004);
  for (let i = 1; i < 12; i++) { const x = -X + i * (2 * X / 12); b.slab('steel', STEEL, x - 0.005, x + 0.005, U + 0.06, Y - 0.045, z0 + 0.1, z1 - 0.1, 0.002); b.slab('steel', STEEL, x - 0.005, x + 0.055, U + 0.06, U + 0.07, z0 + 0.1, z1 - 0.1, 0.002); b.slab('steel', STEEL, x - 0.05, x + 0.05, U + 0.03, Y - 0.05, z0 + 0.075, z0 + 0.083, 0.002); }
  // the face the house sees: a painted timber fascia between two steel angles, bolted; the curtain's trough along it
  b.slab('wood', INK, -X, X, U - 0.02, Y - 0.01, z0 - 0.025, z0 + 0.012, 0.004);
  b.slab('steel', DARK, -X, X, Y - 0.016, Y + 0.004, z0 - 0.035, z0 + 0.05, 0.003); b.slab('steel', DARK, -X, X, U - 0.028, U - 0.016, z0 - 0.035, z0 + 0.03, 0.003);
  for (let i = 0; i <= 20; i++) { const x = -X + 0.12 + i * (2 * X - 0.24) / 20; for (const y of [U + 0.035, Y - 0.06]) b.cyl('steel', 0x4a4e54, 0.012, 0.012, 0.012, x, y, z0 - 0.03, 6, Math.PI / 2); }
  b.slab('steel', DARK, -X, X, U + 0.03, U + 0.042, z0 - 0.15, z0 - 0.03, 0.002); b.slab('steel', DARK, -X, X, U + 0.03, U + 0.085, z0 - 0.156, z0 - 0.148, 0.002);
  // the edge: a kick board, its line of white tape for the band
  b.slab('wood', INK, -X, X, Y, Y + 0.09, z0 + 0.01, z0 + 0.03, 0.003); b.slab('paint', 0xb9b6a8, -X + 0.1, X - 0.1, Y + 0.0005, Y + 0.002, z0 + 0.09, z0 + 0.12, 0.0005);
  // rails: 1.1 m, mid rail and toe board, at the back and both ends; a gate's gap at the head of each stair
  const rail = (a, c, posts) => { for (const h of [1.1, 0.56]) b.bar('steel', DARK, [a[0], Y + h, a[1]], [c[0], Y + h, c[1]], 0.021, 8);
    for (let i = 0; i <= posts; i++) { const x = a[0] + (c[0] - a[0]) * i / posts, z = a[1] + (c[1] - a[1]) * i / posts; b.bar('steel', DARK, [x, Y, z], [x, Y + 1.1, z], 0.021, 8); b.cyl('steel', DARK, 0.05, 0.05, 0.01, x, Y + 0.006, z, 10); b.add('steel', DARK, KIT.ball(0.026, 8, 6), x, Y + 1.1, z); } };
  rail([-X + 0.25, z1 - 0.13], [X - 0.25, z1 - 0.13], 9);
  for (const s of [-1, 1]) { rail([s * (X - 0.05), z0 + 0.12], [s * (X - 0.05), 4.32], 2); b.slab('wood', INK, s * (X - 0.03), s * (X - 0.06), Y, Y + 0.12, z0 + 0.1, 4.32, 0.003); }
  // the back wall's frame, seen from backstage: studs, rails, raking braces to the deck
  for (let i = 0; i <= 12; i++) { const x = -7.95 + i * 1.325; b.slab('wood', TIMBER, x - 0.022, x + 0.022, Y, D.wallTop, z1 - 0.01, z1 + 0.06, 0.003); }
  for (const y of [Y + 0.04, 4.2, 5.6, D.wallTop - 0.04]) b.slab('wood', TIMBER, -8, 8, y - 0.03, y + 0.03, z1 - 0.012, z1 + 0.05, 0.003);
  // the ceilings: over the room, painted board with a stain where the upstairs bath once ran over; over the box, black
  b.slab('plaster', 0xcdc6b4, 0.1, 7.95, U - 0.045, U - 0.03, z0 + 0.12, z1 - 0.16, 0.002); b.decal('damp', 1.5, 1.1, 5.2, U - 0.047, 3.9, 0.4, Math.PI / 2);
  b.slab('velour', 0x0b0b0c, -7.95, -0.1, U - 0.045, U - 0.03, 2.4, z1 - 0.16, 0.002);
  // the slider's track: a channel under the fascia, run out on a bracket past the end of the frame to where the leaves park
  b.slab('steel', 0x5a5f66, -12.35, -0.1, D.track + 0.03, D.track + 0.05, 2.1, 2.31, 0.003);
  for (const z of [2.1, 2.205, 2.31]) b.slab('steel', 0x5a5f66, -12.35, -0.1, D.track - 0.03, D.track + 0.03, z - 0.004, z + 0.004, 0.002);
  for (let i = 0; i < 8; i++) b.slab('steel', STEEL, -8.1 - i * 0.56 - 0.02, -8.1 - i * 0.56 + 0.02, D.track + 0.05, U + 0.1, 2.12, 2.16, 0.003);
  b.slab('steel', STEEL, -12.35, -8.1, U + 0.06, U + 0.12, 2.1, 2.18, 0.004); b.slab('steel', STEEL, -12.35, -12.27, 0, U + 0.1, 2.1, 2.18, 0.005); b.slab('steel', STEEL, -12.45, -12.17, 0, 0.012, 1.98, 2.3, 0.003);
  // its legs: four posts at the ends, one behind the room, two either side of the box's way in, one hidden in the dividing wall; plates, knees
  for (const [x, z] of [[-8.1, 2.5], [8.1, 2.5], [-8.1, 5.2], [8.1, 5.2], [-6.78, 5.24], [-1.22, 5.24], [4, 5.24]]) { b.slab('steel', STEEL, x - 0.05, x + 0.05, 0.012, U, z - 0.05, z + 0.05, 0.007); b.slab('steel', 0x5a5f66, x - 0.13, x + 0.13, 0, 0.013, z - 0.13, z + 0.13, 0.003); for (const q of [-1, 1]) b.cyl('steel', 0x8a8f96, 0.013, 0.013, 0.03, x + q * 0.09, 0.02, z + q * 0.09, 6); }
  for (const s of [-1, 1]) { b.bar('steel', STEEL, [s * 8.1, 1.95, 2.52], [s * 8.1, U + 0.02, 3.1], 0.022, 6); b.bar('steel', STEEL, [s * 8.1, 1.95, 5.18], [s * 8.1, U + 0.02, 4.7], 0.022, 6); b.bar('steel', STEEL, [s * 8.06, 1.95, 5.2], [s * 7.5, U + 0.02, 5.2], 0.022, 6); }
  for (const q of [-1, 1]) b.bar('steel', STEEL, [4 + q * 0.55, U + 0.02, 5.24], [4, 1.95, 5.24], 0.02, 6);                       // (the box's two stand behind its parted tabs: the way in between them is clear)
}
let KIT = null; export const useKit = k => (KIT = k);

/* the band's fixed things: the riser and its shells, amps, stands, wedges, cables. No name on anything */
export function backline(b, k) {
  const Y = D.deck, TAU = Math.PI * 2, SH = 0x7c1f1a, CH = 0x9ea3a8;
  // a rug under each of the two at the front, spike tape, the riser
  b.decal('rug', 2.0, 1.35, -2.6, Y + 0.004, 3.05, 0, -Math.PI / 2); b.decal('rug', 2.0, 1.35, 2.4, Y + 0.005, 3.05, 0.1, -Math.PI / 2);
  b.slab('carpet', 0x2e2b2b, -1.25, 1.25, Y + 0.27, Y + 0.3, 3.3, 5.1, 0.01); b.slab('wood', 0x1d1c1c, -1.22, 1.22, Y, Y + 0.27, 3.33, 5.08, 0.01); b.slab('steel', CH, -1.25, 1.25, Y + 0.262, Y + 0.292, 3.292, 3.31, 0.004);
  b.at(0, Y + 0.3, 4.12, 0, () => {
    const shell = (x, y, z, r, h, rx, ry, col, lugs, front) => b.at(x, y, z, ry, () => {
      b.cyl('gloss', col, r, r, h, 0, 0, 0, 26); for (const s of [-1, 1]) { b.add('steel', CH, k.ring(r + 0.004, 0.009, 6, 26), 0, s * (h / 2 - 0.004), 0, 0, Math.PI / 2); }
      for (let i = 0; i < lugs; i++) { const a = i / lugs * TAU; b.box('steel', CH, 0.022, h * 0.5, 0.018, Math.sin(a) * (r + 0.01), 0, Math.cos(a) * (r + 0.01), a); }
      b.decal('head', r * 1.96, r * 1.96, 0, h / 2 + 0.003, 0, 0, -Math.PI / 2); if (front) b.decal('head', r * 1.96, r * 1.96, 0, -h / 2 - 0.003, 0, 0, Math.PI / 2);
    }, rx);
    shell(0, 0.29, -0.1, 0.28, 0.42, Math.PI / 2, 0, SH, 8, true);                                      // the kick, its plain head to the house
    for (const s of [-1, 1]) b.bar('steel', CH, [s * 0.24, 0.16, -0.2], [s * 0.42, 0.01, -0.34], 0.009);
    shell(-0.2, 0.68, -0.06, 0.155, 0.2, 0.32, 0.12, SH, 6); shell(0.2, 0.68, -0.06, 0.168, 0.22, 0.32, -0.12, SH, 6); b.bar('steel', CH, [0, 0.55, -0.06], [0, 0.72, -0.06], 0.014); b.bar('steel', CH, [-0.12, 0.68, -0.06], [0.12, 0.68, -0.06], 0.01);
    shell(-0.56, 0.38, 0.34, 0.2, 0.38, 0.06, 0, SH, 8); for (const a of [0.4, 2.5, 4.6]) b.bar('steel', CH, [-0.56 + Math.sin(a) * 0.215, 0.44, 0.34 + Math.cos(a) * 0.215], [-0.56 + Math.sin(a) * 0.23, 0, 0.34 + Math.cos(a) * 0.23], 0.008);
    shell(0.44, 0.58, 0.34, 0.178, 0.14, 0.1, 0, 0xb8bcc0, 8); for (const a of [0.2, 2.3, 4.4]) b.bar('steel', CH, [0.44, 0.3, 0.34], [0.44 + Math.sin(a) * 0.24, 0.01, 0.34 + Math.cos(a) * 0.24], 0.009); b.bar('steel', CH, [0.44, 0.22, 0.34], [0.44, 0.52, 0.34], 0.013);
    const cym = (x, y, z, r, rx, rz) => { b.add('steel', 0xc89a3c, k.lathe([[0.004, 0.022], [0.03, 0.02], [0.045, 0.006], [r * 0.7, -0.004], [r, -0.014], [r * 0.7, -0.008], [0.04, 0]], 28), x, y, z, 0, rx, rz); b.bar('steel', CH, [x, y + 0.03, z], [x, 0.5, z + 0.05], 0.009); b.bar('steel', CH, [x, 0.55, z + 0.05], [x, 0.25, z + 0.05], 0.014); for (const a of [0.3, 2.4, 4.5]) b.bar('steel', CH, [x, 0.3, z + 0.05], [x + Math.sin(a) * 0.28, 0.01, z + 0.05 + Math.cos(a) * 0.28], 0.009); };
    cym(-0.62, 1.02, -0.06, 0.25, -0.3, 0.1); cym(0.55, 1.08, -0.1, 0.21, -0.3, -0.12); cym(0.8, 0.86, 0.34, 0.178, 0, 0.02); b.add('steel', 0xb98c34, k.lathe([[0.004, -0.02], [0.04, -0.014], [0.178, 0.004], [0.04, -0.008]], 28), 0.8, 0.84, 0.34);
    b.soft('fabric', 0x17171a, 0.34, 0.1, 0.32, 0, 0.45, 0.6, 0, 0, 0, 0.05, 0.015); b.bar('steel', CH, [0, 0.42, 0.6], [0, 0.16, 0.6], 0.018); for (const a of [0, 2.1, 4.2]) b.bar('steel', CH, [0, 0.24, 0.6], [Math.sin(a) * 0.23, 0.01, 0.6 + Math.cos(a) * 0.23], 0.01);
  });
  // the amps: a guitar combo on a case, a bass stack; tolex, piping, grille cloth, corners, a strap; the panel's little lamp is a practical
  const amp = (x, y, z, w, h, d, ry, col) => b.at(x, y, z, ry, () => { b.box('fabric', col, w, h, d, 0, h / 2, 0, 0, 0, 0, 0.018); b.box('fabric', 0x3a332a, w - 0.07, h - 0.17, 0.012, 0, h / 2 - 0.045, -d / 2 - 0.002, 0, 0, 0, 0.003); b.decal('grille', w - 0.1, h - 0.2, 0, h / 2 - 0.045, -d / 2 - 0.0095, Math.PI); b.decal('panel', w - 0.08, 0.075, 0, h - 0.065, -d / 2 - 0.004, Math.PI);
    for (const s of [-1, 1]) for (const q of [0.02, h - 0.02]) b.add('steel', CH, k.ball(0.026, 8, 6), s * (w / 2 - 0.012), q, -d / 2 + 0.012); b.soft('gloss', 0x111113, 0.22, 0.03, 0.035, 0, h + 0.02, 0, 0, 0, 0, 0.014, 0.004); });
  b.box('plaster', 0x3c4044, 0.82, 0.4, 0.5, 4.3, Y + 0.2, 4.3, -0.12, 0, 0, 0.012); for (const s of [-1, 1]) b.box('steel', CH, 0.03, 0.4, 0.51, 4.3 + s * 0.4, Y + 0.2, 4.3 - s * 0.05, -0.12);
  amp(4.3, Y + 0.4, 4.3, 0.7, 0.55, 0.28, -0.12, 0x2b2622); amp(-4.3, Y, 4.35, 0.74, 0.98, 0.42, 0.12, 0x1c1c1e); amp(-4.3, Y + 0.99, 4.35, 0.62, 0.24, 0.32, 0.12, 0x1c1c1e); amp(5.6, Y, 4.45, 0.62, 0.48, 0.26, -0.2, 0x4a3524);
  // mic stands, wedges, what is on the floor
  const mic = (x, z, ry) => b.at(x, Y, z, ry, () => { b.cyl('steel', 0x1d1e20, 0.13, 0.14, 0.022, 0, 0.012, 0, 20); b.bar('steel', 0x1d1e20, [0, 0.02, 0], [0, 1.42, 0], 0.011); b.bar('steel', 0x1d1e20, [0, 1.4, -0.03], [0, 1.52, 0.14], 0.009); b.bar('gloss', 0x151517, [0, 1.515, 0.13], [0, 1.555, 0.27], 0.014); b.add('steel', 0x8f949a, k.ball(0.027, 10, 8), 0, 1.562, 0.29); b.tube('gloss', 0x0e0e10, [[0, 1.5, 0.12], [0.03, 1.2, 0.02], [0.02, 0.5, 0.02], [0.1, 0.012, 0.1], [0.6, 0.01, 0.4]], 0.004, 20, 4); });
  mic(2.4, 2.62, 0); mic(-2.6, 2.62, 0);
  const wedge = (x, z, ry) => b.at(x, Y, z, ry, () => { b.add('paint', 0x202124, k.extrude([[-0.2, 0], [0.2, 0], [0.2, 0.12], [-0.05, 0.36], [-0.2, 0.36]], 0.5, 0.006), 0, 0, 0, -Math.PI / 2); b.decal('grille', 0.44, 0.3, 0, 0.245, 0.083, 0, -0.72, 0, 'decal', 0x777777); });
  wedge(1.7, 2.5, -0.35); wedge(3.2, 2.5, 0.3); wedge(-3.3, 2.5, 0.25); wedge(-1.75, 2.5, -0.25);
  const cab = (pts, r = 0.006) => b.tube('gloss', 0x0d0d0f, pts.map(p => [p[0], Y + r, p[1]]), r, pts.length * 7, 4);
  cab([[4.1, 4.1], [3.6, 3.7], [3.9, 3.3], [3.1, 3.1], [2.75, 3.2]]); cab([[-4.1, 4.1], [-3.6, 3.9], [-3.9, 3.4], [-3.2, 3.2]]); cab([[2.5, 2.6], [1.2, 2.4], [0.2, 2.9], [-0.6, 3.2], [-1.6, 4.4], [-2.4, 5.0]]); cab([[-2.5, 2.6], [-1.3, 2.7], [-1.5, 3.7], [-1.7, 5.0]], 0.008);
  for (const [x, z] of [[2.95, 3.0], [3.2, 3.06], [-3.1, 2.95]]) { b.box('steel', [0x9a6a1e, 0x2c5a4a, 0x7a2a2a][Math.round(Math.abs(x * 7)) % 3], 0.1, 0.045, 0.16, x, Y + 0.024, z, 0.1, 0, 0, 0.01); b.cyl('steel', CH, 0.014, 0.014, 0.02, x, Y + 0.055, z - 0.045, 8); }
  b.box('gloss', 0x2a2c30, 0.34, 0.12, 0.2, -1.75, Y + 0.06, 4.75, 0.2);                                                     // the stage box
  for (const [x, z] of [[1.45, 3.5], [-1.5, 3.4]]) { b.cyl('glass', 0xbfd8e0, 0.03, 0.03, 0.2, x, Y + 0.1, z, 10); b.cyl('gloss', 0xe8e8e8, 0.015, 0.015, 0.02, x, Y + 0.21, z, 8); }
}

/* a stair off one end (s = 1 the audience's left, −1 its right): strings, open treads, two rails; on castors, pinned to the deck */
export function stair(b, s) {
  const { x0, n, rise, go, z0, z1 } = D.stair, X = i => s * (x0 + i * go);
  for (let i = 1; i < n; i++) { const y = D.deck - i * rise, x = X(i - 0.5); b.slab('wood', 0x3a352f, x - 0.14, x + 0.14, y - 0.035, y, z0 + 0.05, z1 - 0.05, 0.006); b.slab('paint', 0xc8b23c, x + s * 0.112, x + s * 0.138, y, y + 0.0015, z0 + 0.06, z1 - 0.06, 0.0005); }
  const len = Math.hypot((n - 0.5) * go, D.deck - 0.02), a = Math.atan2(D.deck - 0.02, (n - 0.5) * go), mx = X((n - 0.5) / 2), my = (D.deck - 0.02) / 2 - 0.05;
  for (const z of [z0 + 0.025, z1 - 0.025]) {
    b.box('steel', 0x34383d, len, 0.2, 0.012, mx, my, z, 0, 0, -s * a, 0.003);
    for (const h of [0.5, 0.95]) b.bar('steel', 0x222326, [X(0.2), D.deck + h, z], [X(n - 0.6), h + 0.02, z], 0.02);
    for (const i of [0.4, 4.6, 8.9, n - 0.9]) b.bar('steel', 0x222326, [X(i), D.deck - i * rise - 0.02, z], [X(i), D.deck - i * rise + 0.97, z], 0.02);
  }
  for (const i of [4.5, 9]) for (const z of [z0 + 0.03, z1 - 0.03]) b.bar('steel', 0x34383d, [X(i), 0.06, z], [X(i), D.deck - i * rise - 0.1, z], 0.025);
  for (const i of [4.5, 9]) { b.bar('steel', 0x34383d, [X(i), 0.12, z0 + 0.03], [X(i), 0.12, z1 - 0.03], 0.02); for (const z of [z0 + 0.03, z1 - 0.03]) b.cyl('gloss', 0x1a1a1c, 0.05, 0.05, 0.03, X(i), 0.05, z, 12, Math.PI / 2); }
}
/* a tormentor: a black velour flat each side, from the frame's end to the house's legs; the parked slider and the stairs are behind it */
export function tormentor(b, s) {
  const x0 = s * 7.99, x1 = s * 9.75, H = 7.6;
  b.slab('velour', 0x0c0c0e, x0, x1, 0.02, H, 1.94, 1.965, 0.004); for (const x of [x0 + s * 0.04, (x0 + x1) / 2, x1 - s * 0.04]) b.slab('wood', TIMBER, x - 0.035, x + 0.035, 0.02, H, 1.966, 1.99, 0.002); for (const y of [0.06, 1.9, 3.8, 5.7, H - 0.04]) b.slab('wood', TIMBER, x0, x1, y - 0.035, y + 0.035, 1.966, 1.99, 0.002);
  b.bar('wood', TIMBER, [s * 9.5, 2.6, 1.99], [s * 9.5, 0.05, 3.3], 0.025); b.bar('wood', TIMBER, [s * 9.5, 0.05, 1.99], [s * 9.5, 0.05, 3.3], 0.025); b.box('steel', 0x2a2c30, 0.3, 0.12, 0.24, s * 9.5, 0.12, 3.2);
}

export const ROOM = { wall: 0x9fa78c, dado: 0xcfc7b0, trim: 0xd6cfba, slider: 0x99948a, skirt: 0x7d786e };
/* a stretch of the room's wall in its own frame: x 0…w along it, its face toward −z at z 0; holes [[x0, x1, y0, y1]…] */
export function roomWall(b, w, h, holes = [], t = 0.05, crown = true) {
  const cut = [0, w, ...holes.flatMap(q => [q[0], q[1]])].sort((a, c) => a - c);
  const seg = (x0, x1, y0, y1) => {                                                      // painted plaster over the dado, beadboard under it
    if (x1 - x0 < 0.004 || y1 - y0 < 0.004) return; const dy = 0.86;
    if (y1 > dy) b.slab('plaster', ROOM.wall, x0, x1, Math.max(dy, y0), y1, 0, t, 0.001); if (y0 < dy) b.slab('paint', ROOM.dado, x0, x1, y0, Math.min(dy, y1), 0, t, 0.001);
    if (y0 < 0.1 && y1 > dy) { for (let x = Math.ceil((x0 + 0.02) / 0.095) * 0.095; x < x1 - 0.02; x += 0.095) b.slab('paint', 0x9d967f, x - 0.004, x + 0.004, 0.13, dy - 0.02, -0.0025, 0.001, 0.0005); b.slab('paint', ROOM.trim, x0, x1, 0, 0.13, -0.018, 0, 0.0012); b.slab('paint', ROOM.trim, x0, x1, dy - 0.02, dy + 0.035, -0.024, 0, 0.0015); }
  };
  for (let i = 0; i + 1 < cut.length; i++) { const x0 = cut[i], x1 = cut[i + 1], m = (x0 + x1) / 2, o = holes.find(q => m > q[0] && m < q[1]); if (!o) seg(x0, x1, 0, h); else { seg(x0, x1, 0, o[2]); seg(x0, x1, o[3], h); } }
  if (crown) b.slab('paint', ROOM.trim, 0, w, h - 0.07, h, -0.02, 0, 0.008);
  for (let x = 0.03; x <= w; x += (w - 0.06) / Math.max(1, Math.round(w / 1.2))) if (!holes.some(q => x > q[0] - 0.03 && x < q[1] + 0.03)) b.slab('wood', TIMBER, x - 0.02, x + 0.02, 0, h, t, t + 0.045, 0.002);
}
/* the wall between: a steel frame, the room's finish on one side, black on the other, the doorway nobody has seen */
export const DOOR = { z0: 2.3, z1: 3.2, h: 2.05 };
export function dividing(b) {
  const z0 = 2.1, z1 = 5.1, w = z1 - z0;
  b.at(0.075, 0, z0, -Math.PI / 2, () => {                                                // the room's face looks toward +x
    roomWall(b, w, 2.5, [[DOOR.z0 - z0, DOOR.z1 - z0, 0, DOOR.h]], 0.03);
  });
  const f = (a, c, y0, y1) => b.slab('velour', 0x0d0d0f, -0.08, -0.055, y0, y1, a, c, 0.002); f(z0, DOOR.z0, 0, 2.5); f(DOOR.z1, z1, 0, 2.5); f(DOOR.z0, DOOR.z1, DOOR.h, 2.5);
  for (const z of [2.12, 2.28, 3.22, 4.15, 5.08]) b.slab('steel', 0x4a4f56, -0.05, 0.03, 0, 2.5, z - 0.015, z + 0.015, 0.004);
  // the end the house sees: a planed timber edge with the steel's bolts through it, painted both ways and meeting in the middle
  b.slab('wood', 0x8f8a78, 0.0, 0.082, 0, 2.5, z0 - 0.02, z0 + 0.012, 0.005); b.slab('wood', 0x1a1a1c, -0.082, 0.0, 0, 2.5, z0 - 0.02, z0 + 0.012, 0.005); for (const y of [0.2, 0.9, 1.6, 2.3]) b.cyl('steel', 0x9aa0a6, 0.011, 0.011, 0.01, 0, y, z0 - 0.024, 6, Math.PI / 2);
  for (const z of [z0 + 0.4, 4.6]) for (const s of [-1, 1]) b.slab('steel', 0x4a4f56, s * 0.08, s * 0.2, 0, 0.012, z - 0.05, z + 0.05, 0.003);
  // the light switch, the calendar, what hangs there
  b.box('gloss', 0xe4decc, 0.012, 0.115, 0.072, 0.083, 1.22, 3.5, 0, 0, 0, 0.004); b.box('gloss', 0xf2eede, 0.014, 0.03, 0.012, 0.092, 1.226, 3.5, 0, 0, 0.3, 0.003);
  b.decal('calendar', 0.3, 0.44, 0.079, 1.5, 3.95, Math.PI / 2); b.cyl('steel', 0x9aa0a6, 0.004, 0.004, 0.02, 0.085, 1.735, 3.95, 6, 0, Math.PI / 2);
  b.decal('scuff', 0.7, 0.28, 0.0945, 0.3, 4.4, Math.PI / 2);
}
export function secretDoor(b) {                                                          // its own frame: the pivot at the origin (the upstage edge), the leaf toward −z
  const w = DOOR.z1 - DOOR.z0 - 0.008, h = DOOR.h - 0.006;
  b.at(0.075, 0, -w, -Math.PI / 2, () => roomWall(b, w, h, [], 0.03, false)); b.slab('velour', 0x0d0d0f, -0.08, -0.055, 0.005, h, -w, 0, 0.002); b.slab('wood', 0x6d5a40, -0.055, 0.045, 0.005, h, -w, -w + 0.03, 0.003); b.slab('wood', 0x6d5a40, -0.055, 0.045, 0.005, h, -0.03, 0, 0.003);
}
export function sliderLeaf(b, w, first) {                                                // its own frame: x 0…w, its face toward the house at z −0.03
  b.slab('plaster', ROOM.slider, 0, w, 0.03, 2.38, -0.028, 0.0, 0.004); b.slab('paint', ROOM.skirt, 0, w, 0.025, 0.15, -0.046, -0.02, 0.008); b.slab('paint', 0xa39e93, 0, w, 2.3, 2.38, -0.04, -0.02, 0.008);
  b.decal('scuff', 1.1, 0.36, w * 0.3, 0.42, -0.0295, Math.PI); b.decal('scuff', 0.9, 0.3, w * 0.72, 0.9, -0.0295, Math.PI); b.decal('drips', 1.6, 0.9, w * 0.5, 1.84, -0.0295, Math.PI, 0, 0, 'decal', 0x555555);
  if (first) b.slab('paint', 0x8c877d, 0, 0.07, 0.03, 2.38, -0.042, -0.02, 0.006); else b.slab('paint', 0x8c877d, w - 0.07, w, 0.03, 2.38, -0.042, -0.02, 0.006);
  for (let i = 0; i <= 4; i++) b.slab('wood', TIMBER, i * (w - 0.04) / 4, i * (w - 0.04) / 4 + 0.04, 0.03, 2.38, 0, 0.04, 0.003); for (const y of [0.06, 1.2, 2.34]) b.slab('wood', TIMBER, 0, w, y - 0.025, y + 0.025, 0, 0.038, 0.003);
  for (const x of [0.3, w - 0.3]) { b.slab('steel', 0x6a6f76, x - 0.04, x + 0.04, 2.3, 2.41, 0.0, 0.012, 0.002); for (const q of [-0.03, 0.03]) b.cyl('gloss', 0x2a2a2c, 0.022, 0.022, 0.016, x + q, 2.415, 0.0, 12, Math.PI / 2); }
}
/* pleated cloth hung in its own frame: x −w/2…w/2, y 0…h, pleats along x */
export function drape(THREE, kit, w, h, { pitch = 0.28, depth = 0.05, ny = 8, col = 0x111114, seg = 8 } = {}) {
  const nx = Math.round(w / pitch * seg), pos = [], cl = [], uv = [], ix = [], C = new THREE.Color(col);
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = -w / 2 + w * i / nx, y = h * j / ny, ph = 2 * Math.PI * x / pitch + 0.5 * Math.sin(x * 2.1), k = 0.5 - 0.5 * Math.sin(ph), g = 0.45 + 0.85 * k; pos.push(x, y, depth * Math.sin(ph) * (0.75 + 0.25 * (1 - j / ny)) + 0.012 * Math.sin(x * 1.7 + y)); cl.push(C.r * g, C.g * g, C.b * g); uv.push(x * 1.6, y * 1.6); }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, c = a + nx + 1; ix.push(a, a + 1, c + 1, a, c + 1, c); }
  const g = kit.keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
