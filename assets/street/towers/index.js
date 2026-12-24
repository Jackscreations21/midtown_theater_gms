// THE TOWERS of Broadway: high-rises over the old fronts, the theatres' blocks and round the kart courtyard. docs/street-towers.md.
//   const T = await build({ THREE, scene, side, clock, quality, street, camera, renderer, theatres })
// clock: () => ms (the page's show clock); quality: () => 'high' | 'low' (or the word); street: MIDTOWN.street.built. The towers are a group of their own in
// the scene, seen and hidden with the street's. Built a few milliseconds a frame; the fine work of a stretch of street is built when the eye comes near it.
import { makePlan, LOOKS, pts, area, centre, inset, floorArea, THEATRES_ON, TRAPDOOR, YARD, CORE_BAY } from './plan.js';
import { Buf, body, detail } from './mesh.js';
import { material, grain, table, floors, signs, ROWS, COLS } from './look.js';
import { boardOf } from './data.js';
export const BUDGET = { high: { triangles: 120000, draws: 40, near: 165, far: 215 }, low: { triangles: 45000, draws: 24, near: 45, far: 70 }, sliceMs: 5 };
export const STATES = { let: 1, empty: 2, 'yours-let': 3, built: 4 };
// how many windows are lit, by the hour: [hour, share] …, straight between
const DAY = { office: [[0, 0.12], [5, 0.04], [7, 0.16], [9, 0.70], [17, 0.80], [18.5, 0.64], [20, 0.46], [22, 0.28], [24, 0.12]], flats: [[0, 0.24], [1.5, 0.09], [5, 0.05], [7, 0.36], [9, 0.16], [16, 0.20], [18, 0.48], [20, 0.62], [22, 0.56], [23, 0.40], [24, 0.24]], hotel: [[0, 0.30], [2, 0.14], [6, 0.18], [8, 0.36], [12, 0.18], [18, 0.44], [21, 0.52], [24, 0.30]] };
export const lit = (use, h, weekend) => { const T = DAY[use]; let i = 1; while (i < T.length - 1 && T[i][0] < h) i++; const [a, x] = T[i - 1], [b, y] = T[i], v = x + (y - x) * Math.min(1, Math.max(0, (h - a) / (b - a))); return use === 'office' && weekend ? v * 0.35 : v; };
const inside = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [p, q] = P[j]; if ((b > z) !== (q > z) && x < (p - a) * (z - b) / (q - b) + a) c = !c; } return c; };

