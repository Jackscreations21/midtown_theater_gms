// THE FRONT OF HOUSE KIT (2026-12-22; the owner: "i also want to make the theaters more detailed" — the lobbies and front of
// house, and the outsides on the street). Shared by the lobby modules (lobby-midtown.js, lobby-vanwezel.js,
// lobby-carolmorsani.js) and the fronts (fronts.js); loaded by midtown.html's THE FRONT OF HOUSE only when a place is near.
//
// What it gives:
//  - MATERIALS: physically based, with Poly Haven's CC0 textures (tex/, assets/front-of-house/CREDITS.md) and an environment of
//    their own (three's RoomEnvironment through PMREM, given to these materials only: scene.environment would recompile every
//    material in the page). Indoors each keeps a little glow of its own colour (the page's lobbies are lit by the hemisphere
//    and a few downlights, the Van Wezel's foyer by none), so nothing goes black; outdoors (kit.outdoor) the glow follows the
//    street's night (ST_U.k: kit.night(k)).
//  - A BUILDER: pieces filed by material in the world frame, bevelled boxes (RoundedBoxGeometry), lathes for round things,
//    merged one mesh per material at the end, the textured ones given world-metre uvs by the face's direction.
//  - AN ATLAS: one canvas for every poster, board and sign of a place (one material, one draw), packed in shelves.
//  - POOLS: warm light on a floor or a wall as additive discs (a real light costs every lit surface in the page; these cost
//    the pixels they cover), never bright enough to wash anything white.
//  - TYPE: original typographic posters and show boards for the four productions, their times from the game's own
//    timetable (MIDTOWN.houses), in 12-hour form.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const BASE = new URL('./tex/', import.meta.url).href;
let ENV = null;                                   // one PMREM for every kit (built on first use)

