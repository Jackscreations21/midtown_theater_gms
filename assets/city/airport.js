// TAMARIND INTERNATIONAL AIRPORT (2026-12-22): the city's airport, outside: the airfield, the buildings, the aircraft and
// the day's flights. Not loaded by midtown.html yet; previewed by city-airport.html. Docs: docs/city-airport.md.
//
//   import { buildAirport } from './assets/city/airport.js';
//   const ap = buildAirport(mapData, { seed: 1, wind: 'auto' });   // mapData: assets/city/city-map.json (optional)
//   scene.add(ap.group);                                            // world metres, north is -z, already placed
//   ap.setTime(new Date());   ap.update(dt, camera);   ap.timetable();   ap.onArrival(fn);   ap.dispose();
//
// The day is simulated once, ahead (assets/city/airport/ops.js), from the seed, the date and the wind; update() only
// looks up where everything is at the clock's time, so time can jump either way and the far (statistical) and near
// (animated) views read the same record. No per-frame allocation in update().
import * as THREE from 'three';
import { C, ALPHA, Y, TYPES, STANDS, STAND_BY_ID, RUNWAYS, PLAN, B_N, toWorld, toField, inDistrict, DISTRICT } from './airport/layout.js';
import { buildOps, pose, newPose, timetable as ttRows, standsAt, clock12, DAY, AUTO_WIND, checkOps, hashOps, reachability, CITIES, AIRLINES, FLEET } from './airport/ops.js';
import { buildType, buildMid, buildFar, makeAtlas, makeMaterial, AIRFRAMES, SLOTS } from './airport/aircraft.js';
import { buildField, lightMaterial, animateWindsocks } from './airport/field.js';
import * as BLD from './airport/buildings.js';
import { vehicleGeos, turnaround } from './airport/vehicles.js';
import { AirportSound } from './airport/sound.js';

export { clock12, CITIES, AIRLINES, FLEET, TYPES, STANDS };
const DEG = Math.PI / 180;
export const LOD = { near: 480, mid: 3600, far: 26000, statistical: 9000 };
export const BUDGET = { trisNear: 2400000, draws: 420 };
const NEAR_CAP = 14, MID_CAP = 40, FAR_CAP = 60;

// sun height (0..1 day factor) for a December day at the city's latitude: dawn 6:45 am, dusk 5:55 pm
export function nightFactor(t) {
  const h = ((t % DAY) + DAY) % DAY / 3600, rise = 6.75, set = 17.9;
  if (h > rise + 0.6 && h < set - 0.6) return 0;
  if (h < rise - 0.4 || h > set + 0.4) return 1;
  return h < 12 ? 1 - (h - (rise - 0.4)) : (h - (set - 0.6));
}

