/* A VISITING SHOW'S LIGHT: the parts every show on the Van Wezel's stage shares (assets/visiting-show/light-kit.js; docs/double-double-production.md)
   The arithmetic, the hall's rig (its channels and where they can point), a song's beat, and the mixing of looks. Pure: no page, no three.js.
   Used by assets/worst-kept-secret/show.js and assets/double-double/show.js; what a show's own light looks like is in those. */
export const sm = u => u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u), cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const ramp = (t, a, b) => sm((t - a) / Math.max(1e-6, b - a)), win = (t, a, b, c, d) => ramp(t, a, b) * (1 - ramp(t, c, d));
export const rgb = h => { const v = parseInt(h.slice(1), 16), f = c => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }; return [f(v >> 16), f((v >> 8) & 255), f(v & 255)]; };
export const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const noise = (t, seed = 0) => { const i = Math.floor(t), f = sm(t - i); return hash(i + seed * 57.3) * (1 - f) + hash(i + 1 + seed * 57.3) * f; };
// THE RIG (the Van Wezel's own hang: channels of assets/understudy-lighting.json, as Wrong Way uses them)
export const RIG = { foh: [1, 2, 3, 4, 5, 6, 7, 8], fohm: [11, 12, 13, 14, 15, 16], e1: [21, 22, 23, 24, 25, 26], e2: [31, 32, 33, 34, 35, 36, 37, 38], e3: [41, 42, 43, 44, 45, 46], e4: [51, 52, 53, 54, 55, 56, 57, 58] };
export const RX = { foh: 2, fohm: 2.5, e1: 2.5, e2: 2, e3: 2.5, e4: 2 }, rx = (g, i) => ((RIG[g].length - 1) / 2 - i) * RX[g];
export const CHANNELS = Object.values(RIG).flat();
const DEPTH = { foh: 2.4, fohm: 2.4, e1: 2.4, e2: 3.2, e3: 5.2, e4: 7.6 };
export const FOCUS = { fore: (g, i) => [rx(g, i) * 0.6, 0, -1.6], down: (g, i) => [rx(g, i) * 0.9, 0, DEPTH[g]], fanA: (g, i) => [rx(g, i) * 1.35, 0, DEPTH[g] - 0.6], fanB: (g, i) => [rx(g, i) * 0.35, 0, DEPTH[g] + 0.6], cross: (g, i) => [-rx(g, i) * 0.7, 0, DEPTH[g]] };

// ---- a song's bar (with its fraction) at a second of its file: the points of the show file's `bars`, straight between them
export function barAt(song, x) { const B = song.bars; let i = 1; while (i < B.length - 1 && B[i][0] < x) i++; const a = B[i - 1], b = B[i]; if (a[1] > b[1]) return a[1] + (x - a[0]) * song.bpm / 60 / song.beats; return a[1] + (x - a[0]) / Math.max(1e-6, b[0] - a[0]) * (b[1] - a[1]); }
export const mx = (a, b, k) => a + (b - a) * k, mix3 = (a, b, k) => [mx(a[0], b[0], k), mx(a[1], b[1], k), mx(a[2], b[2], k)], Z3 = [0, 0, 0];
/* the looks flattened to numbers, and two of them mixed. S: { SRC, LOOKS, DARK } → { flat(name), blend(a, b, k) } */
export function mixer({ SRC, LOOKS, DARK }) {
  const FLAT = new Map();
  function flat(name) {
    let f = FLAT.get(name); if (f) return f; const o = LOOKS[name] || DARK, ck = v => rgb(v[0]).map(c => c * v[1]);
    f = { name, amb: ck(o.amb), key: ck(o.key), rim: ck(o.rim), fog: o.fog, house: o.house, work: o.work, bloom: o.bloom, gloss: o.gloss, ball: o.ball, sky: name === 'dark' ? 0 : o.sky, glow: name === 'dark' ? 0 : o.glow, src: {}, rig: {}, spot: Object.assign({}, o.spot) };
    for (const [k, v] of Object.entries(o.src)) if (v > 0) f.src[k] = rgb(o.tint[k] || SRC[k].col).map(c => c * v);
    for (const [g, [lv, col, foc]] of Object.entries(o.rig)) if (lv > 0) RIG[g].forEach((ch, i) => { f.rig[ch] = { l: lv, c: rgb(col), f: foc ? FOCUS[foc](g, i) : null, g }; });
    FLAT.set(name, f); return f;
  }
  function blend(a, b, k) {
    const o = { name: k < 0.5 ? a.name : b.name, exposure: 1, src: {}, rig: {}, spot: {} };
    for (const x of ['amb', 'key', 'rim']) o[x] = mix3(a[x], b[x], k); for (const x of ['fog', 'house', 'work', 'bloom', 'gloss', 'ball', 'sky', 'glow']) o[x] = mx(a[x], b[x], k);
    for (const s of new Set([...Object.keys(a.src), ...Object.keys(b.src)])) o.src[s] = mix3(a.src[s] || Z3, b.src[s] || Z3, k);
    for (const s of new Set([...Object.keys(a.spot), ...Object.keys(b.spot)])) o.spot[s] = mx(a.spot[s] || 0, b.spot[s] || 0, k);
    for (const c of new Set([...Object.keys(a.rig), ...Object.keys(b.rig)])) { const p = a.rig[c], q = b.rig[c]; o.rig[c] = { l: mx(p ? p.l : 0, q ? q.l : 0, k), c: p && q ? mix3(p.c, q.c, k) : (q || p).c, f: q && q.f && (k > 0.02 || !p) ? q.f : p ? p.f : null, g: (q || p).g }; }
    return o;
  }
  return { flat, blend };
}
