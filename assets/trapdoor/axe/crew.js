// THE CREW'S OWN CLOCK: when a lane gets a new board, and where the board man and the safety coach are. Functions of the second alone. Pure.
// Every lane has the middle block of its target changed once in an hour and a half, always at the same minutes, so the parties' throws are planned round it (sessions.js).
import * as P from './plan.js';
export const SWAP = { off: 38, on: 60, done: 84, len: 97 };                     // seconds after he comes through the gate: the old block out, the new one in, screwed down, gate shut
const SLOT = 1800, EVERY = 3, startOf = (u, k) => k * SLOT + (u < 3 ? 600 : 1080), due = (u, k) => ((k + u) % EVERY + EVERY) % EVERY === 0;
export const windowFor = (u, from, to) => { for (let k = Math.floor(from / SLOT) - 1; k <= Math.ceil(to / SLOT); k++) if (due(u, k)) { const a = startOf(u, k); if (a + SWAP.len > from && a < to) return { u, k, a, b: a + SWAP.len }; } return null; };
// the last change of lane u's block at second t → { a, on: when the new one went in }
export const lastSwap = (u, t) => { let k = Math.floor(t / SLOT); while (!(due(u, k) && startOf(u, k) + SWAP.on <= t)) k--; const a = startOf(u, k); return { u, k, a, on: a + SWAP.on, off: a + SWAP.off }; };
export const swapNow = (u, t) => { const w = windowFor(u, t, t + 0.01); return w && t >= w.a && t < w.b ? { ...w, s: t - w.a } : null; };
const day = (() => { const L = []; for (let k = 0; k < 48; k++) for (let u = 0; u < P.AXES; u++) if (due(u, k)) L.push({ u, a: startOf(u, k) }); return L.sort((a, b) => a.a - b.a); })();
const walk = (o, p, d, v, base = 0) => { const q = P.along(p, d), A = p[q[2] - 1], B = p[q[2]]; o.x = q[0]; o.z = q[1]; o.yaw = Math.atan2(B[0] - A[0], B[1] - A[1]); o.d = base + d; void v; return o; };
const BENCHWORK = [['reach', 'planing a new block for a target'], ['reach', 'painting rings on a new block'], ['think', 'writing up which boards were changed'], ['reach', 'filing the edge of a hatchet']];
// the board man: at his bench, and off to a lane when its block is due. skip(u, a): that change is put off (Jack is throwing there)
export function boardMan(t, o = {}, skip = null) {
  o.y = 0; o.prop = null; o.since = 0; o.d = 0; o.carry = false;
  for (const w of day) { if (w.a - 60 > t) break; const path = [P.BENCH, ...P.shopWay(w.u)], l = P.len(path), go = w.a - l / 1.25, zc = P.laneZ(w.u), at = [P.FACE + 0.6, zc], into = [path[path.length - 1], [P.GATE, zc], at], li = P.len(into), end = w.a + SWAP.done + li / 1.3 + l / 1.25; if (t < go || t >= end) continue; if (skip && skip(w.u, w.a)) continue;
    const s = t - w.a; o.lane = w.u; if (s < 0) { walk(o, path, (t - go) * 1.25); o.pose = 'carry'; o.carry = 'new'; o.task = `taking a new block to lane ${w.u + 1}`; return o; }
    if (s < li / 1.3) { walk(o, into, s * 1.3, 0, l); o.pose = 'carry'; o.carry = 'new'; o.task = `changing the board on lane ${w.u + 1}`; return o; }
    if (s < SWAP.done) { [o.x, o.z] = at; o.yaw = P.WEST; const q = s - li / 1.3; o.since = q; o.pose = s < SWAP.off ? 'reach' : s < SWAP.off + 9 ? 'crouch' : s < SWAP.on - 6 ? 'think' : 'reach'; o.task = s < SWAP.off ? 'taking out the split block' : s < SWAP.on ? 'setting the new block in' : 'screwing it down'; return o; }
    const b = t - w.a - SWAP.done, back = P.rev(into); if (b < li / 1.3) { walk(o, back, b * 1.3); } else walk(o, P.rev(path), Math.min(l, (b - li / 1.3) * 1.25), 0, li); o.pose = 'carry'; o.carry = 'old'; o.task = 'taking the old block back to the shop'; return o; }
  const n = Math.floor(t / 75), [pose, task] = BENCHWORK[((n % 4) + 4) % 4]; [o.x, o.z] = P.BENCH; o.yaw = 0; o.pose = pose; o.since = t % 75; o.task = task; return o;
}
// the safety coach: always by the briefing board; talking and showing it when the next parties are there. starts: the starts of the axe parties that are in
export function safetyCoach(t, o, starts) { const b = starts.find(q => t > q[0] - 5 && t < q[1]); [o.x, o.z] = P.BRIEF.coach; o.y = 0; o.d = 0; o.prop = null; o.since = 0; o.yaw = 0; if (!b) { o.pose = 'fold'; o.task = 'by the briefing board'; return true; } const k = Math.floor((t - b[0]) / 11) % 5; o.pose = ['talk', 'aim', 'talk', 'point', 'yes'][Math.max(0, k)]; o.since = (t - b[0]) % 11; o.yaw = [0, 0.25, -0.25, 0.1, 0][Math.max(0, k)]; o.task = 'the safety briefing: one thrower at a time, both feet behind the line, nobody fetches till the lane is clear'; return true; }
