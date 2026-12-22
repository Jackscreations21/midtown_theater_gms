// CITY CARS: the car models, made in code (no downloads). Eight types — saloon, hatchback, SUV, pickup, van, taxi, bus,
// delivery lorry — each built as lofted bodies: a lower body swept along the car's length through a superellipse section
// (rounded sides, a flat bonnet with crisp shoulders, plan-rounded nose and tail, its sill cut up round each wheel to make the
// wheel arches), a greenhouse lofted on top (glass sides, body-coloured roof rails and A/C pillars, black B-pillars and a
// black frit line where glass meets paint), lamps, grille, mirrors, plates and wheels (lathed tyres, five-spoke alloys).
//
// ONE material for every car part (MeshStandardMaterial with a small onBeforeCompile): each vertex carries a `part` number
// and each instance a `paint` colour and a `lamp` vec4 (headlights, brake, left indicator, right indicator), so a whole car
// type is one draw call and the lamps light up per car without extra meshes. Parts (keep 0/1/2 adjacent on the body: the
// shader thresholds an interpolated value, so paint→glass passes through a thin black band, which is how real glass is
// edged):
//   0 paint  1 black trim  2 glass  3 chrome/alloy  4 headlamp  5 tail lamp  6 indicator L  7 indicator R  8 taxi sign
//   9 plate  10 tyre  11 cargo box (white)
// Car frame: +x forward, y up, +z the car's RIGHT side, origin on the ground under the middle of the wheelbase... no: under
// the middle of the car's length. Wheels are a separate geometry (one wheel, axle along z, outer face +z) so they can spin
// and steer; the far LOD bakes plain wheels in.
import * as THREE from 'three';

export const PART = { paint: 0, trim: 1, glass: 2, chrome: 3, head: 4, tail: 5, indL: 6, indR: 7, sign: 8, plate: 9, tyre: 10, cargo: 11 };

