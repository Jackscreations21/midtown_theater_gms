/* THE WORST-KEPT SECRET: the running of the show (docs/worst-kept-secret-production.md).
   An ES module loaded by midtown.html (banner THE SIXTH SHOW) only when the show is put on the Van Wezel's stage.
   - compile(show): assets/worst-kept-secret-show.json and plan.js's scenes -> the evening as SEGMENTS on one line of seconds, P: the house
     going down, the Prologue, each scene and the change after it, the interval, the Entr'acte, Act Two, the Epilogue, the bows.
     It writes the real seconds, song places and cues into plan.js's SCENES, so the scenery (which reads them in build()) keeps this clock.
   - D.clips: every recording that sounds, where on the line it starts, which part of its file, how loud at each moment.
   - lightAt(D, P, o): the light at P, a pure function: looks cross-faded at cues named by the songs' sections, the beat on top.
   - Show: the clock, the sound, the transport, the panel.
   THE FRAME of every position is the scenery's contract frame (plan.js): x stage right + (the audience's left), y over the deck, z upstage +.
   No lyric is quoted anywhere: songs are named by title only. No timers: time comes off the frame's dt and the recordings' own clocks. */
import { SCENES, changeOf } from './plan.js';

const sm = u => u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u), cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const ramp = (t, a, b) => sm((t - a) / Math.max(1e-6, b - a)), win = (t, a, b, c, d) => ramp(t, a, b) * (1 - ramp(t, c, d));
const cap = s => s[0].toUpperCase() + s.slice(1);

// ---------------------------------------------------------------- THE EVENING
export const TIMES = { open: 7, close: 8, bows: 66, after: 20 };
/* THE ENTR'ACTE (the owner: "i want act 2 to start with circus instrumental playing quitley then it gets louder as the house lgiths fade
   then it goes into the second half"). The band's recording from its first note: the house lights full, the band under the talk; they
   start down as verse 1 does and are out on the first beat of chorus 1, where the band is at full strength; the curtain goes two bars later,
   and the end of that chorus gives way to Scene 1. Seconds of the recording (entr() reads them off the song's own sections). */
const entr = E => { const at = n => E.sections.find(s => s[1] === n)[0], bar = 240 / E.bpm; return { fade: at('verse 1'), black: at('chorus 1'), lift: at('chorus 1') + 2 * bar, fly: at('chorus 1') + 4 * bar, end: at('break 1'), quiet: 0.13 }; };
export function compile(show) {
  const J = new Map(show.scenes.map(s => [s.id, s])), songs = new Map(show.songs.map(s => [s.id, s])), E = Object.assign({}, show.entracte, entr(show.entracte));
  const bow = (() => { const s = songs.get('wks-13'), a = s.sections.find(q => /at last/.test(q[1])); return { song: s, from: a[0] - 0.1, len: s.seconds - a[0] + 0.1 }; })();
  if (!SCENES.some(s => s.id === 'wks-code')) { SCENES.splice(1, 0, { id: 'wks-code', act: 1, place: 'login', sky: 'morning', work: 0, cues: {} }); SCENES.forEach((s, i) => { s.n = i; }); }
  for (const s of SCENES) {
    const q = J.get(s.id), g = q && q.song && songs.get(q.song.id); if (q) { s.seconds = q.seconds; s.cues = Object.assign({}, q.cues); s.talk = q.talk; }
    if (g) { s.song = q.song.at; s.songSeconds = g.seconds; s.songId = g.id; }
  }
  Object.assign(SCENES.find(s => s.id === 'wks-a2-entracte'), { seconds: +E.end.toFixed(2), song: 0, songSeconds: +E.end.toFixed(2), cues: { fade: E.fade, black: E.black, lift: E.lift, fly: E.fly }, band: { bpm: E.bpm, downbeat: E.downbeat, end: E.end } });
  Object.assign(SCENES.find(s => s.id === 'wks-bows'), { seconds: TIMES.bows, song: 0.6, songSeconds: bow.len, cues: { off: 57, screen: 61 } });
  SCENES.find(s => s.id === 'wks-intermission').seconds = ((show.intermission || {}).minutes || 15) * 60;

  const segs = [], items = [], byId = new Map(), clips = []; let P = 0; const n = { 1: 0, 2: 0 };
  const add = (k, dur, more = {}) => { const s = Object.assign({ k, t0: P, dur, i: segs.length }, more); segs.push(s); P += dur; return s; };
  const clip = (id, file, P0, from, len, gain, it) => clips.push({ id, file, P0, from, len, gain, item: it });
  add('open', TIMES.open, { act: 1, name: 'The house lights go down' });
  for (const s of SCENES) {
    if (s.id === 'wks-intermission') { add('close', TIMES.close, { act: 1, scene: SCENES[s.n - 1], name: 'The end of Act One' }); add('interval', s.seconds, { act: 0, scene: s, name: 'The intermission' }); continue; }
    const kind = s.id === 'wks-a2-entracte' ? 'entracte' : s.id === 'wks-bows' ? 'bows' : 'scene', q = J.get(s.id);
    const title = kind === 'entracte' ? "Entr'acte" : kind === 'bows' ? 'The bows' : /prologue/.test(s.id) ? 'Prologue: The login' : s.id === 'wks-code' ? 'Prologue: Her computer' : /epilogue/.test(s.id) ? 'Epilogue: The login' : `Scene ${++n[s.act]}. ${q.title}`;
    const it = { i: items.length, id: s.id, kind: 'scene', act: s.act, title, len: s.seconds, at: 0 }; items.push(it); byId.set(it.id, it);
    const g = add(kind, s.seconds, { act: s.act, scene: s, item: it, name: title }); it.P = g.t0;
    if (s.songId) { const o = songs.get(s.songId), u = { i: items.length, id: o.id, kind: 'song', act: s.act, title: `${o.n}. ${o.title}`, len: o.seconds, at: s.song, song: o, scene: s, P: g.t0 + s.song }; items.push(u); byId.set(u.id, u); clip(o.id, o.file, u.P, 0, o.seconds, null, u); }
    if (s.id === 'wks-prologue') clip('login', show.login.file, g.t0, 0, show.login.seconds, null, it);
    if (kind === 'entracte') clip('entracte', E.file, g.t0, 0, E.end + 1.6, t => { const k = 1 - houseEnt(E, t); return Math.pow(10, Math.log10(E.quiet) * (1 - k)) * (1 - ramp(t, E.end - 0.5, E.end + 1.6)); }, it);
    if (s.id === 'wks-epilogue') { const c = s.cues.login || 8, talk = (s.talk.find(l => l[2] === 'The Whole Village') || [c + 30])[0]; clip('login-again', show.login.file, g.t0 + c, 0, talk - c, t => 0.15 * ramp(t, 0, 5) * (1 - ramp(t, talk - c - 3, talk - c - 0.4)), it); }
    if (kind === 'bows') clip('bows', bow.song.file, g.t0 + 0.6, bow.from, bow.len, t => ramp(t, 0, 0.25), it);
    if (q && q.voice) clip('voice:' + s.id, q.voice.file, g.t0 + (q.voice.at || 0), 0, q.voice.seconds, null, it);   // THE HOOK FOR SPEECH: scenes[i].voice = { file, at, seconds }
    const w = changeOf(s); if (w) add('change', w, { act: s.act, scene: s, item: null, name: `The change after ${title.replace(/^Scene \d+\. /, '')}` });
  }
  const len = P; add('after', TIMES.after, { act: 2, scene: SCENES[SCENES.length - 1], name: 'After the show' });
  const I = segs.find(s => s.k === 'interval');
  return { title: show.title, segs, items, byId, clips, songs, len, interval: I, act2: I.t0 + I.dur, entr: E, bow, scenes: SCENES, raw: show, files: [...new Set(clips.map(c => c.file))] };
}
export function at(D, P) {
  if (P < 0) return { seg: D.segs[0], t: 0, top: true };
  let lo = 0, hi = D.segs.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (D.segs[m].t0 <= P + 1e-9) lo = m; else hi = m - 1; }
  const seg = D.segs[lo]; return { seg, t: Math.min(P - seg.t0, seg.dur), top: false };
}
// what the scenery and the company are asked for at P: { act, id, t }. A change belongs to the scene before it: its t runs on past the scene
export function sceneAt(D, P) {
  const { seg, t } = at(D, P), s = seg.scene;
  if (seg.k === 'open') return { act: 1, id: 'wks-prologue', t: 0, pre: P < 0 ? -seg.dur : t - seg.dur, change: null };
  if (seg.k === 'change') return { act: seg.act, id: s.id, t: s.seconds + t, change: { t, dur: seg.dur } };
  if (seg.k === 'close') return { act: 1, id: s.id, t: s.seconds, change: null, closing: t };
  if (seg.k === 'after') return { act: 2, id: s.id, t: s.seconds, change: null, after: t, held: t >= seg.dur - 0.02 };
  return { act: seg.act, id: s.id, t, change: null };
}
const houseEnt = (E, t) => 1 - ramp(t, E.fade, E.black);
/* the hall's own curtain, 1 in ... 0 out: never in while this show is on (Jack, 2026-12-30: "dont make the van wezel curten come donw during just make the shows screen come
   down"). The show's own screen does its work: opening-screens.js. */
export function curtainAt() { return 0; }
// ---- THE BEAT: a song's bar (with its fraction) at a second of its file: the points of show.json's `bars`, straight between them
export function barAt(song, x) { const B = song.bars; let i = 1; while (i < B.length - 1 && B[i][0] < x) i++; const a = B[i - 1], b = B[i]; if (a[1] > b[1]) return a[1] + (x - a[0]) * song.bpm / 60 / song.beats; return a[1] + (x - a[0]) / Math.max(1e-6, b[0] - a[0]) * (b[1] - a[1]); }
// who is speaking or singing at a second of a scene: names as the script has them

export function voicesAt(D, id, t) {
  const s = D.scenes.find(x => x.id === id); if (!s) return []; const out = []; for (const l of s.talk || []) if (t >= l[0] && t < l[1]) out.push(l[2]);
  if (s.songId) { const x = t - s.song; if (x >= 0 && x <= s.songSeconds) for (const l of D.songs.get(s.songId).sing) { if (l[0] > x) break; if (x < l[1]) out.push(l[2]); } } return out;
}

// ---------------------------------------------------------------- THE LIGHT
const rgb = h => { const v = parseInt(h.slice(1), 16), f = c => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }; return [f(v >> 16), f((v >> 8) & 255), f(v & 255)]; };
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const noise = (t, seed = 0) => { const i = Math.floor(t), f = sm(t - i); return hash(i + seed * 57.3) * (1 - f) + hash(i + 1 + seed * 57.3) * f; };
/* THE SOURCES: soft lights placed where the light would come from; the page's air pass lights whatever they reach. They cast no shadow, so
   one that belongs to a room is kept to its box (`in`). pos, aim + cone (half, degrees; none: every way), r the range, col, fall. */
