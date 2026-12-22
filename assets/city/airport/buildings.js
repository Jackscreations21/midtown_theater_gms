// TAMARIND INTERNATIONAL — the buildings, outside (built so the insides can be added: real door openings, floors at
// their real levels, glass you can see through with the halls' first fittings inside). Field frame: x = s, z = n
// (landside is +n, the apron -n), y up from the ground (0.74 = the apron). q: 2 near, 1 mid, 0 far.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PLAN, Y, STANDS, B_N, DOORS } from './layout.js';

const G0 = Y.pave;
// ------------------------------------------------------------------------------------------------------------ the kit
export function makeMaterials(base = '') {
  const tl = new THREE.TextureLoader();
  const tex = (f) => { const t = tl.load(base + f); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const nrm = (f) => { const t = tl.load(base + f); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const concreteC = tex('assets/city/landmarks-tex/concrete_color.jpg'), concreteN = nrm('assets/city/landmarks-tex/concrete_normal.jpg');
  const corrC = tex('assets/city/landmarks-tex/corrugated_color.jpg'), corrN = nrm('assets/city/landmarks-tex/corrugated_normal.jpg');
  return {
    glass: new THREE.MeshStandardMaterial({ color: 0x8fb4c6, roughness: 0.06, metalness: 0.85, transparent: true, opacity: 0.38, envMapIntensity: 1.6, depthWrite: false, side: THREE.DoubleSide, emissive: new THREE.Color(0xffd7a0), emissiveIntensity: 0 }),
    glassDark: new THREE.MeshStandardMaterial({ color: 0x2e4752, roughness: 0.08, metalness: 0.9, transparent: true, opacity: 0.62, envMapIntensity: 1.5, depthWrite: false, side: THREE.DoubleSide }),
    mullion: new THREE.MeshStandardMaterial({ color: 0xdfe3e6, roughness: 0.35, metalness: 0.6 }),
    steel: new THREE.MeshStandardMaterial({ color: 0xf2f3f2, roughness: 0.38, metalness: 0.35 }),
    roof: new THREE.MeshStandardMaterial({ map: corrC, normalMap: corrN, color: 0xf0f3f4, roughness: 0.34, metalness: 0.5 }),
    soffit: new THREE.MeshStandardMaterial({ color: 0xe6c59a, roughness: 0.65, emissive: new THREE.Color(0xffd9a0), emissiveIntensity: 0, side: THREE.DoubleSide }),
    concrete: new THREE.MeshStandardMaterial({ map: concreteC, normalMap: concreteN, color: 0xe6e2da, roughness: 0.9 }),
    panel: new THREE.MeshStandardMaterial({ color: 0xd9dde0, roughness: 0.55, metalness: 0.25 }),
    cladding: new THREE.MeshStandardMaterial({ map: corrC, normalMap: corrN, color: 0xcfd6da, roughness: 0.5, metalness: 0.45, side: THREE.DoubleSide }),
    accent: new THREE.MeshStandardMaterial({ color: 0x0f5d63, roughness: 0.5, metalness: 0.2 }),
    coral: new THREE.MeshStandardMaterial({ color: 0xe8734a, roughness: 0.5 }),
    red: new THREE.MeshStandardMaterial({ color: 0xb3261e, roughness: 0.5, metalness: 0.2 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x2b3238, roughness: 0.6, metalness: 0.3 }),
    floor: new THREE.MeshStandardMaterial({ color: 0xd7d2c6, roughness: 0.35, emissive: new THREE.Color(0xfff1d6), emissiveIntensity: 0 }),
    interior: new THREE.MeshStandardMaterial({ color: 0xece8de, roughness: 0.6, emissive: new THREE.Color(0xfff0d0), emissiveIntensity: 0 }),
    lamp: new THREE.MeshStandardMaterial({ color: 0xfff6e0, emissive: new THREE.Color(0xfff2d8), emissiveIntensity: 0.2 }),
    road: new THREE.MeshStandardMaterial({ color: 0x55575a, roughness: 0.9 }),
    tank: new THREE.MeshStandardMaterial({ color: 0xf4f4f0, roughness: 0.4, metalness: 0.3 }),
    yellow: new THREE.MeshStandardMaterial({ color: 0xf2b51d, roughness: 0.5 }),
    palmTrunk: new THREE.MeshStandardMaterial({ color: 0x8a7458, roughness: 0.95 }),
    palmLeaf: new THREE.MeshStandardMaterial({ color: 0x4f7d3a, roughness: 0.8, side: THREE.DoubleSide }),
    car: new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.5 }),
  };
}
class Kit {
  constructor(q) { this.q = q; this.parts = {}; }
  add(mat, g) { (this.parts[mat] = this.parts[mat] || []).push(g.index ? g.toNonIndexed() : g); return g; }
  box(mat, s0, s1, y0, y1, n0, n1) { const g = new THREE.BoxGeometry(s1 - s0, y1 - y0, n1 - n0); boxUV(g, s1 - s0, y1 - y0, n1 - n0); g.translate((s0 + s1) / 2, (y0 + y1) / 2, (n0 + n1) / 2); return this.add(mat, g); }
  cyl(mat, s, n, y0, y1, r0, r1 = r0, seg = 12) { const g = new THREE.CylinderGeometry(r1, r0, y1 - y0, seg); g.translate(s, (y0 + y1) / 2, n); return this.add(mat, g); }
  wall(mat, s0, n0, s1, n1, y0, y1, ytop1) {
    const g = new THREE.BufferGeometry(), y2 = ytop1 ?? y1, L = Math.hypot(s1 - s0, n1 - n0);
    g.setAttribute('position', new THREE.Float32BufferAttribute([s0, y0, n0, s1, y0, n1, s1, y2, n1, s0, y1, n0], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, y0 / 4, L / 4, y0 / 4, L / 4, y2 / 4, 0, y1 / 4], 2));
    g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals(); return this.add(mat, g);
  }
  finish(name) {
    const group = new THREE.Group(); group.name = name; let tris = 0, draws = 0;
    for (const [mat, list] of Object.entries(this.parts)) {
      if (!list.length) continue;
      const g = mergeGeometries(list); const m = new THREE.Mesh(g, this.M[mat]);
      m.castShadow = !/glass|lamp/.test(mat); m.receiveShadow = true; m.name = name + ':' + mat;
      if (/glass/.test(mat)) m.renderOrder = 2;
      group.add(m); draws++; tris += g.attributes.position.count / 3;
    }
    return { group, tris, draws };
  }
}
function boxUV(g, w, h, d) {
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i));
    const x = p.getX(i) + w / 2, y = p.getY(i) + h / 2, z = p.getZ(i) + d / 2;
    if (ay > 0.5) uv.setXY(i, x / 4, z / 4); else if (ax > 0.5) uv.setXY(i, z / 4, y / 4); else uv.setXY(i, x / 4, y / 4);
  }
}
function curtain(k, s0, n0, s1, n1, y0, top, bay = 3, transoms = [], doors = []) {
  const L = Math.hypot(s1 - s0, n1 - n0), nb = Math.max(1, Math.round(L / bay));
  const ds = (s1 - s0) / nb, dn = (n1 - n0) / nb;
  const topAt = (i) => typeof top === 'function' ? top(i / nb) : top;
  for (let i = 0; i < nb; i++) {
    const a = [s0 + ds * i, n0 + dn * i], b = [s0 + ds * (i + 1), n0 + dn * (i + 1)];
    k.wall('glass', a[0], a[1], b[0], b[1], y0, topAt(i), topAt(i + 1));
  }
  if (k.q < 1) return;
  const ux = (s1 - s0) / L, un = (n1 - n0) / L, nx = -un, nn = ux;
  for (let i = 0; i <= nb; i++) {
    const s = s0 + ds * i, n = n0 + dn * i, h = topAt(i) - y0;
    const g = new THREE.BoxGeometry(0.12, h, 0.25); g.rotateY(-Math.atan2(un, ux)); g.translate(s + nx * 0.1, y0 + h / 2, n + nn * 0.1); k.add('mullion', g);
  }
  for (const ty of transoms) { const g = new THREE.BoxGeometry(L, 0.14, 0.22); g.rotateY(-Math.atan2(un, ux)); g.translate((s0 + s1) / 2 + nx * 0.1, ty, (n0 + n1) / 2 + nn * 0.1); k.add('mullion', g); }
  for (const d of doors) {
    const g = new THREE.BoxGeometry(d.w, d.h, 0.5); g.rotateY(-Math.atan2(un, ux)); g.translate(d.s + nx * 0.15, d.y + d.h / 2, d.n + nn * 0.15); k.add('dark', g);
    const lip = new THREE.BoxGeometry(d.w + 1.2, 0.3, 1.4); lip.rotateY(-Math.atan2(un, ux)); lip.translate(d.s + nx * 0.7, d.y + d.h + 0.2, d.n + nn * 0.7); k.add('steel', lip);
  }
}
function roofSurface(k, s0, s1, n0, n1, fn, thick, ns, nn, topMat = 'roof', botMat = 'soffit') {
  const top = [], bot = [], uvs = [];
  for (let j = 0; j <= nn; j++) for (let i = 0; i <= ns; i++) {
    const s = s0 + (s1 - s0) * i / ns, n = n0 + (n1 - n0) * j / nn, y = fn(s, n);
    top.push(s, y + thick, n); bot.push(s, y, n); uvs.push(s / 6, n / 6);
  }
  const idx = [], idxB = [];
  for (let j = 0; j < nn; j++) for (let i = 0; i < ns; i++) {
    const a = j * (ns + 1) + i, b = a + 1, c = a + ns + 2, d = a + ns + 1;
    idx.push(a, d, c, a, c, b); idxB.push(a, b, c, a, c, d);
  }
  const mk = (pos, ix) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; };
  k.add(topMat, mk(top, idx)); k.add(botMat, mk(bot, idxB));
  const ring = [];
  for (let i = 0; i <= ns; i++) ring.push([s0 + (s1 - s0) * i / ns, n0]);
  for (let j = 1; j <= nn; j++) ring.push([s1, n0 + (n1 - n0) * j / nn]);
  for (let i = ns - 1; i >= 0; i--) ring.push([s0 + (s1 - s0) * i / ns, n1]);
  for (let j = nn - 1; j >= 1; j--) ring.push([s0, n0 + (n1 - n0) * j / nn]);
  for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length]; const ya = fn(a[0], a[1]), yb = fn(b[0], b[1]); k.wall('steel', a[0], a[1], b[0], b[1], ya, ya + thick, yb + thick); }
}
function strut(k, mat, a, b, r0, r1, seg = 8) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B);
  const g = new THREE.CylinderGeometry(r1, r0, L, seg); g.translate(0, L / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()));
  g.translate(A.x, A.y, A.z); k.add(mat, g);
}

