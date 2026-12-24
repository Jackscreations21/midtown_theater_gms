// THE ROUTES: every hold on the walls, set by a seed so that they never change, in colours; and the BETA of each route: which hand or foot goes to which hold, one after
// another, worked out for a body of a given height. No three.js.
import { LANES, FACES, rng, clamp, lerp } from './plan.js';
export const COLOURS = { yellow: '#f2c230', green: '#3fae5a', blue: '#2f7fe0', red: '#e0403a', pink: '#ee5fa7', orange: '#f07f2a', purple: '#8a55d0', white: '#e9e6dc', teal: '#1fb5ad', black: '#2a2c30' };
// [line, colour, grade, how hard 0…1, name]
const SET = [
  [0, 'yellow', '5.4', 0.04, 'Stage Door'], [0, 'teal', '5.7', 0.26, 'Box Office'], [1, 'green', '5.5', 0.1, 'Quick Change'], [1, 'orange', '5.8', 0.34, 'Tightrope'], [2, 'blue', '5.8', 0.38, 'The Prow'], [2, 'pink', '5.10a', 0.55, 'Paper Moon'],
  [3, 'yellow', '5.6', 0.18, 'Ghost Light'], [3, 'red', '5.9', 0.46, 'Prompt Corner'], [4, 'green', '5.9', 0.48, 'Slow Fade'], [4, 'purple', '5.10c', 0.64, 'Safety Curtain'], [5, 'orange', '5.10b', 0.6, 'Fly Tower'], [5, 'white', '5.11b', 0.78, 'Loose Batten'],
  [6, 'blue', '5.10d', 0.7, 'The Overhang'], [6, 'pink', '5.12a', 0.94, 'Dead Hang'], [7, 'teal', '5.9', 0.44, 'Second Balcony'], [7, 'red', '5.11a', 0.74, 'Standing Room'],
  [8, 'green', 'V0', 0.12, 'Trunk'], [8, 'purple', 'V2', 0.45, 'Hat Box'], [9, 'yellow', 'V0', 0.08, 'Ladder'], [9, 'red', 'V1', 0.3, 'Coat Check'], [10, 'blue', 'V3', 0.6, 'Trapdoor'], [10, 'white', 'V5', 0.86, 'Blackout'], [11, 'orange', 'V1', 0.28, 'Pulley'], [11, 'pink', 'V4', 0.74, 'Counterweight']];
// a hold: { u, v, face, kind: jug | edge | sloper | pinch | pocket | chip, r (its size), spin, c, route } ; the hard ones are small
const KINDS = g => g < 0.2 ? [['jug', 6], ['pocket', 1]] : g < 0.45 ? [['jug', 3], ['edge', 2], ['pocket', 2], ['pinch', 1]] : g < 0.7 ? [['jug', 1], ['edge', 3], ['pinch', 2], ['sloper', 2]] : [['edge', 4], ['sloper', 3], ['pinch', 3]];
export const HOLDS = [], ROUTES = [];
const pick = (r, L) => { let s = 0; for (const [, w] of L) s += w; let x = r() * s; for (const [k, w] of L) if ((x -= w) <= 0) return k; return L[0][0]; };
const crowdOf = (face, u, v, d) => HOLDS.some(h => h.face === face && Math.hypot(h.u - u, h.v - v) < d);
function put(R, u, v, kind, r, big = 1) { const f = R.lane.face; for (let n = 0; n < 9 && crowdOf(f, u, v, kind === 'chip' ? 0.13 : 0.17); n++) { u += (n & 1 ? -1 : 1) * 0.05 * (n + 1); } const h = { i: HOLDS.length, u, v, face: f, fi: FACES.indexOf(f), kind, r: big * (kind === 'chip' ? 0.042 : kind === 'edge' ? 0.07 : kind === 'jug' ? 0.09 : 0.085) * (0.9 + 0.25 * r()), spin: (r() - 0.5) * 0.7, c: R.colour, route: R.id, at: f.at(u, v), n: f.normal(u, v) }; HOLDS.push(h); return h; }
SET.forEach(([ln, colour, grade, hard, name], id) => {
  const lane = LANES[ln], r = rng(7001 + id * 97), rope = lane.kind === 'rope', side = id & 1 ? 1 : -1, R = { id, lane, colour, grade, hard, name, hands: [], feet: [], rope }; ROUTES.push(R);
  const top = rope ? 7.06 : 3.86, y0 = rope ? 1.32 : 1.5, step = lerp(0.35, 0.5, hard), n = Math.round((top - y0) / step), s = (top - y0) / n; let c = lane.u + side * 0.08, w = r() * 6;
  // the hands' holds: left and right by turns, the middle of them wandering
  for (let k = 0; k <= n; k++) { const v = y0 + s * k + (k && k < n ? (r() - 0.5) * 0.08 : 0), sw = lane.u + side * 0.05 + 0.15 * Math.sin(w + k * 0.55), L = (k & 1 ? 1 : -1) * lerp(0.19, 0.15, hard); c = clamp(sw + L, lane.u - 0.4, lane.u + 0.4); const first = k < 2, last = k === n; R.hands.push(put(R, last ? lane.u + side * 0.1 : c, v, first || last ? 'jug' : pick(r, KINDS(hard)), r, last ? 1.25 : first ? 1.05 : lerp(1.08, 0.82, hard))); }
  // the feet's: low ones to start, chips between
  for (const [du, v] of [[-0.17, 0.42], [0.16, 0.58], [-0.12, 0.84], [0.15, 1.06]]) R.feet.push(put(R, lane.u + side * 0.05 + du, v, 'chip', r, 1.15)); for (let v = y0 + 0.2, k = 0; v < top - 0.75; v += lerp(0.44, 0.8, hard), k++) R.feet.push(put(R, clamp(lane.u + side * 0.05 + (k & 1 ? 0.24 : -0.24), lane.u - 0.42, lane.u + 0.42), v, 'chip', r, lerp(1.1, 0.85, hard)));
});
export const FINISH = R => R.hands[R.hands.length - 1];
// what a hold costs the fingers, 0 (a jug) to 1; how steep the wall is there: under 0 a slab, over 0 an overhang
export const BITE = { jug: 0.1, pocket: 0.4, edge: 0.62, pinch: 0.66, sloper: 0.82, chip: 1 };
export const steep = h => -h.n[1];
export const costOf = h => clamp(0.12 + BITE[h.kind] * 0.55 + Math.max(-0.12, steep(h) * 0.9), 0.05, 1.5);

