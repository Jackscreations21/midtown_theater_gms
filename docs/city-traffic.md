# The city's cars and traffic

Status: **a module and a test page; not in the game yet.** Jack (2026-12-22): "have a helper start on making cars that you
can drive and simulated traffic. make it so at difffernt times it will be more cars on the road", then "make sure there
are stoplights and lines on the roads". Coming next, made for here but not built: "people will actuall drive to placses and
do stuff … people actuall drive to the theaterr" (the trip, drop-off, car-park, bus and taxi hooks below).

| file | what |
|---|---|
| `assets/city/traffic.js` | the lane graph (built on the streets kit's own network), the simulation, the player's car, the drawing, the sound, the services (buses, taxis, drop-off, car parks, kerb rules), the checks |
| `assets/city/car-models.js` | eighteen vehicle types built in code, a seated driver, one shared material, the livery and plate atlas |
| `city-drive.html` | the test page: `http://localhost:8080/city-drive.html` |

Round one (PR #115) built the first version; round two (this) rebuilt the graph on the streets kit, remade the models and
added the services. Nothing is downloaded: Jack allowed CC0 packs from Kenney, Quaternius, Poly Haven and ambientCG, but the
car kits there are low-poly and stylised (the blocky look he has turned down) and the other two have no cars.

## The test page

The map's water and districts flat, downtown's blocks as plain massing, the roads (the page's own flat ribbons, or with
**`?kit=1`** the streets kit's ground round downtown — textured roads, kerbs, markings, trees, lamps and signal masts whose
lamps this traffic drives), traffic, a time slider (12-hour readout), weekday/weekend, play speed, jump buttons (a downtown
junction, downtown, a bridge, the expressway, a suburb), a traffic mini-map (whole city or 3.2 km), readouts.

URL: `?hour=17.5` `?weekend=1` `?view=…` `?drive=1` `?type=suv` `?garage=coupe&paint=40&ang=0.6` (one type close up,
traffic held) `?lineup=1` (every type in a row) `?kit=1` `?hud=0` `?checks=1` `?seed=2`. `CITY_TRAFFIC.check()` runs the
checks (about four minutes now: the trips and the buses run for simulated minutes).

### Driving

F gets in (the nearest car within 40 m, or a new one in the nearest lane) and out; W/S or ↑/↓ throttle and brake (hold
brake when stopped to reverse); A/D steer; Space handbrake; H horn; L lights; Q/E indicators; C chase/bonnet camera. A
standard gamepad: left stick, triggers, A handbrake, B horn, Y camera. The handling is a bicycle model with each type's mass,
power and grip, drag, brakes, reverse, lock that falls with speed, a grip limit (it slides; the handbrake lets the back step
out), roll and pitch on springs; collisions with the blocks, the theatres, the seawall, bridge rails, kerbs and other cars.
**Nobody has driven it or heard it** (built and checked headless).

## One street on its own (the game's Broadway): the minimal example

The traffic does not need the city map. `buildStreetGraph` makes the lane graph for one road; its two ends are portals
(cars come in at the hour's density and leave there); each crossing is a signal with a car phase and a walk phase.

```js
import { Traffic, buildStreetGraph } from './assets/city/traffic.js';
const B = cityMap.existing.broadway;   // or any centreline: [[x, z], …] in world metres
const graph = buildStreetGraph({
  line: B.centre, y: 0.71, cls: 'broadway',                  // the game's road surface; the kit's Broadway lanes (2 each way)
  crossings: B.crossingsU.map((u, i) => ({ s: u - B.builtU[0], name: `crossing ${i}`, carGreen: 40, walkGreen: 16 })),
  // optional: offs: [1.5, 4.5] (lane centres, m right of the centreline), parking: 0, speed: 11 (m/s), offsets: [s, …]
});
const T = new Traffic({ scene, camera, graph, map: null, seed: 1,
  density: (hour, weekend) => hour >= 18.5 && hour < 20 ? 30 : hour >= 7 && hour < 19 ? 18 : 6 });   // cars per km per lane
T.setTime(MIDTOWN.clock.now(), { snap: true });
// each frame:  T.update(dt, { focus: camera.position, camera });
```

The public calls for the street:

| call | what |
|---|---|
| `T.setDensity((hour, weekend, link) => carsPerKmPerLane)` | per-hour density (overrides the city curve) |
| `T.kerbStop({ x, z, dwell, kind: 'dropoff' \| 'pickup', type, depart, onDone })` | a car comes in at the nearer end, stops at that kerb point for `dwell` s (hazards on; double-parked if it cannot reach the kerb lane), calls `onDone({ trip, hour, time })`, drives on and out |
| `T.setCrossingBlocked(i, true \| false)` | hold every car at crossing `i` (people on it, any time); a car that can still stop gives up its way through |
| `T.crossingState(i)` | `{ name, x, z, cars: 'red' \| 'amber' \| 'green', walk, blocked }` — the walk phase for the people simulation |
| `T.setObstacle(id, { x, z, h, L, W })` / `T.clearObstacle(id)` | anything in the road cars must stop behind (a person, the player standing, a trunk) |
| `T.enterCar(at)` / `T.exitCar()` | the player gets in and out |
| `T.stats.enteredStreet`, `T.stats.leftStreet`, `T.events` | counts and events (`dropoff`, …) |

Checked on the street (headless, 150 s at 7:00 pm): cars came in and left at both ends; a drop-off by the Van Wezel's doors
arrived and called back; with people on the Midtown crossing for 20 s, 14 cars waited and none entered the crossing.
`city-drive.html?street=1` shows it.

## The vehicles

Saloon, hatchback, estate, coupé, SUV, minivan, pickup, van, taxi, police car, ambulance, fire engine, bus, school bus,
delivery lorry, box truck, an older saloon (chrome bumpers, round lamps: downtown's period variety, ~3 % there) and a
motorcycle (with its rider). Each car is lofted: a lower body through a section with a domed bonnet, a shoulder crease and
tumblehome above it, plan-rounded nose and tail, the sill cut up into wheel arches that carry a lip (black cladding on SUVs,
pickups and the tall vehicles); the greenhouse on top with painted roof rails and A/C pillars, black B-pillars and a black
frit edge. Details at the near level: bumpers with black lower lips, a grille with depth (a dark mesh in a frame with
slats), shaped lamp clusters over chrome reflectors with side wraps at the back, indicators front and rear, mirrors on
stalks with mirror glass, door shut lines and handles, wipers on the cowl, a bonnet shut line, a fuel filler, an exhaust,
number plates with characters (32 different Florida-style plates), roof rails, the pickup's bed, the taxi's lit sign, light
bars that flash (red/blue police, red ambulance and fire; a third of them on a call), the school bus's rub rails and stop
arm, the fire engine's lockers and ladder, the buses' doors and destination blinds. Liveries are invented: Palmetto
Plumbing, Gulfhaven Linen Co., Tamarind Bakery, Coquina Couriers, Bayside Flowers, Snapper Village Seafood, Riverton Movers,
Sunrise Electric; POLICE, AMBULANCE (Bay General Hospital), FIRE RESCUE (Engine 7), SCHOOL BUS (Tamarind County Schools).

The glass near the camera is its own transparent mesh, so the cabin shows: a dashboard, a steering wheel on its column,
front seats with headrests, a back bench (rows of seats in buses), and **a driver** at the wheel of every moving car near you
(a seated figure, shirts in ten colours, skin and hair varied). Wheels: tyres lathed with bulged sidewalls, shoulders and
three tread grooves; five-spoke and multi-spoke alloys, steel wheels with ventilation holes and a hubcap, truck wheels with
lug nuts; a brake disc behind; set 6 cm inside the body under the arch.

Paint: one MeshPhysicalMaterial with a clearcoat on the paint and lamps, reflecting the page's sky environment. Colours in
real-world shares (white, black, greys and silvers lead; blues, reds, a few greens, browns and golds), each metallic or solid;
sport colours for coupés, period colours for the older car, fleet whites for vans and trucks. Commercial vehicles are dirtier
along the sills (a per-car dirt amount darkens the lower body and dulls its clearcoat).

Levels: near (≤ 150 m: full detail, ~9–12k triangles a car, its glass, four wheels, a driver, a contact shadow), far
(≤ 1.8 km: ~700 triangles, wheels and glass baked), and a plain coloured box of the vehicle's size beyond that to 2.6 km by
day (headlight points to 6 km at night), so nothing vanishes on a long sightline.

## The network: ONE with the streets kit's

`buildRoadGraph(map)` builds on `prepare(map)` from `assets/city/streets/net.js` — the same smoothed centrelines, cross-
sections, junction cuts, local streets (679) and expressway ramps (44), squares and elevation profiles the ground is drawn
with. Each road piece between two junction cuts is an edge (the kit's pieces of Broadway joined back through the game's own
street, which the kit leaves to `midtown.html`); each direction a link; lanes laid where the kit paints them:

| class | lanes each way | lane centres (m right of the centreline) | parking | limit |
|---|---|---|---|---|
| expressway | 3 | 3.5, 7.1, 10.7 | — | 65 mph |
| arterial | 2 (+ a left pocket before signals) | 3.73, 7.08 (pocket 0.6) | — | 45 mph |
| causeway | 2 | 3.05, 6.55 | — | 45 mph |
| Broadway | 2 | 1.5, 4.5 | — | 25 mph |
| avenue | 2 (the left lane left-only at signals, as the kit's arrows) | 1.8, 5.5 | 8.7 | 25 mph |
| main | 1 (+ a left pocket in the centre turn lane) | 3.35 (pocket 0.8) | — | 35 mph |
| street | 1 | 1.75 | 4.4 | 25 mph |
| local | 1 | 2.0 | — | 25 mph |
| ramp | 1, one-way (entrance or exit by the kit's ramp id) | 0 | — | 35 mph |

Every edge point sits at the kit's own deck height (`r.elev(s)`, absolute: the road surface 0.71, bridges and overpasses
above), so cars ride the kit's bridges and the ramps. Stop lines sit behind the kit's crosswalks (cut + crossing + 1.8 m).

Where the kit stops a road at a minor junction or puts two ramp junctions 3 m apart under an overpass, the graph joins them;
**the three named squares** (Marquee, Curtain, Exchange) close Broadway across their plazas exactly as the kit paves them (the
avenue runs through; Broadway's pieces end at the plaza with a turn-round); the kit's three *unnamed* shallow crossings (one
closes Broadway East across Palmetto Avenue) stay open to traffic — see "for the streets kit" below.

**Control is the kit's**: its signals are signals (304 junctions), stop signs on local approaches (all-way where locals
meet), the bigger road through a minor junction has priority, ramps give way merging. Downtown runs a 70 s cycle with green
waves along the avenues (and along Broadway where it has no avenue) at 25 mph; elsewhere 80–96 s cycles, the bigger road's
green 1.6× the other's, amber 3.5 s, all-red 1.5 s.

**Junction zones**: a car reserves its connector, and a conflicting reservation blocks it only until the car holding it has
passed the conflict point on its own path (not its whole path). A left-turner waiting at the line goes on amber once the
box is clear; a reservation held by a car standing short of the junction lapses after 8 s; a car may enter a stub shorter
than itself only when the stub is empty. Drivers avoid near links over their share; the near zone takes no more far cars
on a link already 1.2× its share.

**Far cars give way**: they stop at red lights, stop for 1.5 s at stop signs, and cross a junction only when nothing (far or
near) is on a crossing path; they glide across along the real connector curve.

## The services (hooks for the people simulation and the airport)

```js
T.tripRequest({ from: 'lot-southside' | {x, z}, to: {x, z} | 'garage-vanwezel' | { dropoff: 'vanwezel' }, depart: 19.0, type, onArrive })
T.lotStatus()     // car parks as destinations: [{ id, name, kind, capacity, taken, free, trips, x, z }] (the hour's own parkers + trips)
T.kerbRules       // [{ id, kind: 'hydrant'|'loading'|'bus-stop'|'taxi-rank'|'dropoff', link, s0, s1, x, z, … }]
T.busRoutes       // [{ id, name, colour, lengthKm, stops: [{ id, name, x, z }], headwayNow }]
T.busTimetable(id) // departures from the first stop as 12-hour times; busHeadway(h, weekend) the minutes between
T.taxiRanks       // [{ id, name, place, x, z, capacity, waiting }]  (the three theatres, Union Station, the airport)
T.dropoffs        // [{ id, place, name, x, z, dwell }]            (the three theatres' doors on Broadway, Union Station, the airport)
T.events          // { kind: 'depart'|'arrive'|'dropoff'|'bus-stop', … } as they happen
```

- **Trips** route by travel time, leave their car park at the depart time, park in a reserved kerb space (pulling in) or
  go into a car park, and call back. A **drop-off** stops in the kerb lane at the doors for its dwell (25 s at a theatre, 40 s
  at the airport), hazards on, calls back, then drives on as ordinary traffic.
- **Car parks**: 59 (one per district, four theatre garages) with capacities; each fills by the hour (offices by day, homes by
  night, the theatre garages before a show) plus trips; a trip to a full one is sent to the nearest with room.
- **Buses**: four routes routed on the graph — M1 Marquee Avenue Crosstown, M2 Downtown–Southside, M3 Gulf Trail, X4 Airport
  Express — with near-side stops every ~350 m (48 stops), a timetable (every 8 min in the peaks, 12 by day, 15 in the
  evening, 30 late, none 1–5 am; weekends 15/20/30), buses already in service when the city fills, two laps each, 18–26 s at
  each stop.
- **Kerb rules** (1,860, as data): hydrants (4.5 m clear each side, one every ~90 m), loading zones (12 m, a block face
  downtown, 7 am–7 pm), bus stops (25 m), taxi ranks (taxis queue there), drop-off zones, and no parking within 9 m of a
  junction. No car parks on a rule.

## The demand curve

Per cent of a road's peak density (`CLASSES[c].density`, cars per km per lane). The theatre district adds arrivals 30–75 min
before each curtain (Hamilton 8:00 pm, The Understudy 7:30, The Heist 7:00, Beetlejuice 7:30) and the let-outs; weekend
matinees too; other downtown zones half of it. `T.setShowTimes(…)` takes the game's real timetable.

| time | suburbs | towers | theatre district | industrial | suburbs, weekend | theatre district, weekend |
|---|---|---|---|---|---|---|
| 12:00 am | 10 | 7 | 10 | 4 | 16 | 18 |
| 3:00 am | 3 | 2 | 3 | 1 | 5 | 5 |
| 6:00 am | 29 | 20 | 29 | 13 | 8 | 9 |
| 7:00 am | 63 | 49 | 64 | 35 | 11 | 13 |
| 8:00 am | 75 | 74 | 80 | 63 | 20 | 23 |
| 10:00 am | 53 | 77 | 62 | 77 | 42 | 49 |
| 12:00 pm | 64 | 94 | 75 | 94 | 58 | 78 |
| 1:30 pm | 60 | 88 | 70 | 88 | 63 | 110 |
| 4:00 pm | 71 | 104 | 84 | 104 | 59 | 70 |
| 5:00 pm | 82 | 101 | 92 | 95 | 55 | 82 |
| 5:30 pm | 81 | 90 | 89 | 80 | 53 | 79 |
| 6:30 pm | 63 | 79 | 112 | 43 | 47 | 101 |
| 7:00 pm | 52 | 66 | 105 | 29 | 46 | 104 |
| 7:30 pm | 46 | 42 | 68 | 20 | 43 | 70 |
| 8:00 pm | 40 | 29 | 42 | 18 | 42 | 49 |
| 10:00 pm | 26 | 38 | 66 | 12 | 34 | 78 |
| 11:00 pm | 18 | 23 | 40 | 8 | 25 | 50 |

(`demandTable(zone)` gives every half hour.)

## The checks

`CITY_TRAFFIC.check()` — the table in the PR and in the report: the graph is one network and is the kit's (roads, locals,
ramps, lengths, deck heights), the squares are closed, signals never show crossing greens, no overlaps and no car out of its
lane over 90 s at 3 am, 8 am, noon and 5:30 pm, no car parked on a kerb rule, far cars never on crossing paths at once, the
jam breaker never fires, buses serve stops, counts follow the curve at 3:00 am, 8:00 am, noon, 5:30 pm and 7:15 pm, a
suburb-to-Broadway trip arrives and parks (and how long its last 400 m took), a drop-off at the Van Wezel's doors, downtown
flows before curtain at 5:30 and 7:15 pm (no queue longer than one green clears, nobody waiting 2½ cycles), the kit's
signal heads (with `?kit=1`), the far layer conserves cars, determinism, and the frame cost.

**The budget**: 3.0 ms of CPU a frame for the whole traffic module (simulation + instance updates), downtown at the evening
peak, measured over real `requestAnimationFrame` frames in headless Chrome (software GPU: frame rates there mean nothing for
Jack's RTX 5060). Draw calls of its own: 18 types × (near body, glass, wheels, far body) + drivers + far boxes + shadows +
light points + signals ≈ 80 (up from ~30 in round one: the glass and the new types).

## For the streets kit (what it should change)

1. **Signal heads with no traffic to face** (15 near downtown; the traffic switches them off): at a T-junction the head on
   the side street's arm faces the missing arm (j738, j971, j747, j756, j765 — the numbered streets meeting Curtain Avenue at
   the theatre superblock); at Marquee and Curtain Squares the four heads on Broadway's arms face the closed Broadway (j3, j4);
   at j13/j772 (16th Street between Broadway and Marquee Avenue, 32 m apart) the kit leaves no road piece between the two
   junctions, so 16th Street is cut there and two heads face nothing.
2. **Three unnamed bow-ties** (j21, j53, j80) close a road like a square; one closes Broadway East across Palmetto Avenue.
   The traffic keeps them open; the kit probably should too (or name them as squares).
3. **50 local streets touch nothing** (cul-de-sac at both ends, no crossing: e.g. `local-sapphire-shores-66` Mango St); the
   traffic leaves them out (112 links). They should meet a road or go.

## How it plugs into midtown.html (later)

`buildRoadGraph(map)` once (~1 s: the kit's `prepare` is most of it, and it is cached for the ground too); `new Traffic({
scene, camera, map, graph })` (no `y0`: the heights are the kit's); each frame `T.update(dt, { focus, camera })` (never
`setTimeout`); `T.setTime(MIDTOWN.clock.now(), { snap: true })` on load and whenever the clock is skipped; `T.setShowTimes`
from the timetable and `OPENINGS`; `T.enterCar(walker)` / `T.exitCar()` for F; `T.bindStreetSignals(chunk)` for every streets
chunk as it streams in, `unbindStreetSignals` as it goes; the audience code calls `tripRequest({ to: { dropoff: 'midtown' } })`
or a kerb space or a garage, and seats its person on `onArrive`.

## Weak points (honest)

1. **Nobody has driven it or heard it.** The handling, the camera and the synthesised sound need Jack's hands and ears.
2. **Downtown is busy, not free-flowing**: at 5:30 and 7:15 pm the mean speed near the theatres is about 8 mph, the longest
   queues are 11–14 cars at a red light (within what a green clears), and a few cars wait 2–2½ minutes behind a left-turner
   or a full stub of street. A suburb-to-Broadway trip spends ~3½ of its ~11½ minutes in the last 400 m.
3. **Left-turn pockets are modelled where the kit paints a turn lane** (arterials and main roads before signals); the
   avenues' left lane is left-only, as the kit's arrows say, which halves their straight-on capacity at signals.
4. **The junction zones are still locks**, just shorter ones; there is no lane-level gap scheduling, and a car never swerves.
5. **Far cars** keep their spacing and give way, but they do not change lanes or slow for curves, and a far trip's car is
   timed at flow speed.
6. **Kerb rules are by rule, not surveyed**: hydrants and loading zones are placed by a hash along each kerb, not where the
   kit draws its hydrants (the kit places street furniture of its own).
7. **The vehicles are still built from lofts and boxes**: at a few metres the bodies are smooth but simple, the lamps are
   lozenges, and the drivers are mannequins (not `people.js`: each person there is too heavy for a few hundred instances).
   The liveries are flat decals with small text; at more than ~40 m their lettering softens to a blur.
8. **The farthest level is a box**; at 2–2.6 km it reads as a car-sized block of colour, not a car.
9. **The frame cost is CPU only, headless**; Jack's laptop with four theatres on screen was not measured.
10. **The local streets are the kit's, and so are their gaps** (above): traffic cannot reach the 50 unconnected streets.
