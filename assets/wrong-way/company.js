/* WRONG WAY: THE COMPANY (docs/wrong-way-company.md; the script docs/shows/wrong-way-script.md).
   Thirteen actors, a three-piece band and Domino (a rod puppet), evaluated from assets/wrong-way-choreo.json as a pure function of
   (scene id, seconds into it): a seek and playing to that moment give the same stage. Places are the set helpers' marks BY NAME.
   Everything here works in the scenery's own frame, the marks' frame: x stage right +, y over the deck, z upstage +, metres; a
   turn is about y for a body whose front is +z (π faces the house).
     const co = await build({ THREE, stage, marks: { act1, act2 }, people?, quality? });
     co.setScene(id, t)      everyone placed, dressed and posed; t may run on past the recording's end (the change)
     co.holds                [{ prop, who, hand }] in somebody's hands now;  co.rests: [{ prop, mark }] put down somewhere now
   ctx.people (the page's bodies) — make(id, { name, color, body }) → { group, parts, dress(costumeId) }: parts is the jointed
   mannequin's fifteen parts by name, each turning about its own joint. Without it plain stand-in figures are made here.
   No lyric is quoted anywhere, and nobody mouths one. */

export const FORMAT = 'wrong-way-choreo 1';
// ---------------------------------------------------------------- THE CAST (bodies: form 0 a woman … 1 a man, build [width, height], heavy −1 … 1)
// Both Annies are adults with an adult's body; Young Annie reads young by how she stands and what she wears, nothing else.
export const CAST = [
  { id: 'young', n: 1, name: 'Young Annie', plays: ['YOUNG ANNIE'], color: '#c9a24a', body: { form: 0, build: [0.98, 0.98], heavy: -0.1 } },
  { id: 'older', n: 2, name: 'Older Annie', plays: ['OLDER ANNIE'], color: '#8fb0c4', body: { form: 0, build: [1.0, 0.98], heavy: 0.05, age: 36 } },
  { id: 'cal', n: 3, name: 'Cal', plays: ['CAL'], color: '#b5523a', body: { form: 1, build: [0.93, 1.06], heavy: -0.6 } },
  { id: 'ray', n: 4, name: 'Ray', plays: ['RAY'], color: '#3f7f6a', body: { form: 1, build: [1.05, 1.02], heavy: 0.15 } },
  { id: 'walt', n: 5, name: 'Walt / Mr. Haskell', plays: ['WALT', 'HASKELL'], color: '#8d8474', body: { form: 1, build: [1.1, 1.04], heavy: 0.55, age: 50 } },
  { id: 'kenny', n: 6, name: 'Kenny', plays: ['KENNY'], color: '#a33b3b', body: { form: 1, build: [1.06, 1.07], heavy: 0.2 } },
  { id: 'lyle', n: 7, name: 'Lyle / the puppeteer / the Fisherman', plays: ['LYLE', 'PUPPETEER', 'FISHERMAN'], color: '#4f6ea8', body: { form: 0.9, build: [0.94, 1.01], heavy: -0.35 } },
  { id: 'gil', n: 8, name: 'Gil / the Foreperson / Mr. Park', plays: ['GIL', 'FOREPERSON', 'MR. PARK'], color: '#6d5a86', body: { form: 1, build: [0.99, 1.0], heavy: 0.1, age: 48 } },
  { id: 'brett', n: 9, name: 'Brett / a looter', plays: ['BRETT', 'LOOTER 1'], color: '#5b7fb0', body: { form: 1, build: [1.06, 1.08], heavy: 0.0, age: 34 } },
  { id: 'okafor', n: 10, name: 'Ms. Okafor / a looter', plays: ['MS. OKAFOR', 'LOOTER 2'], color: '#27386b', body: { form: 0, build: [0.99, 1.04], heavy: 0.1, age: 38 } },
  { id: 'judge', n: 11, name: 'Judge Halvorsen / TV voices', plays: ['JUDGE', 'TV VOICE'], color: '#3a3a40', body: { form: 0, build: [1.04, 0.97], heavy: 0.35, age: 60 } },
  { id: 'lupe', n: 12, name: 'Lupe', plays: ['LUPE'], color: '#d0567f', body: { form: 0, build: [1.05, 0.95], heavy: 0.3 } },
  { id: 'dee', n: 13, name: 'Dee', plays: ['DEE'], color: '#77624a', body: { form: 0, build: [1.03, 0.99], heavy: 0.2, age: 55 } },
  { id: 'band-guitar', name: 'The band: guitar and voice', plays: [], color: '#2f3136', band: true, body: { form: 1, build: [1.0, 1.03], heavy: 0.1 } },
  { id: 'band-bass', name: 'The band: bass', plays: [], color: '#33363a', band: true, body: { form: 0, build: [0.98, 1.02], heavy: 0.0 } },
  { id: 'band-drums', name: 'The band: drums', plays: [], color: '#2b2d31', band: true, body: { form: 1, build: [1.07, 1.0], heavy: 0.4 } },
];
export const BY_ID = Object.fromEntries(CAST.map(c => [c.id, c]));
export const WHO = { ANNIE: 'young', 'YOUNG ANNIE': 'young', 'OLDER ANNIE': 'older', CAL: 'cal', RAY: 'ray', WALT: 'walt', HASKELL: 'walt', KENNY: 'kenny', LYLE: 'lyle', FISHERMAN: 'lyle', GIL: 'gil', FOREPERSON: 'gil', 'MR. PARK': 'gil', BRETT: 'brett', 'MS. OKAFOR': 'okafor', JUDGE: 'judge', LUPE: 'lupe', DEE: 'dee' };

