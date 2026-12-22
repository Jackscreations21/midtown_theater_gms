// TAMARIND INTERNATIONAL — the plan (pure data, no three.js, runs in Node too).
//
// Everything on the airfield is laid out in the FIELD FRAME (s, n), metres:
//   s along the main runway, + toward its south-east end (the direction an aircraft on runway 14R flies);
//   n square to it,         + toward the south-west (the terminal side; the right-hand side of runway 14).
// World (game metres, x east, north is -z):  world = C + s*D + n*R   (D = (2000, 2100)/2900, R = D turned right).
// The field frame lies along the district's diagonal, so a 2.5 km runway fits a 2.0 x 2.1 km district.
// A heading phi in the frame means direction (cos phi, sin phi) in (s, n); +phi turns right (clockwise from above).

export const C = [-100, -3050];                                    // the district's centre (its box is x -1100..900, z -4100..-2000)
export const D = [2000 / 2900, 2100 / 2900];
export const R = [-D[1], D[0]];
export const ALPHA = Math.atan2(D[1], D[0]);                       // world angle of +s from +x (toward +z), 46.4 deg
export const DISTRICT = [[-1100, -2000], [900, -2000], [900, -4100], [-1100, -4100]];
export const Y = { grass: 0.70, pave: 0.74, paint: 0.745, road: 0.71 };

export function toWorld(s, n, out = [0, 0]) { out[0] = C[0] + s * D[0] + n * R[0]; out[1] = C[1] + s * D[1] + n * R[1]; return out; }
export function toField(x, z, out = [0, 0]) { const dx = x - C[0], dz = z - C[1]; out[0] = dx * D[0] + dz * D[1]; out[1] = dx * R[0] + dz * R[1]; return out; }
// three.js yaw (rotation.y) of something whose local +x points along field heading phi
export function yawOf(phi) { return -(ALPHA + phi); }
// true compass bearing (deg) of field heading phi
export function bearingOf(phi) { const a = ALPHA + phi; const e = Math.cos(a), sth = Math.sin(a); return ((Math.atan2(e, -sth) * 180 / Math.PI) + 360) % 360; }

// ----------------------------------------------------------------------------------------------------- the runways
// Main runway 14R/32L: 2,500 x 45 m between its ends, blast pads 60 m, thresholds displaced (lights and arrows on the
// displaced pavement) so the approach lights fit inside the fence. GA runway 14L/32R: 1,500 x 30 m, 300 m to the north-east.
export const RUNWAYS = {
  main: { id: 'main', names: ['14R', '32L'], n: 0, s0: -1250, s1: 1250, width: 45, shoulder: 7.5, blast: 60,
    thr: { '14R': -950, '32L': 1010 }, holdN: 90, strip: 75 },
  ga: { id: 'ga', names: ['14L', '32R'], n: -300, s0: -750, s1: 750, width: 30, shoulder: 3, blast: 30,
    thr: { '14L': -750, '32R': 750 }, holdN: 40, strip: 40 },
};
// which end is used in a configuration: config 14 = everyone lands and departs toward +s; config 32 toward -s
export function rwyEnd(rw, cfg) { return cfg === 14 ? rw.names[0] : rw.names[1]; }
export function rwyDir(cfg) { return cfg === 14 ? 1 : -1; }

