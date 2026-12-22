/* THE AUDITORIUMS' DETAIL: WHAT EVERY HOUSE SHARES  (assets/auditoriums/common.js; docs/auditoriums-detail.md)
   An ES module, three.js handed in (no import of its own but RoundedBoxGeometry's maker below, which takes THREE too).
   Everything here is drawn the way the halls are: unlit (MeshBasicMaterial), its light baked into vertex colours off the
   normals (the halls' VW_LIGHT), an occlusion that darkens toward the floor, real textures (the CC0 library's, sized by
   tools/auditoriums-textures.py), and dimmed with the house by its material colours (ctx.dim). Lamps that must glow with the
   house out (aisle lights, exit signs) are in materials ctx.dim never sees.
   THE CHAIR: a theatre seat in its own frame — the origin on the floor under the middle of its seat pan, +z toward the stage,
   +x to the sitter's right, metres — of five parts in four instanced meshes: the back (a padded cushion curved round the
   sitter, in a moulded shell), the left end standard with its wooden armrest (the next seat's is its right one; a row's end
   gets an end panel), and the tip-up seat pan (cushion and its shell) on a hinge: down when the seat is taken, up when not.
   Every edge rounded (bevelled extrusions, rounded boxes). Seats wider or narrower than the model's are scaled across. */

export const LIGHT = { x: 0.35, y: 0.80, z: -0.48 };   // the direction the baked light comes from (the halls' VW_LIGHT, normalised below)
{ const l = Math.hypot(LIGHT.x, LIGHT.y, LIGHT.z); LIGHT.x /= l; LIGHT.y /= l; LIGHT.z /= l; }

const texCache = new Map();
// A texture of the folder's, sRGB, repeating, mipmapped, anisotropic
export function tex(THREE, ctx, name, rep = 1) {
  const key = name + '|' + rep;
  if (texCache.has(key)) return texCache.get(key);
  let done; const ready = new Promise(r => { done = r; });
  const t = new THREE.TextureLoader().load(ctx.base + 'textures/' + name, () => { if (ctx.renderer) ctx.renderer.initTexture(t); ctx.requestRender && ctx.requestRender(); done(true); }, undefined, () => done(false));
  t.userData.ready = ready;
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 4;
  texCache.set(key, t); return t;
}

// The light baked into a geometry's vertex colours: colour × (0.5 + 0.3 |n·L| + 0.2 up) × the floor's occlusion (dark at
// y0, none from y1 up). col: a THREE.Color or a function of (x, y, z) giving one. Its own copy, non-indexed kept indexed.
export function bake(THREE, g, col, o = {}) {
  const P = g.attributes.position, N = g.attributes.normal, n = P.count, c = new Float32Array(n * 3);
  const y0 = o.y0 ?? 0, y1 = o.y1 ?? 0.6, ao = o.ao ?? 0.55, glow = !!o.glow, cc = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i), y = P.getY(i);
    let k = glow ? 1 : 0.50 + 0.30 * Math.abs(nx * LIGHT.x + ny * LIGHT.y + nz * LIGHT.z) + 0.20 * Math.max(0, ny);
    if (!glow) { const t = Math.min(1, Math.max(0, (y - y0) / Math.max(1e-6, y1 - y0))); k *= ao + (1 - ao) * t * t * (3 - 2 * t); }
    if (o.under && ny < -0.5) k *= o.under;                                       // undersides darker still
    const q = typeof col === 'function' ? col(P.getX(i), y, P.getZ(i), cc) : col;
    c[3 * i] = q.r * k; c[3 * i + 1] = q.g * k; c[3 * i + 2] = q.b * k;
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}

