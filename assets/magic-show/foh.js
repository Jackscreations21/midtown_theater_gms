/* THE CARD TABLES LOOKED AFTER  (assets/magic-show/foh.js; docs/magic-show-company.md). Before the doors two of the front-of-house people fetch a box each from the cupboard and go from table to table,
   filling the bowls and stacks by hand; while the house comes in somebody goes round again when a table runs low; in the interval there is a quick look round. Who goes where is the night's.
   No three.js here: it says where each of them is, what their hands do, where the boxes are and how full each table is, and company.js draws it. It is a simulation in steps of 1/20 s: people have to walk
   round whoever is in the way, so where they are depends on who was there. `to(E)`: the pre-show's seconds, 0 as the doors open, less than 0 before. Going back plays it again from the start.
   Its own frame is the hall's: world x and z (the contract's is x - 77, y - 2.557). */
import { FOYER } from './foyer.js'; import { MAP } from './foyer-map.js'; import { mulberry } from './night.js';
export const START = -900, ROUND = -600, LOW = 0.50, FLOOR = 0.875, NEAR = 0.46, CLOSE = 0.34, CARD = 1 / 260; const DT = 0.05, PI = Math.PI, V = 1.25;
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, sm = u => (u = cl(u), u * u * (3 - 2 * u)), ang = a => { a = (a + PI) % (2 * PI); return (a < 0 ? a + 2 * PI : a) - PI; }, hy = Math.hypot;

/* ---- WHERE THERE IS ROOM: the foyer's floor in squares, measured in the hall (tools/magic-show/foyer-map.mjs), less the tables and the cupboard */
const N = MAP.nx * MAP.nz, bits = (() => { const s = atob(MAP.bits), o = new Uint8Array(N); for (let i = 0; i < N; i++) o[i] = s.charCodeAt(i >> 3) >> (i & 7) & 1; return o; })();
/* nobody goes out through the street's doors, or through a gate: its lane from the glass to past the arch is the guests' */
export const gate = (x, z, w = 1.05) => { const dx = x - FOYER.wall.c[0], dz = FOYER.wall.c[1] - z, R = hy(dx, dz), a = Math.atan2(dx, dz); return R > 56.95 && Math.abs(a) < 0.85 || R > 53.75 && [-9, 0, 9].some(d => Math.abs(a - d * PI / 180) * R < w); };
export const free = (x, z, pad = 0.24) => { const i = Math.round((x - MAP.x0) / MAP.d), j = Math.round((z - MAP.z0) / MAP.d); return i >= 0 && j >= 0 && i < MAP.nx && j < MAP.nz && bits[j * MAP.nx + i] === 1 && !gate(x, z) && !FOYER.on(x, z, pad); };
const seen = (a, b, pad) => { const n = Math.ceil(hy(a[0] - b[0], a[1] - b[1]) / 0.12); for (let i = 1; i < n; i++) if (!free(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, pad)) return false; return true; };
const segD = (p, a, b) => { const x = b[0] - a[0], z = b[1] - a[1], t = cl(((p[0] - a[0]) * x + (p[1] - a[1]) * z) / (x * x + z * z || 1)); return hy(a[0] + x * t - p[0], a[1] + z * t - p[1]); };
/* A* over the squares, its corners cut where the floor between is clear. Whoever is in `crowd` is walked round */
export function route(a, b, crowd = []) {
  const D = MAP.d, nx = MAP.nx, cell = p => [cl(Math.round((p[0] - MAP.x0) / D), 0, nx - 1), cl(Math.round((p[1] - MAP.z0) / D), 0, MAP.nz - 1)], at = k => [MAP.x0 + k % nx * D, MAP.z0 + (k / nx | 0) * D], shut = new Set();
  for (const q of crowd) { const [i, j] = cell(q), r = Math.ceil(0.44 / D); for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) if (hy(u, v) * D < 0.44) shut.add((j + v) * nx + i + u); }
  const near = p => { const [i, j] = cell(p); for (let r = 0; r < 8; r++) for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) if (Math.max(Math.abs(u), Math.abs(v)) === r) { const k = (j + v) * nx + i + u, c = at(k); if (free(c[0], c[1]) && !shut.has(k)) return k; } return -1; }, S = near(a), G = near(b); if (S < 0 || G < 0) return null;
  const g = new Map([[S, 0]]), from = new Map(), done = new Set(), gx = G % nx, gz = G / nx | 0, h = k => hy(k % nx - gx, (k / nx | 0) - gz), heap = [[h(S), S]];
  const up = q => { heap.push(q); let i = heap.length - 1; while (i) { const p = i - 1 >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let m = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < heap.length && heap[c][0] < heap[m][0]) m = c; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return r; };
  const open = k => { const c = at(k); return !shut.has(k) && free(c[0], c[1]); };
  while (heap.length) { const k = pop()[1]; if (done.has(k)) continue; done.add(k); if (k === G) break; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { if (!u && !v) continue; const q = k + v * nx + u; if (done.has(q) || !open(q) || (u && v && (!open(k + u) || !open(k + v * nx)))) continue; const w = g.get(k) + hy(u, v); if (w < (g.get(q) ?? 1e9)) { g.set(q, w); from.set(q, k); up([w + h(q), q]); } } }
  if (G !== S && !from.has(G)) return null; const L = [b]; for (let k = G; k !== undefined; k = from.get(k)) L.unshift(at(k)); L.unshift(a); const O = [a]; let i = 0;
  while (i < L.length - 1) { let j = Math.min(L.length - 1, i + 60); while (j > i + 1 && !(seen(L[i], L[j]) && !crowd.some(q => segD(q, L[i], L[j]) < 0.42))) j--; O.push(L[j]); i = j; } return O;
}

