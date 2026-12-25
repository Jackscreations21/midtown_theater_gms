// WHAT THE BOOKS SAY IS ON THE ROAD (assets/money/own.js, only read, only through what it already gives out: bought(), tours(now), filmingOn(date)).
//   makeRoadBooks({ own: () => the books' `own`, or null while they are not in }) → { jobs(date), films(date), ready }
// A job: { show, from: the day its tour was bought, ready: the day its second set is finished, trips: [{ from: a Monday, end: the Monday after its last week }] }.
import { plusDays } from './when.js';
export function makeRoadBooks({ own }) {
  let at = '', memo = [];
  function read(o, date) {
    const out = [], seen = new Set(); for (const b of o.bought()) { if (b.kind !== 'tour' || seen.has(b.id) || b.date > date) continue; seen.add(b.id); const show = b.id.slice(2), trips = []; let ready = null, k = b.date;
      // (tours(now) names the trip going or booked on a day; asked again from the end of each it names them all, those over too)
      for (let i = 0; i < 60; i++) { const T = o.tours({ key: k, t: 0 }).find(s => s.id === show); if (!T) break; ready = T.ready; if (!T.trip) break; const end = plusDays(T.trip.from, T.trip.weeks * 7); trips.push({ from: T.trip.from, end }); if (T.trip.from > date) break; k = end; }
      if (ready) out.push({ show, from: b.date, ready, trips }); }
    return out;
  }
  return {
    get ready() { return !!own(); }, get any() { const o = own(); return !!o && o.bought().some(b => b.kind === 'tour' || b.kind === 'film'); },
    // asked once a second; worked out again only when the day or what he owns has changed
    jobs(date) { const o = own(); if (!o) return null; const L = o.bought().filter(b => b.kind === 'tour'), now = L.length ? o.tours({ key: date, t: 0 }).map(s => s.trip ? s.id + s.trip.from + s.trip.weeks : '').join() : '', k = `${date}|${L.map(b => b.id + b.date).join()}|${now}`; if (k !== at) { memo = L.length ? read(o, date) : []; at = k; } return memo; },
    films(date) { const o = own(); return o && o.filmingOn ? o.filmingOn(date) : null; },
  };
}
