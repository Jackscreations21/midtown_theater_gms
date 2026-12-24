// THE STANDS: where each one is, which way it faces, its lanes, its tables. Pure numbers (node runs it too).
// Each lobby has a plan of its own (metres on the floor), carried to the world by toW: the Midtown's is the world's x and z; the Van Wezel's two side foyers
// are the page's own side frames (a along the side wall towards the stage, d out from it: midtown.html vwfFrame); Carol Morsani's is the hall's own frame.
// A stand: at, the middle of its counter's customer face; out, the way it faces; al, the way its lanes are counted; w wide; deep, from the customer face back
// to its last piece. lanes: how far along each server stands; collect: the window where interval orders wait; slots: how many stand in a lane.
import { mirrorOf, turnOf } from './maths.js';
export const FLOOR = { midtown: 0.875, vwR: 0.875, vwL: 0.875, cm: 3.2 };
export const SLOT = 0.62, HEAD = 0.42;                                   // between two in a lane; from the counter to the one being served
const S = (id, lobby, kind, at, out, al, w, deep, lanes, o = {}) => ({ id, lobby, kind, at, out, al, w, deep, lanes, slots: 5, exit: 1, staffAt: 0.85, houses: [], ...o });
export const STANDS = [
  // THE MIDTOWN (house 1 to the west of x 10.1, Theatre 2 to the east; the middle bay's house-side wall had two posters each side of the founders' wall)
  S('mid-bar-e', 'midtown', 'bar', [27.4, -18.8], [-1, 0], [0, 1], 4.2, 2.6, [-0.55, 0.55, 1.6], { over: 'midtown-bar', name: 'The Fly Floor Bar', slots: 3, houses: ['t2', 'h1'], gate: 1, why: 'the bar that was there, at the end of the room past Theatre 2, now worked' }),
  S('mid-bar-w', 'midtown', 'bar', [7.6, -16.86], [0, -1], [1, 0], 2.8, 1.74, [-0.62, 0.62], { name: "The Founders' Bar", collect: null, houses: ['h1', 't2'], gate: 1, why: 'against the house-side wall between house 1\'s left-hand door and the founders\' wall: nobody\'s way in or out passes there' }),
  S('mid-sweets', 'midtown', 'sweets', [12.72, -16.86], [0, -1], [1, 0], 2.8, 1.74, [-0.62], { name: 'Sweets and Interval Orders', collect: 0.72, houses: ['h1', 't2'], gate: -1, why: 'the same place on Theatre 2\'s side of the founders\' wall' }),
  S('mid-merch-h1', 'midtown', 'merch', [4.7, -20.42], [0, 1], [1, 0], 2.4, 1.7, [-0.5, 0.62], { show: 'h1', slots: 3, houses: ['h1'], gate: -1, staffAt: 0.82, name: 'Hamilton', why: 'on the entrance wall just east of house 1\'s street doors, off the way to its left-hand door; the shallow cabinet west of the doors stays as it was (a stand there would shut the only way round the projection stair)' }),
  S('mid-merch-t2', 'midtown', 'merch', [23.85, -20.42], [0, 1], [1, 0], 2.8, 1.7, [-0.05, 0.95], { over: 'midtown-merch', show: 't2', slots: 2, houses: ['t2'], exit: -1, gate: 1, staffAt: 0.82, name: "The Heist at Pemberton's", why: 'round the shallow cabinet just east of Theatre 2\'s street doors: passed on the way in and on the way out' }),
  // THE VAN WEZEL (each side foyer its bar; the merchandise table is house left's)
  S('vw-bar-r', 'vwR', 'bar', [-24, 6.15], [0, 1], [1, 0], 5.0, 2.32, [0.2, 1.25, 2.3], { over: 'vw-bar', name: 'The Shell Bar', collect: 3.15, slots: 4, houses: ['vw'], gate: 1, staffAt: 0.95, why: 'the bar that was there, house right, now worked' }),
  S('vw-bar-l', 'vwL', 'bar', [-24, 6.15], [0, 1], [1, 0], 5.0, 2.32, [0.2, 1.25, 2.3], { over: 'vw-bar', name: 'The Bayfront Bar', collect: 3.15, slots: 4, houses: ['vw'], gate: 1, staffAt: 0.95, why: 'the bar that was there, house left, now worked' }),
  S('vw-merch', 'vwL', 'merch', [-17, 6.62], [0, 1], [1, 0], 3.34, 1.9, [-0.75, 0.75], { over: 'vw-merch', show: 'vw', slots: 3, houses: ['vw'], gate: 1, staffAt: 1.0, name: 'The Understudy', why: 'the merchandise table that was there, house left beside the bar' }),
  // CAROL MORSANI HALL (its audience crosses the whole floor: each stands between the ways from the street doors to the doorways and the stairs)
  S('cm-cafe', 'cm', 'bar', [0, -64.6], [0, -1], [1, 0], 9.0, 1.5, [-4.0, -2.9, 2.9, 4.0], { over: 'cm-cafe', name: "Maestro's Cafe", collect: 0, slots: 5, houses: ['cm'], gate: 1, staffAt: 1.45, why: 'the counter that was there, before the middle stair, now worked' }),
  S('cm-bar-w', 'cm', 'bar', [-22.6, -58.6], [0, -1], [1, 0], 4.4, 2.5, [-1.4, 0, 1.4], { name: 'The Riverside Bar', houses: ['cm'], gate: 1, why: 'on the open floor west of the way from the house-right street doors to the west stair' }),
  S('cm-bar-e', 'cm', 'bar', [19.4, -58.6], [0, -1], [1, 0], 4.4, 2.5, [-1.4, 0, 1.4], { name: 'The Palm Bar', houses: ['cm'], gate: -1, why: 'its pair on the east side, clear of the ways from the house-left street doors' }),
  S('cm-merch', 'cm', 'merch', [7.0, -55.0], [0, -1], [1, 0], 3.4, 2.3, [-0.85, 0.85], { show: 'cm', slots: 3, houses: ['cm'], gate: 1, name: 'Beetlejuice', why: 'behind the east column, between the way to the middle stair and the way to the orchestra doors' }),
  S('cm-sweets', 'cm', 'sweets', [-6.4, -55.0], [0, -1], [1, 0], 3.0, 2.1, [-0.7, 0.7], { slots: 3, houses: ['cm'], gate: -1, name: 'Sweets', why: 'behind the west column, the merchandise stand\'s pair' }),
];
export const BY = Object.fromEntries(STANDS.map(s => [s.id, s]));
// the small standing tables, where they are out of every way (plan)
export const TABLES = { midtown: [[10.1, -19.6], [2.6, -20.9], [18.2, -20.9]], vwR: [[-19.4, 9.0], [-21.4, 9.9]], vwL: [[-19.3, 9.0], [-22.9, 10.1]], cm: [[-25.4, -63.2], [-20.6, -64.0], [22.6, -63.2], [17.6, -64.0], [-18.0, -52.0], [18.0, -52.0]] };
export const TABLE_R = 0.34;
// a lane's points on the plan: k metres out from the counter's face
export const lanePt = (s, along, k) => [s.at[0] + s.al[0] * along + s.out[0] * k, s.at[1] + s.al[1] * along + s.out[1] * k];
export const mouthK = s => HEAD + SLOT * s.slots + 0.45;
export const lanesOf = s => s.collect === undefined || s.collect === null ? s.lanes : s.lanes.concat(s.collect);
// what stands on the floor, as rectangles on the plan [x0, z0, x1, z1]: the counter and all behind it
export function footprint(s, grow = 0) {
  const p = [lanePt(s, -s.w / 2 - grow, grow), lanePt(s, s.w / 2 + grow, -s.deep - grow)];
  return [Math.min(p[0][0], p[1][0]), Math.min(p[0][1], p[1][1]), Math.max(p[0][0], p[1][0]), Math.max(p[0][1], p[1][1])];
}
// where its lanes stand and pass: nobody of the audience waits here for anything else
export function laneArea(s, grow = 0.2) {
  const L = lanesOf(s), a = Math.min(...L, ...L.map(q => q + s.exit * 0.55)) - grow, b = Math.max(...L, ...L.map(q => q + s.exit * 0.55)) + grow, p = [lanePt(s, a, 0), lanePt(s, b, mouthK(s) - 0.2)];
  return [Math.min(p[0][0], p[1][0]), Math.min(p[0][1], p[1][1]), Math.max(p[0][0], p[1][0]), Math.max(p[0][1], p[1][1])];
}
export const inRect = (r, x, z, g = 0) => x > r[0] - g && x < r[2] + g && z > r[1] - g && z < r[3] + g;
export const standsIn = lobby => STANDS.filter(s => s.lobby === lobby);
// may somebody of the audience stand at plan (x, z) for something else? (not in a stand, its lanes or a table)
export function keep(lobby, x, z) {
  for (const s of STANDS) if (s.lobby === lobby && (inRect(footprint(s), x, z, 0.3) || inRect(laneArea(s), x, z))) return false;
  return !(TABLES[lobby] || []).some(t => Math.hypot(t[0] - x, t[1] - z) < TABLE_R + 0.3);
}
// new pieces that stand on the floor and are not in the walk's grid already: [x0, z0, x1, z1, height]
export function solids(lobby) {
  const out = []; for (const s of standsIn(lobby)) { if (/-bar$|cafe|vw-merch/.test(s.over || '')) continue;
    const f = footprint(s), t = s.kind === 'merch' && s.over ? s.deep : s.deep, p = (a, b, k0, k1, h) => { const u = lanePt(s, a, -k0), v = lanePt(s, b, -k1); out.push([Math.min(u[0], v[0]), Math.min(u[1], v[1]), Math.max(u[0], v[0]), Math.max(u[1], v[1]), h]); };
    void f; p(-s.w / 2, s.w / 2, 0, 0.56, 1.1); p(-s.w / 2, s.w / 2, t - 0.42, t, 2.7); const g = -s.gate * s.w / 2; p(g, g + s.gate * 0.08, 0.5, t - 0.4, 1.1); }
  if (lobby === 'midtown') out.push([6.2, -22.05, 6.9, -21.35, 0.65], [13.3, -22.05, 14.0, -21.35, 0.65]);      // (the front of house's two planters by the glazed doors, which nothing kept anybody out of)
  for (const t of TABLES[lobby] || []) out.push([t[0] - 0.22, t[1] - 0.22, t[0] + 0.22, t[1] + 0.22, 1.1]);
  return out;
}
// the lobbies' frames: → { toW(x, z) → [X, Z], toP(X, Z) → [x, z], dir(dx, dz) → world direction, floor (world y), mirrored }
export function frameOf(lobby, given) {
  if (lobby === 'midtown') return { toW: (x, z) => [x, z], toP: (x, z) => [x, z], dir: (x, z) => [x, z], y: 0.875 };
  if (lobby === 'cm') return turnOf(given.at, given.th, 3.2);
  return mirrorOf(lobby === 'vwR' ? -1 : 1);
}
