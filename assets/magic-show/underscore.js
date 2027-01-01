/* THE MUSIC UNDER THE SHOW  (assets/magic-show/underscore.js; docs/magic-show-music.md for the music, docs/magic-show-production.md for this). Jack: "it was never just silent in the show there was
   always some kind of mysterious music playing". Our own pieces (assets/audio/magic-show/, its underscore.json) under everything that has no recording of its own: the talk, the numbers, the changes.
   - SCORE, below, says what each scene has. A scene left out takes the file's own `scenes`, and else the next loop in the order: a new scene is never silent.
   - A loop goes round on its `seconds`, never on the file's length. It is laid so that its top, the biggest hit, falls on the scene's `end`; there it stops, its button plays, and `then` comes in.
   - A cue (`cues` in the file) is a piece made for one scene: from the scene's start, once, and kept in step with the show's clock. Only where the scene is as long as the cue, or where SCORE says at what second its last note has gone (`over`).
   - It goes down under whoever speaks, and out for the recordings, for the loop before the show and in the interval, and where quiet is asked for ([scene id, from, to, 'out' | 'low']).
   wantAt() is a pure plan; the rest follows the show's clock. No timers. Without the files it is silent and says nothing. */
export const HOME = 'assets/audio/magic-show/underscore.json';
/* scene: { tied: 1 where the number is staged to the music: the piece begins with the scene, on its top, and is kept in step with it; play: 'a' | 'a|b' (the first there is) | [[from s, 'a'], ...], end: s | 'a cue' | null (left out: the scene's biggest applause), then: what follows it, stings: [[s, id], ...] } */
export const SCORE = {
  'fa-01b': { play: 'rush-intro|rush', then: 'sly', over: 148.2 }, 'fa-02': { tied: 1, play: 'swagger', end: 'button', then: 'sly' }, 'fa-02b': { tied: 1, play: 'iron', then: 'hush', over: 146 }, 'fa-03b': { tied: 1, play: 'brass', then: 'sly', over: 127.6 }, 'fa-04b': { tied: 1, play: 'mirror', then: 'hush', over: 167.6 }, 'fa-03': { tied: 1, play: 'trance', end: 'button', then: 'hush' }, 'fa-04': { tied: 1, play: 'soar', end: 'pull', then: 'stroll' }, 'fa-05': { tied: 1, play: 'swagger', end: 'lid', then: 'sly' },
  'fa-splice': { play: 'link|sly', then: 'hush' }, 'fa-06': { tied: 1, play: 'brink', end: 'button', then: 'glow' }, 'fa-07': { play: 'glow', end: null }, 'fa-08': { tied: 1, play: 'sly', end: null }, 'fa-08b': { tied: 1, play: 'sky', then: 'hush', over: 136 }, 'fa-10b': { tied: 1, play: 'court', then: 'glow', over: 123.8 }, 'fa-09': { tied: 1, play: 'brink', end: 'button', then: 'hush' },
  'fa-10': { tied: 1, play: 'soar', end: 'bow', then: 'glow' }, 'fa-11': { tied: 1, play: 'trance', end: 'button', then: 'glow' }, 'fa-12': { play: [[0, 'hush'], [280, 'glow']], end: null }, 'fa-bows': { play: 'glow', end: null },
};
const off = (d, n) => Math.abs(d - n * Math.round(d / n));
const OVER = 2.5, TALK = .5, LOW = .3, LEVEL = .85, STEP = .12, tiny = 1e-4, ramp = (t, a, b) => (b <= a ? (t >= b ? 1 : 0) : Math.min(1, Math.max(0, (t - a) / (b - a)))), mod = (a, n) => ((a % n) + n) % n;
export class Underscore {
  constructor(D, at, quiet = [], score = SCORE) { Object.assign(this, { D, at, quiet, score, vol: 1, off: false, list: null, asked: false, said: 1, was: null }); this.bufs = new Map(); this.live = new Map(); this.shots = []; this.now = new Set(); }
  async load() { if (this.asked) return this.list; this.asked = true; try { const r = await fetch(HOME); if (r.ok) this.set(await r.json()); } catch (e) { this.list = null; } return this.list; }
  set(j) {
    const L = (j && j.loops) || {}, C = (j && j.cues) || {}, A = (j && j.about) || {}, ids = Object.keys(L); this.shots = []; if (!ids.length) { this.list = null; return; } this.list = { all: Object.assign({}, ...Object.entries(L).map(([k, v]) => ({ [k]: Object.assign({ id: k, loop: true }, v) })), ...Object.entries(C).map(([k, v]) => ({ [k]: Object.assign({ id: k, cue: true }, v) })), A.buttons || {}, A.stings || {}), about: A.loops || {}, scenes: j.scenes || {}, ids };
    for (const it of this.D.items) { const R = this.of(it.id), c = R.parts.filter(p => p[0] < (R.end ?? 1e9)).pop(), b = c && R.end !== null && (this.list.about[c[1]] || {}).button; if (b && this.list.all[b]) this.shots.push([it.P + R.end, b]); for (const [t, id] of R.stings) if (this.list.all[id]) this.shots.push([it.P + t, id]); } this.shots.sort((a, b) => a[0] - b[0]);
  }
  /* with the real file: every number has the piece that is named for it, and a piece cut to a number has its hits on that number's cues */
  wrong() {
    if (!this.list) return ['no music file']; const bad = []; for (const it of this.D.items) { const s = this.score[it.id]; if (!s) continue; const R = this.of(it.id), want = (Array.isArray(s.play) ? s.play : [[0, s.play]]).map(q => String(q[1]).split('|')[0]), got = R.parts.slice(0, want.length).map(q => q[1]); if (want.join() !== got.join()) bad.push(`${it.id}: ${got} for ${want}`);
      const q = this.list.all[got[0]]; if (q && q.cue && s.over !== undefined && s.tied) { const C = Object.values(this.cuesOf(it.id)).filter(v => typeof v === 'number'); for (const h of q.hits || []) if (!C.some(v => Math.abs(v - h) < .1)) bad.push(`${it.id}: nothing on the hit at ${h}`); } } return bad;
  }
  cuesOf(id) { const s = this.D.scenes.find(q => q.id === id); return (s && s.cues) || {}; }
  /* what a scene has: { parts: [[from, id]], end, stings } */
  of(id) {
    const K = this.memo || (this.memo = new Map()); if (K.has(id) && K.get(id).of === this.list) return K.get(id); const L = this.list, it = this.D.byId.get(id), s = this.score[id] || {}, pick = q => (q === null ? null : String(q).split('|').find(k => L.all[k] && !(L.all[k].cue && s.over === undefined && Math.abs(L.all[k].seconds - it.len) > 6)) || L.ids[it.i % L.ids.length]), src = s.play ?? L.scenes[id] ?? L.ids[it.i % L.ids.length], parts = (Array.isArray(src) ? src : [[0, src]]).map(([a, q]) => [a, pick(q)]);
    let end = typeof s.end === 'string' ? (this.cuesOf(id)[s.end] ?? undefined) : s.end; if (end === undefined) { let k = 0; end = null; for (const e of this.D.fx) { const m = /^clap(?::([\d.]+))?$/.exec(e.what), v = m ? +(m[1] || 1) : 0; if (v >= Math.max(6, k) && e.P >= it.P && e.P < it.P + it.len) { k = v; end = +(e.P - it.P - .3).toFixed(2); } } }
    const last = parts.filter(p => p[1] && p[0] < (end ?? 1e9)).pop(); if (last && L.all[last[1]].cue) end = null; if (end !== null && !(last && (L.about[last[1]] || {}).button)) end = null; if (end !== null && s.then) parts.push([end, pick(s.then)]); parts.sort((a, b) => a[0] - b[0]);
    const cue = last && L.all[last[1]].cue && L.all[last[1]]; const over = last && (s.over ?? last[0] + (cue ? cue.seconds : 0)); if (cue && s.then && over < it.len) parts.push([over, pick(s.then)]);   /* (over: the second its last note has gone, where the file has silence after it) */ const R = { parts, end, stings: s.stings || [], tied: !!s.tied, of: L }; K.set(id, R); return R;
  }
  /* { id, key, pos, level }: what plays at P, from which second of itself, 0..1 before the volume. Out by the time a recording begins, and back once it is over */
  wantAt(P) {
    const none = { id: null, key: null, pos: 0, level: 0 }; if (!this.list || P < 0) return none; const { seg, t } = this.at(this.D, P); if (seg.k !== 'scene') return none; const R = this.of(seg.scene.id); let c = null, i = -1; R.parts.forEach((p, n) => { if (p[0] <= t) { c = p; i = n; } }); if (!c || !c[1]) return none;
    const q = this.list.all[c[1]], ends = R.end !== null && c[0] < R.end, pos = q.cue ? t - c[0] : mod(t - (ends && !R.tied ? R.end : c[0]), q.seconds), tied = !!q.cue || (R.tied && (ends || R.end === null)); let k = q.cue && pos >= q.seconds ? 0 : 1;
    if (!i && c[0] === 0 && !q.cue && seg.i && this.D.segs[seg.i - 1].k !== 'scene') k = ramp(t, 0, 2); if (i && R.end === c[0]) k = ramp(t, c[0] + 1.6, c[0] + 5);   // (its button has rung on first)
    for (const r of this.D.clips) { if (r.P0 - 3 > P || r.P0 + r.len + 4 < P) continue; k = Math.min(k, P < r.P0 ? 1 - ramp(P, r.P0 - 2.2, r.P0 - .3) : ramp(P, r.P0 + r.len + .4, r.P0 + r.len + 3.4)); }
    for (const [s, a, b, how] of this.quiet) if (s === seg.scene.id) { const l = how === 'low' ? LOW : 0; k = Math.min(k, 1 - (1 - l) * Math.min(ramp(t, a - 1.2, a), 1 - ramp(t, b, b + 1.5))); }
    const next = this.D.segs[seg.i + 1]; if (next && next.k !== 'scene') k = Math.min(k, 1 - ramp(t, seg.dur - 3, seg.dur - .2)); return { id: c[1], key: `${c[1]}@${seg.scene.id}:${i}`, pos, level: k, tied };
  }
  talking(P) { for (const l of this.D.says) { if (l.P - .35 > P) break; if (P < l.P + l.len + .25) return true; } return false; }
  tick(P, dt, playing, host) {
    if (!this.asked) this.load(); if (!this.list) return; if (P < 0 && !this.off) { this.ahead(host); if (!this.live.size && !this.now.size) return; } const go = playing && !this.off, w = go ? this.wantAt(P) : { id: null, key: null, level: 0 }, x = go || this.live.size || this.now.size ? host.ctx() : null; if (!x) { this.was = null; return; } const c = x.ctx, was = this.was; this.was = go ? P : null;
    const down = this.talking(P); this.said += ((down ? TALK : 1) - this.said) * Math.min(1, dt / (down ? .18 : .7)); const full = LEVEL * this.vol * host.level(!!x.routed) * host.volume(), keep = new Set([w.id, ...(this.early && P < 80 ? this.early : [])]);
    if (go && full > tiny) { { const n = this.wantAt(P + 12); if (n.level > 0) keep.add(n.id); } for (const [T, id] of this.shots) if (T > P - 1 && T < P + 12) keep.add(id); for (const id of keep) if (id) this.fetch(id, c); }
    const have = id => { const b = this.bufs.get(id); return b && b.buf; }; if (w.id && w.level > 0 && full > tiny && have(w.id)) { const L = this.live.get(w.key), q = this.list.all[w.id]; if (!L) this.begin(w, c, x.input); else if (w.tied && off(L.pos + c.currentTime - L.t0 - w.pos, q.loop ? q.seconds : 1e9) > STEP) { this.end(w.key); this.begin(w, c, x.input, 1); } }   // (a cue out of step with the stage is put back in it)
    for (const [key, L] of this.live) {
      const on = key === w.key, stop = !go; L.k = on && !stop ? Math.min(1, L.k + dt / (L.tied ? .05 : OVER)) : Math.max(0, L.k - dt / (stop ? .4 : L.ended ? .12 : OVER)); if (on) L.last = w.level;
      const lv = Math.sin(Math.PI / 2 * L.k) * L.last * (L.tied ? .5 + .5 * this.said : this.said) * full * (this.list.all[L.id].gain ?? 1); if (Math.abs(lv - L.sent) > tiny) { L.sent = lv; L.out.gain.setTargetAtTime(lv, c.currentTime, .04); } if (!on && (!L.k || !L.last)) this.end(key);
    }
    if (go && was !== null && P > was && P - was < .6) for (const [T, id] of this.shots) if (T >= was && T < P && have(id) && this.wantQuiet(T) > .5) { for (const L of this.live.values()) if (!/^sting/.test(id)) L.ended = true; this.shot(id, c, x.input, full); }
    if (!go) this.hush(); for (const id of [...this.bufs.keys()]) if (!keep.has(id) && have(id) && ![...this.live.values()].some(L => L.id === id)) this.bufs.delete(id);
  }
  /* the house is open: what the first numbers need is read and decoded now, not in the first seconds of the show */
  ahead(host) { if (this.early) return; const x = host.ctx(); if (!x) return; this.early = new Set(); for (let P = 0; P < 75; P += 5) { const id = this.loopAhead(P); if (id) this.early.add(id); } for (const id of this.early) this.fetch(id, x.ctx); }
  loopAhead(P) { const { seg, t } = this.at(this.D, P); if (seg.k !== 'scene') return null; let id = null; for (const p of this.of(seg.scene.id).parts) if (p[0] <= t) id = p[1]; return this.wantAt(P).level > 0 ? id : null; }
  wantQuiet(P) { const { seg, t } = this.at(this.D, P); return this.D.clips.some(r => P > r.P0 - 1 && P < r.P0 + r.len) || this.quiet.some(([s, a, b]) => seg.scene && s === seg.scene.id && t >= a && t < b) ? 0 : 1; }
  fetch(id, ctx) {
    if (this.bufs.has(id)) return; const b = { buf: null }; this.bufs.set(id, b);
    fetch(this.list.all[id].file).then(r => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`HTTP ${r.status}`)))).then(a => ctx.decodeAudioData(a)).then(q => { b.buf = q; }, e => { console.info(`the music under the show: one piece could not be read (${e && e.message || e})`); });   // (kept without its sound, so that it is not asked for again)
  }
  begin(w, ctx, to, k = 0) { const q = this.list.all[w.id], s = ctx.createBufferSource(), g = ctx.createGain(), buf = this.bufs.get(w.id).buf; s.buffer = buf; if (q.loop) { s.loop = true; s.loopStart = 0; s.loopEnd = Math.min(buf.duration, q.seconds); } g.gain.value = 0; s.connect(g); g.connect(to); s.start(0, Math.min(w.pos, buf.duration - .01)); this.live.set(w.key, { tied: !!w.tied, id: w.id, src: s, out: g, ctx, k, cue: !!q.cue, sent: 0, last: 0, pos: w.pos, t0: ctx.currentTime }); }
  shot(id, ctx, to, full) { const s = ctx.createBufferSource(), g = ctx.createGain(), o = { id, src: s, out: g, ctx }; s.buffer = this.bufs.get(id).buf; g.gain.value = full * (this.list.all[id].gain ?? 1); s.connect(g); g.connect(to); s.onended = () => { this.now.delete(o); s.disconnect(); g.disconnect(); }; s.start(); this.now.add(o); this.rang = (this.rang || 0) + 1; }
  hush() { for (const o of this.now) { this.now.delete(o); o.out.gain.setTargetAtTime(0, o.ctx.currentTime, .04); try { o.src.stop(o.ctx.currentTime + .3); } catch (e) { /* over */ } } }
  end(key) { const L = this.live.get(key); if (!L) return; this.live.delete(key); const t = L.ctx.currentTime; L.out.gain.cancelScheduledValues(t); L.out.gain.setTargetAtTime(0, t, .03); L.src.onended = () => { L.src.disconnect(); L.out.disconnect(); }; try { L.src.stop(t + .25); } catch (e) { /* over */ } }
  cut() { this.was = null; this.hush(); for (const k of [...this.live.keys()]) this.end(k); }
  state() { return { pieces: this.list ? this.list.ids.length : 0, on: [...this.live.values()].map(L => `${L.id} ${L.sent.toFixed(3)}`), shots: [...this.now].map(o => o.id), rang: this.rang || 0, vol: this.vol, off: this.off, held: this.bufs.size }; }
}
/* pure: nothing over a recording, nothing outside the numbers, never quiet for five seconds where nobody asked for it (a button ringing is not quiet) */
export function checkUnderscore(D, at, quiet, file) {
  const U = new Underscore(D, at, quiet), bad = []; U.set(file || { loops: { a: { seconds: 60 }, b: { seconds: 60 } } }); let gap = 0, worst = 0;
  for (let P = 0; P < D.len; P += .1) { const w = U.wantAt(P), { seg, t } = at(D, P), song = D.clips.some(c => P >= c.P0 && P < c.P0 + c.len), asked = song || seg.k !== 'scene' || (quiet || []).some(([s, a, b]) => s === seg.scene.id && t > a - 1.5 && t < b + 1.8); if (song && w.level > 0) bad.push(`music over a recording at ${P.toFixed(1)}`); if (seg.k !== 'scene' && w.level) bad.push(`music in ${seg.k}`); gap = !asked && w.level < .05 ? gap + .1 : 0; if (gap > worst) worst = gap; if (gap > 5 && gap < 5.15) bad.push(`silent for five seconds at ${P.toFixed(0)}`); }
  return { pass: !bad.length, fails: bad.slice(0, 6), worst: +worst.toFixed(1) };
}
