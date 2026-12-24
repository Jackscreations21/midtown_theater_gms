// THE TOWERS: what stands where. No three.js in here: node reads it too (tests/run.mjs, make-data.mjs).
//   makePlan(street, { theatres }) → { towers, skipped, frame }
// street: { F: { P(u, w), uw(x, z), U, N }, regions: [{ name, y0, y1, poly: [[x, z] …] }], wB } — the page's MIDTOWN.street.built has all of it.
// Plans are convex polygons [[x, z] …] in the world, each edge tagged 'f' (street), 'r', 'b', 'l' or 'c' (a cut corner), wound so that an
// edge's direction d has its outward normal at (−dz, dx). Heights are world y. Floors are counted from the street: 1 is the shop.
export const GROUND = 0.86;            // the pavement (STREET.top)
export const SKIN = 5.1;               // a tower wraps its own old front from this high over the pavement: the shop, its sign and its awning stay as they are
export const CORE_BAY = 6.2;           // m kept clear above the roofs against either side of The Trapdoor, for its stair-and-lift core
export const TRAPDOOR = [[-62.9, -7.72], [-12.3, -22.46], [-12.3, 17.1], [-62.9, 17.1]];
export const YARD = { yard: [-69.9, -10.3, 24.4, 64.4], garage: [-79.4, -69.9, 29.7, 55.7], backs: [[-69.9, -10.3, 64.4, 73.5, 25], [-10.3, -1.2, 24.4, 64.4, 22], [-79.6, -69.9, 24.4, 29.7, 12], [-79.6, -69.9, 29.7, 55.7, 16.5], [-79.6, -69.9, 55.7, 73.5, 22], [-87.6, -79.4, 34.6, 64.7, 4.3]] };   // the go-karts' courtyard and the backs of its buildings (assets/trapdoor/karts/), [x0, x1, z0, z1, how high]
export const THEATRES_ON = true;       // the one switch for the three theatre towers (or ?theatretowers=0, or build({ theatres: false }))

