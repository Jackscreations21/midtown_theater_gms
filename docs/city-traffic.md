# The city's cars and traffic

Status: **a module and a test page; not in the game yet.** Jack (2026-12-22): "have a helper start on making cars that you
can drive and simulated traffic. make it so at difffernt times it will be more cars on the road", and later "make sure there
are stoplights and lines on the roads". Next after this, not built here: "people will actuall drive to placses and do
stuff … people actuall drive to the theaterr" — the trip API below is made for that.

| file | what |
|---|---|
| `assets/city/traffic.js` | the road graph, the simulation, the player's car, the drawing, the sound, the checks |
| `assets/city/car-models.js` | the eight car types, built in code (no downloads), one shared material |
| `city-drive.html` | the test page: `http://localhost:8080/city-drive.html` |

## The test page

The map's roads and water flat in 3D, downtown's blocks as plain massing with windows, bridges raised on piers, traffic
running, a time-of-day slider (12-hour readout), weekday/weekend, a play speed (×1, ×60, ×300, paused), buttons to jump to
a downtown junction, downtown, a bridge, the expressway and a suburb, a mini-map of traffic density (the whole city, or 3.2
km round you), and readouts (cars simulated near / far / parked, cars drawn, frame time, the traffic's own ms, draw calls).

URL: `?hour=17.5` `?weekend=1` `?view=junction|downtown|bridge|expressway|suburb` `?drive=1` (in a car at once)
`?type=suv` `?garage=saloon&paint=9` (one type close up, traffic held still) `?hud=0` `?checks=1` `?seed=2`
**`?kit=1`**: the streets kit's ground (`assets/city/streets.js`: textured roads, kerbs, markings, trees, lamps, signal
masts) round downtown instead of the page's flat roads, with the kit's signal heads driven by this traffic (below).

`window.CITY_TRAFFIC.check()` runs the checks and shows the table (about 25 s).

### Driving

| | keyboard | gamepad (standard) |
|---|---|---|
| get in / out | F (the nearest car within 40 m, or a new one in the nearest lane) | — |
| throttle / brake | W S or ↑ ↓ (hold brake when stopped to reverse) | right / left trigger |
| steer | A D or ← → | left stick |
| handbrake | Space | A |
| horn | H | B |
| camera (chase / bonnet) | C | Y |
| lights (auto at dusk, then manual) | L | — |
| indicators | Q E | — |

The handling: a bicycle model with power-limited acceleration (each type's mass, kW and top speed), drag and rolling
resistance, brakes up to ~0.9 g, reverse, steering lock that falls with speed (full lock at walking pace, about a sixth of
it at 65 mph), the grip limited (ask too much and the car slides; the handbrake lets the rear step out), body roll and
pitch on springs, and the speedometer in mph. It collides with downtown's block outlines, the theatres and the street's
fronts (pushed out, speed into the wall removed), the seawall (you cannot drive into the water), bridge rails, kerbs
downtown (hit one fast and you bounce off, slowly and you mount it), and other cars (oriented boxes; a car you hit stops and
puts its hazards on). Traffic reacts to you: you are an obstacle in its path, it will not change lanes into you, and it
honks after a long wait behind you. The chase camera is a spring arm that looks a little into a slide and widens with
speed; the bonnet camera rolls with the body. At night the player's car has two real spotlights for headlights.

**Nobody has felt the handling or heard the sound** (this was built and checked headless). What was done instead: the
inputs are real cars' figures (mass, power, top speed, about 1 g of grip), and a scripted drive (throttle held, a
steer) was run and pictured: 22 mph after ~3 s from rest in a downtown avenue. Acceleration times were not measured. Jack's first drive is the real test; the tuning lives in `TYPES` (mass,
power, grip, maxSteer) and `PlayerCar.physics`.

## The cars