/* ---- THE TABLES: what is on each, and where it is worked from: the front, where the guests take theirs. put: a place on a table, or by the cupboard, in the hall's metres */
const put = (p, x, z) => { const c = Math.cos(p.yaw), s = Math.sin(p.yaw); return [p.at[0] + x * c + z * s, p.at[2] - x * s + z * c]; }, mean = (l, k) => l.reduce((a, s) => a + s[k], 0) / l.length;
export const WORK = FOYER.tables.map(T => {
  const spots = [...T.bowls.map(b => ({ x: b[0], z: b[1] + 0.06, y: 0.90, n: 3 })), ...(T.stacks.length ? [{ x: mean(T.stacks, 0), z: mean(T.stacks, 1) + 0.03, y: 0.88, n: 2, stacks: 1 }] : [])].sort((a, b) => a.x - b.x), P = [];
  for (const s of spots) { const l = P[P.length - 1]; if (l && s.x - l.x0 < 0.45) { l.do.push(s); l.x = (l.x0 + s.x) / 2; } else P.push({ x0: s.x, x: s.x, do: [s] }); }
  return { T, stops: P.map(p => ({ at: put(T, p.x, 0.70), do: p.do.map(s => ({ p: put(T, s.x, s.z), y: FLOOR + s.y, n: s.n, stacks: s.stacks || 0 })) })), out: Math.atan2(-T.stand.dir[0], -T.stand.dir[1]) };
});
const S0 = FOYER.store, SF = Math.atan2(S0.stand.dir[0], S0.stand.dir[1]), KNOB = [put(S0, 0.05, 0.30), put(S0, -0.05, 0.30)], SWING = [put(S0, 0.75, 0.62), put(S0, -0.75, 0.62)];
export const SLOT = k => { const p = put(S0, 0.395, -0.05); return { x: p[0], y: FLOOR + 1.442 + 0.180 * k, z: p[1], r: S0.yaw }; };   // (the empty place on the top shelf: two boxes, one on the other)
/* where the two ushers stand when there is nothing to do: at the far end of a table from where it is looked after */
export const POST = Object.fromEntries([['h1', 'foyer table ring hr', -1], ['h2', 'foyer table ring hl', 1]].map(([n, t, s]) => { const T = FOYER.tables.find(q => q.id === t), p = put(T, s * (T.size[0] / 2 + 0.45), 0.10); return [n, { x: p[0], z: p[1], dir: T.stand.dir }]; }));
const stacksOf = W => W.stops.find(p => p.do.some(d => d.stacks)) || W.stops[0], IX = Object.fromEntries(FOYER.tables.map((T, i) => [T.id, i])), id = s => IX['foyer table' + s];

