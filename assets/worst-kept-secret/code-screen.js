/* THE WORST-KEPT SECRET: THE CODE SCREEN  (assets/worst-kept-secret/code-screen.js)
   A second full-width drop directly behind the login gauze: what Mabel thinks the inside of a computer looks like. Punched paper tape in
   green light, falling: strips of it at three distances, printed with a cipher alphabet of her own (a cup, a key, an eye, a false
   moustache, a duck, a hat, stitches, dots and dashes). Now and then a line of it stops, side by side, and can be read. When the band
   comes in it runs faster and brighter. She plays her spy business in front of it; then it goes up and there is the town.

     const c = makeCodeScreen(THREE, { z });   root.add(c.group);
     c.set(t);            // seconds since it was uncovered (scene wks-code's own); null: dark. A PURE FUNCTION of t: arithmetic in the shader, nothing drawn or sent
     c.setLevel(v);       // 0..1, the light engine's fade
     c.setRoll(u);        // 0 in, 1 wound up over the opening
     c.setFigure(x, k);   // the code falls darker behind whoever stands at x (design metres, stage left +), k 0..1, so that she reads against it
     c.setClear(u);       // 0 a solid picture (how the show uses it), 1 gauze: a person lit BEHIND it is seen through the falling code
     c.glow() -> { level, color }     c.beats      c.check()     c.warm()     c.dispose() */
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = u => (u = clamp(u), u * u * (3 - 2 * u));

/* band: the band's first note, where the code quickens. lines: [from, to, row (0 the top), words] that stop and can be read. */
export const BEATS = { band: 7.69, lines: [[4.2, 7.2, 4, 'THE SCONES ARE READY'], [9.6, 12.6, 6, 'THE DUCK KNOWS'], [14.0, 17.4, 5, 'ACT NORMAL']] };

/* sixteen marks of the cipher, 9 x 9, and the letters it needs, 5 x 7 */
const MARKS = ['.........,.######..,.######.#,.######.#,.######.#,.#######.,..####...,.........,########.', '..###....,.#...#...,.#...#...,.#...#...,..###....,...#.....,...###...,...#.....,...###...', '.........,...###...,..#...#..,.#..#..#.,#..###..#,.#..#..#.,..#...#..,...###...,.........', '.........,.........,..##.##..,.#######.,#########,###...###,#.......#,.........,.........', '.........,..##.....,.####....,######...,..###...#,..#######,...#####.,....###..,.........', '.........,...###...,..#####..,..#####..,..#####..,.........,#########,.#######.,.........', '#...#...#,.#.#.#.#.,..#...#..,#...#...#,.#.#.#.#.,..#...#..,#...#...#,.#.#.#.#.,..#...#..', '....#....,..#####..,.#######.,#########,#.#.#.#.#,....#....,....#....,....#.#..,....##...', '.........,.........,.##...##.,#..#.#..#,#..###..#,#..#.#..#,.##...##.,.........,.........', '.........,.........,.........,.#######.,.#######.,.........,.........,.........,.........', '.........,.........,.........,.##...##.,.##...##.,.........,.........,.........,.........', '.........,.........,.........,##..#####,##..#####,.........,.........,.........,.........', '.........,...###...,..#####..,.#######.,.#######.,.........,.#######.,..#####..,.........', '....#....,....#....,....#....,....#....,.#..#..#.,..#.#.#..,...###...,....#....,.........', '....#....,....#....,....#....,.........,###...###,.........,....#....,....#....,....#....', '.........,.....###.,...#####.,..######.,.##.###..,.######..,.####....,#........,.........'].map(s => s.split(','));
const L57 = {}; 'A 0E 11 11 1F 11 11 11|B 1E 11 11 1E 11 11 1E|C 0E 11 10 10 10 11 0E|D 1E 11 11 11 11 11 1E|E 1F 10 10 1E 10 10 1F|F 1F 10 10 1E 10 10 10|G 0E 11 10 17 11 11 0F|H 11 11 11 1F 11 11 11|I 0E 04 04 04 04 04 0E|J 07 02 02 02 02 12 0C|K 11 12 14 18 14 12 11|L 10 10 10 10 10 10 1F|M 11 1B 15 15 11 11 11|N 11 19 15 13 11 11 11|O 0E 11 11 11 11 11 0E|P 1E 11 11 1E 10 10 10|Q 0E 11 11 11 15 12 0D|R 1E 11 11 1E 14 12 11|S 0F 10 10 0E 01 01 1E|T 1F 04 04 04 04 04 04|U 11 11 11 11 11 11 0E|V 11 11 11 11 11 0A 04|W 11 11 11 15 15 1B 11|X 11 11 0A 04 0A 11 11|Y 11 11 0A 04 04 04 04|Z 1F 01 02 04 08 10 1F|. 00 00 00 00 00 0C 0C|! 04 04 04 04 04 00 04|? 0E 11 01 02 04 00 04'.split('|').forEach(s => { const [c, ...r] = s.split(' '); L57[c] = r.map(h => parseInt(h, 16)); });
const LETTERS = Object.keys(L57), COLS = 40;                                       // the atlas: 8 x 8 cells of 64 px, the marks first, then the letters

