// THE TRAPDOOR'S DAY, WRITTEN OUT: everything that happens in the building on a date, in time order, for the website's schedule and for anybody who asks
// (MIDTOWN.trapdoor.daySchedule('2027-01-06')). Worked out from the building's own files, the same rules the game runs on. No DOM, no clock, no three.js:
// node and the website can import it.
//   import { daySchedule, loadSchedule } from './assets/trapdoor/schedule.js';
//   const data = await loadSchedule();                          // the files, read next to this one; loadSchedule(read) where read(path) → the parsed JSON
//   daySchedule('2027-01-06', data, { extended: ['2027-01-06'], kartDays: [], preview: false })
//   → [{ start: 'HH:MM', end?: 'HH:MM', nextDay?: true, floor: 'f4', floorName: '4th floor', what, kind, room?, every?, last?, count? }, …]
// Times are 24-hour text, the device's own clock (show them as am and pm). `nextDay`: the start, or the end, is after midnight (endNextDay for an end alone).
// A rule (kind 'bowling', 'lasertag', 'minigolf', 'party', 'karts') is one entry with its first start, `every` minutes, `last` start and `end`, the time the last one is over.
// kind: closed, staff, doors, open, escape, reset, bowling, arcade, lasertag, minigolf, karts, heat, change, party, package, group, league, axe, climb, vr, cafe, glow, last, cleaning, garage, lockup, night
import { makeHours, dateOf } from './hours.js';
import { startsOf, lasts, kartsOn as runs } from './bookings.js';
import { makeRule, parseLayouts } from './karts/rule.js';
import { makeTimetable } from '../escape-rooms/timetable.js';
import { makeRoster } from './staff/roster.js';
import { nightOn } from './extras/leagues.js';
import { packageStarts } from './extras/packages.js';
import { groupStarts } from './extras/groups.js';
import { campsOf } from './extras/camps.js';
import { rng, hash } from './crowd.js';
export const DOORS_BEFORE = 20, LAST_IN = 20, GUESTS_OUT = 12;      // minutes: the street doors before opening (for teams with a booking), the last visitors let in before closing, the last out after it
const pad = v => String(v).padStart(2, '0'), HM = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`; }, PLURAL = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const mins = s => { const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(s || ''); return m ? +m[1] * 60 + +m[2] : null; };
const FILES = { venue: 'venue.json', hours: 'hours.json', escape: '../escape-rooms/schedule.json', rooms: '../escape-rooms/rooms.json', complex: '../escape-rooms/complex.json', roster: 'staff/roster.json' };
export async function loadSchedule(read = async p => { const r = await fetch(new URL(p, import.meta.url)); if (!r.ok) throw new Error(`${p} ${r.status}`); return r.json(); }) { const k = Object.keys(FILES), v = await Promise.all(k.map(n => read(FILES[n]))); return Object.fromEntries(k.map((n, i) => [n, v[i]])); }
// is the public let in on that date (venue.json's `opens`)
export const isOpenOn = (key, V) => V.opens === undefined || (typeof V.opens === 'string' && key >= V.opens);
// do the go-karts run on that date: weekends, holiday weeks and the days he marks for them; an extended day alone does not count
export const kartsOn = (key, H, kartDays = []) => runs(key, H, new Set(kartDays));

export function daySchedule(key, data, o = {}) {
  if (!dateOf(key)) return []; const V = data.venue, H = makeHours(data.hours), ext = new Set(o.extended || H.extended()), q = H.day(key, ext), out = [], names = Object.fromEntries(V.floors.concat(V.outdoor || []).map(f => [f.id, f.name.split(':')[0]]));
  const add = (start, end, floor, what, kind, more = {}) => { const e = { start: HM(start) }; if (end !== null) e.end = HM(end); if (start >= 1440) e.nextDay = true; else if (end !== null && end >= 1440) e.endNextDay = true; Object.assign(e, { floor, floorName: floor === 'all' ? 'Every floor' : names[floor] || floor, what, kind }, more); e.at = start; out.push(e); };
  if (!isOpenOn(key, V) && !o.preview) { return [{ start: '00:00', end: '23:59', floor: 'all', floorName: 'Every floor', what: V.opens ? `Not open yet: opens ${V.opens}` : 'Not open yet: opening date to be announced', kind: 'closed' }]; }
  if (q.shut) return [{ start: '00:00', end: '23:59', floor: 'all', floorName: 'Every floor', what: 'Closed today', kind: 'closed' }];
  const O = q.open, C = q.close, A = V.attractions, karts = !!(A.karts && A.karts.ready && kartsOn(key, H, o.kartDays || [])), open = new Set(Object.keys(A).filter(k => A[k].ready && (k !== 'karts' || karts)));
  // the staff: the roster's own shifts
  const R = makeRoster(data.roster).day(key, q, {}, open), of = s => R.filter(p => p.shift === s), least = (L, f) => L.reduce((m, p) => Math.min(m, p[f] / 60), 1e9), most = (L, f) => L.reduce((m, p) => Math.max(m, p[f] / 60), 0), early = of('early'), late = of('late'), night = of('night');
  if (early.length) add(least(early, 'from'), O, 'f1', `The early shift comes in by the staff entrance: ${PLURAL(early.length, 'person').replace('persons', 'people')}. Lights up, tills, a look round every floor`, 'staff');
  if (karts && A.karts.routines) { const r = A.karts.routines, L = startsOf('karts', A.karts.book, q), z = L[L.length - 1], g = (a, b, w) => add(a, b, 'yard', w, 'garage'); g(O + r.kartsOut[0], O + r.kartsOut[1], 'The karts come out of the garage'); g(O + r.tyresFuelUnplug[0], O + r.tyresFuelUnplug[1], 'Tyres checked, gas karts fuelled, electric karts unplugged'); g(O + r.trackWalk[0], O + r.trackWalk[1], 'A marshal walks the track'); g(z + r.kartsBackIn[0], z + r.kartsBackIn[1], 'The karts go back into the garage'); g(z + r.chargeAndCovers[0], z + r.lightsOff, 'Electric karts on charge, fuel shut off, covers on, garage doors down'); }
  add(O - DOORS_BEFORE, null, 'f1', 'The street doors unlock, for teams with an early escape-room booking', 'doors');
  add(O, C, 'all', `Open${q.why && q.why !== 'weekend' ? ` (${q.why})` : ''}`, 'open');
  add(O, C, 'f1', 'The Green Room Café, the ticket desk, the shop and the lockers', 'cafe');
  // the escape rooms, every game and every reset
  if (open.has('escape')) { const T = makeTimetable(data.escape, data.rooms, d => H.day(d, ext)); T.today = key; for (const c of data.complex.rooms) { const n = c.number, r = data.rooms.rooms[n - 1]; for (let k = 0; k < T.slots(n, key); k++) { const s = T.start(n, k, key); add(s, s + T.game, 'f2', `Room ${n}, ${r.title}: a game`, 'escape', { room: n }); add(s + T.game, s + T.cycle, 'f2', `Room ${n}, ${r.title}: reset for the next team`, 'reset', { room: n }); } } }
  if (open.has('arcade')) add(O, C, A.arcade.floor, `${A.arcade.sign}: the arcade, walk in any time`, 'arcade');
  // what is booked by the start: a rule each
  const say = { axe: B => `${A.axe.sign}: axe throwing (grown-ups) and darts, a lane for half an hour`, climb: B => `${A.climb.sign}: a climbing session, ${B.slotMinutes} minutes, ${B.capacity} on the wall at most`, vr: B => `${A.vr.sign}: a virtual reality bay for ${B.slotMinutes} minutes`, bowling: B => `${A.bowling.sign}: bowling, an hour a lane. Lanes 1, 3, 5 and so on start on the hour, 2, 4, 6 and so on the half hour`, lasertag: B => `${A.lasertag.sign}: a laser tag match, ${B.playMinutes} minutes of play, up to ${B.maxParty} players`, minigolf: B => `${A.minigolf.sign}: a tee time, eighteen holes in about ${B.roundMinutes} minutes`, party: B => `The two party rooms: a party of ${B.minParty} to ${B.maxParty}, ${B.slotMinutes} minutes`, karts: B => `${A.karts.sign || A.karts.name}: a go-kart session, ${B.raceMinutes} minutes of racing: gas and electric karts turn about, and every fourth is open track for time trials` };
  for (const k of ['bowling', 'lasertag', 'minigolf', 'party', 'karts', 'axe', 'climb', 'vr']) { if (!open.has(k) || !A[k].book || !(A[k].book.everyMinutes > 0)) continue; const B = A[k].book, L = []; for (let u = 0; u < (B.staggerUnits || 1); u++) L.push(...startsOf(k, B, q, u)); if (!L.length) continue; L.sort((a, b) => a - b); const z = L[L.length - 1]; add(L[0], z + lasts(k, B), A[k].floor, say[k](B), k, { every: B.everyMinutes, last: HM(z), count: L.length }); add(z, null, A[k].floor, `The last ${{ bowling: 'bowling start', lasertag: 'laser tag match', minigolf: 'tee time', party: 'party', karts: 'kart heat', axe: 'axe or dart lane', climb: 'climbing session', vr: 'virtual reality start' }[k]} of the day`, 'last'); }
  // the birthday packages that can begin that day, and the leagues' night
  if (open.has('party')) for (const p of A.party.packages || []) { if (p.kartDays && !karts) continue; const L = [...new Set(packageStarts(p, V, q).map(s => s.start))]; if (L.length) add(L[0], null, 'f1', `Birthday package ${p.name}: ${p.what}. ${p.minParty} to ${p.maxParty} people, $${p.price} a head, a host all the way`, 'package', { package: p.id, starts: L.map(HM), last: HM(L[L.length - 1]), count: L.length }); }
  if (V.groups && q.type === 'weekday') for (const g of V.groups.options) { const L = groupStarts(g, V, q); if (L.length) add(L[0], null, A[g.kinds[0]].floor, `Company booking, ${g.name}: ${g.what.toLowerCase()}, for ${V.groups.min} to ${V.groups.max} people at $${g.each} a head ($${g.least} at the least), a platter and a host with it`, 'group', { group: g.id, starts: L.map(HM), last: HM(L[L.length - 1]), count: L.length }); }
  if (V.camps && q.summer) for (const c of campsOf(key, q, V, rng, hash)) add(c.at, null, 'f1', `Summer camp: ${c.name}, ${c.kids} children and their leaders, for ${(V.camps.programmes.find(p => p.id === c.programme) || {}).name.toLowerCase()} and a slice of pizza`, 'camp', { count: c.kids });
  if (V.leagues) for (const k of ['bowling', 'karts']) { if (!open.has(k)) continue; const N = nightOn(k, key, q, V, H, new Set(o.kartDays || [])), g = V.leagues[k]; if (N) add(N.start, N.end, A[k].floor, k === 'bowling' ? `${g.name}: eight teams on lanes ${Math.min(...g.lanes) + 1} to ${Math.max(...g.lanes) + 1}` : `${g.name}: eight drivers, qualifying, two heats and a final`, 'league', { league: k }); }
  { const g = A.bowling && open.has('bowling') ? mins(A.bowling.glowFrom || '18:00') : null; if (g !== null && g < C) add(Math.max(g, O), C, A.bowling.floor, 'Glow bowling: the lights go down over the lanes', 'glow'); }
  // every kart heat, gas or electric or open track, and the floodlights (karts/rule.js, what the track itself runs on)
  if (karts) { const K = makeRule(H); if (o.kartLayouts) K.overrides = () => parseLayouts(JSON.stringify(o.kartLayouts)); for (const l of K.lines(key, new Set(o.kartDays || []), ext)) if (['gas', 'electric', 'open', 'lights', 'change'].includes(l.kind)) add(l.at / 60, l.to / 60, 'yard', l.what, l.kind === 'lights' ? 'glow' : l.kind === 'change' ? 'change' : 'heat', l.kind === 'lights' ? {} : l.kind === 'change' ? { layout: l.layout } : { kart: l.kind, layout: l.layout }); }
  // the staff through the day
  if (late.length) add(least(late, 'from'), most(early, 'to'), 'all', `The shifts change over, a team at a time: up to ${late.length} come in for the evening, the early shift goes home. When it is quiet some go home early`, 'staff');
  if (R.some(p => p.role === 'cleaner')) add(O, C, 'all', `The cleaners go round every floor: bins, spills, toilets, tables (${PLURAL(R.filter(p => p.role === 'cleaner' && p.shift === 'early').length, 'cleaner')} at a time)`, 'cleaning');
  add(C - LAST_IN, null, 'f1', 'The last visitors are let in', 'last'); add(C, null, 'all', 'Closing: the street doors lock behind the last guests', 'doors');
  add(C + GUESTS_OUT, late.length ? most(late, 'to') : C + 35, 'all', 'Lock-up: every floor checked, machines off, tills counted, lights down, the late shift goes home', 'lockup');
  if (night.length) { const a = Math.max(C, least(night, 'from')), b = most(night, 'to'); add(a, b, 'all', `The night clean, every floor: ${PLURAL(night.length, 'cleaner')}`, 'night'); add(b, null, 'f1', 'The night cleaners lock the staff entrance. Nobody is in until the morning', 'lockup'); }
  const ORDER = ['staff', 'karts', 'doors', 'open']; out.sort((a, b) => a.at - b.at || (ORDER.indexOf(a.kind) + 1 || 9) - (ORDER.indexOf(b.kind) + 1 || 9) || (a.room || 0) - (b.room || 0)); for (const e of out) delete e.at; return out;
}
