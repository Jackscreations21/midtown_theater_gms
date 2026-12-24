// THE FESTIVAL'S SHAPES: one store of triangles for everything that stands still, each corner knowing whose state it follows, so 50 different stalls that go up one by one are a handful of draws.
//   const G = makeStore(THREE); const b = G.builder({ id, kind, chunk }); b.box('steel', [w, h, d], [x, y, z], { c }) …; G.mesh(chunk) → BufferGeometry
// The builder takes the same calls as the escape rooms' kit (assets/escape-rooms/kit.js), so the clubs' instruments (assets/venues/clubs/gear.js) can be made with it.
// Colours are as shown on the screen (the street's shaders work so). kind: 0 the tent and what stands with it, 1 stock, 2 the sides let down at night, 3 fixed to nobody (up), 4 cloth that moves, 5 lamps, 6 the ground's litter
export const KIND = { frame: 0, stock: 1, side: 2, up: 3, flag: 4, lamp: 5, litter: 6 };
const SHINE = { steel: 0.5, chrome: 0.9, brass: 0.75, gold: 0.75, gloss: 0.7, glass: 0.8, iron: 0.25, metal: 0.4, glaze: 0.55, leather: 0.2 };
const hex = c => { if (Array.isArray(c)) return c; let h = c.slice(1); if (h.length === 3) h = h.split('').map(x => x + x).join(''); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const memo = new Map(), rgb = c => { if (Array.isArray(c)) return c; let q = memo.get(c); if (!q) memo.set(c, q = hex(c)); return q; };
export function makeStore(THREE) {
  const chunks = [], V = THREE.Vector3, M4 = () => new THREE.Matrix4(), _e = new THREE.Euler(), p = new V(), n = new V(), nm = new THREE.Matrix3(), I = new THREE.Matrix4();
  const chunk = i => chunks[i] ??= { n: 0, cap: 0, pos: null, nor: null, col: null, uv: null, d: null, l: null };
  const grow = (C, m) => { if (C.n + m <= C.cap) return; const cap = Math.max(6000, Math.ceil((C.n + m) * 1.5)), up = (T, k, o) => { const a = new T(cap * k); if (o) a.set(o); return a; }; C.pos = up(Float32Array, 3, C.pos); C.nor = up(Int8Array, 4, C.nor); C.col = up(Uint8Array, 4, C.col); C.uv = up(Uint16Array, 2, C.uv); C.d = up(Uint8Array, 4, C.d); C.l = up(Uint8Array, 4, C.l); C.cap = cap; };
  // cache of plain shapes: many parts are the same cylinder
  const shapes = new Map(), shape = (k, f) => { let g = shapes.get(k); if (!g) { g = f(); if (g.index) g = g.toNonIndexed(); if (shapes.size < 900) shapes.set(k, g); } return g; };
  function builder(o = {}) {
    let top = M4(), st = { id: 0, kind: 0, chunk: 0, tr: 0, ...o }; const stack = [], m = M4();
    function put(key, g, pos = [0, 0, 0], q = {}) {
      if (g.index) g = g.toNonIndexed(); const P = g.attributes.position, N = g.attributes.normal, U = q.r4 ? g.attributes.uv : null, cnt = P.count, C = chunk(st.chunk); grow(C, cnt); if (q.rot) m.makeRotationFromEuler(_e.set(q.rot[0], q.rot[1], q.rot[2], 'XYZ')); else m.copy(I); if (q.scale) m.scale(p.set(...q.scale)); m.setPosition(pos[0], pos[1], pos[2]); m.premultiply(top); nm.getNormalMatrix(m); const flip = m.determinant() < 0;
      const c = rgb(q.c || '#ffffff'), c2 = q.c2 ? rgb(q.c2) : null; let y0 = 0, y1 = 1; if (c2) { y0 = 1e9; y1 = -1e9; for (let i = 0; i < cnt; i++) { const y = P.getY(i); if (y < y0) y0 = y; if (y > y1) y1 = y; } } const glow = Math.round(255 * (q.glow || 0)), sh = Math.round(127 * (q.shine ?? SHINE[key] ?? 0)), R = q.r4, tr = Math.round(255 * (q.tr ?? st.tr)), kind = q.kind ?? st.kind, id = q.id ?? st.id;
      for (let i = 0; i < cnt; i++) { const j = flip ? i - i % 3 + (2 - i % 3) : i, w = C.n++; p.fromBufferAttribute(P, j).applyMatrix4(m); n.fromBufferAttribute(N, j).applyMatrix3(nm).normalize(); C.pos[w * 3] = p.x; C.pos[w * 3 + 1] = p.y; C.pos[w * 3 + 2] = p.z; C.nor[w * 4] = n.x * 127; C.nor[w * 4 + 1] = n.y * 127; C.nor[w * 4 + 2] = n.z * 127; C.nor[w * 4 + 3] = sh; const k = c2 ? (P.getY(j) - y0) / Math.max(1e-6, y1 - y0) : 0; for (let z = 0; z < 3; z++) C.col[w * 4 + z] = c2 ? c[z] + (c2[z] - c[z]) * k : c[z]; C.col[w * 4 + 3] = glow;
        if (R) { C.uv[w * 2] = 65535 * (R[0] + (R[2] - R[0]) * U.getX(j)); C.uv[w * 2 + 1] = 65535 * (R[1] + (R[3] - R[1]) * U.getY(j)); } else C.uv[w * 2] = C.uv[w * 2 + 1] = 0; C.d[w * 4] = id; C.d[w * 4 + 1] = kind; C.d[w * 4 + 2] = R ? 1 : 0; C.d[w * 4 + 3] = Math.round(255 * (q.w ?? 0)); C.l[w * 4] = 0; C.l[w * 4 + 1] = 255; C.l[w * 4 + 2] = 255; C.l[w * 4 + 3] = tr; }
      return b;
    }
    const chamfer = (w, h, d, r) => shape(`b${w}|${h}|${d}|${r}`, () => chamferBox(THREE, w, h, d, r)), seg = (q, r) => q.seg ? Math.min(q.seg, 12) : r < 0.03 ? 5 : r < 0.12 ? 8 : 12;
    const quads = L => { const g = new THREE.BufferGeometry(), a = [], u = []; for (const [A, B, C, D, uv] of L) { const w = uv || [[0, 0], [1, 0], [1, 1], [0, 1]]; for (const i of D === C || D === null ? [0, 1, 2] : [0, 1, 2, 0, 2, 3]) { a.push(...[A, B, C, D][i]); u.push(...w[i]); } } g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.computeVertexNormals(); return g; };
    const b = {
      put, geo: put, quads: (k, L, q = {}) => put(k, quads(L), [0, 0, 0], q), set(o2, fn) { const was = st; st = { ...st, ...o2 }; try { fn(b); } finally { st = was; } return b; },
      at(x, y, z, ry, fn) { if (typeof ry === 'function') { fn = ry; ry = 0; } stack.push(top); top = top.clone().multiply(M4().makeRotationY(ry || 0).setPosition(x, y, z)); try { fn(b); } finally { top = stack.pop(); } return b; },
      turn(rot, pos, fn) { stack.push(top); top = top.clone().multiply(M4().makeRotationFromEuler(new THREE.Euler(...rot)).setPosition(...pos)); try { fn(b); } finally { top = stack.pop(); } return b; },
      box(k, [w, h, d], at, q = {}) { const r = Math.min(q.r ?? 0, w / 2.2, h / 2.2, d / 2.2); return put(k, r > 0.004 ? chamfer(w, h, d, r) : shape(`B${w}|${h}|${d}`, () => new THREE.BoxGeometry(w, h, d)), at, q); },
      cyl(k, [a, c, h], at, q = {}) { const s = seg(q, Math.max(a, c)); return put(k, shape(`c${a}|${c}|${h}|${s}|${!!q.open}`, () => new THREE.CylinderGeometry(a, c, h, s, 1, !!q.open)), at, q); },
      lathe(k, prof, at, q = {}) { const s = Math.min(q.seg || 10, 14); return put(k, shape('l' + JSON.stringify(prof) + s, () => new THREE.LatheGeometry(prof.map(v => new THREE.Vector2(Math.max(0, v[0]), v[1])), s)), at, q); },
      tube(k, pts, r, q = {}) { const v = pts.map(a => new V(...a)); let C; if (q.straight || v.length === 2) { C = new THREE.CurvePath(); for (let i = 1; i < v.length; i++) C.add(new THREE.LineCurve3(v[i - 1], v[i])); } else C = new THREE.CatmullRomCurve3(v, !!q.closed); const L = C.getLength(), s = v.length === 2 ? 1 : q.n || Math.max(3, Math.min(24, Math.round(L / Math.max(0.04, r * 5)))); return put(k, new THREE.TubeGeometry(C, s, r, Math.min(q.seg || (r < 0.012 ? 4 : 6), 8), !!q.closed), q.pos || [0, 0, 0], q); },
      torus(k, [R, r], at, q = {}) { const a = Math.min(q.seg || 12, 16), c = Math.min(q.seg2 || 4, 6); return put(k, shape(`t${R}|${r}|${a}|${c}|${q.arc || 0}`, () => new THREE.TorusGeometry(R, r, c, a, q.arc || Math.PI * 2)), at, q); },
      sphere(k, r, at, q = {}) { const s = Math.min(q.seg || (r < 0.04 ? 5 : 8), 12), h = s < 5 ? 2 : Math.max(3, Math.round(s * 0.6)); return put(k, shape(`s${r}|${s}|${!!q.half}`, () => new THREE.SphereGeometry(r, s, h, 0, Math.PI * 2, 0, q.half ? Math.PI / 2 : Math.PI)), at, q); },
      extrude(k, s, depth, at, q = {}) { const h = s.isShape ? s : new THREE.Shape(s.map(a => new THREE.Vector2(a[0], a[1]))); return put(k, new THREE.ExtrudeGeometry(h, { depth, bevelEnabled: false, curveSegments: q.seg || 6 }), at, q); },
      print() { return b; },      // (the clubs' lettering: not drawn here)
      // a picture from the atlas: w by h, its middle at `at`, facing +z
      pic(R, [w, h], at, q = {}) { return put('paper', shape(`p${w}|${h}`, () => new THREE.PlaneGeometry(w, h)), at, { ...q, r4: R }); },
    }; return b;
  }
  function mesh(i) { const C = chunks[i]; if (!C || !C.n) return null; const g = new THREE.BufferGeometry(), k = C.n, a = (n2, arr, s, norm, T) => g.setAttribute(n2, new THREE.BufferAttribute(arr.slice(0, k * s), s, norm)); a('position', C.pos, 3, false); a('normal', C.nor, 4, true); a('aC', C.col, 4, true); a('uv', C.uv, 2, true); a('aD', C.d, 4, false); a('aL', C.l, 4, true); g.computeBoundingSphere(); g.boundingSphere.radius += 1; return g; }
  return { builder, chunks, chunk, mesh, free(i) { chunks[i] = undefined; }, tris: i => chunks[i] ? chunks[i].n / 3 : 0 };
}
function chamferBox(THREE, w, h, d, r) {      // a box with its edges taken off: 44 triangles
  const X = w / 2, Y = h / 2, Z = d / 2, x = X - r, y = Y - r, z = Z - r, v = [], tri = (a, b, c, n) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], t = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], k = (u[1] * t[2] - u[2] * t[1]) * n[0] + (u[2] * t[0] - u[0] * t[2]) * n[1] + (u[0] * t[1] - u[1] * t[0]) * n[2]; if (k < 0) v.push(...a, ...c, ...b); else v.push(...a, ...b, ...c); }, quad = (a, b, c, e, n) => { tri(a, b, c, n); tri(a, c, e, n); };
  for (const s of [-1, 1]) { quad([s * X, -y, -z], [s * X, y, -z], [s * X, y, z], [s * X, -y, z], [s, 0, 0]); quad([-x, s * Y, -z], [x, s * Y, -z], [x, s * Y, z], [-x, s * Y, z], [0, s, 0]); quad([-x, -y, s * Z], [x, -y, s * Z], [x, y, s * Z], [-x, y, s * Z], [0, 0, s]);
    for (const t of [-1, 1]) { quad([s * X, t * y, -z], [s * X, t * y, z], [s * x, t * Y, z], [s * x, t * Y, -z], [s, t, 0]); quad([s * X, -y, t * z], [s * X, y, t * z], [s * x, y, t * Z], [s * x, -y, t * Z], [s, 0, t]); quad([-x, s * Y, t * z], [x, s * Y, t * z], [x, s * y, t * Z], [-x, s * y, t * Z], [0, s, t]); for (const q of [-1, 1]) tri([s * X, t * y, q * z], [s * x, t * Y, q * z], [s * x, t * y, q * Z], [s, t, q]); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(v.length / 3 * 2), 2)); return g;
}
