// Writes buildings.json from plan.js and the measured street (street-ref.json):  node assets/street/towers/make-data.mjs
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { refStreet } from './ref.js'; import { makeData } from './data.js';
const D = path.dirname(fileURLToPath(import.meta.url)), ref = JSON.parse(fs.readFileSync(path.join(D, 'street-ref.json'), 'utf8'));
fs.writeFileSync(path.join(D, 'buildings.json'), JSON.stringify(makeData(refStreet(ref)), null, 1) + '\n'); console.log('buildings.json written');
