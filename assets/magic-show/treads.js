/* THE FIFTH ACE: THE TREADS  (assets/magic-show/treads.js). The show's own steps from the stalls to the forestage, which stands level with the stage all evening: five risers against its
   house-right end, at the foot of the aisle; black, a white nosing on every edge, a handrail each side. They stand there from the doors to the last light. Where: TREADS in track.js. */
import { TREADS, STALLS } from './track.js';
export function treads(THREE, W, mat, bag) {
  const { top: t, foot: f, n, w } = TREADS, L = Math.hypot(f[0] - t[0], f[1] - t[1]), go = 0.27, up = -STALLS / n, b = new W.Bench(THREE, bag), K = '#15161a', D = '#0c0d10', E = '#e9e6da', M = '#3a3d45'; void L;
  for (let i = 1; i < n; i++) { const y = STALLS + up * i, z = (n - i - 0.5) * go; b.box(K, w, 0.035, go + 0.02, 0, y - 0.018, z); b.box(D, w - 0.06, up - 0.03, 0.018, 0, y - up / 2 - 0.018, z + go / 2 - 0.02); b.box(E, w, 0.012, 0.035, 0, y + 0.001, z + go / 2 - 0.006); }
  b.box(E, w, 0.006, 0.035, 0, 0.004, -0.02);
  for (const s of [-1, 1]) { const x = s * (w / 2 + 0.015); for (let i = 1; i < n; i++) { const y = STALLS + up * i, z = (n - i - 0.5) * go; b.box(D, 0.03, y - STALLS, go, x, (y + STALLS) / 2, z); }
    const rail = (y0, z0, y1, z1, r) => { const l = Math.hypot(y1 - y0, z1 - z0); b.cyl(M, r, r, l, 10, x, (y0 + y1) / 2, (z0 + z1) / 2, Math.atan2(z1 - z0, y1 - y0)); }; const z1 = (n - 1.5) * go, y1 = STALLS + up; rail(y1, z1, y1 + 0.92, z1, 0.017); rail(-0.02 - up, 0.5 * go, 0.92 - up, 0.5 * go, 0.017); rail(y1 + 0.92, z1, 0.92 - up, 0.5 * go, 0.019); rail(0.92 - up, 0.5 * go, 0.92, -0.02, 0.019); rail(y1 + 0.46, z1, 0.46 - up, 0.5 * go, 0.012); }
  const m = b.mesh('treads', mat.smooth); m.name = 'mg: treads'; m.position.set(t[0], 0, t[1]); m.rotation.y = Math.atan2(f[0] - t[0], f[1] - t[1]); return m;
}
