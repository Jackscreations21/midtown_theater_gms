/* DOUBLE, DOUBLE: THE SHARED PLAN  (assets/double-double/plan.js)
   Pure data and a little arithmetic, no three.js: the stage's sizes, the running order, what stands where, how it travels, the marks.
   The sets (scenery.js), the engine and the company all build to it. Marks do not move without everybody being told.

   TWO FRAMES (as in The Worst-Kept Secret).
   THE CONTRACT FRAME (all that leaves the scenery: group, marks, flown): origin the middle of the proscenium line on the deck, +x = STAGE RIGHT = the
   audience's LEFT, +z = UPSTAGE, +y up, metres. The group goes to world (77, 2.557, 0), no turn, no scale.
   THE DESIGN FRAME (everything written in this file): the same turned half round, as the house sees it: X = picture right = STAGE LEFT +, Z = toward the
   house + (the stage is Z < 0). contract = (-X, y, -Z). Angles are degrees about y: 0 faces the house, 90 faces stage left, 180 upstage. */
export const D2R = Math.PI / 180;

/* The Van Wezel's stage house (VWS, VWH in midtown.html, less 77, 2.557, 0). Contract metres. */
export const STAGE = {
  opening: { x0: -8.42, x1: 8.42, top: 7.74 }, wall: 0.52,
  legs: { x: 9.37, out: 12.4, z: [1.38, 4.14, 6.90, 9.66] }, borderY: 9.69,
  house: { x0: -16.76, x1: 19.76, z0: 0.46, z1: 14.02, grid: 23.84, dock: [-3.5, 3.5] },   // dock: the way through the back wall to the scene store
  holes: [[-15.50, -13.70, 2.50, 9.20], [13.70, 15.50, 2.50, 9.20]],
  sets: { n: 54, z0: 1.15, dz: 0.23, x0: -12.4, x1: 12.4 },
};
export const setZ = n => STAGE.sets.z0 + STAGE.sets.dz * (n - 1);
/* The front screen (z 0.60) and the second one (line 10, z 3.22) are the engine's (screens.js) all evening. The house's own hang keeps lines 1 2 3 5 9 11 13 14 16 19 25 26 28 32 37 38 40 45 49: borders and electrics from y 9.7 up. So what has depth and flies
   high goes up between them (z 4.95..6.55 and 7.70..9.35); what is small stops under them (`low` below). */
export const FRONT = { screens: [0.60, 3.22], keep: [0.46, 0.80], second: { line: 10, x: [-7.0, 7.0], y: [.4, 6.75], out: 8 }, lane: 0.86, portal: [1.08, 1.28], portal2: [4.02, 4.20], picture: { x: [-7.6, 7.6], top: 6.9 } };

/* THE RUNNING ORDER. The engine writes seconds and cues over these before build(); here they are the script's guesses. work: how long the scenery moves
   after the scene; LEAD before it (the actors off, the screen in), TAIL after (the crew off). t in setScene(id, t) runs over the scene and into its change. */
export const LEAD = 4, TAIL = 4, WORK = 17;
export const SCENES = [
  { id: 'dd-prologue',     act: 1, place: 'desk',        seconds: 61,  work: 0 },
  { id: 'dd-desk',         act: 1, place: 'desk',        seconds: 25,  work: 0 },
  { id: 'dd-a1-s1',        act: 1, place: 'bureau',      seconds: 370, work: WORK },
  { id: 'dd-a1-s2',        act: 1, place: 'directorate', seconds: 275, work: WORK },
  { id: 'dd-a1-s3',        act: 1, place: 'street',      seconds: 205, work: WORK },
  { id: 'dd-a1-s4',        act: 1, place: 'network',     seconds: 245, work: WORK },
  { id: 'dd-a1-s5',        act: 1, place: 'reading',     seconds: 290, work: WORK },
  { id: 'dd-a1-s6',        act: 1, place: 'flat',        seconds: 185, work: WORK },
  { id: 'dd-a1-s7',        act: 1, place: 'outfit',      seconds: 210, work: WORK },
  { id: 'dd-a1-s8',        act: 1, place: 'street',      seconds: 490, work: 0 },
  { id: 'dd-intermission', act: 0, place: 'interval',    seconds: 900, work: 0 },
  { id: 'dd-a2-entracte',  act: 2, place: 'lobby',       seconds: 45,  work: 0 },
  { id: 'dd-a2-s1',        act: 2, place: 'lobby',       seconds: 260, work: WORK },
  { id: 'dd-a2-s2',        act: 2, place: 'ballroom',    seconds: 405, work: WORK },
  { id: 'dd-a2-s3',        act: 2, place: 'roof',        seconds: 225, work: WORK },
  { id: 'dd-a2-s4',        act: 2, place: 'ballroom',    seconds: 695, work: WORK },
  { id: 'dd-a2-s5',        act: 2, place: 'street',      seconds: 265, work: WORK },
  { id: 'dd-a2-s6',        act: 2, place: 'office',      seconds: 210, work: 0 },
  { id: 'dd-bows',         act: 2, place: 'office',      seconds: 75,  work: 0 },
  { id: 'dd-last',         act: 2, place: 'office',      seconds: 35,  work: 0 },
];
SCENES.forEach((s, i) => { s.n = i; s.cues = s.cues || {}; });
export const changeOf = s => (s.work ? s.work + LEAD + TAIL : 0);
/* The moves' own clock: x < 0 inside the scene, 0..work in the change after it. */
export const workOf = (s, t) => (t <= s.seconds ? t - s.seconds : Math.min(s.work, Math.max(0, t - s.seconds - LEAD)));
export const sceneOf = id => SCENES.find(s => s.id === id) || null;
export const N = {}; const number = () => { for (const s of SCENES) N[{ 'dd-prologue': 'pro', 'dd-desk': 'desk', 'dd-intermission': 'int', 'dd-a2-entracte': 'ent', 'dd-bows': 'bows', 'dd-last': 'last' }[s.id] || s.id.slice(3).replace('a1-s', 's').replace('a2-s', 't')] = s.n; }; number();   // s1..s8, t1..t6

