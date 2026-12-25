// THE NIGHT A SHOW IS FILMED: when each thing goes up and comes down, and where every camera is looking, at any second. Pure.
//   const F = makeFilm(data); F.house(h) → the rig of a house (Theatre 2's is house 1's, moved over);  F.day(film) → its times;  F.at(film, date, t) → what stands and who is where, or null
//   film: { show, house, date, curtain } as the books' filmingOn() gives it (curtain in minutes). After midnight the strike goes on under the next date.
import { plusDays, clamp, lerp, smooth, hash } from './when.js';
export function makeFilm(data) {
  const done = new Map(), M = 60;
  function house(h) {
    if (done.has(h)) return done.get(h); let H = data.films[h]; if (!H) return null; if (H.like) { const B = JSON.parse(JSON.stringify(data.films[H.like])), dx = H.dx; for (const p of [B.platform.x, B.aim.x]) { p[0] += dx; p[1] += dx; } for (const c of B.cams) c.at[0] += dx; for (const l of B.cables) for (const p of l) p[0] += dx; for (const n of B.notices) n[0] += dx; for (const k of ['solids', 'exits']) for (const s of B[k]) { s[1] += dx; s[2] += dx; } H = { ...B, ...H }; }
    H = { ...H, key: h, kills: data.kills[h] }; done.set(h, H); return H;
  }
  // the times of the day, seconds of the filming date (past 86,400: after midnight)
  function day(f) { const H = house(f.house), C = f.curtain * M, end = C + H.minutes * M, n = H.cams.length; return { truck: C - 330 * M, platform: C - 300 * M, covers: C - 285 * M, cable: C - 270 * M, cam: i => C - (255 - i * 15) * M, crew: C - 240 * M, notices: C - 210 * M, meal: C - 110 * M, back: C - 40 * M, on: C - 12 * M, C, end, off: end + 10 * M, camOff: i => end + (25 + (n - 1 - i) * 7) * M, cableOff: end + 80 * M, coversOff: end + 85 * M, platformOff: end + 95 * M, noticesOff: end + 30 * M, gone: end + 125 * M }; }
  // where the action is: somewhere else every 7 to 15 s, reached in about 2; the same for everybody, each camera a little off it in its own way
  function action(f, H, t) { const S = 11, i = Math.floor(t / S), pick = k => { const id = `${f.show}|${k}`; return [lerp(H.aim.x[0], H.aim.x[1], hash(id + 'x')), lerp(H.aim.z[0], H.aim.z[1], hash(id + 'z'))]; }, a = pick(i - 1), b = pick(i), late = hash(`${f.show}|${i}|late`) * 5, k = smooth((t - i * S - late) / 3.3); return [lerp(a[0], b[0], k), H.aim.y, lerp(a[1], b[1], k)]; }
  function at(f, date, t0) {
    const H = house(f.house); if (!H || (date !== f.date && date !== plusDays(f.date, 1))) return null; const t = date === f.date ? t0 : t0 + 86400, D = day(f); if (t < D.truck || t >= D.gone) return null; const live = t >= D.on && t < D.off, up = (a, b) => t >= a && t < b, A = action(f, H, t);
    const cams = H.cams.map((c, i) => {
      const w = k => Math.sin(t * k + c.id * 2.1), o = { id: c.id, kind: c.kind, on: up(D.cam(i), D.camOff(i)), live, x: c.at[0], y: c.at[1], z: c.at[2], man: false, air: false }; if (!o.on) return o;
      const aim = live ? [A[0] + 0.5 * w(0.13), A[1] + 0.12 * w(0.21), A[2]] : [lerp(H.aim.x[0], H.aim.x[1], 0.5 + 0.35 * Math.sin(t * 0.011 + c.id)), H.aim.y, H.aim.z[0]];
      if (c.kind === 'hand') { const r = c.roam * Math.sin(t * 0.07); o.x += live ? r : 0; o.walk = live ? r : 0; }
      if (c.kind === 'jib') { const k = live ? 0.5 + 0.5 * Math.sin(t * 0.045 + 1) : 0.9, g = live ? 0.5 + 0.5 * Math.sin(t * 0.031) : 0.05; o.arm = lerp(c.yaw[0], c.yaw[1], k); o.lift = lerp(0.07, 0.38, g); const q = c.arm * Math.cos(o.lift); o.hx = c.at[0] + Math.sin(o.arm) * q; o.hy = c.at[1] + c.col + c.arm * Math.sin(o.lift) - 0.22; o.hz = c.at[2] + Math.cos(o.arm) * q; } else { o.hx = o.x; o.hy = o.y + (c.kind === 'remote' ? 0.34 : c.kind === 'hand' ? 0.96 : c.sit ? 1.22 : 1.48); o.hz = o.z; }
      const dx = aim[0] - o.hx, dy = aim[1] - o.hy, dz = aim[2] - o.hz; o.yaw = Math.atan2(dx, dz); o.tilt = Math.atan2(dy, Math.hypot(dx, dz)); o.man = c.kind !== 'remote' && (up(Math.max(D.crew, D.cam(i)), D.meal) || up(D.back, D.camOff(i))); o.sit = !!c.sit; o.zoom = 0.5 + 0.5 * Math.sin(t * 0.05 + c.id * 1.7); return o; });
    // whose picture is out: a cut every 5 to 9 s, never twice the same
    if (live) { const i = Math.floor(t / 7), n = cams.length, k = j => Math.floor(hash(`${f.show}|cut${j}`) * n), a = k(i), q = a === k(i - 1) ? (a + 1) % n : a; if (cams[q].on) cams[q].air = true; }
    return { t, live, H, D, cams, action: A, truck: true, platform: up(D.platform, D.platformOff), covers: up(D.covers, D.coversOff), cable: up(D.cable, D.cableOff), notices: up(D.notices, D.noticesOff), gallery: up(D.crew, D.meal) || up(D.back, D.camOff(0)), screens: t >= D.cable && t < D.cableOff };
  }
  const seatsKilled = h => house(h).kills.length;
  return { house, day, at, seatsKilled, clamp };
}
