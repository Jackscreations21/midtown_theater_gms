/* THE ARCADE: what stands on the floor. Sixty machines of sixteen kinds, every name and picture made up; where each stands; what a play costs and pays; the prizes.
   No three.js. A machine's own frame: origin at the middle of its foot, +z out toward whoever plays it. `yaw` turns +z that way (0: toward +z of the floor). */
const E = Math.PI / 2, W = -Math.PI / 2, N = Math.PI, S = 0;       // facing: E toward +x, W toward -x, N toward -z (the street), S toward +z

/* the kinds: box [half width, back z, front z, height]; stand: where the player's feet are (z), or seats; eye and to: his view while he plays; cost in credits;
   par: the score that pays `pay` tickets; keys: what he is told */
export const KINDS = {
  moths:   { say: 'video', box: [0.39, -0.43, 0.43, 1.92], stand: 0.76, cost: 2, par: 9000, pay: 12, keys: 'W A S D fly · hold Space or the mouse button to throw sparks' },
  roofs:   { say: 'video', box: [0.39, -0.43, 0.43, 1.92], stand: 0.76, cost: 2, par: 1500, pay: 12, keys: 'Space jump (hold for higher) · S duck' },
  ferry:   { say: 'video', box: [0.39, -0.43, 0.43, 1.92], stand: 0.76, cost: 2, par: 6000, pay: 12, keys: 'A D move the crane · Space drop · keep her level' },
  soup:    { say: 'video', box: [0.39, -0.43, 0.43, 1.92], stand: 0.76, cost: 2, par: 3600, pay: 12, keys: 'A D carry the pot · catch what is on the card, never a boot' },
  beacon:  { say: 'video', box: [0.39, -0.43, 0.43, 1.92], stand: 0.76, cost: 2, par: 9000, pay: 12, keys: 'A D turn the lamp · hold Space for the hot beam (it burns oil)' },
  racer:   { say: 'racing seat', box: [0.5, -1.15, 1.02, 1.75], stand: 1.35, seat: [0, 0.46, 0.45], cost: 3, par: 8500, pay: 14, keys: 'W drive · S brake · A D steer · reach the gates' },
  ponds:   { say: 'dance machine', box: [0.68, -1.2, 0.95, 2.15], stand: 0.3, up: 0.14, cost: 3, par: 9000, pay: 14, keys: 'W A S D or the arrows: step on the stone as the ring closes on it' },
  pinball: { say: 'pinball', box: [0.36, -0.72, 0.72, 1.98], stand: 1.02, cost: 2, par: 7000, pay: 12, keys: 'A left flipper · D right flipper · hold Space and let go to launch' },
  rollup:  { say: 'ticket game', box: [0.43, -1.55, 1.36, 2.0], stand: 1.66, cost: 2, par: 190, pay: 12, keys: 'A D aim · hold Space for power, let go to roll' },
  hoops:   { say: 'ticket game', box: [0.56, -1.45, 1.0, 2.95], stand: 1.3, cost: 2, par: 24, pay: 12, keys: 'A D aim · hold Space for power, let go to shoot' },
  bins:    { say: 'ticket game', box: [0.52, -0.55, 0.42, 1.95], stand: 0.76, cost: 2, par: 680, pay: 12, keys: 'W A S D move the mallet · Space bop · not the cat' },
  wheel:   { say: 'ticket game', box: [1.4, -0.45, 0.5, 3.2], stand: 1.15, cost: 4, par: 0, pay: 0, keys: 'hold Space, let go to spin' },
  shelf:   { say: 'ticket game', box: [0.48, -0.52, 0.52, 1.98], stand: 0.86, cost: 3, par: 0, pay: 0, keys: 'A D aim · Space drops a token · what goes over the edge is yours' },
  claw:    { say: 'claw machine', box: [0.47, -0.45, 0.47, 2.05], stand: 0.8, cost: 3, par: 0, pay: 0, keys: 'W A S D move the claw · Space drop' },
  glide:   { say: 'air hockey', box: [0.64, -1.17, 1.17, 0.84], stand: 1.48, cost: 3, par: 330, pay: 12, two: true, keys: 'W A S D or drag: your mallet · first to seven' },
  lift:    { say: 'ticket game', box: [0.44, -0.42, 0.42, 2.45], stand: 0.76, cost: 2, par: 230, pay: 12, keys: 'Space stops the lift: stop it at the party' },
};
export const SCREENS = ['moths', 'roofs', 'ferry', 'soup', 'beacon', 'racer', 'ponds'], TICKETS = ['rollup', 'hoops', 'bins', 'wheel', 'shelf', 'lift'];

