/* WRONG WAY, ACT TWO: the workshop (assets/wrong-way/act2-kit.js) — textures, materials, the decal page, and a builder that
   files shaped geometry by material and merges it (one mesh a material a piece). Everything is tinted by vertex colour over a
   few grey scans, so a whole room is a dozen draws. three.js is handed in; nothing here reads a clock. */
export function makeKit(THREE, o) {
  const base = o.base || 'assets/', keepAll = [], pending = [], warnings = [];
  const keep = x => (keepAll.push(x), x);
  let seed = 90125; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + (b - a) * rnd();
  const cnv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const ctex = (c, srgb = true, rep = false) => { const t = keep(new THREE.CanvasTexture(c)); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

  /* ---- image textures: loaded once; `grey` turns a coloured scan into light and shade about `mid`, to be tinted */
  const loadImg = url => new Promise(res => { const im = new Image(); im.onload = () => (im.decode ? im.decode() : Promise.resolve()).then(() => res(im), () => res(im)); im.onerror = () => { warnings.push('missing ' + url); res(null); }; im.src = url; });
  function img(path, { srgb = false, grey = 0, size = 512, paint = null } = {}) {
    const c = cnv(8, 8), g = c.getContext('2d'); g.fillStyle = srgb ? '#d8d8d8' : '#8080ff'; g.fillRect(0, 0, 8, 8);
    const t = ctex(c, srgb, true);
    pending.push(loadImg(base + path).then(im => {
      if (!im) return;
      if (!grey && !paint && im.width <= size) { t.image = im; t.dispose(); t.needsUpdate = true; return; }
      const k = Math.min(1, size / Math.max(im.width, im.height)), q = cnv(Math.round(im.width * k), Math.round(im.height * k)), x = q.getContext('2d', { willReadFrequently: !!grey });
      x.drawImage(im, 0, 0, q.width, q.height);
      if (paint) paint(x, q.width / 1024);
      if (grey) {
        const id = x.getImageData(0, 0, q.width, q.height), d = id.data; let sum = 0;
        for (let i = 0; i < d.length; i += 4) { const l = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]; d[i] = l; sum += l; }
        const mean = sum / (d.length / 4);
        for (let i = 0; i < d.length; i += 4) { const v = Math.max(60, Math.min(255, 218 + (d[i] - mean) * grey)); d[i] = d[i + 1] = d[i + 2] = v; }
        x.putImageData(id, 0, 0);
      }
      t.image = q; t.dispose(); t.needsUpdate = true;
    }));
    return t;
  }

  /* ---- materials. tile = metres a repeat of the map covers */
  const M = {};
  const env = o.envMap || null;
  const S2 = 'understudy/textures-s/';
  const std = (name, p, tile = 1) => { if (env) { p.envMap = env; p.envMapIntensity = p.envMapIntensity ?? 0.5; } const m = keep(new THREE.MeshStandardMaterial({ vertexColors: true, ...p })); m.name = 'ww2: ' + name; m.userData.tile = tile; return (M[name] = m); };
  const v2 = k => new THREE.Vector2(k, k);
  std('paint', { roughness: 0.62, normalMap: img('city/landmarks-tex/plaster_normal.jpg'), normalScale: v2(0.25) }, 0.9);
  std('plaster', { roughness: 0.93, map: img('city/landmarks-tex/plaster_color.jpg', { srgb: true, grey: 1.5 }), normalMap: M.paint.normalMap, normalScale: v2(0.8) }, 1.7);
  std('concrete', { roughness: 0.95, map: img('city/landmarks-tex/concrete_color.jpg', { srgb: true, grey: 1.5 }), normalMap: img('city/landmarks-tex/concrete_normal.jpg'), normalScale: v2(0.9) }, 1.8);
  std('wood', { roughness: 0.6, map: img(S2 + 'wood_floor_worn/wood_floor_worn_diff_2k@512.jpg', { srgb: true, grey: 1.25 }), normalMap: img(S2 + 'wood_floor_worn/wood_floor_worn_nor_gl_2k@256.jpg'), normalScale: v2(0.7) }, 1.5);
  std('steel', { roughness: 0.46, metalness: 0.55, normalMap: img(S2 + 'acg_Metal049C/Metal049C_1K-JPG_NormalGL@256.jpg'), normalScale: v2(0.4) }, 0.7);
  std('fabric', { roughness: 0.96, map: img(S2 + 'acg_Fabric079/Fabric079_1K-JPG_Color@256.jpg', { srgb: true, grey: 1.4 }), normalMap: img(S2 + 'acg_Fabric079/Fabric079_1K-JPG_NormalGL@256.jpg'), normalScale: v2(1.0), side: THREE.DoubleSide }, 0.32);
  std('carpet', { roughness: 1, map: img(S2 + 'dirty_carpet/dirty_carpet_diff_1k@512.jpg', { srgb: true, grey: 1.7 }), normalMap: img(S2 + 'dirty_carpet/dirty_carpet_nor_gl_1k@256.jpg'), normalScale: v2(1.2) }, 1.6);
  std('velour', { roughness: 0.94, normalMap: img(S2 + 'velour_velvet/velour_velvet_nor_gl_1k@256.jpg'), normalScale: v2(0.7), side: THREE.DoubleSide, envMapIntensity: 0.1 }, 0.6);
  std('gloss', { roughness: 0.3 }, 1);
  std('glass', { roughness: 0.08, transparent: true, opacity: 0.3, depthWrite: false, envMapIntensity: 1.2 }, 1);

  /* ---- the decal page: 1024², every printed or painted face, packed in rows; P[name] = its uv box */
  const PAGE = 1024, page = cnv(PAGE, PAGE), pg = page.getContext('2d'), P = {}; let cx = 2, cy = 2, rowH = 0;
  function print(name, w, h, draw) {
    if (cx + w + 2 > PAGE) { cx = 2; cy += rowH + 4; rowH = 0; }
    if (cy + h + 2 > PAGE) { warnings.push('decal page full at ' + name); cy = PAGE - h - 2; }
    pg.save(); pg.translate(cx, cy); pg.beginPath(); pg.rect(0, 0, w, h); pg.clip(); draw(pg, w, h); pg.restore();
    P[name] = { u0: (cx + 0.5) / PAGE, u1: (cx + w - 0.5) / PAGE, v0: 1 - (cy + h - 0.5) / PAGE, v1: 1 - (cy + 0.5) / PAGE, a: w / h };
    cx += w + 4; rowH = Math.max(rowH, h);
  }
  const pageTex = ctex(page); pageTex.generateMipmaps = true;
  std('decal', { map: pageTex, roughness: 0.75, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  std('card', { map: pageTex, roughness: 0.7, alphaTest: 0.5, side: THREE.DoubleSide });                                    // the same page, cut out: leaves, nets, wire

  /* ---- shapes (cached by their numbers), UVs in metres */
  const GEO = new Map(), cached = (k, f) => { let g = GEO.get(k); if (!g) GEO.set(k, g = f()); return g; };
  function box(w, h, d, r = 0.008) {                                          // one chamfer, its normals the faces', so an edge catches light as a round
    r = Math.min(r, w * 0.45, h * 0.45, d * 0.45);
    return cached('b' + [w, h, d, r], () => {
      const H = [w / 2, h / 2, d / 2], I = H.map(v => v - r), pos = [], nor = [];
      const vt = (k, s) => { const p = [s[0] * I[0], s[1] * I[1], s[2] * I[2]], n = [0, 0, 0]; p[k] = s[k] * H[k]; n[k] = s[k]; return [p, n]; };
      const tri = (a, b, c) => { const e = [0, 1, 2].map(i => b[0][i] - a[0][i]), f = [0, 1, 2].map(i => c[0][i] - a[0][i]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
        const dn = n.reduce((q, v, i) => q + v * (a[1][i] + b[1][i] + c[1][i]), 0); (dn >= 0 ? [a, b, c] : [a, c, b]).forEach(v => { pos.push(...v[0]); nor.push(...v[1]); }); };
      const quad = (a, b, c, e) => { tri(a, b, c); tri(a, c, e); }, S = [-1, 1];
      for (let k = 0; k < 3; k++) { const u = (k + 1) % 3, v = (k + 2) % 3, mk = (s, su, sv) => { const q = [0, 0, 0]; q[k] = s; q[u] = su; q[v] = sv; return q; };
        for (const s of S) { quad(vt(k, mk(s, -1, -1)), vt(k, mk(s, 1, -1)), vt(k, mk(s, 1, 1)), vt(k, mk(s, -1, 1)));
          for (const su of S) quad(vt(k, mk(s, su, -1)), vt(k, mk(s, su, 1)), vt(u, mk(s, su, 1)), vt(u, mk(s, su, -1))); } }
      for (const x of S) for (const y of S) for (const z of S) tri(vt(0, [x, y, z]), vt(1, [x, y, z]), vt(2, [x, y, z]));
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g;
    });
  }
  /* a cushion: a box rounded by r, its faces blown out by `puff`, welded so it shades as one skin; `sag` drops its middle */
  function soft(w, h, d, r = 0.06, puff = 0.03, sag = 0) {
    return cached('s' + [w, h, d, r, puff, sag], () => {
      const n = 7, bg = new THREE.BoxGeometry(1, 1, 1, n, 5, n), Q = bg.attributes.position, ix = bg.index.array, map = new Map(), re = [], pos = [];
      r = Math.min(r, w * 0.49, h * 0.49, d * 0.49); const I = [w / 2 - r, h / 2 - r, d / 2 - r];
      for (let i = 0; i < Q.count; i++) {
        const q = [Q.getX(i) * 2, Q.getY(i) * 2, Q.getZ(i) * 2], key = q.map(v => v.toFixed(3)).join(); let j = map.get(key);
        if (j === undefined) {
          const s = q.map((v, a) => Math.sign(v) * Math.pow(Math.abs(v), 0.7) * [w, h, d][a] / 2), c = s.map((v, a) => Math.max(-I[a], Math.min(I[a], v))), e = s.map((v, a) => v - c[a]), l = Math.hypot(...e) || 1, k = Math.min(1, r / l);
          const p = c.map((v, a) => v + e[a] * k), B = (a, b) => Math.max(0, 1 - q[a] * q[a]) * Math.max(0, 1 - q[b] * q[b]);
          p[0] += Math.sign(q[0]) * (Math.abs(q[0]) > 0.99 ? puff * B(1, 2) * 0.6 : 0); p[2] += Math.sign(q[2]) * (Math.abs(q[2]) > 0.99 ? puff * B(0, 1) : 0); p[1] += Math.sign(q[1]) * (Math.abs(q[1]) > 0.99 ? puff * B(0, 2) : 0);
          if (q[1] > 0) p[1] -= sag * B(0, 2);
          j = pos.length / 3; pos.push(...p); map.set(key, j);
        }
        re.push(j);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(Array.from(ix, i => re[i])); g.computeVertexNormals(); return g;
    });
  }
  const cyl = (rt, rb, h, seg = 14, open = false) => cached('c' + [rt, rb, h, seg, open], () => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open));
  const ball = (r, a = 14, b = 10) => cached('o' + [r, a, b], () => new THREE.SphereGeometry(r, a, b));
  const ring = (R, r, a = 8, b = 24, arc = Math.PI * 2) => cached('t' + [R, r, a, b, arc], () => new THREE.TorusGeometry(R, r, a, b, arc));
  const lathe = (pts, seg = 20) => cached('l' + pts.join() + seg, () => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), seg));
  const tube = (pts, r, seg = 0, rs = 6, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), closed, 'catmullrom', 0.35), seg || Math.max(4, pts.length * 5), r, rs, closed);
  const extrude = (pts, depth, bevel = 0.004) => cached('e' + pts.join() + [depth, bevel], () => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))); const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 10 }); g.translate(0, 0, -depth / 2); return g; });
  const plane = (w, h, a = 1, b = 1) => cached('p' + [w, h, a, b], () => new THREE.PlaneGeometry(w, h, a, b));

  /* ---- the builder: parts filed by material, moved by a stack of frames, then merged */
  const E = new THREE.Euler(), Qn = new THREE.Quaternion(), V = new THREE.Vector3(), One = new THREE.Vector3(1, 1, 1);
  const mat4 = (x, y, z, rx = 0, ry = 0, rz = 0, s = One) => new THREE.Matrix4().compose(V.set(x, y, z), Qn.setFromEuler(E.set(rx, ry, rz, 'YXZ')), s);
  class Build {
    constructor() { this.parts = {}; this.stack = [new THREE.Matrix4()]; this.shade = 1; }
    at(x, y, z, ry, f, rx = 0, rz = 0) { this.stack.push(this.stack[this.stack.length - 1].clone().multiply(mat4(x, y, z, rx, ry || 0, rz))); f(this); this.stack.pop(); return this; }
    add(mat, col, g, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = null, uvKeep = false) {
      const m = this.stack[this.stack.length - 1].clone().multiply(mat4(x, y, z, rx, ry, rz, s ? new THREE.Vector3(...s) : One));
      (this.parts[mat] = this.parts[mat] || []).push({ g, m, c: new THREE.Color(col).multiplyScalar(this.shade), uvKeep }); return this;
    }
    box(mat, col, w, h, d, x, y, z, ry, rx, rz, r) { return this.add(mat, col, box(w, h, d, r), x, y, z, ry, rx, rz); }
    /* from a corner to a corner: what a carpenter would say */
    slab(mat, col, x0, x1, y0, y1, z0, z1, r) { return this.box(mat, col, Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, 0, 0, 0, r); }
    cyl(mat, col, rt, rb, h, x, y, z, seg, rx, rz, ry) { return this.add(mat, col, cyl(rt, rb, h, seg), x, y, z, ry, rx, rz); }
    bar(mat, col, a, b, r, seg = 8) { const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
      const m = this.stack[this.stack.length - 1].clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), q, One)); (this.parts[mat] = this.parts[mat] || []).push({ g: cyl(r, r, l, seg), m, c: new THREE.Color(col).multiplyScalar(this.shade) }); return this; }
    soft(mat, col, w, h, d, x, y, z, ry, rx, rz, r, puff, sag) { return this.add(mat, col, soft(w, h, d, r, puff, sag), x, y, z, ry, rx, rz); }
    tube(mat, col, pts, r, seg, rs, closed) { return this.add(mat, col, tube(pts, r, seg, rs, closed)); }
    decal(name, w, h, x, y, z, ry = 0, rx = 0, rz = 0, mat = 'decal', col = 0xffffff) {
      const p = P[name]; if (!p) { warnings.push('no decal ' + name); return this; }
      const g = cached('d' + [name, w, h], () => { const q = new THREE.PlaneGeometry(w, h), U = q.attributes.uv; for (let i = 0; i < 4; i++) U.setXY(i, U.getX(i) ? p.u1 : p.u0, U.getY(i) ? p.v1 : p.v0); return q; });
      return this.add(mat, col, g, x, y, z, ry, rx, rz, null, true);
    }
    blob(w, d, x, z, y = 0.02, k = 1, ry = 0) { return this.decal('blob', w, d, x, y, z, ry, -Math.PI / 2, 0, 'decal', new THREE.Color(k, k, k)); }   // the soft shadow a thing stands in
    meshes(name) {
      const out = [];
      for (const mat in this.parts) { const g = merge(this.parts[mat], M[mat].userData.tile); const me = new THREE.Mesh(g, M[mat]); me.name = name + ': ' + mat; me.userData.mat = mat; if (/decal|glass/.test(mat)) me.renderOrder = mat === 'glass' ? 3 : 2; out.push(me); }
      return out;
    }
  }
  function merge(parts, tile) {
    let nv = 0, ni = 0; for (const p of parts) { nv += p.g.attributes.position.count; ni += p.g.index ? p.g.index.count : p.g.attributes.position.count; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), col = new Float32Array(nv * 3), idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    const v = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3(); let o = 0, q = 0;
    for (const p of parts) {
      const A = p.g.attributes.position, N = p.g.attributes.normal, U = p.g.attributes.uv, I = p.g.index, flip = p.m.determinant() < 0; nm.getNormalMatrix(p.m);
      const jx = p.uvKeep ? 0 : (o * 0.137) % 1, jy = p.uvKeep ? 0 : (o * 0.071) % 1;                                              // every part starts elsewhere on the scan: no two boards alike
      for (let i = 0; i < A.count; i++) {
        const a = n.fromBufferAttribute(N, i), ax = Math.abs(a.x), ay = Math.abs(a.y), az = Math.abs(a.z), x = A.getX(i), y = A.getY(i), z = A.getZ(i); let s, t;
        const sc = p.m.elements, lx = Math.hypot(sc[0], sc[1], sc[2]), ly = Math.hypot(sc[4], sc[5], sc[6]), lz = Math.hypot(sc[8], sc[9], sc[10]);
        if (ax >= ay && ax >= az) { s = z * lz; t = y * ly; } else if (ay >= az) { s = x * lx; t = z * lz; } else { s = x * lx; t = y * ly; }
        if (p.uvKeep && U) { uv[(o + i) * 2] = U.getX(i); uv[(o + i) * 2 + 1] = U.getY(i); } else { uv[(o + i) * 2] = s / tile + jx; uv[(o + i) * 2 + 1] = t / tile + jy; }
        v.set(x, y, z).applyMatrix4(p.m); pos.set([v.x, v.y, v.z], (o + i) * 3); a.applyMatrix3(nm).normalize(); nor.set([a.x, a.y, a.z], (o + i) * 3); col.set([p.c.r, p.c.g, p.c.b], (o + i) * 3);
      }
      const m = I ? I.count : A.count; for (let i = 0; i < m; i++) idx[q + i] = o + (I ? I.getX(i) : i); if (flip) for (let i = 0; i < m; i += 3) { const k = idx[q + i]; idx[q + i] = idx[q + i + 1]; idx[q + i + 1] = k; }
      o += A.count; q += m;
    }
    const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  }

  /* ---- a small glTF reader (Poly Haven's one-mesh files: a .gltf, its .bin, three maps): { geometry, material } */
  async function gltf(dir, name, paint) {
    try {
      const j = await (await fetch(`${base}${dir}/${name}.gltf`)).json(), b = await (await fetch(`${base}${dir}/${j.buffers[0].uri}`)).arrayBuffer();
      const pr = j.meshes[0].primitives[0], N = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }, rd = i => { const a = j.accessors[i], w = j.bufferViews[a.bufferView], T = { 5126: Float32Array, 5123: Uint16Array, 5125: Uint32Array }[a.componentType]; return new THREE.BufferAttribute(new T(b, (w.byteOffset || 0) + (a.byteOffset || 0), a.count * N[a.type]).slice(), N[a.type]); };
      const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', rd(pr.attributes.POSITION)); g.setAttribute('normal', rd(pr.attributes.NORMAL)); g.setAttribute('uv', rd(pr.attributes.TEXCOORD_0)); g.setIndex(rd(pr.indices));
      const m = j.materials[pr.material], uri = t => t && decodeURI(j.images[j.textures[t.index].source].uri), tx = (t, op) => { const q = img(`${dir}/${uri(t)}`, op); q.flipY = false; return q; };
      const arm = tx(m.pbrMetallicRoughness.metallicRoughnessTexture, { size: 512 }), mt = keep(new THREE.MeshStandardMaterial({ map: tx(m.pbrMetallicRoughness.baseColorTexture, { srgb: true, size: 1024, paint }), normalMap: tx(m.normalTexture, { size: 512 }), roughnessMap: arm, metalnessMap: arm, roughness: 1, metalness: 1, envMap: env, envMapIntensity: 0.5 }));
      mt.name = 'ww2: ' + name; g.computeBoundingBox(); g.computeBoundingSphere(); return { geometry: g, material: mt };
    } catch (e) { warnings.push(`model ${name}: ${e.message}`); return null; }
  }
  return { M, P, print, pageTex, Build, img, ctex, cnv, rnd, rr, keep, pending, warnings, std, gltf, plane, box, soft, cyl, ball, ring, lathe, tube, extrude, merge,
    dispose() { for (const k of keepAll) k.dispose && k.dispose(); for (const g of GEO.values()) g.dispose(); } };
}
