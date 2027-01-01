/* THE CARD TABLES LOOKED AFTER  (assets/magic-show/foh.js; docs/magic-show-company.md). Before the doors two of the three ushers fetch a box each from the cupboard and go from table to table,
   filling the bowls and stacks by hand; while the house comes in somebody goes round again when a table runs low; in the interval there is a quick look round (`look()`). Who goes where is the night's.
   No three.js here: it says where each of them is, what their hands do, where the boxes are and how full each table is, and company.js draws it. It is a simulation in steps of 1/20 s: people have to walk
   round whoever is in the way, so where they are depends on who was there. `to(E)`: their own seconds, 0 as the doors open, less than 0 before; nothing to do with the stage's clock, which goes round and round until the show is started. Going back plays it again from the start.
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
  const spots = [...T.bowls.map(b => ({ x: b[0], z: b[1] + 0.12, y: 0.91, n: 3 })), ...(T.stacks.length ? [{ x: mean(T.stacks, 0), z: mean(T.stacks, 1) + 0.05, y: 0.89, n: 2, stacks: 1 }] : [])].sort((a, b) => a.x - b.x), P = [];
  for (const s of spots) { const l = P[P.length - 1]; if (l && s.x - l.x0 < 0.30) { l.do.push(s); l.x = (l.x0 + s.x) / 2; } else P.push({ x0: s.x, x: s.x, do: [s] }); }
  return { T, stops: P.map(p => ({ at: put(T, p.x, 0.54), do: p.do.map(s => ({ p: put(T, s.x, s.z), y: FLOOR + s.y, n: s.n, stacks: s.stacks || 0 })) })), out: Math.atan2(-T.stand.dir[0], -T.stand.dir[1]) };
});
const S0 = FOYER.store, SF = Math.atan2(S0.stand.dir[0], S0.stand.dir[1]), BACK = 1.19, OPEN = 0.74,   // (OPEN: as wide as two arms hold it)
 
  KNOB = (side, open) => { const t = open * 1.75, W = S0.size[0] / 2, r = W - 0.05, p = put(S0, side * (W - r * Math.cos(t)), S0.size[2] / 2 + 0.05 + r * Math.sin(t)); return [p[0], FLOOR + 0.955, p[1]]; };
export const SLOT = k => { const p = put(S0, 0.395, -0.05); return { x: p[0], y: FLOOR + 1.442 + 0.180 * k, z: p[1], r: S0.yaw }; };   // (the empty place on the top shelf: two boxes, one on the other)
/* where the two ushers stand when there is nothing to do: at the far end of a table from where it is looked after */
export const POST = Object.fromEntries([['h1', 'foyer table ring hr', -1], ['h2', 'foyer table ring hl', 1]].map(([n, t, s]) => { const T = FOYER.tables.find(q => q.id === t), p = put(T, s * (T.size[0] / 2 + 0.45), 0.10); return [n, { x: p[0], z: p[1], dir: T.stand.dir }]; }));
const stacksOf = W => W.stops.find(p => p.do.some(d => d.stacks)) || W.stops[0], IX = Object.fromEntries(FOYER.tables.map((T, i) => [T.id, i])), id = s => IX['foyer table' + s];

/* WHERE NOBODY SHOULD BE LEFT STANDING: the strip along the front of every table and a lane in to it from the way round, and round the cupboard. For the engine's waiting places: keep(x, z) → true where one has to go */
export const keep = (x, z) => { if (hy(x - S0.stand.x, z - S0.stand.z) < 0.9 || hy(x - S0.stand.x + S0.stand.dir[0] * 1.9, z - S0.stand.z + S0.stand.dir[1] * 1.9) < 0.6) return true; if (Object.values(POST).some(p => hy(x - p.x, z - p.z) < 0.6)) return true; return FOYER.tables.some(T => { const c = Math.cos(T.yaw), s = Math.sin(T.yaw), dx = x - T.at[0], dz = z - T.at[2], u = dx * c - dz * s, w = dx * s + dz * c, half = T.size[0] / 2; return (Math.abs(u) < half + 0.95 && w > -0.5 && w < 1.30) || (Math.abs(u) < 0.62 && w > 0 && w < 3.7); }); };

