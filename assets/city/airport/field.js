// TAMARIND INTERNATIONAL — the airfield: pavements, paint, signs, lights, windsocks, fence, ILS, approach lights.
// Built in the field frame (s along the main runway, n to its south-west): the caller puts it in a group turned onto the
// map. Lights are points in one shader (on at night; directional colours: edge lights turn yellow in the last 600 m,
// thresholds show green to an arriving aircraft and red from the runway; PAPIs show white above their angle, red below;
// the approach flashers run toward the threshold twice a second).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RUNWAYS, NODES, EDGES, STANDS, B_N, A_N, H_N, P_S, APRONS, Y, DISTRICT, toField, rwyEnd, TYPES, taxiWidth } from './layout.js';
import { pavement, Path } from './ops.js';

const DEG = Math.PI / 180;
// ------------------------------------------------------------------------------------------------------------ builders
// flat quads on the ground in the field frame: x = s, z = n
class Flat {
  constructor() { this.p = []; this.c = []; this.uv = []; }
  quad(a, b, c, d, y, col, uv) {           // a..d: [s, n] corners in order
    const base = this.p.length / 3;
    for (const q of [a, b, c, d]) this.p.push(q[0], y, q[1]);
    if (col) for (let i = 0; i < 4; i++) this.c.push(col[0], col[1], col[2]);
    if (uv) this.uv.push(...uv); else for (const q of [a, b, c, d]) this.uv.push(q[0] / 8, q[1] / 8);
    (this.idx = this.idx || []).push(base, base + 2, base + 1, base, base + 3, base + 2);
  }
  rect(s0, s1, n0, n1, y, col) { this.quad([s0, n0], [s1, n0], [s1, n1], [s0, n1], y, col); }
  // an oriented strip from a to b with width w
  strip(a, b, w, y, col) {
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 1e-6) return;
    const nx = -dz / L * w / 2, nz = dx / L * w / 2;
    this.quad([a[0] - nx, a[1] - nz], [b[0] - nx, b[1] - nz], [b[0] + nx, b[1] + nz], [a[0] + nx, a[1] + nz], y, col);
  }
  // a ribbon along a polyline [[s, n], ...] with half widths (left, right)
  ribbon(pts, wl, wr, y, col) {
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i], b = pts[i + 1];
      const na = normAt(pts, i), nb = normAt(pts, i + 1);
      this.quad([a[0] - na[0] * wr, a[1] - na[1] * wr], [b[0] - nb[0] * wr, b[1] - nb[1] * wr], [b[0] + nb[0] * wl, b[1] + nb[1] * wl], [a[0] + na[0] * wl, a[1] + na[1] * wl], y, col);
    }
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    if (this.c.length) g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.idx || []); g.computeVertexNormals(); return g;
  }
}
function normAt(pts, i) {
  const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
  const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1;
  return [-dz / L, dx / L];
}
const WHITE = [0.93, 0.93, 0.9], YELLOW = [0.95, 0.72, 0.12], RED = [0.75, 0.12, 0.1], BLACK = [0.06, 0.06, 0.07], BLUE = [0.2, 0.35, 0.8];

