/* THE WORST-KEPT SECRET: THE INDOORS' OWN PLAN  (assets/worst-kept-secret/indoors-plan.js)
   Pure data: where the tea shop's, the hall's, the garden's and the login's pieces play and live, how each travels in every change,
   what works by itself inside a scene and when, and the marks. Built on plan.js (read its two frames first): X stage left +, Z toward
   the house + (the stage is Z < 0), angles in degrees, 0 facing the house.
   The engine writes each scene's seconds, song and cues into plan.js's SCENES before build(): tracks() and tricks() read them when they
   are CALLED (build() calls both), never at import. */
import { POSE as SHARED, STORE as HOMES, SCENES, STAGE, D2R, setZ, sceneOf } from './plan.js';
export { SCENES, STAGE, D2R, setZ };
// each scene's number in the running order. The engine may put a scene in plan.js (wks-code, the falling code): tracks() numbers them afresh
export const N = {}; const number = () => { for (const [k, id] of Object.entries({ pro: 'prologue', s1: 'a1-s1', s2: 'a1-s2', s3: 'a1-s3', s4: 'a1-s4', s5: 'a1-s5', s6: 'a1-s6', s7: 'a1-s7', int: 'intermission', ent: 'a2-entracte', t1: 'a2-s1', t2: 'a2-s2', t3: 'a2-s3', t4: 'a2-s4', t5: 'a2-s5', t6: 'a2-s6', epi: 'epilogue' })) N[k] = sceneOf('wks-' + id).n; }; number();

/* PLAYING PLACES. The deck tables stand on the stage in front of the shop's opened wings. */
export const POSE = {
  shop: SHARED.shopIn, garden: SHARED.garden, hallWall: SHARED.hall,
  tb2: [3.30, -1.60, 0], tb3: [5.15, -2.05, 0], tb4: [-3.05, -1.70, 0],
  ch2a: [2.70, -1.55, 82], ch2b: [3.90, -1.65, -82], ch3a: [4.56, -1.95, 80], ch3b: [5.74, -2.15, -80], ch4a: [-3.64, -1.62, 75], ch4b: [-2.46, -1.78, -75],
  truss: [-1.50, -2.30, 0], kitchen: [5.50, -2.53, 0], kitchenBack: [5.60, -3.22, 0], buntingB: [0, -1.84, 0],
  rostA: [-4.55, -3.49, 0], rostB: [-3.23, -3.49, 0], rostStep: [-2.40, -3.62, 90],
  trestle: [-4.15, -1.80, 16], trestleTop: [-4.15, -1.80, 16], easel: [6.80, -1.68, -20],
  clubSign: [1.35, -2.53, 0], washing: [0, -3.22, 0], prop: [2.93, -3.14, 0], crispHedge: [1.75, -2.35, -5],
  desk: [0, 1.75, 180],
};
/* the hall's twelve chairs in two shallow arcs, and the one under the lamp */
for (let i = 0; i < 12; i++) { const r = i < 6 ? 0 : 1, k = i % 6 - 2.5, a = -k * 5; POSE['hc' + (i + 1)] = [-.20 + k * .70 + r * .10, -2.62 - r * .74 + Math.abs(k) * .075, a]; }
POSE.hc13 = [0.20, -1.72, 0];
export const FLOOR = { shop: .12, garden: .13 };
/* THE STORES: stage right beyond the stair hole (FLOORSPACE.indoors[0]) and the strip against the stage-left wall. */
export const STORE = {
  shop: HOMES.shop, garden: HOMES.garden,
  tb2: [16.12, -1.15, 0], ch2a: [16.12, -1.85, 0], ch2b: [16.12, -2.40, 0], tb3: [16.12, -3.10, 0], ch3a: [16.12, -3.80, 0], ch3b: [16.12, -4.35, 0], tb4: [16.12, -5.60, 0], ch4a: [16.12, -6.26, 0], ch4b: [16.12, -6.80, 0],
  rostA: [-18.20, -1.15, 0], rostB: [-18.20, -1.65, 0], rostStep: [-17.2, -3.70, 0], trestle: [-18.30, -2.20, 0], trestleTop: [-17.1, -2.95, 0], easel: [16.12, -7.55, 0], hc13: [16.12, -4.95, 0], prop: [-18.2, -4.72, 0], crispHedge: [14.60, -2.05, 0],
};
// the hall's twelve chairs wait just off stage right, two to a stack, in the order they go on (the back row first, from its far end), in the
// strip between the first leg and the garden's wagon
export const STACK = {};
for (let i = 1; i <= 12; i++) { const j = 12 - i; STORE['hc' + i] = [-10.2 - (j >> 1) * .55, -1.80, 0]; STACK['hc' + i] = j % 2 ? 0 : .10; }
/* WHAT FLIES, on the lines plan.js gives us. The hatch and the club's sign share line 7, the kitchen and the washing line 10: Act One's
   are let go and Act Two's hung on in the interval. */
