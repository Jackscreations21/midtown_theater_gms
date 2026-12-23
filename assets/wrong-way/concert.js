/* WRONG WAY: THE CONCERT (assets/wrong-way/concert.js) — the band's lighting rig, playing. Twenty-two moving lights in three rows, five
   blinders, ten uplights on the wall, six LED banners, eight light tubes, the painted sun, the smoke: all faked with emissive and
   additive meshes (no real light: the page allows none in a set), eleven draws. scenery-act2.js makes it and calls set(…) from its
   setScene. The looks and their cues are concert-songs.js; the beats and loudness concert-beats.js; the metalwork concert-gear.js.
     const c = makeConcert({ THREE, kit, parent, sun, blockMap, D, PLAN }); c.set(id, t, { T, hem, rest });
   Everything is a pure function of (id, t): no clock, no random numbers, so a seek gives the picture playing gives.
   Materials here carry `opacity 0`: the page's light pass leaves out see-through things by that number; the shaders do not use it. */
import { GRID } from './concert-beats.js';
import { BASE, SONGS, REST, BOWS } from './concert-songs.js';
import { RIG, BANNERS, TUBES, RISER } from './concert-gear.js';

const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs;
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, u) => a + (b - a) * u, sm = u => { u = clamp(u); return u * u * (3 - 2 * u); };
const H = (i, k) => { const s = sin(i * 127.1 + k * 311.7 + 17.3) * 43758.5453; return s - Math.floor(s); };                    // a fixed dice throw: the same every run
const PICTURE = { bars: 0, waves: 1, rings: 2, scan: 3, embers: 4, water: 5, motes: 6, rays: 7 };
const WASH = 10;

/* ---- the beat under t: beats from the first one (negative before it), and how loud the recording is there, 0…1 */
export function beatAt(id, t) {
  const G = GRID[id]; if (!G) return t * 1.5; const A = G.at, n = A.length - 1; if (t < A[0]) return (t - A[0]) / (A[1] - A[0]) * 8;
  let a = 0, b = n; while (b - a > 1) { const m = (a + b) >> 1; if (A[m] <= t) a = m; else b = m; } return (a + (t - A[a]) / (A[b] - A[a])) * 8;
}
function loud(id, beat) { const G = GRID[id]; if (!G) return 0.6; const L = G.lv, at = i => (L.charCodeAt(clamp(i, 0, L.length - 1)) - 48) / 9, i = Math.floor(beat), f = sm(beat - i); return lerp((at(i - 1) + at(i)) / 2, (at(i) + at(i + 1)) / 2, f); }
const timeOf = (id, beat) => { const A = GRID[id].at, i = clamp(Math.floor(beat / 8), 0, A.length - 2); return A[i] + (A[i + 1] - A[i]) * (beat / 8 - i); };

