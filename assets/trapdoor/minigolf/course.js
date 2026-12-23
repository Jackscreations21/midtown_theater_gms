// THE COURSE: the eighteen holes as numbers. Pure (no three.js): the ball's physics, the visitors' rounds, the sets and the tests all read this.
// Every hole has its own little frame: x and z are the floor's, measured from its corner `o`; heights are over the turf (BASE above the floor).
//   poly the kerb · walls [ax, az, bx, bz, r] fixed things a ball meets · movers what moves, a function of the clock with the period P · height(x, z) · tubes · water · belt
export const BASE = 0.03, R = 0.022, CUP = 0.054, G = 9.81, MU = 0.58, LIMIT = 6, TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, sm = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, mod = (t, p) => ((t % p) + p) % p;
export { clamp, sm, mod };
// corners cut or rounded: r a number, or one for each corner
function rounded(pts, r = 0.12, seg = 4) { const out = [], n = pts.length; for (let i = 0; i < n; i++) { const p = pts[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], q = p[2] ?? r, la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), k = Math.min(Math.abs(q), la * 0.48, lb * 0.48); if (k < 0.01) { out.push([p[0], p[1]]); continue; } const A = [p[0] + (a[0] - p[0]) / la * k, p[1] + (a[1] - p[1]) / la * k], B = [p[0] + (b[0] - p[0]) / lb * k, p[1] + (b[1] - p[1]) / lb * k]; const s = q < 0 ? 1 : Math.max(seg, Math.round(k * 9)); for (let j = 0; j <= s; j++) { const t = j / s, u = 1 - t; out.push([u * u * A[0] + 2 * u * t * p[0] + t * t * B[0], u * u * A[1] + 2 * u * t * p[1] + t * t * B[1]]); } } return out; }
const rect = (x0, z0, x1, z1, r = 0.02) => [[x0, z0, x1, z0, r], [x1, z0, x1, z1, r], [x1, z1, x0, z1, r], [x0, z1, x0, z0, r]];
// how far a door is open at t: open from a to b seconds of its period, `s` seconds to travel
export const door = (t, P, a, b, s = 0.7) => { const p = mod(t, P); let k = 0; for (const o of [-P, 0, P]) k = Math.max(k, Math.min(sm((p - a - o) / s), 1 - sm((p - b - o) / s))); return k; };
// one bar across the lane that lifts: h how high it goes
const gate = (id, x0, z0, x1, z1, P, a, b, h = 0.42, s = 0.7) => ({ id, k: t => door(t, P, a, b, s), n: 1, caps(t, o, i) { const y = h * door(t, P, a, b, s); put(o, i, x0, z0, x1, z1, 0.022, y, y + h); } });
function put(o, i, ax, az, bx, bz, r, y0 = 0, y1 = 9, e = 0.62, kick = 0) { i *= 10; o[i] = ax; o[i + 1] = az; o[i + 2] = bx; o[i + 3] = bz; o[i + 4] = r; o[i + 5] = y0; o[i + 6] = y1; o[i + 7] = e; o[i + 8] = kick; }
const ELL = [[4, 1.28], [4, 2.5], [0, 2.5, -0.55], [0, 0], [1.25, 0], [1.25, 1.28]];

