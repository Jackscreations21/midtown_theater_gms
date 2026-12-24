// THE HOTEL FLOORS: the rooms and corridors that fit any of the tower's three floors. Pure: no three.js (the books count the rooms from it too).
//   layout(T, tier) → { rooms: [{ i, n, a, o, w, d: [depth at its start, at its end], door, size, way: [[x, z] …] }], walls, corridors, core, lobby, desk, nook, cupboard, columns }
// The building's frame, metres. A room's own frame: x along the corridor wall from its corner o, z into the room, y up; turned by yaw. docs/trapdoor/hotel.md.
import { wallAt, CORE } from '../plan.js';
const W = 0.12, S0 = 0.291304, C = 1 / Math.hypot(1, S0), S = S0 * C;      // a partition; the street's slant
const SET = [ { D: 7.0, cor: 1.74, sA: 5.0, xB: 3.2, room: 4.15 }, { D: 6.0, cor: 1.64, sA: 9.8, xB: 3.2, room: 4.0 }, { cor: 1.65, xB: 2.6, room: 4.7, xS: 9.4, roomS: 4.2 } ];
export function layout(T, tier) {
  const t = T.tiers[tier], Q = SET[tier], x1 = t.x1 - wallAt, z1 = t.z1 - wallAt, f0 = T.zs(0) + t.front, rooms = [], walls = [], cz = CORE.door.z, add = (o, n, w, d, way, run) => rooms.push({ i: rooms.length, o, n, a: [n[1], -n[0]], yaw: Math.atan2(n[0], n[1]), w, d: Array.isArray(d) ? d : [d, d], doorX: 0.95, way, run });
  const seg = (a, b, y0 = 0, y1 = 9) => walls.push([a[0], a[1], b[0], b[1], y0, y1]), at = (r, x, z) => [r.o[0] + r.a[0] * x + r.n[0] * z, r.o[1] + r.a[1] * x + r.n[1] * z], out = { tier, rooms, walls, at, H: 2.55 };
  const front = (s, d) => [s * C + d * S, f0 - s * S + d * C];      // s metres along the street wall, d in from it
  if (tier < 2) {
    const cb = z1 - Q.D, bm = cb - Q.cor / 2, dA = wallAt + Q.D, sm = dA + Q.cor / 2, xE = x1 - Q.D, cm = xE - Q.cor / 2, far = x => f0 + (dA + Q.cor) / C - S0 * x, sEnd = (x1 - dA * S) / C, nB = Math.floor((x1 - Q.xB) / Q.room), wB = (x1 - Q.xB) / nB, nA = Math.floor((sEnd - Q.sA) / Q.room), wA = (sEnd - Q.sA) / nA, zE0 = far(xE) + 0.1, zE1 = cb - Q.cor, nE = Math.max(1, Math.floor((zE1 - zE0) / 3.3)), wE = (zE1 - zE0) / nE;
    const start = [1.6, cz], turn = [Q.xB + 1.2, bm], hinge = front(Q.sA - 1.4, sm);
    for (let i = 0; i < nB; i++) { const x = Q.xB + i * wB; add([x, cb], [0, 1], wB, Q.D, [start, turn, [x + 0.95, bm]], 'back'); }
    for (let i = 0; i < nE; i++) { const z = zE1 - i * wE; add([xE, z], [1, 0], wE, Q.D, [start, turn, [cm, bm], [cm, z - 0.95]], 'east'); }
    for (let i = nA - 1; i >= 0; i--) { const s = Q.sA + (i + 1) * wA; add(front(s, dA), [-S, -C], wA, Q.D, [start, hinge, front(s - 0.95, sm)], 'street'); }
    const v = (zE1 - f0 - (dA + Q.cor) / C) / -S0, core = [[v, zE1], [cm - Q.cor / 2, zE1], [cm - Q.cor / 2, far(cm - Q.cor / 2)]];      // the wedge in the middle: its point, two corners
    Object.assign(out, { core, corridors: [[[Q.xB - 1.2, bm], [x1, bm]], [front(Q.sA - 1.6, sm), front(sEnd - 0.2, sm)], [[cm, bm], [cm, far(cm) - 0.8]]], cor: Q.cor, nook: { p: [cm - Q.cor / 2 - 3.4, zE1], n: [0, -1], w: 2.4, d: 1.5 }, cupboard: { p: [cm - Q.cor / 2 - 7.2, zE1], n: [0, -1] }, exit: { p: [cm - Q.cor / 2, (zE1 + far(cm)) / 2], n: [-1, 0] }, lobby: [[0.02, f0 + 0.4], front(Q.sA, wallAt), front(Q.sA, dA), front(Q.sA, dA + Q.cor), [Q.xB, zE1], [Q.xB, cb], [0.02, cb]], end: cb });
    const k = out.nook, a = k.p[0], b = a + k.w; seg(core[0], [a, zE1]); seg([b, zE1], core[1]); seg([a, zE1], [a, zE1 - k.d]); seg([a, zE1 - k.d], [b, zE1 - k.d]); seg([b, zE1 - k.d], [b, zE1]); seg(core[1], core[2]); seg(core[2], core[0]); seg([0, cb], [Q.xB, cb]); seg(front(Q.sA, wallAt), front(Q.sA, dA)); out.linen = [[0.36, cb], [Q.xB, cb], [Q.xB, z1], [0.36, z1]]; out.desk = { at: tier ? [6.6, f0 - S0 * 6.6 + 1.7] : [2.9, f0 - S0 * 2.9 + 2.3], yaw: Math.atan2(S, C) };
  } else {
    const cb = cz + Q.cor / 2 - 0.05, cs = cb - Q.cor, bm = (cb + cs) / 2, nB = Math.floor((x1 - Q.xB) / Q.room), wB = (x1 - Q.xB) / nB, start = [1.4, cz], nS = Math.floor((x1 - Q.xS) / Q.roomS), wS = (x1 - Q.xS) / nS, dep = x => cs - (f0 - S0 * x + wallAt / C);
    for (let i = 0; i < nB; i++) { const x = Q.xB + i * wB; add([x, cb], [0, 1], wB, z1 - cb, [start, [x + 0.95, bm]], 'back'); }
    for (let i = nS - 1; i >= 0; i--) { const x = Q.xS + (i + 1) * wS; add([x, cs], [0, -1], wS, [dep(x), dep(x - wS)], [start, [x - 0.95, bm]], 'street'); }
    Object.assign(out, { core: null, corridors: [[[Q.xB - 1, bm], [x1, bm]]], cor: Q.cor, nook: { p: [Q.xS - 2.6, cs], n: [0, -1], w: 1.9, d: 1.2 }, cupboard: { p: [1.4, cb], n: [0, 1] }, exit: null, lobby: [[0.02, f0 + 0.4], [Q.xS - 2.7, f0 + 0.4 - S0 * (Q.xS - 2.7)], [Q.xS - 2.7, cs], [Q.xB, cb], [0.02, cb]], end: cb }); const a = Q.xS - 2.6, b = a + 1.9; seg([0, cb], [Q.xB, cb]); seg([a, cs], [a, cs - 1.2]); seg([a, cs - 1.2], [b, cs - 1.2]); seg([b, cs - 1.2], [b, cs]); seg([b, cs], [Q.xS, cs]); seg([Q.xS, cs], [Q.xS, cs - dep(Q.xS)]); seg([a - 0.1, cs], [a, cs]); seg([a - 0.1, cs], [a - 0.1, cs - dep(a)]); out.linen = [[0.36, cb], [Q.xB, cb], [Q.xB, z1], [0.36, z1]]; out.desk = { at: [3.4, f0 - S0 * 3.4 + 1.25], yaw: Math.atan2(S, C) }; }
  // the rooms' walls, their doors left out; sizes by floor area
  for (const r of rooms) { const w = r.w, dx = r.doorX; seg(at(r, 0, 0), at(r, dx - 0.46, 0)); seg(at(r, dx + 0.46, 0), at(r, w, 0)); seg(at(r, 0, 0), at(r, 0, r.d[0])); seg(at(r, w, 0), at(r, w, r.d[1])); seg(at(r, 0, r.d[0]), at(r, w, r.d[1])); r.door = at(r, dx, 0); r.area = w * (r.d[0] + r.d[1]) / 2; r.size = r.area < 22 ? 'small' : r.area > 32.1 ? 'large' : 'usual'; r.way.push(r.door); }
  out.W = W; return out;
}
export const roomNo = (level, i) => level * 100 + i + 1;
