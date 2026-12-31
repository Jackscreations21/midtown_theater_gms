/* THE WORST-KEPT SECRET, OUTDOORS: WHERE EVERYTHING STANDS AND HOW IT MOVES  (assets/worst-kept-secret/outdoors-plan.js)
   Pure data, no three.js. The frames, the bays and the running order are plan.js's. Everything here is in the DESIGN frame [X, Z, angle]. */
import { D2R, SCENES, STORE as SHARED, OUT } from './plan.js';

/* WHERE THINGS PLAY. The first block never moves. */
export const POSE = {
  floor: [0, 0, 0], sky: [0, -11.73, 0], hills: [0, -10.81, 0], moon: [1.0, -11.50, 0], leavesA: [0, -3.68, 0], leavesB: [0, -6.44, 0], woods: [0, 0, 0], portal: [0, -.51, 0],
  thatched: [-5.60, -7.72, 24], gabled: [-3.15, -8.65, 11], row: [-.85, -9.55, 0], church: [1.45, -9.45, 0], inn: [3.85, -8.55, -9], stores: [5.80, -7.72, -24], yew: [-8.45, -10.15, 0], cherry: [8.45, -10.15, 0],
  pond: [-1.60, -5.50, 0], duck: [-1.60, -5.50, 0], postbox: [.60, -4.98, 0], phonebox: [1.70, -5.32, -6], shelter: [-7.42, -1.56, 8],
  // the green, Act One scene 1
  hedgeA: [-6.10, -3.75, 16], hedgeB: [-3.55, -4.15, 4], hedgeC: [2.72, -4.26, -3], hedgeShoes: [-2.05, -2.55, -6],
  // the bus stop
  bus: [-4.60, -3.60, 52],
  // the fete
  tent: [0, -3.25, 0], cake: [-3.15, -2.75, 20], jam: [-5.35, -3.15, 28], tombola: [2.95, -2.65, -18], hoopla: [4.95, -3.40, -30], coconut: [7.00, -3.05, -58],
  bandstand: [3.85, -5.72, 0], castle: [-5.72, -5.28, 18], marquee: [6.95, -5.52, 0], buntingA: [0, -2.76, 0], buntingB: [0, -4.83, 0],
  // the fete after dark
  trestle: [-2.75, -2.40, 12], packed: [-5.55, -3.15, 20],
};
/* where some of them stand in another scene */
export const ALSO = {
  hedgeCbus: [2.72, -4.26, -3], tentShop: [-5.10, -3.30, 14], tentGarden: [3.90, -3.05, -8], tombolaNight: [2.55, -2.70, -16], coconutNight: [5.75, -3.20, -48],
};
/* WHERE THEY LIVE WHEN THEY ARE OFF (plan.js FLOORSPACE.outdoors): SR bay 3 and the upstage right corner; SL bays 2 and 3. */
export const STORE = {
  bus: SHARED.bus, hedgeA: [-13.25, -8.25, 90], hedgeB: [-12.50, -8.25, 90], hedgeShoes: [-11.75, -8.25, 90], hedgeC: [-11.00, -8.25, 90],
  cake: [-14.60, -10.40, 0], jam: [-14.60, -11.33, 0], castle: [-10.95, -10.60, 0], packed: [-11.55, -11.82, 0], trestle: [-11.55, -12.90, 0],
  tent: [10.60, -8.20, 0], tombola: [12.80, -4.70, 0], hoopla: [12.78, -5.58, 0], coconut: [12.72, -6.42, 0], bandstand: [10.68, -5.60, 0],
};
/* footprint w x d (metres, at angle 0) and how many of the crew move it; 0 hands = it drives itself or it flies */
export const FOOT = {
  hedgeA: [1.45, .6, 1], hedgeB: [1.45, .6, 1], hedgeC: [1.45, .6, 1], hedgeShoes: [1.05, .6, 1], bus: [2.1, 4.3, 0], tent: [1.66, 1.66, 4], cake: [1.6, .85, 2], jam: [1.6, .85, 2],
  tombola: [1.45, .8, 2], hoopla: [1.6, .85, 2], coconut: [1.75, .85, 2], bandstand: [2.5, 2.5, 4], castle: [2.75, 1.78, 2], trestle: [1.45, 1.15, 2], packed: [1.5, .8, 2],
};
export const FLOWN = {                         // [the key in plan.js LINES.outdoors, its label on the fly rail]
  sky: ['sky', 'WKS SKY CLOTH'], hills: ['hills', 'WKS HILLS CUT CLOTH'], moon: ['moon', 'WKS MOON BOX'], leavesA: ['leavesA', 'WKS LEAF BORDER 1'], leavesB: ['leavesB', 'WKS LEAF BORDER 2'],
  buntingA: ['buntingA', 'WKS BUNTING AND LAMPS 1'], buntingB: ['buntingB', 'WKS BUNTING AND LAMPS 2'], marquee: ['marqueeFront', 'WKS MARQUEE (WITH LINE 22)'],
};
export const MOON = { down: -5.0, up: 0 };     // the moon box waits behind the village, below the hills' skyline, and rises on its line