// ---------------------------------------------------------------- THE COSTUMES (the page's costume format, "hamilton-costumes 1")
const S = n => `ww-spoken-act1-scene${n}`, HAIR = { young: '#4a3020', cal: '#8a5a34', ray: '#17120f', walt: '#7d776e', kenny: '#5a3a24', lyle: '#6b4426', gil: '#2a211b', brett: '#6d5236', okafor: '#120e0c', judge: '#b9b4ac', lupe: '#1c1310', dee: '#8a5b3c' };
const SKIN = { young: '#dcae8c', cal: '#d8a27c', ray: '#b07a54', walt: '#d9a98a', kenny: '#d9a788', lyle: '#dfb092', gil: '#c99a78', brett: '#e2b595', okafor: '#6b4530', judge: '#e4c0a6', lupe: '#b98260', dee: '#dcae90' };
const me = (id, o) => Object.assign({ skin: SKIN[id], hair: HAIR[id] }, o);
export const COSTUMES = {
  format: 'hamilton-costumes 1', what: 'Wrong Way: Long Beach, 1982 to 2006 (assets/wrong-way/company.js; the script\'s costume list). Nothing sexualises either Annie, at any age.',
  defaults: { legs: 'trousers', shoes: '#141210', hairdo: 'short' },
  costumes: {
    'annie-82': me('young', { label: 'An oversized school sweatshirt, jeans, worn sneakers', coat: '#8c2f36', facing: '#8c2f36', cuffs: '#7a262d', tails: 'short', hemAt: 0.8, vest: '#8c2f36', shirt: '#8c2f36', breeches: '#4c6485', shoes: '#d8d2c4', hairdo: 'short', extras: ['ponytail', 'hood'] }),
    'annie-smock': me('young', { label: 'A laundromat smock over a T-shirt, jeans', shirt: '#e9e4d8', sleeves: 'elbow', bodice: '#7fb0b8', neck: 'high', apron: '#7fb0b8', extras: ['apron', 'ponytail'], breeches: '#50688c', shoes: '#c9c3b4' }),
    'annie-bar': me('young', { label: 'A going-out top under a denim jacket, jeans, boots', coat: '#4d6b93', facing: '#415c80', tails: 'none', vest: '#7a2b45', shirt: '#7a2b45', breeches: '#2c3546', legs: 'boots', boots: '#3a251a', hairdo: 'loose' }),
    'annie-court': me('young', { label: 'A plain borrowed court dress to below the knee, a cardigan, flats', coat: '#8d8a80', facing: '#827f76', tails: 'none', vest: '#33405c', shirt: '#33405c', skirt: '#33405c', skirtHem: 0.4, skirtFull: 0.2, stockings: '#c6a487', shoes: '#1c1a1a', hairdo: 'bun' }),
    'annie-polo': me('young', { label: 'A work polo and jeans', bodice: '#2f6b4f', shirt: '#2f6b4f', sleeves: 'elbow', neck: 'high', breeches: '#4c6283', shoes: '#d6d0c2', extras: ['ponytail'] }),
    'annie-waitress': me('young', { label: 'A diner waitress\'s uniform to the knee, an apron, flat shoes', bodice: '#a9c7c4', shirt: '#f1ece0', sleeves: 'elbow', neck: 'high', skirt: '#a9c7c4', skirtHem: 0.45, skirtFull: 0.2, stockings: '#cfae92', apron: '#f1ece0', extras: ['apron'], shoes: '#efebe2', hairdo: 'bun' }),
    'annie-summer': me('young', { label: 'A plain cotton summer dress to below the knee, bare feet', bodice: '#d9c58e', shirt: '#d9c58e', sleeves: 'elbow', neck: 'high', skirt: '#d9c58e', skirtHem: 0.38, skirtFull: 0.22, stockings: SKIN.young, shoes: SKIN.young, hairdo: 'loose' }),
    'annie-pier': me('young', { label: 'A canvas work jacket, jeans, sneakers', coat: '#7c6a4c', facing: '#6b5b40', tails: 'short', vest: '#3c4654', shirt: '#3c4654', breeches: '#44597a', shoes: '#cfc9ba', extras: ['ponytail'] }),
    'older-fleece': { label: 'A pale blue care-home tunic, work trousers, clogs, a cardigan and a grey fleece over it', skin: SKIN.young, hair: '#5a4334', coat: '#80848a', facing: '#74787e', cuffs: '#74787e', tails: 'short', vest: '#a9c6d8', shirt: '#a9c6d8', breeches: '#3a4452', shoes: '#e6e2d8', hairdo: 'bun', extras: ['lanyard'], lanyard: '#3a6f8a' },
    'older-cardigan': { label: 'The tunic and the cardigan (the fleece on its hook)', skin: SKIN.young, hair: '#5a4334', coat: '#9a6f63', facing: '#8b6358', cuffs: '#8b6358', tails: 'none', vest: '#a9c6d8', shirt: '#a9c6d8', breeches: '#3a4452', shoes: '#e6e2d8', hairdo: 'bun' },
    'older-tunic': { label: 'The tunic: the cardigan off, the room is warm', skin: SKIN.young, hair: '#5a4334', bodice: '#a9c6d8', shirt: '#a9c6d8', sleeves: 'elbow', neck: 'high', breeches: '#3a4452', shoes: '#e6e2d8', hairdo: 'bun' },
    'cal-90': me('cal', { label: 'A thrift-store bowling shirt, cut-offs, canvas skate shoes', shirt: '#c46a3c', bodice: '#c46a3c', stomacher: '#efe3c8', sleeves: 'elbow', neck: 'high', breeches: '#7f8f9f', legs: 'shoes', stockings: SKIN.cal, shoes: '#23262b', hairdo: 'loose' }),
    'cal-court': me('cal', { label: 'A borrowed jacket too big for him', coat: '#6b6250', facing: '#5e5646', tails: 'short', hemAt: 0.72, shirt: '#e8e2d4', breeches: '#3b3a3a', tie: '#4a2f2f', extras: ['tie'], shoes: '#23262b' }),
    'cal-92': me('cal', { label: 'A work shirt', shirt: '#5f7486', breeches: '#3f4a58', shoes: '#4a3524' }),
    'cal-93': me('cal', { label: 'A T-shirt and jeans', bodice: '#8f8b80', shirt: '#8f8b80', sleeves: 'elbow', neck: 'high', breeches: '#48607f', shoes: '#23262b' }),
    'cal-96': me('cal', { label: 'An old coat that was someone else\'s, the sleeves down over his hands; the dog\'s collar on his wrist', skin: '#cfa48a', coat: '#4d4a40', facing: '#444138', cuffs: '#444138', gloves: '#444138', tails: 'long', shirt: '#6d6a60', breeches: '#2e3238', shoes: '#2a2623', hairdo: 'loose' }),
    'ray-90': me('ray', { label: 'A short-sleeved button shirt, chinos', bodice: '#e0d3a6', shirt: '#e0d3a6', sleeves: 'elbow', neck: 'high', breeches: '#8a7450', shoes: '#3a2a1c' }),
    'ray-94': me('ray', { label: 'A work shirt with a name patch, slacks', bodice: '#3c5a78', shirt: '#3c5a78', sleeves: 'elbow', neck: 'high', breeches: '#23272e', shoes: '#141210', extras: ['buttons'], trim: '#e8e2d4' }),
    'walt': me('walt', { label: 'A sleeveless undershirt, work trousers, slippers', bodice: '#e6e1d4', shirt: '#e6e1d4', sleeves: 'skin', neck: 'high', breeches: '#4b4a3e', shoes: '#6b4a34' }),
    'haskell': me('walt', { label: 'A good grey suit', coat: '#7b7f86', facing: '#6e7279', tails: 'short', vest: '#f0ece2', shirt: '#f0ece2', breeches: '#7b7f86', tie: '#7a1f2a', extras: ['tie', 'glasses'], shoes: '#1a1410', hair: '#8f8a82' }),
    'kenny-82': me('kenny', { label: 'A flannel shirt open over a T-shirt, jeans', coat: '#8d3a34', facing: '#8d3a34', tails: 'short', vest: '#dedacd', shirt: '#dedacd', breeches: '#3f5472', shoes: '#c8c1b0', hairdo: 'loose' }),
    'kenny-92': me('kenny', { label: 'Ten years on: a hooded sweatshirt, work boots', coat: '#4a4f49', facing: '#4a4f49', tails: 'short', vest: '#4a4f49', shirt: '#4a4f49', breeches: '#2f3c4e', legs: 'boots', boots: '#8a6338', extras: ['hood', 'beard'] }),
    'lyle': me('lyle', { label: 'A T-shirt, jeans, skate shoes; a split lip a day old (make-up)', bodice: '#d0b84a', shirt: '#d0b84a', sleeves: 'elbow', neck: 'high', breeches: '#4c6485', shoes: '#26292e', hairdo: 'loose' }),
    'puppeteer': me('lyle', { label: 'The puppeteer: plain black, in view', shirt: '#121214', breeches: '#101012', shoes: '#0c0c0c', gloves: '#17171a', extras: ['beanie'], hat: '#141416' }),
    'fisherman': me('lyle', { label: 'A hooded rain jacket, a cap', coat: '#b08a2c', facing: '#9c7a26', tails: 'long', hemAt: 0.62, shirt: '#3a3f44', breeches: '#2b3036', legs: 'boots', boots: '#26302a', extras: ['hood', 'cap', 'beard'], hat: '#2c3b48', hair: '#8d8880' }),
    'gil': me('gil', { label: 'A good jacket, an open-necked shirt, clean shoes', coat: '#5a4634', facing: '#4d3b2b', tails: 'short', shirt: '#e6dcc6', breeches: '#2b2622', shoes: '#4a1f12' }),
    'foreperson': me('gil', { label: 'A cardigan, reading glasses', coat: '#6f7a52', facing: '#626c48', tails: 'none', shirt: '#e8e2d2', breeches: '#5b5142', extras: ['glasses'], shoes: '#3a2a1c', hair: '#4b433b' }),
    'park': me('gil', { label: 'A shop apron over a shirt and tie', shirt: '#dfe4ea', breeches: '#34343a', tie: '#2f4a3a', apron: '#3d5566', extras: ['apron', 'tie', 'glasses'], shoes: '#1c1814', hair: '#77736c' }),
    'brett': me('brett', { label: 'A pressed shirt, slacks, a good watch', shirt: '#bcd0e6', breeches: '#8b7a5c', shoes: '#4a2f1c' }),
    'brett-suit': me('brett', { label: 'A suit', coat: '#25304a', facing: '#1f2940', tails: 'short', shirt: '#eef0f2', breeches: '#25304a', tie: '#4c6fa0', extras: ['tie'], shoes: '#161210' }),
    'looter-1': me('brett', { label: 'The street, 1992: a windbreaker, a ball cap', coat: '#1f6f78', facing: '#d8d2c4', tails: 'short', shirt: '#e6e2d8', breeches: '#3a3f4a', shoes: '#e6e2d8', extras: ['cap'], hat: '#20242a' }),
    'okafor': me('okafor', { label: 'A navy suit, the skirt below the knee', coat: '#1d2a4d', facing: '#18233f', tails: 'none', shirt: '#eee9de', vest: '#eee9de', skirt: '#1d2a4d', skirtHem: 0.42, skirtFull: 0.17, stockings: '#5a3a28', shoes: '#101014', hairdo: 'bun' }),
    'looter-2': me('okafor', { label: 'The street, 1992: a long T-shirt, leggings, big sneakers', shirt: '#b8462f', bodice: '#b8462f', sleeves: 'elbow', neck: 'high', breeches: '#1d1d22', shoes: '#efece4', extras: ['ponytail'] }),
    'judge': me('judge', { label: 'Robes', bodice: '#16161a', shirt: '#16161a', stock: '#e8e4da', neck: 'high', sleeves: 'bodice', skirt: '#16161a', skirtHem: 0.12, skirtFull: 0.26, extras: ['glasses', 'eyechain'], shoes: '#141210' }),
    'lupe-party': me('lupe', { label: 'A party top; the paper birthday crown', shirt: '#d6447a', bodice: '#d6447a', sleeves: 'elbow', neck: 'high', breeches: '#22242e', shoes: '#2a1a1a', hairdo: 'loose', extras: ['crown'], trim: '#e8c840' }),
    'lupe-party-bare': me('lupe', { label: 'The party top, her coat on, the crown off', coat: '#5b3350', facing: '#50304a', tails: 'long', shirt: '#d6447a', vest: '#d6447a', breeches: '#22242e', shoes: '#2a1a1a', hairdo: 'loose' }),
    'lupe-court': me('lupe', { label: 'Her best dress', bodice: '#6b2338', shirt: '#6b2338', sleeves: 'bodice', neck: 'high', skirt: '#6b2338', skirtHem: 0.36, skirtFull: 0.22, stockings: '#a4775a', shoes: '#1b1414', hairdo: 'bun' }),
    'lupe-work': me('lupe', { label: 'Work clothes', shirt: '#7a8f6a', breeches: '#3b4658', shoes: '#d8d2c4', extras: ['ponytail'] }),
    'lupe-sundress': me('lupe', { label: 'A sundress, sunglasses', bodice: '#e07f3f', shirt: '#e07f3f', sleeves: 'elbow', neck: 'high', skirt: '#e07f3f', skirtHem: 0.38, skirtFull: 0.26, stockings: SKIN.lupe, shoes: '#8a5a34', hairdo: 'loose', extras: ['glasses'] }),
    'dee-bar': me('dee', { label: 'A black blouse, a bar apron, reading glasses on a chain', shirt: '#1b1b1f', breeches: '#26262b', apron: '#3a2c28', extras: ['apron', 'eyechain'], shoes: '#141210', hairdo: 'bun' }),
    'dee-court': me('dee', { label: 'The black blouse and a good skirt; the glasses on their chain', bodice: '#1b1b1f', shirt: '#1b1b1f', sleeves: 'bodice', neck: 'high', skirt: '#4a3f4f', skirtHem: 0.36, skirtFull: 0.2, stockings: '#b8937a', extras: ['eyechain'], shoes: '#141210', hairdo: 'bun' }),
    'band-1': { label: 'Plain dark work clothes, no logos', skin: '#7b5038', hair: '#1a1412', shirt: '#2b2f36', breeches: '#1d2026', shoes: '#141210', extras: ['beard'] },
    'band-2': { label: 'Plain dark work clothes, no logos', skin: '#d6b08f', hair: '#6e6a66', shirt: '#3a3330', breeches: '#22242a', shoes: '#1b1714', hairdo: 'bun' },
    'band-3': { label: 'Plain dark work clothes, no logos', skin: '#c08d68', hair: '#241a14', shirt: '#26302c', breeches: '#1e2024', shoes: '#141210', extras: ['glasses', 'beanie'], hat: '#22262a' },
  },
  // who wears what from when: an item id, and seconds into it where a change is inside one (the choreography has her out of sight then)
  plot: {
    young: [[S(1), 'annie-82'], [S(3), 'annie-smock'], [S(4), 'annie-bar'], [S(5), 'annie-court'], [S(6), 'annie-polo'], [S(7), 'annie-waitress'], [S(8), 'annie-summer'], [S(9), 'annie-pier'],
      ['ww-01', 'annie-82'], ['ww-02', 'annie-smock'], ['ww-03', 'annie-bar'], ['ww-03', 'annie-court', 99], ['ww-04', 'annie-polo'], ['ww-05', 'annie-waitress'], ['ww-06', 'annie-summer'], ['ww-07', 'annie-pier'], ['curtain-call', 'annie-pier']],
    older: [['ww-spoken-act2-scene1', 'older-fleece'], ['ww-spoken-act2-scene1', 'older-cardigan', 11.6], ['ww-spoken-act2-reset4', 'older-tunic', 15.6]],
    cal: [[S(3), 'cal-90'], [S(5), 'cal-court'], [S(6), 'cal-92'], [S(7), 'cal-93'], [S(9), 'cal-96'], ['ww-02', 'cal-90'], ['ww-03', 'cal-court'], ['ww-04', 'cal-92'], ['ww-05', 'cal-93'], ['ww-07', 'cal-96']],
    ray: [[S(3), 'ray-90'], [S(8), 'ray-94'], ['ww-02', 'ray-90'], ['ww-06', 'ray-94']],
    walt: [[S(1), 'walt'], [S(5), 'haskell'], ['ww-01', 'walt'], ['ww-03', 'haskell']],
    kenny: [[S(1), 'kenny-82'], [S(6), 'kenny-92']],
    lyle: [[S(1), 'lyle'], [S(3), 'puppeteer'], [S(9), 'fisherman'], ['ww-01', 'lyle'], ['ww-02', 'puppeteer'], ['ww-07', 'fisherman']],
    gil: [[S(2), 'gil'], [S(5), 'foreperson'], [S(6), 'park'], ['ww-01', 'gil'], ['ww-03', 'foreperson'], ['ww-04', 'park']],
    brett: [[S(4), 'brett'], [S(5), 'brett-suit'], [S(6), 'looter-1'], ['ww-03', 'brett'], ['ww-03', 'brett-suit', 97], ['ww-04', 'looter-1'], ['curtain-call', 'brett-suit']],
    okafor: [[S(5), 'okafor'], [S(6), 'looter-2'], ['ww-03', 'okafor'], ['ww-04', 'looter-2'], ['curtain-call', 'okafor']],
    judge: [[S(5), 'judge']],
    lupe: [[S(4), 'lupe-party'], [S(4), 'lupe-party-bare', 198], [S(5), 'lupe-court'], [S(6), 'lupe-work'], [S(8), 'lupe-sundress'], ['ww-03', 'lupe-party'], ['ww-03', 'lupe-party-bare', 38.6], ['ww-03', 'lupe-court', 60], ['ww-04', 'lupe-work'], ['ww-06', 'lupe-sundress']],
    dee: [[S(4), 'dee-bar'], [S(5), 'dee-court'], ['ww-03', 'dee-bar'], ['ww-03', 'dee-court', 100]],
    'band-guitar': [['ww-01', 'band-1']], 'band-bass': [['ww-01', 'band-2']], 'band-drums': [['ww-01', 'band-3']],
  },
  bodies: Object.fromEntries(CAST.map(c => [c.id, c.body])),
};
// the plot as the page's own costume file has it ({ from, at?, costume })
export function costumesJSON() { return Object.assign({}, COSTUMES, { plot: Object.fromEntries(Object.entries(COSTUMES.plot).map(([k, L]) => [k, L.map(([from, costume, at]) => Object.assign({ from, costume }, at ? { at } : {}))])) }); }
export function costumeAt(C, who, id, t) {
  const L = C.plot[who] || [], I = C.order.indexOf(id); let c = L.length ? L[0][2] : null;
  for (const [k, at, cos] of L) if (k < I || (k === I && t >= at)) c = cos;
  return c;
}

