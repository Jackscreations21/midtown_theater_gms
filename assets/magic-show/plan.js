/* THE FIFTH ACE: THE SHARED PLAN  (assets/magic-show/plan.js)
   Pure data and arithmetic, no three.js: the stage, where every lamp hangs, the running order, where every piece is at every second, the marks, the ways. BUILDERS ONLY.

   THE CONTRACT FRAME (all of this file except RIG and SPARKS): origin the middle of the proscenium line on the deck, +x = STAGE RIGHT = the audience's LEFT, +z = UPSTAGE,
   +y up, metres; yaw in degrees about y, 0 = facing the house, 90 = facing stage left (-x). The group goes to world (77, 2.557, 0), no turn, no scale.
   THE DESIGN FRAME (RIG and SPARKS, and the builders' own code): the same turned half round, as the house sees it: X = picture right, Z toward the house. contract = (-X, y, -Z).
   LINE SETS are counted from 0 here (z = 1.15 + 0.23 i), as VWS_HANG counts them; `flown[].line` is one more, as the earlier shows' fly rail has it. */
import { NEW_MID, DOCK, STRIKE, BRING, PLANE, TRACKS as NEW_TRACKS, NEW_PIECE, NEW_VMAX, NEW_FOOT, NEW_VOLUMES } from './apparatus-plan.js';   // (the new pieces: where they are is written there)
export const D2R = Math.PI / 180;
export const TITLE = { title: 'NOW YOU SEE ME LIVE', line: 'TAKE A CARD AT THE DOOR. KEEP IT ALL NIGHT.' };
export const STAGE = {
  opening: { x0: -8.42, x1: 8.42, top: 7.74 }, wall: 0.52, lip: -0.15,
  legs: { x: 7.40, out: 13.6, z: [1.25, 4.22, 7.62, 9.62] }, borderY: 9.69,                      // this show's own legs; the house's (x 9.37 out, z 1.38 4.14 6.90 9.66) fly out for it
  house: { x0: -16.76, x1: 19.76, z0: 0.46, z1: 13.90, grid: 23.84, dock: [-3.5, 3.5] },
  under: { ceil: -1.86, floor: -5.34, slab: -0.31, x: [-12.1, 12.1], z: [.7, 13.9], cols: { x: [0, 3.66, 7.31, 10.97], z: [2.13, 5.49, 8.84, 12.19], w: .31 } },
  sets: { n: 54, z0: 1.15, dz: 0.23, x0: -12.4, x1: 12.4 },
};
export const setZ = i => STAGE.sets.z0 + STAGE.sets.dz * i;
export const HOUSE_LINES = [0, 1, 2, 4, 8, 10, 12, 13, 15, 18, 24, 25, 27, 31, 36, 37, 39, 44, 48];
/* THE TEST SEATS: S1 to S12, eyes */
export const SEATS = { S1: [0, .22, -5.8], S2: [8.7, .22, -3.7], S3: [-8.7, .22, -3.7], S4: [12.3, 1.17, -9.3], S5: [-12.3, 1.17, -9.3], S6: [15.3, 2.29, -14.1], S7: [-15.3, 2.29, -14.1], S8: [0, 2.82, -20.5], S9: [25.3, 6.92, -30.4], S10: [-25.3, 6.92, -30.4], S11: [0, 6.92, -37.2], S12: [0, 7.6, -39.5] };

/* ---- THE RIG (design frame), measured off the owner's photographs and scaled to this opening (docs/magic-show-scenery.md) */
export const PITCH = 1.07;
export const RIG = {
  overhead: { set: 3, Z: -1.84, y: 8.36, w: .40, half: 7.4, unit: 1.55, n: 9 },
  /* THE THREE MAIN TRUSSES, alike: two towers and a header with the same lamps, hung a little off the deck with a moving head under each tower. dh: how much higher they hang while people work
     where they stand (track `rig.up`, 0 in place to 1 up): the first never moves; nobody sees the other two go, for the Black is in. The first keeps the name the rest of the show knows it by. */
  main: [{ n: 1, set: 9, Z: -3.20, X: 6.90, header: 11, dh: 0, key: 'outer' }, { n: 2, set: 32, Z: -8.51, X: 5.60, header: 9, dh: 2.05, key: 'inner' }, { n: 3, set: 40, Z: -10.35, X: 4.90, header: 7, dh: 2.08, key: 'centre' }],
  tower:    { w: .54, y0: .85, top: 7.84, lamps: 7, l0: 1.20, pitch: .97, head: .385, blind: [2.35, 5.05] },
  portal:   { set: 9, Z: -3.20, X: 6.90, w: .54, top: 7.84, header: { y: 7.56, lampY: 7.22, battenY: 6.98, n: 11, pitch: 1.15 }, ribbon: { w: 8, h: .46, y: 7.57, Z: -2.93 } },
  /* THE EYE at the very back: an almond of truss with sixteen lamps along it, and in it our ring, with the spade for a pupil. b: half its height; it rises with the other two */
  eye:      { set: 45, Z: -11.50, y: 2.62, a: 4.20, b: 1.98, w: .22, lamps: 16, dh: 2.75 },
  ring:     { Z: -11.50, y: 2.62, inner: { n: 10, r: .92 }, truss: { r: 1.38, w: .20, dots: 72 }, emblem: .44, step: { half: 0, Z0: -10.42, Z1: -9.72, h: 0 } },
  /* the same eye, smaller, on the face of the black front cloth */
  clothEye: { y: 4.45, a: 3.60, b: 1.50, w: .13, z: .13, lamps: 14, ring: .78 },
  floor:    { Z: -.22, n: 9, pitch: 1.62, quads: [[-3.24, -1.02], [3.24, -1.02]], wedges: [[-6.0, -.45], [-.95, -.42], [.95, -.42], [6.0, -.45]] },
  low:      { X: 5.62, Z: -3.05, y: .36 }, booms: [{ X: 7.08, Z: -9.38, y: 1.95 }, { X: 6.75, Z: -10.55, y: 2.10, star: 1 }],   // (hung from the second truss's own line: they go up when it does)
 
  floorBattens: { Z: -11.63, list: [[-5.4, 1.2], [-3.4, 1.2], [3.4, 1.2], [5.4, 1.2]] },
  gauze:    { set: 19, Z: -5.52, half: 7.30, top: 7.70 }, legs: { X: [7.40, 13.6], h: 10.6 }, back: { set: 46, Z: -11.73, half: 10.2, h: 10.6 },
};
/* THE LED SCREEN. 7.0 by 4.1 keeps the photographs' proportion to the portal from the stalls at this depth (the design's 10 by 6 would hide the portal). Ordinary place: out.
   It hangs downstage of the eye cloth (set 11), so that the card numbers play before both. */
export const SCREEN = { set: 11, Z: -3.68, w: 7.0, h: 4.1, deck: .10, mid: 1.75, high: 3.28, out: 12.5, truss: .30 };
export const CLOTHS = {   // half width, height, out trim
  FC: { set: 14, z: 4.34, half: 7.5, h: 8.0, out: 10.8, label: 'EYE CLOTH' }, MB: { set: 17, z: 5.06, half: 7.5, h: 7.4, out: 10.6, label: 'SCREEN BLACK' }, BD: { set: 29, z: 7.82, half: 8.0, h: 9.0, out: 10.0, open: 2.3, label: 'THE BLACK' },
};
/* THE SPARK UNITS (design frame): the twenty-one of the portal, `L1`..`L6`, `R1`..`R6` up the towers, `H1`..`H9` across the header, along the picture plane and never at the house;
   `F1`..`F6` fountains on the deck; `T1`..`T4` falls from over the stage. v: m/s; life: seconds a spark burns. */
export const SPARKS = [];
for (const [k, s] of [['L', -1], ['R', 1]]) for (let i = 0; i < 6; i++) SPARKS.push({ id: k + (i + 1), set: 'towers', X: s * (i % 2 ? 7.22 : 6.58), y: .85 + i * 1.18, Z: -2.86, dir: i % 2 ? [s * .52, .82, .02] : [-s * .78, .62, .02], v: 5.6, life: .85, cone: .16 });
for (let i = 0; i < 9; i++) SPARKS.push({ id: 'H' + (i + 1), set: 'header', X: (i - 4) * 1.437, y: 6.90, Z: -2.80, dir: [i % 2 ? .25 : -.25, -1, .02], v: 2.6, life: 1.05, cone: .22 });
[[-6.15, -2.25], [-4.6, -2.0], [-2.30, -10.95], [2.30, -10.95], [4.6, -2.0], [6.15, -2.25]].forEach(([X, Z], i) => SPARKS.push({ id: 'F' + (i + 1), set: 'floor', X, y: .20, Z, dir: [0, 1, 0], v: 8.2, life: 1.25, cone: .085 }));
[-3.6, -1.2, 1.2, 3.6].forEach((X, i) => SPARKS.push({ id: 'T' + (i + 1), set: 'falls', X, y: 6.62, Z: -8.30, dir: [0, -1, 0], v: 1.6, life: 1.25, cone: .30 }));

[-1.15, -.42, .42, 1.15].forEach((X, i) => SPARKS.push({ id: 'C' + (i + 1), set: 'crown', X, y: 2.46, Z: -5.60, dir: [X * .25, 1, .10], v: 4.6, life: .9, cone: .30 }));   // (on the crown of the time machine, when it stands over the first trap)