export async function build({ THREE, scene, side = null, clock = () => Date.now(), quality = 'high', street, camera = null, renderer = null, theatres, breathe } = {}) {
  const t0 = performance.now(), Q = () => (typeof quality === 'function' ? quality() : quality) === 'low' ? 'low' : 'high', flag = typeof location !== 'undefined' && /[?&]theatretowers=0/.test(location.search) ? false : theatres ?? THEATRES_ON;
  const stat = { side, buildMs: 0, spanMs: 0, longest: 0, slices: 0, detailLongest: 0, compileMs: 0 }; let s0 = performance.now(), dead = false;
  const next = breathe || (() => new Promise(r => requestAnimationFrame(() => r())));
  const slice = async what => { const d = performance.now() - s0; if (typeof what !== 'string' && d < BUDGET.sliceMs) return; stat.buildMs += d; if (d > stat.longest) { stat.longest = d; stat.longestIn = what || 'walls'; } stat.slices++; await next(); s0 = performance.now(); };
  const { towers, skipped } = makePlan(street, { theatres: flag }), byId = new Map(towers.map(t => [t.id, t])), buy = towers.filter(t => t.buy); for (const t of buy) t.board = boardOf(t, street.F);
  await slice('plan');
  const own = [], keep = x => (own.push(x), x), sg = signs(THREE, buy); keep(sg.tex); await slice('signs');
  const G = keep(await grain(THREE, 256, () => slice('grain'))); await slice('grain');
  const tab = keep(table(THREE, towers)), flo = keep(floors(THREE));
  const sU = street.mats && street.mats.bake ? street.mats.bake.uniforms : null, V = () => new THREE.Vector3();
  const U = { k: { value: 0 }, amb: { value: V() }, sun: { value: 0.45 }, sunDir: { value: new THREE.Vector3(-0.45, 0.78, -0.43).normalize() }, fogC: { value: V() }, fogF: { value: 185 }, tGrain: { value: G }, tTab: { value: tab }, tFloor: { value: flo }, tSign: { value: sg.tex }, occ: { value: V() }, slow: { value: 0 }, blink: { value: 1 }, time: { value: 0 } };
  const mats = { high: keep(material(THREE, U, false)), low: keep(material(THREE, U, true)) };
  const group = new THREE.Group(); group.name = 'street towers'; group.userData.rig = true;
  // the stretches: five or so neighbours to a mesh
  const kin = t => t.theatre ? 'T' : t.id[0] === 'k' ? 'K' : t.id[0] === 'f' ? 'F' : t.side === 'end' ? t.id[0] : t.side === 'north' ? (t.u < 0 ? 'N0' : 'N1') : 'S' + Math.min(4, Math.floor((t.u + 130) / 90)), C = new Map();
  for (const t of towers) { const k = kin(t); if (!C.has(k)) C.set(k, { k, towers: [], body: null, fine: null, job: null }); C.get(k).towers.push(t); }
  const chunks = [...C.values()];
  const meshOf = (b, name) => { const d = b.done(), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(d.position, 3)); g.setAttribute('aFac', new THREE.BufferAttribute(d.aFac, 4)); g.setAttribute('aN', new THREE.BufferAttribute(d.aN, 4, true)); g.setAttribute('aId', new THREE.BufferAttribute(d.aId, 4)); g.setIndex(new THREE.BufferAttribute(d.index, 1)); g.computeBoundingSphere(); g.computeBoundingBox();
    const m = new THREE.Mesh(g, mats[Q()]); m.name = 'street towers: ' + name; m.renderOrder = -9; m.castShadow = m.receiveShadow = false; m.frustumCulled = false; m.matrixAutoUpdate = false; m.userData.rig = true; m.userData.collide = false; m.raycast = () => {}; return m; };
  for (const c of chunks) { const b = new Buf(); for (const t of c.towers) { body(t, b, sg.rect[t.id]); await slice(); if (dead) return null; } c.body = meshOf(b, c.k); c.tris = b.tris; c.box = c.body.geometry.boundingBox; c.sphere = c.body.geometry.boundingSphere; group.add(c.body); await slice(); }
  // what the page is about now
  let night = null, q0 = Q(), slowAt = -1, hid = new Set(), step = -1, acc = 0; const fr = new THREE.Frustum(), pm = new THREE.Matrix4(), cp = V();
  const mix = (a, b, k) => a + (b - a) * k;
  function shade() {
    const k = night ?? (sU ? sU.k.value : 0); let ch = Math.abs(k - U.k.value) > 1e-4; U.k.value = k;
    if (sU && night === null) { U.amb.value.copy(sU.amb.value); U.sun.value = sU.sun.value; U.sunDir.value.copy(sU.sunDir.value); U.fogC.value.copy(sU.fogC.value); U.fogF.value = sU.fogF.value; }
    else { U.amb.value.set(mix(0.62, 0.11, k), mix(0.63, 0.12, k), mix(0.66, 0.17, k)); U.sun.value = 0.45 * (1 - k); U.fogC.value.set(mix(0.78, 0.06, k), mix(0.83, 0.065, k), mix(0.88, 0.10, k)); U.fogF.value = 185; }
    const d = new Date(typeof clock === 'function' ? clock() : clock), h = d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600, we = d.getDay() % 6 === 0; U.occ.value.set(lit('office', h, we), lit('flats', h, we), lit('hotel', h, we));
    const s = Math.floor((d.getDate() * 24 + h) * 60 * 2) / 2 / 26; if (s !== slowAt) { slowAt = s; U.slow.value = s; ch = true; } return ch;
  }
  // the fine work of a stretch, a tower a frame; let go when it is far behind
  function fine(c, d) {
    const B = BUDGET[q0]; if (!c.fine && !c.job && d < B.near) c.job = { b: new Buf(8192), i: 0 };
    if (c.fine && d > B.far) { group.remove(c.fine); c.fine.geometry.dispose(); c.fine = null; return true; } return false;
  }
  function work() { const c = chunks.filter(c => c.job).sort((a, b) => a.d - b.d)[0]; if (!c) return false; const a = performance.now(); if (c.job.i < c.towers.length) detail(c.towers[c.job.i++], c.job.b); else { c.fine = meshOf(c.job.b, c.k + ' fine'); c.job = null; c.fine.visible = c.body.visible; group.add(c.fine); stat.detailLongest = Math.max(stat.detailLongest, performance.now() - a); return true; } stat.detailLongest = Math.max(stat.detailLongest, performance.now() - a); return false; }
  function update(dt = 0, t) {
    if (dead) return false; const show = street.group ? street.group.visible : true; let ch = group.visible !== show; group.visible = show; if (!show) return ch;
    const q = Q(); if (q !== q0) { q0 = q; for (const c of chunks) for (const m of [c.body, c.fine]) if (m) m.material = mats[q]; ch = true; }
    if ((acc -= dt) <= 0 || (sU && sU.k.value !== U.k.value && night === null)) { acc = 0.5; if (shade()) ch = true; }
    U.time.value = t ?? U.time.value + dt; { const s = Math.floor(U.time.value / 0.75) % 2; if (s !== step) { step = s; U.blink.value = s ? 1 : 0.08; if (U.k.value > 0.3 && towers.some(t => t.beacon)) ch = true; } }
    if (camera) { camera.updateMatrixWorld(); cp.setFromMatrixPosition(camera.matrixWorld); pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); fr.setFromProjectionMatrix(pm);
      for (const c of chunks) { c.d = c.box.distanceToPoint(cp); let on = true; for (const i of [0, 1, 2, 3]) if (fr.planes[i].distanceToPoint(c.sphere.center) < -c.sphere.radius) { on = false; break; } c.body.visible = on; if (c.fine) c.fine.visible = on; if (fine(c, c.d)) ch = true; }
      // an eye inside a tower (the orbit view goes anywhere) sees through it
      for (const t of towers) { const h = t.tiers.some(T => cp.y > T.y0 && cp.y < T.y1 && inside(cp.x, cp.z, pts(T.P))); if (h !== hid.has(t.id)) { h ? hid.add(t.id) : hid.delete(t.id); tab.image.data[(t.index * 8 + 5) * 4 + 3] = h ? 1 : 0; tab.needsUpdate = true; ch = true; } } }
    else for (const c of chunks) { c.d = 0; fine(c, 0); }
    if (work()) ch = true; return ch;
  }
  const state = new Map();
  function setFloorState(id, floor, s) {
    const t = byId.get(id); if (!t || !t.buy) throw new Error(`street towers: no building "${id}" he can buy`); if (!Number.isInteger(floor) || floor < 2 || floor > t.floors) throw new Error(`street towers: ${t.name} has floors 2 to ${t.floors} (1 is the shop), not ${floor}`); if (s != null && !(s in STATES)) throw new Error(`street towers: no such state "${s}"`);
    flo.image.data[t.index * COLS + floor] = s == null ? 0 : STATES[s]; flo.needsUpdate = true; if (!state.has(id)) state.set(id, {}); if (s == null) delete state.get(id)[floor]; else state.get(id)[floor] = s; return true;
  }
  const count = () => { let tris = 0, draws = 0, all = 0; for (const c of chunks) for (const m of [c.body, c.fine]) if (m) { const n = m.geometry.index.count / 3; all += n; if (m.visible) { tris += n; draws++; } } return { triangles: tris, draws, held: all, stretches: chunks.length, textureKB: Math.round((G.image.width ** 2 * 4 * 1.33 + sg.w * sg.h * 4 * 1.33 + 8 * ROWS * 16 + COLS * ROWS) / 1024) }; };
  function check() {
    const out = [], fails = [], L = (ok, s) => { out.push((ok ? 'PASS ' : 'FAIL ') + s); if (!ok) fails.push(s); };
    L(!skipped.length, `${towers.length} towers standing` + (skipped.length ? '; no place for ' + skipped.map(s => `${s.name} (${s.why})`).join(', ') : '')); L(towers.every(t => t.floors >= 15 && t.floors <= 40), 'each 15 to 40 storeys');
    const td = TRAPDOOR, bad = towers.filter(t => t.tiers.some(T => overlap(pts(T.P), td) > 0.3 || overlap(pts(T.P), box4(YARD.yard)) > 0.3 || overlap(pts(T.P), box4(YARD.garage)) > 0.3)); L(!bad.length, 'none over The Trapdoor or the kart courtyard' + (bad.length ? ': ' + bad.map(t => t.name).join(', ') : ''));
    const n = count(), B = BUDGET[q0]; L(n.triangles <= B.triangles && n.draws <= B.draws, `${n.triangles} triangles, ${n.draws} draws now (at most ${B.triangles} and ${B.draws}); textures ${n.textureKB} KB; no lights, no shadows`);
    let lights = 0, cast = 0; group.traverse(o => { if (o.isLight) lights++; if (o.castShadow) cast++; }); L(!lights && !cast, 'no light and no shadow caster in the group');
    L(buy.length >= 4 && buy.every(t => t.board && t.tiers[0].f0 === 2 && t.tiers[t.tiers.length - 1].f1 === t.floors), `${buy.length} buildings he can buy, every floor of them on the front`);
    const pass = !fails.length; return { pass, summary: `street towers: ${pass ? 'PASS' : fails.length + ' FAIL'} — ${towers.length} towers, ${n.triangles} triangles, ${n.draws} draws, built in ${stat.buildMs.toFixed(0)} ms (longest slice ${stat.longest.toFixed(1)})`, lines: out, fails, stat: { ...stat, ...n } };
  }
  function dispose() { dead = true; scene.remove(group); for (const c of chunks) for (const m of [c.body, c.fine]) if (m) m.geometry.dispose(); for (const o of own) o.dispose(); }
  shade(); { const d = performance.now() - s0; stat.buildMs += d; stat.longest = Math.max(stat.longest, d); }
  if (renderer && renderer.compileAsync && camera) { const c0 = performance.now(); await renderer.compileAsync(group, camera, scene).catch(() => {}); stat.compileMs = performance.now() - c0; if (dead) return null; }
  scene.add(group); stat.spanMs = performance.now() - t0;
  const buildings = buy.map(t => ({ id: t.id, name: t.name, address: t.buy.address, floors: t.floors, board: t.board }));
  return { group, update, setNight(x) { night = x == null ? null : Math.min(1, Math.max(0, x)); acc = 0; }, setFloorState, floorStates: id => ({ ...(state.get(id) || {}) }), buildings, towers: towers.map(t => ({ id: t.id, name: t.name, side: t.side, u: t.u, floors: t.floors, top: t.top, theatre: t.theatre, plan: pts(t.tiers[0].P) })), check, dispose, get stats() { return { ...stat, ...count() }; } };
}
// two convex plans: how deep one is in the other (0: apart), metres
export function overlap(A, B) { let best = Infinity; for (const [P, R] of [[A, B], [B, A]]) for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, n = [-(q[1] - p[1]) / L, (q[0] - p[0]) / L], a = P.map(v => v[0] * n[0] + v[1] * n[1]), b = R.map(v => v[0] * n[0] + v[1] * n[1]), d = Math.min(Math.max(...a) - Math.min(...b), Math.max(...b) - Math.min(...a)); if (d <= 0) return 0; best = Math.min(best, d); } return best; }
export const box4 = ([x0, x1, z0, z1]) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
export { makePlan, LOOKS, area, centre, inset, floorArea, CORE_BAY };
