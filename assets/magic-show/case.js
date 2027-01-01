/* THE CASE AND THE TEN BLADES  (assets/magic-show/case.js). BUILDERS ONLY. caseOf(): Ren into the case, the ten in, the front open, the ten out, and up he comes; by the cues in, wave, shut, blade1…, open, shut2,
   out1…, lid, end of whatever number it is. fullHouse(): number 5, Cass and Ren, to `swagger`: 112 a minute, a bar 2.143 s, a card every two bars. X: as act1.js. */
import { F, toward } from './track.js'; import * as PLAN from './plan.js';
const PI = Math.PI, TB = PLAN.PLACE.tableHome, CX = -0.86;
export function caseOf(X, s) {
  const { EV, P, c } = X, { ren, nell, otis } = P;
  ren.along(c(s, 'in', -1.5), [[0.1, 0, TB[1] - 0.75]], { f: PI }); ren.do(ren.T, 'sit', null, { k: 1 }); ren.move(ren.T, 1.3, [0.1, 0.0, TB[1] - 0.34], PI); ren.sit.push([ren.T - 1.2, c(s, 'in', 8), 0.62]); ren.do(ren.T + 1.2, 'fa-fold', null, { k: 2.6 }); ren.move(ren.T + 1.2, 3.0, [CX, 0.608, TB[1]], -PI / 2); ren.hand(c(s, 'wave'), c(s, 'wave', 4.5), 'R', [-0.35, 1.22, TB[1] - 0.42], { f: [0, 1, 0.2] }); ren.ride(c(s, 'shut', 1), c(s, 'lid', 1.0), 'bed');
  for (let i = 1; i <= 10; i++) { const p = i % 2 ? nell : otis; for (const k of ['blade' + i, 'out' + i]) { const T = c(s, k), h = E => { const q = EV.piece('blade' + i, E), v = PLAN.SLOTS[i - 1].dir; return [q.x - v[0] * 0.5, q.y - v[1] * 0.5, q.z - v[2] * 0.5]; }; p.hand(T - 2.0, T + (k[0] === 'o' ? 1.2 : 0.2), i % 2 ? 'R' : 'L', h, { ease: 0.5, k: 1 }); } }
  nell.do(c(s, 'open', -1), 'fa-ask', [0, 0.9, 6.3]).do(c(s, 'shut2', -1), 'idle'); ren.do(c(s, 'lid', 0.3), 'fa-stoop', null, { k: 1.4 }); ren.move(c(s, 'lid', 1.0), 1.8, [0.1, 0.60, TB[1]], PI); ren.do(ren.T - 0.3, 'fa-eat', [0, 1.4, -9], { k: 0.5 }).do(c(s, 'lid', 9), 'fa-ta'); ren.do(c(s, 'lid', 11), 'fa-stoop', null, { k: 0.8 }); ren.move(c(s, 'lid', 12), 1.4, [0.1, 0, TB[1] - 0.8], PI); ren.do(ren.T - 0.4, 'fa-bow-big').do(ren.T + 4, 'fa-eat'); ren.to(c(s, 'end', 6), 8.6, 2.1, {}); nell.do(c(s, 'lid', 14), 'fa-bow-big'); otis.do(c(s, 'lid', 14), 'fa-bow-big');
}
export function fullHouse(X) {
  const { P, e, c } = X, S = 'fa-05', t = (k, d = 0) => c(S, k, d), B = 15 / 7, { cass, ren, nell, otis, c4 } = P;
  X.own('rack', S, 3, ['c4']); c4.to(c4.T + 0.4, 9.2, 10.75, { at: 1, behind: 4.75 }); X.own('rack', 'fa-splice', 1, ['c4']); c4.to(c4.T + 0.4, 9.2, 10.75, { at: 1, behind: 4.75 }); nell.to(e(S, 14.3), -1.75, 6.1, { f: F(-90), skip: ['table'], v: 1.9, behind: 4.75 }); otis.to(e(S, 11), 1.75, 6.1, { f: F(90), skip: ['table'], v: 1.9, behind: 4.75 });
  // ---- before the cloth: Ren shows how small he goes, and Cass measures it
  cass.to(e(S, 0.2), -1.5, 2.2, { f: PI, front: 4.1, v: 1.9 }); ren.to(e(S, 0.9), 0.5, 2.4, { f: PI, front: 4.1, v: 1.9 }); cass.do(cass.T, 'talk', 'ren'); ren.do(ren.T, 'talk-excited'); ren.do(e(S, 4 * B), 'fa-stoop', null, { k: 0.5 }).do(e(S, 5 * B), 'fa-ta', null, { k: 0.3 }).do(e(S, 6.4 * B), 'strut', null, { rate: 0.93 }); cass.do(e(S, 4 * B), 'fa-tray', 'ren').do(e(S, 5 * B), 'shrug').do(e(S, 6.4 * B), 'fa-step', null, { rate: 0.93 }).do(t('cloth', -0.2), 'fa-ask-both', null, { k: 0.3 });
  ren.to(t('cloth', 4.8), 0, 4.95, { f: PI, v: 1.5, at: 1 }); ren.do(ren.T, 'fa-small', 'cass'); cass.to(t('cloth', 2.4), -3.0, 4.1, { f: toward(-3.0, 4.1, 0, 6.3), v: 1.5 });
  caseOf(X, S);
  // ---- he brings each one in: from one side to the other, and a snap of the fingers on every bar that one goes home
  for (let i = 1; i <= 10; i++) { const T = t('blade' + i), sd = i % 2 ? -1 : 1; cass.do(T - 1.3, 'fa-raise', [0, 1.0, 6.3], { k: 0.8 }).do(T - 0.2, 'fa-snap', [0, 1.0, 6.3], { k: 0.22 }); if (i === 4 || i === 7) cass.along(T + 0.9, [[0, 0, 3.3], [-sd * 3.0, 0, 4.1]], { f: toward(-sd * 3.0, 4.1, 0, 6.3), v: 2.0 }); }
  cass.do(t('open', -1), 'fa-ask-both', null, { k: 0.5 }).do(t('open', 3), 'shrug'); for (let i = 1; i <= 10; i += 3) cass.do(t('out' + i, -0.4), 'fa-point-high', null, { k: 0.4 }); cass.along(t('out10', 1), [[-1.9, 0, 3.0]], { f: PI, v: 1.3 }); cass.do(t('lid', -2.4), 'fa-raise', null, { k: 1.2 }).do(t('lid', -0.2), 'fa-snap', null, { k: 0.22 }).do(t('lid', 2), 'clap', 'ren').do(t('lid', 9), 'fa-bow-big').do(t('end', -0.5), 'idle'); cass.to(t('end', 0.3), -8.6, 2.0, { v: 1.7, front: 4.1 });
  nell.to(t('end', 3), -8.6, 5.2, { v: 1.6, skip: ['table'] }); otis.to(t('end', 3), 8.8, 5.9, { v: 1.6, skip: ['table'] });
}
