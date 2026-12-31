/* THE MAGIC SHOW: the running of it (docs/magic-show-production.md)
   An ES module loaded by midtown.html (banner THE EIGHTH SHOW) only when the show is put on the Van Wezel's stage.
   - compile(show, plan): assets/magic-show-show.json (made by tools/magic-show-show.py) -> the evening as SEGMENTS on one line of seconds, P: the house going down, every number,
     the end of Act One, the interval, Act Two, the bows, after. It writes the seconds and cues into plan.js's SCENES, so the sets and the company keep this clock.
   - D.clips, D.fx, D.beds, D.says: the recordings, the made-up sounds, the long quiet ones and the lines, each at its own second of that line.
   - lightAt(D, P, o): the light at P, a pure function: soft sources for the page's air pass, and `lamps`, what every group of lamps on the set does (looks and cues: light.js).
     applyLamps(sets, L) writes those to the set itself: the rig is the scenery.
   - Show: the shared player (../visiting-show/player.js) with the voices, the sounds and the captions.
   THE FRAME of every position is the contract frame: x stage right + (the audience's left), y over the deck, z upstage +.  No timers. */
import { ramp, CHANNELS } from '../visiting-show/light-kit.js';
import { Player } from '../visiting-show/player.js';
import { night, fill, seatOf } from './night.js'; import { LATE } from './track.js'; import { Speech } from './speech.js'; import { hit, HOUSE, Beds } from './sfx.js';
import { Card, checkCard } from './card.js'; import { lightAt as light, sourcesOf, applyLamps, checkLight } from './light.js';
import { buildStub, stubCompany } from './stub.js';
export { CHANNELS, seatOf, sourcesOf, applyLamps, stubCompany }; export const stubSet = (ctx, D) => buildStub({ THREE: ctx.THREE, D });

