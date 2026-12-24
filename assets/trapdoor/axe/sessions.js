// WHO THROWS WHAT, AND WHERE EVERYBODY IS: a visit's whole half hour worked out from its seed the first time it is asked for (every throw, fetch, seat, drink and cheer),
// then looked up by the clock. Pure: skipping the clock, a reload and a monitor all agree. Seconds after midnight.
// Every throw is one TURN with the times that matter: t0 up from the seat · R let go · got pulled out · line back behind the line · gate out of the cage · t1 back in the seat.
// Nobody's turn starts through the gate before the last one is out of it, so nobody is ever forward of the line while an axe or a dart is in the air.
import * as P from './plan.js'; import * as G from './games.js'; import { AXE_AWAY, AXE_DUR, DART_AWAY, DART_DUR, hand } from './moves.js'; import { windowFor } from './crew.js';
export const mul = seed => { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const FIRST = ['Ada', 'Ben', 'Cleo', 'Dev', 'Edie', 'Finn', 'Gus', 'Hana', 'Ivy', 'Jo', 'Kit', 'Lou', 'Mo', 'Nia', 'Otto', 'Pia', 'Quin', 'Ray', 'Sol', 'Tess', 'Uma', 'Vic', 'Wren', 'Xan', 'Yas', 'Zed', 'Bea', 'Cal', 'Dot', 'Eli', 'Fay', 'Gil', 'Hal', 'Ines', 'Jem', 'Kai', 'Lena', 'Max', 'Nell', 'Omar'];
const V = P.V, WEST = P.WEST, normal = r => Math.sqrt(-2 * Math.log(1 - r() * 0.999999)) * Math.cos(6.283185 * r());

/* ---- a list of what one person does */
export function track() {
  const S = []; let t = 0, x = 0, z = 0, d = 0; const T = { S, get t() { return t; }, get at() { return [x, z]; },
    begin(a, q) { t = a; [x, z] = q; return T; }, jump(q) { [x, z] = q; return T; },
    go(pts, q = {}) { const p = [[x, z], ...pts], l = P.len(p), v = q.v || V; if (l < 0.02) return T; S.push({ a: t, b: t + l / v, k: 'walk', pose: q.pose || 'walk', pts: p, v, d, prop: q.prop || null }); t += l / v; d += l; [x, z] = p[p.length - 1]; return T; },
    be(pose, until, q = {}) { if (until <= t) return T; S.push({ a: t, b: until, k: 'be', pose, x, z, y: q.y || 0, yaw: q.yaw ?? 0, prop: q.prop || null }); t = until; return T; } };
  return T;
}
export function look(S, t, o) {
  if (!S.length || t < S[0].a || t > S[S.length - 1].b) return false; let lo = 0, hi = S.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (S[m].a <= t) lo = m; else hi = m - 1; }
  const s = S[lo]; o.since = t - s.a; o.prop = s.prop; o.pose = s.pose; o.y = 0;
  if (s.k === 'walk') { const d = Math.min(t - s.a, s.b - s.a) * s.v, q = P.along(s.pts, d), A = s.pts[q[2] - 1], B = s.pts[q[2]]; o.x = q[0]; o.z = q[1]; o.yaw = Math.atan2(B[0] - A[0], B[1] - A[1]); o.d = s.d + d; }
  else { o.x = s.x; o.z = s.z; o.yaw = s.yaw; o.d = 0; o.y = s.y; } return true;
}
const sitting = (T, s, until, r, prop) => { while (T.t < until) T.be(['sit', 'sit-talk', 'sit-lean', 'sit-talk'][Math.floor(r() * 4)], Math.min(until, T.t + 7 + 12 * r()), { y: s.y, yaw: s.yaw, prop: T.t < (prop.till || 0) ? prop.what : null }); };
const standing = (T, s, until, r, prop) => { while (T.t < until) { const cup = T.t < (prop.till || 0); T.be(cup ? 'stand' : ['rail', 'talk', 'fold', 'rail'][Math.floor(r() * 4)], Math.min(until, T.t + 6 + 10 * r()), { yaw: s.yaw, prop: cup ? prop.what : null }); } };