/* SHAPES both the builders and the company use (metres) */
export const DIM = {
  wall: { w: 4.10, r: 5.2, h: 6.2, t: .30 },                         // the curved walls: Bureau on the hollow side, Directorate on the round one
  stair: { w: 3.9, d: 3.9, n: 10, rise: .19, go: .28 },               // ten steps to a landing at 1.90
  shelf: { w: 4.10, d: 1.10, h: 6.3 },
  tower: { w: 5.75, floor: 2.85, rooms: 1.45, roomW: 2.75, plane: .28, drum: 1.03, drumH: 2.45 },   // two rooms each, a revolving door under them
  windows: { bureau: -4.65, network: -1.75, outfit: 1.75, directorate: 4.65, sill: 3.42, top: 5.80, w: 1.36, open: 2.40 }, doors: [-3.22, 3.22],
  flat: { w: 4.1, d: 2.5, h: 3.3, floor: .16 }, porch: { w: 4.1, d: 2.6, floor: .32, wing: 2.4 },
  panel: { L: [6, 1.06], F: [3, .85], B: [3, .80], h: 3.0 },          // the ballroom's folding walls: how many panels, how wide
};
/* WHERE THINGS PLAY: [X, Z, angle] */
export const POSE = {
  deskFront: [0, -1.75, 0], desk: [0, -3.66, 0],                       // ROBIN's desk: behind the front screen from the start, in front of the second one; as that goes up it slides back into the front row, the Bureau's thirteenth
  wallL: [-5.28, -7.75, 23], wallR: [5.28, -7.75, -23], goldL: [-5.00, -6.30, 192], goldR: [5.00, -6.30, 168],
  stair: [0, -6.35, 0], towerL: [-3.22, -6.43, 0], towerR: [3.22, -6.43, 0],
  tvL: [-2.08, -6.75, 180], tvR: [2.08, -6.75, 180], shL: [-3.75, -6.15, 26], shR: [3.75, -6.15, -26], table: [0, -3.45, 0],
  flat: [0, -3.20, 0], office: [0, -3.72, 0], porch: [0, -5.05, 0], yardL: [-5.74, -4.98, 8], yardR: [5.74, -4.98, -8], swivel: [-1.9, -2.6, 0],
  reception: [-4.75, -5.45, 20], lift: [4.35, -6.75, -10], revdoor: [6.75, -4.95, -35], palmA: [2.45, -3.1, 0], palmB: [-7.0, -2.9, 0], palmC: [7.0, -2.9, 0], trolley: [-2.55, -2.9, 25], easel: [2.75, -5.0, -14],
  post: [0, -5.00, 0], stackL: [-7.38, -5.00, 0], stackR: [7.38, -5.00, 180], stackF: [0, -1.44, 90], stackB: [0, -8.40, -90],
  cliffF: [-7.10, -1.80, 90], cliffB: [7.05, -7.55, -90],
  rmA: [-5.15, -2.95, 0], rmB: [-2.75, -7.42, 0], rmC: [2.75, -7.42, 0], rmD: [5.15, -2.95, 0],
  tank: [5.85, -5.6, 0], skylight: [-1.55, -3.35, 0], hut: [-5.55, -6.3, 24],
};
{ let i = 0; for (const Z of [-3.79, -4.99, -6.19]) for (const X of [-4.55, -1.62, 1.62, 4.55]) POSE['dk' + ++i] = [X, Z, 0]; }   // the twelve neat desks and Robin's
/* WHAT FLIES: id -> { line, act, out, h, z: [near, far] depth about the line, x: half width }. out: how high it goes; `low` pieces stop under the house's electrics */
export const HIGH = 10.6, FLY = {
  bureauC:   { line: 31, act: 1, h: 6.2, z: [-.34, .44], x: 3.12, label: 'BUREAU: CENTRE WALL, CLOCK' },
  drape:     { line: 33, act: 1, h: 7.4, z: [-.09, .13], x: 8.7, label: 'PLUM VELVET' },
  mirrorBall:{ line: 6,  act: 1, h: 1.45, z: [-.72, .72], x: .72, in: 4.75, out: 7.80, label: 'MIRROR BALL' },
  facade:    { line: 22, act: 0, h: 7.2, z: [-.22, .94], x: 8.8, label: 'THE STREET' },
  neonGrid:  { line: 35, act: 1, h: 7.2, z: [-.05, .05], x: 9.1, label: 'NETWORK: NEON GRID' },
  neonA:     { line: 15, act: 1, h: 5.9, z: [-.06, .06], x: 6.3, label: 'NETWORK: NEON FRAME' },
  lodge:     { line: 34, act: 1, h: 6.6, z: [-.15, .12], x: 7.0, label: 'LODGE ROOF AND CHIMNEY' },
  hills:     { line: 36, act: 1, h: 8.9, z: [-.03, .03], x: 9.45, label: 'PAINTED SKY AND HILLS' },
  city:      { line: 36, act: 2, h: 8.9, z: [-.03, .03], x: 9.45, label: 'THE CITY' },
  hotel:     { line: 34, act: 2, h: 7.2, z: [-.20, .28], x: 7.6, label: 'HOTEL WALL' },
  letters:   { line: 31, act: 2, h: 5.1, z: [-.22, .22], x: 6.9, label: 'ROOF LETTERS' },
  chandeliers:{ line: 8, act: 2, h: 1.35, z: [-.38, .38], x: 4.6, in: 5.15, out: 8.05, label: 'CHANDELIERS' },
  banners:   { line: 12, act: 2, h: 1.35, z: [-.05, .05], x: 6.2, in: 4.55, out: 8.05, label: 'BANNERS' },
  bulbs:     { line: 4,  act: 2, h: 1.2, z: [-.08, .08], x: 8.0, in: 4.9, out: 8.1, label: 'ROOF BULBS' },
  sign:      { line: 15, act: 2, h: 1.30, z: [-.10, .10], x: 4.3, in: 5.52, out: 8.05, label: 'OFFICE SIGN' },
};
for (const [k, f] of Object.entries(FLY)) { f.id = k; f.in = f.in || 0; f.out = f.out || HIGH; f.Z = -setZ(f.line); }

/* THE STORES. Bays between the legs, |X| 9.45..13.65: 1 = z 1.42..4.10, 2 = z 4.18..6.86, 3 = z 6.94..9.62. The garage: behind the cloths, z 9.9..13.9: the
   stair in the middle, the two window towers either side of it, a lane at z 10.4 in front of the towers to the two upstage corners. DOCK: out through the back wall. */
export const DOCK = [0, -17.5, 0];
export const STORE = {
  wallL: [-11.55, -8.20, 0], wallR: [11.55, -8.20, 0], stair: [0, -11.88, 0], towerL: [-5.08, -12.55, 0], towerR: [5.08, -12.55, 0], shL: [-11.55, -6.27, 180], shR: [11.55, -6.27, 180],
  table: [11.55, -7.17, 0], swivel: [-9.43, -7.31, 0], flat: [-11.55, -2.72, 0], porch: [11.55, -2.72, 0], yardL: [-11.4, -12.0, 0], yardR: [11.4, -12.0, 0],
  reception: [-11.55, -8.28, 0], lift: [10.35, -8.28, 90], revdoor: [12.55, -8.28, 0], stackL: [-10.15, -4.95, 0], stackR: [10.15, -4.95, 180], stackF: [-11.55, -4.75, 0], stackB: [11.55, -4.75, 180], post: [13.2, -4.8, 0],
  rmA: [-12.2, -6.2, 0], rmD: [12.2, -6.18, 0], rmB: [-11.2, -12.0, 0], rmC: [11.2, -12.0, 0], hut: [-13.9, -12.2, 0], tank: [12.55, -3.07, 0], skylight: [10.75, -3.05, 90],
  palmA: [13.3, -1.74, 0], easel: [12.6, -1.74, 0], trolley: [11.6, -1.74, 0], palmC: [10.62, -1.74, 0], palmB: [9.95, -1.74, 0],
};
for (let i = 1; i <= 12; i++) { const k = (i - 1) % 4, r = Math.floor((i - 1) / 4), s = k < 2 ? -1 : 1, inner = k === 1 || k === 2 ? 1 : 0; STORE['dk' + i] = [s * (r ? 13.05 - inner : 11.05), r === 2 || (r === 0 && !inner) ? -5.29 : -4.55, 0]; } STORE.desk = [10.05, -4.55, 0];
export const ACT1 = ['yardL', 'yardR', 'wallL', 'wallR', 'shL', 'shR', 'porch', 'table', 'swivel', 'desk', ...Array.from({ length: 12 }, (_, i) => 'dk' + (i + 1))], ACT2 = ['hut', 'rmB', 'rmC', 'revdoor', 'lift', 'reception', 'rmA', 'stackF', 'stackL', 'post', 'rmD', 'stackB', 'stackR', 'tank', 'skylight', 'palmA', 'easel', 'trolley', 'palmC', 'palmB'];

