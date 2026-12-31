/* WRONG WAY: the running of the show (docs/wrong-way-production.md; the script docs/shows/wrong-way-script.md).
   An ES module loaded by midtown.html (banner THE FIFTH SHOW: WRONG WAY) only when the show is put on the Van Wezel's stage.
   - compile(show): assets/wrong-way-show.json → the evening as SEGMENTS on one line of seconds from the curtain, P: the opening,
     each scene and the change after it, Act One's end, the interval, Act Two's items back to back, the call.
   - lightAt(D, P): the light at P, a pure function: cue looks (sources, the rig's channels, practicals, the air, the house)
     cross-faded, and each scene's live terms (a television's glow, passing headlights, the bus) as smooth functions of time.
   - Show: the clock, the sound (one element a recording, a small Web Audio graph for the TV-speaker start), the transport, the panel.
   THE FRAME of every position here is the scenery's: x stage right + (the audience's left), y over the deck, z upstage +, metres.
   No lyric is quoted anywhere: songs are named by title only. Nothing here uses a timer: time comes off the frame's dt and the
   recordings' own clocks. */
import { fileOf, onFiles } from '../show-files.js';

// ---------------------------------------------------------------- THE EVENING
// the changes after Act One's scenes (s), as the script times them; the moments round the acts
export const TIMES = { open: 9, change: [53, 73, 58, 73, 63, 53, 63, 63], close: 8, open2: 9, call: 40, after: 20, tvCross: 2 };
const NAMES = {
  'ww-spoken-act1-scene1': 'The house', 'ww-spoken-act1-scene2': 'The bus stop', 'ww-spoken-act1-scene3': 'The garage', 'ww-spoken-act1-scene4': 'The bar', 'ww-spoken-act1-scene5': 'The courtroom',
  'ww-spoken-act1-scene6': 'April 29, 1992', 'ww-spoken-act1-scene7': 'Sancho', 'ww-spoken-act1-scene8': 'The apartment', 'ww-spoken-act1-scene9': 'The pier',
};
export function compile(show) {
  const segs = [], items = [], byId = new Map(); let P = 0, n1 = 0;
  const add = (k, dur, more = {}) => { const s = Object.assign({ k, t0: P, dur, i: segs.length }, more); segs.push(s); P += dur; return s; };
  const A1 = show.acts.find(a => a.act === 1), A2 = show.acts.find(a => a.act === 2);
  const item = (it, act) => { const o = { i: items.length, id: it.id, kind: it.kind, act, title: act === 1 ? `${++n1}. ${NAMES[it.id] || it.title}` : it.title.replace(/^Act Two: /, ''), file: it.file, local: !!it.local, len: +it.seconds, fileLen: +(it.fileSeconds || it.seconds), tv: it.startsAsTV || null, cut: it.cut || null, endAt: it.endAt ?? null, segue: !!it.segueNext };
    items.push(o); byId.set(o.id, o); return o; };
  add('open', TIMES.open, { act: 1, name: 'The house lights go down' });
  A1.items.forEach((it, i) => { const o = item(it, 1); o.seg = add('item', o.len, { act: 1, item: o, name: o.title }); if (i < A1.items.length - 1) add('change', TIMES.change[i] ?? 45, { act: 1, from: o, n: i + 1, name: `The change after ${o.title}` }); });
  add('close', TIMES.close, { act: 1, from: items[items.length - 1], name: 'The end of Act One' });
  const I = add('interval', ((show.intermission && show.intermission.minutes) || 15) * 60, { act: 0, name: 'The intermission' });
  add('open2', TIMES.open2, { act: 2, name: 'The house lights go down' });
  A2.items.forEach(it => { const o = item(it, 2); o.seg = add('item', o.len, { act: 2, item: o, name: o.title }); });
  add('call', TIMES.call, { act: 2, name: 'The curtain call' });
  const len = P; add('after', TIMES.after, { act: 2, name: 'After the show' });
  segs.forEach((s, i) => { s.next = segs[i + 1] && segs[i + 1].item ? segs[i + 1].item : null; });
  return { title: show.title, segs, items, byId, len, interval: I, act2: I.t0 + I.dur, raw: show };
}
// P → its segment and the seconds into it (before the curtain: the top)
export function at(D, P) {
  if (P < 0) return { seg: D.segs[0], t: 0, top: true };
  let lo = 0, hi = D.segs.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (D.segs[m].t0 <= P + 1e-9) lo = m; else hi = m - 1; }
  const seg = D.segs[lo]; return { seg, t: Math.min(P - seg.t0, seg.dur), top: false };
}
// what the set modules and the company are asked for at P: [scene id, its t]. A change belongs to the scene before it: its t runs
// on past the recording's end (t − item.len = the seconds of the change), as docs/wrong-way-production.md says
export function sceneAt(D, P) {
  const { seg, t } = at(D, P), first = D.items[0], a2 = D.items.find(x => x.act === 2), last = D.items[D.items.length - 1];
  switch (seg.k) {
    case 'open': return { act: 1, id: first.id, t: 0, sec: 0, change: null };
    case 'item': return { act: seg.act, id: seg.item.id, t, change: null };
    case 'change': return { act: 1, id: seg.from.id, t: seg.from.len + t, change: { from: seg.from.id, to: seg.next.id, t, dur: seg.dur } };
    case 'close': return { act: 1, id: seg.from.id, t: seg.from.len, change: null };
    case 'interval': return { act: 0, id: 'intermission', t, change: null };
    case 'open2': return { act: 2, id: a2.id, t: 0, change: null };
    case 'call': return { act: 2, id: 'curtain-call', t, change: null };
    default: return { act: 2, id: 'curtain-call', t: TIMES.call, change: null, last };
  }
}
const sm = u => u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u), cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const ramp = (t, a, b) => sm((t - a) / Math.max(1e-6, b - a)), win = (t, a, b, c, d) => ramp(t, a, b) * (1 - ramp(t, c, d));
// the house curtain, 1 in … 0 out
export function curtainAt(D, P) {
  if (P < 0) return 1;
  const { seg, t } = at(D, P);
  if (seg.k === 'open' || seg.k === 'open2') return 1 - ramp(t, 4, seg.dur - 0.5);
  if (seg.k === 'close') return ramp(t, 1.5, 7);
  if (seg.k === 'interval') return 1;
  if (seg.k === 'after') return ramp(t, 4, 12);
  return 0;
}

// THE FRAME: how far the show portal (portal.js) is closed: its edges as each scene of Act One wants them [the audience's right, its
// left, the header over the deck], moved in the change between two; opened right out behind nobody's back at the start of the intermission
export const FRAMES = [[-5.3, 4.95, 3.65], [-7.3, 4.7, 5.2], [-4.9, 4.9, 3.85], [-6.7, 6.6, 4.0], [-6.7, 7.0, 4.25], [-5.0, 7.0, 4.7], [-4.9, 4.9, 3.85], [-5.0, 4.9, 3.55], [-6.4, 5.2, 4.7]], WIDE = [-8.5, 8.5, 8.05];
export function apertureAt(D, P) {
  const f = (a, b, k) => ({ r: a[0] + (b[0] - a[0]) * k, l: a[1] + (b[1] - a[1]) * k, h: a[2] + (b[2] - a[2]) * k }); if (P < 0) return f(FRAMES[0], WIDE, 0);
  const { seg, t } = at(D, P), n = seg.item ? seg.item.i : seg.from ? seg.from.i : 0; if (seg.act === 2) return f(WIDE, WIDE, 0); if (seg.k === 'interval') return f(FRAMES[8], WIDE, ramp(t, 5, 19));
  if (seg.k === 'change') return f(FRAMES[n], FRAMES[n + 1], ramp(t, seg.dur * 0.3, seg.dur * 0.72)); return f(FRAMES[Math.min(8, n)], WIDE, 0);
}

// ---------------------------------------------------------------- THE LIGHT
// a smooth noise (value noise of t, 0…1), and a television's glow on a room: levels eased into each other under 2 a second, never a cut
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const noise = (t, seed = 0) => { const i = Math.floor(t), f = sm(t - i); return hash(i + seed * 57.3) * (1 - f) + hash(i + 1 + seed * 57.3) * f; };
const tvK = (t, seed = 0) => 0.74 + 0.2 * noise(t * 1.4, seed) + 0.06 * noise(t * 3.1, seed + 9);
const TV_COLS = ['#8fb4ff', '#a9c6ff', '#7f9dff', '#b8d2f2', '#94b0f0'];
const rgb = h => { const v = parseInt(h.slice(1), 16), f = c => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }; return [f(v >> 16), f((v >> 8) & 255), f(v & 255)]; };   // sRGB → linear
const tvCol = (t, seed = 0) => { const q = t * 0.35 + seed * 3, i = Math.floor(q), f = sm(q - i), a = rgb(TV_COLS[((i % 5) + 5) % 5]), b = rgb(TV_COLS[(((i + 1) % 5) + 5) % 5]); return a.map((v, k) => v + (b[k] - v) * f); };