// ------------------------------------------------------------------------------------------------------------ textures
function loadTex(url, rep) { const t = new THREE.TextureLoader().load(url); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) t.repeat.set(rep, rep); return t; }
// runway asphalt: the photo, with fine transverse grooves and dark rubber in the touchdown zones painted over it in a
// second canvas (a mask along the runway)
function grooveTex() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64; const x = c.getContext('2d');
  x.fillStyle = '#808080'; x.fillRect(0, 0, 64, 64);
  x.fillStyle = '#6c6c6c'; for (let i = 0; i < 64; i += 4) x.fillRect(0, i, 64, 1);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function rubberTex() {        // streaks along the runway (u along, v across)
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d');
  x.clearRect(0, 0, 512, 128);
  let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 900; i++) {
    const v = 64 + (r() - 0.5) * 2 * (r() < 0.5 ? 18 : 34) * r(), u = r() * 512, L = 20 + r() * 120;
    x.strokeStyle = `rgba(12,12,12,${0.05 + r() * 0.12})`; x.lineWidth = 1 + r() * 3; x.beginPath(); x.moveTo(u, v); x.lineTo(u + L, v + (r() - 0.5) * 2); x.stroke();
  }
  const g = x.createLinearGradient(0, 0, 512, 0); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.15, 'rgba(0,0,0,0)'); g.addColorStop(0.85, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)');
  x.globalCompositeOperation = 'destination-out'; x.fillStyle = g; x.fillRect(0, 0, 512, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// glyphs for the runway designators, stand numbers and taxiway letters (white on transparent)
function glyphTex() {
  const chars = '0123456789LRCABGHKPQJT-';
  const c = document.createElement('canvas'); c.width = 64 * chars.length; c.height = 96; const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.font = 'bold 88px "Arial Narrow", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  for (let i = 0; i < chars.length; i++) x.fillText(chars[i], 64 * i + 32, 52, 60);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8;
  return { tex: t, uv: (ch) => { const i = chars.indexOf(ch); return [i / chars.length, (i + 1) / chars.length]; } };
}

// ------------------------------------------------------------------------------------------------------------ the field
export function buildField(opts = {}) {
  const group = new THREE.Group(); group.name = 'airfield';
  const P = pavement();
  const base = opts.base || '';
  const asphalt = loadTex(base + 'assets/city/streets/asphalt_02.jpg');
  const concrete = loadTex(base + 'assets/city/landmarks-tex/concrete_color.jpg');
  const grass = loadTex(base + 'assets/city/streets/leafy_grass.jpg');
  const mats = {
    runway: new THREE.MeshStandardMaterial({ map: asphalt, color: 0x6d6d6b, roughness: 0.92, bumpMap: grooveTex(), bumpScale: 0.6 }),
    taxi: new THREE.MeshStandardMaterial({ map: asphalt, color: 0x83827e, roughness: 0.9 }),
    shoulder: new THREE.MeshStandardMaterial({ map: asphalt, color: 0xa8a49a, roughness: 0.95 }),
    apron: new THREE.MeshStandardMaterial({ map: concrete, color: 0xc9c5bb, roughness: 0.85 }),
    grass: new THREE.MeshStandardMaterial({ map: grass, color: 0x9bb07a, roughness: 1 }),
    paint: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    rubber: new THREE.MeshBasicMaterial({ map: rubberTex(), transparent: true, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
  };
  asphalt.repeat.set(1, 1);
  const out = { group, mats, lights: null, windsocks: [], tris: 0, draws: 0, signs: null };

  // --- grass: the whole district (world box) turned into the field frame, with a little margin
  {
    const corners = DISTRICT.map(([x, z]) => toField(x, z));
    const NG = 120, pos = [], col = [], uv = [], idx = [];
    const lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    const noise = (x, z) => Math.sin(x * 0.0061 + Math.sin(z * 0.0043) * 2.1) * 0.5 + Math.sin(z * 0.0072 - x * 0.0021) * 0.35 + Math.sin((x + z) * 0.019) * 0.15;
    for (let j = 0; j <= NG; j++) for (let i = 0; i <= NG; i++) {
      const p = lerp2(lerp2(corners[0], corners[1], i / NG), lerp2(corners[3], corners[2], i / NG), j / NG);
      pos.push(p[0], Y.grass, p[1]); uv.push(p[0] / 20, p[1] / 20);
      const nz = noise(p[0], p[1]), stripe = Math.abs(p[1]) < 140 || Math.abs(p[1] + 300) < 70 ? (Math.floor(p[1] / 18) % 2 ? 0.06 : -0.04) : 0;
      const dry = Math.max(0, nz) * 0.18;
      col.push(0.86 + nz * 0.1 + stripe + dry * 0.6, 0.95 + nz * 0.07 + stripe, 0.8 + stripe - dry * 0.3);
    }
    for (let j = 0; j < NG; j++) for (let i = 0; i < NG; i++) { const a = j * (NG + 1) + i; idx.push(a, a + NG + 1, a + NG + 2, a, a + NG + 2, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    if (g.attributes.normal.getY(0) < 0) { g.setIndex(idx.map((v, k) => idx[k - (k % 3) + (2 - (k % 3))])); g.computeVertexNormals(); }
    mats.grass.vertexColors = true;
    const m = new THREE.Mesh(g, mats.grass); m.receiveShadow = true; m.name = 'grass'; group.add(m);
  }
  // --- runways, shoulders, blast pads
  const rw = new Flat(), sh = new Flat(), paint = new Flat(), rub = new Flat();
  for (const r of Object.values(RUNWAYS)) {
    const hw = r.width / 2;
    rw.rect(r.s0, r.s1, r.n - hw, r.n + hw, Y.pave, null);
    sh.rect(r.s0 - r.blast, r.s1 + r.blast, r.n - hw - r.shoulder, r.n - hw, Y.pave - 0.005, null);
    sh.rect(r.s0 - r.blast, r.s1 + r.blast, r.n + hw, r.n + hw + r.shoulder, Y.pave - 0.005, null);
    sh.rect(r.s0 - r.blast, r.s0, r.n - hw, r.n + hw, Y.pave - 0.005, null);
    sh.rect(r.s1, r.s1 + r.blast, r.n - hw, r.n + hw, Y.pave - 0.005, null);
    runwayPaint(paint, r, rub);
  }
  {
    const g = rw.geo(); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 8 / 14, uv.getY(i) * 8 / 14);
    const m = new THREE.Mesh(g, mats.runway); m.receiveShadow = true; m.name = 'runways'; group.add(m);
    const ms = new THREE.Mesh(sh.geo(), mats.shoulder); ms.receiveShadow = true; group.add(ms);
    const mr = new THREE.Mesh(rub.geo(), mats.rubber); mr.renderOrder = 1; group.add(mr);
  }
  // --- taxiways: ribbons and fillets, with paved shoulders
  const tx = new Flat(), tsh = new Flat();
  for (const r of P.ribbons) {
    tx.strip(r.pts[0], r.pts[1], r.w, Y.pave - 0.002);
    tsh.strip(r.pts[0], r.pts[1], r.w + (r.w > 20 ? 14 : 6), Y.pave - 0.012);
  }
  for (const f of P.fillets) {
    // the inside of the turn widened: offset the ribbon toward the centre of curvature
    const pts = f.pts.map(p => [p[0], p[1]]);
    const sgn = f.pts.reduce((a, p) => a + p[2], 0) > 0 ? 1 : -1;     // + = right turn: centre on the right
    tx.ribbon(pts, f.w / 2 + (sgn < 0 ? f.widen : 0), f.w / 2 + (sgn > 0 ? f.widen : 0), Y.pave - 0.003);
    tsh.ribbon(pts, f.w / 2 + 7 + (sgn < 0 ? f.widen : 0), f.w / 2 + 7 + (sgn > 0 ? f.widen : 0), Y.pave - 0.013);
  }
  {
    const m = new THREE.Mesh(tx.geo(), mats.taxi); m.receiveShadow = true; m.name = 'taxiways'; group.add(m);
    const ms = new THREE.Mesh(tsh.geo(), mats.shoulder); ms.receiveShadow = true; group.add(ms);
  }
  // --- aprons (and the apron service road), concrete
  const ap = new Flat();
  for (const a of APRONS) ap.rect(a.r[0], a.r[1], a.r[2], a.r[3], Y.pave - 0.001);
  ap.rect(-620, 850, B_N - 34, B_N - 18, Y.pave - 0.001);        // the airside service road behind the taxilane
  {
    const g = ap.geo(); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 8 / 10, uv.getY(i) * 8 / 10);
    const m = new THREE.Mesh(g, mats.apron); m.receiveShadow = true; m.name = 'aprons'; group.add(m);
  }
  // --- taxiway paint: yellow centrelines, edge lines on shoulders, hold-short bars
  for (const r of P.ribbons) {
    if (r.kind === 'taxilane' && (r.name === 'P' || r.name === 'Q' || r.name === 'B' || r.name === 'H')) paint.strip(r.pts[0], r.pts[1], 0.3, Y.paint, YELLOW);
    else paint.strip(r.pts[0], r.pts[1], 0.3, Y.paint, YELLOW);
  }
  for (const f of P.fillets) paint.ribbon(f.pts.map(p => [p[0], p[1]]), 0.15, 0.15, Y.paint + 0.001, YELLOW);
  // edge lines (double) where taxiways meet their shoulders: straight ribbons only
  for (const r of P.ribbons) {
    if (r.kind === 'taxilane') continue;
    const [a, b] = r.pts, dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), nx = -dz / L, nz = dx / L;
    for (const s of [1, -1]) for (const o of [r.w / 2 - 0.25, r.w / 2 - 0.65]) paint.strip([a[0] + nx * o * s, a[1] + nz * o * s], [b[0] + nx * o * s, b[1] + nz * o * s], 0.15, Y.paint, YELLOW);
  }
  // hold-short markings on every connector that meets a runway: 2 solid + 2 dashed, across the taxiway
  const holds = [];
  for (const e of EDGES) {
    if (e.kind === 'runway' || !(e.a.startsWith('R') || e.b.startsWith('R') || e.a.startsWith('GR') || e.b.startsWith('GR'))) continue;
    const rn = e.a.startsWith('R') || e.a.startsWith('GR') ? e.a : e.b, other = rn === e.a ? e.b : e.a;
    const R0 = rn.startsWith('GR') || rn.startsWith('R2') ? RUNWAYS.ga : RUNWAYS.main;
    const pr = NODES[rn], po = NODES[other];
    const dir = [po[0] - pr[0], po[1] - pr[1]], L = Math.hypot(...dir); dir[0] /= L; dir[1] /= L;
    // hold line: where |n - runway n| = holdN along the connector
    const k = Math.abs(dir[1]) > 1e-6 ? (R0.holdN) / Math.abs(dir[1]) : null; if (!k || k > L) continue;
    const c = [pr[0] + dir[0] * k, pr[1] + dir[1] * k], w = taxiWidth(e) + 2, side = [-dir[1], dir[0]];
    for (let i = 0; i < 4; i++) {
      const o = (i - 1.5) * 0.45 + (i >= 2 ? 0.3 : 0), cc = [c[0] + dir[0] * o, c[1] + dir[1] * o];
      if (i < 2) paint.strip([cc[0] - side[0] * w / 2, cc[1] - side[1] * w / 2], [cc[0] + side[0] * w / 2, cc[1] + side[1] * w / 2], 0.3, Y.paint, YELLOW);
      else for (let t = -w / 2; t < w / 2; t += 1.8) paint.strip([cc[0] + side[0] * t, cc[1] + side[1] * t], [cc[0] + side[0] * (t + 0.9), cc[1] + side[1] * (t + 0.9)], 0.3, Y.paint, YELLOW);
    }
    holds.push({ at: c, dir, side, w, rw: R0, name: e.name });
  }
  // stands: lead-in lines (from the lane, curved), stop bars, stand numbers, safety lines
  const glyph = glyphTex(), gly = new Flat();
  for (const st of STANDS) {
    const T = TYPES[st.cls === 'wide' ? 'wide' : st.cls === 'biz' ? 'biz' : st.cls === 'piston' ? 'piston' : st.cls === 'regional' ? 'regional' : 'narrow'];
    const stop = st.stopFor(T), lane = NODES[st.node];
    const flowIn = st.lane === 'B' || st.lane === 'H' ? [lane[0] + (st.s < 0 ? 40 : -40), lane[1]] : [lane[0], lane[1] - 40];
    const r = st.cls === 'piston' ? 6 : st.cls === 'biz' ? 14 : 30;
    const p = new Path([flowIn, lane, stop], [0, r, 0], [3, 4]);
    const pts = []; for (let k = 0; k < p.n; k += 2) pts.push([p.S[k], p.Nn[k]]);
    paint.ribbon(pts.slice(Math.floor(pts.length * 0.15)), 0.15, 0.15, Y.paint + 0.002, YELLOW);
    // stop bar across the lead-in
    const h = [Math.cos(st.hdg), Math.sin(st.hdg)], sd = [-h[1], h[0]];
    paint.strip([stop[0] - sd[0] * 2, stop[1] - sd[1] * 2], [stop[0] + sd[0] * 2, stop[1] + sd[1] * 2], 0.4, Y.paint + 0.002, YELLOW);
    // stand number: painted big on the lead-in, reading from the aircraft as it turns in
    if (st.kind !== 'ga' || st.cls === 'biz') {
      const txt = st.id, cs = st.cls === 'biz' ? 2.2 : 4.2, at = [stop[0] - h[0] * (st.cls === 'biz' ? 12 : 26), stop[1] - h[1] * (st.cls === 'biz' ? 12 : 26)];
      // black box behind
      paint.quad([at[0] - sd[0] * (txt.length * cs * 0.4 + 0.8) - h[0] * cs * 0.8, at[1] - sd[1] * (txt.length * cs * 0.4 + 0.8) - h[1] * cs * 0.8], [at[0] + sd[0] * (txt.length * cs * 0.4 + 0.8) - h[0] * cs * 0.8, at[1] + sd[1] * (txt.length * cs * 0.4 + 0.8) - h[1] * cs * 0.8], [at[0] + sd[0] * (txt.length * cs * 0.4 + 0.8) + h[0] * cs * 0.8, at[1] + sd[1] * (txt.length * cs * 0.4 + 0.8) + h[1] * cs * 0.8], [at[0] - sd[0] * (txt.length * cs * 0.4 + 0.8) + h[0] * cs * 0.8, at[1] - sd[1] * (txt.length * cs * 0.4 + 0.8) + h[1] * cs * 0.8], Y.paint + 0.001, BLACK);
      writeText(gly, glyph, txt, at, h, sd, cs, Y.paint + 0.003);
    }
    // red equipment-restraint line round each contact/remote/cargo stand
    if (st.kind !== 'ga') {
      const span = T.span / 2 + 4, back = T.len + 6;
      const c0 = [stop[0] + h[0] * 6, stop[1] + h[1] * 6];
      const corners = [[c0[0] + sd[0] * span, c0[1] + sd[1] * span], [c0[0] - sd[0] * span, c0[1] - sd[1] * span], [c0[0] - sd[0] * span - h[0] * back, c0[1] - sd[1] * span - h[1] * back], [c0[0] + sd[0] * span - h[0] * back, c0[1] + sd[1] * span - h[1] * back]];
      for (let i = 0; i < 4; i++) { const a = corners[i], b = corners[(i + 1) % 4]; for (let t = 0; t < 1; t += 0.06) paint.strip([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], [a[0] + (b[0] - a[0]) * (t + 0.035), a[1] + (b[1] - a[1]) * (t + 0.035)], 0.25, Y.paint + 0.001, RED); }
    }
  }
  // the service road's lane lines
  for (let s = -620; s < 850; s += 12) paint.strip([s, B_N - 26], [s + 6, B_N - 26], 0.18, Y.paint, WHITE);
  paint.strip([-620, B_N - 33.6], [850, B_N - 33.6], 0.2, Y.paint, WHITE); paint.strip([-620, B_N - 18.4], [850, B_N - 18.4], 0.2, Y.paint, WHITE);
  // runway designators (glyphs)
  for (const r of Object.values(RUNWAYS)) for (const [k, end] of [[0, r.names[0]], [1, r.names[1]]]) {
    const dir = k === 0 ? 1 : -1, thr = r.thr[end];
    const at = [thr + dir * (r === RUNWAYS.main ? 40 : 30), r.n], h = [dir, 0], sd = [0, dir];
    const num = end.replace(/[LRC]/, ''), let_ = end.slice(num.length);
    const cs = r === RUNWAYS.main ? 18 : 12;
    // number nearer the threshold, letter beyond it (FAA): "14" then "R"
    writeText(gly, glyph, num, [at[0] + dir * cs * 0.5, at[1]], h, sd, cs, Y.paint + 0.003, 0.55);
    if (let_) writeText(gly, glyph, let_, [at[0] + dir * (cs * 1.7), at[1]], h, sd, cs, Y.paint + 0.003, 0.55);
  }
  {
    const pm = new THREE.Mesh(paint.geo(), mats.paint); pm.name = 'paint'; pm.receiveShadow = true; group.add(pm);
    const gm = new THREE.Mesh(gly.geo(), new THREE.MeshStandardMaterial({ map: glyph.tex, vertexColors: true, side: THREE.DoubleSide, transparent: true, alphaTest: 0.35, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    gm.name = 'glyphs'; group.add(gm);
  }
  // --- signs, lights, windsocks, fence, ILS, approach structures
  out.signs = buildSigns(group, holds);
  out.lights = buildLights(group, P, holds);
  buildStructures(group, out);
  group.traverse(o => { if (o.isMesh) { out.draws++; out.tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3 * (o.count || 1); } });
  return out;
}
// write a string of glyphs as decals: at = centre, h = the direction the text's "up" points along, sd = left-to-right
function writeText(f, glyph, txt, at, h, sd, size, y, aspect = 0.6) {
  const w = size * aspect, n = txt.length;
  for (let i = 0; i < n; i++) {
    const off = (i - (n - 1) / 2) * w * 1.08;
    const c = [at[0] + sd[0] * off, at[1] + sd[1] * off];
    const [u0, u1] = glyph.uv(txt[i]);
    const a = [c[0] - sd[0] * w / 2 - h[0] * size / 2, c[1] - sd[1] * w / 2 - h[1] * size / 2];
    const b = [c[0] + sd[0] * w / 2 - h[0] * size / 2, c[1] + sd[1] * w / 2 - h[1] * size / 2];
    const cc = [c[0] + sd[0] * w / 2 + h[0] * size / 2, c[1] + sd[1] * w / 2 + h[1] * size / 2];
    const d = [c[0] - sd[0] * w / 2 + h[0] * size / 2, c[1] - sd[1] * w / 2 + h[1] * size / 2];
    f.quad(a, b, cc, d, y, [0.95, 0.95, 0.93], [u0, 0, u1, 0, u1, 1, u0, 1]);
  }
}
// FAA-style runway paint (metres): threshold bars, designators (glyphs elsewhere), centreline dashes, aiming points,
// touchdown-zone bars, edge stripes, displaced-threshold arrows, blast-pad chevrons; rubber in the touchdown zones
function runwayPaint(f, r, rub) {
  const hw = r.width / 2, y = Y.paint, main = r === RUNWAYS.main;
  // edge stripes
  f.rect(r.s0, r.s1, r.n - hw + 0.3, r.n - hw + 1.2, y, WHITE); f.rect(r.s0, r.s1, r.n + hw - 1.2, r.n + hw - 0.3, y, WHITE);
  for (const [k, end] of [[0, r.names[0]], [1, r.names[1]]]) {
    const dir = k === 0 ? 1 : -1, thr = r.thr[end], pav = k === 0 ? r.s0 : r.s1;
    const S = (x) => thr + dir * x;                         // distance past this end's threshold -> s
    // threshold bar (displaced) and piano keys
    const keys = main ? 12 : 8, kw = 1.8, gap = main ? 1.8 : 1.8;
    for (let i = 0; i < keys / 2; i++) for (const sd of [1, -1]) {
      const n0 = r.n + sd * (1.5 + i * (kw + gap)), n1 = n0 + sd * kw;
      f.rect(Math.min(S(6), S(6 + 45)), Math.max(S(6), S(6 + 45)), Math.min(n0, n1), Math.max(n0, n1), y, WHITE);
    }
    if (thr !== pav) {
      f.rect(Math.min(S(0), S(3)), Math.max(S(0), S(3)), r.n - hw + 1.2, r.n + hw - 1.2, y, WHITE);     // threshold bar
      // arrows on the displaced pavement: centreline arrows every 60 m and arrowheads before the bar
      for (let x = -(Math.abs(thr - pav)) + 25; x < -40; x += 60) {
        f.rect(Math.min(S(x), S(x + 36)), Math.max(S(x), S(x + 36)), r.n - 0.45, r.n + 0.45, y, WHITE);
        f.quad([S(x + 36), r.n - 2.2], [S(x + 36), r.n + 2.2], [S(x + 46), r.n + 0.0], [S(x + 46), r.n - 0.0], y, WHITE);
      }
      for (const nn of [-12, -4, 4, 12].filter(v => Math.abs(v) < hw - 3)) f.quad([S(-12), r.n + nn - 2.5], [S(-12), r.n + nn + 2.5], [S(-3), r.n + nn], [S(-3), r.n + nn], y, WHITE);
    }
    // blast pad chevrons (yellow), beyond the pavement end
    for (let x = 8; x < r.blast; x += 15) {
      const s0 = pav - dir * x;
      f.quad([s0, r.n - 0.6], [s0, r.n + 0.6], [s0 - dir * hw * 0.9, r.n + hw - 1], [s0 - dir * hw * 0.9, r.n + hw - 2.5], y, YELLOW);
      f.quad([s0, r.n + 0.6], [s0, r.n - 0.6], [s0 - dir * hw * 0.9, r.n - hw + 1], [s0 - dir * hw * 0.9, r.n - hw + 2.5], y, YELLOW);
    }
    if (!main) continue;
    // touchdown zone bars and aiming points
    const tdz = [[152, 3], [311, 'aim'], [457, 2], [610, 2], [762, 1], [914, 1]];
    for (const [x, nb] of tdz) for (const sd of [1, -1]) {
      if (nb === 'aim') { f.rect(Math.min(S(x), S(x + 45)), Math.max(S(x), S(x + 45)), Math.min(r.n + sd * 6, r.n + sd * 15), Math.max(r.n + sd * 6, r.n + sd * 15), y, WHITE); continue; }
      for (let i = 0; i < nb; i++) { const n0 = r.n + sd * (6 + i * 3.3); f.rect(Math.min(S(x), S(x + 23)), Math.max(S(x), S(x + 23)), Math.min(n0, n0 + sd * 1.8), Math.max(n0, n0 + sd * 1.8), y, WHITE); }
    }
    // rubber deposits: darker streaks over the touchdown zone
    const s0 = S(120), s1 = S(1000);
    rub.quad([Math.min(s0, s1), r.n - hw * 0.8], [Math.max(s0, s1), r.n - hw * 0.8], [Math.max(s0, s1), r.n + hw * 0.8], [Math.min(s0, s1), r.n + hw * 0.8], Y.pave + 0.002, null, dir > 0 ? [0, 0, 1, 0, 1, 1, 0, 1] : [1, 0, 0, 0, 0, 1, 1, 1]);
  }
  // centreline dashes between the designators
  const a = Math.min(r.thr[r.names[0]], r.thr[r.names[1]]) + (main ? 85 : 60), b = Math.max(r.thr[r.names[0]], r.thr[r.names[1]]) - (main ? 85 : 60);
  const dl = main ? 36.6 : 24, gp = main ? 24.4 : 16, cw = main ? 0.9 : 0.45;
  for (let s = a; s + dl < b; s += dl + gp) f.rect(s, s + dl, r.n - cw / 2, r.n + cw / 2, y, WHITE);
}

// ------------------------------------------------------------------------------------------------------------ signs
// Airfield signs on short legs: red mandatory signs at every hold line ("14R-32L"), black location signs with yellow
// letters at junctions, yellow direction signs. Faces drawn in one canvas atlas.
function buildSigns(group, holds) {
  const faces = [];
  const add = (parts) => { faces.push(parts); return faces.length - 1; };
  const items = [];
  for (const h of holds) {
    const rwTxt = h.rw.names.join('-');
    const f = add([{ t: h.name, bg: '#111', fg: '#f2c12e', border: '#f2c12e' }, { t: rwTxt, bg: '#c62020', fg: '#fff', border: '#fff' }]);
    for (const sd of [1, -1]) items.push({ at: [h.at[0] + h.side[0] * sd * (h.w / 2 + 12) + h.dir[0] * 1, h.at[1] + h.side[1] * sd * (h.w / 2 + 12) + h.dir[1] * 1], face: f, yaw: Math.atan2(h.dir[1], h.dir[0]) });
  }
  // location signs where the connectors meet A and B
  for (const e of EDGES) {
    if (!/^(B[1-4]|A[1-9]|K[12]|G[1-4]|H[12])$/.test(e.name)) continue;
    const a = NODES[e.a], b = NODES[e.b];
    if (!e.a.startsWith('A') && !e.a.startsWith('G')) continue;
    const dir = [b[0] - a[0], b[1] - a[1]], L = Math.hypot(...dir); dir[0] /= L; dir[1] /= L;
    const f = add([{ t: 'A', bg: '#111', fg: '#f2c12e', border: '#f2c12e' }, { t: '\u2190 ' + e.name + ' \u2192', bg: '#f2c12e', fg: '#111', border: '#111' }]);
    items.push({ at: [a[0] - dir[0] * 30 + dir[1] * 22, a[1] - dir[1] * 30 - dir[0] * 22], face: f, yaw: Math.atan2(dir[0], -dir[1]) });
  }
  const W = 512, H = 64;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H * Math.max(1, faces.length); const x = cv.getContext('2d');
  faces.forEach((parts, i) => {
    let px = 0; const tw = W / parts.length;
    for (const p of parts) {
      x.fillStyle = p.bg; x.fillRect(px, i * H, tw, H);
      x.strokeStyle = p.border; x.lineWidth = 4; x.strokeRect(px + 6, i * H + 6, tw - 12, H - 12);
      x.fillStyle = p.fg; x.font = 'bold 40px "Arial Narrow", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(p.t, px + tw / 2, i * H + H / 2 + 2, tw - 20);
      px += tw;
    }
  });
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const geos = [];
  for (const it of items) {
    const w = 4.2, h = 1.05, g = new THREE.BoxGeometry(w, h, 0.3);
    const uv = g.attributes.uv, v0 = 1 - (it.face + 1) / faces.length, v1 = 1 - it.face / faces.length;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i), v0 + (v1 - v0) * uv.getY(i));
    g.translate(0, 0.95, 0); g.rotateY(-it.yaw + Math.PI / 2); g.translate(it.at[0], Y.pave, it.at[1]);
    geos.push(g.toNonIndexed());
    const leg = new THREE.BoxGeometry(0.12, 0.45, 0.12); leg.translate(it.at[0], Y.pave + 0.22, it.at[1]);
    const lu = leg.attributes.uv; for (let i = 0; i < lu.count; i++) lu.setXY(i, 0.01, v0 + 0.01);
    geos.push(leg.toNonIndexed());
  }
  if (!geos.length) return null;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, emissive: new THREE.Color(0xffffff), emissiveMap: tex, emissiveIntensity: 0 });
  const m = new THREE.Mesh(mergeGeometries(geos), mat); m.name = 'signs'; m.castShadow = true; group.add(m);
  return { mesh: m, mat, count: items.length };
}

// ------------------------------------------------------------------------------------------------------------ lights
// One Points cloud. Per light: colour A (seen looking along +dir), colour B (seen looking along -dir; null dir = same both
// ways), size, kind (0 steady, 1 approach flasher (phase = its place in the run), 2 PAPI (angle), 3 beacon).
const LIGHT_VS = `
#include <common>
#include <logdepthbuf_pars_vertex>
attribute vec3 colA; attribute vec3 colB; attribute vec3 ldir; attribute float lsize; attribute float kind; attribute float phase;
uniform float uTime; uniform float uNight; uniform float uPix; uniform vec3 uCamLocal;
varying vec3 vCol; varying float vI;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vec3 toCam = uCamLocal - position;
  vec3 col = colA;
  if (dot(ldir, ldir) > 0.0) {
    float d = dot(normalize(vec3(toCam.x, 0.0, toCam.z)), ldir);
    col = d < 0.0 ? colA : colB;                         // looking along +dir (camera behind the light's back) sees A
    if (dot(colB, colB) < 0.001 && d > 0.0) col = vec3(0.0);
  }
  float I = uNight;
  if (kind > 0.5 && kind < 1.5) { float c = fract(uTime * 2.0 - phase); I *= smoothstep(0.0, 0.03, c) * (1.0 - smoothstep(0.03, 0.12, c)) * 3.0; }
  if (kind > 1.5 && kind < 2.5) { float el = atan(toCam.y, length(toCam.xz)) * 57.2958; col = el > phase ? vec3(1.0, 0.97, 0.9) : vec3(1.0, 0.1, 0.05); I = max(I, 0.35); }
  if (kind > 2.5) { float a = fract(uTime * 0.2 + phase); I *= 0.25 + 2.5 * pow(max(0.0, cos(a * 6.2832)), 24.0); col = mod(floor(uTime * 0.4 + phase), 2.0) < 1.0 ? colA : colB; }
  vCol = col; vI = I;
  float dist = -mv.z;
  gl_PointSize = max(uPix * lsize * 420.0 / dist, 2.6 * min(1.0, I * 1.5));
  if (I < 0.01 || dot(col, col) < 0.001) gl_PointSize = 0.0;
  gl_Position = projectionMatrix * mv;
  #include <logdepthbuf_vertex>
}`;
const LIGHT_FS = `
#include <logdepthbuf_pars_fragment>
varying vec3 vCol; varying float vI;
void main() {
  #include <logdepthbuf_fragment>
  vec2 p = gl_PointCoord - 0.5; float r = dot(p, p) * 4.0;
  float a = exp(-r * 3.5) * vI;
  if (a < 0.01) discard;
  gl_FragColor = vec4(vCol * a * 1.6, a);
}`;
export function lightMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uNight: { value: 0 }, uPix: { value: 1 }, uCamLocal: { value: new THREE.Vector3() } },
    vertexShader: LIGHT_VS, fragmentShader: LIGHT_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
}
function buildLights(group, P, holds) {
  const L = { pos: [], a: [], b: [], dir: [], size: [], kind: [], phase: [] };
  const add = (s, y, n, ca, cb, dir, size, kind = 0, phase = 0) => { L.pos.push(s, y, n); L.a.push(...ca); L.b.push(...(cb || ca)); L.dir.push(...(dir || [0, 0, 0])); L.size.push(size); L.kind.push(kind); L.phase.push(phase); };
  const W = [1, 0.95, 0.82], Yl = [1, 0.75, 0.2], R = [1, 0.12, 0.08], G = [0.2, 1, 0.45], B = [0.25, 0.45, 1];
  const yl = Y.pave + 0.35;
  for (const r of Object.values(RUNWAYS)) {
    const hw = r.width / 2 + 1, main = r === RUNWAYS.main;
    // edge lights every 60 m: white, yellow in the last 600 m as seen by an aircraft going that way
    for (let s = r.s0; s <= r.s1 + 1e-6; s += 60) for (const sd of [1, -1]) {
      const toEndPlus = r.s1 - s, toEndMinus = s - r.s0;
      // dir +s: a camera looking along +s (flying toward +s) sees colA
      add(s, yl, r.n + sd * hw, toEndPlus < 600 ? Yl : W, toEndMinus < 600 ? Yl : W, [1, 0, 0], main ? 1.0 : 0.8);
    }
    // centreline every 15 m (main): white, alternating red/white 900..300 m from the end, red in the last 300
    if (main) for (let s = r.s0 + 7.5; s < r.s1; s += 15) {
      const cfor = (toEnd, i) => toEnd < 300 ? R : toEnd < 900 ? (i % 2 ? R : W) : W;
      const i = Math.round((s - r.s0) / 15);
      add(s, Y.pave + 0.05, r.n, cfor(r.s1 - s, i), cfor(s - r.s0, i), [1, 0, 0], 0.6);
    }
    for (const [k, end] of [[0, r.names[0]], [1, r.names[1]]]) {
      const dir = k === 0 ? 1 : -1, thr = r.thr[end], pav = k === 0 ? r.s0 : r.s1;
      // threshold: green toward an arrival, end lights red toward the runway (at the pavement end)
      for (let n = -hw + 1; n <= hw - 1; n += 3) {
        add(thr, Y.pave + 0.3, r.n + n, dir > 0 ? G : [0, 0, 0], dir > 0 ? [0, 0, 0] : G, [1, 0, 0], 0.9);
        add(pav, Y.pave + 0.3, r.n + n, dir > 0 ? [0, 0, 0] : R, dir > 0 ? R : [0, 0, 0], [1, 0, 0], 0.9);
      }
      // touchdown-zone lights (main): bars of 3 each side every 30 m to 900 m
      if (main) for (let x = 30; x <= 900; x += 30) for (const sd of [1, -1]) for (let j = 0; j < 3; j++) add(thr + dir * x, Y.pave + 0.05, r.n + sd * (11 + j * 1.5), W, [0, 0, 0], [dir, 0, 0].map(v => -v), 0.45);
      // approach lights: crossbars every 30 m from the threshold back to the fence (on the displaced pavement and beyond)
      const span = main ? 420 : 210;
      let idx = 0;
      for (let x = 30; x <= span; x += 30) {
        const s = thr - dir * x, nb = main ? 5 : 3;
        for (let j = 0; j < nb; j++) add(s, Y.pave + (Math.abs(s - pav) < 1e-3 || (s - pav) * dir > 0 ? 0.35 : 1.2 + x * 0.006), r.n + (j - (nb - 1) / 2) * 1.0, W, [0, 0, 0], [-dir, 0, 0], 0.8);
        if (x === 300 && main) for (let j = -7; j <= 7; j++) add(s, Y.pave + 1.5, r.n + j * 1.5, W, [0, 0, 0], [-dir, 0, 0], 0.7);
        // the sequenced flasher (the rabbit) runs in toward the threshold
        add(s, Y.pave + 1.8 + x * 0.006, r.n, [1, 1, 1], [0, 0, 0], [-dir, 0, 0], 2.2, 1, 1 - x / span);
        idx++;
      }
      // PAPI: four units on the left of the landing aircraft at the aiming point
      if (main) { const sAim = thr + dir * 300, left = -dir; for (let j = 0; j < 4; j++) add(sAim, Y.pave + 0.6, r.n + left * (hw + 15 + j * 9), W, null, null, 1.6, 2, [2.5, 2.83, 3.17, 3.5][j]); }
      else { const sAim = thr + dir * 150, left = -dir; for (let j = 0; j < 2; j++) add(sAim, Y.pave + 0.6, r.n + left * (hw + 10 + j * 8), W, null, null, 1.3, 2, [3.25, 3.75][j]); }
    }
  }
  // taxiway edge lights (blue) every 30 m along straight taxiways; along fillets every 12 m on the outside
  for (const r of P.ribbons) {
    if (r.kind === 'taxilane') continue;
    const [a, b] = r.pts, d = [b[0] - a[0], b[1] - a[1]], L0 = Math.hypot(...d), u = [d[0] / L0, d[1] / L0], nn = [-u[1], u[0]];
    for (let t = 25; t < L0 - 25; t += 30) for (const sd of [1, -1]) add(a[0] + u[0] * t + nn[0] * sd * (r.w / 2 + 1), yl - 0.1, a[1] + u[1] * t + nn[1] * sd * (r.w / 2 + 1), B, null, null, 0.55);
    // green centreline lights on the high-speed exits
    if (r.kind === 'rapid') for (let t = 0; t < L0; t += 15) add(a[0] + u[0] * t, Y.pave + 0.05, a[1] + u[1] * t, G, null, null, 0.45);
  }
  for (const f of P.fillets) for (let i = 0; i < f.pts.length; i += 6) { const p = f.pts[i], nn = normAt(f.pts, i), sg = f.pts.reduce((a, q) => a + q[2], 0) > 0 ? -1 : 1; add(p[0] + nn[0] * sg * (f.w / 2 + 1), yl - 0.1, p[1] + nn[1] * sg * (f.w / 2 + 1), B, null, null, 0.55); }
  // stop bars at the hold lines (red, toward the runway's approaching traffic)
  for (const h of holds) for (let t = -h.w / 2; t <= h.w / 2; t += 3) add(h.at[0] + h.side[0] * t, Y.pave + 0.25, h.at[1] + h.side[1] * t, R, null, null, 0.6);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(L.pos, 3));
  g.setAttribute('colA', new THREE.Float32BufferAttribute(L.a, 3));
  g.setAttribute('colB', new THREE.Float32BufferAttribute(L.b, 3));
  g.setAttribute('ldir', new THREE.Float32BufferAttribute(L.dir, 3));
  g.setAttribute('lsize', new THREE.Float32BufferAttribute(L.size, 1));
  g.setAttribute('kind', new THREE.Float32BufferAttribute(L.kind, 1));
  g.setAttribute('phase', new THREE.Float32BufferAttribute(L.phase, 1));
  const mat = lightMaterial();
  const pts = new THREE.Points(g, mat); pts.frustumCulled = false; pts.name = 'field-lights'; pts.renderOrder = 5;
  group.add(pts);
  return { points: pts, mat, count: L.size.length };
}

