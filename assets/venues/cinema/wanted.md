# What The Persimmon needs from other files

**All of it is in the game since 24 December 2026** (branch `venue-cinema-wiring`); this is the record, and how to put it back. All of it was tried as written in scratch copies of `midtown.html`, `own.js`, `venue.js` and `catalogue.json` (main at af1250b): bought through the books' own `buy`, it opened by itself. Each **Find** is in the page once.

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
// THE PERSIMMON (docs/venues-cinema.md; assets/venues/cinema/): a cinema of six screens under Harbinger Square. Shut and "Coming soon" until he buys it
const CINE = cinemaAttach({ THREE, renderer, scene, camera, now: () => hsNowMs(), street: () => stBuilt, quality: () => PERF.lite >= 1 ? 'low' : 'high', wait: () => BOOT.on, audio: () => escCtx(), requestRender: () => requestRender(), solidChanged: () => { col.stale = true; },
  owner: () => MON.L && MON.L.own ? (MON.L.own.cinema ? MON.L.own.cinema() : null) : undefined, chosen: () => { if (MON.L) { MON.L.forget(); MON_LIVE.all = false; } },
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

**10. His or not.** Nothing more: `owner` in change 2 is asked once a second, and answers from the books' lines below. By hand, `MIDTOWN.venues.cinema.setOwned(true, 'YYYY-MM-DD')` opens it from that day and `setOwned(false)` shuts it, at any time, as often as you like
(nothing is charged and nothing is kept). Until the books are loaded it is shut.

## 2. The money books

**The page's lines and these belong together**: bought without them it would only cost money, and could never open.

**`assets/money/own.js`.** Find `rates })` at the end of `makeOwn`'s own list (if the clubs' lines are in, it reads `rates, clubs = null })`) and add `cinema = null` to that list. Find:

```own
  // ---- the day, and the two numbers of a finished one
```

put before it:

```own
  // ---- the cinema (assets/venues/cinema/): each day's takings and costs from the day he bought it, by the date and by the films he chose
  const cinemaHis = () => S.things['x:cinema'] || null, cinemaFilms = () => { try { return JSON.parse(io.get('midtown.cinema.films') || 'null'); } catch (e) { return null; } };
  const cinemaGroup = (key, t) => { const q = cinemaHis(); if (!cinema || !q || key < q.from) return null; const L = cinema.lines(key, { t, since: q.from, choices: cinemaFilms() }).map(l => line(...l)); return L.length ? group('cinema', 'The Persimmon', 'Six screens on Broadway', L) : null; };
```

Find `licenceGroup(key, t), filmGroup(key, t),` and put `cinemaGroup(key, t), ` before it. Find:

```own
    filmingOn: key => {
```

put before it:

```own
    cinema: () => { sync(); return cinemaHis(); },      // { from: the date he bought it }, or null
```

**`assets/money/venue.js`** (and the same argument wherever `tools/` makes an `own` that adds up days). In the call `makeOwn({ cat, street, venue: B && B[0], rates, io: o.io || browserIo })` add at the end of the list:

```own
, cinema: (await take('../venues/cinema/books.js')).makeBooks(await get('../venues/cinema/rates.json'))
```

`makeBooks(rates).lines('YYYY-MM-DD', { t, since, choices })` → `[[name, why, [[what, dollars] …]] …]`, money in above nought and out below. Pure: no page, no three.js. A day takes about 3 ms the first time and is kept. He can only choose the films of a week that has not
begun, so a finished day never changes. A day's last shows run past midnight and are counted in the day they began.

**`assets/money/catalogue.json`**, item 640. When both lots of lines are in, replace it with:

```json
  { "n": 640, "id": "cinema", "group": "New businesses", "name": "The Persimmon, a cinema", "what": "Six screens and a popcorn stand under Harbinger Square, 932 seats. You choose the films. The space is rented", "price": 4000000, "week": 16000, "earns": "about $16,000 a week over a year: some weeks lose a little, a big film's week can make $59,000", "state": "ready" },
```

It says four screens and a snack counter now, and $12,000.

**`assets/money/own-check.js`**: its row "what is still being built cannot be bought" uses `'x:cinema'` as the thing that is not ready, so it fails as soon as this one is. Put `'x:ice-rink'` there (`ok(!O.buy('x:cinema', at(d0)).ok` is in the file once).

## 3. The street's towers

Nothing. The front stands in the bottom five metres of `s23`, Harbinger Square (not for sale, not a theatre), which `SKIN` leaves alone. The blade sign stands 0.05 m off the tower's own face, 5.5 to 16.6 m up. **Do not build
another front at `front at u 286`**. The old shop there is folded away when the cinema's front is built (`carve` in `index.js`) and comes back if the module is taken out.

## 4. For later

- **A helper shared with the clubs** (assets/venues/clubs/): `bodies.js` (one crowd with uniforms and few draws, plus a plain seated figure), `Line` and `Walker` in `visitors.js` (queues, and people as a function of the clock) and `carve` would all serve them.
- `docs/money.md`: the table of sources is in `docs/venues-cinema.md`, ready to be copied.