// ------------------------------------------------------------------------------------------------------------ aircraft
class TypeRenderer {
  constructor(type, parent) {
    this.type = type; this.T = TYPES[type]; this.A = AIRFRAMES[type];
    this.atlas = makeAtlas(type); this.mat = makeMaterial(this.atlas);
    this.discMat = new THREE.MeshBasicMaterial({ color: 0x9aa0a6, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide });
    const mk = (geo, cap, mat = this.mat) => {
      const g = geo.clone(); g.setAttribute('aLiv', new THREE.InstancedBufferAttribute(new Float32Array(cap), 1));
      const im = new THREE.InstancedMesh(g, mat, cap); im.count = 0; im.frustumCulled = false; im.castShadow = true; im.receiveShadow = true;
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); parent.add(im); return im;
    };
    const near = buildType(type, 2);
    this.near = {};
    for (const [k, p] of Object.entries(near.parts)) this.near[k] = { im: mk(p.geo, NEAR_CAP * p.inst.length, p.transparent ? this.discMat : this.mat), inst: p.inst, n: 0 };
    if (this.near.disc) this.near.disc.im.castShadow = false;
    const mid = buildMid(type);
    this.midBody = mk(mid.body, MID_CAP); this.midGear = mk(mid.gear, MID_CAP);
    this.far = mk(buildFar(type), FAR_CAP); this.far.castShadow = false;
    this.tris = { near: 0, mid: mid.body.attributes.position.count / 3, far: this.far.geometry.attributes.position.count / 3 };
    for (const p of Object.values(near.parts)) this.tris.near += p.geo.attributes.position.count / 3 * p.inst.length;
    this.m = new THREE.Matrix4(); this.m2 = new THREE.Matrix4(); this.m3 = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.v = new THREE.Vector3(); this.ax = new THREE.Vector3();
  }
  begin() { for (const p of Object.values(this.near)) p.n = 0; this.nNear = 0; this.midBody.count = 0; this.midGear.count = 0; this.far.count = 0; }
  put(im, i, m, liv) { im.setMatrixAt(i, m); im.geometry.attributes.aLiv.array[i] = liv; }
  // M: the aircraft's matrix (field frame); P: the pose; S: its spinning state
  addNear(M, P, liv, S) {
    if (this.nNear >= NEAR_CAP) return false;
    this.nNear++;
    const N = this.near, m = this.m, m2 = this.m2, A = this.A;
    const add = (k, local) => { const p = N[k]; if (!p) return; m.multiplyMatrices(M, local); this.put(p.im, p.n++, m, liv); };
    const I = this.m3.identity();
    add('body', I);
    // flaps: about their hinge line, down and back
    const fl = P.flaps * (this.type === 'piston' ? 30 : this.type === 'turboprop' ? 32 : 36) * DEG;
    for (const [k, sd] of [['flapR', 1], ['flapL', -1]]) { const h = N[k] && N[k].inst[0].hinge; if (!h) continue; hingeMatrix(m2, h[0], h[1], sd * fl, -P.flaps * 0.35); add(k, m2); }
    const sp = P.spoil * 48 * DEG;
    for (const [k, sd] of [['spoilR', 1], ['spoilL', -1]]) { const h = N[k] && N[k].inst[0].hinge; if (!h) continue; hingeMatrix(m2, h[0], h[1], -sd * sp, 0); add(k, m2); }
    const sl = Math.min(1, P.flaps * 3);
    m2.makeTranslation(sl * 0.45, -sl * 0.18, 0); add('slatR', m2); add('slatL', m2);
    if (N.fan) for (const it of N.fan.inst) { m2.makeRotationX(S.fan); m2.setPosition(it.at[0], it.at[1], it.at[2]); add('fan', m2); }
    if (N.sleeve) for (const it of N.sleeve.inst) { m2.makeTranslation(it.at[0] - P.rev * 0.9, it.at[1], it.at[2]); add('sleeve', m2); }
    if (N.prop) for (const it of N.prop.inst) { m2.makeRotationX(S.prop); m2.setPosition(it.at[0], it.at[1], it.at[2]); add('prop', m2); m2.makeScale(1, P.eng > 0.15 ? 1 : 0.001, P.eng > 0.15 ? 1 : 0.001); m2.setPosition(it.at[0], it.at[1], it.at[2]); add('disc', m2); }
    // gear: nose gear swings forward into the nose, the mains inward; the nose leg steers; wheels roll
    const up = 1 - P.gear, G = A.gear;
    {
      const it = N.noseLeg.inst[0], pivY = A.fus.hc - A.fus.ry * 0.6;
      gearMatrix(m2, it.at, pivY, 'z', up * 98 * DEG, P.steer);
      add('noseLeg', m2);
      this.m3.makeRotationZ(-S.wheel / G.noseR); m2.multiply(this.m3); add('noseWheels', m2); this.m3.identity();
    }
    for (let j = 0; j < N.mainLeg.inst.length; j++) {
      const it = N.mainLeg.inst[j], pivY = it.at[1] + G.legH;
      gearMatrix(m2, it.at, pivY, 'x', it.side * up * 88 * DEG, 0);
      add('mainLeg', m2);
      this.m3.makeRotationZ(-S.wheel / G.mainR); m2.multiply(this.m3); add('mainWheels', m2); this.m3.identity();
    }
    return true;
  }
  addMid(M, P, liv) { if (this.midBody.count >= MID_CAP) return false; const i = this.midBody.count++; this.put(this.midBody, i, M, liv); if (P.gear > 0.5) this.put(this.midGear, this.midGear.count++, M, liv); return true; }
  addFar(M, liv) { if (this.far.count >= FAR_CAP) return false; this.put(this.far, this.far.count++, M, liv); return true; }
  end() {
    for (const p of Object.values(this.near)) { p.im.count = p.n; p.im.instanceMatrix.needsUpdate = true; p.im.geometry.attributes.aLiv.needsUpdate = true; p.im.visible = p.n > 0; }
    for (const im of [this.midBody, this.midGear, this.far]) { im.instanceMatrix.needsUpdate = true; im.geometry.attributes.aLiv.needsUpdate = true; im.visible = im.count > 0; }
  }
  setNight(x) { this.mat.emissiveIntensity = x * 1.3; }
}
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _ax = new THREE.Vector3(), _mA = new THREE.Matrix4(), _mB = new THREE.Matrix4();
function hingeMatrix(out, h0, h1, ang, aft) {     // rotate about the line h0->h1 by ang (+ = trailing edge down), then slide aft
  _a.set(h0[0], h0[1], h0[2]); _b.set(h1[0], h1[1], h1[2]); _ax.subVectors(_b, _a).normalize(); if (_ax.z < 0) _ax.negate();
  out.makeTranslation(_a.x + aft, _a.y - Math.abs(aft) * 0.15, _a.z); _mA.makeRotationAxis(_ax, ang); out.multiply(_mA); _mB.makeTranslation(-_a.x, -_a.y, -_a.z); out.multiply(_mB);
}
function gearMatrix(out, at, pivY, axis, ang, steer) {
  out.makeTranslation(at[0], pivY, at[2]);
  if (axis === 'z') _mA.makeRotationZ(ang); else _mA.makeRotationX(ang);
  out.multiply(_mA); _mB.makeTranslation(0, at[1] - pivY, 0); out.multiply(_mB);
  if (steer) { _mA.makeRotationY(-steer); out.multiply(_mA); }
}