// --- the types. x positions are fractions of the length from the TAIL (0) to the NOSE (1); heights in metres.
//   low: the lower body's top line (bonnet, belt, boot);  bot: its bottom line (bumpers and sills);  gh: the greenhouse
//   [from, to] with its roof line `roof`; roofPanel: the part of the roof that is painted (outside it, it is glass:
//   the screens); bPillar: x ranges drawn black on the side glass; wheels: x of the axles; plan: plan-rounding exponent.
export const TYPES = {
  saloon: {
    name: 'Saloon', L: 4.85, W: 1.85, H: 1.45, R: 0.335, tw: 0.225, axles: [0.205, 0.792], plan: 6, track: 0.80,
    low: [[0, 0.80], [0.03, 0.93], [0.12, 0.99], [0.24, 1.00], [0.735, 0.985], [0.80, 0.94], [0.93, 0.87], [0.985, 0.77], [1, 0.62]],
    bot: [[0, 0.42], [0.04, 0.30], [0.1, 0.27], [0.9, 0.27], [0.96, 0.29], [1, 0.38]],
    gh: [0.235, 0.735], roof: [[0.235, 0.99], [0.27, 1.15], [0.33, 1.37], [0.41, 1.455], [0.52, 1.465], [0.60, 1.43], [0.665, 1.26], [0.735, 0.975]],
    roofPanel: [0.335, 0.615], bPillar: [[0.468, 0.488]], colours: 'car', mph: 120,
    mass: 1500, power: 140, grip: 1.0, maxSteer: 0.6,
  },
  hatchback: {
    name: 'Hatchback', L: 4.10, W: 1.78, H: 1.48, R: 0.315, tw: 0.205, axles: [0.175, 0.815], plan: 6, track: 0.79,
    low: [[0, 0.86], [0.02, 0.95], [0.08, 0.98], [0.66, 0.97], [0.77, 0.91], [0.92, 0.84], [0.985, 0.74], [1, 0.60]],
    bot: [[0, 0.40], [0.04, 0.30], [0.1, 0.26], [0.9, 0.26], [0.96, 0.29], [1, 0.38]],
    gh: [0.025, 0.665], roof: [[0.025, 0.97], [0.05, 1.30], [0.09, 1.44], [0.2, 1.48], [0.45, 1.48], [0.53, 1.43], [0.6, 1.24], [0.665, 0.965]],
    roofPanel: [0.1, 0.5], bPillar: [[0.40, 0.42]], colours: 'car', mph: 115,
    mass: 1200, power: 95, grip: 1.0, maxSteer: 0.62,
  },
  suv: {
    name: 'SUV', L: 4.75, W: 1.93, H: 1.76, R: 0.375, tw: 0.245, axles: [0.2, 0.795], plan: 7, track: 0.82,
    low: [[0, 0.98], [0.02, 1.10], [0.08, 1.14], [0.69, 1.13], [0.79, 1.08], [0.93, 1.03], [0.985, 0.92], [1, 0.78]],
    bot: [[0, 0.50], [0.04, 0.38], [0.1, 0.36], [0.9, 0.36], [0.96, 0.40], [1, 0.50]],
    gh: [0.03, 0.695], roof: [[0.03, 1.13], [0.05, 1.50], [0.08, 1.70], [0.15, 1.75], [0.55, 1.76], [0.6, 1.70], [0.65, 1.45], [0.695, 1.125]],
    roofPanel: [0.09, 0.59], bPillar: [[0.42, 0.44], [0.2, 0.215]], colours: 'car', mph: 112,
    mass: 2000, power: 190, grip: 0.92, maxSteer: 0.58, roofRails: true,
  },
  pickup: {
    name: 'Pickup', L: 5.6, W: 2.0, H: 1.90, R: 0.40, tw: 0.27, axles: [0.19, 0.80], plan: 9, track: 0.86,
    low: [[0, 1.18], [0.02, 1.22], [0.40, 1.22], [0.74, 1.21], [0.80, 1.17], [0.95, 1.13], [0.99, 1.0], [1, 0.84]],
    bot: [[0, 0.60], [0.03, 0.50], [0.1, 0.46], [0.9, 0.46], [0.96, 0.50], [1, 0.58]],
    gh: [0.42, 0.745], roof: [[0.42, 1.21], [0.425, 1.70], [0.44, 1.88], [0.62, 1.90], [0.66, 1.84], [0.70, 1.55], [0.745, 1.205]],
    roofPanel: [0.44, 0.64], bPillar: [[0.56, 0.575]], colours: 'car', mph: 105,
    mass: 2400, power: 250, grip: 0.9, maxSteer: 0.55, bed: [0.025, 0.415],
  },
  van: {
    name: 'Van', L: 5.3, W: 2.02, H: 2.32, R: 0.36, tw: 0.235, axles: [0.17, 0.74], plan: 10, track: 0.86,
    low: [[0, 2.12], [0.015, 2.27], [0.03, 2.30], [0.69, 2.30], [0.70, 1.15], [0.80, 1.12], [0.92, 1.06], [0.99, 0.88], [1, 0.70]],
    bot: [[0, 0.48], [0.03, 0.40], [0.1, 0.38], [0.9, 0.38], [0.96, 0.41], [1, 0.48]],
    gh: [0.67, 0.83], roof: [[0.67, 2.30], [0.73, 2.30], [0.76, 2.0], [0.80, 1.5], [0.83, 1.11]],
    roofPanel: [0.67, 0.725], bPillar: [], colours: 'fleet', mph: 95,
    mass: 2600, power: 130, grip: 0.85, maxSteer: 0.55,
  },
  taxi: {
    name: 'Taxi', base: 'saloon', paint: [0.98, 0.72, 0.05], sign: true, colours: 'taxi',
  },
  bus: {
    name: 'Bus', L: 12.0, W: 2.55, H: 3.15, R: 0.50, tw: 0.30, axles: [0.22, 0.80], plan: 16, track: 0.84,
    low: [[0, 1.25], [0.01, 1.25], [0.99, 1.18], [1, 1.10]],
    bot: [[0, 0.45], [0.01, 0.36], [0.99, 0.34], [1, 0.42]],
    gh: [0.004, 0.996], roof: [[0.004, 1.25], [0.007, 2.9], [0.015, 3.12], [0.98, 3.15], [0.99, 3.0], [0.996, 1.16]],
    roofPanel: [0.012, 0.985], bPillar: 'bus', colours: 'bus', mph: 62,
    mass: 12000, power: 220, grip: 0.8, maxSteer: 0.6,
  },
  lorry: {
    name: 'Delivery lorry', L: 7.6, W: 2.45, H: 3.45, R: 0.48, tw: 0.30, axles: [0.25, 0.83], plan: 14, track: 0.82,
    // the cab only (x 0.74 … 1): the box is a second body
    low: [[0.735, 1.35], [0.75, 1.40], [0.86, 1.36], [0.97, 1.30], [0.995, 1.10], [1, 0.95]],
    bot: [[0.735, 0.55], [0.75, 0.55], [0.9, 0.52], [0.97, 0.55], [1, 0.62]],
    gh: [0.745, 0.95], roof: [[0.745, 1.40], [0.75, 2.62], [0.76, 2.72], [0.90, 2.72], [0.93, 2.50], [0.95, 1.31]],
    roofPanel: [0.76, 0.905], bPillar: [], colours: 'fleet', mph: 80, cab: [0.735, 1], box: [0, 0.72, 0.62, 3.45],
    mass: 7500, power: 200, grip: 0.8, maxSteer: 0.55,
  },
};
for (const k in TYPES) { const t = TYPES[k]; if (t.base) Object.assign(t, { ...TYPES[t.base], ...t, base: t.base }); t.key = k; }

