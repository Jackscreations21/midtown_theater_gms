/* THE WORST-KEPT SECRET: WHO IS IN IT AND WHAT THEY WEAR  (assets/worst-kept-secret/cast.js; docs/worst-kept-secret-company.md)
   Pure data, no three.js: the page (company.js) and the tools read it. Little Wickering, one long weekend in June.
   `fig` is a figure of people/ (a Microsoft Rocketbox avatar, recoloured: tools/worst-kept-secret/figures.json), h its height in metres. A LOOK is
   the figure's own clothes (tex: another recolouring of them) and what goes over them (`over`: wardrobe.js, [piece, options]). */
export const CAST = [
  { id: 'mabel',    name: 'Mabel Finch',                h: 1.66, sex: 'f', walk: 'walk', color: '#b5413a', stoop: 0 },
  { id: 'colin',    name: 'Colin Platt, the postman',   h: 1.78, sex: 'm', walk: 'walk', color: '#2f5f9e' },
  { id: 'dot',      name: 'Dot Pettigrew',              h: 1.55, sex: 'f', walk: 'walk-slow', color: '#8d6ab4', stoop: 0.2 },
  { id: 'crisp',    name: 'Inspector Beverley Crisp',   h: 1.73, sex: 'f', walk: 'walk-proud', color: '#5c6470', stoop: -0.05 },
  { id: 'marjorie', name: 'Marjorie Tuttle',            h: 1.68, sex: 'f', walk: 'walk-proud', color: '#c2508a', stoop: -0.03 },
  { id: 'pym',      name: 'Reverend Pym',               h: 1.84, sex: 'm', walk: 'walk', color: '#3a3a44', stoop: 0.05 },
  { id: 'barry',    name: 'Barry Sprout',               h: 1.82, sex: 'm', walk: 'walk-slow', color: '#5d7f3a' },
  { id: 'plum',     name: 'PC Wendy Plum',              h: 1.69, sex: 'f', walk: 'walk', color: '#22304f' },
  { id: 'gerald',   name: 'Gerald',                     h: 1.76, sex: 'm', walk: 'walk-slow', color: '#a06a35', stoop: 0.06 },
  { id: 'edie',     name: 'Edie',                       h: 1.40, sex: 'f', walk: 'walk', color: '#e0a92f', child: true },
  // THE VILLAGE: twelve, so that with the eight above who can be her, the real one and the duck there are the twenty-two the script counts
  { id: 'hattie',   name: 'Hattie Loom, the florist',   h: 1.70, sex: 'f', walk: 'walk', color: '#86ab7d', village: true },
  { id: 'joan',     name: 'Joan Pickle, of the jam',    h: 1.62, sex: 'f', walk: 'walk-slow', color: '#4b7358', village: true },
  { id: 'priya',    name: 'Priya Vale, the schoolteacher', h: 1.67, sex: 'f', walk: 'walk', color: '#2e837e', village: true },
  { id: 'nora',     name: 'Nora Bramble, farmer',       h: 1.72, sex: 'f', walk: 'walk', color: '#94803a', village: true },
  { id: 'flo',      name: 'Flo Tapp, of the pub',       h: 1.66, sex: 'f', walk: 'walk-proud', color: '#cf6d30', village: true },
  { id: 'iris',     name: 'Iris Quill, the librarian',  h: 1.64, sex: 'f', walk: 'walk', color: '#8b80c2', village: true },
  { id: 'ted',      name: 'Ted Bramble, farmer',        h: 1.77, sex: 'm', walk: 'walk-slow', color: '#d2bd88', village: true },
  { id: 'sid',      name: 'Sid Tapp, of the pub',       h: 1.74, sex: 'm', walk: 'walk', color: '#7a2f38', village: true },
  { id: 'winston',  name: 'Winston Clay, the baker',    h: 1.82, sex: 'm', walk: 'walk-cool', color: '#d8cdb8', village: true },
  { id: 'tom',      name: 'Tom Fell, a farmhand',       h: 1.80, sex: 'm', walk: 'walk-cool', color: '#5b8a4b', village: true },
  { id: 'arthur',   name: 'Arthur Loom, retired',       h: 1.71, sex: 'm', walk: 'walk-slow', color: '#8a3a42', village: true, stoop: 0.08 },
  { id: 'driver',   name: 'Len, who drives the bus',    h: 1.75, sex: 'm', walk: 'walk', color: '#86aed4', village: true },
];
export const BY_ID = Object.fromEntries(CAST.map(c => [c.id, c]));
export const VILLAGE = CAST.filter(c => c.village).map(c => c.id), HIGH = VILLAGE.filter(v => BY_ID[v].sex === 'f'), LOW = VILLAGE.filter(v => BY_ID[v].sex === 'm');
export const NAMED = ['colin', 'dot', 'marjorie', 'pym', 'barry', 'plum', 'gerald', 'edie'], STALLS = ['hattie', 'joan', 'winston', 'flo', 'sid', 'nora'];
// the names the timing file gives its singers and talkers → bodies; a group is whoever of it is on. Control is nobody: a voice down a telephone.
export const WHO = { Mabel: 'mabel', Colin: 'colin', Dot: 'dot', Crisp: 'crisp', Marjorie: 'marjorie', 'Reverend Pym': 'pym', Barry: 'barry', 'PC Plum': 'plum', Gerald: 'gerald', Edie: 'edie' };
export const GROUPS = { Village: [...NAMED, ...VILLAGE], All: [...NAMED, ...VILLAGE], 'The Whole Village': [...NAMED, ...VILLAGE], 'Village high': [...HIGH, 'marjorie', 'edie', 'plum'], 'High Voices': [...HIGH, 'marjorie', 'edie', 'plum'], 'Low Voices': [...LOW, 'barry', 'gerald', 'pym', 'colin'], Stallholders: STALLS, Dancers: ['hattie', 'priya', 'flo', 'tom', 'winston', 'ted'] };

