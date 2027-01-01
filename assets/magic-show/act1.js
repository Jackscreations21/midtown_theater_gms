/* THE FIFTH ACE: THE BLOCKING, ACT ONE  (assets/magic-show/act1.js). BUILDERS ONLY. Who goes where, when, by which way, and what their hands do: written as code against the sets' marks and
   the engine's cues, so new timings move it. X: { EV, P (the lines), e(scene, t), c(scene, cue, d), prop(name, …) } from evening.js. */
import { F, toward, downTo, upFrom, seatWay, DESK, PACE } from './track.js';
import * as PLAN from './plan.js'; import { intro, link } from './intro.js'; import { cardHouse } from './house.js'; import { tenTons } from './press.js'; import { bigAce } from './ace.js'; import { booths } from './booths.js'; import { fullHouse } from './case.js'; import { darkGlass } from './darkglass.js'; import { liftHome, strike } from './lifthome.js';
const D2 = PLAN.DIM.deck2.y, U = -5.34, PI = Math.PI;
export const BELOW = x => [[x, U, 15.0], [11.8, U, 15.0], [11.8, U, 7.4], [11.46, U, 7.4], [6.6, D2, 7.4], [6.1, D2, 7.4]];
export const ON_T1 = { silas: 0.95, cass: 0.32, augustin: -0.32, ren: -0.95 };
export function act1(X) {
  const { EV, P, e, c, prop, wing, home, seat, back } = X, { cass, augustin, bell2, ren, silas, pip, nell, otis, sm } = P, STARS = ['silas', 'cass', 'augustin', 'ren'];
  // ---- BEFORE: the four go down to the platform five minutes before; Pip has the stage to sweep
  STARS.forEach((w, i) => { const p = P[w], T = e('fa-01', -760 + 18 * i); p.do(0, 'sit'); p.move(T, 1.2, [DESK[w], U, 18.4], PI); p.do(T, 'idle'); p.along(p.T + 0.2, [[DESK[w], U, 15.0], ...BELOW(DESK[w]).slice(1), [ON_T1[w] > 0 ? 2.2 : 2.0, D2, 7.6], [ON_T1[w], D2, 6.4]], { f: PI }); p.do(p.T, 'fa-rail'); });
  pip.do(0, 'sit').move(200, 1.2, [DESK.pip, U, 18.4], PI).do(200, 'idle').along(202, upFrom(DESK.pip, 1).slice(1), {}); pip.to(pip.T + 1, 8.4, 2.9, { f: F(90) });
  for (let i = 0; i < 4; i++) { const T = 420 + 330 * i, x = [4.4, 1.0, 5.2, 2.4][i], z = [2.2, 3.0, 2.6, 2.0][i]; pip.do(T, 'fa-broom-carry'); pip.to(T, x, z, { front: 4.0, f: F(40) }); pip.do(pip.T, 'fa-sweep'); pip.to(pip.T + 22, x - 1.2, z + 0.4, { front: 4.0, f: F(20), v: 0.5 }); pip.do(pip.T + 0.1, 'fa-sweep'); pip.do(pip.T + 24, 'fa-broom-carry'); pip.to(pip.T + 24, 6.1, 2.0, { front: 4.0, f: F(10) }); pip.do(pip.T, 'fa-broom-lean'); }
  pip.do(e('fa-01', -120), 'fa-broom-carry'); pip.to(e('fa-01', -120), 8.5, 2.9, { f: F(90) });
  // ---- 1
  const s = 'fa-01', bar = { silas: c(s, 'swap'), cass: c(s, 'bar2'), augustin: c(s, 'bar3'), ren: c(s, 'bar4') }, shape = { silas: 'fa-silhouette-temple', cass: 'fa-silhouette-cards', augustin: 'fa-silhouette-cane', ren: 'fa-silhouette-fist' };
  for (const w of STARS) { const p = P[w]; p.do(e(s, 12.6), 'fa-crouch', null, { k: 1.4 }); p.ride(e(s, 14.7), e(s, c(s, 'button') - e(s) + 0.3), 'T1'); p.do(bar[w] - 0.05, shape[w], null, { k: 1.0 }); p.do(c(s, 'reveal', 0.1), 'still', null, { k: 0.6 }); }
  cass.do(c(s, 'sig1'), 'fa-empty', null, { k: 0.4, rate: 1.1 }).do(c(s, 'sig1', 2.0), 'fa-show-r', null, { k: 0.4 }).do(c(s, 'sig1', 3.3), 'fa-show-l', null, { k: 0.4 }).do(c(s, 'sig2', 0.4), 'fa-small', 'augustin');
  augustin.do(c(s, 'sig2'), 'fa-draw-air', null, { k: 0.3, rate: 1.4 }).do(c(s, 'sig2', 2.0), 'fa-silhouette-cane', null, { k: 0.4 }).do(c(s, 'sig2', 2.9), 'fa-show-r', null, { k: 0.4 }).do(c(s, 'sig3', 0.3), 'fa-small', 'ren');
  ren.do(c(s, 'sig3', -0.8), 'fa-wrists', null, { k: 0.5 }).do(c(s, 'sig3', 3.9), 'fa-cuff-high', null, { k: 0.45 }).spin(c(s, 'sig3', 2.0), 1.6, 2 * PI).do(c(s, 'sig4', 0.6), 'fa-small', 'silas'); silas.do(c(s, 'sig4', -0.2), 'fa-listen-far', null, { k: 0.5 }).do(c(s, 'sig4', 1.2), 'fa-point-high', null, { k: 0.5 });
  for (const w of STARS) P[w].do(c(s, 'all', -0.2), 'fa-ta', null, { k: 0.42 }).do(c(s, 'button', 0.1), 'idle', null, { k: 0.6 });
  nell.to(e(s, 1.6), -1.5, 4.5, { f: 0, v: PACE.brisk }); nell.along(c(s, 'walk'), [[-1.5, 0, 5.15], [-1.5, 0.15, 5.4], [-1.5, 0.15, 7.4], [-1.5, 0, 7.65], [-1.5, 0, 8.6]], { f: 0, by: c(s, 'walkEnd') }); nell.to(nell.T + 0.4, -8.6, 10.5, {});
  otis.to(e(s, 20), -3.4, 5.6, { f: F(-60) }); otis.along(c(s, 'sig2', 1.4), [[-2.62, 0, 5.75], [-2.2, 0.15, 5.9], [-1.62, 0.15, 6.12]], { f: toward(-1.62, 6.12, -0.95, 6.4), by: c(s, 'sig3', -0.3) }); otis.do(c(s, 'sig3', -0.3), 'fa-wrists', 'ren', { k: 0.4 }).do(c(s, 'sig3', 1.5), 'idle'); otis.along(c(s, 'sig3', 1.7), [[-2.2, 0.15, 5.9], [-2.62, 0, 5.75], [-3.4, 0, 5.6]], { f: F(-40) }); otis.do(c(s, 'all'), 'clap'); otis.to(c(s, 'button', 0.6), -8.6, 2.2, {});
  // ---- 1b: intro.js
  intro(X, X.night, X.opt);
  // ---- 2
  cardHouse(X);
  // ---- 2b
  tenTons(X);
  // ---- 3
  booths(X);
  // ---- 3b
  bigAce(X);
  // ---- 4
  const s4 = 'fa-04', TB = PLAN.PLACE.tableHome; augustin.to(e(s4, -16), 1.7, 3.0, { f: PI, front: 4.2, v: 1.25 }); augustin.do(augustin.T, 'fa-bow-big').do(augustin.T + 3.4, 'fa-small').do(e(s4, -5), 'fa-ask-both').do(e(s4, -1.5), 'idle', 'pip'); augustin.do(e(s4, 3.5), 'fa-ask-both').do(e(s4, 9), 'fa-ask', 'pip').do(e(s4, 14), 'talk-proud', 'pip').do(e(s4, 22), 'shrug', 'pip').do(e(s4, 26), 'fa-ask', 'pip').do(c(s4, 'cross', -13), 'fa-ask', 'pip');
  pip.do(e(s4, -3.1), 'fa-stoop', null, { k: 0.8 }).do(e(s4, -1.2), 'idle', null, { k: 0.8 }); pip.to(e(s4, 0.5), -3.2, 3.3, { f: F(-30), front: 4.2 }); pip.do(pip.T, 'fa-eat', 'augustin', { k: 1.0 }).do(e(s4, 12), 'shrug', 'augustin').do(e(s4, 17), 'fa-eat', 'augustin').do(e(s4, 24), 'fa-step', 'augustin', { rate: 0.73 }).do(e(s4, 29), 'fa-eat', 'augustin').do(c(s4, 'cross', -14.6), 'idle'); pip.to(c(s4, 'cross', -13.6), -0.1, TB[1] - 0.72, { f: PI, skip: ['table'] });
  pip.do(pip.T + 0.5, 'sit', 'augustin', { k: 1.2 }); pip.move(pip.T + 0.4, 1.4, [-0.1, 0.0, TB[1] - 0.36], PI); pip.sit.push([pip.T - 1.2, c(s4, 'lie', -3.6), 0.62]); const LIE = [-0.80, 0.60, TB[1]]; pip.do(c(s4, 'lie', -3.4), 'fa-lie', null, { k: 2.6 }); pip.move(c(s4, 'lie', -3.4), 3.0, LIE, -PI / 2); pip.do(c(s4, 'lie', 12), 'fa-lie-droop', null, { k: 2.0 });
  pip.ride(c(s4, 'rise1', -0.2), c(s4, 'down1', 8.2), 'lifter'); pip.do(c(s4, 'down1', 2), 'fa-lie', null, { k: 2 }); const bed = c(s4, 'rise2', -20); pip.ride(bed - 0.2, c(s4, 'gone', 2.0), 'bed'); pip.do(bed - 0.1, 'fa-fold', null, { k: 1.6 });
  { const T = c(s4, 'gone', 2.0), w = PLAN.PLACE.tableWing; pip.do(T, 'fa-stoop', null, { k: 1.6 }); pip.move(T, 1.9, [w[0], 0.60, w[1] + 0.2], 0); pip.move(T + 1.9, 1.5, [w[0], 0, w[1] + 0.84], 0); pip.do(T + 2.6, 'idle', null, { k: 0.8 }); pip.along(T + 3.45, [[-13.0, 0, w[1] + 0.35], [-13.7, 0, 5.03], [-15.65, 0, 5.05], [-15.65, 0, 9.4], [-15.2, 0, 12.4], [-11.4, 0, 12.8], [11.4, 0, 12.8], [13.82, 0, 12.3], [13.82, 0, 4.95]], { v: 2.9 }); pip.to(pip.T, 8.3, 4.85, { v: 1.9, max: 2.9, f: F(60) }); if (pip.T > c(s4, 'entrance', -3.6)) X.notes.push(`pip: ${(pip.T - c(s4, 'entrance', -3.6)).toFixed(1)} s late for the entrance`); pip.do(pip.T - 1, 'fa-broom-carry'); }
  augustin.to(c(s4, 'cross', -9), 1.9, 5.1, { f: F(30) }); augustin.do(augustin.T, 'fa-ask', 'pip'); augustin.to(c(s4, 'cross', -1.5), 0.95, TB[1] + 0.75, { f: PI, skip: ['table'], v: 1.0 }); augustin.do(augustin.T, 'fa-pass', 'pip'); augustin.do(c(s4, 'rise1', -2), 'fa-raise', 'pip'); augustin.to(c(s4, 'rise1', 16.5), 1.85, 5.25, { f: F(20), skip: ['table'] }); augustin.do(augustin.T, 'fa-raise', 'pip');
  augustin.do(c(s4, 'lie', 4.5), 'fa-empty', 'pip', { k: 0.8 }).do(c(s4, 'lie', 9.5), 'fa-pass', 'pip');
  X.hoop(c(s4, 'hoop')); augustin.do(c(s4, 'down1', -2), 'fa-raise', 'pip').do(c(s4, 'down1', 9), 'fa-ask', 'nell'); augustin.to(c(s4, 'down1', 10), 1.9, 5.2, { f: F(20) }); augustin.do(augustin.T, 'fa-pass').do(c(s4, 'silk', 5), 'fa-pass'); augustin.along(c(s4, 'silk', 9), [[1.1, 0, 4.7], [-1.9, 0, 4.9]], { f: F(-20), v: 0.7 }); augustin.do(augustin.T, 'fa-pass').do(augustin.T + 3.2, 'fa-point-high'); augustin.along(c(s4, 'rise2', -11), [[0, 0, 4.6], [1.9, 0, 5.2]], { f: F(20), v: 0.55 }); augustin.do(c(s4, 'rise2', -2.4), 'fa-raise', [0, 2.2, 6.3]); augustin.along(c(s4, 'gone', 1), [[1.95, 0, 6.3], [1.4, 0, 7.4], [-1.4, 0, 7.4], [-1.95, 0, 6.2], [-1.3, 0, 5.1]], { f: toward(-1.3, 5.1, 0, 6.3), v: 0.5 }); augustin.do(c(s4, 'gone', 3.4), 'fa-pass', [0, 2, 6.3]).do(c(s4, 'gone', 8.2), 'fa-raise', [0, 2.2, 6.3], { k: 1.2 }).do(c(s4, 'gone', 12.6), 'fa-pass', [0, 2, 6.3]); augustin.do(Math.max(augustin.T, c(s4, 'gone', 16.5)), 'fa-raise', [0, 2.2, 6.3]); augustin.to(c(s4, 'pull', -9), 0.75, 5.55, { f: toward(0.75, 5.55, 0.4, 6.3) }); augustin.hand(c(s4, 'pull', -1.6), c(s4, 'pull', 2.4), 'R', [0.55, 1.95, 5.95], { f: [0, 1, 0.3], ease: 0.9 }); augustin.turn(c(s4, 'pull', 2.5), F(20), 1.1); augustin.do(c(s4, 'pull', 2.2), 'fa-ta', null, { k: 0.8 }).do(c(s4, 'entrance', 1), 'idle', 'pip').do(c(s4, 'entrance', 7), 'fa-ask', 'pip').do(c(s4, 'entrance', 10), 'fa-bow-big'); augustin.to(c(s4, 'set', 2), 8.6, 5.0, { behind: undefined });
  pip.to(c(s4, 'entrance', -3.4), 6.3, 4.9, { f: F(60), v: 1.2 }); pip.do(pip.T, 'fa-broom-lean', [0, 1.5, -8]).do(c(s4, 'entrance', 9), 'shrug', 'augustin').do(c(s4, 'entrance', 13), 'fa-broom-carry'); pip.to(c(s4, 'set', 1), 8.5, 4.85, {});
  // (their hands on the table are jobs of evening.js; here: the cloth laid, the hoop taken)
  nell.to(e(s4, 1), -8.5, 5.2, { behind: 4.75 }); X.nellReady = nell.T; otis.to(e(s4, 3.5), -8.8, 4.85, { at: 1, behind: 4.75 }); nell.to(c(s4, 'cross', -11), 2.9, 5.5, { f: F(40) }); otis.to(c(s4, 'cross', -12), -2.9, 5.5, { f: F(-40) }); for (const [t, a] of [[c(s4, 'rise1', 16), 0], [c(s4, 'down1', -9), 0], [c(s4, 'tableOff'), 1]]) { X.own('table', s4, t - e(s4), ['nell', 'otis']); if (!a) { nell.to(nell.T + 0.4, 2.9, 5.5, { f: F(40), skip: ['table'] }); if (t > c(s4, 'hoop')) { nell.to(c(s4, 'silk', -5), 1.3, 5.45, { f: 0, skip: ['table'] }); nell.do(c(s4, 'silk', -1), 'fa-rod', [0, 0.8, 6.3], { k: 0.8 }).do(c(s4, 'silk', 3), 'idle'); nell.to(c(s4, 'silk', 5), 2.9, 5.5, { f: F(40), skip: ['table'] }); } otis.to(otis.T + 0.4, -2.9 - 0.9, 5.5, { f: F(40), skip: ['table'] }); } }
  nell.to(nell.T + 0.3, -8.6, 5.2, {}); otis.to(otis.T + 0.3, -8.8, 5.9, {});
  // ---- 4b
  darkGlass(X);
  // ---- 5
  fullHouse(X);
  // ---- the link
  link(X);
  // ---- 6
  liftHome(X); X.strike = strike;
  void bell2; void sm; void prop; void wing; void home; void downTo; void seatWay;
}