// paint palettes (linear-ish sRGB values; THREE converts the attribute as given, so these are linear)
const srgb = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };   // Color(hex) is converted to linear
export const PALETTES = {
  car: ['#e8e8e6', '#f2f2ee', '#1a1a1c', '#0d0d0f', '#8a8d91', '#b9bcc0', '#5b5f64', '#7c1018', '#a3171b', '#1c3557', '#24477a',
        '#3f5f7a', '#2f4a35', '#6b5a43', '#c9b48a', '#4a2c2a', '#d06a1c', '#e2c33a', '#6d7c8c', '#2a3a4f'],
  fleet: ['#f2f2ee', '#eeeeea', '#e6e6e0', '#b9bcc0', '#1c3557', '#7c1018', '#2f4a35'],
  taxi: ['#f4b20d'],
  bus: ['#f2f2ee', '#1f4e8c', '#c0392b', '#2e7d4f'],
};
export const paletteRGB = {};
for (const k in PALETTES) paletteRGB[k] = PALETTES[k].map(srgb);

// ---- small maths
function interp(keys, x) {   // piecewise-smooth (monotone cubic Hermite) through [x, y] keys
  if (x <= keys[0][0]) return keys[0][1];
  const n = keys.length;
  if (x >= keys[n - 1][0]) return keys[n - 1][1];
  let i = 0; while (keys[i + 1][0] < x) i++;
  const [x0, y0] = keys[i], [x1, y1] = keys[i + 1], h = x1 - x0, t = (x - x0) / h;
  const sl = j => { if (j <= 0 || j >= n - 1) return 0; const a = (keys[j][1] - keys[j - 1][1]) / (keys[j][0] - keys[j - 1][0]), b = (keys[j + 1][1] - keys[j][1]) / (keys[j + 1][0] - keys[j][0]); return a * b <= 0 ? 0 : 2 / (1 / a + 1 / b); };
  const m0 = sl(i) * h, m1 = sl(i + 1) * h, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * m1;
}
const se = (c, n) => Math.sign(c) * Math.pow(Math.abs(c), 2 / n);

// A growing mesh: positions, normals (computed), part, colour (ambient occlusion-ish), indices.
class Mesh {
  constructor() { this.p = []; this.part = []; this.ao = []; this.idx = []; }
  v(x, y, z, part, ao = 1) { this.p.push(x, y, z); this.part.push(part); this.ao.push(ao); return this.p.length / 3 - 1; }
  tri(a, b, c) { this.idx.push(a, b, c); }
  quad(a, b, c, d) { this.idx.push(a, b, c, a, c, d); }
  // a grid of rows (stations) × cols (section points), each a [x, y, z, part, ao]; closed: wrap columns
  grid(rows, closed, flip = false) {
    const base = this.p.length / 3, nc = rows[0].length;
    for (const r of rows) for (const q of r) this.v(q[0], q[1], q[2], q[3], q[4] ?? 1);
    const cols = closed ? nc : nc - 1;
    for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j < cols; j++) {
      const a = base + i * nc + j, b = base + i * nc + (j + 1) % nc, c = base + (i + 1) * nc + (j + 1) % nc, d = base + (i + 1) * nc + j;
      if (flip) this.quad(a, d, c, b); else this.quad(a, b, c, d);
    }
    return base;
  }
  cap(row, flip) {   // a fan over one ring (convex enough)
    let cx = 0, cy = 0, cz = 0; for (const q of row) { cx += q[0]; cy += q[1]; cz += q[2]; }
    const c = this.v(cx / row.length, cy / row.length, cz / row.length, row[0][3], 0.7), base = this.p.length / 3;
    for (const q of row) this.v(q[0], q[1], q[2], q[3], 0.7);
    for (let j = 0; j < row.length; j++) { const a = base + j, b = base + (j + 1) % row.length; if (flip) this.tri(c, b, a); else this.tri(c, a, b); }
  }
  add(geo, part, mat4, ao = 1) {   // append a three geometry, transformed, as one part
    const g = geo.index ? geo.toNonIndexed() : geo, pos = g.attributes.position, v = new THREE.Vector3(), base = this.p.length / 3;
    for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); if (mat4) v.applyMatrix4(mat4); this.v(v.x, v.y, v.z, part, ao); }
    for (let i = 0; i < pos.count; i += 3) this.tri(base + i, base + i + 1, base + i + 2);
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('part', new THREE.Float32BufferAttribute(this.part, 1));
    const col = []; for (const a of this.ao) col.push(a, a, a);
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(this.idx);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  }
}
const M4 = () => new THREE.Matrix4();
function trs(x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  return M4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz));
}