export const FLOWN = { hallWall: [15, 'VILLAGE HALL WALL'], truss: [6, 'HALL TRUSS AND LAMPS'], kitchen: [7, 'HALL KITCHEN HATCH'], kitchenBack: [10, 'HALL KITCHEN'], buntingB: [4, 'HALL BUNTING'], clubSign: [7, 'BLUE LAMP SIGN'], washing: [10, 'WASHING LINE'] };
export const OUT_Y = 10.6;

/* THE TRACKS, in kit.js's shape (makeTracks): name -> [{ c, t0, t1, w: [waypoints] }]. c is the scene's number n for a change (t0..t1 on
   workOf's clock), n - 0.5 for what moves inside scene n (t0..t1 the scene's own seconds).
   A thing stands at its last waypoint until its next track. name^ is a flown height, name~ something that works. */
export function tracks() {
  number();
  const T = {}, put = (p, n, a, b, w, own) => { (T[p] || (T[p] = [])).push({ c: own ? n - .5 : n, t0: a, t1: b, w }); }, tr = (p, n, a, b, ...w) => put(p, n, a, b, w, 0), own = (p, n, a, b, ...w) => put(p, n, a, b, w, 1);
  const P = POSE, Q = STORE, turn = SHARED.shopTurn, { s1, s2, s3, s4, s5, t1, t2, t3, t4, t6 } = N, out = SHARED.shopOut, split = SHARED.shopSplit, at = (p, a) => [p[0], p[1], a];
  /* The ways from the two stores to the stage. Right: a lane 86 cm upstage of the proscenium line, between the gauzes' rollers and the bus
     shelter, for what is under half a metre deep. Left: a lane at 1.0, in front of the shop's bay and of the turn it makes. */
  const LR = -.86, LL = -1.0, way = (p, via) => { const s = Q[p], R = s[0] < 0; let w;
    if (p === 'crispHedge') w = [[13.0, LL, 0], [9.7, LL, 0]]; else if (R && s[0] > -14) w = [[-9.0, s[1]], [-8.98, LR], [-5.25, LR]]; else w = R ? [[s[0], LR], [-5.25, LR]] : [[s[0], LL], [9.7, LL]];
    return [...w, ...via].map(q => [q[0], q[1], q[2] ?? s[2]]); };
  const on = (p, n, a, b, via = [], o) => put(p, n, a, b, [Q[p], ...way(p, via), P[p]], o), off = (p, n, a, b, via = [], o) => put(p, n, a, b, [P[p], ...way(p, via).reverse(), Q[p]], o);
  const fly = (p, n, a, b, y0, y1, o) => put(p + '^', n, a, b, [[y0], [y1]], o);
  const wings = (n, a, b, u0, u1, v0 = u0, v1 = u1) => { tr('wingL~', n, a, b, [u0], [u1]); tr('wingR~', n, a, b, [v0], [v1]); };          // the shop's side walls: 0 folded along the wagon, 1 opened wide
  /* THE SHOP */
  for (const n of [s1, s4]) { tr('shop', n, 7, 10, out, at(turn, 165)); tr('shop', n, 10, 17, at(turn, 165), at(turn, 0)); tr('shop', n, 17, 22, at(turn, 0), P.shop); wings(n, 21.4, 24, 0, 1); }
  // its awning, folded against the front to travel
  for (const n of [s1, s4]) tr('awning~', n, 5, 7, [1], [0]); tr('awning~', s3, 23.6, 26, [0], [1]); tr('awning~', t4, 43.6, 46, [0], [1]);
  wings(s2, 0, 2.6, 1, 0); tr('shop', s2, 2.4, 10, P.shop, split); wings(s2, 10, 12.5, 0, .62, 0, .35);
  wings(s3, 7.5, 10, .62, 0, .35, 0); tr('shop', s3, 10, 12.5, split, at(turn, -14)); tr('shop', s3, 12.5, 20, at(turn, -14), at(turn, 165)); tr('shop', s3, 20, 23.5, at(turn, 165), out);
  wings(s5, 0, 2.6, 1, 0); tr('shop', s5, 2.4, 14, P.shop, Q.shop);
  tr('shop', t1, 14, 24.6, Q.shop, P.shop); wings(t1, 24.6, 27.4, 0, 1);
  wings(t2, 0, 2.4, 1, 0); tr('shop', t2, 2.2, 13, P.shop, Q.shop);
  tr('shop', t4, 26, 32.5, Q.shop, at(turn, 0)); tr('shop', t4, 32.5, 40, at(turn, 0), at(turn, 165)); tr('shop', t4, 40, 43.5, at(turn, 165), out);
  // its deck tables and chairs, carried: from the left except the set that plays right
  for (const n of [s1, s4]) { on('ch2a', n, 7.4, 22.6, [[6.8, -1.1]]); on('tb2', n, 8.4, 23.4, [[6.8, -1.2]]); on('ch2b', n, 9.6, 24, [[4.6, -1.02]]); on('tb3', n, 12, 24); on('ch3a', n, 10.8, 23.6, [[6.5, -1.0]]); on('ch3b', n, 13, 24); on('ch4a', n, 3.6, 23.4, [[-2.6, -.98]]); on('tb4', n, 2.8, 22.4); on('ch4b', n, 4.2, 23.4); }
  for (const n of [s2, s5]) { off('tb3', n, 0, 12.4); off('ch3b', n, .3, 11.8); off('ch3a', n, .8, 13.6, [[5.4, -1.0]]); off('tb2', n, 1.2, 15.4, [[5.6, -1.3]]); off('ch2b', n, 1.6, 15.2, [[6, -1.4]]); off('ch2a', n, 2, 16.6, [[4.4, -1.15]]); off('ch4b', n, 2.6, 22.4, [[-1.7, LL]]); off('tb4', n, 3.6, 23.4, [[4.0, -1.0], [2.6, -1.05], [-2.2, -1.05]]); off('ch4a', n, 4.6, 24, [[-2.6, -.98]]); }
  /* THE HALL. Its twelve chairs come on in the villagers' own hands (scene 3 begins with the whole village) and go the same way. */
  const chair = (i, n, dir, a, b, o) => (dir > 0 ? on : off)('hc' + i, n, a, b, i > 6 ? [[-4.9, -1.3], [-2.62, -2.55], [-2.42, -3.02]] : [[-4.9, -1.15], [POSE['hc' + i][0] - .45, -2.02]], o);
  const hallIn = (n, b) => { fly('hallWall', n, b, b + 10.5, OUT_Y, 0); fly('truss', n, b + 2, b + 12, OUT_Y, 0); fly('buntingB', n, b + 2.5, b + 12.5, OUT_Y, 0); for (let i = 1; i <= 12; i++) { const k = (i - 1) % 6; chair(i, n, 1, (i > 6 ? 0 : 4.3) + (5 - k) * .54, (i > 6 ? 11.2 : 16) + (5 - k) * .54); } on('rostB', n, 5.2, 19.4, [[-5.15, -2.05]]); on('rostA', n, 6.4, 20.8, [[-5.2, -2.1]]); tr('rostB~', n, 19.4, 21, [1], [0]); tr('rostA~', n, 20.8, 22.4, [1], [0]); on('rostStep', n, 7.6, 23.2, [[-4.6, -1.5], [-2.41, -2.3, 90]]); on('trestle', n, 9.6, 22.8, [[-4.6, -1.4]]); tr('trestle~', n, 22.8, 24, [1], [0]); on('trestleTop', n, 10.8, 24, [[-4.6, -1.2]]); };
  hallIn(s2, 9); hallIn(s5, 10); fly('kitchen', s5, 12, 20.5, OUT_Y, 0); fly('kitchenBack', s5, 13, 21, OUT_Y, 0); tr('kitchenReturn~', s5, 20.8, 23, [0], [1]); on('easel', s5, 10.8, 24); on('hc13', s5, 8, 24, [[1.2, LL]]);
  // out after scene 3: the chairs and the staging first, then the wall
  off('trestleTop', s3, 0, 14, [[-4.6, -1.2]]); tr('trestle~', s3, .8, 2, [0], [1]); off('trestle', s3, 2, 16, [[-4.6, -1.4]]); tr('rostA~', s3, 1.8, 3.4, [0], [1]); tr('rostB~', s3, 2.6, 4.2, [0], [1]); off('rostA', s3, 3.4, 18, [[-5.2, -2.1]]); off('rostB', s3, 5, 20, [[-5.15, -2.05]]); off('rostStep', s3, 6, 21.8, [[-4.6, -1.5], [-2.41, -2.3, 90]]);
  for (let i = 1; i <= 12; i++) { const k = (i - 1) % 6; chair(i, s3, -1, (i > 6 ? 13.4 : 8.6) + k * .5, (i > 6 ? 24.6 : 20.4) + k * .5); }
  fly('hallWall', s3, 2, 10, 0, OUT_Y); fly('truss', s3, 0, 8, 0, OUT_Y); fly('buntingB', s3, 0, 8, 0, OUT_Y);
  // out in the intermission, behind the curtain (its own seconds)
  const I = N.int; own('kitchenReturn~', I, 12, 15, [1], [0]); fly('truss', I, 12, 24, 0, OUT_Y, 1); fly('buntingB', I, 12, 24, 0, OUT_Y, 1); fly('kitchen', I, 16, 28, 0, OUT_Y, 1); fly('kitchenBack', I, 16, 28, 0, OUT_Y, 1); fly('hallWall', I, 60, 72, 0, OUT_Y, 1);
  own('rostA~', I, 16, 18, [0], [1]); own('rostB~', I, 16, 18, [0], [1]); own('trestle~', I, 13, 15, [0], [1]); off('easel', I, 8, 24, [], 1); off('trestleTop', I, 11, 31, [[-4.6, -1.2]], 1); off('hc13', I, 12, 32, [[1.2, LL]], 1); off('trestle', I, 15, 36, [[-4.6, -1.4]], 1); off('rostA', I, 19, 42, [[-5.2, -2.1]], 1); off('rostB', I, 23, 46, [[-5.15, -2.05]], 1); off('rostStep', I, 27, 50, [[-4.6, -1.5], [-2.41, -2.3, 90]], 1);
  for (let i = 1; i <= 12; i++) { const k = (i - 1) % 6; chair(i, I, -1, (i > 6 ? 45 : 32) + k * 1.3, (i > 6 ? 64 : 52) + k * 1.3, 1); }
  /* DOT'S GARDEN. gate~: its fence and gate, 0 folded along the wagon's end, 1 opened toward the house. */
  tr('garden', t2, 17, 26, Q.garden, P.garden); tr('gate~', t2, 25.8, 28, [0], [1]); fly('washing', t2, 17, 26.4, OUT_Y, 0); on('prop', t2, 2, 24.6, [[2.6, LR], [2.75, -2.0]]); on('crispHedge', t2, 13, 27.6, [[2.7, -1.25]]);
  tr('gate~', t3, 0, 2, [1], [0]); tr('garden', t3, 2, 11, P.garden, Q.garden); fly('washing', t3, 0, 8, 0, OUT_Y); off('prop', t3, 0, 23, [[2.6, LR], [2.75, -2.0]]);
  // CRISP walks the hedge off backwards, in the scene; the crew take it round to the wing's wall in the change
  { const s = sceneOf('wks-a2-s3'), e = s.cues.hedge ?? s.seconds - 15; own('crispHedge', t3, e, Math.min(s.seconds - .5, e + 12), P.crispHedge, [2.7, -1.55, -5], [6.4, LL, -5], [9.9, LL, 0]); } tr('crispHedge', t3, 1, 8, [9.9, LL, 0], [13.0, LL, 0], STORE.crispHedge);
  /* THE LOGIN. gauze~: 0 in, 1 wound up; clear~: 0 a picture, 1 gauze with the light behind it. The desk rides the hall's orchestra
     lift (lift~: metres over the deck), down out of sight as the curtain lifts and up again in the last blackout. */
  { const s = sceneOf('wks-code'), c = s ? s.cues : {}, d = sceneOf('wks-a1-s1').cues; if (s) { const a = c.loginOut ?? 0, b = c.loginGone ?? 3.5; own('gauze~', s.n, a, b, [0], [1]); own('clear~', s.n, b, b + .1, [0], [1]); own('codeRoll~', s1, d.codeOut ?? 0, d.codeGone ?? 4.2, [0], [1]); } else { own('clear~', s1, 0, 2.5, [0], [1]); own('gauze~', s1, 1.5, 5.5, [0], [1]); } } own('lift~', s1, 1, 10, [0], [-2.7]);
  own('clear~', I, 0, 1, [1], [0]); own('gauze~', I, 0, .1, [1], [0]); { const e = sceneOf('wks-a2-entracte').seconds, q = sceneOf('wks-a2-entracte').cues || {}, a = q.lift ?? e - 12.5, b = q.fly ?? e - 8.3; own('clear~', N.ent, a, a + 2.4, [0], [1]); own('gauze~', N.ent, b, b + 3.6, [0], [1]); }
  tr('clear~', t6, 0, .1, [1], [0]); tr('gauze~', t6, 0, 4, [1], [0]); { const e = sceneOf('wks-a2-s6').seconds; own('lift~', t6, e + .5, e + 9.7, [-2.7], [0]); }
  own('clear~', N.epi + 1, .4, 1.8, [0], [1]); own('gauze~', N.epi + 1, 1.6, 4.4, [0], [1]); own('lift~', N.epi + 1, 1, 10, [0], [-2.7]);
  return T;
}