/* ---- WHO GOES WHERE tonight: the six in two runs of three: h3's always ends at the first table, where she stays */
export function plan(night) {
  const r = mulberry(((night && night.seed) || 1) * 911 + 5), east = r() < 0.5, mate = r() < 0.5 ? 'h1' : 'h2', E = [id(' corner hl'), id(' ring hl')], W = [id(' corner hr'), id(' ring hr')], own = east ? E : W, other = east ? [...W, id(' centre hr')] : [id(' centre hr'), ...E.reverse()];
  if (r() < 0.5) own.reverse(); if (r() < 0.5) other.reverse(); return { own: [...own, id('')], mate, other, top: mate === 'h1' ? 'h2' : 'h1', start: FOYER.tables.map(() => +(0.18 + 0.34 * r()).toFixed(2)) };
}

export class FrontOfHouse {
  /* crowd() → [[x, z], …] whoever else is in the foyer now */
  constructor({ night, crowd = null }) { Object.assign(this, { plan: plan(night), crowd, takes: [], looks: [] }); this.reset(); }
  reset() {
    const P = this.plan; Object.assign(this, { E: START, levels: P.start.slice(), used: 0, doors: 0, lock: null, rounds: [], ready: false, seenTo: 0, now: [] }); this.box = [0, 1].map(k => ({ by: null, k: 1, from: null, level: 1, slot: k, at: SLOT(k) }));
    const who = (n, s) => ({ id: n, x: s.x, z: s.z, f: Math.atan2(s.dir[0], s.dir[1]), v: 0, d: 0, Q: [], t: 0, acts: [[START - 1, 'idle', null, 1, 0.45]], arm: { L: 0, R: 0 }, want: { L: null, R: null }, to: { L: null, R: null }, hold: 0, box: null, post: s });
    this.staff = { h3: who('h3', FOYER.tables[0].stand), h1: who('h1', POST.h1), h2: who('h2', POST.h2) }; this.round('h3', P.own, ROUND); this.round(P.mate, P.other, ROUND + 6); return this;
  }
  /* a guest takes a card from table i (its number or its id) at the pre-show's second E */
  take(i, E = this.E, n = 1) { if (typeof i === 'string') i = IX[i]; if (i === undefined || !this.levels[i] && this.levels[i] !== 0) return; let k = this.takes.length; while (k && this.takes[k - 1][0] > E) k--; this.takes.splice(k, 0, [E, i, n]); if (k < this.used) this.used++; }
  /* the interval has begun: a quick look round, all three */
  look(E = this.E) { this.looks.push(E); this.looks.sort((a, b) => a - b); }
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
  people(a) { return [...this.now, ...Object.values(this.staff).filter(q => q !== a).map(q => [q.x, q.z])]; }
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
  around(x, z) { for (const a of Object.values(this.staff)) { const dx = x - a.x, dz = z - a.z, d = hy(dx, dz); if (d >= 0.8) continue; const k = 0.38 + d * (0.8 - 0.38) / 0.8, u = d < 1e-4 ? [Math.cos(a.f), -Math.sin(a.f)] : [dx / d, dz / d]; x = a.x + u[0] * k; z = a.z + u[1] * k; } return [x, z]; }

  knob(side) { return KNOB(side, this.doors); }