/* WHERE NOBODY SHOULD BE LEFT STANDING: the strip along the front of every table and a lane in to it from the way round, and round the cupboard. For the engine's waiting places: keep(x, z) → true where one has to go */
export const keep = (x, z) => { if (hy(x - S0.stand.x, z - S0.stand.z) < 0.9 || hy(x - S0.stand.x + S0.stand.dir[0] * 1.9, z - S0.stand.z + S0.stand.dir[1] * 1.9) < 0.6) return true; if (Object.values(POST).some(p => hy(x - p.x, z - p.z) < 0.6)) return true; return FOYER.tables.some(T => { const c = Math.cos(T.yaw), s = Math.sin(T.yaw), dx = x - T.at[0], dz = z - T.at[2], u = dx * c - dz * s, w = dx * s + dz * c, half = T.size[0] / 2; return (Math.abs(u) < half + 0.95 && w > -0.5 && w < 1.30) || (Math.abs(u) < 0.62 && w > 0 && w < 3.7); }); };

/* ---- WHO GOES WHERE tonight: the six in two runs of three; Nell's always ends at the first table, where she stays */
export function plan(night) {
  const r = mulberry(((night && night.seed) || 1) * 911 + 5), east = r() < 0.5, mate = r() < 0.5 ? 'h1' : 'h2', E = [id(' corner hl'), id(' ring hl')], W = [id(' corner hr'), id(' ring hr')], nell = east ? E : W, other = east ? [...W, id(' centre hr')] : [id(' centre hr'), ...E.reverse()];
  if (r() < 0.5) nell.reverse(); if (r() < 0.5) other.reverse(); return { nell: [...nell, id('')], mate, other, top: mate === 'h1' ? 'h2' : 'h1', start: FOYER.tables.map(() => +(0.18 + 0.34 * r()).toFixed(2)) };
}

export class FrontOfHouse {
  /* crowd() → [[x, z], …] whoever else is in the foyer now; leave: when Nell goes to the stage */
  constructor({ night, interval = 1e9, leave = 1e9, crowd = null }) { Object.assign(this, { plan: plan(night), leave, intervalAt: interval, crowd, takes: [] }); this.reset(); }
  reset() {
    const m = this.mark; if (m && this.want > 1800 && m.n === this.takes.length) { const c = structuredClone(m); Object.assign(this, { E: c.E, levels: c.levels, used: c.used, doors: 0, lock: null, rounds: c.rounds, ready: true, looked: false, now: [], box: c.box, staff: c.staff }); return this; }   // (the pre-show as it was, not gone through again)
    const P = this.plan; Object.assign(this, { E: START, levels: P.start.slice(), used: 0, doors: 0, lock: null, rounds: [], ready: false, looked: false, now: [] }); this.box = [0, 1].map(k => ({ by: null, k: 1, from: null, level: 1, slot: k, at: SLOT(k) }));
    const who = (n, s) => ({ id: n, x: s.x, z: s.z, f: Math.atan2(s.dir[0], s.dir[1]), v: 0, d: 0, Q: [], t: 0, acts: [[START - 1, 'idle', null, 1, 0.45]], arm: { L: 0, R: 0 }, want: { L: null, R: null }, to: { L: null, R: null }, hold: 0, box: null, post: s });
    this.staff = { nell: who('nell', FOYER.tables[0].stand), h1: who('h1', POST.h1), h2: who('h2', POST.h2) }; this.round('nell', P.nell, ROUND); this.round(P.mate, P.other, ROUND + 6); return this;
  }
  /* a guest takes a card from table i (its number or its id) at the pre-show's second E */
  take(i, E = this.E, n = 1) { if (typeof i === 'string') i = IX[i]; if (i === undefined || !this.levels[i] && this.levels[i] !== 0) return; let k = this.takes.length; while (k && this.takes[k - 1][0] > E) k--; this.takes.splice(k, 0, [E, i, n]); if (k < this.used) this.used++; }
  act(a, m, k = 0.5) { a.acts.push([this.E, m, null, 1, k]); if (a.acts.length > 14) a.acts.shift(); }

