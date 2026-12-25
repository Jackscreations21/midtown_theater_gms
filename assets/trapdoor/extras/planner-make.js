// The planner on the money's own books, for the worker and for node (tools/trapdoor/planner-check.mjs). state: { ext, marks, booked, escape, leagues, opened }
import { loadVenue } from '../../money/venue.js'; import { makeLedger } from '../../money/ledger.js'; import { makePlanner } from './planner.js';
const json = async f => { const r = await fetch(new URL(f, import.meta.url)); if (!r.ok) throw new Error(`${f} ${r.status}`); return r.json(); };
export async function maker(o = {}) {
  const S = { base: [], ext: new Set(), marks: [], booked: '', escape: '[]', leagues: null, opened: {} }, get = o.json || json, take = o.mod || (f => import(f)), rates = await get('../../money/rates.json');
  const W = await loadVenue({ building: true, bare: true, get: o.get, take: o.take, opened: k => rates.trapdoor.opened[k] || S.opened[k] || null, extended: () => S.ext, kartDays: () => new Set(S.marks), booked: () => S.booked, bookings: () => S.escape, leagues: () => S.leagues || { bowling: null, karts: null } });
  const P = makePlanner({ J: await get('./planner.json'), W, S, makeLedger, rates, B: await take('../bookings.js'), L: await take('./leagues.js') });
  return { ...P, W, S, set(s) { S.base = (s.ext || []).filter(x => typeof x === 'string'); S.ext = new Set(S.base); S.marks = s.marks || []; S.booked = s.booked || ''; S.escape = s.escape || '[]'; S.leagues = s.leagues || null; S.opened = s.opened || {}; } };
}
