// WHERE EVERYTHING IS on the 5th floor (the floor's frame of venue.json: x east, y up, z away from the street), its solid things, and the ways people walk. Pure.
// Axe lanes (units 0 to 5) throw WEST at the boards on the west wall; the dart oches (units 6 to 11) throw at the south wall.
export const AXES = 6, UNITS = 12, WEST = -Math.PI / 2, SOUTH = 0, V = 1.3;
export const isAxe = u => u < AXES;
/* ---- the axe lanes: a lane's own numbers are [x, dz], dz from its middle */
export const FACE = 1.35, LINE = 5.65, STAND = 5.98, GATE = 7.4, PITCH = 3.6, BULL = 1.6, BOARD = 1.2;
export const laneZ = u => 37.1 - PITCH * u;
export const RACK = { x: 6.72, dz: 1.70, at: [6.72, 1.12] };                                     // the hatchets hang on the cage's side; where one stands to take one
export const TABLE = [9.75, 0.72], STOOL = 0.72;
export const AXE_SPOTS = [                                                                       // where a party of up to six waits: [x, dz, yaw, pose, seat's height, where they step off to]
  { at: [9.28, 0.25], off: [[9.28, -0.14]], sit: 1 }, { at: [7.86, -1.2], yaw: WEST, off: [[8.5, -0.6]] }, { at: [10.22, 0.25], off: [[10.22, -0.14]], sit: 1 },
  { at: [7.86, 1.2], yaw: WEST, off: [[8.5, 0.5], [8.6, -0.1]] }, { at: [9.28, 1.19], off: [[8.88, 1.19], [8.55, 0.4], [8.6, -0.1]], sit: 1 }, { at: [10.22, 1.19], off: [[10.6, 1.19], [10.66, -0.1]], sit: 1 }];
/* ---- the dart oches: [dx, z] */
export const DPITCH = 3.0, DFACE = 38.62, OCHE = 36.25, DBULL = 1.73, DSTAND = 36.0;
export const ocheX = u => 14.4 + DPITCH * (u - AXES);
export const DTABLE = [0.68, 33.9];
export const DART_SPOTS = [{ at: [0.21, 33.43], off: [[-0.2, 33.43]], sit: 1 }, { at: [-1.02, 34.9], yaw: 0.3, off: [[-0.5, 34.8]] }, { at: [1.15, 33.43], off: [[1.15, 33.05], [-0.2, 32.95]], sit: 1 },
  { at: [-1.02, 33.5], yaw: 0.35, off: [[-0.5, 33.4]] }, { at: [0.21, 34.37], off: [[-0.2, 34.37]], sit: 1 }, { at: [1.15, 34.37], off: [[1.15, 34.75], [-0.2, 34.85]], sit: 1 }];
const F = Math.atan2;
export const spot = (u, i) => { const s = (isAxe(u) ? AXE_SPOTS : DART_SPOTS)[i], w = p => isAxe(u) ? [p[0], laneZ(u) + p[1]] : [ocheX(u) + p[0], p[1]], c = w(isAxe(u) ? TABLE : DTABLE), at = w(s.at); return { x: at[0], z: at[1], y: s.sit ? STOOL : 0, sit: !!s.sit, yaw: s.sit ? F(c[0] - at[0], c[1] - at[1]) : s.yaw, off: s.off.map(w) }; };
/* ---- the house: the check-in desk with a place for every lane, the lounge, the briefing in front of its board, the bar */
export const DESK = { x0: 40.3, x1: 49.3, z0: 24.0, z1: 24.65 }, SIGNWALL = { x0: 39.4, x1: 50.2, z: 26.9 };
export const desk = (u, i) => [40.62 + 0.74 * u, 23.45 - 0.62 * i];
export const SOFAS = [41.0, 44.5, 48.0].flatMap(x => [6.0, 10.9].map(z => [x, z]));
export const sofa = (k, i) => { const [x, z] = SOFAS[k], s = i % 2 ? 1 : -1; return { x: x + s * 1.0, z: z + [0, 0.62, -0.62][i >> 1], y: 0.44, yaw: -s * Math.PI / 2, in: [[x + s * 0.62, z + 1.45], [x + s * 0.62, z + [0, 0.62, -0.62][i >> 1]]] }; };
export const BRIEF = { x: 30.4, wall: 16.6, coach: [30.4, 17.75] };
export const brief = (u, i) => [27.38 + 0.55 * (u * 2 + i % 2), 18.95 + 0.6 * (i >> 1)];
export const BAR = { x0: 18.4, x1: 26.4, z0: 22.0, z1: 26.2, d: 0.6, gap: [23.5, 24.7], unit: [20.6, 24.2, 23.75, 24.45] };
export const barSpot = u => isAxe(u) ? [19.55 + 1.24 * u, 21.45] : [19.55 + 1.24 * (u - AXES), 26.75];
export const BARSTOOLS = [...Array.from({ length: 7 }, (_, k) => [18.93 + 1.24 * k, 21.5]), ...Array.from({ length: 7 }, (_, k) => [18.93 + 1.24 * k, 26.7]), [17.9, 22.8], [17.9, 24.1], [17.9, 25.4]];
/* ---- the board shop, in the front-west corner by the street windows, and the long party tables beside it */
export const SHOPDOOR = [15.4, 16.5], SHOPX = 11.0, BENCH = [5.2, 15.95], STACK = [8.6, 15.9], PARTY = [[15.6, 14.6], [20.2, 14.0]];
export const AISLE = 12.35, TROPHY = [38.0, 25.3];