// ---------------------------------------------------------------- THE MARKS
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, sm = u => (u = cl(u), u * u * (3 - 2 * u)), TAU = Math.PI * 2;
const ang = a => { a = (a + Math.PI) % TAU; return (a < 0 ? a + TAU : a) - Math.PI; }, lerpA = (a, b, k) => a + ang(b - a) * k;
export const scenesOf = m => (m && m.scenes) || m || {};
// a place: 'mark', or ['mark', dx, dz] (metres in the marks' frame from it) → { x, y, z, ry, floor, seat, kind, name }; null: no such mark
export function place(marks, scene, ref) {
  let [name, dx = 0, dz = 0] = Array.isArray(ref) ? ref : [ref]; if (name.includes('/')) [scene, name] = name.split('/');   // ('ww-02/box-couch-arm': another item's mark)
  const M = scenesOf(marks.act1)[scene] || scenesOf(marks.act2)[scene]; let m = M && M[name];
  if (!m && /^(box-(left|right|back)-|box-guitar$|room-|wall-)/.test(name)) for (const Q of Object.values(scenesOf(marks.act2))) if (Q && Q[name]) { m = Q[name]; break; }   // (the box's gaps stand where they stand in every item)
  if (!m && marks.wanted && marks.wanted[scene]) m = marks.wanted[scene][name];
  if (!m) return null;
  const sit = (m.kind === 'sit' || m.kind === 'lie') && Math.hypot(dx, dz) < 0.28, low = m.kind === 'sit' || m.kind === 'lie', floor = m.floor ?? (low || m.kind === 'prop' ? (m.y > 2.5 ? 2.8 : 0) : m.y);
  return { x: m.x + dx, z: m.z + dz, y: low ? floor : m.y, ry: m.ry || 0, floor, seat: sit ? m.y - floor : null, kind: m.kind, name, on: m.on };
}