/* ---- one axe thrown: through the gate at `gate`, a hatchet off the rack, the throw, the look, the fetch, the hatchet back, out again */
const SIG = [0.30, 0.20, 0.135, 0.085], SLACK = [0.42, 0.32, 0.24, 0.16];
export function axeTurn(u, i, gate, r, q = {}) {
  const zc = P.laneZ(u), s = P.spot(u, i), k = q.k || 1, sk = q.skill || 0, T = track(), G0 = [P.GATE, zc + 0.2], way = [...s.off, [8.6, zc - 0.1], G0], R0 = [P.RACK.at[0], zc + P.RACK.at[1]];
  const start = s.sit ? s.off[0] : [s.x, s.z], w = s.sit ? way.slice(1) : way, t0 = gate - P.len([start, ...w]) / V; T.begin(t0, start); T.go(w); T.go([R0]); const pick = T.t + 0.8; T.be('reach', T.t + 1.3, { yaw: 0 }); T.go([[6.4, zc + 0.55], [P.STAND, zc + 0.17 * k]], { pose: 'carry', v: 1.1 });
  T.be('aim', T.t + 0.5 + 1.5 * r(), { yaw: WEST }); const R = T.t + AXE_AWAY, h = hand('axe-throw', AXE_AWAY, k), from = P.STAND - h[2] + 0.06 - P.FACE, y0 = h[1] + 0.29;
  const called = !!q.called, tg = called ? G.DOTS[r() < 0.5 ? 0 : 1] : [0, 0.02], e = SIG[sk], fly = G.throwAxe({ aim: [tg[0] + e * normal(r), tg[1] + e * 0.9 * normal(r)], power: 0.5 + 0.02 * normal(r), from, y0, h0: 0 }), slack = SLACK[sk] * normal(r); fly.turned = G.LAID + (Math.PI * 2 + G.IN - G.LAID) + slack; fly.off = slack; fly.stuck = fly.on && Math.abs(slack) < G.STICK; delete fly.vx; G.land(fly);
  const points = fly.stuck ? G.axeScore(fly.h, fly.v, called) : 0; T.be('axe-throw', T.t + AXE_DUR, { yaw: WEST }); T.be(points >= 6 ? 'cheer' : !fly.stuck ? 'no' : 'stand', T.t + (points >= 6 ? 1.8 : !fly.stuck ? 1.2 : 0.4), { yaw: WEST });
  const hit = [P.FACE + (fly.stuck ? 0.62 : Math.max(0.62, fly.rest + 0.42)), zc - Math.max(-1.2, Math.min(1.2, fly.h)) * 0.8 + (fly.stuck ? 0.12 : 0)]; T.go([hit]); const got = T.t + (fly.stuck ? 1.1 : 0.9); T.be(fly.stuck ? 'reach' : 'crouch', T.t + 1.6, { yaw: WEST }); T.go([[P.LINE + 0.25, zc + 0.5]], { pose: 'carry' }); const line = T.t; T.go([R0], { pose: 'carry' }); const hang = T.t + 0.6; T.be('reach', T.t + 1.0, { yaw: 0 }); T.go([[P.GATE, zc - 0.2]]); const out = T.t;
  T.go([[8.6, zc - 0.3], ...P.rev(s.off), ...(s.sit ? [] : [[s.x, s.z]])]); return { kind: 'axe', u, who: i, k, t0, gate, pick, R, fly, points, called, stuck: fly.stuck, land: R + fly.T, got, line, hang, out, t1: T.t, S: T.S, warm: !!q.warm };
}
/* ---- three darts */
const DSIG = [0.062, 0.040, 0.026, 0.016];
export function dartTurn(u, i, t0, r, game, q = {}) {
  const xc = P.ocheX(u), s = P.spot(u, i), k = q.k || 1, sk = q.skill || 0, T = track(), lane = xc - 0.35; T.begin(t0, s.sit ? s.off[0] : [s.x, s.z]); T.go([...(s.sit ? s.off.slice(1) : s.off), [lane + 0.1, 35.2], [xc + 0.12, P.DSTAND]]); T.be('stand', T.t + 0.3, { yaw: 0 });
  const darts = [], h = hand('dart-throw', DART_AWAY, k), from = P.DFACE - P.DSTAND - h[2], y0 = h[1]; let last = null; for (let n = 0; n < 3; n++) { const [N, M] = G.aimFor(game.need(), game.double, sk), a = G.bed(N, M), fly = G.throwDart({ aim: [a[0] + DSIG[sk] * normal(r), a[1] + DSIG[sk] * normal(r)], power: 0.5 + 0.02 * normal(r), from, y0 }), sc = fly.on ? G.dartScore(fly.h, fly.v) : { n: 0, m: 0, p: 0 }, R = T.t + DART_AWAY; T.be('dart-throw', T.t + DART_DUR + 0.35 + 0.9 * r(), { yaw: 0 }); last = game.add(sc); darts.push({ R, fly, s: sc, land: R + fly.T, roll: r() * 6 }); if (last.end) break; }
  const p = last.bust ? 0 : darts.reduce((a, d) => a + d.s.p, 0); T.be(last.win ? 'dance' : p >= 60 ? 'cheer' : last.bust ? 'no' : 'stand', T.t + (last.win ? 3 : p >= 60 || last.bust ? 1.4 : 0.5), { yaw: 0 }); T.go([[xc, 38.12]]); const got = T.t + 1.6; T.be('reach', T.t + 2.1, { yaw: 0 }); T.go([[lane - 0.15, 36.9], [lane - 0.15, P.OCHE - 0.1]]); const line = T.t; T.go([[lane - 0.15, 35.4], ...P.rev(s.off), ...(s.sit ? [] : [[s.x, s.z]])]);
  return { kind: 'darts', u, who: i, k, t0, gate: darts[0].R, R: darts[0].R, darts, points: p, bust: last.bust, win: last.win, land: darts[darts.length - 1].land, got, line, out: line, t1: T.t, S: T.S };
}
export const namesFor = (n, r) => { const names = [], used = new Set(); for (let i = 0; i < n; i++) { let k; do k = Math.floor(r() * FIRST.length); while (used.has(k)); used.add(k); names.push(FIRST[k]); } return names; };
export const dartRules = (n, skill) => n >= 5 ? { high: true } : n <= 2 ? { start: 501, double: skill.every(s => s >= 2) } : { start: 301 };

