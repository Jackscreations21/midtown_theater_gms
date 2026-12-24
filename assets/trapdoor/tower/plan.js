// THE TRAPDOOR'S TOWER: what stands over the 5th floor, and the stair-and-lift core on its west side. Pure: no three.js (node reads it too).
//   makeTower(venue) → { floors: [{ level, y, tier, area (m²), sqft, tenant, owner, people }], tiers, core, FH, top, where(x, y, z, out), solids(), at(level) }
// The building's own frame, metres: x east, z away from the street, y 0 the 1st floor. World = this + venue.frame.worldOrigin. None of these floors is his to
// begin with: venue.json's `tower` says who has each (the money's Buy tab reads the same block). docs/trapdoor/tower.md.
export const FH = 3.8, Y6 = 22.8, FIRST = 6, LAST = 20;      // floor to floor; the 6th floor's height (six storeys of the core's stair); the floors there are
export const yOf = f => Y6 + (f - FIRST) * FH;
// the steps back: which floors, how far in from the street front, to what x, back to what z. The west side stays on the core's wall; the courtyard side steps away
export const TIERS = [
  { id: 'low', from: 6, to: 9, front: 1.3, x1: 47.0, z1: 32.6 },
  { id: 'mid', from: 10, to: 15, front: 3.4, x1: 35.0, z1: 29.4 },
  { id: 'high', from: 16, to: 20, front: 4.6, x1: 26.6, z1: 27.4 } ];
export const BAY = 3.3, WIN = [0.70, 0.60, 0.20];            // a window bay; a window's share of the bay and of the storey, its sill's (the street towers' brickLoft)
export const wallAt = 0.36;                                   // how thick the outside walls are from inside
// THE CORE, over the lot of the low shop that stood west of it. The ground floor reaches out to the street's slant.
// stair: up the east flight from z0 to z1, back down the west side's line to the next storey; door: the tenants', in the east wall; street: the way in; lot: the
// old shop's back corners, pass: the passage from the street goes past the shafts on this x's west side;  where a low brick house behind the core still stands, `annex` high; head: the lift house over the last floor
export const CORE = { rect: [-8.8, -0.15, 17.6, 30.4], lifts: [{ id: 'side-1', x: -3.85 }, { id: 'side-2', x: -1.45 }], shaft: [17.6, 19.9], pass: -5.08, car: { w: 2.05, z: [17.95, 19.75], h: 2.4 }, liftDoor: { z: 20.0, w: 1.15, h: 2.15 }, hall: [-8.6, -0.35, 20.1, 23.7],
  stair: { rect: [-8.6, -5.75, 24.0, 30.2], door: [-7.9, 23.85], dw: 1.0, w: 1.25, z0: 25.3, z1: 28.9 }, door: { x: -0.1, z: 21.9, w: 1.7, h: 2.2 }, street: { x: -6.9, w: 2.2, h: 2.5 }, ground: 4.6, head: 4.4, lot: [[-9.0, 47.2], [0, 44.6]], annex: 13.4 };
