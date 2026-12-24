# What The Persimmon needs from other files

Nothing here is made in this folder. Changes 1 to 7 and 9 were tried as written in a scratch copy of `midtown.html` (main at 150ab0c), and the lines for the books in a scratch copy of `own.js`; change 10 was not tried (I called `setOwned` by hand). Each **Find** is in the page once.

## 1. midtown.html: 10 small changes

**1. The import.** Find:

```js
import { TransformControls } from 'three/addons/controls/TransformControls.js';
```

put after it:

```js
import { attach as cinemaAttach } from './assets/venues/cinema/page.js';   // THE PERSIMMON, the cinema (docs/venues-cinema.md)
```

**2. What the page hands over.** Find:

```js
// THE TRAPDOOR'S CULL (as HOUSE 1'S):
```

put before it:

```js
// THE PERSIMMON (docs/venues-cinema.md; assets/venues/cinema/): a cinema of six screens under the Merrow Hotel. Shut and "Coming soon" until he buys it
const CINE = cinemaAttach({ THREE, renderer, scene, camera, now: () => hsNowMs(), street: () => stBuilt, quality: () => PERF.lite >= 1 ? 'low' : 'high', audio: () => escCtx(), requestRender: () => requestRender(), solidChanged: () => { col.stale = true; },
  walk: { active: () => walking, hold: v => { ESC.held = v; keys.clear(); }, sit: (at, to) => { if (walking) setMode(false); tween = { t: 0, start: performance.now(), p0: camera.position.clone(), t0: orbit.target.clone(), p1: new THREE.Vector3(...at), t1: new THREE.Vector3(...to) }; },
    stand: p => CINE_TO(p), move: p => CINE_TO(p) } });
const CINE_TO = p => { tween = null; const d = camera.getWorldDirection(new THREE.Vector3()); camera.position.set(p[0], p[1] + 1.6, p[2]); camera.updateMatrixWorld(); if (walking) { player.pos.set(p[0], p[1], p[2]); player.vel.set(0, 0, 0); player.onGround = true; placeCamera(); } else { orbit.target.copy(camera.position).addScaledVector(d, 3); setMode(true); } };
addEventListener('keydown', e => { if (!e.repeat && CINE.inside() && !(e.target && /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) && CINE.key(e.code, true)) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
```

**3. The handle.** Find:

```js
  MIDTOWN.street = STREET_API;
```

put before it:

```js
  MIDTOWN.venues = Object.assign(MIDTOWN.venues || {}, { cinema: CINE }); CINE.ui(go, VIEWS);
```

`ui` adds four places to Go to, under "Other places": The Persimmon always; its front hall, screen 1 and projection once it is his.

**4. Each frame.** Find:

```js
  if (ready && escTick(dt)) moving = true;
```

put before it:

```js
  if (ready && CINE.tick(dt)) moving = true;                 // THE PERSIMMON: loaded and run only near it, off this frame's dt
```

**5. The walk.** In `builtHit`, find `escHit(ox, oy, oz, dx, dy, dz, far), WW.grid` and put `CINE.hit(ox, oy, oz, dx, dy, dz, far), ` between the two (after `escHit(…), `).

**6. Where the camera is.** In `stWhere`, find:

```js
  if (p.y > 32) return 'street';
```

put before it:

```js
  { const c = CINE.where(p); if (c) return c; }                  // THE PERSIMMON: the street from its front hall, not from the rest of it
```

**7. The cull.** In `vwMonCull`, find:

```js
  { const e = escCull(); if (e) return e; }                   // THE TRAPDOOR'S CULL
```

put after it:

```js
  { const c = CINE.cull(); if (c) return c; }                 // THE PERSIMMON'S CULL
```

**8. Walk pressed under its roof**: nothing to change (its ceilings count as a roof).

**9. A row of `checkAll`.** Find:

```js
  ['menu', 'both', M => M.menu.check()],
```

put before it:

```js
  ['venues.cinema', 'both', M => M.venues.cinema.check()],   // THE PERSIMMON
```

**10. His or not.** Once the money is loaded, and again after anything is bought (beside the call that dresses his floors), with `own` the module of `own.js`:

```js
  { const q = own.things && own.things()['x:cinema']; CINE.setOwned(!!q, q ? q.from : null); }
```

`setOwned(true, 'YYYY-MM-DD')` opens it from that day; `setOwned(false)` shuts it. Before the money is loaded it is shut. To look at it unbought: `MIDTOWN.venues.cinema.setOwned(true, '2026-01-01')` in the console (nothing is charged and nothing is kept).

## 2. The money books

**`assets/money/own.js`**: what he has bought is in `S.things['x:cinema'] = { from }`. Export a reader for the page, and add a group to the days. `makeOwn` takes one more thing, `cinema` (a maker of lines, below).

```js
export function makeOwn({ cat, street = null, venue = null, io, rates, cinema = null }) {              // + cinema
// beside groups:
const cinemaGroup = (key, t) => { const q = S.things['x:cinema']; if (!cinema || !q || key < q.from) return null; const L = cinema.lines(key, { t, since: q.from, choices: cinema.choices() }).map(l => line(...l)); return L.length ? group('cinema', 'The Persimmon', 'Six screens on Broadway', L) : null; };
// in groups(key, t): […, savingGroup(key, t), cinemaGroup(key, t), loanGroup(key, t)]
// in what makeOwn returns: things: () => { sync(); return S.things; },
```

**Where it is made** (`venue.js`, `tools/money-check.mjs`, `tools/money-receipt.mjs` need not):

```js
const { makeBooks } = await import('../venues/cinema/books.js'), K = makeBooks(await get('../venues/cinema/rates.json')), cinema = { lines: K.lines, choices: () => { try { return JSON.parse(localStorage.getItem('midtown.cinema.films') || 'null'); } catch (e) { return null; } } };
```

Pure: no page, no three.js. A day takes about 3 ms the first time and is kept. His choices of film change the days they are for, and he can only choose a week that has not begun, so a finished day never changes.
A day's last shows run past midnight and are counted in the day they began.

**`assets/money/catalogue.json`**, item 640. When both lots of lines are in, replace it with:

```json
  { "n": 640, "id": "cinema", "group": "New businesses", "name": "The Persimmon, a cinema", "what": "Six screens and a popcorn stand under the Merrow Hotel, 932 seats. You choose the films. The space is rented", "price": 4000000, "week": 16000, "earns": "about $16,000 a week over a year: some weeks lose a little, a big film's week can make $59,000", "state": "ready" },
```

It says four screens and a snack counter now, and $12,000.

## 3. The street's towers

Nothing. The front stands in the bottom five metres of `s19`, The Merrow Hotel (not for sale, not a theatre), which `SKIN` leaves alone. The blade sign stands 0.05 m off the tower's own face, 5.5 to 16.6 m up. **Do not build
another front at `front at u 220`**. The old shop there is folded away when the cinema's front is built (`carve` in `index.js`) and comes back if the module is taken out.

## 4. For later

- **A helper shared with the clubs** (assets/venues/clubs/): `bodies.js` (one crowd with uniforms and few draws, plus a plain seated figure), `Line` and `Walker` in `visitors.js` (queues, and people as a function of the clock) and `carve` would all serve them.
- `docs/money.md`: the table of sources is in `docs/venues-cinema.md`, ready to be copied.