/* FOOTPRINTS at angle 0 about the piece's own origin: [x0, x1, z0, z1, height]. hands: how many of the crew it takes (0: it is driven by a winch in the deck) */
const DK = [-.48, .48, -.40, .32, 1.15];
export const FOOT = {
  wallL: [-2.13, 2.13, -.42, .46, 6.2, 0], wallR: [-2.13, 2.13, -.42, .46, 6.2, 0], stair: [-1.95, 1.95, -1.95, 1.95, 3.0, 0], towerL: [-2.9, 2.9, -1.35, 1.35, 6.0, 0], towerR: [-2.9, 2.9, -1.35, 1.35, 6.0, 0],
  shL: [-2.06, 2.06, -.58, .58, 6.3, 0], shR: [-2.06, 2.06, -.58, .58, 6.3, 0], table: [-1.4, 1.4, -.45, .45, 1.25, 2], swivel: [-.36, .36, -.36, .36, 1.2, 1], flat: [-2.09, 2.09, -1.29, 1.27, 4.7, 0], porch: [-2.09, 2.09, -1.28, 1.28, 5.0, 0],
  yardL: [-1.15, 1.15, -.20, .48, 1.5, 2], yardR: [-1.15, 1.15, -.20, .48, 1.5, 2], reception: [-1.95, 1.95, -.95, .95, 3.2, 4], lift: [-1.2, 1.2, -.85, .85, 3.6, 4], revdoor: [-1.05, 1.05, -1.05, 1.05, 3.0, 4], post: [-.33, .33, -.33, .33, 3.1, 2], stackL: null, stackR: null, stackF: null, stackB: null,
  rmA: [-1.35, 1.35, -.58, .58, 2.3, 2], rmB: [-1.38, 1.38, -.62, .62, 2.4, 2], rmC: [-1.42, 1.42, -.62, .62, 2.4, 2], rmD: [-1.35, 1.35, -.58, .58, 1.6, 2], tank: [-.95, .95, -.95, .95, 5.3, 3], skylight: [-.94, .94, -.60, .60, 2.4, 2], hut: [-1.17, 1.17, -.62, .84, 3.5, 3],
  palmA: [-.30, .30, -.30, .30, 2.3, 1], palmB: [-.30, .30, -.30, .30, 2.3, 1], palmC: [-.30, .30, -.30, .30, 2.3, 1], trolley: [-.6, .6, -.30, .30, 1.9, 1], easel: [-.36, .36, -.30, .30, 1.7, 1], desk: DK.concat(1),
};
export const FOOT2 = { wallL: [[-1.35, 1.35, -1.34, -.4, 1.3], [-1.05, 1.75, .4, .62, 2.4]], wallR: [[-1.35, 1.35, -1.38, -.4, 2.6], [-1.45, 1.62, .4, .62, 2.5]] };   // what stands against them: the banquette and the bar on the gold side, lockers and cabinets on the other
for (let i = 1; i <= 12; i++) FOOT['dk' + i] = DK.concat(1); for (const k of 'LRFB') FOOT['stack' + k] = [-.02, .8, -.55, .55, 3.0, 2];

/* THE TRACKS: name -> [{ c, t0, t1, w: [waypoints] }]. c is the scene's number n for a change (t0..t1 on workOf's clock), n - 0.5 for what moves inside scene n
   (t0..t1 the scene's own seconds). A thing stands at its last waypoint until its next track. name^ is a flown height, name~ something that works:
   stack?~ 1 folded, 0 drawn out; wings~ the porch's side walls 0 folded, 1 open; post~ its four door frames 0 folded, 1 out; table~ 1 on edge; tuck~ the desks' chairs. */
