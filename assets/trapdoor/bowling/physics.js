// THE LANE'S PHYSICS: one ball and ten pins, rigid bodies with a small sequential-impulse solver. Pure: no three, no clock, no random numbers and no
// trigonometry while it runs, at one fixed step, so the same throw always ends the same way (the visitors' shots are looked up in shots.json, which this made).
// The lane's frame, metres: +z from the foul line to the pins, y up from the boards, +x to the bowler's LEFT.
export const L = { width: 1.0541, half: 0.52705, head: 18.288, spot: 0.3048, row: 0.26397, deckEnd: 19.33, gutterW: 0.235, kick: 0.775, gutterY: -0.085, pitY: -0.24, curtain: 20.2, oil: 12.2 };
export const STEP = 1 / 400, G = 9.81;
export const PIN = { h: 0.381, com: 0.147, m: 1.53, ia: 0.00185, it: 0.0150, base: 0.0275 };
export const BALL = { r: 0.1085 };
export const SPOTS = [[0, 0], [1, 1], [-1, 1], [2, 2], [0, 2], [-2, 2], [3, 3], [1, 3], [-1, 3], [-3, 3]].map(([a, r]) => [a * L.spot / 2, L.head + r * L.row]);
// the pin as balls strung on its axis: [height, radius]; and the ring it stands on
const SPH = [[0.036, 0.034], [0.068, 0.0505], [0.114, 0.0605], [0.160, 0.0535], [0.205, 0.0345], [0.250, 0.0240], [0.300, 0.0285], [0.3485, 0.0325]].map(([y, r]) => [y - PIN.com, r]);
const RIM = 8, C8 = [1, 0.70710678, 0, -0.70710678, -1, -0.70710678, 0, 0.70710678], S8 = [0, 0.70710678, 1, 0.70710678, 0, -0.70710678, -1, -0.70710678];
const N = 11, MAXC = 160;

