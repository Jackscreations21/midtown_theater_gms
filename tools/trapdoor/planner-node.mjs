// For node: the hours planner on the repository's own files (planner-check.mjs)
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'); const at = d => f => path.join(ROOT, d, f), J = p => JSON.parse(fs.readFileSync(p, 'utf8')), M = p => import(pathToFileURL(p).href);
export const { maker } = await M(at('assets/trapdoor/extras')('planner-make.js')), P = await M(at('assets/trapdoor/extras')('planner.js'));
export const make = () => maker({ json: async f => J(at('assets/trapdoor/extras')(f)), mod: f => M(at('assets/trapdoor/extras')(f)), get: async f => J(at('assets/money')(f)), take: f => M(at('assets/money')(f)) });
