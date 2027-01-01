/* THE MAGIC SHOW'S LOAD-OUT: WHAT WAITS FOR WHAT  (assets/magic-show/loadorder.js)  BUILDERS ONLY. The steps are loadout.js's; one after another they take 343 minutes. Here is what each really has to wait for, so that the
   gangs can work side by side (assets/visiting-show/loadplan.js), and what stands in the way until it is struck. */
import { DIM, PIECES, FOOT, pieceAt } from './plan.js'; import { carriers, schedule } from './loadout-lengths.js'; import { UNITS, CARRY, LOAD, steps } from './loadout.js';
export const AFTER = { safe: [], 'floor shut': ['safe'], props: ['safe'], chest: ['safe'], foyer: ['safe'], house: ['safe'], whole: ['floor shut', 'dock'], frame: ['whole'], behind: ['whole'], cage: ['whole'], dock: ['great piece'], lifter: ['whole'], press: ['whole'],
  silks: ['frame', 'cage', 'press'], 'front cloth': ['silks'], blacks: ['front cloth'], 'the black': ['blacks'], wall: ['front cloth'], 'trusses in': ['the black', 'behind'], lamps: ['trusses in', 'wall'], cable: ['lamps'], eye: ['lamps'],
  'truss 3': ['eye'], 'truss 2': ['eye'], 'truss 1': ['truss 2', 'truss 3', 'cable'], legs: ['truss 1'], floor: ['legs'], plugs: ['floor'], under: ['plugs'], 'great piece': ['safe'], swept: ['floor', 'plugs', 'under'] };
/* where people work at a step that leaves no load behind it, contract x, z */
export const AT = { safe: [[-6, 3], [6, 3], [-3, 8], [3, 8]], 'floor shut': [[0, 6.4], [-4.5, 6.4], [4.8, 8.8]], 'trusses in': [[-5, 8.5], [5, 8.5], [-4, 10.4], [4, 10.4]], plugs: [[0, 6.4], [-4.5, 6.4], [4.8, 8.8]], swept: [[-5, 3], [5, 3], [-5, 8], [5, 8], [0, 5], [0, 10]] };
/* (the packing fills in the order of the strike by itself: nobody changes places) */
export const SLOTS = {};
export const blocks = () => PIECES.flatMap(id => { const f = FOOT[id]; if (!f || /^(plane|ace|whole|wideSilk|press)$/.test(id)) return []; const q = pieceAt(id, 'fa-after', 599), a = (q.yaw || 0) * Math.PI / 180, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)); return [{ id, x: q.x, z: q.z, w: f[0] * c + f[1] * s, d: f[0] * s + f[1] * c }]; });
/* where the four who pack the small things begin and end (company.pack(0) and pack(1), hands): contract x, z, facing */
export const HANDS = { props: { until: .667, from: [[-8.6, 1.5, .44], [-10.34, 3.1, 1.57], [-6.6, 3, 2.47], [-8.6, 4.8, .78]], to: [[-7.4, 15.14, -3.14], [-11.96, 5.89, -1.53], [-8.88, 2.04, -.75], [-10.33, 3.5, -1.57]] } };
/* WHOSE HANDS. tasks(step): what in a step of the set wants somebody at it, and when: u0 to u1 of the step, by how many, and where the j-th of them is at u: [x, z, facing], contract metres. The same seconds and ways as strike.js moves the pieces
   by (units, carry, press): who changes them there changes them here. roll: pushed from behind; carry: in their hands; cloth: two hold it, at its two ends */