// ---------------------------------------------------------------- THE PATHS (pure)
// a body's path row: [leave, arrive, place, { v: [places on the way], f: the way she faces there (radians), off: 1 (out of sight once there) }];
// the first row's `leave` is null: she is there from the start of the item.
export const EASE = 0.5, TURN = 0.7;
export function compilePath(marks, scene, rows) {
  const P = [], miss = [];
  for (const [leave, arrive, ref, o = {}] of rows) {
    const prev = P[P.length - 1], m = ref === null ? prev : place(marks, scene, ref);
    if (!m) { miss.push(JSON.stringify(ref)); continue; }
    const pts = prev && ref !== null ? [[prev.x, prev.z], ...(o.v || []).map(r => { const q = place(marks, scene, r); if (!q) { miss.push(JSON.stringify(r)); return null; } return [q.x, q.z]; }).filter(Boolean), [m.x, m.z]] : [[m.x, m.z]];
    const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    P.push({ x: m.x, z: m.z, y: m.y, floor: m.y, seat: ref === null ? prev.seat : m.seat, ry: o.f !== undefined ? o.f : m.ry, off: !!o.off, leave, arrive, pts, L, len: L[L.length - 1], ref, name: m.name, dist: prev ? prev.dist + L[L.length - 1] : 0 });
  }
  return { P, miss };
}
const along = (s, d) => { const { pts, L } = s; d = cl(d, 0, s.len); let i = 1; while (i < L.length - 1 && L[i] < d) i++; const a = pts[i - 1], b = pts[i] || a, w = L[i] - L[i - 1], k = w > 1e-6 ? (d - L[i - 1]) / w : 0; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; };
function warp(t, D) { const a = Math.min(EASE, D / 2), v = 1 / (D - a); if (t <= 0) return [0, 0]; if (t >= D) return [1, 0]; if (t < a) return [v * t * t / (2 * a), v * t / a]; if (t > D - a) return [1 - v * (D - t) * (D - t) / (2 * a), v * (D - t) / a]; return [v * (t - a / 2), v]; }
export function pathAt(C, t) {
  const P = C.P; if (!P.length) return null;
  let i = 0; while (i + 1 < P.length && (P[i + 1].leave ?? 0) <= t) i++;
  const p = P[i];
  if (i > 0 && t < p.arrive && p.len > 1e-3) {
    const q = P[i - 1], D = p.arrive - p.leave, u = t - p.leave, [f, v] = warp(u, D), d = f * p.len, [x, z] = along(p, d), a = along(p, d - 0.18), b = along(p, d + 0.3);
    const way = Math.atan2(b[0] - a[0], b[1] - a[1]); let yaw = lerpA(q.ry, way, sm(u / TURN)); yaw = lerpA(yaw, p.ry, sm((u - D + 0.45) / 0.9));
    return { x, z, y: q.floor + (p.floor - q.floor) * sm((f - 0.35) / 0.3), yaw, on: !(q.off && p.off), speed: v * p.len, dist: q.dist + d, seat: null, seatK: 0, stop: false, i };
  }
  const k0 = p.len > 1e-3 ? sm(0.45 / 0.9) : 0, from = i > 0 && p.len <= 1e-3 ? P[i - 1].ry : null;
  let yaw = p.ry;
  if (from !== null) yaw = lerpA(from, p.ry, sm((t - p.leave) / Math.max(0.3, p.arrive - p.leave)));
  else if (i > 0) { const s = p, a = along(s, s.len - 0.48), way = Math.atan2(s.x - a[0], s.z - a[1]); yaw = lerpA(way, p.ry, sm((t - p.arrive + 0.45) / 0.9)); if (k0 === 0) yaw = p.ry; }
  return { x: p.x, z: p.z, y: p.floor, yaw, on: !p.off, speed: 0, dist: p.dist, seat: p.seat, stop: true, i };
}

