import * as P from '../plan.js'; import { HOLES } from '../course.js'; const t0 = performance.now();
let m = []; for (let j = 0; j < P.GH; j += 2) { let r = ''; for (let i = 0; i < P.GW; i++) r += P.FREE[i + j * P.GW] ? P.COST[i + j * P.GW] > 1 ? ':' : ' ' : '#'; m.push(r.split('')); }
for (const h of HOLES) { for (const [L, c] of [[h.teeSpots, 't'], [h.cupSpots, 'c']]) { if (L.length < 4) console.log('few places', h.n, c, L.length); for (const q of L) { const i = Math.floor((q[0] - 24.4) / 0.12), j = Math.floor((q[1] - 19.2) / 0.24); m[j][i] = c; } } const n = HOLES[h.n % 18], p = P.path(h.cupSpots[0], n.teeSpots[0]); console.log(h.n, '->', n.n, P.len(p).toFixed(1), 'm', p.length); }
console.log(m.map(r => r.join('')).join('\n'));
