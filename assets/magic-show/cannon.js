/* NUMBER 9: THE SHORT WAY ACROSS  (assets/magic-show/cannon.js). BUILDERS ONLY. Ren, to `brink`: 126 a minute, a bar 1.905 s, a phrase 15.238. Into the barrel feet first, in full view; his hand out of it; and
   while it is still level he slides off through the breech on to the small platform, goes down, along, and up by the third trap behind the paper. What is fired is smoke and a bang. X: as act1.js. */
import { F, toward } from './track.js'; import * as PLAN from './plan.js';
const PI = Math.PI, D2 = PLAN.DIM.deck2.y, Z = 6.4, BORE = 0.93;
export function shortWay(X) {
  const { P, e, c } = X, S = 'fa-09', t = (k, d = 0) => c(S, k, d), { ren, nell, otis } = P;
  const { c5, c6, c7, c8 } = P; X.own('target', S, 0.1, ['c5', 'c6']); X.own('cannon', S, 1.6, ['c7', 'c8']); c5.to(c5.T + 0.2, 10.4, 8.3, { at: 1, v: 2.1 }); c6.to(c6.T + 0.5, 11.2, 8.9, { at: 1, v: 2.1 }); c7.to(c7.T + 0.2, -9.9, 5.0, { at: 1, v: 2.2 }); c8.to(c8.T + 0.4, -8.9, 4.8, { at: 1, v: 2.2 });
  // ---- before the cloth, a phrase: he loosens up, and looks along his thumb at where he means to land
  ren.to(e(S, -4), -1.2, 2.3, { f: PI, front: 4.1, v: 1.9 }); ren.do(ren.T, 'talk-excited').do(e(S, 5.7), 'strut', null, { rate: 1.05 }).do(e(S, 9.5), 'fa-point-high', [5, 2.5, 7]).do(e(S, 12.4), 'fa-cuff-high').do(t('cloth', 0.2), 'fa-ask-both');
  // ---- what they are: a cannon, and a drum with paper on it
  nell.to(e(S, 10), -2.3, 5.2, { f: F(-40), behind: 4.75, v: 1.8 }); otis.to(e(S, 12), 6.3, 7.9, { f: F(60), behind: 4.75, v: 1.8 });
  nell.along(t('show'), [[-2.0, 0, 7.6], [1.9, 0, 7.7], [2.3, 0, 5.4]], { f: F(70), v: 1.2 }); nell.do(nell.T, 'fa-ask-both', [0, 1.2, Z]).do(nell.T + 3, 'idle', 'ren');
  otis.along(t('show', 1), [[5.0, 0, 7.75]], { f: F(20), v: 1.1 }); otis.hand(otis.T + 0.2, otis.T + 1.3, 'R', [4.9, 1.4, 8.33], { ease: 0.3 }); otis.along(otis.T + 1.8, [[6.2, 0, 8.0], [6.3, 0, 10.0], [3.2, 0, 10.0], [3.1, 0, 7.7]], { f: PI, v: 1.35 }); otis.do(otis.T, 'fa-ta', null, { k: 0.5 }).do(otis.T + 3, 'idle', 'ren');
  // ---- in he goes: a foot on the carriage, and down the barrel feet first
  ren.to(t('cloth', 5.5), 2.3, 4.6, { f: 0, v: 1.2 }); ren.do(ren.T, 'fa-cuff-high').do(t('show', 9), 'fa-ask', 'otis').do(t('show', 14), 'fa-step', null, { rate: 1.05 }).do(t('climb', -3), 'idle'); ren.along(t('climb', -2.4), [[1.95, 0, 5.75]], { f: 0, v: 1.1 }); ren.do(t('climb', -0.2), 'fa-stoop', null, { k: 0.5 }); ren.move(t('climb'), 1.3, [1.8, 0.55, 6.1], F(-60)); ren.do(t('climb', 1.2), 'fa-lie', null, { k: 1.5 }); ren.move(t('climb', 1.3), 1.9, [1.15, BORE, Z], -PI / 2); ren.move(t('climb', 3.4), 3.4, [-0.62, BORE, Z], -PI / 2);
  ren.hand(t('inside', 0.2), t('wave', -0.1), 'R', E => [1.48, 1.28 + 0.07 * Math.sin((E - t('inside')) * 7), Z - 0.1], { ease: 0.5 });
  // ---- while it is level: out by the breech on to the platform, and away
  ren.do(t('wave', 0.2), 'fa-crouch', null, { k: 1.0 }); ren.move(t('wave', 0.3), 1.3, [0, -0.75, Z], F(-90)); ren.ride(t('wave', 1.65), t('wave', 3.55), 'T1bobbin'); ren.do(t('wave', 3.4), 'idle'); ren.along(t('wave', 3.7), [[1.1, D2, 7.35], [3.4, D2, 7.9], [4.75, D2, 8.85]], { f: PI, v: 1.9 }); ren.ride(t('bang', -7.45), t('bang', -4.1), 'T3'); ren.do(t('bang', -3.9), 'fa-crouch', null, { k: 0.8 });
  // ---- aimed, and lit, and lit again
  nell.to(t('wave', -2), -1.9, 5.3, { f: F(-60), v: 1.5 }); nell.do(t('tilt', -0.6), 'fa-raise', [1, 2, Z], { k: 1 }).do(t('tilted'), 'fa-ask', 'otis').do(t('tilted', 3.5), 'fa-small', [0, 1.2, Z]); otis.along(t('tilt'), [[3.0, 0, 7.5], [2.6, 0, 5.2], [-0.4, 0, 4.9]], { f: F(-30), v: 1.0 }); otis.do(otis.T, 'fa-count', [-1, 1, Z]).do(t('fuse', -3), 'shrug', 'nell');
  nell.along(t('fuse', -1.6), [[-1.75, 0, 6.1]], { f: F(-90), v: 0.8 }); nell.do(t('fuse', -0.3), 'fa-rod', [-1.2, 1.1, Z], { k: 0.4 }); otis.along(t('fuse', 1.2), [[-3.6, 0, 4.4]], { f: F(-80), v: 2.0 }); otis.do(otis.T, 'nervous', [0, 1.3, Z]); nell.along(t('fuse', 3.4), [[-2.6, 0, 5.4], [-4.1, 0, 5.3]], { f: F(-70), v: 2.1 }); nell.do(nell.T, 'collar', null, { k: 0.4 }).do(t('bang', -5.6), 'fa-listen-far', [0, 1.3, Z]).do(t('bang', -2.6), 'nervous', [0, 1.3, Z]); otis.do(t('bang', -4), 'collar', null, { k: 0.4 });
  // ---- through the paper on the bang
  ren.do(t('bang', 0.15), 'fa-silhouette-fist', null, { k: 0.18 }); ren.along(t('bang', 0.32), [[4.75, 0.12, 8.2], [4.75, 0, 7.3]], { f: PI, v: 2.1 }); ren.do(t('ta', -0.3), 'fa-ta', null, { k: 0.3 }); for (const p of [nell, otis]) p.do(t('bang', 1.2), 'clap', 'ren');
  ren.along(t('ta', 2.6), [[3.2, 0, 4.8], [0.4, 0, 2.6]], { f: PI, v: 1.9 }); ren.do(ren.T, 'fa-bow-big').do(ren.T + 3.4, 'strut', null, { rate: 1.05 }).do(t('button', -0.12), 'fa-ta', null, { k: 0.2 }); ren.to(t('end', 0.6), 8.6, 2.1, { front: 4.1, v: 1.7 }); nell.to(t('end', 3), -8.6, 5.2, { v: 1.6 }); otis.to(t('end', 3.4), -8.9, 4.85, { at: 1, v: 1.6 });
  X.own('target', 'fa-10', 1, ['c5', 'c6']); X.own('cannon', 'fa-10', 0.5, ['c7', 'c8']); c5.to(c5.T + 0.3, -9.1, 8.4, { at: 1 }); c6.to(c6.T + 0.6, -9.3, 9.0, { at: 1 }); c7.to(c7.T + 0.3, -9.9, 5.0, { at: 1, v: 1.8 }); c8.to(c8.T + 0.6, -8.9, 4.8, { at: 1, v: 1.8 });
  void toward;
}
