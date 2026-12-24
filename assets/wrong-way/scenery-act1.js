/* WRONG WAY, ACT ONE: THE SETS  (assets/wrong-way/scenery-act1.js)
   The nine sets of Act One and every change between them, for the Van Wezel's stage.

     const act1 = await (await import('./assets/wrong-way/scenery-act1.js')).build({ THREE, textureLoader, renderer });
     act1.group.position.set(77, 2.557, 0); scene.add(act1.group);          // the frame of assets/understudy/scenery.js's api.group
     act1.setScene('ww-spoken-act1-scene1', t);  act1.update(dt);

   setScene(id, t): t runs over the item's recording and straight on into the change after it, so (scene 1, 360) is 12.7 s into its
   change; the changes also have ids of their own, 'ww-act1-change1' … 'ww-act1-change8', t from 0. It is a pure function: the same
   id and t always give the same stage. update(dt) only carries t on (update(dt, false): the ambience without the clock) and paints
   what flickers. No timers, no lights: the practicals are glowing meshes with setLevel(0..1).

   Files: act1-plan.js (the ground plan, the marks, the stores), act1-kit.js (materials, geometry), act1-pieces-a.js and -b.js. */
import { STAGE, SCENES, POSE, STORE, OUT, HIGH, MARKS, D2R, setZ, LEAD } from './act1-plan.js';
import { makeKit } from './act1-kit.js';
import { makeCommon, buildA } from './act1-pieces-a.js';
import { buildB } from './act1-pieces-b.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = u => { u = clamp(u); return u * u * (3 - 2 * u); }, span = (t, a, b) => ease((t - a) / (b - a));