  // ---- the box, and hands. stand: where they are before the cupboard, across and out from its middle; the feet go with it
  stand(a, x, d) { const p = put(S0, x, d), m = hy(p[0] - a.x, p[1] - a.z); a.x = p[0]; a.z = p[1]; a.d += m; a.sh = m / DT; }
  carried(a) { const s = Math.sin(a.f), c = Math.cos(a.f), h = sm(a.hold), F = 0.36 - 0.23 * h, l = 0.29 * h; return { x: a.x + s * F + c * l, y: FLOOR + 0.93 - 0.02 * h, z: a.z + c * F - s * l, r: a.f + PI + h * PI / 2 }; }   // (before them in both hands; on the left hip, one hand free)
  grips(p) { const c = Math.cos(p.r), s = Math.sin(p.r); return [-0.19, 0.19].map(x => [p.x + x * c, p.y + 0.10, p.z - x * s]); }
  touch(a, p) { const h = a.arm.R > 0.95 ? a.to.R : null; return !!h && hy(h[0] - p[0], h[1] - p[1], h[2] - p[2]) < 0.30; }
  left(q) { let n = 0, past = 0; for (const p of WORK[q.i].stops) { const k = p.do.reduce((s, d) => s + d.n, 0); if (p === q.p) { n = k - q.at; past = 1; } else if (past) n += k; } return Math.max(1, n); }