/* the skins. c: [case, trim, second trim, glow]; pal: the game's own colours (screen games only) */
export const SKINS = {
  'moth-hour':    { kind: 'moths', name: 'MOTH HOUR', line: 'keep the lantern lit', level: 1, c: ['#2a2144', '#f0a63a', '#7a4fd0', '#ffc860'], pal: ['#b79be0', '#ffcf5a', '#120d2a', '#4a2a68'] },
  'lantern-hill': { kind: 'moths', name: 'LANTERN HILL', line: 'they come in ribbons', level: 3, c: ['#16353c', '#58d0b4', '#d95d6a', '#7ff0d0'], pal: ['#e58fa0', '#8ff0d8', '#06222c', '#1c5a5c'] },
  'post-haste':   { kind: 'roofs', name: 'POST HASTE', line: 'mind the washing', level: 1, c: ['#7a2c22', '#f4c542', '#2f7f9c', '#ffd45e'], pal: ['#6a4038', '#a8604a', '#f0905a', '#f7d9a0'] },
  'slate-runner': { kind: 'roofs', name: 'SLATE RUNNER', line: 'the last letter of the night', level: 3, c: ['#1d2c48', '#e85d4a', '#a8b8d8', '#ff8a70'], pal: ['#37415e', '#6a789c', '#131a3a', '#6a4a80'] },
  'tippy-ferry':  { kind: 'ferry', name: 'TIPPY FERRY', line: 'load her level', level: 1, c: ['#0f5a78', '#ff8d4a', '#f4e7c8', '#ffa468'], pal: ['#c8402f', '#f2b134', '#7cc4dc', '#dff0ea'] },
  'deckhand':     { kind: 'ferry', name: 'DECKHAND', line: 'heavy goods, light nerves', level: 3, c: ['#3a2c22', '#4ac0c0', '#e8b04a', '#70e4e4'], pal: ['#3b6c4a', '#e8b04a', '#2b3350', '#d0805a'] },
  'soups-on':     { kind: 'soup', name: "SOUP'S ON", line: 'read the card, hold the pot', level: 1, c: ['#a83a2a', '#ffe08a', '#4e8f4a', '#ffd070'], pal: ['#c8402f', '#e0a040', '#3a6a5a', '#8fb08a'] },
  'boot-stew':    { kind: 'soup', name: 'BOOT STEW', line: 'anything but the boot', level: 3, c: ['#3a4a20', '#f08a3a', '#c8d060', '#ffab60'], pal: ['#6a8f2a', '#d07a2a', '#3a2030', '#8a4a4a'] },
  'keepers-night': { kind: 'beacon', name: "KEEPER'S NIGHT", line: 'something is in the fog', level: 1, c: ['#1c2e4a', '#e8e0c8', '#d0483a', '#ffe9a0'], pal: ['#5c6b8c', '#ffd76a', '#0b1428', '#24405a'] },
  'fog-bell':     { kind: 'beacon', name: 'FOG BELL', line: 'turn, turn, turn', level: 3, c: ['#123a34', '#c8e05a', '#8a6ad0', '#d8f070'], pal: ['#7a5cb0', '#c8f070', '#061a18', '#1c4a48'] },
  'cinder-pass':  { kind: 'racer', name: 'CINDER PASS', line: 'over the top before dark', level: 1, c: ['#b03020', '#ffd24a', '#26262e', '#ff9a50'], pal: ['#7a5038', '#ff7a3a', '#3a2060', '#ff9a60', '#83583e', '#5a3a4a'] },
  'salt-coast':   { kind: 'racer', name: 'SALT COAST', line: 'windows down', level: 2, c: ['#12688a', '#f7f0de', '#ff7a68', '#70e0f0'], pal: ['#4a9a62', '#ff6a5a', '#58b0e0', '#e8f4e8', '#52a56a', '#2e7a50'] },
  'stones':       { kind: 'ponds', name: 'STEPPING STONES', line: 'dance across the pond', level: 1, c: ['#1a3a6a', '#ff6ab0', '#5ae0d0', '#ff9ad0'], pal: ['#e8609c', '#3ac0b8', '#141c50', '#245a88'] },
  'attic':        { kind: 'pinball', name: 'THE ATTIC', line: 'do not wake the trunk', level: 1, layout: 0, c: ['#4a2c1c', '#e8b45a', '#6a4a8a', '#ffcf80'], pal: ['#5a3a68', '#e8b45a', '#2a1a30'] },
  'night-market': { kind: 'pinball', name: 'NIGHT MARKET', line: 'lamps, lychees, luck', level: 1, layout: 1, c: ['#7a1c2c', '#ffd04a', '#1f8a7a', '#ff8a6a'], pal: ['#a02c3c', '#ffd04a', '#2a0c1c'] },
  'cloud-works':  { kind: 'pinball', name: 'CLOUD WORKS', line: 'we make weather', level: 2, layout: 2, c: ['#2c6aa0', '#f4f0e8', '#ffb04a', '#a0d8ff'], pal: ['#4a90c8', '#fff0c8', '#1c3a60'] },
  'brass-band':   { kind: 'pinball', name: 'BRASS BAND', line: 'too loud since 1911', level: 2, layout: 0, c: ['#1c4a34', '#f0c050', '#c03a2a', '#ffe08a'], pal: ['#2c6a48', '#f0c050', '#0f2a1c'] },
  'deep-end':     { kind: 'pinball', name: 'THE DEEP END', line: 'no diving', level: 1, layout: 1, c: ['#0c4a6a', '#5ae0e0', '#ff7a5a', '#70f0f0'], pal: ['#1a7a9a', '#5ae8e0', '#062a40'] },
  'orchard':      { kind: 'pinball', name: 'THE ORCHARD', line: 'pick before the wasps do', level: 1, layout: 2, c: ['#3a5a20', '#ff6a4a', '#f4e0a0', '#ffa070'], pal: ['#5a8a34', '#ff6a4a', '#1c3010'] },
  'tin-rocket':   { kind: 'pinball', name: 'TIN ROCKET', line: 'some assembly required', level: 3, layout: 0, c: ['#33354a', '#ff5a7a', '#6ad0ff', '#ff8aa0'], pal: ['#4a4e78', '#ff5a7a', '#14162c'] },
  'lost-luggage': { kind: 'pinball', name: 'LOST LUGGAGE', line: 'gate changed again', level: 3, layout: 1, c: ['#5a4a2a', '#4ac8a0', '#e8804a', '#80f0c8'], pal: ['#8a7040', '#4ac8a0', '#2c2412'] },
  'roll-up':      { kind: 'rollup', name: 'ROLL-UP', line: 'nine balls, six rings', level: 1, c: ['#8a2a4a', '#ffcf5a', '#2f8f9c', '#ffd87a'] },
  'little-dipper': { kind: 'hoops', name: 'LITTLE DIPPER', line: 'forty-five seconds', level: 1, c: ['#1f3a7a', '#ff8a3a', '#f4f0e0', '#ffa860'] },
  'bin-night':    { kind: 'bins', name: 'BIN NIGHT', line: 'raccoons, not the cat', level: 1, c: ['#2c5a3a', '#ffd84a', '#8a5a3a', '#e8f070'] },
  'big-ticket':   { kind: 'wheel', name: 'THE BIG TICKET', line: 'one spin', level: 1, c: ['#5a1c5a', '#ffd04a', '#e8485a', '#ffe08a'] },
  'tide-pool':    { kind: 'shelf', name: 'TIDE POOL', line: 'one more might do it', level: 1, c: ['#0f5a5a', '#ffc85a', '#e87a8a', '#8af0e0'] },
  'lucky-pincer': { kind: 'claw', name: 'LUCKY PINCER', line: 'be gentle', level: 1, c: ['#c8386a', '#fff0c8', '#4ac0d0', '#ffa0c0'] },
  'soft-landing': { kind: 'claw', name: 'SOFT LANDING', line: 'everybody needs a home', level: 2, c: ['#3a6ac0', '#ffe08a', '#ff8a6a', '#a0c8ff'] },
  'glide':        { kind: 'glide', name: 'GLIDE', line: 'first to seven', level: 1, c: ['#20306a', '#4ae0d0', '#ff6a8a', '#80f0ff'] },
  'night-lift':   { kind: 'lift', name: 'NIGHT LIFT', line: 'stop at the party', level: 1, c: ['#3a2450', '#ffcf6a', '#e86a4a', '#ffd890'] },
};

