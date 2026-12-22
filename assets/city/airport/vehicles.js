// TAMARIND INTERNATIONAL — ground vehicles and the turnaround: tug, baggage tractor with carts, belt loader, fuel truck,
// catering truck (its box rises to the door), stairs truck and apron bus at the remote stands. Each kind is one
// InstancedMesh with vertex colours; where each one is at time t follows from the visit's on-block and off-block
// times only (deterministic, any order).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TYPES, B_N, Y } from './layout.js';
import { AIRFRAMES } from './aircraft.js';

// a rounded box (bevelled edges) with a colour
function rbox(w, h, d, x, y, z, col, r = 0.08) {
  const s = new THREE.Shape(); const hw = w / 2 - r, hd = d / 2 - r;
  s.moveTo(-hw, -d / 2); s.lineTo(hw, -d / 2); s.quadraticCurveTo(w / 2, -d / 2, w / 2, -hd); s.lineTo(w / 2, hd); s.quadraticCurveTo(w / 2, d / 2, hw, d / 2);
  s.lineTo(-hw, d / 2); s.quadraticCurveTo(-w / 2, d / 2, -w / 2, hd); s.lineTo(-w / 2, -hd); s.quadraticCurveTo(-w / 2, -d / 2, -hw, -d / 2);
  const g = new THREE.ExtrudeGeometry(s, { depth: h - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r * 0.6, bevelSegments: 2, curveSegments: 3 });
  g.rotateX(-Math.PI / 2); g.translate(x, y + r, z);
  return paint(g.toNonIndexed(), col);
}
function wheel(r, w, x, z) { const g = new THREE.CylinderGeometry(r, r, w, 12); g.rotateX(Math.PI / 2); g.translate(x, r, z); return paint(g.toNonIndexed(), 0x1c1c1e); }
function paint(g, hex) { const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; }
const merge = (list) => mergeGeometries(list.map(g => { if (g.attributes.uv) g.deleteAttribute('uv'); return g; }));