  // ---- what they are given to do, one thing after another
  home(a) { return { k: 'go', to: [a.post.x, a.post.z], f: Math.atan2(a.post.dir[0], a.post.dir[1]) }; }
  round(n, tables, T) {
    const a = this.staff[n], store = { to: [S0.stand.x, S0.stand.z], f: SF }; a.Q.push({ k: 'until', T }, { k: 'queue' }, { k: 'go', ...store }, { k: 'open' }, { k: 'fetch' }, { k: 'shut' }, { k: 'leave' });
    for (const i of tables) { const W = WORK[i], s = W.T.stand, kept = Object.values(this.staff).some(o => o !== a && hy(o.post.x - s.x, o.post.z - s.z) < 0.7); a.Q.push({ k: 'go', to: kept ? W.stops[0].at : [s.x, s.z], f: W.out, guest: kept }, { k: 'look', secs: 2.4 });   // (where somebody already stands, from the front)
      for (const p of W.stops) a.Q.push({ k: 'go', to: p.at, f: W.out, guest: 1, v: 0.8 }, { k: 'fill', i, p }); const p = stacksOf(W); a.Q.push({ k: 'go', to: p.at, f: W.out, guest: 1, v: 0.8 }, { k: 'square', p }); }
    a.Q.push({ k: 'queue' }, { k: 'go', ...store }, { k: 'open' }, { k: 'return' }, { k: 'shut' }, { k: 'leave' }, this.home(a), { k: 'end' });
  }
  lookRound(n, tables) { const a = this.staff[n]; for (const i of tables) { const W = WORK[i], p = stacksOf(W); a.Q.push({ k: 'go', to: p.at, f: W.out, guest: 1 }, { k: 'look', secs: 1.8 }, { k: 'square', p }); } a.Q.push(this.home(a), { k: 'end' }); }

