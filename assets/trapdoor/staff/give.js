// GIVING WAY: the staff go round the visitors. The day's plan knows nothing of where every visitor is; here, for somebody who is being drawn, the step aside
// is worked out from where the visitors are just before and just after. A function of the second asked for and nothing else, so any moment gives the same answer,
// and it is only added to the place the plan gives: nobody is ever late for it. No three.js, no clock.
//   const G = makeGive({ people(s, lv, add(x, z)), staff(p, s, out) -> bool, free(lv, x, z) -> bool }); G.step(p, t, out) -> out { x, z, v }: metres aside, and how fast
export const APART = 0.52;                      // metres between the middles of two people
const DT = 0.125, N = 12, KEEP = 64;             // looked at eight times a second, a second and a half either way
const bump = u => { u = Math.abs(u) / (N * DT); if (u >= 1) return 0; const k = Math.min(1, (1 - u) / 0.62); return k * k * (3 - 2 * k); };      // all of it round the moment itself, coming and going softly
export function makeGive(o) {
  const seen = new Map(), mine = [new Map(), new Map()], q = {};
  // everybody on a level at grid moment i, sorted into squares two metres wide; kept for whoever asks next
  const crowd = (lv, i) => { const k = lv + '|' + i; let c = seen.get(k); if (!c) { c = new Map(); o.people(i * DT, lv, (x, z) => { const n = Math.floor(x / 2) * 4096 + Math.floor(z / 2); const L = c.get(n); if (L) L.push(x, z); else c.set(n, [x, z]); }); if (seen.size > 160) for (const d of seen.keys()) { seen.delete(d); if (seen.size <= 110) break; } seen.set(k, c); } return c; };
  // the least step that keeps one of the staff clear of whoever is nearest at a grid moment: to their own right when it is head on, straight away when it is not
  // (pass 1 looks again from where pass 0 puts them: a step out of one person's way may be into another's)
  function push(p, i, pass) {
    let M = mine[pass].get(p.id); if (!M) mine[pass].set(p.id, M = new Map()); let r = M.get(i); if (r) return r; r = [0, 0]; if (M.size > KEEP) { const old = M.keys(); for (let k = 0; k < KEEP / 2; k++) M.delete(old.next().value); } M.set(i, r);
    if (!o.staff(p, i * DT, q) || q.lv === null || q.lv === undefined || q.lv > 5 || q.sit || q.fn) return r; const lv = q.lv, c = crowd(lv, i), rx = -Math.cos(q.yaw), rz = Math.sin(q.yaw), x0 = q.x, z0 = q.z, d0 = pass ? at(p, i * DT, 0) : null, X = x0 + (d0 ? d0[0] : 0), Z = z0 + (d0 ? d0[1] : 0);
    for (let turn = 0; turn < 3; turn++) { const x = X + r[0], z = Z + r[1]; let bd = APART, bx = 0, bz = 0, hit = false; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const L = c.get((Math.floor(x / 2) + a) * 4096 + Math.floor(z / 2) + b); if (L) for (let k = 0; k < L.length; k += 2) { const d = Math.hypot(x - L[k], z - L[k + 1]); if (d < bd) { bd = d; bx = L[k]; bz = L[k + 1]; hit = true; } } } if (!hit) break;
      const w = 1 - bd / APART, ax = bd > 1e-4 ? (x - bx) / bd : 0, az = bd > 1e-4 ? (z - bz) / bd : 0, side = s => { let ux = w * rx * s + (1 - w) * ax, uz = w * rz * s + (1 - w) * az; const l = Math.hypot(ux, uz) || 1; ux /= l; uz /= l; const k = ax * ux + az * uz, m = -bd * k + Math.sqrt(Math.max(0, APART * APART - bd * bd * (1 - k * k))); return [r[0] + ux * m, r[1] + uz * m]; };
      let to = side(1); if (!o.free(lv, X + to[0], Z + to[1])) { to = side(-1); if (!o.free(lv, X + to[0], Z + to[1])) break; } if (Math.hypot(...to) > 1.1) break; r[0] = to[0]; r[1] = to[1]; }
    return r;
  }
  const at = (p, t, pass) => { const i0 = Math.ceil((t - N * DT) / DT), i1 = Math.floor((t + N * DT) / DT); let m = 0, sx = 0, sz = 0, sw = 0; for (let i = i0; i <= i1; i++) { const r = push(p, i, pass), l = Math.hypot(r[0], r[1]); if (l < 0.005) continue; const h = bump(t - i * DT), v = l * h; if (v > m) m = v; sx += r[0] * h; sz += r[1] * h; sw += h; } const l = Math.hypot(sx, sz); return l > 1e-6 ? [sx / l * m, sz / l * m] : [0, 0]; };
  const w0 = {}, both = (p, t) => { const a = at(p, t, 0), b = at(p, t, 1); let x = a[0] + b[0], z = a[1] + b[1]; const l = Math.hypot(x, z); if (l > 1.05) { x *= 1.05 / l; z *= 1.05 / l; } if (l > 0.02 && o.staff(p, t, w0) && w0.lv !== null) for (let k = 0; k < 4 && !o.free(w0.lv, w0.x + x, w0.z + z); k++) { x *= 0.6; z *= 0.6; } return [x, z]; };
  return { step(p, t, out = {}) { const a = both(p, t); out.x = a[0]; out.z = a[1]; out.v = 0; if (a[0] || a[1]) { const b = both(p, t + 0.1); out.v = Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.1; } return out; }, forget() { seen.clear(); mine[0].clear(); mine[1].clear(); } };
}