/* What hangs, on which line set (counted from 1, as the fly panel does). The piece's own bottom is `foot` over the deck when it plays. */
export const FLOWN = {
  busPole: [6, 'BUS STOP POLE'], rollDoor: [4, 'GARAGE ROLL-UP DOOR'], shelter: [8, 'BUS SHELTER'], streetlamp: [10, 'STREETLAMP'], bulb: [7, 'BARE BULB'], neon: [12, 'COCKTAILS NEON'], pierLamp: [15, 'PIER LAMP'], blind: [17, 'VENETIAN BLIND'],
  seal: [20, 'FLAGS AND SEAL PANEL'], sky: [21, 'APRIL SKY'], trav: [22, 'BLACK TRAVELLER'], harbour: [48, 'HARBOUR CLOTH'],
};
/* THE TRACKS: piece → [change, t0, t1, [waypoints X Z angle], …]. A piece stands at its last waypoint until its next track. */
function plot() {
  const T = {}, S = STORE, start = {}; const tr = (p, c, t0, t1, ...w) => (T[p] || (T[p] = [])).push({ c, t0, t1, w });
  const RW = [-16.9, -1.72], RS = [-10.2, -1.66];                      // the crew's way from the store beyond the stair hole, round its downstage end
  const on = (p, c, t0, t1, via = []) => tr(p, c, t0, t1, S[p], [S[p][0], -1.72], RW, RS, ...via, POSE[p]), off = (p, c, t0, t1, via = []) => tr(p, c, t0, t1, POSE[p], ...[...via, RS, RW, [S[p][0], -1.72]].map(q => [q[0], q[1], S[p][2]]), S[p]);
  const fly = (p, c, t0, t1, a, b) => tr(p + '^', c, t0, t1, [a && (HIGH[p] || OUT)], [b && (HIGH[p] || OUT)]);
  for (const p in POSE) start[p] = S[p] || POSE[p];
  start.house = POSE.house; start.porch = POSE.porch; 
  // 1: the house goes up and off right behind the masking line; the bus stop
  tr('house', 1, 5, 16.5, POSE.house, [-.3, -11.85]); tr('house', 1, 16.5, 35, [-.3, -11.85], S.house); tr('porch', 1, 3, 15, POSE.porch, [8.6, -1.52], S.porch); tr('liquor', 1, 10, 24, S.liquor, POSE.liquor);
  on('busBench', 1, 7, 34, [[-4, -1.15]]); on('busBin', 1, 12, 39, [[-6, -1.2]]); for (const [p, a, b] of [['shelter', 22, 35], ['busPole', 24, 37], ['streetlamp', 24, 39]]) fly(p, 1, a, b, OUT, 0); fly('trav', 1, 0, 7, 0, OUT); fly('trav', 1, 28, 38, OUT, 0);
  // 2: the garage, from up left to centre behind the black, then down through it; the crew dress it
  for (const [p, b] of [['shelter', 11], ['busPole', 11], ['streetlamp', 14]]) fly(p, 2, 0, b, 0, OUT); off('busBin', 2, 0, 27, [[-6, -1.2]]); off('busBench', 2, 5, 33, [[-4, -1.15]]); tr('liquor', 2, 3, 17, POSE.liquor, S.liquor);
  tr('garage', 2, 2, 22, S.garage, [3, -11.05], S.garageUp); tr('gap', 2, 21, 27, [0], [3.5]); tr('garage', 2, 26, 40, S.garageUp, POSE.garage); tr('gap', 2, 40, 47, [3.5], [0]); fly('rollDoor', 2, 44, 54, OUT, 0);
  const dress = [['drums', 6, 44, [[-4, -1.35], [1.9, -1.35]]], ['ampBass', 9.5, 47, [[-4.6, -1.35], [-2.7, -3.3]]], ['ampTwo', 14.5, 51, [[-3.6, -1.35], [-1.9, -3.0], [-.4, -4.75]]], ['couch', 16, 52, [[-3, -1.35]]], ['crate', 19.5, 54, [[-5, -1.35]]], ['ampBottle', 27, 59, [[-1, -1.35], [1.1, -1.6]]], ['dogBed', 30, 59.8, [[-1, -1.35]]]]; for (const [p, a, b, v] of dress) on(p, 2, a, b, v);
  const RIDE = ['couch', 'ampBottle', 'ampTwo', 'ampBass', 'dogBed', 'crate', 'drums'];
  const garage = (c, t0, t1, ...w) => { tr('garage', c, t0, t1, ...w); for (const p of RIDE) if (!(p === 'drums' && c > 3)) { const d = [POSE[p][0] - POSE.garage[0], POSE[p][1] - POSE.garage[1], POSE[p][2]]; tr(p, c, t0, t1, ...w.map(q => [q[0] + d[0], q[1] + d[1], d[2]])); } };
  // 3: the garage up and masked; the bar from the right
  fly('rollDoor', 3, 0, 7, 0, OUT); tr('gap', 3, 0, 5, [0], [3.5]); garage(3, 4, 18, POSE.garage, S.garageUp); tr('gap', 3, 18, 25, [3.5], [0]); tr('bar', 3, 21, 38, S.bar, [-7, -2.95, 0], POSE.bar);
  on('phoneCorner', 3, 0, 36, [[-3, -1.1], [3.2, -1.4]]); on('jukebox', 3, 3, 38, [[-3, -1.0], [1.6, -1.3]]); on('corridor', 3, 12, 44, [[-7, -1.6]]); tr('barDoor', 3, 27, 42, S.barDoor, [8.8, -1.25], POSE.barDoor); fly('neon', 3, 30, 42, OUT, 0);
  // 4: the bar off right, the door struck, nothing; then the court from upstage centre
  fly('neon', 4, 0, 10, 0, OUT); tr('bar', 4, 10, 26, POSE.bar, [-4.6, -1.95, 0], [-8, -2.3, 0], S.bar); tr('barDoor', 4, 3, 16, POSE.barDoor, [8.8, -1.25, 0], S.barDoor); off('corridor', 4, 0, 28, [[-7, -1.6]]); off('jukebox', 4, 14, 48, [[1.6, -1.3], [-3, -1.0]]); off('phoneCorner', 4, 16, 51, [[3.2, -1.4], [-3, -1.0]]);
  tr('drums', 4, 6, 26, [POSE.drums[0], POSE.drums[1] - 7.4, POSE.drums[2]], [1.6, -9.0], [-4.2, -9.0], [-5.2, -11], S.drumsUp);
  tr('court', 4, 6, 24, S.court, S.courtUp); tr('gap', 4, 24, 29, [0], [3.3]); tr('court', 4, 28, 37, S.courtUp, POSE.court); tr('gap', 4, 37, 43, [3.3], [0]); fly('seal', 4, 40, 51, OUT, 0); on('tablePros', 4, 18, 53, [[-3, -1.6]]); on('tableDef', 4, 23, 55); on('gallery', 4, 32, 59.5, [[-7.4, -1.4]]);
  // 5: the court up and off; Atlantic Avenue
  fly('seal', 5, 0, 8, 0, OUT); off('gallery', 5, 0, 26, [[-7.4, -1.4]]); off('tableDef', 5, 4, 31); off('tablePros', 5, 6, 40, [[-3, -1.6]]); tr('gap', 5, 4, 9, [0], [3.3]); tr('court', 5, 8, 17, POSE.court, S.courtUp); tr('gap', 5, 17, 22, [3.3], [0]); tr('court', 5, 18, 36, S.courtUp, S.court);
  fly('sky', 5, 22, 35, OUT, 0); tr('shop', 5, 14, 32, S.shop, POSE.shop); tr('plyA', 5, 13, 34, S.plyA, [4, -1.35], [.6, -1.35], POSE.plyLean); tr('plyB', 5, 14, 32, S.plyB, POSE.plyB);
  tr('street', 5, 16, 42, S.street, [-10, -1.3, 0], POSE.street); on('streetBench', 5, 26, 49.8); on('lamppost', 5, 12, 43, [[-4.2, -1.3]]); on('newsBox', 5, 19, 46, [[-4.3, -1.35]]);
  // 6: back to the garage, 1993
  fly('sky', 6, 0, 9, 0, OUT); tr('shop', 6, 0, 17, POSE.shop, S.shop); tr('plyA', 6, 0, 17, POSE.plyA, off2(S.shop, POSE.plyA, POSE.shop)); tr('plyB', 6, 0, 17, POSE.plyB, off2(S.shop, POSE.plyB, POSE.shop)); off('newsBox', 6, 0, 26, [[-5, -1.4]]); off('lamppost', 6, 3, 31, [[-4.2, -1.3]]); off('streetBench', 6, 9, 37); tr('street', 6, 14, 38, POSE.street, [-10, -1.3, 0], S.street);
  tr('gap', 6, 7, 12, [0], [3.5]); garage(6, 11, 25, S.garageUp, POSE.garage); tr('gap', 6, 25, 31, [3.5], [0]); fly('bulb', 6, 24, 34, OUT, 0); fly('rollDoor', 6, 28, 38, OUT, 0);
  // 7: the garage off for good; the apartment from the right, in two halves that lock at the middle
  fly('bulb', 7, 0, 7, 0, OUT); fly('rollDoor', 7, 0, 7, 0, OUT); fly('trav', 7, 0, 7, 0, OUT); garage(7, 6, 18, POSE.garage, S.garageUp); garage(7, 18, 38, S.garageUp, [10, -11.6], S.garage);
  tr('aptLeft', 7, 12, 33, S.aptLeft, [-6.4, -5.3], POSE.aptLeft); tr('aptRight', 7, 18, 37, S.aptRight, [-7.0, -7.6], POSE.aptRight); fly('trav', 7, 38, 47, OUT, 0); fly('blind', 7, 37, 46, OUT, 0);
  tr('aptRug', 7, 8, 33.5, S.aptRug, [-16.3, -1.5, 90], [-9.4, -1.1, 90], [-2.35, -1.78, 0]); on('aptFan', 7, 4, 38, [[-3, -1.0], [1.7, -1.1]]); tr('aptTable', 7, 26, 47, S.aptTable, POSE.aptTable);
  // 8: the pier
  fly('blind', 8, 0, 10, 0, OUT); fly('trav', 8, 0, 8, 0, OUT); tr('aptTable', 8, 2, 16, POSE.aptTable, S.aptTable); tr('aptRug', 8, 9, 24, [-2.35, -1.78, 0], [-9.4, -1.1, 90], [-16.3, -1.5, 90], S.aptRug); off('aptFan', 8, 9, 43, [[1.7, -1.1], [-3, -1.0]]);
  tr('aptRight', 8, 6, 23, POSE.aptRight, [-7.0, -7.6], S.aptRight); tr('aptLeft', 8, 12, 31, POSE.aptLeft, [-6.4, -5.3], S.aptLeft); fly('harbour', 8, 10, 24, OUT, 0); tr('pier', 8, 20, 36, S.pier, [7, -4.9, 0], POSE.pier); tr('railRight', 8, 24, 44, S.railRight, [7, -5.6, 0], [-1.6, -5.25, 11], POSE.railRight); tr('railLeft', 8, 30, 44, S.railLeft, POSE.railLeft); fly('pierLamp', 8, 36, 47, OUT, 0);
  // 9: THE STRIKE, in the intermission behind the house curtain (seconds of the intermission): what hangs over the band loft's place, on its
  // lines (4, 6, 8, 17) and between them (7, 10, 12, 15), is flown in and let go; from there, and for whatever of the wagons stands in Act
  // Two's way, it is assets/wrong-way-dock.json (tools/wrong-way/dock-plan.mjs): out through the dock door on the crew's hands
  fly('harbour', 9, 20, 44, 0, OUT); tr('pierLamp^', 9, 1, 8, [0], [2.2]); tr('pierLamp^', 9, 66, 78, [2.2], [-.1]);      // (the pier's lamp up off its deck, and down again once the pier has gone)
  for (const [p, foot, a, b] of [['blind', 1.0, 58, 74], ['neon', 2.72, 60, 76], ['streetlamp', 0, 61, 79], ['bulb', 2.36, 62, 76], ['shelter', 0, 63, 79], ['busPole', 0, 64, 80], ['rollDoor', 2.54, 65, 81]]) tr(p + '^', 9, a, b, [HIGH[p] || OUT], [-foot]);
  return { T, start };
  function off2(at, p, base) { return [p[0] + at[0] - base[0], p[1] + at[1] - base[1], p[2]]; }
}
/* What moves inside a scene, at the times of its recording (assets/wrong-way-spoken-index.json): doors 0 shut … 1 open. */
const DOORS = {
  screenDoor: { open: 92, cues: { 1: [[118.2, 118.9, 1], [119.7, 120.35, 0], [266.0, 266.8, 1], [268.2, 269, 0], [338.2, 339.6, 1], [341, 342.4, 0]] } },
  sideDoor: { open: -96, cues: { 3: [[8.6, 9.5, 1], [10.8, 11.8, 0], [106.2, 107, 1], [110, 111, 0], [231.4, 232.2, 1], [234.4, 235.3, 0]], 7: [[8.4, 9.3, 1], [10.6, 11.6, 0], [292.6, 293.5, 1], [295.4, 296.4, 0]] } },
  barLeaf: { open: 88, cues: { 4: [[209.6, 210.6, 1], [211.8, 213.6, 0], [317.2, 318.2, 1], [321.4, 322.8, 0]] } },
  aptDoor: { open: 86, cues: { 8: [[167.6, 168.5, .14], [202.4, 203.2, 0], [245, 246, .9], [247.6, 248.6, 0]] } },
};
const BOARD = [35.4, 40.6], BRICK = 243.6;