export function vehicleGeos() {
  const Yl = 0xf2b51d, Wt = 0xf1f1ee, Gy = 0x6b7177, Dk = 0x2a2f35, Gl = 0x203039, Or = 0xe8734a, Tl = 0x0f5d63;
  const G = {};
  // pushback tug: long, low, yellow, a small cab at one end (front = +x)
  G.tug = merge([rbox(6.2, 1.1, 2.7, 0, 0.35, 0, Yl, 0.15), rbox(1.6, 1.0, 2.2, -1.9, 1.45, 0, Gl, 0.1), rbox(1.8, 0.12, 2.4, -1.9, 2.45, 0, Yl, 0.05), wheel(0.55, 0.5, 2.1, 1.05), wheel(0.55, 0.5, 2.1, -1.05), wheel(0.55, 0.5, -2.1, 1.05), wheel(0.55, 0.5, -2.1, -1.05), rbox(0.6, 0.25, 1.6, 3.3, 0.5, 0, Dk, 0.05)]);
  // baggage tractor with three carts behind (one vehicle: the train)
  const train = [rbox(2.6, 1.0, 1.5, 0, 0.3, 0, Or, 0.12), rbox(1.0, 1.1, 1.3, -0.5, 1.3, 0, Gl, 0.08), wheel(0.33, 0.3, 0.8, 0.65), wheel(0.33, 0.3, 0.8, -0.65), wheel(0.33, 0.3, -0.8, 0.65), wheel(0.33, 0.3, -0.8, -0.65)];
  for (let i = 0; i < 3; i++) { const x = -3.6 - i * 3.4; train.push(rbox(2.8, 0.25, 1.6, x, 0.4, 0, Gy, 0.05), rbox(2.6, 1.1, 1.45, x, 0.68, 0, i % 2 ? 0x31507a : 0x8a5a3c, 0.12), wheel(0.22, 0.2, x + 1, 0.7), wheel(0.22, 0.2, x + 1, -0.7), wheel(0.22, 0.2, x - 1, 0.7), wheel(0.22, 0.2, x - 1, -0.7), rbox(0.8, 0.12, 0.12, x + 1.85, 0.35, 0, Dk, 0.04)); }
  G.train = merge(train);
  // belt loader: a truck with an inclined conveyor rising toward +x
  {
    const belt = new THREE.BoxGeometry(7.5, 0.3, 1.0); belt.rotateZ(0.32); belt.translate(0.6, 1.9, 0);
    G.belt = merge([rbox(5.0, 0.8, 2.0, -0.6, 0.35, 0, Yl, 0.12), rbox(1.3, 1.1, 1.0, -2.4, 1.1, 0.4, Gl, 0.08), paint(belt.toNonIndexed(), Dk), wheel(0.4, 0.3, 1.2, 0.9), wheel(0.4, 0.3, 1.2, -0.9), wheel(0.4, 0.3, -2.2, 0.9), wheel(0.4, 0.3, -2.2, -0.9)]);
  }
  // fuel truck: cab + tank trailer (front +x)
  {
    const tank = new THREE.CylinderGeometry(1.25, 1.25, 7.5, 16); tank.rotateZ(Math.PI / 2); tank.translate(-1.5, 2.0, 0);
    G.fuel = merge([rbox(2.4, 2.4, 2.5, 3.6, 0.7, 0, Wt, 0.2), rbox(0.2, 1.0, 2.2, 4.85, 1.6, 0, Gl, 0.05), paint(tank.toNonIndexed(), Wt), rbox(7.6, 0.25, 2.4, -1.5, 0.7, 0, Tl, 0.05), rbox(7.6, 0.4, 2.62, -1.5, 1.55, 0, Tl, 0.06), wheel(0.5, 0.4, 3.6, 1.1), wheel(0.5, 0.4, 3.6, -1.1), wheel(0.5, 0.4, -3.4, 1.1), wheel(0.5, 0.4, -3.4, -1.1), wheel(0.5, 0.4, -4.6, 1.1), wheel(0.5, 0.4, -4.6, -1.1)]);
  }
  // catering truck chassis (the box is a separate kind so it can rise)
  G.cater = merge([rbox(2.2, 2.2, 2.4, 3.2, 0.6, 0, Wt, 0.18), rbox(0.2, 1.0, 2.1, 4.3, 1.5, 0, Gl, 0.05), rbox(6.0, 0.5, 2.4, -0.8, 0.6, 0, Gy, 0.05), wheel(0.5, 0.4, 3.0, 1.05), wheel(0.5, 0.4, 3.0, -1.05), wheel(0.5, 0.4, -2.8, 1.05), wheel(0.5, 0.4, -2.8, -1.05)]);
  G.caterBox = merge([rbox(5.6, 2.5, 2.4, 0, 0, 0, Wt, 0.12), rbox(5.62, 0.35, 2.42, 0, 2.0, 0, Or, 0.05), rbox(1.2, 0.15, 2.0, 3.2, 0.05, 0, Gy, 0.04)]);
  G.scissor = merge([(() => { const g = new THREE.BoxGeometry(5.0, 1, 0.12); g.translate(0, 0.5, 1.0); return paint(g.toNonIndexed(), Dk); })(), (() => { const g = new THREE.BoxGeometry(5.0, 1, 0.12); g.translate(0, 0.5, -1.0); return paint(g.toNonIndexed(), Dk); })()]);
  // stairs truck: a stair on a small truck, rising toward +x
  {
    const stair = [];
    for (let i = 0; i < 14; i++) { const g = new THREE.BoxGeometry(0.32, 0.08, 1.3); g.translate(-1.8 + i * 0.3, 0.9 + i * 0.2, 0); stair.push(paint(g.toNonIndexed(), Gy)); }
    for (const z of [0.7, -0.7]) { const g = new THREE.BoxGeometry(4.6, 0.08, 0.06); g.rotateZ(0.58); g.translate(0.2, 2.6, z); stair.push(paint(g.toNonIndexed(), Wt)); }
    G.stairs = merge([rbox(5.4, 0.8, 2.0, -0.6, 0.35, 0, Wt, 0.12), rbox(1.6, 1.1, 1.9, -2.5, 1.1, 0, Gl, 0.1), ...stair, rbox(1.4, 0.15, 1.5, 2.6, 3.65, 0, Gy, 0.05), wheel(0.4, 0.3, 1.2, 0.9), wheel(0.4, 0.3, 1.2, -0.9), wheel(0.4, 0.3, -2.4, 0.9), wheel(0.4, 0.3, -2.4, -0.9)]);
  }
  // apron bus: long, low floor, glazed
  G.bus = merge([rbox(13.5, 2.6, 3.0, 0, 0.35, 0, Wt, 0.35), rbox(13.3, 1.3, 3.04, 0, 1.25, 0, Gl, 0.1), rbox(13.52, 0.4, 3.02, 0, 0.55, 0, Tl, 0.08), wheel(0.5, 0.4, 4.5, 1.3), wheel(0.5, 0.4, 4.5, -1.3), wheel(0.5, 0.4, -4.5, 1.3), wheel(0.5, 0.4, -4.5, -1.3)]);
  return G;
}