// ------------------------------------------------------------------------------------------------------------ the airport
export function buildAirport(mapData = null, opts = {}) {
  const base = opts.base ?? '';
  const group = new THREE.Group(); group.name = 'tamarind-international';
  const field = new THREE.Group(); field.name = 'field-frame'; field.position.set(C[0], 0, C[1]); field.rotation.y = -ALPHA; group.add(field);
  field.updateMatrixWorld(true);
  const fieldInv = new THREE.Matrix4().copy(field.matrixWorld).invert();
  const stats = { simulated: 0, drawn: { near: 0, mid: 0, far: 0 }, statistical: false, simMs: 0 };
  // --- the field and the buildings
  const F = buildField({ base });
  field.add(F.group);
  const M = BLD.makeMaterials(base);
  const blds = {
    terminal: BLD.buildTerminal(M, 2), carPark: BLD.buildCarPark(M, 2), tower: BLD.buildTower(M, 2), hangars: BLD.buildHangars(M, 2),
    cargo: BLD.buildCargo(M, 2), fire: BLD.buildFireStation(M, 2), fuel: BLD.buildFuelFarm(M, 2), ga: BLD.buildGA(M, 2),
    landside: BLD.buildLandside(M, 2), rotundas: BLD.bridgeRotundas(M),
  };
  for (const b of Object.values(blds)) field.add(b.group);
  for (const p of BLD.buildPalms(M, blds.landside.palms)) field.add(p);
  field.add(BLD.buildCars(M));
  // --- jet bridges (instanced moving parts)
  const BP = BLD.bridgeParts(), bridgeStands = STANDS.filter(s => s.bridge);
  const bm = { outer: M.panel, inner: M.steel, cab: M.panel, drive: M.dark };
  const bridges = {};
  for (const k of ['outer', 'inner', 'cab', 'drive']) { const im = new THREE.InstancedMesh(BP[k], bm[k], bridgeStands.length); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; field.add(im); bridges[k] = im; }
  // --- aircraft renderers, one per type
  const R = {}; for (const t of Object.keys(TYPES)) R[t] = new TypeRenderer(t, field);
  // --- ground vehicles
  const VG = vehicleGeos(), vmat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.15 });
  const VEH = {}; for (const [k, g] of Object.entries(VG)) { const im = new THREE.InstancedMesh(g, vmat, 60); im.count = 0; im.castShadow = true; im.frustumCulled = false; field.add(im); VEH[k] = im; }
  // --- aircraft lights (one dynamic points cloud), landing-light beams
  const LCAP = 1600, lpos = new Float32Array(LCAP * 3), lcol = new Float32Array(LCAP * 3), lsize = new Float32Array(LCAP), lz = new Float32Array(LCAP * 3), lk = new Float32Array(LCAP), lph = new Float32Array(LCAP);
  const lg = new THREE.BufferGeometry();
  lg.setAttribute('position', new THREE.BufferAttribute(lpos, 3).setUsage(THREE.DynamicDrawUsage));
  lg.setAttribute('colA', new THREE.BufferAttribute(lcol, 3).setUsage(THREE.DynamicDrawUsage));
  lg.setAttribute('colB', new THREE.BufferAttribute(lcol, 3).setUsage(THREE.DynamicDrawUsage));
  lg.setAttribute('ldir', new THREE.BufferAttribute(lz, 3));
  lg.setAttribute('lsize', new THREE.BufferAttribute(lsize, 1).setUsage(THREE.DynamicDrawUsage));
  lg.setAttribute('kind', new THREE.BufferAttribute(lk, 1)); lg.setAttribute('phase', new THREE.BufferAttribute(lph, 1));
  const lmat = lightMaterial(); lmat.uniforms.uNight.value = 1;
  const lpts = new THREE.Points(lg, lmat); lpts.frustumCulled = false; lpts.renderOrder = 6; field.add(lpts);
  const beamGeo = new THREE.ConeGeometry(9, 70, 18, 1, true); beamGeo.translate(0, -35, 0); beamGeo.rotateZ(Math.PI / 2);
  const beamMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uI: { value: 0 } },
    vertexShader: '#include <common>\n#include <logdepthbuf_pars_vertex>\nvarying float vx; void main(){ vx = position.x; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position,1.0);\n#include <logdepthbuf_vertex>\n}',
    fragmentShader: '#include <logdepthbuf_pars_fragment>\nuniform float uI; varying float vx; void main(){\n#include <logdepthbuf_fragment>\n float a = uI * 0.10 * smoothstep(70.0, 0.0, vx); gl_FragColor = vec4(vec3(1.0,0.96,0.85)*a, a); }' });
  const beams = new THREE.InstancedMesh(beamGeo, beamMat, 24); beams.count = 0; beams.frustumCulled = false; beams.renderOrder = 7; field.add(beams);
  // static lights: tower beacon (green/white), obstruction reds, apron floodlights (big warm points)
  {
    const pos = [], a = [], b = [], s = [], k = [], ph = [], d = [];
    const add = (p, ca, cb, sz, kind = 0, phase = 0) => { pos.push(...p); a.push(...ca); b.push(...cb); s.push(sz); k.push(kind); ph.push(phase); d.push(0, 0, 0); };
    add(blds.tower.beacon, [0.3, 1, 0.5], [1, 1, 0.95], 6, 3, 0);
    add([blds.tower.beacon[0], blds.tower.beacon[1] - 11, blds.tower.beacon[2] + 11], [1, 0.1, 0.05], [1, 0.1, 0.05], 2);
    for (const m of blds.landside.masts) for (let i = -2; i <= 2; i++) add([m[0] + i * 1.2, m[1], m[2]], [1, 0.88, 0.62], [1, 0.88, 0.62], 2.6);
    for (const [s0, s1, n0, n1, h] of PLAN.maint) { add([s0, Y.pave + h, n0], [1, 0.1, 0.05], [1, 0.1, 0.05], 1.5); add([s1, Y.pave + h, n0], [1, 0.1, 0.05], [1, 0.1, 0.05], 1.5); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('colA', new THREE.Float32BufferAttribute(a, 3)); g.setAttribute('colB', new THREE.Float32BufferAttribute(b, 3));
    g.setAttribute('ldir', new THREE.Float32BufferAttribute(d, 3)); g.setAttribute('lsize', new THREE.Float32BufferAttribute(s, 1)); g.setAttribute('kind', new THREE.Float32BufferAttribute(k, 1)); g.setAttribute('phase', new THREE.Float32BufferAttribute(ph, 1));
    var smat = lightMaterial(); const sp = new THREE.Points(g, smat); sp.frustumCulled = false; sp.renderOrder = 5; field.add(sp);
  }
  // apron light pools at night (soft warm discs under the masts)
  const poolMat = new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, map: (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })() });
  {
    const pg = new THREE.PlaneGeometry(150, 150); pg.rotateX(-Math.PI / 2);
    const pools = new THREE.InstancedMesh(pg, poolMat, blds.landside.masts.length); const mm = new THREE.Matrix4();
    blds.landside.masts.forEach((m, i) => { mm.makeTranslation(m[0], Y.pave + 0.06, m[2] + 70); pools.setMatrixAt(i, mm); });
    pools.renderOrder = 3; field.add(pools);
  }
  // tyre smoke at touchdown: soft puffs (instanced quads turned to the camera), from the record only
  const smokeTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const smokeMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { map: { value: smokeTex } },
    vertexShader: '#include <common>\n#include <logdepthbuf_pars_vertex>\nvarying vec2 vUv; varying float vA; void main(){ vUv = uv; vA = instanceColor.r; vec4 mv = modelViewMatrix * instanceMatrix * vec4(0.0,0.0,0.0,1.0); float sz = instanceColor.g; mv.xy += position.xy * sz; gl_Position = projectionMatrix * mv;\n#include <logdepthbuf_vertex>\n}',
    fragmentShader: '#include <logdepthbuf_pars_fragment>\nuniform sampler2D map; varying vec2 vUv; varying float vA; void main(){\n#include <logdepthbuf_fragment>\n vec4 t = texture2D(map, vUv); gl_FragColor = vec4(vec3(0.86, 0.86, 0.84), t.a * vA); if (gl_FragColor.a < 0.01) discard; }' });
  const smoke = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), smokeMat, 120); smoke.count = 0; smoke.frustumCulled = false; smoke.renderOrder = 8;
  smoke.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(120 * 3), 3); field.add(smoke);
  const smokeP = newPose(), smokeC = new THREE.Color();
  function updateSmoke() {
    let n = 0;
    for (const v of ops.visits) {
      if (v.tTd == null || t < v.tTd || t > v.tTd + 6 || v.type === 'piston') continue;
      const T = TYPES[v.type];
      for (let i = 0; i < 14 && n < 120; i++) {
        const born = v.tTd + i * 0.12; if (t < born) break;
        const age = t - born; if (age > 5) continue;
        if (!pose(v, born, smokeP)) continue;
        const side = i % 2 ? 1 : -1, hx = Math.cos(smokeP.psi), hz = Math.sin(smokeP.psi);
        const drift = age * 6;                                  // left behind as the aircraft rolls on, spreading
        const x = smokeP.s - hz * side * T.track / 2 - hx * drift, z = smokeP.n + hx * side * T.track / 2 - hz * drift;
        Mx.makeTranslation(x, Y.pave + 0.8 + age * 0.9, z); smoke.setMatrixAt(n, Mx);
        smoke.setColorAt(n, smokeC.setRGB(Math.max(0, 0.7 * (1 - age / 5)), 2.5 + age * 4.5 * (T.cls === 'wide' ? 1.3 : 1), 0)); n++;
      }
    }
    smoke.count = n; smoke.instanceMatrix.needsUpdate = true; if (smoke.instanceColor) smoke.instanceColor.needsUpdate = true;
  }
  // static aircraft (hangars, the maintenance apron, the GA tie-downs not flying today, the GA hangar)
  const statics = [
    { type: 'narrow', liv: 0, s: -835, n: 362, psi: Math.PI / 2 }, { type: 'regional', liv: 1, s: -730, n: 360, psi: Math.PI / 2 },
    { type: 'turboprop', liv: 2, s: -770, n: 268 + 6, psi: 0 },
    { type: 'piston', liv: 3, s: 190, n: -592, psi: -Math.PI / 2 }, { type: 'biz', liv: 3, s: 175, n: -575, psi: -Math.PI / 2 },
  ];
  for (const st of STANDS) if (st.kind === 'ga' && st.cls === 'piston' && !['T3', 'T5', 'T7', 'T9'].includes(st.id) && (st.id.charCodeAt(1) % 3 !== 0)) {
    const T = TYPES.piston, stop = st.stopFor(T); statics.push({ type: 'piston', liv: (st.s * 7 | 0) % 5 < 0 ? 0 : (st.s * 7 | 0) % 5, s: stop[0] - Math.cos(st.hdg) * T.wb, n: stop[1] - Math.sin(st.hdg) * T.wb, psi: st.hdg });
  }
  for (const s of statics) { s.P = Object.assign(newPose(), { s: s.s, n: s.n, psi: s.psi, gear: 1, phase: 'park' }); s.S = { fan: 0, prop: 0, wheel: 0 }; }

  // --- the day
  let seed = opts.seed ?? 1, wind = typeof opts.wind === 'object' ? opts.wind : opts.wind === 14 ? [[0, 14]] : opts.wind === 32 ? [[0, 32]] : AUTO_WIND;
  let day = 0, t = 8 * 3600, ops = null, nightOverride = null, windMode = opts.wind ?? 'auto', userChangeAt;
  const plan = () => { const t0 = performance.now(); ops = buildOps({ seed, day, wind, userChangeAt }); stats.simMs = performance.now() - t0; eventIdx = 0; while (eventIdx < ops.events.length && ops.events[eventIdx][0] <= t) eventIdx++; spin.clear(); };
  let eventIdx = 0;
  const spin = new Map();
  const hooks = { arrival: [], departure: [] };
  // --- sound
  const sound = new AirportSound();

  // --- per-frame scratch
  const P = newPose(), Mx = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YZX'), V = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1);
  const camLocal = new THREE.Vector3(), vehOut = [], bmM = new THREE.Matrix4(), sclV = new THREE.Vector3();
  let lastT = t, elapsed = 0;
  function aircraftMatrix(P, out) {
    V.set(P.s, Y.pave + P.h, P.n);
    E.set(P.roll, -P.psi, P.pitch, 'YZX');
    Q.setFromEuler(E);
    out.compose(V, Q, S1);
    return out;
  }
  function lightsFor(Mt, v, P, A, T, night, k0) {
    let k = k0; const add = (x, y, z, col, size, kind = 0, phase = 0) => { if (k >= LCAP) return; V.set(x, y, z).applyMatrix4(Mt); lpos[k * 3] = V.x; lpos[k * 3 + 1] = V.y; lpos[k * 3 + 2] = V.z; lcol[k * 3] = col[0]; lcol[k * 3 + 1] = col[1]; lcol[k * 3 + 2] = col[2]; lsize[k] = size; lk[k] = kind; lph[k] = phase; k++; };
    const half = A.wing.span / 2, wing = A.wing, tipX = wing.x - (half - A.fus.rz) * Math.tan(wing.sweep * DEG) - wing.tip * 0.3, tipY = A.fus.hc + wing.y + half * Math.tan(wing.dih * DEG);
    const ph = (v.id.charCodeAt(1) * 0.37) % 1;
    if (P.eng > 0.01 || P.phase === 'air' || night > 0.2) {
      add(tipX, tipY, -half, [1, 0.1, 0.06], 0.9); add(tipX, tipY, half, [0.15, 1, 0.3], 0.9);
      add(T.mainX - T.len + 0.3, A.fus.hc + A.fus.ry * 0.6, 0, [1, 1, 0.95], 0.7);
    }
    const tt = elapsed;
    if (P.beacon) { const on = ((tt + ph) % 1.1) < 0.12 ? 1 : 0; if (on) { add(T.mainX - T.len * 0.45, A.fus.hc + A.fus.ry + 0.2, 0, [1, 0.12, 0.05], 1.4); add(T.mainX - T.len * 0.5, A.fus.hc - A.fus.ry - 0.1, 0, [1, 0.12, 0.05], 1.4); } }
    if (P.strobe) { const c = (tt + ph * 2) % 1.25; if (c < 0.05 || (c > 0.15 && c < 0.2)) { add(tipX - 0.3, tipY, -half, [1, 1, 1], 2.4); add(tipX - 0.3, tipY, half, [1, 1, 1], 2.4); add(T.mainX - T.len, A.fus.hc + A.fus.ry * 0.4, 0, [1, 1, 1], 1.6); } }
    if (P.land) { const lx = wing.x - wing.root * 0.2; add(lx, A.fus.hc + wing.y - 0.2, -A.fus.rz - 1.2, [1, 0.97, 0.88], 3.2); add(lx, A.fus.hc + wing.y - 0.2, A.fus.rz + 1.2, [1, 0.97, 0.88], 3.2); }
    if (P.taxiL || (P.land && P.gear > 0.5)) add(T.wb, A.gear.noseR + 0.9, 0, [1, 0.96, 0.86], 2.0);
    if (night > 0.3 && v.liv != null) add(A.fin.x - A.fin.root * 0.5, A.fus.hc + A.fus.ry + A.fin.h * 0.4, 0, [0.9, 0.9, 0.85], 0.6);   // logo light
    return k;
  }

  function update(dt, camera) {
    t += dt; elapsed += dt;
    if (t >= DAY) { t -= DAY; day++; plan(); }
    if (t < 0) { t += DAY; day--; plan(); }
    const night = nightOverride ?? nightFactor(t);
    // hooks: everything that happened between the last frame and this one (only when going forward)
    if (t >= lastT) while (eventIdx < ops.events.length && ops.events[eventIdx][0] <= t) {
      const [et, kind, id] = ops.events[eventIdx++]; if (et < lastT - 1) continue;
      const v = ops.visits.find(x => x.id === id);
      const row = v && (kind === 'onBlock' ? { flight: v.arrNo, from: v.fromCity, gate: v.stand, time: clock12(et), visit: id, type: TYPES[v.type].name, airline: (AIRLINES[v.al] || {}).name } : { flight: v.depNo, to: v.city, gate: v.stand, time: clock12(et), visit: id, type: TYPES[v.type].name, airline: (AIRLINES[v.al] || {}).name });
      for (const fn of hooks[kind === 'onBlock' ? 'arrival' : 'departure']) fn(row);
    } else { eventIdx = 0; while (eventIdx < ops.events.length && ops.events[eventIdx][0] <= t) eventIdx++; }
    lastT = t;
    // camera in the field frame
    if (camera) { camLocal.copy(camera.position).applyMatrix4(fieldInv); }
    const dCentre = Math.hypot(camLocal.x, camLocal.z);
    stats.statistical = dCentre > LOD.statistical + (stats.statistical ? -500 : 500);
    for (const r of Object.values(R)) r.begin();
    stats.simulated = 0; stats.drawn.near = stats.drawn.mid = stats.drawn.far = 0;
    let lc = 0, nb = 0;
    const nearSet = [];
    // aircraft: from the record (statistical: only what stands at the stands)
    const draw = (v, type, liv, P, S) => {
      const r = R[type], dx = P.s - camLocal.x, dy = Y.pave + P.h - camLocal.y, dz = P.n - camLocal.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      aircraftMatrix(P, Mx);
      let lod = d < LOD.near ? 0 : d < LOD.mid ? 1 : d < LOD.far ? 2 : 3;
      if (lod === 0 && !r.addNear(Mx, P, liv, S)) lod = 1;
      if (lod === 1 && !r.addMid(Mx, P, liv)) lod = 2;
      if (lod === 2) r.addFar(Mx, liv);
      if (lod < 3) stats.drawn[['near', 'mid', 'far'][lod]]++;
      if (lod < 3 && (night > 0.05 || P.strobe || P.beacon)) lc = lightsFor(Mx, v, P, AIRFRAMES[type], TYPES[type], night, lc);
      if (P.land && night > 0.2 && nb < 24 && d < 6000) { bmM.copy(Mx); _mA.makeTranslation(AIRFRAMES[type].wing.x + 2, AIRFRAMES[type].fus.hc - 0.5, 0); bmM.multiply(_mA); _mA.makeRotationZ(-0.06 - (P.h < 1 ? 0.04 : 0.1)); bmM.multiply(_mA); beams.setMatrixAt(nb++, bmM); }
      return d;
    };
    for (const v of ops.visits) {
      if (t < v.t0 || t > v.t1) continue;
      if (!pose(v, t, P)) continue;
      stats.simulated++;
      if (stats.statistical && P.phase !== 'park') continue;
      let S = spin.get(v.id); if (!S) { S = { fan: 0, prop: 0, wheel: 0 }; spin.set(v.id, S); }
      S.fan += dt * (P.eng * 45 + (P.phase === 'air' ? 8 : 0)); S.prop += dt * Math.min(40, P.eng * 60 + 2 * P.eng); S.wheel += dt * (P.onGround ? P.v : 0);
      const d = draw(v, v.type, v.liv, P, S);
      if (d < 1500 && P.phase === 'park' && v.stand) nearSet.push(v);
      if (d < 2500 && !stats.statistical) sound.observe(v, P, d, Mx, camera);
    }
    for (const s of statics) draw({ id: 'st' + s.s }, s.type, s.liv, s.P, s.S);
    for (const r of Object.values(R)) { r.end(); r.setNight(night); }
    lg.setDrawRange(0, lc); lg.attributes.position.needsUpdate = true; lg.attributes.colA.needsUpdate = true; lg.attributes.colB.needsUpdate = true; lg.attributes.lsize.needsUpdate = true; lg.attributes.kind.needsUpdate = true; lg.attributes.phase.needsUpdate = true;
    beams.count = nb; beams.instanceMatrix.needsUpdate = true; beamMat.uniforms.uI.value = night;
    // jet bridges and vehicles round the stands near the camera
    updateBridges();
    updateSmoke();
    vehOut.length = 0;
    for (const v of nearSet) { const st = STAND_BY_ID[v.stand], park = v.phases.find(p => p.k === 'park' && t >= p.t0 && t <= p.t1); if (park) turnaround(vehOut, v, st, t, park, v.onBlock ?? -1, v.offBlock ?? (v.offPlan ?? DAY)); }
    tugs();
    for (const im of Object.values(VEH)) im.count = 0;
    for (const o of vehOut) {
      const im = VEH[o.kind]; if (!im || im.count >= 60) continue;
      E.set(0, -o.psi, 0, 'YZX'); Q.setFromEuler(E); V.set(o.s, Y.pave + (o.y || 0), o.n); Mx.compose(V, Q, S1); im.setMatrixAt(im.count++, Mx);
      if (o.kind === 'cater') {
        const bx = VEH.caterBox, sc = VEH.scissor, cx = o.s - Math.cos(o.psi) * 0.8, cz = o.n - Math.sin(o.psi) * 0.8;
        V.set(cx, Y.pave + 1.4 + o.extra, cz); Mx.compose(V, Q, S1); bx.setMatrixAt(bx.count++, Mx);
        V.set(cx, Y.pave + 1.1, cz); sclV.set(1, Math.max(0.05, o.extra + 0.3), 1); Mx.compose(V, Q, sclV); sc.setMatrixAt(sc.count++, Mx);
      }
    }
    for (const im of Object.values(VEH)) { im.instanceMatrix.needsUpdate = true; im.visible = im.count > 0; }
    // lights and night looks
    for (const m of [F.lights.mat, lmat, smat]) { m.uniforms.uTime.value = elapsed; m.uniforms.uCamLocal.value.copy(camLocal); }
    F.lights.mat.uniforms.uNight.value = night; smat.uniforms.uNight.value = Math.max(0.25, night); lmat.uniforms.uNight.value = 0.4 + 0.6 * night;
    if (F.signs) F.signs.mat.emissiveIntensity = night * 0.9;
    M.floor.emissiveIntensity = night * 0.9; M.interior.emissiveIntensity = night * 0.9; M.soffit.emissiveIntensity = night * 0.55; M.lamp.emissiveIntensity = 0.2 + night * 3.0;
    M.glass.emissiveIntensity = night * 0.32; if (blds.terminal.signMat) blds.terminal.signMat.emissiveIntensity = 0.1 + night * 1.6; M.glassDark.emissive?.setHex(0xffd7a0); M.glassDark.emissiveIntensity = night * 0.22;
    poolMat.opacity = night * 0.22;
    animateWindsocks(F.windsocks, windDir(), 6 + 4 * Math.sin(t / 2000), elapsed);
    sound.update(dt, camera);
  }
  // the bridges: docked from on-block + 30 s to + 90 s, back off-block - 150 s to - 90 s
  const bA = new THREE.Vector3(), bB = new THREE.Vector3(), bQ = new THREE.Quaternion(), bE = new THREE.Euler(), bS = new THREE.Vector3();
  function updateBridges() {
    const occ = {};
    for (const v of ops.visits) if (v.stand && STAND_BY_ID[v.stand] && STAND_BY_ID[v.stand].bridge && t >= v.t0 && t <= v.t1) {
      const pk = v.phases.find(p => p.k === 'park' && t >= p.t0 && t <= p.t1 && p.t1 - p.t0 > 60); if (pk) occ[v.stand] = [v, pk];
    }
    bridgeStands.forEach((st, i) => {
      const r = BLD.rotundaAt(st), G0 = Y.pave, ry = G0 + 5.4;
      const inward = st.lane === 'B' ? [0, -1] : [Math.sign(st.s), 0];
      let cab = [r[0] + inward[0] * 15, ry - 0.6, r[1] + inward[1] * 15], f = 0, cabYaw = Math.atan2(inward[1], inward[0]);
      const o = occ[st.id];
      if (o) {
        const [v, pk] = o, T = TYPES[v.type], A = AIRFRAMES[v.type];
        const on = v.onBlock == null || v.onBlock < 0 ? -1e9 : v.onBlock, off = v.offBlock ?? DAY + 1e6;
        f = Math.min(1, Math.max(0, (t - on - 30) / 60), Math.max(0, (off - 90 - t) / 60));
        f = f * f * (3 - 2 * f);
        const h = [Math.cos(pk.psi), Math.sin(pk.psi)], rr = [-h[1], h[0]], dx = T.mainX - T.door, dz = -(A.fus.rz + 2.3);
        const door = [pk.s + h[0] * dx + rr[0] * dz, G0 + A.fus.hc - A.fus.ry * 0.15 - 1.1, pk.n + h[1] * dx + rr[1] * dz];
        cab = [cab[0] + (door[0] - cab[0]) * f, cab[1] + (door[1] - cab[1]) * f, cab[2] + (door[2] - cab[2]) * f];
        const want = Math.atan2(rr[1], rr[0]);
        cabYaw = cabYaw + angDiff(want, cabYaw) * f;
      }
      bA.set(r[0], ry, r[1]); bB.set(cab[0], cab[1], cab[2]);
      const dx = bB.x - bA.x, dy = bB.y - bA.y, dz = bB.z - bA.z, L = Math.hypot(dx, dz), yaw = Math.atan2(dz, dx), pitch = Math.atan2(dy, L), Lt = Math.hypot(L, dy) - 2.2;
      bE.set(0, -yaw, pitch, 'YZX'); bQ.setFromEuler(bE);
      bS.set(Lt * 0.56, 1, 1); Mx.compose(bA, bQ, bS); bridges.outer.setMatrixAt(i, Mx);
      bS.set(Lt * 0.5, 1, 1); V.set(bA.x + (dx * (1 - 0.5 * Lt / (Lt + 2.2))) - Math.cos(yaw) * Lt * 0.5 * 0 , 0, 0);
      const fx = 1 - (Lt * 0.5 + 2.2) / (Lt + 2.2); V.set(bA.x + dx * fx, bA.y + dy * fx, bA.z + dz * fx); Mx.compose(V, bQ, bS); bridges.inner.setMatrixAt(i, Mx);
      bE.set(0, -cabYaw, 0, 'YZX'); bQ.setFromEuler(bE); bS.set(1, 1, 1); Mx.compose(bB, bQ, bS); bridges.cab.setMatrixAt(i, Mx);
      const fd = 0.72; V.set(bA.x + dx * fd, Y.pave + 0.85, bA.z + dz * fd); bE.set(0, -yaw, 0, 'YZX'); bQ.setFromEuler(bE); bS.set(1, Math.max(0.5, (bA.y + dy * fd - 1.6 - Y.pave) / 1.0), 1); Mx.compose(V, bQ, bS); bridges.drive.setMatrixAt(i, Mx);
    });
    for (const im of Object.values(bridges)) im.instanceMatrix.needsUpdate = true;
  }
  // tugs: held to the nose gear through the push and the start-up, then driving off for a minute
  function tugs() {
    for (const v of ops.visits) {
      if (v.offBlock == null || t < v.offBlock - 1 || t > v.offBlock + 600 || v.type === 'piston') continue;
      const push = v.phases.find(p => p.k === 'gnd' && p.mode === 'main' && p.t0 >= v.offBlock - 1);
      if (!push) continue;
      const T = TYPES[v.type];
      if (t <= push.t1) { if (!pose(v, t, P)) continue; const nx = P.s + Math.cos(P.psi) * (T.wb + 4.4), nz = P.n + Math.sin(P.psi) * (T.wb + 4.4); vehOut.push({ kind: 'tug', s: nx, n: nz, psi: P.psi + Math.PI, y: 0 }); }
      else if (t < push.t1 + 60) {
        pose(v, push.t1, P); const nx = P.s + Math.cos(P.psi) * (T.wb + 4.4), nz = P.n + Math.sin(P.psi) * (T.wb + 4.4), u = (t - push.t1) / 60;
        const away = [nx + Math.cos(P.psi + 1.2) * 60 * u, nz + Math.sin(P.psi + 1.2) * 60 * u];
        vehOut.push({ kind: 'tug', s: away[0], n: away[1], psi: P.psi + 1.2, y: 0 });
      }
    }
  }
  const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
  // wind: from the south-east in the configuration 14 (a headwind for 14), from the west-north-west for 32
  function cfgNow() { let c = wind[0][1]; for (const [ts, cf] of wind) if (t >= ts) c = cf; return c; }
  function windDir() { return cfgNow() === 14 ? [Math.cos(0.15), Math.sin(0.15)] : [-Math.cos(0.4), -Math.sin(0.4)]; }   // where the wind blows FROM, field frame
  function setTime(x) {
    let nt, nd;
    if (x instanceof Date) { nt = x.getHours() * 3600 + x.getMinutes() * 60 + x.getSeconds() + x.getMilliseconds() / 1000; nd = Math.floor((x.getTime() - x.getTimezoneOffset() * 60000) / 86400000); }
    else if (typeof x === 'number') { nt = ((x % DAY) + DAY) % DAY; nd = day; }
    else { nt = x.t; nd = x.day ?? day; }
    t = nt; lastT = t;
    if (nd !== day || !ops) { day = nd; plan(); }
    else { eventIdx = 0; while (eventIdx < ops.events.length && ops.events[eventIdx][0] <= t) eventIdx++; }
  }
  function setWind(w) {        // 'auto', 14 or 32: a change takes effect from now (the past stays as it was)
    windMode = w;
    if (w === 'auto') { wind = AUTO_WIND; userChangeAt = undefined; }
    else { const prior = wind.filter(([ts]) => ts < t); wind = [...(prior.length ? prior : [[0, wind[0][1]]]), [Math.max(1, Math.floor(t)), w]]; userChangeAt = Math.max(1, Math.floor(t)); }
    plan();
  }
  plan();
  const api = {
    group, field, stats, sound, ops: () => ops, renderers: R,
    setTime, update, setWind, get wind() { return windMode; }, get time() { return t; }, get day() { return day; }, get config() { return cfgNow(); },
    setSeed(s) { seed = s; plan(); },
    setNight(x) { nightOverride = x; },
    nightFactor: () => nightOverride ?? nightFactor(t),
    timetable: (at = t) => ttRows(ops.visits, at),
    standsAt: (at = t) => standsAt(ops.visits, at),
    onArrival(fn) { hooks.arrival.push(fn); return () => hooks.arrival.splice(hooks.arrival.indexOf(fn), 1); },
    onDeparture(fn) { hooks.departure.push(fn); return () => hooks.departure.splice(hooks.departure.indexOf(fn), 1); },
    // where a visit is now, in world metres (for cameras)
    worldPose(v, at = t, out = {}) {
      if (!pose(v, at, P)) return null;
      aircraftMatrix(P, Mx); Mx.premultiply(field.matrixWorld);
      out.matrix = (out.matrix || new THREE.Matrix4()).copy(Mx); out.pose = Object.assign(out.pose || {}, P); return out;
    },
    fieldToWorld: (s, n, y = 0) => { const w = toWorld(s, n); return new THREE.Vector3(w[0], y, w[1]); },
    towerCab: () => { const c = blds.tower.cab, w = toWorld(c.s, c.n); return new THREE.Vector3(w[0], c.y, w[1]); },
    buildings: blds, field: F,
    dispose() {
      group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { for (const k of ['map', 'emissiveMap', 'normalMap', 'alphaMap', 'bumpMap']) if (m[k]) m[k].dispose(); m.dispose(); }); });
      sound.dispose(); group.removeFromParent();
    },
    check: (o) => runChecks(api, mapData, o),
  };
  return api;
}