export function tracks() {
  number(); const T = {}, put = (p, n, a, b, w, own) => { (T[p] || (T[p] = [])).push({ c: own ? n - .5 : n, t0: a, t1: b, w }); }, P = POSE, Q = STORE;
  const tr = (p, n, a, b, ...w) => put(p, n, a, b, w), own = (p, n, a, b, ...w) => put(p, n, a, b, w, 1), fly = (p, n, a, b, dir, o) => put(p + '^', n, a, b, dir > 0 ? [[FLY[p].out], [FLY[p].in]] : [[FLY[p].in], [FLY[p].out]], o), wk = (p, n, a, b, u, v, o) => put(p + '~', n, a, b, [[u], [v]], o), cue = (id, k, d) => { const s = sceneOf('dd-' + id); return s.cues[k] ?? (d < 0 ? s.seconds + d : d); };
  const { s1, s2, s3, s4, s5, s6, s7, s8, t1, t2, t3, t4, t5, t6, int } = N, S = s => (s === 'L' ? -1 : 1);
  /* the opening: on the stamp the second screen goes up and the desk slides back, ROBIN in the chair, into the row */
  own('desk', s1, 3.5, 7, P.deskFront, P.desk);
  /* 1. Bureau to Directorate */
  for (let i = 1; i <= 12; i++) { const k = (i - 1) % 4, r = Math.floor((i - 1) / 4), s = k < 2 ? -1 : 1, inner = k === 1 || k === 2 ? 1 : 0, q = Q['dk' + i], a = [3.9, .8, 1.1][r] + inner * 1.1; tr('dk' + i, s1, a, a + 7.8, P['dk' + i], ...(r ? [] : [[s * 6.4, -3.79, 0]]), [s * 6.9, q[1], 0], q); } wk('tuck', s1, 0, .8, 0, 1);
  tr('desk', s1, 6, 14.4, P.desk, [5.4, -3.5, 0], [6.9, -4.55, 0], Q.desk);
  fly('bureauC', s1, 0, 7.2, -1); for (const s of 'LR') tr('wall' + s, s1, 6.3, 14.8, P['wall' + s], [S(s) * 5.05, -6.85, s === 'L' ? 107 : -107], [P['gold' + s][0], P['gold' + s][1], s === 'L' ? 192 : -192]); tr('stair', s1, 5.4, 13.4, Q.stair, P.stair); fly('drape', s1, 9.6, 16.9, 1); fly('mirrorBall', s1, 11, 16, 1); tr('swivel', s1, 9.6, 17, Q.swivel, [-8.8, -7.31], [-6.9, -4.3], P.swivel);
  /* 2. Directorate to the Street */
  fly('drape', s2, 0, 7.4, -1); fly('mirrorBall', s2, 0, 4.5, -1); for (const s of 'LR') tr('wall' + s, s2, 3.2, 11, P['gold' + s], [S(s) * 6.3, -7.9, S(s) * -60], [S(s) * 7.2, -8.2, 0], Q['wall' + s]); tr('stair', s2, 3.4, 10.6, P.stair, Q.stair); tr('swivel', s2, 8, 16.4, P.swivel, [-7.3, -5.6], [-8.6, -7.31], Q.swivel);
  const towers = (n, a, b, dir, o) => { for (const s of 'LR') { const w = [Q['tower' + s], [S(s) * 5.02, -8.7, 0], [S(s) * 3.3, -6.9, 0], P['tower' + s]]; put('tower' + s, n, a, b, dir > 0 ? w : w.slice().reverse(), o); } };
  towers(s2, 7.8, 15.6, 1); fly('facade', s2, 9.4, 17, 1);
  /* 3. The Street to the Network */
  fly('facade', s3, 0, 7.4, -1); towers(s3, 2.7, 10.4, -1); for (const s of 'LR') tr('sh' + s, s3, 7.4, 16.6, Q['sh' + s], [S(s) * 7.2, -6.27, 180], P['tv' + s]); fly('neonGrid', s3, 9.4, 17, 1); fly('neonA', s3, 9, 16.4, 1);
  /* 4. The Network to the Reading Room: the same two units, turned round */
  fly('neonGrid', s4, 0, 7.4, -1); fly('neonA', s4, 0, 7.2, -1); for (const s of 'LR') tr('sh' + s, s4, 1, 9, P['tv' + s], [S(s) * 4.4, -6.5, s === 'L' ? 150 : -150], P['sh' + s]); fly('drape', s4, 9, 16.6, 1); tr('table', s4, 5.6, 16, Q.table, [7.7, -7.17, 0], [7.28, -6.2, 90], [7.28, -4.0, 90], [4.6, -3.45, 0], P.table); wk('table', s4, 16, 17, 1, 0);
  /* 5. The Reading Room to Robin's flat */
  wk('table', s5, 0, 1.4, 0, 1); tr('table', s5, 1.4, 11.4, P.table, [4.6, -3.45, 0], [7.28, -4.0, 90], [7.28, -6.2, 90], [6.9, -7.17, 0], Q.table); fly('drape', s5, 0, 7.4, -1); for (const s of 'LR') tr('sh' + s, s5, 7.6, 16.8, P['sh' + s], [S(s) * 7.0, -6.27, 180], Q['sh' + s]); tr('flat', s5, 6.4, 16.4, Q.flat, [-2.6, -2.72, 0], P.flat);
  /* 6. The flat to the Outfit */
  tr('flat', s6, 0, 10, P.flat, [-2.6, -2.72, 0], Q.flat); tr('porch', s6, 3.6, 14, Q.porch, [4.4, -2.72, 0], P.porch); wk('wings', s6, 14, 16.8, 0, 1); fly('lodge', s6, 8.6, 16.6, 1); fly('hills', s6, 9, 16.8, 1); for (const s of 'LR') tr('yard' + s, s6, 1.6, 13, Q['yard' + s], [S(s) * 11.0, -10.45, 0], [S(s) * 7.95, -10.45, 0], [S(s) * 7.8, -8.2, 0], [S(s) * 6.4, -6.0, 0], P['yard' + s]);
  /* 7. The Outfit to the Street */
  wk('wings', s7, 0, 2.6, 1, 0); tr('porch', s7, 2.6, 12.6, P.porch, [4.4, -2.72, 0], Q.porch); fly('lodge', s7, 0, 7.4, -1); fly('hills', s7, 0, 7.4, -1); for (const s of 'LR') tr('yard' + s, s7, 2.4, 12.6, P['yard' + s], [S(s) * 6.4, -6.0, 0], [S(s) * 8.0, -8.2, 0], [S(s) * 8.0, -10.45, 0], [S(s) * 11.0, -10.45, 0], Q['yard' + s]); towers(s7, 9.2, 16.4, 1); fly('facade', s7, 9.6, 17, 1);
  /* THE INTERMISSION (its own seconds): Act One goes out by the dock, Act Two comes in, the lobby is set */
  fly('facade', int, 12, 26, -1, 1); towers(int, 26, 42, -1, 1); put('stair', int, 40, 58, [Q.stair, [0, -3.25, 0]], 1);
  { let t = 60; const S0 = k => (Q[k][0] < 0 ? -1 : 1), way = p => { const q = Q[p], s = S0(p); if (/^(porch|tank|skylight|palm.|trolley|easel)$/.test(p)) return [[s * 5.0, q[1], q[2]], [s * 5.0, -7.2, 0], [0, -7.6, 0]]; if (/^(rm[BC]|hut|yard.)$/.test(p)) return [[q[0], p === 'hut' ? -10.55 : -10.45, 0], [s * 7.95, p === 'hut' ? -10.55 : -10.45, 0], [s * 7.95, -7.6, 0], [0, -7.6, 0]]; if (/^sh/.test(p)) return [[s * 7, -6.27, 180], [s * 2, -7.0, 180], [0, -7.6, 180]]; if (/^(rmA|rmD)$/.test(p)) return [[s * 7, -6.18, 0], [0, -7.6, 0]]; if (/^(dk|desk|stack|post)/.test(p)) return [[s * 7.4, /^d[ek]/.test(p) ? q[1] : -6.1, q[2]], [s * 6.6, -6.6, q[2]], [0, -7.6, q[2]]]; if (/^(table|swivel)$/.test(p)) return [[s * 6, q[1], 0], [0, -7.6, 0]]; return [[s * 7, q[1], q[2]], [0, -8.05, q[2]]]; };
    const near = l => l.slice().sort((a, b) => Math.abs(Q[a][0]) - Math.abs(Q[b][0])), out = ['yardL', 'yardR', 'shL', 'shR', ...near(ACT1.filter(p => /^dk/.test(p) && Q[p][0] < 0)), ...near(ACT1.filter(p => /^d[ek]/.test(p) && Q[p][0] > 0)), 'swivel', 'table', 'wallL', 'wallR', 'porch'];
    for (const p of out) { const small = /^d[ek]/.test(p), d = small ? 20 : 23; put(p, int, t, t + d, [Q[p], ...way(p), [0, -13, Q[p][2]], DOCK], 1); t += small ? 6 : 19; } t += 8;
    for (const p of ACT2) { put(p, int, t, t + 26, [DOCK, [0, -13, way(p).slice(-1)[0][2] ?? 0], ...way(p).reverse(), Q[p]], 1); t += 15; } t += 14;
    put('stair', int, t, t + 9, [[0, -3.25, 0], P.stair], 1); t += 10;
    put('reception', int, t, t + 13, [Q.reception, [-7.2, -8.0, 0], P.reception], 1); put('lift', int, t, t + 13, [Q.lift, [7.4, -8.28, 90], P.lift], 1); put('revdoor', int, t + 12, t + 25, [Q.revdoor, [8.0, -8.28, 0], [7.1, -7.3, 0], P.revdoor], 1);
    for (const [p, d] of [['palmB', 0], ['palmC', 10], ['trolley', 20], ['easel', 30], ['palmA', 38]]) put(p, int, t + 16 + d, t + 34 + d, p === 'palmB' ? [Q[p], [8, -1.74, 0], [-5.6, -1.74, 0], P[p]] : [Q[p], [8, -1.74, 0], [p === 'palmC' ? 7.4 : 4.6, -1.95, 0], P[p]], 1);
    fly('hotel', int, t + 74, t + 86, 1, 1); fly('chandeliers', int, t + 74, t + 80, 1, 1); T.ready = t + 86; }
  /* 8. The lobby to the ballroom in four. The hotel wall lifts for the stair to pass under, and stays */
  put('hotel^', t1, 0, 3.2, [[0], [3.6]]); put('hotel^', t1, 13.6, 16.8, [[3.6], [0]]); tr('stair', t1, 2.6, 10.2, P.stair, Q.stair);
  tr('revdoor', t1, 2.4, 8.6, P.revdoor, [7.1, -7.3, 0], [8.0, -8.28, 0], Q.revdoor); tr('lift', t1, 5.4, 12.4, P.lift, [7.4, -8.28, 90], Q.lift); tr('reception', t1, 2.2, 9.6, P.reception, [-7.4, -8.0, 0], Q.reception);
  for (const [p, a] of [['palmA', 0], ['easel', 1], ['trolley', 1.2]]) tr(p, t1, a, a + (p === 'trolley' ? 10.4 : 9), P[p], [p === 'easel' ? 4.6 : 3.2, -1.95, 0], [8, -1.74, 0], Q[p]);
  for (const s of 'LR') { tr('stack' + s, t1, 3.6, 8.2, Q['stack' + s], P['stack' + s]); wk('stack' + s, t1, 11.6, 15.6, 1, 0); }
  tr('rmA', t1, 4, 11.4, Q.rmA, [-5.15, -6.2, 0], P.rmA); tr('rmD', t1, 4, 11.4, Q.rmD, [5.15, -6.2, 0], P.rmD);
  tr('stackF', t1, 6.2, 15, Q.stackF, [-8.2, -6.2, 0], [-6.0, -6.2, 0], [-1.7, -4.4, 40], [-1.0, -1.75, 90], P.stackF); wk('stackF', t1, 15, 16.9, 1, 0); tr('stackB', t1, 6.4, 15, Q.stackB, [8.2, -6.2, 180], [6.0, -6.2, 180], [1.6, -7.6, 230], P.stackB); wk('stackB', t1, 15, 16.9, 1, 0); tr('post', t1, 4.6, 14.2, Q.post, [12.4, -5.9, 0], [8, -6.3, 0], [2.4, -5.4, 0], P.post); wk('post', t1, 14.2, 15.6, 0, 1);
  for (const [p, s] of [['rmB', -1], ['rmC', 1]]) tr(p, t1, 7.4, 15.6, Q[p], [s * 10.6, -10.45, 0], [s * 7.95, -10.45, 0], [s * 7.95, -8.2, 0], [s * 6.6, -7.42, 0], P[p]);
  /* 9. The ballroom to the roof */
  const strike = (n, d, folded) => { if (!folded) { for (const s of 'LRFB') wk('stack' + s, n, d, d + 3, 0, 1); wk('post', n, d, d + 1.4, 1, 0); } };
  strike(t2, 0); fly('hotel', t2, 0, 7.4, -1); fly('chandeliers', t2, 0, 3.6, -1);
  tr('stackF', t2, 3, 11.8, P.stackF, [-1.0, -1.75, 90], [-1.7, -4.4, 40], [-6.0, -6.2, 0], [-8.2, -6.2, 0], Q.stackF); tr('stackB', t2, 3, 11.8, P.stackB, [1.6, -7.6, 230], [6.0, -6.2, 180], [8.2, -6.2, 180], Q.stackB); tr('post', t2, 3, 12.6, P.post, [2.4, -5.4, 0], [8, -6.3, 0], [12.4, -5.9, 0], Q.post);
  tr('rmA', t2, 6.4, 14.2, P.rmA, [-5.15, -6.2, 0], Q.rmA); tr('rmD', t2, 6.4, 14.2, P.rmD, [5.15, -6.2, 0], Q.rmD); for (const s of 'LR') tr('stack' + s, t2, 11.6, 16, P['stack' + s], Q['stack' + s]);
  for (const [p, s] of [['rmB', -1], ['rmC', 1]]) tr(p, t2, 1.4, 9.4, P[p], [s * 6.6, -7.42, 0], [s * 7.95, -8.2, 0], [s * 7.95, -10.45, 0], [s * 10.6, -10.45, 0], Q[p]);
  fly('city', t2, 11.6, 17, 1); T['city^'].slice(-1)[0].w = [[6], [0]]; put('city^', t2, 5, 9.5, [[HIGH], [6]]); fly('letters', t2, 9.4, 16.8, 1); fly('bulbs', t2, 10, 15, 1);
  tr('hut', t2, 4.4, 14, Q.hut, [-13.4, -10.55, 0], [-8.0, -10.55, 0], [-8.0, -8.0, 0], P.hut); tr('tank', t2, 6.6, 14.6, Q.tank, [6.2, -2.95, 0], P.tank); tr('skylight', t2, 4, 13, Q.skylight, [7.6, -3.05, 90], [3, -2.9, 0], P.skylight); tr('palmC', t2, 0, 6, P.palmC, [8, -1.74, 0], Q.palmC); tr('palmB', t2, 2.6, 14.4, P.palmB, [-7.0, -1.74, 0], [8, -1.74, 0], Q.palmB);
  /* 10. The roof back to the ballroom, now with a cake in every room */
  fly('city', t3, 0, 7.4, -1); fly('letters', t3, 0, 7.2, -1); fly('bulbs', t3, 0, 4, -1); tr('hut', t3, 2, 10.8, P.hut, [-8.0, -8.0, 0], [-8.0, -10.55, 0], [-13.4, -10.55, 0], Q.hut); tr('skylight', t3, 2.4, 12, P.skylight, [3, -2.9, 0], [7.6, -3.05, 90], Q.skylight); tr('tank', t3, 0, 7.4, P.tank, [6.2, -2.95, 0], Q.tank);
  fly('hotel', t3, 9.4, 16.8, 1); fly('chandeliers', t3, 11, 15, 1); fly('banners', t3, 12, 16, 1);
  for (const s of 'LR') { tr('stack' + s, t3, 4, 8.4, Q['stack' + s], P['stack' + s]); wk('stack' + s, t3, 13.4, 16.4, 1, 0); } tr('rmA', t3, 4, 11.4, Q.rmA, [-5.15, -6.2, 0], P.rmA); tr('rmD', t3, 4, 11.4, Q.rmD, [5.15, -6.2, 0], P.rmD);
  tr('stackF', t3, 6.2, 15, Q.stackF, [-8.2, -6.2, 0], [-6.0, -6.2, 0], [-1.7, -4.4, 40], [-1.0, -1.75, 90], P.stackF); wk('stackF', t3, 15, 16.9, 1, 0); tr('stackB', t3, 6.4, 15, Q.stackB, [8.2, -6.2, 180], [6.0, -6.2, 180], [1.6, -7.6, 230], P.stackB); wk('stackB', t3, 15, 16.9, 1, 0); tr('post', t3, 4.6, 14.2, Q.post, [12.4, -5.9, 0], [8, -6.3, 0], [2.4, -5.4, 0], P.post); wk('post', t3, 14.2, 15.6, 0, 1);
  for (const [p, s] of [['rmB', -1], ['rmC', 1]]) tr(p, t3, 9, 16.6, Q[p], [s * 10.6, -10.45, 0], [s * 7.95, -10.45, 0], [s * 7.95, -8.2, 0], [s * 6.6, -7.42, 0], P[p]);
  /* THE WALLS COME DOWN, inside Act Two scene 4: one after another, like a fan, then the two middle ones slide away to the sides */
  { const a = cue('a2-s4', 'walls', 34), b = Math.max(a + 9, cue('a2-s4', 'wallsOut', a + 14)), d = (b - a) / 14; own('stackL~', t4, a, a + 4.4 * d, [0], [1]); own('stackR~', t4, a + 1.8 * d, a + 6.2 * d, [0], [1]); own('stackF~', t4, a + 4 * d, a + 7.4 * d, [0], [1]); own('stackB~', t4, a + 5.6 * d, a + 9 * d, [0], [1]); own('post~', t4, a + 7.6 * d, a + 9.4 * d, [1], [0]); own('stackF', t4, a + 7.6 * d, Math.max(b, a + 7.6 * d + 4.8), P.stackF, [-2.4, -1.6, 90], P.cliffF); own('stackB', t4, a + 9 * d, Math.max(b, a + 9 * d + 4.8), P.stackB, [6.3, -8.4, -90], P.cliffB); }
  /* 11. The ballroom to the Street by day */
  fly('hotel', t4, 0, 7.4, -1); fly('chandeliers', t4, 0, 3.6, -1); fly('banners', t4, 0, 3.6, -1);
  tr('rmB', t4, 0, 8, P.rmB, [-6.6, -7.42, 0], [-7.95, -8.2, 0], [-7.95, -10.45, 0], [-10.6, -10.45, 0], Q.rmB); tr('stackB', t4, 0, 1.6, P.cliffB, [5.9, -6.3, -90]); tr('stackB', t4, 1.6, 8.4, [5.9, -6.3, -90], [6.2, -6.2, -180], [8.2, -6.2, -180], [Q.stackB[0], Q.stackB[1], -180]); tr('rmC', t4, 2.4, 10.4, P.rmC, [6.6, -7.6, 0], [7.95, -8.4, 0], [7.95, -10.45, 0], [10.6, -10.45, 0], Q.rmC);
  tr('stackF', t4, 3.6, 12, P.cliffF, [-6.0, -3.5, 60], [-5.6, -6.2, 0], [-8.2, -6.2, 0], Q.stackF); tr('post', t4, 2, 11.6, P.post, [2.4, -5.4, 0], [8, -6.3, 0], [12.4, -5.9, 0], Q.post); tr('rmA', t4, 0, 7.8, P.rmA, [-5.15, -6.2, 0], Q.rmA); tr('rmD', t4, 3.6, 11.4, P.rmD, [5.15, -6.2, 0], Q.rmD); for (const s of 'LR') tr('stack' + s, t4, 9.6, 14, P['stack' + s], Q['stack' + s]);
  towers(t4, 7.6, 15.4, 1); fly('facade', t4, 9.4, 17, 1);
  /* 12. The Street stays; Quill and Marsh rolls in front of it */
  tr('flat', t5, 2, 13, Q.flat, [-3, -2.72, 0], P.office); fly('sign', t5, 10, 15.6, 1);
  return T;
}