// THE SOURCES: soft lights placed where the light would come from (the page's air pass lights whatever surface they reach; no
// shadows, so a source that belongs to one area is CLIPPED to that area's box: `in`). pos, aim + cone (half, degrees; none: every way),
// r the range, col, fall the falloff, k its own trim.
const BOX = { room: [[0.06, -0.1, 1.2], [8.4, 2.72, 5.35]], box: [[-8.4, -0.1, 1.6], [-0.06, 2.62, 5.4]], loft: [[-8.6, 2.72, 1.2], [8.6, 9.5, 6.2]], stage: [[-16, -0.2, -0.85], [16, 16, 15]], portal: [[-9.2, -0.1, 0.3], [9.2, 13.5, 0.62]], aisle: [[-13.5, -1.9, -7], [-5.5, 1.4, -1.5]] };
export const SRC = {
  // Act One, general
  frontL: { pos: [6.5, 7.2, -3.5], aim: [2.2, 1.1, 3.4], cone: 30, r: 20, col: '#ffe2bd', fall: 0.004 },
  frontR: { pos: [-6.5, 7.2, -3.5], aim: [-2.2, 1.1, 3.4], cone: 30, r: 20, col: '#ffe2bd', fall: 0.004 },
  frontC: { pos: [0, 8.0, -4.5], aim: [0, 1.1, 3.6], cone: 24, r: 22, col: '#ffe8cc', fall: 0.004 },
  backL: { pos: [6, 7.5, 9.5], aim: [1.5, 1.2, 3.5], cone: 34, r: 18, col: '#6f8cff', fall: 0.006 },
  backR: { pos: [-6, 7.5, 9.5], aim: [-1.5, 1.2, 3.5], cone: 34, r: 18, col: '#6f8cff', fall: 0.006 },
  changeL: { pos: [9.5, 6.5, 4], aim: [0, 0, 5], cone: 60, r: 22, col: '#2f4cff', fall: 0.006 },
  changeR: { pos: [-9.5, 6.5, 4], aim: [0, 0, 5], cone: 60, r: 22, col: '#2f4cff', fall: 0.006 },
  changeF: { pos: [0, 7.6, -4.5], aim: [0, 0.8, 4.4], cone: 34, r: 22, col: '#5c78ff', fall: 0.004 },
  // 1 the house
  kitchen: { pos: [1.0, 3.0, 2.3], aim: [1.0, 0, 2.2], cone: 66, r: 6.5, col: '#ffeccf', fall: 0.06 },
  houseTV: { pos: [-2.55, 1.05, 3.5], r: 5.5, col: '#8fb4ff', fall: 0.14 },
  porch: { pos: [-3.3, 2.5, 1.4], aim: [-4.0, 0, 1.9], cone: 64, r: 5.5, col: '#ffb865', fall: 0.1 },
  street1: { pos: [-9.5, 4.5, 0.0], aim: [0.5, 0.4, 3.0], cone: 20, r: 16, col: '#ffa65c', fall: 0.01 },
  // 2 the bus stop
  streetlamp: { pos: [-0.8, 5.7, 2.7], aim: [0.1, 0, 2.5], cone: 27, r: 9, col: '#ff9f45', fall: 0.02 },
  coldFill: { pos: [0, 8.5, 8.5], aim: [0, 0, 3.5], cone: 55, r: 20, col: '#4a6bd8', fall: 0.006 },
  // 3, 7 the garage
  sunset: { pos: [10.5, 2.5, 5.0], aim: [-0.8, 0.3, 3.0], cone: 15, r: 20, col: '#ffb347', fall: 0.004 },
  garageWarm: { pos: [0, 5.0, 1.0], aim: [0, 0.9, 4.2], cone: 60, r: 10, col: '#ffc27a', fall: 0.03 },
  xmas: { pos: [0, 2.5, 3.9], r: 5.5, col: '#ff9a5c', fall: 0.14 },
  candle: { pos: [-1.15, 1.35, 3.35], r: 3.2, col: '#ff9a3c', fall: 0.3 },
  sunWall: { pos: [0, 5.2, 1.6], aim: [0, 1.7, 5.1], cone: 34, r: 8, col: '#ffd27a', fall: 0.02 },
  bulb: { pos: [-0.95, 2.25, 2.5], r: 8, col: '#ffd9a0', fall: 0.1 },
  // 4 the bar
  neon: { pos: [1.6, 3.0, 3.1], r: 8, col: '#ff3b45', fall: 0.09 },
  barTop: { pos: [1.7, 3.9, 2.4], aim: [1.7, 0.9, 3.2], cone: 58, r: 7.5, col: '#ff9a5a', fall: 0.05 },
  jukebox: { pos: [-2.0, 1.1, 3.2], r: 4.4, col: '#ffa12e', fall: 0.2 },
  doorSpill: { pos: [-7.6, 2.2, 1.7], aim: [-3.6, 0.4, 2.2], cone: 13, r: 7, col: '#dce8ff', fall: 0.03 },
  doorFlood: { pos: [-8.4, 2.7, 1.6], aim: [-0.5, 0.3, 2.8], cone: 26, r: 17, col: '#e8f0ff', fall: 0.006 },
  // 5 the courtroom
  courtTop: { pos: [0, 8.2, 3.2], aim: [0, 0, 4.4], cone: 58, r: 19, col: '#e6f2dc', fall: 0.004 },
  courtFront: { pos: [0, 5.6, -5.5], aim: [0, 1.2, 4.0], cone: 34, r: 22, col: '#e9f0e0', fall: 0.003 },
  courtWin: { pos: [10.5, 7.0, 2.0], aim: [0, 1.0, 4.6], cone: 24, r: 20, col: '#ffc070', fall: 0.004 },
  // 6 April 29, 1992
  shopTVs: { pos: [-1.8, 1.5, 2.3], aim: [-1.8, 1.1, -1.5], cone: 76, r: 6.5, col: '#a8c6ff', fall: 0.06 },
  fireSky: { pos: [3, 4.6, 5.3], aim: [0.5, 0.8, 1.6], cone: 70, r: 14, col: '#ff6a1e', fall: 0.012 },
  fireFront: { pos: [9.5, 3.4, 0.4], aim: [0, 1.1, 2.6], cone: 32, r: 18, col: '#ff8a3a', fall: 0.006 },
  // 8 the apartment
  blind: { pos: [-2.0, 5.0, 8.4], aim: [0.2, 0.0, 2.2], cone: 25, r: 15, col: '#fff2d2', fall: 0.005 },
  heat: { pos: [0, 6.8, 0.2], aim: [0, 0.8, 4.2], cone: 52, r: 14, col: '#ffe9bf', fall: 0.01 },
  // 9 the pier
  pierLamp: { pos: [-1.6, 3.65, 3.7], aim: [-1.0, 0, 3.1], cone: 38, r: 7, col: '#cfe0ff', fall: 0.03 },
  water: { pos: [-2, 1.2, 9.5], aim: [0, 0.6, 3.5], cone: 62, r: 15, col: '#3f7dcf', fall: 0.014 },
  dawn: { pos: [0, 7.5, 10.5], aim: [0, 1.0, 3.5], cone: 62, r: 20, col: '#a9b8c8', fall: 0.006 },
  // Act Two, the room (lower left)
  lamp: { pos: [4.75, 1.55, 4.35], r: 5.2, col: '#ffbf7a', fall: 0.16, in: 'room' },
  lampPool: { pos: [4.75, 2.5, 3.9], aim: [4.0, 0, 3.6], cone: 66, r: 4.6, col: '#ffb56a', fall: 0.1, in: 'room' },
  tvRoom: { pos: [5.7, 0.95, 2.75], aim: [3.4, 0.95, 3.95], cone: 52, r: 5.2, col: '#9dbcff', fall: 0.1, in: 'room' },
  window: { pos: [5.75, 1.7, 5.05], aim: [5.2, 0.6, 2.2], cone: 50, r: 5.4, col: '#ff9f50', fall: 0.08, in: 'room' },
  roomFace: { pos: [4.2, 2.4, -3.0], aim: [3.5, 1.0, 3.6], cone: 22, r: 11, col: '#ffd9b0', fall: 0.004, in: 'room' },
  roomWall: { pos: [2.4, 2.3, -1.4], aim: [0.4, 1.3, 2.9], cone: 20, r: 8, col: '#cfe0ff', fall: 0.01, in: 'room' },
  boxOnRoom: { pos: [0.3, 1.9, 2.4], aim: [3.6, 1.0, 3.8], cone: 40, r: 6.2, col: '#ffd9a8', fall: 0.05, in: 'room' },
  // the box (lower right): from above only, three across, and a soft face light
  boxL: { pos: [-2.1, 2.55, 2.9], aim: [-2.1, 0, 3.5], cone: 62, r: 5, col: '#ffe6c4', fall: 0.05, in: 'box' },
  boxC: { pos: [-4.0, 2.55, 2.9], aim: [-4.0, 0, 3.5], cone: 62, r: 5, col: '#ffe6c4', fall: 0.05, in: 'box' },
  boxR: { pos: [-5.9, 2.55, 2.9], aim: [-5.9, 0, 3.5], cone: 62, r: 5, col: '#ffe6c4', fall: 0.05, in: 'box' },
  boxFace: { pos: [-4.0, 2.5, -2.6], aim: [-4.0, 1.0, 3.6], cone: 34, r: 11, col: '#ffe6c8', fall: 0.004, in: 'box' },
  boxCool: { pos: [-4.0, 2.4, 4.9], aim: [-4.0, 0.4, 2.8], cone: 66, r: 5.5, col: '#7fa2ff', fall: 0.05, in: 'box' },
  boxSpot: { pos: [-1.45, 2.55, 2.5], aim: [-1.45, 0.4, 3.4], cone: 24, r: 4.6, col: '#dfe8ff', fall: 0.03, in: 'box' },
  boxSide: { pos: [-7.6, 1.7, 2.6], aim: [-2.5, 0.7, 3.6], cone: 28, r: 9, col: '#ffffff', fall: 0.012, in: 'box' },
  boxTVs: { pos: [-3.9, 1.3, 4.2], aim: [-3.9, 1.1, 1.5], cone: 72, r: 4.4, col: '#a8c6ff', fall: 0.08, in: 'box' },
  // the loft
  loftTop: { pos: [0, 8.6, 1.6], aim: [0, 3.9, 3.8], cone: 48, r: 12, col: '#ffdcae', fall: 0.01, in: 'loft' },
  loftL: { pos: [7.4, 7.8, 0.4], aim: [5.4, 3.6, 4.6], cone: 34, r: 11, col: '#ffb468', fall: 0.012, in: 'loft' },
  loftR: { pos: [-7.4, 7.8, 0.4], aim: [-5.4, 3.6, 4.6], cone: 34, r: 11, col: '#ffb468', fall: 0.012, in: 'loft' },
  loftGtr: { pos: [2.6, 6.6, -2.2], aim: [2.4, 4.0, 3.05], cone: 11, r: 13, col: '#fff0d8', fall: 0.004, in: 'loft' },
  loftBass: { pos: [-2.8, 6.6, -2.2], aim: [-2.6, 4.0, 3.05], cone: 11, r: 13, col: '#ffe6c8', fall: 0.004, in: 'loft' },
  loftDrum: { pos: [0, 7.4, -1.6], aim: [0, 4.0, 4.6], k: 0.67, cone: 13, r: 13, col: '#ffe6c8', fall: 0.004, in: 'loft' },
  loftSun: { k: 0.67, pos: [0, 3.3, 3.9], aim: [0, 5.2, 5.3], cone: 60, r: 5.5, col: '#ffc24a', fall: 0.04, in: 'loft' },
  loftBack: { pos: [0, 8.2, 6.1], aim: [0, 3.4, 3.2], cone: 60, r: 11, col: '#ff9a4a', fall: 0.012, in: 'loft' },
};
// THE RIG (the Van Wezel's own hang, channels of assets/understudy-lighting.json): a group's channels, and where each is over the stage
const RIG = { foh: [1, 2, 3, 4, 5, 6, 7, 8], fohm: [11, 12, 13, 14, 15, 16], e1: [21, 22, 23, 24, 25, 26], e2: [31, 32, 33, 34, 35, 36, 37, 38], e3: [41, 42, 43, 44, 45, 46], e4: [51, 52, 53, 54, 55, 56, 57, 58] };
const RX = { foh: 2, fohm: 2.5, e1: 2.5, e2: 2, e3: 2.5, e4: 2 };   // metres between two of a group (channel 1 of a group is the audience's left: x + here)
const rx = (g, i) => ((RIG[g].length - 1) / 2 - i) * RX[g];
export const CHANNELS = Object.values(RIG).flat();
// rig entry: [level, colour, focus?]; focus: a point, or 'fan' (each its own x at a depth and height), over the scenery's frame
const FOCUS = { down: (g, i) => [rx(g, i) * 0.85, 0, g === 'e1' ? 2.6 : g === 'e3' ? 6.4 : 3.4], band: (g, i) => [cl(rx(g, i), -3, 3) * 0.95, 4.0, 3.4] };

