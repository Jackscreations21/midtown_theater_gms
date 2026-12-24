# What Elsewhere would like from the building

1. **Switch it on.** `venue.json`, `attractions.vr.ready: true`. Nothing else is needed for the room, the visitors and his own game: tried in a scratch copy of `trapdoor-extras` with only that changed, through `trapdoor.html`.
2. **The tickets** are right as they are: `crowd.js` already sells this room by its rule. `book.js` (`broken(book, visits)`) reads the rule back for a check.
3. **How a body moves with a headset on** (optional; it is much better with it). Until these lines are in, players hold the controllers up before them in the `aim` pose, duck with `crouch` and walk the plank with the ordinary walk.
   With them they slash, cast, ward, flinch, sweep an arm through the water and edge along the plank with their arms out, at the very moment the screen shows it. The module looks at `folk.js`'s `POSES` for `vr-ready` and uses them by itself. Tried in a copy. It adds about 870 frames a body to the table of bones.
   - `assets/trapdoor/folk.js`:

   ```js
   import { MOVES as VR, ONCE as VR_ONCE, STRIDES as VR_STRIDES, LOOPS as VR_LOOPS } from './vr/moves.js';
   // CLIP:   …, ...Object.fromEntries(Object.keys(VR).map(n => [n, VR[n].clip]))
   // SPARE:  …, ...Object.fromEntries(Object.values(VR).map(m => [m.clip, 'TD_Aim']))
   // MOVES:  add ...VR_STRIDES        ONCE:  add ...VR_ONCE
   // in body(), before `else if (ONCE.has(q.pose))`:
   else if (VR_LOOPS.includes(q.pose)) M.t[i] = q.since || 0;
   ```
   - `assets/city/people.js`: `import { MOVES as VR, figure as vrFigure, lift as vrLift } from '../trapdoor/vr/moves.js';` and at the end of `trapdoorPoses`:

   ```js
   for (const n in VR) { const m = VR[n], q = []; make(m.clip, m.dur, !!m.loop, t => { vrFigure(n, t, q); const [l, r] = vrLift(n, t); feet(q[0], [0.03, l, q[3]], [-0.03, r, -q[4]]); lean(q[1]); turn('spine_02', Y, q[2]); armIK(S, pose, W, 'r', V(q[5] * k, q[6] * k, q[7] * k), V(-0.7, -0.8, -0.3), V(0, 0.25, 1), V(1, 0, 0)); armIK(S, pose, W, 'l', V(q[8] * k, q[9] * k, q[10] * k), V(0.7, -0.8, -0.3), V(0, 0.25, 1), V(-1, 0, 0)); }); if (m.stride) S.clips[m.clip].stride = m.stride; }
   ```
4. **Where a head really is** (optional): `ctx.people.head(visit, i)` → `{ at: [x, y, z], yaw, pitch }`, the head's joint in the floor's frame, or `null`. Used when it is there. Without it a headset sits where the mean of a man's and a woman's head is, up to 3 cm high or low.
   - `folk.js`, beside `scaleOf`:

   ```js
   headOf(key, kid) { const g = kid ? G.child : G.grown, c = g.c, M = c.m, i = g.slot.get(key); if (i === undefined || !g.used.has(i)) return null; const s = S(c, i), I = P._internal, cl = s.clips[c.clipNames[M.clip[i]]], W = s._hw ??= { W: new Float32Array(s.nJ * 16), p: new Float32Array(I.poseSize(s)), v: new THREE.Vector3(), q: new THREE.Quaternion(), r: s.restWorldQ[s.idx.Head].clone().invert(), m: new THREE.Matrix4(), f: new THREE.Vector3() }; I.fk(s, I.sampleClip(s, cl, M.t[i], W.p), W.W); I.jointWorldPos(s, W.W, 'Head', W.v).multiplyScalar(M.sc[i]); W.f.set(0, 0, 1).applyQuaternion(W.q.setFromRotationMatrix(W.m.fromArray(W.W, s.idx.Head * 16)).multiply(W.r)); const y = M.yaw[i], a = Math.cos(y), b = Math.sin(y); return { at: [M.x[i] + a * W.v.x + b * W.v.z, M.y[i] + W.v.y, M.z[i] - b * W.v.x + a * W.v.z], yaw: y + Math.atan2(W.f.x, W.f.z), pitch: -Math.asin(W.f.y) }; },
   ```
   - `floor.js`, in `people`: `head: (v, i) => { const h = F.host.folk && F.host.folk.headOf ? F.host.folk.headOf(`${v.id}|${i}`, v.kids && v.kids[i]) : null; if (h) h.at[1] -= Y; return h; },`
5. **The staff.** Six posts. `vr-host-1`, `-2`, `-3` have `pose(t, out)` and `self: true`: whoever draws them must use `post.pose`, because the headsets are drawn in their hands. Each has two bays (1 and 2, 3 and 6, 4 and 5). `vr-desk` stands behind the pod.
   `vr-care` and `vr-cleaner` are for busy hours. `staff/floors.json` wants this room's solids and posts (`tests/bake.mjs`).
6. **The lobby's photo wall.** `ctx.best('shard' | 'plank' | 'reef' | 'hex', score)` and `ctx.feat('result', score, { game, name, record })` at the end of a round of his, `ctx.photo(words)` when it is his best yet; each is left out where the function is missing.
   For the visitors nothing is sent as his: `bestOf(visit)` in `index.js` is pure and gives a party's best of each game with the second it was over, for `records.js` to read. (For a worker without three.js: the same from `sessions.js` and `games.js`.)
7. **Money.** `counters()`: `visitors`, `sessions`, `playing`, `rounds`, `plays`, `cleanings`, one a game, `his`.
