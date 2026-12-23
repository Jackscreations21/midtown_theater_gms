// WHERE EVERYTHING IS on the bowling floor (the floor's frame of venue.json: x east, z away from the street), and the ways people walk. Pure.
// The lanes run WEST: a lane's own frame (physics.js: +Z down the lane, +X to the bowler's left) sits at x = FOUL - Z, y = DECK + Y, z = laneZ(unit) + X.
import { L } from './physics.js';
export const FOUL = 23.0, DECK = 0.27, PITCH = 1.8, LANES = 12, APPROACH = 4.6, STEP_X = 31.0;
export const laneZ = u => 38.0 - PITCH * u;                                     // lane 1 (unit 0) is the bowler's leftmost
export const X = Z => FOUL - Z;
export const pairZ = p => 37.1 - 3.6 * p, side = u => u % 2 ? 1 : -1;            // the ball return stands between a pair; side: which way it is from this lane (floor z)
export const xEnd = X(L.deckEnd), xPit = X(L.curtain), MASK = 5.35;              // the masks' face
export const RETURN = { x0: 25.95, x1: 27.75, half: 0.24 };                      // the ball return on the approach
export const SEATS = { x: [28.98, 29.56, 30.14], z: 0.63, y: DECK + 0.44, x0: 28.68, x1: 30.44 };
export const COUNTER = { x0: 40.2, x1: 49.3, z0: 18.95, z1: 19.6 }, BAR = { x: 43.6, z0: 23.2, z1: 28.4, d: 0.62 };
export const DOOR = [22.95, 23.95], WALLZ = 17.02;                               // the way through to the machines
export const ISLES = [40.6, 43.2, 45.8, 48.4].flatMap(x => [4.9, 7.9, 10.9].map(z => [x, z]));   // the lounge: twelve double seats, one a lane
export const TABLES = [[36.6, 23.6], [36.6, 26.6], [39.3, 23.6], [39.3, 26.6]];
export const height = (x, z) => x > STEP_X + 0.32 || (z < WALLZ + 0.1 && (x < DOOR[0] - 0.02 || z < WALLZ - 0.3)) || x < 1.7 ? 0 : x > STEP_X ? DECK * (1 - (x - STEP_X) / 0.32) : z < WALLZ + 0.1 ? DECK * Math.min(1, Math.max(0, (z - WALLZ + 0.3) / 0.4)) : DECK;
export const seat = (u, s) => { const k = s % 2 ? 1 : -1; return { x: SEATS.x[2 - (s >> 1)], z: laneZ(u) + k * SEATS.z, y: SEATS.y, yaw: k > 0 ? Math.PI : 0 }; };
export const isle = (u, s) => { const [x, z] = ISLES[u], k = s % 2 ? 1 : -1; return { x: x + 0.56 * ((s >> 1) - 1), z: z + 0.27 * k, y: 0.45, yaw: k > 0 ? 0 : Math.PI, out: z + 0.78 * k }; };
export const shoe = (u, i) => [40.62 + 0.74 * u, 18.4 - 0.62 * i];
export const barSpot = k => [BAR.x - 0.62, BAR.z0 + 0.45 + 0.62 * (k % 8)];
export const pick = u => [26.9, laneZ(u) + side(u) * 0.36];
export const spine = 32.75;
// ways: from the lounge or the counter to a lane's settee, and to the bar
export const toSpine = z => [[38.7, 17.35], [35.2, 17.5], [spine, 18.2], [spine, z]];
export const lanePath = u => [...toSpine(laneZ(u)), [31.5, laneZ(u)]];
export const barPath = (u, k) => { const [x, z] = barSpot(k); return [[31.5, laneZ(u)], [spine, laneZ(u)], [spine, 22.1], [35.2, 22.1], [41.4, 22.1], [x - 0.5, z], [x, z]]; };
// the machine man
export const WALK = 1.02, BENCH = [5.2, 15.95], RACK = [11.2, 15.95], SHELF = [8.4, 15.95];
export const behind = u => [WALK, laneZ(u) - 0.35];
export const techPath = (a, b) => { const inA = a[1] < 17, inB = b[1] < 17, q = [WALK, 16.3]; return inA && inB || !inA && !inB ? [a, b] : [a, q, b]; };
export const len = P => { let s = 0; for (let i = 1; i < P.length; i++) s += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return s; };
export function along(P, d) { for (let i = 1; i < P.length; i++) { const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (d <= l || i === P.length - 1) { const k = l ? Math.min(1, d / l) : 1; return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * k, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * k, i]; } d -= l; } return [P[0][0], P[0][1], 1]; }
