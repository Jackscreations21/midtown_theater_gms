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
    'annie-court': me('young', { label: 'A plain borrowed court dress to below the knee, a cardigan, flats', coat: '#8d8a80', facing: '#827f76', tails: 'none', vest: '#33405c', shirt: '#33405c', skirt: '#33405c', skirtHem: 0.4, skirtFull: 0.2, stockings: '#2b3040', shoes: '#1c1a1a', hairdo: 'bun' }),
    'annie-polo': me('young', { label: 'A work polo and jeans', bodice: '#2f6b4f', shirt: '#2f6b4f', sleeves: 'elbow', neck: 'high', breeches: '#4c6283', shoes: '#d6d0c2', extras: ['ponytail'] }),
    'annie-waitress': me('young', { label: 'A diner waitress\'s uniform to the knee, an apron, flat shoes', bodice: '#a9c7c4', shirt: '#f1ece0', sleeves: 'elbow', neck: 'high', skirt: '#a9c7c4', skirtHem: 0.45, skirtFull: 0.2, stockings: '#e9e4d8', apron: '#f1ece0', extras: ['apron'], shoes: '#efebe2', hairdo: 'bun' }),
    'annie-summer': me('young', { label: 'A plain cotton summer dress to below the knee, bare feet', bodice: '#d9c58e', shirt: '#d9c58e', sleeves: 'elbow', neck: 'high', skirt: '#d9c58e', skirtHem: 0.38, skirtFull: 0.22, stockings: '#d2bd84', shoes: SKIN.young, hairdo: 'loose' }),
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
    // the deck crew: blacks, soft shoes, work gloves; nobody the audience is meant to look at
    'crew-a': { label: 'Deck crew: blacks, a cap', skin: '#c99a78', hair: '#2a211b', shirt: '#25272e', breeches: '#20222a', shoes: '#0d0d0e', gloves: '#2a2622', extras: ['cap'], hat: '#1d1f26' },
    'crew-b': { label: 'Deck crew: blacks, hair tied back', skin: '#dcae8c', hair: '#5a3a24', shirt: '#2a2a32', breeches: '#1f2027', shoes: '#0d0d0e', gloves: '#1c1a1a', extras: ['ponytail'] },
    'crew-c': { label: 'Deck crew: blacks, a beanie', skin: '#6b4530', hair: '#120e0c', shirt: '#22242b', breeches: '#23252d', shoes: '#0d0d0e', gloves: '#2a2622', extras: ['beanie'], hat: '#1b1c22' },
    'crew-d': { label: 'Deck crew: blacks, short sleeves', skin: '#b07a54', hair: '#17120f', bodice: '#282a32', shirt: '#282a32', sleeves: 'elbow', neck: 'high', breeches: '#1d1f26', shoes: '#0d0d0e', gloves: '#1c1a1a' },
    'crew-e': { label: 'Deck crew: blacks, a beard', skin: '#d9a98a', hair: '#6d5236', shirt: '#25272e', breeches: '#25252c', shoes: '#0d0d0e', gloves: '#2a2622', extras: ['beard'] },
    'crew-f': { label: 'Deck crew: blacks, hair up', skin: '#8a5c40', hair: '#1c1310', shirt: '#212329', breeches: '#22242b', shoes: '#0d0d0e', gloves: '#1c1a1a', hairdo: 'bun' },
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
// THE CREW (crew.js): who can be on, their looks and builds
export const CREW = { max: 24, look: i => 'crew-' + 'abcdef'[i % 6], body: i => [{ form: 1, build: [1.02, 1.03], heavy: 0.1 }, { form: 0, build: [1.0, 0.99], heavy: 0 }, { form: 1, build: [1.05, 1.0], heavy: 0.3 }, { form: 0.9, build: [0.97, 1.02], heavy: -0.2 }, { form: 1, build: [1.08, 1.05], heavy: 0.35 }, { form: 0, build: [0.98, 1.0], heavy: 0.05 }][i % 6] };
// the plot as the page's own costume file has it ({ from, at?, costume })
// ids carry 'ww-', so they can lie in the same table as another show's
export function costumesJSON() { return Object.assign({}, COSTUMES, { costumes: Object.fromEntries(Object.entries(COSTUMES.costumes).map(([k, v]) => ['ww-' + k, v])), plot: Object.fromEntries([...Object.entries(COSTUMES.plot), ...Array.from({ length: CREW.max }, (_, i) => ['crew-' + (i + 1), [[S(1), CREW.look(i)]]])].map(([k, L]) => [k, L.map(([from, costume, at]) => Object.assign({ from, costume: 'ww-' + costume }, at ? { at } : {}))])) }); }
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
  if (ref && ref.x !== undefined) return ref;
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
/* A TIMED WAY (the changes: assets/wrong-way-crew.json, found in space and time by tools/wrong-way/crew-plan.mjs): legs of
   { pts: [[t, x, z, y?, facing?]…], off0, off1 (out of sight before it, after it), ry0, ry1, seat0, seat1 }, walked at the times given. */
