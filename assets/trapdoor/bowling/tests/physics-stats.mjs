// what the pins do, by where and how the ball comes in: node assets/trapdoor/bowling/tests/physics-stats.mjs
import { makeLane } from '../physics.js'; import { bits } from '../scoring.js';
const S = makeLane(), t0 = performance.now(); let n = 0;
const tab = (nm, f, k = 200) => { let sum = 0, us = 0, tm = 0; const H = Array(11).fill(0); for (let i = 0; i < k; i++) { const r = S.run(f(i / k, i)); const d = 10 - bits(r.up); sum += d; H[d]++; if (!r.settled) us++; tm += r.t; n++; } console.log(nm.padEnd(26), (sum / k).toFixed(2), 'strike', (100 * H[10] / k).toFixed(0) + '%', H.join(' '), 'unsettled', us, 't', (tm / k).toFixed(1)); };
S.run({}, 0); console.log('head pin alone', S.run({ x: 0, speed: 7 }, 1));
for (const off of [0, 0.03, 0.06, 0.09, 0.12, 0.16, 0.2, 0.3, 0.45]) tab('straight offset ' + off, k => ({ x: -off - 0.01 + 0.02 * k, speed: 7.2 + k * 0.5 }), 60);
for (const aim of [0, 0.02, 0.04, 0.06, 0.08]) tab('pocket, slope ' + aim, k => { const X = -0.065 - 0.015 + 0.03 * k; return { x: X - aim * 18.05, aim, speed: 7.6 }; }, 60);
for (const side of [0, 1, 2, 3, 4]) console.log('hook', side, S.run({ x: 0, speed: 7.6, side }).at);
console.log('gutter', S.run({ x: -0.3, aim: -0.03, speed: 6 }));
console.log('ms a throw', ((performance.now() - t0) / n).toFixed(2));