/* ---- ways */
export const len = P => { let s = 0; for (let i = 1; i < P.length; i++) s += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return s; };
export function along(P, d) { for (let i = 1; i < P.length; i++) { const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (d <= l || i === P.length - 1) { const k = l ? Math.min(1, d / l) : 1; return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * k, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * k, i]; } d -= l; } return [P[0][0], P[0][1], 1]; }
export const rev = P => P.slice().reverse();
export const toDesk = (u, i) => { const d = desk(u, i); return [[38.8, 15.2], [d[0] - 0.37, 19.6], [d[0] - 0.37, d[1] - 0.3], d]; };
export const deskOut = (u, i) => { const d = desk(u, i); return [[d[0] - 0.37, d[1] - 0.3], [d[0] - 0.37, 19.6]]; };
// from the check-in hall to the briefing, and on to the lane; the darts by the south side of the bar
export const toBrief = (u, i) => { const b = brief(u, i); return [[37.2, 19.8], [34.4, 20.72], [b[0] + 0.0, 20.72], b]; };
export const laneIn = u => isAxe(u) ? [[AISLE + 0.3, laneZ(u) - 0.35], [11.0, laneZ(u) - 0.35], [10.72, laneZ(u) - 0.3], [8.6, laneZ(u) - 0.3]] : [[ocheX(u) - 0.2, 31.2], [ocheX(u) - 0.2, 32.9]];
export const briefToLane = (u, i) => [[brief(u, i)[0], 20.72], [AISLE + 0.3, 20.72], ...laneIn(u)];
export const houseToDarts = u => [[36.3, 20.2], [34.7, 28.1], [33.2, 29.5], ...laneIn(u)];
export const barWay = u => { const b = barSpot(u); return isAxe(u) ? [...rev(laneIn(u)), [AISLE + 0.3, 20.72], [b[0], 20.72], b] : [...rev(laneIn(u)), [ocheX(u) - 0.2, 28.6], [b[0], 28.0], b]; };
export const homeWay = u => isAxe(u) ? [...rev(laneIn(u)), [AISLE + 0.3, 20.72], [34.4, 20.72], [37.6, 18.6], [38.8, 16.6]] : [...rev(laneIn(u)), [33.2, 29.5], [34.7, 28.1], [36.3, 20.2], [38.4, 16.8]];
// the board man, from his shop to a lane's gate and to its target
export const shopWay = u => [[10.1, 15.95], [11.7, 15.95], [AISLE, 17.4], [AISLE, laneZ(u) - 0.35], [8.6, laneZ(u) - 0.3], [GATE + 0.35, laneZ(u) - 0.1]];

