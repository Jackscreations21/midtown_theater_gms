// THE TRAPDOOR'S PEOPLE: their bodies. Two instanced crowds of the city's people (grown and children), lit like the building and not by the
// theatre's rig, handed out by name: every frame begin(), then body(key, look) once for everybody who is about, then end(dt, camera). Whoever
// was not named goes back in the cupboard. Nobody decides anything here: where they are comes from the crowd's plan and the modules' pose().
const CLIP = { stand: 'Idle_Loop', talk: 'Idle_Talking_Loop', fold: 'Idle_FoldArms_Loop', read: 'Idle_FoldArms_Loop', think: 'Idle_FoldArms_Loop', phone: 'Idle_TalkingPhone_Loop', reach: 'Interact', work: 'Interact', point: 'Idle_Talking_Loop', crouch: 'Crouch_Idle_Loop', cheer: 'Clap_Loop', dance: 'Dance_Loop', drink: 'Consume', yes: 'Yes', no: 'Idle_No_Loop', rail: 'Idle_Rail_Loop', drive: 'Driving_Loop',
  walk: 'Walk_Loop', jog: 'Jog_Fwd_Loop', run: 'Sprint_Loop', carry: 'Walk_Carry_Loop', push: 'Push_Loop', 'stairs-up': 'Stairs_Up_Loop', 'stairs-down': 'Stairs_Down_Loop', sit: 'Sitting_Rest_Loop', 'sit-talk': 'Sitting_Talking_Loop', 'sit-lean': 'Sitting_Lean_Loop', 'sit-cross': 'Sitting_Crossed_Loop',
  bowl: 'TD_Bowl', putt: 'TD_Putt', aim: 'TD_Aim', 'axe-throw': 'TD_AxeThrow', 'dart-throw': 'TD_DartThrow', 'aim-walk': 'Walk_Carry_Loop' }, SPARE = { TD_Bowl: 'Interact', TD_Putt: 'Crouch_Idle_Loop', TD_Aim: 'Push_Loop', TD_AxeThrow: 'Interact', TD_DartThrow: 'Interact' };
