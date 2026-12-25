# What the street festival wants from the game

Nothing outside this folder is edited here. The changes below were put into scratch copies of the page and of the books by a script that reads this file (main at 80c6b53: the clubs, the cinema, the rink and the hotel floors are in) and tried there.
**The page's lines and the books' lines belong together.** Each **Find** is in its file once, and none leans on another venue's line, so the order they go in does not matter.

## 1. midtown.html: 6 small changes

**1. The import, with the others at the top.** Find:

```js
import { attach as fohSalesAttach } from './assets/foh/sales/page.js';   // THE BARS AND THE STANDS (docs/foh-sales.md)
```

put in its place:

```js
import { attach as fohSalesAttach } from './assets/foh/sales/page.js';   // THE BARS AND THE STANDS (docs/foh-sales.md)
import { attach as festivalAttach } from './assets/venues/festival/page.js';   // THE STREET FESTIVAL (docs/venues-festival.md)
```

**2. What the page hands over, just before THE STREET's own handle.** Find:

```js
const STREET_API = {
```

put in its place:

```js
// THE STREET FESTIVAL (docs/venues-festival.md; assets/venues/festival/): Broadway shut for a weekend, a few times a year, once he has bought it (Money, Buy). On every other day it is a date looked at once a second
const FEST = festivalAttach({ THREE, renderer, scene, camera, requestRender: () => requestRender(), now: () => hsNowMs(), date: ms => urcDate(ms), street: () => stBuilt && { F: stBuilt.F, road: STREET.top - STREET.kerb }, uniforms: ST_U, streetShown: () => !!(stBuilt && stBuilt.shown), night: () => ST_U.k.value, quality: () => PERF.lite >= 1 ? 'low' : 'high', wait: () => BOOT.on,
  owner: () => MON.L && MON.L.own ? (MON.L.own.festival ? MON.L.own.festival() : null) : undefined, decided: () => { if (MON.L) { MON.L.forget(); MON_LIVE.all = false; } }, walking: () => walking, hold: v => { ESC.held = v; keys.clear(); } });
const STREET_API = {
  road: () => FEST.road(),      // null: open to traffic; else { u0, u1, … }: that part of Broadway is shut (THE STREET FESTIVAL). Anything with wheels asks here
```

**3. The walk: solid things.** Find:

```js
escHit(ox, oy, oz, dx, dy, dz, far), 
```

put in its place:

```js
escHit(ox, oy, oz, dx, dy, dz, far), FEST.hit(ox, oy, oz, dx, dy, dz, far), 
```

**4. Each frame.** Find:

```js
  if (ready && escTick(dt)) moving = true;                   // THE TRAPDOOR: loaded and run only near it, off this frame's dt
```

put in its place:

```js
  if (ready && escTick(dt)) moving = true;                   // THE TRAPDOOR: loaded and run only near it, off this frame's dt
  if (ready && FEST.tick(dt)) moving = true;                 // THE STREET FESTIVAL: on its own days only, off this frame's dt
```

**5. The handle, `MIDTOWN.venues.festival`, and the "Go to" buttons.** Find:

```js
  MIDTOWN.escape = ESC_API;                                  // THE ESCAPE ROOMS: .c, order(room, what), panel(), check()
```

put in its place:

```js
  MIDTOWN.escape = ESC_API;                                  // THE ESCAPE ROOMS: .c, order(room, what), panel(), check()
  MIDTOWN.venues = Object.assign(MIDTOWN.venues || {}, { festival: FEST }); { const own = STREET_API.check; STREET_API.check = () => FEST.aside(own); } FEST.addViews(VIEWS, go); FEST.load().catch(e => console.error('festival: not loaded —', e));      // THE STREET FESTIVAL
```

(`STREET_API.check` is wrapped because the street's check walks straight over the road from three theatre doors, and on a festival day the far row of stalls would stop it: it looks at the street without the fair. The festival's own check looks at the way out of every door with the fair up.)

**6. A row of `checkAll`.** Find:

```js
  ['street.towers', 'both', M => M.street.towers
```

put in its place:

```js
  ['venues.festival', 'both', M => M.venues.festival.check()],   // THE STREET FESTIVAL
  ['street.towers', 'both', M => M.street.towers
```

## 2. The traffic and the people on foot