/* WHAT WORKS INSIDE A SCENE: trick -> scene id -> [[from, to, value], …], seconds of the scene; at a scene's start a trick is at 0 (or
   at `rest`). In a song the times are assets/worst-kept-secret-show.json's measured sections; in the talk they follow its guessed lines. */
export const REST = { sign: { 'wks-a1-s3': 1, 'wks-a1-s5': 1 }, buntingHung: { 'wks-a1-s6': 1, 'wks-a1-s7': 1, 'wks-intermission': 1 }, lampDown: { 'wks-a1-s7': 1, 'wks-intermission': 1 }, pins: { 'wks-a1-s7': 1, 'wks-intermission': 1 }, hatch: { 'wks-intermission': 1 }, buntingTear: { 'wks-intermission': 1 } };
export function tricks() {
  const T = {}, s = id => sceneOf('wks-' + id), c = (id, k, d) => s(id).cues[k] ?? d, put = (n, id, ...l) => { (T[n] || (T[n] = {}))['wks-' + id] = l.sort((a, b) => a[0] - b[0]); };
  const b = s('a1-s2').song, w = s('a1-s5').song, k = s('a1-s6').song, r = s('a1-s7').song, f = s('a2-s2').song, g = s('a2-s3').song, ps = c('a1-s2', 'periscope', 63), tp = c('a1-s2', 'teapot', 266), ear = c('a1-s5', 'earmuffs', 92), cards = c('a2-s2', 'cards', 13.5), hatch = c('a1-s7', 'hatch', 27.5), end = s('a1-s2').seconds;
  put('shopDoor', 'a1-s2', [13.4, 14.1, 1], [15.2, 16, 0], [ps + 9, ps + 9.7, 1], [ps + 11.4, ps + 12.2, 0], [b + 64, b + 65, 1], [b + 72, b + 73, 0], [b + 150, b + 151, 1], [b + 162.5, b + 163.3, 0], [end - 14, end - 13, 1], [end + .5, end + 1.5, 0]);
  put('shopDoor', 'a1-s5', [ear + 3, ear + 3.8, 1], [ear + 6, ear + 6.8, 0]); { const q = s('a2-s2').seconds; put('shopDoor', 'a2-s2', [q - 7.5, q - 6.6, 1], [q + .5, q + 1.5, 0]); }
  put('sign', 'a1-s2', [b - 4, b - 3.2, 1]); put('sign', 'a1-s3', [1, 1.8, 0]); put('sign', 'a1-s4', [s('a1-s4').seconds - 3, s('a1-s4').seconds - 2.2, 1]); put('sign', 'a1-s5', [ear - 3, ear - 2.2, 0]);                             // 0 CLOSED, 1 OPEN
  { const q = s('a1-s3').seconds; put('curtains', 'a1-s3', [3, 6, 1], [q + 11, q + 13, 0]); }
  put('periscope', 'a1-s2', [ps, ps + 2, 1], [ps + 5, ps + 7, 0]); put('periscopeTurn', 'a1-s2', [ps + 2, ps + 3.5, .4], [ps + 3.6, ps + 5, 0]); put('periscope', 'a2-s2', [4, 6.2, 1], [cards - 2, cards - .5, 0]); put('periscopeTurn', 'a2-s2', [6.4, 7.4, .12], [cards - 3, cards - 2.2, 0]);
  put('dresser', 'a1-s2', [b + 71.8, b + 74.6, 1], [b + 90.5, b + 93.5, 0]);
  put('teapotRing', 'a1-s2', [tp, tp + .1, 1], [tp + 7.4, tp + 7.5, 0]); put('teapotLid', 'a1-s2', [tp + 7.5, tp + 8.5, 1], [tp + 34, tp + 35, 0]);
  put('letterbox', 'a2-s2', [cards, cards + .3, 1], [cards + 6, cards + 6.4, 0], [33, 33.3, .8], [44.8, 45.2, 0], [46, 46.3, .8], [55, 55.4, 0], [f + 288, f + 288.5, .7], [f + 293, f + 293.2, 0]); put('cards', 'a2-s2', [cards + .2, cards + 6, 1]);
  put('spareDoor', 'a1-s5', [ear - 5.4, ear - 4.6, 1], [ear - 3.2, ear - 2.6, 0]);
  put('hatch', 'a1-s7', [hatch, hatch + 1.6, 1]); put('hallDoor', 'a1-s7', [r + 351, r + 352, 1], [r + 358, r + 359, 0]);
  put('lampDown', 'a1-s6', [1, 3.5, 1]); put('lampSwing', 'a1-s6', [k + 131.4, k + 133, 1], [k + 162, k + 172, 0]); put('lampSwing', 'a1-s7', [r + 187, r + 189, .7], [r + 244, r + 254, 0]);
  put('pins', 'a1-s6', [k + 48.6, k + 70, .35], [k + 109.3, k + 131, .7], [k + 172.7, k + 214, 1]);
  put('buntingTear', 'a1-s7', [r + 278, r + 280.6, 1]);
  put('lampDown', 'intermission', [4, 7, 0]); put('hatch', 'intermission', [8, 10, 0]);
  put('club', 'a2-s3', [g + 7.3, g + 26.4, 1], [g + 226, g + 237, 0]); put('tubDug', 'a2-s3', [g + 141, g + 152, 1]); put('gardenGate', 'a2-s3', [1, 1.8, 1], [3.6, 4.4, 0]);
  return T;
}