const BOX = { house: [[-30, -6, -37.4], [30, 19, 2]], high: [[-16, 4.3, 0.9], [16, 16, 13]], stage: [[-16, -0.2, -3.2], [16, 16, 15]], front: [[-16, -3, -6.5], [16, 12, 0.9]], shop: [[-6.2, -0.1, -0.5], [5.2, 5.4, 4.6]], shopSplit: [[-8.6, -0.1, -0.5], [-3.4, 5.4, 4.6]], hall: [[-3.45, -0.1, -0.5], [6.7, 6.2, 4.62]], hallWide: [[-8.6, -0.1, -0.5], [8.2, 6.2, 4.62]], garden: [[-1.2, -0.1, -0.5], [5.6, 5.4, 4.6]] };
export const SRC = {
  // the open air
  sun: { pos: [-10.5, 9.5, -4.5], aim: [0.6, 0.6, 4.2], cone: 34, r: 26, col: '#fff2da', fall: 0.0025 },          // from the audience's right, high: morning and afternoon
  sunLow: { pos: [12.5, 3.6, 2.0], aim: [-1, 0.7, 4.0], cone: 30, r: 24, col: '#ffbf6e', fall: 0.0025 },          // low, across from the audience's left: the end of the day
  frontL: { pos: [7.0, 7.2, -5.0], aim: [2.6, 1.1, 3.2], cone: 32, r: 22, col: '#fff0d8', fall: 0.004 },
  frontC: { pos: [0, 8.0, -6.0], aim: [0, 1.1, 3.4], cone: 27, r: 24, col: '#fff0d8', fall: 0.004 },
  frontR: { pos: [-7.0, 7.2, -5.0], aim: [-2.6, 1.1, 3.2], cone: 32, r: 22, col: '#fff0d8', fall: 0.004 },
  village: { pos: [2.5, 9.0, 1.5], aim: [0, 1.6, 8.2], cone: 52, r: 18, col: '#ffecc8', fall: 0.003 },            // on the cottages and the church
  tops: { pos: [0, 5.5, -6.5], aim: [0, 7.6, 6.5], cone: 44, r: 27, col: '#f2ecdc', fall: 0.002, in: 'high' },          // on the boughs, the roofs and the chimneys, over everybody's heads
  skyL: { pos: [9.5, 8.5, 9.0], aim: [1.5, 1, 4.0], cone: 46, r: 21, col: '#9cc6ff', fall: 0.005 },
  skyR: { pos: [-9.5, 8.5, 9.0], aim: [-1.5, 1, 4.0], cone: 46, r: 21, col: '#9cc6ff', fall: 0.005 },
  moon: { pos: [8.0, 9.5, 9.5], aim: [0, 0.4, 4.4], cone: 44, r: 24, col: '#7f9dff', fall: 0.004 },
  busStop: { pos: [-7.0, 6.5, -2.5], aim: [-5.2, 1.0, 2.2], cone: 30, r: 13, col: '#fff0d8', fall: 0.006 },
  bulbsL: { pos: [4.8, 4.2, 3.0], r: 6.8, col: '#ffb45e', fall: 0.06 }, bulbsC: { pos: [0, 4.4, 3.6], r: 6.8, col: '#ffb45e', fall: 0.06 }, bulbsR: { pos: [-4.8, 4.2, 3.0], r: 6.8, col: '#ffb45e', fall: 0.06 },
  watchers: { pos: [-1.2, 4.6, 6.6], aim: [-1.2, 1.4, 4.5], cone: 40, r: 6, col: '#ffe0b0', fall: 0.02 }, kitchen: { pos: [-3.6, 5.2, -4.2], aim: [-5.4, 1.2, 2.9], cone: 17, r: 14, col: '#f4ecd8', fall: 0.004 },
  // the tea shop, in the middle (its box) and at the side (Act One, scene 3)
  shopFace: { pos: [1.0, 5.0, -4.5], aim: [0.4, 1.1, 2.9], cone: 25, r: 15, col: '#ffe0b4', fall: 0.004, in: 'shop' },
  shopLamp: { pos: [0.5, 2.7, 2.4], r: 6.2, col: '#ffbd70', fall: 0.08, in: 'shop' },
  shopWindow: { pos: [4.6, 4.4, 1.4], aim: [0.2, 0.8, 3.2], cone: 34, r: 9, col: '#ffeecb', fall: 0.012, in: 'shop' },
  splitFace: { pos: [-4.4, 5.0, -4.0], aim: [-5.9, 1.1, 2.9], cone: 21, r: 14, col: '#ffd9a4', fall: 0.004, in: 'shopSplit' },
  splitLamp: { pos: [-6.0, 2.7, 2.3], r: 5.4, col: '#ffad5c', fall: 0.09, in: 'shopSplit' },
  // the village hall: tubes, and one lamp
  hallTubes: { pos: [1.5, 5.6, 2.0], aim: [1.5, 0, 3.0], cone: 70, r: 11, col: '#dcebe2', fall: 0.02, in: 'hallWide' },
  hallFace: { pos: [1.5, 6.4, -4.8], aim: [1.5, 1.2, 3.0], cone: 32, r: 17, col: '#e6f0e6', fall: 0.003, in: 'hallWide' },
  hallLamp: { pos: [1.2, 4.3, 2.3], aim: [1.2, 0, 2.4], cone: 34, r: 6.5, col: '#fff4d8', fall: 0.03, in: 'hallWide' },
  hallSide: { pos: [8.0, 4.5, 1.6], aim: [0.5, 1.0, 3.0], cone: 34, r: 15, col: '#ff8a4a', fall: 0.004, in: 'hallWide' },
  hallBack: { pos: [-7.5, 5.2, 4.2], aim: [1.5, 0.8, 2.4], cone: 44, r: 14, col: '#5f86ff', fall: 0.006, in: 'hallWide' },
  // Dot's garden, and the club it turns into
  gardenFace: { pos: [2.0, 5.2, -4.6], aim: [2.2, 1.1, 2.8], cone: 22, r: 15, col: '#ffe0b0', fall: 0.004 },
  clubL: { pos: [8.0, 6.5, 1.0], aim: [1.5, 0.6, 3.2], cone: 36, r: 16, col: '#7a4cff', fall: 0.006 },
  clubR: { pos: [-6.0, 6.5, 1.0], aim: [1.5, 0.6, 3.2], cone: 40, r: 16, col: '#8a56ff', fall: 0.006 },
  clubBack: { pos: [1.5, 7.0, 6.0], aim: [1.5, 0.8, 2.4], cone: 50, r: 14, col: '#4a7dff', fall: 0.008 },
  // before the curtain: the screen's own glow on whoever is at the desk, and the curtain's warm foot
  screen: { pos: [0, 2.6, 0.45], aim: [0, 0.8, -2.6], cone: 72, r: 8.5, col: '#4dff86', fall: 0.03, in: 'front' },
  codeL: { pos: [7.5, 5.5, -3.5], aim: [0.5, 0.5, -1.4], cone: 34, r: 14, col: '#3dff7c', fall: 0.006, in: 'front' }, codeR: { pos: [-7.5, 5.5, -3.5], aim: [-0.5, 0.5, -1.4], cone: 34, r: 14, col: '#3dff7c', fall: 0.006, in: 'front' },
  deskGlow: { pos: [0, 0.95, -2.1], aim: [0, 1.35, -1.1], cone: 62, r: 2.6, col: '#9affb8', fall: 0.2, in: 'front' },            // her own little screen, on her face
  drape: { pos: [0, 0.4, -4.2], aim: [0, 3.2, 0.8], cone: 46, r: 13, col: '#ffb66a', fall: 0.004, in: 'front' },
};
// a followspot: its beam falls where the person is (o.where(who) from the company; else the place given)
const SPOT = { house: [0.5, 10.5, -15], cone: 3.9, r: 34, col: '#fff6e6', fall: 0.0006 };
// THE RIG (the Van Wezel's own hang: channels of assets/understudy-lighting.json, as Wrong Way uses them)
const RIG = { foh: [1, 2, 3, 4, 5, 6, 7, 8], fohm: [11, 12, 13, 14, 15, 16], e1: [21, 22, 23, 24, 25, 26], e2: [31, 32, 33, 34, 35, 36, 37, 38], e3: [41, 42, 43, 44, 45, 46], e4: [51, 52, 53, 54, 55, 56, 57, 58] };
const RX = { foh: 2, fohm: 2.5, e1: 2.5, e2: 2, e3: 2.5, e4: 2 }, rx = (g, i) => ((RIG[g].length - 1) / 2 - i) * RX[g];
export const CHANNELS = Object.values(RIG).flat();
const DEPTH = { foh: 2.4, fohm: 2.4, e1: 2.4, e2: 3.2, e3: 5.2, e4: 7.6 };
const FOCUS = { fore: (g, i) => [rx(g, i) * 0.6, 0, -1.6], down: (g, i) => [rx(g, i) * 0.9, 0, DEPTH[g]], fanA: (g, i) => [rx(g, i) * 1.35, 0, DEPTH[g] - 0.6], fanB: (g, i) => [rx(g, i) * 0.35, 0, DEPTH[g] + 0.6], cross: (g, i) => [-rx(g, i) * 0.7, 0, DEPTH[g]] };

/* ---- THE LOOKS. amb the stage's soft ambient, key / rim the bodies', fog the air, house 0..1, work the page's hemisphere, spot { who: level }, ball the
   mirror ball, sky how bright the painted sky is against its own hour (it is its own light), glow the sets' lamps (they work themselves: windows, bulbs,
   signs; 0 only in a blackout). */