/* ---- THE RUNNING ORDER. One scene a number; every change happens inside a scene, behind the front cloth or the screen. The engine writes `seconds` and `cues` over these, then calls retime(). */
export const SCENES = [
  { id: 'fa-preshow',      act: 0, seconds: 1800, look: 'preshow' },
  { id: 'fa-01',           act: 1, seconds: 52,   look: 'opening', cues: { walk: 9.4, silkUp: 13.99, silkShut: 16.28, swap: 18.57, bar2: 20.85, bar3: 23.14, bar4: 25.42, drop: 26.98, reveal: 27.71, sig1: 27.71, sig2: 32.28, sig3: 36.85, sig4: 41.42, all: 45.99, button: 48.28 } },
  { id: 'fa-01b',          act: 1, seconds: 150,  look: 'opening', cues: { silk: 9, drop: 52, bare: 82, roll: 84, appear: 100, cloth: 124 } },
  { id: 'fa-02',           act: 1, seconds: 140,  look: 'front', cues: { cloth: 8, open: 17.14, shut: 34.29, burst: 51.43, rise: 68.57, burst2: 85.71, end: 125 } },
  { id: 'fa-03',           act: 1, seconds: 116,  look: 'front', cues: { cloth: 19.2, shut1: 38.4, open1: 57.6, shut2: 62.4, open2: 76.8, shut3: 81.6, gone: 88.8, both: 96, button: 100.8, end: 103 } },
  { id: 'fa-04',           act: 1, seconds: 276,  look: 'curtain', cues: { lie: 54.55, rise1: 76.36, hoop: 103.64, down1: 147.27, rise2: 196.36, tableOff: 201.36, gone: 211.36, pull: 240, entrance: 245.45 } },
  { id: 'fa-04b',          act: 1, seconds: 173,  look: 'front', cues: { cloth: 20, on: 30, swap1: 60, swap2: 80, swap3: 100, swap4: 120, leave: 125, step: 140, button: 160, end: 163 } },
  { id: 'fa-05',           act: 1, seconds: 160,  look: 'front', cues: { cloth: 17.14, in: 27.86, wave: 36.43, shut: 42.86, open: 94.29, shut2: 102.86, lid: 137.14, end: 150 } },
  { id: 'fa-splice',       act: 1, seconds: 90,   look: 'front' },
  { id: 'fa-06',           act: 1, seconds: 142,  look: 'front', cues: { volunteer: 11.43, in: 26.67, locks: 34.29, curtain: 53.33, T0: 60.95, lift: 68.57, bang: 106.67, reveal: 114.29, button: 129.52 } },
  { id: 'fa-intermission', act: 0, seconds: 900,  look: 'interval' },
  { id: 'fa-07',           act: 2, seconds: 264,  look: 'blackart', cues: { sparks: 0, sparksOff: 5, dark: 5.2, music: 6.2, chorus1: 58.85, chorus2: 121.46, last: 192.41, cup: 217.4 } },
  { id: 'fa-08',           act: 2, seconds: 143,  look: 'front', cues: { cloth: 18.46, lid: 27.69, getin: 34.62, shut: 43.85, feet: 46.15, part: 55.38, round: 73.85, join: 97, open: 101.54, button: 110.77, end: 115 } },
  { id: 'fa-09',           act: 2, seconds: 124,  look: 'front', cues: { cloth: 15.24, climb: 45.71, inside: 53.33, wave: 57.14, tilt: 62.86, tilted: 68.57, fuse: 76.19, bang: 91.43, button: 106.67, end: 110 } },
  { id: 'fa-10',           act: 2, seconds: 171,  look: 'glass', cues: { on: 0, behind: 43.64, in: 65.45, T0: 87.27, spot: 95.45, bow: 130.91, end: 141.82 } },
  { id: 'fa-11',           act: 2, seconds: 313,  look: 'front', cues: { ask: 4, show: 38.4, cloth: 57.6, in: 79.2, shut: 81.6, flash: 86.4, gone: 87.2, film: 96, filmEnd: 211.2, back: 211.2, table: 237.6, lower: 247.2, landed: 261.6, open: 268.8, button: 297.6, end: 301 } },
  { id: 'fa-12',           act: 2, seconds: 320,  look: 'routine', cues: { silk: 44, sink: 94, down: 108, tug: 124, again: 127.5, change: 137, snap: 139, reveal: 139, cards: 156, emblem: 176, show: 190, sandwich: 290 } },
  { id: 'fa-bows',         act: 2, seconds: 118,  look: 'beams' },
  { id: 'fa-after',        act: 2, seconds: 600,  look: 'walkout' },
];
SCENES.forEach((s, i) => { s.n = i; s.cues = s.cues || {}; });
/* THE FILM in number 11: a scene of its own, after the evening and no part of it, so that the set can be posed for it: value(…, 'fa-film', t) */
export const FILM = { id: 'fa-film', act: 2, seconds: 115.2, film: 1, look: 'front', cues: {}, n: SCENES.length };
export const sceneOf = id => id === 'fa-film' ? FILM : SCENES.find(s => s.id === id);

/* ---- SIZES both the builders and the company use (each piece's own frame: x along contract x, y up from the deck under it, z along contract z) */
export const DIM = {
  frame: { w: 4.8, d: 2.2, h: 2.6, plat: .15, panel: [-1.3, 1.3, -.70, .70], small: [1.85, .495], band: 1.05, flap: .32, tube: .07 }, table: { w: 2.0, d: .88, y: .60, belly: [-.81, .24, -.30, .81, .58, .30], bed: [1.62, .60], down: .24, inset: .12, foot: .20 },
  cage: { w: 1.2, d: 1.2, h: 2.1, hatch: .80, roof: .14, hang: 4.0 }, cabinet: { w: 1.0, h: 2.2, base: 1.3, slab: [.45, .60], shaft: .66, ball: .40 }, case: { w: 1.5, d: .70, h: .70, t: .02 }, car: { l: 3.7, w: 1.65, h: 1.15 }, pallet: { w: 3.8, d: 1.66 }, lifter: { w: 1.2, d: 1.0 },
  traps: { T1: { x: [-1.3, 1.3], z: [5.70, 7.10] }, T2: { x: [-4.95, -4.05], z: [5.95, 6.85] }, T3: { x: [4.0, 5.5], z: [8.10, 9.60] } }, insert: { c: [0, 6.4], side: .66 },
  deck2: { y: -2.20, x: [-5.6, 6.6], z: [5.2, 10.2], stair: { z: [6.9, 7.9], n: 18, x1: 11.46 } }, littleStand: { w: .9, h: .25 }, littleChest: { w: .35, h: .25, d: .22 }, chest: { w: .6, h: .4, d: .35 }, cardTable: { w: 1.2, d: .7, y: .78 },
};

/* ---- EASES: move = slow at both ends; roll = a quick start, a steady pace; line; fall = under gravity from rest */
const clamp = u => (u < 0 ? 0 : u > 1 ? 1 : u);
export const EASE = { move: u => { u = clamp(u); return u * u * u * (u * (6 * u - 15) + 10); }, roll: u => { u = clamp(u); const a = .16, v = 1 / (1 - a); return u < a ? v * u * u / (2 * a) : u > 1 - a ? 1 - v * (1 - u) * (1 - u) / (2 * a) : v * (u - a / 2); }, line: clamp, fall: u => { u = clamp(u); return u * u; } };
export const smooth = EASE.move;

/* ---- THE TRACKS: name -> [first value, [scene, from, to, value, ease, corners between]…]. A value is a number, or [x, z] or [x, z, yaw]. One line runs through the whole evening, so that what
   stands somewhere at the end of a scene stands there at the start of the next. */