// ---- THE LOOKS: over the act's base. amb the stage's soft ambient, key / rim the bodies', haze the air's, house 0…1, work the page's hemisphere
const DARK = { amb: ['#1c2a66', 0], ambH: ['#ffb070', 0], key: ['#ffe8cc', 0], rim: ['#6c88ff', 0], haze: ['#4a66ff', 0], hazeH: ['#3550ff', 0], fog: 0.12, house: 0, work: 0, bloom: 0.35, gloss: 0.08, exposure: 1, src: {}, rig: {}, prac: {} };
const L = (o, base = DARK) => Object.assign({}, base, o, { src: Object.assign({}, base.src, o.src), rig: Object.assign({}, base.rig, o.rig), prac: Object.assign({}, base.prac, o.prac) });
const A1B = L({ amb: ['#33406e', 0.1], key: ['#ffe8cc', 0.03], rim: ['#7d94e0', 0.1], fog: 0.16, work: 0.03, prac: { christmas: 0, 'garage phone': 1 } });
const A2B = L({ amb: ['#1b2348', 0.03], fog: 0.14, work: 0.0, gloss: 0.05 });
// the loft at its glow between numbers (it never goes out once the curtain has lifted)
const GLOW = { loftTop: 0.1, loftSun: 0.22, loftBack: 0.12 };
const loft = (k, o = {}) => ({ loftL: 0.4 * k, loftR: 0.4 * k, loftTop: 0.7 * k, loftGtr: 0.6 * k, loftBass: 0.52 * k, loftDrum: 0.52 * k, loftSun: 0.62 * k, loftBack: 0.6 * k, ...o });
const bandRig = (k, col = '#ffb060', back = '#ff7a2c') => ({ e2: [0.05 * k, back, 'band'], e1: [0.07 * k, col, 'band'] });
const ROOM = { lamp: 0.6, lampPool: 0.45, tvRoom: 0.75, roomFace: 0.12 }, box = (k, col) => ({ boxL: 1.0 * k, boxC: 1.1 * k, boxR: 1.0 * k, boxFace: 0.4 * k });
export const LOOKS = {
  dark: DARK,
  house: L({ house: 1, work: 0.1, amb: ['#ffdcb0', 0.05] }),
  change: L({ amb: ['#4a66e8', 0.2], key: ['#8fa4ff', 0.07], src: { changeL: 0.62, changeR: 0.62, changeF: 0.3 }, work: 0.03, rim: ['#7d94ff', 0.3] }),   // (blue, and enough of it to see the crew at work)
  interval: L({ house: 0.92, amb: ['#ffe8cc', 0.16], work: 0.42 }),
  after: L({ house: 1, work: 0.2, amb: ['#ffdcb0', 0.12] }),
  // (the house's front of house units stay out of Act One: they would light the show portal's header, not the rooms behind it)
  // ACT ONE
  s1: L({ src: { kitchen: 1.05, houseTV: 0.62, street1: 0.3, frontC: 0.202, frontL: 0.06, backL: 0.06 }, prac: { '*': 0.8, tv: 1, kitchen: 1, porch: 0.5, overhead: 1 } }, A1B),
  s1night: L({ amb: ['#24356e', 0.09], key: ['#a8bcff', 0.03], src: { houseTV: 0.75, porch: 0.62, street1: 0.26, frontC: 0.064, backL: 0.09 }, prac: { '*': 0, tv: 1, porch: 1, overhead: 0, kitchen: 0 } }, A1B),
  s1out: L({ amb: ['#24356e', 0.03], src: { houseTV: 0.6 }, prac: { '*': 0, tv: 1 } }, A1B),
  s2: L({ amb: ['#22366e', 0.075], src: { streetlamp: 1.9, coldFill: 0.2, frontC: 0.25, frontL: 0.06 }, fog: 0.26, prac: { '*': 0.7, streetlamp: 1, lamp: 1 } }, A1B),
  s2end: L({ amb: ['#22366e', 0.03], src: { streetlamp: 0.9, coldFill: 0.06 }, fog: 0.26, prac: { '*': 0.3, streetlamp: 1, lamp: 1 } }, A1B),
  s3: L({ amb: ['#8a6a48', 0.13], key: ['#ffd9a8', 0.05], src: { sunset: 1.0, garageWarm: 0.55, xmas: 0.32, candle: 0.5, sunWall: 0.42, frontC: 0.298, frontL: 0.12, frontR: 0.12, backL: 0.05 }, prac: { christmas: 1, '*': 0.9 } }, A1B),
  s3late: L({ amb: ['#7a4e34', 0.1], key: ['#ffc890', 0.045], src: { sunset: 0.85, garageWarm: 0.4, xmas: 0.46, candle: 0.62, sunWall: 0.36, frontC: 0.238, frontL: 0.09, frontR: 0.09, backR: 0.08 }, prac: { christmas: 1, '*': 1 } }, A1B),
  s3out: L({ amb: ['#4a3324', 0.05], src: { xmas: 0.5, candle: 0.7, sunWall: 0.1 }, prac: { christmas: 1, '*': 1 } }, A1B),
  s4: L({ amb: ['#6a2c1e', 0.1], key: ['#ffb48a', 0.045], rim: ['#ff4a50', 0.13], src: { neon: 0.62, barTop: 0.85, jukebox: 0.6, doorSpill: 0.42, frontC: 0.334, frontR: 0.12, frontL: 0.05 }, rig: { e2: [0.05, '#c8301c'] }, fog: 0.34, prac: { '*': 0.9, neon: 0.9 } }, A1B),
  s4door: L({ amb: ['#46302c', 0.08], key: ['#d8e6ff', 0.05], rim: ['#ff4a50', 0.08], src: { neon: 0.4, barTop: 0.4, jukebox: 0.4, doorFlood: 2.6, doorSpill: 0.6, frontC: 0.13 }, fog: 0.36, prac: { '*': 0.7, neon: 0.8 } }, A1B),
  s4shut: L({ amb: ['#3c1c18', 0.06], rim: ['#ff4a50', 0.06], src: { neon: 0.5, barTop: 0.32, jukebox: 0.35 }, fog: 0.34, prac: { '*': 0.6, neon: 0.8 } }, A1B),
  s5: L({ amb: ['#b9c8ac', 0.2], key: ['#e8f2dc', 0.055], rim: ['#dfe8d4', 0.05], src: { courtTop: 0.62, courtFront: 0.36 }, rig: { e2: [0.1, '#e4efd6'] }, house: 0.2, fog: 0.05, bloom: 0.2, gloss: 0.12, prac: { '*': 0.9 } }, A1B),
  s5late: L({ amb: ['#c0ad84', 0.18], key: ['#fbe6c0', 0.055], src: { courtTop: 0.44, courtFront: 0.3, courtWin: 0.62 }, rig: { e2: [0.08, '#eee0b8'] }, house: 0.2, fog: 0.08, bloom: 0.2, gloss: 0.12, prac: { '*': 0.9 } }, A1B),
  s5alone: L({ amb: ['#a8b89c', 0.13], src: { courtTop: 0.42, courtFront: 0.2, courtWin: 0.2 }, rig: { e2: [0.05, '#e4efd6'] }, house: 0.1, fog: 0.05, bloom: 0.2, gloss: 0.12, prac: { '*': 0.7 } }, A1B),
  s6: L({ amb: ['#26345e', 0.075], key: ['#c8d8ff', 0.03], rim: ['#ff8a4a', 0.05], src: { shopTVs: 0.85, coldFill: 0.12, fireSky: 0.06, frontC: 0.13, frontR: 0.05 }, fog: 0.26, prac: { '*': 0.9, sky: 0.45 } }, A1B),
  s6fire: L({ amb: ['#6a3418', 0.1], key: ['#ffb07a', 0.035], rim: ['#ff6a24', 0.2], src: { shopTVs: 0.72, fireSky: 0.72, fireFront: 0.6, frontC: 0.214, frontR: 0.06 }, rig: { e4: [0.16, '#ff5a14'], e3: [0.1, '#ff7a2a', 'down'] }, fog: 0.4, prac: { '*': 0.95, sky: 1 } }, A1B),
  s6out: L({ amb: ['#2c1a14', 0.02], src: { shopTVs: 0.6 }, prac: { '*': 0, tv: 1, tvs: 1, shop: 1 } }, A1B),
  s7: L({ amb: ['#403a4c', 0.085], key: ['#ffdcae', 0.035], rim: ['#6c80c8', 0.1], src: { bulb: 0.95, frontC: 0.166, frontL: 0.06, backR: 0.12, sunWall: 0.1 }, prac: { '*': 0, bulb: 1, bare: 1 } }, A1B),
  s7out: L({ amb: ['#2a2838', 0.03], src: { bulb: 0.7 }, prac: { '*': 0, bulb: 0.8, bare: 0.8 } }, A1B),
  s8: L({ amb: ['#c9b48c', 0.17], key: ['#fff0d0', 0.05], rim: ['#fff0cc', 0.14], src: { blind: 1.35, heat: 0.4, frontC: 0.226, frontL: 0.08 }, rig: { e3: [0.12, '#fff0d0', 'down'] }, fog: 0.22, prac: { '*': 0.8 } }, A1B),
  s8gold: L({ amb: ['#a8783c', 0.14], key: ['#ffd898', 0.045], rim: ['#ffc060', 0.16], src: { blind: 1.15, heat: 0.24, frontC: 0.178, frontL: 0.06 }, tint: { blind: '#ffc462' }, rig: { e3: [0.12, '#ffb848', 'down'] }, fog: 0.26, prac: { '*': 0.8 } }, A1B),
  s9: L({ amb: ['#1c3468', 0.1], key: ['#c4d6ff', 0.035], rim: ['#4f86e0', 0.14], src: { pierLamp: 1.7, water: 0.6, frontC: 0.238, backL: 0.16, backR: 0.16 }, rig: { e4: [0.12, '#1c46b8'] }, fog: 0.28, prac: { '*': 0.8, harbour: 0.6, pier: 1 } }, A1B),
  s9grey: L({ amb: ['#5d6c80', 0.14], key: ['#d0dae6', 0.03], rim: ['#a8bccc', 0.12], src: { pierLamp: 0.85, water: 0.3, dawn: 0.42, frontC: 0.13 }, rig: { e4: [0.12, '#7088a4'] }, fog: 0.24, prac: { '*': 0.7, harbour: 0.8, pier: 1 } }, A1B),
  s9dawn: L({ amb: ['#7f8b98', 0.18], key: ['#dce4ea', 0.03], rim: ['#c0ccd6', 0.12], src: { water: 0.2, dawn: 0.72, frontC: 0.142 }, rig: { e4: [0.14, '#8ea0b2'] }, fog: 0.22, prac: { '*': 0.4, harbour: 1, pier: 0 } }, A1B),
  // ACT TWO: the room, the loft, the box — three areas, each lit alone
  room0: L({ src: {}, prac: {} }, A2B),
  roomLamp: L({ src: { lamp: 0.75, lampPool: 0.55, roomFace: 0.1 }, prac: { lamp: 1, answering: 0.15 } }, A2B),
  room: L({ src: ROOM, prac: { lamp: 1, tv: 1 } }, A2B),
  roomGlow: L({ src: { ...ROOM, ...GLOW }, prac: { lamp: 1, tv: 0.8, amp: 0.7, sun: 0.3 } }, A2B),
  roomWin: L({ src: { ...ROOM, tvRoom: 0.35, window: 0.9, ...GLOW }, prac: { lamp: 1, tv: 0.8, window: 1, amp: 0.7, sun: 0.3 } }, A2B),
  loftUp: L({ src: { ...ROOM, ...loft(1) }, rig: bandRig(1), prac: { lamp: 1, tv: 1, amp: 1, sun: 1 }, fog: 0.24 }, A2B),
  n1porch: L({ src: { ...ROOM, ...loft(1), ...box(0.9), boxOnRoom: 0.2 }, tint: { boxL: '#ffc070', boxC: '#ffc070', boxR: '#ffb060' }, rig: bandRig(1), prac: { lamp: 1, tv: 1, amp: 1, sun: 1, porch: 1, box: 1 }, fog: 0.24 }, A2B),
  n1bus: L({ src: { ...ROOM, ...loft(1), ...box(0.75), boxCool: 0.35, boxOnRoom: 0.16 }, tint: { boxL: '#ff9f4a', boxC: '#ff9f4a', boxR: '#d88a4a' }, rig: bandRig(1), prac: { lamp: 1, tv: 1, amp: 1, sun: 1, streetlamp: 1, box: 1 }, fog: 0.24 }, A2B),
  n2: L({ src: { ...ROOM, ...loft(1.05), ...box(1.05), boxOnRoom: 0.24 }, tint: { boxL: '#ffcf8c', boxC: '#ffcf8c', boxR: '#ffbf78' }, rig: bandRig(1.1, '#ffc060', '#ff9a30'), prac: { lamp: 1, tv: 0.8, amp: 1, sun: 1, xmas: 1, christmas: 1, candle: 1, box: 1 }, fog: 0.24 }, A2B),
  n3bar: L({ src: { ...ROOM, roomFace: 0.2, ...loft(0.95), ...box(0.7), boxOnRoom: 0.12 }, tint: { boxL: '#ff8a5a', boxC: '#ff6a4a', boxR: '#ff5a44', boxFace: '#ffc8a8', loftL: '#e0342a', loftR: '#e0342a', loftBack: '#e0342a' }, rig: bandRig(0.95, '#ff9a70', '#d02c22'), prac: { lamp: 1, tv: 1, amp: 1, sun: 0.7, neon: 0.9, box: 1 }, fog: 0.28 }, A2B),
  n3shut: L({ src: { ...ROOM, roomFace: 0.24, tvRoom: 0.2, ...loft(1) }, tint: { loftL: '#e0342a', loftR: '#e0342a', loftBack: '#e0342a' }, rig: bandRig(1.1, '#ff9a70', '#d02c22'), prac: { lamp: 1, tv: 0.3, amp: 1, sun: 0.7 }, fog: 0.28 }, A2B),
  n3court: L({ src: { ...ROOM, roomFace: 0.22, tvRoom: 0.3, ...loft(0.85), ...box(1.0), boxFace: 0.34, boxOnRoom: 0.16 }, tint: { boxL: '#e2f0d4', boxC: '#e2f0d4', boxR: '#e2f0d4', boxFace: '#e8f0dc', boxOnRoom: '#dfecd0' }, rig: bandRig(0.85, '#ffc8a0', '#a84030'), prac: { lamp: 1, tv: 0.4, amp: 1, sun: 0.7, box: 1 }, fog: 0.22 }, A2B),
  n4: L({ src: { ...ROOM, tvRoom: 0.35, window: 1.0, ...loft(1.1), boxTVs: 0.75, ...box(0.4), boxCool: 0.12, boxOnRoom: 0.24 }, tint: { loftTop: '#ff9a4a', loftL: '#ff4a10', loftR: '#ff4a10', loftBack: '#ff4a10', loftSun: '#ff8a2a', loftDrum: '#ffb880', loftBass: '#ffb880', loftGtr: '#ffc89a', boxL: '#ff8a44', boxC: '#ff8a44', boxR: '#ff7a34', boxOnRoom: '#ff7a30' }, rig: bandRig(1.2, '#ff7a30', '#ff3a08'), prac: { lamp: 1, tv: 0.4, tvs: 1, amp: 1, sun: 1, window: 1, box: 1, sky: 1 }, fog: 0.34 }, A2B),
  n5: L({ src: { ...ROOM, ...loft(0.95), ...box(0.72), boxCool: 0.22, boxOnRoom: 0.18 }, tint: { boxL: '#ffd8a0', boxC: '#ffe0b0', boxR: '#e8c890', loftL: '#8a4ae0', loftR: '#8a4ae0', loftBack: '#8a4ae0', loftTop: '#ffd0a0' }, rig: bandRig(0.95, '#ffc890', '#7a3cd8'), prac: { lamp: 1, tv: 0.6, amp: 1, sun: 0.9, bulb: 1, bare: 1, box: 1 }, fog: 0.26 }, A2B),
  n6: L({ src: { ...ROOM, roomFace: 0.18, ...loft(1.0), ...box(1.1), boxOnRoom: 0.26 }, tint: { loftTop: '#fff0d4', loftL: '#ffe2b0', loftR: '#ffe2b0', loftBack: '#ffe2b0', loftGtr: '#fff4e0', boxL: '#fff2d4', boxC: '#fff2d4', boxR: '#fff0cc', boxFace: '#fff0d8', boxOnRoom: '#fff0cc' }, rig: bandRig(1.0, '#fff0d8', '#ffdca0'), prac: { lamp: 1, tv: 0.6, amp: 1, sun: 1, box: 1, blind: 1 }, fog: 0.38 }, A2B),
  n6gold: L({ src: { ...ROOM, roomFace: 0.18, ...loft(1.0), ...box(1.0), boxOnRoom: 0.26 }, tint: { loftTop: '#ffe6b8', loftBack: '#ffc060', boxL: '#ffc664', boxC: '#ffc664', boxR: '#ffba58', boxFace: '#ffdca0', boxOnRoom: '#ffc870' }, rig: bandRig(1.0, '#ffe0a8', '#ffb040'), prac: { lamp: 1, tv: 0.6, amp: 1, sun: 1, box: 1, blind: 1 }, fog: 0.36 }, A2B),
  n7: L({ src: { ...ROOM, roomWall: 0.3, ...loft(0.95), ...box(0.7), boxCool: 0.55, boxOnRoom: 0.12 }, tint: { loftTop: '#7fd8d0', loftL: '#1c7fa8', loftR: '#1c7fa8', loftBack: '#1c7fa8', loftSun: '#e8d890', loftGtr: '#c8f0ea', loftBass: '#b0e4e0', loftDrum: '#b0e4e0', boxL: '#9cc0ff', boxC: '#b4ceff', boxR: '#9cc0ff', boxFace: '#cfe0ff', boxOnRoom: '#9cc0ff' }, rig: bandRig(1.0, '#3cc0b8', '#1470b0'), prac: { lamp: 1, tv: 0.35, amp: 1, sun: 0.7, pier: 1, streetlamp: 1, box: 1 }, fog: 0.34 }, A2B),
  n8alone: L({ src: { lamp: 0.7, lampPool: 0.5, tvRoom: 0.2, roomWall: 0.34, loftGtr: 0.62, loftSun: 0.12, boxSpot: 0.95 }, tint: { loftGtr: '#ffe8c8' }, prac: { lamp: 1, tv: 0.3, amp: 0.6, sun: 0.2 }, fog: 0.2 }, A2B),
  n8empty: L({ src: { lamp: 0.72, lampPool: 0.52, tvRoom: 0.2, roomFace: 0.14, loftGtr: 0.5, loftSun: 0.12, ...box(1.05), boxFace: 0.12 }, tint: { boxL: '#eef2ff', boxC: '#eef2ff', boxR: '#eef2ff' }, prac: { lamp: 1, tv: 0.3, amp: 0.6, sun: 0.2, box: 1 }, fog: 0.2 }, A2B),
  n8off: L({ src: { lamp: 0.78, lampPool: 0.56, roomFace: 0.14, loftGtr: 0.4, loftSun: 0.14, ...box(1.0), boxFace: 0.12 }, tint: { boxL: '#eef2ff', boxC: '#eef2ff', boxR: '#eef2ff' }, prac: { lamp: 1, tv: 0, amp: 0.6, sun: 0.2, box: 1 }, fog: 0.2 }, A2B),
  empty: L({ src: { lamp: 0.78, lampPool: 0.56, roomFace: 0.16, ...GLOW, ...box(0.8), boxFace: 0.16, boxOnRoom: 0.14 }, tint: { boxL: '#ffdcae', boxC: '#ffdcae', boxR: '#ffdcae' }, prac: { lamp: 1, amp: 0.7, sun: 0.3, box: 1 } }, A2B),
  fin: L({ src: { lamp: 0.75, lampPool: 0.55, roomFace: 0.2, ...loft(1.15), ...box(1.9), boxFace: 0.6, boxOnRoom: 0.24 }, tint: { boxL: '#ffc874', boxC: '#ffce80', boxR: '#ffbe68', boxFace: '#ffdcae', boxOnRoom: '#ffc874' }, rig: bandRig(1.2, '#ffc870', '#ff9a34'), prac: { lamp: 1, amp: 1, sun: 1, box: 1 }, fog: 0.26 }, A2B),
  finPlay: L({ src: { lamp: 0.62, lampPool: 0.45, ...loft(1.2), ...box(1.8), boxFace: 0.75 }, tint: { boxL: '#ffc06a', boxC: '#ffd08a', boxR: '#ffb660', boxFace: '#ffdeb4' }, rig: bandRig(1.3, '#ffc870', '#ff9a34'), prac: { lamp: 1, amp: 1, sun: 1, box: 1 }, fog: 0.28 }, A2B),
  call: L({ amb: ['#ffdcb0', 0.12], src: { lamp: 0.6, lampPool: 0.6, roomFace: 0.55, ...loft(1.15), ...box(1.1), boxFace: 0.6, frontC: 0.2 }, rig: { ...bandRig(1.2, '#ffd8a0', '#ffb060'), foh: [0.3, '#ffe6c4'] }, prac: { '*': 0.8, tv: 0, lamp: 1, amp: 1, sun: 1, box: 1 }, house: 0.12, fog: 0.2 }, A2B),
};
// ---- THE CUES: [seconds into the item, look, fade]. Act One's times from the spoken index and the script's timed silences;
// Act Two's from the script's beat tables. All unverified by ear.
export const CUES = {
  'ww-spoken-act1-scene1': [[0, 's1', 4], [257, 's1night', 6], [344.6, 's1out', 1.2], [346, 'dark', 1.2]],
  'ww-spoken-act1-scene2': [[0, 's2', 4], [281, 's2end', 3], [286.8, 'dark', 2.4]],
  'ww-spoken-act1-scene3': [[0, 's3', 4], [120, 's3late', 150], [374, 's3out', 7], [383, 'dark', 3]],
  'ww-spoken-act1-scene4': [[0, 's4', 4], [317.3, 's4door', 0.6], [321, 's4shut', 0.35], [325, 'dark', 0.5]],
  'ww-spoken-act1-scene5': [[0, 's5', 3], [298.5, 's5late', 5], [365.5, 's5alone', 5], [374.5, 'dark', 2.2]],
  'ww-spoken-act1-scene6': [[0, 's6', 1.2], [60, 's6fire', 95], [301.6, 's6out', 1.4], [303.6, 'dark', 0.6]],
  'ww-spoken-act1-scene7': [[0, 's7', 4], [310.5, 's7out', 2], [313.5, 'dark', 2]],
  'ww-spoken-act1-scene8': [[0, 's8', 3], [240, 's8gold', 75], [334.5, 'dark', 4]],
  'ww-spoken-act1-scene9': [[0, 's9', 5], [337, 's9grey', 30], [379, 's9dawn', 0.9], [388.8, 'dark', 1.8]],
  'ww-spoken-act2-scene1': [[0, 'room0', 0.1], [6, 'roomLamp', 0.8], [17.4, 'room', 0.9]],
  'ww-01': [[0, 'room', 1], [26, 'loftUp', 4], [41, 'n1porch', 6], [71, 'n1bus', 5], [142, 'loftUp', 6], [148, 'roomGlow', 6]],
  'ww-spoken-act2-reset1': [[0, 'roomGlow', 1]],
  'ww-02': [[0, 'loftUp', 2], [9, 'n2', 6], [161, 'roomGlow', 9]],
  'ww-spoken-act2-reset2': [[0, 'roomWin', 5]],
  'ww-03': [[0, 'loftUp', 1.5], [2, 'n3bar', 5], [92.2, 'n3shut', 0.5], [110, 'n3court', 6], [177, 'roomGlow', 3]],
  'ww-spoken-act2-reset3': [[0, 'roomWin', 4]],
  'ww-04': [[0, 'n4', 5], [224, 'roomWin', 9]],
  'ww-spoken-act2-scene2': [[0, 'roomWin', 1], [40, 'roomGlow', 6]],
  'ww-05': [[0, 'loftUp', 1.5], [2, 'n5', 5], [174, 'roomGlow', 9]],
  'ww-spoken-act2-reset4': [[0, 'roomGlow', 1]],
  'ww-06': [[0, 'loftUp', 1.5], [2, 'n6', 6], [150, 'n6gold', 80], [243, 'roomGlow', 8]],
  'ww-spoken-act2-reset5': [[0, 'roomGlow', 1]],
  'ww-07': [[0, 'loftUp', 1.5], [2, 'n7', 6]],
  'ww-08': [[0, 'n8alone', 6], [27, 'dark8', 6], [36, 'n8empty', 6], [54, 'n8off', 0.8]],
  'ww-spoken-act2-scene3': [[0, 'empty', 6]],
  'ww-09': [[0, 'fin', 6], [112, 'finPlay', 10], [168, 'finOut', 12.5], [181, 'dark', 0.9]],
};
LOOKS.dark8 = L({ src: { lamp: 0.72, lampPool: 0.52, tvRoom: 0.2, roomFace: 0.12, loftGtr: 0.55, loftSun: 0.12 }, prac: { lamp: 1, tv: 0.3, amp: 0.6, sun: 0.2 }, fog: 0.2 }, A2B);
LOOKS.finOut = L({ src: { lamp: 0.3, lampPool: 0.2, ...loft(0.55), boxC: 0.12, boxFace: 0.08 }, tint: { boxC: '#ffd08a', boxFace: '#ffdeb4' }, prac: { lamp: 0.6, amp: 0.7, sun: 0.7 }, fog: 0.24 }, A2B);

