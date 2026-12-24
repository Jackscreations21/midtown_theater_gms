// The buildings he may buy, as data (buildings.json) — from the plan, so the two cannot part. No prices: the money helper's.
import { makePlan, floorArea, inset, pts, centre, SKIN, CORE_BAY, TRAPDOOR, YARD, GROUND } from './plan.js';
const r2 = v => Math.round(v * 100) / 100, P2 = P => P.map(p => p.map(r2)), SQFT = 10.7639;
// the board by the street door: on the narrow pier at the shopfront's right-hand end (a viewer's), eye height
export function boardOf(t, F) {
  const [a, b] = [t.front.poly[0], t.front.poly[1]], P = t.tiers[0].P, i = P.findIndex(e => e.t === 'f'), p = P[i].p, q = P[(i + 1) % P.length].p, L = Math.hypot(q[0] - p[0], q[1] - p[1]), T = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], N = [-T[1], T[0]];
  const w0 = Math.hypot(b[0] - a[0], b[1] - a[1]), s = (L + w0) / 2 - 0.26, on = (p[0] - a[0]) * N[0] + (p[1] - a[1]) * N[1]; void F;
  return { wall: [p[0] + T[0] * s - N[0] * on, p[1] + T[1] * s - N[1] * on], T, N, y: GROUND + 1.72, w: 0.42, h: 0.62, out: 0.2 };
}
export function makeData(street) {
  const P = makePlan(street, { theatres: true }), by = id => P.towers.find(t => t.id === id), F = street.F;
  const b = P.towers.filter(t => t.buy).map(t => { const B = boardOf(t, F), T0 = t.tiers[0], f = T0.P.find(e => e.t === 'f'), side = t.u < 45 ? 'midtown' : 'vw', area = f => Math.round(floorArea(t, f) * SQFT / 10) * 10, floors = [];
    for (const T of t.tiers) floors.push({ from: T.f0, to: T.f1, sqftPerFloor: area(T.f0), depth: undefined }); floors.forEach(x => delete x.depth); void f;
    return { id: t.id, name: t.name, address: t.buy.address, side, row: t.side, type: t.use, age: t.age, look: t.look, streetFront: t.shop, position: { x: r2(centre(pts(T0.P))[0]), z: r2(centre(pts(T0.P))[1]), u: r2(t.u) }, footprint: P2(t.front.poly),
      floors: { count: t.floors, floorToFloor: t.fh, first: { floor: 1, use: 'shop', height: SKIN, sellable: false }, upper: { from: 2, to: t.floors }, bands: floors, sqftPerFloor: area(2), sqftTotal: floors.reduce((s, x) => s + x.sqftPerFloor * (x.to - x.from + 1), 0) }, height: r2(t.top), crownTop: null,
      board: { position: [r2(B.wall[0] + B.N[0] * (B.out + 0.01)), r2(B.y), r2(B.wall[1] + B.N[1] * (B.out + 0.01))], facing: [r2(B.N[0]), 0, r2(B.N[1])], width: B.w, height: B.h, blank: 'the lower half of the board is left plain for the owner’s notice' } }; });
  const T = t => ({ id: t.id, name: t.name, side: t.side, floors: t.floors, floorToFloor: t.fh, base: r2(t.y0), roof: r2(t.top), u: r2(t.u), plan: P2(pts(t.tiers[t.tiers.length - 1].P)) });
  return {
    version: 1, note: 'Written by make-data.mjs from plan.js; do not edit by hand. Metres, world x and z, y up; floors are counted from the street, 1 is the shop, which is not for sale. No prices here.',
    floorStates: { let: 'offices or flats let by the present landlord: lit and changing', empty: 'dark, no blinds, bare to its columns', 'yours-let': 'his, with tenants: well lit, a thin line of light along its sill', built: 'his, built out by him: every window lit warm, a gold line along its sill' },
    buildings: b,
    trapdoor: { footprint: TRAPDOOR, coreBay: { metres: CORE_BAY, note: 'nothing of these towers stands over the ground within this far of The Trapdoor’s west or east wall, above the old roofs: the bay for its stair-and-lift core, whichever side it goes', west: [[r2(TRAPDOOR[0][0] - CORE_BAY), -5.9], [-62.9, -7.7], [-62.9, 22.3], [r2(TRAPDOOR[0][0] - CORE_BAY), 24]], east: [[-12.25, -12.5], [r2(-12.25 + CORE_BAY), -12.5], [r2(-12.25 + CORE_BAY), 16.6], [-12.25, 16.6]] },
      neighbours: { west: T(by('n4')), eastTheatreTower: T(by('tm')), across: ['s5', 's6', 's7'].map(by).map(T), yardNorth: ['k1', 'k2', 'k3'].map(by).map(T), yardWest: T(by('k4')), yardEast: T(by('k5')) }, matching: `The shop’s old neighbour west of it ("front at u -57") keeps its 23.4 m roof: that lot is in the core bay. The nearest towers’ roofs are ${Math.round(by('n4').top)} m to the west and ${Math.round(by('tm').top)} m to the east; those across Broadway ${['s5', 's6', 's7'].map(i => Math.round(by(i).top)).join(', ')} m. A tower of 90 to 120 m sits between them; the lower it is, the more sun the kart courtyard north of it keeps.` },
    courtyard: YARD, towers: P.towers.map(T),
  };
}
void inset;
