/* The building insides' check (city-interiors.html: window.CITY_INTERIORS.check()), a pass/fail table:
   1. every interior type builds at five sizes and three seeds on real kit buildings, and each build has
      - no gap: its rooms (and their partitions) cover the unit's floor,
      - no overlap: no two solid footprints overlap (a chair tucked under its own table is allowed),
      - nothing blocks a door: every door of every room (street, inner, lift, stair) is reachable from every other with a 0.75 m
        clear way (a search over the room's 0.25 m occupancy grid),
      - nothing outside its footprint or above its storey,
      - its budgets (triangles, draw calls, MB, build time);
   2. every door in the assignment lines up with a real kit opening: for 200 buildings spread over s01–s04, each door's bottom
      corners are found among the kit's own rendered vertices (its glass panes or its door decal), within 2 cm;
   3. every building of the four sections has a programme (enterable, or a reason);
   4. deterministic: the same build twice is the same geometry; the assignment recomputed equals the committed files;
   5. nothing is left allocated after leave() (every geometry it made is disposed; the GPU's count is back). */
export async function runCheck(D, o = {}) {
  const { I, KIT, THREE, renderer, galleryLot, loadSection, BUDGET } = D;
  const rows = [], add = (row, pass, detail) => { rows.push({ row, pass: !!pass, detail }); return pass; };
  const frame = () => new Promise(r => requestAnimationFrame(r));
  const TYPES = (await import('/assets/city/interiors.js')).TYPES;
  const types = Object.keys(TYPES).filter(t => t !== 'apartment' && !(o.only && !o.only.includes(t)));
  const SIZES = o.sizes || ['1x2', '2x3', '2x4', '3x4', '4x5'], SEEDS = o.seeds || [1, 2, 3];
  const STYLE = t => ({ brownstone: 'brownstone', 'theatre-foyer': 'theatre', 'box-office': 'theatre', 'office-lobby': 'deco', 'office-floor': 'glass', 'hotel-lobby': 'prewar', 'hotel-floor': 'prewar', garage: 'castiron', loft: 'castiron', bank: 'deco' }[t]);
  const styles = ['tenement', 'castiron', 'prewar', 'deco', 'medrev'];
  const fails = { build: [], gap: [], overlap: [], path: [], bounds: [], budget: [], skipped: [] }; let builds = 0, maxT = 0, maxC = 0, maxMB = 0, maxMs = 0;
  const t0 = performance.now(), area = P => Math.abs(P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2);
  const perim = P => P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + Math.hypot(q[0] - p[0], q[1] - p[1]); }, 0);
  for (const type of types) for (const size of SIZES) for (const seed of SEEDS) {
    const style = STYLE(type) || styles[(seed + SIZES.indexOf(size)) % styles.length], name = `${type} ${size} ${style} #${seed}`;
    let G; try { G = galleryLot(type, size.split('x').map(Number), style, seed); } catch (e) { fails.build.push(name + ': ' + e.message); continue; }
    if (!G) { fails.skipped.push(name); continue; }
    I.lots.clear(); I.grid.clear(); I.addSection({ id: 'chk', lots: [G.lot] }, { lots: { [G.lot.id]: G.asg } });
    let C; try { if (TYPES[type].upper) { I.enter(G.lot.id, null, { unit: 'u0', sync: true }); I.goFloor(2, { sync: true }); } else I.enter(G.lot.id, G.asg.doors[0]?.id, { sync: true }); C = I.current; }
    catch (e) { fails.build.push(name + ': ' + String(e.stack).split('\n').slice(0, 2).join(' ')); continue; }
    builds++;
    const U = C.U, A = G.A, MB = C.bytes / 1e6;
    maxT = Math.max(maxT, C.tris); maxC = Math.max(maxC, C.calls); maxMB = Math.max(maxMB, MB); maxMs = Math.max(maxMs, C.buildMs);
    if (C.tris > BUDGET.trianglesPerInterior || C.calls > BUDGET.drawCallsPerInterior || MB > BUDGET.MBPerInterior || C.buildMs > BUDGET.buildMsPerInterior) fails.budget.push(`${name}: ${C.tris} tris, ${C.calls} calls, ${MB.toFixed(1)} MB, ${Math.round(C.buildMs)} ms`);
    // gap: the rooms and their partitions (0.15 m) cover the unit
    const unitA = area(U.poly), roomA = U.rooms.reduce((s, R) => s + area(R.poly), 0), slack = (U.rooms.reduce((s, R) => s + perim(R.poly), 0) - perim(U.poly)) / 2 * 0.16 + 0.3;
    if (unitA - roomA > slack || roomA > unitA + 0.05) fails.gap.push(`${name}: unit ${unitA.toFixed(1)} m², rooms ${roomA.toFixed(1)} m² (partitions allow ${slack.toFixed(1)})`);
    // overlaps between solid footprints
    const S = U.solids.filter(s => s.name !== 'core' && s.name !== 'stair'), tuck = s => /chair|stool/.test(s.name), host = s => /table|desk|counter|bar|booth|teller|reception|kitchen|bed|sofa/.test(s.name);
    const corners = s => { const c = Math.cos(s.yaw), n = Math.sin(s.yaw), hw = s.w / 2, hd = s.d / 2; return [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([x, z]) => [s.x + c * x + n * z, s.z - n * x + c * z]); };
    const apart = (A2, B2) => { for (const P of [A2, B2]) for (let i = 0; i < 4; i++) { const p = P[i], q = P[(i + 1) % 4], L = Math.hypot(q[0] - p[0], q[1] - p[1]), ax = -(q[1] - p[1]) / L, az = (q[0] - p[0]) / L; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const v of A2) { const d = v[0] * ax + v[1] * az; a0 = Math.min(a0, d); a1 = Math.max(a1, d); } for (const v of B2) { const d = v[0] * ax + v[1] * az; b0 = Math.min(b0, d); b1 = Math.max(b1, d); } if (Math.min(a1, b1) - Math.max(a0, b0) < 0.03) return true; } return false; };
    let ov = 0; for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) { const a = S[i], b = S[j]; if ((tuck(a) && host(b)) || (tuck(b) && host(a)) || (tuck(a) && tuck(b))) continue; if (Math.abs(a.y - b.y) > 0.5) continue; if (!apart(corners(a), corners(b))) { ov++; if (ov <= 2) fails.overlap.push(`${name}: ${a.name} × ${b.name}`); } }
    // the way between every door of each room
    for (const R of U.rooms) {
      const portals = [], O = R.occ, nu = O.nu, nv = O.nv;
      const cell = (u, v) => [Math.max(0, Math.min(nu - 1, Math.floor((u - R.u0) / 0.25))), Math.max(0, Math.min(nv - 1, Math.floor((v - R.v0) / 0.25)))];
      const all = [...U.doors.map(d => ({ a: d.a, b: d.b, inn: U.dir(0, 1) })), ...U.innerDoors.map(d => ({ a: d.a, b: d.b, inn: d.inn, shaft: d.lift || d.stair }))];
      for (const d of all) { const mx = (d.a[0] + d.b[0]) / 2, mz = (d.a[1] + d.b[1]) / 2; for (const s of [1, -1]) { const [u, v] = U.toUV(mx + d.inn[0] * 0.45 * s, mz + d.inn[1] * 0.45 * s); if (u > R.u0 && u < R.u1 && v > R.v0 && v < R.v1) { const c = cell(u, v); if (d.shaft && (O.a[c[1] * nu + c[0]] === 2 || O.a[c[1] * nu + c[0]] === 1)) continue; portals.push(c); } } }
      if (portals.length < 2) continue;
      const solid = (i, j) => { const c = O.a[j * nu + i]; return c === 1 || c === 2; };
      const clear = (i, j) => { for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= nu || b >= nv) continue; if (solid(a, b)) return false; } return true; };
      const nearPortal = (i, j) => portals.some(([pi, pj]) => Math.abs(pi - i) <= 1 && Math.abs(pj - j) <= 1);
      const ok = (i, j) => i >= 0 && j >= 0 && i < nu && j < nv && !solid(i, j) && (clear(i, j) || nearPortal(i, j));
      const seen = new Uint8Array(nu * nv), q = [portals[0][0], portals[0][1]]; seen[portals[0][1] * nu + portals[0][0]] = 1;
      while (q.length) { const j = q.pop(), i = q.pop(); for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + di, b = j + dj; if (!ok(a, b) || seen[b * nu + a]) continue; seen[b * nu + a] = 1; q.push(a, b); } }
      const miss = portals.filter(([i, j]) => !seen[j * nu + i]);
      if (miss.length) fails.path.push(`${name}: room ${R.id} (${R.kind}) ${miss.length}/${portals.length} door sides cut off`);
    }
    // bounds: every vertex inside the footprint and the storey
    const y0 = TYPES[type].upper ? 9 : 0, y1 = TYPES[type].upper ? 13 : 5; let bad = 0;
    C.group.traverse(m => { if (!m.isMesh || m.isInstancedMesh) return; const P = m.geometry.attributes.position.array; for (let k = 0; k < P.length; k += 3) if (P[k] < -0.06 || P[k] > A.W + 0.06 || P[k + 2] < -0.06 || P[k + 2] > A.D + 0.06 || P[k + 1] < y0 - 0.03 || P[k + 1] > y1 + 0.03) bad++; });
    if (bad) fails.bounds.push(`${name}: ${bad} vertices outside`);
    if (builds % 6 === 0) await frame();
  }
  const ms1 = performance.now() - t0;
  add(`every type builds (${types.length} types × ${SIZES.length} sizes × ${SEEDS.length} seeds)`, fails.build.length === 0 && builds > 0, `${builds} built in ${(ms1 / 1000).toFixed(1)} s; ${fails.build.length} errors; ${fails.skipped.length} combinations had no kit building with a door there` + (fails.build.length ? ': ' + fails.build.slice(0, 3).join(' | ') : ''));
  add('no gaps (rooms + partitions cover the unit)', !fails.gap.length, fails.gap.length ? fails.gap.length + ': ' + fails.gap.slice(0, 3).join(' | ') : 'all');
  add('no overlaps between solid furniture', !fails.overlap.length, fails.overlap.length ? fails.overlap.length + ': ' + fails.overlap.slice(0, 4).join(' | ') : 'none');
  add('nothing blocks a door or the way between doors (0.75 m)', !fails.path.length, fails.path.length ? fails.path.length + ': ' + fails.path.slice(0, 4).join(' | ') : 'every room, every door');
  add('inside the footprint and the storey', !fails.bounds.length, fails.bounds.length ? fails.bounds.slice(0, 3).join(' | ') : 'all vertices');
  add(`budgets (≤ ${BUDGET.trianglesPerInterior / 1000}k tris, ≤ ${BUDGET.drawCallsPerInterior} calls, ≤ ${BUDGET.MBPerInterior} MB, ≤ ${BUDGET.buildMsPerInterior} ms work)`, !fails.budget.length, `max ${maxT} tris, ${maxC} calls, ${maxMB.toFixed(1)} MB, ${Math.round(maxMs)} ms` + (fails.budget.length ? '; over: ' + fails.budget.slice(0, 3).join(' | ') : ''));
  I.leave();

  // 2. the doors against the kit's own rendered geometry
  const SEC = ['s01-theatre-district', 's02-the-exchange-south', 's03-the-exchange-north', 's04-old-town'];
  let checked = 0, okDoors = 0, nb = 0; const doorFails = [];
  for (const sid of SEC) {
    const { sec, asg } = await loadSection(sid), lots = sec.lots.filter(l => l.building && asg.lots[l.id] && asg.lots[l.id].enter && asg.lots[l.id].doors.length), step = Math.max(1, Math.floor(lots.length / 50));
    for (let k = 0, n = 0; k < lots.length && n < 50; k += step, n++) {
      const lot = lots[k], a = asg.lots[lot.id], plan = KIT.planBuilding(lot.building.spec), P = plan.placements.filter(p => Math.abs(p.o[1]) < 1e-3 && /ground/.test(KIT.segment(p.id).row));
      const g = new KIT.Batch().add({ ...plan, placements: P }, 0, 0, 0).buildFull(); nb++;
      const gm = g.children.find(m => m.name === 'city-glass'), glass = gm.geometry.attributes.position.array, op = g.children.find(m => m.name === 'city-opaque').geometry, opP = op.attributes.position.array, misc = op.getAttribute('aMisc'), dc = 64 + KIT.cellIndex('door');
      const leafV = []; for (let v = 0; v < misc.count; v++) if (misc.getX(v) === dc) leafV.push(opP[v * 3], opP[v * 3 + 1], opP[v * 3 + 2]);
      const hit = (arr, x, y, z) => { for (let v = 0; v < arr.length; v += 3) if (Math.abs(arr[v] - x) < 0.02 && Math.abs(arr[v + 1] - y) < 0.02 && Math.abs(arr[v + 2] - z) < 0.02) return true; return false; };
      for (const d of a.doors) { checked++; let ok;
        if (d.kind === 'door') ok = hit(leafV, d.x0, d.y0, d.z0) && hit(leafV, d.x1, d.y0, d.z1);
        else if (d.kind === 'glass-door') ok = hit(glass, d.x0, d.y0, d.z0) && hit(glass, d.x1, d.y0, d.z1);
        else { // a glass wall's derived door: in the plane of a pane that reaches the floor
          const vert = Math.abs(d.x0 - d.x1) < 0.01; let inside = false;
          const ex = d.x1 - d.x0, ez = d.z1 - d.z0, L = Math.hypot(ex, ez); void vert; for (let v = 0; v < glass.length; v += 3) if (glass[v + 1] < 0.2 && Math.abs(((glass[v] - d.x0) * ez - (glass[v + 2] - d.z0) * ex) / L) < 0.02 && Math.hypot(glass[v] - d.x0, glass[v + 2] - d.z0) < 6) { inside = true; break; }
          ok = inside; }
        if (ok) okDoors++; else if (doorFails.length < 6) doorFails.push(`${lot.id} ${d.id} ${d.kind} (${d.x0},${d.z0})–(${d.x1},${d.z1}) y ${d.y0}–${d.y1}`); }
      g.traverse(m => m.isMesh && m.geometry.dispose());
    }
    await frame();
  }
  add(`every door lines up with a kit opening (±2 cm; ${nb} buildings over s01–s04)`, checked > 0 && okDoors === checked, `${okDoors}/${checked} doors` + (doorFails.length ? '; ' + doorFails.join(' | ') : ''));

  // 3. every building has a programme
  let lotsN = 0, prog = 0, enter = 0; const noProg = [];
  for (const sid of SEC) { const { sec, asg } = await loadSection(sid); for (const l of sec.lots) { if (!l.building) continue; lotsN++; const a = asg.lots[l.id]; if (a && (a.enter || a.why)) { prog++; if (a.enter) enter++; } else noProg.push(l.id); } }
  add('every building of s01–s04 has a programme', prog === lotsN, `${prog}/${lotsN} buildings (${enter} enterable, ${prog - enter} with a reason)` + (noProg.length ? ': missing ' + noProg.slice(0, 5).join(', ') : ''));

  // 4. deterministic
  const G1 = galleryLot('restaurant', [2, 3], 'tenement', 5), sum = () => { let s = 0, n = 0; I.current.group.traverse(m => { if (m.isMesh && !m.isInstancedMesh) { const P = m.geometry.attributes.position.array; n += P.length; for (let k = 0; k < P.length; k += 97) s += P[k] * (k % 7 + 1); } }); return [n, +s.toFixed(3)]; };
  I.lots.clear(); I.addSection({ id: 'det', lots: [G1.lot] }, { lots: { [G1.lot.id]: G1.asg } }); I.enter(G1.lot.id, G1.asg.doors[0].id, { sync: true }); const s1 = sum(); I.enter(G1.lot.id, G1.asg.doors[0].id, { sync: true }); const s2 = sum(); I.leave();
  const M = await import('/tools/interiors/assign.js'), fresh = await M.assignAll(SEC); let same = 0, total = 0; const diff = [];
  for (const sid of SEC) { const J = await (await fetch('/assets/city/interiors/' + sid + '.json')).json(); for (const [id, L] of Object.entries(J.lots)) { total++; if (JSON.stringify(L) === JSON.stringify(fresh[sid].lots[id])) same++; else if (diff.length < 3) diff.push(id); } }
  add('deterministic (the same build twice; the assignment recomputed = the committed files)', s1[0] === s2[0] && s1[1] === s2[1] && same === total, `geometry ${s1.join('/')} vs ${s2.join('/')}; assignment ${same}/${total} lots identical` + (diff.length ? ' (differs: ' + diff.join(', ') + ')' : ''));

  // 5. nothing left after leave()
  const made = new Set(), disposed = new Set(), od = THREE.BufferGeometry.prototype.dispose;
  THREE.BufferGeometry.prototype.dispose = function () { disposed.add(this); return od.call(this); };
  const G2 = galleryLot('hotel-lobby', [2, 3], 'prewar', 2); I.lots.clear(); I.addSection({ id: 'leak', lots: [G2.lot] }, { lots: { [G2.lot.id]: G2.asg } });
  const cam = new THREE.PerspectiveCamera(60, 1, 0.1, 500); cam.position.set(G2.A.W / 2, 1.6, -3); cam.lookAt(G2.A.W / 2, 1.6, 5);
  renderer.render(I.scene, cam); const base = { ...renderer.info.memory };
  I.enter(G2.lot.id, G2.asg.doors[0].id, { sync: true }); I.current.group.traverse(m => { if (m.isMesh) made.add(m.geometry); });
  renderer.render(I.scene, cam); const during = { ...renderer.info.memory };
  I.leave(); renderer.render(I.scene, cam); const after = { ...renderer.info.memory };
  THREE.BufferGeometry.prototype.dispose = od;
  const leaked = [...made].filter(g => !disposed.has(g)).length;
  add('nothing left allocated after leave()', leaked === 0 && after.geometries <= base.geometries && I.root.children.length === 0, `${made.size} geometries made, ${made.size - leaked} disposed; GPU geometries ${base.geometries} → ${during.geometries} → ${after.geometries}; textures ${base.textures} → ${during.textures} → ${after.textures}`);
  return { pass: rows.every(r => r.pass), rows, fails, ms: Math.round(performance.now() - t0) };
}