/* ---- the solid things: [x0, x1, y0, y1, z0, z1]. bars: what a walker meets; no tops to step on to */
export function solids(V) {
  const S = [], H = 3.9, s = (x0, x1, z0, z1, y1 = H, y0 = 0) => S.push([x0, x1, y0, y1, z0, z1]);
  s(0.4, FACE, 17, 39); s(0.4, SHOPX, 16.8, 17.02); s(SHOPX - 0.08, SHOPX + 0.08, 11.85, SHOPDOOR[0]); s(SHOPX - 0.08, SHOPX + 0.08, SHOPDOOR[1], 17.02);
  for (let u = 0; u <= AXES; u++) { const z = laneZ(u) + PITCH / 2; s(FACE, GATE, z - 0.05, z + 0.05, 3); if (u && u < AXES) s(8.7, 10.7, z - 0.09, z + 0.09, 1.1); }
  for (let u = 0; u < AXES; u++) { const z = laneZ(u); for (const k of [-1, 1]) s(GATE - 0.05, GATE + 0.05, Math.min(z + k * 0.62, z + k * 1.8), Math.max(z + k * 0.62, z + k * 1.8), 1.08); s(RACK.x - 0.45, RACK.x + 0.45, z + 1.56, z + 1.76, 1.9);
    s(TABLE[0] - 0.33, TABLE[0] + 0.33, z + TABLE[1] - 0.33, z + TABLE[1] + 0.33, 1.06); for (const q of AXE_SPOTS) if (q.sit) s(q.at[0] - 0.17, q.at[0] + 0.17, z + q.at[1] - 0.17, z + q.at[1] + 0.17, STOOL); }
  s(12.9, 30.9, 38.55, 39); for (let u = AXES; u <= UNITS; u++) { const x = ocheX(u) - DPITCH / 2; s(x - 0.06, x + 0.06, 36.9, 39, 2.5); }
  for (let u = AXES; u < UNITS; u++) { const x = ocheX(u); s(x + DTABLE[0] - 0.33, x + DTABLE[0] + 0.33, DTABLE[1] - 0.33, DTABLE[1] + 0.33, 1.06); for (const q of DART_SPOTS) if (q.sit) s(x + q.at[0] - 0.17, x + q.at[0] + 0.17, q.at[1] - 0.17, q.at[1] + 0.17, STOOL); }
  s(DESK.x0, DESK.x1, DESK.z0, DESK.z1, 1.08); s(SIGNWALL.x0, SIGNWALL.x1, SIGNWALL.z, 29.2);
  for (const [x, z] of SOFAS) { for (const k of [-1, 1]) s(x + k * 1.12 - 0.36, x + k * 1.12 + 0.36, z - 1.08, z + 1.08, 0.85); s(x - 0.24, x + 0.24, z - 0.55, z + 0.55, 0.42); }
  const B = BAR; s(B.x0, B.x1, B.z0, B.z0 + B.d, 1.1); s(B.x0, B.x1, B.z1 - B.d, B.z1, 1.1); s(B.x0, B.x0 + B.d, B.z0, B.z1, 1.1); s(B.x1 - B.d, B.x1, B.z0, B.gap[0], 1.1); s(B.x1 - B.d, B.x1, B.gap[1], B.z1, 1.1); s(...B.unit, 2.1); for (const [x, z] of BARSTOOLS) s(x - 0.17, x + 0.17, z - 0.17, z + 0.17, STOOL);
  s(BRIEF.x - 1.0, BRIEF.x + 1.0, 16.6, 16.9, 2.6); for (const x of [32.45, 33.35]) s(x - 0.4, x + 0.4, 16.6, 17.1, 1.95);        // the briefing's board; the lockers beside it
  for (const z of [15.2, 17.6, 20.0]) s(49.62, 50.2, z - 1.05, z + 1.05, 1.95); s(48.6, 49.0, 15.6, 19.6, 0.46);                        // the lockers on the east wall and their bench
  s(3.9, 6.5, 16.22, 16.8, 0.96); s(7.6, 9.7, 16.25, 16.8, 1.7); s(1.0, 2.6, 15.7, 16.5, 0.9);                                           // the shop: bench, the stack of new blocks, the grinding wheel
  for (const [x, z] of PARTY) { s(x - 1.6, x + 1.6, z - 0.4, z + 0.4, 0.78); for (const k of [-1, 1]) s(x - 1.5, x + 1.5, z + k * 0.78 - 0.16, z + k * 0.78 + 0.16, 0.46); }
  s(TROPHY[0] - 0.62, TROPHY[0] + 0.62, TROPHY[1] - 0.62, TROPHY[1] + 0.62, 1.9);
  for (const x of [12.9, 17.9, 23.4]) s(x - 0.15, x + 0.15, 16.65, 16.95); void V; return S;
}
// the raised strip the darts are thrown from behind
export const walk = Array.from({ length: 6 }, (_, k) => ({ rect: [ocheX(k + AXES) - 0.6, ocheX(k + AXES) + 0.6, 35.2, OCHE], y: 0.012 }));
