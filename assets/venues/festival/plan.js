// WHERE EVERYTHING STANDS. The festival's own frame: x along Broadway (the street's u), z across it (the street's w: 0 the theatres' building line, the road −5 to −17), y up from the road.
// Pure: the page, the crowd and the tests all read it. The road is 12 m wide: a row of stalls each side, faces to the middle, and between them the clear way.
export const ROAD = { n: -5, s: -17, kerb: 0.15 }, ENDS = [0.8, 166.0];              // the two closures
export const LANE = { z0: -12.65, z1: -8.05 };                                          // 4.6 m (15 feet): nothing that cannot walk away ever stands in it
export const WEST = -9.55, EAST = -11.55;                                               // the two streams of strollers, keeping to the right
export const TENT = { w: 3.0, d: 2.7, eave: 2.15, top: 3.15 }, NZ = -6.6, SZ = -15.4;    // a stall's tent and the rows' middles
export const BROWSE = [-1.05, -0.35, 0.35, 1.05], BN = -8.5, BS = -13.52;               // where people stand at a counter
// doors and gates that must stay reachable: [name, u from, u to, side: n the theatres' pavement, s the other]
export const DOORS = [['The Trapdoor, its street doors', -13, -1, 'n'], ['Midtown street doors', 9.4, 14.2, 'n'], ['Theatre 2 street doors', 28.5, 33.4, 'n'], ['Van Wezel, house right', 80.9, 84.7, 'n'], ['Van Wezel street doors', 89.4, 93.8, 'n'], ['Van Wezel, house left', 98.1, 101.9, 'n'], ['Carol Morsani, house right', 167.1, 171.9, 'n'], ['Carol Morsani street doors', 183, 188, 'n'], ['Carol Morsani, house left', 199, 204, 'n'], ['The Trapdoor’s side core (once front at u -57)', -63, -50, 'n'], ['The Quaverley School (front at u -73)', -80, -66, 's'], ['the kart yard’s gate', -130, -50, 'n'], ['The Crooked Stool (front at u -103)', -110, -96, 's'], ['The Humming Wire (front at u 220)', 212, 228, 's'], ['The Persimmon (front at u 286)', 279, 293, 's'], ['The Cold Shoulder, the west end', -130, -112, 's']];
// kind: what it pays (data.json); make: what is on it (stalls.js); q: people queue for it
const S = (u, kind, make, name, o) => ({ u, side: 's', kind, make, name, ...o }), Nn = (u, kind, make, name, o) => ({ u, side: 'n', kind, make, name, ...o }), q = { q: 1 };
const BASE = [
  S(5.5, 'plants', 'flowers', 'Bucket & Bloom'), S(9, 'books', 'books', 'The Dog-Eared Page'), S(12.5, 'books', 'records', 'Crackle & Hiss'), S(16, 'craft', 'prints', 'Inky Fingers'),
  S(27.2, 'craft', 'candles', "Wick's End"), S(30.7, 'drink', 'lemonade', 'The Squeeze', q), S(34.2, 'treat', 'doughnuts', 'Hole Truth', q), S(37.7, 'hot', 'crepes', 'Flat & Folded', q), S(41.2, 'hot', 'sausages', 'Smoke & Mustard', { q: 1, smoke: 1 }), S(44.7, 'hot', 'noodles', 'The Long Noodle', { q: 1, steam: 1 }), S(48.2, 'hot', 'paella', 'One Big Pan', { q: 1, steam: 1 }),
  S(69.2, 'hot', 'dumplings', 'Little Parcels', { q: 1, steam: 1 }), S(72.7, 'hot', 'tacos', 'Corn & Lime', { q: 1, smoke: 1 }), S(76.2, 'drink', 'coffee', 'Second Cup', { q: 1, steam: 1 }), S(79.7, 'goods', 'toys', 'Tumbledown Toys'),
  S(103.2, 'craft', 'knits', 'Loop & Yarn'), S(106.7, 'treat', 'sweets', 'Jar & Scoop'), S(110.2, 'treat', 'floss', 'Spun Cloud', q), S(113.7, 'hot', 'pizza', 'Blister & Char', { q: 1, smoke: 1 }), S(117.2, 'hot', 'skewers', 'Ember & Stick', { q: 1, smoke: 1 }), S(120.7, 'hot', 'curry', 'The Copper Pot', { q: 1, steam: 1 }),
  S(134.7, 'hot', 'smoker', 'Slow Yard', { q: 1, smoke: 1 }), S(138.2, 'hot', 'fries', 'Twice Fried', { q: 1, steam: 1 }), S(141.7, 'treat', 'ices', 'Two Scoops Down', q), S(145.2, 'drink', 'cider', 'Orchard Row', q), S(148.7, 'goods', 'jam', 'Spoon & Jar'),
  Nn(37.7, 'craft', 'jewels', 'Small Bright Things'), Nn(41.2, 'craft', 'pots', 'Thumbprint'), Nn(44.7, 'goods', 'cheese', 'Rind & Rennet'), Nn(48.2, 'goods', 'bread', 'Crumb & Crust'), Nn(51.7, 'craft', 'soap', 'Lather Lane'), Nn(55.2, 'craft', 'hats', 'The Tall Brim'), Nn(58.7, 'faces', 'faces', 'Tigers & Butterflies'), Nn(62.2, 'craft', 'wood', 'Knot & Grain'), Nn(65.7, 'plants', 'plants', 'Fern & Friends'), Nn(69.2, 'craft', 'scarves', 'Selvedge'), Nn(72.7, 'goods', 'honey', 'Hive Nine'), Nn(76.2, 'charity', 'pantry', 'The Full Plate'),
  Nn(106.2, 'books', 'programmes', 'Old Programmes'), Nn(109.7, 'goods', 'fruit', 'The Barrow'), Nn(113.2, 'goods', 'pickles', 'The Brine Line'), Nn(116.7, 'craft', 'lanterns', 'Lantern Works'), Nn(120.2, 'craft', 'leather', 'Strap & Stitch'), Nn(123.7, 'charity', 'paws', 'Second Chance Paws'), Nn(127.2, 'craft', 'glass', 'Marble & Bubble'), Nn(130.7, 'goods', 'vintage', 'Twice Worn'), Nn(134.2, 'craft', 'portraits', 'Ten-Minute Faces'), Nn(137.7, 'goods', 'spice', 'Pinch'), Nn(141.2, 'goods', 'strings', 'Strings & Things'), Nn(144.7, 'charity', 'block', 'The Block Association'),
];
// what a season changes: [make, name] by the stall it takes the place of
const SWAP = {
  spring: { candles: ['seedlings', 'Potting Shed'], cider: ['juice', 'Pressed Today'], knits: ['kites', 'High Wind Kites'] }, summer: { candles: ['shades', 'Shady Business'], cider: ['juice', 'Pressed Today'], knits: ['kites', 'High Wind Kites'] },
  autumn: { flowers: ['pumpkins', 'Patch & Stalk'], ices: ['pies', 'Lattice Pies'], lemonade: ['cider', 'Windfall'], plants: ['pumpkins', 'The Gourd Yard'] },
  winter: { flowers: ['wreaths', 'Holly & Twine'], lemonade: ['cocoa', 'The Deep Cup'], ices: ['chestnuts', 'Hot Chestnuts'], plants: ['wreaths', 'Evergreen Row'], fruit: ['baubles', 'Baubles by the Box'], cider: ['mulled', 'Mulled & Merry'], kites: ['knits', 'Loop & Yarn'] },
  extra: { candles: ['masks', 'Half a Mask'], knits: ['puppets', 'On a String'] },
};
SWAP.winter.ices = ['chestnuts', 'Hot Chestnuts'];
const SMOKES = { chestnuts: 'smoke', cocoa: 'steam', mulled: 'steam' };
export function stallsOf(theme) { const W = SWAP[theme] || {}; return BASE.map((s, i) => { const w = W[s.make], t = { ...s, i, z: s.side === 'n' ? NZ : SZ, ry: s.side === 'n' ? Math.PI : 0 }; if (w) { t.make = w[0]; t.name = w[1]; delete t.smoke; delete t.steam; if (SMOKES[w[0]]) t[SMOKES[w[0]]] = 1; } return t; }); }
export const STALLS = stallsOf('summer'), INFO = { u: 4.8, side: 'n', z: NZ, ry: Math.PI, i: 50 }, AID = { u: 148.2, side: 'n', z: NZ, ry: Math.PI, i: 51 };
export const STAGE = { u: 92, z: -15.35, w: 7.4, d: 2.7, h: 1.0, top: 4.35 }, PA = [86.9, 97.1], STEPS = [96.35, -15.9];
export const TABLES = [52.2, 55.2, 58.2, 61.2, 64.2, 124.4, 127.4, 130.4].map((u, i) => ({ u, z: -15.35, i })), TREE_AT = 2, TREE = { u: 58.2, z: -15.4, r: 1.25 };      // (in winter the great tree stands where the third table is)
export const tablesOf = theme => theme === 'winter' ? TABLES.filter(t => t.i !== TREE_AT) : TABLES;
export const BINS = [[18.7, -14.5], [24.7, -14.5], [50.1, -14.35], [66.95, -14.35], [82.4, -14.6], [101.0, -14.6], [122.5, -14.35], [132.5, -14.35], [35.55, -6.0], [78.5, -6.0], [104.0, -6.0]];
export const LOOS = Array.from({ length: 10 }, (_, i) => ({ u: 153.3 + i * 1.18, z: -15.9 })), GENS = [[151.65, -15.6], [83.4, -16.2]], ARCHES = [7.25, 165.1];
// the closures: water blocks across the road but for the clear way, where one light barrier on wheels stands between the two streams with a steward each side of it
export const BLOCKS = ENDS.flatMap((u, e) => [-5.75, -7.2, -13.55, -15.0, -16.35].map((z, i) => ({ u: u + (e ? 0.75 : -0.75), z, e, i, len: i === 4 ? 1.2 : 1.35 })));
export const LIGHT = ENDS.map((u, e) => ({ u: u + (e ? 1.6 : -1.6), z: (WEST + EAST) / 2, e }));
// the stage's audience: north of the two streams, on the road before the Van Wezel's terrace; and two rows close to the stage
export const WATCH = (() => { const L = []; for (const [z, u0, u1, side] of [[-12.92, 88.6, 95.4, 's'], [-13.42, 88.9, 95.1, 's'], [-8.3, 86.4, 97.8, 'n'], [-7.6, 86.7, 97.5, 'n'], [-6.9, 86.4, 97.8, 'n'], [-6.2, 86.7, 97.5, 'n']]) L.push({ z, side, at: Array.from({ length: Math.floor((u1 - u0) / 0.62) + 1 }, (_, i) => u0 + i * 0.62) }); return L; })();
// the queue at a stall that has one: the k-th person in it. Two files along its own counter
export const QCAP = 6, qAt = (s, k) => [s.u - 0.45 - 0.64 * Math.floor(k / 2), k % 2 ? -12.92 : -13.54], qSeat = (t, k) => { const sd = k < 3 ? -1 : 1; return { x: t.u + sd * 0.72, z: t.z + [-0.58, 0.02, 0.62][k % 3], yaw: sd < 0 ? Math.PI / 2 : -Math.PI / 2, way: t.u + sd * 1.2 }; };
/* ---- SOLID THINGS: [x0, x1, y0, y1, z0, z1, what, id of whose state it follows] */
export function solids(theme = 'summer') {
  const L = [], box = (u, z, w, d, h, what, id) => L.push([u - w / 2, u + w / 2, 0, h, z - d / 2, z + d / 2, what, id]);
  for (const s of stallsOf(theme)) box(s.u, s.z, 2.96, 2.62, 2.1, 'stall ' + s.name, s.i); box(INFO.u, INFO.z, 2.96, 2.62, 2.1, 'information', 50); box(AID.u, AID.z, 2.96, 2.62, 2.1, 'first aid', 51);
  box(STAGE.u, STAGE.z, STAGE.w, STAGE.d, 1.0, 'stage', 60); for (const u of PA) box(u, -14.9, 0.8, 0.8, 2.9, 'speakers', 60); box(STEPS[0], STEPS[1], 0.9, 1.0, 0.6, 'steps', 60);
  for (const t of tablesOf(theme)) box(t.u, t.z, 1.36, 1.8, 0.75, 'table', 61); if (theme === 'winter') box(TREE.u, TREE.z, 1.7, 1.7, 3, 'tree', 61);
  for (const [u, z] of BINS) box(u, z, 0.6, 0.6, 1.05, 'bin', 61); for (const l of LOOS) box(l.u, l.z, 1.1, 1.15, 2.2, 'toilet', 62); for (const [u, z] of GENS) box(u, z, 1.9, 0.95, 1.2, 'generator', 62);
  for (const u of ARCHES) for (const z of [-5.45, -16.6]) box(u, z, 0.5, 0.5, 5, 'arch', 59); for (const b of BLOCKS) box(b.u, b.z, 0.5, b.len, 1.05, 'barrier', 58); for (const l of LIGHT) box(l.u, l.z, 0.3, 1.0, 1.1, 'light barrier', 58); box(MAST[0], MAST[1], 0.5, 0.5, 5.5, 'mast', 59); return L;
}
// what the lines hang from: the street's own lamp posts (midtown.html buildStreet, step 7) and one mast of ours where a crossing left a post out: [u, z]
export const POSTS = { n: [8, 34, 60, 86, 112, 138, 164].map(u => [u, -4.55]), s: [[20.2, -16.72], ...[47, 73, 99, 125, 151].map(u => [u, -17.45])] }, MAST = [20.2, -16.72];
export const PARTS = { barriers: 58, arches: 59, stage: 60, seats: 61, plant: 62, lines: 57 };
