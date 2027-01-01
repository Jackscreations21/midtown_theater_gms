/* THE BIG ACE, number 3b  (assets/magic-show/ace.js). BUILDERS ONLY. Cass and one of the audience, and a card six metres high: it goes to pieces into the box of its own pack, and is drawn up out of it again whole, but for
   one corner, which is the piece the guest has had in their hands all the time. To `brass`: 120 a minute, a bar 2.0 s. There are two cards: the second, its corner gone from the first, is rolled up in the back of the box. The
   two booths of the number before stay where they are, shut and dark. X: as act1.js. */
import { F, toward } from './track.js';
const PI = Math.PI, S = 'fa-03b', CZ = 4.83;
export function bigAce(X) {
  const { P, e, c, seat, back } = X, t = (k, d = 0) => c(S, k, d), { cass, nell, otis, c1, c3, v9 } = P, E9 = t('end') - e(S);
  // ---- behind the cloth: two of them push the box by its end, out of its place and into it again
  for (const [p, z] of [[c1, -0.24], [c3, 0.24]]) { X.wheel(p, 'cardBox', S, 0.3, 13.7, [2.78, z], F(90)); p.along(p.T + 1.7, [[3.3, 0, 7.6 + z], [6.2, 0, 8.9 + z]], { v: 1.9 }); p.to(p.T, 10.6, 8.9 + 1.2 * z, { at: 1, v: 1.7 }); }
  // ---- Cass before the cloth, and somebody up from the house
  cass.to(e(S, -3.4), -0.4, 2.1, { f: PI, front: 4.1, v: 1.9 }); cass.do(cass.T, 'talk').do(e(S, 7.4), 'fa-small').do(e(S, 9.5), 'fa-ask', 'v9'); seat('v9', e(S, -13), -1.9, 2.5, F(-60), { by: e(S, 13.5) }); v9.do(v9.T, 'idle', 'cass'); cass.do(t('cloth', -2.2), 'idle').do(t('cloth', -0.2), 'fa-point-high', null, { k: 0.3 }).do(t('cloth', 4), 'idle', [0, 3.5, CZ]); v9.do(Math.max(v9.T, t('cloth', 0.5)), 'idle', [0, 4, CZ]);
  nell.to(t('cloth', -3), -3.1, 5.4, { f: F(-60), behind: 4.75, v: 1.7 }); otis.to(t('cloth', -3), 3.1, 5.4, { f: F(60), behind: 4.75, v: 1.7 }); for (const p of [nell, otis]) p.do(t('cloth', 2), 'fa-raise', [0, 5, CZ], { k: 0.8 }).do(t('cloth', 8.5), 'idle', [0, 3, CZ]);
  // ---- it is one card: he goes all the way round it
  cass.along(t('round', -5), [[-3.2, 0, 3.0], [-3.9, 0, 4.4], [-3.4, 0, 6.5], [0, 0, 6.7], [3.4, 0, 6.5], [3.2, 0, 4.2], [0.6, 0, 3.3]], { f: PI, v: 1.55 }); cass.do(cass.T, 'fa-ask-both', null, { k: 0.5 }).do(cass.T + 2, 'idle', 'v9');
  v9.along(t('touch', -10), [[-0.6, 0, 2.5], [1.0, 0, 2.7], [1.75, 0, 3.95]], { f: 0, v: 0.95 }); v9.hand(t('touch', -1), t('touch', 2.4), 'R', [1.72, 1.25, CZ - 0.06], { ease: 0.5, f: [0, 1, 0.3] }); cass.do(t('touch', -3.5), 'fa-ask', [1.8, 1.2, CZ]).do(t('touch', 0.3), 'clap', 'v9').do(t('touch', 3), 'idle', 'v9'); v9.along(t('touch', 3), [[3.1, 0, 2.7]], { f: F(-20), v: 1.1 }); v9.do(v9.T, 'idle', [0, 3.5, CZ]);
  // ---- gone: it comes down in strips, into the box
  cass.along(t('ready', -3.4), [[-0.9, 0, 3.0]], { f: 0, v: 0.9 }); cass.do(t('ready', -0.2), 'fa-point-high', [0, 6, CZ], { k: 0.3 }).do(t('tear', -3), 'fa-raise', [0, 6, CZ], { k: 1.6 }).do(t('tear', -0.3), 'fa-hurl', [0, 1, CZ], { k: 0.3, rate: 1.3 }).do(t('tear', 2), 'fa-ask-both', [0, 1, CZ]); v9.do(t('tear', 0.6), 'fa-ask-both', [0, 3, CZ], { k: 0.4 }).do(t('torn', 1), 'idle', 'cass'); for (const p of [nell, otis]) p.do(t('tear', 0.5), 'fa-ask', [0, 1, CZ]).do(t('torn', 0.5), 'shrug', 'cass');
  cass.turn(t('torn', -0.8), PI, 0.7); cass.do(t('torn', -0.1), 'shrug', null, { k: 0.3 });
  // ---- one piece out of it, for the guest to hold
  cass.along(t('piece', -3), [[1.5, 0, 3.95]], { f: 0, v: 1.1 }); cass.do(t('piece', -0.1), 'fa-stoop', null, { k: 0.8 }).do(t('piece', 2.4), 'fa-tray', null, { k: 0.8 }); cass.along(t('piece', 3.3), [[2.25, 0, 3.0]], { f: F(-85), v: 0.9 }); v9.turn(t('give', -1.5), F(85), 0.8); v9.do(t('give', 0.7), 'fa-tray', null, { k: 0.6 }); cass.do(t('give', 1.9), 'fa-small', 'v9'); v9.turn(t('give', 3), PI, 0.9);
  // ---- and up it comes
  cass.along(t('give', 3.4), [[-0.9, 0, 3.0]], { f: PI, v: 1.2 }); cass.do(cass.T, 'fa-empty', null, { k: 0.5 }); cass.turn(t('whole', -3.2), 0, 0.8); cass.do(t('whole', -2.6), 'fa-tray', [0, 0.5, CZ], { k: 1.2 }).do(t('whole', -0.7), 'fa-raise', [0, 6, CZ], { k: 0.7 }).do(t('whole', 2.4), 'idle', [1.7, 0.8, CZ]); for (const p of [nell, otis]) p.do(t('whole', -0.6), 'fa-raise', [0, 5, CZ], { k: 0.7 }).do(t('whole', 1.2), 'fa-ta', null, { k: 0.4 }).do(t('whole', 5), 'idle', 'v9'); v9.turn(t('whole', 1.4), F(20), 0.9);
  // ---- but for a corner
  cass.turn(t('whole', 4), toward(-0.9, 3.0, 3.0, 2.8), 0.8); cass.do(t('whole', 4.4), 'fa-ask', 'v9'); otis.along(t('whole', 4), [[4.1, 0, 4.2]], { f: F(50), v: 1.0 }); v9.along(t('fit', -8.4), [[3.35, 0, 4.0], [3.0, 0, 5.45]], { f: F(75), v: 0.75 }); v9.hand(t('fit', -1.0), t('fit', 6.6), 'R', [2.34, 0.95, 5.68], { ease: 0.9, f: [-0.8, 0.5, 0.1] }); cass.along(t('fit', -6), [[0.6, 0, 3.2]], { f: toward(0.6, 3.2, 1.8, 5.6), v: 0.8 }); cass.do(t('fit', -2), 'idle', [1.8, 0.7, 5.6]).do(t('fit', 0.1), 'fa-ask-both', [1.8, 0.7, 5.6], { k: 0.3 }); cass.turn(t('fit', 2), PI, 0.8); cass.do(t('fit', 2.6), 'fa-bow-big').do(t('fit', 6.4), 'clap', 'v9'); for (const p of [nell, otis]) p.do(t('fit', 0.3), 'clap', 'v9').do(t('fit', 6), 'idle', 'v9');
  v9.along(t('fit', 7), [[3.3, 0, 4.0], [1.7, 0, 2.3]], { f: PI, v: 1.0 }); cass.to(t('button', -3.2), 0.5, 2.3, { f: PI, v: 1.0 }); cass.do(t('button', -0.12), 'fa-ta', null, { k: 0.2 }).do(t('button', 2), 'fa-ask', 'v9');
  // ---- off
  back('v9', t('end', 1.5)); cass.do(t('end', 2.2), 'clap', 'v9'); cass.to(t('end', 6), 8.6, 2.1, { front: 4.1, v: 1.5 }); nell.to(t('end', 1), -8.6, 5.2, { v: 1.5 }); otis.to(t('end', 1), 8.8, 5.9, { v: 1.5 });
  for (const [p, z] of [[c1, -0.24], [c3, 0.24]]) { X.wheel(p, 'cardBox', S, E9 + 9.2, 13.7, [2.78, z], F(-90)); p.along(p.T + 0.2, [[13.9, 0, 11.9 + z]], { v: 1.6 }); }
}
