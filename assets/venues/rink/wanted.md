# What the ice rink wants from the game

Nothing of the page's or the books' is edited here. Every change below was put in a scratch copy of the page and of the books (main at 1b8627d, the clubs' lines already in) and tried there: the shut front, the purchase as the books keep it, the hall built when he comes near,
going in, skating, coming out, the row of the check, and `tools/money-check.mjs`. Each **Find** is in its file once. **The page's lines and the books' lines belong together.**

## 1. midtown.html: 9 small changes

**1. The import.** Find:

```js
import { attach as clubsAttach } from './assets/venues/clubs/page.js';   // THE TWO CLUBS (docs/venues-clubs.md)
```

put in its place:

```js
import { attach as clubsAttach } from './assets/venues/clubs/page.js';   // THE TWO CLUBS (docs/venues-clubs.md)
import { attach as rinkAttach } from './assets/venues/rink/page.js';   // THE ICE RINK (docs/venues-rink.md)
```

**2. What the page hands over (after the clubs').** Find:

```js
let clubsSfx = null;
```

put in its place:

```js
let clubsSfx = null;
// THE ICE RINK (docs/venues-rink.md; assets/venues/rink/): The Cold Shoulder, in the block that closes the street's west end. Shut, with "Coming soon" in its windows, until he buys it (Money, Buy)
const RINK = rinkAttach({ THREE, renderer, scene, camera, canvas, side: () => SIDES.side, requestRender, now: () => hsNowMs(), date: ms => urcDate(ms), quality: () => PERF.lite >= 1 ? 'low' : 'high', street: () => stBuilt && { F: stBuilt.F, regions: stBuilt.regions, wB: stBuilt.wB, ground: STREET.top }, streetShown: () => !!(stBuilt && stBuilt.shown), night: () => ST_U.k.value,
  sfx: (n, p) => { clubsSfx ??= import('./assets/escape-rooms/sfx.js').then(m => { clubsSfx.play = m.makeSfx(escCtx); }); if (clubsSfx.play) clubsSfx.play(n, p); }, onTeam: () => { if (MON.L) { MON.L.forget(); MON_LIVE.all = false; } },
  walk: { active: () => walking, hold: v => { ESC.held = v; keys.clear(); }, sit: (at, to) => { if (walking) setMode(false); tween = { t: 0, start: performance.now(), p0: camera.position.clone(), t0: orbit.target.clone(), p1: new THREE.Vector3(...at), t1: new THREE.Vector3(...to) }; },
    move: (p, y, v = 0) => { tween = null; camera.position.set(p[0], p[1] + 1.6, p[2]); camera.updateMatrixWorld(); if (!walking) setMode(true); player.pos.set(p[0], p[1], p[2]); player.vel.set(0, 0, 0); player.onGround = true; if (y !== undefined) { yaw = y; pitch = v; } placeCamera(); } } });
```

**3. The walk: solid things.** Find:

```js
CLUBS.hit(ox, oy, oz, dx, dy, dz, far), 
```

put in its place:

```js
CLUBS.hit(ox, oy, oz, dx, dy, dz, far), RINK.hit(ox, oy, oz, dx, dy, dz, far), 
```

**4. Nothing else is drawn while he is in it.** Find:

```js
  { const e = CLUBS.cull(); if (e) return e; }
```

put in its place:

```js
  { const e = RINK.cull(); if (e) return e; }                 // THE ICE RINK: in it, nothing else
  { const e = CLUBS.cull(); if (e) return e; }
```

**5. Where the camera is, for the street.** Find:

```js
  if (CLUBS.inside && p === camera.position) return 'in';
```

put in its place:

```js
  if (RINK.inside && p === camera.position) return 'in';         // THE ICE RINK
  if (CLUBS.inside && p === camera.position) return 'in';
```

**6. Each frame.** Find:

```js
  if (ready && CLUBS.tick(dt)) moving = true;
```

put in its place:

```js
  if (ready && RINK.tick(dt)) moving = true;                 // THE ICE RINK: its front on the street; the hall once it is his
  if (ready && CLUBS.tick(dt)) moving = true;
```

**7. The handle, `MIDTOWN.venues.rink`, and the "Go to" button.** Find:

```js
  MIDTOWN.venues = Object.assign(MIDTOWN.venues || {}, { comedy: CLUBS.comedy
```

put in its place:

```js
  MIDTOWN.venues = Object.assign(MIDTOWN.venues || {}, { rink: RINK }); RINK.load().then(() => { RINK.tick(0); RINK.addViews(VIEWS, go); }).catch(e => console.error('ice rink: not loaded —', e));      // THE ICE RINK
  MIDTOWN.venues = Object.assign(MIDTOWN.venues || {}, { comedy: CLUBS.comedy
```

**8. A row of `checkAll`.** Find:

```js
  ['venues.comedy', 'both', M => M.venues.comedy.check()],
```

put in its place:

```js
  ['venues.rink', 'both', M => M.venues.rink.check()],   // THE ICE RINK
  ['venues.comedy', 'both', M => M.venues.comedy.check()],
```

**9. Whose it is: told whenever the books are looked at.** Find:

```js
const monBalance = () => { 
```

put in its place:

```js
const monBalance = () => { const ri = MON.L.own && MON.L.own.rink ? MON.L.own.rink() : null; if (ri !== MON.rinkK) { MON.rinkK = ri; RINK.setOwned(!!ri, ri); } 
```

What it uses of the page: the street as built (its frame, `regions` and its lowest height), `ESC.held` (the walk held while he skates, drives or has the league's page open), `escCtx` (the sound), `placeCamera`, and the camera. It adds no lamps and no shadows. It takes the
keys and the mouse only while he skates or drives, before the page's own listeners. `RINK.tick` must come after the walk's step in the frame, as change 6 has it. If anything in it fails it stops itself with one console error and puts him back on the pavement.
Nothing of it is built on the Van Wezel side.

The "Go to" button is made by `RINK.addViews` (change 7): **Ice rink**, under Broadway in the menu, on the Midtown side. `MIDTOWN.venues.rink.check({ inside: true })` builds the hall for the check even when he is far off; the plain row looks at the front and the figures, and the hall if it is there.

## 2. The money books

### assets/money/venue.js

Find:

```js
clubs: (await take('../venues/clubs/money.js')).makeBooks(await get('../venues/clubs/data.json'))
```

put in its place:

```js
clubs: (await take('../venues/clubs/money.js')).makeBooks(await get('../venues/clubs/data.json')), rink: (await take('../venues/rink/books.js')).makeBooks(await get('../venues/rink/data.json'))
```

### assets/money/own.js

Find:

```js
rates, clubs = null
```

put in its place:

```js
rates, rink = null, clubs = null
```

Find:

```js
  // ---- the day, and the two numbers of a finished one
```

put in its place:

```js
  // ---- the ice rink (assets/venues/rink/): each day's takings and costs from the day it is bought, by the date; and the jerseys, if he enters a team of his own
  const rinkHis = () => S.things['x:ice-rink'] ? S.things['x:ice-rink'].from : null, rinkTeam = () => { try { const j = JSON.parse(io.get('midtown.rink') || '{}'); return j && j.team && typeof j.team === 'object' ? j.team : null; } catch (e) { return null; } };
  const rinkGroups = (key, t) => rink && rinkHis() ? rink.groups(rinkHis(), key, t, rinkTeam()).map(g => group(g.id, g.name, g.note, g.lines.map(l => line(...l)))) : [];
  // ---- the day, and the two numbers of a finished one
```

Find:

```js
filmGroup(key, t), 
```

put in its place:

```js
filmGroup(key, t), ...rinkGroups(key, t), 
```

Find:

```js
    clubs: () => { sync(); return clubsHis(); },
```

put in its place:

```js
    rink: () => { sync(); return rinkHis(); },      // the date he bought the ice rink, or null: midtown.html tells the rink whose it is
    clubs: () => { sync(); return clubsHis(); },
```

### assets/money/catalogue.json

Find:

```json
"name": "An ice rink", "what": "Skating, hire and lessons", "price": 3500000, "week": 9000, "state": "coming"
```

put in its place:

```json
"name": "An ice rink", "what": "The Cold Shoulder, 2 Broadway, at the west end of the street: public skating, lessons, parties and a hockey league. The price is for the business; the space is rented", "price": 3500000, "week": 9000, "state": "ready"
```

If the clubs' argument has another beside it by then (the cinema's), add `rink` to the same lists; nothing else changes. `docs/money.md` wants a line pointing at `docs/venues-rink.md`.

The pure functions, for anybody else (`books.js`): `makeBooks(data).takings('YYYY-MM-DD', since, { t, team })` → `{ open, sold, income, cost, net, lines }`; `since` is `false`, `true` or the date it was bought; `t` the second of the day, for a day not over. `lines` are
`[[name, why, [[what, dollars in (or out, below nought)] …]] …]`. `groups(since, date, t, team)` is the same as the ledger wants it. In the page: `MIDTOWN.venues.rink.takings(date)`. The rent and the plant go by the hour, day and night; a session's money is counted when it starts; wages through the open hours.

## 3. The hook for owning it

`MIDTOWN.venues.rink.setOwned(true, '2027-01-09')`, or `(false)`. It may be called at any time and as often as you like. Before the date given it is still shut. Change 9 above calls it whenever the books are looked at.

## 4. The street towers

Nothing. The front stands on the face of the block called `the west end`, under Westgate One (`w1`), from the pavement to 14.5 m, over the old blank yellow billboard; the towers begin at 48 m. If that block is renamed or moved, change `front` in `data.json` and `U0`, `W0` in `plan.js`.

## 5. assets/city/people.js

**One mistake in it, worth putting right for the whole city.** In `cpPaintFar` (the paint of everybody further off than the middle distance) the line for hands comes before the line for legs and catches both, so **everybody far away has bare legs whatever trousers they have on**. Find:

```glsl
  if (zone > 2.5) return A0.rgb;
```

put in its place:

```glsl
  if (zone > 2.5 && zone < 3.5) return A0.rgb;
```

The rink does this for its own people already (in `folk.js`, on its own copy of the shader), so it does not wait for it. I have not touched the file, nor looked at the other crowds with the change in.

**The movements on skates** are in `moves.js` and are made into clips by `folk.js`, in a view of the library of its own; nobody has to add them. If they are ever wanted in the shared library, these are the fifteen: `stride`, `cross` (crossing over in a bend), `glide`, `wobble` (a beginner), `wall` (a hand on the boards),
`aid` (pushing a penguin), `spin`, `spiral` (one leg behind), `fall` (down, sat, a knee, up: 6.4 s), `h-stride`, `h-glide`, `h-ready` (with a hockey stick), `h-shot`, `g-ready`, `g-drop` (a goalkeeper). `AS` in the same file gives the nearest ordinary words.

If `Crowd` were exported, `folk.js` would not have to make a crowd of one to find it.
