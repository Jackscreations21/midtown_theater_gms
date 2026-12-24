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
// the three layouts and when each is rigged: A in the morning, B through the day, C, the one that goes underground, from the late afternoon; in the holiday weeks C comes on earlier. A changeover
// takes an open-track quarter hour, the one nearest the time given (minutes after midnight), so no heat is ever moved. The night leaves the last layout standing, and the crew put A back before the doors open
export const LAYOUTS = { A: 'The Back Lot', B: 'The Long Way Back', C: 'The Underground Run' }, RIG = { morning: [-26.5, -16.5], minutes: 10, plain: [['A', 0], ['B', 750], ['C', 1050]], holiday: [['A', 0], ['B', 690], ['C', 870]] };
// one session, seconds from its start S (the booked time): the visitors' and the karts' clock
export const HEAT = { arrive: -420, desk: -385, change: -330, brief: [-250, -130], belt: -55, out: 0, green: 45, flag: 45 + RACE, back: 618, podium: [680, 745], leave: 840 };
const plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12);
// sunset in New York, minutes after midnight, summer time counted: within a few minutes, which is all a floodlight needs
export function sunset(key) { const d = dateOf(key); if (!d) return 1080; const n = Math.round((d - new Date(d.getFullYear(), 0, 1, 12)) / 864e5) + 1, B = 2 * Math.PI * (n - 81) / 364, eq = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B), dec = 0.4093 * Math.sin(2 * Math.PI * (284 + n) / 365), h = Math.acos((Math.sin(-0.0145) - Math.sin(0.7112) * Math.sin(dec)) / (Math.cos(0.7112) * Math.cos(dec))), y = d.getFullYear(), nth = (m, k) => { const f = new Date(y, m, 1, 12); return plus(f, (7 - f.getDay()) % 7 + 7 * (k - 1)); }, dst = d >= nth(2, 2) && d < nth(10, 1); return Math.round(720 - eq - 4 + h * 229.183 + (dst ? 60 : 0)); }
export function makeRule(H) {
  const R = { key: KART_DAYS_KEY, H,
    marks() { try { return parseDays(localStorage.getItem(KART_DAYS_KEY)).ok; } catch (e) { return new Set(); } },
    // why it is open on a day, or null: a pure function of the day and his marks
    why(k, marks) { const d = dateOf(k); if (!d) return null; const h = H.holiday(k); if (h) return h; const q = H.day(k); if (q && q.why === 'weekend') return 'weekend'; return marks && marks.has(k) ? 'on the calendar' : null; },
    isOpenDay(k, marks) { return R.why(k, marks) !== null; },
    // the next day it is open after k (k itself when `also`), or null within a year
    next(k, marks, also = false) { let d = dateOf(k); if (!d) return null; if (!also) d = plus(d, 1); for (let i = 0; i < 366; i++, d = plus(d, 1)) { const q = keyOf(d); if (R.isOpenDay(q, marks)) return q; } return null; },
    day(k, marks, ext) {
      const q = H.day(k, ext); if (!q) return null; const why = R.why(k, marks), open = q.open * M, close = q.close * M, D = { key: k, open: why !== null, why, from: open, to: close, sunset: sunset(k) * M, sessions: [], routines: null, next: null }; if (!D.open) { D.next = R.next(k, marks); return D; }
      for (let s = open + FIRST * M, i = 0; s <= close - LAST * M; s += SLOT, i++) D.sessions.push({ n: i, start: s, end: s + HEAT.back, type: PATTERN[i % PATTERN.length] });
      // the layouts: which open sessions are given up to a changeover
      { const P = (H.holiday(k) ? RIG.holiday : RIG.plain), opens = D.sessions.filter(s => s.type === 'open'); D.changes = [{ from: P[P.length - 1][0], to: P[0][0], at: open + RIG.morning[0] * M, end: open + RIG.morning[1] * M, morning: true }]; for (let i = 1; i < P.length; i++) { const before = D.changes[i - 1], free = opens.filter(s => !s.rig && s.start > before.at + 1800); let b = null; for (const s of free) if (!b || Math.abs(s.start - P[i][1] * M) < Math.abs(b.start - P[i][1] * M)) b = s; if (!b) break; b.rig = P[i][0]; D.changes.push({ from: before.to, to: P[i][0], at: b.start, end: b.start + RIG.minutes * M }); } for (const s of D.sessions) s.layout = D.changes.filter(c => c.at <= s.start).pop().to; }
      const last = D.sessions[D.sessions.length - 1].start, A = m => open + m * M, Z = m => last + m * M, r = ROUTINE; D.last = last;
      D.routines = { staffIn: A(r.staffIn), doorsUp: A(r.doorsUp), out: r.out.map(A), ready: r.ready.map(A), walk: r.walk.map(A), in: r.in.map(Z), tuck: r.tuck.map(Z), doorsDown: Z(r.doorsDown), lightsOff: Z(r.lightsOff) }; D.flood = [Math.min(D.sunset - 20 * M, Z(0)), Z(r.lightsOff)]; return D;
    },
    // what is rigged at second t: { layout } or, during a changeover, { layout: the new one, from, change }. On a shut day whatever the last open day left: C
    layoutAt(D, t) { if (!D || !D.open) return { layout: 'C' }; let c = null; for (const x of D.changes) if (x.at <= t) c = x; return !c ? { layout: D.changes[0].from } : t < c.end ? { layout: c.to, from: c.from, change: c } : { layout: c.to }; },
    // the day as lines for a schedule: { at, to, what, kind } in seconds, and the same said in words
    lines(k, marks, ext) {
      const D = R.day(k, marks, ext); if (!D) return []; if (!D.open) return [{ at: D.from, to: D.to, kind: 'closed', what: 'The go-karts are closed today' + (D.next ? `; next open ${R.say(D.next)}` : '') }]; const r = D.routines, L = [{ at: r.staffIn, to: r.staffIn, kind: 'staff', what: 'The kart crew come in' }, { at: r.doorsUp, to: r.out[1], kind: 'garage', what: 'Karts out of the garage' }, { at: r.ready[0], to: r.ready[1], kind: 'garage', what: 'Tyres checked, gas karts fuelled, electric karts unplugged' }, { at: r.walk[0], to: r.walk[1], kind: 'staff', what: 'A marshal walks the track' }];
      for (const s of D.sessions) if (!s.rig) L.push({ at: s.start, to: s.end, kind: s.type, layout: s.layout, what: `${s.type === 'gas' ? 'Gas kart heat' : s.type === 'electric' ? 'Electric kart heat' : 'Open track: time trials'}, layout ${s.layout}` }); for (const c of D.changes) L.push({ at: c.at, to: c.end, kind: 'change', layout: c.to, what: `The track is changed over to layout ${c.to}: ${LAYOUTS[c.to]}` }); if (D.flood[0] > D.from && D.flood[0] < D.to) L.push({ at: D.flood[0], to: D.flood[1], kind: 'lights', what: 'Floodlights on' });
      L.push({ at: r.in[0], to: r.in[1], kind: 'garage', what: 'Karts back in the garage' }, { at: r.tuck[0], to: r.tuck[1], kind: 'garage', what: 'Electric karts on charge, fuel shut off, covers on' }, { at: r.doorsDown, to: r.lightsOff, kind: 'garage', what: 'Garage doors down, lights out' }); return L.sort((a, b) => a.at - b.at); },
    say: k => { const d = dateOf(k); return d ? d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }) : ''; }, words: s => clock12(Math.floor(s / 60)) };
  return R;
}