// ------------------------------------------------------------------------------------------------------------ terminal
export const hallRoof = (s, n) => {
  const t = (n - 512) / (652 - 512);
  const prof = 17.5 + 12.5 * Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.62) - (t > 0.8 ? (t - 0.8) * 22 : 0);
  const e = Math.abs(s) / 130;
  return G0 + prof - 3.5 * Math.pow(e, 4) + 0.4 * Math.cos(s / 130 * Math.PI * 3) * (1 - t);
};
export function buildTerminal(M, q = 2) {
  const k = new Kit(q); k.M = M;
  const [hs0, hs1, hn0, hn1] = PLAN.terminalHall, [cs0, cs1, cn0, cn1] = PLAN.concourse, [ps0, ps1, pn0, pn1] = PLAN.pier;
  const DEP = G0 + 6.6, GATE = G0 + 5.6;
  k.box('floor', hs0, hs1, G0 - 0.05, G0 + 0.25, hn0, hn1);
  k.box('floor', hs0, hs1, DEP - 0.45, DEP, hn0, hn1);
  roofSurface(k, hs0 - 12, hs1 + 12, 512, 652, hallRoof, q === 2 ? 1.4 : 1.0, q === 2 ? 40 : q === 1 ? 16 : 6, q === 2 ? 24 : q === 1 ? 10 : 4);
  // skylight bands across the hall roof (glass raised a little on the roof's back, framed)
  if (q >= 1) for (const nc of [532, 552, 572, 592]) {
    const th = q === 2 ? 1.4 : 1.0, N = 24, pos = [], idx = [];
    for (let i = 0; i <= N; i++) { const sx = hs0 + 4 + (hs1 - hs0 - 8) * i / N; for (const dn of [-1.6, 1.6]) pos.push(sx, hallRoof(sx, nc + dn) + th + 0.12, nc + dn); if (i < N) { const b = i * 2; idx.push(b, b + 1, b + 3, b, b + 3, b + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); g.computeVertexNormals(); k.add('glassDark', g);
    for (const dn of [-1.75, 1.75]) for (let i = 0; i < N; i++) { const a = hs0 + 4 + (hs1 - hs0 - 8) * i / N, b = hs0 + 4 + (hs1 - hs0 - 8) * (i + 1) / N; k.wall('steel', a, nc + dn, b, nc + dn, hallRoof(a, nc + dn) + th, hallRoof(a, nc + dn) + th + 0.25, hallRoof(b, nc + dn) + th + 0.25); }
  }
  const landDoors = q >= 1 ? DOORS.filter(d => d.n === 604).map(d => ({ s: d.s, n: 604, y: d.y, w: d.w, h: d.h })) : [];
  curtain(k, hs0, hn1, hs1, hn1, G0 + 0.25, (t) => hallRoof(hs0 + (hs1 - hs0) * t, hn1) - 0.1, 3.6, [DEP, DEP - 3.3, DEP + 4.2, DEP + 9], landDoors);
  curtain(k, hs0, hn0, hs0, hn1, G0 + 0.25, (t) => hallRoof(hs0, hn0 + (hn1 - hn0) * t) - 0.1, 4.2, [DEP]);
  curtain(k, hs1, hn1, hs1, hn0, G0 + 0.25, (t) => hallRoof(hs1, hn1 + (hn0 - hn1) * t) - 0.1, 4.2, [DEP]);
  curtain(k, hs1, hn0, hs0, hn0, GATE + 9.5, (t) => hallRoof(hs1 + (hs0 - hs1) * t, hn0) - 0.1, 4.8, []);
  if (q >= 1) {
    for (const s of [-84, -42, 0, 42, 84]) for (const n of [540, 582]) {
      k.cyl('steel', s, n, DEP, DEP + 7.5, 0.55, 0.45, 12);
      for (const [ds, dn] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) strut(k, 'steel', [s, DEP + 7.5, n], [s + ds * 9, hallRoof(s + ds * 9, n + dn * 8), n + dn * 8], 0.28, 0.18);
    }
    for (let s = -100; s <= 100; s += 25) strut(k, 'steel', [s, DEP, 606], [s, hallRoof(s, 640), 640], 0.3, 0.22);
    for (const s of [-80, -40, 0, 40, 80]) {
      k.box('interior', s - 1.6, s + 1.6, DEP, DEP + 1.1, 534, 574);
      k.box('panel', s - 0.3, s + 0.3, DEP, DEP + 3.2, 534, 574);
      k.box('accent', s - 0.35, s + 0.35, DEP + 2.6, DEP + 3.2, 534, 574);
    }
    k.box('panel', hs0 + 4, hs1 - 4, DEP, DEP + 2.4, 524, 525.2);
    for (const s of [-70, -20, 30, 80]) { k.box('dark', s - 6, s + 6, G0 + 0.25, G0 + 1.0, 545, 575); k.box('interior', s - 4.5, s + 4.5, G0 + 1.0, G0 + 1.1, 548, 572); }
    k.box('lamp', hs0 + 2, hs1 - 2, DEP + 8.5, DEP + 8.7, 528, 529);
    k.box('lamp', hs0 + 2, hs1 - 2, DEP + 8.5, DEP + 8.7, 596, 597);
  }
  {
    const [ks0, ks1] = [PLAN.kerb[0], PLAN.kerb[1]];
    k.box('concrete', ks0, ks1, DEP - 1.1, DEP - 0.1, 606, 634);
    k.box('road', ks0, ks1, DEP - 0.1, DEP + 0.0, 608, 632);
    k.box('concrete', ks0, ks1, DEP, DEP + 1.1, 633, 634);
    k.box('panel', ks0, ks1, DEP - 0.1, DEP + 0.15, 604, 608);
    for (let s = ks0 + 10; s < ks1; s += 20) k.cyl('concrete', s, 620, G0, DEP - 1.1, 0.7, 0.7, q === 2 ? 12 : 6);
    for (const sg of [-1, 1]) {
      const sA = sg * ks1, sB = sg * (ks1 + 130);
      const g = new THREE.BufferGeometry();
      const y0 = DEP - 0.1, y1 = G0 + 0.02;
      g.setAttribute('position', new THREE.Float32BufferAttribute([sA, y0, 608, sB, y1, 608, sB, y1, 632, sA, y0, 632], 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex(sg > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]); g.computeVertexNormals();
      k.add('road', g);
      k.wall('concrete', sA, 634, sB, 634, y0 - 1, y0 + 1.1, y1 + 1.1);
      k.wall('concrete', sA, 606, sB, 606, y0 - 1, y0 - 0.1, y1);
    }
    k.box('road', ks0 - 130, ks1 + 130, G0 - 0.02, G0 + 0.01, 636, 652);
    k.box('concrete', ks0 - 130, ks1 + 130, G0, G0 + 0.18, 652, 656);
  }
  const concRoof = (s, n) => GATE + 7.4 + 2.4 * Math.sin((n - cn0) / (cn1 - cn0) * Math.PI);
  const pierRoof = (s) => GATE + 7.4 + 2.4 * Math.sin((s - ps0) / (ps1 - ps0) * Math.PI);
  const segsC = q === 2 ? 60 : q === 1 ? 20 : 6;
  for (const [a0, a1] of [[cs0, ps0], [ps1, cs1]]) {
    k.box('cladding', a0, a1, G0, GATE, cn0 + 1, cn1);
    k.box('floor', a0, a1, GATE - 0.4, GATE, cn0 - 0.5, cn1);
    curtain(k, a0, cn0, a1, cn0, GATE, GATE + 7.4, 3.0, [GATE + 3.2]);
    roofSurface(k, a0 - (a0 === cs0 ? 3 : 0), a1 + (a1 === cs1 ? 3 : 0), cn0 - 3, cn1 + 1, concRoof, 0.7, segsC, q === 2 ? 6 : 3);
    if (q >= 1) k.box('glassDark', a0 + 3, a1 - 3, concRoof(0, (cn0 + cn1) / 2) + 0.72, concRoof(0, (cn0 + cn1) / 2) + 0.9, (cn0 + cn1) / 2 - 2, (cn0 + cn1) / 2 + 2);
  }
  k.box('cladding', ps0, ps1, G0, GATE, cn0, cn1);
  roofSurface(k, ps0 - 1, ps1 + 1, cn0 - 3, cn1 + 1, concRoof, 0.7, 4, q === 2 ? 6 : 3);
  for (const s of [cs0, cs1]) curtain(k, s, cn0, s, cn1, GATE, GATE + 7.4, 3.5, []);
  k.box('cladding', ps0 + 1, ps1 - 1, G0, GATE, pn0, pn1);
  k.box('floor', ps0 - 0.5, ps1 + 0.5, GATE - 0.4, GATE, pn0, pn1);
  curtain(k, ps0, pn1, ps0, pn0, GATE, GATE + 7.4, 3.0, [GATE + 3.2]);
  curtain(k, ps1, pn0, ps1, pn1, GATE, GATE + 7.4, 3.0, [GATE + 3.2]);
  roofSurface(k, ps0 - 3, ps1 + 3, pn0, cn0, pierRoof, 0.7, q === 2 ? 6 : 3, q === 2 ? 30 : 10);
  if (q >= 1) k.box('glassDark', -2, 2, pierRoof(0) + 0.72, pierRoof(0) + 0.9, pn0 + 3, cn0 - 3);
  {
    const { c, r } = PLAN.rotunda, seg = q === 2 ? 48 : q === 1 ? 24 : 10;
    k.cyl('cladding', c[0], c[1], G0, GATE, r - 1, r - 1, seg);
    k.cyl('floor', c[0], c[1], GATE - 0.4, GATE, r, r, seg);
    for (let i = 0; i < seg; i++) { const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2; if (Math.sin((a0 + a1) / 2) > 0.85) continue; k.wall('glass', c[0] + Math.cos(a0) * r, c[1] + Math.sin(a0) * r, c[0] + Math.cos(a1) * r, c[1] + Math.sin(a1) * r, GATE, GATE + 7.6); }
    if (q >= 1) for (let i = 0; i < seg; i += 2) { const a = i / seg * Math.PI * 2; if (Math.sin(a) > 0.85) continue; k.box('mullion', c[0] + Math.cos(a) * r - 0.08, c[0] + Math.cos(a) * r + 0.08, GATE, GATE + 7.6, c[1] + Math.sin(a) * r - 0.08, c[1] + Math.sin(a) * r + 0.08); }
    const dome = new THREE.SphereGeometry(r + 2, seg, q === 2 ? 10 : 5, 0, Math.PI * 2, 0, Math.PI / 2); dome.scale(1, 0.22, 1); dome.translate(c[0], GATE + 7.6, c[1]); k.add('roof', dome);
    k.cyl('steel', c[0], c[1], GATE + 7.6 + (r + 2) * 0.22 - 0.3, GATE + 7.6 + (r + 2) * 0.22 + 1.6, 3.2, 3.0, 16);
  }
  if (q >= 1) {
    for (let s = cs0 + 20; s < cs1 - 20; s += 9) if (Math.abs(s) > 26) k.box('dark', s - 3, s + 3, GATE, GATE + 0.6, cn0 + 6, cn0 + 7);
    for (let n = pn0 + 12; n < pn1 - 6; n += 9) { k.box('dark', -10, -9, GATE, GATE + 0.6, n - 3, n + 3); k.box('dark', 9, 10, GATE, GATE + 0.6, n - 3, n + 3); }
    k.box('lamp', cs0 + 2, cs1 - 2, GATE + 6.6, GATE + 6.75, cn0 + 20, cn0 + 21);
    for (const st of STANDS.filter(s => s.kind === 'contact')) {
      const at = st.lane === 'B' ? [st.s, cn0 - 0.6] : [Math.sign(st.s) * (ps1 + 0.6), st.nn];
      k.box('accent', at[0] - 1.6, at[0] + 1.6, GATE + 7.6, GATE + 9.0, at[1] - 0.3, at[1] + 0.3);
    }
  }
  k.box('accent', hs0 - 12, hs1 + 12, hallRoof(0, 652) - 0.2, hallRoof(0, 652) + 0.25, 651, 652.5);
  // downlights in the soffit over the kerb (lit strips)
  if (q >= 1) for (let n = 612; n <= 646; n += 8.5) for (let s = hs0 - 8; s < hs1 + 8; s += 12) k.box('lamp', s, s + 6, hallRoof(s + 3, n) - 0.12, hallRoof(s + 3, n) - 0.02, n - 0.3, n + 0.3);
  const out = k.finish('terminal');
  // the airport's name over the departures doors (a lettered panel, lit at night)
  const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 192; const x = cv.getContext('2d');
  x.clearRect(0, 0, 2048, 192); x.fillStyle = '#ffffff'; x.font = '600 118px "Segoe UI", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  if (x.letterSpacing !== undefined) x.letterSpacing = '18px';
  x.fillText('TAMARIND INTERNATIONAL', 1024, 100, 1980);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const signMat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.2, color: 0xf4f6f6, emissive: new THREE.Color(0xfff4dc), emissiveMap: tex, emissiveIntensity: 0, roughness: 0.4, metalness: 0.3 });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(96, 9), signMat); sign.position.set(0, DEP + 10.5, hn1 + 0.6); sign.name = 'terminal-sign';
  out.group.add(sign); out.signMat = signMat;
  return out;
}