export const PLACE = { carousel: [-11.6, 10.65], frameHome: [0, 6.4], frameWing: [10.6, 6.4], tableHome: [0, 6.3], tableWing: [-11.3, 5.0], tableAside: [-2.6, 6.3], cabHome: [0, 6.4], cabWing: [-12.88, 2.0], cabAfter: [-10.5, 8.42], cage: [-4.5, 6.4], carK: [0, 8.87], carWing: [11.7, 10.72], lifterOn: [0, 8.6], lifterOff: [-12.65, 8.72], palletOff: [-11.7, 10.72], chest: [2.4, 1.32] };
let TR = null;
/* the seconds of the interval in which the stage behind stands open, trusses in place, so that all of it can be seen */
export const RIGIN = [330, 696], GLASS_YAW = 10;   // (GLASS_YAW: how far off square the empty frame of number 4b stands, degrees)
export function retime() {
  const c = (id, k, d = 0) => (sceneOf('fa-' + id).cues[k] ?? d), P = PLACE, t6 = c('06', 'T0', 60.95), b6 = c('06', 'bang', 106.67), r6 = c('06', 'reveal', 114.29), t10 = c('10', 'T0', 120), d1 = sceneOf('fa-01').cues, i1 = sceneOf('fa-01b').cues, h2 = sceneOf('fa-02').cues, h3 = sceneOf('fa-03').cues, h5 = sceneOf('fa-05').cues, hg = sceneOf('fa-04b').cues, h9 = sceneOf('fa-09').cues, h8 = sceneOf('fa-08').cues, AIM = -27, hb = sceneOf('fa-11').cues, t7 = c('07', 'dark', 5.2), B = SCENES.length, end = id => sceneOf('fa-' + id).seconds;
  const L = {
    ...NEW_TRACKS,
    /* what flies: the height of its bottom edge */
    'screen.y': [SCREEN.deck, ['01', 2.57, 11, SCREEN.out, 'move'], ['intermission', 4, 14, SCREEN.deck, 'move'], ['07', t7, t7 + 8.3, SCREEN.out, 'move'], ['11', hb.film - 8.6, hb.film - .3, SCREEN.deck, 'move'], ['11', hb.filmEnd + .2, hb.filmEnd + 8.6, SCREEN.out, 'move'], ['after', 3, 12, SCREEN.high, 'move']],
    'MB.y': [CLOTHS.MB.out],
    'FC.y': [CLOTHS.FC.out, ['01b', i1.cloth, i1.cloth + 9, 0, 'move'], ['02', h2.cloth, h2.cloth + 9, CLOTHS.FC.out, 'move'], ['02', h2.end, h2.end + 9, 0, 'move'], ['03', h3.cloth, h3.cloth + 9, CLOTHS.FC.out, 'move'], ['03', h3.end, h3.end + 9, 0, 'move'], ['04', 30, 39, CLOTHS.FC.out, 'move'], ['04', end('04') - 12, end('04') - 3, 0, 'move'], ['04b', hg.cloth, hg.cloth + 9, CLOTHS.FC.out, 'move'], ['04b', hg.end, hg.end + 9, 0, 'move'], ['05', h5.cloth, h5.cloth + 9, CLOTHS.FC.out, 'move'], ['05', h5.end, h5.end + 9, 0, 'move'], ['06', 0, 9, CLOTHS.FC.out, 'move'], ['intermission', 4, 13, 0, 'move'], ['intermission', 300, 309, CLOTHS.FC.out, 'move'], ['07', end('07') - 14, end('07') - 5, 0, 'move'], ['08', h8.cloth, h8.cloth + 9, CLOTHS.FC.out, 'move'], ['08', h8.end, h8.end + 9, 0, 'move'], ['09', h9.cloth, h9.cloth + 9, CLOTHS.FC.out, 'move'], ['09', h9.end, h9.end + 9, 0, 'move'], ['10', 18, 27, CLOTHS.FC.out, 'move'], ['10', end('10') - 11, end('10') - 2, 0, 'move'], ['11', hb.cloth, hb.cloth + 9, CLOTHS.FC.out, 'move'], ['11', hb.film - 4, hb.film + 5, 0, 'move'], ['12', 1, 10, CLOTHS.FC.out, 'move']],
    'BD.y': [CLOTHS.BD.out, ['intermission', RIGIN[1] - 9, RIGIN[1], 0, 'move'], ['08', .2, 7.5, CLOTHS.BD.out, 'move']],
    'BD.open': [0],
    'cage.y': [12.5, ['splice', 58, 76, 0, 'move'], ['06', t6 + 7.62, t6 + 20, DIM.cage.hang, 'roll'], ['06', b6, b6 + .87, .30, 'fall'], ['intermission', 62, 66, 0, 'move'], ['intermission', 70, 88, 12.5, 'move']],
    'cage.roof': [12.5, ['splice', 58, 76, 0, 'move'], ['06', t6 + 7.62, t6 + 20, DIM.cage.hang, 'roll'], ['intermission', 40, 52, .30, 'move'], ['intermission', 62, 66, 0, 'move'], ['intermission', 70, 88, 12.5, 'move']],
    'cage.walls': [0, ['06', b6 + .8, b6 + 1.4, 1, 'fall'], ['intermission', 53, 60, 0, 'move']],            // 1: fallen open flat
    'cage.curtain': [0, ['06', c('06', 'curtain', 185), c('06', 'curtain', 185) + 3, 1, 'move'], ['06', r6 + 5, r6 + 8, 0, 'move']], 'cage.door': [0, ['06', 10, 12.5, 1, 'move'], ['06', c('06', 'locks', 34.29) - 3, c('06', 'locks', 34.29) - .6, 0, 'move']], 'cage.hatch': [0, ['06', t6 + 1.7, t6 + 2.4, 1, 'move'], ['06', t6 + 6.1, t6 + 6.8, 0, 'move']], 'cage.figure': [0, ['06', t6 + 8.2, t6 + 8.9, 1, 'move'], ['06', b6 - 1.6, b6 - 1, 0, 'move']],
    'chest.y': [5.60, ['11', hb.lower, hb.landed, .86, 'roll'], ['12', 2, 20, 5.60, 'roll'], ['film', 0, .01, .86, 'move'], ['film', 66, 93.6, 5.60, 'roll']], 'chest.lid': [0, ['11', hb.open, hb.open + 1.4, 1, 'move'], ['11', hb.end, hb.end + 1.6, 0, 'move'], ['film', 0, .01, 1, 'move'], ['film', 54, 55.4, 0, 'move']], 'chest.floor': [0, ['11', hb.landed + .6, hb.landed + 1.6, 1, 'move'], ['11', hb.open + 11, hb.open + 12, 0, 'move']], 'chestStand.shelf': [0, ['11', hb.landed + 1.8, hb.landed + 4.6, 1, 'move'], ['11', hb.open + 8, hb.open + 10.6, 0, 'move']], 'chestStand': [[-9.25, 4.56], ['intermission', 702, 722, [9.6, 1.56], 'roll', [[-7.0, 4.56], [-5.2, 3.9], [-4.2, 1.7], [7.6, 1.66]]], ['11', hb.table, hb.table + 9.4, P.chest, 'roll', [[7.6, 1.66], [5.0, 1.66]]], ['12', 22, 34, [9.6, 1.56], 'roll', [[5.0, 1.66], [7.6, 1.66]]], ['film', 0, .01, P.chest, 'move']],
    'form.y': [-1, ['04', c('04', 'rise2', 230), c('04', 'rise2', 230) + 11, 2.30, 'move'], ['04', c('04', 'pull', 280) + 1, c('04', 'pull', 280) + 7, 11.5, 'move']],   // -1: folded flat in its place on the table; once flown it stays in the loft
    /* the second and third trusses and the eye: 1 = up out of the way. In place whenever the Black is out and the ground under them is clear */
    'rig.up': [0, ['01b', 1, 7.5, 1, 'move'], ['intermission', RIGIN[0], RIGIN[0] + 9, 0, 'move'], ['intermission', RIGIN[1] - 11, RIGIN[1] - 1, 1, 'move'], ['after', 37, 47, 0, 'move']], 'rig.more': [0], 'rig.load': [0, ['01b', 8, 16, 1, 'move'], ['02', .2, 6.2, 0, 'move'], ['intermission', 188, 194, 1, 'move'], ['intermission', 240, 246, 0, 'move'], ['08', h8.end + 9.4, h8.end + 15.4, 1, 'move'], ['10', 10.5, 16.5, 0, 'move'], ['11', .5, 6.5, 1, 'move'], ['11', 158, 164, 0, 'move']], 'eye.up': [0, ['01b', 1, 7.5, 1, 'move'], ['intermission', RIGIN[0], RIGIN[0] + 9, 0, 'move'], ['intermission', RIGIN[1] - 11, RIGIN[1] - 1, 1, 'move']],
    /* the deck's machines: the top of each platform; lids 1 = open */
    'T1.y': [-2.2, ['01', 14.80, 18.40, .15, 'roll'], ['01b', i1.silk + 2.4, i1.silk + 6, -2.2, 'roll'], ['01b', i1.silk + 9, i1.silk + 12.6, .15, 'roll'], ['01b', i1.drop - 5, i1.drop - 1.4, -2.2, 'roll'], ['02', h2.shut + 3.4, h2.shut + 7, 0, 'roll'], ['02', h2.rise + 2.4, h2.rise + 6, -2.2, 'roll'], ['02', h2.burst2 - 7.2, h2.burst2 - 3.6, 0, 'roll'], ['03', 9, 12.6, -2.2, 'roll'], ['11', 53.8, 57.4, 0, 'roll'], ['11', hb.shut + .6, hb.shut + 4.2, -2.2, 'roll'], ['12', 26, 29.6, .15, 'roll'], ['12', c('12', 'down', 154), c('12', 'down', 154) + 3.6, -2.2, 'roll'], ['12', c('12', 'again', 127.5) + 4.2, c('12', 'again', 127.5) + 7.8, .15, 'roll'], ['after', 270, 273.6, -2.2, 'roll']], 'T1.lid': [1, ['01b', i1.drop - 1.3, i1.drop - .1, 0, 'move'], ['02', h2.shut + 1, h2.shut + 2.2, 1, 'move'], ['03', 12.7, 13.9, 0, 'move'], ['11', 52.6, 53.7, 1, 'move'], ['11', hb.shut + 4.3, hb.shut + 5.4, 0, 'move'], ['12', 24.5, 25.7, 1, 'move'], ['12', c('12', 'down', 154) + 3.8, c('12', 'down', 154) + 4.8, 0, 'move'], ['12', c('12', 'again', 127.5) + 2.8, c('12', 'again', 127.5) + 3.9, 1, 'move'], ['after', 273.8, 275, 0, 'move']],
    'T1.insert': [0, ['splice', 2, 12, 1, 'move'], ['11', 1.5, 11.5, 0, 'move']], 'insert.lid': [0, ['09', 14.4, 15.2, 1, 'move'], ['09', h9.tilt + 1, h9.tilt + 1.9, 0, 'move'], ['06', t6 + 7.9, t6 + 8.7, 1, 'move'], ['06', t6 + 24.2, t6 + 25, 0, 'move'], ['10', 33.4, 34.4, 1, 'move'], ['10', t10 + 6, t10 + 7, 0, 'move']], 'T1bobbin.y': [-2.2, ['06', t6 + 9.4, t6 + 12.2, .15, 'roll'], ['06', t6 + 21, t6 + 23.8, -2.2, 'roll'], ['09', 15.3, 17.5, -.75, 'roll'], ['09', h9.wave + 2.8, h9.wave + 4.6, -2.2, 'roll'], ['10', 35.5, 38.3, .60, 'roll'], ['10', t10 + 1.8, t10 + 4.6, -2.2, 'roll']],
    'T2.lid': [0, ...[['shut1', h3.open1 - 2.1], ['shut2', h3.open2 - 2.1], ['shut3', h3.shut3 + 6]].flatMap(([k, z]) => [['03', h3[k] + 1.1, h3[k] + 2.1, 1, 'move'], ['03', z, z + 1, 0, 'move']]), ['06', t6 + .9, t6 + 1.9, 1, 'move'], ['06', t6 + 6.3, t6 + 7.3, 0, 'move']], 'T3.y': [-2.2, ['03', 14.6, 17.8, 0, 'roll'], ...[['shut1', 'open1'], ['shut2', 'open2'], ['shut3', 'both']].flatMap(([a, b]) => [['03', h3[a] + .5, h3[a] + 3.7, -2.2, 'roll'], ['03', h3[b] - 4, h3[b] - .8, 0, 'roll']]), ['04', 24, 27.2, -2.2, 'roll'], ['09', h9.bang - 7.4, h9.bang - 4.2, 0, 'roll'], ['09', h9.end + 11, h9.end + 14, -2.2, 'roll']], 'T3.lid': [0, ['03', 13.3, 14.4, 1, 'move'], ['04', 27.3, 28.4, 0, 'move'], ['09', 10.2, 11.3, 1, 'move'], ['10', .1, .9, 0, 'move']],
    /* the frame and its cloth: the height of the cloth's top edge over the deck */
    /* the card house: the two halves come on with their insides to the house, are turned in and shut; down off their castors before the lift stirs; burst, put up again, burst; and off behind the eye cloth */
    houseL: [[10.50, 8.50, 0], ['02', .5, 15, [-4.5, 6.4, 90], 'roll', [[6.0, 8.62, 0], [3.6, 7.4, 20], [1.5, 6.4, 60]]], ['02', h2.shut - 4, h2.shut, [-.675, 6.4, 0], 'roll', [[-3.2, 6.4, 60]]], ['02', h2.end + 9.6, h2.end + 14, [-1.6, 6.1, 0], 'roll'], ['03', 5.5, 18, [-12.9, 8.62, 0], 'roll', [[-2.4, 8.1, 0], [-5, 8.62, 0]]], ['intermission', 152.5, 190, [...DOCK.houseL, 0], 'roll', [[6.5, 8.62], [6.5, 10.65], [7.3, 10.65], [7.3, 12.85], [0, 12.85], [1.2, 18.4], [1.2, 20.5]].map(q => [...q, 0])]],
    houseR: [[11.88, 8.50, 0], ['02', 1.5, 12.5, [4.5, 6.4, -90], 'roll', [[6.2, 8.62, 0], [5.0, 7.0, -75]]], ['02', h2.shut - 4, h2.shut, [.675, 6.4, 0], 'roll', [[3.2, 6.4, -60]]], ['02', h2.end + 9.6, h2.end + 14, [1.6, 6.1, 0], 'roll'], ['03', 7.2, 19.4, [-11.5, 8.62, 0], 'roll', [[-.6, 8.1, 0], [-3.6, 8.62, 0]]], ['intermission', 143, 180, [...DOCK.houseR, 0], 'roll', [[6.5, 8.62], [6.5, 10.65], [7.3, 10.65], [7.3, 12.85], [0, 12.85], [0, 18.55]].map(q => [...q, 0])]],
    /* the two booths: on over the two traps behind the cloth, their curtains open; shut and opened on the bar; away the other side */
    boothB: [[-10.86, 8.62], ['02', h2.end + 9.6, h2.end + 15, [-6.2, 8.62], 'roll'], ['03', 0, 10.5, [4.75, 8.85], 'roll'], ['03', h3.end + 9.5, h3.end + 12, [4.75, 6.2], 'roll'], ['04', 21, 30.5, [11.08, 8.62], 'roll', [[6.3, 7.0], [6.5, 8.62]]], ['intermission', 16, 41, DOCK.boothB, 'roll', [[6.5, 8.62], [6.5, 10.65], [7.3, 10.65], [7.3, 12.85], [0, 12.85], [0, 14.6], [1.5, 16.2]]]],
    boothA: [[-12.55, 8.62], ['02', h2.end + 11.4, h2.end + 15, [-10.0, 8.62], 'roll'], ['03', .8, 7.6, [-4.5, 6.4], 'roll', [[-6.4, 8.62]]], ['04', 9, 26, [12.78, 8.62], 'roll', [[1.5, 6.0], [2.25, 8.62]]], ['intermission', 23, 49, DOCK.boothA, 'roll', [[6.5, 8.62], [6.5, 10.65], [7.3, 10.65], [7.3, 12.85], [0, 12.85], [-1.2, 15.6]]]],
    'boothA.ledge': [0, ['03', 11.2, 11.8, 1, 'move'], ['03', h3.end + 9, h3.end + 9.4, 0, 'move']],
    ...Object.fromEntries([['boothA', ['shut1', 'open1', 'shut2', 'open2', 'shut3', 'gone']], ['boothB', ['shut1', 'open1', 'shut2', 'open2', 'shut3', 'both']]].flatMap(([b, k]) => [[b + '.seat', [0, ['03', 10.7, 11.1, 1, 'move'], ['03', h3.end + 9.1, h3.end + 9.4, 0, 'move']]], [b + '.open', [0, ['03', 11.6, 12, 1, 'move'], ...k.map((q, i) => ['03', h3[q], h3[q] + .4, i % 2, 'move']), ['04', 0, .4, 0, 'move']]], [b + '.lamps', [0, ['03', h3.cloth + .2, h3.cloth + 1.2, 1, 'move'], ['03', h3.end + 9, h3.end + 9.4, 0, 'move']]]])),
    'houseL.seat': [0, ['02', h2.shut + .1, h2.shut + .5, 1, 'move'], ['02', h2.end + 9, h2.end + 9.4, 0, 'move']], 'houseR.seat': [0, ['02', h2.shut + .1, h2.shut + .5, 1, 'move'], ['02', h2.end + 9, h2.end + 9.4, 0, 'move']],
    'houseL.fall': [0, ['02', h2.burst, h2.burst + .7, 1, 'fall'], ['02', h2.rise, h2.rise + 2.14, 0, 'move'], ['02', h2.burst2, h2.burst2 + .7, 1, 'fall'], ['02', h2.end + 4.6, h2.end + 7.2, 0, 'move']], 'houseR.fall': [0, ['02', h2.burst, h2.burst + .7, 1, 'fall'], ['02', h2.rise, h2.rise + 2.14, 0, 'move'], ['02', h2.burst2, h2.burst2 + .7, 1, 'fall'], ['02', h2.end + 4.6, h2.end + 7.2, 0, 'move']],
    /* THE GREAT PIECE (plane.js, apparatus-plan.js PLANE): behind the black until `appear`; the lower black whipped away, out to z 6.5, folded there behind the eye cloth, in through the dock's door and up */
    plane: [[0, 12.0], ['01b', i1.appear + .7, i1.appear + 5.7, [0, 6.5], 'roll'], [...PLANE.stow.roll, PLANE.hang, 'roll']], 'back.low': [0, ['01b', i1.appear, i1.appear + .6, 1, 'line'], ['02', 0, .6, 0, 'line'], ['04b', 8, 8.6, 1, 'line'], ['04b', 15, 15.6, 0, 'line'], ['05', .2, .8, 1, 'line'], ['05', 9, 9.6, 0, 'line']],
    /* the empty frame: from behind the black, stage right, through the middle of it and back the same way */
    glass: [[11.05, 13.30, 0], ['04b', .4, 19.9, [0, 5.6, GLASS_YAW], 'roll', [[0, 13.30, 0], [0, 7.0, 0]]], ['05', .3, 19.8, [11.05, 13.30, 0], 'roll', [[0, 7.0, 0], [0, 13.30, 0]]]],
    'plane.prop': [0, ['01b', i1.appear + .6, i1.appear + 1.6, .8, 'fall'], ['01b', i1.appear + 1.6, i1.appear + 2.6, 4.3, 'fall'], ['01b', i1.appear + 2.6, i1.appear + 8, 4.3 + 7 * 5.4, 'line'], ['01b', i1.appear + 8, i1.appear + 12, 4.3 + 7 * 5.4 + 10, 'move']], 'plane.lamps': [0, ['01b', i1.appear + .3, i1.appear + .8, 1, 'move'], ['01b', i1.cloth + 5, i1.cloth + 7, 0, 'move']], 'plane.smoke': [0, ['01b', i1.appear + .6, i1.appear + 3.6, 1, 'line']], 'plane.fold': [0, [...PLANE.stow.fold, 1, 'move']], 'plane.up': [0, ['02', ...PLANE.stow.hoist.slice(1), 1, 'move']],
    frame: [P.frameHome, ['01b', i1.drop + 3, i1.drop + 25, P.frameWing, 'roll'], ['splice', 12.5, 34, [1.85, 6.4], 'roll'], ['intermission', 238, 260, P.frameWing, 'roll'], ['11', 182, 210, P.frameHome, 'roll'], ['after', 300, 322, P.frameWing, 'roll']],
    'frame.edge': [.15, ['01', d1.silkUp ?? 13.99, d1.silkShut ?? 16.28, 2.60, 'line'], ['01', d1.drop ?? 26.98, (d1.drop ?? 26.98) + .72, .15, 'fall'], ['01b', i1.silk, i1.silk + 2.3, 2.60, 'line'], ['01b', i1.drop, i1.drop + .72, .15, 'fall'], ['splice', 78, 81, 2.60, 'line'], ['06', r6, r6 + .72, .15, 'fall'], ['12', c('12', 'silk', 90), c('12', 'silk', 90) + 3, 2.60, 'line'], ['12', c('12', 'tug', 170), c('12', 'tug', 170) + .72, .15, 'fall'], ['12', c('12', 'again', 127.5), c('12', 'again', 127.5) + 2.4, 2.60, 'line'], ['12', c('12', 'snap', 139), c('12', 'snap', 139) + .72, .15, 'fall']],
    'frame.panel': [0, ['01', 14.60, 15.50, 1, 'move'], ['01b', i1.drop - 1.4, i1.drop - .05, 0, 'move'], ['12', 49, 50.6, 1, 'move'], ['12', c('12', 'down', 154) + 5, c('12', 'down', 154) + 6.4, 0, 'move'], ['12', c('12', 'again', 127.5) + 2.7, c('12', 'again', 127.5) + 4, 1, 'move'], ['after', 275.2, 276.6, 0, 'move']],
    'frame.rear': [0], 'frame.small': [0, ['06', t6 + 7.7, t6 + 8.6, 1, 'move'], ['06', t6 + 24.2, t6 + 25.1, 0, 'move']],
    /* the long table: bed = the height of its top; leaves 1 = shut over it */
    table: [P.tableWing, ['04', 9.5, 24, P.tableHome, 'roll', [[-7.4, 6.4]]], ['04', c('04', 'rise1', 100) + 16, c('04', 'rise1', 100) + 21, P.tableAside, 'roll'], ['04', c('04', 'down1', 190) - 9, c('04', 'down1', 190) - 3, P.tableHome, 'roll'], ['04', c('04', 'tableOff', 235), c('04', 'gone', 245), P.tableWing, 'roll', [[-7.4, 6.4]]], ['05', 0, 14, P.tableHome, 'roll', [[-7.4, 6.4]]], ['splice', 0, 11, P.tableWing, 'roll', [[-7.4, 6.4]]]],
    'table.bed': [.60, ['04', c('04', 'rise2', 230) - 20, c('04', 'rise2', 230) - 18.4, .24, 'move'], ['04', c('04', 'gone', 245) + 6, c('04', 'gone', 245) + 8, .60, 'move'], ['05', h5.shut + 2.2, h5.shut + 3.8, .24, 'move'], ['05', c('05', 'out10', 126.43) + 3.4, c('05', 'out10', 126.43) + 5.4, .60, 'move']],
    'table.leaves': [0, ['04', c('04', 'rise2', 230) - 18.3, c('04', 'rise2', 230) - 17.7, 1, 'move'], ['04', c('04', 'gone', 245) + 1, c('04', 'gone', 245) + 1.8, 0, 'move'], ['05', h5.shut + 3.9, h5.shut + 4.5, 1, 'move'], ['05', c('05', 'out10', 126.43) + 2.6, c('05', 'out10', 126.43) + 3.3, 0, 'move']],
    'case.on': [0, ['04', c('04', 'gone', 245) + 9, c('04', 'gone', 245) + 23, 1, 'move']], 'case.lid': [0, ['05', h5.cloth + 1, h5.cloth + 3, 1, 'move'], ['05', h5.shut, h5.shut + .9, 0, 'move'], ['05', h5.lid, h5.lid + .45, 1, 'move'], ['splice', 14, 16, 0, 'move']], 'case.front': [0, ['05', h5.cloth + 3, h5.cloth + 5, 1, 'move'], ['05', h5.shut - 2.5, h5.shut - 1, 0, 'move'], ['05', h5.open, h5.open + 1.4, 1, 'move'], ['05', h5.shut2, h5.shut2 + 1.4, 0, 'move']],
    rack: [[9.42, 4.56, 90], ['05', 3, 12, [2.75, 5.65, 90], 'roll', [[8.3, 4.84], [6.6, 4.9]]], ['splice', 1, 10, [9.42, 4.56, 90], 'roll', [[6.6, 4.9], [8.3, 4.84]]]],
    cabinet: [P.cabWing, ['10', 15, 33, P.cabHome, 'roll', [[-4.4, 2.0], [-2.6, 4.2]]], ['10', c('10', 'end', 200) + 2, c('10', 'end', 200) + 17, P.cabWing, 'roll', [[-1.4, 2.9], [-3.0, 2.0]]]], 'cabinet.door': [0, ['10', 57, 59, 1, 'move'], ['10', t10 - 1.6, t10, 0, 'move']], 'cabinet.floor': [1, ['10', 34.6, 35.4, 0, 'move'], ['10', t10 + 4.7, t10 + 5.4, 1, 'move']], 'cabinet.smoke': [0, ['10', t10 + 1.0, t10 + 1.8, 1, 'line'], ['10', t10 + 5.5, t10 + 7.5, 0, 'move']],
    /* the cannon and the drum: in from the dock in the interval; on behind the eye cloth, over the small platform and the third trap; back where they waited */
    'time.seat': [0, ['11', 54.9, 55.3, 1, 'move'], ['11', 101.2, 101.7, 0, 'move']], 'time.shut': [0, ['11', hb.shut, hb.shut + .5, 1, 'move'], ['11', hb.gone, hb.gone + .5, 0, 'move']], 'time.lamps': [0, ['11', hb.cloth + 2, hb.cloth + 5, 1, 'move'], ['11', 99, 100, 0, 'move']], 'time.ring': [0, ['11', 69.6, hb.shut, 2, 'move'], ['11', hb.shut, hb.gone + 4, 7, 'move']],
    timeL: [DOCK.timeL, ['11', 1.8, 47.8, BRING.straight.timeL.to, 'roll', BRING.straight.timeL.via], ['11', 111, 157, DOCK.timeL, 'roll', [...BRING.straight.timeL.via].reverse()]],
    timeR: [DOCK.timeR, ['11', 9.8, 54.8, BRING.straight.timeR.to, 'roll', BRING.straight.timeR.via], ['11', 102.8, 148, DOCK.timeR, 'roll', [...BRING.straight.timeR.via].reverse()]],
    target: [DOCK.target, ['intermission', 199, 237, BRING.target.to, 'roll', BRING.target.via], ['09', .5, 9.5, [4.75, 8.85], 'roll', BRING.target.on.via], ['10', 1, 10, BRING.target.to, 'roll', BRING.target.on.via]],
    cannon: [DOCK.cannon, ['intermission', 138, 175, [-12.3, 10.65, 0], 'roll', BRING.cannon.via.slice(0, 5).map(q => [q[0], q[1], q[2] ?? 0])], ['09', .2, 14, [0, 6.4, 0], 'roll', [[-6.3, 10.65, 0], [-5.4, 8.7, 0], [-3.2, 7.2, 0]]], ['09', h9.tilt - 1, h9.tilted - 1.5, [0, 6.4, AIM], 'move'], ['10', .5, 14.2, [-12.3, 10.65, 0], 'roll', [[-3.2, 7.2, 0], [-5.4, 8.7, 0], [-6.3, 10.65, 0]]]],
    /* the two half-tables: in after the cannon; on behind the cloth and end to end; parted, one taken round the other, and put together again (divided.js) */
    halfA: [DOCK.halfA, ['intermission', 213, 255, [-11.95, 8.05], 'roll', [[-.85, 23.4], [-.85, 18.4], [0, 17.2], [0, 12.85], [7.3, 12.85], [7.3, 10.65], [6.5, 10.65], [6.5, 8.05]]], ['08', 1.5, 16.5, BRING.halfA.on.to, 'roll', [[-5.6, 8.05], [-3.0, 6.3]]], ['08', h8.part, h8.part + 5, [2.3, 5.0], 'roll'], ['08', h8.join - 5, h8.join, BRING.halfA.on.to, 'roll'], ['08', h8.end + 12, h8.end + 27, [-11.95, 8.05], 'roll', [[-3.0, 6.3], [-5.6, 8.05]]]],
    halfB: [DOCK.halfB, ['intermission', 218, 261, [-11.95, 8.87], 'roll', [[-.85, 23.4], [-.85, 18.4], [0, 17.2], [0, 12.85], [7.3, 12.85], [7.3, 10.65], [6.5, 10.65], [6.5, 8.87]]], ['08', .2, 15.2, BRING.halfB.on.to, 'roll', [[-5.6, 8.87], [-3.4, 7.2]]], ['08', h8.part, h8.part + 5, [-2.3, 5.0], 'roll'], ['08', h8.round, h8.round + 15, [-2.3, 5.0, 360], 'roll', [[-1.0, 3.5, 60], [2.3, 3.2, 120], [4.3, 4.6, 180], [3.2, 6.5, 240], [-.6, 6.5, 300]]], ['08', h8.join - 5, h8.join, [...BRING.halfB.on.to, 360], 'roll'], ['08', h8.end + 9, h8.end + 24, [-11.95, 8.87, 360], 'roll', [[-3.4, 7.2, 360], [-5.6, 8.87, 360]]]],
    'halfA.lid': [0, ['08', h8.lid, h8.lid + 1.4, 1, 'move'], ['08', h8.shut - 2.2, h8.shut, 0, 'move'], ['08', h8.open, h8.open + 1.2, 1, 'move'], ['08', h8.end + 2, h8.end + 3.4, 0, 'move']], 'halfA.stock': [0, ['08', h8.shut - 3.4, h8.shut - 2.8, 1, 'move'], ['08', h8.shut - .2, h8.shut + .3, 0, 'move'], ['08', h8.open - .6, h8.open - .1, 1, 'move'], ['08', h8.open + 4, h8.open + 4.6, 0, 'move']],
    'halfB.stock': [0, ['08', h8.feet - .7, h8.feet - .2, 1, 'move'], ['08', h8.feet + .5, h8.feet + 1, 0, 'move'], ['08', h8.join + 1.2, h8.join + 1.7, 1, 'move'], ['08', h8.join + 2.8, h8.join + 3.3, 0, 'move']],
    'target.seat': [0, ['09', 9.6, 9.9, 1, 'move'], ['10', 1, 1.4, 0, 'move']], 'cannon.seat': [0, ['09', 14.05, 14.3, 1, 'move'], ['10', .4, .8, 0, 'move']], 'target.burst': [0, ['09', h9.bang + .3, h9.bang + .6, 1, 'move']],
    'cannon.run': [0, ['09', h9.bang, h9.bang + .12, 1, 'line'], ['09', h9.bang + .4, h9.bang + 2, 0, 'move']], 'cannon.lamps': [0, ['09', h9.cloth + 1, h9.cloth + 3, 1, 'move'], ['09', h9.end + 8, h9.end + 9, 0, 'move']], 'target.lamps': [0, ['09', h9.cloth + 1, h9.cloth + 3, 1, 'move'], ['09', h9.end + 8, h9.end + 9, 0, 'move']],
    'cannon.tilt': [0, ['09', h9.tilt, h9.tilted, 1, 'move'], ['09', h9.end + 9.2, h9.end + 12, 0, 'move']],
    /* THE STRIKE, all of it behind the eye cloth: the roundabout round the end of the black, the rest through the slit in it, out to the dock */
    'back.end': [0, ['intermission', 133, 136, 1, 'move'], ['intermission', 177, 180, 0, 'move']], 'back.slit': [0, ['intermission', 13.5, 15.5, 1, 'move'], ['intermission', 193, 195, 1.15, 'move'], ['intermission', 262, 264, 0, 'move'], ['11', 0, 1.5, 1, 'move'], ['11', 50, 52, 0, 'move'], ['11', 101, 103, 1, 'move'], ['11', 152, 154, 0, 'move']],
    lifter: [[13.08, 8.50, 90], ['04', 0, 15, [...P.lifterOn, 0], 'roll'], ['04b', 0, 11.4, [-10.17, 8.62, 0], 'roll'], ['intermission', 113, 125, [-3.0, 6.85, 0], 'roll', [[-4.2, 8.4, 0]]], ['intermission', 165, 178, [-13.14, 8.62, 90], 'roll', [[-4.2, 8.4, 0]]]], 'lifter.y': [.60, ['04', c('04', 'rise1', 100), c('04', 'rise1', 100) + 14, 1.75, 'move'], ['04', c('04', 'down1', 190), c('04', 'down1', 190) + 8, .60, 'move']], 'lifter.arm': [0, ['04', c('04', 'lie', 60) - 5, c('04', 'lie', 60) - 1, 1, 'move'], ['04', c('04', 'rise2', 230) - 17, c('04', 'rise2', 230) - 13, 0, 'move']],
    pallet: [P.carWing], palletBase: [P.carWing],
    car: [[...P.carWing, 90], ['splice', 34.5, 56, [2.35, 6.4, 90], 'roll', [[5.2, 10.72, 90], [5.2, 8.9, 90], [-2.5, 8.9, 90], [-2.5, 6.4, 90]]], ['intermission', 93, 115, [...P.carWing, 90], 'roll', [[-2.5, 6.4, 90], [-2.5, 8.9, 90], [5.2, 8.9, 90], [5.2, 10.72, 90]]], ['12', c('12', 'show', 250), c('12', 'show', 250) + 12.5, [1.3, 3.2, 84], 'roll', [[5.2, 10.72, 90], [4.4, 9.6, 30], [4.2, 6.4, 0], [4.0, 4.6, 18], [3.0, 3.5, 60]]], ['after', 14, 34, [...P.carWing, 90], 'roll', [[3.0, 3.5, 60], [4.0, 4.6, 18], [4.2, 6.4, 0], [4.4, 9.6, 30], [5.2, 10.72, 90]]]], 'car.y': [.17, ['splice', 28, 33, 0, 'move'], ['splice', 52.5, 56, .17, 'move'], ['intermission', 93, 96.5, 0, 'move'], ['intermission', 116, 121, .17, 'move'], ['12', c('12', 'show', 250) - 9, c('12', 'show', 250) - 4, 0, 'move'], ['after', 36, 40, .17, 'move']]   /* (let down off its pallet only for the drive on: the pallet stays with it) */,
    mat: [[-9.9, 1.48], ['06', t6 + 9, t6 + 19.4, [-4.0, 4.42], 'roll', [[-4.9, 1.75], [-4.0, 2.6]]], ['06', t6 + 22, t6 + 24.6, P.cage, 'roll'], ['intermission', 88.5, 91.5, [-6.1, 6.3], 'roll'], ['intermission', 315, 320, [-4.75, 4.60], 'roll', [[-4.9, 6.0]]], ['intermission', 322, 340, [10.92, 5.08], 'roll', [[-4.7, 4.45], [5.6, 4.45], [7.4, 5.08]]]], 'mat.tip': [1, ['06', t6 + 19.8, t6 + 21.6, 0, 'move'], ['intermission', 320, 322, 1, 'move']],
    chair: [[13.35, 1.6]], cardTable: [[11.19, 1.68]], camera: [[10.28, 1.64]], littleStand: [[12.26, 1.80]],
  };
  for (let i = 0; i < 10; i++) L['blade' + (i + 1)] = [0, ...['05'].flatMap(n => { const d = (q, v) => c(n, q + (i + 1), v), b = d('blade', (n === '05' ? 51.43 + 4.2857 * i : 63 + 6 * i)), o = d('out', (n === '05' ? 107.14 + 2.1429 * i : 170 + 2.5 * i)); return [[n, b - (n === '05' ? 3.9 : 4.2), b - .8, .5, 'move'], [n, b - .8, b, 1, 'move'], [n, o - .8, o, .5, 'move'], [n, o, o + 2.4, 0, 'move']]; })];   // 0 in the rack, .5 over its slot, 1 home
  TR = {}; for (const [k, l] of Object.entries(L)) TR[k] = [l[0], ...l.slice(1).map(q => ({ n: sceneOf('fa-' + q[0]).n, t0: q[1], t1: q[2], v: q[3], e: EASE[q[4] || 'move'], via: q[5] || null, key: q[4] })).sort((a, b) => a.n - b.n || a.t0 - b.t0)]; void B; return TR;
}
function alongWay(pts, u) { if (pts.length === 2) return pts[0].map((a, i) => a + ((pts[1][i] ?? a) - a) * u); const q = pts, L = [0]; for (let i = 1; i < q.length; i++) L.push(L[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1])); const d = u * L[L.length - 1]; let i = 1; while (i < q.length - 1 && d > L[i]) i++; const k = (d - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]), out = [q[i - 1][0] + (q[i][0] - q[i - 1][0]) * k, q[i - 1][1] + (q[i][1] - q[i - 1][1]) * k], last = pts[pts.length - 1][2] ?? pts[0][2]; if (pts[0][2] !== undefined) { const a = q[i - 1][2] ?? last, b = q[i][2] ?? last; out.push(a + (b - a) * k); } return out; }
/* The value of a track at a scene's second. */
export function value(name, sceneId, t) {
  if (!TR) retime(); const l = TR[name], n = sceneOf(sceneId).n; if (!l) return undefined; let v = l[0]; for (let i = 1; i < l.length; i++) { const q = l[i]; if (q.n > n || (q.n === n && q.t0 >= t)) break; if (q.n < n || t >= q.t1) { v = q.v; continue; } const u = q.e((t - q.t0) / (q.t1 - q.t0)); return Array.isArray(v) ? alongWay([v, ...(q.via || []), q.v], u) : v + (q.v - v) * u; } return v;
}
export const tracks = () => TR || retime();
/* Is anything of this name on the move, and how: for the fly rail and the crew */
export const segments = name => tracks()[name].slice(1).filter(q => q.n < SCENES.length).map((q, i, a) => ({ scene: (SCENES[q.n] || FILM).id, t0: q.t0, t1: q.t1, from: i ? a[i - 1].v : tracks()[name][0], to: q.v, via: q.via, ease: q.key }));