export const HOLES = [
  { n: 1, id: 'loading-dock', name: 'The Loading Dock', from: 'The Understudy', par: 2, o: [34.55, 19.75], P: 8, c: ['#1fa35c', '#ff7a1a'], tip: 'Up the ramp while the truck is open.',
    poly: rounded([[0, 0.5], [2.95, 0.5], [2.95, 1.75], [0, 1.75]]), tee: [2.6, 1.12], cup: [0.42, 1.12], height: x => 0.14 * sm((1.95 - x) / 0.65), grid: 1,
    movers: [gate('truck', 1.2, 0.5, 1.2, 1.75, 8, 0.2, 4.8, 0.6)], walls: [] },
  { n: 2, id: 'leading-lady', name: 'The Leading Lady', from: 'Escape room 1', par: 2, o: [29.8, 19.55], P: 6, c: ['#b0246e', '#ffd23c'], tip: 'The lipsticks go up and down. The cut corner is a friend.',
    poly: rounded(ELL), tee: [3.6, 1.9], cup: [0.6, 0.5], walls: [],
    movers: [{ id: 'lipsticks', n: 3, k: (t, i) => 0.5 - 0.5 * Math.cos(TAU * (t / 6 + i / 3)), caps(t, o, i) { for (let j = 0; j < 3; j++) { const k = clamp((this.k(t, j) - 0.12) * 1.3, 0, 1), z = 1.56 + 0.33 * j; put(o, i + j, 2.35, z, 2.35, z, 0.1, 0, k > 0.02 ? 0.42 * k : -1); } } }] },
  { n: 3, id: 'forty-fathoms', name: 'Forty Fathoms', from: 'Escape room 2', par: 2, o: [24.75, 19.55], P: 9, c: ['#0a8f8a', '#ffb02e'], tip: 'In at the hatch when it is up, or the long way round the hull.',
    poly: rounded(ELL), tee: [3.6, 1.9], cup: [0.52, 0.46], walls: [[2.0, 1.28, 2.0, 1.5, 0.03], [2.0, 1.84, 2.0, 2.14, 0.03]],
    movers: [gate('hatch', 2.0, 1.5, 2.0, 1.84, 9, 0.5, 5, 0.4)], tubes: [{ in: [1.9, 1.67, 0.15], secs: 2.3, out: [1.02, 0.88], v: [-0.80, -0.67], path: [[1.9, 0.05, 1.67], [2.05, 0.3, 1.2], [2.3, 0.62, 0.75], [2.1, 1.0, 0.6], [1.7, 0.95, 0.62], [1.4, 0.4, 0.78], [1.02, 0.03, 0.88]] }] },
  { n: 4, id: 'last-tick', name: 'The Last Tick', from: 'Escape room 3', par: 3, o: [24.75, 22.95], P: 4, c: ['#2447c9', '#ffc83c'], tip: 'Past the pendulum, then off the two corners.',
    poly: rounded([[0, 0], [4, 0, -0.5], [4, 2.5, -0.5], [1.7, 2.5], [1.7, 1.32], [2.85, 1.32, 0.03], [2.85, 1.2, 0.03], [0, 1.2]]), tee: [0.42, 0.6], cup: [2.12, 1.92], walls: [],
    movers: [{ id: 'pendulum', n: 1, k: t => Math.sin(TAU * t / 4), caps(t, o, i) { const z = 0.6 + 0.47 * this.k(t); put(o, i, 1.9, z, 1.9, z, 0.12, 0, 9, 0.7); } }] },
  { n: 5, id: 'weighing-room', name: 'The Weighing Room', from: 'Escape room 4', par: 2, o: [24.75, 26.45], P: 10, c: ['#b5611c', '#28c7ff'], tip: 'When one pan is up, the other is down. Take the open side.',
    poly: rounded([[4, 0.65], [4, 1.88], [3.25, 1.88, 0.2], [2.85, 2.5, 0.2], [0, 2.5, -0.6], [0, 0, -0.6], [2.85, 0, 0.2], [3.25, 0.65, 0.2]]), tee: [3.62, 1.265], cup: [0.55, 1.25], walls: rect(1.55, 0.86, 2.5, 1.66, 0.04),
    movers: [gate('pan-north', 2.05, 0, 2.05, 0.82, 10, 0.3, 5.2, 0.45, 1.2), gate('pan-south', 2.05, 1.7, 2.05, 2.5, 10, 5.3, 10.2, 0.45, 1.2)] },
  { n: 6, id: 'storm-light', name: 'Storm Light', from: 'Escape room 5', par: 3, o: [24.75, 29.95], P: 8, c: ['#0f6fae', '#fff2a0'], tip: 'The gate lifts while the beam is on it.',
    poly: rounded([[0, 1.3], [0, 2.5], [4, 2.5, -0.6], [4, 0], [2.35, 0], [2.35, 1.3]]), tee: [0.42, 1.9], cup: [3.18, 0.5], walls: [], height: (x, z) => 0.09 * sm((1.5 - z) / 0.5) * sm((x - 2.1) / 0.25) + 0.035 * Math.max(0, Math.sin((x - 2.05) * 7.4)) * sm((x - 2.05) / 0.1) * sm((2.92 - x) / 0.1), grid: 1,
    movers: [gate('light-gate', 1.6, 1.3, 1.6, 2.5, 8, 1.0, 4.2, 0.4, 0.6)], beam: t => TAU * (t - 2.6) / 8 },
  { n: 7, id: 'after-closing', name: 'After Closing', from: 'Escape room 6', par: 3, o: [24.75, 33.45], P: 3, c: ['#5b1fb8', '#ff4fa0'], tip: 'Round the top like a pinball. The bumpers kick.',
    poly: rounded([[4, 0, 0.2], [4, 2.5], [0, 2.5, 1.15], [0, 0, 1.15]], 0.12, 8), tee: [3.62, 2.22], cup: [3.5, 0.98], walls: [[4, 1.95, 1.35, 1.95, 0.03], [2.72, 0, 2.72, 0.3, 0.03], [2.72, 1.95, 2.72, 1.66, 0.03]],
    movers: [{ id: 'bumpers', n: 3, k: () => 0, caps(t, o, i) { const B = this.at; for (let j = 0; j < 3; j++) put(o, i + j, B[j][0], B[j][1], B[j][0], B[j][1], 0.13, 0, 9, 1.0, 0.9); }, at: [[1.15, 0.62], [0.95, 1.32], [1.85, 1.02]] },
      { id: 'flippers', n: 2, k: t => Math.max(0, Math.sin(TAU * t / 3)) ** 2, caps(t, o, i) { const a = 0.95 - 1.15 * this.k(t), L = 0.42; put(o, i, 2.72, 0.3, 2.72 + L * Math.sin(a), 0.3 + L * Math.cos(a), 0.035, 0, 9, 0.85); put(o, i + 1, 2.72, 1.66, 2.72 + L * Math.sin(a), 1.66 - L * Math.cos(a), 0.035, 0, 9, 0.85); } }] },
  { n: 8, id: 'time-lock', name: 'The Time Lock', from: 'Escape room 7', par: 2, o: [29.8, 33.45], P: 12, c: ['#0f8a4a', '#ffd700'], tip: 'The great door opens on the clock, and shuts on it too.',
    poly: rounded([[0, 0.62], [1.9, 0.62, 0.03], [1.9, 0, 0.03], [4, 0, 0.3], [4, 2.5, 0.3], [1.9, 2.5, 0.03], [1.9, 1.88, 0.03], [0, 1.88]]), tee: [0.42, 1.25], cup: [3.45, 1.25], walls: [[1.9, 0.62, 1.9, 0.85, 0.05], [1.9, 1.65, 1.9, 1.88, 0.05], ...rect(2.85, 0.42, 3.1, 0.95), ...rect(2.85, 1.55, 3.1, 2.08)],
    movers: [{ id: 'vault', n: 1, k: t => door(t, 12, 1, 7, 1.6), caps(t, o, i) { const a = 1.75 * this.k(t); put(o, i, 1.93, 0.83, 1.93 + 0.8 * Math.sin(a), 0.83 + 0.8 * Math.cos(a), 0.045); } }] },
  { n: 9, id: 'airlock-nine', name: 'Airlock Nine', from: 'Escape room 8', par: 3, o: [29.8, 29.95], P: 10, c: ['#3a4bd8', '#ff7b2e'], tip: 'One door shuts as the other opens. Wait in the lock, or thread them both.',
    poly: rounded(ELL), tee: [3.6, 1.9], cup: [0.62, 0.48], walls: [], height: (x, z) => 0.03 * Math.exp(-((x - 0.62) ** 2 + (z - 1.12) ** 2) / 0.05), grid: 1,
    movers: [gate('outer', 2.75, 1.28, 2.75, 2.5, 10, 0, 4.6, 0.45, 0.5), gate('inner', 1.75, 1.28, 1.75, 2.5, 10, 3.6, 8.6, 0.45, 0.5)] },
  { n: 10, id: 'the-half', name: 'The Half', from: 'Escape room 9', par: 2, o: [29.8, 26.45], P: 9, c: ['#a01f34', '#46a6ff'], tip: 'Up on the stage while the curtain is out. Mind the sandbag.',
    poly: rounded([[0, 1.3], [0, 2.5], [4, 2.5, -0.55], [4, 0], [2.35, 0], [2.35, 1.3]]), tee: [0.42, 1.9], cup: [3.18, 0.5], walls: [], height: x => 0.09 * sm((x - 1.35) / 0.6), grid: 1,
    movers: [gate('curtain', 2.12, 1.3, 2.12, 2.5, 9, 0.4, 5.4, 0.7, 1.1), { id: 'sandbag', n: 1, k: t => 0.5 - 0.5 * Math.cos(TAU * t / 9 * 2), caps(t, o, i) { const y = 0.09 + 0.55 * clamp(this.k(t) * 1.3 - 0.15, 0, 1); put(o, i, 3.18, 1.28, 3.18, 1.28, 0.11, y, y + 0.4); } }] },
  { n: 11, id: 'vanishing-act', name: 'The Vanishing Act', from: 'Escape room 10', par: 3, o: [29.8, 22.95], P: 8, c: ['#4a22b0', '#e8e4ff'], tip: 'Into the cabinet, and out of the hat.',
    poly: rounded([[3.7, 0], [3.7, 1.16, 0.06], [1.0, 1.16, 0.03], [1.0, 1.34, 0.03], [3.7, 1.34, 0.06], [3.7, 2.5], [0, 2.5, -0.5], [0, 0, -0.5]]), tee: [3.3, 1.92], cup: [3.0, 0.58], walls: [[1.45, 1.34, 1.45, 1.58, 0.03], [1.45, 1.94, 1.45, 2.18, 0.03]],
    movers: [gate('cabinet', 1.45, 1.58, 1.45, 1.94, 8, 0.4, 4.4, 0.4)], tubes: [{ in: [1.35, 1.76, 0.15], secs: 1.9, hidden: true, out: [1.72, 0.58], v: [1.32, 0], path: [[1.35, 0.03, 1.76], [1.35, 0.06, 1.7], [1.62, 0.34, 0.58], [1.72, 0.03, 0.58]] }] },
  { n: 12, id: 'revolving-door', name: 'The Revolving Door', from: "The Heist at Pemberton's", par: 3, o: [37.7, 23.5], P: 4, c: ['#14806a', '#ffd76a'], tip: 'Let the door carry the ball through.',
    poly: rounded([[0, 0], [1.25, 0], [1.25, 5.1], [0, 5.1]]), tee: [0.625, 0.4], cup: [0.625, 4.55], walls: [[0.05, 2.2, 0.05, 2.2, 0.075], [1.2, 2.2, 1.2, 2.2, 0.075], [0.36, 3.5, 0.36, 3.5, 0.075], [0.92, 3.82, 0.92, 3.82, 0.075]],
    movers: [{ id: 'revolve', n: 4, k: t => TAU * mod(t, 16) / 16, caps(t, o, i) { const a = this.k(t); for (let j = 0; j < 4; j++) { const b = a + j * TAU / 4; put(o, i + j, 0.625, 2.2, 0.625 + 0.47 * Math.sin(b), 2.2 + 0.47 * Math.cos(b), 0.015, 0, 9, 0.4); } } }] },
  { n: 13, id: 'toy-train', name: 'The Toy Department', from: "The Heist at Pemberton's", par: 2, o: [39.85, 23.5], P: 9, c: ['#b32424', '#5dff8a'], tip: 'Round the tree behind the last carriage.',
    poly: rounded([[0, 0], [1.25, 0], [1.25, 5.1], [0, 5.1]]), tee: [0.625, 4.7], cup: [0.625, 0.55], walls: [[0.625, 2.5, 0.625, 2.5, 0.2], [0.02, 2.5, 0.02, 2.5, 0.09], [1.23, 2.5, 1.23, 2.5, 0.09]],
    movers: [{ id: 'train', n: 5, k: t => TAU * mod(t, 9) / 9, caps(t, o, i) { const a = this.k(t); for (let j = 0; j < 5; j++) { const b = a - j * 0.42, x = 0.625 + 0.41 * Math.sin(b), z = 2.5 + 0.41 * Math.cos(b); put(o, i + j, x, z, x, z, 0.085, 0, 9, 0.5); } } }] },
  { n: 14, id: 'bus-stop', name: 'The Bus Stop', from: 'Wrong Way', par: 3, o: [42.0, 23.5], P: 10, c: ['#5a6b1a', '#ffe14a'], tip: 'There is always another bus. Go behind this one.',
    poly: rounded([[0, 0], [1.25, 0], [1.25, 5.1], [0, 5.1]]), tee: [0.625, 0.4], cup: [0.625, 4.55], walls: [],
    movers: [{ id: 'buses', n: 2, k: t => door(t, 10, 0.4, 5.4, 2.6), caps(t, o, i) { const k = this.k(t), a = 0.4 + 0.45 * k, b = 0.85 - 0.45 * k; put(o, i, a - 0.26, 1.85, a + 0.26, 1.85, 0.12); put(o, i + 1, b - 0.26, 2.95, b + 0.26, 2.95, 0.12); } }] },
  { n: 15, id: 'the-revolve', name: 'Act Two', from: 'The Understudy', par: 2, o: [44.15, 23.5], P: 10, c: ['#1b63c4', '#ff3df0'], tip: 'The stage turns and takes the ball with it.',
    poly: rounded([[0, 0], [1.25, 0], [1.25, 5.1], [0, 5.1]]), tee: [0.625, 4.7], cup: [0.625, 0.55], walls: [[0.0, 1.95, 0.0, 1.95, 0.1], [1.25, 1.95, 1.25, 1.95, 0.1], [0.0, 3.05, 0.0, 3.05, 0.1], [1.25, 3.05, 1.25, 3.05, 0.1]],
    movers: [{ id: 'stage', n: 3, k: t => TAU * mod(t, 20) / 20, caps(t, o, i) { const a = this.k(t), s = Math.sin(a), c = Math.cos(a), X = 0.625, Z = 2.5; put(o, i, X, Z, X, Z, 0.13); for (let j = 0; j < 2; j++) { const q = j ? -1 : 1, x = X + q * 0.36 * s, z = Z + q * 0.36 * c; put(o, i + 1 + j, x - 0.1 * c, z + 0.1 * s, x + 0.1 * c, z - 0.1 * s, 0.06); } } }],
    disc: [0.625, 2.5, 0.56], belt(x, z, o) { const w = TAU / 20, dx = x - 0.625, dz = z - 2.5; if (dx * dx + dz * dz > 0.3136) return false; o[0] = w * dz; o[1] = -w * dx; return true; } },
  { n: 16, id: 'the-pier', name: 'The Pier', from: 'Wrong Way', par: 3, o: [46.3, 23.5], P: 4, c: ['#8a4b16', '#36d8ff'], tip: 'Keep to the planks, and go between the gondolas. A wet ball costs a stroke.',
    poly: rounded([[0, 0], [1.25, 0], [1.25, 5.1], [0, 5.1]]), tee: [0.625, 0.4], cup: [0.625, 4.6], walls: [], height: (x, z) => 0.05 * Math.exp(-((z - 1.25) ** 2) / 0.05), grid: 1, water: (x, z) => z > 2.15 && z < 3.4 && Math.abs(x - 0.625) > 0.33,
    movers: [{ id: 'wheel', n: 8, k: t => TAU * mod(t, 32) / 32, caps(t, o, i) { const a = this.k(t); for (let j = 0; j < 8; j++) { const b = a + j * TAU / 8, x = 0.625 + 0.7 * Math.sin(b), y = 0.8 - 0.7 * Math.cos(b) - 0.09; put(o, i + j, x, 2.78, x, 2.78, 0.075, y, y + 0.18); } } }] },
  { n: 17, id: 'load-in', name: 'The Load-In', from: 'The Understudy', par: 2, o: [48.45, 23.5], P: 8, c: ['#156e9e', '#ff5a2a'], tip: 'Under one truss, past the amps, under the other.',
    poly: rounded([[0, 0], [1.4, 0], [1.4, 5.1], [0, 5.1]]), tee: [0.7, 4.7], cup: [0.7, 0.55], walls: [...rect(0, 2.42, 0.5, 2.75), ...rect(1.05, 1.15, 1.4, 1.42)],
    movers: [gate('truss-a', 0, 3.45, 1.4, 3.45, 8, 0, 4.2, 0.9, 1.2), gate('truss-b', 0, 1.85, 1.4, 1.85, 8, 3.2, 7.4, 0.9, 1.2)] },
  { n: 18, id: 'painted-sun', name: 'Under the Painted Sun', from: 'Wrong Way', par: 2, o: [45.95, 19.65], P: 6, c: ['#c4581a', '#ffdf3c'], tip: 'Through the sun’s rays and home.',
    poly: (() => { const L = []; const cx = 1.15, cz = 1.25, r = 1.12, a0 = Math.asin(0.5 / r); for (let i = 0; i <= 30; i++) { const a = a0 + (TAU - 2 * a0) * i / 30; L.push([cx + r * Math.cos(a), cz + r * Math.sin(a)]); } L.push([4, 0.75], [4, 1.75]); return L; })(), tee: [3.62, 1.25], cup: [1.15, 1.25], walls: [], height: x => 0.1 * sm((3.0 - x) / 0.7), grid: 1,
    movers: [{ id: 'sun', n: 12, k: t => TAU * mod(t, 18) / 18, caps(t, o, i) { const a = this.k(t), r = 0.5; for (let j = 0; j < 3; j++) for (let q = 0; q < 4; q++) { const b = a + j * TAU / 3 + q * 0.3, c = b + 0.3; put(o, i + j * 4 + q, 1.15 + r * Math.cos(b), 1.25 - r * Math.sin(b), 1.15 + r * Math.cos(c), 1.25 - r * Math.sin(c), 0.03, 0, 9, 0.6); } } }] },
];
export const inside = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
for (const h of HOLES) { h.i = h.n - 1; h.nc = h.movers.reduce((s, m) => s + m.n, 0); h.y = h.height || (() => 0); h.edge = h.poly.map((p, i) => { const q = h.poly[(i + 1) % h.poly.length]; return [p[0], p[1], q[0], q[1], 0]; }).concat(h.walls); h.box = [Math.min(...h.poly.map(p => p[0])), Math.max(...h.poly.map(p => p[0])), Math.min(...h.poly.map(p => p[1])), Math.max(...h.poly.map(p => p[1]))]; }
export const PAR = () => HOLES.reduce((s, h) => s + h.par, 0);
export const holeAt = (x, z) => HOLES.find(h => { const a = x - h.o[0], b = z - h.o[1]; return a > h.box[0] && a < h.box[1] && b > h.box[2] && b < h.box[3] && inside(h.poly, a, b); });
export const floorY = (x, z) => { const h = holeAt(x, z); return h ? BASE + h.y(x - h.o[0], z - h.o[1]) : 0; };
export const world = (h, x, z) => [h.o[0] + x, h.o[1] + z];
