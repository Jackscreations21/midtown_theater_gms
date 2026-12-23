// Writes assets/wrong-way/marks-act1.json from the ground plan (assets/wrong-way/act1-plan.js): node tools/wrong-way-marks-act1.mjs
import { writeFileSync, readFileSync } from 'node:fs';
const src = readFileSync(new URL('../assets/wrong-way/act1-plan.js', import.meta.url), 'utf8');
const P = await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'));
const out = ['{', `  "format": "wrong-way-marks 1",`, `  "note": ${JSON.stringify(P.MARKS_NOTE)},`, '  "scenes": {'];
const S = Object.entries(P.MARKS);
S.forEach(([id, ms], i) => { const E = Object.entries(ms); out.push(`    ${JSON.stringify(id)}: {`); E.forEach(([n, v], j) => out.push(`      ${JSON.stringify(n)}: ${JSON.stringify(v)}${j < E.length - 1 ? ',' : ''}`)); out.push(`    }${i < S.length - 1 ? ',' : ''}`); });
out.push('  }', '}', '');
writeFileSync(new URL('../assets/wrong-way/marks-act1.json', import.meta.url), out.join('\n'));
console.log(S.map(([id, ms]) => id.slice(-6) + ' ' + Object.keys(ms).length).join(', '));
