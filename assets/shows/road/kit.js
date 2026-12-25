// THE ROAD'S KIT: everything is code-made. A builder that merges shaped parts into one geometry with its light baked in its colours, one small sheet of lettering, and one unlit material for all of it.
//   const b = builder(THREE); b.box(…); b.cyl(…); b.label(…); const g = b.done();      const m = material(THREE, sheet)      const inst = instances(THREE, g, m, n, name)
// Every vertex carries aK: x how much of the piece's own tint it takes, y 1: lettering of the piece's show, 2: lettering read where it is written, z 1: dark ink on light, w how much it shines by itself.
export const SHEET = 1024, ROW = 128;
export function sheet(THREE, data) {
  const c = document.createElement('canvas'); c.width = c.height = SHEET; const g = c.getContext('2d'), font = (px, w = 700) => `${w} ${px}px "IBM Plex Sans", system-ui, sans-serif`;
  const draw = () => {
    g.fillStyle = '#000'; g.fillRect(0, 0, SHEET, SHEET); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; const fit = (s, x, y, w, px, wt) => { g.font = font(px, wt); g.fillText(s, x, y, w); };
    Object.values(data.shows).forEach((s, i) => { const y = i * ROW; fit(s.title, 256, y + 50, 484, 74); fit('SECOND COMPANY', 256, y + 104, 300, 24, 600); fit('TOUR', 640, y + 66, 236, 104); g.save(); g.beginPath(); g.rect(0, y, 768, ROW); g.clip(); g.fillStyle = '#000'; for (let k = 0; k < 11; k++) g.fillRect(30 + k * 70 + (i * 13) % 20, y + 8, 3, 84); g.restore(); g.fillStyle = '#fff';
      for (const x of [812, 876]) { g.beginPath(); g.moveTo(x, y + 18); g.lineTo(x + 24, y + 52); g.lineTo(x + 9, y + 52); g.lineTo(x + 9, y + 88); g.lineTo(x - 9, y + 88); g.lineTo(x - 9, y + 52); g.lineTo(x - 24, y + 52); g.fill(); } g.fillRect(790, y + 98, 108, 8); g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeRect(926, y + 22, 78, 84); fit(String(7 + i * 11), 965, y + 66, 64, 54); });
    fit(data.haulier[0], 512, 5 * ROW + 66, 990, 112); fit(data.haulier[1], 300, 6 * ROW + 40, 590, 50, 600); fit('NEW YORK · ALL POINTS WEST', 300, 6 * ROW + 96, 560, 34, 500); fit(data.film.company[0], 812, 6 * ROW + 40, 410, 44); fit(data.film.company[1], 812, 6 * ROW + 94, 410, 34, 600);
    fit('LOADING · KEEP CLEAR', 256, 7 * ROW + 40, 500, 46); fit('TOUR STOCK', 256, 7 * ROW + 96, 500, 44); fit('HELD FOR CAMERA', 640, 7 * ROW + 40, 236, 30); g.lineWidth = 14; g.beginPath(); g.moveTo(560, 7 * ROW + 66); g.lineTo(720, 7 * ROW + 122); g.moveTo(720, 7 * ROW + 66); g.lineTo(560, 7 * ROW + 122); g.stroke(); fit('UNIT 4', 896, 7 * ROW + 64, 230, 70);
  };
  draw(); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { draw(); t.needsUpdate = true; }); return t;
}
// cells of the sheet, in pixels [x, y, w, h]; the first four are a show's row (moved down by the piece's show)
export const CELL = { title: [6, 4, 500, 116], tour: [514, 8, 252, 112], up: [780, 8, 126, 106], num: [920, 16, 90, 96], haul: [4, 5 * ROW + 2, 1016, 124], haul2: [4, 6 * ROW + 6, 592, 114], film: [604, 6 * ROW + 6, 416, 114], clear: [4, 7 * ROW + 4, 504, 120], held: [516, 7 * ROW + 4, 248, 122], unit: [776, 7 * ROW + 8, 240, 112] };
const SHOWS = new Set(['title', 'tour', 'up', 'num']);
export function material(THREE, map) {
  const U = { uSheet: { value: map }, uLevel: { value: new THREE.Color(1, 1, 1) } }, m = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); m.userData.noWorklight = true;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = 'attribute vec4 aK; attribute vec2 aUv; attribute vec3 aTint; attribute float aShow; varying vec4 vK; varying vec2 vS;\n' + s.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n vColor.rgb *= mix(vec3(1.0), aTint, aK.x); vK = aK; vS = vec2(aUv.x, aUv.y - (abs(aK.y - 1.0) < 0.1 ? aShow * 0.125 : 0.0));'); s.fragmentShader = 'uniform sampler2D uSheet; uniform vec3 uLevel; varying vec4 vK; varying vec2 vS;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n float rm = texture2D(uSheet, vS).r; if (vK.y > 0.5) diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.80, 0.79, 0.74), vec3(0.03), vK.z), rm * 0.92); diffuseColor.rgb *= mix(uLevel, vec3(1.0), vK.w);'); };
  m.customProgramCacheKey = () => 'road/1'; m.userData.level = U.uLevel.value; return m;
}
export function builder(THREE) {
  const P = [], C = [], K = [], S = [], M = new THREE.Matrix4(), N = new THREE.Matrix3(), v = new THREE.Vector3(), n = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), col = new THREE.Color(); let frame = null;
  function add(G, c, o = {}) {
    const g = G.index ? G.toNonIndexed() : G, p = g.attributes.position, nn = g.attributes.normal, uv = g.attributes.uv; M.compose(v.set(...(o.at || [0, 0, 0])), q.setFromEuler(e.set(...(o.rot || [0, 0, 0]))), one); if (frame) M.premultiply(frame); N.getNormalMatrix(M); col.set(c); const L = o.label ? CELL[o.label] : null, k = [o.tint || 0, L ? SHOWS.has(o.label) ? 1 : 2 : 0, o.dark ? 1 : 0, o.glow || 0];
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); n.fromBufferAttribute(nn, i).applyMatrix3(N).normalize(); P.push(v.x, v.y, v.z); const s = o.glow ? 1 : (0.60 + 0.34 * n.y + 0.10 * n.x + 0.08 * Math.abs(n.z)) * (0.72 + 0.28 * Math.min(1, Math.max(0, v.y - (o.base || 0)) / 0.7)) * (o.lit || 1.08); C.push(col.r * s, col.g * s, col.b * s); K.push(...k); if (L && uv) S.push((L[0] + L[2] * uv.getX(i)) / SHEET, 1 - (L[1] + L[3] * (1 - uv.getY(i))) / SHEET); else S.push(0.999, 0.001); }
    if (g !== G) g.dispose(); G.dispose(); return api;
  }
  // a box with its edges taken off
  function bevel(w, h, d, r) { const x = w / 2, y = h / 2, z = d / 2, p = [], put = (...a) => { for (const i of [0, 1, 2]) p.push(...a[i]); if (a[3]) for (const i of [0, 2, 3]) p.push(...a[i]); }, V = (sx, sy, sz, k) => [sx * (k === 0 ? x : x - r), sy * (k === 1 ? y : y - r), sz * (k === 2 ? z : z - r)];
    const quad = (a, b, c, d2, out) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], cr = [u[1] * w2[2] - u[2] * w2[1], u[2] * w2[0] - u[0] * w2[2], u[0] * w2[1] - u[1] * w2[0]]; const s = cr[0] * out[0] + cr[1] * out[1] + cr[2] * out[2]; if (d2) s > 0 ? put(a, b, c, d2) : put(a, d2, c, b); else s > 0 ? put(a, b, c) : put(a, c, b); };
    for (const s of [-1, 1]) { quad(V(s, -1, -1, 0), V(s, 1, -1, 0), V(s, 1, 1, 0), V(s, -1, 1, 0), [s, 0, 0]); quad(V(-1, s, -1, 1), V(1, s, -1, 1), V(1, s, 1, 1), V(-1, s, 1, 1), [0, s, 0]); quad(V(-1, -1, s, 2), V(1, -1, s, 2), V(1, 1, s, 2), V(-1, 1, s, 2), [0, 0, s]); for (const t of [-1, 1]) { quad(V(s, t, -1, 0), V(s, t, 1, 0), V(s, t, 1, 1), V(s, t, -1, 1), [s, t, 0]); quad(V(s, -1, t, 0), V(s, 1, t, 0), V(s, 1, t, 2), V(s, -1, t, 2), [s, 0, t]); quad(V(-1, s, t, 1), V(1, s, t, 1), V(1, s, t, 2), V(-1, s, t, 2), [0, s, t]); for (const u of [-1, 1]) quad(V(s, t, u, 0), V(s, t, u, 1), V(s, t, u, 2), null, [s, t, u]); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g; }
  const mid = (a, b) => (a + b) / 2, api = {
    add, set(m) { frame = m; return api; }, at(x, y, z, yaw = 0) { frame = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z); return api; },
    box: (c, x0, x1, y0, y1, z0, z1, o = {}) => add(o.r ? bevel(x1 - x0, y1 - y0, z1 - z0, o.r) : new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), c, { ...o, at: [mid(x0, x1) + (o.shift ? o.shift[0] : 0), mid(y0, y1) + (o.shift ? o.shift[1] : 0), mid(z0, z1) + (o.shift ? o.shift[2] : 0)] }),
    cyl: (c, r0, r1, h, at, o = {}) => add(new THREE.CylinderGeometry(r0, r1, h, o.seg || 10, 1, !!o.open), c, { ...o, at }),
    rod(c, r, a, b, o = {}) { const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(), g = new THREE.CylinderGeometry(r, r, L, o.seg || 6, 1, true); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); return add(g, c, { ...o, at: a.map((x, i) => (x + b[i]) / 2) }); },
    ball: (c, r, at, o = {}) => add(new THREE.IcosahedronGeometry(r, o.fine || 0), c, { ...o, at }),
    lathe: (c, pts, at, o = {}) => add(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), o.seg || 14), c, { ...o, at }),
    // a flat board facing +z (turned by rot)
    label: (cell, c, w, h, at, o = {}) => add(new THREE.PlaneGeometry(w, h), c, { ...o, label: cell, at }), quad: (c, w, h, at, o = {}) => add(new THREE.PlaneGeometry(w, h), c, { ...o, at }),
    // a side view [[z, y] …] drawn out to a width, its edges rounded
    slab(c, pts, w, r, o = {}) { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), g = new THREE.ExtrudeGeometry(s, { depth: w - 2 * r, bevelEnabled: r > 0, bevelThickness: r, bevelSize: r, bevelSegments: o.seg || 2, curveSegments: 3, steps: 1 }); g.translate(0, 0, -(w - 2 * r) / 2); g.rotateY(-Math.PI / 2); return add(g, c, o); },
    get tris() { return P.length / 9; }, done() { const g = new THREE.BufferGeometry(), F = (n2, a, k) => g.setAttribute(n2, new THREE.BufferAttribute(new Float32Array(a), k)); F('position', P, 3); F('color', C, 3); F('aK', K, 4); F('aUv', S, 2); g.computeBoundingSphere(); return g; } };
  return api;
}
export function instances(THREE, g, m, n, name) {
  const h = g.clone(); h.setAttribute('aTint', new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3)); h.setAttribute('aShow', new THREE.InstancedBufferAttribute(new Float32Array(n), 1)); const o = new THREE.InstancedMesh(h, m, n); o.name = 'road: ' + name; o.count = 0; o.frustumCulled = false; o.castShadow = o.receiveShadow = false; o.userData.rig = o.userData.noCollide = true; const M = new THREE.Matrix4(), I = new THREE.Matrix4(); for (let i = 0; i < n; i++) o.setMatrixAt(i, I); const c = new THREE.Color();
  o.tris = g.attributes.position.count / 3; o.cap = n; o.begin = () => { o.at = 0; }; o.put = (x, y, z, yaw = 0, tint = null, show = 0, mat = null) => { if (o.at >= n) return -1; const i = o.at++; o.setMatrixAt(i, mat || M.makeRotationY(yaw).setPosition(x, y, z)); if (tint !== null) { c.set(tint); h.attributes.aTint.setXYZ(i, c.r, c.g, c.b); } h.attributes.aShow.setX(i, show); return i; };
  o.end = () => { o.count = o.at; o.visible = o.at > 0; if (o.at) { o.instanceMatrix.needsUpdate = true; h.attributes.aTint.needsUpdate = true; h.attributes.aShow.needsUpdate = true; } }; return o;
}