export function compileTimed(legs) {
  for (const l of legs) { const p = l.pts; l.d = [0]; l.w = []; for (let i = 1; i < p.length; i++) { const e = Math.hypot(p[i][1] - p[i - 1][1], p[i][2] - p[i - 1][2]); l.d.push(l.d[i - 1] + e); l.w.push(e > 0.02 ? Math.atan2(p[i][1] - p[i - 1][1], p[i][2] - p[i - 1][2]) : null); } let k = l.w.find(v => v !== null) ?? l.ry0 ?? 0; for (let i = 0; i < l.w.length; i++) k = l.w[i] = l.w[i] ?? k; }
  return { timed: legs, P: [] };
}
const onLeg = (l, t, f) => { const p = l.pts, n = p.length - 1; if (t <= p[0][0]) return f(0, 0); if (t >= p[n][0]) return f(Math.max(0, n - 1), 1); let a = 0, b = n; while (b - a > 1) { const m = (a + b) >> 1; if (p[m][0] <= t) a = m; else b = m; } return f(a, (t - p[a][0]) / Math.max(1e-6, p[a + 1][0] - p[a][0])); };
const legXZ = (l, t) => onLeg(l, t, (i, u) => { const a = l.pts[i], b = l.pts[i + 1] || a; return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u, (a[3] || 0) + ((b[3] || 0) - (a[3] || 0)) * u, l.d[i] + ((l.d[i + 1] ?? l.d[i]) - l.d[i]) * u]; });
export function timedAt(T, t) {
  const L = T.timed; let i = 0; while (i + 1 < L.length && L[i + 1].pts[0][0] <= t) i++; const l = L[i], p = l.pts, n = p.length - 1, t0 = p[0][0], t1 = p[n][0], still = (q, y, ry, on, seat) => ({ x: q[1], z: q[2], y, yaw: ry, on, speed: 0, dist: q === p[0] ? 0 : l.d[n], seat: seat ?? null, stop: true, i });
  if (t <= t0) return still(p[0], p[0][3] || 0, l.ry0 ?? l.w[0], !l.off0, l.seat0); if (t >= t1) return still(p[n], p[n][3] || 0, l.ry1 ?? l.w[n - 1], !l.off1, l.seat1);
  const h = 0.22, A = legXZ(l, Math.max(t0, t - h)), B = legXZ(l, t), D = legXZ(l, Math.min(t1, t + h)), a = 0.25, sp = (legXZ(l, Math.min(t1, t + 0.12))[3] - legXZ(l, Math.max(t0, t - 0.12))[3]) / 0.24;   // (corners rounded, starts and stops eased)
  let yaw = onLeg(l, t, (k, u) => { const w = l.w[k], d = p[k + 1][0] - p[k][0], s = u * d, H = 0.32; return s < H && k > 0 ? lerpA(l.w[k - 1], w, 0.5 + 0.5 * sm(s / H)) : d - s < H && k + 1 < l.w.length ? lerpA(w, l.w[k + 1], 0.5 - 0.5 * sm((d - s) / H)) : w; });
  if (l.ry0 !== undefined) yaw = lerpA(l.ry0, yaw, sm((t - t0) / TURN)); if (l.ry1 !== undefined) yaw = lerpA(yaw, l.ry1, sm((t - t1 + 0.65) / 0.65));
  return { x: B[0] * (1 - 2 * a) + (A[0] + D[0]) * a, z: B[1] * (1 - 2 * a) + (A[1] + D[1]) * a, y: B[2], yaw, on: true, speed: sp, dist: B[3], seat: null, stop: false, i };
}
function warp(t, D) { const a = Math.min(EASE, D / 2), v = 1 / (D - a); if (t <= 0) return [0, 0]; if (t >= D) return [1, 0]; if (t < a) return [v * t * t / (2 * a), v * t / a]; if (t > D - a) return [1 - v * (D - t) * (D - t) / (2 * a), v * (D - t) / a]; return [v * (t - a / 2), v]; }
export function pathAt(C, t) {
  if (C.timed) return timedAt(C, t); const P = C.P; if (!P.length) return null;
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
export function moveVec(L, id, tIn, speed, seat, beat) {                // → 34 numbers; tIn: seconds into the entry
  if (BANDS[id]) return bandVec(id, beat, speed ?? 1, seat);
  const m = L[id]; if (!m) return null;
  const K = m.K; let c = Math.max(0, tIn) * 2 * (speed || 1); c = m.loop ? c % m.counts : Math.min(c, m.counts);
  let i = 0; while (i + 1 < K.length && K[i + 1].c <= c) i++;
  const A = K[i], B = K[Math.min(i + 1, K.length - 1)], w = B.c - A.c, f = w > 1e-6 ? sm((c - A.c) / w) : 0, V = A.v.map((v, j) => v + (B.v[j] - v) * f);
  if (m.seat !== undefined && seat !== null && seat !== undefined) { const d = seat - m.seat; V[DROP] -= d; if (m.feet) { V[1] += d; V[5] += d; } if (id === 'ww-lie') { V[1] += d; V[5] += d; } }
  return V;
}
// the walk, in the same channels: a planted foot goes back under her exactly as far as she goes forward
const CYC = 1.3;
export function gait(dist, speed) {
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
  const st = Object.assign(p, { move: i >= 0 ? T[i][1] : 'ww-stand', look: i >= 0 ? T[i][2] || null : null, look0: i > 0 ? T[i - 1][2] || null : null, lookK: i >= 0 ? sm((t - T[i][0]) / 0.4) : 1, t }); if (!p.on) return st;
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
  const rows = [], row = (name, list, what, note) => rows.push({ name, pass: !list.length || !!note, note: !!note && list.length > 0, what, list });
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

// ---------------------------------------------------------------- THE CHANGES (Act One: in low blue light, the scene before's people off, the next one's on)
const SIDE = r => ({ x: r < 0 ? -9.9 : 9.9, y: 0, floor: 0, z: 0.95, ry: r < 0 ? 1.571 : -1.571, seat: null, kind: 'enter', name: r < 0 ? 'enter-left' : 'enter-right' });
function changeOf(C, id) {
  const S = C.scenes[id]; if (S.change !== undefined) return S.change; const dur = C.data.changes[id], next = C.order[C.order.indexOf(id) + 1]; if (!dur) return (S.change = null);
  const N = C.scenes[next], end = S.s.seconds, walks = C.walks && C.walks[id] && Math.abs(C.walks[id].dur - dur) < 0.01 ? C.walks[id].cast : null, out = { dur, who: {} }, all = new Set([...Object.keys(S.who), ...Object.keys(N.who)]); let i = 0, j = 0;
  for (const w of all) {
    const a = S.who[w] && pathAt(S.who[w].path, end), z = N.who[w] && pathAt(N.who[w].path, 0), rows = [], track = [], P = C.marks, pt = q => ({ x: q.x, y: q.y, floor: q.y, z: q.z, ry: q.yaw, seat: q.seat, kind: 'x', name: 'there' });
    if (walks && walks[w] && !!walks[w].off === !!(a && a.on) && !!walks[w].on === !!(z && z.on)) {    // (the ways found round the moving wagons and the crew)
      const legs = [], q = walks[w]; if (q.off) { const T = S.who[w].track, go = q.off[0][0]; legs.push({ pts: q.off, off1: 1, ry0: a.yaw, seat0: a.seat }); track.push([0, T[T.length - 1][1]], [Math.max(0.05, go - 0.7), 'ww-stand']); }
      if (q.on) { const T = N.who[w].track, by = q.on[q.on.length - 1][0]; legs.push({ pts: q.on, off0: 1, ry1: z.yaw, seat1: z.seat }); if (!track.length) track.push([0, 'ww-stand']); track.push([by - 0.3, T[0][1]]); }
      out.who[w] = { path: compileTimed(legs), track }; continue;
    }
    let t = 0;
    if (a && a.on) { const T = S.who[w].track, from = pt(a), side = SIDE(a.x), go = 1.2 + 0.7 * i++, d = Math.hypot(from.x - side.x, from.z - side.z); rows.push([null, 0, from]); track.push([0, T[T.length - 1][1]], [go - 0.7, 'ww-stand']); rows.push([go, t = go + d / 1.35 + 0.5, side, { off: 1 }]); }
    if (z && z.on) { const T = N.who[w].track, to = pt(z), side = SIDE(z.x), d = Math.hypot(to.x - side.x, to.z - side.z), at = dur - 1.6 - 0.8 * j++, go = Math.max(t + 0.3, at - d / 1.3 - 0.5); if (!rows.length) rows.push([null, 0, side, { off: 1 }]); else rows.push([go - 0.2, go - 0.1, side, { off: 1 }]); rows.push([go, at, to]); if (!track.length) track.push([0, 'ww-stand']); track.push([at - 0.3, T[0][1]]); }
    if (rows.length) out.who[w] = { path: compilePath(P, id, rows), track };
  }
  return (S.change = out);
}
// who is where at (id, t), a change included → { who: state }
export function everyone(C, id, t) {
  const S = C.scenes[id], o = {}; if (!S) return o; const X = t > S.s.seconds + 1e-6 && C.data.changes[id] ? changeOf(C, id) : null, X2 = X ? { scenes: { [id]: X }, L: C.L, data: { beats: {} } } : C, tt = X ? Math.min(t - S.s.seconds, X.dur) : Math.min(t, S.s.seconds);
  for (const w of Object.keys((X || S).who)) { const s = stateAt(X2, id, w, tt); if (s) o[w] = s; }
  return o;
}

// ---------------------------------------------------------------- DOMINO: a life-size dalmatian on two rods. Her pose is six numbers worked out from what she is doing and the time.
const DOG = {   // h: the trunk's height; p: its pitch (+ the front down); r: a roll; hp / hy: the head's pitch and turn; hh: the head lifted; f / b: the fore and hind legs swung forward; tail
  stand: { h: 0.5, p: 0, hp: 0, hh: 0.02, f: 0, b: 0, tail: 0.4 }, sleep: { h: 0.17, p: 0.02, hp: 0.35, hh: -0.13, f: -1.45, b: 1.35, tail: -0.5 }, watch: { h: 0.17, p: 0, hp: 0, hh: 0.03, f: -1.45, b: 1.35, tail: -0.4 }, lie: { h: 0.17, p: 0, r: 0.12, hp: 0.25, hh: -0.09, f: -1.4, b: 1.3, tail: -0.3 },
  sit: { h: 0.38, p: -0.62, hp: 0.35, hh: 0.03, f: 0.55, b: -0.9, tail: 0.1 }, nose: { h: 0.5, p: 0.1, hp: 0.75, hh: -0.13, f: 0, b: 0, tail: 0.8 }, headonknee: { h: 0.5, p: 0.03, hp: 0.25, hh: -0.03, f: 0, b: 0, tail: 0.0 }, bow: { h: 0.4, p: 0.42, hp: -0.25, hh: 0, f: -0.85, b: 0, tail: 1.0 },
};
Object.assign(DOG, { wake: { ...DOG.stand, hp: -0.1 }, shake: DOG.stand, walk: DOG.stand, follow: { ...DOG.stand, p: -0.12, hp: -0.45, hh: 0.06, tail: 1 }, beg: { ...DOG.sit, hp: 0.05, hh: 0.06, tail: 0.6 }, eat: { ...DOG.nose, h: 0.49 }, uneasy: { ...DOG.stand, hp: 0.15, hh: -0.03, tail: -0.7 }, thump: { ...DOG.lie } });
export function dogAt(C, id, t, everybody) {
  const S = C.scenes[id], L = everybody.lyle; if (!L || !L.on) return null; const d = S && S.dog, inCh = S && t > S.s.seconds; const carried = { x: L.x + 0.55 * Math.sin(L.yaw), z: L.z + 0.55 * Math.cos(L.yaw), y: L.y, yaw: L.yaw, act: 'stand', v: { ...DOG.stand, h: 0.62 } };
  const look = costumeAt(C, 'lyle', id, t); if (look !== 'puppeteer' && !(d && id === 'curtain-call')) return null; if (!d || inCh) return id === 'curtain-call' || d || C.scenes[C.order[C.order.indexOf(id) + 1]]?.dog ? carried : null;
  const p = pathAt(d.path, t), T = d.track; let i = 0; while (i + 1 < T.length && T[i + 1][0] <= t) i++; const act = T[i][1], a = DOG[act] || DOG.stand, b = i ? DOG[T[i - 1][1]] || DOG.stand : a, k = i ? sm((t - T[i][0]) / 0.8) : 1, v = {}; for (const c of ['h', 'p', 'r', 'hp', 'hh', 'f', 'b', 'tail']) v[c] = (b[c] || 0) + ((a[c] || 0) - (b[c] || 0)) * k;
  if (Math.hypot(p.x - L.x, p.z - L.z) > 2.2) return carried;
  const u = t - T[i][0]; v.y = p.seat ?? 0; v.hy = 0;
  if (act === 'shake') { const e = Math.max(0, 1 - u / 1.1); v.r = 0.35 * e * sin(u * 34); v.hy = 0.5 * e * sin(u * 34 + 1); } if (act === 'walk' && p.speed > 0) { v.f1 = 0.45 * sin(p.dist * 11); v.h += 0.012 * sin(p.dist * 22); }
  if (act === 'thump') v.wag = u < 0.5 ? sin(Math.PI * u * 2) : 0; else if (v.tail > 0.3) v.wag = 0.5 * sin(t * 9); if (act === 'sleep' || act === 'lie' || act === 'watch') v.h += 0.006 * sin(t * 1.5); if (act === 'eat') v.hp += 0.12 * sin(t * 7); if (act === 'uneasy') v.hy = 0.3 * sin(t * 1.3); if (act === 'watch') v.hy = 0.15 * sin(t * 0.5);
  return { x: p.x, y: p.y, z: p.z, yaw: p.yaw, act, v, old: /scene7|ww-05/.test(id) };
}
export function makeDog(THREE) {
  const g = new THREE.Group(); g.name = 'Domino'; const bag = [], keep = o => { bag.push(o); return o; }; let map = null;
  if (typeof document !== 'undefined') { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#efece4'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#1b1a1c'; for (let i = 0; i < 74; i++) { const a = (i * 0.618034) % 1, b = (i * 0.754878) % 1, r = 5 + 8 * ((i * 0.37) % 1); for (const [ox, oy] of [[0, 0], [256, 0], [-256, 0]]) { x.beginPath(); x.ellipse(a * 256 + ox, b * 256 + oy, r, r * (0.7 + 0.5 * ((i * 0.21) % 1)), i, 0, 7); x.fill(); } } map = keep(new THREE.CanvasTexture(c)); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; }
  const M = (color, m) => keep(new THREE.MeshStandardMaterial({ color, roughness: 0.75, map: m || null })), coat = M(0xffffff, map), dark = M(0x1b1a1c), grey = M(0xb9b6b0), white = M(0xefece4), steel = M(0x2a2c30), wood = M(0x7a5a38);
  const spot = g => { g.computeBoundingBox(); const P = g.attributes.position, U = g.attributes.uv, r = g.boundingBox.max.x / 0.42, n = Math.max(1, Math.round(r * TAU * 2)) / 2 / TAU; for (let i = 0; i < P.count; i++) U.setXY(i, Math.atan2(P.getX(i), P.getZ(i)) * n + r, P.getY(i) / 0.42 + 0.37); return g; }, add = (p, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(keep(m === coat ? spot(geo) : geo), m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); p.add(o); return o; }, grp = (p, x, y, z) => { const o = new THREE.Group(); o.position.set(x, y, z); p.add(o); return o; }, cap = (r, l) => new THREE.CapsuleGeometry(r, l, 6, 14);
  const trunk = grp(g, 0, 0.5, 0), chest = new THREE.SphereGeometry(0.135, 22, 16); add(trunk, chest, coat, 0, 0, 0.17).scale.set(0.86, 1.08, 1.25); add(trunk, cap(0.105, 0.3), coat, 0, 0.015, -0.05, Math.PI / 2); add(trunk, new THREE.SphereGeometry(0.115, 20, 14), coat, 0, 0.0, -0.24).scale.set(0.88, 1, 1.15);
  const neck = grp(trunk, 0, 0.07, 0.29); add(neck, cap(0.062, 0.15), coat, 0, 0.08, 0.045, 0.5); const collar = add(neck, new THREE.TorusGeometry(0.068, 0.011, 8, 22), M(0x8a1f24), 0, 0.07, 0.04, Math.PI / 2 + 0.5); add(collar, new THREE.CylinderGeometry(0.016, 0.016, 0.004, 14), M(0xc8a85a), 0, 0.085, 0, 0, 0, 0);
  const head = grp(neck, 0, 0.2, 0.1); add(head, new THREE.SphereGeometry(0.085, 20, 16), coat).scale.set(0.86, 0.92, 1.05); add(head, cap(0.04, 0.085), white, 0, -0.022, 0.105, Math.PI / 2 + 0.08); const muz = add(head, new THREE.SphereGeometry(0.043, 14, 10), grey, 0, -0.024, 0.13); muz.scale.set(1.04, 1.0, 1.35); add(head, new THREE.SphereGeometry(0.019, 12, 10), dark, 0, -0.008, 0.19);
  for (const s of [1, -1]) { add(head, new THREE.SphereGeometry(0.0105, 10, 8), dark, s * 0.034, 0.02, 0.078); add(head, new THREE.SphereGeometry(0.05, 14, 10), dark, s * 0.077, 0.0, -0.012, 0.2, 0, s * 0.25).scale.set(0.28, 1.25, 0.8); }
  const legs = {}; for (const [n, x, z] of [['fl', 0.072, 0.21], ['fr', -0.072, 0.21], ['bl', 0.078, -0.26], ['br', -0.078, -0.26]]) { const hip = grp(trunk, x, -0.04, z), up = grp(hip, 0, 0, 0); add(up, cap(n[0] === 'b' ? 0.05 : 0.037, 0.15), coat, 0, -0.1, 0); const lo = grp(up, 0, -0.22, 0); add(lo, cap(0.024, 0.16), coat, 0, -0.1, 0); add(lo, new THREE.SphereGeometry(0.032, 12, 8), white, 0, -0.215, 0.014).scale.set(0.9, 0.62, 1.3); legs[n] = { hip, up, lo }; }
  const tail = grp(trunk, 0, 0.06, -0.35); add(tail, new THREE.ConeGeometry(0.021, 0.36, 10), coat, 0, 0.17, 0);
  // the rods, in view, as the script has it: one to the head, one to the back, a wooden grip on each
  const rods = [[neck, 0, 0.24, 0.02, -0.75, 0.42], [trunk, 0, 0.1, -0.12, -0.6, 0.42]].map(([p, x, y, z, a, l]) => { const r = grp(p, x, y, z); r.rotation.x = a; add(r, new THREE.CylinderGeometry(0.0055, 0.0055, l, 8), steel, 0, l / 2, 0); add(r, new THREE.CylinderGeometry(0.014, 0.014, 0.11, 10), wood, 0, l, 0); return r; });
  g.userData = { rig: true, prop: 'domino', rods };
  const rq = new THREE.Quaternion(), rv = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  // the rods run up to his two hands, wherever they are (0.2 to 0.75 m)
  return { group: g, toHands(L, R) { g.updateWorldMatrix(true, true); [[rods[0], L], [rods[1], R]].forEach(([r, h]) => { h.getWorldPosition(rv); r.parent.worldToLocal(rv).sub(r.position); const l = Math.min(0.75, Math.max(0.2, rv.length())); r.quaternion.copy(rq.setFromUnitVectors(UP, rv.normalize())); r.scale.y = l / 0.42; }); },
  pose(q) {
    const v = q.v; g.position.set(q.x, q.y + (v.y || 0), q.z); g.rotation.y = q.yaw; muz.material = q.old ? grey : white; trunk.position.y = v.h; trunk.rotation.set(v.p, 0, v.r || 0); neck.position.y = 0.07 + (v.hh || 0) * 0.6; neck.rotation.set(-v.p * 0.7, (v.hy || 0) * 0.4, 0); head.rotation.set(v.hp, v.hy || 0, 0);
    const reach = Math.max(0.05, v.h - 0.035 + 0.0), f1 = v.f1 || 0; for (const [n, L] of Object.entries(legs)) { const fore = n[0] === 'f', sw = (n === 'fl' || n === 'br' ? 1 : -1) * f1, a = (fore ? v.f : v.b) + sw - v.p, up = Math.min(1, reach / 0.46); L.up.rotation.x = a; const fold = Math.abs(fore ? v.f : v.b) > 1 ? (fore ? 0.1 : -2.4) : (1 - up) * (fore ? 0.6 : -1.6); L.lo.rotation.x = fold * (fore ? -1 : -1); }
    tail.rotation.set(-1.9 + 1.1 * Math.max(-0.6, v.tail) + (q.act === 'thump' ? 0.5 * (v.wag || 0) : 0), 0, q.act === 'thump' ? 0 : 0.5 * (v.wag || 0));
  }, dispose() { bag.forEach(o => o.dispose()); g.removeFromParent(); } };
}

// ---------------------------------------------------------------- THE HAND PROPS (small: the furniture is the sets'). [shape, colour, metres …]
const P_ = { cereal: ['box', '#c7772e', 0.17, 0.27, 0.055], slip: ['box', '#eae3c8', 0.14, 0.004, 0.1], 'gas-bill': ['box', '#f1eee4', 0.2, 0.003, 0.26], skateboard: ['board', '#7a4a28', 0.2, 0.03, 0.74], money: ['box', '#7f9a72', 0.07, 0.012, 0.045], backpack: ['pack', '#3b5a86'], sneakers: ['shoes', '#d8d2c4'], twenty: ['box', '#86a07a', 0.156, 0.002, 0.066], card: ['box', '#f3f0e6', 0.09, 0.002, 0.05], toothpick: ['rod', '#d9bd8a', 0.0016, 0.06], cigarette: ['rod', '#f2efe8', 0.004, 0.07],
  'cal-guitar': ['guitar', '#b5793e'], 'band-gtr': ['guitar', '#24303c'], 'band-bs': ['bass', '#5b2a22'], sticks: ['sticks', '#d8b98a'], sack: ['bag', '#b08a5a', 0.2, 0.3, 0.13], notice: ['box', '#f4f0e2', 0.21, 0.002, 0.28], 'taco-bag': ['bag', '#a87c4a', 0.17, 0.22, 0.11], 'bass-case': ['case', '#22242a'], beer: ['glass', '#c98f2e', 0.032, 0.17], 'glass-lupe': ['glass', '#d98a8a', 0.034, 0.12], 'glass-annie': ['glass', '#d9b46a', 0.034, 0.12], 'bar-towel': ['box', '#e6e2d6', 0.2, 0.012, 0.16], receiver: ['phone', '#1d1d20'], 'payphone-receiver': ['phone', '#1d1d20'],
  verdict: ['box', '#f4f1e8', 0.11, 0.004, 0.2], files: ['box', '#c9a86a', 0.24, 0.03, 0.31], briefcase: ['brief', '#4a2f1e'], gavel: ['hammer', '#5a3420'], hammer: ['hammer', '#8f949a'], 'nail-can': ['glass', '#8c2f2a', 0.065, 0.16], 'grocery-bag': ['bag', '#b48c5a', 0.28, 0.38, 0.17], nail: ['rod', '#9a9ea4', 0.0025, 0.075], 'stereo-box': ['box', '#a5784a', 0.42, 0.36, 0.36], 'shoe-cart': ['cart', '#9aa0a6'], 'car-stereo': ['box', '#1c1d20', 0.18, 0.055, 0.16], 'small-tv': ['tv', '#26272b'],
  'waitress-bag': ['bag', '#6b3a34', 0.3, 0.24, 0.12], shoebox: ['box', '#8a7a5a', 0.33, 0.13, 0.2], change: ['box', '#b9a26a', 0.05, 0.008, 0.05], list: ['box', '#e9dfc6', 0.11, 0.002, 0.22], keys: ['keys', '#b9bcc0'], oranges: ['oranges', '#e07a1e'], 'tiny-key': ['keys', '#c8ccd0'], padlock: ['lock', '#b08d3a'], rod: ['fishrod', '#3b2a1c'], bucket: ['bucket', '#d8d8d2'], collar: ['ring', '#8a1f24'], bag: ['bag', '#4c5a4a', 0.34, 0.3, 0.14], remote: ['box', '#1b1c1f', 0.05, 0.02, 0.17], fleece: ['bag', '#80848a', 0.38, 0.55, 0.1], cardigan: ['bag', '#9a6f63', 0.34, 0.1, 0.26] };
const SETS_OWN = new Set(['plywood']), NOT_AT_REST = new Set(['padlock', 'small-tv', 'notice']);       // drawn by the sets themselves, always, or when nobody has it
export const PROPS = P_;
export function makeProp(THREE, id, bag = []) {
  const s = P_[id]; if (!s) return null; const [k, col, a, b, c] = s, g = new THREE.Group(), keep = o => { bag.push(o); return o; }, M = (h, o = {}) => keep(new THREE.MeshStandardMaterial(Object.assign({ color: h, roughness: 0.7 }, o))), m = M(col), add = (geo, mt = m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(keep(geo), mt); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o; }, box = (x, y, z) => new THREE.BoxGeometry(x, y, z), cyl = (r1, r2, h, n = 18) => new THREE.CylinderGeometry(r1, r2, h, n);
  g.name = 'prop: ' + id;
  if (k === 'box') add(box(a, b, c)); else if (k === 'rod') add(cyl(a, a, b, 8)); else if (k === 'glass') { add(cyl(a, a * 0.86, b, 20), M(col, { transparent: true, opacity: 0.75, roughness: 0.15 })); if (id === 'nail-can') g.children[0].material.opacity = 1; }
  else if (k === 'bag') { const q = add(box(a, b, c, 4, 4, 3)); const p = q.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (1 - 0.12 * Math.max(0, p.getY(i) / b)) + 0.006 * Math.sin(i * 7.3), p.getY(i), p.getZ(i) * (1 - 0.3 * Math.max(0, p.getY(i) / b)) + 0.007 * Math.sin(i * 5.1)); q.geometry.computeVertexNormals(); }
  else if (k === 'board') { add(box(a, 0.012, c)); for (const z of [-0.24, 0.24]) for (const x of [-0.07, 0.07]) add(cyl(0.026, 0.026, 0.03, 14), M('#e6d9a8'), x, -0.035, z, 0, 0, Math.PI / 2); }
  else if (k === 'pack') { const q = add(new THREE.CapsuleGeometry(0.13, 0.2, 6, 16)); q.scale.set(1.05, 1, 0.62); add(new THREE.CapsuleGeometry(0.085, 0.07, 5, 14), M('#2c4468'), 0, -0.08, -0.075).scale.set(1.05, 1, 0.5); }
  else if (k === 'shoes') for (const x of [-0.05, 0.05]) { add(new THREE.CapsuleGeometry(0.036, 0.15, 5, 12), m, x, 0, 0, Math.PI / 2); add(box(0.075, 0.016, 0.23), M('#f3f0ea'), x, -0.036, 0); }
  else if (k === 'guitar' || k === 'bass') { const L = k === 'bass' ? 0.68 : 0.54, dk = M('#1f1612'); for (const [x, r] of [[-0.15, 0.185], [0.09, 0.14]]) add(cyl(r, r, k === 'bass' || id === 'band-gtr' ? 0.045 : 0.09, 30), m, x, 0, 0, Math.PI / 2); add(cyl(0.048, 0.048, 0.004, 22), dk, 0.0, 0, 0.047, Math.PI / 2); add(box(L, 0.05, 0.022), dk, 0.2 + L / 2, 0, 0.03); add(box(0.17, 0.075, 0.018), m, 0.29 + L, 0, 0.022); add(box(0.03, 0.12, 0.014), dk, -0.19, 0, 0.05); }
  else if (k === 'case') { add(new THREE.CapsuleGeometry(0.17, 0.34, 6, 18), m, 0, -0.2, 0).scale.z = 0.5; add(new THREE.CapsuleGeometry(0.07, 0.6, 5, 14), m, 0, 0.35, 0).scale.z = 0.7; }
  else if (k === 'phone') { add(new THREE.CapsuleGeometry(0.014, 0.15, 5, 12)); for (const y of [-0.085, 0.085]) add(cyl(0.028, 0.025, 0.03, 16), m, 0, y, 0.016, Math.PI / 2); }
  else if (k === 'brief') { add(box(0.09, 0.3, 0.42), m, 0, -0.17, 0); add(new THREE.TorusGeometry(0.05, 0.009, 8, 16, Math.PI), M('#2a1a10'), 0, -0.02, 0, 0, Math.PI / 2); }
  else if (k === 'hammer') { add(cyl(0.013, 0.015, 0.28, 12), M('#a57a48')); add(cyl(0.021, 0.021, 0.1, 16), m, 0, 0.14, 0, Math.PI / 2); }
  else if (k === 'cart') { for (const y of [0.3, 0.6, 0.9]) for (const [x, z, w, d] of [[0, 0.4, 0.5, 0.012], [0, -0.4, 0.5, 0.012], [0.25, 0, 0.012, 0.8], [-0.25, 0, 0.012, 0.8]]) add(box(w, 0.012, d), m, x, y, z); for (const x of [-0.2, 0.2]) for (const z of [-0.35, 0.35]) { add(cyl(0.05, 0.05, 0.03, 14), M('#222'), x, 0.05, z, 0, 0, Math.PI / 2); add(cyl(0.009, 0.009, 0.85, 8), m, x * 1.2, 0.48, z * 1.1); } for (let i = 0; i < 9; i++) add(box(0.3, 0.12, 0.19), M(['#b5402c', '#2f5f8a', '#d8d2c4'][i % 3]), (i % 2 ? 0.07 : -0.07), 0.42 + 0.125 * Math.floor(i / 3), -0.24 + 0.22 * (i % 3), 0, 0.15 * (i % 4), 0); }
  else if (k === 'tv') { add(box(0.4, 0.32, 0.32)); add(box(0.32, 0.24, 0.01), M('#8fb0d8', { emissive: '#42608a', roughness: 0.25 }), 0, 0.01, 0.162); }
  else if (k === 'keys') { add(new THREE.TorusGeometry(id === 'keys' ? 0.017 : 0.009, 0.002, 6, 16)); for (let i = 0; i < (id === 'keys' ? 3 : 1); i++) add(box(0.008, id === 'keys' ? 0.045 : 0.025, 0.002), m, 0.006 * (i - 1), -0.03, 0.004 * i, 0, 0, 0.3 * (i - 1)); }
  else if (k === 'lock') { add(box(0.032, 0.028, 0.013)); add(new THREE.TorusGeometry(0.011, 0.003, 8, 14, Math.PI), M('#c9ccd0'), 0, 0.014, 0); }
  else if (k === 'oranges') { for (let i = 0; i < 8; i++) add(new THREE.SphereGeometry(0.038, 14, 10), m, 0.045 * Math.cos(i * 2.4), -0.2 + 0.035 * Math.floor(i / 3) + 0.0, 0.045 * Math.sin(i * 2.4)); add(cyl(0.012, 0.1, 0.24, 14), M('#e8e2d0', { transparent: true, opacity: 0.4 }), 0, -0.13, 0); }
  else if (k === 'fishrod') { add(cyl(0.0025, 0.011, 2.4, 10), m, 0, 0.95, 0); add(cyl(0.028, 0.028, 0.03, 16), M('#8f949a'), 0.03, 0.05, 0, 0, 0, Math.PI / 2); }
  else if (k === 'bucket') { add(new THREE.CylinderGeometry(0.15, 0.12, 0.28, 24, 1, true), M(col, { side: 2 }), 0, 0.14, 0); add(cyl(0.12, 0.12, 0.01, 24), m, 0, 0.005, 0); add(new THREE.TorusGeometry(0.15, 0.004, 6, 24, Math.PI), M('#8f949a'), 0, 0.28, 0); }
  else if (k === 'ring') { add(new THREE.TorusGeometry(0.043, 0.009, 8, 22), m, 0, 0, 0, Math.PI / 2); add(cyl(0.013, 0.013, 0.003, 14), M('#c8a85a'), 0, -0.012, 0.05, Math.PI / 2); }
  else if (k === 'sticks') add(cyl(0.006, 0.008, 0.4, 10), m, 0, 0, 0.12, Math.PI / 2);
  return g;
}
// how a prop sits on its bearer: [the part, x, y, z, rx, ry, rz], the place in the part's own frame
const HOLD = { R: ['hand_R', 0, -0.09, 0.02, 0, 0, 0], L: ['hand_L', 0, -0.09, 0.02, 0, 0, 0], back: ['spine', 0, 0.2, -0.2, 0, 0, 0], mouth: ['head', 0.02, 0.09, 0.13, 1.4, 0.3, 0], belt: ['pelvis', 0.17, 0.06, 0.09, 0, 0, 0], wrist: ['hand_L', 0, 0.0, 0, 0, 0, 0], shoulder: ['spine', -0.38, 0.56, 0.0, 0, 0, 0.12] };
const HOLD_BY = { 'cal-guitar/both': ['spine', 0.06, -0.08, 0.2, 0, 0, 0.48], 'cal-guitar/strap': ['spine', 0.0, -0.04, 0.17, 0, 0, 0.36], 'cal-guitar/back': ['spine', 0, 0.12, -0.17, 0, Math.PI, 1.2], 'bass-case/back': ['spine', 0, 0.15, -0.2, 0, 0, 0.12], 'rod/both': ['hand_R', 0, -0.08, 0.03, 0.55, 0, 0], receiver: ['hand_R', 0.01, -0.07, 0.03, 0, 0, 0.2], 'payphone-receiver': ['hand_R', 0.01, -0.07, 0.03, 0, 0, 0.2], skateboard: ['spine', 0.24, 0.02, 0.04, 0, 0, 1.45], briefcase: ['hand_R', 0, -0.09, 0, 0, 0, 0], bucket: ['hand_L', 0, -0.4, 0, 0, 0, 0], 'band-gtr': ['spine', 0.0, 0.0, 0.15, 0, 0, 0.32], 'band-bs': ['spine', 0.0, -0.04, 0.15, 0, 0, 0.36], bag: ['hand_L', 0, -0.26, 0, 0, 0, 0], 'waitress-bag': ['hand_L', 0, -0.22, 0, 0, 0, 0], oranges: ['hand_L', 0, -0.1, 0, 0, 0, 0] };

// ---------------------------------------------------------------- THE STAND-IN BODY (when the page gives no `people`): the mannequin's own joints in capsules, in the costume's colours
const JP = { pelvis: [null, 0, 0.845, 0.006], spine: ['pelvis', 0, 0.985, -0.002], head: ['spine', -0.002, 1.432, 0], upperarm_L: ['spine', 0.135, 1.323, -0.051], forearm_L: ['upperarm_L', 0.167, 1.045, -0.04], hand_L: ['forearm_L', 0.187, 0.807, -0.03], upperarm_R: ['spine', -0.147, 1.327, -0.009], forearm_R: ['upperarm_R', -0.182, 1.056, -0.008], hand_R: ['forearm_R', -0.194, 0.82, 0.017], thigh_L: ['pelvis', 0.106, 0.845, -0.002], shin_L: ['thigh_L', 0.09, 0.43, -0.059], foot_L: ['shin_L', 0.106, 0.095, -0.054], thigh_R: ['pelvis', -0.105, 0.845, 0.014], shin_R: ['thigh_R', -0.099, 0.44, -0.038], foot_R: ['shin_R', -0.115, 0.1, -0.046] };
export function makeStandIn(THREE, c, bag) { return standIn(THREE, c, bag); }
function standIn(THREE, c, bag) {
  const group = new THREE.Group(), parts = {}, mats = {}, keep = o => { bag.push(o); return o; }; for (const k of ['skin', 'hair', 'top', 'leg', 'shoe', 'fore', 'thigh', 'skirt']) mats[k] = keep(new THREE.MeshStandardMaterial({ color: c.color, roughness: 0.8 }));
  for (const [n, [p, x, y, z]] of Object.entries(JP)) { const o = parts[n] = new THREE.Group(), q = p ? JP[p] : [0, 0, 0, 0]; o.position.set(x - q[1], y - q[2], z - q[3]); (p ? parts[p] : group).add(o); }
  const limb = (n, to, r, m) => { const a = JP[n], b = JP[to], d = new THREE.Vector3(b[1] - a[1], b[2] - a[2], b[3] - a[3]), L = d.length(), o = new THREE.Mesh(keep(new THREE.CapsuleGeometry(r, L - r * 0.6, 5, 12)), m); o.position.copy(d).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), d.normalize()); parts[n].add(o); return o; };
  const ball = (n, r, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(keep(new THREE.SphereGeometry(r, 18, 14)), m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); parts[n].add(o); return o; };
  for (const s of ['L', 'R']) { limb('upperarm_' + s, 'forearm_' + s, 0.045, mats.top); limb('forearm_' + s, 'hand_' + s, 0.035, mats.fore); ball('hand_' + s, 0.042, mats.skin, 0, -0.06, 0.005, 0.7, 1.35, 0.8); limb('thigh_' + s, 'shin_' + s, 0.07, mats.thigh); limb('shin_' + s, 'foot_' + s, 0.048, mats.leg); ball('foot_' + s, 0.055, mats.shoe, 0, -0.05, 0.055, 0.8, 0.75, 1.9); }
  const w = c.body.heavy > 0.3 ? 1.12 : c.body.heavy < -0.3 ? 0.92 : 1; ball('pelvis', 0.15, mats.thigh, 0, 0.02, 0, 1.05 * w, 0.85, 0.78 * w); ball('spine', 0.16, mats.top, 0, 0.1, 0, 0.95 * w, 1.0, 0.72 * w); ball('spine', 0.17, mats.top, 0, 0.28, -0.01, 1.05 * w, 0.85, 0.68); ball('head', 0.1, mats.skin, 0, 0.12, 0.012, 0.82, 1.12, 0.95); ball('head', 0.104, mats.hair, 0, 0.145, -0.012, 0.88, 1.05, 0.95); ball('head', 0.052, mats.skin, 0, -0.02, 0, 1, 1.4, 1);
  const skirt = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.16, 0.27, 0.5, 24, 1, true)), mats.skirt); mats.skirt.side = THREE.DoubleSide; skirt.position.set(0, -0.2, 0); parts.pelvis.add(skirt); group.scale.set(c.body.build[0], c.body.build[1], c.body.build[0]);
  return { group, parts, standIn: true, dress(k) { const L = COSTUMES.costumes[k]; if (!L) return; const top = L.coat || L.bodice || L.shirt || '#888', leg = L.breeches || L.vest || '#444', set = (m, h) => mats[m].color.set(h); set('skin', L.skin); set('hair', L.hat || L.hair); set('top', L.sleeves === 'skin' ? L.skin : top); set('fore', L.coat ? L.coat : L.sleeves === 'elbow' || L.sleeves === 'skin' ? L.skin : top); set('thigh', L.skirt || leg); set('leg', L.skirt ? L.stockings || L.skin : L.legs === 'boots' ? L.boots : L.legs === 'shoes' ? L.skin : leg); set('shoe', L.legs === 'boots' ? L.boots : L.shoes || '#141210'); set('skirt', L.skirt || top); skirt.visible = !!L.skirt; if (L.sleeves === 'skin') parts.spine.children.forEach(o => { if (o.isMesh) o.material = mats.top; }); } };
}