// ---------------------------------------------------------------- THE MOVES (the choreo file's keys; 34 channels a key)
const F34 = k => [k.legL.dz, k.legL.dy, k.legL.pitch, k.legL.dx, k.legR.dz, k.legR.dy, k.legR.pitch, k.legR.dx, ...['armL', 'armR'].flatMap(a => [k[a].fwd, k[a].abd, k[a].elbow, k[a].twist, k[a].hand]), ...k.spine, ...k.head, ...k.pelvis, k.pel.x, k.pel.drop, k.pel.z, k.body.x, k.body.y, k.body.z, k.body.yaw];
const N34 = 34, DROP = 28;
// the band's playing: the page's instrument moves worked out again here as functions of the beat (u: beats into it), so the loft plays with or without the page's library
const cos = Math.cos, sin = Math.sin, pw = Math.pow, mx = Math.max;
const BANDS = {
  guitar: (b, e) => ({ drop: 0.03 * e * (0.5 + 0.5 * cos(TAU * b)), sp: [0.07 + 0.03 * e * cos(TAU * b), 0.16, 0.03], hd: [0.1 + 0.12 * e * (0.5 + 0.5 * cos(TAU * b)), -0.22, 0.05], L: [0.62, 0.5, 1.1 + 0.04 * sin(Math.PI * Math.floor(b / 4) / 2), -0.5, -0.3], R: [0.42 + 0.14 * cos(TAU * b * 2), 0.06, 1.35, 0.45, -0.1], ldx: 0.14, rdx: 0.12 }),
  sing: (b, e) => { const p = BANDS.guitar(b, e); p.hd = [-0.04 + 0.05 * e * cos(TAU * b), 0, 0.03]; p.sp = [0.03 + 0.02 * e * cos(TAU * b), 0.04, 0.02]; return p; },
  bass: (b, e) => ({ drop: 0.035 * e * (0.5 + 0.5 * cos(Math.PI * b)), sp: [0.08, 0.2, 0.02], hd: [0.08 + 0.15 * e * (0.5 + 0.5 * cos(Math.PI * b)), -0.28, 0.07], L: [0.58, 0.62, 0.95, -0.5, -0.3], R: [0.36 + 0.05 * cos(TAU * b), 0.08, 1.2, 0.5, -0.2], ldx: 0.18, rdx: 0.16 }),
  drums: (b, e) => { const hh = pw(cos(TAU * b), 8), sn = pw(mx(0, cos(Math.PI * (b - 1))), 10), kk = pw(mx(0, cos(Math.PI * b)), 12);
    return { seat: 0.5, sp: [0.12 + 0.05 * sn * e, 0.06 * sin(Math.PI * b), 0], hd: [0.12 + 0.18 * sn * e, 0, 0], L: [0.62 + 0.4 * (1 - sn) * e, 0.05, 1.15, 0.15, -0.3], R: [0.95 + 0.3 * (1 - hh) * e, 0.0, 1.05, 0.55, -0.3], ldx: 0.12, rdx: 0.12, kick: 0.05 * (1 - kk) }; },
  // the last positions held, the light down to a glow: the hands where they were, still
  'guitar-hold': () => BANDS.guitar(0.25, 0), 'sing-hold': () => BANDS.sing(0.25, 0), 'bass-hold': () => BANDS.bass(0.5, 0), 'drums-hold': () => { const p = BANDS.drums(0.5, 0); p.L = [0.5, 0.05, 1.0, 0.1, -0.3]; p.R = [0.5, 0.05, 1.0, 0.1, -0.3]; return p; },
};
export const BAND_MOVES = Object.keys(BANDS);
function bandVec(name, b, e, seat) {
  const p = BANDS[name](b, e), V = new Array(N34).fill(0), drop = p.seat ? 0.845 - 0.11 - (seat ?? p.seat) : (p.drop || 0);
  if (p.seat) { V[0] = 0.4; V[3] = p.ldx; V[4] = 0.42; V[5] = p.kick || 0; V[7] = p.rdx; } else { V[0] = 0.06; V[3] = p.ldx; V[4] = -0.05; V[7] = p.rdx; }
  p.L.forEach((v, i) => V[8 + i] = v); p.R.forEach((v, i) => V[13 + i] = v); p.sp.forEach((v, i) => V[18 + i] = v); p.hd.forEach((v, i) => V[21 + i] = v); V[DROP] = drop; return V;
}
export function library(moves) {
  const L = {};
  for (const [id, m] of Object.entries(moves)) L[id] = Object.assign({}, m, { K: m.keys.map(k => ({ c: k.c, v: F34(k) })), feet: m.seat !== undefined && m.keys[0].legL.dy > 0.35 && m.seat < 0.7 });
  return L;
}
function moveVec(L, id, tIn, speed, seat, beat) {                // → 34 numbers; tIn: seconds into the entry
  if (BANDS[id]) return bandVec(id, beat, speed, seat);
  const m = L[id]; if (!m) return null;
  const K = m.K; let c = Math.max(0, tIn) * 2 * (speed || 1); c = m.loop ? c % m.counts : Math.min(c, m.counts);
  let i = 0; while (i + 1 < K.length && K[i + 1].c <= c) i++;
  const A = K[i], B = K[Math.min(i + 1, K.length - 1)], w = B.c - A.c, f = w > 1e-6 ? sm((c - A.c) / w) : 0, V = A.v.map((v, j) => v + (B.v[j] - v) * f);
  if (m.seat !== undefined && seat !== null && seat !== undefined) { const d = seat - m.seat; V[DROP] -= d; if (m.feet) { V[1] += d; V[5] += d; } if (id === 'ww-lie') { V[1] += d; V[5] += d; } }
  return V;
}
// the walk, in the same channels: a planted foot goes back under her exactly as far as she goes forward
const CYC = 1.3;
function gait(dist, speed) {
  const r = CYC / 4, V = new Array(N34).fill(0), u = ((dist / CYC) % 1 + 1) % 1, k = sm(speed / 0.35);
  const foot = p => p < 0.5 ? [r * (1 - 4 * p), 0, p > 0.36 ? (p - 0.36) * 2.2 : 0] : [r * (4 * (p - 0.5) - 1), 0.075 * sin(Math.PI * (p - 0.5) * 2), 0.3 * (1 - (p - 0.5) * 2) - 0.12 * sm((p - 0.7) / 0.2)];
  const a = foot(u), b = foot((u + 0.5) % 1), sw = cos(TAU * u) * Math.min(1, speed / 1.2);
  V[0] = a[0] * k; V[1] = a[1] * k; V[2] = a[2] * k; V[3] = 0.01; V[4] = b[0] * k; V[5] = b[1] * k; V[6] = b[2] * k; V[7] = 0.01;
  V[8] = -0.34 * sw; V[9] = 0.05; V[10] = 0.26; V[13] = 0.34 * sw; V[14] = 0.05; V[15] = 0.26; V[18] = 0.05; V[19] = 0.07 * sw; V[21] = 0.02; V[25] = -0.07 * sw; V[DROP] = 0.018 + 0.012 * cos(2 * TAU * u); return V;
}
// ---- the evaluation: who is where, doing what, at (scene, t). Pure. → { x, y, z, yaw, on, V (34 channels), move, look, holds … }
export function compile(data, marks) {
  const C = { data, marks, L: library(data.moves), order: data.order, scenes: {}, miss: [] };
  for (const [id, s] of Object.entries(data.scenes)) {
    const o = C.scenes[id] = { id, s, who: {} };
    for (const [w, a] of Object.entries(s.cast)) { const p = compilePath(marks, id, a.path); for (const m of p.miss) C.miss.push(`${id} ${w}: ${m}`); o.who[w] = { path: p, track: a.track }; }
    if (s.dog) { const p = compilePath(marks, id, s.dog.path); for (const m of p.miss) C.miss.push(`${id} dog: ${m}`); o.dog = { path: p, track: s.dog.track }; }
  }
  C.plot = {}; for (const w of Object.keys(COSTUMES.plot)) C.plot[w] = plotOf(C, w);
  return C;
}
// her costumes with the moment each goes on: [item's place in the order, seconds into it (past its end: in the change after it), costume].
// She changes out of sight: a look that starts with an item she is already standing in at its first second went on while she was
// last off, in the item before.
function plotOf(C, w) {
  const O = C.order, on = (j, t) => { const S = C.scenes[O[j]], a = S && S.who[w], p = a && pathAt(a.path, t); return !!(p && p.on); }, L = [];
  for (const [id, k, at] of COSTUMES.plot[w]) {
    let j = O.indexOf(id), t = at || 0;
    if (!at && j > 0 && on(j, 0.01)) { const s = C.data.scenes[O[j - 1]].seconds; if (C.data.changes[O[j - 1]]) { j--; t = s + C.data.changes[O[j]] / 2; } else { let b = s; while (b > 0 && on(j - 1, b)) b -= 0.1; let a = b; while (a > 0 && !on(j - 1, a)) a -= 0.1; if (b > 0) { j--; t = (a + b) / 2; } } }
    L.push([j, t, k]);
  }
  return L;
}
export function beatAt(g, t) { if (!g) return t * 2; let s = { at: g.firstBeat, bpm: g.bpm }, b = 0; for (const c of g.changes || []) { if (c.at > t) break; b += Math.round((c.at - s.at) * s.bpm / 60); s = c; } return b + (t - s.at) * s.bpm / 60; }
export function stateAt(C, id, who, t) {
  const S = C.scenes[id], a = S && S.who[who]; if (!a) return null;
  const p = pathAt(a.path, t); if (!p) return null;
  const T = a.track; let i = -1, lo = 0, hi = T.length - 1; while (lo <= hi) { const m = (lo + hi) >> 1; if (T[m][0] <= t) { i = m; lo = m + 1; } else hi = m - 1; }
  const st = Object.assign(p, { move: i >= 0 ? T[i][1] : 'ww-stand', look: i >= 0 ? T[i][2] || null : null, t }); if (!p.on) return st;
  const beat = beatAt(C.data.beats[id], t), ev = j => moveVec(C.L, T[j][1], t - T[j][0], T[j][3], seatOf(a, T[j][0], p), beat);
  let V = i >= 0 ? ev(i) : moveVec(C.L, 'ww-stand', 0, 1); if (!V) V = moveVec(C.L, 'ww-stand', 0, 1);
  if (i > 0) { const m = C.L[T[i][1]], bin = (m && m.blendIn) || 0.4, k = sm((t - T[i][0]) / bin); if (k < 1) { const W = ev(i - 1); if (W) V = V.map((v, j) => W[j] + (v - W[j]) * k); } }
  if (p.speed > 0.02) {                                          // walking: the legs are the walk's; the arms too, unless she has something in them
    const G = gait(p.dist, p.speed), k = sm(p.speed / 0.4), arms = st.move === 'ww-stand' || /~/.test(st.move) && /^ww-stand/.test(st.move) ? 1 : 0;
    V = V.map((v, j) => { const w = j < 8 || j >= 24 ? k : j < 18 ? k * arms : k * (arms ? 1 : 0.4); return v + (G[j] - v) * w; });
  }
  st.V = V; return st;
}
function seatOf(a, t0, p) { const q = p.seat !== null && p.seat !== undefined ? p.seat : null; if (q !== null) return q; const r = pathAt(a.path, t0 + 0.01); return r ? r.seat : null; }