export function makeKit(THREE, renderer, opts = {}) {
  const outdoor = !!opts.outdoor;
  if (!ENV) { const pm = new THREE.PMREMGenerator(renderer); ENV = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose(); }
  const loader = new THREE.TextureLoader(), texCache = {};
  const tex = (name, srgb) => {
    const k = name + (srgb ? ':s' : '');
    if (texCache[k]) return texCache[k];
    const t = loader.load(BASE + name + '.jpg', () => { renderer.initTexture && renderer.initTexture(t); if (opts.onTexture) opts.onTexture(); });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    return (texCache[k] = t);
  };
  const glows = [];                               // [material, base emissive intensity, night intensity] for kit.night
  const dims = [];                                // [material, base colour] outdoors: dimmed with the street's night
  const std = (p) => {
    const { glow = 0.12, night, ...rest } = p;
    const m = new THREE.MeshStandardMaterial({ envMap: ENV, envMapIntensity: 0.6, ...rest });
    if (m.map && glow > 0) { m.emissive = new THREE.Color(0xffffff); m.emissiveMap = m.map; m.emissiveIntensity = glow; }
    else if (glow > 0) { m.emissive = m.color.clone(); m.emissiveIntensity = glow; }
    if (outdoor) { dims.push([m, m.color.clone(), m.envMapIntensity]); glows.push([m, m.emissiveIntensity, night ?? m.emissiveIntensity * 0.35]); }
    return m;
  };
  const T = (n, rep = 1) => { const a = tex(n + '_diff', true), b = tex(n + '_nor_gl'); return { map: a, normalMap: b, rep }; };
  const marbleT = T('marble_01', 1.6), walnutT = T('american_walnut_veneer', 1.2), velvetT = T('velour_velvet', 0.5), graniteT = T('granite_tile', 2.0);
  const mat = {
    marble:  std({ map: marbleT.map, normalMap: marbleT.normalMap, normalScale: new THREE.Vector2(0.4, 0.4), roughness: 0.22, color: 0xf2ece2, glow: outdoor ? 0 : 0.10 }),
    walnut:  std({ map: walnutT.map, normalMap: walnutT.normalMap, normalScale: new THREE.Vector2(0.5, 0.5), roughness: 0.42, color: 0xb08868, glow: outdoor ? 0 : 0.14 }),
    oak:     std({ map: walnutT.map, normalMap: walnutT.normalMap, normalScale: new THREE.Vector2(0.5, 0.5), roughness: 0.45, color: 0xe8c79a, glow: outdoor ? 0 : 0.14 }),
    velvet:  std({ map: velvetT.map, normalMap: velvetT.normalMap, roughness: 0.85, color: 0xb0303a, glow: outdoor ? 0 : 0.10, envMapIntensity: 0.2 }),
    velvetB: std({ map: velvetT.map, normalMap: velvetT.normalMap, roughness: 0.85, color: 0x3a4a8a, glow: outdoor ? 0 : 0.10, envMapIntensity: 0.2 }),
    granite: std({ map: graniteT.map, normalMap: graniteT.normalMap, roughness: 0.35, color: 0x8a8682, glow: outdoor ? 0 : 0.08 }),
    stone:   std({ map: marbleT.map, normalMap: marbleT.normalMap, normalScale: new THREE.Vector2(0.6, 0.6), roughness: 0.6, color: 0xd8cbb0, glow: outdoor ? 0 : 0.10 }),
    brass:   std({ color: 0xc9a05a, metalness: 1.0, roughness: 0.28, envMapIntensity: 1.0, glow: outdoor ? 0 : 0.10 }),
    chrome:  std({ color: 0xd8dade, metalness: 1.0, roughness: 0.16, envMapIntensity: 1.0, glow: outdoor ? 0 : 0.06 }),
    bronze:  std({ color: 0x5a4a38, metalness: 0.85, roughness: 0.4, envMapIntensity: 0.8, glow: outdoor ? 0 : 0.06 }),
    black:   std({ color: 0x1c1b1d, roughness: 0.35, glow: 0.02 }),
    paintD:  std({ color: 0x2a2226, roughness: 0.5, glow: outdoor ? 0 : 0.10 }),
    paintR:  std({ color: 0x6e1a22, roughness: 0.5, glow: outdoor ? 0 : 0.12 }),
    paintG:  std({ color: 0x1e3a30, roughness: 0.5, glow: outdoor ? 0 : 0.12 }),
    paintC:  std({ color: 0xe9dfc8, roughness: 0.6, glow: outdoor ? 0 : 0.18 }),
    rubber:  std({ color: 0x202020, roughness: 0.95, glow: 0.0, envMapIntensity: 0.1 }),
    mat:     std({ color: 0x3a2a26, roughness: 0.95, glow: outdoor ? 0 : 0.06, envMapIntensity: 0.1 }),
    leaf:    std({ color: 0x3e6a34, roughness: 0.55, glow: outdoor ? 0 : 0.12, side: THREE.DoubleSide }),
    leafD:   std({ color: 0x24482a, roughness: 0.55, glow: outdoor ? 0 : 0.10, side: THREE.DoubleSide }),
    soil:    std({ color: 0x2a1e16, roughness: 1.0, glow: 0.02 }),
    glass:   new THREE.MeshStandardMaterial({ color: 0xcfe0e6, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.22, depthWrite: false, envMap: ENV, envMapIntensity: 1.2 }),
    crystal: new THREE.MeshStandardMaterial({ color: 0xfff4e0, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.75, envMap: ENV, envMapIntensity: 1.6, emissive: 0xffd8a0, emissiveIntensity: 0.25 }),
    // a lamp's lit face: warm, tone-mapped (so it never prints as pure white), brighter at night outdoors
    bulb:    new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffc878, emissiveIntensity: outdoor ? 0.35 : 1.6, roughness: 0.4 }),
    shade:   new THREE.MeshStandardMaterial({ color: 0xf2e2c4, emissive: 0xffcf96, emissiveIntensity: outdoor ? 0.15 : 0.75, roughness: 0.8, side: THREE.DoubleSide }),
    exit:    new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0x2ad06a, emissiveIntensity: 1.1, roughness: 0.5 }),
  };
  if (outdoor) { glows.push([mat.bulb, 0.35, 2.2]); glows.push([mat.shade, 0.15, 1.0]); }
  for (const [k, m] of Object.entries(mat)) m.name = 'foh: ' + k;
  const texRep = { marble: marbleT.rep, walnut: walnutT.rep, oak: walnutT.rep, velvet: velvetT.rep, velvetB: velvetT.rep, granite: graniteT.rep, stone: marbleT.rep };

  // ---- THE BUILDER
  function builder() {
    const P = {}, extra = [];
    const file = (key, g) => { if (g.index) { const n = g.toNonIndexed(); g.dispose(); g = n; } (P[key] = P[key] || []).push(g); return g; };
    const at = (g, x, y, z, ry = 0, rx = 0, rz = 0) => { if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry); return g.translate(x, y, z); };
    const B = {
      file, at, _T: () => THREE,
      // a box x0…x1 × y0…y1 × z0…z1 (world, axis-aligned), its edges rounded r (0: sharp)
      box(key, x0, x1, y0, y1, z0, z1, r = 0.01) {
        const w = Math.abs(x1 - x0), h = Math.abs(y1 - y0), d = Math.abs(z1 - z0), rr = Math.min(r, w / 2.01, h / 2.01, d / 2.01);
        const g = rr > 0.002 ? new RoundedBoxGeometry(w, h, d, 1, rr) : new THREE.BoxGeometry(w, h, d);
        return file(key, g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2));
      },
      // a box in a local frame M (Matrix4: local → world), local x0…x1 × y0…y1 × z0…z1
      lbox(key, M, x0, x1, y0, y1, z0, z1, r = 0.01) {
        const w = Math.abs(x1 - x0), h = Math.abs(y1 - y0), d = Math.abs(z1 - z0), rr = Math.min(r, w / 2.01, h / 2.01, d / 2.01);
        const g = rr > 0.002 ? new RoundedBoxGeometry(w, h, d, 1, rr) : new THREE.BoxGeometry(w, h, d);
        return file(key, g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2).applyMatrix4(M));
      },
      lput(key, M, g) { return file(key, g.applyMatrix4(M)); },
      cyl(key, rT, rB, y0, y1, x, z, seg = 16) { return file(key, new THREE.CylinderGeometry(rT, rB, y1 - y0, seg).translate(x, (y0 + y1) / 2, z)); },
      // a lathe: profile [[r, y], …] (y up from y0) turned about a vertical axis at (x, z)
      lathe(key, prof, x, y0, z, seg = 20, M) { const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), seg).translate(x, y0, z); if (M) g.applyMatrix4(M); return file(key, g); },
      rod(key, a, b, r, seg = 8) {
        const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b), L = A.distanceTo(Bv), g = new THREE.CylinderGeometry(r, r, L, seg);
        g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), Bv.clone().sub(A).normalize())));
        return file(key, g.translate((A.x + Bv.x) / 2, (A.y + Bv.y) / 2, (A.z + Bv.z) / 2));
      },
      sphere(key, r, x, y, z, ws = 10, hs = 8) { return file(key, new THREE.SphereGeometry(r, ws, hs).translate(x, y, z)); },
      // a plane w × h at (x, y, z) facing ry (0 faces +z); rect: an atlas's uv rectangle
      plane(key, w, h, x, y, z, ry = 0, rect, rx = 0) {
        const g = new THREE.PlaneGeometry(w, h);
        if (rect) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, rect[0] + (rect[2] - rect[0]) * uv.getX(i), rect[1] + (rect[3] - rect[1]) * uv.getY(i)); g.userData.keepUv = true; }
        return file(key, at(g, x, y, z, ry, rx));
      },
      lplane(key, M, w, h, x, y, z, rect) {
        const g = new THREE.PlaneGeometry(w, h);
        if (rect) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, rect[0] + (rect[2] - rect[0]) * uv.getX(i), rect[1] + (rect[3] - rect[1]) * uv.getY(i)); g.userData.keepUv = true; }
        return file(key, g.translate(x, y, z).applyMatrix4(M));
      },
      // a mesh with its own material (an atlas, the pools): added as it is
      add(mesh) { extra.push(mesh); return mesh; },
      // → a Group: one mesh per material key; textured keys get world-metre uvs by each face's direction
      build(name, mats = mat) {
        const group = new THREE.Group(); group.name = name; let tris = 0;
        for (const [key, geos] of Object.entries(P)) {
          const m = mats[key]; if (!m) { console.warn(`${name}: no material '${key}'`); continue; }
          const keep = geos.filter(g => g.userData.keepUv), rest = geos.filter(g => !g.userData.keepUv);
          for (const g of geos) { for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a); if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); }
          const geo = mergeGeometries([...rest, ...keep], false); geos.forEach(g => g.dispose());
          if (!geo) { console.warn(`${name}: '${key}' did not merge`); continue; }
          const rep = texRep[key];
          if (rep && !keep.length) {            // world-metre uvs: the face's dominant axis picks the plane
            const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
            for (let i = 0; i < p.count; i++) {
              const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)), x = p.getX(i), y = p.getY(i), z = p.getZ(i);
              if (ay >= ax && ay >= az) uv.setXY(i, x / rep, z / rep); else if (ax >= az) uv.setXY(i, z / rep, y / rep); else uv.setXY(i, x / rep, y / rep);
            }
          }
          geo.computeBoundingSphere();
          const mesh = new THREE.Mesh(geo, m); mesh.name = `${name}: ${key}`; mesh.castShadow = mesh.receiveShadow = false; mesh.userData.rig = true; mesh.matrixAutoUpdate = false;
          tris += geo.attributes.position.count / 3; group.add(mesh);
        }
        for (const m of extra) { m.userData.rig = true; m.matrixAutoUpdate = false; m.updateMatrix(); group.add(m); }
        group.userData.triangles = tris;
        return group;
      },
    };
    return B;
  }

  // ---- THE ATLAS: a canvas of w × h; alloc(pw, ph, draw(g, x, y, w, h)) → uv rect [u0, v0, u1, v1]; material() once filled
  function atlas(W = 2048, H = 2048, lit = true) {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'), reqs = [], byKey = {}; let packed = false;
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    // requests are packed together (tallest first, in shelves) the first time a rect is read or the atlas drawn; a request
    // with a key already asked for shares its rect. A rect is an array [u0, v0, u1, v1] filled in place.
    const pack = () => {
      if (packed) return; packed = true;
      let sx = 0, sy = 0, sh = 0;
      for (const q of reqs.slice().sort((p, r) => r.ph - p.ph)) {
        if (sx + q.pw > W) { sx = 0; sy += sh + 4; sh = 0; }
        if (sy + q.ph > H) { console.warn('front of house: atlas full'); q.rect.splice(0, 4, 0, 0, 0.001, 0.001); continue; }
        q.x = sx; q.y = sy; sx += q.pw + 4; sh = Math.max(sh, q.ph);
        q.rect.splice(0, 4, q.x / W, 1 - (q.y + q.ph) / H, (q.x + q.pw) / W, 1 - q.y / H);
      }
    };
    const A = {
      canvas: c, tex: t, pack,
      alloc(pw, ph, draw, key) {
        if (key && byKey[key]) return byKey[key];
        if (packed) console.warn('front of house: an atlas request after packing');
        const rect = [0, 0, 0, 0]; reqs.push({ pw, ph, draw, rect }); if (key) byKey[key] = rect; return rect;
      },
      redraw() { pack(); g.clearRect(0, 0, W, H); for (const q of reqs) if (q.x !== undefined) { g.save(); g.beginPath(); g.rect(q.x, q.y, q.pw, q.ph); g.clip(); q.draw(g, q.x, q.y, q.pw, q.ph); g.restore(); } t.needsUpdate = true; },
      // the posters are lit prints: a little glow so they read in the dim, the lit cases brighter (lit)
      material(glow = lit ? 0.55 : 0.2) {
        const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.45, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: glow, envMap: ENV, envMapIntensity: 0.25 });
        m.name = 'foh: atlas'; if (outdoor) glows.push([m, glow * 0.6, glow * 1.6]); return m;
      },
    };
    return A;
  }

  // ---- POOLS: warm light as additive discs. A floor pool (facing up) or a wall scallop (facing out, its light rising from
  // the fixture and fading up the wall). Strength is capped: additive over a lit wall stays below white.
  const poolTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,0.55)'); r.addColorStop(0.7, 'rgba(255,255,255,0.15)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const scallopTex = (() => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d'), img = g.createImageData(128, 256);
    for (let y = 0; y < 256; y++) for (let x = 0; x < 128; x++) {
      const v = 1 - y / 255, u = (x - 63.5) / 64, spread = 0.18 + 0.8 * Math.abs(v - 0.42);   // a fixture at 42 % up: light both ways, widening
      let a = Math.max(0, 1 - (u * u) / (spread * spread)) * Math.pow(1 - Math.abs(v - 0.42) / 0.58, 1.4);
      a = Math.max(0, Math.min(1, a)); const i = (y * 128 + x) * 4; img.data[i] = img.data[i + 1] = img.data[i + 2] = 255; img.data[i + 3] = Math.round(a * 255);
    }
    g.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const poolMat = (map, color, strength) => {
    const m = new THREE.MeshBasicMaterial({ map, color: new THREE.Color(color).multiplyScalar(strength), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, toneMapped: true });
    m.name = 'foh: pools'; return m;
  };
  const poolMats = { floor: poolMat(poolTex, 0xffc890, outdoor ? 0.0 : 0.30), wall: poolMat(scallopTex, 0xffc890, outdoor ? 0.0 : 0.32) };
  if (outdoor) { glows.push([poolMats.floor, 0, 0], [poolMats.wall, 0, 0]); poolMats.floor.userData.nightColor = new THREE.Color(0xffc890).multiplyScalar(0.55); poolMats.wall.userData.nightColor = new THREE.Color(0xffc890).multiplyScalar(0.6); }
  mat.poolFloor = poolMats.floor; mat.poolWall = poolMats.wall; mat.poolFloorDim = poolMat(poolTex, 0xffb878, outdoor ? 0.0 : 0.10);

  // the street's night: k 0 (day) … 1 (night). Outdoors only: the surfaces dim, the lamps and lit cases come up.
  let lastK = -1;
  const night = k => {
    if (!outdoor || Math.abs(k - lastK) < 0.004) return false; lastK = k;
    for (const [m, c, e] of dims) { m.color.copy(c).multiplyScalar(1 - 0.72 * k); m.envMapIntensity = e * (1 - 0.8 * k); }
    for (const [m, d, n] of glows) { if (m.userData.nightColor) m.color.copy(m.userData.nightColor).multiplyScalar(k); else m.emissiveIntensity = d + (n - d) * k; }
    return true;
  };

  const addGlow = (m, d, n) => { if (outdoor) glows.push([m, d, n]); lastK = -1; };
  const addDim = m => { if (outdoor) dims.push([m, m.color.clone(), m.envMapIntensity]); lastK = -1; };
  return { THREE, mat, builder, atlas, tex, night, addGlow, addDim, env: ENV, outdoor, poolTex, scallopTex };
}