/* THE CHURCH CLOCK: minutes since midnight at the start of each scene (null: whatever it said). In a change its hands run round to the next. */
export const CLOCK = { 'wks-prologue': 450, 'wks-code': 450, 'wks-a1-s1': 450, 'wks-a1-s2': 525, 'wks-a1-s3': 1080, 'wks-a1-s4': 554, 'wks-a1-s5': 960, 'wks-a1-s6': 1170, 'wks-a1-s7': 1200, 'wks-intermission': 1200, 'wks-a2-entracte': 840, 'wks-a2-s1': 840, 'wks-a2-s2': 930, 'wks-a2-s3': 1020, 'wks-a2-s4': 1260, 'wks-a2-s5': 545, 'wks-a2-s6': 560, 'wks-epilogue': 560, 'wks-bows': 570 };

/* CUES inside the scenes: seconds after the scene starts. A scene's own cues (plan.js SCENES[i].cues, which the show file overwrites) win; the rest
   are found from its song. Read when they are needed, never copied. */
export function cue(id, name) {
  const s = SCENES.find(q => q.id === id), v = s.cues && s.cues[name]; if (v !== undefined) return v; const song = typeof s.song === 'number' ? s.song : s.song && s.song.at || 0, end = song + (s.songSeconds || 0);
  switch (id + ' ' + name) {
    case 'wks-a1-s1 hedge': return song + 9;            // the hedge sidesteps left
    case 'wks-a1-s1 sneeze': return end - .3;           // the postbox sneezes
    case 'wks-a1-s2 shutters': return s.seconds - 5;    // every shutter on the green opens at once
    case 'wks-a1-s3 roof': return s.seconds - 12;       // the figure on the church tower
    case 'wks-a1-s4 bus': case 'wks-a2-s5 bus': return 12;
    case 'wks-a1-s4 busGone': return song + 6;
    case 'wks-a2-s1 tombola': return end - 14;          // the drum is the last thing still turning
    case 'wks-a2-s4 tombola': return Math.max(4, song - 26); case 'wks-a2-s4 coconut': return song + 163; case 'wks-a2-s4 bulbs': return song + 78;
    case 'wks-a2-s5 duck': return end - 22; case 'wks-a2-s5 unplug': return s.seconds - 3;
    default: return Infinity;
  }
}
export const BUS = { on: 8.5, doors: 9.6, off: 10 };    // seconds: driving on after its cue, the doors opening, backing away (the doors shut first)

/* THE MOVES. tr(piece, scene id, t0, t1, ...waypoints): seconds of workOf() in the change after that scene; in the intermission, of the scene itself.
   The ways, all turned end on (90) because they are narrow: GR and GL, the gaps between the end cottages and the wings; UP, the 1.3 m between the
   upstage masking and the stair hole, stage right. */
