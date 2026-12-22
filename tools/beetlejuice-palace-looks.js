// Read the Palace's Beetlejuice light plot and print it as JSON (used by tools/beetlejuice-cues.py; nothing else).
//
//   node tools/beetlejuice-palace-looks.js <gms-theater>/src/p5h.txt > looks.json
//
// The Palace (gms-theater, "THE HOUSE") authors its cues as code: plotBeetlejuice() in src/p5h.txt holds a `looks` array,
// each look a set of fields and a look() that sets its 39 channels' levels, colours and the front's aim. This copies that
// array's source out of the file, runs each look() against a stand-in rig with the Palace's own helper names (all, set,
// one, aimFrontAt, onTheCloth) and prints every look's fields and the levels it left. Read only; the Palace is not changed.
'use strict';
const fs = require('fs');
const src = fs.readFileSync(process.argv[2], 'utf8').split(/\r?\n/);
const a = src.findIndex(l => /^function plotBeetlejuice\(\)/.test(l));
const b = src.findIndex((l, i) => i > a && /^\s*const looks = \[/.test(l));
const e = src.findIndex((l, i) => i > b && /^  \];\s*$/.test(l));
if (a < 0 || b < 0 || e < 0) throw new Error('plotBeetlejuice / looks not found');
const body = src.slice(b, e + 1).join('\n');
// the constants the looks name (src/p5h.txt, src/p5i.txt): colours as the hex they are, the travels as numbers
const C = { BJ_NEON_BLUE: '#4fa8ff', BJ_NEON_RED: '#ff1e10', BJ_SIGN_OUT: 9.0, BJ_HILL_OUT: 9.5, BJ_PART_OUT: 10.5,
  BJ_TRACK_SPEED: 2.0, BJ_WAGON_BACK: -10.0 };
const FIX = Array.from({ length: 39 }, (_, i) => ({ n: i + 1, level: 0, col: '#ffffff', aim: null }));
const chan = n => FIX[n - 1];
const FRONT = [1, 2, 3, 4, 5, 6], BOOM = [7, 8], WASH = [9, 10, 11, 12, 13, 14], BACK = [15, 16, 17, 18],
  CYC = [19, 20, 21, 22], MOVE = [23, 24], SPOT = 25, BLIND = [26, 27, 28, 29, 30, 31, 32, 33], AUDM = [34, 35, 36, 37, 38, 39];
const all = v => FIX.forEach(f => { f.level = v; });
const set = (list, v, col) => list.forEach(n => { const f = chan(n); if (!f) return; f.level = v; if (col) f.col = col; });
const one = (n, v, col) => set([n], v, col);
const aimFrontAt = (list, x, y, z) => list.forEach(n => { chan(n).aim = [x, y, z]; });   // the Palace's stage frame
const onTheCloth = () => aimFrontAt(FRONT, 0, 7.4, -1.0);
const fn = new Function(...Object.keys(C), 'chan', 'FRONT', 'BOOM', 'WASH', 'BACK', 'CYC', 'MOVE', 'SPOT', 'BLIND', 'AUDM',
  'all', 'set', 'one', 'aimFrontAt', 'onTheCloth', body + '\nreturn looks;');
const looks = fn(...Object.values(C), chan, FRONT, BOOM, WASH, BACK, CYC, MOVE, SPOT, BLIND, AUDM, all, set, one, aimFrontAt, onTheCloth);
const out = looks.map(L => {
  FIX.forEach(f => { f.level = 0; f.col = '#ffffff'; f.aim = null; });
  L.look();
  const o = {};
  for (const [k, v] of Object.entries(L)) if (typeof v !== 'function') o[k] = v;
  o.ch = {};
  FIX.forEach(f => { if (f.level > 0 || f.aim) o.ch[f.n] = { i: Math.round(f.level * 1000) / 10, col: f.col, ...(f.aim ? { aim: f.aim } : {}) }; });
  return o;
});
process.stdout.write(JSON.stringify(out, null, 0));