// a look as numbers (every colour linear × its level), so two of them blend
const FLAT = new Map();
function flat(name) {
  let f = FLAT.get(name); if (f) return f;
  const o = LOOKS[name] || LOOKS.dark, ck = v => rgb(v[0]).map(c => c * v[1]);
  f = { name, amb: ck(o.amb), ambH: ck(o.ambH), key: ck(o.key), rim: ck(o.rim), haze: ck(o.haze), hazeH: ck(o.hazeH), fog: o.fog, house: o.house, work: o.work, bloom: o.bloom, gloss: o.gloss, exposure: o.exposure, src: {}, rig: {}, prac: o.prac, frame: name === 'dark' ? 0 : name === 'change' ? 0.55 : /out$|end$/.test(name) ? 0.45 : /^interval/.test(name) ? 0.5 : 1 };
  for (const [k, v] of Object.entries(o.src)) f.src[k] = rgb((o.tint && o.tint[k]) || SRC[k].col).map(c => c * v * (SRC[k].k ?? 1));
  for (const [g, [lv, col, foc]] of Object.entries(o.rig)) RIG[g].forEach((ch, i) => { f.rig[ch] = { l: lv, c: rgb(col), f: foc ? (typeof foc === 'string' ? FOCUS[foc](g, i) : foc) : null }; });
  FLAT.set(name, f); return f;
}
const mix3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k], mx = (a, b, k) => a + (b - a) * k;
const pracOf = (p, n) => { if (p[n] !== undefined) return p[n]; for (const k in p) if (k !== '*' && n.toLowerCase().includes(k)) return p[k]; return p['*'] ?? 0; };
function blend(a, b, k) {
  if (k >= 1) return { ...b, src: { ...b.src }, rig: { ...b.rig }, pa: b.prac, pb: b.prac, pk: 1 };
  const o = { name: k < 0.5 ? a.name : b.name, src: {}, rig: {}, pa: a.pa || a.prac, pb: b.prac, pk: k, pOf: a.pOf || null };
  for (const x of ['amb', 'ambH', 'key', 'rim', 'haze', 'hazeH']) o[x] = mix3(a[x], b[x], k);
  for (const x of ['fog', 'house', 'work', 'bloom', 'gloss', 'exposure', 'frame']) o[x] = mx(a[x], b[x], k);
  for (const s of new Set([...Object.keys(a.src), ...Object.keys(b.src)])) o.src[s] = mix3(a.src[s] || [0, 0, 0], b.src[s] || [0, 0, 0], k);
  for (const c of new Set([...Object.keys(a.rig), ...Object.keys(b.rig)])) { const p = a.rig[c], q = b.rig[c]; o.rig[c] = { l: mx(p ? p.l : 0, q ? q.l : 0, k), c: p && q && p.l > 0.003 ? mix3(p.c, q.c, k) : (q || p).c, f: q && q.f ? q.f : p ? p.f : null }; }
  return o;
}
// the look the item starts from: the last cue of what came before it in the evening (a change's blue, the interval's work light, the last item)
function cuesOf(D, seg) {
  switch (seg.k) {
    case 'open': return [[-9, 'house', 0], [0.2, 'dark', 4.6]];
    case 'open2': return [[-9, 'interval', 0], [0.2, 'dark', 4.6]];
    case 'item': return CUES[seg.item.id] || [[0, seg.act === 1 ? 's1' : 'roomGlow', 3]];
    case 'change': return [[0, 'change', 2.5], [seg.dur - 3, 'dark', 2.6]];
    case 'close': return [[7, 'interval', 1]];
    case 'interval': return [[0, 'interval', 3]];
    case 'call': return [[0.5, 'call', 1.2], [seg.dur - 5, 'after', 4.5]];
    default: return [[0, 'after', 1]];
  }
}
function endLook(D, i) { for (; i >= 0; i--) { const c = cuesOf(D, D.segs[i]); if (c.length) return c[c.length - 1][1]; } return 'house'; }
// THE LIGHT AT P (pure)
export function lightAt(D, P) {
  const { seg, t, top } = at(D, P); if (top) { const h = blend(flat('house'), flat('house'), 1); return finish(h, null, 0, D, P); }
  const cs = cuesOf(D, seg); let prev = flat(endLook(D, seg.i - 1)), cur = null;
  for (const [a, name, fade] of cs) { if (a > t) break; cur = blend(cur || prev, flat(name), fade > 0 ? sm((t - a) / fade) : 1); if (cur.pk >= 1) prev = cur; }
  if (!cur) cur = blend(prev, prev, 1);
  return finish(cur, seg, t, D, P);
}
const FRAMECOL = ['#ffe0be', '#a8bcff', '#ffd8a8', '#ffb898', '#eef2e0', '#ffb888', '#e4d4be', '#ffeccc', '#a8c8f0'];
// each scene's live terms, every one a smooth function of its time
const mul = (o, k, f) => { if (o.src[k]) o.src[k] = o.src[k].map(v => v * f); }, tintTV = (o, k, f, t, seed) => { if (!o.src[k]) return; const m = Math.max(...o.src[k]), c = tvCol(t, seed), n = Math.max(...c); o.src[k] = c.map(v => v / n * m * f); };
function finish(o, seg, t, D, P) {
  o.extra = []; o.pm = {}; o.fire = 0; o.dawn = 0;            // (the April sky from evening to fire, the harbour from night to dawn)
  // THE FRAME's own light, on nothing but the portal: low, from above each side and along the header, in the scene's colour
  { const A = seg && seg.act === 2 ? null : apertureAt(D, P); if (A) { const k = 0.34 * o.frame, c = rgb(FRAMECOL[seg ? (seg.item || seg.from || { i: 0 }).i : 0] || '#ffc48a').map(v => v * k), e = (pos, aim, cone, r, m) => { if (k > 0.01) o.extra.push({ pos, aim, cone, r, c: c.map(v => v * m), fall: 0.02, in: 'portal', id: 'portal' }); }; if (A.l < 8.3) { e([A.l + 0.7, 6.9, -1.5], [A.l + 0.35, 1.6, 0.5], 34, 9, 1); e([A.r - 0.7, 6.9, -1.5], [A.r - 0.35, 1.6, 0.5], 34, 9, 1); e([-3.2, A.h + 2.2, -1.6], [-2.6, A.h - 0.2, 0.55], 60, 7, 0.55); e([3.2, A.h + 2.2, -1.6], [2.6, A.h - 0.2, 0.55], 60, 7, 0.55); } } }
  if (!seg) return o;
  const id = seg.item ? seg.item.id : seg.k === 'close' ? seg.from.id : '', X = (pos, aim, cone, r, col, k, fall = 0.004, inn) => { if (k > 0.004) o.extra.push({ pos, aim, cone, r, c: rgb(col).map(v => v * k), fall, in: inn }); };
  if (seg.act === 2 && seg.k === 'item') {
    const f = tvK(P, 1); tintTV(o, 'tvRoom', f, P, 2); o.pm.tv = f;
    if (o.src.boxTVs) { const g = tvK(P, 5); tintTV(o, 'boxTVs', g, P, 6); o.pm.tvs = g; }
  }
  const sweep = (a, len, k, dir = -1) => {                    // a car's headlights across the stage, right to left as the audience sees it, eased up and away
    const u = (t - a) / len; if (u <= 0 || u >= 1) return; const x = dir * (-11 + 22 * u);
    X([x * 0.9, 1.5, -5.5], [x * 1.05, 1.0, 4.2], 17, 17, '#fff0d2', k * Math.pow(Math.sin(Math.PI * u), 1.5));
  };
  switch (id) {
    case 'ww-spoken-act1-scene1': { const f = tvK(t, 0); tintTV(o, 'houseTV', f, t, 0); o.pm.tv = f; } break;
    case 'ww-spoken-act1-scene2': {
      for (const a of [2.5, 10.5, 60]) sweep(a, 6.5, 0.62);
      sweep(97, 10, 0.5); sweep(139, 6.5, 0.55);
      const b = 262, g = ramp(t, b, b + 8), go = ramp(t, b + 12.5, b + 19.5), x = -11 + go * 23;   // the bus: a white light growing off right, then its long wash across
      X([-x, 2.4, -1.0], [mx(-0.5, -x * 0.6, go), 0.9, 3.6], 34, 24, '#eef4ff', 1.05 * g * (1 - ramp(t, b + 16, b + 20)));
    } break;
    case 'ww-spoken-act1-scene3': { const c = 0.86 + 0.14 * noise(t * 2.2, 3); mul(o, 'candle', c); o.pm.candle = c; if (o.src.sunset) { const k = ramp(t, 60, 320); o.src.sunset = mix3(o.src.sunset, [o.src.sunset[0], o.src.sunset[1] * 0.55, o.src.sunset[2] * 0.25], k); } } break;
    case 'ww-spoken-act1-scene4': { const f = 0.86 + 0.14 * noise(t * 1.1, 4); mul(o, 'neon', f); o.pm.neon = f; const g = win(t, 225, 227, 231, 233); X([-4.4, 1.6, 4.0], [-4.4, 0.5, 4.5], 50, 3, '#b8c8ff', 0.3 * g, 0.1); o.pm['garage phone'] = g; } break;   // (the phone ringing in the masked garage: a faint light)
    case 'ww-spoken-act1-scene5': X([-5.2, 5.2, -7.5], [-8.9, -0.1, -3.4], 15, 13, '#eef2e0', 0.6 * win(t, 299, 303, 332, 336), 0.01, 'aisle'); break;   // (the foreperson, standing in the house with the verdict)
    case 'ww-spoken-act1-scene6': {
      o.fire = ramp(t, 55, 165); if (t > 243.6) o.pm['that dies'] = 0;
      const g = tvK(t, 7); tintTV(o, 'shopTVs', g, t, 8); o.pm.shop = g;
      const fl = 0.84 + 0.16 * noise(t * 1.6, 11); mul(o, 'fireSky', fl); mul(o, 'fireFront', 0.86 + 0.14 * noise(t * 1.3, 12)); o.pm.sky = 0.92 + 0.08 * noise(t * 1.2, 13);
      const p = win(t, 291, 294.5, 301, 303.4);                  // the police cars' red and blue: two slow eased washes, never a flash
      if (p > 0) { const a = t * 1.5; X([11, 2.4, -1], [0, 1.2, 4], 36, 22, '#ff2a2a', 0.42 * p * Math.pow(0.5 + 0.5 * Math.sin(a), 2)); X([11, 2.4, 0.5], [0, 1.2, 4], 36, 22, '#2a4cff', 0.55 * p * Math.pow(0.5 + 0.5 * Math.sin(a + Math.PI), 2)); }
    } break;
    case 'ww-spoken-act1-scene7': {
      const s = 0.95 + 0.05 * Math.sin(t * 1.9); mul(o, 'bulb', s); o.pm.bulb = s;
      const h = win(t, 224.5, 227.5, 297, 303), out = ramp(t, 297, 303);   // headlights through the roll-up door: white bars over the floor, sliding off as the car goes
      if (h > 0) for (let i = 0; i < 5; i++) { const x = -4.4 + i * 2.2 + out * 9; X([x * 0.8, 1.7, -5], [x, 0.0, 4.0], 3.4, 17, '#f2f6ff', 0.95 * h); }
    } break;
    case 'ww-spoken-act1-scene9': case 'ww-07': { o.dawn = 0.4 * ramp(t, 337, 370) + 0.6 * ramp(t, 370, 388); const w = 0.72 + 0.28 * noise(t * 0.9, 15); mul(o, 'water', w); mul(o, 'boxCool', w); o.pm.water = w; } break;
    case 'ww-01': { const g = win(t, 118, 126, 134, 141); X([-7.7, 1.6, 2.7], [-3.0, 0.9, 3.5], 34, 9, '#eef4ff', 0.95 * g, 0.01, 'box'); } break;
    case 'ww-02': { const c = 0.88 + 0.12 * noise(t * 2.2, 3); o.pm.candle = c; } break;
    case 'ww-03': { const g = win(t, 86.5, 88, 92.1, 92.5); X([-0.5, 2.0, 2.6], [-5.0, 0.6, 3.6], 38, 9, '#eaf2ff', 1.15 * g, 0.008, 'box'); const f = 0.88 + 0.12 * noise(t * 1.1, 4); o.pm.neon = f; } break;
    case 'ww-04': { const p = win(t, 182, 190, 214, 221), a = t * 1.5; if (p > 0) { X([-7.6, 1.7, 2.2], [-3, 1, 3.8], 44, 9, '#ff2a2a', 0.4 * p * Math.pow(0.5 + 0.5 * Math.sin(a), 2), 0.01, 'box'); X([-7.6, 1.7, 2.6], [-3, 1, 3.8], 44, 9, '#2a4cff', 0.5 * p * Math.pow(0.5 - 0.5 * Math.sin(a), 2), 0.01, 'box'); } const fl = 0.88 + 0.12 * noise(t * 1.5, 11); for (const k of ['boxL', 'boxC', 'boxR', 'window']) mul(o, k, fl); } break;
    case 'ww-05': { const h = win(t, 102, 105, 165, 171), out = ramp(t, 165, 171); if (h > 0) for (let i = 0; i < 3; i++) { const x = -2.0 - i * 1.9 - out * 3; X([x, 1.4, -2.5], [x, 0, 3.4], 5, 9, '#f2f6ff', 0.8 * h, 0.006, 'box'); } } break;
  }
  // the band's light breathes with the number (slow: there is no beat map for these recordings, and none is guessed)
  if (seg.k === 'close') o.dawn = 1; if (seg.k === 'change' && seg.from.id.endsWith('scene6')) o.fire = 1;
  if (seg.act === 2 && seg.item && seg.item.kind === 'song') { const b = 0.93 + 0.07 * Math.sin(P * 0.9); for (const k of ['loftTop', 'loftBack']) mul(o, k, b); }
  return o;
}
/* THE BAND IN THE RIG'S COLOURS: act2.concert.look() (docs/wrong-way-act2-stage.md) colours the loft's side and back light as its own lamps are
   coloured this moment, and lifts the bloom a little on a hit. A copy: lightAt's own look is not touched. */
