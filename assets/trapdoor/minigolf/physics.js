// THE BALL: rolling on turf with slopes, kerbs, moving things, a turning floor, tubes, water and the cup. One fixed step, so the same putt at the same second always ends the same way.
import { R, CUP, G, MU, mod } from './course.js';
export const STEP = 1 / 300, LONG = 16, DEPTH = 0.09; const FALL = 5 / 7 * G;
export function makeBall(h) {
  const C = h.nc * 10, now = new Float64Array(C), was = new Float64Array(C), belt = [0, 0], E = h.edge, ne = E.length, hits = [];
  const caps = (t, o) => { let i = 0; for (const m of h.movers) { m.caps(t, o, i); i += m.n; } };
  const S = { h, x: 0, y: R, z: 0, vx: 0, vy: 0, vz: 0, t: 0, n: 0, state: 'rest', air: false, hits, tube: null, tt: 0, dist: 0, near: 9, touched: false, cupd: 9, lip: false, still: 0 };
  // could anything that moves come through this place?
  const swept = (x, z, pad = 0) => { const q = R + pad; for (let k = 0; k < 90; k++) { const t = h.P * k / 90; caps(t, was); const y = h.y(x, z); for (let i = 0; i < C; i += 10) { if (was[i + 5] > y + 2 * R || was[i + 6] < y) continue; const dx = was[i + 2] - was[i], dz = was[i + 3] - was[i + 1], L = dx * dx + dz * dz; let u = L > 0 ? ((x - was[i]) * dx + (z - was[i + 1]) * dz) / L : 0; u = u < 0 ? 0 : u > 1 ? 1 : u; if (Math.hypot(x - was[i] - u * dx, z - was[i + 1] - u * dz) < was[i + 4] + q) return true; } } return false; };
  S.swept = swept;
  S.put = (x, z) => { S.x = x; S.z = z; S.y = h.y(x, z) + R; S.vx = S.vy = S.vz = 0; S.state = 'rest'; S.air = false; S.tube = null; return S; };
  // from (x, z), angle a (0 = +z, like a yaw), metres a second, at the clock's second t
  S.putt = (x, z, a, v, t) => { S.put(x, z); S.vx = Math.sin(a) * v; S.vz = Math.cos(a) * v; S.t0 = t; S.t = mod(t, h.P * 240); S.n = 0; S.state = 'roll'; S.dist = 0; S.touched = false; S.cupd = Math.hypot(x - h.cup[0], z - h.cup[1]); S.lip = false; S.still = 0; hits.length = 0; caps(S.t, now); return S; };
  const bounce = (nx, nz, pen, wx, wz, e, kick) => { S.x += nx * pen; S.z += nz * pen; const rx = S.vx - wx, rz = S.vz - wz, vn = rx * nx + rz * nz; if (vn < 0) { const out = Math.max(-vn * e, kick || 0), tx = rx - vn * nx, tz = rz - vn * nz; S.vx = wx + tx * 0.94 + nx * out; S.vz = wz + tz * 0.94 + nz * out; if (-vn > 0.12 && hits.length < 60) hits.push([S.n * STEP, -vn, kick ? 1 : 0]); S.still = 0; } };
  function step() {
    if (S.state !== 'roll') return false; S.n++; const t = S.t = S.t + STEP;
    if (S.tube) { S.tt += STEP; if (S.tt >= S.tube.secs) { const q = S.tube; S.tube = null; S.x = q.out[0]; S.z = q.out[1]; S.y = h.y(S.x, S.z) + R; S.vx = S.out[0]; S.vz = S.out[1]; S.vy = 0; } caps(t, now); return true; }
    const px = S.x, pz = S.z; let gy = h.y(S.x, S.z), gx = 0, gz = 0;
    if (h.grid) { const d = 0.004; gx = (h.y(S.x + d, S.z) - h.y(S.x - d, S.z)) / (2 * d); gz = (h.y(S.x, S.z + d) - h.y(S.x, S.z - d)) / (2 * d); }
    if (S.air) { S.vy -= G * STEP; S.x += S.vx * STEP; S.z += S.vz * STEP; S.y += S.vy * STEP; gy = h.y(S.x, S.z); if (S.y <= gy + R) { S.y = gy + R; if (S.vy < -0.5) { hits.push([S.n * STEP, -S.vy * 0.5, 0]); S.vy = -S.vy * 0.3; } else { S.air = false; S.vy = 0; } } }
    else {
      let bx = 0, bz = 0; if (h.belt && h.belt(S.x, S.z, belt)) { bx = belt[0]; bz = belt[1]; }
      const f = 1 / (1 + gx * gx + gz * gz), ax = -FALL * gx * f, az = -FALL * gz * f, sx = S.vx - bx, sz = S.vz - bz, sp = Math.hypot(sx, sz), pull = Math.hypot(ax, az), dec = MU * STEP;
      if (sp <= dec + pull * STEP && pull <= MU) { S.vx = bx; S.vz = bz; } else { const k = sp > 1e-6 ? Math.min(1, dec / sp) : 0; S.vx += ax * STEP - sx * k; S.vz += az * STEP - sz * k; }
      S.x += S.vx * STEP; S.z += S.vz * STEP; const ny = h.y(S.x, S.z) + R, rise = (ny - S.y) / STEP;
      if (h.grid && rise < S.vy - G * STEP - 0.02 && S.vy > 0.25) { S.air = true; S.vy -= G * STEP; S.y += S.vy * STEP; } else { S.vy = rise; S.y = ny; }
    }
    // the kerbs and what stands
    for (let i = 0; i < ne; i++) { const w = E[i], dx = w[2] - w[0], dz = w[3] - w[1], L = dx * dx + dz * dz; let u = L > 0 ? ((S.x - w[0]) * dx + (S.z - w[1]) * dz) / L : 0; u = u < 0 ? 0 : u > 1 ? 1 : u; const ex = S.x - w[0] - u * dx, ez = S.z - w[1] - u * dz, d2 = ex * ex + ez * ez, q = R + w[4]; if (d2 < q * q) { const d = Math.sqrt(d2) || 1e-6; bounce(ex / d, ez / d, q - d, 0, 0, 0.66, 0); } }
    // what moves: where it was a step ago gives how fast it goes where the ball is
    was.set(now); caps(t, now); for (let i = 0; i < C; i += 10) { if (now[i + 5] > S.y + R * 0.9 || now[i + 6] < S.y - R * 0.5) continue; const dx = now[i + 2] - now[i], dz = now[i + 3] - now[i + 1], L = dx * dx + dz * dz; let u = L > 0 ? ((S.x - now[i]) * dx + (S.z - now[i + 1]) * dz) / L : 0; u = u < 0 ? 0 : u > 1 ? 1 : u; const ex = S.x - now[i] - u * dx, ez = S.z - now[i + 1] - u * dz, d2 = ex * ex + ez * ez, q = R + now[i + 4]; if (d2 < q * q) { const d = Math.sqrt(d2) || 1e-6; S.touched = true; let wx = (now[i] - was[i] + u * (dx - was[i + 2] + was[i])) / STEP, wz = (now[i + 1] - was[i + 1] + u * (dz - was[i + 3] + was[i + 1])) / STEP; bounce(ex / d, ez / d, Math.min(q - d, 0.012), wx, wz, now[i + 7], now[i + 8]); } }
    S.dist += Math.hypot(S.x - px, S.z - pz);
    if (h.tubes) for (const q of h.tubes) if (Math.hypot(S.x - q.in[0], S.z - q.in[1]) < q.in[2]) { const v = Math.hypot(S.vx, S.vz), k = Math.max(0.72, Math.min(1.25, 0.78 + 0.16 * v)), a = 2.2 * (S.z - q.in[1]), c = Math.cos(a), n = Math.sin(a); S.out = [(q.v[0] * c - q.v[1] * n) * k, (q.v[0] * n + q.v[1] * c) * k];      // how it comes out depends on how it went in
      S.tube = q; S.tt = 0; hits.push([S.n * STEP, 0.7, 2]); return true; }
    if (h.water && !S.air && h.water(S.x, S.z)) { S.state = 'water'; return false; }
    // the cup (how fast a ball may cross it and still drop: slower off the middle)
    if (!S.air) { const cx = h.cup[0] - S.x, cz = h.cup[1] - S.z, d = Math.hypot(cx, cz), v = Math.hypot(S.vx, S.vz); if (d < CUP) { const b = v > 1e-4 ? Math.abs(cx * S.vz - cz * S.vx) / v : 0, max = 1.63 * (1 - (b / CUP) ** 2); if (v <= max || v < 0.05) { S.state = 'cup'; S.x = h.cup[0] - cx * 0.4; S.z = h.cup[1] - cz * 0.4; return false; } if (!S.lip) { S.lip = true; const s = Math.sign(cx * S.vz - cz * S.vx) * -1, a = s * 0.5 * (b / CUP), c = Math.cos(a), n = Math.sin(a), x = S.vx; S.vx = (x * c - S.vz * n) * 0.86; S.vz = (x * n + S.vz * c) * 0.86; hits.push([S.n * STEP, 0.4, 3]); } } else S.lip = false; }
    const v = Math.abs(S.vx) + Math.abs(S.vz); if (v < 0.012 && !S.air) { if (++S.still > 30) { if (S.free === undefined || S.fx !== S.x || S.fz !== S.z) { S.free = !swept(S.x, S.z, 0.004); S.fx = S.x; S.fz = S.z; caps(t, now); } if (S.free) { S.state = 'rest'; return false; } } } else S.still = 0;
    if (S.n > LONG / STEP) { S.state = 'rest'; return false; } return true;
  }
  S.step = step;
  // run on until `secs` after the putt (all the way when left out)
  S.run = (secs = 1e9) => { const n = secs / STEP; while (S.n < n && step()); return S; };
  // where a ball in a tube is: → [x, y, z] or null when it cannot be seen
  S.pos = o => { if (S.tube) { if (S.tube.hidden && S.tt < S.tube.secs * 0.72) return null; const P = S.tube.path, k = Math.min(0.9999, S.tt / S.tube.secs) * (P.length - 1), i = Math.floor(k), f = k - i; for (let j = 0; j < 3; j++) o[j] = P[i][j] + (P[i + 1][j] - P[i][j]) * f; return o; } o[0] = S.x; o[1] = S.y; o[2] = S.z; return o; };
  return S;
}