// ---- FLOOR AND WALL POOLS into a builder (keys 'poolFloor' / 'poolWall')
export function floorPool(B, x, y, z, r) { return B.plane('poolFloor', 2 * r, 2 * r, x, y + 0.004, z, 0, null, -Math.PI / 2); }
export function wallPool(B, x, y, z, ry, w = 1.4, h = 2.4) { return B.plane('poolWall', w, h, x, y, z, ry); }

// ---- A CHANDELIER: a brass stem and crown, two rings of candle arms with shades, crystal drops; hung from (x, yTop, z),
// its lowest point at yLow. Keys: brass, bulb, shade, crystal.
export function chandelier(B, x, yTop, z, yLow, r = 0.7, arms = 8) {
  const yb = yLow + 0.18;
  B.rod('brass', [x, yTop, z], [x, yb + 0.9, z], 0.012, 6);
  B.lathe('brass', [[0.001, 0], [0.11, 0.02], [0.13, 0.06], [0.06, 0.1], [0.05, 0.3], [0.09, 0.36], [0.04, 0.42], [0.03, 0.9], [0.06, 0.94], [0.001, 0.98]], x, yb, z, 16);
  B.lathe('brass', [[0.001, 0], [0.05, 0.02], [0.03, 0.1], [0.001, 0.18]], x, yb - 0.18, z, 12);   // the finial
  B.sphere('crystal', 0.06, x, yb - 0.24, z, 8, 6);
  for (const [rr, yy, n] of [[r, yb + 0.22, arms], [r * 0.58, yb + 0.62, Math.max(4, arms - 2)]]) {
    B.file('brass', new (B._T().TorusGeometry)(rr, 0.016, 6, 40).rotateX(Math.PI / 2).translate(x, yy, z));
    for (let i = 0; i < n; i++) {
      const t = 2 * Math.PI * (i + 0.5) / n, ax = x + rr * Math.cos(t), az = z + rr * Math.sin(t);
      B.rod('brass', [x, yy + 0.06, z], [ax, yy, az], 0.01, 5);
      B.lathe('brass', [[0.001, 0], [0.035, 0.01], [0.03, 0.03], [0.018, 0.05], [0.016, 0.1]], ax, yy, az, 10);   // the cup and candle
      B.lathe('shade', [[0.07, 0], [0.04, 0.12], [0.001, 0.125]], ax, yy + 0.09, az, 14);
      B.sphere('bulb', 0.02, ax, yy + 0.11, az, 6, 4);
      for (let k = 0; k < 2; k++) B.file('crystal', new (B._T().OctahedronGeometry)(0.022, 0).scale(1, 1.8, 1).translate(x + (rr + 0.02) * Math.cos(t + 0.2 * k), yy - 0.06 - 0.07 * k, z + (rr + 0.02) * Math.sin(t + 0.2 * k)));
    }
  }
}