export const inPoly = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
export function makeTower(V) {
  const a = V.footprint[0], b = V.footprint[1], zs = x => a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]);      // the street front's line
  const tiers = TIERS.map(T => { const P = [[0, zs(0) + T.front], [T.x1, zs(T.x1) + T.front], [T.x1, T.z1], [0, T.z1]]; let A = 0; P.forEach((p, i) => { const q = P[(i + 1) % 4]; A += p[0] * q[1] - q[0] * p[1]; }); return { ...T, P, area: Math.abs(A) / 2, y0: yOf(T.from), y1: yOf(T.to + 1) }; });
  const data = Object.fromEntries(((V.tower && V.tower.floors) || []).map(f => [f.level, f])), floors = [];
  for (let f = FIRST; f <= LAST; f++) { const i = tiers.findIndex(t => f >= t.from && f <= t.to), t = tiers[i], d = data[f] || {}; floors.push({ id: 't' + f, level: f, y: yOf(f), tier: i, area: t.area, sqft: Math.round(t.area * 10.7639 / 10) * 10, tenant: d.tenant || 'To let', people: d.people || 8, owner: d.owner || 'landlord' }); }
  const T = { V, FH, Y6, FIRST, LAST, zs, tiers, floors, core: CORE, top: yOf(LAST + 1), at: f => floors[f - FIRST] || null,
    levelAt: y => y < Y6 - 1.2 ? 0 : Math.max(FIRST, Math.min(LAST, Math.floor((y - Y6 + 1.2) / FH) + FIRST)), yL: f => f ? yOf(f) : 0, carBox: l => [l.x - CORE.car.w / 2, l.x + CORE.car.w / 2, ...CORE.car.z],
    // where a point is: o.zone 'side-street' (the lobby's front) | 'side-hall' | 'side-lift' | 'side-stair' | 'side-floor', o.level 0 the ground or 6 …; or null
    where(x, y, z, o = {}) {
      const C = CORE, [x0, , z0, z1] = C.rect; o.zone = null; if (y < -0.7 || y > T.top + 0.3) return null;
      if (x > x0 && x < 0.05 && z > zs(x) + 0.12 && z < z1) {
        if (z < z0 && y > C.ground) return null; o.level = T.levelAt(y); const S = C.stair.rect;
        if (x < S[1] + 0.05 && z > S[2] - 0.1) { o.zone = 'side-stair'; return o; } if (z > S[2] - 0.2) return null;
        for (const l of C.lifts) { const c = T.carBox(l); if (x > c[0] - 0.05 && x < c[1] + 0.05 && z > c[2] - 0.05 && z < c[3] + 0.12) { o.zone = 'side-lift'; o.lift = l.id; return o; } }
        o.zone = z < z0 ? 'side-street' : 'side-hall'; return o; }
      if (y > Y6 - 0.6 && x >= 0) { const f = T.levelAt(y); if (inPoly(tiers[T.at(f).tier].P, x, z)) { o.zone = 'side-floor'; o.level = f; return o; } } return null; } };
  T.columns = i => { const t = tiers[i], out = [], nx = Math.round(t.x1 / 7.4); for (let k = 1; k < nx; k++) { const x = t.x1 * k / nx; for (let z = t.z1 - 6.6; z > zs(x) + t.front + 3.4; z -= 6.9) out.push([x, z]); } return out; };
  // what the walk stands on and meets: boxes [x0, x1, y0, y1, z0, z1] and quads of four corners. The doors and the cars are the page's own (index.js, hit)
  T.solids = () => {
    const B = [], Q = [], C = CORE, [x0, x1, z0, z1] = C.rect, S = C.stair, R = S.rect, H = C.hall, top = T.top, D = C.door, d0 = D.z - D.w / 2, d1 = D.z + D.w / 2, n = floors.length;
    const w = (a, b, c, d, y0 = 0, y1 = top) => { if (b > a && d > c && y1 > y0) B.push([a, b, y0, y1, c, d]); }, flat = (a, b, c, d, y) => Q.push([[a, y, c], [b, y, c], [b, y, d], [a, y, d]]);
    w(x0 - 0.2, x0, zs(x0) - 0.05, z1, -0.6, C.ground); w(x0 - 0.2, x0, z0, z1, C.ground); w(x0, x1, z1, z1 + 0.2, -0.6); w(x1, 0, zs(0), z0, -0.6, C.ground); w(x1, 0, z0, d0, -0.6); w(x1, 0, d1, z1 + 0.2, -0.6); w(x1, 0, d0, d1, -0.6, Y6); for (const f of floors) w(x1, 0, d0, d1, f.y + D.h, f.y + FH);
    { const s = C.street, m = 6; for (const [p0, q0] of [[x0 - 0.2, s.x - s.w / 2], [s.x + s.w / 2, 0]]) for (let i = 0; i < m; i++) { const p = p0 + (q0 - p0) * i / m, q = p0 + (q0 - p0) * (i + 1) / m; w(p, q, Math.min(zs(p), zs(q)), Math.max(zs(p), zs(q)) + 0.25, -0.6, C.ground); } const p = s.x - s.w / 2, q = s.x + s.w / 2; w(p, q, zs(q), zs(p) + 0.25, s.h, C.ground); }
    // the shafts: closed sides and backs, and the wall the lift doors are in
    { const dz0 = C.shaft[1], dz1 = H[2], [l1, l2] = C.lifts, hw = C.liftDoor.w / 2, e = [C.pass, l1.x - hw, l1.x + hw, l2.x - hw, l2.x + hw, x1]; for (const i of [0, 2, 4]) w(e[i], e[i + 1], dz0, dz1); for (const l of [l1, l2]) for (let i = 0, y = 0; i <= n; i++) { const nx = i < n ? floors[i].y : top; w(l.x - hw, l.x + hw, dz0, dz1, y + C.liftDoor.h, nx); y = nx; } w(x0, C.pass, z0 - 0.15, z0, C.ground); w(C.pass, x1, z0 - 0.15, z0); const c1 = T.carBox(l1), c2 = T.carBox(l2); w(C.pass, c1[0] - 0.02, z0, dz1); w(c1[1] + 0.02, c2[0] - 0.02, z0, dz0); w(c2[1] + 0.02, x1, z0, dz0); }
    // the stair's own walls, its door at every level that has one
    { const [dx] = S.door, p = dx - S.dw / 2, q = dx + S.dw / 2; w(x0, p, H[3], R[2]); w(q, x1, H[3], R[2]); w(R[1], x1, R[2], z1); for (let i = 0, y = 0; i <= n; i++) { const nx = i < n ? floors[i].y : top; w(p, q, H[3], R[2], y + 2.15, nx); y = nx; } }
    // a floor on the ground, a slab at each of the tenants' levels, the roofs
    Q.push([[x0, 0, zs(x0)], [0, 0, zs(0)], [0, 0, z1], [x0, 0, z1]]); w(x0, 0, z0 - 4, z0, C.ground, C.ground + 0.3); w(x0, x1, H[2] - 0.05, H[3] + 0.1, C.ground - 1.0, C.ground - 0.8); w(x0, C.pass, z0, H[2], C.ground - 1.0, C.ground - 0.8);
    for (const f of floors) { w(x0, x1, H[2] - 0.05, H[3] + 0.1, f.y - 0.3, f.y); w(x0, C.pass, z0, H[2], f.y - 0.3, f.y); flat(D.x - 0.4, 0.3, d0, d1, f.y); flat(S.door[0] - S.dw / 2, S.door[0] + S.dw / 2, H[3], R[2] + 0.05, f.y); } B.push([x0, x1, top, top + 0.3, z0, z1]);
    // the stair, ground to top: half a storey up the east flight, a landing, half a storey back, a landing
    const xe = [R[1] - S.w, R[1]], xw = [R[0], R[0] + S.w], N = Math.round(top / FH) - 1; for (let i = 0; i <= N; i++) { const y = i * FH, m = y + FH / 2; if (i) flat(R[0], R[1], R[2], S.z0, y); if (i < N) { Q.push([[xe[0], y, S.z0], [xe[1], y, S.z0], [xe[1], m, S.z1], [xe[0], m, S.z1]]); flat(R[0], R[1], S.z1, R[3], m); Q.push([[xw[0], m, S.z1], [xw[1], m, S.z1], [xw[1], y + FH, S.z0], [xw[0], y + FH, S.z0]]); } B.push([xw[1], xe[0], y, y + 1.0, S.z0 + 0.05, S.z1 - 0.05]); }
    // every floor's plate and ceiling, its outside walls and columns
    for (const f of floors) { const t = tiers[f.tier], P = t.P, [A, E, F, G] = P, h = f.y + FH - 0.3; Q.push(P.map(p => [p[0], f.y, p[1]])); Q.push(P.map(p => [p[0], h, p[1]])); w(E[0] - wallAt, E[0], E[1], F[1], f.y, h); w(0, F[0], F[1] - wallAt, F[1], f.y, h); w(0, wallAt, A[1], d0, f.y, h); w(0, wallAt, d1, G[1], f.y, h); const m = 10; for (let i = 0; i < m; i++) { const p = E[0] * i / m, q = E[0] * (i + 1) / m; w(p, q, zs(q) + t.front, zs(p) + t.front + wallAt, f.y, h); } for (const [x, z] of T.columns(f.tier)) w(x - 0.24, x + 0.24, z - 0.24, z + 0.24, f.y, h); }
    return { boxes: B, quads: Q };
  };
  return T;
}
