// THE THREE HOSTS, by the clock: each has two bays (plan.js, PAIRS). They put the headsets on, explain, keep an eye on the screens, clean every headset that was worn before the next party has it.
// Pure: a host's twenty minutes are worked out from the parties of that twenty minutes and nothing else, begin and end at the same place, so any second can be asked for.
import * as P from './plan.js'; import { track, look } from './sessions.js'; import { mul } from './games.js';
const HP = Math.PI / 2, keep = new Map();
export function hostTrack(k, s, list) {      // list: the sessions of its two bays that begin at s
  const T = track(), [b0, b1] = P.PAIRS[k], r = mul(s + k * 7001), A = (b, f, l) => P.at(b, f, l), jobs = []; let at = b0; T.begin(s, P.home(b0), P.fwd(b0));
  for (const S of list) { for (const f of S.fits) jobs.push({ a: f.S[0].a, b: f.done, bay: S.b, S: f.S }); const c = S.clean; jobs.push({ a: c[0].a, b: c[c.length - 1].b, bay: S.b, wipe: c }); } jobs.sort((x, y) => x.a - y.a);
  const inn = b => [A(b, P.F.walk, -0.9), A(b, P.F.walk, 0.38), A(b, ...P.D)], away = b => [A(b, P.F.walk, 0.38), A(b, P.F.walk, -0.9), P.home(b)], other = b => b === b0 ? b1 : b0, move = b => P.between(at, b).concat([P.home(b)]);
  const idle = until => { while (T.t < until - 1e-6) { const w = r(), y = P.fwd(at); if (w < 0.3 && until - T.t > 60) { T.go(move(other(at))); at = other(at); } T.be(['fold', 'stand', 'fold', 'talk', 'think'][Math.floor(5 * r())], Math.min(until, T.t + 9 + 16 * r()), { yaw: y + side(at) * 0.5 * (r() - 0.2) }); } }, side = b => P.west(b) ? -1 : 1;
  let inside = null; for (const j of jobs) {
    if (inside === j.bay && j.a - T.t < 1) { /* already at the hooks */ } else { if (inside !== null) { T.go(away(inside)); at = inside; inside = null; } const need = () => P.len([T.at, ...(at === j.bay ? [] : move(j.bay)), ...inn(j.bay)]) / P.V; idle(j.a - need() - (at === j.bay ? 0 : 0.2)); if (at !== j.bay) { T.go(move(j.bay)); at = j.bay; } T.be('stand', j.a - P.len([T.at, ...inn(j.bay)]) / P.V, { yaw: P.fwd(at) }); T.go(inn(j.bay)); inside = j.bay; }
    if (j.S) { T.be('stand', j.a, { yaw: 0 }); T.S.push(...j.S); const l = j.S[j.S.length - 1]; T.begin(j.b, l.pts[l.pts.length - 1], 0); } else { T.be('stand', j.a, { yaw: 0 }); for (const c of j.wipe) T.be('reach', c.b, { yaw: 0 }); }
  }
  if (inside !== null) { T.go(away(inside)); at = inside; } const last = s + P.SLOT - (at === b0 ? 0 : P.len([P.home(at), ...move(b0)]) / P.V); idle2(T, last, r, at); if (at !== b0) T.go(move(b0)); T.be('stand', s + P.SLOT, { yaw: P.fwd(b0) }); return T.S;
}
const idle2 = (T, until, r, b) => { while (T.t < until - 1e-6) T.be(['fold', 'stand', 'fold', 'think'][Math.floor(4 * r())], Math.min(until, T.t + 9 + 16 * r()), { yaw: P.fwd(b) }); };
// where host k is at t; sessionsAt(k, s) → the sessions of its bays that begin at second s
export function host(k, t, o, sessionsAt) { const s = Math.floor(t / P.SLOT) * P.SLOT, L = sessionsAt(k, s), key = k + '|' + s + '|' + L.map(S => S.v.id).join(); let T = keep.get(key); if (!T) { if (keep.size > 40) keep.delete(keep.keys().next().value); keep.set(key, T = hostTrack(k, s, L)); } return look(T, t, o); }
