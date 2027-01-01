/* THE MAGIC SHOW: THE KIT  (assets/magic-show/kit.js)
   Geometry collected by material and merged; box truss with real chords, lacing and couplers; every fixture of the rig in six instanced meshes; its lenses, glows, beams and
   reflections in four more; every pixel of every batten in one. No lights are made here: all of it is its own light. Everything is in the design frame (plan.js). */
export function makeKit(THREE, opts = {}) {
  const bag = [], keep = o => { bag.push(o); return o; }, V = (x, y, z) => new THREE.Vector3(x, y, z), warnings = [];
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, rr = (a, b) => a + rnd() * (b - a);
  const TIME = { value: 0 }, HAZE = { value: 1 }, LIT = { value: 1 }, LOW = { value: 0 }, WORK = { value: 0 };                 // LIT 0: the blackout, not a glint left in any lens

  /* ---- an environment, so that aluminium, chrome and glass have something to reflect: long blue and warm strips in the dark, as the rig would be */
  let env = opts.envMap || null;
  if (!env && opts.renderer) {
    const s = new THREE.Scene(), bg = new THREE.BoxGeometry(1, 1, 1), put = (c, k, p, z) => { const m = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(...p); m.scale.set(...z); s.add(m); };
    put(0x05070f, 1, [0, 6, 0], [40, 16, 40]); put(0x3a62ff, 5, [0, 12, 6], [16, .3, .8]); put(0xffdcb0, 5, [6, 7, 14], [.8, 5, 1]); put(0xffdcb0, 3, [-7, 7, 14], [.8, 5, 1]); put(0x3f7bff, 4, [-13, 6, 2], [1, 7, .8]); put(0x3f7bff, 4, [13, 6, -2], [1, 7, .8]); put(0x9fc4ff, 2.4, [0, 9, -13], [12, .5, 1]);
    const pm = new THREE.PMREMGenerator(opts.renderer); env = keep(pm.fromScene(s, .03).texture); pm.dispose(); bg.dispose(); s.traverse(o => o.material && o.material.dispose());
  }

  /* ---- materials: colours come from the vertices, so one material serves many things */
  const MAT = {}, std = (name, p) => { const m = keep(new THREE.MeshStandardMaterial({ vertexColors: true, envMap: env, envMapIntensity: .5, ...p })); m.name = 'magic: ' + name; m.userData.env0 = m.envMapIntensity; MAT[name] = m; return m; };
  const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = keep(new THREE.CanvasTexture(c)); t.anisotropy = 4; return t; };
  const grain = canvas(256, 256, (g, w, h) => { const d = g.createImageData(w, h); for (let y = 0; y < h; y++) { const l = rnd() * 60; for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, v = 120 + l * .7 + rnd() * 50; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } } g.putImageData(d, 0, 0); }); grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  std('metal', { metalness: .9, roughness: .5, roughnessMap: grain, envMapIntensity: .75 });
  std('chrome', { metalness: 1, roughness: .07, envMapIntensity: 1.5 });
  std('paint', { metalness: .15, roughness: .55, envMapIntensity: .45 });
  std('gloss', { metalness: .25, roughness: .16, envMapIntensity: 1.0 });
  std('soft', { metalness: 0, roughness: .95, envMapIntensity: .12 });
  std('cloth', { metalness: .35, roughness: .42, side: THREE.DoubleSide, envMapIntensity: .8 });
  std('glass', { metalness: 0, roughness: .04, transparent: true, opacity: .13, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.6 });

  /* one material for everything that is not glass or cloth: how metallic, how rough and how bright its reflections are come from the vertices, so a whole piece is one draw */
  const MR = { metal: [.9, .42, .75], chrome: [1, .07, 1.5], paint: [.15, .55, .45], gloss: [.25, .16, 1], soft: [0, .95, .12] };
  { const m = std('solid', { metalness: 1, roughness: 1, envMapIntensity: 1 }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 mr; varying vec3 vMR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMR=mr;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMR;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=roughness*vMR.y;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=metalness*vMR.x;').replace('#include <envmap_physical_pars_fragment>', THREE.ShaderChunk.envmap_physical_pars_fragment.replaceAll('envMapIntensity', '(envMapIntensity*vMR.z)').replace('uniform float (envMapIntensity*vMR.z)', 'uniform float envMapIntensity')).replace('#include <envmap_common_pars_fragment>', THREE.ShaderChunk.envmap_common_pars_fragment); }; }

  /* ---- shapes; a Part gathers them by material, with a colour and a place */
  const col = new THREE.Color(), M4 = new THREE.Matrix4(), v = V(), Q = new THREE.Quaternion(), UP = V(0, 1, 0);
  const box = (w, h, d, b = 0) => { if (!b) return new THREE.BoxGeometry(w, h, d); const s = new THREE.Shape(), x = w / 2 - b, y = h / 2 - b; s.moveTo(-x, -y - b); s.lineTo(x, -y - b); s.lineTo(x + b, -y); s.lineTo(x + b, y); s.lineTo(x, y + b); s.lineTo(-x, y + b); s.lineTo(-x - b, y); s.lineTo(-x - b, -y); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelSize: 0, bevelThickness: b, bevelOffset: 0, bevelSegments: 1, steps: 1 }); g.translate(0, 0, -d / 2 + b); return g; };
  const cyl = (r, h, n = 12, r2 = r, open = false) => new THREE.CylinderGeometry(r2, r, h, n, 1, open);
  const lathe = (pts, n = 14) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n);
  const tube = (a, b, r, n = 6) => { const A = V(...a), B = V(...b), g = cyl(r, A.distanceTo(B), n, r, true); Q.setFromUnitVectors(UP, B.clone().sub(A).normalize()); g.applyQuaternion(Q); g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); return g; };
  const cable = (pts, r = .012, n = 14, k = 4) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(q => V(...q))), n, r, k);
  const ring = (R, r, n = 32, k = 6) => new THREE.TorusGeometry(R, r, k, n);
  const at = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz); g.translate(x, y, z); return g; };

  class Part {
    constructor(name) { this.name = name; this.group = new THREE.Group(); this.group.name = name; this.L = {}; }
    add(mat, geo, color = 0xffffff, ...place) { if (place.length) at(geo, ...place); (this.L[mat] || (this.L[mat] = [])).push([geo, color, this.tone || 0]); return this; }
    finish(extra) { if (!this.split) { const all = []; for (const k of Object.keys(MR)) if (this.L[k] && !(extra && k === 'metal')) { for (const e of this.L[k]) all.push([e[0], e[1], e[2], MR[k]]); delete this.L[k]; } if (all.length) this.L.solid = all; } for (const [mat, l] of Object.entries(this.L)) { const g = keep(merge(l)); if (extra) extra(g, mat); const m = new THREE.Mesh(g, MAT[mat]); m.name = this.name + ' ' + mat; m.castShadow = mat !== 'glass'; m.receiveShadow = true; this.group.add(m); (this.meshes || (this.meshes = {}))[mat] = m; } this.L = {}; return this; }
  }
  function merge(list) {
    let n = 0, ni = 0; for (const [g] of list) { n += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), C = new Float32Array(n * 3), T = new Float32Array(n), Q3 = list[0][3] ? new Float32Array(n * 3) : null, I = new (n > 65535 ? Uint32Array : Uint16Array)(ni); let o = 0, oi = 0;
    for (const [g, c, tn, mr] of list) { const k = g.attributes.position.count; if (Q3) for (let i = 0; i < k; i++) Q3.set(mr, (o + i) * 3); P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) U.set(g.attributes.uv.array, o * 2); col.set(c); T.fill(tn || 0, o, o + k); for (let i = 0; i < k; i++) { C[(o + i) * 3] = col.r; C[(o + i) * 3 + 1] = col.g; C[(o + i) * 3 + 2] = col.b; } if (g.index) for (let i = 0; i < g.index.count; i++) I[oi++] = g.index.array[i] + o; else for (let i = 0; i < k; i++) I[oi++] = i + o; o += k; g.dispose(); }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(N, 3)); G.setAttribute('uv', new THREE.BufferAttribute(U, 2)); G.setAttribute('color', new THREE.BufferAttribute(C, 3)); G.userData.tone = T; if (Q3) G.setAttribute('mr', new THREE.BufferAttribute(Q3, 3)); G.setIndex(new THREE.BufferAttribute(I, 1)); return G;
  }

  /* ---- BOX TRUSS between two points: four chords, a zigzag on each face, square frames at each bay, spigoted couplers every 2.5 m. up: which way one face looks */
  const ALU = 0xb9bec6, ALU2 = 0x9aa0a9, DARK = 0x17181c, CABLE = 0x08080a;
  function truss(part, a, b, w, o = {}) {
    const A = V(...a), B = V(...b), L = A.distanceTo(B), d = B.clone().sub(A).normalize(), up = V(...(o.up || [0, 0, 1])), s = up.clone().cross(d).normalize(), t = d.clone().cross(s), h = (o.h || w) / 2, k = w / 2, n = Math.max(1, Math.round(L / (o.bay || .52))), chord = o.chord || .024, lace = o.lace || .0115;
    const p = (i, j, u) => A.clone().addScaledVector(d, u).addScaledVector(s, i * k).addScaledVector(t, j * h).toArray(), C = [[-1, -1], [1, -1], [1, 1], [-1, 1]], m = o.mat || 'metal';
    for (const [i, j] of C) part.add(m, tube(p(i, j, 0), p(i, j, L), chord, 6), o.color || ALU);
    for (let q = 0; q <= n; q++) { const u = q / n * L; for (let f = 0; f < 4; f++) { const e = C[f], g = C[(f + 1) % 4]; if (q === 0 || q === n || (q + f) % 2 === 0) part.add(m, tube(p(...e, u), p(...g, u), q === 0 || q === n ? chord * .8 : lace, 4), o.color || ALU2); if (q < n) { const z = (q + f) % 2; part.add(m, tube(p(...(z ? e : g), u), p(...(z ? g : e), u + L / n), lace, 4), o.color || ALU2); } } }
    if (L > 3) for (let u = 2.5; u < L - .6; u += 2.5) for (const [i, j] of C) part.add(m, tube(p(i, j, u - .055), p(i, j, u + .055), chord * 1.5, 6), 0x7d828b);
  }
  /* A chain hoist on its shackle, the chain going up out of sight, and the bag that takes the rest of it */
  function motor(part, x, y, z, top = 9.6) { part.add('paint', box(.17, .30, .15, .03), 0x202329, x, y + .46, z).add('paint', cyl(.075, .10, 10), 0x33363c, x + .12, y + .46, z, 0, 0, Math.PI / 2).add('soft', cyl(.065, .26, 8, .09), 0x0b0b0d, x - .06, y + .20, z + .13).add('metal', tube([x, y, z], [x, y + .32, z], .012, 5), 0xc8a24a).add('metal', tube([x, y + .6, z], [x, top, z], .007, 4), 0x8d8f95).add('metal', ring(.03, .009, 8, 4), 0x9a9da3, x, y + .02, z); }

  /* ---- THE FIXTURES. A moving lamp is three instanced shapes (base, yoke, head); a wash has a flatter head; a blinder is one. Pan turns about the way it is hung, tilt is from there. */
  const F = {}, one = list => keep(merge(list));
  F.base = one([[at(box(.34, .13, .27), 0, -.32, 0), 0x1b1c21], [at(cyl(.10, .05, 8, .10, true), 0, -.235, 0), 0x101114], [at(box(.12, .05, .01), 0, -.32, .137), 0x2f5a86]]);
  F.yoke = one([[at(box(.40, .045, .12), 0, -.19, 0), 0x202126], [at(box(.045, .26, .12), -.19, -.07, 0), 0x202126], [at(box(.045, .26, .12), .19, -.07, 0), 0x202126]]);
  F.head = one([[lathe([[.001, -.21], [.095, -.20], [.125, -.13], [.125, -.05], [.140, -.03], [.140, .03], [.128, .05], [.118, .17], [.128, .19], [.128, .215], [.108, .215]], 8), 0x1d1e23]]);
  F.wash = one([[lathe([[.001, -.10], [.10, -.095], [.16, -.05], [.185, .01], [.192, .05], [.188, .085], [.170, .085], [.166, .065]], 11), 0x24252b]]);
  { const l = [[at(box(.225, .43, .15, .02), 0, 0, -.02), 0x15161a]]; for (const y of [-.105, .105]) l.push([at(lathe([[.05, -.02], [.082, .015], [.094, .055], [.099, .055], [.099, .02]], 9), 0, y, .035, Math.PI / 2), 0x8f949c]); l.push([at(box(.02, .47, .05), -.125, 0, -.02), 0x2a2c31], [at(box(.02, .47, .05), .125, 0, -.02), 0x2a2c31]); F.blind = one(l); }
  const KIND = { mini: { s: .88, head: 'head', lens: .108, reach: .20, base: 1 }, big: { s: 1.32, head: 'head', lens: .108, reach: .20, base: 1 }, foot: { s: 1.0, head: 'head', lens: .108, reach: .20, base: 1 }, wash: { s: 1.0, head: 'wash', lens: .166, reach: .075, base: 1 }, donut: { s: .62, head: 'wash', lens: .166, reach: .075, base: 0 }, blind: { s: 1, head: 'blind', lens: .078, reach: .085, base: 0 } };

  const slots = [], fixtures = [], groups = {};
  const HANG = { up: V(0, 1, 0), down: V(0, -1, 0), front: V(0, 0, 1), back: V(0, 0, -1) };
  /* add one: { group, tower?, ring?, index, kind, X, y, Z (the middle of its yoke), hang, dir: its rest aim, lens: how the lens looks (0 beam, 1 donut, 2 LED wash, 3 bulb), len, spread, bulbs } */
  function fixture(o) {
    const k = KIND[o.kind], hang = HANG[o.hang] || V(...(o.hang || [0, 1, 0])).normalize(), B = new THREE.Quaternion().setFromUnitVectors(UP, hang), Bi = B.clone().invert(), f = { ...o, k, pos: V(o.X, o.y, o.Z), at: [-o.X, o.y, -o.Z], dir: V(...(o.dir || [0, 0, 1])).normalize(), pan: 0, tilt: 0, level: 0, color: new THREE.Color(1, .82, .6), halo: new THREE.Color(0, .12, 1), haloLevel: 0, beam: 0, spread: o.spread || .05, len: o.len || 9, star: 0, tint: 0, slots: [], B };
    f.rest = f.dir.clone(); f.len0 = f.len; f.spread0 = f.spread; f.n = fixtures.length; for (const [bx, by] of o.bulbs || [[0, 0]]) { const s = { f, n: slots.length, bx, by }; slots.push(s); f.slots.push(s); }
    const angles = () => { v.copy(f.dir).applyQuaternion(Bi); f.tilt = Math.acos(Math.max(-1, Math.min(1, v.y))) / Math.PI * 180; f.pan = Math.atan2(v.x, v.z) / Math.PI * 180; }; angles();
    f.aim = (x, y, z) => { f.dir.set(x, y, z).normalize(); angles(); return f; };                                                              // a direction, design frame
    f.aimAt = (x, y, z) => { f.dir.set(-x, y, -z).sub(f.pos).normalize(); angles(); return f; };                                               // a point, contract frame
    f.point = (pan, tilt) => { f.pan = pan; f.tilt = tilt; const p = pan / 180 * Math.PI, t = tilt / 180 * Math.PI; f.dir.set(Math.sin(p) * Math.sin(t), Math.cos(t), Math.cos(p) * Math.sin(t)).applyQuaternion(B); return f; };
    f.set = p => { if (p.color !== undefined) Array.isArray(p.color) ? f.color.setRGB(...p.color) : f.color.set(p.color); if (p.halo !== undefined) Array.isArray(p.halo) ? f.halo.setRGB(...p.halo) : f.halo.set(p.halo); for (const q of ['level', 'haloLevel', 'beam', 'spread', 'len', 'star', 'tint']) if (p[q] !== undefined) f[q] = p[q]; if (p.pan !== undefined || p.tilt !== undefined) f.point(p.pan ?? f.pan, p.tilt ?? f.tilt); return f; };
    fixtures.push(f); (groups[o.group] || (groups[o.group] = [])).push(f); return f;
  }
  /* every pixel of the battens, the ring's tape and the emblem: a dot with a level and a colour */
  const dots = [], dotGroups = {}; function dot(group, X, y, Z, size, o = {}) { const d = { n: dots.length, X, y, Z, size, ...o }; dots.push(d); (dotGroups[group] || (dotGroups[group] = [])).push(d); return d; }

  const NOISE = /* glsl */`float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
    float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+vec2(17.1,9.2);a*=.5;}return s;}`;
  const shader = (name, p) => { const m = keep(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, ...p })); m.name = 'magic: ' + name; m.userData.lxSelf = true; MAT[name] = m; return m; };
  const END = '\n#include <colorspace_fragment>\n';

  /* the plain work light: flat white on whatever is solid, from above and a little from the front, instead of everything the show does to it. Called once, when every material is made */
  function workLit() { for (const m of Object.values(MAT)) if (m.isMeshStandardMaterial && !m.userData.workLit) { m.userData.workLit = true; const was = m.onBeforeCompile, floor = /: deck$/.test(m.name) ? .075 : .006; m.onBeforeCompile = (s, r) => { was.call(m, s, r); s.uniforms.uWork = WORK; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWkN;').replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\nvWkN=inverseTransformDirection(transformedNormal,viewMatrix);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWkN; uniform float uWork;').replace('#include <opaque_fragment>', '{ vec3 wn=normalize(vWkN)*(gl_FrontFacing?1.:-1.); outgoingLight=mix(outgoingLight,(diffuseColor.rgb*1.05+' + floor.toFixed(3) + ')*(.36+.44*max(wn.y,0.)+.26*max(-wn.z,0.)+.10*abs(wn.x)),uWork); }\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'magic ' + m.name; } }

  /* ---- building the instances once everything is declared, and writing them each frame */
  let live = null;
  function finishRig(root) {
    const n = slots.length, attr = s => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * s), s); a.setUsage(THREE.DynamicDrawUsage); return a; };
    const A = { iPos: attr(3), iDir: attr(3), iCol: attr(4), iHalo: attr(4), iPar: attr(4), iBeam: attr(4), iTint: attr(1) };   // iPar: lens radius, lens look, star, seed; iBeam: length, spread, level, r0
    const quad = new THREE.PlaneGeometry(2, 2), strip = new THREE.PlaneGeometry(2, 1, 1, 6), inst = (g, m, name, order) => { const G = keep(new THREE.InstancedBufferGeometry()); G.index = g.index; G.setAttribute('position', g.attributes.position); G.setAttribute('uv', g.attributes.uv); for (const k in A) G.setAttribute(k, A[k]); G.instanceCount = n; const o = new THREE.Mesh(G, m); o.name = name; o.frustumCulled = false; o.renderOrder = order; root.add(o); return o; };
    const HEAD = 'attribute vec3 iPos; attribute vec3 iDir; attribute vec4 iCol; attribute vec4 iHalo; attribute vec4 iPar; attribute vec4 iBeam; attribute float iTint;\n';
    /* the lens itself: a flat disc facing where the lamp points */
    const lens = shader('lens', { blending: THREE.NormalBlending, transparent: false, depthWrite: true, side: THREE.DoubleSide, uniforms: { lit: LIT }, vertexShader: HEAD + `varying vec2 q; varying vec4 c; varying vec4 h; varying float k;
      void main(){ vec3 d=normalize(iDir), s=normalize(abs(d.y)>.97?cross(vec3(0,0,1),d):cross(vec3(0,1,0),d)), u=cross(d,s); q=position.xy; c=iCol; h=iHalo; k=iPar.y; vec4 w=modelMatrix*vec4(iPos+(s*position.x+u*position.y)*iPar.x,1.); gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: NOISE + `uniform float lit; varying vec2 q; varying vec4 c; varying vec4 h; varying float k;
      void main(){ float r=length(q); if(r>1.) discard; float L=c.a, a=atan(q.y,q.x); vec3 glassy=(vec3(.012,.014,.02)+vec3(.05,.06,.09)*smoothstep(.55,.0,length(q-vec2(-.3,.4))))*lit; vec3 hot=mix(c.rgb,vec3(1.,.985,.94),.72); vec3 o;
        if(k<.5){ float core=smoothstep(.92,.05,r), rim=smoothstep(.86,.92,r); float fres=.90+.10*cos(r*46.); o=glassy+L*mix(c.rgb*.55,mix(c.rgb,vec3(1.,.97,.92),.55),core*core)*fres*(1.-rim*.75); }
        else if(k<1.5){ float leds=.55+.45*smoothstep(.2,.8,cos(a*12.)*.5+.5), rg=smoothstep(.30,.48,r)*smoothstep(.98,.80,r); float mid=smoothstep(.26,.10,r); vec3 w2=mix(c.rgb,vec3(1.,.93,.80),.34); float cell=smoothstep(.40,.95,cos(a*9.)*.5+.5), rim=smoothstep(.86,.90,r); vec3 body=mix(w2,c.rgb*.85,smoothstep(.45,.92,r))*rg*(.52+.50*cell)+c.rgb*.22*(1.-rg)+mix(c.rgb,vec3(1.,.93,.80),.50)*mid*.92; o=glassy+L*body*(1.-rim*.8)+h.rgb*h.a*smoothstep(.74,.88,r)*(1.-smoothstep(.93,.99,r))*.9; o*=1.-.22*smoothstep(.02,.0,abs(q.y-.34*q.x-.1))*(1.-L*.7); }
        else if(k<2.5){ vec2 g=q*5.2; g.x+=mod(floor(g.y),2.)*.5; float led=smoothstep(.46,.22,length(fract(g)-.5)); o=glassy+L*(c.rgb*.22+mix(c.rgb,hot,.35)*led*.95)+vec3(.05,.045,.06)*led*lit; }
        else { float core=smoothstep(1.02,.10,r)*(.86+.14*vn(q*7.)); o=(glassy*2.+vec3(.05,.045,.035)*smoothstep(.6,1.,r)*lit)+L*mix(c.rgb*.50,mix(c.rgb,vec3(1.,.96,.88),.52),core)*(1.-.55*smoothstep(.86,.98,r)); }
        gl_FragColor=vec4(o,1.);${END}}` });
    /* the glow round it: a card that faces the eye, brighter the more the lamp looks at it; star: thin rays, a patterned wheel in the haze. mirror: the same, laid on the shiny deck */
    const glowV = mirror => HEAD + `varying vec2 q; varying vec4 c; varying vec4 h; varying float g; varying float st; varying float sd;
      void main(){ q=position.xy; vec4 w=modelMatrix*vec4(iPos,1.); vec3 e=cameraPosition-w.xyz; e=normalize(e); vec3 d=normalize(mat3(modelMatrix)*iDir); g=mix(.10,1.,smoothstep(-.15,.85,dot(d,e))); c=iCol; h=iHalo; st=iPar.z; sd=iPar.w;
        float R=iPar.x*(3.4+1.8*c.a)*(1.+st*3.4); vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), u=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); vec3 p=w.xyz+e*(.05+iPar.x*.6);
        ${mirror ? `float fl=(modelMatrix*vec4(0.,0.,0.,1.)).y+.015, H=w.y-fl, C=cameraPosition.y-fl; vec3 m=vec3(w.x,fl-H,w.z); float k=C/(C+H); p=mix(cameraPosition,m,k); vec3 loc=(inverse(modelMatrix)*vec4(p,1.)).xyz; float on=step(abs(loc.x),9.1)*smoothstep(.12,-.05,loc.z)*step(-11.2,loc.z)*step(0.,H)*step(0.,C); g=on*(.35+.65*g)*exp(-H*.22); vec3 gr=normalize(vec3(p.x-cameraPosition.x,0.,p.z-cameraPosition.z)); r=normalize(cross(gr,vec3(0.,1.,0.))); u=gr; R=iPar.x*1.8*k; p+=vec3(0.,.004,0.)+r*position.x*R+u*position.y*R*(4.+H*2.2);` : 'p+=(r*position.x+u*position.y)*R;'}
        if(c.a+h.a<.004||g<.004) p=vec3(0.,-999.,0.); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
    const glowF = mirror => NOISE + `uniform float haze; varying vec2 q; varying vec4 c; varying vec4 h; varying float g; varying float st; varying float sd;
      void main(){ float r=length(q); if(r>1.) discard; float e=1.-r; ${mirror ? 'vec3 o=(c.rgb*c.a*.16+h.rgb*h.a*.10)*e*e*g;' : `float s1=1.+st*3.4; float core=exp(-r*r*s1*s1*20.)*.55, wide=pow(e,2.6)*.26/(1.+st*30.); vec3 o=c.rgb*c.a*(core+wide)*g+h.rgb*h.a*pow(e,2.2)*.13*(.4+.6*g);
        if(st>.01){ float a=atan(q.y,q.x)/6.2832; float ry=pow(vn(normalize(q)*9.+sd*31.),3.)*1.5+pow(abs(sin((a+sd)*3.1416*17.)),14.)*.6; ry*=smoothstep(.03,.08,r)*pow(e,3.4); o+=c.rgb*vec3(.55,.80,1.)*ry*min(st,1.)*c.a*.040*haze; }`}
        gl_FragColor=vec4(o,1.);${END}}`;
    const glow = shader('glow', { uniforms: { haze: HAZE }, vertexShader: glowV(false), fragmentShader: glowF(false) }), mirr = shader('reflections', { uniforms: { haze: HAZE }, vertexShader: glowV(true), fragmentShader: glowF(true) });
    /* a beam in haze: a strip along the beam that turns about it to face the eye, soft across, fading along, with the smoke drifting through */
    const beam = shader('beams', { side: THREE.DoubleSide, uniforms: { t: TIME, haze: HAZE }, vertexShader: HEAD + `varying vec2 q; varying vec4 c; varying float lv; varying vec3 wp; varying float ln;
      void main(){ float u=position.y+.5; q=vec2(position.x,u); c=vec4(mix(iCol.rgb,iHalo.rgb,iTint),iCol.a); vec3 d=normalize(mat3(modelMatrix)*iDir); vec3 b=(modelMatrix*vec4(iPos,1.)).xyz; vec3 p=b+d*iBeam.x*u; vec3 e=cameraPosition-p; vec3 s=cross(d,normalize(e)); float sl=length(s); s/=max(sl,.001); float r=iBeam.w+iBeam.x*u*iBeam.y; p+=s*position.x*r; lv=iBeam.z*c.a*smoothstep(.0,.35,sl); ln=iBeam.x; wp=p; if(lv<.003) p=vec3(0.,-999.,0.); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: NOISE + `uniform float t; uniform float haze; varying vec2 q; varying vec4 c; varying float lv; varying vec3 wp; varying float ln;
      void main(){ float x=min(1.,abs(q.x)), e=1.-x*x; float al=clamp(1.-q.y,0.,1.); float across=.72*exp(-x*x*(7.-3.*q.y))*e+.34*e*e*e; float along=al*al*(.22+.78*exp(-q.y*ln*.34))*smoothstep(0.,.02,q.y); float big=fbm(vec2(wp.x*.42+wp.z*.3+t*.05,wp.y*.5-t*.03)), fine=fbm(vec2(wp.x*1.9-t*.11,wp.y*2.1+wp.z*1.3+t*.05)); float sm=smoothstep(.12,.88,big)*1.15*(.72+.5*fine)+.10; vec3 cc=mix(c.rgb*vec3(.80,.90,1.),mix(c.rgb,vec3(1.,.98,.95),.30),exp(-q.y*ln*1.3)*e); gl_FragColor=vec4(cc*across*along*sm*lv*haze*.62,1.);${END}}` });
    const o = { lens: inst(quad, lens, 'lenses', 0), mirror: inst(quad, mirr, 'reflections', 3), beam: inst(strip, beam, 'beams', 6), glow: inst(quad, glow, 'glows', 7) };
    /* the bodies */
    const bodies = {}, use = { base: [], yoke: [], head: [], wash: [], blind: [] }; for (const f of fixtures) { if (f.bare) continue; use[f.k.head].push(f); if (f.k.base) { use.base.push(f); use.yoke.push(f); } }
    for (const [k, l] of Object.entries(use)) if (l.length) { const m = new THREE.InstancedMesh(F[k], MAT.paint, l.length); m.name = 'fixture ' + k; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); root.add(m); bodies[k] = { m, l }; }
    /* the pixels */
    const nd = dots.length, dp = new Float32Array(nd * 4), dd = new Float32Array(nd * 3), dc = new THREE.InstancedBufferAttribute(new Float32Array(nd * 4), 4); dc.setUsage(THREE.DynamicDrawUsage); dots.forEach((d, i) => { dp.set([d.X, d.y, d.Z, d.size], i * 4); dd.set(d.dir || [0, 0, 1], i * 3); });
    const DG = keep(new THREE.InstancedBufferGeometry()); DG.index = quad.index; DG.setAttribute('position', quad.attributes.position); const dpA = new THREE.InstancedBufferAttribute(dp, 4); dpA.setUsage(THREE.DynamicDrawUsage); DG.setAttribute('iPos', dpA); DG.setAttribute('iDir', new THREE.InstancedBufferAttribute(dd, 3)); DG.setAttribute('iCol', dc); DG.instanceCount = nd;
    const dm = shader('pixels', { uniforms: {}, vertexShader: `attribute vec4 iPos; attribute vec3 iDir; attribute vec4 iCol; varying vec2 q; varying vec4 c; void main(){ q=position.xy; c=iCol; vec4 w=modelMatrix*vec4(iPos.xyz,1.); vec3 e=normalize(cameraPosition-w.xyz); c.a*=mix(.25,1.,smoothstep(-.1,.6,dot(normalize(mat3(modelMatrix)*iDir),e))); vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), u=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); vec3 p=w.xyz+e*.05+(r*q.x+u*q.y)*iPos.w*3.2; if(c.a<.004) p=vec3(0.,-999.,0.); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: `varying vec2 q; varying vec4 c; void main(){ float r=length(q); if(r>1.) discard; float core=smoothstep(.34,.20,r), g=pow(1.-r,2.0)*.42; gl_FragColor=vec4((mix(c.rgb,vec3(1.),.55)*core*.95+c.rgb*g)*c.a,1.);${END}}` });
    const dotsMesh = new THREE.Mesh(DG, dm); dotsMesh.name = 'pixels'; dotsMesh.frustumCulled = false; dotsMesh.renderOrder = 7; root.add(dotsMesh);
    live = { A, o, bodies, dc, dp: dpA, dotsMesh, n, nd }; return live;
  }
  /* a lamp or a pixel with `on` (an Object3D straight under the design frame) rides on it */
  const R0 = V(), carry = (o, p, d) => { if (!o) return true; const c = Math.cos(o.rotation.y), s = Math.sin(o.rotation.y); if (p && (o.scale.x !== 1 || o.scale.y !== 1 || o.scale.z !== 1)) p.multiply(o.scale); /* (folded up: only while it is loaded out) */ if (p) p.set(p.x * c + p.z * s + o.position.x, p.y + o.position.y, -p.x * s + p.z * c + o.position.z); if (d) d.set(d.x * c + d.z * s, d.y, -d.x * s + d.z * c); return o.visible; };
  const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), FP = V(), X1 = V(1, 0, 0), S3 = V(), P3 = V(), side = V(), O0 = V(0, 0, 0);
  /* what else is lit while the slow chase goes round is held down, so that the chase is what moves: by group */
  const HOLD = { blinders: .22, 'floor movers': .50, 'low movers': .60, ring: .65, 'truss washes': .75, overhead: .7 };
  function write() {
    if (!live) return; if (api.before) api.before(); const out = api.work ? 0 : 1, dim = f => out * (f.gain === undefined ? 1 : f.gain) * (!api.chase ? 1 : 1 - api.chase * (1 - (f.run === undefined ? (HOLD[f.group] ?? 1) : api.wave(f)))); const block = api.block; const { A, bodies, dc } = live, set3 = (a, i, x, y, z) => { const r = a.array; r[i * 3] = x; r[i * 3 + 1] = y; r[i * 3 + 2] = z; }, set4 = (a, i, x, y, z, w) => { const r = a.array; r[i * 4] = x; r[i * 4 + 1] = y; r[i * 4 + 2] = z; r[i * 4 + 3] = w; };
    for (const f of fixtures) { const k = f.k, d = R0.copy(f.dir), blind = k.head === 'blind', seen = carry(f.on, FP.copy(f.pos), d); for (const s of f.slots) { P3.copy(FP).addScaledVector(d, k.reach * k.s); if (blind) { side.crossVectors(UP, d).normalize(); P3.addScaledVector(side, s.bx); side.crossVectors(d, side); P3.addScaledVector(side, s.by); } set3(A.iPos, s.n, P3.x, P3.y, P3.z); set3(A.iDir, s.n, d.x, d.y, d.z); set4(A.iCol, s.n, f.color.r, f.color.g, f.color.b, seen ? f.level * dim(f) : 0); set4(A.iHalo, s.n, f.halo.r, f.halo.g, f.halo.b, f.haloLevel * (api.chase ? dim(f) : out)); set4(A.iPar, s.n, k.lens * k.s, f.lens || 0, f.star, (f.n * .371) % 1); set4(A.iBeam, s.n, block !== null && FP.z < block && d.z > .01 ? Math.min(f.len, (block - FP.z) / d.z) : f.len, f.spread, f.beam, k.lens * k.s * .85); A.iTint.array[s.n] = f.tint; } }
    for (const k in A) A[k].needsUpdate = true;
    for (const [k, b] of Object.entries(bodies)) { b.l.forEach((f, i) => { const s = f.k.s * (f.on ? Math.min(1, f.on.scale.x, f.on.scale.y) : 1); S3.set(s, s, s); if (k === 'blind') q1.setFromRotationMatrix(M4.lookAt(f.dir, O0, UP)); else if (!f.k.base) q1.setFromUnitVectors(UP, f.dir); else { q1.copy(f.B); if (k !== 'base') q1.multiply(q2.setFromAxisAngle(UP, f.pan / 180 * Math.PI)); if (k !== 'base' && k !== 'yoke') q1.multiply(q2.setFromAxisAngle(X1, f.tilt / 180 * Math.PI)); } carry(f.on, FP.copy(f.pos), null); b.m.setMatrixAt(i, M4.compose(FP, q1, S3)); }); b.m.instanceMatrix.needsUpdate = true; }
    let last = 0; for (const d of dots) { const i = d.n * 4; let vis = true; if (d.on) { P3.set(d.X, d.y, d.Z); vis = carry(d.on, P3, null); live.dp.setXYZW(d.n, P3.x, P3.y, P3.z, d.size); live.dp.needsUpdate = true; } dc.array[i] = d.r || 0; dc.array[i + 1] = d.g || 0; dc.array[i + 2] = d.b || 0; dc.array[i + 3] = vis ? (d.level || 0) * out : 0; if (vis) last = d.n + 1; } live.dotsMesh.geometry.instanceCount = last; /* (the newest pieces' bulbs are the last in the list: none are drawn for a piece that is not there) */ dc.needsUpdate = true; if (api.after) api.after(dim);
  }
  /* block: a cloth at this Z (design frame) stops every beam that comes from behind it */
  const api = { block: null, work: 0, chase: 0, chaseT: 0,
    /* the slow chase round the three main trusses: one run of lamps, a fifth of the way long, goes up one tower, over the header and down the other in eighteen seconds, with a soft tail behind it; the
       rest stay lit, very low. Each truss is a third of a round behind the one before it */
    wave(f) { const p = api.chaseT / 18 + (f.main - 1) / 3 - f.run, u = p - Math.floor(p), up = Math.min(1, u / .05), k = u < .20 ? up * up * (3 - 2 * up) : Math.pow(Math.max(0, 1 - (u - .20) / .36), 1.8); return .07 + .93 * k; },
     THREE, bag, keep, V, warnings, rnd, rr, TIME, HAZE, LIT, LOW, WORK, workLit, env, MAT, canvas, box, cyl, lathe, tube, cable, ring, at, Part, merge, truss, motor, ALU, ALU2, DARK, CABLE, fixture, fixtures, groups, dot, dots, dotGroups, shader, NOISE, END, finishRig, write, KIND }; return api;
}