/* where they stand */
const L = []; const put = (skin, x, z, yaw, o = {}) => { const k = SKINS[skin].kind, n = L.filter(m => m.kind === k).length; L.push({ id: `${k}-${n + 1}`, i: L.length, kind: k, skin, x, z, yaw, level: SKINS[skin].level, ...o }); };
const VID = [['moth-hour', 'tippy-ferry', 'keepers-night', 'soups-on', 'post-haste'], ['slate-runner', 'boot-stew', 'moth-hour', 'fog-bell', 'deckhand'], ['lantern-hill', 'post-haste', 'soups-on', 'keepers-night', 'tippy-ferry'], ['fog-bell', 'deckhand', 'slate-runner', 'lantern-hill', 'boot-stew']];
export const ISLES = [{ at: [10.6, 22.6], zone: 'video' }, { at: [18.4, 22.6], zone: 'video' }, { at: [14.5, 30.3], zone: 'pin' }];
ISLES.slice(0, 2).forEach(({ at: [cx, cz] }, q) => { for (let i = 0; i < 5; i++) { put(VID[q * 2][i], cx + (i - 2) * 0.94, cz - 0.45, N, { zone: 'video' }); put(VID[q * 2 + 1][i], cx + (i - 2) * 0.94, cz + 0.45, S, { zone: 'video' }); } });
['attic', 'night-market', 'cloud-works', 'brass-band'].forEach((s, i) => put(s, 14.5 + (i - 1.5) * 1.02, 30.3 - 0.76, N, { zone: 'pin' })); ['deep-end', 'orchard', 'tin-rocket', 'lost-luggage'].forEach((s, i) => put(s, 14.5 + (i - 1.5) * 1.02, 30.3 + 0.76, S, { zone: 'pin' }));
for (let i = 0; i < 6; i++) put('roll-up', 2.05, 19.1 + i * 0.94, E, { zone: 'west', level: 1 + i % 3 });
for (let i = 0; i < 4; i++) put('little-dipper', 1.95, 26.3 + i * 1.26, E, { zone: 'west', level: 1 + i % 3 });
for (let i = 0; i < 3; i++) put('bin-night', 1.02, 32.5 + i * 1.3, E, { zone: 'west', level: 1 + i });
for (let i = 0; i < 4; i++) put(i % 2 ? 'salt-coast' : 'cinder-pass', 6.6 + i * 1.5, 37.75, N, { zone: 'back', level: 1 + (i >> 1) });
for (let i = 0; i < 5; i++) put(i % 2 ? 'soft-landing' : 'lucky-pincer', 14.6 + i * 1.2, 38.45, N, { zone: 'back' });
for (let i = 0; i < 2; i++) put('night-lift', 21.6 + i * 1.15, 38.5, N, { zone: 'back', level: 1 + 2 * i });
for (let i = 0; i < 3; i++) put('tide-pool', 25.8 + i * 1.3, 17.2, S, { zone: 'mid' });
put('big-ticket', 26.6, 26.4, E, { zone: 'mid' });
for (let i = 0; i < 2; i++) put('glide', 16.9 + i * 3.7, 13.3 - i * 0.7, S, { zone: 'front', level: 1 + i });
put('stones', 41.2, 5.6, S, { zone: 'house', level: 1 }); put('stones', 44.4, 4.6, S, { zone: 'house', level: 3 });
export const MACHINES = L;