/* ---- one party's half hour */
export function makeSession(v) {
  const r = mul(v.seed ^ 0x0a8e51), n = v.size, u = v.unit, axe = P.isAxe(u), kids = v.kids || [], names = namesFor(n, r), skill = names.map((_, i) => { const q = r(); return kids[i] ? (q < 0.8 ? 0 : 1) : q < 0.3 ? 0 : q < 0.68 ? 1 : q < 0.93 ? 2 : 3; }), k = i => ((v.tall && v.tall[i]) || 1.72) / 1.79;
  const S = { v, u, axe, names, skill, turns: [], games: [], people: [], refused: axe && kids.some(Boolean) }, last = v.end - 34, win = axe ? windowFor(u, v.start, v.end) : null; let t = v.start + 14 + 8 * r();
  if (!S.refused && axe) {
    const back = Array(n).fill(0); let warm = n * (n < 4 ? 2 : 1), game = null, g = -1, gate = t;
    for (let guard = 0; guard < 400; guard++) { if (!warm && (!game || game.over)) { if (game) { gate += 26 + 14 * r(); } if (last - gate < n * 90) break; game = new G.AxeGame(names); g++; S.games.push({ from: gate, game: g, to: null, whole: false }); }
      const who = warm ? (warm - 1) % n : game.turn, sk = skill[who], called = !warm && G.CALLED.includes(game.round) && sk > 0 && r() < 0.3 + 0.15 * sk, seed = Math.floor(r() * 4e9), at = Math.max(gate, back[who] + 5); let T = axeTurn(u, who, at, mul(seed), { skill: sk, k: k(who), called, warm: !!warm }); if (win && T.out > win.a - 1 && T.t0 < win.b) T = axeTurn(u, who, Math.max(win.b + 3, at), mul(seed), { skill: sk, k: k(who), called, warm: !!warm }); if (T.t1 > last) break;
      T.game = warm ? -1 : g; S.turns.push(T); back[who] = T.t1; gate = T.out + 0.5 + 1.2 * r(); if (warm) warm--; else { game.add(T.points); if (game.over) { const q = S.games[g]; q.to = T.land; q.whole = true; } } }
  } else if (!S.refused) {
    let game = null, g = -1; const rules = dartRules(n, skill);
    for (let guard = 0; guard < 400; guard++) { if (!game || game.over) { if (game) t += 22 + 14 * r(); if (last - t < n * 70) break; game = new G.DartGame(names, rules); g++; S.games.push({ from: t, game: g, to: null, whole: false, rules }); }
      const who = game.turn, keep = [game.left.slice(), game.turn]; const T = dartTurn(u, who, t, r, game, { skill: skill[who], k: k(who) }); if (T.t1 > last) { void keep; break; } T.game = g; S.turns.push(T); t = T.t1 - 0.6 + 0.8 * r(); if (n === 1) t = T.t1 + 1; if (game.over) { const q = S.games[g]; q.to = T.land; q.whole = true; } }
  }
  // the last turn whose person is up by t (−1 none)
  S.at = q => { const L = S.turns; let lo = -1, hi = L.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (L[m].t0 <= q) lo = m; else hi = m - 1; } return lo; };
  S.card = q => cardAt(S, q); S.person = i => S.people[i] ??= person(S, i); return S;
}
// the score as it stands at t, played again from the throws of that game (kept until the next one lands)
export function cardAt(S, t) {
  let n = -1, key = 0; const i = S.at(t); if (i >= 0) { n = i; const T = S.turns[i]; key = T.kind === 'axe' ? (T.land <= t ? 1 : 0) : T.darts.filter(d => d.land <= t).length; } let g = 0; for (const q of S.games) if (q.from <= t + 6) g = q.game; const id = `${n}|${key}|${g}`; if (S._c && S._c.id === id) return S._c;
  const R = S.games[g] && S.games[g].rules, M = S.axe ? new G.AxeGame(S.names) : new G.DartGame(S.names, R || S.rules || {}); let last = null; for (let j = 0; j <= n; j++) { const T = S.turns[j]; if (T.kind === 'axe') { if (T.land > t) continue; last = T; if (T.game === g) M.add(T.points); } else for (const d of T.darts) { if (d.land > t) continue; last = T; if (T.game === g) M.add(d.s); } } return S._c = { id, M, n, game: g, last };
}

