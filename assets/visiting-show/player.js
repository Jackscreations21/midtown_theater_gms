/* A VISITING SHOW'S PLAYER (assets/visiting-show/player.js; docs/double-double-production.md, THE SHARED PARTS): the clock, the sound, the transport, his own recordings
   and the Show panel, for a show put on the Van Wezel's stage by a button. The show's own show.js hands it the evening (D: segs, items, clips, files) and a `spec`.
   No timers: time comes off the frame's dt and the recordings' own clocks. */
import { cl, hash, ramp } from './light-kit.js';
import { fileOf, onFiles, pick } from '../show-files.js';     // (his files from the folder he chose for all the shows: show-files.js)
/* THE BED (Jack, 2026-12-31: "can you make a loop of its a seal that we can use for the intemrisions and preshow music"; "make that loop at intermision quitley and befor the show then when its
   show time have it go over to the original audio smoothley then it starts the act"): his login recording's groove, arranged so that it is not the same thing for half an hour: 36 blocks of four
   bars that loop on themselves in five and a half minutes; or, if only that is there, sixteen bars of it. On this computer only. Quiet while the house is open and all through the interval.
   THE HAND-OVER: Play waits up to a bar, so that seven seconds later, with the house dark, the login's own first downbeat falls on a bar line of the loop; the two cross over in that bar while
   the level comes up from the house's to the show's. Some blocks stand in another key: if the loop would be in one of them then, it goes over to a plain one on its next bar line. Both sounds are
   scheduled on the audio clock and the show's clock follows it. At the end of the interval the loop goes over in the same way into the Entr'acte's band, on a bar line of its own.
   Without the files each show does as it did: YouTube's list before the show, silence in the interval, the login after the house lights. */
export const BED = { files: [['assets/audio/local/its-a-seal-long-loop.mp3', 329.142857, true], ['assets/audio/local/its-a-seal-loop.wav', 36.571429, false]], gain: 0.16, in: 2, bar: 16 / 7, downbeat: 0.28,   // [file, how long it goes round in, are some of its blocks in another key]
  away: [8, 9, 10, 11, 16, 17, 18, 19, 24, 25, 26, 32, 33], plain: [0, 1, 2, 6, 22] };   // blocks of four bars, from 0: not in the login's key; plain, and the one after it too
const isBed = f => BED.files.some(q => q[0] === f), curve = f => Float32Array.from({ length: 65 }, (_, i) => f(i / 64));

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
const LOCAL = 'assets/audio/local/', cap = s => s[0].toUpperCase() + s.slice(1);
/* HIS RECORDINGS KEPT BY THE BROWSER: on the live site there is no folder to look in, so the panel lets him choose the files from his own computer, once; they are put
   in this browser's own store (IndexedDB) on this computer, and nothing of them is sent anywhere. The local copy finds them there too. */