// ------------------------------------------------------------------------------------------------------------ structures
// windsocks, approach-light stands, PAPI boxes, ILS antennas, the perimeter fence with its gates
function buildStructures(group, out) {
  const steel = new THREE.MeshStandardMaterial({ color: 0xd8dadb, roughness: 0.5, metalness: 0.5 });
  const red = new THREE.MeshStandardMaterial({ color: 0xc8402e, roughness: 0.6 });
  const geos = { steel: [], red: [], white: [] };
  // windsocks: one near each touchdown zone of the main runway, one by the GA runway
  const sockTex = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 32; const x = c.getContext('2d'); for (let i = 0; i < 5; i++) { x.fillStyle = i % 2 ? '#f2f2ee' : '#ff6a1a'; x.fillRect(i * 128 / 5, 0, 128 / 5 + 1, 32); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const sockMat = new THREE.MeshStandardMaterial({ map: sockTex, roughness: 0.8, side: THREE.DoubleSide });
  const sockGeo = new THREE.CylinderGeometry(0.45, 0.2, 3.6, 12, 1, true); sockGeo.rotateZ(-Math.PI / 2); sockGeo.translate(1.8, 0, 0);
  const uvs = sockGeo.attributes.uv; for (let i = 0; i < uvs.count; i++) uvs.setXY(i, 1 - uvs.getY(i), uvs.getX(i));
  for (const [s, n] of [[-640, -110], [690, -110], [-120, -390 + 60], [-640, 110]].slice(0, 3)) {
    const pole = new THREE.CylinderGeometry(0.08, 0.1, 6.5, 6); pole.translate(s, Y.pave + 3.25, n); geos.steel.push(pole);
    const ring = new THREE.TorusGeometry(0.45, 0.04, 4, 12); ring.rotateY(Math.PI / 2); ring.translate(s, Y.pave + 6.5, n); geos.steel.push(ring);
    const sock = new THREE.Mesh(sockGeo, sockMat); sock.position.set(s, Y.pave + 6.5, n); sock.castShadow = true; group.add(sock);
    // the orange circle painted round it
    out.windsocks.push(sock);
  }
  // approach light stands (poles carrying the crossbars beyond the pavement)
  for (const r of [RUNWAYS.main]) for (const [k, end] of [[0, r.names[0]], [1, r.names[1]]]) {
    const dir = k === 0 ? 1 : -1, thr = r.thr[end], pav = k === 0 ? r.s0 : r.s1;
    for (let x = 30; x <= 420; x += 30) {
      const s = thr - dir * x; if ((s - pav) * dir > 0) continue;
      const h = 1.2 + x * 0.006;
      const bar = new THREE.BoxGeometry(0.15, 0.15, 5.5); bar.translate(s, Y.pave + h, r.n); geos.red.push(bar);
      const pole = new THREE.CylinderGeometry(0.07, 0.09, h, 5); pole.translate(s, Y.pave + h / 2, r.n); geos.red.push(pole);
    }
    // PAPI boxes
    const sAim = thr + dir * 300, left = -dir;
    for (let j = 0; j < 4; j++) { const b = new THREE.BoxGeometry(1.0, 0.7, 1.2); b.translate(sAim - dir * 0.6, Y.pave + 0.4, r.n + left * (r.width / 2 + 1 + 15 + j * 9)); geos.white.push(b); }
    // localizer array 230 m beyond the far end, glideslope mast beside the touchdown zone
    const far = k === 0 ? r.s1 + 230 : r.s0 - 230;
    for (let j = -7; j <= 7; j++) { const a = new THREE.BoxGeometry(0.3, 2.6, 0.3); a.translate(far, Y.pave + 1.3, r.n + j * 2.6); geos.steel.push(a); }
    const beam = new THREE.BoxGeometry(0.4, 0.3, 40); beam.translate(far, Y.pave + 2.2, r.n); geos.steel.push(beam);
    const shelter = new THREE.BoxGeometry(4, 2.6, 3); shelter.translate(far + dir * 8, Y.pave + 1.3, r.n + 26); geos.white.push(shelter);
    const gs = new THREE.CylinderGeometry(0.25, 0.3, 14, 6); gs.translate(thr + dir * 300, Y.pave + 7, r.n + -dir * 0 + (r.n + 120)); geos.red.push(gs);
  }
  const mk = (list, mat, name) => { if (!list.length) return; const m = new THREE.Mesh(mergeGeometries(list.map(g => g.index ? g.toNonIndexed() : g)), mat); m.castShadow = true; m.receiveShadow = true; m.name = name; group.add(m); };
  mk(geos.steel, steel, 'masts'); mk(geos.red, red, 'approach-stands'); mk(geos.white, new THREE.MeshStandardMaterial({ color: 0xeeeeea, roughness: 0.6 }), 'boxes');
  // perimeter fence: the district boundary 14 m inside, posts every 3 m, chain-link panels (alpha texture), barbed top
  {
    const ring = DISTRICT.map(([x, z]) => toField(x, z));
    const inset = 14, poly = [];
    // inset the (convex, axis-aligned in the world) rectangle toward the field centre
    const cx = ring.reduce((a, p) => a + p[0], 0) / 4, cz = ring.reduce((a, p) => a + p[1], 0) / 4;
    for (const p of ring) { const d = Math.hypot(p[0] - cx, p[1] - cz); poly.push([p[0] + (cx - p[0]) / d * inset * 1.414, p[1] + (cz - p[1]) / d * inset * 1.414]); }
    const c = document.createElement('canvas'); c.width = 64; c.height = 64; const x = c.getContext('2d');
    x.strokeStyle = 'rgba(190,196,200,1)'; x.lineWidth = 2; for (let i = -64; i < 128; i += 10) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 64, 64); x.stroke(); x.beginPath(); x.moveTo(i + 64, 0); x.lineTo(i, 64); x.stroke(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping;
    const pos = [], uv = [], idx = [], postG = [];
    const H = 2.6;
    for (let i = 0; i < 4; i++) {
      const a = poly[i], b = poly[(i + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const base = pos.length / 3;
      pos.push(a[0], Y.grass, a[1], b[0], Y.grass, b[1], b[0], Y.grass + H, b[1], a[0], Y.grass + H, a[1]);
      uv.push(0, 0, L / 1.6, 0, L / 1.6, H / 1.6, 0, H / 1.6); idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
      for (let tt = 0; tt < L; tt += 3) { const p = [a[0] + (b[0] - a[0]) * tt / L, a[1] + (b[1] - a[1]) * tt / L]; const g = new THREE.BoxGeometry(0.08, H + 0.5, 0.08); g.translate(p[0], Y.grass + (H + 0.5) / 2, p[1]); postG.push(g); }
    }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); fg.setIndex(idx); fg.computeVertexNormals();
    const fm = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ map: t, alphaMap: t, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, color: 0xc4c9cc, metalness: 0.6, roughness: 0.5 })); fm.name = 'fence'; group.add(fm);
    const postGeo = new THREE.BoxGeometry(0.08, H + 0.5, 0.08);
    const im = new THREE.InstancedMesh(postGeo, steel, postG.length); const M = new THREE.Matrix4();
    postG.forEach((g, i) => { g.computeBoundingBox(); const c2 = g.boundingBox.getCenter(new THREE.Vector3()); M.makeTranslation(c2.x, c2.y, c2.z); im.setMatrixAt(i, M); });
    im.name = 'fence-posts'; group.add(im);
    out.fence = poly;
  }
}
// wind: the socks point downwind (wind FROM bearing 'fromBrg', in the field frame), droop at low speed, flutter
export function animateWindsocks(socks, fromFieldDir, speed, t) {
  const yaw = Math.atan2(-fromFieldDir[1], -fromFieldDir[0]);      // pointing downwind
  const lift = Math.min(1, speed / 15);
  for (let i = 0; i < socks.length; i++) {
    const s = socks[i];
    s.rotation.set(0, -yaw + Math.sin(t * 1.7 + i) * 0.08 * lift, -(1 - lift) * 1.2 + Math.sin(t * 3.1 + i * 2) * 0.04);
  }
}