  // ---- walking. Everybody else there is: the engine's guests, and each other
  people(a) { return [...this.now, ...Object.values(this.staff).filter(q => q !== a && !(q.id === 'nell' && this.E > this.leave)).map(q => [q.x, q.z])]; }
  walk(a, q) {
    if (q.P && this.now.length) { q.look = (q.look || 0) + DT; if (q.look > 3) { q.look = 0; if (q.was && hy(a.x - q.was[0], a.z - q.was[1]) < 0.5 && hy(a.x - q.to[0], a.z - q.to[1]) > 0.8) q.stuck = Math.max(q.stuck, 1.6); q.was = [a.x, a.z]; q.P = null; } }   // (in a crowd they look again where there is a way every three seconds)
    if (!q.P) { const k = q.stuck || 0; q.P = route([a.x, a.z], q.to, this.now.length || q.again ? this.people(a).filter(p => hy(p[0] - q.to[0], p[1] - q.to[1]) > 0.6) : []) || [[a.x, a.z], q.to]; q.i = 1; q.stuck = k; }
    const L = q.P, end = hy(a.x - q.to[0], a.z - q.to[1]), turn = (f, w) => { const e = ang(f - a.f); a.f = ang(a.f + cl(e, -DT * w, DT * w)); return Math.abs(e); };
    if (end < 0.03) { a.x = q.to[0]; a.z = q.to[1]; a.v = 0; return turn(q.f, 3.2) < 0.03; }
    while (q.i < L.length - 1 && (hy(a.x - L[q.i][0], a.z - L[q.i][1]) < 0.2 || seen([a.x, a.z], L[q.i + 1]))) q.i++; const g = L[q.i], want = Math.min(q.v || V, 0.2 + end * 1.6), others = this.people(a), dir = Math.atan2(g[0] - a.x, g[1] - a.z), step = Math.min(end, Math.max(0.1, a.v) * DT); let best = null; const room = q.stuck > 0.5 ? CLOSE : NEAR;   // (in a press they turn a shoulder and go through sideways)
    const taken = q.guest && end < 1.2 && others.some(p => hy(p[0] - q.to[0], p[1] - q.to[1]) < 0.6);   // (a guest is at the table just there: let them take their card)
    if (!taken) for (const o of [0, 0.35, 0.7, 1.05, -0.35, -0.7, -1.05, 1.45, -1.45, 1.9, -1.9]) { const h = dir + o * (q.side || 1), c = [a.x + Math.sin(h) * step, a.z + Math.cos(h) * step], far = [a.x + Math.sin(h) * 0.5, a.z + Math.cos(h) * 0.5]; if (o && !free(far[0], far[1], 0.2)) continue; if (!free(c[0], c[1], 0.18) && free(a.x, a.z, 0.18)) continue;
      if (others.every(p => { const d = hy(p[0] - a.x, p[1] - a.z), e = hy(p[0] - c[0], p[1] - c[1]), f = hy(p[0] - far[0], p[1] - far[1]); return !(e < room && e < d) && !(end > 0.6 && q.stuck < 0.5 && f < room + 0.06 && f < d); })) { best = [h, Math.abs(o)]; if (o < 0 && best[1] > 0.5) q.side = -(q.side || 1); break; } }   // (whichever side they have begun to pass on, they go on with)
    if (best && end > 0.5 && a.t > 1.5 && a.v < 0.3) { q.stuck += DT * 1.5; if (q.stuck > 2.5) best = null; }
    if (!best) { if (!(q.stuck > 2.5)) a.v = Math.max(0, a.v - DT * 4); if (!taken) q.stuck += DT; if (q.stuck > 2 && q.step) { a.Q.shift(); a.t = 0; return false; } if (q.stuck > 2) { q.P = null; q.stuck = 0.6; q.again = (q.again || 0) + 1; q.side = -(q.side || 1); if (q.again % 2 === 0 && !q.step) this.aside(a, g); } return false; }
    q.stuck = Math.max(0, q.stuck - DT); const e = turn(best[0], 4.5); a.v += cl(want * (best[1] > 0.8 ? 0.6 : 1) * (e > 1.2 ? 0.1 : 1) - a.v, -DT * 3, DT * 1.8); if (e > 1.2) return false;
    const s = Math.min(end, a.v * DT); a.x += Math.sin(best[0]) * s; a.z += Math.cos(best[0]) * s; a.d += s; return false;
  }

  /* nose to nose where only one can pass: step out of the way of whoever is there, and let them by */
  aside(a, g) { const o = this.people(a).sort((p, q) => hy(p[0] - a.x, p[1] - a.z) - hy(q[0] - a.x, q[1] - a.z))[0]; if (!o) return; const w = Object.values(this.staff).find(q => q !== a && q.x === o[0] && q.z === o[1]); if (w && a.id < w.id) return; const d = Math.atan2(a.x - o[0], a.z - o[1]), on = [a.x + Math.sin(d) * 3.5, a.z + Math.cos(d) * 3.5]; let best = null; while (a.Q[0].step || a.Q[0].plain) a.Q.shift(); for (let k = 0; k < 24; k++) for (const R of [0.6, 0.9, 1.3, 1.8, 2.5, 3.2]) { const t = k * PI / 12, c = [a.x + R * Math.sin(t), a.z + R * Math.cos(t)]; if (!free(c[0], c[1]) || !seen([a.x, a.z], c) || segD(c, o, on) < 0.8 || this.people(a).some(p => hy(p[0] - c[0], p[1] - c[1]) < 0.7)) continue; if (!best || R < best[0]) best = [R, c]; } void g; if (best) { a.Q.unshift({ k: 'go', to: best[1], f: a.f, step: 1 }, { k: 'look', secs: 2.5, plain: 1 }); a.t = 0; } }

