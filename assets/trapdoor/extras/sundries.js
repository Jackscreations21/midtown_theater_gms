// PICTURES, LOCKERS AND SOCKS: the small things a party pays for on the way (venue.json's `sundries`). Pure: a party's own number decides, so the crowd (who walks to the
// kiosk or the lockers), the books (what they paid) and the check all see the same people. docs/trapdoor/extras.md.
//   sundriesOf(party, V) → [{ k: 'photo' | 'locker' | 'sock', where: 'f1' | 'yard' | 'f3' | 'f4', at (seconds), n, price }]     kiosk(party, V) → does this party stop at the lobby's kiosk?
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13; return (h >>> 0) / 4294967296; };
const ACT = new Set(['karts', 'climb', 'bowling', 'lasertag', 'minigolf', 'axe', 'vr', 'escape', 'arcade']), payer = p => !p.his && !p.corp && !p.package && !p.league && !p.member && p.camp === undefined;
export function kiosk(p, V) { const J = V.sundries; if (!J || !payer(p)) return false; const did = p.plan.filter(s => ACT.has(s.do)), kids = p.kids.some(k => k); return did.some(s => s.do !== 'arcade') && hash(p.id + '|kiosk') < J.photo.kiosk * (kids ? 1.6 : 1); }
export function sundriesOf(p, V) {
  const J = V.sundries, out = []; if (!J || !payer(p)) return out; const h = w => hash(`${p.id}|${w}`), put = (k, where, at, n) => { if (n > 0) out.push({ k, where, at: Math.round(at), n, price: J[k].price }); };
  for (const s of p.plan) {
    // a print of what they have just done, at the hut or the climbing desk as they come off
    if (s.do === 'karts' && h('kartphoto') < J.photo.karts) put('photo', 'yard', s.to - 60, 1 + (p.size > 2 && h('kp2') < 0.35 ? 1 : 0)); if (s.do === 'climb' && h('climbphoto') < J.photo.climb) put('photo', 'f3', s.to - 60, 1); if (s.do === 'photo') put('photo', 'f1', s.from + 30, 1);
    // socks for whoever came without: with the hired shoes
    if (s.do === 'climb' || s.do === 'bowling') { let n = 0; for (let i = 0; i < p.size; i++) if (h(`sock${s.do}${i}`) < J.sock[s.do]) n++; put('sock', s.do === 'climb' ? 'f3' : 'f4', s.from + 20, n); }
  }
  const L = p.plan.find(s => s.do === 'lockers'); if (L) put('locker', 'f1', L.from + 15, Math.ceil(p.size / J.locker.share)); return out;
}
// a day's, added up: → { photo: { yard: { n, sum }, … }, locker: …, sock: … } up to second t
export const tally = (list, t = 1e9) => { const o = {}; for (const q of list) if (q.at <= t) { const x = (o[q.k] ??= {})[q.where] ??= { n: 0, sum: 0 }; x.n += q.n; x.sum += q.n * q.price; } return o; };