const keeper = store => {
  const open = () => new Promise((ok, no) => { const r = indexedDB.open(store, 1); r.onupgradeneeded = () => r.result.createObjectStore('files'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const run = async (mode, f) => { const d = await open(); try { return await new Promise((ok, no) => { const t = d.transaction('files', mode), q = f(t.objectStore('files')); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error); }); } finally { d.close(); } };
  return { names: () => run('readonly', s => s.getAllKeys()), get: k => run('readonly', s => s.get(k)), put: (k, b) => run('readwrite', s => s.put(b, k)), clear: () => run('readwrite', s => s.clear()) };
};
/* host: { level(routed) how loud the hall is where the camera stands, volume(), ctx() → { ctx, input, routed } | null, changed(), view(), stage, hud() } */
/* spec: { key, title, folder, at(D, P), curtainAt(D, P), after: seconds after the bows, full: what the panel says with every recording here, hint: how to know the folder } */
export class Player {
  constructor(D, host, spec) {
    this.keep = keeper('midtown-' + spec.key); this.log = spec.title.toLowerCase().replace(/^the /, '');
    Object.assign(this, { D, host, spec, P: -1, mode: 'hold', els: new Map(), files: new Map(), probed: false, note: '', blocked: false, el: null, uiAt: 0, drag: false, wall: 0, requests: [], missing: null });
    for (const f of [...D.files, ...BED.files.map(q => q[0])]) this.files.set(f, { file: f, state: 'unknown', url: null, wait: null });
    this.fin = () => { if (this.blocked) { this.blocked = false; this.host.changed(); } }; addEventListener('pointerdown', this.fin); addEventListener('keydown', this.fin);
    this.deaf = onFiles(() => { this.probing = null; this.probe().then(() => this.host.changed()); });
    this.probe();                                              // (the show is on because he asked for it: his recordings are looked for at once, not only at Play)
  }
  // which of his recordings are on this computer: the folders' listings only (a missing file is never asked for); on *.github.io nothing at all
  probe() {
    return this.probing || (this.probing = (async () => {
      const have = new Set(), list = async u => { this.requests.push(u); const r = await fetch(u, { cache: 'no-cache' }); if (!r.ok || !/html/i.test(r.headers.get('content-type') || '')) return []; const h = await r.text(); return [...h.matchAll(/href="([^"]+)"/gi)].map(m => { try { return decodeURIComponent(m[1]); } catch (e) { return m[1]; } }); };
      const lists = new Map(), names = d => { if (!lists.has(d)) lists.set(d, list(d)); return lists.get(d); }, there = async p => { const i = p.replace(/\/$/, '').lastIndexOf('/') + 1, up = p.slice(0, i); return (up === 'assets/audio/' || await there(up)) && (await names(up)).includes(p.slice(i)); };   // (a folder is only listed when the one above it says it is there)
      if (!/\.github\.io$/i.test(location.hostname)) try { for (const f of this.files.keys()) if (f.startsWith(LOCAL) && await there(f)) have.add(f); } catch (e) { /* none */ }
      let kept = []; try { kept = await this.keep.names(); } catch (e) { /* no store in this browser */ }
      for (const f of this.files.values()) { f.disk = !have.has(f.file) && !!fileOf(f.file); if (f.disk) have.add(f.file); f.kept = !have.has(f.file) && kept.includes(f.file); if (f.kept) have.add(f.file); }
      for (const f of this.files.values()) f.state = !f.file.startsWith(LOCAL) || have.has(f.file) ? 'here' : 'absent';
      this.probed = true; this.missing = [...this.files.values()].filter(f => f.state === 'absent' && !this.extra(f)).length;
      console.info(`${this.log}: ${this.count - this.missing} of ${this.count} of the owner's recordings on this computer${this.missing ? ' — the missing ones run silent on the same clock' : ''}`); this.ui(true);
    })());
  }
  // the files he has chosen → each to the recording it is, by its name (show/01.mp3 … 13.mp3, 00-login.mp3, 04-ive-got-a-clipboard.mp3), kept; the show uses them at once
  async choose(list) {
    let n = 0; this.picking = 'Keeping your recordings…'; this.ui(true);
    for (const q of list) { const path = (q.webkitRelativePath || q.name).replace(/\\/g, '/'), name = path.split('/').pop().toLowerCase(), f = [...this.files.values()].find(x => x.file.split('/').pop() === name && (isBed(x.file) || !path.split('/').some(d => /^(double-double|worst-kept-secret|wrong-way)$/.test(d) && !x.file.includes(`/${d}/`))));   // (another show's folder may have a file of the same name)
      if (!f || !q.size) continue; n++; this.picking = `Keeping your recordings… ${n}`; this.ui(true); const b = new Blob([await q.arrayBuffer()], { type: 'audio/mpeg' }); try { await this.keep.put(f.file, b); f.kept = true; f.state = 'here'; } catch (e) { this.picking = 'This browser would not keep them (is it a private window, or full?): they play until the page is closed.'; if (f.url) URL.revokeObjectURL(f.url); f.url = URL.createObjectURL(b); f.held = true; f.state = 'here'; } }
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* as it is */ }
    this.missing = [...this.files.values()].filter(f => f.state === 'absent' && !this.extra(f)).length; if (/^Keeping/.test(this.picking)) this.picking = n ? '' : `None of those is one of the show's recordings: choose the folder ${this.spec.folder} (${this.spec.hint}).`; this.ui(true); this.host.changed(); return n;
  }
  fetchFile(f) {
    if (!f || f.url || f.wait || f.state !== 'here') return; if (!f.kept && !f.disk) this.requests.push(f.file);
    f.wait = (f.disk ? Promise.resolve(fileOf(f.file)) : f.kept ? this.keep.get(f.file).then(b => b || Promise.reject(new Error('no longer kept'))) : fetch(f.file).then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.blob(); })).then(b => { f.wait = null; if (this.dead) return; f.url = URL.createObjectURL(b); this.ui(true); }, e => { f.wait = null; f.state = 'failed'; console.warn(`${this.log}: ${f.file} could not be read (${e && e.message || e}): it runs silent`); });
  }
  // the recordings of the next two minutes are held; the rest are let go (fetched again on a seek back)
  warm() {
    const near = new Set(), D = this.D, P = Math.max(0, this.P), I = D.interval, Q = P >= I.t0 && P < D.act2 ? D.act2 : P; for (const c of D.clips) if (c.P0 < Q + 130 && c.P0 + c.len > P - 5 && (!c.when || c.when(this.has))) near.add(c.file);
    for (const f of this.files.values()) if (near.has(f.file)) this.fetchFile(f); else if (f.url && !f.held) { for (const c of D.clips) if (c.file === f.file) this.drop(c.id); URL.revokeObjectURL(f.url); f.url = null; }
  }
  drop(id) { const e = this.els.get(id); if (!e) return; e.a.pause(); e.a.removeAttribute('src'); e.a.load(); if (e.nodes) for (const n of e.nodes) try { n.disconnect(); } catch (x) { /* gone */ } this.els.delete(id); }
  elOf(c) {
    const f = this.files.get(c.file); let e = this.els.get(c.id); if (!f.url) return null; if (!e) { const a = new Audio(); a.preload = 'auto'; a.src = f.url; e = { a, nodes: null }; this.els.set(c.id, e); }
    if (!e.nodes && !e.plain) { const x = this.host.ctx(); if (x) try { const s = x.ctx.createMediaElementSource(e.a), g = x.ctx.createGain(); g.gain.value = 0; s.connect(g); g.connect(x.input); Object.assign(e, { nodes: [s, g], g, ctx: x.ctx, routed: !!x.routed }); } catch (q) { e.plain = true; } }
    return e;
  }
  // (a clip may stand in for another: c.when(has) says whether it is the one to play, has(file): is it on this computer)
  extra(f) { return isBed(f.file) || !!(this.D.optional && this.D.optional.has(f.file)); }   // (a recording that need not exist: its absence is nobody's business)
  get count() { return [...this.files.values()].filter(f => !this.extra(f)).length; }
  has = f => { const q = this.files.get(f); return !!q && q.state === 'here'; };
  now(P = this.P) { return this.D.clips.filter(c => P >= c.P0 && P < c.P0 + c.len && (!c.when || c.when(this.has))); }
  // one frame of sound: every clip due plays its own second; → how far the first one's own clock is ahead of P (null: nothing to follow)
  sound() {
    const due = this.mode === 'play' ? this.now() : [], ids = new Set(due.map(c => c.id)); let live = null; this.note = '';
    if (this.mode === 'play') for (const c of this.D.clips) {   // (a short cut between two backings: its player stands at its first note before its time comes, and is let go after)
      if (!c.brief || ids.has(c.id) || (c.when && !c.when(this.has))) continue; const soon = c.P0 > this.P && c.P0 < this.P + 4; if (!soon) { if (this.els.has(c.id) && (this.P > c.P0 + c.len + 1 || this.P < c.P0 - 5)) this.drop(c.id); continue; }
      const f = this.files.get(c.file); if (!f.url || this.host.level(false) * this.host.volume() <= 0.0005) continue; const e = this.elOf(c); if (e && e.a.paused && e.a.readyState >= 1 && !e.a.seeking && Math.abs(e.a.currentTime - c.from) > 0.01) e.a.currentTime = c.from;
    }
    for (const [id, e] of this.els) if (!ids.has(id) && !e.a.paused) e.a.pause();
    for (const c of due) {
      if (this.hand && this.hand.clip === c.id) continue;       // (the hand-over plays it itself)
      const f = this.files.get(c.file), t = this.P - c.P0, want = c.from + t;
      if (!f.url) { this.note = f.state === 'absent' ? 'silent: this recording is not on this computer' : f.state === 'failed' ? 'silent: the recording would not load' : f.state === 'unknown' ? 'looking for the recording…' : 'loading the recording…'; continue; }
      const e = this.elOf(c), a = e.a, lv = this.host.level(e.routed) * this.host.volume() * (c.gain ? c.gain(t) : 1) * (c.id === 'entracte' && this.bed && this.bed.src && t < BED.bar ? Math.sin(Math.PI / 2 * t / BED.bar) : 1), heard = this.host.level(e.routed) * this.host.volume();
      if (heard <= 0.0005) { if (!a.paused) a.pause(); continue; }
      if (a.readyState >= 1 && !a.seeking && Math.abs(a.currentTime - want) > (a.paused ? 0.15 : 0.6)) a.currentTime = want;
      if (e.g) { if (Math.abs(e.g.gain.value - lv) > 0.001) e.g.gain.setTargetAtTime(lv, e.ctx.currentTime, c.brief ? 0.006 : 0.04); if (a.volume !== 1) a.volume = 1; } else a.volume = cl(lv);
      if (a.paused && !e.starting && a.readyState >= 1) { e.starting = true; a.play().then(() => { e.starting = false; this.blocked = false; if (this.mode !== 'play') a.pause(); }, x => { e.starting = false; if (x && x.name === 'NotAllowedError') this.blocked = true; }); }
      if (this.blocked) this.note = 'click anywhere to let the sound play';
      if (live === null && !c.brief && !a.paused && !a.seeking && a.readyState >= 2 && Math.abs(a.currentTime - want) < 0.6) live = a.currentTime - want;
    }
    return live;
  }
  // the computer's noises between two moments of the clock (a seek jumps over them)
  noises(P0, P1) {
    if (!this.fx || P1 <= P0 || P1 - P0 > 0.6) return; let x = null; for (const e of this.fx) { if (e.P < P0) continue; if (e.P >= P1) break; x = x || this.host.ctx(); if (!x) return; const lv = this.host.level(!!x.routed) * this.host.volume(); if (lv > 0.01) { noise1(x, e.what, lv); this.played = (this.played || 0) + 1; } }
  }
  // ---- the bed: → 0..1, how much of it this moment wants
  get bedHere() { return BED.files.find(q => this.has(q[0]) && !(this.bed && this.bed.failed === q[0])) || null; }
  bedWant() {
    const { seg, t, top } = this.spec.at(this.D, this.P), H = this.hand; if (top) return this.mode === 'hold' ? 1 : 0; if (this.mode !== 'play') return 0; if (H) return H.ctx.currentTime < H.at + BED.bar ? 1 : 0;
    return seg.k === 'open' ? 1 - ramp(t, seg.dur - 5.6, seg.dur - 2.6) : seg.k === 'close' ? ramp(t, seg.dur - BED.in, seg.dur) : seg.k === 'interval' ? 1 : seg.k === 'entracte' ? Math.cos(Math.PI / 2 * cl(t / BED.bar)) : 0;
  }
  decode(file, x) { const f = this.files.get(file); if (!f.kept && !f.disk) this.requests.push(f.file); return (f.disk ? fileOf(file).arrayBuffer() : f.kept ? this.keep.get(f.file).then(b => b.arrayBuffer()) : fetch(f.file).then(r => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`HTTP ${r.status}`))))).then(b => x.ctx.decodeAudioData(b)); }
  bedTick(dt) {
    const Q = this.bedHere; if (!Q) return; const B = this.bed || (this.bed = { buf: null, wait: false, src: null, k: 0, level: 0, sent: 0, login: null }), want = this.host.music && !this.host.music() && !this.hand ? 0 : this.bedWant(), S = this.spec.at(this.D, this.P), soon = this.mode === 'play' && S.seg.k === 'close';
    if (!want && !B.src && !soon) { B.k = B.level = 0; if (B.buf || B.login) { B.rest = (B.rest || 0) + dt; if (B.rest > 8 && !this.hand) B.buf = B.login = null; } return; } B.rest = 0; const x = this.host.ctx(); if (!x) return;   // (decoded they are 140 MB: let go when it is over)
    if (!B.buf) { if (B.wait) return; B.wait = true; this.decode(Q[0], x).then(b => { B.wait = false; if (!this.dead) B.buf = b; }, e => { B.wait = false; B.failed = Q[0]; console.warn(`${this.log}: the loop before the show could not be read (${e && e.message || e})`); }); return; }
    if (S.top && !B.login && !B.wait) { const c = this.D.clips.find(q => q.id === 'login'); if (c && this.has(c.file)) { B.wait = true; this.decode(c.file, x).then(b => { B.wait = false; if (!this.dead) B.login = b; }, () => { B.wait = false; B.login = null; }); } }
    B.k = want > B.k ? Math.min(want, B.k + dt / BED.in) : Math.max(want, B.k - dt / 0.5); const lv = B.level = B.k * BED.gain * this.host.level(!!x.routed) * this.host.volume();   // (up over two seconds wherever he comes to it; down as the evening asks, or in half a second when it is stopped)
    if (lv > 0.0004 && !B.src) {
      const g = B.g = x.ctx.createGain(), f = B.fade = x.ctx.createGain(), four = 4 * BED.bar, n = Math.round(Q[1] / four), end = this.D.interval.t0 + this.D.interval.dur; g.gain.value = 0; f.connect(g); g.connect(x.input); B.ctx = x.ctx; B.len = Q[1]; B.keys = Q[2]; B.sent = 0;
      this.bedFrom(x.ctx.currentTime + 0.05, Math.floor(Math.random() * n) * four + (S.top ? 0 : four - ((end - this.P) % four)));   // (each use begins at another block; in the interval so that a block ends as the interval does)
    }
    if (B.src && (Math.abs(lv - B.sent) > 0.0004 || (!lv && B.sent))) { B.sent = lv; B.g.gain.setTargetAtTime(lv, B.ctx.currentTime, 0.03); } if (B.src && !B.k) this.bedStop();
  }
  // the loop from second `pos` of itself, at `when` on the audio clock (over from whatever it was playing, in 30 ms)
  bedFrom(when, pos) { const B = this.bed, s = B.ctx.createBufferSource(), e = B.ctx.createGain(); s.buffer = B.buf; s.loop = true; s.loopEnd = Math.min(B.buf.duration, B.len); s.connect(e); e.connect(B.fade); if (B.src) { e.gain.setValueAtTime(0, when); e.gain.linearRampToValueAtTime(1, when + 0.03); B.e.gain.setValueAtTime(1, when); B.e.gain.linearRampToValueAtTime(0, when + 0.03); B.src.stop(when + 0.05); } pos %= B.len; s.start(when, pos); B.src = s; B.e = e; B.t0 = when; B.pos = pos; }
  bedStop() { const B = this.bed; if (!B || !B.src) return; const { src, g } = B; src.onended = () => { src.disconnect(); g.disconnect(); }; try { src.stop(B.ctx.currentTime + 0.15); } catch (e) { /* gone */ } B.src = null; B.sent = 0; }
  // ---- THE HAND-OVER, from the top: when the login starts, and what the loop does until then
  handOver() {
    const B = this.bed, c = this.D.clips.find(q => q.id === 'login'); this.hand = null; if (!B || !B.src || !B.login || !c || B.k < 0.2 || (this.host.music && !this.host.music())) return; const now = B.ctx.currentTime, bar = BED.bar, four = 4 * bar, posAt = t => B.pos + t - B.t0, open = c.P0;
    const need = now + 0.12 + open + BED.downbeat, down = need + (bar - (posAt(need) % bar)) % bar, away = t => B.keys && BED.away.includes(Math.floor(((posAt(t) + 0.01) % B.len) / four));   // `down`: the bar line the login's downbeat falls on
    let clash = false; for (let t = now; t < down + bar; t += bar / 2) clash = clash || away(t); if (clash) { const a = now + 0.06, j = a + (bar - (posAt(a) % bar)) % bar; this.jumped = BED.plain[Math.floor(Math.random() * BED.plain.length)]; this.bedFrom(j, this.jumped * four); } else this.jumped = null;
    const at = down - BED.downbeat, s = B.ctx.createBufferSource(), u = B.ctx.createGain(), o = B.ctx.createGain(), x = this.host.ctx(); s.buffer = B.login; s.connect(u); u.connect(o); o.connect(x ? x.input : B.ctx.destination); o.gain.value = 0; u.gain.setValueAtTime(0, now); u.gain.setValueCurveAtTime(curve(k => Math.sin(Math.PI / 2 * k) * (BED.gain + (1 - BED.gain) * k)), at, bar); B.fade.gain.setValueCurveAtTime(curve(k => Math.cos(Math.PI / 2 * k)), at, bar); s.start(at);
    this.hand = { ctx: B.ctx, at, down, t0: at - open, end: at + c.len, src: s, out: o, routed: !!(x && x.routed), open, clip: c.id };
  }
  handTick() {                                                // the evening's clock is the audio's until the login is over
    const H = this.hand, t = H.ctx.currentTime, lv = this.host.level(H.routed) * this.host.volume(); if (Math.abs(lv - (H.sent || 0)) > 0.001) { H.sent = lv; H.out.gain.setTargetAtTime(lv, t, 0.02); } this.P = Math.max(this.P, 0, t - H.t0); if (t < H.t0) this.note = 'starting on the bar…'; if (t >= H.end) this.handOff(true);
  }
  handOff(done) { const H = this.hand; if (!H) return; this.hand = null; H.src.onended = () => { H.src.disconnect(); H.out.disconnect(); }; if (!done) { H.out.gain.cancelScheduledValues(0); H.out.gain.setTargetAtTime(0, H.ctx.currentTime, 0.02); try { H.src.stop(H.ctx.currentTime + 0.12); } catch (e) { /* over */ } } }
  hush() { for (const e of this.els.values()) if (!e.a.paused) e.a.pause(); }
  play() { const top = this.P <= 0 || this.mode === 'after'; if (top) this.P = 0; this.mode = 'play'; if (top) this.handOver(); this.wall = 0; this.probe(); this.ui(true); this.host.changed(); return this.state(); }
  pause() { this.handOff(); if (this.mode === 'play') this.mode = 'pause'; this.hush(); this.ui(true); this.host.changed(); return this.state(); }
  stop() { this.handOff(); this.mode = 'hold'; this.P = -1; this.hush(); this.ui(true); this.host.changed(); return this.state(); }
  seek(P) { if (!Number.isFinite(+P)) return null; this.handOff(); this.P = cl(+P, -1, this.D.len); if (this.mode === 'hold' || this.mode === 'after') this.mode = 'pause'; if (this.P < 0) this.mode = 'hold'; this.ui(true); this.host.changed(); return this.state(); }
  item(id, t = 0) { const it = typeof id === 'number' ? this.D.items[id] : this.D.byId.get(id); return it ? this.seek(it.P + (+t || 0)) : null; }
  skipInterval() { const D = this.D; if (this.P >= D.interval.t0 && this.P < D.act2) this.P = D.act2; this.host.changed(); this.ui(true); return this.state(); }
  // one frame: the clock is the playing recording's when it runs in step, else dt; a hidden tab's silent time is made up on return
  tick(dt) {
    const now = performance.now(), gap = this.wall ? (now - this.wall) / 1000 : dt, D = this.D; this.wall = now; if (this.probed || this.mode === 'play') this.warm();
    if (this.mode === 'play') {
      const waiting = this.now().some(c => { if (this.hand && this.hand.clip === c.id) return false; const f = this.files.get(c.file); return !f.url && (f.wait || f.state === 'unknown' || f.state === 'here'); }), live = this.sound();
      const P0 = this.P; if (this.hand) this.handTick(); else if (waiting) { if (!this.probed) this.probe(); } else this.P += live !== null ? cl(live, -0.2, 0.5) : gap > 1 ? gap : Math.min(dt, 0.25);
      this.noises(P0, this.P);
      const end = D.len + this.spec.after - 0.01; if (this.P >= end) { this.P = end; this.mode = 'after'; this.hush(); }
    } else this.hush();
    this.bedTick(Math.min(dt, 0.25));
    this.ui(); return this.mode === 'play';
  }
  // the item the clock is in: a song while one is on, else its scene
  itemNow() { const { seg, t } = this.spec.at(this.D, this.P); if (this.P < 0) return null; const c = this.D.items.find(i => i.kind === 'song' && this.P >= i.P && this.P < i.P + i.len); return c ? { it: c, at: this.P - c.P } : seg.item ? { it: seg.item, at: t } : null; }
  state() { const { seg, t, top } = this.spec.at(this.D, this.P), n = this.itemNow(); return { mode: this.mode, P: +this.P.toFixed(2), part: top ? 'top' : seg.k, act: seg.act, scene: seg.scene ? seg.scene.id : null, t: +t.toFixed(2), item: n ? { i: n.it.i, id: n.it.id, title: n.it.title, at: +n.at.toFixed(2), of: n.it.len } : null, name: top ? 'The house is open' : seg.name, left: +(seg.dur - t).toFixed(1), note: this.note, probed: this.probed, missing: this.missing, bed: this.bed && this.bed.src ? +this.bed.level.toFixed(3) : 0, curtain: +this.spec.curtainAt(this.D, this.P).toFixed(2), sounding: [...(this.hand && this.hand.ctx.currentTime > this.hand.at ? [`${this.hand.clip} ${(this.hand.ctx.currentTime - this.hand.at).toFixed(1)}`] : []), ...[...this.els].filter(([, e]) => !e.a.paused).map(([k, e]) => `${k} ${e.a.currentTime.toFixed(1)}`)] }; }
  dispose() { this.dead = true; this.deaf(); this.hush(); this.handOff(); this.bedStop(); for (const id of [...this.els.keys()]) this.drop(id); for (const f of this.files.values()) if (f.url) { URL.revokeObjectURL(f.url); f.url = null; } removeEventListener('pointerdown', this.fin); removeEventListener('keydown', this.fin); if (this.el) this.el.remove(); this.el = null; }
  // ---- THE PANEL
  panel(on) { if (on === undefined) on = !this.el || this.el.hidden; if (on && !this.el) this.build(); if (this.el) this.el.hidden = !on; if (on) this.ui(true); return on; }
  build() {
    if (!document.getElementById('wksp-css')) { const css = document.createElement('style'); css.id = 'wksp-css'; css.textContent = `#wksp { position: absolute; bottom: 52px; right: 12px; width: 340px; max-height: calc(100% - 120px); overflow: auto; background: rgb(23,21,27); border: 1px solid var(--line); border-radius: 6px; padding: 10px 12px; display: grid; gap: 6px; z-index: 20; font-size: 12px; }
#wksp[hidden] { display: none; } #wksp .row { display: flex; flex-wrap: wrap; gap: 4px; align-items: center; } #wksp button { padding: 4px 8px; font-size: 12px; } #wksp .head { display: flex; justify-content: space-between; align-items: center; } #wksp .head b { font-size: 13px; }
#wksp .st { font: 11px var(--mono); white-space: pre-wrap; } #wksp .note { color: var(--muted); font-size: 11px; } #wksp input[type=range] { width: 100%; } #wksp h4 { margin: 4px 0 0; font-size: 11px; color: var(--muted); font-weight: 500; }
#wksp .ro { display: grid; gap: 2px; } #wksp .ro button { text-align: left; display: flex; justify-content: space-between; gap: 6px; } #wksp .ro button.song { margin-left: 14px; } #wksp .ro button[aria-current="true"] { border-color: var(--accent); color: var(--accent); }
@media (max-width: 640px) { #wksp { width: calc(100% - 24px); } }`; document.head.append(css); }
    const el = this.el = document.createElement('div'); el.id = 'wksp'; el.hidden = true;
    el.innerHTML = `<div class="head"><b>${this.spec.title} · the Van Wezel</b><button class="x" title="Hide the panel (the show runs on)">Hide</button></div><div class="st"></div>
<div class="row"><button class="pl">▶ Play</button><button class="pa">❚❚ Pause</button><button class="so" title="To the top of the show, held for Play">■ Stop</button><button class="sk" title="${this.spec.skip || "Straight to the Entr'acte: the band under the house lights"}">Skip the intermission</button><button class="vw" title="The centre stalls">Seats</button><button class="mu" title="The quiet music before the show, in the interval and after it" hidden></button></div>
<input class="sc" type="range" min="0" max="${Math.round(this.D.len)}" step="1" value="0" aria-label="Where the show is (seconds from the start)"><div class="note au"></div><div class="row pk" hidden><button class="fo">Choose my recordings…</button><input type="file" webkitdirectory multiple hidden></div><h4>Act One</h4><div class="ro r1"></div><h4>Act Two</h4><div class="ro r2"></div>`;
    const q = s => el.querySelector(s);
    q('.x').addEventListener('click', () => { this.panel(false); this.host.hud(false); }); q('.pl').addEventListener('click', () => this.play()); q('.pa').addEventListener('click', () => this.pause()); q('.so').addEventListener('click', () => this.stop());
    q('.fo').addEventListener('click', () => { if (typeof showDirectoryPicker !== 'function') return q('.pk input').click(); this.picking = 'Choosing the folder…'; this.ui(true); pick().then(n => { this.picking = n === 0 ? 'None of the shows\' recordings are in that folder.' : ''; this.ui(true); }, e => { this.picking = `That folder could not be read (${e && e.message || e}).`; this.ui(true); }); }); q('.fo').title = `Choose the folder ${this.spec.folder} on your computer, once: this browser keeps the songs for the show. Nothing is uploaded.`; q('.pk input').addEventListener('change', e => { this.choose([...e.target.files]); e.target.value = ''; });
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
    set(q('.au'), this.picking ? this.picking : !this.probed ? 'Looking for your recordings on this computer…' : this.missing ? `${this.missing} of the ${this.count} recordings ${this.missing === 1 ? 'is' : 'are'} not included with the game, so ${this.missing === 1 ? 'it runs' : 'they run'} silent. If you have them, press Choose my recordings and pick the folder ${this.spec.folder}: this browser keeps them on this computer, and nothing is uploaded.` : this.spec.full);
    const cur = s.item ? s.item.i : -1, sc = this.D.byId.get(s.scene), sci = sc ? sc.i : -1; for (const b of el.querySelectorAll('.ro button')) { const v = String(+b.dataset.i === cur || +b.dataset.i === sci); if (b.getAttribute('aria-current') !== v) b.setAttribute('aria-current', v); }
  }
}