export function makeLane() {
  // bodies: 0…9 the pins, 10 the ball. p position, q turn, v speed, w spin
  const p = new Float64Array(N * 3), q = new Float64Array(N * 4), v = new Float64Array(N * 3), w = new Float64Array(N * 3), im = new Float64Array(N), ax = new Float64Array(N * 3);
  const awake = new Uint8Array(N), on = new Uint8Array(N), still = new Float64Array(N), iA = new Float64Array(N), iT = new Float64Array(N);
  const cA = new Int16Array(MAXC), cB = new Int16Array(MAXC), cn = new Float64Array(MAXC * 3), ra = new Float64Array(MAXC * 3), rb = new Float64Array(MAXC * 3), mN = new Float64Array(MAXC), tgt = new Float64Array(MAXC), jn = new Float64Array(MAXC), jt = new Float64Array(MAXC * 3), mu = new Float64Array(MAXC), mT = new Float64Array(MAXC);
  let nc = 0, T = 0, gutter = 0, hits = [], ballR = BALL.r, acc = 0; const o = new Float64Array(3);

  function rack(mask = 1023, at = null) {
    on[10] = awake[10] = 0;
    for (let i = 0; i < 10; i++) { on[i] = mask >> i & 1; const s = at && at[i] || SPOTS[i]; p[i * 3] = s[0]; p[i * 3 + 1] = PIN.com; p[i * 3 + 2] = s[1]; q[i * 4] = q[i * 4 + 1] = q[i * 4 + 2] = 0; q[i * 4 + 3] = 1; v.fill(0, i * 3, i * 3 + 3); w.fill(0, i * 3, i * 3 + 3); awake[i] = 0; still[i] = 0; im[i] = 1 / PIN.m; iA[i] = 1 / PIN.ia; iT[i] = 1 / PIN.it; ax[i * 3] = ax[i * 3 + 2] = 0; ax[i * 3 + 1] = 1; }
  }
  // x: where on the foul line (+ left), aim: sideways metres a metre down the lane, speed m/s, side: turns a second of side spin (+ hooks to the left), kg
  function bowl({ x = 0, aim = 0, speed = 7, side = 0, mass = 6 }) {
    const b = 30, k = 40, n = 1 / Math.sqrt(1 + aim * aim); im[10] = 1 / mass; iA[10] = iT[10] = 1 / (0.38 * mass * ballR * ballR); on[10] = 1; awake[10] = 1; still[10] = 0; gutter = 0; hits = []; T = 0; acc = 0;
    p[b] = x; p[b + 1] = ballR; p[b + 2] = 0; q[k] = q[k + 1] = q[k + 2] = 0; q[k + 3] = 1; v[b] = speed * aim * n; v[b + 1] = 0; v[b + 2] = speed * n;
    const rad = 6.2831853 * side; w[b] = 0.55 * speed / ballR; w[b + 1] = rad * 0.35; w[b + 2] = -rad;     // it leaves the hand half rolling, its axis turned toward the hook
  }
  function contact(a, b, nx, ny, nz, px, py, pz, pen, e, f) {            // normal from b to a; b < 0: the building
    if (nc >= MAXC) return; const c = nc++, c3 = c * 3; cA[c] = a; cB[c] = b; cn[c3] = nx; cn[c3 + 1] = ny; cn[c3 + 2] = nz;
    const a3 = a * 3, b3 = b * 3; ra[c3] = px - p[a3]; ra[c3 + 1] = py - p[a3 + 1]; ra[c3 + 2] = pz - p[a3 + 2]; let k = im[a] + ang(a, ra, c3, nx, ny, nz), kt = im[a] + iT[a] * 0.5 * len2(ra, c3);
    if (b >= 0) { rb[c3] = px - p[b3]; rb[c3 + 1] = py - p[b3 + 1]; rb[c3 + 2] = pz - p[b3 + 2]; k += im[b] + ang(b, rb, c3, nx, ny, nz); kt += im[b] + iT[b] * 0.5 * len2(rb, c3); }
    mN[c] = 1 / k; mT[c] = 1 / kt; jn[c] = jt[c3] = jt[c3 + 1] = jt[c3 + 2] = 0; mu[c] = f; rel(c); const vn = o[0] * nx + o[1] * ny + o[2] * nz;
    tgt[c] = (vn < -0.25 ? -e * vn : 0) + Math.min(1.2, Math.max(0, pen - 0.0006) * 45);
    if (vn < -0.35 && b >= 0 && hits.length < 64) hits.push([T, a, b, -vn]);
  }
  const len2 = (r, i) => r[i] * r[i] + r[i + 1] * r[i + 1] + r[i + 2] * r[i + 2];
  function ang(i, r, c, nx, ny, nz) { const x = r[c + 1] * nz - r[c + 2] * ny, y = r[c + 2] * nx - r[c] * nz, z = r[c] * ny - r[c + 1] * nx, i3 = i * 3, d = x * ax[i3] + y * ax[i3 + 1] + z * ax[i3 + 2]; return iT[i] * (x * x + y * y + z * z) + (iA[i] - iT[i]) * d * d; }
  function rel(c) { const c3 = c * 3, a = cA[c] * 3, B = cB[c]; o[0] = v[a] + w[a + 1] * ra[c3 + 2] - w[a + 2] * ra[c3 + 1]; o[1] = v[a + 1] + w[a + 2] * ra[c3] - w[a] * ra[c3 + 2]; o[2] = v[a + 2] + w[a] * ra[c3 + 1] - w[a + 1] * ra[c3];
    if (B >= 0) { const b = B * 3; o[0] -= v[b] + w[b + 1] * rb[c3 + 2] - w[b + 2] * rb[c3 + 1]; o[1] -= v[b + 1] + w[b + 2] * rb[c3] - w[b] * rb[c3 + 2]; o[2] -= v[b + 2] + w[b] * rb[c3 + 1] - w[b + 1] * rb[c3]; } }
  function push(i, r, c, jx, jy, jz) { const i3 = i * 3, m = im[i], x = r[c + 1] * jz - r[c + 2] * jy, y = r[c + 2] * jx - r[c] * jz, z = r[c] * jy - r[c + 1] * jx, d = (iA[i] - iT[i]) * (x * ax[i3] + y * ax[i3 + 1] + z * ax[i3 + 2]); v[i3] += m * jx; v[i3 + 1] += m * jy; v[i3 + 2] += m * jz; w[i3] += iT[i] * x + d * ax[i3]; w[i3 + 1] += iT[i] * y + d * ax[i3 + 1]; w[i3 + 2] += iT[i] * z + d * ax[i3 + 2]; }
  const apply = (c, jx, jy, jz) => { push(cA[c], ra, c * 3, jx, jy, jz); if (cB[c] >= 0) push(cB[c], rb, c * 3, -jx, -jy, -jz); };
  const floorAt = (x, z) => z > L.deckEnd ? L.pitY : x > L.half || x < -L.half ? L.gutterY : 0;

  function pinWorld(i) {
    const i3 = i * 3, X = p[i3], Y = p[i3 + 1], Z = p[i3 + 2], ux = ax[i3], uy = ax[i3 + 1], uz = ax[i3 + 2];
    for (let k = 0; k < SPH.length; k++) { const s = SPH[k][0], r = SPH[k][1], x = X + ux * s, y = Y + uy * s, z = Z + uz * s, f = floorAt(x, z);
      if (y - r < f && (uy < 0.93 || k > 0)) { if (y > f - 0.03) contact(i, -1, 0, 1, 0, x, f, z, f - y + r, 0.32, 0.28); }
      if (f < 0 && f > L.pitY && y < 0) { const e = x > 0 ? L.half : -L.half, d = Math.abs(x - e); if (d < r) contact(i, -1, x > 0 ? 1 : -1, 0, 0, e, y, z, r - d, 0.2, 0.2); }
      const kx = L.kick - r; if (x > kx) contact(i, -1, -1, 0, 0, L.kick, y, z, x - kx, 0.5, 0.25); else if (x < -kx) contact(i, -1, 1, 0, 0, -L.kick, y, z, -kx - x, 0.5, 0.25);
      if (z > L.curtain - r) contact(i, -1, 0, 0, -1, x, y, L.curtain, z - L.curtain + r, 0.08, 0.5); }
    if (uy > 0.35) {                                                       // on its foot: the ring
      const fx = X - ux * PIN.com, fy = Y - uy * PIN.com, fz = Z - uz * PIN.com, g = floorAt(fx, fz); if (fy < g + 0.03) { const k4 = i * 4, a = q[k4], b = q[k4 + 1], c = q[k4 + 2], d = q[k4 + 3], x1 = 1 - 2 * (b * b + c * c), x2 = 2 * (a * b + c * d), x3 = 2 * (a * c - b * d), z1 = 2 * (a * c + b * d), z2 = 2 * (b * c - a * d), z3 = 1 - 2 * (a * a + b * b);
        for (let k = 0; k < RIM; k++) { const cs = C8[k] * PIN.base, sn = S8[k] * PIN.base, x = fx + x1 * cs + z1 * sn, y = fy + x2 * cs + z2 * sn, z = fz + x3 * cs + z3 * sn; if (y < g + 0.0004) contact(i, -1, 0, 1, 0, x, g, z, g - y, 0.12, 0.3); } } }
  }
  function pinPin(i, j) {
    const a = i * 3, b = j * 3, dx = p[a] - p[b], dy = p[a + 1] - p[b + 1], dz = p[a + 2] - p[b + 2]; if (dx * dx + dy * dy + dz * dz > 0.24) return; let deep = 0, bk = -1, bl = -1, k2 = -1, l2 = -1, d2 = 0;
    for (let k = 0; k < 8; k++) { const s = SPH[k][0], r = SPH[k][1], x = dx + ax[a] * s, y = dy + ax[a + 1] * s, z = dz + ax[a + 2] * s; for (let l = 0; l < 8; l++) { const t = SPH[l][0], R = r + SPH[l][1], X = x - ax[b] * t, Y = y - ax[b + 1] * t, Z = z - ax[b + 2] * t, D = X * X + Y * Y + Z * Z; if (D < R * R) { const e = R - Math.sqrt(D); if (e > deep) { d2 = deep; k2 = bk; l2 = bl; deep = e; bk = k; bl = l; } else if (e > d2) { d2 = e; k2 = k; l2 = l; } } } }
    if (bk < 0) return; wake(i); wake(j);
    for (let m = 0; m < 2; m++) { const k = m ? k2 : bk, l = m ? l2 : bl; if (k < 0) return; const s = SPH[k][0], t = SPH[l][0], X = dx + ax[a] * s - ax[b] * t, Y = dy + ax[a + 1] * s - ax[b + 1] * t, Z = dz + ax[a + 2] * s - ax[b + 2] * t, D = Math.sqrt(X * X + Y * Y + Z * Z) || 1e-6, R = SPH[l][1], n1 = X / D, n2 = Y / D, n3 = Z / D; contact(i, j, n1, n2, n3, p[b] + ax[b] * t + n1 * R, p[b + 1] + ax[b + 1] * t + n2 * R, p[b + 2] + ax[b + 2] * t + n3 * R, m ? d2 : deep, 0.55, 0.12); }
  }
  function ballPin(i) {
    const a = i * 3, dx = p[a] - p[30], dy = p[a + 1] - p[31], dz = p[a + 2] - p[32]; if (dx * dx + dy * dy + dz * dz > 0.13) return; let deep = 0, bk = -1;
    for (let k = 0; k < 8; k++) { const s = SPH[k][0], R = SPH[k][1] + ballR, X = dx + ax[a] * s, Y = dy + ax[a + 1] * s, Z = dz + ax[a + 2] * s, D = X * X + Y * Y + Z * Z; if (D < R * R) { const e = R - Math.sqrt(D); if (e > deep) { deep = e; bk = k; } } }
    if (bk < 0) return; wake(i); const s = SPH[bk][0], X = dx + ax[a] * s, Y = dy + ax[a + 1] * s, Z = dz + ax[a + 2] * s, D = Math.sqrt(X * X + Y * Y + Z * Z) || 1e-6, n1 = X / D, n2 = Y / D, n3 = Z / D; contact(i, 10, n1, n2, n3, p[30] + n1 * ballR, p[31] + n2 * ballR, p[32] + n3 * ballR, deep, 0.62, 0.1);
  }
  const wake = i => { if (!awake[i]) { awake[i] = 1; still[i] = 0; } };
  function ballWorld() {
    const x = p[30], y = p[31], z = p[32], r = ballR;
    if (z > L.deckEnd) { if (y < L.pitY + r) contact(10, -1, 0, 1, 0, x, L.pitY, z, L.pitY + r - y, 0.1, 0.5); }
    else { if (!gutter && (x > L.half || x < -L.half)) gutter = x > 0 ? 1 : -1;
      if (!gutter) { if (y < r) contact(10, -1, 0, 1, 0, x, 0, z, r - y, 0, z < L.oil ? 0.045 : 0.22); }
      else {                                                               // the gutter is a round channel
        const cx = gutter * (L.half + L.gutterW / 2), R = 0.128, cy = L.gutterY + R, ex = x - cx, ey = y - cy, d = Math.sqrt(ex * ex + ey * ey) || 1e-6, m = R - r; if (d > m && ey < 0.02) contact(10, -1, -ex / d, -ey / d, 0, x + ex / d * r, y + ey / d * r, z, Math.min(0.03, d - m), 0.05, 0.12); } }
    const kx = L.kick - r; if (x > kx) contact(10, -1, -1, 0, 0, L.kick, y, z, x - kx, 0.4, 0.2); else if (x < -kx) contact(10, -1, 1, 0, 0, -L.kick, y, z, -kx - x, 0.4, 0.2);
    if (z > L.curtain - r) contact(10, -1, 0, 0, -1, x, y, L.curtain, z - L.curtain + r, 0.02, 0.6);
  }
  function step() {
    const h = STEP; nc = 0; T += h;
    for (let i = 0; i < N; i++) if (on[i] && awake[i]) v[i * 3 + 1] -= G * h;
    if (on[10] && awake[10]) { ballWorld(); if (p[32] > L.head - 0.4) for (let i = 0; i < 10; i++) if (on[i]) ballPin(i); }
    let any = false; for (let i = 0; i < 10; i++) if (on[i] && awake[i]) { any = true; pinWorld(i); for (let j = 0; j < 10; j++) if (on[j] && j !== i && (j > i || !awake[j])) pinPin(i, j); }
    for (let it = 0, IT = any ? 8 : 2; it < IT; it++) for (let c = 0; c < nc; c++) {
      const c3 = c * 3, nx = cn[c3], ny = cn[c3 + 1], nz = cn[c3 + 2]; rel(c); let vn = o[0] * nx + o[1] * ny + o[2] * nz, j = (tgt[c] - vn) * mN[c], old = jn[c]; jn[c] = Math.max(0, old + j); j = jn[c] - old; if (j) apply(c, j * nx, j * ny, j * nz);
      rel(c); vn = o[0] * nx + o[1] * ny + o[2] * nz; const m = mT[c]; let tx = jt[c3] - (o[0] - vn * nx) * m, ty = jt[c3 + 1] - (o[1] - vn * ny) * m, tz = jt[c3 + 2] - (o[2] - vn * nz) * m; const lim = mu[c] * jn[c], l = Math.sqrt(tx * tx + ty * ty + tz * tz); if (l > lim) { const s = l > 0 ? lim / l : 0; tx *= s; ty *= s; tz *= s; }
      apply(c, tx - jt[c3], ty - jt[c3 + 1], tz - jt[c3 + 2]); jt[c3] = tx; jt[c3 + 1] = ty; jt[c3 + 2] = tz;
    }
    for (let i = 0; i < N; i++) if (on[i] && awake[i]) {
      const a = i * 3, k = i * 4; p[a] += v[a] * h; p[a + 1] += v[a + 1] * h; p[a + 2] += v[a + 2] * h;
      const wx = w[a], wy = w[a + 1], wz = w[a + 2], x = q[k], y = q[k + 1], z = q[k + 2], s = q[k + 3], H = h * 0.5; let X = x + H * (wx * s + wy * z - wz * y), Y = y + H * (wy * s + wz * x - wx * z), Z = z + H * (wz * s + wx * y - wy * x), S = s - H * (wx * x + wy * y + wz * z); const n = 1 / Math.sqrt(X * X + Y * Y + Z * Z + S * S); X *= n; Y *= n; Z *= n; S *= n; q[k] = X; q[k + 1] = Y; q[k + 2] = Z; q[k + 3] = S;
      ax[a] = 2 * (X * Y - Z * S); ax[a + 1] = 1 - 2 * (X * X + Z * Z); ax[a + 2] = 2 * (Y * Z + X * S);
      const e = v[a] * v[a] + v[a + 1] * v[a + 1] + v[a + 2] * v[a + 2] + 0.01 * (wx * wx + wy * wy + wz * wz);
      if (i < 10) { const dr = p[a + 1] < -0.02 ? 0.985 : 0.9985; w[a] *= dr; w[a + 1] *= dr; w[a + 2] *= dr; if (p[a + 1] < -0.02) { v[a] *= 0.99; v[a + 2] *= 0.997; } else if (ax[a + 1] < 0.5 && ax[a + 1] > -0.5) { w[a] *= 0.997; w[a + 1] *= 0.994; w[a + 2] *= 0.997; } }   // carpet and rolling loss
      else if (p[32] > L.deckEnd) { v[a] *= 0.99; v[a + 2] *= 0.995; w[a] *= 0.98; w[a + 1] *= 0.98; w[a + 2] *= 0.98; }
      else if (gutter) { v[a] *= 0.99; if (v[32] < 3.2) v[32] += 1.2 * h; }                   // the gutter falls toward the pit: a ball never stops in it
      if (e < 0.0025) { still[i] += h; if (still[i] > 0.3) { awake[i] = 0; v[a] = v[a + 1] = v[a + 2] = w[a] = w[a + 1] = w[a + 2] = 0; } } else still[i] = 0;
    }
  }
  const inPit = () => p[32] > L.deckEnd + 0.05;
  const settled = () => { if (on[10] && awake[10] && !inPit() || T < 0.5) return false; for (let i = 0; i < 10; i++) if (on[i] && awake[i] && p[i * 3 + 2] < L.deckEnd && p[i * 3 + 1] > -0.05 && !lying(i)) return false; return true; };
  const lying = i => { const a = i * 3; return ax[a + 1] < 0.4 && v[a] * v[a] + v[a + 1] * v[a + 1] + v[a + 2] * v[a + 2] < 0.04; };   // down and only rolling about
  const upright = i => on[i] && ax[i * 3 + 1] > 0.94 && p[i * 3 + 1] > PIN.com - 0.02 && p[i * 3 + 2] < L.deckEnd && Math.abs(p[i * 3]) < L.half + 0.02;
  const up = () => { let m = 0; for (let i = 0; i < 10; i++) if (upright(i)) m |= 1 << i; return m; };
  function run(shot, mask = 1023, limit = 9, at = null) {                  // to the end at once
    rack(mask, at); bowl(shot); let ent = null; const most = Math.round(limit / STEP); let i = 0; for (; i < most; i++) { step(); if (!ent && p[32] > L.head - 0.15) ent = { x: p[30], slope: v[30] / v[32], v: v[32], t: T }; if (settled()) break; } return { up: up(), t: T, gutter: !!gutter, at: ent, settled: i < most };
  }
  return { p, q, v, w, ax, on, awake, rack, bowl, step, run, settled, up, upright, inPit, get t() { return T; }, get hits() { return hits; }, get gutter() { return gutter; }, get r() { return ballR; }, tick(dt) { acc += dt; let n = 0; while (acc >= STEP) { acc -= STEP; step(); n++; } return n; } };
}