const DARK = { amb: ['#24305e', 0], key: ['#fff0dc', 0], rim: ['#8fb0ff', 0], fog: 0.06, house: 0, work: 0, bloom: 0.25, gloss: 0.08, src: {}, tint: {}, rig: {}, spot: {}, ball: 0, sky: 1, glow: 1 };
const L = (o, b = DARK) => { const r = Object.assign({}, b, o); for (const k of ['src', 'tint', 'rig', 'spot']) r[k] = Object.assign({}, b[k], o[k]); return r; };
const DAY = L({ amb: ['#bcd6ee', 0.42], key: ['#fff0d6', 0.05], rim: ['#cfe2ff', 0.12], fog: 0.03, bloom: 0.2, gloss: 0.1, work: 0.05, src: { tops: 0.42, sun: 0.95, frontL: 0.2, frontC: 0.24, frontR: 0.2, village: 0.62, skyL: 0.22, skyR: 0.22 }, rig: { e2: [0.1, '#ffe9c8', 'down'], e3: [0.08, '#dbe9ff', 'down'] } });
// indoors by day or night: the village behind goes quiet, the room is what is lit
const SHOP = L({ amb: ['#8f8a86', 0.12], key: ['#ffe2ba', 0.05], rim: ['#ffd9a0', 0.1], fog: 0.04, work: 0.02, src: { tops: 0.16, shopFace: 0.62, shopLamp: 0.62, shopWindow: 0.5, frontC: 0.08, village: 0.26, skyL: 0.08, skyR: 0.08 } });
const HALL = L({ amb: ['#8a9a98', 0.12], key: ['#e8f2e6', 0.05], rim: ['#bcd0ff', 0.08], fog: 0.04, src: { tops: 0.07, hallTubes: 0.66, hallFace: 0.42, village: 0.05 }, tint: { tops: '#a8b8e8' }, rig: { e1: [0.08, '#e2efe6', 'down'] } });
const NIGHT = L({ amb: ['#2a3a78', 0.17], key: ['#b8c8ff', 0.035], rim: ['#8aa6ff', 0.2], fog: 0.1, src: { tops: 0.1, moon: 0.62, frontC: 0.14, village: 0.07 }, tint: { tops: '#8fa8ff', village: '#6f8cff', frontC: '#c4d2ff' } });
const FETEN = L({ amb: ['#2a3470', 0.11], key: ['#ffd9a8', 0.045], rim: ['#8aa6ff', 0.2], fog: 0.1, src: { bulbsL: 0.62, bulbsC: 0.55, bulbsR: 0.62, moon: 0.34, frontC: 0.13, frontL: 0.05, frontR: 0.05, tops: 0.12 }, tint: { frontC: '#ffd9b0', tops: '#ffc890' } });
const CLUB = L({ sky: 0.1, amb: ['#2a1c58', 0.13], key: ['#ffd6c8', 0.045], rim: ['#ff8ad0', 0.26], fog: 0.24, bloom: 0.4, src: { gardenFace: 0.3, clubL: 0.72, clubR: 0.5, clubBack: 0.5, frontC: 0.14 }, tint: { frontC: '#c9bcff' }, rig: { e2: [0.2, '#7a3cff', 'fanA'], e3: [0.22, '#ff3f9a', 'down'] }, spot: { Dot: 0.75 }, ball: 0.75 });
export const LOOKS = {
  dark: DARK,
  house: L({ house: 0.34, work: 0.04, amb: ['#ffdcb0', 0.02], src: {} }),      // (the house low: the green lights are over it, and whoever is at the desk is a shape in the dark)
  interval: L({ house: 0.92, work: 0.36, amb: ['#ffe8cc', 0.12], src: { drape: 0.3 }}),
  after: L({ house: 1, work: 0.2, amb: ['#ffdcb0', 0.1], src: { drape: 0.3 } }),
  login: L({ amb: ['#0c2a16', 0.05], key: ['#9affb8', 0.02], fog: 0.1, src: { screen: 0.85 } }),
  // the epilogue: half the town behind her, their backs to us, seen by more than the screen in front of them
  loginAll: L({ amb: ['#1a4a30', 0.09], key: ['#b8ffd0', 0.05], fog: 0.1, src: { screen: 0.85, codeL: 0.34, codeR: 0.34 }, tint: { codeL: '#a8d8c0', codeR: '#a8d8c0' } }),
  loginRed: L({ amb: ['#2a0c08', 0.05], key: ['#ff9a80', 0.02], fog: 0.1, src: { screen: 0.8 }, tint: { screen: '#ff4a34' } }),
  titleCard: L({ amb: ['#0c2a16', 0.04], key: ['#9affb8', 0.015], rim: ['#4dff86', 0.35], fog: 0.12, src: { screen: 0.6 } }),
  code: L({ amb: ['#0b3a1c', 0.06], key: ['#c4ffd4', 0.04], rim: ['#4dff86', 0.3], fog: 0.14, src: { screen: 0.5, codeL: 0.3, codeR: 0.3, deskGlow: 0.6 }, spot: { Mabel: 0.26 } }),
  codeBand: L({ amb: ['#0f4a24', 0.08], key: ['#b8ffce', 0.035], rim: ['#4dff86', 0.3], fog: 0.18, src: { screen: 0.7, codeL: 0.55, codeR: 0.55, deskGlow: 0.8 }, rig: { foh: [0.1, '#2fe06a', 'fore'] }, spot: { Mabel: 0.36 } }),
  loginWin: L({ amb: ['#1a5a34', 0.11], key: ['#c4ffd4', 0.05], fog: 0.1, src: { screen: 1.15, codeL: 0.4, codeR: 0.4 }, tint: { codeL: '#b8ecd0', codeR: '#b8ecd0' } }),
  change: L({ sky: 0.5, amb: ['#5a78c8', 0.15], key: ['#a8bcff', 0.05], rim: ['#9ab4ff', 0.25], fog: 0.08, src: { skyL: 0.34, skyR: 0.34, frontC: 0.1, village: 0.2, screen: 0.4 }, tint: { frontC: '#9ab4ff', village: '#a9c0ff', skyL: '#6c8cff', skyR: '#6c8cff' } }),
  changeNight: L({ sky: 0.6, amb: ['#3a54b0', 0.17], key: ['#8fa8ff', 0.045], rim: ['#7d98ff', 0.25], fog: 0.08, src: { skyL: 0.3, skyR: 0.3, frontC: 0.1, moon: 0.2, screen: 0.4 }, tint: { frontC: '#8aa4ff', skyL: '#4c6cff', skyR: '#4c6cff' } }),
  // Thursday, half past seven: the sun just over the roofs
  morning: L({ src: { sun: 0.86, frontC: 0.22 }, tint: { sun: '#ffe6bc', village: '#ffe8c0' }, rig: { e2: [0.1, '#ffdca4', 'down'] } }, DAY),
  day: DAY,
  chorus: L({ amb: ['#c8dcf0', 0.46], src: { sun: 1.05, frontL: 0.26, frontC: 0.3, frontR: 0.26, village: 0.7 }, rig: { e2: [0.24, '#ffd98a', 'down'], e3: [0.2, '#8fd0ff', 'down'], fohm: [0.1, '#fff0d0', 'down'] } }, DAY),
  finish: L({ amb: ['#d4e2f0', 0.48], src: { sun: 1.1, frontL: 0.3, frontC: 0.34, frontR: 0.3, village: 0.76, skyL: 0.34, skyR: 0.34 }, rig: { e2: [0.32, '#ffcf6e', 'fanA'], e3: [0.28, '#8fd0ff', 'fanB'], e4: [0.22, '#ffe6b0', 'down'], fohm: [0.14, '#fff0d0', 'down'] } }, DAY),
  mabelAlone: L({ sky: 0.5, amb: ['#6f8fb8', 0.2], src: { sun: 0.24, frontL: 0.05, frontC: 0.08, frontR: 0.05, village: 0.24, skyL: 0.2, skyR: 0.2 }, rig: { e2: [0, '#ffe9c8'], e3: [0.08, '#7fa8ff', 'down'] }, spot: { Mabel: 0.95 } }, DAY),
  // the tea shop
  shop: SHOP,
  shopSong: L({ amb: ['#a08a78', 0.13], src: { shopFace: 0.72, shopLamp: 0.8, shopWindow: 0.56, village: 0.2 }, rig: { e1: [0.14, '#ffc880', 'down'], e2: [0.1, '#ff9aa8', 'down'] }, spot: { Mabel: 0.32 } }, SHOP),
  shopChorus: L({ amb: ['#b09078', 0.15], src: { shopFace: 0.8, shopLamp: 0.92, shopWindow: 0.6, village: 0.24 }, rig: { e1: [0.24, '#ffc060', 'down'], e2: [0.2, '#ff7f96', 'fanA'], e3: [0.14, '#7fd0c8', 'down'] }, spot: { Mabel: 0.36 } }, SHOP),
  shopMap: L({ sky: 0.55, amb: ['#5a6a80', 0.1], src: { shopFace: 0.4, shopLamp: 0.6, shopWindow: 0.24, village: 0.1 }, tint: { shopWindow: '#8fb8ff' }, rig: { e1: [0.1, '#8fc0ff', 'down'] }, spot: { Mabel: 0.42 } }, SHOP),
  shopCold: L({ amb: ['#8a94a8', 0.13], src: { shopFace: 0.5, shopLamp: 0.4, shopWindow: 0.4 }, tint: { shopFace: '#f0ead8', shopWindow: '#dfeaff' } }, SHOP),
  colin: L({ sky: 0.75, amb: ['#8a6a68', 0.1], key: ['#ffd8b4', 0.05], src: { shopFace: 0.4, shopLamp: 0.62, shopWindow: 0.44, village: 0.12 }, tint: { shopWindow: '#ffc890' }, spot: { Colin: 0.62 } }, SHOP),
  colinBrass: L({ amb: ['#a07a58', 0.14], src: { watchers: 0.7, shopFace: 0.56, shopLamp: 0.84, shopWindow: 0.62, village: 0.26 }, tint: { shopWindow: '#ffbe70' }, rig: { e1: [0.26, '#ffb84a', 'fanA'], e2: [0.22, '#ff8a5a', 'fanB'] }, spot: { Colin: 0.6 } }, SHOP),
  colinBig: L({ amb: ['#a8785c', 0.16], src: { watchers: 0.8, shopFace: 0.6, shopLamp: 0.88, shopWindow: 0.66, village: 0.34 }, tint: { shopWindow: '#ffb464' }, rig: { e1: [0.3, '#ffb84a', 'down'], e2: [0.28, '#ff6f7e', 'fanA'], e3: [0.2, '#ffd890', 'down'] }, spot: { Colin: 0.66 } }, SHOP),
  // the hall, and the shop beside it
  split: L({ src: { hallTubes: 0.62, hallFace: 0.4, splitLamp: 0.5, splitFace: 0.22 } }, HALL),
  splitHall: L({ src: { hallTubes: 0.72, hallFace: 0.46, splitLamp: 0.3, splitFace: 0.08, hallSide: 0.12 }, rig: { e1: [0.14, '#dff0e2', 'down'], e2: [0.1, '#6fc4ff', 'down'] } }, HALL),
  splitShop: L({ sky: 0.6, src: { hallTubes: 0.22, hallFace: 0.12, splitLamp: 0.8, splitFace: 0.6 }, spot: { Mabel: 0.3 } }, HALL),
  splitBoth: L({ sky: 0.75, amb: ['#9aa098', 0.15], src: { hallTubes: 0.72, hallFace: 0.46, splitLamp: 0.76, splitFace: 0.5, hallSide: 0.26, hallBack: 0.24 }, tint: { hallSide: '#ff7ac0' }, rig: { e1: [0.22, '#ffd27a', 'down'], e2: [0.22, '#4fb4ff', 'fanA'], e3: [0.16, '#ff6fae', 'down'] } }, HALL),
  strut: L({ sky: 0.45, amb: ['#5a5a90', 0.13], src: { hallTubes: 0.36, hallFace: 0.32, splitLamp: 0.5, splitFace: 0.34, hallSide: 0.46, hallBack: 0.42 }, tint: { hallSide: '#ff5fae', hallBack: '#4f8cff' }, rig: { e1: [0.24, '#ffc24a', 'cross'], e2: [0.26, '#3fa0ff', 'fanA'], e3: [0.22, '#ff4f9e', 'fanB'] }, fog: 0.12 }, HALL),
  roof: L({ src: { moon: 0.5, frontC: 0.06 } }, NIGHT),
  hall: HALL,
  question: L({ sky: 0.7, amb: ['#6a7a80', 0.07], src: { kitchen: 0.2, hallTubes: 0.26, hallFace: 0.22, hallLamp: 1.15 } }, HALL),
  mambo: L({ sky: 0.7, amb: ['#8a7a68', 0.12], src: { kitchen: 0.24, hallTubes: 0.4, hallFace: 0.4, hallLamp: 0.8, hallSide: 0.44, hallBack: 0.26 }, rig: { e1: [0.22, '#ffc04a', 'down'], e2: [0.2, '#ff6a3a', 'fanA'] }, fog: 0.08 }, HALL),
  mamboBig: L({ amb: ['#a08058', 0.15], src: { kitchen: 0.24, hallTubes: 0.46, hallFace: 0.48, hallLamp: 0.8, hallSide: 0.6, hallBack: 0.44 }, tint: { hallBack: '#ff4f7a' }, rig: { e1: [0.3, '#ffc04a', 'cross'], e2: [0.3, '#ff5a2a', 'fanA'], e3: [0.24, '#30c0b0', 'fanB'] }, fog: 0.1 }, HALL),
  mamboQuiet: L({ sky: 0.4, amb: ['#5a4a60', 0.09], src: { kitchen: 0.12, hallTubes: 0.12, hallFace: 0.2, hallLamp: 1.1, hallSide: 0.3 }, rig: { e2: [0.14, '#ff6a3a', 'fanB'] }, fog: 0.1 }, HALL),
  hatch: L({ amb: ['#7a8a92', 0.09], src: { kitchen: 0.62, hallTubes: 0.4, hallFace: 0.26, hallLamp: 0.66 }, spot: { Mabel: 0.6 } }, HALL),
  hush: L({ sky: 0.6, amb: ['#55709a', 0.09], src: { kitchen: 0.4, hallTubes: 0.18, hallFace: 0.2, hallLamp: 0.5, hallBack: 0.2 }, spot: { Mabel: 0.55 } }, HALL),
  ballad: L({ sky: 0.5, amb: ['#46609a', 0.09], src: { hallTubes: 0.1, hallFace: 0.16, hallLamp: 0.36, hallBack: 0.36, hallSide: 0.1 }, tint: { hallSide: '#8fa8ff' }, rig: { e2: [0.08, '#5f86ff', 'down'] }, spot: { Mabel: 0.8 } }, HALL),
  strange: L({ sky: 0.4, amb: ['#46407a', 0.1], src: { hallTubes: 0.08, hallFace: 0.16, hallLamp: 0.3, hallSide: 0.42, hallBack: 0.56 }, tint: { hallSide: '#5fffb0', hallBack: '#a04fff' }, rig: { e1: [0.16, '#9a5fff', 'fanB'], e2: [0.18, '#40d890', 'cross'] }, spot: { Mabel: 0.66 }, fog: 0.16 }, HALL),
  court: L({ sky: 0.4, amb: ['#5a3a3a', 0.1], src: { hallTubes: 0.06, hallFace: 0.32, hallLamp: 0.7, hallSide: 0.52, hallBack: 0.5 }, tint: { hallSide: '#ffb04a', hallBack: '#ff3f4a' }, rig: { e1: [0.2, '#ffd07a', 'down'], e2: [0.24, '#ff3a3a', 'fanA'] }, spot: { Mabel: 0.36, Crisp: 0.4 }, fog: 0.14 }, HALL),
  storm: L({ sky: 0.6, amb: ['#3a4a90', 0.12], src: { hallFace: 0.3, hallLamp: 0.3, hallSide: 0.68, hallBack: 0.75 }, tint: { hallSide: '#ff5a2a', hallBack: '#4a7cff' }, rig: { e1: [0.28, '#ff7a3a', 'cross'], e2: [0.34, '#3f7cff', 'fanA'], e3: [0.28, '#ffffff', 'fanB'] }, spot: { Mabel: 0.72 }, fog: 0.2 }, HALL),
  small: L({ sky: 0.35, amb: ['#3a4a78', 0.07], src: { hallFace: 0.06, hallLamp: 0.8, hallBack: 0.16 }, spot: { Mabel: 0.5 } }, HALL),
  chair: L({ sky: 0.25, amb: ['#3a4a78', 0.05], src: { hallLamp: 0.85 } }, HALL),
  // the clipboard
  busLight: L({ src: { busStop: 0.5, sun: 0.8 }, spot: {} }, DAY),
  clipVerse: L({ sky: 0.6, amb: ['#7f98b8', 0.22], src: { sun: 0.3, frontL: 0.06, frontC: 0.1, frontR: 0.06, village: 0.3, skyL: 0.34, skyR: 0.34 }, rig: { e2: [0.1, '#a8c4ff', 'down'], e3: [0.1, '#a8c4ff', 'down'] }, spot: { Crisp: 1.25 } }, DAY),
  clipChorus: L({ sky: 0.7, amb: ['#9aa0b8', 0.28], src: { sun: 0.46, frontL: 0.14, frontC: 0.18, frontR: 0.14, village: 0.4, skyL: 0.4, skyR: 0.4 }, tint: { skyL: '#ff6a5a', skyR: '#6fa8ff' }, rig: { e1: [0.22, '#ffffff', 'cross'], e2: [0.3, '#ff3a3a', 'fanA'], e3: [0.26, '#ffd23f', 'fanB'], e4: [0.18, '#ff3a3a', 'down'] }, spot: { Crisp: 1.2 }, fog: 0.08 }, DAY),
  clipBridge: L({ sky: 0.36, amb: ['#4a5a88', 0.15], src: { sun: 0.1, frontC: 0.05, village: 0.14, skyL: 0.3, skyR: 0.3 }, rig: { e2: [0.14, '#6f8cff', 'fanB'], e3: [0.1, '#ff3a3a', 'down'] }, spot: { Crisp: 1.3 }, fog: 0.1 }, DAY),
  clipFreeze: L({ sky: 0.6, amb: ['#8fa4c8', 0.22], src: { sun: 0.3, frontC: 0.1, village: 0.3, skyL: 0.3, skyR: 0.3 }, spot: { Crisp: 1.35 } }, DAY),
  // the fete
  fete: L({ amb: ['#c4d8ea', 0.44], src: { sun: 1.02, village: 0.56 }, rig: { e1: [0.1, '#fff0c8', 'down'], e2: [0.12, '#ffe9c8', 'down'] } }, DAY),
  feteGroove: L({ sky: 0.8, amb: ['#b8c4d8', 0.36], src: { sun: 0.8, frontC: 0.26, village: 0.46 }, rig: { e1: [0.22, '#ffd24a', 'down'], e2: [0.26, '#ff5a6a', 'fanA'], e3: [0.24, '#3fb8ff', 'fanB'] }, fog: 0.06 }, DAY),
  feteHook: L({ sky: 0.9, amb: ['#c8c8dc', 0.4], src: { sun: 0.9, frontL: 0.26, frontC: 0.3, frontR: 0.26, village: 0.54 }, rig: { e1: [0.32, '#ffd24a', 'cross'], e2: [0.36, '#ff4a5a', 'fanA'], e3: [0.34, '#2fb0ff', 'fanB'], e4: [0.28, '#5fd86a', 'down'], fohm: [0.12, '#fff0c8', 'down'] }, fog: 0.07 }, DAY),
  feteTalk: L({ sky: 0.6, amb: ['#8fa0b8', 0.26], src: { sun: 0.4, frontC: 0.16, village: 0.26 }, rig: { e2: [0.14, '#6f8cff', 'down'] }, spot: { Crisp: 0.6 } }, DAY),
  feteSad: L({ sky: 0.75, amb: ['#a8b8c8', 0.34], src: { sun: 0.5, frontC: 0.2, village: 0.36 }, tint: { sun: '#e8eaf0', village: '#e0e4ea' }, rig: { e2: [0.05, '#dfe8f4', 'down'] } }, DAY),
  // twenty years a fool
  packing: L({ amb: ['#8a90a0', 0.12], src: { shopFace: 0.46, shopLamp: 0.4, shopWindow: 0.62 }, tint: { shopWindow: '#fff0d0' } }, SHOP),
  fool: L({ sky: 0.42, amb: ['#5a6a90', 0.09], src: { shopFace: 0.24, shopLamp: 0.4, shopWindow: 0.5, village: 0.08 }, tint: { shopWindow: '#ffe2b4' }, spot: { Mabel: 0.6 } }, SHOP),
  foolBig: L({ sky: 0.6, amb: ['#6a7098', 0.11], src: { shopFace: 0.32, shopLamp: 0.5, shopWindow: 0.66, village: 0.16, skyL: 0.2, skyR: 0.2 }, tint: { shopWindow: '#ffd898' }, rig: { e2: [0.16, '#7f9cff', 'down'], e3: [0.12, '#ffc890', 'down'] }, spot: { Mabel: 0.72 } }, SHOP),
  foolHush: L({ sky: 0.28, amb: ['#46567e', 0.07], src: { shopFace: 0.12, shopLamp: 0.3, shopWindow: 0.36, village: 0.05 }, spot: { Mabel: 0.6 } }, SHOP),
  foolTwo: L({ sky: 0.7, amb: ['#7a7a98', 0.13], src: { shopFace: 0.36, shopLamp: 0.56, shopWindow: 0.74, village: 0.22, skyL: 0.24, skyR: 0.24 }, tint: { shopWindow: '#ffcf86' }, rig: { e2: [0.22, '#8fa8ff', 'fanB'], e3: [0.18, '#ffbf7a', 'down'] }, spot: { Mabel: 0.72, Colin: 0.45 } }, SHOP),
  // the garden and the club
  garden: L({ amb: ['#c09a80', 0.24], key: ['#ffdca8', 0.05], rim: ['#ffc070', 0.24], fog: 0.08, src: { tops: 0.3, sunLow: 1.05, gardenFace: 0.44, village: 0.34, skyR: 0.16 }, tint: { village: '#ffc27a', tops: '#ffc27a' } }),
  club: CLUB,
  clubChorus: L({ amb: ['#3a2468', 0.16], src: { clubL: 0.9, clubR: 0.64, clubBack: 0.7, gardenFace: 0.36, frontC: 0.26 }, rig: { e1: [0.22, '#ffd27a', 'cross'], e2: [0.32, '#7a3cff', 'fanA'], e3: [0.34, '#ff3f9a', 'fanB'], e4: [0.24, '#3f8cff', 'down'] }, ball: 1 }, CLUB),
  clubVerse: L({ src: { clubL: 0.5, clubR: 0.4, clubBack: 0.42, gardenFace: 0.26 }, ball: 0.5, spot: { Dot: 0.85 } }, CLUB),
  clubFile: L({ src: { clubL: 0.3, clubR: 0.26, clubBack: 0.3, gardenFace: 0.42 }, ball: 0.3, spot: { Dot: 0.9 } }, CLUB),
  clubFade: L({ sky: 0.34, amb: ['#5a3c60', 0.15], src: { clubL: 0.5, clubR: 0.45, clubBack: 0.4, sunLow: 0.24, gardenFace: 0.32 }, ball: 0.5, spot: { Dot: 0.45, Mabel: 0.4 } }, CLUB),
  // the fete after dark
  dusk: FETEN,
  heart: L({ sky: 0.8, amb: ['#28305e', 0.1], src: { bulbsL: 0.36, bulbsC: 0.42, bulbsR: 0.36, moon: 0.26, frontC: 0.1 }, spot: { Crisp: 0.6 } }, FETEN),
  recVerse: L({ sky: 0.8, src: { bulbsL: 0.52, bulbsC: 0.52, bulbsR: 0.52, frontC: 0.12 }, rig: { e2: [0.18, '#3f6cff', 'down'], e3: [0.16, '#ff5fae', 'down'] }, spot: { Crisp: 0.8 } }, FETEN),
  recChorus: L({ amb: ['#40408c', 0.13], src: { bulbsL: 0.8, bulbsC: 0.74, bulbsR: 0.8, frontC: 0.15, moon: 0.44 }, rig: { e1: [0.26, '#ffd24a', 'cross'], e2: [0.36, '#3f8cff', 'fanA'], e3: [0.34, '#ff4fa8', 'fanB'], e4: [0.26, '#40d8c0', 'down'] }, spot: { Crisp: 0.7 }, fog: 0.16 }, FETEN),
  sketch: L({ amb: ['#c8c8c8', 0.3], key: ['#ffffff', 0.05], rim: ['#ffffff', 0.3], src: { bulbsL: 0.12, bulbsC: 0.12, bulbsR: 0.12, frontL: 0.3, frontC: 0.42, frontR: 0.3, moon: 0.5, village: 0.2 }, tint: { frontL: '#ffffff', frontC: '#ffffff', frontR: '#ffffff', moon: '#ffffff', village: '#ffffff', bulbsL: '#ffffff', bulbsC: '#ffffff', bulbsR: '#ffffff' }, rig: { e2: [0.2, '#ffffff', 'cross'] }, spot: { Crisp: 0.5 }, fog: 0.05 }, FETEN),
  phone: L({ sky: 0.8, amb: ['#26305c', 0.11], src: { bulbsL: 0.34, bulbsC: 0.34, bulbsR: 0.34, moon: 0.4, frontC: 0.16 }, tint: { frontC: '#cfdcff' }, spot: { Crisp: 0.5 } }, FETEN),
  oneMan: L({ sky: 0.7, amb: ['#26305c', 0.09], src: { bulbsL: 0.26, bulbsC: 0.3, bulbsR: 0.26, moon: 0.4, frontC: 0.08 }, spot: { Colin: 0.8 } }, FETEN),
  // Sunday
  early: L({ amb: ['#c0cbd8', 0.36], src: { sun: 0.7, frontC: 0.22, village: 0.5 }, tint: { sun: '#ffd49a', village: '#ffdcae' } }, DAY),
  stamps: L({ sky: 0.62, amb: ['#7f90b0', 0.22], src: { sun: 0.4, frontC: 0.14, village: 0.28, skyL: 0.34, skyR: 0.34 }, tint: { sun: '#ffd49a' }, rig: { e2: [0.24, '#ff9a3a', 'down'], e3: [0.2, '#ff9a3a', 'down'] }, spot: { Colin: 0.8 } }, DAY),
  finchAll: L({ amb: ['#a8b0c4', 0.34], src: { sun: 0.8, frontL: 0.24, frontC: 0.3, frontR: 0.24, village: 0.5, skyL: 0.36, skyR: 0.36 }, tint: { sun: '#ffd49a' }, rig: { e1: [0.3, '#ffd27a', 'cross'], e2: [0.4, '#ff7a2a', 'fanA'], e3: [0.36, '#ffb03a', 'fanB'], e4: [0.3, '#ff5a3a', 'down'], fohm: [0.14, '#fff0d0', 'down'] }, fog: 0.08 }, DAY),
  faces: L({ src: { sun: 0.88, frontC: 0.28 } }, DAY),
  secret: L({ sky: 0.85, amb: ['#a8bcd8', 0.32], src: { sun: 0.7, frontC: 0.2, village: 0.48 }, tint: { sun: '#ffe0a8' }, rig: { e2: [0.1, '#ffd08a', 'down'] }, spot: { Mabel: 0.3, Colin: 0.3 } }, DAY),
  climb: L({ amb: ['#b8c4dc', 0.38], src: { sun: 0.86, frontL: 0.22, frontC: 0.26, frontR: 0.22, village: 0.58 }, tint: { sun: '#ffdca0' }, rig: { e2: [0.26, '#ffc05a', 'fanB'], e3: [0.24, '#7fc4ff', 'down'] } }, DAY),
  kiss: L({ sky: 0.7, amb: ['#b098a8', 0.3], src: { sun: 0.6, frontC: 0.16, village: 0.5 }, tint: { sun: '#ffcf90', village: '#ffc890' }, rig: { e2: [0.24, '#ff7f9a', 'fanB'], e3: [0.22, '#ffc05a', 'down'] }, spot: { Mabel: 0.55, Colin: 0.55 } }, DAY),
  atLast: L({ amb: ['#d0d8e8', 0.46], src: { sun: 1.02, frontL: 0.32, frontC: 0.36, frontR: 0.32, village: 0.7, skyL: 0.36, skyR: 0.36 }, tint: { sun: '#ffe0a4' }, rig: { e1: [0.34, '#ffd27a', 'cross'], e2: [0.44, '#ffb03a', 'fanA'], e3: [0.42, '#ff6f9a', 'fanB'], e4: [0.34, '#5fc0ff', 'down'], fohm: [0.16, '#fff0d0', 'down'] }, fog: 0.07 }, DAY),
};
/* ---- THE CUES: per scene, [when, look, fade, beat?]. `when`: seconds of the scene; 'name' or 'name+2': a cue of show.json; '@section', '@section+4',
   '@section#2' (the second of that name): the song's; '@' alone its first downbeat; '$' its end. beat: { k: depth, every: beats, col: [colours the rig's groups step through] } */