/* THE MARKS: a place on a piece is in that piece's own frame and rides on it. kinds: stand, sit, lean, enter, exit, prop. The company's names. */
const M = {}; let cur = null, base = null; const scene = (id, b) => { cur = M['dd-' + id] = {}; base = b || {}; }, k3 = v => Math.round(v * 1000) / 1000 + 0;
function m(name, on, X, Z, a, kind = 'stand', y = 0, extra) { const p = on === 'deck' ? [0, 0, 0] : base[on] || POSE[on], r = p[2] * D2R, wx = p[0] + X * Math.cos(r) + Z * Math.sin(r), wz = p[1] - X * Math.sin(r) + Z * Math.cos(r); let ry = (a + p[2]) * D2R + Math.PI; ry = Math.atan2(Math.sin(ry), Math.cos(ry)); const f = extra?.floor ?? (kind === 'sit' ? 0 : y); cur[name] = { x: k3(-wx), y: k3(y), z: k3(-wz), ry: k3(ry), kind, floor: k3(f), on, ...(extra || {}) }; }
const wings = () => { m('enter-left', 'deck', 9.6, -1.9, -90, 'enter'); m('exit-left', 'deck', 9.6, -1.9, 90, 'exit'); m('enter-right', 'deck', -9.6, -1.9, 90, 'enter'); m('exit-right', 'deck', -9.6, -1.9, -90, 'exit'); };
const wings3 = () => { m('enter-left-up', 'deck', 9.6, -7.2, -90, 'enter'); m('enter-right-up', 'deck', -9.6, -7.2, 90, 'enter'); };
const front = (n, z = -1.55, w = 6.2) => { for (let i = 0; i < n; i++) m('front-' + (i + 1), 'deck', -w + 2 * w * i / (n - 1), z, 0); };
const H = DIM.stair, stairs = () => { m('stair-top', 'stair', 0, -1.15, 0, 'stand', 1.9); m('stair-top-left', 'stair', -1.2, -1.15, 0, 'stand', 1.9); m('stair-top-right', 'stair', 1.2, -1.15, 0, 'stand', 1.9); m('stair-back', 'stair', 0, -1.65, 0, 'enter', 1.9, { note: 'up the ladder behind, on to the landing' }); for (const i of [2, 4, 6, 8]) for (const s of [-1, 1]) m(`stair-${i}-${s < 0 ? 'left' : 'right'}`, 'stair', s * 1.05, 1.95 - H.go * (i - .5), 0, 'stand', H.rise * i); m('stair-middle', 'stair', 0, 1.95 - H.go * 4.5, 0, 'stand', H.rise * 5); m('stair-foot', 'stair', 0, 2.5, 0); };
const street = o => { const W = DIM.windows, F = DIM.tower.floor; wings(); for (const k of ['bureau', 'network', 'outfit', 'directorate']) { const p = o.sit ? 'sit' : 'stand'; m('window-' + k, 'deck', W[k], o.sit ? -7.02 : -6.86, 0, p, F + (o.sit ? .46 : 0), { floor: F }); m('window-' + k + '-back', 'deck', W[k], -7.5, 0, 'enter', F, { note: 'up the ladder behind the tower' }); } m('door-bureau', 'deck', DIM.doors[0], -4.75, 0, 'enter', 0, { note: 'the pavement in front of the revolving door' }); m('door-directorate', 'deck', DIM.doors[1], -4.75, 0, 'enter'); m('door-bureau-in', 'towerL', 0, -.45, 0, 'exit', 0, { held: true, note: 'inside the drum, out of sight; the way on is behind' }); m('door-directorate-in', 'towerR', 0, -.45, 0, 'exit', 0, { held: true }); m('behind-bureau', 'deck', -3.22, -8.3, 0, 'enter', 0, { note: 'behind the towers: the quick change' }); m('behind-directorate', 'deck', 3.22, -8.3, 0, 'enter');
  m('kerb', 'deck', 0, -5.40, 0, 'sit', .32, { note: 'on the step between the doors' }); m('lamp-left', 'deck', -5.85, -4.3, 40, 'lean', 0, { note: 'under the lamp: ALEX' }); m('lamp-right', 'deck', 5.85, -4.3, -40, 'lean'); m('centre', 'deck', 0, -2.4, 0); m('pigeon', 'deck', .8, -4.05, 0, 'prop'); };