// ---- THE LOOKS. wall, trim, glass: display colours. win: [share of the bay, share of the floor, sill (share), how deep the glass sits (m)]; bars: [panes across, panes up];
// band: how far the wall between two windows, one over the other, goes to the dark spandrel; refl: how much of a mirror the glass is. geo: what mesh.js adds.
const L = (tex, wall, trim, glass, bay, win, bars, band, refl, geo) => ({ tex, wall, trim, glass, bay, win, bars, band, refl, geo });
export const LOOKS = {
  brickRed:   L(0, 0x9c5240, 0xd9cdb4, 0x33404a, 2.7, [0.46, 0.54, 0.22, 0.24], [1, 2], 0, 0.30, { course: 6, cornice: 'old' }),
  brickBrown: L(0, 0x7d5a48, 0xc9b896, 0x2f3a44, 2.9, [0.50, 0.54, 0.22, 0.24], [2, 2], 0, 0.30, { course: 5, cornice: 'old', pier: [3, 0.6, 0.16] }),
  brickBuff:  L(0, 0xc7a77c, 0xe6dcc4, 0x33404c, 2.6, [0.48, 0.55, 0.21, 0.24], [1, 2], 0, 0.30, { course: 7, cornice: 'old' }),
  brickWhite: L(0, 0xd6d2c6, 0xb7b2a4, 0x34424e, 3.2, [0.62, 0.50, 0.26, 0.16], [3, 1], 0, 0.34, { course: 0, cornice: 'flat' }),
  limestone:  L(1, 0xcfc4ab, 0xe4dbc6, 0x2c363f, 2.5, [0.54, 0.62, 0.18, 0.34], [2, 2], 0.75, 0.30, { pier: [1, 0.74, 0.3], cornice: 'deco' }),
  granite:    L(1, 0x9b9791, 0xb9b4aa, 0x2b3640, 2.8, [0.56, 0.62, 0.18, 0.34], [2, 1], 0.8, 0.32, { pier: [1, 0.8, 0.32], cornice: 'deco' }),
  terracotta: L(2, 0xd9c7a4, 0x9fae9a, 0x2f3b45, 2.4, [0.58, 0.60, 0.19, 0.30], [2, 2], 0.85, 0.32, { pier: [1, 0.62, 0.34], course: 8, cornice: 'old' }),
  terraRose:  L(2, 0xc48a6c, 0xe2cfae, 0x2f3b45, 2.6, [0.56, 0.58, 0.20, 0.30], [2, 2], 0.6, 0.32, { pier: [2, 0.7, 0.3], course: 6, cornice: 'old' }),
  ribbon:     L(3, 0xb9b4a8, 0x8e8b84, 0x3c4b55, 3.0, [0.965, 0.46, 0.30, 0.30], [2, 1], 0, 0.42, { ledge: 0.34, cornice: 'flat' }),
  eggcrate:   L(3, 0xc6c0b3, 0xa9a49a, 0x35434e, 3.0, [0.74, 0.70, 0.15, 0.85], [1, 1], 0, 0.40, { cornice: 'flat', frame: 1 }),
  glassBlue:  L(4, 0x8fa6b4, 0x9fb0bb, 0x4f7088, 1.5, [0.95, 0.74, 0.23, 0.05], [1, 1], 0, 0.72, { fin: [1, 0.07, 0.16], cornice: 'glass' }),
  glassGreen: L(4, 0x86a199, 0x9db3ab, 0x48695f, 1.6, [0.95, 0.70, 0.27, 0.05], [1, 1], 0, 0.66, { fin: [2, 0.1, 0.22], cornice: 'glass' }),
  glassBronze:L(4, 0x5b4a3a, 0x4a3b2e, 0x4e4436, 1.7, [0.93, 0.66, 0.30, 0.08], [1, 1], 0, 0.55, { fin: [1, 0.12, 0.24], cornice: 'flat' }),
  glassPale:  L(4, 0xd4dadd, 0xe6eaec, 0x5f7a8a, 1.5, [0.92, 0.80, 0.18, 0.06], [1, 1], 0, 0.68, { fin: [2, 0.16, 0.4], cornice: 'glass' }),
  flatsWarm:  L(0, 0xa8705a, 0xd8d0c0, 0x3a4853, 3.6, [0.66, 0.66, 0.08, 0.18], [3, 1], 0, 0.40, { balcony: [2, 1.5], cornice: 'flat' }),
  flatsPale:  L(2, 0xdcd8cd, 0xb9bdbd, 0x44565f, 3.4, [0.78, 0.74, 0.06, 0.16], [3, 1], 0, 0.48, { balcony: [2, 1.6], cornice: 'flat' }),
  flatsDark:  L(3, 0x6b6a68, 0xc8a97a, 0x3b4a54, 3.4, [0.76, 0.72, 0.07, 0.18], [3, 1], 0, 0.46, { balcony: [3, 1.5], cornice: 'flat' }),
};
const LOFT = { brickLoft: L(0, 0x86452f, 0xcdbd9c, 0x34414b, 3.3, [0.70, 0.60, 0.20, 0.26], [3, 3], 0, 0.30, { course: 3, cornice: 'old', pier: [1, 0.7, 0.18], escape: 1 }) };
Object.assign(LOOKS, LOFT);