const cl = u => Math.max(0, Math.min(1, u)), sm = u => { u = cl(u); return u * u * (3 - 2 * u); }, part = (u, a, b) => cl((u - a) / (b - a)), PROP = {"flight seat": [6.1, 0, 1.5], "prompt table": [12.05, 0, 0.95], "props table": [-12.05, 0, 0.95]};
const along = (q, u) => { const L = [0]; for (let i = 1; i < q.length; i++) L.push(L[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1])); const d = u * L[L.length - 1]; let i = 1; while (i < q.length - 1 && d > L[i]) i++; const k = (d - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]); return [q[i - 1][0] + (q[i][0] - q[i - 1][0]) * k, q[i - 1][1] + (q[i][1] - q[i - 1][1]) * k]; };
const heading = (q, u) => { const a = along(q, cl(u - .04)), b = along(q, cl(u + .04)); return Math.atan2(b[0] - a[0], b[1] - a[1]); };
const home = k => { if (PROP[k]) return [PROP[k][0], PROP[k][2]]; const p = pieceAt(k, 'fa-after', 599); return [p.x, p.z]; };
export function tasks(id) {
  const out = [], s = steps().find(q => q.id === id), U = UNITS[id] || [], push = (q, half, by, u0, u1, v) => out.push({ kind: 'roll', u0, u1, by, at: (j, u) => { const k = v(u), p = along(q, k), h = heading(q, k), n = Math.abs(half[0] * Math.sin(h)) + Math.abs(half[1] * Math.cos(h)) + .38, a = (j - (by - 1) / 2) * .62; return [p[0] - Math.sin(h) * n + Math.cos(h) * a, p[1] - Math.cos(h) * n - Math.sin(h) * a, h]; } });
  if (id === 'press') push([home('anvil'), [-.57, 21.85], [-.57, 12.85], [0, 6.4]], FOOT.anvil.map(v => v / 2), 4, 0, .22, u => sm(part(u, 0, .22)));
  U.forEach((q, i) => { const u = w => (i + w) / U.length, w = v => part(v, i / U.length, (i + 1) / U.length); for (const [k, to, , via] of q.first || []) push([home(k), ...(via || []), to], (FOOT[k] || [.6, .6]).map(v => v / 2), 2, u(0), u(.40), v => sm(part(w(v), 0, .40)));
    const c = q.own ? LOAD[q.load].size : q.cloak, p = q.at || s.makes[q.load], turned = q.own && Math.abs(Math.sin((s.makes[q.load][2] || 0) * Math.PI / 180)) > .7, [a, b] = turned ? [c[1], c[0]] : c, x = a >= b; out.push({ kind: 'cloth', u0: u(id === 'cage' ? .22 : .48), u1: u(q.own ? .64 : .86), by: 2, at: j => { const e = j ? 1 : -1; return x ? [p[0] + e * (a / 2 + .36), p[1], -e * Math.PI / 2] : [p[0], p[1] + e * (b / 2 + .36), e > 0 ? Math.PI : 0]; } }); });
  if (id === 'props') for (const q of CARRY) { const c = s.makes[q.cart], h = home(q.id), to = [c[0] + q.slot[0], c[1] + q.slot[2]], way = [h, ...q.way, to], e = { camera: .25, littleStand: .47, cardTable: .6, chair: .23 }[q.id] || .55; out.push({ kind: 'carry', u0: q.from, u1: q.to, by: q.by, at: (j, v) => { const a = part(v, q.from, q.to), k = sm(part(a, .10, .78)), p = along(way, k), f = heading(way, k); return q.by === 1 ? [p[0] - Math.sin(f) * .5, p[1] - Math.cos(f) * .5, f] : [p[0] + (j ? 1 : -1) * (e + .28), p[1], f]; } }); }
  if (id === 'plugs') ['T1', 'T2', 'T3'].forEach((k, i) => { const t = DIM.traps[k], z = (t.z[0] + t.z[1]) / 2; out.push({ kind: 'cloth', u0: (i + .08) / 3, u1: (i + .92) / 3, by: 2, at: j => (j ? [t.x[1] + .62, z, -Math.PI / 2] : [t.x[0] - .62, z, Math.PI / 2]) }); });
  out.push(...carriers(id));
  return out.sort((a, b) => a.u0 - b.u0);
}
/* steps whose carts are wanted as they begin: they fill as the lengths come */
export const EARLY = id => id === 'floor' || !!schedule(id);
