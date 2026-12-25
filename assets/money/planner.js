// THE HOURS PLANNER, RUNNING (extras/planner.js does the reckoning, off the page's thread): once he has bought it, today and the week ahead are planned, one day at a
// time, and kept in localStorage midtown.trapdoor.planned, where hours.js finds them. A day that has begun keeps its hours. A booking, a league or a mark on his
// calendar that changes a day to come has it planned again, with every booking kept. Days that passed while the page was shut are planned as they would have been.
// Asked once a second by the books' readout (ledger.js, balance): no timer of its own.
import { plusDays, dateOf } from './ledger.js'; import { PLAN_KEY, parsePlans, entryOf } from '../trapdoor/extras/planner.js';
export const ITEM = 'x:hours-planner';
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
const list = t => { try { const a = JSON.parse(t || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
// o: { owned() → { from } | null, io, J (planner.json), H (hours.js's), opened(k), kinds, ask(message) → Promise of a plan, changed() }
export function hoursDesk(o) {
  const { io, J, H } = o, D = { busy: null, err: '', last: -1e9 }; let text = null, P = null;
  const read = () => { const t = io.get(PLAN_KEY); if (P === null || t !== text) { text = t; P = parsePlans(t); } return P; }, write = () => { const out = JSON.stringify({ v: 1, on: P.on, days: P.days }); io.put(PLAN_KEY, out); text = io.get(PLAN_KEY); if (text !== out) P = parsePlans(text); o.changed(); };
  const S = () => ({ cal: [...H.extended()].filter(e => !e.includes(' plan ')), marks: list(io.get('midtown.trapdoor.kartDays')).filter(x => typeof x === 'string'), booked: io.get('midtown.trapdoor.bookings') || '', escape: io.get('midtown.escape.bookings') || '[]', leagues: (() => { try { return JSON.parse(io.get('midtown.trapdoor.leagues') || 'null'); } catch (e) { return null; } })() });
  const bookedOn = (s, k) => list(s.booked).concat(list(s.escape)).filter(b => b && b.date === k), sigOf = (s, k) => hash(JSON.stringify([bookedOn(s, k), s.leagues, s.marks.includes(k), s.cal.filter(e => e.startsWith(k)), H.day(k, new Set(s.cal.filter(e => e.startsWith(k))))]));
  // the first day it has a say in: the day he bought it if that was before anybody could be up, else the next
  const since = () => { const b = o.owned(); return b ? plusDays(b.from, 1) : null; };
  // the next day that wants planning: today, the days ahead, then what went by unplanned
  function next(now, s) { const a = since(); if (!a || !read().on) return null; const to = plusDays(now.key, J.daysAhead - 1), want = k => { if (k < a) return false; const p = P.days[k]; return !p || (k > now.key && p.sig !== sigOf(s, k)); }; for (let k = now.key; k <= to; k = plusDays(k, 1)) if (want(k)) return k; for (let k = a; k < now.key; k = plusDays(k, 1)) if (!P.days[k] && !(P.gaps && P.gaps[k])) return k; return null; }
  async function step(now) {
    if (D.busy) return; const s = S(), k = next(now, s); if (!k) return; const sig = sigOf(s, k); D.busy = k; D.err = '';
    try { read(); const was = P.days[k] && !P.days[k].same ? P.days[k] : null, ext = s.cal.concat(Object.entries(P.days).filter(([, p]) => !p.same).map(([d, p]) => entryOf(d, p))), plan = await o.ask({ key: k, was, state: { ext, marks: s.marks, booked: s.booked, escape: s.escape, leagues: s.leagues, opened: Object.fromEntries(o.kinds.map(x => [x, o.opened(x)])) } });
      read(); if (plan && P.on && o.owned() && sigOf(S(), k) === sig) { const { key, tried, ...p } = plan; void key; void tried; P.days[k] = { ...p, sig }; for (const d in P.days) if (d < now.key && P.days[d].by) delete P.days[d].by; write(); } }
    catch (e) { D.err = String(e && e.message || e); D.stop = true; console.error('hours planner:', e); } finally { D.busy = null; }
  }
  D.tick = now => { if (D.stop || !o.owned() || performance.now() - D.last < 1500) return; D.last = performance.now(); step(now); };
  D.step = step; D.next = now => next(now, S());
  // off: the days to come go back to the ordinary hours, but for one somebody has booked under the planned ones; today stays as it opened
  D.set = (on, now) => { if (!o.owned()) return { ok: false, why: 'The hours planner is not yours yet' }; read(); const s = S(); P.on = !!on; if (!on) for (const k of Object.keys(P.days)) if (k > now.key && !(bookedOn(s, k).length && !P.days[k].same)) delete P.days[k]; D.stop = false; write(); return { ok: true }; };
  D.view = now => {
    const b = o.owned(); if (!b) return null; read(); const a = since(), s = S(), cal = new Set(s.cal), days = [], T = { in: 0, out: 0, was: 0, n: 0 }; for (let i = 0; i < J.daysAhead; i++) { const k = plusDays(now.key, i), p = P.days[k], q = H.day(k, cal), row = { key: k, open: q.open, close: q.close, shut: false, state: k < a ? 'before' : !P.on && !p ? 'off' : !p ? 'working' : p.why === 'his' ? 'his' : 'planned' };
      if (p && p.why !== 'his') { Object.assign(row, p.shut ? { shut: true } : p.same ? {} : { open: p.open, close: p.close }, { same: !!p.same, in: p.in, out: p.out, net: p.in - p.out, was: p.was, wasOpen: p.wasOpen, wasClose: p.wasClose, by: p.by || [], booked: p.why === 'booked' }); T.in += p.in; T.out += p.out; T.was += p.was; T.n++; } days.push(row); }
    let gain = 0, n = 0; for (const k in P.days) if (k < now.key && P.days[k].why !== 'his') { gain += P.days[k].in - P.days[k].out - P.days[k].was; n++; } return { on: P.on, from: a, days, sum: { ...T, net: T.in - T.out, more: T.in - T.out - T.was }, soFar: { gain, days: n }, busy: D.busy, err: D.err };
  };
  return D;
}
// in the page: the worker, and the building told when a plan changes
export function browserDesk(own, { io, J, H, opened, kinds }) {
  let w = null, n = 0; const wait = new Map(), ask = m => new Promise((res, rej) => { if (!w) { w = new Worker(new URL('../trapdoor/extras/planner.worker.js', import.meta.url), { type: 'module' }); w.onmessage = e => { const q = wait.get(e.data.id); wait.delete(e.data.id); if (q) e.data.error ? q[1](new Error(e.data.error)) : q[0](e.data.plan); }; w.onerror = e => { for (const q of wait.values()) q[1](new Error(e.message || 'the planner did not start')); wait.clear(); w = null; }; } wait.set(++n, [res, rej]); w.postMessage({ id: n, ...m }); });
  return hoursDesk({ owned: () => own.has(ITEM), io, J, H, opened, kinds, ask, changed: () => { own.forget(); const T = globalThis.MIDTOWN && MIDTOWN.trapdoor && MIDTOWN.trapdoor.v; if (T && T.readExtended) T.readExtended(); } });
}
void dateOf;