/* ---- one person's whole visit */
function person(S, i) {
  const { v, u, axe } = S, r = mul(v.seed + 7919 * (i + 1)), T = track(), s = P.spot(u, i), mine = S.turns.filter(q => q.who === i), quick = v.start - v.from < 200, prop = {}; T.begin(v.from + i * 1.7, [38.6 + 0.28 * ((i % 3) - 1), 13.6 - 0.1 * (i % 2)]);
  /* in: the desk, the paper to sign, then the briefing (axes) or a seat in the lounge (darts) */
  T.go(P.toDesk(u, i)); const served = Math.max(T.t + 3, v.from + (quick ? 24 : 40 + 45 * r()) + i * 3); T.be(i ? ['talk', 'stand', 'fold'][Math.floor(r() * 3)] : 'talk', served - 4, { yaw: 0 }); T.be('reach', served, { yaw: 0 }); T.go(P.deskOut(u, i));
  const lounge = (c, until) => { const q = P.sofa(c, i); T.go([[37.9, 15.6], [37.9, q.in[0][1]], ...q.in]); T.jump([q.x, q.z]); sitting(T, q, until, r, prop); T.jump(q.in[1]); return [q.in[0], [37.9, q.in[0][1]], [37.9, 15.6]]; };
  if (S.refused) { const out = lounge(u, v.end - 60); T.go([...out, [38.6, 15.4]]); T.be('stand', Math.min(v.to, T.t + 2), { yaw: Math.PI }); return T.S; }     // (a child in the party: they are never sent to an axe lane, whatever the ticket says)
  const seatIn = [...P.rev(s.off), ...(s.sit ? [] : [[s.x, s.z]])];
  if (axe) { T.go(P.toBrief(u, i)); const way = [...P.briefToLane(u, i), ...seatIn], leave = Math.max(T.t, v.start + 3 + i * 1.3 - P.len([P.brief(u, i), ...way]) / V), from = briefFrom(v); T.be('talk', Math.min(leave, from), { yaw: 1.2 * (r() - 0.5) + Math.PI }); while (T.t < leave - 0.1) T.be(['stand', 'fold', 'stand', 'yes'][Math.floor(r() * 4)], Math.min(leave, T.t + 5 + 9 * r()), { yaw: Math.atan2(P.BRIEF.coach[0] - T.at[0], P.BRIEF.coach[1] - T.at[1]) }); T.go(way); }
  else { const way = [...P.houseToDarts(u), ...seatIn], q = P.sofa(u - P.AXES, i), l = P.len([q.in[1], q.in[0], [37.9, q.in[0][1]], [37.9, 15.6], ...way]) / V, leave = v.start + 3 + i * 1.3 - l; if (leave - T.t > 40) { const out = lounge(u - P.AXES, leave); T.go([...out, ...way]); } else T.go(way); }
  /* the lane: my throws; in between a seat or the rail, a drink from the bar, a cheer for a good one */
  const sitDown = () => { if (s.sit) T.jump([s.x, s.z]); }, up = () => { if (s.sit) T.jump(s.off[0]); }, wait = until => (s.sit ? sitting : standing)(T, s, until, r, prop); let trips = 0;
  const idle = until => { sitDown(); while (T.t < until - 0.05) { const gap = until - T.t, way = P.barWay(u), there = P.len([s.off[0], ...s.off.slice(1), ...way]) / V;
    if (gap > 2 * there + 16 && trips < 1 && T.t > v.start + 120 && Math.floor((T.t - v.start) / 150) % v.size === i) { trips++; up(); T.go([...(s.sit ? s.off.slice(1) : s.off), ...way]); T.be('talk', T.t + 4 + 4 * r(), { yaw: axe ? 0 : Math.PI }); T.be('reach', T.t + 3, { yaw: axe ? 0 : Math.PI }); prop.what = r() < 0.75 ? 'cup' : 'box'; prop.till = T.t + 200; T.go([...P.rev(way).slice(1), ...P.rev(s.off), ...(s.sit ? [] : [[s.x, s.z]])], { prop: prop.what }); sitDown(); continue; }
    const good = !s.sit && S.turns.find(q => q.who !== i && (axe ? q.points >= 6 : q.points >= 60 || q.win) && q.land > T.t && q.land + 3 < until); if (good) { wait(good.land + 0.3); T.be('cheer', T.t + 2.2, { yaw: s.yaw }); continue; } wait(until); } };
  for (const q of mine) { idle(q.t0); up(); T.S.push(...q.S); T.begin(q.t1, s.sit ? s.off[0] : [s.x, s.z]); }
  /* home */
  idle(Math.max(T.t, v.end - 27 + i * 1.3)); up(); T.go([...(s.sit ? s.off.slice(1) : s.off), ...P.homeWay(u), [38.6 + 0.2 * (i % 3), 15.4]]); T.be('stand', Math.min(v.to, T.t + 2), { yaw: Math.PI }); return T.S;
}
export const briefFrom = v => v.start - Math.min(200, (v.start - v.from) * 0.55);