/* ---- WHERE A PIECE IS: pieceAt(name, sceneId, t) -> { x, y, z, yaw, parts }. Pure, continuous from one scene to the next. */
const at2 = (p, y = 0, parts = {}) => ({ x: p[0], y, z: p[1], yaw: p[2] || 0, parts });
/* the ten slots of the case, in the table's own frame: six from above, four from front to back. [x, y, z] the blade's middle when home; dir: the way it goes in */
export const SLOTS = [[-.60, 'top'], [-.36, 'top'], [-.12, 'top'], [.12, 'top'], [.36, 'top'], [.60, 'top'], [-.48, 'front', .16], [-.16, 'front', .40], [.16, 'front', .16], [.48, 'front', .40]].map(([x, k, h]) => (k === 'top' ? { x, y: .60 + .505, z: x % .2 > 0 ? .08 : -.08, dir: [0, -1, 0] } : { x, y: .60 + h, z: .10, dir: [0, 0, 1] }));
const PIECE = {
  T1: (g) => ({ x: 0, y: g('T1.y'), z: 6.4, yaw: 0, parts: { lid: g('T1.lid'), insert: g('T1.insert') } }), T1bobbin: g => ({ x: 0, y: g('T1bobbin.y'), z: 6.4, yaw: 45, parts: { lid: g('insert.lid') } }), T2: g => ({ x: -4.5, y: 0, z: 6.4, yaw: 0, parts: { lid: g('T2.lid') } }), T3: g => ({ x: 4.75, y: g('T3.y'), z: 8.85, yaw: 0, parts: { lid: g('T3.lid') } }),
  frame: g => at2(g('frame'), 0, { edge: g('frame.edge'), panel: g('frame.panel'), rear: g('frame.rear'), small: g('frame.small') }), cloths: g => at2(g('frame'), 0, { edge: g('frame.edge') }),
  table: g => at2(g('table'), 0, { bed: g('table.bed'), leaves: g('table.leaves') }), case: g => { const p = g('table'), k = g('case.on'), q = [-13.05, 5.05]; return { x: q[0] + (p[0] - q[0]) * EASE.move(k * 1.4 - .4), y: .60 * EASE.move(k * 1.6), z: q[1] + (p[1] - q[1]) * EASE.move(k * 1.4 - .4), yaw: 90 * (1 - EASE.move(k * 1.4 - .1)), parts: { lid: g('case.lid'), front: g('case.front') } }; },
  rack: g => at2(g('rack')), cabinet: g => at2(g('cabinet'), 0, { door: g('cabinet.door'), floor: g('cabinet.floor'), smoke: g('cabinet.smoke') }),
  cage: g => ({ x: PLACE.cage[0], y: g('cage.y'), z: PLACE.cage[1], yaw: 0, parts: { roof: g('cage.roof'), walls: g('cage.walls'), curtain: g('cage.curtain'), door: g('cage.door'), hatch: g('cage.hatch'), figure: g('cage.figure') } }),
  lifter: g => at2(g('lifter'), g('lifter.y'), { arm: g('lifter.arm') }), pallet: g => at2(g('pallet'), .15), palletBase: g => at2(g('palletBase')), car: g => { const p = g('car'); return { x: p[0], y: g('car.y'), z: p[1], yaw: p[2], parts: {} }; }, mat: g => at2(g('mat'), 0, { tip: g('mat.tip') }),
  form: g => { const y = g('form.y'), t = g('table'); return { x: y < 0 ? t[0] : 0, y: y < 0 ? .615 : y < .615 ? .615 : y, z: y < 0 ? t[1] : 6.3, yaw: 0, parts: { up: y < 0 ? 0 : 1 } }; },
  chest: g => ({ x: PLACE.chest[0], y: g('chest.y'), z: PLACE.chest[1], yaw: 0, parts: { lid: g('chest.lid'), floor: g('chest.floor') } }), chestStand: g => at2(g('chestStand'), 0, { shelf: g('chestStand.shelf') }), chair: g => at2(g('chair')), cardTable: g => at2(g('cardTable')), camera: g => at2(g('camera')), littleStand: g => at2(g('littleStand')),
  truss2: g => ({ x: 0, y: RIG.main[1].dh * g('rig.up') + 1.75 * g('rig.more') + .60 * g('rig.load'), z: -RIG.main[1].Z, yaw: 0, parts: {} }), truss3: g => ({ x: 0, y: RIG.main[2].dh * g('rig.up') + .60 * g('rig.load'), z: -RIG.main[2].Z, yaw: 0, parts: {} }), eye: g => ({ x: 0, y: RIG.eye.dh * g('eye.up'), z: -RIG.eye.Z, yaw: 0, parts: {} }),
  screen: g => ({ x: 0, y: g('screen.y'), z: -SCREEN.Z, yaw: 0, parts: {} }), FC: g => ({ x: 0, y: g('FC.y'), z: CLOTHS.FC.z, yaw: 0, parts: {} }), MB: g => ({ x: 0, y: g('MB.y'), z: CLOTHS.MB.z, yaw: 0, parts: {} }), BD: g => ({ x: 0, y: g('BD.y'), z: CLOTHS.BD.z, yaw: 0, parts: { open: g('BD.open') } }),
};
for (let i = 0; i < 10; i++) PIECE['blade' + (i + 1)] = g => { const u = g('blade' + (i + 1)), T = g('table'), R = g('rack'), s = SLOTS[i], home = [T[0] + s.x, s.y, T[1] + s.z], over = [home[0] - s.dir[0], home[1] - s.dir[1] * 1.05, home[2] - s.dir[2] * 1.05], rest = [R[0] - .36 + i * .08, 1.02, R[1]], a = u <= .5 ? EASE.line(u * 2) : 1, b = u > .5 ? (u - .5) * 2 : 0, lift = Math.sin(a * Math.PI) * .35; return { x: rest[0] + (over[0] - rest[0]) * a + (home[0] - over[0]) * b, y: rest[1] + (over[1] - rest[1]) * a + (home[1] - over[1]) * b + lift, z: rest[2] + (over[2] - rest[2]) * a + (home[2] - over[2]) * b, yaw: 0, parts: { turn: s.dir[2] ? a : 0, in: b } }; };
Object.assign(PIECE, NEW_PIECE); export const PIECES = Object.keys(PIECE);
export const pieceAt = (name, sceneId, t) => { const f = PIECE[name]; return f ? f(k => value(k, sceneId, t)) : null; };
/* the most each may do, m/s (platforms and pushed pieces), and what falls */
export const VMAX = { T1: .9, T1bobbin: 1.5, T3: .9, frame: .9, table: 1.4, case: 1.4, rack: 1.4, cabinet: 1.5, cage: 1.7, lifter: 1.1, pallet: 1.4, palletBase: 1.0, car: 1.7, mat: 1.8, form: 3.0, chest: .4, chestStand: 1.4, chair: 1.9, cardTable: 1.2, camera: 1.4, littleStand: 1.4, truss2: .65, truss3: .65, eye: .82, screen: 2.9, FC: 2.4, MB: 2.4, BD: 2.8 }; for (let i = 1; i <= 10; i++) VMAX['blade' + i] = 5.2;
Object.assign(VMAX, NEW_VMAX);
export const FALLS = ['cage', 'cloths'];

