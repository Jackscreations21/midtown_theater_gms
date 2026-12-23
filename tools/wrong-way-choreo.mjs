// WRONG WAY: writes assets/wrong-way-choreo.json (docs/wrong-way-company.md) from tools/wrong-way/{moves,act1,act2}.mjs, the spoken
// index and the two marks files. `node tools/wrong-way-choreo.mjs [--act1 file] [--act2 file]`: the marks default to
// assets/wrong-way/marks-act1.json and marks-act2.json. Only the TIMES of walks are worked out from the marks; the file names places.
import fs from 'fs';
import { scene, ITEMS, LEN } from './wrong-way/stage.mjs';
import { ACT1 } from './wrong-way/act1.mjs';
import { ACT2 } from './wrong-way/act2.mjs';
import { MOVES, MISS } from './wrong-way/moves.mjs';
import { place, FORMAT, BAND_MOVES } from '../assets/wrong-way/company.js';
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; }, J = f => JSON.parse(fs.readFileSync(f)), ROOT = new URL('../', import.meta.url);
const marks = { act1: J(arg('--act1', new URL('assets/wrong-way/marks-act1.json', ROOT))), act2: J(arg('--act2', new URL('assets/wrong-way/marks-act2.json', ROOT))), wanted: J(new URL('assets/wrong-way/marks-wanted.json', ROOT)) };
const scenes = {}, order = [...ITEMS.map(i => i.id), 'curtain-call'], CALL = 40;
for (const [id, f] of Object.entries(ACT1)) scenes[id] = scene(marks, id, f);
let last = null, box = {};
// where somebody was at the end of an item, as the next one's b.on(…)
const endOf = (s, id, w) => { const a = s.cast[w], P = a.path, p = P[P.length - 1]; let ref = p[2], f; for (let i = P.length - 1; i >= 0; i--) { if (f === undefined && P[i][3] && P[i][3].f !== undefined) f = P[i][3].f; if (P[i][2] !== null) { ref = P[i][2]; break; } } const t = a.track[a.track.length - 1], q = place(marks, id, ref); return { mark: ref, pose: t[1].replace(/^ww-/, '').replace(/~.$/, ''), o: f !== undefined ? { f: { rad: f } } : {}, x: -q.x, off: !!(p[3] && p[3].off) }; };
for (const [id, f] of Object.entries(ACT2)) {
  const s = scenes[id] = scene(marks, id, b => f(b, last, box), id === 'curtain-call' ? CALL : LEN[id]); if (id === 'curtain-call') break;
  last = endOf(s, id, 'older'); if (id === 'ww-09') last.mark = 'ww-09/' + last.mark; box = {}; for (const w of Object.keys(s.cast)) if (w !== 'older' && !w.startsWith('band')) { const e = endOf(s, id, w); if (!e.off) { const m = [].concat(e.mark); if (!m[0].includes('/')) m[0] = id + '/' + m[0]; e.mark = m; box[w] = e; } }
  if (/reset|scene/.test(id)) box = {};
}
const used = new Set(); for (const s of Object.values(scenes)) for (const a of Object.values(s.cast)) for (const e of a.track) used.add(e[1]);
const moves = Object.fromEntries(Object.entries(MOVES).filter(([k]) => used.has(k)));
const out = { format: FORMAT, title: 'Wrong Way: who is where, doing what, when', generated_by: 'tools/wrong-way-choreo.mjs (edit tools/wrong-way/*.mjs, not this file)', doc: 'docs/wrong-way-company.md',
  frame: 'places are the marks of assets/wrong-way/marks-act1.json and marks-act2.json by name, or [name, dx, dz] metres from one in the marks\' own frame; facings (f) are the marks\' ry',
  order, changes: { 'ww-spoken-act1-scene1': 40, 'ww-spoken-act1-scene2': 60, 'ww-spoken-act1-scene3': 45, 'ww-spoken-act1-scene4': 60, 'ww-spoken-act1-scene5': 50, 'ww-spoken-act1-scene6': 40, 'ww-spoken-act1-scene7': 50, 'ww-spoken-act1-scene8': 50 },
  beats: J(new URL('tools/wrong-way/beats.json', ROOT)), beatsNote: 'measured off the owner\'s recordings (onset strength, dynamic programming), not by ear: the beat may sit on the off-beat in Santeria, Badfish and Doin\' Time', bandMoves: BAND_MOVES, moves, scenes };
const row = v => JSON.stringify(v), obj = (o, ind, f) => '{\n' + Object.entries(o).map(([k, v]) => ind + ' ' + row(k) + ': ' + f(v)).join(',\n') + '\n' + ind + '}';
const txt = '{\n' + Object.entries(out).map(([k, v]) => ` ${row(k)}: ` + (k === 'moves' ? obj(v, ' ', row) : k === 'scenes' ? obj(v, ' ', s => obj(s, '  ', x => x && x.young === undefined && x.older === undefined && !(x && typeof x === 'object' && !Array.isArray(x) && Object.values(x)[0] && Object.values(x)[0].track) ? row(x) : obj(x, '   ', row))) : row(v))).join(',\n') + '\n}\n';
JSON.parse(txt); fs.writeFileSync(new URL('assets/wrong-way-choreo.json', ROOT), txt);
console.log(`${Object.keys(scenes).length} scenes, ${Object.keys(moves).length} of ${Object.keys(MOVES).length} moves used, ${Object.values(scenes).reduce((n, s) => n + Object.values(s.cast).reduce((m, a) => m + a.track.length, 0), 0)} track rows, ${(txt.length / 1024).toFixed(0)} KB`); if (MISS.length) console.log('hands short of where they were sent:', [...new Set(MISS)].join('; '));
