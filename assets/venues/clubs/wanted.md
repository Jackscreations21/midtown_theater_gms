# What the two clubs want from the game

Nothing of theirs is edited here. Every change below was put in a scratch copy of the page and of the books (main at 5b91901) and tried there: both doors, a purchase through the books' own `buy`, walking in and down the
stair, sitting, booking, leaving, both rows of the check, and `tools/money-check.mjs`. Until they are in, nothing of the clubs is loaded by the game.

**The two parts belong together.** With the page's lines alone the doors stand there "Coming soon" for ever. With the books' lines alone they could be bought and could not be entered.

## 1. midtown.html

**1. The import, with the others at the top.** Find (once in the file):

```js
import { attach as fohSalesAttach } from './assets/foh/sales/page.js';   // THE BARS AND THE STANDS (docs/foh-sales.md)
```

put in its place:

```js
import { attach as fohSalesAttach } from './assets/foh/sales/page.js';   // THE BARS AND THE STANDS (docs/foh-sales.md)
import { attach as clubsAttach } from './assets/venues/clubs/page.js';   // THE TWO CLUBS (docs/venues-clubs.md)
```

**2. What the page hands over, just before THE STREET's own handle.** Find (once in the file):

```js
const STREET_API = {
```

put in its place:

```js
// THE TWO CLUBS (docs/venues-clubs.md; assets/venues/clubs/): The Crooked Stool and The Humming Wire. A shut door with "Coming soon" each until he buys them (Money, Buy)
const CLUBS = clubsAttach({ THREE, renderer, scene, camera, canvas, side: () => SIDES.side, requestRender, now: () => hsNowMs(), date: ms => urcDate(ms), quality: () => PERF.lite >= 1 ? 'low' : 'high', street: () => stBuilt && { F: stBuilt.F, regions: stBuilt.regions, wB: stBuilt.wB, ground: STREET.top }, streetShown: () => !!(stBuilt && stBuilt.shown), night: () => ST_U.k.value,
  sfx: (n, p) => { clubsSfx ??= import('./assets/escape-rooms/sfx.js').then(m => { clubsSfx.play = m.makeSfx(escCtx); }); if (clubsSfx.play) clubsSfx.play(n, p); }, onBooked: () => { if (MON.L) { MON.L.forget(); MON_LIVE.all = false; } },
  walk: { active: () => walking, hold: v => { ESC.held = v; keys.clear(); }, sit: (at, to) => { if (walking) setMode(false); tween = { t: 0, start: performance.now(), p0: camera.position.clone(), t0: orbit.target.clone(), p1: new THREE.Vector3(...at), t1: new THREE.Vector3(...to) }; },
    move: (p, y, v = 0) => { tween = null; camera.position.set(p[0], p[1] + 1.6, p[2]); camera.updateMatrixWorld(); if (!walking) setMode(true); player.pos.set(p[0], p[1], p[2]); player.vel.set(0, 0, 0); player.onGround = true; if (y !== undefined) { yaw = y; pitch = v; } placeCamera(); } } });
let clubsSfx = null;
const STREET_API = {
```

**3. The walk: solid things.** Find (once in the file):

```js
escHit(ox, oy, oz, dx, dy, dz, far), WW.grid
```

put in its place:

```js
escHit(ox, oy, oz, dx, dy, dz, far), CLUBS.hit(ox, oy, oz, dx, dy, dz, far), WW.grid
```

**4. Nothing else is drawn while he is in one.** Find (once in the file):

```js
  { const e = escCull(); if (e) return e; }                   // THE TRAPDOOR'S CULL
```

put in its place:

```js
  { const e = CLUBS.cull(); if (e) return e; }                // THE TWO CLUBS: in one of them, nothing else
  { const e = escCull(); if (e) return e; }                   // THE TRAPDOOR'S CULL
```

**5. Where the camera is, for the street.** Find (once in the file):

```js
function stWhere(p) {
```

put in its place:

```js
function stWhere(p) {
  if (CLUBS.inside && p === camera.position) return 'in';        // THE TWO CLUBS
```

**6. Each frame.** Find (once in the file):

```js
  if (ready && escTick(dt)) moving = true;                   // THE TRAPDOOR: loaded and run only near it, off this frame's dt
```

put in its place:

```js
  if (ready && escTick(dt)) moving = true;                   // THE TRAPDOOR: loaded and run only near it, off this frame's dt
  if (ready && CLUBS.tick(dt)) moving = true;                // THE TWO CLUBS: their doors on the street; their insides once they are his
```

**7. The handle, `MIDTOWN.venues.comedy` and `.music`, and the "Go to" buttons (under Broadway in the menu).** Find (once in the file):

```js
  MIDTOWN.escape = ESC_API;                                  // THE ESCAPE ROOMS: .c, order(room, what), panel(), check()
```

put in its place:

```js
  MIDTOWN.escape = ESC_API;                                  // THE ESCAPE ROOMS: .c, order(room, what), panel(), check()
  MIDTOWN.venues = Object.assign(MIDTOWN.venues || {}, { comedy: CLUBS.comedy, music: CLUBS.music, clubs: CLUBS }); CLUBS.load().then(() => { CLUBS.tick(0); CLUBS.addViews(VIEWS, go); }).catch(e => console.error('clubs: not loaded —', e));      // THE TWO CLUBS
```

**8. Two rows of `checkAll`.** Find (once in the file):

```js
  ['street.towers', 'both', M => M.street.towers
```

put in its place:

```js
  ['venues.comedy', 'both', M => M.venues.comedy.check()], ['venues.music', 'both', M => M.venues.music.check()],   // THE TWO CLUBS
  ['street.towers', 'both', M => M.street.towers
```

**9. Whose they are: told whenever the books are looked at (once a second).** Find (once in the file):

```js
const monBalance = () => MON.L.balance(monNow(), MON.store.buys);
```

put in its place:

```js
const monBalance = () => { const o = MON.L.own && MON.L.own.clubs ? MON.L.own.clubs() : null, k = JSON.stringify(o); if (o && k !== MON.clubsK) { MON.clubsK = k; CLUBS.comedy.setOwned(!!o['comedy-club'], o['comedy-club']); CLUBS.music.setOwned(!!o['music-club'], o['music-club']); } return MON.L.balance(monNow(), MON.store.buys); };      // (THE TWO CLUBS: his from the day he buys them)
```

What it uses of the page: the street as built (its frame and the named fronts), `ESC.held` (the walk held while the booking screen is open, or a sheet is read), `escCtx` (the page's sound), `placeCamera`. It adds no lamps.
Only the club of the side that is loaded is built: the comedy club on the Midtown side, the music club on the Van Wezel's. If anything in it fails it stops itself with one console error and puts him back on the pavement.

## 2. The money books

### assets/money/venue.js

Find (once in the file):

```js
own = makeOwn({ cat, street, venue: B && B[0], rates, io: o.io || browserIo });
```

put in its place:

```js
own = makeOwn({ cat, street, venue: B && B[0], rates, io: o.io || browserIo, clubs: (await take('../venues/clubs/money.js')).makeBooks(await get('../venues/clubs/data.json')) });
```

### assets/money/own.js

Find (once in the file):

```js
export function makeOwn({ cat, street = null, venue = null, io, rates }) {
```

put in its place:

```js
export function makeOwn({ cat, street = null, venue = null, io, rates, clubs = null }) {
```

Find (once in the file):

```js
  // ---- the day, and the two numbers of a finished one
```

put in its place:

```js
  // ---- the two clubs (assets/venues/clubs/): each night's takings and costs from the day they are bought, by the date and by the acts he books
  const clubsHis = () => { const o = {}; for (const id of ['comedy-club', 'music-club']) if (S.things['x:' + id]) o[id] = S.things['x:' + id].from; return o; }, clubBooked = () => { try { const j = JSON.parse(io.get('midtown.clubs.bookings') || '{}'); return j && typeof j === 'object' && !Array.isArray(j) ? j : {}; } catch (e) { return {}; } };
  const clubGroups = (key, t) => clubs ? clubs.groups(clubsHis(), key, t, clubBooked()).map(g => group(g.id, g.name, g.note, g.lines.map(l => line(...l)))) : [];
  // ---- the day, and the two numbers of a finished one
```

Find (once in the file):

```js
licenceGroup(key, t), filmGroup(key, t),
```

put in its place:

```js
licenceGroup(key, t), filmGroup(key, t), ...clubGroups(key, t),
```

Find (once in the file):

```js
    filmingOn: key => {
```

put in its place:

```js
    clubs: () => { sync(); return clubsHis(); },      // { 'comedy-club': the date he bought it, … }: midtown.html tells the clubs whose they are
    filmingOn: key => {
```

### assets/money/catalogue.json

Find (once in the file):

```json
"what": "A stage, a bar and a band most nights", "price": 1500000, "week": 6500, "state": "coming"
```

put in its place:

```json
"what": "The Humming Wire, 345 Broadway, across the street from Carol Morsani Hall: a stage, a bar and a band most nights. You book the acts", "price": 1500000, "week": 5900, "state": "ready"
```

Find (once in the file):

```json
"what": "Two shows a night, two drinks a head", "price": 800000, "week": 3800, "state": "coming"
```

put in its place:

```json
"what": "The Crooked Stool, 64 Broadway, down the stairs: two shows a night, two drinks a head", "price": 800000, "week": 4300, "state": "ready"
```

The rent and the other daily costs go by the hour, open or shut; the night's own money is counted at 10:30 pm. The first night is the day he buys. **`week` for the Buy tab**: $4,300 for the comedy club and $5,900 for the
music club with the club's own booker choosing; about $11,000 if he always takes the best forecast. `docs/money.md` wants a line pointing at `docs/venues-clubs.md`.

The pure functions, for anybody else: `makeBooks(data).takings('comedy' | 'music', 'YYYY-MM-DD', owned, bookings)` → `{ open, sold, income, cost, net, lines }`; `owned` is `false`, `true` or the date it was bought; `lines` are
`[[name, why, [[what, dollars], …]], …]`. `groups(things, date, seconds, bookings)` is the same as the ledger wants it. In the page: `MIDTOWN.venues.comedy.takings(date)`.

## 3. The hook for owning one

`MIDTOWN.venues.comedy.setOwned(true, '2027-01-09')`, or `(false)`; the same for `music`. It may be called at any time and as often as you like. Before the date given the club is still shut. Change 9 above calls it.

## 4. The street towers

Nothing. The doors stand in front of the shops under Dunmore Chambers (`s2`) and The Merrow Hotel (`s19`), below 5.1 m or clear of the towers' faces. If either front is renamed or moved, change `front` in `data.json`.

## 5. assets/city/people.js

Nothing. The musicians', comics' and crowd's movements are made here from its exported `_internal` and kept in a private view of its library. If `Crowd` were exported, `folk.js` would not have to make a crowd of one to find it.