const TR = ['#c3a676', '#b99b69', '#cdb184', '#c0a06a', '#bfa67e', '#c8a86f'];
export const LOOKS = {
  'mabel-coat': { what: 'A trench coat with the collar up and dark glasses, in June', over: [['trench', { color: '#c9ac7c', hem: 0.4, collarUp: true }]] },
  'mabel-apron': { what: 'The shop\'s striped apron over her red cardigan', over: [['apron', { color: '#f3ead2', stripe: '#2f6f73', bib: true }]] },
  'mabel-coat-apron': { what: 'The apron on over the trench coat (she forgets which is the disguise)', over: [['trench', { color: '#c9ac7c', hem: 0.4, collarUp: true }], ['apron', { color: '#f3ead2', stripe: '#2f6f73', bib: true, out: 0.05 }]] },
  'mabel-day': { what: 'The red cardigan and no disguise at all', over: [] },
  'colin-day': { what: 'The post: a pale blue shirt, navy trousers, the red bag; his cap is a thing of its own (he leaves it on a step)', over: [['postbag', {}]] },
  'colin-coat': { what: 'A trench coat too short for him, his bag under it', over: [['trench', { color: '#bfa271', hem: 0.52, sleeve: 0.93 }]] },
  'dot-day': { what: 'A lilac jersey, a plum skirt, white curls, spectacles', over: [['perm', {}], ['specs', { color: '#8a6db0' }]] },
  'dot-garden': { what: 'The same, with a gardening apron', over: [['perm', {}], ['specs', { color: '#8a6db0' }], ['apron', { color: '#5d7f56', stripe: '#567650' }]] },
  'dot-coat': { what: 'A trench coat to the ground', over: [['perm', {}], ['trench', { color: '#c8aa79', hem: 0.1, collarUp: true }]] },
  'crisp-day': { what: 'A pressed grey suit, a white collar, a black tie; not one hair out of place', over: [['collartie', {}]] },
  'crisp-loose': { what: 'The jacket off, the tie off, the hair down', tex: 'loose', over: [['longhair', { color: '#1d1511' }]] },
  'marjorie-day': { what: 'A magenta wrap and pearls', over: [['pearls', {}]] },
  'marjorie-fete': { what: 'Yellow, pearls, a sash, and a hat with a garden on it', tex: 'fete', over: [['pearls', {}], ['sash', {}], ['fetehat', {}]] },
  'marjorie-coat': { what: 'A trench coat over the pearls', over: [['pearls', {}], ['trench', { color: '#c6a777', hem: 0.42 }]] },
  'pym-day': { what: 'A black cassock and the collar', over: [['cassock', {}], ['dogcollar', {}]] },
  'pym-fete': { what: 'The black shirt and the collar with cream trousers and a straw hat', tex: 'fete', over: [['dogcollar', {}], ['straw', { band: '#22304f' }]] },
  'pym-coat': { what: 'A trench coat far too short, the collar showing', over: [['trench', { color: '#bd9f6e', hem: 0.62, sleeve: 0.93 }], ['dogcollar', {}]] },
  'barry-day': { what: 'Green overalls, yellow wellingtons, a flat cap', over: [['flatcap', {}]] },
  'barry-coat': { what: 'A trench coat over the wellingtons', over: [['trench', { color: '#c0a270', hem: 0.4 }], ['flatcap', {}]] },
  'plum-day': { what: 'Navy uniform and a constable\'s helmet, no force\'s badge on either', over: [['helmet', {}]] },
  'plum-coat': { what: 'A trench coat, the helmet still on', over: [['trench', { color: '#c5a878', hem: 0.4 }], ['helmet', {}]] },
  'gerald-day': { what: 'A tweed jacket and mustard cords', over: [] },
  'gerald-coat': { what: 'A trench coat', over: [['trench', { color: '#b99b69', hem: 0.34 }]] },
  'edie-day': { what: 'A yellow T-shirt over a white one, jeans, red pumps, a school satchel', over: [['satchel', {}]] },
  'edie-fete': { what: 'The yellow T-shirt and a painted tiger\'s face', over: [['tigerface', {}]] },
  'edie-coat': { what: 'A trench coat to her shoes', over: [['trench', { color: '#c4a675', hem: 0.08 }]] },
};
const V = {
  hattie: ['A sage shirt, a florist\'s apron', [['apron', { color: '#efe6d2', stripe: '#5b7f58' }]]], joan: ['A green jacket, amber beads, spectacles', [['pearls', { color: '#e0b84c' }], ['specs', { color: '#4a2f22' }]]], priya: ['A teal knitted frock and boots', []], nora: ['A mustard work jacket, jeans, boots', []], flo: ['An orange jacket', []], iris: ['A violet jacket, spectacles', [['specs', { color: '#26262c' }]]],
  ted: ['A straw shirt, brown cords, his cap', []], sid: ['A wine waistcoat, a landlord\'s apron', [['apron', { color: '#e9e2d0', stripe: '#d8cfb8' }]]], winston: ['Whites and a paper hat', [['bakerhat', {}]]], tom: ['A green jersey', []], arthur: ['An argyle cardigan, a bow tie, a panama', [['bowtie', {}], ['straw', { color: '#efe4c4', band: '#3a4a34' }]]], driver: ['The bus company\'s blue shirt and cap', []],
};
Object.entries(V).forEach(([id, [what, over]], i) => { LOOKS[id + '-day'] = { what, over }; LOOKS[id + '-coat'] = { what: 'A trench coat out of a chimney, a greenhouse or the organ', over: [['trench', { color: TR[i % 6], hem: [0.4, 0.3, 0.46, 0.36, 0.5, 0.26][i % 6], collarUp: i % 2 === 0 }], ...over.filter(q => /specs|hat|straw/.test(q[0]))] }; });
for (const [id, c] of [['hattie', '#1f3f8a'], ['priya', '#24508f'], ['flo', '#3b3f8a']]) LOOKS[id + '-club'] = { what: 'The Blue Lamp Club, sixty years ago: midnight satin to the floor', over: [['gown', { color: c }], ['pearls', {}]] };
for (const id of ['tom', 'winston', 'ted']) LOOKS[id + '-club'] = { what: 'The Blue Lamp Club: a dinner jacket', over: [['dinner', {}]] };

