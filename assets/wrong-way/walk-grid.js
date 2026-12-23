/* WRONG WAY: WHAT THE WALK MEETS OF ITS SETS (docs/wrong-way-production.md). The page keeps every fixed surface in one grid of
   1.1 million triangles; putting the show's sets in it meant building it all again at every scene and every change (130 to 180 ms in
   one frame). The sets have a small grid of their own instead: only what stands on the stage below 4.2 m, only while somebody is
   there to walk into it, built a few milliseconds a frame and swapped in when it is whole.
     g.want(); g.work(ms) each frame; g.hit(ox, oy, oz, dx, dy, dz, far) → the nearest distance or Infinity (world, a unit direction) */
export function makeGrid(THREE, { box, cell = 0.5, meshes }) {
  const [A, B] = box, nx = Math.ceil((B[0] - A[0]) / cell), nz = Math.ceil((B[2] - A[2]) / cell), g = { n: 0, builds: 0, worst: 0, ready: false, stale: false, job: null }; let T = new Float32Array(0), start = new Uint32Array(nx * nz + 1), list = new Uint32Array(0), stamp = new Uint32Array(0), q = 0;
  const I = x => Math.min(nx - 1, Math.max(0, Math.floor((x - A[0]) / cell))), J = z => Math.min(nz - 1, Math.max(0, Math.floor((z - A[2]) / cell)));
  g.want = () => { g.stale = true; };
  function* build() {
    const t = [], M = new THREE.Matrix4(), v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]; let k = 0;
    for (const o of meshes()) { const P = o.geometry.attributes.position, X = o.geometry.index, n = X ? X.count : P.count; M.copy(o.matrixWorld); if (o.isBatchedMesh || !P) continue;
      for (let i = 0; i + 2 < n; i += 3) { for (let j = 0; j < 3; j++) v[j].fromBufferAttribute(P, X ? X.getX(i + j) : i + j).applyMatrix4(M); const [a, b, c] = v; if (++k % 800 === 0) yield; if (Math.min(a.y, b.y, c.y) > B[1] || Math.max(a.y, b.y, c.y) < A[1] || Math.min(a.x, b.x, c.x) > B[0] || Math.max(a.x, b.x, c.x) < A[0] || Math.min(a.z, b.z, c.z) > B[2] || Math.max(a.z, b.z, c.z) < A[2]) continue; t.push(a.x, a.y, a.z, b.x - a.x, b.y - a.y, b.z - a.z, c.x - a.x, c.y - a.y, c.z - a.z); } yield; }
    const N = t.length / 9, F = new Float32Array(t); yield; const cnt = new Uint32Array(nx * nz + 1), span = i => { const o = i * 9, x = F[o], z = F[o + 2], x1 = x + F[o + 3], x2 = x + F[o + 6], z1 = z + F[o + 5], z2 = z + F[o + 8]; return [I(Math.min(x, x1, x2)), I(Math.max(x, x1, x2)), J(Math.min(z, z1, z2)), J(Math.max(z, z1, z2))]; };
    for (let i = 0; i < N; i++) { const [a, b, c, d] = span(i); for (let z = c; z <= d; z++) for (let x = a; x <= b; x++) cnt[z * nx + x + 1]++; if (i % 4000 === 3999) yield; } for (let c = 0; c < nx * nz; c++) cnt[c + 1] += cnt[c]; const at = cnt.slice(0, nx * nz), L = new Uint32Array(cnt[nx * nz]); yield;
    for (let i = 0; i < N; i++) { const [a, b, c, d] = span(i); for (let z = c; z <= d; z++) for (let x = a; x <= b; x++) L[at[z * nx + x]++] = i; if (i % 4000 === 3999) yield; }
    T = F; start = cnt; list = L; stamp = new Uint32Array(N); q = 0; g.n = N; g.builds++; g.ready = true;
  }
  // → true when it has just been finished
  g.work = (ms = 2.5) => { if (g.stale && !g.job) { g.stale = false; g.job = build(); } if (!g.job) return false; const t0 = performance.now(); let d = false; while (performance.now() - t0 < ms) if (g.job.next().done) { g.job = null; d = true; break; } g.worst = Math.max(g.worst, performance.now() - t0); return d; };
  g.finish = () => { if (!g.job && g.stale) { g.stale = false; g.job = build(); } while (g.job && !g.job.next().done); g.job = null; };
  g.hit = (ox, oy, oz, dx, dy, dz, far) => {
    if (!g.n) return Infinity; const f = Math.min(far, 60), ex = ox + dx * f, ez = oz + dz * f; if (Math.max(ox, ex) < A[0] || Math.min(ox, ex) > B[0] || Math.max(oz, ez) < A[2] || Math.min(oz, ez) > B[2]) return Infinity; if (++q > 0xfffffff0) { stamp.fill(0); q = 1; } let best = Infinity;
    for (let z = J(Math.min(oz, ez)), z1 = J(Math.max(oz, ez)); z <= z1; z++) for (let x = I(Math.min(ox, ex)), x1 = I(Math.max(ox, ex)); x <= x1; x++) for (let k = start[z * nx + x], e = start[z * nx + x + 1]; k < e; k++) { const i = list[k]; if (stamp[i] === q) continue; stamp[i] = q; const o = i * 9, ax = T[o + 3], ay = T[o + 4], az = T[o + 5], bx = T[o + 6], by = T[o + 7], bz = T[o + 8], px = dy * bz - dz * by, py = dz * bx - dx * bz, pz = dx * by - dy * bx, det = ax * px + ay * py + az * pz; if (det > -1e-12 && det < 1e-12) continue; const inv = 1 / det, tx = ox - T[o], ty = oy - T[o + 1], tz = oz - T[o + 2], u = (tx * px + ty * py + tz * pz) * inv; if (u < 0 || u > 1) continue; const qx = ty * az - tz * ay, qy = tz * ax - tx * az, qz = tx * ay - ty * ax, w = (dx * qx + dy * qy + dz * qz) * inv; if (w < 0 || u + w > 1) continue; const d = (bx * qx + by * qy + bz * qz) * inv; if (d >= 0 && d <= far && d < best) best = d; }
    return best;
  };
  g.clear = () => { g.n = 0; g.job = null; g.stale = false; g.ready = false; list = new Uint32Array(0); start.fill(0); T = new Float32Array(0); };
  return g;
}