// ------------------------------------------------------------------------------------------------------------ the checks
export function fitRows(mapData) {
  const rows = [];
  // the fence, every runway/taxiway/apron corner and every building corner inside the district, clear of its roads
  const pts = [];
  for (const r of Object.values(RUNWAYS)) for (const s of [r.s0 - r.blast, r.s1 + r.blast]) for (const n of [r.n - r.width / 2 - r.shoulder, r.n + r.width / 2 + r.shoulder]) pts.push(['runway ' + r.names.join('/'), s, n]);
  for (const [k, v] of Object.entries(PLAN)) {
    if (k === 'spine') continue;                       // the access road: it is meant to meet Airport Road (its own row below)
    const list = Array.isArray(v) && Array.isArray(v[0]) ? v : [v];
    for (const b of list) if (Array.isArray(b) && b.length >= 4) for (const s of [b[0], b[1]]) for (const n of [b[2], b[3]]) pts.push([k, s, n]);
  }
  for (const st of STANDS) { const T = TYPES[st.cls === 'biz' ? 'biz' : st.cls === 'piston' ? 'piston' : st.cls]; const p = st.stopFor(T); pts.push(['stand ' + st.id, p[0], p[1]]); }
  let out = [], minMargin = Infinity;
  for (const [what, s, n] of pts) { const [x, z] = toWorld(s, n); const m = Math.min(x + 1100, 900 - x, z + 4100, -2000 - z); minMargin = Math.min(minMargin, m); if (m < 0) out.push(what); }
  rows.push(['the airfield and buildings lie inside the airport district', out.length === 0, out.length ? 'outside: ' + [...new Set(out)].join(', ') : `${pts.length} corners inside; least margin to the district edge ${minMargin.toFixed(0)} m`]);
  if (mapData) {
    // roads: distance from every corner to every map road centreline minus its half width
    let worst = Infinity, wroad = '';
    const segD = (p, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz; const u = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / L2)); return Math.hypot(p[0] - a[0] - dx * u, p[1] - a[1] - dz * u); };
    for (const [what, s, n] of pts) { const p = toWorld(s, n); for (const r of mapData.roads) for (let i = 0; i + 1 < r.line.length; i++) { const d = segD(p, r.line[i], r.line[i + 1]) - r.width / 2; if (d < worst) { worst = d; wroad = r.name + ' (from ' + what + ')'; } } }
    rows.push(['clear of the map\'s roads', worst > 10, `nearest: ${worst.toFixed(0)} m to ${wroad}`]);
    // the access road's end meets Airport Road
    const ar = mapData.roads.find(r => r.id === 'airport-road'), end = toWorld(PLAN.spine[0] + 30, PLAN.spine[3]);
    let dm = Infinity; if (ar) for (let i = 0; i + 1 < ar.line.length; i++) dm = Math.min(dm, segD(end, ar.line[i], ar.line[i + 1]));
    rows.push(['the terminal access road meets Airport Road', dm < 20, ar ? `its end is ${dm.toFixed(1)} m from Airport Road's centreline (x ${end[0].toFixed(0)}, z ${end[1].toFixed(0)})` : 'no Airport Road on the map']);
    // water
    const inPoly = (p, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
    let wet = [];
    for (const [what, s, n] of pts) { const p = toWorld(s, n); for (const w of mapData.water) if (w.poly && inPoly(p, w.poly)) wet.push(what + ' in ' + w.id); }
    rows.push(['clear of water', wet.length === 0, wet.length ? wet.slice(0, 4).join('; ') : 'no corner in any water polygon']);
  }
  const miss = reachability();
  rows.push(['every stand reachable from every runway exit', miss.length === 0, miss.length ? miss.slice(0, 6).join(', ') : `${STANDS.length} stands x 10 exits`]);
  return rows;
}
function runChecks(api, mapData, o = {}) {
  const rows = [...fitRows(mapData)];
  const seeds = o.seeds || [1, 2, 3];
  const summary = [];
  for (const s of seeds) {
    const ops = buildOps({ seed: s, day: 0 });
    const r = checkOps(ops, { step: o.step || 2 });
    for (const row of r) rows.push(['seed ' + s + ': ' + row[0], row[1], row[2]]);
    const h2 = hashOps(buildOps({ seed: s, day: 0 }));
    rows.push(['seed ' + s + ': deterministic (two runs, one fingerprint)', hashOps(ops) === h2, h2]);
    summary.push({ seed: s, ...ops.movements, goArounds: ops.goArounds, ms: Math.round(ops.ms) });
  }
  return { rows, summary, pass: rows.every(r => r[1]) };
}

