// what the tests share: the building's data (from the extras' branch while venue.json there is not on main, or the file named in VR_VENUE), hours, a sample day
import { readFileSync, existsSync } from 'node:fs'; import { execSync } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import path from 'node:path';
import { makeHours } from '../../hours.js'; import { hash, rng } from '../../crowd.js'; import { sampleDay } from '../book.js';
const here = path.dirname(fileURLToPath(import.meta.url)), J = f => JSON.parse(readFileSync(path.join(here, '../../' + f), 'utf8'));
export const venue = (() => { const V = J('venue.json'); if (V.attractions.vr) return V; if (process.env.VR_VENUE && existsSync(process.env.VR_VENUE)) return JSON.parse(readFileSync(process.env.VR_VENUE, 'utf8')); return JSON.parse(execSync('git show origin/trapdoor-extras:assets/trapdoor/venue.json', { cwd: here, maxBuffer: 1e7 })); })();
export const hours = makeHours(J('hours.json')), zone = venue.attractions.vr, dayOf = (key, busy = 1) => sampleDay(zone.book, key, hours.day(key), busy, { hash, rng }); export { hash, rng };
