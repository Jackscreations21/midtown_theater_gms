/* DOUBLE, DOUBLE: THE CREW'S PLAN → assets/double-double-crew.json (docs/double-double-production.md, THE CREW).
   Run in the page with the show on, from a server that sends no-store: `const { plan } = await import('./tools/double-double-crew.js'); await plan(MIDTOWN.doubleDouble)` returns the
   file's contents. After any change to the sets' moves (plan.js) run it again. The planning is tools/worst-kept-secret-crew.js; here is what this stage has standing on it. */
import { plan as work } from './worst-kept-secret-crew.js';
export function plan(W, o = {}) {
  const S = W.api.sets, H = S.handling, need = (S.flown.flatMap(f => f.moves).filter(m => m.scene === 'dd-intermission').reduce((a, m) => Math.max(a, m.t1), 0)) || 727;
  return work(W, Object.assign({}, o, { show: {
    tool: 'double-double-crew.js', sets: [S], interval: ['dd-intermission', Math.ceil(need) + 8], deep: 12.9, out: (x, z) => Math.abs(x) >= 9.75 || z >= 13.6,   // (the scene store is through the back wall)
    pieces: () => Object.fromEntries(Object.entries(H).map(([n, q]) => [n, { g: S.pieces[n].group, w: q.w, d: q.d, h: Math.min(q.h, 1.8), hands: n === 'desk' ? 0 : q.hands }])),   // (Robin's desk goes by itself, Robin in the chair: nobody's hands on it, ever)
    // the screen; the two frames' legs; the stair holes; the walls; in a change the cloths and walls that hang upstage
    wall: (id, x, z) => { const a = Math.abs(x); return (a < 9.4 && z < 1.05) || (a > 7.5 && a < 9.45 && ((z > 0.9 && z < 1.45) || (z > 3.85 && z < 4.4))) || (a > 13.5 && a < 15.7 && z > 2.3 && z < 9.4) || x > 19.5 || x < -16.6 || (id !== 'dd-intermission' && a < 8.8 && z > (/a2-s[1-4]/.test(id) ? 8.6 : 7.8) && z < 9.5); },
  } }));
}
