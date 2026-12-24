// WHERE EVERYTHING STANDS in the school: three floors behind one street door. Pure: walls, doors, what is solid, the ground under a foot, the ways people walk.
// The school's own frame, metres: the street door at z 0, looking in is +z, x runs to the LEFT as you walk in, y up from the reception's floor.
export const W = 26, D = 18, F = 4.6, HC = 2.95, HR = 3.95, T = 0.16, Z1 = 8, Z2 = 10.4;      // floor to floor; the corridors' ceiling; the rooms'; a wall; the corridor's two sides
export const DOOR = { x: 13, w: 1.9, h: 2.4 }, STAIR = { x0: 0, x1: 2.9, z0: Z2, z1: 15.2, a: 0.74, b: 2.16, f0: 10.7, f1: 13.9, n: 13 };
// rooms: [x0, x1, z0, z1], floor, height; door: its middle on the corridor's wall
export const ROOMS = {
  R:  { f: 0, x0: 7, x1: 19, z0: 0, z1: 8, h: 3.5, name: 'Reception' }, B: { f: 0, x0: 6.3, x1: 19.7, z0: Z2, z1: 22.6, h: 4.3, door: 18.9, door2: 7.0, name: 'Studio theatre' },
  S1: { f: 1, x0: 0, x1: 12.9, z0: 0, z1: 8, h: HR, door: 11.9, wins: [[1.6, 10.6]], name: 'Studio 1' }, S2: { f: 1, x0: 13.1, x1: 26, z0: 0, z1: 8, h: HR, door: 14.1, wins: [[15.4, 24.4]], name: 'Studio 2' }, S3: { f: 1, x0: 13.1, x1: 26, z0: Z2, z1: 18, h: HR, door: 14.1, wins: [[15.4, 24.4]], name: 'Studio 3' },
  A1: { f: 2, x0: 0, x1: 8.9, z0: 0, z1: 8, h: 3.4, door: 8.0, wins: [[2.2, 6.6]], name: 'Acting room 1' }, A2: { f: 2, x0: 9.1, x1: 17.9, z0: 0, z1: 8, h: 3.4, door: 10.0, wins: [[11.4, 15.8]], name: 'Acting room 2' }, V: { f: 2, x0: 18.1, x1: 26, z0: 0, z1: 8, h: 3.4, door: 19.0, wins: [[20.4, 24.4]], name: 'Singing room' },
  P1: { f: 2, x0: 3.1, x1: 6.3, z0: Z2, z1: 14.4, h: 3.0, door: 3.75, wins: [[4.6, 5.9]], name: 'Practice room 1' }, P2: { f: 2, x0: 6.5, x1: 9.7, z0: Z2, z1: 14.4, h: 3.0, door: 7.15, wins: [[8.0, 9.3]], name: 'Practice room 2' }, P3: { f: 2, x0: 9.9, x1: 13.1, z0: Z2, z1: 14.4, h: 3.0, door: 10.55, wins: [[11.4, 12.7]], name: 'Practice room 3' },
  T: { f: 2, x0: 13.3, x1: 19.9, z0: Z2, z1: 16, h: 3.0, door: 14.1, wins: [], name: 'Staff room' },
};
export const DW = 1.0, DH = 2.15, SILL = 0.95, HEAD = 2.35;      // a room's door; the viewing windows
// doors that are only doors: [floor, x, wall z, which way the corridor lies (+1: +z), what it says]
export const SHUT = [[0, 3.9, Z2, -1, 'TOILETS'], [0, 5.3, Z2, -1, 'STORE'], [0, 21.0, Z2, -1, 'OFFICE'], [1, 4.6, 14.6, -1, 'CHANGING 1'], [1, 6.6, 14.6, -1, 'CHANGING 2'], [1, 8.6, 14.6, -1, 'CHANGING 3'], [1, 10.8, 14.6, -1, 'TOILETS'], [2, 21.6, Z2, -1, 'COSTUMES'], [2, 24.0, Z2, -1, 'TOILETS']];
export const CUB = { x0: 3.1, x1: 12.9, z0: Z2, z1: 14.6, open: [3.7, 12.3] };
/* ---- the walls: [axis, at, from, to, floor, y0, y1, openings [a, b, y0, y1, 'door' | 'glass' | 'open' | 'sky']] ('x': runs along x at that z) */
const dr = q => [q.door - DW / 2, q.door + DW / 2, 0, DH, 'door'], gl = q => (q.wins || []).map(w => [w[0], w[1], SILL, HEAD, 'glass']);
export const WALLS = [];
{ const R = ROOMS, w = (...a) => WALLS.push(a), H = F - 0.3;
  // reception's floor
  w('x', 0, 7, 19, 0, 0, H, [[DOOR.x - DOOR.w / 2, DOOR.x + DOOR.w / 2, 0, DOOR.h, 'street'], [7.7, 11.2, 0.5, 3.0, 'sky'], [14.8, 18.3, 0.5, 3.0, 'sky']]); w('z', 7, 0, Z1, 0, 0, H, []); w('z', 19, 0, Z1, 0, 0, H, []); w('x', Z1, 0, 7, 0, 0, H, []); w('x', Z1, 7, 19, 0, 0, H, [[7.6, 18.4, 0, 3.05, 'open']]); w('x', Z1, 19, 22.4, 0, 0, H, []); w('z', 22.4, Z1, Z2, 0, 0, H, []);
  w('x', Z2, 2.9, 22.4, 0, 0, H, [dr(R.B), [R.B.door2 - DW / 2, R.B.door2 + DW / 2, 0, DH, 'door']]); w('z', R.B.x0, Z2, 22.6, 0, 0, H, []); w('z', R.B.x1, Z2, 22.6, 0, 0, H, []); w('x', 22.6, R.B.x0, R.B.x1, 0, 0, H, []);
  for (let f = 0; f < 3; f++) { w('z', 0, f ? 0 : Z1, STAIR.z1, f, 0, F - 0.3, []); w('z', 2.9, Z2, STAIR.z1, f, 0, F, []); w('x', STAIR.z1, 0, 2.9, f, 0, F, f ? [[0.6, 2.3, 1.2, 3.6, 'sky']] : []); }
  // the dancers' floor
  w('x', 0, 0, W, 1, 0, H, [[1.2, 11.7, 1.35, 3.45, 'sky'], [14.3, 24.8, 1.35, 3.45, 'sky']]); w('z', W, 0, D, 1, 0, H, []); w('z', 13, 0, Z1, 1, 0, H, []); w('x', Z1, 0, 13, 1, 0, H, [...gl(R.S1), dr(R.S1)]); w('x', Z1, 13, W, 1, 0, H, [dr(R.S2), ...gl(R.S2)]);
  w('x', Z2, 2.9, 13, 1, 0, H, [[CUB.open[0], CUB.open[1], 0, 2.7, 'open']]); w('x', 14.6, 2.9, 13, 1, 0, H, []); w('z', 13, Z2, D, 1, 0, H, []); w('x', Z2, 13, W, 1, 0, H, [dr(R.S3), ...gl(R.S3)]); w('x', D, 13, W, 1, 0, H, [[14.3, 24.8, 1.35, 3.45, 'sky']]);
  // the top floor
  w('x', 0, 0, W, 2, 0, H, [[1.2, 7.7, 1.2, 3.0, 'sky'], [10.3, 16.8, 1.2, 3.0, 'sky'], [19.2, 24.9, 1.2, 3.0, 'sky']]); w('z', W, 0, Z2, 2, 0, H, []); w('z', 9, 0, Z1, 2, 0, H, []); w('z', 18, 0, Z1, 2, 0, H, []); w('x', Z1, 0, 9, 2, 0, H, [...gl(R.A1), dr(R.A1)]); w('x', Z1, 9, 18, 2, 0, H, [dr(R.A2), ...gl(R.A2)]); w('x', Z1, 18, W, 2, 0, H, [dr(R.V), ...gl(R.V)]);
  w('x', Z2, 2.9, W, 2, 0, H, [dr(R.P1), ...gl(R.P1), dr(R.P2), ...gl(R.P2), dr(R.P3), ...gl(R.P3), dr(R.T)]); w('z', 6.4, Z2, 14.4, 2, 0, H, []); w('z', 9.8, Z2, 14.4, 2, 0, H, []); w('z', 13.2, Z2, 16, 2, 0, H, []); w('x', 14.4, 2.9, 13.2, 2, 0, H, []); w('z', 20, Z2, 16, 2, 0, H, []); w('x', 16, 13.2, 20, 2, 0, H, [[14.4, 18.8, 1.1, 2.6, 'sky']]);
}
/* ---- furniture that is in the way: boxes [x0, x1, y0, y1, z0, z1], y from its own floor */
export const DESK = { x0: 15.9, x1: 16.6, z0: 2.6, z1: 5.8, h: 1.08 }, RISER = { x0: 23.6, x1: 25.7, z0: 1.4, z1: 6.6, n: 3, run: 0.7, h: 0.2 }, BANK = { x0: 7.9, x1: 16.9, stair: [16.9, 18.05], z0: 10.9, rows: 5, pitch: 0.86, h: 0.26, cols: 16, floor: 15.5 }, STAGE = { x0: 7.9, x1: 18.1, z0: 16.0, z1: 21.6 };
export const UP = { S1: [11.55, 0.62, 0], S2: [14.45, 0.62, 0], S3: [14.45, 17.38, Math.PI], A1: null, V: [19.0, 0.62, 0], B: [16.9, 21.3, -Math.PI / 2 - 0.5], P1: [4.7, 14.02, Math.PI], P2: [8.1, 14.02, Math.PI], P3: [11.5, 14.02, Math.PI] };      // the upright pianos: middle, and the way the keys face (yaw)
export const PSEAT = 0.5, PDIST = 0.72;      // a pianist's stool: its height, how far before the piano's middle
export const SEATS = [], BOX = [[], [], []];
{ const b = (f, x0, x1, z0, z1, h, y0 = 0) => BOX[f].push([x0, x1, y0, h, z0, z1]);
  b(0, DESK.x0, DESK.x1, DESK.z0, DESK.z1, DESK.h); b(0, 18.35, 18.92, 1.0, 6.6, 2.2);      // the desk; the shelves behind it
  // the parents' corner: sofas along the wall and the window, chairs, a low table, a rug
  const seat = (id, x, z, yaw, y = 0.45, k = 'wait') => SEATS.push({ id, f: 0, x, z, y, yaw, k }); b(0, 7.1, 7.95, 1.3, 6.7, 0.46); b(0, 7.1, 7.32, 1.3, 6.7, 0.86); for (let i = 0; i < 7; i++) seat('sofa' + i, 7.66, 1.72 + i * 0.76, Math.PI / 2); b(0, 8.4, 11.2, 0.12, 0.9, 0.46); for (let i = 0; i < 4; i++) seat('bench' + i, 8.75 + i * 0.7, 0.56, 0); for (let i = 0; i < 3; i++) { const z = 2.35 + i * 1.5; b(0, 10.72, 11.24, z - 0.26, z + 0.26, 0.46); seat('chair' + i, 10.96, z, -Math.PI / 2); } b(0, 8.85, 9.85, 2.6, 4.9, 0.4);
  // corridor: the trophy case, the water
  b(0, 20.0, 21.9, 8.12, 8.42, 2.1); b(0, 19.9, 20.25, 10.05, 10.34, 1.1); b(0, 11.35, 14.55, 9.9, 10.26, 0.46);
  // the studio theatre: the bank of seats, its rail, the control desk, drapes
  for (let r = 0; r < BANK.rows; r++) { const z1 = BANK.floor - r * BANK.pitch, y = (r + 1) * BANK.h; b(0, BANK.x0, BANK.x1, r === BANK.rows - 1 ? BANK.z0 : z1 - BANK.pitch, z1, y); for (let c = 0; c < BANK.cols; c++) SEATS.push({ id: `r${r}c${c}`, f: 0, x: BANK.x0 + 0.38 + c * 0.55, z: z1 - 0.52, y: y + 0.44, yaw: 0, k: 'house', row: r, col: c }); } b(0, 7.72, 7.84, 10.9, 15.5, 2.4); b(0, 18.1, 18.2, 10.9, 14.6, 2.4); b(0, STAGE.x0 - 0.3, STAGE.x1 + 0.3, 21.95, 22.1, 4); for (const z of [16.5, 18.6, 20.7]) for (const x of [7.75, 18.15]) b(0, x - 0.14, x + 0.14, z - 0.5, z + 0.5, 3.9);
  // the cubby hall: a wall of cubbies, two benches
  b(1, 3.1, 3.55, 10.6, 14.5, 1.9); b(1, 12.45, 12.9, 10.6, 14.5, 1.9); for (const z of [12.3]) for (const x of [5.6, 9.6]) { b(1, x - 0.95, x + 0.95, z - 0.2, z + 0.2, 0.46); for (let i = 0; i < 3; i++) SEATS.push({ id: `cub${x}-${i}`, f: 1, x: x - 0.6 + i * 0.6, z, y: 0.45, yaw: i % 2 ? 0 : Math.PI, k: 'cubby' }); }
  // the acting rooms: blocks against the wall, the costume rail, chairs in a row; the teacher's table
  for (const k of ['A1', 'A2']) { const x0 = ROOMS[k].x0, x1 = ROOMS[k].x1; b(2, x0 + 0.2, x0 + 0.75, 1.0, 4.4, 1.0); b(2, x1 - 0.85, x1 - 0.25, 1.4, 4.2, 1.75); b(2, x0 + 2.6, x0 + 5.6, 0.18, 0.66, 0.46); }
  // the singing room: the riser's three steps
  for (let i = 0; i < RISER.n; i++) b(2, RISER.x0 + i * RISER.run, RISER.x1, RISER.z0, RISER.z1, (i + 1) * RISER.h);
  b(2, 18.25, 18.7, 2.4, 5.6, 1.5);
  // the staff room: table, chairs, kitchen, sofa
  b(2, 16.1, 17.9, 12.4, 13.3, 0.75); b(2, 19.25, 19.88, 11.0, 14.6, 0.92); b(2, 13.4, 14.2, 13.4, 15.3, 0.46); for (const [i, [x, z, y]] of [[16.55, 12.05, 0], [17.45, 12.05, 0], [16.55, 13.65, Math.PI], [17.45, 13.65, Math.PI]].entries()) { b(2, x - 0.22, x + 0.22, z - 0.22, z + 0.22, 0.46); SEATS.push({ id: 'staff' + i, f: 2, x, z, y: 0.45, yaw: y, k: 'staff' }); }
  for (const [k, p] of Object.entries(UP)) if (p) { const c = Math.abs(Math.cos(p[2])), s = Math.abs(Math.sin(p[2])), hx = 0.76 * c + 0.32 * s, hz = 0.32 * c + 0.76 * s; b(ROOMS[k].f, p[0] - hx, p[0] + hx, p[1] - hz, p[1] + hz, 1.24); }
}
export const FIXED = BOX.flatMap((L, f) => L.map(q => [q[0], q[1], q[2] + f * F, q[3] + f * F, q[4], q[5]]));
export const WALLBOX = []; for (const [ax, at, a, b, f, y0, y1, ops] of WALLS) { const put = (p, q, lo, hi) => { if (q - p > 0.01 && hi - lo > 0.01) WALLBOX.push(ax === 'x' ? [p, q, lo + f * F, hi + f * F, at - T / 2, at + T / 2] : [at - T / 2, at + T / 2, lo + f * F, hi + f * F, p, q]); }; let x = a; for (const o of [...ops].sort((m, n) => m[0] - n[0])) { put(x, o[0], y0, y1); const pass = o[4] === 'door' || o[4] === 'open'; if (!pass) put(o[0], o[1], y0, y1); else put(o[0], o[1], o[3], y1); x = o[1]; } put(x, b, y0, y1); }
// the flights' rails and the drop at the top
export const RAILS = [[1.4, 1.5, 0, 3 * F - 0.6, 10.75, 13.9], [0, 1.46, 2 * F, 2 * F + 1.05, 10.5, 10.62]];
export const SOLIDS = [...WALLBOX, ...FIXED, ...RAILS];
/* ---- the ground under a foot at height y: the floors, the stair, the rows, the riser */
export function ground(x, z, y) {
  const c = []; if (x < 2.9 && z > STAIR.f0 && z < STAIR.z1) { for (let f = 0; f < 2; f++) { const u = Math.min(1, (z - STAIR.f0) / (STAIR.f1 - STAIR.f0)); if (z > STAIR.f1) c.push(f * F + F / 2); else if (x < 1.45) c.push(f * F + u * F / 2); else c.push(f * F + F - u * F / 2); } c.push(0); }
  else { c.push(0); if (!(z > D) && z > 0) c.push(F, 2 * F); }
  if (x > BANK.stair[0] && x < BANK.stair[1] && z > BANK.z0 && z < BANK.floor) c.push(Math.min(BANK.rows, Math.floor((BANK.floor - z) / BANK.pitch) + 1) * BANK.h); if (x > BANK.x0 && x < BANK.x1 && z > BANK.z0 && z < BANK.floor) c.push(Math.min(BANK.rows, Math.floor((BANK.floor - z) / BANK.pitch) + 1) * BANK.h);
  if (x > RISER.x0 && x < RISER.x1 && z > RISER.z0 && z < RISER.z1) c.push(2 * F + Math.min(RISER.n, Math.floor((x - RISER.x0) / RISER.run) + 1) * RISER.h);
  let best = -1e9; for (const g of c) if (g <= y + 0.46 && g > best) best = g; return best < -1e8 ? 0 : best;
}
export const floorOf = y => Math.max(0, Math.min(2, Math.floor((y + 0.9) / F)));
export const inRoom = (x, z) => x > -0.3 && x < W + 0.3 && z > -0.3 && z < 23;
export const roomAt = (x, y, z) => { const f = floorOf(y); for (const k in ROOMS) { const r = ROOMS[k]; if (r.f === f && x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1) return k; } return z > STAIR.z0 && x < 2.9 ? 'stair' : 'hall' + f; };
/* ---- the ways: every walk goes along the corridor's middle; off is a person's own lane, metres */
const CZ = 9.2;
export function doorPts(room, off = 0, inn = true) { const r = ROOMS[room], y = r.f * F, back = r.z0 >= Z2, wall = back ? Z2 : Z1, s = back ? 1 : -1, x = r.door + off * 0.4, L = [[x, y, CZ + off * 1.6], [x, y, wall - s * 0.35], [x, y, wall + s * 0.75]]; return inn ? L : L.reverse(); }
export function stairPts(f0, f1, off = 0) { const P = [], o = off * 0.7, S = STAIR; if (f1 > f0) for (let f = f0; f < f1; f++) P.push([S.a + o, f * F, 9.6], [S.a + o, f * F, S.f0], [S.a + o, f * F + F / 2, S.f1], [S.a + o, f * F + F / 2, 14.5 + o], [S.b + o, f * F + F / 2, 14.5 + o], [S.b + o, f * F + F / 2, S.f1], [S.b + o, f * F + F, S.f0], [S.b + o, f * F + F, 9.6]); else return stairPts(f1, f0, off).reverse(); return P; }
// from the street door to a floor's corridor, and between two places on it
export const inPts = off => [[13 + off * 1.2, 0, 1.3], [13 + off * 2, 0, 6.6], [12.2 + off, 0, CZ + off * 1.6]];
export const between = (f0, f1, off) => f0 === f1 ? [] : [[2.6 + off, f0 * F, CZ + off * 1.6], ...stairPts(f0, f1, off), [2.8 + off, f1 * F, CZ + off * 1.6]];
export const CHANGE = [4.6, 6.6, 8.6];      // the changing rooms' doors: nobody is drawn past them
export const changePts = (i, off) => [[CHANGE[i] + off, F, CZ + off], [CHANGE[i] + off * 0.6, F, 11.2], [CHANGE[i] + off * 0.5 + (i === 0 ? -0.2 : i === 2 ? -1.3 : 0.9), F, 11.7], [CHANGE[i] + (i === 0 ? -0.2 : i === 2 ? -0.75 : 0.9), F, 13.3], [CHANGE[i], F, 13.9], [CHANGE[i], F, 14.32]];
/* ---- a teaching room's own frame: a from the front (the mirror, the teacher) back into the room, b across it from the windows. → the school's x, z and a heading */
export const LOCAL = { S1: { L: 12.9, B: 8, m: [1, 1, 0, 0] }, S2: { L: 12.9, B: 8, m: [-1, 1, 26, 0] }, S3: { L: 12.9, B: 7.6, m: [-1, -1, 26, 18] }, A1: { L: 8.9, B: 8, m: [1, 1, 0, 0] }, A2: { L: 8.8, B: 8, m: [1, 1, 9.1, 0] }, V: { L: 7.9, B: 8, m: [1, 1, 18.1, 0] }, B: { L: 5.6, B: 10.2, m: null } };
export function toRoom(room, a, b) { const q = LOCAL[room]; if (room === 'B') return [STAGE.x0 + b, STAGE.z0 + a]; return [q.m[2] + q.m[0] * a, q.m[3] + q.m[1] * b]; }
export function heading(room, da, db) { if (room === 'B') return Math.atan2(db, da); const q = LOCAL[room].m; return Math.atan2(q[0] * da, q[1] * db); }
