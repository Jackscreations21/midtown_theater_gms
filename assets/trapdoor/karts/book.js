// SELLING THE HEATS: one party into the next session with room. Used by the building's crowd (crowd.js book()), the preview page and the tests. No three.js.
import { HEAT } from './rule.js'; import { rng, hash } from '../crowd.js';
export const SELL = 7, UNIT = { gas: 0, electric: 1 };                                // eight karts, the eighth kept for him or a walk-in
// day: rule.js's day; party: { size }; notBefore: seconds; taken: Map start → people sold; within: how long they will wait, seconds → a step of a visit, or null
export function bookKarts({ day, party, notBefore = 0, taken, within = 3000 }) {
  if (!day || !day.open || party.size > SELL) return null; for (const s of day.sessions) { if (s.type === 'open' || s.start + HEAT.arrive < notBefore) continue; if (s.start + HEAT.arrive > notBefore + within) return null; const n = (taken && taken.get(s.start)) || 0; if (n + party.size > SELL) continue; if (taken) taken.set(s.start, n + party.size); return { do: 'karts', unit: UNIT[s.type], from: s.start + HEAT.arrive, start: s.start, end: s.end, to: s.start + HEAT.leave, slot: 'karts|' + s.start }; } return null;
}
// a day's visits by themselves, for the preview and the tests (in the building the crowd makes them): full 0…1
export function sampleDay(day, full = 0.75) {
  if (!day || !day.open) return []; const r = rng(hash(day.key + '|karts alone')), taken = new Map(), out = []; let n = 0; const N = ['The Marshes', 'The Okafors', 'Ines and Hugo', 'Milo and 2 friends', 'The Tanakas', 'Nia', 'The Garlands', 'Wes and Tess', 'The Quigleys', 'Rosa and 3 friends', 'The Novaks', 'Jay'];
  for (const s of day.sessions) { if (s.type === 'open') continue; const hour = s.start / 3600, busy = full * (hour < 10 ? 0.55 : hour > 21 ? 0.6 : 1); for (let k = 0; k < 5; k++) { if (r() > busy) continue; const fam = r() < 0.5, size = 1 + Math.floor(r() * 4), kids = Array.from({ length: size }, (_, i) => fam && i > 0 && (i > 1 || r() < 0.6)), tall = kids.map(q => q ? 1.12 + 0.36 * r() : 1.58 + 0.26 * r()), st = bookKarts({ day, party: { size }, notBefore: s.start + HEAT.arrive, taken, within: 0 }); if (!st) continue; const id = `${day.key}|k${n++}`; out.push({ id: id + '|karts', party: id, seed: hash(id), name: N[Math.floor(r() * N.length)], size, kids, tall, from: st.from, to: st.to, start: st.start, end: st.end, unit: st.unit, slot: st.slot }); } }
  return out;
}