const flat = b => { m('desk', 'flat', 1.12, -.98, 0, 'sit', .62, { floor: .16 }); };
for (const id of ['prologue', 'desk']) { scene(id, { desk: POSE.deskFront }); m('desk-chair', 'desk', 0, -.62, 0, 'sit', .47, { note: 'ROBIN, facing the house: seated before the front screen lifts' }); }
scene('a1-s1'); wings(); for (let i = 1; i <= 12; i++) { m('desk-' + i, 'dk' + i, 0, -.60, 0, 'sit', .47); m('by-desk-' + i, 'dk' + i, .72, -.15, 0); } m('desk-chair', 'desk', 0, -.62, 0, 'sit', .47, { note: 'ROBIN: the thirteenth desk, once it has slid back (3.5 to 7 s). Before that 1.91 m nearer the house' }); m('robin-front', 'deck', 0, -2.2, 0); m('chief-door', 'deck', 0, -7.45, 0, 'enter', 0, { note: "PLIMSOLL's own door, under the clock" }); m('chief-front', 'deck', 1.35, -1.6, -20); m('locker', 'wallL', .25, .80, 180, 'stand', 0, { note: 'at ROBERT QUILT' }); m('locker-in', 'wallL', .25, .28, 0, 'exit', .06, { held: true, note: 'inside it' }); m('cabinets', 'wallR', 0, 1.0, 180); m('biscuit-shelf', 'wallR', 1.2, .95, 180, 'stand', 0, { note: 'under the tin, which is much too high' }); front(6);
scene('a1-s2'); wings(); stairs(); m('doorway', 'deck', -7.0, -2.2, 60, 'enter'); m('swivel-chair', 'swivel', 0, 0, 0, 'sit', .50); m('behind-bar', 'goldR', .1, -.62, 180, 'stand', 0, { held: true }); m('bar-left', 'goldR', .95, -1.75, 0); m('bar-right', 'goldR', -.95, -1.75, 0); m('banquette-1', 'goldL', -.9, -.80, 180, 'sit', .46); m('banquette-2', 'goldL', 0, -.92, 180, 'sit', .46); m('banquette-3', 'goldL', .9, -.80, 180, 'sit', .46); m('centre', 'deck', 0, -2.3, 0); front(7);
for (const id of ['a1-s3', 'a1-s8']) { scene(id); street({ sit: id === 'a1-s8' }); front(5); }
scene('a1-s4'); wings(); wings3(); m('chair', 'deck', 2.3, -3.6, -25, 'sit', .47, { held: true, note: "SYBIL's one chair and her smoke pedal come on with her (props)" }); m('rope', 'deck', -1.6, -3.0, 20, 'enter', 0, { note: 'ROBIN lands here' }); m('centre', 'deck', 0, -2.3, 0); for (let i = 0; i < 6; i++) m('still-' + (i + 1), 'deck', [-6.6, -4.9, -5.9, 5.9, 4.9, 6.6][i], [-3.0, -5.2, -4.2, -4.2, -5.2, -3.0][i], [50, 35, 40, -40, -35, -50][i]); m('lamp', 'deck', -3.4, -5.6, 10, 'stand', 0, { note: 'the lamp that is a member of staff' });
scene('a1-s5'); wings(); wings3(); m('table-left', 'table', -.75, -.78, 0, 'sit', .47); m('table-right', 'table', .75, -.78, 0, 'sit', .47); m('table-end-left', 'table', -1.75, 0, 90, 'stand'); m('table-end-right', 'table', 1.75, 0, -90, 'stand'); m('under-table-left', 'table', -.5, 0, 90, 'sit', .0, { held: true }); m('under-table-right', 'table', .5, 0, -90, 'sit', .0, { held: true }); m('ladder-foot', 'shL', .6, 1.15, 180); m('ladder-top', 'shL', .6, .80, 180, 'stand', 1.5, { held: true, note: 'on the rolling ladder, fifth rung; it slides from -1.4 to 1.4 along the shelf (trick ladder)' }); m('shelf-right', 'shR', -.4, 1.1, 180); m('between', 'deck', 0, -6.6, 0, 'enter', 0, { note: 'the gap between the shelves' }); m('centre', 'deck', 0, -2.0, 0);
scene('a1-s6'); wings(); m('bed-lie', 'flat', -1.18, -.35, 0, 'sit', .72, { floor: .16, note: 'head upstage, on the pillow' }); m('bed-edge', 'flat', -.82, .1, 90, 'sit', .70, { floor: .16 }); m('floor', 'flat', .1, .35, 0, 'stand', .16); m('desk-chair', 'flat', .95, -.42, 150, 'sit', .62, { floor: .16 }); m('fridge', 'flat', 1.0, .42, 90, 'stand', .16); m('phone-plimsoll', 'deck', -6.3, -2.2, 25); m('phone-gloria', 'deck', 6.3, -2.2, -25); m('phone-sybil', 'deck', 5.4, -5.6, -20);
scene('a1-s7'); wings(); wings3(); m('porch-door', 'porch', 0, -.82, 0, 'enter', .32); m('porch-front', 'porch', 0, .85, 0, 'stand', .32); m('rocker-left', 'porch', -1.30, -.02, 12, 'sit', .74, { floor: .32 }); m('rocker-right', 'porch', 1.30, -.02, -12, 'sit', .74, { floor: .32 }); m('porch-step', 'porch', 0, 1.5, 0, 'sit', .16, { floor: 0, held: true }); m('rail-left', 'deck', -5.2, -4.42, 15, 'lean'); m('rail-right', 'deck', 5.2, -4.42, -15, 'lean'); m('mule', 'deck', 6.1, -5.75, -14, 'prop', 0, { note: 'looks over the rail (a company puppet)' }); m('pie', 'deck', -1.8, -2.6, 0); m('centre', 'deck', 0, -2.5, 0); front(6);
const lobby = () => { wings(); wings3(); stairs(); m('behind-desk', 'reception', -.1, -.18, 0); m('desk-bell', 'reception', .5, 1.35, 180); m('desk-front', 'reception', -.6, 1.35, 180); m('lift-front', 'lift', 0, 1.35, 0); m('lift-front-back', 'lift', 0, 1.35, 180); for (let i = 0; i < 6; i++) m('lift-in-' + (i + 1), 'lift', [-.6, 0, .6][i % 3], i < 3 ? .10 : -.42, 0, 'stand', .04, { held: true }); m('front-door', 'revdoor', 0, 1.45, 0, 'enter'); m('front-door-in', 'revdoor', 0, 0, 0, 'enter', .03, { held: true }); m('palm', 'palmA', 0, -.55, 0, 'stand', 0, { note: 'ALEX, as a palm: stands behind this one, or in its place' }); m('easel', 'easel', .85, .25, -25); m('trolley', 'trolley', -.95, 0, 90); m('centre', 'deck', 0, -2.0, 0); front(7); };
scene('a2-entracte'); lobby(); scene('a2-s1'); lobby();
const rooms = () => { m('post-A', 'deck', -.95, -4.0, 0); m('post-D', 'deck', .95, -4.0, 0); m('post-B', 'deck', -.95, -6.05, 0); m('post-C', 'deck', .95, -6.05, 0); for (const [r, s, z] of [['A', -1, 0], ['D', 1, 0], ['B', -1, 1], ['C', 1, 1]]) for (let i = 0; i < 5; i++) m(`${r}-${i + 1}`, 'deck', s * (z ? [1.9, 3.4, 4.8, 5.6, 6.4] : [2.2, 3.0, 5.4, 6.4, 6.9])[i], z ? -[6.2, 6.1, 7.4, 6.2, 7.4][i] : -[1.9, 3.7, 4.0, 3.95, 1.75][i], s * [-20, -30, 40, 50, 40][i] * -1 * .6); for (let i = 0; i < 4; i++) m('chair-A' + (i + 1), 'rmA', -1.0 + i * .52, -.1, 55, 'sit', .47, { held: true }); m('hay', 'rmD', .75, .25, -20, 'sit', .47, { held: true }); m('hay-lie', 'deck', 5.7, -2.15, 90, 'sit', 0, { note: 'flat on the floor, head on the bale' }); m('pie-table', 'rmD', -.55, -.95, 0); m('dance-floor', 'rmB', -.35, .05, 0, 'stand', .07, { held: true }); };
scene('a2-s2'); wings(); wings3(); rooms(); m('corridor', 'deck', -8.6, -5.75, 90, 'enter', 0, { note: 'ALEX with the tray' }); m('hook', 'post', 0, .5, 180, 'prop', 1.35, { held: true });
scene('a2-s3'); wings(); wings3(); m('stair-door', 'hut', 0, .95, 0, 'enter'); m('stair-door-in', 'hut', 0, .1, 0, 'enter', 0, { held: true }); m('skylight-sit', 'skylight', -.35, .62, 0, 'sit', .50, { floor: 0, held: true, note: 'ALEX, half a sandwich' }); m('skylight-sit-2', 'skylight', .40, .62, 0, 'sit', .50, { floor: 0, held: true }); m('tank-front', 'tank', 0, 1.5, 0); m('tank-left', 'tank', -1.5, .2, -40); m('tank-ladder', 'tank', 1.35, .5, -120); m('letters-left', 'deck', -2.6, -7.4, 0); m('letters-right', 'deck', 1.9, -7.4, 0); m('behind-letters', 'deck', 0, -8.65, 0); m('centre', 'deck', 0, -1.9, 0); m('parapet', 'deck', 7.0, -3.3, -60, 'lean'); for (let i = 0; i < 4; i++) m('pigeon-' + (i + 1), 'deck', [1.4, 2.0, -3.4, 6.3][i], [-2.6, -3.0, -2.0, -4.0][i], 0, 'prop');
scene('a2-s4'); wings(); wings3(); rooms(); m('platform', 'post', 0, .46, 0, 'stand', .40, { note: 'on the round platform, in front of the post' }); m('platform-A', 'post', -.45, .28, -50, 'stand', .40); m('platform-D', 'post', .45, .28, 50, 'stand', .40); m('platform-B', 'post', -.45, -.28, -130, 'stand', .40); m('platform-C', 'post', .45, -.28, 130, 'stand', .40); m('platform-steps', 'post', 0, .98, 0, 'sit', .20, { floor: 0, held: true, note: 'the quiet end' }); m('centre', 'deck', 0, -2.4, 0); m('back', 'deck', 0, -7.9, 0, 'enter', 0, { note: 'ALEX, at the back of the ballroom, once the walls are gone' }); m('ballroom-door', 'deck', 0, -8.2, 0, 'exit', 0, { note: 'the doors in the hotel wall' });
scene('a2-s5'); street({}); front(7); m('ledger-left', 'deck', -1.5, -3.0, 0); m('ledger-right', 'deck', 1.5, -3.0, 0);
const office = () => { wings(); m('desks-left', 'office', -.45, -.72, 0, 'sit', .62, { floor: .16 }); m('desks-right', 'office', .45, -.72, 0, 'sit', .62, { floor: .16 }); m('office-floor', 'office', 0, .85, 0, 'stand', .16); m('office-left', 'office', -1.45, .75, 20, 'stand', .16); m('office-right', 'office', 1.45, .75, -20, 'stand', .16); m('picture', 'office', 1.30, -.55, 180, 'stand', .16, { note: 'ROBIN, on a chair, straightening it' }); m('june-desk', 'deck', 3.25, -2.7, -15); for (const [k, X] of [['bureau', -4.65], ['network', -1.75], ['outfit', 1.75], ['directorate', 4.65]]) m('window-' + k, 'deck', X, -6.86, 0, 'stand', DIM.tower.floor, { floor: DIM.tower.floor }); m('centre', 'deck', 0, -1.6, 0); front(9, -1.25, 6.6); for (let i = 0; i < 6; i++) m('side-' + (i + 1), 'deck', [-6.4, -5.0, -3.6, 3.6, 5.0, 6.4][i], [-3.1, -3.6, -3.9, -3.9, -3.6, -3.1][i], [25, 20, 15, -15, -20, -25][i]); m('door-bureau', 'deck', DIM.doors[0], -4.8, 0, 'enter'); m('door-directorate', 'deck', DIM.doors[1], -4.8, 0, 'enter'); };
scene('a2-s6'); office(); scene('bows'); office();
export const MARKS = M;

/* THE LOOK. sRGB hex. Four agencies, each its own world; the frame round the stage carries a thin line of each one's colour. */
export const AGENCY = {
  bureau: { line: 0x8fc4e8, wall: 0xd9c19a, a: 0xb9c3cb, b: 0x4f8fb8, teal: 0x2f7f82, mustard: 0xd19a2a }, directorate: { line: 0xf0b545, wall: 0xc9973a, a: 0x5a1f49, b: 0x8c2f5c, brass: 0xc79a4b },
  network: { line: 0xff3d9a, wall: 0x0b0c12, a: 0xff3d9a, b: 0x35d6ff }, outfit: { line: 0xe8903a, wall: 0xa9713e, a: 0x3f5f86, b: 0xd9a35a },
};
