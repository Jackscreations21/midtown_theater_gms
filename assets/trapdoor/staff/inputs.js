// THE STAFF: what a day's plan needs to know of the building, gathered into plain data (it is handed to a worker). No three.js.
import { makeHouse } from '../plan.js';
import { makePlan as escPlan } from '../../escape-rooms/plan.js';
import { makeRoster } from './roster.js';
import { planDay, levelsOf } from './plan.js';
import { Nav } from './nav.js';
import { demandOf } from './quiet.js';
import { yardLevel } from './floors.js';
import { YARD } from './yard.js';
import { ownPosts } from './posts.js';
// a room's furniture as boxes in the building's frame, from rooms.json: what stands at each station
const toB = (r, x, z) => r.rotYDeg ? [r.origin[0] - x, r.origin[2] - z] : [r.origin[0] + x, r.origin[2] + z];
function roomBoxes(X, R) { const out = []; for (const c of X.rooms) { const room = R.rooms[c.number - 1]; for (const it of room.items) { const s = R.shell.stations.find(q => q.id === it.station); if (!s || (it.base || 0) > 1.2 || /^C/.test(s.id)) continue; const [cx, cz] = s.centre, [w, h, d] = it.size, b = s.wall === 'right' ? [0, d, cz - w / 2, cz + w / 2] : s.wall === 'left' ? [6 - d, 6, cz - w / 2, cz + w / 2] : s.wall === 'back' ? [cx - w / 2, cx + w / 2, 7 - d, 7] : s.wall === 'front' ? [cx - w / 2, cx + w / 2, 0, d] : [cx - w / 2, cx + w / 2, cz - d / 2, cz + d / 2], p = toB(c, b[0], b[2]), q = toB(c, b[1], b[3]); out.push([Math.min(p[0], q[0]), Math.max(p[0], q[0]), it.base || 0, (it.base || 0) + h, Math.min(p[1], q[1]), Math.max(p[1], q[1])]); } } return out; }
// o: { key, hours, open: [attractions, without 'escape'], floors, day: crowd.js's day, inside(t) → people, visits, TT, R: rooms.json, X: complex.json, weekend, built: [room numbers], skip(room, game) }
export function gather(o) {
  const { key, day, R, X, visits: V, TT } = o, level = []; for (let i = 0; i <= 144; i++) level.push(o.inside(i * 600)); const games = [], byN = n => X.rooms[n - 1];
  for (const n of o.built) for (let k = 0; k < TT.slots(n, key); k++) { const G = V.game(key, n, k, o.weekend); if (!G.taken) continue; const cr = byN(n), room = R.rooms[G.set - 1], at = (x, z) => toB(cr, x, z), reset = room.reset.steps.map(s => { const u = s.undoes[0], p = u && (room.puzzles.find(q => q.solve.effects.some(e => e.mechanism === u)) || room.puzzles.find(q => q.needs.includes(u) || q.unlocks.includes(u)) || room.puzzles[0]), q = p ? V.spots(room, p.id)[0] : { at: [3, 4.6], face: [3, 3.5] }, [x, z] = at(...q.at); return { x, z, f: at(...q.face), s: s.seconds, what: String(s.what).split(/[;:,]/)[0].toLowerCase() }; }); games.push({ n, start: G.start, over: G.start + TT.game * 60 + 150, size: G.size, door: at(1.35, -1.15), entry: at(0.9, 0), reset }); }
  games.sort((a, b) => a.start - b.start || a.n - b.n); const steps = d => day.parties.filter(p => !(d === 'party' && p.package)).flatMap(p => p.plan.filter(s => s.do === d).map(s => ({ unit: s.unit, from: s.from, to: s.to, size: p.size })));
  return { key, /* (use, level and early: quiet.js's demandOf) */ hours: { open: o.hours.open, close: o.hours.close, type: o.hours.type, curve: o.hours.curve, ...(o.hours.planned ? { planned: true } : {}) }, open: o.open, floors: o.floors, crowd: { level, desk: steps('desk').map(s => s.from).sort((a, b) => a - b), party: steps('party').sort((a, b) => a.from - b.from), last: day.parties.concat(day.extra || []).reduce((m, p) => Math.max(m, p.leave), 0) }, games, bowling: day.visits.bowling || [], visits: Object.fromEntries(['axe', 'climb', 'vr'].filter(a => o.open.includes(a)).map(a => [a, day.visits[a] || []])), ...demandOf(day, o.open), his: o.his || [], karts: o.karts && o.karts.open ? o.karts : null };
}
// the same data on the other side: → the day's plan. S: { V: venue.json, X, R, roster: roster.json, shots } once; keeps the grid while the floors are the same
export function maker(S) {
  const house = makeHouse(S.V), up = S.V.floors[2].y, P = escPlan(S.X), boxes = [...P.solids(), ...P.furniture, ...roomBoxes(S.X, S.R)], roster = makeRoster(S.roster); let nav = null, navK = '', B = null; void up;
  return { house, roster, get nav() { return nav; }, /* where a body can stand on each level, a byte a square: for giving way (give.js) */ mask: () => nav && nav.L.map(l => Uint8Array.from(l.clear, v => v > 0.24 ? 1 : 0)), async plan(I) {
    const A = { key: I.key, hours: I.hours, roster, house, esc: { boxes }, floors: I.floors, open: I.open, crowd: I.crowd, games: I.games, demand: I }, k = I.open.join() + JSON.stringify(I.floors).length; if (k !== navK) { nav = new Nav(levelsOf(A)); navK = k; }
    A.karts = null; if (I.karts && I.floors.karts) { const [T, P] = await Promise.all([import('../karts/day.js'), import('../karts/plan.js')]); nav.yard ??= new Nav([yardLevel(I.floors.karts, P.BAYS)], YARD); A.karts = { K: new T.Day(I.karts), D: I.karts, tasks: Object.fromEntries(I.floors.karts.posts.map(p => [p.id, p.task])) }; } A.nav = nav; A.tech = null;
    if (I.open.includes('bowling') && S.shots) { try { B ??= await import('../bowling/sessions.js'); const F = I.floors.bowling, p = F && F.posts.find(q => q.id === 'pinsetter-tech'); if (p) { const faults = I.bowling.map(v => B.makeSession(v, S.shots).fault).filter(Boolean).sort((a, b) => a.t - b.t); A.tech = { at: p.at, faults: faults.map(f => ({ t: f.t, back: f.back, u: f.u })), pose: (t, o) => B.tech(t, faults, o) }; } } catch (e) { A.tech = null; } }
    A.own = await ownPosts(I.open, I.visits); const D = planDay(A); D.faults = A.tech ? A.tech.faults : []; return D; } };
}