// the plan: half width at x (0..1) — a superellipse in plan, so the nose and tail are rounded rectangles
function halfW(t, xf) { const u = Math.abs(2 * xf - 1); return t.W / 2 * Math.pow(Math.max(0, 1 - Math.pow(u, t.plan)), 1 / t.plan); }
// where the body's surface is at a given half-width z, toward one end (end = 1 nose, 0 tail): its x fraction
function endX(t, z, end) { const u = Math.pow(Math.max(0, 1 - Math.pow(Math.min(0.999, z / (t.W / 2)), t.plan)), 1 / t.plan); return end ? (1 + u) / 2 : (1 - u) / 2; }

// ---- the lower body
function lowerBody(m, t, x0, x1, nSt, nSec, lowKeys, botKeys, opts = {}) {
  const L = t.L, rows = [], archR = t.R * 1.17, archY = t.R;
  const stations = [];
  // stations bunched at the ends (where the plan rounds) and around the arches
  for (let i = 0; i <= nSt; i++) { const u = i / nSt; stations.push(x0 + (x1 - x0) * (0.5 - 0.5 * Math.cos(Math.PI * u))); }
  const ak = opts.archK ?? 6; if (!opts.noArches) for (const a of t.axles) for (let k = -ak; k <= ak; k++) { const xf = a + k / ak * archR / L; if (xf > x0 && xf < x1) stations.push(xf); }
  stations.sort((a, b) => a - b);
  const st = stations.filter((s, i) => i === 0 || s - stations[i - 1] > 1e-4);
  for (const xf of st) {
    const hwFull = opts.plan ? opts.plan(xf) : halfW(t, xf), hw = Math.max(hwFull, 0.004);
    let top = interp(lowKeys, xf), bot = interp(botKeys, xf); const sill = bot;
    if (!opts.noArches) for (const a of t.axles) { const dx = (xf - a) * L; if (Math.abs(dx) < archR) bot = Math.max(bot, archY + Math.sqrt(archR * archR - dx * dx)); }
    bot = Math.min(bot, top - 0.04);
    const yc = (top + bot) / 2, hh = (top - bot) / 2, row = [];
    for (let j = 0; j < nSec; j++) {
      const th = j / nSec * Math.PI * 2, c = Math.cos(th), s = Math.sin(th);
      const n = s >= 0 ? (opts.nTop || 9) : 4;
      let z = hw * se(c, n), y = yc + hh * se(s, n);
      // a soft character line along the flank: a slight bulge at 60 % of the height
      const k = (y - bot) / Math.max(0.01, top - bot);
      z *= 1 + 0.025 * Math.exp(-Math.pow((k - 0.62) / 0.18, 2)) - 0.03 * Math.pow(Math.max(0, k - 0.85) / 0.15, 2);
      let part = opts.part ?? PART.paint, ao = 1;
      if (s < -0.2) { ao = 0.35; }                                   // the underside
      if (opts.part == null && !opts.noClad && y < sill + 0.10 && (xf < 0.06 || xf > 0.94 || Math.abs(z) > hw * 0.8)) part = PART.trim;   // sills and the lower bumpers
      row.push([(xf - 0.5) * L, y, z, part, ao]);
    }
    rows.push(row);
  }
  m.grid(rows, true, true);
  m.cap(rows[0], false); m.cap(rows[rows.length - 1], true);
}

