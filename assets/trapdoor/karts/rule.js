// THE BACK LOT'S DAY: when the go-karts are open, what runs when, and the garage's morning and night. No three.js, no clock of its own: the module, the building,
// the money and the website all import this, so all of them agree.
//   const R = makeRule(makeHours(hoursJson)); R.day('2026-12-26', R.marks()) → { open: true, why: 'weekend', hours, sessions, routines, … }
// OPEN on weekends, in the holiday weeks of hours.json, and on days Jack marks (localStorage `midtown.trapdoor.kartDays`, a JSON array of 'YYYY-MM-DD').
// Extended-hours days do NOT open it; on a day it is open for another reason they lengthen its hours as they do the building's. Seconds after midnight unless said.
import { dateOf, keyOf, clock12, parseExtended } from '../hours.js';
export const KART_DAYS_KEY = 'midtown.trapdoor.kartDays', MAX_DAYS = 400;
export const parseDays = text => parseExtended(text, MAX_DAYS);                    // somebody else's text: only real days, no more than 400 of them → { ok: Set, bad }
export const SLOT = 900, RACE = 480, M = 60;
// what runs in the quarter hours, round and round: gas and electric turn about, never mixed; every fourth is open track (time trials, one kart at a time, no visitors booked)
export const PATTERN = ['gas', 'electric', 'gas', 'open', 'electric', 'gas', 'electric', 'open'];
// minutes: from opening (before), from the last session's start (after)
export const ROUTINE = { staffIn: -30, doorsUp: -28, out: [-27, -17], ready: [-17, -11], walk: [-11, -5], in: [14, 22], tuck: [22, 25], doorsDown: 26, lightsOff: 28 };
export const FIRST = 15, LAST = 30;                                                // the first session starts 15 minutes after the doors, the last 30 before they shut
// THE LAYOUTS. The big track is C, the underground run; the small track is the courtyard, A or B. One layout a day (Jack, 2026-12-23): every Saturday C; Sundays turn about, C one weekend, small the next
// (27 December 2026 is a C Sunday); a small Sunday, and any other day the track is open, has A or B, turn about each time such a day comes round, A on the first (counted from Monday 21 December 2026).
// What he picks himself for a day comes before all that: localStorage `midtown.trapdoor.kartLayouts`, a JSON object { 'YYYY-MM-DD': 'A' | 'B' | 'C' }
export const LAYOUTS = { A: 'The Back Lot', B: 'The Long Way Back', C: 'The Underground Run' }, LAYOUT_KEY = 'midtown.trapdoor.kartLayouts', RIG_KEY = 'midtown.trapdoor.kartRigs', BIG_SUNDAY = '2026-12-27', SMALL_FROM = '2026-12-21', RIG = { morning: [-26.5, -16.5], minutes: 11 };
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k), parse = (text, max) => { try { return typeof text === 'string' && text.length < max ? JSON.parse(text) : null; } catch (e) { return null; } };
export function parseLayouts(text) { const J = parse(text, 40000), o = {}; if (!J || typeof J !== 'object' || Array.isArray(J)) return o; let n = 0; for (const k of Object.keys(J)) { if (n >= MAX_DAYS) break; if (dateOf(k) && typeof J[k] === 'string' && own(LAYOUTS, J[k])) { o[k] = J[k]; n++; } } return o; }
// changes he made while the track was open: [{ day, at (seconds), from, to }], today's only, written by the game so that a reload shows the same day
export function parseRigs(text) { const J = parse(text, 8000); return Array.isArray(J) ? J.slice(0, 24).filter(x => x && dateOf(x.day) && Number.isFinite(x.at) && x.at >= 0 && x.at < 86400 && own(LAYOUTS, String(x.from)) && own(LAYOUTS, String(x.to))).map(x => ({ day: x.day, at: x.at, from: x.from, to: x.to })).sort((a, b) => a.at - b.at) : []; }
// one session, seconds from its start S (the booked time): the visitors' and the karts' clock
export const HEAT = { arrive: -420, desk: -385, change: -330, brief: [-250, -130], belt: -55, out: 0, green: 45, flag: 45 + RACE, back: 618, podium: [680, 745], leave: 840 };
const plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12);
// sunset in New York, minutes after midnight, summer time counted: within a few minutes, which is all a floodlight needs
export function sunset(key) { const d = dateOf(key); if (!d) return 1080; const n = Math.round((d - new Date(d.getFullYear(), 0, 1, 12)) / 864e5) + 1, B = 2 * Math.PI * (n - 81) / 364, eq = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B), dec = 0.4093 * Math.sin(2 * Math.PI * (284 + n) / 365), h = Math.acos((Math.sin(-0.0145) - Math.sin(0.7112) * Math.sin(dec)) / (Math.cos(0.7112) * Math.cos(dec))), y = d.getFullYear(), nth = (m, k) => { const f = new Date(y, m, 1, 12); return plus(f, (7 - f.getDay()) % 7 + 7 * (k - 1)); }, dst = d >= nth(2, 2) && d < nth(10, 1); return Math.round(720 - eq - 4 + h * 229.183 + (dst ? 60 : 0)); }
export function makeRule(H) {
  const days = (a, b) => Math.round((dateOf(b) - dateOf(a)) / 864e5), bigSunday = k => ((days(BIG_SUNDAY, k) / 7) % 2 + 2) % 2 === 0, tiny = (k, marks) => { const w = dateOf(k).getDay(); return R.isOpenDay(k, marks) && w !== 6 && !(w === 0 && bigSunday(k)); }, memo = new Map();
  // how many small days there have been since the first (before it: a count backwards, so that they still turn about)
  const small = (k, marks) => { const id = k + '|' + (marks ? [...marks].sort().join() : ''); let n = memo.get(id); if (n !== undefined) return n; n = 0; const a = k < SMALL_FROM ? k : SMALL_FROM, b = k < SMALL_FROM ? SMALL_FROM : k; for (let d = dateOf(a), i = 0; i < 40000; i++, d = plus(d, 1)) { const q = keyOf(d); if (q >= b) break; if (tiny(q, marks)) n++; } if (memo.size > 500) memo.clear(); memo.set(id, n); return n; };
  const R = { key: KART_DAYS_KEY, names: LAYOUTS, H,
    marks() { try { return parseDays(localStorage.getItem(KART_DAYS_KEY)).ok; } catch (e) { return new Set(); } },
    // why it is open on a day, or null: a pure function of the day and his marks
    why(k, marks) { const d = dateOf(k); if (!d) return null; const h = H.holiday(k); if (h) return h; const q = H.day(k); if (q && q.why === 'weekend') return 'weekend'; return marks && marks.has(k) ? 'on the calendar' : null; },
    isOpenDay(k, marks) { return R.why(k, marks) !== null; },
    // the next day it is open after k (k itself when `also`), or null within a year
    next(k, marks, also = false) { let d = dateOf(k); if (!d) return null; if (!also) d = plus(d, 1); for (let i = 0; i < 366; i++, d = plus(d, 1)) { const q = keyOf(d); if (R.isOpenDay(q, marks)) return q; } return null; },
    // the days he has picked a layout for, and the changes made today
    overrides() { try { return parseLayouts(localStorage.getItem(LAYOUT_KEY)); } catch (e) { return {}; } }, rigs() { try { return parseRigs(localStorage.getItem(RIG_KEY)); } catch (e) { return []; } },
    // the layout the rule gives a day ('A' | 'B' | 'C'), or null when the track is shut: a pure function of the day and the days he marked open
    layoutOn(k, marks) { if (!R.isOpenDay(k, marks)) return null; const d = dateOf(k), w = d.getDay(); if (w === 6 || w === 0 && bigSunday(k)) return 'C'; return small(k, marks) % 2 ? 'B' : 'A'; },
    // the same, with his own choice first
    layoutOf(k, marks, over = R.overrides()) { return R.isOpenDay(k, marks) ? own(over, k) && own(LAYOUTS, over[k]) ? over[k] : R.layoutOn(k, marks) : null; },
    prev(k, marks) { let d = dateOf(k); if (!d) return null; for (let i = 0; i < 366; i++) { d = plus(d, -1); const q = keyOf(d); if (R.isOpenDay(q, marks)) return q; } return null; },
    day(k, marks, ext, o = {}) {
      const q = H.day(k, ext); if (!q) return null; const why = R.why(k, marks), open = q.open * M, close = q.close * M, D = { key: k, open: why !== null, why, from: open, to: close, sunset: sunset(k) * M, sessions: [], routines: null, next: null }; if (!D.open) { D.next = R.next(k, marks); const p = R.prev(k, marks); D.layout = null; D.first = p ? R.layoutOf(p, marks, o.over) : 'A'; D.changes = []; return D; }
      for (let s = open + FIRST * M, i = 0; s <= close - LAST * M; s += SLOT, i++) D.sessions.push({ n: i, start: s, end: s + HEAT.back, type: PATTERN[i % PATTERN.length] });
      // what is rigged through the day: as it opens, and every change he asked for, each in the next open-track quarter hour with room for it
      { const over = o.over || R.overrides(), log = (o.rigs || R.rigs()).filter(x => x.day === k), was = R.prev(k, marks), early = open + RIG.morning[0] * M; D.layout = R.layoutOf(k, marks, over); D.scheduled = R.layoutOn(k, marks); D.chosen = own(over, k); D.yesterday = was ? R.layoutOf(was, marks, over) : D.layout; let first = log.length ? log[0].from : D.layout; while (log.length && log[0].at <= early) first = log.shift().to; D.first = first; D.changes = first !== D.yesterday ? [{ from: D.yesterday, to: first, at: early, end: open + RIG.morning[1] * M, morning: true }] : []; let now = first, free = open; D.tomorrow = null;
        for (const x of log) { if (x.to === now) continue; const s = D.sessions.find(s => s.type === 'open' && !s.rig && s.start + SLOT - RIG.minutes * M >= Math.max(x.at, free)); if (!s) { D.tomorrow = x.to; continue; } const at = Math.max(s.start, x.at, free); s.rig = x.to; D.changes.push({ from: now, to: x.to, at, end: at + RIG.minutes * M, asked: x.at }); now = x.to; free = at + RIG.minutes * M; } D.final = now; for (const s of D.sessions) { s.layout = D.first; for (const c of D.changes) if (c.at <= s.start || s.rig === c.to && c.at < s.end) s.layout = c.to; } }
      const last = D.sessions[D.sessions.length - 1].start, A = m => open + m * M, Z = m => last + m * M, r = ROUTINE; D.last = last;
      D.routines = { staffIn: A(r.staffIn), doorsUp: A(r.doorsUp), out: r.out.map(A), ready: r.ready.map(A), walk: r.walk.map(A), in: r.in.map(Z), tuck: r.tuck.map(Z), doorsDown: Z(r.doorsDown), lightsOff: Z(r.lightsOff) }; D.flood = [Math.min(D.sunset - 20 * M, Z(0)), Z(r.lightsOff)]; return D;
    },
    // what is rigged at second t: { layout } or, during a changeover, { layout: the new one, from, change }. On a shut day whatever the last open day left
    layoutAt(D, t) { if (!D) return { layout: 'A' }; if (!D.open) return { layout: D.first || 'A' }; let c = null; for (const x of D.changes) if (x.at <= t) c = x; return !c ? { layout: D.changes.length ? D.changes[0].from : D.first } : t < c.end ? { layout: c.to, from: c.from, change: c } : { layout: c.to }; },
    // the day as lines for a schedule: { at, to, what, kind } in seconds, and the same said in words
    lines(k, marks, ext) {
      const D = R.day(k, marks, ext); if (!D) return []; if (!D.open) return [{ at: D.from, to: D.to, kind: 'closed', what: 'The go-karts are closed today' + (D.next ? `; next open ${R.say(D.next)}` : '') }]; const r = D.routines, L = [{ at: r.staffIn, to: r.staffIn, kind: 'staff', what: 'The kart crew come in' }, { at: r.doorsUp, to: r.out[1], kind: 'garage', what: 'Karts out of the garage' }, { at: r.ready[0], to: r.ready[1], kind: 'garage', what: 'Tyres checked, gas karts fuelled, electric karts unplugged' }, { at: r.walk[0], to: r.walk[1], kind: 'staff', what: 'A marshal walks the track' }];
      for (const s of D.sessions) if (!s.rig) L.push({ at: s.start, to: s.end, kind: s.type, layout: s.layout, what: `${s.type === 'gas' ? 'Gas kart heat' : s.type === 'electric' ? 'Electric kart heat' : 'Open track: time trials'}, layout ${s.layout}` }); for (const c of D.changes) L.push({ at: c.at, to: c.end, kind: 'change', layout: c.to, what: `The track is changed over to layout ${c.to}: ${LAYOUTS[c.to]}` }); if (D.flood[0] > D.from && D.flood[0] < D.to) L.push({ at: D.flood[0], to: D.flood[1], kind: 'lights', what: 'Floodlights on' });
      L.push({ at: r.in[0], to: r.in[1], kind: 'garage', what: 'Karts back in the garage' }, { at: r.tuck[0], to: r.tuck[1], kind: 'garage', what: 'Electric karts on charge, fuel shut off, covers on' }, { at: r.doorsDown, to: r.lightsOff, kind: 'garage', what: 'Garage doors down, lights out' }); return L.sort((a, b) => a.at - b.at); },
    say: k => { const d = dateOf(k); return d ? d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }) : ''; }, words: s => clock12(Math.floor(s / 60)) };
  return R;
}
