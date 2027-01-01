/* THE MAGIC SHOW: RAYS FOR THE CHECK  (assets/magic-show/rays.js)  Builders' tool, used by check.js alone.
   The nearest thing a THREE.Raycaster meets in a list of meshes: the same answer as ray.intersectObjects(list, false)[0], found faster. Each geometry gets a tree of boxes over its triangles,
   kept until its vertices or its index change; each mesh's place is worked out again only when its matrix has changed; a mesh whose ball the ray misses is not looked into.
     const rays = makeRays(THREE); rays.first(ray, list) -> { object, distance } or undefined; rays.any(ray, list) -> true as soon as anything is met */
export function makeRays(THREE) {
  const trees = new WeakMap(), places = new WeakMap(), LEAF = 6, stats = { rays: 0, trees: 0 };
  const inv = new THREE.Matrix4(), O = new THREE.Vector3(), E = new THREE.Vector3(), M = new THREE.Matrix4();
  function tree(g) {
    const P = g.attributes.position, X = g.index, r0 = g.drawRange.start, r1 = g.drawRange.count, key = (P.version ?? P.data.version) + '|' + (X ? X.version : '') + '|' + r0 + '|' + r1; let t = trees.get(g); if (t && t.P === P && t.X === X && t.key === key) return t;
    const all = X ? X.count : P.count, a = Math.max(0, r0), b = Math.min(all, r0 + r1), n = Math.max(0, Math.floor((b - a) / 3)), T = new Float64Array(n * 9), C = new Float32Array(n * 3), id = new Uint32Array(n);
    for (let i = 0; i < n; i++) { id[i] = i; for (let k = 0; k < 3; k++) { const v = X ? X.getX(a + i * 3 + k) : a + i * 3 + k, o = i * 9 + k * 3; T[o] = P.getX(v); T[o + 1] = P.getY(v); T[o + 2] = P.getZ(v); } for (let k = 0; k < 3; k++) C[i * 3 + k] = (T[i * 9 + k] + T[i * 9 + 3 + k] + T[i * 9 + 6 + k]) / 3; }
    const nodes = [], box = [];   // a node: [left, right] or [-1 - first, count]; its box: six numbers
    const make = (lo, hi) => { const me = nodes.length / 2; nodes.push(0, 0); const B = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity], K = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]; for (let i = lo; i < hi; i++) { const q = id[i]; for (let k = 0; k < 9; k++) { const v = T[q * 9 + k], x = k % 3; if (v < B[x]) B[x] = v; if (v > B[x + 3]) B[x + 3] = v; } for (let x = 0; x < 3; x++) { const v = C[q * 3 + x]; if (v < K[x]) K[x] = v; if (v > K[x + 3]) K[x + 3] = v; } } const e = 1e-6 + 1e-6 * Math.max(...B.map(Math.abs)); box.push(B[0] - e, B[1] - e, B[2] - e, B[3] + e, B[4] + e, B[5] + e);
      const d = [0, 1, 2].map(x => K[x + 3] - K[x]), ax = d[0] >= d[1] && d[0] >= d[2] ? 0 : d[1] >= d[2] ? 1 : 2; if (hi - lo <= LEAF || d[ax] < 1e-12) { nodes[me * 2] = -1 - lo; nodes[me * 2 + 1] = hi - lo; return me; }
      const c = (K[ax] + K[ax + 3]) / 2; let i = lo, j = hi - 1; while (i <= j) { if (C[id[i] * 3 + ax] < c) i++; else { const q = id[i]; id[i] = id[j]; id[j] = q; j--; } } if (i === lo || i === hi) { id.subarray(lo, hi).sort((p, q) => C[p * 3 + ax] - C[q * 3 + ax]); i = (lo + hi) >> 1; }
      const l = make(lo, i), r = make(i, hi); nodes[me * 2] = l; nodes[me * 2 + 1] = r; return me; };
    if (n) make(0, n); const S = new Float64Array(n * 9); for (let i = 0; i < n; i++) S.set(T.subarray(id[i] * 9, id[i] * 9 + 9), i * 9); stats.trees++;
    const c = box.length ? [(box[0] + box[3]) / 2, (box[1] + box[4]) / 2, (box[2] + box[5]) / 2] : [0, 0, 0], R = box.length ? Math.hypot(box[3] - box[0], box[4] - box[1], box[5] - box[2]) / 2 : 0;
    t = { P, X, key, n, S, N: Int32Array.from(nodes), B: Float64Array.from(box), c, R }; trees.set(g, t); return t;
  }
  const same = (a, b, o) => { for (let i = 0; i < 16; i++) if (a[i] !== b[o + i]) return false; return true; };
  function place(m) {
    const t = tree(m.geometry), I = !!m.isInstancedMesh, n = I ? m.count : 1, w = m.matrixWorld.elements; let p = places.get(m);
    if (p && p.t === t && p.n === n && same(w, p.w, 0) && (!I || p.v === m.instanceMatrix.version)) return p;
    p = { t, n, w: Float64Array.from(w), v: I ? m.instanceMatrix.version : 0, inv: new Float64Array(n * 16), ball: new Float64Array(n * 4), flip: new Uint8Array(n) };
    for (let i = 0; i < n; i++) { if (I) { m.getMatrixAt(i, M); M.premultiply(m.matrixWorld); } else M.copy(m.matrixWorld); const e = M.elements, d = M.determinant(); inv.copy(M).invert(); p.inv.set(inv.elements, i * 16); p.flip[i] = d < 0 ? 1 : 0; const s = Math.max(Math.hypot(e[0], e[1], e[2]), Math.hypot(e[4], e[5], e[6]), Math.hypot(e[8], e[9], e[10])), c = t.c; p.ball.set([e[0] * c[0] + e[4] * c[1] + e[8] * c[2] + e[12], e[1] * c[0] + e[5] * c[1] + e[9] * c[2] + e[13], e[2] * c[0] + e[6] * c[1] + e[10] * c[2] + e[14], d === 0 ? -1 : t.R * s + 1e-4], i * 4); }
    places.set(m, p); return p;
  }
  const stack = new Int32Array(256);
  /* the ray in the mesh's own measure, from its start to its far end: u from 0 to 1 is the same u in the world */
  function into(t, v, o, side, best, any) {
    const ox = v[o] * O.x + v[o + 4] * O.y + v[o + 8] * O.z + v[o + 12], oy = v[o + 1] * O.x + v[o + 5] * O.y + v[o + 9] * O.z + v[o + 13], oz = v[o + 2] * O.x + v[o + 6] * O.y + v[o + 10] * O.z + v[o + 14], dx = v[o] * E.x + v[o + 4] * E.y + v[o + 8] * E.z, dy = v[o + 1] * E.x + v[o + 5] * E.y + v[o + 9] * E.z, dz = v[o + 2] * E.x + v[o + 6] * E.y + v[o + 10] * E.z, ix = 1 / dx, iy = 1 / dy, iz = 1 / dz, { N, B, S } = t; let top = 0; stack[top++] = 0;
    while (top) { const k = stack[--top], b = k * 6; let a = 0, z = best;
      if (dx !== 0) { const p = (B[b] - ox) * ix, q = (B[b + 3] - ox) * ix; a = Math.max(a, Math.min(p, q)); z = Math.min(z, Math.max(p, q)); } else if (ox < B[b] || ox > B[b + 3]) continue;
      if (dy !== 0) { const p = (B[b + 1] - oy) * iy, q = (B[b + 4] - oy) * iy; a = Math.max(a, Math.min(p, q)); z = Math.min(z, Math.max(p, q)); } else if (oy < B[b + 1] || oy > B[b + 4]) continue;
      if (dz !== 0) { const p = (B[b + 2] - oz) * iz, q = (B[b + 5] - oz) * iz; a = Math.max(a, Math.min(p, q)); z = Math.min(z, Math.max(p, q)); } else if (oz < B[b + 2] || oz > B[b + 5]) continue;
      if (a > z) continue; const l = N[k * 2]; if (l >= 0) { stack[top++] = l; stack[top++] = N[k * 2 + 1]; continue; }
      for (let i = -1 - l, e = i + N[k * 2 + 1]; i < e; i++) { const s = i * 9, x = S[s], y = S[s + 1], w = S[s + 2], ax = S[s + 3] - x, ay = S[s + 4] - y, az = S[s + 5] - w, bx = S[s + 6] - x, by = S[s + 7] - y, bz = S[s + 8] - w, px = dy * bz - dz * by, py = dz * bx - dx * bz, pz = dx * by - dy * bx, det = ax * px + ay * py + az * pz; if (det === 0 || (side === 1 && det < 0) || (side === -1 && det > 0)) continue; const f = 1 / det, tx = ox - x, ty = oy - y, tz = oz - w, u = (tx * px + ty * py + tz * pz) * f; if (u < 0 || u > 1) continue; const qx = ty * az - tz * ay, qy = tz * ax - tx * az, qz = tx * ay - ty * ax, h = (dx * qx + dy * qy + dz * qz) * f; if (h < 0 || u + h > 1) continue; const r = (bx * qx + by * qy + bz * qz) * f; if (r < 0 || r > best) continue; best = r; if (any) return best; } }
    return best;
  }
  function cast(ray, list, any) {
    stats.rays++; O.copy(ray.ray.origin); const far = Math.min(ray.far, 500), D = ray.ray.direction; E.copy(D).multiplyScalar(far); let best = 1, hit; const near = ray.near;
    for (const m of list) { if (!m.layers.test(ray.layers) || !m.material) continue; const mt = m.material; if (Array.isArray(mt) || near > 0 || m.isSkinnedMesh || m.geometry.morphAttributes.position) { const h = ray.intersectObject(m, false)[0]; if (h && h.distance <= best * far) { best = h.distance / far; hit = m; if (any) return { object: m, distance: h.distance }; } continue; }
      const p = place(m); if (!p.t.n) continue; for (let i = 0; i < p.n; i++) { const b = i * 4, r = p.ball[b + 3]; if (r < 0) continue; const x = p.ball[b] - O.x, y = p.ball[b + 1] - O.y, z = p.ball[b + 2] - O.z, along = Math.max(0, Math.min(best * far, x * D.x + y * D.y + z * D.z)), ex = x - D.x * along, ey = y - D.y * along, ez = z - D.z * along; if (ex * ex + ey * ey + ez * ez > r * r) continue;
        const side = mt.side === THREE.DoubleSide ? 0 : mt.side === THREE.BackSide ? -1 : 1, q = into(p.t, p.inv, i * 16, side, best, any); if (q < best || (q === best && !hit && q < 1)) { best = q; hit = m; if (any) return { object: m, distance: best * far }; } } }
    return hit && { object: hit, distance: best * far };
  }
  return { first: (ray, list) => cast(ray, list, false), any: (ray, list) => !!cast(ray, list, true), stats };
}