// A rounded rectangle as a THREE.Shape (x0..x1, y0..y1, corner r)
export function rrect(THREE, x0, y0, x1, y1, r) {
  const s = new THREE.Shape(); r = Math.min(r, (x1 - x0) / 2, (y1 - y0) / 2);
  s.moveTo(x0 + r, y0); s.lineTo(x1 - r, y0); s.quadraticCurveTo(x1, y0, x1, y0 + r); s.lineTo(x1, y1 - r); s.quadraticCurveTo(x1, y1, x1 - r, y1);
  s.lineTo(x0 + r, y1); s.quadraticCurveTo(x0, y1, x0, y1 - r); s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0);
  return s;
}
// A curved band, concave toward +z (toward the sitter), seen from above: half-width hw, thickness t, the curve's radius R,
// its ends rounded; as a Shape in (x, −z) for an extrusion along y (extrudeUp).
export function band(THREE, hw, t, R, r) {
  const s = new THREE.Shape(), n = 10, pts = [];
  const zf = x => R - Math.sqrt(Math.max(0, R * R - x * x));           // the front face's z at x (0 in the middle, forward at the ends)
  for (let i = 0; i <= n; i++) { const x = -hw + r + (2 * hw - 2 * r) * i / n; pts.push([x, zf(x)]); }   // the front, left to right
  const back = pts.map(([x, z]) => [x, z - t]).reverse();
  s.moveTo(pts[0][0], -pts[0][1]);
  for (const [x, z] of pts.slice(1)) s.lineTo(x, -z);
  { const [x, z] = pts[n]; s.quadraticCurveTo(x + r, -(z - t / 2) - t / 2, x + r, -(z - t / 2)); s.quadraticCurveTo(x + r, -(z - t) + t / 2, back[0][0], -back[0][1]); }
  for (const [x, z] of back.slice(1)) s.lineTo(x, -z);
  { const [x, z] = pts[0]; s.quadraticCurveTo(x - r, -(z - t) + t / 2, x - r, -(z - t / 2)); s.quadraticCurveTo(x - r, -z - t / 2, x, -z); }
  return s;
}
// A shape in (x, −z) extruded up from y0 by h, its top and bottom edges bevelled by b (all within y0…y0+h)
export function extrudeUp(THREE, shape, y0, h, b, seg = 3, cs = 6) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(0.001, h - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b * 0.9, bevelOffset: -b * 0.9, bevelSegments: seg, curveSegments: cs });
  g.rotateX(-Math.PI / 2); g.translate(0, y0 + b, 0);
  return g;
}
// A shape in (−z, y) (a side elevation) extruded across x from x0 by w, its edges bevelled by b
export function extrudeAcross(THREE, shape, x0, w, b, seg = 2, cs = 6) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(0.001, w - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b * 0.9, bevelOffset: -b * 0.9, bevelSegments: seg, curveSegments: cs });
  g.rotateY(Math.PI / 2); g.translate(x0 + b, 0, 0);
  return g;
}
// A rounded box (a bevelled extrusion of a rounded rectangle): w × h × d about its middle (cx, cy, cz)
export function rbox(THREE, w, h, d, r, cx = 0, cy = 0, cz = 0, seg = 2) {
  const g = extrudeUp(THREE, rrect(THREE, -w / 2, -d / 2, w / 2, d / 2, r), -h / 2, h, Math.min(r, h / 2 - 0.0005), seg, 4);
  g.translate(cx, cy, cz); return g;
}
// A geometry mirrored across x (its triangles turned back the right way round)
export function mirrorX(THREE, g) {
  if (g.index) g = g.toNonIndexed(); g.scale(-1, 1, 1);
  for (const a of Object.values(g.attributes)) { const k = a.itemSize, arr = a.array; for (let t = 0; t < a.count; t += 3) for (let c = 0; c < k; c++) { const i1 = (t + 1) * k + c, i2 = (t + 2) * k + c, v = arr[i1]; arr[i1] = arr[i2]; arr[i2] = v; } a.needsUpdate = true; }
  return g;
}
export function merge(THREE, mergeGeometries, list) {
  const gs = list.map(g => { const x = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(x.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) x.deleteAttribute(k); return x; });
  const m = mergeGeometries(gs, false); list.forEach(g => g.dispose()); return m;
}

