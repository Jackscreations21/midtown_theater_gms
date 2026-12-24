// WHERE EVERYTHING IS in ELSEWHERE: the six bays, the spine bench down the middle, the pod, the cleaning counter, the ways people walk. Pure figures, no three.js.
// The room is venue.json's outline (x 7.3 to 18.2, z 29.4 to 39.0), the door in its street side at x 10.4. Bays 0, 1, 2 stand along the west wall from the front, 3, 4, 5 along the east.
// A bay has its own frame: f metres out from the room's middle line toward the bay's wall (its screen), l metres along the room from the bay's middle. A player faces the screen, +f.
export const X0 = 7.3, X1 = 18.2, Z0 = 29.4, Z1 = 39.0, H = 4.4, CX = 12.75, BAYS = 6, PITCH = 2.4, FRONT = 31.8;
export const V = 1.2, SLOT = 1200;
export const west = b => b < 3, row = b => b % 3, side = b => west(b) ? -1 : 1, zOf = b => FRONT + PITCH * (row(b) + 0.5), at = (b, f, l) => [CX + side(b) * f, zOf(b) + l], fwd = b => side(b) * Math.PI / 2;
// a yaw in the bay (0 at the screen, + to the player's right) as the building's yaw
export const yawOf = (b, q) => fwd(b) - q;
// a point of the game's floor (x to the player's right, z behind them), from a spot, as the bay's f and l. The right hand is -l in the west bays and +l in the east
export const fromGame = (b, f, l, x, z) => at(b, f - z, l + side(b) * x);
export const F = { spine: 0.40, seat: 0.25, up: 0.60, walk: 1.20, wait: 1.68, bench: 2.04, front: 2.38, rope: 2.66, pad: 2.78, wall: 5.45 };
export const PAD = [F.pad, 5.30, -1.08, 1.08];          // the soft floor: f from, to, l from, to
export const GATE = 0.40, DOCK = [2.43, 0.96], D = [2.43, 0.42];
// where a headset's player stands: 0 the far one, 1 the near one. On the plank both begin by the rope and go out along their own line
export const SPOTS = [[4.20, -0.50], [3.36, 0.50]], PLANK = [[3.24, -0.50], [3.24, 0.50]], PLANKL = 1.45;
export const spot = (h, game) => game === 'plank' ? PLANK[h] : SPOTS[h];
export const toSpot = (h, game) => { const s = spot(h, game); return h ? [[2.80, 0.34], s] : s[0] > 4 ? [[2.92, 0.12], [3.42, -0.18], s] : [[2.86, 0.06], s]; };
export const bench = i => [F.bench, -0.30 - 0.52 * i];    // two friends' seats, facing the screen
export const waitAt = k => [F.wait, 0.18 + 0.50 * k];
// the spine: four seats a bay, facing it
export const SPINE = [32.36, 38.04], seat = (b, i) => [CX + side(b) * F.seat, SPINE[0] + 0.22 + 1.89 * row(b) + 0.478 * i], seatUp = (b, i) => [CX + side(b) * F.up, seat(b, i)[1]];
export const walkX = b => CX + side(b) * F.walk;
/* the front: the door, the pod, the queue, the scores */
export const ENTRY = [10.4, 30.3], EXIT = [10.4, 30.3], CROSS = 31.98, DESK = { x: 15.35, z: 30.30, r: 0.62, host: [16.45, 30.30] };
export const ROPE = 30.33, queue = r => [14.42 - 0.62 * r, 29.95], linger = (b, i) => [11.80 + 0.50 * b + (i % 2 ? 0.22 : 0), 30.68 + 0.31 * i];
export const BOARD = { x: 13.1, y: 2.62, z: Z0 + 0.06 };
export const UV = { x: 7.62, z: 30.45, at: [8.45, 30.45] };
/* the hosts: each looks after two bays, the first of them first */
export const PAIRS = [[0, 1], [2, 5], [3, 4]], hostOf = b => PAIRS.findIndex(p => p.includes(b)), order = b => PAIRS[hostOf(b)].indexOf(b), HOME = [F.wait, -1.12];
export const home = b => at(b, ...HOME);
export function between(a, b) { if (side(a) === side(b)) return [[walkX(a), zOf(a) - 0.9], [walkX(b), zOf(b) - 0.9]]; return [[walkX(a), zOf(a) - 0.9], [walkX(a), 38.52], [walkX(b), 38.52], [walkX(b), zOf(b) - 0.9]]; }

export const len = p => { let s = 0; for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; };
/* solid things [x0, x1, y0, y1, z0, z1] */
export function solids() {
  const S = [[CX - F.spine, CX + F.spine, 0, 0.45, SPINE[0], SPINE[1]], [X0, 7.95, 0, 0.95, 29.6, 31.3]], box = (b, f0, f1, l0, l1, h) => { const a = at(b, f0, l0), c = at(b, f1, l1); S.push([Math.min(a[0], c[0]), Math.max(a[0], c[0]), 0, h, a[1], c[1]]); };
  for (let b = 0; b < BAYS; b++) { box(b, 1.86, 2.22, -1.10, -0.02, 0.45); box(b, 2.26, 2.60, 0.80, 1.12, 1.45); if (row(b) < 2) box(b, 2.55, 5.45, 1.15, 1.25, 1.2); }
  for (const s of [0, 1]) S.push(s ? [15.3, X1, 0, 2.6, 31.74, 31.84] : [X0, 10.2, 0, 2.6, 31.74, 31.84]);
  for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + (k + 0.5) / 6 * Math.PI, x = DESK.x + 0.3 - Math.cos(a) * 0.42, z = DESK.z + Math.sin(a) * 0.72; S.push([x - 0.13, x + 0.2, 0, 1.05, z - 0.2, z + 0.2]); }
  S.push([X1 - 0.5, X1, 0, 2.0, 29.55, 31.1]); return S;
}
