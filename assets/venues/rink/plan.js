// THE COLD SHOULDER's plan: every measure, what is solid, where feet go, the loops skated, the resurfacer's way. No three.js, no clock.
// THE FRAME. Metres. The origin is on the pavement at the face of the block that closes Broadway's west end; x runs along that face, north to its far end (x = w + 50 in the
// street's own frame), z goes away from the street into the block, y up from the pavement. World: MIDTOWN.street.built.F.P(-130 - z, x - 50). The ice is flush with the floor.
export const U0 = -130, W0 = -50, W = 84, D = 29.4;                                // the block is 84 by 30, 48 m high; the rink has its two lowest storeys
export const IN = { x0: 0.4, x1: 83.6, z0: 0.6, z1: 29.2, h: 8.8, truss: 7.35, lobby: 3.7, soffit: 28.6 };
export const FRONT = { x0: 28.3, x1: 49.7, h: 7.7, door: 30.6, doorW: 2.9 };       // what shows between Broadway's two rows; the doors are at the end of the south pavement
/* ---- the sheet */
export const ICE = { x0: 33, x1: 77, z0: 8, z1: 28, cx: 55, cz: 18, hx: 22, hz: 10, R: 6, goal: 19, blue: 5.6, spot: 13.2, spotZ: 5, circle: 3.6, crease: 1.8 };
export const BOARD = { t: 0.14, h: 1.07, glass: 1.45, glassEnd: 2.1, kick: 0.2 };
// how far a point is inside the boards (their inner face; below nought: outside)
export function depth(x, z) { const qx = Math.abs(x - ICE.cx) - (ICE.hx - ICE.R), qz = Math.abs(z - ICE.cz) - (ICE.hz - ICE.R), ox = Math.max(qx, 0), oz = Math.max(qz, 0); return ICE.R - Math.hypot(ox, oz) - Math.min(Math.max(qx, qz), 0); }
// and which way is in, there: [nx, nz]
export function inward(x, z) { const e = 0.01, gx = depth(x + e, z) - depth(x - e, z), gz = depth(x, z + e) - depth(x, z - e), l = Math.hypot(gx, gz) || 1; return [gx / l, gz / l]; }
// ---- openings in the boards. side: which board; at: the middle along it; w
export const GATES = { in: { side: 'left', at: 13, w: 1.3 }, out: { side: 'left', at: 23, w: 1.3 }, machine: { side: 'right', at: 18, w: 3.4 }, home: { side: 'front', at: 44.3, w: 1.1 }, away: { side: 'front', at: 65.7, w: 1.1 }, homeBox: { side: 'back', at: 52.2, w: 0.8 }, awayBox: { side: 'back', at: 57.8, w: 0.8 } };
/* ---- a loop round the ice, d in from the boards, anticlockwise from above: turning to the left, the boards on the right hand. s in metres from the way in */
export function makeLoop(d, o = {}) {
  const cx = o.cx ?? ICE.cx, cz = o.cz ?? ICE.cz, hx = (o.hx ?? ICE.hx) - d, hz = (o.hz ?? ICE.hz) - d, r = Math.min(hx, hz, o.r ?? ICE.R), a = 2 * (hx - r), b = 2 * (hz - r), q = Math.PI / 2 * r, L = 2 * a + 2 * b + 4 * q, s0 = o.s0 ?? 0;
  // the legs: up the left side (+z), the back (+x), down the right (−z), the front (−x)
  const at = (s, out) => {
    s = ((s + s0) % L + L) % L; const arc = (x, z, th) => { out.x = x - Math.cos(th) * r; out.z = z + Math.sin(th) * r; out.yaw = th; out.k = 1 / r; return out; }, line = (x, z, y) => { out.x = x; out.z = z; out.yaw = y; out.k = 0; return out; };
    if (s < b) return line(cx - hx, cz - b / 2 + s, 0); s -= b; if (s < q) return arc(cx - a / 2, cz + b / 2, s / r); s -= q;
    if (s < a) return line(cx - a / 2 + s, cz + hz, Math.PI / 2); s -= a; if (s < q) return arc(cx + a / 2, cz + b / 2, Math.PI / 2 + s / r); s -= q;
    if (s < b) return line(cx + hx, cz + b / 2 - s, Math.PI); s -= b; if (s < q) return arc(cx + a / 2, cz - b / 2, Math.PI + s / r); s -= q;
    if (s < a) return line(cx + a / 2 - s, cz - hz, -Math.PI / 2); s -= a; return arc(cx - a / 2, cz - b / 2, Math.PI * 1.5 + s / r);
  };
  return { d, L, r, at, zAt: z => ((z - (cz - b / 2) - s0) % L + L) % L };          // zAt: the s of a point on the left side
}
// the lanes of a public session: how far in, how fast, how far apart
export const LANES = [{ d: 0.62, v: 0.5, gap: 2.35 }, { d: 1.85, v: 1.25, gap: 3.4 }, { d: 3.1, v: 2.05, gap: 4.3 }, { d: 4.4, v: 2.9, gap: 5.4 }, { d: 5.8, v: 3.8, gap: 7.4 }].map((l, i) => { const loop = makeLoop(l.d), n = Math.floor(loop.L / l.gap); return { ...l, i, loop, L: loop.L, n, gap: loop.L / n }; });
/* ---- the rooms */
export const HIRE = { x0: 10.3, x1: 11.1, z0: 9.6, z1: 19.6, h: 1.08, tills: [10.6, 12.4, 14.2, 16.0, 17.8], stand: 11.62, staff: 9.75, racks: [7.7, 5.2], rackZ: [9.7, 19.5] };
export const SNACK = { x0: 8.0, x1: 8.75, z0: 1.3, z1: 8.0, h: 1.08, tills: [2.6, 4.5, 6.4], stand: 9.25, staff: 7.35, back: 5.4 };
export const TABLES = []; for (const z of [2.6, 6.0]) for (const x of [13.4, 17.2, 21.0, 24.8]) TABLES.push({ x, z, r: 0.45 });
export const SHOP = { x: 11.2, z0: 20.4, door: [23.6, 25.0], till: [6.4, 26.6], stand: [7.6, 26.6], look: [[8.8, 22.0], [4.2, 24.2], [3.0, 26.0], [8.9, 27.4]] };
export const BENCH = { rows: [10.9, 13.5, 16.1, 18.7, 21.3, 23.9], x0: 15.4, x1: 26.0, h: 0.45, off: 0.30, pitch: 0.62 };
export const SEATS = []; for (const z of BENCH.rows) for (const s of [-1, 1]) for (let i = 0; i < Math.floor((BENCH.x1 - BENCH.x0) / BENCH.pitch); i++) SEATS.push({ x: BENCH.x0 + (i + 0.5) * BENCH.pitch, z: z + s * BENCH.off, yaw: s > 0 ? 0 : Math.PI, y: BENCH.h, kind: 'bench' });
export const STOOLS = []; for (const T of TABLES) for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2; STOOLS.push({ x: T.x + Math.sin(a) * 0.86, z: T.z + Math.cos(a) * 0.86, yaw: a + Math.PI, y: 0.46, kind: 'table' }); }
export const PARTY = { x0: 34.2, x1: 44.0, z0: 0.6, z1: 5.0, h: 3.1, door: [34.9, 36.1], table: [39.8, 2.7, 6.4, 1.0] };
export const STANDS = { x0: 46.4, x1: 70.0, z: 4.35, rows: 4, pitch: 0.86, rise: 0.36, aisles: [46.9, 58.2, 69.5], seatPitch: 0.56 };
export const PERCH = []; for (let r = 0; r < STANDS.rows; r++) for (let x = STANDS.x0 + 1.3; x < STANDS.x1 - 1.2; x += STANDS.seatPitch) if (Math.abs(x - 58.2) > 0.75) PERCH.push({ x, z: STANDS.z - (r + 0.62) * STANDS.pitch, y: 0.42 + (r + 0) * STANDS.rise + 0.02, floor: r * STANDS.rise, row: r, yaw: 0, kind: 'stand' });
export const TEAM = { z0: 6.3, z1: 7.86, seat: 6.72, home: { x0: 43.6, x1: 53.4, seats: [] }, away: { x0: 56.6, x1: 66.4, seats: [] } };
for (let i = 0; i < 9; i++) { TEAM.home.seats.push([46.0 + i * 0.8, TEAM.seat]); TEAM.away.seats.push([64.0 - i * 0.8, TEAM.seat]); }
export const BOX = { z0: 28.14, z1: 29.2, home: [50.2, 53.2], score: [53.4, 56.6], away: [56.8, 59.8] };
export const CHANGE = [{ x: 73.0, n: 'CHANGING 1' }, { x: 76.6, n: 'CHANGING 2' }], CHANGE_Z = 4.7;
export const GARAGE = { x0: 77.2, x1: 83.5, z0: 14.0, z1: 22.0, h: 4.0, park: 80.9 };
export const LOCKERS = { x0: 12.2, x1: 27.8, z: 28.55, d: 0.62, h: 1.9 };
export const POSTS = [[28.6, 9.0], [28.6, 18.0], [28.6, 27.4]];
// ---- WHAT IS SOLID: [x0, x1, y0, y1, z0, z1, name]. The boards are not in it (depth() is), nor the walls of the hall (IN)
export const solids = [
  [HIRE.x0, HIRE.x1, 0, 1.1, HIRE.z0, HIRE.z1, 'the hire counter'], [HIRE.racks[0] - 0.25, HIRE.racks[0] + 0.25, 0, 2.3, HIRE.rackZ[0], HIRE.rackZ[1], 'a rack'], [HIRE.racks[1] - 0.25, HIRE.racks[1] + 0.25, 0, 2.3, HIRE.rackZ[0], HIRE.rackZ[1], 'a rack'],
  [IN.x0, 11.1, 0, IN.lobby, 8.7, 8.86, 'a wall'], [IN.x0, 11.28, 0, IN.lobby, 20.2, 20.36, 'a wall'], [11.1, 11.28, 0, IN.lobby, 20.2, SHOP.door[0], 'the shop front'], [11.1, 11.28, 0, IN.lobby, SHOP.door[1], IN.z1, 'the shop front'],
  [SNACK.x0, SNACK.x1, 0, 1.1, SNACK.z0, SNACK.z1, 'the snack bar'], [SNACK.back - 0.6, SNACK.back, 0, IN.lobby, IN.z0, 8.7, 'the back bar'], [5.8, 7.0, 0, 1, 25.9, 27.3, 'the shop till'],
  ...TABLES.map(t => [t.x - 0.4, t.x + 0.4, 0, 0.76, t.z - 0.4, t.z + 0.4, 'a table']), ...BENCH.rows.map(z => [BENCH.x0, BENCH.x1, 0, 0.46, z - 0.22, z + 0.22, 'a bench']), [LOCKERS.x0, LOCKERS.x1, 0, LOCKERS.h, LOCKERS.z, IN.z1, 'the lockers'], ...POSTS.map(([x, z]) => [x - 0.17, x + 0.17, 0, IN.h, z - 0.17, z + 0.17, 'a column']),
  [PARTY.x0 - 0.12, PARTY.x0, 0, PARTY.h, IN.z0, PARTY.z1, 'the party room'], [PARTY.x1, PARTY.x1 + 0.12, 0, PARTY.h, IN.z0, PARTY.z1, 'the party room'], [PARTY.x0 - 0.12, PARTY.door[0], 0, PARTY.h, PARTY.z1, PARTY.z1 + 0.12, 'the party room'], [PARTY.door[1], PARTY.x1 + 0.12, 0, PARTY.h, PARTY.z1, PARTY.z1 + 0.12, 'the party room'], [36.6, 43.0, 0, 0.74, 2.2, 3.2, 'the party table'],
  ...Array.from({ length: STANDS.rows }, (_, r) => [STANDS.x0, STANDS.x1, 0, Math.max(0.02, r * STANDS.rise), IN.z0, STANDS.z - r * STANDS.pitch, 'the stands']), [70.9, IN.x1, 0, 3.0, IN.z0, CHANGE_Z, 'the changing rooms'],
  [TEAM.home.x0 + 1.4, TEAM.home.x1, 0, 1.0, TEAM.z0 - 0.06, TEAM.z0 + 0.06, 'a team bench'], [TEAM.away.x0, TEAM.away.x1 - 1.4, 0, 1.0, TEAM.z0 - 0.06, TEAM.z0 + 0.06, 'a team bench'], [TEAM.home.x1, TEAM.away.x0, 0, 1.0, TEAM.z0, 7.86, 'between the benches'],
  [GARAGE.x0 + 1.9, IN.x1, 0, IN.h, 13.86, 14.0, 'the garage'], [GARAGE.x0, GARAGE.x0 + 0.14, 0, IN.h, 14.0, 16.2, 'the garage'], [GARAGE.x0, GARAGE.x0 + 0.14, 0, IN.h, 19.8, 22.0, 'the garage'], [GARAGE.x0, IN.x1, 0, IN.h, 22.0, 22.14, 'the garage'], [79.1, IN.x1, 0, 3.0, 8.0, 13.86, 'the first-aid room'],
  [79.1, IN.x1, 0, 4.0, 22.14, IN.z1, 'the plant room'] ];