// ------------------------------------------------------------------------------------------------------------ choreography
const smooth = (x) => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
// a vehicle that drives in from the service road (n = B_N - 26) to a spot, stays, and drives out
function visitPath(out, kind, spot, psiSpot, tIn, tOut, t, roadS, extra = 0) {
  if (t < tIn - 70 || t > tOut + 70) return;
  const road = [roadS, B_N - 26];
  const app = [spot[0] - Math.cos(psiSpot) * 14, spot[1] - Math.sin(psiSpot) * 14];
  let p, h;
  const leg = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  if (t < tIn) {                              // arriving: road -> approach (40 s) -> spot (30 s)
    const u = (t - (tIn - 70)) / 70;
    if (u < 0.57) { const f = smooth(u / 0.57); p = leg(road, app, f); h = Math.atan2(app[1] - road[1], app[0] - road[0]); }
    else { const f = smooth((u - 0.57) / 0.43); p = leg(app, spot, f); h = psiSpot; }
  } else if (t <= tOut) { p = spot; h = psiSpot; }
  else {                                      // leaving: back off and away
    const u = (t - tOut) / 70;
    if (u < 0.43) { const f = smooth(u / 0.43); p = leg(spot, app, f); h = psiSpot; }
    else { const f = smooth((u - 0.43) / 0.57); p = leg(app, road, f); h = Math.atan2(road[1] - app[1], road[0] - app[0]); }
  }
  out.push({ kind, s: p[0], n: p[1], psi: h, y: 0, extra });
}
// what services a parked visit at time t; ms, mn, psi: the aircraft's main gear and heading
export function turnaround(out, v, stand, t, park, onBlock, offBlock) {
  const T = TYPES[v.type], A = AIRFRAMES[v.type];
  if (v.type === 'piston') return;
  const h = [Math.cos(park.psi), Math.sin(park.psi)], r = [-h[1], h[0]];
  const L = (x, z) => [park.s + h[0] * x + r[0] * z, park.n + h[1] * x + r[1] * z];   // aircraft-local -> field
  const A0 = onBlock < 0 ? -3600 : onBlock, D = offBlock;
  const span = D - A0;
  const roadS = stand.s + (stand.s > 0 ? 25 : -25);
  const rz = A.fus.rz, nose = T.mainX;
  const big = v.type === 'narrow' || v.type === 'wide' || v.type === 'regional';
  // belt loader at the forward hold (right side), a baggage train beside it
  if (v.type !== 'biz') {
    const fx = nose - T.len * 0.28;
    visitPath(out, 'belt', L(fx - 1.5, rz + 4.6), park.psi - Math.PI / 2 + 0.35, A0 + 60, D - 420, t, roadS);
    const tr = L(fx + 6, rz + 9.5);
    if (t < A0 + 1000) visitPath(out, 'train', tr, park.psi + Math.PI, A0 + 110, A0 + 900, t, roadS);
    else visitPath(out, 'train', tr, park.psi + Math.PI, D - 1500, D - 420, t, roadS);
    if (v.type === 'wide') visitPath(out, 'belt', L(nose - T.len * 0.68, rz + 4.6), park.psi - Math.PI / 2 + 0.35, A0 + 80, D - 400, t, roadS + 10);
  }
  // fuel truck under the right wing
  const fuelIn = A0 + Math.min(600, span * 0.25), fuelOut = fuelIn + Math.min(900, span * 0.35);
  visitPath(out, 'fuel', L(-2 - (big ? 3 : 0), A.wing.span * 0.22 + 3.5), park.psi + Math.PI, fuelIn, fuelOut, t, roadS);
  // catering at the right front door (box up to the sill)
  if (big && !v.cargo) {
    const cIn = A0 + Math.min(700, span * 0.3), cOut = cIn + Math.min(800, span * 0.3);
    const spot = L(nose - T.door - 0.5, rz + 5.6);
    const lift = Math.max(0, Math.min(1, (t - cIn - 20) / 60, (cOut - 20 - t) / 60)) * (T.doorH + A.fus.hc - A.fus.ry * 0.3 - 3.3);
    visitPath(out, 'cater', spot, park.psi - Math.PI / 2, cIn, cOut, t, roadS, lift);
  }
  // stairs and the bus at the remote stands (no bridge)
  if (stand.kind === 'remote' || stand.kind === 'ga') {
    visitPath(out, 'stairs', L(nose - T.door + 1.6, -(rz + 3.2)), park.psi + Math.PI / 2, A0 + 30, D - 240, t, roadS);
    if (stand.kind === 'remote') {
      visitPath(out, 'bus', L(nose - T.door - 12, -(rz + 16)), park.psi + Math.PI, A0 + 60, A0 + 520, t, roadS - 10);
      visitPath(out, 'bus', L(nose - T.door - 12, -(rz + 16)), park.psi + Math.PI, D - 1500, D - 700, t, roadS - 10);
    }
  }
  // the tug comes to the nose ten minutes before off-block (while pushing, airport.js holds it to the nose gear)
  if (t < D) visitPath(out, 'tug', L(nose + 4.6, 0), park.psi + Math.PI, D - 420, D + 1e6, t, roadS);
}