// ---------------------------------------------------------------- THE JOINTS (channels → the jointed body)
const RJ = { spine: [0.985, -0.002], thigh_L: [0.845, -0.002], shin_L: [0.43, -0.059], foot_L: [0.095, -0.054], thigh_R: [0.845, 0.014], shin_R: [0.44, -0.038], foot_R: [0.1, -0.046] };
const bone = (a, b) => ({ len: Math.hypot(RJ[b][0] - RJ[a][0], RJ[b][1] - RJ[a][1]), rest: Math.atan2(RJ[b][1] - RJ[a][1], RJ[a][0] - RJ[b][0]) });
const LEN = {}; for (const s of ['L', 'R']) { LEN['thigh_' + s] = bone('thigh_' + s, 'shin_' + s); LEN['shin_' + s] = bone('shin_' + s, 'foot_' + s); }
function ik(a, b, dz, dy) { const D = Math.min(Math.max(Math.hypot(dz, dy), Math.abs(a - b) + 1e-4), a + b - 1e-4), phi = Math.atan2(dz, -dy), c = x => cl(x, -1, 1), be = Math.acos(c((a * a + D * D - b * b) / (2 * a * D))), ga = Math.acos(c((a * a + b * b - D * D) / (2 * a * b))); return [phi + be, phi + be - (Math.PI - ga)]; }
export function pose(parts, V, rest) {
  for (const [i, s] of [[0, 'L'], [4, 'R']]) {
    const th = LEN['thigh_' + s], sh = LEN['shin_' + s], hip = RJ['thigh_' + s], an = RJ['foot_' + s], [t1, t2] = ik(th.len, sh.len, an[1] - hip[1] + V[i], an[0] - hip[0] + V[i + 1] + V[DROP]), r1 = t1 - th.rest, r2 = t2 - sh.rest - r1, sx = s === 'L' ? 1 : -1;
    parts['thigh_' + s].rotation.set(-r1, 0, sx * Math.atan2(V[i + 3], th.len + sh.len)); parts['shin_' + s].rotation.set(-r2, 0, 0); if (parts['foot_' + s]) parts['foot_' + s].rotation.set(V[i + 2] + r1 + r2, 0, 0);
  }
  for (const [i, s] of [[8, 'L'], [13, 'R']]) { const sx = s === 'L' ? 1 : -1; parts['upperarm_' + s].rotation.set(-V[i], sx * V[i + 3], sx * V[i + 1]); parts['forearm_' + s].rotation.set(-V[i + 2], 0, 0); parts['hand_' + s].rotation.set(-V[i + 4], 0, 0); }
  parts.spine.rotation.set(V[18], V[19], V[20]); parts.head.rotation.set(V[21], V[22], V[23]); parts.pelvis.rotation.set(V[24], V[25], V[26]); parts.pelvis.position.set(rest.x + V[27], rest.y - V[DROP] + V[31], rest.z + V[29]);
}

