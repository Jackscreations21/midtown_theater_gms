/* THE MAGIC SHOW: WHAT THE COMPANY'S THINGS TRAVEL IN  (assets/magic-show/company-loads.js)  BUILDERS ONLY. Pure data, for company-loadout.js: the loads, the place of each thing in them, and the trips.
   Contract metres. LOADS: at, where it stands while it is filled; size across, through, high; stand: where whoever fills it stands, from its middle; asked: the sets do not have it yet. */
const PI = Math.PI, H = PI / 2, FL = -5.335, RZ = 14.42;
export const SECONDS = 780, U = -5.34;
export const LOADS = {
  'props 1':      { at: [-9.4, 0, 2.6],  size: [1.20, 0.60, 0.75], form: 'case', label: 'HAND PROPS A-M', hinge: 1, stand: [0, -0.64] },
  'props 2':      { at: [-9.4, 0, 3.6],  size: [1.20, 0.60, 0.75], form: 'case', label: 'HAND PROPS N-Z', hinge: -1, stand: [0.94, 0.15] },
  chairs:         { at: [-11.2, 0, 3.5], size: [1.00, 0.96, 1.30], form: 'cart', stand: [0.86, 0] },
  'small stands': { at: [-7.9, 0, 3.0],  size: [1.00, 0.96, 1.95], form: 'cart', stand: [0, -0.84] },
  'card cart':    { at: [-8.6, 0, 6.0],  size: [1.50, 1.20, 2.62], form: 'cart', stand: [0, -0.96], asked: 'eight tall flat things up to 1.31 by 2.29, upright between posts; to: store' },
  board:          { at: [-12.9, 0, 5.93], size: [1.42, 1.00, 2.30], form: 'own', stand: [1.08, 0.25], asked: 'on its own wheels, under a cover; to: store' },
  'rail 1':       { at: [-11.0, FL, RZ], size: [1.50, 0.60, 1.90], form: 'rail', asked: 'costume rail 1; to: under' },
  'rail 2':       { at: [-9.2, FL, RZ],  size: [1.50, 0.60, 1.90], form: 'rail', asked: 'costume rail 2; to: under' },
  'rail 3':       { at: [-7.4, FL, RZ],  size: [1.50, 0.60, 1.90], form: 'rail', asked: 'costume rail 3; to: under' },
};
export const BAR = 1.66;
/* a slot: load, p the middle of the thing from the middle of the load's foot, r its turn (YXZ), on: what has to be in before it, st: another side to stand at */
const S = {}, put = (id, load, p, r = [0, 0, 0], o = {}) => { S[id] = { load, p, r, ...o }; }, flat = [-H, H, 0];
put('the little chest', 'props 1', [-0.37, 0.28, 0]); put('lunchbox', 'props 1', [-0.05, 0.23, -0.14]); put('teacup', 'props 1', [-0.05, 0.18, 0.13]); put('sandwich', 'props 1', [0.14, 0.17, -0.16]); put('the last sandwich', 'props 1', [0.14, 0.19, 0.08]);
put('handcuffs', 'props 1', [0.32, 0.17, -0.19]); put('the opening cards', 'props 1', [0.28, 0.19, 0.02]); put('the opening cards, left', 'props 1', [0.38, 0.19, 0.02]); put('cane', 'props 1', [0.49, 0.20, -0.15]); put('red silk', 'props 1', [0.49, 0.19, 0.05]); put('one flower', 'props 1', [0.32, 0.20, 0.19]);
put('blue silk', 'props 1', [0.05, 0.57, 0], flat, { on: ['the little chest', 'lunchbox', 'teacup'] });
put('red jacket', 'props 2', [0, 0.175, 0], flat); for (let i = 1; i <= 8; i++) put('white card ' + i, 'props 2', [0, 0.215 + 0.004 * i, 0], flat, { on: ['red jacket'] }); [2, 3, 1].forEach((n, i) => put('sheet ' + n, 'props 2', [0, 0.31 + 0.11 * i, 0], flat, { on: [['white card 8', 'sheet 2', 'sheet 3'][i]] }));
[[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([a, b], i) => { const st = a < 0 ? [-0.86, 0] : null; put('white chair ' + (i + 1), 'chairs', [a * 0.235, 0.67, b * 0.23], [0, 0, 0], { st }); put('top hat ' + (i + 1), 'chairs', [a * 0.235, 0.76, b * 0.23 + 0.03], [0, 0, 0], { st, on: ['white chair ' + (i + 1)] }); });
const CH = [1, 2, 3, 4].flatMap(i => ['white chair ' + i, 'top hat ' + i]); ['hoop', 'white hoop 1', 'white hoop 2'].forEach((id, i) => put(id, 'chairs', [0, 1.155 + 0.03 * i, 0], [-H, 0, 0], { on: i ? [['hoop', 'white hoop 1'][i - 1]] : CH })); [1, 2].forEach(i => put('white tube ' + i, 'chairs', [0, 1.215 + 0.03 * i, 0], [0, 0, 0], { on: [i > 1 ? 'white tube 1' : 'white hoop 2'] }));
put('the pot', 'small stands', [-0.16, 0.66, -0.17]); put('broom, left', 'small stands', [0.34, 0.97, -0.28]); put('broom, right', 'small stands', [0.34, 0.97, -0.05]);
put('the tall ace', 'card cart', [0, 1.40, -0.09]); put('half ladder', 'card cart', [0, 1.27, -0.46], [0, 0, 0], { on: ['the tall ace'] }); for (let i = 1; i <= 4; i++) put('tall card ' + i, 'card cart', [0, 1.22, 0.17 + 0.03 * i], [0, 0, 0], { on: i > 1 ? ['tall card ' + (i - 1)] : ['the tall ace'] });
put('corner of the ace', 'card cart', [0, 0.84, 0.32], [0, 0, 0], { on: ['tall card 4'] }); put('the last ace', 'card cart', [0, 0.75, 0.46], [0, PI, 0], { on: ['corner of the ace'] });
put("ren's board", 'board', [0, 1.10, 0]);
/* what is worn over the rest, on a folding stand in the wing near its hook of the evening (lives.js, HOOKS; the hooks themselves are never seen); the two harnesses are never out of their bags once they are off.
   The one who came in late has hung theirs over the back of their seat */
export const STANDS = { 'stand 1': [-10.7, 8.0, [['velvet, nell', 'velvet'], ['velvet, c1', 'velvet'], ['velvet, c4', 'velvet']]], 'stand 2': [10.8, 8.0, [['velvet, otis', 'velvet'], ['velvet, c2', 'velvet'], ['velvet, c3', 'velvet'], ['cape, cass', 'cape']]], 'stand 3': [-9.2, 10.9, [['cape, silas', 'cape'], ['bag 1', 'bag'], ['bag 2', 'bag']]], 'stand 4': [9.2, 10.9, [['cape, augustin', 'cape'], ['cape, ren', 'cape']]] }, PEG = 1.62;
export const HUNG = { 'raincoat and cap': [-15.25, 1.95, -14.44, 'coat'] }; for (const [x, z, L] of Object.values(STANDS)) L.forEach(([id, kind], i) => { HUNG[id] = [x + (i - (L.length - 1) / 2) * 0.12, PEG, z, kind]; });
export const SIZE = { velvet: [0.10, 0.95, 0.36], cape: [0.10, 1.05, 0.38], coat: [0.13, 0.78, 0.40], bag: [0.14, 0.55, 0.32], costume: [0.07, 1.34, 0.50] };
Object.keys(HUNG).forEach((id, i) => { const s = SIZE[HUNG[id][3]]; put(id, 'rail 3', [-0.66 + 0.11 * i, BAR - s[1] / 2, 0]); });
['stand 1', 'stand 2', 'stand 3', 'stand 4'].forEach((id, i) => put(id, 'card cart', [i % 2 ? 0.51 : -0.51, 1.05, i < 2 ? -0.47 : -0.53]));
export const SLOTS = S;
/* what gives something away: in a black bag where it lies, and the board under its cover, from the moment everybody has gone home: the hall can be looked into from the fly rail, the galleries and the grid */
export const BAGGED = ['the pot', 'the little chest', 'red jacket', 'the tall ace', 'half ladder'], SECRET = [...BAGGED, "ren's board", 'bag 1', 'bag 2'];
/* the two or three things that are folded: along x or y, where, which way */
export const FOLDS = { 'red jacket': [['x', 0.26], ['x', -0.26]], 'blue silk': [['y', 'middle']], 'half ladder': [['hinge']] };
/* what was in a pocket or a hand is handed back on to the props table by the wing: [x, z] on its top */
export const TABLE = { y: 0.918, at: { 'the opening cards': [-12.42, 0.86], 'the opening cards, left': [-12.28, 0.86], cane: [-12.12, 0.84], 'red silk': [-11.96, 0.86], handcuffs: [-11.76, 0.86], 'one flower': [-12.16, 1.06], 'the last sandwich': [-11.94, 1.06], lunchbox: [-11.70, 1.07] } };
/* the crash mat is laid over where these three were left: they lie on its edge */
export const ON_MAT = { teacup: [12.02, 5.35], 'top hat 3': [11.92, 4.75], 'corner of the ace': [11.48, 5.06], 'blue silk': [11.75, 4.30] }, MAT = 0.305;
/* these went home with the three who lent them */
export const LENT = ['the wristwatch', 'the keys', 'the glasses'];
/* in order; whoever is free takes the next. kind: how it is carried */
export const TRIPS = [
  { ids: ['the little chest'], kind: 'small' }, { ids: ['red jacket'], kind: 'flat' }, { ids: ['the tall ace'], kind: 'up' }, { ids: ['lunchbox', 'the last sandwich'], kind: 'small' },
  { ids: ['handcuffs', 'the opening cards'], kind: 'small' }, { ids: ['the opening cards, left', 'cane'], kind: 'small' }, { ids: ['red silk', 'one flower'], kind: 'small' }, { ids: ['raincoat and cap'], kind: 'hang', seat: 1 },
  { ids: ['white card 1', 'white card 2', 'white card 3', 'white card 4', 'white card 5', 'white card 6', 'white card 7', 'white card 8'], kind: 'stack', fly: 1 }, { ids: ['sheet 2', 'sheet 3'], kind: 'pair' }, { ids: ['the pot'], kind: 'up' },
  { ids: ['half ladder'], kind: 'up' }, { ids: ['sheet 1'], kind: 'up' }, { ids: ['tall card 1'], kind: 'up' }, { ids: ['tall card 2'], kind: 'up' }, { ids: ['tall card 3'], kind: 'up' }, { ids: ['tall card 4'], kind: 'up' },
  { ids: ['white chair 2', 'white chair 3'], kind: 'pair' }, { ids: ['white chair 1', 'white chair 4'], kind: 'pair' }, { ids: ['velvet, nell', 'velvet, c1', 'velvet, c4', 'cape, silas', 'bag 1', 'bag 2'], kind: 'hang' },
  { ids: ['cape, cass', 'velvet, otis', 'velvet, c2', 'velvet, c3', 'cape, ren', 'cape, augustin'], kind: 'hang' }, { ids: ['stand 1', 'stand 3'], kind: 'pair' }, { ids: ['stand 2', 'stand 4'], kind: 'pair' }, { ids: ['sandwich'], kind: 'small' }, { ids: ['broom, left'], kind: 'up' }, { ids: ['broom, right'], kind: 'up' },
  { ids: ['teacup'], kind: 'small' }, { ids: ['top hat 1', 'top hat 3'], kind: 'pair' }, { ids: ['top hat 2', 'top hat 4'], kind: 'pair' }, { ids: ['corner of the ace'], kind: 'up' }, { ids: ['the last ace'], kind: 'up' }, { ids: ['blue silk'], kind: 'flat' },
  { ids: ['hoop'], kind: 'up' }, { ids: ['white hoop 1'], kind: 'up' }, { ids: ['white hoop 2'], kind: 'up' }, { ids: ['white tube 1', 'white tube 2'], kind: 'stack' },
];
/* picked up only when what lies on it is gone */
export const UNDER = { ...Object.fromEntries(Object.entries(STANDS).map(([k, q]) => [k, q[2].map(x => x[0])])), 'white chair 1': ['sheet 1'], 'white chair 2': ['sheet 2', 'sheet 3'], 'white chair 3': ['sheet 2', 'sheet 3'] };
