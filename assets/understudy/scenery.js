/* THE UNDERSTUDY: SCENERY  (assets/understudy/scenery.js)
   The set and the house's dressing of "The Understudy" on the Van Wezel's stage, as one plain (classic) script: no
   imports, no bundler, three.js handed in.  docs/understudy-scenery.md is the manual; understudy-preview.html shows it.

     var api = window.UNDERSTUDY_SCENERY.build(THREE, { gltfLoader: new GLTFLoader(), renderer: renderer });
     api.group.position.set(77.0, 2.557, 0); scene.add(api.group);

   THE FRAME (api-local; everything this file exposes uses it): origin = the middle of the proscenium line ON THE DECK;
   +x = STAGE RIGHT = house left (the Van Wezel's world +x), +z = UPSTAGE (world +z; the house is -z), +y up, metres.
   Inside, the stage is authored in assets/understudy-set.json's own SET FRAME (x stage LEFT +, z toward the house +,
   origin 5.71 m upstage of the proscenium line): one child group at (0, 0, 5.71) turned 180 deg about y, so that file's
   numbers go in unchanged.  The house's dressing is authored in api-local (world minus (77, 2.557, 0)).

   TIME: nothing here uses setTimeout or a clock.  Every motion is a pure function of api.intermissionProgress (0..1 over
   the 900 s interval: one timeline drives every mover, stage and house), the truss fall's own progress (advanced by
   tick(dt) after trussFall(), or set directly with api.setTrussFall(u)), and dt handed to api.tick(dt) for the
   ambient things (snow, the goal light, the disco ball, flames).  Upgrades (GLB models, image textures) arrive
   asynchronously; build() returns a complete hand-built set at once and api.ready resolves when every upgrade landed. */
(function (root) {
'use strict';
var INTERVAL = 900, DEG = Math.PI / 180;

function build(THREE, opts) {
  opts = opts || {};
  var BASE = opts.base || 'assets/understudy/';
  var V3 = THREE.Vector3, Q = THREE.Quaternion;
  var disposables = [], warnings = [], pending = [];
  var SHADOWS = !!opts.shadows;                                   // real shadow maps: off by default (contact-shadow blobs stand in)
  function keep(o) { disposables.push(o); return o; }
  function warn(s) { warnings.push(s); if (opts.verbose) console.warn('understudy scenery: ' + s); }

  /* ---------------------------------------------------------------- a seeded random, so every build is the same */
  var seed = 1234567;
  function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
  function rr(a, b) { return a + (b - a) * rnd(); }
  function pick(a) { return a[Math.floor(rnd() * a.length) % a.length]; }

  /* ---------------------------------------------------------------- canvases and procedural surfaces */
  function cnv(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function ctex(c, srgb, rep) {
    var t = new THREE.CanvasTexture(c); if (srgb !== false) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
    t.userData.bytes = c.width * c.height * 4 * 1.33; return keep(t);
  }
  // speckle and blotch a canvas: the common base of every hand-made surface
  function grime(g, w, h, o) {
    o = o || {};
    var i, n = o.n || 900;
    for (i = 0; i < n; i++) {                                      // speckle
      g.fillStyle = 'rgba(' + (o.rgb || '0,0,0') + ',' + rr(0.02, o.a || 0.08).toFixed(3) + ')';
      var s = rr(1, o.s || 3); g.fillRect(rr(0, w), rr(0, h), s, s);
    }
    for (i = 0; i < (o.blots || 30); i++) {                        // soft blotches
      var x = rr(0, w), y = rr(0, h), r = rr(w * 0.02, w * (o.blotR || 0.12));
      var gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(' + (o.rgb || '0,0,0') + ',' + rr(0.02, o.blotA || 0.10).toFixed(3) + ')');
      gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    for (i = 0; i < (o.scratches || 0); i++) {                     // thin scratches
      g.strokeStyle = 'rgba(' + (o.scratchRgb || '255,255,255') + ',' + rr(0.05, o.scratchA || 0.25).toFixed(3) + ')';
      g.lineWidth = rr(0.5, 1.6); g.beginPath(); var x0 = rr(0, w), y0 = rr(0, h), a = rr(0, Math.PI * 2), l = rr(8, o.scratchL || 60);
      g.moveTo(x0, y0); g.quadraticCurveTo(x0 + Math.cos(a + 0.3) * l * 0.5, y0 + Math.sin(a + 0.3) * l * 0.5, x0 + Math.cos(a) * l, y0 + Math.sin(a) * l); g.stroke();
    }
  }
  // a tiling normal map made from a height canvas (sobel)
  function normalFrom(c, k) {
    var w = c.width, h = c.height, src = c.getContext('2d').getImageData(0, 0, w, h).data;
    var out = cnv(w, h), og = out.getContext('2d'), id = og.createImageData(w, h), d = id.data;
    function H(x, y) { x = (x + w) % w; y = (y + h) % h; return src[(y * w + x) * 4] / 255; }
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var dx = (H(x + 1, y) - H(x - 1, y)) * (k || 2), dy = (H(x, y + 1) - H(x, y - 1)) * (k || 2);
      var l = Math.sqrt(dx * dx + dy * dy + 1), i = (y * w + x) * 4;
      d[i] = (-dx / l * 0.5 + 0.5) * 255; d[i + 1] = (dy / l * 0.5 + 0.5) * 255; d[i + 2] = (1 / l * 0.5 + 0.5) * 255; d[i + 3] = 255;
    }
    og.putImageData(id, 0, 0); return ctex(out, false, true);
  }
  var PROC = {};
  function proc(name, size, paint, bump) {                        // a cached procedural texture (and its normal map)
    if (PROC[name]) return PROC[name];
    var c = cnv(size[0], size[1]), g = c.getContext('2d'); paint(g, c.width, c.height);
    var r = { map: ctex(c, true, true) };
    if (bump) { var hc = cnv(size[0], size[1]); bump(hc.getContext('2d'), hc.width, hc.height); r.normalMap = normalFrom(hc, bump.k || 2); }
    return (PROC[name] = r);
  }

  /* ---------------------------------------------------------------- image textures (Poly Haven / ambientCG sets) */
  var texLoader = new THREE.TextureLoader();
  var FILE_TEX = {};
  var HERO_TEX = {};
  function fileTex(path, srgb, limit) {
    if (FILE_TEX[path]) return FILE_TEX[path];
    var t, p = new Promise(function (res) {
      t = texLoader.load(BASE + path, function (tx) {
        var im = tx.image, L = limit || 512;
        if (im && im.width && Math.max(im.width, im.height) > L) {       // the GPU budget: resample big maps down
          var k = L / Math.max(im.width, im.height), c = cnv(Math.round(im.width * k), Math.round(im.height * k));
          c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); tx.image = c; tx.needsUpdate = true;
        }
        tx.userData.bytes = tx.image.width * tx.image.height * 4 * 1.33; res(true); },
        undefined, function () { warn('texture missing: ' + path); res(false); });
    });
    pending.push(p);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return (FILE_TEX[path] = keep(t));
  }
  // the texture sets: [folder, diffuse, normal, arm-or-null, roughness-or-null, metalness-or-null, ao-or-null]
  var SETS = {
    plywood: ['plywood', 'plywood_diff_1k.jpg', 'plywood_nor_gl_1k.jpg', 'plywood_arm_1k.jpg'],
    osb: ['oriented_strand_board', 'oriented_strand_board_diff_1k.jpg', 'oriented_strand_board_nor_gl_1k.jpg', 'oriented_strand_board_arm_1k.jpg'],
    planksBlack: ['black_painted_planks', 'black_painted_planks_diff_2k.jpg', 'black_painted_planks_nor_gl_2k.jpg', 'black_painted_planks_arm_2k.jpg'],
    woodWorn: ['wood_floor_worn', 'wood_floor_worn_diff_2k.jpg', 'wood_floor_worn_nor_gl_2k.jpg', 'wood_floor_worn_arm_2k.jpg'],
    corrugated: ['corrugated_iron', 'corrugated_iron_diff_1k.jpg', 'corrugated_iron_nor_gl_1k.jpg', 'corrugated_iron_arm_1k.jpg'],
    shutter: ['painted_metal_shutter', 'painted_metal_shutter_diff_1k.jpg', 'painted_metal_shutter_nor_gl_1k.jpg', 'painted_metal_shutter_arm_1k.jpg'],
    bluePlate: ['blue_metal_plate', 'blue_metal_plate_diff_1k.jpg', 'blue_metal_plate_nor_gl_1k.jpg', 'blue_metal_plate_arm_1k.jpg'],
    greenPlate: ['metal_plate', 'metal_plate_diff_1k.jpg', 'metal_plate_nor_gl_1k.jpg', 'metal_plate_arm_1k.jpg'],
    rubberTiles: ['rubber_tiles', 'rubber_tiles_diff_1k.jpg', 'rubber_tiles_nor_gl_1k.jpg', 'rubber_tiles_arm_1k.jpg'],
    concrete: ['garage_floor', 'garage_floor_diff_2k.jpg', 'garage_floor_nor_gl_2k.jpg', 'garage_floor_arm_2k.jpg'],
    hangar: ['hangar_concrete_floor', 'hangar_concrete_floor_diff_1k.jpg', 'hangar_concrete_floor_nor_gl_1k.jpg', 'hangar_concrete_floor_arm_1k.jpg'],
    hessian: ['hessian_230', 'hessian_230_diff_1k.jpg', 'hessian_230_nor_gl_1k.jpg', 'hessian_230_arm_1k.jpg'],
    carpet: ['dirty_carpet', 'dirty_carpet_diff_1k.jpg', 'dirty_carpet_nor_gl_1k.jpg', 'dirty_carpet_arm_1k.jpg'],
    velour: ['velour_velvet', 'velour_velvet_diff_1k.jpg', 'velour_velvet_nor_gl_1k.jpg', 'velour_velvet_arm_1k.jpg'],
    brick: ['red_brick', 'red_brick_diff_1k.jpg', 'red_brick_nor_gl_1k.jpg', 'red_brick_arm_1k.jpg'],
    block: ['acg_Bricks088', 'Bricks088_1K-JPG_Color.jpg', 'Bricks088_1K-JPG_NormalGL.jpg', null, 'Bricks088_1K-JPG_Roughness.jpg', null, 'Bricks088_1K-JPG_AmbientOcclusion.jpg'],
    diamond: ['acg_DiamondPlate008A', 'DiamondPlate008A_1K-JPG_Color.jpg', 'DiamondPlate008A_1K-JPG_NormalGL.jpg', null, 'DiamondPlate008A_1K-JPG_Roughness.jpg', 'DiamondPlate008A_1K-JPG_Metalness.jpg', 'DiamondPlate008A_1K-JPG_AmbientOcclusion.jpg'],
    brushed: ['acg_Metal009', 'Metal009_1K-JPG_Color.jpg', 'Metal009_1K-JPG_NormalGL.jpg', null, 'Metal009_1K-JPG_Roughness.jpg', 'Metal009_1K-JPG_Metalness.jpg', null],
    rubber: ['acg_Rubber004', 'Rubber004_1K-JPG_Color.jpg', 'Rubber004_1K-JPG_NormalGL.jpg', null, 'Rubber004_1K-JPG_Roughness.jpg', null, null],
    perforated: ['acg_SheetMetal001', 'SheetMetal001_1K-JPG_Color.jpg', 'SheetMetal001_1K-JPG_NormalGL.jpg', null, 'SheetMetal001_1K-JPG_Roughness.jpg', 'SheetMetal001_1K-JPG_Metalness.jpg', null],
    snow: ['acg_Snow014', 'Snow014_1K-JPG_Color.jpg', 'Snow014_1K-JPG_NormalGL.jpg', null, 'Snow014_1K-JPG_Roughness.jpg', null, 'Snow014_1K-JPG_AmbientOcclusion.jpg'],
  };
  var USE_FILES = opts.textures !== false;
  // the sets this file uses (only these are fetched): the others in SETS are listed for whoever dresses more
  var USED_SETS = { plywood: 1, planksBlack: 1, woodWorn: 1, shutter: 1, block: 1, hessian: 1, carpet: 1, velour: 1, rubberTiles: 1, brushed: 1, rubber: 1, perforated: 1, snow: 1 };
  function setMaps(name) {                                         // { map, normalMap, roughnessMap, metalnessMap, aoMap } for a set
    var s = SETS[name], f = 'textures/' + s[0] + '/', r = {}, L = HERO_TEX[name] ? 1024 : 512;
    if (!USE_FILES) return r;
    var L2 = 256;                                                  // the detail maps at a quarter of the colour's pixels
    r.map = fileTex(f + s[1], true, L); r.normalMap = fileTex(f + s[2], false, L2);
    if (s[3]) { var arm = fileTex(f + s[3], false, L2); r.aoMap = arm; r.roughnessMap = arm; r.metalnessMap = arm; }
    else { if (s[4]) r.roughnessMap = fileTex(f + s[4], false, L2); if (s[5]) r.metalnessMap = fileTex(f + s[5], false, L2); if (s[6]) r.aoMap = fileTex(f + s[6], false, L2); }
    return r;
  }

  /* ---------------------------------------------------------------- the environment (reflections for metal and gloss) */
  var envMap = opts.envMap || null;
  if (!envMap && opts.renderer && THREE.PMREMGenerator) {
    try {
      var es = new THREE.Scene(), eg = new THREE.BoxGeometry(1, 1, 1);
      var room = new THREE.Mesh(eg, new THREE.MeshBasicMaterial({ color: 0x14161c, side: THREE.BackSide })); room.scale.set(40, 16, 40); room.position.y = 6; es.add(room);
      [[0xfff0d8, 6, 14, -12, 6, 2, 4], [0x9fc0ff, -10, 12, 10, 8, 1.5, 3], [0xffd2a0, 12, 4, 8, 2, 5, 2.2], [0xffffff, 0, 15.8, 0, 14, 0.3, 1.4], [0x6080ff, -16, 3, -6, 1, 4, 1.8]].forEach(function (p) {
        var m = new THREE.Mesh(eg, new THREE.MeshBasicMaterial({ color: new THREE.Color(p[0]).multiplyScalar(p[6]) }));
        m.position.set(p[1], p[2], p[3]); m.scale.set(p[4], p[5], p[4] > 3 ? 1 : p[4]); es.add(m);
      });
      var floor = new THREE.Mesh(eg, new THREE.MeshBasicMaterial({ color: 0x2a2620 })); floor.scale.set(40, 0.1, 40); floor.position.y = -1.9; es.add(floor);
      var pm = new THREE.PMREMGenerator(opts.renderer); envMap = keep(pm.fromScene(es, 0.035).texture); pm.dispose();
      es.traverse(function (o) { if (o.material) o.material.dispose(); }); eg.dispose();
    } catch (e) { warn('no environment map: ' + e.message); envMap = null; }
  }

  /* ---------------------------------------------------------------- materials (shared, by name) */
  var MATS = {};
  function std(name, p, set, tile) {
    if (MATS[name]) return MATS[name];
    p = Object.assign({}, p);
    if (set) {
      var maps = setMaps(set);
      for (var k in maps) p[k] = maps[k];
    }
    if (envMap) { p.envMap = envMap; if (p.envMapIntensity === undefined) p.envMapIntensity = 0.55; }
    var m = new THREE.MeshStandardMaterial(p); m.name = 'understudy: ' + name;
    m.userData.tile = tile || 1; MATS[name] = keep(m); return m;
  }
  function basic(name, p) { if (MATS[name]) return MATS[name]; var m = new THREE.MeshBasicMaterial(p); m.name = 'understudy: ' + name; MATS[name] = keep(m); return m; }
  function mat(name) { var m = MATS[name]; if (!m) throw new Error('understudy scenery: no material ' + name); return m; }

  /* ---------------------------------------------------------------- geometry */
  var GEO = {};
  function cached(key, fn) { return GEO[key] || (GEO[key] = keep(fn())); }
  // a box with rounded (seg >= 2) or chamfered (seg 1) edges, as three's RoundedBoxGeometry, with UVs in metres
  function rbox(w, h, d, r, seg) {
    seg = seg === undefined ? 1 : seg; r = Math.min(r === undefined ? 0.01 : r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4);
    return cached('rb' + [w, h, d, r, seg].map(function (v) { return v.toFixed(4); }).join(','), function () {
      var n = seg * 2 + 1, g = new THREE.BoxGeometry(1, 1, 1, n, n, n);
      if (r <= 0.0005) { g.scale(w, h, d); return metreUV(g); }
      var P = g.attributes.position, N = g.attributes.normal, half = 0.5 / n;
      var box = new V3(w / 2 - r, h / 2 - r, d / 2 - r), p = new V3(), nn = new V3();
      for (var i = 0; i < P.count; i++) {
        p.fromBufferAttribute(P, i); nn.copy(p);
        nn.x -= Math.sign(nn.x) * half; nn.y -= Math.sign(nn.y) * half; nn.z -= Math.sign(nn.z) * half;
        if (Math.abs(nn.x) < 1e-6) nn.x = 0; if (Math.abs(nn.y) < 1e-6) nn.y = 0; if (Math.abs(nn.z) < 1e-6) nn.z = 0;
        nn.normalize();
        P.setXYZ(i, box.x * Math.sign(p.x) + nn.x * r, box.y * Math.sign(p.y) + nn.y * r, box.z * Math.sign(p.z) + nn.z * r);
        N.setXYZ(i, nn.x, nn.y, nn.z);
      }
      return metreUV(g);
    });
  }
  // UVs in metres by the dominant axis of each vertex normal (a box projection): textures keep one density everywhere
  function metreUV(g, sc) {
    sc = sc || 1;
    var P = g.attributes.position, N = g.attributes.normal, uv = new Float32Array(P.count * 2);
    for (var i = 0; i < P.count; i++) {
      var nx = Math.abs(N.getX(i)), ny = Math.abs(N.getY(i)), nz = Math.abs(N.getZ(i)), u, v;
      if (nx >= ny && nx >= nz) { u = P.getZ(i) * Math.sign(N.getX(i)); v = P.getY(i); }
      else if (ny >= nz) { u = P.getX(i); v = P.getZ(i) * Math.sign(N.getY(i)); }
      else { u = -P.getX(i) * Math.sign(N.getZ(i)); v = P.getY(i); }
      uv[i * 2] = u * sc; uv[i * 2 + 1] = v * sc;
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
  }
  function cyl(rt, rb, h, seg, open) { return cached('cy' + [rt, rb, h, seg, open ? 1 : 0].join(','), function () { return metreUV(new THREE.CylinderGeometry(rt, rb, h, seg || 16, 1, !!open)); }); }
  function sph(r, ws, hs) { return cached('sp' + [r, ws, hs].join(','), function () { return new THREE.SphereGeometry(r, ws || 14, hs || 10); }); }
  function torus(R, r, rs, ts, arc) { return cached('to' + [R, r, rs, ts, arc].join(','), function () { return new THREE.TorusGeometry(R, r, rs || 8, ts || 28, arc || Math.PI * 2); }); }
  function plane(w, h, sx, sy) { return cached('pl' + [w, h, sx, sy].join(','), function () { return new THREE.PlaneGeometry(w, h, sx || 1, sy || 1); }); }
  // a lathe from a profile [[r, y], ...]
  function lathe(key, pts, seg) { return cached('la' + key, function () { return new THREE.LatheGeometry(pts.map(function (p) { return new THREE.Vector2(p[0], p[1]); }), seg || 24); }); }
  // an extruded outline [[x, y], ...] with a bevel, depth along z centred
  function extrude(key, pts, depth, bevel) {
    return cached('ex' + key, function () {
      var s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (var i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]);
      var b = bevel === undefined ? 0.01 : bevel;
      var g = new THREE.ExtrudeGeometry(s, { depth: depth - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 8 });
      g.translate(0, 0, -(depth - 2 * b) / 2); g.computeVertexNormals(); return metreUV(g);
    });
  }
  // a tube through points ([x,y,z] arrays), as a Catmull-Rom curve
  function tube(pts, r, rs, ts, closed) {
    var c = new THREE.CatmullRomCurve3(pts.map(function (p) { return new V3(p[0], p[1], p[2]); }), !!closed, 'centripetal');
    return keep(new THREE.TubeGeometry(c, ts || Math.max(8, pts.length * 6), r, rs || 6, !!closed));
  }
  // a straight bar between two points (an open cylinder), returned as geometry already placed
  var UP = new V3(0, 1, 0);
  function barGeo(a, b, r, seg) {
    var A = new V3(a[0], a[1], a[2]), B = new V3(b[0], b[1], b[2]), d = B.clone().sub(A), len = d.length();
    var g = new THREE.CylinderGeometry(r, r, len, seg || 6, 1, true);
    g.applyMatrix4(new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), new Q().setFromUnitVectors(UP, d.normalize()), new V3(1, 1, 1)));
    return metreUV(g);
  }
  // a hanging cable: a catenary-ish sag between a and b (len > distance gives slack)
  function sagPts(a, b, sag, n) {
    var pts = []; n = n || 8;
    for (var i = 0; i <= n; i++) { var u = i / n; pts.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - sag * 4 * u * (1 - u), a[2] + (b[2] - a[2]) * u]); }
    return pts;
  }

  /* ---------------------------------------------------------------- placing meshes; merging the static ones */
  var stats = { triangles: 0, meshes: 0 };
  function mesh(parent, geo, m, x, y, z, rx, ry, rz, sx, sy, sz) {
    var o = new THREE.Mesh(geo, typeof m === 'string' ? mat(m) : m);
    o.position.set(x || 0, y || 0, z || 0); o.rotation.set(rx || 0, ry || 0, rz || 0);
    if (sx !== undefined) o.scale.set(sx, sy === undefined ? sx : sy, sz === undefined ? sx : sz);
    o.castShadow = SHADOWS; o.receiveShadow = SHADOWS; parent.add(o); return o;
  }
  function grp(parent, name, x, y, z, ry) { var g = new THREE.Group(); g.name = name || ''; g.position.set(x || 0, y || 0, z || 0); g.rotation.y = ry || 0; if (parent) parent.add(g); return g; }
  /* merge every static mesh under g (not lamps, not anything marked userData.live or inside a live group) into one mesh
     per material, in g's own frame.  Called once per piece after it is built. */
  function bake(g) {
    g.updateMatrixWorld(true);
    var inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), buckets = {}, dead = [];
    (function walk(o) {
      for (var i = 0; i < o.children.length; i++) {
        var c = o.children[i];
        if (c.userData.live) continue;
        if (c.isMesh && !c.isInstancedMesh && !c.isSkinnedMesh && c.material && !Array.isArray(c.material) && !c.userData.lamp) {
          var key = c.material.uuid + (c.castShadow ? 's' : 'n');
          (buckets[key] || (buckets[key] = { m: c.material, cast: c.castShadow, list: [] })).list.push(c); dead.push(c);
        }
        if (c.children.length) walk(c);
      }
    })(g);
    for (var key in buckets) {
      var b = buckets[key], P = [], N = [], U = [], total = 0, i;
      if (b.list.length === 1 && b.list[0].parent === g) { dead.splice(dead.indexOf(b.list[0]), 1); continue; }
      for (i = 0; i < b.list.length; i++) {
        var c = b.list[i], geo = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone();
        if (!geo.attributes.normal) geo.computeVertexNormals();
        geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, c.matrixWorld));
        P.push(geo.attributes.position.array); N.push(geo.attributes.normal.array);
        U.push(geo.attributes.uv ? geo.attributes.uv.array : new Float32Array(geo.attributes.position.count * 2));
        total += geo.attributes.position.count; geo.dispose();
      }
      var pa = new Float32Array(total * 3), na = new Float32Array(total * 3), ua = new Float32Array(total * 2), o3 = 0, o2 = 0;
      for (i = 0; i < P.length; i++) { pa.set(P[i], o3); na.set(N[i], o3); ua.set(U[i], o2); o3 += P[i].length; o2 += U[i].length; }
      var G = keep(new THREE.BufferGeometry());
      G.setAttribute('position', new THREE.BufferAttribute(pa, 3)); G.setAttribute('normal', new THREE.BufferAttribute(na, 3)); G.setAttribute('uv', new THREE.BufferAttribute(ua, 2));
      G.computeBoundingSphere();
      var M = new THREE.Mesh(G, b.m); M.name = g.name + ' / ' + b.m.name; M.castShadow = b.cast && SHADOWS; M.receiveShadow = SHADOWS;
      if (b.m.transparent) M.renderOrder = 2;
      g.add(M);
    }
    for (var j = 0; j < dead.length; j++) dead[j].parent.remove(dead[j]);
    return g;
  }

  /* ---------------------------------------------------------------- words, decals, soft shadows, glows */
  var FONT_STENCIL = '"Stencil", "Stencil Std", "Impact", "Arial Black", sans-serif';
  var FONT_BOLD = '"Arial Black", "Impact", "Arial", sans-serif', FONT_NARROW = '"Arial Narrow", "Arial", sans-serif';
  // draw words to fit a box on a context
  function fitText(g, text, x, y, w, h, font, weight, align) {
    var size = h; g.font = (weight || 'bold') + ' ' + size + 'px ' + font;
    var tw = g.measureText(text).width; if (tw > w) { size *= w / tw; g.font = (weight || 'bold') + ' ' + size + 'px ' + font; }
    g.textAlign = align || 'center'; g.textBaseline = 'middle'; g.fillText(text, x, y); return size;
  }
  // a decal: a plane with a canvas texture, transparent, offset off its surface.  paint(g, W, H) draws on a W x H canvas
  var decalN = 0;
  function decalMat(w, h, paint, o) {
    o = o || {};
    var k = Math.min(o.res || 256, 2048 / Math.max(w, h)), W = Math.min(2048, Math.max(32, Math.round(w * k))), H = Math.min(2048, Math.max(32, Math.round(h * k)));
    var c = cnv(W, H), g = c.getContext('2d'); paint(g, W, H);
    var t = ctex(c, true, false);
    var p = { map: t, transparent: !o.opaque, alphaTest: o.opaque ? 0 : (o.alphaTest || 0.02), roughness: o.rough === undefined ? 0.85 : o.rough, metalness: 0,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, depthWrite: !!o.opaque, side: o.side || THREE.FrontSide };
    if (o.emissive) { p.emissive = new THREE.Color(0xffffff); p.emissiveMap = t; p.emissiveIntensity = o.emissive; }
    var m = o.basic ? basic('decal ' + (decalN++), { map: t, transparent: !o.opaque, side: p.side, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, depthWrite: !!o.opaque, toneMapped: o.toneMapped !== false }) : std('decal ' + (decalN++), p);
    m.userData.canvas = c; m.userData.paint = paint;
    return m;
  }
  /* the decal atlas: every static printed face shares a few 2048 px pages (one material per page and kind), so a piece's
     decals merge into one mesh.  Each decal is painted at up to 384 px a side and packed on shelves. */
  var ATLAS = [], ATLAS_SIZE = 2048, ATLAS_PAD = 4;
  function atlasPage(size) {
    var c = cnv(size || ATLAS_SIZE, size || ATLAS_SIZE), t = ctex(c, true, false); t.anisotropy = 8;
    var pg = { c: c, g: c.getContext('2d'), t: t, x: 0, y: 0, row: 0, mats: {}, n: ATLAS.length }; ATLAS.push(pg); return pg;
  }
  function atlasAlloc(W, H) {
    var pg = ATLAS[ATLAS.length - 1] || atlasPage();
    if (pg.x + W + ATLAS_PAD > pg.c.width) { pg.x = 0; pg.y += pg.row + ATLAS_PAD; pg.row = 0; }
    if (pg.y + H + ATLAS_PAD > pg.c.height) { pg = atlasPage(1024); }
    var r = { pg: pg, x: pg.x, y: pg.y, w: W, h: H }; pg.x += W + ATLAS_PAD; pg.row = Math.max(pg.row, H); return r;
  }
  function atlasMat(pg, o) {
    var key = (o.opaque ? 'o' : 't') + (o.emissive ? 'e' + o.emissive : '') + (o.side === THREE.DoubleSide ? 'd' : '') + (o.rough || '');
    if (pg.mats[key]) return pg.mats[key];
    var p = { map: pg.t, transparent: !o.opaque, alphaTest: o.opaque ? 0 : 0.02, roughness: o.rough === undefined ? 0.85 : o.rough, metalness: 0,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, depthWrite: !!o.opaque, side: o.side || THREE.FrontSide };
    if (o.emissive) { p.emissive = new THREE.Color(0xffffff); p.emissiveMap = pg.t; p.emissiveIntensity = o.emissive; }
    return (pg.mats[key] = std('atlas ' + pg.n + ' ' + key, p));
  }
  function decal(parent, w, h, paint, x, y, z, rx, ry, rz, o) {
    o = o || {};
    if (o.basic || o.noAtlas) { var m0 = decalMat(w, h, paint, o), d0 = mesh(parent, plane(w, h), m0, x, y, z, rx, ry, rz); d0.castShadow = false; d0.renderOrder = 1; return d0; }
    var cap = o.hero ? 320 : 192, k = Math.min(o.res || 256, cap / Math.max(w, h)), W = Math.max(16, Math.round(w * k)), H = Math.max(16, Math.round(h * k));
    var tmp = cnv(W, H); paint(tmp.getContext('2d'), W, H);
    var r = atlasAlloc(W, H); r.pg.g.drawImage(tmp, r.x, r.y);
    if (o.opaque) {                                                         // bleed the edges into the padding (no seams in the mips)
      r.pg.g.drawImage(tmp, 0, 0, 1, H, r.x - 2, r.y, 2, H); r.pg.g.drawImage(tmp, W - 1, 0, 1, H, r.x + W, r.y, 2, H);
      r.pg.g.drawImage(tmp, 0, 0, W, 1, r.x, r.y - 2, W, 2); r.pg.g.drawImage(tmp, 0, H - 1, W, 1, r.x, r.y + H, W, 2);
    }
    r.pg.t.needsUpdate = true;
    var geo = new THREE.PlaneGeometry(w, h), uv = geo.attributes.uv, S_ = ATLAS_SIZE;
    S_ = r.pg.c.width; for (var i = 0; i < uv.count; i++) uv.setXY(i, (r.x + uv.getX(i) * W) / S_, 1 - (r.y + (1 - uv.getY(i)) * H) / S_);
    keep(geo);
    var d = mesh(parent, geo, atlasMat(r.pg, o), x, y, z, rx, ry, rz); d.castShadow = false; d.renderOrder = 1; return d;
  }
  // glows for many lamps at once: one Points (one draw call); size in metres (about a sprite of that size)
  function glowPoints(parent, pts, size, colour, o) {
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([].concat.apply([], pts), 3)); keep(g);
    var m = keep(new THREE.PointsMaterial({ map: glowTex(), color: new THREE.Color(colour), size: size * 0.55, sizeAttenuation: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    var p = new THREE.Points(g, m); p.userData.lamp = true; p.renderOrder = 5; parent.add(p); return p;
  }
  // the position of a child in an ancestor's frame (after a matrix update)
  function posIn(obj, anc) { anc.updateMatrixWorld(true); var v = new V3(); obj.getWorldPosition(v); return anc.worldToLocal(v).toArray(); }
  // words on a coloured ground, as a decal
  function words(text, fg, bg, font, o) {
    o = o || {};
    return function (g, W, H) {
      if (bg) { g.fillStyle = bg; g.fillRect(0, 0, W, H); }
      if (o.under) o.under(g, W, H);
      g.fillStyle = fg; var lines = String(text).split('\n'), lh = H * (o.fill || 0.78) / lines.length;
      for (var i = 0; i < lines.length; i++) fitText(g, lines[i], W / 2, H * (1 - (o.fill || 0.78)) / 2 + lh * (i + 0.5), W * (o.wfill || 0.9), lh * 0.92, font || FONT_BOLD, o.weight);
      if (o.over) o.over(g, W, H);
      if (o.wear !== false) wear(g, W, H, o.wearA);
    };
  }
  // wear on a painted/printed surface: knock out flecks (destination-out) and add dirt
  function wear(g, W, H, a) {
    a = a === undefined ? 1 : a; if (a <= 0) return;
    g.save(); g.globalCompositeOperation = 'destination-out';
    for (var i = 0; i < 60 * a; i++) { g.fillStyle = 'rgba(0,0,0,' + rr(0.1, 0.6) + ')'; var s = rr(1, Math.max(2, W / 120)); g.fillRect(rr(0, W), rr(0, H), s, s * rr(0.3, 1.2)); }
    g.restore(); g.save(); g.globalCompositeOperation = 'source-atop';
    var gr = g.createLinearGradient(0, H, 0, H * 0.5); gr.addColorStop(0, 'rgba(40,30,20,' + 0.22 * a + ')'); gr.addColorStop(1, 'rgba(40,30,20,0)');
    g.fillStyle = gr; g.fillRect(0, 0, W, H); grime(g, W, H, { n: 200 * a, blots: 6 * a, blotA: 0.08, rgb: '30,24,18' }); g.restore();
  }
  // the soft contact shadow under a thing (a blob plane on its floor)
  var BLOB = null;
  function blobMat() {
    if (BLOB) return BLOB;
    var c = cnv(128, 128), g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 4, 64, 64, 64);
    gr.addColorStop(0, 'rgba(0,0,0,0.85)'); gr.addColorStop(0.45, 'rgba(0,0,0,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    BLOB = basic('contact shadow', { map: ctex(c, false), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, opacity: 0.75 });
    return BLOB;
  }
  var BLOBS = {};
  function blob(parent, w, d, x, y, z, ry, op) {
    var key = Math.round((op === undefined ? 0.75 : op) * 10) / 10, m = BLOBS[key];
    if (!m) { m = blobMat(); if (key !== 0.8) { m = keep(m.clone()); m.opacity = key; } BLOBS[key] = m; }
    var b = new THREE.Mesh(plane(1, 1), m); b.rotation.set(-Math.PI / 2, 0, ry || 0); b.position.set(x || 0, (y || 0) + 0.004, z || 0); b.scale.set(w * 1.35, d * 1.35, 1);
    b.renderOrder = 1; b.castShadow = false; b.receiveShadow = false; parent.add(b); return b;            // userData.lamp: kept out of bake (it is cheap)
  }
  var GLOW = null;
  function glowTex() {
    if (GLOW) return GLOW;
    var c = cnv(128, 128), g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.12, 'rgba(255,255,255,0.75)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.18)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128); GLOW = ctex(c, true); return GLOW;
  }
  var BEAMT = null;
  function beamTex() {                                              // along v: bright at the lens (v 1), gone at the far end
    if (BEAMT) return BEAMT;
    var c = cnv(64, 256), g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
    var hg = g.createLinearGradient(0, 0, 64, 0); hg.addColorStop(0, 'rgba(0,0,0,1)'); hg.addColorStop(0.5, 'rgba(0,0,0,0)'); hg.addColorStop(1, 'rgba(0,0,0,1)');
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = hg; g.globalAlpha = 0.6; g.fillRect(0, 0, 64, 256);
    BEAMT = ctex(c, true); return BEAMT;
  }

  /* ---------------------------------------------------------------- lamps: what the lighting engine drives
     A lamp is an emissive lens (its own MeshBasicMaterial), a glow sprite, optionally a soft beam cone and (only with
     opts.realLights) a real light.  e.set(colour, intensity 0..1+) drives all of it.  Instanced lamps (bulb strings,
     the truss's 30 lenses) are one entry. */
  var lights = [], lightById = {};
  var REAL_LIGHTS = opts.realLights || 0, realCount = 0;
  function lamp(id, parent, o) {
    o = o || {};
    var col = new THREE.Color(o.color || 0xfff2d6);
    var lens = o.mesh || null;
    if (!lens) {
      var lg = o.geo || (o.shape === 'disc' ? cached('lampDisc', function () { return new THREE.CircleGeometry(1, 20); }) : sph(1, 12, 8));
      lens = new THREE.Mesh(lg, new THREE.MeshBasicMaterial({ color: col.clone(), side: o.shape === 'disc' ? THREE.DoubleSide : THREE.FrontSide }));
      keep(lens.material); lens.scale.setScalar(o.r || 0.05); if (o.scale) lens.scale.set(o.scale[0], o.scale[1], o.scale[2]);
      lens.position.set(o.x || 0, o.y || 0, o.z || 0); if (o.rx) lens.rotation.x = o.rx; if (o.ry) lens.rotation.y = o.ry;
      parent.add(lens);
    }
    lens.userData.lamp = true; lens.castShadow = false;
    var e = { id: id, kind: o.kind || 'practical', channel: o.channel || null, mesh: lens, colour: col, level: o.level === undefined ? 1 : o.level,
      glow: null, beam: null, light: null, glowSize: o.glow || 0, extra: o.extra || null,
      position: function () { var p = new V3(); lens.getWorldPosition(p); return api.group.worldToLocal(p); },
      set: function (colour, intensity) {
        if (colour !== undefined && colour !== null) e.colour.set(colour);
        if (intensity !== undefined && intensity !== null) e.level = intensity;
        var k = Math.max(0, e.level), on = k > 0.01;
        var lm = lens.material;
        if (lm && lm.color) { if (on) lm.color.copy(e.colour).multiplyScalar(0.12 + 2.2 * Math.min(1.5, k)); else lm.color.copy(e.colour).multiplyScalar(0.05).addScalar(0.025); }
        if (lm && lm.emissive) { lm.emissive.copy(e.colour); lm.emissiveIntensity = on ? 0.2 + 3 * k : 0; }
        if (e.glow) { e.glow.visible = on; e.glow.material.color.copy(e.colour); e.glow.material.opacity = Math.min(1, 0.85 * k); }
        if (e.beam) { e.beam.visible = on && api.beams; e.beam.material.color.copy(e.colour); e.beam.material.opacity = Math.min(0.5, (o.beamA || 0.13) * k); }
        if (e.light) { e.light.color.copy(e.colour); e.light.intensity = (o.lightI || 20) * k; e.light.visible = on; }
        if (e.extra) e.extra(e.colour, k, on);
        return e;
      } };
    if (o.glow) {
      var gm = keep(new THREE.SpriteMaterial({ map: glowTex(), color: col.clone(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
      var sp = new THREE.Sprite(gm); sp.scale.setScalar(o.glow); sp.userData.lamp = true;
      sp.position.copy(o.glowAt ? new V3(o.glowAt[0], o.glowAt[1], o.glowAt[2]) : lens.position); sp.renderOrder = 5; (o.glowParent || lens.parent).add(sp); e.glow = sp;
    }
    if (o.beam) {                                                    // beam: { len, r, dir: [x,y,z] in the parent's frame }
      var bg = cached('beam' + o.beam.r + ',' + o.beam.r0, function () {
        var g = new THREE.CylinderGeometry(o.beam.r0 || 0.06, o.beam.r, 1, 24, 1, true); g.translate(0, -0.5, 0); return g; });
      var bm = keep(new THREE.MeshBasicMaterial({ map: beamTex(), color: col.clone(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, opacity: 0.12 }));
      var bmesh = new THREE.Mesh(bg, bm); bmesh.userData.lamp = true; bmesh.scale.set(1, o.beam.len, 1); bmesh.renderOrder = 6;
      bmesh.position.copy(lens.position);
      var dir = new V3(o.beam.dir[0], o.beam.dir[1], o.beam.dir[2]).normalize();
      bmesh.quaternion.setFromUnitVectors(new V3(0, -1, 0), dir);
      lens.parent.add(bmesh); e.beam = bmesh;
    }
    if (o.real && realCount < REAL_LIGHTS) {
      realCount++;
      var L = o.real === 'spot' ? new THREE.SpotLight(col, 0, o.range || 14, o.angle || 0.6, 0.6, 2) : new THREE.PointLight(col, 0, o.range || 8, 2);
      L.position.copy(lens.position); lens.parent.add(L); e.light = L;
      if (o.real === 'spot') { var tg = new THREE.Object3D(); tg.position.copy(lens.position).add(new V3(o.beam ? o.beam.dir[0] : 0, o.beam ? o.beam.dir[1] : -1, o.beam ? o.beam.dir[2] : 0)); lens.parent.add(tg); L.target = tg; }
      L.userData.lamp = true; o.lightI = o.lightI || (o.real === 'spot' ? 120 : 6);
    }
    lights.push(e); lightById[id] = e; e.set();
    return e;
  }
  // a string of bulbs along points: one InstancedMesh; drawn 0..1 reveals it (paid out)
  function bulbString(id, parent, pts, n, o) {
    o = o || {};
    var curve = new THREE.CatmullRomCurve3(pts.map(function (p) { return new V3(p[0], p[1], p[2]); }));
    var wire = mesh(parent, keep(new THREE.TubeGeometry(curve, Math.max(24, n), 0.004, 4, false)), 'cable');
    var bm = new THREE.MeshBasicMaterial({ color: new THREE.Color(o.color || 0xffe9b0), toneMapped: false }); keep(bm);
    var im = new THREE.InstancedMesh(sph(0.018, 6, 5), bm, n); im.userData.lamp = true; im.castShadow = false;
    var d = new THREE.Object3D(), cols = o.colors;
    for (var i = 0; i < n; i++) {
      d.position.copy(curve.getPointAt((i + 0.5) / n)); d.position.y -= 0.02; d.updateMatrix(); im.setMatrixAt(i, d.matrix);
      if (cols) im.setColorAt(i, new THREE.Color(cols[i % cols.length]));
    }
    parent.add(im);
    // the glow: one Points over every bulb (one draw call)
    var gp = []; for (i = 0; i < n; i++) { var q = curve.getPointAt((i + 0.5) / n); gp.push([q.x, q.y - 0.02, q.z]); }
    var glow = glowPoints(parent, gp, o.glow || 0.22, o.color || 0xffe9b0), gm = glow.material;
    var drawn = 1; wire.userData.live = true;
    var wireN = wire.geometry.index ? wire.geometry.index.count : wire.geometry.attributes.position.count;
    var e = lamp(id, parent, { mesh: im, channel: o.channel, kind: 'string', color: o.color || 0xffe9b0,
      extra: function (c, k, on) { gm.color.copy(c); gm.opacity = Math.min(1, 0.7 * k); glow.visible = on && drawn > 0.01; glow.geometry.setDrawRange(0, Math.round(n * drawn)); } });
    e.setDrawn = function (u) { drawn = Math.max(0, Math.min(1, u)); im.count = Math.round(n * drawn); wire.visible = drawn > 0.01; wire.geometry.setDrawRange(0, Math.floor(wireN * drawn / 6) * 6); e.set(); };
    e.wire = wire; e.count = n;
    return e;
  }

  /* ---------------------------------------------------------------- GLB / glTF models (upgrades; never required) */
  var MODELS = {}, modelsUsed = {};
  var loadModel = null;
  if (opts.gltfLoader) loadModel = function (url, ok, bad) { opts.gltfLoader.load(url, ok, undefined, bad); };
  else if (typeof opts.loadGLTF === 'function') loadModel = opts.loadGLTF;
  var SHRINK = opts.modelTextureSize || 256;
  function shrinkTex(t) {                                           // cut a model's 1k maps to 512 (GPU memory budget)
    if (!t || !t.image || t.userData.shrunk) return;
    var im = t.image, w = im.width, h = im.height; if (!w || Math.max(w, h) <= SHRINK) { t.userData.bytes = (w * h * 4 * 1.33) || 0; return; }
    var k = SHRINK / Math.max(w, h), c = cnv(Math.round(w * k), Math.round(h * k)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    t.image = c; t.needsUpdate = true; t.userData.shrunk = true; t.userData.bytes = c.width * c.height * 4 * 1.33;
  }
  function model(id) {                                              // a promise of the model's scene (cached), or null
    if (!loadModel) return null;
    if (MODELS[id]) return MODELS[id];
    var url = BASE + 'models/' + id + '/' + id + '.gltf';
    var p = new Promise(function (res) {
      loadModel(url, function (gl) {
        var sc = gl.scene || gl;
        sc.traverse(function (o) {
          if (o.isMesh) {
            o.castShadow = SHADOWS; o.receiveShadow = SHADOWS;
            var ms = Array.isArray(o.material) ? o.material : [o.material];
            ms.forEach(function (m) { ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap'].forEach(function (k) { if (m[k]) shrinkTex(m[k]); });
              if (envMap && m.isMeshStandardMaterial) { m.envMap = envMap; m.envMapIntensity = 0.5; } keep(m); });
            keep(o.geometry);
          }
        });
        res(sc);
      }, function () { warn('model missing: ' + id); res(null); });
    });
    pending.push(p); MODELS[id] = p; return p;
  }
  /* put a copy of a model in place of a hand-built stand-in: fit(scene) returns the object to add (or null to keep the
     stand-in); the stand-in (a group) is hidden when the model lands. */
  function upgrade(id, standIn, parent, fit) {
    var p = model(id); if (!p) return;
    p.then(function (sc) {
      if (!sc) return;
      var o = fit(sc); if (!o) return;
      o.traverse(function (c) { if (c.isMesh) { c.castShadow = SHADOWS; c.receiveShadow = SHADOWS; } });
      parent.add(o); if (standIn) standIn.visible = false; modelsUsed[id] = (modelsUsed[id] || 0) + 1;
    });
  }
  // a clone of a model's node (by name) or the whole scene, recentred on its floor footprint, scaled to fit a height
  function modelPart(sc, name) {
    var src = name ? sc.getObjectByName(name) : sc; if (!src) return null;
    var c = src.clone(true); c.position.set(0, 0, 0); c.updateMatrixWorld(true);
    var bb = new THREE.Box3().setFromObject(c), w = new THREE.Group(); w.add(c);
    c.position.set(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);
    w.userData.size = bb.getSize(new V3()); return w;
  }
  // concatenate non-indexed geometries (position, normal, uv) into one
  function mergeGeos(list) {
    var n = 0; list.forEach(function (g) { n += g.attributes.position.count; });
    var P_ = new Float32Array(n * 3), N_ = new Float32Array(n * 3), U_ = new Float32Array(n * 2), o = 0;
    list.forEach(function (g) { P_.set(g.attributes.position.array, o * 3); if (g.attributes.normal) N_.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) U_.set(g.attributes.uv.array, o * 2); o += g.attributes.position.count; g.dispose(); });
    var G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P_, 3)); G.setAttribute('normal', new THREE.BufferAttribute(N_, 3)); G.setAttribute('uv', new THREE.BufferAttribute(U_, 2));
    G.computeBoundingSphere(); return keep(G);
  }

  /* ================================================================ THE API OBJECT (early: lamps read api.beams) */
  var api = { group: new THREE.Group(), beams: opts.beams !== false, lights: lights, movers: [], pieces: {}, state: 'preshow',
    _ip: 0, _fall: 0, _falling: false };
  api.group.name = 'understudy: scenery';
  var ROOT = api.group;
  var STAGE = grp(ROOT, 'understudy: stage');
  var J = grp(STAGE, 'understudy: set frame', 0, 0, 5.71, Math.PI);           // the set file's frame
  var HOUSE = grp(ROOT, 'understudy: house');

  /* ================================================================ SURFACES */
  // file-set tile sizes in metres (a texture covers this much); shared by every material using the set
  var TILE = { plywood: 1.22, osb: 1.2, planksBlack: 2.0, woodWorn: 2.0, corrugated: 1.6, shutter: 1.5, bluePlate: 1.0, greenPlate: 1.0, rubberTiles: 1.0,
    concrete: 3.0, hangar: 3.0, hessian: 0.8, carpet: 1.5, velour: 1.2, brick: 2.0, block: 1.6, diamond: 0.6, brushed: 1.0, rubber: 0.5, perforated: 0.4, snow: 1.6 };
  function tileSet(name) { var t = TILE[name] || 1, m = setMaps(name); for (var k in m) m[k].repeat.set(1 / t, 1 / t); return name; }
  for (var sname in SETS) if (USED_SETS[sname]) tileSet(sname);

  // a greyscale wear map: multiplies any colour into scuffed, dirty paint (tiles every 1.5 m)
  var WEAR = proc('wear', [512, 512], function (g, w, h) {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    grime(g, w, h, { n: 2500, a: 0.10, blots: 40, blotA: 0.10, blotR: 0.15, scratches: 70, scratchRgb: '90,90,90', scratchA: 0.25 });
    var gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, 'rgba(60,50,40,0.10)'); gr.addColorStop(0.3, 'rgba(60,50,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  }, function (g, w, h) { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); grime(g, w, h, { n: 1500, a: 0.25, rgb: '0,0,0', blots: 8, scratches: 90, scratchRgb: '40,40,40', scratchA: 0.5 }); });
  WEAR.map.repeat.set(1 / 1.5, 1 / 1.5); WEAR.normalMap.repeat.set(1 / 1.5, 1 / 1.5);
  function paint(name, color, rough, metal, o) {
    o = o || {};
    return std(name, Object.assign({ color: color, roughness: rough === undefined ? 0.55 : rough, metalness: metal || 0, map: WEAR.map, normalMap: WEAR.normalMap, normalScale: new THREE.Vector2(0.25, 0.25) }, o));
  }
  // black flight-case laminate (fine pebble), and tolex (amp covering)
  var PEBBLE = proc('pebble', [256, 256], function (g, w, h) {
    g.fillStyle = '#1b1c1e'; g.fillRect(0, 0, w, h); grime(g, w, h, { n: 3000, a: 0.12, rgb: '255,255,255', s: 2, blots: 12, blotA: 0.06, scratches: 40, scratchA: 0.18 });
  }, function (g, w, h) { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); for (var i = 0; i < 9000; i++) { g.fillStyle = 'rgba(' + (rnd() < 0.5 ? '0,0,0' : '255,255,255') + ',0.35)'; g.fillRect(rr(0, w), rr(0, h), 2, 2); } });
  PEBBLE.map.repeat.set(2, 2); PEBBLE.normalMap.repeat.set(4, 4);
  var TOLEX = proc('tolex', [256, 256], function (g, w, h) {
    g.fillStyle = '#141416'; g.fillRect(0, 0, w, h); grime(g, w, h, { n: 2000, a: 0.08, rgb: '255,255,255', s: 1.5, blots: 10, blotA: 0.05, scratches: 25, scratchA: 0.15 });
  }, function (g, w, h) { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); for (var i = 0; i < 2500; i++) { g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.arc(rr(0, w), rr(0, h), rr(1, 3), 0, 7); g.fill(); } });
  TOLEX.map.repeat.set(3, 3); TOLEX.normalMap.repeat.set(5, 5);

  std('galv', { color: 0xb4b9be, roughness: 0.42, metalness: 0.75 }, 'brushed');
  std('alu', { color: 0xdfe3e7, roughness: 0.28, metalness: 0.9 }, 'brushed');
  std('chrome', { color: 0xe8ebef, roughness: 0.12, metalness: 1.0 });
  std('steelDark', { color: 0x2a2c30, roughness: 0.45, metalness: 0.6, map: WEAR.map });
  std('blackSteel', { color: 0x141518, roughness: 0.5, metalness: 0.45, map: WEAR.map });
  std('cable', { color: 0x0e0e10, roughness: 0.5, metalness: 0 }, 'rubber');
  std('rubberBlack', { color: 0x151515, roughness: 0.85, metalness: 0 }, 'rubber');
  std('ply', { color: 0xffffff, roughness: 0.85 }, 'plywood');
  std('planksBlack', { color: 0x4a4a4a, roughness: 0.8 }, 'planksBlack');
  std('woodWorn', { color: 0xffffff }, 'woodWorn');
  std('shutter', { color: 0xe8e8e8 }, 'shutter');
  std('block', { color: 0xc9c4b8, roughness: 0.9 }, 'block');
  std('hessian', { color: 0xffffff, side: THREE.DoubleSide }, 'hessian');
  std('carpetRed', { color: 0xb0303a, roughness: 1 }, 'carpet');
  std('carpetBlack', { color: 0x2a2a2e, roughness: 1 }, 'carpet');
  std('velourBlack', { color: 0x1a1a1e, roughness: 1, side: THREE.DoubleSide }, 'velour');
  std('rubberMat', { color: 0xffffff }, 'rubberTiles');
  std('perfGrille', { color: 0x3a3c40, roughness: 0.5, metalness: 0.6 }, 'perforated');
  std('caseABS', { color: 0xffffff, roughness: 0.55, metalness: 0.05, map: PEBBLE.map, normalMap: PEBBLE.normalMap, normalScale: new THREE.Vector2(0.35, 0.35) });
  std('tolex', { color: 0xffffff, roughness: 0.7, metalness: 0, map: TOLEX.map, normalMap: TOLEX.normalMap, normalScale: new THREE.Vector2(0.6, 0.6) });
  std('glass', { color: 0xcfe4ee, roughness: 0.04, metalness: 0.0, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.4 });
  std('lensGlass', { color: 0xfff7e0, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.6 });
  paint('paintYellow', 0xe2b21c, 0.5); paint('paintRed', 0xc22a22, 0.45); paint('paintBlue', 0x2a5db0, 0.45); paint('paintOrange', 0xe2731c, 0.5);
  paint('paintWhite', 0xeeeee8, 0.5); paint('paintGrey', 0x8b8f94, 0.55, 0.2); paint('paintBlack', 0x1a1b1e, 0.6, 0.1); paint('paintGreen', 0x2f7a4a, 0.5);
  paint('zamBlue', 0x2368b8, 0.32, 0.1); paint('zamWhite', 0xf0f0ec, 0.35); paint('plowOrange', 0xe8731a, 0.4, 0.1);
  paint('woodBrown', 0x7a5634, 0.6); paint('woodDark', 0x4a2f1c, 0.5); paint('vinyl', 0x1c1c20, 0.45); paint('plasticBlue', 0x1f5fb8, 0.35); paint('plasticWhite', 0xe8e8e4, 0.4);
  paint('creamBoard', 0xe9e6dc, 0.6); paint('lockerGreen', 0x3f6b5a, 0.5, 0.3); paint('brass', 0xc9a24a, 0.3, 0.9); paint('drumRed', 0x8a1d26, 0.22, 0.1, { envMapIntensity: 1.0 });
  paint('coneOrange', 0xff6a10, 0.5); paint('tapeBlack', 0x111214, 0.75);
  basic('black', { color: 0x000000 });

  /* ================================================================ REGISTRY OF PIECES */
  function pose(o, p) { if (!p) return; o.position.set(p.p[0], p.p[1], p.p[2]); var r = p.r || [0, 0, 0]; o.rotation.set(r[0] * DEG, r[1] * DEG, r[2] * DEG); }
  function P(x, y, z, rx, ry, rz) { return { p: [x, y, z], r: [rx || 0, ry || 0, rz || 0] }; }
  /* a stage piece in the set frame: a1/a2 poses (null = absent in that act).  The group is built at the origin and
     posed by the timeline. */
  function piece(id, a1, a2, parent, o) {
    var g = grp(parent || J, id); var pc = { id: id, group: g, a1: a1, a2: a2, zone: parent === HOUSE ? 'house' : 'stage', o: o || {} };
    api.pieces[id] = pc; pose(g, a1 || a2); g.visible = !!a1; return pc;
  }
  std('ampBack', { color: 0x5e5244, roughness: 0.85 }, 'plywood');

  /* ================================================================ THE RINK (both acts) — set frame */
  var BOTH = function (x, y, z, rx, ry, rz) { var p = P(x, y, z, rx, ry, rz); return [p, p]; };

  // ---- the ice: one painted canvas for the markings and the wear, the snow set's normal and roughness for the surface
  (function () {
    var pc = piece('ice', P(0, 0, 0), P(0, 0, 0)), g = pc.group;
    var W = 1024, H = 614, c = cnv(W, H), x = c.getContext('2d');
    function X(m) { return (m + 11) / 22 * W; } function Z(m) { return (m + 7.6) / 13.2 * H; } var S = W / 22;
    x.fillStyle = '#e9f1f5'; x.fillRect(0, 0, W, H);
    // the paint under the ice, softened by it: an advertisement, the lines, the circles
    x.save(); x.globalAlpha = 0.55;
    x.fillStyle = '#c8201e'; x.fillRect(0, Z(-5.4) - 0.025 * S, W, 0.05 * S);                 // the goal line
    x.fillStyle = '#2a5db0'; x.fillRect(0, Z(-1.2) - 0.15 * S, W, 0.3 * S);                    // the blue line
    x.strokeStyle = '#c8201e'; x.lineWidth = 0.05 * S;
    [[4.2, 1.0], [-4.2, 1.0]].forEach(function (f) {
      x.beginPath(); x.arc(X(f[0]), Z(f[1]), 2.25 * S, 0, 7); x.stroke();
      x.fillStyle = '#c8201e'; x.beginPath(); x.arc(X(f[0]), Z(f[1]), 0.3 * S, 0, 7); x.fill();
      for (var s = -1; s <= 1; s += 2) for (var t = -1; t <= 1; t += 2) { x.fillRect(X(f[0] + s * 2.25) - (s > 0 ? 0 : 0.6 * S), Z(f[1] + t * 0.45) - 0.025 * S, 0.6 * S, 0.05 * S); }
    });
    x.fillStyle = 'rgba(42,93,176,0.6)'; x.beginPath(); x.arc(X(0), Z(-5.4), 1.8 * S, 0, Math.PI); x.fill();   // the crease
    x.globalAlpha = 0.32; x.fillStyle = '#b3262b'; x.font = 'bold ' + (0.9 * S) + 'px ' + FONT_BOLD; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.save(); x.translate(X(-0.5), Z(2.9)); x.rotate(Math.PI); x.fillText("BEV'S BAIT AND BRIDAL", 0, 0); x.font = 'bold ' + (0.35 * S) + 'px ' + FONT_NARROW; x.fillText('WORMS · VEILS · LEECHES · TIARAS', 0, 0.75 * S); x.restore();
    x.restore();
    // skate scratches, snow drifts along the boards, grey dirt where the stage gear stood
    for (var i = 0; i < 2600; i++) {
      x.strokeStyle = 'rgba(255,255,255,' + rr(0.15, 0.6).toFixed(2) + ')'; x.lineWidth = rr(0.6, 2.2);
      var x0 = rr(0, W), y0 = rr(0, H), a = rr(0, 6.28), l = rr(20, 260);
      x.beginPath(); x.moveTo(x0, y0); x.quadraticCurveTo(x0 + Math.cos(a + 0.25) * l * 0.5, y0 + Math.sin(a + 0.25) * l * 0.5, x0 + Math.cos(a) * l, y0 + Math.sin(a) * l); x.stroke();
    }
    for (i = 0; i < 160; i++) {
      var sx = rr(0, W), sy = Z(-7.45) + rr(0, 0.6 * S), sr = rr(10, 60), gr = x.createRadialGradient(sx, sy, 0, sx, sy, sr);
      gr.addColorStop(0, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(sx - sr, sy - sr, 2 * sr, 2 * sr);
    }
    grime(x, W, H, { n: 4000, a: 0.06, rgb: '60,70,80', blots: 90, blotA: 0.07, blotR: 0.05 });
    var map = ctex(c, true, false); map.anisotropy = 16;
    var sm = setMaps('snow');
    var iceMat = std('ice', { color: 0x6c7f8b, map: map, roughness: 0.05, metalness: 0, normalMap: sm.normalMap, normalScale: new THREE.Vector2(0.12, 0.12), envMapIntensity: 1.3 });
    if (sm.normalMap) { sm.normalMap.repeat.set(22 / 1.6, 13.2 / 1.6); }
    // bare ice shows only upstage, between the boards and the cover's edge (z -7.6 .. -5.3): the rest is under the arena's
    // ice-cover panels, as an arena floors its ice for a concert
    map.repeat.set(1, 2.3 / 13.2); map.offset.set(0, 1 - 2.3 / 13.2);
    var m = mesh(g, plane(22, 2.3), iceMat, 0, 0.006, -6.45, -Math.PI / 2); m.castShadow = false;
    var CW = 1024, CH = 508, cc = cnv(CW, CH), cx = cc.getContext('2d'), hc = cnv(CW, CH), hx = hc.getContext('2d'), PX = CW / 22;
    cx.fillStyle = '#26282c'; cx.fillRect(0, 0, CW, CH); hx.fillStyle = '#909090'; hx.fillRect(0, 0, CW, CH);
    for (var tx = 0; tx < 22; tx++) for (var tz = 0; tz < 11; tz++) {
      var v = Math.round(rr(32, 48)); cx.fillStyle = 'rgb(' + v + ',' + (v + 2) + ',' + (v + 6) + ')'; cx.fillRect(tx * PX + 1, tz * PX + 1, PX - 2, PX - 2);
      for (var r2 = 0; r2 < 5; r2++) { cx.fillStyle = 'rgba(255,255,255,0.03)'; cx.fillRect(tx * PX + 3, tz * PX + 6 + r2 * PX / 5, PX - 6, 2); hx.fillStyle = '#a8a8a8'; hx.fillRect(tx * PX + 3, tz * PX + 6 + r2 * PX / 5, PX - 6, 2); }
      hx.fillStyle = '#303030'; hx.fillRect(tx * PX, tz * PX, PX, 2); hx.fillRect(tx * PX, tz * PX, 2, PX);
      cx.fillStyle = '#101113'; cx.fillRect(tx * PX, tz * PX, PX, 1.5); cx.fillRect(tx * PX, tz * PX, 1.5, PX);
      cx.fillStyle = '#4a4d54'; cx.fillRect(tx * PX - 4, tz * PX - 2, 8, 4);                       // the dog-bone joints
    }
    for (var sc = 0; sc < 260; sc++) { cx.strokeStyle = 'rgba(' + (rnd() < 0.7 ? '150,150,155' : '20,20,22') + ',' + rr(0.05, 0.25).toFixed(2) + ')'; cx.lineWidth = rr(0.6, 3); var sx0 = rr(0, CW), sy0 = rr(0, CH), sa = rr(0, 6.3), sl = rr(10, 160); cx.beginPath(); cx.moveTo(sx0, sy0); cx.quadraticCurveTo(sx0 + Math.cos(sa + 0.3) * sl / 2, sy0 + Math.sin(sa + 0.3) * sl / 2, sx0 + Math.cos(sa) * sl, sy0 + Math.sin(sa) * sl); cx.stroke(); }
    for (var tp = 0; tp < 40; tp++) { cx.save(); cx.translate(rr(0, CW), rr(0, CH)); cx.rotate(rr(0, 3.14)); cx.fillStyle = pick(['rgba(226,178,28,0.8)', 'rgba(240,240,235,0.75)', 'rgba(200,32,30,0.7)', 'rgba(42,93,176,0.7)']); cx.fillRect(-rr(10, 40), -2.5, rr(20, 80), 5); cx.restore(); }
    grime(cx, CW, CH, { n: 2500, a: 0.07, rgb: '0,0,0', blots: 60, blotA: 0.12, blotR: 0.06 });
    cx.save(); cx.globalAlpha = 0.18; cx.fillStyle = '#ddd'; cx.font = 'bold 34px ' + FONT_STENCIL; cx.textAlign = 'center';
    [[0.2, 0.3], [0.75, 0.62], [0.45, 0.85]].forEach(function (p) { cx.fillText('ICE COVER · DO NOT DRAG', p[0] * CW, p[1] * CH); }); cx.restore();
    var coverMat = std('iceCover', { map: ctex(cc, true, false), normalMap: normalFrom(hc, 3), normalScale: new THREE.Vector2(0.6, 0.6), roughness: 0.8, metalness: 0, color: 0xc8c8c8, envMapIntensity: 0.2 });
    coverMat.normalMap.wrapS = coverMat.normalMap.wrapT = THREE.ClampToEdgeWrapping;
    var cv = mesh(g, plane(22, 10.9), coverMat, 0, 0.009, 0.15, -Math.PI / 2); cv.castShadow = false;
    mesh(g, rbox(22.0, 0.012, 0.08, 0.004, 1), 'paintYellow', 0, 0.012, -5.3);                     // its edge, taped yellow
    // its edge: a 1 cm lip of white where the sheet meets the deck
    mesh(g, rbox(22.02, 0.014, 0.04, 0.006, 1), 'paintGrey', 0, 0.007, 5.6);
  })();

  // ---- the boards along the back, round two corners: HDPE face, yellow kick, red cap, glass on stanchions, the ads
  (function () {
    var pc = piece('boards', P(0, 0, 0), P(0, 0, 0)), g = pc.group;
    var BOARD = proc('boards', [512, 256], function (x, w, h) {
      x.fillStyle = '#f2f1ec'; x.fillRect(0, 0, w, h);
      grime(x, w, h, { n: 900, a: 0.07, rgb: '80,80,80', blots: 18, blotA: 0.05 });
      for (var i = 0; i < 70; i++) { x.fillStyle = 'rgba(20,20,22,' + rr(0.15, 0.55).toFixed(2) + ')'; var px = rr(0, w), py = rr(h * 0.25, h * 0.85); x.beginPath(); x.ellipse(px, py, rr(2, 7), rr(2, 5), rr(0, 3), 0, 7); x.fill(); }   // puck marks
      for (i = 0; i < 40; i++) { x.strokeStyle = 'rgba(40,40,40,' + rr(0.05, 0.2).toFixed(2) + ')'; x.lineWidth = rr(1, 4); var y0 = rr(h * 0.3, h); x.beginPath(); x.moveTo(rr(0, w), y0); x.lineTo(rr(0, w), y0 + rr(-10, 10)); x.stroke(); }  // stick and skate scuffs
      var gr = x.createLinearGradient(0, h, 0, h * 0.6); gr.addColorStop(0, 'rgba(70,60,50,0.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
    });
    BOARD.map.repeat.set(1 / 2.44, 1 / 1.07); BOARD.map.offset.set(0, 0);
    std('boardFace', { color: 0xffffff, map: BOARD.map, roughness: 0.45, normalMap: WEAR.normalMap, normalScale: new THREE.Vector2(0.15, 0.15) });
    // the run: straight along z -7.5 from x -11 to 11, then a 3 m radius corner each end turning toward the house
    var runs = [];
    for (var i = 0; i < 9; i++) runs.push({ x: -11 + 2.44 * (i + 0.5) + 0.01, z: -7.5, ry: 0, w: 2.44 });
    [1].forEach(function (s) {
      for (var k = 0; k < 4; k++) {
        var a0 = k / 4 * Math.PI / 2, a1 = (k + 1) / 4 * Math.PI / 2, am = (a0 + a1) / 2, R = 3;
        runs.push({ x: s * (11 + R * Math.sin(am)), z: -7.5 + R - R * Math.cos(am), ry: -s * am, w: 2 * R * Math.sin((a1 - a0) / 2) + 0.02 });
      }
    });
    runs.forEach(function (r, j) {
      var s = grp(g, 'board ' + j, r.x, 0, r.z, r.ry);
      mesh(s, rbox(r.w, 0.86, 0.1, 0.008, 1), 'boardFace', 0, 0.63, 0);                     // the white face
      mesh(s, rbox(r.w, 0.2, 0.11, 0.006, 1), 'paintYellow', 0, 0.1, 0.002);                   // the kick plate
      mesh(s, rbox(r.w + 0.002, 0.06, 0.2, 0.025, 2), 'paintRed', 0, 1.09, -0.01);             // the cap rail
      mesh(s, rbox(0.012, 0.86, 0.105, 0.003, 1), 'paintGrey', -r.w / 2, 0.63, 0);            // the seam
      mesh(s, rbox(0.06, 1.25, 0.1, 0.01, 1), 'alu', -r.w / 2, 1.74, -0.03);                   // a glass stanchion
      var gl = mesh(s, plane(r.w - 0.06, 1.22), 'glass', 0, 1.73, -0.03); gl.castShadow = false;
      mesh(s, rbox(r.w, 0.25, 0.04, 0.01, 1), 'steelDark', 0, 0.12, -0.08);                    // the frame behind
      blob(s, r.w, 0.35, 0, 0, 0.05, 0, 0.5);
    });
    // the ads (the script's and the town's), with wear; ad-1 the largest
    var ADS = [['ad-1', 5.6, 0.8, "BEV'S BAIT AND BRIDAL", '#b3262b', 0.0, 'LIVE BAIT · WEDDING GOWNS · SINCE 1971'],
      ['ad-2', 3.6, 0.55, "LINDQVIST'S HARDWARE", '#1f4a3a', -6.3, 'IF WE DON\'T HAVE IT · YOU DON\'T NEED IT'],
      ['ad-3', 3.8, 0.5, 'HENDRICKSON MOTORS', '#24304a', 6.3, 'HIGH BEAMS A SPECIALTY'],
      ['ad-4', 2.2, 0.4, 'MOOSE ELBOW', '#3a3a40', -9.7, 'POP. 212'], ['ad-5', 2.0, 0.45, 'GO ELBOWS GO', '#2a5db0', 9.7, null]];
    ADS.forEach(function (a) {
      decal(g, a[1], Math.min(0.78, a[2] + 0.12), function (x, w, h) {
        x.fillStyle = '#f7f5ee'; x.fillRect(0, 0, w, h);
        x.fillStyle = a[4]; x.fillRect(0, 0, w, h * 0.06); x.fillRect(0, h * 0.94, w, h * 0.06);
        if (a[0] === 'ad-1') { x.beginPath(); x.ellipse(h * 0.55, h / 2, h * 0.34, h * 0.2, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(h * 0.85, h / 2); x.lineTo(h * 1.05, h * 0.32); x.lineTo(h * 1.05, h * 0.68); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(h * 0.4, h * 0.46, h * 0.04, 0, 7); x.fill(); x.fillStyle = a[4]; }
        var left = a[0] === 'ad-1' ? h * 1.2 : 0;
        x.fillStyle = a[4]; fitText(x, a[3], left + (w - left) / 2, a[6] ? h * 0.42 : h / 2, (w - left) * 0.92, a[6] ? h * 0.52 : h * 0.7, FONT_BOLD);
        if (a[6]) { x.fillStyle = '#333'; fitText(x, a[6], left + (w - left) / 2, h * 0.78, (w - left) * 0.85, h * 0.2, FONT_NARROW); }
        wear(x, w, h, 0.8);
      }, a[5], 0.64, -7.44, 0, 0, 0, { res: 220, opaque: true });
    });
    // a team bench gate in the boards stage left (a door with its latch)
    mesh(g, rbox(0.04, 0.3, 0.04, 0.01, 1), 'alu', -2.6, 0.75, -7.43);
  })();

  // ---- the scoreboard: housing, LED face (the clock and the period are live), sponsor lightbox, cables to the grid
  var SCORE = { clock: '6:00', period: '', home: 0, away: 0 };
  var FONT57 = { ' ': [0, 0, 0, 0, 0, 0, 0], ':': [0, 12, 12, 0, 12, 12, 0], '.': [0, 0, 0, 0, 0, 12, 12], '-': [0, 0, 0, 31, 0, 0, 0],
    '0': [14, 17, 19, 21, 25, 17, 14], '1': [4, 12, 4, 4, 4, 4, 14], '2': [14, 17, 1, 2, 4, 8, 31], '3': [31, 2, 4, 2, 1, 17, 14], '4': [2, 6, 10, 18, 31, 2, 2],
    '5': [31, 16, 30, 1, 1, 17, 14], '6': [6, 8, 16, 30, 17, 17, 14], '7': [31, 1, 2, 4, 8, 8, 8], '8': [14, 17, 17, 14, 17, 17, 14], '9': [14, 17, 17, 15, 1, 2, 12],
    'A': [14, 17, 17, 31, 17, 17, 17], 'D': [30, 17, 17, 17, 17, 17, 30], 'E': [31, 16, 16, 30, 16, 16, 31], 'H': [17, 17, 17, 31, 17, 17, 17], 'I': [14, 4, 4, 4, 4, 4, 14],
    'M': [17, 27, 21, 21, 17, 17, 17], 'O': [14, 17, 17, 17, 17, 17, 14], 'P': [30, 17, 17, 30, 16, 16, 16], 'R': [30, 17, 17, 30, 20, 18, 17], 'S': [15, 16, 16, 14, 1, 1, 30],
    'T': [31, 4, 4, 4, 4, 4, 4], 'V': [17, 17, 17, 17, 17, 10, 4], 'N': [17, 17, 25, 21, 19, 17, 17], 'L': [16, 16, 16, 16, 16, 16, 31], 'G': [14, 17, 16, 23, 17, 17, 15], 'C': [14, 17, 16, 16, 16, 17, 14] };
  (function () {
    var pc = piece('scoreboard', P(0, 6.4, -6.4), P(0, 6.4, -6.4)), g = pc.group;
    mesh(g, rbox(4.7, 1.9, 0.45, 0.05, 2), 'paintBlack', 0, 0, 0);
    mesh(g, rbox(4.8, 0.08, 0.5, 0.03, 1), 'alu', 0, 0.97, 0); mesh(g, rbox(4.8, 0.08, 0.5, 0.03, 1), 'alu', 0, -0.97, 0);
    mesh(g, rbox(3.2, 0.42, 0.3, 0.03, 2), 'paintRed', 0, 1.22, 0);                            // the sponsor box on top
    var face = decalMat(4.3, 1.55, function () {}, { basic: true, opaque: true, res: 200, toneMapped: false });
    var fm = mesh(g, plane(4.3, 1.55), face, 0, 0, 0.231); fm.userData.lamp = true; fm.castShadow = false;
    function draw() {
      var c = face.userData.canvas, x = c.getContext('2d'), w = c.width, h = c.height;
      x.fillStyle = '#07080a'; x.fillRect(0, 0, w, h);
      var k = api._scoreLevel === undefined ? 1 : api._scoreLevel;
      function dots(text, cx, cy, ch, col) {                                                 // LED dot-matrix lettering, a 5 x 7 font
        text = String(text).toUpperCase(); var p = ch / 7, cols = text.length * 6 - 1;
        for (var ci = 0; ci < text.length; ci++) {
          var gl = FONT57[text[ci]] || FONT57[' '];
          for (var yy = 0; yy < 7; yy++) for (var xx = 0; xx < 5; xx++) {
            var on = (gl[yy] >> (4 - xx)) & 1; x.fillStyle = on ? col : 'rgba(255,255,255,0.04)';
            x.beginPath(); x.arc(cx - cols * p / 2 + (ci * 6 + xx + 0.5) * p, cy - ch / 2 + (yy + 0.5) * p, p * 0.38, 0, 7); x.fill();
          }
        }
      }
      x.globalAlpha = 0.25 + 0.75 * Math.min(1, k);
      dots('HOME', w * 0.15, h * 0.15, h * 0.11, '#ffe7b8'); dots('VISITORS', w * 0.85, h * 0.15, h * 0.11, '#ffe7b8');
      dots(String(SCORE.home), w * 0.15, h * 0.55, h * 0.36, '#ff3b2a'); dots(String(SCORE.away), w * 0.85, h * 0.55, h * 0.36, '#ff3b2a');
      dots(SCORE.clock, w * 0.5, h * 0.38, h * 0.3, '#ffb347');
      dots(SCORE.period || '', w * 0.5, h * 0.8, h * 0.13, '#7fd4ff');
      x.globalAlpha = 1; face.map.needsUpdate = true;
    }
    api._drawScore = draw; draw();
    decal(g, 2.9, 0.34, words('MOOSE ELBOW CO-OP · GAS · GROCERIES · AMMO', '#ffffff', '#c22a22', FONT_BOLD, { wear: false }), 0, 1.22, 0.152, 0, 0, 0, { emissive: 0.6, opaque: true, res: 200 });
    // two steel cables to the grid with shackles, and a short chain at the board
    [-1.9, 1.9].forEach(function (cx) {
      mesh(g, cyl(0.007, 0.007, 16, 6, true), 'galv', cx, 9.15, 0);
      mesh(g, torus(0.05, 0.01, 6, 12), 'galv', cx, 1.06, 0, 0, Math.PI / 2, 0);
      for (var k = 0; k < 6; k++) mesh(g, torus(0.03, 0.006, 4, 10), 'galv', cx, 1.12 + k * 0.05, 0, 0, k % 2 ? Math.PI / 2 : 0, 0);
    });
    var e = lamp('scoreboard-face', g, { mesh: fm, channel: 105, kind: 'screen', color: 0xffffff,
      extra: function (c, k) { api._scoreLevel = k; draw(); } });
    e.level = 1;
  })();
  api.setClock = function (t) { SCORE.clock = String(t); api._drawScore(); };
  api.setPeriod = function (t) { SCORE.period = String(t || ''); api._drawScore(); };
  api.setScore = function (h, a) { SCORE.home = h; SCORE.away = a; api._drawScore(); };

  // ---- the Zamboni (an ice resurfacer: "ICE KING 552"), upstage left, its nose to the house
  var ZAM;
  (function () {
    var pc = piece('zamboni', P(7.9, 0, -4.8), P(7.9, 0, -4.8)), g = pc.group; ZAM = pc;
    // the body: a side profile (z along the length, y up) extruded across its width, bevelled
    var prof = [[-1.8, 0.32], [1.62, 0.32], [1.8, 0.48], [1.84, 1.05], [1.7, 1.28], [-1.05, 1.28], [-1.2, 1.5], [-1.75, 1.5], [-1.8, 1.4]];
    var body = mesh(g, extrude('zamBody', prof.map(function (p) { return [p[0], p[1]]; }), 1.96, 0.05), 'zamBlue', 0, 0, 0, 0, -Math.PI / 2, 0);
    // the white snow tank over the front, its lid stepped; the conditioner at the back
    mesh(g, rbox(1.94, 0.78, 1.75, 0.08, 2), 'zamWhite', 0, 1.68, 0.82);
    mesh(g, rbox(1.8, 0.1, 1.6, 0.04, 2), 'zamWhite', 0, 2.1, 0.82);
    mesh(g, rbox(1.9, 0.12, 0.08, 0.03, 1), 'zamBlue', 0, 1.36, 1.7);
    mesh(g, rbox(2.1, 0.42, 0.62, 0.05, 2), 'paintGrey', 0, 0.42, -2.05);                    // the conditioner
    mesh(g, rbox(2.0, 0.05, 0.4, 0.01, 1), 'hessian', 0, 0.13, -2.25);                       // its towel
    mesh(g, rbox(2.06, 0.08, 0.1, 0.02, 1), 'rubberBlack', 0, 0.2, -1.78);
    // the driver's place: a seat, a column and a wheel, at the back left; Lars's place on the right
    mesh(g, rbox(0.56, 0.12, 0.52, 0.05, 2), 'vinyl', -0.4, 1.56, -0.9); mesh(g, rbox(0.56, 0.55, 0.12, 0.05, 2), 'vinyl', -0.4, 1.85, -1.18, -0.15);
    mesh(g, rbox(0.56, 0.1, 0.52, 0.05, 2), 'vinyl', 0.45, 1.5, -0.3);
    mesh(g, cyl(0.03, 0.03, 0.6, 8), 'blackSteel', -0.4, 1.72, -0.45, -0.6);
    mesh(g, torus(0.17, 0.018, 6, 20), 'rubberBlack', -0.4, 1.98, -0.3, -0.95);
    // wheels: tyres (lathe) and hubs
    var tyre = lathe('tyre', [[0.22, -0.14], [0.33, -0.15], [0.39, -0.11], [0.4, 0], [0.39, 0.11], [0.33, 0.15], [0.22, 0.14]], 24);
    [[-1.0, 1.2], [1.0, 1.2], [-1.0, -1.2], [1.0, -1.2]].forEach(function (w) {
      mesh(g, tyre, 'rubberBlack', w[0], 0.4, w[1], 0, 0, Math.PI / 2);
      mesh(g, cyl(0.2, 0.2, 0.3, 16), 'paintGrey', w[0] * 1.01, 0.4, w[1], 0, 0, Math.PI / 2);
      mesh(g, cyl(0.06, 0.06, 0.32, 8), 'chrome', w[0] * 1.02, 0.4, w[1], 0, 0, Math.PI / 2);
    });
    // mirrors, a beacon on a mast, the grab rails, a hose reel
    mesh(g, cyl(0.02, 0.02, 0.8, 6), 'blackSteel', -0.92, 1.9, 1.75); mesh(g, rbox(0.16, 0.22, 0.04, 0.02, 1), 'chrome', -1.0, 2.3, 1.75);
    mesh(g, cyl(0.025, 0.025, 0.9, 6), 'blackSteel', 0.8, 2.0, -1.5);
    var bea = mesh(g, cyl(0.07, 0.08, 0.14, 12), basic('beaconAmber', { color: 0xff9a1a }), 0.8, 2.5, -1.5);
    mesh(g, torus(0.22, 0.03, 8, 20), 'cable', 0.95, 1.0, -1.55, 0, Math.PI / 2, 0);
    [-1, 1].forEach(function (s) { mesh(g, tube([[s * 0.99, 1.3, -1.6], [s * 1.02, 1.75, -1.4], [s * 1.02, 1.8, -1.0]], 0.018, 6, 16), 'alu'); });
    // the name on the tank, the brand on the body, a few dents of dirty snow on the conditioner
    decal(g, 1.7, 0.36, words('MOOSE ELBOW ARENA', '#1d4f99', null, FONT_BOLD, { wearA: 0.5 }), 0, 1.72, 1.701, 0, 0, 0, { res: 300 });
    [-1, 1].forEach(function (s) {
      decal(g, 1.5, 0.3, words('ICE KING 552', '#ffffff', null, FONT_BOLD, { wearA: 0.6 }), s * 0.985, 0.85, 0.1, 0, s * Math.PI / 2, 0, { res: 300 });
      decal(g, 1.4, 0.34, words('MOOSE ELBOW ARENA', '#1d4f99', null, FONT_BOLD, { wearA: 0.4 }), s * 0.975, 1.7, 0.82, 0, s * Math.PI / 2, 0, { res: 300 });
    });
    blob(g, 2.3, 4.2, 0, 0, 0, 0, 0.85);
    // headlights (channel 117) and red tail lights
    var ZL = [];
    [-0.7, 0.7].forEach(function (lx, i) {
      mesh(g, cyl(0.12, 0.1, 0.08, 16), 'chrome', lx, 1.05, 1.82, Math.PI / 2);
      ZL.push(lamp('zam-light-' + (i + 1), g, { channel: 117, kind: 'headlight', color: 0xfff6d8, shape: 'disc', r: 0.095, x: lx, y: 1.05, z: 1.865, glow: 0.9, level: 0,
        beam: { len: 7, r: 1.4, r0: 0.09, dir: [0, -0.12, 1] }, beamA: 0.08, real: 'spot', lightI: 60 }));
    });
    [-0.8, 0.8].forEach(function (lx) { var t = mesh(g, rbox(0.14, 0.08, 0.02, 0.01, 1), basic('tailRed', { color: 0x8a1010 }), lx, 0.7, -1.83); t.userData.lamp = true; });
    lamp('zam-beacon', g, { mesh: bea, kind: 'beacon', color: 0xff9a1a, glow: 0.6, level: 0 });
  })();

  // ---- the penalty box on the pit floor (the press seats), house left of centre
  (function () {
    var pc = piece('penalty-box', P(-4.5, -1.067, 7.8), P(-4.5, -1.067, 7.8)), g = pc.group;
    mesh(g, rbox(4.0, 1.07, 0.1, 0.01, 1), 'boardFace', 0, 0.535, -0.9);
    mesh(g, rbox(0.1, 1.07, 1.8, 0.01, 1), 'boardFace', -2.0, 0.535, 0); mesh(g, rbox(0.1, 1.07, 1.8, 0.01, 1), 'boardFace', 2.0, 0.535, 0);
    mesh(g, rbox(4.1, 0.05, 0.16, 0.02, 1), 'paintRed', 0, 1.09, -0.9); mesh(g, rbox(0.16, 0.05, 1.9, 0.02, 1), 'paintRed', -2.0, 1.09, 0); mesh(g, rbox(0.16, 0.05, 1.9, 0.02, 1), 'paintRed', 2.0, 1.09, 0);
    mesh(g, rbox(4.0, 0.2, 0.11, 0.01, 1), 'paintYellow', 0, 0.1, -0.9);
    mesh(g, rbox(3.4, 0.06, 0.42, 0.015, 1), 'woodWorn', 0, 0.45, -0.2);
    [-1.5, 0, 1.5].forEach(function (bx) { mesh(g, rbox(0.06, 0.42, 0.36, 0.01, 1), 'steelDark', bx, 0.21, -0.2); });
    mesh(g, rbox(0.05, 1.0, 0.05, 0.01, 1), 'alu', -2.0, 1.6, -0.9); mesh(g, rbox(0.05, 1.0, 0.05, 0.01, 1), 'alu', 2.0, 1.6, -0.9);
    var gl = mesh(g, plane(3.94, 0.98), 'glass', 0, 1.6, -0.9); gl.castShadow = false;
    decal(g, 2.2, 0.3, words('PENALTY BOX · PRESS', '#c8201e', '#f6f4ec', FONT_BOLD), 0, 0.8, -0.845, 0, 0, 0, { opaque: true });
    blob(g, 3.6, 1.0, 0, 0, -0.2, 0, 0.6);
  })();

  // ---- the effects station: a corner in caution tape — fog machines, fluid drums, the snow machine, flame units, desk
  function stripes(name, a, b) {
    return proc(name, [256, 32], function (x, w, h) {
      x.fillStyle = a; x.fillRect(0, 0, w, h); x.fillStyle = b;
      for (var i = -2; i < 12; i++) { x.beginPath(); x.moveTo(i * 32, h); x.lineTo(i * 32 + 16, h); x.lineTo(i * 32 + 32, 0); x.lineTo(i * 32 + 16, 0); x.fill(); }
      grime(x, w, h, { n: 300, a: 0.15, blots: 4 });
    });
  }
  var CAUTION = proc('caution', [512, 32], function (x, w, h) {
    x.fillStyle = '#f2c81c'; x.fillRect(0, 0, w, h); x.fillStyle = '#111';
    x.font = 'bold 22px ' + FONT_BOLD; x.textBaseline = 'middle';
    for (var i = 0; i < 3; i++) x.fillText('CAUTION', 10 + i * 170, h / 2 + 1);
    for (i = 0; i < 3; i++) { x.fillRect(140 + i * 170, 6, 18, 20); }
  });
  std('cautionTape', { map: CAUTION.map, roughness: 0.4, side: THREE.DoubleSide, color: 0xffffff });
  CAUTION.map.wrapT = THREE.ClampToEdgeWrapping;
  // tape between points, sagging, as a twisted ribbon (u along the run: 1 per 1.6 m)
  function tapeRun(parent, pts, height, sag) {
    for (var i = 0; i < pts.length - 1; i++) {
      var a = pts[i], b = pts[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = 12;
      var geo = new THREE.BufferGeometry(), pos = [], uv = [], idx = [];
      for (var k = 0; k <= n; k++) {
        var u = k / n, x = a[0] + (b[0] - a[0]) * u, z = a[1] + (b[1] - a[1]) * u, y = height - sag * 4 * u * (1 - u) * Math.min(1, len / 3);
        var tw = Math.sin(u * Math.PI * 2 + i) * 0.4, hy = 0.035 * Math.cos(tw), hz = 0.035 * Math.sin(tw);
        var nx = -(b[1] - a[1]) / len, nz = (b[0] - a[0]) / len;
        pos.push(x + nx * hz, y + hy, z + nz * hz, x - nx * hz, y - hy, z - nz * hz); uv.push(u * len / 1.6, 1, u * len / 1.6, 0);
        if (k < n) { var q = k * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
      }
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
      var m = mesh(parent, keep(geo), 'cautionTape'); m.castShadow = false;
    }
  }
  // a weighted stanchion: base, pole, top cap (yellow and black)
  function stanchion(parent, x, z, h) {
    h = h || 1.0;
    mesh(parent, lathe('stanBase', [[0, 0], [0.17, 0], [0.17, 0.025], [0.12, 0.05], [0.04, 0.06], [0, 0.06]], 20), 'blackSteel', x, 0, z);
    mesh(parent, cyl(0.025, 0.025, h - 0.06, 10), 'paintYellow', x, h / 2, z);
    mesh(parent, sph(0.035, 10, 8), 'paintBlack', x, h, z);
    blob(parent, 0.4, 0.4, x, 0, z, 0, 0.5);
  }
  function fogMachine(parent, x, z, ry, label) {
    var f = grp(parent, 'fog machine', x, 0, z, ry);
    mesh(f, rbox(0.6, 0.32, 0.4, 0.03, 2), 'paintBlack', 0, 0.25, 0);
    mesh(f, rbox(0.62, 0.04, 0.42, 0.015, 1), 'steelDark', 0, 0.08, 0);
    [[-0.25, -0.16], [0.25, -0.16], [-0.25, 0.16], [0.25, 0.16]].forEach(function (c) { mesh(f, cyl(0.035, 0.035, 0.03, 10), 'rubberBlack', c[0], 0.035, c[1], 0, 0, Math.PI / 2); mesh(f, rbox(0.04, 0.05, 0.04, 0.005, 1), 'blackSteel', c[0], 0.07, c[1]); });
    mesh(f, cyl(0.045, 0.055, 0.12, 14), 'alu', 0, 0.25, 0.25, Math.PI / 2);                            // nozzle
    mesh(f, cyl(0.03, 0.03, 0.02, 12), 'black', 0, 0.25, 0.315, Math.PI / 2);
    mesh(f, tube([[-0.2, 0.41, -0.05], [-0.2, 0.52, 0], [0.2, 0.52, 0], [0.2, 0.41, -0.05]], 0.012, 6, 12), 'blackSteel');   // handle
    for (var i = 0; i < 6; i++) mesh(f, rbox(0.006, 0.18, 0.3, 0.002, 1), 'steelDark', -0.301, 0.25, 0, 0, 0, 0).position.z = -0.12 + i * 0.05;  // side vents
    decal(f, 0.36, 0.1, words(label || 'MISTMASTER 3000', '#e8e2cf', null, FONT_BOLD, { wear: false }), 0.302, 0.3, 0, 0, Math.PI / 2, 0, { res: 400 });
    mesh(f, tube([[0, 0.12, -0.2], [0.05, 0.03, -0.45], [0.4, 0.01, -0.6]], 0.008, 5, 10), 'cable');
    blob(f, 0.7, 0.5, 0, 0, 0, 0, 0.6);
    return f;
  }
  function drum(parent, x, z, colourMat) {                                   // a 200 l plastic drum, ribbed, with bungs
    var d = grp(parent, 'drum', x, 0, z);
    mesh(d, lathe('drum', [[0, 0], [0.27, 0], [0.29, 0.02], [0.29, 0.2], [0.3, 0.22], [0.29, 0.24], [0.29, 0.42], [0.3, 0.44], [0.29, 0.46], [0.29, 0.64], [0.3, 0.66], [0.29, 0.68], [0.29, 0.86], [0.27, 0.88], [0, 0.88]], 28), colourMat || 'plasticBlue');
    mesh(d, cyl(0.035, 0.035, 0.03, 10), 'plasticWhite', 0.15, 0.895, 0.05); mesh(d, cyl(0.025, 0.025, 0.03, 10), 'plasticWhite', -0.16, 0.895, -0.04);
    decal(d, 0.3, 0.2, words('FOG FLUID\nHEAVY · 200 L', '#222', '#f2f2ea', FONT_BOLD, {}), 0, 0.55, 0.295, 0, 0, 0, { opaque: true, res: 300 });
    blob(d, 0.7, 0.7, 0, 0, 0, 0, 0.6);
    return d;
  }
  function flameUnit(parent, x, z, id) {
    var f = grp(parent, id, x, 0, z);
    mesh(f, rbox(0.34, 0.22, 0.34, 0.02, 1), 'paintBlack', 0, 0.11, 0);
    mesh(f, cyl(0.05, 0.07, 0.3, 14), 'steelDark', 0, 0.37, 0);
    mesh(f, cyl(0.035, 0.035, 0.08, 12), 'chrome', 0, 0.56, 0);
    for (var i = 0; i < 4; i++) mesh(f, rbox(0.012, 0.32, 0.012, 0.003, 1), 'blackSteel', Math.cos(i * 1.571) * 0.12, 0.38, Math.sin(i * 1.571) * 0.12);
    mesh(f, torus(0.12, 0.008, 4, 16), 'blackSteel', 0, 0.54, 0, Math.PI / 2);
    decal(f, 0.2, 0.1, words('⚠ FLAME', '#111', '#f2c81c', FONT_BOLD, {}), 0, 0.12, 0.172, 0, 0, 0, { opaque: true });
    mesh(f, tube([[0, 0.05, -0.17], [-0.1, 0.01, -0.5], [-0.4, 0.01, -0.7]], 0.01, 5, 10), 'cable');
    blob(f, 0.45, 0.45, 0, 0, 0, 0, 0.6);
    // the flame itself: three nested additive cones, scaled by api.flame
    var fl = grp(f, 'flame', 0, 0.6, 0); fl.userData.live = true; fl.visible = false;
    [[0.16, 0xff5a10, 0.55], [0.1, 0xffa020, 0.7], [0.05, 0xfff0b0, 0.9]].forEach(function (c) {
      var m = keep(new THREE.MeshBasicMaterial({ color: c[1], transparent: true, opacity: c[2], blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
      var cone = new THREE.Mesh(cached('flameCone', function () { var g = new THREE.ConeGeometry(1, 1, 16, 4, true); g.translate(0, 0.5, 0); return g; }), m);
      cone.scale.set(c[0], 1, c[0]); fl.add(cone);
    });
    var gl = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: glowTex(), color: 0xff8a30, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })));
    gl.scale.setScalar(2.5); gl.position.y = 0.6; fl.add(gl);
    FLAMES[id] = { group: fl, h: 0, t: 0, dur: 0, frozen: false };
    return f;
  }
  var FLAMES = {};
  (function () {
    var pc = piece('fx-station', P(0, 0, 0), P(0, 0, 0)), g = pc.group;
    [[-7.8, 3.0], [-4.6, 3.0], [-4.6, 4.6], [-7.8, 4.6]].forEach(function (p) { stanchion(g, p[0], p[1], 1.0); });
    tapeRun(g, [[-7.8, 3.0], [-4.6, 3.0], [-4.6, 4.6]], 0.92, 0.08);
    // a rubber mat under it all
    var mm = mesh(g, rbox(3.1, 0.012, 1.5, 0.004, 1), 'rubberMat', -6.2, 0.007, 3.8); mm.castShadow = false;
    fogMachine(g, -5.2, 3.4, 0.1); fogMachine(g, -5.2, 4.0, -0.05, 'MISTMASTER 3000'); fogMachine(g, -5.7, 4.35, 0.3, 'LOW-LYING LOUISE');
    drum(g, -4.9, 4.4); drum(g, -4.95, 3.75);
    // the snow machine: a white box with a round fan grille up top and a hopper
    var sn = grp(g, 'snow machine', -5.9, 0, 3.3, 0.2);
    mesh(sn, rbox(0.6, 0.42, 0.5, 0.04, 2), 'plasticWhite', 0, 0.29, 0);
    mesh(sn, cyl(0.2, 0.2, 0.03, 24), 'steelDark', 0, 0.515, 0);
    for (var r = 0.06; r < 0.21; r += 0.05) mesh(sn, torus(r, 0.005, 4, 24), 'chrome', 0, 0.535, 0, Math.PI / 2);
    mesh(sn, rbox(0.6, 0.06, 0.5, 0.02, 1), 'steelDark', 0, 0.05, 0);
    decal(sn, 0.4, 0.1, words('SNOWBIRD PRO', '#2a5db0', null, FONT_BOLD, { wear: false }), 0, 0.3, 0.252, 0, 0, 0, { res: 400 });
    blob(sn, 0.7, 0.6, 0, 0, 0, 0, 0.6);
    flameUnit(g, -7.4, 3.3, 'fx-flame-1'); flameUnit(g, -7.0, 3.3, 'fx-flame-2');
    // the control desk: a flight case on legs, lid up, a panel of buttons; the green (fog) and the red (fire)
    var d = grp(g, 'fx-desk', -6.6, 0, 4.25);
    mesh(d, rbox(1.0, 0.36, 0.5, 0.02, 1), 'caseABS', 0, 0.72, 0);
    [-0.45, 0.45].forEach(function (lx) { [-0.2, 0.2].forEach(function (lz) { mesh(d, cyl(0.018, 0.018, 0.54, 8), 'alu', lx, 0.27, lz); }); });
    mesh(d, rbox(1.0, 0.05, 0.5, 0.015, 1), 'caseABS', 0, 1.1, -0.36, -1.25);                            // the lid, up
    var panel = decal(d, 0.94, 0.44, function (x, w, h) {
      x.fillStyle = '#26282c'; x.fillRect(0, 0, w, h);
      for (var i = 0; i < 40; i++) { x.fillStyle = pick(['#555', '#666', '#e2b21c', '#2a5db0', '#888']); x.beginPath(); x.arc(20 + (i % 10) * (w - 40) / 9, 18 + Math.floor(i / 10) * 22, 6, 0, 7); x.fill(); }
      x.fillStyle = '#e8e2cf'; x.font = 'bold 12px ' + FONT_NARROW; x.fillText('FOG', w * 0.72, h * 0.95); x.fillText('FIRE', w * 0.24, h * 0.95);
      x.fillText('PLATFORMS ▲▼', w * 0.47, h * 0.62);
      for (i = 0; i < 6; i++) { x.fillStyle = '#111'; x.fillRect(w * 0.38 + i * 18, h * 0.66, 8, 26); x.fillStyle = '#ccc'; x.fillRect(w * 0.38 + i * 18 - 2, h * 0.66 + rr(2, 20), 12, 5); }
      wear(x, w, h, 0.6);
    }, 0, 0.905, 0, -Math.PI / 2, 0, 0, { opaque: true, res: 300 });
    var gb = mesh(d, cyl(0.06, 0.06, 0.04, 20), new THREE.MeshBasicMaterial({ color: 0x2f9e4a }), 0.25, 0.92, 0);
    var rb = mesh(d, cyl(0.06, 0.06, 0.04, 20), new THREE.MeshBasicMaterial({ color: 0xc8201e }), -0.25, 0.92, 0);
    mesh(d, cyl(0.075, 0.075, 0.02, 20), 'chrome', 0.25, 0.905, 0); mesh(d, cyl(0.075, 0.075, 0.02, 20), 'chrome', -0.25, 0.905, 0);
    lamp('fx-button-green', d, { mesh: gb, channel: 108, kind: 'button', color: 0x34d35a, glow: 0.45, level: 0.5 });
    lamp('fx-button-red', d, { mesh: rb, channel: 109, kind: 'button', color: 0xff3020, glow: 0.45, level: 0.5 });
    blob(d, 1.1, 0.6, 0, 0, 0, 0, 0.5);
    // the extinguisher board: twelve red extinguishers and the painted outlines of four that are gone
    var eb = grp(g, 'fx-extinguishers', -7.85, 0, 3.8, Math.PI / 2);
    mesh(eb, rbox(2.4, 1.2, 0.04, 0.01, 1), 'ply', 0, 1.5, 0);
    [-1.1, 1.1].forEach(function (lx) { mesh(eb, rbox(0.05, 2.1, 0.05, 0.01, 1), 'steelDark', lx, 1.05, -0.05); mesh(eb, rbox(0.4, 0.03, 0.3, 0.01, 1), 'steelDark', lx, 0.015, -0.05); });
    decal(eb, 2.4, 1.2, function (x, w, h) {
      x.strokeStyle = '#c8201e'; x.lineWidth = 3; x.fillStyle = '#c8201e';
      for (var i = 0; i < 16; i++) { var cx = (i % 8 + 0.5) * w / 8, cy = (Math.floor(i / 8) + 0.5) * h / 2; x.beginPath(); x.roundRect ? x.roundRect(cx - 14, cy - 38, 28, 76, 10) : x.rect(cx - 14, cy - 38, 28, 76); x.stroke(); }
      x.font = 'bold 18px ' + FONT_BOLD; x.textAlign = 'center'; x.fillText('FIRE POINT · 16 UNITS · COUNT THEM', w / 2, h - 8);
    }, 0, 1.5, 0.021, 0, 0, 0, { res: 240 });
    var ext = lathe('ext', [[0, 0], [0.07, 0], [0.072, 0.02], [0.072, 0.36], [0.06, 0.41], [0.03, 0.43], [0.02, 0.47], [0, 0.47]], 10);
    var gone = { 2: 1, 7: 1, 9: 1, 14: 1 };
    for (var i = 0; i < 16; i++) {
      if (gone[i]) continue;
      var ex = -1.2 + (i % 8 + 0.5) * 0.3, ey = 1.5 + (Math.floor(i / 8) ? -0.3 : 0.3) - 0.23;
      mesh(eb, ext, 'paintRed', ex, ey, 0.1);
      mesh(eb, rbox(0.05, 0.04, 0.03, 0.005, 1), 'blackSteel', ex, ey + 0.49, 0.1);
      mesh(eb, tube([[ex + 0.03, ey + 0.45, 0.1], [ex + 0.08, ey + 0.3, 0.14], [ex + 0.07, ey + 0.1, 0.12]], 0.008, 5, 8), 'cable');
    }
  })();

  /* ================================================================ THE KIT: gear built by hand, used everywhere */

  // ---- a box truss along local x (len), square section `size`, chords r 0.024, diagonals r 0.009 every `bay` metres
  function boxTruss(parent, len, size, o) {
    o = o || {};
    var g = grp(parent, o.name || 'truss'), h = size / 2 - 0.025, bay = o.bay || 0.5, m = o.mat || 'alu', n = Math.max(1, Math.round(len / bay)), step = len / n;
    var C = [[-h, -h], [h, -h], [h, h], [-h, h]];
    C.forEach(function (c) { mesh(g, cyl(0.024, 0.024, len, 8, true), m, 0, c[0], c[1], 0, 0, Math.PI / 2); });
    for (var i = 0; i < n; i++) {
      var x0 = -len / 2 + i * step, x1 = x0 + step;
      for (var f = 0; f < 4; f++) {                                      // a zigzag on each face
        var a = C[f], b = C[(f + 1) % 4], zz = i % 2 ? [x0, x1] : [x1, x0];
        mesh(g, barGeo([zz[0], a[0], a[1]], [zz[1], b[0], b[1]], 0.009, 5), m);
      }
    }
    for (var e = 0; e <= len + 1e-6; e += Math.min(len, o.couple || 2.0)) {   // end frames and couplers
      var x = -len / 2 + e;
      for (f = 0; f < 4; f++) mesh(g, barGeo([x, C[f][0], C[f][1]], [x, C[(f + 1) % 4][0], C[(f + 1) % 4][1]], 0.012, 5), m);
      C.forEach(function (c) { mesh(g, cyl(0.032, 0.032, 0.09, 8), m, x, c[0], c[1], 0, 0, Math.PI / 2); });
    }
    return g;
  }
  // ---- a PAR 64 can hung under a pipe/truss chord at (x,y,z) pointing along dir (default down): returns the lens mesh
  var PARBODY = null;
  function parCan(parent, x, y, z, tilt, pan, lensMat, o) {
    o = o || {};
    var g = grp(parent, 'par', x, y, z, pan || 0);
    mesh(g, rbox(0.05, 0.08, 0.05, 0.01, 1), 'blackSteel', 0, -0.03, 0);                    // the clamp
    mesh(g, barGeo([-0.13, -0.06, 0], [-0.13, -0.22, 0], 0.01, 5), 'blackSteel'); mesh(g, barGeo([0.13, -0.06, 0], [0.13, -0.22, 0], 0.01, 5), 'blackSteel');
    mesh(g, barGeo([-0.13, -0.06, 0], [0.13, -0.06, 0], 0.012, 5), 'blackSteel');
    var head = grp(g, 'head', 0, -0.22, 0); head.rotation.x = tilt || 0;
    PARBODY = PARBODY || lathe('par64', [[0.05, 0.22], [0.09, 0.2], [0.11, 0.1], [0.115, -0.15], [0.125, -0.17], [0.125, -0.19], [0.11, -0.19]], 14);
    mesh(head, PARBODY, o.body || 'paintBlack', 0, 0, 0, Math.PI, 0, 0);
    mesh(head, torus(0.12, 0.012, 6, 20), 'blackSteel', 0, -0.185, 0, Math.PI / 2);         // the gel frame
    var lens = new THREE.Mesh(cached('lampDisc', function () { return new THREE.CircleGeometry(1, 20); }), lensMat);
    lens.scale.setScalar(0.105); lens.position.y = -0.19; lens.rotation.x = Math.PI / 2; lens.userData.lamp = true; head.add(lens);
    return lens;
  }
  // ---- a moving head (a yoke and a rounded head with a lens), hung or standing; returns {lens, head, yoke}
  function movingHead(parent, x, y, z, hung, lensMat) {
    var g = grp(parent, 'mover', x, y, z), s = hung ? -1 : 1;
    mesh(g, rbox(0.36, 0.16, 0.28, 0.04, 2), 'paintBlack', 0, s * 0.08, 0);                 // the base
    var yoke = grp(g, 'yoke', 0, s * 0.16, 0); yoke.userData.live = true;
    mesh(yoke, rbox(0.3, 0.05, 0.1, 0.02, 1), 'paintBlack', 0, s * 0.02, 0);
    mesh(yoke, rbox(0.04, 0.26, 0.1, 0.015, 1), 'paintBlack', -0.15, s * 0.15, 0); mesh(yoke, rbox(0.04, 0.26, 0.1, 0.015, 1), 'paintBlack', 0.15, s * 0.15, 0);
    var head = grp(yoke, 'head', 0, s * 0.24, 0); head.userData.live = true;
    mesh(head, lathe('moverHead', [[0, -0.16], [0.08, -0.16], [0.12, -0.1], [0.13, 0.05], [0.11, 0.14], [0.09, 0.16], [0, 0.16]], 18), 'paintBlack', 0, 0, 0, Math.PI / 2, 0, 0);
    mesh(head, torus(0.095, 0.01, 6, 18), 'chrome', 0, 0, 0.16);
    var lens = new THREE.Mesh(cached('lampDisc', function () { return new THREE.CircleGeometry(1, 20); }), lensMat);
    lens.scale.setScalar(0.085); lens.position.z = 0.165; lens.userData.lamp = true; head.add(lens);
    return { lens: lens, head: head, yoke: yoke, group: g };
  }
  // ---- a road case: ABS laminate, aluminium edges, ball corners, handles, latches, casters, a stencil and coloured tape
  var CASE_TAPE = ['#c8201e', '#2a5db0', '#e2b21c', '#2f9e4a', '#ffffff'];
  function roadCase(parent, w, h, d, o) {
    o = o || {};
    var g = grp(parent, o.name || 'road case'), cy = o.casters === false ? 0 : 0.11, mid = cy + h / 2;
    mesh(g, rbox(w, h, d, 0.012, 1), o.body || 'caseABS', 0, mid, 0);
    var e = 0.022;
    // edge extrusions: 4 vertical, 8 horizontal; a lid seam
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) { mesh(g, rbox(e, h - 0.04, e, 0, 0), 'alu', c[0] * (w / 2 - e / 2 + 0.003), mid, c[1] * (d / 2 - e / 2 + 0.003)); });
    [-1, 1].forEach(function (s) {
      mesh(g, rbox(w - 0.04, e, e, 0, 0), 'alu', 0, mid + s * (h / 2 - e / 2 + 0.003), d / 2 - e / 2 + 0.003);
      mesh(g, rbox(w - 0.04, e, e, 0, 0), 'alu', 0, mid + s * (h / 2 - e / 2 + 0.003), -d / 2 + e / 2 - 0.003);
      mesh(g, rbox(e, e, d - 0.04, 0, 0), 'alu', w / 2 - e / 2 + 0.003, mid + s * (h / 2 - e / 2 + 0.003), 0);
      mesh(g, rbox(e, e, d - 0.04, 0, 0), 'alu', -w / 2 + e / 2 - 0.003, mid + s * (h / 2 - e / 2 + 0.003), 0);
    });
    if (!o.noLid) { mesh(g, rbox(w + 0.006, 0.03, d + 0.006, 0, 0), 'alu', 0, cy + h - 0.16, 0); }
    // ball corners
    [-1, 1].forEach(function (sx) { [-1, 1].forEach(function (sy) { [-1, 1].forEach(function (sz) {
      mesh(g, sph(0.03, 6, 4), 'chrome', sx * (w / 2 - 0.01), mid + sy * (h / 2 - 0.01), sz * (d / 2 - 0.01));
    }); }); });
    // recessed handles on the short sides, butterfly latches on the long ones
    [-1, 1].forEach(function (s) {
      mesh(g, rbox(0.012, 0.09, 0.2, 0, 0), 'chrome', s * (w / 2 + 0.004), mid + h * 0.12, 0);
      mesh(g, rbox(0.03, 0.02, 0.16, 0, 0), 'blackSteel', s * (w / 2 + 0.014), mid + h * 0.12 - 0.02, 0);
      [-0.28, 0.28].forEach(function (lx) { mesh(g, rbox(0.07, 0.07, 0.012, 0, 0), 'chrome', lx * w, cy + h - 0.16, s * (d / 2 + 0.005)); });
    });
    if (cy) [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) {
      var cx = c[0] * (w / 2 - 0.07), cz = c[1] * (d / 2 - 0.07);
      mesh(g, rbox(0.08, 0.012, 0.08, 0, 0), 'chrome', cx, cy - 0.006, cz);
      mesh(g, rbox(0.012, 0.05, 0.05, 0, 0), 'blackSteel', cx, cy - 0.035, cz);
      mesh(g, cyl(0.04, 0.04, 0.035, 10), 'rubberBlack', cx, 0.04, cz, 0, 0, Math.PI / 2);
    });
    // the stencil (white spray paint) and the department's tape
    var st = o.stencil === undefined ? 'WINTER THUNDER TOUR\nTRUCK ' + (o.truck || 31) : o.stencil;
    if (st) decal(g, Math.min(w * 0.8, 0.8), Math.min(h * 0.42, 0.3), words(st, 'rgba(236,236,228,0.92)', null, FONT_STENCIL, { fill: 0.86, wearA: 1.4 }), 0, mid + h * 0.08, d / 2 + 0.004, 0, 0, 0, { res: 380 });
    if (o.side) decal(g, Math.min(d * 0.8, 0.5), Math.min(h * 0.3, 0.18), words(o.side, 'rgba(236,236,228,0.9)', null, FONT_STENCIL, { wearA: 1.2 }), w / 2 + 0.004, mid - h * 0.15, 0, 0, Math.PI / 2, 0, { res: 380 });
    var tc = o.tape || pick(CASE_TAPE);
    decal(g, 0.32, 0.05, function (x, W, H) { x.fillStyle = tc; x.fillRect(0, 0, W, H); x.fillStyle = 'rgba(0,0,0,0.75)'; fitText(x, o.label || pick(['LX', 'SND', 'BACKLINE', 'PROPS', 'WARDROBE', 'SPARES']), W / 2, H / 2, W * 0.9, H * 0.8, FONT_NARROW); }, -w * 0.25, mid + h * 0.36, d / 2 + 0.005, 0, 0, rr(-0.06, 0.06), { res: 300 });
    if (o.grille) {                                                         // a speaker face on +z (sub cases)
      mesh(g, rbox(w - 0.08, h - 0.08, 0.02, 0.006, 1), 'perfGrille', 0, mid, d / 2 + 0.008);
    }
    if (o.shadow !== false) blob(g, w, d, 0, 0, 0, 0, 0.7);
    return g;
  }
  // ---- cable: on the floor (y), wandering through [x,z] points, with gaffer tape strips over it
  function floorCable(parent, pts, y, r, o) {
    o = o || {};
    var p3 = pts.map(function (p, i) { return [p[0] + (i && i < pts.length - 1 ? rr(-0.05, 0.05) : 0), y + r, p[1] + (i && i < pts.length - 1 ? rr(-0.05, 0.05) : 0)]; });
    var t = mesh(parent, tube(p3, r, 6, pts.length * 10), o.mat || 'cable'); t.castShadow = false;
    if (o.tape !== false) {
      for (var i = 0; i < pts.length - 1; i++) {
        var a = pts[i], b = pts[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        for (var s = 0.6; s < len - 0.2; s += o.tapeEvery || 1.4) {
          var u = s / len, x = a[0] + (b[0] - a[0]) * u, z = a[1] + (b[1] - a[1]) * u, ang = Math.atan2(b[0] - a[0], b[1] - a[1]);
          var tp = mesh(parent, rbox(0.05, 0.004, 0.3, 0.001, 1), o.tapeMat || 'tapeBlack', x, y + 2 * r + 0.001, z, 0, ang + Math.PI / 2, 0); tp.castShadow = false; tp.rotation.y = ang + Math.PI / 2;
        }
      }
    }
    return t;
  }
  // ---- a coil of cable lying flat: three loose loops (a helix squashed and wobbling)
  function coil(parent, x, y, z, R, r, o) {
    o = o || {};
    var pts = [], turns = o.turns || 4, n = turns * 14;
    for (var i = 0; i <= n; i++) {
      var a = i / 14 * Math.PI * 2, rad = R * (1 + 0.08 * Math.sin(a * 1.7 + i * 0.1) + rr(-0.02, 0.02));
      pts.push([x + Math.cos(a) * rad, y + r + (i / n) * r * 2.2 * turns * 0.45, z + Math.sin(a) * rad * 0.92]);
    }
    pts.push([x + R * 1.6, y + r, z + R * 0.4]); pts.push([x + R * 2.6, y + r, z + R * 0.2]);
    var m = mesh(parent, tube(pts, r, 6, n * 2), o.mat || 'cable');
    blob(parent, R * 2.2, R * 2.2, x, y, z, 0, 0.6);
    return m;
  }
  // ---- a work light: tripod, telescopic pole, a T-bar and two yellow halogen heads (lamp id given)
  function workLight(parent, id, x, y, z, ry, h, o) {
    o = o || {};
    var g = grp(parent, id, x, y, z, ry || 0);
    for (var i = 0; i < 3; i++) { var a = i * 2.094 + 0.3; mesh(g, barGeo([0, 0.45, 0], [Math.cos(a) * 0.42, 0.01, Math.sin(a) * 0.42], 0.012, 6), 'paintYellow'); mesh(g, sph(0.02, 6, 5), 'rubberBlack', Math.cos(a) * 0.42, 0.015, Math.sin(a) * 0.42); }
    mesh(g, cyl(0.022, 0.022, 0.5, 10), 'paintYellow', 0, 0.45, 0); mesh(g, cyl(0.016, 0.016, h - 0.6, 10), 'chrome', 0, 0.45 + (h - 0.6) / 2 + 0.25, 0);
    mesh(g, cyl(0.03, 0.03, 0.06, 10), 'blackSteel', 0, 0.72, 0);
    mesh(g, rbox(0.62, 0.03, 0.03, 0.008, 1), 'paintYellow', 0, h, 0);
    var lensMat = keep(new THREE.MeshBasicMaterial({ color: 0xfff2d6, toneMapped: false })), lens0 = null, heads = o.heads || 2;
    for (var k = 0; k < heads; k++) {
      var hx = heads === 1 ? 0 : (k ? 0.22 : -0.22);
      var hd = grp(g, 'head', hx, h + 0.12, 0); hd.rotation.x = o.tilt === undefined ? -0.35 : o.tilt;
      mesh(hd, rbox(0.26, 0.2, 0.1, 0.02, 2), 'paintYellow', 0, 0, 0);
      mesh(hd, rbox(0.2, 0.14, 0.012, 0.003, 1), 'chrome', 0, 0, 0.052);
      for (var f = 0; f < 5; f++) mesh(hd, rbox(0.006, 0.16, 0.03, 0.002, 1), 'blackSteel', -0.08 + f * 0.04, 0, -0.065);
      mesh(hd, barGeo([-0.14, -0.06, 0], [-0.14, -0.12, 0], 0.008, 5), 'blackSteel'); mesh(hd, barGeo([0.14, -0.06, 0], [0.14, -0.12, 0], 0.008, 5), 'blackSteel');
      var l = new THREE.Mesh(plane(0.19, 0.13), lensMat); l.position.z = 0.059; l.userData.lamp = true; hd.add(l); if (!lens0) lens0 = l;
      for (var gr = 0; gr < 4; gr++) mesh(hd, rbox(0.2, 0.005, 0.005, 0.001, 1), 'blackSteel', 0, -0.05 + gr * 0.033, 0.065);
    }
    mesh(g, tube([[0, h, -0.02], [0.05, h - 0.3, -0.05], [0.03, 0.6, -0.04], [0.2, 0.02, -0.3], [0.8, 0.01, -0.6]], 0.007, 5, 20), 'cable');
    blob(g, 0.9, 0.9, 0, 0, 0, 0, 0.6);
    var dir = new V3(0, Math.sin(o.tilt === undefined ? -0.35 : o.tilt), Math.cos(o.tilt === undefined ? -0.35 : o.tilt));
    var e = lamp(id, g, { mesh: lens0, channel: o.channel || null, kind: 'worklight', color: o.color || 0xfff0d0, level: o.level === undefined ? 1 : o.level,
      glow: 1.6, beam: o.beam === false ? null : { len: o.beamLen || 6, r: 2.0, r0: 0.18, dir: [0, 0, 1] }, beamA: 0.06,
      real: 'spot', lightI: o.lightI || 140, range: 16, angle: 0.75 });
    e.group = g; return e;
  }
  // ---- a garment rack on casters, hung with clothes (colours given), and a sign on top
  function garmentRack(parent, w, h, colours, o) {
    o = o || {};
    var g = grp(parent, o.name || 'rack');
    [-1, 1].forEach(function (s) {
      mesh(g, cyl(0.016, 0.016, h, 8), 'chrome', s * w / 2, h / 2 + 0.08, 0);
      mesh(g, cyl(0.016, 0.016, 0.5, 8), 'chrome', s * w / 2, 0.1, 0, Math.PI / 2);
      [-0.22, 0.22].forEach(function (cz) { mesh(g, cyl(0.035, 0.035, 0.03, 10), 'rubberBlack', s * w / 2, 0.04, cz, 0, 0, Math.PI / 2); });
    });
    mesh(g, cyl(0.014, 0.014, w, 8), 'chrome', 0, h + 0.08, 0, 0, 0, Math.PI / 2);
    // clothes: thin folded sheets in a shirt/coat outline, hung from wire hangers
    var n = colours.length;
    for (var i = 0; i < n; i++) {
      var cx = -w / 2 + 0.1 + (w - 0.2) * (i + 0.5) / n, len = rr(0.75, Math.min(1.15, h - 0.15)), wid = rr(0.42, 0.52);
      var key = 'garment' + (i % 5);
      var geo = cached(key + len.toFixed(1), function () {
        var pg = new THREE.PlaneGeometry(1, 1, 8, 10), Pp = pg.attributes.position;
        for (var k = 0; k < Pp.count; k++) {
          var px = Pp.getX(k), py = Pp.getY(k);                     // -0.5..0.5
          var shoulder = 1 - Math.max(0, py - 0.32) * 1.6;           // taper to the shoulders
          Pp.setX(k, px * shoulder * (1 + 0.12 * (0.5 - py)));
          Pp.setZ(k, Math.sin(px * 9 + py * 2) * 0.03 + Math.cos(px * 4) * 0.02);
        }
        pg.computeVertexNormals(); return pg;
      });
      var col = colours[i];
      var gm = std('garment ' + col, { color: col, roughness: 0.92, side: THREE.DoubleSide, normalMap: SETS.hessian ? setMaps('hessian').normalMap : null, normalScale: new THREE.Vector2(0.5, 0.5) });
      var cl = mesh(g, geo, gm, cx, h + 0.04 - len / 2, rr(-0.02, 0.02), 0, Math.PI / 2 + rr(-0.15, 0.15), 0, 1); cl.scale.set(wid, len, 1);
      mesh(g, torus(0.2, 0.004, 4, 16, Math.PI), 'chrome', cx, h + 0.0, 0, 0, Math.PI / 2, 0).scale.set(1, 0.3, 1);
    }
    if (o.sign) decal(g, w * 0.7, 0.2, words(o.sign, '#111', '#f6f4ec', FONT_BOLD, {}), 0, h + 0.25, 0.01, 0, 0, 0, { opaque: true, side: THREE.DoubleSide });
    blob(g, w + 0.2, 0.7, 0, 0, 0, 0, 0.6);
    return g;
  }
  // ---- a folding table (top, legs, a cloth of tape outlines)
  function foldingTable(parent, w, d, h, topMat) {
    var g = grp(parent, 'table');
    mesh(g, rbox(w, 0.04, d, 0.012, 1), topMat || 'woodBrown', 0, h, 0);
    mesh(g, rbox(w - 0.08, 0.05, d - 0.08, 0.005, 1), 'steelDark', 0, h - 0.045, 0);
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) { mesh(g, barGeo([c[0] * (w / 2 - 0.06), h - 0.05, c[1] * (d / 2 - 0.06)], [c[0] * (w / 2 - 0.1), 0.01, c[1] * (d / 2 - 0.02)], 0.013, 6), 'steelDark'); });
    blob(g, w, d, 0, 0, 0, 0, 0.55);
    return g;
  }
  // ---- a cardboard box: taped seams, a printed label, slightly bowed
  var CARD = null;
  function cardboard(parent, x, y, z, ry, w, h, d, label) {
    CARD = CARD || std('cardboard', { color: 0xffffff, roughness: 0.95, map: proc('cardboard', [256, 256], function (c, W, H) { c.fillStyle = '#b58a57'; c.fillRect(0, 0, W, H); for (var i = 0; i < 60; i++) { c.fillStyle = 'rgba(90,60,30,' + rr(0.02, 0.08) + ')'; c.fillRect(0, rr(0, H), W, rr(1, 3)); } grime(c, W, H, { n: 600, a: 0.08, rgb: '60,40,20', blots: 10 }); }).map });
    var g = grp(parent, 'box', x, y, z, ry);
    mesh(g, rbox(w, h, d, 0.008, 1), CARD, 0, h / 2, 0);
    mesh(g, rbox(0.06, 0.003, d + 0.004, 0.001, 1), 'plasticWhite', 0, h + 0.001, 0).material = std('packTape', { color: 0xc9a46a, roughness: 0.3, transparent: true, opacity: 0.8 });
    if (label) decal(g, w * 0.7, h * 0.3, words(label, '#222', null, FONT_STENCIL, { wearA: 0.6 }), 0, h * 0.55, d / 2 + 0.003, 0, 0, 0, { res: 300 });
    return g;
  }
  // ---- a speaker cabinet with a grille face (+z) and a horn; used for monitors, line arrays, subs
  function speakerBox(parent, w, h, d, o) {
    o = o || {};
    var g = grp(parent, o.name || 'speaker');
    mesh(g, rbox(w, h, d, 0.02, 2), 'tolex', 0, 0, 0);
    mesh(g, rbox(w - 0.03, h - 0.03, 0.02, 0.008, 1), 'perfGrille', 0, 0, d / 2);
    if (o.logo) decal(g, w * 0.3, h * 0.12, words(o.logo, '#d8d8d8', null, FONT_BOLD, { wear: false }), w * 0.28, -h * 0.38, d / 2 + 0.012, 0, 0, 0, { res: 300 });
    return g;
  }

  /* ================================================================ THE ONE TIMELINE (the 900 s interval)
     track(id, keys, o): keys are [t, x, y, z, rx, ry, rz] (seconds, the piece's parent frame, degrees) or
     {t, p, r, ...numbers} objects; between keys a smooth start-and-stop.  o.show [on, off]: seconds the piece exists on
     the timeline (outside it the piece is in a wing / flown out / folded away and hidden — check() proves it is never
     in sight when it appears or goes).  o.fn(T, piece, sample): extra per-piece work (scissors, unrolling...).
     o.who: crew ids; o.how: words.  Every track becomes an entry of api.movers. */
  var TRACKS = [];
  function mm(t) { if (typeof t === 'number') return t; var p = String(t).split(':'); return (+p[0]) * 60 + (+p[1]); }
  function smooth(u) { return u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u); }
  function lerp(a, b, u) { return a + (b - a) * u; }
  function K(t, p, r, extra) { var k = { t: mm(t), p: p.slice(), r: (r || [0, 0, 0]).slice() }; if (extra) for (var q in extra) k[q] = extra[q]; return k; }
  function normKey(k) { return Array.isArray(k) ? K(k[0], [k[1], k[2], k[3]], [k[4] || 0, k[5] || 0, k[6] || 0]) : (k.t = mm(k.t), k); }
  function track(id, keys, o) {
    o = o || {};
    var pc = api.pieces[id]; if (!pc) { warn('track for a missing piece ' + id); return null; }
    var tr = { id: id, pc: pc, keys: keys.map(normKey).sort(function (a, b) { return a.t - b.t; }), show: o.show ? [mm(o.show[0]), mm(o.show[1])] : null, fn: o.fn || null, who: o.who || [], how: o.how || '' };
    TRACKS.push(tr); pc.track = tr;
    api.movers.push({ id: id, piece: pc.group, who: tr.who, how: tr.how, window: [tr.keys[0].t, tr.keys[tr.keys.length - 1].t], show: tr.show,
      path: tr.keys.map(function (k) { return k.p.slice(); }) });
    return tr;
  }
  function sample(tr, T) {
    var ks = tr.keys, n = ks.length, out = { p: [0, 0, 0], r: [0, 0, 0] }, a = ks[0], b = ks[0], u = 0;
    if (T <= ks[0].t) a = b = ks[0];
    else if (T >= ks[n - 1].t) a = b = ks[n - 1];
    else for (var i = 0; i < n - 1; i++) if (T >= ks[i].t && T <= ks[i + 1].t) { a = ks[i]; b = ks[i + 1]; u = (b.t > a.t) ? smooth((T - a.t) / (b.t - a.t)) : 1; break; }
    for (var j = 0; j < 3; j++) { out.p[j] = lerp(a.p[j], b.p[j], u); out.r[j] = lerp(a.r[j], b.r[j], u); }
    for (var q in a) if (q !== 't' && q !== 'p' && q !== 'r' && typeof a[q] === 'number') out[q] = lerp(a[q], b[q] === undefined ? a[q] : b[q], u);
    return out;
  }
  var curT = 0;
  function applyT(T) {
    curT = T;
    for (var i = 0; i < TRACKS.length; i++) {
      var tr = TRACKS[i], g = tr.pc.group, s = sample(tr, T);
      g.position.set(s.p[0], s.p[1], s.p[2]); g.rotation.set(s.r[0] * DEG, s.r[1] * DEG, s.r[2] * DEG);
      g.visible = tr.show ? (T >= tr.show[0] && T < tr.show[1]) : true;
      if (tr.fn) tr.fn(T, tr.pc, s);
    }
    for (var k = 0; k < TIMED.length; k++) TIMED[k](T);
  }
  var TIMED = [];                                           // functions of T for things that are not pieces (lamp warm-ups)
  function atT(fn) { TIMED.push(fn); }
  // the wings and the flies, in the set frame: where struck pieces go and new ones come from
  var WING_SL = [11.5, 0.2], WING_SR = [-14.5, -6.0], FLY = 13.5;
  var TICKS = []; function onTick(fn) { TICKS.push(fn); }

  /* ================================================================ ACT ONE: the back of the concert stage (set frame) */

  // ---- the concert stage's deck: three sections of aluminium-framed staging, holes for the platforms, seen from below.
  //      Each section flies out in the interval (hooked to a batten), cable drapes and its clamp lights with it.
  var DECK_TOP = 2.8, DECK_T = 0.1;
  var deckSecs = [[-4.2, 'deck-sr'], [0, 'deck-c'], [4.2, 'deck-sl']];
  deckSecs.forEach(function (d, i) {
    var pc = piece(d[1], P(d[0], 0, -3.5), null), g = pc.group;
    var x0 = -2.1, x1 = 2.1, hole = 1.3;                                       // section 4.2 x 3.2; platform hole 2.6 x 2.2
    function slab(xa, xb, za, zb) {
      var w = xb - xa, dd = zb - za; if (w < 0.01 || dd < 0.01) return;
      mesh(g, rbox(w, 0.025, dd, 0.004, 1), 'planksBlack', (xa + xb) / 2, DECK_TOP - 0.0125, (za + zb) / 2);        // the black top
      mesh(g, rbox(w, 0.018, dd, 0.003, 1), 'ply', (xa + xb) / 2, DECK_TOP - 0.035, (za + zb) / 2);                // the ply skin
    }
    slab(x0, x1, -1.6, -1.1); slab(x0, x1, 1.1, 1.6); slab(x0, -hole, -1.1, 1.1); slab(hole, x1, -1.1, 1.1);
    // the frame under it: perimeter channels and cross members (aluminium), every 1.05 m
    var fy = DECK_TOP - 0.085;
    [-1.6, -1.1, 1.1, 1.6].forEach(function (z) { mesh(g, rbox(4.2, 0.1, 0.05, 0.006, 1), 'alu', 0, fy, z); });
    [x0, -hole, hole, x1, -1.7, 1.7].forEach(function (x) { mesh(g, rbox(0.05, 0.1, 3.2, 0.006, 1), 'alu', x, fy, 0); });
    // a velour skirt on the far (upstage) edge: the concert's audience would see its front; we see its back
    var sk = mesh(g, plane(4.22, DECK_TOP - 0.12, 14, 1), 'velourBlack', 0, (DECK_TOP - 0.12) / 2, -1.62, 0, Math.PI, 0);
    (function () { var Pp = sk.geometry; })();
    // cables draped off the deck's near edge, cable-tied to the frame
    for (var k = 0; k < 3; k++) {
      var cx = x0 + 0.5 + k * 1.4 + rr(-0.2, 0.2), sag = rr(0.6, 1.4);
      mesh(g, tube(sagPts([cx, fy, 1.62], [cx + rr(0.4, 1.0), fy, 1.62], sag, 10), 0.011 + rnd() * 0.006, 6, 20), 'cable');
      mesh(g, tube([[cx + 0.2, fy, 1.62], [cx + 0.25, fy - 0.8, 1.65], [cx + 0.3, 1.2, 1.7], [cx + 0.6, 0.5, 1.9], [cx + 0.9, 0.012, 2.4]], 0.012, 6, 24), 'cable');
    }
    // a caged work lamp clamped under the deck (the act's only light up there)
    var lx = i === 1 ? -1.75 : 0.9 * (i ? 1 : -1);
    mesh(g, cyl(0.012, 0.012, 0.25, 6, true), 'blackSteel', lx, fy - 0.17, 0.2);
    mesh(g, lathe('cageLamp', [[0.02, 0], [0.09, -0.02], [0.11, -0.1], [0.08, -0.16], [0, -0.17]], 12), 'paintYellow', lx, fy - 0.27, 0.2);
    for (var c = 0; c < 6; c++) mesh(g, barGeo([lx, fy - 0.3, 0.2], [lx + Math.cos(c) * 0.1, fy - 0.44, 0.2 + Math.sin(c) * 0.1], 0.004, 4), 'blackSteel');
    var bulb = mesh(g, sph(0.045, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffe0a0, toneMapped: false }), lx, fy - 0.42, 0.2);
    lamp('scaffold-lamp-' + (i + 1), g, { mesh: bulb, kind: 'worklight', color: 0xffd9a0, level: 0.85, glow: 1.1, real: 'point', lightI: 9, range: 7 });
    track(d[1], [[0, d[0], 0, -3.5], [mm('3:00') + i * 12, d[0], 0, -3.5], [mm('4:00') + i * 12, d[0], FLY, -3.5]],
      { who: ['fly-1', 'fly-2'], how: 'hooked to a batten and flown out (the scaffold under it struck after)' });
  });

  // ---- the scaffold: standards, ledgers, transoms and braces, each tube its own piece so the crew can strike it
  //      tube by tube to a pile in the stage-right wing (nothing pops: every tube is carried)
  var SCAF = [], SCAF_PILE = 0;
  function scafTube(id, a, b, o) {
    o = o || {};
    var mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
    var pc = piece(id, P(mid[0], mid[1], mid[2]), null), g = pc.group;
    mesh(g, barGeo([a[0] - mid[0], a[1] - mid[1], a[2] - mid[2]], [b[0] - mid[0], b[1] - mid[1], b[2] - mid[2]], 0.024, 10), 'galv');
    // couplers at its ends (and a base plate and jack under a standard)
    [a, b].forEach(function (e) { mesh(g, rbox(0.085, 0.085, 0.085, 0.012, 1), 'steelDark', e[0] - mid[0], e[1] - mid[1], e[2] - mid[2]); });
    if (o.base) { mesh(g, rbox(0.15, 0.008, 0.15, 0.002, 1), 'steelDark', a[0] - mid[0], 0.004 - mid[1], a[2] - mid[2]); mesh(g, rbox(0.22, 0.038, 0.6, 0.004, 1), 'woodWorn', a[0] - mid[0], 0.019 - mid[1], a[2] - mid[2]); blob(g, 0.4, 0.7, a[0] - mid[0], -mid[1], a[2] - mid[2], 0, 0.6); }
    var len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    SCAF.push({ id: id, mid: mid, a: a, b: b, len: len, order: o.order || 0 });
    return pc;
  }
  var PX = [-6.2, -2.0, 2.0, 6.2], PZ = [-2.0, -5.0], n = 0;
  PX.forEach(function (x) { PZ.forEach(function (z) { scafTube('scaf-post-' + (++n), [x, 0.04, z], [x, DECK_TOP - 0.13, z], { base: true, order: 3 }); }); });
  [[-2.0, 1.4], [-2.0, 2.62], [-5.0, 2.62], [-5.0, 1.4]].forEach(function (l, i) {
    scafTube('scaf-ledger-' + (i + 1) + 'a', [-6.25, l[1], l[0]], [0, l[1], l[0]], { order: 2 });
    scafTube('scaf-ledger-' + (i + 1) + 'b', [0, l[1], l[0]], [6.25, l[1], l[0]], { order: 2 });
  });
  PX.forEach(function (x, i) { scafTube('scaf-transom-' + (i + 1), [x, 2.62, -1.95], [x, 2.62, -5.05], { order: 1 }); });
  scafTube('scaf-brace-1', [-6.2, 0.15, -5.0], [-2.0, 2.55, -5.0], { order: 0 }); scafTube('scaf-brace-2', [6.2, 0.15, -5.0], [2.0, 2.55, -5.0], { order: 0 });
  scafTube('scaf-brace-3', [-6.2, 0.15, -2.0], [-6.2, 2.55, -5.0], { order: 0 }); scafTube('scaf-brace-4', [6.2, 0.15, -2.0], [6.2, 2.55, -5.0], { order: 0 });
  scafTube('scaf-brace-5', [-2.0, 0.15, -5.0], [2.0, 2.55, -5.0], { order: 0 });
  // the strike: braces first, then transoms, ledgers, standards; each carried at shoulder height along the upstage lane
  // to the stage-right wing and laid on a pile there
  SCAF.sort(function (p, q) { return p.order - q.order; }).forEach(function (s, i) {
    var t0 = mm('4:30') + i * 6.5, horiz = Math.abs(s.a[1] - s.b[1]) < 0.3;
    var ang = Math.atan2(s.b[1] - s.a[1], Math.hypot(s.b[0] - s.a[0], s.b[2] - s.a[2])) / DEG;           // its slope
    var yaw = Math.atan2(-(s.b[2] - s.a[2]), s.b[0] - s.a[0]) / DEG;                                       // its heading
    var pileX = -11.4 - s.len / 2 - (i % 2) * 0.4, pileY = 0.03 + Math.floor(i / 2) * 0.05, pileZ = -4.6 - (i % 3) * 0.12;
    var pc = api.pieces[s.id];
    // the tube is built along its own axis, so keys turn the whole piece: first unclamp in place (hold), then lay it level
    // and carry it, then set it on the pile pointing along x
    pc.group.userData.axis = [ang, yaw];
    track(s.id, [
      K(0, s.mid, [0, 0, 0]),
      K(t0, s.mid, [0, 0, 0]),
      K(t0 + 6, [s.mid[0], Math.max(1.2, Math.min(s.mid[1], 1.6)), s.mid[2]], horiz ? [0, 0, 0] : rotToFlat(s)),
      K(t0 + 15, [s.mid[0], 1.3, -6.3], flatAlongX(s)),
      K(t0 + 45, [pileX, 1.3, -6.3], flatAlongX(s)),
      K(t0 + 50, [pileX, pileY + 0.024, pileZ], flatAlongX(s)),
    ], { who: ['carp', 'deck-1', 'deck-2', 'deck-3', 'deck-4'], how: 'unclamped, lifted off, carried along the upstage lane and laid on the pile in the stage-right wing' });
  });
  // rotations (degrees, XYZ) that lay a tube level: a tube from a to b, pivoting about its middle
  function tubeQuat(s) { var d = new V3(s.b[0] - s.a[0], s.b[1] - s.a[1], s.b[2] - s.a[2]).normalize(); return d; }
  function rotToFlat(s) {                                                    // keep its heading, lose its slope
    var d = tubeQuat(s), flat = new V3(d.x, 0, d.z); if (flat.lengthSq() < 1e-4) flat.set(1, 0, 0); flat.normalize();
    var q = new Q().setFromUnitVectors(d, flat), e = new THREE.Euler().setFromQuaternion(q, 'XYZ'); return [e.x / DEG, e.y / DEG, e.z / DEG];
  }
  function flatAlongX(s) {
    var d = tubeQuat(s), q = new Q().setFromUnitVectors(d, new V3(d.x >= 0 ? 1 : -1, 0, 0)), e = new THREE.Euler().setFromQuaternion(q, 'XYZ'); return [e.x / DEG, e.y / DEG, e.z / DEG];
  }

  // ---- the three rising platforms (physical: stage-left, centre, stage-right in Act One's places).  Seen from below in
  //      Act One (flush in the deck at 2.8), lowered on their scissors and rolled 2.9 m downstage for Act Two.
  //      Names follow the acts: in Act Two the one on the set's +x is "plat-sl" (the stage turned round, so they swap).
  var PLATS = {};
  function platform(phys, x, top1, top2, a2name) {
    var pc = piece(phys, P(x, 0, -3.5), P(x, 0, -0.6)), g = pc.group;
    // the moving top: a 2.6 x 2.2 deck on a steel frame; black top; a skirt of black velour in Act Two
    var topG = grp(g, 'top'); topG.userData.live = true;
    mesh(topG, rbox(2.6, 0.025, 2.2, 0.006, 1), 'carpetBlack', 0, -0.0125, 0);
    mesh(topG, rbox(2.6, 0.02, 2.2, 0.004, 1), 'ply', 0, -0.035, 0);
    [-1.07, 1.07].forEach(function (z) { mesh(topG, rbox(2.6, 0.16, 0.06, 0.01, 1), 'steelDark', 0, -0.12, z); });
    [-1.27, 0, 1.27].forEach(function (xx) { mesh(topG, rbox(0.06, 0.16, 2.2, 0.01, 1), 'steelDark', xx, -0.12, 0); });
    mesh(topG, rbox(2.62, 0.035, 0.02, 0.005, 1), 'paintWhite', 0, -0.02, 1.105);                 // the white nosing tape
    decal(topG, 1.2, 0.09, words('SWL 750 KG · ' + phys.toUpperCase(), '#e2b21c', null, FONT_STENCIL, {}), 0.5, -0.12, 1.102, 0, 0, 0, { res: 400 });
    var bottom = grp(g, 'base'); bottom.userData.live = false;
    mesh(g, rbox(1.6, 0.18, 1.4, 0.02, 1), 'steelDark', 0, 0.09, 0);                               // the gear's base
    mesh(g, rbox(0.4, 0.22, 0.3, 0.02, 1), 'paintYellow', 0.5, 0.29, 0.4);                           // the motor
    mesh(g, cyl(0.06, 0.06, 0.4, 12), 'chrome', -0.45, 0.3, -0.3, 0, 0, Math.PI / 2);
    blob(g, 2.6, 2.2, 0, 0, 0, 0, 0.7);
    // the scissors: two pairs of arms either side, three stages, recomputed for the top's height
    var arms = [], ARM = 1.6, armIM = new THREE.InstancedMesh(rbox(0.05, 0.09, ARM, 0.01, 1), mat('paintYellow'), 12), armD = new THREE.Object3D();
    armIM.userData.live = true; armIM.castShadow = SHADOWS; g.add(armIM);
    for (var st = 0; st < 3; st++) for (var side = -1; side <= 1; side += 2) for (var k = 0; k < 2; k++) arms.push({ g: armD, st: st, side: side, k: k, i: arms.length });
    var pins = [];
    var pin = mesh(g, cyl(0.04, 0.04, 0.7, 12), 'paintRed', 0.0, 0.5, 0.0, 0, 0, Math.PI / 2); pin.userData.live = true;
    var skirt = mesh(topG, plane(2.6, 1, 20, 1), 'velourBlack', 0, -0.5, 1.12); skirt.castShadow = false;
    // LED nosing along its three show edges (Act Two): a strip of light that makes its height read from the back of the house
    var edgeMat = keep(new THREE.MeshBasicMaterial({ color: 0x4fd8ff, toneMapped: false }));
    [[0, 1.112, 2.6, 0], [-1.302, 0, 2.2, 1], [1.302, 0, 2.2, 1]].forEach(function (q) { var st = mesh(topG, rbox(q[3] ? 0.012 : q[2], 0.03, q[3] ? q[2] : 0.012, 0, 0), edgeMat, q[0], -0.03, q[1]); st.userData.lamp = true; st.castShadow = false; });
    var edgeLamp = lamp(phys + '-edge', topG, { mesh: topG.children[topG.children.length - 1], kind: 'led', color: 0x4fd8ff, level: 0 });
    edgeLamp.mesh.material = edgeMat; atT(function (T) { edgeLamp.set(null, smooth((T - mm('12:30')) / 20)); });
    function setTop(h) {
      h = Math.max(0.35, h); topG.position.y = h;
      var span = Math.max(0.12, h - 0.2 - 0.2), stageH = span / 3, ang = Math.asin(Math.min(0.999, stageH / ARM)), foot = ARM * Math.cos(ang);
      arms.forEach(function (a) {
        armD.position.set(a.side * 0.72, 0.2 + stageH * (a.st + 0.5), 0); armD.rotation.set(a.k ? ang : -ang, 0, 0); armD.updateMatrix(); armIM.setMatrixAt(a.i, armD.matrix);
      });
      armIM.instanceMatrix.needsUpdate = true;
      pin.position.set(0.62, 0.2 + stageH * 0.5, 0);
      var sh = (h > 1.35 ? 0.28 : Math.min(h - 0.06, 1.2)) * (pc.skirtU === undefined ? 1 : pc.skirtU);               // the skirt reaches the floor in Act Two
      skirt.scale.set(1, Math.max(0.001, sh), 1); skirt.position.y = -sh / 2 - 0.04; skirt.visible = sh > 0.002;
      pc.top = h;
    }
    pc.setTop = setTop; setTop(top1);
    PLATS[phys] = pc; pc.a2name = a2name; pc.top1 = top1; pc.top2 = top2;
    // the interval: the skirt goes on once it is down (velcro, by hand); lower, then roll straight downstage
    pc.skirtOn = false;
    track(phys, [K(0, [x, 0, -3.5], [0, 0, 0], { top: top1 }), K(mm('3:05'), [x, 0, -3.5], [0, 0, 0], { top: top1 }), K(mm('3:50'), [x, 0, -3.5], [0, 0, 0], { top: top2 }),
      K(mm('3:55'), [x, 0, -3.5], [0, 0, 0], { top: top2 }), K(mm('5:00'), [x, 0, -0.6], [0, 0, 0], { top: top2 })],
      { who: ['carp', 'deck-1', 'deck-2'], how: 'lowered on its scissor gear to its Act Two height, then rolled 2.9 m straight downstage out of its bay',
        fn: function (T, p, s) { p.skirtU = smooth((T - mm('10:00')) / 12); if (!p.override) setTop(s.top); else setTop(p.top); } });
    return pc;
  }
  platform('plat-a1-sl', 4.1, 2.8, 0.6, 'plat-sr');           // Act One's stage-left platform is stage right... no: see map
  platform('plat-a1-c', 0, 2.8, 0.9, 'plat-c');
  platform('plat-a1-sr', -4.1, 2.8, 0.6, 'plat-sl');
  // the names the show uses: Act One plat-sr is at x 4.1 (a1), Act Two plat-sr is at x -4.1 (a2).  In Act One no platform
  // moves; in Act Two the physical one standing at a2's place answers to that name.
  var PLAT_NAMES = { a1: { 'plat-sr': 'plat-a1-sl', 'plat-c': 'plat-a1-c', 'plat-sl': 'plat-a1-sr' }, a2: { 'plat-sr': 'plat-a1-sr', 'plat-c': 'plat-a1-c', 'plat-sl': 'plat-a1-sl' } };

  // ---- the amplifier wall: ten 2 x 4x12 stacks with heads.  Act One on the concert deck, plywood backs to us;
  //      Act Two on the ice, grilles to the house.  Flown out and in on two battens in the interval, turned while out.
  var GRILLE = std('grilleFace', { color: 0xffffff, roughness: 0.9, map: proc('grilleFace', [256, 232], function (c, W, H) {
    c.fillStyle = '#1b1a1c'; c.fillRect(0, 0, W, H);
    for (var y = 0; y < H; y += 2) { c.fillStyle = 'rgba(255,255,255,' + (y % 4 ? 0.03 : 0.06) + ')'; c.fillRect(0, y, W, 1); }
    for (var x = 0; x < W; x += 2) { c.fillStyle = 'rgba(0,0,0,0.12)'; c.fillRect(x, 0, 1, H); }
    [[0.27, 0.28], [0.73, 0.28], [0.27, 0.72], [0.73, 0.72]].forEach(function (p) { var gr = c.createRadialGradient(p[0] * W, p[1] * H, 4, p[0] * W, p[1] * H, W * 0.21); gr.addColorStop(0, 'rgba(0,0,0,0.25)'); gr.addColorStop(0.75, 'rgba(0,0,0,0.35)'); gr.addColorStop(0.85, 'rgba(255,255,255,0.05)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, W, H); });
    c.strokeStyle = '#d8d0b8'; c.lineWidth = 4; c.strokeRect(3, 3, W - 6, H - 6);
    c.fillStyle = '#d8d0b8'; c.font = 'italic bold 22px "Brush Script MT", "Segoe Script", cursive'; c.textAlign = 'center'; c.fillText('Thunderhead', W * 0.72, H * 0.93);
  }).map });
  GRILLE.map.wrapS = GRILLE.map.wrapT = THREE.ClampToEdgeWrapping;
  function ampStack(parent) {
    var g = grp(parent, 'amp');
    [0, 1].forEach(function (k) {
      var y = 0.47 + k * 0.92;
      mesh(g, rbox(0.98, 0.9, 0.6, 0.03, 1), 'tolex', 0, y - 1.1, 0);
      mesh(g, rbox(0.9, 0.82, 0.02, 0.01, 1), basic('grilleCloth', { color: 0x0c0c0e }), 0, y - 1.1, 0.295);
      var gf = mesh(g, plane(0.9, 0.82), GRILLE, 0, y - 1.1, 0.307); gf.castShadow = false;
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) { mesh(g, rbox(0.07, 0.07, 0.07, 0.015, 1), 'chrome', c[0] * 0.46, y - 1.1 + c[1] * 0.42, 0.27); mesh(g, rbox(0.07, 0.07, 0.07, 0.015, 1), 'chrome', c[0] * 0.46, y - 1.1 + c[1] * 0.42, -0.27); });
      [-1, 1].forEach(function (s) { mesh(g, rbox(0.02, 0.04, 0.2, 0.01, 1), 'blackSteel', s * 0.5, y - 1.1 + 0.25, 0); });
      mesh(g, rbox(0.86, 0.78, 0.012, 0.004, 1), 'ampBack', 0, y - 1.1, -0.301);
      for (var vh = 0; vh < 3; vh++) mesh(g, rbox(0.18, 0.035, 0.006, 0.01, 1), 'black', -0.2 + vh * 0.2, y - 1.1 + 0.3, -0.309);
      decal(g, 0.3, 0.1, words(pick(['8 OHM', '4 OHM', 'L', 'R', 'SPARE']), 'rgba(250,250,240,0.9)', '#c8201e', FONT_NARROW, {}), -0.22, y - 1.1 - 0.28, -0.309, 0, Math.PI, 0, { res: 300 });                     // the back panel (plywood)
      mesh(g, rbox(0.14, 0.08, 0.01, 0.003, 1), 'chrome', 0.3, y - 1.1 - 0.3, -0.31);             // the jack plate
    });
    // the head
    mesh(g, rbox(0.98, 0.3, 0.45, 0.025, 2), 'tolex', 0, 0.95, -0.05);
    mesh(g, rbox(0.9, 0.14, 0.01, 0.003, 1), 'brass', 0, 0.93, 0.176);
    for (var i = 0; i < 8; i++) mesh(g, cyl(0.018, 0.018, 0.025, 6), 'paintBlack', -0.35 + i * 0.09, 0.93, 0.19, Math.PI / 2);
    mesh(g, sph(0.012, 8, 6), basic('ampJewel', { color: 0xff2a10, toneMapped: false }), 0.41, 0.93, 0.185);
    mesh(g, rbox(0.3, 0.03, 0.04, 0.01, 1), 'blackSteel', 0, 1.115, -0.05);
    decal(g, 0.36, 0.08, words('THUNDERHEAD', '#d9d2c0', null, '"Brush Script MT", "Segoe Script", cursive', { weight: 'italic bold', wear: false }), 0, 0.33, 0.315, 0, 0, 0, { res: 500 });
    blob(g, 1.0, 0.65, 0, -1.1, 0, 0, 0.6);
    return g;
  }
  for (var ai = 0; ai < 10; ai++) {
    var ax1 = 4.5 - ai, id = 'amp-' + String(ai + 1).padStart(2, '0');
    var apc = piece(id, P(ax1, 4.02, -2.35, 0, 180, 0), P(-ax1, 1.1, -4.6)), ag = apc.group;
    ampStack(ag);
    var tOut = mm('1:30') + ai * 5, tIn = mm('7:00') + ai * 7;
    track(id, [[0, ax1, 4.02, -2.35, 0, 180, 0], [tOut, ax1, 4.02, -2.35, 0, 180, 0], [tOut + 45, ax1, FLY, -2.35, 0, 180, 0],
      [mm('4:30'), ax1, FLY, -2.35, 0, 180, 0], [mm('5:10'), -ax1, FLY, -4.6, 0, 0, 0], [tIn, -ax1, FLY, -4.6, 0, 0, 0], [tIn + 55, -ax1, 1.1, -4.6, 0, 0, 0]],
      { who: ['fly-1', 'fly-2'], how: 'hooked to a batten (linesets 14 and 16), flown out off the concert deck, turned and travelled while out, flown in on the ice facing the house' });
    // the flying lines that carry it (only while it is off its feet)
    (function (g, t0, t1) {
      var lines = grp(g, 'lines'); lines.userData.live = true;
      [-0.35, 0.35].forEach(function (lx) { mesh(lines, cyl(0.005, 0.005, 14, 4, true), 'blackSteel', lx, 1.1 + 7, 0); mesh(lines, rbox(0.06, 0.05, 0.04, 0.01, 1), 'blackSteel', lx, 1.12, 0); });
      // the lines run down from the flies before the pick-up and back up after the landing (never popping in)
      lines.visible = false; atT(function (T) { var s = Math.min(smooth((T - (t0 - 14)) / 12), 1 - smooth((T - (t1 + 57)) / 12)); lines.visible = s > 0.002; lines.scale.y = Math.max(0.001, s); lines.position.y = (1 - s) * 15.1; });
    })(ag, tOut, tIn);
  }
  // the stencil across the backs (Act One): drawn once over all ten
  (function () {
    var pc = piece('amp-stencil', P(0, 3.55, -2.035), null), g = pc.group;
    decal(g, 9.4, 0.42, words('WINTER THUNDER TOUR  ·  TRUCK 31  ·  THIS SIDE AWAY FROM AUDIENCE', 'rgba(20,20,22,0.85)', null, FONT_STENCIL, { fill: 0.9, wearA: 1.5 }), 0, 0, 0, 0, 0, 0, { res: 220 });
    // it is paint on the amps' backs, so it travels with them: it rises with the first amp
    track('amp-stencil', [[0, 0, 3.55, -2.035, 0, 0, 0], [mm('1:30'), 0, 3.55, -2.035, 0, 0, 0], [mm('1:30') + 45, 0, 3.55 + FLY - 4.02, -2.035, 0, 0, 0]],
      { show: [0, mm('3:00')], who: ['fly-1'], how: 'paint on the backs: flies out with them' });
  })();

  // ---- the welcome banner: printed vinyl on a pipe.  Act One hung facing away (we read it backwards, paler);
  //      Act Two flown in over the amps the right way round.
  (function () {
    var pc = piece('banner', P(0, 5.2, -1.95, 0, 180, 0), P(0, 3.9, -4.95)), g = pc.group;
    var W = 9.5, H = 1.0, geo = new THREE.PlaneGeometry(W, H, 60, 6), Pp = geo.attributes.position;
    for (var i = 0; i < Pp.count; i++) {
      var x = Pp.getX(i), y = Pp.getY(i), u = (x + W / 2) / W, top = (y + H / 2) / H;
      var grom = Math.abs(Math.sin(u * Math.PI * 9));                                 // sag between the ties
      Pp.setY(i, y - (1 - grom) * 0.03 * top);
      Pp.setZ(i, Math.sin(u * 37.0) * 0.012 + Math.sin(u * 9 + 1) * 0.03 * (1 - top * 0.5));
    }
    geo.computeVertexNormals(); keep(geo);
    var paintFront = function (x, w, h) {
      x.fillStyle = '#ece6d2'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#2a5db0'; x.fillRect(0, 0, w, h * 0.12); x.fillRect(0, h * 0.88, w, h * 0.12);
      x.fillStyle = '#c22a22'; fitText(x, 'MOOSE ELBOW WELCOMES', w * 0.245, h * 0.5, w * 0.41, h * 0.46, FONT_BOLD);
      x.fillStyle = '#2a5db0'; fitText(x, 'THE TRANS-SASKATCHEWAN ORCHESTRA!', w * 0.735, h * 0.5, w * 0.49, h * 0.46, FONT_BOLD);
      x.fillStyle = '#ffffff'; for (var k = 0; k <= 9; k++) { x.beginPath(); x.arc(k * w / 9 + (k === 0 ? 10 : k === 9 ? -10 : 0), h * 0.06, 5, 0, 7); x.fill(); }
      wear(x, w, h, 0.5);
    };
    var front = decalMat(W, H, paintFront, { opaque: true, res: 110 }); front.side = THREE.FrontSide; front.polygonOffset = false;
    var back = std('banner back', { map: front.map, color: 0x9a968c, roughness: 0.8, side: THREE.BackSide });
    mesh(g, geo, front, 0, 0, 0); mesh(g, geo, back, 0, 0, 0);
    mesh(g, cyl(0.024, 0.024, 10.2, 10), 'blackSteel', 0, 0.62, 0, 0, 0, Math.PI / 2);                 // its pipe
    for (var k = 0; k <= 9; k++) mesh(g, tube([[-W / 2 + k * W / 9, 0.48, 0], [-W / 2 + k * W / 9, 0.6, 0.02]], 0.004, 4, 3), 'cable');
    [-4.2, 4.2].forEach(function (lx) { mesh(g, cyl(0.004, 0.004, 14, 4, true), 'blackSteel', lx, 7.6, 0); });
    track('banner', [[0, 0, 5.2, -1.95, 0, 180, 0], [mm('1:20'), 0, 5.2, -1.95, 0, 180, 0], [mm('2:20'), 0, FLY, -1.95, 0, 180, 0],
      [mm('4:30'), 0, FLY, -1.95, 0, 180, 0], [mm('4:50'), 0, FLY, -4.95, 0, 0, 0], [mm('8:40'), 0, FLY, -4.95, 0, 0, 0], [mm('9:30'), 0, 3.9, -4.95, 0, 0, 0]],
      { who: ['fly-1', 'fly-2'], how: 'flown out on its pipe, turned round while out, flown in over the amplifiers the right way round' });
  })();

  // ---- the loading dock: a 4.9 m wall across stage right, a roll-up door, the night outside.  Flown out in the interval.
  var DOCK = { u: 0, plow: 1 };
  (function () {
    var pc = piece('dock', P(-7.9, 0, 0.5, 0, 58.2, 0), null), g = pc.group;
    var WH = 7.0;
    // the wall: painted block, a grey lower band, a yellow stripe at the door
    [-1, 1].forEach(function (s) { mesh(g, rbox(0.85, WH, 0.3, 0.01, 1), 'block', s * 2.025, WH / 2, 0); });
    mesh(g, rbox(3.2, WH - 3.3, 0.3, 0.01, 1), 'block', 0, 3.3 + (WH - 3.3) / 2, 0);
    [-1, 1].forEach(function (s) { mesh(g, rbox(0.86, 1.2, 0.02, 0.005, 1), 'paintGrey', s * 2.025, 0.6, 0.155); });
    mesh(g, rbox(3.3, 0.12, 0.34, 0.02, 1), 'steelDark', 0, 3.26, 0);                                   // the steel header
    [-1, 1].forEach(function (s) {
      mesh(g, rbox(0.1, 3.3, 0.34, 0.01, 1), 'steelDark', s * 1.65, 1.65, 0);                           // the jambs' channels
      // yellow bollards in front of each jamb, and the stripes on the jamb
      mesh(g, lathe('bollard', [[0, 0], [0.11, 0], [0.11, 1.0], [0.09, 1.08], [0, 1.1]], 16), 'paintYellow', s * 1.85, 0, 0.45);
      decal(g, 0.4, 1.2, function (x, w, h) { x.fillStyle = '#e2b21c'; x.fillRect(0, 0, w, h); x.fillStyle = '#111'; for (var i = -4; i < 10; i++) { x.beginPath(); x.moveTo(0, i * 28); x.lineTo(w, i * 28 + 30); x.lineTo(w, i * 28 + 44); x.lineTo(0, i * 28 + 14); x.fill(); } wear(x, w, h, 1.2); }, s * 1.85, 0.62, 0.161, 0, 0, 0, { opaque: true, res: 120 });
    });
    decal(g, 2.6, 0.3, words('LOADING DOCK · KEEP CLEAR', '#17181b', '#e2b21c', FONT_BOLD, {}), 0, 3.75, 0.156, 0, 0, 0, { opaque: true });
    decal(g, 0.8, 0.5, words('NO\nPARKING', '#c22a22', '#f6f4ec', FONT_BOLD, {}), 1.95, 2.0, 0.156, 0, 0, 0, { opaque: true });
    // the roll-up door: ribbed slats (the shutter set) behind the wall's face; rolls up into the wall above
    var door = grp(g, 'dock-door', 0, 0, -0.12); door.userData.live = true;
    var slats = new THREE.Group(); door.add(slats);
    for (var i = 0; i < 24; i++) mesh(slats, rbox(3.24, 0.14, 0.035, 0.012, 2), 'shutter', 0, 0.07 + i * 0.14, 0);
    mesh(slats, rbox(3.24, 0.06, 0.06, 0.02, 1), 'steelDark', 0, 0.03, 0.01); mesh(slats, rbox(0.25, 0.04, 0.06, 0.01, 1), 'chrome', 0, 0.45, 0.04);
    door.position.y = 0;
    pc.door = door;
    // outside: a snowy lot, a deep blue night, the tour truck's front with its headlights; the plow's back end
    var out = grp(g, 'outside', 0, 0, 0);
    var snowM = std('snowLot', { color: 0xe6edf3, roughness: 0.85 }, 'snow');
    mesh(out, plane(4.6, 3.0), snowM, 0, 0.015, -1.6, -Math.PI / 2);
    var night = decalMat(4.9, 4.4, function (x, w, h) {
      var gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#02040c'); gr.addColorStop(0.7, '#0a1530'); gr.addColorStop(1, '#16224a'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
      for (var k = 0; k < 120; k++) { x.fillStyle = 'rgba(255,255,255,' + rr(0.05, 0.4) + ')'; x.fillRect(rr(0, w), rr(0, h * 0.6), 1.2, 1.2); }
      x.fillStyle = '#0c1020'; x.fillRect(0, h * 0.72, w, h * 0.28);
      x.fillStyle = 'rgba(255,190,90,0.7)'; x.fillRect(w * 0.12, h * 0.6, 4, 4); x.fillRect(w * 0.8, h * 0.62, 3, 3);   // far town lights
    }, { basic: true, opaque: true, res: 100 });
    mesh(out, plane(4.9, 4.4), night, 0, 2.2, -2.75);
    // the truck front: cab, grille, bumper, headlights (practical 103)
    var tr = grp(out, 'truck', 0, 0, -2.45);
    mesh(tr, rbox(2.5, 1.6, 0.3, 0.06, 2), 'paintWhite', 0, 1.55, -0.1);
    mesh(tr, rbox(1.3, 0.9, 0.06, 0.02, 1), 'chrome', 0, 1.05, 0.06);
    for (var gi = 0; gi < 7; gi++) mesh(tr, rbox(1.2, 0.03, 0.04, 0.008, 1), 'steelDark', 0, 0.68 + gi * 0.11, 0.09);
    mesh(tr, rbox(2.5, 0.25, 0.25, 0.04, 2), 'chrome', 0, 0.42, 0.1);
    mesh(tr, rbox(2.3, 0.8, 0.05, 0.02, 1), 'glass', 0, 2.65, -0.1);
    var hl = [];
    [-0.7, 0.7].forEach(function (lx, k) {
      mesh(tr, rbox(0.34, 0.22, 0.06, 0.03, 2), 'chrome', lx, 1.0, 0.1);
      hl.push(lamp('dock-headlight-' + (k + 1), tr, { channel: 103, kind: 'headlight', color: 0xf4f6ff, shape: 'disc', scale: [0.13, 0.08, 1], x: lx, y: 1.0, z: 0.135, glow: 2.4, level: 1,
        beam: { len: 9, r: 2.2, r0: 0.12, dir: [0, -0.06, 1] }, beamA: 0.1, real: k === 0 ? 'spot' : null, lightI: 200, range: 18, angle: 0.5 }));
    });
    // the plow's back end, its hazard lights
    var plow = grp(out, 'dock-plow', 0.9, 0, -1.7); plow.userData.live = true;
    mesh(plow, rbox(2.2, 1.4, 0.5, 0.05, 2), 'plowOrange', 0, 1.0, 0);
    mesh(plow, rbox(2.3, 0.2, 0.3, 0.03, 1), 'blackSteel', 0, 0.35, 0.15);
    decal(plow, 1.0, 0.25, words('TOWN OF MOOSE ELBOW', '#111', null, FONT_BOLD, {}), 0, 1.3, 0.252, 0, 0, 0, { res: 300 });
    [-0.95, 0.95].forEach(function (lx) { var a = mesh(plow, sph(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffa020, toneMapped: false }), lx, 1.6, 0.26); a.userData.lamp = true; });
    mesh(plow, tube([[0, 1.6, 0], [0.3, 2.6, 0.6], [1.5, 3.4, 1.3]], 0.015, 6, 12), 'galv');            // its chain toward the rigging
    pc.plow = plow;
    // snow blowing in at the door while it is open: points carried by the wind (tick)
    var N = 400, sp = new Float32Array(N * 3), sv = [];
    for (var s = 0; s < N; s++) { sp[s * 3] = rr(-1.6, 1.6); sp[s * 3 + 1] = rr(0, 3.2); sp[s * 3 + 2] = rr(-2.5, 3); sv.push(rr(0.6, 1.6)); }
    var sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); keep(sg);
    var sm = keep(new THREE.PointsMaterial({ color: 0xffffff, size: 0.035, transparent: true, opacity: 0.85, depthWrite: false, map: glowTex() }));
    var snow = new THREE.Points(sg, sm); snow.userData.lamp = true; g.add(snow);
    DOCK.snow = { pts: snow, v: sv, n: N };
    // a power box and a fire extinguisher by the door; a wet-floor sign
    mesh(g, rbox(0.45, 0.5, 0.18, 0.02, 1), 'paintGrey', -2.0, 1.7, 0.24);
    mesh(g, rbox(0.4, 0.44, 0.12, 0.015, 1), 'paintGrey', -2.0, 1.7, 0.21); mesh(g, rbox(0.1, 0.06, 0.03, 0.01, 1), 'paintRed', -2.0, 1.78, 0.28);
    mesh(g, tube([[-2.0, 1.48, 0.2], [-2.0, 0.3, 0.2], [-1.9, 0.02, 0.5], [-1.0, 0.02, 1.0]], 0.015, 6, 14), 'cable');
    DOCK.pc = pc; DOCK.lamps = hl;
    track('dock', [[0, -7.9, 0, 0.5, 0, 58.2, 0], [mm('0:40'), -7.9, 0, 0.5, 0, 58.2, 0], [mm('2:40'), -7.9, FLY + 1, 0.5, 0, 58.2, 0]],
      { who: ['carp', 'deck-1', 'deck-2', 'fly-1'], how: 'door shut, the wall hooked to lineset 3 and flown out' });
  })();
  function setDock(u) {
    DOCK.u = Math.max(0, Math.min(1, u)); var d = DOCK.pc.door;
    d.position.y = DOCK.u * 3.15; d.children[0].scale.y = 1;
    DOCK.lamps.forEach(function (e) { e.mesh.visible = true; });
    api.dock = DOCK.u;
  }
  api.setDock = setDock; api.dock = 0;
  api.setPlow = function (u) { DOCK.plow = u; var p = DOCK.pc.plow; p.position.x = 0.9 + (1 - u) * 4.5; p.visible = u > 0.02; };   // u 1 parked .. 0 driven away (slides out along the wall)

  // ---- the cases, cables, coils, carpet on the ice
  function struckToWing(id, p, t0, dur, wing, who, how, o) {
    o = o || {};
    var w = wing || WING_SL, mid = [p[0], p[1], o.laneZ !== undefined ? o.laneZ : p[2]];
    var keys = [[0, p[0], p[1], p[2], 0, p[3] || 0, 0], [t0, p[0], p[1], p[2], 0, p[3] || 0, 0]];
    if (o.laneZ !== undefined) keys.push([t0 + dur * 0.3, p[0], p[1], o.laneZ, 0, p[3] || 0, 0]);
    keys.push([t0 + dur, w[0], o.endY !== undefined ? o.endY : p[1], w[1], 0, o.endRy !== undefined ? o.endRy : (p[3] || 0), 0]);
    return track(id, keys, { who: who, how: how, show: [0, t0 + dur + 0.01] });
  }
  var CASES1 = [['road-case-1', 1.5, 2.2, 0], ['road-case-2', 5.2, -0.3, 10], ['road-case-3', -4.0, -0.6, -8], ['road-case-4', -1.6, -1.4, 4], ['road-case-5', 7.3, 4.85, 0]];
  CASES1.forEach(function (c, i) {
    var pc = piece(c[0], P(c[1], 0, c[2], 0, c[3], 0), null);
    roadCase(pc.group, 0.9, 0.64, 0.6, { truck: 31 - i, side: pick(['FRAGILE', 'THIS WAY UP', 'SPARE CABLE']), label: pick(['LX', 'SND', 'BACKLINE']) });
    struckToWing(c[0], [c[1], 0, c[2], c[3]], mm('1:00') + i * 30, 40, [11.6 + (i % 2) * 1.0, 3.8 - Math.floor(i / 2) * 0.0 + (i > 2 ? -1.0 : 0)], ['deck-3', 'deck-4', 'asm-sl'], 'rolled on its casters into the stage-left wing', { laneZ: c[2] > 4 ? undefined : c[2] });
  });
  (function () {
    var pc = piece('road-case-5b', P(7.3, 0.75, 4.85), null);
    roadCase(pc.group, 0.9, 0.64, 0.6, { casters: false, stencil: 'WINTER THUNDER TOUR\nTRUCK 6 · WIGS', label: 'WARDROBE', tape: '#e070c0', shadow: false });
    // lifted down off road-case-5, then it rides on its own dolly to the wing
    track('road-case-5b', [[0, 7.3, 0.75, 4.85], [mm('0:50'), 7.3, 0.75, 4.85], [mm('1:00'), 7.95, 0.0, 4.85], [mm('1:40'), 12.5, 0.0, 4.5]], { who: ['deck-3', 'deck-4'], how: 'lifted down by two, rolled off stage left', show: [0, mm('1:40') + 0.01] });
  })();
  (function () {                                                               // road-case-6: on from the wing, under the truss's end
    var pc = piece('road-case-6', null, P(-6.3, 0, 1.25, 0, -28, 0));
    roadCase(pc.group, 0.9, 0.64, 0.6, { truck: 6, side: 'LX SPARES', label: 'LX', tape: '#c8201e' });
    track('road-case-6', [[0, -12.0, 0, 1.5, 0, -28, 0], [mm('3:30'), -12.0, 0, 1.5, 0, -28, 0], [mm('4:10'), -6.3, 0, 1.25, 0, -28, 0]], { who: ['deck-3', 'asm-sl'], how: 'rolled on from the stage-right wing and wedged under the fallen truss' });
  })();
  // cable runs taped down across the ice, with a yellow cable ramp where they cross the way off
  (function () {
    var pc = piece('cables-a1', P(0, 0, 0), null), g = pc.group;
    var runs = [[[-6.6, 1.2], [-3.5, 2.1], [0.6, 2.0], [3.1, 1.4], [5.0, 0.5]], [[0.6, 2.0], [0.9, -0.5], [0.6, -1.9]], [[5.0, 0.5], [6.1, 2.2], [8.2, 3.2], [9.8, 3.4]],
      [[-4.0, -0.6], [-5.8, -0.9], [-7.6, -0.5], [-9.5, -0.1]], [[-1.6, -1.4], [-0.5, -1.9], [2.6, -1.8], [4.0, -1.95]]];
    runs.forEach(function (r, i) { floorCable(g, r, 0.012, 0.014 + (i % 2) * 0.005); });
    floorCable(g, [[-6.5, 1.0], [-3.4, 1.95], [0.7, 1.85], [3.2, 1.25]], 0.012, 0.01, { tape: false, mat: 'paintOrange' });
    // the cable ramp: a five-channel protector, yellow lids on black
    var rp = grp(g, 'cable ramp', 0.7, 0.012, 2.0, 0.08);
    mesh(rp, extrude('rampProf', [[-0.3, 0], [0.3, 0], [0.12, 0.06], [-0.12, 0.06]], 0.9, 0.006), 'rubberBlack', 0, 0, 0, 0, Math.PI / 2, 0);
    mesh(rp, rbox(0.24, 0.012, 0.9, 0.004, 1), 'paintYellow', 0, 0.062, 0);
    coil(g, 2.6, 0.012, 1.7, 0.3, 0.012); coil(g, -3.2, 0.012, 0.4, 0.28, 0.013); coil(g, 6.0, 0.012, -1.6, 0.32, 0.011, { turns: 5 });
    // the strike: pulled and coiled to the stage-left wing (the bundle slides off as they are pulled)
    track('cables-a1', [[0, 0, 0, 0], [mm('0:30'), 0, 0, 0], [mm('2:00'), 16.0, 0, 0.2]], { who: ['props', 'props-2'], how: 'pulled up, coiled and carried into the stage-left wing', show: [0, mm('2:00') + 0.01] });
  })();
  // Lars's little carpet: rolled up and carried off
  (function () {
    var pc = piece('carpet', P(0, 0, 2.3), null), g = pc.group;
    var flat = mesh(g, rbox(2.0, 0.018, 1.4, 0.006, 1), 'carpetRed', 0, 0.022, 0); flat.userData.live = true;
    var roll = mesh(g, cyl(0.07, 0.07, 1.4, 14), 'carpetRed', -1.0, 0.08, 0, Math.PI / 2, 0, 0); roll.userData.live = true;
    pc.fn = function (u) { var w = Math.max(0.02, 2.0 * (1 - u)); flat.scale.x = w / 2.0; flat.position.x = 1.0 - w / 2 - 1.0 + (2.0 - w); roll.position.x = -1.0 + 2.0 * u; roll.scale.set(0.6 + 1.4 * u, 1, 0.6 + 1.4 * u); flat.visible = u < 0.99; };
    pc.fn(0);
    track('carpet', [K(0, [0, 0, 2.3], [0, 0, 0], { u: 0 }), K(mm('0:30'), [0, 0, 2.3], [0, 0, 0], { u: 0 }), K(mm('0:55'), [0, 0, 2.3], [0, 0, 0], { u: 1 }),
      K(mm('1:00'), [0, 0.9, 2.3], [0, 0, 0], { u: 1 }), K(mm('1:45'), [12.5, 0.9, 1.5], [0, 0, 0], { u: 1 })],
      { who: ['props'], how: 'rolled up and carried into the stage-left wing on a shoulder', show: [0, mm('1:45') + 0.01], fn: function (T, p, s) { p.fn(s.u); } });
  })();

  // ---- behind the scaffold: the costume rack, the prop table, crates and a tool cart (struck to the wings)
  (function () {
    var pc = piece('a1-costume-rack', P(2.8, 0, -6.1), null);
    garmentRack(pc.group, 1.6, 1.75, [0x1c1c20, 0x22222a, 0x5a2a7a, 0xe9e0c8, 0xb3262b, 0x2a5db0, 0x161618, 0x6a1f2b, 0x2b2b30], { sign: 'WARDROBE · HANDS OFF' });
    track('a1-costume-rack', [[0, 2.8, 0, -6.1], [mm('1:30'), 2.8, 0, -6.1], [mm('2:40'), -12.6, 0, -6.6, 0, 0, 0]], { who: ['dresser-1'], how: 'pushed along the back of the rink into the stage-right wing' });
    var pt = piece('a1-prop-table', P(-3.0, 0, -6.2), null), tg = pt.group;
    foldingTable(tg, 2.0, 0.75, 0.76);
    decal(tg, 1.9, 0.68, function (x, w, h) {
      x.strokeStyle = 'rgba(240,240,235,0.9)'; x.lineWidth = 4; x.fillStyle = 'rgba(240,240,235,0.9)'; x.font = 'bold 14px ' + FONT_NARROW;
      [['SWORD', 0.05, 0.1, 0.45, 0.25], ['TIARA', 0.55, 0.1, 0.18, 0.3], ['GONG', 0.76, 0.1, 0.2, 0.35], ['SNOW GLOBE', 0.05, 0.5, 0.2, 0.35], ['LEECHES', 0.3, 0.5, 0.2, 0.3], ['VEIL', 0.55, 0.55, 0.25, 0.3]].forEach(function (b) {
        x.strokeRect(b[1] * w, b[2] * h, b[3] * w, b[4] * h); x.fillText(b[0], b[1] * w + 4, (b[2] + b[4]) * h - 6); });
    }, 0, 0.781, 0, -Math.PI / 2, 0, 0, { res: 260 });
    mesh(tg, rbox(0.85, 0.05, 0.08, 0.02, 1), 'chrome', -0.45, 0.81, -0.22);                       // a sword
    mesh(tg, torus(0.06, 0.012, 6, 14), 'brass', 0.24, 0.8, -0.15, Math.PI / 2);                     // a tiara
    mesh(tg, cyl(0.17, 0.17, 0.02, 24), 'brass', 0.75, 0.92, -0.12, Math.PI / 2 - 0.2);              // a gong on its side
    mesh(tg, sph(0.07, 14, 10), 'glass', -0.75, 0.85, 0.12); mesh(tg, cyl(0.06, 0.07, 0.05, 12), 'woodDark', -0.75, 0.8, 0.12);
    mesh(tg, cyl(0.05, 0.05, 0.12, 12), 'plasticWhite', -0.25, 0.84, 0.14);
    decal(tg, 0.9, 0.24, words('PROPS · IF IT ISN\'T YOURS DON\'T TOUCH IT', '#111', '#f6f4ec', FONT_BOLD, {}), 0, 1.06, -0.36, 0, 0, 0, { opaque: true, side: THREE.DoubleSide });
    mesh(tg, cyl(0.01, 0.01, 0.3, 6), 'steelDark', -0.4, 0.92, -0.36); mesh(tg, cyl(0.01, 0.01, 0.3, 6), 'steelDark', 0.4, 0.92, -0.36);
    mesh(tg, rbox(0.23, 0.012, 0.32, 0.003, 1), 'woodBrown', 0.3, 0.786, 0.15, 0, 0.4, 0); mesh(tg, rbox(0.2, 0.004, 0.27, 0.001, 1), 'plasticWhite', 0.3, 0.794, 0.16, 0, 0.4, 0); mesh(tg, rbox(0.08, 0.015, 0.03, 0.003, 1), 'chrome', 0.27, 0.8, 0.02, 0, 0.4, 0);
    mesh(tg, lathe('megaphone', [[0.03, 0], [0.04, 0.05], [0.11, 0.26], [0.115, 0.27]], 16), 'paintWhite', -0.15, 0.89, -0.1, 0, 0, Math.PI / 2);
    track('a1-prop-table', [[0, -3.0, 0, -6.2], [mm('1:00'), -3.0, 0, -6.2], [mm('1:10'), -3.0, 0.3, -6.2], [mm('2:00'), -14.8, 0.3, -6.7], [mm('2:05'), -14.8, 0, -6.7]], { who: ['props', 'props-2'], how: 'lifted by two and carried into the stage-right wing' });
    // crates and boxes stacked by the boards (the town's own clutter) and a tool cart — upgrades from the asset set
    var cl = piece('a1-clutter', P(-6.6, 0, -6.6), null), cg = cl.group;
    roadCase(cg, 1.2, 0.5, 0.6, { name: 'trunk', stencil: 'CABLE TRUNK 4', truck: 12, label: 'SND', tape: '#2a5db0' });
    var tk = roadCase(cg, 0.6, 0.45, 0.45, { name: 'small', stencil: 'DI BOXES', label: 'SND', tape: '#2a5db0', casters: false }); tk.position.set(0.2, 0.61, 0.05); tk.rotation.y = 0.3;
    cardboard(cg, 1.0, 0, 0.1, 0.5, 0.5, 0.38, 0.42, 'T-SHIRTS · XL'); cardboard(cg, 1.05, 0.38, 0.05, -0.2, 0.45, 0.32, 0.4, 'TOUR PROGRAMS'); cardboard(cg, 1.6, 0, -0.1, 0.1, 0.4, 0.3, 0.4, 'GAFFER · BLACK');
    (function (cr) { mesh(cr, rbox(1.1, 0.46, 0.53, 0.01, 1), 'woodWorn', 0, 0.23, 0); [-0.45, 0, 0.45].forEach(function (bx) { mesh(cr, rbox(0.08, 0.48, 0.55, 0.005, 1), 'woodBrown', bx, 0.23, 0); }); decal(cr, 0.5, 0.18, words('MOOSE ELBOW\nARENA · FRAGILE', '#222', null, FONT_STENCIL, {}), 0.2, 0.25, 0.27, 0, 0, 0, { res: 300 }); blob(cr, 1.1, 0.55, 0, 0, 0, 0, 0.6); })(grp(cg, 'crate', -1.2, 0, 0.15, 0.1));
    track('a1-clutter', [[0, -6.6, 0, -6.6], [mm('1:20'), -6.6, 0, -6.6], [mm('2:20'), -15.6, 0, -6.9]], { who: ['props-2'], how: 'trucked into the stage-right wing' });
    var tc = piece('a1-tool-cart', P(5.6, 0, -5.8, 0, -20, 0), null);
    var tcg = grp(tc.group, 'stand-in');
    roadCase(tcg, 1.1, 0.75, 0.55, { stencil: 'TOOLS · RETURN THEM', casters: true, label: 'CARP', tape: '#2f9e4a' });
    track('a1-tool-cart', [[0, 5.6, 0, -5.8, 0, -20, 0], [mm('0:40'), 5.6, 0, -5.8, 0, -20, 0], [mm('1:30'), 5.0, 0, -2.0, 0, 0, 0], [mm('2:30'), 12.8, 0, -1.6, 0, 0, 0]], { who: ['carp'], how: 'rolled downstage round the Zamboni and into the stage-left wing' });
    var ht = piece('a1-hand-truck', P(-2.5, 0, 0.6, 0, 35, 0), null);
    (function (g) { [-0.2, 0.2].forEach(function (sx) { mesh(g, tube([[sx, 0.05, 0.05], [sx, 1.2, -0.05], [sx * 0.8, 1.35, -0.12]], 0.014, 6, 10), 'paintRed'); mesh(g, cyl(0.12, 0.12, 0.06, 14), 'rubberBlack', sx * 1.25, 0.12, -0.08, 0, 0, Math.PI / 2); });
      mesh(g, rbox(0.42, 0.012, 0.22, 0.003, 1), 'paintRed', 0, 0.02, 0.12); for (var r = 0; r < 4; r++) mesh(g, cyl(0.009, 0.009, 0.4, 6), 'paintRed', 0, 0.35 + r * 0.25, -0.01 + r * -0.02, 0, 0, Math.PI / 2); g.rotation.x = -0.08; })(grp(ht.group, 'hand truck'));
    blob(ht.group, 0.6, 0.6, 0, 0, 0, 0, 0.5);
    track('a1-hand-truck', [[0, -2.5, 0, 0.6, 0, 35, 0], [mm('1:00'), -2.5, 0, 0.6, 0, 35, 0], [mm('1:50'), 12.0, 0, 2.2, 0, 90, 0]], { who: ['deck-4'], how: 'wheeled off stage left', show: [0, mm('1:50') + 0.01] });
  })();
  // a work light on a stand by the scaffold (dims with the act; struck in the interval)
  (function () {
    var pc = piece('a1-worklight', P(5.6, 0, -1.2, 0, 200, 0), null);
    var e = workLight(pc.group, 'a1-worklight', 0, 0, 0, 0, 2.2, { level: 0.7, lightI: 120, tilt: -0.2, beamLen: 5 });
    track('a1-worklight', [[0, 5.6, 0, -1.2, 0, 200, 0], [mm('0:35'), 5.6, 0, -1.2, 0, 200, 0], [mm('1:25'), 12.0, 0, 0.9, 0, 270, 0]], { who: ['lx-deck'], how: 'unplugged and walked into the stage-left wing', show: [0, mm('1:25') + 0.01] });
    atT(function (T) { e.set(null, T < mm('0:35') ? 0.7 : 0); });
  })();

  // ---- the stage manager's desk, down right off the leg line (both acts): desk, blue lamp, script, monitor, cue lights
  (function () {
    var pc = piece('sm-desk', P(-10.1, 0, 4.1, 0, 90, 0), P(-10.1, 0, 4.1, 0, 90, 0)), g = pc.group;
    var stand = grp(g, 'stand-in');
    foldingTable(stand, 1.4, 0.7, 0.76, 'paintGrey');
    upgrade('metal_office_desk', stand, g, function (sc) { var p = modelPart(sc); if (!p) return null; var s = p.userData.size; p.scale.set(1.4 / s.x, 0.78 / s.y, 0.7 / s.z); return p; });
    mesh(g, rbox(0.3, 0.04, 0.42, 0.01, 1), 'paintBlack', -0.2, 0.8, 0.05);                            // the script, in its binder
    mesh(g, rbox(0.29, 0.03, 0.4, 0.005, 1), 'plasticWhite', -0.18, 0.825, 0.05);
    var mon = grp(g, 'monitor', 0.35, 0.78, -0.15);
    mesh(mon, rbox(0.5, 0.32, 0.04, 0.01, 1), 'paintBlack', 0, 0.28, 0); mesh(mon, cyl(0.02, 0.02, 0.12, 8), 'paintBlack', 0, 0.06, -0.02); mesh(mon, rbox(0.18, 0.01, 0.14, 0.004, 1), 'paintBlack', 0, 0.005, -0.02);
    var scr = decalMat(0.46, 0.28, function (x, w, h) { x.fillStyle = '#1a2230'; x.fillRect(0, 0, w, h); x.fillStyle = '#3c4a66'; x.fillRect(w * 0.1, h * 0.55, w * 0.8, h * 0.3); x.fillStyle = '#c0c8d8'; x.fillRect(w * 0.45, h * 0.3, 6, 18); x.fillStyle = '#7fd4ff'; x.font = '10px monospace'; x.fillText('STAGE · CAM 1', 6, 12); }, { basic: true, opaque: true, res: 300 });
    var sm = mesh(mon, plane(0.46, 0.28), scr, 0, 0.28, 0.021); sm.userData.lamp = true;
    // the blue lamp: a gooseneck with a blue gel (asset lamp when it lands; the hand-built one stays as the light)
    mesh(g, cyl(0.06, 0.07, 0.02, 14), 'paintBlack', -0.5, 0.79, -0.2);
    mesh(g, tube([[-0.5, 0.8, -0.2], [-0.5, 1.1, -0.2], [-0.45, 1.25, -0.05], [-0.38, 1.2, 0.05]], 0.008, 6, 12), 'chrome');
    mesh(g, lathe('gooseHead', [[0.01, 0.06], [0.04, 0.04], [0.05, -0.02], [0.05, -0.03]], 12), 'paintBlack', -0.38, 1.2, 0.05, 0.4, 0, 0);
    var b = mesh(g, cyl(0.04, 0.04, 0.005, 12), new THREE.MeshBasicMaterial({ color: 0x3a6bff, toneMapped: false }), -0.38, 1.17, 0.06);
    lamp('sm-desk-lamp', g, { mesh: b, kind: 'desk', color: 0x3a6bff, level: 0.9, glow: 0.7, real: 'spot', lightI: 6, range: 3, beam: { len: 0.4, r: 0.25, r0: 0.03, dir: [0, -1, 0.15] }, beamA: 0.2 });
    // the cue-light box, red and green
    mesh(g, rbox(0.16, 0.06, 0.1, 0.01, 1), 'paintGrey', 0.0, 0.81, -0.25);
    [0xff2020, 0x20ff50].forEach(function (c, k) { var l = mesh(g, sph(0.014, 8, 6), new THREE.MeshBasicMaterial({ color: c, toneMapped: false }), -0.04 + k * 0.08, 0.845, -0.25); l.userData.lamp = true; });
    mesh(g, torus(0.08, 0.012, 6, 16, Math.PI), 'paintBlack', 0.05, 0.85, 0.15, 0, 0.4, 0);                  // a headset
    upgrade('plastic_monobloc_chair_01', null, g, function (sc) { var p = modelPart(sc); if (!p) return null; p.position.set(0, 0, 0.6); p.rotation.y = Math.PI + 0.3; return p; });
  })();

  // ---- the lighting truss (Act One: high on two chains at z 2.8; trimmed to 3.4 for scene 9; falls; Act Two: where it
  //      fell, two lengths bent at (-2.2, 3.4)).  30 PARs under it, lenses on channel 104.
  var TRUSS = { trim: 7.4, fall: 0, sparks: null, landed: false };
  (function () {
    var lensMat = keep(new THREE.MeshBasicMaterial({ color: 0xfff2d6, toneMapped: false }));
    var A = piece('truss-a', P(-2.12, 7.4, 2.8), P(-4.3, 0.62, 2.3, 0, -27.6, -9.1));
    var B = piece('truss-b', P(2.37, 7.4, 2.8), P(-0.1, 0.27, 3.7, 0, -8.1, 0));
    var lensesA = [], lensesB = [];
    [[A, 4.74, 16, lensesA], [B, 4.24, 14, lensesB]].forEach(function (t) {
      boxTruss(t[0].group, t[1], 0.52, { mat: 'alu', bay: 0.55 });
      for (var i = 0; i < t[2] / 2; i++) {
        var x = -t[1] / 2 + 0.3 + (t[1] - 0.6) * (i + 0.5) / (t[2] / 2);
        [-0.1, 0.1].forEach(function (z, k) {                     // two pipes' worth: one row tilted upstage
          t[3].push(parCan(t[0].group, x + (k ? 0.08 : -0.08), -0.26, z * 1.3, 0.9, Math.PI, lensMat));
        });
      }
      mesh(t[0].group, tube([[-t[1] / 2, 0.2, 0.2], [0, 0.25, 0.22], [t[1] / 2, 0.2, 0.2]], 0.02, 6, 10), 'cable');   // the multicore along it
    });
    // glows for every lens (one Points per length); the lenses themselves merge into the truss (they share one material)
    function glows(t, list) { return glowPoints(t.group, list.map(function (l) { return posIn(l, t.group); }), 0.5, 0xfff2d6); }
    var gA = glows(A, lensesA), gB = glows(B, lensesB);
    lensesA.concat(lensesB).forEach(function (l, i) { if (i && i !== lensesA.length) l.userData.lamp = false; });
    function ext(p) { return function (c, k, on) { p.material.color.copy(c); p.material.opacity = Math.min(1, 0.7 * k); p.visible = on; }; }
    lamp('truss-a-lamps', A.group, { mesh: lensesA[0], channel: 104, kind: 'par', color: 0xfff2d6, level: 0, extra: ext(gA) });
    lamp('truss-b-lamps', B.group, { mesh: lensesB[0], channel: 104, kind: 'par', color: 0xfff2d6, level: 0, extra: ext(gB) });
    // the chains (live: they follow the trim and break in the fall)
    var chainSL = grp(J, 'truss-chain-sl'); chainSL.userData.live = true;
    var cSL = mesh(chainSL, cyl(0.012, 0.012, 1, 6, true), 'galv', 0, 0, 0);
    var chainSR = grp(J, 'truss-chain-sr'); chainSR.userData.live = true;
    TRUSS.A = A; TRUSS.B = B; TRUSS.cSL = cSL; TRUSS.chainSL = chainSL; TRUSS.chainSR = chainSR;
    // sparks (points) for the landing
    var N = 90, pos = new Float32Array(N * 3), vel = [];
    for (var i = 0; i < N; i++) { var a = rr(0, 6.28), sp = rr(1.5, 5.5); vel.push([Math.cos(a) * sp, rr(1.5, 5), Math.sin(a) * sp]); }
    var sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); keep(sg);
    var sm = keep(new THREE.PointsMaterial({ color: 0xffc070, size: 0.07, map: glowTex(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    var sparks = new THREE.Points(sg, sm); sparks.visible = false; sparks.userData.lamp = true; J.add(sparks);
    TRUSS.sparks = { pts: sparks, vel: vel, n: N, at: [-2.2, 0.45, 3.4] };
    // the debris after the landing: broken lenses and glass on the ice, a dangling torn cable (an impact leaves them)
    var deb = grp(J, 'truss-debris'); deb.userData.live = true; deb.visible = false; TRUSS.debris = deb;
    var shard = std('shards', { color: 0xdfe9ff, roughness: 0.05, metalness: 0.3, envMapIntensity: 2.0 });
    for (i = 0; i < 70; i++) { var s = mesh(deb, rbox(rr(0.02, 0.06), 0.004, rr(0.02, 0.05), 0.001, 1), shard, -2.2 + rr(-2.6, 3.4), 0.01, 3.4 + rr(-1.4, 1.2), 0, rr(0, 6), 0); s.castShadow = false; }
    mesh(deb, tube([[-0.8, 0.45, 3.6], [-0.6, 0.15, 3.9], [-0.3, 0.02, 4.3], [0.3, 0.02, 4.6]], 0.015, 6, 14), 'cable');
  })();
  function chainBetween(m, a, b) {                                            // place a unit cylinder from a to b
    var A = new V3(a[0], a[1], a[2]), B = new V3(b[0], b[1], b[2]), d = B.clone().sub(A), L = d.length();
    m.position.copy(A).add(B).multiplyScalar(0.5); m.scale.set(1, Math.max(0.001, L), 1); m.quaternion.setFromUnitVectors(UP, d.normalize());
  }
  var SRCHAIN = [];
  (function () { for (var i = 0; i < 3; i++) { var m = mesh(TRUSS.chainSR, cyl(0.012, 0.012, 1, 6, true), 'galv', 0, 0, 0); SRCHAIN.push(m); } })();
  /* the truss's pose: trim y (Act One) and fall u (0 hanging .. 1 settled in Act Two's place) */
  var qa = new Q(), qb = new Q(), e1 = new THREE.Euler();
  function trussPose(trim, u) {
    var A = TRUSS.A.group, B = TRUSS.B.group, a2a = TRUSS.A.a2, a2b = TRUSS.B.a2;
    var pivot = new V3(0.25, trim, 2.8);                                       // the stage-left end of truss-a = the joint
    var tA = new V3(-2.12, trim, 2.8), tB = new V3(2.37, trim, 2.8), drop = Math.asin(Math.min(1, (trim - 0.2) / 4.74));
    var posA = new V3(), posB = new V3(), rA = new Q(), rB = new Q();
    var endA = new Q().setFromEuler(e1.set(a2a.r[0] * DEG, a2a.r[1] * DEG, a2a.r[2] * DEG, 'XYZ')), endB = new Q().setFromEuler(e1.set(a2b.r[0] * DEG, a2b.r[1] * DEG, a2b.r[2] * DEG, 'XYZ'));
    var pA2 = new V3(a2a.p[0], a2a.p[1], a2a.p[2]), pB2 = new V3(a2b.p[0], a2b.p[1], a2b.p[2]);
    if (u <= 0.38) {                                                           // phase 1: the stage-right end drops, swinging about the joint
      var k = Math.pow(u / 0.38, 2), ang = drop * k;
      rA.setFromAxisAngle(new V3(0, 0, 1), ang);                               // set frame z: positive turns its -x end down
      posA.copy(tA).sub(pivot).applyQuaternion(rA).add(pivot);
      posB.copy(tB); rB.identity();
    } else if (u <= 0.72) {                                                    // phase 2: the whole beam swings down to the ice
      var k2 = Math.pow((u - 0.38) / 0.34, 1.6), rA1 = new Q().setFromAxisAngle(new V3(0, 0, 1), drop), pA1 = tA.clone().sub(pivot).applyQuaternion(rA1).add(pivot);
      posA.lerpVectors(pA1, pA2, k2); rA.copy(rA1).slerp(endA, k2);
      posB.lerpVectors(tB, pB2, k2); rB.identity().slerp(endB, k2);
    } else {                                                                   // phase 3: two damped bounces and settle
      var t = (u - 0.72) / 0.28, b = Math.abs(Math.sin(t * Math.PI * 2.0)) * Math.exp(-t * 3.2) * 0.16;
      posA.copy(pA2); posA.y += b; posB.copy(pB2); posB.y += b * 0.7; rA.copy(endA); rB.copy(endB);
      var wob = new Q().setFromAxisAngle(new V3(0, 0, 1), Math.sin(t * 9) * Math.exp(-t * 4) * 0.03); rA.multiply(wob);
    }
    A.position.copy(posA); A.quaternion.copy(rA); B.position.copy(posB); B.quaternion.copy(rB);
    // the chains: stage-left straight up from the far end of B while it hangs; stage-right over the block and off to the plow
    var hang = u < 0.38;
    TRUSS.chainSL.visible = u < 0.72; TRUSS.chainSR.visible = true;
    var slTop = [4.49, 23, 2.8], slEnd = B.localToWorld ? null : null;
    B.updateMatrix(); var bEnd = new V3(2.12, 0.2, 0).applyMatrix4(B.matrix);
    chainBetween(TRUSS.cSL, [bEnd.x, bEnd.y, bEnd.z], u < 0.6 ? slTop : [bEnd.x + 0.2, bEnd.y + 6, bEnd.z]);
    A.updateMatrix(); var aEnd = new V3(-2.37, 0.2, 0).applyMatrix4(A.matrix);
    var block = [-4.49, Math.max(trim + 2.0, 9.4), 2.8], dk = [-9.2, 1.4, -0.4];
    if (u <= 0.01) { chainBetween(SRCHAIN[0], [aEnd.x, aEnd.y, aEnd.z], block); chainBetween(SRCHAIN[1], block, [-7.2, 4.3, 1.0]); chainBetween(SRCHAIN[2], [-7.2, 4.3, 1.0], dk); SRCHAIN[1].visible = SRCHAIN[2].visible = DOCK.plow > 0.02 || trim < 7; }
    else {                                                                     // snapped: the loose end whips away through the door
      var w = Math.min(1, u / 0.25);
      chainBetween(SRCHAIN[0], [aEnd.x, aEnd.y, aEnd.z], [lerp(block[0], aEnd.x - 0.3, w), lerp(block[1], aEnd.y + 0.5, w), lerp(block[2], aEnd.z, w)]);
      SRCHAIN[1].visible = SRCHAIN[2].visible = w < 0.98; chainBetween(SRCHAIN[1], block, [lerp(-7.2, -12, w), lerp(4.3, 2.0, w), lerp(1.0, -2, w)]);
      chainBetween(SRCHAIN[2], [lerp(-7.2, -12, w), lerp(4.3, 2.0, w), lerp(1.0, -2, w)], [-14, 1.0, -3]);
    }
    TRUSS.debris.visible = u >= 0.72;
    TRUSS.trim = trim; TRUSS.fall = u;
  }
  api.setTrussTrim = function (y) { TRUSS.trim = y; trussPose(y, TRUSS.fall); };
  api.setTrussFall = function (u) { TRUSS.fall = Math.max(0, Math.min(1, u)); trussPose(TRUSS.trim, TRUSS.fall); };

  /* ================================================================ ACT TWO: the concert, facing us (set frame) */
  // arrivals: a piece that comes on is in a wing (or flown out) until its window, then travels to its place.
  function arrive(id, from, lane, to, t0, dur, who, how, o) {
    o = o || {};
    var keys = [[0].concat(from), [t0].concat(from)];
    (lane || []).forEach(function (l, i) { keys.push([t0 + dur * (i + 1) / (lane.length + 1)].concat(l)); });
    keys.push([t0 + dur].concat(to));
    return track(id, keys.map(function (k) { return [k[0], k[1], k[2], k[3], k[4] || 0, k[5] || 0, k[6] || 0]; }), { who: who, how: how, fn: o.fn });
  }

  // ---- the drum riser and its kit (one rolling unit): black carpet, a logo skirt, shells, hardware, cymbals
  var DRUM_SHELL = null;
  function drumShell(parent, r, h, x, y, z, rx, rz) {
    var g = grp(parent, 'drum', x, y, z); g.rotation.set(rx || 0, 0, rz || 0);
    mesh(g, cyl(r, r, h, 28, true), 'drumRed', 0, 0, 0);
    [-1, 1].forEach(function (s) {
      mesh(g, torus(r + 0.004, 0.008, 6, 28), 'chrome', 0, s * h / 2, 0, Math.PI / 2);
      var head = mesh(g, cyl(r - 0.002, r - 0.002, 0.002, 28), std('drumHead', { color: 0xf2efe6, roughness: 0.6 }), 0, s * (h / 2 - 0.004), 0);
    });
    var lugs = Math.max(6, Math.round(r * 40));
    for (var i = 0; i < lugs; i++) { var a = i / lugs * Math.PI * 2; mesh(g, rbox(0.016, h * 0.5, 0.02, 0.006, 1), 'chrome', Math.cos(a) * (r + 0.01), 0, Math.sin(a) * (r + 0.01), 0, -a, 0); }
    return g;
  }
  function cymbal(parent, r, x, y, z, tilt, stand) {
    var c = mesh(parent, lathe('cym' + r, [[0.005, 0.02], [0.05, 0.012], [r * 0.3, 0.004], [r, -0.012]], 32), 'brass', x, y, z, tilt || 0.15, 0, rr(-0.2, 0.2));
    if (stand !== false) { mesh(parent, cyl(0.011, 0.011, y - 0.02, 8), 'chrome', x, y / 2, z); for (var i = 0; i < 3; i++) { var a = i * 2.094; mesh(parent, barGeo([x, 0.25, z], [x + Math.cos(a) * 0.3, 0.01, z + Math.sin(a) * 0.3], 0.008, 5), 'chrome'); } }
    return c;
  }
  (function () {
    var pc = piece('drum-kit', null, P(0, 0, -3.0)), g = pc.group;
    mesh(g, rbox(2.6, 0.58, 2.2, 0.02, 1), 'planksBlack', 0, 0.29, 0);
    mesh(g, rbox(2.62, 0.02, 2.22, 0.005, 1), 'carpetBlack', 0, 0.59, 0);
    decal(g, 2.5, 0.42, function (x, w, h) {
      x.fillStyle = '#0b0c10'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#7fd4ff'; fitText(x, 'WINTER THUNDER TOUR', w / 2, h * 0.42, w * 0.8, h * 0.5, FONT_BOLD);
      x.fillStyle = '#c0c8d8'; fitText(x, 'TRANS-SASKATCHEWAN ORCHESTRA · 47 TOWNS · 0 REGRETS', w / 2, h * 0.8, w * 0.8, h * 0.18, FONT_NARROW);
    }, 0, 0.3, 1.102, 0, 0, 0, { opaque: true, res: 300 });
    [-1, 1].forEach(function (s) { decal(g, 2.15, 0.42, words('', '#000', '#0b0c10', FONT_BOLD, { wear: false }), s * 1.302, 0.3, 0, 0, s * Math.PI / 2, 0, { opaque: true }); });
    var y0 = 0.6, k = grp(g, 'kit', 0, y0, 0.25);
    // the kick, on its side, its front head printed
    var kick = drumShell(k, 0.28, 0.42, 0, 0.29, 0.4, Math.PI / 2, 0);
    decal(k, 0.5, 0.5, function (x, w, h) { x.fillStyle = '#f2efe6'; x.beginPath(); x.arc(w / 2, h / 2, w / 2, 0, 7); x.fill(); x.fillStyle = '#7a1f2b'; fitText(x, 'WINTER', w / 2, h * 0.36, w * 0.62, h * 0.2, FONT_BOLD); fitText(x, 'THUNDER', w / 2, h * 0.56, w * 0.7, h * 0.2, FONT_BOLD); x.fillStyle = '#222'; fitText(x, 'TRANS-SASKATCHEWAN ORCHESTRA', w / 2, h * 0.74, w * 0.7, h * 0.07, FONT_NARROW); }, 0, 0.29, 0.615, 0, 0, 0, { res: 600 });
    drumShell(k, 0.18, 0.14, -0.45, 0.62, 0.05, 0.1, 0);           // snare
    drumShell(k, 0.15, 0.2, -0.2, 0.82, 0.3, 0.35, 0);             // rack toms
    drumShell(k, 0.17, 0.22, 0.22, 0.82, 0.3, 0.35, 0);
    drumShell(k, 0.2, 0.4, 0.62, 0.45, -0.05, 0, 0);               // floor tom
    [[0.55, 0.12], [0.62, 0.0], [0.55, -0.2]].forEach(function (l) { mesh(k, cyl(0.009, 0.009, 0.25, 6), 'chrome', l[0] + 0.15, 0.12, l[1]); });
    mesh(k, cyl(0.011, 0.011, 0.62, 8), 'chrome', -0.45, 0.3, 0.05);
    cymbal(k, 0.23, -0.78, 1.18, 0.2, 0.25); cymbal(k, 0.26, 0.82, 1.22, 0.15, -0.2); cymbal(k, 0.3, 0.55, 1.35, -0.35, -0.12);
    // the hi-hat: two cymbals on one stand
    cymbal(k, 0.18, -0.78, 0.86, -0.15, 0.0); cymbal(k, 0.18, -0.78, 0.84, -0.15, 0.0, false);
    // the throne, the stool's vinyl top
    mesh(k, cyl(0.17, 0.16, 0.09, 20), 'vinyl', 0, 0.55, -0.5); mesh(k, cyl(0.02, 0.02, 0.5, 8), 'chrome', 0, 0.27, -0.5);
    for (var i = 0; i < 3; i++) { var a = i * 2.094 + 0.5; mesh(k, barGeo([0, 0.15, -0.5], [Math.cos(a) * 0.28, 0.01, -0.5 + Math.sin(a) * 0.28], 0.01, 5), 'chrome'); }
    mesh(k, tube([[0.1, 0.01, 0.9], [0.4, 0.01, 0.7], [1.0, -0.59 + 0.012, 1.3]], 0.008, 5, 10), 'cable');
    blob(g, 2.6, 2.2, 0, 0, 0, 0, 0.8);
    arrive('drum-kit', [-12.3, 0, -2.8], [[-3.0, 0, -2.8]], [0, 0, -3.0], mm('7:30'), 60, ['deck-1', 'deck-2', 'snd-a2'], 'rolled on from the stage-right wing on its castors, the kit set on it');
  })();

  // ---- the keyboard risers: an X-stand, two keyboards, a stool, a laptop glowing
  function keysRig(id, x, from, lane) {
    var pc = piece(id, null, P(x, 0, -2.6)), g = pc.group;
    mesh(g, rbox(1.8, 0.29, 1.2, 0.02, 1), 'planksBlack', 0, 0.145, 0);
    mesh(g, rbox(1.82, 0.015, 1.22, 0.005, 1), 'carpetBlack', 0, 0.297, 0);
    var y = 0.3;
    // the X-stand (two tubes crossed) and two tiers
    [-0.35, 0.35].forEach(function (sx) { mesh(g, barGeo([sx, y, -0.15], [sx, y + 0.85, 0.15], 0.016, 8), 'paintBlack'); mesh(g, barGeo([sx, y, 0.15], [sx, y + 0.85, -0.15], 0.016, 8), 'paintBlack'); });
    var keysTex = proc('keys', [512, 64], function (c, W, H) {
      c.fillStyle = '#f4f1ea'; c.fillRect(0, 0, W, H); c.strokeStyle = '#555'; for (var i = 0; i < 52; i++) { c.beginPath(); c.moveTo(i * W / 52, 0); c.lineTo(i * W / 52, H); c.stroke(); }
      c.fillStyle = '#111'; for (i = 0; i < 52; i++) { var n = i % 7; if (n !== 2 && n !== 6) c.fillRect((i + 0.65) * W / 52, 0, W / 52 * 0.7, H * 0.62); }
    });
    [[0.95, 0.38, 'NORD-ISH'], [1.12, 0.42, 'ROLAND-ISH']].forEach(function (kb, i) {
      var ky = y + kb[0], kz = i ? -0.25 : 0.0;
      mesh(g, rbox(1.3, 0.1, 0.38, 0.02, 2), i ? 'paintBlack' : 'paintRed', 0, ky, kz, i ? 0.25 : 0.1);
      var keyM = std('keysTop', { map: keysTex.map, roughness: 0.35 });
      mesh(g, plane(1.2, 0.15), keyM, 0, ky + 0.052, kz + 0.1, -Math.PI / 2 + (i ? 0.25 : 0.1));
      for (var kn = 0; kn < 8; kn++) mesh(g, cyl(0.01, 0.01, 0.02, 8), 'chrome', -0.5 + kn * 0.07, ky + 0.06, kz - 0.1);
    });
    mesh(g, cyl(0.17, 0.17, 0.06, 18), 'vinyl', 0, y + 0.5, -0.55); mesh(g, cyl(0.02, 0.02, 0.45, 8), 'chrome', 0, y + 0.24, -0.55);
    // a laptop on a little stand, its screen lit
    var lp = grp(g, 'laptop', 0.65, y + 0.95, 0.15, -0.3);
    mesh(lp, rbox(0.34, 0.02, 0.24, 0.006, 1), 'alu', 0, 0, 0);
    var scr = decalMat(0.33, 0.21, function (c, W, H) { c.fillStyle = '#10131c'; c.fillRect(0, 0, W, H); for (var i = 0; i < 6; i++) { c.fillStyle = pick(['#2a5db0', '#e2731c', '#2f9e4a', '#9a40c0']); c.fillRect(8, 8 + i * 14, rr(40, W - 16), 9); } }, { basic: true, opaque: true, res: 400 });
    var sm = mesh(lp, plane(0.33, 0.21), scr, 0, 0.11, -0.12, -0.25); sm.userData.lamp = true;
    mesh(lp, rbox(0.34, 0.22, 0.01, 0.006, 1), 'alu', 0, 0.11, -0.127, -0.25);
    mesh(g, tube([[0, y + 0.95, -0.1], [0.2, y + 0.4, -0.3], [0.5, y + 0.02, -0.5], [1.4, 0.01, -0.9]], 0.007, 5, 12), 'cable');
    blob(g, 1.8, 1.2, 0, 0, 0, 0, 0.8);
    arrive(id, from, lane, [x, 0, -2.6], x < 0 ? mm('7:40') : mm('8:00'), 55, ['deck-1', 'deck-2', 'snd-a2'], 'rolled on from the wing, played in once in place');
  }
  keysRig('keys-sr', -3.4, [-12.3, 0, -2.6], [[-6.5, 0, -2.6]]);
  keysRig('keys-sl', 3.4, [13.0, 0, -2.4], [[7.0, 0, -2.4]]);

  // ---- the LED towers either side of the amplifier wall: the tour's logo, lightning and snow, alive (tick)
  var LED = [];
  function ledTower(id, x) {
    var pc = piece(id, null, P(x, 0, -6.35)), g = pc.group;
    var W = 2.0, H = 4.6;
    mesh(g, rbox(W + 0.1, H + 0.1, 0.16, 0.02, 1), 'paintBlack', 0, 0.45 + H / 2, -0.05);
    var c = cnv(256, 588), m = new THREE.MeshBasicMaterial({ map: ctex(c, true), toneMapped: false }); keep(m);
    var face = mesh(g, plane(W, H), m, 0, 0.45 + H / 2, 0.035); face.userData.lamp = true; face.castShadow = false;
    // the panel seams (a grid of 0.5 m tiles) drawn over it
    for (var i = 1; i < 4; i++) mesh(g, rbox(0.006, H, 0.004, 0.001, 1), 'black', -W / 2 + i * 0.5, 0.45 + H / 2, 0.04);
    for (i = 1; i < 10; i++) mesh(g, rbox(W, 0.006, 0.004, 0.001, 1), 'black', 0, 0.45 + i * 0.5, 0.04);
    // its base: two road cases it stands on; the flying bar on top
    roadCase(g, 0.9, 0.34, 0.6, { name: 'base', stencil: 'LED 1-8', casters: false, label: 'VIDEO', tape: '#9a40c0' }).position.set(-0.5, 0, 0);
    roadCase(g, 0.9, 0.34, 0.6, { name: 'base', stencil: 'LED 9-16', casters: false, label: 'VIDEO', tape: '#9a40c0' }).position.set(0.5, 0, 0);
    mesh(g, rbox(W + 0.3, 0.1, 0.1, 0.02, 1), 'alu', 0, 0.5 + H + 0.05, 0);
    [-0.8, 0.8].forEach(function (lx) { mesh(g, cyl(0.005, 0.005, 14, 4, true), 'blackSteel', lx, 0.55 + H + 7, 0); });
    LED.push({ c: c, m: m, x: x, level: 1 });
    var e = lamp(id, g, { mesh: face, kind: 'video', color: 0xffffff, level: 1 });
    arrive(id, [x, FLY, -6.35], [], [x, 0, -6.35], mm('7:30') + (x > 0 ? 20 : 0), 70, ['fly-1', 'fly-2'], 'flown in on its bar and set down on its cases');
  }
  ledTower('led-sr', -5.9); ledTower('led-sl', 5.9);
  var ledT = 0;
  function drawLED(t) {
    LED.forEach(function (L, idx) {
      var x = L.c.getContext('2d'), W = L.c.width, H = L.c.height;
      var g1 = x.createLinearGradient(0, 0, 0, H); g1.addColorStop(0, '#060a24'); g1.addColorStop(0.6, '#10236a'); g1.addColorStop(1, '#2a0d4a');
      x.fillStyle = g1; x.fillRect(0, 0, W, H);
      // snow falling
      for (var i = 0; i < 70; i++) { var sx = (i * 73 + idx * 31) % W, sy = ((i * 131) % H + t * (20 + i % 5 * 8)) % H; x.fillStyle = 'rgba(255,255,255,' + (0.3 + (i % 4) * 0.15) + ')'; x.fillRect(sx, sy, 3, 3); }
      // the wolf's head: a howling silhouette in silver
      // a snowflake medallion, turning
      x.save(); x.translate(W / 2, H * 0.36); x.rotate(t * 0.3 * (idx ? 1 : -1)); x.strokeStyle = '#d8e6ff'; x.lineWidth = 7; x.lineCap = 'round';
      for (var a = 0; a < 6; a++) { x.rotate(Math.PI / 3); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -80); x.moveTo(0, -45); x.lineTo(-18, -62); x.moveTo(0, -45); x.lineTo(18, -62); x.moveTo(0, -20); x.lineTo(-12, -32); x.moveTo(0, -20); x.lineTo(12, -32); x.stroke(); }
      x.restore(); x.strokeStyle = 'rgba(127,212,255,0.5)'; x.lineWidth = 3; x.beginPath(); x.arc(W / 2, H * 0.36, 100, 0, 7); x.stroke();
      // lightning, flickering
      var flash = (Math.sin(t * 7 + idx * 2) > 0.92) || (Math.sin(t * 3.1 + idx) > 0.97);
      x.strokeStyle = flash ? '#ffffff' : 'rgba(127,212,255,0.6)'; x.lineWidth = flash ? 7 : 4; x.beginPath(); x.moveTo(W * 0.7, 0); x.lineTo(W * 0.52, H * 0.12); x.lineTo(W * 0.66, H * 0.14); x.lineTo(W * 0.42, H * 0.3); x.stroke();
      x.fillStyle = '#ffffff'; x.font = 'bold 40px ' + FONT_BOLD; x.textAlign = 'center';
      x.fillText('WINTER', W / 2, H * 0.68); x.fillText('THUNDER', W / 2, H * 0.77);
      x.fillStyle = '#7fd4ff'; x.font = 'bold 22px ' + FONT_NARROW; x.fillText('STOP 47 · MOOSE ELBOW', W / 2, H * 0.84);
      x.fillStyle = '#ffb347'; x.fillText('POP. 212 · SOLD OUT', W / 2, H * 0.89);
      // the LED pixel grid
      x.fillStyle = 'rgba(0,0,0,0.35)'; for (var gx = 0; gx < W; gx += 4) x.fillRect(gx, 0, 1, H); for (var gy = 0; gy < H; gy += 4) x.fillRect(0, gy, W, 1);
      L.m.map.needsUpdate = true;
    });
  }
  drawLED(0);
  onTick(function (dt) { ledT += dt; if (LED.length && (ledT - (LED.last || 0)) > 0.08 && api.state !== 'act1' && api.state !== 'preshow') { LED.last = ledT; drawLED(ledT); } });

  // ---- two flown trusses over the stage: PAR cans and moving heads (fly in during the interval)
  var A2LAMPS = [];
  function flownTruss(id, z, y) {
    var pc = piece(id, null, P(0, y, z)), g = pc.group;
    boxTruss(g, 14.0, 0.4, { mat: 'alu' });
    var parMat = keep(new THREE.MeshBasicMaterial({ color: 0xffa040, toneMapped: false })), pars = [];
    for (var i = 0; i < 10; i++) { var x = -6.3 + i * 1.4; pars.push(parCan(g, x, -0.2, 0.0, i % 2 ? 0.35 : -0.35, 0, parMat)); }
    var pe = lamp(id + '-pars', g, { mesh: pars[0], kind: 'par', color: 0xffa040, level: 0.9,
      extra: (function () {
        var gl = glowPoints(g, pars.map(function (l) { return posIn(l, g); }), 0.7, 0xffa040);
        // the ten beams as one mesh in the truss's frame
        var bm = keep(new THREE.MeshBasicMaterial({ map: beamTex(), color: 0xffa040, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, opacity: 0.1 }));
        var parts = [], inv = new THREE.Matrix4().copy(g.matrixWorld).invert();
        pars.forEach(function (l) { var b = new THREE.CylinderGeometry(0.1, 1.1, 1, 16, 1, true); b.translate(0, -0.5, 0); b.applyMatrix4(new THREE.Matrix4().makeScale(1, 7, 1)); b.applyMatrix4(new THREE.Matrix4().makeRotationX(-Math.PI / 2)); l.updateMatrixWorld(true); var m = new THREE.Matrix4().multiplyMatrices(inv, l.matrixWorld); m.scale(new V3(1 / 0.105, 1 / 0.105, 1 / 0.105)); b.applyMatrix4(m); parts.push(b.toNonIndexed()); b.dispose(); });
        var beams = new THREE.Mesh(mergeGeos(parts), bm); beams.userData.lamp = true; beams.renderOrder = 6; g.add(beams);
        pars.forEach(function (l, i) { if (i) l.userData.lamp = false; });
        return function (c, k, on) { bm.color.copy(c); bm.opacity = 0.09 * k; gl.material.color.copy(c); gl.material.opacity = 0.8 * k; gl.visible = on; beams.visible = on && api.beams; }; })() });
    A2LAMPS.push(pe);
    var cols = [0xff3aa0, 0x3a8bff, 0xffffff, 0x9a40ff];
    for (i = 0; i < 4; i++) {
      var mx = -5.2 + i * 3.47, lm = keep(new THREE.MeshBasicMaterial({ color: cols[i], toneMapped: false }));
      var mv = movingHead(g, mx, -0.2, 0.25, true, lm);
      var tilt = 0.35 + 0.15 * (i % 2), pan = (i - 1.5) * 0.25;
      mv.yoke.rotation.y = pan; mv.head.rotation.x = Math.PI / 2 + tilt;
      var ml = lamp(id + '-mover-' + (i + 1), mv.head, { mesh: mv.lens, kind: 'mover', color: cols[i], level: 0.9,
        beam: { len: 9, r: 0.7, r0: 0.08, dir: [0, 0, 1] }, beamA: 0.1 });
      ml.yoke = mv.yoke; ml.head = mv.head; ml.phase = i * 1.3 + z; A2LAMPS.push(ml);
    }
    mesh(g, tube([[-7, 0.2, 0.15], [0, 0.25, 0.2], [7, 0.2, 0.15]], 0.025, 6, 12), 'cable');
    [-6.6, 6.6].forEach(function (lx) { mesh(g, cyl(0.006, 0.006, 16, 4, true), 'blackSteel', lx, 8.2, 0); mesh(g, rbox(0.12, 0.16, 0.08, 0.02, 1), 'paintBlack', lx, 0.3, 0); });
    arrive(id, [0, FLY + 2, z], [], [0, y, z], mm('8:00') + (z > 0 ? 0 : 25), 70, ['fly-1', 'fly-2', 'lx-head'], 'flown in to its trim');
    return pc;
  }
  flownTruss('a2-truss-front', 0.6, 6.9); flownTruss('a2-truss-mid', -3.2, 7.1);
  // the movers sweep slowly when nobody drives them (api.autoMovers)
  api.autoMovers = true;
  onTick(function (dt, t) { if (!api.autoMovers) return; A2LAMPS.forEach(function (l) { if (l.kind !== 'mover') return; l.yoke.rotation.y = Math.sin(t * 0.45 + l.phase) * 0.6; l.head.rotation.x = Math.PI / 2 + 0.35 + Math.sin(t * 0.31 + l.phase * 1.7) * 0.25; }); });

  // ---- the fallen truss's ring of caution tape, its cone, the Christmas lights wound round it (Encore)
  (function () {
    var posts = [[-6.9, 0.3], [-4.6, 1.3], [-2.0, 2.6], [2.5, 3.3], [2.4, 4.6], [-2.6, 4.3], [-5.2, 3.0], [-7.2, 1.9]];
    // eight posts, each carried on from the stage-left wing along the front and set down; then the tape is run round
    posts.forEach(function (p, i) {
      var id = 'truss-post-' + (i + 1), pc = piece(id, null, P(p[0], 0, p[1]));
      stanchion(pc.group, 0, 0, 1.0);
      var t0 = mm('9:00') + i * 7, lane = 4.85;
      track(id, [[0, 12.8, 0.3, lane + 0.2], [t0, 12.8, 0.3, lane + 0.2], [t0 + 26, p[0] + 0.6, 0.3, lane], [t0 + 32, p[0], 0.3, p[1]], [t0 + 34, p[0], 0, p[1]]],
        { who: ['props', 'asm-sr'], how: 'carried on along the front and set down round the fallen truss' });
    });
    var tp = piece('truss-tape', null, P(0, 0, 0)), tg = tp.group; track('truss-tape', [[0, 0, 0, 0], [1, 0, 0, 0]], { how: 'the tape is run round the posts once they are set' });
    var runs = []; for (var r = 0; r < posts.length; r++) { var before = tg.children.length; tapeRun(tg, [posts[r], posts[(r + 1) % posts.length]], 0.9, 0.12); runs.push(tg.children.slice(before)); }
    runs.forEach(function (list, i) { list.forEach(function (m) { m.userData.live = true; m.userData.freeze = true; }); });
    atT(function (T) { runs.forEach(function (list, i) { var u = smooth((T - mm('10:00') - i * 6) / 6); list.forEach(function (m) { var n = m.geometry.index.count; m.geometry.setDrawRange(0, Math.floor(n * u / 6) * 6); m.visible = u > 0.001; }); }); });
    // the cone: Kyle's headlight finds it
    var cn = piece('traffic-cone', null, P(-2.2, 0.62, 3.4, 0, 0, 0)), cg = cn.group;
    mesh(cg, lathe('cone', [[0, 0.5], [0.03, 0.49], [0.17, 0.02], [0.19, 0.02], [0.19, 0], [0, 0]], 24), 'coneOrange', 0, 0, 0);
    mesh(cg, rbox(0.4, 0.035, 0.4, 0.01, 1), 'rubberBlack', 0, 0.018, 0);
    mesh(cg, lathe('coneBand', [[0.095, 0.31], [0.115, 0.25], [0.13, 0.22], [0.112, 0.27]], 24), 'paintWhite', 0, 0, 0);
    mesh(cg, lathe('coneBand2', [[0.135, 0.18], [0.155, 0.12], [0.165, 0.1], [0.148, 0.15]], 24), 'paintWhite', 0, 0, 0);
    arrive('traffic-cone', [12.5, 1.0, 4.6], [[5.0, 1.0, 4.6], [-1.6, 1.2, 4.2]], [-2.2, 0.62, 3.4], mm('9:40'), 40, ['props'], 'carried on and set on the truss at its bend: the town\'s idea of a safety barrier');
    var xs = bulbString('xmas-truss', J, [[-6.4, 1.2, 1.2], [-4.3, 0.85, 2.3], [-2.2, 0.45, 3.4], [-0.1, 0.45, 3.7], [2.0, 0.45, 4.0]], 60, { channel: 113, colors: [0xff3030, 0x30ff50, 0x3080ff, 0xffd040, 0xff60e0] });
    xs.setDrawn(0); xs.set(null, 0);
    api.setXmasTruss = function (u) { xs.setDrawn(u); };
  })();

  // ---- the town's lights: Christmas strings along the amps (paid out), the goal light, the disco ball (flown in)
  (function () {
    var xa = bulbString('xmas-amps', J, [[-5.0, 2.25, -4.28], [-2.5, 2.05, -4.28], [0, 2.25, -4.28], [2.5, 2.05, -4.28], [5.0, 2.25, -4.28]], 80, { channel: 112, color: 0xffe9b0 });
    xa.setDrawn(0);
    atT(function (T) { xa.setDrawn(Math.max(0, Math.min(1, (T - mm('9:30')) / 90))); });
    var gl = piece('goal-light', null, P(-4.5, 2.2, -4.6)), g = gl.group;
    mesh(g, rbox(0.2, 0.06, 0.2, 0.02, 1), 'paintBlack', 0, 0.03, 0);
    var dome = mesh(g, lathe('goalDome', [[0, 0.3], [0.08, 0.28], [0.12, 0.18], [0.12, 0.06], [0, 0.06]], 20), std('goalRed', { color: 0xc81010, roughness: 0.2, transparent: true, opacity: 0.85, emissive: 0xff1010, emissiveIntensity: 0.2 }), 0, 0, 0);
    var beacon = grp(g, 'rotor', 0, 0.16, 0); beacon.userData.live = true;
    var bm = keep(new THREE.MeshBasicMaterial({ color: 0xff2020, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    var bc = new THREE.Mesh(cached('goalBeam', function () { var b = new THREE.ConeGeometry(0.9, 3.5, 16, 1, true); b.rotateZ(Math.PI / 2); b.translate(1.75, 0, 0); return b; }), bm); bc.userData.lamp = true; beacon.add(bc);
    var ge = lamp('goal-light', g, { mesh: dome, channel: 114, kind: 'beacon', color: 0xff2020, level: 0, glow: 0.8, glowAt: [0, 0.18, 0], extra: function (c, k, on) { bc.visible = on && api.beams; bm.opacity = 0.14 * k; } });
    onTick(function (dt, t) { beacon.rotation.y = t * 6; });
    arrive('goal-light', [12.5, 1.2, -1.0], [[6.0, 1.2, -3.9]], [-4.5, 2.2, -4.6], mm('9:30'), 45, ['lx-deck'], 'carried on and clamped on the amplifier wall');
    var db = piece('disco-ball', null, P(0, 5.4, 0.5)), d = db.group;
    var ballTex = proc('mirrors', [256, 128], function (c, W, H) { for (var y = 0; y < H; y += 6) for (var x = 0; x < W; x += 6) { var v = rr(120, 255) | 0; c.fillStyle = 'rgb(' + v + ',' + v + ',' + (v + 10 > 255 ? 255 : v + 10) + ')'; c.fillRect(x, y, 5, 5); } });
    var ball = mesh(d, sph(0.35, 32, 20), std('discoBall', { map: ballTex.map, metalness: 0.8, roughness: 0.18, envMapIntensity: 3.0, color: 0xffffff, emissive: 0x303038 }), 0, 0, 0); ball.userData.live = true;
    mesh(d, cyl(0.004, 0.004, 15, 4, true), 'blackSteel', 0, 7.8, 0);
    mesh(d, cyl(0.04, 0.04, 0.06, 10), 'chrome', 0, 0.38, 0);
    var de = lamp('disco-ball', d, { mesh: ball, channel: 115, kind: 'mirrorball', color: 0xffffff, level: 0, glow: 1.2 });
    onTick(function (dt, t) { ball.rotation.y = t * 0.6; });
    arrive('disco-ball', [0, FLY + 3, 0.5], [], [0, 5.4, 0.5], mm('8:40'), 60, ['fly-1'], 'flown in on its line from the grid');
  })();

  // ---- the string section: bentwood chairs, music stands, a cello on its side, violin cases (two groups)
  function chair(parent, x, z, ry) {
    var c = grp(parent, 'chair', x, 0, z, ry);
    mesh(c, rbox(0.42, 0.03, 0.42, 0.012, 1), 'woodDark', 0, 0.46, 0);
    mesh(c, rbox(0.4, 0.3, 0.02, 0.01, 1), 'woodDark', 0, 0.75, -0.2, -0.12);
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (k) { mesh(c, barGeo([k[0] * 0.18, 0.45, k[1] * 0.18], [k[0] * 0.2, 0.0, k[1] * 0.2], 0.011, 6), 'chrome'); });
    mesh(c, barGeo([-0.19, 0.45, -0.19], [-0.19, 0.9, -0.24], 0.01, 6), 'chrome'); mesh(c, barGeo([0.19, 0.45, -0.19], [0.19, 0.9, -0.24], 0.01, 6), 'chrome');
    return c;
  }
  function musicStand(parent, x, z, ry) {
    var s = grp(parent, 'stand', x, 0, z, ry);
    for (var i = 0; i < 3; i++) { var a = i * 2.094; mesh(s, barGeo([0, 0.3, 0], [Math.cos(a) * 0.25, 0, Math.sin(a) * 0.25], 0.007, 5), 'paintBlack'); }
    mesh(s, cyl(0.01, 0.01, 0.95, 6), 'paintBlack', 0, 0.6, 0);
    mesh(s, rbox(0.5, 0.34, 0.01, 0.005, 1), 'paintBlack', 0, 1.15, 0.03, -0.45);
    mesh(s, rbox(0.42, 0.28, 0.004, 0.001, 1), 'plasticWhite', 0, 1.16, 0.045, -0.45);
    return s;
  }
  function cello(parent, x, y, z, rz, ry) {
    var c = grp(parent, 'cello', x, y, z, ry || 0); c.rotation.z = rz || 0;
    var body = extrude('celloBody', (function () { var pts = []; for (var i = 0; i <= 40; i++) { var a = i / 40 * Math.PI * 2, r = 0.22 + 0.06 * Math.cos(2 * a) + 0.03 * Math.cos(a); pts.push([Math.sin(a) * r * 0.95, Math.cos(a) * 0.38 + 0.06 * Math.cos(a) * Math.cos(2 * a)]); } return pts; })(), 0.12, 0.02);
    mesh(c, body, std('varnish', { color: 0x7a3a14, roughness: 0.18, metalness: 0.05, envMapIntensity: 1.2 }), 0, 0.42, 0);
    mesh(c, rbox(0.05, 0.6, 0.04, 0.01, 1), 'paintBlack', 0, 1.05, 0.03);
    mesh(c, cyl(0.008, 0.008, 0.35, 6), 'chrome', 0, 0.02, 0);
    return c;
  }
  [['strings-sl', 6.9, 1], ['strings-sr', -6.9, -1]].forEach(function (s) {
    var pc = piece(s[0], null, P(s[1], 0, -1.9)), g = pc.group;
    var ang = s[2] > 0 ? -0.5 : 0.5;
    [[-1.0, 0.4], [0, 0.0], [1.0, -0.3]].forEach(function (p, i) { var cx = p[0] * s[2]; chair(g, cx, p[1], ang + Math.PI); musicStand(g, cx - 0.25 * s[2], p[1] + 0.55, ang + Math.PI); });
    if (s[2] > 0) cello(g, 1.4, 0.13, 0.6, Math.PI / 2 - 0.1, 0.4); else roadCase(g, 0.75, 0.22, 0.3, { name: 'violin case', stencil: 'VIOLIN 2', casters: false, label: 'BACKLINE', tape: '#e2b21c' }).position.set(-1.4, 0, 0.6);
    blob(g, 3.0, 1.6, 0, 0, 0.1, 0, 0.5);
    if (s[2] > 0) arrive(s[0], [12.5, 0, 1.0], [[6.9, 0, 1.0]], [s[1], 0, -1.9], mm('10:00'), 60, ['props', 'props-2'], 'chairs and stands carried on and set in an arc');
    else arrive(s[0], [-12.0, 0, -1.9], [], [s[1], 0, -1.9], mm('10:20'), 50, ['props', 'props-2'], 'chairs and stands carried on and set in an arc');
  });

  // ---- guitars on stands, a bass; wedge monitors; mic stands; pyro pots and a low fogger downstage
  function guitarOutline(bass) {
    var pts = [], N = 36, k = bass ? 1.12 : 1;
    function hw(y) {                                                       // two bouts and a waist, a cutaway on the treble side
      var e1 = 1 - Math.pow((y + 0.07) / 0.165, 2), e2 = 1 - Math.pow((y - 0.1) / 0.125, 2);
      return Math.max(e1 > 0 ? 0.172 * Math.sqrt(e1) : 0, e2 > 0 ? 0.135 * Math.sqrt(e2) : 0);
    }
    for (var i = 0; i <= N; i++) { var y = -0.235 + 0.46 * i / N; pts.push([hw(y) * k, y * k]); }
    for (i = N; i >= 0; i--) { var y2 = -0.235 + 0.46 * i / N, c = y2 > 0.06 ? Math.max(0.35, 1 - (y2 - 0.06) * 4.2) : 1; pts.push([-hw(y2) * k * c, y2 * k]); }
    return pts.filter(function (p, j) { return j === 0 || Math.abs(p[0] - pts[j - 1][0]) + Math.abs(p[1] - pts[j - 1][1]) > 1e-4; });
  }
  function guitar(parent, x, z, ry, colour, bass) {
    var g = grp(parent, 'guitar', x, 0, z, ry);
    mesh(g, barGeo([-0.16, 0.0, 0.12], [0, 0.32, 0.02], 0.008, 6), 'paintBlack'); mesh(g, barGeo([0.16, 0.0, 0.12], [0, 0.32, 0.02], 0.008, 6), 'paintBlack');
    mesh(g, barGeo([0, 0.0, -0.22], [0, 0.6, -0.08], 0.008, 6), 'paintBlack'); mesh(g, barGeo([-0.16, 0.18, 0.08], [0.16, 0.18, 0.08], 0.01, 6), 'rubberBlack');
    var gb = grp(g, 'body', 0, 0.42, 0.04); gb.rotation.x = -0.2;
    var lac = std('gtr ' + colour, { color: colour, roughness: 0.12, metalness: 0.05, envMapIntensity: 1.6 });
    mesh(gb, extrude(bass ? 'bassBody2' : 'gtrBody2', guitarOutline(bass), 0.048, 0.01), lac, 0, 0, 0);
    var L = bass ? 0.86 : 0.62, top = (bass ? 0.26 : 0.23);
    mesh(gb, rbox(bass ? 0.05 : 0.046, L, 0.024, 0.008, 1), 'woodDark', 0, top + L / 2 - 0.08, 0.02);
    mesh(gb, rbox(bass ? 0.045 : 0.042, L - 0.06, 0.004, 0.001, 1), std('fretboard', { color: 0x2a1a10, roughness: 0.5 }), 0, top + L / 2 - 0.06, 0.034);
    for (var f = 0; f < 16; f++) mesh(gb, rbox(0.044, 0.002, 0.003, 0, 0), 'chrome', 0, top - 0.04 + f * (L - 0.1) / 16 * (1 - f * 0.02), 0.037);
    var head = grp(gb, 'head', 0, top + L - 0.06, 0.02); head.rotation.x = -0.25;
    mesh(head, rbox(0.085, 0.17, 0.018, 0.012, 1), 'paintBlack', 0, 0.085, 0);
    for (var t = 0; t < (bass ? 4 : 6); t++) mesh(head, cyl(0.007, 0.007, 0.03, 6), 'chrome', (t % 2 ? 0.05 : -0.05), 0.03 + Math.floor(t / 2) * 0.05, 0.0, 0, 0, Math.PI / 2);
    mesh(gb, rbox(0.075, 0.03, 0.012, 0.004, 1), 'paintBlack', 0, 0.05, 0.03); mesh(gb, rbox(0.075, 0.03, 0.012, 0.004, 1), 'paintBlack', 0, -0.07, 0.03);
    mesh(gb, rbox(0.09, 0.022, 0.012, 0.004, 1), 'chrome', 0, -0.13, 0.03);
    for (var s2 = 0; s2 < (bass ? 4 : 6); s2++) mesh(gb, cyl(0.0009, 0.0009, L + 0.12, 3, true), 'chrome', -0.015 + s2 * (0.03 / ((bass ? 4 : 6) - 1)), top + L / 2 - 0.15, 0.04);
    for (var k = 0; k < 3; k++) mesh(gb, cyl(0.012, 0.012, 0.016, 10), 'chrome', 0.09 + (k % 2) * 0.03, -0.12 - k * 0.035, 0.03, Math.PI / 2);
    mesh(gb, tube([[-0.1, -0.22, 0.01], [-0.18, -0.3, 0.06], [-0.05, -0.4, 0.1], [0.12, -0.36, 0.05]], 0.012, 4, 10), 'paintBlack');
    return g;
  }
  // carried on from a wing: along a lane (z), then in to the spot (via x first if given), lifted to a carrying height
  function carry(id, to, side, t0, dur, o) {
    o = o || {};
    var lane = o.lane === undefined ? 1.0 : o.lane, wx = side > 0 ? 12.8 : -12.2, cy = o.cy === undefined ? 0.6 : o.cy, ry = to[3] || 0;
    var keys = [[0, wx, cy, lane, 0, ry, 0], [t0, wx, cy, lane, 0, ry, 0]];
    if (o.via !== undefined) { keys.push([t0 + dur * 0.5, o.via, cy, lane, 0, ry, 0]); keys.push([t0 + dur * 0.8, o.via, cy, to[2], 0, ry, 0]); }
    else keys.push([t0 + dur * 0.7, to[0], cy, lane, 0, ry, 0]);
    keys.push([t0 + dur - 2, to[0], cy, to[2], 0, ry, 0]); keys.push([t0 + dur, to[0], to[1], to[2], 0, ry, 0]);
    return track(id, keys, { who: o.who || ['props-2', 'snd-a2'], how: o.how || 'carried on from the wing and set' });
  }
  (function () {
    [['guitar-1', -1.7, 0.9, 0.2, 0xb0201a, false, 1], ['guitar-2', 1.7, 0.9, -0.2, 0x1d4f99, false, 1], ['bass-1', 5.65, -0.4, -0.4, 0xe8e2cf, true, 1]].forEach(function (q, i) {
      var pc = piece(q[0], null, P(q[1], 0, q[2], 0, q[3] / DEG, 0)); guitar(pc.group, 0, 0, 0, q[4], q[5]);
      carry(q[0], [q[1], 0, q[2], q[3] / DEG], 1, mm('10:30') + i * 12, 40, { how: 'carried on in its stand and set', cy: 0.3 });
    });
    // wedges: angled monitors along the front of the platforms
    [-4.1, 0, 4.1].forEach(function (wx, i) {
      var wpc = piece('wedge-' + (i + 1), null, P(wx, 0, 1.2, 0, 180, 0)), w = grp(wpc.group, 'wedge', 0, 0, 0, 0);
      carry('wedge-' + (i + 1), [wx, 0, 1.2, 180], wx < -2 ? -1 : 1, mm('10:20') + i * 10, 40, { lane: 1.2, cy: 0.4, how: 'carried on by two and set facing the platform' });
      mesh(w, extrude('wedgeProf', [[-0.25, 0], [0.25, 0], [0.25, 0.12], [-0.1, 0.36], [-0.25, 0.36]], 0.6, 0.02), 'paintBlack', 0, 0, 0, 0, Math.PI / 2, 0);
      var gr = mesh(w, rbox(0.56, 0.36, 0.01, 0.005, 1), 'perfGrille', 0, 0.24, 0.07, -0.95);
      mesh(w, tube([[0, 0.05, -0.25], [0.1, 0.01, -0.6], [0.5, 0.01, -1.0]], 0.008, 5, 8), 'cable');
      blob(w, 0.7, 0.6, 0, 0, 0, 0, 0.6);
    });
    // pyro pots (black boxes with a nozzle and a fuse lead) along the front of the amp wall
    [[-5.3, -5.65, -1], [-2.0, -2.0, -1], [2.0, 2.0, 1], [5.3, 5.65, 1]].forEach(function (q, i) {
      var id = 'pyro-pot-' + (i + 1), pc = piece(id, null, P(q[0], 0, -3.85)), g = pc.group;
      mesh(g, rbox(0.25, 0.12, 0.25, 0.015, 1), 'paintBlack', 0, 0.06, 0); mesh(g, cyl(0.04, 0.05, 0.05, 10), 'steelDark', 0, 0.14, 0);
      decal(g, 0.2, 0.05, words('PYRO', '#111', '#f2c81c', FONT_BOLD, {}), 0, 0.06, 0.128, 0, 0, 0, { opaque: true });
      mesh(g, tube([[0, 0.03, -0.12], [0.1, 0.01, -0.3], [0.5, 0.01, -0.35]], 0.006, 5, 8), 'cable');
      carry(id, [q[0], 0, -3.85, 0], q[2], mm('9:50') + i * 8, 40, { via: q[1], cy: 0.5, how: 'carried on and set in front of the amplifier wall (Sparky\'s, checked twice)', who: ['props'] });
    });
    // floor cable runs of the concert, run out from the wings and taped (each revealed along its length as it is laid)
    var cpc = piece('cables-a2', P(0, 0, 0), P(0, 0, 0)), cg = cpc.group;
    var cruns = [[[-3.4, -2.0], [-2.0, -1.8], [-0.4, -1.9], [0.0, -2.0]], [[3.4, -2.0], [2.0, -1.85], [0.4, -1.9]], [[-9.6, -0.9], [-8.2, -0.9], [-6.0, 0.7], [-4.6, 0.95], [-4.1, 1.0]], [[9.6, 0.4], [8.0, 0.6], [5.5, 0.95], [4.1, 1.0]]];
    cruns.forEach(function (r, i) {
      var before = cg.children.length; floorCable(cg, r, 0.012, 0.013); var made = cg.children.slice(before);
      made.forEach(function (m) { m.userData.live = true; m.userData.freeze = true; });
      var cable = made[0], strips = made.slice(1), total = cable.geometry.index ? cable.geometry.index.count : cable.geometry.attributes.position.count;
      atT(function (T) { var u = Math.max(0, Math.min(1, (T - mm('10:00') - i * 15) / 40)); cable.geometry.setDrawRange(0, Math.floor(total * u / 3) * 3); cable.visible = u > 0;
        strips.forEach(function (s, k) { s.visible = (k + 1) / (strips.length + 1) < u - 0.05; }); });
    });
    // mic stands on the platforms' tops ride with them (laid flat until set up, stood up at 10:40)
    Object.keys(PLATS).forEach(function (k, i) {
      var top = PLATS[k].group.children.find(function (c) { return c.name === 'top'; });
      var ms = grp(top, 'mic stand', 0.3, 0, 0.6); ms.userData.live = true;
      for (var j = 0; j < 3; j++) { var a = j * 2.094; mesh(ms, barGeo([0, 0.12, 0], [Math.cos(a) * 0.25, 0.005, Math.sin(a) * 0.25], 0.007, 5), 'paintBlack'); }
      mesh(ms, cyl(0.009, 0.009, 1.35, 6), 'paintBlack', 0, 0.7, 0); mesh(ms, barGeo([0, 1.35, 0], [0, 1.55, 0.45], 0.007, 5), 'paintBlack');
      mesh(ms, lathe('mic', [[0, -0.1], [0.012, -0.09], [0.016, 0.0], [0.025, 0.03], [0.026, 0.07], [0, 0.09]], 12), 'paintBlack', 0, 1.53, 0.5, 1.2, 0, 0);
      ms.rotation.x = Math.PI / 2; ms.position.y = 0.02;
      atT(function (T) { var u = smooth((T - mm('10:40') - i * 5) / 6); ms.rotation.x = (1 - u) * Math.PI / 2; ms.position.y = 0.02 * (1 - u); });
    });
  })();

  // ---- the microphone in front of the curtain (Act Two scene 1), the puck on its base
  (function () {
    var pc = piece('mic-stand', null, P(4.0, 0, 5.55)), g = pc.group;
    mesh(g, cyl(0.13, 0.14, 0.02, 20), 'paintBlack', 0, 0.01, 0);
    mesh(g, cyl(0.038, 0.038, 0.025, 16), 'rubberBlack', 0, 0.033, 0);
    mesh(g, cyl(0.01, 0.01, 1.5, 8), 'paintBlack', 0, 0.77, 0);
    mesh(g, lathe('mic', [[0, -0.1], [0.012, -0.09], [0.016, 0.0], [0.025, 0.03], [0.026, 0.07], [0, 0.09]], 12), 'paintBlack', 0, 1.55, 0.03, 0.4, 0, 0);
    arrive('mic-stand', [12.5, 0, 4.9], [[6.0, 0, 4.9]], [4.0, 0, 5.55], mm('9:00'), 30, ['props'], 'carried on and set in front of the curtain line, a hockey puck taped to its base');
  })();
  // ---- the lectern: in the stage-left wing (it is set in the dark after Stage Fright: api.setLectern(1))
  (function () {
    var pc = piece('lectern', P(12.6, 0, 4.2), P(12.6, 0, 4.2)), g = pc.group;
    mesh(g, extrude('lectern', [[-0.3, 0], [0.3, 0], [0.24, 1.0], [0.34, 1.15], [-0.34, 1.15], [-0.24, 1.0]], 0.5, 0.015), 'woodDark', 0, 0, 0);
    mesh(g, rbox(0.62, 0.03, 0.46, 0.01, 1), 'woodBrown', 0, 1.17, -0.02, 0.2);
    decal(g, 0.3, 0.3, function (x, w, h) { x.strokeStyle = '#c9a24a'; x.lineWidth = 6; x.beginPath(); x.arc(w / 2, h / 2, w * 0.38, 0, 7); x.stroke(); x.fillStyle = '#c9a24a'; fitText(x, 'R', w / 2, h / 2, w * 0.5, h * 0.5, 'Georgia, serif'); }, 0, 0.6, 0.27, 0, 0, 0, { res: 300 });
    blob(g, 0.7, 0.6, 0, 0, 0, 0, 0.6);
    api.setLectern = function (u) { u = Math.max(0, Math.min(1, u)); g.position.set(lerp(12.6, 6.2, smooth(u)), 0, lerp(4.2, 4.45, smooth(u))); };
  })();

  /* ================================================================ MORE DEPTH: floors, mats, tape, clutter, the LED header */
  // ---- spike tape and glow marks on the ice (both acts): the crew's map of the evening
  (function () {
    var pc = piece('spike-marks', P(0, 0, 0), P(0, 0, 0)), g = pc.group;
    var marks = [[-4.1, -0.6, '#e2b21c', 'SR'], [0, -0.6, '#e2b21c', 'C'], [4.1, -0.6, '#e2b21c', 'SL'], [0, 2.3, '#c22a22', 'LARS'], [-2.2, 3.4, '#2a5db0', '!'], [5.6, 1.6, '#2f9e4a', '6'], [-6.0, -2.4, '#ffffff', 'X'], [3.0, -5.6, '#ffffff', 'RACK'], [-3.0, -5.6, '#ffffff', 'PROPS'], [7.0, 2.8, '#e070c0', 'VIV']];
    marks.forEach(function (m, i) {
      decal(g, 0.36, 0.36, function (x, w, h) {
        x.fillStyle = m[2]; x.fillRect(w * 0.42, 0, w * 0.16, h); x.fillRect(0, h * 0.42, w, h * 0.16);
        x.fillStyle = 'rgba(0,0,0,0.75)'; x.font = 'bold ' + (h * 0.22) + 'px ' + FONT_NARROW; x.fillText(m[3], w * 0.6, h * 0.34); wear(x, w, h, 0.8);
      }, m[0], 0.014, m[1], -Math.PI / 2, 0, rr(-0.3, 0.3), { res: 300 });
    });
    // scuffs and black rubber marks where the cases were dragged
    for (var i = 0; i < 14; i++) {
      decal(g, rr(0.8, 2.4), rr(0.12, 0.3), function (x, w, h) { for (var k = 0; k < 6; k++) { x.strokeStyle = 'rgba(30,30,34,' + rr(0.08, 0.3) + ')'; x.lineWidth = rr(1, 4); x.beginPath(); x.moveTo(0, rr(0, h)); x.bezierCurveTo(w * 0.3, rr(0, h), w * 0.6, rr(0, h), w, rr(0, h)); x.stroke(); } },
        rr(-8, 8), 0.013, rr(-6, 4.5), -Math.PI / 2, 0, rr(0, 3.1), { res: 120 });
    }
  })();

  // ---- Act One: rubber walkway mats over the ice from the dock (rolled up and carried off in the interval)
  function rollPiece(id, w, d, x, z, ry, matName, a1, t0, dur, toWing) {
    var pc = piece(id, a1 ? P(x, 0, z, 0, ry, 0) : null, a1 ? null : P(x, 0, z, 0, ry, 0)), g = pc.group;
    var flat = mesh(g, rbox(w, 0.012, d, 0.004, 1), matName, 0, 0.012, 0); flat.userData.live = true; flat.castShadow = false;
    var roll = mesh(g, cyl(0.09, 0.09, d, 16), matName, 0, 0.09, 0, Math.PI / 2, 0, 0); roll.userData.live = true;
    function set(u) {                                                         // u 0 laid .. 1 rolled (the roll at the -x end)
      var ww = Math.max(0.001, w * (1 - u)); flat.scale.x = ww / w; flat.position.x = w / 2 - ww / 2; flat.visible = u < 0.999;
      roll.position.x = w / 2 - ww; var r = 0.5 + u; roll.scale.set(r, 1, r); roll.position.y = 0.09 * r;
    }
    pc.setRoll = set;
    if (a1) {                                                                 // rolled up from its far end, then carried away
      set(0);
      track(id, [K(0, [x, 0, z], [0, ry, 0], { u: 0 }), K(t0, [x, 0, z], [0, ry, 0], { u: 0 }), K(t0 + dur * 0.5, [x, 0, z], [0, ry, 0], { u: 1 }),
        K(t0 + dur * 0.55, [x, 0.6, z], [0, ry, 0], { u: 1 }), K(t0 + dur, [toWing[0], 0.6, toWing[1]], [0, ry, 0], { u: 1 })],
        { who: ['local-3', 'props-2'], how: 'rolled up and carried off on a shoulder', show: [0, t0 + dur + 0.01], fn: function (T, p, s) { set(s.u); } });
    } else {                                                                  // carried on rolled, laid out across its place
      set(1);
      track(id, [K(0, [toWing[0], 0.6, toWing[1]], [0, ry, 0], { u: 1 }), K(t0, [toWing[0], 0.6, toWing[1]], [0, ry, 0], { u: 1 }), K(t0 + dur * 0.45, [x, 0.6, z], [0, ry, 0], { u: 1 }),
        K(t0 + dur * 0.5, [x, 0, z], [0, ry, 0], { u: 1 }), K(t0 + dur, [x, 0, z], [0, ry, 0], { u: 0 })],
        { who: ['deck-1', 'deck-2'], how: 'carried on as a roll and rolled out across its place', fn: function (T, p, s) { set(s.u); } });
    }
    return pc;
  }
  rollPiece('a1-mat-1', 5.0, 1.2, -4.6, 1.6, 20, 'rubberMat', true, mm('0:50'), 50, [-12.0, 2.0]);
  rollPiece('a1-mat-2', 4.0, 1.2, 4.0, 3.4, -8, 'rubberMat', true, mm('1:30'), 50, [12.5, 3.6]);
  // ---- Act Two: black dance vinyl rolled out under the band (after the scaffold is gone, before the risers come)
  std('vinylBlack', { color: 0x141416, roughness: 0.35, metalness: 0, map: WEAR.map, normalMap: WEAR.normalMap, normalScale: new THREE.Vector2(0.15, 0.15), envMapIntensity: 0.8 });
  rollPiece('a2-vinyl-1', 11.0, 1.7, 0, -2.75, 0, 'vinylBlack', false, mm('7:14'), 34, [-12.5, -2.75]);
  rollPiece('a2-vinyl-2', 11.0, 1.7, 0, -4.4, 0, 'vinylBlack', false, mm('7:20'), 34, [-12.5, -4.4]);
  (function () {                                                              // the vinyl's taped seams
    var pc = piece('a2-vinyl-tape', null, P(0, 0, 0)), g = pc.group;
    var t = mesh(g, rbox(11.0, 0.003, 0.05, 0, 0), 'paintWhite', 0, 0.026, -3.58); t.castShadow = false; t.userData.live = true;
    track('a2-vinyl-tape', [[0, 0, 0, 0], [1, 0, 0, 0]], { how: 'white tape run along the seam once both strips are down' });
    atT(function (T) { var u = smooth((T - mm('7:56')) / 14); t.scale.x = Math.max(0.001, u); t.position.x = -5.5 + 5.5 * u; t.visible = u > 0.001; });
  })();

  // ---- Act One: more layered clutter downstage left and up centre (struck to the wings)
  (function () {
    var pc = piece('a1-clutter-dsl', P(5.7, 0, 3.9, 0, -12, 0), null), g = pc.group;
    var c1 = roadCase(g, 1.2, 0.7, 0.7, { stencil: 'WINTER THUNDER TOUR\nAUDIO · RACK 3', label: 'SND', tape: '#2a5db0' }); c1.position.set(0, 0, 0);
    var c2 = roadCase(g, 0.9, 0.5, 0.6, { casters: false, stencil: 'GAFFER\nSPARES', label: 'PROPS', tape: '#e2b21c', shadow: false }); c2.position.set(0.1, 0.81, 0.02); c2.rotation.y = 0.12;
    var c3 = roadCase(g, 0.6, 0.4, 0.45, { casters: false, stencil: 'DI', label: 'SND', tape: '#2a5db0' }); c3.position.set(-0.95, 0, 0.25); c3.rotation.y = -0.4;
    coil(g, 0.9, 0, 0.75, 0.28, 0.012); coil(g, 0.95, 0.03, 0.75, 0.22, 0.01, { turns: 3, mat: 'paintOrange' });
    mesh(g, rbox(0.5, 0.02, 0.35, 0.005, 1), 'plasticWhite', 0.05, 1.33, 0.0, 0, 0.2, 0);                       // a set list taped on top
    decal(g, 0.48, 0.33, function (x, w, h) { x.fillStyle = '#fbfbf8'; x.fillRect(0, 0, w, h); x.fillStyle = '#222'; x.font = 'bold 13px ' + FONT_NARROW; ['SET LIST', '1 OVERTURE', '2 LOAD-IN', '3 THUNDER', '4 ???', '5 ENCORE (IF)'].forEach(function (l, i) { x.fillText(l, 8, 18 + i * 17); }); }, 0.05, 1.342, 0.0, -Math.PI / 2, 0, -0.2, { res: 500 });
    track('a1-clutter-dsl', [[0, 5.7, 0, 3.9, 0, -12, 0], [mm('1:40'), 5.7, 0, 3.9, 0, -12, 0], [mm('2:50'), 13.0, 0, 3.9, 0, -12, 0]], { who: ['deck-3', 'deck-4'], how: 'rolled into the stage-left wing' });
    var pal = piece('a1-pallet', P(0.6, 0, -6.4, 0, 6, 0), null), pg = pal.group;
    mesh(pg, rbox(1.2, 0.14, 1.0, 0.005, 1), 'woodWorn', 0, 0.07, 0);
    for (var k = 0; k < 5; k++) mesh(pg, rbox(0.14, 0.02, 1.0, 0.002, 1), 'woodWorn', -0.5 + k * 0.25, 0.15, 0);
    cardboard(pg, -0.3, 0.16, -0.22, 0.05, 0.5, 0.36, 0.42, 'T-SHIRTS · L'); cardboard(pg, 0.28, 0.16, -0.2, -0.04, 0.5, 0.36, 0.42, 'T-SHIRTS · M');
    cardboard(pg, -0.28, 0.16, 0.25, 0.1, 0.5, 0.36, 0.42, 'HOODIES'); cardboard(pg, 0.0, 0.52, 0.0, 0.3, 0.5, 0.36, 0.42, 'WRISTBANDS');
    mesh(pg, rbox(1.22, 0.9, 1.02, 0.01, 1), std('shrinkWrap', { color: 0xeef4ff, roughness: 0.15, transparent: true, opacity: 0.18, depthWrite: false }), 0, 0.6, 0);
    blob(pg, 1.3, 1.1, 0, 0, 0, 0, 0.7);
    track('a1-pallet', [[0, 0.6, 0, -6.4, 0, 6, 0], [mm('1:10'), 0.6, 0, -6.4, 0, 6, 0], [mm('2:40'), -15.0, 0, -5.4, 0, 6, 0]], { who: ['props-2'], how: 'pallet-jacked along the back of the rink into the stage-right wing' });
  })();

  // ---- the dock wall: grime streaks, a caged bulkhead lamp over the door
  (function () {
    var g = DOCK.pc.group;
    decal(g, 4.9, 7.0, function (x, w, h) {
      for (var i = 0; i < 40; i++) { var sx = rr(0, w), gr = x.createLinearGradient(0, h * rr(0.1, 0.5), 0, h); gr.addColorStop(0, 'rgba(30,22,14,0)'); gr.addColorStop(1, 'rgba(30,22,14,' + rr(0.1, 0.35) + ')'); x.fillStyle = gr; x.fillRect(sx, 0, rr(4, 18), h); }
      var g2 = x.createLinearGradient(0, h, 0, h * 0.75); g2.addColorStop(0, 'rgba(25,20,15,0.6)'); g2.addColorStop(1, 'rgba(25,20,15,0)'); x.fillStyle = g2; x.fillRect(0, 0, w, h);
      x.clearRect(w * 0.17, h * 0.53, w * 0.66, h * 0.47);                         // not over the door
    }, 0, 3.5, 0.158, 0, 0, 0, { res: 60 });
    var bh = grp(g, 'bulkhead', 0, 4.25, 0.2);
    mesh(bh, rbox(0.3, 0.2, 0.14, 0.04, 2), 'paintBlack', 0, 0, 0);
    for (var i = 0; i < 4; i++) mesh(bh, rbox(0.012, 0.18, 0.02, 0.003, 1), 'blackSteel', -0.09 + i * 0.06, 0, 0.08);
    var bulb = mesh(bh, rbox(0.22, 0.13, 0.04, 0.03, 2), new THREE.MeshBasicMaterial({ color: 0xffd08a, toneMapped: false }), 0, 0, 0.06);
    lamp('dock-bulkhead', bh, { mesh: bulb, kind: 'worklight', color: 0xffd08a, level: 0.9, glow: 1.4, real: 'spot', lightI: 40, range: 7, angle: 0.9, beam: { len: 3.2, r: 1.6, r0: 0.12, dir: [0, -1, 0.35] }, beamA: 0.05 });
  })();

  // ---- the LED header over the banner, between the towers: the tour's name scrolling
  var LEDH = null;
  (function () {
    var pc = piece('led-header', null, P(0, 4.47, -5.45)), g = pc.group;
    var W = 9.6, H = 0.78;
    mesh(g, rbox(W + 0.1, H + 0.1, 0.14, 0.02, 1), 'paintBlack', 0, H / 2, -0.06);
    var c = cnv(1024, 104), m = new THREE.MeshBasicMaterial({ map: ctex(c, true), toneMapped: false }); keep(m);
    var face = mesh(g, plane(W, H), m, 0, H / 2, 0.012); face.userData.lamp = true; face.castShadow = false;
    mesh(g, rbox(W + 0.3, 0.08, 0.08, 0.02, 1), 'alu', 0, H + 0.08, 0);
    [-4.2, 4.2].forEach(function (lx) { mesh(g, cyl(0.005, 0.005, 14, 4, true), 'blackSteel', lx, H + 7.1, 0); });
    LEDH = { c: c, m: m };
    lamp('led-header', g, { mesh: face, kind: 'video', color: 0xffffff, level: 1 });
    arrive('led-header', [0, FLY + 1, -5.45], [], [0, 4.47, -5.45], mm('8:10'), 60, ['fly-1', 'fly-2'], 'flown in on its bar over the banner');
  })();
  function drawHeader(t) {
    var x = LEDH.c.getContext('2d'), W = LEDH.c.width, H = LEDH.c.height;
    var g = x.createLinearGradient(0, 0, W, 0); g.addColorStop(0, '#0a1440'); g.addColorStop(0.5, '#2a0d4a'); g.addColorStop(1, '#0a1440'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.font = 'bold 70px ' + FONT_BOLD; x.textBaseline = 'middle'; x.fillStyle = '#ffffff';
    var msg = '  WINTER THUNDER TOUR  ✶  STOP 47  ✶  MOOSE ELBOW  ✶  POP. 212  ✶  THE TRANS-SASKATCHEWAN ORCHESTRA  ✶', mw = x.measureText(msg).width, off = -((t * 160) % mw);
    x.fillText(msg, off, H / 2); x.fillText(msg, off + mw, H / 2);
    x.fillStyle = 'rgba(0,0,0,0.35)'; for (var gx = 0; gx < W; gx += 4) x.fillRect(gx, 0, 1, H); for (var gy = 0; gy < H; gy += 4) x.fillRect(0, gy, W, 1);
    LEDH.m.map.needsUpdate = true;
  }
  drawHeader(0);
  onTick(function (dt, t) { if (api.state !== 'act1' && api.state !== 'preshow' && (t - (LEDH.last || 0)) > 0.05) { LEDH.last = t; drawHeader(t); } });

  // ---- the drum riser's gong (from the overture's props) and drum mics
  (function () {
    var pc = piece('gong', null, P(1.9, 0, -4.0)), g = pc.group;
    mesh(g, barGeo([-0.55, 0, 0], [-0.55, 1.35, 0], 0.02, 8), 'paintBlack'); mesh(g, barGeo([0.55, 0, 0], [0.55, 1.35, 0], 0.02, 8), 'paintBlack'); mesh(g, barGeo([-0.6, 1.35, 0], [0.6, 1.35, 0], 0.022, 8), 'paintBlack');
    [-0.55, 0.55].forEach(function (lx) { mesh(g, rbox(0.06, 0.04, 0.5, 0.01, 1), 'paintBlack', lx, 0.02, 0); });
    var disc = mesh(g, lathe('gong', [[0, 0.01], [0.08, 0.012], [0.1, 0.0], [0.42, -0.006], [0.46, 0.02], [0.47, 0.03], [0.45, 0.035]], 40), 'brass', 0, 0.82, 0, Math.PI / 2, 0, 0);
    [-0.25, 0.25].forEach(function (lx) { mesh(g, cyl(0.004, 0.004, 0.3, 4, true), 'paintBlack', lx, 1.15, 0, 0, 0, lx > 0 ? -0.5 : 0.5); });
    arrive('gong', [13.0, 0, -2.4], [[2.0, 0, -2.4]], [1.9, 0, -4.0], mm('8:30'), 60, ['props'], 'carried on in its frame and set behind the kit');
  })();

  /* ================================================================ THE THREE WAGONS (Act One's small places)
     Each is a group with a store and a play transform; api.setWagon(id, u) rolls it, 0 stored .. 1 playing.  They stay in
     their stores (out of sight) through the interval and Act Two. */
  var WAGONS = {};
  function wagon(id, store, play) {
    var pc = piece(id, P(store[0], 0, store[1], 0, store[2], 0), null);
    track(id, [[0, store[0], 0, store[1], 0, store[2], 0], [1, store[0], 0, store[1], 0, store[2], 0]], { how: 'stays in its store; rolled on only in Act One (api.setWagon)' });
    WAGONS[id] = { pc: pc, store: store, play: play, u: 0 };
    return pc.group;
  }
  api.setWagon = function (id, u) {
    var w = WAGONS[id]; if (!w) return; u = Math.max(0, Math.min(1, u)); w.u = u; var k = smooth(u), g = w.pc.group;
    g.position.set(lerp(w.store[0], w.play[0], k), 0, lerp(w.store[1], w.play[1], k)); g.rotation.set(0, lerp(w.store[2], w.play[2], k) * DEG, 0);
  };
  // ---- the crawl space under the centre platform: four feet of headroom, a plank ceiling with light through its gaps
  (function () {
    var g = wagon('wagon-crawl', [0, -3.5, 0], [0, 0.4, 0]);
    mesh(g, rbox(3.0, 0.08, 2.4, 0.01, 1), 'steelDark', 0, 0.04, 0);                                    // its low chassis
    var floor = mesh(g, rbox(2.96, 0.012, 2.36, 0.004, 1), std('crawlIce', { color: 0xc9d6de, roughness: 0.1 }), 0, 0.086, 0); floor.castShadow = false;
    mesh(g, rbox(2.96, 0.014, 0.3, 0.003, 1), 'paintBlue', 0, 0.09, 0.35);
    [-1, 1].forEach(function (s) { for (var p = 0; p < 6; p++) mesh(g, rbox(0.14, 0.04, 2.4, 0.005, 1), 'woodWorn', s * (0.95 + p * 0.1), 1.27, 0); });   // plank ceiling, a gap mid for the lift
    [[-1.45, -1.15], [1.45, -1.15], [-1.45, 1.15], [1.45, 1.15]].forEach(function (c) { mesh(g, cyl(0.03, 0.03, 1.22, 8), 'galv', c[0], 0.68, c[1]); });
    mesh(g, rbox(0.5, 0.9, 0.5, 0.02, 1), 'paintBlack', -1.15, 0.53, -0.8);
    mesh(g, cyl(0.04, 0.04, 0.7, 10), 'paintRed', -1.15, 0.7, -0.45, Math.PI / 2);
    var crate = grp(g, 'milk crate', 0.0, 0.09, 0.1);
    mesh(crate, rbox(0.36, 0.3, 0.36, 0.02, 1), 'plasticBlue', 0, 0.15, 0);
    var cs = roadCase(g, 0.9, 0.42, 0.5, { stencil: 'SPARE GAFFER TAPE', casters: false, label: 'PROPS', tape: '#e2b21c' }); cs.position.set(0.9, 0.09, -0.3);
    var bars = grp(g, 'light bars'); bars.userData.live = true;
    var bm = keep(new THREE.MeshBasicMaterial({ color: 0xfff2d0, transparent: true, opacity: 0.14, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    for (var b = 0; b < 5; b++) { var m = new THREE.Mesh(plane(0.03, 1.18), bm); m.position.set(-0.88 + b * 0.44 + (b > 2 ? 0.9 : 0), 0.66, rr(-0.8, 0.8)); m.userData.lamp = true; bars.add(m); }
    lamp('crawl-ceiling', g, { mesh: bars.children[0], channel: 118, kind: 'bars', color: 0xfff2d0, level: 0, extra: function (c, k, on) { bm.color.copy(c); bm.opacity = 0.16 * k; bars.visible = on; } });
  })();
  // ---- the locker room: the home team's, as a green room
  (function () {
    var g = wagon('wagon-locker', [11.6, 0.2, 0], [4.2, 1.6, 0]);
    mesh(g, rbox(4.0, 0.15, 2.4, 0.01, 1), 'rubberMat', 0, 0.075, 0);
    for (var i = 0; i < 8; i++) {                                                                       // a row of lockers along the back
      var lx = -1.75 + i * 0.5, lk = grp(g, 'locker', lx, 0.15, -1.0);
      mesh(lk, rbox(0.48, 1.8, 0.45, 0.01, 1), std('lockerGreen2', { color: 0x3f6b5a, roughness: 0.45, metalness: 0.4, map: WEAR.map }), 0, 0.9, 0);
      for (var v = 0; v < 4; v++) mesh(lk, rbox(0.3, 0.012, 0.01, 0.002, 1), 'steelDark', 0, 1.55 + v * 0.04, 0.226);
      mesh(lk, rbox(0.03, 0.12, 0.02, 0.005, 1), 'chrome', 0.17, 0.95, 0.23);
      decal(lk, 0.16, 0.08, words(String(i + 2), '#111', '#f6f4ec', FONT_BOLD, {}), 0, 1.45, 0.227, 0, 0, 0, { opaque: true });
    }
    [1.3, -1.1].forEach(function (bx) { mesh(g, rbox(0.4, 0.05, 1.6, 0.01, 1), 'woodBrown', bx, 0.6, 0.1); [-0.6, 0.6].forEach(function (bz) { mesh(g, rbox(0.06, 0.45, 0.06, 0.01, 1), 'steelDark', bx, 0.375, 0.1 + bz); }); });
    var ch = grp(g, 'carved chair', 0, 0.15, -0.45);
    mesh(ch, rbox(0.6, 0.08, 0.55, 0.02, 1), 'woodDark', 0, 0.48, 0); mesh(ch, rbox(0.62, 1.05, 0.08, 0.03, 2), 'woodDark', 0, 1.0, -0.25);
    mesh(ch, rbox(0.5, 0.06, 0.45, 0.03, 2), 'carpetRed', 0, 0.54, 0.02);
    [[-0.26, -0.22], [0.26, -0.22], [-0.26, 0.22], [0.26, 0.22]].forEach(function (c) { mesh(ch, lathe('chairLeg', [[0.035, 0], [0.025, 0.15], [0.04, 0.3], [0.028, 0.45]], 10), 'woodDark', c[0], 0, c[1]); });
    mesh(ch, sph(0.06, 10, 8), 'brass', -0.28, 1.56, -0.25); mesh(ch, sph(0.06, 10, 8), 'brass', 0.28, 1.56, -0.25);
    mesh(g, cyl(0.14, 0.14, 0.4, 16), 'plasticWhite', 0.6, 0.35, -0.5);
    var wb = grp(g, 'whiteboard', -1.3, 1.4, -0.76); mesh(wb, rbox(1.25, 0.95, 0.03, 0.01, 1), 'alu', 0, 0, 0);
    decal(wb, 1.2, 0.9, function (x, w, h) { x.fillStyle = '#fbfbf8'; x.fillRect(0, 0, w, h); x.strokeStyle = '#1b1b1d'; x.lineWidth = 3; for (var k = 0; k < 7; k++) { x.beginPath(); x.moveTo(rr(20, w - 20), rr(20, h - 20)); x.lineTo(rr(20, w - 20), rr(20, h - 20)); x.stroke(); } x.strokeStyle = '#c22a22'; for (k = 0; k < 4; k++) { x.beginPath(); x.arc(rr(40, w - 40), rr(40, h - 40), 14, 0, 7); x.stroke(); } x.fillStyle = '#2a5db0'; x.font = 'bold 22px ' + FONT_NARROW; x.fillText('POWER PLAY?', 20, h - 20); }, 0, 0, 0.017, 0, 0, 0, { res: 260 });
    var mir = grp(g, 'mirror', 0.0, 1.5, -0.77);
    mesh(mir, rbox(0.8, 1.0, 0.03, 0.01, 1), 'paintBlack', 0, 0, 0); mesh(mir, plane(0.7, 0.9), std('mirror', { color: 0x9fb4c2, roughness: 0.02, metalness: 1, envMapIntensity: 1.6 }), 0, 0, 0.017);
    var bulbs = []; for (var b = 0; b < 14; b++) { var t = b / 14, px = t < 0.5 ? -0.38 + t * 2 * 0.76 : 0.38 - (t - 0.5) * 2 * 0.76, py = t < 0.5 ? 0.47 : -0.47; if (b % 7 === 0) { px = b ? 0.38 : -0.38; py = 0; } var bm2 = mesh(mir, sph(0.025, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe2b0, toneMapped: false }), px, py, 0.03); bm2.userData.lamp = true; bulbs.push(bm2); }
    bulbs.forEach(function (bb, i) { bb.material = bulbs[0].material; if (i) bb.userData.lamp = false; });
    lamp('locker-mirror', mir, { mesh: bulbs[0], channel: 107, kind: 'bulbs', color: 0xffe2b0, level: 0.8, glow: 0.4 });
    var hooks = grp(g, 'hooks', 1.1, 1.45, -0.74); mesh(hooks, rbox(1.2, 0.06, 0.05, 0.01, 1), 'woodBrown', 0, 0.3, 0);
    [0xb3262b, 0x2a5db0, 0xe8e2cf, 0xb3262b].forEach(function (col, k) { var sw = mesh(hooks, rbox(0.26, 0.6, 0.06, 0.03, 2), std('sweater ' + col, { color: col, roughness: 0.95 }), -0.45 + k * 0.3, 0.0, 0.05, 0, 0, rr(-0.05, 0.05)); });
    for (var s = 0; s < 4; s++) mesh(g, rbox(0.03, 1.45, 0.07, 0.01, 1), 'woodBrown', 1.75 + s * 0.05, 0.87, -0.95 + s * 0.04, 0.05 * s, 0, -0.08);
    // the goalpost frame over it, with its fluorescent tubes (106; one flickers)
    var gp = std('goalRed2', { color: 0xc81010, roughness: 0.35, metalness: 0.3 });
    mesh(g, cyl(0.03, 0.03, 2.4, 10), gp, -1.9, 1.35, 0.9); mesh(g, cyl(0.03, 0.03, 2.4, 10), gp, 1.9, 1.35, 0.9); mesh(g, cyl(0.03, 0.03, 3.8, 10), gp, 0, 2.55, 0.9, 0, 0, Math.PI / 2);
    var tubeM = new THREE.MeshBasicMaterial({ color: 0xeef6ff, toneMapped: false }); keep(tubeM);
    var tb = mesh(g, cyl(0.02, 0.02, 1.4, 8), tubeM, -0.7, 2.48, 0.9, 0, 0, Math.PI / 2); tb.userData.lamp = true;
    var tb2 = mesh(g, cyl(0.02, 0.02, 1.4, 8), tubeM, 0.7, 2.48, 0.9, 0, 0, Math.PI / 2); tb2.userData.lamp = true;
    lamp('locker-tube', g, { mesh: tb, channel: 106, kind: 'fluorescent', color: 0xeef6ff, level: 0.9, glow: 0.8, real: 'point', lightI: 4, range: 5 });
    var clk = decal(g, 0.35, 0.35, function (x, w, h) { x.fillStyle = '#fbfbf8'; x.beginPath(); x.arc(w / 2, h / 2, w / 2 - 2, 0, 7); x.fill(); x.strokeStyle = '#1b1b1d'; x.lineWidth = 4; x.stroke(); x.beginPath(); x.moveTo(w / 2, h / 2); x.lineTo(w / 2 + 2, h * 0.18); x.moveTo(w / 2, h / 2); x.lineTo(w * 0.62, h / 2); x.stroke(); }, -0.65, 2.1, -0.77, 0, 0, 0, { res: 400 });
    blob(g, 4.0, 2.4, 0, 0, 0, 0, 0.6);
  })();
  // ---- truck six: the inside of an equipment truck, its open back to the house, its roll door upstage
  (function () {
    var g = wagon('wagon-truck', [11.9, 3.4, 90], [3.4, 2.4, 0]);
    mesh(g, rbox(2.6, 0.2, 3.6, 0.01, 1), 'woodWorn', 0, 0.1, 0);
    var wall = std('truckWall', { color: 0xcfd3d8 }, 'shutter');
    [-1.3, 1.3].forEach(function (wx) { mesh(g, rbox(0.05, 2.4, 3.6, 0.01, 1), wall, wx, 1.4, 0); for (var r = 0; r < 3; r++) mesh(g, rbox(0.03, 0.05, 3.5, 0.005, 1), 'alu', wx * 0.97, 0.7 + r * 0.6, 0); });
    mesh(g, rbox(2.6, 0.05, 3.6, 0.01, 1), wall, 0, 2.6, 0);
    var door = grp(g, 'truck door', 0, 0, -1.78); door.userData.live = true;
    for (var s = 0; s < 14; s++) mesh(door, rbox(2.5, 0.17, 0.03, 0.01, 1), 'shutter', 0, 0.28 + s * 0.17, 0);
    api.setTruckDoor = function (u) { door.position.y = Math.max(0, Math.min(1, u)) * 2.2; };
    roadCase(g, 0.9, 0.55, 0.6, { stencil: 'TRUCK 6', label: 'BACKLINE' }).position.set(-0.85, 0.2, -1.0);
    roadCase(g, 0.9, 0.55, 0.6, { stencil: 'TRUCK 6', label: 'LX' }).position.set(0.85, 0.2, -0.9);
    roadCase(g, 0.9, 0.3, 0.6, { stencil: 'SIT HERE', casters: false, label: 'PROPS' }).position.set(0.0, 0.2, 0.5);
    mesh(g, rbox(0.8, 0.5, 1.0, 0.08, 2), std('blankets', { color: 0x6c7480, roughness: 0.95 }, 'hessian'), -0.85, 0.45, 0.6);
    var amp = grp(g, 'practice amp', 0.85, 0.86, -0.9); mesh(amp, rbox(0.4, 0.35, 0.25, 0.02, 1), 'tolex', 0, 0.175, 0); mesh(amp, plane(0.34, 0.2), GRILLE, 0, 0.13, 0.127); mesh(amp, cyl(0.015, 0.015, 0.02, 8), 'chrome', 0.12, 0.3, 0.13, Math.PI / 2);
    var tl = grp(g, 'cage light', 0, 2.45, -0.4);
    for (var c = 0; c < 6; c++) mesh(tl, barGeo([0, 0, 0], [Math.cos(c) * 0.08, -0.14, Math.sin(c) * 0.08], 0.004, 4), 'blackSteel');
    var tlb = mesh(tl, sph(0.05, 10, 8), new THREE.MeshBasicMaterial({ color: 0xeef6ff, toneMapped: false }), 0, -0.1, 0);
    lamp('truck-light', tl, { mesh: tlb, channel: 110, kind: 'worklight', color: 0xeef6ff, level: 0.8, glow: 0.6 });
    blob(g, 2.6, 3.6, 0, 0, 0, 0, 0.6);
  })();

  /* ================================================================ THE HOUSE (api-local: world minus (77, 2.557, 0))
     The Van Wezel's house measured off its model (scenery handoff): a fan of 31 stepped rows about (0, 13.41) in three
     blocks, the side walls radial at 32.1 deg, three cross aisles, side aisles only 1.3-1.4 m.  Nothing stands on a seat
     or in a side aisle; in a cross aisle nothing is deeper than 0.45 m or taller than 1.3 m (>= 1.1 m stays clear); the
     pit (the lift at the stalls' level) holds only things under the deck; tall things fly. */
  var H = Object.assign({ centreZ: 13.41, pitFloor: -1.067, wallAngle: 32.1 }, opts.house || {});
  var CZ = H.centreZ, PF = H.pitFloor;
  var ROWS_A = [-0.98, -0.87, -0.74, -0.59, -0.44, -0.28, -0.11, 0.06, 0.24, 0.43, 0.62, 0.81, 1.01];
  var ROWS_B = [1.54, 1.75, 1.97, 2.18, 2.40, 2.62, 2.85, 3.08, 3.31, 3.54, 3.78, 4.01], ROWS_C = [4.64, 4.89, 5.14, 5.39, 5.64];
  function floorModel(x, z) {
    if (z > -0.15) return 0;
    var R = Math.hypot(x, CZ - z);
    if (R < 19.65) return PF;
    if (R < 31.8) return ROWS_A[Math.min(12, Math.floor((R - 19.65) / 0.95))];
    if (R < 33.45) return 1.01;
    if (R < 44.7) return ROWS_B[Math.min(11, Math.floor((R - 33.45) / 0.95))];
    if (R < 46.35) return 4.01;
    if (R < 51.0) return ROWS_C[Math.min(4, Math.floor((R - 46.35) / 0.95))];
    return 5.64;
  }
  var floorY = typeof H.floorY === 'function' ? H.floorY : floorModel;
  function polar(R, deg) { var a = deg * DEG; return [R * Math.sin(a), CZ - R * Math.cos(a)]; }
  function faceStage(x, z) { return Math.atan2(-x, CZ - z) / DEG; }          // the yaw that turns a piece's +z toward the stage
  function hpiece(id, x, y, z, ry) { var pc = piece(id, P(x, y, z, 0, ry || 0, 0), P(x, y, z, 0, ry || 0, 0), HOUSE); pc.zone = 'house'; return pc; }
  // a house track in [t, x, z, ry, dy] keys: y follows the floor (+dy)
  function htrack(id, keys, who, how, o) {
    o = o || {};
    return track(id, keys.map(function (k) { return [k[0], k[1], floorY(k[1], k[2]) + (k[4] || 0), k[2], 0, k[3] || 0, 0]; }), { who: who, how: how, fn: o.fn, show: o.show });
  }
  var DOOR_UNDER = [-4.1, 0.9];                                            // under the stage, behind the pit door (out of sight)

  /* ---------------------------------------------------------------- the pit */
  var SUBS = [-2.35, -1.4, 1.45, 2.4, 3.35, 4.3, 5.25, 6.2];
  var CASE_A1 = [[-2.8, -0.55, 0], [1.0, -0.55, 3], [2.0, -0.6, -4], [7.7, -0.6, 5], [-6.2, -1.3, 25], [-5.6, -2.6, -10], [0.1, -2.5, 8], [-1.25, -2.65, -15]];
  var caseOrder = [6, 7, 5, 4, 3, 2, 1, 0];                                // the farthest stacks fill first
  CASE_A1.forEach(function (c, i) {
    var id = 'hd-case-' + String(i + 1).padStart(2, '0'), pc = hpiece(id, c[0], PF, c[1], c[2]);
    roadCase(pc.group, 0.9, 0.64, 0.6, { truck: 31 - i, grille: false, side: pick(['FRAGILE', 'SUB ' + (i + 1), 'THIS WAY UP']), label: pick(['SND', 'LX', 'BACKLINE']) });
    // its back (-z) is a speaker grille: Act Two spins it round to face the house as a sub under the lip
    mesh(pc.group, rbox(0.82, 0.56, 0.02, 0.006, 1), 'perfGrille', 0, 0.11 + 0.32, -0.308);
    mesh(pc.group, cyl(0.2, 0.2, 0.01, 24), 'black', 0, 0.43, -0.31, Math.PI / 2);
    var to = SUBS[i], k = caseOrder.indexOf(i), t0 = mm('0:40') + k * 30;
    var keys = [[0, c[0], c[1], c[2]], [t0, c[0], c[1], c[2]]];
    if (c[1] < -1.0) keys.push([t0 + 6, c[0], -1.0, c[2]]);
    keys.push([t0 + 20, (c[0] + to) / 2, -1.0, 90]); keys.push([t0 + 32, to, -1.0, 180]); keys.push([t0 + 37, to, -0.52, 180]);
    htrack(id, keys, ['local-1', 'local-2'], 'rolled on its casters along the stage\'s front wall and spun to show its grille: a sub under the lip');
  });
  // the prop table: stays, becomes monitor world (its sign board flips; a mixer is carried to it)
  (function () {
    var pc = hpiece('hd-proptable', -0.8, PF, -0.6, 0), g = pc.group;
    foldingTable(g, 2.0, 0.75, 0.76);
    decal(g, 1.9, 0.68, function (x, w, h) { x.strokeStyle = 'rgba(240,240,235,0.9)'; x.lineWidth = 4; x.fillStyle = 'rgba(240,240,235,0.9)'; x.font = 'bold 14px ' + FONT_NARROW;
      [['CROWN', 0.05, 0.1, 0.25, 0.3], ['GAVEL', 0.35, 0.1, 0.2, 0.25], ['XMAS LTS', 0.6, 0.1, 0.32, 0.35], ['FLASHLIGHT', 0.05, 0.55, 0.3, 0.3], ['PUCK', 0.4, 0.6, 0.12, 0.2]].forEach(function (b) { x.strokeRect(b[1] * w, b[2] * h, b[3] * w, b[4] * h); x.fillText(b[0], b[1] * w + 4, (b[2] + b[4]) * h - 6); }); }, 0, 0.781, 0, -Math.PI / 2, 0, 0, { res: 260 });
    mesh(g, torus(0.07, 0.02, 6, 16), 'brass', -0.7, 0.8, -0.15, Math.PI / 2);
    mesh(g, cyl(0.035, 0.035, 0.25, 10), 'paintBlack', -0.55, 0.81, 0.15, 0, 0, Math.PI / 2);
    cardboard(g, 0.45, 0.78, -0.1, 0.1, 0.4, 0.22, 0.3, 'XMAS LIGHTS');
    // the sign: two faces on one board, turned at 1:00
    var sb = grp(g, 'sign', 0, 1.1, -0.36); sb.userData.live = true;
    decal(sb, 1.6, 0.3, words('PROPS · IF IT ISN\'T YOURS DON\'T TOUCH IT', '#111', '#f6f4ec', FONT_BOLD, {}), 0, 0, 0.012, 0, 0, 0, { opaque: true });
    decal(sb, 1.6, 0.3, words('MONITOR WORLD · DO NOT TOUCH THIS EITHER', '#111', '#ffd34a', FONT_BOLD, {}), 0, 0, -0.012, 0, Math.PI, 0, { opaque: true });
    mesh(sb, rbox(1.64, 0.34, 0.02, 0.005, 1), 'ply', 0, 0, 0);
    [-0.7, 0.7].forEach(function (lx) { mesh(g, cyl(0.012, 0.012, 0.36, 6), 'steelDark', lx, 0.94, -0.36); });
    atT(function (T) { sb.rotation.y = Math.PI * smooth((T - mm('1:00')) / 8); });
  })();
  // the monitor mixer: out of the pit door, onto the table
  (function () {
    var pc = hpiece('hd-mixer', DOOR_UNDER[0], PF, DOOR_UNDER[1], 0), g = pc.group;
    mesh(g, rbox(0.7, 0.12, 0.5, 0.02, 1), 'paintBlack', 0, 0.06, 0);
    var face = decalMat(0.66, 0.44, function (x, w, h) { x.fillStyle = '#222428'; x.fillRect(0, 0, w, h); for (var i = 0; i < 16; i++) { x.fillStyle = '#555'; x.fillRect(10 + i * (w - 20) / 16, h * 0.45, 3, h * 0.45); x.fillStyle = '#ddd'; x.fillRect(6 + i * (w - 20) / 16, h * 0.45 + rr(5, h * 0.35), 11, 6); for (var k = 0; k < 4; k++) { x.fillStyle = pick(['#888', '#c8201e', '#2a5db0', '#e2b21c']); x.beginPath(); x.arc(11 + i * (w - 20) / 16, 10 + k * 14, 4, 0, 7); x.fill(); } } x.fillStyle = '#2f9e4a'; x.fillRect(w - 18, 8, 8, h * 0.4); }, { res: 600 });
    mesh(g, plane(0.66, 0.44), face, 0, 0.122, 0, -Math.PI / 2);
    htrack('hd-mixer', [[0, DOOR_UNDER[0], DOOR_UNDER[1], 0, 0.6], [mm('1:20'), DOOR_UNDER[0], DOOR_UNDER[1], 0, 0.6], [mm('1:35'), -4.1, -1.0, 0, 0.9], [mm('1:55'), -0.6, -1.0, 0, 0.9], [mm('2:05'), -0.6, -0.55, 0, 0.78]],
      ['local-3', 'local-4'], 'carried out through the pit door and set on the table', { show: [mm('1:20'), 99999] });
  })();
  // coils on the pit floor, gathered into the house-left corner
  [[-2.0, -1.6], [1.3, -1.5], [7.0, -0.95]].forEach(function (c, i) {
    var id = 'hd-coil-0' + (i + 1), pc = hpiece(id, c[0], PF, c[1], 0);
    coil(pc.group, 0, 0, 0, 0.32, 0.014, { turns: 4 });
    htrack(id, [[0, c[0], c[1], 0], [mm('5:00') + i * 30, c[0], c[1], 0], [mm('5:04') + i * 30, c[0], c[1], 0, 0.5], [mm('5:24') + i * 30, 7.6, -1.6 + 0, 0, 0.5], [mm('5:28') + i * 30, 7.6, -1.6, 0, 0.03 + i * 0.045]],
      ['local-3'], 'picked up, carried, dropped tidy on the pile');
  });
  // the pit's two work lights on stands: Act One lighting the stage's front wall (131); turned to uplight the proscenium in colour (132)
  var HW = [];
  [['hd-work-1', -2.7, -3.05, 180, -7.2, -2.9, 0x8a40ff], ['hd-work-2', 7.0, -3.05, 180, 7.4, -2.5, 0x3a6bff]].forEach(function (w) {
    var pc = hpiece(w[0], w[1], PF, w[2], w[3]);
    var e = workLight(pc.group, w[0], 0, 0, 0, 0, 0.95, { channel: 131, level: 0.6, tilt: 0.15, beamLen: 4, lightI: 90 });
    HW.push({ e: e, col: w[6] });
    htrack(w[0], [[0, w[1], w[2], w[3]], [mm('0:40'), w[1], w[2], w[3]], [mm('1:40'), w[4], w[5], w[3] + 180 + (w[4] < 0 ? -30 : 30)]], [w[0] === 'hd-work-1' ? 'local-5' : 'local-6'], 'unplugged, walked to the pit\'s corner and turned to wash the proscenium in colour');
  });
  // an A-frame ladder in the house-right corner of the pit: Act Two folded and laid along the wall
  (function () {
    var pc = hpiece('hd-ladder-1', -9.05, PF, -2.4, 32), g = pc.group;
    var lad = grp(g, 'ladder'); lad.userData.live = true;
    var legA = grp(lad, 'front', 0, 0, 0), legB = grp(lad, 'back', 0, 0, 0);
    [[legA, 1], [legB, -1]].forEach(function (L) {
      [-0.25, 0.25].forEach(function (sx) { mesh(L[0], rbox(0.05, 1.0, 0.025, 0.006, 1), 'woodBrown', sx, 0.5, 0); });
      if (L[1] > 0) for (var r = 0; r < 3; r++) mesh(L[0], rbox(0.5, 0.025, 0.09, 0.004, 1), 'woodBrown', 0, 0.25 + r * 0.25, 0.02);
    });
    mesh(lad, rbox(0.55, 0.04, 0.2, 0.01, 1), 'woodBrown', 0, 1.0, 0);
    decal(lad, 0.3, 0.12, words('PROPERTY OF\nMOOSE ELBOW ARENA', '#222', null, FONT_NARROW, {}), 0, 0.7, 0.03, 0, 0, 0, { res: 400 });
    function setLad(u) {                                                   // u 0 open .. 1 folded and laid down
      var f = smooth(Math.min(1, u * 2)), d = smooth(Math.max(0, u * 2 - 1));
      legA.rotation.x = 0.18 * (1 - f); legB.rotation.x = -0.18 * (1 - f);
      lad.rotation.z = d * Math.PI / 2; lad.position.set(d * 0.9, d * 0.06, 0);
    }
    setLad(0);
    htrack('hd-ladder-1', [K(0, [-9.05, 0, -2.4], [0, 32, 0], { u: 0 }), K(mm('3:30'), [-9.05, 0, -2.4], [0, 32, 0], { u: 0 }), K(mm('4:10'), [-9.05, 0, -2.4], [0, 32, 0], { u: 1 })].map(function (k) { return [k.t, k.p[0], k.p[2], k.r[1], 0]; }), ['dresser-2'], 'folded, tipped and laid along the pit\'s wall',
      { fn: function (T) { setLad(Math.max(0, Math.min(1, (T - mm('3:30')) / 40))); } });
  })();
  // the jersey racks (low: under the deck's height): Act One wardrobe; Act Two merch stands in the house-left corner, lit (134)
  [['hd-rack-1', -5.2, -2.0, 70, 8.0, -2.4, 90], ['hd-rack-2', -1.6, -3.0, 0, 8.0, -0.95, 90]].forEach(function (r, i) {
    var pc = hpiece(r[0], r[1], PF, r[2], r[3]), g = pc.group;
    garmentRack(g, 1.4, 0.95, i ? [0xb3262b, 0xb3262b, 0x2a5db0, 0xe8e2cf, 0x2a5db0, 0xb3262b] : [0x1c1c20, 0x5a2a7a, 0xe9e0c8, 0x161618, 0x6a1f2b, 0x2b2b30]);
    var sb = grp(g, 'sign', 0, 1.15, 0); sb.userData.live = true;
    decal(sb, 1.1, 0.22, words('WARDROBE · HANDS OFF', '#111', '#f6f4ec', FONT_BOLD, {}), 0, 0, 0.012, 0, 0, 0, { opaque: true });
    var mm1 = decalMat(1.1, 0.22, words('TOUR MERCH · $20 · SIGNED BY NOBODY', '#ffffff', '#c22a22', FONT_BOLD, { wear: false }), { opaque: true, basic: true });
    var back = mesh(sb, plane(1.1, 0.22), mm1, 0, 0, -0.012, 0, Math.PI, 0); back.userData.lamp = true;
    mesh(sb, rbox(1.14, 0.26, 0.02, 0.005, 1), 'ply', 0, 0, 0);
    var e = lamp(r[0], sb, { mesh: back, channel: 134, kind: 'sign', color: 0xffffff, level: 0 });
    atT(function (T) { sb.rotation.y = Math.PI * smooth((T - mm('2:40') - i * 10) / 6); });
    var keys = [[0, r[1], r[2], r[3]], [mm('2:00') + i * 15, r[1], r[2], r[3]], [mm('2:20') + i * 15, r[1] + 1.0, -1.0, 90], [mm('2:50') + i * 15, r[4], -1.0, 90], [mm('3:00') + i * 15, r[4], r[5], r[6]]];
    htrack(r[0], keys, [i ? 'dresser-1' : 'dresser-2'], 'wheeled along the stage\'s front wall to the house-left corner, sign turned: a merch stand');
  });
  // the A-frame sign at the front of the pit
  (function () {
    var pc = hpiece('hd-sign-1', 0.6, PF, -3.1, 180), g = pc.group;
    var frame = grp(g, 'aframe');
    [[1, 0.17], [-1, -0.17]].forEach(function (s) {
      var b = grp(frame, 'board', 0, 0, 0); b.rotation.x = s[1];
      mesh(b, rbox(0.7, 1.0, 0.03, 0.01, 1), 'paintWhite', 0, 0.5, s[0] * 0.09);
    });
    decal(frame, 0.62, 0.9, words('TONIGHT\nTHE TRANS-\nSASKATCHEWAN\nORCHESTRA', '#2a5db0', '#f6f4ec', FONT_BOLD, {}), 0, 0.5, -0.11, 0.17, Math.PI, 0, { opaque: true });
    decal(frame, 0.62, 0.9, words('QUIET\nPLEASE\nSOUND\nCHECK', '#c22a22', '#f6f4ec', FONT_BOLD, {}), 0, 0.5, 0.11, -0.17, 0, 0, { opaque: true });
    blob(g, 0.8, 0.5, 0, 0, 0, 0, 0.5);
    htrack('hd-sign-1', [[0, 0.6, -3.1, 180], [mm('2:10'), 0.6, -3.1, 180], [mm('2:16'), 0.6, -3.1, 180, 0.15], [mm('2:22'), 0.0, -3.1, 0, 0.15], [mm('2:24'), 0.0, -3.1, 0]], ['local-4'], 'picked up, turned round, set down centre');
  })();
  // the Christmas string along the stage's front wall: paid out from the middle both ways (133)
  var XP = bulbString('hd-xmas-pit', HOUSE, [[-9.0, PF + 0.95, -0.21], [-4.6, PF + 0.75, -0.21], [0, PF + 0.95, -0.21], [4.6, PF + 0.75, -0.21], [9.0, PF + 0.95, -0.21]], 70, { channel: 133, colors: [0xff3030, 0x30ff50, 0x3080ff, 0xffd040, 0xffffff] });
  XP.setDrawn(0);
  atT(function (T) { XP.setDrawn(Math.max(0, Math.min(1, (T - mm('6:30')) / 90))); });
  // tape on the pit floor: glow arrows, the way across kept clear
  (function () {
    var pc = hpiece('hd-pit-tape', 0, PF, 0, 0), g = pc.group;
    decal(g, 12.5, 1.2, function (x, w, h) {
      x.fillStyle = 'rgba(240,240,230,0.85)'; x.fillRect(0, 6, w, 5); x.fillRect(0, h - 11, w, 5);
      x.fillStyle = 'rgba(226,178,28,0.9)'; x.font = 'bold 30px ' + FONT_BOLD; x.textBaseline = 'middle';
      for (var i = 0; i < 5; i++) { x.fillText('KEEP CLEAR  ·', 50 + i * w / 5, h / 2); }
      wear(x, w, h, 0.6);
    }, 0.0, 0.003, -4.0, -Math.PI / 2, 0, Math.PI, { res: 80 });
  })();

  /* ---------------------------------------------------------------- the cross aisles: shallow things against the risers */
  var X1 = { R: 33.2, y: 1.01, riserR: 33.4 }, X2 = { R: 46.1, y: 4.01, riserR: 46.3 };
  function aisleSpot(X, deg, depth) { var p = polar(X.riserR - (depth || 0.4) / 2 - 0.02, deg); return { x: p[0], z: p[1], ry: faceStage(p[0], p[1]) }; }
  // cable trunks: 0.6 x 0.45 x 0.4 deep, grille on the back.  Act Two: spun round, the outer ones lifted on the inner
  var TRUNKS = [[X1, -22, -14], [X1, -14, null], [X1, -6, null], [X1, 6, null], [X1, 14, null], [X1, 22, 14], [X2, -18, -9], [X2, -9, null], [X2, 9, null], [X2, 18, 9]];
  TRUNKS.forEach(function (t, i) {
    var id = 'hd-trunk-' + String(i + 1).padStart(2, '0'), s = aisleSpot(t[0], t[1]), pc = hpiece(id, s.x, t[0].y, s.z, s.ry), g = pc.group;
    roadCase(g, 0.6, 0.38, 0.4, { casters: true, stencil: pick(['CABLE TRUNK', 'DI + MICS', 'SPARES · LX', 'GAFFER']), label: pick(['SND', 'LX']), noLid: false });
    mesh(g, rbox(0.54, 0.32, 0.02, 0.006, 1), 'perfGrille', 0, 0.11 + 0.19, -0.205);
    mesh(g, cyl(0.12, 0.12, 0.01, 20), 'black', 0, 0.3, -0.212, Math.PI / 2);
    var t0 = mm('2:15') + i * 18, keys = [[0, s.x, s.z, s.ry], [t0, s.x, s.z, s.ry], [t0 + 8, s.x, s.z, s.ry + 180]];
    if (t[2] !== null) { var d = aisleSpot(t[0], t[2]); keys.push([t0 + 12, s.x, s.z, s.ry + 180, 0.5]); keys.push([t0 + 26, d.x, d.z, d.ry + 180, 0.62]); keys.push([t0 + 30, d.x, d.z, d.ry + 180, 0.49]); }
    keys.forEach(function (k) { k[0] += 0; });
    track(id, keys.map(function (k) { return [k[0], k[1], t[0].y + (k[4] || 0), k[2], 0, k[3], 0]; }), { who: ['local-5', 'local-6'], how: t[2] !== null ? 'spun, lifted onto its neighbour: a two-high speaker stack' : 'spun round to show its grille' });
  });
  // small coils hung on the riser faces, tape arrows on the cross aisles' floors, signs on the risers
  (function () {
    var pc = hpiece('hd-aisle-dressing', 0, 0, 0, 0), g = pc.group;
    [[X1, -18], [X1, 18], [X2, 0], [X2, -14], [X2, 14]].forEach(function (c) {
      var p = polar(c[0].riserR - 0.06, c[1]), ry = faceStage(p[0], p[1]);
      var cg = grp(g, 'hung coil', p[0], c[0].y + 0.42, p[1], ry * DEG);
      mesh(cg, torus(0.17, 0.016, 6, 22), 'cable', 0, 0, 0.03, 0, 0, 0); mesh(cg, torus(0.155, 0.016, 6, 22), 'cable', 0.01, -0.01, 0.045, 0, 0, 0.2);
      mesh(cg, rbox(0.03, 0.06, 0.03, 0.005, 1), 'chrome', 0, 0.17, 0.01);
    });
    [[X1, -10, 'CREW ONLY · FOCUS IN PROGRESS'], [X1, 10, 'DO NOT SIT · SIGHTLINES'], [X2, 4, 'SHOW CALL 7:30 SHARP']].forEach(function (s) {
      var p = polar(s[0].riserR - 0.012, s[1]), ry = faceStage(p[0], p[1]);
      decal(g, 0.9, 0.3, words(s[2], '#111', '#f6f4ec', FONT_BOLD, {}), p[0], s[0].y + 0.3, p[1], 0, ry * DEG, rr(-0.04, 0.04), { opaque: true });
    });
    [X1, X2].forEach(function (X) {
      for (var a = -24; a <= 24; a += 12) {
        var p = polar(X.R - 0.6, a), ry = faceStage(p[0], p[1]);
        decal(g, 0.5, 0.12, function (x, w, h) { x.fillStyle = 'rgba(226,178,28,0.95)'; x.fillRect(0, h * 0.35, w * 0.7, h * 0.3); x.beginPath(); x.moveTo(w * 0.7, 0); x.lineTo(w, h / 2); x.lineTo(w * 0.7, h); x.fill(); wear(x, w, h, 0.6); }, p[0], X.y + 0.003, p[1], -Math.PI / 2, 0, (ry + (a > 0 ? 90 : -90)) * DEG, { res: 300 });
      }
    });
  })();
  // clamp work lights on the riser tops: on the stage in Act One (131); turned up at the ceiling, in colour, Act Two (132)
  [[X1, -9, 'hd-work-3', 0xff3aa0], [X1, 9, 'hd-work-4', 0x3a8bff], [X2, -12, 'hd-work-5', 0x3a8bff], [X2, 12, 'hd-work-6', 0xff3aa0]].forEach(function (w) {
    var p = polar(w[0].riserR - 0.09, w[1]), ry = faceStage(p[0], p[1]);
    var pc = hpiece(w[2], p[0], w[0].y + 0.2, p[1], ry), g = pc.group;            // clamped to the riser's face
    mesh(g, rbox(0.1, 0.16, 0.04, 0.01, 1), 'steelDark', 0, 0.03, -0.06);
    var yoke = grp(g, 'yoke', 0, 0.1, 0); yoke.userData.live = true;
    mesh(yoke, barGeo([-0.14, 0, 0], [-0.14, 0.12, 0], 0.008, 5), 'blackSteel'); mesh(yoke, barGeo([0.14, 0, 0], [0.14, 0.12, 0], 0.008, 5), 'blackSteel'); mesh(yoke, barGeo([-0.14, 0, 0], [0.14, 0, 0], 0.008, 5), 'blackSteel');
    var head = grp(yoke, 'head', 0, 0.12, 0);
    mesh(head, rbox(0.26, 0.2, 0.12, 0.02, 2), 'paintYellow', 0, 0, 0);
    var lm = keep(new THREE.MeshBasicMaterial({ color: 0xfff0d0, toneMapped: false })), lens = new THREE.Mesh(plane(0.2, 0.14), lm); lens.position.z = 0.062; lens.userData.lamp = true; head.add(lens);
    for (var gr = 0; gr < 4; gr++) mesh(head, rbox(0.21, 0.005, 0.005, 0.001, 1), 'blackSteel', 0, -0.05 + gr * 0.033, 0.07);
    var e = lamp(w[2], head, { mesh: lens, channel: 131, kind: 'worklight', color: 0xfff0d0, level: 0.6, glow: 1.0, beam: { len: 7, r: 1.6, r0: 0.14, dir: [0, 0, 1] }, beamA: 0.05 });
    HW.push({ e: e, col: w[3], head: head });
    head.rotation.x = -0.08;
    atT(function (T) { var u = smooth((T - mm('4:40')) / 20); head.rotation.x = -0.08 - u * 1.25; });
  });
  // the work lights' change of job at 12:30: their channel becomes 132 and their colour the concert's (a warm-up, not a move)
  atT(function (T) {
    HW.forEach(function (h) {
      var a2 = T >= mm('12:30'), u = smooth((T - mm('12:30')) / 30);
      h.e.channel = a2 ? 132 : 131;
      if (api.autoHouseLights !== false) { if (!a2) h.e.set(0xfff0d0, T < 1 ? 0.6 : Math.max(0, 0.6 * (1 - smooth((T - mm('12:00')) / 20)))); else h.e.set(h.col, u * 0.9); }
    });
  });

  /* ---------------------------------------------------------------- FOH: a mix position against the first cross aisle's riser */
  (function () {
    var s = aisleSpot(X1, 0, 0.45), pc = hpiece('hd-foh', DOOR_UNDER[0], PF, DOOR_UNDER[1], 0), g = pc.group;
    mesh(g, rbox(1.3, 0.05, 0.42, 0.015, 1), 'paintBlack', 0, 0.8, 0);
    [[-0.6, -0.17], [0.6, -0.17], [-0.6, 0.17], [0.6, 0.17]].forEach(function (c) { mesh(g, cyl(0.018, 0.018, 0.78, 8), 'alu', c[0], 0.39, c[1]); });
    var face = decalMat(1.2, 0.36, function (x, w, h) { x.fillStyle = '#1d1f24'; x.fillRect(0, 0, w, h); for (var i = 0; i < 32; i++) { x.fillStyle = '#ddd'; x.fillRect(8 + i * (w - 16) / 32, h * 0.5 + rr(4, h * 0.35), 8, 5); for (var k = 0; k < 3; k++) { x.fillStyle = pick(['#777', '#c8201e', '#2a5db0', '#e2b21c']); x.beginPath(); x.arc(12 + i * (w - 16) / 32, 10 + k * 13, 3.5, 0, 7); x.fill(); } } }, { res: 500 });
    mesh(g, plane(1.2, 0.36), face, 0, 0.83, 0, -Math.PI / 2 + 0.12);
    var scr = decalMat(0.5, 0.3, function (x, w, h) { x.fillStyle = '#0d1018'; x.fillRect(0, 0, w, h); for (var i = 0; i < 24; i++) { var v = rr(0.2, 0.9); x.fillStyle = v > 0.8 ? '#ff4030' : v > 0.6 ? '#ffd040' : '#40e060'; x.fillRect(6 + i * 9, h * (1 - v), 6, h * v - 4); } }, { basic: true, opaque: true, res: 400 });
    var sm = mesh(g, plane(0.5, 0.3), scr, 0, 1.12, -0.12, -0.15); sm.userData.lamp = true;
    mesh(g, rbox(0.54, 0.34, 0.03, 0.01, 1), 'paintBlack', 0, 1.12, -0.14, -0.15);
    var lampHead = mesh(g, cyl(0.02, 0.02, 0.01, 10), new THREE.MeshBasicMaterial({ color: 0xff9a40, toneMapped: false }), 0.55, 1.05, 0.05);
    mesh(g, tube([[0.55, 0.83, -0.1], [0.55, 1.0, -0.05], [0.55, 1.06, 0.05]], 0.005, 5, 8), 'chrome');
    lamp('hd-foh-lamp', g, { mesh: lampHead, kind: 'desk', color: 0xff9a40, level: 0.9, glow: 0.4 });
    decal(g, 0.9, 0.16, words('FOH · WINTER THUNDER TOUR', '#7fd4ff', '#0b0c10', FONT_BOLD, { wear: false }), 0, 0.65, 0.212, 0, 0, 0, { opaque: true });
    mesh(g, rbox(1.3, 0.3, 0.01, 0.003, 1), 'velourBlack', 0, 0.62, 0.21);
    // its route: out of the pit door, across the pit, up the house-left side aisle, along the cross aisle to the middle
    var route = [[DOOR_UNDER[0], DOOR_UNDER[1]], [-4.1, -1.0], [-4.1, -3.9], [8.4, -3.9]];
    for (var R = 19.6; R <= 32.6; R += 1.3) route.push(polar(R, 30.7));
    for (var a = 30.7; a >= 0; a -= 5.1) route.push(polar(32.65, a));
    route.push([s.x, s.z]);
    var t0 = mm('4:00'), t1 = mm('7:30'), keys = [[0, DOOR_UNDER[0], DOOR_UNDER[1], 0, 0.6], [t0, DOOR_UNDER[0], DOOR_UNDER[1], 0, 0.6]];
    var lens = [0], tot = 0; for (var ri = 1; ri < route.length; ri++) { tot += Math.hypot(route[ri][0] - route[ri - 1][0], route[ri][1] - route[ri - 1][1]); lens.push(tot); }
    route.forEach(function (p, i) { if (!i) return; var last = i === route.length - 1; keys.push([t0 + 4 + (t1 - t0 - 4) * lens[i] / tot, p[0], p[1], last ? s.ry : (i > 3 ? faceStage(p[0], p[1]) + 90 : 0), last ? 0 : 0.6]); });
    htrack('hd-foh', keys, ['local-1', 'local-2'], 'out through the pit door, across the pit, carried up the house-left side aisle and set against the riser at the middle of the first cross aisle',
      { show: [t0, 99999] });
  })();

  /* ---------------------------------------------------------------- overhead: trusses over the outer seats with movers */
  var HMOVERS = [];
  [['hd-truss-L', 10.2, 121], ['hd-truss-R', -10.2, 125]].forEach(function (t) {
    var pc = hpiece(t[0], t[1], 15.74, -11.2, 0), g = pc.group; pc.zone = 'house';
    var tr = boxTruss(g, 8.4, 0.4, { mat: 'paintBlack' }); tr.rotation.y = Math.PI / 2;
    for (var i = 0; i < 4; i++) {
      var lm = keep(new THREE.MeshBasicMaterial({ color: 0x3a6bff, toneMapped: false })), z = -3.0 + i * 2.0;
      var mv = movingHead(g, 0, -0.2, z, true, lm);
      mv.head.rotation.x = Math.PI / 2 + 0.3; mv.yoke.rotation.y = t[1] > 0 ? -0.6 : 0.6;
      var e = lamp('hd-mover-' + (t[2] + i), mv.head, { mesh: mv.lens, channel: t[2] + i, kind: 'mover', color: 0x3a6bff, level: 0, beam: { len: 10, r: 0.8, r0: 0.08, dir: [0, 0, 1] }, beamA: 0.07 });
      e.yoke = mv.yoke; e.head = mv.head; e.phase = i * 1.7 + t[1]; HMOVERS.push(e);
    }
    [-3.6, 3.6].forEach(function (z) { var ch = mesh(g, cyl(0.008, 0.008, 1, 5, true), 'galv', 0, 0, z); ch.userData.live = true; pc['chain' + (z > 0 ? 'B' : 'A')] = ch; });
    mesh(g, tube([[0, 0.2, -4.2], [0, 0.25, 0], [0, 0.2, 4.2]], 0.02, 6, 10), 'cable');
    htrack(t[0], [[0, t[1], -11.2, 0, 0], [mm('5:00'), t[1], -11.2, 0, 0], [mm('7:30'), t[1], -11.2, 0, 0]], ['lx-head'], 'lowered on its chain motors from under the ceiling to its trim over the outer seats',
      { fn: function (T, p) { var u = smooth((T - mm('5:00')) / 150), y = lerp(15.74, 9.24, u); p.group.position.y = y; var top = 16.6; [p.chainA, p.chainB].forEach(function (c) { c.position.y = (top - y) / 2; c.scale.y = Math.max(0.01, top - y); }); } });
  });
  onTick(function (dt, t) { if (!api.autoMovers) return; HMOVERS.forEach(function (e) { e.yoke.rotation.y = (e.phase > 0 ? -0.6 : 0.6) + Math.sin(t * 0.37 + e.phase) * 0.5; e.head.rotation.x = Math.PI / 2 + 0.3 + Math.sin(t * 0.29 + e.phase * 1.3) * 0.25; }); });
  atT(function (T) { var u = smooth((T - mm('12:30')) / 40); if (api.autoHouseLights !== false) HMOVERS.forEach(function (e) { e.set(null, u * 0.85); }); });

  /* ---------------------------------------------------------------- banners that unroll: pros, truss ends, side walls */
  function rollBanner(id, parent, w, h, paint, x, yTop, z, ry, o) {
    o = o || {};
    var pc = hpiece(id, x, yTop, z, ry), g = pc.group;
    var c = decalMat(w, h, paint, { opaque: true, res: o.res || 80, side: THREE.DoubleSide }); c.polygonOffset = false;
    c.emissive = new THREE.Color(0xffffff); c.emissiveMap = c.map; c.emissiveIntensity = 0.35;           // lit by the house's wash
    var tex = c.map; tex.wrapT = THREE.ClampToEdgeWrapping;
    var geo = new THREE.PlaneGeometry(w, 1, 12, 1); geo.translate(0, -0.5, 0); keep(geo);
    var P_ = geo.attributes.position; for (var i = 0; i < P_.count; i++) P_.setZ(i, Math.sin(P_.getX(i) * 3.1) * 0.02); geo.computeVertexNormals();
    var cloth = mesh(g, geo, c, 0, 0, 0); cloth.userData.live = true; cloth.castShadow = false;
    mesh(g, cyl(0.03, 0.03, w + 0.2, 10), 'blackSteel', 0, 0.03, 0, 0, 0, Math.PI / 2);
    var roll = grp(g, 'roll'); roll.userData.live = true; mesh(roll, cyl(o.rollR || 0.08, o.rollR || 0.08, w + 0.04, 16), c, 0, 0, 0, 0, 0, Math.PI / 2);
    pc.setDrawn = function (u) {
      u = Math.max(0.0, Math.min(1, u)); var hh = Math.max(0.001, h * u);
      cloth.scale.y = hh; cloth.visible = u > 0.002; tex.repeat.set(1, u || 0.0001); tex.offset.set(0, 1 - u);
      roll.position.y = -hh - (o.rollR || 0.08); var r = 1 - u * 0.75; roll.scale.set(1, r, r);
    };
    pc.setDrawn(0);
    return pc;
  }
  function tourBanner(text, sub, colA, colB) {
    return function (x, w, h) {
      var gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, colA); gr.addColorStop(1, colB); x.fillStyle = gr; x.fillRect(0, 0, w, h);
      x.strokeStyle = 'rgba(200,215,240,0.8)'; x.lineWidth = Math.max(3, w * 0.02); x.strokeRect(w * 0.04, w * 0.04, w * 0.92, h - w * 0.08);
      // lightning bolt and snowflake: the tour's marks
      x.save(); x.translate(w / 2, h * 0.24); x.fillStyle = '#ffd34a'; x.beginPath(); var s = w * 0.3; x.moveTo(0.15 * s, -s); x.lineTo(-0.35 * s, 0.1 * s); x.lineTo(0.02 * s, 0.1 * s); x.lineTo(-0.2 * s, s); x.lineTo(0.38 * s, -0.15 * s); x.lineTo(0.02 * s, -0.15 * s); x.closePath(); x.fill(); x.restore();
      x.fillStyle = '#ffffff'; x.save(); x.translate(w / 2, h * 0.62); x.rotate(-Math.PI / 2); fitText(x, text, 0, 0, h * 0.62, w * 0.6, FONT_BOLD); x.restore();
      if (sub) { x.fillStyle = '#7fd4ff'; fitText(x, sub, w / 2, h * 0.95, w * 0.85, w * 0.1, FONT_NARROW); }
      wear(x, w, h, 0.3);
    };
  }
  var BANNERS = [];
  // the proscenium banner (over the FOH pipes, under the soffit)
  BANNERS.push([rollBanner('hd-banner-pros', HOUSE, 14.0, 2.4, function (x, w, h) {
    var gr = x.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#0b1030'); gr.addColorStop(0.5, '#1d2a6a'); gr.addColorStop(1, '#0b1030'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
    x.fillStyle = '#e8e2cf'; fitText(x, 'TRANS-SASKATCHEWAN ORCHESTRA', w / 2, h * 0.36, w * 0.8, h * 0.4, FONT_BOLD);
    x.fillStyle = '#ffd34a'; fitText(x, '⚡ WINTER THUNDER TOUR ⚡  ·  STOP 47 OF 47', w / 2, h * 0.74, w * 0.7, h * 0.24, FONT_BOLD);
    wear(x, w, h, 0.2);
  }, 0, 13.74, -0.27, 180, { res: 70, rollR: 0.1 }), mm('8:00'), 20]);
  // the trusses' long banners (follow their truss down, then fall open)
  [['hd-banner-L', 10.2], ['hd-banner-R', -10.2]].forEach(function (b) {
    var pc = rollBanner(b[0], HOUSE, 1.2, 3.6, tourBanner('WINTER THUNDER', 'STOP 47', '#101425', '#24306a'), b[1], 15.74 - 0.25, -6.7, b[1] > 0 ? -90 : 90, { res: 120 });
    htrack(b[0], [[0, b[1], -6.7, b[1] > 0 ? -90 : 90], [1, b[1], -6.7, b[1] > 0 ? -90 : 90]], ['lx-head'], 'rides its truss down, then falls open',
      { fn: function (T, p) { p.group.position.y = lerp(15.74, 9.24, smooth((T - mm('5:00')) / 150)) - 0.25; } });
    BANNERS.push([pc, mm('7:35'), 12]);
  });
  // the side walls: three long band banners each side between the doors, rolled up high in Act One
  var SIDE0 = [-10.686, -3.633], SIDE_STEP = [-1.295, -2.066], FEET = [1.570 - 2.557, 4.831 - 2.557];
  [-1, 1].forEach(function (side) {
    [0.5, 1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5, 8.5, 9.5, 10.5, 11.5].forEach(function (k, j) {
      var x = side * -(SIDE0[0] + SIDE_STEP[0] * k), z = SIDE0[1] + SIDE_STEP[1] * k;
      var wallDir = [side * -SIDE_STEP[0] / 2.438, SIDE_STEP[1] / 2.438], inward = [side < 0 ? 0.847 : -0.847, -0.531];
      var top = floorY(x + inward[0] * 1.2, z + inward[1] * 1.2) + 3.3 + 5.2;
      var ry = Math.atan2(inward[0], inward[1]) / DEG;
      var names = [['WINTER THUNDER', '#141a3a', '#3a1450'], ['SASKATCHEWAN', '#3a1010', '#141a3a'], ['MOOSE ELBOW', '#10302a', '#141a3a'], ['STOP 47', '#2a0d4a', '#141a3a']], nm = names[j % 4];
      var pc = rollBanner('hd-wall-banner-' + (side > 0 ? 'L' : 'R') + (j + 1), HOUSE, 1.5, 5.2, tourBanner(nm[0], 'TRANS-SASKATCHEWAN ORCHESTRA', nm[1], nm[2]), x + inward[0] * 1.15, top, z + inward[1] * 1.15, ry, { res: 64 });
      BANNERS.push([pc, mm('8:20') + j * 9 + (side > 0 ? 0 : 4), 12]);
    });
  });
  atT(function (T) { BANNERS.forEach(function (b) { b[0].setDrawn(smooth((T - b[1]) / b[2])); }); });

  /* ---------------------------------------------------------------- flown line arrays either side of the proscenium */
  [['hd-array-L', 9.95, -4.0], ['hd-array-R', -9.95, -4.0]].forEach(function (a) {
    var pc = hpiece(a[0], a[1], 13.4, a[2], faceStage(a[1], a[2]) + (a[1] > 0 ? -8 : 8)), g = pc.group;
    mesh(g, rbox(1.2, 0.12, 0.7, 0.02, 1), 'paintBlack', 0, 0.06, 0);
    for (var i = 0; i < 8; i++) { var box = speakerBox(g, 1.1, 0.34, 0.6, { logo: i === 7 ? 'THUNDERHEAD' : null }); box.position.set(0, -0.2 - i * 0.355, 0.03 * i * i * 0.08); box.rotation.x = i * 0.035; }
    [-0.45, 0.45].forEach(function (lx) { var ch = mesh(g, cyl(0.008, 0.008, 1, 5, true), 'galv', lx, 0, 0); ch.userData.live = true; pc['c' + (lx > 0 ? 'B' : 'A')] = ch; });
    htrack(a[0], [[0, a[1], a[2], pc.a1.r[1]], [1, a[1], a[2], pc.a1.r[1]]], ['lx-head', 'local-1'], 'lowered on two chain motors from under the ceiling to hang clear of every sightline',
      { fn: function (T, p) { var y = lerp(13.4, 8.9, smooth((T - mm('5:30')) / 120)); p.group.position.y = y; [p.cA, p.cB].forEach(function (c) { c.position.y = (15.8 - y) / 2; c.scale.y = Math.max(0.01, 15.8 - y); }); } });
  });

  /* ---------------------------------------------------------------- the back wall: work lights and car headlights */
  (function () {
    var pc = hpiece('hd-backwall', 0, 0, 0, 0), g = pc.group;
    var BACK_R = 52.1;
    [[-7, 'hd-back-1', 0x8a40ff], [7, 'hd-back-2', 0x3a6bff]].forEach(function (b) {
      var p = polar(BACK_R - 0.15, b[0]), ry = faceStage(p[0], p[1]);
      var wl = grp(g, b[1], p[0], 5.64 + 2.9, p[1], ry * DEG);
      mesh(wl, rbox(0.12, 0.2, 0.1, 0.01, 1), 'steelDark', 0, 0, -0.05);
      var head = grp(wl, 'head', 0, 0.05, 0.08); head.userData.live = true;
      mesh(head, rbox(0.28, 0.2, 0.12, 0.02, 2), 'paintYellow', 0, 0, 0);
      var lm = keep(new THREE.MeshBasicMaterial({ color: 0xfff0d0, toneMapped: false })), lens = new THREE.Mesh(plane(0.22, 0.14), lm); lens.position.z = 0.062; lens.userData.lamp = true; head.add(lens);
      var e = lamp(b[1], head, { mesh: lens, channel: 131, kind: 'worklight', color: 0xfff0d0, level: 0.5, glow: 1.0, beam: { len: 12, r: 2.2, r0: 0.14, dir: [0, 0, 1] }, beamA: 0.04 });
      HW.push({ e: e, col: b[2] });
      atT(function (T) { var u = smooth((T - mm('4:40')) / 20); head.rotation.x = -0.12 - u * 1.3; });
      mesh(g, tube([[p[0], 5.64 + 2.8, p[1] - 0.05], [p[0] + 0.5, 5.64 + 2.45, p[1] - 0.06], [p[0] + 1.2, 5.64 + 2.7, p[1] - 0.06]], 0.008, 5, 10), 'cable');
    });
    // the town's cars, nose to the building, behind the back wall's dark windows (116; on in Act Two)
    [[65.5, -37.43], [69.0, -38.09], [85.0, -38.09], [88.5, -37.43]].forEach(function (c, i) {
      var cx = c[0] - 77, cz = c[1], ry = faceStage(cx, cz);
      var cg = grp(g, 'car ' + (i + 1), cx, 10.05 - 2.557, cz - 0.35 * Math.cos(ry * DEG), ry * DEG);
      var lm = keep(new THREE.MeshBasicMaterial({ color: 0xfff6d8, toneMapped: false }));
      var pair = mergeGeos([-0.65, 0.65].map(function (lx) { var sg = new THREE.SphereGeometry(0.14, 12, 8).toNonIndexed(); sg.translate(lx, 0, 0); return sg; }));
      var lens = new THREE.Mesh(pair, lm); lens.userData.lamp = true; cg.add(lens);
      var gl = glowPoints(cg, [[-0.65, 0, 0.05], [0.65, 0, 0.05]], 2.2, 0xfff6d8);
      lamp('hd-headlights-' + (i + 1), cg, { mesh: lens, channel: 116, kind: 'headlight', color: 0xfff6d8, level: 0, extra: function (col, k, on) { gl.material.color.copy(col); gl.material.opacity = Math.min(1, k); gl.visible = on; } });
    });
  })();
  // festoons of caged work bulbs along both side walls, over the doors: warm work light in Act One, the concert's colours in Act Two
  [-1, 1].forEach(function (side) {
    var pts = [], inward = [side < 0 ? 0.847 : -0.847, -0.531];
    for (var k = 0; k <= 12; k += 0.5) {
      var x = side * -(SIDE0[0] + SIDE_STEP[0] * k) + inward[0] * 0.9, z = SIDE0[1] + SIDE_STEP[1] * k + inward[1] * 0.9;
      var y = lerp(FEET[0], FEET[1], k / 12) + 4.0 - (k % 1 ? 0.35 : 0);
      pts.push([x, y, z]);
    }
    var e = bulbString('hd-festoon-' + (side > 0 ? 'L' : 'R'), HOUSE, pts, 72, { channel: 131, color: 0xffd9a0, glow: 0.35 });
    HW.push({ e: e, col: side > 0 ? 0xff40c0 : 0x40a0ff });
  });

  /* ================================================================ THE HOUSE, DRESSED HARDER: walls, pit rail, ceiling */
  function wallPoint(side, k, inset, up) {                                    // a point on a side wall: bay k (0..12), inset into the house, up over its floor
    var inward = [side < 0 ? 0.847 : -0.847, -0.531];
    var x = side * -(SIDE0[0] + SIDE_STEP[0] * k) + inward[0] * inset, z = SIDE0[1] + SIDE_STEP[1] * k + inward[1] * inset;
    return { x: x, z: z, y: floorY(x + inward[0] * 1.2, z + inward[1] * 1.2) + (up || 0), ry: Math.atan2(inward[0], inward[1]) / DEG };
  }

  // ---- the pit rail as rink boards: white boards with the town's ads, yellow kick, red cap (top at the deck's height)
  (function () {
    var pc = hpiece('hd-pit-boards', 0, 0, 0, 0), g = pc.group;
    var ADS2 = [["BEV'S BAIT AND BRIDAL", '#b3262b'], ['MOOSE ELBOW CO-OP', '#c22a22'], ["LINDQVIST'S HARDWARE", '#1f4a3a'], ['HENDRICKSON MOTORS', '#24304a'], ['GO ELBOWS GO', '#2a5db0'],
      ['ELBOW ROOM DINER · PIE', '#7a1f2b'], ['NORTHERN LIGHTS CURLING CLUB', '#2a5db0'], ['MOOSE ELBOW · POP. 212', '#3a3a40'], ["PETE'S PROPANE", '#e2731c'], ['ZAMBONI DRIVER WANTED', '#1d4f99']];
    var R = 18.78, a0 = -21, a1 = 21, n = 0;
    for (var a = a0; a < a1 - 0.1; a += 3.6) {
      var am = a + 1.8, p = polar(R, am), ry = faceStage(p[0], p[1]) + 180, w = 2 * R * Math.sin(1.8 * DEG) + 0.01;
      var s = grp(g, 'board', p[0], PF, p[1], ry * DEG);
      mesh(s, rbox(w, 0.86, 0.1, 0.008, 1), 'boardFace', 0, 0.63, 0);
      mesh(s, rbox(w, 0.2, 0.11, 0.006, 1), 'paintYellow', 0, 0.1, 0.002);
      mesh(s, rbox(w + 0.002, 0.06, 0.2, 0.025, 1), 'paintRed', 0, 1.04, -0.01);
      mesh(s, rbox(0.012, 0.86, 0.105, 0.003, 1), 'paintGrey', -w / 2, 0.63, 0);
      var ad = ADS2[n++ % ADS2.length];
      decal(s, w - 0.15, 0.5, function (x, W, Hh) { x.fillStyle = '#f7f5ee'; x.fillRect(0, 0, W, Hh); x.fillStyle = ad[1]; x.fillRect(0, 0, W, Hh * 0.08); x.fillRect(0, Hh * 0.92, W, Hh * 0.08); fitText(x, ad[0], W / 2, Hh / 2, W * 0.9, Hh * 0.55, FONT_BOLD); wear(x, W, Hh, 0.8); }, 0, 0.62, -0.053, 0, Math.PI, 0, { opaque: true, res: 200 });
    }
  })();

  // ---- rink advertisements high on both side walls, a bay apart (Act Two's banners unroll over them)
  (function () {
    var pc = hpiece('hd-wall-ads', 0, 0, 0, 0), g = pc.group;
    var ADS3 = [['MOOSE ELBOW ARENA · EST. 1958', '#1d4f99'], ['SKATE NIGHT · FRIDAYS', '#c22a22'], ["BEV'S BAIT AND BRIDAL", '#b3262b'], ['HOME OF THE ELBOWS', '#2a5db0'], ['NO FIGHTING · NO PUCKS IN THE STANDS', '#222'], ["LINDQVIST'S HARDWARE", '#1f4a3a'],
      ['BINGO TUESDAYS · CO-OP HALL', '#7a1f2b'], ['HENDRICKSON MOTORS', '#24304a'], ['GO ELBOWS GO', '#2a5db0'], ['ZAMBONI CROSSING', '#e2731c'], ['ELBOW ROOM DINER', '#7a1f2b'], ['PROVINCIAL CHAMPS 1987 (B DIVISION)', '#1d4f99']];
    var n = 0;
    [-1, 1].forEach(function (side) {
      for (var k = 0.5; k < 12; k += 1) {
        var w = wallPoint(side, k, 1.0, 3.4), ad = ADS3[n++ % ADS3.length];
        var b = grp(g, 'ad', w.x, w.y, w.z, w.ry * DEG);
        mesh(b, rbox(2.0, 0.7, 0.05, 0.01, 1), 'paintWhite', 0, 0, -0.03);
        decal(b, 1.94, 0.64, function (x, W, Hh) { x.fillStyle = '#f4f2ea'; x.fillRect(0, 0, W, Hh); x.fillStyle = ad[1]; x.fillRect(0, 0, W * 0.06, Hh); x.fillRect(W * 0.94, 0, W * 0.06, Hh); fitText(x, ad[0], W / 2, Hh / 2, W * 0.82, Hh * 0.5, FONT_BOLD); wear(x, W, Hh, 1); }, 0, 0, 0.002, 0, 0, 0, { opaque: true, res: 160, emissive: 0.22 });
      }
    });
  })();

  // ---- pennant bunting: hockey-club flags swagged along both walls and across the proscenium
  var PENN = null;
  function bunting(parent, pts, per, colours) {
    var curve = new THREE.CatmullRomCurve3(pts.map(function (p) { return new V3(p[0], p[1], p[2]); }));
    mesh(parent, keep(new THREE.TubeGeometry(curve, pts.length * 10, 0.005, 4, false)), 'cable');
    PENN = PENN || cached('pennant', function () { var s = new THREE.Shape(); s.moveTo(-0.14, 0); s.lineTo(0.14, 0); s.lineTo(0, -0.36); s.lineTo(-0.14, 0); return new THREE.ShapeGeometry(s); });
    var n = Math.round(curve.getLength() / per), m = std('pennant', { color: 0xffffff, roughness: 0.8, side: THREE.DoubleSide });
    var im = new THREE.InstancedMesh(PENN, m, n), d = new THREE.Object3D(), tmp = new V3();
    for (var i = 0; i < n; i++) {
      curve.getPointAt((i + 0.5) / n, d.position); curve.getTangentAt((i + 0.5) / n, tmp);
      d.rotation.set(0, Math.atan2(-tmp.z, tmp.x), 0); d.rotation.y += rr(-0.1, 0.1); d.rotateX(rr(-0.2, 0.2)); d.updateMatrix(); im.setMatrixAt(i, d.matrix);
      im.setColorAt(i, new THREE.Color(colours[i % colours.length]));
    }
    im.castShadow = false; parent.add(im); stats.triangles += n; return im;
  }
  (function () {
    var pc = hpiece('hd-bunting', 0, 0, 0, 0), g = pc.group, cols = [0xc22a22, 0xf2f0ea, 0x2a5db0, 0xe2b21c];
    [-1, 1].forEach(function (side) {
      var pts = []; for (var k = 0; k <= 12; k += 0.5) { var w = wallPoint(side, k, 1.05, k % 1 ? 4.35 : 4.8); pts.push([w.x, w.y, w.z]); }
      bunting(g, pts, 0.42, cols);
    });
    var arch = []; for (var i = 0; i <= 12; i++) { var x = -9.6 + i * 1.6; arch.push([x, 7.95 - (i % 2 ? 0.45 : 0), -0.4]); }
    bunting(g, arch, 0.4, cols);
    // the proscenium's signs (Act One's backstage feel): taped to the arch's two sides
    decal(g, 1.4, 0.5, words('CAUTION\nWORK OVERHEAD', '#111', '#f2c81c', FONT_BOLD, {}), -9.0, 3.2, -0.2, 0, Math.PI, 0, { opaque: true });
    decal(g, 1.4, 0.5, words('CREW ONLY\nPAST THIS POINT', '#fff', '#c22a22', FONT_BOLD, {}), 9.0, 3.2, -0.2, 0, Math.PI, 0, { opaque: true });
  })();

  // ---- signs on the side walls over the doors: the crew's and the town's
  (function () {
    var pc = hpiece('hd-wall-signs', 0, 0, 0, 0), g = pc.group;
    var S_ = [['LOAD-IN THIS WAY ⟶', '#111', '#f2c81c'], ['NO PYRO BEYOND THIS POINT\nTHIS MEANS YOU, SPARKY', '#fff', '#c22a22'], ['CREW ONLY', '#fff', '#111'], ['QUIET PLEASE\nSOUND CHECK', '#c22a22', '#f6f4ec'],
      ['EARPLUGS AT THE BAR', '#111', '#ffd34a'], ['SHOW CALL 7:30 SHARP', '#fff', '#2a5db0'], ['DO NOT FEED THE ORCHESTRA', '#111', '#f6f4ec'], ['MOOSE ELBOW WELCOMES YOU', '#2a5db0', '#f6f4ec']];
    var n = 0;
    [-1, 1].forEach(function (side) { for (var k = 1; k < 12; k += 1.5) { var w = wallPoint(side, k, 1.0, 2.9), s = S_[n++ % S_.length];
      decal(g, 1.1, 0.42, words(s[0], s[1], s[2], FONT_BOLD, {}), w.x, w.y, w.z, 0, w.ry * DEG, rr(-0.05, 0.05), { opaque: true, res: 220 }); } });
  })();

  // ---- cable swags along both walls up near the ceiling, and loops off the dark trusses (Act One's rigging call)
  (function () {
    var pc = hpiece('hd-cable-swags', 0, 0, 0, 0), g = pc.group;
    [-1, 1].forEach(function (side) {
      for (var k = 0; k < 12; k += 2) {
        var a = wallPoint(side, k, 0.95, 6.4), b = wallPoint(side, k + 2, 0.95, 6.4);
        for (var c = 0; c < 2; c++) mesh(g, tube(sagPts([a.x, a.y + c * 0.12, a.z], [b.x, b.y + c * 0.12, b.z], 0.7 + c * 0.25, 10), 0.016 + c * 0.006, 5, 14), 'cable');
        mesh(g, rbox(0.06, 0.12, 0.06, 0.01, 1), 'steelDark', a.x, a.y + 0.08, a.z);
      }
    });
  })();

  // ---- hanging work lamps (caged bulbs on drop cables) over the cross aisles: on in Act One; hauled up and dark for Act Two
  (function () {
    var spots = [];
    [[X1, [-26, -18, -10, -3, 3, 10, 18, 26]], [X2, [-24, -15, -6, 6, 15, 24]]].forEach(function (row) { row[1].forEach(function (a) { var p = polar(row[0].R - 0.75, a); spots.push([p[0], row[0].y + 3.3, p[1]]); }); });
    var pc = hpiece('hd-hanging-lamps', 0, 0, 0, 0), g = pc.group, n = spots.length;
    // instanced: cages, guard bars, drop cables, bulbs (four draws) and one Points for the glows
    var barsG = mergeGeos([0, 1, 2, 3, 4, 5].map(function (c) { return barGeo([0, -0.05, 0], [Math.cos(c) * 0.12, -0.2, Math.sin(c) * 0.12], 0.004, 4).toNonIndexed(); }));
    var cage = new THREE.InstancedMesh(lathe('cageLamp2', [[0.02, 0], [0.1, -0.03], [0.13, -0.1], [0.1, -0.17], [0, -0.18]], 12), mat('paintYellow'), n);
    var bars = new THREE.InstancedMesh(barsG, mat('blackSteel'), n);
    var cab = new THREE.InstancedMesh(cyl(0.006, 0.006, 1, 4, true), mat('cable'), n);
    var lm = keep(new THREE.MeshBasicMaterial({ color: 0xffd9a0, toneMapped: false })), bulbs = new THREE.InstancedMesh(sph(0.05, 10, 8), lm, n);
    [cage, bars, cab, bulbs].forEach(function (m) { m.userData.live = true; m.castShadow = false; g.add(m); });
    var glow = glowPoints(g, spots.map(function (s) { return [s[0], s[1] - 0.17, s[2]]; }), 1.3, 0xffd9a0);
    var D = new THREE.Object3D();
    function place(T) {
      var u = smooth((T - mm('5:40')) / 50);
      spots.forEach(function (s, i) {
        var top = s[1] + 9, y = lerp(s[1], top - 0.6, smooth(u * 1.2 - i * 0.012));
        D.position.set(s[0], y, s[2]); D.scale.set(1, 1, 1); D.rotation.set(0, 0, 0); D.updateMatrix(); cage.setMatrixAt(i, D.matrix); bars.setMatrixAt(i, D.matrix);
        D.position.set(s[0], y - 0.17, s[2]); D.updateMatrix(); bulbs.setMatrixAt(i, D.matrix);
        D.position.set(s[0], y + (top - y) / 2, s[2]); D.scale.set(1, Math.max(0.01, top - y), 1); D.updateMatrix(); cab.setMatrixAt(i, D.matrix);
        glow.geometry.attributes.position.setXYZ(i, s[0], y - 0.17, s[2]);
      });
      [cage, bars, cab, bulbs].forEach(function (m) { m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); }); glow.geometry.attributes.position.needsUpdate = true; glow.geometry.computeBoundingSphere();
    }
    place(0);
    var e = lamp('hd-hanging-lamps', g, { mesh: bulbs, channel: 131, kind: 'worklight', color: 0xffd9a0, level: 0.8,
      extra: function (c, k, on) { glow.material.color.copy(c); glow.material.opacity = Math.min(1, k); glow.visible = on; } });
    HW.push({ e: e, col: 0x40a0ff });
    atT(place);
  })();

  // ---- Act Two: giant snowflakes flown in over the seats, lit and slowly turning
  (function () {
    var pc = hpiece('hd-snowflakes', 0, 0, 0, 0), g = pc.group;
    var fm = keep(new THREE.MeshBasicMaterial({ color: 0xcfe6ff, toneMapped: false }));
    var flakeGeo = cached('flake', function () {
      var parts = [];
      for (var a = 0; a < 6; a++) {
        var arm = new THREE.BoxGeometry(0.06, 0.75, 0.03); arm.translate(0, 0.375, 0); arm.rotateZ(a * Math.PI / 3); parts.push(arm);
        [0.32, 0.55].forEach(function (r, j) { [-1, 1].forEach(function (s) { var t = new THREE.BoxGeometry(0.045, 0.24 - j * 0.07, 0.03); t.translate(0, 0.12 - j * 0.035, 0); t.rotateZ(s * 0.75); t.translate(0, r, 0); t.rotateZ(a * Math.PI / 3); parts.push(t); }); });
      }
      var n = 0, P_ = [], N_ = []; parts.forEach(function (p) { var q = p.toNonIndexed(); P_.push(q.attributes.position.array); N_.push(q.attributes.normal.array); n += q.attributes.position.count; });
      var pa = new Float32Array(n * 3), na = new Float32Array(n * 3), o = 0; P_.forEach(function (a, i) { pa.set(a, o); na.set(N_[i], o); o += a.length; });
      var G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(pa, 3)); G.setAttribute('normal', new THREE.BufferAttribute(na, 3)); return G;
    });
    var spots = [[0, 27, 9.5], [-12, 30, 9.0], [12, 30, 9.0], [-6, 38, 10.5], [6, 38, 10.5], [-18, 40, 11], [18, 40, 11], [0, 45, 12]], n = spots.length;
    var flakeIM = new THREE.InstancedMesh(flakeGeo, fm, n), lineIM = new THREE.InstancedMesh(cyl(0.004, 0.004, 1, 4, true), mat('blackSteel'), n);
    [flakeIM, lineIM].forEach(function (m) { m.userData.live = true; m.castShadow = false; g.add(m); });
    var flakes = spots.map(function (s, i) { var p = polar(s[1], s[0]); return { x: p[0], z: p[1], y0: floorY(p[0], p[1]) + s[2] - 1.5, top: 16.4, ph: i, y: 0, sc: 1.1 + (i % 3) * 0.25 }; });
    var glow = glowPoints(g, flakes.map(function (f) { return [f.x, f.y0, f.z]; }), 3.2, 0x7fb4ff); glow.material.opacity = 0.5;
    var D = new THREE.Object3D(), spinT = 0;
    function place() {
      flakes.forEach(function (f, i) {
        D.position.set(f.x, f.y, f.z); D.rotation.set(0, spinT * 0.15 + f.ph, 0); D.scale.setScalar(f.sc); D.updateMatrix(); flakeIM.setMatrixAt(i, D.matrix);
        D.rotation.set(0, 0, 0); D.scale.set(1, Math.max(0.01, f.top - f.y), 1); D.position.set(f.x, f.y + (f.top - f.y) / 2 + 0.9, f.z); D.updateMatrix(); lineIM.setMatrixAt(i, D.matrix);
        glow.geometry.attributes.position.setXYZ(i, f.x, f.y, f.z);
      });
      flakeIM.instanceMatrix.needsUpdate = true; lineIM.instanceMatrix.needsUpdate = true; flakeIM.computeBoundingSphere(); lineIM.computeBoundingSphere(); glow.geometry.attributes.position.needsUpdate = true; glow.geometry.computeBoundingSphere();
    }
    var e = lamp('hd-snowflakes', g, { mesh: flakeIM, kind: 'prop', color: 0xcfe6ff, level: 1, extra: function (c, k, on) { glow.material.opacity = 0.5 * k; glow.visible = on; } });
    atT(function (T) { flakes.forEach(function (f, i) { var u = smooth((T - mm('9:00') - i * 8) / 40); f.y = lerp(f.top - 0.8, f.y0, u); }); place(); });
    onTick(function (dt, t) { spinT = t; if (api.state !== 'act1' && api.state !== 'preshow') place(); });
    flakes.forEach(function (f) { f.y = f.top - 0.8; }); place();
  })();

  // ---- Act Two: confetti cannons at the pit's ends (out of the pit door)
  [['hd-confetti-1', -3.2, -0.55, 160], ['hd-confetti-2', 6.95, -0.7, 200]].forEach(function (c, i) {
    var pc = hpiece(c[0], DOOR_UNDER[0], PF, DOOR_UNDER[1], 0), g = pc.group;
    mesh(g, rbox(0.4, 0.12, 0.4, 0.02, 1), 'paintBlack', 0, 0.06, 0);
    var tubeG = grp(g, 'barrel', 0, 0.12, 0); tubeG.rotation.x = -0.35;
    mesh(tubeG, cyl(0.09, 0.08, 0.75, 16), std('confettiTube', { color: 0xd8dce2, roughness: 0.3, metalness: 0.6 }), 0, 0.375, 0);
    mesh(tubeG, torus(0.09, 0.012, 6, 16), 'paintRed', 0, 0.75, 0, Math.PI / 2);
    decal(g, 0.3, 0.1, words('CONFETTI · DO NOT LOOK IN', '#111', '#f2c81c', FONT_BOLD, {}), 0, 0.06, 0.202, 0, 0, 0, { opaque: true });
    htrack(c[0], [[0, DOOR_UNDER[0], DOOR_UNDER[1], 0, 0], [mm('11:00') + i * 25, DOOR_UNDER[0], DOOR_UNDER[1], 0, 0], [mm('11:10') + i * 25, -4.1, -1.0, 0, 0.5], [mm('11:30') + i * 25, c[1], -1.0, c[3], 0.5], [mm('11:36') + i * 25, c[1], c[2], c[3], 0]],
      ['local-1'], 'carried out through the pit door and aimed over the stalls', { show: [mm('11:00') + i * 25, 99999] });
  });

  /* ================================================================ BAKE, STATE, TICK, CHECK */
  for (var pid in api.pieces) bake(api.pieces[pid].group);
  // the moving sub-parts are merged inside themselves too (a door's slats, a head's shell)
  (function () { var lives = []; ROOT.traverse(function (o) { if (o.userData.live && !o.isMesh && o.children.length > 1) lives.push(o); }); lives.forEach(function (o) { bake(o); }); })();

  /* the house's rules, on the pieces given, at the interval's times given: nothing on a seat or in a side aisle, cross aisles
     keep 1.1 m, the pit's things under the deck */
  function houseRules(ids, Ts) {
    var bb = new THREE.Box3(), bad = [];
    Ts.forEach(function (T) {
      applyT(T);
      for (var hi = 0; hi < ids.length; hi++) {
        var hid = ids[hi], hp = api.pieces[hid]; if (hp.zone !== 'house' || !hp.group.visible) continue;
        ROOT.updateMatrixWorld(true);
        var inv = new THREE.Matrix4().copy(ROOT.matrixWorld).invert(), pts = [], q = new V3(), m4 = new THREE.Matrix4();
        bb.makeEmpty();
        hp.group.traverse(function (m) {
          if (!m.isMesh || m.userData.lamp || !m.visible || m.isInstancedMesh) return;
          var vis = true, a = m; while (a && a !== hp.group) { if (!a.visible) vis = false; a = a.parent; } if (!vis) return;
          if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
          var gb = m.geometry.boundingBox; m4.multiplyMatrices(inv, m.matrixWorld);
          var flat = (gb.max.y - gb.min.y) < 0.02 && Math.abs(m.matrixWorld.elements[5]) < 0.1 ? false : (gb.max.y - gb.min.y) < 0.02;
          var mb = new THREE.Box3(), cs = [], PA = m.geometry.attributes.position, stride = Math.max(1, Math.floor(PA.count / 4000));
          for (var vi = 0; vi < PA.count; vi += stride) { q.fromBufferAttribute(PA, vi).applyMatrix4(m4); mb.expandByPoint(q); bb.expandByPoint(q); cs.push([q.x, q.y, q.z, m.name || m.parent.name]); }
          if (mb.max.y - mb.min.y < 0.02) return;                                          // tape and paint on the floor
          Array.prototype.push.apply(pts, cs);
        });
        if (!pts.length) continue;
        pts.forEach(function (c3) {
          var c = [c3[0], c3[2]], low = c3[1], hidn = hid + (c3[3] ? ' (' + c3[3] + ')' : '');
          if (c[1] > -0.15) return;
          var R = Math.hypot(c[0], CZ - c[1]), ang = Math.abs(Math.atan2(c[0], CZ - c[1]) / DEG), f = floorY(c[0], c[1]);
          if (low > f + 2.3 || low < f + 0.02) return;                                      // flown clear of heads, or paint on the floor
          var seats = (R > 19.65 && R < 31.6) || (R > 33.5 && R < 44.65) || (R > 46.4 && R < 51.0);
          if (seats && ang < 29.5) bad.push(hidn + ' on seats (R ' + R.toFixed(1) + ', ' + ang.toFixed(1) + ' deg) at T ' + T);
          if (ang >= 29.5 && R > 19.65) bad.push(hidn + ' in a side aisle at T ' + T);
          if (R >= 31.6 && R <= 33.5 && R < 32.93) bad.push(hidn + ' cross aisle 1: leaves under 1.1 m (R ' + R.toFixed(2) + ') at T ' + T);
          if (R >= 44.65 && R <= 46.4 && R < 45.83) bad.push(hidn + ' cross aisle 2: leaves under 1.1 m (R ' + R.toFixed(2) + ') at T ' + T);
          if (R >= 51.0 && R < 52.2) bad.push(hidn + ' in the rear aisle at T ' + T);
        });
        if (Math.hypot((bb.min.x + bb.max.x) / 2, CZ - (bb.min.z + bb.max.z) / 2) < 19.0 && bb.max.z < -0.15 && bb.max.y > 0.45 && bb.min.y < 0) bad.push(hid + ' in the pit stands ' + bb.max.y.toFixed(2) + ' m over the deck at T ' + T);
      }
    });
    return bad.filter(function (s, i) { return bad.indexOf(s) === i; });
  }

  // ---- one more merge: every piece that never moves joins one group a zone (stage, house), so its meshes merge across
  //      pieces by material (the draw-call budget).  The house's rules are checked on them first and kept.
  var MOVES = { zamboni: 1, 'truss-a': 1, 'truss-b': 1, lectern: 1 }, staticIds = [];
  for (var sid in api.pieces) { var spc = api.pieces[sid]; if (!spc.track && !MOVES[sid]) staticIds.push(sid); }
  applyT(0);
  var STATIC_ISSUES = houseRules(staticIds, [0]);
  [[J, 'stage'], [HOUSE, 'house']].forEach(function (z) {
    var holder = grp(z[0], 'understudy: static ' + z[1]);
    staticIds.forEach(function (sid) { var spc = api.pieces[sid]; if (spc.group.parent === z[0]) { holder.add(spc.group); spc.static = true; } });
    bake(holder);
  });
  /* ---- freezing: outside the interval nothing on the timeline moves, so the tracked pieces' meshes are merged once per
     look (Act One at T 0, Act Two at T 900) into one mesh a material and zone, and the originals hidden.  The interval
     shows the originals.  Live parts (lamps, heads, doors, platform tops, wagons...) are never frozen. */
  var NOFREEZE = { 'wagon-crawl': 1, 'wagon-locker': 1, 'wagon-truck': 1 }, FROZEN = {}, CUR = null;
  function freezeMeshes() {
    var out = [];
    TRACKS.forEach(function (tr) {
      if (NOFREEZE[tr.id] || !tr.pc.group.visible) return;
      (function walk(o) { for (var i = 0; i < o.children.length; i++) { var c = o.children[i]; if ((c.userData.live && !c.userData.freeze) || !c.visible) continue;
        if (c.isMesh && !c.isInstancedMesh && !c.userData.lamp) out.push(c); if (c.children.length) walk(c); } })(tr.pc.group);
    });
    return out;
  }
  function freeze(key) {
    unfreeze();
    if (!FROZEN[key]) {
      ROOT.updateMatrixWorld(true);
      var list = freezeMeshes(), zones = [[J, grp(J, 'understudy: frozen ' + key)], [HOUSE, grp(HOUSE, 'understudy: frozen house ' + key)]], made = [];
      zones.forEach(function (z) {
        var inv = new THREE.Matrix4().copy(z[0].matrixWorld).invert(), buckets = {};
        list.forEach(function (m) {
          var a = m; while (a && a !== z[0] && a !== ROOT) a = a.parent; if (a !== z[0]) return;
          var k = m.material.uuid; (buckets[k] || (buckets[k] = { m: m.material, g: [] })).g.push(m);
        });
        for (var k in buckets) {
          var b = buckets[k], parts = b.g.map(function (m) { var gg = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); gg.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld)); if (!gg.attributes.uv) gg.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(gg.attributes.position.count * 2), 2)); if (!gg.attributes.normal) gg.computeVertexNormals(); return gg; });
          var M = new THREE.Mesh(mergeGeos(parts), b.m); M.castShadow = SHADOWS; M.receiveShadow = SHADOWS; if (b.m.transparent) M.renderOrder = 2; z[1].add(M);
        }
        made.push(z[1]);
      });
      FROZEN[key] = { list: list, groups: made };
    }
    CUR = FROZEN[key]; CUR.list.forEach(function (m) { m.visible = false; }); CUR.groups.forEach(function (g) { g.visible = true; });
    // what is out of sight in this look (flown out, or a wagon in Act Two) is not drawn at all
    CUR.away = [];
    TRACKS.forEach(function (tr) { var g = tr.pc.group; if (g.visible && (g.position.y >= FLY - 0.6 || (key === 'a2' && WAGONS[tr.id]))) { g.visible = false; CUR.away.push(g); } });
  }
  function unfreeze() { if (!CUR) return; CUR.list.forEach(function (m) { m.visible = true; }); CUR.groups.forEach(function (g) { g.visible = false; }); (CUR.away || []).forEach(function (g) { g.visible = true; }); CUR = null; }
  api.freezing = opts.freeze !== false;

  // ---- states.  preshow/act1: T 0, truss hanging; trussFall: T 0, the fall runs (1.2 s); intermission: T from the
  //      progress; act2/bows: T 900; bare: nothing shown.
  var FALL_SECONDS = 1.2;
  Object.defineProperty(api, 'intermissionProgress', {
    get: function () { return api._ip; },
    set: function (v) { api._ip = Math.max(0, Math.min(1, +v || 0)); if (api.state === 'intermission') applyT(api._ip * INTERVAL); }
  });
  function act(n) {                                                          // per-act switches that are not on the timeline
    api.setPeriod(n === 2 ? 'PERIOD 2' : '');
    if (n === 2) api.setClock('20:00');
  }
  api.setState = function (s) {
    if (s !== api.state && s !== 'bows') Object.keys(PLATS).forEach(function (k) { PLATS[k].override = false; });   // a new state starts from the set's own heights
    api.state = s; ROOT.visible = s !== 'bare';
    unfreeze();
    if (s === 'preshow' || s === 'act1') { api._falling = false; applyT(0); trussPose(s === 'preshow' ? 7.4 : TRUSS.trim, 0); setDock(s === 'preshow' ? 0 : DOCK.u); act(1); api.setPlow(s === 'preshow' ? 0 : DOCK.plow); }
    else if (s === 'trussFall') { applyT(0); api._falling = true; api._fallT = 0; if (TRUSS.trim > 6) TRUSS.trim = 3.4; trussPose(TRUSS.trim, 0); act(1); }
    else if (s === 'intermission') { api._falling = false; trussPose(TRUSS.trim, 1); setDock(0); applyT(api._ip * INTERVAL); act(2); }
    else if (s === 'act2' || s === 'bows') { api._falling = false; trussPose(TRUSS.trim, 1); applyT(INTERVAL); act(2); }
    if (api.freezing && s !== 'intermission' && s !== 'bare') freeze(s === 'act2' || s === 'bows' ? 'a2' : 'a1');
    return api;
  };
  api.trussFall = function () { api.setState('trussFall'); return api; };
  api.platform = function (name, top) {                                       // Act Two: set a platform's top (m over the deck)
    var phys = PLAT_NAMES[api.state === 'act1' || api.state === 'preshow' ? 'a1' : 'a2'][name], pc = api.pieces[phys];
    if (!pc) return; pc.override = true; pc.setTop(top);
  };
  api.platformTop = function (name) { var phys = PLAT_NAMES[api.state === 'act1' || api.state === 'preshow' ? 'a1' : 'a2'][name]; return api.pieces[phys] ? api.pieces[phys].top : null; };

  var spin = 0;
  api.tick = function (dt) {
    dt = Math.max(0, Math.min(0.25, dt || 0)); spin += dt;
    if (api._falling) {
      api._fallT += dt; var u = Math.min(1, api._fallT / FALL_SECONDS); trussPose(TRUSS.trim, u);
      if (u >= 1) api._falling = false;
    }
    // sparks: a function of the time since the landing (fall u 0.72)
    var sp = TRUSS.sparks, since = (TRUSS.fall - 0.72) * FALL_SECONDS + (TRUSS.fall >= 1 ? (api._sparkT = (api._sparkT || 0) + dt) : (api._sparkT = 0));
    sp.pts.visible = TRUSS.fall >= 0.72 && since < 0.8 && api.state === 'trussFall';
    if (sp.pts.visible) { var P_ = sp.pts.geometry.attributes.position; for (var i = 0; i < sp.n; i++) { var v = sp.vel[i]; P_.setXYZ(i, sp.at[0] + v[0] * since * (0.6 + 0.4 * (i % 3) / 2) + (i % 7) * 0.4 - 1.4, Math.max(0.01, sp.at[1] + v[1] * since - 4.9 * since * since), sp.at[2] + v[2] * since * 0.6); } P_.needsUpdate = true; sp.pts.material.opacity = Math.max(0, 1 - since / 0.8); }
    // snow at the dock door, while it is open
    var S_ = DOCK.snow; S_.pts.visible = DOCK.u > 0.05 && DOCK.pc.group.visible;
    if (S_.pts.visible) { var Ps = S_.pts.geometry.attributes.position; for (var j = 0; j < S_.n; j++) { var z = Ps.getZ(j) + S_.v[j] * dt * 1.6, y = Ps.getY(j) - S_.v[j] * dt * 0.4, x = Ps.getX(j) + Math.sin(spin * 2 + j) * dt * 0.3; if (z > 3.5 || y < 0) { z = rr(-2.6, -0.4); y = rr(0.2, 3.1 * DOCK.u + 0.1); x = rr(-1.55, 1.55); } Ps.setXYZ(j, x, y, z); } Ps.needsUpdate = true; }
    for (var k = 0; k < TICKS.length; k++) TICKS[k](dt, spin);
    return api;
  };

  /* ---- check(): the timeline never pops a piece in sight or jumps it; the house's rules; ids; budgets */
  var PRACTICALS = [103, 104, 105, 106, 107, 108, 109, 110, 112, 113, 114, 115, 116, 117, 118, 131, 133, 134];      // 132: the 131 lamps answer to it from 12:30 of the interval
  function inViewStage(p) { return Math.abs(p.x) < 9.37 && p.z > -8.31 && p.z < 5.86 && p.y < 8.5; }       // set frame
  api.check = function (o) {
    o = o || {};
    var out = { ok: true, errors: [], warnings: warnings.slice(), stats: countScene() }, err = function (s) { out.errors.push(s); out.ok = false; };
    var keepState = api.state, keepIp = api._ip, keepFall = TRUSS.fall;
    // ids
    var seen = {}; lights.forEach(function (e) { if (seen[e.id]) err('duplicate light id ' + e.id); seen[e.id] = 1; });
    var chans = {}; lights.forEach(function (e) { if (e.channel) chans[e.channel] = (chans[e.channel] || 0) + 1; });
    out.channels = chans;
    PRACTICALS.forEach(function (c) { if (!chans[c]) out.warnings.push('no lamp for practical channel ' + c); });
    // the timeline, in 1 s steps
    unfreeze(); api.state = 'intermission'; trussPose(TRUSS.trim, 1);
    var step = o.step || 0.5,                                           // a piece may move at most 1.4 m/s (a brisk walk)
       prev = {}, pops = 0, jumps = 0, v = new V3(), jumpBy = {};
    for (var T = 0; T <= INTERVAL + 1e-6; T += step) {
      applyT(T);
      for (var i = 0; i < TRACKS.length; i++) {
        var tr = TRACKS[i], g = tr.pc.group, house = tr.pc.zone === 'house';
        if (!isFinite(g.position.x + g.position.y + g.position.z)) { err('NaN position: ' + tr.id + ' at ' + T); continue; }
        v.copy(g.position);
        var seen_ = house ? (v.z < -0.15) : inViewStage(v), vis = g.visible && (!g.parent || g.parent.visible !== false);
        var p = prev[tr.id];
        if (p) {
          if (p.vis !== vis && (seen_ || p.seen)) { pops++; if (pops < 12) err('pops ' + (vis ? 'in' : 'out') + ' in sight: ' + tr.id + ' at ' + Math.round(T) + ' s'); }
          var d = v.distanceTo(p.pos); if (d > 0.7 * step / 0.5 && vis && p.vis) { jumps++; if (!jumpBy[tr.id]) jumpBy[tr.id] = [0, T]; if (d > jumpBy[tr.id][0]) jumpBy[tr.id] = [d, T]; }
        }
        prev[tr.id] = { vis: vis, seen: seen_, pos: v.clone() };
      }
    }
    Object.keys(jumpBy).forEach(function (id) { err('moves too fast (' + (jumpBy[id][0] / step).toFixed(2) + ' m/s): ' + id + ' near ' + Math.round(jumpBy[id][1]) + ' s'); });
    out.timeline = { steps: Math.round(INTERVAL / step) + 1, tracks: TRACKS.length, pops: pops, jumps: jumps };
    // pieces present in one act only must have a track
    for (var id in api.pieces) { var pc = api.pieces[id]; if ((!pc.a1) !== (!pc.a2) && !pc.track) err('one-act piece without a track: ' + id); }
    // the house: nothing on a seat, nothing in a side aisle, cross aisles keep 1.1 m, the pit's things under the deck
    houseRules(Object.keys(api.pieces), [0, INTERVAL]).concat(STATIC_ISSUES).forEach(err);

    var draws = {}; ['act1', 'act2'].forEach(function (st) { api.setState(st); draws[st] = countScene().drawn; }); api.setState('intermission'); api.intermissionProgress = 0.5; draws.intermission = countScene().drawn;
    out.draws = draws; out.stats.meshes = Math.max(draws.act1, draws.act2);
    if (out.stats.triangles > 400000) err('over the triangle budget: ' + out.stats.triangles + ' (400k)');
    if (out.stats.textureMB > 80) err('over the texture budget: ' + out.stats.textureMB + ' MB (80)');
    if (out.stats.meshes > 500) err('over the draw budget: ' + out.stats.meshes + ' meshes drawn in an act (500)');
    // restore
    api._ip = keepIp; api.setState(keepState); if (keepState === 'trussFall') trussPose(TRUSS.trim, keepFall);
    return out;
  };

  api.setState('preshow');

  function countScene() {
    var tri = 0, meshes = 0, tex = {}, bytes = 0;
    var drawn = 0; ROOT.traverseVisible(function (o) { if (o.isMesh || o.isSprite || o.isPoints) drawn++; });
    ROOT.traverseVisible(function (o) {
      if (!o.isMesh && !o.isSprite && !o.isPoints) return;
      meshes++;
      if (o.geometry) { var g = o.geometry, n = g.index ? g.index.count / 3 : g.attributes.position.count / 3; tri += n * (o.isInstancedMesh ? o.count : 1); }
      var ms = Array.isArray(o.material) ? o.material : [o.material];
      ms.forEach(function (m) { if (!m) return; ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'alphaMap'].forEach(function (k) { var t = m[k]; if (t && !tex[t.uuid]) { tex[t.uuid] = 1; bytes += (t.userData && t.userData.bytes) || (t.image && t.image.width ? t.image.width * t.image.height * 5.3 : 0); } }); });
    });
    return { triangles: Math.round(tri), meshes: meshes, drawn: drawn, textures: Object.keys(tex).length, textureMB: Math.round(bytes / 1048576) };
  }
  api.stats = countScene;
  api.ready = Promise.all(pending.slice()).then(function () { return Promise.all(pending); }).then(function () { return api; });
  api.warnings = warnings;
  api.modelsUsed = modelsUsed;
  api.setChannel = function (ch, level, colour) { lights.forEach(function (e) { if (e.channel === ch) e.set(colour, level); }); };
  api.light = function (id) { return lightById[id] || null; };
  api.dispose = function () {
    if (ROOT.parent) ROOT.parent.remove(ROOT);
    disposables.forEach(function (o) { if (o && o.dispose) o.dispose(); }); disposables.length = 0;
  };
  return api;
}

root.UNDERSTUDY_SCENERY = { build: build, version: '2026-12-19' };
})(typeof window !== 'undefined' ? window : this);
