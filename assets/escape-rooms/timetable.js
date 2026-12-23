// THE ESCAPE ROOMS' TIMETABLE, from schedule.json (Jack: "make it so each room has a game every hour and 15 minutes. 1 hour for the game and 15 to reset.
// stagger the times"), and what the game and his booking page (the site, the same origin on github.io) tell each other through localStorage:
//   midtown.escape.state      the game writes: { installed: { "1": "<set id>" | null … }, updated: ms }  (null: its set is in the store or on the way)
//   midtown.escape.bookings   the game reads:  [{ id, date: "YYYY-MM-DD", room, start: "HH:MM", players, team }]
// What is read is somebody else's text: every field is checked, and anything odd is left out. Nothing leaves the device. No three.js.
export const KEYS = { state: 'midtown.escape.state', bookings: 'midtown.escape.bookings' };
const HM = /^([01]\d|2[0-3]):([0-5]\d)$/, min = s => { const m = HM.exec(s); return m ? +m[1] * 60 + +m[2] : NaN; }, pad = v => String(v).padStart(2, '0'), num = (v, a, b, d) => typeof v === 'number' && isFinite(v) && v >= a && v <= b ? v : d;
// hours(date) → { open, close } in minutes: the building's hours that day (assets/trapdoor/hours.js: weekdays, weekends, holiday weeks, his extended
// days). Without it schedule.json's own open and close stand. T.today is the day meant when none is given.
export function makeTimetable(J, R, hours) {
  J = J && typeof J === 'object' ? J : {}; const open = isNaN(min(J.open)) ? 600 : min(J.open), close = isNaN(min(J.close)) ? 1320 : min(J.close), game = num(J.gameMin, 10, 180, 60), reset = num(J.resetMin, 5, 90, 15), cycle = game + reset, off = {}; for (let n = 1; n <= 10; n++) off[n] = num((J.offsets || {})[n], 0, 600, 0);
  const H = date => (hours && hours(date || T.today)) || { open, close };
  const T = { today: null, hours: H, get open() { return H().open; }, get close() { return H().close; }, game, reset, cycle, off, ahead: num(J.bookAheadDays, 0, 60, 2), cutoff: num(J.bookCutoffMin, 0, 1440, 60),
    slots: (n, date) => { const h = H(date); return Math.max(0, Math.floor((h.close - game - h.open - off[n]) / cycle) + 1); }, start: (n, k, date) => H(date).open + off[n] + k * cycle,      // minutes after midnight; the last game ends by closing
    slotAt: (n, m, date) => { const k = (m - H(date).open - off[n]) / cycle; return Number.isInteger(k) && k >= 0 && k < T.slots(n, date) ? k : -1; },
    dateKey: d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    // the bookings text → { ok: { 'YYYY-MM-DD|room|slot': { id, players, team } }, bad: how many left out }
    parse(text) { const ok = {}; let bad = 0, a = null; try { a = typeof text === 'string' && text.length < 200000 ? JSON.parse(text) : null; } catch (e) { return { ok, bad: 1 }; } if (a === null) return { ok, bad: 0 }; if (!Array.isArray(a)) return { ok, bad: 1 }; for (const b of a.slice(0, 500)) { const good = b && typeof b === 'object' && typeof b.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(b.date) && Number.isInteger(b.room) && b.room >= 1 && b.room <= 10 && typeof b.start === 'string' && !isNaN(min(b.start)), k = good ? T.slotAt(b.room, min(b.start), b.date) : -1; if (k < 0) { bad++; continue; } ok[`${b.date}|${b.room}|${k}`] = { id: String(b.id ?? '').slice(0, 60), players: Number.isInteger(b.players) ? Math.max(1, Math.min(6, b.players)) : 1, team: typeof b.team === 'string' ? b.team.replace(/[^\p{L}\p{N} &'!?.,-]/gu, '').trim().slice(0, 24) : '' }; } return { ok, bad }; },
    read() { try { return T.parse(localStorage.getItem(KEYS.bookings)); } catch (e) { return { ok: {}, bad: 0 }; } },
    state: slots => ({ installed: Object.fromEntries(slots.map(s => [String(s.n), s.built && s.state !== 'empty' && !s.tr ? R.rooms[s.set - 1].id : null])), updated: Date.now() }),
    write(slots) { try { localStorage.setItem(KEYS.state, JSON.stringify(T.state(slots))); return true; } catch (e) { return false; } } };
  return T;
}