export async function build(ctx) {
  const THREE = ctx.THREE, K = makeKit(THREE, { textureLoader: ctx.textureLoader, renderer: ctx.renderer, envMap: ctx.envMap }), U = makeCommon(K);
  const A = await buildA(K, U), B = await buildB(K, U, A), all = { ...A, ...B };
  const group = new THREE.Group(), root = new THREE.Group(); group.name = 'wrong way: act one'; root.name = 'design frame'; root.rotation.y = Math.PI; group.add(root);
  const pieces = {}; for (const [n, p] of Object.entries(all)) if (POSE[n] && p instanceof K.Piece) { p.finish(); pieces[n] = p; root.add(p.group); p.group.userData.piece = n; }
  K.sheets.forEach(s => { if (s.used() > 1) K.warnings.push(s.name + ' overfull'); });
  await Promise.all(K.pending);
  /* ONE DRAW A MATERIAL: every piece's mesh of a material goes into one BatchedMesh that follows the pieces' own transforms, so a
     scene costs its materials and not its pieces times its materials. The pieces' meshes stay in the graph, not drawn: rays, boxes,
     outlines and whoever carries a prop go on using them. ctx.batch === false draws them plainly. */
  const batches = [];
  if (THREE.BatchedMesh && ctx.batch !== false) {
    const by = new Map(); root.traverse(o => { if (o.isMesh && Object.values(K.MAT).includes(o.material) && o.geometry.attributes.color && o.geometry.index) (by.get(o.material) || by.set(o.material, []).get(o.material)).push(o); });
    const inv = new THREE.Matrix4(), M = new THREE.Matrix4();
    for (const [m, list] of by) { if (list.length < 2) continue;
      const b = new THREE.BatchedMesh(list.length, list.reduce((s, o) => s + o.geometry.attributes.position.count, 0), list.reduce((s, o) => s + o.geometry.index.count, 0), m); b.name = 'wrong way, act one: ' + m.name.slice(11); b.frustumCulled = false; b.perObjectFrustumCulled = true; b.sortObjects = false; b.castShadow = b.receiveShadow = !/shadow|glass/.test(m.name); b.renderOrder = list[0].renderOrder;
      const ids = list.map(o => { const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv', 'color']) g.setAttribute(k, o.geometry.attributes[k]); g.setIndex(o.geometry.index); return b.addGeometry(g); }), seen = list.map(() => null);
      b.userData.sync = () => { inv.copy(root.matrixWorld).invert(); list.forEach((o, i) => { let v = true; for (let k = o.parent; k && k !== root; k = k.parent) if (!k.visible) { v = false; break; } if (v && o.userData.off) v = false; if (seen[i] !== v) { b.setVisibleAt(ids[i], v); seen[i] = v; } if (v) b.setMatrixAt(ids[i], M.multiplyMatrices(inv, o.matrixWorld)); }); };
      list.forEach(o => { o.visible = false; o.userData.batched = b; }); batches.push(b); root.add(b); }
  }
  const { T, start } = plot(), byChange = {}; for (const l of Object.values(T)) l.sort((a, b) => a.c - b.c || a.t0 - b.t0);
  const hung = p => FLOWN[p] || (/^trav/.test(p) ? FLOWN.trav : null), lineOf = p => (/^trav/.test(p) ? 'trav^' : p + '^');

  /* the state of a track at (scene n, t seconds past its recording's end): the value it stands at */
  const lens = w => { const L = [0]; for (let i = 1; i < w.length; i++) L.push(L[i - 1] + Math.max(1e-6, Math.hypot(w[i][0] - w[i - 1][0], (w[i][1] ?? 0) - (w[i - 1][1] ?? 0)))); return L; };
  for (const l of Object.values(T)) for (const k of l) { k.L = lens(k.w); let a = 0; k.a = k.w.map(q => (q[2] === undefined ? a : (a = q[2]))); }
  function along(k, u, out) { const D = u * k.L[k.L.length - 1]; let i = 1; while (i < k.L.length - 1 && k.L[i] < D) i++; const f = clamp((D - k.L[i - 1]) / (k.L[i] - k.L[i - 1])), p = k.w[i - 1], q = k.w[i]; out[0] = p[0] + (q[0] - p[0]) * f; out[1] = (p[1] ?? 0) + ((q[1] ?? 0) - (p[1] ?? 0)) * f; let d = k.a[i] - k.a[i - 1]; d = ((d + 540) % 360) - 180; out[2] = k.a[i - 1] + d * ease(f); return out; }
  function at(name, n, x, first, out = [0, 0, 0]) {
    const l = T[name]; let last = null, live = null; out[3] = 0;
    if (l) for (const k of l) { if (k.c < n || (k.c === n && x >= k.t1)) last = k; else if (k.c === n && x > k.t0) { live = k; break; } else break; }
    if (live) { out[3] = 1; return along(live, ease((x - live.t0) / (live.t1 - live.t0)), out), out; } if (last) { along(last, 1, out); return out; }
    if (l && first === undefined) { along(l[0], 0, out); return out; } const s = first || [0, 0, 0]; out[0] = s[0]; out[1] = s[1] ?? 0; out[2] = s[2] ?? 0; return out;
  }
  const doorAt = (d, n, t) => { let v = 0; for (const [a, b, x] of DOORS[d].cues[n] || []) { if (t >= b) v = x; else if (t > a) { v += (x - v) * span(t, a, b); break; } else break; } return v; };

  // (where what is struck goes in the intermission: { piece: [[t, x, z, turn]…] } in the contract frame)
  const dockFile = ctx.dock || await fetch(new URL('../wrong-way-dock.json', import.meta.url), { cache: 'no-cache' }).then(r => r.ok ? r.json() : {}, () => ({})), dock = dockFile.out || {};
  const state = { n: 1, id: SCENES[0].id, t: 0, x: -1, time: 0, painted: -1 }, tmp = [0, 0, 0, 0], tmp2 = [0, 0, 0, 0], hand = {}, held = new Set();
  const api = { group, root, pieces, practicals: K.practicals, warnings: K.warnings, auto: true, backstage: false, state, dock: dockFile };
  // the moves' own clock: LEAD seconds into a change they start (the actors off, the crew on and holding), `work` seconds later they are done
  const work = (s, t) => t <= s.seconds ? t - s.seconds : Math.min(s.work, Math.max(0, t - s.seconds - LEAD));
  function resolve(id, t) { const m = /change(\d)$/.exec(id); if (m) { const s = SCENES[+m[1] - 1]; return [s, s.seconds + Math.min(t, s.change)]; } const s = SCENES.find(q => q.id === id); return s ? [s, Math.min(t, s.seconds + s.change)] : null; }
  function pose() {
    if (state.struck) { state.struck = false; pieces.floor.group.scale.z = 1; }
    const { n, t, x } = state, S = K.practicals, gap = at('gap', n, x, [0], tmp2)[0], tf = at('trav^', n, x, [0], [0, 0, 0, 0])[0];
    for (const [name, p] of Object.entries(pieces)) {
      if (held.has(name)) continue; const g = p.group, h = hung(name); let y = 0, moving = 0;
      if (h) { if (/^trav/.test(name)) y = tf; else { const q = at(lineOf(name), n, x, undefined, tmp); y = q[0]; moving = q[3]; } const P = POSE[name], fl = n === 9 && dock[name] && T[name + '^'], let_go = fl && x > (fl[fl.length - 1].c === 9 ? fl[fl.length - 1].t1 : 0) + 3; g.position.set(P[0], y, P[1]); g.rotation.y = P[2] * D2R; for (const l of p.hang || []) { l.g.scale.y = Math.max(.01, STAGE.house.grid - .25 - y - l.y); l.g.visible = !let_go; } g.visible = /^trav/.test(name) || y < (HIGH[name] || OUT) - .01 || api.backstage; }
      else { at(name, n, x, start[name], tmp); g.position.set(tmp[0], 0, tmp[1]); g.rotation.set(0, tmp[2] * D2R, 0); g.visible = api.backstage || !!tmp[3] || Math.abs(tmp[0]) < 9.3; if (moving) void 0; }
    }
    pieces.travRight.group.position.x = -9.7; pieces.travLeft.group.position.x = 9.7; for (const s of ['travRight', 'travLeft']) pieces[s].group.scale.x = (9.7 - gap) / 9.7; pieces.travTrack.group.position.y = tf;
    // the garage's year: changed behind the black while nobody can see it
    const old = n >= 5; A.sunNew.visible = !old; A.sunOld.visible = old; A.empties.group.visible = old; A.notice.visible = n < 3 || (n === 3 && t < 46.5); pieces.drums.group.visible = pieces.drums.group.visible && n < 5;
    // the board goes up over the left of the window; the brick
    if (n === 6 && x <= 0 && !held.has('plyA')) { const u = span(t, ...BOARD), a = POSE.plyLean, b = POSE.plyA, g = pieces.plyA.group; g.position.set(a[0] + (b[0] - a[0]) * u, .5 * u + .3 * Math.sin(u * Math.PI), a[1] + (b[1] - a[1]) * u + .35 * Math.sin(u * Math.PI)); g.rotation.set(-.13 * (1 - u), 0, 0, 'YXZ'); } else { const u = n > 6 || n === 6 ? 1 : 0; pieces.plyA.group.position.y = .5 * u; pieces.plyA.group.rotation.x = n === 5 && x > 0 ? -.13 * span(x, 30, 34) : 0; } pieces.plyB.group.position.y = .13;
    const br = n > 6 || (n === 6 && t >= BRICK); B.paneRight.visible = !br; B.paneBroken.visible = br; B.shards.group.visible = br; api.brickThrown = br;
    // the carpet is rolled on: its picture grows out of the roll
    { const u = n === 7 ? span(x, 33.5, 42) : n === 8 ? 1 - span(x, 4, 9) : 0, g = pieces.aptRug.group, m = g.children.filter(c => c.isMesh); if (n === 7 && x >= 33.5 || n === 8 && x <= 9) { g.position.set(POSE.aptRug[0], 0, POSE.aptRug[1]); g.rotation.y = 0; } const r = n === 7 && x >= 33.5 || n === 8 && x <= 9; m.forEach(c => { c.userData.off = u <= .001; c.scale.x = Math.max(.001, u); c.position.x = -1.8 * (1 - u); }); B.rugRoll.group.position.x = r ? -1.8 + 3.6 * u : 0; B.rugRoll.group.scale.set(1 - u * .75, 1 - u * .75, 1); B.rugRoll.group.visible = u < .98; }
    A.rollRail.group.position.y = n === 7 || (n === 6 && x > 0) ? 0 : 2.44;                 // (rolled up in 1990; down in 1993)
    for (const d in DOORS) { const v = hand[d] ?? (api.auto ? doorAt(d, n, t) : 0), p = all[d]; if (p.base === undefined) p.base = p.group.rotation.y; p.group.rotation.y = p.base + v * DOORS[d].open * D2R; }
    { const q = n === 8 && t > 292; B.padlock.group.visible = !(n === 8 && t > 296.4) || n > 8; B.padlock.group.rotation.z = q ? .7 : 0; }
    { const near = n === 7 ? .05 : 0; pieces.bulb.group.rotation.z = near * Math.sin(state.time * 1.9) * (.4 + .6 * Math.exp(-((t - 12) % 90 + 90) % 90 / 20)); }
    void S; group.updateMatrixWorld(true); for (const b of batches) b.userData.sync();
  }
  api.setScene = (id, t = 0) => { const r = resolve(id, Math.max(0, t)); if (!r) return false; const [s, tt] = r; state.n = s.n; state.id = s.id; state.t = tt; state.x = work(s, tt); pose(); return true; };
  /* THE STRIKE of the last set, t seconds into the intermission: the same tracks, as an after-change of scene 9 (done by STRUCK). The ground
     cloth is rolled down the stage from its upstage edge. */
  api.strike = t => {
    const s = SCENES[8]; state.n = 9; state.id = s.id; state.t = s.seconds; state.x = Math.max(0, t); pose();
    for (const name in dock) { const P = dock[name], g = pieces[name] && pieces[name].group, e = P[P.length - 1]; if (!g || t < P[0][0]) continue; const gone = t >= e[0]; let i = 1; while (i < P.length - 1 && P[i][0] < t) i++; const a = P[i - 1], b = P[i], u = (t - a[0]) / Math.max(1e-6, b[0] - a[0]), q = [1, 2, 3].map(k => a[k] + (b[k] - a[k]) * Math.min(1, u)); g.position.x = -q[0]; g.position.z = -q[1]; g.rotation.y = q[2] - Math.PI; g.visible = !gone; }
    const f = pieces.floor.group, F = api.dock.floor || [114, 138], u = ease((t - F[0]) / (F[1] - F[0])); f.scale.z = Math.max(.004, 1 - u); f.visible = u < .999; api.sync(); state.struck = true; return true;
  };
  /* the news on the shop's sets, painted twelve times a second while they are seen: invented pictures, nobody in them */
  const news = B.news.canvas.getContext('2d');
  function paintNews(k) {
    const g = news, w = 256, h = 192, s = k / 12, shot = Math.floor(s / 7) % 4, u = (s % 7) / 7, h1 = (i, j = 0) => { const q = Math.sin(i * 127.1 + j * 311.7) * 43758.5; return q - Math.floor(q); };
    const smoke = (x, y, n, sc, hot) => { for (let i = 0; i < n; i++) { const a = (i / n + s * .11) % 1, X = x + Math.sin(i * 2.3 + s * .4) * 12 * a * sc + a * a * 60 * sc, Y = y - a * 120 * sc, r = (7 + a * 34) * sc, q = g.createRadialGradient(X, Y, 0, X, Y, r); const c = hot && a < .25 ? '255,150,50' : '46,42,44'; q.addColorStop(0, `rgba(${c},${.34 * (1 - a)})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(X - r, Y - r, 2 * r, 2 * r); } };
    g.save(); if (shot === 0 || shot === 2) {                         // from the air: a grid of streets, smoke rising
      g.fillStyle = shot ? '#141821' : '#3c4044'; g.fillRect(0, 0, w, h); g.translate(w / 2, h / 2); g.rotate(.3 + u * .25); g.scale(1.5 + u * .2, 1.5 + u * .2); for (let i = -7; i < 7; i++) for (let j = -7; j < 7; j++) { const v = h1(i, j); g.fillStyle = shot ? `rgb(${24 + v * 26},${26 + v * 24},${34 + v * 24})` : `rgb(${62 + v * 62},${58 + v * 52},${50 + v * 44})`; g.fillRect(i * 24 + 3, j * 20 + 3, 18, 14); if (shot && v > .55) { g.fillStyle = '#ffd890'; g.fillRect(i * 24 + 5, j * 20 + 6, 2, 2); } } g.setTransform(1, 0, 0, 1, 0, 0); smoke(110 + u * 20, 130, 26, 1, shot === 2); smoke(188 - u * 10, 92, 14, .6, shot === 2);
    } else if (shot === 1) {                                          // fire at night, along a row of shops
      g.fillStyle = '#0b0a10'; g.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) { g.fillStyle = '#17141a'; g.fillRect(i * 46 - u * 24, 84 - h1(i) * 26, 42, 110); } for (let i = 0; i < 42; i++) { const x = 60 + h1(i) * 130 - u * 24, a = (h1(i, 2) + s * (.7 + h1(i, 3))) % 1, r = 16 * (1 - a) + 3, q = g.createRadialGradient(x, 112 - a * 62, 0, x, 112 - a * 62, r); q.addColorStop(0, `rgba(255,${190 - a * 120},60,${.75 * (1 - a)})`); q.addColorStop(1, 'rgba(255,80,10,0)'); g.fillStyle = q; g.fillRect(x - r, 112 - a * 62 - r, 2 * r, 2 * r); } smoke(120 - u * 24, 60, 14, .9, 0); g.fillStyle = '#1c1210'; g.fillRect(0, 150, w, 42); for (let i = 0; i < 24; i++) { g.fillStyle = '#060507'; const x = (h1(i, 5) * w + s * (4 + 9 * h1(i, 6))) % w; g.fillRect(x, 142 + h1(i, 7) * 8, 3, 9); }
    } else {                                                          // a freeway in the evening, brake lights
      const q = g.createLinearGradient(0, 0, 0, 90); q.addColorStop(0, '#3a3a4c'); q.addColorStop(1, '#d88a4a'); g.fillStyle = q; g.fillRect(0, 0, w, 90); g.fillStyle = '#1d1c22'; g.fillRect(0, 88, w, 110); g.fillStyle = '#34333a'; g.beginPath(); g.moveTo(112, 88); g.lineTo(144, 88); g.lineTo(280, h); g.lineTo(-24, h); g.fill(); for (let i = 0; i < 46; i++) { const z = (h1(i) + s * .05 * (i % 2 ? 1 : -1) + 9) % 1, y = 89 + z * z * 100, x = 128 + (i % 2 ? 1 : -1) * (3 + h1(i, 1) * 12) * (1 + z * z * 8), r = .8 + z * z * 5; g.fillStyle = i % 2 ? '#ff3a28' : '#fff2cc'; g.fillRect(x - r, y, r * .8, r * .7); g.fillRect(x + r * .4, y, r * .8, r * .7); } smoke(196, 88, 16, .8, 0); }
    g.restore(); g.fillStyle = 'rgba(16,24,58,.86)'; g.fillRect(0, 156, w, 24); g.fillStyle = '#c8281e'; g.fillRect(8, 148, 44, 15); g.fillStyle = '#fff'; g.font = '700 11px Arial'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText('LIVE', 17, 156); g.font = '700 12px Arial'; g.fillText('LOS ANGELES COUNTY · 8:' + String(12 + Math.floor(s / 60) % 40).padStart(2, '0') + ' PM', 60, 169); for (let y = (k * 3) % 4; y < h; y += 4) { g.fillStyle = 'rgba(0,0,0,.13)'; g.fillRect(0, y, w, 1); } B.news.tex.needsUpdate = true;
  }
  api.update = (dt, clock = true) => {
    state.time += dt; if (clock) { const s = SCENES[state.n - 1]; state.t = Math.min(state.t + dt, s.seconds + s.change); state.x = work(s, state.t); } const struck = state.struck; pose(); if (struck) api.strike(state.x);
    if (pieces.shop.group.visible) { const k = Math.floor(state.time * 12); if (k !== state.painted) { state.painted = k; paintNews(k); } } B.waterTime.value = state.time; B.fanBlades.group.rotation.z = -state.time * 21 * (api.fan ?? 1); const f = A.candle; if (f.visible) f.scale.set(1, .9 + .16 * Math.sin(state.time * 11) * Math.sin(state.time * 3.7), 1);
  };
  api.scenes = SCENES.flatMap(s => s.change ? [s.id, s.changeId] : [s.id]); api.timing = SCENES;
  api.doors = Object.fromEntries(Object.keys(DOORS).map(d => [d, { set(v) { hand[d] = v; pose(); }, release() { delete hand[d]; pose(); }, cues: DOORS[d].cues }]));
  api.sync = () => { group.updateMatrixWorld(true); for (const b of batches) b.userData.sync(); };          // (after moving a piece by hand)
  api.setHand = ids => { held.clear(); (ids || []).forEach(i => held.add(i)); };
  api.marks = MARKS;
  /* THE PROPS a person may carry or push, tagged as the page's props engine wants them (docs/working-the-stage.md); the wagons and
     what hangs are not props. */
  const PROP = { carry: ['newsBox', 'busBin', 'crate', 'dogBed', 'ampBottle', 'ampTwo', 'aptFan', 'plyA', 'plyB'], push: ['couch', 'drums', 'ampBass', 'busBench', 'streetBench', 'jukebox', 'barDoor', 'corridor', 'phoneCorner', 'tablePros', 'tableDef', 'gallery', 'lamppost', 'aptTable'] };
  api.props = Object.entries(PROP).flatMap(([mode, l]) => l.map(id => { const o = pieces[id].group; o.userData.prop = { id: 'ww-' + id, mode, name: pieces[id].name, show: 'wrong-way' }; return { id: 'ww-' + id, piece: id, name: pieces[id].name, mode, object: o }; }));
  /* WHAT FLIES: the line set, its z, in and out trims of the piece's own origin over the deck (0: as it plays), and its live height. */
  api.flown = Object.entries(FLOWN).map(([p, [n, label]]) => { const ids = p === 'trav' ? ['travRight', 'travLeft', 'travTrack'] : [p], box = new THREE.Box3(); ids.forEach(i => box.union(boxOf(i))); return { id: p, line: n, z: +setZ(n).toFixed(2), label, pieces: ids, in: 0, out: HIGH[p] || OUT, height: +(box.max.y).toFixed(2), foot: +Math.max(0, box.min.y).toFixed(2), x: [-box.max.x, -box.min.x].map(v => +v.toFixed(2)), read: () => pieces[ids[0]].group.position.y, moves: (T[p + '^'] || []).map(k => ({ change: k.c, t0: k.t0 + LEAD, t1: k.t1 + LEAD, from: k.w[0][0], to: k.w[1][0] })) }; });
  /* cue points the light and sound may want: seconds into each scene's recording (the recordings' own silences are the judge) */
  api.events = { doors: DOORS, boardUp: BOARD, brick: BRICK, practicals: Object.keys(K.practicals) };

  function boxOf(name) { const p = pieces[name], b = new THREE.Box3(), q = new THREE.Box3(), inv = new THREE.Matrix4(); p.group.updateMatrixWorld(true); inv.copy(p.group.matrixWorld).invert(); p.group.traverse(o => { if (!o.isMesh || /shadow/.test(o.name)) return; for (let k = o; k && k !== p.group; k = k.parent) if (/ lines$/.test(k.name)) return; o.geometry.computeBoundingBox(); b.union(q.copy(o.geometry.boundingBox).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld))); }); return b; }
  api.warm = (renderer, camera) => { const vis = []; group.traverse(o => { if (o.userData.batched) return; vis.push([o, o.visible]); o.visible = true; }); const done = renderer.compile(group, camera, group.parent && group.parent.isScene ? group.parent : undefined); for (const m of Object.values(K.MAT)) for (const k of ['map', 'normalMap', 'roughnessMap', 'emissiveMap']) if (m[k] && renderer.initTexture) renderer.initTexture(m[k]); vis.forEach(([o, v]) => { o.visible = v; }); return done; };
  api.dispose = () => { group.removeFromParent(); batches.forEach(b => b.dispose()); K.bag.forEach(o => o.dispose && o.dispose()); };
  api.stats = () => { let tris = 0, draws = 0, stat = {}; const used = new Set(); for (const [n, p] of Object.entries(pieces)) if (p.group.visible) { let a = 0, b = 0; const w = o => { if (o !== p.group && !o.visible && !o.userData.batched) return; if (o.isMesh) { a += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; if (o.userData.batched) used.add(o.userData.batched); else b++; } o.children.forEach(w); }; w(p.group); tris += a; draws += b; stat[n] = [Math.round(a), b]; } return { tris: Math.round(tris), draws: draws + used.size, pieces: stat }; };

  /* ---- CHECK */
  api.check = (o = {}) => {
    const rows = [], row = (ok, name, note = '') => rows.push({ ok: !!ok, name, note }), was = { ...state }, wasB = api.backstage; api.backstage = true; const H = STAGE.house, boxes = {}, names = Object.keys(pieces); api.setScene(SCENES[0].id, 0); names.forEach(n => { boxes[n] = boxOf(n); }); boxes.aptRug.min.x = -.12; boxes.aptRug.max.x = .12;
    const quad = n => { const b = boxes[n], g = pieces[n].group, c = Math.cos(g.rotation.y), s = Math.sin(g.rotation.y), sx = g.scale.x; return [[b.min.x, b.min.z], [b.max.x, b.min.z], [b.max.x, b.max.z], [b.min.x, b.max.z]].map(([x, z]) => [g.position.x + x * sx * c + z * s, g.position.z - x * sx * s + z * c]); };
    const hit = (p, q, e = .015) => { for (const [a, b] of [[p, q], [q, p]]) for (let i = 0; i < 2; i++) { const d = [a[i + 1][0] - a[i][0], a[i + 1][1] - a[i][1]], l = Math.hypot(...d) || 1, f = r => r.map(v => (v[0] * d[0] + v[1] * d[1]) / l), A1 = f(a), B1 = f(b); if (Math.max(...A1) - e <= Math.min(...B1) || Math.max(...B1) - e <= Math.min(...A1)) return false; } return true; };
    const ride = new Set(['couch', 'ampBottle', 'ampTwo', 'ampBass', 'dogBed', 'crate', 'drums']), pair = (a, b) => [a, b].sort().join('+'), fine = new Set([['shop', 'plyA'], ['shop', 'plyB'], ['shelter', 'busBench'], ['aptLeft', 'blind'], ['aptRug', 'aptTable'], ['aptRug', 'aptFan'], ['bar', 'neon'], ['pier', 'pierLamp'], ['pier', 'railLeft'], ['pier', 'railRight'], ['house', 'porch'], ['garage', 'bulb'], ['travRight', 'travTrack'], ['travLeft', 'travTrack'], ['travLeft', 'travRight'], ['garage', 'rollDoor'], ['rollDoor', 'dogBed'], ['streetlamp', 'shelter'], ['sky', 'travTrack'], ['bulb', 'couch'], ['bulb', 'ampBottle'], ['bulb', 'dogBed'], ['couch', 'crate'], ['couch', 'dogBed'], ['aptLeft', 'aptRight'], ['aptLeft', 'travRight']].map(q => pair(...q))); for (const r of ride) fine.add(pair('garage', r));
    for (const s of SCENES) { api.setScene(s.id, 5); const st = api.stats(); const seen = names.filter(n => pieces[n].group.visible); void seen; }
    api.backstage = false; const bud = SCENES.map(s => { api.setScene(s.id, Math.min(60, s.seconds - 1)); return [s.n, api.stats()]; }); row(bud.every(b => b[1].tris < 150000 && b[1].draws <= 60), 'every scene builds inside its budget (150k triangles, 60 draws)', bud.map(([n, b]) => `${n}: ${(b.tris / 1000).toFixed(0)}k / ${b.draws}`).join(', ')); api.backstage = true;
    const clash = new Map(), rest = new Map(), fast = new Map(), out = new Map(), jump = []; const prev = {}; let steps = 0;
    for (const s of [...SCENES, { n: 9, id: 'strike', seconds: 0, change: 190 }]) for (let x = s.change ? -.5 : -1; x <= (s.change || 0); x += .5) {
      if (s.id === 'strike') { if (x < 0) continue; api.strike(x); } else api.setScene(s.id, s.seconds + x); steps++; const Q = {}, Y = {};
      for (const n of names) { if (n === 'floor' || (s.id === 'strike' && (!pieces[n].group.visible || -pieces[n].group.position.z > 12.4))) { delete prev[n]; continue; } const g = pieces[n].group, b = boxes[n]; Q[n] = quad(n); Y[n] = [g.position.y + b.min.y, g.position.y + b.max.y]; for (const [X, Z] of Q[n]) if (!(s.id === 'strike' && -Z > 13.4 && Math.abs(X) < 3.5)) if (-X < H.x0 - .02 || -X > H.x1 + .02 || -Z > H.z1 || (-Z < STAGE.wall && Math.abs(X) > STAGE.opening.x1) || Y[n][1] > H.grid || Y[n][0] < -.03) out.set(n, `change ${s.n} at ${x} s (${X.toFixed(2)}, ${Z.toFixed(2)}, ${Y[n].map(v => v.toFixed(2))})`); const p = prev[n]; if (p && !(n === 'plyA' && x < 0)) { const d = Math.hypot(g.position.x - p[0], g.position.z - p[1], g.position.y - p[2]); if (d / .5 > (hung(n) ? 3 : 1.55)) { if (n === 'aptRug') { prev[n] = [g.position.x, g.position.z, g.position.y]; continue; } if (d > 1.7) jump.push(`${n} change ${s.n} ${x}`); if ((fast.get(n)?.[0] || 0) < d / .5) fast.set(n, [d / .5, s.n]); } } prev[n] = [g.position.x, g.position.z, g.position.y]; }
      const N = Object.keys(Q); for (let i = 0; i < N.length; i++) for (let j = i + 1; j < N.length; j++) { const a = N[i], b = N[j], key = pair(a, b); if (fine.has(key) || (ride.has(a) && ride.has(b) && s.n > 2)) continue; if (Y[a][0] > Y[b][1] - .01 || Y[b][0] > Y[a][1] - .01) continue; if (hit(Q[a], Q[b])) { const inStage = [...Q[a], ...Q[b]].some(q => Math.abs(q[0]) < 9.37) && Math.min(...Q[a].map(q => Math.abs(q[0]))) < 9.37 && Math.min(...Q[b].map(q => Math.abs(q[0]))) < 9.37; const M = inStage ? clash : rest; const r = M.get(key) || [s.n, x, x]; if (r[0] === s.n) r[2] = x; M.set(key, r); } }
    }
    const list = m => [...m].map(([k, v]) => `${k}: ${Array.isArray(v) ? v.map(q => typeof q === 'number' ? +q.toFixed(1) : q).join(' ') : v}`).join('; ');
    row(!out.size, 'nothing through the deck, the walls or the grid', out.size ? list(out) : `${steps} steps of the changes`); row(!clash.size, 'nothing on the stage passes through anything else in a change', list(clash)); row(!fast.size && !jump.length, 'no piece on the floor over 1.55 m/s, nothing flown over 3 m/s, no jumps', list(fast) + jump.slice(0, 5).join('; ')); row(true, 'crossings inside the wings (out of the house\'s sight, crew carry round one another)', `${rest.size}: ${list(rest)}`.slice(0, 700));
    const holes = STAGE.holes, inHole = []; for (const s of SCENES) for (let x = -.5; x <= s.change; x += 1) { api.setScene(s.id, s.seconds + x); for (const n of names) if (!hung(n) && n !== 'floor') for (const [X, Z] of quad(n)) for (const h of holes) if (-X > h[0] + .03 && -X < h[1] - .03 && -Z > h[2] + .03 && -Z < h[3] - .03) inHole.push(n + ' ' + s.n); } row(!inHole.length, 'nothing over the stair holes', [...new Set(inHole)].join(', '));
    // the marks: a floor under every one, nothing solid in it
    const ray = new THREE.Raycaster(), bad = [], V = new THREE.Vector3(), D = new THREE.Vector3(); let count = 0; group.updateMatrixWorld(true);
    for (const s of SCENES) { api.setScene(s.id, 40); group.updateMatrixWorld(true); const solid = []; for (const n of names) if (pieces[n].group.visible) pieces[n].group.traverse(q => { let v = true; for (let k = q.parent; k && k !== root; k = k.parent) v = v && k.visible; if (v && q.isMesh && (q.visible || q.userData.batched) && !/shadow|glass| lines/.test(q.name) && !/ lines$|screen door$|side door$|front door$|leaf$/.test(q.parent.name)) solid.push(q); });
      const probe = (x, y, z, dx, dy, dz, far) => { V.set(x, y, z); group.localToWorld(V); D.set(dx, dy, dz).transformDirection(group.matrixWorld); ray.set(V, D); ray.far = far; return ray.intersectObjects(solid, false)[0]; };
      for (const [n, k] of Object.entries(MARKS[s.id])) { count++; if (k.held) continue; const down = probe(k.x, k.y + .32, k.z, 0, -1, 0, 1.6), y = down ? k.y + .32 - down.distance : 0; const deck = k.on === 'deck' || k.floor < .01; const tol = { sit: .09, lie: .12, prop: .09 }[k.kind] || .035;
        if (Math.abs(y - k.y) > tol && !(deck && k.y < .01 && y < .03)) { bad.push(`${s.n} ${n} (surface ${y.toFixed(2)}, mark ${k.y})`); continue; }
        if (/stand|enter|exit/.test(k.kind)) for (let a = 0; a < 8; a++) { const h = probe(k.x, k.floor + .55, k.z, Math.cos(a * .785), 0, Math.sin(a * .785), .16) || probe(k.x, k.floor + 1.25, k.z, Math.cos(a * .785), 0, Math.sin(a * .785), .16); if (h) { bad.push(`${s.n} ${n} touches ${h.object.name}`); break; } } } }
    row(!bad.length, `${count} marks: each on a floor or a seat, clear of scenery`, bad.join('; ')); const lines = {}; for (const f of api.flown) (lines[f.line] || (lines[f.line] = [])).push(f.id); const taken = [1, 2, 3, 5, 9, 11, 13, 14, 16, 19, 25, 26, 28, 32, 37, 38, 40, 45, 49], bl = api.flown.filter(f => taken.includes(f.line)).map(f => f.id); row(!bl.length && api.flown.every(f => f.id === 'trav' || Math.abs(f.z + POSE[f.id][1]) < .07), 'every flown piece hangs on a line the house hang leaves free, at its z', Object.entries(lines).map(([n, l]) => `${n} ${l.join(' / ')}`).join(', ')); row(!K.warnings.length, 'every file and print sheet landed', K.warnings.join('; ') || K.sheets.map(s => `${s.name} ${(s.used() * 100).toFixed(0)}% full`).join(', '));
    api.backstage = wasB; Object.assign(state, was); pose(); void o; return { pass: rows.every(r => r.ok), rows };
  };
  api.setScene(SCENES[0].id, 0); for (const n of ['house tv', 'kitchen light']) K.practicals[n].setLevel(1); paintNews(0); return api;
}
