/* THE MAGIC SHOW'S LOAD-OUT: WHAT WAITS FOR WHAT  (assets/magic-show/loadorder.js)  BUILDERS ONLY. The steps are loadout.js's; one after another they take 343 minutes. Here is what each really has to wait for, so that the
   gangs can work side by side (assets/visiting-show/loadplan.js), and what stands in the way until it is struck. */
import { PIECES, FOOT, pieceAt } from './plan.js';
export const AFTER = { safe: [], 'floor shut': ['safe'], props: ['safe'], chest: ['safe'], foyer: ['safe'], house: ['safe'], whole: ['floor shut'], frame: ['whole'], behind: ['whole'], cage: ['whole'], dock: ['whole'], press: ['whole'],
  silks: ['frame', 'cage', 'press'], 'front cloth': ['silks'], blacks: ['front cloth'], 'the black': ['blacks'], wall: ['front cloth'], 'trusses in': ['the black', 'behind'], lamps: ['trusses in', 'wall'], cable: ['lamps'], eye: ['lamps'],
  'truss 3': ['eye'], 'truss 2': ['eye'], 'truss 1': ['truss 2', 'truss 3', 'cable'], legs: ['truss 1'], floor: ['legs'], plugs: ['floor'], under: ['plugs'], 'great piece': ['dock'], swept: ['floor', 'plugs', 'under'] };
/* where people work at a step that leaves no load behind it, contract x, z */
export const AT = { safe: [[-6, 3], [6, 3], [-3, 8], [3, 8]], 'floor shut': [[0, 6.4], [-4.5, 6.4], [4.8, 8.8]], 'trusses in': [[-5, 8.5], [5, 8.5], [-4, 10.4], [4, 10.4]], plugs: [[0, 6.4], [-4.5, 6.4], [4.8, 8.8]], swept: [[-5, 3], [5, 3], [-5, 8], [5, 8], [0, 5], [0, 10]] };
export const blocks = () => PIECES.flatMap(id => { const f = FOOT[id]; if (!f || /^(plane|ace|whole|wideSilk|press)$/.test(id)) return []; const q = pieceAt(id, 'fa-after', 599), a = (q.yaw || 0) * Math.PI / 180, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)); return [{ id, x: q.x, z: q.z, w: f[0] * c + f[1] * s, d: f[0] * s + f[1] * c }]; });