// ---- THE CHAIR
export const CHAIR = {
  w: 0.50,                // the seat's width, standard to standard (scaled per seat to its spacing)
  pan: { top: 0.47, t: 0.10, z0: -0.19, z1: 0.25, inset: 0.035, tilt: 0.06, up: -1.38, hinge: [-0.075, -0.16] },   // its top over the floor, thickness, back/front, in from each standard; raked; up (rad); the hinge's y under the top, z
  back: { y0: 0.40, h: 0.58, t: 0.08, z: -0.235, R: 0.85, rake: 0.20, shell: 0.025 },   // its foot over the floor, height, thickness, its front at the foot; the curve's radius; raked back; the shell
  std: { t: 0.05, top: 0.64, z0: -0.33, z1: 0.14 },   // the end standard: thickness, its top over the floor, its back and front
  arm: { w: 0.06, h: 0.035, z0: -0.30, z1: 0.20 },
};
export function chairGeos(THREE, mergeGeometries, o = {}) {
  const C = CHAIR, W = C.w, P = C.pan, B = C.back, S = C.std, A = C.arm;
  const fab = o.fabric || new THREE.Color(1, 1, 1), shell = o.shell || new THREE.Color(0.10, 0.09, 0.10), wood = o.wood || new THREE.Color(0.55, 0.36, 0.22), std = o.std || shell;
  const bk = (g, c, extra) => bake(THREE, g, c, { y0: 0, y1: 0.7, ao: 0.45, under: 0.6, ...extra });
  // the back: the cushion curved round the sitter, raked back about its foot; its shell behind and over it
  const rake = g => { g.translate(0, -B.y0, -B.z); g.rotateX(-B.rake); g.translate(0, B.y0, B.z); return g; };
  const hw = W / 2 - 0.035;
  const cushion = rake(extrudeUp(THREE, band(THREE, hw, B.t, B.R, 0.03), B.y0 + 0.02, B.h - 0.03, 0.03, 3, 3));
  cushion.translate(0, 0, B.z);
  const shellG = rake(extrudeUp(THREE, band(THREE, hw + 0.012, B.shell, B.R, 0.012), B.y0 - 0.01, B.h + 0.03, 0.012, 2, 3));
  shellG.translate(0, 0, B.z - B.t - 0.002);
  // the standard: a side elevation (−z, y), bevelled all round, under the sitter's left; the arm on it
  const sh = new THREE.Shape(), Z = z => -z;
  sh.moveTo(Z(S.z0 + 0.02), 0); sh.lineTo(Z(S.z1 - 0.03), 0); sh.quadraticCurveTo(Z(S.z1), 0, Z(S.z1), 0.05);
  sh.lineTo(Z(S.z1 - 0.01), S.top - 0.08); sh.quadraticCurveTo(Z(S.z1 - 0.015), S.top, Z(S.z1 - 0.07), S.top);
  sh.lineTo(Z(S.z0 + 0.06), S.top); sh.quadraticCurveTo(Z(S.z0), S.top, Z(S.z0 + 0.005), S.top - 0.07);
  sh.lineTo(Z(S.z0 + 0.02), 0.03); sh.quadraticCurveTo(Z(S.z0 + 0.02), 0, Z(S.z0 + 0.05), 0);
  const stdG = extrudeAcross(THREE, sh, -W / 2 - S.t / 2, S.t, 0.01, 2, 5);
  const armG = rbox(THREE, A.w, A.h, A.z1 - A.z0, 0.016, -W / 2, S.top + A.h / 2 - 0.004, (A.z0 + A.z1) / 2, 3);
  // the pan, about its hinge (the instance's matrix turns it): cushion with rounded edges, its shell under it
  const ph = P.top + P.hinge[0], pz = P.hinge[1], pw = W - 2 * P.inset - S.t;
  const panC = extrudeUp(THREE, rrect(THREE, -pw / 2, -P.z1, pw / 2, -P.z0, 0.06), P.top - P.t, P.t, 0.035, 3, 4);
  const panS = rbox(THREE, pw - 0.02, 0.028, P.z1 - P.z0 - 0.03, 0.012, 0, P.top - P.t - 0.012, (P.z0 + P.z1) / 2, 2);
  for (const g of [panC, panS]) { g.translate(0, -ph, -pz); g.rotateX(-P.tilt); }   // (the hinge at the origin; its rake)
  const up = merge(THREE, mergeGeometries, [bk(cushion, fab)]);
  const frame = merge(THREE, mergeGeometries, [bk(shellG, shell), bk(stdG, std)]);
  const arm = merge(THREE, mergeGeometries, [bk(armG, new THREE.Color(1, 1, 1).lerp(wood, 0.25), { ao: 1 })]);
  const pan = merge(THREE, mergeGeometries, [bk(panC, fab, { y0: -0.2, y1: 0.05 })]);
  const panShell = merge(THREE, mergeGeometries, [bk(panS, shell, { y0: -0.2, y1: 0.05 })]);
  return { up, frame, arm, pan, panShell, hinge: new THREE.Vector3(0, ph, pz) };
}