// ---- A STANCHION: a weighted base, a post, a cap, at (x, y, z); belt ropes between posts are ropes(…)
export function stanchion(B, x, y, z, h = 0.95, key = 'brass') {
  B.lathe(key, [[0.001, 0], [0.16, 0], [0.165, 0.012], [0.15, 0.03], [0.04, 0.05], [0.026, 0.08], [0.024, h - 0.05], [0.04, h - 0.04], [0.045, h - 0.01], [0.03, h + 0.02], [0.001, h + 0.035]], x, y, z, 18);
}
// a velvet rope sagging between two posts' tops (a, b: [x, y, z]); key velvet
export function rope(B, a, b, sag = 0.12, r = 0.022, key = 'velvet') {
  const n = 10, pts = [];
  for (let i = 0; i <= n; i++) { const t = i / n; pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]); }
  for (let i = 0; i < n; i++) B.rod(key, pts[i], pts[i + 1], r, 6);
  B.sphere('brass', 0.03, a[0], a[1], a[2], 8, 6); B.sphere('brass', 0.03, b[0], b[1], b[2], 8, 6);
}

// ---- TYPE: the productions, their times from the game's own timetable, 12-hour
export const H12 = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; let h = Math.floor(m / 60); const ap = h >= 12 ? 'pm' : 'am'; h = h % 12 || 12; return `${h}:${String(m % 60).padStart(2, '0')} ${ap}`; };
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const dayNames = ds => ds.slice().sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map(d => DAYS[d].slice(0, 3)).join(' & ');
// What a house plays, from MIDTOWN.houses: { title, house, evening, matinee, matDays, opens (text or null), tonight (text) }
export function showInfo(key) {
  const M = window.MIDTOWN, T = M && M.houses && M.houses.table && M.houses.table[key];
  if (!T) return null;
  const guest = M.houses.visiting && M.houses.visiting[key];      // a visiting show on the stage now (midtown.html, stShowing): it has no hours, so none are given
  if (guest) { const c = M.clock && M.clock.state; return { key, title: guest, house: T.name, evening: '', matinee: null, matDays: '', opens: null, dark: false, tonight: 'On the stage now', today: c && c.real ? c.real.slice(0, 10) : '', guest: true }; }
  const op = M.houses.opening && M.houses.opening.state, date = op && op.table ? op.table[key] : undefined, off = op && op.off;
  const st = M.clock && M.clock.state, today = st && st.real ? st.real.slice(0, 10) : new Date().toISOString().slice(0, 10);
  const dToday = new Date(today + 'T12:00:00'), dow = dToday.getDay();
  let opens = null, dark = false;
  if (!off) {
    if (date === null) { opens = 'Opening to be announced'; dark = true; }
    else if (date && today < date) { const d = new Date(date + 'T12:00:00'); opens = `Opens ${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`; dark = true; }
  }
  // a single date on which an open house does not play (THE DARK DATES: The Understudy on New Year's Eve)
  if (!off && !dark && M.houses.opening && M.houses.opening.dark && M.houses.opening.dark(key) === 'off') { dark = true; const w = M.houses.opening.words ? String(M.houses.opening.words(key, 'short') || '') : ''; opens = w || 'No show today'; }
  const mat = T.matinee != null && (M.houses.twoShows ? M.houses.twoShows(key, today) : T.matineeDays && T.matineeDays.includes(dow));      // (weekends, and every day of a holiday week)
  const doors = m => H12(m - ((T.calls && T.calls.open) || 30));
  const tonight = dark ? `Dark tonight · ${opens}` : mat ? `Today ${H12(T.matinee)} and ${H12(T.curtain)} · doors ${doors(T.matinee)}` : `Tonight ${H12(T.curtain)} · doors ${doors(T.curtain)}`;
  return { key, title: T.show, house: T.name, evening: H12(T.curtain), matinee: T.matinee != null ? H12(T.matinee) : null, matDays: T.matineeDays ? (M.houses.twoShows ? dayNames(T.matineeDays).replace(' & ', ', ') + ' & holidays' : dayNames(T.matineeDays)) : '', opens, dark, tonight, today };
}

