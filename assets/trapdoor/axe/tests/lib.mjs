// what the tests share: the building's data (the extras' own branch while venue.json there is not on main), hours, a sample day
import { readFileSync, existsSync } from 'node:fs'; import { execSync } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import path from 'node:path';
import { makeHours } from '../../hours.js'; import { hash, rng } from '../../crowd.js'; import { sampleDay } from '../book.js';
const here = path.dirname(fileURLToPath(import.meta.url)), J = f => JSON.parse(readFileSync(path.join(here, '../../' + f), 'utf8'));
export const venue = (() => { const V = J('venue.json'); if (V.attractions.axe) return V; if (process.env.AXE_VENUE && existsSync(process.env.AXE_VENUE)) return JSON.parse(readFileSync(process.env.AXE_VENUE, 'utf8')); return JSON.parse(execSync('git show origin/trapdoor-extras:assets/trapdoor/venue.json', { cwd: here, maxBuffer: 1e7 })); })();
export const hours = makeHours(J('hours.json')), zone = venue.attractions.axe, dayOf = (key, busy = 1) => sampleDay(zone.book, key, hours.day(key), busy, { hash, rng });
export const inPoly = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
