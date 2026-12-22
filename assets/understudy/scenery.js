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
    if (bump) { var hc = cnv(size[0], size[1]); bump(hc.getContext('2d', { willReadFrequently: true }), hc.width, hc.height); r.normalMap = normalFrom(hc, bump.k || 2); }   // (read back: a CPU canvas, no wait on the GPU — THE LOAD CLOCK)
    return (PROC[name] = r);
  }

  /* ---------------------------------------------------------------- image textures (Poly Haven / ambientCG sets) */
  var texLoader = new THREE.TextureLoader();
  var FILE_TEX = {};
  var HERO_TEX = {};
  // THE PRE-SIZED TEXTURES (2026-12-21, the second load pass): opts.presized is assets/understudy/textures-s/manifest.json
  // (tools/presize-textures.py): a map this file would shrink, already at that size — fetched instead of the 1k/2k original and
  // used as it comes (no canvas, no main-thread resample). A map it does not list is fetched and shrunk as before.
  var PRE = opts.presized || null;
  function preOf(sec, key) { var e = PRE && PRE[sec] && PRE[sec][key]; return e && e.f ? e : null; }
  function decoded(im, go) { if (im && im.decode) im.decode().then(go, go); else go(); }   // (decoded off the main thread before it is first uploaded)
  function fileTex(path, srgb, limit, grey) {
    var key = path + (grey ? '#grey' : '');
    if (FILE_TEX[key]) return FILE_TEX[key];
    var pre = preOf('tex', path + '@' + (limit || 512));
    var t, p = new Promise(function (res) {
      t = texLoader.load(BASE + (pre ? pre.f : path), function (tx) { decoded(tx.image, function () {
        var im = tx.image, L = limit || 512;
        if (im && im.width && (grey || Math.max(im.width, im.height) > L)) {       // the GPU budget: resample big maps down
          // (THE LOAD CLOCK, 2026-12-22: a grey map is read back with getImageData — on a GPU canvas that waited for everything the
          // GPU had queued, 2.4 s of the Van Wezel's load in one task. Read back, it is a CPU canvas from the start: no wait)
          var k = Math.min(1, L / Math.max(im.width, im.height)), c = cnv(Math.round(im.width * k), Math.round(im.height * k)), cg = c.getContext('2d', grey ? { willReadFrequently: true } : undefined);
          cg.drawImage(im, 0, 0, c.width, c.height);
          if (grey) {                                                    // (the look of the set, 2026-12-20) a coloured scan made a tint-able wear map:
            var id = cg.getImageData(0, 0, c.width, c.height), d = id.data, n = d.length / 4, sum = 0, q;   // its light and shade only, about 0.86
            for (q = 0; q < d.length; q += 4) sum += 0.3 * d[q] + 0.59 * d[q + 1] + 0.11 * d[q + 2];
            var mean = sum / n;
            for (q = 0; q < d.length; q += 4) { var l = 0.3 * d[q] + 0.59 * d[q + 1] + 0.11 * d[q + 2], v = Math.max(80, Math.min(255, 220 + (l - mean) * grey)); d[q] = d[q + 1] = d[q + 2] = v; }
            cg.putImageData(id, 0, 0);
          }
          tx.image = c; tx.needsUpdate = true;
        }
        tx.userData.bytes = tx.image.width * tx.image.height * 4 * 1.33; res(true); }); },
        undefined, function () { warn('texture missing: ' + path); res(false); });
    });
    pending.push(p);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return (FILE_TEX[key] = keep(t));
  }
  /* ambientCG's separate maps packed into ONE as Poly Haven's arm is (R ambient occlusion, G roughness, B metalness; a map
     the set does not have stays white, so the material's own number stands): one texture where there were three (the
     texture budget, 2026-12-20). paths: [ao, roughness, metalness], each a path or null. */
  function packTex(paths, L) {
    var c = cnv(L, L), g = c.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, L, L);
    var t = ctex(c, false, true), pre = preOf('pack', paths.map(function (x) { return x || ''; }).join('|') + '@' + L);
    if (pre) {                                                     // (packed ahead: THE PRE-SIZED TEXTURES)
      pending.push(new Promise(function (res) {
        var im = new Image();
        im.onload = function () { decoded(im, function () { t.image = im; t.needsUpdate = true; res(true); }); };
        im.onerror = function () { warn('texture missing: ' + pre.f); res(false); };
        im.src = BASE + pre.f;
      }));
      return t;
    }
    var all = g.getImageData(0, 0, L, L);
    paths.forEach(function (path, ch) {
      if (!path) return;
      pending.push(new Promise(function (res) {
        var im = new Image();
        im.onload = function () { var tc = cnv(L, L), tg = tc.getContext('2d'); tg.drawImage(im, 0, 0, L, L); var d = tg.getImageData(0, 0, L, L).data, o = all.data; for (var i = 0; i < o.length; i += 4) o[i + ch] = d[i]; g.putImageData(all, 0, 0); t.needsUpdate = true; res(true); };
        im.onerror = function () { warn('texture missing: ' + path); res(false); };
        im.src = BASE + path;
      }));
    });
    return t;
  }
  // the texture sets: [folder, diffuse, normal, arm-or-null, roughness-or-null, metalness-or-null, ao-or-null]
  var SETS = {
    plywood: ['plywood', 'plywood_diff_1k.jpg', 'plywood_nor_gl_1k.jpg', 'plywood_arm_1k.jpg'],
    planksBlack: ['black_painted_planks', 'black_painted_planks_diff_2k.jpg', 'black_painted_planks_nor_gl_2k.jpg', 'black_painted_planks_arm_2k.jpg'],
    woodWorn: ['wood_floor_worn', 'wood_floor_worn_diff_2k.jpg', 'wood_floor_worn_nor_gl_2k.jpg', 'wood_floor_worn_arm_2k.jpg'],
    shutter: ['painted_metal_shutter', 'painted_metal_shutter_diff_1k.jpg', 'painted_metal_shutter_nor_gl_1k.jpg', 'painted_metal_shutter_arm_1k.jpg'],
    greenPlate: ['metal_plate', 'metal_plate_diff_1k.jpg', 'metal_plate_nor_gl_1k.jpg', 'metal_plate_arm_1k.jpg'],
    rubberTiles: ['rubber_tiles', 'rubber_tiles_diff_1k.jpg', 'rubber_tiles_nor_gl_1k.jpg', 'rubber_tiles_arm_1k.jpg'],
    hessian: ['hessian_230', 'hessian_230_diff_1k.jpg', 'hessian_230_nor_gl_1k.jpg', 'hessian_230_arm_1k.jpg'],
    carpet: ['dirty_carpet', 'dirty_carpet_diff_1k.jpg', 'dirty_carpet_nor_gl_1k.jpg', 'dirty_carpet_arm_1k.jpg'],
    velour: ['velour_velvet', 'velour_velvet_diff_1k.jpg', 'velour_velvet_nor_gl_1k.jpg', 'velour_velvet_arm_1k.jpg'],
    block: ['acg_Bricks088', 'Bricks088_1K-JPG_Color.jpg', 'Bricks088_1K-JPG_NormalGL.jpg', null, 'Bricks088_1K-JPG_Roughness.jpg', null, 'Bricks088_1K-JPG_AmbientOcclusion.jpg'],
    brushed: ['acg_Metal009', 'Metal009_1K-JPG_Color.jpg', 'Metal009_1K-JPG_NormalGL.jpg', null, 'Metal009_1K-JPG_Roughness.jpg', 'Metal009_1K-JPG_Metalness.jpg', null],
    rubber: ['acg_Rubber004', 'Rubber004_1K-JPG_Color.jpg', 'Rubber004_1K-JPG_NormalGL.jpg', null, 'Rubber004_1K-JPG_Roughness.jpg', null, null],
    perforated: ['acg_SheetMetal001', 'SheetMetal001_1K-JPG_Color.jpg', 'SheetMetal001_1K-JPG_NormalGL.jpg', null, 'SheetMetal001_1K-JPG_Roughness.jpg', 'SheetMetal001_1K-JPG_Metalness.jpg', null],
    snow: ['acg_Snow014', 'Snow014_1K-JPG_Color.jpg', 'Snow014_1K-JPG_NormalGL.jpg', null, 'Snow014_1K-JPG_Roughness.jpg', null, 'Snow014_1K-JPG_AmbientOcclusion.jpg'],
    // (the look of the set, 2026-12-20: "real materials ... so nothing looks like flat plastic") the band's and the paint's surfaces
    paintWood: ['acg_PaintedWood006B', 'PaintedWood006B_1K-JPG_Color.jpg', 'PaintedWood006B_1K-JPG_NormalGL.jpg', null, 'PaintedWood006B_1K-JPG_Roughness.jpg', null, 'PaintedWood006B_1K-JPG_AmbientOcclusion.jpg'],
    dented: ['acg_Metal049C', null, 'Metal049C_1K-JPG_NormalGL.jpg', null, 'Metal049C_1K-JPG_Roughness.jpg', 'Metal049C_1K-JPG_Metalness.jpg', null],
    leather: ['acg_Leather027', 'Leather027_1K-JPG_Color.jpg', 'Leather027_1K-JPG_NormalGL.jpg', null, 'Leather027_1K-JPG_Roughness.jpg', null, null],
    plasticCase: ['acg_Plastic012B', 'Plastic012B_1K-JPG_Color.jpg', 'Plastic012B_1K-JPG_NormalGL.jpg', null, 'Plastic012B_1K-JPG_Roughness.jpg', null, null],
    cherry: ['lacquered_cherry_wood', 'lacquered_cherry_wood_diff_1k.jpg', 'lacquered_cherry_wood_nor_gl_1k.jpg', 'lacquered_cherry_wood_arm_1k.jpg'],
    rosewood: ['rosewood_veneer1', 'rosewood_veneer1_diff_1k.jpg', 'rosewood_veneer1_nor_gl_1k.jpg', 'rosewood_veneer1_arm_1k.jpg'],
    blackVeneer: ['flamed_black_veneer', 'flamed_black_veneer_diff_1k.jpg', 'flamed_black_veneer_nor_gl_1k.jpg', 'flamed_black_veneer_arm_1k.jpg'],
    weave: ['acg_Fabric079', 'Fabric079_1K-JPG_Color.jpg', 'Fabric079_1K-JPG_NormalGL.jpg', null, 'Fabric079_1K-JPG_Roughness.jpg', null, null],
  };
  // a set's colour map in pixels (default 512): small things and far things need no more (the texture budget, 2026-12-20)
  var SET_PX = { snow: 256, rubberTiles: 256, shutter: 256, leather: 256, plasticCase: 256, cherry: 256, rosewood: 256, blackVeneer: 256, weave: 256 };
  var SET_GREY = { paintWood: 1.6 };                                // a coloured scan used as tint-able light and shade
  var USE_FILES = opts.textures !== false;
  // the sets this file uses (only these are fetched). (2026-12-20, code review: seven sets nothing used — osb, corrugated, bluePlate,
  // concrete, hangar, brick, diamond — were taken out with their 22 MB of files; assets/understudy/CREDITS.md still names their sources)
  var USED_SETS = { plywood: 1, planksBlack: 1, woodWorn: 1, shutter: 1, block: 1, hessian: 1, carpet: 1, velour: 1, rubberTiles: 1, brushed: 1, rubber: 1, perforated: 1, snow: 1,
    paintWood: 1, dented: 1, leather: 1, plasticCase: 1, cherry: 1, rosewood: 1, blackVeneer: 1, weave: 1 }, SET_MAPS = {};
  function setMaps(name) {                                         // { map, normalMap, roughnessMap, metalnessMap, aoMap } for a set
    var s = SETS[name], f = 'textures/' + s[0] + '/', r = {}, L = HERO_TEX[name] ? 1024 : SET_PX[name] || 512;
    if (!USE_FILES) return r;
    if (SET_MAPS[name]) return SET_MAPS[name];
    var L2 = 256;                                                  // the detail maps at a quarter of the colour's pixels
    if (s[1]) r.map = fileTex(f + s[1], true, L, SET_GREY[name]); r.normalMap = fileTex(f + s[2], false, L2);
    if (s[3]) { var arm = fileTex(f + s[3], false, L2); r.aoMap = arm; r.roughnessMap = arm; r.metalnessMap = arm; }
    else if (s[4] || s[5] || s[6]) { var pk = packTex([s[6] && f + s[6], s[4] && f + s[4], s[5] && f + s[5]], L2); if (s[4]) r.roughnessMap = pk; if (s[5]) r.metalnessMap = pk; if (s[6]) r.aoMap = pk; }
    return (SET_MAPS[name] = r);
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
  /* EDGE WEAR AND VARIATION (the look of the set, 2026-12-20: "not super blocky and dull"): in the material's own shader, where a
     surface turns a corner (the chamfered edges every box here has: the shading normal leaves the face's own there) the paint is
     knocked back to what is under it — bare wood, bright steel — in patches, not a line; and every surface takes a slow
     variation of its tone over the stage (a sun-faded panel, a newer one) so a run of identical pieces is not one flat colour.
     Pure shader: no texture, no draw. kind: 'paint' (over wood), 'metal' (paint over steel), 'plastic' (scuffed lighter), 'none'. */
  var EW_KIND = { paint: ['vec3(0.52, 0.42, 0.31)', '0.85', '0.0', '0.55'], metal: ['vec3(0.62, 0.62, 0.64)', '0.32', '1.0', '0.75'], plastic: ['vec3(0.42, 0.42, 0.43)', '0.7', '0.0', '0.45'], none: ['vec3(0.0)', '1.0', '0.0', '0.0'] };
  var EW_GLSL = 'varying vec3 vEwP;\nfloat ewH(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }\n' +
    'float ewN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);\n' +
    '  return mix(mix(mix(ewH(i), ewH(i + vec3(1,0,0)), f.x), mix(ewH(i + vec3(0,1,0)), ewH(i + vec3(1,1,0)), f.x), f.y), mix(mix(ewH(i + vec3(0,0,1)), ewH(i + vec3(1,0,1)), f.x), mix(ewH(i + vec3(0,1,1)), ewH(i + vec3(1,1,1)), f.x), f.y), f.z); }\n';
  function edgeWear(m, kind, vary) {
    var K = EW_KIND[kind || 'paint'], V = (vary === undefined ? 0.16 : vary).toFixed(3);
    m.onBeforeCompile = function (sh) {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vEwP;')
        .replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 ewW = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n ewW = instanceMatrix * ewW;\n#endif\n vEwP = (modelMatrix * ewW).xyz; }');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + EW_GLSL)
        .replace('#include <map_fragment>', '#include <map_fragment>\nfloat ewE = 0.0;\n{ vec3 ewFn = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));\n' +
          '#ifndef FLAT_SHADED\n  float ewDev = 1.0 - abs(dot(ewFn, normalize(vNormal)));\n#else\n  float ewDev = 0.0;\n#endif\n' +
          '  float ewM = ewN(vEwP * 7.0) * 0.65 + ewN(vEwP * 29.0) * 0.35;\n' +
          '  ewE = smoothstep(0.03, 0.14, ewDev) * smoothstep(0.42, 0.62, ewM) * ' + K[3] + ';\n' +
          '  diffuseColor.rgb *= 1.0 - ' + V + ' * 0.5 + ' + V + ' * ewN(vEwP * 0.45 + 3.7);\n' +
          '  diffuseColor.rgb = mix(diffuseColor.rgb, ' + K[0] + ', ewE); }')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, ' + K[1] + ', ewE);')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, ' + K[2] + ', ewE);');
    };
    m.customProgramCacheKey = function () { return 'understudy-ew-' + (kind || 'paint') + V; };
    m.userData.edgeWear = kind || 'paint';
    return m;
  }
  function basic(name, p) { if (MATS[name]) return MATS[name]; var m = new THREE.MeshBasicMaterial(p); m.name = 'understudy: ' + name; MATS[name] = keep(m); return m; }
  function mat(name) { var m = MATS[name]; if (!m) throw new Error('understudy scenery: no material ' + name); return m; }

  /* ---------------------------------------------------------------- geometry */
  var GEO = {};
  function cached(key, fn) { return GEO[key] || (GEO[key] = keep(fn())); }
  // a box with rounded (seg >= 2) or chamfered (seg 1) edges, as three's RoundedBoxGeometry, with UVs in metres
  function rbox(w, h, d, r, seg) {
    seg = seg === undefined ? 1 : seg; r = Math.min(r === undefined ? 0.01 : r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4);
    if (r > 0.0005 && (seg === 1 || (seg === 2 && r < 0.03))) return chamferBox(w, h, d, r);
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
  /* a box with one chamfer on every edge and corner, its normals taken from the faces either side so the chamfer shades as a
     rounded edge: 44 triangles (a three-step rounded box is 108, five-step 300).  Most of the set is built of these. */
  function chamferBox(w, h, d, r) {
    return cached('cb' + [w, h, d, r].map(function (v) { return v.toFixed(4); }).join(','), function () {
      var H_ = [w / 2, h / 2, d / 2], I_ = [w / 2 - r, h / 2 - r, d / 2 - r], pos = [], nor = [], e1 = new V3(), e2 = new V3(), fn_ = new V3();
      function fp(k, s) { var p = [s[0] * I_[0], s[1] * I_[1], s[2] * I_[2]], n = [0, 0, 0]; p[k] = s[k] * H_[k]; n[k] = s[k]; return { p: p, n: n }; }
      function tri(a, b, c) {                                              // wound outward: checked against the normals
        e1.set(b.p[0] - a.p[0], b.p[1] - a.p[1], b.p[2] - a.p[2]); e2.set(c.p[0] - a.p[0], c.p[1] - a.p[1], c.p[2] - a.p[2]); fn_.crossVectors(e1, e2);
        var dn = fn_.x * (a.n[0] + b.n[0] + c.n[0]) + fn_.y * (a.n[1] + b.n[1] + c.n[1]) + fn_.z * (a.n[2] + b.n[2] + c.n[2]);
        (dn >= 0 ? [a, b, c] : [a, c, b]).forEach(function (v) { pos.push(v.p[0], v.p[1], v.p[2]); nor.push(v.n[0], v.n[1], v.n[2]); });
      }
      function quad(a, b, c, d) { tri(a, b, c); tri(a, c, d); }
      var S = [-1, 1];
      for (var k = 0; k < 3; k++) {
        var u = (k + 1) % 3, v = (k + 2) % 3;
        S.forEach(function (s) {
          function c(su, sv) { var q = [0, 0, 0]; q[k] = s; q[u] = su; q[v] = sv; return fp(k, q); }
          quad(c(-1, -1), c(1, -1), c(1, 1), c(-1, 1));                    // the face
          S.forEach(function (su) {                                         // its edge bands toward the u faces (each band once)
            function a(sv) { var q = [0, 0, 0]; q[k] = s; q[u] = su; q[v] = sv; return fp(k, q); }
            function b(sv) { var q = [0, 0, 0]; q[k] = s; q[u] = su; q[v] = sv; return fp(u, q); }
            quad(a(-1), a(1), b(1), b(-1));
          });
        });
      }
      S.forEach(function (sx) { S.forEach(function (sy) { S.forEach(function (sz) { var q = [sx, sy, sz]; tri(fp(0, q), fp(1, q), fp(2, q)); }); }); });
      var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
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
    if (standIn) standIn.userData.live = true;                                 // not baked: a baked stand-in could not be hidden when the model lands (code review)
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
    concrete: 3.0, hangar: 3.0, hessian: 0.8, carpet: 1.5, velour: 1.2, brick: 2.0, block: 1.6, diamond: 0.6, brushed: 1.0, rubber: 0.5, perforated: 0.4, snow: 1.6,
    paintWood: 1.1, dented: 0.9, leather: 0.45, plasticCase: 0.6, cherry: 0.7, rosewood: 0.45, blackVeneer: 0.8, weave: 0.16 };
  function tileSet(name) { var t = TILE[name] || 1, m = setMaps(name); for (var k in m) m[k].repeat.set(1 / t, 1 / t); return name; }
  for (var sname in SETS) if (USED_SETS[sname]) tileSet(sname);

  // a greyscale wear map: multiplies any colour into scuffed, dirty paint (tiles every 1.5 m)
  var WEAR = proc('wear', [512, 512], function (g, w, h) {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    grime(g, w, h, { n: 2500, a: 0.10, blots: 40, blotA: 0.10, blotR: 0.15, scratches: 70, scratchRgb: '90,90,90', scratchA: 0.25 });
    var gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, 'rgba(60,50,40,0.10)'); gr.addColorStop(0.3, 'rgba(60,50,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  }, function (g, w, h) { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); grime(g, w, h, { n: 1500, a: 0.25, rgb: '0,0,0', blots: 8, scratches: 90, scratchRgb: '40,40,40', scratchA: 0.5 }); });
  WEAR.map.repeat.set(1 / 1.5, 1 / 1.5); WEAR.normalMap.repeat.set(1 / 1.5, 1 / 1.5);
  /* paint (the look of the set, 2026-12-20): scuffed paint over WOOD takes ambientCG's painted-wood scan as its light and shade
     (its grain, its brush marks and knocks, tinted by the colour) and its normal; paint over STEEL (metal >= 0.3, or o.kind
     'metal') takes the dented-metal set; glossy plastics ('plastic') the scratched plastic's normal and roughness. Every one
     wears at its edges and varies in tone over the stage (edgeWear). */
  function paint(name, color, rough, metal, o) {
    o = Object.assign({}, o || {});
    var kind = o.kind || ((metal || 0) >= 0.3 ? 'metal' : 'paint'); delete o.kind;
    var set = kind === 'metal' ? 'dented' : kind === 'plastic' ? 'plasticCase' : 'paintWood';
    var p = Object.assign({ color: color, roughness: rough === undefined ? 0.55 : rough, metalness: metal || 0, normalScale: new THREE.Vector2(kind === 'paint' ? 0.55 : 0.4, kind === 'paint' ? 0.55 : 0.4) }, o);
    var m = std(name, p, set);
    if (kind === 'plastic') { m.map = null; m.aoMap = null; }        // (the plastic scan's own colour is black: its surface only)
    return edgeWear(m, kind);
  }
  // (the old hand-painted laminate and tolex: no longer used — the scans above are — but still painted, because the seeded random
  //  they draw keeps every later piece's jitter, sticker and colour where the set was checked)
  var PEBBLE = proc('pebble', [256, 256], function (g, w, h) {
    g.fillStyle = '#1b1c1e'; g.fillRect(0, 0, w, h); grime(g, w, h, { n: 3000, a: 0.12, rgb: '255,255,255', s: 2, blots: 12, blotA: 0.06, scratches: 40, scratchA: 0.18 });
  }, function (g, w, h) { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); for (var i = 0; i < 9000; i++) { g.fillStyle = 'rgba(' + (rnd() < 0.5 ? '0,0,0' : '255,255,255') + ',0.35)'; g.fillRect(rr(0, w), rr(0, h), 2, 2); } });
  var TOLEX = proc('tolex', [256, 256], function (g, w, h) {
    g.fillStyle = '#141416'; g.fillRect(0, 0, w, h); grime(g, w, h, { n: 2000, a: 0.08, rgb: '255,255,255', s: 1.5, blots: 10, blotA: 0.05, scratches: 25, scratchA: 0.15 });
  }, function (g, w, h) { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); for (var i = 0; i < 2500; i++) { g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.arc(rr(0, w), rr(0, h), rr(1, 3), 0, 7); g.fill(); } });
  // a hash for the new work's own variety (never the seeded rnd(): drawing on it would move everything built after)
  function hsh(i) { var s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); }

  std('galv', { color: 0xb4b9be, roughness: 0.42, metalness: 0.75 }, 'brushed');
  std('alu', { color: 0xdfe3e7, roughness: 0.28, metalness: 0.9 }, 'brushed');
  std('chrome', { color: 0xe8ebef, roughness: 0.12, metalness: 1.0 });
  edgeWear(std('steelDark', { color: 0x2a2c30, roughness: 0.5, metalness: 0.6, normalScale: new THREE.Vector2(0.6, 0.6) }, 'dented'), 'metal');
  edgeWear(std('blackSteel', { color: 0x141518, roughness: 0.55, metalness: 0.45, normalScale: new THREE.Vector2(0.6, 0.6) }, 'dented'), 'metal');
  edgeWear(mat('galv'), 'none', 0.12); edgeWear(mat('alu'), 'none', 0.1);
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
  edgeWear(std('caseABS', { color: 0xc8c8cc, roughness: 0.75, metalness: 0.05, normalScale: new THREE.Vector2(0.7, 0.7) }, 'plasticCase'), 'plastic');   // black flight-case laminate, scratched
  edgeWear(std('tolex', { color: 0x58585c, roughness: 0.85, metalness: 0, normalScale: new THREE.Vector2(0.9, 0.9) }, 'leather'), 'plastic');           // tolex (the amps' covering): a leather grain
  edgeWear(mat('planksBlack'), 'none', 0.2); edgeWear(mat('ply'), 'none', 0.2); edgeWear(mat('woodWorn'), 'none', 0.18);
  std('glass', { color: 0xcfe4ee, roughness: 0.04, metalness: 0.0, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.4 });
  std('lensGlass', { color: 0xfff7e0, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.6 });
  paint('paintYellow', 0xe2b21c, 0.5); paint('paintRed', 0xc22a22, 0.45); paint('paintBlue', 0x2a5db0, 0.45); paint('paintOrange', 0xe2731c, 0.5);
  paint('paintWhite', 0xeeeee8, 0.5); paint('paintGrey', 0x8b8f94, 0.55, 0.2, { kind: 'metal' }); paint('paintBlack', 0x1a1b1e, 0.6, 0.1, { kind: 'metal' }); paint('paintGreen', 0x2f7a4a, 0.5);
  paint('zamBlue', 0x2368b8, 0.32, 0.1, { kind: 'plastic' }); paint('zamWhite', 0xf0f0ec, 0.35, 0, { kind: 'plastic' }); paint('plowOrange', 0xe8731a, 0.4, 0.1, { kind: 'metal' });
  paint('woodBrown', 0x7a5634, 0.6); paint('woodDark', 0x4a2f1c, 0.5); paint('vinyl', 0x1c1c20, 0.45, 0, { kind: 'plastic' }); paint('plasticBlue', 0x1f5fb8, 0.35, 0, { kind: 'plastic' }); paint('plasticWhite', 0xe8e8e4, 0.4, 0, { kind: 'plastic' });
  paint('creamBoard', 0xe9e6dc, 0.6); paint('lockerGreen', 0x3f6b5a, 0.5, 0.3); paint('brass', 0xc9a24a, 0.3, 0.9); paint('drumRed', 0x8a1d26, 0.22, 0.1, { envMapIntensity: 1.0 });
  paint('coneOrange', 0xff6a10, 0.5); paint('tapeBlack', 0x111214, 0.75);
  basic('black', { color: 0x000000 });
  /* THE BAND'S SURFACES (the look of the set, 2026-12-20): lacquer is a clear coat over a figured wood (MeshPhysical: the coat's
     own sharp highlight over the wood's softer one), drum heads coated film, cymbals spun bronze (the lathe's grooves as a
     normal map, so the light runs round them in rings), keys ivory-white and gloss black. */
  function phys(name, p, set) {
    if (MATS[name]) return MATS[name];
    p = Object.assign({}, p); if (set) { var maps = setMaps(set); for (var k in maps) p[k] = maps[k]; }
    if (envMap) { p.envMap = envMap; if (p.envMapIntensity === undefined) p.envMapIntensity = 0.9; }
    var m = new THREE.MeshPhysicalMaterial(p); m.name = 'understudy: ' + name; MATS[name] = keep(m); return m;
  }
  var GROOVES = proc('cymbalGrooves', [16, 512], function (g, w, h) {         // along the lathe's profile (v): fine rings, hammer marks
    for (var y = 0; y < h; y++) { var v = 150 + 60 * Math.sin(y * 1.9) * Math.sin(y * 0.37) + (hsh(y) - 0.5) * 50; g.fillStyle = 'rgb(' + (v | 0) + ',' + (v | 0) + ',' + (v | 0) + ')'; g.fillRect(0, y, w, 1); }
  }, function (g, w, h) { for (var y = 0; y < h; y++) { var v = 128 + 70 * Math.sin(y * 1.9) + (hsh(y + 999) - 0.5) * 40; g.fillStyle = 'rgb(' + (v | 0) + ',' + (v | 0) + ',' + (v | 0) + ')'; g.fillRect(0, y, w, 1); } });
  GROOVES.normalMap.repeat.set(1, 1);
  phys('drumShell', { color: 0x9a1420, roughness: 0.38, metalness: 0.0, clearcoat: 1.0, clearcoatRoughness: 0.06, normalScale: new THREE.Vector2(0.15, 0.15), envMapIntensity: 1.1 }, 'cherry');
  phys('lacquerBlack', { color: 0x4a4a52, roughness: 0.35, metalness: 0.0, clearcoat: 1.0, clearcoatRoughness: 0.05, normalScale: new THREE.Vector2(0.1, 0.1), envMapIntensity: 1.1 }, 'blackVeneer');
  phys('nordRed', { color: 0xc0141a, roughness: 0.3, metalness: 0.0, clearcoat: 0.8, clearcoatRoughness: 0.12, envMapIntensity: 1.0 });
  edgeWear(std('drumHeadCoated', { color: 0xeeeae0, roughness: 0.62, metalness: 0, normalScale: new THREE.Vector2(0.25, 0.25) }, 'weave'), 'none', 0.08);
  MATS.drumHeadCoated.map = null;                                              // (the weave's normal only: a coated head's fine tooth)
  std('cymbal', { color: 0xd8a54a, roughness: 0.75, metalness: 1.0, roughnessMap: GROOVES.map, normalMap: GROOVES.normalMap, normalScale: new THREE.Vector2(0.5, 0.5), envMapIntensity: 1.3 });
  std('keyWhite', { color: 0xf1ede2, roughness: 0.28, metalness: 0, envMapIntensity: 0.7 });
  std('keyBlack', { color: 0x0c0c0e, roughness: 0.18, metalness: 0, envMapIntensity: 1.0 });
  edgeWear(std('kbBody', { color: 0x2a2a2e, roughness: 0.5, metalness: 0.1, normalScale: new THREE.Vector2(0.4, 0.4) }, 'plasticCase'), 'plastic');
  edgeWear(std('maple', { color: 0xe6c28a, roughness: 0.4, metalness: 0, envMapIntensity: 0.8 }, 'cherry'), 'none', 0.1);
  std('rosewood', { color: 0xffffff, roughness: 0.55, metalness: 0 }, 'rosewood');
  MATS.nickel = mat('chrome');                                                 // (one material: one draw fewer in each act's merge)
  std('grilleWeave', { color: 0x4a4a4e, roughness: 0.95, metalness: 0, normalScale: new THREE.Vector2(1.2, 1.2) }, 'weave');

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

  // stickers: what a touring case collects (painted into the atlas, about 10 cm)
  function stk(bg, fg, text, shape, o) {
    o = o || {};
    return function (x, w, h) {
      x.save(); x.fillStyle = bg;
      if (shape === 'round') { x.beginPath(); x.arc(w / 2, h / 2, w / 2 - 1, 0, 7); x.fill(); } else { x.fillRect(0, h * 0.15, w, h * 0.7); }
      if (o.bolt) { x.fillStyle = '#ffd34a'; x.beginPath(); x.moveTo(w * 0.55, h * 0.12); x.lineTo(w * 0.3, h * 0.55); x.lineTo(w * 0.5, h * 0.55); x.lineTo(w * 0.42, h * 0.88); x.lineTo(w * 0.72, h * 0.42); x.lineTo(w * 0.52, h * 0.42); x.closePath(); x.fill(); }
      x.fillStyle = fg; var ls = text.split('\n'); ls.forEach(function (l, i) { fitText(x, l, w / 2, h / 2 + (i - (ls.length - 1) / 2) * h * 0.22, w * 0.82, h * 0.2, FONT_BOLD); });
      x.restore(); wear(x, w, h, 1.2);
    };
  }
  var STICKERS = [stk('#141a3a', '#ffffff', '\nWINTER THUNDER', 'round', { bolt: true }), stk('#f2f1ea', '#c8201e', 'FRAGILE\nHANDLE WITH CARE'), stk('#c22a22', '#ffffff', 'GO\nELBOWS', 'round'),
    stk('#f2c81c', '#111', 'HEAVY\n2 PERSON LIFT'), stk('#111', '#d9d2c0', 'THUNDERHEAD\nAMPLIFICATION'), stk('#ffffff', '#2a5db0', 'I ♥\nCURLING', 'round'), stk('#2f9e4a', '#fff', 'ALL ACCESS\nCREW'),
    stk('#e2731c', '#111', 'NO STAGE\nDIVING'), stk('#5a2a7a', '#fff', 'FROSTBITE\nWORLD TOUR 09', 'round'), stk('#24304a', '#ffd34a', 'TRANS-SASKATCHEWAN\nORCHESTRA')];
  var AMP_N = 0;
  // the town's advertisements, laid out as a local sign shop would: a border, a picture, the name, the line under it, and
  // the address and number in small type.  kind picks the picture.
  function adIcon(x, kind, cx, cy, s, col) {
    x.save(); x.translate(cx, cy); x.fillStyle = col; x.strokeStyle = col; x.lineWidth = s * 0.08; x.lineCap = 'round';
    if (kind === 'bait') { x.beginPath(); x.ellipse(-s * 0.1, 0, s * 0.42, s * 0.22, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(s * 0.28, 0); x.lineTo(s * 0.55, -s * 0.2); x.lineTo(s * 0.55, s * 0.2); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(-s * 0.32, -s * 0.04, s * 0.05, 0, 7); x.fill(); x.lineWidth = s * 0.05; x.strokeStyle = '#c9a24a'; x.beginPath(); x.arc(s * 0.05, -s * 0.45, s * 0.14, 0, 7); x.stroke(); }
    else if (kind === 'hardware') { x.fillRect(-s * 0.06, -s * 0.2, s * 0.12, s * 0.7); x.fillRect(-s * 0.4, -s * 0.42, s * 0.75, s * 0.22); x.beginPath(); x.moveTo(s * 0.35, -s * 0.42); x.lineTo(s * 0.5, -s * 0.5); x.lineTo(s * 0.5, -s * 0.2); x.lineTo(s * 0.35, -s * 0.2); x.fill(); }
    else if (kind === 'motors') { x.beginPath(); x.moveTo(-s * 0.55, s * 0.15); x.lineTo(-s * 0.5, -s * 0.05); x.lineTo(-s * 0.25, -s * 0.1); x.lineTo(-s * 0.1, -s * 0.3); x.lineTo(s * 0.25, -s * 0.3); x.lineTo(s * 0.4, -s * 0.08); x.lineTo(s * 0.55, -s * 0.04); x.lineTo(s * 0.55, s * 0.15); x.fill(); x.fillStyle = '#222'; [-0.32, 0.32].forEach(function (k) { x.beginPath(); x.arc(k * s, s * 0.16, s * 0.12, 0, 7); x.fill(); }); x.fillStyle = '#ffe9a0'; x.fillRect(s * 0.47, -s * 0.03, s * 0.08, s * 0.06); }
    else if (kind === 'town') { x.beginPath(); x.ellipse(0, s * 0.1, s * 0.18, s * 0.3, 0, 0, 7); x.fill(); [-1, 1].forEach(function (d) { x.beginPath(); x.moveTo(d * s * 0.12, -s * 0.12); x.quadraticCurveTo(d * s * 0.5, -s * 0.2, d * s * 0.55, -s * 0.5); x.stroke(); x.beginPath(); x.moveTo(d * s * 0.35, -s * 0.2); x.lineTo(d * s * 0.4, -s * 0.45); x.stroke(); }); }
    else if (kind === 'hockey') { x.beginPath(); x.moveTo(-s * 0.45, -s * 0.45); x.lineTo(s * 0.25, s * 0.35); x.lineTo(s * 0.5, s * 0.35); x.stroke(); x.beginPath(); x.moveTo(s * 0.45, -s * 0.45); x.lineTo(-s * 0.25, s * 0.35); x.lineTo(-s * 0.5, s * 0.35); x.stroke(); x.fillStyle = '#111'; x.beginPath(); x.ellipse(0, s * 0.42, s * 0.16, s * 0.07, 0, 0, 7); x.fill(); }
    else if (kind === 'diner') { x.beginPath(); x.moveTo(-s * 0.45, s * 0.25); x.lineTo(s * 0.45, s * 0.25); x.lineTo(s * 0.1, -s * 0.35); x.closePath(); x.fill(); x.fillStyle = '#f2e0b0'; x.fillRect(-s * 0.45, s * 0.18, s * 0.9, s * 0.08); }
    else if (kind === 'curling') { x.beginPath(); x.ellipse(0, s * 0.12, s * 0.42, s * 0.25, 0, 0, 7); x.fill(); x.fillRect(-s * 0.06, -s * 0.3, s * 0.12, s * 0.3); x.fillRect(-s * 0.06, -s * 0.36, s * 0.35, s * 0.1); }
    else if (kind === 'propane') { x.beginPath(); x.moveTo(0, -s * 0.5); x.quadraticCurveTo(s * 0.4, -s * 0.05, s * 0.18, s * 0.35); x.quadraticCurveTo(0, s * 0.5, -s * 0.18, s * 0.35); x.quadraticCurveTo(-s * 0.35, 0, 0, -s * 0.5); x.fill(); x.fillStyle = '#ffd34a'; x.beginPath(); x.ellipse(0, s * 0.2, s * 0.08, s * 0.16, 0, 0, 7); x.fill(); }
    else { x.beginPath(); for (var i = 0; i < 10; i++) { var r = i % 2 ? s * 0.2 : s * 0.48, a = i * Math.PI / 5 - Math.PI / 2; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.fill(); }
    x.restore();
  }
  function townAd(name, col, tag, kind, o) {
    o = o || {};
    var phone = '306-555-0' + (100 + Math.floor(rnd() * 899)), street = pick(['MAIN ST', 'RAILWAY AVE', '2ND AVE N', 'HWY 16 W', 'CENTRE ST', 'NEXT TO THE CO-OP']);
    return function (x, w, h) {
      x.fillStyle = o.bg || '#f7f5ee'; x.fillRect(0, 0, w, h);
      x.strokeStyle = col; x.lineWidth = Math.max(2, h * 0.05); x.strokeRect(h * 0.05, h * 0.05, w - h * 0.1, h - h * 0.1);
      x.lineWidth = Math.max(1, h * 0.012); x.strokeRect(h * 0.11, h * 0.11, w - h * 0.22, h - h * 0.22);
      var ic = kind ? h * 0.62 : 0; if (kind) adIcon(x, kind, h * 0.2 + ic / 2, h * 0.5, ic * 0.8, col);
      var left = kind ? h * 0.2 + ic : h * 0.15, tw = w - left - h * 0.15;
      x.fillStyle = col; fitText(x, name, left + tw / 2, tag ? h * 0.38 : h * 0.47, tw, tag ? h * 0.34 : h * 0.44, FONT_BOLD);
      if (tag) { x.fillStyle = '#2a2a2c'; fitText(x, tag, left + tw / 2, h * 0.62, tw * 0.95, h * 0.13, FONT_NARROW); }
      x.fillStyle = '#555'; fitText(x, street + '  ·  ' + phone, left + tw / 2, h * 0.79, tw * 0.8, h * 0.085, FONT_NARROW);
      wear(x, w, h, o.wear === undefined ? 0.9 : o.wear);
    };
  }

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
    // bare ice shows only upstage, between the boards and the cover's edge (z -7.6 .. -5.3): the rest is under the arena's
    // ice-cover panels, as an arena floors its ice for a concert.  Only that strip of the painting is kept (GPU memory).
    var strip = cnv(W, Math.round(H * 2.3 / 13.2)); strip.getContext('2d').drawImage(c, 0, 0);
    var map = ctex(strip, true, false); map.anisotropy = 16;
    var sm = setMaps('snow');
    var iceMat = std('ice', { color: 0x6c7f8b, map: map, roughness: 0.05, metalness: 0, normalMap: sm.normalMap, normalScale: new THREE.Vector2(0.12, 0.12), envMapIntensity: 1.3 });
    if (sm.normalMap) { sm.normalMap.repeat.set(22 / 1.6, 13.2 / 1.6); }
    var m = mesh(g, plane(22, 2.3), iceMat, 0, 0.006, -6.45, -Math.PI / 2); m.castShadow = false;
    // ---- the ice cover: 1 m moulded plastic panels (charcoal, a non-slip grid, dog-bone joints), laid over the ice.  One
    //      painting for the whole floor (tones, wear, tape, scuffs, the dock's wet footprints), a tiling panel for the relief
    var CW = 1024, CH = 508, cc = cnv(CW, CH), cx = cc.getContext('2d'), PX = CW / 22, PZ = CH / 10.9;
    var rc = cnv(256, 128), rx2 = rc.getContext('2d'), RK = 256 / CW;                                // roughness, per panel
    function CXm(m) { return (m + 11) / 22 * CW; } function CZm(m) { return (m + 5.3) / 10.9 * CH; }  // set-frame metres -> canvas
    cx.fillStyle = '#141517'; cx.fillRect(0, 0, CW, CH); rx2.fillStyle = 'rgb(225,225,225)'; rx2.fillRect(0, 0, 256, 128);
    for (var tx = 0; tx < 22; tx++) for (var tz = 0; tz < 11; tz++) {
      var swap = rnd() < 0.07, v = swap ? Math.round(rr(58, 66)) : Math.round(rr(38, 50)), x0 = tx * PX, y0 = tz * PZ;
      var pg = cx.createLinearGradient(x0, y0, x0 + PX, y0 + PZ);                                    // moulded: a little lighter mid-panel
      pg.addColorStop(0, 'rgb(' + (v - 4) + ',' + (v - 3) + ',' + (v - 1) + ')'); pg.addColorStop(0.5, 'rgb(' + (v + 3) + ',' + (v + 4) + ',' + (v + (swap ? 9 : 6)) + ')'); pg.addColorStop(1, 'rgb(' + (v - 5) + ',' + (v - 4) + ',' + (v - 2) + ')');
      cx.fillStyle = pg; cx.fillRect(x0 + 1, y0 + 1, PX - 2, PZ - 2);
      var rv = Math.round(rr(205, 248)); rx2.fillStyle = 'rgb(' + rv + ',' + rv + ',' + rv + ')'; rx2.fillRect(x0 * RK, y0 * RK, PX * RK, PZ * RK);
      cx.fillStyle = 'rgba(255,255,255,0.035)'; cx.font = 'bold 6px ' + FONT_NARROW; cx.fillText('ARENADEK ' + (100 + tx * 11 + tz), x0 + 4, y0 + PZ - 5);   // moulded maker's mark
    }
    cx.fillStyle = '#08090a'; for (tx = 0; tx <= 22; tx++) cx.fillRect(tx * PX - 1, 0, 2, CH); for (tz = 0; tz <= 11; tz++) cx.fillRect(0, tz * PZ - 1, CW, 2);   // the seams
    cx.fillStyle = 'rgba(200,205,210,0.06)'; for (tx = 0; tx <= 22; tx++) cx.fillRect(tx * PX + 1, 0, 1, CH); for (tz = 0; tz <= 11; tz++) cx.fillRect(0, tz * PZ + 1, CW, 1);
    for (tx = 1; tx < 22; tx++) for (tz = 1; tz < 11; tz++) { cx.fillStyle = '#0c0d0e'; cx.fillRect(tx * PX - 5, tz * PZ - 2.5, 10, 5); cx.fillStyle = 'rgba(160,165,170,0.12)'; cx.fillRect(tx * PX - 5, tz * PZ - 2.5, 10, 1); }   // dog-bone joints
    function blot(xm, zm, r, rgba, k) { var X0 = CXm(xm), Y0 = CZm(zm), R = r * PX, gr = cx.createRadialGradient(X0, Y0, 0, X0, Y0, R); gr.addColorStop(0, rgba); gr.addColorStop(1, 'rgba(0,0,0,0)'); cx.fillStyle = gr; cx.fillRect(X0 - R, Y0 - R, 2 * R, 2 * R);
      if (k !== undefined) { var rg = rx2.createRadialGradient(X0 * RK, Y0 * RK, 0, X0 * RK, Y0 * RK, R * RK); rg.addColorStop(0, 'rgba(' + k + ',' + k + ',' + k + ',0.8)'); rg.addColorStop(1, 'rgba(' + k + ',' + k + ',' + k + ',0)'); rx2.fillStyle = rg; rx2.fillRect((X0 - R) * RK, (Y0 - R) * RK, 2 * R * RK, 2 * R * RK); } }
    // the crew's paths: dust worn pale from the dock, across the front, round the SM's corner and to both wings
    var paths = [[[-8.5, 0.8], [-6, 1.4], [-3, 2.2], [0, 2.6], [3.5, 2.4], [7, 2.8], [10.5, 3.6]], [[-9.8, 4.0], [-7, 3.6], [-4, 4.2], [0, 4.7], [5, 4.4], [10.5, 4.6]], [[-2, 2.2], [-1, -1.5], [0.5, -4.6]], [[6.5, 2.6], [7.6, -0.5], [8.6, -3.2]]];
    paths.forEach(function (pth) { for (var i = 0; i < pth.length - 1; i++) for (var s = 0; s < 1; s += 0.08) { var px = lerp(pth[i][0], pth[i + 1][0], s), pz = lerp(pth[i][1], pth[i + 1][1], s); blot(px + rr(-0.3, 0.3), pz + rr(-0.3, 0.3), rr(0.5, 1.0), 'rgba(150,146,138,' + rr(0.03, 0.07).toFixed(3) + ')', 175); } });
    // wet patches and salt rings where the snow came in at the dock; a trail of wet boot prints, fading
    for (var w2 = 0; w2 < 7; w2++) blot(-8.6 + rr(-0.8, 1.4), 0.6 + rr(-0.6, 1.0), rr(0.35, 0.8), 'rgba(4,5,7,0.35)', 40);
    for (w2 = 0; w2 < 10; w2++) { var sx = CXm(-8.4 + rr(-0.6, 1.4)), sy = CZm(0.8 + rr(-0.7, 1.0)), srr = rr(6, 16); cx.strokeStyle = 'rgba(225,228,230,' + rr(0.08, 0.2).toFixed(2) + ')'; cx.lineWidth = rr(0.6, 1.6); cx.beginPath(); cx.ellipse(sx, sy, srr, srr * rr(0.5, 0.9), rr(0, 3), 0, 7); cx.stroke(); }
    for (var fp = 0; fp < 34; fp++) { var u = fp / 34, bx = lerp(-8.2, -1.8, u) + (fp % 2 ? 0.09 : -0.09), bz = lerp(1.0, 2.3, u) + Math.sin(u * 5) * 0.25, a = 0.22 * (1 - u);
      cx.save(); cx.translate(CXm(bx), CZm(bz)); cx.rotate(-0.25); cx.fillStyle = 'rgba(214,218,222,' + a.toFixed(3) + ')'; cx.beginPath(); cx.ellipse(0, 0, 5.5, 2.4, 0, 0, 7); cx.fill(); cx.beginPath(); cx.ellipse(-7.5, 0, 3, 2.2, 0, 0, 7); cx.fill(); cx.restore(); }
    // caster and rubber scuffs, mostly along the paths; drag marks where cases were walked into place
    for (var sc = 0; sc < 420; sc++) {
      var pth2 = pick(paths), q = pick(pth2), sx0 = CXm(q[0] + rr(-2.2, 2.2)), sy0 = CZm(q[1] + rr(-1.4, 1.4)), sa = rr(-0.3, 0.3) + (rnd() < 0.5 ? 0 : Math.PI / 2) + (rnd() < 0.5 ? Math.PI : 0), sl = rr(4, 34);
      cx.strokeStyle = rnd() < 0.75 ? 'rgba(4,4,5,' + rr(0.15, 0.5).toFixed(2) + ')' : 'rgba(170,172,176,' + rr(0.05, 0.18).toFixed(2) + ')'; cx.lineWidth = rr(0.5, 2.6);
      cx.beginPath(); cx.moveTo(sx0, sy0); cx.quadraticCurveTo(sx0 + Math.cos(sa + 0.12) * sl / 2, sy0 + Math.sin(sa + 0.12) * sl / 2, sx0 + Math.cos(sa) * sl, sy0 + Math.sin(sa) * sl); cx.stroke();
    }
    // tape: old spike marks torn half off, adhesive ghosts, a few long runs; the white centre line with its metre numbers
    for (var tp = 0; tp < 70; tp++) { cx.save(); cx.translate(rr(0, CW), rr(0, CH)); cx.rotate(rnd() < 0.7 ? Math.round(rr(0, 3)) * Math.PI / 2 + rr(-0.05, 0.05) : rr(0, 3.14));
      var ghost = rnd() < 0.35, tl = rr(8, 40); cx.fillStyle = ghost ? 'rgba(120,118,110,0.18)' : pick(['rgba(226,178,28,0.85)', 'rgba(236,236,228,0.8)', 'rgba(200,32,30,0.75)', 'rgba(42,93,176,0.75)', 'rgba(47,158,74,0.7)', 'rgba(224,112,192,0.7)']);
      cx.fillRect(-tl / 2, -2.2, tl, 4.4); if (!ghost && rnd() < 0.6) { cx.fillRect(-2.2, -tl / 3, 4.4, tl * 0.66); } cx.fillStyle = 'rgba(0,0,0,0.25)'; cx.fillRect(-tl / 2, 1.2, tl, 1); cx.restore(); }
    cx.fillStyle = 'rgba(236,236,228,0.7)'; cx.fillRect(CXm(0) - 1.5, CZm(0.6), 3, CH - CZm(0.6) - 3);                        // the centre line, downstage half
    cx.fillStyle = 'rgba(236,236,228,0.8)'; cx.font = 'bold 9px ' + FONT_NARROW; cx.textAlign = 'center';
    for (var mk = -10; mk <= 10; mk++) { if (!mk) continue; var mx = CXm(mk); cx.fillStyle = 'rgba(20,20,22,0.9)'; cx.fillRect(mx - 6, CH - 16, 12, 11); cx.fillStyle = 'rgba(236,236,228,0.85)'; cx.fillText(String(Math.abs(mk)), mx, CH - 7); }
    for (var gl2 = 0; gl2 < 9; gl2++) { cx.fillStyle = 'rgba(190,255,190,0.55)'; cx.fillRect(CXm(-9 + gl2 * 2.25) - 4, CH - 26, 8, 3); }  // glow tape along the edge
    grime(cx, CW, CH, { n: 3500, a: 0.08, rgb: '0,0,0', blots: 70, blotA: 0.14, blotR: 0.05 });
    grime(cx, CW, CH, { n: 1500, a: 0.05, rgb: '170,168,160', blots: 25, blotA: 0.04, blotR: 0.04 });
    // the panel's relief, tiling once a metre: a bevelled edge, a seam groove, a non-slip grid of raised squares, joint recesses
    var hc = cnv(256, 256), hx = hc.getContext('2d');
    hx.fillStyle = '#909090'; hx.fillRect(0, 0, 256, 256);
    for (var e2 = 0; e2 < 10; e2++) { hx.strokeStyle = 'rgb(' + (80 + e2 * 3) + ',' + (80 + e2 * 3) + ',' + (80 + e2 * 3) + ')'; hx.lineWidth = 1; hx.strokeRect(e2 + 0.5, e2 + 0.5, 255 - 2 * e2, 255 - 2 * e2); }
    hx.strokeStyle = '#202020'; hx.lineWidth = 3; hx.strokeRect(0, 0, 256, 256);
    for (var gy = 16; gy < 244; gy += 8) for (var gx = 16; gx < 244; gx += 8) { hx.fillStyle = '#a6a6a6'; hx.fillRect(gx, gy, 4, 4); }
    [[0, 0], [256, 0], [0, 256], [256, 256]].forEach(function (c4) { hx.fillStyle = '#404040'; hx.fillRect(c4[0] - 14, c4[1] - 7, 28, 14); });
    var nrm = normalFrom(hc, 2.2); nrm.repeat.set(22, 10.9); nrm.offset.set(0, 0.1);
    var rough = ctex(rc, false, false);
    // a physical material only to turn the plastic's sheen down (specularIntensity): under hot stage light a dark floor
    // otherwise reads as pale grey from its reflection alone
    var coverMat = new THREE.MeshPhysicalMaterial({ map: ctex(cc, true, false), normalMap: nrm, normalScale: new THREE.Vector2(0.55, 0.55), roughnessMap: rough, roughness: 1.0, metalness: 0, color: 0xffffff, specularIntensity: 0.36, envMap: envMap, envMapIntensity: 0.25 });
    coverMat.name = 'understudy: iceCover'; MATS.iceCover = keep(coverMat);
    coverMat.map.anisotropy = 16;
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
    std('boardFace', { color: 0xffffff, map: BOARD.map, roughness: 0.45, normalMap: setMaps('plasticCase').normalMap, normalScale: new THREE.Vector2(0.3, 0.3) });   // (the HDPE's scratches: the plastic scan's surface)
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
    var KINDS = { 'ad-1': 'bait', 'ad-2': 'hardware', 'ad-3': 'motors', 'ad-4': 'town', 'ad-5': 'hockey' };
    ADS.forEach(function (a) {
      decal(g, a[1], Math.min(0.78, a[2] + 0.12), townAd(a[3], a[4], a[6], KINDS[a[0]]), a[5], 0.64, -7.44, 0, 0, 0, { res: 220, opaque: true });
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
    // ---- worked detail: the conditioner (side plates, the horizontal auger's housing, the blade's adjuster wheels, the
    //      hydraulic lines), the vertical auger's tube up into the snow tank, the cab (dash, pedals, armrests), lug nuts,
    //      mud flaps, fill caps, a broom and a shovel in their clips, the stickers and the road dirt
    [-1, 1].forEach(function (s) { mesh(g, rbox(0.05, 0.5, 0.7, 0.015, 1), 'paintGrey', s * 1.07, 0.42, -2.05); mesh(g, cyl(0.06, 0.06, 0.05, 12), 'blackSteel', s * 1.1, 0.75, -2.15, 0, 0, Math.PI / 2); mesh(g, cyl(0.012, 0.012, 0.3, 6), 'chrome', s * 1.1, 0.62, -2.15); });
    mesh(g, cyl(0.16, 0.16, 2.06, 16), 'paintGrey', 0, 0.34, -2.32, 0, 0, Math.PI / 2);                     // the horizontal auger's housing
    mesh(g, rbox(2.04, 0.03, 0.12, 0.01, 1), 'blackSteel', 0, 0.1, -2.36);                                  // the blade
    mesh(g, cyl(0.13, 0.13, 1.25, 14), 'zamWhite', 0.78, 1.05, -1.72, -0.18, 0, 0);                         // the vertical auger's tube
    mesh(g, cyl(0.145, 0.145, 0.05, 14), 'paintGrey', 0.78, 0.46, -1.83, -0.18, 0, 0); mesh(g, cyl(0.145, 0.145, 0.05, 14), 'paintGrey', 0.78, 1.66, -1.61, -0.18, 0, 0);
    [[-0.6, 0.012], [-0.3, 0.01], [0.3, 0.012], [0.55, 0.009]].forEach(function (hz) { mesh(g, tube([[hz[0], 1.3, -1.6], [hz[0] * 1.1, 1.0, -1.95], [hz[0] * 1.05, 0.68, -2.05], [hz[0], 0.62, -2.15]], hz[1], 5, 12), 'cable'); });
    mesh(g, rbox(0.62, 0.16, 0.22, 0.03, 2), 'blackSteel', -0.4, 1.72, -0.15, -0.5);                       // the dash, its gauges
    [[-0.52, 0xffffff], [-0.4, 0], [-0.28, 0]].forEach(function (gq) { mesh(g, cyl(0.035, 0.035, 0.012, 12), 'chrome', gq[0], 1.76, -0.08, 1.07); });
    mesh(g, rbox(0.07, 0.02, 0.12, 0.005, 1), 'rubberBlack', -0.48, 1.36, -0.25, -0.5); mesh(g, rbox(0.07, 0.02, 0.12, 0.005, 1), 'rubberBlack', -0.32, 1.36, -0.25, -0.5);
    [-0.7, -0.1].forEach(function (ax) { mesh(g, rbox(0.06, 0.06, 0.4, 0.02, 1), 'vinyl', ax, 1.72, -0.95); });
    [[-1.0, 1.2], [1.0, 1.2], [-1.0, -1.2], [1.0, -1.2]].forEach(function (w) {
      for (var ln = 0; ln < 5; ln++) { var la = ln / 5 * Math.PI * 2; mesh(g, cyl(0.014, 0.014, 0.03, 6), 'chrome', w[0] * 1.17, 0.4 + Math.sin(la) * 0.11, w[1] + Math.cos(la) * 0.11, 0, 0, Math.PI / 2); }
      mesh(g, rbox(0.42, 0.3, 0.012, 0.005, 1), 'rubberBlack', w[0] * 0.98, 0.3, w[1] - 0.48);              // the mud flaps
    });
    [[-0.5, 0.95], [0.4, 0.5]].forEach(function (cp) { mesh(g, cyl(0.07, 0.07, 0.05, 14), 'chrome', cp[0], 2.17, cp[1]); mesh(g, rbox(0.1, 0.02, 0.02, 0.005, 1), 'blackSteel', cp[0], 2.2, cp[1]); });
    mesh(g, cyl(0.016, 0.016, 1.5, 8), 'alu', 0.99, 1.0, 0.2, 0.15, 0, 0.02); mesh(g, rbox(0.06, 0.08, 0.36, 0.02, 1), 'vinyl', 1.0, 0.3, 0.33, 0.15);      // a broom in its clips
    mesh(g, cyl(0.016, 0.016, 1.1, 8), 'alu', 1.0, 1.05, -0.6, -0.1, 0, 0.02); mesh(g, rbox(0.012, 0.32, 0.36, 0.02, 1), 'alu', 1.0, 0.42, -0.66, -0.1);   // and a snow shovel
    [[0.3, 1.1, 0.6], [-0.2, 1.05, -0.5]].forEach(function (cl) { mesh(g, rbox(0.03, 0.05, 0.05, 0, 0), 'blackSteel', 0.99, cl[0], cl[2]); });
    mesh(g, cyl(0.065, 0.065, 0.36, 12), 'paintRed', -1.04, 1.1, -1.35); mesh(g, rbox(0.03, 0.04, 0.14, 0, 0), 'blackSteel', -1.04, 1.32, -1.35);   // the extinguisher on its bracket
    [-1, 1].forEach(function (s) {
      decal(g, 0.36, 0.16, words('DO NOT RIDE\nON CONDITIONER', '#111', '#f2c81c', FONT_BOLD, {}), s * 1.1, 0.5, -2.05, 0, s * Math.PI / 2, 0, { opaque: true, res: 300 });
      decal(g, 0.2, 0.2, words('552', '#ffffff', '#1d4f99', FONT_BOLD, { fill: 0.7 }), s * 0.986, 0.55, 1.45, 0, s * Math.PI / 2, 0, { opaque: true, res: 300 });
      decal(g, 3.4, 0.4, function (x, w, h) { for (var i = 0; i < 70; i++) { var gx = rr(0, w), gy = rr(h * 0.2, h), gr = x.createRadialGradient(gx, gy, 0, gx, gy, rr(4, 14)); gr.addColorStop(0, 'rgba(60,52,44,' + rr(0.1, 0.4).toFixed(2) + ')'); gr.addColorStop(1, 'rgba(60,52,44,0)'); x.fillStyle = gr; x.fillRect(gx - 14, gy - 14, 28, 28); } var g2 = x.createLinearGradient(0, h, 0, 0); g2.addColorStop(0, 'rgba(70,62,52,0.55)'); g2.addColorStop(1, 'rgba(70,62,52,0)'); x.fillStyle = g2; x.fillRect(0, 0, w, h); }, s * 0.987, 0.55, 0, 0, s * Math.PI / 2, 0, { res: 90 });
    });
    decal(g, 0.5, 0.14, words('CAUTION · HOT WATER', '#111', '#f2c81c', FONT_BOLD, {}), 0, 1.86, 1.71, 0, 0, 0, { opaque: true, res: 300 });
    decal(g, 0.3, 0.3, STICKERS[2], -0.75, 1.62, 1.71, 0, 0, 0.2, { res: 260 });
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
    // the press row at work: a laptop, a thermos, score sheets on a clipboard, bottles, a stick against the boards, the gate's latch
    mesh(g, rbox(0.34, 0.015, 0.24, 0.005, 1), 'alu', -1.0, 0.49, -0.22, 0, 0.2, 0); mesh(g, rbox(0.34, 0.22, 0.012, 0.005, 1), 'alu', -1.02, 0.6, -0.33, -0.3, 0.2, 0);
    mesh(g, cyl(0.045, 0.045, 0.28, 12), 'chrome', -0.45, 0.62, -0.25); mesh(g, cyl(0.05, 0.05, 0.06, 12), 'paintRed', -0.45, 0.79, -0.25);
    mesh(g, rbox(0.23, 0.008, 0.32, 0.003, 1), 'woodWorn', 0.2, 0.485, -0.2, 0, -0.3, 0); mesh(g, rbox(0.21, 0.004, 0.29, 0.001, 1), 'plasticWhite', 0.2, 0.491, -0.2, 0, -0.3, 0);
    [0.7, 0.82].forEach(function (bx) { mesh(g, cyl(0.035, 0.035, 0.22, 10), 'plasticWhite', bx, 0.59, -0.27); mesh(g, cyl(0.015, 0.02, 0.04, 8), 'plasticBlue', bx, 0.72, -0.27); });
    mesh(g, barGeo([1.6, 0.05, -0.55], [1.75, 1.45, -0.82], 0.014, 5), 'woodWorn'); mesh(g, rbox(0.035, 0.07, 0.3, 0.01, 1), 'paintBlack', 1.55, 0.04, -0.42, 0, 0.2, 0);
    mesh(g, rbox(0.04, 0.12, 0.05, 0.01, 1), 'chrome', 1.96, 0.75, -0.6); mesh(g, rbox(0.012, 0.95, 0.105, 0, 0), 'paintGrey', 2.0, 0.535, -0.45);
    decal(g, 0.14, 0.09, words('PRESS\nSTOP 47', '#fff', '#2a5db0', FONT_BOLD, {}), -0.7, 0.49, -0.05, -Math.PI / 2, 0, 0.3, { opaque: true, res: 500 });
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
    // Louise's lay-flat duct, ribbed, run out toward the front with a sandbag on it; the drums' transfer hose to the machines
    (function () { var path = [[-5.62, 0.25, 4.62], [-5.45, 0.09, 4.85], [-5.0, 0.065, 5.05], [-4.3, 0.065, 5.2]], c = new THREE.CatmullRomCurve3(path.map(function (q) { return new V3(q[0], q[1], q[2]); }));
      mesh(g, tube(path, 0.06, 10, 24), 'paintBlack'); for (var i = 1; i < 14; i++) { var q = c.getPointAt(i / 14), tg = c.getTangentAt(i / 14), rg = mesh(g, torus(0.062, 0.009, 4, 12), 'blackSteel', q.x, q.y, q.z); rg.quaternion.setFromUnitVectors(new V3(0, 0, 1), tg); }
      mesh(g, rbox(0.4, 0.1, 0.24, 0.05, 2), 'carpetBlack', -4.75, 0.11, 5.13, 0, 0.3, 0); })();
    mesh(g, tube([[-4.9, 0.88, 4.4], [-4.95, 0.95, 4.2], [-5.05, 0.3, 4.05], [-5.15, 0.4, 3.9]], 0.01, 5, 12), 'plasticWhite');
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
    PARBODY = PARBODY || lathe('par64', [[0.05, 0.22], [0.09, 0.2], [0.11, 0.1], [0.115, -0.15], [0.125, -0.17], [0.125, -0.19], [0.11, -0.19]], 10);
    mesh(head, PARBODY, o.body || 'paintBlack', 0, 0, 0, Math.PI, 0, 0);
    mesh(head, torus(0.12, 0.012, 4, 14), 'blackSteel', 0, -0.185, 0, Math.PI / 2);         // the gel frame (2026-12-20: fewer facets, it is 8 m up)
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
    // the lens and its LED ring are one mesh in the lamp's colour (one draw a head instead of two)
    var lens = new THREE.Mesh(cached('moverLens', function () { var d = new THREE.CircleGeometry(1, 20).toNonIndexed(), r = new THREE.TorusGeometry(0.095 / 0.085, 0.012 / 0.085, 6, 20).toNonIndexed(); r.translate(0, 0, -0.06); return mergeGeos([d, r]); }), lensMat);
    lens.scale.setScalar(0.085); lens.position.z = 0.165; lens.userData.lamp = true; head.add(lens);
    mesh(head, cyl(0.135, 0.135, 0.05, 18, true), 'paintBlack', 0, 0, 0.13, Math.PI / 2);                    // the head's front cowl
    for (var v = 0; v < 5; v++) mesh(head, rbox(0.004, 0.06, 0.16, 0, 0), 'paintBlack', -0.11 + 0.055 * v, 0.1, -0.02);   // cooling fins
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
      [-0.28, 0.28].forEach(function (lx) {                                  // a butterfly latch: a recessed dish, its wing, the keeper on the lid
        mesh(g, cyl(0.034, 0.034, 0.008, 10), 'chrome', lx * w, cy + h - 0.18, s * (d / 2 + 0.004), Math.PI / 2);
        mesh(g, rbox(0.045, 0.014, 0.008, 0, 0), 'blackSteel', lx * w, cy + h - 0.18, s * (d / 2 + 0.009), 0, 0, rr(-0.4, 0.4));
        mesh(g, rbox(0.04, 0.03, 0.008, 0, 0), 'chrome', lx * w, cy + h - 0.13, s * (d / 2 + 0.004));
      });
    });
    if (rnd() < 0.8) decal(g, 0.1, 0.1, pick(STICKERS), rr(0.05, 0.35) * w, mid - h * rr(0.05, 0.3), d / 2 + 0.006, 0, 0, rr(-0.35, 0.35), { res: 300 });
    if (rnd() < 0.5) decal(g, 0.1, 0.1, pick(STICKERS), w / 2 + 0.006, mid + h * rr(-0.1, 0.2), rr(-0.15, 0.15) * d, 0, Math.PI / 2, rr(-0.4, 0.4), { res: 300 });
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
  /* THE PIT LIFT IN THE CHANGEOVER (2026-12-20, the owner: "make it so they move the pit elevator down then change the stuff on it
     then move it back up"). The Van Wezel's orchestra lift (its top at the stalls floor all evening: the "pit" this dressing
     stands in) goes down to its orchestra level (LIFTX.drop under the stalls) at the interval's top, everything standing on it
     riding down with it; the Act One pit is struck and Act Two's set while it is down, through the orchestra-level door under the
     lip (behind the pit door, DOOR_UNDER, the same level); then it comes back up. api.liftK(T): 0 up … 1 down, a pure function
     of the interval's seconds; the page drives the real lift to it (its stair wagon rolled in first). */
  var LIFTX = { x0: -10.2, x1: 10.2, z0: -5.6, z1: 1.0, drop: 1.633, down: [mm('0:14'), mm('0:38')], up: [mm('5:12'), mm('5:36')] };
  api.lift = LIFTX;
  api.liftK = function (T) { return smooth((T - LIFTX.down[0]) / (LIFTX.down[1] - LIFTX.down[0])) * (1 - smooth((T - LIFTX.up[0]) / (LIFTX.up[1] - LIFTX.up[0]))); };
  var LIFT_RIDERS = null, LIFT_BASE = {};
  function liftRide(T) {
    if (!MOVES) return;                                                        // (during the build: nothing rides yet)
    if (!LIFT_RIDERS) { LIFT_RIDERS = []; for (var id in api.pieces) { var pc = api.pieces[id]; if ((pc.zone === 'house' && pc.track) || MOVES[id]) LIFT_RIDERS.push(pc); } }   // (the house's movers; the pit's own furniture, the penalty box among it)
    var dy = LIFTX.drop * (api.state === 'intermission' ? api.liftK(T) : 0);
    for (var i = 0; i < LIFT_RIDERS.length; i++) {
      var pc = LIFT_RIDERS[i], g = pc.group;
      if (!pc.track) { if (LIFT_BASE[pc.id] === undefined) LIFT_BASE[pc.id] = g.position.y; g.position.y = LIFT_BASE[pc.id]; }   // (a static one: from where it stands)
      var p = g.position, ax = pc.zone === 'house' ? p.x : -p.x, az = pc.zone === 'house' ? p.z : 5.71 - p.z;   // (a stage piece: the set's frame, turned and 5.71 m upstage)
      if (p.y < -0.02 && ax > LIFTX.x0 && ax < LIFTX.x1 && az > LIFTX.z0 && az < LIFTX.z1) p.y -= dy;
    }
  }
  function applyT(T) {
    curT = T;
    for (var i = 0; i < TRACKS.length; i++) {
      var tr = TRACKS[i], g = tr.pc.group, s = sample(tr, T);
      g.position.set(s.p[0], s.p[1], s.p[2]); g.rotation.set(s.r[0] * DEG, s.r[1] * DEG, s.r[2] * DEG);
      g.visible = tr.show ? (T >= tr.show[0] && T < tr.show[1]) : true;
      if (tr.fn) tr.fn(T, tr.pc, s);
    }
    for (var k = 0; k < TIMED.length; k++) TIMED[k](T);
    liftRide(T);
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
    // couplers at its ends: a forged double coupler (a sleeve on this tube, a jaw for the crossing one, the T-bolt's nut)
    var dir = new V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    [a, b].forEach(function (e, ei) {
      var c = [e[0] - mid[0], e[1] - mid[1], e[2] - mid[2]], s = ei ? -1 : 1, c0 = [c[0] + dir.x * s * 0.02, c[1] + dir.y * s * 0.02, c[2] + dir.z * s * 0.02];
      mesh(g, barGeo([c0[0] - dir.x * 0.05, c0[1] - dir.y * 0.05, c0[2] - dir.z * 0.05], [c0[0] + dir.x * 0.05, c0[1] + dir.y * 0.05, c0[2] + dir.z * 0.05], 0.034, 8), 'steelDark');
      mesh(g, rbox(0.07, 0.07, 0.05, 0.01, 1), 'steelDark', c[0], c[1], c[2], 0, Math.atan2(dir.x, dir.z), 0);
      mesh(g, cyl(0.014, 0.014, 0.03, 6), 'galv', c[0] + 0.03, c[1] + 0.03, c[2], 0, 0, Math.PI / 2);
    });
    if (o.base) {
      mesh(g, rbox(0.15, 0.008, 0.15, 0.002, 1), 'steelDark', a[0] - mid[0], 0.004 - mid[1], a[2] - mid[2]); mesh(g, rbox(0.22, 0.038, 0.6, 0.004, 1), 'woodWorn', a[0] - mid[0], 0.019 - mid[1], a[2] - mid[2]);
      mesh(g, cyl(0.017, 0.017, 0.14, 8), 'galv', a[0] - mid[0], 0.1 - mid[1], a[2] - mid[2]); mesh(g, rbox(0.11, 0.02, 0.025, 0.004, 1), 'steelDark', a[0] - mid[0], 0.13 - mid[1], a[2] - mid[2], 0, 0.6, 0);   // the screw jack and its wing nut
      decal(g, 0.07, 0.13, function (x, w, h) { x.fillStyle = '#2f9e4a'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; fitText(x, 'SCAFFTAG', w / 2, h * 0.14, w * 0.9, h * 0.1, FONT_BOLD); fitText(x, 'SAFE', w / 2, h * 0.42, w * 0.9, h * 0.24, FONT_BOLD); fitText(x, 'INSP. 12/18', w / 2, h * 0.72, w * 0.9, h * 0.09, FONT_NARROW); x.fillStyle = '#111'; x.beginPath(); x.arc(w / 2, h * 0.92, w * 0.08, 0, 7); x.fill(); wear(x, w, h, 0.8); },
        a[0] - mid[0], 1.45 - mid[1], a[2] - mid[2] + 0.03, 0, 0, rr(-0.15, 0.15), { opaque: true, res: 500 });
      mesh(g, cyl(0.026, 0.026, 0.09, 8, true), 'cautionTape', a[0] - mid[0], 0.3 - mid[1], a[2] - mid[2]);        // a band of hazard tape at shin height
      blob(g, 0.4, 0.7, a[0] - mid[0], -mid[1], a[2] - mid[2], 0, 0.6);
    }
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
    var pileX = -11.05 - s.len / 2 - (i % 2) * 0.4, pileY = 0.03 + Math.floor(i / 2) * 0.05, pileZ = -7.59 - (i % 3) * 0.12;      // the pile: against the upstage wall of the stage-right wing (world z 13.3), past the boards' end
    var pc = api.pieces[s.id];
    // the tube is built along its own axis, so keys turn the whole piece: first unclamp in place (hold), then lay it level
    // and carry it, then set it on the pile pointing along x
    pc.group.userData.axis = [ang, yaw];
    track(s.id, [
      K(0, s.mid, [0, 0, 0]),
      K(t0, s.mid, [0, 0, 0]),
      K(t0 + 6, [s.mid[0], Math.max(1.2, Math.min(s.mid[1], 1.6)), s.mid[2]], horiz ? [0, 0, 0] : rotToFlat(s)),
      K(t0 + 15, [s.mid[0], 1.3, -7.29], flatAlongX(s)),
      K(t0 + 45, [pileX, 1.3, -7.29], flatAlongX(s)),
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
    // the base's frame: a channel rim, swivel castors on outriggers with brake pedals, the power pack's fins and its lead
    [-1, 1].forEach(function (s) { mesh(g, rbox(1.64, 0.05, 0.06, 0.008, 1), 'blackSteel', 0, 0.155, s * 0.72); mesh(g, rbox(0.06, 0.05, 1.5, 0.008, 1), 'blackSteel', s * 0.82, 0.155, 0); });
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) {
      var cx = c[0] * 0.9, cz = c[1] * 0.78;
      mesh(g, rbox(0.16, 0.025, 0.16, 0.004, 1), 'blackSteel', cx, 0.135, cz); mesh(g, rbox(0.012, 0.07, 0.07, 0, 0), 'steelDark', cx - 0.03, 0.09, cz); mesh(g, rbox(0.012, 0.07, 0.07, 0, 0), 'steelDark', cx + 0.03, 0.09, cz);
      mesh(g, cyl(0.055, 0.055, 0.045, 14), 'rubberBlack', cx, 0.055, cz, 0, 0, Math.PI / 2); mesh(g, cyl(0.02, 0.02, 0.07, 8), 'chrome', cx, 0.055, cz, 0, 0, Math.PI / 2);
      mesh(g, rbox(0.05, 0.012, 0.07, 0, 0), 'paintRed', cx + c[0] * 0.07, 0.12, cz);                                   // the brake
    });
    for (var fn = 0; fn < 6; fn++) mesh(g, rbox(0.006, 0.16, 0.28, 0, 0), 'blackSteel', 0.33 + fn * 0.05, 0.29, 0.4);
    mesh(g, tube([[0.7, 0.3, 0.4], [0.95, 0.2, 0.6], [1.05, 0.02, 0.9], [1.3, 0.012, 1.6]], 0.012, 6, 12), 'cable');
    [[0, 0.09, 0.704, 0], [0, 0.09, -0.704, Math.PI], [0.804, 0.09, 0, Math.PI / 2], [-0.804, 0.09, 0, -Math.PI / 2]].forEach(function (q, j) {
      decal(g, j < 2 ? 1.5 : 1.3, 0.14, function (x, w, h) { x.fillStyle = '#e2b21c'; x.fillRect(0, 0, w, h); x.fillStyle = '#111'; for (var i = -2; i < w / h * 2 + 2; i++) { x.beginPath(); x.moveTo(i * h, h); x.lineTo(i * h + h * 0.5, h); x.lineTo(i * h + h, 0); x.lineTo(i * h + h * 0.5, 0); x.fill(); } wear(x, w, h, 1.3); }, q[0], q[1], q[2], 0, q[3], 0, { opaque: true, res: 110 });
    });
    decal(g, 0.22, 0.11, words('⚠ PINCH POINT\nKEEP HANDS CLEAR', '#111', '#f2c81c', FONT_BOLD, {}), 0.5, 0.31, 0.552, 0, 0, 0, { opaque: true, res: 300 });
    blob(g, 2.6, 2.2, 0, 0, 0, 0, 0.7);
    // the scissors: two pairs of arms either side, three stages, recomputed for the top's height.  Each arm is a channel
    // with pivot bosses at its ends and its middle; cross shafts tie the two sides at every joint; a ram lifts the first stage
    var ARM = 1.6;
    var armGeo = cached('scissorArm', function () {
      var parts = [rbox(0.05, 0.09, ARM - 0.06, 0.01, 1).clone()];
      [-ARM / 2 + 0.03, 0, ARM / 2 - 0.03].forEach(function (z) { var b = new THREE.CylinderGeometry(0.045, 0.045, 0.07, 12).toNonIndexed(); b.rotateZ(Math.PI / 2); b.translate(0, 0, z); parts.push(b); });
      var lip = rbox(0.012, 0.11, ARM - 0.2, 0, 0).clone().toNonIndexed(); lip.translate(0.025, 0, 0); parts.push(lip);
      return mergeGeos(parts);
    });
    var arms = [], armIM = new THREE.InstancedMesh(armGeo, mat('paintYellow'), 12), armD = new THREE.Object3D();
    armIM.userData.live = true; armIM.castShadow = SHADOWS; g.add(armIM);
    for (var st = 0; st < 3; st++) for (var side = -1; side <= 1; side += 2) for (var k = 0; k < 2; k++) arms.push({ g: armD, st: st, side: side, k: k, i: arms.length });
    var shaftIM = new THREE.InstancedMesh(cyl(0.022, 0.022, 1.62, 8), mat('steelDark'), 8); shaftIM.userData.live = true; g.add(shaftIM);
    var pin = mesh(g, cyl(0.045, 0.045, 1, 12), 'paintRed', 0, 0, 0); pin.userData.live = true;                 // the ram's barrel
    var rod = mesh(g, cyl(0.022, 0.022, 1, 10), 'chrome', 0, 0, 0); rod.userData.live = true;                    // and its rod
    // the skirt: box-pleated black velour on the three show sides, clipped to the deck's rim (one live group, scaled to reach the floor)
    var skirt = grp(topG, 'skirt'); skirt.userData.live = true;
    function pleated(w) { return cached('pleat' + w, function () { var p = new THREE.PlaneGeometry(w, 1, Math.round(w / 0.05), 1), Pp = p.attributes.position; for (var i = 0; i < Pp.count; i++) { var ph = (Pp.getX(i) / 0.1) % 1; Pp.setZ(i, (Math.abs(Math.sin(Pp.getX(i) * Math.PI / 0.1)) * 0.018)); } p.computeVertexNormals(); return metreUV(p); }); }
    mesh(skirt, pleated(2.62), 'velourBlack', 0, 0, 1.12).castShadow = false;
    mesh(skirt, pleated(2.24), 'velourBlack', 1.322, 0, 0, 0, Math.PI / 2, 0).castShadow = false;
    mesh(skirt, pleated(2.24), 'velourBlack', -1.322, 0, 0, 0, -Math.PI / 2, 0).castShadow = false;
    for (var cl = 0; cl < 8; cl++) mesh(topG, rbox(0.03, 0.045, 0.02, 0, 0), 'steelDark', -1.17 + cl * 0.334, -0.06, 1.13);
    [-1, 1].forEach(function (s) { for (var cl2 = 0; cl2 < 7; cl2++) mesh(topG, rbox(0.02, 0.045, 0.03, 0, 0), 'steelDark', s * 1.332, -0.06, -0.98 + cl2 * 0.327); });
    // LED nosing along its three show edges (Act Two): a strip of light that makes its height read from the back of the house
    var edgeMat = keep(new THREE.MeshBasicMaterial({ color: 0x4fd8ff, toneMapped: false }));
    [[0, 1.112, 2.6, 0], [-1.302, 0, 2.2, 1], [1.302, 0, 2.2, 1]].forEach(function (q) { var st = mesh(topG, rbox(q[3] ? 0.012 : q[2], 0.03, q[3] ? q[2] : 0.012, 0, 0), edgeMat, q[0], -0.03, q[1]); st.userData.lamp = true; st.castShadow = false; });
    var edgeLamp = lamp(phys + '-edge', topG, { mesh: topG.children[topG.children.length - 1], kind: 'led', color: 0x4fd8ff, level: 0 });
    edgeLamp.mesh.material = edgeMat; atT(function (T) { edgeLamp.set(null, smooth((T - mm('12:30')) / 20)); });
    function setTop(h) {
      h = Math.max(0.35, h); topG.position.y = h;
      var span = Math.max(0.12, h - 0.2 - 0.2), stageH = span / 3, ang = Math.asin(Math.min(0.999, stageH / ARM)), foot = ARM * Math.cos(ang);
      arms.forEach(function (a) {
        armD.position.set(a.side * (0.69 + a.k * 0.075), 0.2 + stageH * (a.st + 0.5), 0); armD.rotation.set(a.k ? ang : -ang, 0, 0); armD.scale.set(1, 1, 1); armD.updateMatrix(); armIM.setMatrixAt(a.i, armD.matrix);
      });
      armIM.instanceMatrix.needsUpdate = true; armIM.computeBoundingSphere();
      for (var l = 0, si = 0; l < 4; l++) for (var e = -1; e <= 1; e += 2) { armD.position.set(0, 0.2 + stageH * l, e * (foot / 2 - 0.03)); armD.rotation.set(0, 0, Math.PI / 2); armD.scale.set(1, 1, 1); armD.updateMatrix(); shaftIM.setMatrixAt(si++, armD.matrix); }
      shaftIM.instanceMatrix.needsUpdate = true; shaftIM.computeBoundingSphere();
      var rA = [0, 0.26, -foot / 2 + 0.12], rB = [0, 0.2 + stageH, foot / 2 - 0.03], rM = [lerp(rA[0], rB[0], 0.58), lerp(rA[1], rB[1], 0.58), lerp(rA[2], rB[2], 0.58)];
      chainBetween(pin, rA, rM); chainBetween(rod, [lerp(rA[0], rB[0], 0.5), lerp(rA[1], rB[1], 0.5), lerp(rA[2], rB[2], 0.5)], rB);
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
        fn: function (T, p, s) { p.skirtU = smooth((T - mm('10:00')) / 12); var top = s.top; if (api.state === 'intermission' && p.top0 !== null && p.top0 !== undefined) top = lerp(p.top0, s.top, smooth(T / 20)); if (!p.override) setTop(top); else setTop(p.top); } });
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
  var GRILLE = std('grilleFace', { color: 0xffffff, roughness: 0.95, normalMap: setMaps('weave').normalMap, normalScale: new THREE.Vector2(1.4, 1.4), roughnessMap: setMaps('weave').roughnessMap, map: proc('grilleFace', [256, 232], function (c, W, H) {   // (the look of the set, 2026-12-20: the weave of real grille cloth catches the light)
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
      // the back's own life: a screwed panel (some cabs re-skinned in black), the jacks, a speaker lead up to the head
      if (AMP_N % 3 === 1 || (AMP_N + k) % 5 === 0) mesh(g, rbox(0.82, 0.74, 0.006, 0.002, 1), 'paintBlack', 0, y - 1.1, -0.306);
      [[-0.4, 0.36], [0, 0.36], [0.4, 0.36], [-0.4, -0.36], [0, -0.36], [0.4, -0.36], [-0.4, 0], [0.4, 0]].forEach(function (sc) { mesh(g, cyl(0.008, 0.008, 0.006, 4), 'chrome', sc[0], y - 1.1 + sc[1], -0.31, Math.PI / 2); });
      [0.27, 0.33].forEach(function (jx) { mesh(g, cyl(0.011, 0.011, 0.012, 8), 'black', jx, y - 1.1 - 0.3, -0.318, Math.PI / 2); });
      mesh(g, tube([[0.27, y - 1.1 - 0.3, -0.33], [0.29, y - 1.1 - 0.42, -0.38], [0.36, y - 1.1 + 0.2, -0.36 - k * 0.03], [0.36, 0.95, -0.3]], 0.006, 5, 14), 'cable');
      if ((AMP_N + k) % 3 === 0) decal(g, 0.12, 0.12, STICKERS[(AMP_N * 2 + k) % STICKERS.length], -0.05 + k * 0.1, y - 1.1 + 0.05, -0.312, 0, Math.PI, rr(-0.3, 0.3), { res: 260 });
    });
    // the head's back: open, its valves glowing behind a guard, the mains lead and a strip of console tape
    mesh(g, rbox(0.86, 0.2, 0.01, 0.003, 1), 'steelDark', 0, 0.95, -0.27);
    for (var tv = 0; tv < 7; tv++) { var big = tv < 4; mesh(g, cyl(big ? 0.016 : 0.01, big ? 0.016 : 0.01, big ? 0.09 : 0.05, 8), basic('ampJewel', { color: 0xff2a10, toneMapped: false }), -0.3 + tv * 0.09, 0.95, -0.25 - (big ? 0.045 : 0.025), Math.PI / 2); }
    for (var gb2 = 0; gb2 < 5; gb2++) mesh(g, rbox(0.84, 0.006, 0.006, 0, 0), 'blackSteel', 0, 0.87 + gb2 * 0.04, -0.33);
    mesh(g, tube([[0.4, 0.92, -0.3], [0.45, 0.6, -0.36], [0.5, -0.4, -0.36], [0.55, -1.1, -0.5], [0.9, -1.12, -0.9]], 0.007, 5, 16), 'cable');
    decal(g, 0.3, 0.05, function (x, w, h) { x.fillStyle = '#f2f1ea'; x.fillRect(0, 0, w, h); x.fillStyle = '#222'; fitText(x, pick(['LEAD L', 'LEAD R', 'SPARE', 'RHYTHM', 'BASS?', 'DO NOT USE']), w / 2, h / 2, w * 0.9, h * 0.8, '"Segoe Print", "Comic Sans MS", cursive', 'bold'); }, 0, 1.06, -0.278, 0, Math.PI, rr(-0.04, 0.04), { res: 400 });
    AMP_N++;
    // the head
    mesh(g, rbox(0.98, 0.3, 0.45, 0.025, 2), 'tolex', 0, 0.95, -0.05);
    mesh(g, rbox(0.9, 0.11, 0.01, 0.003, 1), 'brass', 0, 0.92, 0.176);
    for (var i = 0; i < 8; i++) mesh(g, cyl(0.018, 0.018, 0.025, 6), 'paintBlack', -0.35 + i * 0.09, 0.92, 0.19, Math.PI / 2);
    // (the look of the set, 2026-12-20: "amps with glowing valves") a vent across the head's face over its panel: the power valves'
    // glow through the slats, the glass and the hot orange filament inside each (emissive: the stage's dimming does not touch it)
    mesh(g, rbox(0.84, 0.05, 0.006, 0, 0), 'black', 0, 1.03, 0.177);
    for (var vv = 0; vv < 4; vv++) mesh(g, cyl(0.011, 0.011, 0.042, 6, true), std('valveGlow', { color: 0x1a0a04, roughness: 0.1, emissive: 0xff7a26, emissiveIntensity: 2.2 }), -0.15 + vv * 0.1, 1.03, 0.18);
    for (var sl = 0; sl < 11; sl++) mesh(g, rbox(0.01, 0.052, 0.008, 0, 0), 'blackSteel', -0.4 + sl * 0.08, 1.03, 0.19);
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
    // (the look of the set, 2026-12-20) printed vinyl that moves: tied to its pipe along the top, its hem swinging, more while it is
    // flown (its own speed off the timeline: a pure function of the interval's seconds) and settling after; the ripples run on the
    // page's show clock (api.setShowTime)
    var BU = api.bannerCloth = clothU(0.5, 1.0); clothPatch(front, BU); clothPatch(back, BU); front.map.anisotropy = 8;
    var btr = null, bsp = function (T) { var a = sample(btr, T - 0.5).p, b = sample(btr, T + 0.5).p; return Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); };
    atT(function (T) { btr = btr || api.pieces.banner.track; if (!btr) return; var s = Math.max(bsp(T), 0.6 * bsp(T - 2), 0.35 * bsp(T - 4), 0.18 * bsp(T - 6)); BU.uCsway.value = 0.15 + Math.min(1.6, s * 1.4); BU.uCmove.value = Math.min(1, s * 0.6); });
    mesh(g, geo, front, 0, 0, 0).userData.live = true; mesh(g, geo, back, 0, 0, 0).userData.live = true;   // (live: never merged out of its own frame, where the cloth's numbers are)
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
    // the wall's paperwork: the fire exit plan in its frame, a no-smoking disc, the heat notice, the day's call sheet taped up
    mesh(g, rbox(0.46, 0.36, 0.02, 0.005, 1), 'blackSteel', -2.0, 2.6, 0.16);
    decal(g, 0.42, 0.32, function (x, w, h) { x.fillStyle = '#f7f7f2'; x.fillRect(0, 0, w, h); x.fillStyle = '#2f9e4a'; x.fillRect(0, 0, w, h * 0.16); x.fillStyle = '#fff'; fitText(x, 'FIRE EXIT PLAN · YOU ARE HERE', w / 2, h * 0.08, w * 0.9, h * 0.11, FONT_BOLD);
      x.strokeStyle = '#333'; x.lineWidth = 2; x.strokeRect(w * 0.08, h * 0.24, w * 0.84, h * 0.66); x.strokeRect(w * 0.3, h * 0.4, w * 0.4, h * 0.3); x.fillStyle = '#c22a22'; x.beginPath(); x.arc(w * 0.22, h * 0.78, 4, 0, 7); x.fill();
      x.strokeStyle = '#2f9e4a'; x.lineWidth = 3; x.beginPath(); x.moveTo(w * 0.22, h * 0.78); x.lineTo(w * 0.12, h * 0.6); x.lineTo(w * 0.12, h * 0.3); x.stroke(); }, -2.0, 2.6, 0.172, 0, 0, 0, { opaque: true, res: 400 });
    decal(g, 0.3, 0.3, function (x, w, h) { x.fillStyle = '#fff'; x.beginPath(); x.arc(w / 2, h / 2, w / 2 - 1, 0, 7); x.fill(); x.strokeStyle = '#c22a22'; x.lineWidth = w * 0.1; x.beginPath(); x.arc(w / 2, h / 2, w * 0.4, 0, 7); x.stroke(); x.fillStyle = '#222'; x.fillRect(w * 0.22, h * 0.46, w * 0.5, h * 0.08); x.fillStyle = '#c98a4a'; x.fillRect(w * 0.66, h * 0.46, w * 0.08, h * 0.08); x.beginPath(); x.moveTo(w * 0.22, h * 0.22); x.lineTo(w * 0.78, h * 0.78); x.stroke(); }, 2.05, 2.75, 0.157, 0, 0, 0, { res: 400 });
    decal(g, 0.7, 0.12, words('KEEP THIS DOOR SHUT · HEAT COSTS MONEY', '#111', '#f2c81c', FONT_BOLD, {}), 0.85, 3.47, 0.157, 0, 0, 0, { opaque: true, res: 300 });
    decal(g, 0.21, 0.3, function (x, w, h) { x.fillStyle = '#fbfbf6'; x.fillRect(0, 0, w, h); x.fillStyle = '#111'; x.font = 'bold ' + Math.round(h * 0.07) + 'px ' + FONT_NARROW; ['CALL SHEET · DAY 47', 'LOAD-IN 0800 (DOCK)', 'TRUCKS 6 + 31 ONLY', 'PLOW DUE 2300', 'SALT THE RAMP!!', 'LOCK UP: LARS'].forEach(function (l, j) { x.fillText(l, w * 0.06, h * (0.12 + j * 0.14)); }); x.fillStyle = 'rgba(20,20,22,0.9)'; x.fillRect(w * 0.3, 0, w * 0.4, h * 0.05); wear(x, w, h, 0.8); }, -1.55, 1.25, 0.157, 0, 0, 0.05, { opaque: true, res: 500 });
    // ---- the pass door: a hinged steel personnel door in a 1.15 m bay of wall beyond the downstage pier (local x -2.45 ..
    //      -3.6), 0.9 m clear, opening into the wing (local -z).  api.setPassDoor(u): 0 shut .. 1 open (100 degrees).
    mesh(g, rbox(1.15, WH - 2.2, 0.3, 0.01, 1), 'block', -3.025, 2.2 + (WH - 2.2) / 2, 0);                    // the wall over it
    mesh(g, rbox(0.1, 2.2, 0.3, 0.01, 1), 'block', -3.55, 1.1, 0);                                             // its outer jamb's wall
    [-2.5, -3.47].forEach(function (jx) { mesh(g, rbox(0.06, 2.16, 0.32, 0.008, 1), 'steelDark', jx, 1.08, 0); });
    mesh(g, rbox(1.03, 0.07, 0.32, 0.008, 1), 'steelDark', -2.985, 2.16, 0);                                   // the head
    mesh(g, rbox(1.0, 0.012, 0.3, 0, 0), 'alu', -2.985, 0.006, 0);                                              // the threshold
    var pd = grp(g, 'pass door', -2.53, 0, 0.0); pd.userData.live = true;                                       // hinged at the pier's side
    mesh(pd, rbox(0.9, 2.08, 0.05, 0.008, 1), 'paintGrey', -0.455, 1.05, 0);
    mesh(pd, rbox(0.86, 0.25, 0.052, 0.004, 1), 'alu', -0.455, 0.14, 0);                                       // kick plate
    var win = mesh(pd, plane(0.2, 0.5), 'glass', -0.455, 1.55, 0.027); win.castShadow = false;
    mesh(pd, rbox(0.7, 0.04, 0.04, 0.01, 1), 'chrome', -0.47, 1.0, 0.06);                                      // the push bar, stage side
    [-0.15, -0.8].forEach(function (bx) { mesh(pd, rbox(0.04, 0.06, 0.05, 0.008, 1), 'blackSteel', bx, 1.0, 0.045); });
    mesh(pd, rbox(0.12, 0.03, 0.03, 0.008, 1), 'chrome', -0.82, 1.0, -0.04);                                   // the lever, wing side
    mesh(pd, rbox(0.3, 0.04, 0.05, 0.01, 1), 'blackSteel', -0.25, 2.0, -0.05);                                 // the closer
    for (var hg = 0; hg < 3; hg++) mesh(pd, cyl(0.012, 0.012, 0.1, 8), 'chrome', 0.0, 0.25 + hg * 0.8, 0.0);  // hinges
    decal(g, 0.4, 0.16, function (x, w, h) { x.fillStyle = '#1e8a3c'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; fitText(x, 'EXIT', w * 0.62, h / 2, w * 0.6, h * 0.7, FONT_BOLD); x.fillRect(w * 0.08, h * 0.2, w * 0.14, h * 0.6); }, -2.985, 2.42, 0.156, 0, 0, 0, { opaque: true, emissive: 0.6, res: 300 });
    pc.passDoor = pd;
    // the roll-up door: ribbed slats (the shutter set) behind the wall's face; rolls up into the wall above
    var door = grp(g, 'dock-door', 0, 0, -0.12); door.userData.live = true;
    var slats = new THREE.Group(); door.add(slats);
    for (var i = 0; i < 24; i++) mesh(slats, rbox(3.24, 0.14, 0.035, 0.012, 2), 'shutter', 0, 0.07 + i * 0.14, 0);
    mesh(slats, rbox(3.24, 0.06, 0.06, 0.02, 1), 'steelDark', 0, 0.03, 0.01); mesh(slats, rbox(0.25, 0.04, 0.06, 0.01, 1), 'chrome', 0, 0.45, 0.04);
    door.position.y = 0; bake(slats);                                                                   // 24 slats, one draw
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
  atT(function (T) { if (api.state === 'intermission' && DOCK.u0) setDock(DOCK.u0 * (1 - smooth(T / 25))); });   // shut before the wall flies (0:40)
  api.passDoor = 0;
  api.setPassDoor = function (u) { u = Math.max(0, Math.min(1, +u || 0)); api.passDoor = u; DOCK.pc.passDoor.rotation.y = -smooth(u) * 100 * DEG; return api; };   // the dock wall's hinged pass door: 0 shut .. 1 open into the wing
  api.setPlow = function (u) { DOCK.plow = u; var p = DOCK.pc.plow; p.position.x = 0.9 + (1 - u) * 4.5; p.visible = u > 0.02; };   // u 1 parked .. 0 driven away (slides out along the wall)

  // ---- THE WING STORE (2026-12-20, the owner: "nothing pops in or out"; the walk-around sees the wings): what is struck to
  //      stage left is not hidden when it gets there. It is parked, in a slot of its own, upstage of the wing's walkway (world
  //      x 65.6..67.4, z 9.5..13.5: clear of the stored wagons, the stair hole, the prop table and the fly rail), reached by the
  //      lane just offstage of the leg line (set x STORE_LANE), never through a stored piece. Carried things are set down there.
  var STORE_LANE = 8.3, STORE_SL = { 'road-case-1': [10.0, -4.2], 'road-case-2': [11.0, -4.2], 'road-case-3': [10.0, -5.0], 'road-case-4': [11.0, -5.0],
    'road-case-5': [10.0, -5.8], 'road-case-5b': [11.0, -5.8], 'a1-worklight': [10.0, -6.6], 'a1-hand-truck': [11.0, -6.7], 'carpet': [10.4, -7.45], 'a1-mat-2': [10.4, -7.85] };
  // the lane (set frame [x, z] points): offstage of the leg line but onstage of the parked wagons (their stores reach in to set
  // x 8.9 between z -1.4 and 5.1), up to the walkway, then a step out to pass the Zamboni's stage-left side (x 6.9..8.9, z -3.0
  // ..-6.6) at x 9.3, up beside the slots and in
  function laneTo(x, z, s) { return [[STORE_LANE, z], [STORE_LANE, -2.2], [9.3, -2.7], [9.3, s[1]], [s[0], s[1]]]; }
  // from [x, y, z, ry] at t0 → the keys to its slot by t0 + dur: across to the lane, up the lane, into the slot (each leg's time
  // by its length, a smooth start and stop at each corner: pushed, not slid), set down (y → y1) in the slot
  function storeKeys(id, from, t0, dur, ry1, y1) {
    var s = STORE_SL[id], pts = [[from[0], from[2]]].concat(laneTo(from[0], from[2], s)), L = [0], i;
    for (i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.max(0.6, Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])));
    var set = 3, travel = dur - set, keys = [], ry = from[3] || 0;
    for (i = 1; i < pts.length; i++) keys.push([t0 + travel * L[i] / L[L.length - 1], pts[i][0], from[1], pts[i][1], 0, i >= 2 ? ry1 : ry, 0]);
    keys.push([t0 + dur, s[0], y1 === undefined ? 0 : y1, s[1], 0, ry1, 0]);
    return keys;
  }
  // carried down a wing's stair to the basement (sx: the stair's x, set frame: 14.6 stage left, -14.6 stage right; its top at
  // set z 0.46, falling 0.69 m a metre upstage): to its head, onto the flight, down until it is a metre and a half under the deck
  // (out of sight from anywhere on the stage) — only then is it hidden. → { keys, gone (s) }
  function downStair(sx, from, t0, dur) {
    var y = from[1], a = [sx, 1.11], d1 = Math.max(1, Math.hypot(a[0] - from[0], a[1] - from[2])), tA = t0 + (dur - 6) * 0.9 * d1 / (d1 + 0.65);
    var keys = [[tA, a[0], y, a[1], 0, 180, 0], [t0 + dur - 6, sx, y, 0.46, 0, 180, 0], [t0 + dur, sx, y - 2.2, 0.46 - 3.2, 0, 180, 0]];
    return { keys: keys, gone: t0 + dur + 0.01 };
  }
  // ---- the cases, cables, coils, carpet on the ice
  function struckToWing(id, p, t0, dur, wing, who, how, o) {
    o = o || {};
    if (STORE_SL[id]) {                                                         // parked in the wing store, never hidden
      var sk = [[0, p[0], p[1], p[2], 0, p[3] || 0, 0], [t0, p[0], p[1], p[2], 0, p[3] || 0, 0]].concat(storeKeys(id, [p[0], p[1], p[2], p[3] || 0], t0, dur, 90, p[1]));
      return track(id, sk, { who: who, how: how + ', parked upstage in the wing' });
    }
    var w = wing || WING_SL, mid = [p[0], p[1], o.laneZ !== undefined ? o.laneZ : p[2]];
    var keys = [[0, p[0], p[1], p[2], 0, p[3] || 0, 0], [t0, p[0], p[1], p[2], 0, p[3] || 0, 0]];
    if (o.laneZ !== undefined) keys.push([t0 + dur * 0.3, p[0], p[1], o.laneZ, 0, p[3] || 0, 0]);
    keys.push([t0 + dur, w[0], o.endY !== undefined ? o.endY : p[1], w[1], 0, o.endRy !== undefined ? o.endRy : (p[3] || 0), 0]);
    return track(id, keys, { who: who, how: how, show: [0, t0 + dur + 0.01] });
  }
  var CASES1 = [['road-case-1', 1.5, 2.2, 0], ['road-case-2', 5.2, -0.3, 10], ['road-case-3', -4.0, -0.6, -8], ['road-case-4', -1.6, -1.4, 4], ['road-case-5', 9.0, 5.05, 0]];   // (road-case-5 moved into the stage-left wing's downstage corner, 2026-12-20: off the stage stair's landing)
  CASES1.forEach(function (c, i) {
    var pc = piece(c[0], P(c[1], 0, c[2], 0, c[3], 0), null);
    roadCase(pc.group, 0.9, 0.64, 0.6, { truck: 31 - i, side: pick(['FRAGILE', 'THIS WAY UP', 'SPARE CABLE']), label: pick(['LX', 'SND', 'BACKLINE']) });
    struckToWing(c[0], [c[1], 0, c[2], c[3]], mm('1:00') + i * 30, 40, [11.6 + (i % 2) * 1.0, 3.8 - Math.floor(i / 2) * 0.0 + (i > 2 ? -1.0 : 0)], ['deck-3', 'deck-4', 'asm-sl'], 'rolled on its casters into the stage-left wing', { laneZ: c[2] > 4 ? undefined : c[2] });
  });
  (function () {
    var pc = piece('road-case-5b', P(9.0, 0.75, 5.05), null);
    roadCase(pc.group, 0.9, 0.64, 0.6, { casters: false, stencil: 'WINTER THUNDER TOUR\nTRUCK 6 · WIGS', label: 'WARDROBE', tape: '#e070c0', shadow: false });
    // lifted down off road-case-5, then it rides on its own dolly to the wing
    track('road-case-5b', [[0, 9.0, 0.75, 5.05], [mm('0:50'), 9.0, 0.75, 5.05], [mm('1:00'), 9.0, 0.0, 4.1]].concat(storeKeys('road-case-5b', [9.0, 0, 4.1, 0], mm('1:00'), 40, 90, 0)), { who: ['deck-3', 'deck-4'], how: 'lifted down by two, rolled up the lane and parked upstage in the stage-left wing' });
  })();
  (function () {                                                               // road-case-6: on from the wing, under the truss's end
    var pc = piece('road-case-6', null, P(-6.3, 0, 1.25, 0, -28, 0));
    roadCase(pc.group, 0.9, 0.64, 0.6, { truck: 6, side: 'LX SPARES', label: 'LX', tape: '#c8201e' });
    // the crushed case riding on it (it took the truss's end in the fall, and is what the truss is propped on)
    (function (g) { var cc = roadCase(g, 0.62, 0.3, 0.46, { casters: false, stencil: 'LX · DIMMERS\n(WAS)', label: 'LX', tape: '#c8201e', shadow: false });
      cc.position.set(0.05, 0.75, 0.02); cc.rotation.set(0.05, 0.3, -0.06); cc.scale.set(1.04, 0.86, 1.06);
      mesh(g, rbox(0.6, 0.03, 0.44, 0.01, 1), 'caseABS', 0.08, 1.07, 0.0, 0.12, 0.3, 0.1);                       // its lid, sprung and bent
      mesh(g, barGeo([-0.25, 1.0, 0.22], [0.12, 1.06, 0.3], 0.012, 5), 'alu'); mesh(g, barGeo([0.3, 0.8, -0.2], [0.38, 1.03, -0.12], 0.012, 5), 'alu');   // its extrusions torn off
    })(api.pieces['road-case-6'].group);
    wRoute('road-case-6', mm('3:30'), [[94.6, 1.4], [93.6, 1.9], [89.0, 1.9], [88.0, 2.9], [84.6, 3.75, 0, -28, 16], [82.98, 4.29]], { speed: 0.7, ry: -28, who: ['deck-3', 'asm-sl'], how: 'rolled from its store beyond the stage-right stair hole, held beside the truss while the crew lift its end, then pushed in under it' });
    atT(function (T) { if (TRUSS.fall >= 1) { TRUSS.prop = smooth((T - mm('3:56')) / 14); trussPose(TRUSS.trim, 1); } });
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
    // a multicore snake in from the dock, its stage box, a coil of orange extension, sandbags and a dropped roll of gaffer
    floorCable(g, [[-7.8, 0.3], [-6.4, 0.0], [-4.6, -0.3], [-3.0, -0.9], [-1.0, -1.2]], 0.012, 0.024, { tapeEvery: 1.1 });
    mesh(g, rbox(0.42, 0.2, 0.3, 0.02, 1), 'caseABS', -0.75, 0.1, -1.25, 0, 0.3, 0); for (var sb2 = 0; sb2 < 8; sb2++) mesh(g, cyl(0.012, 0.012, 0.01, 8), 'chrome', -0.88 + (sb2 % 4) * 0.08, 0.1 + Math.floor(sb2 / 4) * 0.06, -1.1, Math.PI / 2, 0.3, 0);
    coil(g, -1.9, 0.012, 2.9, 0.26, 0.009, { turns: 5, mat: 'paintOrange' });
    [[-6.0, 2.05, 0.4], [3.6, 2.6, -0.2], [-2.1, -1.35, 1.1]].forEach(function (b) { mesh(g, rbox(0.42, 0.1, 0.22, 0.05, 2), 'carpetBlack', b[0], 0.06, b[1], 0, b[2], 0); });
    mesh(g, torus(0.045, 0.022, 6, 14), 'tapeBlack', 1.4, 0.022, 0.9, Math.PI / 2); mesh(g, torus(0.045, 0.022, 6, 14), 'paintWhite', -4.4, 0.022, 2.7, Math.PI / 2);
    // the strike: pulled and coiled to the stage-left wing (the bundle slides off as they are pulled)
    // (2026-12-20, the owner: nothing pops; the whole bundle slid 16 m through the set and vanished in the wing.) Now the props
    // crew work across the stage from stage right to stage left (0:30..1:40): as they reach a thing it goes — a run of cable or
    // a coil is pulled in from its far end (shorter each moment, its draw range), a strip of tape peeled up, and the solid
    // things (the ramp, the stage box, the sandbags, the gaffer rolls) carried at hand height up the wing's lane to a pile in
    // the stage-left store. A pure function of T; the group itself never moves.
    var kids = [], PILE = [11.3, -7.35];
    g.children.slice().forEach(function (m, i) {
      if (!m.isMesh && !m.isGroup) return;
      m.userData.live = m.userData.freeze = true;                                                // (not baked into one: each goes its own way; an act's look still merges them)
      m.updateMatrix(); var bb = new THREE.Box3();                                              // (in the group's own frame: the set's)
      if (m.isMesh) { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); bb.copy(m.geometry.boundingBox).applyMatrix4(m.matrix); } else bb.setFromCenterAndSize(m.position, new V3(0.3, 0.1, 0.3));
      var c = bb.getCenter(new V3()), sz = bb.getSize(new V3()), tube_ = m.isMesh && m.geometry && m.geometry.type === 'TubeGeometry';
      var tk = mm('0:30') + 70 * Math.max(0, Math.min(1, (c.x + 9.8) / 20));                   // when the sweep reaches it
      var k = { m: m, tk: tk, kind: tube_ ? 'pull' : sz.y < 0.012 ? 'peel' : 'carry', p0: m.position.clone(), s0: m.scale.clone(), n: tube_ && m.geometry.index ? m.geometry.index.count : 0, c: c };
      if (k.kind === 'carry') { var j = kids.filter(function (q) { return q.kind === 'carry'; }).length; k.to = [PILE[0] + (j % 3 - 1) * 0.28, 0.0 + Math.floor(j / 3) * 0.12, PILE[1] + (j % 2) * 0.2]; }
      kids.push(k);
    });
    function cablesAt(T) {
      kids.forEach(function (k) {
        var m = k.m;
        if (k.kind === 'pull') { var u = smooth((T - k.tk) / 12); m.geometry.setDrawRange(0, u >= 1 ? 0 : Math.max(0, Math.round(k.n * (1 - u) / 3) * 3)); m.visible = u < 1; return; }
        if (k.kind === 'peel') { var v = smooth((T - k.tk) / 2); m.scale.set(k.s0.x, k.s0.y, k.s0.z * Math.max(0.001, 1 - v)); m.visible = v < 1; return; }
        // carried: up to hand height, across to the lane, up it, into the pile (offsets from where it lay: the group stays at 0)
        var pts = [[k.c.x, 0, k.c.z], [k.c.x, 0.9, k.c.z]].concat(laneTo(k.c.x, k.c.z, k.to.length ? [k.to[0], k.to[2]] : PILE).map(function (q) { return [q[0], 0.9, q[1]]; }), [[k.to[0], k.to[1] + 0.06, k.to[2]]]), Ls = [0], ii;
        for (ii = 1; ii < pts.length; ii++) Ls.push(Ls[ii - 1] + Math.max(0.3, Math.hypot(pts[ii][0] - pts[ii - 1][0], pts[ii][1] - pts[ii - 1][1], pts[ii][2] - pts[ii - 1][2])));
        var dur = 4 + Ls[Ls.length - 1] / 0.9, at = Math.max(0, Math.min(1, (T - k.tk) / dur)) * Ls[Ls.length - 1], a = pts[0], b = pts[0], f = 0;
        for (ii = 1; ii < pts.length; ii++) if (at <= Ls[ii] + 1e-9) { a = pts[ii - 1]; b = pts[ii]; f = smooth((at - Ls[ii - 1]) / (Ls[ii] - Ls[ii - 1])); break; }
        if (at >= Ls[Ls.length - 1]) { a = b = pts[pts.length - 1]; f = 0; }
        m.position.set(k.p0.x + (a[0] + (b[0] - a[0]) * f) - k.c.x, k.p0.y + (a[1] + (b[1] - a[1]) * f), k.p0.z + (a[2] + (b[2] - a[2]) * f) - k.c.z);
      });
    }
    track('cables-a1', [[0, 0, 0, 0], [mm('0:30'), 0, 0, 0], [mm('3:00'), 0, 0, 0]], { who: ['props', 'props-2'], how: 'pulled up and coiled from stage right to stage left, the ramp, box and sandbags carried to a pile in the stage-left store', fn: function (T) { cablesAt(T); } });
    api.pieces['cables-a1'].cableKids = kids;
    // where the crew's hands are (the group never moves, so its position says nothing): the thing being carried, else the sweep
    api.movers[api.movers.length - 1].focus = function (T) {
      var cur = null; kids.forEach(function (k) { if (k.kind === 'carry' && T >= k.tk && T < k.tk + 25 && (!cur || k.tk > cur.tk)) cur = k; });
      if (cur) { var w = cur.m.position; return [w.x - cur.p0.x + cur.c.x, 0, w.z - cur.p0.z + cur.c.z]; }
      var u = Math.max(0, Math.min(1, (T - mm('0:30')) / 70)); return [-9.8 + 20 * u, 0, 1.2];
    };
  })();
  // Lars's little carpet: rolled up and carried off
  (function () {
    var pc = piece('carpet', P(0, 0, 2.3), null), g = pc.group;
    var flat = mesh(g, rbox(2.0, 0.018, 1.4, 0.006, 1), 'carpetRed', 0, 0.022, 0); flat.userData.live = flat.userData.freeze = true;
    var roll = mesh(g, cyl(0.07, 0.07, 1.4, 14), 'carpetRed', -1.0, 0.08, 0, Math.PI / 2, 0, 0); roll.userData.live = roll.userData.freeze = true;
    pc.fn = function (u) { var w = Math.max(0.02, 2.0 * (1 - u)); flat.scale.x = w / 2.0; flat.position.x = 1.0 - w / 2 - 1.0 + (2.0 - w); roll.position.x = -1.0 + 2.0 * u; roll.scale.set(0.6 + 1.4 * u, 1, 0.6 + 1.4 * u); flat.visible = u < 0.99; };
    pc.fn(0);
    track('carpet', [K(0, [0, 0, 2.3], [0, 0, 0], { u: 0 }), K(mm('0:30'), [0, 0, 2.3], [0, 0, 0], { u: 0 }), K(mm('0:55'), [0, 0, 2.3], [0, 0, 0], { u: 1 }),
      K(mm('1:00'), [0, 0.9, 2.3], [0, 0, 0], { u: 1 })].concat(storeKeys('carpet', [0, 0.9, 2.3, 0], mm('1:00'), 45, 0, 0).map(function (k) { return K(k[0], [k[1], k[2], k[3]], [0, k[5], 0], { u: 1 }); })),
      { who: ['props'], how: 'rolled up, carried into the stage-left wing on a shoulder and laid down in the store', fn: function (T, p, s) { p.fn(s.u); } });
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
    (function (cr) { mesh(cr, rbox(1.1, 0.46, 0.53, 0.01, 1), 'woodWorn', 0, 0.23, 0); [-0.45, 0, 0.45].forEach(function (bx) { mesh(cr, rbox(0.08, 0.48, 0.55, 0.005, 1), 'woodBrown', bx, 0.23, 0); }); decal(cr, 0.5, 0.18, words('MOOSE ELBOW\nARENA · FRAGILE', '#222', null, FONT_STENCIL, {}), 0.2, 0.25, 0.27, 0, 0, 0, { res: 300 }); blob(cr, 1.1, 0.55, 0, 0, 0, 0, 0.6);
      // the crew's coffee on it: an urn, a kettle and its lead, cups, sugar, a milk jug, a note
      mesh(cr, cyl(0.12, 0.13, 0.42, 16), 'chrome', -0.3, 0.67, -0.05); mesh(cr, cyl(0.06, 0.06, 0.04, 12), 'paintBlack', -0.3, 0.9, -0.05); mesh(cr, rbox(0.05, 0.03, 0.06, 0.008, 1), 'paintBlack', -0.3, 0.55, 0.09);
      mesh(cr, lathe('kettle', [[0, 0], [0.09, 0], [0.1, 0.06], [0.085, 0.17], [0.04, 0.2], [0, 0.2]], 14), 'paintWhite', 0.05, 0.46, 0.0); mesh(cr, torus(0.06, 0.012, 5, 10, Math.PI), 'paintBlack', 0.05, 0.62, 0.0); mesh(cr, cyl(0.012, 0.018, 0.1, 6), 'paintWhite', 0.14, 0.56, 0.0, 0, 0, -0.9);
      mesh(cr, tube([[0.0, 0.47, -0.1], [-0.1, 0.4, -0.27], [-0.2, 0.1, -0.3], [-0.4, 0.01, -0.5]], 0.005, 4, 10), 'cable');
      for (var cu = 0; cu < 3; cu++) mesh(cr, cyl(0.04, 0.032, 0.1 + cu * 0.04, 10), 'plasticWhite', 0.28 + cu * 0.09, 0.51 + cu * 0.02, 0.1 - cu * 0.03);
      mesh(cr, rbox(0.1, 0.12, 0.06, 0.008, 1), 'cardboard', 0.3, 0.52, -0.14); mesh(cr, cyl(0.04, 0.045, 0.13, 10), 'plasticWhite', 0.45, 0.525, -0.12);
      decal(cr, 0.2, 0.13, function (x, w, h) { x.fillStyle = '#fff59a'; x.fillRect(0, 0, w, h); x.fillStyle = '#222'; x.font = 'bold ' + Math.round(h * 0.18) + 'px "Segoe Print", "Comic Sans MS", cursive'; ['CREW COFFEE', 'NOT FOR THE BAND', '- MGMT'].forEach(function (l, j) { x.fillText(l, w * 0.06, h * (0.3 + j * 0.27)); }); }, -0.3, 0.72, 0.075, 0, 0, 0.06, { opaque: true, res: 500 });
    })(grp(cg, 'crate', -1.2, 0, 0.15, 0.1));
    track('a1-clutter', [[0, -6.6, 0, -6.6], [mm('1:20'), -6.6, 0, -6.6], [mm('2:20'), -15.6, 0, -6.9]], { who: ['props-2'], how: 'trucked into the stage-right wing' });
    var tc = piece('a1-tool-cart', P(5.6, 0, -5.8, 0, -20, 0), null);
    var tcg = grp(tc.group, 'stand-in');
    roadCase(tcg, 1.1, 0.75, 0.55, { stencil: 'TOOLS · RETURN THEM', casters: true, label: 'CARP', tape: '#2f9e4a' });
    track('a1-tool-cart', [[0, 5.6, 0, -5.8, 0, -20, 0], [mm('0:40'), 5.6, 0, -5.8, 0, -20, 0], [mm('1:30'), 5.0, 0, -2.0, 0, 0, 0], [mm('2:30'), 12.8, 0, -1.6, 0, 0, 0]], { who: ['carp'], how: 'rolled downstage round the Zamboni and into the stage-left wing' });
    var ht = piece('a1-hand-truck', P(-2.5, 0, 0.6, 0, 35, 0), null);
    (function (g) { [-0.2, 0.2].forEach(function (sx) { mesh(g, tube([[sx, 0.05, 0.05], [sx, 1.2, -0.05], [sx * 0.8, 1.35, -0.12]], 0.014, 6, 10), 'paintRed'); mesh(g, cyl(0.12, 0.12, 0.06, 14), 'rubberBlack', sx * 1.25, 0.12, -0.08, 0, 0, Math.PI / 2); });
      mesh(g, rbox(0.42, 0.012, 0.22, 0.003, 1), 'paintRed', 0, 0.02, 0.12); for (var r = 0; r < 4; r++) mesh(g, cyl(0.009, 0.009, 0.4, 6), 'paintRed', 0, 0.35 + r * 0.25, -0.01 + r * -0.02, 0, 0, Math.PI / 2); g.rotation.x = -0.08; })(grp(ht.group, 'hand truck'));
    blob(ht.group, 0.6, 0.6, 0, 0, 0, 0, 0.5);
    track('a1-hand-truck', [[0, -2.5, 0, 0.6, 0, 35, 0], [mm('1:00'), -2.5, 0, 0.6, 0, 35, 0]].concat(storeKeys('a1-hand-truck', [-2.5, 0, 0.6, 35], mm('1:00'), 50, 90, 0)), { who: ['deck-4'], how: 'wheeled off stage left and parked in the wing store' });
  })();
  // a work light on a stand by the scaffold (dims with the act; struck in the interval)
  (function () {
    var pc = piece('a1-worklight', P(5.6, 0, -1.2, 0, 200, 0), null);
    var e = workLight(pc.group, 'a1-worklight', 0, 0, 0, 0, 2.2, { level: 0.7, lightI: 120, tilt: -0.2, beamLen: 5 });
    track('a1-worklight', [[0, 5.6, 0, -1.2, 0, 200, 0], [mm('0:35'), 5.6, 0, -1.2, 0, 200, 0]].concat(storeKeys('a1-worklight', [5.6, 0, -1.2, 200], mm('0:35'), 50, 270, 0)), { who: ['lx-deck'], how: 'unplugged and walked into the stage-left wing, stood in the store' });
    atT(function (T) { e.set(null, T < mm('0:35') ? 0.7 : 0); });
  })();

  // ---- the stage manager's desk, down right off the leg line (both acts): desk, blue lamp, script, monitor, cue lights
  (function () {
    var pc = piece('sm-desk', P(-10.1, 0, 4.4, 0, 90, 0), P(-10.1, 0, 4.4, 0, 90, 0)), g = pc.group;      // (0.3 m downstage of where it was: clear of the dock's pass door)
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
    // ---- the corner's life: on the desk a coffee (lid and sleeve), a clipboard with the running order, a torch, a bottle of
    //      water, gaffer and a stopwatch; on the floor a mop bucket and its mop, a broom against the wall, the first-aid
    //      box and a tagged extinguisher on a stand, a tool bag, a bin; the call sheet taped to the desk's front
    mesh(g, cyl(0.04, 0.032, 0.12, 12), 'plasticWhite', 0.6, 0.84, 0.14); mesh(g, cyl(0.042, 0.042, 0.012, 12), 'paintBlack', 0.6, 0.905, 0.14); mesh(g, cyl(0.041, 0.037, 0.045, 12), 'cardboard', 0.6, 0.835, 0.14);
    mesh(g, cyl(0.04, 0.032, 0.12, 12), 'plasticWhite', -0.68, 0.84, -0.22, 0, 0, 0); mesh(g, cyl(0.041, 0.037, 0.045, 12), 'cardboard', -0.68, 0.835, -0.22);
    mesh(g, rbox(0.24, 0.008, 0.33, 0.004, 1), 'woodWorn', -0.48, 0.784, 0.2, 0, 0.25, 0); mesh(g, rbox(0.08, 0.02, 0.03, 0.006, 1), 'chrome', -0.51, 0.795, 0.06, 0, 0.25, 0);
    decal(g, 0.21, 0.28, function (x, w, h) { x.fillStyle = '#fbfbf6'; x.fillRect(0, 0, w, h); x.fillStyle = '#111'; x.font = 'bold ' + Math.round(h * 0.06) + 'px ' + FONT_NARROW; ['RUNNING ORDER · ACT 1', 'SC1 LOAD-IN ........ 7:32', 'SC2 THE DOCK ....... 7:41', 'SC3 LOCKER ROOM .... 7:50', 'SC4 TRUCK SIX ...... 8:02', 'SC9 TRUSS (!!!) ... 8:31', 'GO: LX 104 / SND 12', 'HOUSE OPEN 7:00'].forEach(function (l, j) { x.fillText(l, w * 0.05, h * (0.1 + j * 0.105)); }); x.strokeStyle = 'rgba(200,30,30,0.8)'; x.lineWidth = 1.5; x.beginPath(); x.ellipse(w * 0.5, h * 0.6, w * 0.45, h * 0.07, 0, 0, 7); x.stroke(); }, -0.48, 0.79, 0.2, -Math.PI / 2, 0, -0.25, { opaque: true, res: 600 });
    mesh(g, cyl(0.02, 0.02, 0.2, 10), 'paintBlack', 0.18, 0.8, 0.27, 0, 0.9, Math.PI / 2); mesh(g, cyl(0.026, 0.022, 0.04, 10), 'chrome', 0.1, 0.8, 0.33, 0, 0.9, Math.PI / 2);
    mesh(g, cyl(0.035, 0.035, 0.22, 10), 'glass', 0.66, 0.89, -0.22); mesh(g, cyl(0.018, 0.018, 0.025, 8), 'plasticBlue', 0.66, 1.01, -0.22);
    mesh(g, torus(0.04, 0.02, 6, 14), 'tapeBlack', -0.05, 0.8, -0.05, Math.PI / 2); mesh(g, cyl(0.03, 0.03, 0.015, 12), 'paintRed', 0.35, 0.788, 0.2);
    decal(g, 0.42, 0.3, function (x, w, h) { x.fillStyle = '#fbfbf6'; x.fillRect(0, 0, w, h); x.fillStyle = '#111'; x.font = 'bold ' + Math.round(h * 0.09) + 'px ' + FONT_BOLD; x.fillText('CALL SHEET · STOP 47', w * 0.05, h * 0.13); x.font = Math.round(h * 0.06) + 'px ' + FONT_NARROW; ['LOAD-IN 0800 · RIG 1000', 'SOUNDCHECK 1600 (SHORT)', 'DOORS 1900 · SHOW 1930', 'INTERVAL 15 MIN — CHANGEOVER!', 'CURFEW 2300 · ZAMBONI 2330', 'CATERING: BEV\'S (BAIT SIDE)'].forEach(function (l, j) { x.fillText(l, w * 0.05, h * (0.28 + j * 0.11)); }); x.fillStyle = 'rgba(20,20,22,0.85)'; x.fillRect(w * 0.4, 0, w * 0.2, h * 0.05); wear(x, w, h, 0.6); }, 0.1, 0.62, 0.352, 0, 0, rr(-0.04, 0.04), { opaque: true, res: 500 });
    var bk = grp(g, 'mop bucket', -0.95, 0, 0.45, 0.4);
    mesh(bk, lathe('bucket', [[0, 0], [0.17, 0], [0.19, 0.28], [0.205, 0.3], [0.19, 0.3]], 18), 'paintYellow', 0, 0.03, 0);
    [[-0.12, -0.12], [0.12, -0.12], [0.12, 0.12], [-0.12, 0.12]].forEach(function (c) { mesh(bk, cyl(0.022, 0.022, 0.025, 8), 'rubberBlack', c[0], 0.022, c[1], 0, 0, Math.PI / 2); });
    mesh(bk, rbox(0.16, 0.14, 0.14, 0.02, 1), 'steelDark', 0.13, 0.4, 0); mesh(bk, cyl(0.012, 0.012, 1.3, 6), 'woodWorn', -0.05, 0.75, -0.05, 0.12, 0, -0.1);
    mesh(bk, cyl(0.09, 0.05, 0.16, 10), 'plasticWhite', -0.02, 0.2, -0.02);
    var br = grp(g, 'broom', 0.95, 0, -0.42, 0);
    mesh(br, cyl(0.012, 0.012, 1.35, 6), 'woodWorn', 0, 0.72, 0.05, 0.08, 0, 0); mesh(br, rbox(0.34, 0.06, 0.05, 0.01, 1), 'paintRed', 0, 0.06, 0.0); mesh(br, rbox(0.33, 0.06, 0.04, 0.005, 1), 'rubberBlack', 0, 0.02, 0.0);
    var fa = grp(g, 'first aid', 0.6, 0, -0.55, -0.3);                      // (behind the desk: clear of the pass-door walk)
    mesh(fa, cyl(0.02, 0.02, 1.2, 6), 'steelDark', 0, 0.6, 0); mesh(fa, rbox(0.3, 0.02, 0.3, 0.004, 1), 'steelDark', 0, 0.01, 0);
    mesh(fa, rbox(0.32, 0.22, 0.1, 0.02, 2), 'plasticWhite', 0, 1.05, 0.06);
    decal(fa, 0.2, 0.15, function (x, w, h) { x.fillStyle = '#2f9e4a'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.fillRect(w * 0.42, h * 0.15, w * 0.16, h * 0.55); x.fillRect(w * 0.28, h * 0.34, w * 0.44, h * 0.17); fitText(x, 'FIRST AID', w / 2, h * 0.86, w * 0.85, h * 0.18, FONT_BOLD); }, 0, 1.06, 0.112, 0, 0, 0, { opaque: true, res: 400 });
    mesh(fa, lathe('ext', [[0, 0], [0.07, 0], [0.072, 0.02], [0.072, 0.36], [0.06, 0.41], [0.03, 0.43], [0.02, 0.47], [0, 0.47]], 10), 'paintRed', 0, 0.3, 0.09);
    mesh(fa, rbox(0.12, 0.03, 0.06, 0.008, 1), 'blackSteel', 0, 0.78, 0.09); mesh(fa, tube([[0.03, 0.75, 0.09], [0.08, 0.6, 0.15], [0.07, 0.4, 0.17]], 0.008, 5, 8), 'cable');
    decal(fa, 0.06, 0.09, function (x, w, h) { x.fillStyle = '#f2c81c'; x.fillRect(0, 0, w, h); x.fillStyle = '#111'; fitText(x, 'INSPECTED', w / 2, h * 0.2, w * 0.9, h * 0.15, FONT_BOLD); fitText(x, 'NOV', w / 2, h * 0.55, w * 0.8, h * 0.3, FONT_BOLD); }, 0.075, 0.68, 0.12, 0, 0.2, 0.2, { opaque: true, side: THREE.DoubleSide, res: 600 });
    var tb2 = grp(g, 'tool bag', -0.25, 0, -0.55, 0.3);
    mesh(tb2, rbox(0.46, 0.26, 0.24, 0.05, 2), 'caseABS', 0, 0.13, 0); mesh(tb2, torus(0.12, 0.012, 5, 14, Math.PI), 'paintBlack', 0, 0.26, 0, 0, 0, 0);
    mesh(tb2, cyl(0.008, 0.008, 0.18, 6), 'chrome', 0.1, 0.32, 0.05, 0.4, 0, 0.3); mesh(tb2, rbox(0.02, 0.05, 0.1, 0.005, 1), 'paintRed', 0.13, 0.4, 0.07, 0.4, 0, 0.3);
    mesh(g, cyl(0.16, 0.14, 0.42, 14, true), 'paintGrey', 0.95, 0.21, 0.3 - 0.75); mesh(g, sph(0.08, 8, 6), 'plasticWhite', 0.95, 0.4, -0.42);   // a bin, a crumpled cup on top
  })();

  // ---- the lighting truss (Act One: high on two chains at z 2.8; trimmed to 3.4 for scene 9; falls; Act Two: where it
  //      fell, two lengths bent at (-2.2, 3.4)).  30 PARs under it, lenses on channel 104.
  var TRUSS = { trim: 7.4, fall: 0, sparks: null, landed: false };
  (function () {
    var lensMat = keep(new THREE.MeshBasicMaterial({ color: 0xfff2d6, toneMapped: false }));
    var A = piece('truss-a', P(-2.12, 7.4, 2.8), P(-4.3, 0.62, 2.3, 0, -27.6, -9.1));
    // where the crew prop it in the interval: the high end lifted about the joint onto the crushed case that rides on
    // road-case-6 (3:56 .. 4:10), so it sits at 14 degrees in Act Two and reads from the stalls
    TRUSS.propP = new V3(-4.264, 0.8185, 2.3188); TRUSS.propQ = new Q().setFromEuler(new THREE.Euler(0, -27.6 * DEG, -14 * DEG, 'XYZ')); TRUSS.prop = 0;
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
    // once it is down: three lamps at the high end still lit on channel 104 but failing (a flicker and a stutter, their own
    // glow), and every few seconds a little shower of sparks from the torn multicore at the joint (both follow 104's level)
    var flickMat = keep(new THREE.MeshBasicMaterial({ color: 0x0d0c0b, toneMapped: false })), FL = [lensesA[1], lensesA[2], lensesA[5]];
    FL.forEach(function (l) { l.material = flickMat; });
    var fg = glowPoints(A.group, FL.map(function (l) { return posIn(l, A.group); }), 1.1, 0xfff2d6); fg.visible = false;
    var DN = 14, dpos = new Float32Array(DN * 3), dvel = []; for (i = 0; i < DN; i++) dvel.push([rr(-0.9, 0.9), rr(0.4, 1.6), rr(-0.9, 0.9)]);
    var dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dpos, 3)); keep(dg);
    var drip = new THREE.Points(dg, keep(new THREE.PointsMaterial({ color: 0xffb060, size: 0.05, map: glowTex(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })));
    drip.userData.lamp = true; drip.visible = false; J.add(drip);
    onTick(function (dt, t) {
      var L = lightById['truss-a-lamps'], down = TRUSS.fall >= 0.999 && api.state !== 'trussFall', k = L ? L.level : 0;
      if (!down) { flickMat.color.copy(lensMat.color); fg.visible = false; drip.visible = false; return; }
      var f = 0.62 + 0.22 * Math.sin(t * 13.1) + 0.16 * Math.sin(t * 31.7 + 1.3); if (Math.sin(t * 1.7) * Math.sin(t * 0.63 + 0.4) > 0.78) f *= 0.12;   // the stutter
      var on = k > 0.01, kk = k * f; flickMat.color.copy(L.colour); if (on) flickMat.color.multiplyScalar(0.12 + 2.2 * Math.min(1.5, kk)); else flickMat.color.multiplyScalar(0.05).addScalar(0.025);
      fg.visible = on; fg.material.color.copy(L.colour); fg.material.opacity = Math.min(1, 0.9 * kk);
      var ph = t % 3.7, at = [-2.15, 0.5, 3.45]; drip.visible = on && ph < 0.8;
      if (drip.visible) { var Pp = dg.attributes.position; for (var j = 0; j < DN; j++) { var v = dvel[j]; Pp.setXYZ(j, at[0] + v[0] * ph, Math.max(0.01, at[1] + v[1] * ph - 4.9 * ph * ph), at[2] + v[2] * ph); } Pp.needsUpdate = true; drip.material.opacity = Math.min(1, k * 1.5) * (1 - ph / 0.8); }
    });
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
    // ---- the wreck, dressed: worked out in the two lengths' landed poses (the a2 transforms), so it sits on them
    function poseM(p) { return new THREE.Matrix4().compose(new V3(p.p[0], p.p[1], p.p[2]), new Q().setFromEuler(new THREE.Euler(p.r[0] * DEG, p.r[1] * DEG, p.r[2] * DEG, 'XYZ')), new V3(1, 1, 1)); }
    var mA = poseM(A.a2), mB = poseM(B.a2);
    function inA(x, y, z) { return new V3(x, y, z).applyMatrix4(mA).toArray(); } function inB(x, y, z) { return new V3(x, y, z).applyMatrix4(mB).toArray(); }
    function onFloorPar(x, z, yaw, lit) {                                  // a can knocked off, on its side, its yoke splayed
      var w = grp(deb, 'fallen par', x, 0.125, z, yaw); w.rotation.z = Math.PI / 2 + rr(-0.15, 0.15);
      var l = parCan(w, 0, 0.29, 0, rr(-0.5, 0.5), 0, lit ? lensMat : shard); l.userData.lamp = false;
      return w;
    }
    // three cans on the ice on their safety bonds, one still burning (it is on the truss's circuit: channel 104)
    [[-3.1, 2.45, 0.6, 1], [-0.7, 4.65, 2.1, 0], [0.9, 4.45, -0.7, 0]].forEach(function (f, i) {
      var w = onFloorPar(f[0], f[1], f[2], f[3]), anchor = inB([-1.9, -0.5, 1.2][i], -0.24, 0.2);
      w.updateMatrixWorld(true); var yk = posIn(w.children[0], deb);
      mesh(deb, tube([anchor, [(anchor[0] + yk[0]) / 2, 0.03, (anchor[2] + yk[2]) / 2], [yk[0], 0.05, yk[2]]], 0.0035, 4, 10), 'galv');      // the safety bond
    });
    // what hangs on the stage-right length rides in its own frame (it is propped up on a case in the interval): two cans
    // hanging off the high end by their bonds, plumb, one swung half round; the electrician's tag; tape bows on the chords
    var WA = grp(A.group, 'wreck on a'); WA.userData.live = true; WA.visible = false; TRUSS.wreckA = WA;
    var qInv = TRUSS.propQ.clone().invert(), dn = new V3(0, -1, 0).applyQuaternion(qInv);
    [[-2.05, -0.24, 0.24, 0.5], [-1.55, -0.24, -0.24, -0.9]].forEach(function (h, i) {
      var top = new V3(h[0], h[1], h[2]), at = top.clone().addScaledVector(dn, 0.34);
      var l = parCan(WA, at.x, at.y, at.z, h[3], 0, shard); l.userData.lamp = false;
      l.parent.parent.quaternion.copy(qInv).multiply(new Q().setFromAxisAngle(UP, i * 1.7));
      mesh(WA, tube([top.toArray(), top.clone().addScaledVector(dn, 0.17).toArray(), at.toArray()], 0.0035, 4, 6), 'galv');
    });
    // the joint: a chord sheared and bent out, a diagonal snapped, the spigot coupler cracked open
    var J0 = inA(2.37, 0, 0);
    mesh(deb, tube([inA(2.3, 0.24, 0.24), inA(2.55, 0.34, 0.32), inA(2.7, 0.55, 0.5)], 0.024, 8, 10), 'alu');
    mesh(deb, tube([inA(2.2, -0.24, -0.24), inA(2.45, -0.3, -0.42), inA(2.5, -0.2, -0.62)], 0.024, 8, 10), 'alu');
    mesh(deb, barGeo(inA(2.0, -0.24, 0.24), inA(2.25, 0.25, 0.55), 0.009, 5), 'alu');
    mesh(deb, rbox(0.1, 0.1, 0.1, 0.012, 1), 'blackSteel', J0[0], J0[1] + 0.02, J0[2], 0.3, 0.4, 0.2);
    for (i = 0; i < 4; i++) mesh(deb, cyl(0.007, 0.007, 0.06, 6), 'chrome', J0[0] + rr(-0.5, 0.5), 0.006, J0[2] + rr(-0.4, 0.6), 0, rr(0, 3), Math.PI / 2);   // spilt spigot pins
    // gel frames popped out, the gels skating off them; a gel sheet torn in two
    var GELS = ['rgba(40,90,255,0.65)', 'rgba(255,150,30,0.6)', 'rgba(240,40,160,0.6)', 'rgba(30,200,120,0.55)', 'rgba(255,60,40,0.6)', 'rgba(120,60,255,0.6)'];
    for (i = 0; i < 6; i++) {
      var gx = -4.6 + rr(0, 5.4), gz = 1.5 + rr(0, 2.8), ga = rr(0, 3), gc = GELS[i];
      mesh(deb, rbox(0.255, 0.008, 0.255, 0, 0), 'blackSteel', gx, 0.005, gz, 0, ga, 0);
      decal(deb, 0.24, 0.24, function (x, w, h) { x.fillStyle = gc; x.beginPath(); x.moveTo(0, 0); x.lineTo(w, h * 0.08); x.lineTo(w * 0.94, h); x.lineTo(w * 0.05, h * 0.9); x.fill(); x.fillStyle = 'rgba(255,255,255,0.25)'; x.fillRect(w * 0.15, h * 0.2, w * 0.1, h * 0.5); }, gx + rr(0.05, 0.25), 0.011, gz + rr(-0.1, 0.2), -Math.PI / 2, 0, ga + rr(-0.6, 0.6), { res: 160 });
    }
    var tgA = new V3(-2.3, 0.24, -0.26), tgB = tgA.clone().addScaledVector(dn, 0.2);
    mesh(WA, tube([tgA.toArray(), tgB.toArray()], 0.002, 3, 2), 'cable');
    var tagM = decal(WA, 0.3, 0.2, words('DANGER\nDO NOT TOUCH · LX', '#fff', '#c8201e', FONT_BOLD, {}), tgB.x, tgB.y - 0.1, tgB.z - 0.01, 0, Math.PI, rr(-0.1, 0.1), { opaque: true, side: THREE.DoubleSide, res: 300 }); tagM.quaternion.copy(qInv).multiply(new Q().setFromAxisAngle(UP, Math.PI - 27.6 * DEG));
    [[-1.0, 0.24, 0.24], [0.5, 0.24, -0.24], [1.6, 0.24, 0.24]].forEach(function (b) { mesh(WA, torus(0.034, 0.012, 4, 10), 'cautionTape', b[0], b[1], b[2], 0, Math.PI / 2, 0); });
    [[-1.2, 0.24, 0.24], [0.8, 0.24, -0.24]].forEach(function (b) { var p = inB(b[0], b[1], b[2]); mesh(deb, torus(0.034, 0.012, 4, 10), 'cautionTape', p[0], p[1], p[2], 0, -8.1 * DEG, 0); });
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
      posA.copy(pA2).lerp(TRUSS.propP, TRUSS.prop); posA.y += b; posB.copy(pB2); posB.y += b * 0.7; rA.copy(endA).slerp(TRUSS.propQ, TRUSS.prop); rB.copy(endB);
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
    TRUSS.debris.visible = u >= 0.72; TRUSS.wreckA.visible = u >= 0.72;
    TRUSS.trim = trim; TRUSS.fall = u;
  }
  api.setTrussTrim = function (y) { TRUSS.trim = y; trussPose(y, TRUSS.fall); };
  api.setTrussFall = function (u) { TRUSS.fall = Math.max(0, Math.min(1, u)); trussPose(TRUSS.trim, TRUSS.fall); };

  /* a floor route in WORLD metres ([x, z] points, the hall's frame: +x stage right, +z upstage), as a track: it waits at its
     first point until t0, then walks the points, each leg timed by its length so the push never peaks above `speed` m/s
     (a smoothstep leg peaks at 1.5 x its average).  Used for the stage-right wing's stores (the SM's notes, 2026-12-20). */
  function wRoute(id, t0, pts, o) {
    o = o || {}; var v = o.speed || 0.8, ry = o.ry || 0, y = o.y || 0;
    function sk(t, p) { return [t, 77 - p[0], p[2] === undefined ? y : p[2], 5.71 - p[1], 0, p[3] === undefined ? ry : p[3], 0]; }
    var keys = [sk(0, pts[0]), sk(t0, pts[0])], t = t0;
    for (var i = 1; i < pts.length; i++) { var L = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); t += Math.max(2, 1.5 * L / v); keys.push(sk(t, pts[i])); if (pts[i][4]) { t += pts[i][4]; keys.push(sk(t, pts[i])); } }   // [x, z, y, ry, wait]
    return track(id, keys, { who: o.who, how: o.how, fn: o.fn });
  }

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
  /* THE KIT, BUILT AS A KIT (the look of the set, 2026-12-20: "a full drum kit with cymbals that shake when hit"; there is no
     CC0 kit anywhere, so by hand): each shell is lathed (its bearing edges rolled in), lacquered (a clear coat over figured
     wood), between two triple-flange hoops (the kick's are wood, with claw hooks); tube lugs with a tension rod above and below
     each; coated batter heads, clear-ish resonant ones.  The batter heads of all of them are ONE live mesh whose vertex shader
     dimples each head when its drum is struck; each cymbal is a lathed B20 profile (bell, bow, edge) spun with grooves, on a
     real stand (tripod, braced legs, tubes, a boom, a tilter with felts and a wing nut), and rocks on its felt when struck.
     What strikes what, and when, is the song's own beat grid (api.setBeat, from the page's uairBeat): a pure function of the
     show clock, so a seek lands every cymbal where playing would. */
  function latheM(key, pts, seg) {                                      // a lathe with its UVs in metres (u round, v along the profile)
    return cached('lm' + key, function () {
      var g = new THREE.LatheGeometry(pts.map(function (p) { return new THREE.Vector2(p[0], p[1]); }), seg || 24), uv = g.attributes.uv, P_ = g.attributes.position;
      var len = [0]; for (var i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
      var rmax = 0; pts.forEach(function (p) { rmax = Math.max(rmax, p[0]); });
      for (var j = 0; j < uv.count; j++) { var pi = Math.round(uv.getY(j) * (pts.length - 1)); uv.setXY(j, uv.getX(j) * Math.PI * 2 * rmax, len[Math.min(pts.length - 1, pi)]); }
      return g;
    });
  }
  std('drumHead', { color: 0xf2efe6, roughness: 0.6 });                     // (the gong's beater, the timpani, the kick pedal)
  var KIT = { uHead: { value: [0, 0, 0, 0, 0] }, heads: null, beat: null };
  var HEADS = [];                                                           // the batter heads: { m4 (in the kit's frame), r, id }
  function drumShell(parent, r, h, x, y, z, rx, rz, o) {
    o = o || {};
    var g = grp(parent, 'drum', x, y, z); g.rotation.set(rx || 0, 0, rz || 0);
    var e = 0.006;                                                           // the shell's wall
    mesh(g, latheM('shell' + r + ',' + h, [[r - e, -h / 2 + 0.004], [r - 0.0015, -h / 2], [r, -h / 2 + 0.003], [r, h / 2 - 0.003], [r - 0.0015, h / 2], [r - e, h / 2 - 0.004]], 36), o.shell || 'drumShell', 0, 0, 0);
    var nl = o.lugs || Math.max(6, Math.round(r * 36) & ~1);
    [-1, 1].forEach(function (s) {
      var hy = s * (h / 2 + 0.004);
      if (o.wood) { mesh(g, latheM('whoop' + r, [[r - 0.004, -0.014], [r + 0.012, -0.014], [r + 0.014, 0.0], [r + 0.012, 0.014], [r - 0.004, 0.014]], 28), 'lacquerBlack', 0, hy, 0); mesh(g, torus(r + 0.013, 0.0025, 4, 36), 'chrome', 0, hy, 0, Math.PI / 2); }
      else { mesh(g, latheM('hoop' + r, [[r - 0.002, -0.008], [r + 0.007, -0.008], [r + 0.009, -0.002], [r + 0.004, 0.012], [r + 0.001, 0.012], [r - 0.002, -0.002]], 28), 'chrome', 0, hy, 0, s < 0 ? Math.PI : 0); }
      // the heads: the resonant (s -1) is part of the shell; the batter (s +1) joins the kit's live head mesh
      if (s < 0 || o.noBatter) mesh(g, cyl(r - 0.001, r - 0.001, 0.0015, 28), 'drumHead', 0, s * (h / 2 + 0.001), 0);
      else HEADS.push({ g: g, y: h / 2 + 0.001, r: r - 0.001, id: o.id || 0 });
      for (var i = 0; i < nl; i++) {                                         // a tension rod from the hoop down to its lug (and the claw on a wood hoop)
        var a = (i + 0.5) / nl * Math.PI * 2, cx = Math.cos(a) * (r + 0.016), cz = Math.sin(a) * (r + 0.016);
        mesh(g, cyl(0.0032, 0.0032, 0.034, 4, true), 'chrome', cx, s * (h / 2 - 0.012), cz);
        if (o.wood) mesh(g, rbox(0.012, 0.03, 0.01, 0, 0), 'chrome', Math.cos(a) * (r + 0.011), s * (h / 2 - 0.004), Math.sin(a) * (r + 0.011), 0, -a, 0);
      }
    });
    for (var j = 0; j < nl; j++) {                                           // the lugs: one long tube lug on a shallow drum, a pair on a deep one
      var b = (j + 0.5) / nl * Math.PI * 2, lx = Math.cos(b) * (r + 0.012), lz = Math.sin(b) * (r + 0.012);
      if (h < 0.25) mesh(g, cyl(0.009, 0.009, Math.min(h - 0.05, 0.11), 6, true), 'chrome', lx, 0, lz);
      else [-1, 1].forEach(function (s2) { mesh(g, cyl(0.009, 0.009, 0.06, 6, true), 'chrome', lx, s2 * (h / 2 - 0.06), lz); });
    }
    if (o.badge !== false) mesh(g, rbox(0.03, 0.04, 0.004, 0.002, 1), 'brass', Math.cos(-0.2) * (r + 0.002), 0, Math.sin(-0.2) * (r + 0.002), 0, Math.PI / 2 + 0.2, 0);   // the maker's badge
    return g;
  }
  // a cymbal's profile: bell, bow and a thin edge, top and underside (r: radius; bell: its radius; k: how much it is cupped)
  function cymProfile(r, bell, k, china) {
    var top = [[0.006, 0.032 * k], [bell * 0.85, 0.024 * k], [bell * 1.05, 0.009 * k], [r * 0.6, 0.004 * k], [r * 0.9, -0.006 * k], [r, china ? 0.012 : -0.011 * k]];
    var t = 0.0016, out = top.slice();
    for (var i = top.length - 1; i >= 0; i--) out.push([Math.max(0.006, top[i][0] - (i === top.length - 1 ? 0.0008 : 0)), top[i][1] - (i >= 3 ? t : 0.0028)]);
    return out.reverse();                                                   // (wound underside-out, top-in: the lathe's normals face out)
  }
  var CYMS = [];                                                            // { g (the live pivot group), q0 (rest), axis, A, kind }
  // a cymbal on its stand: the cymbal pivots on its felt at (x, y, z); a boom when `boom` (a point the stand's top is at)
  function cymbal(parent, r, x, y, z, tilt, o) {
    o = o || {};
    var spin = o.jitter === undefined ? rr(-0.2, 0.2) : o.jitter;           // (one draw on the seeded random, as the old cymbal: the set behind keeps its places)
    var moves = o.A !== 0;                                                  // (one that never moves — the hats' bottom — merges with the kit: one draw fewer)
    var pv = grp(parent, 'cymbal pivot', x, y, z); pv.rotation.set(tilt || 0.15, 0, spin); pv.userData.live = moves;
    var c = mesh(pv, latheM('cym3' + r + (o.china ? 'c' : ''), cymProfile(r, o.bell || r * 0.3, o.cup || 1, o.china), 32), 'cymbal', 0, 0, 0, o.china ? Math.PI : 0);
    c.userData.live = moves;
    if (moves) CYMS.push({ g: pv, q0: pv.quaternion.clone(), kind: o.kind || 'crash', A: o.A || 0.16, phase: hsh(CYMS.length * 7.1) * 6.28 });
    // the felts, the sleeve and the wing nut (they stay: the cymbal rocks on them)
    mesh(parent, cyl(0.018, 0.018, 0.012, 8), 'rubberBlack', x, y - 0.012, z); mesh(parent, cyl(0.016, 0.016, 0.01, 8), 'rubberBlack', x, y + 0.03, z);
    mesh(parent, lathe('wingnut', [[0.003, -0.006], [0.009, -0.005], [0.01, 0.004], [0.003, 0.008]], 8), 'chrome', x, y + 0.04, z); mesh(parent, rbox(0.032, 0.012, 0.003, 0.0015, 1), 'chrome', x, y + 0.045, z);
    if (o.stand === false) return c;
    // the stand: a tripod of flat-braced legs, a lower tube, a memory lock, an upper tube, a tilter (and a boom arm)
    var top = o.boom || [x, y - 0.02, z], sx = top[0] + (o.foot ? o.foot[0] : 0), sz = top[2] + (o.foot ? o.foot[1] : 0), hb = o.boom ? top[1] - 0.12 : top[1];
    mesh(parent, cyl(0.0125, 0.0125, 0.5, 8, true), 'chrome', sx, 0.3, sz); mesh(parent, cyl(0.016, 0.016, 0.04, 8), 'blackSteel', sx, 0.56, sz);
    mesh(parent, barGeo([sx, 0.56, sz], [sx, hb, sz], 0.0095, 8), 'chrome');
    mesh(parent, cyl(0.015, 0.015, 0.035, 8), 'blackSteel', sx, 0.12, sz);
    for (var i = 0; i < 3; i++) { var a = i * 2.094 + spin, fx = sx + Math.cos(a) * 0.3, fz = sz + Math.sin(a) * 0.3;
      mesh(parent, barGeo([sx, 0.14, sz], [fx, 0.02, fz], 0.009, 6), 'chrome'); mesh(parent, barGeo([sx, 0.28, sz], [sx + Math.cos(a) * 0.15, 0.08, sz + Math.sin(a) * 0.15], 0.005, 5), 'chrome');
      mesh(parent, cyl(0.012, 0.014, 0.022, 6), 'rubberBlack', fx, 0.011, fz); }
    if (o.boom) { mesh(parent, cyl(0.02, 0.02, 0.05, 8), 'blackSteel', sx, hb, sz); mesh(parent, barGeo([sx, hb, sz], [x, y - 0.03, z], 0.0085, 6), 'chrome'); mesh(parent, cyl(0.022, 0.022, 0.05, 8), 'blackSteel', sx - (x - sx) * 0.25, hb - (y - hb) * 0.25, sz - (z - sz) * 0.25); }   // its counterweight
    mesh(parent, rbox(0.03, 0.03, 0.03, 0, 0), 'blackSteel', x, y - 0.035, z);   // the tilter
    return c;
  }
  // the kit's strikes: [what, the beats of its pattern] — periodic { per, offs } or on chosen bars { every, at, off } (4/4)
  var KIT_HITS = { kick: { per: 4, offs: [0, 2, 2.5] }, snare: { per: 4, offs: [1, 3] }, hat: { per: 0.5, offs: [0] }, ride: { per: 1, offs: [0], odd: true },
    crashL: { every: 4, at: 0, off: 0 }, crashR: { every: 8, at: 4, off: 0 }, china: { every: 8, at: 7, off: 3.5 }, splash: { every: 16, at: 10, off: 1.5 },
    tom1: { every: 4, at: 3, off: 3.0 }, tom2: { every: 4, at: 3, off: 3.25 }, floor: { every: 4, at: 3, off: 3.5 } };
  var KIT_ENERGY = { 'und-10': 0.75, 'und-11': 1, 'und-12': 0.9, 'und-13': 0.6, 'und-14': 1.1, 'und-15': 1.1, 'und-16': 1, 'und-17': 0.65, 'und-18': 0.8, 'und-19': 1.1 };
  function hitsAgo(b, s, n) {                                                // the last n strikes of a pattern, in beats ago (b: beats since the song's first)
    var out = [], i, j;
    if (b < 0) return out;
    if (s.per) {
      for (i = 0; i < s.offs.length; i++) { var base = Math.floor((b - s.offs[i]) / s.per); for (j = 0; j < 3; j++) { var hb = (base - j) * s.per + s.offs[i]; if (hb >= 0 && hb <= b && (!s.odd || Math.floor(hb / 32) % 2 === 1)) out.push(b - hb); } }
      return out.sort(function (p, q) { return p - q; }).slice(0, n);
    }
    var n0 = Math.floor(b / 4);
    for (i = 0; i < 40 && out.length < n; i++) { var bar = n0 - i; if (bar < 0) break; if (((bar % s.every) + s.every) % s.every !== s.at) continue; var hb2 = bar * 4 + s.off; if (hb2 <= b) out.push(b - hb2); }
    return out;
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
    var kick = drumShell(k, 0.28, 0.42, 0, 0.29, 0.4, -Math.PI / 2, 0, { wood: true, id: 0, lugs: 10 });   // (turned so its batter, the live head, faces the drummer; the printed reso to the house)
    decal(k, 0.5, 0.5, function (x, w, h) { x.fillStyle = '#f2efe6'; x.beginPath(); x.arc(w / 2, h / 2, w / 2, 0, 7); x.fill(); x.fillStyle = '#7a1f2b'; fitText(x, 'WINTER', w / 2, h * 0.36, w * 0.62, h * 0.2, FONT_BOLD); fitText(x, 'THUNDER', w / 2, h * 0.56, w * 0.7, h * 0.2, FONT_BOLD); x.fillStyle = '#222'; fitText(x, 'TRANS-SASKATCHEWAN ORCHESTRA', w / 2, h * 0.74, w * 0.7, h * 0.07, FONT_NARROW); }, 0, 0.29, 0.616, 0, 0, 0, { res: 600 });
    [-1, 1].forEach(function (s) { mesh(k, barGeo([s * 0.27, 0.22, 0.5], [s * 0.42, 0.012, 0.58], 0.008, 6), 'chrome'); mesh(k, sph(0.013, 8, 5), 'rubberBlack', s * 0.42, 0.012, 0.58); });   // the kick's spurs
    var snare = drumShell(k, 0.178, 0.14, -0.45, 0.62, 0.05, 0.1, 0, { id: 1, lugs: 10, shell: 'lacquerBlack' });   // snare: black lacquer, ten lugs, its throw-off and the wires under
    mesh(snare, rbox(0.03, 0.05, 0.02, 0.006, 1), 'chrome', 0.0, -0.01, 0.19); mesh(snare, rbox(0.006, 0.03, 0.008, 0.002, 1), 'blackSteel', 0.0, 0.01, 0.204);
    for (var sw = 0; sw < 9; sw++) mesh(snare, cyl(0.0007, 0.0007, 0.26, 3, true), 'nickel', -0.04 + sw * 0.01, -0.073, 0, Math.PI / 2, 0, 0);
    drumShell(k, 0.15, 0.2, -0.2, 0.82, 0.3, 0.35, 0, { id: 2 });             // rack toms (12" and 13"), on a holder from the kick
    drumShell(k, 0.17, 0.22, 0.22, 0.82, 0.3, 0.35, 0, { id: 3 });
    drumShell(k, 0.2, 0.4, 0.62, 0.45, -0.05, 0, 0, { id: 4 });               // floor tom (16") on three legs
    [[0.55, 0.12], [0.62, 0.0], [0.55, -0.2]].forEach(function (l) { var lx = l[0] + 0.15, lz = l[1]; mesh(k, barGeo([lx, 0.36, lz], [lx + 0.03, 0.01, lz + (lz > 0 ? 0.02 : -0.02)], 0.0075, 8), 'chrome'); mesh(k, rbox(0.03, 0.035, 0.03, 0.008, 1), 'blackSteel', lx, 0.36, lz); mesh(k, sph(0.012, 8, 5), 'rubberBlack', lx + 0.03, 0.012, lz + (lz > 0 ? 0.02 : -0.02)); });
    mesh(k, cyl(0.0125, 0.0125, 0.36, 10), 'chrome', -0.45, 0.33, 0.05); mesh(k, cyl(0.016, 0.016, 0.03, 10), 'blackSteel', -0.45, 0.5, 0.05);   // the snare's basket stand
    for (var sa2 = 0; sa2 < 3; sa2++) { var ab = sa2 * 2.094 + 0.4; mesh(k, barGeo([-0.45, 0.52, 0.05], [-0.45 + Math.cos(ab) * 0.15, 0.545, 0.05 + Math.sin(ab) * 0.15], 0.006, 6), 'chrome'); mesh(k, rbox(0.02, 0.02, 0.02, 0.006, 1), 'rubberBlack', -0.45 + Math.cos(ab) * 0.15, 0.55, 0.05 + Math.sin(ab) * 0.15); }
    mesh(k, rbox(0.06, 0.05, 0.05, 0.012, 1), 'blackSteel', 0, 0.62, 0.36);   // the tom holder on the kick
    // the cymbals: hats (left of the snare, on their own stand and pedal), two crashes on booms, a ride over the floor tom, a china
    // and a splash high up (each rocks on its felt; the china hangs upside down)
    cymbal(k, 0.23, -0.62, 1.3, 0.45, 0.28, { kind: 'crashL', A: 0.2, boom: [-0.95, 1.18, 0.3] });
    cymbal(k, 0.25, 0.5, 1.38, 0.55, 0.3, { kind: 'crashR', A: 0.2, boom: [0.98, 1.25, 0.35] });
    cymbal(k, 0.3, 0.95, 1.1, 0.1, -0.12, { kind: 'ride', A: 0.05, boom: [1.2, 1.0, 0.25] });
    cymbal(k, 0.178, -0.78, 0.9, -0.15, 0.02, { kind: 'hat', A: 0.02 });   // the hi-hat: the top cymbal over the bottom (one stand)
    cymbal(k, 0.178, -0.78, 0.875, -0.15, 0.0, { stand: false, kind: 'hatLow', A: 0.0 });
    cymbal(k, 0.2, 1.05, 1.42, -0.25, -0.2, { kind: 'china', A: 0.18, china: true, jitter: 0.1, boom: [1.25, 1.3, -0.4] });
    cymbal(k, 0.13, -0.12, 1.22, 0.6, 0.35, { kind: 'splash', A: 0.24, jitter: -0.15, cup: 1.3, boom: [-0.3, 1.1, 0.42] });
    mesh(k, cyl(0.0045, 0.0045, 0.86, 6), 'chrome', -0.78, 0.45, -0.15); mesh(k, cyl(0.03, 0.03, 0.02, 10), 'blackSteel', -0.78, 0.92, -0.15);   // the hats' pull rod and clutch
    // the batter heads: one live mesh (the kit's frame), each head a lathed disc with rings (so it can dimple); per-vertex [drum, radius]
    (function () {
      k.updateMatrixWorld(true); var inv = new THREE.Matrix4().copy(k.matrixWorld).invert(), parts = [];
      HEADS.forEach(function (H) {
        var d = new THREE.LatheGeometry([0, 0.35, 0.65, 0.88, 0.97, 1].map(function (f, i) { return new THREE.Vector2(f * H.r, f > 0.96 ? -0.003 : 0); }).reverse(), 32).toNonIndexed();
        var m4 = new THREE.Matrix4().multiplyMatrices(inv, H.g.matrixWorld).multiply(new THREE.Matrix4().makeTranslation(0, H.y, 0));
        if (H.flip) m4.multiply(new THREE.Matrix4().makeRotationX(Math.PI));
        var P_ = d.attributes.position, hit = new Float32Array(P_.count * 2);
        for (var i = 0; i < P_.count; i++) { hit[i * 2] = H.id; hit[i * 2 + 1] = Math.hypot(P_.getX(i), P_.getZ(i)) / H.r; }
        d.applyMatrix4(m4); d.setAttribute('aHit', new THREE.BufferAttribute(hit, 2)); parts.push(d);
      });
      var nV = 0; parts.forEach(function (d) { nV += d.attributes.position.count; });
      var hits = new Float32Array(nV * 2), o2 = 0; parts.forEach(function (d) { hits.set(d.attributes.aHit.array, o2); o2 += d.attributes.aHit.array.length; });
      var G = mergeGeos(parts); G.setAttribute('aHit', new THREE.BufferAttribute(hits, 2));
      var hm = keep(new THREE.MeshStandardMaterial({ color: 0xf0ece2, roughness: 0.6, metalness: 0, side: THREE.DoubleSide, envMap: envMap, envMapIntensity: 0.4, normalMap: setMaps('weave').normalMap, normalScale: new THREE.Vector2(0.2, 0.2) })); hm.name = 'understudy: drum heads (live)';
      hm.onBeforeCompile = function (sh) {
        sh.uniforms.uHead = KIT.uHead;
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aHit; uniform float uHead[5];')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\n{ int hi = int(aHit.x + 0.5); float hd = hi == 0 ? uHead[0] : hi == 1 ? uHead[1] : hi == 2 ? uHead[2] : hi == 3 ? uHead[3] : uHead[4];\n  transformed -= normal * hd * (1.0 - aHit.y * aHit.y); }');
      };
      hm.customProgramCacheKey = function () { return 'understudy-drumheads'; };
      var hmesh = new THREE.Mesh(G, hm); hmesh.name = 'drum heads (live)'; hmesh.userData.live = true; k.add(hmesh);
      KIT.heads = hmesh;
    })();
    // the throne, the stool's vinyl top
    mesh(k, cyl(0.17, 0.16, 0.09, 20), 'vinyl', 0, 0.55, -0.5); mesh(k, cyl(0.02, 0.02, 0.5, 8), 'chrome', 0, 0.27, -0.5);
    for (var i = 0; i < 3; i++) { var a = i * 2.094 + 0.5; mesh(k, barGeo([0, 0.15, -0.5], [Math.cos(a) * 0.28, 0.01, -0.5 + Math.sin(a) * 0.28], 0.01, 5), 'chrome'); }
    mesh(k, tube([[0.1, 0.01, 0.6], [0.6, 0.01, 0.62], [1.06, 0.01, 0.55], [1.3, -0.3, 0.5], [1.32, -0.59 + 0.012, 0.42]], 0.008, 5, 12), 'cable');   // over the riser's side, not its front
    // ---- the kit's working parts: a worn rug, the kick pedal and its beater, the hi-hat's pedal, snare and tom stands,
    //      clip mics and an overhead boom with their leads to a stage box, sticks, a towel, a bottle, the set list, nosing tape
    decal(g, 2.1, 1.75, function (x, w, h) {
      x.fillStyle = '#5a1a1e'; x.fillRect(0, 0, w, h); x.strokeStyle = '#c9a24a'; x.lineWidth = w * 0.012; x.strokeRect(w * 0.04, h * 0.05, w * 0.92, h * 0.9);
      x.fillStyle = '#1e2a4a'; x.fillRect(w * 0.07, h * 0.09, w * 0.86, h * 0.82); x.fillStyle = '#7a2a24'; x.fillRect(w * 0.1, h * 0.13, w * 0.8, h * 0.74);
      x.fillStyle = '#c9a24a'; x.beginPath(); x.ellipse(w / 2, h / 2, w * 0.2, h * 0.22, 0, 0, 7); x.fill(); x.fillStyle = '#1e2a4a'; x.beginPath(); x.ellipse(w / 2, h / 2, w * 0.14, h * 0.15, 0, 0, 7); x.fill();
      for (var i = 0; i < 40; i++) { x.fillStyle = pick(['#c9a24a', '#e8e0c8', '#1e2a4a', '#3a6a5a']); var px = rr(w * 0.12, w * 0.88), py = rr(h * 0.15, h * 0.85); x.fillRect(px, py, w * 0.02, h * 0.02); }
      var gw = x.createRadialGradient(w / 2, h * 0.38, 0, w / 2, h * 0.38, w * 0.3); gw.addColorStop(0, 'rgba(20,16,12,0.45)'); gw.addColorStop(1, 'rgba(20,16,12,0)'); x.fillStyle = gw; x.fillRect(0, 0, w, h);   // where the throne and the pedals wore it
      for (i = 0; i < w; i += 3) { x.fillStyle = 'rgba(230,220,200,0.6)'; x.fillRect(i, 0, 1.5, h * 0.03); x.fillRect(i, h * 0.97, 1.5, h * 0.03); }       // its fringes
      wear(x, w, h, 1.0);
    }, 0, 0.6025, 0.1, -Math.PI / 2, 0, 0.04, { opaque: true, res: 120 });
    mesh(k, rbox(0.08, 0.012, 0.22, 0.004, 1), 'chrome', 0.05, 0.03, 0.07, 0.18); mesh(k, rbox(0.12, 0.04, 0.05, 0.008, 1), 'blackSteel', 0.05, 0.03, 0.17);
    mesh(k, cyl(0.005, 0.005, 0.24, 6), 'chrome', 0.05, 0.16, 0.18); mesh(k, cyl(0.028, 0.028, 0.05, 10), 'drumHead', 0.05, 0.28, 0.18, 0, 0, Math.PI / 2);
    mesh(k, rbox(0.08, 0.012, 0.22, 0.004, 1), 'chrome', -0.78, 0.03, 0.02, 0.18); mesh(k, cyl(0.006, 0.006, 0.82, 6), 'chrome', -0.78, 0.43, 0.2);
    for (var sl = 0; sl < 3; sl++) { var sa = sl * 2.094 + 1.2; mesh(k, barGeo([-0.45, 0.2, 0.05], [-0.45 + Math.cos(sa) * 0.26, 0.01, 0.05 + Math.sin(sa) * 0.26], 0.008, 5), 'chrome'); }
    mesh(k, barGeo([0, 0.55, 0.42], [-0.2, 0.74, 0.3], 0.012, 6), 'chrome'); mesh(k, barGeo([0, 0.55, 0.42], [0.22, 0.74, 0.3], 0.012, 6), 'chrome');
    var micL = lathe('mic', [[0, -0.1], [0.012, -0.09], [0.016, 0.0], [0.025, 0.03], [0.026, 0.07], [0, 0.09]], 12);
    mesh(k, micL, 'paintBlack', -0.3, 0.72, 0.2, 2.2, 0.7, 0); mesh(k, micL, 'paintBlack', 0.06, 0.26, 0.66, 1.57, 0, 0); mesh(k, micL, 'paintBlack', 0.6, 0.66, 0.15, 2.4, -0.4, 0);
    mesh(k, cyl(0.011, 0.011, 1.75, 8), 'paintBlack', 1.05, 0.87, -0.35); mesh(k, barGeo([1.05, 1.72, -0.35], [0.05, 1.82, 0.05], 0.008, 6), 'paintBlack'); mesh(k, micL, 'paintBlack', 0.08, 1.74, 0.06, Math.PI, 0, 0);
    for (sl = 0; sl < 3; sl++) { var ta = sl * 2.094; mesh(k, barGeo([1.05, 0.25, -0.35], [1.05 + Math.cos(ta) * 0.3, 0.01, -0.35 + Math.sin(ta) * 0.3], 0.008, 5), 'paintBlack'); }
    mesh(k, rbox(0.3, 0.12, 0.2, 0.01, 1), 'caseABS', 1.0, 0.06, 0.55); for (var xj = 0; xj < 6; xj++) mesh(k, cyl(0.011, 0.011, 0.01, 8), 'chrome', 0.9 + (xj % 3) * 0.05, 0.06 + Math.floor(xj / 3) * 0.04, 0.652, Math.PI / 2);
    [[-0.3, 0.72, 0.2], [0.06, 0.18, 0.66], [0.6, 0.6, 0.15], [1.05, 0.05, -0.35]].forEach(function (mp, mi) { mesh(k, tube([mp, [mp[0] + 0.1, 0.012, mp[2] + 0.2], [0.6 + mi * 0.05, 0.012, 0.5], [0.95 + mi * 0.03, 0.06, 0.6]], 0.004, 4, 12), 'cable'); });
    mesh(k, cyl(0.0065, 0.0065, 0.4, 6), 'woodBrown', 0.6, 0.67, -0.03, 0, 0.3, Math.PI / 2); mesh(k, cyl(0.0065, 0.0065, 0.4, 6), 'woodBrown', 0.63, 0.67, 0.0, 0, 0.45, Math.PI / 2);
    mesh(k, rbox(0.3, 0.008, 0.22, 0.004, 1), 'paintWhite', 0.0, 0.605, -0.5, 0.05, 0.4, 0.08);                         // a towel on the throne
    mesh(k, cyl(0.035, 0.035, 0.22, 10), 'glass', -0.25, 0.11, -0.45); mesh(k, cyl(0.02, 0.02, 0.03, 8), 'paintRed', -0.25, 0.235, -0.45);
    mesh(g, rbox(2.62, 0.02, 0.025, 0.004, 1), 'paintWhite', 0, 0.59, 1.1);                                              // the riser's nosing tape
    decal(g, 0.22, 0.3, function (x, w, h) { x.fillStyle = '#fbfbf6'; x.fillRect(0, 0, w, h); x.fillStyle = '#111'; x.font = 'bold ' + Math.round(h * 0.07) + 'px ' + FONT_BOLD; ['SET · MOOSE ELBOW', '1 OVERTURE (4 CLICK)', '2 THUNDERHEAD', '3 POWER PLAY', '  > GONG!!', '4 ZAMBONI BLUES', '5 STAGE FRIGHT', 'ENC: SNOWBLIND'].forEach(function (l, j) { x.fillText(l, w * 0.06, h * (0.1 + j * 0.11)); }); x.fillStyle = 'rgba(20,20,22,0.9)'; x.fillRect(0, 0, w, h * 0.05); wear(x, w, h, 0.7); }, 1.0, 0.45, 1.103, 0, 0, 0.05, { opaque: true, res: 500 });
    blob(g, 2.6, 2.2, 0, 0, 0, 0, 0.8);
    // stored in Act One beyond the stage-right stair hole (clear of the company's entrance mark): out north round the hole's
    // upstage end, down the wing and along the old lane to its place (world metres)
    wRoute('drum-kit', mm('7:30'), [[94.65, 8.9], [94.65, 10.55], [88.8, 10.55], [88.8, 8.51], [80.0, 8.51], [77.0, 8.71]], { speed: 0.75, who: ['deck-1', 'deck-2', 'snd-a2'], how: 'rolled on from its store beyond the stage-right stair hole, round the hole\'s upstage end, on its castors, the kit set on it' });
  })();
  /* the kit played: api.setBeat({ id, beat, bps }) each frame while a song of Act Two plays (beat: beats since its first, bps: beats
     a second), null otherwise (everything at rest). Every strike's sway is a decaying swing of the time since it, summed over the
     last strikes: a pure function of the beat. A cymbal rocks about the line across it from where the stick met it (the edge
     nearest the throne), and a little about the other way, out of phase (the wobble a crash really has). */
  var CYM_HIT = { crashL: 'crashL', crashR: 'crashR', ride: 'ride', hat: 'hat', china: 'china', splash: 'splash' };
  var cq = new Q(), cqa = new Q(), cqb = new Q(), cax = new V3(), cbx = new V3(1, 0, 0), czx = new V3(0, 0, 1);
  function kitPose(info) {
    var b = info ? info.beat : -1, bps = info ? Math.max(0.5, info.bps || 2) : 2, E = info ? (KIT_ENERGY[info.id] || 0.85) : 0;
    CYMS.forEach(function (C) {
      var amp = 0, amp2 = 0, spec = KIT_HITS[CYM_HIT[C.kind]];
      if (spec && info) hitsAgo(b, spec, 3).forEach(function (db) {
        var s = db / bps, env = Math.exp(-s / (C.kind === 'hat' ? 0.25 : C.kind === 'ride' ? 0.8 : 1.15));
        amp += C.A * E * env * Math.sin(2 * Math.PI * (C.kind === 'splash' ? 2.4 : 1.55) * s + 0.25);
        amp2 += 0.45 * C.A * E * env * Math.sin(2 * Math.PI * 1.1 * s + 1.3 + C.phase);
      });
      cqa.setFromAxisAngle(cbx, amp); cqb.setFromAxisAngle(czx, amp2);
      C.g.quaternion.copy(C.q0).multiply(cqa).multiply(cqb);
    });
    var H = KIT.uHead.value, names = ['kick', 'snare', 'tom1', 'tom2', 'floor'];
    for (var i = 0; i < 5; i++) {
      var d = 0; if (info) hitsAgo(b, KIT_HITS[names[i]], 2).forEach(function (db) { var s = db / bps; if (s < 0.5) d += (i === 0 ? 0.012 : 0.007) * E * Math.exp(-s / 0.06) * Math.cos(2 * Math.PI * (i === 0 ? 7 : 11) * s); });
      H[i] = d;
    }
  }
  api.setBeat = function (info) { KIT.beat = info || null; kitPose(KIT.beat); return api; };
  api.kitHits = function (b, bps) { var o = {}; for (var k in KIT_HITS) o[k] = hitsAgo(b, KIT_HITS[k], 3).map(function (x) { return +(x / (bps || 2)).toFixed(3); }); return o; };   // (for checking)
  kitPose(null);

  // 88 keys, A0 at +x (the player's left: she stands at -z), every white key its own with a hair's gap, the blacks raised at
  // the back; one geometry for the whites and one for the blacks, shared by every keyboard (merged with the rest when baked)
  function keysGeo(white) {
    return cached('keys88' + (white ? 'w' : 'b'), function () {
      var parts = [], W = 0.0235, letters = 'ABCDEFG';
      for (var i = 0; i < 52; i++) {
        var x = (25.5 - i) * W, L = letters[i % 7], b;
        if (white) { b = new THREE.BoxGeometry(W - 0.0013, 0.02, 0.15); b.translate(x, 0.01, 0); }
        else if (i < 51 && L !== 'B' && L !== 'E') { b = new THREE.BoxGeometry(0.0125, 0.013, 0.095); b.translate(x - W / 2, 0.0265, 0.0275); }
        if (b) { parts.push(b.toNonIndexed()); b.dispose(); }
      }
      return mergeGeos(parts);
    });
  }
  // ---- the keyboard risers: an X-stand, two keyboards, a stool, a laptop glowing
  function keysRig(id, x, from, lane) {
    var pc = piece(id, null, P(x, 0, -2.6)), g = pc.group;
    mesh(g, rbox(1.8, 0.29, 1.2, 0.02, 1), 'planksBlack', 0, 0.145, 0);
    mesh(g, rbox(1.82, 0.015, 1.22, 0.005, 1), 'carpetBlack', 0, 0.297, 0);
    var y = 0.3;
    // the X-stand (two tubes crossed) and two tiers
    [-0.35, 0.35].forEach(function (sx) { mesh(g, barGeo([sx, y, -0.15], [sx, y + 0.85, 0.15], 0.016, 8), 'paintBlack'); mesh(g, barGeo([sx, y, 0.15], [sx, y + 0.85, -0.15], 0.016, 8), 'paintBlack'); });
    // (the look of the set, 2026-12-20: "keyboards with keys") two 88-note boards, every key its own: whites with their gaps, the
    // blacks raised at the back, red felt behind them, pitch and mod wheels, a lit display, knobs and buttons; a gloss-red stage
    // piano below, a black synth above
    [[0.95, 0.38, 'NORD-ISH'], [1.12, 0.42, 'ROLAND-ISH']].forEach(function (kb, i) {
      var ky = y + kb[0], kz = i ? 0.25 : 0.0, tl = i ? 0.25 : 0.1;          // the player stands upstage (-z): keys on their side, the upper tier beyond
      var body = grp(g, 'keyboard', 0, ky, kz); body.rotation.x = -tl;
      mesh(body, rbox(1.3, 0.1, 0.38, 0.02, 2), i ? 'kbBody' : 'nordRed', 0, 0, 0);
      [-1, 1].forEach(function (s) { mesh(body, rbox(0.04, 0.115, 0.39, 0.012, 1), i ? 'lacquerBlack' : 'kbBody', s * 0.655, 0.008, 0); });   // its end cheeks
      // the keybed, sunk into the body on the player's side (-z): the keys, the felt behind them
      var keys = grp(body, 'keys', -0.035, 0.035, -0.105);
      mesh(keys, keysGeo(true), 'keyWhite', 0, 0, 0); mesh(keys, keysGeo(false), 'keyBlack', 0, 0, 0);
      mesh(keys, rbox(1.23, 0.012, 0.012, 0.002, 1), 'paintRed', 0, 0.012, 0.083);
            // the wheels (pitch and mod) at the left end, in their slot
      mesh(body, rbox(0.075, 0.012, 0.13, 0.004, 1), 'black', 0.595, 0.05, -0.1);
      [0.578, 0.612].forEach(function (wx, j) { mesh(body, cyl(0.03, 0.03, 0.018, 12), 'kbBody', wx, 0.05, -0.1 + (j ? 0.01 : -0.01), 0, 0, Math.PI / 2); });
      // the panel: knobs (a skirt and a pointer each), buttons with their LEDs, the display
      for (var kn = 0; kn < 9; kn++) { var kx = -0.48 + kn * 0.075; mesh(body, cyl(0.011, 0.013, 0.018, 8), 'kbBody', kx, 0.058, 0.1); mesh(body, cyl(0.0145, 0.0145, 0.003, 10, true), 'nickel', kx, 0.052, 0.1); mesh(body, rbox(0.002, 0.004, 0.01, 0, 0), 'paintWhite', kx, 0.068, 0.106); }
      for (var bt = 0; bt < 6; bt++) { mesh(body, rbox(0.022, 0.008, 0.014, 0.003, 1), 'plasticWhite', 0.22 + bt * 0.032, 0.052, 0.05); mesh(body, rbox(0.005, 0.003, 0.005, 0, 0), std('kbLed', { color: 0x200404, emissive: 0xff3020, emissiveIntensity: 1.4 }), 0.22 + bt * 0.032, 0.054, 0.068); }
      mesh(body, rbox(0.16, 0.004, 0.05, 0.001, 1), std('kbScreen', { color: 0x050b0c, emissive: 0x2ad0c0, emissiveIntensity: 0.8, roughness: 0.2 }), 0.3, 0.051, 0.12);
      decal(body, 0.22, 0.04, words(kb[2], i ? '#d8d8d8' : '#f4f1ea', null, FONT_BOLD, { wear: false }), -0.5, 0.051, 0.16, -Math.PI / 2, 0, 0, { res: 400 });
    });
    mesh(g, cyl(0.17, 0.17, 0.06, 18), 'vinyl', 0, y + 0.5, -0.55); mesh(g, cyl(0.02, 0.02, 0.45, 8), 'chrome', 0, y + 0.24, -0.55);
    // a laptop on a little stand, its screen lit
    var lp = grp(g, 'laptop', 0.82, y + 0.95, 0.15, Math.PI + 0.3);                              // its screen to the player
    mesh(lp, rbox(0.34, 0.02, 0.24, 0.006, 1), 'alu', 0, 0, 0);
    var scr = decalMat(0.33, 0.21, function (c, W, H) { c.fillStyle = '#10131c'; c.fillRect(0, 0, W, H); for (var i = 0; i < 6; i++) { c.fillStyle = pick(['#2a5db0', '#e2731c', '#2f9e4a', '#9a40c0']); c.fillRect(8, 8 + i * 14, rr(40, W - 16), 9); } }, { basic: true, opaque: true, res: 400 });
    var sm = mesh(lp, plane(0.33, 0.21), scr, 0, 0.11, -0.12, -0.25); sm.userData.lamp = true;
    mesh(lp, rbox(0.34, 0.22, 0.01, 0.006, 1), 'alu', 0, 0.11, -0.127, -0.25);
    mesh(g, tube([[0, y + 0.95, -0.1], [0.2, y + 0.4, -0.3], [0.5, y + 0.02, -0.5], [1.4, 0.01, -0.9]], 0.007, 5, 12), 'cable');
    // the player's side: sustain and volume pedals and their leads, the stand's tier arms, a mug, the set list on the top keyboard, nosing tape
    mesh(g, rbox(0.08, 0.03, 0.16, 0.008, 1), 'paintBlack', -0.12, y + 0.015, -0.3, 0.08); mesh(g, rbox(0.1, 0.05, 0.22, 0.01, 1), 'paintBlack', 0.15, y + 0.025, -0.32, 0.15);
    mesh(g, tube([[-0.12, y + 0.02, -0.22], [-0.1, y + 0.01, 0.0], [-0.2, y + 0.6, 0.02], [-0.3, y + 0.92, 0.05]], 0.004, 4, 10), 'cable');
    mesh(g, tube([[0.15, y + 0.03, -0.2], [0.2, y + 0.01, 0.05], [0.3, y + 0.7, 0.0], [0.35, y + 1.1, -0.2]], 0.004, 4, 10), 'cable');
    [-0.35, 0.35].forEach(function (sx) { mesh(g, barGeo([sx, y + 0.85, 0.0], [sx, y + 1.08, 0.22], 0.012, 6), 'paintBlack'); mesh(g, rbox(0.06, 0.03, 0.42, 0.01, 1), 'rubberBlack', sx, y + 0.9, 0.0); });
    mesh(g, cyl(0.04, 0.036, 0.09, 12), 'plasticWhite', -0.72, y + 1.075, 0.02); mesh(g, torus(0.025, 0.007, 5, 10, Math.PI), 'plasticWhite', -0.765, y + 1.075, 0.02, 0, 0, Math.PI / 2);
    decal(g, 0.2, 0.26, function (x, w, h) { x.fillStyle = '#fbfbf6'; x.fillRect(0, 0, w, h); x.fillStyle = '#111'; x.font = 'bold ' + Math.round(h * 0.075) + 'px ' + FONT_BOLD; ['KEYS', '1 OVERTURE - PATCH 12', '2 THUNDERHEAD - 07', '3 POWER PLAY - 31', '4 ZAMBONI - ORGAN', '5 STAGE FRIGHT - PNO'].forEach(function (l, j) { x.fillText(l, w * 0.06, h * (0.12 + j * 0.14)); }); wear(x, w, h, 0.6); }, 0.45, y + 1.185, 0.27, -Math.PI / 2 - 0.25, 0, Math.PI + 0.1, { opaque: true, res: 500 });
    mesh(g, rbox(1.82, 0.015, 0.025, 0.004, 1), 'paintWhite', 0, 0.295, 0.6);
    blob(g, 1.8, 1.2, 0, 0, 0, 0, 0.8);
    if (x < 0) wRoute(id, mm('7:50'), [[94.4, 6.2], [94.4, 10.55], [89.0, 10.55], [89.0, 8.31], [80.4, 8.31]], { speed: 0.75, who: ['deck-1', 'deck-2', 'snd-a2'], how: 'rolled on from its store beyond the stage-right stair hole, round the hole\'s upstage end, played in once in place' });
    else arrive(id, from, lane, [x, 0, -2.6], mm('8:00'), 55, ['deck-1', 'deck-2', 'snd-a2'], 'rolled on from the wing, played in once in place');
  }
  keysRig('keys-sr', -3.4, [-12.3, 0, -2.6], [[-6.5, 0, -2.6]]);
  keysRig('keys-sl', 3.4, [13.0, 0, -2.4], [[7.0, 0, -2.4]]);

  /* ---- THE VIDEO WALL (the look of the set, 2026-12-20, the owner: "a big LED video wall behind the band in Act Two showing
     moving graphics for each song (snow, northern lights, a train, fire), in time with the beat"). One picture, drawn by a shader
     in the wall's own metres, shown by the big wall upstage of everything (13.2 x 7 m, flown in during the interval) and through
     the two towers' faces where they stand in front of it. Its pixels are real: up close a grid of emitters in a black louvre
     with the cabinets' seams every half metre; far off they average (no moire). A look per song of Act Two, chosen by the
     song's id (VIDEO.looks); each song cross-fades from the one before over its first seconds; the beat (the page's own grid)
     drives gusts, pulses, bolts and flames. Pure functions of the song's own clock and beat (api.setVideo): a seek lands it.
     Its level is the lamp's (the lighting's LED level); the colour never passes 0.9 (the page's headroom pass: nothing clips).
     No lettering on it at all. Looks: 0 snow, 1 northern lights, 2 the night train, 3 fire, 4 storm and lightning, 5 the duel
     (fire against ice), 6 between songs (dim aurora under a slow snowflake). */
  var VIDEO = { W: 13.2, H: 7.0, y0: 0.6, z: -7.25, pitch: 0.03,
    looks: { 'und-10': 1, 'und-11': 0, 'und-12': 3, 'und-13': 2, 'und-14': 4, 'und-15': 4, 'und-16': 5, 'und-17': 1, 'und-18': 0, 'und-19': 3 },
    order: ['und-10', 'und-11', 'und-12', 'und-13', 'und-14', 'und-15', 'und-16', 'und-17', 'und-18', 'und-19'], fade: 2.5, info: null };
  var LEDU = { uTime: { value: 0 }, uBeat: { value: 0 }, uOn: { value: 0 }, uLookA: { value: 6 }, uLookB: { value: 6 }, uMix: { value: 1 }, uPitch: { value: VIDEO.pitch }, uWall: { value: new THREE.Vector2(VIDEO.W, VIDEO.H) } };
  var LED_VS = 'uniform vec2 uOrigin; uniform vec2 uSize; varying vec2 vP;\nvoid main() { vP = uOrigin + uv * uSize; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
  var LED_FS = [
    'uniform float uTime, uBeat, uOn, uLookA, uLookB, uMix, uPitch, uLevel; uniform vec2 uWall; varying vec2 vP;',
    'float h21(vec2 p) { p = fract(p * vec2(233.34, 851.73)); p += dot(p, p + 23.45); return fract(p.x * p.y); }',
    'float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }',
    'float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * n2(p); p = p * 2.03 + vec2(3.1, 1.7); a *= 0.5; } return s; }',
    'float beatK() { return uOn * exp(-fract(max(uBeat, 0.0)) * 4.0); }',
    'float stars(vec2 p, float t) { vec2 g = floor(p * 5.0); float r = h21(g); vec2 f = fract(p * 5.0) - 0.5 - (vec2(h21(g + 7.1), h21(g + 3.3)) - 0.5) * 0.6; return step(0.955, r) * smoothstep(0.1, 0.0, length(f)) * (0.55 + 0.45 * sin(t * 2.0 + r * 40.0)); }',
    // snow: a blizzard over dark hills; the beat sends a gust through it
    'vec3 lookSnow(vec2 p, float t) { vec2 q = p / uWall; vec3 c = mix(vec3(0.03, 0.07, 0.2), vec3(0.0, 0.01, 0.05), q.y);',
    '  float hill = 0.16 + 0.06 * sin(p.x * 0.45 + 1.0) + 0.03 * sin(p.x * 1.3); c = mix(c, vec3(0.16, 0.19, 0.27) * (0.7 + 0.3 * n2(p * 2.0)), smoothstep(hill + 0.004, hill - 0.004, q.y));',
    '  float gust = 1.0 + 2.0 * beatK();',
    '  for (int L = 0; L < 3; L++) { float fl = float(L), sc = 1.2 + fl * 1.1;',
    '    vec2 g = vec2(p.x * sc + t * (0.5 + 0.35 * fl) * gust + sin(t * 0.6 + fl + p.y * 0.4) * 0.5, p.y * sc + t * (1.0 + 0.6 * fl) * sc * 0.5);',
    '    vec2 id = floor(g), f = fract(g) - 0.5 - (vec2(h21(id + fl), h21(id + fl + 9.0)) - 0.5) * 0.6;',
    '    c += vec3(0.85, 0.9, 1.0) * step(0.45, h21(id + 4.0 + fl)) * smoothstep(0.13 - fl * 0.025, 0.0, length(f)) * (0.55 + 0.25 * fl); }',
    '  return c; }',
    // the northern lights: curtains hanging from a bright lower hem, green to violet, rays drifting; stars; a treeline
    'vec3 lookAurora(vec2 p, float t) { vec2 q = p / uWall; vec3 c = mix(vec3(0.0, 0.03, 0.07), vec3(0.01, 0.0, 0.05), q.y) + vec3(stars(p, t)) * 0.7; float e = beatK();',
    '  for (int i = 0; i < 3; i++) { float fi = float(i);',
    '    float y0 = 0.6 + 0.09 * fi + 0.1 * (fbm(vec2(p.x * 0.11 + t * 0.025 * (1.0 + fi), fi * 3.7)) - 0.5) * 2.0 + 0.04 * sin(p.x * 0.35 + t * 0.2 + fi);',
    '    float d = q.y - y0, curtain = smoothstep(-0.015, 0.01, d) * exp(-max(d, 0.0) * (7.0 - fi * 1.5));',
    '    float rays = 0.35 + 0.65 * n2(vec2(p.x * 2.6 + t * (0.3 + 0.2 * fi), fi * 5.0)) * (0.6 + 0.4 * n2(vec2(p.x * 0.7 - t * 0.2, fi)));',
    '    vec3 col = mix(vec3(0.12, 0.9, 0.45), vec3(0.55, 0.2, 0.85), clamp(d * 4.0 + fi * 0.25, 0.0, 1.0));',
    '    c += col * curtain * rays * (0.55 + 0.35 * e) * (1.0 - 0.25 * fi); }',
    '  float tree = 0.08 + 0.03 * n2(vec2(p.x * 2.0, 0.0)) + 0.06 * max(0.0, 1.0 - abs(fract(p.x * 1.3) * 2.0 - 1.0) * 2.2) * step(0.35, h21(vec2(floor(p.x * 1.3), 2.0)));',
    '  return mix(vec3(0.0, 0.01, 0.015), c, smoothstep(tree - 0.003, tree + 0.003, q.y)); }',
    // the night train: a moonlit prairie, a train of lit carriages crossing behind its headlight; the windows flare on the beat
    'vec3 lookTrain(vec2 p, float t) { vec2 q = p / uWall; vec3 c = mix(vec3(0.05, 0.08, 0.22), vec3(0.0, 0.0, 0.05), q.y) + vec3(stars(p, t)) * 0.5; float e = beatK();',
    '  vec2 mp = vec2(uWall.x * 0.8, uWall.y * 0.8); float md = length(p - mp); c += vec3(0.85, 0.85, 0.75) * smoothstep(0.45, 0.41, md) * (0.75 + 0.25 * n2(p * 6.0)) + vec3(0.2, 0.22, 0.3) * exp(-md * 1.1) * 0.4;',
    '  float hill = 0.3 + 0.05 * sin(p.x * 0.3 + 2.0) + 0.03 * n2(vec2(p.x * 0.9, 0.0)); if (q.y < hill) c = vec3(0.03, 0.04, 0.08);',
    '  float rail = 1.62; if (p.y < rail) c = mix(vec3(0.14, 0.16, 0.24), vec3(0.05, 0.06, 0.11), clamp((rail - p.y) / rail, 0.0, 1.0)) * (0.85 + 0.15 * n2(p * 3.0));',
    '  float Lt = 17.0, head = mod(t * 2.6, uWall.x + Lt + 6.0) - 3.0, u = head - p.x, y = p.y - rail;',
    '  c += vec3(1.0, 0.92, 0.7) * 0.5 * exp(-length(vec2(max(p.x - head, 0.0) * 0.25, (y - 0.45) * 2.0))) * step(head, p.x + 30.0) * step(-0.2, p.x - head);',
    '  if (u > 0.0 && u < Lt && y > 0.05 && y < 1.15) { float car = u < 3.0 ? -1.0 : floor((u - 3.0) / 2.8), cu = u < 3.0 ? u : mod(u - 3.0, 2.8);',
    '    vec3 b = vec3(0.03, 0.03, 0.05); if (cu > 2.65) b = vec3(0.0);',
    '    if (car >= 0.0 && cu > 0.25 && cu < 2.45 && y > 0.5 && y < 0.82 && fract(cu / 0.42) < 0.72) b = vec3(1.0, 0.72, 0.32) * (0.55 + 0.35 * e) * (0.8 + 0.2 * h21(vec2(car, floor(cu / 0.42))));',
    '    if (car < 0.0 && y > 0.95) b = vec3(0.0); if (car < 0.0 && u < 0.25 && y > 0.3 && y < 0.55) b = vec3(1.0, 0.95, 0.8);',
    '    c = b; }',
    '  if (y < 0.06 && y > 0.0) c = vec3(0.25, 0.25, 0.3) * (0.6 + 0.4 * step(0.5, fract(p.x * 2.0)));',
    '  return c; }',
    // fire: a wall of flame from the floor, pumped up by every beat, embers rising
    'vec3 lookFire(vec2 p, float t) { vec2 q = p / uWall; float e = beatK();',
    '  float n = fbm(vec2(p.x * 0.9, p.y * 0.5 - t * 1.6)), m = fbm(vec2(p.x * 2.2 + 5.0, p.y * 1.1 - t * 2.6));',
    '  float heat = clamp(n * 1.35 + m * 0.65 - q.y * (1.1 - 0.35 * e) - 0.18, 0.0, 1.0), tongue = smoothstep(0.28, 0.5, heat);',
    '  vec3 c = (vec3(0.95, 0.32, 0.05) * tongue + vec3(0.05, 0.4, 0.15) * smoothstep(0.5, 0.8, heat) + vec3(0.0, 0.15, 0.25) * smoothstep(0.75, 1.0, heat)) * (0.85 + 0.3 * e);',
    '  c = mix(vec3(0.06, 0.005, 0.0) * (1.0 - q.y), c, tongue);',
    '  vec2 g = vec2(p.x * 3.0, p.y * 3.0 - t * 4.0); vec2 id = floor(g); vec2 f = fract(g) - 0.5 - (vec2(h21(id), h21(id + 5.0)) - 0.5) * 0.7;',
    '  c += vec3(1.0, 0.6, 0.2) * step(0.93, h21(id + 1.7)) * smoothstep(0.08, 0.0, length(f)) * (1.0 - q.y) * 0.9;',
    '  return min(c, vec3(1.0, 0.85, 0.6)); }',
    // the storm: rolling cloud, and a bolt on the bar and on the and-of-two, the clouds lit by it (never full white)
    'vec3 lookStorm(vec2 p, float t) { vec2 q = p / uWall; float cl = fbm(p * 0.22 + vec2(t * 0.06, 0.0)); vec3 c = vec3(0.02, 0.025, 0.06) + cl * vec3(0.09, 0.1, 0.17);',
    '  float bar = floor(uBeat / 4.0), ib = uBeat - bar * 4.0, half_ = step(2.5, ib), since = ib - 2.5 * half_, flash = uOn * exp(-since * 5.5) * step(0.0, uBeat);',
    '  float seed = bar * 2.0 + half_, bx = (0.15 + 0.7 * h21(vec2(seed, 1.0))) * uWall.x, yy = uWall.y - p.y;',
    '  float px = bx + (n2(vec2(yy * 0.9, seed)) - 0.5) * 2.4 + (n2(vec2(yy * 3.7, seed + 3.0)) - 0.5) * 0.6, d = abs(p.x - px), len = uWall.y * (0.55 + 0.45 * h21(vec2(seed, 5.0)));',
    '  float on = step(yy, len), bolt = smoothstep(0.07, 0.0, d) * on, glow = exp(-d * 1.6) * on;',
    '  c += vec3(0.72, 0.78, 1.0) * (bolt * 0.95 + glow * 0.3) * flash + vec3(0.3, 0.3, 0.5) * cl * flash * 0.7;',
    '  return c; }',
    'vec3 lookIdle(vec2 p, float t) { vec3 c = lookAurora(p, t * 0.5) * 0.55;',
    '  return mix(c, lookSnow(p, t * 0.5) * 0.5, 0.3); }',
    'vec3 look(float k, vec2 p, float t) {',
    '  vec3 r = vec3(0.0);',
    '  if (k < 0.5) r = lookSnow(p, t); else if (k < 1.5) r = lookAurora(p, t); else if (k < 2.5) r = lookTrain(p, t); else if (k < 3.5) r = lookFire(p, t); else if (k < 4.5) r = lookStorm(p, t);',
    '  else if (k < 5.5) { float sx = uWall.x * 0.5 + sin(p.y * 0.8 + t * 1.2) * 0.5 + sin(t * 0.37) * 1.2; vec3 a = lookFire(p, t), b = lookSnow(p, t) * vec3(0.8, 1.0, 1.3); float w = smoothstep(-0.25, 0.25, p.x - sx); r = mix(a, b, w) + vec3(0.6, 0.5, 0.9) * exp(-abs(p.x - sx) * 6.0) * (0.3 + 0.4 * beatK()); }',
    '  else r = lookIdle(p, t);',
    '  return r; }',
    'void main() {',
    '  vec2 cell = vP / uPitch; float w = max(fwidth(cell.x), fwidth(cell.y));',
    '  vec2 ps = mix((floor(cell) + 0.5) * uPitch, vP, smoothstep(0.45, 1.0, w));          // a pixel shows one colour; far off, the picture itself',
    '  vec3 c = look(uLookA, ps, uTime); if (uMix < 0.999) c = mix(look(uLookB, ps, uTime), c, uMix);',
    '  vec2 f = fract(cell) - 0.5; float em = smoothstep(0.44, 0.3, max(abs(f.x), abs(f.y)));      // the emitter in its louvre',
    '  float mk = mix(em, 0.78, smoothstep(0.15, 0.5, w));',
    '  vec2 cf = abs(fract(vP / 0.5 + 0.5) - 0.5); float sw = fwidth(vP.x / 0.5); float seam = (1.0 - smoothstep(0.0, max(0.004, sw), min(cf.x, cf.y))) * (1.0 - smoothstep(0.02, 0.06, sw) * 0.7);',
    '  c = c * mk * (1.0 - 0.45 * seam) * uLevel * mix(0.55, 1.0, uOn) * 2.3 + vec3(0.012, 0.012, 0.014) * (1.0 - seam * 0.5);',
    '  gl_FragColor = vec4(min(c, vec3(0.9)), 1.0);',
    '#include <tonemapping_fragment>',
    '#include <colorspace_fragment>',
    '}'].join('\n');
  function ledMat(origin, size) {
    var m = new THREE.ShaderMaterial({ uniforms: Object.assign({ uOrigin: { value: new THREE.Vector2(origin[0], origin[1]) }, uSize: { value: new THREE.Vector2(size[0], size[1]) }, uLevel: { value: 1 } }, LEDU),
      vertexShader: LED_VS, fragmentShader: LED_FS });
    m.name = 'understudy: video wall';
    // what the lighting engine's pools see when they land on it (it takes a material's colour as the surface's albedo; a shader has
    // none, so a wash lit the screen like a white flat): an LED face is near black. A fresh colour each read: nothing can tint it.
    Object.defineProperty(m, 'color', { get: function () { return new THREE.Color(0x0b0b0d); }, configurable: true });
    return keep(m);
  }
  // the picture now: o = { id, t, beat, bps } while a song of Act Two plays, { t } otherwise (the show's clock), null (no show)
  api.setVideo = function (o) { VIDEO.info = o || null; videoPose(); return api; };
  function videoPose() {
    var o = VIDEO.info, U = LEDU;
    if (o && o.id && VIDEO.looks[o.id] !== undefined) {
      var i = VIDEO.order.indexOf(o.id), prev = i > 0 ? VIDEO.looks[VIDEO.order[i - 1]] : 6;
      U.uLookA.value = VIDEO.looks[o.id]; U.uLookB.value = prev; U.uMix.value = smooth(Math.max(0, o.t) / VIDEO.fade);
      U.uTime.value = Math.max(0, o.t) + i * 37.3; U.uBeat.value = o.beat || 0; U.uOn.value = o.t >= 0 ? 1 : 0;
    } else { U.uLookA.value = 6; U.uMix.value = 1; U.uOn.value = 0; U.uBeat.value = 0; U.uTime.value = o && isFinite(o.t) ? o.t : spinT; }
  }
  var spinT = 0;
  // the show's clock (s) for what moves with no timeline of its own (the banner's ripples), null with the show off (its own time then)
  api.setShowTime = function (t) { VIDEO.showT = (t === null || t === undefined || !isFinite(t)) ? null : +t; return api; };
  onTick(function (dt) { spinT += dt; if (!VIDEO.info) videoPose(); if (api.bannerCloth) api.bannerCloth.uCt.value = VIDEO.showT !== null && VIDEO.showT !== undefined ? VIDEO.showT : spinT; });
  // ---- the LED towers either side of the amplifier wall: windows on the video wall's picture
  function ledTower(id, x) {
    var pc = piece(id, null, P(x, 0, -6.35)), g = pc.group;
    var W = 2.0, H = 4.6;
    mesh(g, rbox(W + 0.1, H + 0.1, 0.16, 0.02, 1), 'paintBlack', 0, 0.45 + H / 2, -0.05);
    // (the look of the set, 2026-12-20) its face is a window on the video wall's picture where it stands (the same shader: one
    // picture across wall and towers, its own pixels and cabinet seams); no canvas redrawn and uploaded every frame any more
    var m = ledMat([x - W / 2 + VIDEO.W / 2, 0.45 - VIDEO.y0], [W, H]);
    var face = mesh(g, plane(W, H), m, 0, 0.45 + H / 2, 0.035); face.userData.lamp = true; face.castShadow = false;
    // its base: two road cases it stands on; the flying bar on top
    roadCase(g, 0.9, 0.34, 0.6, { name: 'base', stencil: 'LED 1-8', casters: false, label: 'VIDEO', tape: '#9a40c0' }).position.set(-0.5, 0, 0);
    roadCase(g, 0.9, 0.34, 0.6, { name: 'base', stencil: 'LED 9-16', casters: false, label: 'VIDEO', tape: '#9a40c0' }).position.set(0.5, 0, 0);
    mesh(g, rbox(W + 0.3, 0.1, 0.1, 0.02, 1), 'alu', 0, 0.5 + H + 0.05, 0);
    [-0.8, 0.8].forEach(function (lx) { mesh(g, cyl(0.005, 0.005, 14, 4, true), 'blackSteel', lx, 0.55 + H + 7, 0); });
    var e = lamp(id, g, { mesh: face, kind: 'video', color: 0xffffff, level: 1, extra: function (c_, k) { m.uniforms.uLevel.value = Math.min(1.2, k); } });
    arrive(id, [x, FLY, -6.35], [], [x, 0, -6.35], mm('7:30') + (x > 0 ? 20 : 0), 70, ['fly-1', 'fly-2'], 'flown in on its bar and set down on its cases');
  }
  ledTower('led-sr', -5.9); ledTower('led-sl', 5.9);
  // ---- the video wall itself: cabinets on a flown frame upstage of the towers, its flying bar and lines, the looms down its back
  (function () {
    var pc = piece('led-wall', null, P(0, VIDEO.y0, VIDEO.z)), g = pc.group, W = VIDEO.W, H = VIDEO.H;
    mesh(g, rbox(W + 0.16, H + 0.16, 0.14, 0.02, 1), 'blackSteel', 0, H / 2, -0.08);
    var m = ledMat([0, 0], [W, H]), face = mesh(g, plane(W, H), m, 0, H / 2, 0.0); face.userData.lamp = true; face.castShadow = false; face.name = 'video wall';
    mesh(g, rbox(W + 0.5, 0.12, 0.12, 0.02, 1), 'alu', 0, H + 0.16, -0.06);                                  // the flying bar
    [-6.0, -2.0, 2.0, 6.0].forEach(function (lx) { mesh(g, cyl(0.006, 0.006, 14, 4, true), 'blackSteel', lx, H + 7.2, -0.06); mesh(g, rbox(0.14, 0.2, 0.12, 0.02, 1), 'paintBlack', lx, H + 0.32, -0.06); });   // lines and their hoists
    for (var cx = -6; cx <= 6; cx += 2) mesh(g, tube([[cx, H + 0.05, -0.16], [cx + 0.1, H * 0.6, -0.2], [cx + 0.05, 0.2, -0.18], [cx + 0.3, -0.2, -0.25]], 0.012, 5, 10), 'cable');   // the looms down its back
    lamp('led-wall', g, { mesh: face, kind: 'video', color: 0xffffff, level: 1, extra: function (c_, k) { m.uniforms.uLevel.value = Math.min(1.2, k); } });
    arrive('led-wall', [0, FLY, VIDEO.z], [], [0, VIDEO.y0, VIDEO.z], mm('6:40'), 80, ['fly-1', 'fly-2'], 'flown in on its bar, first of the video: the towers stand in front of it');
  })();
  videoPose();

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
    var xs = bulbString('xmas-truss', J, [[-6.3, 1.68, 1.25], [-4.26, 1.1, 2.32], [-2.2, 0.52, 3.4], [-0.1, 0.48, 3.7], [2.0, 0.48, 4.0]], 60, { channel: 113, colors: [0xff3030, 0x30ff50, 0x3080ff, 0xffd040, 0xff60e0] });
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
    mesh(c, rbox(0.38, 0.035, 0.38, 0.015, 2), 'vinyl', 0, 0.49, 0.01);                                       // its cushion
    mesh(c, torus(0.2, 0.006, 4, 20), 'chrome', 0, 0.18, 0, Math.PI / 2);                                     // the leg ring
    mesh(c, rbox(0.4, 0.05, 0.022, 0.01, 1), 'woodDark', 0, 0.62, -0.215, -0.12);                             // a lower back rail
    return c;
  }
  function musicStand(parent, x, z, ry) {
    var s = grp(parent, 'stand', x, 0, z, ry);
    for (var i = 0; i < 3; i++) { var a = i * 2.094; mesh(s, barGeo([0, 0.3, 0], [Math.cos(a) * 0.25, 0, Math.sin(a) * 0.25], 0.007, 5), 'paintBlack'); }
    mesh(s, cyl(0.01, 0.01, 0.95, 6), 'paintBlack', 0, 0.6, 0); mesh(s, cyl(0.016, 0.016, 0.05, 8), 'blackSteel', 0, 0.62, 0);
    mesh(s, rbox(0.5, 0.34, 0.01, 0.005, 1), 'paintBlack', 0, 1.15, 0.03, -0.45);
    mesh(s, rbox(0.5, 0.012, 0.04, 0.004, 1), 'paintBlack', 0, 1.005, 0.08, -0.45);                          // the ledge
    decal(s, 0.42, 0.3, MUSIC_SHEET, 0, 1.165, 0.046, -0.45, 0, rr(-0.03, 0.03), { opaque: true, res: 300 });
    mesh(s, cyl(0.006, 0.006, 0.16, 5), 'chrome', 0.18, 1.38, 0.0, 0.5, 0, 0); mesh(s, rbox(0.1, 0.025, 0.03, 0.008, 1), 'paintBlack', 0.18, 1.45, 0.05, 0.9);   // a clip-on stand light
    return s;
  }
  // printed parts (one painting shared by every stand): staves, notes, a pencilled breath mark, a coffee ring
  function MUSIC_SHEET(x, w, h) {
    x.fillStyle = '#f7f4ea'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(20,20,22,0.8)'; x.lineWidth = 0.6; x.fillStyle = 'rgba(20,20,22,0.85)';
    for (var st = 0; st < 8; st++) { var y0 = h * 0.1 + st * h * 0.105; for (var l = 0; l < 5; l++) { x.beginPath(); x.moveTo(w * 0.05, y0 + l * 2); x.lineTo(w * 0.95, y0 + l * 2); x.stroke(); }
      for (var n = 0; n < 14; n++) { x.beginPath(); x.ellipse(w * (0.12 + n * 0.06), y0 + rr(-2, 9), 1.6, 1.2, -0.4, 0, 7); x.fill(); x.fillRect(w * (0.12 + n * 0.06) + 1.2, y0 - 6 + rr(0, 4), 0.6, 7); } }
    x.fillStyle = 'rgba(20,20,22,0.85)'; x.font = 'bold ' + Math.round(h * 0.05) + 'px Georgia, serif'; x.fillText('ZAMBONI BLUES — Vln II', w * 0.06, h * 0.06);
    x.strokeStyle = 'rgba(120,80,40,0.25)'; x.lineWidth = 2; x.beginPath(); x.arc(w * 0.8, h * 0.8, w * 0.07, 0, 7); x.stroke();
  }
  function cello(parent, x, y, z, rz, ry) {
    var c = grp(parent, 'cello', x, y, z, ry || 0); c.rotation.z = rz || 0;
    var body = extrude('celloBody', (function () { var pts = []; for (var i = 0; i <= 40; i++) { var a = i / 40 * Math.PI * 2, r = 0.22 + 0.06 * Math.cos(2 * a) + 0.03 * Math.cos(a); pts.push([Math.sin(a) * r * 0.95, Math.cos(a) * 0.38 + 0.06 * Math.cos(a) * Math.cos(2 * a)]); } return pts; })(), 0.12, 0.02);
    mesh(c, body, std('varnish', { color: 0x7a3a14, roughness: 0.18, metalness: 0.05, envMapIntensity: 1.2 }), 0, 0.42, 0);
    mesh(c, rbox(0.05, 0.6, 0.04, 0.01, 1), 'paintBlack', 0, 1.05, 0.03);
    mesh(c, cyl(0.008, 0.008, 0.35, 6), 'chrome', 0, 0.02, 0);
    // its scroll and pegs, the bridge, tailpiece, four strings and the f-holes; the bow on the floor beside it
    mesh(c, torus(0.035, 0.014, 6, 12), 'varnish', 0, 1.42, 0.03, 0, Math.PI / 2, 0); mesh(c, rbox(0.04, 0.12, 0.05, 0.01, 1), 'varnish', 0, 1.33, 0.03);
    for (var pg = 0; pg < 4; pg++) mesh(c, cyl(0.006, 0.006, 0.09, 5), 'paintBlack', 0, 1.3 + (pg % 2) * 0.04, 0.03, 0, 0, Math.PI / 2);
    mesh(c, rbox(0.09, 0.05, 0.008, 0.002, 1), 'woodBrown', 0, 0.4, 0.075); mesh(c, rbox(0.07, 0.2, 0.01, 0.01, 1), 'paintBlack', 0, 0.2, 0.072);
    for (var sg = 0; sg < 4; sg++) mesh(c, cyl(0.0012, 0.0012, 1.08, 3, true), 'chrome', -0.018 + sg * 0.012, 0.82, 0.082);
    [-1, 1].forEach(function (s) { mesh(c, rbox(0.008, 0.1, 0.004, 0.003, 1), 'black', s * 0.07, 0.42, 0.07, 0, 0, s * 0.12); });
    return c;
  }
  // a pedal timpani: a copper kettle on a tripod base, chrome rim and tuning rods, the pedal; its felt sticks on the head
  function timpani(parent, x, z, r) {
    var t = grp(parent, 'timpani', x, 0, z);
    mesh(t, lathe('kettle' + r, [[0.0, 0.3], [r * 0.35, 0.32], [r * 0.75, 0.42], [r * 0.95, 0.58], [r, 0.72], [r * 1.02, 0.78]], 24), 'brass', 0, 0, 0);
    mesh(t, cyl(r + 0.01, r + 0.01, 0.002, 24), 'drumHead', 0, 0.785, 0); mesh(t, torus(r + 0.012, 0.012, 6, 28), 'chrome', 0, 0.785, 0, Math.PI / 2);
    for (var i = 0; i < 6; i++) { var a = i / 6 * Math.PI * 2; mesh(t, barGeo([Math.cos(a) * (r + 0.02), 0.78, Math.sin(a) * (r + 0.02)], [Math.cos(a) * r * 0.85, 0.36, Math.sin(a) * r * 0.85], 0.006, 5), 'chrome'); }
    for (i = 0; i < 3; i++) { var b = i / 3 * Math.PI * 2 + 0.5; mesh(t, barGeo([Math.cos(b) * 0.1, 0.3, Math.sin(b) * 0.1], [Math.cos(b) * r * 0.8, 0.03, Math.sin(b) * r * 0.8], 0.016, 6), 'blackSteel'); mesh(t, cyl(0.03, 0.03, 0.03, 10), 'rubberBlack', Math.cos(b) * r * 0.8, 0.03, Math.sin(b) * r * 0.8, 0, 0, Math.PI / 2); }
    mesh(t, rbox(0.12, 0.02, 0.24, 0.006, 1), 'blackSteel', 0, 0.05, r * 0.7, 0.2);
    [-0.04, 0.04].forEach(function (sx) { mesh(t, cyl(0.006, 0.006, 0.36, 5), 'woodBrown', sx, 0.795, 0.05, Math.PI / 2, 0.3, 0); mesh(t, sph(0.02, 8, 6), 'paintWhite', sx + 0.05, 0.795, -0.12); });
    return t;
  }
  [['strings-sl', 6.9, 1], ['strings-sr', -6.9, -1]].forEach(function (s) {
    var pc = piece(s[0], null, P(s[1], 0, -1.9)), g = pc.group;
    var ang = s[2] > 0 ? -0.5 : 0.5;
    [[-1.0, 0.4], [0, 0.0], [1.0, -0.3]].forEach(function (p, i) { var cx = p[0] * s[2]; chair(g, cx, p[1], ang + Math.PI); musicStand(g, cx - 0.25 * s[2], p[1] + 0.55, ang + Math.PI); });
    if (s[2] > 0) cello(g, 1.4, 0.13, 0.6, Math.PI / 2 - 0.1, 0.4); else roadCase(g, 0.75, 0.22, 0.3, { name: 'violin case', stencil: 'VIOLIN 2', casters: false, label: 'BACKLINE', tape: '#e2b21c' }).position.set(-1.4, 0, 0.6);
    if (s[2] > 0) {                                    // a theatre wind machine on its floor stand: a caged fan as big as a door, its cable
      var wm = grp(g, 'wind machine', 1.95, 0, -0.55, -0.6);
      [-1, 1].forEach(function (sx) { mesh(wm, rbox(0.06, 0.06, 0.7, 0.01, 1), 'paintBlack', sx * 0.35, 0.03, 0); mesh(wm, barGeo([sx * 0.35, 0.05, 0], [sx * 0.42, 0.62, 0], 0.016, 6), 'paintBlack'); mesh(wm, cyl(0.03, 0.03, 0.03, 10), 'rubberBlack', sx * 0.35, 0.015, 0.33, 0, 0, Math.PI / 2); });
      mesh(wm, cyl(0.42, 0.42, 0.22, 24, true), 'paintBlack', 0, 0.68, 0, Math.PI / 2);
      [0.12, 0.24, 0.36, 0.42].forEach(function (rr2) { mesh(wm, torus(rr2, 0.004, 4, 28), 'chrome', 0, 0.68, 0.115); mesh(wm, torus(rr2, 0.004, 4, 28), 'chrome', 0, 0.68, -0.115); });
      for (var sp = 0; sp < 8; sp++) mesh(wm, rbox(0.84, 0.006, 0.006, 0, 0), 'chrome', 0, 0.68, 0.115, 0, 0, sp * Math.PI / 8);
      for (var bl = 0; bl < 4; bl++) mesh(wm, rbox(0.15, 0.32, 0.01, 0.02, 1), 'alu', Math.cos(bl * 1.571) * 0.17, 0.68 + Math.sin(bl * 1.571) * 0.17, 0, 0.35, 0, bl * 1.571 + 1.571);
      mesh(wm, cyl(0.1, 0.1, 0.2, 14), 'steelDark', 0, 0.68, -0.15, Math.PI / 2);
      decal(wm, 0.3, 0.08, words('BLIZZARD 2000', '#e8e2cf', '#111', FONT_BOLD, {}), 0, 0.33, 0.012, 0, 0, 0, { opaque: true, res: 300 });
      mesh(wm, tube([[0, 0.6, -0.26], [0.1, 0.2, -0.4], [0.4, 0.012, -0.6], [1.2, 0.012, -0.5]], 0.008, 5, 12), 'cable');
    } else timpani(g, -1.75, -0.35, 0.36);
    blob(g, 3.0, 1.6, 0, 0, 0.1, 0, 0.5);
    if (s[2] > 0) arrive(s[0], [12.2, 0, 1.0], [[6.9, 0, 1.0]], [s[1], 0, -1.9], mm('10:00'), 60, ['props', 'props-2'], 'chairs and stands carried on and set in an arc');
    else wRoute(s[0], mm('10:20'), [[94.6, 3.9], [94.6, 10.55], [88.5, 10.55], [88.5, 7.61], [83.9, 7.61]], { speed: 0.7, who: ['props', 'props-2'], how: 'carried on from its store beyond the stage-right stair hole and set in an arc' });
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
    // the stand: an A-frame, two front legs to a padded cradle, a back leg up to a rubber neck yoke, a hinge block, rubber feet
    [-1, 1].forEach(function (s) {
      mesh(g, barGeo([s * 0.17, 0.012, 0.16], [s * 0.11, 0.19, 0.06], 0.009, 6), 'paintBlack');
      mesh(g, barGeo([s * 0.11, 0.19, 0.06], [s * 0.11, 0.2, 0.17], 0.009, 6), 'paintBlack');
      mesh(g, cyl(0.016, 0.016, 0.1, 8), 'rubberBlack', s * 0.11, 0.2, 0.12, Math.PI / 2);
      mesh(g, sph(0.016, 6, 4), 'rubberBlack', s * 0.17, 0.012, 0.16);
    });
    mesh(g, barGeo([0, 0.012, -0.26], [0, 0.93, -0.09], 0.009, 6), 'paintBlack'); mesh(g, sph(0.016, 6, 4), 'rubberBlack', 0, 0.012, -0.26);
    mesh(g, rbox(0.06, 0.05, 0.05, 0.01, 1), 'blackSteel', 0, 0.19, 0.04);
    mesh(g, barGeo([0, 0.19, 0.04], [0, 0.19, -0.16], 0.008, 6), 'paintBlack');
    mesh(g, torus(0.034, 0.01, 6, 10, Math.PI), 'rubberBlack', 0, 0.94, -0.09, 0, 0, Math.PI);           // the neck yoke
    var gb = grp(g, 'body', 0, 0.42, 0.04); gb.rotation.x = -0.2;
    // its pickguard, output jack, strap button; a cable from the jack to a pedalboard on the floor in front
    var kb = bass ? 1.12 : 1;
    mesh(gb, extrude('pickguard' + (bass ? 'B' : 'G'), [[-0.12, -0.16], [0.0, -0.2], [0.12, -0.13], [0.11, 0.07], [0.035, 0.17], [-0.045, 0.16], [-0.135, 0.03]].map(function (p) { return [p[0] * kb, p[1] * kb]; }), 0.004, 0.001), bass ? 'paintBlack' : 'plasticWhite', 0, 0, 0.026);
    mesh(gb, cyl(0.011, 0.013, 0.02, 10), 'chrome', 0.15 * kb, -0.17 * kb, 0.0, 0, 0, 0.8);
    mesh(gb, cyl(0.008, 0.008, 0.012, 8), 'chrome', 0, -0.235 * kb, 0, 0, 0, 0);
    if (!bass) {
      mesh(g, tube([[0.17, 0.27, 0.06], [0.25, 0.08, 0.22], [0.15, 0.012, 0.42], [-0.1, 0.012, 0.5], [-0.2, 0.012, 0.55]], 0.0045, 5, 16), 'cable');
      var pb = grp(g, 'pedalboard', -0.42, 0, 0.62, 0.15);
      mesh(pb, rbox(0.62, 0.045, 0.32, 0.01, 1), 'caseABS', 0, 0.0225, 0); mesh(pb, rbox(0.64, 0.012, 0.34, 0.004, 1), 'alu', 0, 0.006, 0);
      ['paintRed', 'paintYellow', 'paintOrange', 'paintWhite'].forEach(function (pm, i) {
        var px = -0.22 + i * 0.145;
        mesh(pb, rbox(0.075, 0.05, 0.12, 0.008, 1), pm, px, 0.07, 0.03); mesh(pb, cyl(0.009, 0.009, 0.014, 8), 'chrome', px, 0.1, 0.07);
        for (var kn = 0; kn < 2; kn++) mesh(pb, cyl(0.007, 0.007, 0.012, 8), 'paintBlack', px - 0.018 + kn * 0.036, 0.1, -0.005);
        if (i < 3) mesh(pb, tube([[px + 0.04, 0.07, -0.02], [px + 0.07, 0.11, -0.04], [px + 0.1, 0.07, -0.02]], 0.004, 4, 6), 'cable');
      });
      mesh(pb, rbox(0.12, 0.035, 0.07, 0.008, 1), 'paintBlack', 0.0, 0.062, -0.11);                     // the power brick
    }
    blob(g, 0.5, 0.5, 0, 0, 0.02, 0, 0.5);
    // (the look of the set, 2026-12-20: "guitars with strings and pickups") a solid colour under a deep clear coat over the body; a
    // maple neck, a rosewood board with nickel frets and pearl dots, a bone nut, humbuckers with their pole pieces in cream rings,
    // a tune-o-matic bridge and stop tailpiece, top-hat knobs, a toggle; six (four) strings from the tailpiece to the tuners
    var lac = phys('gtr ' + colour, { color: colour === 0xb0201a ? 0xff7a66 : colour, roughness: 0.32, metalness: 0.0, clearcoat: 1.0, clearcoatRoughness: 0.04, envMapIntensity: 1.3 }, colour === 0xb0201a ? 'cherry' : null);   // (the red one a cherry stain: the figure shows through)
    mesh(gb, extrude(bass ? 'bassBody2' : 'gtrBody2', guitarOutline(bass), 0.048, 0.01), lac, 0, 0, 0);
    var L = bass ? 0.86 : 0.62, top = (bass ? 0.26 : 0.23);
    mesh(gb, rbox(bass ? 0.05 : 0.046, L, 0.024, 0.008, 1), 'maple', 0, top + L / 2 - 0.08, 0.02);
    mesh(gb, rbox(bass ? 0.045 : 0.042, L - 0.06, 0.004, 0.001, 1), 'rosewood', 0, top + L / 2 - 0.06, 0.034);
    for (var f = 0; f < 16; f++) mesh(gb, rbox(0.044, 0.002, 0.003, 0, 0), 'nickel', 0, top - 0.04 + f * (L - 0.1) / 16 * (1 - f * 0.02), 0.037);
    [2, 4, 6, 8, 11].forEach(function (fd) { mesh(gb, cyl(0.0035, 0.0035, 0.001, 8), 'plasticWhite', 0, top - 0.04 + (fd + 0.5) * (L - 0.1) / 16 * (1 - (fd + 0.5) * 0.02), 0.0365, Math.PI / 2); });   // the dots
    mesh(gb, rbox(0.044, 0.005, 0.006, 0.001, 1), 'plasticWhite', 0, top + L - 0.085, 0.037);                                  // the nut
    var np = bass ? 4 : 6;
    [0.05, -0.07].forEach(function (py) {                                                                                    // humbuckers: two coils of pole pieces, a cream ring
      mesh(gb, rbox(0.085, 0.042, 0.005, 0.004, 1), 'plasticWhite', 0, py, 0.027);
      for (var pp = 0; pp < np * 2; pp++) mesh(gb, cyl(0.0028, 0.0028, 0.004, 4, true), 'chrome', -0.026 + (pp % np) * (0.052 / (np - 1)), py + (pp < np ? 0.008 : -0.008), 0.038, Math.PI / 2);
    });
    mesh(gb, rbox(0.08, 0.008, 0.012, 0.002, 1), 'nickel', 0, -0.115, 0.036); for (var sd = 0; sd < np; sd++) mesh(gb, rbox(0.006, 0.006, 0.006, 0.001, 1), 'nickel', -0.025 + sd * (0.05 / (np - 1)), -0.115, 0.044);   // the bridge, its saddles
    mesh(gb, cyl(0.006, 0.006, 0.085, 10), 'nickel', 0, -0.15, 0.034, 0, 0, Math.PI / 2);                                  // the stop tailpiece
    mesh(gb, cyl(0.003, 0.003, 0.02, 6), 'nickel', -0.12, 0.09, 0.035, Math.PI / 2); mesh(gb, sph(0.005, 6, 4), 'plasticWhite', -0.12, 0.09, 0.046);   // the toggle
    var head = grp(gb, 'head', 0, top + L - 0.06, 0.02); head.rotation.x = -0.25;
    mesh(head, rbox(0.085, 0.17, 0.018, 0.012, 1), 'paintBlack', 0, 0.085, 0);
    for (var t = 0; t < (bass ? 4 : 6); t++) mesh(head, cyl(0.007, 0.007, 0.03, 6), 'chrome', (t % 2 ? 0.05 : -0.05), 0.03 + Math.floor(t / 2) * 0.05, 0.0, 0, 0, Math.PI / 2);
    mesh(gb, rbox(0.075, 0.03, 0.012, 0.004, 1), 'paintBlack', 0, 0.05, 0.03); mesh(gb, rbox(0.075, 0.03, 0.012, 0.004, 1), 'paintBlack', 0, -0.07, 0.03);
    var sy0 = -0.15, sy1 = top + L - 0.085;                                                                               // the strings: tailpiece to nut, over the saddles
    for (var s2 = 0; s2 < np; s2++) mesh(gb, cyl(bass ? 0.0011 : 0.0007 + s2 * 0.0001, bass ? 0.0011 : 0.0007 + s2 * 0.0001, sy1 - sy0, 4, true), 'nickel', -0.02 + s2 * (0.04 / (np - 1)), (sy0 + sy1) / 2, 0.047);
    for (var k = 0; k < 4; k++) { var kx = 0.085 + (k % 2) * 0.032, ky2 = -0.11 - Math.floor(k / 2) * 0.04; mesh(gb, lathe('tophat', [[0.0, 0.0], [0.014, 0.0], [0.014, 0.01], [0.011, 0.012], [0.009, 0.019], [0.0, 0.019]], 12), 'paintBlack', kx, ky2, 0.024, Math.PI / 2); mesh(gb, cyl(0.009, 0.009, 0.0015, 12), 'brass', kx, ky2, 0.0435, Math.PI / 2); }   // top-hat knobs, gold tops
    mesh(gb, tube([[-0.1, -0.22, 0.01], [-0.18, -0.3, 0.06], [-0.05, -0.4, 0.1], [0.12, -0.36, 0.05]], 0.012, 4, 10), 'paintBlack');
    return g;
  }
  // carried on from a wing: along a lane (z), then in to the spot (via x first if given), lifted to a carrying height
  function carry(id, to, side, t0, dur, o) {
    o = o || {};
    var lane = o.lane === undefined ? 1.0 : o.lane, wx = o.wx !== undefined ? o.wx : side > 0 ? 12.8 : -12.2, cy = o.cy === undefined ? 0.6 : o.cy, ry = to[3] || 0;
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
      carry('wedge-' + (i + 1), [wx, 0, 1.2, 180], wx < -2 ? -1 : 1, mm('10:20') + i * 10, 40, { lane: 1.2, cy: 0.4, wx: wx < -2 ? -13.2 : undefined, how: 'carried on by two and set facing the platform' });
      mesh(w, extrude('wedgeProf', [[-0.25, 0], [0.25, 0], [0.25, 0.12], [-0.1, 0.36], [-0.25, 0.36]], 0.6, 0.02), 'paintBlack', 0, 0, 0, 0, Math.PI / 2, 0);
      var gr = mesh(w, rbox(0.56, 0.36, 0.01, 0.005, 1), 'perfGrille', 0, 0.24, 0.07, -0.95);
      mesh(w, tube([[0, 0.05, -0.25], [0.1, 0.01, -0.6], [0.5, 0.01, -1.0]], 0.008, 5, 8), 'cable');
      // its handles, steel corners, the cabinet's stencil, and the set list gaffered to the floor in front of it
      [-1, 1].forEach(function (s) { mesh(w, rbox(0.012, 0.05, 0.14, 0.004, 1), 'chrome', s * 0.305, 0.2, -0.05); mesh(w, rbox(0.02, 0.025, 0.11, 0, 0), 'blackSteel', s * 0.312, 0.185, -0.05);
        [[0.0, 0.25], [0.0, -0.25], [0.36, -0.25]].forEach(function (c) { mesh(w, rbox(0.05, 0.05, 0.05, 0.012, 1), 'chrome', s * 0.29, c[0] + 0.02, c[1] + (c[1] > 0 ? -0.02 : 0.02)); }); });
      decal(w, 0.3, 0.07, words('WEDGE ' + (i + 1) + ' · MIX ' + (i + 3), 'rgba(236,236,228,0.9)', null, FONT_STENCIL, {}), 0, 0.3, -0.252, 0, Math.PI, 0, { res: 400 });
      decal(w, 0.24, 0.32, function (x, ww, hh) { x.fillStyle = '#fbfbf6'; x.fillRect(0, 0, ww, hh); x.fillStyle = '#111'; x.font = 'bold ' + Math.round(hh * 0.075) + 'px ' + FONT_BOLD;
        ['MOOSE ELBOW', '1 OVERTURE', '2 THUNDERHEAD', '3 POWER PLAY', '4 ZAMBONI BLUES', '5 STAGE FRIGHT', '6 ENCORE?'].forEach(function (l, j) { x.fillText(l, ww * 0.08, hh * (0.12 + j * 0.12)); });
        x.fillStyle = 'rgba(17,18,20,0.92)'; x.fillRect(0, 0, ww, hh * 0.06); x.fillRect(0, hh * 0.94, ww, hh * 0.06); wear(x, ww, hh, 0.8); }, rr(-0.1, 0.1), 0.012, 0.45, -Math.PI / 2, 0, Math.PI + rr(-0.15, 0.15), { opaque: true, res: 420 });
      blob(w, 0.7, 0.6, 0, 0, 0, 0, 0.6);
    });
    // pyro pots (black boxes with a nozzle and a fuse lead) along the front of the amp wall
    [[-5.3, -5.65, -1], [-2.0, -1.85, -1], [2.0, 2.0, 1], [5.3, 5.65, 1]].forEach(function (q, i) {
      var id = 'pyro-pot-' + (i + 1), pc = piece(id, null, P(q[0], 0, -3.85)), g = pc.group;
      mesh(g, rbox(0.25, 0.12, 0.25, 0.015, 1), 'paintBlack', 0, 0.06, 0); mesh(g, cyl(0.04, 0.05, 0.05, 10), 'steelDark', 0, 0.14, 0);
      decal(g, 0.2, 0.05, words('PYRO', '#111', '#f2c81c', FONT_BOLD, {}), 0, 0.06, 0.128, 0, 0, 0, { opaque: true });
      // a mortar tube in its steel cage, the firing lead's plug, a warning card and a red flag on a wire
      mesh(g, cyl(0.035, 0.035, 0.16, 12, true), 'steelDark', 0, 0.2, 0); mesh(g, torus(0.036, 0.006, 4, 12), 'chrome', 0, 0.28, 0, Math.PI / 2);
      for (var cg2 = 0; cg2 < 4; cg2++) { var ca = cg2 * Math.PI / 2 + Math.PI / 4; mesh(g, barGeo([Math.cos(ca) * 0.11, 0.12, Math.sin(ca) * 0.11], [Math.cos(ca) * 0.08, 0.34, Math.sin(ca) * 0.08], 0.005, 4), 'paintBlack'); }
      mesh(g, torus(0.08, 0.005, 4, 16), 'paintBlack', 0, 0.34, 0, Math.PI / 2);
      decal(g, 0.18, 0.1, words('DANGER · 1.4G\nEXPLOSIVE · KEEP 3 M', '#fff', '#c8201e', FONT_BOLD, {}), 0.127, 0.06, 0, 0, Math.PI / 2, 0, { opaque: true, res: 400 });
      decal(g, 0.25, 0.04, function (x, w, h) { x.fillStyle = '#e2b21c'; x.fillRect(0, 0, w, h); x.fillStyle = '#111'; for (var k = -2; k < 12; k++) { x.beginPath(); x.moveTo(k * h * 1.4, h); x.lineTo(k * h * 1.4 + h * 0.7, h); x.lineTo(k * h * 1.4 + h * 1.4, 0); x.lineTo(k * h * 1.4 + h * 0.7, 0); x.fill(); } }, 0, 0.121, 0.0, -Math.PI / 2, 0, 0, { opaque: true, res: 300 });
      mesh(g, cyl(0.002, 0.002, 0.45, 3, true), 'chrome', -0.1, 0.225, -0.1); decal(g, 0.08, 0.05, words('', '#000', '#c8201e', FONT_BOLD, { wear: false }), -0.06, 0.42, -0.1, 0, 0, 0, { opaque: true, side: THREE.DoubleSide, res: 300 });
      mesh(g, rbox(0.04, 0.03, 0.06, 0.006, 1), 'paintRed', 0, 0.03, -0.14);
      mesh(g, tube([[0, 0.03, -0.12], [0.1, 0.01, -0.3], [0.5, 0.01, -0.35]], 0.006, 5, 8), 'cable');
      carry(id, [q[0], 0, -3.85, 0], q[2], mm('9:50') + i * 8, 40, { via: q[1], cy: 0.5, wx: q[2] < 0 ? -13.2 : undefined, lane: q[2] < 0 ? 0.66 : undefined, how: 'carried on and set in front of the amplifier wall (Sparky\'s, checked twice)', who: ['props'] });
    });
    // floor cable runs of the concert, run out from the wings and taped (each revealed along its length as it is laid)
    var cpc = piece('cables-a2', P(0, 0, 0), P(0, 0, 0)), cg = cpc.group; cpc.freezeExtra = true;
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
      mesh(ms, tube([[0, 1.47, 0.44], [0.015, 1.42, 0.3], [0.015, 1.36, 0.05], [0.015, 0.9, 0.012], [0.015, 0.16, 0.0], [0.09, 0.006, -0.12], [0.5, 0.006, -0.6], [0.9, 0.006, -1.05]], 0.004, 4, 24), 'cable');   // its lead, clipped down the stand and off the back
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
    mesh(g, cyl(0.038, 0.038, 0.025, 16), 'paintBlack', 0.06, 0.033, 0.07); mesh(g, rbox(0.09, 0.004, 0.03, 0, 0), 'paintWhite', 0.06, 0.047, 0.07, 0, 0.5, 0);   // the puck, taped to the base
    mesh(g, tube([[0, 1.5, 0.0], [0.012, 1.2, -0.01], [0.012, 0.1, -0.01], [0.05, 0.006, -0.15], [0.3, 0.006, -0.6], [0.6, 0.006, -1.2]], 0.0045, 4, 18), 'cable');
    [[0.2, -0.4], [0.45, -0.9]].forEach(function (tq) { mesh(g, rbox(0.05, 0.004, 0.18, 0, 0), 'tapeBlack', tq[0], 0.01, tq[1], 0, 0.4, 0); });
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
    var flat = mesh(g, rbox(w, 0.012, d, 0.004, 1), matName, 0, 0.012, 0); flat.userData.live = true; flat.userData.freeze = true; flat.castShadow = false;
    var roll = mesh(g, cyl(0.09, 0.09, d, 16), matName, 0, 0.09, 0, Math.PI / 2, 0, 0); roll.userData.live = true; roll.userData.freeze = true;
    function set(u) {                                                         // u 0 laid .. 1 rolled (the roll at the -x end)
      var ww = Math.max(0.001, w * (1 - u)); flat.scale.x = ww / w; flat.position.x = w / 2 - ww / 2; flat.visible = u < 0.999;
      roll.position.x = w / 2 - ww; var r = 0.5 + u; roll.scale.set(r, 1, r); roll.position.y = 0.09 * r;
    }
    pc.setRoll = set;
    if (a1) {                                                                 // rolled up from its far end, then carried away
      set(0);
      var head = [K(0, [x, 0, z], [0, ry, 0], { u: 0 }), K(t0, [x, 0, z], [0, ry, 0], { u: 0 }), K(t0 + dur * 0.5, [x, 0, z], [0, ry, 0], { u: 1 }), K(t0 + dur * 0.55, [x, 0.6, z], [0, ry, 0], { u: 1 })];
      var asK = function (k) { return K(k[0], [k[1], k[2], k[3]], [0, k[5], 0], { u: 1 }); };
      if (STORE_SL[id])                                                       // (the owner: nothing pops) laid down in the stage-left wing store
        track(id, head.concat(storeKeys(id, [x, 0.6, z, ry], t0 + dur * 0.55, dur * 0.45 + 20, 90, 0).map(asK)), { who: ['local-3', 'props-2'], how: 'rolled up, carried off on a shoulder and laid in the stage-left wing store', fn: function (T, p, s) { set(s.u); } });
      else {                                                                  // carried down the stage-right stair to the basement: out of sight under the deck before it goes
        var dk = downStair(-14.6, [x, 0.6, z, ry], t0 + dur * 0.55, dur * 0.45 + 12);
        track(id, head.concat(dk.keys.map(asK)), { who: ['local-3', 'props-2'], how: 'rolled up and carried down the stage-right stair to the basement on a shoulder', show: [0, dk.gone], fn: function (T, p, s) { set(s.u); } });
      }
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
  // the tour's dance vinyl: black, scuffed, with forty-six towns' confetti trodden into it and old spike tape (tiles a metre)
  var VINYL = proc('vinylConfetti', [256, 256], function (x, w, h) {
    x.fillStyle = '#1b1b1f'; x.fillRect(0, 0, w, h); grime(x, w, h, { n: 900, a: 0.06, rgb: '255,255,255', s: 1.5, blots: 14, blotA: 0.05, scratches: 50, scratchRgb: '150,150,155', scratchA: 0.2, scratchL: 40 });
    for (var i = 0; i < 150; i++) { x.save(); x.translate(rr(0, w), rr(0, h)); x.rotate(rr(0, 3.14)); x.fillStyle = pick(['#d8d8d8', '#c0c8ff', '#ffd34a', '#ff5aa8', '#7fd4ff', '#c0c0c0', '#e8b0ff']); x.globalAlpha = rr(0.45, 0.95); x.fillRect(-1.6, -1, 3.2, 2); x.restore(); }
    for (i = 0; i < 4; i++) { x.save(); x.translate(rr(0, w), rr(0, h)); x.rotate(rr(0, 3.14)); x.fillStyle = pick(['rgba(236,236,228,0.5)', 'rgba(226,178,28,0.5)']); x.fillRect(-8, -2, 16, 4); x.restore(); }
  });
  VINYL.map.repeat.set(1, 1);
  std('vinylBlack', { color: 0xffffff, roughness: 0.35, metalness: 0, map: VINYL.map, normalMap: setMaps('plasticCase').normalMap, normalScale: new THREE.Vector2(0.25, 0.25), envMapIntensity: 0.8 });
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
    var pc = piece('a1-clutter-dsl', P(5.0, 0, 3.9, 0, -12, 0), null), g = pc.group;   // (0.7 m further onstage than at first: clear of the stage stair's landing)
    var c1 = roadCase(g, 1.2, 0.7, 0.7, { stencil: 'WINTER THUNDER TOUR\nAUDIO · RACK 3', label: 'SND', tape: '#2a5db0' }); c1.position.set(0, 0, 0);
    var c2 = roadCase(g, 0.9, 0.5, 0.6, { casters: false, stencil: 'GAFFER\nSPARES', label: 'PROPS', tape: '#e2b21c', shadow: false }); c2.position.set(0.1, 0.81, 0.02); c2.rotation.y = 0.12;
    var c3 = roadCase(g, 0.6, 0.4, 0.45, { casters: false, stencil: 'DI', label: 'SND', tape: '#2a5db0' }); c3.position.set(-0.95, 0, 0.25); c3.rotation.y = -0.4;
    coil(g, 0.9, 0, 0.75, 0.28, 0.012); coil(g, 0.95, 0.03, 0.75, 0.22, 0.01, { turns: 3, mat: 'paintOrange' });
    mesh(g, rbox(0.5, 0.02, 0.35, 0.005, 1), 'plasticWhite', 0.05, 1.33, 0.0, 0, 0.2, 0);                       // a set list taped on top
    decal(g, 0.48, 0.33, function (x, w, h) { x.fillStyle = '#fbfbf8'; x.fillRect(0, 0, w, h); x.fillStyle = '#222'; x.font = 'bold 13px ' + FONT_NARROW; ['SET LIST', '1 OVERTURE', '2 LOAD-IN', '3 THUNDER', '4 ???', '5 ENCORE (IF)'].forEach(function (l, i) { x.fillText(l, 8, 18 + i * 17); }); }, 0.05, 1.342, 0.0, -Math.PI / 2, 0, -0.2, { res: 500 });
    track('a1-clutter-dsl', [[0, 5.0, 0, 3.9, 0, -12, 0], [mm('1:40'), 5.0, 0, 3.9, 0, -12, 0], [mm('2:50'), 13.0, 0, 3.9, 0, -12, 0]], { who: ['deck-3', 'deck-4'], how: 'rolled into the stage-left wing' });
    var pal = piece('a1-pallet', P(0.6, 0, -6.4, 0, 6, 0), null), pg = pal.group;
    mesh(pg, rbox(1.2, 0.14, 1.0, 0.005, 1), 'woodWorn', 0, 0.07, 0);
    for (var k = 0; k < 5; k++) mesh(pg, rbox(0.14, 0.02, 1.0, 0.002, 1), 'woodWorn', -0.5 + k * 0.25, 0.15, 0);
    cardboard(pg, -0.3, 0.16, -0.22, 0.05, 0.5, 0.36, 0.42, 'T-SHIRTS · L'); cardboard(pg, 0.28, 0.16, -0.2, -0.04, 0.5, 0.36, 0.42, 'T-SHIRTS · M');
    cardboard(pg, -0.28, 0.16, 0.25, 0.1, 0.5, 0.36, 0.42, 'HOODIES'); cardboard(pg, 0.0, 0.52, 0.0, 0.3, 0.5, 0.36, 0.42, 'WRISTBANDS');
    mesh(pg, rbox(1.22, 0.9, 1.02, 0.01, 1), std('shrinkWrap', { color: 0xeef4ff, roughness: 0.15, transparent: true, opacity: 0.18, depthWrite: false }), 0, 0.6, 0);
    blob(pg, 1.3, 1.1, 0, 0, 0, 0, 0.7);
    wRoute('a1-pallet', mm('1:10'), [[76.4, 12.11], [92.5, 11.1], [95.8, 11.1], [95.8, 13.15]], { speed: 0.4, ry: 6, who: ['props-2'], how: 'pallet-jacked along the back of the rink into the far corner of the stage-right wing' });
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
    var disc = mesh(g, lathe('gong2', [[0, 0.01], [0.08, 0.012], [0.1, 0.0], [0.42, -0.006], [0.46, 0.02], [0.47, 0.03], [0.45, 0.035], [0.44, 0.026], [0.41, 0.0], [0.1, -0.01], [0.08, 0.002], [0, 0.0]], 40), 'brass', 0, 0.82, 0, Math.PI / 2, 0, 0);
    [-0.25, 0.25].forEach(function (lx) { mesh(g, cyl(0.004, 0.004, 0.3, 4, true), 'paintBlack', lx, 1.15, 0, 0, 0, lx > 0 ? -0.5 : 0.5); });
    mesh(g, cyl(0.012, 0.012, 0.5, 6), 'woodBrown', 0.42, 0.25, 0.12, 0.3, 0, 0.5); mesh(g, sph(0.05, 10, 8), 'drumHead', 0.5, 0.48, 0.18);       // its beater, leaning
    arrive('gong', [13.0, 0, -2.4], [[2.0, 0, -2.4]], [1.9, 0, -4.0], mm('8:30'), 60, ['props'], 'carried on in its frame and set behind the kit');
  })();

  /* ================================================================ THE THREE WAGONS (Act One's small places)
     Each is a group with a store and a play transform; api.setWagon(id, u) rolls it, 0 stored .. 1 playing.  They stay in
     their stores (out of sight) through the interval and Act Two. */
  var WAGONS = {};
  function wagon(id, store, play) {
    var pc = piece(id, P(store[0], 0, store[1], 0, store[2], 0), null);
    track(id, [[0, store[0], 0, store[1], 0, store[2], 0], [1, store[0], 0, store[1], 0, store[2], 0]], { how: 'stays in its store; rolled on only in Act One (api.setWagon); if the act left it out, rolled home in the interval\'s first seconds',
      fn: function (T) { var w = WAGONS[id]; if (w && api.state === 'intermission' && w.u0) { var u = w.u0 * (1 - smooth(T / (6 + 14 * w.u0))); api.setWagon(id, u); } } });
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
      mesh(lk, rbox(0.48, 1.8, 0.45, 0.01, 1), paint('lockerGreen2', 0x3f6b5a, 0.45, 0.4), 0, 0.9, 0);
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
    // (behind the pit door is UNDER the stage, on the pit's floor: floorY gave the deck there, so a piece waiting for its window
    // stood — and popped in — on the deck behind the curtain, in sight from the wings: the owner's walk-around, 2026-12-20)
    var under = function (k) { return k[1] === DOOR_UNDER[0] && k[2] === DOOR_UNDER[1]; };
    return track(id, keys.map(function (k) { return [k[0], k[1], (under(k) ? PF : floorY(k[1], k[2])) + (k[4] || 0), k[2], 0, k[3] || 0, 0]; }), { who: who, how: how, fn: o.fn, show: o.show });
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
    var pc = hpiece('hd-proptable', -0.8, PF, -0.6, 0), g = pc.group; pc.freezeExtra = true;
    foldingTable(g, 2.0, 0.75, 0.76);
    decal(g, 1.9, 0.68, function (x, w, h) { x.strokeStyle = 'rgba(240,240,235,0.9)'; x.lineWidth = 4; x.fillStyle = 'rgba(240,240,235,0.9)'; x.font = 'bold 14px ' + FONT_NARROW;
      [['CROWN', 0.05, 0.1, 0.25, 0.3], ['GAVEL', 0.35, 0.1, 0.2, 0.25], ['XMAS LTS', 0.6, 0.1, 0.32, 0.35], ['FLASHLIGHT', 0.05, 0.55, 0.3, 0.3], ['PUCK', 0.4, 0.6, 0.12, 0.2]].forEach(function (b) { x.strokeRect(b[1] * w, b[2] * h, b[3] * w, b[4] * h); x.fillText(b[0], b[1] * w + 4, (b[2] + b[4]) * h - 6); }); }, 0, 0.781, 0, -Math.PI / 2, 0, 0, { res: 260 });
    mesh(g, torus(0.07, 0.02, 6, 16), 'brass', -0.7, 0.8, -0.15, Math.PI / 2);
    mesh(g, cyl(0.035, 0.035, 0.25, 10), 'paintBlack', -0.55, 0.81, 0.15, 0, 0, Math.PI / 2);
    cardboard(g, 0.45, 0.78, -0.1, 0.1, 0.4, 0.22, 0.3, 'XMAS LIGHTS');
    // the sign: two faces on one board, turned at 1:00
    var sb = grp(g, 'sign', 0, 1.1, -0.36); sb.userData.live = true; sb.userData.freeze = true;
    // (the house is at -z: Act One shows it PROPS; the turn at 1:00 shows it MONITOR WORLD)
    decal(sb, 1.6, 0.3, words('MONITOR WORLD · DO NOT TOUCH THIS EITHER', '#111', '#ffd34a', FONT_BOLD, {}), 0, 0, 0.012, 0, 0, 0, { opaque: true });
    decal(sb, 1.6, 0.3, words('PROPS · IF IT ISN\'T YOURS DON\'T TOUCH IT', '#111', '#f6f4ec', FONT_BOLD, {}), 0, 0, -0.012, 0, Math.PI, 0, { opaque: true });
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
    var lad = grp(g, 'ladder'); lad.userData.live = true; lad.userData.freeze = true;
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
    var sb = grp(g, 'sign', 0, 1.15, 0); sb.userData.live = true; sb.userData.freeze = true;
    decal(sb, 1.1, 0.22, words('WARDROBE · HANDS OFF', '#111', '#f6f4ec', FONT_BOLD, {}), 0, 0, -0.012, 0, Math.PI, 0, { opaque: true });   // (the house is at -z in Act One: it reads WARDROBE; turned, the merch side faces the pit)
    var mm1 = decalMat(1.1, 0.22, words('TOUR MERCH · $20 · SIGNED BY NOBODY', '#ffffff', '#c22a22', FONT_BOLD, { wear: false }), { opaque: true, basic: true });
    var back = mesh(sb, plane(1.1, 0.22), mm1, 0, 0, 0.012, 0, 0, 0); back.userData.lamp = true;
    mesh(sb, rbox(1.14, 0.26, 0.02, 0.005, 1), 'ply', 0, 0, 0);
    // under the sign on its merch side: the price board, hung by two cords (it turns with the sign)
    mesh(sb, barGeo([-0.56, 0.0, 0.06], [-1.0, 0.0, 0.06], 0.008, 5), 'chrome'); [-0.64, -0.96].forEach(function (lx) { mesh(sb, cyl(0.002, 0.002, 0.08, 3, true), 'cable', lx, -0.04, 0.06); });
    mesh(sb, rbox(0.44, 0.27, 0.012, 0.004, 1), 'ply', -0.8, -0.215, 0.06);
    decal(sb, 0.41, 0.24, function (x, w, h) { x.fillStyle = '#16181c'; x.fillRect(0, 0, w, h); x.fillStyle = '#f2f1ea'; x.font = 'bold ' + Math.round(h * 0.13) + 'px "Segoe Print", "Comic Sans MS", cursive';
      ['T-SHIRT ........ $20', 'HOODIE ......... $45', 'TOQUE .......... $15', 'FOAM ELBOW ..... $8', 'CASH ONLY · NO CHANGE'].forEach(function (l, j) { x.fillText(l, w * 0.06, h * (0.2 + j * 0.18)); }); wear(x, w, h, 0.5); }, -0.8, -0.215, 0.067, 0, 0, 0, { opaque: true, res: 300 });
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
    var pc = hpiece(w[2], p[0], w[0].y + 0.2, p[1], ry), g = pc.group; pc.freezeExtra = true;           // clamped to the riser's face
    mesh(g, rbox(0.1, 0.16, 0.04, 0.01, 1), 'steelDark', 0, 0.03, -0.06);
    var yoke = grp(g, 'yoke', 0, 0.1, 0); yoke.userData.live = true; yoke.userData.freeze = true;
    mesh(yoke, barGeo([-0.14, 0, 0], [-0.14, 0.12, 0], 0.008, 5), 'blackSteel'); mesh(yoke, barGeo([0.14, 0, 0], [0.14, 0.12, 0], 0.008, 5), 'blackSteel'); mesh(yoke, barGeo([-0.14, 0, 0], [0.14, 0, 0], 0.008, 5), 'blackSteel');
    var head = grp(yoke, 'head', 0, 0.12, 0); head.userData.live = true; head.userData.freeze = true;      // it tilts (4:40): merged in itself, not into the yoke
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
    // ---- the position, dressed: a rack case under the desk (its gear's faces and lights), a second screen (the lighting
    //      desk's), a talkback mic on a gooseneck, a laptop, gaffer and a coffee, the stool beside it, the snake and its leads
    //      run along the riser's foot (everything stays inside the 0.45 m against the riser)
    mesh(g, rbox(0.56, 0.5, 0.4, 0.012, 1), 'caseABS', -0.3, 0.27, -0.0); mesh(g, rbox(0.58, 0.02, 0.42, 0, 0), 'alu', -0.3, 0.52, 0);
    decal(g, 0.5, 0.42, function (x, w, h) { x.fillStyle = '#16171a'; x.fillRect(0, 0, w, h); for (var i = 0; i < 5; i++) { var y0 = i * h / 5; x.fillStyle = i % 2 ? '#2a2c30' : '#1f2125'; x.fillRect(2, y0 + 2, w - 4, h / 5 - 4); x.fillStyle = '#888'; x.fillRect(4, y0 + 4, 3, 3); x.fillRect(w - 7, y0 + 4, 3, 3);
      for (var k = 0; k < 8; k++) { x.fillStyle = pick(['#40e060', '#40e060', '#ffd040', '#30a0ff', '#333']); x.fillRect(w * 0.3 + k * 5, y0 + h / 10 - 1, 3, 3); } x.fillStyle = '#ccc'; x.font = '6px ' + FONT_NARROW; x.fillText(pick(['DIGI-VERB', 'COMP x8', 'GEQ 31', 'STAGE BOX', 'UPS']), 10, y0 + h / 10 + 2); } }, -0.3, 0.27, 0.202, 0, 0, 0, { opaque: true, emissive: 0.6, res: 300 });
    var scr2 = grp(g, 'second screen', -0.42, 0.83, -0.13, 0.2);
    mesh(scr2, rbox(0.4, 0.27, 0.03, 0.01, 1), 'paintBlack', 0, 0.2, 0, -0.12); mesh(scr2, cyl(0.015, 0.015, 0.08, 6), 'paintBlack', 0, 0.05, -0.02); mesh(scr2, rbox(0.16, 0.01, 0.12, 0.003, 1), 'paintBlack', 0, 0.005, -0.02);
    decal(scr2, 0.37, 0.24, function (x, w, h) { x.fillStyle = '#0c0f16'; x.fillRect(0, 0, w, h); for (var i = 0; i < 12; i++) { x.fillStyle = pick(['#ff3aa0', '#3a8bff', '#ffa040', '#9a40ff']); x.fillRect(4 + (i % 6) * (w - 8) / 6, 6 + Math.floor(i / 6) * h * 0.3, (w - 8) / 6 - 3, h * 0.24); } x.fillStyle = '#7fd4ff'; x.font = 'bold 8px ' + FONT_NARROW; x.fillText('CUE 47.5 · ENCORE · GO', 4, h - 6); }, 0, 0.2, 0.017, -0.12, 0, 0, { opaque: true, emissive: 0.6, res: 400 });
    mesh(g, tube([[0.3, 0.83, -0.16], [0.3, 0.98, -0.12], [0.26, 1.06, -0.02], [0.22, 1.05, 0.05]], 0.005, 5, 10), 'chrome'); mesh(g, cyl(0.012, 0.016, 0.07, 8), 'paintBlack', 0.22, 1.04, 0.08, 1.2, 0, 0);
    mesh(g, cyl(0.04, 0.045, 0.02, 12), 'paintBlack', 0.3, 0.835, -0.16); mesh(g, rbox(0.03, 0.012, 0.03, 0, 0), 'paintRed', 0.36, 0.84, -0.1);
    mesh(g, torus(0.04, 0.018, 6, 12), 'tapeBlack', 0.52, 0.84, 0.14, Math.PI / 2); mesh(g, cyl(0.04, 0.032, 0.12, 10), 'plasticWhite', -0.58, 0.885, 0.13); mesh(g, cyl(0.041, 0.041, 0.012, 10), 'paintBlack', -0.58, 0.95, 0.13);
    var st2 = grp(g, 'stool', 0.95, 0, 0.0);
    mesh(st2, cyl(0.17, 0.16, 0.06, 16), 'vinyl', 0, 0.74, 0); mesh(st2, cyl(0.02, 0.02, 0.7, 8), 'chrome', 0, 0.38, 0); mesh(st2, torus(0.15, 0.01, 5, 16), 'chrome', 0, 0.3, 0, Math.PI / 2);
    for (var sl3 = 0; sl3 < 4; sl3++) { var sa3 = sl3 * Math.PI / 2 + 0.4; mesh(st2, barGeo([0, 0.2, 0], [Math.cos(sa3) * 0.2, 0.01, Math.sin(sa3) * 0.2], 0.01, 5), 'chrome'); }
    mesh(g, tube([[-0.5, 0.75, -0.18], [-0.6, 0.3, -0.19], [-0.7, 0.015, -0.18], [-1.3, 0.015, -0.17], [-1.75, 0.015, -0.12]], 0.018, 6, 16), 'cable');
    mesh(g, tube([[0.1, 0.75, -0.18], [0.0, 0.3, -0.19], [-0.6, 0.012, -0.12], [-1.7, 0.012, -0.08]], 0.01, 5, 14), 'cable');
    [-1.0, -1.5].forEach(function (tx) { mesh(g, rbox(0.06, 0.004, 0.16, 0, 0), 'tapeBlack', tx, 0.035, -0.14); });
    // its route: out of the pit door, across the pit, up the house-left side aisle, along the cross aisle to the middle
    var route = [[DOOR_UNDER[0], DOOR_UNDER[1]], [-4.1, -1.0], [-4.1, -3.9], [8.4, -3.9]];
    for (var R = 19.6; R <= 32.6; R += 1.3) route.push(polar(R, 30.7));
    for (var a = 30.7; a >= 0; a -= 5.1) route.push(polar(32.65, a));
    route.push([s.x, s.z]);
    var t0 = mm('5:45'), t1 = mm('9:15'), keys = [[0, DOOR_UNDER[0], DOOR_UNDER[1], 0, 0.6], [t0, DOOR_UNDER[0], DOOR_UNDER[1], 0, 0.6]];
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
  var BANNER_MAT = {};
  function rollBanner(id, parent, w, h, paint, x, yTop, z, ry, o) {
    o = o || {};
    var pc = hpiece(id, x, yTop, z, ry), g = pc.group; pc.freezeExtra = true;
    // banners of one design share one printed material (o.key); the unrolling is done in the cloth's UVs, not the texture's
    var c = o.key && BANNER_MAT[o.key];
    if (!c) {
      c = decalMat(w, h, paint, { opaque: true, res: o.res || 80, side: THREE.DoubleSide }); c.polygonOffset = false;
      c.emissive = new THREE.Color(0xffffff); c.emissiveMap = c.map; c.emissiveIntensity = 0.35;         // lit by the house's wash
      c.map.wrapT = THREE.ClampToEdgeWrapping; if (o.key) BANNER_MAT[o.key] = c;
    }
    var geo = new THREE.PlaneGeometry(w, 1, 12, 1); geo.translate(0, -0.5, 0); keep(geo);
    var P_ = geo.attributes.position; for (var i = 0; i < P_.count; i++) P_.setZ(i, Math.sin(P_.getX(i) * 3.1) * 0.02); geo.computeVertexNormals();
    var UV = geo.attributes.uv, lowRow = []; for (i = 0; i < UV.count; i++) if (P_.getY(i) < -0.5) lowRow.push(i);
    var cloth = mesh(g, geo, c, 0, 0, 0); cloth.userData.live = true; cloth.userData.freeze = true; cloth.castShadow = false;
    mesh(g, cyl(0.03, 0.03, w + 0.2, 10), 'blackSteel', 0, 0.03, 0, 0, 0, Math.PI / 2);
    // its rigging: two lines up from the pipe's ends to the steel, a shackle each, grommets and ties along the head
    [-1, 1].forEach(function (s) { mesh(g, cyl(0.004, 0.004, 1.6, 4, true), 'blackSteel', s * (w / 2 + 0.06), 0.83, 0); mesh(g, torus(0.025, 0.006, 4, 10), 'galv', s * (w / 2 + 0.06), 0.06, 0, 0, Math.PI / 2, 0); });
    for (var gi = 0; gi < Math.max(3, Math.round(w / 0.5)); gi++) { var gx = -w / 2 + 0.08 + gi * (w - 0.16) / (Math.max(3, Math.round(w / 0.5)) - 1); mesh(g, torus(0.03, 0.004, 3, 6), 'cable', gx, 0.0, 0.0, 0, 0, 0); }
    var roll = grp(g, 'roll'); roll.userData.live = true; roll.userData.freeze = true; mesh(roll, cyl(o.rollR || 0.08, o.rollR || 0.08, w + 0.04, 16), c, 0, 0, 0, 0, 0, Math.PI / 2);
    mesh(roll, cyl((o.rollR || 0.08) + 0.006, (o.rollR || 0.08) + 0.006, 0.05, 12), 'blackSteel', w / 2 + 0.01, 0, 0, 0, 0, Math.PI / 2); mesh(roll, cyl((o.rollR || 0.08) + 0.006, (o.rollR || 0.08) + 0.006, 0.05, 12), 'blackSteel', -w / 2 - 0.01, 0, 0, 0, 0, Math.PI / 2);   // its end caps (the hem bar)
    pc.setDrawn = function (u) {
      u = Math.max(0.0, Math.min(1, u)); var hh = Math.max(0.001, h * u);
      cloth.scale.y = hh; cloth.visible = u > 0.002; lowRow.forEach(function (k) { UV.setY(k, 1 - u); }); UV.needsUpdate = true;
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
    var pc = rollBanner(b[0], HOUSE, 1.2, 3.6, tourBanner('WINTER THUNDER', 'STOP 47', '#101425', '#24306a'), b[1], 15.74 - 0.25, -6.7, b[1] > 0 ? -90 : 90, { res: 120, key: 'truss' });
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
      var pc = rollBanner('hd-wall-banner-' + (side > 0 ? 'L' : 'R') + (j + 1), HOUSE, 1.5, 5.2, tourBanner(nm[0], 'TRANS-SASKATCHEWAN ORCHESTRA', nm[1], nm[2]), x + inward[0] * 1.15, top, z + inward[1] * 1.15, ry, { res: 64, key: 'wall' + (j % 4) });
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
    var pc = hpiece('hd-backwall', 0, 0, 0, 0), g = pc.group; pc.freezeExtra = true;
    var BACK_R = 52.1;
    [[-7, 'hd-back-1', 0x8a40ff], [7, 'hd-back-2', 0x3a6bff]].forEach(function (b) {
      var p = polar(BACK_R - 0.15, b[0]), ry = faceStage(p[0], p[1]);
      var wl = grp(g, b[1], p[0], 5.64 + 2.9, p[1], ry * DEG);
      mesh(wl, rbox(0.12, 0.2, 0.1, 0.01, 1), 'steelDark', 0, 0, -0.05);
      var head = grp(wl, 'head', 0, 0.05, 0.08); head.userData.live = true; head.userData.freeze = true;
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
    var ADS2 = [["BEV'S BAIT AND BRIDAL", '#b3262b', 'WORMS · VEILS · LEECHES · TIARAS', 'bait'], ['MOOSE ELBOW CO-OP', '#c22a22', 'GAS · GROCERIES · AMMO', 'town'], ["LINDQVIST'S HARDWARE", '#1f4a3a', 'KEYS CUT WHILE YOU WAIT', 'hardware'], ['HENDRICKSON MOTORS', '#24304a', 'HIGH BEAMS A SPECIALTY', 'motors'], ['GO ELBOWS GO', '#2a5db0', 'HOME GAMES SATURDAYS', 'hockey'],
      ['ELBOW ROOM DINER', '#7a1f2b', 'PIE OF THE DAY: ALL OF THEM', 'diner'], ['NORTHERN LIGHTS CURLING CLUB', '#2a5db0', 'LEAGUE NIGHTS · ALL WELCOME', 'curling'], ['MOOSE ELBOW · POP. 212', '#3a3a40', 'THE FRIENDLIEST ELBOW IN THE PRAIRIES', 'town'], ["PETE'S PROPANE", '#e2731c', 'WE FILL YOU UP', 'propane'], ['ZAMBONI DRIVER WANTED', '#1d4f99', 'APPLY AT THE ARENA · ASK FOR LARS', 'hockey']];
    var R = 18.78, a0 = -21, a1 = 21, n = 0;
    for (var a = a0; a < a1 - 0.1; a += 3.6) {
      var am = a + 1.8, p = polar(R, am), ry = faceStage(p[0], p[1]) + 180, w = 2 * R * Math.sin(1.8 * DEG) + 0.01;
      var s = grp(g, 'board', p[0], PF, p[1], ry * DEG);
      mesh(s, rbox(w, 0.86, 0.1, 0.008, 1), 'boardFace', 0, 0.63, 0);
      mesh(s, rbox(w, 0.2, 0.11, 0.006, 1), 'paintYellow', 0, 0.1, 0.002);
      mesh(s, rbox(w + 0.002, 0.06, 0.2, 0.025, 1), 'paintRed', 0, 1.04, -0.01);
      mesh(s, rbox(0.012, 0.86, 0.105, 0.003, 1), 'paintGrey', -w / 2, 0.63, 0);
      var ad = ADS2[n++ % ADS2.length];
      decal(s, w - 0.15, 0.5, townAd(ad[0], ad[1], ad[2], ad[3]), 0, 0.62, -0.053, 0, Math.PI, 0, { opaque: true, res: 200 });
    }
  })();

  // ---- rink advertisements high on both side walls, a bay apart (Act Two's banners unroll over them)
  (function () {
    var pc = hpiece('hd-wall-ads', 0, 0, 0, 0), g = pc.group;
    var ADS3 = [['MOOSE ELBOW ARENA', '#1d4f99', 'EST. 1958 · RENOVATED 1974', 'town'], ['SKATE NIGHT · FRIDAYS', '#c22a22', 'ROCK AND ROLL ON ICE · 7 TO 9', 'hockey'], ["BEV'S BAIT AND BRIDAL", '#b3262b', 'SOMETHING OLD · SOMETHING NEW · SOMETHING WRIGGLING', 'bait'], ['HOME OF THE ELBOWS', '#2a5db0', 'PROVINCIAL B FINALISTS 1987', 'hockey'], ['NO FIGHTING · NO PUCKS IN THE STANDS', '#222', 'BY ORDER OF THE ARENA BOARD', null], ["LINDQVIST'S HARDWARE", '#1f4a3a', "IF WE DON'T HAVE IT YOU DON'T NEED IT", 'hardware'],
      ['BINGO TUESDAYS', '#7a1f2b', 'CO-OP HALL · DABBERS PROVIDED', null], ['HENDRICKSON MOTORS', '#24304a', 'HIGH BEAMS A SPECIALTY', 'motors'], ['GO ELBOWS GO', '#2a5db0', null, 'hockey'], ['ZAMBONI CROSSING', '#e2731c', 'SLOW · ICE KING AT WORK', 'town'], ['ELBOW ROOM DINER', '#7a1f2b', 'OPEN 6 TIL THE PIE RUNS OUT', 'diner'], ['PROVINCIAL CHAMPS 1987', '#1d4f99', '(B DIVISION) (RUNNERS-UP)', 'hockey']];
    var n = 0;
    [-1, 1].forEach(function (side) {
      for (var k = 0.5; k < 12; k += 1) {
        var w = wallPoint(side, k, 1.0, 3.4), ad = ADS3[n++ % ADS3.length];
        var b = grp(g, 'ad', w.x, w.y, w.z, w.ry * DEG);
        mesh(b, rbox(2.0, 0.7, 0.05, 0.01, 1), 'paintWhite', 0, 0, -0.03);
        [-0.97, 0.97].forEach(function (cx) { [-0.32, 0.32].forEach(function (cy) { mesh(b, cyl(0.01, 0.01, 0.008, 6), 'chrome', cx, cy, 0.006, Math.PI / 2); }); mesh(b, rbox(0.05, 0.75, 0.04, 0.005, 1), 'steelDark', cx * 0.7, 0, -0.07); });
        decal(b, 1.94, 0.64, townAd(ad[0], ad[1], ad[2], ad[3], { bg: '#f4f2ea', wear: 1 }), 0, 0, 0.002, 0, 0, 0, { opaque: true, res: 160, emissive: 0.22 });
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
      var tilt = rr(-0.05, 0.05), sg = grp(g, 'sign', w.x, w.y, w.z, w.ry * DEG); sg.rotation.z = tilt;
      decal(sg, 1.1, 0.42, words(s[0], s[1], s[2], FONT_BOLD, {}), 0, 0, 0.012, 0, 0, 0, { opaque: true, res: 220 });
      mesh(sg, rbox(1.16, 0.48, 0.018, 0.004, 1), 'paintWhite', 0, 0, 0);                                       // its board, screwed to the wall
      [[-0.53, 0.19], [0.53, 0.19], [-0.53, -0.19], [0.53, -0.19]].forEach(function (c) { mesh(sg, cyl(0.009, 0.009, 0.006, 6), 'chrome', c[0], c[1], 0.016, Math.PI / 2); }); } });
  })();

  // ---- cable swags along both walls up near the ceiling, and loops off the dark trusses (Act One's rigging call)
  (function () {
    var pc = hpiece('hd-cable-swags', 0, 0, 0, 0), g = pc.group;
    [-1, 1].forEach(function (side) {
      for (var k = 0; k < 12; k += 2) {
        var a = wallPoint(side, k, 0.95, 6.4), b = wallPoint(side, k + 2, 0.95, 6.4);
        for (var c = 0; c < 2; c++) mesh(g, tube(sagPts([a.x, a.y + c * 0.12, a.z], [b.x, b.y + c * 0.12, b.z], 0.7 + c * 0.25, 10), 0.016 + c * 0.006, 5, 14), 'cable');
        mesh(g, rbox(0.06, 0.12, 0.06, 0.01, 1), 'steelDark', a.x, a.y + 0.08, a.z);
        mesh(g, torus(0.03, 0.006, 4, 10), 'chrome', a.x, a.y + 0.02, a.z, 0, a.ry * DEG, 0);                           // the S-hook
        for (var ti = 0; ti < 2; ti++) mesh(g, torus(0.028 + ti * 0.004, 0.004, 3, 8), 'paintBlack', a.x, a.y + ti * 0.12, a.z, Math.PI / 2, 0, 0);   // cable ties
        mesh(g, tube([[a.x, a.y - 0.02, a.z], [a.x + 0.02, a.y - 0.25, a.z], [a.x - 0.02, a.y - 0.42, a.z]], 0.012, 5, 6), 'cable');   // a tail left hanging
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

  /* ================================================================ THE RINK'S OWN LIFE (both acts; set frame): pushed to the side
     of the concert, as an arena does: a goal on its pads with its net, a stick rack, a bench with a helmet and skate guards, a
     carrier of water bottles, and a glove somebody lost (detail pass, 2026-12-19) */
  (function () {
    var pc = piece('rink-life', P(0, 0, 0), P(0, 0, 0)), g = pc.group;
    var gl = grp(g, 'goal', 8.55, 0, 2.95, -1.05);
    [-0.915, 0.915].forEach(function (x) { mesh(gl, cyl(0.03, 0.03, 1.22, 10), 'paintRed', x, 0.61, 0); mesh(gl, barGeo([x, 0.02, 0], [x * 0.6, 0.02, -1.0], 0.022, 6), 'paintRed'); mesh(gl, barGeo([x, 1.2, 0], [x * 0.85, 0.9, -0.4], 0.016, 6), 'paintWhite'); });
    mesh(gl, cyl(0.03, 0.03, 1.86, 10), 'paintRed', 0, 1.22, 0, 0, 0, Math.PI / 2);
    mesh(gl, tube([[-0.55, 0.02, -1.0], [-0.3, 0.02, -1.1], [0.3, 0.02, -1.1], [0.55, 0.02, -1.0]], 0.022, 6, 12), 'paintRed');
    mesh(gl, rbox(1.95, 0.05, 0.12, 0.02, 1), 'paintWhite', 0, 0.025, -0.06); mesh(gl, rbox(0.2, 0.05, 1.0, 0.02, 1), 'paintWhite', -0.95, 0.025, -0.5); mesh(gl, rbox(0.2, 0.05, 1.0, 0.02, 1), 'paintWhite', 0.95, 0.025, -0.5);
    function net(x, w, h) { x.strokeStyle = 'rgba(240,240,236,0.9)'; x.lineWidth = 1; for (var i = -h; i < w + h; i += 7) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + h, h); x.stroke(); x.beginPath(); x.moveTo(i + h, 0); x.lineTo(i, h); x.stroke(); } }
    decal(gl, 1.8, 1.18, net, 0, 0.62, -0.75, -0.25, 0, 0, { side: THREE.DoubleSide, res: 110 });
    [-1, 1].forEach(function (s) { decal(gl, 1.0, 1.18, net, s * 0.8, 0.62, -0.5, 0, s * Math.PI / 2 + s * 0.15, 0, { side: THREE.DoubleSide, res: 110 }); });
    var sr = grp(g, 'stick rack', 9.3, 0, 4.3, -1.3);
    [-0.5, 0.5].forEach(function (x) { mesh(sr, barGeo([x, 0, 0.2], [x, 1.1, 0], 0.025, 6), 'woodWorn'); mesh(sr, barGeo([x, 0, -0.2], [x, 1.1, 0], 0.025, 6), 'woodWorn'); });
    mesh(sr, rbox(1.1, 0.06, 0.06, 0.01, 1), 'woodWorn', 0, 1.06, 0);
    for (var k = 0; k < 6; k++) { var sx = -0.42 + k * 0.17, lean = 0.32 + rr(-0.05, 0.05);
      mesh(sr, barGeo([sx, 1.4, -0.08], [sx + rr(-0.04, 0.04), 0.06, 0.12 + lean * 0.5], 0.013, 5), 'woodWorn');
      mesh(sr, rbox(0.035, 0.07, 0.3, 0.01, 1), 'paintBlack', sx, 0.04, 0.32 + lean * 0.5); mesh(sr, rbox(0.037, 0.06, 0.12, 0.004, 1), 'paintWhite', sx, 0.045, 0.28 + lean * 0.5);
      mesh(sr, cyl(0.017, 0.017, 0.12, 6), 'tapeBlack', sx, 1.33, -0.07, -0.3); }
    var bn = grp(g, 'bench', 9.0, 0, 1.35, -1.4);
    mesh(bn, rbox(1.3, 0.05, 0.32, 0.01, 1), 'woodWorn', 0, 0.45, 0); [-0.55, 0.55].forEach(function (x) { mesh(bn, rbox(0.05, 0.43, 0.28, 0.008, 1), 'steelDark', x, 0.215, 0); });
    mesh(bn, sph(0.12, 12, 8, 0), 'plasticWhite', -0.3, 0.52, 0.0).scale.set(1, 0.75, 1.15); mesh(bn, rbox(0.16, 0.02, 0.12, 0.004, 1), 'steelDark', -0.3, 0.5, 0.12);
    [0.15, 0.28].forEach(function (x) { mesh(bn, rbox(0.06, 0.05, 0.3, 0.02, 1), 'paintRed', x, 0.5, 0.0, 0, rr(-0.2, 0.2), 0); });
    mesh(bn, rbox(0.34, 0.01, 0.26, 0.004, 1), 'paintWhite', 0.45, 0.48, 0.02, 0.0, 0.3, 0.03);
    var wc = grp(g, 'bottle carrier', 8.4, 0, 1.25, 0.3);
    mesh(wc, rbox(0.36, 0.2, 0.25, 0.005, 1), 'steelDark', 0, 0.1, 0); mesh(wc, torus(0.1, 0.008, 4, 10, Math.PI), 'steelDark', 0, 0.2, 0, 0, Math.PI / 2, 0);
    for (k = 0; k < 6; k++) { var bx = -0.11 + (k % 3) * 0.11, bz = (k < 3 ? -0.06 : 0.06); mesh(wc, cyl(0.035, 0.035, 0.24, 8), 'plasticWhite', bx, 0.2, bz); mesh(wc, cyl(0.014, 0.02, 0.04, 8), 'plasticBlue', bx, 0.34, bz); }
    var gv = grp(g, 'lost glove', 2.55, 0, 5.05, 0.7);
    mesh(gv, rbox(0.2, 0.08, 0.16, 0.03, 2), 'paintRed', 0, 0.04, 0); mesh(gv, rbox(0.12, 0.07, 0.12, 0.03, 2), 'paintBlack', 0, 0.035, -0.13);
    for (k = 0; k < 3; k++) mesh(gv, rbox(0.045, 0.05, 0.1, 0.02, 1), 'paintRed', -0.06 + k * 0.05, 0.035, 0.12);
    mesh(gv, rbox(0.05, 0.05, 0.09, 0.02, 1), 'paintRed', 0.11, 0.03, 0.03, 0, 0.6, 0);
    blob(g, 2.2, 1.4, 8.4, 0, 2.5, -1.05, 0.5);
  })();

  /* ================================================================ THE HOUSE'S SMALL THINGS (detail pass, 2026-12-19) */
  // ---- the programme seller's stand in the first cross aisle, against the riser: an easel board, a tray of programmes, the
  //      ushers' torches on their hooks, a float tin (inside the 0.45 m against the riser)
  (function () {
    var s = aisleSpot(X1, -3.4, 0.36), pc = hpiece('hd-programmes', s.x, X1.y, s.z, s.ry), g = pc.group;
    [-0.3, 0.3].forEach(function (lx) { mesh(g, barGeo([lx, 0.0, 0.12], [lx * 0.8, 1.22, -0.06], 0.012, 6), 'woodBrown'); });
    mesh(g, barGeo([0, 0.0, -0.17], [0, 1.15, -0.07], 0.012, 6), 'woodBrown');
    mesh(g, rbox(0.62, 0.62, 0.02, 0.006, 1), 'paintWhite', 0, 0.88, 0.0, -0.12);
    decal(g, 0.58, 0.58, function (x, w, h) { var gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#141a3a'); gr.addColorStop(1, '#3a1450'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
      x.fillStyle = '#ffd34a'; fitText(x, 'PROGRAMMES', w / 2, h * 0.18, w * 0.85, h * 0.14, FONT_BOLD); x.fillStyle = '#fff'; fitText(x, '$5', w / 2, h * 0.42, w * 0.5, h * 0.26, FONT_BOLD);
      x.fillStyle = '#7fd4ff'; fitText(x, 'WINTER THUNDER · STOP 47', w / 2, h * 0.66, w * 0.85, h * 0.08, FONT_NARROW); fitText(x, 'SIGNED COPIES: ASK LARS', w / 2, h * 0.8, w * 0.85, h * 0.07, FONT_NARROW); wear(x, w, h, 0.6); }, 0, 0.88, 0.012, -0.12, 0, 0, { opaque: true, res: 260 });
    mesh(g, rbox(0.56, 0.03, 0.14, 0.006, 1), 'woodBrown', 0, 0.55, 0.08);
    for (var p = 0; p < 6; p++) mesh(g, rbox(0.2, 0.008, 0.13, 0.002, 1), p % 2 ? 'paintWhite' : 'paintRed', -0.12 + (p > 2 ? 0.25 : 0), 0.57 + (p % 3) * 0.009, 0.08, 0, rr(-0.08, 0.08), 0);
    [-0.2, 0.22].forEach(function (lx, k) { mesh(g, cyl(0.004, 0.004, 0.04, 4), 'chrome', lx, 1.1, 0.04, Math.PI / 2); mesh(g, cyl(0.018, 0.016, 0.16, 8), k ? 'paintRed' : 'paintBlack', lx, 1.0, 0.05); mesh(g, cyl(0.024, 0.018, 0.035, 10), 'chrome', lx, 0.905, 0.05); });
    mesh(g, rbox(0.18, 0.07, 0.12, 0.01, 1), 'paintGrey', 0.15, 0.6, 0.08, 0, 0.3, 0);
    blob(g, 0.6, 0.36, 0, 0, 0, 0, 0.5);
  })();
  // ---- the bake sale in the pit, house right against the stage's front wall (Elbows minor hockey): a checked cloth, trays
  //      of butter tarts and squares, two pies, a cake under a cover, a cash tin, the 50/50 jar and its tickets, two signs
  (function () {
    var pc = hpiece('hd-bakesale', -6.05, PF, -0.62, 0), g = pc.group;
    foldingTable(g, 1.5, 0.6, 0.74, 'paintWhite');
    decal(g, 1.52, 0.62, function (x, w, h) { var q = w / 24; for (var i = 0; i < 24; i++) for (var j = 0; j < 10; j++) { x.fillStyle = (i + j) % 2 ? '#e8e2d2' : '#b3262b'; x.fillRect(i * q, j * h / 10, q + 1, h / 10 + 1); } x.fillStyle = 'rgba(255,255,255,0.18)'; for (i = 0; i < 24; i += 2) x.fillRect(i * q, 0, q, h); wear(x, w, h, 0.5); }, 0, 0.762, 0, -Math.PI / 2, 0, 0, { opaque: true, res: 90 });
    decal(g, 1.52, 0.3, function (x, w, h) { var q = w / 24; for (var i = 0; i < 24; i++) for (var j = 0; j < 5; j++) { x.fillStyle = (i + j) % 2 ? '#e8e2d2' : '#b3262b'; x.fillRect(i * q, j * h / 5, q + 1, h / 5 + 1); } }, 0, 0.6, -0.302, 0, Math.PI, 0, { opaque: true, res: 90 });
    [[-0.5, 0.0], [-0.12, 0.05]].forEach(function (tq, k) { mesh(g, rbox(0.34, 0.02, 0.26, 0.005, 1), 'chrome', tq[0], 0.775, tq[1]);
      for (var t = 0; t < 12; t++) mesh(g, cyl(0.028, 0.024, 0.022, 10), k ? 'cardboard' : 'woodBrown', tq[0] - 0.12 + (t % 4) * 0.08, 0.796, tq[1] - 0.08 + Math.floor(t / 4) * 0.08); });
    [[0.26, -0.05], [0.5, 0.08]].forEach(function (pq) { mesh(g, cyl(0.12, 0.1, 0.04, 16), 'cardboard', pq[0], 0.785, pq[1]); mesh(g, cyl(0.105, 0.105, 0.006, 16), 'woodBrown', pq[0], 0.807, pq[1]); });
    mesh(g, cyl(0.1, 0.1, 0.09, 16), 'paintWhite', 0.62, 0.81, -0.17); mesh(g, sph(0.12, 12, 6), 'glass', 0.62, 0.8, -0.17);
    mesh(g, rbox(0.2, 0.08, 0.14, 0.01, 1), 'paintGrey', -0.62, 0.8, -0.16); mesh(g, cyl(0.05, 0.05, 0.16, 12), 'glass', 0.14, 0.84, -0.18); mesh(g, torus(0.03, 0.012, 5, 10), 'paintRed', 0.26, 0.775, -0.2, Math.PI / 2);
    var sgn = grp(g, 'signs', 0, 0.76, 0.24);
    [-0.4, 0.4].forEach(function (lx) { mesh(sgn, cyl(0.006, 0.006, 0.42, 5), 'woodBrown', lx, 0.21, 0); });
    mesh(sgn, rbox(0.95, 0.26, 0.012, 0.004, 1), 'paintWhite', 0, 0.3, 0);
    decal(sgn, 0.92, 0.24, function (x, w, h) { x.fillStyle = '#fbf6e8'; x.fillRect(0, 0, w, h); x.fillStyle = '#b3262b'; x.font = 'bold ' + Math.round(h * 0.36) + 'px "Segoe Print", "Comic Sans MS", cursive'; x.textAlign = 'center'; x.fillText('BAKE SALE!', w / 2, h * 0.42);
      x.fillStyle = '#1d4f99'; x.font = 'bold ' + Math.round(h * 0.16) + 'px "Segoe Print", "Comic Sans MS", cursive'; x.fillText('ELBOWS MINOR HOCKEY · BUTTER TARTS 2/$3', w / 2, h * 0.68); x.fillText('50/50 DRAW AT THE INTERVAL — TICKETS $2', w / 2, h * 0.88); wear(x, w, h, 0.5); }, 0, 0.3, -0.008, 0, Math.PI, 0, { opaque: true, res: 260 });
    blob(g, 1.6, 0.7, 0, 0, 0, 0, 0.5);
  })();
  // ---- the festoons' fixings: a bracket and a drop at every support along both walls; bolts along the pit boards' cap
  (function () {
    var pc = hpiece('hd-fixings', 0, 0, 0, 0), g = pc.group;
    [-1, 1].forEach(function (side) {
      var inward = [side < 0 ? 0.847 : -0.847, -0.531];
      for (var k = 0; k <= 12; k += 1) {
        var x = side * -(SIDE0[0] + SIDE_STEP[0] * k) + inward[0] * 0.9, z = SIDE0[1] + SIDE_STEP[1] * k + inward[1] * 0.9, y = lerp(FEET[0], FEET[1], k / 12) + 4.0;
        if (y < floorY(x, z) + 2.4) continue;                                // (where the festoon runs low over the rising floor it hangs from the wall itself)
        mesh(g, rbox(0.04, 0.06, 0.12, 0.005, 1), 'steelDark', x - inward[0] * 0.06, y + 0.05, z - inward[1] * 0.06, 0, Math.atan2(inward[0], inward[1]), 0);
        mesh(g, torus(0.018, 0.004, 4, 8), 'chrome', x, y + 0.01, z, 0, Math.atan2(inward[0], inward[1]), 0);
      }
    });
    for (var a = -21; a < 21; a += 0.9) { var p = polar(18.78, a), ry = faceStage(p[0], p[1]); mesh(g, cyl(0.012, 0.012, 0.012, 6), 'chrome', p[0] - Math.sin(ry * DEG) * 0.06, PF + 1.075, p[1] - Math.cos(ry * DEG) * 0.06); }
  })();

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

  /* ---- THE FLIES AT A FLY'S SPEED (2026-12-20, the owner: "all the flys move very slow on the changover"). Every flown piece's
     run in or out (a stretch of its track that is mostly up and down, on a piece the fly crew work) was spread over its whole
     slot of the changeover: 13.5 m in 60–80 s, a banner's in minutes. Each such run now takes 1.5 × its travel ÷ FLY_PEAK s (the
     smooth start-and-stop's peak at FLY_PEAK m/s: a truss 0.8, a cloth or a banner 1.2, the rest 1.0), at its place in the
     order: a run OUT leaves when it did and is out sooner (then holds); a run IN waits (holding out) and lands when it did, so the
     deck under it has been cleared by then as before. A pure function of the interval's seconds still (keys only: seek-safe).
     api.flyRuns: [{ id, dist, before: [s, avg m/s, peak m/s], after: [...] }] */
  var FLY_PEAK = function (id) { return /truss/.test(id) ? 0.8 : /banner|cloth|drape|header|stencil|scrim|sign|curtain/.test(id) ? 1.2 : 1.0; };
  api.flyRuns = [];
  TRACKS.forEach(function (tr) {
    var flown = (tr.who || []).some(function (w) { return /^fly/.test(w); }) || /flown|batten/i.test(tr.how || '');
    if (!flown) return;
    var ks = tr.keys;
    for (var i = 0; i < ks.length - 1; i++) {
      var a = ks[i], b = ks[i + 1], dy = Math.abs(b.p[1] - a.p[1]), dh = Math.hypot(b.p[0] - a.p[0], b.p[2] - a.p[2]), dur = b.t - a.t;
      if (dy < 1 || dh > dy || !(dur > 0)) continue;
      var want = 1.5 * dy / FLY_PEAK(tr.id); if (dur <= want * 1.05) continue;
      var hold = {}; for (var q in (b.p[1] > a.p[1] ? b : a)) hold[q] = (b.p[1] > a.p[1] ? b : a)[q];
      hold.p = hold.p.slice(); hold.r = hold.r.slice();
      if (b.p[1] > a.p[1]) { hold.t = a.t + want; ks.splice(i + 1, 0, hold); }     // out: gone at its start, out sooner, holds out
      else { hold = {}; for (var q2 in a) hold[q2] = a[q2]; hold.p = a.p.slice(); hold.r = a.r.slice(); hold.t = b.t - want; ks.splice(i + 1, 0, hold); }   // in: holds out, comes in to land when it did
      api.flyRuns.push({ id: tr.id, dist: +dy.toFixed(2), before: [+dur.toFixed(1), +(dy / dur).toFixed(3), +(1.5 * dy / dur).toFixed(3)], after: [+want.toFixed(1), +(dy / want).toFixed(3), FLY_PEAK(tr.id)] });
      i++;                                                                     // (past the hold just added)
    }
  });

  /* ---- THE LOAD-OUT'S HANDLES (2026-12-22, the owner: "make an animation for fully taking everything for the understudy ... and
     loading it all back on"; midtown.html, THE LOAD-OUT). The static pieces below are merged across pieces by material, so no one
     of them could ever move again. Before that merge each static piece's own meshes (as bake() will take them) are remembered with
     their parents (LO.parts), and after it the merged meshes (LO.merged). api.setLoadout(true, T) puts the scenery in the state
     'loadout': everything live and unmerged (the tracked pieces at the interval's T — 0, the Act One set, or 900, the Act Two set
     — the static pieces' own meshes back in their own groups, the zone merges hidden), so the page can move any piece by its
     group. Any other setState leaves it (the merges come back). Costs nothing until it is used (references only). */
  var LO = { parts: {}, merged: [], unbaked: false, T: 0 };
  function loRecord(holder) {
    holder.children.forEach(function (pg) {
      var list = LO.parts[pg.name] = [];
      (function walk(o) { for (var i = 0; i < o.children.length; i++) { var c = o.children[i]; if (c.userData.live) continue;
        if (c.isMesh && !c.isInstancedMesh && !c.isSkinnedMesh && c.material && !Array.isArray(c.material) && !c.userData.lamp) list.push({ m: c, p: o });
        if (c.children.length) walk(c); } })(pg);
    });
  }
  function loRecordMerged(holder) { holder.children.forEach(function (c) { if (c.isMesh) LO.merged.push(c); }); }
  function loUnbake(on) {
    for (var id in LO.parts) LO.parts[id].forEach(function (e) { if (on) { if (e.m.parent !== e.p) e.p.add(e.m); } else if (e.m.parent) e.m.parent.remove(e.m); });
    LO.merged.forEach(function (m) { m.visible = !on; });
    LO.unbaked = on;
  }
  api.loadoutParts = function (id) { return (LO.parts[id] || []).map(function (e) { return e.m; }); };
  api.setLoadout = function (on, T) {
    if (!on) { if (LO.unbaked) loUnbake(false); return api; }
    LO.T = T > 0 ? INTERVAL : 0;
    api.state = 'loadout'; ROOT.visible = true; LI.on = false; api._falling = false;
    unfreeze();
    Object.keys(PLATS).forEach(function (k) { PLATS[k].override = false; });
    applyT(LO.T);
    if (LO.T) { trussPose(3.4, 1); act(2); } else { trussPose(7.4, 0); act(1); }
    setDock(0); api.setPlow(LO.T ? 1 : 0);
    if (!LO.unbaked) loUnbake(true);
    return api;
  };
  api.loadoutT = function () { return LO.T; };

  // ---- one more merge: every piece that never moves joins one group a zone (stage, house), so its meshes merge across
  //      pieces by material (the draw-call budget).  The house's rules are checked on them first and kept.
  var MOVES = { zamboni: 1, 'truss-a': 1, 'truss-b': 1, lectern: 1, 'hd-proptable': 1, 'hd-pit-tape': 1, 'hd-bakesale': 1, 'penalty-box': 1 }, staticIds = [];   // (the pit's own furniture rides the lift: LIFTX)
  for (var sid in api.pieces) { var spc = api.pieces[sid]; if (!spc.track && !MOVES[sid]) staticIds.push(sid); }
  applyT(0);
  Object.keys(MOVES).forEach(function (k) { if (/^(hd-proptable|hd-pit-tape|hd-bakesale|penalty-box)$/.test(k) && api.pieces[k]) api.pieces[k].liftRider = true; });
  var STATIC_ISSUES = houseRules(staticIds, [0]);
  /* ---- keep-clear floor (the game's walks, 2026-12-20; api-local metres = world minus (77, 2.557, 0)): the landing at the top
     of the house-right stage stair (world x 68.6-70.4, z 0-2; there is no stair on the other side), the stage-left crossover
     lane (world x 60.25-61.45, z 0.5-14), and the walk from the stage-right entrance mark through the dock's pass door
     (0.4 m either side of its line; the dock itself is the door).  Nothing may stand there (anything 3 cm .. 2 m over the
     deck) at rest: in either act, with a wagon rolled on or the lectern set, or for 10 s or more in the interval. */
  var KC_BOXES = [{ name: 'the stage stair landing', x: [-8.4, -6.6], z: [0, 2] }, { name: 'the stage-left crossover lane', x: [-16.75, -15.55], z: [0.5, 14] }];
  var KC_WALK = [[88.5, 6.71], [89.1, 5.6], [89.0, 4.0], [88.2, 3.3], [87.15, 3.09], [85.79, 2.25]].map(function (p) { return [p[0] - 77, p[1]]; });
  function kcWhere(x, y, z, id) {
    if (y < 0.03 || y > 2.0) return null;
    for (var b = 0; b < KC_BOXES.length; b++) { var B = KC_BOXES[b]; if (x > B.x[0] && x < B.x[1] && z > B.z[0] && z < B.z[1]) return B.name; }
    if (id === 'dock') return null;
    for (var i = 0; i < KC_WALK.length - 1; i++) { var a = KC_WALK[i], c = KC_WALK[i + 1], dx = c[0] - a[0], dz = c[1] - a[1], u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
      if (Math.hypot(x - a[0] - dx * u, z - a[1] - dz * u) < 0.4) return 'the pass-door walk'; }
    return null;
  }
  function kcPoints(g, frame) {                                      // up to ~60 points a mesh, in frame's coordinates
    g.updateMatrixWorld(true); var inv = new THREE.Matrix4().copy(frame.matrixWorld).invert(), out = [], q = new V3(), m4 = new THREE.Matrix4();
    g.traverse(function (m) { if (!m.isMesh || m.userData.lamp || m.isInstancedMesh || (m.material && /contact shadow/.test(m.material.name))) return;
      var PA = m.geometry.attributes.position, st = Math.max(1, Math.floor(PA.count / 60)); m4.multiplyMatrices(inv, m.matrixWorld);
      for (var i = 0; i < PA.count; i += st) { q.fromBufferAttribute(PA, i).applyMatrix4(m4); out.push(q.x, q.y, q.z); } });
    return out;
  }
  function kcTest(id, pts, m) {                                     // pts in the piece's frame, m: that frame -> ROOT
    var q = new V3(); for (var i = 0; i < pts.length; i += 3) { q.set(pts[i], pts[i + 1], pts[i + 2]); if (m) q.applyMatrix4(m); var w = kcWhere(q.x, q.y, q.z, id); if (w) return w; } return null;
  }
  ROOT.updateMatrixWorld(true);
  var STATIC_KC = [];
  staticIds.forEach(function (sid) { var w = kcTest(sid, kcPoints(api.pieces[sid].group, ROOT)); if (w) STATIC_KC.push(sid + ' stands in ' + w); });
  [[J, 'stage'], [HOUSE, 'house']].forEach(function (z) {
    var holder = grp(z[0], 'understudy: static ' + z[1]);
    staticIds.forEach(function (sid) { var spc = api.pieces[sid]; if (spc.group.parent === z[0]) { holder.add(spc.group); spc.static = true; } });
    loRecord(holder);                                                          // THE LOAD-OUT'S HANDLES (below): each static piece's own meshes, kept before they merge
    bake(holder);
    loRecordMerged(holder);
  });
  /* ---- freezing: outside the interval nothing on the timeline moves, so the tracked pieces' meshes are merged once per
     look (Act One at T 0, Act Two at T 900) into one mesh a material and zone, and the originals hidden.  The interval
     shows the originals.  Live parts (lamps, heads, doors, platform tops, wagons...) are never frozen. */
  var NOFREEZE = { 'wagon-crawl': 1, 'wagon-locker': 1, 'wagon-truck': 1 }, FROZEN = {}, CUR = null;
  function inFreeze(o, top) { for (var a = o; a && a !== top; a = a.parent) if (a.userData.freeze) return true; return false; }
  function freezeMeshes(key) {
    var out = [], list = TRACKS.map(function (tr) { return tr.pc; });
    for (var fid in api.pieces) if ((api.pieces[fid].freezeExtra || api.pieces[fid].liftRider) && !api.pieces[fid].track) list.push(api.pieces[fid]);   // static pieces whose live parts settle in each act; the pit's furniture that rides the lift (still in each act)
    list.forEach(function (pc) {
      if ((NOFREEZE[pc.id] && key !== 'a2') || !pc.group.visible) return;   // (Act Two never rolls a wagon: parked in the wing, they merge with the rest)
      if (key === 'a1li' && LI.set[pc.id]) return;                         // (the overture's load-in: its pieces stay live, posed by setLoadIn)
      (function walk(o) { for (var i = 0; i < o.children.length; i++) { var c = o.children[i]; if ((c.userData.live && !c.userData.freeze) || !c.visible) continue;
        if (c.isMesh && !c.isInstancedMesh && !c.userData.lamp && (!pc.freezeExtra || pc.track || pc.liftRider || c.userData.freeze || inFreeze(c, pc.group))) { c.userData.pcId = pc.id; out.push(c); } if (c.children.length) walk(c); } })(pc.group);
    });
    return out;
  }
  function freeze(base) {
    unfreeze();
    var key = base;
    if (!FROZEN[key]) {
      ROOT.updateMatrixWorld(true);
      var list = freezeMeshes(key), zones = [[J, grp(J, 'understudy: frozen ' + key)], [HOUSE, grp(HOUSE, 'understudy: frozen house ' + key)]], made = [];
      zones.forEach(function (z) {
        var inv = new THREE.Matrix4().copy(z[0].matrixWorld).invert(), buckets = {};
        list.forEach(function (m) {
          var a = m; while (a && a !== z[0] && a !== ROOT) a = a.parent; if (a !== z[0]) return;
          if (!m.geometry.attributes.position.count) return;
          var k = m.material.uuid; (buckets[k] || (buckets[k] = { m: m.material, g: [] })).g.push(m);
        });
        for (var k in buckets) {
          var b = buckets[k], ranges = [], at = 0, parts = b.g.map(function (m) { var gg = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); gg.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld)); if (!gg.attributes.uv) gg.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(gg.attributes.position.count * 2), 2)); if (!gg.attributes.normal) gg.computeVertexNormals(); ranges.push({ id: m.userData.pcId, start: at, count: gg.attributes.position.count }); at += gg.attributes.position.count; return gg; });
          var M = new THREE.Mesh(mergeGeos(parts), b.m); M.castShadow = SHADOWS; M.receiveShadow = SHADOWS; if (b.m.transparent) M.renderOrder = 2; M.userData.ranges = ranges; z[1].add(M);
        }
        made.push(z[1]);
      });
      FROZEN[key] = { list: list, groups: made };
    }
    CUR = FROZEN[key]; CUR.base = base; CUR.list.forEach(function (m) { m.visible = !!HAND.set[m.userData.pcId]; }); CUR.groups.forEach(function (g) { g.visible = true; });
    // WORKING THE STAGE, round two: the pieces in hand are cut out of the look's merge without merging again (that cost ~150 ms a
    // new hand set): each merged mesh that holds one of them draws through a geometry of its own that shares its buffers (nothing
    // uploaded again) and whose groups skip the pieces' vertex ranges; their own meshes are drawn live
    if (HAND.key) CUR.groups.forEach(function (g) { g.children.forEach(function (M) {
      var R = M.userData.ranges; if (!R || !R.some(function (r) { return HAND.set[r.id]; })) return;
      var V = M.userData.handGeo; if (!V) { V = M.userData.handGeo = new THREE.BufferGeometry(); for (var an in M.geometry.attributes) V.setAttribute(an, M.geometry.attributes[an]); V.boundingSphere = M.geometry.boundingSphere; M.userData.geo0 = M.geometry; M.userData.mat0 = M.material; }
      V.clearGroups(); var s0 = 0; R.forEach(function (r) { if (HAND.set[r.id]) { if (r.start > s0) V.addGroup(s0, r.start - s0, 0); s0 = r.start + r.count; } }); var n = M.userData.geo0.attributes.position.count; if (n > s0) V.addGroup(s0, n - s0, 0);
      M.geometry = V; M.material = [M.userData.mat0]; CUR.cut = CUR.cut || []; CUR.cut.push(M);
    }); });
    // what is out of sight in this look (flown out, or a wagon in Act Two) is not drawn at all
    CUR.away = [];
    // (2026-12-20, the owner's walk-around: a wagon parked in the wing is in sight from backstage, and the house's flown trusses
    // hang in the house's own sight: neither is hidden by an act's look any more — only the stage's pieces up in its flies)
    TRACKS.forEach(function (tr) { var g = tr.pc.group; if (g.visible && tr.pc.zone !== 'house' && g.position.y >= FLY - 0.6 && !HAND.set[tr.pc.id]) { g.visible = false; CUR.away.push(g); } });
  }
  /* ---- WORKING THE STAGE (2026-12-22, midtown.html: the owner works the flies and moves the props by hand). api.setHand(ids): the
     pieces named are in the player's hands — left out of the act's merge (drawn live, so the page can move them by their group) and
     never hidden as flown away. The look is merged again without them (once per hand set, the last kept); [] gives them all back. */
  var HAND = { set: {}, key: '' };
  api.setHand = function (ids) {
    var set = {}; (ids || []).forEach(function (id) { if (api.pieces[id]) set[id] = 1; });
    var key = Object.keys(set).sort().join(','); if (key === HAND.key) return api;
    HAND.set = set; HAND.key = key;
    if (CUR && CUR.base && api.freezing) freeze(CUR.base);
    return api;
  };
  api.handIds = function () { return Object.keys(HAND.set); };
  /* ---- THE OVERTURE'S LOAD-IN (2026-12-21, the owner: "make it so a bunch of the props arent on stage when it starts nd they get
     brung out during the overture"). setLoadIn({ id: T | null, ... }) in Act One's look (preshow, act1): each named piece stands where
     its own interval track has it at T (its strike run backwards is the way it comes on: the page picks T from the show's clock, or
     the day's for the preset strike before the house opens); null (or 0) is its Act One place. The pieces named the first time are
     the set left out of a second Act One merge ('a1li'), so while any is off its place they are drawn live; once all are home
     the ordinary Act One merge is back. Any other state ignores it (setState puts everything back on its own timeline). */
  var LI = { set: {}, on: false, named: false };
  api.setLoadIn = function (map) {
    if (api.state !== 'preshow' && api.state !== 'act1') { LI.on = false; return api; }
    if (!LI.named && map && Object.keys(map).length) { for (var n in map) if (api.pieces[n] && api.pieces[n].track && !api.pieces[n].track.show) LI.set[n] = 1; LI.named = true; }
    var any = false, id;
    for (id in LI.set) if (map && map[id] > 0) any = true;
    for (id in LI.set) {
      var tr = api.pieces[id].track, T = map && map[id] > 0 ? map[id] : 0, sm = sample(tr, T), g = tr.pc.group;
      g.position.set(sm.p[0], sm.p[1], sm.p[2]); g.rotation.set(sm.r[0] * DEG, sm.r[1] * DEG, sm.r[2] * DEG);
    }
    if (any !== LI.on) { LI.on = any; if (api.freezing) freeze(any ? 'a1li' : 'a1'); }
    return api;
  };
  api.loadIn = function () { var o = {}; for (var id in LI.set) o[id] = api.pieces[id].group.position.toArray(); return { on: LI.on, pieces: o }; };
  function unfreeze() { if (!CUR) return; (CUR.cut || []).forEach(function (M) { M.geometry = M.userData.geo0; M.material = M.userData.mat0; }); CUR.cut = null; CUR.list.forEach(function (m) { m.visible = true; }); CUR.groups.forEach(function (g) { g.visible = false; }); (CUR.away || []).forEach(function (g) { g.visible = true; }); CUR = null; }
  api.freezing = opts.freeze !== false;

  /* ---- THE SHOW CURTAIN (2026-12-20, the owner: "give the show its own curtain"). The production's own front curtain, hung in
     the proscenium just upstage of the hall's house curtain line (api-local z SHOWC.z; the hall's curtain stays flown out): a
     deep oxblood velvet in real folds (the cloth itself pleated, not painted — a fold's hollow darker in its vertex colour, the
     velvet's sheen on its crowns), a gold bullion fringe on its hem over a weighted pipe pocket, a gold braid above it, and the
     show's title appliquéd on it in gold: THE UNDERSTUDY over TRANS-SASKATCHEWAN ORCHESTRA. It flies (a guillotine: straight up
     behind the header, never hidden — out of sight up there), api.setShowCurtain(u): 0 out … 1 in. The page drives it on the
     show's curtain cues and the Curtain button. Its letters are decals in the shared atlas (no texture of its own). */
  var SHOWC = { z: 1.02, w: 17.3, h: 8.15, fly: 8.7, pitch: 0.34, depth: 0.075 };
  /* CLOTH THAT MOVES (the look of the set, 2026-12-20, the owner: "make the main curtain and banners real cloth that sways and
     ripples when they move, with velvet folds that catch the light"). In the vertex shader: a cloth hung from its top (uCTop)
     moves more the further down it is (its hem most), in two travelling ripples across it and a billow while it flies (uCmove,
     its speed; the hem lags behind the pipe), the folds breathing; the normals bent the same way, so the light runs over the
     moving folds. A pure function of a time and a sway (uCt, uCsway): the page hands both from the show clock (a seek lands it),
     strongest while it moves, settling after, never quite still (the air of a theatre). uCOff: where a part sits on the cloth. */
  var CLOTH_GLSL = 'uniform float uCt, uCsway, uCmove, uCTop, uCH; uniform vec3 uCOff;\n' +
    'vec4 cloth(vec3 p) { float s = clamp((uCTop - p.y) / uCH, 0.0, 1.0), a = s * sqrt(s), da = -1.5 * sqrt(s) / uCH;\n' +
    '  float a1 = p.x * 1.1 - uCt * 1.6 + p.y * 0.35, a2 = p.x * 2.7 + uCt * 2.2 + 1.3 - p.y * 0.2, a3 = p.x * 0.6 + uCt * 0.9;\n' +
    '  float w = 0.10 * sin(a1) + 0.05 * sin(a2), bm = 0.3 * uCmove * (0.7 + 0.3 * sin(a3));\n' +
    '  float dz = a * uCsway * w + a * a * bm;\n' +
    '  float dx = a * uCsway * (0.11 * cos(a1) + 0.135 * cos(a2)) + a * a * 0.3 * uCmove * 0.18 * cos(a3);\n' +
    '  float dy = da * uCsway * w + a * uCsway * (0.035 * cos(a1) - 0.01 * cos(a2)) + 2.0 * a * da * bm;\n' +
    '  return vec4(dz, dx, dy, a); }\n';
  function clothPatch(m, U) {
    var prev = m.onBeforeCompile;
    m.onBeforeCompile = function (sh, r) {
      if (prev) prev.call(this, sh, r);
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + CLOTH_GLSL)
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvec3 cP = position;\n#ifdef USE_INSTANCING\n cP = (instanceMatrix * vec4(position, 1.0)).xyz;\n#endif\ncP += uCOff;\nvec4 cD = cloth(cP);\nobjectNormal = normalize(objectNormal + vec3(-cD.y, -cD.z, 0.0));')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.z += cD.x + position.z * 0.3 * uCsway * cD.w * sin(uCt * 1.1 + cP.x * 0.3);\ntransformed.x += cD.w * cD.w * uCsway * 0.03 * sin(uCt * 1.3 + cP.x * 0.4);');
    };
    var key = m.customProgramCacheKey ? m.customProgramCacheKey() : '';
    m.customProgramCacheKey = function () { return key + '|understudy-cloth'; };
    m.needsUpdate = true; return m;
  }
  function clothU(top, h) { return { uCt: { value: 0 }, uCsway: { value: 0.1 }, uCmove: { value: 0 }, uCTop: { value: top }, uCH: { value: h }, uCOff: { value: new V3() } }; }
  (function () {
    var g = grp(STAGE, 'understudy: show curtain'), W = SHOWC.w, H = SHOWC.h, nx = Math.round(W / 0.085), ny = 13;
    g.position.set(0, SHOWC.fly, SHOWC.z); g.rotation.y = Math.PI;               // (turned: its own +z, the face with the title and the fringe, toward the house at -z)
    var fold = function (x) { return SHOWC.depth * Math.sin(2 * Math.PI * x / SHOWC.pitch) + 0.018 * Math.sin(2 * Math.PI * x / 1.37 + 1.1); };
    // the cloth: a grid pleated in z; the bottom 0.4 m gathers a little tighter into the pipe pocket
    var pos = [], col = [], uvs = [], idx = [], i, j;
    for (j = 0; j <= ny; j++) for (i = 0; i <= nx; i++) {
      var x = -W / 2 + W * i / nx, y = H * j / ny, f = fold(x) * (j === 0 ? 0.8 : 1), crown = 0.5 + 0.5 * Math.sin(2 * Math.PI * x / SHOWC.pitch);
      pos.push(x, y, f); var c = 0.42 + 0.58 * Math.pow(crown, 0.8); col.push(c, c, c); uvs.push(x, y);   // (UVs in metres: the velour's pile)
    }
    for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) { var a = j * (nx + 1) + i, b = a + 1, c2 = a + nx + 1, d = c2 + 1; idx.push(a, b, d, a, d, c2); }
    var geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); geo.setIndex(idx); geo.computeVertexNormals(); keep(geo);
    var VM = setMaps('velour');                                                  // the velour scan's pile and its crushed-velvet roughness: the folds catch the light in streaks
    var velvet = keep(new THREE.MeshPhysicalMaterial({ color: 0x7a0d14, roughness: 0.9, metalness: 0, vertexColors: true, sheen: 1.0, sheenRoughness: 0.4, sheenColor: new THREE.Color(0xe0707a), emissive: new THREE.Color(0x1c0204), side: THREE.DoubleSide,
      normalMap: VM.normalMap || null, normalScale: new THREE.Vector2(0.6, 0.6), roughnessMap: VM.roughnessMap || null, envMap: envMap, envMapIntensity: 0.25 }));
    velvet.name = 'understudy: show curtain velvet';
    var CU = api.curtainCloth = clothU(H, H); clothPatch(velvet, CU);
    var cloth = mesh(g, geo, velvet, 0, 0, 0); cloth.name = 'show curtain: velvet';
    var gold = keep(new THREE.MeshStandardMaterial({ color: 0xc89a3a, roughness: 0.45, metalness: 0.55, emissive: new THREE.Color(0x221505), envMap: envMap, envMapIntensity: 0.8 })); gold.name = 'understudy: show curtain gold';
    clothPatch(gold, CU);
    // a strip following the folds (the braid, the fringe's heading), y0..y1, standing proud by `out`
    var strip = function (y0, y1, out, m) {
      var p = [], q = [], n = nx; for (var k = 0; k <= n; k++) { var x = -W / 2 + W * k / n, f = fold(x) * 0.8 + out; p.push(x, y0, f, x, y1, f); }
      for (k = 0; k < n; k++) { var a0 = 2 * k; q.push(a0, a0 + 2, a0 + 3, a0, a0 + 3, a0 + 1); }
      var sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); sg.setIndex(q); sg.computeVertexNormals(); keep(sg);
      return mesh(g, sg, m, 0, 0, 0);
    };
    strip(0.38, 0.47, 0.012, gold);                                              // the braid
    strip(0.0, 0.2, 0.016, gold);                                               // the fringe's gimp heading
    // the bullion fringe: twisted cords hanging off the heading, one instanced mesh (a cord every 4 cm)
    var nf = Math.round(W / 0.04), cord = keep(new THREE.CylinderGeometry(0.008, 0.006, 0.2, 3, 1, true)), fr = new THREE.InstancedMesh(cord, gold, nf), M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion();
    for (i = 0; i < nf; i++) { var fx = -W / 2 + (i + 0.5) * W / nf, sw = 0.05 * Math.sin(i * 1.7); M4.compose(new V3(fx, -0.04, fold(fx) * 0.8 + 0.02), Q4.setFromAxisAngle(new V3(0, 0, 1), sw), new V3(1, 1, 1)); fr.setMatrixAt(i, M4); }
    fr.name = 'show curtain: fringe'; g.add(fr);
    // the title, appliquéd in gold on a darker band (decals in the atlas)
    var title = function (text, px, colr, sub) { return function (x, w, h) {
      x.fillStyle = 'rgba(0,0,0,0)'; x.clearRect(0, 0, w, h); x.textAlign = 'center'; x.textBaseline = 'middle';
      x.font = (sub ? '700 ' : '900 ') + Math.round(h * px) + 'px Georgia, "Times New Roman", serif';
      x.lineWidth = Math.max(1, h * 0.05); x.strokeStyle = 'rgba(40,14,0,0.9)'; x.strokeText(text, w / 2, h / 2 + 1, w * 0.96);
      var gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#f6dc8e'); gr.addColorStop(0.5, colr); gr.addColorStop(1, '#8a5d1a'); x.fillStyle = gr; x.fillText(text, w / 2, h / 2 + 1, w * 0.96);
    }; };
    var zf = SHOWC.depth + 0.03;
    var dcs = [decal(g, 8.2, 1.25, title('THE UNDERSTUDY', 0.78, '#d9a944'), 0, 5.35, zf, 0, 0, 0, { hero: true, res: 400 }),
      decal(g, 7.2, 0.42, title('TRANS-SASKATCHEWAN ORCHESTRA', 0.7, '#cfa04a', true), 0, 4.45, zf, 0, 0, 0, { hero: true, res: 400 }),
      decal(g, 2.4, 0.16, function (x, w, h) { var gr = x.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(201,154,58,0)'); gr.addColorStop(0.5, 'rgba(232,196,110,1)'); gr.addColorStop(1, 'rgba(201,154,58,0)'); x.fillStyle = gr; x.fillRect(0, h * 0.35, w, h * 0.3); x.beginPath(); x.arc(w / 2, h / 2, h * 0.32, 0, 7); x.fill(); }, 0, 4.9, zf, 0, 0, 0, { res: 120 })];
    // the letters move with the cloth they are sewn to: each its own copy of its atlas material (the same page: no new texture)
    dcs.forEach(function (dm) { var U2 = Object.assign({}, CU, { uCOff: { value: dm.position.clone() } }); dm.material = clothPatch(keep(dm.material.clone()), U2); });
    g.userData.live = true;                                                     // (never baked into another piece; it moves)
    g.userData.noCollide = true;                                                // (nor in the page's fixed collision grid: flown out it stood in the FOH beams — polish round 2)
    api.showCurtain = 1;
    var CM = { u: 1, t: 0, sway: 0, given: false };
    api.setShowCurtain = function (u) { u = Math.max(0, Math.min(1, +u || 0)); api.showCurtain = u; g.position.y = SHOWC.fly * (1 - u); return api; };
    /* its motion: m = { t (s, the clock the ripples run on), v (its speed, curtain-heights a second, + coming in), sway (0..1: how
       much it moves: 1 while it travels, dying away after) }, from the page's show clock each frame; null hands it back to its
       own (the frame's dt and its own travel: the Curtain button with the show stopped) */
    api.setCurtainMotion = function (m) { CM.given = !!m; if (m) { CU.uCt.value = +m.t || 0; CU.uCmove.value = Math.max(-1, Math.min(1, +m.v || 0)); CU.uCsway.value = 0.12 + 0.88 * Math.max(0, Math.min(1, +m.sway || 0)); } return api; };
    onTick(function (dt) {
      if (CM.given || dt <= 0) { CM.u = api.showCurtain; return; }
      var v = (api.showCurtain - CM.u) / dt; CM.u = api.showCurtain; CM.t += dt;
      CM.sway = Math.max(CM.sway * Math.exp(-dt / 2.2), Math.min(1, Math.abs(v) * 5)); CM.v = (CM.v || 0) + (Math.max(-1, Math.min(1, v * 4)) - (CM.v || 0)) * Math.min(1, dt * 3);
      CU.uCt.value = CM.t; CU.uCmove.value = CM.v; CU.uCsway.value = 0.12 + 0.88 * CM.sway;
    });
    api.setShowCurtain(1);
    api.showCurtainGroup = g;
  })();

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
    if (s === 'loadout') return api.setLoadout(true, LO.T);                // THE LOAD-OUT'S HANDLES (above)
    if (LO.unbaked) loUnbake(false);
    if (s === 'intermission' && api.state !== 'intermission') {             // what the act left out is brought home over the interval's first seconds, not snapped
      DOCK.u0 = DOCK.u; for (var wid in WAGONS) WAGONS[wid].u0 = WAGONS[wid].u;
      Object.keys(PLATS).forEach(function (k) { PLATS[k].top0 = PLATS[k].override ? PLATS[k].top : null; });
    }
    if (s !== api.state && s !== 'bows') Object.keys(PLATS).forEach(function (k) { PLATS[k].override = false; });   // a new state starts from the set's own heights
    api.state = s; ROOT.visible = s !== 'bare'; LI.on = false;
    unfreeze();
    if (s === 'preshow' || s === 'act1') { api._falling = false; applyT(0); trussPose(7.4, 0); setDock(s === 'preshow' ? 0 : DOCK.u); act(1); api.setPlow(s === 'preshow' ? 0 : 1); }   // (Act One from its own top: the truss at its trim, the plow parked — not read back from what the last state left; the page flies the truss in on its clock: setTrussTrim)
    else if (s === 'trussFall') { applyT(0); api._falling = true; api._fallT = 0; if (TRUSS.trim > 6) TRUSS.trim = 3.4; trussPose(TRUSS.trim, 0); act(1); }
    else if (s === 'intermission') { api._falling = false; trussPose(TRUSS.trim, 1); setDock(DOCK.u0 || 0); applyT(api._ip * INTERVAL); act(2); }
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
  function inStageHouse(p) { return p.x > -19.8 && p.x < 16.8 && p.z > -8.4 && p.z < 5.9 && p.y > -0.3 && p.y < FLY - 0.6; }   // set frame: wings included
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
        // in sight: from the house (the stage's opening; the house itself) AND from anywhere a walker can stand backstage (the
        // owner, 2026-12-20: the wings are seen from the walk-around) — the whole stage house on or over the deck, short of the
        // flies; not under the deck (the basement stairs, behind the pit door)
        var seen_ = house ? (v.z < -0.15 || (v.y > -0.3 && v.x > -16.8 && v.x < 19.8 && v.z < 14.1)) : (inViewStage(v) || inStageHouse(v)), vis = g.visible && (!g.parent || g.parent.visible !== false);
        var p = prev[tr.id];
        if (p) {
          if (p.vis !== vis && (seen_ || p.seen)) { pops++; if (pops < 12) err('pops ' + (vis ? 'in' : 'out') + ' in sight: ' + tr.id + ' at ' + Math.round(T) + ' s'); }
          var d = v.distanceTo(p.pos); if (d > 0.7 * step / 0.5 && vis && p.vis) { jumps++; if (!jumpBy[tr.id]) jumpBy[tr.id] = [0, T]; if (d > jumpBy[tr.id][0]) jumpBy[tr.id] = [d, T]; }
        }
        prev[tr.id] = { vis: vis, seen: seen_, pos: v.clone() };
      }
    }
    Object.keys(jumpBy).forEach(function (id) { err('moves too fast (' + (jumpBy[id][0] / step).toFixed(2) + ' m/s): ' + id + ' near ' + Math.round(jumpBy[id][1]) + ' s'); });
    // the act boundaries (2026-12-20): what the interval's top and end show is what Act One and Act Two show — a piece the act's
    // look hides (freeze's `away`) where it stands in sight is a pop at the curtain, seen from the wings
    [['act1', 0], ['act2', INTERVAL]].forEach(function (b) {
      unfreeze(); api.state = 'intermission'; trussPose(TRUSS.trim, 1); applyT(b[1]); var was = {};
      TRACKS.forEach(function (tr) { was[tr.id] = tr.pc.group.visible; });
      api.setState(b[0]);
      TRACKS.forEach(function (tr) { var g = tr.pc.group, house = tr.pc.zone === 'house', p_ = g.position, seenB = house ? (p_.z < -0.15 || (p_.y > -0.3 && p_.z < 14.1)) : (inViewStage(p_) || inStageHouse(p_));
        if (was[tr.id] !== g.visible && seenB) { pops++; err('pops ' + (g.visible ? 'in' : 'out') + ' at the ' + b[0] + ' boundary: ' + tr.id); } });
    });
    unfreeze(); api.state = 'intermission';
    out.timeline = { steps: Math.round(INTERVAL / step) + 1, tracks: TRACKS.length, pops: pops, jumps: jumps };
    // pieces present in one act only must have a track
    for (var id in api.pieces) { var pc = api.pieces[id]; if ((!pc.a1) !== (!pc.a2) && !pc.track) err('one-act piece without a track: ' + id); }
    // the house: nothing on a seat, nothing in a side aisle, cross aisles keep 1.1 m, the pit's things under the deck
    houseRules(Object.keys(api.pieces), [0, INTERVAL]).concat(STATIC_ISSUES).forEach(err);
    // keep-clear floor: the stair landing, the stage-left lane, the pass-door walk (see KC_BOXES)
    (function () {
      STATIC_KC.forEach(err); unfreeze(); api.state = 'intermission';
      var movers = TRACKS.map(function (tr) { return tr.pc; }).concat([api.pieces['truss-a'], api.pieces['truss-b'], api.pieces.lectern, api.pieces.zamboni].filter(Boolean));
      var local = {}, inv = new THREE.Matrix4(), m = new THREE.Matrix4(), run = {}, bad = {};
      applyT(0); ROOT.updateMatrixWorld(true); inv.copy(ROOT.matrixWorld).invert();
      movers.forEach(function (pc) { var g = pc.group, vis = g.visible; g.visible = true; local[pc.id] = kcPoints(g, g); g.visible = vis; });
      function probe(T, tag) {
        ROOT.updateMatrixWorld(true); inv.copy(ROOT.matrixWorld).invert();
        movers.forEach(function (pc) { var g = pc.group, w = null, at = new V3(); if (g.visible && (!g.parent || g.parent.visible !== false)) { m.multiplyMatrices(inv, g.matrixWorld); w = kcTest(pc.id, local[pc.id], m); at.setFromMatrixPosition(m); }
          var key = pc.id, still = run[key] && run[key].distanceTo(at) < 0.1;                  // at rest: in it twice, 5 s apart, not having moved
          if (w && (tag || still) && !bad[key]) bad[key] = pc.id + ' rests in ' + w + (tag ? ' (' + tag + ')' : ' at ' + Math.round(T) + ' s');
          run[key] = w ? at : null; });
      }
      for (var T = 0; T <= INTERVAL + 1e-6; T += 5) { applyT(T); trussPose(TRUSS.trim, 1); probe(T, T === 0 ? 'Act One' : T >= INTERVAL ? 'Act Two' : null); }
      applyT(0); trussPose(TRUSS.trim, 0); Object.keys(WAGONS).forEach(function (wid) { api.setWagon(wid, 1); }); api.setLectern(1); run = {}; probe(0, 'wagons and lectern on');
      Object.keys(WAGONS).forEach(function (wid) { api.setWagon(wid, 0); }); api.setLectern(0);
      for (var k in bad) err(bad[k]);
    })();

    // (code review 2026-12-20: measured in each act with the set shown — at the call it may be hidden, e.g. the camera in another house)
    var draws = {}, rootVis = ROOT.visible; ['act1', 'act2'].forEach(function (st) { api.setState(st); ROOT.visible = true; var cs = countScene(); draws[st] = cs.drawn;
      out.stats.triangles = Math.max(st === 'act1' ? 0 : out.stats.triangles, cs.triangles); out.stats.textureMB = Math.max(st === 'act1' ? 0 : out.stats.textureMB, cs.textureMB); out.stats.textures = Math.max(st === 'act1' ? 0 : out.stats.textures, cs.textures); });
    api.setState('intermission'); ROOT.visible = true; api.intermissionProgress = 0.5; draws.intermission = countScene().drawn;
    out.draws = draws; out.stats.meshes = Math.max(draws.act1, draws.act2);
    if (out.stats.triangles > 400000) err('over the triangle budget: ' + out.stats.triangles + ' (400k)');
    if (out.stats.textureMB > 80) err('over the texture budget: ' + out.stats.textureMB + ' MB (80)');
    if (out.stats.meshes > 500) err('over the draw budget: ' + out.stats.meshes + ' meshes drawn in an act (500)');
    // restore
    api._ip = keepIp; api.setState(keepState); ROOT.visible = rootVis && api.state !== 'bare'; if (keepState === 'trussFall') trussPose(TRUSS.trim, keepFall);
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
  api._atlasInfo = function () { return ATLAS.map(function (p) { return { size: p.c.width, x: p.x, y: p.y, row: p.row, mats: Object.keys(p.mats) }; }); };   // debugging: how full the decal atlas is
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
