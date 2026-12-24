// THE PERSIMMON's plan: every measure of the building, the seats, what is solid, what is walked on, the ways through it. No three.js, no clock.
// THE FRAME. Metres; the origin is the pavement at the lot's west corner's depth, the axes are the world's turned half round, so that z runs away from the street
// into the block: world x = X0 - x, world z = Z0 - z, world y = Y0 + y. x runs from 0 (the lot's east side, on your right as you come in) to W. The front stands
// at an angle, as Broadway does: zf(x). The front hall is inside Harbinger Square's lot (DX: how much narrower it is than the lot the stand was first drawn for); the six screens are behind the row, where nothing else stands.
// An auditorium is measured from its corridor wall: a (0 there, L at the screen's wall) and b (0 to its width, along the corridor). Row 0 is the back row, at the corridor's level;
// the floor goes down a riser a row towards the screen.
export const LOT = { name: 'front at u 286', tower: 's23', towerName: 'Harbinger Square', address: '410 Broadway', X0: 262.301, Z0: -121.725, Y0: 0.86, W: 12.361, slope: 0.29119 };
export const W = LOT.W, DX = W - 12.851, zf = x => (W - x) * LOT.slope, SKIN = 5.1;        // the tower's wall begins this high over the pavement
export const toWorld = (x, y, z) => [LOT.X0 - x, LOT.Y0 + y, LOT.Z0 - z], toLocal = (x, y, z) => [LOT.X0 - x, y - LOT.Y0, LOT.Z0 - z];
export const HALL = { x0: 0.3, x1: W - 0.3, z1: 26, h: 4.55, back: 0.3 };              // the front hall; its street wall runs along zf(x) + 0.35
export const FRONT = { doors: { at: 0, w: 5.7, h: 2.55 }, box: { at: 4.75, w: 2.1 }, marquee: { y0: 3.42, y1: 4.98, out: 2.7, w: 10.6 }, blade: { at: -5.4, y0: 5.5, y1: 15.2, out: 1.75 } };   // along the front from its middle, + to a viewer's right in the street (x falls)
export const HALF = W / 2 / Math.cos(Math.atan(LOT.slope));                             // half the front's length
// a point of the front: s along it (a viewer's right +), d out over the pavement → [x, z]
const CA = 1 / Math.hypot(1, LOT.slope), SA = LOT.slope * CA; export const onFront = (s, d = 0) => [W / 2 - s * CA - d * SA, zf(W / 2) + s * SA - d * CA]; export const frontYaw = Math.atan2(-SA, -CA);
// the stand (popcorn and drinks) along the hall's west side (x large, on your left), the ticket desk at the back, the kiosks by the door
export const STAND = { x0: 9.35 + DX, x1: 10.05 + DX, z0: 7.6, z1: 18.6, h: 1.08, tills: [9.0, 11.5, 14.0, 16.5], back: [11.75 + DX, 12.55 + DX], slots: 6, step: 0.74, reach: 0.52 };
export const KIOSK = { x: 0.62, z: [8.6, 9.9, 11.2, 12.5], w: 0.62 };
export const CHECK = { z: 23.4, lanes: [5.55, 7.05], podium: [6.3, 23.75], out: 3.75, rail: [22.0, 24.4] };
export const TOILET = { x: 0.3, z: [17.6, 20.0] };                                      // doors in the hall's east wall
export const CORR = { x: 6.4, half: 2.1, z0: 26, z1: 70.2, h: 2.95 };                   // the corridor to the screens
export const PROJ = { y: 3.35, h: 2.55, x0: 4.3, x1: 8.5, z0: 27.0, z1: 69.6, desk: [7.95, 48.0] };   // the projection corridor over it
export const STAIR = { x0: 0.4, x1: 4.1, z0: 27.2, z1: 36.2, door: 34.9, up: 28.3, run: [28.9, 34.0], w: [0.5, 1.75] };   // the staff's stair up to it, behind the hall's east side
const S = (n, side, z0, rows, cols, o) => { const pitch = o.pitch, w = cols * 0.58 + 2 * o.aisle, back = o.back, L = back + rows * pitch + o.front + 0.9; return { n, side, z0, z1: z0 + w, w, rows, cols, L, wall: 0.3, seatW: 0.58, ...o, floor: -o.rise * (rows - 1), cap: rows * cols - 2 }; };
const BIG = { size: 'large', pitch: 1.15, rise: 0.30, aisle: 1.28, back: 1.75, front: 4.7, h: 5.7, screen: [11.8, 5.5], lift: 1.5 }, MID = { size: 'medium', pitch: 1.15, rise: 0.30, aisle: 1.25, back: 1.7, front: 3.8, h: 5.4, screen: [9.2, 4.3], lift: 1.25 }, SM = { size: 'small', pitch: 1.12, rise: 0.27, aisle: 1.22, back: 1.65, front: 3.3, h: 5.1, screen: [6.9, 3.4], lift: 1.05 };
// side 1: x grows away from the corridor (west, on your left); -1: the other way. Two seats of the back row are left out for wheelchairs
export const AUDS = [S(1, -1, 37.0, 14, 18, BIG), S(2, 1, 47.0, 14, 18, BIG), S(3, 1, 35.7, 10, 14, MID), S(4, -1, 50.6, 10, 14, MID), S(5, 1, 26.9, 8, 10, SM), S(6, -1, 61.8, 8, 10, SM)];
export const CAPACITY = AUDS.reduce((n, A) => n + A.cap, 0);
const WALL = CORR.half + 0.3; export const ax = (A, a) => CORR.x + A.side * (WALL + a), aOf = (A, x) => A.side * (x - CORR.x) - WALL;
export const AREA = Math.round((W - 0.6) * 24 + 4.2 * 44 * 2 + AUDS.reduce((n, A) => n + A.L * A.w, 0) + 60);                  // m², the floors he pays rent on
// a seat: r from the back, c along b. Its cushion's middle, facing the screen
export const missing = (A, r, c) => r === 0 && (c === 0 || c === A.cols - 1);
export function seat(A, r, c, o = {}) { const a = A.back + r * A.pitch + 0.46; o.a = a; o.b = A.aisle + (c + 0.5) * A.seatW; o.x = ax(A, a); o.z = A.z0 + o.b; o.y = -A.rise * r; o.yaw = A.side > 0 ? Math.PI / 2 : -Math.PI / 2; return o; }
export const rowWalk = (A, r) => A.back + r * A.pitch + 0.93;                           // where feet go along row r: in front of its seats
export const doorB = A => 2.1;                                                           // the middle of its doors, from its low-z wall
export const zoneOf = (x, y, z) => {
  if (y > PROJ.y - 0.5 && x > PROJ.x0 - 0.35 && x < PROJ.x1 + 0.35 && z > PROJ.z0 - 0.3 && z < PROJ.z1 + 0.3) return 'proj'; if (x > STAIR.x0 - 0.2 && x < STAIR.x1 + 0.1 && z > STAIR.z0 - 0.2 && z < STAIR.z1 + 0.2) return 'stair';
  for (const A of AUDS) { const a = aOf(A, x); if (a > -0.15 && a < A.L + 0.3 && z > A.z0 - 0.15 && z < A.z1 + 0.15) return 'a' + A.n; } if (Math.abs(x - CORR.x) < CORR.half + 0.3 && z > CORR.z0 - 0.02 && z < CORR.z1 + 0.3) return 'corr';
  if (x > 0 && x < W && z > zf(x) - 0.05 && z < CORR.z0) return 'hall'; return null; };
