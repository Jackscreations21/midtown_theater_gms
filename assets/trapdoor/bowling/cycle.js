// THE PINSETTER'S CYCLE as pure poses: what the sweep, the table and its grips do, second by second, after a ball. Two cycles, as a real free-fall machine has:
//   keep   first ball, some pins up: guard down, table down, grip, lift, sweep the deadwood, set the same pins down where they stood, away        (9.0 s)
//   clear  second ball, or nothing up: guard down, sweep everything, table down with ten fresh pins out of its cups, away                        (6.4 s)
import { L } from './physics.js';
const e = (t, a, b) => { const k = t <= a ? 0 : t >= b ? 1 : (t - a) / (b - a); return k * k * (3 - 2 * k); };
export const LEN = { keep: 9.0, clear: 6.4 };
export const TABLE = { home: 0.95, pick: 0.40, set: 0.40 };                      // the table's underside over the boards
export const SWEEP = { up: 0.72, down: 0.02, front: L.head - 0.42, back: L.deckEnd + 0.16 };
export function pose(kind, t, o = {}) {
  const S = SWEEP, T = TABLE; o.done = t >= LEN[kind];
  if (kind === 'keep') { o.sweepY = S.up + (S.down - S.up) * (e(t, 0, 0.35) - e(t, 8.5, 9.0)); o.sweepZ = S.front + (S.back - S.front) * (e(t, 3.7, 4.9) - e(t, 4.95, 5.8));
    o.table = T.home + (T.pick - T.home) * (e(t, 0.5, 1.9) - e(t, 2.4, 3.6) + e(t, 5.8, 7.1) - e(t, 7.5, 8.8)); o.grip = e(t, 1.95, 2.35) - e(t, 7.1, 7.45); o.held = t > 2.38 && t < 7.1; o.tip = 0; o.fresh = false; }
  else { o.sweepY = S.up + (S.down - S.up) * (e(t, 0, 0.35) - e(t, 5.9, 6.4)); o.sweepZ = S.front + (S.back - S.front) * (e(t, 0.6, 1.8) - e(t, 1.9, 2.75));
    o.table = T.home + (T.set - T.home) * (e(t, 2.8, 4.3) - e(t, 4.9, 6.2)); o.grip = 0; o.held = false; o.tip = e(t, 2.7, 3.9) - e(t, 5.2, 6.2); o.fresh = t > 4.45; }
  o.swept = o.fresh || (kind === 'keep' ? t > 4.6 : t > 1.75); return o;
}
export const idle = o => { o.sweepY = SWEEP.up; o.sweepZ = SWEEP.front; o.table = TABLE.home; o.grip = o.tip = 0; o.held = o.fresh = false; o.swept = o.done = true; return o; };
// faults: where in the cycle the machine stops, and how long the man's hands are in it
export const FAULTS = {
  jam: { at: { keep: 5.75, clear: 2.78 }, work: 62, words: 'A pin is jammed in the elevator', hand: 'pull the pin out' },
  ball: { at: { keep: 0.45, clear: 0.5 }, work: 48, words: 'The ball is stuck in the pit', hand: 'roll the ball to the lift' },
  pick: { at: { keep: 3.65, clear: 2.78 }, work: 55, words: 'The table did not pick up a pin', hand: 'take the pin off the deck' },
};
