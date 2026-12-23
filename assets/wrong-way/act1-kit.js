/* WRONG WAY, ACT ONE: THE BUILDING KIT  (assets/wrong-way/act1-kit.js)
   Materials, geometry, printed graphics and the packed models, for scenery-act1.js. three.js is handed in.
   Every part of a piece is added to a Piece (P.add(material, geometry, placing)); Piece.finish() merges them into one mesh a
   material. Tints are vertex colours, so one material serves many things. Nothing here has a clock. */
export function makeKit(THREE, opts) {
  const V3 = THREE.Vector3, bag = [], pending = [], warnings = [];
  const keep = o => (bag.push(o), o);
  const HERE = new URL('.', import.meta.url).href, UND = new URL('../understudy/textures-s/', import.meta.url).href;
  let seed = 90021;
  const rnd = () => (seed = seed * 16807 % 2147483647, (seed - 1) / 2147483646), rr = (a, b) => a + (b - a) * rnd(), pick = a => a[Math.floor(rnd() * a.length) % a.length];
  const cnv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  /* ---- textures */
  const loader = opts.textureLoader || new THREE.TextureLoader(), files = new Map();
  function tex(url, srgb) {
    if (files.has(url)) return files.get(url);
    let done; pending.push(new Promise(r => { done = r; }));
    const t = loader.load(url, () => done(), undefined, () => { warnings.push('missing ' + url); done(); });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    files.set(url, keep(t)); return t;
  }
  function ctex(c, o = {}) {
    const t = keep(new THREE.CanvasTexture(c)); t.colorSpace = o.linear ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = 8;
    if (o.repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  }
  // a tiling normal map from a height canvas
  function normalOf(c, k = 2) {
    const w = c.width, h = c.height, s = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data, o = cnv(w, h), g = o.getContext('2d'), id = g.createImageData(w, h), d = id.data;
    const H = (x, y) => s[(((y + h) % h) * w + (x + w) % w) * 4] / 255;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const dx = (H(x + 1, y) - H(x - 1, y)) * k, dy = (H(x, y + 1) - H(x, y - 1)) * k, l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
      d[i] = (-dx / l * .5 + .5) * 255; d[i + 1] = (dy / l * .5 + .5) * 255; d[i + 2] = (1 / l * .5 + .5) * 255; d[i + 3] = 255;
    }
    g.putImageData(id, 0, 0); return ctex(o, { linear: true, repeat: true });
  }
  function grime(g, w, h, o = {}) {
    const rgb = o.rgb || '30,22,14';
    for (let i = 0; i < (o.n ?? 700); i++) { const s = rr(.6, o.s || 2.4); g.fillStyle = `rgba(${rgb},${rr(.02, o.a || .1)})`; g.fillRect(rr(0, w), rr(0, h), s, s); }
    for (let i = 0; i < (o.blots ?? 24); i++) {
      const x = rr(0, w), y = rr(0, h), r = rr(w * .02, w * (o.r || .14)), q = g.createRadialGradient(x, y, 0, x, y, r);
      q.addColorStop(0, `rgba(${rgb},${rr(.02, o.b || .12)})`); q.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    for (let i = 0; i < (o.runs || 0); i++) { const x = rr(0, w), y = rr(0, h * .7), l = rr(h * .05, h * .35), q = g.createLinearGradient(0, y, 0, y + l); q.addColorStop(0, `rgba(${rgb},${rr(.05, .2)})`); q.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = q; g.fillRect(x, y, rr(1, 5), l); }
  }

  /* ---- a small environment, so metal, glass and enamel have something to reflect */
  let env = opts.envMap || null;
  if (!env && opts.renderer) {
    const s = new THREE.Scene(), bg = new THREE.BoxGeometry(1, 1, 1), put = (c, k, p, z) => { const m = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(...p); m.scale.set(...z); s.add(m); };
    put(0x121318, 1, [0, 6, 0], [40, 16, 40]); put(0xffe9cc, 4, [6, 12, 12], [6, 2, 1]); put(0xa8c0ff, 2.6, [-10, 11, 10], [7, 1.5, 1]); put(0xffcf9a, 1.6, [13, 4, 4], [1, 5, 4]); put(0xffffff, 1.2, [0, 13, 0], [14, .2, 1]); put(0x2a231c, 1, [0, -1.9, 0], [40, .1, 40]);
    const pm = new THREE.PMREMGenerator(opts.renderer); env = keep(pm.fromScene(s, .04).texture); pm.dispose(); bg.dispose(); s.traverse(o => o.material && o.material.dispose());
  }

  /* ---- materials. tile: metres one repeat of the picture covers */
  const MAT = {};
  function material(name, p, tile = 1, kind = 'Standard') {
    const m = keep(new THREE[`Mesh${kind}Material`]({ vertexColors: true, ...(kind === 'Standard' ? { envMap: env, envMapIntensity: .45 } : {}), ...p }));
    m.name = 'wrong way: ' + name; m.userData.tile = tile; MAT[name] = m; return m;
  }
  const W = n => HERE + 'textures/' + n + '.jpg', two = (n, k = 1) => ({ map: tex(W(n + '_diff'), true), normalMap: tex(W(n + '_nor')), normalScale: new THREE.Vector2(k, k) });
  const heightNormal = (px, paint, k) => { const c = cnv(px, px); paint(c.getContext('2d', { willReadFrequently: true }), px); return normalOf(c, k); };
  // light scratches and dents, on everything that is painted, moulded or enamelled: no surface is perfectly flat
  const worn = heightNormal(256, (g, n) => { g.fillStyle = '#808080'; g.fillRect(0, 0, n, n); for (let i = 0; i < 260; i++) { const x = rr(0, n), y = rr(0, n), r = rr(3, 26), q = g.createRadialGradient(x, y, 0, x, y, r), v = rnd() < .5 ? 255 : 0; q.addColorStop(0, `rgba(${v},${v},${v},${rr(.02, .1)})`); q.addColorStop(1, `rgba(${v},${v},${v},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); } for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(0,0,0,${rr(.05, .3)})`; g.lineWidth = .7; g.beginPath(); const x = rr(0, n), y = rr(0, n); g.moveTo(x, y); g.lineTo(x + rr(-20, 20), y + rr(-20, 20)); g.stroke(); } }, 1.6);
  const weave = heightNormal(128, (g, n) => { for (let y = 0; y < n; y += 4) for (let x = 0; x < n; x += 4) { const v = ((x + y) / 4) % 2 ? 190 : 70; g.fillStyle = `rgb(${v + rr(-25, 25)},${v},${v})`; g.fillRect(x, y, 4, 4); } }, 1.5);
  material('plaster', { ...two('painted_plaster_wall', .8), roughness: .88 }, 2.2);
  material('stucco', { ...two('white_stucco', 1.5), roughness: .95 }, 1.3);
  material('lino', { ...two('old_linoleum_flooring_01', .7), roughness: .42 }, 1.25);
  material('concrete', { ...two('concrete_floor_worn_001', 1.1), roughness: .85 }, 2);
  material('asphalt', { ...two('asphalt_02', 1.2), roughness: .93 }, 3);
  material('woodDark', { ...two('wood_table_worn', .6), roughness: .5 }, 1.4);
  material('oak', { ...two('oak_veneer_01', .5), roughness: .5 }, 1.2);
  material('panel', { ...two('dark_paneled_wood', .9), roughness: .5, color: 0xffffff }, 1.9);
  material('planks', { ...two('laminate_floor_02', .7), roughness: .6 }, 1.8);
  material('rusty', { ...two('rusty_painted_metal', .8), roughness: .62, metalness: .15 }, 1.6);
  material('carpet', { map: tex(UND + 'dirty_carpet/dirty_carpet_diff_1k@512.jpg', true), roughness: 1 }, 1.4);
  material('ply', { map: tex(UND + 'plywood/plywood_diff_1k@512.jpg', true), roughness: .8 }, 1.3);
  material('plain', { normalMap: worn, normalScale: new THREE.Vector2(.5, .5), roughness: .62 }, .5);
  material('gloss', { normalMap: worn, normalScale: new THREE.Vector2(.25, .25), roughness: .24, envMapIntensity: .8 }, .7);
  material('metal', { normalMap: worn, normalScale: new THREE.Vector2(.35, .35), roughness: .36, metalness: .88, envMapIntensity: 1 }, .5);
  material('fabric', { normalMap: weave, normalScale: new THREE.Vector2(.7, .7), roughness: 1 }, .12);
  material('black', { roughness: 1 }, 1);
  material('velour', { roughness: 1, side: THREE.DoubleSide, envMapIntensity: 0 }, 1);
  material('glass', { roughness: .06, metalness: 0, transparent: true, opacity: .13, depthWrite: false, envMapIntensity: 1.1, side: THREE.DoubleSide }, 1);
  material('bottle', { roughness: .08, transparent: true, opacity: .82, envMapIntensity: 1.5 }, 1);
  // plaid: the couch, 1970s browns and oranges
  { const c = cnv(256, 256), g = c.getContext('2d'); g.fillStyle = '#7a5a36'; g.fillRect(0, 0, 256, 256);
    const bars = [[0, 46, '#4a2f1c', .75], [58, 10, '#d8b06a', .7], [84, 60, '#9a4d22', .6], [156, 8, '#e6d2a0', .75], [176, 30, '#3b3a22', .6], [220, 12, '#c4762c', .7]];
    for (const [a, w, col, al] of bars) { g.globalAlpha = al; g.fillStyle = col; g.fillRect(a, 0, w, 256); g.globalAlpha = al * .62; g.fillRect(0, a, 256, w); } g.globalAlpha = 1;
    for (let i = 0; i < 256; i += 2) { g.fillStyle = i % 4 ? 'rgba(0,0,0,.09)' : 'rgba(255,240,210,.06)'; g.fillRect(i, 0, 1, 256); g.fillRect(0, i, 256, 1); } grime(g, 256, 256, { blots: 10, b: .1 });
    material('plaid', { map: ctex(c, { repeat: true }), normalMap: weave, roughness: 1 }, .42); }
  // mesh and chain-link, cut out
  { const c = cnv(64, 64), g = c.getContext('2d'); g.clearRect(0, 0, 64, 64); g.strokeStyle = '#fff'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(64, 64); g.moveTo(64, 0); g.lineTo(0, 64); g.stroke();
    material('chainlink', { map: ctex(c, { repeat: true }), alphaTest: .35, side: THREE.DoubleSide, metalness: .6, roughness: .45 }, .075); }
  { const c = cnv(64, 64), g = c.getContext('2d'); g.fillStyle = 'rgba(40,42,44,.42)'; g.fillRect(0, 0, 64, 64); g.strokeStyle = 'rgba(120,124,126,.75)'; g.lineWidth = 1.4; for (let i = 0; i < 64; i += 8) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 64); g.moveTo(0, i); g.lineTo(64, i); g.stroke(); }
    material('screen', { map: ctex(c, { repeat: true }), transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: .8 }, .06); }
  // contact shadow: a soft dark card on the floor
  { const c = cnv(128, 128), g = c.getContext('2d'), id = g.createImageData(128, 128); for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const u = Math.max(0, Math.abs(x - 63.5) / 63.5 - .35) / .65, v = Math.max(0, Math.abs(y - 63.5) / 63.5 - .35) / .65, a = Math.max(0, 1 - Math.hypot(u, v)); id.data[(y * 128 + x) * 4 + 3] = a * a * (3 - 2 * a) * 165; } g.putImageData(id, 0, 0);
    const m = material('shadow', { map: ctex(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, 1, 'Basic'); m.toneMapped = false; }

  /* ---- printed graphics: sheets of 1024 px that share one material each */
  const sheets = [];
  function sheet(name, o = {}) {
    const c = cnv(1024, 1024), g = c.getContext('2d'); let x = 0, y = 0, row = 0; const t = ctex(c);
    material(name, { map: t, roughness: o.rough ?? .8, alphaTest: .4, side: THREE.DoubleSide }, 1);
    const S = { print(w, h, paint) {                                // → [u0, v0, u1, v1]
      w = Math.ceil(w); h = Math.ceil(h); if (x + w + 4 > 1024) { x = 0; y += row + 4; row = 0; } if (y + h > 1024) { warnings.push(`sheet ${name} is full`); return [0, 0, .01, .01]; }
      g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); paint(g, w, h); g.restore();
      const r = [(x + .5) / 1024, 1 - (y + h - .5) / 1024, (x + w - .5) / 1024, 1 - (y + .5) / 1024]; x += w + 4; row = Math.max(row, h); return r; }, used: () => (y + row) / 1024, name };
    sheets.push(S); return S;
  }
  function picture(name, w, h, paint, p = {}, kind = 'Standard') {  // a big painted thing with a material of its own
    const c = cnv(w, h); paint(c.getContext('2d'), w, h); const t = ctex(c); return material(name, { map: t, roughness: .95, ...p }, 1, kind);
  }

  /* ---- geometry (cached; UVs in metres unless the shape sets its own: userData.own) */
  const G = {}, geo = (k, f) => G[k] || (G[k] = keep(f()));
  const own = g => (g.userData.own = true, g);
  function chamfer(w, h, d, r) {
    const H = [w / 2, h / 2, d / 2], I = H.map(v => v - r), pos = [], nor = [], ix = [], seen = new Map(), a = new V3(), b = new V3(), n = new V3();
    const fp = (k, s) => { const p = [s[0] * I[0], s[1] * I[1], s[2] * I[2]], q = [0, 0, 0]; p[k] = s[k] * H[k]; q[k] = s[k]; return [p, q]; };
    const tri = (...v) => { a.set(...v[1][0]).sub(b.set(...v[0][0])); n.set(...v[2][0]).sub(b); n.crossVectors(a, n); const t = v.reduce((s, x) => s + n.x * x[1][0] + n.y * x[1][1] + n.z * x[1][2], 0); (t >= 0 ? v : [v[0], v[2], v[1]]).forEach(x => { const k = x[0].map(q => q.toFixed(5)) + '|' + x[1]; let i = seen.get(k); if (i === undefined) { i = pos.length / 3; seen.set(k, i); pos.push(...x[0]); nor.push(...x[1]); } ix.push(i); }); };
    const S = [-1, 1];
    for (let k = 0; k < 3; k++) { const u = (k + 1) % 3, v = (k + 2) % 3; for (const s of S) {
      const at = (kk, x, y) => { const q = [0, 0, 0]; q[k] = s; q[u] = x; q[v] = y; return fp(kk, q); };
      tri(at(k, -1, -1), at(k, 1, -1), at(k, 1, 1)); tri(at(k, -1, -1), at(k, 1, 1), at(k, -1, 1));
      for (const x of S) { tri(at(k, x, -1), at(k, x, 1), at(u, x, 1)); tri(at(k, x, -1), at(u, x, 1), at(u, x, -1)); }
    } }
    for (const x of S) for (const y of S) for (const z of S) tri(fp(0, [x, y, z]), fp(1, [x, y, z]), fp(2, [x, y, z]));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(ix); return g;
  }
  const box = (w, h, d, r = .008) => geo('b' + [w, h, d, r], () => { r = Math.min(r, w / 2.2, h / 2.2, d / 2.2); return r < 5e-4 ? new THREE.BoxGeometry(w, h, d) : chamfer(w, h, d, r); });
  // an upholstered or moulded block: round edges, its faces swollen by `puff`, sagging in the middle by `sag`
  const soft = (w, h, d, r = .06, puff = .02, sag = 0) => geo('s' + [w, h, d, r, puff, sag], () => {
    const g = new THREE.BoxGeometry(w, h, d, 10, 6, 10), P = g.attributes.position, p = new V3(), q = new V3();
    for (let i = 0; i < P.count; i++) {
      p.fromBufferAttribute(P, i); const u = p.x / w * 2, v = p.y / h * 2, t = p.z / d * 2;
      q.set(Math.max(-w / 2 + r, Math.min(w / 2 - r, p.x)), Math.max(-h / 2 + r, Math.min(h / 2 - r, p.y)), Math.max(-d / 2 + r, Math.min(d / 2 - r, p.z)));
      p.sub(q); if (p.lengthSq() > 1e-9) p.setLength(r); p.add(q);
      const X = (1 - u * u), Y = (1 - v * v), Z = (1 - t * t);
      if (Math.abs(v) > .99) p.y += Math.sign(v) * puff * X * Z - (v > 0 ? sag * X * Z : 0); if (Math.abs(u) > .99) p.x += Math.sign(u) * puff * Y * Z; if (Math.abs(t) > .99) p.z += Math.sign(t) * puff * X * Y;
      P.setXYZ(i, p.x, p.y, p.z);
    }
    g.computeVertexNormals(); return g;
  });
  const cyl = (a, b, h, n = 16, cap = true) => geo('c' + [a, b, h, n, cap], () => new THREE.CylinderGeometry(a, b, h, n, 1, !cap));
  const ball = (r, a = 14, b = 10) => geo('o' + [r, a, b], () => new THREE.SphereGeometry(r, a, b));
  const ring = (R, r, a = 8, b = 24, arc = Math.PI * 2) => geo('r' + [R, r, a, b, arc], () => new THREE.TorusGeometry(R, r, a, b, arc));
  const lathe = (pts, n = 18) => geo('l' + n + pts, () => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n));
  const tube = (pts, r, n = 6, closed = false, seg) => geo('t' + [r, n, closed, seg] + pts, () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new V3(...p)), closed, 'catmullrom', .25), seg || Math.max(4, pts.length * 5), r, n, closed));
  const rod = (a, b, r, n = 8) => { const g = geo('d' + [a, b, r, n], () => { const A = new V3(...a), B = new V3(...b), L = A.distanceTo(B), c = new THREE.CylinderGeometry(r, r, L, n, 1); c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), B.clone().sub(A).normalize())); c.translate(...A.add(B).multiplyScalar(.5).toArray()); return c; }); return g; };
  // a flat outline [[x, y]…] (round: corner radius) given a thickness and a bevel, facing +z
  const slab = (pts, t, bevel = .006, round = 0, holes = []) => geo('x' + [pts, t, bevel, round, JSON.stringify(holes)].join('|'), () => {
    const path = (S, p) => { if (!round) { p.forEach((q, i) => i ? S.lineTo(...q) : S.moveTo(...q)); S.closePath(); return S; }
      p.forEach((q, i) => { const a = p[(i + p.length - 1) % p.length], b = p[(i + 1) % p.length], la = Math.hypot(a[0] - q[0], a[1] - q[1]), lb = Math.hypot(b[0] - q[0], b[1] - q[1]), k = Math.min(round, la / 2.05, lb / 2.05); const s = [q[0] + (a[0] - q[0]) / la * k, q[1] + (a[1] - q[1]) / la * k], e = [q[0] + (b[0] - q[0]) / lb * k, q[1] + (b[1] - q[1]) / lb * k]; i ? S.lineTo(...s) : S.moveTo(...s); S.quadraticCurveTo(...q, ...e); }); S.closePath(); return S; };
    const S = path(new THREE.Shape(), pts); for (const h of holes) S.holes.push(path(new THREE.Path(), h));
    const g = new THREE.ExtrudeGeometry(S, { depth: Math.max(1e-4, t - 2 * bevel), bevelEnabled: bevel > 0, bevelSize: bevel, bevelOffset: -bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 6 }); g.translate(0, 0, bevel - t / 2); return g;
  });
  const rect = (w, h) => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
  const card = (w, h, uv = [0, 0, 1, 1], nx = 1, ny = 1, bend) => geo('p' + [w, h, uv, nx, ny, bend ? bend.key : ''], () => {   // a printed plane, facing +z
    const g = new THREE.PlaneGeometry(w, h, nx, ny), U = g.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, uv[0] + (uv[2] - uv[0]) * U.getX(i), uv[1] + (uv[3] - uv[1]) * U.getY(i));
    if (bend) { const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const q = bend.f(P.getX(i), P.getY(i)); P.setXYZ(i, ...q); } g.computeVertexNormals(); } return own(g);
  });
  // a wall face w × h standing on y 0, cut round its openings [x0, y0, x1, y1] (x from the middle), gridded so its shading can be aged
  const wallFace = (w, h, holes = [], step = .45) => geo('w' + [w, h, step] + holes, () => {
    const cut = (a, b, k) => { const s = new Set([a, b]); holes.forEach(q => { s.add(Math.max(a, Math.min(b, q[k]))); s.add(Math.max(a, Math.min(b, q[k + 2]))); }); const v = [...s].sort((p, q) => p - q), o = []; v.forEach((p, i) => { o.push(p); if (i < v.length - 1) { const n = Math.ceil((v[i + 1] - p) / step - 1e-6); for (let j = 1; j < n; j++) o.push(p + (v[i + 1] - p) * j / n); } }); return o; };
    const X = cut(-w / 2, w / 2, 0), Y = cut(0, h, 1), pos = [], ix = []; for (const y of Y) for (const x of X) pos.push(x, y, 0);
    for (let j = 0; j < Y.length - 1; j++) for (let i = 0; i < X.length - 1; i++) { const cx = (X[i] + X[i + 1]) / 2, cy = (Y[j] + Y[j + 1]) / 2; if (holes.some(q => cx > q[0] && cx < q[2] && cy > q[1] && cy < q[3])) continue; const a = j * X.length + i, b = a + 1, c = a + X.length, d = c + 1; ix.push(a, b, d, a, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
  });
  const floorFace = (w, d, step = .5) => geo('f' + [w, d, step], () => new THREE.PlaneGeometry(w, d, Math.ceil(w / step), Math.ceil(d / step)).rotateX(-Math.PI / 2));

  /* ---- a piece: parts filed by material, merged by finish() */
  const M4 = new THREE.Matrix4(), M5 = new THREE.Matrix4(), N3 = new THREE.Matrix3(), E = new THREE.Euler(), QQ = new THREE.Quaternion(), C = new THREE.Color(), v = new V3(), nn = new V3();
  class Piece {
    constructor(name) { this.name = name; this.group = new THREE.Group(); this.group.name = 'wrong way: ' + name; this.parts = {}; this.at = new THREE.Matrix4(); this.stack = []; this.subs = []; this.tris = 0; }
    // everything added inside f is placed in a turned, moved frame
    in(x, y, z, ry, f, rx = 0, rz = 0) { this.stack.push(this.at.clone()); this.at.multiply(M4.compose(v.set(x, y, z), QQ.setFromEuler(E.set(rx, ry, rz, 'YXZ')), nn.set(1, 1, 1))); f(this); this.at = this.stack.pop(); return this; }
    /* o: x y z, rx ry rz (radians, YXZ), s (or sx sy sz), c a colour, v how much its tone varies (default .05), age(x, y, z) a tint 0..1 in the
       piece's frame, rot turns the picture's grain a quarter */
    add(mat, g, o = {}) {
      if (!MAT[mat]) throw new Error('wrong way: no material ' + mat);
      M5.multiplyMatrices(this.at, M4.compose(v.set(o.x || 0, o.y || 0, o.z || 0), QQ.setFromEuler(E.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')), nn.set(o.sx ?? o.s ?? 1, o.sy ?? o.s ?? 1, o.sz ?? o.s ?? 1)));
      N3.getNormalMatrix(M5); const flip = M5.determinant() < 0;
      const L = this.parts[mat] || (this.parts[mat] = { p: [], n: [], u: [], c: [], i: [] }), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, I = g.index, T = MAT[mat].userData.tile;
      C.set(o.c ?? 0xffffff); const k = 1 + (rnd() - .5) * 2 * (o.v ?? .05), cr = C.r * k, cg = C.g * k, cb = C.b * k, du = o.uv0 ?? rnd() * 3, dv = o.uv0 ?? rnd() * 3, keepUV = g.userData.own, n = I ? I.count : P.count, base = L.p.length / 3;
      for (let j = 0; j < n; j++) { const jj = flip ? j - j % 3 + [0, 2, 1][j % 3] : j; L.i.push(base + (I ? I.getX(jj) : jj)); }
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i); nn.fromBufferAttribute(N, i);
        if (keepUV) L.u.push(U.getX(i), U.getY(i)); else {
          const ax = Math.abs(nn.x) * .999, ay = Math.abs(nn.y) * 1.001, az = Math.abs(nn.z), sx = o.sx ?? o.s ?? 1, sy = o.sy ?? o.s ?? 1, sz = o.sz ?? o.s ?? 1; let a, b;
          if (ax >= ay && ax >= az) { a = v.z * sz; b = v.y * sy; } else if (ay >= az) { a = v.x * sx; b = v.z * sz; } else { a = v.x * sx; b = v.y * sy; }
          if (o.rot) [a, b] = [b, a]; L.u.push(a / T + du, b / T + dv);
        }
        v.applyMatrix4(M5); nn.applyMatrix3(N3).normalize(); L.p.push(v.x, v.y, v.z); L.n.push(nn.x, nn.y, nn.z);
        const q = o.age ? o.age(v.x, v.y, v.z) : 1; L.c.push(cr * q, cg * q, cb * q);
      }
      return this;
    }
    shadow(x, z, w, d, y = .004, ry = 0, k = 1) { return this.add('shadow', card(w, d), { x, y, z, rx: -Math.PI / 2, rz: ry, v: 0, c: new THREE.Color(k, k, k) }); }
    model(m, o = {}) { for (const g of m.groups) { if (!MAT[g.mat]) throw new Error(g.mat); this.add(g.mat, g.geo, { v: 0, ...o }); } return this; }
    // a part that moves by itself (a door, a leaf): its own little piece on this one
    sub(name, x, y, z, ry = 0) { const s = new Piece(this.name + ' ' + name); s.group.position.set(x, y, z); s.group.rotation.y = ry; this.group.add(s.group); this.subs.push(s); return s; }
    // a mesh kept apart (a lamp, a screen), with a material of its own
    mesh(name, g, m, o = {}) { const k = new THREE.Mesh(g, m); k.name = name; k.position.set(o.x || 0, o.y || 0, o.z || 0); k.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ'); this.group.add(k); this.tris += (g.index ? g.index.count : g.attributes.position.count) / 3; return k; }
    finish() {
      for (const [mat, L] of Object.entries(this.parts)) {
        const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(L.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(L.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(L.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(L.c, 3)); g.setIndex(L.i);
        const m = new THREE.Mesh(g, MAT[mat]); m.name = `${this.name} · ${mat}`; if (mat === 'shadow') m.renderOrder = 1; if (mat === 'glass') m.renderOrder = 3; m.castShadow = m.receiveShadow = !/shadow|glass/.test(mat); this.group.add(m); this.tris += L.i.length / 3;
      }
      this.parts = {}; this.subs.forEach(s => s.finish()); this.group.updateMatrixWorld(true); return this;
    }
  }
  /* ---- the packed models (tools/wrong-way-models.py) */
  async function model(name, o = {}) {
    const buf = await (await fetch(HERE + 'models/' + name + '.wwm')).arrayBuffer(), dv = new DataView(buf); if (dv.getUint32(0) !== 0x57574d31) throw new Error('not a packed model: ' + name);
    const hl = dv.getUint32(4, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, hl))), B = 8 + hl, M = f => HERE + 'models/' + f + '.jpg';
    const groups = H.groups.map(h => {
      const p = new Int16Array(buf, B + h.po, h.v * 4), n = new Int8Array(buf, B + h.no, h.v * 4), u = new Int16Array(buf, B + h.uo, h.v * 2), ix = h.big ? new Uint32Array(buf, B + h.io, h.i) : new Uint16Array(buf, B + h.io, h.i);
      const P = new Float32Array(h.v * 3), N = new Float32Array(h.v * 3), U = new Float32Array(h.v * 2);
      for (let i = 0; i < h.v; i++) { for (let k = 0; k < 3; k++) { P[i * 3 + k] = p[i * 4 + k] / 32767 * H.scale; N[i * 3 + k] = n[i * 4 + k] / 127; } U[i * 2] = u[i * 2] / 32767 * h.us; U[i * 2 + 1] = 1 - u[i * 2 + 1] / 32767 * h.us; }
      const g = own(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(new THREE.BufferAttribute(ix, 1)); keep(g);
      const mat = 'model ' + h.mat, plainMat = o.plain?.includes(h.mat), f = o.tex?.[h.mat] || h.mat; if (!MAT[mat]) { if (plainMat) material(mat, { map: tex(M(f + '_diff'), true), roughness: .8 }); else if (o.skipTex?.includes(h.mat)) material(mat, { roughness: .1, color: 0x222a2a }); else { const arm = tex(M(f + (o.arm || '_arm'))); material(mat, { map: tex(M(f + '_diff'), true), normalMap: tex(M(f + '_nor_gl')), roughnessMap: arm, ...(o.arm ? { metalness: 0 } : { metalnessMap: arm, metalness: 1 }), roughness: 1, envMap: env, envMapIntensity: .5 }); } }
      return { mat, geo: g };
    });
    return { groups, lo: H.lo, hi: H.hi, tris: H.tris };
  }
  // an emissive thing that can be dimmed: { mesh, setLevel }
  const practicals = {};
  function glow(name, color, o = {}) {
    const m = keep(new THREE.MeshBasicMaterial({ color, toneMapped: o.toneMapped ?? true, map: o.map || null, side: o.side || THREE.FrontSide, vertexColors: !!o.vc, transparent: !!o.transparent, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: !o.add })); m.name = 'wrong way: ' + name;
    const on = new THREE.Color(color).multiplyScalar(o.gain ?? 1), off = new THREE.Color(o.off ?? 0x15130f);
    return { m, bind(mesh, extra) { const p = practicals[name] = { mesh, level: 0, setLevel(v) { p.level = v; m.color.copy(off).lerp(on, v); if (extra) extra(v); } }; p.setLevel(o.level ?? 0); return p; } };
  }
  return { THREE, keep, bag, pending, warnings, rnd, rr, pick, cnv, ctex, tex, grime, MAT, material, sheet, sheets, picture, box, soft, cyl, ball, ring, lathe, tube, rod, slab, rect, card, wallFace, floorFace, Piece, model, glow, practicals, own, env };
}