// The four productions' own looks: original type only (no artwork of any real production)
export const LOOKS = {
  h1: { bg: '#f1e6cf', ink: '#1d2340', acc: '#9a2a22', font: '700 {s}px Georgia, "Times New Roman", serif', kicker: 'A MUSICAL IN TWO ACTS', rule: 'double' },
  t2: { bg: '#163a2e', ink: '#f0d790', acc: '#d9b35a', font: '700 {s}px "Trebuchet MS", "IBM Plex Sans", sans-serif', kicker: 'A NEW ONE-ACT MUSICAL', rule: 'deco' },
  vw: { bg: '#2a1636', ink: '#f2e4c0', acc: '#d8a84a', font: '600 {s}px "Palatino Linotype", Palatino, Georgia, serif', kicker: 'A NEW MUSICAL', rule: 'stars' },
  cm: { bg: '#1c2426', ink: '#e8eadc', acc: '#a8c43a', font: '900 {s}px Impact, "Arial Black", sans-serif', kicker: 'THE MUSICAL', rule: 'zig' },
};
const fitText = (g, text, font, size, maxW) => { let s = size; g.font = font.replace('{s}', s); while (g.measureText(text).width > maxW && s > 10) { s -= 2; g.font = font.replace('{s}', s); } return s; };
const wrap = (g, text, maxW) => { const words = text.split(' '), lines = []; let cur = ''; for (const w of words) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; } if (cur) lines.push(cur); return lines; };
// A poster (portrait): the title large, the kicker, the house, the times, a border in the show's rule
export function drawPoster(g, x, y, w, h, key, venue) {
  const L = LOOKS[key], S = showInfo(key); if (!L || !S) return;
  g.fillStyle = L.bg; g.fillRect(x, y, w, h);
  const m = w * 0.06; g.strokeStyle = L.acc; g.lineWidth = w * 0.012; g.strokeRect(x + m, y + m, w - 2 * m, h - 2 * m);
  if (L.rule === 'double') { g.lineWidth = w * 0.004; g.strokeRect(x + m * 1.5, y + m * 1.5, w - 3 * m, h - 3 * m); }
  if (L.rule === 'deco') { g.beginPath(); for (let i = 0; i < 9; i++) { const cx = x + w / 2; g.moveTo(cx, y + h * 0.34); g.lineTo(x + m + (w - 2 * m) * i / 8, y + h * 0.16); } g.lineWidth = w * 0.004; g.stroke(); }
  if (L.rule === 'stars') { g.fillStyle = L.acc; for (let i = 0; i < 40; i++) { const sx = x + m + ((i * 97) % 100) / 100 * (w - 2 * m), sy = y + m + ((i * 61) % 100) / 100 * h * 0.3; g.globalAlpha = 0.35 + ((i * 13) % 7) / 10; g.fillRect(sx, sy, w * 0.006, w * 0.006); } g.globalAlpha = 1; }
  if (L.rule === 'zig') { g.beginPath(); for (let i = 0; i <= 16; i++) g.lineTo(x + m + (w - 2 * m) * i / 16, y + h * 0.2 + (i % 2 ? -1 : 1) * h * 0.02); g.lineWidth = w * 0.01; g.stroke(); }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = L.acc; g.font = `600 ${Math.round(w * 0.045)}px "IBM Plex Sans", system-ui, sans-serif`; g.fillText(L.kicker.split('').join(String.fromCharCode(8202)), x + w / 2, y + h * 0.1);
  g.fillStyle = L.ink;
  const words = S.title.toUpperCase(), maxW = w - 3.2 * m; g.font = L.font.replace('{s}', Math.round(w * 0.2));
  const lines = wrap(g, words, maxW); let ty = y + h * (lines.length > 2 ? 0.34 : 0.42);
  for (const ln of lines) { const s = fitText(g, ln, L.font, Math.round(w * (lines.length > 2 ? 0.14 : 0.19)), maxW); g.fillText(ln, x + w / 2, ty); ty += s * 1.05; }
  g.fillStyle = L.acc; g.fillRect(x + w * 0.3, ty + h * 0.01, w * 0.4, w * 0.008);
  g.fillStyle = L.ink; g.font = `600 ${Math.round(w * 0.05)}px "IBM Plex Sans", system-ui, sans-serif`;
  g.fillText((venue || S.house).toUpperCase(), x + w / 2, ty + h * 0.06);
  g.font = `400 ${Math.round(w * 0.042)}px "IBM Plex Sans", system-ui, sans-serif`;
  const tl = [S.evening ? `Evenings ${S.evening}` : '', S.matinee ? `${S.matDays} also ${S.matinee}` : ''].filter(Boolean);
  tl.forEach((t, i) => g.fillText(t, x + w / 2, y + h * 0.8 + i * w * 0.06));
  g.fillStyle = L.acc; g.font = `700 ${Math.round(w * 0.045)}px "IBM Plex Sans", system-ui, sans-serif`;
  g.fillText(S.opens ? S.opens.toUpperCase() : 'NOW PLAYING', x + w / 2, y + h * 0.9);
}
// A show board ("TODAY"): a dark board, gold rules, the house's performances today (or dark), a line per house given
export function drawBoard(g, x, y, w, h, title, keys) {
  g.fillStyle = '#17131a'; g.fillRect(x, y, w, h); g.strokeStyle = '#b8924a'; g.lineWidth = 6; g.strokeRect(x + 8, y + 8, w - 16, h - 16);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#e8c878'; g.font = `600 ${Math.round(h * 0.11)}px "IBM Plex Sans", system-ui, sans-serif`;
  g.fillText(title.split('').join(String.fromCharCode(8202)), x + w / 2, y + h * 0.14);
  g.fillStyle = '#b8924a'; g.fillRect(x + w * 0.2, y + h * 0.23, w * 0.6, 3);
  const n = keys.length, row = (h * 0.7) / n;
  keys.forEach((k, i) => {
    const S = showInfo(k); if (!S) return; const cy = y + h * 0.3 + row * i + row / 2;
    g.fillStyle = '#f4ead4'; fitText(g, S.title, '700 {s}px Georgia, serif', Math.round(row * 0.36), w * 0.86); g.fillText(S.title, x + w / 2, cy - row * 0.16);
    g.fillStyle = S.dark ? '#c07a6a' : '#d8c8a0'; fitText(g, S.tonight, '400 {s}px "IBM Plex Sans", system-ui, sans-serif', Math.round(row * 0.2), w * 0.9); g.fillText(S.tonight, x + w / 2, cy + row * 0.2);
  });
}
// A plain sign: text on a ground, framed (kind: 'gold' brass letters on dark, 'exit' green on dark, 'cream' dark on cream)
export function drawSign(g, x, y, w, h, text, kind = 'gold', sub) {
  const K = { gold: ['#16121a', '#e8c878', '#8a6a30'], cream: ['#efe6d2', '#2a2024', '#8a6a30'], exit: ['#0c1a12', '#3ef08a', '#1e6a3e'], red: ['#5a1018', '#f4dfc0', '#c9a24a'], plum: ['#2a1636', '#f2e4c0', '#d8a84a'] }[kind] || ['#16121a', '#e8c878', '#8a6a30'];
  g.fillStyle = K[0]; g.fillRect(x, y, w, h); g.strokeStyle = K[2]; g.lineWidth = Math.max(3, h * 0.04); g.strokeRect(x + h * 0.06, y + h * 0.06, w - h * 0.12, h - h * 0.12);
  g.fillStyle = K[1]; g.textAlign = 'center'; g.textBaseline = 'middle';
  const s = fitText(g, text, '600 {s}px "IBM Plex Sans", system-ui, sans-serif', Math.round(h * (sub ? 0.42 : 0.56)), w * 0.86);
  g.fillText(text, x + w / 2, y + h * (sub ? 0.38 : 0.53));
  if (sub) { fitText(g, sub, '400 {s}px "IBM Plex Sans", system-ui, sans-serif', Math.round(h * 0.2), w * 0.86); g.fillText(sub, x + w / 2, y + h * 0.76); }
}
// A list board (the bar's prices, a donor wall, a history panel): a title and lines of [left, right]
export function drawList(g, x, y, w, h, title, lines, style = 'dark') {
  const dark = style === 'dark', bg = dark ? '#1a1414' : style === 'stone' ? '#d9cfbc' : '#efe6d2', ink = dark ? '#f0e2c2' : '#2a2024', acc = dark ? '#c9a24a' : '#7a5a28';
  g.fillStyle = bg; g.fillRect(x, y, w, h); g.strokeStyle = acc; g.lineWidth = 5; g.strokeRect(x + 10, y + 10, w - 20, h - 20);
  g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillStyle = acc; fitText(g, title, '700 {s}px Georgia, serif', Math.round(Math.min(h * 0.09, w * 0.08)), w * 0.85); g.fillText(title, x + w / 2, y + h * 0.1);
  const n = lines.length, row = (h * 0.78) / Math.max(n, 1), fs = Math.round(Math.min(row * 0.55, w * 0.05));
  lines.forEach(([a, b], i) => {
    const cy = y + h * 0.2 + row * (i + 0.5); g.fillStyle = ink;
    if (b === undefined) { g.textAlign = 'center'; g.font = `400 ${fs}px Georgia, serif`; g.fillText(a, x + w / 2, cy); return; }
    g.textAlign = 'left'; g.font = `400 ${fs}px Georgia, serif`; g.fillText(a, x + w * 0.08, cy);
    g.textAlign = 'right'; g.font = `600 ${fs}px "IBM Plex Sans", system-ui, sans-serif`; g.fillText(b, x + w * 0.92, cy);
    g.strokeStyle = dark ? 'rgba(201,162,74,0.25)' : 'rgba(122,90,40,0.25)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + w * 0.08, cy + row * 0.42); g.lineTo(x + w * 0.92, cy + row * 0.42); g.stroke();
  });
}
// A seating plan: a stage, rows fanned, aisles, labels
export function drawPlan(g, x, y, w, h, title, rows = 14, balcony = false) {
  g.fillStyle = '#efe6d2'; g.fillRect(x, y, w, h); g.strokeStyle = '#7a5a28'; g.lineWidth = 4; g.strokeRect(x + 8, y + 8, w - 16, h - 16);
  g.fillStyle = '#2a2024'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${Math.round(h * 0.06)}px Georgia, serif`; g.fillText(title, x + w / 2, y + h * 0.08);
  g.fillStyle = '#3a2a2a'; g.fillRect(x + w * 0.3, y + h * 0.15, w * 0.4, h * 0.05); g.fillStyle = '#efe6d2'; g.font = `600 ${Math.round(h * 0.03)}px "IBM Plex Sans", sans-serif`; g.fillText('STAGE', x + w / 2, y + h * 0.175);
  const cx = x + w / 2, cy = y + h * 0.05;
  for (let r = 0; r < rows; r++) {
    const R = h * 0.2 + r * h * (balcony ? 0.035 : 0.045), n = 14 + r;
    for (let s = 0; s < n; s++) {
      const t = -0.6 + 1.2 * s / (n - 1); if (Math.abs(t) < 0.05 || Math.abs(Math.abs(t) - 0.42) < 0.03) continue;
      g.fillStyle = r < 5 ? '#9a2a22' : r < 10 ? '#c08a3a' : '#4a6a8a';
      g.fillRect(cx + R * Math.sin(t) - 3, cy + R * Math.cos(t) - 3, 6, 6);
    }
  }
  if (balcony) { g.fillStyle = '#4a3a5a'; g.fillRect(x + w * 0.15, y + h * 0.82, w * 0.7, h * 0.05); g.fillStyle = '#efe6d2'; g.fillText('BALCONY', x + w / 2, y + h * 0.845); }
  g.fillStyle = '#2a2024'; g.font = `400 ${Math.round(h * 0.03)}px "IBM Plex Sans", sans-serif`; g.textAlign = 'left';
  [['#9a2a22', 'Premium'], ['#c08a3a', 'Standard'], ['#4a6a8a', 'Rear stalls']].forEach(([c, t], i) => { g.fillStyle = c; g.fillRect(x + w * 0.1 + i * w * 0.28, y + h * 0.93 - 8, 16, 16); g.fillStyle = '#2a2024'; g.fillText(t, x + w * 0.1 + i * w * 0.28 + 24, y + h * 0.93); });
}
// A shirt or a mug print: the show's title on its colour
export function drawMerch(g, x, y, w, h, key) {
  const L = LOOKS[key], S = showInfo(key); if (!L || !S) return;
  g.fillStyle = L.bg; g.fillRect(x, y, w, h); g.fillStyle = L.ink; g.textAlign = 'center'; g.textBaseline = 'middle';
  const lines = (() => { g.font = L.font.replace('{s}', Math.round(h * 0.2)); return wrap(g, S.title.toUpperCase(), w * 0.8); })();
  lines.forEach((ln, i) => { fitText(g, ln, L.font, Math.round(h * 0.2), w * 0.8); g.fillText(ln, x + w / 2, y + h * (0.5 + (i - (lines.length - 1) / 2) * 0.22)); });
  g.fillStyle = L.acc; g.fillRect(x + w * 0.35, y + h * 0.85, w * 0.3, h * 0.02);
}