Eight types: saloon, hatchback, SUV (roof rails), pickup (open bed), van, taxi (yellow, roof sign lit at night), bus
(window pillars, doors, destination blind), delivery lorry (cab and box). Each is lofted in code: a lower body swept
through a superellipse section (rounded flanks, flat bonnet with crisp shoulders, a character line), its sill cut up
round each wheel for the arches, a greenhouse on top (glass, body-coloured roof and A/C pillars, black B-pillars and frit),
headlamps, tail lamps, front and rear indicators, grille, plates, mirrors, door shut-lines, and lathed tyres with
five-spoke alloys. Paint from 20 colours (fleet whites for vans and lorries). ~8.8k triangles near, ~700 far.

One material for everything (`carMaterial`): each vertex has a `part` (paint, trim, glass, chrome, lamps, sign, plate,
tyre, cargo) and each instance a `paint` colour and a `lamp` vec4 (headlights, brake, left, right), so a whole type is one
draw call and every car's lamps light on their own. Two levels of detail per type (near ≤ 150 m with spinning, steered
wheels and a soft contact shadow; far as low-poly bodies with the wheels baked), and at night head- and tail-light points
out to 6 km.

**Downloads.** Jack allowed CC0 models from Kenney, Quaternius, Poly Haven and ambientCG while this was being built. None
was fetched: the Kenney and Quaternius car kits are low-poly and stylised, the blocky look Jack has turned down, and Poly
Haven and ambientCG have no cars to speak of. Nothing in this PR is downloaded.

## How it works

