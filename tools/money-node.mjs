// For node: the money's books on the repository's own files (tools/money-check.mjs, tools/money-days.mjs). `three` is stood in for: only kit.js's imports ask for it.
import { registerHooks } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
registerHooks({ resolve: (s, c, n) => s === 'three' || s.startsWith('three/') ? { url: 'data:text/javascript,export class RoundedBoxGeometry{};export const mergeGeometries=()=>null;export default {}', shortCircuit: true } : n(s, c) });
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), rates = JSON.parse(read('assets/money/rates.json'));
const html = read('midtown.html'), table = n => { const a = html.indexOf(`const ${n} = {`), b = html.indexOf('\n};', a); return Function(`return ${html.slice(html.indexOf('{', a), b + 2)}`)(); };
export const OPENINGS = table('OPENINGS'), DARK = table('DARK_DATES');
// (the hours of the page's HOUSES; MIDTOWN.money.check() holds the two together)
export const houses = Object.fromEntries([['h1', 'Hamilton', 1200, 870], ['t2', "The Heist at Pemberton's", 1140, 780], ['vw', 'The Understudy', 1170, 840], ['cm', 'Beetlejuice', 1170, 840]].map(([k, show, curtain, matinee]) => [k, { show, curtain, matinee, matineeDays: [0, 6], opens: OPENINGS[k], dark: DARK[k] || {} }]));
export const { loadVenue } = await import(pathToFileURL(path.join(ROOT, 'assets/money/venue.js')).href);
export const building = fs.existsSync(path.join(ROOT, 'assets/trapdoor/crowd.js'));
export const venueOf = (o = {}) => loadVenue({ building, get: async f => { const J = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/money', f), 'utf8')); if (J.attractions && o.opens !== 'file') J.opens = 'opens' in o ? o.opens : '2026-12-23';      /* (open from the first day, whatever the file says, but for the rows about its opening) */ if (o.ready && J.attractions) for (const k of o.ready) J.attractions[k].ready = true; return J; }, take: f => import(pathToFileURL(path.join(ROOT, 'assets/money', f)).href), opened: k => (o.opened || {})[k] || rates.trapdoor.opened[k], bookings: () => o.bookings || '[]', extended: () => new Set(o.extended || []), io: o.io || { get: () => null, put: () => false } });
// a browser's store, for one check
export const store = (o = {}) => ({ all: o, get: k => o[k] ?? null, put: (k, v) => { o[k] = v; return true; } });