  step() {
    this.E = Math.round((this.E + DT) * 100) / 100; while (this.used < this.takes.length && this.takes[this.used][0] <= this.E) { const [, i, n] = this.takes[this.used++]; this.levels[i] = Math.max(0, this.levels[i] - n * CARD); }
    const S = this.staff, idle = Object.values(S).every(a => !a.Q.length); if (idle) this.ready = true;
    if (this.ready && this.E > 0 && !S[this.plan.top].Q.length && this.levels.some(v => v < LOW)) { const L = this.levels.map((v, i) => i).filter(i => this.levels[i] < LOW + 0.28).sort((x, y) => FOYER.tables[x].phi - FOYER.tables[y].phi).slice(0, 4); this.rounds.push([this.E, L]); this.round(this.plan.top, L, this.E); }
    while (this.seenTo < this.looks.length && this.looks[this.seenTo] <= this.E) { this.seenTo++; for (const [n, L] of [['h1', [id(' ring hr'), id(' corner hr')]], ['h2', [id(' ring hl'), id(' corner hl')]], ['h3', [id(''), id(' centre hr')]]]) if (!S[n].Q.length) this.lookRound(n, L); }
    for (const a of Object.values(S)) this.one(a);
    if (this.doors < 0.01 && !this.out) for (const B of this.box) if (B.by === null) B.level = 1;   // (filled again from the shelves, behind the doors)
  }
  one(a) {
    const q = a.Q[0], next = () => { a.Q.shift(); a.t = 0; }, b = a.box === null ? null : this.box[a.box], first = a.t === 0, u = a.t += DT; let going = false, R = null, Lh = null, laying = false; const to = (v, k) => { a.hold = v > a.hold ? Math.min(v, a.hold + DT / k) : Math.max(v, a.hold - DT / k); };
    if (q) switch (q.k) {
      case 'until': if (this.E >= q.T) next(); break;
      case 'queue': if (this.lock === null || this.lock === a.id) { this.lock = a.id; next(); } else { going = true; q.w = q.w || { to: [S0.stand.x - S0.stand.dir[0] * 1.9, S0.stand.z - S0.stand.dir[1] * 1.9], f: SF }; if (hy(a.x - S0.stand.x, a.z - S0.stand.z) > 1.5) this.walk(a, q.w); to(0, 0.8); } break;
      case 'leave': this.lock = null; next(); break;
      case 'go': going = true; if (first) this.act(a, b ? 'fa-foh-carry' : 'idle'); to(0, 0.8); if (this.walk(a, q)) next(); break;
      // at the cupboard: up to it, back as the doors come, in for the box
      case 'open': case 'shut': { const o = q.k === 'open', done = first && (o ? this.doors > OPEN - 0.01 : this.doors < 0.01); if (done) { next(); break; } const k = sm((u - 1.0) / 1.3), v = o ? k : 1 - k; if (b) to(1, 0.6); this.stand(a, 0, o ? (u < 1 ? BACK - 0.50 * sm(u / 0.8) : BACK - 0.50 * (1 - k)) : u < 2.35 ? BACK - 0.50 * k : BACK - 0.50 * (1 - sm((u - 2.35) / 0.6))); if (u > 0.4 && u < 2.4) { R = KNOB(1, v * OPEN); if (!b) Lh = KNOB(-1, v * OPEN); } if (u > 1.0) this.doors = u > 2.3 ? (o ? OPEN : 0) : v * OPEN; if (u > (o ? 2.6 : 3.0)) next(); break; }
      case 'fetch': { if (first) { const l = this.box.filter(x => x.by === null).sort((x, y) => y.slot - x.slot)[0]; if (!l) { next(); break; } q.b = this.box.indexOf(l); this.act(a, 'fa-foh-reach'); } const B = this.box[q.b], k = sm(u / 0.8) * (1 - sm((u - 2.0) / 0.9)); this.stand(a, 0.27 * k, BACK - 0.71 * k); if (a.box === null) { const g = this.grips(B.at), s = p => (p[0] - a.x) * Math.cos(a.f) - (p[2] - a.z) * Math.sin(a.f); [Lh, R] = s(g[0]) > s(g[1]) ? g : [g[1], g[0]]; if (u > 1.35) { a.box = q.b; Object.assign(B, { by: a.id, from: B.at, k: 0 }); a.hold = 0; this.act(a, 'fa-foh-carry', 1.2); } } if (u > 3.0) next(); break; }
      case 'return': { if (first) this.act(a, 'fa-foh-reach', 1.2); const k = sm(u / 0.8) * (1 - sm((u - 2.5) / 0.9)); this.stand(a, 0.27 * k, BACK - 0.71 * k); if (b) { to(0, 0.5); if (u > 0.8) { laying = true; const n = this.box.some(x => x !== b && x.by === null && x.slot === 0) ? 1 : 0, s = SLOT(n), h = sm((u - 0.8) / 1.5), c = this.carried(a); b.at = { x: c.x + (s.x - c.x) * h, y: c.y + (s.y - c.y) * h + 0.10 * Math.sin(PI * h), z: c.z + (s.z - c.z) * h, r: c.r + ang(s.r - c.r) * h }; if (u >= 2.3) { Object.assign(b, { by: null, slot: n, at: s }); a.box = null; this.act(a, 'idle', 0.8); } } } if (u > 3.5) next(); break; }
      case 'look': if (first && !q.plain) this.act(a, 'fa-foh-look', 0.7); if (u > q.secs) next(); break;
      case 'fill': { if (first) { q.u = 0; q.at = 0; q.up = 0; this.act(a, 'fa-foh-work', 0.7); } to(1, 0.8); if (a.hold < 1 || !b) { if (!b) next(); break; } const need = 1 - this.levels[q.i]; q.u += DT / 1.5; const c = Math.floor(q.u), f = q.u - c; let D = null, n = 0; for (const d of q.p.do) { if (c < n + d.n) { D = d; break; } n += d.n; } if (!D || (f < 0.1 && need < 0.004)) { next(); break; }
        const g = [D.p[0] + 0.05 * Math.sin(c * 2.4), D.y, D.p[1] + 0.04 * Math.cos(c * 1.7)], top = [b.at.x, b.at.y + 0.17, b.at.z], k = f < 0.42 ? sm(f / 0.42) : f < 0.74 ? 1 : 1 - sm((f - 0.74) / 0.26); R = top.map((v, i) => v + (g[i] - v) * k); R[1] += 0.10 * Math.sin(PI * k);
        if (f >= 0.42 && f < 0.74 && this.touch(a, g)) { if (q.c !== c) { q.c = c; q.at = c; q.up = need / this.left(q); } const r = Math.min(need, q.up * DT / 0.36); this.levels[q.i] += r; this.at = { i: q.i, p: g }; b.level = Math.max(0.08, b.level - r * 0.35); } break; }
      case 'square': { if (first) { this.act(a, 'fa-foh-work', 0.6); q.d = q.p.do.find(d => d.stacks) || q.p.do[0]; } if (b) to(1, 0.6); if (u > 0.6 && u < 2.7) R = [q.d.p[0] + 0.05 * Math.sin(u * 5), q.d.y + 0.03, q.d.p[1] + 0.03 * Math.cos(u * 5)]; if (u > 3.1) next(); break; }
      // THE LOAD-OUT (Strike, below): what is left on a table into the box, a handful at a time; the case's lid; the box into the case
      case 'gather': { if (first) { q.u = 0; q.at = 0; q.up = 0; this.act(a, 'fa-foh-work', 0.7); } to(1, 0.8); if (a.hold < 1 || !b) { if (!b) next(); break; } const has = this.levels[q.i]; q.u += DT / 1.5; const c = Math.floor(q.u), f = q.u - c; let D = null, n = 0; for (const d of q.p.do) { if (c < n + d.n) { D = d; break; } n += d.n; } if (!D || (f < 0.1 && has < 1e-6)) { next(); break; }
        const g = [D.p[0] + 0.05 * Math.sin(c * 2.4), D.y, D.p[1] + 0.04 * Math.cos(c * 1.7)], top = [b.at.x, b.at.y + 0.17, b.at.z], k = f < 0.42 ? sm(f / 0.42) : f < 0.74 ? 1 : 1 - sm((f - 0.74) / 0.26); R = top.map((v, i) => v + (g[i] - v) * k); R[1] += 0.10 * Math.sin(PI * k);
        if (f >= 0.42 && f < 0.74 && this.touch(a, g)) { if (q.c !== c) { q.c = c; q.at = c; q.up = has / this.left(q); } const x = Math.min(has, q.up * DT / 0.29); this.levels[q.i] = has - x < 1e-4 ? 0 : has - x; b.level = Math.min(1, b.level + x * 0.35); } break; }
      case 'lid': { if (first) this.act(a, 'fa-foh-work', 0.6); if (b) to(1, 0.6); const k = sm((u - 1.1) / 1.4), v = q.open ? k : 1 - k; if ((q.open ? this.lid > 0.99 : this.lid < 0.01) && first) { next(); break; } if (u > 0.9 && u < 2.7) { R = this.edge(a, v); if (!b) Lh = null; } if (u > 1.1) this.lid = u > 2.5 ? (q.open ? 1 : 0) : v; if (u > 3.0) next(); break; }
      case 'box in': { if (first) this.act(a, 'fa-foh-reach', 1.0); to(0, 0.5); if (b && u > 0.8) { laying = true; const s = this.berth(a.box), c = this.carried(a), h = sm((u - 0.8) / 1.0), d = sm((u - 1.8) / 1.0); b.at = { x: c.x + (s.x - c.x) * h, y: c.y + (s.y - c.y) * d, z: c.z + (s.z - c.z) * h, r: c.r + ang(s.r - c.r) * h }; if (u >= 2.9) { Object.assign(b, { by: null, at: s, in: 1 }); a.box = null; this.act(a, 'idle', 0.8); } } if (u > 3.6) next(); break; }
      case 'all in': if (this.box.every(x => x.in)) next(); break;
      case 'end': this.act(a, 'idle'); next();
    }
    if (!going) { a.v = a.sh || 0; a.sh = 0; }
    if (a.box !== null) { const B = this.box[a.box]; if (!laying) { B.k = Math.min(1, B.k + DT / 1.4); const c = this.carried(a), k = sm(B.k), F = B.from; B.at = k >= 1 ? c : { x: F.x + (c.x - F.x) * k, y: F.y + (c.y - F.y) * k + 0.08 * Math.sin(PI * k), z: F.z + (c.z - F.z) * k, r: F.r + ang(c.r - F.r) * k }; } const g = this.grips(B.at), fx = Math.cos(a.f), fz = -Math.sin(a.f), left = p => (p[0] - a.x) * fx + (p[2] - a.z) * fz, [l, r] = left(g[0]) > left(g[1]) ? g : [g[1], g[0]], hip = a.hold > 0.35; Lh = hip ? ((g[0][0] - a.x) * Math.sin(a.f) + (g[0][2] - a.z) * Math.cos(a.f) > (g[1][0] - a.x) * Math.sin(a.f) + (g[1][2] - a.z) * Math.cos(a.f) ? g[0] : g[1]) : l; if (!hip) R = r; }
    for (const [s, w] of [['L', Lh], ['R', R]]) { a.want[s] = w; if (w) { a.to[s] = a.to[s] && a.arm[s] > 0.02 ? a.to[s].map((v, i) => v + cl(w[i] - v, -DT * 3.4, DT * 3.4)) : w; a.arm[s] = Math.min(1, a.arm[s] + DT / 0.4); } else a.arm[s] = Math.max(0, a.arm[s] - DT / 0.4); }
  }
  /* on to second E. When nobody has anything to do, on to the next thing that happens */
  to(E, crowd = true) { E = Math.max(START, E); if (E < this.E - 0.2) this.reset(); const live = E - this.E < 2; this.now = live && crowd && this.crowd ? this.crowd().map(p => (Array.isArray(p) ? p : [p.x, p.z])) : []; while (this.E < E - DT / 2) { if (this.ready && !live && Object.values(this.staff).every(a => !a.Q.length && a.arm.L + a.arm.R === 0)) { const n = Math.min(E, this.takes[this.used] ? this.takes[this.used][0] : 1e9, this.looks[this.seenTo] ?? 1e9); if (n > this.E + 1) { this.E = Math.round(n / DT) * DT; continue; } } this.step(); } return this; }
}