/* A SKIRT THAT SITS. The page's skirts are skinned to the hips alone, so on somebody seated one hung straight down through the chair
   (Scene 8: a pale blob over it). Here is the same body with its skirt cut again for sitting: taken in to lie on the thighs and the
   backs of them, and skinned to both legs, thigh and shin, the cloth between them shared, so it goes over her lap, breaks at the
   knees and hangs over her shins, in every pose. G: her skinned geometry; from: its first vertex that is a garment's; bones: the
   page's part names in order; R: the joints at rest. Everything but the skirt's own attributes is shared with G (never dispose it). */
export function seatSkirt(THREE, G, from, bones, R) {
  const P = G.attributes.position, SI = G.attributes.skinIndex, SW = G.attributes.skinWeight, n = P.count, b = k => bones.indexOf(k), pel = b('pelvis'), tL = b('thigh_L'), tR = b('thigh_R'), sL = b('shin_L'), sR = b('shin_R'), p = P.array.slice(), si = SI.array.slice(), sw = new Float32Array(n * 4), hipY = R.thigh_L.y, kneeY = R.shin_L.y; for (let i = 0; i < n * 4; i++) sw[i] = SW.array[i];
  let skirt = 0; const st = (v, a, c) => { v = cl((v - a) / (c - a)); return v * v * (3 - 2 * v); };
  for (let i = from; i < n; i++) { if (SI.getX(i) !== pel) continue; const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2]; if (y > 0.99) continue; skirt++;
    const u = 1 - st(y, hipY - 0.03, hipY + 0.11), k = 1 - st(y, kneeY - 0.025, kneeY + 0.04), kn = Math.exp(-(((y - kneeY) / 0.09) ** 2)), wide = 0.225 + 0.03 * k, X = Math.abs(x) > wide ? Math.sign(x) * (wide + 0.12 * (Math.abs(x) - wide)) : x, front = 0.105 - 0.02 * k - 0.028 * kn - 0.03 * Math.exp(-((X / 0.05) ** 2)) * (1 - k) + 0.006 * Math.sin(X * 46 + y * 5), back = -0.088 - 0.03 * k, Z = z > 0 ? Math.min(z, front) : Math.max(z, back);
    p[i * 3] = x + (X - x) * u; p[i * 3 + 1] = y - 1.6 * Math.max(0, kneeY + 0.05 - y); p[i * 3 + 2] = z + (Z - z) * u;   // (sitting, the hem falls lower over the shins)
    const L = st(X, -0.085, 0.085), hip = 1 - u, w = [[tL, u * (1 - k) * L], [tR, u * (1 - k) * (1 - L)], [sL, u * k * L], [sR, u * k * (1 - L)], [pel, hip]].sort((a, c) => c[1] - a[1]).slice(0, 4), t = w.reduce((a, q) => a + q[1], 0) || 1; w.forEach((q, j) => { si[i * 4 + j] = q[0]; sw[i * 4 + j] = q[1] / t; });
  }
  if (!skirt) return null; const g = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(G.attributes)) if (!/position|normal|skin/.test(k)) g.setAttribute(k, a); g.setIndex(G.index); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  g.setAttribute('normal', G.attributes.normal); const q = new THREE.BufferGeometry(); q.setAttribute('position', g.attributes.position); q.setIndex(G.index); q.computeVertexNormals(); const N = G.attributes.normal.array.slice(), M = q.attributes.normal.array; for (let i = from; i < n; i++) if (SI.getX(i) === pel && P.getY(i) <= 0.99) for (let j = 0; j < 3; j++) N[i * 3 + j] = M[i * 3 + j]; g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.boundingSphere = G.boundingSphere; g.userData = { ...G.userData, seated: true }; return g;
}
/* THE FACES AT THE KEY BEATS: the page's faces have eyes that look, lids, brows and a mouth; a mood is [smile, brows up, frown, worry], −1 … 1.
   [item, who, from, to, mood], eased over 0.7 s; a face at rest is nearly plain. */