/* from a machine's frame to the floor's */
export const toFloor = (m, x, z) => { const c = Math.cos(m.yaw), s = Math.sin(m.yaw); return [m.x + x * c + z * s, m.z - x * s + z * c]; };
const boxOf = (m, x0, x1, y0, y1, z0, z1) => { const a = toFloor(m, x0, z0), b = toFloor(m, x1, z1); return [Math.min(a[0], b[0]), Math.max(a[0], b[0]), y0, y1, Math.min(a[1], b[1]), Math.max(a[1], b[1])]; };
export function solidsOf(m) { const [w, b, f, h] = KINDS[m.kind].box; if (m.kind === 'racer') return [boxOf(m, -w, w, 0, h, b, 0.02), boxOf(m, -0.3, 0.3, 0, 0.42, 0.1, f)]; if (m.kind === 'ponds') return [boxOf(m, -w, w, 0, h, b, -0.5)]; if (m.kind === 'wheel') return [boxOf(m, -w, w, 0, h, b, 0.3)]; return [boxOf(m, -w, w, 0, h, b, f)]; }

/* the furniture that is solid too, and the places people use that are not machines */
export const COUNTER = { x: 46.9, z0: 13.6, z1: 24.4, depth: 0.7, back: 50.2, windows: [[46.05, 16.4], [46.05, 19.0], [46.05, 21.6]], queue: Array.from({ length: 8 }, (_, i) => [44.7 - 0.02 * i, 15.9 + i * 0.82]) };
export const KIOSKS = [[39.6, 20.4], [40.7, 20.4], [41.8, 20.4]];                  // facing the street
/* in front of the counter: two machines that count tickets (THE GOBBLER), and where people stand to choose along the glass */
export const GOBBLERS = [[45.55, 13.02], [46.25, 13.02]], CHOOSE = [[45.95, 14.75], [45.95, 17.7], [45.95, 20.3], [45.95, 23.2]];
/* the gift shop, THE KEYHOLE, north of the counter: its till, its wall, its table, a rail of shirts. browse: [x, z, yaw] */
export const SHOP = { till: [44.6, 45.2, 10.8, 12.2], serve: [45.68, 11.5], pay: [43.98, 11.5], wait: [43.3, 10.6], wall: [49.62, 50.2, 8.0, 12.9], table: [46.8, 48.0, 9.7, 10.5], rail: [46.6, 48.6, 7.6, 8.0], dummy: [49.35, 7.35], browse: [[48.92, 9.0, E], [48.92, 10.7, E], [48.92, 12.2, E], [46.32, 10.1, E], [47.6, 8.58, N]] };
export const PODIUM = [47.95, 49.95, 27.72, 29.12];                                // the two prizes too big for a shelf
export const SOFAS = [{ at: [27.4, 38.35], yaw: N, n: 4 }, { at: [30.6, 38.35], yaw: N, n: 3 }, { at: [41.6, 28.55], yaw: N, n: 4 }, { at: [45.4, 28.55], yaw: N, n: 4 }];
export const TABLES = [[28.0, 34.4], [31.0, 33.2], [38.8, 25.4], [42.6, 24.9], [8.8, 14.6], [12.2, 14.2]];
export const FURNITURE = [
  [COUNTER.x - COUNTER.depth / 2, COUNTER.x + COUNTER.depth / 2, 0, 1.05, COUNTER.z0, COUNTER.z1], [COUNTER.x, 50.2, 0, 1.05, COUNTER.z0 - 0.12, COUNTER.z0 + 0.02], ...GOBBLERS.map(([x, z]) => [x - 0.25, x + 0.25, 0, 1.5, z - 0.22, z + 0.22]), ...['till', 'wall', 'table', 'rail'].map(k => { const r = SHOP[k]; return [r[0], r[1], 0, { till: 1.02, wall: 2.6, table: 0.86, rail: 1.6 }[k], r[2], r[3]]; }), [SHOP.dummy[0] - 0.22, SHOP.dummy[0] + 0.22, 0, 1.6, SHOP.dummy[1] - 0.22, SHOP.dummy[1] + 0.22], [PODIUM[0], PODIUM[1], 0, 1.7, PODIUM[2], PODIUM[3]], [49.6, 50.2, 0, 2.9, COUNTER.z0, COUNTER.z1],
  ...KIOSKS.map(([x, z]) => [x - 0.3, x + 0.3, 0, 1.6, z - 0.22, z + 0.22]), ...SOFAS.map(s => [s.at[0] - s.n * 0.33, s.at[0] + s.n * 0.33, 0, 0.44, s.at[1] - 0.05, s.at[1] + 0.45]), ...TABLES.map(([x, z]) => [x - 0.3, x + 0.3, 0, 1.08, z - 0.3, z + 0.3]) ];