// ----------------------------------------------------------------------------------------------------- the aircraft types
// Invented types with real proportions. Lengths in metres, speeds m/s. wb = nose-gear to main-gear distance;
// mainX = main gear's distance behind the nose tip; wake: H heavy, M medium, L light.
export const TYPES = {
  narrow:    { name: 'Meridian M180',  len: 37.6, span: 35.8, h: 11.8, dia: 3.95, wb: 12.8, mainX: 20.2, track: 7.6, vapp: 70, vr: 75, a0: 2.35, dec: 2.0, wake: 'M', seats: 180, cls: 'narrow', door: 6.2, doorH: 3.2 },
  regional:  { name: 'Kestrel RJ90',   len: 31.7, span: 28.7, h: 9.9,  dia: 3.0,  wb: 13.4, mainX: 18.6, track: 5.9, vapp: 66, vr: 70, a0: 2.45, dec: 2.0, wake: 'M', seats: 88, cls: 'regional', door: 5.0, doorH: 2.6 },
  turboprop: { name: 'Coastal T72',    len: 27.2, span: 27.1, h: 7.7,  dia: 2.8,  wb: 10.8, mainX: 14.6, track: 4.1, vapp: 57, vr: 56, a0: 2.1, dec: 1.8, wake: 'M', seats: 70, cls: 'turboprop', door: 23.8, doorH: 1.6 },
  wide:      { name: 'Meridian M300',  len: 62.8, span: 60.1, h: 17.0, dia: 5.8,  wb: 25.9, mainX: 32.0, track: 9.8, vapp: 74, vr: 80, a0: 2.15, dec: 1.9, wake: 'H', seats: 290, cls: 'wide', door: 10.2, doorH: 5.0 },
  biz:       { name: 'Swift 600',      len: 20.9, span: 21.0, h: 6.1,  dia: 2.3,  wb: 9.4,  mainX: 12.0, track: 3.8, vapp: 62, vr: 62, a0: 2.9, dec: 2.2, wake: 'L', seats: 10, cls: 'biz', door: 3.4, doorH: 1.3 },
  piston:    { name: 'Wren 172',       len: 8.3,  span: 11.0, h: 2.7,  dia: 1.1,  wb: 1.65, mainX: 3.0,  track: 2.5, vapp: 33, vr: 28, a0: 1.5, dec: 1.3, wake: 'L', seats: 4, cls: 'piston', door: 2.6, doorH: 0.9 },
};

// ----------------------------------------------------------------------------------------------------- the taxi network
// Nodes [s, n]; edges are straight; each route is filleted at its corners (radius by taxiway). Every edge carries the
// configurations it may be used in and the direction: dir '+' = from a to b only, '-' = b to a only, '=' = both.
// One-way flows per configuration keep head-on meetings out of the design (see docs/city-airport.md).
export const NODES = {};
const node = (id, s, n) => (NODES[id] = [s, n]);
// main runway centreline
for (const s of [-1250, -1100, -950, -900, -450, -150, 0, 150, 450, 900, 1010, 1100, 1250]) node('R:' + s, s, 0);
// parallel taxiway A (n 180)
for (const s of [-1250, -950, -900, -762, -600, -462, 462, 600, 762, 900, 950, 1250]) node('A:' + s, s, 180);
// apron taxilane B (n 270)
export const B_N = 270, A_N = 180, P_S = 140, LANE_TOP = 478;
// GA runway, GA taxiway G (n -390), GA apron lane H (n -470)
for (const s of [-750, -250, 250, 750]) node('GR:' + s, s, -300);
for (const s of [-900, -750, -350, -250, 250, 350, 750, 900]) node('G:' + s, s, -390);
node('R2:-900', -900, -300); node('R2:900', 900, -300);   // where the crossings K1/K2 pass the GA runway's extended line (off its pavement)
export const H_N = -470;

