/* THE MAGIC SHOW: WHO IS IN IT  (assets/magic-show/cast.js; docs/magic-show-company.md)
   Pure data, no three.js. `body` is a figure of assets/worst-kept-secret/people/ (Microsoft Rocketbox, MIT); the clothes painted on it are people/<skin>.jpg here
   (tools/magic-show/repaint.py); `over` is what goes on top (wardrobe.js). h: metres. Everyone here is somebody the whole evening long. */
export const CAST = [
  { id: 'cass',     name: 'Cass Tolliver',  body: 'winston', h: 1.81, sex: 'm', walk: 'walk-proud', star: 1, color: '#d9a441', over: [['trim', {}]] },
  { id: 'augustin', name: 'Augustin Bell',  body: 'gerald',  h: 1.80, sex: 'm', walk: 'walk',       star: 1, color: '#4d66b0', over: [['longcoat', {}], ['scarf', {}]] },
  { id: 'ren',      name: 'Ren Kestrel',    body: 'tom',     h: 1.66, sex: 'm', walk: 'walk',       star: 1, color: '#c4202a', over: [['racing', {}]] },
  { id: 'silas',    name: 'Sibyl Wray',     body: 'flo',     h: 1.70, sex: 'f', walk: 'walk',       star: 1, color: '#8a6fc0', over: [['suit', { color: '#33264a' }]] },
  { id: 'pip',      name: 'Pip Osgood',     body: 'plum',    h: 1.60, sex: 'f', walk: 'walk',       color: '#e9dfc6', head: 1, over: [['blacks', {}], ['headset', {}]] },
  { id: 'nell',     name: 'Nell Abara',     body: 'iris',    h: 1.67, sex: 'f', walk: 'walk',       color: '#33427a', over: [['headset', { small: 1 }]] },
  { id: 'otis',     name: 'Otis Fenn',      body: 'barry',   h: 1.79, sex: 'm', walk: 'walk',       color: '#33427a', over: [['headset', { small: 1 }]] },
  { id: 'sib2',     name: 'Sibyl Wray',     body: 'flo',     h: 1.70, sex: 'f', walk: 'walk',       color: '#8a6fc0', skin: 'silas', over: [['suit', { color: '#33264a' }]] },
  { id: 'bell2',    name: 'Augustin Bell',  body: 'gerald',  h: 1.80, sex: 'm', walk: 'walk',       color: '#4d66b0', skin: 'augustin', over: [['longcoat', {}], ['scarf', {}]] },
  ...[['c1', 'colin', 1.78, 'm'], ['c2', 'joan', 1.70, 'f', 'sm'], ['c3', 'mabel', 1.68, 'f'], ['c4', 'sid', 1.75, 'm'], ['c5', 'hattie', 1.70, 'f'], ['c6', 'ted', 1.77, 'm'], ['c7', 'driver', 1.76, 'm'], ['c8', 'crisp', 1.72, 'f']].map(([id, body, h, sex, skin]) => ({ id, name: 'Crew ' + id[1], body, h, sex, ...(skin ? { skin } : {}), walk: 'walk', crew: 1, color: '#2a2c33', over: [['headset', {}]] })),
  ...[['u1', 'arthur', 1.72, 'm'], ['u2', 'pym', 1.80, 'm'], ['u3', 'marjorie', 1.67, 'f']].map(([id, body, h, sex]) => ({ id, name: 'Below ' + id[1], body, h, sex, walk: 'walk', crew: 1, color: '#2a2c33', over: [['headset', {}]] })),
  { id: 'h1', name: 'Front of house 1', body: 'priya', h: 1.66, sex: 'f', walk: 'walk', foh: 1, color: '#5c1426', over: [] }, { id: 'h2', name: 'Front of house 2', body: 'sid', h: 1.78, sex: 'm', walk: 'walk', foh: 1, color: '#5c1426', over: [] }, { id: 'h3', name: 'Front of house 3', body: 'dot', h: 1.64, sex: 'f', walk: 'walk', foh: 1, color: '#5c1426', over: [] },
  { id: 'sm', name: 'The stage manager', body: 'barry', h: 1.80, sex: 'm', skin: 'c2', walk: 'walk', crew: 1, color: '#2a2c33', over: [['headset', {}]] },
  ...[['v1', 'priya', 1.67, 'f'], ['v2', 'arthur', 1.75, 'm'], ['v3', 'dot', 1.60, 'f'], ['v4', 'pym', 1.78, 'm'], ['v5', 'mabel', 1.66, 'f'], ['v6', 'ted', 1.79, 'm'], ['v7', 'sid', 1.77, 'm'], ['v8', 'hattie', 1.66, 'f'], ['v9', 'marjorie', 1.68, 'f'], ['v10', 'barry', 1.83, 'm'], ['v11', 'joan', 1.62, 'f'], ['v12', 'colin', 1.80, 'm'], ['v13', 'crisp', 1.70, 'f']].map(([id, body, h, sex]) => ({ id, name: 'From the audience', body, h, sex, walk: 'walk', guest: 1, color: '#7a7f8c', over: [] })),
];
export const BY_ID = Object.fromEntries(CAST.map(c => [c.id, c]));
export const STARS = ['silas', 'ren', 'cass', 'augustin'], BODIES = [...new Set(CAST.map(c => c.body))];
// who is a pair: the check counts them as two (docs/magic-show-company.md)
export const PAIRS = [['augustin', 'bell2']];
// what else is put on and taken off in the evening (each its own object: wardrobe.js)
export const EXTRA = { flying: ['c3', 'pip'], velvet: ['nell', 'otis', 'c1', 'c2', 'c3', 'c4'], cape: ['cass', 'augustin', 'ren', 'silas'], raincoat: ['bell2'], cap: ['bell2'], tophat: ['cass', 'augustin', 'ren', 'silas'] };
