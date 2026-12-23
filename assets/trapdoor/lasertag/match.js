// A MATCH: two teams in the maze, stepped ten times a second from a seed, so the same match always goes the same way, whoever asks and in whatever order. Every player's place is written down at every
// step and looked up afterwards. When Jack is in it he is one more player whose place comes from outside; everything else is the same. No three.js, no clock: seconds since the start of play.
import * as P from './plan.js'; import { cast, sees, clear, groundAt, EYE, CHEST, DUCK } from './nav.js';
export const TICK = 0.1, DARK = 5, SHIELD = 40, HITS = 5, TAG = 100, CORE = 500;            // a tagged vest is dark five seconds; five zaps open a base's core; then it is shielded
export const rng = seed => { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
export const POSES = ['stand', 'aim', 'aim-walk', 'jog', 'crouch'];
const [STAND, AIM, WALKING, JOG, CROUCH] = [0, 1, 2, 3, 4], TAU = Math.PI * 2, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), F = 6;
const A1 = 'Captain Disco Turbo Cosmic Sneaky Atomic Wobbly Major Sergeant Doctor Electric Midnight Grumpy Jolly Rocket Sleepy Mighty Invisible Professor Lunar Bouncy Agent Baron Dizzy'.split(' '), A2 = 'Noodle Badger Waffle Pickle Penguin Llama Muffin Turnip Otter Pancake Goblin Hamster Biscuit Yeti Moose Teapot Walrus Dumpling Gecko Nugget Pigeon Mango Crumpet Sock'.split(' ');
export const callsign = (r, taken) => { for (let i = 0; i < 40; i++) { const n = A1[Math.floor(r() * A1.length)] + ' ' + A2[Math.floor(r() * A2.length)]; if (!taken || !taken.has(n)) { if (taken) taken.add(n); return n; } } return 'Agent ' + Math.floor(r() * 900 + 100); };
export const RANKS = [[0, 'Space Cadet'], [800, 'Moon Ranger'], [1600, 'Comet Chaser'], [2800, 'Star Captain'], [4200, 'Galaxy Legend']];
export const rankOf = p => { let n = RANKS[0][1]; for (const [k, w] of RANKS) if (p >= k) n = w; return n; };
export class Match {
  // roster: [{ team, skill 0…1, kid, him }]; T: nav.js's net; play: seconds
  constructor(T, seed, roster, play = 600) {
    this.T = T; this.seed = seed; this.play = play; this.last = Math.round(play / TICK); this.n = 0; this.r = rng(seed); this.shots = []; this.feed = []; this.pts = [0, 0]; this.core = [{ hits: 0, shield: 0 }, { hits: 0, shield: 0 }]; this.cell = T.cell ??= new Map(); this.P = []; const slot = [0, 0], names = new Set();
    for (const q of roster) this.add(q, slot, names);
  }
  add(q, slot, names) {
    const r = this.r, i = this.P.length, H = this.T.home[q.team], k = slot[q.team]++, order = H.slice().sort((a, b) => (a * 7919 % 97) - (b * 7919 % 97)), n = this.T.nodes[order[k % order.length]], x = r(), role = q.him ? 'him' : x < 0.36 ? 'rush' : x < 0.8 ? 'roam' : 'guard';
    const p = { i, k, team: q.team, him: !!q.him, skill: q.skill ?? 0.5, kid: !!q.kid, role, name: q.name || callsign(r, names), x: n.x, z: n.z, y: 0, yaw: q.team ? Math.PI : Math.PI / 2, d: 0, out: 0, way: null, wi: 0, v: 0, sp: 0, mode: 'think', T: 0.2 + 1.6 * r(), pose: AIM, tgt: -1, seenT: 0, cool: 0, burst: 0, node: n.i, goal: -1, look: null, hits: 0, fired: 0, tags: 0, cores: 0, got: 0, pts: 0, on: !q.him, lost: 0 };
    p.rec = new Float32Array((this.last + 2) * F); this.P.push(p); this.write(p, 0); return p;
  }
  write(p, n) { const o = n * F, R = p.rec; R[o] = p.x; R[o + 1] = p.z; R[o + 2] = p.y; R[o + 3] = p.yaw; R[o + 4] = p.d; R[o + 5] = p.pose + (p.out > 0 ? 16 : 0); }
  get done() { return this.n >= this.last; }
  // step on to second t (never past the end); stop early after `ms` of real work if given → true when there
  to(t, ms, now) { const k = Math.min(this.last, Math.floor(t / TICK + 1e-6)); const a = ms ? now() : 0; while (this.n < k) { this.step(); if (ms && (this.n & 7) === 0 && now() - a > ms) return false; } return true; }
  nodeOf(x, z, y) { const k = Math.floor(x * 2) * 64 + Math.floor((z - 14) * 2) + (y > 1.2 ? 8192 : 0); let n = this.cell.get(k); if (n === undefined) { n = this.T.nearest(x, z, y > 1.2 ? P.DECK : 0); this.cell.set(k, n); } return n; }
  // where player i is at second t (a step behind, so his own live match and a written one read the same)
  at(i, t, o) { const p = this.P[i], f = Math.max(0, Math.min(this.last, t / TICK)); this.to(t); const n = Math.min(this.n, Math.floor(f)), a = Math.max(0, n - 1) * F, b = n * F, k = Math.min(1, f - n), R = p.rec; o.x = R[a] + (R[b] - R[a]) * k; o.z = R[a + 1] + (R[b + 1] - R[a + 1]) * k; o.y = R[a + 2] + (R[b + 2] - R[a + 2]) * k; o.yaw = R[a + 3] + wrap(R[b + 3] - R[a + 3]) * k; o.d = R[a + 4] + (R[b + 4] - R[a + 4]) * k; o.pose = POSES[R[b + 5] & 15]; o.dark = R[b + 5] >= 16; return o; }
  /* ---- one step */
  step() {
    const t = (this.n + 1) * TICK; for (const c of this.core) if (c.shield > 0) { c.shield -= TICK; if (c.shield <= 0) c.hits = 0; }
    for (const p of this.P) { p.cool -= TICK; if (p.out > 0) p.out = Math.max(0, p.out - TICK); if (p.him) { if (p.next) { const q = p.next; p.d += Math.hypot(q.x - p.x, q.z - p.z); p.x = q.x; p.z = q.z; p.y = q.y; p.yaw = q.yaw; p.node = this.nodeOf(p.x, p.z, p.y); } } else if (p.on) this.bot(p, t); this.write(p, this.n + 1); }
    this.n++;
  }
  think(p, t) {                                // where to next
    const r = this.r, T = this.T, foe = 1 - p.team; let L, pose = 0; p.look = null; p.tgt = -1;
    if (p.out > 0) { L = r() < 0.6 ? T.guard[p.team] : T.home[p.team]; }
    else if (p.role === 'guard') L = r() < 0.8 ? T.guard[p.team] : T.mid;
    else if (p.role === 'rush') L = this.core[foe].shield > 6 ? T.mid : r() < 0.7 ? T.assault[foe] : T.mid;
    else L = r() < 0.72 ? T.mid : r() < 0.6 ? T.assault[foe] : T.guard[p.team];
    let best = -1, bs = 1e9; for (let k = 0; k < 7; k++) { const g = L[Math.floor(r() * L.length)], N = T.nodes[g], d = T.dist[p.node * T.n + g]; let s = (p.out > 0 ? Math.abs(d - 7) : Math.abs(d - 9) * 0.6) + 5 * r() - (N.low ? 2.5 : 0) - (N.y > 2 ? 1.5 : 0); if (d < 1.5) s += 6; for (const q of this.P) if (q !== p && (q.goal === g || (q.goal >= 0 && Math.hypot(T.nodes[q.goal].x - N.x, T.nodes[q.goal].z - N.z) < 1.4))) s += 8; if (s < bs) { bs = s; best = g; } }
    p.sp = 0.2; p.goal = best; p.way = T.path(p.node, best, p.x, p.z, p.y); p.wi = 1; p.mode = 'go'; const hurry = p.out > 0 || p.role === 'rush' || r() < 0.2; p.v = (hurry ? 2.3 + 0.35 * p.skill : 1.45 + 0.4 * p.skill) * (p.kid ? 0.92 : 1); p.run = hurry; return pose;
  }
  bot(p, t) {
    const r = this.r, T = this.T; if ((this.n + p.i) % 3 === 0) this.look(p, t);
    if (p.mode === 'go') {
      const w = p.way; if (!w || p.wi >= w.length) { this.arrive(p); return; } const slow = p.tgt >= 0 && !p.run && p.out <= 0, e = w[w.length - 1], rest = Math.hypot(e[0] - p.x, e[1] - p.z); p.sp = Math.min(slow ? Math.min(p.v, 1.35) : p.v, p.sp + 0.32, 0.6 + 1.9 * rest); let left = p.sp * TICK; p.pose = p.run && !slow && p.sp > 1.7 ? JOG : WALKING;
      while (left > 0 && p.wi < w.length) { const q = w[p.wi], dx = q[0] - p.x, dz = q[1] - p.z, l = Math.hypot(dx, dz); if (l <= left) { p.x = q[0]; p.z = q[1]; p.y = q[2]; p.d += l; left -= l; p.wi++; } else { const k = left / l; p.x += dx * k; p.z += dz * k; p.y += (q[2] - p.y) * k; p.d += left; left = 0; p.face = Math.atan2(dx, dz); } }
      p.node = this.nodeOf(p.x, p.z, p.y); this.turn(p, p.tgt >= 0 && p.out <= 0 && !p.run ? this.dir(p, this.P[p.tgt]) : p.face ?? p.yaw, 6.5); if (p.tgt >= 0 && p.out <= 0) { const stop = p.run ? p.seenT > 0.5 && r() < 0.05 : p.seenT > 0.35 && r() < 0.12; this.fire(p, t, 0.55); if (stop && Math.abs(p.y - Math.round(p.y / P.DECK) * P.DECK) < 0.02) { p.mode = 'fight'; p.T = 1.2 + 2.6 * r(); p.burst = 2 + Math.floor(3 * r()); } }
      return;
    }
    p.T -= TICK;
    if (p.mode === 'think') { if (p.T <= 0) this.think(p, t); else this.turn(p, p.yaw + 0.2 * Math.sin(t + p.i), 2); return; }
    if (p.out > 0) { this.think(p, t); return; }
    if (p.mode === 'duck') { p.pose = CROUCH; if (p.look !== null) this.turn(p, p.look, 3); if (p.T <= 0) { p.mode = r() < 0.78 ? 'fight' : 'think'; p.T = p.mode === 'fight' ? 1.4 + 2.4 * r() : 0; p.burst = 2 + Math.floor(3 * r()); } return; }
    if (p.mode === 'fight') {
      p.pose = AIM; if (p.tgt >= 0) { this.turn(p, this.dir(p, this.P[p.tgt]), 5); this.fire(p, t, 1); } else if (p.core) this.zap(p, t); else if (p.look !== null) this.turn(p, p.look + 0.5 * Math.sin(t * 0.9 + p.i * 2), 2.4);
      if (p.T <= 0 || p.burst <= 0) { const low = T.nodes[p.node].low && r() < 0.62; if (p.core && this.core[1 - p.team].shield <= 0 && p.T > -9) { p.burst = 3; p.T = 2; return; } p.core = false; if (low) { p.mode = 'duck'; p.T = 0.7 + 1.9 * r(); } else { p.mode = 'think'; p.T = 0; } } return;
    }
  }
  arrive(p) {
    const r = this.r, T = this.T, N = T.nodes[p.node], foe = 1 - p.team, b = P.BASES[foe].target; p.way = null; p.burst = 3 + Math.floor(3 * r()); p.pose = AIM; p.mode = 'fight'; p.T = 1.4 + 3.2 * r(); p.core = false;
    if (p.out > 0) { p.mode = 'duck'; p.T = Math.min(p.out + 0.3 + r(), 5); return; }
    if (this.core[foe].shield <= 0 && Math.hypot(b[0] - p.x, b[2] - p.z) < 9 && this.seesCore(p, foe)) { p.core = true; p.T = 3; p.look = Math.atan2(b[0] - p.x, b[2] - p.z); return; }
    let best = -1, s = 0; for (let k = 0; k < 8; k++) { const q = Math.floor(r() * T.n); if (!T.vis[p.node * T.n + q]) continue; const m = T.nodes[q], d = Math.hypot(m.x - p.x, m.z - p.z) + 0.12 * T.dist[q * T.n + T.home[p.team][0]]; if (d > s) { s = d; best = q; } } if (best >= 0) p.look = Math.atan2(T.nodes[best].x - p.x, T.nodes[best].z - p.z); if (N.low && r() < 0.5) { p.mode = 'duck'; p.T = 0.6 + 1.6 * r(); }
  }
  dir(p, q) { return Math.atan2(q.x - p.x, q.z - p.z); }
  turn(p, y, w) { const d = wrap(y - p.yaw), m = w * TICK; p.yaw = wrap(p.yaw + Math.max(-m, Math.min(m, d))); }
  chest(q) { return q.y + (q.him ? Math.max(0.6, (q.eye ?? 1.6) - 0.42) : q.pose === CROUCH ? DUCK : q.kid ? CHEST - 0.22 : CHEST); }
  seesCore(p, b) { const c = P.BASES[b].target, k = b ? [0, -0.25] : [0.25, 0]; return sees(p.x, p.y + EYE, p.z, c[0] + k[0], c[1], c[2] + k[1]); }
  look(p, t) {                                  // whom it can see: in front, or very near
    if (p.out > 0) { p.tgt = -1; return; } let best = -1, bd = 15.5; const V = this.T.vis, n = this.T.n; for (const q of this.P) { if (q.team === p.team || q.out > 0 || !q.on) continue; const d = Math.hypot(q.x - p.x, q.z - p.z); if (d > bd + 2 || !V[p.node * n + q.node]) continue; const c = Math.cos(wrap(this.dir(p, q) - p.yaw)); if (c < 0.25 && d > 3) continue; const s = d - (q.i === p.tgt ? 3 : 0); if (s < bd && sees(p.x, p.y + EYE, p.z, q.x, this.chest(q), q.z)) { bd = s; best = q.i; } }
    if (best !== p.tgt) { p.tgt = best; p.seenT = 0; } else if (best >= 0) p.seenT += 0.3;
  }
  fire(p, t, k) {
    const q = this.P[p.tgt]; if (!q || p.cool > 0 || p.seenT < (q.him ? 0.9 : 0.6) - 0.5 * p.skill) return; if (Math.abs(wrap(this.dir(p, q) - p.yaw)) > 0.16) return; const r = this.r, d = Math.hypot(q.x - p.x, q.z - p.z), ch = this.chest(q); p.cool = 0.75 + 0.8 * (1 - p.skill) + 0.5 * r(); p.burst--; p.fired++;
    const chance = Math.max(0.05, Math.min(0.72, (0.2 + 0.5 * p.skill - 0.017 * d - (q.pose === JOG || q.pose === WALKING ? 0.1 : 0)) * k * (q.him ? 0.62 : 1))), hit = r() < chance && q.out <= 0 && sees(p.x, p.y + EYE, p.z, q.x, ch, q.z); if (hit) this.shot(t, p, q.i, q.x, ch, q.z, 1); else this.miss(t, p, q.x + (r() - 0.5) * 1.1, ch + (r() - 0.4) * 0.8, q.z + (r() - 0.5) * 1.1); if (hit) this.tag(t, p, q);
  }
  zap(p, t) { const f = 1 - p.team, c = P.BASES[f].target, C = this.core[f]; this.turn(p, Math.atan2(c[0] - p.x, c[2] - p.z), 5); if (C.shield > 0) { p.core = false; p.T = 0; return; } if (p.cool > 0 || Math.abs(wrap(Math.atan2(c[0] - p.x, c[2] - p.z) - p.yaw)) > 0.12) return; const r = this.r; p.cool = 0.8 + 0.7 * (1 - p.skill) + 0.4 * r(); p.fired++; if (r() < 0.35 + 0.45 * p.skill && this.seesCore(p, f)) { this.shot(t, p, -2 - f, c[0], c[1], c[2], 1); this.coreHit(t, p, f); } else this.miss(t, p, c[0] + (f ? r() - 0.5 : 0), c[1] + (r() - 0.5) * 0.9, c[2] + (f ? 0 : r() - 0.5)); }
  muzzle(p) { const s = Math.sin(p.yaw), c = Math.cos(p.yaw), k = p.kid ? 0.8 : 1; return [p.x + s * 0.5, p.y + (p.pose === CROUCH ? 0.8 : 1.36) * k, p.z + c * 0.5]; }
  shot(t, p, to, x, y, z, hit, m = this.muzzle(p)) { const s = { t, by: p.i, to, a: m, b: [x, y, z], hit }; this.shots.push(s); return s; }
  miss(t, p, x, y, z, m = this.muzzle(p)) { const dx = x - m[0], dy = y - m[1], dz = z - m[2], l = Math.hypot(dx, dy, dz) || 1, k = 24 / l, f = cast(m[0], m[1], m[2], dx * k, dy * k, dz * k); let e = f * 24; const X = P.OUTER; if (dx) e = Math.min(e, dx > 0 ? (X.x1 - 0.1 - m[0]) * l / dx : (X.x0 + 0.1 - m[0]) * l / dx); if (dz > 0) e = Math.min(e, (X.z1 - 0.1 - m[2]) * l / dz); if (dy) e = Math.min(e, dy > 0 ? (P.CLEAR - m[1]) * l / dy : -m[1] * l / dy); e = Math.max(0.2, e); return this.shot(t, p, -1, m[0] + dx / l * e, m[1] + dy / l * e, m[2] + dz / l * e, 0, m); }
  tag(t, p, q) { q.out = DARK; q.got++; q.mode = 'think'; q.T = 0.35; q.core = false; q.way = null; q.goal = -1; q.pose = STAND; q.tgt = -1; p.tags++; p.hits++; p.pts += TAG; this.pts[p.team] += TAG; this.feed.push({ t, k: 'tag', by: p.i, to: q.i, s: [...this.pts] }); }
  coreHit(t, p, f) { const C = this.core[f]; if (C.shield > 0) return false; C.hits++; p.hits++; const open = C.hits >= HITS; if (open) { C.shield = SHIELD; p.cores++; p.pts += CORE; this.pts[p.team] += CORE; } this.feed.push({ t, k: open ? 'core' : 'zap', by: p.i, to: -2 - f, n: C.hits, s: [...this.pts] }); return open; }
  // his shot, from o along the unit way d at second t: the nearest foe near the line and not behind anything → the shot
  his(p, t, o, d, from) {
    p.fired++; const far = 24 * Math.min(1, cast(o[0], o[1], o[2], d[0] * 24, d[1] * 24, d[2] * 24)); let best = null, bl = far + 0.3; const q0 = {};
    for (const q of this.P) { if (q.team === p.team || q.out > 0 || !q.on) continue; this.at(q.i, t, q0); const cx = q0.x - o[0], cz = q0.z - o[2], y = this.chest(q) + (q0.y - q.y) - o[1], l = cx * d[0] + y * d[1] + cz * d[2]; if (l < 0.3 || l > bl) continue; const ex = cx - d[0] * l, ey = y - d[1] * l, ez = cz - d[2] * l, side = Math.hypot(ex, ez); if (side < 0.3 + 0.012 * l && Math.abs(ey) < 0.44 + 0.012 * l) { best = q; bl = l; } }
    const f = 1 - p.team, c = P.BASES[f].target, cl = (c[0] - o[0]) * d[0] + (c[1] - o[1]) * d[1] + (c[2] - o[2]) * d[2]; if (!best && cl > 0.5 && cl < far + 0.6 && Math.hypot(o[0] + d[0] * cl - c[0], o[1] + d[1] * cl - c[1], o[2] + d[2] * cl - c[2]) < 0.55) { const s = this.shot(t, p, -2 - f, ...c, 1, from); s.core = this.core[f].shield > 0 ? 'shut' : this.coreHit(t, p, f) ? 'open' : 'zap'; return s; }
    if (best) { const s = this.shot(t, p, best.i, o[0] + d[0] * bl, o[1] + d[1] * bl, o[2] + d[2] * bl, 1, from); this.tag(t, p, best); return s; } let e = far; const X = P.OUTER; if (d[0]) e = Math.min(e, ((d[0] > 0 ? X.x1 - 0.1 : X.x0 + 0.1) - o[0]) / d[0]); if (d[2] > 0) e = Math.min(e, (X.z1 - 0.1 - o[2]) / d[2]); if (d[1]) e = Math.min(e, ((d[1] > 0 ? P.CLEAR : 0) - o[1]) / d[1]); e = Math.max(0.3, e); return this.shot(t, p, -1, o[0] + d[0] * e, o[1] + d[1] * e, o[2] + d[2] * e, 0, from);
  }
  /* ---- the score as it stood at second t */
  score(t) { const S = { pts: [0, 0], who: this.P.map(p => ({ i: p.i, name: p.name, team: p.team, him: p.him, on: p.on || p.lost, pts: 0, tags: 0, got: 0, cores: 0 })), cores: [0, 0] }; for (const e of this.feed) { if (e.t > t) break; S.pts = e.s; const w = S.who[e.by]; if (e.k === 'tag') { w.pts += TAG; w.tags++; S.who[e.to].got++; } else if (e.k === 'core') { w.pts += CORE; w.cores++; S.cores[w.team]++; } } return S; }
}