export const SHELF_HIS = { at: [49.95, 26.4], yaw: W, w: 2.4 };                      // "YOUR SHELF", on the east wall past the counter

/* tickets for a score */
export function tickets(kind, score, prize) { const K = KINDS[kind]; if (kind === 'wheel' || kind === 'shelf') return Math.round(score); if (kind === 'claw') return prize ? 0 : 2; return Math.max(1, Math.min(60, Math.round(K.pay * Math.pow(Math.max(0, score) / K.par, 0.9)))); }

export const PRIZES = [ { id: 'sweets', name: 'a bag of boiled sweets', cost: 5 }, { id: 'lolly', name: 'a swirly lollipop', cost: 8 }, { id: 'ball', name: 'a bouncy ball', cost: 10 }, { id: 'ring', name: 'a glow ring', cost: 15 }, { id: 'whistle', name: 'a tin whistle', cost: 25 }, { id: 'yoyo', name: 'a yo-yo', cost: 40 }, { id: 'cards', name: 'a pack of cards', cost: 60 }, { id: 'duck', name: 'a rubber duck', cost: 80 }, { id: 'kite', name: 'a paper kite', cost: 120 }, { id: 'bear', name: 'a small bear', cost: 200 }, { id: 'lamp', name: 'a lava lamp', cost: 350 }, { id: 'robot', name: 'a wind-up robot', cost: 500 }, { id: 'guitar', name: 'a little guitar', cost: 900 }, { id: 'giraffe', name: 'the big giraffe', cost: 2000 }, { id: 'car', name: 'the red pedal car', cost: 3500 }, { id: 'rocket', name: 'the tall tin rocket', cost: 6000 } ];
export const TOYS = ['bear', 'rabbit', 'owl', 'octopus', 'cat', 'whale'];