/* THE CARD TABLES CLEARED: two of the hall's hands with the two boxes, emptied on to the shelves behind the doors: three tables each, and into the case. levels: what the guests have left. The case: where, in the hall's metres, its
   front to the street. Its own seconds from 0; recorded once, so that any second can be had at once */
export class Strike extends FrontOfHouse {
  constructor({ night, levels, at, size = [1.20, 0.60, 0.75] }) {
    super({ night }); Object.assign(this, { out: 1, E: 0, levels: levels.slice(), lid: 0, at3: at, size }); for (const b of this.box) b.level = 0; const S = this.staff; delete S.h3; for (const a of Object.values(S)) { a.Q = []; a.acts = [[-1, 'idle', null, 1, 0.45]]; }
    const store = { to: [S0.stand.x, S0.stand.z], f: SF }, runs = { h1: [id(' corner hr'), id(' ring hr'), id(' centre hr')], h2: [id(' corner hl'), id(' ring hl'), id('')] };
    for (const [n, L] of Object.entries(runs)) { const a = S[n], s = n === 'h1' ? -1 : 1; a.Q.push({ k: 'queue' }, { k: 'go', ...store }, { k: 'open' }, { k: 'fetch' }, { k: 'shut' }, { k: 'leave' }); for (const i of L) for (const p of WORK[i].stops) a.Q.push({ k: 'go', to: p.at, f: WORK[i].out }, { k: 'gather', i, p }); const here = { to: [at[0] + s * 0.32, at[1] - size[1] / 2 - 0.36], f: 0 }; a.Q.push({ k: 'go', ...here }, { k: 'lid', open: 1 }, { k: 'box in' }); if (n === 'h2') a.Q.push({ k: 'all in' }, { k: 'lid', open: 0 }); a.Q.push({ k: 'end' }); }
    this.R = []; const keep = () => this.R.push({ staff: Object.fromEntries(Object.values(S).map(a => [a.id, { x: a.x, z: a.z, f: a.f, v: a.v, d: a.d, arm: { ...a.arm }, to: { L: a.to.L && a.to.L.slice(), R: a.to.R && a.to.R.slice() }, box: a.box, k: a.Q[0] && a.Q[0].k }])), box: this.box.map(b => ({ at: { ...b.at }, level: b.level, by: b.by, in: b.in || 0 })), levels: this.levels.slice(), doors: this.doors, lid: this.lid }); keep(); for (let n = 0; n < 12000 && Object.values(S).some(a => a.Q.length); n++) { this.step(); keep(); } this.seconds = (this.R.length - 1) * DT;
  }
  berth(k) { return { x: this.at3[0] + (k ? 0.34 : -0.34), y: FLOOR + 0.14, z: this.at3[1], r: PI }; }
  /* the free edge of the lid, hung along the far side; open it leans back a little */
  edge(a, v) { const t = v * 1.85, h = 0.51, d = this.size[1]; return [a.x + 0.1 * Math.sign(this.at3[0] - a.x), FLOOR + h + 0.24 * Math.cos(t) * (1 - v) + d * Math.sin(t) + 0.02, this.at3[1] + d / 2 - d * Math.cos(t)]; }
  when(t) { return this.R[cl(Math.round(t / DT), 0, this.R.length - 1)]; }
}

