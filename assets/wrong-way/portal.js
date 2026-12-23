/* WRONG WAY: THE SHOW PORTAL (docs/wrong-way-production.md, THE FRAME). Act One's sets are the size of rooms and the opening is 17 m
   wide: a false proscenium of old painted boards stands in it, two sides that slide and a header that flies, closed to each scene's own
   picture and opened right out in the intermission for Act Two. It stands between the proscenium wall (its stage face z 0.46) and the
   house curtain (from z 0.66): sides z 0.47…0.53, header 0.54…0.60. The scenery's frame: x the audience's left +, metres.
     const p = build({ THREE, textureLoader }); group.add(p.group); p.set({ l, r, h });     // where its edges stand: l > 0 > r, h the header's
   Where they stand is show.js's apertureAt(D, P), a pure function of the show's clock. */
export const SIDE_W = 4.5, HEAD_H = 5.0, OPEN = { l: 8.5, r: -8.5, h: 8.05 };
export function build({ THREE, textureLoader = new THREE.TextureLoader() }) {
  const group = new THREE.Group(), bag = [], keep = o => (bag.push(o), o); group.name = 'wrong way: the show portal'; group.userData.noCollide = true;
  const tex = (n, srgb) => { const t = keep(textureLoader.load(new URL(`textures/${n}.jpg`, import.meta.url).href)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const boards = keep(new THREE.MeshStandardMaterial({ map: tex('painted_plaster_wall_diff', true), normalMap: tex('wood_table_worn_nor'), normalScale: new THREE.Vector2(1.1, 1.1), roughness: 0.86, vertexColors: true })), trim = keep(new THREE.MeshStandardMaterial({ map: tex('painted_plaster_wall_diff', true), normalMap: tex('painted_plaster_wall_nor'), normalScale: new THREE.Vector2(0.6, 0.6), roughness: 0.7, vertexColors: true }));
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, col = new THREE.Color(), P = { b: [], t: [] };
  // a board: a box with eased edges facing the house, its own shade, its own piece of the picture
  const board = (L, x0, x1, y0, y1, z0, z1, hex, tile, turn) => { const e = 0.008, q = [], N = [], U = [], C = [], I = [], u0 = rnd() * 5, v0 = rnd() * 5; col.set(hex).multiplyScalar(0.8 + 0.35 * rnd());
    const face = (a, b, c, d, n) => { const k = q.length / 3; for (const p of [a, b, c, d]) { q.push(...p); N.push(...n); const s = turn ? [p[1], p[0]] : [p[0], p[1]]; U.push(u0 + s[0] / tile, v0 + (s[1] + p[2]) / tile); C.push(col.r, col.g, col.b); } I.push(k, k + 1, k + 2, k, k + 2, k + 3); };
    const f = z0, r = z1, A = [x0 + e, y0 + e, f], B = [x1 - e, y0 + e, f], D = [x1 - e, y1 - e, f], E = [x0 + e, y1 - e, f], a = [x0, y0, f + e], b = [x1, y0, f + e], d = [x1, y1, f + e], c = [x0, y1, f + e], h = Math.SQRT1_2;
    face(B, A, E, D, [0, 0, -1]); face(A, a, c, E, [-h, 0, -h]); face(b, B, D, d, [h, 0, -h]); face(b, a, A, B, [0, -h, -h]); face(D, E, c, d, [0, h, -h]);
    face(a, [x0, y0, r], [x0, y1, r], c, [-1, 0, 0]); face([x1, y0, r], b, d, [x1, y1, r], [1, 0, 0]); face([x0, y0, r], a, b, [x1, y0, r], [0, -1, 0]); L.push({ q, N, U, C, I }); };
  const mesh = (L, m, name) => { const g = keep(new THREE.BufferGeometry()), O = { q: [], N: [], U: [], C: [], I: [] }; for (const p of L) { const k = O.q.length / 3; for (const n of ['q', 'N', 'U', 'C']) for (const v of p[n]) O[n].push(v); for (const i of p.I) O.I.push(i + k); } g.setAttribute('position', new THREE.Float32BufferAttribute(O.q, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(O.N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(O.U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(O.C, 3)); g.setIndex(O.I); const o = new THREE.Mesh(g, m); o.name = name; o.receiveShadow = true; o.frustumCulled = true; return o; };
  const PAINT = ['#4a7078', '#527b7c', '#41666f', '#5a8480', '#4c7480'], LINE = '#8d7b58';
  // one side, its inner edge at x 0, running out to x SIDE_W: tall boards of three lengths, the edge a paler moulding
  const side = s => { const b = [], t = [], g = new THREE.Group(); let x = 0.2; while (x < SIDE_W) { const w = Math.min(SIDE_W - x, 0.22 + 0.1 * rnd()), cut = 2.2 + 3.6 * rnd(), at = [0, cut, 8.3]; for (let i = 0; i < 2; i++) board(b, x, x + w - 0.004, at[i], at[i + 1] - 0.004, 0.478 + 0.006 * rnd(), 0.53, PAINT[Math.floor(rnd() * 5)], 1.5, false); x += w; }
    board(t, 0, 0.13, 0, 8.3, 0.47, 0.53, LINE, 1.6, false); board(t, 0.135, 0.196, 0, 8.3, 0.475, 0.53, '#5c5444', 1.6, false); g.add(mesh(b, boards, 'portal: a side, its boards'), mesh(t, trim, 'portal: a side, its edge')); g.scale.x = s; group.add(g); return g; };
  boards.side = trim.side = THREE.DoubleSide;
  const L = side(1), R = side(-1), H = new THREE.Group(); L.name = 'portal: left'; R.name = 'portal: right'; H.name = 'portal: header'; group.add(H);
  { const b = [], t = []; let y = 0.2; while (y < HEAD_H) { const w = Math.min(HEAD_H - y, 0.22 + 0.1 * rnd()); let x = -8.75; while (x < 8.75) { const l = Math.min(8.75 - x, 2.4 + 2.6 * rnd()); board(b, x, x + l - 0.004, y, y + w - 0.004, 0.546 + 0.006 * rnd(), 0.6, PAINT[Math.floor(rnd() * 5)], 1.5, true); x += l; } y += w; }
    board(t, -8.75, 8.75, 0, 0.13, 0.54, 0.6, LINE, 1.6, true); board(t, -8.75, 8.75, 0.135, 0.196, 0.545, 0.6, '#5c5444', 1.6, true); H.add(mesh(b, boards, 'portal: the header, its boards'), mesh(t, trim, 'portal: the header, its edge')); }
  const api = { group, at: null, set(a) { L.position.x = a.l; R.position.x = a.r; H.position.y = a.h; api.at = a; }, dispose() { group.removeFromParent(); for (const o of bag) o.dispose(); } };
  api.set(OPEN); return api;
}