export const EDGES = [];   // {a, b, cfg: [14, 32] | 'all', dir: {14: '+'|'-'|'=', 32: ...}, kind, name, radius}
function edge(a, b, kind, name, dir14, dir32, radius) { EDGES.push({ a, b, kind, name, dir: { 14: dir14, 32: dir32 }, radius }); }
// runway centreline segments: landing/takeoff direction per configuration
const rs = [-1250, -1100, -950, -900, -450, -150, 0, 150, 450, 900, 1010, 1100, 1250];
for (let i = 0; i + 1 < rs.length; i++) edge('R:' + rs[i], 'R:' + rs[i + 1], 'runway', '14R/32L', '+', '-', 0);
// A: departures to the 14 end use the west part (-s) in config 14; arrivals use the east part (+s) after a high-speed exit
const as = [-1250, -950, -900, -762, -600, -462, 462, 600, 762, 900, 950, 1250];
for (let i = 0; i + 1 < as.length; i++) {
  const s0 = as[i], s1 = as[i + 1];
  const d14 = s1 <= -600 ? '-' : s0 >= 462 ? (s0 >= 950 ? '-' : '+') : null;   // null: not used in that configuration
  const d32 = s0 >= 600 ? '+' : s1 <= -462 ? (s1 <= -950 ? '+' : '-') : null;
  edge('A:' + s0, 'A:' + s1, 'taxiway', 'A', d14, d32, 45);
}
// end connectors A1 / A9 (departure entry or long-landing exit), perpendicular
edge('A:-1250', 'R:-1250', 'taxiway', 'A1', '+', '-', 40);   // 14: A -> runway (line up); 32: runway -> A (end exit)
edge('A:1250', 'R:1250', 'taxiway', 'A9', '-', '+', 40);      // 14: runway -> A (end exit); 32: A -> runway
// high-speed exits (30 degrees), one-way, used in their own configuration only
edge('R:150', 'A:462', 'rapid', 'A5', '+', null, 300);
edge('R:450', 'A:762', 'rapid', 'A6', '+', null, 300);
edge('R:-150', 'A:-462', 'rapid', 'A4', null, '+', 300);
edge('R:-450', 'A:-762', 'rapid', 'A3', null, '+', 300);
// A <-> B connectors
edge('A:-950', 'B:-950', 'taxiway', 'B1', '-', '+', 40);
edge('A:-600', 'B:-600', 'taxiway', 'B2', '-', '+', 40);
edge('A:600', 'B:600', 'taxiway', 'B3', '+', '-', 40);
edge('A:950', 'B:950', 'taxiway', 'B4', '+', '-', 40);
// runway crossings K1 / K2 (both ways; the runway controller clears every crossing)
edge('A:-900', 'R:-900', 'crossing', 'K1', '=', '=', 40);
edge('R:-900', 'R2:-900', 'crossing', 'K1', '=', '=', 40);
edge('R2:-900', 'G:-900', 'crossing', 'K1', '=', '=', 40);
edge('A:900', 'R:900', 'crossing', 'K2', '=', '=', 40);
edge('R:900', 'R2:900', 'crossing', 'K2', '=', '=', 40);
edge('R2:900', 'G:900', 'crossing', 'K2', '=', '=', 40);
// GA runway
const gr = [-750, -250, 250, 750];
for (let i = 0; i + 1 < gr.length; i++) edge('GR:' + gr[i], 'GR:' + gr[i + 1], 'runway', '14L/32R', '+', '-', 0);
// G taxiway (GA side: one zone, so both ways)
const gs = [-900, -750, -350, -250, 250, 350, 750, 900];
for (let i = 0; i + 1 < gs.length; i++) edge('G:' + gs[i], 'G:' + gs[i + 1], 'taxiway', 'G', '=', '=', 25);
for (const s of [-750, -250, 250, 750]) edge('G:' + s, 'GR:' + s, 'taxiway', 'G' + (gr.indexOf(s) + 1), '=', '=', 22);