/* ---- WHERE SOMEBODY WAITS: boxes in the piece's own frame (y from the piece's own y) */
export const VOLUMES = {
  'T1 platform': { piece: 'T1', box: [-1.28, 0, -.68, 1.28, 2.0, .68] }, bobbin: { piece: 'T1bobbin', box: [-.30, 0, -.30, .30, 1.95, .30] }, 'T3 platform': { piece: 'T3', box: [-.73, 0, -.73, .73, 2.0, .73] }, belly: { piece: 'table', box: DIM.table.belly }, 'case inside': { piece: 'table', box: [-.73, .60, -.33, .73, 1.28, .33] },
  'cabinet inside': { piece: 'cabinet', box: [-.48, .60, -.48, .48, 2.75, .48] }, 'cage inside': { piece: 'cage', box: [-.56, .04, -.56, .56, 2.05, .56] }, 'car seat': { piece: 'car', box: [-.55, .28, -.62, .35, 1.35, -.02] }, 'inside the frame': { piece: 'frame', box: [-2.25, .19, -.98, 2.25, 2.6, .98] },
};
Object.assign(VOLUMES, NEW_VOLUMES);
/* ---- THE WAYS: [x, y, z] corners; how each leg is gone (posture) */
const D2 = DIM.deck2.y;
export const ROUTES = {
  A: { pts: [[1.0, D2, 6.4], [3.2, D2, 7.4], [4.75, D2, 8.85]], posture: ['walk', 'walk'] }, B: { pts: [[-4.5, D2, 6.75], [-3.2, D2, 7.3], [3.2, D2, 7.5], [4.75, D2, 8.85]], posture: ['walk', 'walk', 'walk'] },
  ladder: { pts: [[-4.5, 0, 6.12], [-4.5, D2, 6.12]], posture: ['ladder'] }, 'stair to the trap room': { pts: [[6.3, D2, 7.4], [6.6, D2, 7.4], [11.46, -5.34, 7.4], [11.8, -5.34, 7.4]], posture: ['walk', 'stairs', 'walk'] },
  'wing stair, stage right': { pts: [[14.6, 0, 5.1], [14.6, -5.34, 13.1], [14.6, -5.34, 14.9]], posture: ['stairs', 'walk'] }, 'wing stair, stage left': { pts: [[-14.6, 0, 5.1], [-14.6, -5.34, 13.1], [-14.6, -5.34, 14.9]], posture: ['stairs', 'walk'] },
  D: { pts: [[-9.0, 0, 12.6], [9.0, 0, 12.6]], posture: ['walk'] }, 'behind the Black': { pts: [[-6.6, 0, 8.05], [6.6, 0, 8.05]], posture: ['walk'] }, 'T3 to the car': { pts: [[4.75, 0, 8.85], [2.6, 0, 9.2], [.9, 0, 9.85]], posture: ['walk', 'walk'] }, 'T3 to the step': { pts: [[4.75, 0, 8.85], [2.9, 0, 9.45], [1.7, 0, 9.55]], posture: ['walk', 'walk'] },
};
/* ---- WHAT CANNOT BE SEEN THROUGH at a scene's second: [{ id, quad: [four corners] }] */
export function occluders(sceneId, t) {
  const o = [], q = (id, x0, x1, y0, y1, z) => { if (x1 - x0 > .01 && y1 - y0 > .01) o.push({ id, quad: [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]] }); }; for (const [i, z] of STAGE.legs.z.entries()) for (const s of [-1, 1]) q('leg ' + i, Math.min(s * STAGE.legs.x, s * STAGE.legs.out), Math.max(s * STAGE.legs.x, s * STAGE.legs.out), 0, RIG.legs.h, z);
  for (const k of ['FC', 'MB']) { const c = CLOTHS[k], y = value(k + '.y', sceneId, t); if (y < 9) q(k, -c.half, c.half, y, y + c.h, c.z); } { const c = CLOTHS.BD, y = value('BD.y', sceneId, t), w = value('BD.open', sceneId, t) * c.open; if (y < 9) { if (w < .01) q('BD', -c.half, c.half, y, y + c.h, c.z); else { q('BD', -c.half, -w, y, y + c.h, c.z); q('BD', w, c.half, y, y + c.h, c.z); } } }
  { const y = value('screen.y', sceneId, t); if (y < 9) q('screen', -SCREEN.w / 2, SCREEN.w / 2, y, y + SCREEN.h, -SCREEN.Z); } q('back', -RIG.back.half, RIG.back.half, 0, RIG.back.h, -RIG.back.Z);
  { const f = value('frame', sceneId, t), e = value('frame.edge', sceneId, t), D = DIM.frame, a = f[0] - D.w / 2, b = f[0] + D.w / 2, c = f[1] - D.d / 2, d = f[1] + D.d / 2; q('platform, front', a, b, .03, D.plat, c); q('platform, back', a, b, .03, D.plat, d); for (const x of [a, b]) { o.push({ id: 'platform, side', quad: [[x, .03, c], [x, .03, d], [x, D.plat, d], [x, D.plat, c]] }); o.push({ id: 'back return', quad: [[x, .12, d], [x, .12, d + D.flap], [x, D.plat + D.h + .12, d + D.flap], [x, D.plat + D.h + .12, d]] }); } if (e > D.plat + .02) { const top = e, b = Math.min(top, D.plat + D.band), x0 = f[0] - D.w / 2, x1 = f[0] + D.w / 2, z0 = f[1] - D.d / 2, z1 = f[1] + D.d / 2; q('cloth foot, front', x0, x1, D.plat, b, z0); q('cloth foot, back', x0, x1, D.plat, b, z1); for (const x of [x0, x1]) o.push({ id: 'cloth foot, side', quad: [[x, D.plat, z0], [x, D.plat, z1], [x, b, z1], [x, b, z0]] }); if (top > b) { q('silk, front', x0, x1, b, top, z0); q('silk, back', x0, x1, b, top, z1); for (const x of [x0, x1]) o.push({ id: 'silk, side', quad: [[x, b, z0], [x, b, z1], [x, top, z1], [x, top, z0]] }); } } }
  return o;
}