// ------------------------------------------------------------------------------------------------------------ jet bridges
export function rotundaAt(st) {
  if (st.lane === 'B') return [st.s + 14, PLAN.concourse[2] - 4.5];
  return [Math.sign(st.s) * (PLAN.pier[1] + 4.5), st.nn - 13];
}
export function bridgeRotundas(M) {
  const k = new Kit(2); k.M = M;
  for (const st of STANDS.filter(s => s.bridge)) {
    const r = rotundaAt(st);
    k.cyl('steel', r[0], r[1], G0, G0 + 4.3, 0.55, 0.55, 10);
    k.cyl('panel', r[0], r[1], G0 + 4.3, G0 + 7.3, 2.2, 2.2, 16);
    k.cyl('roof', r[0], r[1], G0 + 7.3, G0 + 7.6, 2.4, 2.4, 16);
    const face = st.lane === 'B' ? [r[0], PLAN.concourse[2]] : [Math.sign(st.s) * PLAN.pier[1], r[1]];
    k.box('panel', Math.min(r[0], face[0]) - 1.4, Math.max(r[0], face[0]) + 1.4, G0 + 4.6, G0 + 7.2, Math.min(r[1], face[1]) - 1.4, Math.max(r[1], face[1]) + 1.4);
  }
  return k.finish('bridge-rotundas');
}
export function bridgeParts() {
  const W = 2.9, H = 2.9;
  const tunnel = (w, h) => {        // a unit-length tunnel (scaled along x): a slightly rounded box, a window strip each side
    const s = new THREE.Shape(), r = 0.35;
    s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
    s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
    const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false, curveSegments: 3 }); g.rotateY(Math.PI / 2);
    return g.toNonIndexed();
  };
  const box = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g.toNonIndexed(); };
  const wheel = (x, z) => { const g = new THREE.CylinderGeometry(0.5, 0.5, 0.4, 12); g.rotateX(Math.PI / 2); g.translate(x, -0.35, z); return g.toNonIndexed(); };
  return {
    outer: tunnel(W, H), inner: tunnel(W - 0.3, H - 0.3),
    cab: mergeGeometries([box(4.2, H + 0.4, 4.6, 0, 0, 0), box(1.2, H + 0.2, 4.0, 2.6, 0, 0), box(4.4, 0.25, 4.8, 0, H / 2 + 0.3, 0)]),
    drive: mergeGeometries([box(0.35, 1, 0.35, 0, 0.5, -1.2), box(0.35, 1, 0.35, 0, 0.5, 1.2), box(1.6, 0.5, 3.2, 0, 0, 0), wheel(0.5, -1.3), wheel(0.5, 1.3), wheel(-0.5, -1.3), wheel(-0.5, 1.3)]),
    W, H,
  };
}