  /* for the engine, whose guests walk set ways: where somebody at (x, z) is drawn so that they go round these three and not through them. Nothing changes further off than 0.8 m */
  around(x, z) { for (const a of Object.values(this.staff)) { const w = a.id === 'nell' && this.E > this.leave ? this.nellAt && this.nellAt(this.E) : [a.x, a.z]; if (!w) continue; const dx = x - w[0], dz = z - w[1], d = hy(dx, dz); if (d >= 0.8) continue; const k = 0.38 + d * (0.8 - 0.38) / 0.8, u = d < 1e-4 ? [Math.cos(a.f), -Math.sin(a.f)] : [dx / d, dz / d]; x = w[0] + u[0] * k; z = w[1] + u[1] * k; } return [x, z]; }

  // ---- the box, and hands
  carried(a) { const s = Math.sin(a.f), c = Math.cos(a.f), h = sm(a.hold), F = 0.36 - 0.23 * h, l = 0.29 * h; return { x: a.x + s * F + c * l, y: FLOOR + 0.93 - 0.02 * h, z: a.z + c * F - s * l, r: a.f + PI + h * PI / 2 }; }   // (before them in both hands; on the left hip, one hand free)
  grips(p) { const c = Math.cos(p.r), s = Math.sin(p.r); return [-0.19, 0.19].map(x => [p.x + x * c, p.y + 0.10, p.z - x * s]); }
  touch(a, p) { const h = a.arm.R > 0.95 ? a.to.R : null; return !!h && hy(h[0] - p[0], h[1] - p[1], h[2] - p[2]) < 0.30; }
  left(q) { let n = 0, past = 0; for (const p of WORK[q.i].stops) { const k = p.do.reduce((s, d) => s + d.n, 0); if (p === q.p) { n = k - q.at; past = 1; } else if (past) n += k; } return Math.max(1, n); }