**There is nothing to stop.** Broadway in the game has no cars on it and no passers-by of its own: `assets/city/traffic.js` is only in the city's own preview pages, and the only people out there are the theatres' audiences, who keep to the theatres' pavement (street w −0.5 to −3), which the festival leaves free.
So the hook is one line, for the day there is traffic: **`MIDTOWN.street.road()`** (change 2). It gives `null` while the road is open, else `{ u0, u1, day, phase }`: that stretch, in the street's own frame, is shut. Whoever adds cars asks it once a second: no car between `u0` and `u1`, none coming in; one already there drives out (the closure is put out at 4:30 am, so there is half an hour).
Whoever adds passers-by may send them down the road there, in the clear way, w −8.05 to −12.65.

## 3. The money books

### assets/money/venue.js

Find:

```js
own = makeOwn({ cat, street, venue: B && B[0], rates, 
```

put in its place:

```js
own = makeOwn({ cat, street, venue: B && B[0], rates, festival: (await take('../venues/festival/books.js')).makeBooks(await get('../venues/festival/data.json')), 
```

### assets/money/own.js

Find:

```js
export function makeOwn({ cat, street = null, venue = null, io, rates, 
```

put in its place:

```js
export function makeOwn({ cat, street = null, venue = null, io, rates, festival = null, 
```

Find:

```js
  // ---- the day, and the two numbers of a finished one
```

put in its place:

```js
  // ---- the street festival (assets/venues/festival/): its weekends from the day he bought it, and what he moved or added; never on an opening night (the page's OPENINGS, The Trapdoor's own)
  const festivalHis = () => S.things['x:street-festival'] || null, festivalNights = () => ['h1', 't2', 'vw', 'cm'].map(h => base.opens(h)).concat(venue && venue.opens || null).filter(Boolean), festivalDates = () => { try { return JSON.parse(io.get('midtown.festival') || 'null'); } catch (e) { return null; } };
  const festivalGroups = (key, t) => { const q = festivalHis(); if (festival && q) festival.calendar.openings(festivalNights()); return festival && q ? festival.groups(q.from, key, t, festivalDates()).map(g => group(g.id, g.name, g.note, g.lines.map(l => line(...l)))) : []; };
  // ---- the day, and the two numbers of a finished one
```

Find:

```js
filmGroup(key, t), 
```

put in its place:

```js
filmGroup(key, t), ...festivalGroups(key, t), 
```

Find:

```js
    filmingOn: key => {
```

put in its place:

```js
    festival: () => { sync(); const q = festivalHis(); return q && { from: q.from, openings: festivalNights() }; },      // { from: the date he bought it, openings: the opening nights it keeps clear of }, or null: midtown.html tells the festival whose it is
    filmingOn: key => {
```

### assets/money/catalogue.json

Find:

```json
"what": "Broadway shut to cars for a weekend: stalls, a stage", "price": 150000, "week": null, "earns": "about $25,000 clear each time it is held", "state": "coming"
```

put in its place:

```json
"what": "Four weekends a year Broadway is shut to cars: fifty stalls, a stage, a different festival each season. You can move them, or add a fifth", "price": 150000, "week": null, "earns": "about $9,000 clear each time it is held, some $30,000 a year; a wet one barely pays", "state": "ready"
```

`docs/money.md` wants a line pointing at `docs/venues-festival.md`.

The pure functions, for anybody else (`books.js`): `makeBooks(data).takings('YYYY-MM-DD', since, choices, { t })` → `{ open, visitors, income, cost, net, lines }`; `since` is `false`, `true` or the date it was bought; `choices` what is kept in `localStorage` under `midtown.festival`; `t` the second of the day, for a day not over.
`lines` are `[[name, why, [[what, dollars], …]], …]`. `groups(since, date, t, choices)` is the same as the ledger wants it. In the page: `MIDTOWN.venues.festival.takings(date)`.

## 4. The hook for owning it

The page is asked once a second by `owner` (change 2), so nothing hangs on `monBalance`. By hand: `MIDTOWN.venues.festival.setOwned(true, '2027-01-04')`, or `(false)`.

## 5. Asked of nobody, only said

- The theatres' own ticket sales and The Trapdoor's own visitors are not raised on festival days: their figures come from the people really drawn there. What the festival sends them is one small line in its own group.
- The street's light goes by the computer's clock, not by a clock put in with `?clock=` (`stTarget` uses `new Date()`), so a test at an odd hour wants `MIDTOWN.street.mode('night')`.