const B = (k, every = 1, col = null) => ({ k, every, col });
const PARTY = ['#ff4a5a', '#ffd24a', '#2fb0ff', '#5fd86a'], WARM = ['#ffb03a', '#ff7a4a', '#ffd27a'], COOL = ['#3f8cff', '#ff4fa8', '#40d8c0'];
export const CUES = {
  'wks-prologue': [[0, 'login', 0.6], [40.8, 'loginRed', 0.5], ['title', 'titleCard', 0.4]],
  'wks-code': [['loginOut', 'code', 2.8], ['band', 'codeBand', 0.4]],
  'wks-a1-s1': [[0, 'morning', 2.4], ['@verse 1', 'morning', 1, B(0.12, 4)], ['@chorus 1', 'chorus', 0.8, B(0.2, 2, WARM)], ['@break', 'day', 1], ['@verse 3', 'morning', 1.5, B(0.12, 4)], ['@chorus 2', 'chorus', 0.8, B(0.2, 2, WARM)], ['@the greeting', 'day', 2, B(0.1, 4)], ['@verse 4', 'mabelAlone', 1.6], ['@chorus 3', 'chorus', 0.8, B(0.22, 2, WARM)], ['@greeting 2', 'day', 1.6, B(0.12, 4)], ['@build', 'chorus', 6, B(0.2, 2, WARM)], ['@big finish', 'finish', 0.7, B(0.2, 2, WARM)], ['$', 'day', 3]],
  'wks-a1-s2': [[0, 'shop', 2.5], ['@', 'shopSong', 3, B(0.1, 2)], ['@chorus 1', 'shopChorus', 0.8, B(0.18, 1, WARM)], ['@riff', 'shopSong', 1], ['@verse 2', 'shopMap', 1.6], ['@chorus 2', 'shopChorus', 0.8, B(0.18, 1, WARM)], ['$', 'shop', 3], ['teapot', 'shopCold', 2], ['shutters', 'shop', 1.5]],
  'wks-a1-s3': [[0, 'split', 2.5], ['@intro', 'splitHall', 2, B(0.12, 2)], ['@chorus 1', 'splitBoth', 0.8, B(0.2, 1, COOL)], ['@verse 2', 'splitShop', 1.4, B(0.08, 2)], ['@chorus 2', 'splitBoth', 0.8, B(0.2, 1, COOL)], ['@the middle', 'splitShop', 2], ['@verse 3', 'splitHall', 1.2, B(0.14, 2)], ['@chorus 3', 'splitBoth', 0.8, B(0.22, 1, COOL)], ['@strut 1', 'strut', 1, B(0.24, 1, COOL)], ['@strut 3', 'splitBoth', 2, B(0.2, 1, COOL)], ['@strut 4 and fade', 'strut', 3, B(0.16, 1, COOL)], ['$', 'split', 1.2], ['roof', 'roof', 3]],
  'wks-a1-s4': [[0, 'day', 2.5], ['bus', 'busLight', 3], ['crisp', 'clipFreeze', 1.2], ['@verse 1', 'clipVerse', 0.5, B(0.12, 2)], ['@pre-chorus 1b', 'clipBridge', 3, B(0.14, 2)], ['@chorus 1', 'clipChorus', 0.25, B(0.24, 1, ['#ff3a3a', '#ffd23f', '#ffffff'])], ['@verse 2', 'clipVerse', 0.6, B(0.12, 2)], ['@pre-chorus 2b', 'clipBridge', 3, B(0.14, 2)], ['@chorus 2', 'clipChorus', 0.25, B(0.24, 1, ['#ff3a3a', '#ffd23f', '#ffffff'])], ['@bridge', 'clipBridge', 0.8, B(0.16, 1)], ['@final chorus, pass 1', 'clipChorus', 0.25, B(0.26, 1, ['#ff3a3a', '#ffd23f', '#ffffff'])], ['@last hit', 'clipFreeze', 0.15], ['$+4', 'day', 4]],
  'wks-a1-s5': [[0, 'shopCold', 2.5], ['earmuffs', 'shop', 3], ['@', 'colin', 3], ['@the brass', 'colinBrass', 0.5, B(0.18, 1, WARM)], ['@chorus 1', 'colinBig', 0.8, B(0.2, 1, WARM)], ['@verse 3 (up to G)', 'colin', 2.5], ['@the brass again', 'colinBrass', 0.5, B(0.18, 1, WARM)], ['@chorus 2', 'colinBig', 0.8, B(0.2, 1, WARM)], ['@chorus 3 and finish', 'colinBig', 2, B(0.24, 1, WARM)], ['$-1.5', 'shop', 0.6]],
  'wks-a1-s6': [[0, 'question', 2.5], ['@drums: Crisp speaks', 'question', 1, B(0.1, 2)], ['@verse 1, band in', 'mambo', 1, B(0.16, 2, WARM)], ['@chorus 1', 'mamboBig', 0.6, B(0.22, 2, PARTY)], ['@the horns', 'mambo', 1, B(0.2, 2, WARM)], ['@verse 2', 'mambo', 1, B(0.16, 2)], ['@chorus 2', 'mamboBig', 0.6, B(0.22, 2, PARTY)], ['@the horns again', 'mamboBig', 1, B(0.24, 2, PARTY)], ['@quiet trumpet', 'mamboQuiet', 1], ['@final chorus', 'mamboBig', 0.4, B(0.26, 2, PARTY)], ['$', 'question', 0.5]],
  'wks-a1-s7': [[0, 'question', 1], ['hatch', 'hatch', 2], ['@the hush', 'hush', 4], ['@the ballad, first half', 'ballad', 5], ['@the guitar', 'strange', 5, B(0.12, 2)], ['@the courtroom', 'court', 1.2, B(0.16, 2, ['#ff3a3a', '#ffb04a'])], ['@the storm', 'storm', 0.5, B(0.24, 2, ['#3f7cff', '#ff7a3a'])], ['@the end', 'small', 6], ['$', 'chair', 4]],
  'wks-a2-entracte': [[0, 'interval', 0.1]],                    // (the house lights: finish(), off the same curve as the band's loudness)
  'wks-a2-s1': [[0, 'fete', 1], ['@', 'feteGroove', 2, B(0.16, 2, PARTY)], ['@the stalls, 1', 'fete', 1, B(0.16, 2, PARTY)], ['@the hook, 1', 'feteHook', 0.4, B(0.24, 1, PARTY)], ['@verse 2', 'feteGroove', 0.8, B(0.16, 2, PARTY)], ['@the stalls, 2', 'fete', 1, B(0.16, 2, PARTY)], ['@the hook, 2', 'feteHook', 0.4, B(0.24, 1, PARTY)], ['@the breakdown', 'feteTalk', 1.2, B(0.1, 2)], ['@the last groove', 'feteHook', 0.4, B(0.24, 1, PARTY)], ['@they drop out', 'feteSad', 28], ['$', 'feteSad', 2]],
  'wks-a2-s2': [[0, 'packing', 2.5], ['@', 'fool', 5], ['@chorus 1', 'foolBig', 3], ['@verse 2', 'fool', 4], ['@chorus 2', 'foolBig', 3], ['@bridge', 'fool', 4], ['@chorus 3 (hushed)', 'foolHush', 3], ['@chorus 4 (full)', 'foolTwo', 2.5], ['@tag and piano ending', 'fool', 8], ['$+3', 'packing', 3]],
  'wks-a2-s3': [[0, 'garden', 3], ['@', 'club', 14], ['@opening half-chorus', 'club', 2, B(0.12, 2)], ['@verse 1', 'clubVerse', 2, B(0.08, 2)], ['@chorus 1', 'clubChorus', 0.8, B(0.2, 1, ['#7a3cff', '#ff3f9a', '#3f8cff'])], ['@verse 2', 'clubFile', 2], ['@chorus 2', 'clubChorus', 0.8, B(0.2, 1, ['#7a3cff', '#ff3f9a', '#3f8cff'])], ['@fade', 'clubFade', 20, B(0.12, 1)], ['$', 'garden', 5]],
  'wks-a2-s4': [[0, 'dusk', 3], ['@-14', 'heart', 5], ['@', 'heart', 2, B(0.12, 2)], ['@verse 1', 'recVerse', 1.2, B(0.14, 2)], ['@chorus 1', 'recChorus', 3, B(0.2, 2, COOL)], ['@verse 2', 'recVerse', 1.2, B(0.14, 2)], ['@chorus 2', 'recChorus', 2, B(0.22, 2, COOL)], ['@the dance: middle section, breakdown, tune+17', 'sketch', 0.5], ['@the dance: middle section, breakdown, tune+28', 'recChorus', 0.6, B(0.22, 2, COOL)], ['@verse 3', 'recVerse', 1.2, B(0.14, 2)], ['@chorus 3', 'recChorus', 2, B(0.24, 2, COOL)], ['$', 'dusk', 4], ['phone', 'phone', 2], ['phone+76', 'oneMan', 2]],
  'wks-a2-s5': [[0, 'early', 3], ['@', 'stamps', 1, B(0.2, 2)], ['@chorus 1', 'finchAll', 0.6, B(0.2, 2)], ['@verse 2', 'stamps', 0.8, B(0.2, 2)], ['@chorus 2', 'finchAll', 0.6, B(0.2, 2)], ['@verse 3', 'stamps', 0.8, B(0.2, 2)], ['@last choruses', 'finchAll', 0.6, B(0.24, 1, WARM)], ['@guitar', 'finchAll', 0.4, B(0.28, 1, WARM)], ['$', 'early', 1.5]],
  'wks-a2-s6': [[0, 'faces', 3], ['@', 'secret', 4], ['@band', 'climb', 2, B(0.12, 2)], ['@verse 2', 'secret', 2], ['@the climb 1', 'climb', 4, B(0.14, 2)], ['@verse 3', 'secret', 2.5], ['@the climb 2', 'climb', 4, B(0.16, 2)], ['@guitar: COLIN!', 'kiss', 1.2], ['@chorus, at last', 'atLast', 0.4, B(0.24, 1, ['#ffb03a', '#ff6f9a', '#5fc0ff'])], ['$-0.6', 'dark', 0.12]],
  'wks-epilogue': [[0, 'loginAll', 2], ['granted-1', 'loginWin', 0.5], ['question', 'loginAll', 1.5], ['no+2.2', 'dark', 0.15]],
  'wks-bows': [[0, 'atLast', 1.6, B(0.2, 1, ['#ffb03a', '#ff6f9a', '#5fc0ff'])], [54.5, 'faces', 3], [64.2, 'after', 1.8]],
};
// a cue's `when` in seconds of its scene (NaN: a name nobody knows, which the check reports)
export function whenOf(D, s, w) {
  if (typeof w === 'number') return w; const m = /^(@|\$)?(.*?)(#\d+)?([+-][\d.]+)?$/.exec(w), off = +(m[4] || 0), song = s.songId && D.songs.get(s.songId);
  if (m[1] === '$') return s.song + s.songSeconds + off;
  if (m[1] === '@') { if (!song) return NaN; if (!m[2]) return s.song + song.sections[0][0] + off; const n = +(m[3] || '#1').slice(1), q = song.sections.filter(x => x[1] === m[2])[n - 1]; return q ? s.song + q[0] + off : NaN; }
  return s.cues && s.cues[m[2]] !== undefined ? s.cues[m[2]] + off : NaN;
}
function cuesOf(D, seg) {
  if (seg.cues) return seg.cues; const s = seg.scene; let c;
  if (seg.k === 'open') c = [[-9, 'house', 0], [0.3, 'dark', 6]];
  else if (seg.k === 'change') { const dark = s.id === 'wks-a2-s6', night = /evening|night|dusk/.test(s.sky) && s.id !== 'wks-a1-s3'; c = dark ? [[0, 'dark', 0]] : [[0, night || s.id === 'wks-a1-s3' ? 'changeNight' : 'change', 1.8]]; }
  else if (seg.k === 'close') c = [[5.5, 'interval', 3]];
  else if (seg.k === 'interval') c = [[0, 'interval', 2]];
  else if (seg.k === 'after') c = [[0, 'after', 0.5]];
  else c = (CUES[s.id] || [[0, 'day', 2]]).map(q => [whenOf(D, s, q[0]), q[1], q[2], q[3]]);
  return seg.cues = c;
}
const FLAT = new Map();
function flat(name) {
  let f = FLAT.get(name); if (f) return f; const o = LOOKS[name] || DARK, ck = v => rgb(v[0]).map(c => c * v[1]);
  f = { name, amb: ck(o.amb), key: ck(o.key), rim: ck(o.rim), fog: o.fog, house: o.house, work: o.work, bloom: o.bloom, gloss: o.gloss, ball: o.ball, sky: name === 'dark' ? 0 : o.sky, glow: name === 'dark' ? 0 : o.glow, src: {}, rig: {}, spot: Object.assign({}, o.spot) };
  for (const [k, v] of Object.entries(o.src)) if (v > 0) f.src[k] = rgb(o.tint[k] || SRC[k].col).map(c => c * v);
  for (const [g, [lv, col, foc]] of Object.entries(o.rig)) if (lv > 0) RIG[g].forEach((ch, i) => { f.rig[ch] = { l: lv, c: rgb(col), f: foc ? FOCUS[foc](g, i) : null, g }; });
  FLAT.set(name, f); return f;
}
const mx = (a, b, k) => a + (b - a) * k, mix3 = (a, b, k) => [mx(a[0], b[0], k), mx(a[1], b[1], k), mx(a[2], b[2], k)], Z3 = [0, 0, 0];
function blend(a, b, k) {
  const o = { name: k < 0.5 ? a.name : b.name, exposure: 1, src: {}, rig: {}, spot: {} };
  for (const x of ['amb', 'key', 'rim']) o[x] = mix3(a[x], b[x], k); for (const x of ['fog', 'house', 'work', 'bloom', 'gloss', 'ball', 'sky', 'glow']) o[x] = mx(a[x], b[x], k);
  for (const s of new Set([...Object.keys(a.src), ...Object.keys(b.src)])) o.src[s] = mix3(a.src[s] || Z3, b.src[s] || Z3, k);
  for (const s of new Set([...Object.keys(a.spot), ...Object.keys(b.spot)])) o.spot[s] = mx(a.spot[s] || 0, b.spot[s] || 0, k);
  for (const c of new Set([...Object.keys(a.rig), ...Object.keys(b.rig)])) { const p = a.rig[c], q = b.rig[c]; o.rig[c] = { l: mx(p ? p.l : 0, q ? q.l : 0, k), c: p && q ? mix3(p.c, q.c, k) : (q || p).c, f: q && q.f && (k > 0.02 || !p) ? q.f : p ? p.f : null, g: (q || p).g }; }
  return o;
}

function endLook(D, i) { for (; i >= 0; i--) { const c = cuesOf(D, D.segs[i]); if (c.length) return c[c.length - 1][1]; } return 'house'; }
/* THE LIGHT AT P (pure). o.where(who) → [x, y, z] of somebody on the stage now (the company), for the followspots; without it they fall on the
   middle of the place the scene plays. */
const PLACE = { green: [0, 0, 2.6], shop: [0.4, 0, 2.2], split: [-5.6, 0, 2.2], hall: [1.4, 0, 2.3], busstop: [-1.5, 0, 2.2], fete: [0, 0, 2.4], fetenight: [0, 0, 2.4], garden: [2.0, 0, 2.2], login: [0, 0, -1.6], interval: [0, 0, 2] };
export function lightAt(D, P, opt = {}) {
  const { seg, t, top } = at(D, P); if (top) return finish(blend(flat('house'), flat('house'), 1), null, 0, null, D, opt);
  const cs = cuesOf(D, seg); let prev = flat(endLook(D, seg.i - 1)), cur = null, beat = null, bk = 0, was = null;
  for (const [a, name, fade, bt] of cs) { if (!(a <= t)) continue; const k = fade > 0 ? sm((t - a) / fade) : 1; cur = blend(cur || prev, flat(name), k); was = beat; beat = bt || null; bk = k; }
  if (!cur) cur = blend(prev, prev, 1);
  return finish(cur, seg, t, beat ? { ...beat, k: beat.k * (was ? 1 : bk) } : was ? { ...was, k: was.k * (1 - bk) } : null, D, opt);
}
function finish(o, seg, t, beat, D, opt) {
  o.extra = []; o.pulse = 1; if (!seg) { sweep(o, null, 0, D, opt); return o; } const s = seg.scene, id = s && s.id, song = s && s.songId && D.songs.get(s.songId), x = song ? t - s.song : 0;
  const mul = (k, f) => { if (o.src[k]) o.src[k] = o.src[k].map(v => v * f); };
  // THE BEAT: the rig's groups breathe on it and step through the colours, a group behind the next; the soft sources only a third as much
  if (beat && beat.k > 0.001 && (seg.k === 'bows' || (song && x > 0 && x < s.songSeconds))) {
    const g = seg.k === 'bows' ? D.bow.song : song, y = seg.k === 'bows' ? D.bow.from + t - 0.6 : x, q = barAt(g, y) * g.beats / beat.every, n = Math.floor(q + 1e-6), ph = q - n, e = ph < 0.1 ? sm(ph / 0.1) : Math.pow(1 - (ph - 0.1) / 0.9, 1.7), f = 1 - beat.k + 2 * beat.k * e * 0.8, fs = 1 - beat.k * 0.3 + beat.k * 0.5 * e, slow = Math.floor(q * beat.every / g.beats / 2);
    const names = ['e1', 'e2', 'e3', 'e4'];
    for (const r of Object.values(o.rig)) { r.l *= f; if (beat.col && names.includes(r.g)) { const i = names.indexOf(r.g), C = beat.col, a = rgb(C[(((slow + i) % C.length) + C.length) % C.length]), b = rgb(C[(((slow + i - 1) % C.length) + C.length) % C.length]), u = q * beat.every / g.beats / 2 - slow; r.c = mix3(b, a, sm(u / 0.12)); } }
    for (const k of ['village', 'skyL', 'skyR', 'clubL', 'clubR', 'clubBack', 'hallSide', 'hallBack', 'shopWindow', 'bulbsL', 'bulbsC', 'bulbsR']) mul(k, fs);
    o.pulse = fs; o.beat = e * beat.k;
  }
  // the house lights of the Entr'acte: the curve the band's loudness is on; the light behind the curtain waits for the beat it goes up on
  if (seg.k === 'entracte') { const E = D.entr, h = houseEnt(E, t), up = ramp(t, E.lift - 0.1, E.lift + 2.2), a = blend(flat('dark'), flat('interval'), h), b = blend(a, flat('fete'), up); b.extra = []; b.pulse = 1; b.house = 0.92 * h; return spots(b, s, opt); }
  sweep(o, seg, t, D, opt);
  if (id === 'wks-prologue' || id === 'wks-epilogue') { mul('screen', 0.93 + 0.07 * noise(t * 5, 3)); }
  if (id === 'wks-a1-s4' || id === 'wks-a2-s5') {              // the bus: its lamps come round the corner from the audience's right, and go
    const b = s.cues.bus, X = -13 + 6 * ramp(t, b, b + 9), g = s.cues.busGone, k = win(t, b - 1, b + 3, b + 9, b + 13) + (g ? win(t, g, g + 2, g + 5, g + 8) * 0.5 : 0);
    if (k > 0.004) o.extra.push({ pos: [X, 1.3, 2.2], aim: [X + 8, 0.7, 2.6], cone: 22, r: 15, c: rgb('#fff2d0').map(v => v * 0.6 * k), fall: 0.008, in: 'stage', id: 'bus' });
  }
  if (id === 'wks-a1-s7' && x > 0) { const Q = song.sections.find(q => q[1] === 'the storm')[0]; if (x > Q) mul('hallBack', 0.86 + 0.14 * noise(t * 1.6, 8)); }
  if (o.ball > 0.01) o.ballAt = { p: [2.0, 4.6, 2.8], c: rgb('#ffe6d8'), w: o.ball * 0.6, turn: t * 0.22 };
  return spots(o, s, opt);
}
/* THE GREEN LIGHTS OVER THE AUDIENCE (Jack, 30 December: "at the stat green lightsmove around randomly over the audiance"). Six of the moving heads over the front
   of the stage turn round and wander over the seats and the walls, each from one place picked by chance to the next: a soft pool where it falls, and
   its beam. From when the house opens; stronger as the login goes wrong; gone as the town is uncovered. opt.now: the running clock while the show is held. */
const seat = (i, n) => { const a = hash(i * 13.7 + n * 3.1), b = hash(i * 5.3 + n * 7.9 + 11), z = -7 - 25 * b; return [(a - 0.5) * (18 + 22 * b), a > 0.9 || a < 0.1 ? 4.5 : -0.9 + 0.13 * (-z - 7), z]; };
export function sweepAt(D, seg, t) { if (!seg) return 0.7; if (seg.k === 'open') return 0.7 + 0.2 * t / seg.dur; const id = seg.scene && seg.scene.id; if (seg.k !== 'scene') return 0; if (id === 'wks-prologue') return 0.9 + 0.15 * ramp(t, 20, 42) + 0.1 * ramp(t, seg.scene.cues.title, seg.scene.cues.title + 2); if (id === 'wks-code') return 1.15 * (1 - 0.6 * ramp(t, 4, 9)) * (1 - ramp(t, seg.dur - 6, seg.dur - 0.5)); return 0; }
function sweep(o, seg, t, D, opt) {
  const k = sweepAt(D, seg, t); if (k < 0.01) return; const now = opt.now ?? (seg ? seg.t0 + t : 0);
  RIG.e1.forEach((ch, i) => { const T = 3.4 + 1.7 * hash(i + 21), q = now / T + hash(i + 5) * 9, n = Math.floor(q), u = sm((q - n) / 0.86), a = seat(i, n), b = seat(i, n + 1), p = mix3(a, b, u), on = k * (0.72 + 0.28 * noise(now * 0.4, i + 30)), col = i % 3 === 1 ? '#8dff5a' : '#2dff78';
    o.extra.push({ pos: [rx('e1', i), 9.4, 1.2], aim: p, cone: 7.5, r: 48, c: rgb(col).map(v => v * 2.4 * on), fall: 0.0012, in: 'house', id: 'sweep' }); o.rig[ch] = { l: 0.42 * on, c: rgb(col), f: b, g: 'sweep', T: T * 0.86 }; });
}
function spots(o, s, opt) {
  for (const [who, k] of Object.entries(o.spot)) { if (k < 0.004) continue; const q = opt.where && opt.where(who), p = q || PLACE[(s && s.place) || 'green'], a = [p[0], q ? q[1] - 0.05 : 1.1, p[2]];   /* (the company's own answer is the chest, not the floor) */ o.extra.push({ pos: SPOT.house, aim: a, cone: SPOT.cone, r: SPOT.r, c: rgb(SPOT.col).map(v => v * k), fall: SPOT.fall, in: 'stage', id: 'spot ' + who }); }
  return o;
}
export function sourcesOf(o) {
  const out = [], push = (S, c) => { const w = Math.max(...c); if (w < 0.004) return; let d = null; if (S.aim) { const v = [S.aim[0] - S.pos[0], S.aim[1] - S.pos[1], S.aim[2] - S.pos[2]], n = Math.hypot(...v) || 1; d = [v[0] / n, v[1] / n, v[2] / n, Math.cos((S.cone || 30) * Math.PI / 180)]; } out.push({ p: S.pos, d, r: S.r, c, fall: S.fall, box: BOX[S.in || 'stage'], w, id: S.id }); };
  for (const [k, c] of Object.entries(o.src)) push(Object.assign({ id: k }, SRC[k]), c); for (const e of o.extra) push(e, e.c); return out.sort((a, b) => b.w - a.w);
}

// ---------------------------------------------------------------- THE STAND-INS: plain blocks where the plan puts things, until a module is merged
export function stubSet(ctx, D, which) {
  const { THREE } = ctx, group = new THREE.Group(), geos = [], mats = new Map(); group.name = `worst-kept secret: ${which} (stand-in)`;
  const mat = c => { if (!mats.has(c)) mats.set(c, new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 })); return mats.get(c); }, bx = (g, x, y, z, w, h, d, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c)); geos.push(m.geometry); m.position.set(x, y + h / 2, z); g.add(m); return m; }, G = {}, mk = k => { const g = G[k] = new THREE.Group(); g.name = k; group.add(g); return g; };
  if (which === 'outdoors') { let g = mk('all'); bx(g, 0, 0, 6.5, 18, 0.05, 10, 0x6f9a3e); bx(g, 0, 0, 11.8, 24, 10, 0.05, 0x86b8dc); for (const [x, h, c] of [[6, 3.6, 0xd9b777], [3, 3.2, 0xeee2c8], [-3.4, 3.4, 0xd9b777], [-6.4, 3.8, 0xb9ad94]]) bx(g, x, 0, 9.4, 2.7, h, 1.6, c); bx(g, -1.3, 0, 10.4, 1.7, 7, 1.7, 0xb9ad94); bx(g, -1.7, 0, 5.3, 0.9, 2.4, 0.9, 0xb5191f); bx(g, -7.3, 0, 1.6, 2, 2.4, 0.5, 0x4b382a); g = mk('fete'); for (const x of [-5.6, -3, 3, 5.6]) bx(g, x, 0, 3.6, 1.9, 2.3, 1, x > 0 ? 0xd8413f : 0x3f86b8); bx(g, 0, 0, 4, 1.8, 2.6, 1.6, 0xf3ead2); }
  else { let g = mk('shop'); bx(g, 0, 0, 1.1, 4, 3.4, 0.12, 0x2f6f73); bx(g, 1, 0, 0, 1.7, 1, 0.6, 0x9a7448); g = mk('hall'); bx(g, 1.5, 0, 4.4, 9.6, 5.2, 0.1, 0xb9ad94); g = mk('garden'); bx(g, 0, 0, 0.8, 3.6, 3, 0.12, 0xa4573d); bx(g, 0.6, 0, -0.4, 1.3, 0.5, 0.5, 0x9a7448); g = mk('gauze'); bx(g, 0, 0, 0.6, 15.2, 6.9, 0.03, 0x0c2a16); bx(g, 0, 0, -1.4, 1.2, 0.75, 0.6, 0x4b382a); }
  const at = { shopIn: [-0.5, 3.0], shopSplit: [-6.0, 3.05], shopStore: [-11.5, 2.76] };
  return { stub: true, group, scenes: D.scenes.map(s => s.id), marks: {}, props: [], flown: [], pieces: {}, practicals: {}, warnings: [],
    setScene(id) { const p = (D.scenes.find(s => s.id === id) || {}).place; if (which === 'outdoors') { G.fete.visible = /^fete/.test(p); return; } G.gauze.visible = p === 'login'; G.hall.visible = p === 'hall' || p === 'split'; G.garden.visible = p === 'garden'; G.garden.position.set(2.3, 0, 3); const q = p === 'shop' ? at.shopIn : p === 'split' ? at.shopSplit : at.shopStore; G.shop.position.set(q[0], 0, q[1]); },
    update() {}, warm() {}, stats: () => ({ stub: true }), dispose() { for (const g of geos) g.dispose(); for (const m of mats.values()) m.dispose(); group.removeFromParent(); }, check: () => ({ pass: true, stub: true, rows: [] }) };
}
export function stubCompany() { return { stub: true, cast: [], setScene() {}, update() {}, holds: [], dispose() {}, check: () => ({ pass: true, stub: true, rows: [] }) }; }