const MOVES = new Set(['walk', 'jog', 'run', 'carry', 'push', 'stairs-up', 'stairs-down', 'aim-walk']), SITS = new Set(['sit', 'sit-talk', 'sit-lean', 'sit-cross', 'drive']), ONCE = new Set(['bowl', 'putt', 'yes', 'axe-throw', 'dart-throw']);
export const POSES = Object.keys(CLIP);
export async function makeFolk({ THREE, renderer, scene, camera, origin, adults = 80, children = 30, staff = 0, seed = 90210 }) {
  const P = await import('../city/people.js'); await P.loadPeople({});
  const U = { up: { value: new THREE.Color(0.95, 0.93, 0.9) }, dn: { value: new THREE.Color(0.42, 0.38, 0.34) }, key: { value: new THREE.Color(0.55, 0.5, 0.42) } };
  const patch = m => { if (m.userData.escP) return; m.userData.escP = true; const f = m.onBeforeCompile, k = m.customProgramCacheKey; m.userData.noWorklight = true; m.onBeforeCompile = (s, r) => { f(s, r); s.uniforms.eUp = U.up; s.uniforms.eDn = U.dn; s.uniforms.eKey = U.key; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 eUp; uniform vec3 eDn; uniform vec3 eKey;').replace('#include <lights_fragment_begin>', '').replace('#include <lights_fragment_maps>', '').replace('#include <lights_fragment_end>', '').replace('#include <opaque_fragment>', 'vec3 nW = inverseTransformDirection(normal, viewMatrix); outgoingLight = diffuseColor.rgb * (mix(eDn, eUp, nW.y * 0.5 + 0.5) + eKey * max(dot(nW, normalize(vec3(0.3, 0.8, 0.35))), 0.0));\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => k() + '/escape'; };
  const mk = (n, name, o) => { const c = P.crowd(n, { mode: 'stand', midDist: 13, nearPool: 4, poolDist: 5, ...o }); c._sim = () => {}; c.group.name = 'trapdoor: ' + name; c.group.position.set(...origin); c.group.userData.rig = c.group.userData.trapdoor = true; for (const b of c.buckets) patch(b.mesh.material); scene.add(c.group); c.group.updateMatrixWorld(true);
    return { c, name, slot: new Map(), free: Array.from({ length: n }, (_, i) => n - 1 - i), used: new Set() }; };
  const G = { grown: mk(adults, 'visitors', { seed, context: 'city', lookOpts: {} }), child: mk(children, 'children', { seed: seed + 1, context: 'city', lookOpts: { ageGroup: 'child' } }) }; if (staff) G.staff = mk(staff, 'staff', { seed: seed + 2, lookOpts: { uniform: 'stagehand', ageGroup: 'adult' }, nearPool: 3 });
  for (const c of [G.grown.c]) for (let i = 0; i < c.n; i++) if (c.m.sex[i] > 1) c.m.kid = true;
  const S = (c, i) => c.L.sexes[P.TYPES[c.m.sex[i]]]; let t = 0;
  const F = { groups: Object.values(G).map(g => g.c.group), light: U, sets: G, shown: true, full: 0,
    begin(secs) { t = secs; for (const k in G) { G[k].used.clear(); G[k].c.m.y.fill(-900); } F.full = 0; },
    // q: { x, y, z, yaw, pose, d, since, prop } in the building's frame (y the feet, or the seat's top); kid, staff: which cupboard
    body(key, q, kid, isStaff) {
      const g = isStaff && G.staff ? G.staff : kid ? G.child : G.grown, c = g.c, M = c.m; let i = g.slot.get(key); if (i === undefined) { if (!g.free.length) { F.full++; return -1; } i = g.free.pop(); g.slot.set(key, i); } g.used.add(key);
      const s = S(c, i); let n = CLIP[q.pose] || CLIP.stand; if (!s.clips[n]) n = SPARE[n] || CLIP.stand; const cl = s.clips[n]; M.x[i] = q.x; M.y[i] = q.y || 0; M.z[i] = q.z; M.yaw[i] = q.yaw || 0; M.clip[i] = c.ci[n]; M.clipB[i] = -1; M.wB[i] = 0;
      if (SITS.has(q.pose)) { const o = P.seatOffset(s, M.sc[i]); M.x[i] += Math.sin(M.yaw[i]) * (o.z || 0); M.z[i] += Math.cos(M.yaw[i]) * (o.z || 0); M.y[i] = (q.y || 0) + (o.y || 0); }
      if (MOVES.has(q.pose)) M.t[i] = (q.d || 0) / Math.max(0.05, (cl.stride || 1.3) * M.sc[i]) * cl.dur; else if (ONCE.has(q.pose)) M.t[i] = Math.min(cl.dur - 0.01, Math.max(0, q.since || 0)); else if (q.pose === 'reach' || q.pose === 'work' || q.pose === 'drink') M.t[i] = Math.min(cl.dur, (t + i * 0.7) % (cl.dur + 1.6)); else M.t[i] = t + i * 1.37; return i; },
    isNear(key, kid) { const g = kid ? G.child : G.grown, i = g.slot.get(key); return i !== undefined && g.c.pool.has(i); },
    end(dt, cam) { for (const k in G) { const g = G[k]; for (const [q, i] of g.slot) if (!g.used.has(q)) { g.slot.delete(q); g.free.push(i); } g.c.update(dt, cam); for (const e of g.c.pool.values()) if (!e.pat) { e.pat = true; e.p.group.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) if (m.isMeshStandardMaterial) patch(m); o.userData.rig = o.userData.noCollide = true; }); } } },
    // how big the body is that somebody was given: 1 is a grown body's own size (1.79 m); a child's body is 0.83 of it at its 1. null: not drawn
    scaleOf(key, kid) { const g = kid ? G.child : G.grown, i = g.slot.get(key); return i === undefined ? null : g.c.m.sc[i] * (g.c.m.sex[i] > 1 ? 0.83 : 1); },
    // the light on them, by hand ([r, g, b] each): a module's dark room (ctx.people.light)
    lit(up, dn, key) { U.up.value.setRGB(...up); U.dn.value.setRGB(...dn); U.key.value.setRGB(...key); },
    level(a) { U.up.value.setRGB(0.95 * a, 0.93 * a, 0.9 * a); U.dn.value.setRGB(0.42 * a, 0.38 * a, 0.34 * a); U.key.value.setRGB(0.55 * a, 0.5 * a, 0.42 * a); },
    async warm() { for (const g of F.groups) await renderer.compileAsync(g, camera, scene); for (const k in G) await G[k].c.warmNear(renderer, camera, scene, m => { if (m.isMeshStandardMaterial) patch(m); }); }, dispose() { for (const k in G) G[k].c.dispose(); }, drawn: () => Object.values(G).reduce((n, g) => n + g.used.size, 0) };
  return F;
}
