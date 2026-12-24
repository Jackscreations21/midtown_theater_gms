// THE TIMETABLE: what is on the ice on a date, how many come, who books the party room, and when the resurfacer goes out. Pure: the same date, the same day.
//   const W = makeWeek(data);  W.day('2026-12-26') → { sessions: [{ id, i, kind, name, from, to, heads, sold, watch, parties, big }], passes: [{ from, to, before }], open, close }
import { hash, rng, hm, dow, makeCalendar, clamp } from './when.js';
import { PASS } from './plan.js';
export const CLEAR = 130;                                                      // s from the end of a session until the machine moves: everybody is off by then
export function makeWeek(data) {
  const C = makeCalendar(data), memo = new Map(), passFor = PASS.L / data.machine.speed;
  const crowded = k => k === 'public' || k === 'disco';
  function day(date) {
    if (memo.has(date)) return memo.get(date); const type = C.type(date), rows = data.timetable[type], pull = C.pull(date), hol = C.holiday(date), r = rng(hash(date + '|rink')), weather = 0.82 + 0.36 * r(), S = []; let parties = 0; const end = dow(date) === 6 || dow(date) === 0 || !!hol;
    rows.forEach(([kind, a, b, k = 1], i) => {
      const q = rng(hash(`${date}|rink|${i}|${kind}`)), from = hm(a), to = hm(b), s = { id: `${date}|${i}`, seed: hash(`${date}|rink|${i}`), i, kind, from, to, name: data.kinds[kind].name, parties: [], watch: 0 };
      if (crowded(kind)) {
        s.sold = Math.round(clamp(data.capacity.session * k * pull * (hol && type === 'holiday' ? 1.0 : 1) * weather * (0.86 + 0.28 * q()), 6, data.capacity.session)); const kids = kind === 'disco' ? 0.16 : dow(date) === 5 && from > 6e4 ? 0.26 : 0.40; s.kids = Math.round(s.sold * kids); s.heads = s.sold; s.watch = Math.min(22, Math.round(s.sold * (kind === 'disco' ? 0.03 : 0.12)));
        const room = end ? 0.62 : dow(date) === 5 ? 0.35 : 0.12; if (parties < 3 && s.sold > 25 && q() < room * (0.65 + 0.35 * Math.min(1, pull)) && !(S.length && S[S.length - 1].parties.length)) { const n = 9 + Math.floor(q() * 6); s.parties.push({ guests: Math.min(n, s.kids), name: ['Ada', 'Ben', 'Cleo', 'Dev', 'Esme', 'Finn', 'Gus', 'Hana', 'Ivy', 'Jonah', 'Kit', 'Lena', 'Milo', 'Nell', 'Omar', 'Pia', 'Remy', 'Sol', 'Tess', 'Zara'][Math.floor(q() * 20)], age: 6 + Math.floor(q() * 6) }); parties++; }
      } else { const [lo, hi] = data.heads[kind]; s.heads = Math.max(kind === 'learn' || kind === 'camp' ? 8 : 4, Math.round((lo + (hi - lo) * q()) * (lo === hi ? 1 : k * (0.72 + 0.28 * Math.min(1, pull))))); if (kind === 'learn' || kind === 'camp') s.heads = Math.min(30, s.heads); s.sold = s.heads; s.kids = kind === 'learn' ? Math.round(s.heads * (from < 43200 && !end ? 0.35 : 0.85)) : kind === 'camp' || kind === 'practice' || kind === 'youth' ? s.heads : 0; s.watch = kind === 'league' ? 6 + Math.floor(q() * 13) : kind === 'youth' ? 16 + Math.floor(q() * 14) : kind === 'learn' || kind === 'practice' ? 6 + Math.floor(q() * 7) : kind === 'camp' ? 0 : Math.floor(q() * 4); }
      s.big = s.sold >= 60; S.push(s);
    });
    // the machine: in every gap, and before the first (the ice made ready) and after the last
    const passes = [{ from: S[0].from - CLEAR - passFor - 240, before: 0 }]; for (let i = 0; i < S.length; i++) passes.push({ from: S[i].to + CLEAR, before: i + 1 }); for (const p of passes) p.to = p.from + passFor;
    const D = { date, type, holiday: hol, pull, sessions: S, passes, open: S[0].from - 1800, close: S[S.length - 1].to + 1800 }; memo.set(date, D); if (memo.size > 800) memo.delete(memo.keys().next().value); return D;
  }
  // what is on at t: { s: the session, next, pass, gap }
  function at(date, t) { const D = day(date), s = D.sessions.find(q => t >= q.from && t < q.to) || null, next = D.sessions.find(q => q.from > t) || null, pass = D.passes.find(p => t >= p.from && t < p.to) || null, last = D.sessions.filter(q => q.to <= t).pop() || null; return { D, s, next, pass, last, open: t >= D.open && t < D.close }; }
  return { day, at, cal: C, passFor, crowded };
}