const inBox = (b, x, z, r) => x > b[0] - r && x < b[1] + r && z > b[4] - r && z < b[5] + r;
export const solidAt = (x, z, r = 0.2, y = 0.3) => { for (const b of solids) if (b[2] <= y + 1.2 && b[3] > y + 0.35 && inBox(b, x, z, r)) return b[6]; return null; };
// is a pair of feet somewhere it can be? off the ice: inside the hall, clear of solids and of the boards
export const gateNear = (x, z, m = 0.45) => { for (const k in GATES) { const g = GATES[k], v = g.side === 'left' || g.side === 'right'; const a = v ? z : x; if (Math.abs(a - g.at) > g.w / 2 + 0.1) continue; const e = g.side === 'left' ? ICE.x0 : g.side === 'right' ? ICE.x1 : g.side === 'front' ? ICE.z0 : ICE.z1; if (Math.abs((v ? x : z) - e) < m) return k; } return null; };
export function where(x, z) { if (x < IN.x0 || x > IN.x1 || z < IN.z0 || z > IN.z1) return 'out'; const d = depth(x, z); if (d > 0) return 'ice'; if (d > -BOARD.t - 0.02 && !gateNear(x, z)) return 'boards'; if (z > 28 && x > 40) return 'box'; if (z < 7.9 && z > TEAM.z0 && ((x > TEAM.home.x0 && x < TEAM.home.x1) || (x > TEAM.away.x0 && x < TEAM.away.x1))) return 'bench'; if (x > GARAGE.x0 && z > GARAGE.z0 && z < GARAGE.z1) return 'garage'; return x < 33 ? 'lobby' : 'side'; }
// the floor under a point: 0, or a step of the stands
export function floorAt(x, z) { if (x > STANDS.x0 && x < STANDS.x1 && z < STANDS.z) return Math.min(STANDS.rows - 1, Math.max(0, Math.floor((STANDS.z - z) / STANDS.pitch))) * STANDS.rise; return 0; }
/* ---- WAYS OFF THE ICE. A grid of half metres, and from each place people go to (a hub) how far every square is: a way is then downhill, straightened */
const G = 0.4, NX = Math.ceil(W / G), NZ = Math.ceil(D / G); let free = null; const fields = {};
export const HUBS = { door: [FRONT.door, 1.5], in: [32.1, GATES.in.at], out: [32.1, GATES.out.at], shop: SHOP.stand, party: [35.5, 4.2], change1: [CHANGE[0].x, 5.1], change2: [CHANGE[1].x, 5.1], home: [44.0, 6.9], away: [66.0, 6.9], stand0: [46.9, 5.0], stand1: [58.2, 5.0], stand2: [69.5, 5.0], aid: [78.4, 11.0] };
HIRE.tills.forEach((z, i) => { HUBS['till' + i] = [HIRE.stand, z]; }); SNACK.tills.forEach((z, i) => { HUBS['snack' + i] = [SNACK.stand, z]; });
const open = (x, z, r) => { if (x < IN.x0 + r || x > IN.x1 - r || z < IN.z0 + r || z > IN.z1 - r) return false; const d = depth(x, z); if (d > -(BOARD.t + r)) return false; if (x > STANDS.x0 - r && x < STANDS.x1 + r && z < STANDS.z + r) return false; return !solidAt(x, z, r, 0.05); };
function grid() { if (free) return free; free = new Uint8Array(NX * NZ); for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) free[i + j * NX] = open((i + 0.5) * G, (j + 0.5) * G, 0.24) ? 1 : 0; return free; }
function field(h) {
  if (fields[h]) return fields[h]; const f = grid(), dist = new Float32Array(NX * NZ).fill(1e9), Q = [[], [], [], [], [], [], [], [], [], [], [], [], [], [], [], []]; const s = Math.floor(HUBS[h][0] / G) + Math.floor(HUBS[h][1] / G) * NX; dist[s] = 0; Q[0].push(s); let n = 1;
  for (let c = 0; n > 0; c++) { const B = Q[c & 15]; while (B.length) { const k = B.pop(); n--; const d0 = dist[k]; if (Math.floor(d0) < c - 0.5) continue; const i = k % NX, j = (k - i) / NX; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { if (!a && !b) continue; const x = i + a, z = j + b; if (x < 0 || z < 0 || x >= NX || z >= NZ) continue; const q = x + z * NX; if (!f[q] || (a && b && !(f[i + a + j * NX] && f[i + (j + b) * NX]))) continue; const d = d0 + (a && b ? 14.1 : 10) / 4; if (d < dist[q] - 1e-3) { dist[q] = d; Q[Math.floor(d) & 15].push(q); n++; } } } if (c > 40000) break; }
  return fields[h] = dist;
}
export const clear = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / 0.15); for (let i = 1; i < n; i++) if (!open(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, 0.2)) return false; return true; };
// the way from a point to a hub: [[x, z] …], both ends in it. The first and last steps may leave a seat or lean on a counter
export function wayTo(h, x, z) {
  const f = field(h), P = [[x, z]]; let i = Math.floor(x / G), j = Math.floor(z / G), best = null, bd = 1e9; for (let r = 0; r <= 4 && !best; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { const p = i + a, q = j + b; if (p < 0 || q < 0 || p >= NX || q >= NZ || !(f[p + q * NX] < 1e8)) continue; const d = Math.hypot((p + 0.5) * G - x, (q + 0.5) * G - z) * 2.5 * 2 + f[p + q * NX] * 0.4; if (d < bd) { bd = d; best = [p, q]; } }
  if (!best) return [[x, z], HUBS[h].slice()]; [i, j] = best; const C = [[(i + 0.5) * G, (j + 0.5) * G]]; for (let n = 0; n < 900 && f[i + j * NX] > 0; n++) { let bi = i, bj = j, m = f[i + j * NX]; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const p = i + a, q = j + b; if (p < 0 || q < 0 || p >= NX || q >= NZ) continue; if (a && b && !(grid()[p + j * NX] && grid()[i + q * NX])) continue; if (f[p + q * NX] < m) { m = f[p + q * NX]; bi = p; bj = q; } } if (bi === i && bj === j) break; i = bi; j = bj; C.push([(i + 0.5) * G, (j + 0.5) * G]); }
  C.push(HUBS[h].slice()); P.push(C[0]); let at = 0; while (at < C.length - 1) { let k = Math.min(C.length - 1, at + 60); while (k > at + 1 && !clear(C[at], C[k])) k = k - at > 8 ? k - 4 : k - 1; P.push(C[k]); at = k; } return P;
}
export const wayFrom = (h, x, z) => wayTo(h, x, z).reverse();
/* ---- THE RESURFACER'S WAY: out of its garage backwards, three laps in from the boards, then up and down the middle, and home nose first. points [x, z], back: how many metres of it are in reverse */
export const MACHINE = { w: 2.05, l: 3.6, swath: 1.92, R: 1.6 };
function machineWay() {
  const pts = [[GARAGE.park, 18]], add = (x, z) => { const p = pts[pts.length - 1]; if (Math.hypot(p[0] - x, p[1] - z) > 0.05) pts.push([x, z]); }, o = {}; add(71.6, 18); const back = GARAGE.park - 71.6;
  const curve = (a, b, c, d, n = 14) => { for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t; add(u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]); } };
  // the laps go anticlockwise too. The first is joined on the right side, going down towards the front
  const lap = (d, s0, turns) => { const l = makeLoop(d); for (let s = 0; s <= l.L * turns; s += 0.5) { l.at(s0(l) + s, o); add(o.x, o.z); } return l; }, right = z => l => { const a = 2 * (l.r === ICE.R ? 1 : 1); void a; let best = 0, bd = 1e9; for (let s = 0; s < l.L; s += 0.25) { l.at(s, o); const q = Math.hypot(o.x - (ICE.cx + ICE.hx - l.d), o.z - z); if (q < bd) { bd = q; best = s; } } return best; };
  const L1 = makeLoop(1.08), p1 = L1.at(right(13.2)(L1), {}); curve([71.6, 18], [73.6, 18], [p1.x, 16.6], [p1.x, p1.z]); lap(1.08, right(13.2), 1.0);
  let e = pts[pts.length - 1]; const L2 = makeLoop(2.85), p2 = L2.at(right(10.9)(L2), {}); curve(e, [e[0] - 0.2, e[1] - 1.4], [p2.x + 0.5, p2.z + 1.0], [p2.x, p2.z], 8); lap(2.85, right(10.9), 1.0); e = pts[pts.length - 1]; const L3 = makeLoop(4.62), p3 = L3.at(right(12.4)(L3), {}); void p3; { let best = 0, bd = 1e9; for (let s = 0; s < L3.L; s += 0.25) { L3.at(s, o); const q = Math.hypot(o.x - 66, o.z - (18 - 5.38)); if (q < bd) { bd = q; best = s; } } L3.at(best, o); curve(e, [e[0] - 2.4, e[1] - 1.0], [o.x + 3, o.z], [o.x, o.z], 10); lap(4.62, () => best, 0.93); }
  // up and down: x runs between the two turns; each half circle joins a line to the next
  e = pts[pts.length - 1]; const Z = [-3.5, 2.05, -1.65, 3.7, 0.2].map(z => 18 + z), xa = 40.6, xb = 69.4; let dir = -1; curve(e, [e[0] - 3, e[1]], [66, Z[0]], [62, Z[0]], 10);
  for (let i = 0; i < Z.length; i++) { const x1 = dir < 0 ? xa : xb; add(x1, Z[i]); if (i < Z.length - 1) { const a = Z[i], b = Z[i + 1], r = Math.abs(b - a) / 2, m = (a + b) / 2, sg = Math.sign(b - a); for (let k = 1; k <= 12; k++) { const th = Math.PI * k / 12; add(x1 + dir * Math.sin(th) * r * 1.15, m - sg * Math.cos(th) * r); } } dir = -dir; }
  // the last line was toward the left: round, and home up the middle
  const p = pts[pts.length - 1]; if (p[0] < 50) { for (let k = 1; k <= 12; k++) { const th = Math.PI * k / 12; add(p[0] - Math.sin(th) * 2.1, 18.2 + 1.9 - Math.cos(th) * 1.9); } curve([p[0], 22], [p[0] + 5, 22], [p[0] + 6, 18], [p[0] + 12, 18], 10); } add(GARAGE.park, 18);
  const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return { pts, cum, L: cum[cum.length - 1], back };
}
export const PASS = machineWay();
// where the machine is s metres along: { x, z, yaw, back }
export function machineAt(s, out = {}) { const { pts, cum, L, back } = PASS; const look = q => { q = Math.max(0, Math.min(L, q)); let a = 0, b = cum.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (cum[m] <= q) a = m; else b = m; } const u = (q - cum[a]) / Math.max(1e-6, cum[b] - cum[a]); return [pts[a][0] + (pts[b][0] - pts[a][0]) * u, pts[a][1] + (pts[b][1] - pts[a][1]) * u]; };
  const p = look(s); out.x = p[0]; out.z = p[1]; out.back = s < back; const a = out.back ? [p[0] - 1, p[1]] : look(Math.max(back, s - 0.9)), b = out.back ? p : look(s + 0.9); out.yaw = out.back ? Math.PI / 2 : Math.atan2(b[0] - a[0], b[1] - a[1]); if (!out.back && s < back + 0.9) out.yaw = Math.atan2(look(back + 1.8)[0] - look(back)[0], look(back + 1.8)[1] - look(back)[1]); return out; }