// ------------------------------------------------------------------------------------------------------------ the rest
export function buildCarPark(M, q = 2) {
  const k = new Kit(q); k.M = M;
  const [s0, s1, n0, n1] = PLAN.carPark, decks = [0, 3.1, 6.2, 9.3, 12.4];
  for (const d of decks) {
    k.box('concrete', s0, s1, G0 + d - 0.35, G0 + d, n0, n1);
    if (d > 0) for (const [a, b] of [[n0, n0 + 0.3], [n1 - 0.3, n1]]) k.box('concrete', s0, s1, G0 + d, G0 + d + 1.05, a, b);
    if (d > 0) for (const s of [s0, s1 - 0.3]) k.box('concrete', s, s + 0.3, G0 + d, G0 + d + 1.05, n0, n1);
  }
  if (q >= 1) for (let s = s0; s <= s1; s += 2.4) for (const n of [n0 - 0.4, n1 + 0.2]) k.box('accent', s, s + 0.22, G0 + 2.6, G0 + 13.6, n, n + 0.2);
  for (let s = s0 + 8; s < s1; s += 16) for (let n = n0 + 8; n < n1; n += 16) k.box('concrete', s - 0.35, s + 0.35, G0, G0 + 12.4, n - 0.35, n + 0.35);
  {
    const cx = s0 - 18, cz = (n0 + n1) / 2, r0 = 6, r1 = 16, turns = 4, seg = q === 2 ? 96 : 32;
    const pos = [], idx = [];
    for (let i = 0; i <= seg; i++) { const a = i / seg * turns * Math.PI * 2, y = G0 + 0.2 + 12.4 * i / seg; pos.push(cx + Math.cos(a) * r0, y, cz + Math.sin(a) * r0, cx + Math.cos(a) * r1, y, cz + Math.sin(a) * r1); if (i < seg) { const b = i * 2; idx.push(b, b + 1, b + 3, b, b + 3, b + 2, b, b + 3, b + 1, b, b + 2, b + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); g.computeVertexNormals(); k.add('concrete', g);
    k.cyl('concrete', cx, cz, G0, G0 + 14.2, r0 - 0.2, r0 - 0.2, 20);
    k.cyl('glass', cx, cz, G0 + 0.3, G0 + 13.8, r1 + 0.2, r1 + 0.2, 32);
    k.box('concrete', cx + r1 - 1, s0, G0 + 2, G0 + 2.4, cz - 4, cz + 4);
  }
  for (const [s, n] of [[s0 + 4, n0 + 4], [s1 - 4, n0 + 4], [s0 + 4, n1 - 4], [s1 - 4, n1 - 4]]) { k.box('glassDark', s - 3.5, s + 3.5, G0, G0 + 16, n - 3.5, n + 3.5); k.box('accent', s - 3.6, s + 3.6, G0 + 16, G0 + 16.6, n - 3.6, n + 3.6); }
  k.box('floor', -4, 4, G0 + 6.2, G0 + 6.6, 604, n0);
  k.box('glass', -4, -3.9, G0 + 6.6, G0 + 9.6, 604, n0); k.box('glass', 3.9, 4, G0 + 6.6, G0 + 9.6, 604, n0);
  k.box('steel', -4.5, 4.5, G0 + 9.6, G0 + 10.0, 604, n0);
  k.box('steel', -4, -3.5, G0, G0 + 6.2, 660, 661); k.box('steel', 3.5, 4, G0, G0 + 6.2, 660, 661);
  if (q >= 1) for (let s = s0 + 20; s < s1; s += 40) for (let n = n0 + 20; n < n1; n += 35) { k.cyl('steel', s, n, G0 + 12.4, G0 + 18, 0.12, 0.1, 6); k.box('lamp', s - 0.6, s + 0.6, G0 + 18, G0 + 18.3, n - 0.3, n + 0.3); }
  return k.finish('car-park');
}
export function buildTower(M, q = 2) {
  const k = new Kit(q); k.M = M;
  const { c, base } = PLAN.tower, [x, z] = c;
  k.box('panel', base[0], base[1], G0, G0 + 9, base[2], base[3]);
  k.box('glassDark', base[0] + 1, base[1] - 1, G0 + 3.6, G0 + 8, base[2] - 0.2, base[3] + 0.2);
  k.box('panel', base[0] - 0.5, base[1] + 0.5, G0 + 9, G0 + 9.5, base[2] - 0.5, base[3] + 0.5);
  k.box('accent', base[0] - 0.6, base[1] + 0.6, G0 + 8.6, G0 + 9.0, base[2] - 0.6, base[3] + 0.6);
  const seg = q === 2 ? 64 : q === 1 ? 24 : 8, NR = q === 2 ? 14 : 4, H = 56;
  const pos = [], idx = [], uv = [];
  for (let j = 0; j <= NR; j++) {
    const y = G0 + H * j / NR, r = 5.6 - 1.6 * (j / NR) ** 0.9;
    for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2, rr = r * (1 + (q ? 0.07 : 0) * Math.pow(Math.abs(Math.cos(a * 4)), 3)); pos.push(x + Math.cos(a) * rr, y, z + Math.sin(a) * rr); uv.push(i / seg * 8, y / 4); }
  }
  for (let j = 0; j < NR; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + 1, cc = a + seg + 2, d = a + seg + 1; idx.push(a, d, cc, a, cc, b); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); sg.setIndex(idx); sg.computeVertexNormals(); k.add('concrete', sg);
  k.box('glassDark', x + 3.6, x + 4.7, G0 + 10, G0 + H - 3, z - 0.6, z + 0.6);
  const yE = G0 + H, yC = yE + 3.4, yR = yC + 5.0, n12 = 12;
  k.cyl('dark', x, z, yE, yE + 3.4, 6.4, 6.6, n12 * 2);
  k.cyl('concrete', x, z, yC - 0.5, yC, 10.8, 10.8, n12 * 2);
  if (q >= 1) for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2; k.box('steel', x + Math.cos(a) * 10.6 - 0.04, x + Math.cos(a) * 10.6 + 0.04, yC, yC + 1.1, z + Math.sin(a) * 10.6 - 0.04, z + Math.sin(a) * 10.6 + 0.04); }
  if (q >= 1) { const rail = new THREE.TorusGeometry(10.6, 0.05, 4, 48); rail.rotateX(Math.PI / 2); rail.translate(x, yC + 1.1, z); k.add('steel', rail); }
  for (let i = 0; i < n12; i++) {
    const a0 = i / n12 * Math.PI * 2, a1 = (i + 1) / n12 * Math.PI * 2, rb = 8.6, rt = 9.9;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([x + Math.cos(a0) * rb, yC, z + Math.sin(a0) * rb, x + Math.cos(a1) * rb, yC, z + Math.sin(a1) * rb, x + Math.cos(a1) * rt, yR, z + Math.sin(a1) * rt, x + Math.cos(a0) * rt, yR, z + Math.sin(a0) * rt], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 2, 1, 0, 3, 2]); g.computeVertexNormals(); k.add('glass', g);
    if (q >= 1) strut(k, 'mullion', [x + Math.cos(a0) * rb, yC, z + Math.sin(a0) * rb], [x + Math.cos(a0) * rt, yR, z + Math.sin(a0) * rt], 0.09, 0.09, 4);
  }
  k.cyl('roof', x, z, yR, yR + 0.9, 10.9, 11.2, n12 * 2);
  if (q >= 1) { k.box('dark', x - 6, x + 6, yC, yC + 1.0, z - 1, z + 1); k.box('dark', x - 1, x + 1, yC, yC + 1.0, z - 6, z + 6); k.cyl('lamp', x, z, yR - 0.3, yR - 0.1, 7, 7, 24); }
  k.cyl('steel', x, z, yR + 0.9, yR + 11, 0.25, 0.12, 8);
  if (q >= 1) { for (let i = 0; i < 4; i++) k.box('steel', x - 1.4, x + 1.4, yR + 4 + i * 1.6, yR + 4.1 + i * 1.6, z - 0.05, z + 0.05); const dome = new THREE.SphereGeometry(1.7, 16, 10); dome.translate(x + 5, yR + 2.6, z - 3); k.add('steel', dome); k.cyl('steel', x + 5, z - 3, yR + 0.9, yR + 1.2, 0.4, 0.4, 6); }
  const out = k.finish('control-tower');
  out.cab = { s: x, n: z, y: yC + 1.6, r: 8.5 };
  out.beacon = [x, yR + 11.2, z];
  return out;
}
export function buildHangars(M, q = 2) {
  const k = new Kit(q); k.M = M;
  for (const [s0, s1, n0, n1, h] of PLAN.maint) {
    const w = s1 - s0, seg = q === 2 ? 24 : q === 1 ? 10 : 4;
    const arch = (s) => G0 + h - 6 + 6 * Math.sin((s - s0) / w * Math.PI);
    roofSurface(k, s0 - 1, s1 + 1, n0 - 1, n1 + 1, (s) => arch(s), 0.6, seg, 2, 'roof', 'panel');
    k.wall('cladding', s0, n1, s1, n1, G0, G0 + h - 6);
    for (let i = 0; i < seg; i++) { const a = s0 + w * i / seg, b = s0 + w * (i + 1) / seg; k.wall('cladding', a, n1, b, n1, G0 + h - 6, arch(a), arch(b)); k.wall('cladding', b, n0, a, n0, G0 + 22.5, arch(b), arch(a)); }
    k.wall('cladding', s0, n0, s0, n1, G0, G0 + h - 6); k.wall('cladding', s1, n1, s1, n0, G0, G0 + h - 6);
    k.box('panel', s0, s1, G0 + 21.5, G0 + 22.8, n0 - 0.8, n0 + 0.4);
    const lw = w / 6;
    for (let i = 0; i < 6; i++) {
      let a = s0 + i * lw; if (i === 2) a -= lw * 0.92; if (i === 3) a += lw * 0.92;
      const open = i === 2 || i === 3;
      k.box('cladding', a + 0.1, a + lw - 0.1, G0, G0 + 21.5, n0 - (open ? 1.7 : 0.6), n0 - (open ? 1.1 : 0.0));
    }
    k.box('floor', s0 + 0.5, s1 - 0.5, G0 + 0.01, G0 + 0.05, n0 + 0.5, n1 - 0.5);
    if (q >= 1) { const cx = (s0 + s1) / 2; k.box('yellow', cx - 26, cx - 22, G0, G0 + 6, n0 + 30, n0 + 60); k.box('yellow', cx + 22, cx + 26, G0, G0 + 6, n0 + 30, n0 + 60); k.box('lamp', s0 + 6, s1 - 6, G0 + 19, G0 + 19.2, n0 + 30, n0 + 31); k.box('lamp', s0 + 6, s1 - 6, G0 + 19, G0 + 19.2, n0 + 80, n0 + 81); }
    k.box('panel', s0, s1, G0, G0 + 8, n1, n1 + 14);
    if (q >= 1) k.box('glassDark', s0 + 2, s1 - 2, G0 + 4.6, G0 + 6.8, n1 + 13.9, n1 + 14.2);
  }
  return k.finish('hangars');
}
export function buildCargo(M, q = 2) {
  const k = new Kit(q); k.M = M;
  const [s0, s1, n0, n1, h] = PLAN.cargo;
  k.box('cladding', s0, s1, G0, G0 + h, n0, n1);
  k.box('accent', s0 - 0.1, s1 + 0.1, G0 + h - 2.2, G0 + h - 1.4, n0 - 0.1, n1 + 0.1);
  k.box('panel', s0 - 0.3, s1 + 0.3, G0 + h, G0 + h + 0.6, n0 - 0.3, n1 + 0.3);
  k.box('panel', s1, s1 + 22, G0, G0 + 12, n0 + 10, n1);
  k.box('glassDark', s1 + 0.1, s1 + 22.1, G0 + 2, G0 + 11, n0 + 9.9, n1 + 0.1);
  for (let i = 0; i < 5; i++) { const c = s0 + 18 + i * 36; k.box('dark', c - 7, c + 7, G0, G0 + 8, n0 - 0.2, n0 + 0.1); }
  for (let i = 0; i < 10; i++) {
    const c = s0 + 12 + i * 17;
    k.box('dark', c - 1.6, c + 1.6, G0 + 1.2, G0 + 4.4, n1 - 0.1, n1 + 0.15);
    k.box('panel', c - 2.2, c + 2.2, G0 + 4.8, G0 + 5.1, n1, n1 + 2.5);
    k.box('yellow', c - 1.4, c - 1.1, G0 + 0.9, G0 + 1.3, n1, n1 + 0.4); k.box('yellow', c + 1.1, c + 1.4, G0 + 0.9, G0 + 1.3, n1, n1 + 0.4);
  }
  k.box('road', s0 - 10, s1 + 30, G0 - 0.02, G0 + 0.005, n1, n1 + 48);
  if (q >= 1) for (let s = s0 + 15; s < s1 - 10; s += 22) k.box('glassDark', s, s + 10, G0 + h + 0.6, G0 + h + 1.4, n0 + 12, n1 - 12);
  return k.finish('cargo');
}
export function buildFireStation(M, q = 2) {
  const k = new Kit(q); k.M = M;
  const [s0, s1, n0, n1, h] = PLAN.fireStation;
  k.box('panel', s0, s1, G0, G0 + h, n0, n1);
  k.box('red', s0 - 0.2, s1 + 0.2, G0 + h - 1.6, G0 + h - 0.6, n0 - 0.2, n1 + 0.2);
  const bw = (s1 - s0 - 10) / 4;
  for (let i = 0; i < 4; i++) { const a = s0 + 2 + i * (bw + 2); k.box(i === 1 ? 'interior' : 'red', a, a + bw, G0, G0 + 6.5, n0 - 0.2, n0 + (i === 1 ? 0.6 : 0.2)); if (i !== 1) for (let j = 1; j < 7; j++) k.box('dark', a, a + bw, G0 + j * 0.92, G0 + j * 0.92 + 0.06, n0 - 0.25, n0 - 0.2); }
  const ws = (s0 + s1) / 2;
  k.box('panel', ws - 6, ws + 6, G0 + h, G0 + h + 0.6, n0 + 6, n0 + 18);
  k.box('glassDark', ws - 5.5, ws + 5.5, G0 + h + 0.6, G0 + h + 3.8, n0 + 6.5, n0 + 17.5);
  k.box('red', ws - 6.2, ws + 6.2, G0 + h + 3.8, G0 + h + 4.3, n0 + 5.8, n0 + 18.2);
  k.box('panel', s1 - 6, s1, G0, G0 + h + 9, n1 - 6, n1);
  return k.finish('fire-station');
}
export function buildFuelFarm(M, q = 2) {
  const k = new Kit(q); k.M = M;
  const [s0, s1, n0, n1] = PLAN.fuelFarm;
  for (const [a, b, c, d] of [[s0, s1, n0, n0 + 0.6], [s0, s1, n1 - 0.6, n1], [s0, s0 + 0.6, n0, n1], [s1 - 0.6, s1, n0, n1]]) k.box('concrete', a, b, G0, G0 + 1.6, c, d);
  const seg = q === 2 ? 40 : q === 1 ? 18 : 8;
  for (const [s, n] of [[s0 + 24, n0 + 24], [s0 + 56, n0 + 24], [s0 + 24, n0 + 60], [s0 + 56, n0 + 60]]) {
    k.cyl('tank', s, n, G0, G0 + 13, 11, 11, seg);
    k.cyl('accent', s, n, G0 + 10.5, G0 + 11.4, 11.05, 11.05, seg);
    const roof = new THREE.SphereGeometry(11, seg, 6, 0, Math.PI * 2, 0, Math.PI / 2); roof.scale(1, 0.14, 1); roof.translate(s, G0 + 13, n); k.add('tank', roof);
    if (q >= 1) k.box('steel', s + 10.5, s + 11.6, G0, G0 + 13.5, n - 0.4, n + 0.4);
  }
  k.box('steel', s0 + 75, s0 + 77, G0 + 3, G0 + 3.4, n0 + 10, n1 - 10);
  for (let n = n0 + 12; n < n1 - 10; n += 10) k.box('steel', s0 + 75.6, s0 + 76.4, G0, G0 + 3.2, n, n + 0.3);
  k.box('panel', s0 + 90, s1 - 4, G0 + 6, G0 + 6.6, n0 + 20, n0 + 56);
  for (const s of [s0 + 91, s1 - 5]) for (const n of [n0 + 21, n0 + 55]) k.box('steel', s - 0.3, s + 0.3, G0, G0 + 6, n - 0.3, n + 0.3);
  k.box('panel', s0 + 88, s1 - 4, G0, G0 + 4, n1 - 20, n1 - 6);
  return k.finish('fuel-farm');
}
export function buildGA(M, q = 2) {
  const k = new Kit(q); k.M = M;
  const [s0, s1, n0, n1, h] = PLAN.gaTerminal;
  k.box('panel', s0, s1, G0, G0 + 0.4, n0, n1);
  curtain(k, s0, n1, s1, n1, G0 + 0.4, G0 + h - 1.5, 3, [G0 + 3.2], q ? [{ s: (s0 + s1) / 2, n: n1, y: G0 + 0.4, w: 4, h: 3 }] : []);
  curtain(k, s1, n0, s0, n0, G0 + 0.4, G0 + h - 1.5, 3, []);
  k.wall('panel', s0, n0, s0, n1, G0, G0 + h - 1.5); k.wall('panel', s1, n1, s1, n0, G0, G0 + h - 1.5);
  roofSurface(k, s0 - 4, s1 + 4, n0 - 3, n1 + 6, (s, n) => G0 + h - 1.5 + Math.abs((n - (n0 + n1) / 2) / ((n1 - n0) / 2 + 5)) * 1.8, 0.45, 8, 4);
  if (q >= 1) for (let s = s0 + 10; s < s1; s += 24) k.box('interior', s, s + 8, G0 + 0.4, G0 + 1.2, n0 + 6, n0 + 10);
  for (const [a, b, c, d] of PLAN.tHangars) {
    k.box('cladding', a, b, G0, G0 + 4.6, c, d);
    roofSurface(k, a - 0.5, b + 0.5, c - 0.5, d + 0.5, (s, n) => G0 + 4.6 + 1.2 * (1 - Math.abs((n - (c + d) / 2) / ((d - c) / 2))), 0.2, 2, 2);
    if (q >= 1) for (let s = a + 2; s < b - 12; s += 14) k.box('dark', s, s + 11, G0, G0 + 4, d + 0.01, d + 0.12);
  }
  {
    const [a, b, c, d, hh] = PLAN.gaHangar, w = b - a, seg = q === 2 ? 16 : 6;
    const arch = (s) => G0 + hh - 4 + 4 * Math.sin((s - a) / w * Math.PI);
    roofSurface(k, a - 0.6, b + 0.6, c - 0.6, d + 0.6, (s) => arch(s), 0.4, seg, 2);
    k.wall('cladding', b, c, a, c, G0, G0 + hh - 4); k.wall('cladding', a, c, a, d, G0, G0 + hh - 4); k.wall('cladding', b, d, b, c, G0, G0 + hh - 4);
    for (let i = 0; i < seg; i++) { const s0_ = a + w * i / seg, s1_ = a + w * (i + 1) / seg; k.wall('cladding', s1_, c, s0_, c, G0 + hh - 4, arch(s1_), arch(s0_)); }
    for (let i = 0; i < 4; i++) { const sa = a + i * w / 4 + (i === 1 ? -w / 8 : i === 2 ? w / 8 : 0); k.box('cladding', sa + 0.1, sa + w / 4 - 0.1, G0, G0 + hh - 4, d + (i === 1 || i === 2 ? 0.8 : 0.1), d + (i === 1 || i === 2 ? 1.3 : 0.6)); }
    k.box('floor', a + 0.5, b - 0.5, G0 + 0.01, G0 + 0.05, c + 0.5, d - 0.5);
  }
  return k.finish('ga');
}
// landside roads (also data for the later car traffic), lamps, palms, floodlight masts
export const LANDSIDE_ROADS = [
  { id: 'spine-in', lanes: 2, w: 9, pts: [[262, 1258], [262, 760], [262, 690], [300, 655], [330, 644]] },
  { id: 'spine-out', lanes: 2, w: 9, pts: [[-330, 644], [-345, 700], [-345, 800], [-200, 812], [230, 812], [282, 790], [282, 1258]] },
  { id: 'arrivals-kerb', lanes: 3, w: 12, pts: [[330, 644], [-330, 644]] },
  { id: 'cargo-road', lanes: 2, w: 8, pts: [[262, 720], [600, 600], [820, 600]] },
  { id: 'ga-road', lanes: 2, w: 8, pts: [[-250, -600], [-250, -660], [780, -660]] },
  { id: 'maint-road', lanes: 2, w: 8, pts: [[-345, 700], [-560, 560], [-880, 540]] },
];
export function buildLandside(M, q = 2) {
  const k = new Kit(q); k.M = M;
  for (const r of LANDSIDE_ROADS) for (let i = 0; i + 1 < r.pts.length; i++) {
    const a = r.pts[i], b = r.pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, un = (b[1] - a[1]) / L;
    const g = new THREE.BoxGeometry(L + r.w * 0.5, 0.06, r.w); g.rotateY(-Math.atan2(un, ux)); g.translate((a[0] + b[0]) / 2, Y.road + 0.02, (a[1] + b[1]) / 2); k.add('road', g);
  }
  const palms = [];
  for (let n = 700; n < 1240; n += 18) palms.push([272, n]);
  for (let s = -320; s <= 320; s += 20) palms.push([s, 660]);
  for (let n = 690; n < 800; n += 20) { palms.push([-180, n]); palms.push([150, n]); }
  if (q >= 1) for (const r of LANDSIDE_ROADS) for (let i = 0; i + 1 < r.pts.length; i++) {
    const a = r.pts[i], b = r.pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let t = 10; t < L; t += 40) { const p = [a[0] + (b[0] - a[0]) * t / L, a[1] + (b[1] - a[1]) * t / L], ox = -(b[1] - a[1]) / L * (r.w / 2 + 1.5), on = (b[0] - a[0]) / L * (r.w / 2 + 1.5); k.cyl('steel', p[0] + ox, p[1] + on, Y.road, Y.road + 10, 0.12, 0.09, 6); k.box('lamp', p[0] + ox - 0.5, p[0] + ox + 0.5, Y.road + 9.8, Y.road + 10.1, p[1] + on - 0.25, p[1] + on + 0.25); }
  }
  const masts = [];
  for (let s = -560; s <= 800; s += 120) { k.cyl('steel', s, B_N - 40, G0, G0 + 30, 0.45, 0.3, 8); k.box('steel', s - 3, s + 3, G0 + 29.5, G0 + 31, B_N - 40.6, B_N - 39.4); masts.push([s, G0 + 30.4, B_N - 39]); }
  const out = k.finish('landside');
  out.palms = palms; out.masts = masts;
  return out;
}
export function buildPalms(M, list) {
  const trunk = new THREE.CylinderGeometry(0.22, 0.32, 9, 7, 6); trunk.translate(0, 4.5, 0);
  const tp = trunk.attributes.position; for (let i = 0; i < tp.count; i++) { const y = tp.getY(i); tp.setX(i, tp.getX(i) + 0.012 * y * y); }
  trunk.computeVertexNormals();
  const fronds = [];
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2, g = new THREE.PlaneGeometry(4.4, 0.9, 6, 1);
    const p = g.attributes.position; for (let j = 0; j < p.count; j++) { const x = p.getX(j) + 2.2, y = p.getY(j); p.setXYZ(j, x, -0.09 * x * x + y * 0.15, y); }
    g.rotateY(-a); g.translate(0.97, 9, 0); g.computeVertexNormals(); fronds.push(g);
  }
  const crown = mergeGeometries(fronds);
  const it = new THREE.InstancedMesh(trunk, M.palmTrunk, list.length), ic = new THREE.InstancedMesh(crown, M.palmLeaf, list.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3();
  let seed = 3; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  list.forEach(([x, z], i) => { const sc = 0.8 + r() * 0.5; q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6.28); s.set(sc, sc, sc); m.compose(new THREE.Vector3(x, Y.road, z), q, s); it.setMatrixAt(i, m); ic.setMatrixAt(i, m); });
  it.castShadow = ic.castShadow = true; it.name = 'palm-trunks'; ic.name = 'palm-crowns';
  return [it, ic];
}
export function buildCars(M) {
  const body = new THREE.BoxGeometry(4.5, 0.75, 1.8); body.translate(0, 0.65, 0);
  const cab = new THREE.BoxGeometry(2.4, 0.6, 1.6); cab.translate(-0.2, 1.3, 0);
  const g = mergeGeometries([body.toNonIndexed(), cab.toNonIndexed()]);
  const spots = [];
  const [s0, s1, n0, n1] = PLAN.carPark;
  let seed = 11; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const d of [0, 3.1, 6.2, 9.3, 12.4]) for (let s = s0 + 6; s < s1 - 6; s += 2.6) for (const n of [n0 + 7, n0 + 13, n0 + 30, n0 + 36, n0 + 53, n0 + 59, n0 + 76, n0 + 82, n0 + 99, n0 + 105]) if (n < n1 - 4 && r() < (d === 12.4 ? 0.45 : 0.8)) spots.push([s, Y.pave + d, n, Math.PI / 2]);
  for (let s = -320; s < -170; s += 2.6) for (const n of [-600, -606]) if (r() < 0.6) spots.push([s, Y.road, n, Math.PI / 2]);
  // at the kerbs: drop-offs on the departures deck, pick-ups and taxis below
  for (let s = -190; s < 190; s += 5.6) if (r() < 0.45) spots.push([s, Y.pave + 6.5, 611, 0, r() < 0.3 ? 0xf2c12e : null]);
  for (let s = -300; s < 300; s += 5.6) if (r() < 0.4) spots.push([s, Y.pave, 640, Math.PI, r() < 0.5 ? 0xf2c12e : null]);
  const im = new THREE.InstancedMesh(g, M.car, spots.length); const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
  const cols = [0xf2f2f2, 0x1d1d1f, 0x8a9097, 0xb5bcc2, 0x1f3f6e, 0x8e1b1b, 0x2f5d3a, 0xc9b28a, 0x3e4a56];
  spots.forEach(([x, y, z, a, col], i) => { q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), a + (r() - 0.5) * 0.05); m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1, 1, 1)); im.setMatrixAt(i, m); im.setColorAt(i, c.setHex(col ?? cols[Math.floor(r() * cols.length)])); });
  im.castShadow = true; im.name = 'parked-cars';
  return im;
}
