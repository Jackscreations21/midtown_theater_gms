// THE ESCAPE ROOMS' PLAN, worked out of complex.json: no three.js. The walls of every space with the holes doors make in them, what a walker
// can not pass (boxes), which space a point is in, the 48 doors with their hinges, and the ways people take. Building frame: x east,
// z away from Broadway, y up from the ground floor (world = local + frame.worldOrigin).
const inPoly = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
export const polyOf = s => s.poly || [[s.rect[0], s.rect[2]], [s.rect[1], s.rect[2]], [s.rect[1], s.rect[3]], [s.rect[0], s.rect[3]]];
const INTO = { 'hall-west': 1, 'west-street': 1 };       // doors whose words alone do not say which space they swing into

export function makePlan(X) {
  const spaces = X.spaces.map(s => ({ ...s, poly: polyOf(s) })), by = Object.fromEntries(spaces.map(s => [s.id, s])), H = X.building.storeys[0].height, foot = X.building.footprint;
  const spaceAt = (x, z) => { for (const s of spaces) if (inPoly(s.poly, x, z)) return s.id; return null; };
  // ---- the doors: axis 'x' the wall runs along x. n: the way the leaf swings (±1 along the wall's normal); hinge at a or b
  const doors = X.doors.map(d => {
    const ax = d.axis === 'x', [x, z] = d.at, w = d.width, front = d.id === 'street-1' || d.id === 'street-2' || d.id === 'west-exit', to = INTO[d.id] ?? (/^(pair, )?in\b|^in;/.test(d.swing) && !/into/.test(d.swing) ? 1 : 0), room = /^room-(\d+)-(\w+)/.exec(d.id);
    const side = q => d.between[to] === 'outside' ? null : d.between[to], e = 0.35, p = ax ? spaceAt(x, z + e) : spaceAt(x + e, z), m = ax ? spaceAt(x, z - e) : spaceAt(x - e, z), want = side();
    const n = want ? (p === want ? 1 : -1) : (p ? -1 : 1), r = room && X.rooms[+room[1] - 1], pair = /pair/.test(d.swing), hingeHi = room && room[2] !== 'hatch' ? (room[2] === 'entry') === !!r.rotYDeg : false;      // the entry is hinged at the room's right (its low x), the exit at its left
    return { ...d, axisX: ax, x, z, w, h: d.height, n, pair, front, room: r ? r.number : 0, part: room ? room[2] : null, hingeHi, roll: /roll-up/.test(d.swing), glazed: /glazed/.test(d.swing), max: room ? 2.9 : pair && !front ? 1.6 : 1.65, u: 0, want: 0 };
  });
  // ---- every hole in a wall: doors, openings; [x0, x1, z0, z1, top]
  const gaps = doors.map(d => { const t = d.front ? 1.1 : 0.16; return d.axisX ? [d.x - d.w / 2, d.x + d.w / 2, d.z - t, d.z + t, d.h] : [d.x - t, d.x + t, d.z - d.w / 2, d.z + d.w / 2, d.h]; });
  for (const o of X.openings) { const [x, z] = o.at, ns = Math.abs(by[o.between[0]].poly[0][0] - x) < 0.3 || Math.abs(by[o.between[0]].poly[1][0] - x) < 0.3; gaps.push(ns || true ? [x - 0.25, x + 0.25, z - o.width / 2, z + o.width / 2, 3.0] : null); }
  // ---- the inside faces of each space's walls: { a, b, n, holes: [[u0, u1, top]] } u from a to b; n points into the space
  const walls = {}; for (const s of spaces) { const P = s.poly, area = P.reduce((q, a, i) => { const b = P[(i + 1) % P.length]; return q + a[0] * b[1] - b[0] * a[1]; }, 0); walls[s.id] = P.map((a, i) => { const b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = area > 0 ? [-t[1], t[0]] : [t[1], -t[0]], holes = [];
    for (const g of gaps) { if (!g) continue; const c = [(g[0] + g[1]) / 2, (g[2] + g[3]) / 2], d = (c[0] - a[0]) * n[0] + (c[1] - a[1]) * n[1], u = (c[0] - a[0]) * t[0] + (c[1] - a[1]) * t[1], along = Math.abs(t[0]) > 0.7 ? (g[1] - g[0]) : (g[3] - g[2]); if (Math.abs(d) < 0.75 && d < 0.1 && u > 0 && u < L && along > 0.45) holes.push([Math.max(0, u - along / 2), Math.min(L, u + along / 2), g[4]]); }
    return { a, b, L, t, n, holes: holes.sort((p, q) => p[0] - q[0]) }; }); }
  // ---- what stops a walker: the footprint less the spaces and the holes, at 0.1 m, gathered into boxes; the furniture; doors are the page's
  function solids() {
    const s = 0.1, x0 = 0, z0 = -0.4, nx = 508, nz = 400, G = new Uint8Array(nx * nz), at = (i, j) => [x0 + (i + 0.5) * s, z0 + (j + 0.5) * s];
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const [x, z] = at(i, j); if (inPoly(foot, x, z) && !spaceAt(x, z)) G[j * nx + i] = 1; }
    const clear = ([a, b, c, d]) => { for (let j = Math.max(0, Math.round((c - z0) / s)); j < Math.min(nz, Math.round((d - z0) / s)); j++) for (let i = Math.max(0, Math.round((a - x0) / s)); i < Math.min(nx, Math.round((b - x0) / s)); i++) G[j * nx + i] = 0; };
    for (const g of gaps) if (g) clear(g); for (const p of X.passages) clear(p); for (const v of X.voids || []) clear(v); const out = [];   // (voids: The Trapdoor's own core, assets/trapdoor/plan.js)
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) if (G[j * nx + i] === 1) { let w = 1; while (i + w < nx && G[j * nx + i + w] === 1) w++; let h = 1; for (; j + h < nz; h++) { let ok = true; for (let k = 0; k < w; k++) if (G[(j + h) * nx + i + k] !== 1) { ok = false; break; } if (!ok) break; } for (let b = 0; b < h; b++) for (let k = 0; k < w; k++) G[(j + b) * nx + i + k] = 2; out.push([x0 + i * s, x0 + (i + w) * s, 0, H, z0 + j * s, z0 + (j + h) * s]); }
    return out;
  }
  const lintels = gaps.filter(Boolean).map(([a, b, c, d, t]) => [a, b, t, H, c, d]);
  const furniture = X.furniture.filter(f => !/leaderboard|photo spot|briefing|lockers/.test(f.id)).map(f => [f.rect[0], f.rect[1], 0, f.height, f.rect[2], f.rect[3]]);
  for (const f of X.furniture.filter(f => /briefing/.test(f.id))) { const [a, b, c, d] = f.rect; furniture.push([a + 1.1, b, 0, 0.45, c + 0.15, c + 0.75], [a + 1.1, b, 0, 0.45, d - 0.75, d - 0.15]); }
  for (const x0 of [38.7, 42]) for (let i = 0; i < 10; i++) { const x = x0 + 0.3 * i, z = 5.04 - 0.29125 * (x - 34.2); furniture.push([x, x + 0.32, 0, 1.9, z - 0.2, z + 0.56]); }   // the lockers, along the slanting street wall
  const columns = [[43.6, 5.0], [42.9, 16.9], [44.4, 15.8], [46.5, 17.9]], plants = [[46.6, 2.5], [49.6, 3.6], [34.8, 19.2], [40.5, 20.0], [47.4, 18.5]]; for (const [x, z] of columns) furniture.push([x - 0.16, x + 0.16, 0, 4, z - 0.16, z + 0.16]); for (const [x, z] of plants) furniture.push([x - 0.24, x + 0.24, 0, 1.2, z - 0.24, z + 0.24]);
  // ---- the ways: named points and which joins which; a walk is the shortest chain
  const N = {}, E = {}, node = (k, x, z) => { N[k] = [x, z]; E[k] ??= []; }, join = (...ks) => { for (let i = 1; i < ks.length; i++) { E[ks[i - 1]].push(ks[i]); E[ks[i]].push(ks[i - 1]); } };
  // (out1: before the lifts, out2: the head of the public stair: where The Trapdoor hands a visitor over and takes them back)
  node('out1', 35.3, 8.2); node('in1', 37.4, 8.4); node('out2', 35.3, 14.2); node('west', 35.6, 11.2); node('mid', 42.1, 9.4); node('front', 40.0, 10.6); node('desk', 39, 11.5); node('lock', 41.0, 5.5); node('lockE', 45.4, 4.4); node('east', 42.2, 14.6); node('lobN', 39.0, 17.2); node('lobW', 35.8, 14.0); node('corner', 38.6, 20.5); node('board', 36.0, 22.6); node('photo', 38.2, 26.0); node('mouth', 35.2, 27.8); node('briefA', 47.2, 7.3); node('briefB', 47.2, 11.0); node('aisle', 46.2, 13.4); node('camDoor', 40.2, 24.1); node('camIn', 42.0, 24.6); node('behind', 39, 13.8); node('deskEnd', 41.8, 13.8); node('toilet', 45.7, 16.9); node('bar', 48.6, 13.8); node('aisA', 46.2, 7.3); node('lockM', 42.4, 5.5); node('stDoor', 6, 17.8); node('staffIn', 6, 15.6);
  join('out1', 'in1', 'front', 'desk'); join('out1', 'west', 'out2', 'lobW', 'lobN'); join('west', 'front', 'mid'); join('mid', 'east', 'lobN', 'corner', 'board', 'mouth'); join('in1', 'lock', 'front'); join('mid', 'lockM', 'lock'); join('photo', 'mouth'); join('corner', 'camDoor', 'camIn'); join('camDoor', 'photo'); join('east', 'aisle', 'briefB'); join('lockM', 'lockE', 'aisA', 'briefA'); join('aisA', 'aisle'); join('aisle', 'bar'); join('east', 'deskEnd', 'behind'); join('east', 'toilet'); join('deskEnd', 'lobN'); join('stDoor', 'staffIn');
  let prev = 'mouth'; const hx = X.rooms.map(r => r.origin[0]); for (let k = 0; k < 5; k++) { const L = X.rooms[k * 2], S = X.rooms[k * 2 + 1], x = L.origin[0] + 3, h = 'h' + k; node(h, x, 27.8); join(prev, h); prev = h; for (const r of [L, S]) { const f = r.rotYDeg ? -1 : 1, ox = r.origin[0], oz = r.origin[2], i = r.number; node('door' + i, ox + f * 0.9, 27.8 + f * 0.75); node('exitd' + i, ox + f * 5.1, 27.8 + f * 0.75); node('ent' + i, ox + f * 0.9, oz + f * 0.75); node('ex' + i, ox + f * 5.1, oz + f * 0.75); node('ctr' + i, ox + f * 3.0, oz + f * 2.65); join(h, 'door' + i, 'ent' + i, 'ctr' + i); join(h, 'exitd' + i, 'ex' + i, 'ctr' + i); } }
  node('hallW', 4.4, 27.8); join(prev, 'hallW'); node('linkM', 1.7, 27.8); join('hallW', 'linkM'); node('linkN', 1.7, 37.7); node('linkS', 1.7, 17.8); join('linkN', 'linkM', 'linkS'); node('store', 42.2, 37.7); node('laneE', 33, 37.7); join('store', 'laneE', 'linkN'); node('streetE', 33, 17.8); join('linkS', 'stDoor', 'streetE'); node('scDoor', 35.2, 17.8); join('streetE', 'scDoor', 'lobN'); node('wsDoor', 17.2, 17.8); node('ws', 17.2, 14.0); join('wsDoor', 'ws');
  const route = (from, to) => {            // 'node' or [x, z] → [[x, z] …]
    const near = p => { let b = null, d = 1e9; for (const k in N) { const q = Math.hypot(N[k][0] - p[0], N[k][1] - p[1]) + (spaceAt(p[0], p[1]) === spaceAt(N[k][0], N[k][1]) ? 0 : 8); if (q < d) { d = q; b = k; } } return b; }, a = typeof from === 'string' ? from : near(from), z = typeof to === 'string' ? to : near(to), D = { [a]: 0 }, P = {}, open = new Set([a]);
    while (open.size) { let c = null; for (const k of open) if (c === null || D[k] < D[c]) c = k; open.delete(c); if (c === z) break; for (const k of E[c]) { const d = D[c] + Math.hypot(N[k][0] - N[c][0], N[k][1] - N[c][1]); if (d < (D[k] ?? 1e9)) { D[k] = d; P[k] = c; open.add(k); } } }
    const w = []; for (let k = z; k; k = P[k]) { w.unshift(N[k]); if (k === a) break; } if (typeof from !== 'string') w.unshift(from); if (typeof to !== 'string') w.push(to); return w;
  };
  return { X, spaces, by, doors, door: Object.fromEntries(doors.map(d => [d.id, d])), gaps, walls, solids, lintels, furniture, columns, plants, spaceAt, inFoot: (x, z) => inPoly(foot, x, z), nodes: N, route, H, foot, inPoly };
}