export const MOODS = [
  [S(1), 'walt', 0, 300, [-0.15, 0, 0.45, 0]], [S(1), 'young', 160, 246, [-0.35, 0, 0.35, 0.5]], [S(1), 'kenny', 80, 95, [0.5, 0.2, 0, 0]], [S(1), 'young', 268, 345, [-0.1, 0.2, 0, 0.6]], [S(1), 'lyle', 268, 347, [-0.1, 0.1, 0, 0.55]],
  [S(2), 'young', 0, 289, [-0.15, 0, 0.1, 0.4]], [S(2), 'gil', 17, 235, [0.35, 0.1, 0, 0]],
  [S(3), 'young', 0, 380, [0.35, 0.15, 0, 0]], [S(3), 'cal', 0, 380, [0.4, 0.15, 0, 0]], [S(3), 'ray', 100, 260, [0.6, 0.3, 0, 0]],
  [S(4), 'young', 0, 200, [0.5, 0.2, 0, 0]], [S(4), 'lupe', 0, 180, [0.6, 0.25, 0, 0]], [S(4), 'lupe', 188, 215, [-0.1, 0.2, 0, 0.7]], [S(4), 'young', 218, 262, [-0.05, 0.1, 0.1, 0.3]], [S(4), 'young', 275, 326, [-0.3, 0.2, 0.1, 0.8]], [S(4), 'brett', 20, 326, [0.2, 0, 0.1, 0]], [S(4), 'dee', 288, 316, [-0.1, 0.1, 0.35, 0.45]], [S(4), 'dee', 321, 326, [-0.3, 0.6, 0.2, 0.9]],
  [S(5), 'young', 0, 315, [-0.2, 0, 0.25, 0.3]], [S(5), 'young', 318, 376, [-0.1, 0.35, 0, 0.55]], [S(5), 'brett', 317, 345, [-0.5, 0.2, 0.4, 0.4]], [S(5), 'judge', 0, 376, [-0.15, 0, 0.3, 0]], [S(5), 'cal', 0, 316, [-0.2, 0, 0.1, 0.55]], [S(5), 'lupe', 317.5, 350, [0.35, 0.4, 0, 0.2]], [S(5), 'dee', 230, 300, [-0.3, 0.1, 0.1, 0.6]],
  [S(6), 'young', 0, 303, [-0.2, 0.15, 0.15, 0.6]], [S(6), 'cal', 0, 243, [-0.1, 0.2, 0.1, 0.4]], [S(6), 'cal', 243.7, 270, [-0.3, 0.9, 0, 0.6]], [S(6), 'gil', 0, 304, [-0.2, 0, 0.3, 0.5]], [S(6), 'lupe', 78, 280, [-0.2, 0.3, 0.1, 0.65]], [S(6), 'kenny', 120, 236, [0.1, 0.1, 0, 0.3]],
  [S(7), 'cal', 15, 290, [-0.3, 0.1, 0.35, 0.5]], [S(7), 'young', 8, 294, [-0.25, 0.05, 0.15, 0.5]], [S(7), 'cal', 294, 316, [-0.45, 0.2, 0, 0.9]],
  [S(8), 'ray', 0, 250, [0.35, 0.05, 0.1, 0]], [S(8), 'young', 0, 245, [-0.05, 0.1, 0, 0.35]], [S(8), 'young', 245, 300, [-0.3, 0, 0.3, 0.45]], [S(8), 'young', 318, 339, [0.1, 0.35, 0, 0.6]], [S(8), 'lupe', 168, 206, [-0.05, 0.25, 0.15, 0.45]],
  [S(9), 'young', 0, 300, [0.05, 0.1, 0, 0.45]], [S(9), 'cal', 15, 312, [0.1, 0.15, 0, 0.55]], [S(9), 'young', 312, 391, [-0.1, 0.15, 0, 0.75]],
  ['ww-spoken-act2-scene1', 'older', 0, 60, [-0.15, 0, 0.1, 0.1]], ['ww-01', 'older', 26, 154, [-0.1, 0.3, 0, 0.5]], ['ww-02', 'older', 10, 171, [0.35, 0.2, 0, 0.1]], ['ww-03', 'older', 0, 110, [-0.4, 0, 0.5, 0.4]], ['ww-03', 'older', 110, 180, [-0.1, 0.1, 0.1, 0.5]], ['ww-04', 'older', 0, 234, [-0.1, 0.15, 0, 0.5]], ['ww-05', 'older', 0, 184, [-0.2, 0.1, 0, 0.7]], ['ww-06', 'older', 0, 252, [-0.25, 0, 0.35, 0.3]], ['ww-07', 'older', 0, 186, [-0.15, 0.2, 0, 0.85]], ['ww-08', 'older', 0, 86, [-0.05, 0.2, 0, 0.6]], ['ww-09', 'older', 0, 182, [0.55, 0.3, 0, 0.15]], ['curtain-call', '*', 0, 40, [0.7, 0.2, 0, 0]],
];
const MOOD_OF = new Map(); for (const m of MOODS) (MOOD_OF.get(m[0]) || MOOD_OF.set(m[0], []).get(m[0])).push(m);
export function moodAt(id, who, t) { const o = [0.05, 0, 0, 0]; for (const [, w, a, b, m] of MOOD_OF.get(id) || []) { if ((w !== who && w !== '*') || t < a - 0.7 || t > b + 0.7) continue; const k = sm((t - a + 0.7) / 0.7) * (1 - sm((t - b) / 0.7)); for (let i = 0; i < 4; i++) o[i] += (m[i] - o[i]) * k; } return o; }

