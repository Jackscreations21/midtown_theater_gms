/* THE FILM in number 11  (assets/magic-show/film.js). BUILDERS ONLY. 96 s, one round of `trance` (a bar 2.4 s): the four in this theatre with nobody in it; the three things into the chest; the chest hauled up to
   where it has hung all night; and off they run, into the house. Looked at from upstage, so that the empty seats are behind them. A clock of its own, 0 to 96; nothing in it is on the evening's. */
import { Line, F, STAIR, STALLS } from './track.js'; import * as PLAN from './plan.js'; import { makeThings } from './things.js';
const PI = Math.PI, CH = PLAN.PLACE.chest, WHO = ['silas', 'cass', 'ren', 'bell2'], UPST = 0, sm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
/* each thing: who has it, when it is held up to the lens, when it is let go of, where it lies */
export const GIVE = [['silas', 20.4, 26.2, -0.09], ['cass', 30, 35.8, 0], ['ren', 39.6, 45.4, 0.08]];
const ROPE = [4.75, 1.25], PULL = [58.4, 82], BEAT = 1.2;
export class Film {
  constructor(o) { Object.assign(this, o); this.group = new o.THREE.Group(); this.group.name = 'mg: the film'; this.group.visible = false; this.Q = null; }
  /* where the chest is at t: the set's own track */
  chest(t) { return PLAN.value('chest.y', 'fa-film', t); }
  build() {
    const { THREE, W, mat, bag } = this, bench = f => { const b = new W.Bench(THREE, bag); f(b); return b.mesh('piece', mat.smooth); }, EV = { scene: T => ['fa-film', T], piece: (n, T) => PLAN.pieceAt(n, 'fa-film', T), value: (k, T) => PLAN.value(k, 'fa-film', T) }, P = {}, at = { silas: [CH[0], 0.52], cass: [3.32, 0.7], ren: [1.48, 0.7], bell2: [0.62, 1.0] };
    WHO.forEach((w, i) => { const p = P[w] = new Line(EV, w, [9.2 + 0.9 * i, 0, 3.3], F(90)); p.along(0.4 + 0.5 * i, [[6.0, 0, 3.0], [4.6, 0, 1.6], [4.3, 0, 0.45], [at[w][0], 0, at[w][1]]], { f: UPST, v: 1.5 }); });
    const { silas, cass, ren, bell2 } = P; silas.turn(10.4, PI, 0.8); silas.do(11, 'fa-ask-both'); silas.turn(15.2, UPST, 0.8); silas.do(15.6, 'fa-small', [1.5, 1.6, 7]); cass.turn(11.6, PI, 0.8); cass.do(12.2, 'fa-point-high', [0, 7, -30]); cass.turn(16.2, UPST, 0.8); cass.do(16.4, 'idle'); ren.do(12.6, 'strut', null, { rate: 0.83 }).do(17, 'idle'); bell2.do(13.4, 'folded', [1, 1.5, 7]);
    /* held up to the lens, and let go over the chest */
    for (const [w, a, b, x] of GIVE) { const p = P[w]; p.hand(a - 0.5, b - 1.3, 'R', [CH[0] + 0.12, 1.47, 1.62], { ease: 0.6, f: [0, 1, 0.1] }); p.hand(b - 1.5, b + 0.5, 'R', [CH[0] + x, 1.3, CH[1]], { ease: 0.5, f: [0, -1, 0.1] }); p.do(b + 0.7, 'fa-small', [1.5, 1.6, 6]); if (w !== 'silas') { p.along(a - 2.4, [[CH[0] + (w === 'cass' ? 0.42 : -0.42), 0, 0.5]], { f: UPST, v: 0.9 }); p.along(b + 0.9, [[at[w][0], 0, at[w][1]]], { f: UPST, v: 0.9 }); } else { p.along(b + 0.9, [[2.0, 0, 0.35]], { f: UPST, v: 0.7 }); p.along(46.6, [[CH[0], 0, 0.52]], { f: UPST, v: 0.8 }); } }
    /* the lid, and the lock */
    silas.hand(48.1, 50.3, 'R', t => { const k = sm((t - 48.6) / 1.4); return [CH[0], 1.56 - 0.28 * k, CH[1] + 0.16 - 0.3 * k]; }, { ease: 0.5 }); silas.hand(51.6, 54.4, 'R', t => [CH[0] + 0.01 * Math.sin(t * 9), 1.08, CH[1] - 0.2], { ease: 0.5 }); silas.do(54.8, 'fa-ta', [1.5, 1.6, 6], { k: 0.5 }).do(58, 'idle', [CH[0], 3, CH[1]]); cass.do(51, 'fa-ask', [CH[0], 1, CH[1]]).do(56, 'idle', [CH[0], 3, CH[1]]);
    /* hand over hand, the two of them, turn about */
    ren.along(47.2, [[2.9, 0, 0.3], [4.2, 0, 0.35], [ROPE[0] - 0.42, 0, ROPE[1] - 0.18]], { f: F(-100), v: 1.2 }); bell2.along(47.6, [[1.3, 0, 2.3], [4.0, 0, 2.4], [ROPE[0] + 0.1, 0, ROPE[1] + 0.5]], { f: PI, v: 1.4 });
    for (const [p, d] of [[ren, 0], [bell2, BEAT / 2]]) for (const [s, q] of [['L', 0], ['R', BEAT]]) p.hand(PULL[0] - 1, PULL[1] + 0.5, s, t => { const u = ((t - PULL[0] + d + q) / (2 * BEAT) % 1 + 1) % 1, y = u < 0.62 ? 1.92 - 1.0 * sm(u / 0.62) : 0.92 + 1.0 * sm((u - 0.62) / 0.38); return [ROPE[0] + (u > 0.62 ? 0.05 : 0), (p === ren ? -0.08 : 0.1) + y, ROPE[1]]; }, { ease: 0.5, f: [0, 0.3, 1] });
    cass.do(64, 'clap', [CH[0], 4, CH[1]]).do(69, 'fa-point-high', [0, 6, -30]).do(75, 'idle', [CH[0], 4.5, CH[1]]); silas.do(62, 'fa-raise', [CH[0], 3, CH[1]]).do(74, 'fa-small', [CH[0], 4.5, CH[1]]);
    /* into the lens; over their shoulders at the back of the house; and there they go */
    const END = { silas: [2.0, 0.75], cass: [3.0, 0.95], ren: [4.0, 0.75], bell2: [1.0, 1.0] }; WHO.forEach((w, i) => { const p = P[w]; p.along(Math.max(p.T, 82.7), [[END[w][0], 0, END[w][1]]], { f: UPST, v: 1.5 }); p.do(85.6 + 0.1 * i, 'fa-small', [1.5, 1.65, 6]); p.turn(87.8 + 0.12 * i, F(20), 0.5); p.do(88.2 + 0.12 * i, 'fa-point-high', [-20, 4, -28]); p.along(90.1 + 0.28 * i, [[-5.4, 0, 0.5], [STAIR.x, 0, 0.5], [STAIR.x, 0, STAIR.lip], [STAIR.x, STALLS, STAIR.foot], [-8.6, STALLS, -2.6], [-10.6, -0.87, -4.9], [-13.2, 0, -8.6]], { v: 3.0 }); });
    this.P = P; this.Q = WHO.map(w => this.make(w, P[w])); for (const q of this.Q) this.group.add(q.B.group);
    this.things = makeThings(THREE, bench); this.things.forEach(m => this.group.add(m));
    /* the rope: from the grid to a coil on the deck; its lay runs down as it is hauled */
    const g = new THREE.CylinderGeometry(0.014, 0.014, 9, 10, 90), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const y = a.getY(i), t = Math.atan2(a.getZ(i), a.getX(i)), k = Math.hypot(a.getX(i), a.getZ(i)) < 1e-4 ? 0 : 0.014 + 0.003 * Math.cos(3 * t - y * 60); a.setX(i, k * Math.cos(t)); a.setZ(i, k * Math.sin(t)); } g.computeVertexNormals(); bag.push(g); const rm = new THREE.MeshStandardMaterial({ color: '#b79a68', roughness: 0.9 }); bag.push(rm); this.rope = new THREE.Mesh(g, rm); this.group.add(this.rope); const coil = bench(b => { for (let i = 0; i < 5; i++) b.add(new THREE.TorusGeometry(0.17 - 0.012 * (i % 2), 0.014, 8, 34), '#b79a68', 0, 0.014 + 0.026 * i, 0, PI / 2); }); coil.position.set(ROPE[0] + 0.16, 0, ROPE[1] + 0.02); this.group.add(coil); this.v = new THREE.Vector3();
  }
  at(t) {
    t = Math.max(0, Math.min(95.99, t)); if (!this.Q) this.build(); for (const q of this.Q) this.pose(q, t); this.group.updateMatrixWorld(true); const y = this.chest(t), g = this.group;
    GIVE.forEach(([w, a, b, x], i) => { const m = this.things[i], q = this.Q[WHO.indexOf(w)], k = sm((t - b) / 0.35), h = q.B.grips.R.getWorldPosition(this.v); g.worldToLocal(h); const up = sm((t - a + 0.5) / 0.6) * (1 - sm((t - b + 1.4) / 0.5)), Y = h.y - 0.02 + 0.05 * up, Z = h.z + 0.03 * up; m.position.set(h.x + (CH[0] + x - h.x) * k, Y + (y + 0.05 - Y) * k, Z + (CH[1] - Z) * k); m.rotation.set(0, 0.35 * Math.sin(t * 1.3) * up, 0); });
    this.rope.position.set(ROPE[0], 4.5 - (y - this.chest(0)) % 0.1047, ROPE[1]); return true;
  }
  /* five shots, each at rest but for a slow drift */
  camera(t) {
    const d = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), S = [[0, 19.2, [-2.6, 2.5, 8.2], [-1.4, 2.2, 7.2], [1.6, 1.1, -0.6], 54], [19.2, 48, [2.95, 1.62, 3.15], [2.75, 1.58, 2.95], [2.38, 1.27, 1.2], 40], [48, 57.6, [1.7, 1.5, 3.0], [1.95, 1.4, 2.7], [2.5, 1.08, 1.1], 40], [57.6, 82.2, [-0.9, 1.1, 6.6], [-0.3, 1.0, 6.0], [3.3, 2.7, 0.6], 66], [82.2, 96.1, [1.7, 1.66, 5.3], [1.5, 1.7, 4.9], [1.3, 1.25, -1.5], 56]];
    const q = S.find(s => t < s[1]) || S[4], k = (t - q[0]) / (q[1] - q[0]); return { p: d(q[2], q[3], k), t: q[4], fov: q[5] };
  }
}