**The road graph** (`buildRoadGraph(map)`, ~80 ms): the map's 23 outline roads plus the downtown grid expanded from its
rule (43 lines; the theatre superblock's streets split at Broadway as `city-map.html` does). Every crossing and every end
that lands on another road becomes a junction (hits within 25 m are one junction, so Broadway's diagonal crossings by a
grid corner make a Times-Square-like six-way). Between junctions, edges; each edge gives one or two **links** (one
direction) with lanes:

| class | lanes each way | lane | median | parking | limit |
|---|---|---|---|---|---|
| expressway (40 m) | 3 | 3.65 m | 6 m | — | 65 mph |
| arterial (30 m) | 2 | 3.4 m | 3.4 m painted | — | 45 mph |
| causeway (24 m) | 2 | 3.5 m | 1.2 m | — | 45 mph |
| Broadway (22 m, the game's 12 m road) | 1 | 3.5 m | — | 2.5 m both kerbs | 25 mph |
| avenue (30 m) | 2 | 3.3 m | double yellow | 2.5 m both kerbs | 25 mph |
| main (20 m) | 1 | 3.5 m | — | — | 35 mph |
| street (18 m) | 2, **one-way**, alternating as Manhattan's | 3.2 m | — | 2.4 m both kerbs | 25 mph |

Bayfront Drive and Orange Boulevard (the grid's edge lines) are two-way arterials. Links stop short of a junction by the
crossing road's half-width (more for Broadway's 16° crossings, until the two carriageways are clear of each other).
**Movements** at a junction (straight, left, right; U-turns only at dead ends and the map's edge): right turns from the
right lane, lefts from the left, straight lane for lane — the lanes on a multi-lane road are shared turn lanes (left lane:
left or straight). Each lane-to-lane movement is a **connector**, a cubic Bézier with its own speed from its tightest
radius. **Bridges**: where a road with named bridges is over open water, it rises to 6.5 m (ramps of ~100 m) and humps 9 m
more over the channel of long spans. **The expressway's crossings are interchanges**: the other road rises over it (7.5 m),
through traffic on both never stops, and right-turn slip roads join them (drawn as ramps).

**Control**: downtown, a signal at every junction (70 s cycle, the bigger road's green 1.6× the other's, amber 3.5 s, all
red 1.5 s), timed as a **green wave** along Broadway (and along the avenues elsewhere downtown) at 25 mph; side streets
ending at Broadway are stop-and-give-way instead (signals there gridlocked Broadway's single lane); outside downtown, signals
where arterials cross (80–96 s cycles), stop signs on the minor road, all-way stops where equals meet. The signal state is a
pure function of the sim clock, so it costs nothing to look up, far or near. Signal heads (a kerb pole and a mast arm over
the far lane), stop signs, stop lines and crossings are drawn.

**Kerb parking and car parks**: 20,204 kerb spaces (every 6.5 m along links with a parking lane), and 59 car parks (one per
district at the road nearest its middle, and four theatre garages: Midtown, Van Wezel, Carol Morsani, Curtain Square).

**Two layers of cars**, one pool (structure of arrays, 60,000 slots, no per-frame allocation in the step):

- **Near** (links within 400 m of the focus — the camera, or the car you drive): the Intelligent Driver Model per car (by
  type: acceleration, braking, headway, standstill gap, a driver factor), slowing for turns, lane changes (mandatory to
  reach a turn's lane, and discretionary to pass a slow car; a "ghost" stays in the old lane until the car is mostly
  across), junctions by **reservation** (a car asks a junction for its connector when it can still stop comfortably; it
  gets it only if the light allows, nothing on a crossing or merging path holds the box, no higher-ranked car is about to
  arrive on a conflicting path — straight beats a permissive left, the major road beats the minor — and there is room on
  the far side for it, so nobody blocks the box), stop signs (stop first), amber (stop if you comfortably can), pulling
  into and out of kerb spaces, and a hard floor that never lets a car come within half a metre of the one ahead. The body
  sits on the chord between points ahead of and behind its middle on its path, so a bus cuts a corner rather than swinging
  its tail into the next lane.
- **Far** (everything else, the whole 13 × 25 km): queues per lane moving at the road's flow speed (slower as demand rises),
  stopping at red lights, keeping 2.5 m apart, gliding across junctions to the next link by the same movement weights. Cars
  move between the layers as links enter and leave the near zone (with 90 m of hysteresis); both are drawn the same way at
  that distance, so nothing pops.

**Demand** sets each link's share of cars: `CLASSES[c].density` (cars per km per lane at the peak) × `demand(hour,
weekend, zone)`. Far links are topped up or thinned a slice at a time (driveways and car parks); near links only where you
cannot see it (more than 160 m off and out of view). A near link already over 1.2× its share takes no more far cars, and
drivers avoid near links that are over their share. A car stuck at a line for 40 s tries another way out; one stuck 2
minutes out of sight leaves the road (a driveway): the jam breaker. `setTime(date, { snap: true })` refills the whole city
for a new hour at once (for the game's "skip to" and fast travel).

### The demand curve

Per cent of a road's peak density, weekdays (and weekends for two zones). The theatre district adds the theatres' bumps:
arrivals 30–75 minutes before each curtain (Hamilton 8:00 pm, The Understudy 7:30, The Heist 7:00, Beetlejuice 7:30) and
the let-outs as each show ends; weekend matinees too. Other downtown zones get half the bump.

| time | suburbs | the Exchange (towers) | theatre district | industrial | suburbs, weekend | theatre district, weekend |
|---|---|---|---|---|---|---|
| 12:00 am | 10 | 7 | 10 | 4 | 16 | 18 |
| 1:00 am | 6 | 4 | 6 | 2 | 11 | 13 |
| 2:00 am | 4 | 3 | 4 | 2 | 8 | 9 |
| 3:00 am | 3 | 2 | 3 | 1 | 5 | 5 |
| 4:00 am | 4 | 3 | 4 | 2 | 4 | 5 |
| 5:00 am | 10 | 7 | 10 | 4 | 4 | 5 |
| 6:00 am | 29 | 20 | 29 | 13 | 8 | 9 |
| 7:00 am | 63 | 49 | 64 | 35 | 11 | 13 |
| 8:00 am | 75 | 74 | 80 | 63 | 20 | 23 |
| 9:00 am | 62 | 76 | 69 | 71 | 30 | 35 |
| 10:00 am | 53 | 77 | 62 | 77 | 42 | 49 |
| 11:00 am | 54 | 80 | 64 | 80 | 53 | 62 |
| 12:00 pm | 64 | 94 | 75 | 94 | 58 | 78 |
| 1:00 pm | 61 | 90 | 72 | 90 | 63 | 97 |
| 1:30 pm | 60 | 88 | 70 | 88 | 63 | 110 |
| 2:00 pm | 60 | 88 | 70 | 88 | 62 | 89 |
| 3:00 pm | 60 | 88 | 70 | 88 | 61 | 83 |
| 4:00 pm | 71 | 104 | 84 | 104 | 59 | 70 |
| 4:30 pm | 75 | 102 | 87 | 99 | 56 | 96 |
| 5:00 pm | 82 | 101 | 92 | 95 | 55 | 82 |
| 5:30 pm | 81 | 90 | 89 | 80 | 53 | 79 |
| 6:00 pm | 74 | 81 | 95 | 62 | 49 | 73 |
| 6:30 pm | 63 | 79 | 112 | 43 | 47 | 101 |
| 7:00 pm | 52 | 66 | 105 | 29 | 46 | 104 |
| 7:30 pm | 46 | 42 | 68 | 20 | 43 | 70 |
| 8:00 pm | 40 | 29 | 42 | 18 | 42 | 49 |
| 9:00 pm | 34 | 30 | 48 | 15 | 38 | 57 |
| 10:00 pm | 26 | 38 | 66 | 12 | 34 | 78 |
| 10:30 pm | 22 | 27 | 46 | 10 | 31 | 59 |
| 11:00 pm | 18 | 23 | 40 | 8 | 25 | 50 |

The curve is `DEMAND` (keypoints by hour, zone multipliers) and `SHOWS` in `traffic.js`; `demand(h, weekend, zone)` and
`demandTable(zone)` return it; `T.setShowTimes(shows)` lets the game hand in its real timetable.

## The API

```js
import { createTraffic, Traffic, buildRoadGraph, roadMeshes, demand, clock12 } from './assets/city/traffic.js';
const T = await createTraffic({ scene, camera, map, seed: 1, y0: 0.71 });   // y0: the road surface's height in the game
// each frame (dt from the frame clock):
T.update(dt, { focus: { x, z }, camera });
T.setTime(date, { snap });            // a Date (weekday/weekend from it) or an hour number; snap refills the city
T.enterCar({ x, z }, { radius, type }) // the walk code's "get in": the nearest car (or a new one) → the PlayerCar
T.exitCar()                           // → { x, y, z, heading } where the driver steps out; the car stays as an obstacle
T.player.updateCamera(camera, dt);  T.player.bindKeyboard(window);  T.player.speedMph
T.sound.enable() / T.sound.mute(true) // WebAudio; off until a click enables it
T.check() → { pass, rows }            // the table below
```

**Trips** (for "people drive to the theatre"):

```js
const trip = T.tripRequest({
  from: 'lot-southside' | { x, z } | { lot: id },   // a car park, or the one nearest a point
  to:   { x, z } | 'garage-vanwezel',               // a point → the nearest free kerb space within `radius` (350 m), else the nearest car park
  depart: 19.0,                                      // the hour (or a Date)
  kind: 'theatre', type: 'suv',                      // a label; the car type (optional)
  onDepart: trip => {}, onArrive: ({ trip, space, lot, hour, time }) => {},
});
```

The trip reserves its space at once, routes by Dijkstra over the links (travel time plus junction penalties), leaves its car
park at the depart time (waiting for a gap), follows its route in either layer, re-routes if it misses its space or sits in a
jam, and parks: near you it pulls in to the kerb (3.5 s); far away it is simply parked. `T.parkedRegistry()` lists the kerb
spaces held by trips and the car parks' counts; a trip's parked car is drawn whenever you come near its space, in its own
type and colour. `T.lots` and `T.spaces` are the car parks and kerb spaces (`{ link, s, side, occ: 0 free | 1 the hour's
parkers | 2 a trip }`).

## The streets kit's signals (main's `assets/city/streets.js`)

`T.bindStreetSignals(chunk)` takes a chunk from `STREETS.buildGround(...)` and drives its signal heads from these phases
every frame (`chunk.setSignal(i, 'red' | 'amber' | 'green')`). Each kit head faces the drivers coming at it across the
junction, so it shows the light of this graph's approach (at the nearest signalled junction within 30 m) whose direction of
travel runs into its face. Measured on the four chunks round the test page's downtown junction: **305 of 347 heads
matched**; the 42 others are switched off: they are at kit junctions this graph has no signal at — the side streets ending
at Broadway (stop-and-give-way here) and the kit's generated local streets. `T.unbindStreetSignals(chunk)` when a chunk is
disposed. With `?kit=1` and `y0: 0.71` (the kit's `LEVEL.road`) the cars sit in the kit's drawn lanes and kerb lanes;
the picture `city-cars-junction-kit-530pm.png` shows them lining up.

## The checks (all pass, 2026-12-22, headless Chrome)

| check | result |
|---|---|
| lane graph strongly connected | 1064 links, 362 junctions, 3390 connectors; every link reaches every other both ways |
| every map road in the graph; lengths match | 23/23 outline roads + 43 grid lines; 321.2 km of road, 321.1 km of edges |
| bridges | 14 raised spans for the 14 named bridges |
| no conflicting greens | 314 signalled junctions, every 0.5 s over two cycles: 0 |
| no overlaps over long runs | 150 s at each of 3 am, 8 am, noon, 5:30 pm, swept every 0.5 s: 0 (and 0 hard-floor brakings) |
| every car stays in its lane | 0 violations |
| counts follow the curve | 3:00 am 492, 8:00 am 10,667, 12:00 pm 10,545, 5:30 pm 11,758, 7:15 pm 7,221 cars in the city (curve 432 / 11,277 / 11,190 / 12,661 / 7,254); in the near zone downtown 68 / 213 / 200 / 217 / 211 |
| a suburb-to-Broadway trip arrives and parks | Southside Village car park → a kerb space on 13th Street by the Van Wezel: 22 links, 5:00 pm → 5:13 pm, parked and drawn |
| the far layer conserves cars | 10,012 cars before and after 60 s with the near zone jumping round 8 places (2,342 hand-overs) |
| deterministic from the seed | two runs of 40 s at 5:30 pm: the same state hash |
| frame cost inside the budget | 1.60 ms of traffic per frame (sim 0.72, drawing prep 0.88) with 177 near + 11,060 far cars, 1,096 drawn; 0.93 ms per 100 near cars |

**The budget**: 3.0 ms of CPU per frame for the whole traffic module (simulation and instance updates), downtown at the
evening peak, and ≤ 40 draw calls of its own (it uses 8 types × 3 meshes + shadows + light points + signals ≈ 30).
Measured headless on this laptop, counting real `requestAnimationFrame` frames; the GPU there is SwiftShader (software),
so the frame rates in the pictures mean nothing about Jack's RTX 5060. The triangles: ~2.9–3.4 M in a downtown view,
most of them far cars (~700 each) and the page's block massing; the car count drawn near (~60–80 at ~8.8k each) is the
other half.

## How it plugs into midtown.html (later)

1. Build the graph once (`buildRoadGraph(map)`, ~80 ms) when the city loads; `new Traffic({ scene, camera, map, graph, y0:
   0.71 })` — 0.71 is the game's road surface (THE STREET: pavement 0.86, kerb 0.15).
2. In the frame loop, after the walk: `T.update(dt, { focus: camera position or the car, camera })`; never `setTimeout`.
3. The clock: `T.setTime(MIDTOWN.clock.now(), { snap: true })` once, then each frame `T.setTime(MIDTOWN.clock.now())`
   (no snap) — or snap whenever the clock is skipped. `T.setShowTimes(...)` from the timetable and `OPENINGS` (a dark house
   has no bump).
4. Getting in: the walk code calls `T.enterCar(walker position)` on F near a car, hides the walker, and lets
   `T.player.updateCamera` drive the camera; `T.exitCar()` gives it back the place to stand.
5. Fast travel: `T.focus` jumps and `T.updateNear(true)`.
6. The theatre trips: the audience code calls `tripRequest({ from: a suburb's car park, to: the theatre's doors, depart:
   curtain − 60…20 min })` and seats its person on `onArrive`; after the show, a trip back from the space.
7. The ground: `T.bindStreetSignals(chunk)` for each streets-kit chunk as it streams in, `unbind` as it goes.

## Credits

Everything here is made in code for this game: the car models, the materials, the sounds (WebAudio synthesis). three.js
(MIT) from the jsDelivr CDN as the rest of the page. No downloads.

## Weak points (honest)

1. **Nobody has driven it or heard it.** The handling numbers are plausible on paper and a scripted drive works; the feel
   (steering rate, slide, camera lag) needs Jack's hands. The engine sound is two oscillators and a filter: expect it to
   sound like a synth, not a car.
2. **Downtown at the peaks is heavy.** Broadway is one lane each way (the game's 12 m road) and every crossing of it is a
   signal; at 5 pm its links hold queues of ~10 cars and a trip spends ~5 of its 13 minutes in the last 400 m. That is
   NYC-realistic but it is the first thing to tune (`CLASSES.broadway.density`, the green split).
3. **The jam breaker cheats.** A car stuck two minutes out of sight leaves the road; a car stuck 40 s takes another way out.
   It keeps the city from locking, but it hides capacity problems rather than solving them.
4. **The far layer is a queue model.** Far cars glide across junction boxes (one straight line), ignore stop signs and give
   way to nobody; only red lights stop them. Beyond 400 m that is not visible, but a far car's headlights at night can be
   seen crossing a junction through a stream it would have given way to.
5. **Turn lanes are shared.** There are no separate left-turn pockets; the left lane turns left or goes straight.
   Permissive lefts give way to oncoming traffic, so a left-turner can hold the left lane.
6. **The junction box is a lock, not a schedule.** A car reserves its whole path through a junction; two cars on
   non-crossing paths go together, crossing paths wait. Busy six-way squares (Marquee, Curtain) are slow because of it.
7. **Kerb parking is everywhere downtown**, including in front of hydrants, the theatres' doors and corners (from 9 m off
   the junction). Rules for where not to park, loading zones and taxi ranks are not in.
8. **The kit's local streets are not in this graph.** `STREETS.prepare(map).roads` (with `local: true`) has them; cars do
   not drive them yet, and 42 of the kit's signal heads near downtown (side streets at Broadway, local junctions) have no
   phase here and are switched off.
9. **Bridges' heights are this module's own** (6.5 m with a channel hump). The kit has its own deck profile; on `?kit=1`
   the two can disagree on a bridge by a metre or more. One should read the other's (the kit's `groundHeight`).
10. **Car collisions for the player are boxes** and buildings are the block outlines (the theatres are outlines too, as the
    map says), so you can graze a building's real wall by a few tens of centimetres. AI cars only ever stop for you; they
    never swerve.
11. **The car models are still built from smooth lofts**: they read as real cars at street distance, but up close the
    sides are slab-like, the lamps are glassy blobs rather than shaped clusters, and the lorry's cab is too round. A CC0
    car pack was considered and not taken (the stylised kits look worse; nothing realistic was on the allowed sites).
12. **The near zone is a circle round the focus.** Behind you, cars that would have been thinned may still be there for a
    second; ahead of you, a link coming into range takes its share from far cars at once (they are all at least 400 m off,
    but on the expressway's long sightlines you can see one appear on a far lane).
13. **The test page's ground and blocks are placeholders** (flat district colours, plain massing); `?kit=1` shows the
    real ground for downtown only. Night lighting there is a moonlit hemisphere and lamp sprites.
14. **The frame cost was measured headless** with a software GPU and a hidden-tab-free page; the 1.6 ms is CPU only.
    Jack's laptop with four theatres on screen was not measured.