/* ---------------------------------------------------------------- the beta. Limbs: 0 left hand, 1 right hand, 2 left foot, 3 right foot. He faces the wall: his left is where?
   On the ropes' wall (he looks at −z) his right hand is towards +x … he faces −z with x east: right = east. So +u is right on the ropes and the north boulder; on the east wall
   (he looks at +x) his right is +z, which is +u as well. */
const M_ = (limb, to, base) => ({ limb, to, base });
const betas = new Map();
export function beta(R, tall) {
  const H = Math.round(clamp(tall, 1.0, 1.95) * 20) / 20, key = R.id + '|' + H; let B = betas.get(key); if (B) return B; const h = H * 0.93, f = R.lane.face, y0 = R.lane.y, moves = [], hand = [null, null], foot = [null, null], L = R.hands, all = [...R.feet, ...R.hands], smear = (u, v) => ({ u, v, face: f, kind: 'smear', r: 0, at: f.at(u, v), n: f.normal(u, v), smear: true });
  const a = L[0].u <= L[1].u ? 0 : 1; hand[a] = 0; hand[1 - a] = 1; const go = (limb, to, base) => { moves.push(M_(limb, to, base)); }; go(a, L[0], 1.1); go(1 - a, L[1], 1.1);
  const stepUp = low => { // the lower foot goes up to something good under the hands
    const hy = Math.min(L[hand[0]].v, L[hand[1]].v), k = foot[0] && foot[1] ? (foot[0].v <= foot[1].v ? 0 : 1) : foot[0] ? 1 : 0, now = foot[k] ? foot[k].v : y0, want = Math.min(hy - low * h, now + 0.42 * h), hu = (L[hand[0]].u + L[hand[1]].u) / 2 + (k ? 0.17 : -0.17) * h / 1.7, other = foot[1 - k]; if (want < now + 0.08) return false; let best = null, bc = 0.34; for (const q of all) { if (q.v < now + 0.08 || q.v > want + 0.13 || q === other || (other && Math.hypot(q.u - other.u, q.v - other.v) < 0.1) || (other && (k ? q.u < other.u - 0.06 : q.u > other.u + 0.06))) continue; const c = Math.abs(q.v - want) * 1.1 + Math.abs(q.u - hu) * 0.8; if (c < bc) { bc = c; best = q; } } foot[k] = best || smear(hu, want); go(2 + k, foot[k], 0.85); return true; };
  stepUp(0.55); stepUp(0.55); let guard = 0; while (guard++ < 200) {
    const k = hand[0] < hand[1] ? 0 : 1, nx = Math.max(hand[0], hand[1]) + 1; if (nx >= L.length) break; const q = L[nx], lo = Math.min(foot[0].v, foot[1].v), hi = Math.max(foot[0].v, foot[1].v);
    if (q.v - (lo * 0.4 + hi * 0.6) > 0.93 * h || Math.min(L[hand[0]].v, L[hand[1]].v) - lo > 0.76 * h) { if (stepUp(0.46)) continue; } hand[k] = nx; go(k, q, 1.15 + 0.3 * R.hard); }
  for (let i = 0; i < 2; i++) stepUp(0.5); { const k = hand[0] < hand[1] ? 0 : 1; go(k, { ...FINISH(R), u: FINISH(R).u + (k ? 0.06 : -0.06), at: f.at(FINISH(R).u + (k ? 0.06 : -0.06), FINISH(R).v), last: true }, 1.0); }
  B = { R, H, moves }; betas.set(key, B); return B;
}