/* THE CURTAIN CALL (Jack, 30 December: "make it so for the curtain call everyone is whereing ewhat looks like a desguise"). Each comes on in a bad disguise over
   their own clothes. `off` is what they whip away as they bow (it goes to the hand named), `keep` stays on. */
export const DISGUISE = {
  mabel: { over: [['trench', { color: '#c9ac7c', hem: 0.4, collarUp: true }], ['headscarf', {}]], off: ['glasses', 'nose'], what: 'Her own trench coat, a headscarf, dark glasses and the big nose' },
  colin: { over: [['trench', { color: '#bfa271', hem: 0.52, collarUp: true }]], off: ['curls'], what: 'A trench coat and a blonde wig' },
  dot: { over: [['perm', {}], ['trench', { color: '#c8aa79', hem: 0.1, collarUp: true }]], off: ['beard', 'glasses'], what: 'A trench coat to the ground and a grey false beard' },
  crisp: { over: [['trench', { color: '#8d939c', hem: 0.38, collarUp: true }], ['collartie', {}]], off: ['moustache', 'fedora'], what: 'A grey trench coat, buttoned; a moustache; a hat pulled down' },
  marjorie: { over: [['trench', { color: '#c6a777', hem: 0.42 }], ['pearls', {}]], off: ['lampshade'], what: 'A trench coat, her pearls, and a lampshade' },
  pym: { over: [['trench', { color: '#bd9f6e', hem: 0.62 }], ['dogcollar', {}]], off: ['curls:#2a1a12', 'glasses'], what: 'A trench coat, dark curls; the collar gives him away' },
  barry: { over: [['trench', { color: '#c0a270', hem: 0.4 }]], off: ['leafhat'], what: 'A trench coat and half a hedge on his head' },
  plum: { over: [['trench', { color: '#c5a878', hem: 0.4 }], ['helmet', {}]], off: ['moustache', 'glasses'], what: 'A trench coat, a moustache, and still the helmet' },
  gerald: { over: [['trench', { color: '#b99b69', hem: 0.34, collarUp: true }]], hold: 'newspaper-holes', off: ['fedora'], what: 'A trench coat, a hat, and a newspaper with two holes in it' },
  edie: { over: [['postbox', {}]], off: [], what: 'The postbox. It has feet. It is much the best' },
  hattie: { over: [['trench', { color: TR[0], hem: 0.4, collarUp: true }]], off: ['curls:#d8463a', 'glasses'] }, joan: { over: [['trench', { color: TR[1], hem: 0.3 }], ['pearls', { color: '#e0b84c' }]], off: ['moustache', 'specs'] }, priya: { over: [['trench', { color: TR[2], hem: 0.46, collarUp: true }]], off: ['fedora', 'glasses'] },
  nora: { over: [['trench', { color: TR[3], hem: 0.36 }]], off: ['beard:#5a3a22'] }, flo: { over: [['trench', { color: TR[4], hem: 0.5, collarUp: true }]], off: ['nose', 'glasses'] }, iris: { over: [['trench', { color: TR[5], hem: 0.26 }]], hold: 'newspaper-holes', off: ['glasses'] },
  ted: { over: [['trench', { color: TR[0], hem: 0.4 }]], off: ['headscarf:#3f86b8', 'glasses'] }, sid: { over: [['trench', { color: TR[1], hem: 0.3, collarUp: true }]], off: ['curls:#ecc25a', 'moustache'] }, winston: { over: [['trench', { color: TR[2], hem: 0.46 }]], off: ['colander', 'glasses'] },
  tom: { over: [['trench', { color: TR[3], hem: 0.36, collarUp: true }]], off: ['nose', 'moustache'] }, arthur: { over: [['trench', { color: TR[4], hem: 0.5 }]], off: ['potlid', 'glasses'] }, driver: { over: [['trench', { color: TR[5], hem: 0.26 }]], off: ['eyepatch', 'moustache:#8a4a22'] },
};
for (const [id, d] of Object.entries(DISGUISE)) LOOKS[id + '-disguise'] = { what: d.what || 'A trench coat and something bought in a joke shop', over: d.over };