// ---- the greenhouse: glass, pillars, roof
function greenhouse(m, t, nSt, detail) {
  const L = t.L, [g0, g1] = t.gh, rows = [];
  for (let i = 0; i <= nSt; i++) {
    const xf = g0 + (g1 - g0) * i / nSt, hw = halfW(t, xf);
    const yb = interp(t.low, xf) - 0.03, yt = Math.max(yb + 0.002, interp(t.roof, xf));
    const hwb = hw * (t.key === 'bus' || t.key === 'lorry' || t.key === 'van' ? 0.97 : 0.90), hwt = hw * (t.key === 'bus' || t.key === 'lorry' ? 0.95 : t.key === 'van' ? 0.93 : 0.74);
    const inRoof = xf >= t.roofPanel[0] && xf <= t.roofPanel[1];
    let pillar = false;
    if (t.bPillar === 'bus') { const xm = (xf - g0) * L; pillar = (xm % 1.45) < 0.12 || (xf > 0.86 && xf < 0.875); }
    else for (const [a, b] of t.bPillar) if (xf >= a && xf <= b) pillar = true;
    const h = yt - yb, r = Math.min(0.09, h * 0.4), row = [];
    const side = pillar ? PART.trim : PART.glass;
    // left side bottom → top, roof arc, right side top → bottom (z negative is the left)
    const pts = [];
    pts.push([-hwb, yb, PART.trim]);
    pts.push([-(hwb - (hwb - hwt) * 0.03), yb + h * 0.03, side]);
    const nS = detail ? 3 : 1; for (let k = 1; k <= nS; k++) { const f = 0.03 + 0.97 * k / (nS + 1); pts.push([-(hwb - (hwb - hwt) * f), yb + (h - r) * f, side]); }
    // the corner (roof rail and, at the screens, the A and C pillars): paint
    const nArc = detail ? 6 : 2;
    for (let k = 0; k <= nArc; k++) {
      const a = Math.PI - k / nArc * Math.PI / 2, cx = -(hwt - r), cy = yt - r;
      pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a), (detail ? k <= 2 : k <= 1) ? PART.paint : (inRoof ? PART.paint : PART.glass)]);
    }
    const nR = detail ? 4 : 2; for (let k = 1; k < nR; k++) { const z = -(hwt - r) + 2 * (hwt - r) * k / nR; pts.push([z, yt + (t.key === 'bus' ? 0 : 0.012 * Math.sin(Math.PI * k / nR)), inRoof ? PART.paint : PART.glass]); }
    for (let k = 0; k <= nArc; k++) {
      const a = Math.PI / 2 - k / nArc * Math.PI / 2, cx = hwt - r, cy = yt - r;
      pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a), (detail ? k >= nArc - 2 : k >= nArc - 1) ? PART.paint : (inRoof ? PART.paint : PART.glass)]);
    }
    for (let k = nS; k >= 1; k--) { const f = 0.03 + 0.97 * k / (nS + 1); pts.push([hwb - (hwb - hwt) * f, yb + (h - r) * f, side]); }
    pts.push([hwb - (hwb - hwt) * 0.03, yb + h * 0.03, side]);
    pts.push([hwb, yb, PART.trim]);
    for (const [z, y, part] of pts) row.push([(xf - 0.5) * L, y, z, part, 1]);
    rows.push(row);
  }
  // the screens at the very ends of the greenhouse are where its height runs out: close it with the bottom line
  m.grid(rows, false, false);
}

const lampGeo = (detail, a, b) => detail ? new THREE.SphereGeometry(1, a, b) : new THREE.BoxGeometry(1.6, 1.6, 1.6);
function roundedBox(w, h, d, r, seg = 3) {   // a rounded box geometry (for lamps, grille, cargo box)
  const g = new THREE.BoxGeometry(w, h, d, seg * 2, seg * 2, seg * 2), p = g.attributes.position, v = new THREE.Vector3();
  const hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const c = new THREE.Vector3(Math.max(-hx, Math.min(hx, v.x)), Math.max(-hy, Math.min(hy, v.y)), Math.max(-hz, Math.min(hz, v.z)));
    const dlt = v.clone().sub(c); if (dlt.lengthSq() > 1e-12) dlt.setLength(r);
    p.setXYZ(i, c.x + dlt.x, c.y + dlt.y, c.z + dlt.z);
  }
  return g;
}

// ---- the wheel (one, centred, axle along z, outer face toward +z)
export function wheelGeometry(t, detail = 1) {
  const m = new Mesh(), R = t.R, w = t.tw, seg = detail ? 28 : 10;
  // the tyre: a lathed profile (radius, axle position), rounded shoulders
  const prof = [], ri = R * 0.64;
  const sh = Math.min(0.06, w * 0.28);
  prof.push([ri, -w / 2]);
  for (let k = 0; k <= 4; k++) { const a = -Math.PI / 2 + k / 4 * Math.PI / 2; prof.push([R - sh + sh * Math.cos(a) , -w / 2 + sh + sh * Math.sin(a)]); }
  for (let k = 0; k <= 4; k++) { const a = k / 4 * Math.PI / 2; prof.push([R - sh + sh * Math.cos(a), w / 2 - sh + sh * Math.sin(a)]); }
  prof.push([ri, w / 2]);
  const lathe = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), seg);
  m.add(lathe, PART.tyre, trs(0, 0, 0, Math.PI / 2, 0, 0));
  // the rim: a dished alloy face, a hub, five spokes, the dark barrel behind
  const face = w / 2 - 0.02;
  m.add(new THREE.CylinderGeometry(ri, ri, 0.01, seg, 1), PART.trim, trs(0, 0, face - 0.08, Math.PI / 2, 0, 0), 0.5);
  m.add(new THREE.TorusGeometry(ri - 0.012, 0.016, 6, seg), PART.chrome, trs(0, 0, face - 0.005));
  m.add(new THREE.CylinderGeometry(R * 0.17, R * 0.2, 0.05, 12, 1), PART.chrome, trs(0, 0, face - 0.02, Math.PI / 2, 0, 0));
  if (detail) for (let k = 0; k < 5; k++) {
    const a = k / 5 * Math.PI * 2, rr = (ri + R * 0.17) / 2;
    m.add(roundedBox(ri - R * 0.16, 0.055, 0.035, 0.012, 1), PART.chrome, trs(Math.cos(a) * rr, Math.sin(a) * rr, face - 0.03, 0, 0, a));
    m.add(roundedBox(ri - R * 0.16, 0.03, 0.02, 0.008, 1), PART.chrome, trs(Math.cos(a + 0.32) * rr, Math.sin(a + 0.32) * rr, face - 0.04, 0, 0, a + 0.32));
  }
  return m.build();
}