// ---------------------------------------------------------------- THE BUILD
export async function build(ctx) {
  const { THREE } = ctx, get = async (u) => { const r = await fetch(new URL(u, import.meta.url), { cache: 'no-cache' }); if (!r.ok) throw new Error(`${u}: HTTP ${r.status}`); return r.json(); };
  const data = ctx.choreo || await get('../wrong-way-choreo.json'), M = ctx.marks || {}, marks = { act1: M.act1 && Object.keys(scenesOf(M.act1)).length ? M.act1 : await get('marks-act1.json'), act2: M.act2 && Object.keys(scenesOf(M.act2)).length ? M.act2 : await get('marks-act2.json'), wanted: await get('marks-wanted.json').catch(() => null) };
  const C = compile(data, marks); C.walks = ctx.crew ? ctx.crew.changes : (await get('../wrong-way-crew.json').catch(() => ({}))).changes || null; const group = new THREE.Group(), bag = [], people = {}, props = new Map(), v3 = new THREE.Vector3(), v4 = new THREE.Vector3(); group.name = 'wrong way: the company'; group.userData.noCollide = true;
  for (const c of CAST) { let b = null; try { b = ctx.people && ctx.people.make ? ctx.people.make(c.id, { name: c.name, color: c.color, body: c.body }) : null; } catch (e) { console.warn('wrong way: a body —', e); } if (!b) b = standIn(THREE, c, bag); b.rest = b.parts.pelvis.position.clone(); b.group.visible = false; b.group.name = 'wrong way: ' + c.name; Object.assign(b.group.userData, { rig: true, actor: 'ww-' + c.id }); group.add(b.group); people[c.id] = { c, ...b, body: b, look: null }; }
  const dog = makeDog(THREE); dog.group.visible = false; group.add(dog.group);
  const api = { group, cast: CAST, compiled: C, people, dog, holds: [], rests: [], state: { id: null, t: 0 }, costumes: costumesJSON() };
  const prop = id => { let o = props.get(id); if (o === undefined) { o = makeProp(THREE, id, bag); if (o) { o.userData.rig = true; group.add(o); } props.set(id, o); } return o; };
  const target = (id, look, all) => { if (all[look] && all[look].on) return all[look]; const m = Array.isArray(look) ? { x: look[0], z: look[1] } : place(marks, id, look); return m; };
  api.setScene = (id, t = 0) => {
    api.state = { id, t }; const S = C.scenes[id], all = S ? everyone(C, id, Math.max(0, t)) : {}, inCh = S && t > S.s.seconds + 1e-6; api.now = all;
    for (const p of props.values()) if (p) p.visible = false;
    for (const [w, P] of Object.entries(people)) {
      const s = all[w], g = P.group; if (!s || !s.on) { g.visible = false; if (P.cloth) P.cloth.visible = false; continue; } const k = costumeAt(C, w, id, t); if (k !== P.look) { P.look = k; P.body.dress(P.body.standIn ? k : 'ww-' + k); }
      g.visible = true; g.position.set(s.x, s.y, s.z); g.rotation.y = s.yaw; let V = s.V; const br = Math.sin(t * 1.55 + P.c.name.length); V = V.slice(); V[18] += 0.011 * br; V[21] -= 0.006 * br;
      let turn = 0; for (const [lk, kk] of [[s.look0, 1 - s.lookK], [s.look, s.lookK]]) { if (!lk || kk <= 0) continue; const q = target(id, lk, all); if (!q) continue; const raw = ang(Math.atan2(q.x - s.x, q.z - s.z) - s.yaw), ab = Math.abs(raw); turn += kk * Math.sign(raw) * (ab <= 1.25 ? ab : 1.25 * (1 - sm((ab - 1.6) / (Math.PI - 1.6)))); }
      V[22] += 0.7 * turn; V[19] += 0.3 * turn; pose(P.parts, V, P.rest); if (P.body.sit) P.body.sit(!!COSTUMES.costumes[k].skirt && V[DROP] > 0.16); else drape(P, k, V); s.mood = moodAt(id, w, t); if (P.body.after) P.body.after(s, t);
    }
    const D = dogAt(C, id, t, all); dog.group.visible = !!D; if (D) { dog.pose(D); people.lyle.group.updateWorldMatrix(true, true); dog.toHands(people.lyle.parts.hand_L, people.lyle.parts.hand_R); }
    // what is in whose hands, and what is lying where
    api.holds = []; api.rests = []; if (!S || inCh) return true;
    const held = new Map(); for (const [p, w, a, b, h] of S.s.holds) if (t >= a && t < b && all[w] && all[w].on) held.set(p, [w, h]);
    for (const k of ['guitar', 'bass', 'drums']) if (all['band-' + k] && all['band-' + k].on) held.set({ guitar: 'band-gtr', bass: 'band-bs', drums: 'sticks' }[k], ['band-' + k, k === 'drums' ? 'R' : 'strap']);
    for (const [p, [w, h]] of held) { api.holds.push({ prop: p, who: w, hand: h }); if (SETS_OWN.has(p)) continue; const o = prop(p); if (o) attach(o, p, h, people[w]); }
    for (const [p, m, a, b] of S.s.rests) if (t >= a && t < b && !held.has(p)) { api.rests.push({ prop: p, mark: m }); if (NOT_AT_REST.has(p) || SETS_OWN.has(p) || (m === 'box-guitar' && ctx.sets && ctx.sets.act2 && !ctx.sets.act2.stub)) continue; const o = prop(p), q = place(marks, id, m); if (!o || !q) continue; if (o.parent !== group) group.add(o); o.visible = true; o.rotation.set(0, q.ry, 0); let y = q.y; const s = P_[p]; if (['box', 'bag'].includes(s[0])) y += s[3] / 2; else if (s[0] === 'glass') y += s[3] / 2; if (p === 'cal-guitar') { if (m === 'box-guitar') { o.rotation.set(0, q.ry, Math.PI / 2 - 0.05); y = q.y + 0.42; } else { o.rotation.set(-1.35, q.ry, 0, 'YXZ'); y += 0.07; } } if (p === 'fleece') y -= 0.3; if (s[0] === 'pack') y += 0.18; if (p === 'skateboard') y += 0.06; o.position.set(q.x, y, q.z); }
    // the finale: the set's own guitar leaves its place when it is in her hands (the set draws it with its stand, so the stand goes too)
    { const A = ctx.sets && ctx.sets.act2, G = A && A.pieces && A.pieces['box:guitar'], L = A && A.flown && A.flown[1]; if (G && L && held.has('cal-guitar') && held.get('cal-guitar')[0] === 'older') { G.g.position.y = -40; L.put(L.get()); } }
    return true;
  };
  // a skirt over the knees on the plain stand-in figures (the page's bodies sit in their own: seatSkirt): its cloth laid over both legs
  // from the hips to below the knee (in THE POSE too: she is covered)
  const RN = 7, RS = 22, dv = Array.from({ length: 8 }, () => new THREE.Vector3());
  function drape(P, k, V) {
    const L = COSTUMES.costumes[k], on = L && L.skirt && V[DROP] > 0.06; if (!on) { if (P.cloth) P.cloth.visible = false; return; }
    if (!P.cloth) { const g = new THREE.BufferGeometry(), I = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(RN * RS * 3), 3)); for (let i = 0; i + 1 < RN; i++) for (let j = 0; j < RS; j++) { const a = i * RS + j, b = i * RS + (j + 1) % RS; I.push(a, b, a + RS, b, b + RS, a + RS); } g.setIndex(I); const m = new THREE.MeshStandardMaterial({ roughness: 0.85, side: THREE.DoubleSide }); bag.push(g, m); P.cloth = new THREE.Mesh(g, m); P.cloth.name = 'the skirt over the knees'; P.cloth.frustumCulled = false; P.cloth.userData.rig = true; group.add(P.cloth); }
    P.cloth.visible = true; P.cloth.material.color.set(L.skirt); P.group.updateWorldMatrix(true, true); group.updateWorldMatrix(true, false);
    const [hl, hr, kl, kr, fl, fr, lat, tmp] = dv; [[hl, 'thigh_L'], [hr, 'thigh_R'], [kl, 'shin_L'], [kr, 'shin_R'], [fl, 'foot_L'], [fr, 'foot_R']].forEach(([v, n]) => group.worldToLocal(P.parts[n].getWorldPosition(v))); lat.set(Math.cos(P.group.rotation.y), 0, -Math.sin(P.group.rotation.y));
    const mid = (a, b) => [(a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2], H = mid(hl, hr), K = mid(kl, kr), F = mid(fl, fr), hem = 0.72, mixv = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u), hw = (a, b) => Math.abs(tmp.copy(a).sub(b).dot(lat)) / 2;
    const C0 = [mixv(H, K, 0.02), mixv(H, K, 0.35), mixv(H, K, 0.7), mixv(H, K, 0.98), mixv(K, F, 0.14), mixv(K, F, 0.42), mixv(K, F, hem)], wk = hw(kl, kr), wh = hw(hl, hr), W = [wh + 0.1, wh + 0.1, (wh + wk) / 2 + 0.1, wk + 0.085, wk + 0.085, wk + 0.09, wk + 0.11], T = [0.115, 0.115, 0.1, 0.085, 0.085, 0.095, 0.115], A = P.cloth.geometry.attributes.position;
    for (let i = 0; i < RN; i++) { const a = C0[Math.max(0, i - 1)], b = C0[Math.min(RN - 1, i + 1)]; let d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const l = Math.hypot(...d) || 1; d = d.map(v => v / l); const n = [lat.y * d[2] - lat.z * d[1], lat.z * d[0] - lat.x * d[2], lat.x * d[1] - lat.y * d[0]];
      for (let j = 0; j < RS; j++) { const q = j / RS * TAU, c = Math.cos(q), s = Math.sin(q), sc = Math.pow(Math.abs(c), 0.7) * Math.sign(c) * W[i], sn = s * T[i] * (1 + (i > 3 ? 0.06 * Math.sin(j * 2.4) : 0)); A.setXYZ(i * RS + j, C0[i][0] + lat.x * sc + n[0] * sn, C0[i][1] + n[1] * sn, C0[i][2] + lat.z * sc + n[2] * sn); } }
    A.needsUpdate = true; P.cloth.geometry.computeVertexNormals();
  }
  function attach(o, p, h, P) {
    o.visible = true; const spec = HOLD_BY[`${p}/${h}`] || HOLD_BY[p] || (h === 'both' || h === 'push' ? null : HOLD[h]);
    if (spec) { const part = P.parts[spec[0]]; if (o.parent !== part) part.add(o); o.position.set(spec[1], spec[2], spec[3]); o.rotation.set(spec[4], spec[5], spec[6]); return; }
    if (o.parent !== group) group.add(o); const g = P.group; if (h === 'push') { o.position.set(g.position.x + 0.75 * Math.sin(g.rotation.y), g.position.y, g.position.z + 0.75 * Math.cos(g.rotation.y)); o.rotation.set(0, g.rotation.y, 0); return; }
    g.updateWorldMatrix(true, true); P.parts.hand_L.getWorldPosition(v3); P.parts.hand_R.getWorldPosition(v4); v3.add(v4).multiplyScalar(0.5); group.worldToLocal(v3); o.position.set(v3.x + 0.04 * Math.sin(g.rotation.y), v3.y - 0.03, v3.z + 0.04 * Math.cos(g.rotation.y)); o.rotation.set(0, g.rotation.y, 0);
  }
  api.update = () => {};                                       // (nothing of its own: the clock is the show's, and every pose is a function of it)
  api.holder = p => { const h = api.holds.find(q => q.prop === p); return h ? h.who : null; };
  api.check = (o = {}) => { const R = check(C, o); let n = 0, bad = 0; const was = api.state; for (const id of ['ww-spoken-act1-scene1', 'ww-spoken-act1-scene4', 'ww-02', 'ww-09']) for (const t of [3, 61.3, 140.7]) { api.setScene(id, t); const a = snap(); api.setScene('curtain-call', 20); api.setScene(id, t); n++; if (snap() !== a) bad++; } R.rows.push({ name: 'seek', pass: !bad, what: `a seek poses everyone as playing does (${n} moments)`, list: bad ? [`${bad} differ`] : [] }); if (was.id) api.setScene(was.id, was.t); R.pass = R.pass && !bad; return R; };
  const snap = () => Object.values(people).map(P => P.group.visible ? [P.group.position.x, P.group.position.z, P.group.rotation.y, ...Object.values(P.parts).flatMap(q => [q.rotation.x, q.rotation.y, q.rotation.z])].map(v => v.toFixed(5)).join() : '-').join('|');
  api.dispose = () => { dog.dispose(); for (const P of Object.values(people)) if (P.body.dispose) P.body.dispose(); bag.forEach(o => o.dispose && o.dispose()); group.removeFromParent(); };
  api.setScene(data.order[0], 0); return api;
}
