# What the bars and the stands want from the game

Two helpers' files are named here; neither is touched by this folder. Tried exactly as written in a copy of the page and of `ledger.js` (main at a069754).

## 1. midtown.html: 8 small changes

Each **Find** is in the page once. Nothing else is needed: the module loads its own files, builds a lobby when the camera first comes near it, and stops itself (one console error) if anything in it
fails, so it can never stop the page's frame.

**1. The import.** Find:

```js
import { TransformControls } from 'three/addons/controls/TransformControls.js';
```

put in its place:

```js
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { attach as fohSalesAttach } from './assets/foh/sales/page.js';   // THE BARS AND THE STANDS (docs/foh-sales.md)
```

**2. What the page hands over, and the handle `MIDTOWN.foh.sales`.** Find:

```js
const FOH_API = { spec: FOH,
```

put in its place:

```js
// THE BARS AND THE STANDS (docs/foh-sales.md; assets/foh/sales/): bars, sweets and merchandise in the lobbies, their staff, and the audience's trips to them
const FOHS = fohSalesAttach({ THREE, renderer, scene, camera, FOH, get CMH() { return CMH; }, get MDA() { return MDA; }, side: () => SIDES.side, inBox: fohIn, requestRender, colliderStale, buildCollider, rayH, clock12: m => clock12(m), warm: () => t2Warm(),
  kit: async () => FOH.kit ||= (await import('./assets/front-of-house/kit.js')).makeKit(THREE, renderer, { outdoor: false, onTexture: requestRender }), now: () => hsNowMs(), minute: ms => urcMin(ms), date: ms => urcDate(ms), ms: iso => hsMs(iso), line: h => hsLine(h), windows: (h, d, ms) => hsWindows(h, d, ms), why: h => opDark(h) ? opWords(h) : 'No show today',
  path: p => vwAudPath(p), points: P => vwAudPts(P), place: (P, s, lat, o) => vwAudPlace(P, s, lat, o), lateral: (p, s) => vwAudLat(p, s), where: (p, t) => mdaWhere(p, t), unseat: (H, P) => mdaUnseat(H, P), ready: H => H.avail() && mdaBuildNow(H), perf: (H, ms) => mdaPerf(H, ms), planOf: (H, p) => mdaPlan(H, p), suspend: n => { OPN.suspend += n; },
  vwAud: () => vwAud, send: (A, p, from) => vwAudSend(A, p, from), ring: (A, s, p) => { const G = A.sides[p.side]; return G && s.ap !== undefined ? [[s.x, VWF.floor, s.z, 0], ...vwAudArc(VWA.route.ringR, s.ap, G.cornerPhi, VWF.floor, VWA.ways.ring), ...G.corr.filter(c => c.s > 28).map(c => c.pt)] : null; }, intervalLength: () => UND.d.int.seconds, wrongWay: () => WW.on });
const FOH_API = { sales: FOHS, spec: FOH,
```

**3. Each frame.** Find:

```js
  if (ready && fohTick(dt)) moving = true;
```

put in its place:

```js
  if (ready && FOHS.tick(dt)) moving = true;                 // THE BARS AND THE STANDS: open, served and shut by the clock, drawn only near
  if (ready && fohTick(dt)) moving = true;
```

**4. The Van Wezel's audience: as somebody comes through a gate, do they stop for something first?.** Find:

```js
  p.archS = E.archS; p.s = 0;
  let spot = p.spot;
```

put in its place:

```js
  p.archS = E.archS; p.s = 0; FOHS.vwPick(A, p);               // (THE BARS AND THE STANDS: some stop for something first)
  let spot = p.spot;
```

**5. The Van Wezel: somebody at their standing place goes on to a counter.** Find:

```js
p.pos.yaw = (p.spot ? p.spot.yaw : -vwAudPhi(p.pos.x, p.pos.z)) + p.look * 1.4; p.path = null; A.waiting.push(p); }
```

put in its place:

```js
p.pos.yaw = (p.spot ? p.spot.yaw : -vwAudPhi(p.pos.x, p.pos.z)) + p.look * 1.4; p.path = null; if (!FOHS.vwJoin(A, p)) A.waiting.push(p); }
```

**6. The Van Wezel: those at a counter, by the audience's own clock.** Find:

```js
  for (const p of A.people) {
    if (p.state !== 'toWait' && p.state !== 'toSeat'
```

put in its place:

```js
  moved = FOHS.vwStep(A, dt) || moved;                         // (at a counter, or with what they bought)
  for (const p of A.people) {
    if (p.state !== 'toWait' && p.state !== 'toSeat'
```

**7. The Van Wezel's interval: a stand-about that has become a trip.** Find:

```js
p.intYaw = mv ? null : q.yaw + p.look * 1.4; changed = true;
```

put in its place:

```js
p.intYaw = mv ? null : q.yaw + p.look * 1.4; changed = true; if (q.sale && T >= q.tOut + q.walk && T < q.tBack) FOHS.vwInterval(q, T);
```

**8. A row of `checkAll`.** Find:

```js
  ['menu', 'both', M => M.menu.check()],
```

put in its place:

```js
  ['foh.sales', 'both', M => M.foh.sales.check()],   // THE BARS AND THE STANDS
  ['menu', 'both', M => M.menu.check()],
```

What it uses of the page's people: the audiences' own bodies and plans (`MDA.houses.*.plan`, whose people it gives trips inside their own waits; `vwAud` and its interval list), `vwAudPath`, `vwAudPts`, `vwAudPlace`,
`vwAudLat`, `mdaWhere`. The staff are `assets/city/people.js` crowds in its own `waiter` and `usher` clothes. What stands on the floor goes into the walk's grid as plain unseen boxes inside each lobby's own
group. Standing places inside a stand, a lane or a table are taken off house 1's, Theatre 2's and Carol Morsani's lists, and moved to the end of the Van Wezel's.

## 2. The money books

**`assets/money/ledger.js`**, four places:

```js
export function makeLedger({ rates, houses, venue = null, start = rates.start.date, sponsors = null, sales = null }) {        // + sales
// in show(), after `at = clock12(C)`:
, more = sales ? sales.lines({ house: h, date: key, curtain: C, matinee, sold: n, seats: Q.sell.of === 'reach' ? Q.reach : Q.seats, reach: Q.reach, k }).map(l => line(...l)) : []
// at the end of show()'s `lines`: [ …tickets, …running the show, ...more ]
// in print: …, venue && venue.print, sales && sales.print]
```

**Where a ledger is made** (`monLoad` and `monCheck` in `midtown.html`, `tools/money-check.mjs`, `tools/money-days.mjs`): hand it `sales`.

```js
const { makeSales } = await import('./assets/foh/sales/takings.js'), sales = makeSales(await fetch('assets/foh/sales/rates.json').then(r => r.json()));      // pure: no page, no three.js
```

The lines that come, at each performance (all counted at curtain up, as the tickets are): **Bar and snacks**, **Merchandise**, **Premium seats** (only the difference from the band the books already sell the seat
in), **Rush tickets**, and one cost line, **Running the bar and the stands**: drink and food at 24% of the bar, goods at 38% of the merchandise, bar staff $24 an hour for 4.5 hours, sellers $21 for 5, 12% payroll tax,
card fees 3%, and royalties and ticket fees on the premium and rush seats at the house's own rate. Nothing is counted before `opened` in `assets/foh/sales/rates.json` (24 December 2026): **put the day this is merged there**.

| A Wednesday (20 January 2027) | Bar | Merchandise | Premium | Rush | Costs | Left |
|---|---|---|---|---|---|---|
| House 1 | $1,641 | $1,575 | $3,230 | $343 | $2,778 | $4,011 |
| Theatre 2 | $805 | $584 | $713 | $175 | $1,619 | $658 |
| Van Wezel | $6,802 | $2,606 | $4,284 | $1,575 | $4,634 | $10,633 |
| Carol Morsani | $10,489 | $4,100 | $10,756 | $2,028 | $8,493 | $18,880 |

`docs/money.md` says "Not in it: tax, theatre bars and merchandise": that line wants changing.

**Optional: rush buyers in seats.** The rush tickets are extra people; the houses do not draw them yet. In `mdaPlan` and `cmaPlan`, `Math.round(seats.length * fill)` could add
`MIDTOWN.foh.sales.rushFor(perf)`; I have not made that function, because the books' own count of the people in the seats would then have to add them too.

## 3. For later

- The Van Wezel's chalk boards (`the show dress`) have drinks of their own names and prices; the books charge the Midtown board's. The merchandise prices there do agree.
- Wrong Way is not on the timetable, so the books count nothing for it; its sign and shirts' prices are ready.
