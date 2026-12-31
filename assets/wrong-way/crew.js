/* WRONG WAY: THE DECK CREW (docs/wrong-way-company.md, THE CREW; the script's THE CHANGE paragraphs and THE CHANGEOVER).
   People in blacks who walk on from the wings in the eight changes of Act One and in the intermission, take hold of what has to move,
   go with it and walk off. Nobody of them is there in a scene. In the memory box the pieces go on resetting by themselves.
     const crew = await build({ THREE, people, seconds });     // seconds(id): how long an item's recording is
     crew.setScene(id, t)                                      // the clock of the sets: t runs on past an Act One recording through its change
   Who takes what, and every way walked, is assets/wrong-way-crew.json, found in space and time round the moving scenery and the
   actors by tools/wrong-way/crew-plan.html. A pure function of (id, t): a seek and playing to a moment give the same stage. */
import { CREW, compileTimed, timedAt, gait, pose, makeStandIn } from './company.js';

const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, sm = u => (u = cl(u), u * u * (3 - 2 * u)), ang = a => { a = (a + Math.PI) % (2 * Math.PI); return (a < 0 ? a + 2 * Math.PI : a) - Math.PI; };
const SHOULDER = 1.31, UP = 0.285, FORE = 0.33;                       // her shoulder over the floor, upper arm, elbow to palm
// both arms reaching for something `h` over the floor, `d` in front: the channels of an arm (forward, out, elbow)
function reach(h, d, drop, lean) {
  const sy = SHOULDER - drop - 0.06 * lean, z = Math.max(0.12, d - 0.45 * Math.sin(lean)), y = h - sy, D = cl(Math.hypot(z, y), 0.2, UP + FORE - 0.01), phi = Math.atan2(z, -y), a = Math.acos(cl((UP * UP + D * D - FORE * FORE) / (2 * UP * D), -1, 1)), g = Math.acos(cl((UP * UP + FORE * FORE - D * D) / (2 * UP * FORE), -1, 1));
  return [phi - a + lean, 0.1, Math.PI - g];
}
export function compile(J) { const C = { changes: {} }; for (const [id, c] of Object.entries(J.changes || {})) C.changes[id] = { dur: c.dur, pieces: c.pieces, crew: c.crew.map(q => ({ T: compileTimed([{ pts: q.p }]), h: q.h, p: q.p })) }; return C; }
// one of them at t: → { x, z, y, yaw, speed, V (34 channels), hold: the piece in hand | null }
export function stateAt(q, t) {
  const s = timedAt(q.T, t), H = q.h.find(h => t >= h[0] - 0.35 && t <= h[1] + 0.2); let k = 0, side = 0, V;
  if (H) {
    const p = q.p, T = cl(t, H[0], H[1]); let i = 1; while (i < p.length - 1 && p[i][0] < T) i++; let a = p[i - 1], b = p[i]; if (a[4] === undefined) a = b; if (b[4] === undefined) b = a; const f = (a[4] ?? 0) + ((b[4] ?? 0) - (a[4] ?? 0)) * cl((T - a[0]) / Math.max(1e-6, b[0] - a[0]));
    k = sm((t - H[0] + 0.35) / 0.55) * sm((H[1] + 0.2 - t) / 0.55);
    // the piece ahead of him: he pushes; coming at him: he backs away with it; beside him: he turns the way it goes, a hand on it
    const A = timedAt(q.T, t - 0.35), B = timedAt(q.T, t + 0.35), mv = Math.hypot(B.x - A.x, B.z - A.z) / 0.7, rel = mv > 0.02 ? ang(Math.atan2(B.x - A.x, B.z - A.z) - f) : 0, w = sm((Math.abs(Math.sin(rel)) - 0.6) / 0.25) * sm(mv / 0.2);
    side = -Math.sign(rel) * w; s.yaw = s.yaw + ang(f + w * rel - s.yaw) * k; if (Math.cos(rel) < -0.6) s.back = 1;
  }
  const v = Math.max(0, s.speed); V = gait(s.back ? -s.dist : s.dist, v); if (v < 0.02) { V.fill(0); V[3] = V[7] = 0.01; V[9] = V[14] = 0.06; V[10] = V[15] = 0.12; }
  if (k > 0) {
    const h = H[3], kneel = H[4] === 'kneel', low = cl((0.95 - h) / 0.6), lean = kneel ? 0.55 : 0.1 + 0.55 * low + 0.1 * sm(v / 0.6), drop = kneel ? 0.42 : 0.16 * low, [fw, ab, el] = reach(Math.max(0.42, Math.min(1.12, h * 0.95)), 0.42, drop, lean), S = Math.abs(side);
    const set = (i, x) => { V[i] += (x - V[i]) * k; };
    for (const [i, sgn] of [[8, 1], [13, -1]]) { const near = side * sgn > 0 ? S : 0, far = side * sgn < 0 ? S : 0; set(i, fw * (1 - S) + near * 0.45 + far * 0.15); set(i + 1, ab * (1 - S) + near * 0.62 + far * 0.08); set(i + 2, el * (1 - S) + near * 0.35 + far * 0.35); set(i + 3, 0); set(i + 4, -0.5 * (1 - S)); }
    set(18, lean * (1 - 0.7 * S)); set(21, -lean * 0.45); set(28, Math.max(V[28], drop)); if (kneel) { set(0, 0.16); set(4, -0.2); set(1, 0); set(5, 0.06); set(6, 0.7); }
  }
  s.V = V; s.hold = H && k > 0.5 ? H[2] : null; s.k = k; return s;
}
export async function build(ctx) {
  const { THREE } = ctx, J = ctx.crew || await (await fetch(new URL('../wrong-way-crew.json', import.meta.url), { cache: 'no-cache' })).json(), C = compile(J), group = new THREE.Group(), bodies = [], bag = []; group.name = 'wrong way: the crew'; group.userData.noCollide = true;
  const N = Math.min(ctx.max || CREW.max, Math.max(...Object.values(C.changes).map(c => c.crew.length)));
  for (let i = 0; i < N; i++) { const id = 'crew-' + (i + 1), o = { name: 'Deck crew ' + (i + 1), color: '#1a1b20', body: CREW.body(i) }; let b = null; try { b = ctx.people && ctx.people.make ? ctx.people.make(id, o) : null; } catch (e) { console.warn('wrong way: a crew body —', e); } if (!b) b = makeStandIn(THREE, o, bag); b.rest = b.parts.pelvis.position.clone(); b.dress(b.standIn ? CREW.look(i) : 'ww-' + CREW.look(i)); b.group.visible = false; Object.assign(b.group.userData, { rig: true, actor: 'ww-' + id }); group.add(b.group); bodies.push(b); }
  const api = { group, plan: J, compiled: C, bodies, count: 0, now: [], state: { id: null, t: 0 } };
  // which change this moment is in: [the change, seconds into it] | null
  api.changeAt = (id, t) => { const c = C.changes[id]; if (!c) return null; const x = id === 'intermission' ? t : t - ctx.seconds(id); return x > 1e-6 && x < c.dur ? [c, x] : null; };
  api.setScene = (id, t = 0) => {
    const q = api.changeAt(id, t); api.state = { id, t }; api.count = q ? q[0].crew.length : 0; api.now = [];
    bodies.forEach((b, i) => { const m = q && q[0].crew[i], g = b.group; g.visible = !!m; if (!m) return; const s = stateAt(m, q[1]); g.position.set(s.x, s.y, s.z); g.rotation.y = s.yaw; const V = s.V; V[18] += 0.01 * Math.sin(q[1] * 1.6 + i); pose(b.parts, V, b.rest); if (b.after) b.after(s, t); api.now.push(s); });
    return true;
  };
  api.update = () => {};
  /* THE CHECK. at(piece) → its place now { x, z, r } (r: how far its edge can be), set(id, t): the sets at that moment. Every change has
     hands on everything that moves; whoever holds a piece stays beside it all the way; nobody is on the stage at the ends or in a scene. */
  api.check = ({ at, set, sight = 9.3 } = {}) => {
    const rows = [], row = (name, bad, what) => rows.push({ name, pass: !bad.length, what, list: bad.slice(0, 8) }), ends = [], none = [], away = [], fast = []; let holds = 0;
    for (const [id, c] of Object.entries(C.changes)) {
      for (const p of c.pieces) if (!c.crew.some(q => q.h.some(h => h[2] === p[0] && h[0] < p[1] + 1 && h[1] > p[2] - 1))) none.push(`${id} ${p[0]}`);
      c.crew.forEach((q, i) => { for (const e of [0.05, c.dur - 0.05]) { const s = stateAt(q, e); if (Math.abs(s.x) < sight) ends.push(`${id} ${i + 1} at ${e.toFixed(0)} s (x ${s.x.toFixed(1)})`); } let l = null; for (let t = 0; t <= c.dur; t += 0.5) { const s = timedAt(q.T, t); if (l && Math.hypot(s.x - l.x, s.z - l.z) > 1.15) fast.push(`${id} ${i + 1} at ${t}`); l = s; } });
      if (at && set) for (const q of c.crew) for (const h of q.h) { if (h[4]) continue; holds++; let d0 = null; for (let k = 0; k <= 6; k++) { const t = h[0] + 1.3 + (h[1] - h[0] - 3.6) * k / 6; set(id, t); const p = at(h[2]), s = stateAt(q, t); if (!p) continue; const d = Math.hypot(p.x - s.x, p.z - s.z); if (d0 === null) d0 = d; if (!p.scaled && Math.abs(d - d0) > 0.12) { away.push(`${id} ${h[2]} at ${t.toFixed(0)} s: ${(d - d0).toFixed(2)} m`); break; } } }
    }
    row('hands', none, `everything that moves over the floor in the changes has hands on it (${Object.values(C.changes).reduce((n, c) => n + c.pieces.length, 0)} moves, up to ${N} crew)`); row('off', ends, 'the crew start and end every change in the wings'); row('pace', fast, 'nobody of the crew goes faster than 2.3 m/s'); if (at) row('holding', away, `whoever takes hold of a piece stays with it to its place (${holds} holds)`);
    if (api.state.id) api.setScene(api.state.id, api.state.t); return { pass: rows.every(r => r.pass), rows };
  };
  api.dispose = () => { for (const b of bodies) if (b.dispose) b.dispose(); bag.forEach(o => o.dispose && o.dispose()); group.removeFromParent(); };
  return api;
}