// ----------------------------------------------------------------------------------------------------- the stands
// A stand: id (painted number), cls (largest class it takes), stop = the nose gear's stop point, hdg = parked heading,
// lane = the lane it opens on ('B', 'P', 'Q', 'H'), at = where its lead-in leaves the lane (the lane node), bridge
// (a jet bridge) and kind ('contact', 'remote', 'cargo', 'ga', 'static').
export const STANDS = [];
const CLS_RANK = { piston: 0, biz: 1, turboprop: 2, regional: 3, narrow: 4, wide: 5 };
export function fits(stand, cls) { return CLS_RANK[cls] <= CLS_RANK[stand.cls]; }
// the nose-tip line: contact stands stop with the nose tip ~15 m off the building face
const NOSE_TIP_N = 466;
function wingStand(id, s, cls) { STANDS.push({ id, s, cls, kind: 'contact', lane: 'B', at: [s, B_N], hdg: Math.PI / 2, noseTip: [s, NOSE_TIP_N], bridge: true, side: s < 0 ? 'NW wing' : 'SE wing' }); }
function pierStand(id, side, nn, cls) {   // side -1 west face (aircraft heads +s), +1 east face (heads -s)
  const laneS = side * P_S;
  STANDS.push({ id, s: side * 32, nn, cls, kind: 'contact', lane: side < 0 ? 'P' : 'Q', at: [laneS, nn], hdg: side < 0 ? 0 : Math.PI, noseTip: [side * 32, nn], bridge: true, side: side < 0 ? 'pier west' : 'pier east' });
}
wingStand('1', -380, 'wide'); wingStand('2', -310, 'narrow'); wingStand('3', -260, 'narrow'); wingStand('4', -210, 'narrow');
pierStand('5', -1, 432, 'narrow'); pierStand('6', -1, 352, 'wide');
pierStand('7', 1, 352, 'wide'); pierStand('8', 1, 432, 'narrow');
wingStand('9', 210, 'narrow'); wingStand('10', 260, 'narrow'); wingStand('11', 310, 'narrow'); wingStand('12', 380, 'wide');
// remote (bus) stands for regionals and turboprops, stairs not bridges
for (const [id, s] of [['13', -540], ['14', -480], ['15', 480], ['16', 540]]) STANDS.push({ id, s, cls: 'regional', kind: 'remote', lane: 'B', at: [s, B_N], hdg: Math.PI / 2, noseTip: [s, 440], bridge: false, side: 'remote' });
// cargo
for (const [id, s] of [['C1', 690], ['C2', 770]]) STANDS.push({ id, s, cls: 'wide', kind: 'cargo', lane: 'B', at: [s, B_N], hdg: Math.PI / 2, noseTip: [s, 446], bridge: false, side: 'cargo' });
// GA: business-jet stands and piston tie-downs on the GA apron (nose toward the GA terminal, heading -n)
for (const [i, s] of [-300, -260, -220, -180].entries()) STANDS.push({ id: 'J' + (i + 1), s, cls: 'biz', kind: 'ga', lane: 'H', at: [s, H_N], hdg: -Math.PI / 2, noseTip: [s, -532], bridge: false, side: 'GA' });
for (let i = 0; i < 16; i++) { const s = -130 + i * 16; STANDS.push({ id: 'T' + (i + 1), s, cls: 'piston', kind: 'ga', lane: 'H', at: [s, H_N], hdg: -Math.PI / 2, noseTip: [s, -512], bridge: false, side: 'GA' }); }
// H lane nodes at each GA stand
for (const st of STANDS) if (st.lane === 'H') node('H:' + st.s, st.s, H_N);
node('H:-350', -350, H_N); node('H:350', 350, H_N);
{
  const hs = [...new Set(STANDS.filter(s => s.lane === 'H').map(s => s.s).concat([-350, 350]))].sort((a, b) => a - b);
  for (let i = 0; i + 1 < hs.length; i++) edge('H:' + hs[i], 'H:' + hs[i + 1], 'taxilane', 'H', '=', '=', 15);
  edge('G:-350', 'H:-350', 'taxiway', 'H1', '=', '=', 20); edge('G:350', 'H:350', 'taxiway', 'H2', '=', '=', 20);
}
// B lane nodes: the connectors, the pier lanes and every B stand's lead-in
{
  const bs = [...new Set([-950, -600, -P_S, P_S, 600, 950].concat(STANDS.filter(s => s.lane === 'B').map(s => s.s)))].sort((a, b) => a - b);
  for (const s of bs) node('B:' + s, s, B_N);
  for (let i = 0; i + 1 < bs.length; i++) edge('B:' + bs[i], 'B:' + bs[i + 1], 'taxilane', 'B', '-', '+', 40);
  // pier lanes P (west) and Q (east): dead ends, used both ways under a lock
  for (const [lane, sx] of [['P', -P_S], ['Q', P_S]]) {
    const ns = [B_N].concat(STANDS.filter(s => s.lane === lane).map(s => s.nn)).sort((a, b) => a - b);
    for (const nn of ns) if (nn !== B_N) node(lane + ':' + nn, sx, nn);
    const ids = ns.map(nn => nn === B_N ? 'B:' + sx : lane + ':' + nn);
    for (let i = 0; i + 1 < ids.length; i++) edge(ids[i], ids[i + 1], 'taxilane', lane, '=', '=', 30);
  }
}
for (const st of STANDS) {
  st.node = st.lane === 'B' ? 'B:' + st.s : st.lane === 'H' ? 'H:' + st.s : st.lane + ':' + st.nn;
  // stop point of the nose gear for a given type: nose tip on the stop line, gear a little behind it
  st.stopFor = (T) => {
    const dirx = Math.cos(st.hdg), diry = Math.sin(st.hdg), back = T.cls === 'piston' ? 0.9 : T.cls === 'biz' ? 2.6 : T.cls === 'turboprop' ? 3.0 : T.cls === 'wide' ? 5.4 : 4.6;
    let tip = st.noseTip;
    if (st.kind === 'contact' && st.lane !== 'B') tip = [st.noseTip[0], st.noseTip[1]];
    return [tip[0] - dirx * back, tip[1] - diry * back];
  };
}
export const STAND_BY_ID = Object.fromEntries(STANDS.map(s => [s.id, s]));