// ---- THE LIST. id; at: the lots (n / s the row, then the middle of the front along the street, metres, rounded); the first wraps its own old front if it is a
// shop ('skin'), the theatres' fronts among them stay whole and the tower stands back over their roofs; name; use: office | flats | hotel; age; floors, fh (floor to floor);
// at.feet: plain walls down to a lower roof under part of it [corners …, y]; tiers: [up to floor (0: the top), [front, sides, back] metres in from the lot, cut corners]; crown; buy: the money helper may sell it.
const T = (id, at, name, use, age, look, floors, fh, tiers, crown, o = {}) => ({ id, at, name, use, age, look, floors, fh, tiers, crown, ...o });
export const LIST = [
  // the south side, west to east
  T('s1',  ['s-120'], 'The Wexcombe', 'office', 1929, 'limestone', 27, 3.7, [[15, [6, 0, 0]], [22, [8.5, 2.4, 3]], [0, [10.5, 4.6, 6], 1.2]], 'deco'),
  T('s2',  ['s-103'], 'Dunmore Chambers', 'office', 1912, 'brickBrown', 19, 3.6, [[16, [0, 0, 0]], [0, [2.6, 0.9, 5]]], 'tank'),
  T('s3',  ['s-73', 's-88'], 'Alder & Vane', 'office', 2016, 'glassBlue', 26, 3.9, [[8, [6.5, 0, 0]], [0, [8, 2.6, 2.5], 2.2]], 'glass'),
  T('s4',  ['s-58'], 'Forty Rushmere', 'office', 1968, 'eggcrate', 24, 3.7, [[0, [5.5, 0.3, 0]]], 'slab'),
  T('s5',  ['s-41'], 'The Halvorsen Building', 'office', 1926, 'limestone', 31, 3.65, [[17, [0, 0, 0]], [25, [2.4, 1.2, 3.5]], [0, [4.6, 2.6, 7], 0.9]], 'pyramid', { buy: { address: '118 Broadway' } }),
  T('s6',  ['s-25'], 'Sable Court', 'flats', 2004, 'flatsDark', 33, 3.15, [[0, [6.5, 1.4, 2]]], 'slab'),
  T('s7',  ['s-8'], 'The Corrigan Loft Building', 'office', 1909, 'brickLoft', 16, 3.8, [[0, [0, 0, 0]]], 'tank', { buy: { address: '146 Broadway' } }),
  T('s8',  ['s11'], 'Kestrel Plaza', 'office', 2019, 'glassPale', 38, 3.95, [[6, [6, 0, 0]], [27, [8, 1.8, 1]], [0, [8, 1.8, 7]]], 'sawn'),
  T('s9',  ['s29'], 'Ostrander House', 'office', 1961, 'ribbon', 27, 3.6, [[13, [0, 0, 0]], [0, [3.2, 0, 2.2]]], 'slab', { buy: { address: '182 Broadway' } }),
  T('s10', ['s62', 's46'], 'The Marchbank', 'office', 1931, 'granite', 35, 3.65, [[12, [6.5, 0, 0]], [21, [8.5, 3.2, 1.5]], [30, [10, 6, 3.5], 1.5], [0, [11.5, 8.6, 5.5], 2.2]], 'spire'),
  T('s11', ['s76'], 'Tolliver Mansions', 'flats', 1925, 'brickRed', 22, 3.2, [[17, [5, 0, 0]], [0, [7.5, 2.2, 4]]], 'tank'),
  T('s12', ['s92'], 'The Larkspur Tower', 'office', 2011, 'glassGreen', 34, 3.85, [[6, [0, 0, 0]], [0, [1.6, 0.4, 0.4], 1.6]], 'glass', { buy: { address: '236 Broadway' } }),
  T('s13', ['s108'], 'The Ambry', 'office', 1915, 'terracotta', 25, 3.6, [[20, [5.5, 0, 0]], [0, [7.5, 1.8, 3]]], 'lantern'),
  T('s14', ['s126'], 'Tamsin Court', 'flats', 1998, 'flatsPale', 30, 3.1, [[10, [0, 0, 0]], [0, [2.4, 1, 1]]], 'slab', { buy: { address: '262 Broadway' } }),
  T('s15', ['s144'], 'Blackthorn Exchange', 'office', 1974, 'glassBronze', 37, 3.8, [[0, [6.5, 0.8, 0]]], 'slab'),
  T('s16', ['s159'], 'The Pinchbeck', 'office', 1910, 'brickRed', 21, 3.45, [[18, [0, 0, 0]], [0, [3, 0, 6]]], 'tank'),
  T('s17', ['s174'], 'Corbel House', 'office', 1966, 'ribbon', 25, 3.6, [[5, [5, 0, 0]], [0, [7, 1.6, 1]]], 'frame'),
  T('s18', ['s190'], 'The Quillfeather Building', 'office', 1907, 'terraRose', 17, 3.7, [[0, [0, 0, 0]]], 'dome', { buy: { address: '314 Broadway' } }),
  T('s19', ['s220', 's204'], 'The Merrow Hotel', 'hotel', 2008, 'glassBlue', 35, 3.2, [[9, [6.5, 0, 0]], [0, [9, 6, 4], 1.4]], 'glass'),
  T('s20', ['s238'], 'The Aldwinter', 'flats', 1928, 'brickBuff', 28, 3.2, [[16, [5.5, 0, 0]], [23, [7.5, 2.4, 3]], [0, [9.5, 5, 6]]], 'pyramid'),
  T('s21', ['s254'], 'Fennimore Chambers', 'office', 1923, 'brickBrown', 23, 3.5, [[19, [0, 0, 0]], [0, [2.5, 0.8, 4]]], 'tank'),
  T('s22', ['s269'], 'The Haldane', 'office', 1930, 'limestone', 32, 3.6, [[14, [6, 0, 0]], [24, [8, 2.4, 2.5]], [0, [10, 5, 5.5], 1.4]], 'deco'),
  T('s23', ['s286', 's302'], 'Harbinger Square', 'office', 2014, 'glassGreen', 34, 3.9, [[7, [6, 0, 0]], [0, [7.5, 4.5, 2], 2]], 'sawn'),
  T('s24', ['s315'], 'Pomfret House', 'flats', 1921, 'brickRed', 18, 3.3, [[0, [0, 0, 0]]], 'tank'),
  // the north side
  T('n1',  ['n-124'], 'Stanhope Chambers', 'office', 1914, 'brickBuff', 20, 3.6, [[17, [0, 0, 0]], [0, [2.5, 1, 5]]], 'tank'),
  T('n2',  ['n-107'], 'Regent Rushmore', 'office', 1970, 'eggcrate', 21, 3.7, [[9, [5, 0, 0]], [0, [6.5, 1.6, 2]]], 'frame'),
  T('n3',  ['n-90'], 'The Severin', 'flats', 1919, 'terracotta', 18, 3.3, [[14, [0, 0, 0]], [0, [2.4, 1, 6]]], 'lantern'),
  T('n4',  ['n-73'], 'Cavendish Row', 'flats', 1924, 'brickRed', 15, 3.2, [[12, [5.5, 0, 0]], [0, [7.5, 2, 4]]], 'tank', { why: 'held to 15 storeys and off The Trapdoor: it is south-west of the kart courtyard, where the afternoon sun comes from' }),
  T('n5',  ['n228'], 'Sentinel Broadway', 'office', 2021, 'glassPale', 40, 3.9, [[14, [0, 0, 0]], [0, [2.5, 1.4, 5], 2]], 'sawn', { depth: 46 }),
  T('n6',  ['n252'], 'The Lindqvist', 'office', 1927, 'granite', 27, 3.6, [[15, [6, 0, 0]], [22, [8, 2.4, 3]], [0, [10, 4.8, 6]]], 'deco'),
  T('n7',  ['n269'], 'Gantry House', 'office', 1963, 'ribbon', 23, 3.6, [[0, [0, 0, 0]]], 'slab'),
  T('n8',  ['n300', 'n285'], 'The Orrery', 'office', 1931, 'limestone', 33, 3.65, [[13, [6, 0, 0]], [23, [8, 4, 3]], [0, [10, 8, 6], 1.6]], 'spire'),
  T('n9',  ['n313'], 'Wren Court', 'flats', 2001, 'flatsWarm', 28, 3.1, [[13, [0, 0, 0]], [0, [2.4, 0.8, 2]]], 'slab'),
  // the two ends: over the tall blocks that close the street
  T('w1',  ['end-145'], 'Westgate One', 'office', 1972, 'glassBronze', 39, 3.8, [[0, [4, 0, 4]]], 'slab', { split: [0.06, 0.42] }),
  T('w2',  ['end-145'], 'The Tamarind', 'flats', 1929, 'brickBuff', 31, 3.3, [[21, [9.2, 0, 2]], [0, [11, 3, 4]]], 'pyramid', { split: [0.56, 0.95] }),
  T('e1',  ['end335'], 'Eastgate Tower', 'office', 2017, 'glassBlue', 40, 3.9, [[28, [8, 0, 1]], [0, [8, 2.5, 6]]], 'glass', { split: [0.05, 0.46] }),
  T('e2',  ['end335'], 'The Saltmarsh', 'office', 1930, 'terracotta', 30, 3.7, [[22, [3, 0, 3]], [0, [5.5, 3, 6]]], 'deco', { split: [0.58, 0.95] }),
  // east of the Van Wezel: over the ticket shop and the bookshop, the bar, the hotel (THE STREET'S FILL: their fronts and roofs stay)
  T('f1',  { uw: [[113.0, 4.6], [125.0, 4.6], [125.0, 10.8], [113.0, 10.8]], y: 11.75, feet: [[[113.0, 4.6], [119.4, 4.6], [119.4, 10.8], [113.0, 10.8], 7.6]] }, 'The Prompt Corner', 'flats', 1920, 'brickBuff', 18, 3.2, [[14, [0, 0, 0]], [0, [1.4, 1.6, 0.6]]], 'tank'),
  T('f2',  { uw: [[128.6, 7.4], [137.2, 7.4], [137.2, 19.4], [134.4, 19.4], [128.6, 13.6]], y: 12.2, feet: [[[128.6, 7.4], [131.2, 7.4], [131.2, 16.2], [128.6, 13.6], 5.8]] }, 'Greenroom House', 'office', 1964, 'eggcrate', 21, 3.5, [[0, [0, 0, 0]]], 'slab'),
  T('f3',  { uw: [[137.9, 6.2], [152.6, 6.2], [149.2, 18.4], [137.9, 18.4]], y: 17.35, feet: [[[137.9, 6.2], [144.2, 6.2], [144.2, 18.4], [137.9, 18.4], 15.0]] }, 'Hotel Marquee', 'hotel', 1927, 'brickRed', 26, 3.2, [[19, [0, 0, 0]], [0, [2, 1.6, 1.8]]], 'pyramid'),
  // round the go-karts' courtyard, behind the backs already there: tall to the north, lower to the west and the east, nothing south
  T('k1',  { xz: [[-26.5, 74.6], [-3, 74.6], [-3, 97], [-26.5, 97]], y: 0.2 }, 'Cooper Yard North', 'flats', 1997, 'flatsWarm', 25, 3.1, [[9, [0, 0, 0]], [0, [2.5, 2.5, 2.5]]], 'slab', { street: 0.2 }),
  T('k2',  { xz: [[-52, 74.6], [-29.5, 74.6], [-29.5, 98], [-52, 98]], y: 0.2 }, 'The Farrier Building', 'office', 1922, 'brickBrown', 20, 3.6, [[12, [0, 0, 0]], [17, [2.4, 2, 2]], [0, [4.6, 4, 4]]], 'tank', { street: 0.2 }),
  T('k3',  { xz: [[-80, 74.6], [-55, 74.6], [-55, 96], [-80, 96]], y: 0.2 }, 'Farrier Street Tower', 'office', 1975, 'ribbon', 23, 3.6, [[0, [1, 1, 1]]], 'frame', { street: 0.2 }),
  T('k4',  { xz: [[-90, 40], [-90, 70], [-109, 70], [-109, 46]], y: 0.2 }, 'Lorimer Mews', 'flats', 1926, 'brickRed', 16, 3.2, [[13, [0, 0, 0]], [0, [2.2, 2.2, 2.2]]], 'tank', { street: 0.2 }),
  T('k5',  { xz: [[8.8, 36], [8.8, 63], [-0.6, 63], [-0.6, 36]], y: 0.2 }, 'Stage Row', 'flats', 1959, 'brickWhite', 15, 3.05, [[0, [0, 0, 0]]], 'slab', { street: 0.2 }),
  // the theatres' towers (THEATRES_ON): the assistant's reading of "all the buildings". Over or beside each hall, set back; no part of a hall is touched
  T('tm',  { xz: [[-5.4, -12.5], [29.2, -12.5], [29.2, 16.6], [-5.4, 16.6]], y: 18.32 }, 'Midtown House Tower', 'office', 1930, 'limestone', 40, 3.7, [[9, [0, 0, 0]], [18, [3, 5, 1.5]], [31, [4.4, 7, 3], 1.4], [0, [6, 8.6, 5], 2.2]], 'spire', { theatre: 'midtown' }),
  T('tv',  { xz: [[34.6, 2.6], [51.6, 2.6], [51.6, 28.2], [34.6, 28.2]], y: 0.2 }, 'Van Wezel Tower', 'office', 1970, 'glassPale', 38, 3.8, [[0, [0, 0, 0], 2.6]], 'frame', { theatre: 'vanWezel', street: 0.2, tint: { wall: 0xc9b9d6, trim: 0xe4dcea } }),
  T('tc',  { xz: [[136.8, -9], [152.6, -9], [160.2, 18.6], [136.8, 18.6]], y: 15.3 }, 'Morsani Tower', 'office', 2015, 'glassBlue', 35, 3.9, [[12, [0, 0, 0]], [0, [1.5, 1.2, 1.5], 1.8]], 'glass', { theatre: 'carolMorsani' }),
];