// ---------------------------------------------------------------- THE EVENING
const PRE = 1800;                                              // seconds of business before the show; pressed before it is over, the rest of it is cut once the house is dark
export const TIMES = { open: 7, close: 8, after: 30 };
const SEED = (/[?&]night=(\d+)/.exec(typeof location === 'undefined' ? '' : location.search) || [])[1];
const another = () => 1 + Math.floor(Math.random() * 99999);
export function compile(show, plan) {
  const J = new Map(show.scenes.map(s => [s.id, s])), segs = [], items = [], byId = new Map(), clips = [], fx = [], beds = [], says = []; let P = 0;
  const add = (k, dur, more = {}) => { const s = Object.assign({ k, t0: P, dur, i: segs.length }, more); segs.push(s); P += dur; return s; }, bare = (id, seconds) => ({ id, seconds, cues: {}, lines: [], screen: [] });
  const play = s => { const it = { i: items.length, id: s.id, kind: 'scene', act: s.act, title: s.title, len: s.seconds, at: 0 }; items.push(it); byId.set(it.id, it); const g = add('scene', s.seconds, { act: s.act, scene: s, item: it, name: s.title }); it.P = g.t0;
    s.clips.forEach(([a, which, from, len, k], i) => { const f = show.music[which], n = Math.min(len, f.seconds - from); clips.push({ id: s.id === 'fa-01' ? 'login' : `${s.id}.${i}`, file: f.file, P0: g.t0 + a, from, len: n, gain: t => k * (from ? ramp(t, 0, .015) : 1) * (1 - ramp(t, n - .05, n)), item: it, which }); });
    for (const [a, what] of s.fx) fx.push({ P: g.t0 + a, what }); for (const [a, len, what] of s.beds) beds.push({ P: g.t0 + a, len, what }); for (const [a, b, who, text] of s.lines) says.push({ P: g.t0 + a, len: b - a, who, raw: text, text }); };
  const one = show.scenes.filter(s => s.act === 1), two = show.scenes.filter(s => s.act === 2), rest = show.intermission.minutes * 60;
  add('open', TIMES.open, { act: 1, scene: one[0], name: 'The house lights go down' }); one.forEach(play); add('close', TIMES.close, { act: 1, scene: one[one.length - 1], name: 'The end of Act One' });
  const I = add('interval', rest - TIMES.close, { act: 0, scene: bare('fa-intermission', rest), name: 'The intermission' }); two.forEach(play); const len = P; add('after', TIMES.after, { act: 2, scene: bare('fa-after', TIMES.after), name: 'After the show' });
  if (plan && plan.SCENES) { for (const s of plan.SCENES) { const q = J.get(s.id); if (q) { s.seconds = q.seconds; s.cues = Object.assign({}, q.cues); s.screen = q.screen; } else if (s.id === 'fa-intermission') s.seconds = rest; } if (plan.retime) plan.retime(); }
  fx.sort((a, b) => a.P - b.P); says.sort((a, b) => a.P - b.P);
  const D = { title: show.title, line: show.line, segs, items, byId, clips, fx, beds, says, len, end: P, interval: I, act2: I.t0 + I.dur, scenes: segs.filter(s => s.k === 'scene').map(s => s.scene), plan: Object.assign({}, plan), raw: show, idle: 425, placeholder: [], optional: new Set(), files: [...new Set(clips.map(c => c.file))] };
  D.setNight = seed => { D.night = night(seed); for (const l of says) l.text = fill(D.night, l.raw); }; D.setNight(+SEED || (typeof window === 'undefined' ? 1 : another())); return D;   // (the night is settled as the show is put on: the company's evening is written for it)
}
export function at(D, P) {
  if (P < 0) return { seg: D.segs[0], t: 0, top: true }; let lo = 0, hi = D.segs.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (D.segs[m].t0 <= P + 1e-9) lo = m; else hi = m - 1; } const seg = D.segs[lo]; return { seg, t: Math.min(P - seg.t0, seg.dur), top: false };
}
export const sayAt = (D, P) => { for (const l of D.says) { if (l.P > P) break; if (P < l.P + l.len) return l; } return null; };
/* what the sets and the company are asked for at P: { act, id, t, cues, say, night }. Before the show the pre-show business runs on its own clock (D.idle), and on through the house going down */
export function sceneAt(D, P) {
  const { seg, t, top } = at(D, P), s = seg.scene, o = { act: seg.act, id: s.id, t, cues: s.cues, say: null, night: D.night, change: null };
  if (seg.k === 'open') return Object.assign(o, { id: 'fa-preshow', t: !top && t > 6.5 ? PRE - seg.dur + t : Math.min(PRE - 60, D.idle + (top ? 0 : t)), cues: {}, pre: top ? -seg.dur : t - seg.dur }); if (seg.k === 'close') return Object.assign(o, { id: 'fa-intermission', t, cues: {}, closing: t }); if (seg.k === 'interval') o.t = TIMES.close + t;   // (the interval begins with the last hit: its first seconds are the end of the act) if (seg.k === 'after') return Object.assign(o, { after: t });
  const l = sayAt(D, P); if (l) o.say = l.who; return o;
}
export const curtainAt = () => 0;
/* the seats this show's own people sit in, and the late one's: [x, z] */
export const keptOf = E => [...Object.values(E.seats).map(s => [s.x, s.z]), [LATE.seat.x ?? LATE.seat[0], LATE.seat.z ?? LATE.seat[LATE.seat.length - 1]]];
/* what is on the LED screen: { name, u: its own seconds, level }. Off before it is moved, on once it hangs still */
export function pictureAt(D, P) {
  const { seg, t, top } = at(D, P); if (top) return { name: 'preshow', u: 0, level: 1 }; if (seg.k === 'open') return { name: 'preshow', u: t, level: 1 - .35 * ramp(t, 3, 7) }; if (seg.k === 'close') return { name: null, u: 0, level: 0 };
  if (seg.k === 'interval') return { name: 'interval', u: t, level: ramp(t, 14, 17) }; if (seg.k === 'after') return { name: 'after', u: t, level: ramp(t, 12.2, 14) };
  let c = null, n = null; for (const q of seg.scene.screen) { if (q[0] <= t) c = q; else { n = q; break; } } if (!c || c[1] === 'out') return { name: null, u: 0, level: 0 }; return { name: c[1], u: t - c[0] + (c[1] === 'interval' ? D.interval.dur : 0), level: ramp(t, c[0] + (c[0] ? .2 : -1), c[0] + (c[0] ? 1 : 0)) * (n && n[1] === 'out' ? 1 - ramp(t, n[0] - .5, n[0] - .05) : 1) };
}
export const lightAt = (D, P, opt) => light(D, P, opt, { at, pictureAt });