// ---------------------------------------------------------------- THE CHECK (pure: the same in the page and in tools/wrong-way-choreo-check.mjs)
// what the script itself puts closer than two people stand: hands on a shoulder, an arm round her, a kiss on the head, the couch, the last picture
const CLOSE = { 'ww-spoken-act1-scene3': [['cal', 'young'], ['lyle', '*']], 'ww-spoken-act1-scene4': [['brett', 'young'], ['lupe', 'young']], 'ww-spoken-act1-scene5': [['walt', 'brett']], 'ww-spoken-act1-scene6': [['lupe', 'young'], ['brett', 'okafor']], 'ww-spoken-act1-scene7': [['lyle', '*']], 'ww-spoken-act1-scene8': [['ray', 'young']],
  'ww-02': [['cal', 'young'], ['lyle', '*']], 'ww-03': [['brett', 'young']], 'ww-05': [['lyle', '*']], 'ww-06': [['ray', 'young']] };
export const NEAR = 0.42, FAST = 2.0, RUN = 3.6, QUICK = 12;
export function check(C, { index, show } = {}) {
  const rows = [], row = (name, list, what, note) => rows.push({ name, pass: !list.length, note: !!note && list.length > 0, what, list });
  const D = C.data, ids = Object.keys(D.scenes), len = id => D.scenes[id].seconds;
  row('format', D.format === FORMAT ? [] : [D.format], `${D.format}: ${ids.length} items, ${Object.keys(D.moves).length} moves`);
  if (show) { const items = show.acts.flatMap(a => a.items); row('items', items.filter(i => !D.scenes[i.id] || Math.abs(len(i.id) - i.seconds) > 0.05).map(i => i.id), `every item of the show file is blocked, to its own length (${items.length})`); }
  row('marks', [...new Set(C.miss)], `every place named is a mark of the set (${ids.reduce((n, id) => n + Object.values(D.scenes[id].cast).reduce((m, a) => m + a.path.length, 0), 0)} places)`);
  const bad = [], seats = [], fast = [], order = [], gone = [], silent = [], close = [], lie = [];
  for (const id of ids) {
    const S = C.scenes[id], s = S.s, W = Object.keys(S.who), step = 0.25, last = {};
    for (const w of W) {
      if (!BY_ID[w]) bad.push(`${id}: nobody called ${w}`);
      const a = S.who[w]; a.track.forEach((e, i) => { if (!C.L[e[1]] && !BANDS[e[1]]) bad.push(`${id} ${w} ${e[0]}: no move ${e[1]}`); if (i && e[0] <= a.track[i - 1][0]) order.push(`${id} ${w}: track out of order at ${e[0]}`); if (e[2] && typeof e[2] === 'string' && !S.who[e[2]] && !place(C.marks, id, e[2])) bad.push(`${id} ${w} ${e[0]}: looks at ${e[2]}?`); });
      a.path.P.forEach((p, i) => { if (i && p.leave < a.path.P[i - 1].arrive - 0.02) order.push(`${id} ${w}: leaves at ${p.leave}, arrives ${a.path.P[i - 1].arrive}`); if (i && p.arrive > len(id) + 0.5) order.push(`${id} ${w}: arrives at ${p.arrive}, after the end`); if (i && p.len > 0.3 && !(p.off && a.path.P[i - 1].off)) { const v = p.len / (p.arrive - p.leave - EASE), run = /^ww-spoken-act1-scene6$|^ww-04$/.test(id); if (v > (run ? RUN : FAST)) fast.push(`${id} ${w} ${p.leave}: ${v.toFixed(2)} m/s to ${p.name}`); } });
    }
    for (let t = 0; t <= len(id); t += step) {
      const at = {}; for (const w of W) { const p = pathAt(S.who[w].path, t); if (p && p.on) at[w] = p; }
      for (const w of W) if (!at[w]) delete last[w];
      for (const w in at) {
        const q = at[w], mv = stateAt(C, id, w, t).move, m = C.L[mv]; if (last[w] && Math.hypot(q.x - last[w].x, q.z - last[w].z) > (RUN + 0.6) * step) order.push(`${id} ${w}: in two places at ${t}`); last[w] = q;
        if (m && q.stop && (m.seat !== undefined) !== (q.seat !== null)) { const k = `${id} ${w}: ${mv} at ${C.scenes[id].who[w].path.P[q.i].name}`; const o = seats.find(x => x.k === k); if (o) o.n++; else seats.push({ k, n: 1, t }); }
      }
      const V = Object.keys(at); for (let i = 0; i < V.length; i++) for (let j = i + 1; j < V.length; j++) {
        const a = at[V[i]], b = at[V[j]]; if (Math.abs(a.y - b.y) > 1.5) continue; const d = Math.hypot(a.x - b.x, a.z - b.z); if (d >= NEAR) continue;
        if ((CLOSE[id] || []).some(([p, q]) => (p === V[i] || p === V[j]) && (q === '*' || q === V[i] || q === V[j]))) continue;
        const k = `${id} ${V[i]} and ${V[j]}`, o = close.find(x => x.k === k && t - x.t1 < 1); if (o) { o.t1 = t; o.d = Math.min(o.d, d); } else close.push({ k, t0: t, t1: t, d });
      }
    }
    const clip = index && index[id.replace('ww-spoken-', '')]; if (clip) {
      if (clip.index.length !== s.lines.length) silent.push(`${id}: ${s.lines.length} cues for ${clip.index.length} lines`);
      clip.index.forEach((l, i) => { const q = s.lines[i]; if (!q || Math.abs(q[0] - l.t) > 0.02) silent.push(`${id} line ${i}: no cue`); const w = WHO[l.who]; if (!w || (id.includes('act2') && l.who === 'LUPE')) return; const p = S.who[w] && pathAt(S.who[w].path, l.t); const off = id.endsWith('act1-scene1') && w === 'lyle' && i < 30; if (!off && !(p && p.on)) gone.push(`${id} line ${i} (${l.t} s): ${l.who} is not on`); });
    }
  }
  row('names', bad, 'every body, move and look exists'); row('order', order, 'every track and path runs forward; nobody is in two places'); row('seats', seats.filter(x => x.n > 7).map(x => `${x.k} from ${x.t} s, ${x.n / 4} s`), 'a sitting pose is on a seat, a standing one is not (but the second she takes to rise)');
  row('pace', fast, `nobody walks faster than ${FAST} m/s (Scene 6 and its song: a run, ${RUN})`); row('room', close.map(x => `${x.k}: ${x.d.toFixed(2)} m, ${x.t0}–${x.t1} s`), `no two bodies within ${NEAR} m, but where the script says so`);
  row('lines', silent, `every spoken line has its cue (${index ? Object.values(index).reduce((n, c) => n + c.index.length, 0) : '?'})`); row('there', gone, 'everyone is on before they speak (off-stage lines excepted: Lyle on the porch; the answering machine)');
  // hands: a prop is in one pair of hands at a time, and its carrier is there
  const hands = []; for (const id of ids) { const by = {}; for (const h of D.scenes[id].holds) { (by[h[0]] = by[h[0]] || []).push(h); if (h[3] <= h[2]) hands.push(`${id} ${h[0]}: ${h[1]} ${h[2]}–${h[3]}`); if (!D.scenes[id].cast[h[1]]) hands.push(`${id} ${h[0]}: ${h[1]} is not in it`); }
    for (const [p, L] of Object.entries(by)) { L.sort((a, b) => a[2] - b[2]); L.forEach((h, i) => { const n = L[i + 1]; if (n && n[2] < h[3] - 0.01) hands.push(`${id} ${p}: ${h[1]} and ${n[1]} both from ${n[2]}`); if (n && n[1] !== h[1] && n[2] - h[3] < 1) { const a = pathAt(C.scenes[id].who[h[1]].path, n[2]), b = pathAt(C.scenes[id].who[n[1]].path, n[2]), d = Math.hypot(a.x - b.x, a.z - b.z); if (d > 1.35 && p !== 'taco-bag') hands.push(`${id} ${p}: ${h[1]} → ${n[1]} at ${n[2]}, ${d.toFixed(2)} m apart`); } }); }
    for (const [p, m, a, b] of D.scenes[id].rests) { if (!place(C.marks, id, m)) hands.push(`${id} ${p}: no mark ${m}`); if ((by[p] || []).some(h => h[2] < b - 0.05 && h[3] > a + 0.05)) hands.push(`${id} ${p}: put down and in a hand at once (${a}–${b})`); } }
  row('hands', hands, 'every hand-off has a giver and a taker within reach; nothing is in two hands, or down and held');
  // costumes: known, and changed out of sight (her own fleece, cardigan and LUPE's coat excepted); the time each change has
  const cos = [], quick = [], inView = [], ORD = D.order;
  for (const c of CAST) {
    const L = COSTUMES.plot[c.id] || []; if (!L.length) cos.push(`${c.id}: no costume`); for (const [f, k] of L) { if (!COSTUMES.costumes[k]) cos.push(`${c.id}: no costume ${k}`); if (!D.scenes[f]) cos.push(`${c.id}: from ${f}?`); }
    for (let i = 1; i < L.length; i++) { const [I, at, k] = C.plot[c.id][i], id = ORD[I], chg = at > len(id); if (at && !chg) { const p = C.scenes[id].who[c.id] && pathAt(C.scenes[id].who[c.id].path, at); if (p && p.on && c.id !== 'older' && !(c.id === 'lupe' && k === 'lupe-party-bare')) inView.push(`${c.id} into ${k}: ${id} ${at} s`); }
      if (c.id === 'older' || k === 'lupe-party-bare') continue;
      // the seconds out of sight round the change: back to where she was last seen, on to where she is next seen
      let t = 0; const seen = (j, s) => { const x = C.scenes[ORD[j]].who[c.id]; const p = x && pathAt(x.path, s); return !!(p && p.on); }, gap = j => D.changes[ORD[j]] || (ORD[j] === 'ww-spoken-act1-scene9' ? 900 : 0);
      const back = (j, s) => { for (; s >= 0; s -= 0.25) { if (seen(j, s)) return; t += 0.25; } if (j > 0 && t < 120) { t += gap(j - 1); back(j - 1, len(ORD[j - 1])); } }, on = (j, s) => { for (; s <= len(ORD[j]); s += 0.25) { if (seen(j, s)) return; t += 0.25; } if (j + 1 < ORD.length && t < 240) { t += gap(j); on(j + 1, 0); } };
      if (chg) { t += gap(I); back(I, len(id)); on(I + 1, 0); t -= 14; } else { back(I, at); t = Math.max(0, t - 0.25); on(I, at); }           // (walking off, and on, in the change)
      if (t < 45) quick.push([t, `${c.id} into ${k} (${id}${chg ? ', the change after it' : ' ' + at.toFixed(0) + ' s'}): ${t.toFixed(0)} s`]); }
  }
  row('costumes', cos, `${Object.keys(COSTUMES.costumes).length} costumes, all known`); row('changes', inView, 'every change is made out of sight (but Older Annie\'s fleece and cardigan, and Lupe\'s coat)');
  quick.sort((a, b) => a[0] - b[0]); row('quick changes', quick.filter(q => q[0] < QUICK).map(q => q[1]), `under ${QUICK} s: only with one costume worn under the other, and two dressers`, true); row('quick, possible', quick.filter(q => q[0] >= QUICK).map(q => q[1]), `${QUICK} to 45 s: a dresser standing by`, true);
  return { pass: rows.every(r => r.pass || r.note), rows };
}