/* A FULL FOYER on paper, for the check: 900 guests in by the three gates over the half hour, along the way round, each to a place of their own; they take cards as they pass. The nearest anybody comes */
export function crowdTest(seed) {
  const C = FOYER.wall.c, ring = (r, a) => [C[0] + r * Math.sin(a), C[1] - r * Math.cos(a)], spots = [], r = mulberry(seed * 77), G = []; for (let R = 53.65; R <= 56.6; R += 0.4) for (let a = -0.68; a <= 0.68; a += 0.46 / R) { const p = ring(R, a); if (free(p[0], p[1], 0.3) && !keep(p[0], p[1])) spots.push([r(), p]); }
  spots.sort((a, b) => a[0] - b[0]); const F = new FrontOfHouse({ night: { seed }, crowd: () => G.map(g => g.p) }); F.to(0, false); let k = 0, near = 9, at = '';
  for (let E = 0.1; E <= 1790; E = +(E + 0.1).toFixed(1)) { if (r() < 0.105 && k < spots.length) { const p = spots[k++][1], a = [-9, 0, 9][Math.floor(r() * 3)] * PI / 180; G.push({ a, ta: Math.atan2(p[0] - C[0], C[1] - p[1]), r: 52.95 + (r() - 0.5) * 1.1, tp: p, st: 0, q: ring(52.95, a), v: 1.05 + 0.4 * r() }); F.take(Math.floor(r() * r() * 6), E); }
    for (const g of G) { if (g.st === 0) { const s = g.v * 0.1 / g.r, d = g.ta - g.a; if (Math.abs(d) < s) { g.a = g.ta; g.st = 1; } else g.a += Math.sign(d) * s; g.q = ring(g.r, g.a); } else if (g.st === 1) { const d = hy(g.tp[0] - g.q[0], g.tp[1] - g.q[1]); if (d < 0.15) { g.q = g.tp; g.st = 2; } else g.q = g.q.map((v, i) => v + (g.tp[i] - v) / d * 0.12); } g.p = F.around(g.q[0], g.q[1]); }
    F.to(E); for (const a of Object.values(F.staff)) for (const g of G) { const d = hy(g.p[0] - a.x, g.p[1] - a.z); if (d < near) { near = d; at = `${E.toFixed(0)} ${a.id}`; } } }
  return { near, at, guests: G.length, rounds: F.rounds.length, left: F.staff[F.plan.top].Q.length };
}
