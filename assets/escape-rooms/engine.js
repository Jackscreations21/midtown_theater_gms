// THE ESCAPE ROOMS' GAME: one room's puzzle machine (from rooms.json), its clock and hints, the solve and reset as things that
// can be played, wound back or jumped into, and THE TRANSPORT: a set taken to nine wagons and out to the store, and put in again,
// as a pure function of time. No three.js scene of its own, no clock but the dt it is given. docs/escape-rooms/room-module.md.
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b), S = v => String(v), clone = v => v && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v;
const sameSet = (a, b) => Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every(x => b.some(y => S(x) === S(y)));
const ease = k => { k = k < 0 ? 0 : k > 1 ? 1 : k; return k * k * (3 - 2 * k); };
const GROW = { sequence: 1, rhythm: 1, path: 1, jugs: 1 }, SETS = { switches: 1, subset: 1, presses: 1, place: 1, hold: 1 };

/* ---- the answer a type wants, and the untouched value */
export function answerOf(p, input) {
  const s = p.solution.input; if (input && input.answer !== undefined) return clone(input.answer);
  if (s.type === 'switches') return clone(s.on); if (s.type === 'place') return clone((input && input.parts) || s.props || []); if (s.type === 'play') return true; return clone(s.value ?? true);
}
const blankOf = (p, input) => input && input.initial !== undefined ? clone(input.initial) : SETS[p.solution.input.type] || GROW[p.solution.input.type] ? [] : p.solution.input.type === 'order' ? [] : null;