  step() {
    this.E = Math.round((this.E + DT) * 100) / 100; while (this.used < this.takes.length && this.takes[this.used][0] <= this.E) { const [, i, n] = this.takes[this.used++]; this.levels[i] = Math.max(0, this.levels[i] - n * CARD); }
    const S = this.staff, idle = Object.values(S).every(a => !a.Q.length); if (idle) this.ready = true;
    if (this.ready && this.E > 0 && this.E < 1500 && !S[this.plan.top].Q.length && this.levels.some(v => v < LOW)) { const L = this.levels.map((v, i) => i).filter(i => this.levels[i] < LOW + 0.28).sort((x, y) => FOYER.tables[x].phi - FOYER.tables[y].phi).slice(0, 4); this.rounds.push([this.E, L]); this.round(this.plan.top, L, this.E); }
    if (!this.looked && this.E > this.intervalAt + 60) { this.looked = true; for (const [n, L] of [['h1', [id(' corner hr'), id(' ring hr'), id(' centre hr')]], ['h2', [id(' corner hl'), id(' ring hl'), id('')]]]) if (!S[n].Q.length) this.lookRound(n, L); }
    for (const a of Object.values(S)) if (!(a.id === 'nell' && this.E > this.leave)) this.one(a);
    if (this.doors < 0.01) for (const B of this.box) if (B.by === null) B.level = 1;   // (filled again from the shelves, behind the doors)
  }
  one(a) {
    const q = a.Q[0], next = () => { a.Q.shift(); a.t = 0; }, b = a.box === null ? null : this.box[a.box], first = a.t === 0, u = a.t += DT; let going = false, R = null, Lh = null, laying = false; const to = (v, k) => { a.hold = v > a.hold ? Math.min(v, a.hold + DT / k) : Math.max(v, a.hold - DT / k); };
    if (q) switch (q.k) {
      case 'until': if (this.E >= q.T) next(); break;
      case 'queue': if (this.lock === null || this.lock === a.id) { this.lock = a.id; next(); } else { going = true; q.w = q.w || { to: [S0.stand.x - S0.stand.dir[0] * 1.9, S0.stand.z - S0.stand.dir[1] * 1.9], f: SF }; if (hy(a.x - S0.stand.x, a.z - S0.stand.z) > 1.5) this.walk(a, q.w); to(0, 0.8); } break;
      case 'leave': this.lock = null; next(); break;
      case 'go': going = true; if (first) this.act(a, b ? 'fa-foh-carry' : 'idle'); to(0, 0.8); if (this.walk(a, q)) next(); break;
      case 'open': case 'shut': { const o = q.k === 'open', done = first && (o ? this.doors > 0.99 : this.doors < 0.01); if (done) { next(); break; } const k = sm((u - 0.7) / 1.3), v = o ? k : 1 - k, h = s => KNOB[s].map((c, i) => c + (SWING[s][i] - c) * v); if (b) to(1, 0.6); if (u < 2.1) { const p = s => { const c = h(s); return [c[0], FLOOR + 0.98, c[1]]; }; R = p(1); if (!b) Lh = p(0); } if (u > 0.7) this.doors = u > 2 ? (o ? 1 : 0) : v; if (u > 2.6) next(); break; }
      case 'fetch': { if (first) { const l = this.box.filter(x => x.by === null).sort((x, y) => y.slot - x.slot)[0]; if (!l) { next(); break; } q.b = this.box.indexOf(l); this.act(a, 'fa-foh-reach'); } const B = this.box[q.b]; if (a.box === null) { const g = this.grips(B.at); const d = (p, s) => hy(p[0] - a.x - s * 0.2 * Math.cos(a.f), p[2] - a.z + s * 0.2 * Math.sin(a.f)); const w = d(g[0], 1) < d(g[1], 1); Lh = w ? g[0] : g[1]; R = w ? g[1] : g[0]; if (u > 0.95) { a.box = q.b; Object.assign(B, { by: a.id, from: B.at, k: 0 }); a.hold = 0; this.act(a, 'fa-foh-carry', 1.2); } } if (u > 2.7) next(); break; }
      case 'return': { if (first) this.act(a, 'fa-foh-reach', 1.2); if (b) { to(0, 0.5); if (u > 0.7) { laying = true; const n = this.box.some(x => x !== b && x.by === null && x.slot === 0) ? 1 : 0, s = SLOT(n), k = sm((u - 0.7) / 1.5), c = this.carried(a); b.at = { x: c.x + (s.x - c.x) * k, y: c.y + (s.y - c.y) * k + 0.10 * Math.sin(PI * k), z: c.z + (s.z - c.z) * k, r: c.r + ang(s.r - c.r) * k }; if (u >= 2.2) { Object.assign(b, { by: null, slot: n, at: s }); a.box = null; this.act(a, 'idle', 0.8); } } } if (u > 2.8) next(); break; }
      case 'look': if (first && !q.plain) this.act(a, 'fa-foh-look', 0.7); if (u > q.secs) next(); break;
      case 'fill': { if (first) { q.u = 0; q.at = 0; q.up = 0; this.act(a, 'fa-foh-work', 0.7); } to(1, 0.8); if (a.hold < 1 || !b) { if (!b) next(); break; } const need = 1 - this.levels[q.i]; q.u += DT / 1.5; const c = Math.floor(q.u), f = q.u - c; let D = null, n = 0; for (const d of q.p.do) { if (c < n + d.n) { D = d; break; } n += d.n; } if (!D || (f < 0.1 && need < 0.004)) { next(); break; }
        const g = [D.p[0] + 0.05 * Math.sin(c * 2.4), D.y, D.p[1] + 0.04 * Math.cos(c * 1.7)], top = [b.at.x, b.at.y + 0.17, b.at.z], k = f < 0.42 ? sm(f / 0.42) : f < 0.74 ? 1 : 1 - sm((f - 0.74) / 0.26); R = top.map((v, i) => v + (g[i] - v) * k); R[1] += 0.10 * Math.sin(PI * k);
        if (f >= 0.42 && f < 0.74 && this.touch(a, g)) { if (q.c !== c) { q.c = c; q.at = c; q.up = need / this.left(q); } const r = Math.min(need, q.up * DT / 0.36); this.levels[q.i] += r; b.level = Math.max(0.08, b.level - r * 0.35); } break; }
      case 'square': { if (first) { this.act(a, 'fa-foh-work', 0.6); q.d = q.p.do.find(d => d.stacks) || q.p.do[0]; } if (b) to(1, 0.6); if (u > 0.6 && u < 2.7) R = [q.d.p[0] + 0.05 * Math.sin(u * 5), q.d.y + 0.03, q.d.p[1] + 0.03 * Math.cos(u * 5)]; if (u > 3.1) next(); break; }
      case 'end': this.act(a, 'idle'); next();
    }
    if (!going) a.v = 0;
    if (a.box !== null) { const B = this.box[a.box]; if (!laying) { B.k = Math.min(1, B.k + DT / 1.4); const c = this.carried(a), k = sm(B.k), F = B.from; B.at = k >= 1 ? c : { x: F.x + (c.x - F.x) * k, y: F.y + (c.y - F.y) * k + 0.08 * Math.sin(PI * k), z: F.z + (c.z - F.z) * k, r: F.r + ang(c.r - F.r) * k }; } const g = this.grips(B.at), fx = Math.cos(a.f), fz = -Math.sin(a.f), left = p => (p[0] - a.x) * fx + (p[2] - a.z) * fz, [l, r] = left(g[0]) > left(g[1]) ? g : [g[1], g[0]], hip = a.hold > 0.35; Lh = hip ? ((g[0][0] - a.x) * Math.sin(a.f) + (g[0][2] - a.z) * Math.cos(a.f) > (g[1][0] - a.x) * Math.sin(a.f) + (g[1][2] - a.z) * Math.cos(a.f) ? g[0] : g[1]) : l; if (!hip) R = r; }
    for (const [s, w] of [['L', Lh], ['R', R]]) { a.want[s] = w; if (w) { a.to[s] = a.to[s] && a.arm[s] > 0.02 ? a.to[s].map((v, i) => v + cl(w[i] - v, -DT * 3.4, DT * 3.4)) : w; a.arm[s] = Math.min(1, a.arm[s] + DT / 0.4); } else a.arm[s] = Math.max(0, a.arm[s] - DT / 0.4); }
  }
  /* on to second E. Between the pre-show and the interval nothing happens, and that is gone through at once */
  to(E, crowd = true) { E = Math.max(START, E); this.want = E; if (E < this.E - 0.2) this.reset(); const live = E - this.E < 2; this.now = live && crowd && this.crowd ? this.crowd().map(p => (Array.isArray(p) ? p : [p.x, p.z])) : []; while (this.E < E - DT / 2) { if (this.E > 1800 && Object.values(this.staff).every(a => !a.Q.length)) { if (!this.looked && !(this.mark && this.mark.n === this.takes.length)) this.mark = structuredClone({ n: this.takes.length, E: this.E, levels: this.levels, used: this.used, rounds: this.rounds, box: this.box, staff: this.staff });
       const n = this.looked || E < this.intervalAt + 60 ? E : this.intervalAt + 60; if (n > this.E + 1) { this.E = Math.round(n / DT) * DT; continue; } } this.step(); } return this; }
}