export function plot() {
  const T = {}, S = STORE, P = POSE, A = ALSO, nOf = Object.fromEntries(SCENES.map(s => [s.id, s.n])); const tr = (p, id, t0, t1, ...w) => (T[p] || (T[p] = [])).push({ c: nOf[id], t0, t1, w });
  const GR = [-8.50, -7.90, 90], GR2 = [-8.50, -3.45, 90], GH = [-6.4, -3.85, 0], UP2 = [-12.97, -8.10, 90], col = z => [-12.97, z, 90];
  // Act One: the hedges, one of the crew behind each, off and on by the right-hand gap
  tr('hedgeA', 'wks-a1-s1', 0, 10.5, P.hedgeA, GR2, GR, S.hedgeA); tr('hedgeB', 'wks-a1-s1', 1.8, 13.8, P.hedgeB, GR2, GR, S.hedgeB); tr('hedgeShoes', 'wks-a1-s1', 3.2, 16, [P.hedgeShoes[0] - .8, P.hedgeShoes[1], P.hedgeShoes[2]], GR2, GR, S.hedgeShoes);
  tr('hedgeC', 'wks-a1-s1', .5, 21, P.hedgeC, GH, GR2, GR, S.hedgeC); tr('hedgeC', 'wks-a1-s3', 11, 30, S.hedgeC, GR, GR2, GH, A.hedgeCbus); tr('hedgeC', 'wks-a1-s4', 0, 19, A.hedgeCbus, GH, GR2, GR, S.hedgeC);
  /* THE INTERMISSION, behind the curtain. The hedges go up to the corner; then the bandstand while the marquee is still out; the stalls; the castle comes
     on its trolley and is blown up where it stands (air); the marquee and the bunting last. */
  const I = 'wks-intermission', HU = { hedgeC: [-12.93, -13.62, 0], hedgeShoes: [-14.45, -12.15, 0], hedgeB: [-14.45, -12.82, 0], hedgeA: [-14.45, -13.46, 0] };
  tr('cake', I, 100, 122, S.cake, col(-10.4), UP2, GR, GR2, P.cake); tr('jam', I, 112, 134, S.jam, col(-11.3), UP2, GR, GR2, P.jam); 
  tr('hedgeA', I, 160, 176, S.hedgeA, UP2, col(-12.9), HU.hedgeA); tr('hedgeB', I, 170, 186, S.hedgeB, UP2, col(-12.8), HU.hedgeB); tr('hedgeShoes', I, 180, 196, S.hedgeShoes, UP2, col(-12.2), HU.hedgeShoes); tr('hedgeC', I, 196, 214, S.hedgeC, UP2, col(-12.6), HU.hedgeC);
  tr('castle', I, 220, 246, S.castle, [-12.97, -10.6, 90], [-12.97, -8.25, 90], [-8.50, -8.25, 90], [-8.50, -4.6, 90], [-7.3, -4.5, 45], P.castle); tr('air', I, 254, 314, [0], [1]);
  tr('bandstand', I, 100, 114, S.bandstand, [7.2, -4.92, 0], P.bandstand); tr('tent', I, 118, 140, S.tent, [8.44, -8.20, 0], [8.44, -3.55, 0], P.tent);
  tr('tombola', I, 146, 164, S.tombola, [9.4, -4.62, 0], [6.4, -4.3, 0], [4.2, -3.3, 0], P.tombola); tr('hoopla', I, 162, 178, S.hoopla, [11.2, -5.58, 0], [9.4, -4.62, 0], [6.6, -4.2, 0], P.hoopla); tr('coconut', I, 176, 191, S.coconut, [10.7, -6.42, 0], [9.3, -4.62, 0], [8.5, -4.5, 0], P.coconut);
  tr('marquee^', I, 250, 270, [OUT], [0]); tr('buntingA^', I, 300, 318, [OUT], [0]); tr('buntingB^', I, 304, 322, [OUT], [0]);
  // Act Two, 1 to 2: the stalls off; the tent slid to the right, to be seen through the shop's window
  const F = 'wks-a2-s1'; tr('coconut', F, 0, 9, P.coconut, [8.5, -4.5, 0], [9.3, -4.62, 0], [10.7, -6.42, 0], S.coconut); tr('hoopla', F, 2.2, 13, P.hoopla, [6.6, -4.2, 0], [9.4, -4.62, 0], [11.2, -5.58, 0], S.hoopla); tr('tombola', F, 1.5, 15.5, P.tombola, [4.2, -3.3, 0], [6.4, -4.3, 0], [9.4, -4.62, 0], S.tombola);
  tr('jam', F, 0, 20, P.jam, [-6.7, -3.0, 50], GR2, GR, UP2, col(-11.3), S.jam); tr('cake', F, 2, 24, P.cake, [-5.4, -2.95, 20], GR2, GR, UP2, col(-10.4), S.cake); tr('tent', F, 7, 13.5, P.tent, A.tentShop);
  tr('tent', 'wks-a2-s2', 10, 18, A.tentShop, A.tentGarden);
  // 3 to 4: half of it comes back, after dark
  const N = 'wks-a2-s3'; tr('tent', N, 9, 14, A.tentGarden, P.tent); tr('tombola', N, 12, 25, S.tombola, [9.4, -4.62, 0], [6.4, -4.3, 0], A.tombolaNight); tr('coconut', N, 16, 28, S.coconut, [10.7, -6.42, 0], [9.3, -4.62, 0], [7.4, -4.0, -20], A.coconutNight);
  tr('trestle', N, 3, 23, S.trestle, col(-12.6), UP2, GR, GR2, P.trestle); tr('packed', N, 9, 27.5, S.packed, col(-11.8), UP2, GR, GR2, P.packed);
  // 4 to 5: the strike, overnight
  const K = 'wks-a2-s4'; tr('marquee^', K, 0, 8, [0], [OUT]); tr('buntingA^', K, 1, 9, [0], [OUT]); tr('buntingB^', K, 1.6, 9.6, [0], [OUT]);
  tr('coconut', K, 3, 13, A.coconutNight, [7.4, -4.0, -20], [9.3, -4.62, 0], [10.7, -6.42, 0], S.coconut); tr('tombola', K, 5, 18.5, A.tombolaNight, [6.4, -4.3, 0], [9.4, -4.62, 0], S.tombola); tr('tent', K, 8.2, 22.5, P.tent, [7.6, -3.55, 0], [8.44, -4.2, 0], [8.44, -8.20, 0], S.tent); tr('bandstand', K, 17.5, 27.5, P.bandstand, [7.2, -4.92, 0], S.bandstand);
  tr('packed', K, 0, 16, P.packed, GR2, GR, UP2, col(-11.8), S.packed); tr('trestle', K, 2, 22.5, P.trestle, GR2, GR, UP2, col(-12.6), S.trestle); tr('air', K, 0, 13, [1], [0]);
  tr('castle', K, 15.5, 33, P.castle, [-7.3, -4.5, 45], [-8.50, -4.6, 90], [-8.50, -8.25, 90], [-12.97, -8.25, 90], [-12.97, -10.6, 90], S.castle); tr('hedgeC', K, 31, 53.8, HU.hedgeC, col(-12.6), UP2, GR, GR2, GH, A.hedgeCbus);
  const start = {}; for (const p in P) start[p] = /^hedge/.test(p) ? P[p] : S[p] || P[p];
  return { T, start, castleOff: S.castle };
}