export function concertLight(o, q) {
  if (!q || !(q.level > 0.01)) return o; const n = { ...o, src: { ...o.src } }, C = c => c && c.isColor ? [c.r, c.g, c.b] : c && c.length >= 3 ? [c[0], c[1], c[2]] : null, rig = C(q.rig), k = 0.6 * cl(q.level);
  if (rig) { const m = Math.max(1e-4, ...rig); for (const s of ['loftBack', 'loftL', 'loftR']) { const c = n.src[s]; if (!c) continue; const p = Math.max(...c); n.src[s] = c.map((v, i) => v + (rig[i] / m * p - v) * k); } }
  n.bloom = Math.min(0.6, o.bloom + 0.12 * cl(q.hit || 0)); return n;
}
// a practical's level at a look (its name matched whole, else in part, else '*'), with its live term
export function practical(o, name) {
  const v = mx(pracOf(o.pa || {}, name), pracOf(o.pb || {}, name), o.pk ?? 1); let m = 1;
  for (const k in o.pm) if (name.toLowerCase().includes(k)) { m = o.pm[k]; break; }
  return cl(v * m);
}
// Act Two's practicals follow its module's own beats; this is the act's fade over them (the finale to black, the interval's end)
export function master(D, P) { const { seg, t } = at(D, P); if (seg.k === 'item' && seg.item.id === 'ww-09') return 1 - ramp(t, 169, 181.6); if (seg.k === 'open2') return 1 - ramp(t, 0.2, 4.5); if (seg.k === 'after') return 1; return 1; }
// the sources now as the air pass takes them: { p, d (dir + cos cone) | null, r, c, fall, box | null, w }
export function sourcesOf(o) {
  const out = [], push = (S, c) => { const w = Math.max(...c); if (w < 0.004) return; let d = null;
    if (S.aim) { const v = [S.aim[0] - S.pos[0], S.aim[1] - S.pos[1], S.aim[2] - S.pos[2]], n = Math.hypot(...v) || 1; d = [v[0] / n, v[1] / n, v[2] / n, Math.cos((S.cone || 30) * Math.PI / 180)]; }
    out.push({ p: S.pos, d, r: S.r, c, fall: S.fall, box: BOX[S.in || 'stage'], w, id: S.id }); };
  for (const [k, c] of Object.entries(o.src)) push(Object.assign({ id: k }, SRC[k]), c);
  for (const e of o.extra) push(e, e.c);
  return out.sort((a, b) => b.w - a.w);
}