export class RoomGame {
  constructor(data, o = {}) {
    this.data = data; this.o = o; this.room = null; this.L = {}; this.P = {}; this.props = {}; this.mech = {}; this.speed = 1; this.playSeconds = (o.playMinutes || 60) * 60; this.left = this.playSeconds; this.running = false; this.mode = 'free'; this.fin = -1; this.helpers = 0; this.hints = 0; this.bag = [];
    for (const p of data.puzzles) this.P[p.id] = { p, state: 'waiting', value: null, t: 0, hints: 0, wrong: 0, on: new Set(), held: 0 };
    for (const p of data.props) this.props[p.id] = { p, state: p.from ? 'hidden' : 'home', parts: null };
    for (const p of data.puzzles) { const E = p.solve.effects, sum = E.reduce((a, e) => a + e.seconds, 0), seq = sum <= p.solve.seconds + 0.01; let at = 0; for (const e of E) { this.mech[e.mechanism] = { k: 0, puzzle: p.id, at: seq ? at : 0, seconds: e.seconds, shown: -1 }; at += e.seconds; } }
  }
  on(ev, fn) { for (const e of ev.split('|').map(s => s.trim().replace(/'/g, ''))) (this.L[e] ??= []).push(fn); return this; }
  emit(ev, ...a) { for (const f of this.L[ev] || []) f(...a); }
  attach(room) {                 // the module's room: everything to its reset pose
    this.room = room; for (const [id, q] of Object.entries(room.props || {})) if (this.props[id] && q.parts) { this.props[id].parts = {}; for (const k in q.parts) this.props[id].parts[k] = 'home'; }
    this.blank(true); return this;
  }
  inp(id) { return (this.room && this.room.inputs && this.room.inputs[id]) || {}; }
  state(id) { return this.P[id]?.state; } value(id) { return this.P[id]?.value; }
  can(id) { return !id || (this.P[id] && this.P[id].state === 'ready' && !this.frozen); }
  met(n) { return this.P[n] ? this.P[n].state === 'done' : this.props[n] ? this.props[n].state !== 'hidden' : true; }
  refresh() { for (const p of this.data.puzzles) { const q = this.P[p.id]; if (q.state === 'waiting' && p.needs.every(n => this.met(n))) { q.state = 'ready'; this.emit('ready', p.id); } } }
  show(id, o = {}) { const i = this.inp(id), q = this.P[id]; if (i.show) i.show(clone(q.value), { solved: q.state === 'done' || q.state === 'solving', instant: !!o.instant }); }
  judge(id) { const p = this.P[id].p, i = this.inp(id), v = this.P[id].value, a = answerOf(p, i), t = p.solution.input.type; if (typeof i.judge === 'function') return !!i.judge(clone(v)); if (SETS[t]) return sameSet(v, a); if (typeof a === 'object' && a) return eq(v, a) || S(JSON.stringify(v)) === S(JSON.stringify(a)); return S(v).toUpperCase() === S(a).toUpperCase(); }
  refuse(id) { this.emit('refused', id, this.P[id]?.state); return false; }
  after(id) { const i = this.inp(id); this.emit('input', id, this.P[id].value); this.show(id); if (i.judge === 'submit') return false; if (this.judge(id)) { this.solve(id); return true; } return false; }
  mistake(id) { const q = this.P[id], i = this.inp(id); q.wrong++; if (i.wrong) i.wrong(clone(q.value)); this.emit('wrong', id); }
  set(id, v) { if (!this.can(id)) return this.refuse(id); if (eq(this.P[id].value, v)) return false; this.P[id].value = clone(v); return this.after(id); }
  push(id, x) { if (!this.can(id)) return this.refuse(id); const q = this.P[id], a = answerOf(q.p, this.inp(id)); q.value = [...(q.value || []), x]; if (this.inp(id).judge) return this.after(id); const n = q.value.length; if (Array.isArray(a) && S(a[n - 1]) !== S(x)) { this.show(id); this.mistake(id); q.value = blankOf(q.p, this.inp(id)); this.show(id); this.emit('input', id, q.value); return false; } return this.after(id); }
  toggle(id, x) { if (!this.can(id)) return this.refuse(id); const q = this.P[id], v = q.value || []; q.value = v.some(y => S(y) === S(x)) ? v.filter(y => S(y) !== S(x)) : [...v, x]; return this.after(id); }
  clear(id) { if (!this.can(id)) return this.refuse(id); this.P[id].value = blankOf(this.P[id].p, this.inp(id)); this.show(id); this.emit('input', id, this.P[id].value); return true; }
  submit(id) { if (!this.can(id)) return this.refuse(id); if (this.judge(id)) { this.solve(id); return true; } this.mistake(id); return false; }
  hold(id, part, on) { const q = this.P[id]; if (!q) return; if (on && !this.can(id)) { if (!q.told) { q.told = true; this.refuse(id); } return; } q.told = on && q.told; if (on) q.on.add(S(part)); else q.on.delete(S(part)); }
  holdTick(id, dt) {              // the rest of the hands: companions, or the sprung wedge if he is alone
    const q = this.P[id], s = q.p.solution.input; if (s.type !== 'hold' || q.state !== 'ready') return; const all = s.value.map(S);
    if (q.on.size) { q.held += dt; q.value = q.wedge = all.slice(); this.show(id); this.emit('holding', id, q.held / s.sec, all.filter(x => !q.on.has(x)), this.helpers >= (s.people || 2) - 1 ? 'helpers' : 'wedge'); const w = this.inp(id).work; if (w) w(Math.min(1, q.held / s.sec), q.held); if (q.held >= Math.min(s.sec, this.o.holdMax ?? 12)) { q.on.clear(); this.solve(id); } }
    else if (q.held > 0) { q.held = Math.max(0, q.held - dt * 2); q.value = []; this.show(id); const w = this.inp(id).work; if (w) w(q.held / s.sec, q.held); }
  }
  /* ---- the pockets */
  prop(pid) { const [a, b] = pid.split('.'), q = this.props[a]; return q && { q, a, b, st: b ? (q.parts || {})[b] : q.state, vis: q.state !== 'hidden' }; }
  propState(pid) { const r = this.prop(pid); return !r ? undefined : !r.vis ? 'hidden' : r.st; }
  has(pid) { return this.propState(pid) === 'held'; }
  setProp(pid, st, quiet) { const r = this.prop(pid); if (!r) return; if (r.b) r.q.parts[r.b] = st; else { r.q.state = st; if (r.q.parts && st !== 'held') for (const k in r.q.parts) r.q.parts[k] = st === 'hidden' ? 'home' : st; } if (st === 'held') { if (!this.bag.includes(pid)) this.bag.push(pid); } else this.bag = this.bag.filter(x => x !== pid && !(x.startsWith(pid + '.') && !r.b)); this.showProp(r.a); if (!quiet) this.emit('prop', pid, st); }
  take(pid) { if (this.propState(pid) !== 'home') return false; this.setProp(pid, 'held'); return true; }
  use(pid) { if (!this.has(pid)) return false; this.setProp(pid, 'used'); return true; }
  selected(pre) { const L = pre ? this.bag.filter(x => x === pre || x.startsWith(pre + '.')) : this.bag; return L[L.length - 1] || null; }      // what is in his hand: the last taken, or the one whose number he pressed
  pick(pid) { if (!this.bag.includes(pid)) return; this.bag = this.bag.filter(x => x !== pid).concat(pid); this.emit('hand', pid); }
  drop(pid) { this.setProp(pid, 'home'); return true; }
  showProp(a) { const m = (this.room && this.room.props || {})[a], q = this.props[a]; if (!m) return; const one = (d, st) => { if (d.object) d.object.visible = q.state !== 'hidden' && st === 'home'; if (d.used && d.used.isObject3D) d.used.visible = q.state !== 'hidden' && st === 'used'; if (d.show) d.show(q.state === 'hidden' ? 'hidden' : st); }; if (m.parts) for (const k in m.parts) one(m.parts[k], q.parts[k]); if (!m.parts || m.object) one(m, q.state); }
  /* ---- solving */
  spend(p) {                      // what the answer took is used; of several (six bricks, three wanted) the others go home
    const a = answerOf(p, this.inp(p.id)); for (const n of p.needs) { const q = this.props[n]; if (!q || q.state === 'hidden') continue; const some = q.parts && Array.isArray(a) && a.some(x => S(x) in q.parts); if (!some) { this.setProp(n, 'used', true); continue; } for (const k in q.parts) this.setProp(n + '.' + k, a.some(x => S(x) === k) ? 'used' : 'home', true); } }
  solve(id, o = {}) {             // plays its effects; instant: straight to done
    const q = this.P[id]; if (!q || q.state === 'done' || q.state === 'solving') return false; const i = this.inp(id); q.value = answerOf(q.p, i); q.state = 'solving'; q.t = 0; q.on.clear(); this.spend(q.p); this.show(id, o); this.emit('solve', id, o); if (o.instant) { q.t = 1e9; this.finishSolve(id, o); } return true;
  }
  finishSolve(id, o = {}) {
    const q = this.P[id]; q.state = 'done'; for (const e of q.p.solve.effects) this.setMech(e.mechanism, 1, 1); for (const u of q.p.unlocks) if (this.props[u] && this.props[u].state === 'hidden') this.setProp(u, 'home', true); this.show(id, { instant: true }); this.emit('done', id, o); this.refresh();
    if (this.data.puzzles.every(p => this.P[p.id].state === 'done')) { this.emit('all', o); if (o.instant) this.setFinale(this.data.finale.seconds); else { this.fin = 0; this.running = false; } }
  }
  setMech(n, k, dir = 1) { const m = this.mech[n]; if (!m) return; const was = m.k; m.k = k; if (m.shown === k) return; m.shown = k; const f = this.room && this.room.mechanisms && this.room.mechanisms[n]; if (f) f(k, { dir, t: k * m.seconds }); if (dir > 0 && this.live) for (const [at, s, g] of ((this.room.cues || {})[n] || [])) if (was <= at && k > at || (at === 0 && was === 0 && k > 0)) this.o.sfx && this.o.sfx(s, { gain: g || 1 }); }
  setFinale(t) { const was = this.fin; this.fin = t; if (this.room && this.room.finale) this.room.finale(Math.max(0, t)); if (this.live) for (const [at, s, g] of (this.room.finaleCues || [])) if (was < at && t >= at) this.o.sfx && this.o.sfx(s, { gain: g || 1 }); }
  /* ---- time */
  tick(dt) {
    if (this.frozen || !this.room) return false; dt *= this.speed; let busy = false; this.live = true;
    for (const p of this.data.puzzles) { const q = this.P[p.id]; if (q.state === 'solving') { busy = true; q.t += dt; for (const e of p.solve.effects) { const m = this.mech[e.mechanism]; this.setMech(e.mechanism, Math.min(1, Math.max(0, (q.t - m.at) / m.seconds)), 1); } if (q.t >= p.solve.seconds) this.finishSolve(p.id); } else if (q.state === 'ready' && p.solution.input.type === 'hold') { this.holdTick(p.id, dt); busy ||= q.held > 0; } }
    if (this.fin >= 0 && this.fin < this.data.finale.seconds) { busy = true; const t = Math.min(this.data.finale.seconds, this.fin + dt); this.setFinale(t); if (t >= this.data.finale.seconds) this.emit('finale'); }
    if (this.running) { const a = this.left; this.left = Math.max(0, this.left - dt); if (a > 0 && this.left === 0) { this.running = false; this.emit('timeout'); } }
    this.live = false; return busy;
  }
  start() { this.running = true; this.emit('state', 'in play'); }
  current() { return this.data.puzzles.filter(p => this.P[p.id].state === 'ready').map(p => p.id); }
  hint(id, n) { const c = this.current(); id = id || c.slice().sort((a, b) => this.P[a].hints - this.P[b].hints || this.data.puzzles.findIndex(p => p.id === a) - this.data.puzzles.findIndex(p => p.id === b))[0]; if (!id) return null; const q = this.P[id], i = Math.min(2, n ?? q.hints); q.hints = Math.max(q.hints, i + 1); this.hints++; const text = q.p.hints[i]; this.emit('hint', id, i, text); return { id, i, text }; }
  /* ---- back to the beginning, all at once */
  blank(quiet) {
    this.fin = -1; if (this.room && this.room.finale) this.room.finale(0); for (const n in this.mech) { this.mech[n].shown = -1; this.setMech(n, 0, -1); }
    for (const p of this.data.props) this.setProp(p.id, p.from ? 'hidden' : 'home', true); this.bag = [];
    for (const p of this.data.puzzles) { const q = this.P[p.id]; q.state = 'waiting'; q.value = blankOf(p, this.inp(p.id)); q.t = q.held = q.hints = q.wrong = 0; q.on.clear(); this.show(p.id, { instant: true }); }
    this.left = this.playSeconds; this.running = false; this.hints = 0; this.refresh(); if (!quiet) this.emit('reset');
  }
  // the whole game in a few numbers, and put back (a room reloaded at another detail)
  snapshot() { return { done: this.data.puzzles.filter(p => ['done', 'solving'].includes(this.P[p.id].state)).sort((a, b) => a.order - b.order).map(p => p.id), val: Object.fromEntries(this.data.puzzles.filter(p => this.P[p.id].state === 'ready').map(p => [p.id, clone(this.P[p.id].value)])), props: Object.fromEntries(Object.entries(this.props).map(([k, q]) => [k, { s: q.state, p: q.parts && { ...q.parts } }])), bag: [...this.bag], left: this.left, running: this.running, fin: this.fin, helpers: this.helpers, hints: this.hints }; }
  restore(n) { this.blank(true); for (const id of n.done) this.solve(id, { instant: true, visitors: true }); for (const k in n.props) { const q = this.props[k]; if (!q) continue; q.state = n.props[k].s; if (q.parts && n.props[k].p) Object.assign(q.parts, n.props[k].p); this.showProp(k); } for (const id in n.val) if (this.P[id] && this.P[id].state === 'ready') { this.P[id].value = clone(n.val[id]); this.show(id, { instant: false }); } this.bag = [...n.bag]; this.left = n.left; this.running = n.running; this.helpers = n.helpers; this.hints = n.hints; if (n.fin >= 0) this.setFinale(n.fin); return this; }
  /* ---- the reset walked by a member of staff: pose at t seconds of data.reset.seconds, from the state it was in when it began */
  resetBegin() { this.R = { mech: Object.fromEntries(Object.entries(this.mech).map(([n, m]) => [n, m.k])), fin: this.fin, done: 0, props: {} }; for (const p of this.data.props) this.R.props[p.id] = this.props[p.id].state; this.running = false; return this.R; }
  resetSteps() { let t = 0; return this.data.reset.steps.map(s => { const r = { ...s, from: t, to: t + s.seconds }; t += s.seconds; return r; }); }
  resetPose(t) {
    if (!this.R) this.resetBegin(); const R = this.R; if (R.fin > 0) this.setFinale(Math.max(0, R.fin * (1 - Math.min(1, t / 6))));
    for (const s of this.resetSteps()) { const k = Math.min(1, Math.max(0, (t - s.from) / (s.seconds * 0.8))); for (const u of s.undoes) { if (this.mech[u]) { const a = R.mech[u] * (1 - ease(k)); if (this.mech[u].k !== a) this.setMech(u, a, -1); const id = this.mech[u].puzzle, q = this.P[id]; if (k >= 0.5 && q.state !== 'waiting' && q.state !== 'ready') { q.state = 'waiting'; q.value = blankOf(q.p, this.inp(id)); this.show(id, { instant: true }); } } else if (this.props[u] && k >= 0.6 && this.props[u].state !== (this.props[u].p.from ? 'hidden' : 'home')) this.setProp(u, this.props[u].p.from ? 'hidden' : 'home', true); } }
    if (this.room.reset) this.room.reset(Math.min(1, t / this.data.reset.seconds)); if (t >= this.data.reset.seconds) { this.R = null; this.blank(); return true; } return false;
  }
  /* ---- a game played by visitors, worked out before: done = { puzzleId: second }; pose the room as it is at second t */
  poseAt(done, t, o = {}) {
    for (const p of this.data.puzzles.slice().sort((a, b) => (done[a.id] ?? 1e9) - (done[b.id] ?? 1e9))) {
      const d = done[p.id] ?? 1e9, q = this.P[p.id], want = t < d ? 'no' : t < d + p.solve.seconds ? 'solving' : 'done';
      if (want === 'no') { if (q.state === 'done' || q.state === 'solving') { this.blank(true); return this.poseAt(done, t, o); } continue; }
      if (q.state === 'waiting' || q.state === 'ready') { q.value = answerOf(p, this.inp(p.id)); q.state = 'solving'; q.t = 0; this.spend(p); this.show(p.id); this.emit('solve', p.id, { visitors: true }); }
      if (q.state === 'solving') { q.t = t - d; this.live = !!o.live; for (const e of p.solve.effects) { const m = this.mech[e.mechanism]; this.setMech(e.mechanism, Math.min(1, Math.max(0, (q.t - m.at) / m.seconds)), 1); } this.live = false; if (want === 'done') { q.state = 'done'; for (const e of p.solve.effects) this.setMech(e.mechanism, 1, 1); for (const u of p.unlocks) if (this.props[u] && this.props[u].state === 'hidden') this.setProp(u, 'home', true); this.show(p.id, { instant: true }); this.emit('done', p.id, { visitors: true }); this.refresh(); } }
    }
    const last = Math.max(...this.data.puzzles.map(p => (done[p.id] ?? 1e9) + p.solve.seconds)), f = t - last; if (f > 0 && last < 1e8) { if (this.fin !== Math.min(f, this.data.finale.seconds)) { this.live = !!o.live; this.setFinale(Math.min(f, this.data.finale.seconds)); this.live = false; } } else if (this.fin > 0) this.setFinale(-1);
  }
}

/* ---------------------------------------------------------------- THE TRANSPORT */
export function crewClock(room, C, metres, dir) {       // two pairs, one piece through the hatch at a time (tools/escape-rooms-check.mjs has the same sum)
  const out = dir === 'out', P = out ? room.pieces : [...room.pieces].reverse(), free = [0, 0], log = [], prep = out ? C.prepareOutSeconds : C.prepareInSeconds; free.fill(prep); let hatch = 0;
  for (const p of P) { const g = free[0] <= free[1] ? 0 : 1, a = free[g], push = metres / C.pushSpeed, walk = metres / C.walkSpeed; let through, end, L;
    if (out) { through = Math.max(a + p.takeOutSeconds, hatch); end = through + C.hatchSeconds + push + C.parkSeconds; L = { work0: a, work1: a + p.takeOutSeconds, through, push0: through + C.hatchSeconds, push1: through + C.hatchSeconds + push, end, walk1: end + walk }; free[g] = end + walk; }
    else { through = Math.max(a + walk + C.parkSeconds + push, hatch); end = through + C.hatchSeconds + p.putInSeconds; const p0 = through - push; L = { walk0: a, walk1: a + walk, push0: p0, push1: through, through, work0: through + C.hatchSeconds, work1: end, end }; free[g] = end; }
    hatch = through + C.hatchSeconds; log.push({ piece: p, pair: g, ...L }); }
  return { seconds: Math.max(...log.map(l => l.end)) + (out ? C.finishOutSeconds : C.finishInSeconds), prep, log };
}
const plen = w => { let s = 0; for (let i = 1; i < w.length; i++) s += Math.hypot(w[i][0] - w[i - 1][0], w[i][1] - w[i - 1][1]); return s; };
export function along(w, d) { for (let i = 1; i < w.length; i++) { const l = Math.hypot(w[i][0] - w[i - 1][0], w[i][1] - w[i - 1][1]); if (d <= l || i === w.length - 1) { const k = l ? Math.min(1, Math.max(0, d / l)) : 0; return [w[i - 1][0] + (w[i][0] - w[i - 1][0]) * k, w[i - 1][1] + (w[i][1] - w[i - 1][1]) * k, i]; } d -= l; } return [...w[0], 1]; }

// where a piece's contents stand on its deck (1.0 m high side by side; flat things on edge along the back). deck frame: middle, top, long side x
export function packPiece(piece, contents) {     // contents: [{ node, w, h, d, kind, base }] → [{ node, pos, rot }]
  const L = piece.size[0], W = piece.size[2], out = [], flat = new Set(piece.flat || []), isFlat = c => flat.has(c.id) || c.pocket; let front = W / 2 - 0.02;
  // flat things on edge along the front
  for (const c of contents.filter(c => c.kind === 'item' && isFlat(c))) { const t = Math.min(0.16, c.d), tall = c.h > 2.05; front -= t + 0.02; out.push({ node: c.node, pos: tall ? [c.h / 2 - 0.05 + (c.y0 || 0), c.w / 2 + 0.02, front] : [0, -c.y0, front], rot: tall ? [0, 0, Math.PI / 2] : [0, 0, 0] }); }
  // the rest where there is room for it, biggest first, turned if need be; what finds none stands on the lowest thing that will take it
  const put = [], free = (x, z, w, d) => put.every(q => x - w / 2 > q.x + q.w / 2 - 0.015 || x + w / 2 < q.x - q.w / 2 + 0.015 || z - d / 2 > q.z + q.d / 2 - 0.015 || z + d / 2 < q.z - q.d / 2 + 0.015);
  for (const c of contents.filter(c => c.kind === 'item' && !isFlat(c)).sort((a, b) => b.w * b.d - a.w * a.d)) { let best = null; const back = -W / 2 + 0.01;
    for (const over of [0, 0.12]) { for (const r of [0, 1]) { const w = r ? c.d : c.w, d = r ? c.w : c.d; if (w > L + 0.02 || d > front - back + 0.02 + over) continue; for (let z = back + d / 2; z <= front - d / 2 + 0.02 + over && !best; z += 0.05) for (let x = -L / 2 + w / 2; x <= L / 2 - w / 2 + 0.02 + over && !best; x += 0.05) if (free(x, z, w, d)) best = { x, z, w, d, r, y: 0 }; if (best) break; } if (best) break; }
    if (!best) { const q = put.filter(q => q.y + q.h + c.h < 2.5).sort((a, b) => a.y + a.h - b.y - b.h)[0] || put[0] || { x: 0, z: 0, y: 0, h: 0 }; best = { x: q.x, z: q.z, w: 0.01, d: 0.01, r: 0, y: q.y + q.h }; q.h += c.h; }
    best.h = c.h; put.push(best); const o = c.wall ? c.d / 2 : 0; out.push({ node: c.node, pos: best.r ? [best.x - o, best.y - c.y0, best.z] : [best.x, best.y - c.y0, best.z - o], rot: [0, best.r ? Math.PI / 2 : 0, 0] }); }
  const sk = contents.filter(c => c.kind === 'skin'), step = Math.min(0.09, (W - 0.14) / Math.max(1, sk.length)); let skz = -W / 2 + 0.07; for (const c of sk) { if (c.dressing) { out.push({ node: c.node, hide: true, pos: [0, 0, 0], rot: [0, 0, 0] }); continue; } out.push({ node: c.node, pos: [0, 0, skz], rot: [0, 0, 0], lean: c.h > 2.3 ? 2.3 / c.h : 1 }); skz += step; }
  for (const c of contents.filter(c => c.kind === 'soft')) out.push({ node: c.node, roll: true, hide: c.id !== 'crates', pos: [0, 0, 0], rot: [0, 0, 0] });
  return out;
}

export class Transport {
  // o: { THREE, kit, room, shell, crew, route: [[x, z] …] in the room's own frame from the hatch to the bay's aisle, metres, bay: [[x, z] …9 cells, room frame], wagon(piece) → Group }
  constructor(o) {
    Object.assign(this, o); const { THREE, room } = o; this.data = room.game.data; this.m = o.metres ?? plen(o.route); this.clock = { out: crewClock(this.data, o.crew, this.m, 'out'), in: crewClock(this.data, o.crew, this.m, 'in') }; this.deckAt = [3, 6.36]; const B = new Set(this.clock.out.log.filter(l => l.pair === 1).map(l => l.piece.id));     // pair A loads in the hatch's mouth, pair B a step back in the room: two wagons are often being filled at once this.k = { state: 'in' };
    this.pieces = {}; const box = new THREE.Box3(), v = new THREE.Vector3();
    for (const p of this.data.pieces) { const g = room.pieces[p.id], list = [];
      for (const c of g.children) { const it = c.userData.item, sk = c.userData.skin, so = c.userData.soft; const home = { p: c.position.clone(), q: c.quaternion.clone(), s: c.scale.clone() }, ry = c.userData.packed;
        if (it) { const st = this.shell.stations.find(s => s.id === it.station), [w, h, d] = it.size, y0 = st.type === 'ceiling' ? -h : st.type === 'floorhatch' ? -h : it.base || 0; list.push({ id: it.id, node: c, home, kind: 'item', w, h, d, y0, wall: !!st.wall, ceiling: st.type === 'ceiling', pocket: st.type === 'hatch face', packed: ry }); }
        else if (sk) list.push({ id: c.name, node: c, home, kind: 'skin', w: sk.w, h: sk.h, d: 0.05, y0: 0, dressing: sk.dressing }); else if (so) list.push({ id: so, node: c, home, kind: 'soft', w: 2, h: 0.1, d: 1, y0: 0 }); }
      const pk = packPiece(p, list); for (const c of list) c.pk = c.packed ? { pos: c.packed.pos, rot: c.packed.rot || [0, 0, 0] } : pk.find(q => q.node === c.node); const wagon = o.wagon ? o.wagon(p) : null; if (wagon) { wagon.visible = false; g.add(wagon); } this.pieces[p.id] = { p, g, list, wagon, deck: p.deck || 0.2, deckAt: B.has(p.id) ? [3, 4.78] : [3, 6.36] }; }
    this._q = new THREE.Quaternion(); this._e = new THREE.Euler(); this._v = v; this.home();
  }
  seconds(dir) { return this.clock[dir].seconds; }
  home() { if (this.room.kit) this.room.kit.lampsK(1); for (const k in this.pieces) this.posePiece(k, 0, 0); this.k = { state: 'in' }; if (this.room.kit) this.room.kit.loose.visible = true; }
  // u: 0 on its stations … 1 packed on the wagon at the hatch; s: 0 there … 1 through the hatch … 2 along … 3 parked
  posePiece(id, u, s) {
    const P = this.pieces[id], n = P.list.length, at = [P.deckAt[0], 0, P.deckAt[1]]; if (P.u === u && P.s === s) return; P.u = u; P.s = s; P.g.position.set(0, 0, 0); P.g.rotation.y = 0;
    if (P.wagon) { P.wagon.visible = u > 0.001; P.wagon.position.set(at[0], 0, at[2]); }
    P.list.forEach((c, i) => { const w = 1 / Math.max(1, n), a = 0.06 + 0.9 * (P.p.kind === 'pallet' ? 0.3 * i / n : i * w), k = Math.min(1, Math.max(0, (u - a) / (0.9 * (P.p.kind === 'pallet' ? 0.7 : w)))), e = ease(k), N = c.node; c.k = k;
      if (c.kind === 'soft') { if (c.id === 'crates') { N.visible = u > 0.02; N.position.set(at[0], P.deck, at[2]); return; } N.visible = k < 1; if (c.id === 'floor') { N.scale.set(1, 1, Math.max(0.02, 1 - e)); N.position.set(0, 0.0 + 0.0 * e, e * 6.3); } else if (c.id === 'ceiling') { N.scale.set(1, 1, Math.max(0.02, 1 - e)); N.position.set(0, -1.9 * e, e * 6.3); } else { N.position.set((at[0] - 3) * e, 0, (at[2] - 0.4) * e); N.scale.set(1, 1, 1); } return; }
      const pk = c.pk || { pos: [0, 0, 0], rot: [0, 0, 0] }, tx = at[0] + pk.pos[0], ty = P.deck + pk.pos[1], tz = at[2] + pk.pos[2]; N.visible = !(pk.hide && k > 0.02); if (k <= 0) { N.position.copy(c.home.p); N.quaternion.copy(c.home.q); N.scale.copy(c.home.s); return; }
      const lift = Math.sin(Math.PI * Math.min(1, k * 1.0)) * (c.ceiling ? 0 : 0.16); let px = c.home.p.x, py = c.home.p.y, pz = c.home.p.z; const cx = 3, cz = 4.4;     // off its station to the middle of the room, then to the deck
      const q1 = Math.min(1, e * 2), q2 = Math.max(0, e * 2 - 1); const mx = px + (cx - px) * 0.75, mz = pz + (cz - pz) * 0.75; const x = q2 ? mx + (tx - mx) * q2 : px + (mx - px) * q1, z = q2 ? mz + (tz - mz) * q2 : pz + (mz - pz) * q1; N.position.set(x, py + (ty - py) * e + lift, z);
      this._q.setFromEuler(this._e.set(pk.rot[0], pk.rot[1], pk.rot[2])); N.quaternion.copy(c.home.q).slerp(this._q, e); const l = pk.lean ? 1 + (pk.lean - 1) * e : 1; N.scale.set(1, l, 1); });
    if (s > 0) { const cell = this.bay ? this.bay[P.p.storeCell - 1] : null, R = this.route, L = this._L ??= plen(R); let x, z, ry = 0; const h0 = R[0];
      if (s <= 1) { x = at[0] + (h0[0] - at[0]) * s; z = at[2] + (h0[1] - at[2]) * s; } else if (s <= 2 || !cell) { const q = along(R, (Math.min(s, 2) - 1) * L); x = q[0]; z = q[1]; } else { const e = R[R.length - 1], k = ease(s - 2), kx = Math.min(1, k * 2), kz = Math.max(0, k * 2 - 1); x = e[0] + (cell[0] - e[0]) * kx; z = e[1] + (cell[1] - e[1]) * kz; ry = kx * Math.PI / 2; }
      P.g.rotation.y = ry; const c = Math.cos(ry), sn = Math.sin(ry); P.g.position.set(x - (at[0] * c + at[2] * sn), s <= 1 ? 0 : 0, z - (-at[0] * sn + at[2] * c)); }
    P.at = this.deckWorld(P);
  }
  deckWorld(P) { const g = P.g, c = Math.cos(g.rotation.y), s = Math.sin(g.rotation.y), [x, z] = P.deckAt; return [g.position.x + x * c + z * s, g.position.z - x * s + z * c]; }
  pose(dir, t) {                       // t: seconds of the crew's clock
    const C = this.clock[dir], cl = (a, b) => b > a ? Math.min(1, Math.max(0, (t - a) / (b - a))) : t >= b ? 1 : 0; this.k = { state: dir === 'out' ? (t >= C.seconds ? 'gone' : 'taking') : (t >= C.seconds ? 'in' : 'putting'), dir, t };
    const loose = this.room.kit && this.room.kit.loose; if (loose) loose.visible = dir === 'out' ? t < C.prep * 0.5 : t > C.seconds - this.crew.finishInSeconds * 0.5;
    for (const L of C.log) { const id = L.piece.id; if (dir === 'out') { const u = cl(L.work0, L.work1), s = cl(L.through, L.push0) + cl(L.push0, L.push1) + cl(L.push1, L.end); this.posePiece(id, u, s); } else { const u = 1 - cl(L.work0, L.work1), s = 3 - cl(L.walk1, L.push0) - cl(L.push0, L.push1) - cl(L.through, L.work0); this.posePiece(id, u, s); } }
    { let k = 0, n = 0; for (const q in this.pieces) { n++; k += 1 - Math.min(1, this.pieces[q].s); } if (this.room.kit) this.room.kit.lampsK(k / n); }     // the set's lamps go with it
    const h = dir === 'out' ? this.room.takeOut : this.room.putIn; if (h) h(Math.min(1, t / C.seconds)); this.hatch = dir === 'out' ? Math.min(cl(C.prep - 20, C.prep - 5), 1 - cl(C.seconds - 30, C.seconds - 10)) : Math.min(cl(10, 25), 1 - cl(C.seconds - this.crew.finishInSeconds, C.seconds - this.crew.finishInSeconds + 15)); return t >= C.seconds;
  }
  crewAt(dir, t) {                    // the four crew: [x, z, facing x, facing z, pose] in the room's frame
    const C = this.clock[dir], out = []; for (let g = 0; g < 2; g++) { const Ls = C.log.filter(l => l.pair === g); let r = null;
      for (const L of Ls) { const P = this.pieces[L.piece.id]; if (dir === 'out') { if (t >= L.work0 && t < L.work1) { r = this.byItem(P, (t - L.work0) / (L.work1 - L.work0)); break; } if (t >= L.work1 && t < L.end) { r = this.byWagon(P, t < L.through ? 'stand' : 'push'); break; } if (t >= L.end && t < L.walk1) { r = this.onRoute(1 - (t - L.end) / (L.walk1 - L.end)); break; } } else { if (t >= L.walk0 && t < L.walk1) { r = this.onRoute((t - L.walk0) / (L.walk1 - L.walk0)); break; } if (t >= L.walk1 && t < L.work0) { r = this.byWagon(P, 'push', true); break; } if (t >= L.work0 && t < L.work1) { r = this.byItem(P, 1 - (t - L.work0) / (L.work1 - L.work0)); break; } } }
      if (!r) { const k = (t * 0.05 + g * 0.5) % 1, z = 2.2 + 2.6 * Math.abs(k * 2 - 1); r = [[2.4 + g * 1.2, z, 3, 3.5, 'work'], [3.4 + g * 0.8, 5.0 - z * 0.3, 3, 6, 'work']]; } out.push(...r); }
    return out;
  }
  byItem(P, u) { const c = P.list.find(x => x.k > 0 && x.k < 1) || P.list.find(x => x.k <= 0) || P.list[P.list.length - 1]; if (!c) return [[2.4, 4.6, 3, 6, 'work'], [3.6, 4.6, 3, 6, 'work']]; if (c.kind === 'soft') { const z = Math.min(6, Math.max(0.6, 0.6 + 5.4 * c.k)); return [[1.6, z, 1.6, z + 1, 'crouch'], [4.4, z, 4.4, z + 1, 'crouch']]; } const n = c.node.position, w = Math.min(0.75, c.w / 2 + 0.25), a = c.node.rotation.y, dx = Math.cos(a) * w, dz = -Math.sin(a) * w, cl = (v, a, b) => Math.min(b, Math.max(a, v)), o = c.wall || c.kind === 'skin' ? 0.3 : 0, ox = Math.sin(a) * o, oz = Math.cos(a) * o; return [[cl(n.x + dx + ox, 0.35, 5.65), cl(n.z + dz + oz, 0.35, 6.9), n.x, n.z, 'carry'], [cl(n.x - dx + ox, 0.35, 5.65), cl(n.z - dz + oz, 0.35, 6.9), n.x, n.z, 'carry']]; }
  byWagon(P, pose, back) { const [x, z] = P.at || P.deckAt, r = P.g.rotation.y, o = 1.42; const c = Math.cos(r) * o, s = -Math.sin(r) * o; if (P.s > 1 && P.s < 2) { return [[x + 0.0 + c, z + s - 0.3, x, z, pose], [x + c, z + s + 0.3, x, z, pose]]; } return [[x - 0.55, z - 0.95, x - 0.55, z, pose], [x + 0.55, z - 0.95, x + 0.55, z, pose]]; }
  onRoute(k) { const R = this.route, L = plen(R), a = along(R, k * L), b = along(R, Math.min(L, k * L + 0.5)), e = along(R, Math.max(0, k * L - 0.9)); const f = [b[0] - a[0] || 0.01, b[1] - a[1]]; return [[a[0], a[1], a[0] + f[0], a[1] + f[1], 'walk'], [e[0], e[1] , a[0] + f[0], a[1] + f[1], 'walk']]; }
}
