/* THE FIFTH ACE: THE EYE  (assets/magic-show/eye.js)
   Our own: two bowed trusses that meet in points at the sides, the upper one bowed more than the lower, the outer corner lifted a little; lamps stand along it. Used at the very back round the
   ring, and smaller on the face of the black front cloth. Local frame: the middle of the eye at the origin, front +Z. */
export function eyePath(a, b) {            // u 0..1 once round, from the left corner over the top -> [x, y, nx, ny]
  const at = u => { const up = u < .5, k = up ? u * 2 : 2 - u * 2, x = -a + 2 * a * k, q = x / a, s = 1 - q * q, y = (up ? b * 1.02 : -b * .94) * Math.pow(s, up ? .92 : 1.12) + .10 * q * a * .22; return [x, y]; };
  return u => { u -= Math.floor(u); const p = at(u), e = .002, m = at(Math.max(0, u - e)), n = at(Math.min(.99999, u + e)), tx = n[0] - m[0], ty = n[1] - m[1], l = Math.hypot(tx, ty) || 1; return [p[0], p[1], -ty / l, tx / l]; };
}
/* evenly along it, by length; keep: how far from each corner */
export function eyeSpots(a, b, n) { const P = eyePath(a, b), out = []; for (const up of [1, 0]) { const m = 200, L = [0], q = []; for (let i = 0; i <= m; i++) { const p = P((up ? 0 : .5) + i / m * .5 * .9999); q.push(p); if (i) L.push(L[i - 1] + Math.hypot(p[0] - q[i - 1][0], p[1] - q[i - 1][1])); } const k = n / 2; for (let j = 0; j < k; j++) { const d = L[m] * (j + .5) / k; let i = 1; while (L[i] < d) i++; out.push(q[i]); } } return out; }
export function eyeTruss(K, part, a, b, w, cx, cy, cz, o = {}) {
  const { THREE, tube, ALU2 } = K, P = eyePath(a, b), h = w / 2, n = o.n || 26, r = o.chord || .020, lace = o.lace || .0095; for (const up of [1, 0]) { const row = k => { const p = P((up ? 0 : .5) + Math.min(.9998, Math.max(.0002, k / n)) * .5), t = Math.min(1, Math.min(k, n - k) / 3.2) * .92 + .08; return { p, t }; }, C = [[-1, -1], [1, -1], [1, 1], [-1, 1]], at = (k, [i, j]) => { const { p, t } = row(k); return [cx + p[0] + p[2] * i * h * t, cy + p[1] + p[3] * i * h * t, cz + j * h]; };
    for (const c of C) { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: n + 1 }, (_, k) => new THREE.Vector3(...at(k, c)))), n, r, 4); part.add('metal', g, 0xaeb3bb); } for (let k = 1; k < n; k++) for (let f = 0; f < 4; f++) { const z = (k + f) % 2, e = C[f], g = C[(f + 1) % 4]; part.add('metal', tube(at(k, z ? e : g), at(k + 1 > n - 1 ? k : k + 1, z ? g : e), lace, 4), ALU2); if (z) part.add('metal', tube(at(k, e), at(k, g), lace, 4), ALU2); } }
  for (const s of [-1, 1]) { const p = P(s < 0 ? .0001 : .4999); part.add('metal', K.box(.16, w * 1.05, w * 1.05, .02), 0x8a8f98, cx + p[0], cy + p[1], cz); }
}
