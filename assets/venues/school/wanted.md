# What the theatre school wants from the game

Nothing outside this folder is edited here. Every change below was put into scratch copies of the page and of the books (main at 4699e85) by a script and tried there; what was tried is in the pull request. Until they are in, the game loads nothing of the school.

**The two parts belong together.** With the page's lines alone the door says "Coming soon" for ever. With the books' lines alone the school could be bought and could never be entered.

Each **Find** is in its file once (at 4699e85, before the clubs' and the cinema's own lines). Where those are in first, the few places all of us touch are said below.

## 1. midtown.html

**1. The import, with the others at the top.** Find:

```js
import { attach as fohSalesAttach } from './assets/foh/sales/page.js';   // THE BARS AND THE STANDS (docs/foh-sales.md)
```

put on the line after it:

```js
import { attach as schoolAttach } from './assets/venues/school/page.js';   // THE THEATRE SCHOOL (docs/venues-school.md)
```

**2. What the page hands over, just before THE STREET's own handle.** Find:

```js
const STREET_API = {
```

put on the line before it:

```js
// THE THEATRE SCHOOL (docs/venues-school.md; assets/venues/school/): The Quaverley School. A shut door with "Coming soon" until he buys it (Money, Buy)
const SCHOOL = schoolAttach({ THREE, renderer, scene, camera, canvas, side: () => SIDES.side, requestRender, now: () => hsNowMs(), date: ms => urcDate(ms), quality: () => PERF.lite >= 1 ? 'low' : 'high', street: () => stBuilt && { F: stBuilt.F, regions: stBuilt.regions, wB: stBuilt.wB, ground: STREET.top }, streetShown: () => !!(stBuilt && stBuilt.shown), night: () => ST_U.k.value, audio: () => escCtx(),
  sfx: (n, p) => { schoolSfx ??= import('./assets/escape-rooms/sfx.js').then(m => { schoolSfx.play = m.makeSfx(escCtx); }); if (schoolSfx.play) schoolSfx.play(n, p); }, onChosen: () => { if (MON.L) { MON.L.forget(); MON_LIVE.all = false; } },
  walk: { active: () => walking, hold: v => { ESC.held = v; keys.clear(); }, sit: (at, to) => { if (walking) setMode(false); tween = { t: 0, start: performance.now(), p0: camera.position.clone(), t0: orbit.target.clone(), p1: new THREE.Vector3(...at), t1: new THREE.Vector3(...to) }; },
    move: (p, y, v = 0) => { tween = null; camera.position.set(p[0], p[1] + 1.6, p[2]); camera.updateMatrixWorld(); if (!walking) setMode(true); player.pos.set(p[0], p[1], p[2]); player.vel.set(0, 0, 0); player.onGround = true; if (y !== undefined) { yaw = y; pitch = v; } placeCamera(); } } });
let schoolSfx = null;
```

**3. The walk: solid things. In `builtHit`; put the call between `escHit(…)` and `WW.grid` (if the clubs or the cinema are in, beside theirs).** Find:

```js
escHit(ox, oy, oz, dx, dy, dz, far), 
```

put straight after it, on the same line:

```js
SCHOOL.hit(ox, oy, oz, dx, dy, dz, far), 
```

**4. Nothing else is drawn while he is in it. In `vwMonCull`.** Find:

```js
  { const e = escCull(); if (e) return e; }                   // THE TRAPDOOR'S CULL
```

put on the line before it:

```js
  { const e = SCHOOL.cull(); if (e) return e; }               // THE THEATRE SCHOOL: in it, nothing else
```

**5. Where the camera is, for the street.** Find:

```js
function stWhere(p) {
```

put on the line after it:

```js
  if (SCHOOL.inside && p === camera.position) return 'in';       // THE THEATRE SCHOOL
```

**6. Each frame.** Find:

```js
  if (ready && escTick(dt)) moving = true;                   // THE TRAPDOOR: loaded and run only near it, off this frame's dt
```

put on the line after it:

```js
  if (ready && SCHOOL.tick(dt)) moving = true;               // THE THEATRE SCHOOL: its door on the street; its rooms once it is his
```

**7. The handle, `MIDTOWN.venues.school`, and the "Go to" button.** Find:

```js
  MIDTOWN.escape = ESC_API;                                  // THE ESCAPE ROOMS: .c, order(room, what), panel(), check()
```

put on the line after it:

```js
  MIDTOWN.venues = Object.assign(MIDTOWN.venues || {}, { school: SCHOOL }); SCHOOL.load().then(() => { SCHOOL.tick(0); SCHOOL.addViews(VIEWS, go); }).catch(e => console.error('school: not loaded —', e));      // THE THEATRE SCHOOL
```

**8. A row of `checkAll`.** Find:

```js
  ['street.towers', 'both', M => M.street.towers
```

put on the line before it:

```js
  ['venues.school', 'both', M => M.venues.school.check()],   // THE THEATRE SCHOOL
```

**9. Whose it is: asked whenever the books are looked at (once a second).** Find:

```js
const monBalance = () => MON.L.balance(monNow(), MON.store.buys);
```

put in its place:

```js
const schoolHis = () => { const o = MON.L.own && MON.L.own.school ? MON.L.own.school() : null, k = o ? o.from : ''; if (k !== MON.schoolK) { MON.schoolK = k; SCHOOL.setOwned(!!o, o ? o.from : null); } };      // (THE THEATRE SCHOOL: his from the day he buys it)
const monBalance = () => { schoolHis(); return MON.L.balance(monNow(), MON.store.buys); };
```

(If the clubs' lines are in, `monBalance` is already longer: keep it, put the `schoolHis` line before it, and add `schoolHis();` as the first thing inside its braces.)

What it uses of the page: the street as built (its frame and the named fronts), `ESC.held` (the walk held while the fees screen is open or a sheet is read), `escCtx` (the page's sound), `placeCamera`. It adds no lamps to the scene. Only the Midtown side has it. If anything in it fails it stops itself with one console error and puts him back on the pavement.

## 2. The money books

### assets/money/venue.js

Find:

```js
own = makeOwn({ cat, street, venue: B && B[0], rates, io: o.io || browserIo });
```

put in its place:

```js
own = makeOwn({ cat, street, venue: B && B[0], rates, io: o.io || browserIo, school: (await take('../venues/school/money.js')).makeBooks(await get('../venues/school/data.json')) });
```

### assets/money/own.js

Find:

```js
export function makeOwn({ cat, street = null, venue = null, io, rates }) {
```

put in its place:

```js
export function makeOwn({ cat, street = null, venue = null, io, rates, school = null }) {
```

Find:

```js
  // ---- the day, and the two numbers of a finished one
```

put in its place:

```js
  // ---- the theatre school (assets/venues/school/): each day's fees and costs from the day he bought it, by the date and by what he settled for each term
  const schoolHis = () => S.things['x:theatre-school'] || null, schoolTerms = () => { try { const j = JSON.parse(io.get('midtown.school.terms') || '{}'); return j && typeof j === 'object' && !Array.isArray(j) ? j : {}; } catch (e) { return {}; } };
  const schoolGroups = (key, t) => { const q = schoolHis(); return school && q ? school.groups(q.from, key, t, schoolTerms()).map(g => group(g.id, g.name, g.note, g.lines.map(l => line(...l)))) : []; };
  // ---- the day, and the two numbers of a finished one
```

Find:

```js
licenceGroup(key, t), filmGroup(key, t),
```

put in its place:

```js
licenceGroup(key, t), filmGroup(key, t), ...schoolGroups(key, t),
```

Find:

```js
    filmingOn: key => {
```

put in its place:

```js
    school: () => { sync(); return schoolHis(); },      // { from: the date he bought it }, or null: midtown.html tells the school whose it is
    filmingOn: key => {
```

### assets/money/catalogue.json

Find:

```json
"name": "A theatre school", "what": "Classes after school and at weekends", "price": 1200000, "week": 4500, "state": "coming"
```

put in its place:

```json
"name": "The Quaverley School, a theatre school", "what": "Dance, singing and acting classes after school and at weekends, a showcase each term, on Broadway across from The Trapdoor. You set the fees and the classes. The space is rented", "price": 1200000, "week": 4800, "earns": "about $4,800 a week over a year: a term week makes $9,000 to $14,000, a shut week in the holidays costs $20,000", "state": "ready"
```

If the clubs or the cinema are in first, `makeOwn`'s list and the call in `venue.js` are longer: add `school = null` and `school: …` at the end of each, and leave the rest.

A finished day never changes: a term can only be settled before it starts. Rent goes by the hour, open or shut; the rest of a day counts when its last class is over. **`week` for the Buy tab: $4,800.** `docs/money.md` wants a line pointing at `docs/venues-school.md`.

The pure functions, for anybody else: `makeBooks(data).day('YYYY-MM-DD', owned, choices)` → `{ open, kind, name, pupils, income, cost, net, lines }`; `owned` is `false`, `true` or the date it was bought; `lines` are `[[name, why, [[what, dollars], …]], …]`. `groups(from, date, seconds, choices)` is the same as the ledger wants it. In the page: `MIDTOWN.venues.school.takings(date)`.

## 3. The hook for owning it

`MIDTOWN.venues.school.setOwned(true, '2027-01-04')`, or `(false)`: at any time, as often as you like. Before the date given it is still shut. Change 9 above calls it.

## 4. The street towers

Nothing. The door stands in front of the shop under Alder & Vane (`s3`, `front at u -73`), below 5.1 m. If that front is renamed or moved, change `front` in `data.json`.

## 5. assets/city/people.js: one mistake to put right

At the far level of detail everybody's legs are painted as bare skin, whatever they are wearing, in every crowd in the game that has people beyond its `midDist`. In `cpPaintFar`, find:

```glsl
  if (zone > 2.5) return A0.rgb;
```

put in its place:

```glsl
  if (zone > 2.5 && zone < 3.5) return A0.rgb;
```

(Zone 3 is the hands; the legs are zone 4, and the rule for trousers on the next line but one was never reached.) The school puts it right for its own people in `folk.js`, and goes on working when `people.js` is mended.

Nothing else. The movements the city's people do not have (barre work, travelling steps, a routine, taps, singing, conducting, a scene, sitting on the floor, the piano, a bow, a mop) are made here in `moves.js` and kept in a private view of the library.