/* ---------------------------------------------------------------- THE COMPUTER'S NOISES: the login's keys, buzzes, clicks and beeps, at the times the screen itself
   gives (indoors.events.login), made here out of nothing: no files. Over the login's recording, and small; each is played as the clock runs over it. */
const NOISE = { key: [1500, 0.035, 'square', 0.05], enter: [900, 0.06, 'square', 0.07], click: [2200, 0.03, 'square', 0.05], buzz: [105, 0.55, 'sawtooth', 0.12], beep: [880, 0.16, 'sine', 0.09], granted: [660, 0.5, 'triangle', 0.12], stamp: [62, 0.42, 'triangle', 0.6], tear: [320, 0.24, 'sawtooth', 0.05], scratch: [240, 0.2, 'sawtooth', 0.06] };
function noise1(x, what, lv) {
  if (/off|slide|page/.test(what)) return null; const k = NOISE[what] ? what : /buzz|alarm/i.test(what) ? 'buzz' : /enter/i.test(what) ? 'enter' : /key|type|letter/i.test(what) ? 'key' : /click|turn/i.test(what) ? 'click' : /grant/i.test(what) ? 'granted' : 'beep', [f, d, w, g] = NOISE[k], c = x.ctx, t = c.currentTime, o = c.createOscillator(), a = c.createGain(), lp = c.createBiquadFilter();
  o.type = w; o.frequency.setValueAtTime(f * (k === 'key' ? 0.9 + 0.2 * hash(t * 7) : 1), t); if (k === 'granted') { o.frequency.setValueAtTime(660, t); o.frequency.setValueAtTime(880, t + 0.14); o.frequency.setValueAtTime(1320, t + 0.28); } lp.type = 'lowpass'; lp.frequency.value = k === 'buzz' ? 700 : k === 'stamp' ? 400 : 5000; if (k === 'stamp') o.frequency.exponentialRampToValueAtTime(34, t + d); if (k === 'tear') o.frequency.exponentialRampToValueAtTime(1500, t + d); if (k === 'scratch') o.frequency.linearRampToValueAtTime(420, t + d);
  a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g * lv, t + 0.004); a.gain.setValueAtTime(g * lv, t + d * 0.6); a.gain.linearRampToValueAtTime(0, t + d); o.connect(lp); lp.connect(a); a.connect(x.input); o.start(t); o.stop(t + d + 0.02); o.onended = () => { o.disconnect(); lp.disconnect(); a.disconnect(); }; return k;
}

