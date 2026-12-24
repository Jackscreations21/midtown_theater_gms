// for the tests: the data, and a row that passes or not
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
export const HERE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), data = JSON.parse(fs.readFileSync(path.join(HERE, 'data.json'), 'utf8')), rows = [];
export const ok = (p, name, detail = '') => { rows.push([!!p, name]); console.log(`${p ? 'ok  ' : 'FAIL'} ${name}${detail ? ': ' + detail : ''}`); return !!p; };