// ---- PLANS
export const area = P => { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };
export const centre = P => [P.reduce((s, p) => s + p[0], 0) / P.length, P.reduce((s, p) => s + p[1], 0) / P.length];
// [{ p, tag }] each edge from p to the next one's, tagged; wound for outward normals
function plan(pts, tags) { const q = pts.map((p, i) => ({ p: p.slice(), t: tags[i] })); if (area(pts) < 0) return q; const n = q.length; return q.map((_, i) => ({ p: q[(n - i) % n].p, t: q[(2 * n - i - 1) % n].t })); }
export const pts = P => P.map(e => e.p);
const cross = (a, u, b, v) => { const d = u[0] * v[1] - u[1] * v[0]; if (Math.abs(d) < 1e-9) return b.slice(); const t = ((b[0] - a[0]) * v[1] - (b[1] - a[1]) * v[0]) / d; return [a[0] + u[0] * t, a[1] + u[1] * t]; };
// every edge moved in by d(tag) metres
export function inset(P, d) {
  const n = P.length, E = P.map((e, i) => { const q = P[(i + 1) % n].p, L = Math.hypot(q[0] - e.p[0], q[1] - e.p[1]), u = [(q[0] - e.p[0]) / L, (q[1] - e.p[1]) / L], k = d(e.t); return { a: [e.p[0] + u[1] * k, e.p[1] - u[0] * k], u, t: e.t }; });
  return E.map((e, i) => { const o = E[(i + n - 1) % n]; return { p: cross(o.a, o.u, e.a, e.u), t: e.t }; });
}
// every corner cut by c metres
export function cut(P, c) {
  if (!c) return P; const n = P.length, out = [];
  for (let i = 0; i < n; i++) { const a = P[(i + n - 1) % n].p, p = P[i].p, b = P[(i + 1) % n].p, la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), k = Math.min(c, la * 0.3, lb * 0.3);
    out.push({ p: [p[0] + (a[0] - p[0]) / la * k, p[1] + (a[1] - p[1]) / la * k], t: 'c' }, { p: [p[0] + (b[0] - p[0]) / lb * k, p[1] + (b[1] - p[1]) / lb * k], t: P[i].t }); }
  return out;
}
const rnd = s => { let a = s >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export { rnd };

// the lots the page has built: each front's prism → { key, side, u0, u1, y1, FL, FR, BR, BL } (the street's corners first)
export function lotsOf(street) {
  const { F, regions, wB } = street, out = [];
  for (const r of regions) {
    if (r.poly.length !== 4 || /TRAPDOOR/i.test(r.name)) continue;
    const q = r.poly.map(p => ({ p, uw: F.uw(p[0], p[1]) })), end = /^the (west|east) end$/.exec(r.name);
    if (end) { const s = end[1] === 'west' ? 1 : -1, near = q.filter(c => Math.abs(c.uw[0] - (s > 0 ? Math.max(...q.map(k => k.uw[0])) : Math.min(...q.map(k => k.uw[0])))) < 1).sort((a, b) => a.uw[1] - b.uw[1]), far = q.filter(c => !near.includes(c)).sort((a, b) => a.uw[1] - b.uw[1]);
      out.push({ key: 'end', side: 'end', u: (near[0].uw[0] + far[0].uw[0]) / 2, y1: r.y1, c: [near[0].p, near[1].p, far[1].p, far[0].p], name: r.name }); continue; }
    const north = Math.max(...q.map(c => c.uw[1])) > 1, wf = north ? 0 : wB, fr = q.filter(c => Math.abs(c.uw[1] - wf) < 0.2).sort((a, b) => a.uw[0] - b.uw[0]), bk = q.filter(c => !fr.includes(c)).sort((a, b) => a.uw[0] - b.uw[0]);
    if (fr.length !== 2) continue;
    out.push({ key: north ? 'n' : 's', side: north ? 'north' : 'south', u: (fr[0].uw[0] + fr[1].uw[0]) / 2, u0: fr[0].uw[0], u1: fr[1].uw[0], y1: r.y1, c: [fr[0].p, fr[1].p, bk[1].p, bk[0].p], name: r.name, shop: /^front at u/.test(r.name) });
  }
  return out;
}
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

export function makePlan(street, { theatres = THEATRES_ON } = {}) {
  const lots = lotsOf(street), F = street.F, towers = [], skipped = [];
  const find = k => { const m = /^(n|s|end)(-?\d+)$/.exec(k), u = +m[2], l = lots.filter(l => l.key === m[1]).sort((a, b) => Math.abs(a.u - u) - Math.abs(b.u - u))[0]; return l && Math.abs(l.u - u) < 3 ? l : null; };
  LIST.forEach((S, index) => {
    if (S.theatre && !theatres) return;
    const look = LOOKS[S.look], t = { id: S.id, index, name: S.name, use: S.use, age: S.age, look: S.look, tint: S.tint || null, fh: S.fh, floors: S.floors, crown: S.crown, theatre: S.theatre || null, buy: S.buy || null, why: S.why || '', tiers: [], lots: [], feet: [] };
    const street0 = S.street ?? GROUND, yA = street0 + SKIN; t.yA = yA; t.street = street0;   // floor 2 starts here
    const yOf = f => yA + (f - 2) * S.fh, up = y => Math.ceil((y - yA) / S.fh + 2 - 1e-6);     // the height a floor starts at; the first floor that starts at or over a height
    let base, y0, skin = null, tags = ['f', 'r', 'b', 'l'];
    if (Array.isArray(S.at)) {
      const L0 = S.at.map(find); if (L0.some(l => !l)) { skipped.push({ id: S.id, name: S.name, why: 'no front at ' + S.at.filter((_, i) => !L0[i]).join(', ') }); return; }
      const own = L0[0]; t.lots = L0.map(l => l.name); t.side = own.side; t.u = own.u;
      let c = own.c;
      if (L0.length > 1) { const o = [...L0].sort((a, b) => a.u - b.u); c = [o[0].c[0], o[o.length - 1].c[1], o[o.length - 1].c[2], o[0].c[3]]; }
      if (S.split) { const [a, b] = S.split; c = [lerp(c[0], c[1], a), lerp(c[0], c[1], b), lerp(c[3], c[2], b), lerp(c[3], c[2], a)]; }
      const cap = (q, m) => { const d = Math.hypot(q[3][0] - q[0][0], q[3][1] - q[0][1]), e = Math.hypot(q[2][0] - q[1][0], q[2][1] - q[1][1]); return [q[0], q[1], lerp(q[1], q[2], Math.min(1, m / e)), lerp(q[0], q[3], Math.min(1, m / d))]; };
      if (S.depth) c = cap(c, S.depth);
      base = plan(c, tags); y0 = Math.max(...L0.map(l => l.y1)) - 0.38;
      if (own.side === 'end') y0 = own.y1 - 0.02;
      if (own.shop) { const s = S.depth ? cap(own.c, S.depth) : own.c; skin = inset(plan(s, tags), g => g === 'f' ? -0.52 : -0.02); y0 = own.y1 + 0.1; t.shop = own.name; t.front = { u: own.u, poly: own.c }; }
      if (L0.length > 1) y0 = Math.max(...L0.map(l => l.y1)) + 0.05;
    } else {
      const c = S.at.uw ? S.at.uw.map(p => F.P(p[0], p[1])) : S.at.xz; if (c.length === 5) tags = ['f', 'r', 'b', 'b', 'l'];
      base = plan(c, tags); y0 = S.at.y; for (const q of S.at.feet || []) t.feet.push({ P: plan(q.slice(0, 4).map(p => F.P(p[0], p[1])), ['f', 'r', 'b', 'l']), y0: q[4], y1: S.at.y + 0.02 }); t.side = S.theatre ? 'theatre' : S.at.uw ? 'north' : 'yard'; t.u = F.uw(...centre(c))[0];
    }
    // the first tier: the skin round the old front, or the lot itself; each next one from a whole floor
    let f = 2;
    S.tiers.forEach(([to, ins, ch], i) => {
      const last = i === S.tiers.length - 1, d = g => g === 'f' ? ins[0] : g === 'b' ? ins[2] : ins[1], flat = !(ins[0] || ins[1] || ins[2]);
      let top = to || S.floors; const P0 = i === 0 && skin && flat ? skin : cut(inset(base, g => d(g) - (skin && flat ? 0.02 : 0)), ch || 0);
      if (i === 0) {
        if (skin && flat) { top = Math.max(top, up(y0) - 1); if (last) top = S.floors; t.tiers.push({ P: P0, y0: yA, f0: 2, f1: top, y1: yOf(top + 1) }); f = top + 1; return; }
        if (skin) { const tp = Math.max(up(y0) - 1, 4); t.tiers.push({ P: skin, y0: yA, f0: 2, f1: tp, y1: yOf(tp + 1), skin: true }); f = tp + 1; top = Math.max(top, f + 1); t.tiers.push({ P: P0, y0: yOf(f), f0: f, f1: top, y1: yOf(top + 1) }); f = top + 1; return; }
        const fs = Math.max(2, up(y0)); if (!last) top = Math.max(top, fs + 1); t.tiers.push({ P: P0, y0, f0: fs, f1: top, y1: yOf(top + 1) }); f = top + 1; return;
      }
      if (last) top = S.floors; if (top < f) return;
      t.tiers.push({ P: P0, y0: yOf(f), f0: f, f1: top, y1: yOf(top + 1) }); f = top + 1;
    });
    // two lots under one tower: from the lower roof up to its first floor, plain wall
    if (Array.isArray(S.at) && S.at.length > 1) S.at.map(find).forEach((l, i) => { if (i === 0 && skin) return; const m = t.tiers[skin ? 1 : 0], ins = S.tiers[0][1]; if (l.y1 - 0.38 < m.y0 - 0.1) t.feet.push({ P: inset(plan(l.c, ['f', 'r', 'b', 'l']), g => g === 'f' ? ins[0] : 0.02), y0: l.y1 - 0.4, y1: m.y0 + 0.02 }); });
    t.top = t.tiers[t.tiers.length - 1].y1; t.y0 = t.tiers[0].y0;
    t.seed = 7919 * (index + 3) >>> 0; t.bay = look.bay;
    towers.push(t);
  });
  return { towers, skipped, lots, frame: { U: F.U, N: F.N } };
}
// which floors a tier's plan serves, and how big: m² of floor f of tower t (its walls' thickness off)
export function floorArea(t, f) { const T = t.tiers.find(x => f >= x.f0 && f <= x.f1) || t.tiers[0]; return Math.abs(area(pts(inset(T.P, () => 0.35)))); }
