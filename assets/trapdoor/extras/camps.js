// THE SUMMER CAMPS: on weekdays of the school summer holidays, day camps and summer programmes by the coachload, each in its own T-shirt, one price a child with a
// slice of pizza. They go round in sixes, every other six with a leader. venue.json's `camps` has the figures; hours.json's `summer` says when. Pure: no three.js.
//   campsOf(key, hoursOfTheDay, venue, rng, hash) → [{ id, n (which of the day's), name, shirt, kids, at (minute they come in), kinds }]
//   campParties(camp, book, hash, rng, closeSecond) → parties, as crowd.js makes parties. book(kind, party, second) is crowd.js's own: a camp takes only what is free
const GO = ['arcade', 'bowling'];                                      // where a six goes when what it came for is full
export const SHIRT = /\|c(\d+)-/;                                       // a camp's number, in the id of any of its parties and in the name of any of its bodies (folk.js)
export function campsOf(key, q, V, rng, hash) {
  const C = V.camps; if (!C || !q || !q.summer || q.type !== 'weekday') return []; const r = rng(hash(key + '|the camps')), dow = new Date(key + 'T12:00').getDay(), n = Math.max(1, (C.aDay[dow - 1] || 0) + Math.floor(3 * r()) - 1), names = C.names.slice(), kinds = C.programmes.filter(p => p.kinds.every(k => V.attractions[k] && V.attractions[k].ready)), out = []; if (!kinds.length) return out;
  for (let i = 0; i < n && names.length; i++) { const [name] = names.splice(Math.floor(r() * names.length), 1), p = kinds[Math.floor(r() * kinds.length)]; out.push({ id: `${key}|c${i}`, n: i, name, shirt: i % C.shirts.length, kids: C.min + Math.floor(r() * (C.max - C.min + 1)), at: Math.max(q.open + 10, C.from + C.apart * i + Math.floor(12 * r())), programme: p.id, kinds: p.kinds }); }
  return out;
}
export function campParties(c, book, hash, rng, close) {
  const out = [], r = rng(hash(c.id)); let left = c.kids, i = 0;
  while (left > 0) {
    const lead = i % 2 === 0, k = Math.min(left, lead ? 5 : 6), size = k + (lead ? 1 : 0), id = `${c.id}-${i}`, kids = Array.from({ length: size }, (_, j) => !lead || j > 0), p = { id, seed: hash(id), size, kids, tall: kids.map(x => x ? 1.18 + 0.3 * r() : 1.62 + 0.2 * r()), name: c.name, camp: c.n, group: c.id, arrive: c.at * 60 + 16 * i, leave: 0, bags: false, plan: [] }; left -= k;
    // (one desk stop for the whole camp: the first leader's; the others straight on up)
    let t = p.arrive + 45; if (i === 0) p.plan.push({ do: 'desk', from: t, to: t += 90 }); t += 170; const L = c.kinds.slice(); if (i % 2) L.reverse(); let ate = false; const eat = () => { const s = book('cafe', p, t); if (s) { ate = true; p.plan.push(s); t = s.to + 150; } };
    L.forEach((what, j) => { if (j && !ate) eat(); let s = null; for (const w of [what, ...GO.filter(g => g !== what)]) if (!p.plan.some(x => x.do === w) && (s = book(w, p, t))) break; if (s) { p.plan.push(s); t = s.to + 170; } }); if (!ate) eat();
    if (p.plan.some(s => s.do !== 'desk' && s.do !== 'cafe') && t < close - 300) { p.leave = t + 50; out.push(p); } i++;
  } return out;
}
