// WRONG WAY: checks assets/wrong-way-choreo.json without the game (no packages): `node tools/wrong-way-choreo-check.mjs [--act1 file] [--act2 file] [-v]`.
import fs from 'fs';
import { compile, check } from '../assets/wrong-way/company.js';
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; }, J = f => JSON.parse(fs.readFileSync(f)), A = f => new URL('../assets/' + f, import.meta.url);
const marks = { act1: J(arg('--act1', A('wrong-way/marks-act1.json'))), act2: J(arg('--act2', A('wrong-way/marks-act2.json'))), wanted: fs.existsSync(A('wrong-way/marks-wanted.json')) ? J(A('wrong-way/marks-wanted.json')) : null };
const C = compile(J(A('wrong-way-choreo.json')), marks), R = check(C, { index: J(A('wrong-way-spoken-index.json')).clips, show: J(A('wrong-way-show.json')) }), n = process.argv.includes('-v') ? 1e9 : 14;
for (const r of R.rows) { console.log(`${r.pass ? 'pass' : r.note ? 'NOTE' : 'FAIL'}  ${r.name}: ${r.what}`); for (const x of (r.list || []).slice(0, n)) console.log('        ' + x); if ((r.list || []).length > n) console.log(`        … ${r.list.length - n} more (-v)`); }
console.log(R.pass ? '\nALL PASS' : '\nFAILED'); process.exitCode = R.pass ? 0 : 1;
