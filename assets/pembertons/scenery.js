/* THE HEIST AT PEMBERTON'S: SCENERY  (assets/pembertons/scenery.js)
   The one set of "The Heist at Pemberton's" (Jack's one-act caper musical) on THEATRE 2's stage: the toy department on the
   fourth floor of Pemberton's department store, Christmas Eve 1962, from closing time to dawn.  One plain (classic) script:
   no imports, no bundler, three.js handed in (the pattern of assets/understudy/scenery.js).  docs/pembertons-scenery.md is
   the manual; pembertons-preview.html at the repository root shows it on the real Theatre 2.

     var api = window.PEMBERTONS_SCENERY.build(THREE, { renderer: renderer, gltfLoader: new GLTFLoader() });
     scene.add(api.group);            // already placed at Theatre 2's stage frame origin (world 20, 0.80, 2.30)
     // every frame: api.tick(dt)     (snow, the chasers, eased snow on/off; nothing else moves by itself)

   THE STAGE (measured, from docs/archive/johnny-tremain/set-format.md and set.json's measuredWorld/measuredStage, which were
   read off assets/midtown-auditorium.glb; midtown.html: HOUSE.deckY 0.80, HOUSE.glbArchZ 2.30, HOUSE2.dx 20.0):
     THE FRAME (everything inside this file): origin = the centre of the proscenium opening, ON THE DECK, ON THE PROSCENIUM
     PLANE.  +x = STAGE RIGHT (house left, world +x), +z = UPSTAGE (world +z; the house is -z), +y up, metres.
     TO WORLD: world = (20.00 + x, 0.80 + y, 2.30 + z): a pure translation (no turn, no scale).  api.group sits there.
     Opening x -4.30..+4.30 (8.60 wide), 4.40 high (header underside world y 5.20).  Behind the arch the deck runs 6.60 to the
     back brick (z 6.60; deck to 6.70).  Apron z -2.65..0, x -5.60..+5.95.  Wings: SL x -9.45..-4.30 the full depth; SR
     x +4.30..+9.60 upstage of z 1.6 (only x 4.30..6.00 downstage of it).  Stage doors in the back brick x -1.0..+1.0, 3.40
     high.  The lifts (permanent stage equipment): front x -3.0..3.0, z 0.30..2.70; back x -2.5..2.5, z 3.60..6.00 (this
     show never moves them; the wrap counter, the grotto's platform and the mannequins' platform stand on them).
     Keep-outs kept: the SL stair hole x -9.40..-6.25, z 1.70..6.30 and the worklight walkway x -9.40..-4.30, z 0.65..1.45
     (both offstage of everything here).  Sightlines (set.json): the front row's eye is (0, 0.32, -4.30), the back row's
     (0, 3.10, -16.30); the back row sees about 4.4-4.9 m up any wall behind the arch.
   THE SET'S OWN FRAME OF PIECES: side walls raked in (x = +-(4.25 - 0.11 z)), back wall z 5.20, ceiling 4.98 over the deck,
   the office (UL) and the elevator car (UR) behind the back wall to z 6.45 (the ceiling stays under the venue's hanging iron, 5.10), the train's hidden return in the wings.

   TIME: nothing here uses setTimeout or a clock.  Every piece is a pure function of the value its setter was given; the
   caller (the show) owns time.  tick(dt) only advances the ambient things: the snow's fall, the grotto's chasers, the tree's
   twinkle, and the eased fade of snow(on).
   LIGHT: Theatre 2 has no rig for this show.  The set carries its OWN light field: up to 24 virtual lamps (pendants, night
   lights, the windows, the tree, the safe's lamp, the flashlight, the floor safe's gold, the train's headlamp...) and a
   hemisphere, as uniforms shared by every material of the set (a shader term on MeshStandardMaterial).  A look is a set of
   uniform values: changing look costs nothing, compiles nothing and draws nothing.  Real three.js lights only with
   opts.realLights > 0 (a few, for the actors).  api.patchMaterial(m) lets the game light its actors by the same field. */
(function (root) {
'use strict';
var DEG = Math.PI / 180;
var STAGE = {
  toWorld: [20.0, 0.80, 2.30],
  opening: { x: [-4.30, 4.30], height: 4.40 },
  apron: { z: [-2.65, 0.0], x: [-5.60, 5.95] },
  backBrickZ: 6.60, deckRunsTo: 6.70,
  wingSL: { x: [-9.45, -4.30], z: [0.0, 6.55] },
  wingSR: { x: [4.30, 9.60], z: [1.60, 6.55], downstagePocket: { x: [4.30, 6.00], z: [0.0, 1.50] } },
  stageDoors: { x: [-1.0, 1.0], height: 3.40, z: 6.60 },
  lifts: { front: { x: [-3.0, 3.0], z: [0.30, 2.70] }, back: { x: [-2.5, 2.5], z: [3.60, 6.00] } },
  frontRowEye: [0, 0.32, -4.30], backRowEye: [0, 3.10, -16.30],
  set: { backWallZ: 5.20, ceilingY: 4.98, sideWall: '+-(4.25 - 0.11 z)', alcoveBackZ: 6.45 },
};

function build(THREE, opts) {
  opts = opts || {};
  var BASE = opts.base || 'assets/pembertons/';
  var SHARED = opts.sharedBase || 'assets/understudy/';          // CC0 sets already in the repository (credited there and in our CREDITS.md)
  var V3 = THREE.Vector3, Q = THREE.Quaternion;
  var disposables = [], warnings = [], pending = [];
  var SHADOWS = !!opts.shadows;
  function keep(o) { disposables.push(o); return o; }
  function warn(s) { warnings.push(s); if (opts.verbose) console.warn('pembertons scenery: ' + s); }

  /* ---------------------------------------------------------------- a seeded random, so every build is the same */
  var seed = 7151962;
  function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
  function rr(a, b) { return a + (b - a) * rnd(); }
  function pick(a) { return a[Math.floor(rnd() * a.length) % a.length]; }
  function clamp01(u) { return u < 0 ? 0 : u > 1 ? 1 : u; }
  function smooth(u) { u = clamp01(u); return u * u * (3 - 2 * u); }
  function lerp(a, b, u) { return a + (b - a) * u; }
  function seg01(k, a, b) { return clamp01((k - a) / (b - a)); }

  /* ---------------------------------------------------------------- canvases and procedural surfaces */
  function cnv(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function ctex(c, srgb, rep) {
    var t = new THREE.CanvasTexture(c); if (srgb !== false) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
    t.userData.bytes = c.width * c.height * 4 * 1.33; return keep(t);
  }
  function grime(g, w, h, o) {
    o = o || {};
    var i, n = o.n || 900;
    for (i = 0; i < n; i++) {
      g.fillStyle = 'rgba(' + (o.rgb || '0,0,0') + ',' + rr(0.02, o.a || 0.08).toFixed(3) + ')';
      var s = rr(1, o.s || 3); g.fillRect(rr(0, w), rr(0, h), s, s);
    }
    for (i = 0; i < (o.blots || 30); i++) {
      var x = rr(0, w), y = rr(0, h), r = rr(w * 0.02, w * (o.blotR || 0.12));
      var gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(' + (o.rgb || '0,0,0') + ',' + rr(0.02, o.blotA || 0.10).toFixed(3) + ')');
      gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
  }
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
  function proc(name, size, paint, bump, k) {
    if (PROC[name]) return PROC[name];
    var c = cnv(size[0], size[1]), g = c.getContext('2d'); paint(g, c.width, c.height);
    var r = { map: ctex(c, true, true), canvas: c };
    if (bump) { var hc = cnv(size[0], size[1]); bump(hc.getContext('2d'), hc.width, hc.height, c); r.normalMap = normalFrom(hc, k || 2); }
    return (PROC[name] = r);
  }

  /* ---------------------------------------------------------------- image textures (Poly Haven / ambientCG sets) */
  var texLoader = new THREE.TextureLoader();
  var FILE_TEX = {};
  function fileTex(url, srgb, limit, tint) {
    var key = url + '#' + (limit || 512) + (tint || '');
    if (FILE_TEX[key]) return FILE_TEX[key];
    var t, p = new Promise(function (res) {
      t = texLoader.load(url, function (tx) {
        var im = tx.image, L = limit || 512;
        if (im && im.width && Math.max(im.width, im.height) > L) {
          var k = L / Math.max(im.width, im.height), c = cnv(Math.round(im.width * k), Math.round(im.height * k));
          c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); tx.image = c; tx.needsUpdate = true;
        }
        tx.userData.bytes = tx.image.width * tx.image.height * 4 * 1.33; res(true);
      }, undefined, function () { warn('texture missing: ' + url); res(false); });
    });
    pending.push(p);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.userData.bytes = (limit || 512) * (limit || 512) * 4 * 1.33;          // the estimate until it lands
    return (FILE_TEX[key] = keep(t));
  }
  // [base, folder, diffuse, normal, arm (Poly Haven) | null, roughness, ao]  (ambientCG maps are packed into one like an arm)
  var SETS = {
    walnut: [BASE, 'american_walnut_veneer', 'american_walnut_veneer_diff_1k.jpg', 'american_walnut_veneer_nor_gl_1k.jpg', 'american_walnut_veneer_arm_1k.jpg'],
    teddy: [BASE, 'curly_teddy_natural', 'curly_teddy_natural_diff_1k.jpg', 'curly_teddy_natural_nor_gl_1k.jpg', 'curly_teddy_natural_arm_1k.jpg'],
    parquet: [SHARED, 'herringbone_parquet', 'herringbone_parquet_diff_1k.jpg', 'herringbone_parquet_nor_gl_1k.jpg', 'herringbone_parquet_arm_1k.jpg'],
    cherry: [SHARED, 'lacquered_cherry_wood', 'lacquered_cherry_wood_diff_1k.jpg', 'lacquered_cherry_wood_nor_gl_1k.jpg', 'lacquered_cherry_wood_arm_1k.jpg'],
    velvet: [SHARED, 'velour_velvet', 'velour_velvet_diff_1k.jpg', 'velour_velvet_nor_gl_1k.jpg', 'velour_velvet_arm_1k.jpg'],
    satin: [SHARED, 'crepe_satin', 'crepe_satin_diff_1k.jpg', 'crepe_satin_nor_gl_1k.jpg', 'crepe_satin_arm_1k.jpg'],
    wool: [SHARED, 'poly_wool_herringbone', 'poly_wool_herringbone_diff_1k.jpg', 'poly_wool_herringbone_nor_gl_1k.jpg', 'poly_wool_herringbone_arm_1k.jpg'],
    snow: [SHARED, 'acg_Snow014', 'Snow014_1K-JPG_Color.jpg', 'Snow014_1K-JPG_NormalGL.jpg', null, 'Snow014_1K-JPG_Roughness.jpg', 'Snow014_1K-JPG_AmbientOcclusion.jpg'],
    carpetN: [SHARED, 'acg_Carpet015', null, 'Carpet015_1K-JPG_NormalGL.jpg', null, 'Carpet015_1K-JPG_Roughness.jpg', null],
    paintedWood: [SHARED, 'acg_PaintedWood006B', null, 'PaintedWood006B_1K-JPG_NormalGL.jpg', null, 'PaintedWood006B_1K-JPG_Roughness.jpg', null],
    dented: [SHARED, 'acg_Metal049C', null, 'Metal049C_1K-JPG_NormalGL.jpg', null, 'Metal049C_1K-JPG_Roughness.jpg', null],
  };
  var SET_PX = { parquet: 1024, walnut: 512, teddy: 512 };          // the colour map's size; detail maps at 256
  var USE_FILES = opts.textures !== false, SET_MAPS = {};
  function setMaps(name) {
    if (!USE_FILES) return {};
    if (SET_MAPS[name]) return SET_MAPS[name];
    var s = SETS[name], f = s[0] + 'textures/' + s[1] + '/', r = {}, L = SET_PX[name] || 512;
    if (s[2]) r.map = fileTex(f + s[2], true, L);
    if (s[3]) r.normalMap = fileTex(f + s[3], false, 256);
    if (s[4]) { var arm = fileTex(f + s[4], false, 256); r.roughnessMap = arm; r.aoMap = arm; }
    else if (s[5]) r.roughnessMap = fileTex(f + s[5], false, 256);   // (green channel read by three: a grey map serves)
    return (SET_MAPS[name] = r);
  }
  var TILE = { walnut: 0.9, teddy: 0.22, parquet: 1.6, cherry: 0.7, velvet: 0.5, satin: 0.35, wool: 0.35, snow: 1.2, carpetN: 0.35, paintedWood: 1.1, dented: 0.8 };
  function tileSet(name) { var t = TILE[name] || 1, m = setMaps(name); for (var k in m) m[k].repeat.set(1 / t, 1 / t); return name; }
  for (var sn in SETS) tileSet(sn);

  /* ---------------------------------------------------------------- the environment (reflections for brass and gloss) */
  var envMap = opts.envMap || null;
  if (!envMap && opts.renderer && THREE.PMREMGenerator) {
    try {
      var es = new THREE.Scene(), eg = new THREE.BoxGeometry(1, 1, 1);
      var room = new THREE.Mesh(eg, new THREE.MeshBasicMaterial({ color: 0x2a2118, side: THREE.BackSide })); room.scale.set(30, 12, 30); room.position.y = 4; es.add(room);
      [[0xffe2b0, 4, 9.5, -4, 3, 0.4, 5], [0xffe2b0, -4, 9.5, 2, 3, 0.4, 5], [0xffd090, 0, 9.5, 6, 3, 0.4, 4], [0x8fa8ff, 0, 5, 14, 8, 4, 1.2], [0xfff0d8, -14, 4, 0, 0.5, 3, 2.5], [0xffc070, 12, 3, -8, 2, 2, 1.6]].forEach(function (p) {
        var m = new THREE.Mesh(eg, new THREE.MeshBasicMaterial({ color: new THREE.Color(p[0]).multiplyScalar(p[6]) }));
        m.position.set(p[1], p[2], p[3]); m.scale.set(p[4], p[5], p[4]); es.add(m);
      });
      var fl = new THREE.Mesh(eg, new THREE.MeshBasicMaterial({ color: 0x3a2414 })); fl.scale.set(30, 0.1, 30); fl.position.y = -2; es.add(fl);
      var pm = new THREE.PMREMGenerator(opts.renderer); envMap = keep(pm.fromScene(es, 0.04).texture); pm.dispose();
      es.traverse(function (o) { if (o.material) o.material.dispose(); }); eg.dispose();
    } catch (e) { warn('no environment map: ' + e.message); envMap = null; }
  }

  /* ================================================================ THE SET'S LIGHT FIELD
     NL virtual lamps, shared uniforms.  Per lamp: pos (world xyz, w = r0: the distance inside which it is full strength),
     col (rgb x intensity, w = range: nothing beyond), dir (world unit vector, w = cos of the outer cone; < -1.5 = a point
     lamp), aux (x = cos of the inner cone, y = wrap (soft, 0..1), z = specular share, w = upward-only (1: lights only
     surfaces facing it from below, the floor safe)).  Plus a hemisphere (sky, ground), uSlEnv (the image-based light and the
     scene's own indirect light, tinted and scaled by the look) and uSlGain. */
  var NL = 29;                                                     // 24 the looks' and the practicals' lamps, 24–28 the follow spots (api.follow)
  function vec4s(n) { var a = []; for (var i = 0; i < n; i++) a.push(new THREE.Vector4()); return a; }
  var SL = {
    uSlPos: { value: vec4s(NL) }, uSlCol: { value: vec4s(NL) }, uSlDir: { value: vec4s(NL) }, uSlAux: { value: vec4s(NL) },
    uSlSky: { value: new THREE.Color(0, 0, 0) }, uSlGround: { value: new THREE.Color(0, 0, 0) },
    uSlEnv: { value: new THREE.Color(1, 1, 1) }, uSlGain: { value: 1.0 }, uSlToy: { value: 0 },
  };
  var SL_GLSL_HEAD = '#define SLN ' + NL + '\nuniform vec4 uSlPos[SLN]; uniform vec4 uSlCol[SLN]; uniform vec4 uSlDir[SLN]; uniform vec4 uSlAux[SLN];\n' +
    'uniform vec3 uSlSky; uniform vec3 uSlGround; uniform vec3 uSlEnv; uniform float uSlGain; uniform float uSlToy; varying vec3 vSlW;\n';
  var SL_GLSL_BODY =
    '{\n' +
    '  vec3 slN = normalize(inverseTransformDirection(normal, viewMatrix));\n' +
    '  vec3 slV = normalize(cameraPosition - vSlW);\n' +
    '  vec3 slD = vec3(0.0), slS = vec3(0.0); float slRim = 0.0;\n' +
    '  float slSh = mix(2.0, 400.0, pow(1.0 - clamp(material.roughness, 0.04, 1.0), 2.5));\n' +
    '  for (int i = 0; i < SLN; i++) {\n' +
    '    vec4 C = uSlCol[i]; if (C.w <= 0.0) continue;\n' +
    '    vec4 P = uSlPos[i]; vec3 L = P.xyz - vSlW; float d = length(L); if (d > C.w) continue; L /= max(d, 1e-4);\n' +
    '    float q = d / C.w; q = 1.0 - q * q * q * q; float att = q * q / (1.0 + (d * d) / max(P.w * P.w, 1e-4));\n' +
    '    vec4 D = uSlDir[i]; vec4 A = uSlAux[i];\n' +
    '    if (D.w > -1.5) att *= smoothstep(D.w, A.x, dot(-L, D.xyz));\n' +
    '    att *= mix(A.w, 1.0, smoothstep(-0.25, 0.25, L.y));\n' +
    '    if (att <= 0.0) continue;\n' +
    '    float nl = dot(slN, L); float wr = A.y;\n' +
    '    float ndl = clamp((nl + wr) / (1.0 + wr), 0.0, 1.0);\n' +
    '    slD += C.rgb * att * ndl;\n' +
    '    vec3 H = normalize(L + slV); float sp = pow(max(dot(slN, H), 0.0), slSh) * (slSh + 8.0) / 25.0;\n' +
    '    slS += C.rgb * att * clamp(nl, 0.0, 1.0) * sp * A.z;\n' +
    '    slRim += dot(C.rgb, vec3(0.33)) * att * clamp(nl + 0.6, 0.0, 1.0);\n' +
    '  }\n' +
    '  float slH = slN.y * 0.5 + 0.5; vec3 slAmb = mix(uSlGround, uSlSky, slH);\n' +
    '  reflectedLight.indirectDiffuse *= uSlEnv; reflectedLight.indirectSpecular *= uSlEnv;\n' +
    '  reflectedLight.indirectDiffuse += material.diffuseColor * slAmb * uSlGain;\n' +
    '  reflectedLight.directDiffuse += material.diffuseColor * slD * uSlGain;\n' +
    '  reflectedLight.directSpecular += material.specularColor * slS * uSlGain;\n' +
    '#ifdef SL_TOY\n' +
    '  reflectedLight.indirectDiffuse += material.diffuseColor * uSlToy;\n' +
    '#endif\n' +
    '#ifdef SL_FUR\n' +
    '  float slF = pow(1.0 - abs(dot(slN, slV)), 2.2);\n' +
    '  reflectedLight.directDiffuse += material.diffuseColor * (slRim * 0.55 + dot(slAmb, vec3(0.6))) * slF * uSlGain * vec3(1.15, 1.05, 0.9);\n' +
    '#endif\n' +
    '}\n';
  function patchSL(m, o) {
    o = o || {};
    var prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey;
    m.onBeforeCompile = function (sh, r) {
      if (prev && prev !== THREE.Material.prototype.onBeforeCompile) prev.call(m, sh, r);
      for (var k in SL) sh.uniforms[k] = SL[k];
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSlW;')
        .replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 slW4 = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n slW4 = instanceMatrix * slW4;\n#endif\n vSlW = (modelMatrix * slW4).xyz; }');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + (o.fur ? '#define SL_FUR\n' : '') + (o.toy ? '#define SL_TOY\n' : '') + SL_GLSL_HEAD)
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + SL_GLSL_BODY);
    };
    var tag = 'pem-sl' + (o.fur ? '-fur' : '') + (o.toy ? '-toy' : '') + (m.userData.ew ? '-ew' + m.userData.ew : '');
    m.customProgramCacheKey = function () { return tag + (prevKey && prevKey !== THREE.Material.prototype.customProgramCacheKey ? prevKey.call(m) : ''); };
    m.userData.setLight = true;
    return m;
  }

  /* EDGE WEAR AND VARIATION (the Understudy's): where a chamfered edge turns, the finish is knocked back in patches, and every
     surface varies slowly in tone over the stage, so a run of identical pieces is not one flat colour.  Pure shader. */
  var EW_KIND = { paint: ['vec3(0.42, 0.30, 0.20)', '0.8', '0.0', '0.45'], wood: ['vec3(0.55, 0.38, 0.22)', '0.45', '0.0', '0.35'], metal: ['vec3(0.85, 0.72, 0.45)', '0.25', '1.0', '0.6'], none: ['vec3(0.0)', '1.0', '0.0', '0.0'] };
  var EW_GLSL = 'varying vec3 vEwP;\nfloat ewH(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }\n' +
    'float ewN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);\n' +
    '  return mix(mix(mix(ewH(i), ewH(i + vec3(1,0,0)), f.x), mix(ewH(i + vec3(0,1,0)), ewH(i + vec3(1,1,0)), f.x), f.y), mix(mix(ewH(i + vec3(0,0,1)), ewH(i + vec3(1,0,1)), f.x), mix(ewH(i + vec3(0,1,1)), ewH(i + vec3(1,1,1)), f.x), f.y), f.z); }\n';
  function edgeWear(m, kind, vary) {
    var K = EW_KIND[kind || 'paint'], V = (vary === undefined ? 0.14 : vary).toFixed(3);
    m.onBeforeCompile = function (sh) {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vEwP;')
        .replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 ewW = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n ewW = instanceMatrix * ewW;\n#endif\n vEwP = (modelMatrix * ewW).xyz; }');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + EW_GLSL)
        .replace('#include <map_fragment>', '#include <map_fragment>\nfloat ewE = 0.0;\n{ vec3 ewFn = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));\n' +
          '#ifndef FLAT_SHADED\n  float ewDev = 1.0 - abs(dot(ewFn, normalize(vNormal)));\n#else\n  float ewDev = 0.0;\n#endif\n' +
          '  float ewM = ewN(vEwP * 7.0) * 0.65 + ewN(vEwP * 29.0) * 0.35;\n' +
          '  ewE = smoothstep(0.03, 0.14, ewDev) * smoothstep(0.42, 0.62, ewM) * ' + K[3] + ';\n' +
          '  diffuseColor.rgb *= 1.0 - ' + V + ' * 0.5 + ' + V + ' * ewN(vEwP * 0.45 + 3.7);\n' +
          '  diffuseColor.rgb = mix(diffuseColor.rgb, ' + K[0] + ' * (0.6 + 0.4 * diffuseColor.rgb), ewE); }')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, ' + K[1] + ', ewE);')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, ' + K[2] + ', ewE);');
    };
    m.userData.ew = (kind || 'paint') + V;
    return m;
  }

  /* ---------------------------------------------------------------- materials (shared, by name; every lit one takes the field) */
  var MATS = {}, LIT = [];
  function std(name, p, set, o) {
    if (MATS[name]) return MATS[name];
    o = o || {};
    var p0 = Object.assign({}, p); p = Object.assign({}, p);
    if (set) { var maps = setMaps(set); for (var k in maps) if (p[k] === undefined) p[k] = maps[k]; }
    if (p.normalMap && !p.normalScale) p.normalScale = new THREE.Vector2(o.ns || 1, o.ns || 1);
    if (envMap) { p.envMap = envMap; if (p.envMapIntensity === undefined) p.envMapIntensity = 0.6; }
    var m = new THREE.MeshStandardMaterial(p); m.name = 'pembertons: ' + name; m.userData.params = { p: p0, set: set, o: o };
    if (o.ew) edgeWear(m, o.ew, o.vary);
    patchSL(m, { fur: o.fur, toy: o.toy });
    MATS[name] = keep(m); LIT.push(m); return m;
  }
  function basic(name, p) { if (MATS[name]) return MATS[name]; var m = new THREE.MeshBasicMaterial(p); m.name = 'pembertons: ' + name; MATS[name] = keep(m); return m; }
  function mat(name) { var m = MATS[name]; if (!m) throw new Error('pembertons scenery: no material ' + name); return m; }

  /* ---------------------------------------------------------------- geometry */
  var GEO = {};
  function cached(key, fn) { return GEO[key] || (GEO[key] = keep(fn())); }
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
  // a box with one chamfer on every edge, its normals from the faces either side so it shades as a rounded edge (44 tris)
  function chamferBox(w, h, d, r) {
    return cached('cb' + [w, h, d, r].map(function (v) { return v.toFixed(4); }).join(','), function () {
      var H_ = [w / 2, h / 2, d / 2], I_ = [w / 2 - r, h / 2 - r, d / 2 - r], pos = [], nor = [], e1 = new V3(), e2 = new V3(), fn_ = new V3();
      function fp(k, s) { var p = [s[0] * I_[0], s[1] * I_[1], s[2] * I_[2]], n = [0, 0, 0]; p[k] = s[k] * H_[k]; n[k] = s[k]; return { p: p, n: n }; }
      function tri(a, b, c) {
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
          quad(c(-1, -1), c(1, -1), c(1, 1), c(-1, 1));
          S.forEach(function (su) {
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
  // a rounded box (seg >= 2: three's RoundedBox idea), or a chamfered one (seg 1, the default)
  function rbox(w, h, d, r, seg) {
    seg = seg === undefined ? 1 : seg; r = Math.min(r === undefined ? 0.008 : r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4);
    if (r > 0.0005 && seg === 1) return chamferBox(w, h, d, r);
    return cached('rb' + [w, h, d, r, seg].map(function (v) { return v.toFixed(4); }).join(','), function () {
      var n = seg * 2 + 1, g = new THREE.BoxGeometry(1, 1, 1, n, n, n);
      if (r <= 0.0005) { g.dispose(); return metreUV(new THREE.BoxGeometry(w, h, d)); }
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
  function cyl(rt, rb, h, seg, open) { return cached('cy' + [rt, rb, h, seg, open ? 1 : 0].join(','), function () { return metreUV(new THREE.CylinderGeometry(rt, rb, h, seg || 16, 1, !!open)); }); }
  function sph(r, ws, hs) { return cached('sp' + [r, ws, hs].join(','), function () { return new THREE.SphereGeometry(r, ws || 14, hs || 10); }); }
  function torus(R, r, rs, ts, arc) { return cached('to' + [R, r, rs, ts, arc].join(','), function () { return new THREE.TorusGeometry(R, r, rs || 8, ts || 28, arc || Math.PI * 2); }); }
  function plane(w, h, sx, sy) { return cached('pl' + [w, h, sx, sy].join(','), function () { return new THREE.PlaneGeometry(w, h, sx || 1, sy || 1); }); }
  function lathe(key, pts, seg) { return cached('la' + key, function () { var g = new THREE.LatheGeometry(pts.map(function (p) { return new THREE.Vector2(p[0], p[1]); }), seg || 24); return g; }); }
  // an outline [[x,y],...] (or a THREE.Shape) extruded along z, centred, with a small rounded bevel
  function extrude(key, pts, depth, bevel, curveSeg) {
    return cached('ex' + key, function () {
      var s = pts instanceof THREE.Shape ? pts : null;
      if (!s) { s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (var i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]); }
      var b = bevel === undefined ? 0.006 : bevel;
      var g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.0005, depth - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: curveSeg || 10 });
      g.translate(0, 0, -(depth - 2 * b) / 2); g.computeVertexNormals(); return g;
    });
  }
  // a moulding: a profile [[out, up], ...] (metres; out toward the room, up the wall) swept straight along x for len
  function moulding(key, prof, len) {
    return cached('mo' + key + len.toFixed(3), function () {
      var s = new THREE.Shape(); s.moveTo(0, 0); prof.forEach(function (p) { s.lineTo(p[0], p[1]); }); s.lineTo(0, prof[prof.length - 1][1]); s.lineTo(0, 0);
      var g = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false, curveSegments: 6 });
      // shape x = out (-> z), shape y = up (-> y), extrude z = along (-> x)
      var P = g.attributes.position;
      for (var i = 0; i < P.count; i++) { var sx = P.getX(i), sy = P.getY(i), sz = P.getZ(i); P.setXYZ(i, -(sz - len / 2), sy, sx); }   // (a turn, not a mirror: the faces stay outward)
      g.computeVertexNormals(); return metreUV(g);
    });
  }
  function tube(pts, r, rs, ts, closed) {
    var c = new THREE.CatmullRomCurve3(pts.map(function (p) { return new V3(p[0], p[1], p[2]); }), !!closed, 'centripetal');
    return keep(new THREE.TubeGeometry(c, ts || Math.max(8, pts.length * 6), r, rs || 6, !!closed));
  }
  var UPV = new V3(0, 1, 0);
  function barGeo(a, b, r, seg) {
    var A = new V3(a[0], a[1], a[2]), B = new V3(b[0], b[1], b[2]), d = B.clone().sub(A), len = d.length();
    var g = new THREE.CylinderGeometry(r, r, len, seg || 8, 1, false);
    g.applyMatrix4(new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), new Q().setFromUnitVectors(UPV, d.normalize()), new V3(1, 1, 1)));
    return keep(metreUV(g));
  }

  /* ---------------------------------------------------------------- placing meshes; merging the static ones */
  function mesh(parent, geo, m, x, y, z, rx, ry, rz, sx, sy, sz) {
    var o = new THREE.Mesh(geo, typeof m === 'string' ? mat(m) : m);
    o.position.set(x || 0, y || 0, z || 0); o.rotation.set(rx || 0, ry || 0, rz || 0);
    if (sx !== undefined) o.scale.set(sx, sy === undefined ? sx : sy, sz === undefined ? sx : sz);
    o.castShadow = SHADOWS; o.receiveShadow = SHADOWS; parent.add(o); return o;
  }
  function grp(parent, name, x, y, z, ry) { var g = new THREE.Group(); g.name = name || ''; g.position.set(x || 0, y || 0, z || 0); g.rotation.y = ry || 0; if (parent) parent.add(g); return g; }
  /* merge every static mesh under g (not lamps, not userData.live) into one mesh per material, in g's own frame */
  function bake(g) {
    g.updateMatrixWorld(true);
    var inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), buckets = {}, dead = [];
    (function walk(o) {
      for (var i = 0; i < o.children.length; i++) {
        var c = o.children[i];
        if (c.userData.live) continue;
        if (c.isMesh && !c.isInstancedMesh && !c.isSkinnedMesh && c.material && !Array.isArray(c.material) && !c.userData.lamp) {
          var key = c.material.uuid + (c.geometry.attributes.color ? 'c' : '');
          (buckets[key] || (buckets[key] = { m: c.material, list: [], col: !!c.geometry.attributes.color })).list.push(c); dead.push(c);
        }
        if (c.children.length) walk(c);
      }
    })(g);
    for (var key in buckets) {
      var b = buckets[key], P = [], N = [], U = [], C = [], total = 0, i;
      if (b.list.length === 1 && b.list[0].parent === g) { dead.splice(dead.indexOf(b.list[0]), 1); continue; }
      for (i = 0; i < b.list.length; i++) {
        var c = b.list[i], geo = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone();
        if (!geo.attributes.normal) geo.computeVertexNormals();
        geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, c.matrixWorld));
        P.push(geo.attributes.position.array); N.push(geo.attributes.normal.array);
        U.push(geo.attributes.uv ? geo.attributes.uv.array : new Float32Array(geo.attributes.position.count * 2));
        if (b.col) C.push(geo.attributes.color ? geo.attributes.color.array : new Float32Array(geo.attributes.position.count * 3).fill(1));
        total += geo.attributes.position.count; geo.dispose();
      }
      var pa = new Float32Array(total * 3), na = new Float32Array(total * 3), ua = new Float32Array(total * 2), ca = b.col ? new Float32Array(total * 3) : null, o3 = 0, o2 = 0;
      for (i = 0; i < P.length; i++) { pa.set(P[i], o3); na.set(N[i], o3); ua.set(U[i], o2); if (ca) ca.set(C[i], o3); o3 += P[i].length; o2 += U[i].length; }
      var G = keep(new THREE.BufferGeometry());
      G.setAttribute('position', new THREE.BufferAttribute(pa, 3)); G.setAttribute('normal', new THREE.BufferAttribute(na, 3)); G.setAttribute('uv', new THREE.BufferAttribute(ua, 2));
      if (ca) G.setAttribute('color', new THREE.BufferAttribute(ca, 3));
      G.computeBoundingSphere();
      var M = new THREE.Mesh(G, b.m); M.name = g.name + ' / ' + b.m.name; M.castShadow = SHADOWS; M.receiveShadow = SHADOWS;
      if (b.m.transparent) M.renderOrder = 2;
      g.add(M);
    }
    for (var j = 0; j < dead.length; j++) dead[j].parent.remove(dead[j]);
    return g;
  }
  // paint a geometry's vertices one colour (for vertex-coloured, merged toys)
  function vcol(g, hex) {
    g = g.index ? g.toNonIndexed() : g.clone(); keep(g);
    var c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (var i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    return g;
  }
  // concatenate geometries (each placed by a matrix) into one (position, normal, uv, optional colour)
  function mergeInto(parts) {
    var list = parts.map(function (p) {
      var g = p.g.index ? p.g.toNonIndexed() : p.g.clone();
      if (!g.attributes.normal) g.computeVertexNormals();
      if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      if (p.m) g.applyMatrix4(p.m);
      if (p.c !== undefined) { var c = new THREE.Color(p.c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (var i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); }
      return g;
    });
    var hasC = list.some(function (g) { return !!g.attributes.color; });
    var n = 0; list.forEach(function (g) { n += g.attributes.position.count; });
    var P_ = new Float32Array(n * 3), N_ = new Float32Array(n * 3), U_ = new Float32Array(n * 2), C_ = hasC ? new Float32Array(n * 3).fill(1) : null, o = 0;
    list.forEach(function (g) { P_.set(g.attributes.position.array, o * 3); N_.set(g.attributes.normal.array, o * 3); U_.set(g.attributes.uv.array, o * 2); if (C_ && g.attributes.color) C_.set(g.attributes.color.array, o * 3); o += g.attributes.position.count; g.dispose(); });
    var G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P_, 3)); G.setAttribute('normal', new THREE.BufferAttribute(N_, 3)); G.setAttribute('uv', new THREE.BufferAttribute(U_, 2));
    if (C_) G.setAttribute('color', new THREE.BufferAttribute(C_, 3));
    G.computeBoundingSphere(); return keep(G);
  }
  function M4(x, y, z, rx, ry, rz, sx, sy, sz) {
    return new THREE.Matrix4().compose(new V3(x || 0, y || 0, z || 0), new Q().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)), new V3(sx === undefined ? 1 : sx, sy === undefined ? (sx === undefined ? 1 : sx) : sy, sz === undefined ? (sx === undefined ? 1 : sx) : sz));
  }

  /* ---------------------------------------------------------------- SIGNED DISTANCE SHAPES, MESHED (surface nets)
     The soft things (the bear, the mannequins, the rocking horse) are one smooth surface each, blended with a smooth minimum:
     no spheres stuck together.  sdfMesh(f, box, cell) evaluates f on a grid, puts one vertex per crossing cell (at the mean
     of its edge crossings), joins them in quads, and takes normals from f's gradient. */
  function smin(a, b, k) { var h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; }
  function smax(a, b, k) { return -smin(-a, -b, k); }
  function sdEll(px, py, pz, cx, cy, cz, rx, ry, rz) {           // an ellipsoid (the usual bound-corrected estimate)
    var x = (px - cx) / rx, y = (py - cy) / ry, z = (pz - cz) / rz, k0 = Math.sqrt(x * x + y * y + z * z);
    var x1 = x / rx, y1 = y / ry, z1 = z / rz, k1 = Math.sqrt(x1 * x1 + y1 * y1 + z1 * z1);
    return k1 > 1e-9 ? k0 * (k0 - 1) / k1 : -Math.min(rx, ry, rz);
  }
  function sdCap(px, py, pz, ax, ay, az, bx, by, bz, ra, rb) {   // a capsule from a (radius ra) to b (radius rb)
    var pax = px - ax, pay = py - ay, paz = pz - az, bax = bx - ax, bay = by - ay, baz = bz - az;
    var h = Math.max(0, Math.min(1, (pax * bax + pay * bay + paz * baz) / (bax * bax + bay * bay + baz * baz)));
    var dx = pax - bax * h, dy = pay - bay * h, dz = paz - baz * h;
    return Math.sqrt(dx * dx + dy * dy + dz * dz) - (ra + (rb - ra) * h);
  }
  function sdfMesh(f, box, cell, colourFn, aoD) {
    var x0 = box[0], y0 = box[1], z0 = box[2], nx = Math.ceil((box[3] - x0) / cell) + 1, ny = Math.ceil((box[4] - y0) / cell) + 1, nz = Math.ceil((box[5] - z0) / cell) + 1;
    var F = new Float32Array(nx * ny * nz), i, j, k;
    function I(a, b, c) { return (c * ny + b) * nx + a; }
    for (k = 0; k < nz; k++) for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) F[I(i, j, k)] = f(x0 + i * cell, y0 + j * cell, z0 + k * cell);
    var VI = new Int32Array((nx - 1) * (ny - 1) * (nz - 1)).fill(-1), pos = [];
    function C(a, b, c) { return (c * (ny - 1) + b) * (nx - 1) + a; }
    var E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    var cv = new Float32Array(8);
    for (k = 0; k < nz - 1; k++) for (j = 0; j < ny - 1; j++) for (i = 0; i < nx - 1; i++) {
      var mask = 0, q;
      for (q = 0; q < 8; q++) { cv[q] = F[I(i + (q & 1), j + ((q >> 1) & 1), k + ((q >> 2) & 1))]; if (cv[q] < 0) mask |= 1 << q; }
      if (mask === 0 || mask === 255) continue;
      var sx = 0, sy = 0, sz = 0, n = 0;
      for (q = 0; q < 12; q++) {
        var a = E[q][0], b = E[q][1];
        if ((cv[a] < 0) === (cv[b] < 0)) continue;
        var t = cv[a] / (cv[a] - cv[b]);
        sx += (a & 1) + ((b & 1) - (a & 1)) * t; sy += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; sz += ((a >> 2) & 1) + (((b >> 2) & 1) - ((a >> 2) & 1)) * t; n++;
      }
      VI[C(i, j, k)] = pos.length / 3;
      pos.push(x0 + (i + sx / n) * cell, y0 + (j + sy / n) * cell, z0 + (k + sz / n) * cell);
    }
    var idx = [];
    function quad(a, b, c, d, flip) { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d); }
    for (k = 0; k < nz - 1; k++) for (j = 0; j < ny - 1; j++) for (i = 0; i < nx - 1; i++) {
      var v0 = F[I(i, j, k)] < 0;
      if (j > 0 && k > 0 && v0 !== (F[I(i + 1, j, k)] < 0)) quad(VI[C(i, j - 1, k - 1)], VI[C(i, j, k - 1)], VI[C(i, j, k)], VI[C(i, j - 1, k)], !v0);
      if (i > 0 && k > 0 && v0 !== (F[I(i, j + 1, k)] < 0)) quad(VI[C(i - 1, j, k - 1)], VI[C(i - 1, j, k)], VI[C(i, j, k)], VI[C(i, j, k - 1)], !v0);
      if (i > 0 && j > 0 && v0 !== (F[I(i, j, k + 1)] < 0)) quad(VI[C(i - 1, j - 1, k)], VI[C(i, j - 1, k)], VI[C(i, j, k)], VI[C(i - 1, j, k)], !v0);
    }
    var nor = new Float32Array(pos.length), e = cell * 0.5, col = (colourFn || aoD) ? new Float32Array(pos.length) : null, cc = new THREE.Color();
    for (q = 0; q < pos.length; q += 3) {
      var px = pos[q], py = pos[q + 1], pz = pos[q + 2];
      var gx = f(px + e, py, pz) - f(px - e, py, pz), gy = f(px, py + e, pz) - f(px, py - e, pz), gz = f(px, py, pz + e) - f(px, py, pz - e);
      var l = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1; nor[q] = gx / l; nor[q + 1] = gy / l; nor[q + 2] = gz / l;
      if (col) {
        if (colourFn) colourFn(px, py, pz, nor[q], nor[q + 1], nor[q + 2], cc); else cc.setRGB(1, 1, 1);
        if (aoD) {                                                     // ambient occlusion: how much the shape closes in along the normal
          var occ = 0;
          for (var ai = 1; ai <= 3; ai++) { var h = aoD * ai / 3, fv = f(px + nor[q] * h, py + nor[q + 1] * h, pz + nor[q + 2] * h); occ += Math.max(0, h - fv) / h / ai; }
          var aoK = Math.max(0.38, 1 - occ * 0.85); cc.multiplyScalar(aoK);
        }
        col[q] = cc.r; col[q + 1] = cc.g; col[q + 2] = cc.b;
      }
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    if (col) g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setIndex(idx); metreUV(g); g.computeBoundingSphere();
    return keep(g);
  }

  /* ---------------------------------------------------------------- words, decals, glows */
  var FONT_SERIF = '"Georgia", "Times New Roman", serif', FONT_SCRIPT = '"Brush Script MT", "Segoe Script", "Georgia", cursive', FONT_DECO = '"Bodoni MT", "Didot", "Georgia", serif', FONT_SANS = '"Futura", "Century Gothic", "Arial", sans-serif';
  function fitText(g, text, x, y, w, h, font, weight, align) {
    var size = h; g.font = (weight || 'bold') + ' ' + size + 'px ' + font;
    var tw = g.measureText(text).width; if (tw > w) { size *= w / tw; g.font = (weight || 'bold') + ' ' + size + 'px ' + font; }
    g.textAlign = align || 'center'; g.textBaseline = 'middle'; g.fillText(text, x, y); return size;
  }
  // the decal atlas: printed faces share 1024 px pages, one material per page and kind, so a piece's decals merge
  var ATLAS = [], ATLAS_SIZE = 1024, ATLAS_PAD = 4;
  function atlasPage() { var c = cnv(ATLAS_SIZE, ATLAS_SIZE), t = ctex(c, true, false); var pg = { c: c, g: c.getContext('2d'), t: t, x: 0, y: 0, row: 0, mats: {}, n: ATLAS.length }; ATLAS.push(pg); return pg; }
  function atlasAlloc(W, H) {
    var pg = ATLAS[ATLAS.length - 1] || atlasPage();
    if (pg.x + W + ATLAS_PAD > pg.c.width) { pg.x = 0; pg.y += pg.row + ATLAS_PAD; pg.row = 0; }
    if (pg.y + H + ATLAS_PAD > pg.c.height) { pg = atlasPage(); }
    var r = { pg: pg, x: pg.x, y: pg.y, w: W, h: H }; pg.x += W + ATLAS_PAD; pg.row = Math.max(pg.row, H); return r;
  }
  function atlasMat(pg, o) {
    var key = (o.opaque ? 'o' : 't') + (o.emissive ? 'e' + o.emissive : '') + (o.side === THREE.DoubleSide ? 'd' : '') + (o.rough || '') + (o.metal || '');
    if (pg.mats[key]) return pg.mats[key];
    var p = { map: pg.t, transparent: !o.opaque, alphaTest: o.opaque ? 0 : 0.03, roughness: o.rough === undefined ? 0.7 : o.rough, metalness: o.metal || 0,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, depthWrite: !!o.opaque, side: o.side || THREE.FrontSide };
    if (o.emissive) { p.emissive = new THREE.Color(0xffffff); p.emissiveMap = pg.t; p.emissiveIntensity = o.emissive; }
    return (pg.mats[key] = std('atlas ' + pg.n + ' ' + key, p));
  }
  function decal(parent, w, h, paint, x, y, z, rx, ry, rz, o) {
    o = o || {};
    var cap = o.res || 240, k = cap / Math.max(w, h), W = Math.max(16, Math.round(w * k)), H = Math.max(16, Math.round(h * k));
    var tmp = cnv(W, H); paint(tmp.getContext('2d'), W, H);
    var r = atlasAlloc(W, H); r.pg.g.drawImage(tmp, r.x, r.y);
    if (o.opaque) {
      r.pg.g.drawImage(tmp, 0, 0, 1, H, r.x - 2, r.y, 2, H); r.pg.g.drawImage(tmp, W - 1, 0, 1, H, r.x + W, r.y, 2, H);
      r.pg.g.drawImage(tmp, 0, 0, W, 1, r.x, r.y - 2, W, 2); r.pg.g.drawImage(tmp, 0, H - 1, W, 1, r.x, r.y + H, W, 2);
    }
    r.pg.t.needsUpdate = true;
    var geo = new THREE.PlaneGeometry(w, h), uv = geo.attributes.uv, S_ = r.pg.c.width;
    for (var i = 0; i < uv.count; i++) uv.setXY(i, (r.x + uv.getX(i) * W) / S_, 1 - (r.y + (1 - uv.getY(i)) * H) / S_);
    keep(geo);
    var d = mesh(parent, geo, atlasMat(r.pg, o), x, y, z, rx, ry, rz); d.castShadow = false; d.renderOrder = 1; return d;
  }
  // a texture of its own (a canvas), for big printed surfaces
  function canvasMat(name, w, h, paint, p, o) {
    if (MATS[name]) return MATS[name];
    var c = cnv(w, h); paint(c.getContext('2d'), w, h); var t = ctex(c, true, !!(o && o.repeat));
    return std(name, Object.assign({ map: t, roughness: 0.75 }, p || {}), null, o);
  }
  var GLOW = null;
  function glowTex() {
    if (GLOW) return GLOW;
    var c = cnv(128, 128), g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.1, 'rgba(255,255,255,0.7)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.16)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128); GLOW = ctex(c, true); return GLOW;
  }
  function glowPoints(parent, pts, size, colour) {
    var g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute([].concat.apply([], pts), 3));
    var m = keep(new THREE.PointsMaterial({ map: glowTex(), color: new THREE.Color(colour), size: size, sizeAttenuation: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    var p = new THREE.Points(g, m); p.userData.lamp = true; p.renderOrder = 5; parent.add(p); return p;
  }
  var BLOB = null;
  function blob(parent, w, d, x, y, z, ry, op) {
    if (!BLOB) {
      var c = cnv(128, 128), g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 4, 64, 64, 64);
      gr.addColorStop(0, 'rgba(0,0,0,0.9)'); gr.addColorStop(0.5, 'rgba(0,0,0,0.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
      BLOB = basic('contact shadow', { map: ctex(c, false), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, opacity: 0.7 });
    }
    var b = new THREE.Mesh(plane(1, 1), BLOB); b.rotation.set(-Math.PI / 2, 0, ry || 0); b.position.set(x || 0, (y || 0) + 0.004, z || 0); b.scale.set(w * 1.4, d * 1.4, 1);
    b.renderOrder = 1; parent.add(b); return b;
  }
  var BEAMT = null;
  function beamTex() {
    if (BEAMT) return BEAMT;
    var c = cnv(64, 256), g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.2, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
    var hg = g.createLinearGradient(0, 0, 64, 0); hg.addColorStop(0, 'rgba(0,0,0,1)'); hg.addColorStop(0.5, 'rgba(0,0,0,0)'); hg.addColorStop(1, 'rgba(0,0,0,1)');
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = hg; g.globalAlpha = 0.7; g.fillRect(0, 0, 64, 256);
    BEAMT = ctex(c, true); return BEAMT;
  }
  // a soft beam: an open cone from the lens (y 0) to len along -y of its own frame; turn it with setBeam
  function beamMesh(parent, r0, r1, colour) {
    var g = keep(new THREE.CylinderGeometry(r0, r1, 1, 28, 1, true)); g.translate(0, -0.5, 0);
    var m = keep(new THREE.MeshBasicMaterial({ map: beamTex(), color: new THREE.Color(colour), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, opacity: 0.2 }));
    m.forceSinglePass = true;
    var b = new THREE.Mesh(g, m); b.userData.lamp = true; b.renderOrder = 6; parent.add(b); return b;
  }
  function aimBeam(b, from, to, len) {
    var a = new V3().fromArray(from), t = new V3().fromArray(to), d = t.clone().sub(a), L = len || d.length();
    b.position.copy(a); b.quaternion.setFromUnitVectors(new V3(0, -1, 0), d.normalize()); b.scale.set(1, L, 1);
  }

  /* ---------------------------------------------------------------- lamps (an emissive lens, a glow, a virtual light) */
  var lamps = {}, lampList = [];
  function lensMat(colour) { var m = keep(new THREE.MeshBasicMaterial({ color: new THREE.Color(colour) })); m.userData.lens = true; return m; }
  function lamp(id, o) {
    var e = { id: id, level: 0, colour: new THREE.Color(o.color || 0xffe2a8), home: new THREE.Color(o.color || 0xffe2a8), mats: o.mats || [], glows: o.glows || [], off: new THREE.Color(o.off === undefined ? 0x2a2620 : o.off), base: o.base || 1,
      set: function (k, colour) {
        if (colour !== undefined && colour !== null) e.colour.set(colour);
        if (k !== undefined && k !== null) e.level = k;
        var L = Math.max(0, e.level), on = L > 0.004;
        e.mats.forEach(function (m) { if (m.color) m.color.copy(e.off).lerp(e.colour.clone().multiplyScalar(e.base * (0.35 + 1.3 * Math.min(1.4, L))), Math.min(1, L * 1.6)); });
        e.glows.forEach(function (gl) { gl.visible = on; gl.material.color.copy(e.colour); gl.material.opacity = Math.min(1, (gl.userData.op || 0.9) * L); });
        if (o.extra) o.extra(L, e.colour);
        return e;
      } };
    lamps[id] = e; lampList.push(e); e.set(0); return e;
  }

  /* ---------------------------------------------------------------- GLB models (optional upgrades from the repository) */
  var loadModel = null;
  if (opts.gltfLoader) loadModel = function (url, ok, bad) { opts.gltfLoader.load(url, ok, undefined, bad); };
  var MODELS = {}, modelsUsed = {};
  function shrinkTex(t, L) {
    if (!t || !t.image || t.userData.shrunk) return;
    var im = t.image, w = im.width, h = im.height; if (!w || Math.max(w, h) <= L) { t.userData.bytes = (w * h * 4 * 1.33) || 0; return; }
    var k = L / Math.max(w, h), c = cnv(Math.round(w * k), Math.round(h * k)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    t.image = c; t.needsUpdate = true; t.userData.shrunk = true; t.userData.bytes = c.width * c.height * 4 * 1.33;
  }
  function model(url) {
    if (!loadModel) return null;
    if (MODELS[url]) return MODELS[url];
    var p = new Promise(function (res) {
      loadModel(url, function (gl) {
        var sc = gl.scene || gl;
        sc.traverse(function (o) {
          if (!o.isMesh) return;
          var ms = Array.isArray(o.material) ? o.material : [o.material];
          ms.forEach(function (m) { ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap'].forEach(function (k) { if (m[k]) { shrinkTex(m[k], 256); keep(m[k]); } });
            if (envMap && m.isMeshStandardMaterial) { m.envMap = envMap; m.envMapIntensity = 0.6; } if (m.isMeshStandardMaterial && !m.userData.setLight) { patchSL(m); LIT.push(m); } keep(m); });
          keep(o.geometry);
        });
        res(sc);
      }, function () { warn('model missing: ' + url); res(null); });
    });
    pending.push(p); MODELS[url] = p; return p;
  }
  function upgrade(url, standIn, parent, fit) {
    var p = model(url); if (!p) return;
    standIn.userData.live = true;
    p.then(function (sc) {
      if (!sc) return;
      var o = fit(sc.clone(true)); if (!o) return;
      parent.add(o); standIn.visible = false; modelsUsed[url] = (modelsUsed[url] || 0) + 1;
    });
  }
  // a model recentred on its floor footprint and scaled to a height
  function fitModel(sc, h) {
    sc.position.set(0, 0, 0); sc.updateMatrixWorld(true);
    var bb = new THREE.Box3().setFromObject(sc), sz = bb.getSize(new V3()), k = h ? h / sz.y : 1, w = new THREE.Group();
    sc.scale.setScalar(k); sc.position.set(-(bb.min.x + bb.max.x) / 2 * k, -bb.min.y * k, -(bb.min.z + bb.max.z) / 2 * k); w.add(sc); return w;
  }

  /* ================================================================ THE API OBJECT (early, so pieces can register on it) */
  var api = { group: new THREE.Group(), STAGE: STAGE, lamps: lamps, warnings: warnings, pieces: {}, values: {}, beams: opts.beams !== false };
  api.group.name = 'pembertons: scenery';
  var ROOT = api.group;
  if (opts.place !== false) ROOT.position.set(STAGE.toWorld[0], STAGE.toWorld[1], STAGE.toWorld[2]);
  var SET = grp(ROOT, 'pembertons: set');
  function toWorld(x, y, z) { ROOT.updateMatrixWorld(true); return new V3(x, y, z).applyMatrix4(ROOT.matrixWorld); }
  api.toWorld = function (x, y, z) { return toWorld(x, y, z).toArray().map(function (v) { return Math.round(v * 1000) / 1000; }); };
  api.patchMaterial = function (m) { if (!m.userData.setLight) patchSL(m); m.needsUpdate = true; return m; };
  api.lightUniforms = SL;

  /* ================================================================ SURFACES */
  var RK = 0.11;                                                     // the side walls' rake: 0.11 m in for every metre upstage (opens the shelves to the house)
  function wallX(z) { return 4.25 - RK * z; }                        // the side walls' face, either side (raked in upstage)
  var RAKE = Math.atan(RK);
  // damask wallpaper: a deep olive ground, a two-tone gold flock medallion on a half-drop, a fine stripe (tiles every 0.53 m)
  var WALLPAPER = proc('wallpaper', [512, 512], function (g, w, h) {
    g.fillStyle = '#34402a'; g.fillRect(0, 0, w, h);
    for (var s = 0; s < w; s += 6) { g.fillStyle = s % 12 ? 'rgba(0,0,0,0.05)' : 'rgba(255,240,200,0.03)'; g.fillRect(s, 0, 2, h); }
    function leaf(x, y, len, ang, wid) { g.save(); g.translate(x, y); g.rotate(ang); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * 0.5, -wid, len, 0); g.quadraticCurveTo(len * 0.5, wid, 0, 0); g.fill(); g.restore(); }
    function scroll(x, y, r, a0, a1, lw) { g.lineWidth = lw; g.beginPath(); g.arc(x, y, r, a0, a1); g.stroke(); }
    function damask(cx, cy, k) {
      g.save(); g.translate(cx, cy); g.scale(k, k);
      var gold = g.createLinearGradient(0, -110, 0, 110); gold.addColorStop(0, '#9a8450'); gold.addColorStop(0.5, '#7a6838'); gold.addColorStop(1, '#8e7a46');
      g.fillStyle = gold; g.strokeStyle = gold;
      for (var side = -1; side <= 1; side += 2) {
        g.save(); g.scale(side, 1);
        scroll(30, -40, 26, Math.PI * 0.9, Math.PI * 2.2, 5); scroll(26, 44, 22, -Math.PI * 0.2, Math.PI * 1.1, 5);
        scroll(54, -8, 12, Math.PI * 0.5, Math.PI * 1.9, 4);
        leaf(6, -92, 46, -0.9, 9); leaf(10, -70, 40, -0.35, 8); leaf(40, -62, 34, 0.6, 7); leaf(52, 18, 40, 0.4, 9); leaf(14, 82, 44, 0.7, 9); leaf(46, 70, 30, -0.6, 7);
        leaf(4, 10, 30, -0.2, 6); leaf(60, -34, 26, -1.2, 6);
        g.beginPath(); g.arc(30, -40, 6, 0, Math.PI * 2); g.fill(); g.beginPath(); g.arc(26, 44, 5, 0, Math.PI * 2); g.fill();
        g.restore();
      }
      g.beginPath(); g.ellipse(0, 0, 10, 26, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.moveTo(0, -112); g.quadraticCurveTo(14, -96, 0, -78); g.quadraticCurveTo(-14, -96, 0, -112); g.fill();
      g.beginPath(); g.moveTo(0, 112); g.quadraticCurveTo(12, 96, 0, 84); g.quadraticCurveTo(-12, 96, 0, 112); g.fill();
      g.restore();
    }
    [[0.25, 0.25], [0.75, 0.75], [1.25, 0.25], [-0.25, 0.75], [0.25, 1.25], [0.75, -0.25], [-0.25, -0.25], [1.25, 1.25], [1.25, -0.25], [-0.25, 1.25]].forEach(function (p) { damask(p[0] * w, p[1] * h, 0.95); });
    g.fillStyle = 'rgba(160,140,90,0.5)';
    [[0.75, 0.25], [0.25, 0.75], [-0.25, 0.25], [1.25, 0.75], [0.75, 1.25], [0.25, -0.25]].forEach(function (p) { g.save(); g.translate(p[0] * w, p[1] * h); for (var i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.beginPath(); g.ellipse(0, -10, 4, 9, 0, 0, Math.PI * 2); g.fill(); } g.restore(); });
    grime(g, w, h, { n: 2200, a: 0.05, blots: 20, blotA: 0.05, rgb: '20,16,8' });
  }, function (g, w, h, c) {
    g.fillStyle = '#7a7a7a'; g.fillRect(0, 0, w, h);
    var d = c.getContext('2d').getImageData(0, 0, w, h).data, o = g.createImageData(w, h);
    for (var i = 0; i < d.length; i += 4) { var v = d[i] > 95 ? 160 : 112; o.data[i] = o.data[i + 1] = o.data[i + 2] = v + (Math.random() * 10); o.data[i + 3] = 255; }
    g.putImageData(o, 0, 0);
  }, 1.2);
  WALLPAPER.map.repeat.set(1 / 0.42, 1 / 0.42); WALLPAPER.normalMap.repeat.set(1 / 0.42, 1 / 0.42);
  // pressed tin: a 0.6 m square of raised rosette, bead and egg-and-dart border (its height becomes the normal map)
  var TIN = proc('tin', [256, 256], function (g, w, h) {
    g.fillStyle = '#ddd0b0'; g.fillRect(0, 0, w, h); grime(g, w, h, { n: 600, a: 0.05, blots: 10, blotA: 0.06, rgb: '60,40,20' });
  }, function (g, w, h) {
    g.fillStyle = '#606060'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#e0e0e0'; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, h - 20);
    g.lineWidth = 3; g.strokeStyle = '#b0b0b0'; g.strokeRect(24, 24, w - 48, h - 48);
    for (var i = 0; i < 16; i++) { var a = i / 16 * Math.PI * 2; g.fillStyle = '#c8c8c8'; g.beginPath(); g.ellipse(w / 2 + Math.cos(a) * 46, h / 2 + Math.sin(a) * 46, 16, 7, a, 0, Math.PI * 2); g.fill(); }
    var rg = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, 30); rg.addColorStop(0, '#ffffff'); rg.addColorStop(1, '#707070'); g.fillStyle = rg; g.beginPath(); g.arc(w / 2, h / 2, 30, 0, Math.PI * 2); g.fill();
    for (var b = 0; b < 4; b++) for (var j = 0; j < 9; j++) { var t = 40 + j * 22, pts = [[t, 17], [t, h - 17], [17, t], [w - 17, t]][b]; g.fillStyle = '#d8d8d8'; g.beginPath(); g.arc(pts[0], pts[1], 4, 0, Math.PI * 2); g.fill(); }
    [[40, 40], [w - 40, 40], [40, h - 40], [w - 40, h - 40]].forEach(function (p) { g.fillStyle = '#bdbdbd'; g.beginPath(); g.arc(p[0], p[1], 10, 0, Math.PI * 2); g.fill(); });
  }, 3);
  TIN.map.repeat.set(1 / 0.6, 1 / 0.6); TIN.normalMap.repeat.set(1 / 0.6, 1 / 0.6);
  // the rug: oxblood field, a gold and navy border, a medallion (one texture over the whole rug)
  function rugPaint(g, w, h) {
    g.fillStyle = '#6e1418'; g.fillRect(0, 0, w, h);
    function frame(m, col, lw) { g.strokeStyle = col; g.lineWidth = lw; g.strokeRect(m, m, w - 2 * m, h - 2 * m); }
    g.fillStyle = '#1c2440'; g.fillRect(22, 22, w - 44, h - 44); g.fillStyle = '#6e1418'; g.fillRect(74, 74, w - 148, h - 148);
    frame(16, '#c9a050', 8); frame(26, '#e0c27a', 3); frame(70, '#c9a050', 6); frame(80, '#e0c27a', 2);
    for (var i = 0; i < 40; i++) {                                     // the border's running motif
      var t = (i + 0.5) / 40;
      [[22 + t * (w - 44), 48], [22 + t * (w - 44), h - 48], [48, 22 + t * (h - 44)], [w - 48, 22 + t * (h - 44)]].forEach(function (p) {
        g.fillStyle = '#c9a050'; g.beginPath(); g.moveTo(p[0], p[1] - 14); g.lineTo(p[0] + 9, p[1]); g.lineTo(p[0], p[1] + 14); g.lineTo(p[0] - 9, p[1]); g.closePath(); g.fill();
        g.fillStyle = '#8c1c22'; g.beginPath(); g.arc(p[0], p[1], 4, 0, Math.PI * 2); g.fill();
      });
    }
    g.save(); g.translate(w / 2, h / 2);
    for (var r = 5; r >= 1; r--) { g.fillStyle = ['#6e1418', '#c9a050', '#1c2440', '#e0c27a', '#8c1c22', '#c9a050'][r]; g.beginPath(); for (var a = 0; a <= 64; a++) { var an = a / 64 * Math.PI * 2, rr2 = r * 38 * (1 + 0.12 * Math.sin(an * 8)); g.lineTo(Math.cos(an) * rr2 * 1.25, Math.sin(an) * rr2); } g.fill(); }
    g.restore();
    for (var c = 0; c < 4; c++) { g.save(); g.translate(c % 2 ? w - 130 : 130, c < 2 ? 130 : h - 130); g.fillStyle = '#c9a050'; g.beginPath(); for (var a2 = 0; a2 <= 32; a2++) { var an2 = a2 / 32 * Math.PI * 2, r3 = 34 * (1 + 0.25 * Math.sin(an2 * 6)); g.lineTo(Math.cos(an2) * r3, Math.sin(an2) * r3); } g.fill(); g.restore(); }
    grime(g, w, h, { n: 5000, a: 0.06, s: 2, blots: 30, blotA: 0.08, rgb: '0,0,0' });
    var wear = g.createRadialGradient(w / 2, h * 0.55, 10, w / 2, h * 0.55, w * 0.45); wear.addColorStop(0, 'rgba(255,230,200,0.07)'); wear.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = wear; g.fillRect(0, 0, w, h);
  }

  // ---- the materials
  std('walnut', { color: 0xc8a284, roughness: 0.5 }, 'walnut', { ew: 'wood', vary: 0.12 });
  std('walnutDark', { color: 0x7a5a44, roughness: 0.6 }, 'walnut', { ew: 'wood', vary: 0.1 });
  std('cherry', { color: 0xd09a7a, roughness: 0.45 }, 'cherry', { ew: 'wood' });
  std('parquet', { color: 0xc8a88a, roughness: 0.55, envMapIntensity: 0.45 }, 'parquet', { vary: 0.08, ew: 'none' });
  std('wallpaper', { map: WALLPAPER.map, normalMap: WALLPAPER.normalMap, normalScale: new THREE.Vector2(0.5, 0.5), roughness: 0.82, envMapIntensity: 0.25 }, null, { ew: 'none', vary: 0.1 });
  std('plaster', { color: 0xe6dcc4, roughness: 0.75, envMapIntensity: 0.3 }, 'paintedWood', { ew: 'paint', vary: 0.08, ns: 0.25 });
  std('tin', { map: TIN.map, normalMap: TIN.normalMap, normalScale: new THREE.Vector2(1.4, 1.4), color: 0xffffff, roughness: 0.45, metalness: 0.35, envMapIntensity: 0.6 });
  std('trimCream', { color: 0xe8dcc0, roughness: 0.5 }, 'paintedWood', { ew: 'paint', ns: 0.3 });
  std('brass', { color: 0xd2a656, metalness: 1, roughness: 0.3, envMapIntensity: 1.0 }, 'dented', { ns: 0.12 });
  std('brassAged', { color: 0xa47a3c, metalness: 1, roughness: 0.45, envMapIntensity: 0.9 }, 'dented', { ns: 0.2, ew: 'metal' });
  std('chrome', { color: 0xdfe2e6, metalness: 1, roughness: 0.18, envMapIntensity: 1.1 });
  std('steel', { color: 0x80858c, metalness: 0.9, roughness: 0.4, envMapIntensity: 0.8 }, 'dented', { ns: 0.3 });
  std('blackIron', { color: 0x1c1c1e, metalness: 0.6, roughness: 0.5 });
  std('snow', { color: 0xffffff, emissive: 0x0c0e14, roughness: 0.9, envMapIntensity: 0.2 }, 'snow', { ns: 0.5 });
  std('fleece', { color: 0xf2efe8, roughness: 1.0, envMapIntensity: 0.15 }, 'teddy', { fur: true, ns: 0.7 });
  std('velvetRed', { color: 0xb01828, roughness: 0.75, envMapIntensity: 0.3 }, 'velvet', { fur: true });
  std('satinRed', { color: 0xd01822, roughness: 0.32, envMapIntensity: 0.7 }, 'satin', { ns: 0.6 });
  std('satinGreen', { color: 0x1f6a3c, roughness: 0.32, envMapIntensity: 0.7 }, 'satin', { ns: 0.6 });
  std('teddy', { color: 0xe0a868, roughness: 1.0, vertexColors: true, envMapIntensity: 0.15 }, 'teddy', { fur: true, ns: 1.5 });
  std('felt', { color: 0x6a4630, roughness: 1.0, envMapIntensity: 0.1 }, 'velvet', { fur: true, ns: 0.5 });
  std('buttonBlack', { color: 0x040404, roughness: 0.08, envMapIntensity: 1.2 });
  std('safeGreen', { color: 0x2e5c3e, metalness: 0.35, roughness: 0.38, envMapIntensity: 0.8 }, 'dented', { ew: 'metal', ns: 0.35 });
  std('redPaint', { color: 0xb3161e, roughness: 0.35, envMapIntensity: 0.7 }, 'paintedWood', { ew: 'paint', ns: 0.3 });
  std('whitePaint', { color: 0xf1ece0, roughness: 0.4 }, 'paintedWood', { ew: 'paint', ns: 0.3 });
  std('greenPaint', { color: 0x2d5238, roughness: 0.45 }, 'paintedWood', { ew: 'paint', ns: 0.3 });
  std('bluePaint', { color: 0x284a86, roughness: 0.4 }, 'paintedWood', { ew: 'paint', ns: 0.3 });
  std('creamEnamel', { color: 0xe4dac0, roughness: 0.3, metalness: 0.1 }, 'dented', { ew: 'metal', ns: 0.15 });
  std('darkInside', { color: 0x0c0a08, roughness: 1.0, envMapIntensity: 0.0 });
  std('officeWall', { color: 0x2c3a30, roughness: 0.8 }, 'paintedWood', { ns: 0.3 });
  std('skin', { color: 0xf2dccb, roughness: 0.32, envMapIntensity: 0.7 });
  std('coatCamel', { color: 0xc69060, roughness: 0.95, envMapIntensity: 0.15 }, 'wool', { fur: true, ns: 0.9 });
  std('coatNavy', { color: 0x3a4766, roughness: 0.95, envMapIntensity: 0.15 }, 'wool', { fur: true, ns: 0.9 });
  std('coatRed', { color: 0xb82a2e, roughness: 0.95, envMapIntensity: 0.15 }, 'wool', { fur: true, ns: 0.9 });
  std('coatGreen', { color: 0x3c6a4c, roughness: 0.95, envMapIntensity: 0.15 }, 'wool', { fur: true, ns: 0.9 });
  std('furCollar', { color: 0x6a5244, roughness: 1.0, envMapIntensity: 0.1 }, 'teddy', { fur: true, ns: 1.2 });
  std('hatFelt', { color: 0x3a3028, roughness: 0.9, envMapIntensity: 0.15 }, 'velvet', { fur: true, ns: 0.4 });
  std('leatherBlack', { color: 0x16120f, roughness: 0.35, envMapIntensity: 0.8 });
  std('stockings', { color: 0x8a6a58, roughness: 0.6 });
  std('rugMat', { map: ctex((function () { var c = cnv(1024, 1024); rugPaint(c.getContext('2d'), 1024, 1024); return c; })(), true, false), roughness: 0.96, envMapIntensity: 0.1, normalMap: setMaps('carpetN').normalMap, normalScale: new THREE.Vector2(0.8, 0.8) }, null, { fur: true });
  (function () { var n = setMaps('carpetN'); if (n.normalMap) n.normalMap.repeat.set(9, 9); if (n.roughnessMap) n.roughnessMap.repeat.set(9, 9); })();
  std('toyMix', { color: 0xffffff, roughness: 0.38, vertexColors: true, envMapIntensity: 0.7 }, null, { toy: true });
  std('toyMatte', { color: 0xffffff, roughness: 0.75, vertexColors: true, envMapIntensity: 0.3 }, null, { toy: true });
  std('toyTin', { color: 0xffffff, roughness: 0.25, metalness: 0.6, vertexColors: true, envMapIntensity: 1.0 }, null, { toy: true });
  basic('black', { color: 0x000000 });

  /* ================================================================ THE ROOM: floor, walls, mouldings, ceiling, windows */
  var ROOM = grp(SET, 'room');
  // the floor: herringbone parquet over the whole set and the apron (a floor cloth 1 cm over the deck), the rug
  (function () {
    var f = mesh(ROOM, plane(8.9, 7.9), 'parquet', 0, 0.022, 1.30, -Math.PI / 2);   // (the scan's own deck is 0.016 over deckY)
    metreUV(f.geometry);
    var rug = mesh(ROOM, rbox(2.7, 0.012, 3.1, 0.005), 'rugMat', -0.05, 0.028, 1.05);
    var g = rug.geometry.clone(); keep(g); var P = g.attributes.position, uv = g.attributes.uv;          // the rug's print, once over it
    for (var i = 0; i < P.count; i++) uv.setXY(i, P.getX(i) / 2.7 + 0.5, P.getZ(i) / 3.1 + 0.5);
    rug.geometry = g;
    // the rug's fringe at both short ends
    for (var e = -1; e <= 1; e += 2) for (var k = 0; k < 44; k++) mesh(ROOM, cyl(0.004, 0.004, 0.07, 4), 'trimCream', -1.38 + k * 0.061, 0.026, 1.05 + e * 1.58, Math.PI / 2);
  })();
  // the back wall: a lower band with the office door and the elevator, an upper band with four arched windows
  var BW = STAGE.set.backWallZ, WT = 0.15, CEIL = STAGE.set.ceilingY;
  var WIN = [{ x: -2.85, sill: 3.10 }, { x: -0.95, sill: 2.85 }, { x: 0.95, sill: 2.85 }, { x: 2.85, sill: 3.25 }], WIN_W = 1.1, WIN_SPRING = 4.06;
  var OFFICE = { x: -2.85, w: 1.0, h: 2.25 }, LIFT = { x: 2.70, w: 1.1, h: 2.2 };
  (function () {
    var xL = -wallX(BW), xR = wallX(BW);
    function slab(x0, x1, y0, y1) { var w = x1 - x0, h = y1 - y0; mesh(ROOM, rbox(w, h, WT, 0.004), 'wallpaper', (x0 + x1) / 2, (y0 + y1) / 2, BW + WT / 2); }
    slab(xL, OFFICE.x - OFFICE.w / 2, 0, 2.62); slab(OFFICE.x + OFFICE.w / 2, LIFT.x - LIFT.w / 2, 0, 2.62); slab(LIFT.x + LIFT.w / 2, xR, 0, 2.62);
    slab(OFFICE.x - OFFICE.w / 2, OFFICE.x + OFFICE.w / 2, OFFICE.h, 2.62); slab(LIFT.x - LIFT.w / 2, LIFT.x + LIFT.w / 2, LIFT.h, 2.62);
    var s = new THREE.Shape(); s.moveTo(xL, 2.62); s.lineTo(xR, 2.62); s.lineTo(xR, CEIL + 0.05); s.lineTo(xL, CEIL + 0.05); s.lineTo(xL, 2.62);
    WIN.forEach(function (w) {
      var h = new THREE.Path(), r = WIN_W / 2; h.moveTo(w.x - r, w.sill); h.lineTo(w.x - r, WIN_SPRING); h.absarc(w.x, WIN_SPRING, r, Math.PI, 0, true); h.lineTo(w.x + r, w.sill); h.lineTo(w.x - r, w.sill); s.holes.push(h);
    });
    var g = new THREE.ExtrudeGeometry(s, { depth: WT, bevelEnabled: false, curveSegments: 20 }); keep(g); metreUV(g);
    mesh(ROOM, g, 'wallpaper', 0, 0, BW);
    // the side walls (raked): SL has the stairwell door between z 3.10 and 4.05
    [-1, 1].forEach(function (side) {
      var spans = side < 0 ? [[0.12, 3.10], [4.05, BW]] : [[0.12, BW]];
      function wslab(z0, z1, y0, y1) {
        var zc = (z0 + z1) / 2, len = (z1 - z0) / Math.cos(RAKE);
        mesh(ROOM, rbox(0.15, y1 - y0, len, 0.004), 'wallpaper', side * (wallX(zc) + 0.075), (y0 + y1) / 2, zc, 0, -side * RAKE);
      }
      spans.forEach(function (sp) { wslab(sp[0], sp[1], 0, 2.62); });
      if (side < 0) wslab(3.10, 4.05, 2.18, 2.62);
      wslab(0.12, BW, 2.62, CEIL + 0.05);
    });
  })();
  // mouldings: a skirting all round, a picture rail at 2.62 (the top of the shelves' world), a deep crown under the ceiling
  var SKIRT = [[0.018, 0], [0.018, 0.16], [0.012, 0.175], [0.014, 0.19], [0.006, 0.2], [0, 0.2]];
  var RAIL = [[0.0, 0], [0.025, 0.0], [0.035, 0.015], [0.03, 0.03], [0.045, 0.045], [0.03, 0.065], [0.0, 0.07]];
  var CROWN = [[0, 0], [0.03, 0.0], [0.03, 0.03], [0.06, 0.05], [0.09, 0.1], [0.12, 0.16], [0.17, 0.2], [0.2, 0.22], [0.2, 0.26], [0, 0.26]];
  function runMoulding(prof, key, mName, y, pts) {                  // along a polyline of [x, z] points on the wall faces (the room is +z inward... per segment)
    for (var i = 0; i < pts.length - 1; i++) {
      var a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.sqrt(dx * dx + dz * dz);
      var gm = moulding(key, prof, len + 0.02), ang = Math.atan2(-dz, dx);
      // the profile's "out" is local +z: for a run from a to b, the room is to the left of the direction of travel
      mesh(ROOM, gm, mName, (a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, 0, ang + Math.PI, 0);
    }
  }
  var RUN = [[-wallX(0.12), 0.12], [-wallX(BW), BW], [wallX(BW), BW], [wallX(0.12), 0.12]];
  runMoulding(RAIL, 'rail', 'walnut', 2.62, RUN);
  runMoulding(CROWN, 'crown', 'plaster', CEIL - 0.26, RUN);
  runMoulding(SKIRT, 'skirt', 'walnutDark', 0, [[-wallX(0.12), 0.12], [-wallX(3.10), 3.10]]);
  runMoulding(SKIRT, 'skirt', 'walnutDark', 0, [[-wallX(4.05), 4.05], [-wallX(BW), BW], [OFFICE.x - OFFICE.w / 2 - 0.1, BW]]);
  runMoulding(SKIRT, 'skirt', 'walnutDark', 0, [[OFFICE.x + OFFICE.w / 2 + 0.1, BW], [LIFT.x - LIFT.w / 2 - 0.14, BW]]);
  runMoulding(SKIRT, 'skirt', 'walnutDark', 0, [[LIFT.x + LIFT.w / 2 + 0.14, BW], [wallX(BW), BW], [wallX(0.12), 0.12]]);
  // wainscot panels on the back wall's open stretches (under the windows, either side of the grotto)
  function wainscot(x0, x1, z, ry) {
    var n = Math.max(1, Math.round((x1 - x0) / 0.62)), pw = (x1 - x0) / n;
    var g = grp(ROOM, 'wainscot', (x0 + x1) / 2, 0, z, ry || 0);
    mesh(g, rbox(x1 - x0, 1.02, 0.025, 0.004), 'walnut', 0, 0.51, 0.0125);
    mesh(g, rbox(x1 - x0 + 0.02, 0.05, 0.05, 0.01), 'walnut', 0, 1.04, 0.025);
    for (var i = 0; i < n; i++) {
      var cx = -(x1 - x0) / 2 + pw * (i + 0.5);
      mesh(g, rbox(pw - 0.12, 0.66, 0.02, 0.008), 'walnutDark', cx, 0.55, 0.03);
      [[0, 0.21], [0, 0.89]].forEach(function (p) { mesh(g, rbox(pw - 0.1, 0.022, 0.03, 0.009), 'walnut', cx, p[1], 0.035); });
      [-1, 1].forEach(function (s) { mesh(g, rbox(0.022, 0.7, 0.03, 0.009), 'walnut', cx + s * (pw - 0.1) / 2, 0.55, 0.035); });
    }
  }
  wainscot(-wallX(BW) + 0.02, OFFICE.x - OFFICE.w / 2 - 0.16, BW - 0.025);
  wainscot(OFFICE.x + OFFICE.w / 2 + 0.16, LIFT.x - LIFT.w / 2 - 0.2, BW - 0.025);
  wainscot(LIFT.x + LIFT.w / 2 + 0.2, wallX(BW) - 0.02, BW - 0.025);
  // the ceiling: pressed tin between plaster beams; the arch hides its front, the front rows see it
  (function () {
    var c = mesh(ROOM, plane(8.6, 5.3), 'tin', 0, CEIL, 2.62, Math.PI / 2); metreUV(c.geometry);
    [0.9, 2.5, 4.05].forEach(function (z) { mesh(ROOM, rbox(8.6, 0.2, 0.26, 0.02), 'plaster', 0, CEIL - 0.1, z); });
    [-1.9, 1.9].forEach(function (x) { mesh(ROOM, rbox(0.22, 0.16, 5.2, 0.02), 'plaster', x, CEIL - 0.08, 2.62); });
  })();
  // the windows: deep reveals, a cream sash frame with glazing bars, a fanlight, a sill with snow outside; frost in the corners
  var FROST = (function () {
    var c = cnv(256, 512), g = c.getContext('2d');
    g.clearRect(0, 0, 256, 512);
    for (var i = 0; i < 1600; i++) {
      var edge = rnd(), x, y;
      if (edge < 0.5) { x = rnd() < 0.5 ? Math.pow(rnd(), 3) * 70 : 256 - Math.pow(rnd(), 3) * 70; y = rnd() * 512; }
      else { x = rnd() * 256; y = 512 - Math.pow(rnd(), 3) * 110; }
      var r = rr(1, 5); g.fillStyle = 'rgba(235,242,255,' + rr(0.08, 0.35).toFixed(2) + ')'; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
    for (i = 0; i < 90; i++) {                                          // ferns of frost
      var fx = rnd() < 0.5 ? rr(0, 50) : rr(206, 256), fy = rr(300, 512), a = rr(-Math.PI, 0), L = rr(20, 60);
      g.strokeStyle = 'rgba(240,246,255,0.35)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(fx, fy); g.lineTo(fx + Math.cos(a) * L, fy + Math.sin(a) * L); g.stroke();
    }
    return ctex(c, true);
  })();
  var GLASS = std('windowGlass', { color: 0xdfe8f2, map: FROST, transparent: true, opacity: 0.85, roughness: 0.06, metalness: 0.0, envMapIntensity: 1.2, depthWrite: false });
  GLASS.userData.glass = true; GLASS.side = THREE.DoubleSide; GLASS.forceSinglePass = true;
  WIN.forEach(function (w, i) {
    var g = grp(ROOM, 'window ' + i, w.x, 0, BW), r = WIN_W / 2, hRect = WIN_SPRING - w.sill;
    // frame: jambs, sill board, head arch (a half torus-ish band), centre mullion, transom at the spring, glazing bars
    [-1, 1].forEach(function (s) { mesh(g, rbox(0.07, hRect, 0.12, 0.01), 'trimCream', s * (r - 0.035), w.sill + hRect / 2, 0.08); });
    mesh(g, rbox(WIN_W + 0.16, 0.06, 0.24, 0.012), 'trimCream', 0, w.sill - 0.01, 0.02);
    mesh(g, rbox(WIN_W + 0.1, 0.09, 0.05, 0.012), 'trimCream', 0, w.sill - 0.08, -0.03);
    var arch = new THREE.Shape(); arch.absarc(0, 0, r, 0, Math.PI, false); arch.lineTo(-r + 0.07, 0); arch.absarc(0, 0, r - 0.07, Math.PI, 0, true); arch.lineTo(r, 0);
    mesh(g, extrude('arch' + r, arch, 0.12, 0, 14), 'trimCream', 0, WIN_SPRING, 0.08);
    mesh(g, rbox(0.045, hRect, 0.06, 0.008), 'trimCream', 0, w.sill + hRect / 2, 0.08);
    mesh(g, rbox(WIN_W - 0.1, 0.05, 0.06, 0.008), 'trimCream', 0, WIN_SPRING, 0.08);
    for (var b = 1; b < 3; b++) mesh(g, rbox(WIN_W - 0.1, 0.025, 0.04, 0.006), 'trimCream', 0, w.sill + hRect * b / 3, 0.08);
    for (var f = 1; f < 4; f++) { var a = Math.PI * f / 4; mesh(g, rbox(0.025, r - 0.1, 0.04, 0.006), 'trimCream', Math.cos(a) * (r - 0.05) / 2, WIN_SPRING + Math.sin(a) * (r - 0.05) / 2, 0.08, 0, 0, a - Math.PI / 2); }
    // the glass: one pane (rectangle + fan) with frost at its edges
    var gs = new THREE.Shape(); gs.moveTo(-r + 0.05, w.sill); gs.lineTo(r - 0.05, w.sill); gs.lineTo(r - 0.05, WIN_SPRING); gs.absarc(0, WIN_SPRING, r - 0.05, 0, Math.PI, false); gs.lineTo(-r + 0.05, w.sill);
    var gg = keep(new THREE.ShapeGeometry(gs, 20)), uv = gg.attributes.uv, P = gg.attributes.position;
    for (var q = 0; q < P.count; q++) uv.setXY(q, (P.getX(q) + r) / (2 * r), (P.getY(q) - w.sill) / (WIN_SPRING + r - w.sill));
    var pane = mesh(g, gg, GLASS, 0, 0, 0.1); pane.renderOrder = 3;
    // outside: a stone sill with a drift of snow on it
    mesh(g, rbox(WIN_W + 0.1, 0.05, 0.2, 0.01), 'plaster', 0, w.sill - 0.03, 0.24);
    var drift = mesh(g, sph(0.5, 16, 6), 'snow', 0, w.sill + 0.0, 0.24); drift.scale.set(WIN_W * 0.92, 0.07, 0.17);
  });
  // shafts of light through the four windows into the room (moonlight, the dawn): one additive mesh the looks colour
  var SHAFTS = (function () {
    var pos = [], uv = [], dir = new V3(0.05, -0.62, -1).normalize(), L = 4.6;
    WIN.forEach(function (w) {
      var r = WIN_W / 2 - 0.06, y0 = w.sill + 0.05, y1 = WIN_SPRING + 0.25, z = BW - 0.01;
      var A = [[w.x - r, y0], [w.x + r, y0], [w.x + r, y1], [w.x - r, y1]].map(function (q) { return new V3(q[0], q[1], z); });
      var B = A.map(function (a) { var c = new V3(w.x, (y0 + y1) / 2, z); return a.clone().sub(c).multiplyScalar(1.35).add(c).add(dir.clone().multiplyScalar(L)); });
      for (var i = 0; i < 4; i++) {
        var j = (i + 1) % 4, a0 = A[i], a1 = A[j], b0 = B[i], b1 = B[j];
        pos.push(a0.x, a0.y, a0.z, a1.x, a1.y, a1.z, b1.x, b1.y, b1.z, a0.x, a0.y, a0.z, b1.x, b1.y, b1.z, b0.x, b0.y, b0.z);
        uv.push(0, 1, 1, 1, 1, 0, 0, 1, 1, 0, 0, 0);
      }
    });
    var g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    var c = cnv(64, 128), x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 128);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 128);
    var hg = x.createLinearGradient(0, 0, 64, 0); hg.addColorStop(0, 'rgba(0,0,0,0.9)'); hg.addColorStop(0.25, 'rgba(0,0,0,0)'); hg.addColorStop(0.75, 'rgba(0,0,0,0)'); hg.addColorStop(1, 'rgba(0,0,0,0.9)');
    x.globalCompositeOperation = 'destination-out'; x.fillStyle = hg; x.fillRect(0, 0, 64, 128);
    var m = keep(new THREE.MeshBasicMaterial({ map: ctex(c, true), color: 0x000000, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    m.forceSinglePass = true;
    var me = new THREE.Mesh(g, m); me.userData.lamp = true; me.renderOrder = 6; me.name = 'window shafts'; ROOM.add(me); return me;
  })();
  // the city outside: one sky (a gradient the looks drive), a skyline with lit windows and a church spire, falling snow
  var SKY = { top: new THREE.Color(0x0a1430), mid: new THREE.Color(0x1d2d5a), low: new THREE.Color(0x3a3a6a), glow: new THREE.Color(0x6a5a70), win: new THREE.Color(0xffc870), bld: new THREE.Color(0x0b0d16), sun: 0 };
  var skyU = { uTop: { value: SKY.top }, uMid: { value: SKY.mid }, uLow: { value: SKY.low }, uGlow: { value: SKY.glow }, uWin: { value: SKY.win }, uBld: { value: SKY.bld }, uSun: { value: 0 }, uCity: { value: null } };
  (function () {
    var c = cnv(1024, 256), g = c.getContext('2d');                // R: far buildings, G: near buildings, B: lit windows (a mask)
    g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 256);
    function bld(layer, x, w, h, roof) {
      g.fillStyle = layer ? '#00ff00' : '#ff0000'; g.globalCompositeOperation = 'lighter';
      g.fillRect(x, 256 - h, w, h);
      if (roof === 1) { g.beginPath(); g.moveTo(x, 256 - h); g.lineTo(x + w / 2, 256 - h - w * 0.35); g.lineTo(x + w, 256 - h); g.fill(); }
      if (roof === 2) { g.fillRect(x + w * 0.4, 256 - h - 30, w * 0.2, 30); g.beginPath(); g.moveTo(x + w * 0.4, 256 - h - 30); g.lineTo(x + w * 0.5, 256 - h - 110); g.lineTo(x + w * 0.6, 256 - h - 30); g.fill(); }
      if (roof === 3) { g.fillRect(x + w * 0.2, 256 - h - 14, w * 0.6, 14); g.fillRect(x + w * 0.35, 256 - h - 26, w * 0.3, 12); }
      if (roof === 4) { g.fillRect(x + w * 0.1, 256 - h - 18, 6, 18); g.fillRect(x + w * 0.1 - 10, 256 - h - 34, 26, 16); }
      g.globalCompositeOperation = 'source-over';
      if (layer) for (var yy = 256 - h + 10; yy < 250; yy += 13) for (var xx = x + 5; xx < x + w - 6; xx += 11) if (rnd() < 0.36) { g.fillStyle = 'rgb(0,255,' + Math.round(rr(120, 255)) + ')'; g.fillRect(xx, yy, 5, 7); }
    }
    for (var x = -20; x < 1024; x += rr(40, 90)) bld(0, x, rr(50, 110), rr(60, 170), pick([0, 0, 3, 4]));
    for (x = -10; x < 1024; x += rr(55, 120)) bld(1, x, rr(60, 120), rr(30, 120), pick([0, 1, 3, 0, 4]));
    bld(1, 610, 70, 120, 2);
    skyU.uCity.value = ctex(c, false);
  })();
  var skyMat = keep(new THREE.ShaderMaterial({
    uniforms: skyU, depthWrite: true,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 uTop, uMid, uLow, uGlow, uWin, uBld; uniform float uSun; uniform sampler2D uCity; varying vec2 vUv;\n' +
      'void main() { float y = vUv.y; vec3 c = mix(uLow, uMid, smoothstep(0.0, 0.45, y)); c = mix(c, uTop, smoothstep(0.45, 1.0, y));\n' +
      ' c += uGlow * (1.0 - smoothstep(0.0, 0.5, y)) * 0.6;\n' +
      ' c += vec3(1.0, 0.75, 0.45) * uSun * exp(-pow((vUv.x - 0.66) * 3.0, 2.0) - pow((y - 0.08) * 6.0, 2.0)) * 1.4;\n' +
      ' vec2 cu = vec2(vUv.x * 1.6, (y - 0.0) * 2.1); vec4 m = texture2D(uCity, cu);\n' +
      ' float far = m.r * step(cu.y, 1.0), near = m.g * step(cu.y, 1.0);\n' +
      ' vec3 farC = mix(uBld, c, 0.55); c = mix(c, farC, far); c = mix(c, uBld, near);\n' +
      ' c += uWin * m.b * near * (1.0 - uSun * 0.8) * 1.4;\n' +
      ' gl_FragColor = vec4(c, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
  }));
  var skyPlane = mesh(ROOM, plane(9.2, 4.0), skyMat, 0, 4.25, 6.30); skyPlane.userData.lamp = true; skyPlane.name = 'sky';
  skyPlane.rotation.y = Math.PI;                                       // faces the house
  // the snow: one Points, falling in its own shader (time advanced by tick), between the glass and the sky
  var SNOW = { n: 1400, t: 0, amt: 1, target: 1 };
  var snowU = { uT: { value: 0 }, uAmt: { value: 1 }, uCol: { value: new THREE.Color(0xdfe6ff) }, uTex: { value: glowTex() }, uScale: { value: 1000 } };
  (function () {
    var p = new Float32Array(SNOW.n * 3), s = new Float32Array(SNOW.n);
    for (var i = 0; i < SNOW.n; i++) { p[i * 3] = rr(-4.0, 4.0); p[i * 3 + 1] = rr(0, 1); p[i * 3 + 2] = rr(5.42, 6.2); s[i] = rr(0, 1); }
    var g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aSeed', new THREE.BufferAttribute(s, 1));
    g.boundingSphere = new THREE.Sphere(new V3(0, 4, 5.8), 6);
    var m = keep(new THREE.ShaderMaterial({ uniforms: snowU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'attribute float aSeed; uniform float uT, uScale; varying float vA;\n' +
        'void main() { vec3 p = position; float sp = 0.35 + aSeed * 0.35; float y = fract(p.y - uT * sp * 0.33 + aSeed * 7.0);\n' +
        ' p.y = 2.55 + y * 2.75; p.x += sin(uT * (0.6 + aSeed) + aSeed * 40.0) * 0.12; vA = smoothstep(0.0, 0.1, y) * smoothstep(1.0, 0.85, y);\n' +
        ' vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = (0.022 + aSeed * 0.03) * uScale / -mv.z; }',
      fragmentShader: 'uniform vec3 uCol; uniform float uAmt; uniform sampler2D uTex; varying float vA; void main() { vec4 t = texture2D(uTex, gl_PointCoord); gl_FragColor = vec4(uCol * t.a * vA * uAmt, t.a * vA * uAmt); }' }));
    var pts = new THREE.Points(g, m); pts.userData.lamp = true; pts.renderOrder = 2; pts.name = 'snow'; ROOM.add(pts); SNOW.points = pts;
  })();

  /* ================================================================ THE SHELVES: four walnut units down the two side walls
     Front faces local +z; length along local x; bottom y 0.  Shelf levels from the floor: the bottom shelf (the train's deck
     in the two units it runs through) at 0.44, then 0.95, 1.42, 1.88, 2.32; the carcass is 2.50 high under a cornice that
     meets the picture rail at 2.62.  Each shelf's lip hides a glow strip ("the shelves glowing" in Inside Job). */
  var SHELF_D = 0.5, SHELF_H = 2.5, LEVELS = [0.44, 0.95, 1.42, 1.88, 2.32];
  var UNITS = [
    { id: 'A', side: -1, z0: 0.15, z1: 3.00, train: true },
    { id: 'B', side: -1, z0: 4.15, z1: 5.15 },
    { id: 'C', side: 1, z0: 0.15, z1: 2.35, train: true },
    { id: 'D', side: 1, z0: 2.45, z1: 4.40 },
  ];
  var GLOW_SL = lensMat(0xffb070), GLOW_SR = lensMat(0xffb070), SHELF_SR_COL = null;
  var SHELF_CROWN = [[0, 0], [0.02, 0], [0.02, 0.02], [0.05, 0.04], [0.07, 0.08], [0.09, 0.1], [0.09, 0.12], [0, 0.12]];
  var SHELF_SLOTS = [];                                              // every shelf's free run: { unit, bay, level, y, x0, x1 (local), frame }
  function shelfUnit(u) {
    var len = (u.z1 - u.z0) / Math.cos(RAKE), zc = (u.z0 + u.z1) / 2, wx = wallX(zc);
    var g = grp(SET, 'shelves ' + u.id);
    g.position.set(u.side * (wx - SHELF_D / 2 * Math.cos(RAKE)), 0, zc);
    g.rotation.y = u.side < 0 ? Math.PI / 2 + RAKE : -Math.PI / 2 - RAKE;
    u.group = g; u.len = len;
    var nb = Math.max(1, Math.round(len / 0.9)), bw = len / nb;
    u.bays = nb; u.bw = bw;
    mesh(g, rbox(len, SHELF_H, 0.025, 0.004), 'walnutDark', 0, SHELF_H / 2, -SHELF_D / 2 + 0.0125);
    mesh(g, rbox(len - 0.02, 0.12, SHELF_D - 0.06, 0.006), 'walnutDark', 0, 0.06, -0.03);              // the toe-kick plinth
    mesh(g, moulding('shelfBase', SKIRT, len), 'walnut', 0, 0, SHELF_D / 2 - 0.05, 0, Math.PI, 0);
    for (var b = 0; b <= nb; b++) {                                   // uprights with a fluted front pilaster
      var x = -len / 2 + b * bw, w = (b === 0 || b === nb) ? 0.05 : 0.04;
      mesh(g, rbox(w, SHELF_H, SHELF_D, 0.006), 'walnut', x, SHELF_H / 2, 0);
      mesh(g, rbox(0.075, SHELF_H - 0.18, 0.025, 0.008), 'walnut', x, (SHELF_H - 0.18) / 2 + 0.12, SHELF_D / 2 + 0.008);
      for (var fl = -1; fl <= 1; fl++) mesh(g, rbox(0.008, SHELF_H - 0.5, 0.01, 0), 'walnutDark', x + fl * 0.02, SHELF_H / 2 + 0.06, SHELF_D / 2 + 0.019);
      mesh(g, rbox(0.09, 0.07, 0.04, 0.01), 'walnut', x, SHELF_H - 0.08, SHELF_D / 2 + 0.01);           // the capital
    }
    LEVELS.forEach(function (y, li) {
      for (var b2 = 0; b2 < nb; b2++) {
        var cx = -len / 2 + (b2 + 0.5) * bw, sw = bw - 0.045;
        mesh(g, rbox(sw, 0.028, SHELF_D - 0.03, 0.004), 'walnut', cx, y - 0.014, 0.0);
        mesh(g, rbox(sw, 0.05, 0.022, 0.006), 'walnut', cx, y - 0.02, SHELF_D / 2 - 0.006);              // the lip
        mesh(g, rbox(sw, 0.012, 0.005, 0), 'brass', cx, y - 0.012, SHELF_D / 2 + 0.008);              // the ticket rail
        var gl = mesh(g, plane(sw - 0.02, 0.018), u.side < 0 ? GLOW_SL : GLOW_SR, cx, y - 0.034, SHELF_D / 2 - 0.03, 0.785);
        if (li > 0) {                                                 // the light the strip throws on the shelf below (a soft card)
          mesh(g, plane(sw - 0.04, 0.4), u.side < 0 ? SHELF_WASH_SL : SHELF_WASH_SR, cx, y - 0.235, -SHELF_D / 2 + 0.03);
        }
        SHELF_SLOTS.push({ unit: u, bay: b2, level: li, y: y, x0: cx - sw / 2 + 0.03, x1: cx + sw / 2 - 0.03, frame: g, train: u.train && li === 0 });
      }
    });
    mesh(g, rbox(len + 0.04, 0.05, SHELF_D + 0.02, 0.008), 'walnut', 0, SHELF_H - 0.0, 0.005);          // the top
    mesh(g, moulding('shelfCrown', SHELF_CROWN, len + 0.1), 'walnut', 0, SHELF_H - 0.1, SHELF_D / 2 - 0.02, 0, Math.PI, 0);
    mesh(g, rbox(len, 0.1, 0.02, 0.004), 'walnutDark', 0, SHELF_H - 0.12, SHELF_D / 2 + 0.0);          // the frieze
    // a brass department card at each bay's top: the frieze reads TOYS - GAMES - DOLLS - TRAINS ...
    var CARDS = { A: ['TRAINS', 'SOLDIERS', 'DOLLS'], B: ['GAMES'], C: ['NOVELTIES', 'BOATS'], D: ['ROBOTS', 'TEDDY BEARS'] }[u.id];
    for (var c = 0; c < nb; c++) {
      var txt = CARDS[c % CARDS.length];
      decal(g, 0.36, 0.07, (function (t) { return function (gg, W, H) {
        var gr = gg.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#e7c66e'); gr.addColorStop(0.5, '#b08a3a'); gr.addColorStop(1, '#d8b45c');
        gg.fillStyle = gr; gg.fillRect(0, 0, W, H); gg.strokeStyle = '#5a4010'; gg.lineWidth = 2; gg.strokeRect(3, 3, W - 6, H - 6);
        gg.fillStyle = '#2a1a06'; fitText(gg, t, W / 2, H / 2 + 1, W * 0.86, H * 0.62, FONT_DECO, 'bold');
      }; })(txt), -len / 2 + (c + 0.5) * bw, SHELF_H - 0.12, SHELF_D / 2 + 0.013, 0, 0, 0, { opaque: true, rough: 0.35, metal: 0.6 });
    }
    if (u.train) {                                                    // the train's deck: a slot in the bottom bay, tunnels at the ends
      mesh(g, rbox(len - 0.06, 0.3, 0.02, 0.004), 'walnutDark', 0, 0.28, SHELF_D / 2 - 0.02);          // the panel under the deck
      var downEnd = u.side < 0 ? len / 2 : -len / 2;                // local x of the unit's downstage end (SL: +x is downstage)
      var upEnd = -downEnd;
      tunnelPortal(g, downEnd, 1);
      tunnelBack(g, upEnd - Math.sign(upEnd) * 0.25);
    }
    return g;
  }
  var SHELF_WASH_SL, SHELF_WASH_SR;
  (function () {
    var c = cnv(64, 64), g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 64);
    gr.addColorStop(0, 'rgba(255,255,255,0.55)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.12)'); gr.addColorStop(1, 'rgba(255,255,255,0.0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    var t = ctex(c, true);
    SHELF_WASH_SL = keep(new THREE.MeshBasicMaterial({ map: t, color: 0x000000, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    SHELF_WASH_SR = keep(new THREE.MeshBasicMaterial({ map: t, color: 0x000000, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  })();
  // a stone tunnel mouth on a unit's end (the train comes out of the shelves here); a dark arch in the back panel at the other
  function portalShape(r, h) { var s = new THREE.Shape(); s.moveTo(-r - 0.07, 0); s.lineTo(-r - 0.07, h + r + 0.07); s.lineTo(r + 0.07, h + r + 0.07); s.lineTo(r + 0.07, 0); s.lineTo(r, 0); s.lineTo(r, h); s.absarc(0, h, r, 0, Math.PI, false); s.lineTo(-r, 0); s.lineTo(-r - 0.07, 0); return s; }
  function tunnelPortal(g, x, dir) {
    var p = grp(g, 'tunnel portal', x + Math.sign(x) * 0.03, LEVELS[0], 0, Math.sign(x) * Math.PI / 2);
    mesh(p, extrude('portal', portalShape(0.13, 0.12), 0.05, 0.008, 16), 'plaster', 0, 0, 0.0);
    decal(p, 0.34, 0.06, function (gg, W, H) { gg.fillStyle = '#d7cdb4'; gg.fillRect(0, 0, W, H); gg.fillStyle = '#3b2a1a'; fitText(gg, 'PEMBERTON TUNNEL  1878', W / 2, H / 2, W * 0.9, H * 0.7, FONT_SERIF, 'bold'); }, 0, 0.36, 0.027, 0, 0, 0, { opaque: true });
    for (var i = 0; i < 9; i++) { var a = Math.PI * i / 8; mesh(p, rbox(0.05, 0.035, 0.06, 0.006), 'trimCream', Math.cos(a) * 0.165, 0.12 + Math.sin(a) * 0.165, 0.005, 0, 0, a - Math.PI / 2); }
    mesh(p, plane(0.26, 0.25), 'darkInside', 0, 0.125, -0.03);
  }
  function tunnelBack(g, x) {
    var p = grp(g, 'tunnel back', x, LEVELS[0], -SHELF_D / 2 + 0.03, 0);
    mesh(p, extrude('portal', portalShape(0.13, 0.12), 0.05, 0.008, 16), 'plaster', 0, 0, 0);
    mesh(p, plane(0.26, 0.25), 'darkInside', 0, 0.125, -0.02);
  }
  UNITS.forEach(shelfUnit);

  /* ================================================================ THE TRAIN: a track round the whole stage at knee height
     Rail top 0.47 over the deck.  Visible: across the apron's front on a brass trestle, up both sides inside the bottom bay of
     shelf units A (SL) and C (SR); hidden: through the tunnels into the wings and round behind the back wall (no rails are
     built there, nothing blocks the crossover; the train is not drawn while it is out of sight). */
  var RAIL_Y = 0.47, GAUGE = 0.09;
  var TRACK = (function () {
    function tx(z, s) { return s * (4.0 - RK * z); }
    var C = [
      [tx(2.32, 1), 2.32, 0.3], [tx(-2.3, 1) + 0.0, -2.3, 0.6], [tx(-2.3, -1), -2.3, 0.6], [tx(2.95, -1), 2.95, 0.3],
      [-4.75, 2.95, 0.3], [-4.75, 6.48, 0.4], [4.75, 6.48, 0.4], [4.75, 2.32, 0.3],
    ];
    var pts = [];
    for (var i = 0; i < C.length; i++) {
      var P0 = C[(i - 1 + C.length) % C.length], P1 = C[i], P2 = C[(i + 1) % C.length], r = P1[2];
      var a = new V3(P0[0] - P1[0], 0, P0[1] - P1[1]).normalize(), b = new V3(P2[0] - P1[0], 0, P2[1] - P1[1]).normalize();
      var A = new V3(P1[0] + a.x * r, 0, P1[1] + a.z * r), B = new V3(P1[0] + b.x * r, 0, P1[1] + b.z * r), M = new V3(P1[0], 0, P1[1]);
      for (var k = 0; k <= 12; k++) { var t = k / 12, u = 1 - t; pts.push(new V3(u * u * A.x + 2 * u * t * M.x + t * t * B.x, RAIL_Y, u * u * A.z + 2 * u * t * M.z + t * t * B.z)); }
    }
    // resample by arc length (every 2 cm)
    var cum = [0]; for (i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1]));
    var L = cum[cum.length - 1] + pts[pts.length - 1].distanceTo(pts[0]);
    pts.push(pts[0].clone()); cum.push(L);
    function at(s) {
      s = ((s % L) + L) % L; var lo = 0, hi = cum.length - 1;
      while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (cum[mid] <= s) lo = mid; else hi = mid; }
      var t = (s - cum[lo]) / Math.max(1e-6, cum[hi] - cum[lo]); return pts[lo].clone().lerp(pts[hi], t);
    }
    function hidden(p) { return Math.abs(p.x) > 4.0 - RK * p.z + 0.2 || p.z > 5.3; }   // in a tunnel / in the wings / behind the back wall
    return { L: L, at: at, hidden: hidden };
  })();
  (function buildTrack() {
    var g = grp(SET, 'track'), ties = [], posts = [], bedPts = [], railL = [], railR = [];
    var runs = [], cur = null;
    for (var s = 0; s <= TRACK.L; s += 0.02) {
      var p = TRACK.at(s), vis = !TRACK.hidden(p);
      if (vis) { if (!cur) { cur = []; runs.push(cur); } cur.push(s); } else cur = null;
    }
    var tieGeo = rbox(0.03, 0.016, 0.14, 0), tieM = std('tie', { color: 0x4a3426, roughness: 0.8 }, 'walnut', { ew: 'wood' });
    runs.forEach(function (run) {
      var L0 = [], R0 = [];
      for (var i = 0; i < run.length; i++) {
        var s0 = run[i], p = TRACK.at(s0), q = TRACK.at(s0 + 0.02), d = q.clone().sub(p).normalize(), n = new V3(-d.z, 0, d.x);
        L0.push([p.x + n.x * GAUGE / 2, RAIL_Y, p.z + n.z * GAUGE / 2]); R0.push([p.x - n.x * GAUGE / 2, RAIL_Y, p.z - n.z * GAUGE / 2]);
        if (i % 4 === 0) ties.push({ p: p, yaw: Math.atan2(d.x, d.z) });
        if (p.z < 0.1 && i % 45 === 0) posts.push(p);                // (the polish: posts every 0.9 m, slimmer, a narrower bed — the front row sees the apron floor through it)
        if (p.z < 0.16) bedPts.push({ p: p, n: n });
      }
      if (L0.length > 2) { railL.push(L0); railR.push(R0); }
    });
    [railL, railR].forEach(function (rs) { rs.forEach(function (pts) { mesh(g, tube(pts, 0.0055, 4, Math.ceil(pts.length / 3), false), 'steel'); }); });
    var im = new THREE.InstancedMesh(tieGeo, tieM, ties.length), d4 = new THREE.Object3D();
    ties.forEach(function (t, i) { d4.position.set(t.p.x, RAIL_Y - 0.014, t.p.z); d4.rotation.set(0, t.yaw + Math.PI / 2, 0); d4.updateMatrix(); im.setMatrixAt(i, d4.matrix); });
    g.add(im);
    // the apron's trestle: a walnut road-bed with a brass edge, on turned brass posts with feet
    if (bedPts.length > 2) {
      var bed = [], edge = [];
      for (var b = 0; b < bedPts.length; b += 1) bed.push(bedPts[b]);
      var pos = [], idx = [];
      bed.forEach(function (e, i) {
        var w = 0.062, y0 = RAIL_Y - 0.025, y1 = RAIL_Y - 0.048;
        pos.push(e.p.x + e.n.x * w, y0, e.p.z + e.n.z * w, e.p.x - e.n.x * w, y0, e.p.z - e.n.z * w, e.p.x + e.n.x * w, y1, e.p.z + e.n.z * w, e.p.x - e.n.x * w, y1, e.p.z - e.n.z * w);
        if (i) { var o = (i - 1) * 4, n = i * 4; idx.push(o, n, o + 1, o + 1, n, n + 1, o + 2, o + 3, n + 2, o + 3, n + 3, n + 2, o, o + 2, n, o + 2, n + 2, n, o + 1, n + 1, o + 3, o + 3, n + 1, n + 3); }
      });
      var bg = keep(new THREE.BufferGeometry()); bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bg.setIndex(idx);
      bg = bg.toNonIndexed(); keep(bg); bg.computeVertexNormals(); metreUV(bg);
      mesh(g, bg, 'walnut');
      [-1, 1].forEach(function (s) { edge = bed.filter(function (e, i) { return i % 3 === 0; }).map(function (e) { return [e.p.x + s * e.n.x * 0.064, RAIL_Y - 0.036, e.p.z + s * e.n.z * 0.064]; }); mesh(g, tube(edge, 0.004, 4, edge.length, false), 'brass'); });
      var postG = lathe('trestlePost', [[0, 0], [0.034, 0], [0.014, 0.025], [0.008, 0.2], [0.012, 0.23], [0.008, 0.27], [0.008, 0.40], [0.02, 0.425], [0, 0.425]], 8);
      posts.forEach(function (p) { mesh(g, postG, 'brass', p.x, 0, p.z); });
    }
    return g;
  })();
  // the train itself: a tinplate locomotive and tender, two coaches and a caboose
  var TRAIN = { s: 0, on: false, cars: [], light: null };
  (function buildTrain() {
    var g = grp(SET, 'train');
    function wheels(car, len, col) {
      for (var i = 0; i < 2; i++) for (var s = -1; s <= 1; s += 2) {
        var w = mesh(car, cyl(0.028, 0.028, 0.012, 14), col || 'redPaint', s * (GAUGE / 2 - 0.004), 0.028, (i ? 1 : -1) * len * 0.3, 0, 0, Math.PI / 2);
        mesh(car, cyl(0.009, 0.009, 0.016, 8), 'brass', s * (GAUGE / 2 - 0.004), 0.028, (i ? 1 : -1) * len * 0.3, 0, 0, Math.PI / 2);
      }
    }
    // the locomotive (front toward +z of its own frame)
    var loco = grp(g, 'loco'); var Ll = 0.4;
    wheels(loco, Ll, 'redPaint');
    mesh(loco, rbox(0.13, 0.025, Ll, 0.006), 'blackIron', 0, 0.06, 0);
    var boiler = mesh(loco, cyl(0.052, 0.052, 0.25, 20), 'blackIron', 0, 0.115, 0.06, Math.PI / 2);
    [0, 0.07, 0.14].forEach(function (z) { mesh(loco, torus(0.053, 0.004, 6, 24), 'brass', 0, 0.115, z - 0.01); });
    mesh(loco, cyl(0.055, 0.055, 0.01, 20), 'brass', 0, 0.115, 0.19, Math.PI / 2);                    // the smokebox door ring
    mesh(loco, lathe('stack', [[0, 0], [0.018, 0], [0.016, 0.04], [0.026, 0.065], [0.026, 0.07], [0, 0.07]], 14), 'blackIron', 0, 0.16, 0.14);
    mesh(loco, sph(0.022, 12, 8), 'brass', 0, 0.172, 0.05);                                             // the dome
    mesh(loco, rbox(0.12, 0.11, 0.11, 0.01), 'redPaint', 0, 0.13, -0.12);                                // the cab
    mesh(loco, rbox(0.15, 0.012, 0.14, 0.004), 'blackIron', 0, 0.19, -0.12);
    mesh(loco, plane(0.05, 0.035), 'darkInside', 0.061, 0.15, -0.12, 0, Math.PI / 2);
    mesh(loco, plane(0.05, 0.035), 'darkInside', -0.061, 0.15, -0.12, 0, -Math.PI / 2);
    mesh(loco, rbox(0.12, 0.03, 0.05, 0.01), 'redPaint', 0, 0.065, 0.2);                                 // the pilot
    var lens = mesh(loco, cyl(0.016, 0.016, 0.01, 14), lensMat(0xfff0c8), 0, 0.15, 0.205, Math.PI / 2); lens.userData.lamp = true;
    mesh(loco, cyl(0.02, 0.02, 0.025, 14), 'brass', 0, 0.15, 0.19, Math.PI / 2);
    TRAIN.cars.push({ o: loco, len: Ll, off: 0 });
    var tender = grp(g, 'tender'); wheels(tender, 0.2); mesh(tender, rbox(0.12, 0.09, 0.19, 0.008), 'blackIron', 0, 0.1, 0); mesh(tender, rbox(0.1, 0.02, 0.15, 0.01), 'darkInside', 0, 0.15, 0.0);
    TRAIN.cars.push({ o: tender, len: 0.2, off: 0.33 });
    var winMats = [];
    function coach(name, bodyMat, off, lit) {
      var c = grp(g, name); wheels(c, 0.3);
      mesh(c, rbox(0.12, 0.1, 0.3, 0.012), bodyMat, 0, 0.1, 0);
      mesh(c, rbox(0.13, 0.018, 0.31, 0.008), 'trimCream', 0, 0.16, 0);
      mesh(c, cyl(0.065, 0.065, 0.3, 16, false), bodyMat, 0, 0.158, 0, Math.PI / 2).scale.set(1, 1, 0.3);
      if (lit) {
        var wm = lensMat(0xffd890); winMats.push(wm);
        for (var i = 0; i < 4; i++) [-1, 1].forEach(function (s) { mesh(c, plane(0.04, 0.03), wm, s * 0.0615, 0.12, -0.105 + i * 0.07, 0, s * Math.PI / 2); });
      }
      TRAIN.cars.push({ o: c, len: 0.3, off: off });
    }
    coach('coach 1', 'greenPaint', 0.6, true); coach('coach 2', 'greenPaint', 0.93, true); coach('caboose', 'redPaint', 1.26, true);
    TRAIN.length = 1.45;
    // the headlamp: lens, glow, a short beam ahead, a virtual light of its own (the only moving light when it runs)
    var gl = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: glowTex(), color: 0xfff0c8, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })));
    gl.scale.setScalar(0.22); gl.position.set(0, 0.15, 0.22); gl.userData.lamp = true; loco.add(gl);
    var beam = beamMesh(loco, 0.015, 0.22, 0xfff0d0); beam.position.set(0, 0.15, 0.21); beam.quaternion.setFromUnitVectors(new V3(0, -1, 0), new V3(0, -0.08, 1).normalize()); beam.scale.set(1, 1.3, 1);
    TRAIN.head = lamp('train', { color: 0xfff0c8, mats: [lens.material], glows: [gl], off: 0x302a20, extra: function (k) { beam.visible = k > 0.01 && api.beams; beam.material.opacity = 0.16 * k; } });
    TRAIN.windows = lamp('train-windows', { color: 0xffd890, mats: winMats, off: 0x1a1810 });
    TRAIN.group = g; g.userData.live = true;
    TRAIN.cars.forEach(function (c) { bake(c.o); });
  })();
  function placeTrain(s) {
    TRAIN.s = s;
    TRAIN.cars.forEach(function (c) {
      var sc = s - c.off, a = TRACK.at(sc - c.len / 2), b = TRACK.at(sc + c.len / 2), m = a.clone().add(b).multiplyScalar(0.5);
      c.o.position.set(m.x, RAIL_Y + 0.005, m.z); c.o.rotation.set(0, Math.atan2(b.x - a.x, b.z - a.z), 0);
      c.o.visible = !(TRACK.hidden(a) && TRACK.hidden(b));
      c.hidden = !c.o.visible;
    });
  }

  /* ================================================================ THE TOYS
     Repeated toys are instanced (one draw per kind and material); each has a base pose on its shelf and is re-posed by the
     motion setters (heads turning, bowing, dancing).  The heroes are built one by one. */
  function P(g, c, x, y, z, rx, ry, rz, sx, sy, sz) { return { g: g, c: c, m: M4(x, y, z, rx, ry, rz, sx, sy, sz) }; }
  var C_ = { red: 0xc0141c, navy: 0x1c2a5a, black: 0x111111, white: 0xf2eee4, gold: 0xd8a83c, skin: 0xf0c8a8, green: 0x2a6a3a, silver: 0xc8ccd2, wood: 0x9a6a40, cream: 0xf0e2c0, blue: 0x2a5aa8, yellow: 0xf0c020, pink: 0xe88aa0 };
  var KIND = {};
  // the wind-up soldier: body (head on its own instance, pivoting at the neck, y 0.165)
  // (the triangle budget, 2026-12-21: each repeated toy is a few hundred triangles; plain boxes for the small parts)
  function bx(w, h, d) { return rbox(w, h, d, 0); }
  KIND.soldierBody = mergeInto([
    P(cyl(0.04, 0.045, 0.012, 10), C_.green, 0, 0.006, 0),
    P(bx(0.046, 0.07, 0.024), C_.navy, 0, 0.047, 0), P(bx(0.05, 0.02, 0.034), C_.black, 0, 0.022, 0.004),
    P(lathe('scoat2', [[0, 0], [0.031, 0], [0.027, 0.05], [0.03, 0.08], [0, 0.088]], 8), C_.red, 0, 0.078, 0),
    P(bx(0.064, 0.009, 0.062), C_.white, 0, 0.1, 0), P(bx(0.008, 0.07, 0.006), C_.white, 0.0, 0.13, 0.027, 0, 0, 0.5),
    P(cyl(0.0095, 0.009, 0.075, 5), C_.red, -0.036, 0.122, 0, 0, 0, 0.08), P(cyl(0.0095, 0.009, 0.075, 5), C_.red, 0.036, 0.122, 0, 0, 0, -0.08),
    P(bx(0.07, 0.01, 0.026), C_.gold, 0, 0.163, 0), P(cyl(0.008, 0.008, 0.012, 5), C_.skin, 0, 0.17, 0),
  ]);
  KIND.soldierHead = mergeInto([
    P(sph(0.018, 8, 6), C_.skin, 0, 0.022, 0),
    P(cyl(0.021, 0.023, 0.06, 8), C_.black, 0, 0.062, -0.003), P(bx(0.036, 0.004, 0.012), C_.gold, 0, 0.026, 0.012),
    P(sph(0.006, 4, 3), C_.red, 0.02, 0.07, 0), P(bx(0.022, 0.004, 0.004), C_.black, 0, 0.027, 0.0175),
  ]);
  KIND.dollDress = mergeInto([P(lathe('ddress2', [[0, 0], [0.062, 0], [0.05, 0.05], [0.028, 0.12], [0.022, 0.15], [0, 0.152]], 9), 0xffffff, 0, 0, 0),
    P(cyl(0.011, 0.014, 0.05, 5), 0xffffff, -0.032, 0.125, 0, 0, 0, 0.35), P(cyl(0.011, 0.014, 0.05, 5), 0xffffff, 0.032, 0.125, 0, 0, 0, -0.35)]);
  KIND.dollSkin = mergeInto([
    P(sph(0.034, 9, 7), C_.skin, 0, 0.19, 0), P(sph(0.009, 4, 3), C_.skin, -0.044, 0.1, 0.006), P(sph(0.009, 4, 3), C_.skin, 0.044, 0.1, 0.006),
    P(bx(0.03, 0.006, 0.004), 0x3060b0, 0, 0.196, 0.032), P(bx(0.012, 0.005, 0.004), 0xc02030, 0, 0.176, 0.032),
    P(bx(0.06, 0.012, 0.03), C_.black, 0, 0.006, 0.02),
  ]);
  KIND.dollHair = mergeInto([P(sph(0.037, 8, 6), 0xffffff, 0, 0.198, -0.006, 0, 0, 0, 1, 0.95, 0.95), P(sph(0.014, 4, 3), 0xffffff, -0.036, 0.19, -0.01), P(sph(0.014, 4, 3), 0xffffff, 0.036, 0.19, -0.01)]);
  KIND.robot = mergeInto([
    P(bx(0.07, 0.07, 0.03), C_.silver, 0, 0.05, 0), P(bx(0.076, 0.018, 0.05), C_.red, 0, 0.009, 0.006),
    P(rbox(0.09, 0.1, 0.06, 0.01), C_.silver, 0, 0.135, 0), P(bx(0.06, 0.05, 0.006), C_.red, 0, 0.14, 0.031),
    P(cyl(0.01, 0.01, 0.008, 6), C_.yellow, -0.015, 0.15, 0.035, Math.PI / 2),
    P(bx(0.022, 0.075, 0.026), C_.silver, -0.057, 0.13, 0, 0, 0, 0.12), P(bx(0.022, 0.075, 0.026), C_.silver, 0.057, 0.13, 0, 0, 0, -0.12),
    P(rbox(0.072, 0.064, 0.064, 0.01), C_.silver, 0, 0.222, 0), P(bx(0.04, 0.012, 0.005), C_.black, 0, 0.205, 0.033),
    P(bx(0.1, 0.02, 0.02), C_.red, 0, 0.225, 0), P(cyl(0.002, 0.002, 0.04, 3), C_.silver, 0, 0.27, 0), P(sph(0.007, 4, 3), C_.red, 0, 0.292, 0),
  ]);
  KIND.robotEyes = mergeInto([P(cyl(0.011, 0.011, 0.006, 6), 0xffffff, -0.016, 0.232, 0.032, Math.PI / 2), P(cyl(0.011, 0.011, 0.006, 6), 0xffffff, 0.016, 0.232, 0.032, Math.PI / 2)]);
  var hullShape = [[-0.16, 0.07], [0.18, 0.07], [0.15, 0.03], [0.07, 0.0], [-0.1, 0.004], [-0.15, 0.03]];
  KIND.boatHull = mergeInto([P(extrude('hull', hullShape, 0.07, 0.012, 3), 0xffffff, 0, 0.05, 0), P(bx(0.3, 0.008, 0.07), C_.white, 0.01, 0.119, 0)]);
  (function () {
    var sail1 = new THREE.Shape(); sail1.moveTo(0, 0); sail1.lineTo(0.15, 0); sail1.quadraticCurveTo(0.08, 0.15, 0, 0.3); sail1.lineTo(0, 0);
    var sail2 = new THREE.Shape(); sail2.moveTo(0, 0.02); sail2.lineTo(-0.12, 0.02); sail2.quadraticCurveTo(-0.05, 0.12, 0, 0.26); sail2.lineTo(0, 0.02);
    KIND.boatRig = mergeInto([
      P(cyl(0.004, 0.005, 0.34, 4), C_.wood, 0.0, 0.29, 0), P(cyl(0.003, 0.003, 0.15, 4), C_.wood, 0.075, 0.14, 0, 0, 0, Math.PI / 2),
      P(extrude('sail1', sail1, 0.004, 0, 6), C_.white, 0.005, 0.135, 0), P(extrude('sail2', sail2, 0.004, 0, 6), 0xf0e8d0, -0.005, 0.135, 0),
      P(bx(0.012, 0.06, 0.04), C_.wood, -0.07, 0.03, 0), P(bx(0.012, 0.06, 0.04), C_.wood, 0.07, 0.03, 0), P(bx(0.2, 0.012, 0.06), C_.wood, 0, 0.006, 0),
      P(bx(0.03, 0.02, 0.003), C_.red, 0.015, 0.47, 0),
    ]);
  })();
  KIND.drumShell = mergeInto([P(cyl(0.08, 0.08, 0.1, 14, true), 0xffffff, 0, 0.06, 0)]);
  (function () {
    var zig = []; for (var i = 0; i <= 12; i++) { var a = i / 12 * Math.PI * 2; zig.push([Math.cos(a) * 0.082, i % 2 ? 0.1 : 0.02, Math.sin(a) * 0.082]); }
    KIND.drumRest = mergeInto([P(cyl(0.079, 0.079, 0.004, 14), 0xf2ead6, 0, 0.11, 0), P(cyl(0.079, 0.079, 0.004, 14), 0xf2ead6, 0, 0.01, 0),
      P(torus(0.083, 0.007, 3, 14), C_.gold, 0, 0.108, 0, Math.PI / 2), P(torus(0.083, 0.007, 3, 14), C_.gold, 0, 0.012, 0, Math.PI / 2),
      P(tube(zig, 0.0022, 3, 24, false), C_.white, 0, 0, 0),
      P(cyl(0.004, 0.004, 0.2, 4), C_.wood, -0.03, 0.125, 0.02, 0.2, 0, 1.3), P(cyl(0.004, 0.004, 0.2, 4), C_.wood, 0.04, 0.125, 0.0, -0.1, 0.5, 1.45)]);
  })();
  KIND.top = mergeInto([P(lathe('top2', [[0, 0], [0.006, 0.004], [0.05, 0.04], [0.055, 0.05], [0.05, 0.06], [0.016, 0.075], [0.006, 0.08], [0.006, 0.11], [0, 0.115]], 10), 0xffffff, 0, 0, 0)]);
  (function () {                                                    // the top's painted bands: colour by height
    var g = KIND.top, P_ = g.attributes.position, c = new Float32Array(P_.count * 3), col = new THREE.Color();
    for (var i = 0; i < P_.count; i++) { var y = P_.getY(i); col.set(y < 0.03 ? C_.red : y < 0.045 ? C_.yellow : y < 0.058 ? C_.blue : y < 0.075 ? C_.red : C_.wood); c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  })();
  KIND.truck = mergeInto([
    P(rbox(0.2, 0.05, 0.08, 0.008), C_.red, 0, 0.045, 0), P(rbox(0.06, 0.05, 0.078, 0.01), C_.red, 0.07, 0.09, 0), P(bx(0.004, 0.03, 0.05), 0x8ac0e0, 0.1, 0.095, 0),
    P(bx(0.14, 0.01, 0.03), C_.white, -0.03, 0.085, 0, 0, 0, 0.06),
    P(cyl(0.02, 0.02, 0.1, 8), C_.black, -0.06, 0.02, 0.0, Math.PI / 2), P(cyl(0.02, 0.02, 0.1, 8), C_.black, 0.06, 0.02, 0.0, Math.PI / 2),
  ]);
  // the striped ball and the letter blocks have their own little textures
  var BALL_T = (function () { var c = cnv(256, 128), g = c.getContext('2d'), cols = ['#d42020', '#f6f2e6', '#2050b0', '#f0c020', '#f6f2e6', '#2a8a4a']; for (var i = 0; i < 6; i++) { g.fillStyle = cols[i]; g.fillRect(i * 256 / 6, 0, 256 / 6 + 1, 128); } g.fillStyle = '#f6f2e6'; g.fillRect(0, 0, 256, 10); g.fillRect(0, 118, 256, 10); return ctex(c, true); })();
  std('ballMat', { map: BALL_T, roughness: 0.3, envMapIntensity: 0.8 }, null, { toy: true });
  KIND.ball = (function () { var g = new THREE.SphereGeometry(0.065, 12, 8); g.translate(0, 0.065, 0); return keep(g); })();
  var BLOCK_T = (function () {
    var c = cnv(512, 256), g = c.getContext('2d'), L = 'ABCDEFGH', cols = ['#c8202a', '#2a5ab0', '#e0a020', '#2a8a4a', '#8a3aa0', '#d05a20', '#1a8aa0', '#b02a60'];
    for (var i = 0; i < 8; i++) {
      var x = (i % 4) * 128, y = Math.floor(i / 4) * 128;
      g.fillStyle = '#efe0c0'; g.fillRect(x, y, 128, 128); g.strokeStyle = cols[i]; g.lineWidth = 12; g.strokeRect(x + 10, y + 10, 108, 108);
      g.fillStyle = cols[(i + 3) % 8]; g.font = 'bold 84px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(L[i], x + 64, y + 70);
      grime(g, 0, 0, { n: 0, blots: 0 });
    }
    return ctex(c, true);
  })();
  std('blockMat', { map: BLOCK_T, roughness: 0.55, envMapIntensity: 0.4 }, 'paintedWood', { ew: 'wood', ns: 0.3, toy: true });
  KIND.block = (function () {
    var g = rbox(0.065, 0.065, 0.065, 0.005).clone(); keep(g); var N = g.attributes.normal, uv = g.attributes.uv, Pp = g.attributes.position;
    for (var i = 0; i < Pp.count; i++) {
      var nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i), ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz), face, u, v;
      if (ax >= ay && ax >= az) { face = nx > 0 ? 0 : 1; u = Pp.getZ(i) * -Math.sign(nx); v = Pp.getY(i); }
      else if (ay >= az) { face = ny > 0 ? 2 : 3; u = Pp.getX(i); v = -Pp.getZ(i) * Math.sign(ny); }
      else { face = nz > 0 ? 4 : 5; u = Pp.getX(i) * Math.sign(nz); v = Pp.getY(i); }
      u = u / 0.065 + 0.5; v = v / 0.065 + 0.5;
      uv.setXY(i, ((face % 4) + u) / 4, 1 - (Math.floor(face / 4) + 1 - v) / 2);
    }
    g.translate(0, 0.0325, 0); return g;
  })();

  // ---- the instanced kinds: each a list of instances { m (base, SET frame), front (bow pivot), ph (phase) }
  var INST = {};
  function kindMesh(name, geos, mats, count, o) {
    o = o || {};
    var list = geos.map(function (g, i) {
      var m = typeof mats[i] === 'string' ? mat(mats[i]) : mats[i];
      var im = new THREE.InstancedMesh(g, m, count); im.name = 'toys: ' + name + ' ' + i; im.castShadow = SHADOWS;
      im.count = 0; SET.add(im); return im;
    });
    INST[name] = { meshes: list, inst: [], colours: o.colours, sub: o.sub || {}, front: o.front || 0.03 };
    return INST[name];
  }
  kindMesh('soldier', [KIND.soldierBody, KIND.soldierHead], ['toyMix', 'toyMix'], 80, { sub: { 1: 0.165 }, front: 0.04 });
  kindMesh('doll', [KIND.dollDress, KIND.dollSkin, KIND.dollHair], [std('dollDress', { color: 0xffffff, roughness: 0.85 }, 'velvet', { fur: true, ns: 0.4, toy: true }), 'toyMix', std('dollHair', { color: 0xffffff, roughness: 0.7 }, null, { toy: true })], 60, { colours: [[0xd04060, 0x3a6ad0, 0xf0d040, 0x40a070, 0xf0f0f0, 0x9a50c0], null, [0x5a3418, 0xe8c070, 0x2a1a10, 0xb04a20]], front: 0.06 });
  kindMesh('robot', [KIND.robot, KIND.robotEyes], ['toyTin', lensMat(0xff5030)], 40, { front: 0.04 });
  kindMesh('boat', [KIND.boatHull, KIND.boatRig], [std('boatHull', { color: 0xffffff, roughness: 0.3 }, 'paintedWood', { ew: 'paint', ns: 0.3, toy: true }), 'toyMix'], 24, { colours: [[0x2050a0, 0xc02020, 0x1a6a5a, 0xf0e8d0, 0x203050]], front: 0.035 });
  kindMesh('drum', [KIND.drumShell, KIND.drumRest], [std('drumShell', { color: 0xffffff, roughness: 0.35 }, 'paintedWood', { ew: 'paint', ns: 0.25, toy: true }), 'toyMix'], 30, { colours: [[0xc01822, 0x2448a0, 0x1e7a40, 0xe8e0d0]], front: 0.08 });
  kindMesh('top', [KIND.top], ['toyMix'], 30, { front: 0.05 });
  kindMesh('truck', [KIND.truck], ['toyMix'], 16, { front: 0.04 });
  kindMesh('ball', [KIND.ball], ['ballMat'], 24, { front: 0.065 });
  kindMesh('block', [KIND.block], ['blockMat'], 260, { front: 0.03 });
  var GAMES = [['ROCKET RANGERS', '#1a2a6a', '#f0c020'], ['TIDDLYWINKS', '#c02030', '#f6ead0'], ['SPACE CADET', '#101830', '#e04030'], ['FARMYARD FUN', '#2a7a3a', '#f8e8b0'],
    ['SNAKES & LADDERS', '#e0a020', '#2a1a10'], ['TIN CAN ALLEY', '#6a2a8a', '#f0f0f0'], ['MAGIC SLATE', '#202020', '#f0d080'], ['CIRCUS PARADE', '#d04020', '#fff2c0']];
  var GAME_T = (function () {
    var c = cnv(1024, 512), g = c.getContext('2d');
    GAMES.forEach(function (gm, i) {
      var x = (i % 4) * 256, y = Math.floor(i / 4) * 256;
      g.fillStyle = gm[1]; g.fillRect(x, y, 256, 256);
      g.strokeStyle = gm[2]; g.lineWidth = 6; g.strokeRect(x + 12, y + 12, 232, 232);
      for (var k = 0; k < 10; k++) { g.fillStyle = 'rgba(255,255,255,' + rr(0.05, 0.16) + ')'; g.beginPath(); g.arc(x + rr(30, 226), y + rr(90, 220), rr(8, 30), 0, Math.PI * 2); g.fill(); }
      g.fillStyle = gm[2]; g.save(); g.translate(x + 128, y + 128); g.rotate(-0.08); fitText(g, gm[0], 0, -50, 220, 44, FONT_SANS, 'bold'); g.restore();
      g.font = 'bold 18px Georgia'; g.textAlign = 'center'; g.fillText('PEMBERTON\'S OWN', x + 128, y + 226);
      g.fillStyle = gm[2]; g.beginPath(); g.moveTo(x + 128, y + 110); for (var s = 0; s < 10; s++) { var a = s / 10 * Math.PI * 2 - Math.PI / 2, r = s % 2 ? 16 : 40; g.lineTo(x + 128 + Math.cos(a) * r, y + 150 + Math.sin(a) * r); } g.fill();
    });
    grime(g, 1024, 512, { n: 3000, a: 0.06, blots: 20, blotA: 0.06 });
    return ctex(c, true);
  })();
  std('gameBox', { map: GAME_T, roughness: 0.6, envMapIntensity: 0.4 }, null, { toy: true });
  function gameGeo(i, w, h, d) {
    return cached('game' + i + [w, h, d].join(','), function () {
      var g = rbox(w, h, d, 0.004).clone(), N = g.attributes.normal, uv = g.attributes.uv, Pp = g.attributes.position;
      var cx = (i % 4) * 0.25, cy = 1 - (Math.floor(i / 4) + 1) * 0.5;
      for (var q = 0; q < Pp.count; q++) {
        if (N.getY(q) > 0.7) uv.setXY(q, cx + (Pp.getX(q) / w + 0.5) * 0.25, cy + (-Pp.getZ(q) / d + 0.5) * 0.5);
        else if (Math.abs(N.getZ(q)) > 0.7) uv.setXY(q, cx + (Pp.getX(q) / w + 0.5) * 0.25, cy + 0.02 + (Pp.getY(q) / h + 0.5) * 0.03);
        else uv.setXY(q, cx + 0.01, cy + 0.01);
      }
      return g;
    });
  }

  // an upright boxed toy: the printed lid faces front (a plain box: 12 triangles)
  function uprightGeo(i, w, h, d) {
    return cached('up' + i + [w, h, d].join(','), function () {
      var g = rbox(w, h, d, 0).clone(), N = g.attributes.normal, uv = g.attributes.uv, Pp = g.attributes.position;
      var cx = (i % 4) * 0.25, cy = 1 - (Math.floor(i / 4) + 1) * 0.5;
      for (var q = 0; q < Pp.count; q++) {
        if (N.getZ(q) > 0.7) uv.setXY(q, cx + 0.02 + (Pp.getX(q) / w + 0.5) * 0.21, cy + 0.04 + (Pp.getY(q) / h + 0.5) * 0.42);
        else uv.setXY(q, cx + 0.01, cy + 0.01);
      }
      return g;
    });
  }
  function backRow(sl) {
    for (var x = sl.x0 + 0.08; x < sl.x1 - 0.07;) {
      var w = rr(0.12, 0.2), h = rr(0.16, 0.34), d = rr(0.06, 0.1);
      if (x + w > sl.x1) break;
      mesh(sl.frame, uprightGeo(Math.floor(rnd() * 8), w, h, d), 'gameBox', x + w / 2, sl.y + h / 2, -0.17 + rr(-0.02, 0.02), 0, rr(-0.12, 0.12), 0);
      x += w + rr(0.01, 0.04);
    }
  }
  // ---- placing: a shelf slot's local frame to the SET's
  function slotMatrix(slot, x, z, yaw, s, y) {
    slot.frame.updateMatrix();
    return new THREE.Matrix4().multiplyMatrices(slot.frame.matrix, M4(x, (y === undefined ? slot.y : y), z, 0, yaw || 0, 0, s || 1, s || 1, s || 1));
  }
  function addInst(kind, m, o) { var k = INST[kind]; k.inst.push(Object.assign({ m: m, ph: rnd(), ci: k.inst.length }, o || {})); }
  var THEMES = {
    soldiers: function (sl) { for (var x = sl.x0 + 0.05; x < sl.x1 - 0.03; x += 0.09) addInst('soldier', slotMatrix(sl, x, 0.06, rr(-0.05, 0.05), 1)); },
    dolls: function (sl) { for (var x = sl.x0 + 0.07; x < sl.x1 - 0.06; x += 0.13) addInst('doll', slotMatrix(sl, x, rr(0.0, 0.08), rr(-0.25, 0.25), rr(0.95, 1.1))); },
    robots: function (sl) { for (var x = sl.x0 + 0.07; x < sl.x1 - 0.06; x += 0.125) addInst('robot', slotMatrix(sl, x, rr(0.0, 0.08), rr(-0.35, 0.35), rr(0.95, 1.12))); },
    boats: function (sl) { for (var x = sl.x0 + 0.19; x < sl.x1 - 0.16; x += 0.36) addInst('boat', slotMatrix(sl, x, 0.02, rr(-0.15, 0.15), rr(0.92, 1.0))); },
    drums: function (sl) { for (var x = sl.x0 + 0.1; x < sl.x1 - 0.08; x += 0.24) { addInst('drum', slotMatrix(sl, x, 0.04, rr(0, 6), rr(0.9, 1.1))); } },
    teddies: function (sl) { for (var x = sl.x0 + 0.11; x < sl.x1 - 0.1; x += 0.2) addInst('teddy', slotMatrix(sl, x, 0.02, rr(-0.3, 0.3), rr(0.9, 1.15))); },
    blocks: function (sl) {
      for (var x = sl.x0 + 0.06; x < sl.x1 - 0.05; x += 0.13) {
        var n = 2 + Math.floor(rnd() * 5), z = rr(-0.02, 0.08);
        for (var i = 0; i < n; i++) addInst('block', slotMatrix(sl, x + rr(-0.006, 0.006), z, Math.floor(rnd() * 4) * Math.PI / 2 + rr(-0.15, 0.15), 1, sl.y + i * 0.066), { stackBase: i === 0, lvl: i });
        if (rnd() < 0.5) addInst('block', slotMatrix(sl, x + 0.06, z + 0.07, rr(0, 6), 1));
      }
    },
    tops: function (sl) { for (var x = sl.x0 + 0.06; x < sl.x1 - 0.05; x += 0.15) { if (rnd() < 0.55) addInst('top', slotMatrix(sl, x, rr(0, 0.08), rr(0, 6), rr(0.9, 1.2))); else addInst('ball', slotMatrix(sl, x + 0.02, rr(0, 0.06), rr(0, 6), rr(0.85, 1.05))); } },
    trucks: function (sl) { for (var x = sl.x0 + 0.13; x < sl.x1 - 0.12; x += 0.26) addInst('truck', slotMatrix(sl, x, rr(0.0, 0.06), rr(-0.3, 0.3) + (rnd() < 0.5 ? 0 : Math.PI), 1)); },
    games: function (sl) {
      for (var x = sl.x0 + 0.17; x < sl.x1 - 0.15; x += 0.34) {
        var n = 2 + Math.floor(rnd() * 4), y = sl.y;
        for (var i = 0; i < n; i++) { var h = rr(0.04, 0.07), gi = Math.floor(rnd() * 8); var mm = mesh(sl.frame, gameGeo(gi, 0.3, h, 0.22), 'gameBox', x + rr(-0.01, 0.01), y + h / 2, rr(-0.04, 0.02), 0, rr(-0.06, 0.06)); y += h; }
        if (rnd() < 0.5) { var gi2 = Math.floor(rnd() * 8); mesh(sl.frame, gameGeo(gi2, 0.3, 0.22, 0.05), 'gameBox', x, sl.y + 0.11, -0.17, -Math.PI / 2 + 0.25, 0, 0); }
      }
    },
  };
  var PLAN = {                                                    // unit: [bay][level] -> theme (level 0 of A and C is the train's)
    A: [[null, 'games', 'soldiers', 'drums', 'boats'], [null, 'blocks', 'soldiers', 'dolls', 'teddies'], [null, 'robots', 'dolls', 'tops', 'games']],
    B: [['games', 'teddies', 'boats', 'drums', 'dolls']],
    C: [[null, 'robots', 'tops', 'soldiers', 'teddies'], [null, 'drums', 'boats', 'dolls', 'games']],
    D: [['games', 'teddies', 'robots', 'drums', 'dolls'], ['trucks', 'blocks', 'teddies', 'soldiers', 'boats']],
  };

  /* ================================================================ THE GIANT BEAR (stage right): one soft surface for the
     body, one for the head (it tips back on a hinge at the back of the neck; Dez looks out of the neck), mohair from Poly Haven's
     curly teddy, a lighter muzzle, belly and ear cups, felt pads, glass eyes, a stitched nose and a red satin bow. */
  var BEAR = { k: 0, bow: 0, x: 5.08, z: -1.12, turn: 34, s: 0.78 };
  function bearBodyF(x, y, z) {
    var ax = Math.abs(x);
    var d = sdEll(x, y, z, 0, 0.82, 0, 0.92, 0.8, 0.78);
    d = smin(d, sdEll(x, y, z, 0, 1.45, -0.05, 0.72, 0.76, 0.62), 0.35);
    d = smin(d, sdEll(x, y, z, 0, 1.0, 0.32, 0.64, 0.58, 0.46), 0.22);
    d = smin(d, sdCap(ax, y, z, 0.45, 0.44, 0.1, 0.63, 0.38, 0.92, 0.37, 0.31), 0.16);
    d = smin(d, sdEll(ax, y, z, 0.65, 0.4, 1.1, 0.3, 0.37, 0.2), 0.1);
    d = smin(d, sdCap(ax, y, z, 0.6, 1.8, 0.0, 0.95, 1.08, 0.36, 0.25, 0.21), 0.14);
    d = smin(d, sdEll(ax, y, z, 0.98, 0.98, 0.42, 0.2, 0.23, 0.2), 0.1);
    d = smax(d, 0.02 - y, 0.06);                                       // sits flat on the floor
    var neck = Math.max(Math.sqrt(x * x + (z + 0.04) * (z + 0.04)) - 0.3, 1.92 - y);
    return smax(d, -neck, 0.05);                                       // the open neck (the thief's window)
  }
  function bearHeadF(x, y, z) {
    var ax = Math.abs(x);
    var d = sdEll(x, y, z, 0, 2.62, 0.0, 0.66, 0.6, 0.6);
    d = smin(d, sdEll(x, y, z, 0, 2.45, 0.1, 0.68, 0.44, 0.55), 0.2);
    d = smin(d, sdEll(x, y, z, 0, 2.42, 0.53, 0.34, 0.26, 0.3), 0.12);
    d = smin(d, sdEll(ax, y, z, 0.52, 3.1, -0.02, 0.26, 0.25, 0.11), 0.08);
    d = smax(d, -sdEll(ax, y, z, 0.52, 3.09, 0.08, 0.17, 0.16, 0.08), 0.03);
    return smax(d, 2.1 - y, 0.04);
  }
  function bearColour(cream) {
    return function (x, y, z, nx, ny, nz, c) {
      var ax = Math.abs(x), k = 0;
      if (cream === 'body') {
        k = smooth(1 - Math.hypot(ax / 0.42, (y - 1.05) / 0.5)) * smooth((z - 0.25) / 0.2);
        var pad = smooth((z - 1.22) / 0.06) * smooth(1 - Math.hypot((ax - 0.65) / 0.22, (y - 0.42) / 0.28));
        var ppad = smooth(1 - Math.hypot((ax - 1.02) / 0.13, (y - 0.92) / 0.14)) * smooth((z - 0.5) / 0.08);
        c.setRGB(0.9, 0.86, 0.82).lerp(new THREE.Color(1.18, 1.1, 0.98), k);
        if (pad + ppad > 0.01) c.lerp(new THREE.Color(0.42, 0.28, 0.2), Math.min(1, pad + ppad));
      } else {
        k = smooth(1 - Math.hypot(x / 0.32, (y - 2.4) / 0.22)) * smooth((z - 0.35) / 0.15);
        var ear = smooth(1 - Math.hypot((ax - 0.52) / 0.15, (y - 3.09) / 0.14)) * smooth((z - 0.03) / 0.04);
        c.setRGB(0.92, 0.88, 0.84).lerp(new THREE.Color(1.2, 1.12, 1.0), Math.max(k, ear * 0.9));
      }
    };
  }
  (function buildBear() {
    // (2026-12-21: moved from up right (2.40, 3.05), where it hid the elevator from the centre seats wherever it stood on stage right,
    // to the apron's down-right corner outside the train's loop, against the proscenium, turned to the house: the store's mascot at
    // the edge of the stage. Scaled to 0.78 (2.65 m sitting, still half again a person) so it fits the corner.)
    var g = grp(SET, 'bear', BEAR.x, 0, BEAR.z, Math.PI + BEAR.turn * DEG); g.scale.setScalar(BEAR.s); BEAR.group = g;
    var body = mesh(g, sdfMesh(bearBodyF, [-1.25, 0, -0.85, 1.25, 2.3, 1.35], 0.066, bearColour('body'), 0.22), 'teddy');
    body.name = 'bear body';
    mesh(g, cyl(0.29, 0.29, 0.02, 24), 'darkInside', 0, 1.9, -0.04);  // inside the neck: dark
    var pivot = grp(g, 'bear head pivot', 0, 2.05, -0.42); BEAR.pivot = pivot;
    var head = grp(pivot, 'bear head', 0, -2.05, 0.42);
    mesh(head, sdfMesh(bearHeadF, [-0.85, 2.06, -0.66, 0.85, 3.42, 0.9], 0.048, bearColour('head'), 0.12), 'teddy').name = 'bear head';
    mesh(head, cyl(0.42, 0.44, 0.02, 28), 'felt', 0, 2.11, 0.02);
    [-1, 1].forEach(function (s) {
      mesh(head, sph(0.075, 18, 12), 'buttonBlack', s * 0.24, 2.72, 0.53);
      mesh(head, torus(0.08, 0.008, 6, 20), 'felt', s * 0.24, 2.72, 0.52, 0, s * 0.35, 0);
    });
    mesh(head, sph(0.11, 18, 12), 'buttonBlack', 0, 2.51, 0.78, 0, 0, 0, 1, 0.68, 0.62);
    var mouth = [[0, 2.45, 0.83], [0, 2.36, 0.82], [0.07, 2.31, 0.79], [0.14, 2.33, 0.75]], mouth2 = [[0, 2.36, 0.82], [-0.07, 2.31, 0.79], [-0.14, 2.33, 0.75]];
    mesh(head, tube(mouth, 0.009, 5, 16), 'felt'); mesh(head, tube(mouth2, 0.009, 5, 12), 'felt');
    // the bow: a band round the neck, two loops, a knot and two tails with V-cut ends
    var bow = grp(g, 'bow', 0, 2.02, 0);
    mesh(bow, torus(0.46, 0.075, 10, 40), 'satinRed', 0, 0, -0.03, Math.PI / 2, 0, 0, 1, 0.84, 1);
    [-1, 1].forEach(function (s) {
      var loop = mesh(bow, torus(0.17, 0.065, 10, 28), 'satinRed', s * 0.2, 0.03, 0.44, 0, s * 0.35, s * 0.4); loop.scale.set(1, 0.7, 0.5);
      var tail = new THREE.Shape(); tail.moveTo(-0.07, 0); tail.lineTo(0.07, 0); tail.lineTo(0.09, -0.5); tail.lineTo(0.0, -0.42); tail.lineTo(-0.06, -0.52); tail.lineTo(-0.07, 0);
      mesh(bow, extrude('bowtail', tail, 0.02, 0.006, 4), 'satinRed', s * 0.07, -0.02, 0.47, -0.25, 0, s * 0.35);
    });
    mesh(bow, sph(0.09, 16, 12), 'satinRed', 0, 0.0, 0.47, 0, 0, 0, 1, 0.85, 0.7);
    blob(g, 2.1, 2.2, 0, 0, 0.25, 0, 0.7);
    // a little brass-edged card on a stand at its foot
    var card = grp(g, 'bear card', 0.0, 0, 1.45, 0);
    mesh(card, rbox(0.03, 0.18, 0.03, 0.008), 'brass', 0, 0.09, 0);
    mesh(card, rbox(0.12, 0.012, 0.12, 0.004), 'brass', 0, 0.006, 0);
    decal(card, 0.3, 0.2, function (gg, W, H) { gg.fillStyle = '#f4ead2'; gg.fillRect(0, 0, W, H); gg.strokeStyle = '#a0802a'; gg.lineWidth = 6; gg.strokeRect(6, 6, W - 12, H - 12); gg.fillStyle = '#7a1010';
      fitText(gg, 'BARNABY', W / 2, H * 0.33, W * 0.8, H * 0.26, FONT_DECO, 'bold'); gg.fillStyle = '#2a2016'; fitText(gg, 'NOT FOR SALE', W / 2, H * 0.62, W * 0.7, H * 0.13, FONT_SERIF); fitText(gg, 'please do not climb', W / 2, H * 0.8, W * 0.6, H * 0.1, FONT_SCRIPT, 'normal'); }, 0, 0.24, 0.02, -0.15, 0, 0, { opaque: true });
    mesh(card, rbox(0.32, 0.22, 0.012, 0.004), 'brass', 0, 0.24, 0.008, -0.15, 0, 0);
  })();
  function poseBear() { BEAR.pivot.rotation.x = -(smooth(BEAR.k) * 38 * DEG) + smooth(BEAR.bow) * 12 * DEG; }

  // the shelves' little teddies: the same idea, one small soft surface, instanced
  KIND.teddy = (function () {
    function f(x, y, z) {
      var ax = Math.abs(x), d = sdEll(x, y, z, 0, 0.07, 0, 0.06, 0.065, 0.05);
      d = smin(d, sdEll(x, y, z, 0, 0.155, 0.005, 0.045, 0.042, 0.042), 0.015);
      d = smin(d, sdEll(x, y, z, 0, 0.145, 0.04, 0.02, 0.016, 0.02), 0.008);
      d = smin(d, sdEll(ax, y, z, 0.034, 0.195, 0, 0.016, 0.016, 0.008), 0.006);
      d = smin(d, sdCap(ax, y, z, 0.035, 0.03, 0.02, 0.045, 0.02, 0.075, 0.022, 0.02), 0.012);
      d = smin(d, sdCap(ax, y, z, 0.05, 0.11, 0.0, 0.07, 0.06, 0.03, 0.016, 0.014), 0.012);
      return smax(d, -y, 0.004);
    }
    var g = sdfMesh(f, [-0.09, 0, -0.07, 0.09, 0.23, 0.11], 0.03, function (x, y, z, nx, ny, nz, c) { c.setRGB(0.95, 0.92, 0.9); if (z > 0.045 && Math.abs(y - 0.145) < 0.02) c.setRGB(1.15, 1.08, 0.98); });
    return g;
  })();
  var TEDDY_EYES = mergeInto([P(sph(0.0055, 4, 3), C_.black, -0.016, 0.163, 0.04), P(sph(0.0055, 4, 3), C_.black, 0.016, 0.163, 0.04), P(sph(0.007, 4, 3), C_.black, 0, 0.148, 0.062),
    P(torus(0.032, 0.006, 3, 10), C_.red, 0, 0.115, 0.0, Math.PI / 2 - 0.1)]);
  kindMesh('teddy', [KIND.teddy, TEDDY_EYES], [std('teddySmall', { color: 0xd8a070, roughness: 1, vertexColors: true, envMapIntensity: 0.15 }, 'teddy', { fur: true, toy: true }), 'toyMix'], 40, { front: 0.06 });

  /* ================================================================ THE MANNEQUINS (stage left): a family of four in winter
     coats on a low oval platform, 1960s fibreglass figures (moulded hair, painted faces); Gladys is the mother.  Each figure is
     its coat, its skin, its legs and shoes and its hat, each one smooth surface. */
  var MANNEQUINS = {};
  function figure(name, o) {
    var s = o.h / 1.8, hs = o.headK || 1.1, flare = o.flare || 0.22, slim = o.slim || 1, g = grp(SET, 'mannequin ' + name, o.x, MQ_TOP, o.z, Math.PI - (o.ry || 0));
    function S(v) { return v * s; }
    var hy = 1.64, hcy = hy * s, hand = o.handIn ? [0.16, 0.84, 0.15] : [0.215, 0.83, 0.08];
    function headF(x, y, z) {                                          // the head in its own scaled frame (the children's heads are bigger)
      var X = x / hs, Y = (y - hy) / hs + hy, Z = z / hs, aX = Math.abs(X);
      var d = sdEll(X, Y, Z, 0, hy, 0, 0.086, 0.113, 0.1);
      d = smin(d, sdEll(X, Y, Z, 0, hy - 0.055, 0.025, 0.066, 0.068, 0.076), 0.03);
      d = smin(d, sdEll(X, Y, Z, 0, hy - 0.008, 0.097, 0.011, 0.024, 0.02), 0.012);
      d = smin(d, sdEll(aX, Y, Z, 0.085, hy - 0.01, -0.005, 0.012, 0.026, 0.018), 0.008);
      return d * hs;
    }
    function coatF(x, y, z) {
      x /= s; y /= s; z /= s; var ax = Math.abs(x);
      var d = sdCap(x, y, z / 0.72, 0, 1.02, 0, 0, 1.3, 0.02, 0.138 * slim, 0.158 * slim) * 0.72;
      d = smin(d, sdEll(x, y, z, 0, 1.385, 0, 0.185 * slim, 0.062, 0.105), 0.05);
      d = smin(d, sdEll(x, y, z, 0, 1.24, 0.03, 0.158 * slim, 0.15, 0.108), 0.05);
      var t = Math.max(0, Math.min(1, (1.02 - y) / (1.02 - 0.55))), r = (0.145 + (flare - 0.145) * t * (0.6 + 0.4 * t)) * slim;
      var skirt = Math.max(Math.hypot(x, z / 0.74) - r, Math.max(y - 1.04, 0.55 - y)) * 0.74;
      d = smin(d, skirt, 0.035);
      d = smin(d, sdCap(ax, y, z, 0.175 * slim, 1.37, 0, 0.222, 1.1, 0.0, 0.05, 0.047), 0.035);
      d = smin(d, sdCap(ax, y, z, 0.222, 1.1, 0.0, hand[0], hand[1] + 0.05, hand[2] - 0.01, 0.046, 0.043), 0.025);
      d = smin(d, sdEll(ax, y, z, hand[0], hand[1] + 0.055, hand[2] - 0.01, 0.052, 0.03, 0.052), 0.01);
      var col = Math.hypot(Math.hypot(x, z - 0.005) - 0.062, (y - 1.43) / 0.8) - 0.026;            // the collar, standing round the neck
      return smin(d, col, 0.02) * s;
    }
    function skinF(x, y, z) {
      var X = x / s, Y = y / s, Z = z / s, aX = Math.abs(X);
      var d = headF(X, Y, Z) * s;
      d = smin(d, sdCap(X, Y, Z, 0, 1.4, 0, 0, hy - 0.06, 0.0, 0.041, 0.039) * s, 0.02 * s);
      d = Math.min(d, smin(sdEll(aX, Y, Z, hand[0], hand[1], hand[2], 0.026, 0.055, 0.035), sdEll(aX, Y, Z, hand[0] - 0.02, hand[1] + 0.01, hand[2] + 0.02, 0.01, 0.025, 0.012), 0.01) * s);
      return d;
    }
    function hairF(x, y, z) {
      var X = x / s, Y = y / s, Z = z / s, hX = X / hs, hY = (Y - hy) / hs + hy, hZ = Z / hs, ahX = Math.abs(hX), d, keep;
      if (o.hairStyle === 'bouffant') {
        d = sdEll(hX, hY, hZ, 0, hy + 0.025, -0.012, 0.1, 0.11, 0.112);
        d = smin(d, sdEll(ahX, hY, hZ, 0.088, hy - 0.08, -0.02, 0.05, 0.04, 0.075), 0.03);
        keep = Math.min(hy + 0.04 - hY + Math.max(0, -hZ) * 0, Math.max(hZ - 0.035, hy - 0.12 - hY));
      } else if (o.hairStyle === 'long') {
        d = sdEll(hX, hY, hZ, 0, hy + 0.012, -0.008, 0.094, 0.12, 0.108);
        d = smin(d, sdCap(hX, hY, hZ, 0, hy - 0.02, -0.055, 0, hy - 0.21, -0.07, 0.08, 0.065), 0.04);
        keep = Math.min(hy + 0.025 - hY, Math.max(hZ - 0.03, hy - 0.26 - hY));
      } else {
        d = sdEll(hX, hY, hZ, 0, hy + 0.01, -0.006, 0.093, 0.122, 0.106);
        keep = Math.min(hy + 0.05 - hY, Math.max(hZ - 0.02, hy - 0.04 - hY));
      }
      return Math.max(d, keep) * hs * s;
    }
    var COAT = vstd(o.coat), cell = 0.036 * s;
    mesh(g, sdfMesh(coatF, [S(-0.34), S(0.5), S(-0.2), S(0.34), S(1.5), S(0.25)], cell, null, S(0.06)), COAT).name = name + ' coat';
    mesh(g, sdfMesh(skinF, [S(-0.28), S(0.72), S(-0.15), S(0.28), S(hy + 0.16 * hs), S(0.2)], 0.025 * s, null, S(0.03)), 'mqSkin').name = name + ' skin';
    mesh(g, sdfMesh(hairF, [S(-0.17 * hs), S(hy - 0.3 * hs), S(-0.2 * hs), S(0.17 * hs), S(hy + 0.17 * hs), S(0.14 * hs)], 0.022 * s, null, S(0.03)), std('hair' + o.hair.toString(16), { color: o.hair, roughness: 0.32, vertexColors: true, envMapIntensity: 0.9 })).name = name + ' hair';
    mesh(g, sdfMesh(function (x, y, z) { x /= s; y /= s; z /= s; return sdCap(Math.abs(x), y, z, 0.082, 0.75, 0, 0.086, 0.1, 0.0, o.trousers ? 0.06 : 0.045, o.trousers ? 0.054 : 0.034) * s; }, [S(-0.17), S(0.04), S(-0.09), S(0.17), S(0.82), S(0.09)], 0.028 * s, null, S(0.04)), vstd(o.trousers || 'stockings')).name = name + ' legs';
    mesh(g, sdfMesh(function (x, y, z) { x /= s; y /= s; z /= s; return smax(sdEll(Math.abs(x), y, z, 0.086, 0.045, 0.04, 0.041, 0.045, 0.104), -y + 0.002, 0.01) * s; }, [S(-0.16), S(0), S(-0.09), S(0.16), S(0.1), S(0.17)], 0.024 * s), 'leatherBlack');
    // the coat's details: buttons, pocket flaps, lapels (men) or a belt (women and girls)
    for (var b = 0; b < (o.buttons || 3); b++) mesh(g, sph(0.012 * s, 8, 5), o.buttonMat || 'leatherBlack', S(0.04), S(1.26 - b * 0.14), S(0.142 + Math.min(1, b) * 0.012), 0, 0, 0, 1, 1, 0.6);
    [-1, 1].forEach(function (k) {
      mesh(g, rbox(S(0.11), S(0.03), S(0.015), 0.004), o.coat, k * S(0.1), S(0.86), S(0.145), -0.12, k * 0.45, 0);
      if (o.lapels) { var lp = new THREE.Shape(); lp.moveTo(0, 0); lp.lineTo(0.05, -0.02); lp.lineTo(0.0, -0.2); lp.lineTo(-0.012, -0.02); lp.lineTo(0, 0); mesh(g, extrude('lapel', lp, 0.008, 0.002, 2), o.coat, k * S(0.045), S(1.41), S(0.135), -0.12, k * 0.35, k * 0.15, s, s, s); }
    });
    if (o.belt) { var bt = mesh(g, torus(0.15 * slim * s, 0.016 * s, 6, 28), 'leatherBlack', 0, S(1.03), S(0.012), Math.PI / 2, 0, 0, 1, 0.74, 1); mesh(g, rbox(S(0.045), S(0.04), S(0.012), 0.003), 'brass', 0, S(1.03), S(0.125)); }
    // the painted face: two eyes with brows (each angled to the face), a mouth
    var eyeZ = 0.094 * hs * s;
    [-1, 1].forEach(function (k) {
      decal(g, S(0.046) * hs, S(0.04) * hs, function (gg, W, H) {
        gg.clearRect(0, 0, W, H);
        gg.strokeStyle = 'rgba(70,45,30,0.95)'; gg.lineWidth = H * 0.07; gg.beginPath(); gg.moveTo(W * 0.12, H * 0.3); gg.quadraticCurveTo(W * 0.5, H * 0.08, W * 0.9, H * 0.26); gg.stroke();
        gg.fillStyle = '#ffffff'; gg.beginPath(); gg.moveTo(W * 0.12, H * 0.66); gg.quadraticCurveTo(W * 0.5, H * 0.38, W * 0.9, H * 0.64); gg.quadraticCurveTo(W * 0.5, H * 0.86, W * 0.12, H * 0.66); gg.fill();
        gg.fillStyle = o.eyes || '#4a6a9a'; gg.beginPath(); gg.arc(W * 0.5, H * 0.64, H * 0.13, 0, Math.PI * 2); gg.fill();
        gg.fillStyle = '#0a0a0a'; gg.beginPath(); gg.arc(W * 0.5, H * 0.64, H * 0.06, 0, Math.PI * 2); gg.fill();
        gg.strokeStyle = '#101010'; gg.lineWidth = H * 0.06; gg.beginPath(); gg.moveTo(W * 0.1, H * 0.66); gg.quadraticCurveTo(W * 0.5, H * 0.36, W * 0.94, H * 0.6); gg.stroke();
        if (o.lashes) for (var l = 0; l < 4; l++) { gg.beginPath(); var lx = W * (0.62 + l * 0.08); gg.moveTo(lx, H * (0.5 + l * 0.02)); gg.lineTo(lx + W * 0.06, H * (0.4 + l * 0.03)); gg.stroke(); }
      }, k * S(0.031) * hs, hcy + S(0.014) * hs, eyeZ - S(0.003) * hs, -0.06, k * 0.42, 0, { res: 96 });
    });
    decal(g, S(0.046) * hs, S(0.022) * hs, function (gg, W, H) { gg.clearRect(0, 0, W, H); gg.fillStyle = o.lips || '#b8505a'; gg.beginPath(); gg.moveTo(W * 0.05, H * 0.5); gg.quadraticCurveTo(W * 0.3, H * 0.05, W * 0.5, H * 0.3); gg.quadraticCurveTo(W * 0.7, H * 0.05, W * 0.95, H * 0.5); gg.quadraticCurveTo(W * 0.5, H * 1.1, W * 0.05, H * 0.5); gg.fill(); gg.strokeStyle = 'rgba(80,20,20,0.6)'; gg.lineWidth = 1; gg.beginPath(); gg.moveTo(W * 0.1, H * 0.52); gg.lineTo(W * 0.9, H * 0.52); gg.stroke(); }, 0, hcy - S(0.07) * hs, S(0.099) * hs, 0.3, 0, 0, { res: 64 });
    if (o.hat) o.hat(g, s, hcy, hs);
    if (o.extra) o.extra(g, s);
    blob(g, S(0.5), S(0.35), 0, 0.002, S(0.03), 0, 0.5);
    MANNEQUINS[name] = { group: g, home: g.position.clone(), h: o.h };
    return g;
  }
  // a vertex-coloured twin of a material (the soft shapes carry their own ambient occlusion in vertex colours)
  function vstd(name) { var m = mat(name), u = m.userData.params; return std(name + '~v', Object.assign({}, u.p, { vertexColors: true }), u.set, u.o); }
  std('mqSkin', { color: 0xf6e2d2, roughness: 0.3, vertexColors: true, envMapIntensity: 0.8 });
  var MQ = { x: -2.82, z: 0.95, rx: 0.86, rz: 0.6 }, MQ_TOP = 0.24;
  (function buildPlatform() {
    var g = grp(SET, 'mannequin platform', MQ.x, 0, MQ.z);
    var base = mesh(g, cyl(1, 1, MQ_TOP - 0.03, 40), 'walnut', 0, (MQ_TOP - 0.03) / 2, 0); base.scale.set(MQ.rx, 1, MQ.rz);
    var top = mesh(g, cyl(1, 1, 0.03, 48), 'velvetRed', 0, MQ_TOP - 0.015, 0); top.scale.set(MQ.rx - 0.02, 1, MQ.rz - 0.02);
    var rim = mesh(g, torus(1, 0.018, 5, 40), 'brass', 0, MQ_TOP - 0.004, 0, Math.PI / 2); rim.scale.set(MQ.rx - 0.01, MQ.rz - 0.01, 1);
    var rim2 = mesh(g, torus(1, 0.012, 5, 40), 'brass', 0, 0.03, 0, Math.PI / 2); rim2.scale.set(MQ.rx + 0.005, MQ.rz + 0.005, 1);
    // the window dresser's card
    var card = grp(g, 'mq card', 0.42, MQ_TOP, -(MQ.rz - 0.2), Math.PI - 0.3);
    mesh(card, rbox(0.012, 0.22, 0.012, 0.004), 'brass', 0, 0.11, -0.02, -0.25, 0, 0);
    decal(card, 0.34, 0.22, function (gg, W, H) { gg.fillStyle = '#f2e8d2'; gg.fillRect(0, 0, W, H); gg.strokeStyle = '#2a4a32'; gg.lineWidth = 5; gg.strokeRect(5, 5, W - 10, H - 10); gg.fillStyle = '#2a4a32';
      fitText(gg, 'Winter Coats', W / 2, H * 0.3, W * 0.8, H * 0.26, FONT_SCRIPT, 'normal'); gg.fillStyle = '#7a1010'; fitText(gg, 'FOR THE WHOLE FAMILY', W / 2, H * 0.58, W * 0.82, H * 0.12, FONT_SERIF, 'bold'); gg.fillStyle = '#2a2016'; fitText(gg, 'Second Floor', W / 2, H * 0.8, W * 0.5, H * 0.11, FONT_SERIF, 'italic'); }, 0, 0.2, 0.0, -0.3, 0, 0, { opaque: true });
    blob(g, MQ.rx * 2.1, MQ.rz * 2.1, 0, 0, 0, 0, 0.6);
  })();
  function fedora(g, s, hcy, hs) {
    var hat = grp(g, 'fedora', 0, hcy + 0.075 * s * hs, -0.005, 0); hat.rotation.z = -0.06;
    mesh(hat, lathe('fedoraCrown', [[0, 0.075], [0.06, 0.07], [0.082, 0.05], [0.09, 0.0], [0.0, 0.0]], 24), 'hatFelt', 0, 0, 0, 0, 0, 0, s * hs, s * hs, s * hs * 1.12);
    mesh(hat, cyl(0.14, 0.15, 0.008, 32), 'hatFelt', 0, 0.003 * s, 0, 0.05, 0, 0, s * hs, 1, s * hs * 1.05);
    mesh(hat, cyl(0.092, 0.092, 0.022, 24), 'leatherBlack', 0, 0.014 * s, 0, 0, 0, 0, s * hs, s * hs, s * hs * 1.12);
  }
  function pillbox(g, s, hcy, hs) { mesh(g, cyl(0.072 * s * hs, 0.076 * s * hs, 0.06 * s * hs, 24), 'furCollar', 0.015 * s, hcy + 0.14 * s * hs, -0.03 * s, -0.35, 0, -0.1); }
  function beret(g, s, hcy, hs) { mesh(g, sph(0.1 * s * hs, 20, 10), 'redPaint', 0.012 * s, hcy + 0.09 * s * hs, -0.01, 0, 0, -0.25, 1, 0.32, 1); mesh(g, sph(0.012 * s, 6, 4), 'redPaint', 0.0, hcy + 0.125 * s * hs, -0.01); }
  function cap(g, s, hcy, hs) { mesh(g, sph(0.09 * s * hs, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), 'coatNavy', 0, hcy + 0.05 * s * hs, -0.005, 0, 0, 0, 1, 0.55, 1.05); mesh(g, cyl(0.07 * s * hs, 0.07 * s * hs, 0.006, 16), 'coatNavy', 0, hcy + 0.05 * s * hs, 0.07 * s * hs, 0.25, 0, 0, 1, 1, 0.6); }
  figure('father', { x: -3.33, z: 1.12, ry: 0.25, h: 1.86, headK: 1.08, coat: 'coatCamel', trousers: 'coatNavy', hair: 0x3a2a1c, hairStyle: 'short', eyes: '#5a4030', flare: 0.2, buttons: 4, lapels: true, hat: fedora, buttonMat: 'brassAged',
    extra: function (g, s) { mesh(g, torus(0.07 * s, 0.028 * s, 8, 20), 'coatRed', 0, 1.43 * s, 0.012 * s, Math.PI / 2, 0, 0, 1.15, 1, 1); mesh(g, rbox(0.07 * s, 0.3 * s, 0.02 * s, 0.008), 'coatRed', 0.05 * s, 1.27 * s, 0.14 * s, 0.12, 0, 0.06); } });
  figure('gladys', { x: -2.76, z: 1.2, ry: 0.1, h: 1.74, headK: 1.1, coat: 'coatRed', hair: 0x7a3a18, hairStyle: 'bouffant', flare: 0.27, slim: 0.92, buttons: 3, belt: true, lashes: true, hat: pillbox, handIn: true, buttonMat: 'brass', lips: '#c01830',
    extra: function (g, s) { mesh(g, torus(0.07 * s, 0.04 * s, 10, 24), 'furCollar', 0, 1.425 * s, 0.006 * s, Math.PI / 2, 0, 0, 1.25, 1, 1);
      var bag = grp(g, 'handbag', -0.22 * s, 0.84 * s, 0.1 * s, 0.25); mesh(bag, rbox(0.17 * s, 0.12 * s, 0.07 * s, 0.02, 2), 'leatherBlack', 0, 0, 0); mesh(bag, torus(0.05 * s, 0.006, 6, 16, Math.PI), 'brass', 0, 0.06 * s, 0); } });
  figure('boy', { x: -3.12, z: 0.62, ry: 0.35, h: 1.26, headK: 1.25, coat: 'coatNavy', trousers: 'coatCamel', hair: 0x8a5a2a, hairStyle: 'short', eyes: '#5a4030', flare: 0.19, buttons: 3, hat: cap, buttonMat: 'trimCream',
    extra: function (g, s) { mesh(g, torus(0.06 * s, 0.026 * s, 8, 20), 'coatGreen', 0, 1.43 * s, 0.012 * s, Math.PI / 2, 0, 0, 1.15, 1, 1); } });
  figure('girl', { x: -2.4, z: 0.68, ry: -0.2, h: 1.1, headK: 1.3, coat: 'coatGreen', hair: 0xd8a850, hairStyle: 'long', flare: 0.28, buttons: 2, belt: true, lashes: true, hat: beret, handIn: true, buttonMat: 'brass',
    extra: function (g, s) { mesh(g, cyl(0.06 * s, 0.06 * s, 0.13 * s, 16), 'fleece', 0, 0.86 * s, 0.2 * s, 0, 0, Math.PI / 2); } });
  // Gladys's ribbon (scene 6: Fitch wraps her) grows from nothing round her middle: a band and a big bow
  (function () {
    var G = MANNEQUINS.gladys, s = G.h / 1.8, rib = grp(G.group, 'gladys ribbon', 0, 1.05 * s, 0);
    mesh(rib, torus(0.21 * s, 0.022, 8, 40), 'satinGreen', 0, 0, 0.0, Math.PI / 2, 0, 0, 1, 0.68, 1);
    [-1, 1].forEach(function (k) { var l = mesh(rib, torus(0.09, 0.025, 8, 24), 'satinGreen', k * 0.1, 0.05, 0.15, 0, k * 0.4, k * 0.5); l.scale.set(1, 0.7, 0.5); });
    mesh(rib, sph(0.04, 12, 8), 'satinGreen', 0, 0.02, 0.16);
    rib.scale.setScalar(0.0001); rib.visible = true; G.ribbon = rib;
  })();

  /* ================================================================ THE ROCKING HORSE (down right of centre): a dapple-grey
     horse in a flying gallop on bow rockers, red saddle and bridle, brass stirrups, a real-hair mane and tail */
  var HORSE = { k: 0 };
  function horseF(x, y, z) {
    var az = Math.abs(z);
    var d = sdEll(x, y, z, 0, 0.66, 0, 0.36, 0.15, 0.13);
    d = smin(d, sdEll(x, y, z, -0.27, 0.69, 0, 0.15, 0.15, 0.12), 0.08);
    d = smin(d, sdEll(x, y, z, 0.27, 0.68, 0, 0.16, 0.15, 0.13), 0.08);
    d = smin(d, sdCap(x, y, z, -0.28, 0.74, 0, -0.42, 0.98, 0, 0.1, 0.075), 0.07);
    d = smin(d, sdEll(x, y, z, -0.47, 1.03, 0, 0.1, 0.085, 0.068), 0.05);
    d = smin(d, sdCap(x, y, z, -0.5, 1.0, 0, -0.7, 0.9, 0, 0.068, 0.05), 0.05);
    d = smin(d, sdEll(x, y, z, -0.7, 0.9, 0, 0.05, 0.055, 0.052), 0.03);
    d = smin(d, sdCap(x, y, az, -0.43, 1.09, 0.035, -0.41, 1.18, 0.03, 0.022, 0.006), 0.02);
    d = smin(d, sdCap(x, y, az, -0.24, 0.6, 0.075, -0.52, 0.34, 0.08, 0.045, 0.03), 0.05);
    d = smin(d, sdCap(x, y, az, 0.25, 0.6, 0.075, 0.52, 0.34, 0.08, 0.05, 0.03), 0.05);
    d = smin(d, sdEll(x, y, az, -0.535, 0.32, 0.08, 0.04, 0.03, 0.035), 0.015);
    d = smin(d, sdEll(x, y, az, 0.535, 0.32, 0.08, 0.04, 0.03, 0.035), 0.015);
    return d;
  }
  function horseCol(x, y, z, nx, ny, nz, c) {
    var n = Math.sin(x * 37 + Math.sin(z * 41) * 2) * Math.sin(y * 43 + Math.sin(x * 29)) * Math.sin(z * 31 + y * 17);
    var spot = smooth((n + 0.1) / 0.3);
    c.setRGB(0.95, 0.95, 0.94).lerp(new THREE.Color(0.48, 0.5, 0.53), spot * 0.75);
    if (y < 0.36 && (Math.abs(x) > 0.48)) c.setRGB(0.08, 0.07, 0.07);                    // hooves
    if (x < -0.6) c.lerp(new THREE.Color(0.25, 0.25, 0.27), 0.7);                        // the muzzle
  }
  var HORSE_GEO = sdfMesh(horseF, [-0.78, 0.25, -0.18, 0.6, 1.22, 0.18], 0.026, horseCol, 0.08);
  std('horseHide', { color: 0xffffff, roughness: 0.42, vertexColors: true, envMapIntensity: 0.7 }, 'paintedWood', { ew: 'paint', ns: 0.2, toy: true });
  var ROCK_R = 1.6;
  function rockerGeo() {
    return cached('rocker', function () {
      var s = new THREE.Shape(), n = 24, i, x;
      for (i = 0; i <= n; i++) { x = -0.68 + 1.36 * i / n; s.lineTo(x, ROCK_R - Math.sqrt(ROCK_R * ROCK_R - x * x)); }
      for (i = n; i >= 0; i--) { x = -0.66 + 1.32 * i / n; s.lineTo(x, ROCK_R - Math.sqrt(ROCK_R * ROCK_R - x * x) + 0.07); }
      var g = new THREE.ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2 }); g.translate(0, 0, -0.0175); g.computeVertexNormals(); return metreUV(g);
    });
  }
  (function buildHorse() {
    var base = grp(SET, 'rocking horse', 1.0, 0, 1.8, -0.95); HORSE.base = base;   // (2026-12-21: from (1.25, 2.05) turned -0.35 — more end-on to the house, out of the front row's line to the elevator)
    var piv = grp(base, 'rock pivot', 0, ROCK_R, 0); HORSE.pivot = piv;
    var h = grp(piv, 'horse', 0, -ROCK_R, 0);
    mesh(h, HORSE_GEO, 'horseHide').name = 'horse body';
    [-1, 1].forEach(function (s) {
      mesh(h, rockerGeo(), 'redPaint', 0, 0, s * 0.13);
      mesh(h, rbox(0.03, 0.2, 0.03, 0.008), 'cherry', -0.52, 0.2, s * 0.1);
      mesh(h, rbox(0.03, 0.2, 0.03, 0.008), 'cherry', 0.52, 0.2, s * 0.1);
      mesh(h, torus(0.03, 0.005, 6, 14), 'brass', 0.0, 0.47, s * 0.15, 0, Math.PI / 2, 0);
      mesh(h, tube([[0.0, 0.73, s * 0.13], [0.0, 0.62, s * 0.15], [0.0, 0.5, s * 0.15]], 0.006, 4, 8), 'leatherBlack');
    });
    [-0.45, 0, 0.45].forEach(function (x) { mesh(h, rbox(0.04, 0.03, 0.3, 0.008), 'cherry', x, ROCK_R - Math.sqrt(ROCK_R * ROCK_R - x * x) + 0.06, 0); });
    mesh(h, sph(0.15, 20, 12), 'redPaint', 0.03, 0.79, 0, 0, 0, 0, 1, 0.22, 0.95);             // the saddle
    mesh(h, rbox(0.26, 0.01, 0.3, 0.004), 'satinGreen', 0.03, 0.77, 0, 0, 0, 0.02);
    mesh(h, tube([[-0.66, 0.95, 0.055], [-0.52, 1.02, 0.072], [-0.44, 1.0, 0.0], [-0.52, 1.02, -0.072], [-0.66, 0.95, -0.055]], 0.007, 4, 24), 'redPaint'); mesh(h, torus(0.058, 0.007, 4, 18), 'redPaint', -0.68, 0.91, 0, 0, Math.PI / 2, 0, 1, 1.1, 0.95);
    mesh(h, tube([[-0.58, 0.92, 0.05], [-0.4, 0.86, 0.1], [-0.2, 0.8, 0.12]], 0.005, 4, 14), 'leatherBlack');
    for (var m = 0; m < 11; m++) { var t = m / 10; mesh(h, sph(0.05, 8, 6), 'hatFelt', -0.26 - t * 0.2, 0.86 + t * 0.24 - t * t * 0.04, 0, 0, 0, 0.7, 1.3, 0.55, 0.65); }
    mesh(h, sph(0.05, 8, 6), 'hatFelt', -0.5, 1.1, 0.0, 0, 0, 0.3, 1.2, 0.5, 0.9);
    for (var tl = 0; tl < 7; tl++) mesh(h, tube([[0.42, 0.74, 0], [0.5, 0.68, (tl - 3) * 0.008], [0.55, 0.55 - tl * 0.01, (tl - 3) * 0.016], [0.56, 0.42 - tl * 0.015, (tl - 3) * 0.02]], 0.009, 4, 12), 'hatFelt');
    [-1, 1].forEach(function (s) { mesh(h, sph(0.018, 10, 8), 'buttonBlack', -0.53, 1.05, s * 0.06); mesh(h, sph(0.01, 6, 4), 'buttonBlack', -0.74, 0.92, s * 0.025); });
    blob(base, 1.4, 0.45, 0, 0, 0, 0, 0.6);
  })();
  function poseHorse() { HORSE.pivot.rotation.z = HORSE.k * 11 * DEG + smooth(TOYS.bow) * 9 * DEG; }
  // the horse in miniature for the shelves: its hide and rockers in one vertex-coloured geometry
  var HORSE_MINI_GEO = sdfMesh(horseF, [-0.74, 0.25, -0.18, 0.6, 1.2, 0.18], 0.065, horseCol);
  KIND.horseMini = (function () {
    var parts = [{ g: HORSE_MINI_GEO, m: M4(0, 0, 0, 0, 0, 0, 0.26) }];
    [-1, 1].forEach(function (s) { parts.push({ g: rockerGeo(), m: M4(0, 0, s * 0.034, 0, 0, 0, 0.26), c: C_.red }); });
    var g = mergeInto(parts);
    if (!g.attributes.color) return g;
    return g;
  })();
  kindMesh('horse', [KIND.horseMini], [std('horseMini', { color: 0xffffff, roughness: 0.45, vertexColors: true }, null, { toy: true })], 12, { front: 0.05 });

  /* ---------------------------------------------------------------- the heroes of the shelves */
  var TOYS = { bow: 0, dance: 0, danceAmt: 0, turn: 0, jack: 0, carousel: 0, glow: 0, levels: {} };
  function slotOf(u, bay, level) { for (var i = 0; i < SHELF_SLOTS.length; i++) { var s = SHELF_SLOTS[i]; if (s.unit.id === u && s.bay === bay && s.level === level) return s; } return null; }
  function topSlot(u, bay) { var U = UNITS.filter(function (q) { return q.id === u; })[0], cx = -U.len / 2 + (bay + 0.5) * U.bw; return { unit: U, bay: bay, level: 5, y: SHELF_H + 0.025, x0: cx - U.bw / 2 + 0.05, x1: cx + U.bw / 2 - 0.05, frame: U.group }; }
  // the jack-in-the-box (unit C, the bay nearest the house, the shelf at 0.95)
  var JACK = {};
  (function () {
    var sl = slotOf('C', 0, 2), cx = (sl.x0 + sl.x1) / 2;
    var g = grp(sl.frame, 'jack-in-the-box', cx, sl.y, 0.06, 0.15); g.userData.live = true; JACK.group = g;
    var jt = (function () {
      var c = cnv(256, 256), x = c.getContext('2d'); x.fillStyle = '#f2c32a'; x.fillRect(0, 0, 256, 256);
      var cols = ['#c8202a', '#2a4ab0'];
      for (var i = -1; i < 5; i++) for (var j = -1; j < 5; j++) { x.fillStyle = cols[(i + j + 8) % 2]; x.beginPath(); var px = i * 64 + 32, py = j * 64 + 32; x.moveTo(px, py - 32); x.lineTo(px + 22, py); x.lineTo(px, py + 32); x.lineTo(px - 22, py); x.closePath(); x.fill(); }
      x.strokeStyle = '#d8a83c'; x.lineWidth = 14; x.strokeRect(7, 7, 242, 242); x.fillStyle = '#1a1a1a'; x.font = 'bold 40px Georgia'; x.textAlign = 'center'; x.fillText('JACK', 128, 140);
      var t = ctex(c, true, true); t.repeat.set(1 / 0.17, 1 / 0.17); t.offset.set(0.5, 0.5); return t;
    })();
    std('jackBox', { map: jt, roughness: 0.4 }, 'paintedWood', { ew: 'paint', ns: 0.3, toy: true });
    mesh(g, rbox(0.17, 0.17, 0.17, 0.008), 'jackBox', 0, 0.085, 0);
    mesh(g, cyl(0.006, 0.006, 0.04, 8), 'brass', 0.1, 0.1, 0, 0, 0, Math.PI / 2);
    mesh(g, rbox(0.008, 0.06, 0.012, 0.003), 'brass', 0.12, 0.08, 0);
    mesh(g, cyl(0.009, 0.009, 0.025, 10), 'redPaint', 0.13, 0.055, 0.0, 0, 0, Math.PI / 2);
    var lid = grp(g, 'lid', 0, 0.17, -0.085); JACK.lid = lid;
    mesh(lid, rbox(0.178, 0.014, 0.178, 0.005), 'jackBox', 0, 0.007, 0.089);
    var pop = grp(g, 'pop', 0, 0.02, 0); JACK.pop = pop;
    var hel = []; for (var i = 0; i <= 120; i++) { var a = i / 120 * Math.PI * 2 * 7; hel.push([Math.cos(a) * 0.035, i / 120, Math.sin(a) * 0.035]); }
    var spring = grp(pop, 'spring'); JACK.spring = spring; mesh(spring, tube(hel, 0.003, 4, 360), 'chrome');
    var head = grp(pop, 'clown', 0, 0, 0); JACK.head = head;
    mesh(head, sph(0.052, 18, 14), 'whitePaint', 0, 0.06, 0);
    mesh(head, sph(0.014, 10, 8), 'redPaint', 0, 0.058, 0.05);
    [-1, 1].forEach(function (s) { mesh(head, sph(0.007, 8, 6), 'buttonBlack', s * 0.02, 0.075, 0.045); mesh(head, sph(0.011, 8, 6), 'redPaint', s * 0.03, 0.05, 0.038, 0, 0, 0, 1, 0.6, 0.5); mesh(head, sph(0.02, 8, 6), 'coatRed', s * 0.05, 0.085, -0.005); });
    mesh(head, tube([[-0.02, 0.04, 0.046], [0, 0.032, 0.05], [0.02, 0.04, 0.046]], 0.004, 4, 8), 'redPaint');
    var hat = lathe('clownhat', [[0, 0], [0.04, 0], [0.002, 0.1], [0, 0.1]], 16);
    mesh(head, hat, 'bluePaint', 0, 0.1, 0, 0, 0, 0.2); mesh(head, sph(0.013, 8, 6), 'whitePaint', -0.02, 0.198, 0);
    for (var r = 0; r < 12; r++) { var an = r / 12 * Math.PI * 2; mesh(head, sph(0.022, 8, 6), r % 2 ? 'whitePaint' : 'redPaint', Math.cos(an) * 0.045, 0.012, Math.sin(an) * 0.045, 0, -an, 0, 1, 0.45, 0.7); }
    [lid, pop, spring, head].forEach(function (q) { q.userData.live = true; });
    bake(g); bake(lid); bake(head);
  })();
  function poseJack() {
    var k = TOYS.jack, lidA = smooth(seg01(k, 0, 0.25)) * 118 * DEG, e = seg01(k, 0.12, 1);
    var b = e <= 0 ? 0 : 1 - Math.exp(-5 * e) * Math.cos(13 * e);
    JACK.lid.rotation.x = -lidA;
    var hgt = 0.03 + 0.24 * b; JACK.spring.scale.set(1, hgt, 1); JACK.head.position.y = hgt + 0.005;
    JACK.pop.position.y = 0.025;
    JACK.pop.rotation.x = smooth(TOYS.bow) * 0.45 * smooth(seg01(k, 0.5, 1));
    JACK.pop.rotation.z = TOYS.danceAmt * 0.12 * Math.sin(TOYS.dance * Math.PI * 2) * b;
  }
  // the doll's house (on top of unit A): its windows are a lamp of their own
  var DOLLSHOUSE_LIT = lensMat(0xffc878);
  (function () {
    var sl = topSlot('A', 1), g = grp(sl.frame, "doll's house", (sl.x0 + sl.x1) / 2, sl.y, -0.02, 0);
    std('dhWall', { color: 0xf2e4c8, roughness: 0.6 }, 'paintedWood', { ew: 'paint', ns: 0.35, toy: true });
    std('dhRoof', { color: 0x9a2c24, roughness: 0.6 }, 'paintedWood', { ew: 'paint', ns: 0.6, toy: true });
    mesh(g, rbox(0.66, 0.04, 0.38, 0.006), 'greenPaint', 0, 0.02, 0);
    mesh(g, rbox(0.6, 0.44, 0.3, 0.006), 'dhWall', 0, 0.26, -0.02);
    var roof = new THREE.Shape(); roof.moveTo(-0.34, 0); roof.lineTo(0, 0.22); roof.lineTo(0.34, 0); roof.lineTo(-0.34, 0);
    mesh(g, extrude('dhroof', roof, 0.36, 0.008, 2), 'dhRoof', 0, 0.48, -0.02);
    mesh(g, rbox(0.06, 0.14, 0.06, 0.006), 'redPaint', 0.18, 0.66, -0.06);
    for (var fl = 0; fl < 2; fl++) for (var w = 0; w < 3; w++) {
      if (fl === 0 && w === 1) { mesh(g, rbox(0.07, 0.13, 0.01, 0.004), 'greenPaint', 0, 0.105, 0.135); mesh(g, sph(0.006, 6, 4), 'brass', 0.02, 0.1, 0.142); continue; }
      var x = -0.19 + w * 0.19, y = 0.15 + fl * 0.19;
      mesh(g, plane(0.075, 0.09), DOLLSHOUSE_LIT, x, y, 0.131);
      mesh(g, rbox(0.09, 0.012, 0.012, 0.003), 'whitePaint', x, y - 0.051, 0.136); mesh(g, rbox(0.09, 0.012, 0.012, 0.003), 'whitePaint', x, y + 0.051, 0.136);
      mesh(g, rbox(0.012, 0.1, 0.012, 0.003), 'whitePaint', x - 0.043, y, 0.136); mesh(g, rbox(0.012, 0.1, 0.012, 0.003), 'whitePaint', x + 0.043, y, 0.136);
      mesh(g, rbox(0.006, 0.09, 0.008, 0.002), 'whitePaint', x, y, 0.137); mesh(g, rbox(0.075, 0.006, 0.008, 0.002), 'whitePaint', x, y, 0.137);
      [-1, 1].forEach(function (s) { mesh(g, rbox(0.025, 0.1, 0.008, 0.003), 'greenPaint', x + s * 0.058, y, 0.135); });
    }
    mesh(g, rbox(0.62, 0.02, 0.32, 0.004), 'whitePaint', 0, 0.245, -0.02);
    var gp = glowPoints(g, [[-0.19, 0.15, 0.15], [0.19, 0.15, 0.15], [-0.19, 0.34, 0.15], [0, 0.34, 0.15], [0.19, 0.34, 0.15]], 0.16, 0xffc070);
    gp.userData.op = 0.7;
    lamp('dollshouse', { color: 0xffc070, mats: [DOLLSHOUSE_LIT], glows: [gp], off: 0x2a241a });
  })();
  // the big soldier on top of unit C (a toy-guard: three times the size, his head turns with the others)
  var BIGSOLDIER = {};
  (function () {
    var sl = topSlot('C', 1), g = grp(sl.frame, 'big soldier', (sl.x0 + sl.x1) / 2, sl.y, 0.0, 0); g.userData.live = true; BIGSOLDIER.group = g;
    var body = grp(g, 'body'); BIGSOLDIER.body = body; body.scale.setScalar(3.2);
    mesh(body, KIND.soldierBody, 'toyMix');
    var head = grp(body, 'head', 0, 0.165, 0); BIGSOLDIER.head = head; mesh(head, KIND.soldierHead, 'toyMix');
  })();
  // the carousel music box on top of unit D (it turns; its bulbs are a lamp)
  var CAROUSEL = {}, CAROUSEL_LIT = lensMat(0xffe0a0);
  (function () {
    var sl = topSlot('D', 1), g = grp(sl.frame, 'carousel', (sl.x0 + sl.x1) / 2, sl.y, 0.0, 0);
    mesh(g, lathe('carBase', [[0, 0], [0.24, 0], [0.25, 0.02], [0.23, 0.05], [0.24, 0.07], [0, 0.07]], 40), 'redPaint');
    mesh(g, torus(0.235, 0.008, 6, 48), 'brass', 0, 0.07, 0, Math.PI / 2);
    var spin = grp(g, 'spin', 0, 0.07, 0); spin.userData.live = true; CAROUSEL.spin = spin;
    mesh(spin, cyl(0.2, 0.2, 0.012, 40), 'whitePaint', 0, 0.006, 0);
    mesh(spin, cyl(0.02, 0.02, 0.4, 12), 'brass', 0, 0.2, 0);
    var canopy = lathe('canopy', [[0, 0.17], [0.05, 0.15], [0.16, 0.06], [0.24, 0.0], [0.245, -0.035], [0.0, -0.035]], 48);
    var cg = canopy.clone(); keep(cg); var Pp = cg.attributes.position, cc = new Float32Array(Pp.count * 3), col = new THREE.Color();
    for (var i = 0; i < Pp.count; i++) { var an = Math.atan2(Pp.getZ(i), Pp.getX(i)); col.set(Math.floor((an + Math.PI) / (Math.PI / 8)) % 2 ? 0xc8202a : 0xf2ece0); if (Pp.getY(i) < -0.01) col.set(0xd8a83c); cc[i * 3] = col.r; cc[i * 3 + 1] = col.g; cc[i * 3 + 2] = col.b; }
    cg.setAttribute('color', new THREE.BufferAttribute(cc, 3));
    mesh(spin, cg, 'toyMix', 0, 0.4, 0);
    mesh(spin, sph(0.025, 10, 8), 'brass', 0, 0.6, 0);
    var bulbs = [];
    for (var h = 0; h < 4; h++) {
      var a = h / 4 * Math.PI * 2 + 0.4, x = Math.cos(a) * 0.15, z = Math.sin(a) * 0.15;
      mesh(spin, cyl(0.004, 0.004, 0.36, 6), 'brass', x, 0.2, z);
      mesh(spin, HORSE_MINI_GEO, 'horseMini', x, 0.0 + (h % 2) * 0.04, z, 0, -a + Math.PI / 2, 0, 0.26 * 0.62);
    }
    for (var b = 0; b < 16; b++) { var ab = b / 16 * Math.PI * 2; mesh(spin, sph(0.01, 6, 5), CAROUSEL_LIT, Math.cos(ab) * 0.245, 0.37, Math.sin(ab) * 0.245); bulbs.push([Math.cos(ab) * 0.245, 0.37, Math.sin(ab) * 0.245]); }
    var gp = glowPoints(spin, bulbs, 0.09, 0xffd890);
    lamp('carousel', { color: 0xffd890, mats: [CAROUSEL_LIT], glows: [gp], off: 0x3a3020 });
    bake(spin);
  })();
  // more on the units' tops: a bass drum (A), a big sailing boat (B), little rocking horses (D)
  (function () {
    var a = topSlot('A', 0), g = grp(a.frame, 'big drum', (a.x0 + a.x1) / 2, a.y, 0.0, 0.3); g.scale.setScalar(2.4);
    mesh(g, KIND.drumShell, std('bigDrum', { color: 0xc01822, roughness: 0.35 }, 'paintedWood', { ew: 'paint', ns: 0.25 })); mesh(g, KIND.drumRest, 'toyMix');
    var b = topSlot('B', 0), h = grp(b.frame, 'big boat', (b.x0 + b.x1) / 2, b.y, 0.0, 0); h.scale.setScalar(1.9);
    mesh(h, KIND.boatHull, std('bigHull', { color: 0x1d3a7a, roughness: 0.3 }, 'paintedWood', { ew: 'paint', ns: 0.3 })); mesh(h, KIND.boatRig, 'toyMix');
    addInst('horse', slotMatrix(topSlot('D', 0), 0.0 + (topSlot('D', 0).x0 + topSlot('D', 0).x1) / 2, 0.0, 0.3, 1.0, SHELF_H + 0.025));
    var t = topSlot('A', 2); THEMES.teddies(t);
    var c0 = topSlot('C', 0); THEMES.drums(c0);
  })();
  // fill every shelf by the plan
  SHELF_SLOTS.forEach(function (sl) {
    var theme = (PLAN[sl.unit.id][sl.bay] || [])[sl.level];
    if (!theme) return;
    if (sl.unit.id === 'C' && sl.bay === 0 && sl.level === 2) {          // the jack's shelf: tops either side of it
      var mid = (sl.x0 + sl.x1) / 2;
      THEMES.tops({ frame: sl.frame, y: sl.y, x0: sl.x0, x1: mid - 0.12, unit: sl.unit });
      THEMES.tops({ frame: sl.frame, y: sl.y, x0: mid + 0.12, x1: sl.x1, unit: sl.unit });
      return;
    }
    THEMES[theme](sl);
    if (theme !== 'games' && sl.level < 4) backRow(sl);
  });
  // the toy chest (floor, down left of centre): its lid lifts (Opal climbs out)
  var CHEST = {};
  (function () {
    var g = grp(SET, 'toy chest', -1.45, 0, 2.3, Math.PI - 0.25); CHEST.group = g;
    var W = 1.1, D = 0.6, H = 0.58;
    mesh(g, rbox(W, H, D, 0.02, 2), 'bluePaint', 0, H / 2 + 0.04, 0);
    [-1, 1].forEach(function (s) { mesh(g, rbox(0.06, 0.05, D + 0.02, 0.01), 'cherry', s * (W / 2 - 0.05), 0.025, 0); });
    mesh(g, rbox(W + 0.02, 0.05, D + 0.02, 0.012), 'redPaint', 0, 0.06, 0);
    mesh(g, rbox(W + 0.02, 0.04, D + 0.02, 0.012), 'redPaint', 0, H + 0.02, 0);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (c) { mesh(g, rbox(0.07, H, 0.07, 0.006), 'brass', c[0] * (W / 2 - 0.02), H / 2 + 0.04, c[1] * (D / 2 - 0.02)).scale.set(0.5, 1, 0.5); });
    decal(g, 0.8, 0.36, function (gg, Wd, Hd) {
      gg.clearRect(0, 0, Wd, Hd); gg.fillStyle = '#f2c32a'; gg.font = 'bold ' + Math.round(Hd * 0.5) + 'px Georgia'; gg.textAlign = 'center'; gg.textBaseline = 'middle'; gg.fillText('T O Y S', Wd / 2, Hd * 0.52);
      for (var s = 0; s < 8; s++) { var x = Wd * (0.06 + 0.88 * s / 7), y = s % 2 ? Hd * 0.12 : Hd * 0.9, R = Hd * 0.07; gg.fillStyle = '#f2ece0'; gg.beginPath(); for (var p = 0; p < 10; p++) { var a = p / 10 * Math.PI * 2 - Math.PI / 2, rr2 = p % 2 ? R * 0.45 : R; gg.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); } gg.fill(); }
    }, 0, H / 2 + 0.04, D / 2 + 0.012, 0, 0, 0, { res: 256 });
    mesh(g, rbox(W - 0.06, 0.02, D - 0.06, 0.004), 'darkInside', 0, H - 0.0, 0);
    var lid = grp(g, 'lid', 0, H + 0.04, -D / 2); CHEST.lid = lid; lid.userData.live = true;
    mesh(lid, rbox(W + 0.04, 0.06, D + 0.04, 0.02, 2), 'bluePaint', 0, 0.03, D / 2);
    mesh(lid, rbox(W + 0.05, 0.02, D + 0.05, 0.01), 'redPaint', 0, 0.0, D / 2);
    mesh(lid, rbox(0.14, 0.02, 0.05, 0.008), 'brass', 0, 0.03, D + 0.03);
    blob(g, W + 0.1, D + 0.1, 0, 0, 0, 0, 0.7);
  })();
  // a tower of giant letter blocks (down right, by the counter)
  (function () {
    var g = grp(SET, 'giant blocks', -3.55, 0, -0.75, -0.3);
    var y = 0; for (var i = 0; i < 5; i++) { var s = 4.0 - i * 0.25; mesh(g, KIND.block, 'blockMat', rr(-0.02, 0.02), y, rr(-0.02, 0.02), 0, Math.floor(rnd() * 4) * Math.PI / 2 + rr(-0.2, 0.2), 0, s); y += 0.065 * s; }
    mesh(g, KIND.block, 'blockMat', 0.32, 0, 0.12, 0, 0.6, 0, 3.6); mesh(g, KIND.block, 'blockMat', 0.3, 0.234, 0.1, 0, 0.1, 0, 3.0);
    blob(g, 0.9, 0.6, 0.12, 0, 0.05, 0, 0.6);
  })();

  // ---- the instanced kinds, made at their real counts, then posed
  var IM_ALL = [];
  (function finalizeKinds() {
    for (var name in INST) {
      var k = INST[name], n = k.inst.length;
      k.meshes.forEach(function (im0, j) {
        var im = new THREE.InstancedMesh(im0.geometry, im0.material, Math.max(1, n)); im.name = im0.name; im.castShadow = SHADOWS; im.count = n;
        SET.remove(im0); im0.dispose(); SET.add(im); k.meshes[j] = im; IM_ALL.push(im);
        var cl = k.colours && k.colours[j];
        if (cl) for (var i = 0; i < n; i++) im.setColorAt(i, new THREE.Color(cl[(i * 7 + 3) % cl.length]));
        if (im.instanceColor) im.instanceColor.needsUpdate = true;
      });
    }
  })();
  var _m = new THREE.Matrix4(), _r = new THREE.Matrix4(), _t = new THREE.Matrix4(), _q = new Q(), _e = new THREE.Euler();
  var NO_BOW = { block: 1, ball: 1 }, NO_DANCE = { block: 1, ball: 1, boat: 0 };
  function poseToys() {
    var bow = smooth(TOYS.bow) * 26 * DEG, amt = TOYS.danceAmt, ph = TOYS.dance, turn = TOYS.turn * 70 * DEG;
    for (var name in INST) {
      var k = INST[name], f = k.front;
      for (var i = 0; i < k.inst.length; i++) {
        var it = k.inst[i]; _m.copy(it.m);
        var w = Math.sin((ph + it.ph) * Math.PI * 2), bob = NO_DANCE[name] ? 0 : amt * Math.abs(w) * (name === 'boat' ? 0.004 : 0.014);
        var sway = NO_DANCE[name] ? 0 : amt * w * (name === 'boat' ? 0.12 : 0.16);
        if (name === 'block' && amt > 0 && it.stackBase) { bob = 0; sway = 0; }
        var b = NO_BOW[name] ? 0 : bow;
        if (b || bob || sway) {
          _t.makeTranslation(0, bob, f); _m.multiply(_t);
          _e.set(b, 0, sway); _r.makeRotationFromEuler(_e); _m.multiply(_r);
          _t.makeTranslation(0, 0, -f); _m.multiply(_t);
        }
        k.meshes[0].setMatrixAt(i, _m);
        for (var j = 1; j < k.meshes.length; j++) {
          if (k.sub[j]) { _t.makeTranslation(0, k.sub[j], 0); _r.makeRotationY(turn * (0.85 + 0.3 * it.ph)); _t.multiply(_r); k.meshes[j].setMatrixAt(i, _r.copy(_m).multiply(_t)); }
          else k.meshes[j].setMatrixAt(i, _m);
        }
      }
      k.meshes.forEach(function (im) { im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); });
    }
    BIGSOLDIER.head.rotation.y = turn; BIGSOLDIER.body.rotation.x = bow * 0.8;
    poseJack(); poseHorse();
    CAROUSEL.spin.rotation.y = TOYS.carousel * Math.PI * 2;
    BEAR.bow = TOYS.bow; poseBear();
  }
  UNITS.forEach(function (u) { bake(u.group); });
  poseToys();

  /* ================================================================ SANTA'S GROTTO (up centre): a snowy platform 0.20 high, a
     Tudor cottage front with lit windows, a red throne that slides aside, a white rug that folds back, and under it a steel
     door in the floor; the tree (lit, its star a toy-lamp of its own) and a mailbox for letters to Santa. */
  var TC = {};
  var GROTTO = { top: 0.2 }, FS = { x: -0.2, z: 3.85, w: 0.8 };
  var THRONE_HOME = [-0.2, 3.98], THRONE_ASIDE = [0.82, 3.5];
  (function buildPlatform() {
    var s = new THREE.Shape(), pts = [];
    pts.push([-2.25, BW]); pts.push([-2.25, 3.4]);
    for (var i = 0; i <= 24; i++) { var t = i / 24, x = -2.25 + t * 4.35; pts.push([x, 2.95 - Math.sin(t * Math.PI) * 0.12 + (t < 0.08 ? (0.08 - t) * 5 : 0) + (t > 0.92 ? (t - 0.92) * 5 : 0)]); }
    pts.push([2.1, 3.4]); pts.push([2.1, BW]);
    s.moveTo(pts[0][0], -pts[0][1]); pts.slice(1).forEach(function (p) { s.lineTo(p[0], -p[1]); });
    var h = new THREE.Path(), hw = FS.w / 2; h.moveTo(FS.x - hw, -(FS.z - hw)); h.lineTo(FS.x + hw, -(FS.z - hw)); h.lineTo(FS.x + hw, -(FS.z + hw)); h.lineTo(FS.x - hw, -(FS.z + hw)); h.lineTo(FS.x - hw, -(FS.z - hw)); s.holes.push(h);
    var g = keep(new THREE.ExtrudeGeometry(s, { depth: GROTTO.top - 0.02, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.03, bevelSegments: 3, curveSegments: 8 }));
    g.rotateX(-Math.PI / 2); g.computeVertexNormals(); metreUV(g);
    mesh(SET, g, 'snow', 0, 0, 0).name = 'grotto platform';
    // a soft drift along its front edge
    var edge = pts.slice(2, 27).map(function (p) { return [p[0], 0.05, p[1] - 0.02]; });
    var dr = mesh(SET, tube(edge, 0.09, 8, 60), 'snow'); dr.scale.y = 0.75;
    // the floor safe's well: a steel liner, gold light at the bottom (its lens is the floor safe's lamp)
    var wg = grp(SET, 'floor safe well', FS.x, 0, FS.z);
    [-1, 1].forEach(function (k) { mesh(wg, rbox(FS.w - 0.02, 0.18, 0.015, 0.003), 'steel', 0, 0.1, k * (hw - 0.01)); mesh(wg, rbox(0.015, 0.18, FS.w - 0.02, 0.003), 'steel', k * (hw - 0.01), 0.1, 0); });
    FS.gold = lensMat(0xffa630);
    mesh(wg, plane(FS.w - 0.04, FS.w - 0.04), FS.gold, 0, 0.05, 0, -Math.PI / 2);
    mesh(wg, rbox(0.22, 0.04, 0.3, 0.006), 'redPaint', -0.15, 0.075, -0.05, 0, 0.3, 0);             // the ledger
    for (var m = 0; m < 5; m++) mesh(wg, rbox(0.16, 0.03, 0.07, 0.004), std('money', { color: 0x6a8a5a, roughness: 0.8 }), 0.14 + (m % 2) * 0.03, 0.07 + Math.floor(m / 2) * 0.03, 0.12 - (m % 3) * 0.08, 0, rr(-0.2, 0.2), 0);
    // the steel door, hinged at its upstage edge
    var door = grp(SET, 'floor safe door', FS.x, GROTTO.top - 0.03, FS.z + hw - 0.01); door.userData.live = true; FS.door = door;   // set into the platform, under the rug
    mesh(door, rbox(FS.w - 0.03, 0.035, FS.w - 0.03, 0.008), 'steel', 0, 0.0, -hw);
    mesh(door, cyl(0.09, 0.1, 0.03, 32), 'brass', 0, 0.025, -hw);
    mesh(door, cyl(0.06, 0.06, 0.02, 24), 'blackIron', 0, 0.042, -hw);
    mesh(door, rbox(0.2, 0.025, 0.03, 0.01), 'chrome', 0, 0.03, -hw - 0.2);
    for (var r = 0; r < 12; r++) { var a = r / 12 * Math.PI * 2; mesh(door, sph(0.01, 6, 4), 'steel', Math.cos(a) * 0.36, 0.02, -hw + Math.sin(a) * 0.36); }
    [-1, 1].forEach(function (k) { mesh(door, cyl(0.02, 0.02, 0.12, 12), 'steel', k * 0.25, 0.0, 0.0, 0, 0, Math.PI / 2); });
    decal(door, 0.5, 0.08, function (gg, W, H) { gg.clearRect(0, 0, W, H); gg.fillStyle = 'rgba(30,30,32,0.8)'; fitText(gg, 'PEMBERTON & CO.  1878', W / 2, H / 2, W * 0.95, H * 0.8, FONT_SERIF, 'bold'); }, 0, 0.019, -hw + 0.24, -Math.PI / 2, 0, 0, { res: 200 });
    bake(door);
    // the golden column of light that pours up out of it (a soft additive beam, upward)
    FS.beam = beamMesh(SET, 0.37, 1.05, 0xffa830); FS.beam.position.set(FS.x, GROTTO.top - 0.02, FS.z); FS.beam.quaternion.setFromUnitVectors(new V3(0, -1, 0), new V3(0, 1, 0)); FS.beam.scale.set(1, 2.7, 1);
    var gl = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: glowTex(), color: 0xffc860, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })));
    gl.scale.setScalar(1.6); gl.position.set(FS.x, GROTTO.top + 0.15, FS.z); gl.userData.lamp = true; SET.add(gl); gl.userData.op = 0.8;
    FS.lamp = lamp('floorSafe', { color: 0xffa630, mats: [FS.gold], glows: [gl], off: 0x14110c, extra: function (k) { FS.beam.visible = k > 0.01 && api.beams; FS.beam.material.opacity = 0.38 * Math.min(1, k); } });
  })();
  // the rug: white fleece with a red border, folding over to stage left (its geometry is bent in place)
  var RUG = { x0: -0.9, w: 1.4, z: 3.85, d: 1.2, segs: 56 };
  (function () {
    var g = keep(new THREE.PlaneGeometry(RUG.w, RUG.d, RUG.segs, 6)); g.rotateX(-Math.PI / 2); g.translate(RUG.w / 2, 0, 0);
    var P_ = g.attributes.position, n = P_.count, col = new Float32Array(n * 3), cc = new THREE.Color();
    RUG.ox = new Float32Array(n); RUG.oz = new Float32Array(n);
    for (var i = 0; i < n; i++) {
      var x = P_.getX(i), z = P_.getZ(i); RUG.ox[i] = x; RUG.oz[i] = z;
      var border = x < 0.08 || x > RUG.w - 0.08 || Math.abs(z) > RUG.d / 2 - 0.08;
      cc.set(border ? 0xb01020 : 0xffffff); col[i * 3] = cc.r; col[i * 3 + 1] = cc.g; col[i * 3 + 2] = cc.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    var uv = g.attributes.uv; for (i = 0; i < n; i++) uv.setXY(i, RUG.ox[i] * 2.5, RUG.oz[i] * 2.5);
    var m = std('rugFleece', { color: 0xfbf8f2, roughness: 1, vertexColors: true, side: THREE.DoubleSide, envMapIntensity: 0.1 }, 'teddy', { fur: true, ns: 0.8 });
    RUG.mesh = mesh(SET, g, m, RUG.x0, GROTTO.top + 0.03, RUG.z); RUG.mesh.userData.live = true; RUG.mesh.name = 'rug';
  })();
  function poseRug(k) {
    var P_ = RUG.mesh.geometry.attributes.position, f = RUG.w * (1 - smooth(k)), rf = 0.035, lift = Math.sin(Math.PI * smooth(k)) * 0.28;
    for (var i = 0; i < P_.count; i++) {
      var a = RUG.ox[i], x, y;
      if (a <= f) { x = a; y = 0; }
      else {
        var u = a - f;
        if (u < Math.PI * rf) { var th = u / rf; x = f + rf * Math.sin(th); y = rf * (1 - Math.cos(th)); }
        else { x = f - (u - Math.PI * rf); y = 2 * rf; }
        y += lift * Math.sin(Math.min(1, u / Math.max(0.2, RUG.w - f)) * Math.PI * 0.5);
      }
      P_.setXYZ(i, x, y, RUG.oz[i]);
    }
    P_.needsUpdate = true; RUG.mesh.geometry.computeVertexNormals(); RUG.mesh.geometry.computeBoundingSphere();
  }
  // the throne: red velvet in a carved gilt frame
  var THRONE = {};
  (function () {
    var g = grp(SET, 'throne', THRONE_HOME[0], GROTTO.top, THRONE_HOME[1], Math.PI); g.userData.live = true; THRONE.group = g;
    var back = new THREE.Shape(); back.moveTo(-0.42, 0); back.lineTo(0.42, 0); back.lineTo(0.42, 1.25); back.bezierCurveTo(0.42, 1.55, 0.18, 1.5, 0.0, 1.72); back.bezierCurveTo(-0.18, 1.5, -0.42, 1.55, -0.42, 1.25); back.lineTo(-0.42, 0);
    mesh(g, extrude('throneBack', back, 0.1, 0.03, 16), 'brassAged', 0, 0.0, -0.3);
    var pad = new THREE.Shape(); pad.moveTo(-0.33, 0.55); pad.lineTo(0.33, 0.55); pad.lineTo(0.33, 1.22); pad.bezierCurveTo(0.33, 1.42, 0.15, 1.4, 0.0, 1.56); pad.bezierCurveTo(-0.15, 1.4, -0.33, 1.42, -0.33, 1.22); pad.lineTo(-0.33, 0.55);
    mesh(g, extrude('thronePad', pad, 0.08, 0.035, 16), 'velvetRed', 0, 0.0, -0.24);
    for (var b = 0; b < 6; b++) mesh(g, sph(0.018, 8, 6), 'brass', -0.2 + (b % 3) * 0.2, 0.8 + Math.floor(b / 3) * 0.3, -0.19);
    mesh(g, rbox(0.86, 0.12, 0.62, 0.03, 2), 'brassAged', 0, 0.42, 0.0);
    mesh(g, rbox(0.78, 0.12, 0.56, 0.05, 2), 'velvetRed', 0, 0.52, 0.02);
    [-1, 1].forEach(function (s) {
      mesh(g, rbox(0.09, 0.07, 0.62, 0.03, 2), 'velvetRed', s * 0.42, 0.78, 0.0);
      mesh(g, rbox(0.07, 0.3, 0.07, 0.015), 'brassAged', s * 0.42, 0.62, 0.27);
      mesh(g, sph(0.05, 12, 8), 'brass', s * 0.42, 0.8, 0.32);
      mesh(g, sph(0.045, 12, 8), 'brass', s * 0.42, 1.3, -0.3);
      [[-0.26], [0.26]].forEach(function (z) { mesh(g, lathe('throneLeg', [[0, 0], [0.045, 0], [0.04, 0.05], [0.025, 0.12], [0.04, 0.22], [0.03, 0.36], [0, 0.36]], 14), 'brassAged', s * 0.37, 0, z[0]); });
    });
    mesh(g, sph(0.07, 14, 10), 'brass', 0, 1.78, -0.3);
    bake(g);
  })();
  function poseThrone(k) { var u = smooth(k); THRONE.group.position.set(lerp(THRONE_HOME[0], THRONE_ASIDE[0], u), GROTTO.top + Math.sin(u * Math.PI) * 0.01, lerp(THRONE_HOME[1], THRONE_ASIDE[1], u)); THRONE.group.rotation.y = Math.PI - 0.35 * u; }
  // the cottage front: plaster and dark timber, a snowy roof, lit leaded windows, a red door with a wreath, a chimney
  var GROTTO_WIN = lensMat(0xffc070), COT = { x: -0.2, w: 2.5, z: 4.75, wall: 2.05 };
  (function () {
    var g = grp(SET, 'cottage', COT.x, GROTTO.top, COT.z);
    var W = COT.w, H = COT.wall, s = new THREE.Shape();
    s.moveTo(-W / 2, 0); s.lineTo(-0.38, 0); s.lineTo(-0.38, 1.35); s.absarc(0, 1.35, 0.38, Math.PI, 0, true); s.lineTo(0.38, 0); s.lineTo(W / 2, 0); s.lineTo(W / 2, H); s.lineTo(-W / 2, H); s.lineTo(-W / 2, 0);
    [-0.82, 0.82].forEach(function (x) { var h = new THREE.Path(); h.moveTo(x - 0.24, 0.85); h.lineTo(x + 0.24, 0.85); h.lineTo(x + 0.24, 1.45); h.lineTo(x - 0.24, 1.45); h.lineTo(x - 0.24, 0.85); s.holes.push(h); });
    mesh(g, extrude('cotWall', s, 0.12, 0.01, 16), 'plaster', 0, 0, 0.06);
    // the timber frame
    [[-W / 2 + 0.05, 'v'], [W / 2 - 0.05, 'v'], [-0.5, 'v'], [0.5, 'v']].forEach(function (b) { mesh(g, rbox(0.1, H, 0.06, 0.012), 'walnutDark', b[0], H / 2, 0.0); });
    mesh(g, rbox(W, 0.1, 0.06, 0.012), 'walnutDark', 0, H - 0.05, 0.0);
    mesh(g, rbox(W, 0.1, 0.06, 0.012), 'walnutDark', 0, 0.05, 0.0);
    [-1, 1].forEach(function (k) { mesh(g, rbox(0.08, 0.95, 0.05, 0.01), 'walnutDark', k * 0.86, 0.45, 0.0, 0, 0, k * 0.55); mesh(g, rbox(0.08, 0.5, 0.05, 0.01), 'walnutDark', k * 0.86, 1.78, 0.0, 0, 0, -k * 0.7); });
    // windows: leaded panes, warm light behind, sills with snow and a little box of holly
    [-0.82, 0.82].forEach(function (x) {
      mesh(g, plane(0.48, 0.6), GROTTO_WIN, x, 1.15, 0.08, 0, Math.PI, 0);
      for (var i = 1; i < 4; i++) mesh(g, rbox(0.01, 0.6, 0.01, 0.002), 'blackIron', x - 0.24 + i * 0.12, 1.15, 0.0);
      for (var j = 1; j < 4; j++) mesh(g, rbox(0.48, 0.01, 0.01, 0.002), 'blackIron', x, 0.85 + j * 0.15, 0.0);
      mesh(g, rbox(0.6, 0.06, 0.14, 0.01), 'walnutDark', x, 0.82, -0.04);
      var dr = mesh(g, sph(0.3, 14, 6), 'snow', x, 0.86, -0.04); dr.scale.set(1, 0.12, 0.28);
      mesh(g, rbox(0.52, 0.12, 0.12, 0.01), 'redPaint', x, 0.72, -0.08);
      for (var hb = 0; hb < 6; hb++) mesh(g, sph(0.035, 8, 6), 'greenPaint', x - 0.2 + hb * 0.08, 0.8, -0.08);
      [-1, 1].forEach(function (k) { mesh(g, rbox(0.14, 0.62, 0.03, 0.006), 'redPaint', x + k * 0.33, 1.15, -0.02); });
    });
    // the door: red, round-headed, with a wreath and a brass knocker
    var ds = new THREE.Shape(); ds.moveTo(-0.37, 0); ds.lineTo(0.37, 0); ds.lineTo(0.37, 1.35); ds.absarc(0, 1.35, 0.37, 0, Math.PI, false); ds.lineTo(-0.37, 0);
    mesh(g, extrude('cotDoor', ds, 0.05, 0.008, 16), 'redPaint', 0, 0, 0.1);
    for (var p = -1; p <= 1; p += 2) mesh(g, rbox(0.26, 0.5, 0.01, 0.006), 'redPaint', p * 0.15, 0.45, 0.07);
    mesh(g, torus(0.17, 0.06, 10, 28), 'greenPaint', 0, 1.3, 0.04);
    for (var bb = 0; bb < 10; bb++) { var a = bb / 10 * Math.PI * 2; mesh(g, sph(0.022, 8, 6), 'redPaint', Math.cos(a) * 0.17, 1.3 + Math.sin(a) * 0.17, 0.0); }
    mesh(g, torus(0.05, 0.008, 6, 16), 'brass', 0, 0.95, 0.06); mesh(g, sph(0.02, 8, 6), 'brass', 0.26, 0.9, 0.06);
    // the roof: two snowy slabs over a carved bargeboard, the gable with a round lit window, icicles, a chimney
    var pitch = 0.75, half = W / 2 + 0.25, rise = Math.tan(pitch) * half, slope = half / Math.cos(pitch);
    [-1, 1].forEach(function (k) {
      var rf = grp(g, 'roof', k * half / 2, H + rise / 2 + 0.05, 0.075, 0); rf.rotation.z = -k * pitch;
      mesh(rf, rbox(slope + 0.04, 0.1, 0.78, 0.02), 'walnutDark', 0, 0, 0);
      mesh(rf, rbox(slope + 0.1, 0.14, 0.84, 0.06, 2), 'snow', 0, 0.1, -0.02);
      for (var ic = 0; ic < 9; ic++) { var t = (ic + 0.5) / 9; mesh(g, cyl(0.012, 0.0, rr(0.08, 0.22), 6), std('ice', { color: 0xdfeeff, roughness: 0.05, metalness: 0.0, transparent: true, opacity: 0.75, envMapIntensity: 1.5 }), k * (W / 2 + 0.2) * (1 - t) * 0 + k * (0.2 + t * (half - 0.25)), H + 0.05 + rise * (1 - (0.2 + t * (half - 0.25)) / half) - 0.1, -0.29); }
    });
    var gab = new THREE.Shape(); gab.moveTo(-W / 2, 0); gab.lineTo(W / 2, 0); gab.lineTo(0, Math.tan(pitch) * W / 2); gab.lineTo(-W / 2, 0);
    var gh = new THREE.Path(); gh.absarc(0, 0.45, 0.17, 0, Math.PI * 2, false); gab.holes.push(gh);
    mesh(g, extrude('cotGable', gab, 0.1, 0.008, 24), 'plaster', 0, H, 0.07);
    mesh(g, cyl(0.17, 0.17, 0.02, 24), GROTTO_WIN, 0, H + 0.45, 0.06, Math.PI / 2);
    mesh(g, torus(0.17, 0.025, 8, 28), 'walnutDark', 0, H + 0.45, 0.0);
    mesh(g, rbox(0.34, 0.02, 0.02, 0.004), 'blackIron', 0, H + 0.45, 0.0); mesh(g, rbox(0.02, 0.34, 0.02, 0.004), 'blackIron', 0, H + 0.45, 0.0);
    [-1, 1].forEach(function (k) {
      var bg = grp(g, 'barge', k * half / 2, H + rise / 2 + 0.0, -0.3, 0); bg.rotation.z = -k * pitch;
      mesh(bg, rbox(slope, 0.1, 0.035, 0.01), 'redPaint', 0, 0, 0);
      for (var sc = 0; sc < 10; sc++) mesh(bg, cyl(0.04, 0.04, 0.03, 12, false), 'redPaint', -slope / 2 + (sc + 0.5) * slope / 10, -0.06, 0, Math.PI / 2);
    });
    // the sign on the gable
    decal(g, 1.1, 0.26, function (gg, Wd, Hd) {
      var gr = gg.createLinearGradient(0, 0, 0, Hd); gr.addColorStop(0, '#7a1a14'); gr.addColorStop(1, '#5a100c'); gg.fillStyle = gr; gg.fillRect(0, 0, Wd, Hd);
      gg.strokeStyle = '#e8c46a'; gg.lineWidth = 6; gg.strokeRect(6, 6, Wd - 12, Hd - 12); gg.fillStyle = '#f2d27a'; fitText(gg, "SANTA'S GROTTO", Wd / 2, Hd * 0.54, Wd * 0.86, Hd * 0.6, FONT_DECO, 'bold');
    }, 0, H + 0.1, -0.012, 0, Math.PI, 0, { opaque: true, res: 320, rough: 0.4 });
    var ch = grp(g, 'chimney', 0.75, H, 0.25);
    mesh(ch, rbox(0.3, 1.15, 0.3, 0.012), std('brick', { color: 0x8a3a2a, roughness: 0.85 }, 'paintedWood', { ew: 'paint', ns: 1.0 }), 0, 0.85, 0);
    mesh(ch, rbox(0.36, 0.06, 0.36, 0.01), 'plaster', 0, 1.44, 0);
    var cap = mesh(ch, sph(0.22, 12, 8), 'snow', 0, 1.49, 0); cap.scale.set(1, 0.35, 1);
    // drifts at the foot of the walls
    [-1, 1].forEach(function (k) { var d = mesh(g, sph(0.4, 14, 8), 'snow', k * 0.95, 0.0, -0.02); d.scale.set(1.1, 0.35, 0.6); });
    // candy-cane posts at the platform's front corners (a striped canvas)
    var cane = (function () { var c = cnv(64, 256), x = c.getContext('2d'); x.fillStyle = '#f6f2ea'; x.fillRect(0, 0, 64, 256); x.fillStyle = '#c0141c'; for (var i = -4; i < 20; i++) { x.save(); x.translate(0, i * 24); x.transform(1, 0.5, 0, 1, 0, 0); x.fillRect(0, 0, 64, 10); x.restore(); } return ctex(c, true, true); })();
    std('cane', { map: cane, roughness: 0.25, envMapIntensity: 0.9 });
    [[-2.05, 3.25], [1.62, 3.25]].forEach(function (c, i) {
      var pts = [[0, 0, 0], [0, 0.9, 0], [0, 1.05, 0], [0.06 * (i ? -1 : 1), 1.16, 0], [0.16 * (i ? -1 : 1), 1.14, 0], [0.2 * (i ? -1 : 1), 1.02, 0]];
      var cg = tube(pts, 0.035, 12, 40), uv = cg.attributes.uv; for (var q = 0; q < uv.count; q++) uv.setXY(q, uv.getX(q) * 18, uv.getY(q));
      mesh(SET, cg, 'cane', c[0], GROTTO.top, c[1]);
    });
    bake(g);
  })();
  // the chasers: one bulb string round the cottage's eaves and along the platform's front, colours run round it
  var CHASE = { n: 0, cols: [0xff3030, 0x30ff60, 0x3070ff, 0xffd040, 0xff60e0], t: 0, amt: 0 };
  (function () {
    var pts = [], W = COT.w, H = COT.wall, pitch = 0.75, half = W / 2 + 0.25, rise = Math.tan(pitch) * half;
    for (var i = 0; i <= 20; i++) { var t = i / 20, x = -half + t * 2 * half; pts.push([COT.x + x, GROTTO.top + H + 0.0 + rise * (1 - Math.abs(x) / half) - 0.03, COT.z + 0.33]); }
    for (i = 0; i <= 30; i++) { var u = i / 30, xx = -2.15 + u * 4.15; pts.push([xx, 0.24, 2.95 - Math.sin(u * Math.PI) * 0.12 + 0.02]); }
    CHASE.n = pts.length;
    var im = new THREE.InstancedMesh(sph(0.022, 6, 4), keep(new THREE.MeshBasicMaterial({ color: 0xffffff })), pts.length), d4 = new THREE.Object3D();
    pts.forEach(function (p, i) { d4.position.set(p[0], p[1], p[2]); d4.updateMatrix(); im.setMatrixAt(i, d4.matrix); im.setColorAt(i, new THREE.Color(CHASE.cols[i % 5])); });
    SET.add(im); CHASE.im = im;
    var g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute([].concat.apply([], pts), 3));
    var cols = new Float32Array(pts.length * 3); g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    var pm = keep(new THREE.PointsMaterial({ map: glowTex(), size: 0.16, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    var gp = new THREE.Points(g, pm); gp.userData.lamp = true; gp.renderOrder = 5; SET.add(gp); CHASE.glow = gp;
    mesh(SET, tube(pts.slice(0, 21), 0.004, 4, 60), 'blackIron'); mesh(SET, tube(pts.slice(21), 0.004, 4, 60), 'blackIron');
  })();
  function poseChase() {
    var c = new THREE.Color(), cols = CHASE.glow.geometry.attributes.color, amt = CHASE.amt, steady = CHASE.steady || 0;
    for (var i = 0; i < CHASE.n; i++) {
      var ph = ((i / 3 - CHASE.t * 6) % 5 + 5) % 5, on = Math.max(0, 1 - Math.abs(ph - 2.5) / 1.6);
      var k = Math.max(steady * 0.75, amt * (0.25 + 0.75 * on));
      c.set(CHASE.cols[i % 5]).multiplyScalar(0.06 + 1.9 * k); CHASE.im.setColorAt(i, c);
      cols.setXYZ(i, c.r * 0.5 * k, c.g * 0.5 * k, c.b * 0.5 * k);
    }
    CHASE.im.instanceColor.needsUpdate = true; cols.needsUpdate = true; CHASE.glow.visible = amt + steady > 0.01;
  }
  // the tree: a dark core under fir-branch cards, baubles, a gold garland, coloured bulbs, the star
  var TREE = { x: 1.1, z: 4.3, h: 2.65, r: 0.56 };   // (2026-12-21: from (1.62, 4.30), r 0.62 — its boughs stood in the centre seats' lines to the elevator once the bear had gone)
  (function () {
    var g = grp(SET, 'tree', TREE.x, GROTTO.top, TREE.z);
    var fir = (function () {
      var c = cnv(256, 128), x = c.getContext('2d'); x.clearRect(0, 0, 256, 128);
      function sprig(x0, y0, len, ang, w) {
        x.strokeStyle = '#3a2a18'; x.lineWidth = w; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x0 + Math.cos(ang) * len, y0 + Math.sin(ang) * len); x.stroke();
        for (var t = 0.08; t < 1; t += 0.035) {
          var px = x0 + Math.cos(ang) * len * t, py = y0 + Math.sin(ang) * len * t, nl = 16 * (1 - t * 0.6);
          [-1, 1].forEach(function (s) { var a2 = ang + s * (0.9 + rnd() * 0.3); x.strokeStyle = ['#1e4a2a', '#24583a', '#2c6a40', '#183c22'][Math.floor(rnd() * 4)]; x.lineWidth = 2.2; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a2) * nl, py + Math.sin(a2) * nl); x.stroke(); });
        }
      }
      sprig(8, 64, 240, 0, 4); sprig(70, 64, 120, -0.5, 2.5); sprig(70, 64, 120, 0.5, 2.5); sprig(150, 64, 90, -0.55, 2); sprig(150, 64, 90, 0.55, 2);
      return ctex(c, true);
    })();
    var firM = std('fir', { map: fir, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.8, envMapIntensity: 0.2 }, null, { fur: true });
    firM.color.set(0xcfe0c8);
    var core = lathe('treeCore', [[0, 0.25], [TREE.r * 0.82, 0.3], [TREE.r * 0.5, 1.3], [0.02, TREE.h], [0, TREE.h]], 18);
    mesh(g, core, std('treeCore', { color: 0x0e2414, roughness: 1 }));
    mesh(g, cyl(0.05, 0.06, 0.4, 10), 'walnutDark', 0, 0.2, 0);
    var tiers = 22, parts = [];
    for (var t = 0; t < tiers; t++) {
      var u = t / (tiers - 1), y = 0.32 + u * (TREE.h - 0.45), rad = TREE.r * (1 - u) * 0.98 + 0.06, n = Math.max(4, Math.round(16 * (1 - u) + 4));
      for (var i = 0; i < n; i++) {
        var a = i / n * Math.PI * 2 + t * 0.37, len = rad * 1.25 + 0.06, s = len / 0.9;
        parts.push({ g: plane(0.9, 0.45), m: new THREE.Matrix4().compose(new V3(Math.cos(a) * rad * 0.42, y, Math.sin(a) * rad * 0.42), new Q().setFromEuler(new THREE.Euler(0, -a, -0.28 - rr(0, 0.12), 'YXZ')).multiply(new Q().setFromAxisAngle(new V3(1, 0, 0), rr(-0.5, 0.5))), new V3(s, s, s)) });
      }
    }
    var cards = mergeInto(parts.map(function (p) { var pg = p.g.clone(); pg.translate(0.45, 0, 0); return { g: pg, m: p.m }; }));
    mesh(g, cards, firM).name = 'tree branches';
    // baubles: glossy, coloured
    var orn = [], ocols = [0xc01820, 0xd8a838, 0xc8ccd6, 0x2a4ab0, 0x8a1a8a, 0x1a7a3a];
    for (var b = 0; b < 46; b++) { var uu = 0.05 + rnd() * 0.85, rad2 = TREE.r * (1 - uu) * 0.95 + 0.07, aa = rnd() * Math.PI * 2, rs = rr(0.032, 0.05); orn.push({ g: sph(rs, 7, 5), m: M4(Math.cos(aa) * rad2, 0.32 + uu * (TREE.h - 0.45) - 0.04, Math.sin(aa) * rad2), c: ocols[b % 6] }); }
    mesh(g, mergeInto(orn), std('bauble', { color: 0xffffff, roughness: 0.12, metalness: 0.75, vertexColors: true, envMapIntensity: 1.3 }));
    // a gold garland spiralling down
    var gar = []; for (var q = 0; q <= 160; q++) { var v = q / 160, ra = TREE.r * (1 - (0.08 + v * 0.84)) * 0.98 + 0.08, an = v * Math.PI * 2 * 4.5; gar.push([Math.cos(an) * ra, 0.32 + (0.08 + v * 0.84) * (TREE.h - 0.45) - 0.06 * Math.sin(v * 60), Math.sin(an) * ra]); }
    mesh(g, tube(gar.reverse(), 0.012, 4, 200), std('tinsel', { color: 0xe8c060, metalness: 1, roughness: 0.28, envMapIntensity: 1.2 }));
    // the bulbs: C7s in five colours, one instanced mesh and one glow
    var bulbs = [], bcol = [0xff4030, 0x40ff60, 0x4080ff, 0xffd040, 0xff80e0];
    for (var bl = 0; bl < 72; bl++) { var w = bl / 72, rb = TREE.r * (1 - (0.06 + w * 0.86)) * 1.0 + 0.09, ab = w * Math.PI * 2 * 6.5 + 0.5; bulbs.push([Math.cos(ab) * rb, 0.32 + (0.06 + w * 0.86) * (TREE.h - 0.45), Math.sin(ab) * rb]); }
    var bm = keep(new THREE.MeshBasicMaterial({ color: 0xffffff })), im = new THREE.InstancedMesh(lathe('c7', [[0, 0], [0.014, 0.012], [0.01, 0.036], [0, 0.042]], 6), bm, bulbs.length), d4 = new THREE.Object3D();
    var gcol = new Float32Array(bulbs.length * 3);
    bulbs.forEach(function (p, i) { d4.position.set(p[0], p[1], p[2]); d4.rotation.set(rr(-0.5, 0.5), 0, rr(-0.5, 0.5) + Math.PI); d4.updateMatrix(); im.setMatrixAt(i, d4.matrix); var cc = new THREE.Color(bcol[i % 5]); im.setColorAt(i, cc); gcol[i * 3] = cc.r; gcol[i * 3 + 1] = cc.g; gcol[i * 3 + 2] = cc.b; });
    g.add(im); TREE.bulbs = im; TREE.bulbBase = gcol;
    var gg = keep(new THREE.BufferGeometry()); gg.setAttribute('position', new THREE.Float32BufferAttribute([].concat.apply([], bulbs), 3)); gg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(gcol), 3));
    var gp = new THREE.Points(gg, keep(new THREE.PointsMaterial({ map: glowTex(), size: 0.14, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })));
    gp.userData.lamp = true; gp.renderOrder = 5; g.add(gp); TREE.glow = gp;
    lamp('tree', { color: 0xffffff, mats: [bm], glows: [], off: 0x303030, extra: function (k) { TREE.level = k; gp.visible = k > 0.01; gp.material.opacity = Math.min(1, k); } });
    // the star
    var st = new THREE.Shape(); for (var sp = 0; sp < 10; sp++) { var a2 = sp / 10 * Math.PI * 2 + Math.PI / 2, r2 = sp % 2 ? 0.05 : 0.13; if (!sp) st.moveTo(Math.cos(a2) * r2, Math.sin(a2) * r2); else st.lineTo(Math.cos(a2) * r2, Math.sin(a2) * r2); }
    var starM = lensMat(0xffe08a);
    mesh(g, extrude('star', st, 0.035, 0.012, 2), starM, 0, TREE.h + 0.1, 0);
    var sg = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: glowTex(), color: 0xffe08a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })));
    sg.scale.setScalar(0.9); sg.position.set(0, TREE.h + 0.1, 0.03); sg.userData.lamp = true; g.add(sg);
    lamp('star', { color: 0xffe08a, mats: [starM], glows: [sg], off: 0x6a5020, base: 1.3 });
    // its skirt and a few presents of its own (always there)
    var sk = mesh(g, cyl(0.85, 0.85, 0.02, 40), 'velvetRed', 0, 0.01, 0);
    TREE.group = g;
  })();
  // the mailbox for letters to Santa
  (function () {
    var g = grp(SET, 'mailbox', -1.82, GROTTO.top, 4.25, Math.PI - 0.35);
    var s = new THREE.Shape(); s.moveTo(-0.22, 0); s.lineTo(0.22, 0); s.lineTo(0.22, 0.5); s.absarc(0, 0.5, 0.22, 0, Math.PI, false); s.lineTo(-0.22, 0);
    mesh(g, extrude('mailbox', s, 0.5, 0.015, 16), 'redPaint', 0, 0.45, 0);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (c) { mesh(g, rbox(0.04, 0.46, 0.04, 0.008), 'blackIron', c[0] * 0.18, 0.23, c[1] * 0.2); });
    mesh(g, rbox(0.3, 0.05, 0.02, 0.008), 'brass', 0, 0.98, 0.26);
    decal(g, 0.36, 0.3, function (gg, W, H) { gg.fillStyle = '#f2ece0'; gg.fillRect(0, 0, W, H); gg.strokeStyle = '#1e5a32'; gg.lineWidth = 6; gg.strokeRect(5, 5, W - 10, H - 10); gg.fillStyle = '#b0141c'; fitText(gg, 'LETTERS', W / 2, H * 0.28, W * 0.8, H * 0.22, FONT_DECO, 'bold'); fitText(gg, 'TO SANTA', W / 2, H * 0.52, W * 0.8, H * 0.22, FONT_DECO, 'bold'); gg.fillStyle = '#1e5a32'; fitText(gg, 'North Pole Express', W / 2, H * 0.78, W * 0.75, H * 0.14, FONT_SCRIPT, 'normal'); }, 0, 0.72, 0.262, 0, 0, 0, { opaque: true });
    bake(g);
  })();

  /* ================================================================ THE OFFICE (up left): MR. PEMBERTON III's door, the safe */
  var OFF = {};
  (function () {
    var g = grp(SET, 'office', OFFICE.x, 0, BW);
    var x0 = -1.0, x1 = 1.0, z1 = 1.15, h = 2.6;                     // the little room behind the door (local: z from the wall's back face)
    mesh(g, rbox(x1 - x0, 0.02, z1, 0.004), 'walnutDark', 0, 0.01, WT + z1 / 2);
    mesh(g, rbox(x1 - x0, 0.04, z1, 0.004), 'officeWall', 0, h, WT + z1 / 2);
    mesh(g, rbox(x1 - x0, h, 0.04, 0.004), 'officeWall', 0, h / 2, WT + z1);
    [-1, 1].forEach(function (k) { mesh(g, rbox(0.04, h, z1, 0.004), 'officeWall', k * (x1 - x0) / 2, h / 2, WT + z1 / 2); });
    mesh(g, rbox(x1 - x0, 0.9, 0.02, 0.004), 'walnut', 0, 0.45, WT + z1 - 0.03);
    // Mr. Pemberton the First, in oils
    var pg = grp(g, 'portrait', 0.0, 1.85, WT + z1 - 0.04);
    mesh(pg, rbox(0.62, 0.74, 0.05, 0.02), 'brassAged', 0, 0, -0.025);
    decal(pg, 0.52, 0.64, function (gg, W, H) {
      var bg = gg.createRadialGradient(W / 2, H * 0.4, 10, W / 2, H / 2, W); bg.addColorStop(0, '#5a4a30'); bg.addColorStop(1, '#1a1208'); gg.fillStyle = bg; gg.fillRect(0, 0, W, H);
      gg.fillStyle = '#121010'; gg.beginPath(); gg.moveTo(W * 0.15, H); gg.quadraticCurveTo(W * 0.2, H * 0.55, W / 2, H * 0.55); gg.quadraticCurveTo(W * 0.8, H * 0.55, W * 0.85, H); gg.fill();
      gg.fillStyle = '#e8e0d0'; gg.beginPath(); gg.moveTo(W * 0.42, H * 0.58); gg.lineTo(W / 2, H * 0.75); gg.lineTo(W * 0.58, H * 0.58); gg.fill();
      gg.fillStyle = '#c89a7a'; gg.beginPath(); gg.ellipse(W / 2, H * 0.38, W * 0.15, H * 0.17, 0, 0, Math.PI * 2); gg.fill();
      gg.fillStyle = '#d8d8d0'; gg.beginPath(); gg.ellipse(W / 2, H * 0.5, W * 0.13, H * 0.07, 0, 0, Math.PI); gg.fill();
      gg.fillStyle = '#2a1a10'; gg.fillRect(W * 0.41, H * 0.35, W * 0.06, H * 0.015); gg.fillRect(W * 0.53, H * 0.35, W * 0.06, H * 0.015);
      gg.fillStyle = '#b08a3a'; fitText(gg, 'J. PEMBERTON  1878', W / 2, H * 0.94, W * 0.7, H * 0.05, FONT_SERIF, 'bold');
    }, 0, 0, 0.003, 0, 0, 0, { opaque: true, res: 200 });
    pg.rotation.y = Math.PI;
    // the safe: green, waist high, a brass dial, gold lettering; its door swings to stage left
    var sg = grp(g, 'safe', 0.0, 0, WT + 0.62); OFF.safe = sg;
    var SW = 0.76, SH = 0.96, SD = 0.66;
    mesh(sg, rbox(SW, SH, SD, 0.03, 2), 'safeGreen', 0, SH / 2 + 0.06, 0);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (c) { mesh(sg, cyl(0.035, 0.04, 0.06, 12), 'blackIron', c[0] * (SW / 2 - 0.07), 0.03, c[1] * (SD / 2 - 0.07)); });
    mesh(sg, rbox(SW - 0.1, SH - 0.12, 0.02, 0.004), 'darkInside', 0, SH / 2 + 0.06, -SD / 2 + 0.005);
    mesh(sg, rbox(SW - 0.14, 0.02, SD - 0.12, 0.004), 'steel', 0, SH / 2 + 0.06, 0.0);
    // what is in it: one fruitcake in a tin, and a small white card
    var tin = grp(sg, 'fruitcake', -0.08, SH / 2 + 0.07, 0.0); OFF.tin = tin;
    mesh(tin, cyl(0.12, 0.12, 0.09, 24), std('tinTartan', { color: 0x9a1c1c, roughness: 0.35, metalness: 0.5 }, 'dented', { ns: 0.2 }), 0, 0.045, 0);
    mesh(tin, cyl(0.123, 0.123, 0.025, 24), 'brass', 0, 0.085, 0);
    mesh(sg, rbox(0.1, 0.003, 0.07, 0.001), 'whitePaint', 0.17, SH / 2 + 0.072, -0.05, 0, 0.3, 0);
    var door = grp(sg, 'safe door', -SW / 2 + 0.02, 0, -SD / 2 - 0.005); OFF.door = door; door.userData.live = true;
    mesh(door, rbox(SW - 0.04, SH - 0.06, 0.07, 0.02, 2), 'safeGreen', SW / 2 - 0.02, SH / 2 + 0.06, -0.03);
    mesh(door, cyl(0.075, 0.08, 0.03, 32), 'brass', SW / 2 - 0.02, SH / 2 + 0.2, -0.075, Math.PI / 2);
    mesh(door, cyl(0.05, 0.05, 0.03, 24), 'blackIron', SW / 2 - 0.02, SH / 2 + 0.2, -0.09, Math.PI / 2);
    decal(door, 0.15, 0.15, function (gg, W, H) { gg.clearRect(0, 0, W, H); gg.strokeStyle = '#2a1a06'; gg.fillStyle = '#2a1a06'; gg.translate(W / 2, H / 2); for (var i = 0; i < 50; i++) { var a = i / 50 * Math.PI * 2; gg.lineWidth = i % 5 ? 1 : 2.5; gg.beginPath(); gg.moveTo(Math.cos(a) * W * 0.4, Math.sin(a) * W * 0.4); gg.lineTo(Math.cos(a) * W * (i % 5 ? 0.45 : 0.48), Math.sin(a) * W * (i % 5 ? 0.45 : 0.48)); gg.stroke(); } }, SW / 2 - 0.02, SH / 2 + 0.2, -0.0915, 0, Math.PI, 0, { res: 128 });
    mesh(door, cyl(0.012, 0.012, 0.08, 10), 'chrome', SW / 2 - 0.02, SH / 2 - 0.02, -0.1, Math.PI / 2);
    [0, 1, 2].forEach(function (i) { mesh(door, cyl(0.009, 0.009, 0.16, 8), 'chrome', SW / 2 - 0.02 + Math.cos(i * 2.09) * 0.07, SH / 2 - 0.02 + Math.sin(i * 2.09) * 0.07, -0.14, 0, 0, i * 2.09 + Math.PI / 2); });
    [0.25, 0.75].forEach(function (f) { mesh(door, cyl(0.022, 0.022, 0.12, 12), 'blackIron', 0, 0.06 + SH * f, -0.035); });
    decal(door, 0.6, 0.24, function (gg, W, H) { gg.clearRect(0, 0, W, H); gg.strokeStyle = '#d8b050'; gg.lineWidth = 3; gg.strokeRect(6, 6, W - 12, H - 12); gg.strokeRect(12, 12, W - 24, H - 24); gg.fillStyle = '#e8c060'; fitText(gg, 'PEMBERTON & CO.', W / 2, H * 0.38, W * 0.8, H * 0.26, FONT_DECO, 'bold'); fitText(gg, 'FIRE & BURGLAR PROOF', W / 2, H * 0.68, W * 0.7, H * 0.14, FONT_SERIF, 'bold'); }, SW / 2 - 0.02, SH - 0.06, -0.0665, 0, Math.PI, 0, { res: 240 });
    bake(door);
    // the banker's lamp on the floor beside it (carried out of the office for the scene; it is there all night, unseen till then)
    var lp = grp(g, "banker's lamp", 0.4, 0, WT + 0.2, -0.75); OFF.lamp = lp;
    mesh(lp, lathe('bankBase', [[0, 0], [0.09, 0], [0.09, 0.015], [0.06, 0.03], [0.02, 0.04], [0, 0.04]], 20), 'brass');
    mesh(lp, cyl(0.008, 0.008, 0.32, 8), 'brass', 0, 0.2, 0);
    var shade = lathe('bankShade', [[0.0, 0.07], [0.04, 0.07], [0.12, 0.02], [0.13, 0.0], [0.12, -0.005], [0, 0.04]], 24);
    var shadeM = std('bankShade', { color: 0x0e5a2a, roughness: 0.12, metalness: 0.1, emissive: 0x000000, envMapIntensity: 1.2 });
    var sh = mesh(lp, shade, shadeM, 0, 0.34, 0); sh.scale.set(1, 1, 0.5);
    var bulbM = lensMat(0xffd8a0); var bulb = mesh(lp, sph(0.03, 10, 8), bulbM, 0, 0.33, 0); bulb.scale.set(2.5, 0.6, 0.8); bulb.userData.lamp = true;
    var sglow = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: glowTex(), color: 0xffd8a0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })));
    sglow.scale.setScalar(0.55); sglow.position.set(0, 0.3, 0); sglow.userData.lamp = true; lp.add(sglow);
    OFF.lampE = lamp('safeLamp', { color: 0xffd8a0, mats: [bulbM], glows: [sglow], off: 0x302a20, extra: function (k) { shadeM.emissive.setRGB(0.02 * k, 0.18 * k, 0.06 * k); } });
    // the door: walnut below, frosted glass above lettered in gold leaf, hinged on its stage-left jamb, opening onstage
    var ds = grp(SET, 'office door', OFFICE.x - OFFICE.w / 2, 0, BW + 0.02); OFF.leaf = ds; ds.userData.live = true;
    var LW = OFFICE.w - 0.02, LH = OFFICE.h - 0.01;
    mesh(ds, rbox(0.1, LH, 0.045, 0.008), 'walnut', 0.05, LH / 2, 0); mesh(ds, rbox(0.1, LH, 0.045, 0.008), 'walnut', LW - 0.05, LH / 2, 0);
    mesh(ds, rbox(LW, 0.2, 0.045, 0.008), 'walnut', LW / 2, 0.1, 0); mesh(ds, rbox(LW, 0.12, 0.045, 0.008), 'walnut', LW / 2, 0.98, 0); mesh(ds, rbox(LW, 0.12, 0.045, 0.008), 'walnut', LW / 2, LH - 0.06, 0);
    mesh(ds, rbox(LW - 0.2, 0.72, 0.03, 0.006), 'walnutDark', LW / 2, 0.56, 0);
    mesh(ds, rbox(LW - 0.3, 0.56, 0.035, 0.01), 'walnut', LW / 2, 0.56, 0.0);
    var frost = (function () {
      var c = cnv(512, 640), x = c.getContext('2d');
      x.fillStyle = 'rgba(222,228,222,0.86)'; x.fillRect(0, 0, 512, 640);
      for (var i = 0; i < 6000; i++) { x.fillStyle = 'rgba(255,255,255,' + rr(0.02, 0.1) + ')'; x.fillRect(rr(0, 512), rr(0, 640), 2, 2); }
      x.save(); x.translate(256, 190 + 330);
      var txt = 'MR. PEMBERTON III', R = 330;
      x.font = 'bold 62px ' + FONT_DECO; x.textAlign = 'center'; x.textBaseline = 'middle';
      var total = x.measureText(txt).width, ang = total / R, a0 = -Math.PI / 2 - ang / 2;
      for (var ch = 0, acc = 0; ch < txt.length; ch++) {
        var cw = x.measureText(txt[ch]).width, a = a0 + (acc + cw / 2) / R; acc += cw;
        x.save(); x.rotate(a + Math.PI / 2); x.translate(0, -R);
        x.lineWidth = 7; x.strokeStyle = '#1a1206'; x.strokeText(txt[ch], 0, 0);
        var gr = x.createLinearGradient(0, -22, 0, 22); gr.addColorStop(0, '#f6dc8a'); gr.addColorStop(0.5, '#b8862e'); gr.addColorStop(1, '#f0cc70'); x.fillStyle = gr; x.fillText(txt[ch], 0, 0); x.restore();
      }
      x.restore();
      x.font = 'bold 58px ' + FONT_DECO; x.textAlign = 'center'; x.lineWidth = 7; x.strokeStyle = '#1a1206'; x.strokeText('\u00b7 PRIVATE \u00b7', 256, 370);
      var gr2 = x.createLinearGradient(0, 340, 0, 400); gr2.addColorStop(0, '#f6dc8a'); gr2.addColorStop(0.5, '#b8862e'); gr2.addColorStop(1, '#f0cc70'); x.fillStyle = gr2; x.fillText('\u00b7 PRIVATE \u00b7', 256, 370);
      x.strokeStyle = 'rgba(184,134,46,0.9)'; x.lineWidth = 3; x.strokeRect(24, 24, 464, 592);
      return ctex(c, true);
    })();
    OFF.glassM = std('officeGlass', { map: frost, transparent: true, opacity: 0.92, roughness: 0.35, envMapIntensity: 0.7, emissive: 0xffd8a0, emissiveMap: frost, emissiveIntensity: 0, side: THREE.DoubleSide });
    OFF.glassM.forceSinglePass = true;
    var glass = mesh(ds, plane(LW - 0.2, LH - 1.16), OFF.glassM, LW / 2, (1.04 + LH - 0.12) / 2, 0.0, 0, Math.PI, 0); glass.renderOrder = 3;
    mesh(ds, sph(0.035, 12, 8), 'brass', LW - 0.12, 1.0, -0.05); mesh(ds, rbox(0.04, 0.16, 0.012, 0.004), 'brass', LW - 0.12, 1.0, -0.03);
    bake(ds);
    // the casing round the opening (moulded walnut), a keyhole plate on the wall
    var cs = grp(SET, 'office casing', OFFICE.x, 0, BW - 0.005);
    [-1, 1].forEach(function (k) { mesh(cs, rbox(0.12, OFFICE.h + 0.12, 0.04, 0.012), 'walnut', k * (OFFICE.w / 2 + 0.06), (OFFICE.h + 0.12) / 2, -0.01); mesh(cs, rbox(0.16, 0.22, 0.06, 0.012), 'walnut', k * (OFFICE.w / 2 + 0.06), 0.11, -0.015); });
    mesh(cs, rbox(OFFICE.w + 0.36, 0.14, 0.06, 0.012), 'walnut', 0, OFFICE.h + 0.12, -0.015);
    mesh(cs, moulding('caseCap', [[0, 0], [0.04, 0.0], [0.06, 0.03], [0.04, 0.05], [0, 0.06]], OFFICE.w + 0.44), 'walnut', 0, OFFICE.h + 0.19, -0.04, 0, Math.PI, 0);
    bake(cs);
  })();
  function poseOffice() { OFF.leaf.rotation.y = smooth(api.values.officeDoor || 0) * 95 * DEG; OFF.door.rotation.y = smooth(api.values.safeDoor || 0) * 112 * DEG; }

  /* ================================================================ THE ELEVATOR (up right): brass doors, the floor dial, the bulb */
  var LIFTP = { floor: 4, k: 0 };
  (function () {
    var g = grp(SET, 'elevator', LIFT.x, 0, BW);
    // the car behind (lit when the doors open)
    var cw = 1.3, cd = 1.0, ch = 2.4;
    mesh(g, rbox(cw, 0.03, cd, 0.004), 'walnutDark', 0, 0.015, WT + cd / 2);
    mesh(g, rbox(cw, ch, 0.03, 0.004), 'walnut', 0, ch / 2, WT + cd);
    [-1, 1].forEach(function (k) { mesh(g, rbox(0.03, ch, cd, 0.004), 'walnut', k * cw / 2, ch / 2, WT + cd / 2); mesh(g, cyl(0.018, 0.018, cd - 0.1, 10), 'brass', k * (cw / 2 - 0.06), 0.95, WT + cd / 2, Math.PI / 2); });
    mesh(g, cyl(0.018, 0.018, cw - 0.12, 10), 'brass', 0, 0.95, WT + cd - 0.06, 0, 0, Math.PI / 2);
    for (var p = 0; p < 3; p++) mesh(g, rbox(0.36, 1.2, 0.01, 0.004), 'walnutDark', -0.42 + p * 0.42, 1.5, WT + cd - 0.02);
    LIFTP.carLight = lensMat(0xffe0b0);
    mesh(g, plane(cw - 0.1, cd - 0.1), LIFTP.carLight, 0, ch - 0.01, WT + cd / 2, Math.PI / 2);
    mesh(g, rbox(cw, 0.03, cd, 0.004), 'brassAged', 0, ch + 0.015, WT + cd / 2);
    // the doors: two brass leaves with an engraved sunburst, sliding into the wall
    var dtex = (function () {
      var c = cnv(256, 512), x = c.getContext('2d'); x.fillStyle = '#808080'; x.fillRect(0, 0, 256, 512);
      x.strokeStyle = '#c0c0c0'; x.lineWidth = 4; x.strokeRect(14, 14, 228, 484); x.strokeStyle = '#505050'; x.strokeRect(22, 22, 212, 468);
      for (var i = 0; i < 15; i++) { var a = Math.PI * (0.5 + i / 14 * 0.5); x.strokeStyle = i % 2 ? '#a8a8a8' : '#585858'; x.lineWidth = 3; x.beginPath(); x.moveTo(244, 300); x.lineTo(244 + Math.cos(a) * 240, 300 - Math.sin(a) * 240); x.stroke(); }
      for (var j = 0; j < 6; j++) { x.strokeStyle = '#b0b0b0'; x.lineWidth = 3; x.beginPath(); x.moveTo(30, 360 + j * 22); x.lineTo(128, 330 + j * 22); x.lineTo(226, 360 + j * 22); x.stroke(); }
      return c;
    })();
    var dmat = std('liftDoor', { color: 0xd8ac5c, metalness: 1, roughness: 0.28, normalMap: normalFrom(dtex, 3), normalScale: new THREE.Vector2(0.9, 0.9), envMapIntensity: 1.1 });
    LIFTP.leaves = [];
    [-1, 1].forEach(function (k) {
      var l = grp(g, 'lift leaf', k * LIFT.w / 4, 0, 0.075); l.userData.live = true;
      var lg = rbox(LIFT.w / 2 - 0.005, LIFT.h - 0.01, 0.03, 0.006).clone(); keep(lg);
      var uv = lg.attributes.uv, Pp = lg.attributes.position; for (var q = 0; q < uv.count; q++) uv.setXY(q, (Pp.getX(q) * k) / (LIFT.w / 2) + 0.5, Pp.getY(q) / LIFT.h + 0.5);
      mesh(l, lg, dmat, 0, LIFT.h / 2, 0);
      LIFTP.leaves.push({ g: l, k: k });
    });
    // the frame: stepped brass architrave, a header with the store's name, the dial, the bulb
    var fr = grp(g, 'lift frame', 0, 0, -0.005);
    [-1, 1].forEach(function (k) { mesh(fr, rbox(0.1, LIFT.h + 0.1, 0.06, 0.01), 'brass', k * (LIFT.w / 2 + 0.05), (LIFT.h + 0.1) / 2, -0.01); mesh(fr, rbox(0.05, LIFT.h + 0.15, 0.08, 0.01), 'brassAged', k * (LIFT.w / 2 + 0.125), (LIFT.h + 0.15) / 2, -0.015); });
    mesh(fr, rbox(LIFT.w + 0.3, 0.3, 0.06, 0.012), 'brass', 0, LIFT.h + 0.2, -0.01);
    decal(fr, LIFT.w + 0.1, 0.18, function (gg, W, H) { gg.clearRect(0, 0, W, H); gg.fillStyle = '#2a1a06'; fitText(gg, 'P E M B E R T O N \u2019 S', W / 2, H / 2, W * 0.9, H * 0.6, FONT_DECO, 'bold'); }, 0, LIFT.h + 0.2, -0.0415, 0, Math.PI, 0, { res: 300, rough: 0.3, metal: 0.8 });
    var dial = grp(fr, 'floor dial', 0, LIFT.h + 0.55, -0.02);
    var arc = new THREE.Shape(); arc.absarc(0, 0, 0.27, 0, Math.PI, false); arc.lineTo(-0.27, -0.02); arc.lineTo(0.27, -0.02);
    mesh(dial, extrude('dialPlate', arc, 0.04, 0.008, 24), 'brass', 0, 0, 0);
    decal(dial, 0.5, 0.25, function (gg, W, H) {
      gg.clearRect(0, 0, W, H); gg.fillStyle = '#f2e8cc'; gg.beginPath(); gg.arc(W / 2, H, W * 0.46, Math.PI, 0); gg.fill();
      gg.fillStyle = '#1a1206'; gg.font = 'bold ' + Math.round(H * 0.2) + 'px Georgia'; gg.textAlign = 'center'; gg.textBaseline = 'middle';
      ['L', '1', '2', '3', '4'].forEach(function (t, i) { var a = Math.PI - (0.3 + i / 4 * (Math.PI - 0.6)); gg.fillText(t, W / 2 + Math.cos(a) * W * 0.36, H - Math.sin(a) * W * 0.36); });
      gg.strokeStyle = '#1a1206'; gg.lineWidth = 2; gg.beginPath(); gg.arc(W / 2, H, W * 0.45, Math.PI, 0); gg.stroke();
    }, 0, 0.12, -0.0215, 0, Math.PI, 0, { res: 200 });
    var nd = grp(dial, 'needle', 0, 0.0, -0.03); nd.userData.live = true; LIFTP.needle = nd;
    mesh(nd, rbox(0.012, 0.2, 0.006, 0.002), 'blackIron', 0, 0.1, 0); mesh(nd, cyl(0.022, 0.022, 0.012, 16), 'brass', 0, 0, 0, Math.PI / 2);
    // the bulb: a glass dome that is red or green
    var bm = lensMat(0xff2010); LIFTP.bulbM = bm;
    mesh(fr, cyl(0.06, 0.07, 0.03, 16), 'brass', 0, LIFT.h + 0.92, -0.03, Math.PI / 2);
    var dome = mesh(fr, sph(0.055, 16, 10), bm, 0, LIFT.h + 0.92, -0.05); dome.userData.lamp = true;
    var bg = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: glowTex(), color: 0xff2010, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })));
    bg.scale.setScalar(0.5); bg.position.set(0, LIFT.h + 0.92, -0.08); bg.userData.lamp = true; fr.add(bg);
    LIFTP.bulb = lamp('liftBulb', { color: 0xff2010, mats: [bm], glows: [bg], off: 0x401010 });
    LIFTP.car = lamp('liftCar', { color: 0xffe0b0, mats: [LIFTP.carLight], off: 0x101010 });
    // the call buttons and the time lock's brass plate (Marge reads it), on the wall to stage right of the doors
    var cp = grp(SET, 'call panel', LIFT.x + LIFT.w / 2 + 0.3, 0, BW - 0.012);
    mesh(cp, rbox(0.12, 0.26, 0.015, 0.004), 'brass', 0, 1.1, 0);
    mesh(cp, cyl(0.022, 0.022, 0.02, 14), 'whitePaint', 0, 1.15, -0.01, Math.PI / 2); mesh(cp, cyl(0.022, 0.022, 0.02, 14), 'whitePaint', 0, 1.05, -0.01, Math.PI / 2);
    mesh(cp, rbox(0.22, 0.15, 0.01, 0.003), 'brass', 0, 1.45, 0);
    decal(cp, 0.2, 0.13, function (gg, W, H) { gg.clearRect(0, 0, W, H); gg.fillStyle = '#2a1a06'; fitText(gg, 'PEMBERTON', W / 2, H * 0.2, W * 0.8, H * 0.16, FONT_SERIF, 'bold'); fitText(gg, 'PATENT TIME LOCK', W / 2, H * 0.4, W * 0.9, H * 0.14, FONT_SERIF, 'bold'); gg.font = Math.round(H * 0.07) + 'px Georgia'; gg.textAlign = 'center'; ['All doors, shutters and elevators are', 'sealed at closing and released at seven', "o'clock in the morning. For the", 'protection of our stock.  1911'].forEach(function (l, i) { gg.fillText(l, W / 2, H * (0.58 + i * 0.1)); }); }, 0, 1.45, -0.0055, 0, Math.PI, 0, { res: 220, rough: 0.35, metal: 0.7 });
    // the key hook board under it
    mesh(cp, rbox(0.18, 0.1, 0.02, 0.006), 'walnut', 0, 1.72, 0);
    for (var kh = 0; kh < 3; kh++) mesh(cp, tube([[-0.05 + kh * 0.05, 1.72, -0.01], [-0.05 + kh * 0.05, 1.71, -0.05], [-0.05 + kh * 0.05, 1.735, -0.06]], 0.004, 4, 8), 'brass');
    bake(cp); bake(fr);
  })();
  function poseLift() {
    var k = smooth(api.values.elevator || 0);
    LIFTP.leaves.forEach(function (l) { l.g.position.x = l.k * (LIFT.w / 4 + k * (LIFT.w / 2 - 0.04)); });
    var f = LIFTP.floor, fl = typeof f === 'string' ? (f.toUpperCase() === 'L' ? 0 : +f) : f;
    fl = Math.max(0, Math.min(4, fl || 0));
    LIFTP.needle.rotation.z = -(Math.PI / 2 - (0.3 + fl / 4 * (Math.PI - 0.6)));
    LIFTP.car.set(0.2 + 0.8 * k);
  }

  /* ================================================================ THE TIME CLOCK, THE CARD RACKS (stage-right wall, upstage) */
  (function () {
    var z = 4.92, g = grp(SET, 'time clock', wallX(z) - 0.02, 0, z, -Math.PI / 2 - RAKE);
    mesh(g, rbox(0.34, 0.5, 0.22, 0.03, 2), 'creamEnamel', 0, 1.4, 0.11);
    mesh(g, cyl(0.12, 0.12, 0.02, 32), 'whitePaint', 0, 1.53, 0.225, Math.PI / 2);
    mesh(g, torus(0.12, 0.012, 8, 32), 'chrome', 0, 1.53, 0.232);
    decal(g, 0.22, 0.22, function (gg, W, H) { gg.clearRect(0, 0, W, H); gg.translate(W / 2, H / 2); gg.fillStyle = '#1a1a1a'; gg.font = 'bold ' + Math.round(W * 0.09) + 'px Georgia'; gg.textAlign = 'center'; gg.textBaseline = 'middle'; for (var i = 1; i <= 12; i++) { var a = i / 12 * Math.PI * 2 - Math.PI / 2; gg.fillText(String(i), Math.cos(a) * W * 0.38, Math.sin(a) * W * 0.38); } }, 0, 1.53, 0.236, 0, 0, 0, { res: 160 });
    var hands = grp(g, 'clock hands', 0, 1.53, 0.24); hands.userData.live = true; TC.hands = hands;
    TC.hour = mesh(hands, rbox(0.012, 0.06, 0.004, 0.001), 'blackIron', 0, 0.03, 0); TC.min = mesh(hands, rbox(0.008, 0.09, 0.004, 0.001), 'blackIron', 0, 0.045, 0.004);
    TC.hour.geometry = TC.hour.geometry.clone(); keep(TC.hour.geometry); TC.hour.geometry.translate(0, 0.03, 0); TC.hour.position.y = 0;
    TC.min.geometry = TC.min.geometry.clone(); keep(TC.min.geometry); TC.min.geometry.translate(0, 0.045, 0); TC.min.position.y = 0;
    mesh(g, rbox(0.2, 0.03, 0.04, 0.01), 'blackIron', 0, 1.27, 0.24);
    mesh(g, rbox(0.04, 0.12, 0.04, 0.01), 'chrome', 0.13, 1.36, 0.24);
    decal(g, 0.22, 0.05, function (gg, W, H) { gg.fillStyle = '#2a2a2a'; gg.fillRect(0, 0, W, H); gg.fillStyle = '#e8d8a0'; fitText(gg, 'TIME RECORDER', W / 2, H / 2, W * 0.9, H * 0.7, FONT_SANS, 'bold'); }, 0, 1.22, 0.223, 0, 0, 0, { opaque: true });
    [-1, 1].forEach(function (k) {                                  // card racks either side: IN and OUT, cards in slots
      var r = grp(g, 'card rack', k * 0.36, 1.35, 0.03);
      mesh(r, rbox(0.24, 0.62, 0.04, 0.006), 'walnut', 0, 0, 0.0);
      for (var s = 0; s < 10; s++) { mesh(r, rbox(0.22, 0.008, 0.05, 0.002), 'brassAged', 0, -0.28 + s * 0.06, 0.03); if (rnd() < 0.8) mesh(r, rbox(0.075, 0.1, 0.004, 0.001), 'whitePaint', rr(-0.06, 0.06), -0.25 + s * 0.06, 0.05, -0.12, 0, rr(-0.05, 0.05)); }
      decal(r, 0.14, 0.05, function (gg, W, H) { gg.fillStyle = '#1a1206'; gg.fillRect(0, 0, W, H); gg.fillStyle = '#e8c060'; fitText(gg, k < 0 ? 'IN' : 'OUT', W / 2, H / 2, W * 0.8, H * 0.7, FONT_SANS, 'bold'); }, 0, 0.35, 0.022, 0, 0, 0, { opaque: true });
    });
    bake(g);
  })();

  /* ================================================================ THE STAIRWELL DOOR (stage-left wall) and its EXIT sign */
  (function () {
    var z0 = 3.10, z1 = 4.05, zc = (z0 + z1) / 2, g = grp(SET, 'stair door', -wallX(zc) + 0.02, 0, zc, Math.PI / 2 + RAKE);
    var W = z1 - z0 - 0.04, H = 2.16;
    mesh(g, rbox(W, H, 0.05, 0.008), std('doorGrey', { color: 0x6a7068, roughness: 0.45, metalness: 0.4 }, 'dented', { ew: 'metal', ns: 0.4 }), 0, H / 2, 0.0);
    mesh(g, rbox(0.3, 0.42, 0.02, 0.006), std('wiredGlass', { color: 0x9aa8a0, roughness: 0.15, metalness: 0.2, envMapIntensity: 1.2 }), 0, 1.55, 0.02);
    decal(g, 0.28, 0.4, function (gg, W2, H2) { gg.clearRect(0, 0, W2, H2); gg.strokeStyle = 'rgba(40,40,40,0.7)'; gg.lineWidth = 1; for (var i = 0; i < W2 + H2; i += 10) { gg.beginPath(); gg.moveTo(i, 0); gg.lineTo(i - H2, H2); gg.stroke(); gg.beginPath(); gg.moveTo(i - H2, 0); gg.lineTo(i, H2); gg.stroke(); } gg.fillStyle = 'rgba(20,20,20,0.9)'; fitText(gg, 'STAIRS', W2 / 2, H2 * 0.5, W2 * 0.8, H2 * 0.16, FONT_SANS, 'bold'); }, 0, 1.55, 0.032, 0, 0, 0, { res: 160 });
    mesh(g, rbox(W - 0.2, 0.05, 0.06, 0.02), 'chrome', 0, 1.0, 0.06);
    [-1, 1].forEach(function (k) { mesh(g, rbox(0.04, 0.1, 0.06, 0.01), 'chrome', k * (W / 2 - 0.1), 1.0, 0.04); mesh(g, rbox(0.1, H + 0.1, 0.04, 0.01), 'walnut', k * (W / 2 + 0.05), (H + 0.1) / 2, 0.0); });
    mesh(g, rbox(W + 0.2, 0.1, 0.04, 0.01), 'walnut', 0, H + 0.05, 0.0);
    mesh(g, rbox(0.4, 0.16, 0.1, 0.01), 'blackIron', 0, H + 0.3, 0.06);
    var em = lensMat(0xff2a18); var face = mesh(g, plane(0.34, 0.11), em, 0, H + 0.3, 0.112); face.userData.lamp = true;
    decal(g, 0.34, 0.11, function (gg, W2, H2) { gg.clearRect(0, 0, W2, H2); gg.fillStyle = '#fff0e0'; fitText(gg, 'EXIT', W2 / 2, H2 / 2, W2 * 0.7, H2 * 0.8, FONT_SANS, 'bold'); }, 0, H + 0.3, 0.113, 0, 0, 0, { res: 128, emissive: 1.6 });
    var gl = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: glowTex(), color: 0xff3020, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })));
    gl.scale.setScalar(0.7); gl.position.set(0, H + 0.3, 0.16); gl.userData.lamp = true; g.add(gl); gl.userData.op = 0.5;
    lamp('exit', { color: 0xff2a18, mats: [em], glows: [gl], off: 0x401010 });
    bake(g);
  })();

  /* ================================================================ THE PENDANTS (three banks, front to back) and the night lights */
  var PEND = { banks: [0.9, 2.5, 4.05], xs: [-1.9, 0, 1.9], y: 3.85, mats: [], glows: [[], [], []] };
  (function () {
    var globe = lathe('globe', [[0.0, -0.17], [0.08, -0.165], [0.15, -0.11], [0.175, -0.02], [0.16, 0.07], [0.1, 0.13], [0.07, 0.145], [0.07, 0.16], [0, 0.16]], 16);
    var fitter = lathe('fitter', [[0, 0.0], [0.08, 0.0], [0.085, 0.03], [0.05, 0.08], [0.02, 0.1], [0, 0.1]], 12);
    var rose = lathe('rose', [[0, 0], [0.16, 0], [0.15, -0.02], [0.1, -0.05], [0.04, -0.07], [0, -0.07]], 14);
    PEND.banks.forEach(function (z, b) {
      var m = lensMat(0xfff0d8); PEND.mats.push(m);
      PEND.xs.forEach(function (x) {
        var g = grp(SET, 'pendant', x, 0, z);
        mesh(g, rose, 'plaster', 0, CEIL - 0.0, 0);
        mesh(g, cyl(0.008, 0.008, CEIL - PEND.y - 0.25, 8), 'brass', 0, (CEIL + PEND.y + 0.25) / 2, 0);
        mesh(g, fitter, 'brass', 0, PEND.y + 0.15, 0);
        var gm = mesh(g, globe, m, 0, PEND.y, 0); gm.userData.lamp = true;
        var sp = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: glowTex(), color: 0xfff0d8, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })));
        sp.scale.setScalar(1.1); sp.position.set(0, PEND.y, 0); sp.userData.lamp = true; sp.userData.op = 0.55; g.add(sp); PEND.glows[b].push(sp);
      });
    });
    PEND.banks.forEach(function (z, b) { lamp('bank' + (b + 1), { color: 0xfff0d8, mats: [PEND.mats[b]], glows: PEND.glows[b], off: 0x6a665e, base: 0.72 }); });
    // the night lights: caged bulkheads with blue glass, high on the side walls
    var cage = lathe('bulkhead', [[0, 0], [0.075, 0], [0.075, 0.02], [0.06, 0.06], [0, 0.075]], 16);
    var nm = lensMat(0x3050ff), ng = [];
    [-1, 1].forEach(function (s) {
      var z = 1.7, g = grp(SET, 'night light', s * (wallX(z) - 0.01), 3.25, z, s < 0 ? Math.PI / 2 + RAKE : -Math.PI / 2 - RAKE);
      mesh(g, cyl(0.09, 0.09, 0.03, 20), 'brassAged', 0, 0, 0.015, Math.PI / 2); mesh(g, rbox(0.04, 0.12, 0.03, 0.01), 'brassAged', 0, 0.1, 0.015);
      var l = mesh(g, cage, nm, 0, 0, 0.03, Math.PI / 2); l.userData.lamp = true;
      for (var i = 0; i < 4; i++) mesh(g, torus(0.07, 0.004, 4, 14, Math.PI), 'blackIron', 0, 0, 0.035, 0, i * Math.PI / 4, Math.PI / 2);
      var sp = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: glowTex(), color: 0x3050ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })));
      sp.scale.setScalar(0.9); sp.position.set(0, 0, 0.12); sp.userData.lamp = true; g.add(sp); ng.push(sp);
    });
    lamp('night', { color: 0x4060ff, mats: [nm], glows: ng, off: 0x6a7080 });
    lamp('grottoWindows', { color: 0xffc070, mats: [GROTTO_WIN], off: 0x2a2014 });
    lamp('shelves', { color: 0xffb070, mats: [GLOW_SL, GLOW_SR], off: 0x1a140e, extra: function (k, c) { var c2 = SHELF_SR_COL || c; SHELF_WASH_SL.color.copy(c).multiplyScalar(0.9 * k); SHELF_WASH_SR.color.copy(c2).multiplyScalar(0.9 * k); if (SHELF_SR_COL) GLOW_SR.color.copy(c2).multiplyScalar(0.35 + 1.3 * k); } });
    lamp('robots', { color: 0xff5030, mats: [INST.robot.meshes[1].material], off: 0x401a10 });
  })();

  /* ================================================================ WRAPPING PAPER, THE WRAP COUNTER (down right), THE PARCELS */
  var PAPERS = (function () {
    var defs = [
      function (g, W) { g.fillStyle = '#f2ead6'; g.fillRect(0, 0, W, W); for (var i = 0; i < 14; i++) { var x = (i * 71) % W, y = (i * 113) % W; g.fillStyle = '#1e6a36'; [0, 2.1, 4.2].forEach(function (a) { g.beginPath(); g.ellipse(x + Math.cos(a) * 12, y + Math.sin(a) * 12, 13, 6, a, 0, Math.PI * 2); g.fill(); }); g.fillStyle = '#c0141c'; g.beginPath(); g.arc(x, y, 5, 0, Math.PI * 2); g.fill(); } },
      function (g, W) { g.fillStyle = '#1c3a8a'; g.fillRect(0, 0, W, W); g.fillStyle = '#f2d27a'; for (var i = 0; i < 26; i++) { var x = (i * 47) % W, y = (i * 89) % W, r = 7 + (i % 3) * 3; g.beginPath(); for (var p = 0; p < 10; p++) { var a = p / 10 * Math.PI * 2, rr2 = p % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); } g.fill(); } },
      function (g, W) { g.fillStyle = '#f6f2ea'; g.fillRect(0, 0, W, W); g.fillStyle = '#c0141c'; for (var i = -W; i < W * 2; i += 32) { g.save(); g.translate(i, 0); g.transform(1, 0, 0.6, 1, 0, 0); g.fillRect(0, 0, 14, W); g.restore(); } },
      function (g, W) { var gr = g.createLinearGradient(0, 0, W, W); gr.addColorStop(0, '#c8ccd4'); gr.addColorStop(0.5, '#eef0f4'); gr.addColorStop(1, '#b0b4be'); g.fillStyle = gr; g.fillRect(0, 0, W, W); g.strokeStyle = '#ffffff'; g.lineWidth = 2; for (var i = 0; i < 12; i++) { var x = (i * 83) % W, y = (i * 59) % W; for (var a = 0; a < 6; a++) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 14, y + Math.sin(a) * 14); g.stroke(); } } },
      function (g, W) { g.fillStyle = '#c8962e'; g.fillRect(0, 0, W, W); g.strokeStyle = '#f0d070'; g.lineWidth = 3; for (var i = -W; i < W * 2; i += 24) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + W, W); g.stroke(); g.beginPath(); g.moveTo(i, W); g.lineTo(i + W, 0); g.stroke(); } },
      function (g, W) { g.fillStyle = '#1e5a32'; g.fillRect(0, 0, W, W); [['#8a1418', 40, 22], ['#c8b060', 10, 6], ['#0e2a18', 28, 12]].forEach(function (s) { g.fillStyle = s[0]; for (var i = 0; i < W; i += s[1] * 2) { g.globalAlpha = 0.7; g.fillRect(i, 0, s[2], W); g.fillRect(0, i, W, s[2]); } }); g.globalAlpha = 1; },
      function (g, W) { g.fillStyle = '#e88aa0'; g.fillRect(0, 0, W, W); g.fillStyle = '#ffffff'; for (var y = 0; y < W; y += 28) for (var x = (y / 28 % 2) * 14; x < W; x += 28) { g.beginPath(); g.arc(x, y, 6, 0, Math.PI * 2); g.fill(); } },
      function (g, W) { g.fillStyle = '#7a1a2a'; g.fillRect(0, 0, W, W); g.fillStyle = '#e8c060'; for (var i = 0; i < 40; i++) { g.beginPath(); g.arc((i * 61) % W, (i * 97) % W, 3, 0, Math.PI * 2); g.fill(); } g.strokeStyle = 'rgba(232,192,96,0.5)'; g.lineWidth = 2; for (var j = 0; j < W; j += 64) { g.beginPath(); g.moveTo(0, j); g.lineTo(W, j); g.stroke(); } },
    ];
    return defs.map(function (paint, i) { var c = cnv(256, 256); paint(c.getContext('2d'), 256); var t = ctex(c, true, true); t.repeat.set(1 / 0.3, 1 / 0.3); return std('paper' + i, { map: t, roughness: i === 3 || i === 4 ? 0.3 : 0.55, metalness: i === 3 || i === 4 ? 0.55 : 0.0, envMapIntensity: 0.8 }); });
  })();
  // (2026-12-21, the longer evening: "the bear hides the elevator" — the wrap counter, which hid the doors' lower half from the centre
  // seats too, moved down onto the apron inside the train's loop (its stage-left end clear of the lines from the centre block to the
  // elevator), 1.60 long, turned 20° to face the centre of the house. Fitch works it facing the house.)
  var COUNTER = { x: 3.08, z: -0.8, ry: Math.PI + 20 * DEG, L: 1.6, D: 0.62, H: 0.95 }, CX = -0.7;   // (CX: the dressing on top, scaled and mirrored from the 2.3 m counter: the paper rack at the stage-right end)
  (function () {
    var g = grp(SET, 'wrap counter', COUNTER.x, 0, COUNTER.z, COUNTER.ry), L = COUNTER.L, D = COUNTER.D, H = COUNTER.H;
    mesh(g, rbox(L - 0.04, 0.1, D - 0.1, 0.01), 'walnutDark', 0, 0.05, -0.02);
    mesh(g, rbox(L, H - 0.15, D - 0.04, 0.01), 'walnut', 0, 0.1 + (H - 0.15) / 2, 0);
    for (var p = 0; p < 4; p++) {
      var cx = -L / 2 + (p + 0.5) * L / 4;
      mesh(g, rbox(L / 4 - 0.12, H - 0.36, 0.02, 0.008), 'walnutDark', cx, 0.1 + (H - 0.15) / 2, D / 2 - 0.01);
      mesh(g, rbox(L / 4 - 0.18, H - 0.44, 0.025, 0.012), 'walnut', cx, 0.1 + (H - 0.15) / 2, D / 2 - 0.0);
      mesh(g, rbox(0.06, H - 0.15, 0.03, 0.008), 'walnut', -L / 2 + p * L / 4, 0.1 + (H - 0.15) / 2, D / 2 - 0.005);
    }
    mesh(g, moulding('ctrBase', SKIRT, L), 'walnutDark', 0, 0, D / 2 - 0.02, 0, Math.PI, 0);
    mesh(g, rbox(L + 0.06, 0.05, D + 0.04, 0.012, 2), 'walnut', 0, H - 0.025, 0);
    mesh(g, cyl(0.009, 0.009, L + 0.06, 10), 'brass', 0, H - 0.025, D / 2 + 0.022, 0, 0, Math.PI / 2);
    // the paper rack at the back: three big rolls on brass rods between brass uprights; a sheet pulled out over the top
    [0.05, 1.0].forEach(function (x) { mesh(g, rbox(0.03, 0.46, 0.06, 0.01), 'brass', x * CX, H + 0.23, -D / 2 + 0.06); });
    [0, 1, 2].forEach(function (r) {
      var y = H + 0.08 + r * 0.13;
      mesh(g, cyl(0.007, 0.007, 0.98 * -CX, 8), 'brass', 0.525 * CX, y, -D / 2 + 0.06, 0, 0, Math.PI / 2);
      var roll = mesh(g, cyl(0.055, 0.055, 0.9 * -CX, 24), PAPERS[[0, 2, 1][r]], 0.525 * CX, y, -D / 2 + 0.06, 0, 0, Math.PI / 2);
    });
    mesh(g, rbox(0.92 * -CX, 0.004, 0.46, 0.001), PAPERS[0], 0.525 * CX, H + 0.003, -0.02);
    mesh(g, rbox(0.94 * -CX, 0.012, 0.02, 0.004), 'brass', 0.525 * CX, H + 0.04, -D / 2 + 0.14);
    // the ribbon tree: eight spools on brass arms, ribbons hanging over the front
    var rt = grp(g, 'ribbon tree', -0.95 * CX, H, -0.05);
    mesh(rt, cyl(0.06, 0.07, 0.02, 16), 'brass', 0, 0.01, 0); mesh(rt, cyl(0.01, 0.01, 0.5, 8), 'brass', 0, 0.25, 0);
    var rc = ['satinRed', 'satinGreen', 'paper4', 'paper3', 'paper1', 'paper6', 'satinRed', 'paper5'];
    [0.22, 0.4].forEach(function (y, row) {
      mesh(rt, cyl(0.006, 0.006, 0.34, 8), 'brass', 0, y, 0, 0, 0, Math.PI / 2);
      for (var s = 0; s < 4; s++) {
        var x = -0.13 + s * 0.087, m = rc[row * 4 + s];
        mesh(rt, cyl(0.04, 0.04, 0.03, 18), m, x, y, 0, 0, 0, Math.PI / 2);
        mesh(rt, cyl(0.046, 0.046, 0.004, 18), 'cherry', x - 0.017, y, 0, 0, 0, Math.PI / 2); mesh(rt, cyl(0.046, 0.046, 0.004, 18), 'cherry', x + 0.017, y, 0, 0, 0, Math.PI / 2);
        if ((row + s) % 2 === 0) mesh(rt, tube([[x, y - 0.04, 0.02], [x, y - 0.1, 0.08], [x + 0.01, y - 0.18, 0.14 + 0.05 * row], [x + 0.02, -0.0 + 0.004, 0.2 + 0.05 * row]], 0.004, 4, 16), m).scale.set(1, 1, 1);
      }
    });
    // the brass tape dispenser (weighted, with its snail-curve side), scissors, a card, flat boxes, one wrapped box
    var td = grp(g, 'tape dispenser', -0.42 * CX, H, 0.02, 0.4);
    var snail = new THREE.Shape(); snail.moveTo(-0.1, 0); snail.lineTo(0.1, 0); snail.lineTo(0.1, 0.03); snail.bezierCurveTo(0.1, 0.1, 0.02, 0.12, -0.03, 0.1); snail.bezierCurveTo(-0.08, 0.08, -0.1, 0.05, -0.1, 0); 
    mesh(td, extrude('snail', snail, 0.07, 0.008, 10), 'brass', 0, 0, 0);
    mesh(td, cyl(0.035, 0.035, 0.022, 20), std('tape', { color: 0xd8b060, roughness: 0.2, transparent: true, opacity: 0.85 }), -0.02, 0.07, 0, Math.PI / 2);
    mesh(td, rbox(0.03, 0.01, 0.06, 0.002), 'steel', 0.1, 0.035, 0, 0, 0, -0.5);
    var sc = grp(g, 'scissors', -0.15 * CX, H + 0.004, 0.12, 0.7);
    [-1, 1].forEach(function (k) { mesh(sc, rbox(0.16, 0.003, 0.012, 0.001), 'chrome', 0.04, 0.0, k * 0.004, 0, k * 0.1, 0); mesh(sc, torus(0.018, 0.004, 4, 12), 'blackIron', -0.06, 0.003, k * 0.02, Math.PI / 2); });
    var card = grp(g, 'gift card', -0.68 * CX, H, 0.2, 0.2);
    decal(card, 0.2, 0.13, function (gg, W, Hc) { gg.fillStyle = '#f6efe0'; gg.fillRect(0, 0, W, Hc); gg.strokeStyle = '#b0141c'; gg.lineWidth = 4; gg.strokeRect(4, 4, W - 8, Hc - 8); gg.fillStyle = '#b0141c'; fitText(gg, 'GIFT WRAPPING', W / 2, Hc * 0.38, W * 0.82, Hc * 0.24, FONT_DECO, 'bold'); gg.fillStyle = '#2a2016'; fitText(gg, 'complimentary', W / 2, Hc * 0.7, W * 0.6, Hc * 0.2, FONT_SCRIPT, 'normal'); }, 0, 0.07, 0.0, -0.25, 0, 0, { opaque: true });
    mesh(card, rbox(0.21, 0.14, 0.006, 0.002), 'walnut', 0, 0.07, -0.005, -0.25, 0, 0);
    for (var b = 0; b < 4; b++) mesh(g, rbox(0.34, 0.035, 0.24, 0.004), 'whitePaint', -0.62 * CX, H + 0.018 + b * 0.036, -0.17, 0, rr(-0.08, 0.08), 0);
    mesh(g, rbox(0.24, 0.12, 0.18, 0.004), PAPERS[1], 0.42 * CX, H + 0.065, 0.02, 0, 0.2, 0);
    mesh(g, rbox(0.03, 0.122, 0.182, 0.002), 'satinRed', 0.42 * CX, H + 0.065, 0.02, 0, 0.2, 0);
    blob(g, L + 0.2, D + 0.2, 0, 0, 0, 0, 0.6);
    bake(g); COUNTER.group = g;
  })();
  // the morning's parcels: dozens, each in its own paper with ribbon and a bow; parcels(k) brings them one by one
  var PARCELS = { list: [], k: 0 };
  (function () {
    var spots = [];
    var cg = COUNTER.group; cg.updateMatrix();
    for (var i = 0; i < 16; i++) { var col = i % 8, layer = Math.floor(i / 8); spots.push({ m: cg.matrix, x: (-0.92 + col * 0.24 + layer * 0.1) * -CX, y: COUNTER.H + layer * 0.14, z: 0.12 - layer * 0.12, s: [rr(0.16, 0.24), rr(0.09, 0.14), rr(0.14, 0.22)] }); }
    for (i = 0; i < 9; i++) { var r = i < 5 ? 0 : 1; spots.push({ m: cg.matrix, x: 1.15 - (r ? 0.1 : 0), y: r * 0.22 + (i % 5 > 2 ? 0 : 0), z: -0.55 + (i % 5) * 0.22 - r * 0.3, s: [rr(0.28, 0.42), rr(0.16, 0.24), rr(0.24, 0.36)], floor: true }); }
    for (i = 0; i < 16; i++) { var a = 0.5 + i / 16 * Math.PI * 1.6, rad = 0.75 + (i % 2) * 0.22; spots.push({ m: null, x: TREE.x + Math.cos(a) * rad, y: GROTTO.top, z: TREE.z - Math.abs(Math.sin(a)) * rad * 0.9, ry: rr(0, 3), s: [rr(0.2, 0.4), rr(0.12, 0.3), rr(0.18, 0.34)] }); }
    for (i = 0; i < 6; i++) spots.push({ m: null, x: 3.45 + (i % 2) * 0.12, y: Math.floor(i / 2) * 0.2, z: 4.55 - (i % 2) * 0.25, ry: rr(-0.3, 0.3), s: [rr(0.3, 0.4), 0.2, rr(0.26, 0.34)] });
    var ribbonGeo = mergeInto([{ g: rbox(1.02, 1.02, 0.1, 0), m: M4(0, 0.5, 0) }, { g: rbox(0.1, 1.025, 1.02, 0), m: M4(0, 0.5, 0) }]);
    var octa = cached('octa', function () { return new THREE.OctahedronGeometry(0.5, 0); });
    var bowGeo = mergeInto([{ g: octa, m: M4(-0.38, 0.22, 0, 0, 0.5, 0.5, 0.9, 0.5, 0.42) }, { g: octa, m: M4(0.38, 0.22, 0, 0, -0.5, -0.5, 0.9, 0.5, 0.42) }, { g: octa, m: M4(0, 0.14, 0, 0, 0.6, 0, 0.36, 0.3, 0.36) }]);
    var boxGeo = mergeInto([{ g: rbox(1, 1, 1, 0.03), m: M4(0, 0.5, 0) }]);
    var per = [[], [], [], [], [], [], [], []], mats = PAPERS;
    spots.forEach(function (s, i) {
      var base = new THREE.Matrix4(); if (s.m) base.copy(s.m);
      base.multiply(M4(s.x, s.y, s.z, 0, s.ry !== undefined ? s.ry : rr(-0.25, 0.25), 0));
      PARCELS.list.push({ base: base, size: s.s, paper: i % 8, t: i / spots.length * 0.92, rib: [0xc0141c, 0xe8c060, 0x1e6a36, 0xf2f2f2, 0x2a4ab0][i % 5], idx: per[i % 8].length });
      per[i % 8].push(PARCELS.list[PARCELS.list.length - 1]);
    });
    PARCELS.box = per.map(function (list, j) { var im = new THREE.InstancedMesh(boxGeo, mats[j], Math.max(1, list.length)); im.name = 'parcels ' + j; im.count = 0; SET.add(im); return im; });
    PARCELS.per = per;
    var ribM = std('ribbon', { color: 0xffffff, roughness: 0.3, envMapIntensity: 0.8 }, 'satin', { ns: 0.5 });
    PARCELS.rib = new THREE.InstancedMesh(ribbonGeo, ribM, PARCELS.list.length); PARCELS.rib.count = 0; SET.add(PARCELS.rib); PARCELS.rib.name = 'parcel ribbons';
    PARCELS.bow = new THREE.InstancedMesh(bowGeo, ribM, PARCELS.list.length); PARCELS.bow.count = 0; SET.add(PARCELS.bow); PARCELS.bow.name = 'parcel bows';
    PARCELS.list.forEach(function (p, i) { var c = new THREE.Color(p.rib); PARCELS.rib.setColorAt(i, c); PARCELS.bow.setColorAt(i, c); });
    // under the tree from the start: four of its own (static)
    [[0.55, 0.0], [-0.6, 0.1], [0.2, -0.65], [-0.3, -0.6]].forEach(function (q, i) { var w = 0.3 - i * 0.03; mesh(SET, rbox(w, w * 0.7, w, 0.01), PAPERS[(i * 3 + 1) % 8], TREE.x + q[0], GROTTO.top + w * 0.35, TREE.z + q[1], 0, i, 0); mesh(SET, rbox(0.04, w * 0.71, w + 0.005, 0.004), 'satinRed', TREE.x + q[0], GROTTO.top + w * 0.35, TREE.z + q[1], 0, i, 0); });
  })();
  function poseParcels(k) {
    var m = new THREE.Matrix4(), s = new THREE.Matrix4(), counts = [0, 0, 0, 0, 0, 0, 0, 0], n = 0;
    PARCELS.list.forEach(function (p, i) {
      var a = smooth((k - p.t) / 0.07), sc = Math.max(0.0005, a);
      if (a <= 0) return;
      m.copy(p.base).multiply(new THREE.Matrix4().makeTranslation(0, (1 - a) * 0.18, 0));
      s.makeScale(p.size[0] * sc, p.size[1] * sc, p.size[2] * sc);
      var mm = m.clone().multiply(s);
      PARCELS.box[p.paper].setMatrixAt(p.idx, mm); counts[p.paper] = Math.max(counts[p.paper], p.idx + 1);
      PARCELS.rib.setMatrixAt(i, mm); n = Math.max(n, i + 1);
      var bs = Math.min(p.size[0], p.size[2]) * 0.45 * sc;
      PARCELS.bow.setMatrixAt(i, m.clone().multiply(new THREE.Matrix4().makeTranslation(0, p.size[1] * sc, 0)).multiply(new THREE.Matrix4().makeScale(bs, bs, bs)));
    });
    PARCELS.box.forEach(function (im, j) { im.count = counts[j]; im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); });
    [PARCELS.rib, PARCELS.bow].forEach(function (im) { im.count = n; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.computeBoundingSphere(); });
  }

  /* ================================================================ THE EASEL SIGN (down right, in front of shelf unit C: moved off the apron 2026-12-21 for the wrap counter) */
  var EASEL = { x: 3.2, z: 2.05 };
  (function () {
    var g = grp(SET, 'easel', EASEL.x, 0, EASEL.z, Math.PI + 0.4); EASEL.group = g;
    [[-0.3, 0.12], [0.3, 0.12]].forEach(function (l) { mesh(g, rbox(0.035, 1.9, 0.03, 0.008), 'cherry', l[0], 0.93, l[1], -0.1, 0, l[0] > 0 ? -0.08 : 0.08); });
    mesh(g, rbox(0.035, 1.8, 0.03, 0.008), 'cherry', 0, 0.86, -0.25, 0.28, 0, 0);
    mesh(g, rbox(0.72, 0.04, 0.07, 0.008), 'cherry', 0, 0.72, 0.13, -0.1, 0, 0);
    mesh(g, rbox(0.66, 0.03, 0.03, 0.008), 'cherry', 0, 1.6, 0.04, -0.1, 0, 0);
    var b = grp(g, 'board', 0, 0.74, 0.12); b.rotation.x = -0.1;
    mesh(b, rbox(0.72, 0.98, 0.025, 0.006), 'walnut', 0, 0.49, -0.01);
    decal(b, 0.68, 0.94, function (gg, W, H) {
      gg.fillStyle = '#f4ead2'; gg.fillRect(0, 0, W, H); grime(gg, W, H, { n: 600, a: 0.04, blots: 8, blotA: 0.05, rgb: '80,60,30' });
      gg.strokeStyle = '#1e5a32'; gg.lineWidth = 8; gg.strokeRect(12, 12, W - 24, H - 24); gg.strokeStyle = '#b0141c'; gg.lineWidth = 3; gg.strokeRect(24, 24, W - 48, H - 48);
      gg.fillStyle = '#b0141c'; fitText(gg, 'LAST DAY', W / 2, H * 0.16, W * 0.8, H * 0.13, FONT_DECO, 'bold');
      gg.fillStyle = '#1a1410'; fitText(gg, 'EVERYTHING', W / 2, H * 0.32, W * 0.78, H * 0.09, FONT_SANS, 'bold'); fitText(gg, 'MUST GO', W / 2, H * 0.43, W * 0.6, H * 0.09, FONT_SANS, 'bold');
      gg.strokeStyle = '#1e5a32'; gg.lineWidth = 2; gg.beginPath(); gg.moveTo(W * 0.25, H * 0.52); gg.lineTo(W * 0.75, H * 0.52); gg.stroke();
      gg.fillStyle = '#1e5a32'; fitText(gg, 'Thank you', W / 2, H * 0.62, W * 0.7, H * 0.1, FONT_SCRIPT, 'normal'); fitText(gg, 'for 84 years', W / 2, H * 0.73, W * 0.75, H * 0.09, FONT_SCRIPT, 'normal');
      gg.fillStyle = '#5a4a30'; fitText(gg, "PEMBERTON'S  \u00b7  EST. 1878", W / 2, H * 0.88, W * 0.7, H * 0.045, FONT_SERIF, 'bold');
      [[W * 0.14, H * 0.9], [W * 0.86, H * 0.9]].forEach(function (p) { gg.fillStyle = '#1e6a36'; [0, 2.1, 4.2].forEach(function (a) { gg.beginPath(); gg.ellipse(p[0] + Math.cos(a) * 14, p[1] + Math.sin(a) * 14, 16, 7, a, 0, Math.PI * 2); gg.fill(); }); gg.fillStyle = '#c0141c'; gg.beginPath(); gg.arc(p[0], p[1], 6, 0, Math.PI * 2); gg.fill(); });
    }, 0, 0.49, 0.004, 0, 0, 0, { opaque: true, res: 360 });
    bake(g);
  })();

  /* ================================================================ THE LIGHT FIELD'S LAMPS AND THE LOOKS */
  var LS = [];                                                       // the 24 slots: { id, pos [x,y,z] stage, dir [x,y,z] | null, cosO, cosI, r0, range, wrap, spec }
  function slot(i, o) { LS[i] = Object.assign({ cosO: -2, cosI: 1, r0: 1, range: 8, wrap: 0.2, spec: 0.5, up: 1 }, o); }
  PEND.banks.forEach(function (z, b) { PEND.xs.forEach(function (x, j) { slot(b * 3 + j, { id: 'pendant' + (b + 1) + '.' + (j + 1), pos: [x, PEND.y - 0.1, z], r0: 1.35, range: 7.5, wrap: 0.3, up: 0.28 }); }); });
  slot(9, { id: 'fohL', pos: [-4.6, 7.2, -10.6], at: [0.4, 1.0, 2.0], cosO: 0.86, cosI: 0.93, r0: 13, range: 26, wrap: 0.1, spec: 0.6 });
  slot(10, { id: 'fohR', pos: [4.6, 7.2, -10.6], at: [-0.4, 1.0, 2.0], cosO: 0.86, cosI: 0.93, r0: 13, range: 26, wrap: 0.1, spec: 0.6 });
  slot(11, { id: 'nightSL', pos: [-3.85, 3.2, 1.7], r0: 1.6, range: 9, wrap: 0.35, up: 0.3 });
  slot(12, { id: 'nightSR', pos: [3.85, 3.2, 1.7], r0: 1.6, range: 9, wrap: 0.35, up: 0.3 });
  slot(13, { id: 'window', pos: [0, 4.6, 7.8], at: [0, 0, 1.2], cosO: 0.55, cosI: 0.82, r0: 6, range: 16, wrap: 0.3, spec: 0.3 });
  slot(14, { id: 'tree', pos: [TREE.x, 1.4, TREE.z - 0.1], r0: 0.9, range: 4.8, wrap: 0.35 });
  slot(15, { id: 'safeLamp', pos: [OFFICE.x + 0.4, 0.3, BW + WT + 0.2], at: [OFFICE.x - 0.05, 0.55, BW + 0.35], cosO: 0.45, cosI: 0.8, r0: 0.9, range: 3.6, wrap: 0.15, spec: 0.8 });
  slot(16, { id: 'edge', pos: [-4.0, 4.2, 3.2], at: [-2.6, 1.2, 4.7], cosO: 0.8, cosI: 0.92, r0: 3, range: 8, wrap: 0.0 });
  slot(17, { id: 'flashlight', pos: [0, 1.5, 0], at: [0, 0, 2], cosO: 0.905, cosI: 0.958, r0: 4.5, range: 14, wrap: 0.0, spec: 1.0 });
  slot(18, { id: 'floorSafe', pos: [FS.x, 0.12, FS.z], dir: [0, 1, 0], cosO: 0.5, cosI: 0.78, r0: 2.2, range: 7, wrap: 0.0, spec: 0.6 });
  slot(19, { id: 'train', pos: [0, 0.6, 0], dir: [0, 0, 1], cosO: 0.82, cosI: 0.95, r0: 1.0, range: 3.4, wrap: 0.0 });
  slot(20, { id: 'aliveSL', pos: [-2.9, 1.7, 2.2], r0: 1.8, range: 6.5, wrap: 0.3 });
  slot(21, { id: 'aliveSR', pos: [3.0, 1.9, 0.1], r0: 1.8, range: 6.5, wrap: 0.3 });   // (over the wrap counter since it moved to the apron: the counter's lamp in 'wrap')
  slot(22, { id: 'grotto', pos: [-0.2, 1.6, 3.4], r0: 1.2, range: 5.5, wrap: 0.3 });
  slot(23, { id: 'special', pos: [-1.2, 7.6, -6.5], at: [MQ.x, 1.0, MQ.z], cosO: 0.975, cosI: 0.99, r0: 10, range: 18, wrap: 0.1 });
  // THE FOLLOW SPOTS (2026-12-21, the polish: "a follow-spot-like special on whoever sings"): five lamps from Theatre 2's booth
  // (stage frame 0, 7.8, −13.5), each aimed by the game at a person (api.follow(i, worldPoint, level, colour)); the cone is sized
  // at the target for a pool about 0.8 m across the floor round one body (soft edged). Not part of any look: the game drives them.
  var FOLLOW_N = 5, FOLLOW_FROM = [0, 7.8, -13.5], FOLLOW_R = 0.85, FOLLOW = [];
  for (var fi = 0; fi < FOLLOW_N; fi++) { slot(24 + fi, { id: 'follow' + (fi + 1), pos: FOLLOW_FROM, at: [0, 0, 2], cosO: 0.998, cosI: 0.9995, r0: 40, range: 40, wrap: 0.15, spec: 0.5 }); FOLLOW.push({ to: null, level: 0, col: 0xfff0dc }); }
  var C = function (h) { return new THREE.Color(h); };
  var WARM = 0xffe0b0, AMBER = 0xffb060, NIGHT_BLUE = 0x3a58ff, MOON = 0x6f8cff;
  // a look: { L: {slot: [colour, intensity]}, sky: {top, mid, low, glow, win, sun}, amb: [skyCol, groundCol], env: [col, k], lamps: {id: level}, toys, chase, steady }
  function base() { return { L: {}, sky: { top: 0x0a1430, mid: 0x1d2d5a, low: 0x3a3e6a, glow: 0x6a5a70, win: 0xffc870, sun: 0 }, amb: [0x000000, 0x000000], env: [0xffffff, 0.15], lamps: { exit: 1 }, cols: {}, toys: 0, glow: 0, chase: 0, steady: 0, shafts: [0x000000, 0] }; }
  var LOOKS = {
    open: function () {
      var o = base();
      for (var i = 0; i < 9; i++) o.L[i] = [WARM, 1.25];
      o.L[9] = [0xffe8c8, 1.05]; o.L[10] = [0xffe0c0, 0.95]; o.L[13] = [MOON, 0.25]; o.L[14] = [AMBER, 0.5]; o.L[22] = [0xffd0a0, 0.25];
      o.amb = [0x4a3a2a, 0x1a120a]; o.env = [0xfff0dc, 1.0];
      o.lamps = { bank1: 1, bank2: 1, bank3: 1, exit: 1, tree: 1, star: 1, grottoWindows: 1, shelves: 0.55, night: 0 };
      o.sky = { top: 0x0a1430, mid: 0x1c2c58, low: 0x463e66, glow: 0x9a7060, win: 0xffc870, sun: 0 };
      o.toys = 0.55; o.steady = 1; return o;
    },
    night: function () {
      var o = base();
      o.L[9] = [0x6a80ff, 0.42]; o.L[10] = [0x7a8cff, 0.38]; o.L[11] = [NIGHT_BLUE, 1.6]; o.L[12] = [NIGHT_BLUE, 1.6]; o.L[13] = [MOON, 1.0]; o.L[14] = [AMBER, 1.1]; o.shafts = [0x6a86ff, 0.35];
      o.amb = [0x18244a, 0x070810]; o.env = [0x5068c0, 0.4];
      o.lamps = { night: 1, exit: 1, tree: 1, star: 0, grottoWindows: 0.55, shelves: 0 };
      o.sky = { top: 0x050a1e, mid: 0x0e1a40, low: 0x2a3058, glow: 0x5a4a62, win: 0xffc070, sun: 0 }; return o;
    },
    lamp: function () {
      var o = base();
      // (2026-12-21, the longer evening: "the safe scene is too dim" — the house front light, the night lights, the tree and the cool
      // edge brought up so the four at the office door read from the back row; the lamp's pool on the safe still the brightest thing)
      o.L[9] = [0x7a88ff, 0.36]; o.L[10] = [0x8a94ff, 0.32]; o.L[11] = [NIGHT_BLUE, 0.8]; o.L[12] = [NIGHT_BLUE, 0.8]; o.L[13] = [MOON, 0.55]; o.L[14] = [AMBER, 0.6]; o.L[15] = [0xffd49a, 6.5]; o.L[16] = [0x5a7cff, 1.6];
      o.amb = [0x141c3a, 0x05060c]; o.env = [0x3a4cb0, 0.32];
      o.lamps = { night: 0.5, exit: 1, tree: 0.6, grottoWindows: 0.3, safeLamp: 1 };
      o.sky = { top: 0x040818, mid: 0x0a1434, low: 0x1e2448, glow: 0x4a3c52, win: 0xffb860, sun: 0 }; return o;
    },
    caught: function () {
      var o = LOOKS.lamp(); o.L[15] = [0xffd49a, 2.6]; o.L[16] = [0x4a70ff, 0.6]; o.L[11] = [NIGHT_BLUE, 0.7]; o.L[12] = [NIGHT_BLUE, 0.7]; o.L[9] = [0x5a70ff, 0.22]; o.L[10] = [0x6a7cff, 0.2]; o.lamps.safeLamp = 0.5; o.lamps.night = 0.5; return o;
    },
    alive: function () {
      var o = base();
      for (var i = 0; i < 9; i++) o.L[i] = [0xffb070, 0.45];
      o.L[9] = [0xff4aa8, 1.35]; o.L[10] = [0x5a6aff, 1.45]; o.L[11] = [0x7a40ff, 0.9]; o.L[12] = [0x7a40ff, 0.9]; o.L[13] = [0xb040ff, 1.3]; o.L[14] = [AMBER, 1.5];
      o.L[20] = [0xff30b0, 4.2]; o.L[21] = [0x20c8ff, 4.2]; o.L[22] = [0xffa040, 2.2];
      o.amb = [0x3a1c50, 0x120820]; o.env = [0xc090ff, 0.7];
      o.lamps = { bank1: 0.45, bank2: 0.45, bank3: 0.45, night: 0.6, exit: 1, tree: 1, star: 1, grottoWindows: 1, shelves: 1 };
      o.cols = { shelves: 0xff50c0, shelvesSR: 0x30d0ff, bank1: 0xffb070, bank2: 0xffb070, bank3: 0xffb070 };
      o.sky = { top: 0x120630, mid: 0x3a1460, low: 0x7a2a8a, glow: 0xc04a9a, win: 0xffc870, sun: 0 };
      o.toys = 1; o.glow = 0.55; o.chase = 1; o.shafts = [0xa040ff, 0.4]; return o;
    },
    dawn: function (k) {
      var o = base(), a = seg01(k, 0, 0.5), b = seg01(k, 0.5, 1);
      function mix3(c0, c1, c2) { return C(c0).lerp(C(c1), smooth(a)).lerp(C(c2), smooth(b)); }
      o.sky = { top: mix3(0x060c24, 0x5a3a8a, 0x6a9ad8), mid: mix3(0x101c44, 0xd0607a, 0xf8a850), low: mix3(0x2a3058, 0xff8a70, 0xffc050), glow: mix3(0x4a3c52, 0xff8a60, 0xffd070), win: C(0xffc070), sun: smooth(b) };
      o.L[13] = [mix3(MOON, 0xff9a9a, 0xffd08a), lerp(0.85, 1.3, a) + 1.3 * smooth(b)];
      o.L[9] = [mix3(0x6a80ff, 0xffa0a0, 0xffe0b0), 0.3 + 0.25 * a + 1.05 * smooth(b)]; o.L[10] = [mix3(0x7a8cff, 0xffb0a0, 0xffd8a8), 0.28 + 0.25 * a + 1.0 * smooth(b)];
      for (var pi = 0; pi < 9; pi++) o.L[pi] = [0xffd8a0, 0.0];
      o.L[11] = [NIGHT_BLUE, 1.5 * (1 - smooth(seg01(k, 0.1, 0.6)))]; o.L[12] = o.L[11];
      o.L[14] = [AMBER, 1.0 - 0.4 * smooth(b)];
      o.amb = [mix3(0x18244a, 0x5a3448, 0xa8804c), mix3(0x070810, 0x1e1018, 0x44301a)]; o.env = [mix3(0x5068c0, 0xffa0a0, 0xffe0b0), 0.35 + 0.65 * k];
      o.lamps = { night: 1 - smooth(seg01(k, 0.1, 0.6)), exit: 1, tree: 1, star: 1, grottoWindows: 0.6, shelves: 0.3 * smooth(b) };
      o.toys = 0.4 * smooth(b); o.shafts = [mix3(0x6a86ff, 0xff90a0, 0xffc060), 0.35 + 0.25 * a + 0.9 * smooth(b)]; return o;
    },
    bows: function (k) {
      var o = base(), u = smooth(k), f = 1 - u;
      for (var i = 0; i < 9; i++) o.L[i] = [WARM, 1.1 * f];
      o.L[9] = [0xffe0c0, 1.3 * f]; o.L[10] = [0xffd8b8, 1.2 * f]; o.L[13] = [0xffd08a, 1.2 * f]; o.L[14] = [AMBER, 1.0]; o.L[22] = [0xffd0a0, 0.6 * f];
      o.L[23] = [0xfff0d8, 4.0 * u];
      o.amb = [C(0x5a4630).multiplyScalar(f * 0.9 + 0.1), C(0x1a120a).multiplyScalar(f * 0.9 + 0.1)]; o.env = [0xfff0dc, 0.25 + 0.75 * f];
      o.lamps = { bank1: f, bank2: f, bank3: f, exit: 1, tree: 1, star: 1, grottoWindows: 1, shelves: f, night: 0 };
      o.sky = { top: 0x7ab0e8, mid: 0xf0c890, low: 0xffd890, glow: 0xffe0a0, win: 0xffc070, sun: 1 };
      o.toys = f; o.glow = 0.35 * f; o.steady = f; o.shafts = [0xffc060, 0.6 * f]; return o;
    },
    // THE LONGER EVENING'S LOOKS (2026-12-21): each new song its own picture, built on the night's slots
    // owed: "What We're Owed" (and its reprise at k 1) — a warm street-lamp amber through the windows and onto the window display
    // (the mannequins' special), violet-blue front light, the tree and the grotto warm, a dusky rose city; Marge's window remembered
    owed: function (k) {
      var o = LOOKS.night(), u = smooth(k || 0);
      o.L[9] = [0x9a80e0, 0.62]; o.L[10] = [0xa088d8, 0.58]; o.L[11] = [0x5060ff, 1.0]; o.L[12] = [0x5060ff, 1.0];
      o.L[13] = [C(0xffb070).lerp(C(0xffd8a0), u), 1.25 + 0.35 * u]; o.L[14] = [AMBER, 1.5]; o.L[22] = [0xffb070, 0.9]; o.L[23] = [0xffcf90, 2.2];
      o.amb = [0x2a2440, 0x0a0810]; o.env = [0x8a78c0, 0.5]; o.shafts = [0xffa860, 0.45];
      o.lamps = { night: 0.6, exit: 1, tree: 1, star: 1, grottoWindows: 1, shelves: 0.25 };
      o.sky = { top: 0x0c0a28, mid: 0x2a1a48, low: 0x6a3a5a, glow: 0xd07a5a, win: 0xffc070, sun: 0 }; o.toys = 0.25; o.steady = 1; return o;
    },
    // mouse: "Quiet as a Mouse" — a cold, sharp, tiptoe picture: steel-white moonlight hard through the windows, teal night lights,
    // a cool white front wash so every face and foot reads, the toys faintly awake (their glow) and watching
    mouse: function () {
      var o = LOOKS.night();
      o.L[9] = [0xc8dcff, 0.7]; o.L[10] = [0xb8d0ff, 0.66]; o.L[11] = [0x30a8ff, 1.5]; o.L[12] = [0x30a8ff, 1.5]; o.L[13] = [0xdce8ff, 1.6]; o.L[14] = [AMBER, 0.7];
      o.L[20] = [0x40c0ff, 1.2]; o.L[21] = [0x40c0ff, 1.2];
      o.amb = [0x1c2c50, 0x060a14]; o.env = [0x7090d0, 0.5]; o.shafts = [0xc0d8ff, 0.7];
      o.lamps = { night: 1, exit: 1, tree: 0.6, star: 0, grottoWindows: 0.35, shelves: 0.2 };
      o.cols = { shelves: 0x60c8ff, shelvesSR: 0x60c8ff };
      o.sky = { top: 0x040a20, mid: 0x0c1c44, low: 0x24386a, glow: 0x4a5a80, win: 0xfff0c0, sun: 0 }; o.toys = 0.35; o.glow = 0.2; return o;
    },
    // wrap: five in the morning at the wrap counter ("Paper and String") — a warm working lamp over the counter (the SR wall slot),
    // the tree, a soft amber front light, the night lights low, the sky the deep blue before dawn; k 1 the counter lamp at its warmest
    wrap: function (k) {
      var o = LOOKS.night(), u = smooth(k || 0);
      o.L[9] = [0xffd0a0, 0.5 + 0.15 * u]; o.L[10] = [0xffc898, 0.48 + 0.15 * u]; o.L[11] = [NIGHT_BLUE, 0.7]; o.L[12] = [NIGHT_BLUE, 0.7]; o.L[13] = [0x7a8cff, 0.7]; o.L[14] = [AMBER, 1.4];
      o.L[21] = [0xffc080, 3.2 + 0.8 * u]; o.L[22] = [0xffc890, 0.6];
      o.amb = [0x2a2430, 0x0a0806]; o.env = [0xc0a080, 0.45]; o.shafts = [0x6a86ff, 0.25];
      o.lamps = { night: 0.45, exit: 1, tree: 1, star: 1, grottoWindows: 0.7, shelves: 0.15 };
      o.cols = { shelvesSR: 0xffc080 };
      o.sky = { top: 0x060c26, mid: 0x122048, low: 0x2e3462, glow: 0x5a4a6a, win: 0xffc070, sun: 0 }; o.toys = 0.2; return o;
    },
    blackout: function () { var o = base(); o.amb = [0x020204, 0x000000]; o.env = [0x202030, 0.05]; o.lamps = { exit: 1 }; o.sky = { top: 0x020410, mid: 0x050a1e, low: 0x0e1430, glow: 0x1a1420, win: 0x805030, sun: 0 }; return o; },
  };
  // closing: the banks go out front to back, the night comes up behind them
  LOOKS.closing = function (k) {
    var a = LOOKS.open(), b = LOOKS.night(), w = [1 - smooth(seg01(k, 0.0, 0.28)), 1 - smooth(seg01(k, 0.34, 0.62)), 1 - smooth(seg01(k, 0.68, 0.96))];
    var o = blendLooks(a, b, smooth(seg01(k, 0.0, 1.0)));
    for (var bnk = 0; bnk < 3; bnk++) for (var j = 0; j < 3; j++) o.L[bnk * 3 + j] = [WARM, 1.25 * w[bnk]];
    o.L[9] = [C(0xffe8c8).lerp(C(0x6a80ff), 1 - w[0]), lerp(0.2, 1.05, w[0])]; o.L[10] = [C(0xffe0c0).lerp(C(0x7a8cff), 1 - w[0]), lerp(0.18, 0.95, w[0])];
    o.lamps.bank1 = w[0]; o.lamps.bank2 = w[1]; o.lamps.bank3 = w[2];
    var nl = smooth(seg01(k, 0.8, 1.0)); o.L[11] = [NIGHT_BLUE, 1.5 * nl]; o.L[12] = [NIGHT_BLUE, 1.5 * nl]; o.lamps.night = nl;
    o.toys = 0.55 * w[1]; o.lamps.shelves = 0.55 * w[2]; o.steady = w[2]; o.lamps.star = w[2];
    o.amb = [C(0x4a3a2a).lerp(C(0x10183a), 1 - w[2]), C(0x1a120a).lerp(C(0x05060c), 1 - w[2])]; o.env = [C(0xfff0dc).lerp(C(0x5068c0), 1 - w[2]), lerp(0.35, 1.0, w[2])];
    return o;
  };
  function cval(v) { return v instanceof THREE.Color ? v.clone() : C(v); }
  function blendLooks(a, b, u) {
    var o = base(), i, k;
    for (i = 0; i < 24; i++) { var la = a.L[i] || [0, 0], lb = b.L[i] || [0, 0]; var ia = la[1], ib = lb[1]; if (ia || ib) o.L[i] = [cval(la[0] || 0).multiplyScalar(ia).lerp(cval(lb[0] || 0).multiplyScalar(ib), u), 1]; }
    ['top', 'mid', 'low', 'glow', 'win'].forEach(function (q) { o.sky[q] = cval(a.sky[q]).lerp(cval(b.sky[q]), u); }); o.sky.sun = lerp(a.sky.sun || 0, b.sky.sun || 0, u);
    o.amb = [cval(a.amb[0]).lerp(cval(b.amb[0]), u), cval(a.amb[1]).lerp(cval(b.amb[1]), u)];
    o.env = [cval(a.env[0]).multiplyScalar(a.env[1]).lerp(cval(b.env[0]).multiplyScalar(b.env[1]), u), 1];
    var ids = {}; for (k in a.lamps) ids[k] = 1; for (k in b.lamps) ids[k] = 1;
    for (k in ids) o.lamps[k] = lerp(a.lamps[k] || 0, b.lamps[k] || 0, u);
    o.toys = lerp(a.toys, b.toys, u); o.glow = lerp(a.glow || 0, b.glow || 0, u); o.chase = lerp(a.chase, b.chase, u); o.steady = lerp(a.steady, b.steady, u);
    o.shafts = [cval(a.shafts[0]).multiplyScalar(a.shafts[1]).lerp(cval(b.shafts[0]).multiplyScalar(b.shafts[1]), u), 1];
    for (k in a.cols) o.cols[k] = a.cols[k]; if (u > 0.5) for (k in b.cols) o.cols[k] = b.cols[k];
    return o;
  }
  var CUR = { name: 'open', k: 0, look: LOOKS.open() };
  var FL = { on: 0, from: [-3.6, 1.5, 3.6], to: [-2.85, 1.0, 5.0] }, FLASH = {};
  (function () {                                                    // the flashlight: a lens glow, a beam through the air, its pool is the field's slot 17
    FLASH.beam = beamMesh(SET, 0.03, 0.55, 0xf4f6ff); FLASH.beam.visible = false;
    FLASH.glow = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: glowTex(), color: 0xf4f6ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })));
    FLASH.glow.scale.setScalar(0.35); FLASH.glow.userData.lamp = true; FLASH.glow.visible = false; SET.add(FLASH.glow);
  })();
  var _w = new V3(), _d = new V3(), _nm = new THREE.Matrix3();
  function writeSlot(i, colour, intensity, pos, dir, o) {
    var P_ = SL.uSlPos.value[i], C_ = SL.uSlCol.value[i], D_ = SL.uSlDir.value[i], A_ = SL.uSlAux.value[i];
    if (!(intensity > 0.0005)) { C_.set(0, 0, 0, 0); return; }
    var c = cval(colour).multiplyScalar(intensity);
    _w.set(pos[0], pos[1], pos[2]).applyMatrix4(ROOT.matrixWorld);
    P_.set(_w.x, _w.y, _w.z, o.r0); C_.set(c.r, c.g, c.b, o.range);
    if (dir) { _d.set(dir[0], dir[1], dir[2]).transformDirection(ROOT.matrixWorld); D_.set(_d.x, _d.y, _d.z, o.cosO); } else D_.set(0, -1, 0, -2);
    A_.set(o.cosI, o.wrap, o.spec, o.up === undefined ? 1 : o.up);
  }
  function writeFollow(fk) {
    var F = FOLLOW[fk], so = LS[24 + fk];
    if (!F.to || !(F.level > 0.002)) { writeSlot(24 + fk, 0, 0, so.pos, null, so); return; }
    var fdv = new V3(F.to[0] - so.pos[0], F.to[1] - so.pos[1], F.to[2] - so.pos[2]), fdist = fdv.length(); fdv.normalize();
    var half = Math.atan(FOLLOW_R / fdist);
    writeSlot(24 + fk, F.col, F.level, so.pos, [fdv.x, fdv.y, fdv.z], Object.assign({}, so, { cosO: Math.cos(half * 1.35), cosI: Math.cos(half * 0.55) }));
  }
  function slotDir(s) { if (s.dir) return s.dir; if (!s.at) return null; var d = new V3(s.at[0] - s.pos[0], s.at[1] - s.pos[1], s.at[2] - s.pos[2]).normalize(); return [d.x, d.y, d.z]; }
  function toyLevel(name) { return Math.max(TOYS.levels[name] || 0, CUR.look.toys || 0); }
  function applyAll() {
    ROOT.updateMatrixWorld(true);
    var L = CUR.look, i;
    for (i = 0; i < 24; i++) { var e = L.L[i], s = LS[i]; if (i === 17 || i === 18 || i === 19 || i === 15) continue; writeSlot(i, e ? e[0] : 0, e ? e[1] : 0, s.pos, slotDir(s), s); }
    // the practical-driven slots: the safe's lamp follows its lamp, the flashlight, the floor safe, the train
    var sl = lamps.safeLamp, slv = Math.max(L.lamps.safeLamp || 0, TOYS.levels.safeLamp || 0);
    sl.set(slv); writeSlot(15, 0xffd49a, (L.L[15] ? L.L[15][1] : 5.0) * slv, LS[15].pos, slotDir(LS[15]), LS[15]);
    OFF.glassM.emissiveIntensity = 0.55 * slv;
    var fs = smooth(seg01(api.values.floorSafe || 0, 0.04, 0.45)); FS.lamp.set(fs * 1.2); writeSlot(18, 0xffa028, 3.0 * fs, LS[18].pos, LS[18].dir, LS[18]);
    var flv = FL.on ? (FL.on === true ? 1 : FL.on) : 0, fd = new V3(FL.to[0] - FL.from[0], FL.to[1] - FL.from[1], FL.to[2] - FL.from[2]), flen = fd.length(); fd.normalize();
    writeSlot(17, 0xf4f6ff, 7.0 * flv, FL.from, [fd.x, fd.y, fd.z], Object.assign({}, LS[17], { range: Math.max(4, flen * 1.6) }));
    FLASH.beam.visible = flv > 0.01 && api.beams; FLASH.glow.visible = flv > 0.01;
    if (flv > 0.01) { aimBeam(FLASH.beam, FL.from, FL.to, Math.min(flen + 0.4, 12)); FLASH.beam.scale.x = FLASH.beam.scale.z = Math.max(0.6, flen / 4); FLASH.beam.material.opacity = 0.42 * flv; FLASH.glow.position.set(FL.from[0], FL.from[1], FL.from[2]); FLASH.glow.material.opacity = flv; }
    var tl = TRAIN.on ? 1 : 0, loco = TRAIN.cars[0];
    TRAIN.head.set(Math.max(tl, toyLevel('train') > 0.5 ? 1 : 0) * (loco.hidden ? 0 : 1));
    if (TRAIN.head.level > 0.01) {
      var lp = new V3(0, 0.15, 0.25).applyMatrix4(new THREE.Matrix4().compose(loco.o.position, loco.o.quaternion, new V3(1, 1, 1))), ld = new V3(0, -0.12, 1).applyQuaternion(loco.o.quaternion).normalize();
      writeSlot(19, 0xfff0c8, 2.2 * TRAIN.head.level, [lp.x, lp.y, lp.z], [ld.x, ld.y, ld.z], LS[19]);
    } else writeSlot(19, 0, 0, [0, 0, 0], null, LS[19]);
    SL.uSlSky.value.copy(cval(L.amb[0])); SL.uSlGround.value.copy(cval(L.amb[1]));
    SL.uSlEnv.value.copy(cval(L.env[0]).multiplyScalar(L.env[1]));
    ['top', 'mid', 'low', 'glow', 'win'].forEach(function (q) { SKY[q].copy(cval(L.sky[q])); }); skyU.uSun.value = L.sky.sun || 0;
    snowU.uCol.value.copy(SKY.low).lerp(new THREE.Color(1, 1, 1), 0.55).multiplyScalar(0.9);
    SHELF_SR_COL = L.cols && L.cols.shelvesSR ? cval(L.cols.shelvesSR) : null;
    var offK = cval(L.amb[0]).multiplyScalar(1.3).add(cval(L.env[0]).multiplyScalar(L.env[1] * 0.08));
    ['bank1', 'bank2', 'bank3'].forEach(function (id) { lamps[id].off.copy(offK).addScalar(0.012); });
    ['bank1', 'bank2', 'bank3', 'night', 'exit', 'tree', 'grottoWindows', 'shelves'].forEach(function (id) { lamps[id].set(L.lamps[id] || 0, (L.cols && L.cols[id]) || lamps[id].home); });
    SL.uSlToy.value = Math.max(L.glow || 0, TOYS.glow || 0) * 0.9;
    SHAFTS.material.color.copy(cval(L.shafts[0])).multiplyScalar(L.shafts[1] * 0.16); SHAFTS.visible = L.shafts[1] > 0.01;
    lamps.star.set(Math.max(L.lamps.star || 0, TOYS.levels.star || 0));
    lamps.tree.set(Math.max(L.lamps.tree || 0, TOYS.levels.tree || 0));
    lamps.shelves.set(Math.max(L.lamps.shelves || 0, TOYS.levels.shelves || 0));
    ['dollshouse', 'carousel', 'robots'].forEach(function (id) { lamps[id].set(toyLevel(id)); });
    TRAIN.windows.set(toyLevel('train'));
    CHASE.amt = Math.max(L.chase || 0, TOYS.levels.chasers || 0); CHASE.steady = L.steady || 0; poseChase();
    for (var fk = 0; fk < FOLLOW_N; fk++) writeFollow(fk);           // the follow spots: from the booth onto their targets
    var bulb = api.values.elevatorBulb || 'red'; LIFTP.bulb.set(bulb === 'off' ? 0 : 1, bulb === 'green' ? 0x20ff40 : 0xff2010);
  }

  /* ================================================================ THE API */
  var TOY_NAMES = ['dollshouse', 'train', 'star', 'robots', 'carousel', 'tree', 'shelves', 'chasers'];
  api.toyNames = TOY_NAMES.slice();
  api.lookNames = Object.keys(LOOKS);
  api.look = function (name, k) { if (!LOOKS[name]) throw new Error('pembertons: no look ' + name); CUR = { name: name, k: k || 0, look: LOOKS[name](k || 0) }; applyAll(); return api; };
  api.setState = api.look;
  api.lookBlend = function (a, ka, b, kb, u) { CUR = { name: a + '>' + b, k: u, look: blendLooks(LOOKS[a](ka || 0), LOOKS[b](kb || 0), clamp01(u)) }; applyAll(); return api; };
  Object.defineProperty(api, 'state', { get: function () { return CUR.name; } });
  api.train = function (t) { api.values.train = t; placeTrain(((t % 1) + 1) % 1 * TRACK.L); applyAll(); return api; };
  api.trainLength = TRACK.L;
  api.trainOn = function (on) { TRAIN.on = !!on; applyAll(); return api; };
  api.bearHead = function (k) { BEAR.k = clamp01(k); api.values.bearHead = BEAR.k; poseBear(); return api; };
  api.officeDoor = function (k) { api.values.officeDoor = clamp01(k); poseOffice(); return api; };
  api.safeDoor = function (k) { api.values.safeDoor = clamp01(k); poseOffice(); return api; };
  api.throne = function (k) { api.values.throne = clamp01(k); poseThrone(api.values.throne); return api; };
  api.rug = function (k) { api.values.rug = clamp01(k); poseRug(api.values.rug); return api; };
  api.floorSafe = function (k) { api.values.floorSafe = clamp01(k); FS.door.rotation.x = smooth(api.values.floorSafe) * 105 * DEG; applyAll(); return api; };
  api.elevator = function (k) { api.values.elevator = clamp01(k); poseLift(); return api; };
  api.floorDial = function (floor) { LIFTP.floor = floor; api.values.floorDial = floor; poseLift(); return api; };
  api.elevatorBulb = function (c) { api.values.elevatorBulb = c; applyAll(); return api; };
  api.toyChest = function (k) { api.values.toyChest = clamp01(k); CHEST.lid.rotation.x = -smooth(api.values.toyChest) * 100 * DEG; return api; };
  api.toy = function (name, on) {
    if (TOY_NAMES.indexOf(name) < 0 && name !== 'safeLamp') throw new Error('pembertons: no toy lamp ' + name);
    TOYS.levels[name] = on === true ? 1 : on === false ? 0 : clamp01(+on || 0); applyAll(); return api;
  };
  api.toysAll = function (k) { TOY_NAMES.forEach(function (n) { TOYS.levels[n] = clamp01(k); }); TOYS.glow = clamp01(k) * 0.6; applyAll(); return api; };
  api.toyMotion = function (name, k, amp) {
    if (name === 'soldiers') TOYS.turn = Math.max(-1, Math.min(1, k));
    else if (name === 'jack') TOYS.jack = clamp01(k);
    else if (name === 'horse') { HORSE.k = Math.max(-1, Math.min(1, k)); }
    else if (name === 'carousel') TOYS.carousel = k;
    else if (name === 'dance') { TOYS.dance = k; TOYS.danceAmt = amp === undefined ? 1 : amp; }
    else throw new Error('pembertons: no toy motion ' + name);
    poseToys(); return api;
  };
  api.toyMotions = ['soldiers (-1..1: heads turn stage left..right)', 'jack (0..1)', 'horse (-1..1: the rock)', 'carousel (turns: 1 = once round)', 'dance (phase, amplitude 0..1)'];
  api.toysBow = function (k) { TOYS.bow = clamp01(k); poseToys(); return api; };
  api.parcels = function (k) { PARCELS.k = clamp01(k); api.values.parcels = PARCELS.k; poseParcels(PARCELS.k); return api; };
  api.snow = function (on) { SNOW.target = on === true ? 1 : on === false ? 0 : clamp01(+on); return api; };
  api.snowNow = function (k) { SNOW.amt = SNOW.target = clamp01(k); snowU.uAmt.value = SNOW.amt; SNOW.points.visible = SNOW.amt > 0.001; return api; };
  api.snowScale = function (px) { snowU.uScale.value = px; return api; };
  api.gladysRibbon = function (k) { var s = smooth(clamp01(k)); api.values.gladysRibbon = s; MANNEQUINS.gladys.ribbon.scale.setScalar(Math.max(0.0001, s)); return api; };
  api.clock = function (hours) { api.values.clock = hours; var h = ((hours % 12) + 12) % 12; TC.hour.rotation.z = -h / 12 * Math.PI * 2; TC.min.rotation.z = -(h % 1) * Math.PI * 2; return api; };
  api.flashlight = function (from, to, on) {
    function arr(v) { return Array.isArray(v) ? v : [v.x, v.y, v.z]; }
    ROOT.updateMatrixWorld(true); var inv = new THREE.Matrix4().copy(ROOT.matrixWorld).invert();
    if (from) { var f = new V3().fromArray(arr(from)).applyMatrix4(inv); FL.from = f.toArray(); }
    if (to) { var t = new V3().fromArray(arr(to)).applyMatrix4(inv); FL.to = t.toArray(); }
    FL.on = on === undefined ? true : on; applyAll(); return api;
  };
  // a follow spot (i 0…4) on a WORLD point (the floor under a person: the pool is sized round it), at level (0 off … ~2 full), in colour
  api.follow = function (i, to, level, colour) {
    var F = FOLLOW[i | 0]; if (!F) return api;
    ROOT.updateWorldMatrix(true, false);
    if (to) { var inv = new THREE.Matrix4().copy(ROOT.matrixWorld).invert(); F.to = new V3().fromArray(Array.isArray(to) ? to : [to.x, to.y, to.z]).applyMatrix4(inv).toArray(); }
    F.level = Math.max(0, +level || 0); if (colour !== undefined) F.col = colour;
    writeFollow(i | 0); return api;
  };
  api.followCount = FOLLOW_N;
  api.mannequins = MANNEQUINS;
  api.tick = function (dt) {
    dt = Math.min(0.25, Math.max(0, dt || 0));
    SNOW.t += dt; snowU.uT.value = SNOW.t;
    if (SNOW.amt !== SNOW.target) { var st = dt * 0.4; SNOW.amt = SNOW.amt < SNOW.target ? Math.min(SNOW.target, SNOW.amt + st) : Math.max(SNOW.target, SNOW.amt - st); }
    snowU.uAmt.value = SNOW.amt; SNOW.points.visible = SNOW.amt > 0.001;
    CHASE.t += dt; if (CHASE.amt > 0.001 || CHASE.steady > 0.001) poseChase();
    if (CHASE.amt > 0.01) {                                          // the grotto's coloured light follows the chase; the tree twinkles
      var hue = (CHASE.t * 0.15) % 1, c = new THREE.Color().setHSL(hue, 0.9, 0.55);
      writeSlot(22, c, 1.6 * CHASE.amt, LS[22].pos, null, LS[22]);
      var tb = TREE.bulbs, base0 = TREE.bulbBase, cc = new THREE.Color();
      for (var i = 0; i < tb.count; i++) { var tw = 0.65 + 0.35 * Math.sin(CHASE.t * (2 + (i % 7)) + i); cc.setRGB(base0[i * 3] * tw, base0[i * 3 + 1] * tw, base0[i * 3 + 2] * tw); tb.setColorAt(i, cc); }
      tb.instanceColor.needsUpdate = true;
    }
    return api;
  };
  api.update = function () { applyAll(); return api; };

  /* ---------------------------------------------------------------- PLACES (world coordinates), AISLES, COLLISION */
  function local(g, x, y, z) { g.updateMatrixWorld(true); return new V3(x, y, z).applyMatrix4(g.matrixWorld); }
  function facingOf(g, extra) { g.updateMatrixWorld(true); var d = new V3(0, 0, 1).transformDirection(g.matrixWorld); return Math.round(Math.atan2(-d.x, -d.z) / DEG + (extra || 0)); }
  function place(name, p, facing, note, o) { o = o || {}; api.places[name] = Object.assign({ x: +p.x.toFixed(3), y: +p.y.toFixed(3), z: +p.z.toFixed(3), facing: ((Math.round(facing) % 360) + 540) % 360 - 180, note: note }, o); }
  function stageP(x, y, z) { return toWorld(x, y, z); }
  api.places = {};
  function buildPlaces() {
    api.places = {};
    var bf = facingOf(BEAR.group);
    place('bear-inside', local(BEAR.group, 0, 0.0, -0.1), bf, 'inside the giant bear (on the floor: the bear is at 0.78, its neck at 1.6); with bearHead(1) the head looks out of the neck');
    place('bear-front', stageP(3.75, 0, -0.25), -60, 'by the bear, inside the train\'s loop (the bear sits beyond the trestle: climbed over, straight)');
    var cf = facingOf(CHEST.group);
    place('toy-chest-inside', local(CHEST.group, 0, 0.06, 0), cf, 'crouched inside the toy chest (lid: toyChest(k))');
    place('toy-chest-front', local(CHEST.group, 0, 0, 0.75), cf, 'beside the chest, climbing out');
    place('mannequin-fifth', stageP(-2.25, MQ_TOP, 1.22), -15, 'the fifth figure on the mannequin platform, among the family (0.24 up)');
    place('gladys', local(MANNEQUINS.gladys.group, 0, 0, 0), facingOf(MANNEQUINS.gladys.group), 'Gladys, the mother mannequin (stands here)');
    place('mannequin-step-down', stageP(-1.75, 0, 0.75), -20, 'the floor just off the platform');
    place('wrap-counter-behind', local(COUNTER.group, 0.0, 0, -0.62), facingOf(COUNTER.group), "behind the wrap counter (Fitch's kingdom)");
    place('wrap-counter-front', local(COUNTER.group, 0.0, 0, 0.72), facingOf(COUNTER.group, 180), 'the customer side of the counter, facing it');
    place('crayon-plan-1', local(COUNTER.group, -0.32, 0, 0.75), facingOf(COUNTER.group, 180), 'gathered round the plan on the counter');
    place('crayon-plan-2', local(COUNTER.group, 0.48, 0, 0.8), facingOf(COUNTER.group, 180), 'gathered round the plan');
    place('crayon-plan-3', local(COUNTER.group, -0.75, 0, 0.62), facingOf(COUNTER.group, 135), 'at the counter end');
    place('present-by-counter', stageP(1.95, 0, -0.25), facingOf(COUNTER.group), 'Fitch as a very large present, by the counter (its stage-left end)');
    place('throne-seat', stageP(THRONE_HOME[0], GROTTO.top, THRONE_HOME[1] + 0.05), 0, "seated on Santa's throne: feet on the platform (0.20 up), seat 0.68 over the deck", { seatY: +(toWorld(0, 0.68, 0).y).toFixed(3) });
    place('throne-aside', stageP(THRONE_ASIDE[0] - 0.55, GROTTO.top, THRONE_ASIDE[1] - 0.15), -60, 'beside the throne, to push it aside');
    place('rug-lift', stageP(RUG.x0 - 0.25, GROTTO.top, RUG.z), -90, 'at the rug\'s stage-left edge, lifting it');
    place('floor-safe-kneel', stageP(FS.x - 0.62, GROTTO.top, FS.z - 0.05), -90, 'kneeling at the floor safe (Opal, turning the dial in time to the band)', { pose: 'kneel' });
    [[0.72, -0.25, 125], [0.4, -0.72, 155], [-0.35, -0.75, -165], [-0.75, -0.45, -125], [0.0, -0.95, 180]].forEach(function (q, i) { place('floor-safe-around-' + (i + 1), stageP(FS.x + q[0], GROTTO.top, FS.z + q[1]), q[2], 'round the open floor safe, looking down into the gold'); });
    place('office-doorway', stageP(OFFICE.x, 0, BW - 0.12), 180, 'in the office doorway, facing the safe');
    place('safe-kneel', stageP(OFFICE.x, 0, BW + 0.12), 180, 'kneeling at the safe (Opal, the stethoscope on the steel)', { pose: 'kneel' });
    place('office-crowd-1', stageP(OFFICE.x + 0.5, 0, BW - 0.5), 160, 'crowding the doorway');
    place('office-crowd-2', stageP(OFFICE.x - 0.12, 0, BW - 0.45), -160, 'crowding the doorway');
    place('office-crowd-3', stageP(OFFICE.x + 0.05, 0, BW - 0.95), 180, 'crowding the doorway');
    place('office-glass', stageP(OFFICE.x + 0.2, 0, BW - 0.4), 180, 'at the office door, a hand flat on the frosted glass (Walter)');
    place('elevator-door', stageP(LIFT.x, 0, BW - 0.45), 180, 'at the elevator doors');
    for (var e = 0; e < 5; e++) place('elevator-inside-' + (e + 1), stageP(LIFT.x - 0.4 + (e % 3) * 0.4, 0, BW + WT + 0.35 + Math.floor(e / 3) * 0.4), 0, 'inside the car, facing out');
    place('elevator-plate', stageP(LIFT.x + LIFT.w / 2 + 0.3, 0, BW - 0.45), 180, 'reading the brass time-lock plate (Marge)');
    place('time-clock', stageP(wallX(4.92) - 0.45, 0, 4.92), -90, 'at the time clock, punching out (Walter)');
    place('key-hook', stageP(LIFT.x + LIFT.w / 2 + 0.3, 0, BW - 0.4), 180, 'hanging the keys on the hook');
    place('stairwell-door', stageP(-wallX(3.58) + 0.45, 0, 3.58), -90, 'just inside the stairwell door (Walter enters here; the fire exit)');
    place('window-measure', stageP(-3.3, 0, BW - 0.35), 180, 'at the up-left window, measuring it with a ribbon (the sill is 3.1 up)');
    place('mailbox', stageP(-1.6, GROTTO.top, 3.75), 160, "looking in Santa's mailbox (Fitch)");
    place('tree-reading', stageP(1.05, GROTTO.top, 3.35), 20, 'reading by the light of the tree (Opal)', { pose: 'sit on the platform edge' });
    place('rocking-horse-push', local(HORSE.base, 0.2, 0, 0.55), facingOf(HORSE.base, 180), 'giving the rocking horse a push');
    place('easel', local(EASEL.group, 0.0, 0, 0.75), facingOf(EASEL.group, 180), 'by the LAST DAY sign');
    for (var t = 0; t < 5; t++) place('tiptoe-' + (t + 1), stageP(-2.0 + t * 1.0, 0, -0.85), -90, 'the line across the stage for the tiptoe (facing stage right, in step)');
    for (var b = 0; b < 5; b++) place('bows-' + (b + 1), stageP(-2.0 + b * 1.0, 0, -1.45), 0, 'the bows line');
    place('centre', stageP(0, 0, 1.5), 0, 'centre stage'); place('apron-centre', stageP(0, 0, -1.3), 0, 'the apron, centre');
    place('prop-lunch-pail', local(COUNTER.group, 0.7, COUNTER.H, 0.05), facingOf(COUNTER.group), 'PROP: where Walter sets his lunch pail (on the counter)');
    place('prop-fruitcake', local(OFF.safe, -0.08, 0.55, 0.0), 180, 'PROP: the fruitcake tin, in the safe');
    place('prop-flashlight-counter', local(COUNTER.group, -0.2, COUNTER.H, 0.15), facingOf(COUNTER.group), 'PROP: where Walter sets the flashlight down');
  }
  // the floor the cast may walk (rectangles in world x/z) and what nobody walks through (boxes, world)
  function rectW(x0, z0, x1, z1) { var a = toWorld(x0, 0, z0), b = toWorld(x1, 0, z1); return { x: [Math.min(a.x, b.x), Math.max(a.x, b.x)], z: [Math.min(a.z, b.z), Math.max(a.z, b.z)] }; }
  api.aisles = {
    'downstage cross (apron, upstage of the train, between the blocks and the wrap counter)': rectW(-3.05, -2.0, 1.9, -0.3),
    'centre (clear to the grotto)': rectW(-0.6, -0.3, 0.9, 2.85),
    'stage-left floor (downstage of the mannequins)': rectW(-3.1, -0.3, -0.6, 0.3),
    'stage-left centre (between the mannequins and the chest)': rectW(-1.9, 0.3, -0.6, 1.9),
    'stage-left lane to the stairwell door and the office': rectW(-3.65, 1.65, -2.3, 5.05),
    'stage right (where the counter and the bear were: open floor)': rectW(1.0, 0.2, 2.9, 4.3),
    'up-right to the elevator and the time clock': rectW(2.15, 4.15, 3.75, 5.05),
    'the grotto platform (0.20 up: a step)': rectW(-2.2, 2.95, 2.05, 4.6),
  };
  function obox(name, g, cx, cy, cz, w, h, d, ry) { g.updateMatrixWorld(true); var c = new V3(cx, cy, cz).applyMatrix4(g.matrixWorld), dir = new V3(1, 0, 0).transformDirection(g.matrixWorld); return { name: name, center: [+c.x.toFixed(3), +c.y.toFixed(3), +c.z.toFixed(3)], size: [+w.toFixed(3), +h.toFixed(3), +d.toFixed(3)], rotY: +((Math.atan2(-dir.z, dir.x) + (ry || 0)) / DEG).toFixed(1) }; }
  api.collision = function () {
    var out = [];
    UNITS.forEach(function (u) { out.push(obox('shelves ' + u.id, u.group, 0, SHELF_H / 2, 0, u.len, SHELF_H, SHELF_D)); });
    out.push(obox('giant bear', BEAR.group, 0, 1.1, 0.25, 2.2 * BEAR.s, 2.2 * BEAR.s, 2.2 * BEAR.s));
    out.push(obox('mannequin platform (0.24 high; step up onto it)', SET, MQ.x, MQ_TOP / 2, MQ.z, MQ.rx * 2, MQ_TOP, MQ.rz * 2));
    out.push(obox('wrap counter', COUNTER.group, 0, COUNTER.H / 2, 0, COUNTER.L, COUNTER.H, COUNTER.D));
    out.push(obox('toy chest', CHEST.group, 0, 0.32, 0, 1.15, 0.64, 0.65));
    out.push(obox('rocking horse', HORSE.base, 0, 0.6, 0, 1.4, 1.2, 0.4));
    out.push(obox('giant blocks', SET, -3.55, 0.5, -0.75, 0.8, 1.0, 0.7));
    out.push(obox('easel', EASEL.group, 0, 0.9, 0, 0.8, 1.8, 0.5));
    out.push(obox('cottage front', SET, COT.x, 1.6, COT.z + 0.15, COT.w + 0.4, 3.2, 0.7));
    out.push(obox('tree', SET, TREE.x, 1.5, TREE.z, TREE.r * 2, 3.0, TREE.r * 2));
    out.push(obox('mailbox', SET, -1.82, 0.7, 4.25, 0.5, 1.0, 0.55));
    out.push(obox('throne (where it is now)', THRONE.group, 0, 0.9, 0, 0.95, 1.8, 0.75));
    out.push(obox('train trestle (apron front, knee height)', SET, 0, 0.25, -2.3, 8.5, 0.5, 0.3));
    [-1, 1].forEach(function (s) { out.push(obox('train trestle (apron side)', SET, s * 4.08, 0.25, -1.0, 0.3, 0.5, 2.4)); });
    out.push(obox('back wall', SET, 0, 2.6, BW + WT / 2, 2 * wallX(BW), 5.2, WT));
    [-1, 1].forEach(function (s) { out.push(obox(s < 0 ? 'stage-left wall' : 'stage-right wall', SET, s * (wallX(2.66) + 0.075), 2.6, 2.66, 0.15, 5.2, 5.1 / Math.cos(RAKE), -s * RAKE)); });
    out.push(obox('safe', OFF.safe, 0, 0.5, 0, 0.8, 1.0, 0.7));
    if ((api.values.floorSafe || 0) > 0.05) out.push(obox('floor safe, open (the hole)', SET, FS.x, 0.1, FS.z, FS.w, 0.2, FS.w));
    if ((api.values.officeDoor || 0) < 0.6) out.push(obox('office door (shut)', SET, OFFICE.x, 1.1, BW + 0.02, OFFICE.w, 2.25, 0.06));
    if ((api.values.elevator || 0) < 0.8) out.push(obox('elevator doors (shut)', SET, LIFT.x, 1.1, BW + 0.07, LIFT.w, 2.2, 0.06));
    return out;
  };

  /* ---------------------------------------------------------------- STATS AND CHECK */
  function visibleAll(o) { for (var a = o; a; a = a.parent) { if (!a.visible) return false; if (a === ROOT) return true; } return true; }
  api.stats = function () {
    var tris = 0, draws = 0, meshes = 0, tex = {}, mb = 0;
    ROOT.traverse(function (o) {
      if (!(o.isMesh || o.isPoints || o.isSprite) || !visibleAll(o)) return;
      if (o.isInstancedMesh && o.count === 0) return;
      draws += Array.isArray(o.material) ? o.material.length : 1; meshes++;
      if (o.isMesh) { var g = o.geometry, n = g.index ? g.index.count / 3 : g.attributes.position.count / 3; tris += n * (o.isInstancedMesh ? o.count : 1); }
      var ms = Array.isArray(o.material) ? o.material : [o.material];
      ms.forEach(function (m) { for (var k in m) { var v = m[k]; if (v && v.isTexture && !tex[v.uuid]) { tex[v.uuid] = 1; mb += (v.userData.bytes || 0); } }
        if (m.uniforms) for (var u in m.uniforms) { var tv = m.uniforms[u].value; if (tv && tv.isTexture && !tex[tv.uuid]) { tex[tv.uuid] = 1; mb += (tv.userData.bytes || 0); } } });
    });
    return { triangles: Math.round(tris), draws: draws, objects: meshes, textures: Object.keys(tex).length, textureMB: +(mb / 1048576).toFixed(1) };
  };
  var BUDGET = { triangles: 250000, textureMB: 60, draws: 300 };
  api.check = function () {
    var errors = [], warns = [], saved = JSON.parse(JSON.stringify(api.values)), savedLook = { name: CUR.name, k: CUR.k }, savedToys = JSON.parse(JSON.stringify(TOYS)), savedTrainOn = TRAIN.on, savedFL = JSON.parse(JSON.stringify(FL));
    var st = api.stats();
    if (st.triangles > BUDGET.triangles) errors.push('triangles ' + st.triangles + ' > ' + BUDGET.triangles);
    if (st.textureMB > BUDGET.textureMB) errors.push('textures ' + st.textureMB + ' MB > ' + BUDGET.textureMB);
    if (st.draws > BUDGET.draws) errors.push('draws ' + st.draws + ' > ' + BUDGET.draws);
    // every renderable: its effective visibility and where it is
    var list = []; ROOT.traverse(function (o) { if ((o.isMesh || o.isPoints || o.isSprite) && !o.userData.lamp) list.push(o); });
    function snap() { ROOT.updateMatrixWorld(true); return list.map(function (o) { var v = visibleAll(o), p = new V3(); o.getWorldPosition(p); if (o.geometry && o.geometry.boundingSphere && !o.isInstancedMesh) p = o.geometry.boundingSphere.center.clone().applyMatrix4(o.matrixWorld); return { v: v, p: p }; }); }
    var movers = [['train', 1, 400, 0.12], ['bearHead', 1, 60, 0.12], ['officeDoor', 1, 60, 0.12], ['safeDoor', 1, 60, 0.12], ['throne', 1, 60, 0.12], ['rug', 1, 60, 0.12], ['floorSafe', 1, 60, 0.12],
      ['elevator', 1, 60, 0.12], ['toyChest', 1, 60, 0.12], ['toysBow', 1, 60, 0.12], ['parcels', 1, 200, 0.25], ['gladysRibbon', 1, 40, 0.12]];
    var pops = 0, jumps = 0;
    movers.forEach(function (mv) {
      var prev = null;
      for (var i = 0; i <= mv[2]; i++) {
        api[mv[0]](mv[1] * i / mv[2]);
        var s = snap();
        if (prev) for (var j = 0; j < s.length; j++) {
          if (s[j].v !== prev[j].v) { var o = list[j], hiddenOK = TRAIN.cars.some(function (c) { return c.o === o || c.o.getObjectById(o.id); }); if (!hiddenOK) { pops++; if (pops < 8) errors.push('pop: ' + (o.name || o.parent.name) + ' changed visibility during ' + mv[0] + ' at ' + (i / mv[2]).toFixed(3)); } }
          else if (s[j].v && s[j].p.distanceTo(prev[j].p) > mv[3]) { jumps++; if (jumps < 8) errors.push('jump: ' + (list[j].name || list[j].parent.name) + ' moved ' + s[j].p.distanceTo(prev[j].p).toFixed(2) + ' m in one step of ' + mv[0]); }
        }
        prev = s;
      }
    });
    // the train: hidden only where nobody can see it (behind a wall or in a tunnel)
    for (var ti = 0; ti < 200; ti++) { api.train(ti / 200); TRAIN.cars.forEach(function (c) { if (c.hidden) { var p = c.o.position; if (!TRACK.hidden(p)) { errors.push('train car hidden in sight at t ' + (ti / 200).toFixed(3)); } } }); }
    // the looks: changing look changes no geometry (only light)
    var base0 = null, looks = Object.keys(LOOKS);
    looks.forEach(function (n) { [0, 0.5, 1].forEach(function (k) {
      api.look(n, k); var s = snap().map(function (q) { return q.v; });
      if (!base0) base0 = s; else for (var j = 0; j < s.length; j++) if (s[j] !== base0[j]) { pops++; errors.push('look ' + n + ' ' + k + ' changed the visibility of ' + (list[j].name || list[j].parent.name)); }
      for (var q = 0; q < NL; q++) { var C4 = SL.uSlCol.value[q], P4 = SL.uSlPos.value[q]; if (isNaN(C4.x + C4.y + C4.z + C4.w + P4.x + P4.y + P4.z)) errors.push('look ' + n + ' slot ' + q + ' is NaN'); }
    }); });
    // put everything back
    TOYS.bow = savedToys.bow; TOYS.levels = savedToys.levels; TOYS.turn = savedToys.turn; TOYS.jack = savedToys.jack; TOYS.dance = savedToys.dance; TOYS.danceAmt = savedToys.danceAmt; TOYS.carousel = savedToys.carousel;
    TRAIN.on = savedTrainOn; FL.on = savedFL.on; FL.from = savedFL.from; FL.to = savedFL.to;
    ['bearHead', 'officeDoor', 'safeDoor', 'throne', 'rug', 'floorSafe', 'elevator', 'toyChest', 'parcels', 'gladysRibbon'].forEach(function (n) { api[n](saved[n] || 0); });
    api.train(saved.train || 0); api.toysBow(savedToys.bow); api.look(savedLook.name.indexOf('>') < 0 ? savedLook.name : 'open', savedLook.k);
    if (warnings.length) warns = warns.concat(warnings);
    var res = { ok: errors.length === 0, errors: errors, warnings: warns, stats: st, budget: BUDGET, pops: pops, jumps: jumps, places: Object.keys(api.places).length };
    return res;
  };
  api.dispose = function () { if (ROOT.parent) ROOT.parent.remove(ROOT); disposables.forEach(function (d) { if (d && d.dispose) d.dispose(); }); for (var k in MATS) MATS[k].dispose(); };

  /* ---------------------------------------------------------------- FINISH: merge the static set, pose everything, first look */
  [TRAIN.group, BEAR.pivot, HORSE.pivot, CHEST.lid, THRONE.group, RUG.mesh, FS.door, OFF.leaf, OFF.door, OFF.lamp, LIFTP.needle, TC.hands, MANNEQUINS.gladys.group, JACK.group, BIGSOLDIER.group, CAROUSEL.spin, FS.beam, FLASH.beam].forEach(function (o) { if (o) o.userData.live = true; });
  LIFTP.leaves.forEach(function (l) { l.g.userData.live = true; });
  bake(SET);
  api.values = { train: 0, bearHead: 0, officeDoor: 0, safeDoor: 0, throne: 0, rug: 0, floorSafe: 0, elevator: 0, floorDial: 4, elevatorBulb: 'red', toyChest: 0, parcels: 0, gladysRibbon: 0, clock: 9 };
  placeTrain(0); poseRug(0); poseThrone(0); poseOffice(); poseLift(); poseParcels(0); poseToys(); api.clock(9);
  buildPlaces();
  api.look('open', 0);
  api.ready = Promise.all(pending).then(function () { return api; });
  api.warnings = warnings;
  return api;
}

root.PEMBERTONS_SCENERY = { build: build, STAGE: STAGE };
})(typeof window !== 'undefined' ? window : this);