/* ---- THE MARKS. kind: stand | sit | lie | prop | under. y: what they stand on. */
const m = (x, z, face = 0, y = 0, kind = 'stand') => ({ x, y, z, face, kind });
export const MARKS = {
  'fa-preshow': { 'Pip sweeping': m(4.4, 2.2, 40), 'Pip on the flight case': m(6.1, 1.5, 10, .5, 'sit') },
  'fa-01': { 'magician 1': m(.95, 6.4, 0, .15), 'magician 2': m(.32, 6.4, 0, .15), 'magician 3': m(-.32, 6.4, 0, .15), 'magician 4': m(-.95, 6.4, 0, .15), 'Nell in': m(-1.5, 4.4, 180), 'Nell out': m(-1.5, 8.6, 180), 'Otis': m(-3.4, 5.6, 30), welcome: m(0, 2.0), 'Pip crossing': m(3.0, 3.4, 90) },
  'fa-02': { Cass: m(1.0, 2.0), volunteer: m(-1.4, 2.0, 15), 'Pip sweeping': m(-5.2, 3.2, 60) }, 'fa-03': { Silas: m(-.4, 1.8), 'at the chair': m(.5, 2.95) },
  'fa-04': { Augustin: m(1.7, 5.35, -30), Nell: m(2.9, 5.6, -40), Otis: m(-2.9, 5.6, 40), 'behind the table': m(0, 7.15), 'on the table': m(0, 6.3, 90, .60, 'lie'), 'Pip enters': m(6.6, 4.9, 60), 'at the lifter': m(0, 9.5) },
  'fa-05': { Cass: m(0, 2.85), volunteer: m(-1.15, 2.25, 80), Pip: m(1.75, 3.05, 50) }, 'fa-splice': { Cass: m(.5, 2.1), Pip: m(-.75, 2.2, 35) },
  'fa-06': { Ren: m(-2.6, 4.9, 20), volunteer: m(3.0, 3.4, -30), Nell: m(-3.4, 5.6, -50), Augustin: m(1.8, 4.5, 170), 'at the wheel': m(0, 6.4, 90, .45, 'sit') },
  'fa-07': { 'magician 1': m(3.4, 5.9), 'chair 1': m(1.5, 6.1, 0, .46, 'sit'), 'chair 2': m(0, 6.1, 0, .46, 'sit'), 'chair 3': m(-1.5, 6.1, 0, .46, 'sit'), 'tube left': m(4.6, 5.9), 'tube right': m(-4.6, 5.9), ladder: m(-3.0, 6.3), 'the cup': m(-1.0, 4.6) },
  'fa-08': { Silas: m(1.5, 2.3, -25), 'volunteer 1': m(-.95, 2.75, 40), 'volunteer 2': m(-1.8, 2.0, 40), Otis: m(2.8, 3.2, -30) },
  'fa-09': { Ren: m(0, 5.2), Nell: m(1.65, 6.3, -90), Otis: m(-1.65, 6.3, 90) }, 'fa-10': { Augustin: m(0, 5.0), 'in the cabinet': m(0, 6.4, 0, .60), Nell: m(1.7, 7.0, -30), Otis: m(6.7, 2.4, -30), 'beside the glass': m(1.9, 4.6) },
  'fa-11': { Silas: m(.7, 2.0), 'volunteer 3': m(3.15, 1.95, 40), Pip: m(1.5, 2.2, -60), 'prompt desk': m(11.0, .95, 90) },
  'fa-12': { 'magician 1': m(.95, 6.4, 0, .15), 'magician 2': m(.32, 6.4, 0, .15), 'magician 3': m(-.32, 6.4, 0, .15), 'magician 4': m(-.95, 6.4, 0, .15), Pip: m(-4.3, 2.4, 20), 'Pip at the cloth': m(-1.4, 4.75, 190), 'step 1': m(1.35, 10.07), 'step 2': m(.45, 10.07), 'step 3': m(-.45, 10.07), 'step 4': m(-1.35, 10.07), 'on the bonnet': m(1.0, 2.6, 30, .72, 'sit') },
  'fa-bows': { Pip: m(0, 1.6), 'magician 1': m(1.1, 1.8), 'magician 2': m(-1.1, 1.8), 'magician 3': m(2.2, 1.9), 'magician 4': m(-2.2, 1.9), Nell: m(3.3, 2.0), Otis: m(-3.3, 2.0) }, 'fa-after': {}, 'fa-intermission': { 'Pip resting': m(6.1, 1.5, 10, .5, 'sit') },
};
/* ---- WHAT THE CREW HANDLE: [width, depth, height, hands] */
export const FOOT = { frame: [4.86, 2.26, 2.75, 2], table: [2.0, .88, .60, 2], case: [1.5, .70, .70, 2], rack: [.5, .95, 1.5, 1], cabinet: [1.3, 1.3, 2.95, 3], car: [3.7, 1.65, 1.15, 4], palletBase: [3.8, 1.66, .15, 4], lifter: [1.2, 1.0, 2.1, 2], mat: [2.4, 2.4, .30, 2], cardTable: [1.2, .7, .80, 1], camera: [.6, .6, 1.9, 1], littleStand: [.9, .9, .25, 1], 'chestStand': [.7, .5, .86, 1], chair: [.45, .5, .9, 1], ...NEW_FOOT };
/* where the middle of a footprint is from the piece's own middle, when it is not there */
export const MID = NEW_MID;
retime();
export { NEW, PLANE } from './apparatus-plan.js';