/* his card, his tickets, what he has won: kept in this browser. Credits only, no money of any kind */
export const KEY = 'midtown.trapdoor.tickets';
export function account(store) {
  const A = { tickets: 0, credits: 60, prizes: {}, toys: {} }, n = (v, d) => Number.isFinite(v) && v >= 0 ? Math.min(9999999, Math.floor(v)) : d; try { const o = JSON.parse(store.getItem(KEY) || 'null'); if (typeof o === 'number') A.tickets = n(o, 0); else if (o && typeof o === 'object') { A.tickets = n(o.tickets, 0); A.credits = n(o.credits, 60); for (const p of PRIZES) if (o.prizes && n(o.prizes[p.id], 0)) A.prizes[p.id] = n(o.prizes[p.id], 0); for (const t of TOYS) if (o.toys && n(o.toys[t], 0)) A.toys[t] = n(o.toys[t], 0); } } catch (e) { /* a new card */ }
  const save = () => { try { store.setItem(KEY, JSON.stringify({ tickets: A.tickets, credits: A.credits, prizes: A.prizes, toys: A.toys })); } catch (e) { /* in memory only */ } };
  return Object.assign(A, { save, win(t) { A.tickets += t; save(); return t; }, spend(c) { if (A.credits < c) return false; A.credits -= c; save(); return true; }, topUp(c = 40) { A.credits += c; save(); return A.credits; }, buy(id) { const p = PRIZES.find(q => q.id === id); if (!p || A.tickets < p.cost) return false; A.tickets -= p.cost; A.prizes[id] = (A.prizes[id] || 0) + 1; save(); return true; }, toy(k) { A.toys[k] = (A.toys[k] || 0) + 1; save(); } });
}
