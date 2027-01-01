/* NUMBER 6: THE LIFT HOME, the end of the act  (assets/magic-show/lifthome.js). BUILDERS ONLY. Ren, to `brink`: 126 a minute, a bar 1.905 s, a phrase 15.238. The silk box stands beside the cage from the
   first second, drawn up, and nobody says a word about it: the car is in it already, put there behind the eye cloth. Ren goes down through the cage's floor and trap 2, along the lower deck, and up by the
   small lift through the one clear end of the box, over the bonnet and into the seat. What hangs in the cage is the figure. Nothing is behind anything but the silk. X: as act1.js. */
import { F, toward } from './track.js'; import * as PLAN from './plan.js';
const PI = Math.PI, D2 = PLAN.DIM.deck2.y;
export function liftHome(X) {
  const { EV, P, e, c, seat, back } = X, S = 'fa-06', t = (k, d = 0) => c(S, k, d), T0 = t('T0'), { ren, augustin, nell, otis, v6 } = P;
  ren.to(e(S, 0.5), -2.6, 3.6, { f: PI, front: 4.1, v: 1.9 }); ren.do(ren.T, 'talk-excited').do(t('volunteer'), 'fa-wrists', 'v6').do(t('volunteer', 9), 'fa-cuff-high', 'v6').do(t('volunteer', 12), 'talk-excited');
  seat('v6', e(S, -17), -1.5, 3.1, F(70)); v6.do(t('volunteer', 2), 'fa-wrists', 'ren').do(t('volunteer', 9), 'idle', 'ren');
  ren.along(t('in', -6), [[-4.5, 0, 5.2], [-4.5, 0.04, 5.9], [-4.5, 0.04, 6.45]], { f: PI, v: 1.2 }); ren.do(ren.T, 'fa-wrists', 'v6').do(t('locks', 5), 'talk-excited', [0, 1.4, -8]);
  v6.along(t('in', 1), [[-4.1, 0, 5.15]], { f: 0 }); v6.do(t('locks', -0.3), 'fa-rod', [-4.5, 1.2, 5.8]).do(t('locks', 12.5), 'idle', 'ren'); v6.to(t('curtain', -6), -1.2, 3.2, { f: F(-30) }); v6.do(v6.T, 'idle', [-4.5, 2.5, 6.4]).do(t('frantic'), 'nervous', [-4.5, 4.6, 6.4]).do(t('bang', 0.3), 'fa-ask', [-4.5, 1, 6.4]).do(t('reveal', 1), 'clap', 'ren'); back('v6', t('button', -5));
  // ---- the curtain round him: the floor of the cage, the trap, the ladder; along; up into the clear end of the box; over the bonnet
  ren.do(T0 + 0.3, 'fa-stoop', null, { k: 0.5 }); ren.move(T0 + 2.3, 0.55, [-4.5, 0.04, 6.12], 0); ren.do(T0 + 2.7, 'fa-ladder', null, { rate: 1.3 }); ren.move(T0 + 2.9, 3.2, [-4.5, D2, 6.12], 0); ren.do(T0 + 6.0, 'idle'); ren.along(T0 + 6.15, [[-4.5, D2, 6.7], [-3.2, D2, 7.35], [-0.9, D2, 7.35], [0, D2, 6.4]], { f: F(90), v: 2.8 }); if (ren.T > T0 + 9.35) X.notes.push(`ren: ${(ren.T - T0 - 9.35).toFixed(2)} s late for the small lift`); ren.ride(T0 + 9.35, T0 + 12.3, 'T1bobbin');
  const at = E => { const q = EV.piece('car', E); return [q.x - 0.32, q.y + 0.02, q.z + 0.1]; }, k = at(T0 + 20); ren.do(T0 + 12.4, 'fa-stoop', null, { k: 0.5 }); ren.move(T0 + 12.9, 1.3, [0.9, 0.95, 6.4], F(-90)); ren.move(T0 + 14.5, 1.3, [1.45, 0.95, 6.45], F(-90)); ren.turn(T0 + 16, F(90), 1.0); ren.do(T0 + 16.9, 'sit', null, { k: 1.2 }); ren.move(T0 + 17.1, 1.8, k, F(90)); ren.sit.push([T0 + 17.3, e('fa-intermission', 24.4), 0.47]); ren.do(ren.T, 'drive'); ren.ride(ren.T, e('fa-intermission', 24.4), 'car'); ren.do(t('reveal', 0.2), 'wave', [0, 1.4, -10]).do(t('reveal', 4), 'drive', [0, 1.4, -10]).do(t('button', -4), 'sit-wave', [0, 1.4, -10]);
  // ---- Nell has the curtain and the floor under it, Otis the clock; Augustin takes the long way round the silk box while the cage goes up
  nell.to(e(S, 5), -3.4, 5.0, { f: F(-60), behind: 4.75 }); nell.do(t('in', 1), 'idle', 'ren').do(t('curtain', -1.6), 'fa-raise', [-4.5, 2, 6.4]).do(t('curtain', 4), 'idle', [-4.5, 1.5, 6.4]); nell.to(T0 + 9, -6.9, 5.7, { f: F(-60) }); nell.do(nell.T, 'folded', [-4.5, 4.6, 6.4]).do(t('bang', 1.6), 'fa-ta', null, { k: 0.3 }).do(t('reveal', 2), 'clap', 'ren'); nell.to(t('button', 3), -8.6, 5.2, {});
  otis.to(e(S, 9), -6.4, 7.5, { f: F(-50), behind: 4.75 }); otis.do(otis.T, 'folded', 'ren').do(T0 + 20, 'fa-count', [-4.5, 4.6, 6.4]).do(t('bang', 0.2), 'idle', [-4.5, 1, 6.4]).do(t('reveal', 1.4), 'clap', 'ren'); otis.to(t('button', 3.6), -8.8, 5.9, {});
  augustin.to(T0 + 4, 0.2, 4.3, { f: 0, v: 1.5 }); augustin.do(augustin.T, 'fa-raise', [1.8, 1.5, 5.3]); augustin.along(T0 + 15, [[-1.1, 0, 5.2], [-1.2, 0, 8.2], [4.9, 0, 8.3], [5.0, 0, 5.0], [3.6, 0, 4.4]], { f: F(-20), v: 1.15 }); augustin.do(augustin.T, 'folded', [-4.5, 4, 6.4]).do(t('bang', 0.3), 'shrug', [-4.5, 1, 6.4]).do(t('horn', 0.1), 'fa-ask', [1.8, 1.5, 5.3]).do(t('reveal', -0.6), 'fa-ask-both', [1.8, 1.2, 6.4]).do(t('reveal', 5), 'clap', 'ren').do(t('button', -0.3), 'fa-bow-big'); augustin.to(t('button', 4), 8.5, 4.9, {});
  void toward;
}
/* THE INTERVAL: what Act One alone uses goes to the dock, and what Act Two needs comes in from it, through the slit in the back black; two pairs stay
   out there between the booths they take out and the drum and the cannon they bring in. Nobody goes through the black but where it is open */