// ---------------------------------------------------------------- THE STAND-INS (until the set, the Act Two stage and the company are merged)
// plain boxes and plain figures where the script puts things: enough for the light to land on and the clock to be seen
export function stubSet(ctx, act, D) {
  const { THREE } = ctx, group = new THREE.Group(); group.name = `wrong way: act ${act} (stand-in)`;
  const mats = new Map(), mat = c => { if (!mats.has(c)) mats.set(c, new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 })); return mats.get(c); }, G = new Map(), geos = [];
  const bx = (g, x, y, z, w, h, d, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c)); geos.push(m.geometry); m.position.set(x, y + h / 2, z); g.add(m); return m; };
  const fig = (g, x, z, c, y = 0) => { const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.95, 4, 10), mat(c)), h = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), mat(0xc09070)); geos.push(b.geometry, h.geometry); b.position.set(x, y + 0.72, z); h.position.set(x, y + 1.54, z); g.add(b, h); };
  const mk = id => { const g = new THREE.Group(); g.name = id; g.visible = false; group.add(g); G.set(id, g); return g; }, scenes = [], P = {};
  if (act === 1) {
    const S = i => { const id = `ww-spoken-act1-scene${i}`; scenes.push(id); return mk(id); }; let g;
    g = S(1); bx(g, 0, 0, 7, 10, 3.4, 0.15, 0xb9a98c); bx(g, 0.6, 0, 3.2, 1.6, 0.75, 1, 0x8a6a48); bx(g, 3.2, 0, 6.2, 0.8, 1.7, 0.7, 0xd8d8d0); bx(g, -3.4, 0, 4.4, 1, 1.1, 1, 0x5a4636); fig(g, 1.6, 3.6, 0x9a9a92); fig(g, -0.6, 4.6, 0x7a4038); fig(g, 1.2, 5.6, 0x4a6a9a);
    g = S(2); bx(g, 0, 0, 3.2, 2.4, 0.45, 0.5, 0x5b7a88); bx(g, 0, 2.5, 3.3, 3, 0.08, 1.2, 0x4a4a4e); bx(g, 6.4, 0, 5, 0.2, 4, 5, 0x9a8a70); fig(g, 0.8, 3.1, 0x4a6a9a); fig(g, -0.9, 3.1, 0x5a4030);
    for (const i of [3, 7]) { g = S(i); bx(g, 0, 0, 7.6, 9, 3.4, 0.15, i === 3 ? 0xd0c4a8 : 0xa8a090); bx(g, 0, 0, 4.4, 2.2, 0.8, 0.9, 0x8a5038); bx(g, 2.6, 0, 5.3, 0.7, 1.1, 0.5, 0x222226); fig(g, 0.6, 3.6, 0x3a7a6a); fig(g, -0.9, 3.4, 0x8a9ac0); }
    g = S(4); bx(g, -1.4, 0, 4.4, 5.4, 1.08, 0.7, 0x5a2c1c); bx(g, -1.4, 0, 6.2, 5.8, 2.8, 0.4, 0x3c2018); bx(g, 5, 0, 2.8, 1.1, 2.3, 0.15, 0x3a2a24); fig(g, -0.4, 3.4, 0x3a5a8a); fig(g, -1.6, 3.4, 0xa03858); fig(g, -1.0, 5.3, 0x26262a);
    g = S(5); bx(g, 0, 0, 7, 3.4, 1.6, 1.2, 0x5c3820); bx(g, 0, 0, 8, 9, 4, 0.15, 0xb0a890); bx(g, 2.6, 0, 6.2, 1.4, 1.1, 1.2, 0x6a4428); bx(g, 3, 0, 3.6, 1.8, 0.75, 0.8, 0x6a4428); bx(g, -3, 0, 3.6, 1.8, 0.75, 0.8, 0x6a4428); fig(g, 2.6, 6.2, 0x7a8098, 0.4); fig(g, 1.4, 3.4, 0x2a3a68); fig(g, -3, 4.4, 0x6a6a70);
    g = S(6); bx(g, 1.8, 0, 4.2, 7, 3.6, 0.2, 0x8a8478); bx(g, 1.6, 0.6, 4.05, 4.2, 1.7, 0.1, 0x20242c); fig(g, 1.0, 2.8, 0x9a4038); fig(g, 2.2, 2.8, 0x4a6a58); fig(g, -2.6, 2.9, 0x6a6a72);
    g = S(8); bx(g, 0, 0, 7, 8, 3.2, 0.15, 0xe0d4b8); bx(g, 2.6, 0, 5.4, 1.6, 0.5, 2, 0xc8b0a0); bx(g, -0.4, 0, 3.4, 1.1, 0.75, 0.8, 0x9a7a50); fig(g, -0.4, 4.2, 0xd8c060); fig(g, -2.8, 4.4, 0x3a5070);
    g = S(9); bx(g, 0, 0.9, 5, 11, 0.1, 0.1, 0x9aa0a8); for (let x = -5; x <= 5; x += 1.25) bx(g, x, 0, 5, 0.06, 1, 0.06, 0x9aa0a8); bx(g, 0.2, 0, 3.2, 1.8, 0.45, 0.5, 0x7a6a58); fig(g, 0.5, 3.1, 0x4a5a6a); fig(g, -3.4, 4.4, 0x5a6a50);
  } else {
    const a = mk('all'); bx(a, 0, 2.55, 3.7, 16.4, 0.25, 3.3, 0x2c2622); bx(a, 0, 2.8, 5.25, 16.4, 4.2, 0.1, 0x6a5038); bx(a, 0, 0, 3.6, 0.12, 2.5, 3, 0xb0a088); bx(a, 4, 0, 5.12, 7.8, 2.5, 0.08, 0xc0b094); bx(a, -4, 0, 5.12, 7.8, 2.5, 0.08, 0x18181a);
    const sun = new THREE.Mesh(new THREE.CircleGeometry(1.55, 32), mat(0xf0b830)); geos.push(sun.geometry); sun.rotation.y = Math.PI; sun.position.set(0, 5.05, 5.18); a.add(sun);
    bx(a, 3.4, 0, 4, 2, 0.8, 0.9, 0x6a5a70); bx(a, 5.95, 0, 2.75, 0.6, 0.9, 0.5, 0x26262a); fig(a, 3.4, 3.2, 0x8fb0c8); fig(a, 2.4, 3.05, 0x30343c, 2.8); fig(a, -2.6, 3.05, 0x30343c, 2.8); fig(a, 0, 4.5, 0x30343c, 3.1);
    P.slider = bx(a, -4, 0, 2.2, 7.8, 2.5, 0.08, 0x8a8478); P.loft = bx(a, 0, 2.8, 1.95, 16.6, 4.6, 0.06, 0x121216); P.g = mk('box'); fig(P.g, -3.2, 3.4, 0xb05040); fig(P.g, -4.8, 3.5, 0x4a6a9a); bx(P.g, -4, 0, 4, 1.8, 0.5, 0.7, 0x7a5030);
    scenes.push('intermission', ...D.items.filter(i => i.act === 2).map(i => i.id), 'curtain-call'); a.visible = true;
  }
  const OPEN = { 'ww-01': [40, 146], 'ww-02': [8, 162], 'ww-03': [2, 92, 110, 178], 'ww-04': [0, 226], 'ww-05': [0, 176], 'ww-06': [0, 244], 'ww-07': [0, 1e9], 'ww-08': [-20, 1e9], 'ww-spoken-act2-scene3': [-20, 1e9], 'ww-09': [-20, 1e9], 'curtain-call': [-20, 1e9] };
  return { stub: true, group, scenes, marks: {}, props: {}, flown: [], practicals: {},
    setScene(id, t) {
      if (act === 1) { for (const [k, g] of G) g.visible = k === id; return; }
      const o = OPEN[id] || [], sl = Math.max(win(t, o[0] ?? 1e8, (o[0] ?? 1e8) + 8, o[1] ?? 1e8, (o[1] ?? 1e8) + 8), o[2] ? win(t, o[2], o[2] + 6, o[3], o[3] + 8) : 0); P.slider.position.x = -4 - 8 * sl; P.slider.visible = sl < 0.999; P.g.visible = sl > 0 && !(id === 'ww-08' && t > 25) && !/scene3|ww-09/.test(id);
      const up = id === 'ww-01' ? ramp(t, 26, 30) : id === 'intermission' || id === 'ww-spoken-act2-scene1' ? 0 : 1; P.loft.position.y = 5.1 + 8 * up; P.loft.visible = up < 0.999; },
    update() {}, warm() {}, dispose() { for (const g of geos) g.dispose(); for (const m of mats.values()) m.dispose(); group.removeFromParent(); }, check: () => ({ pass: true, stub: true }) };
}
export function stubCompany() { return { stub: true, cast: [], setScene() {}, update() {}, holds: {}, dispose() {}, check: () => ({ pass: true, stub: true }) }; }