/* THE MARKS (contract frame out). m(name, on, X, Z, angle, kind, y): a place on a piece rides on it. */
const M = {}; let cur;
function m(name, on, X, Z, a, kind = 'stand', y = 0, extra) { const p = typeof on === 'string' ? (on === 'deck' ? [0, 0, 0] : POSE[on] || ALSO[on]) : on, r = p[2] * D2R, k = v => Math.round(v * 1000) / 1000 + 0, wx = p[0] + X * Math.cos(r) + Z * Math.sin(r), wz = p[1] - X * Math.sin(r) + Z * Math.cos(r); let ry = (a + p[2]) * D2R + Math.PI; ry = Math.atan2(Math.sin(ry), Math.cos(ry)); cur[name] = { x: k(-wx), y: k(y), z: k(-wz), ry: k(ry), kind, floor: extra && extra.floor !== undefined ? extra.floor : 0, on: typeof on === 'string' ? on : 'deck', ...(extra || {}) }; }
const scene = id => { cur = M[id] = {}; };
const ways = () => { m('enter-right', 'deck', -9.9, -4.3, 90, 'enter'); m('exit-right', 'deck', -9.9, -4.3, -90, 'exit'); m('enter-left', 'deck', 9.9, -4.35, -90, 'enter'); m('exit-left', 'deck', 9.9, -4.35, 90, 'exit'); m('gap-right', 'deck', -8.4, -6.9, 90, 'enter'); m('gap-left', 'deck', 8.4, -6.9, -90, 'enter'); m('down-right', 'deck', -5.2, -1.3, 0); m('down-centre', 'deck', 0, -1.3, 0); m('down-left', 'deck', 5.2, -1.3, 0); };
const village = () => { ways(); m('thatched-door', 'thatched', .1, 1.55, 0); m('gabled-door', 'gabled', .65, 1.62, 0); m('inn-door', 'inn', -.15, 1.35, 0); m('stores-door', 'stores', .55, 1.45, 0); m('postbox-side', 'postbox', .55, .2, -60, 'lean'); m('postbox-behind', 'postbox', 0, -.52, 0, 'stand', 0, { note: 'climbs out of its back; COLIN steps out from behind it in Act Two' }); m('phonebox-inside', 'phonebox', 0, -.05, 0, 'stand', .06, { floor: .06, note: 'GERALD' }); m('phonebox-front', 'phonebox', .1, .85, 180); m('pond-front', 'pond', .1, 1.12, 180); m('pond-right', 'pond', -1.62, .3, 90);
  m('shelter-bench-left', 'shelter', .32, -.04, 0, 'sit', .45); m('shelter-bench-right', 'shelter', -.32, -.04, 0, 'sit', .45); m('bus-pole', 'deck', -6.05, -1.45, 0, 'lean'); };