// ------------------------------------------------------------------------------------------------------------ landmarks
// The landmarks kit (assets/city/landmarks.js) keeps the ids 'airport-terminal', 'control-tower' and 'hangars' and can
// hand them to this: buildLandmark(id, level) -> { group, tris, draws, footprint, collision, height, dispose } placed in
// the world, as landmarks.build() returns.
export const LANDMARK_IDS = ['airport-terminal', 'control-tower', 'hangars'];
export function buildLandmark(id, level = 'near', base = '') {
  const q = { near: 2, mid: 1, far: 0 }[level];
  const M = BLD.makeMaterials(base);
  const b = id === 'airport-terminal' ? BLD.buildTerminal(M, q) : id === 'control-tower' ? BLD.buildTower(M, q) : id === 'hangars' ? BLD.buildHangars(M, q) : null;
  if (!b) throw new Error('not an airport landmark: ' + id);
  const g = new THREE.Group(); g.name = 'landmark:' + id + ':' + level; g.position.set(C[0], 0, C[1]); g.rotation.y = -ALPHA; g.add(b.group);
  const rects = id === 'airport-terminal' ? [PLAN.terminalHall, PLAN.concourse, PLAN.pier] : id === 'control-tower' ? [PLAN.tower.base] : PLAN.maint;
  const fp = rects.map(r => [[r[0], r[2]], [r[1], r[2]], [r[1], r[3]], [r[0], r[3]]].map(([s, n]) => toWorld(s, n)));
  const height = id === 'control-tower' ? 76 : id === 'airport-terminal' ? 31 : 26;
  return { group: g, tris: b.tris, draws: b.draws, footprint: fp.map(w => ({ wet: false, world: w })), collision: fp, height, id, level, dispose: () => g.traverse(o => o.geometry && o.geometry.dispose()) };
}
