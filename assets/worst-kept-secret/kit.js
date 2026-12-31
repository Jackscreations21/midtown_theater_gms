/* THE WORST-KEPT SECRET: THE BUILDING KIT  (assets/worst-kept-secret/kit.js)
   Materials, geometry, printed signs, plants and small parts for both scenery modules. three.js is handed in; nothing here has a clock.
     const K = makeKit(THREE, { textureLoader, renderer, envMap });
     const P = new K.Piece('name'); P.add('stone', K.box(1, 1, .3), { x: 0, y: .5, c: LOOK.stone }); P.finish(); root.add(P.group);
   Every part is added to a Piece (P.add(material, geometry, placing)); finish() merges them into one mesh a material; batch(root) then
   draws every piece's mesh of a material in ONE call. Tints are vertex colours, so one material serves many things.
   Materials: stone slate thatch cobble gravel grass hedge stucco plaster woodDark oak planks paint plain gloss metal fabric leaves glass water shadow.
   K.leaf(cell) gives the plant picture's cell for K.card (names: K.LEAF); K.bush, K.boxHedge, K.climb, K.tuft, K.pot plant it; K.bunting hangs flags.
   The geometry and the Piece are Wrong Way's (assets/wrong-way/act1-kit.js), with warp() and nrm added. Stone, slate, thatch, cobbles, leaves and
   signs are painted in code; plaster, wood, grass and gravel are files the repository already has (CREDITS.md). Keep the names: both modules use them. */