/* THE COSTUME PLOT: who changes into what from the start of which scene (a third entry: seconds into it, or a moment the choreography names). */
export const PLOT = {
  mabel: [['wks-prologue', 'mabel-coat'], ['wks-a1-s2', 'mabel-coat-apron'], ['wks-a1-s3', 'mabel-apron'], ['wks-a1-s3', 'mabel-coat', 'roof'], ['wks-a1-s4', 'mabel-apron'], ['wks-a1-s7', 'mabel-day', 'apron'], ['wks-a2-s2', 'mabel-day'], ['wks-a2-s5', 'mabel-coat'], ['wks-epilogue', 'mabel-apron']],
  colin: [['wks-prologue', 'colin-day'], ['wks-a2-s5', 'colin-coat'], ['wks-epilogue', 'colin-day']], dot: [['wks-prologue', 'dot-day'], ['wks-a2-s3', 'dot-garden'], ['wks-a2-s4', 'dot-day'], ['wks-a2-s5', 'dot-coat'], ['wks-epilogue', 'dot-day']],
  crisp: [['wks-prologue', 'crisp-day'], ['wks-a2-s4', 'crisp-loose', 'loose'], ['wks-a2-s5', 'crisp-day']], marjorie: [['wks-prologue', 'marjorie-day'], ['wks-a2-entracte', 'marjorie-fete'], ['wks-a2-s5', 'marjorie-coat'], ['wks-epilogue', 'marjorie-day']],
  pym: [['wks-prologue', 'pym-day'], ['wks-a2-entracte', 'pym-fete'], ['wks-a2-s5', 'pym-coat'], ['wks-epilogue', 'pym-day']], barry: [['wks-prologue', 'barry-day'], ['wks-a2-s5', 'barry-coat'], ['wks-epilogue', 'barry-day']], plum: [['wks-prologue', 'plum-day'], ['wks-a2-s5', 'plum-coat'], ['wks-epilogue', 'plum-day']],
  gerald: [['wks-prologue', 'gerald-day'], ['wks-a2-s5', 'gerald-coat'], ['wks-epilogue', 'gerald-day']], edie: [['wks-prologue', 'edie-day'], ['wks-a2-entracte', 'edie-fete'], ['wks-a2-s5', 'edie-coat'], ['wks-epilogue', 'edie-day']],
};
for (const v of VILLAGE) { PLOT[v] = [['wks-prologue', v + '-day'], ['wks-a2-s5', v + '-coat'], ['wks-epilogue', v + '-day']]; if (LOOKS[v + '-club']) PLOT[v].splice(1, 0, ['wks-a2-s3', v + '-club'], ['wks-a2-s4', v + '-day']); }
for (const c of CAST) PLOT[c.id].push(['wks-bows', c.id + '-disguise']);
