// THE CROOKED STOOL: where everything stands. Pure. Metres; x across the lot, y up from the cellar's floor, z away from the street (0 the building's front).
export const W = 11.4, D = 22.4, STREET = 3.9, SPRING = 2.58, RISE = 0.34;        // the pavement is STREET over the cellar's floor; the little brick vaults spring at SPRING
export const STAIR = { x0: 0.12, x1: 1.72, top: 1.5, n: 21, tread: 0.28 }; STAIR.bottom = STAIR.top + (STAIR.n - 1) * STAIR.tread; STAIR.mid = (STAIR.x0 + STAIR.x1) / 2;
export const WALL = 3.4;                                                         // the brick wall behind the stage
export const STAGE = { x0: 4.3, x1: 8.5, z0: WALL, z1: 5.75, h: 0.3, mic: [6.35, 5.0], stool: [7.15, 4.45], step: [8.75, 4.5] };
export const GREEN = { x0: 8.3, x1: W, z0: 0.35, z1: 3.2, door: [9.0, 9.8] };      // the green room, the size of a cupboard
export const COLS = [2.95, 5.15, 7.35, 9.55], ROWS = [6.95, 8.57, 10.19, 11.81, 13.43, 15.05, 16.67], TABLE_R = 0.31;
export const AISLE = [1.12, 10.95], CROSS = 18.25, gapOf = z => z + 1.1;
export const BAR = { x0: 2.2, x1: 8.2, z0: 19.85, z1: 20.5, h: 1.1, back: 21.85, stools: [2.75, 3.47, 4.19, 4.91, 5.63, 6.35, 7.07, 7.79], stoolZ: 19.42, pick: [1.75, 20.15] };
export const BOOTH = { x0: 9.35, x1: 11.25, z0: 18.95, z1: 20.7, at: [10.3, 20.3] };
export const HOST = { x: 0.52, z: 8.95, stop: [1.1, 8.0] };                       // the host's stand, and where a party stops at it
// the tables: 28 of four, the front row first and the middle of a row before its ends
export const TABLES = ROWS.flatMap((z, r) => COLS.map((x, c) => ({ id: r * 4 + c, r, c, x, z })));
const turn = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
export const SEATS = TABLES.flatMap(t => [[-0.37, 0.62], [0.37, 0.62], [-0.74, 0.1], [0.74, 0.1]].map(([dx, dz], k) => { const x = t.x + dx, z = t.z + dz; let yaw = turn(x, z, (STAGE.mic[0] + t.x) / 2, STAGE.mic[1] - 0.6); return { id: t.id * 4 + k, table: t.id, x, z, y: 0.45, yaw, gap: gapOf(t.z), kind: 'chair' }; }))
  .concat(BAR.stools.map((x, i) => ({ id: 112 + i, table: null, x, z: BAR.stoolZ, y: 0.76, yaw: turn(x, BAR.stoolZ, STAGE.mic[0], STAGE.mic[1]), gap: CROSS, kind: 'stool' })));
export const CAPACITY = SEATS.length;                                            // 120
// the way between two places [x, z, gap]: out to the row's gap, along to the nearer aisle, down it, in again. No table is ever in it
export function route(a, b) {
  const [ax, az, ag] = a, [bx, bz, bg] = b, P = []; if (ag === bg) { P.push([ax, 0, ag], [bx, 0, bg], [bx, 0, bz]); return P; }
  const side = Math.abs(ax - AISLE[0]) + Math.abs(bx - AISLE[0]) <= Math.abs(ax - AISLE[1]) + Math.abs(bx - AISLE[1]) ? AISLE[0] : AISLE[1]; P.push([ax, 0, ag], [side, 0, ag], [side, 0, bg], [bx, 0, bg], [bx, 0, bz]); void az; return P;
}
export const DOOR_IN = [STAIR.mid, STREET, 0.35], stairDown = [[STAIR.mid + 0.32, STREET, STAIR.top - 0.1], [STAIR.mid + 0.32, 0, STAIR.bottom + 0.15]], stairUp = [[STAIR.mid - 0.32, 0, STAIR.bottom + 0.15], [STAIR.mid - 0.32, STREET, STAIR.top - 0.1], [STAIR.mid, STREET, 0.35]];
export const MOUTH = [AISLE[0], 7.75, 7.75];                                     // the stair's foot, on the left aisle
// what nobody can stand in: [x0, x1, y0, y1, z0, z1]
export const SOLIDS = (() => {
  const S = [], b = (...q) => S.push(q), H = 6.6; b(-0.4, 0.1, -0.2, H, -0.4, D + 0.4); b(W, W + 0.4, -0.2, H, -0.4, D + 0.4); b(-0.4, W + 0.4, -0.2, H, D, D + 0.4); b(-0.4, W + 0.4, -0.2, H, -0.45, -0.02); b(1.72, 1.92, -0.2, H, 0, STAIR.bottom); b(1.9, GREEN.door[0], -0.2, H, WALL - 0.22, WALL); b(GREEN.door[1], W, -0.2, H, WALL - 0.22, WALL); b(GREEN.x0 - 0.12, GREEN.x0, 0, 3, 0, WALL);
  b(STAGE.x0, STAGE.x1, -0.2, STAGE.h, STAGE.z0, STAGE.z1); for (const t of TABLES) b(t.x - 0.27, t.x + 0.27, 0, 0.74, t.z - 0.27, t.z + 0.27); b(BAR.x0, BAR.x1, 0, BAR.h, BAR.z0, BAR.z1); b(BAR.x0 - 0.1, BAR.x1, 0, 2.5, BAR.back, D); b(BOOTH.x0, BOOTH.x1, 0, 1.12, BOOTH.z0, BOOTH.z0 + 0.62); b(HOST.x - 0.27, HOST.x + 0.27, 0, 1.12, HOST.z - 0.62, HOST.z - 0.25); return S;
})();
// the floor under a point near height y: the stair, the stage, its step, the cellar
export function ground(x, z, y) {
  if (x < 1.72 && z < STAIR.bottom) { if (z < STAIR.top) return STREET; const k = Math.min(STAIR.n - 1, Math.floor((z - STAIR.top) / STAIR.tread) + 1); return STREET * (1 - k / STAIR.n) - (k === STAIR.n - 1 ? 0 : 0); }
  if (x > STAGE.x0 && x < STAGE.x1 && z > STAGE.z0 && z < STAGE.z1) return STAGE.h; if (x >= STAGE.x1 && x < STAGE.x1 + 0.42 && z > 4.1 && z < 4.95) return 0.15; void y; return 0;
}
export const inRoom = (x, z) => x > 0.1 && x < W && z > 0 && z < D;