// ---------------------------------------------------------------- THE SHOW
const fmt = s => { s = Math.max(0, Math.floor(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
/* host: { level() → 0…1 how loud the hall is where the camera stands, volume() the panel's volume, ctx() → { ctx, input } | null the sound's
   context once a click has let it run, changed() ask for a frame, view() the centre stalls, off() put The Understudy back, stage, hud(on) } */
export class Show {
  constructor(D, host) {
    Object.assign(this, { D, host, P: -1, mode: 'hold', els: new Map(), files: new Map(), probed: false, note: '', blocked: false, el: null, uiAt: 0, drag: false, wall: 0, lastSeg: -1, requests: [] });
    for (const it of D.items) this.files.set(it.id, { it, state: it.local ? 'unknown' : 'here', url: null, wait: null });
    this.deaf = onFiles(() => { this.probing = null; this.probe().then(() => this.host.changed()); });
    this.fin = this.gesture.bind(this); addEventListener('pointerdown', this.fin); addEventListener('keydown', this.fin);
  }
  // ---- which of the nine local recordings are on this computer: the folder's listing only (a missing file is never asked for);
  // on *.github.io nothing is asked at all
  async probe() {
    if (this.probing) return this.probing;
    return this.probing = (async () => {
      const loc = this.D.items.filter(i => i.local); let names = [];
      if (!/\.github\.io$/i.test(location.hostname)) {
        const list = async (u, want) => { this.requests.push(u); const r = await fetch(u, { cache: 'no-cache' }); if (!r.ok || !/html/i.test(r.headers.get('content-type') || '')) return null; const h = await r.text(); return /<a\s/i.test(h) ? [...h.matchAll(/href="([^"]+)"/gi)].map(m => { try { return decodeURIComponent(m[1]); } catch (e) { return m[1]; } }) : null; };
        try { const a = await list('assets/audio/'); if (a && a.includes('local/')) { const b = await list('assets/audio/local/'); if (b && b.includes('wrong-way/')) names = await list('assets/audio/local/wrong-way/') || []; } } catch (e) { names = []; }
      }
      for (const it of loc) this.files.get(it.id).state = names.includes(it.file.split('/').pop()) || fileOf(it.file) ? 'here' : 'absent';
      this.probed = true; const n = loc.filter(i => this.files.get(i.id).state !== 'absent').length;
      this.missing = loc.length - n;
      console.info(`wrong way: ${n} of ${loc.length} of the owner's recordings on this computer${n < loc.length ? ' — Act Two\'s missing songs run silent on the same clock' : ''}`);
      this.ui(true);
    })();
  }
  fetchItem(it) {
    const f = this.files.get(it.id); if (!f || f.url || f.wait || f.state !== 'here') return;
    const disk = it.local && fileOf(it.file); if (!disk) this.requests.push(it.file);
    f.wait = (disk ? Promise.resolve(disk) : fetch(it.file).then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.blob(); })).then(b => { f.wait = null; if (this.dead) return; f.url = URL.createObjectURL(b); this.ui(true); }, e => { f.wait = null; f.state = 'failed'; console.warn(`wrong way: ${it.file} could not be read (${e && e.message || e}) — it runs silent`); });
  }
  // the recordings near the clock are held; the rest are let go (fetched again on a seek back)
  warm(seg) {
    const k = seg.item ? seg.item.i : seg.next ? seg.next.i : seg.from ? seg.from.i : -1, near = new Set();
    for (const it of this.D.items) if (it.i === k || it.i === k + 1 || (k < 0 && it.i === 0)) near.add(it.id);
    if (seg.k === 'interval') { const a = this.D.items.find(i => i.act === 2); near.add(a.id); near.add(this.D.items[a.i + 1].id); }
    for (const it of this.D.items) { const f = this.files.get(it.id); if (near.has(it.id)) this.fetchItem(it); else if (f.url && !(this.els.get(it.id) && !this.els.get(it.id).a.paused)) { this.drop(it.id); URL.revokeObjectURL(f.url); f.url = null; } }
  }
  drop(id) { const e = this.els.get(id); if (!e) return; e.a.pause(); e.a.removeAttribute('src'); e.a.load(); if (e.nodes) for (const n of e.nodes) try { n.disconnect(); } catch (x) { /* gone */ } this.els.delete(id); }
  // an item's element, and its small graph once a context runs: a straight way, and the TV speaker's (a narrow band)
  elOf(it) {
    let e = this.els.get(it.id); const f = this.files.get(it.id); if (!f || !f.url) return null;
    if (!e) { const a = new Audio(); a.preload = 'auto'; a.src = f.url; e = { a, nodes: null, dry: null, tv: null, ctx: null }; this.els.set(it.id, e); }
    if (!e.nodes && !e.plain) { const c = this.host.ctx();
      if (c) try { const s = c.ctx.createMediaElementSource(e.a), dry = c.ctx.createGain(), hp = c.ctx.createBiquadFilter(), lp = c.ctx.createBiquadFilter(), pk = c.ctx.createBiquadFilter(), tv = c.ctx.createGain();
        hp.type = 'highpass'; hp.frequency.value = 520; lp.type = 'lowpass'; lp.frequency.value = 3000; pk.type = 'peaking'; pk.frequency.value = 1400; pk.Q.value = 1.1; pk.gain.value = 5; tv.gain.value = 0;
        s.connect(dry); dry.connect(c.input); s.connect(hp); hp.connect(lp); lp.connect(pk); pk.connect(tv); tv.connect(c.input); Object.assign(e, { nodes: [s, dry, hp, lp, pk, tv], dry, tv, ctx: c.ctx, routed: !!c.routed }); } catch (x) { e.plain = true; } }
    return e;
  }
  // the mix of an item at its second t: [straight, TV speaker]; the Date Rape cut's fade and any item's own end
  static mix(it, t) {
    let k = 1, dry = 1, tv = 0;
    if (it.tv) { const a = it.tv.tinnyUntil, b = it.tv.fullBy, u = ramp(t, a, b); dry = u; tv = 0.75 + 0.15 * ramp(t, 0, a) - 0.9 * ramp(t, a + (b - a) * 0.4, b); }
    if (it.cut && it.cut.resumeAt == null) k = 1 - cl((t - it.cut.at) / Math.max(0.05, it.cut.fade || 2));
    return [dry * k, Math.max(0, tv) * k];
  }
  // the second of the file at the item's second t (a cut that resumes later jumps there)
  static fileT(it, t) { return it.cut && it.cut.resumeAt != null && t > it.cut.at ? it.cut.resumeAt + (t - it.cut.at) : t; }
  sound(seg, t) {
    const it = seg.item, on = this.mode === 'play' && !!it; let live = null;
    for (const [id, e] of this.els) if (!on || id !== it.id) { if (!e.a.paused) e.a.pause(); }
    this.note = '';
    if (!on) return null;
    const f = this.files.get(it.id);
    if (!f.url) { this.note = f.state === 'absent' ? 'silent: this recording is not on this computer' : f.state === 'failed' ? 'silent: the recording would not load' : f.state === 'unknown' ? 'looking for the recording…' : 'loading the recording…'; return null; }
    const e = this.elOf(it), a = e.a, want = Show.fileT(it, t), end = it.endAt ?? it.fileLen, lv = this.host.level(e.routed) * this.host.volume();
    if (want >= end - 0.02 || lv <= 0.0005) { if (!a.paused) a.pause(); return null; }
    if (a.readyState >= 1 && !a.seeking && Math.abs(a.currentTime - want) > (a.paused ? 0.2 : 0.75)) a.currentTime = want;
    const [dry, tv] = Show.mix(it, t);
    if (e.nodes) { const now = e.ctx.currentTime, g = (p, v) => { if (Math.abs(p.value - v) > 0.002) p.setTargetAtTime(v, now, 0.04); }; g(e.dry.gain, dry * lv); g(e.tv.gain, tv * lv); if (a.volume !== 1) a.volume = 1; }
    else a.volume = cl(Math.max(dry, tv) * lv);
    if (a.paused && !e.starting && a.readyState >= 1) { e.starting = true; a.play().then(() => { e.starting = false; this.blocked = false; }, x => { e.starting = false; if (x && x.name === 'NotAllowedError') this.blocked = true; }); }
    if (this.blocked) this.note = 'click anywhere to let the sound play';
    if (!a.paused && !a.seeking && a.readyState >= 2 && Math.abs(a.currentTime - want) < 0.75) live = a.currentTime - want;
    return live;
  }
  gesture() { if (this.blocked) { this.blocked = false; this.host.changed(); } }
  hush() { for (const e of this.els.values()) if (!e.a.paused) e.a.pause(); }
  // ---- the transport
  play() { if (this.P < 0 || this.mode === 'after') this.P = Math.max(0, this.mode === 'after' ? 0 : this.P); this.mode = 'play'; this.wall = 0; this.probe(); this.ui(true); this.host.changed(); return this.state(); }
  pause() { if (this.mode === 'play') this.mode = 'pause'; this.hush(); this.ui(true); this.host.changed(); return this.state(); }
  stop() { this.mode = 'hold'; this.P = -1; this.hush(); this.ui(true); this.host.changed(); return this.state(); }
  seek(P) { if (!Number.isFinite(+P)) return null; this.P = cl(+P, -1, this.D.len); if (this.mode === 'hold' || this.mode === 'after') this.mode = 'pause'; if (this.P < 0) this.mode = 'hold'; this.ui(true); this.host.changed(); return this.state(); }
  item(id, t = 0) { const it = typeof id === 'number' ? this.D.items[id] : this.D.byId.get(id); return it ? this.seek(it.seg.t0 + (+t || 0)) : null; }
  skipInterval() { const I = this.D.interval; if (this.P >= I.t0 && this.P < I.t0 + I.dur) this.P = I.t0 + I.dur; this.host.changed(); this.ui(true); return this.state(); }
  // one frame: the clock (the playing recording's when it runs in step, else dt; a hidden tab's silent time made up on return)
  tick(dt) {
    const now = performance.now(), gap = this.wall ? (now - this.wall) / 1000 : dt; this.wall = now;
    let { seg, t } = at(this.D, this.P);
    if (seg.i !== this.lastSeg) { this.lastSeg = seg.i; this.warm(seg); }
    if (this.mode === 'play') {
      const f = seg.item && this.files.get(seg.item.id), waiting = f && !f.url && (f.wait || f.state === 'unknown' || (f.state === 'here' && !f.url));
      const live = this.sound(seg, t);
      if (waiting) { this.fetchItem(seg.item); if (f.state === 'unknown') this.probe(); }   // (the clock waits at its place while a recording is on its way)
      else this.P += live !== null ? cl(live, -0.2, 0.5) : gap > 1 ? gap : Math.min(dt, 0.25);
      const r = at(this.D, this.P); if (live !== null && r.seg !== seg && this.P < seg.t0 + seg.dur) this.P = seg.t0 + seg.dur;
      if (this.P >= this.D.len + TIMES.after - 0.01) { this.P = this.D.len + TIMES.after - 0.01; this.mode = 'after'; this.hush(); }
    } else this.hush();
    this.ui();
    return this.mode === 'play';
  }
  state() { const { seg, t, top } = at(this.D, this.P); return { mode: this.mode, P: +this.P.toFixed(2), part: top ? 'top' : seg.k, act: seg.act, item: seg.item ? { i: seg.item.i, id: seg.item.id, title: seg.item.title, at: +t.toFixed(2), of: seg.item.len } : null, name: top ? 'The house is open' : seg.name, left: +(seg.dur - t).toFixed(1), note: this.note, probed: this.probed, missing: this.missing ?? null, curtain: +curtainAt(this.D, this.P).toFixed(2) }; }
  dispose() { this.dead = true; this.deaf(); this.hush(); for (const id of [...this.els.keys()]) this.drop(id); for (const f of this.files.values()) if (f.url) { URL.revokeObjectURL(f.url); f.url = null; } removeEventListener('pointerdown', this.fin); removeEventListener('keydown', this.fin); if (this.el) this.el.remove(); this.el = null; }
  // ---- THE PANEL
  panel(on) { if (on === undefined) on = !this.el || this.el.hidden; if (on && !this.el) this.build(); if (this.el) this.el.hidden = !on; if (on) this.ui(true); return on; }
  build() {
    if (!document.getElementById('wwp-css')) { const css = document.createElement('style'); css.id = 'wwp-css'; css.textContent = `#wwp { position: absolute; bottom: 52px; right: 12px; width: 340px; max-height: calc(100% - 120px); overflow: auto; background: rgb(23,21,27); border: 1px solid var(--line); border-radius: 6px; padding: 10px 12px; display: grid; gap: 6px; z-index: 20; font-size: 12px; }
#wwp[hidden] { display: none; } #wwp .row { display: flex; flex-wrap: wrap; gap: 4px; align-items: center; } #wwp button { padding: 4px 8px; font-size: 12px; } #wwp .head { display: flex; justify-content: space-between; align-items: center; } #wwp .head b { font-size: 13px; }
#wwp .st { font: 11px var(--mono); white-space: pre-wrap; } #wwp .note { color: var(--muted); font-size: 11px; } #wwp input[type=range] { width: 100%; } #wwp h4 { margin: 4px 0 0; font-size: 11px; color: var(--muted); font-weight: 500; }
#wwp .ro { display: grid; gap: 2px; } #wwp .ro button { text-align: left; display: flex; justify-content: space-between; gap: 6px; } #wwp .ro button[aria-current="true"] { border-color: var(--accent); color: var(--accent); }
@media (max-width: 640px) { #wwp { width: calc(100% - 24px); } }`; document.head.append(css); }
    const el = this.el = document.createElement('div'); el.id = 'wwp'; el.hidden = true;
    el.innerHTML = `<div class="head"><b>Wrong Way · the Van Wezel</b><button class="x" title="Hide the panel (the show runs on)">Hide</button></div><div class="st"></div>
<div class="row"><button class="pl">▶ Play</button><button class="pa">❚❚ Pause</button><button class="so" title="To the top of the show, the curtain in, held for Play">■ Stop</button><button class="sk" title="The changeover done at once: Act Two">Skip the intermission</button><button class="vw" title="The centre stalls">Seats</button></div>
<input class="sc" type="range" min="0" max="${Math.round(this.D.len)}" step="1" value="0" aria-label="Where the show is (seconds from the curtain)"><div class="note au"></div><h4>Act One</h4><div class="ro r1"></div><h4>Act Two</h4><div class="ro r2"></div>`;
    const q = s => el.querySelector(s);
    q('.x').addEventListener('click', () => { this.panel(false); this.host.hud(false); }); q('.pl').addEventListener('click', () => this.play()); q('.pa').addEventListener('click', () => this.pause()); q('.so').addEventListener('click', () => this.stop());
    q('.sk').addEventListener('click', () => this.skipInterval()); q('.vw').addEventListener('click', () => this.host.view());
    q('.sc').addEventListener('input', () => { this.drag = true; this.seek(+q('.sc').value); }); q('.sc').addEventListener('change', () => { this.drag = false; });
    for (const it of this.D.items) { const b = document.createElement('button'); b.dataset.i = it.i; const s = document.createElement('span'); s.textContent = (it.kind === 'song' ? '♪ ' : '') + it.title; const l = document.createElement('span'); l.textContent = fmt(Math.round(it.len)); b.append(s, l); b.addEventListener('click', () => this.item(it.i)); q(it.act === 1 ? '.r1' : '.r2').append(b); }
    this.host.stage.append(el);
  }
  ui(force) {
    const el = this.el; if (!el || el.hidden) return; const now = performance.now(); if (!force && now - this.uiAt < 250) return; this.uiAt = now;
    const s = this.state(), q = x => el.querySelector(x), set = (n, v) => { if (n.textContent !== v) n.textContent = v; };
    const where = s.mode === 'hold' ? 'At the top, the curtain in: Play starts the show' : s.part === 'interval' ? `The intermission — Act Two in ${fmt(s.left)}` : s.item ? `${s.item.title} ${fmt(s.item.at)} / ${fmt(s.item.of)}` : `${s.name} (${fmt(s.left)})`;
    set(q('.st'), `${s.mode === 'pause' ? 'Paused: ' : s.mode === 'after' ? 'After the show: ' : ''}${where}${s.note ? '\n' + s.note : ''}`);
    q('.pa').disabled = s.mode !== 'play'; q('.pl').disabled = s.mode === 'play'; q('.sk').hidden = s.part !== 'interval'; if (!this.drag) q('.sc').value = String(Math.max(0, Math.round(this.P)));
    set(q('.au'), !this.probed ? 'Act Two\'s songs are your own recordings: looked for when the show is played.' : this.missing ? `${this.missing === 9 ? 'Act Two\'s nine songs are' : `${this.missing} of Act Two's nine songs are`} not included with the game: ${this.missing === 9 ? 'the act runs' : 'those run'} silent, on the same clock, with the title shown here.` : 'Act Two plays your own nine recordings from this computer.');
    const cur = s.item ? s.item.i : -1; for (const b of el.querySelectorAll('.ro button')) { const v = String(+b.dataset.i === cur); if (b.getAttribute('aria-current') !== v) b.setAttribute('aria-current', v); }
  }
}

// ---------------------------------------------------------------- THE SHOW'S OWN CHECK (pure: no page needed)
export function check(D) {
  const fails = [], n = D.items.length, line = (ok, s) => { if (!ok) fails.push(s); };
  line(n === 26, `${n} items (9 scenes and 17 of Act Two expected)`);
  for (const a of D.raw.acts) { const s = a.items.reduce((q, i) => q + i.seconds, 0); line(Math.abs(s - a.seconds) < 0.6, `act ${a.act}: its items sum to ${s.toFixed(1)} s, the file says ${a.seconds}`); }
  for (const it of D.items) { const c = CUES[it.id]; if (!c) { fails.push(`${it.id}: no light cue`); continue; } for (let i = 0; i < c.length; i++) { line(!!LOOKS[c[i][1]], `${it.id}: no look "${c[i][1]}"`); line(c[i][0] <= it.len && (!i || c[i][0] > c[i - 1][0]), `${it.id}: cue ${i} at ${c[i][0]} s is out of order or past its end`); } }
  for (const [k, o] of Object.entries(LOOKS)) for (const s of Object.keys(o.src)) line(!!SRC[s], `look ${k}: no source "${s}"`);
  // no flash: the light's whole output, sampled at 30 a second, never rises and falls by a fifth of full more than 3 times in any second
  let worst = 0, whereW = '', jump = 0, whereJ = ''; const total = o => { let s = 0; for (const c of Object.values(o.src)) s += (c[0] + c[1] + c[2]) / 3; for (const e of o.extra) s += (e.c[0] + e.c[1] + e.c[2]) / 3; for (const r of Object.values(o.rig)) s += r.l * 0.3; return s; };
  for (const it of D.items) { const hits = []; let last = null, dir = 0, ext = null; for (let t = 0; t < it.len; t += 1 / 30) { const v = total(lightAt(D, it.seg.t0 + t)); if (last !== null) { if (Math.abs(v - last) > jump) { jump = Math.abs(v - last); whereJ = `${it.id} ${t.toFixed(1)}`; } const d = Math.sign(v - last); if (d && d !== dir) { if (ext !== null && Math.abs(last - ext) > 0.2) hits.push(t); ext = last; dir = d; } } last = v; while (hits.length && hits[0] < t - 1) hits.shift(); if (hits.length / 2 > worst) { worst = hits.length / 2; whereW = `${it.id} ${t.toFixed(1)}`; } } }
  line(worst <= 3, `the light flashes ${worst} times in a second at ${whereW}`);
  return { pass: !fails.length, fails, flashes: worst, flashesAt: whereW, fastest: +jump.toFixed(2), fastestAt: whereJ, items: n, minutes: +(D.len / 60).toFixed(1) };
}