// ---- WHAT IS WALKED ON: the floor's height at a point, or null. from: feet no higher than this can stand on it
export function floorAt(x, y, z) {
  if (y > PROJ.y - 0.45 && x > PROJ.x0 && x < PROJ.x1 && z > PROJ.z0 && z < PROJ.z1) return PROJ.y;
  if (x > STAIR.x0 && x < STAIR.x1 + 0.3 && z > STAIR.z0 && z < STAIR.z1) { const [a, b] = STAIR.run; if (x < STAIR.w[1] + 0.05 || z < a) { const h = z < a ? PROJ.y : z > b ? 0 : PROJ.y * (b - z) / (b - a); if (h <= y + 0.45 || x < STAIR.w[1] + 0.05) return h; } return 0; }
  for (const A of AUDS) { const a = aOf(A, x), b = z - A.z0; if (a >= 0 && a <= A.L && b >= 0 && b <= A.w) return deck(A, a, b); }
  if (Math.abs(x - CORR.x) <= CORR.half + 0.32 && z >= CORR.z0 - 0.3 && z <= CORR.z1) return 0; for (const A of AUDS) { const a = aOf(A, x); if (a > -0.35 && a < 0.01 && Math.abs(z - A.z0 - doorB(A)) < 1) return 0; } if (x >= 0 && x <= W && z >= zf(x) - 0.1 && z <= CORR.z0) return 0; return null;
}
// the raked floor: flat behind, a step a row, half steps in the aisles
export function deck(A, a, b) { if (a < A.back) return 0; const q = (a - A.back) / A.pitch, r = Math.min(A.rows - 1, Math.floor(q)), f = q - Math.floor(q); if (q >= A.rows) return A.floor; const aisle = b < A.aisle || b > A.w - A.aisle; return -A.rise * r - (aisle && r < A.rows - 1 && f > 0.5 ? A.rise / 2 : 0); }
// ---- WHAT IS SOLID: boxes [x0, x1, y0, y1, z0, z1]. shut: nobody may come in off the street
export function solids() {
  const B = [], box = (x0, x1, y0, y1, z0, z1) => B.push([Math.min(x0, x1), Math.max(x0, x1), y0, y1, Math.min(z0, z1), Math.max(z0, z1)]), H = HALL;
  box(0, H.x0, 0, H.h, zf(0.3), H.z1); box(H.x1, W, 0, H.h, 0, H.z1); const c = CORR.x - CORR.half, d = CORR.x + CORR.half; box(0, c, 0, H.h, H.z1 - 0.3, H.z1); box(d, W, 0, H.h, H.z1 - 0.3, H.z1);
  // the front, in short lengths along its angle, but for the doors' three pairs; the box office's room behind its window
  const D = FRONT.doors, n = 44; for (let i = 0; i < n; i++) { const s0 = -HALF + 2 * HALF * i / n, s1 = s0 + 2 * HALF / n, m = (s0 + s1) / 2; if (Math.abs(m) < D.w / 2 && !posts().some(p => Math.abs(p - m) < 0.13)) { const a = onFront(s0), b = onFront(s1); box(a[0], b[0], D.h, H.h, a[1], b[1] + 0.3); continue; } const a = onFront(s0), b = onFront(s1); box(a[0], b[0], 0, H.h, Math.min(a[1], b[1]), Math.max(a[1], b[1]) + 0.25); }
  box(0.3, 3.05, 0, H.h, 6.35, 6.5); box(2.93, 3.05, 0, H.h, zf(3) + 0.2, 5.1);         // (the box office: a room of its own, its door at the hall's side)
  const T = STAND; box(T.x0, T.x1, 0, T.h, T.z0, T.z1); box(T.x0, T.back[1], 0, T.h, T.z0 - 0.12, T.z0); box(T.back[0], T.back[1], 0, 2.3, T.z0, T.z1 + 0.9);
  for (const z of KIOSK.z) box(0.3, KIOSK.x + 0.18, 0, 1.6, z - KIOSK.w / 2, z + KIOSK.w / 2);
  const K = CHECK; box(K.podium[0] - 0.28, K.podium[0] + 0.28, 0, 1.12, K.podium[1] - 0.22, K.podium[1] + 0.22); for (const x of [4.6, 8.05]) box(x - 0.03, x + 0.03, 0, 0.98, K.rail[0], K.rail[1]); box(0.3, 2.5, 0, 0.98, 23.0, 23.06); box(8.05, H.x1, 0, 0.98, 23.0, 23.06);
  // the corridor's walls, but for the doors
  for (const s of [-1, 1]) { const x = CORR.x + s * CORR.half, L = AUDS.filter(A => A.side === s).map(A => A.z0 + doorB(A)); if (s < 0) L.push(STAIR.door); L.sort((a, b) => a - b); let z = CORR.z0; for (const m of L) { const w = s < 0 && m === STAIR.door ? 0.5 : 0.92; box(x, x + s * 0.3, 0, CORR.h, z, m - w); box(x, x + s * 0.3, 2.2, CORR.h, m - w, m + w); z = m + w; } box(x, x + s * 0.3, 0, CORR.h, z, CORR.z1); } box(CORR.x - 2.4, CORR.x + 2.4, 0, CORR.h, CORR.z1, CORR.z1 + 0.3);
  // the staff stair's room, and the projection corridor over the public one
  box(STAIR.x0 - 0.2, STAIR.x0, -0.1, 6, STAIR.z0, STAIR.z1); box(STAIR.x0 - 0.2, STAIR.x1 + 0.2, -0.1, 6, STAIR.z0 - 0.2, STAIR.z0); box(STAIR.x0 - 0.2, STAIR.x1 + 0.2, -0.1, 6, STAIR.z1, STAIR.z1 + 0.2); box(STAIR.w[1], STAIR.w[1] + 0.06, 0, 4.4, STAIR.run[0] + 0.0, STAIR.run[1]);
  const P = PROJ; box(P.x0 - 0.2, P.x0, P.y, P.y + P.h, P.z0, STAIR.up - 0.5); box(P.x0 - 0.2, P.x0, P.y, P.y + P.h, STAIR.up + 0.5, P.z1); box(P.x1, P.x1 + 0.2, P.y, P.y + P.h, P.z0, P.z1); box(P.x0, P.x1, P.y, P.y + P.h, P.z0 - 0.2, P.z0); box(P.x0, P.x1, P.y, P.y + P.h, P.z1, P.z1 + 0.2);
  for (const A of AUDS) { const q = projector(A); box(q.x - 0.62, q.x + 0.62, P.y, P.y + 1.55, q.z - 0.36, q.z + 0.36); } box(P.desk[0], P.x1, P.y, P.y + 0.78, P.desk[1] - 0.8, P.desk[1] + 0.8);
  for (const A of AUDS) {
    const X = a => ax(A, a), f = A.floor; box(X(-0.3), X(A.L + 0.3), f, A.h, A.z0 - 0.15, A.z0); box(X(-0.3), X(A.L + 0.3), f, A.h, A.z1, A.z1 + 0.15); box(X(A.L), X(A.L + 0.3), f, A.h, A.z0, A.z1); box(X(A.L - 0.7), X(A.L), f, A.h, A.z0 + 0.1, A.z1 - 0.1);
    for (let r = 0; r < A.rows; r++) { const a = A.back + r * A.pitch, y = -A.rise * r, m = r ? 0 : 1; box(X(a + 0.02), X(a + 0.68), y - 0.35, y + 0.98, A.z0 + A.aisle + m * A.seatW, A.z1 - A.aisle - m * A.seatW); }
  }
  return B;
}
export const posts = () => [-2.85, -0.95, 0.95, 2.85];                                   // the front doors' posts, along the front
export const projector = A => { const s = A.side; return { x: CORR.x + s * (CORR.half - 0.78), z: A.z0 + A.w / 2, y: PROJ.y, yaw: s > 0 ? Math.PI / 2 : -Math.PI / 2, lens: [CORR.x + s * (CORR.half - 0.1), PROJ.y + 1.18, A.z0 + A.w / 2] }; };
// ---- THE WAYS. Each a list of [x, z] (heights come from floorAt)
export const DOOR_IN = s => onFront(s, -0.9), PAVE = 1.7;
export const street = dir => [onFront(dir * 34, 2.3 + dir * 0.5), onFront(dir * 9, 2.3 + dir * 0.5)];
// from the corridor's mouth to a place in the row: side aisle by which half of the row the seat is in
export function toSeat(A, r, c) { const Q = seat(A, r, c), near = c < A.cols / 2, b = near ? A.aisle * 0.5 : A.w - A.aisle * 0.5, X = a => ax(A, a), z = v => A.z0 + v, dz = z(doorB(A)), rw = rowWalk(A, r); return [[CORR.x + A.side * 0.55, dz], [X(0.45), dz], [X(A.back * 0.5), z(near ? Math.min(b + 0.2, doorB(A)) : doorB(A))], [X(A.back * 0.5), z(b)], [X(rw), z(b)], [X(rw), Q.z]]; }
export const bounds = { x0: ax(AUDS[0], AUDS[0].L + 0.6), x1: ax(AUDS[1], AUDS[1].L + 0.6), z0: -6, z1: 71, y0: -5, y1: 6.5 };