// ---- a whole car body (everything but the wheels when detail = 1; with baked wheels when detail = 0)
export function bodyGeometry(t, detail = 1) {
  const m = new Mesh(), L = t.L, W = t.W, nSt = detail ? 56 : 10, nSec = detail ? 32 : 8;
  if (t.box) {   // the lorry: the cab is the main loft, the box behind it its own rounded loft
    const [bx0, bx1, by0, by1] = t.box;
    lowerBody(m, t, t.cab[0], t.cab[1], Math.round(nSt * 0.5), nSec, t.low, t.bot, { archK: detail ? 6 : 1, plan: xf => t.W / 2 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs((xf - 0.8675) / 0.1325), 8)), 1 / 8) });
    const boxW = W * 1.0;
    m.add(roundedBox((bx1 - bx0) * L, by1 - by0, boxW, 0.07, detail ? 2 : 1), PART.cargo, trs(((bx0 + bx1) / 2 - 0.5) * L, (by0 + by1) / 2, 0));
    // the chassis rails under the box, the rear doors' seams and a step bumper
    m.add(new THREE.BoxGeometry((bx1 - bx0) * L, 0.22, W * 0.7), PART.trim, trs(((bx0 + bx1) / 2 - 0.5) * L, by0 - 0.1, 0), 0.5);
    m.add(new THREE.BoxGeometry(0.04, by1 - by0 - 0.2, 0.025), PART.trim, trs(-0.5 * L - 0.005, (by0 + by1) / 2, 0));
    m.add(roundedBox(0.18, 0.16, W * 0.96, 0.03, 1), PART.trim, trs(-0.5 * L + 0.05, 0.62, 0));
    // wheel-arch skirts on the box
    for (const a of [t.axles[0]]) m.add(new THREE.BoxGeometry(t.R * 2.6, 0.06, W * 0.98), PART.trim, trs((a - 0.5) * L, t.R * 2.2, 0));
  } else {
    lowerBody(m, t, 0, 1, nSt, nSec, t.low, t.bot, { archK: detail ? 6 : 1 });
  }
  greenhouse(m, t, detail ? 34 : 6, detail);
  // the arch liners: dark blocks between the wheels so you cannot see through the arches
  for (const a of t.axles) m.add(new THREE.BoxGeometry(t.R * 2.3, t.R * 0.9, W - 2 * t.tw - 0.12), PART.trim, trs((a - 0.5) * L, t.R * 1.35, 0), 0.15);
  if (detail === 0) for (const a of t.axles) for (const s of [-1, 1]) {   // baked wheels for the far LOD
    m.add(new THREE.CylinderGeometry(t.R, t.R, t.tw, 8, 1, true), PART.tyre, trs((a - 0.5) * L, t.R, s * (W / 2 - t.tw / 2 - 0.02), Math.PI / 2, 0, 0));
    m.add(new THREE.CircleGeometry(t.R * 0.62, 8).rotateX(-Math.PI / 2), PART.chrome, trs((a - 0.5) * L, t.R, s * (W / 2 - 0.02), Math.PI / 2, 0, 0));
  }
  // the lamps: shaped to sit in the corners where the plan rounds
  const frontY = interp(t.low, 0.99) - 0.13, rearY = interp(t.low, 0.01) - 0.12;
  const isTall = t.key === 'bus' || t.key === 'lorry' || t.key === 'van';
  const hz = isTall ? W / 2 - 0.28 : W / 2 - 0.26;
  for (const s of [-1, 1]) {
    // headlamp
    const fx = (endX(t, hz, 1) - 0.5) * L - 0.045, hy = t.key === 'bus' ? 0.75 : t.key === 'lorry' ? 0.85 : frontY;
    const ry = s * (isTall ? 0 : 0.35);
    m.add(lampGeo(detail, 14, 8), PART.head, trs(fx - 0.015, hy, s * hz, 0, ry, 0, 0.05, isTall ? 0.09 : 0.055, isTall ? 0.16 : 0.25));
    // indicator beside it (outboard)
    const iz = hz + (isTall ? 0.12 : 0.17), ix = (endX(t, Math.min(iz, W / 2 - 0.02), 1) - 0.5) * L - 0.025;
    m.add(lampGeo(detail, 8, 6), s < 0 ? PART.indL : PART.indR, trs(ix, hy - 0.01, s * Math.min(iz, W / 2 - 0.03), 0, ry * 1.6, 0, 0.04, 0.035, 0.06));
    // tail lamp
    const tz = W / 2 - (isTall ? 0.16 : 0.24), tx = (endX(t, tz, 0) - 0.5) * L + 0.05;
    const ty = t.key === 'bus' || t.key === 'lorry' ? 0.9 : t.key === 'van' ? 1.2 : rearY;
    m.add(lampGeo(detail, 12, 8), PART.tail, trs(tx, ty, s * tz, 0, -s * (isTall ? 0 : 0.5), 0, 0.06, isTall ? 0.22 : 0.075, isTall ? 0.09 : 0.2));
    // rear indicator just under it
    m.add(lampGeo(detail, 8, 6), s < 0 ? PART.indL : PART.indR, trs(tx + 0.005, ty - (isTall ? 0.27 : 0.09), s * tz, 0, 0, 0, 0.04, 0.03, 0.07));
    // wing mirror
    if (detail && t.key !== 'bus') {
      const mx = (t.gh[1] - 0.5) * L - (isTall ? 0.1 : 0.35), my = interp(t.low, t.gh[1] - 0.05) + 0.12;
      m.add(roundedBox(0.1, 0.12, 0.2, 0.035, 2), PART.paint, trs(mx, my, s * (halfW(t, t.gh[1] - 0.06) + 0.1), 0, 0, 0));
      m.add(new THREE.BoxGeometry(0.06, 0.03, 0.12), PART.trim, trs(mx, my - 0.06, s * (halfW(t, t.gh[1] - 0.06) + 0.02)));
    }
    if (detail && t.key === 'bus') { // the bus's mirrors on arms
      m.add(new THREE.BoxGeometry(0.06, 0.04, 0.28), PART.trim, trs(L / 2 - 0.1, 2.2, s * (W / 2 + 0.12)));
      m.add(roundedBox(0.08, 0.35, 0.16, 0.03, 1), PART.trim, trs(L / 2 - 0.05, 2.0, s * (W / 2 + 0.26)));
    }
  }
  // grille, plates
  const nose = (endX(t, 0.05, 1) - 0.5) * L, tail = (endX(t, 0.05, 0) - 0.5) * L;
  const gy = t.key === 'bus' ? 0.6 : t.key === 'lorry' ? 0.85 : frontY - 0.04;
  const gw = isTall ? W * 0.5 : W * 0.38;
  m.add(roundedBox(0.06, t.key === 'pickup' || t.key === 'lorry' ? 0.3 : 0.14, gw, 0.025, detail ? 2 : 1), PART.trim, trs(nose - 0.02, gy, 0), 0.6);
  if (t.key !== 'bus') m.add(new THREE.BoxGeometry(0.02, 0.11, 0.52), PART.plate, trs(nose + 0.005, gy - 0.2, 0));
  m.add(new THREE.BoxGeometry(0.02, 0.11, 0.52), PART.plate, trs(tail - 0.005, t.key === 'lorry' ? 0.75 : t.key === 'bus' ? 0.7 : rearY - 0.18, 0));
  if (t.bed) {   // the pickup's open bed: a dark floor inset in the top of the rear body, and the tailgate's top rail
    const [b0, b1] = t.bed, top = interp(t.low, 0.2);
    m.add(new THREE.BoxGeometry((b1 - b0) * L, 0.02, W - 0.2), PART.trim, trs(((b0 + b1) / 2 - 0.5) * L, top + 0.004, 0), 0.4);
    m.add(new THREE.BoxGeometry(0.06, 0.02, W - 0.2), PART.chrome, trs((b0 - 0.5) * L + 0.03, top + 0.01, 0));
  }
  if (t.roofRails && detail) for (const s of [-1, 1]) m.add(roundedBox((t.roofPanel[1] - t.roofPanel[0]) * L, 0.04, 0.04, 0.015, 1), PART.chrome, trs(((t.roofPanel[0] + t.roofPanel[1]) / 2 - 0.5) * L, t.H + 0.02, s * (halfW(t, 0.4) * 0.62)));
  if (t.sign) {   // the taxi's roof sign
    m.add(roundedBox(0.28, 0.2, 0.9, 0.05, detail ? 2 : 1), PART.sign, trs(((t.roofPanel[0] + t.roofPanel[1]) / 2 - 0.5) * L, t.H + 0.1, 0));
  }
  if (t.key === 'bus' && detail) {   // the destination blind and a door outline on the right side
    m.add(new THREE.BoxGeometry(0.02, 0.22, W * 0.7), PART.sign, trs(L / 2 - 0.02, 2.88, 0));
    m.add(new THREE.BoxGeometry(1.1, 2.0, 0.02), PART.trim, trs(L / 2 - 1.2, 1.35, W / 2 + 0.005));
    m.add(new THREE.BoxGeometry(1.1, 2.0, 0.02), PART.trim, trs(-0.5, 1.35, W / 2 + 0.005));
  }
  // door shut-lines on the cars (thin dark strips; at a distance they read as panels, not a single blob)
  if (detail && !isTall) for (const s of [-1, 1]) for (const xs of (t.key === 'hatchback' || t.key === 'pickup') ? [t.bPillar[0][0] + 0.01] : [t.bPillar[0][0] + 0.01, t.gh[0] + 0.03]) {
    const xf = xs, z = halfW(t, xf), top = interp(t.low, xf) - 0.05, bot = interp(t.bot, xf) + 0.12;
    m.add(new THREE.BoxGeometry(0.012, top - bot, 0.01), PART.trim, trs((xf - 0.5) * L, (top + bot) / 2, s * (z * 1.018 + 0.004)), 0.5);
  }
  return m.build();
}