// ---- THE END PANEL at a row's end (the aisle side): a tall bevelled panel with a moulded cap, its row's letter on a brass
// plate (in the plates' atlas), an aisle light low on its face (in the lamps). Frame: as the chair's, its face toward +x
// (the aisle) — a left end is turned π about y. Returns { frame (wood/standard), lampAt: [x, y, z] of the lamp's face }
export function endPanelGeo(THREE, mergeGeometries, o = {}) {
  const S = CHAIR.std, col = o.col || new THREE.Color(0.10, 0.09, 0.10), cap = o.cap || new THREE.Color(0.55, 0.36, 0.22);
  const sh = new THREE.Shape(), Z = z => -z, z0 = S.z0 - 0.04, z1 = S.z1 + 0.04, top = S.top + 0.06;
  sh.moveTo(Z(z0 + 0.03), 0); sh.lineTo(Z(z1 - 0.03), 0); sh.quadraticCurveTo(Z(z1), 0, Z(z1), 0.04); sh.lineTo(Z(z1), top - 0.12);
  sh.quadraticCurveTo(Z(z1), top, Z(z1 - 0.12), top); sh.lineTo(Z(z0 + 0.05), top); sh.quadraticCurveTo(Z(z0), top, Z(z0), top - 0.05);
  sh.lineTo(Z(z0), 0.04); sh.quadraticCurveTo(Z(z0), 0, Z(z0 + 0.03), 0);
  const w = 0.055, x0 = CHAIR.w / 2 - 0.0;   // its inner face on the seat's right standard's line
  const panel = extrudeAcross(THREE, sh, x0 - 0.01, w, 0.012, 3, 6);
  const capG = rbox(THREE, w + 0.02, 0.04, z1 - z0 - 0.06, 0.018, x0 - 0.01 + w / 2, top + 0.012, (z0 + z1) / 2 - 0.02, 3);
  const g = merge(THREE, mergeGeometries, [bake(THREE, panel, col, { y0: 0, y1: 0.8, ao: 0.5 }), bake(THREE, capG, cap)]);
  return { frame: g, face: x0 - 0.01 + w + 0.0015, z0, z1, top };
}