// ---------------------------------------------------------------- THE SHOW
const SPEC = { key: 'fifth-ace', folder: 'worst-kept-secret', at, curtainAt, after: TIMES.after, full: 'The two recordings are here. The people speak with this browser\'s own voices for now, and their words are over the stage.', hint: 'it has 00-login.mp3 and 04-ive-got-a-clipboard.mp3 in it', skip: 'Straight to Act Two' };
export class Show extends Player {
  constructor(D, host) { super(D, host, Object.assign({ title: D.title }, SPEC)); this.speech = new Speech(D.says, () => host.level(false) * host.volume()); this.beds = new Beds(D.beds); this.hits = []; this.card = new Card({ D, stage: host.stage }); }
  noises(P0, P1) {                                             // the made-up sounds between two moments of the clock; the audience's are the audience's own where there is one
    if (P1 <= P0 || P1 - P0 > .6) return; for (const e of this.D.fx) { if (e.P < P0) continue; if (e.P >= P1) break; const k = e.what.split(':'), crowd = HOUSE.has(k[0]); if (crowd && this.host.house && this.host.house(k[0], +k[1] || 1)) continue; const x = this.host.ctx(); if (!x) continue; const h = hit(x, e.what, this.host.level(!!x.routed) * this.host.volume() * (crowd ? (this.host.crowd ? this.host.crowd() : 0) : 1)); if (h) { this.played = (this.played || 0) + 1; this.hits.push(h); } }
  }
  setNoises() {}                                              // (its sounds are in the timing file)
  quiet() { for (const h of this.hits) { const t = h.out.context.currentTime; if (h.till > t) h.out.gain.setTargetAtTime(0, t, .03); } this.hits = []; }
  tick(dt) { const r = super.tick(dt), on = this.mode === 'play'; this.card.tick(this.P, this.host.uv ? this.host.uv() : 0, this.host.level(false) > .3); this.speech.tick(this.P, on); this.beds.tick(this.P, on, this.host); if (!on && this.hits.length) this.quiet(); if (this.hits.length > 40) { const t = this.hits[0].out.context.currentTime; this.hits = this.hits.filter(h => h.till > t); } return r; }
  seek(P) { this.quiet(); this.speech.cut(); this.beds.cut(); return super.seek(P); }
  skipInterval() { this.quiet(); this.beds.cut(); return super.skipInterval(); }
  dispose() { this.quiet(); this.speech.dispose(); this.beds.cut(); this.card.dispose(); super.dispose(); }
}

// ---------------------------------------------------------------- THE SHOW'S OWN CHECK (pure: no page needed)
export function check(D) {
  const fails = [], bad = (ok, s) => { if (!ok) fails.push(s); }; bad(D.items.length === 14, `${D.items.length} numbers (14 expected, the link and the bows among them)`);
  for (const s of D.scenes) for (const [k, v] of Object.entries(s.cues)) bad(v >= 0 && v <= s.seconds, `${s.id}: cue ${k} outside it`);
  for (const c of D.clips) bad(D.clips.every(o => o === c || o.P0 >= c.P0 + c.len - .001 || o.P0 + o.len <= c.P0 + .001), `${c.id}: two recordings at once`); for (let i = 1; i < D.says.length; i++) bad(D.says[i].P >= D.says[i - 1].P + D.says[i - 1].len - .001, `two people speak at once at ${D.says[i].P.toFixed(0)} s`);
  { const q = checkCard(); bad(q.pass, `the audience's card: ${q.bad.join('; ') || 'not everybody comes to the same picture'}`); }
  const L = checkLight(D, { at, pictureAt }); fails.push(...L.fails);
  const it = D.byId.get('fa-07'), c = D.scenes.find(s => s.id === 'fa-07').cues, o = lightAt(D, it.P + (c.dark + c.music) / 2); bad(o.level < 1e-6 && o.house === 0 && pictureAt(D, it.P + c.dark + .1).level === 0, 'Act Two: the dark before the band is not dark'); bad(D.clips.some(q => Math.abs(q.P0 - it.P - c.dark - 1) < .01), 'Act Two: the band does not come in a second after the dark');
  return { pass: !fails.length, fails, flashes: L.flashes, flashesAt: L.flashesAt, sources: L.sources, items: D.items.length, minutes: +(D.len / 60).toFixed(1), placeholder: 0 };
}
