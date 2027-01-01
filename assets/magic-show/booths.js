/* NUMBER 3: THE TWO BOOTHS  (assets/magic-show/booths.js). BUILDERS ONLY. Sibyl and Pip, to `trance`: 100 a minute, a bar 2.4 s, a phrase 19.2. A booth stands over trap 2 (a ladder), another over trap 3
   (a lift). Whoever is in the first goes down the ladder, whoever is in the second goes down on the lift, each runs the length of the lower deck and comes up in the other. There is no second Sibyl and no
   second Pip: eight bars are enough for it, and so, just, are six. Then she goes down and comes up beside Pip. X: as act1.js. */
import { F, toward } from './track.js'; import * as PLAN from './plan.js';
const PI = Math.PI, D2 = PLAN.DIM.deck2.y, AX = -4.5, AZ = 6.4, BX = 4.75, BZ = 8.85;
export function booths(X) {
  const { P, e, c } = X, S = 'fa-03', t = (k, d = 0) => c(S, k, d), { silas, pip, nell, otis, c1, c2, c3, c4, c5, c6, c7, c8 } = P, go = (p, T, pts, o) => p.along(Math.max(T, p.T), pts, o);
  // ---- the change behind the cloth: the booths on, the card house across behind them
  const S2 = 'fa-02', d2 = d => c(S2, 'end', d) - e(S2); X.own('houseL', S, 0, ['c2']); X.own('boothB', S, 0.3, ['c1', 'c3']); X.own('houseR', S, 0.6, ['c5']); X.own('boothA', S, 1.6, ['c7', 'c8']); void d2;
  c1.to(c1.T + 0.3, 9.4, 8.2, { at: 1, v: 1.7 }); c3.to(c3.T + 0.9, 9.9, 8.9, { at: 1, v: 1.7 }); c7.to(c7.T + 0.3, -9.9, 5.0, { at: 1 }); c8.to(c8.T + 0.9, -8.9, 4.8, { at: 1 }); [[c2, -9.6, 8.2], [c4, -10.3, 8.9], [c5, -8.95, 8.35], [c6, -9.5, 8.85]].forEach(([p, x, z], i) => p.to(p.T + 0.1 * i, x, z, { at: 1, v: 2.5 }));

  // ---- before the cloth, eight bars: Pip does this and that, and she does it with Pip, to the beat, behind Pip's back
  pip.to(e(S, 0.4), 0.9, 2.1, { f: PI, front: 4.1, v: 1.9 }); silas.to(e(S, -12), -0.9, 2.7, { f: F(35), front: 4.1, v: 1.7 }); silas.do(silas.T, 'fa-listen-far').do(e(S, -2.6), 'fa-point-high', null, { k: 0.5 }).do(e(S, 0.6), 'fa-small', 'pip'); silas.turn(e(S, 7.0), PI, 0.5);
  [[7.2, 'collar'], [9.6, 'shrug'], [12.0, 'wave'], [14.4, 'fa-ta'], [16.8, 'hips']].forEach(([d, a]) => { for (const p of [pip, silas]) p.do(e(S, d), a, null, { k: 0.35 }); });
  // ---- the cloth goes: two booths, open, with nothing in them
  silas.do(t('cloth', 0.3), 'fa-ask-both'); silas.to(t('cloth', 2.4), -4.5, 5.2, { f: PI, v: 1.5 }); silas.do(silas.T, 'fa-ask', 'pip').do(t('shut1', -7.4), 'fa-small', 'pip'); pip.turn(t('cloth', 0.6), 0, 0.6); pip.do(t('cloth', 0.6), 'idle'); pip.to(t('cloth', 3.2), 4.75, 7.55, { f: PI, v: 1.4 }); pip.do(pip.T, 'shrug', 'silas').do(t('shut1', -6.6), 'idle', 'silas');
  const KN = { nell: [-6.0, 5.5], otis: [6.3, 7.9] }; nell.to(t('cloth', 2), ...KN.nell, { f: F(-90), v: 1.7 }); otis.to(e(S, 12.5), ...KN.otis, { f: F(90), v: 1.8, behind: 4.75 });
  /* round a booth, a knock on its side and one on its back, and back to the front */
  const round = (p, T, w, sd) => { const [x, z] = w === 'A' ? [AX, AZ] : [BX, BZ]; go(p, T, [[x + sd * 1.18, 0, z]], { f: F(sd < 0 ? -90 : 90), v: 1.5 }); p.hand(p.T, p.T + 0.9, sd < 0 ? 'L' : 'R', [x + sd * 0.55, 1.35, z], { ease: 0.25 }); go(p, p.T + 1, [[x + sd * 1.18, 0, z + 1.2], [x - sd * 1.18, 0, z + 1.2], [x - sd * 1.18, 0, z - 1.1]], { f: PI, v: 1.8 }); p.do(p.T, 'idle'); };
  round(nell, t('cloth', 7), 'A', -1); round(otis, t('cloth', 7), 'B', 1);
  const into = (p, T, x, z) => { go(p, T, [[x, 0, z - 1.0], [x, 0.12, z - 0.68], [x, 0, z - 0.25], [x, 0, z]], { f: PI, v: 1.0 }); p.do(p.T - 0.2, 'idle'); }; into(silas, t('shut1', -5), AX, AZ); into(pip, t('shut1', -4.6), BX, BZ); for (const p of [silas, pip]) p.do(t('shut1', -2.4), 'fa-ta', null, { k: 0.3 }).do(t('shut1', -0.7), 'idle', null, { k: 0.5 });

  // ---- a change: down the ladder and along, and down on the lift and along
  const ladderDown = (p, s) => { p.move(s + 0.45, 0.55, [AX, 0.12, AZ + 0.28], PI); p.move(s + 2.1, 0.55, [AX, 0.04, 6.12], 0); p.do(s + 2.5, 'fa-ladder', null, { rate: 1.3 }); p.move(s + 2.7, 3.2, [AX, D2, 6.12], 0); p.do(s + 5.8, 'idle'); go(p, s + 5.92, [[AX, D2, 6.7], [-3.2, D2, 7.35], [3.2, D2, 7.45]], { v: 2.8 }); },
    ladderUp = (p, s, o) => { p.ride(s + 0.45, s + 3.75, 'T3'); go(p, s + 3.8, [[3.5, D2, 8.35], [-3.1, D2, 8.3], [-3.9, D2, 7.2], [AX, D2, 6.45], [AX, D2, 6.12]], { f: PI, v: 2.66 }); p.turn(p.T, 0, 0.4); const T = Math.max(p.T, s + 8.25); p.do(T, 'fa-ladder', null, { rate: 1.3, k: 0.7 }); p.move(T, 3.0, [AX, 0.04, 6.12], 0); p.move(p.T, 0.55, [AX, 0.12, AZ + 0.28], PI); p.do(p.T - 0.4, 'idle'); if (p.T > o - 2.1) X.notes.push(`${p.id}: ${(p.T - o + 2.3).toFixed(2)} s late off the ladder (${(s - e(S)).toFixed(0)})`); p.move(o - 1.05, 0.5, [AX, 0, AZ], PI); },
    liftUp = (p, o, x = BX, z = BZ) => { go(p, p.T, [[x, D2, z]], { f: PI, v: 2.8 }); if (p.T > o - 4.05) X.notes.push(`${p.id}: ${(p.T - o + 4.05).toFixed(2)} s late for the lift`); p.ride(o - 4.05, o - 0.7, 'T3'); };
  const change = (k, o, a, b) => { const s = t(k), q = t(o); ladderDown(a, s); liftUp(a, q); ladderUp(b, s, q); for (const p of [a, b]) p.do(q - 0.5, 'fa-ta', null, { k: 0.35 }).do(q + 2.6, 'idle', p === a ? b.id : a.id); };
  change('shut1', 'open1', silas, pip); change('shut2', 'open2', pip, silas);
  // ---- meanwhile, on the stage, the two who look after the booths change places as well
  const cross = (k, p, to, lane, sd) => { const [x, z] = to === 'A' ? KN.nell : KN.otis; go(p, t(k, 0.6), [[AX + 1.9, 0, lane], [BX - 1.9, 0, lane]].sort((a, b) => (to === 'A' ? b[0] - a[0] : a[0] - b[0])), { v: 1.9 }); void x; void z; round(p, p.T, to, -sd); };
  cross('shut1', nell, 'B', 4.7, 1); cross('shut1', otis, 'A', 5.4, -1); cross('shut2', nell, 'A', 4.7, -1); cross('shut2', otis, 'B', 5.4, 1); 

  // ---- and once more: in the one, nobody; in the other, both
  ladderDown(silas, t('shut3')); pip.ride(t('shut3', 0.45), t('shut3', 3.75), 'T3'); pip.move(t('shut3', 4), 0.7, [BX + 0.22, D2, BZ - 0.17], PI); liftUp(silas, t('both'), BX - 0.22, BZ + 0.19); pip.ride(t('both', -4.05), t('both', -0.7), 'T3'); for (const p of [silas, pip]) p.do(t('both', -0.5), 'fa-ta', null, { k: 0.35 });
  nell.do(t('shut3', 0.5), 'idle', [AX, 1.3, AZ]); for (const p of [nell, otis]) p.do(t('open2', 0.3), 'clap', [0, 1.4, 6]); go(nell, t('gone', 0.9), [[AX - 0.9, 0, 5.1]], { f: F(-120), v: 1.4 }); nell.do(nell.T, 'shrug').do(t('gone', 4.4), 'idle', [BX, 1.3, BZ]); round(otis, t('shut3', 1.2), 'B', 1); for (const p of [nell, otis]) p.do(t('both', 0.3), 'clap', [BX, 1.4, BZ]);
  const out = (p, T, x) => { go(p, T, [[BX + (p === pip ? 0.1 : -0.05), 0, BZ - 0.3], [BX, 0.12, BZ - 0.68], [BX, 0, BZ - 1.1], [x + 1.4, 0, 4.6], [x, 0, 2.5]], { f: PI, v: 2.1 }); p.do(t('button', -0.12), 'fa-ta', null, { k: 0.2 }).do(t('button', 1.4), 'fa-bow-big'); }; out(pip, t('both', 0.9), 1.3); out(silas, t('both', 1.7), -0.5);
  // ---- off, and the booths after them
  silas.to(t('end', 0.9), 8.7, 2.7, { front: 4.1, v: 1.7 }); pip.to(t('end', 0.9), -9.0, 1.55, { at: 1, front: 4.1, v: 1.7 }); nell.to(t('end', 2), -8.6, 5.2, { v: 1.5 }); otis.to(t('end', 2), 8.8, 5.9, { v: 1.5 });
  X.own('boothB', S, t('end', 13) - e(S), ['c5', 'c6']); c5.to(c5.T + 0.3, 11.4, 4.75, { at: 1, v: 2.5 }); c6.to(c6.T + 1.2, 12.3, 4.75, { at: 1, v: 2.5 }); X.own('boothA', 'fa-04', 9, ['c2', 'c4']); X.own('boothB', 'fa-04', 21, ['c5', 'c6']); c5.to(c5.T + 0.4, 11.4, 4.75, { at: 1 }); c6.to(c6.T + 2.6, 12.3, 4.75, { at: 1 }); c2.along(c2.T + 0.1, [[9.6, 0, 7.95], [7.2, 0, 7.95]], { v: 2.5 }); c2.to(c2.T, 8.9, 10.2, { at: 1, v: 2.5 }); c4.along(c4.T + 0.1, [[9.6, 0, 9.2], [6.5, 0, 9.0]], { v: 2.5 }); c4.to(c4.T, 9.2, 10.75, { at: 1, v: 2.5 });
}