scene('wks-a1-s1'); village(); m('hedge-in', 'hedgeShoes', 0, 0, 0, 'stand', 0, { held: true, note: 'MABEL inside the hollow hedge; it sidesteps 0.8 m to her right on cue `hedge`' });
[[-6.9, -2.6, 20], [-5.0, -2.5, 15], [-3.4, -1.9, 0], [-1.6, -2.4, 0], [.2, -1.9, 0], [1.4, -2.3, 0], [3.2, -1.8, -10], [-2.4, -3.2, 0], [-.2, -3.3, 0], [2.6, -2.7, -15]].forEach(([x, z, a], i) => m('chorus-' + (i + 1), 'deck', x, z, a));
scene('wks-a1-s4'); village(); m('bus-door', 'bus', -1.55, .72, -90, 'enter', 0, { note: 'CRISP steps down here, on the side the house sees' }); m('bus-door-inside', 'bus', -.55, .72, -90, 'enter', .42, { floor: .42, held: true }); m('crisp-inspects', 'deck', -1.7, -1.7, 0);
[[-1.2, 0], [0.2, 0], [1.5, -5], [2.8, -10], [-.6, 0], [.9, -5], [2.2, -10], [3.2, -20]].forEach(([x, a], i) => m('row-' + (i + 1), 'deck', x, i < 4 ? -2.2 : -3.2, a));
scene('wks-a2-s1'); village(); delete cur['postbox-side']; delete cur['thatched-door']; m('tent-front', 'tent', 0, 1.35, 180); m('cake-behind', 'cake', 0, -.68, 0, 'stand', 0, { note: 'BARRY' }); m('cake-front', 'cake', 0, .85, 180); m('jam-behind', 'jam', 0, -.68, 0); m('jam-front', 'jam', 0, .85, 180); m('tombola-behind', 'tombola', 0, -.66, 0, 'stand', 0, { note: 'DOT' }); m('tombola-front', 'tombola', 0, .8, 180); m('hoopla-front', 'hoopla', 0, .9, 180); m('coconut-throw', 'coconut', 0, 2.1, 180);
m('bandstand', 'bandstand', 0, .1, 0, 'stand', .36, { floor: .36, note: 'MARJORIE and the loudhailer' }); m('bandstand-left', 'bandstand', .55, 0, 0, 'stand', .36, { floor: .36 }); m('castle-front', 'castle', 0, 1.3, 0); [[-1.7, -1.7], [-.6, -1.5], [.6, -1.5], [1.6, -1.7], [-3.9, -1.5], [4.4, -1.6]].forEach(([x, z], i) => m('dance-' + (i + 1), 'deck', x, z, 0));
scene('wks-a2-s4'); ways(); m('trestle-chair', 'trestle', 0, -.37, 0, 'sit', .46, { note: 'CRISP with the form' }); m('trestle-front', 'trestle', .55, .87, 200); m('tombola-front', 'tombolaNight', 0, .8, 180); m('tombola-behind', 'tombolaNight', 0, -.66, 0); m('coconut-throw', 'coconutNight', 0, 2.1, 180); m('phonebox-inside', 'phonebox', 0, -.05, 0, 'stand', .06, { floor: .06, note: 'GERALD answers' }); m('phonebox-front', 'phonebox', .1, .85, 180); m('tent-front', 'tent', 0, 1.35, 0); m('heap', 'deck', 0, -1.6, 90, 'lie'); m('prop-form', 'trestle', 0, .25, 0, 'prop', .75); m('prop-mug', 'trestle', .4, .3, 0, 'prop', .75);
scene('wks-a2-s5'); village(); m('bus-door', 'bus', -1.55, .72, -90); m('bus-unplug', 'bus', -1.3, 1.25, -90, 'stand', 0, { note: 'GERALD reaches in to the dashboard' }); m('mabel-waits', 'deck', -5.7, -1.35, 40); m('crisp-waits', 'deck', -3.4, -1.25, -20); [[-1.4, -1.7], [-.2, -1.9], [1.1, -1.7], [2.5, -1.9], [-.9, -2.9], [.6, -2.9], [2.0, -2.9], [3.2, -2.7]].forEach(([x, z], i) => m('finch-' + (i + 1), 'deck', x, z, -8));
M['wks-a2-s6'] = M['wks-a2-s5']; M['wks-bows'] = M['wks-a2-s5'];
export const MARKS = M;