export function makeConcert({ THREE, kit, parent, sun, blockMap, D, PLAN }) {
  const group = new THREE.Group(); group.name = 'ww2: the concert'; parent.add(group); const mats = [], geos = [], meshes = [];
  const lin = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };

  /* ---- THE PROGRAMME, made ready: every look whole, every cue on its nearest beat */
  const ready = (o, pal) => { const q = { ...BASE, ...o }, C = (s, i) => pal[s[i % s.length]]; return { ...q, lm: PICTURE[q.lm], cB: [C(q.cb, 0), C(q.cb, 1)], cF: [C(q.cf, 0), C(q.cf, 1)], cO: [C(q.co, 0), C(q.co, 1)], cW: [C(q.cw, 0), C(q.cw, 1)], cT: [C(q.ct, 0), C(q.ct, 1)], cL: [C(q.cl, 0), C(q.cl, 1)], cS: pal.S }; };
  const pals = p => Object.fromEntries(Object.entries(p).map(([k, v]) => [k, lin(v)])), PROG = {};
  for (const [id, S] of Object.entries(SONGS)) { const pal = pals(S.pal), looks = Object.fromEntries(Object.entries(S.looks).map(([k, o]) => [k, ready(o, pal)]));
    PROG[id] = { on: S.on, off: S.off, out: S.out, pal, cues: S.cues.map(([t, n, fade = 0.5, hit = 0, strobe = 0], i) => ({ t: i ? timeOf(id, Math.max(0, Math.round(beatAt(id, t)))) : t, look: looks[n], name: n, fade, hit, strobe })) }; }
  const restLook = ready(REST.look, pals(REST.pal)), bowLook = ready(BOWS.look, pals(BOWS.pal));

  /* ---- THE MESHES */
  const VN = 'float h1(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); } float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h1(i), h1(i + vec3(1,0,0)), f.x), mix(h1(i + vec3(0,1,0)), h1(i + vec3(1,1,0)), f.x), f.y), mix(mix(h1(i + vec3(0,0,1)), h1(i + vec3(1,0,1)), f.x), mix(h1(i + vec3(0,1,1)), h1(i + vec3(1,1,1)), f.x), f.y), f.z); }\n';
  const U = { uT: { value: 0 }, uB: { value: 0 }, uHem: { value: 9 }, uSmoke: { value: 0.5 } }, END = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
  const shader = (name, vs, fs, un, o = {}) => { const m = new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: { ...U, ...un }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, ...o }); m.opacity = 0; m.name = 'ww2 concert: ' + name; mats.push(m); return m; };
  const add = (g, m, name, order) => { const me = new THREE.Mesh(g, m); me.name = 'ww2 concert: ' + name; me.renderOrder = order; me.frustumCulled = false; me.raycast = () => {}; me.userData.noCollide = true; geos.push(g); group.add(me); meshes.push(me); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 5, 0), 20); g.boundingBox = new THREE.Box3(new THREE.Vector3(-8, 2.8, 2), new THREE.Vector3(8, 7.5, 5.3)); return me; };
  const inst = (base, n, at) => { const g = new THREE.InstancedBufferGeometry(); g.index = base.index; for (const k in base.attributes) g.setAttribute(k, base.attributes[k]); g.instanceCount = n; const A = {}; for (const k in at) { A[k] = new Float32Array(n * at[k]); const b = new THREE.InstancedBufferAttribute(A[k], at[k]); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); } g.userData.A = A; return g; };
  const touch = g => { for (const k in g.userData.A) g.attributes[k].needsUpdate = true; };

  // the heads: [row, i, s −1…1, x, y, z, up]
  const HEADS = []; for (const row of ['back', 'front', 'floor']) RIG[row].x.forEach((x, i, a) => HEADS.push({ row, i, n: a.length, s: x / Math.max(...a), x, y: RIG[row].y, z: RIG[row].z, up: RIG[row].up }));
  const NH = HEADS.length, NB = RIG.blind.x.length * 4, NW = WASH, CELLS = []; for (const x of RIG.blind.x) for (const i of [-1, 1]) for (const j of [-1, 1]) CELLS.push([x + i * 0.125, RIG.blind.y + j * 0.125 * cos(0.12), RIG.blind.z - 0.004]);
  const DROP = 0.24;                                                                         // the clamp to the head's pivot
  // 1, 2: the yokes and the heads
  const KM = (name, src) => { const m = src.clone(); m.name = 'ww2 concert: ' + name; mats.push(m); return m; }, metal = KM('heads', kit.M.gloss); metal.roughness = 0.42;
  const part = (f, n, name) => { const b = new kit.Build(); f(b); const g = kit.merge(Object.values(b.parts)[0], 1), me = new THREE.InstancedMesh(g, metal, n); me.name = 'ww2 concert: ' + name; me.frustumCulled = false; me.instanceMatrix.setUsage(THREE.DynamicDrawUsage); me.raycast = () => {}; me.userData.noCollide = true; group.add(me); meshes.push(me); return me; };
  const yokes = part(b => { b.box('gloss', 0x1b1c20, 0.34, 0.05, 0.13, 0, DROP - 0.03, 0, 0, 0, 0, 0.018); for (const s of [-1, 1]) { b.box('gloss', 0x1b1c20, 0.045, 0.3, 0.12, s * 0.165, DROP - 0.16, 0, 0, 0, 0, 0.018); b.cyl('gloss', 0x33363b, 0.05, 0.05, 0.03, s * 0.187, 0, 0, 8, 0, Math.PI / 2); } }, NH, 'yokes');
  const heads = part(b => { b.add('gloss', 0x202227, kit.lathe([[0, -0.19], [0.085, -0.178], [0.122, -0.08], [0.128, 0.07], [0.14, 0.11], [0.138, 0.178], [0.114, 0.178], [0.108, 0.15]], 14)); b.add('gloss', 0x4a4e55, kit.ring(0.133, 0.009, 4, 14), 0, 0.12, 0, 0, Math.PI / 2); for (let i = 0; i < 3; i++) b.box('gloss', 0x2c2f35, 0.014, 0.09, 0.05, 0.122 * cos(i * TAU / 3 + 0.5), -0.05, 0.122 * sin(i * TAU / 3 + 0.5), -(i * TAU / 3 + 0.5), 0, 0, 0.004); }, NH, 'moving heads');
  // 3: every lamp's glass
  const glassG = new THREE.CircleGeometry(1, 16); geos.push(glassG); const glassM = new THREE.MeshBasicMaterial({ color: 0xffffff }); glassM.name = 'ww2 concert: glass'; mats.push(glassM);
  const glass = new THREE.InstancedMesh(glassG, glassM, NH + NB); glass.name = 'ww2 concert: glass'; glass.frustumCulled = false; glass.raycast = () => {}; glass.userData.noCollide = true; group.add(glass); meshes.push(glass); glass.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array((NH + NB) * 3), 3); glass.instanceColor.setUsage(THREE.DynamicDrawUsage);

  // 4: the beams. One cone, opened and aimed in the vertex shader; bright down its middle, gone at its edge, curling with the smoke
  const cone = new THREE.CylinderGeometry(1, 1, 1, 28, 1, true); cone.translate(0, 0.5, 0); geos.push(cone);
  const beamG = inst(cone, NH, { iO: 3, iD: 3, iC: 3, iS: 4 });
  const beamM = shader('beams', `attribute vec3 iO, iD, iC; attribute vec4 iS; varying vec3 vP, vN, vC, vD, vE0; varying float vS, vL, vE, vA;
    void main(){ vec3 d = iD, u = normalize(cross(abs(d.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0), d)), w = cross(u, d); vS = position.y; vL = iS.z; vE = iS.w; vD = d; vC = iC; vec3 r = u * normal.x + w * normal.z; vN = r; vA = atan(normal.z, normal.x); vE0 = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
      float s = max(max(iC.r, iC.g), iC.b) > 0.0005 ? 1.0 : 0.0; vP = iO + (d * position.y * iS.z + r * (iS.x + iS.y * iS.z * position.y)) * s; gl_Position = projectionMatrix * modelViewMatrix * vec4(vP, 1.0); }`,
    VN + `uniform float uT, uHem, uSmoke; varying vec3 vP, vN, vC, vD, vE0; varying float vS, vL, vE, vA;
    void main(){ if (vP.z < 1.88 && vP.y > uHem) discard; vec3 v = vE0 - vP; float far = length(v); v -= vD * dot(v, vD); float k = clamp(dot(vN, normalize(v)), 0.0, 1.0);
      float m = vS * vL, body = 0.35 * k * k + 0.65 * pow(k, 5.0), fall = 1.0 / (1.0 + m * 0.28) + 1.1 * exp(-m * 3.2), end = mix(1.0, pow(1.0 - vS, 1.4), vE);
      float smoke = mix(1.0, 0.35 + 1.25 * vn(vP * vec3(0.8, 1.1, 0.8) + vec3(uT * 0.16, -uT * 0.05, uT * 0.07)), 0.75), rib = 0.86 + 0.14 * sin(vA * 7.0 + uT * 0.4);
      float low = smoothstep(2.75, 3.35, vP.y), front = smoothstep(-8.0, 0.5, vP.z), near = smoothstep(0.4, 2.5, far);
      gl_FragColor = vec4(vC * body * fall * end * smoke * rib * low * front * near, 1.0);${END}}`, {});
  add(beamG, beamM, 'beams', 6);

  // 5: the glare of every lamp that looks our way
  const quad = new THREE.PlaneGeometry(2, 2); geos.push(quad);
  const glareG = inst(quad, NH + NB, { iO: 3, iD: 3, iC: 3, iS: 2 });
  add(glareG, shader('glare', `attribute vec3 iO, iD, iC; attribute vec2 iS; varying vec2 vQ; varying vec3 vC; void main(){ vec4 c = modelViewMatrix * vec4(iO, 1.0); vec3 d = normalize((modelViewMatrix * vec4(iD, 0.0)).xyz), e = normalize(-c.xyz); float a = clamp(dot(d, e), 0.0, 1.0), f = 0.16 + 0.84 * pow(a, iS.y);
      float on = max(max(iC.r, iC.g), iC.b) > 0.0005 ? 1.0 : 0.0; vC = iC * f; c.xyz += e * 0.2; c.xy += position.xy * iS.x * (0.65 + 0.5 * f) * on; vQ = position.xy; gl_Position = projectionMatrix * c; }`,
    `varying vec2 vQ; varying vec3 vC; void main(){ float r = length(vQ); if (r > 1.0) discard; float g = exp(-r * r * 9.0) * 0.55 + exp(-r * r * 90.0) * 0.6 + 0.05 * pow(1.0 - r, 2.0); g += 0.07 * exp(-abs(vQ.y) * 18.0) * pow(1.0 - r, 2.5); gl_FragColor = vec4(vC * g * smoothstep(1.0, 0.75, r), 1.0);${END}}`, {}), 'glare', 8);

  // 6: where a beam lands: on the deck, or on the wall
  const poolG = inst(quad, NH, { iO: 3, iU: 3, iV: 3, iC: 3 });
  add(poolG, shader('pools', 'attribute vec3 iO, iU, iV, iC; varying vec2 vQ; varying vec3 vC; void main(){ vQ = position.xy; vC = iC; gl_Position = projectionMatrix * modelViewMatrix * vec4(iO + iU * position.x + iV * position.y, 1.0); }',
    `varying vec2 vQ; varying vec3 vC; void main(){ float r = length(vQ); if (r > 1.0) discard; float g = smoothstep(1.0, 0.45, r) * (0.75 + 0.25 * smoothstep(0.55, 0.7, r)); gl_FragColor = vec4(vC * g, 1.0);${END}}`, {}, { side: THREE.DoubleSide }), 'pools', 3);

  // 7: the wall's uplights and the sun's halo, on the painted block
  const wallG = new THREE.PlaneGeometry(16, D.wallTop - D.deck); wallG.rotateY(Math.PI); wallG.translate(0, (D.wallTop + D.deck) / 2, D.z1 - 0.053);
  const uW = Array.from({ length: NW }, () => new THREE.Vector3()), uSun = new THREE.Vector4();
  add(wallG, shader('wall', 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    VN + `uniform sampler2D uMap; uniform vec3 uW[${NW}]; uniform vec4 uSun; uniform float uT; varying vec3 vP;
    void main(){ vec3 tex = texture2D(uMap, vP.xy / 1.6).rgb; tex *= tex; float h = (vP.y - ${D.deck.toFixed(2)}) / ${(D.wallTop - D.deck).toFixed(2)}; vec3 c = vec3(0.0);
      for (int i = 0; i < ${NW}; i++) { float x = -7.2 + 1.6 * float(i), w = 0.26 + 0.72 * h, q = (vP.x - x) / w; c += uW[i] * exp(-q * q) * (0.13 + 1.1 * exp(-h * 2.3)) * smoothstep(0.0, 0.05, h + 0.02); }
      vec2 s = vP.xy - vec2(${PLAN.sun.x.toFixed(2)}, ${(PLAN.sun.y - 0.06).toFixed(2)}); float r = length(s), a = atan(s.y, s.x); c += uSun.rgb * (exp(-max(r - 0.95, 0.0) * 1.7) * 0.5 + 0.3 * exp(-max(r - 0.9, 0.0) * 0.6) * pow(0.5 + 0.5 * sin(a * 13.0 + uSun.w), 3.0));
      c *= 0.82 + 0.36 * vn(vec3(vP.xy * 0.7, uT * 0.12)); gl_FragColor = vec4(c * tex, 1.0);${END}}`, { uMap: { value: blockMap }, uW: { value: uW }, uSun: { value: uSun } }), 'wall light', 1);

  // 8: the LED banners, the light tubes, the riser's edge. iK: x kind (0 banner, 1 tube), y which, z along it 0…1
  const Lm = { p: [], k: [], ix: [] }, face = (x0, x1, y0, y1, z, kind, n, along) => { const o = Lm.p.length / 3; Lm.p.push(x0, y0, z, x1, y0, z, x1, y1, z, x0, y1, z); Lm.k.push(kind, n, 0, kind, n, along === 'x' ? 1 : 0, kind, n, 1, kind, n, along === 'x' ? 0 : 1); Lm.ix.push(o, o + 2, o + 1, o, o + 3, o + 2); };
  BANNERS.forEach((b, i) => face(b.x - b.w / 2, b.x + b.w / 2, b.y0, b.y1, b.z, 0, i, 'y')); TUBES.forEach((b, i) => face(b.x - 0.022, b.x + 0.022, b.y0, b.y1, b.z, 1, i, 'y')); face(-RISER.x + 0.02, RISER.x - 0.02, D.deck + 0.225, D.deck + 0.255, RISER.z0 - 0.004, 1, 3.5, 'x');
  const ledG = new THREE.BufferGeometry(); ledG.setAttribute('position', new THREE.Float32BufferAttribute(Lm.p, 3)); ledG.setAttribute('iK', new THREE.Float32BufferAttribute(Lm.k, 3)); ledG.setIndex(Lm.ix);
  const UL = { uP: { value: new THREE.Vector4() }, uLv: { value: 0 }, uC1: { value: new THREE.Vector3() }, uC2: { value: new THREE.Vector3() }, uC3: { value: new THREE.Vector3() }, uC4: { value: new THREE.Vector3() }, uTb: { value: new THREE.Vector4() }, uT1: { value: new THREE.Vector3() }, uT2: { value: new THREE.Vector3() } };   // uP: picture, the one before, how far between, bars a turn; uTb: level, chase, bar
  add(ledG, shader('LED', 'attribute vec3 iK; varying vec3 vP, vK; void main(){ vP = position; vK = iK; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    VN + `uniform vec4 uP, uTb; uniform float uLv, uT, uB; uniform vec3 uC1, uC2, uC3, uC4, uT1, uT2; varying vec3 vP, vK;
    vec2 pic(float m, vec2 q){ float v = 0.0, c = 0.0, d = length(q), y = q.y + 0.85;
      if (m < 0.5) { float i = floor(q.x / 0.224), b = floor(uB), e = fract(uB), n = mix(h1(vec3(i, b, 3.0)), h1(vec3(i, b + 1.0, 3.0)), smoothstep(0.75, 1.0, e)); float h = (0.3 + 1.7 * n) * (1.0 - 0.28 * e) * (0.55 + 0.6 * uLv); v = step(y, h) * (0.45 + 0.55 * step(fract(y / 0.112), 0.78)) * (0.55 + 0.45 * y / max(h, 0.1)); c = clamp(y / 1.9, 0.0, 1.0); }
      else if (m < 1.5) { float w = sin(q.x * 1.3 + uT * 0.5 + 1.4 * sin(q.y * 1.1 - uT * 0.3)) + sin(q.y * 2.1 - uT * 0.42 + q.x * 0.5); v = 0.12 + 0.88 * pow(0.5 + 0.25 * w, 2.2); c = 0.5 + 0.5 * sin(q.x * 0.6 - uT * 0.23 + q.y); }
      else if (m < 2.5) { float f = d * 0.62 - uB * 0.125; v = 0.06 + pow(0.5 + 0.5 * cos(6.2832 * f), 5.0) * (1.15 - d * 0.11); c = step(0.5, fract(f * 0.5 + 0.25)); }
      else if (m < 3.5) { float f = fract(abs(q.x) * 0.16 - uB * 0.25), g = fract(q.y * 0.5 + uB * 0.5); v = exp(-f * 3.6) * (0.75 + 0.25 * step(0.35, fract(q.x / 0.224))) + 0.4 * exp(-abs(g - 0.5) * 22.0) + 0.1; c = clamp(f * 1.6, 0.0, 1.0); }
      else if (m < 4.5) { float n = vn(vec3(q.x * 1.5, q.y * 1.1 - uT * 0.8, uT * 0.3)) * 0.65 + vn(vec3(q.x * 3.6, q.y * 2.6 - uT * 1.7, uT * 0.5)) * 0.35; float f = smoothstep(0.28, 0.85, n + (0.75 - y) * 0.36); v = f * 0.95 + 0.04; c = 1.0 - smoothstep(0.45, 0.95, f); vec2 s = vec2(q.x * 7.0, q.y * 5.0 - uT * 2.1), id = floor(s); float k = step(0.955, h1(vec3(id, 1.0))); v = max(v, k * smoothstep(0.5, 0.1, length(fract(s) - 0.5)) * 0.8); }
      else if (m < 5.5) { vec2 w = q * 1.5; for (int i = 0; i < 3; i++) w += vec2(sin(w.y * 1.25 + uT * 0.45), cos(w.x * 1.1 - uT * 0.38)) * 0.55; v = 0.1 + 0.95 * pow(1.0 - abs(sin(w.x) * cos(w.y)), 5.0); c = clamp(0.25 + y * 0.42, 0.0, 1.0); }
      else if (m < 6.5) { vec2 s = vec2(q.x * 3.1, q.y * 3.1 - uT * 0.16), id = floor(s), o = vec2(h1(vec3(id, 5.0)), h1(vec3(id, 6.0))) * 0.6 + 0.2; float k = step(0.45, h1(vec3(id, 4.0))); v = 0.05 + k * smoothstep(0.24, 0.0, length(fract(s) - o)) * (0.55 + 0.45 * sin(uT * 0.8 + h1(vec3(id, 7.0)) * 6.28)); c = h1(vec3(id, 8.0)); }
      else { float a = atan(q.y, q.x), f = 0.5 + 0.5 * sin(a * 12.0 + uB * 0.3927); v = 0.08 + pow(f, 2.5) * (1.05 - d * 0.09); c = clamp(d * 0.17, 0.0, 1.0); }
      return vec2(v, c); }
    void main(){ vec3 col;
      if (vK.x < 0.5) { vec2 px = vP.xy / 0.056, w = fwidth(px), q = (floor(px) + 0.5) * 0.056 - vec2(${PLAN.sun.x.toFixed(2)}, ${(PLAN.sun.y - 0.06).toFixed(2)}); vec2 f = fract(px) - 0.5; float dot1 = smoothstep(0.5, 0.26, length(f)) * 1.55, soft = clamp(max(w.x, w.y) * 2.2 - 0.35, 0.0, 1.0);
        vec2 a = pic(uP.x, q); col = mix(uC1, uC2, a.y) * a.x; if (uP.z < 0.999) { vec2 b = pic(uP.y, q); col = mix(mix(uC3, uC4, b.y) * b.x, col, uP.z); } col *= mix(dot1, 0.72, soft); }
      else { float s = vK.z, ch = 0.5 + 0.5 * cos(6.2832 * (s * 0.7 + abs(vK.y - 3.5) * 0.14 - uB * 0.25)); col = mix(uT1, uT2, mod(floor(abs(vK.y - 3.5) + 0.6), 2.0)) * uTb.x * mix(1.0, pow(ch, 3.0) * 1.25, uTb.y); }
      gl_FragColor = vec4(min(col, vec3(1.3)), 1.0);${END}}`, UL, { blending: THREE.NormalBlending, depthWrite: true, side: THREE.DoubleSide }), 'LED', 1);

  // 9: smoke hanging in the light: a sheet behind the band, a thinner one before them
  const smokeG = new THREE.BufferGeometry(); { const p = [], k = [], ix = []; for (const [z, a] of [[4.7, 1], [2.25, 0.4]]) { const o = p.length / 3; for (const [x, y] of [[-8.1, 2.82], [8.1, 2.82], [8.1, 7.6], [-8.1, 7.6]]) { p.push(x, y, z); k.push(a); } ix.push(o, o + 1, o + 2, o, o + 2, o + 3); } smokeG.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); smokeG.setAttribute('aK', new THREE.Float32BufferAttribute(k, 1)); smokeG.setIndex(ix); }
  const uHz = { value: new THREE.Vector3() }, uHz2 = { value: new THREE.Vector3() };
  add(smokeG, shader('smoke', 'attribute float aK; varying vec3 vP; varying float vK; void main(){ vP = position; vK = aK; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    VN + `uniform vec3 uHz, uHz2; uniform float uT; varying vec3 vP; varying float vK; void main(){ vec3 q = vec3(vP.x * 0.33 + uT * 0.07, vP.y * 0.62 - uT * 0.02, vP.z + uT * 0.04); float n = vn(q) * 0.6 + vn(q * 2.3 + 4.0) * 0.28 + vn(q * 5.1) * 0.12, h = (vP.y - 2.8) / 4.6;
      float e = smoothstep(8.1, 6.2, abs(vP.x)) * smoothstep(0.0, 0.08, h) * smoothstep(1.0, 0.55, h); gl_FragColor = vec4(mix(uHz2, uHz, clamp(h * 1.4, 0.0, 1.0)) * smoothstep(0.22, 0.85, n) * e * vK, 1.0);${END}}`, { uHz, uHz2 }, { side: THREE.DoubleSide }), 'smoke', 5);

  /* ---- HOW THE LIGHTS MOVE: two angles a head. Back and front rows: across, down; the floor row: across, toward the house */
  const PIN = { drums: [0, D.deck + 1.2, 4.3], guitar: [2.4, D.deck + 1.25, 3.05], bass: [-2.6, D.deck + 1.25, 3.05] };
  const A2 = [0, 0], dir = [0, 0, 0];
  function aim(h, kind, p, r, a, out) {
    const { row, i, n, s } = h, ph = p / r, floor = row === 'floor', m = abs(i - (n - 1) / 2) - 0.5, sg = s < 0 ? -1 : 1; let x, y;
    if (kind === 'pin' || kind === 'solo') {
      const q = kind === 'solo' ? PIN.guitar : i === 0 || i === 2 ? PIN.bass : i === n - 1 || i === n - 3 ? PIN.guitar : PIN.drums, py = h.y + h.up * DROP, dx = q[0] - h.x, dy = q[1] - py, dz = q[2] - h.z, l = Math.hypot(dx, dy, dz); out[0] = dx / l; out[1] = dy / l; out[2] = dz / l; return out;
    }
    switch (kind) {
      case 'wide': x = s * 0.95; y = 0.2 + 0.05 * a * sin(TAU * ph + m); break;
      case 'wave': x = s * 0.42; y = 0.36 + 0.24 * a * sin(TAU * ph - m * 0.85); break;
      case 'sweep': x = 0.78 * a * sin(TAU * ph + (floor ? 1.2 : 0)) + s * 0.14; y = 0.36 + 0.1 * a * cos(TAU * ph * 2); break;
      case 'cross': x = -s * (0.72 + 0.2 * a * sin(TAU * ph)) + sg * 0.12; y = 0.36 + 0.1 * a * cos(TAU * ph + m); break;
      case 'circle': x = s * 0.34 + sg * 0.34 * a * cos(TAU * ph + m * 0.785); y = 0.38 + 0.2 * a * sin(TAU * ph + m * 0.785); break;
      case 'snap': { const q = p / r * 2, k = Math.floor(q), e = sm((q - k) / 0.22), X = j => (H(m + 1, j) * 1.7 - 0.55) * sg, Y = j => 0.12 + 0.5 * H(m + 9, j); x = lerp(X(k - 1), X(k), e) * 0.85; y = lerp(Y(k - 1), Y(k), e); break; }
      case 'up': x = s * 0.1; y = 0.1 + 0.1 * a * sin(TAU * ph + m * 0.6); break;
      case 'wall': x = s * 0.35 * a * cos(TAU * ph); y = 0.45 + 0.2 * a * sin(TAU * ph + m); break;
      default: x = s * (0.62 + 0.2 * a * sin(TAU * ph)); y = 0.34 + 0.08 * a * cos(TAU * ph);
    }
    if (floor) { const c = cos(x); out[0] = sin(x); out[1] = c * cos(y); out[2] = -c * sin(y); } else { const c = cos(y); out[0] = sin(x) * c; out[1] = -sin(y); out[2] = (row === 'back' ? -1 : 1) * cos(x) * c; }
    return out;
  }
  /* a light's level on the beat: only 'pulse' moves them all together, and never by more than its small depth */
  function dim(L, i, n, beat) {
    const d = L.dp, e = beat - Math.floor(beat), k = Math.floor(beat), hit = Math.exp(-e * 3.2);
    switch (L.dim) { case 'pulse': return 1 - d + d * hit; case 'alt': return (((i + k) % 2) + 2) % 2 ? 1 - d + d * hit * 0.4 : 1; case 'chase': { const m = abs(i - (n - 1) / 2), q = 0.5 + 0.5 * cos(TAU * (m / 4 - beat / 4)); return 1 - d + d * q * q; } case 'spark': return 1 - d + d * (H(i, k) > 0.5 ? hit : 0.1); default: return 1; }
  }

  /* ---- THE PICTURE AT (id, t) */
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), q5 = new THREE.Quaternion(), v3 = V(), o3 = V(1, 1, 1), up = V(0, 1, 0), fz = V(0, 0, 1), dv = V(), flipQ = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI);
  const S = { a: null, b: null, k: 1, lit: 0, rest: 0, beat: 0, lv: 0.6, hit: 0, bar: 0 }; let now = { id: null, t: 0, power: 0 };
  function find(id, t, T) {
    const P = PROG[id]; S.hit = 0; S.lit = 0; S.rest = 0; S.a = S.b = restLook; S.k = 1; S.beat = t * 1.2; S.lv = 0.6;
    if (P) {
      S.beat = beatAt(id, t); S.lv = loud(id, S.beat); const C = P.cues; let i = 0; while (i + 1 < C.length && t >= C[i + 1].t) i++;
      S.b = C[i].look; S.a = i ? C[i - 1].look : C[i].look; S.k = sm((t - C[i].t) / Math.max(0.05, C[i].fade));
      const up1 = i || C[0].hit ? 1 : sm((t - C[0].t) / Math.max(0.05, C[0].fade)); S.lit = t < C[0].t ? 0 : t < P.off ? up1 : Math.exp(-(t - P.off) / P.out) * sm((P.off + P.out * 5 - t) / P.out);
      for (const c of C) { const u = t - c.t; if (u < 0 || u > 3) continue; if (c.hit) S.hit = Math.max(S.hit, c.hit * Math.min(1, u / 0.04) * Math.exp(-u * 3)); if (c.strobe && u < c.strobe / 2.5) { const f = u * 2.5; S.hit = Math.max(S.hit, 0.8 * Math.min(1, (f - Math.floor(f)) / 0.1) * Math.exp(-(f - Math.floor(f)) * 4.5)); } }
      { const u = t - P.off; if (u >= 0 && u < 2) S.hit = Math.max(S.hit, (P.out < 0.3 ? 0.9 : 0.25) * Math.min(1, u / 0.04) * Math.exp(-u * (P.out < 0.3 ? 5 : 2.5))); }   // the last note
      S.rest = Math.max((id === 'ww-01' ? 0 : 1) * (1 - sm(t / 0.35)), sm((t - P.off - P.out * 1.2) / 3)); if (id === 'ww-08' ) S.rest *= 0.8; if (id === 'ww-09' && t > 100) S.rest = 0;   // (the finale's light goes with hers)
    } else if (id === 'curtain-call') { S.a = S.b = bowLook; S.lit = sm(t / 1.6); S.beat = t * 1.4; }
    else if (id && /act2/.test(id) && !/act2-scene1$/.test(id)) S.rest = 1;
  }
  const c3 = [0, 0, 0], d1 = [0, 0, 0], d2 = [0, 0, 0], KIND = { back: ['back', 'bm', 'cB'], front: ['front', 'fm', 'cF'], floor: ['floor', 'om', 'cO'] };
  const mixN = (k) => lerp(S.a[k], S.b[k], S.k);
  function set(id, t, { T = 0, hem = 9 } = {}) {
    find(id, t, T); const { a, b, k, beat, hit } = S, p = beat / 4, lv = 0.78 + 0.3 * S.lv, M = S.lit * lv, one = k >= 0.999 || a === b;
    U.uT.value = T % 3600; U.uB.value = beat; U.uHem.value = hem; const haze = mixN('haze'), hk = 0.55 + 0.6 * haze;
    const P0 = b.fm === 'pin' || b.fm === 'solo', B = beamG.userData.A, G = glareG.userData.A, Q = poolG.userData.A, gl = glass.instanceColor.array; let power = 0, sr = 0, sg = 0, sb = 0;
    for (let j = 0; j < NH; j++) {
      const h = HEADS[j], [lk, mk, ck] = KIND[h.row], ix = h.i, ci = ck === 'cF' ? ix : Math.floor(abs(ix - (h.n - 1) / 2));
      let L = b[lk] * dim(b, ix, h.n, beat), c = b[ck][ci % 2]; aim(h, b[mk], p, b.r, b.a, d1); if (b[mk] === 'solo' && ix !== h.n - 3 && ix !== h.n - 2) L = 0; c3[0] = c[0] * L; c3[1] = c[1] * L; c3[2] = c[2] * L;
      if (!one) { let L2 = a[lk] * dim(a, ix, h.n, beat); if (a[mk] === 'solo' && ix !== h.n - 3 && ix !== h.n - 2) L2 = 0; const e = a[ck][ci % 2]; aim(h, a[mk], p, a.r, a.a, d2); for (let q = 0; q < 3; q++) { c3[q] = lerp(e[q] * L2, c3[q], k); d1[q] = lerp(d2[q], d1[q], k); } const l = Math.hypot(d1[0], d1[1], d1[2]) || 1; d1[0] /= l; d1[1] /= l; d1[2] /= l; }
      for (let q = 0; q < 3; q++) c3[q] *= M; const w = Math.max(c3[0], c3[1], c3[2]); power += w; sr += c3[0]; sg += c3[1]; sb += c3[2];
      const py = h.y + h.up * DROP, J = j * 3, ox = h.x + d1[0] * 0.17, oy = py + d1[1] * 0.17, oz = h.z + d1[2] * 0.17;
      // where it lands: the deck, the wall, or out over the house
      let len = 13, land = 0; if (d1[1] < -0.02) { const l = (D.deck + 0.012 - oy) / d1[1], z = oz + d1[2] * l, x = ox + d1[0] * l; if (z > D.z0 && z < D.z1 && abs(x) < 8.1 && l < len) { len = l; land = 1; } } if (d1[2] > 0.05) { const l = (D.z1 - 0.056 - oz) / d1[2], y = oy + d1[1] * l, x = ox + d1[0] * l; if (l < len && y < D.wallTop && abs(x) < 8) { len = l; land = 2; } }
      if (d1[2] < -0.02) { const l = (0.5 - oz) / d1[2]; if (l < len && (abs(ox + d1[0] * l) > 8.35 || oy + d1[1] * l > 7.7)) len = l; }                     // stopped by the proscenium wall, not through it
      const tan = h.row === 'front' ? 0.075 : h.row === 'floor' ? 0.036 : 0.05, g = (h.row === 'front' ? 0.22 : 0.6) * hk;
      B.iO[J] = ox; B.iO[J + 1] = oy; B.iO[J + 2] = oz; B.iD[J] = d1[0]; B.iD[J + 1] = d1[1]; B.iD[J + 2] = d1[2]; for (let q = 0; q < 3; q++) B.iC[J + q] = c3[q] * g; B.iS[j * 4] = 0.085; B.iS[j * 4 + 1] = tan; B.iS[j * 4 + 2] = len; B.iS[j * 4 + 3] = land ? 0 : 1;
      G.iO[J] = ox; G.iO[J + 1] = oy; G.iO[J + 2] = oz; G.iD[J] = d1[0]; G.iD[J + 1] = d1[1]; G.iD[J + 2] = d1[2]; for (let q = 0; q < 3; q++) { G.iC[J + q] = c3[q] * 1.5; gl[J + q] = 0.012 + c3[q] * 1.5 + w * 0.16; } G.iS[j * 2] = 0.62; G.iS[j * 2 + 1] = 5;
      if (land) { const r = 0.085 + tan * len, nx = 0, ny = land === 1 ? 1 : 0, nz = land === 2 ? -1 : 0, dn = abs(d1[0] * nx + d1[1] * ny + d1[2] * nz) || 1; let ux, uy, uz; if (land === 1) { ux = d1[0]; uy = 0; uz = d1[2]; } else { ux = d1[0]; uy = d1[1]; uz = 0; } const l = Math.hypot(ux, uy, uz) || 1; if (l < 1e-3) ux = 1; ux /= l; uy /= l; uz /= l; const e = r / Math.max(0.28, dn), wx = land === 1 ? -uz : -uy, wy = land === 1 ? 0 : ux, wz = land === 1 ? ux : 0;
        Q.iO[J] = ox + d1[0] * len; Q.iO[J + 1] = land === 1 ? D.deck + 0.013 + (h.y > 5 ? 0.002 : 0) + j * 0.0002 : oy + d1[1] * len; Q.iO[J + 2] = land === 2 ? D.z1 - 0.057 : oz + d1[2] * len; Q.iU[J] = ux * e; Q.iU[J + 1] = uy * e; Q.iU[J + 2] = uz * e; Q.iV[J] = wx * r; Q.iV[J + 1] = wy * r; Q.iV[J + 2] = wz * r; const g2 = land === 1 ? 0.3 : h.row === 'front' && P0 ? 0.12 : 0.4; for (let q = 0; q < 3; q++) Q.iC[J + q] = c3[q] * g2; }
      else { for (let q = 0; q < 3; q++) { Q.iU[J + q] = 0; Q.iV[J + q] = 0; Q.iC[J + q] = 0; } }
      // the lamp itself turned to it
      const pan = Math.atan2(d1[0], d1[2]); q4.setFromAxisAngle(up, pan); if (h.up > 0) q4.multiply(flipQ); yokes.setMatrixAt(j, m4.compose(v3.set(h.x, py, h.z), q4, o3)); dv.set(d1[0], d1[1], d1[2]); q5.setFromUnitVectors(up, dv); heads.setMatrixAt(j, m4.compose(v3, q5, o3));
      q5.setFromUnitVectors(fz, dv); v3.set(h.x + d1[0] * 0.155, py + d1[1] * 0.155, h.z + d1[2] * 0.155); o3.setScalar(0.107); glass.setMatrixAt(j, m4.compose(v3, q5, o3)); o3.setScalar(1);
    }
    // the blinders: warm, never white
    const bl = S.lit > 0 || hit > 0 ? (mixN('blind') * S.lit * (0.8 + 0.2 * Math.exp(-(beat - Math.floor(beat)) * 3)) + hit * 0.85) : 0, cS = b.cS;
    for (let j = 0; j < NB; j++) { const J = (NH + j) * 3, c = CELLS[j], w = bl; G.iO[J] = c[0]; G.iO[J + 1] = c[1]; G.iO[J + 2] = c[2]; G.iD[J] = 0; G.iD[J + 1] = -0.12; G.iD[J + 2] = -0.993; G.iC[J] = 0.36 * w; G.iC[J + 1] = 0.19 * w; G.iC[J + 2] = 0.055 * w; G.iS[(NH + j) * 2] = 0.5; G.iS[(NH + j) * 2 + 1] = 2; gl[J] = 0.02 + 1.5 * w; gl[J + 1] = 0.018 + 0.95 * w; gl[J + 2] = 0.016 + 0.36 * w; }
    // the wall, the sun, the tubes, the banners, the smoke
    const R = restLook, rs = S.rest; let wall = 0;
    for (let i = 0; i < NW; i++) { const m = Math.floor(abs(i - 4.5)), wb = b.wash * (0.55 + 0.45 * dim(b, i, NW, beat)) * M, wa = one ? 0 : a.wash * (0.55 + 0.45 * dim(a, i, NW, beat)) * M, cb = b.cW[m % 2], ca = a.cW[m % 2], cr = R.cW[m % 2], u = uW[i], kb = one ? 1 : k; u.set(0, 0, 0); for (let q = 0; q < 3; q++) u.setComponent(q, (cb[q] * wb * kb + ca[q] * wa * (1 - kb)) * 0.55 * (m ? 1 : 0.3) + cr[q] * R.wash * rs * (m ? 0.8 : 0.4)); wall += Math.max(u.x, u.y, u.z); }
    const sl = mixN('sun') * M * (0.94 + 0.06 * Math.exp(-(beat - Math.floor(beat)) * 3)) + hit * 0.25; uSun.set(cS[0] * sl * 0.42 + R.cS[0] * R.sun * rs * 0.3, cS[1] * sl * 0.42 + R.cS[1] * R.sun * rs * 0.3, cS[2] * sl * 0.42 + R.cS[2] * R.sun * rs * 0.3, T * 0.12);
    const se = 0.8 * Math.min(1.1, sl) + 0.05 * rs + 0.01; sun.emissive.setRGB(se * (0.12 + 0.88 * cS[0]), se * (0.12 + 0.88 * cS[1]), se * (0.12 + 0.88 * cS[2]));
    const tb = mixN('tube') * M * 0.62 + R.tube * rs * 0.5, tc = b.dim === 'chase' || b.dim === 'alt' ? 0.75 : b.dim === 'pulse' ? 0.35 : 0; UL.uTb.value.set(tb, tc * S.lit, 0, 0); const kr = S.lit > 0.02 ? 0 : 1; UL.uT1.value.fromArray(kr ? R.cT[0] : b.cT[0]); UL.uT2.value.fromArray(kr ? R.cT[1] : b.cT[1]);
    const LG = 1.7, lb = kr ? R : b, la = kr ? R : a, li = LG * (kr ? R.led * rs : b.led * M), lj = kr ? li : LG * a.led * M; UL.uLv.value = S.lv; UL.uP.value.set(lb.lm, la.lm, one || kr ? 1 : k, 0); UL.uC1.value.fromArray(lb.cL[0]).multiplyScalar(li); UL.uC2.value.fromArray(lb.cL[1]).multiplyScalar(li); UL.uC3.value.fromArray(la.cL[0]).multiplyScalar(lj); UL.uC4.value.fromArray(la.cL[1]).multiplyScalar(lj);
    const hz = 0.05 * hk / 6, w5 = uW[4], w6 = uW[2]; uHz.value.set(sr * hz, sg * hz, sb * hz); uHz2.value.set((w5.x + w6.x) * 0.1, (w5.y + w6.y) * 0.1, (w5.z + w6.z) * 0.1); U.uSmoke.value = haze;
    const on = S.lit > 0.002 || hit > 0.002; for (const me of meshes) if (me.material === beamM || me.geometry === poolG || me.geometry === glareG) me.visible = on;
    touch(beamG); touch(glareG); touch(poolG); yokes.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = glass.instanceMatrix.needsUpdate = glass.instanceColor.needsUpdate = true;
    now = { id, t, power, blind: bl, wall, led: li / LG, sun: sl, color: power > 0.01 ? [sr / power, sg / power, sb / power] : [0, 0, 0] }; return now;
  }

  /* ---- for the page, if it ever wants the band's own light to follow the rig: colours linear 0…1, levels 0…1 */
  function look() { const n = now.power / 10; return { id: now.id, t: now.t, level: clamp(n), rig: now.color, wall: uW[4].toArray(), sun: clamp(now.sun), hit: clamp(now.blind), bloom: 0.35 + 0.35 * clamp(n) + 0.3 * clamp(now.blind), beat: S.beat }; }
  /* the light of the whole loft as one number, for the flash count */
  const total = () => now.power * 0.05 + now.blind * 0.8 + now.wall * 0.12 + now.led * 0.35 + now.sun * 0.25;
  function check(LEN) {
    const bad = [], hash = () => { let h = 0; for (const g of [beamG, glareG, poolG]) for (const k in g.userData.A) for (const v of g.userData.A[k]) h = (h * 31 + Math.round(v * 1e4)) | 0; for (const u of uW) h = (h * 31 + Math.round((u.x + u.y * 3 + u.z * 7) * 1e4)) | 0; return h; };
    set('ww-03', 90.2, { T: 700 }); const h1 = hash(); set('ww-07', 60, { T: 1500 }); set('ww-03', 90.2, { T: 700 }); if (hash() !== h1) bad.push('a seek differs');
    let most = 0, where = '', peak = 0; const dt = 1 / 60;
    for (const id in SONGS) { const v = []; for (let t = 0; t < LEN[id]; t += dt) { set(id, t, { T: t }); v.push(total()); if (!Number.isFinite(now.power)) bad.push(`${id} ${t.toFixed(1)} is not a number`); } const mx = Math.max(...v); peak = Math.max(peak, mx);
      // a flash: up by a tenth of the full light and down again; how many in any one second
      const F = []; let lo = v[0], hi = v[0], rising = false; const step = 0.1 * mx; v.forEach((x, i) => { if (rising) { if (x > hi) hi = x; else if (hi - x > step) { F.push(i * dt); rising = false; lo = x; } } else if (x < lo) lo = x; else if (x - lo > step) { rising = true; hi = x; } });
      for (let i = 0; i < F.length; i++) { let n = 0; for (let j = i; j < F.length && F[j] < F[i] + 1; j++) n++; if (n > most) { most = n; where = `${id} ${F[i].toFixed(1)} s`; } } }
    if (most > 3) bad.push(`${most} flashes in a second at ${where}`);
    let ms = 0; { const n = 4000, t0 = performance.now(); for (let i = 0; i < n; i++) set('ww-09', 140 + i * 0.008, { T: i }); ms = (performance.now() - t0) / n; } if (ms > 0.3) bad.push(`${ms.toFixed(3)} ms a frame`);
    return { pass: !bad.length, detail: bad.length ? bad.slice(0, 5).join('; ') : `${Object.keys(SONGS).length} songs, ${Object.values(SONGS).reduce((n, s) => n + s.cues.length, 0)} cues; the whole loft never flashes more than ${most} times a second${where ? ` (${where})` : ''}; ${ms.toFixed(3)} ms a frame; a seek lands the same` };
  }
  return { group, set, look, check, total, songs: PROG, meshes, hide(v) { group.visible = !v; }, dispose() { for (const m of mats) m.dispose(); for (const g of geos) g.dispose(); for (const m of [yokes, heads, glass]) m.dispose(); group.removeFromParent(); } };
}