export function makeCodeScreen(THREE, o = {}) {
  const x0 = o.x0 ?? -8.62, x1 = o.x1 ?? 8.62, y0 = o.y0 ?? .03, y1 = o.y1 ?? 8.26, z = o.z ?? .635, W = x1 - x0, H = y1 - y0, view = { x: 7.7, y0: .02, y1: 7.0 };
  const C = document.createElement('canvas'); C.width = C.height = 512; { const g = C.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512); g.fillStyle = '#fff'; const put = (i, w, h, f) => { const s = 50 / Math.max(w, h), X = (i % 8) * 64 + 32 - w * s / 2, Y = (i >> 3) * 64 + 32 - h * s / 2; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (f(x, y)) { g.beginPath(); g.roundRect(X + x * s + .5, Y + y * s + .5, s - 1, s - 1, 1.4); g.fill(); } }; MARKS.forEach((m, i) => put(i, 9, 9, (x, y) => m[y][x] === '#')); LETTERS.forEach((c, i) => put(16 + i, 5, 7, (x, y) => L57[c][y] >> (4 - x) & 1)); }
  const tex = new THREE.CanvasTexture(C); tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = 8;
  const U = { uAtlas: { value: tex }, uT: { value: 0 }, uLevel: { value: 0 }, uClear: { value: 0 }, uFig: { value: new THREE.Vector4(.5, 0, .055, .27) }, uRow: { value: -1 }, uHold: { value: 0 }, uMsg: { value: new Float32Array(COLS).fill(-1) } };
  const group = new THREE.Group(); group.name = 'worst-kept secret: the code screen'; group.userData.noCollide = true;
  // the cloth faces the house (-z in the contract frame); its picture fills what the portal in front leaves open
  const u0 = (x0 + view.x) / (2 * view.x), VH = view.y1 - view.y0, v0 = (y0 - view.y0) / VH, v1 = (y1 - view.y0) / VH, geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([x1, y0, z, x0, y0, z, x0, y1, z, x1, y1, z], 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1], 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute([u0, v0, 1 - u0, v0, 1 - u0, v1, u0, v1], 2)); geo.setIndex([0, 1, 2, 0, 2, 3]);
  // (the atlas is not the material's `map`: the page's light pass paints whatever is, straight, over the picture. Black, so that no light lands on it)
  const mat = new THREE.MeshBasicMaterial({ color: 0x000000, toneMapped: false, side: THREE.DoubleSide }); mat.defines = { USE_UV: '' }; mat.name = 'worst-kept secret: code cloth';
  mat.onBeforeCompile = sh => { Object.assign(sh.uniforms, U); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
    uniform sampler2D uAtlas; uniform float uT, uLevel, uClear, uRow, uHold, uMsg[${COLS}]; uniform vec4 uFig;`).replace('#include <map_pars_fragment>', `#include <map_pars_fragment>
    float h1(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float ink(float i, vec2 q, vec2 gx, vec2 gy) { if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) return 0.; vec2 c = vec2(mod(i, 8.), floor(i / 8.)), p = (c + q) / 8.; return textureGrad(uAtlas, vec2(p.x, 1. - p.y), gx, gy).r; }
    // one distance of tape: n strips across, falling sp marks a second -> (the print's light, the paper's own faint light, the leading mark)
    vec3 tape(vec2 uv, float n, float sp, float seed) {
      float gx = uv.x * n, c = floor(gx), r0 = h1(vec2(c, seed)), r1 = h1(vec2(c + 7., seed + 3.)); if (r1 < .16) return vec3(0.);
      float rows = n * .46, y = (1. - uv.y) * rows, len = 7. + 15. * r1, per = len + 4. + 12. * r0, run = uT * sp * (.55 + r0) + r0 * 200., k = floor(run), yy = y - fract(run), id = floor(yy) - k;
      float s = mod(-id, per), lap = floor(-id / per); if (s > len) return vec3(0.); vec2 q = vec2(fract(gx), fract(yy));
      float edge = smoothstep(.02, .06, q.x) * smoothstep(.98, .94, q.x), glyph = min(15., floor(h1(vec2(lap * 17. + floor(s), c * 3.1 + seed)) * 16.)), tail = 1. - s / len, head = smoothstep(2., 0., s);
      vec2 d = vec2(n, rows) / vec2(.60, .80) / 8.; float p = ink(glyph, (q - vec2(.20, .10)) / vec2(.60, .80), dFdx(vUv) * d, dFdy(vUv) * d);
      vec2 hq = vec2((abs(q.x - .5) - .42), (fract(yy * 2.) - .5) * .55); float hole = 1. - smoothstep(.035, .06, length(hq));
      return vec3(p * (.25 + .75 * tail) * smoothstep(0., .25, tail), edge * (.06 + .06 * tail) * tail * (1. - hole), p * head); }`)
    .replace('#include <map_fragment>', `
      vec2 uv = vUv; vec3 a = tape(uv, 34., 2.6, 1.), b = tape(uv + vec2(.013, 0.), 58., 3.4, 5.) * vec3(.40, .5, .45), d = tape(uv + vec2(.005, 0.), 96., 4.2, 9.) * vec3(.16, .3, .2);
      float over = 1. - min(1., a.y * 9.), over2 = over * (1. - min(1., b.y * 9.)); vec3 s = a + b * over + d * over2;
      vec2 f = (uv - vec2(uFig.x, 0.)) / uFig.zw; float r = length(vec2(f.x, max(0., f.y - .15))), fig = uFig.y * (1. - smoothstep(.75, 1.7, r)); s *= 1. - .86 * fig; float rim = uFig.y * (1. - smoothstep(0., .5, abs(r - 1.55))) * .14;
      vec3 col = vec3(.10, .92, .40) * s.x + vec3(.10, .62, .30) * s.y + vec3(.75, 1., .82) * s.z * .9 + vec3(.05, .55, .25) * rim + vec3(.0, .030, .013);
      if (uHold > .001) { float n = ${COLS}., rows = 14., y = (1. - uv.y) * rows; vec2 q = vec2(fract(uv.x * n), fract(y)); float band = 1. - smoothstep(.48, .75, abs(y - uRow - .5)), m = uMsg[int(clamp(floor(uv.x * n), 0., n - 1.))]; col *= 1. - .84 * band * uHold; vec2 e = vec2(n, rows) / vec2(.98, .72) / 8.; if (abs(y - uRow - .5) < .5 && m >= 0.) col += vec3(.80, 1., .86) * ink(m, (q - vec2(.01, .14)) / vec2(.98, .72), dFdx(vUv) * e, dFdy(vUv) * e) * uHold; }
      vec2 e2 = abs(uv - .5) * 2.; col *= 1. - .55 * smoothstep(.6, 1.2, length(e2 * vec2(.8, .9)));
      col = pow(col, vec3(1.6)) * 1.25 * uLevel; float lum = clamp(max(col.g, col.r) * 1.6, 0., 1.); diffuseColor = vec4(col, mix(1., max(.16, lum), uClear));`); };
  mat.customProgramCacheKey = () => 'wks code screen';
  const cloth = new THREE.Mesh(geo, mat); cloth.name = 'code cloth'; cloth.renderOrder = 3; group.add(cloth);
  const steel = new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: .5, metalness: .7 }), tube = (r, y, n) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, W, 12), steel); m.rotation.z = Math.PI / 2; m.position.set((x0 + x1) / 2, y, z); m.name = n; group.add(m); return m; }, hem = tube(.012, y0, 'code cloth: the pipe in its hem'), drum = tube(.10, y1 + .06, 'code cloth: its roller');
  const api = { group, cloth, texture: tex, beats: JSON.parse(JSON.stringify(BEATS)), t: null, level: 0, gain: 1, roll: 0, clear: 0, uniforms: U }; if (o.band) api.beats.band = o.band;
  const holdAt = t => { for (const l of api.beats.lines) if (t >= l[0] && t < l[1]) return [l, Math.min(ease((t - l[0]) / .5), ease((l[1] - t) / .6))]; return null; }; let shown = '';
  api.set = t => { api.t = t; const on = t !== null && t !== undefined && t >= 0, b = on ? Math.max(0, t - api.beats.band) : 0; api.level = on ? .74 + .26 * ease(b / .6) : 0; U.uT.value = on ? t + 1.1 * (b < 1 ? b * b / 2 : b - .5) : 0; U.uLevel.value = api.level * api.gain; const h = on ? holdAt(t) : null; U.uHold.value = h ? h[1] : 0; if (h) { U.uRow.value = h[0][2]; if (shown !== h[0][3]) { shown = h[0][3]; const s = shown.slice(0, COLS), a = Math.floor((COLS - s.length) / 2); U.uMsg.value.fill(-1); for (let i = 0; i < s.length; i++) { const k = LETTERS.indexOf(s[i]); if (k >= 0) U.uMsg.value[a + i] = 16 + k; } } } };
  api.setLevel = v => { api.gain = v; U.uLevel.value = api.level * v; }; api.setClear = u => { api.clear = U.uClear.value = clamp(u); const tr = api.clear > .001; if (mat.transparent !== tr) { mat.transparent = tr; mat.needsUpdate = true; } };
  api.setFigure = (x, k = 1) => { U.uFig.value.x = .5 + x / (2 * view.x); U.uFig.value.y = clamp(k); };
  api.setRoll = u => { api.roll = clamp(u); const y = y0 + (H - .05) * api.roll, P = geo.attributes.position, T = geo.attributes.uv; P.setY(0, y); P.setY(1, y); T.setY(2, v1 - api.roll * H / VH); T.setY(3, v1 - api.roll * H / VH); P.needsUpdate = T.needsUpdate = true; geo.computeBoundingSphere(); hem.position.y = y; cloth.visible = hem.visible = api.roll < .995; };
  api.glow = () => ({ level: api.level * api.gain * (1 - api.roll) * .7, color: 0x4dff88 });
  api.warm = r => { if (r && r.initTexture) r.initTexture(tex); }; api.dispose = () => { group.removeFromParent(); geo.dispose(); mat.dispose(); steel.dispose(); hem.geometry.dispose(); drum.geometry.dispose(); tex.dispose(); };
  api.check = () => { const bad = [], L = api.beats.lines; L.forEach((l, i) => { if (l[1] <= l[0] || (i && l[0] < L[i - 1][1])) bad.push(`line ${i + 1} is out of order`); if (l[2] > 8) bad.push(`line ${i + 1} is behind her`); if (l[3].length > COLS - 6) bad.push('too long: ' + l[3]); for (const c of l[3]) if (c !== ' ' && !L57[c]) bad.push('no letter ' + c); }); return { pass: !bad.length, rows: [{ ok: !bad.length, name: 'the code screen\'s readable lines are in order, spelt, fit, and stand over her head', note: bad.join('; ') }] }; };
  api.setRoll(1); api.setFigure(0, .8); api.set(null); return api;
}
