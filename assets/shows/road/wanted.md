# The road and the game

Wired in on 24 December 2026: these seven places in `midtown.html` (look for `ROAD`). Nothing in the money's files had to change.

1. After `import { attach as rinkAttach } …`:

```js
import { attach as roadAttach } from './assets/shows/road/page.js';   // THE ROAD: the tours' second sets and trucks, the filming nights (docs/shows-road.md)
```

2. In the walk's ray (`const door = Math.min(doorsHit(…`), after `RINK.hit(ox, oy, oz, dx, dy, dz, far), `:

```js
ROAD.hit(ox, oy, oz, dx, dy, dz, far), 
```

3. Just before `// THE ICE RINK (docs/venues-rink.md; assets/venues/rink/): The Cold Shoulder, …`:

```js
// THE ROAD (docs/shows-road.md; assets/shows/road/): the second set of a show he has sent on tour, in its dock and out into the trucks; the cameras in the house on a filming night
const ROAD = roadAttach({ THREE, renderer, scene, camera, side: () => SIDES.on ? SIDES.side : 'all', requestRender, now: () => hsNowMs(), date: ms => urcDate(ms), wait: () => BOOT.on, own: () => MON.L && MON.L.own || null, hall: () => CMH.root && CMH.at ? CMH.root.matrixWorld : null, floor: (x, y, z) => rayDown(x, y, z), grid: () => col,
  audience: h => h === 'vw' ? vwAud : MDA.houses[h] && MDA.houses[h].ready ? MDA.houses[h] : null, planner: () => mdaPlan, walker: () => colPlayer });
```

4. Before `  MIDTOWN.venues = Object.assign(MIDTOWN.venues || {}, { rink: RINK });`:

```js
  MIDTOWN.shows = Object.assign(MIDTOWN.shows || {}, { road: ROAD });      // THE ROAD
```

5. In `CHECK_ALL`, after the `venues.rink` row:

```js
  ['shows.road', 'both', M => M.shows.road.check()],   // THE ROAD
```

6. In the frame, after `if (ready && RINK.tick(dt)) moving = true; …`:

```js
  if (ready && ROAD.tick(dt)) moving = true;                 // THE ROAD: touring stock, trucks and cameras, only on the days there are any
```

7. The Skip to box, in `uskBuild`: replace `const list = VW_NATIVE ? uskList().concat(wclkList()) : wclkList();` with

```js
  const list = (VW_NATIVE ? uskList().concat(wclkList()) : wclkList()).concat(ROAD.skips());
```

## The money's files

No change is needed. The tours are read through what the books already give out: `bought()` (the day a tour was bought), `tours({ key, t })` (`ready`, and the trip going or booked on that day, asked again from the end of each trip), `filmingOn(date)`.

**A note for the money helper, nothing changed:** the seats held off sale on a filming night are 18 of house 1's 325, 18 of Theatre 2's 330, 52 of the Van Wezel's 1,778 and 47 of Carol Morsani's 2,551. The books still sell them that evening. `MIDTOWN.shows.road.films.seatsKilled('vw')` gives the number.

## What it uses of the page

The books (`MON.L.own`), the clock (`hsNowMs`), Carol Morsani Hall's matrix, `rayDown` (the cable lies on the floor it finds), `BOOT.on`, `colPlayer` (what stands there stops him and nobody else: the audience's ways are not measured against it), and each house's audience record: house 1, Theatre 2 and Carol Morsani are planned again for that evening, and only that one, with `reach` shortened by the held seats while the planning lasts (`planFor`, `mdaPlan`), so every other question about their seats has its usual answer; the Van Wezel's people who had them are taken out of `people`. Both are put back when the covers come off. On a load-out morning a few triangles of the page's own walls are left out of the drawing (`cuts.js`: the lane's far wall, the scene store's shutter, the back lane's wall) and put back after. While they are out of the picture they are out of the walk's grid as well (`grid.js`: `Y0` and `Y1` of those triangles in `col`, put back after; a grid built again meanwhile is looked through again).