// lane directions for each lane (the flow a pushed-back aircraft must face), by configuration
export function laneFlow(lane, cfg) {
  if (lane === 'B') return cfg === 14 ? Math.PI : 0;           // B: -s in config 14, +s in 32
  if (lane === 'H') return cfg === 14 ? Math.PI : 0;
  if (lane === 'P' || lane === 'Q') return -Math.PI / 2;        // out of the pier lanes toward B (-n)
  return 0;
}
// paved areas other than runways and taxiways, field frame [s0, s1, n0, n1]
export const APRONS = [
  { id: 'main', r: [-620, 850, B_N - 18, 478], kind: 'apron' },
  { id: 'maint', r: [-890, -655, 240, 300], kind: 'apron' },
  { id: 'fire', r: [-645, -565, 240, 300], kind: 'apron' },
  { id: 'ga', r: [-365, 365, -548, -448], kind: 'apron' },
  { id: 'gaHangar', r: [140, 240, -550, -520], kind: 'apron' },
];
// taxiway widths (m) by name
export function taxiWidth(e) { return e.kind === 'runway' ? 0 : e.name === 'G' || e.name.startsWith('G') || e.name.startsWith('H') ? 15 : e.name === 'B' ? 25 : e.name === 'P' || e.name === 'Q' ? 28 : 23; }

// ----------------------------------------------------------------------------------------------------- the buildings' plan
// Rectangles in the field frame [s0, s1, n0, n1] (+ height); the buildings module draws them, the check keeps the
// movement area clear of them, and the interior round inherits the door list.
export const PLAN = {
  terminalHall: [-115, 115, 520, 604, 24],
  concourse: [-395, 395, 478, 520, 15],
  pier: [-18, 18, 322, 478, 14],
  rotunda: { c: [0, 318], r: 24 },
  carPark: [-125, 125, 668, 778, 16],
  tower: { c: [400, 575], base: [370, 440, 548, 610] },
  cargo: [640, 820, 470, 528, 14],
  fuelFarm: [450, 575, 640, 730],
  fireStation: [-640, -570, 300, 352, 9],
  maint: [[-880, -790, 300, 420, 26], [-775, -685, 300, 420, 26]],
  gaTerminal: [-330, -170, -582, -548, 8],
  tHangars: [[-140, 130, -590, -560], [-140, 130, -640, -610]],
  gaHangar: [150, 230, -620, -550, 14],
  kerb: [-200, 200, 604, 650],
  spine: [235, 295, 600, 1260],
};
// the terminal's doors (exterior positions now; the interior plan in docs/city-airport.md uses the same list)
export const DOORS = [
  ...[-90, -60, -30, 0, 30, 60, 90].map((s, i) => ({ id: 'dep-' + (i + 1), s, n: 604, y: 6.6, w: 4.2, h: 3.2, level: 'departures', what: 'kerb doors to the check-in hall' })),
  ...[-75, -25, 25, 75].map((s, i) => ({ id: 'arr-' + (i + 1), s, n: 604, y: 0.74, w: 5.2, h: 3.0, level: 'arrivals', what: 'arrivals hall to the kerb' })),
  { id: 'carpark-bridge', s: 0, n: 604, y: 6.6, w: 8, h: 3.4, level: 'departures', what: 'the covered bridge from the car park' },
  ...[-300, 300].map((s, i) => ({ id: 'apron-' + (i + 1), s, n: 478, y: 0.74, w: 3.0, h: 3.0, level: 'apron', what: 'bus-gate doors to the remote stands' })),
];

export function inDistrict(x, z, margin = 0) { return x >= -1100 + margin && x <= 900 - margin && z >= -4100 + margin && z <= -2000 - margin; }
