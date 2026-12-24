// THE MONEY: who came to The Trapdoor on a date, from the building's own files (nothing of the building is loaded or drawn): its hours, its crowd's
// plan, the escape rooms' timetable and teams. The same people the game shows, so what they pay is what he sees. On a page without The
// Trapdoor (the escape rooms alone, before it) the escape rooms are all there is.
//   const V = await loadVenue({ building, opened(k) → 'YYYY-MM-DD' | null, extended() → Set, now() → 'YYYY-MM-DD' }); V.day('2026-12-26') →
//   { hours: { open, close (minutes), type: 'weekday' | 'weekend', why }, open: ['escape', …], building, visits: { bowling: [{ at (seconds), size }], … } }
const GRACE = 20 * 60;      // (venue.js of the building: teams with a booking are let in this long before the hour)
const json = async f => { const r = await fetch(new URL(f, import.meta.url)); if (!r.ok) throw new Error(`${f} ${r.status}`); return r.json(); };
export async function loadVenue(o) {
  const get = o.get || json, take = o.take || (f => import(f)), [R, X, S, pl, tt, vi] = await Promise.all([get('../escape-rooms/rooms.json'), get('../escape-rooms/complex.json'), get('../escape-rooms/schedule.json'), take('../escape-rooms/plan.js'), take('../escape-rooms/timetable.js'), take('../escape-rooms/visits.js')]);
  const B = o.building ? await Promise.all([get('../trapdoor/venue.json'), get('../trapdoor/hours.json'), take('../trapdoor/hours.js'), take('../trapdoor/crowd.js'), take('../trapdoor/bookings.js')]) : null;
  return makeVenueDays({ ...o, R, X, S, ...pl, ...tt, ...vi, ...(B ? { V: B[0], H: B[2].makeHours(B[1]), makeCrowd: B[3].makeCrowd, BK: B[4] } : {}) });
}
export function makeVenueDays({ R, X, S, makePlan, makeTimetable, makeVisits, V = null, H = null, makeCrowd = null, BK = null, booked = () => BK ? BK.bookedText() : '', kartDays = () => BK && V ? BK.kartDays(V.attractions.karts) : new Set(), opened, extended = () => H ? H.extended() : new Set(), bookings = null }) {
  const hoursOf = key => H ? H.day(key, extended()) : null, TT = makeTimetable(S, R, H ? hoursOf : undefined), vis = makeVisits(R, X, makePlan(X), TT), sunday = key => { const d = new Date(key + 'T12:00').getDay(); return d === 0 || d === 6; };
  const hours = key => hoursOf(key) || { open: TT.open, close: TT.close, type: sunday(key) ? 'weekend' : 'weekday', why: sunday(key) ? 'weekend' : null };
  const mine = () => { try { return (bookings ? TT.parse(bookings()) : TT.read()).ok; } catch (e) { return {}; } };      // (his own bookings: he plays free, and no team has that hour)
  // the escape rooms' teams, as the building counts them in and out (assets/trapdoor/venue.js, teams): the crowd's plan makes room for them
  function teams(key) { const q = hours(key), we = q.type === 'weekend', out = [], his = mine(); for (const r of X.rooms) { const n = r.number; for (let k = 0; k < TT.slots(n, key); k++) { const G = vis.game(key, n, k, we); if (!G.taken || his[`${key}|${n}|${k}`]) continue; let t0 = 1e9, t1 = 0; for (let i = 0; i < G.size; i++) { const P = vis.person(G, i); t0 = Math.min(t0, P[0].a); t1 = Math.max(t1, P[P.length - 1].b); } out.push({ id: 'esc|' + G.key, size: G.size, arrive: Math.max(q.open * 60 - GRACE, t0 - 330), leave: t1 + 150 }); } } return out; }
  const openOn = key => ['escape', 'arcade', 'bowling', 'lasertag', 'minigolf', 'karts'].filter(k => { if (k === 'karts' && !(BK && V && BK.kartsOn(key, H, kartDays()))) return false; if (k !== 'escape' && !(V && V.attractions[k] && V.attractions[k].ready)) return false; const d = opened(k); return !!d && d <= key; });
  const onHis = (key, q) => BK && V ? BK.bookedOn(booked(), key, q, V).ok : [];      // (his own lanes, matches and rooms on The Trapdoor's floors, booked on the website)
  const stamp = key => { if (V && V.opens !== undefined && !(typeof V.opens === 'string' && key >= V.opens)) return '|shut'; const his = Object.keys(mine()).filter(k => k.startsWith(key)).join(); return `|${openOn(key).join('+')}|${H ? hours(key).type : ''}|${his}|${BK && V ? BK.stampOf(onHis(key, hours(key))) : ''}`; }, last = { k: null, D: null };
  // (before the building's opening date, venue.json's `opens`: nobody, nothing sold)
  const shutOn = key => V && V.opens !== undefined && !(typeof V.opens === 'string' && key >= V.opens) ? V.opens || 'tba' : null;
  function day(key) {
    { const s = shutOn(key); if (s) return { hours: hours(key), open: [], building: !!V, visits: {}, shut: s, floors: V.floors.length }; }
    const ck = key + stamp(key); if (last.k === ck) return last.D; const open = openOn(key), T = teams(key), visits = { escape: T.map(p => ({ at: p.arrive, size: p.size })) };
    if (V) { const D = makeCrowd(V, H, { open, extra: () => T, booked: onHis, kartDays }).day(key, extended()); for (const k of open) if (k !== 'escape') visits[k] = (D.visits[k] || []).filter(v => !v.his).map(v => ({ at: v.from, size: v.size })); for (const k of ['cafe', 'party', 'shop']) visits[k] = D.parties.filter(p => !p.his).flatMap(p => p.plan.filter(s => s.do === k).map(s => ({ at: s.from, size: p.size }))); }
    if (!open.includes('escape')) visits.escape = []; const y = V && V.attractions.karts, d = y && y.ready && opened('karts'); last.k = ck; return last.D = { hours: hours(key), open, building: !!V, visits, yard: !!d && d <= key };
  }
  return { day, stamp, hours, building: !!V, openOn, print: JSON.stringify([V && V.opens, V && V.attractions, H && H.crowd, S]), ready: () => V ? Object.keys(V.attractions).filter(k => V.attractions[k].ready && !V.attractions[k].own) : ['escape'] };
}