export function makeKit(THREE, opts = {}) {
  const V3 = THREE.Vector3, bag = [], pending = [], warnings = [];
  const keep = o => (bag.push(o), o);
  const REPO = p => new URL('../' + p, import.meta.url).href;
  let seed = 19150;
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
  const MAT = {}, grade = { f: null };                              // grade.f(colour, material): every tint passes through it while it is set
  function material(name, p, tile = 1, kind = 'Standard') {
    const m = keep(new THREE[`Mesh${kind}Material`]({ vertexColors: true, ...(kind === 'Standard' ? { envMap: env, envMapIntensity: .4 } : {}), ...p }));
    m.name = 'worst-kept secret: ' + name; m.userData.tile = tile; MAT[name] = m; return m;
  }
  const WW = (n, k = 1) => ({ map: tex(REPO(`wrong-way/textures/${n}_diff.jpg`), true), normalMap: tex(REPO(`wrong-way/textures/${n}_nor.jpg`)), normalScale: new THREE.Vector2(k, k) });
  const V2 = k => new THREE.Vector2(k, k), hsl = (h, s, l) => `hsl(${h},${s}%,${l}%)`;
  const paintPair = (n, k, f) => { const a = cnv(n, n), b = cnv(n, n), g = a.getContext('2d', { willReadFrequently: true }), h = b.getContext('2d', { willReadFrequently: true }); f(g, h, n); return { map: ctex(a, { repeat: true }), normalMap: normalOf(b, k), normalScale: V2(1) }; };
  // draw a thing so that it wraps round the picture's edges
  const wrap = (n, x, y, r, f) => { for (const dx of [0, -n, n]) for (const dy of [0, -n, n]) if (x + dx > -r && x + dx < n + r && y + dy > -r && y + dy < n + r) f(x + dx, y + dy); };
  const blob = (g, x, y, w, h, r) => { g.beginPath(); const j = () => rr(-r * .3, r * .3); g.moveTo(x + r, y + j() * .5); g.lineTo(x + w - r, y + j() * .5); g.quadraticCurveTo(x + w, y, x + w + j() * .4, y + r); g.lineTo(x + w + j() * .4, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h + j() * .4); g.lineTo(x + r, y + h + j() * .4); g.quadraticCurveTo(x, y + h, x + j() * .4, y + h - r); g.lineTo(x + j() * .4, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath(); };
  const soften = (g, n, k, a) => { for (let i = 0; i < k; i++) { const x = rr(0, n), y = rr(0, n), r = rr(n * .04, n * .2), d = rnd() < .55; wrap(n, x, y, r, (X, Y) => { const q = g.createRadialGradient(X, Y, 0, X, Y, r); q.addColorStop(0, d ? `rgba(60,44,24,${a})` : `rgba(255,244,214,${a})`); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(X - r, Y - r, 2 * r, 2 * r); }); } };
  // coursed limestone rubble, as a scene painter lays it in: a warm base, every stone its own tone, the light picked out along the top, the joint shadowed below
  material('stone', { ...paintPair(1024, 3.2, (g, h, n) => {
    g.fillStyle = '#c2a56c'; g.fillRect(0, 0, n, n); h.fillStyle = '#2c2c2c'; h.fillRect(0, 0, n, n); let y = 0; const rows = []; while (y < n - 1) { let t = Math.round(rr(44, 92)); if (n - y - t < 44) t = n - y; rows.push([y, t]); y += t; }
    for (const [Y, t] of rows) { let x = rr(-60, 0); const x0 = x; while (x < x0 + n - 1) { let w = rr(t * .9, t * 2.7); if (x0 + n - x - w < 40) w = x0 + n - x; const L = rr(70, 86), H = rr(35, 43), S = rr(38, 66), split = t > 70 && rnd() < .3 ? 2 : 1; for (let k = 0; k < split; k++) for (const o of [0, n]) { const X = x + o + 3, YY = Y + k * t / 2 + 3, ww = w - 6, hh = t / split - 6; blob(g, X, YY, ww, hh, 9); g.fillStyle = hsl(H, S, L - k * 4); g.fill(); g.save(); g.clip(); const q = g.createLinearGradient(0, YY, 0, YY + hh); q.addColorStop(0, 'rgba(255,250,230,.38)'); q.addColorStop(.25, 'rgba(255,250,230,0)'); q.addColorStop(.75, 'rgba(70,46,20,0)'); q.addColorStop(1, 'rgba(70,46,20,.34)'); g.fillStyle = q; g.fillRect(X, YY, ww, hh); for (let i = 0; i < 16; i++) { g.fillStyle = rnd() < .5 ? 'rgba(80,56,26,.10)' : 'rgba(255,246,220,.13)'; g.beginPath(); g.ellipse(X + rnd() * ww, YY + rnd() * hh, rr(2, 14), rr(1, 6), rr(0, 3), 0, 7); g.fill(); } g.restore();
      const v = Math.round(rr(150, 215)); blob(h, X, YY, ww, hh, 9); h.fillStyle = `rgb(${v},${v},${v})`; h.fill(); h.save(); h.clip(); for (let i = 0; i < 14; i++) { const c = rnd() < .5 ? 0 : 255; h.fillStyle = `rgba(${c},${c},${c},.10)`; h.beginPath(); h.ellipse(X + rnd() * ww, YY + rnd() * hh, rr(4, 22), rr(3, 12), rr(0, 3), 0, 7); h.fill(); } h.restore(); } x += w; } }
    soften(g, n, 26, .10); for (let i = 0; i < 150; i++) { const x = rnd() * n, y = rnd() * n, r = rr(3, 11); g.fillStyle = pick(['rgba(214,196,120,.3)', 'rgba(150,160,130,.28)', 'rgba(238,232,210,.3)']); g.beginPath(); g.ellipse(x, y, r, r * .7, 0, 0, 7); g.fill(); } }), roughness: .93 }, 1.9);
  // stone slates: courses, each slate its own grey-brown, moss in the joints
  material('slate', { ...paintPair(512, 3, (g, h, n) => { g.fillStyle = '#4d463a'; g.fillRect(0, 0, n, n); h.fillStyle = '#202020'; h.fillRect(0, 0, n, n); const R = 8, t = n / R; for (let r = 0; r < R; r++) { let x = rr(-40, 0); const x0 = x; while (x < x0 + n - 1) { let w = rr(34, 76); if (x0 + n - x - w < 26) w = x0 + n - x; const col = hsl(rr(30, 46), rr(12, 30), rr(56, 80)), e = rr(0, 5), v = Math.round(rr(120, 200)); for (const o of [0, n]) { blob(g, x + o + 1.5, r * t + 1, w - 3, t - 3 - e, 5); g.fillStyle = col; g.fill(); const q = g.createLinearGradient(0, r * t, 0, r * t + t); q.addColorStop(0, 'rgba(20,14,6,.5)'); q.addColorStop(.3, 'rgba(20,14,6,.05)'); q.addColorStop(.9, 'rgba(255,248,226,.22)'); g.fillStyle = q; g.fill(); const u = h.createLinearGradient(0, r * t, 0, r * t + t); u.addColorStop(0, `rgb(${v - 80},${v - 80},${v - 80})`); u.addColorStop(1, `rgb(${v + 50},${v + 50},${v + 50})`); blob(h, x + o + 1.5, r * t + 1, w - 3, t - 3 - e, 5); h.fillStyle = u; h.fill(); } x += w; } } soften(g, n, 14, .12); for (let i = 0; i < 130; i++) { g.fillStyle = pick(['rgba(120,136,60,.35)', 'rgba(206,196,140,.3)', 'rgba(230,226,206,.25)']); g.beginPath(); g.ellipse(rnd() * n, rnd() * n, rr(2, 9), rr(1, 5), 0, 0, 7); g.fill(); } }), roughness: .92 }, 1.25);
  material('thatch', { ...paintPair(512, 2.4, (g, h, n) => { g.fillStyle = '#c9ae72'; g.fillRect(0, 0, n, n); h.fillStyle = '#777'; h.fillRect(0, 0, n, n); for (let i = 0; i < 5200; i++) { const x = rnd() * n, y = rnd() * n, l = rr(24, 80), d = rr(-5, 5), L = rr(48, 90), v = Math.round(rr(40, 235)); wrap(n, x, y, 90, (X, Y) => { g.strokeStyle = `hsla(${rr(36, 46)},${rr(22, 46)}%,${L}%,.6)`; g.lineWidth = rr(.8, 2.2); g.beginPath(); g.moveTo(X, Y); g.lineTo(X + d, Y + l); g.stroke(); h.strokeStyle = `rgba(${v},${v},${v},.6)`; h.lineWidth = 1.8; h.beginPath(); h.moveTo(X, Y); h.lineTo(X + d, Y + l); h.stroke(); }); } soften(g, n, 12, .12); }), roughness: 1 }, .9);
  material('cobble', { ...paintPair(512, 3, (g, h, n) => { g.fillStyle = '#6e6350'; g.fillRect(0, 0, n, n); h.fillStyle = '#222'; h.fillRect(0, 0, n, n); const c = 12, s = n / c; for (let j = 0; j < c; j++) for (let i = 0; i < c; i++) { const x = (i + (j % 2) * .5 + rr(-.1, .1)) * s, y = (j + .5 + rr(-.1, .1)) * s, a = s * rr(.4, .5), b = s * rr(.36, .47), L = rr(54, 78), H = rr(32, 46); wrap(n, x, y, s, (X, Y) => { const q = g.createRadialGradient(X - a * .3, Y - b * .3, 1, X, Y, a * 1.1); q.addColorStop(0, hsl(H, 15, L + 8)); q.addColorStop(.7, hsl(H, 17, L - 4)); q.addColorStop(1, hsl(H, 17, L - 26)); g.fillStyle = q; g.beginPath(); g.ellipse(X, Y, a, b, 0, 0, 7); g.fill(); const u = h.createRadialGradient(X, Y, 1, X, Y, a); u.addColorStop(0, '#eee'); u.addColorStop(.6, '#ccc'); u.addColorStop(1, '#333'); h.fillStyle = u; h.beginPath(); h.ellipse(X, Y, a, b, 0, 0, 7); h.fill(); }); } soften(g, n, 10, .12); }), roughness: .88 }, 1.35);
  const worn = paintPair(256, 1.6, (g, h, n) => { g.fillStyle = '#fff'; g.fillRect(0, 0, n, n); h.fillStyle = '#808080'; h.fillRect(0, 0, n, n); for (let i = 0; i < 260; i++) { const x = rr(0, n), y = rr(0, n), r = rr(3, 26), v = rnd() < .5 ? 255 : 0, q = h.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${v},${v},${v},${rr(.02, .1)})`); q.addColorStop(1, `rgba(${v},${v},${v},0)`); h.fillStyle = q; h.fillRect(x - r, y - r, 2 * r, 2 * r); } });
  // painted boards: brush marks along the grain, a knot here and there, the paint thin at places
  const brushed = paintPair(256, 1.4, (g, h, n) => { g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, n, n); h.fillStyle = '#808080'; h.fillRect(0, 0, n, n); for (let i = 0; i < 420; i++) { const x = rnd() * n, y = rnd() * n, l = rr(40, 180), d = rnd() < .5; wrap(n, x, y, 190, (X, Y) => { g.fillStyle = d ? 'rgba(80,66,44,.06)' : 'rgba(255,255,255,.12)'; g.fillRect(X, Y, rr(.6, 2.2), l); h.fillStyle = d ? 'rgba(0,0,0,.12)' : 'rgba(255,255,255,.12)'; h.fillRect(X, Y, 1.4, l); }); } for (let i = 0; i < 16; i++) { g.fillStyle = 'rgba(110,84,54,.18)'; g.beginPath(); g.ellipse(rnd() * n, rnd() * n, rr(1, 4), rr(3, 12), 0, 0, 7); g.fill(); } });
  const weave = paintPair(128, 1.5, (g, h, n) => { g.fillStyle = '#fff'; g.fillRect(0, 0, n, n); for (let y = 0; y < n; y += 4) for (let x = 0; x < n; x += 4) { const v = ((x + y) / 4) % 2 ? 190 : 70; h.fillStyle = `rgb(${v},${v},${v})`; h.fillRect(x, y, 4, 4); } });
  material('stucco', { ...WW('white_stucco', 1.4), roughness: .95 }, 1.4);
  material('plaster', { ...WW('painted_plaster_wall', .8), roughness: .88 }, 2.2);
  material('woodDark', { ...WW('wood_table_worn', .7), roughness: .62 }, 1.4);
  material('oak', { ...WW('oak_veneer_01', .5), roughness: .55 }, 1.2);
  material('planks', { ...WW('laminate_floor_02', .7), roughness: .7 }, 1.8);
  material('grass', { map: tex(REPO('city/streets/leafy_grass.jpg'), true), normalMap: weave.normalMap, normalScale: V2(.5), roughness: 1 }, 1.7);
  material('gravel', { map: tex(REPO('city/streets/tarred_gravel.jpg'), true), normalMap: worn.normalMap, normalScale: V2(.8), roughness: .97 }, 1.5);
  material('paint', { map: brushed.map, normalMap: brushed.normalMap, normalScale: V2(.8), roughness: .58 }, .7);
  material('plain', { normalMap: worn.normalMap, normalScale: V2(.5), roughness: .66 }, .5);
  material('gloss', { normalMap: worn.normalMap, normalScale: V2(.22), roughness: .22, envMapIntensity: .8 }, .8);
  material('metal', { normalMap: worn.normalMap, normalScale: V2(.35), roughness: .36, metalness: .88, envMapIntensity: 1 }, .5);
  material('fabric', { normalMap: weave.normalMap, normalScale: V2(.6), roughness: 1, side: THREE.DoubleSide }, .12);
  material('glass', { roughness: .06, transparent: true, opacity: .14, depthWrite: false, envMapIntensity: 1.1, side: THREE.DoubleSide }, 1);
  material('water', { color: 0xffffff, normalMap: worn.normalMap, normalScale: V2(.35), roughness: .07, metalness: .35, envMapIntensity: 1.25 }, 1.4);
  { const c = cnv(128, 128), g = c.getContext('2d'), id = g.createImageData(128, 128); for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const u = Math.max(0, Math.abs(x - 63.5) / 63.5 - .35) / .65, v = Math.max(0, Math.abs(y - 63.5) / 63.5 - .35) / .65, a = Math.max(0, 1 - Math.hypot(u, v)); id.data[(y * 128 + x) * 4 + 3] = a * a * (3 - 2 * a) * 150; } g.putImageData(id, 0, 0);
    const m = material('shadow', { map: ctex(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, 1, 'Basic'); m.toneMapped = false; }

  /* ---- the plants' picture: sixteen cells of 256 px, cut out. LEAF[name] is the cell */
  const LEAF = { clump: 0, clumpLight: 1, rose: 2, ivy: 3, reeds: 4, tuft: 5, lavender: 6, geranium: 7, oak: 8, meadow: 9, wisteria: 10, lily: 11, roseWhite: 12, fern: 13, hollyhock: 14, bare: 15 };
  { const c = cnv(1024, 1024), g = c.getContext('2d'), cell = (i, f) => { g.save(); g.beginPath(); g.rect((i % 4) * 256 + 2, (i >> 2) * 256 + 2, 252, 252); g.clip(); g.translate((i % 4) * 256 + 128, (i >> 2) * 256 + 128); f(); g.restore(); };
    const leaf = (x, y, a, l, w, h, s, L) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(w, -l * .25, w * .9, -l * .7, 0, -l); g.bezierCurveTo(-w * .9, -l * .7, -w, -l * .25, 0, 0); const q = g.createLinearGradient(-w, 0, w, -l); q.addColorStop(0, hsl(h, s, L * .72)); q.addColorStop(.5, hsl(h, s, L)); q.addColorStop(1, hsl(h - 6, s, L * 1.3)); g.fillStyle = q; g.fill(); g.strokeStyle = `rgba(230,240,170,.3)`; g.lineWidth = .8; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -l * .9); g.stroke(); g.restore(); };
    const stem = (x0, y0, x1, y1, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x0 + (x1 - x0) * .3, y1, x1, y1); g.stroke(); };
    const clump = (h, s, L, n = 130, l = [22, 42]) => { for (let i = 0; i < n; i++) { const a = rr(0, 6.283), r = Math.sqrt(1 - i / n) * 92; leaf(Math.cos(a) * r, Math.sin(a) * r, a + 1.57 + rr(-.7, .7), rr(...l), rr(7, 13), h + rr(-10, 10), s, L * rr(.6, 1.2)); } };
    const petals = (x, y, r, h, s, L) => { for (let k = 0; k < 14; k++) { const q = 1 - k / 14, a = k * 2.4; g.fillStyle = hsl(h + rr(-5, 5), s, L - 16 + k * 1.9); g.beginPath(); g.ellipse(x + Math.cos(a) * r * q * .55, y + Math.sin(a) * r * q * .55, r * .55 * (.4 + q * .6), r * .45 * (.4 + q * .6), a, 0, 7); g.fill(); } };
    const flower = (x, y, r, col, eye) => { g.fillStyle = col; for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(x + Math.cos(k * 1.257) * r * .55, y + Math.sin(k * 1.257) * r * .55, r * .5, r * .42, k * 1.257, 0, 7); g.fill(); } g.fillStyle = eye; g.beginPath(); g.arc(x, y, r * .22, 0, 7); g.fill(); };
    cell(0, () => clump(98, 42, 30)); cell(1, () => clump(82, 46, 40)); const roses = (h, s, L) => { clump(104, 34, 28, 100, [18, 32]); for (let i = 0; i < 17; i++) { const a = rr(0, 6.28), r = Math.sqrt(rnd()) * 92; petals(Math.cos(a) * r, Math.sin(a) * r, rr(11, 21), h, s, L); } }; cell(2, () => roses(346, 68, 66)); cell(12, () => roses(44, 60, 88));
    cell(3, () => { for (let i = 0; i < 9; i++) { const x = rr(-90, 90); stem(x * .3, -124, x, rr(20, 118), 2.4, '#5a4a2c'); } for (let i = 0; i < 150; i++) { const y = rr(-122, 112), x = rr(-1, 1) * (104 - Math.max(0, y) * .5); for (const d of [-.7, 0, .7]) leaf(x, y, 3.14 + d + rr(-.2, .2), rr(14, 22), 7, 112, 36, rr(20, 36)); } });
    cell(4, () => { for (let i = 0; i < 80; i++) { const x = rr(-100, 100), t = rr(-120, 30); g.strokeStyle = hsl(rr(62, 98), 36, rr(28, 50)); g.lineWidth = rr(2, 5); g.beginPath(); g.moveTo(x * .7, 127); g.quadraticCurveTo(x * .75, t * .3, x + rr(-26, 26), t); g.stroke(); } for (let i = 0; i < 7; i++) { const x = rr(-80, 80), t = rr(-116, -50); stem(x * .8, 127, x, t, 2.4, '#7d7a42'); g.fillStyle = '#5c3a20'; g.beginPath(); g.ellipse(x, t + 14, 5.5, 20, 0, 0, 7); g.fill(); } });
    cell(5, () => { for (let i = 0; i < 130; i++) { const x = rr(-70, 70); g.strokeStyle = hsl(rr(74, 102), 44, rr(28, 52)); g.lineWidth = rr(2, 4); g.beginPath(); g.moveTo(x * .8, 127); g.quadraticCurveTo(x, 60, x * 1.6 + rr(-30, 30), rr(-70, 70)); g.stroke(); } });
    cell(6, () => { for (let i = 0; i < 62; i++) { const x = rr(-88, 88), t = rr(-118, -10); stem(x * .5, 127, x, t, 2, '#73874e'); for (let k = 0; k < 11; k++) { g.fillStyle = hsl(rr(256, 276), 42, rr(50, 72)); g.beginPath(); g.ellipse(x + rr(-4, 4), t + k * 5, 4.4, 3.2, 0, 0, 7); g.fill(); } } });
    cell(7, () => { clump(100, 40, 34, 90, [18, 30]); for (let i = 0; i < 15; i++) { const a = rr(0, 6.28), r = Math.sqrt(rnd()) * 88, X = Math.cos(a) * r, Y = Math.sin(a) * r - 12; for (let k = 0; k < 12; k++) flower(X + rr(-12, 12), Y + rr(-9, 9), rr(6, 9), hsl(rr(352, 364), 78, rr(44, 58)), '#7c1220'); } });
    cell(8, () => { stem(0, 124, 0, -40, 5, '#5a4630'); for (let i = 0; i < 120; i++) { const y = rr(-112, 100), x = rr(-1, 1) * (112 - Math.abs(y) * .45), a = Math.atan2(x, -(y - 30)) + rr(-.5, .5); leaf(x * .9, y, a, rr(26, 44), rr(9, 15), rr(76, 104), 40, rr(24, 42)); } });
    cell(9, () => { for (let i = 0; i < 90; i++) { const x = rr(-90, 90); g.strokeStyle = hsl(rr(80, 104), 40, rr(30, 50)); g.lineWidth = 2.4; g.beginPath(); g.moveTo(x * .8, 127); g.quadraticCurveTo(x, 50, x * 1.2 + rr(-18, 18), rr(-50, 80)); g.stroke(); } for (let i = 0; i < 44; i++) { const x = rr(-100, 100), y = rr(-84, 60); stem(x * .8, 127, x, y, 1.6, '#6c8a40'); flower(x, y, rr(8, 14), pick(['#fffdf4', '#f2c14b', '#e2576a', '#7f86d8', '#f3a4bd']), '#e9b63a'); } });
    cell(10, () => { clump(88, 38, 42, 46, [18, 30]); for (let i = 0; i < 15; i++) { const x = rr(-96, 96), y = rr(-90, 0), l = rr(60, 110); for (let k = 0; k < 46; k++) { const u = k / 46; g.fillStyle = hsl(rr(262, 282), 44, rr(60, 82)); g.beginPath(); g.ellipse(x + rr(-14, 14) * (1 - u), y + u * l, 5, 4, 0, 0, 7); g.fill(); } } });
    cell(11, () => { for (const [x, y, r] of [[-40, -30, 62], [54, 34, 52], [-34, 74, 38]]) { g.fillStyle = hsl(96, 38, rr(32, 42)); g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, .3, 6.1); g.closePath(); g.fill(); g.strokeStyle = 'rgba(210,230,150,.35)'; for (let k = 0; k < 9; k++) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(.5 + k * .66) * r * .9, y + Math.sin(.5 + k * .66) * r * .9); g.stroke(); } } petals(56, 28, 26, 340, 60, 86); });
    cell(13, () => { for (let k = -4; k <= 4; k++) { const a = k * .3; for (let i = 0; i < 22; i++) { const u = i / 22, x = Math.sin(a) * u * 215, y = 120 - Math.cos(a) * u * 220; for (const s of [-1, 1]) leaf(x, y, a + s * 1.15, (1 - u) * 34 + 6, 6, 100, 42, rr(26, 42)); } } });
    cell(14, () => { for (let i = 0; i < 6; i++) { const x = -92 + i * 37, t = rr(-120, -60), h = pick([342, 350, 320, 48, 12]); stem(x * .7, 127, x, t, 4, '#6d8445'); for (let k = 0; k < 13; k++) { const y = t + 6 + k * 13; petals(x + rr(-9, 9), y, 5 + k * .9, h, 62, 66); } for (let k = 0; k < 7; k++) leaf(x * .8 + rr(-8, 8), rr(70, 122), rr(-1.6, 1.6), 34, 15, 92, 36, 36); } });
    material('leaves', { map: ctex(c), alphaTest: .4, side: THREE.DoubleSide, roughness: .86, envMapIntensity: .15 }, 1); MAT.leaves.shadowSide = THREE.DoubleSide;
    // (the normals are given: a card seen from behind must not turn its own over, or it is black)
    MAT.leaves.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); }; MAT.leaves.customProgramCacheKey = () => 'wks leaves'; }
  const leaf = i => { const k = typeof i === 'string' ? LEAF[i] : i, x = k % 4, y = k >> 2, e = .004; return [x / 4 + e, 1 - (y + 1) / 4 + e, (x + 1) / 4 - e, 1 - y / 4 - e]; };
  // clipped leaves, close to: what a hedge is made of
  material('hedge', { ...paintPair(512, 2.6, (g, h, n) => { g.fillStyle = '#2c4a1e'; g.fillRect(0, 0, n, n); h.fillStyle = '#111'; h.fillRect(0, 0, n, n); for (let i = 0; i < 2600; i++) { const x = rnd() * n, y = rnd() * n, a = rr(0, 6.28), l = rr(9, 19), k = i / 2600, L = 20 + k * 30 + rr(-8, 8), v = Math.round(40 + k * 200); wrap(n, x, y, 20, (X, Y) => { for (const [q, col] of [[g, hsl(rr(84, 108), 44, L)], [h, `rgb(${v},${v},${v})`]]) { q.fillStyle = col; q.beginPath(); q.ellipse(X, Y, l * .5, l * .24, a, 0, 7); q.fill(); } }); } }), roughness: .9 }, .8);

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
  // (thin boards keep square edges: from the house the bevel cannot be seen, and it costs four times the triangles)
  const box = (w, h, d, r = .008) => geo('b' + [w, h, d, r], () => { r = Math.min(r, w / 2.2, h / 2.2, d / 2.2); return r < 5e-4 || Math.min(w, h, d) <= .036 ? new THREE.BoxGeometry(w, h, d) : chamfer(w, h, d, r); });
  // an upholstered or moulded block: round edges, its faces swollen by `puff`, sagging in the middle by `sag`
  const soft = (w, h, d, r = .06, puff = .02, sag = 0, fine = 0) => geo('s' + [w, h, d, r, puff, sag, fine], () => {
    const g = new THREE.BoxGeometry(w, h, d, ...(fine ? [10, 6, 10] : [4, 4, 4])), P = g.attributes.position, p = new V3(), q = new V3();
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
  // (small things take fewer sides)
  const few = (r, n) => Math.min(n, r < .02 ? 6 : r < .045 ? 8 : r < .1 ? 12 : n), cyl = (a, b, h, n = 16, cap = true) => (n = few(Math.max(a, b), n), geo('c' + [a, b, h, n, cap], () => new THREE.CylinderGeometry(a, b, h, n, 1, !cap)));
  const ball = (r, a = 14, b = 10) => (a = few(r * .8, a), b = Math.min(b, a - 1), geo('o' + [r, a, b], () => new THREE.SphereGeometry(r, a, b)));
  const ring = (R, r, a = 8, b = 24, arc = Math.PI * 2) => geo('r' + [R, r, a, b, arc], () => new THREE.TorusGeometry(R, r, a, b, arc));
  const lathe = (pts, n = 18) => geo('l' + n + pts, () => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n));
  const tube = (pts, r, n = 6, closed = false, seg) => geo('t' + [r, n, closed, seg] + pts, () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new V3(...p)), closed, 'catmullrom', .25), seg || Math.max(4, pts.length * 5), r, n, closed));
  const rod = (a, b, r, n = 8) => { const g = geo('d' + [a, b, r, n], () => { const A = new V3(...a), B = new V3(...b), L = A.distanceTo(B), c = new THREE.CylinderGeometry(r, r, L, n, 1); c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), B.clone().sub(A).normalize())); c.translate(...A.add(B).multiplyScalar(.5).toArray()); return c; }); return g; };
  // a flat outline [[x, y]…] (round: corner radius) given a thickness and a bevel, facing +z
  const slab = (pts, t, bevel = .006, round = 0, holes = []) => geo('x' + [pts, t, bevel, round, JSON.stringify(holes)].join('|'), () => {
    const path = (S, p) => { if (!round) { p.forEach((q, i) => i ? S.lineTo(...q) : S.moveTo(...q)); S.closePath(); return S; }
      p.forEach((q, i) => { const a = p[(i + p.length - 1) % p.length], b = p[(i + 1) % p.length], la = Math.hypot(a[0] - q[0], a[1] - q[1]), lb = Math.hypot(b[0] - q[0], b[1] - q[1]), k = Math.min(round, la / 2.05, lb / 2.05); const s = [q[0] + (a[0] - q[0]) / la * k, q[1] + (a[1] - q[1]) / la * k], e = [q[0] + (b[0] - q[0]) / lb * k, q[1] + (b[1] - q[1]) / lb * k]; i ? S.lineTo(...s) : S.moveTo(...s); S.quadraticCurveTo(...q, ...e); }); S.closePath(); return S; };
    const S = path(new THREE.Shape(), pts); for (const h of holes) S.holes.push(path(new THREE.Path(), h));
    const g = new THREE.ExtrudeGeometry(S, { depth: Math.max(1e-4, t - 2 * bevel), bevelEnabled: bevel > 0, bevelSize: bevel, bevelOffset: -bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 6 }); g.translate(0, 0, bevel - t / 2); return g;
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
    constructor(name) { this.name = name; this.group = new THREE.Group(); this.group.name = 'worst-kept secret: ' + name; this.parts = {}; this.at = new THREE.Matrix4(); this.stack = []; this.subs = []; this.tris = 0; }
    // everything added inside f is placed in a turned, moved frame
    in(x, y, z, ry, f, rx = 0, rz = 0) { this.stack.push(this.at.clone()); this.at.multiply(M4.compose(v.set(x, y, z), QQ.setFromEuler(E.set(rx, ry, rz, 'YXZ')), nn.set(1, 1, 1))); f(this); this.at = this.stack.pop(); return this; }
    /* o: x y z, rx ry rz (radians, YXZ), s (or sx sy sz), c a colour, v how much its tone varies (default .05), age(x, y, z) a tint 0..1 in the
       piece's frame, rot turns the picture's grain a quarter */
    add(mat, g, o = {}) {
      if (!MAT[mat]) throw new Error('worst-kept secret: no material ' + mat);
      M5.multiplyMatrices(this.at, M4.compose(v.set(o.x || 0, o.y || 0, o.z || 0), QQ.setFromEuler(E.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')), nn.set(o.sx ?? o.s ?? 1, o.sy ?? o.s ?? 1, o.sz ?? o.s ?? 1)));
      N3.getNormalMatrix(M5); const flip = M5.determinant() < 0;
      const L = this.parts[mat] || (this.parts[mat] = { p: [], n: [], u: [], c: [], i: [] }), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, I = g.index, T = MAT[mat].userData.tile;
      C.set(o.c ?? 0xffffff); if (grade.f) grade.f(C, mat); const k = 1 + (rnd() - .5) * 2 * (o.v ?? .05), cr = C.r * k, cg = C.g * k, cb = C.b * k, du = o.uv0 ?? rnd() * 3, dv = o.uv0 ?? rnd() * 3, keepUV = g.userData.own, n = I ? I.count : P.count, base = L.p.length / 3;
      for (let j = 0; j < n; j++) { const jj = flip ? j - j % 3 + [0, 2, 1][j % 3] : j; L.i.push(base + (I ? I.getX(jj) : jj)); }
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i); nn.fromBufferAttribute(N, i);
        if (keepUV) L.u.push(U.getX(i), U.getY(i)); else {
          const ax = Math.abs(nn.x) * .999, ay = Math.abs(nn.y) * 1.001, az = Math.abs(nn.z), sx = o.sx ?? o.s ?? 1, sy = o.sy ?? o.s ?? 1, sz = o.sz ?? o.s ?? 1; let a, b;
          if (ax >= ay && ax >= az) { a = v.z * sz; b = v.y * sy; } else if (ay >= az) { a = v.x * sx; b = v.z * sz; } else { a = v.x * sx; b = v.y * sy; }
          if (o.rot) [a, b] = [b, a]; L.u.push(a / T + du, b / T + dv);
        }
        v.applyMatrix4(M5); if (o.nrm) nn.set(...o.nrm); else nn.applyMatrix3(N3).normalize(); L.p.push(v.x, v.y, v.z); L.n.push(nn.x, nn.y, nn.z);
        const q = o.age ? o.age(v.x, v.y, v.z) : 1; L.c.push(cr * q, cg * q, cb * q);
      }
      return this;
    }
    shadow(x, z, w, d, y = .004, ry = 0, k = 1) { return this.add('shadow', card(w, d), { x, y, z, rx: -Math.PI / 2, rz: ry, v: 0, c: new THREE.Color(k, k, k) }); }
    // bend everything added so far: f(v) moves a point of the piece's frame (crooked walls, sagging ridges)
    warp(f) { for (const L of Object.values(this.parts)) for (let i = 0; i < L.p.length; i += 3) { v.set(L.p[i], L.p[i + 1], L.p[i + 2]); f(v); L.p[i] = v.x; L.p[i + 1] = v.y; L.p[i + 2] = v.z; } return this; }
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
  // an emissive thing that can be dimmed: { mesh, setLevel }
  const practicals = {};
  function glow(name, color, o = {}) {
    const m = keep(new THREE.MeshBasicMaterial({ color, toneMapped: o.toneMapped ?? true, map: o.map || null, side: o.side || THREE.FrontSide, vertexColors: !!o.vc, transparent: !!o.transparent, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: !o.add })); m.name = 'worst-kept secret: ' + name;
    const on = new THREE.Color(color).multiplyScalar(o.gain ?? 1), off = new THREE.Color(o.off ?? 0x15130f);
    return { m, bind(mesh, extra) { const p = practicals[name] = { mesh, level: 0, setLevel(v) { p.level = v; m.color.copy(off).lerp(on, v); if (extra) extra(v); } }; p.setLevel(o.level ?? 0); return p; } };
  }
  /* ---- plants and small parts. Every one is added to a Piece P in its current frame */
  const quad = (cell, w, h = w) => card(w, h, leaf(cell));
  // leaves all over a lump: an ellipsoid's surface, the light falling on it as on the whole lump and not leaf by leaf
  function bush(P, o) { const { x = 0, y = 0, z = 0, rx = .5, ry = .5, rz = .5, n = 40, cell = 'clump', s = .34, c = 0xffffff, core = true, low = -.75 } = o; if (core) P.add('hedge', ball(1, 12, 8), { x, y, z, sx: rx * .84, sy: ry * .84, sz: rz * .84, c: 0x8aa070 });
    for (let i = 0; i < n; i++) { const v = low + (1 - low) * (i + .5) / n, a = i * 2.39996 + rr(-.3, .3), q = Math.sqrt(Math.max(0, 1 - v * v)), N = [Math.cos(a) * q, v, Math.sin(a) * q]; if (o.front && N[2] < -.35) continue; P.add('leaves', quad(Array.isArray(cell) ? pick(cell) : cell, 1), { x: x + N[0] * rx * .93, y: y + v * ry * .93, z: z + N[2] * rz * .93, ry: Math.atan2(N[0], N[2]) + rr(-.35, .35), rx: -Math.asin(v) * .8 + rr(-.3, .3), rz: rr(-3, 3), s: s * rr(.8, 1.25), c, v: .16, nrm: [N[0] * .8, N[1] * .6 + .4, N[2] * .8] }); } }
  // a clipped box hedge w × h × d standing on y 0: a soft block, twigs breaking its edges
  function boxHedge(P, w, h, d, o = {}) { P.add('hedge', soft(w, h, d, .09, .03), { y: h / 2 + (o.y || 0), c: o.c ?? 0xdfe8c8 }); const n = o.n ?? Math.round((w * h * 2 + w * d) * 22);
    for (let i = 0; i < n; i++) { const f = rnd(), a = rnd() < .5 ? 1 : -1; let p, N; if (f < .44) { p = [rr(-w / 2, w / 2), rr(.04, h), a * d / 2]; N = [0, .3, a]; } else if (f < .8) { p = [rr(-w / 2, w / 2), h, rr(-d / 2, d / 2)]; N = [0, 1, .2]; } else { p = [a * w / 2, rr(.04, h), rr(-d / 2, d / 2)]; N = [a, .3, .2]; } P.add('leaves', quad(rnd() < .6 ? 'clump' : 'clumpLight', 1), { x: p[0], y: p[1] + (o.y || 0), z: p[2], ry: Math.atan2(N[0], N[2]) + rr(-.5, .5), rx: N[1] > .9 ? -1.2 + rr(-.4, .4) : rr(-.4, .2), rz: rr(-3, 3), s: rr(.13, .22), v: .2, c: 0xe8f0d0, nrm: N }); } }
  // a climbing plant over a wall that faces +z: pts [[x, y]…] in metres, thick where they are close
  function climb(P, pts, z, o = {}) { for (const [x, y, k = 1] of pts) P.add('leaves', quad(Array.isArray(o.cell) ? pick(o.cell) : o.cell || 'rose', 1), { x: x + rr(-.08, .08), y: y + rr(-.08, .08), z: z + rr(.02, .11), rz: o.hang ? rr(-.2, .2) : rr(-3, 3), ry: rr(-.4, .4), rx: rr(-.35, .1), s: (o.s || .46) * k * rr(.8, 1.2), v: .14, nrm: [rr(-.2, .2), .35, 1] }); }
  // crossed cards standing on the ground: grass, reeds, flowers
  function tuft(P, x, z, cell, s, o = {}) { const n = o.k || 2; for (let k = 0; k < n; k++) P.add('leaves', quad(cell, 1), { x, y: (o.y || 0) + s * .48, z, ry: (k - (n - 1) / 2) * .8 + rr(-.2, .2), s, v: .14, nrm: [0, .8, .6], c: o.c }); }
  // a flower pot, what grows in it on top; → its height
  function pot(P, x, y, z, r, cell = 'geranium', c = 0xb5653f) { P.add('plain', lathe([[0, 0], [r * .68, 0], [r * .72, r * .06], [r * .94, r * 1.35], [r * 1.06, r * 1.36], [r * 1.06, r * 1.66], [r * .95, r * 1.68], [r * .9, r * 1.45], [0, r * 1.45]], 14), { x, y, z, c, v: .12 }); bush(P, { x, y: y + r * 2.3, z, rx: r * 1.5, ry: r * 1.1, rz: r * 1.5, n: 9, cell, s: r * 2.7, core: false, low: -.3 }); return y + r * 1.6; }
  // bulbs or flags hung in a swag: f(u, x, y, z) at n + 1 places from a to b
  const swag = (a, b, sag, n, f) => { for (let i = 0; i <= n; i++) { const u = i / n; f(u, a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - sag * 4 * u * (1 - u), (a[2] || 0) + ((b[2] || 0) - (a[2] || 0)) * u); } };
  const flag = geo('flag', () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, .16, -.62, .05, -.16, -.62, .05, 0, -1, .02], 3)); g.setIndex([0, 3, 1, 1, 3, 2, 3, 4, 2]); g.computeVertexNormals(); return g; });
  function bunting(P, a, b, sag, o = {}) { const L = Math.hypot(b[0] - a[0], b[1] - a[1], (b[2] || 0) - (a[2] || 0)), n = o.n || Math.round(L / (o.gap || .3)), cols = o.cols || [0xd8413f, 0xf2c14b, 0x3f86b8, 0x5da05a, 0xf3ead2, 0xe58fa8], ps = [], ry = -Math.atan2((b[2] || 0) - (a[2] || 0), b[0] - a[0]); swag(a, b, sag, n * 2, (u, x, y, z) => ps.push([x, y, z])); P.add('plain', tube(ps, .006, 3, false, n), { c: 0xe8e0cc }); for (let i = 0; i < n; i++) { const p = ps[i * 2 + 1]; P.add('fabric', flag, { x: p[0], y: p[1], z: p[2], ry: ry + rr(-.25, .25), rx: rr(-.12, .2), s: (o.s || .24) * rr(.94, 1.06), c: cols[i % cols.length], v: .07 }); } }

  /* ---- ONE DRAW A MATERIAL: every piece's mesh of a material in one BatchedMesh that follows the pieces' own transforms (Wrong Way's way).
     The pieces' meshes stay in the graph, not drawn, for rays, boxes and whoever carries a prop. → { sync(), dispose(), list } */
  function batch(root) {
    const by = new Map(), list = []; if (!THREE.BatchedMesh || opts.batch === false) return { sync() {}, dispose() {}, list };
    root.traverse(o => { if (o.isMesh && Object.values(MAT).includes(o.material) && o.geometry.attributes.color && o.geometry.index) (by.get(o.material) || by.set(o.material, []).get(o.material)).push(o); }); const inv = new THREE.Matrix4(), M = new THREE.Matrix4();
    for (const [m, L] of by) { if (L.length < 2) continue; const b = new THREE.BatchedMesh(L.length, L.reduce((s, o) => s + o.geometry.attributes.position.count, 0), L.reduce((s, o) => s + o.geometry.index.count, 0), m); b.name = m.name; b.frustumCulled = false; b.perObjectFrustumCulled = true; b.sortObjects = false; b.receiveShadow = !/shadow|glass|halo|bulb|pane/.test(m.name); b.castShadow = b.receiveShadow && !/leaves/.test(m.name); b.renderOrder = L[0].renderOrder;
      const ids = L.map(o => { const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv', 'color']) g.setAttribute(k, o.geometry.attributes[k]); g.setIndex(o.geometry.index); return b.addGeometry(g); }), seen = L.map(() => null);
      b.userData.sync = () => { inv.copy(root.matrixWorld).invert(); L.forEach((o, i) => { let v = !o.userData.off; for (let k = o.parent; v && k && k !== root; k = k.parent) if (!k.visible) v = false; if (seen[i] !== v) { b.setVisibleAt(ids[i], v); seen[i] = v; } if (v) b.setMatrixAt(ids[i], M.multiplyMatrices(inv, o.matrixWorld)); }); };
      L.forEach(o => { o.visible = false; o.userData.batched = b; }); list.push(b); root.add(b); }
    return { list, sync() { for (const b of list) b.userData.sync(); }, dispose() { for (const b of list) b.dispose(); } };
  }
  return { THREE, grade, REPO, paintPair, keep, bag, pending, warnings, rnd, rr, pick, cnv, ctex, tex, normalOf, grime, MAT, material, sheet, sheets, picture, box, soft, cyl, ball, ring, lathe, tube, rod, slab, rect, card, wallFace, floorFace, geo, own, chamfer, Piece, glow, practicals, env, LEAF, leaf, quad, bush, boxHedge, climb, tuft, pot, swag, flag, bunting, batch };
}

/* THE TRACKS, shared so that both modules move alike: piece -> [{ c: scene n, t0, t1, w: [[X, Z, angle]…] }], in the order they happen; x is
   workOf(). A piece stands at its last waypoint until its next track. at(name, n, x, first, out) -> out [X, Z, angle, moving]. */
export function makeTracks(T) {
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = u => { u = clamp(u); return u * u * (3 - 2 * u); };
  for (const l of Object.values(T)) { l.sort((a, b) => a.c - b.c || a.t0 - b.t0); for (const k of l) { k.L = [0]; for (let i = 1; i < k.w.length; i++) k.L.push(k.L[i - 1] + Math.max(1e-6, Math.hypot(k.w[i][0] - k.w[i - 1][0], (k.w[i][1] ?? 0) - (k.w[i - 1][1] ?? 0)))); let a = 0; k.a = k.w.map(q => (q[2] === undefined ? a : (a = q[2]))); } }
  function along(k, u, out) { const D = u * k.L[k.L.length - 1]; let i = 1; while (i < k.L.length - 1 && k.L[i] < D) i++; const f = clamp((D - k.L[i - 1]) / (k.L[i] - k.L[i - 1])), p = k.w[i - 1], q = k.w[i]; out[0] = p[0] + (q[0] - p[0]) * f; out[1] = (p[1] ?? 0) + ((q[1] ?? 0) - (p[1] ?? 0)) * f; let d = k.a[i] - k.a[i - 1]; d = ((d + 540) % 360) - 180; out[2] = k.a[i - 1] + d * ease(f); return out; }
  return { T, ease, clamp, span: (t, a, b) => ease((t - a) / (b - a)), at(name, n, x, first, out = [0, 0, 0, 0]) {
    const l = T[name]; let last = null, live = null; out[3] = 0; if (l) for (const k of l) { if (k.c < n || (k.c === n && x >= k.t1)) last = k; else if (k.c === n && x > k.t0) { live = k; break; } else break; }
    if (live) { out[3] = 1; return along(live, ease((x - live.t0) / (live.t1 - live.t0)), out); } if (last) return along(last, 1, out); if (l && first === undefined) return along(l[0], 0, out); const s = first || [0, 0, 0]; out[0] = s[0]; out[1] = s[1] ?? 0; out[2] = s[2] ?? 0; return out; } };
}