// ---- THE PLATES: numbers and letters engraved on brass, one canvas atlas (cells of 64 × 32), merged quads with their UVs
export function plateAtlas(THREE, labels) {
  const cw = 64, ch = 32, cols = 32, rows = Math.ceil(labels.length / cols), cv = document.createElement('canvas');
  cv.width = cw * cols; cv.height = ch * Math.max(1, rows);
  const g = cv.getContext('2d'), cell = new Map();
  labels.forEach((s, i) => {
    const x = (i % cols) * cw, y = Math.floor(i / cols) * ch;
    const gr = g.createLinearGradient(x, y, x, y + ch); gr.addColorStop(0, '#d9b66a'); gr.addColorStop(0.5, '#b48f45'); gr.addColorStop(1, '#8a6a2c');
    g.fillStyle = gr; g.fillRect(x, y, cw, ch);
    g.strokeStyle = '#6d5222'; g.lineWidth = 2; g.strokeRect(x + 2, y + 2, cw - 4, ch - 4);
    g.fillStyle = '#2a1d0c'; g.font = `bold ${s.length > 3 ? 17 : 22}px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(s, x + cw / 2, y + ch / 2 + 1);
    cell.set(s, [(i % cols) / cols, 1 - (Math.floor(i / cols) + 1) / Math.max(1, rows), 1 / cols, 1 / Math.max(1, rows)]);
  });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true;
  return { tex: t, cell };
}
// A plate quad: centre c, its face's normal n (horizontal), width w, height h, the atlas cell uv → positions/uvs pushed
export function plateQuad(out, c, nx, nz, w, h, uv) {
  const rx = nz, rz = -nx;                                              // right, seen facing it
  const p = (a, b) => [c[0] + rx * a, c[1] + b, c[2] + rz * a];
  const q = [p(-w / 2, -h / 2), p(w / 2, -h / 2), p(w / 2, h / 2), p(-w / 2, h / 2)], u = [[uv[0], uv[1]], [uv[0] + uv[2], uv[1]], [uv[0] + uv[2], uv[1] + uv[3]], [uv[0], uv[1] + uv[3]]];
  for (const i of [0, 1, 2, 0, 2, 3]) { out.p.push(...q[i]); out.uv.push(...u[i]); }
}
export function rowLetter(i) { const A = 'ABCDEFGHJKLMNOPQRSTUVWXYZ'; return i < A.length ? A[i] : A[Math.floor(i / A.length) - 1] + A[i % A.length]; }   // (no I, as theatres do)

// ---- THE CHAIRS: every seat of a house as instances. seats: [{ x, y (its floor), z, yaw (facing, +z of the chair), w (its
// width), row (an index), n (its number), end: -1 | 1 | 0 (a row's left / right end, seen by the sitter) }]. colour(i) → a
// THREE.Color for its upholstery. Returns the group (to place in the world), the meshes, and set(taken: Uint8Array) for the pans.
export function buildChairs(THREE, mergeGeometries, ctx, seats, o = {}) {
  const geo = chairGeos(THREE, mergeGeometries, o), n = seats.length, group = new THREE.Group(); group.name = o.name || 'aud chairs';
  const fab = tex(THREE, ctx, 'fabric.jpg', 1), wood = tex(THREE, ctx, 'wood.jpg', 1);
  fab.repeat.set(5, 5);
  const mUp = new THREE.MeshBasicMaterial({ map: fab, vertexColors: true, toneMapped: false, name: (o.name || 'aud') + ': upholstery' });
  const mFr = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, name: (o.name || 'aud') + ': frame' });
  const mWd = new THREE.MeshBasicMaterial({ map: wood, vertexColors: true, toneMapped: false, name: (o.name || 'aud') + ': armrests' });
  const mk = (g, m, nm) => { const x = new THREE.InstancedMesh(g, m, n); x.name = nm; x.frustumCulled = false; x.userData.noCollide = true; x.castShadow = x.receiveShadow = false; group.add(x); return x; };
  const up = mk(geo.up, mUp, 'chair backs'), fr = mk(geo.frame, mFr, 'chair frames'), arm = mk(geo.arm, mWd, 'chair armrests'), pan = mk(geo.pan, mUp, 'chair pans'), panS = mk(geo.panShell, mFr, 'chair pan shells');
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
  const base = [];
  for (let i = 0; i < n; i++) {
    const S = seats[i];
    M.compose(p.set(S.x, S.y, S.z), q.setFromAxisAngle(Y, S.yaw), s.set(S.w / CHAIR.w, 1, 1));
    up.setMatrixAt(i, M); fr.setMatrixAt(i, M); arm.setMatrixAt(i, M); base.push(M.clone());
    const col = o.colour ? o.colour(i, c) : c.setRGB(0.6, 0.2, 0.25); up.setColorAt(i, col); pan.setColorAt(i, col);
  }
  // the pans on their hinges
  const hingeM = new THREE.Matrix4().makeTranslation(geo.hinge.x, geo.hinge.y, geo.hinge.z), R = new THREE.Matrix4(), T = new THREE.Matrix4();
  const panUp = new THREE.Matrix4().multiplyMatrices(hingeM, R.makeRotationX(CHAIR.pan.up)), panDown = hingeM.clone();
  const state = new Uint8Array(n).fill(2);
  const set = (taken) => {
    let changed = 0;
    for (let i = 0; i < n; i++) { const t = taken ? taken[i] : 0; if (state[i] === t) continue; state[i] = t; changed++;
      T.multiplyMatrices(base[i], t ? panDown : panUp); pan.setMatrixAt(i, T); panS.setMatrixAt(i, T); }
    if (changed) { pan.instanceMatrix.needsUpdate = panS.instanceMatrix.needsUpdate = true; }
    return changed;
  };
  set(null);
  // the ends: an end panel at each row's end (on the aisle side: a right end's on the sitter's right, a left end's mirrored onto
  // the left), the row's letter on it, an aisle light low on its face and its pool on the aisle's floor
  const ends = seats.map((S, i) => [S, i]).filter(([S]) => S.end);
  const EP = endPanelGeo(THREE, mergeGeometries, { col: o.std || o.shell, cap: o.wood }), EPL = mirrorX(THREE, EP.frame.clone());
  const epR = new THREE.InstancedMesh(EP.frame, mFr, Math.max(1, ends.length)), epL = new THREE.InstancedMesh(EPL, mFr, Math.max(1, ends.length));
  for (const e of [epR, epL]) { e.frustumCulled = false; e.userData.noCollide = true; e.count = 0; group.add(e); } epR.name = 'row ends, right'; epL.name = 'row ends, left';
  const plates = { p: [], uv: [] }, lamps = { p: [], c: [] }, glow = { p: [], uv: [] }, wv = new THREE.Vector3(), nv = new THREE.Vector3();
  const labels = new Set(); for (const S of seats) { labels.add(String(S.n)); if (S.end) labels.add(rowLetter(S.row)); }
  const atlas = plateAtlas(THREE, [...labels]);
  for (const [S, i] of ends) {
    const m = base[i], sg = S.end, e = sg > 0 ? epR : epL; e.setMatrixAt(e.count++, m);
    const f = sg * EP.face, cz = (EP.z0 + EP.z1) / 2;
    nv.set(sg, 0, 0).transformDirection(m);
    wv.set(f + sg * 0.002, EP.top - 0.16, cz + 0.02).applyMatrix4(m); plateQuad(plates, wv.toArray(), nv.x, nv.z, 0.11, 0.055, atlas.cell.get(rowLetter(S.row)));
    wv.set(f + sg * 0.003, 0.17, cz + 0.06).applyMatrix4(m); lampQuad(lamps, wv.toArray(), nv.x, nv.z, 0.07, 0.022, o.lamp || [1.0, 0.62, 0.28]);
    wv.set(f + sg * 0.32, 0.006, cz + 0.06).applyMatrix4(m); poolQuad(glow, wv.toArray(), 0.36);
  }
  // a number on every seat: a small plate on the back of its shell, at the top, for the row behind
  for (let i = 0; i < n; i++) {
    const S = seats[i], m = base[i], B = CHAIR.back, h = B.y0 + B.h * Math.cos(B.rake) - 0.07, z = B.z - B.t - B.shell - 0.004 - Math.sin(B.rake) * (B.h - 0.07);
    wv.set(0, h, z).applyMatrix4(m); nv.set(0, 0, -1).transformDirection(m);
    plateQuad(plates, wv.toArray(), nv.x, nv.z, 0.07, 0.035, atlas.cell.get(String(S.n)));
  }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(plates.p, 3)); pg.setAttribute('uv', new THREE.Float32BufferAttribute(plates.uv, 2));
  const mPl = new THREE.MeshBasicMaterial({ map: atlas.tex, toneMapped: false, name: (o.name || 'aud') + ': plates', polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const pm = new THREE.Mesh(pg, mPl); pm.name = 'seat plates'; pm.userData.noCollide = true; group.add(pm);
  const lampsMesh = lampMesh(THREE, lamps, (o.name || 'aud') + ': aisle lights'), poolMesh = poolsMesh(THREE, glow, (o.name || 'aud') + ': aisle pools', o.lamp);
  const lampGroup = new THREE.Group(); lampGroup.name = (o.name || 'aud') + ' lamps'; lampGroup.add(lampsMesh, poolMesh);
  return { group, lampGroup, up, frame: fr, pan, panShell: panS, endsR: epR, endsL: epL, plates: pm, set, state, dimmed: [mUp, mFr, mWd, mPl], textures: [fab, wood, atlas.tex], n, nEnds: ends.length,
    tris: (geo.up.attributes.position.count + geo.frame.attributes.position.count + geo.arm.attributes.position.count + geo.pan.attributes.position.count + geo.panShell.attributes.position.count) / 3 };
}

// ---- LAMPS: glowing quads (aisle lights, exit signs' faces) and the soft pools they throw, never dimmed
export function lampQuad(out, c, nx, nz, w, h, rgb) {
  const rx = nz, rz = -nx, p = (a, b) => [c[0] + rx * a, c[1] + b, c[2] + rz * a];
  const q = [p(-w / 2, -h / 2), p(w / 2, -h / 2), p(w / 2, h / 2), p(-w / 2, h / 2)];
  for (const i of [0, 1, 2, 0, 2, 3]) { out.p.push(...q[i]); out.c.push(...rgb); }
}
export function lampMesh(THREE, L, name) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(L.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(L.c, 3));
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: THREE.DoubleSide, name, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const x = new THREE.Mesh(g, m); x.name = name; x.userData.noCollide = true; return x;
}
export function poolQuad(out, c, r) {
  const q = [[c[0] - r, c[1], c[2] - r], [c[0] + r, c[1], c[2] - r], [c[0] + r, c[1], c[2] + r], [c[0] - r, c[1], c[2] + r]], u = [[0, 0], [1, 0], [1, 1], [0, 1]];
  for (const i of [0, 2, 1, 0, 3, 2]) { out.p.push(...q[i]); out.uv.push(...u[i]); }
}
let poolTex = null;
export function poolsMesh(THREE, G, name, rgb = [1.0, 0.62, 0.28]) {
  if (!poolTex) { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    poolTex = new THREE.CanvasTexture(cv); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(G.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(G.uv, 2));
  const m = new THREE.MeshBasicMaterial({ map: poolTex, color: new THREE.Color(rgb[0] * 0.22, rgb[1] * 0.22, rgb[2] * 0.22), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, name, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  m.forceSinglePass = true;
  const x = new THREE.Mesh(g, m); x.name = name; x.userData.noCollide = true; x.renderOrder = 2; return x;
}

// ---- EXIT SIGNS: a box with a lit green face (EXIT and a running man drawn here), over a doorway. at: [{ p: [x, y, z], n: [nx, nz] }]
let exitTex = null;
export function exitSigns(THREE, mergeGeometries, at, name = 'aud exits') {
  if (!exitTex) { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 96; const g = cv.getContext('2d');
    g.fillStyle = '#0c7a35'; g.fillRect(0, 0, 256, 96); g.fillStyle = '#eafff0'; g.font = 'bold 58px Arial, sans-serif'; g.textBaseline = 'middle'; g.fillText('EXIT', 92, 52);
    g.lineWidth = 9; g.strokeStyle = '#eafff0'; g.lineCap = 'round'; g.beginPath(); g.arc(46, 22, 8, 0, 7); g.fill();
    g.beginPath(); g.moveTo(44, 34); g.lineTo(36, 58); g.lineTo(52, 80); g.moveTo(36, 58); g.lineTo(20, 76); g.moveTo(42, 40); g.lineTo(62, 50); g.moveTo(42, 40); g.lineTo(24, 46); g.stroke();
    exitTex = new THREE.CanvasTexture(cv); exitTex.colorSpace = THREE.SRGBColorSpace; }
  const body = [], face = { p: [], uv: [] };
  for (const e of at) {
    const [x, y, z] = e.p, [nx, nz] = e.n, yaw = Math.atan2(nx, nz);
    const b = rbox(THREE, 0.36, 0.17, 0.07, 0.012, 0, 0, 0, 2); b.rotateY(yaw); b.translate(x, y, z); body.push(bake(THREE, b, new THREE.Color(0.75, 0.75, 0.72), { ao: 1 }));
    const rx = nz, rz = -nx, c = [x + nx * 0.037, y, z + nz * 0.037], p = (a, bb) => [c[0] + rx * a, c[1] + bb, c[2] + rz * a];
    const q = [p(-0.16, -0.065), p(0.16, -0.065), p(0.16, 0.065), p(-0.16, 0.065)], u = [[0, 0], [1, 0], [1, 1], [0, 1]];
    for (const i of [0, 1, 2, 0, 2, 3]) { face.p.push(...q[i]); face.uv.push(...u[i]); }
  }
  const g = new THREE.Group(); g.name = name;
  if (body.length) { const m = new THREE.Mesh(merge(THREE, mergeGeometries, body), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, name: name + ': boxes' })); m.name = name + ' boxes'; m.userData.noCollide = true; g.add(m); }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(face.p, 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(face.uv, 2));
  const fm = new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ map: exitTex, toneMapped: false, side: THREE.DoubleSide, name: name + ': faces' })); fm.name = name + ' faces'; fm.userData.noCollide = true; g.add(fm);
  return g;
}

// ---- ROWS: seats → rows by their lateral neighbours (a chain of seats each within `gap` of the next across its own x), each
// row numbered from the sitter's right (house right as you face the stage is the sitter's right) and its ends marked.
export function rowsOf(seats, gap = 0.75) {
  const n = seats.length, cell = 2.0, grid = new Map(), key = (x, z) => Math.floor(x / cell) + ',' + Math.floor(z / cell);
  seats.forEach((s, i) => { const k = key(s.x, s.z); (grid.get(k) || grid.set(k, []).get(k)).push(i); });
  const right = new Int32Array(n).fill(-1), left = new Int32Array(n).fill(-1);
  for (let i = 0; i < n; i++) {
    const s = seats[i], rx = Math.cos(s.yaw), rz = -Math.sin(s.yaw);   // the sitter's right (+x of the chair) in the world
    let best = -1, bd = 1e9; const cx = Math.floor(s.x / cell), cz = Math.floor(s.z / cell);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const j of grid.get((cx + a) + ',' + (cz + b)) || []) {
      if (j === i) continue; const t = seats[j], dx = t.x - s.x, dz = t.z - s.z, dy = Math.abs(t.y - s.y), along = dx * rx + dz * rz, off = Math.abs(-dx * rz + dz * rx);
      if (along > 0.2 && along < gap + 0.3 && off < 0.25 && dy < 0.12 && along < bd) { bd = along; best = j; }
    }
    right[i] = best;
  }
  for (let i = 0; i < n; i++) if (right[i] >= 0) { if (left[right[i]] < 0) left[right[i]] = i; else right[i] = -1; }
  const rows = [];
  for (let i = 0; i < n; i++) if (left[i] < 0) { const r = []; for (let j = i, g = 0; j >= 0 && g < 400; j = right[j], g++) r.push(j); rows.push(r); }
  return { rows, left, right };
}

// ---- EXIT SIGNS OVER DOORS: for each door of THE DOORS (its frame, its head), a sign on the wall over it on the side facing
// `centre` (the hall's middle, [x, z]): the wall's face found by a ray from 2 m out at the sign's height (meshes: the hall's).
export function exitAtDoors(THREE, doors, centre, meshes, o = {}) {
  const out = [], ray = new THREE.Raycaster(), q = new THREE.Vector3(), d = new THREE.Vector3(), up = o.up ?? 0.32;
  for (const e of doors) {
    const fr = e.leaves && e.leaves[0] && e.leaves[0].parent; if (!fr) continue;
    fr.updateMatrixWorld(true); const n = new THREE.Vector3(0, 0, 1).transformDirection(fr.matrixWorld); n.y = 0; n.normalize();
    if ((centre[0] - e.cx) * n.x + (centre[1] - e.cz) * n.z < 0) n.negate();
    const head = Number.isFinite(e.headY) ? e.headY : (e.y0 ?? e.fy) + (e.H || 2.1);   // (house 1's doorways carry their height, not a head)
    if (!Number.isFinite(head) || !Number.isFinite(e.cx)) continue;
    const y = head + up; q.set(e.cx + n.x * 2.0, y, e.cz + n.z * 2.0); d.copy(n).negate();
    ray.set(q, d); ray.far = 2.6; const h = ray.intersectObjects(meshes, false)[0];
    const at = h ? 2.0 - h.distance : 0.1;                                // the wall's face, out from the door's line
    out.push({ p: [e.cx + n.x * (at + 0.04), y, e.cz + n.z * (at + 0.04)], n: [n.x, n.z] });
  }
  return out;
}
