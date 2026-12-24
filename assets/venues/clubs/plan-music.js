// THE HUMMING WIRE: where everything stands. Pure. Metres; x across the lot, y up from the club's floor, z away from the street (0 the building's front).
export const W = 12.6, D = 24.4, STREET = 1.26, CEIL = 4.35;                      // half a floor down: seven steps inside the door
export const STAIR = { x0: 0.3, x1: 3.1, top: 1.5, n: 7, tread: 0.3 }; STAIR.bottom = STAIR.top + (STAIR.n - 1) * STAIR.tread; STAIR.mid = 1.7;
export const STAGE = { x0: 1.9, x1: 10.7, z0: 18.3, z1: 23.3, h: 0.9 }, RISER = { x0: 5.15, x1: 7.45, z0: 21.35, z1: 23.2, h: 0.28 };
export const WING = { door: [11.65, 24.0], steps: { x0: 10.7, x1: 11.6, z0: 20.6, z1: 21.6, n: 5 }, wait: [[11.95, 22.4], [12.2, 21.7], [11.95, 23.0], [12.2, 22.9], [11.95, 21.1], [12.2, 23.5]] };
export const COAT = { x0: 4.3, x1: 7.3, z: 2.0, stop: [5.8, 2.75], at: [5.8, 1.35] }, MERCH = { x0: 8.3, x1: 10.6, z: 1.55, stop: [9.4, 2.55], at: [9.4, 0.85] };
export const ID = { x: 0.62, z: 4.15, stop: [1.75, 4.1], at: [0.62, 4.75] };
export const DESK = { x0: 5.1, x1: 7.9, z0: 4.75, z1: 5.85, at: [6.2, 4.3], at2: [7.25, 4.35] };
export const BAR = { x0: 10.95, x1: 11.55, z0: 4.6, z1: 14.6, h: 1.12, back: 12.2, slots: Array.from({ length: 13 }, (_, i) => 5.1 + i * 0.75), slotX: 10.62 };
export const LANE = 9.95, CROSS = 3.6;                                            // the way along the bar; the way across by the door
export const BOOTHS = [6.4, 8.5, 10.6, 12.7].map((z, i) => ({ id: i, z, x0: 0.12, x1: 1.72 }));      // each: two benches, a table between them
const seats = BOOTHS.flatMap(b => [-1, 1].flatMap(s => [0.55, 1.2].map(x => ({ id: `b${b.id}${s}${x}`, booth: b.id, x, z: b.z + s * 0.62, y: 0.46, yaw: s < 0 ? 0 : Math.PI })))).map(s => ({ ...s, yaw: s.yaw + (s.yaw ? -0.45 : 0.25) }));
export const SEATS = seats, CAPACITY = 250;
// the floor: a loose grid of places to stand, the best first (near the stage, near the middle). j: how far each is off its place
export const SPOTS = (() => { const S = []; let k = 0; const h = n => { const q = Math.sin(n * 127.1 + 11.7) * 43758.5453; return q - Math.floor(q); }; for (let r = 0; r < 24; r++) { const z = 17.62 - r * 0.5; for (let c = 0; c < 14; c++) { const x = 2.72 + c * 0.52 + (r % 2) * 0.26 + (h(k * 3 + 1) - 0.5) * 0.16, z2 = z + (h(k * 3 + 2) - 0.5) * 0.14; k++; if (x > 9.45 || z2 < 6.5) continue; S.push({ id: S.length, x, z: z2, good: r * 0.5 + Math.abs(x - 6.3) * 0.42 }); } } return S.sort((a, b) => a.good - b.good); })();
export const DOOR_IN = [STAIR.mid, STREET, 0.35], down = [[STAIR.mid + 0.5, STREET, STAIR.top - 0.1], [STAIR.mid + 0.5, 0, STAIR.bottom + 0.2]], up = [[STAIR.mid - 0.5, 0, STAIR.bottom + 0.2], [STAIR.mid - 0.5, STREET, STAIR.top - 0.1], [STAIR.mid, STREET, 0.35]];
export const SOLIDS = (() => {
  const S = [], b = (...q) => S.push(q), T = 5; b(-0.4, 0.05, -0.2, T, -0.4, D + 0.4); b(W, W + 0.4, -0.2, T, -0.4, D + 0.4); b(-0.4, W + 0.4, -0.2, T, D, D + 0.4); b(-0.4, W + 0.4, -0.2, T, -0.45, -0.02); b(3.2, 3.36, -0.2, T, 0, STAIR.bottom); b(-0.1, 0.3, -0.2, 2.3, 1.5, STAIR.bottom);
  b(COAT.x0, COAT.x1, 0, 1.1, COAT.z - 0.3, COAT.z + 0.3); b(COAT.x0 - 0.12, COAT.x0, 0, T, 0, COAT.z + 0.3); b(COAT.x1, COAT.x1 + 0.12, 0, T, 0, COAT.z + 0.3); b(MERCH.x0, MERCH.x1, 0, 0.8, MERCH.z - 0.35, MERCH.z + 0.35); b(ID.x - 0.3, ID.x + 0.3, 0, 1.1, ID.z - 0.22, ID.z + 0.22);
  b(DESK.x0, DESK.x1, 0, 1.15, DESK.z0, DESK.z1); b(BAR.x0, BAR.x1, 0, BAR.h, BAR.z0, BAR.z1); b(BAR.back, W, 0, 2.6, BAR.z0 - 0.2, BAR.z1 + 0.2); for (const q of BOOTHS) { b(q.x0, 1.62, 0, 0.75, q.z - 0.26, q.z + 0.26); b(q.x0, 1.74, 0, 1.25, q.z - 1.08, q.z - 0.94); } b(0.12, 1.74, 0, 1.25, 13.62, 13.76);
  b(STAGE.x0, STAGE.x1, -0.2, STAGE.h, STAGE.z0, STAGE.z1); b(RISER.x0, RISER.x1, 0, STAGE.h + RISER.h, RISER.z0, RISER.z1); b(0.75, 1.75, 0, 3.0, 17.6, 18.5); b(10.85, 11.5, 0, 3.0, 17.6, 18.5); b(0, STAGE.x0, 0, T, 19.0, 19.12); return S;
})();
export function ground(x, z, y) {
  if (z < STAIR.bottom && x < 3.2) { if (z < STAIR.top) return STREET; const k = Math.min(STAIR.n - 1, Math.floor((z - STAIR.top) / STAIR.tread) + 1); return STREET * (1 - k / STAIR.n); } const Q = WING.steps; if (x > Q.x0 && x < Q.x1 + 0.2 && z > Q.z0 && z < Q.z1) return STAGE.h * Math.max(0, Math.min(1, (Q.x1 + 0.2 - x) / 1.0)); void y;
  if (x > RISER.x0 && x < RISER.x1 && z > RISER.z0 && z < RISER.z1) return STAGE.h + RISER.h; if (x > STAGE.x0 && x < STAGE.x1 && z > STAGE.z0 && z < STAGE.z1) return STAGE.h; return 0;
}
// the ways: out to the lane by the bar, along it, in again; the booths by the lane on their own side
export function route(a, b) { const LX = 2.12, P = [], booth = p => p[0] < 1.8 && p[1] > 5.2 && p[1] < 14, ent = p => { if (booth(p)) { P.push([LX, 0, p[1] > 13 ? 13.4 : p[1]]); return LX; } if (p[1] < CROSS + 0.8) { P.push([p[0], 0, CROSS]); return 'x'; } P.push([LANE, 0, p[1]]); return LANE; };
  const A = ent(a), Q = P.slice(); P.length = 0; const B = ent(b), R = P.slice().reverse(), out = Q; if (A === B && A !== 'x') { out.push(...R, [b[0], 0, b[1]]); return out; } const cross = z => [z, 0, CROSS]; if (A !== 'x') out.push(cross(A)); if (B !== 'x') out.push(cross(B)); out.push(...R, [b[0], 0, b[1]]); return out; }
export const MOUTH = [2.2, CROSS];
// where each of the band stands (they look down the room, toward −z)
export const PLACES = { drums: [6.3, 22.55, STAGE.h + RISER.h], bass: [3.75, 20.9, STAGE.h], guitar: [8.75, 20.55, STAGE.h], guitar2: [4.35, 19.9, STAGE.h], keys: [2.95, 21.9, STAGE.h], sax: [9.55, 21.75, STAGE.h], trumpet: [8.15, 21.35, STAGE.h], voice: [6.3, 19.35, STAGE.h] };
export const inRoom = (x, z) => x > 0.05 && x < W && z > 0 && z < D;