// ---------------------------------------------------------------- THE SHOW
const fmt = s => { s = Math.max(0, Math.floor(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const DIR = 'assets/audio/local/worst-kept-secret/';
/* HIS RECORDINGS KEPT BY THE BROWSER: on the live site there is no folder to look in, so the panel lets him choose the files from his own computer, once; they are put
   in this browser's own store (IndexedDB) on this computer, and nothing of them is sent anywhere. The local copy finds them there too. */
const KEEP = (() => {
  const open = () => new Promise((ok, no) => { const r = indexedDB.open('midtown-worst-kept-secret', 1); r.onupgradeneeded = () => r.result.createObjectStore('files'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const run = async (mode, f) => { const d = await open(); try { return await new Promise((ok, no) => { const t = d.transaction('files', mode), q = f(t.objectStore('files')); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error); }); } finally { d.close(); } };
  return { names: () => run('readonly', s => s.getAllKeys()), get: k => run('readonly', s => s.get(k)), put: (k, b) => run('readwrite', s => s.put(b, k)), clear: () => run('readwrite', s => s.clear()) };
})();
/* host: { level(routed) how loud the hall is where the camera stands, volume(), ctx() → { ctx, input, routed } | null, changed(), view(), stage, hud() } */
export class Show {
  constructor(D, host) {
    Object.assign(this, { D, host, P: -1, mode: 'hold', els: new Map(), files: new Map(), probed: false, note: '', blocked: false, el: null, uiAt: 0, drag: false, wall: 0, requests: [], missing: null });
    for (const f of D.files) this.files.set(f, { file: f, state: 'unknown', url: null, wait: null });
    this.fin = () => { if (this.blocked) { this.blocked = false; this.host.changed(); } }; addEventListener('pointerdown', this.fin); addEventListener('keydown', this.fin);
    this.probe();                                              // (the show is on because he asked for it: his recordings are looked for at once, not only at Play)
  }
  // which of his recordings are on this computer: the folders' listings only (a missing file is never asked for); on *.github.io nothing at all
  probe() {
    return this.probing || (this.probing = (async () => {
      const have = new Set(), list = async u => { this.requests.push(u); const r = await fetch(u, { cache: 'no-cache' }); if (!r.ok || !/html/i.test(r.headers.get('content-type') || '')) return []; const h = await r.text(); return [...h.matchAll(/href="([^"]+)"/gi)].map(m => { try { return decodeURIComponent(m[1]); } catch (e) { return m[1]; } }); };
      if (!/\.github\.io$/i.test(location.hostname)) try {
        if ((await list('assets/audio/')).includes('local/') && (await list('assets/audio/local/')).includes('worst-kept-secret/')) { const a = await list(DIR); for (const n of a) have.add(DIR + n); if (a.includes('show/')) for (const n of await list(DIR + 'show/')) have.add(DIR + 'show/' + n); }
      } catch (e) { /* none */ }
      let kept = []; try { kept = await KEEP.names(); } catch (e) { /* no store in this browser */ }
      for (const f of this.files.values()) { f.kept = !have.has(f.file) && kept.includes(f.file); if (f.kept) have.add(f.file); }
      for (const f of this.files.values()) f.state = !f.file.startsWith(DIR) || have.has(f.file) ? 'here' : 'absent';
      this.probed = true; this.missing = [...this.files.values()].filter(f => f.state === 'absent').length;
      console.info(`worst-kept secret: ${this.files.size - this.missing} of ${this.files.size} of the owner's recordings on this computer${this.missing ? ' — the missing ones run silent on the same clock' : ''}`); this.ui(true);
    })());
  }
  // the files he has chosen → each to the recording it is, by its name (show/01.mp3 … 13.mp3, 00-login.mp3, 04-ive-got-a-clipboard.mp3), kept; the show uses them at once
  async choose(list) {
    let n = 0; this.picking = 'Keeping your recordings…'; this.ui(true);
    for (const q of list) { const path = (q.webkitRelativePath || q.name).replace(/\\/g, '/'), name = path.split('/').pop().toLowerCase(), f = [...this.files.values()].find(x => x.file.split('/').pop() === name); if (!f || !q.size) continue; n++; this.picking = `Keeping your recordings… ${n}`; this.ui(true); const b = new Blob([await q.arrayBuffer()], { type: 'audio/mpeg' }); try { await KEEP.put(f.file, b); f.kept = true; f.state = 'here'; } catch (e) { this.picking = 'This browser would not keep them (is it a private window, or full?): they play until the page is closed.'; if (f.url) URL.revokeObjectURL(f.url); f.url = URL.createObjectURL(b); f.held = true; f.state = 'here'; } }
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* as it is */ }
    this.missing = [...this.files.values()].filter(f => f.state === 'absent').length; if (/^Keeping/.test(this.picking)) this.picking = n ? '' : 'None of those is one of the show\'s recordings: choose the folder worst-kept-secret (it has 00-login.mp3 and a folder called show in it).'; this.ui(true); this.host.changed(); return n;
  }
  fetchFile(f) {
    if (!f || f.url || f.wait || f.state !== 'here') return; if (!f.kept) this.requests.push(f.file);
    f.wait = (f.kept ? KEEP.get(f.file).then(b => b || Promise.reject(new Error('no longer kept'))) : fetch(f.file).then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.blob(); })).then(b => { f.wait = null; if (this.dead) return; f.url = URL.createObjectURL(b); this.ui(true); }, e => { f.wait = null; f.state = 'failed'; console.warn(`worst-kept secret: ${f.file} could not be read (${e && e.message || e}): it runs silent`); });
  }
  // the recordings of the next two minutes are held; the rest are let go (fetched again on a seek back)
  warm() {
    const near = new Set(), D = this.D, P = Math.max(0, this.P), I = D.interval, Q = P >= I.t0 && P < D.act2 ? D.act2 : P; for (const c of D.clips) if (c.P0 < Q + 130 && c.P0 + c.len > P - 5) near.add(c.file);
    for (const f of this.files.values()) if (near.has(f.file)) this.fetchFile(f); else if (f.url && !f.held) { for (const c of D.clips) if (c.file === f.file) this.drop(c.id); URL.revokeObjectURL(f.url); f.url = null; }
  }
  drop(id) { const e = this.els.get(id); if (!e) return; e.a.pause(); e.a.removeAttribute('src'); e.a.load(); if (e.nodes) for (const n of e.nodes) try { n.disconnect(); } catch (x) { /* gone */ } this.els.delete(id); }
  elOf(c) {
    const f = this.files.get(c.file); let e = this.els.get(c.id); if (!f.url) return null; if (!e) { const a = new Audio(); a.preload = 'auto'; a.src = f.url; e = { a, nodes: null }; this.els.set(c.id, e); }
    if (!e.nodes && !e.plain) { const x = this.host.ctx(); if (x) try { const s = x.ctx.createMediaElementSource(e.a), g = x.ctx.createGain(); g.gain.value = 0; s.connect(g); g.connect(x.input); Object.assign(e, { nodes: [s, g], g, ctx: x.ctx, routed: !!x.routed }); } catch (q) { e.plain = true; } }
    return e;
  }
  now(P = this.P) { return this.D.clips.filter(c => P >= c.P0 && P < c.P0 + c.len); }
  // one frame of sound: every clip due plays its own second; → how far the first one's own clock is ahead of P (null: nothing to follow)
  sound() {
    const due = this.mode === 'play' ? this.now() : [], ids = new Set(due.map(c => c.id)); let live = null; this.note = '';
    for (const [id, e] of this.els) if (!ids.has(id) && !e.a.paused) e.a.pause();
    for (const c of due) {
      const f = this.files.get(c.file), t = this.P - c.P0, want = c.from + t;
      if (!f.url) { this.note = f.state === 'absent' ? 'silent: this recording is not on this computer' : f.state === 'failed' ? 'silent: the recording would not load' : f.state === 'unknown' ? 'looking for the recording…' : 'loading the recording…'; continue; }
      const e = this.elOf(c), a = e.a, lv = this.host.level(e.routed) * this.host.volume() * (c.gain ? c.gain(t) : 1), heard = this.host.level(e.routed) * this.host.volume();
      if (heard <= 0.0005) { if (!a.paused) a.pause(); continue; }
      if (a.readyState >= 1 && !a.seeking && Math.abs(a.currentTime - want) > (a.paused ? 0.15 : 0.6)) a.currentTime = want;
      if (e.g) { if (Math.abs(e.g.gain.value - lv) > 0.001) e.g.gain.setTargetAtTime(lv, e.ctx.currentTime, 0.04); if (a.volume !== 1) a.volume = 1; } else a.volume = cl(lv);
      if (a.paused && !e.starting && a.readyState >= 1) { e.starting = true; a.play().then(() => { e.starting = false; this.blocked = false; if (this.mode !== 'play') a.pause(); }, x => { e.starting = false; if (x && x.name === 'NotAllowedError') this.blocked = true; }); }
      if (this.blocked) this.note = 'click anywhere to let the sound play';
      if (live === null && !a.paused && !a.seeking && a.readyState >= 2 && Math.abs(a.currentTime - want) < 0.6) live = a.currentTime - want;
    }
    return live;
  }
  // the computer's noises between two moments of the clock (a seek jumps over them)
  noises(P0, P1) {
    if (!this.fx || P1 <= P0 || P1 - P0 > 0.6) return; let x = null; for (const e of this.fx) { if (e.P < P0) continue; if (e.P >= P1) break; x = x || this.host.ctx(); if (!x) return; const lv = this.host.level(!!x.routed) * this.host.volume(); if (lv > 0.01) { noise1(x, e.what, lv); this.played = (this.played || 0) + 1; } }
  }
  setNoises(of, opening) { const at = { prologue: 'wks-prologue', intermission: 'wks-intermission', epilogue: 'wks-epilogue' }, l = []; for (const [p, id] of Object.entries(at)) { const g = this.D.segs.find(s => (s.k === 'scene' || s.k === 'interval') && s.scene.id === id); for (const e of of(p) || []) if (Number.isFinite(e.t) && g) l.push({ P: g.t0 + e.t, what: String(e.what) }); } if (opening) { const S = id => this.D.segs.find(s => s.scene && s.scene.id === id && s.k === 'scene'), a = S('wks-prologue'), c = S('wks-code'); for (let i = l.length - 1; i >= 0; i--) if (l[i].P >= a.t0 + a.scene.cues.title && l[i].P < a.t0 + a.dur) l.splice(i, 1); for (const e of opening.title()) l.push({ P: a.t0 + a.scene.cues.title + e.t, what: e.what }); for (const e of opening.desk(c.scene.cues.band)) l.push({ P: c.t0 + e.t, what: e.what }); for (const [id, L] of Object.entries(opening.changes || {})) { const g = this.D.segs.find(s => s.k === 'change' && s.scene.id === id); if (g) for (const e of L) l.push({ P: g.t0 + e.t, what: e.what }); } }
    this.fx = l.sort((a, b) => a.P - b.P); }
  hush() { for (const e of this.els.values()) if (!e.a.paused) e.a.pause(); }
  play() { if (this.P < 0 || this.mode === 'after') this.P = 0; this.mode = 'play'; this.wall = 0; this.probe(); this.ui(true); this.host.changed(); return this.state(); }
  pause() { if (this.mode === 'play') this.mode = 'pause'; this.hush(); this.ui(true); this.host.changed(); return this.state(); }
  stop() { this.mode = 'hold'; this.P = -1; this.hush(); this.ui(true); this.host.changed(); return this.state(); }
  seek(P) { if (!Number.isFinite(+P)) return null; this.P = cl(+P, -1, this.D.len); if (this.mode === 'hold' || this.mode === 'after') this.mode = 'pause'; if (this.P < 0) this.mode = 'hold'; this.ui(true); this.host.changed(); return this.state(); }
  item(id, t = 0) { const it = typeof id === 'number' ? this.D.items[id] : this.D.byId.get(id); return it ? this.seek(it.P + (+t || 0)) : null; }
  skipInterval() { const D = this.D; if (this.P >= D.interval.t0 && this.P < D.act2) this.P = D.act2; this.host.changed(); this.ui(true); return this.state(); }
  // one frame: the clock is the playing recording's when it runs in step, else dt; a hidden tab's silent time is made up on return
  tick(dt) {
    const now = performance.now(), gap = this.wall ? (now - this.wall) / 1000 : dt, D = this.D; this.wall = now; if (this.probed || this.mode === 'play') this.warm();
    if (this.mode === 'play') {
      const waiting = this.now().some(c => { const f = this.files.get(c.file); return !f.url && (f.wait || f.state === 'unknown' || f.state === 'here'); }), live = this.sound();
      const P0 = this.P; if (waiting) { if (!this.probed) this.probe(); } else this.P += live !== null ? cl(live, -0.2, 0.5) : gap > 1 ? gap : Math.min(dt, 0.25);
      this.noises(P0, this.P);
      const end = D.len + TIMES.after - 0.01; if (this.P >= end) { this.P = end; this.mode = 'after'; this.hush(); }
    } else this.hush();
    this.ui(); return this.mode === 'play';
  }
  // the item the clock is in: a song while one is on, else its scene
  itemNow() { const { seg, t } = at(this.D, this.P); if (this.P < 0) return null; const c = this.now().find(q => q.item && q.item.kind === 'song'); return c ? { it: c.item, at: this.P - c.P0 } : seg.item ? { it: seg.item, at: t } : null; }
  state() { const { seg, t, top } = at(this.D, this.P), n = this.itemNow(); return { mode: this.mode, P: +this.P.toFixed(2), part: top ? 'top' : seg.k, act: seg.act, scene: seg.scene ? seg.scene.id : null, t: +t.toFixed(2), item: n ? { i: n.it.i, id: n.it.id, title: n.it.title, at: +n.at.toFixed(2), of: n.it.len } : null, name: top ? 'The house is open' : seg.name, left: +(seg.dur - t).toFixed(1), note: this.note, probed: this.probed, missing: this.missing, curtain: +curtainAt(this.D, this.P).toFixed(2), sounding: [...this.els].filter(([, e]) => !e.a.paused).map(([k, e]) => `${k} ${e.a.currentTime.toFixed(1)}`) }; }
  dispose() { this.dead = true; this.hush(); for (const id of [...this.els.keys()]) this.drop(id); for (const f of this.files.values()) if (f.url) { URL.revokeObjectURL(f.url); f.url = null; } removeEventListener('pointerdown', this.fin); removeEventListener('keydown', this.fin); if (this.el) this.el.remove(); this.el = null; }
  // ---- THE PANEL
  panel(on) { if (on === undefined) on = !this.el || this.el.hidden; if (on && !this.el) this.build(); if (this.el) this.el.hidden = !on; if (on) this.ui(true); return on; }
  build() {
    if (!document.getElementById('wksp-css')) { const css = document.createElement('style'); css.id = 'wksp-css'; css.textContent = `#wksp { position: absolute; bottom: 52px; right: 12px; width: 340px; max-height: calc(100% - 120px); overflow: auto; background: rgb(23,21,27); border: 1px solid var(--line); border-radius: 6px; padding: 10px 12px; display: grid; gap: 6px; z-index: 20; font-size: 12px; }
#wksp[hidden] { display: none; } #wksp .row { display: flex; flex-wrap: wrap; gap: 4px; align-items: center; } #wksp button { padding: 4px 8px; font-size: 12px; } #wksp .head { display: flex; justify-content: space-between; align-items: center; } #wksp .head b { font-size: 13px; }
#wksp .st { font: 11px var(--mono); white-space: pre-wrap; } #wksp .note { color: var(--muted); font-size: 11px; } #wksp input[type=range] { width: 100%; } #wksp h4 { margin: 4px 0 0; font-size: 11px; color: var(--muted); font-weight: 500; }
#wksp .ro { display: grid; gap: 2px; } #wksp .ro button { text-align: left; display: flex; justify-content: space-between; gap: 6px; } #wksp .ro button.song { margin-left: 14px; } #wksp .ro button[aria-current="true"] { border-color: var(--accent); color: var(--accent); }
@media (max-width: 640px) { #wksp { width: calc(100% - 24px); } }`; document.head.append(css); }
    const el = this.el = document.createElement('div'); el.id = 'wksp'; el.hidden = true;
    el.innerHTML = `<div class="head"><b>The Worst-Kept Secret · the Van Wezel</b><button class="x" title="Hide the panel (the show runs on)">Hide</button></div><div class="st"></div>
<div class="row"><button class="pl">▶ Play</button><button class="pa">❚❚ Pause</button><button class="so" title="To the top of the show, held for Play">■ Stop</button><button class="sk" title="Straight to the Entr'acte: the band under the house lights">Skip the intermission</button><button class="vw" title="The centre stalls">Seats</button><button class="mu" title="The quiet instrumentals from YouTube before and after the show" hidden></button></div>
<input class="sc" type="range" min="0" max="${Math.round(this.D.len)}" step="1" value="0" aria-label="Where the show is (seconds from the start)"><div class="note au"></div><div class="row pk" hidden><button class="fo">Choose my recordings…</button><input type="file" webkitdirectory multiple hidden></div><h4>Act One</h4><div class="ro r1"></div><h4>Act Two</h4><div class="ro r2"></div>`;
    const q = s => el.querySelector(s);
    q('.x').addEventListener('click', () => { this.panel(false); this.host.hud(false); }); q('.pl').addEventListener('click', () => this.play()); q('.pa').addEventListener('click', () => this.pause()); q('.so').addEventListener('click', () => this.stop());
    q('.fo').addEventListener('click', () => q('.pk input').click()); q('.fo').title = 'Choose the folder worst-kept-secret on your computer, once: this browser keeps the songs for the show. Nothing is uploaded.'; q('.pk input').addEventListener('change', e => { this.choose([...e.target.files]); e.target.value = ''; });
    q('.sk').addEventListener('click', () => this.skipInterval()); q('.vw').addEventListener('click', () => this.host.view()); q('.mu').addEventListener('click', () => { this.host.music(true); this.ui(true); });
    q('.sc').addEventListener('input', () => { this.drag = true; this.seek(+q('.sc').value); }); q('.sc').addEventListener('change', () => { this.drag = false; if (this.fresh) this.play(); this.fresh = false; }); q('.sc').addEventListener('pointerdown', () => { this.fresh = this.mode === 'hold' || this.mode === 'after'; });   // (let go of from the top, it plays from there; paused, it stays paused)
    for (const it of this.D.items) { const b = document.createElement('button'); b.dataset.i = it.i; if (it.kind === 'song') b.className = 'song'; const s = document.createElement('span'); s.textContent = (it.kind === 'song' ? '♪ ' : '') + it.title; const l = document.createElement('span'); l.textContent = fmt(Math.round(it.len)); b.append(s, l); b.title = 'Play from here'; b.addEventListener('click', () => { this.item(it.i); this.play(); });   // (Jack, 2026-12-30: "the music didnt play": a scene or song pressed from the top stood there paused)
      q(it.act === 1 ? '.r1' : '.r2').append(b); }
    this.host.stage.append(el);
  }
  ui(force) {
    const el = this.el; if (!el || el.hidden) return; const now = performance.now(); if (!force && now - this.uiAt < 250) return; this.uiAt = now;
    const s = this.state(), q = x => el.querySelector(x), set = (n, v) => { if (n.textContent !== v) n.textContent = v; };
    const where = s.mode === 'hold' ? 'At the top: Play starts the show' : s.part === 'interval' ? `The intermission: Act Two in ${fmt(s.left)}` : s.item ? `${s.item.title} ${fmt(s.item.at)} / ${fmt(s.item.of)}` : `${s.name} (${fmt(s.left)})`;
    set(q('.st'), `${s.mode === 'pause' ? 'Paused (press Play): ' : s.mode === 'after' ? 'After the show: ' : ''}${where}${s.note ? '\n' + cap(s.note) : ''}`);
    q('.pa').disabled = s.mode !== 'play'; q('.pl').disabled = s.mode === 'play'; q('.sk').hidden = s.part !== 'interval'; if (this.host.music) { q('.mu').hidden = false; set(q('.mu'), this.host.music() ? 'House music: on' : 'House music: off'); } if (!this.drag) q('.sc').value = String(Math.max(0, Math.round(this.P)));
    q('.pk').hidden = !this.probed || !this.missing;
    set(q('.au'), this.picking ? this.picking : !this.probed ? 'Looking for your recordings on this computer…' : this.missing ? `${this.missing} of the ${this.files.size} recordings ${this.missing === 1 ? 'is' : 'are'} not included with the game, so ${this.missing === 1 ? 'it runs' : 'they run'} silent. If you have them, press Choose my recordings and pick the folder worst-kept-secret: this browser keeps them on this computer, and nothing is uploaded.` : 'Playing your own recordings from this computer. The talking has no voices yet.');
    const cur = s.item ? s.item.i : -1, sc = this.D.byId.get(s.scene), sci = sc ? sc.i : -1; for (const b of el.querySelectorAll('.ro button')) { const v = String(+b.dataset.i === cur || +b.dataset.i === sci); if (b.getAttribute('aria-current') !== v) b.setAttribute('aria-current', v); }
  }
}

// ---------------------------------------------------------------- THE SHOW'S OWN CHECK (pure: no page needed)
export function check(D) {
  const fails = [], bad = (ok, s) => { if (!ok) fails.push(s); };
  bad(D.songs.size === 13, `${D.songs.size} songs (13 expected)`); bad(D.items.filter(i => i.kind === 'song').length === 13, 'a song has no scene');
  for (const s of D.scenes) {
    if (s.songId) { const g = D.songs.get(s.songId); bad(s.song + g.seconds <= s.seconds + 0.05, `${s.id}: its song runs past its end`); bad(g.fileSeconds >= g.seconds - 0.01, `${g.id}: longer than its file`); for (let i = 1; i < g.bars.length; i++) bad(g.bars[i][0] > g.bars[i - 1][0], `${g.id}: its bars run backwards at ${g.bars[i][0]}`); for (const l of s.talk || []) bad(l[1] <= s.song + 1 || l[0] >= s.song + g.seconds - 1, `${s.id}: talk at ${l[0]} s over the song`); }
    for (const l of s.talk || []) bad(l[0] >= 0 && l[1] <= s.seconds, `${s.id}: talk at ${l[0]} s outside it`); for (const [k, v] of Object.entries(s.cues || {})) bad(v >= 0 && v <= s.seconds + 0.01, `${s.id}: cue ${k} at ${v} s outside it`);
  }
  for (const seg of D.segs) { const c = cuesOf(D, seg); for (let i = 0; i < c.length; i++) { const w = seg.scene && CUES[seg.scene.id] && CUES[seg.scene.id][i] && CUES[seg.scene.id][i][0]; bad(Number.isFinite(c[i][0]), `${seg.name}: nothing called "${w}"`); bad(!!LOOKS[c[i][1]], `${seg.name}: no look "${c[i][1]}"`); bad(!i || c[i][0] > c[i - 1][0], `${seg.scene && seg.scene.id}: cue ${i} (${c[i][1]}) at ${c[i][0]} s is out of order`); bad(!(c[i][0] > seg.dur + 0.01), `${seg.name}: cue ${i} past its end`); } }
  for (const [k, o] of Object.entries(LOOKS)) { for (const s of Object.keys(o.src)) bad(!!SRC[s], `look ${k}: no source "${s}"`); bad(sourcesOf(lookOf(k)).length <= 26, `look ${k}: more sources than the pass has`); }
  // THE FLASH RULE: the light's whole output 30 times a second never rises and falls by a tenth of itself more than 3 times in any second
  let worst = 0, whereW = '', most = 0; const total = o => { let s = 0; for (const c of Object.values(o.src)) s += (c[0] + c[1] + c[2]) / 3; for (const e of o.extra) s += (e.c[0] + e.c[1] + e.c[2]) / 3; for (const r of Object.values(o.rig)) s += r.l * 0.3; return s; };
  for (const seg of D.segs) { if (seg.k === 'interval') continue; const hits = []; let last = null, dir = 0, ext = null; for (let t = 0; t < seg.dur; t += 1 / 30) { const o = lightAt(D, seg.t0 + t), v = total(o); most = Math.max(most, Object.keys(o.src).filter(k => Math.max(...o.src[k]) >= 0.004).length + o.extra.length); if (last !== null) { const d = Math.sign(v - last); if (d && d !== dir) { if (ext !== null && Math.abs(last - ext) > 0.1 * Math.max(0.5, last, ext)) hits.push(t); ext = last; dir = d; } } last = v; while (hits.length && hits[0] < t - 1) hits.shift(); if (hits.length / 2 > worst) { worst = hits.length / 2; whereW = `${seg.scene ? seg.scene.id : seg.k} ${t.toFixed(1)}`; } } }
  bad(worst <= 3, `the light flashes ${worst} times in a second at ${whereW}`); bad(most <= 28, `${most} sources at once: the pass has 28`);
  // the Entr'acte: the band at full strength as the house goes dark, and both on the same curve
  { const E = D.entr, S = D.segs.find(s => s.k === 'entracte'), c = D.clips.find(q => q.id === 'entracte'); bad(lightAt(D, S.t0 + E.black).house < 0.002 && c.gain(E.black) > 0.99, "the Entr'acte: blackout and full strength do not meet"); bad(Math.abs(c.gain(2) - E.quiet) < 0.01 && lightAt(D, S.t0 + 2).house > 0.9, "the Entr'acte does not begin quiet under the house lights"); bad(E.black < E.lift && E.lift + 2.4 <= E.fly + 0.2 && E.fly + 3.6 < S.dur, "the Entr'acte: the screen is not gone by its end"); for (let P = -1; P < D.len + TIMES.after; P += 5) bad(curtainAt(D, P) === 0, `the hall's own curtain is in at ${P} s`); }
  return { pass: !fails.length, fails, flashes: worst, flashesAt: whereW, sources: most, items: D.items.length, minutes: +(D.len / 60).toFixed(1) };
}
const lookOf = k => { const f = flat(k), o = blend(f, f, 1); o.extra = Object.entries(o.spot).map(([w, v]) => ({ pos: SPOT.house, aim: [0, 1, 2], cone: 5, r: 34, c: [v, v, v], fall: 0, in: 'stage', id: w })); return o; };