export function strike(X) {
  const { P, e } = X, I = 'fa-intermission', { c1, c2, c3, c4, c5, c6, c7, c8, nell, otis } = P, SLIT = [[7.3, 0, 10.7], [7.3, 0, 12.8], [0.4, 0, 12.9], [0, 0, 14.6]], go = (p, T, pts, v = 1.7) => p.along(Math.max(p.T, T), pts, { v }), home = { c1: [-9.1, 10.0], c3: [-9.2, 10.65], c2: [8.9, 10.2], c4: [9.2, 10.75], c5: [11.4, 4.75], c6: [12.3, 4.75], c7: [-9.9, 5.0], c8: [-8.9, 4.8] }, off = (p, d = 0.3) => p.to(p.T + d, ...home[p.id], { at: 1, behind: 4.75 });
  X.own('boothB', I, 16, ['c5', 'c6']); go(c5, c5.T + 0.3, [[3.0, 0, 18.4], [3.4, 0, 18.6]]); go(c6, c6.T + 0.3, [[2.6, 0, 18.0]]); X.own('boothA', I, 23, ['c7', 'c8']); go(c7, c7.T + 0.3, [[-3.0, 0, 20.2]]); go(c8, c8.T + 0.3, [[-2.3, 0, 20.9]]);
  X.own('mat', I, 88.5, ['nell']); nell.to(nell.T + 0.5, -8.9, 8.2, { at: 1, behind: 4.75 }); X.own('car', I, 93, ['c1', 'c2', 'c3', 'c4']);
  X.own('lifter', I, 113, ['nell', 'otis']); X.own('lifter', I, 165, ['nell', 'otis']); nell.to(nell.T + 0.4, -8.95, 8.3, { at: 1 }); otis.to(otis.T + 1.2, -9.6, 8.9, { at: 1 });
  X.own('cannon', I, 138, ['c5', 'c6', 'c7']); X.own('houseR', I, 143, ['c1', 'c3']); X.own('houseL', I, 152.5, ['c2', 'c4']);
  [[c1, -1.4, 17.2], [c3, -1.9, 22.6], [c2, -2.0, 24.2], [c4, -3.2, 24.6]].forEach(([p, x, z]) => go(p, p.T + 0.4, [[0, 0, 18.0], ...(z > 20 ? [[-0.5, 0, 22.0]] : []), [x, 0, z]], 1.5));
  X.own('target', I, 199, ['c3', 'c4']); X.own('halfA', I, 213, ['c8']); X.own('halfB', I, 218, ['c1']); go(c2, e(I, 222), [[-0.6, 0, 18.4], [0, 0, 14.4], ...[...SLIT].reverse().slice(1)], 1.7);
  X.own('frame', I, 238, ['c5', 'c6']); for (const p of [c1, c2, c3, c4, c5, c6, c7, c8]) off(p);
}