/* THE MARKS: a place on a piece is in that piece's own frame and rides on it. The kinds are Wrong Way's: stand, sit, lean, enter, exit, prop. */
const M = {}; let cur = null, base = null; const scene = (id, b) => { cur = M[id] = {}; base = b || {}; };
function m(name, on, X, Z, a, kind, y = 0, extra) { const p = on === 'deck' ? [0, 0, 0] : base[on] || POSE[on], f = on === 'deck' ? 0 : FLOOR[on] || 0, r = p[2] * D2R, wx = p[0] + X * Math.cos(r) + Z * Math.sin(r), wz = p[1] - X * Math.sin(r) + Z * Math.cos(r); let ry = (a + p[2]) * D2R + Math.PI; ry = Math.atan2(Math.sin(ry), Math.cos(ry)); const k = v => Math.round(v * 1000) / 1000 + 0; cur[name] = { x: k(-wx), y: k(f + y), z: k(-wz), ry: k(ry), kind, floor: k(f), on, ...(extra || {}) }; }
const wingMarks = () => { m('enter-left', 'deck', 9.6, -1.35, -90, 'enter'); m('exit-left', 'deck', 9.6, -1.35, 90, 'exit'); m('enter-right', 'deck', -9.6, -1.35, 90, 'enter'); m('exit-right', 'deck', -9.6, -1.35, -90, 'exit'); };
const shopMarks = packed => {
  m('behind-counter', 'shop', -1.22, .12, 0, 'stand'); m('counter-front', 'shop', -.62, 1.45, 170, 'stand', -.12, { floor: 0 }); m('dot-table-left', 'shop', .26, -.10, 80, 'sit', .46); m('dot-table-right', 'shop', 1.36, -.10, -80, 'sit', .46, { note: 'DOT: always here, by the window' });
  m('shop-door-inside', 'shop', -1.17, -.42, 0, 'enter'); m('shop-door-turned', 'shop', -1.17, -.42, 180, 'stand'); m('shop-middle', 'shop', .15, .62, 0, 'stand'); m('shop-front', 'shop', .55, 1.0, 0, 'stand'); m('shop-step', 'deck', -.67, -4.36, 0, 'exit', 0, { note: 'outside the door' });
  m('window-outside', 'deck', 1.35, -4.45, 0, 'stand', 0, { note: 'the village rises here, seen through the bow window' }); m('window-pass-left', 'deck', 3.6, -4.45, -90, 'stand'); m('window-pass-right', 'deck', -1.9, -4.45, 90, 'stand');
  m('prop-cakestand', 'shop', -.72, .60, 0, 'prop', .94, { held: true, note: 'the periscope' }); m('prop-teapot', 'shop', -1.50, .80, 0, 'prop', .94, { held: true, note: 'the radio' }); m('prop-sugar', 'shop', -1.10, .86, 0, 'prop', .94, { held: true, note: 'the microphone' }); m('prop-earmuffs', 'shop', -1.25, .50, 0, 'prop', .62, { held: true, note: 'on their hook under the counter' });
  if (!packed) { m('by-dresser', 'deck', 2.95, -2.42, 150, 'stand'); m('spare-room-door', 'deck', -2.05, -2.45, -150, 'exit'); m('trolley', 'shop', 1.25, .98, 0, 'prop', .8, { held: true, note: 'the tea trolley: a prop, COLIN dances with it' }); for (const n of [2, 3, 4]) { m(`table${n}-left`, 'ch' + n + 'a', 0, .02, 0, 'sit', .46); m(`table${n}-right`, 'ch' + n + 'b', 0, .02, 0, 'sit', .46); m(`prop-table${n}`, 'tb' + n, 0, 0, 0, 'prop', .74, { held: true }); } }
  else { m('tea-chest-sit', 'shop', .30, .72, 0, 'sit', .52, { note: 'MABEL sings from here' }); m('prop-suitcase', 'shop', 1.20, .86, 0, 'prop', .02, { held: true }); m('colin-step', 'shop', -1.17, -1.06, 180, 'sit', -.02, { floor: 0, held: true, note: 'on the step, his back to the door' }); m('prop-hat', 'shop', -.95, -1.06, 0, 'prop', -.02, { held: true }); }
};
const hallMarks = late => {
  for (let i = 1; i <= 12; i++) m('chair-' + i, 'hc' + i, 0, .02, 0, 'sit', .45); m('trestle-chair', 'trestle', 0, -.66, 0, 'stand', 0, { note: late ? 'CRISP at her papers' : 'MARJORIE, with the gavel' }); m('small-stage-left', 'rostA', 0, .1, 0, 'stand', .45, { floor: .45 }); m('small-stage-right', 'rostB', 0, .1, 0, 'stand', .45, { floor: .45 }); m('stage-step', 'rostStep', 0, 0, 0, 'stand', .22, { floor: .22 });
  m('hall-middle', 'deck', .2, -1.05, 0, 'stand'); m('hall-right', 'deck', -5.4, -1.1, 30, 'stand'); m('noticeboard', 'deck', .35, -3.98, 180, 'stand'); m('hall-door', 'deck', 2.35, -3.95, 0, 'enter'); m('hall-door-out', 'deck', 2.42, -4.75, 180, 'exit'); m('prop-gavel', 'trestle', .15, 0, 0, 'prop', .74, { held: true });
  if (late) { m('hot-seat', 'hc13', 0, .02, 0, 'sit', .45, { note: 'under the lamp' }); m('hatch-inside', 'deck', 5.10, -2.86, 0, 'stand', 0, { note: 'MABEL with the tray: the shutter goes up on her' }); m('hatch-front', 'deck', 5.10, -1.95, 180, 'stand'); m('kitchen-off', 'deck', 7.85, -2.86, 90, 'exit'); m('map', 'easel', -.80, .30, 130, 'stand'); m('judge-chair', 'hc13', 0, .02, 0, 'stand', .45, { floor: .45, held: true, note: 'CRISP stands on it as the judge' }); m('storm-table', 'trestle', 0, 0, 0, 'stand', .74, { floor: .74, held: true, note: 'MABEL on the table' }); m('prop-tray', 'kitchen', -.4, .12, 0, 'prop', 1.02, { held: true }); }
};
scene('wks-prologue'); m('desk-chair', 'desk', 0, -.62, 0, 'sit', .47, { lift: true, note: 'her back to the house; the desk stands on the orchestra lift, at stage level' });
scene('wks-code'); m('desk-chair', 'desk', 0, -.62, 0, 'sit', .47, { lift: true }); m('spy-centre', 'deck', 0, 2.9, 0, 'stand', 0, { lift: true, note: 'MABEL before the falling code: it is darker behind her here' }); m('spy-left', 'deck', 3.2, 1.2, 0, 'stand', 0, { lift: true }); m('spy-right', 'deck', -3.2, 1.2, 0, 'stand', 0, { lift: true });
scene('wks-a1-s1', { shop: SHARED.shopOut }); m('shop-step', 'shop', -1.17, -1.45, 180, 'stand', -.12, { floor: 0 }); m('shop-window', 'shop', .6, -1.6, 180, 'stand', -.12, { floor: 0 });
scene('wks-a1-s2'); wingMarks(); shopMarks(0); scene('wks-a1-s3', { shop: SHARED.shopSplit }); wingMarks(); hallMarks(0); m('mabel-counter', 'shop', -1.22, .12, 0, 'stand'); m('mabel-middle', 'shop', .15, .62, 0, 'stand'); m('mabel-curtain', 'shop', .62, -.38, 180, 'stand', 0, { held: true });
scene('wks-a1-s4', { shop: SHARED.shopOut }); m('shop-step', 'shop', -1.17, -1.45, 180, 'stand', -.12, { floor: 0, note: 'MABEL sweeps the same bit' });
scene('wks-a1-s5'); wingMarks(); shopMarks(0); m('crisp-table', 'ch2b', 0, .02, 0, 'sit', .46); m('mabel-table', 'ch2a', 0, .02, 0, 'sit', .46);
scene('wks-a1-s6'); wingMarks(); hallMarks(1); scene('wks-a1-s7'); wingMarks(); hallMarks(1); scene('wks-a2-s2'); wingMarks(); shopMarks(1);
scene('wks-a2-s3'); wingMarks(); m('back-door', 'garden', -1.02, -.22, 0, 'enter', .0, { held: true }); m('bench-left', 'garden', .22, -.46, 0, 'sit', .45); m('bench-right', 'garden', .84, -.46, 0, 'sit', .45); m('garden-middle', 'garden', -.35, .30, 0, 'stand'); m('dot-sings', 'deck', -1.7, -1.35, 0, 'stand'); m('tub-dig', 'garden', .52, .38, 90, 'stand', 0, { note: 'DOT digs both hands in' }); m('gate', 'deck', -4.75, -1.35, 60, 'enter'); m('crisp-hedge', 'crispHedge', 0, -.55, 0, 'stand'); [-3.6, .3, 1.7, 3.5].forEach((x, i) => m('dancer-' + (i + 1), 'deck', x, -1.35 - (i % 2) * .15, 0, 'stand')); m('prop-can', 'garden', -.72, .55, 0, 'prop', 0, { held: true, note: 'the watering can: her microphone' }); m('prop-tin', 'garden', 1.32, .38, 0, 'prop', .52, { held: true, note: 'the biscuit tin, in the tub' });
scene('wks-epilogue'); m('desk-chair', 'desk', 0, -.62, 0, 'sit', .47, { lift: true, note: 'MABEL in her apron' }); for (let i = 0; i < 14; i++) { const r = Math.floor(i / 7), k = i % 7 - 3; m('crowd-' + (i + 1), 'deck', k * .66 + r * .33 + (k >= 0 ? .75 : -.75), 2.3 + r * .72 + Math.abs(k) * .12, 180, 'stand', 0, { lift: true, note: 'behind her, looking over her shoulder at the screen' }); }
export const MARKS = M;                                          // marks with lift: true stand on the Van Wezel's orchestra lift at STAGE (contract z -5.5 to -0.15)