// ---- the one material
export function carMaterial(envMap) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.2, envMap: envMap || null, envMapIntensity: 1.0 });
  mat.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float part;\nattribute vec3 paint;\nattribute vec4 lamp;\nvarying float vPart;\nvarying vec3 vPaint;\nvarying vec4 vLamp;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPart = part; vPaint = paint; vLamp = lamp;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vPart;\nvarying vec3 vPaint;\nvarying vec4 vLamp;\nvec3 cEmis; float cRough; float cMetal;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float pp = vPart; vec3 pc; cEmis = vec3(0.0);
        if (pp < 0.5) { pc = vPaint; cRough = 0.24; cMetal = 0.45; }
        else if (pp < 1.5) { pc = vec3(0.022); cRough = 0.65; cMetal = 0.0; }
        else if (pp < 2.5) { pc = vec3(0.03, 0.04, 0.05); cRough = 0.03; cMetal = 0.9; }
        else if (pp < 3.5) { pc = vec3(0.62, 0.63, 0.65); cRough = 0.22; cMetal = 1.0; }
        else if (pp < 4.5) { pc = vec3(0.7, 0.72, 0.75); cRough = 0.08; cMetal = 0.6; cEmis = vec3(1.0, 0.93, 0.78) * (vLamp.x * 6.0); }
        else if (pp < 5.5) { pc = vec3(0.32, 0.01, 0.01); cRough = 0.15; cMetal = 0.2; cEmis = vec3(1.0, 0.03, 0.02) * (vLamp.x * 1.2 + vLamp.y * 5.0); }
        else if (pp < 6.5) { pc = vec3(0.45, 0.22, 0.02); cRough = 0.2; cMetal = 0.2; cEmis = vec3(1.0, 0.42, 0.0) * (vLamp.z * 5.0); }
        else if (pp < 7.5) { pc = vec3(0.45, 0.22, 0.02); cRough = 0.2; cMetal = 0.2; cEmis = vec3(1.0, 0.42, 0.0) * (vLamp.w * 5.0); }
        else if (pp < 8.5) { pc = vec3(0.9, 0.85, 0.6); cRough = 0.4; cMetal = 0.0; cEmis = vec3(1.0, 0.8, 0.35) * (0.15 + vLamp.x * 2.5); }
        else if (pp < 9.5) { pc = vec3(0.8); cRough = 0.5; cMetal = 0.0; }
        else if (pp < 10.5) { pc = vec3(0.018); cRough = 0.9; cMetal = 0.0; }
        else { pc = vec3(0.82, 0.82, 0.8); cRough = 0.55; cMetal = 0.0; }
        diffuseColor.rgb = pc * vColor;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = cRough;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = cMetal;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += cEmis;');
  };
  mat.customProgramCacheKey = () => 'city-car-v1';
  return mat;
}

// give a geometry the per-instance attributes the material needs (paint, lamp), sized for `count` instances
export function instanceAttrs(geo, count) {
  const paint = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3); paint.setUsage(THREE.DynamicDrawUsage);
  const lamp = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4); lamp.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('paint', paint); geo.setAttribute('lamp', lamp);
  return { paint, lamp };
}

export const TYPE_KEYS = Object.keys(TYPES);
