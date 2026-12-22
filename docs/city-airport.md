# Tamarind International Airport

Status: **a module and a preview page, not in the game.** `midtown.html` does not load any of it. Jack (2026-12-22): "i want
the airport to be really good and have actuall planes taking off landing and taxing. and when we do the insides i want that
to be good to". This round is the outside: the airfield, the buildings, the aircraft and a whole day of flights. The insides
are a later round; the terminal is built for them (real doors, floors at their real levels, glass you can see through, a
plan room by room below).

| file | what |
|---|---|
| `assets/city/airport.js` | the entry: `buildAirport(mapData, opts)`, `setTime`, `update`, `timetable`, `onArrival` / `onDeparture`, `dispose`, the checks, `buildLandmark(id, level)` for the landmarks kit |
| `assets/city/airport/layout.js` | the plan as data (no three.js): the field frame, runways, the taxi network with its one-way flows, 38 stands, the buildings' rectangles, the terminal's doors, the six aircraft types |
| `assets/city/airport/ops.js` | the day (no three.js, runs in Node): the timetable, the simulation, the record, playback (`pose`), the timetable export, the pavement, the operations checks |
| `assets/city/airport/aircraft.js` | the aircraft: lofted geometry, moving parts, three levels of detail, the invented liveries painted on canvases |
| `assets/city/airport/field.js` | pavements, paint, signs, all the airfield lights (one shader), windsocks, fence, ILS, approach-light stands |
| `assets/city/airport/buildings.js` | the terminal, car park, control tower, maintenance hangars, cargo, fire station, fuel farm, GA terminal and T-hangars, landside roads, palms, parked cars, the jet bridges' parts |
| `assets/city/airport/vehicles.js` | tug, baggage train, belt loader, fuel truck, catering truck (its box rises), stairs truck, apron bus; the turnaround choreography |
| `assets/city/airport/sound.js` | WebAudio, synthesised, muted until asked |
| `city-airport.html` | the preview: `http://localhost:8080/city-airport.html` (`?t=17:30` start time, `?seed=2`, `?wind=14` or `32`, `?view=tower`) |
| `docs/city-airport-plan.svg` | the plan below |

## Using it

```js
import { buildAirport } from './assets/city/airport.js';
const map = await fetch('assets/city/city-map.json').then(r => r.json());
const ap = buildAirport(map, { seed: 1, wind: 'auto' });   // wind: 'auto' (land breeze, then the sea breeze), 14 or 32
scene.add(ap.group);                                         // placed in world metres, north is -z
ap.setTime(new Date());                                      // the local clock (and date: each date is its own day)
// every frame (the game's dt; a speed-up is just a bigger dt):
ap.update(dt, camera);
ap.timetable();               // rows for a departures/arrivals board (below)
ap.onArrival(row => …);       // fired at on-block; ap.onDeparture(row => …) at lift-off
ap.setWind(32);               // from now on (the past stays as it was, so nothing jumps)
ap.setNight(null);            // null: by the clock; or 0..1
ap.sound.setMuted(false);     // needs a click first (browsers' rule)
ap.dispose();
```

`update` allocates nothing per frame. When the camera is more than 9 km from the field it only draws what stands at the
stands (the statistical layer); the clock, the timetable and the hooks run all the same.

## The airfield

![plan](city-airport-plan.svg)

**Why it does not use the map's two crossing runways.** The map's district (x −1100…900, z −4100…−2000: 2.0 × 2.1 km) is a
square, and its two runways (2.1 km and 1.6 km) crossed in the middle, leaving no room for a terminal that is not boxed in by
runways. The district's diagonal is 2.9 km, so the main runway lies along it, and a parallel general-aviation runway sits in
the north-east half. That keeps the map's own number, 14/32 (the diagonal's heading is 136°), and gives:

| | main runway **14R/32L** | GA runway **14L/32R** |
|---|---|---|
| length × width | 2,500 × 45 m, 7.5 m shoulders, 60 m blast pads | 1,500 × 30 m |
| ends (world x, z) | (−962, −3955) … (762, −2145) | (−400, −3800) … (634, −2714) |
| thresholds | 14R displaced 300 m (−755, −3738); 32L displaced 240 m (597, −2319): the approach lights stand on the displaced pavement so they stay inside the fence | at the ends |
| landing distance | 14R 2,200 m, 32L 2,260 m; take-off from the full 2,500 m | 1,500 m |
| true heading | 136.4° / 316.4° | the same, 300 m to the north-east |

Everything is laid out in a **field frame** (`s` along the runway toward its south-east end, `n` square to it toward the
south-west; `layout.js` has `toWorld` / `toField`). From the runway outwards on the terminal side: the full-length parallel
taxiway **A** (180 m off the centreline), four high-speed exits at 30° (A3/A4 for runway 32L, A5/A6 for 14R) and two end
connectors (A1, A9); the apron taxilane **B** (270 m) with four connectors B1–B4; the pier lanes **P** and **Q**; the apron;
the airside service road; then the terminal. On the north-east side: the GA runway, its taxiway **G**, the GA apron lane
**H**, the GA apron, the GA terminal and hangars. Two crossings **K1/K2** link the sides near the runway ends.

The fit, from the check: every corner of every runway, pavement, building and stand is inside the district (the least margin
is in the table below); the nearest map road is Airport Road along the south edge; no water. The terminal's access road (the
"spine") meets Airport Road at (−830, −1990); Center Boulevard serves the GA side.

**Markings** (US style): runway edge stripes, 12 threshold bars (8 on the GA runway), designators (number, then the letter),
centreline dashes, touchdown-zone bars at 152/457/610/762/914 m and the aiming points at 311 m, the displaced thresholds'
arrows and bar, yellow blast-pad chevrons, darker rubber over the touchdown zones; taxiway centrelines and double edge lines,
hold-short bars (two solid, two dashed) at every runway entry, lead-in lines with their stop bars and painted stand numbers,
red equipment lines round every stand; signs at the holds (red "14R-32L") and location/direction signs at the junctions.
**Lights** (all one points shader, on at night): runway edge lights every 60 m that show yellow in the last 600 m to the
pilot rolling toward that end; centreline lights every 15 m (white, then red/white, then red at the end); touchdown-zone
bars; green thresholds and red end lights that face the right way; approach lights on the displaced pavement and beyond
with the sequenced flasher running to the threshold twice a second; PAPIs (4 boxes, 2.5–3.5°) that show white above their
angle and red below it **as seen from the camera**; blue taxiway edge lights, green centreline lights on the high-speed
exits, red stop bars; the tower's rotating green/white beacon; red obstruction lights; apron floodlights with their pools.
Windsocks point downwind and droop in light wind; localizer arrays beyond the runway ends; a glideslope mast.

## The buildings (exteriors; the insides come later)

| building | where (world x, z) | what you see |
|---|---|---|
| **terminal** | centre (−506, −2664) | a 230 × 84 m landside hall under a **swept, cantilevered roof** that rises from the apron side to a crest and reaches 36 m out over the kerb, held on steel tree columns and raking struts, with a timber soffit and downlights; a double-height glass front (arrivals below, departures above) with its doors; a two-level **concourse** (790 m of glazed gate level over an apron level in ribbed panels) under a curved roof; a **pier** to a glass **rotunda**; 12 contact gates with jet bridges; an elevated departures road and the arrivals road below; the name over the doors, lit at night |
| jet bridges | at every contact stand | a fixed rotunda on a column, an outer and an inner telescoping tunnel, a cab, a drive unit with its wheels; they swing out to the aircraft's door after on-block and back before pushback |
| car park | (−624, −2551) | five decks behind a screen of teal fins, a glass helical ramp, glass stair cores, a covered bridge to the departures level, parked cars |
| control tower | (−241, −2364) | a fluted, tapering 56 m shaft, an equipment floor, a 12-sided cab with outward-leaning glass, a catwalk and railing, roof antennas and a radome, the beacon |
| maintenance hangars | (−899, −3367) | two arched hangars, six door leaves each with two slid aside, a lit floor and yellow work docks inside, a workshop annex; aircraft parked inside and outside |
| cargo | (41, −2177) | a clad shed with five airside doors, ten truck docks with canopies and bumpers, a glazed office block, a truck yard, two cargo stands |
| fire station | (−753, −3263) | four bays (one open), a glass watch room on the roof, a hose tower |
| fuel farm | (−243, −2207) | four white tanks in a bund, a pipe rack, a loading gantry |
| GA | terminal (137, −3621) | a glazed pavilion under a butterfly roof, two rows of T-hangars, an arched GA hangar, business-jet stands and tie-downs |

Each building comes in three levels (`buildTerminal(M, q)` etc., q = 2 near, 1 mid, 0 far). The terminal, tower and hangars
are what the landmarks kit calls `airport-terminal`, `control-tower` and `hangars` (see "Changes needed elsewhere").

## The aircraft

Six invented types, built in code with real proportions: lofted fuselages (nose and tail cone shaped, the tail swept up, a
flatter belly), wings from an airfoil section with taper, sweep, dihedral and twist of thickness, winglets (or raked tips on
the wide-body), wing-body fairings, nacelles turned on a lathe with an intake lip, a fan of blades and a spinner, pylons,
tailplanes and fins (T-tails where they belong). Moving parts: flaps (down and back about their hinge line), leading-edge
slats, spoilers, thrust-reverser sleeves, fans and propellers (a blur disc when they run), the nose gear (steers, retracts
forward) and the mains (retract inward), wheels that roll. Lights: red/green/white navigation lights, the red beacon, white
strobes, landing lights (with a beam at night), the taxi light, the logo light; cabin windows glow at night.

| type | like | length / span | liveries (all invented) |
|---|---|---|---|
| Meridian M180 | a 180-seat twinjet | 37.6 / 35.8 m | Tamarind Air, Ospreyline, Heron Atlantic, Bellamar Airways, Sunglade Holidays, Mangrove Cargo |
| Kestrel RJ90 | a regional jet | 31.7 / 28.7 m | Tamarind Connect, Coquina Air, Heron Express, Saltmarsh Air |
| Coastal T72 | a high-wing turboprop, six-blade props | 27.2 / 27.1 m | Coquina Air, Tamarind Connect, Keys Island Air, Mangrove Cargo |
| Meridian M300 | a long-range wide-body twin, four-wheel bogies | 62.8 / 60.1 m | Bellamar Airways, Heron Atlantic, Aurelia International, Mangrove Cargo |
| Swift 600 | a business jet, rear engines, T-tail | 20.9 / 21.0 m | Palm Key Jets, Tamarind Executive, two private schemes |
| Wren 172 | a high-wing four-seat piston single, fixed gear, struts | 8.3 / 11.0 m | Tamarind Flight Academy and four private schemes |

Each livery has its own top and belly colours, cheatlines (straight or a swoosh), titles on both sides (drawn so they read
the right way on each side), a registration, a tail motif (a tamarind pod and sun, an osprey, a heron, a sun, a wave, a shell,
reeds, a palm, a star, mangrove roots), painted engines and winglets, cockpit windows, cabin windows and doors. Airline codes
on the board are only two letters; they were not checked against real codes and may coincide with some. Tail numbers use the
prefix "TQ-", which is no country's.

Levels: **near** (within 480 m: every moving part, about 23,000–60,000 triangles per aircraft, up to 14 per type at once),
**mid** (to 3.6 km: one merged mesh and a gear mesh, 2,000–6,000), **far** (to 26 km: about 100). All three are instanced per
type with one material whose livery atlas slot is chosen per instance, so a type costs the same draw calls whether one or
fourteen are near.

## Operations

**How it works.** The whole day is simulated once, ahead of time, from the seed, the date and the wind (`ops.js`,
`buildOps`), in one to two seconds: a timetable is drawn, stands are planned, and then every aircraft is flown and taxied on a
fixed 0.5 s step, with these rules:

- **Runway in use by wind.** "auto" is a land breeze from the south-east until 11:30 am (runway 14), the sea breeze from the
  west-north-west from then (runway 32), and the south-east again from 8:45 pm. A change is announced 10 minutes ahead; no
  new pushbacks start and no new landing slots are given in the new direction until nothing of the old direction is still
  moving or still to land. `setWind` adds a change from now (the day so far stays as it was).
- **Arrivals** get a landing slot 15 minutes ahead: at least 95 s after the one before (140 s behind a heavy), and 170 s
  when departures are waiting, so one can go between. The approach is then built to cross the threshold at exactly that
  slot: from 22 km out on the bearing of the city it comes from, a curve onto a 10 km final, a **3° glide** to the aiming
  point 300 m past the threshold (15 m over the threshold), a flare, touchdown with tyre smoke, derotation, spoilers,
  reversers, braking to the first exit it can make at its speed (now and then the next one), and the taxi to its stand.
  25 s before the threshold the runway is checked: if anything is on it, the aircraft **goes around**, climbs out, flies a
  circuit and is fitted into a new slot (the downwind is stretched until the time flown is a free slot).
- **Departures**: at the off-block time (scheduled plus a delay drawn from the seed; never sooner than a minimum turnaround)
  the pushback waits until its whole push area is clear and nothing is heading into it, then the tug pushes it back onto the
  lane facing the way traffic flows; 45 s for start-up and the tug's unhooking; the taxi to the holding point; **release**
  when the runway is empty, the departure before has been airborne 60 s (90–120 s behind a heavy) and the next arrival is
  far enough out for this one to line up, roll and be airborne past the end first; the take-off roll (acceleration falling
  off with speed), rotation at Vr, lift-off 3 s later, gear up, flaps in, the climb, a turn onto the bearing of its
  destination, gone at 21 km.
- **On the ground**: the nose wheel follows the centrelines (filleted to each taxiway's turn radius) and the main gear
  trails it (a bicycle model), so aircraft cut corners like real ones; speed limits by kind of pavement and by curvature;
  each aircraft looks ahead along its own path and stops for anything in the way (18 m clear ahead of the nose). The taxi
  flows are **one-way** per runway direction (A and B each carry traffic one way), so nobody meets head-on; the dead-end
  pier lanes, the six merge junctions and the whole GA side are **locks** (one aircraft at a time, handed to whoever can
  actually move); an aircraft waiting for its stand holds nothing ahead of it; if its stand is still taken at touchdown it
  is given another free one (the cargo stands are the wide-bodies' overflow), and only if there is none does it hold.
- **General aviation**: four school aircraft fly sessions of circuits on 14L/32R (left-hand on 14L, right-hand on 32R, both
  on the north-east side, 300 m up) with touch-and-goes, then a full stop back to their tie-down; four business-jet visits.
- **Traffic over the day**: 98 passenger arrivals and 98 departures (seed 1) (a morning bank from 6 am, a quiet middle of the day, an
  evening bank to 8 pm), three wide-body rotations, three cargo rotations (two at night), nine aircraft that spend the night
  and leave in the first wave; 144 landings and 144 take-offs including the GA traffic, 32 touch-and-goes, a handful of
  go-arounds (0–8 a day, by seed).

What the simulation records (air samples every 0.5 s, the distance and heading along each ground path every 0.5 s, the
parked spells, and keyframes for gear, flaps, spoilers, reversers, engines, lights and the tug) is what `update` reads. So
the animated layer near the camera and the statistical layer far away (which stand is taken) are the same data and cannot
disagree, time can jump either way with nothing popping, and the same seed and date give the same day every time. A new
date is a new day; nothing crosses midnight (the last arrival is before 11:30 pm), and the night-stoppers are on the same
stands at both ends of every day.

**Ground vehicles** follow the record too: the jet bridge swings out 30–90 s after on-block and back before pushback; a belt
loader and a baggage train at the forward hold (a second loader on the wide-body), a fuel truck under the right wing, a
catering truck whose box rises to the right front door, stairs and an apron bus at the remote stands, the tug at the nose
ten minutes before off-block, pushing, and driving off afterwards.

## The timetable

`ap.timetable(t)` (default: now) returns rows sorted by scheduled time:

| field | |
|---|---|
| `kind` | `'arrival'` or `'departure'` |
| `flight` | e.g. `"TQ 136"` (invented airline code + number) |
| `airline` | e.g. `"Tamarind Air"` |
| `from` / `to` | an invented city (`CITIES` in ops.js: 21, each with a bearing and a stage length) |
| `sched`, `schedText` | seconds after midnight and "7:45 am" |
| `est`, `estText` | the expected time (arrival target, or the off-block time for a departure) |
| `landed`, `onBlock`, `offBlock`, `takeoff` | seconds, once they have happened (`null` before) |
| `gate` | the stand where it actually parks ("Cargo C1" for cargo) |
| `status` | "On time", "Delayed, expected 9:20 am", "Approaching", "Approaching (go-around)", "Landed 9:31 am", "At gate 9:38 am"; "Boarding", "Final call", "Gate closed", "Taxiing", "Departed 10:02 am", "Delayed, new time …" |
| `type`, `tail`, `cargo`, `visit` | the aircraft type's name, its registration, cargo or not, the visit id (for `ap.worldPose`) |

Business jets and the school's circuits are not on the board. All times on screen are 12-hour; the check holds every string.
For the people simulation later: `onArrival` fires at on-block with the gate (passengers walk off), `onDeparture` at
lift-off; boarding times follow from `est` (boarding 40 to 15 minutes before off-block); car arrivals at the kerb can be
drawn from the departures' `est` (the kerb roads are listed in `buildings.js` `LANDSIDE_ROADS`, lanes and directions).

## Sound

`ap.sound.setMuted(false)` after a click. The three nearest aircraft with engines running each drive a voice: a filtered roar
and a fan whine, louder with thrust, quieter with distance, pitched by a simple Doppler from the rate the distance changes;
reverse thrust adds roar; the pushback tug beeps once a second while it moves. **Nobody has listened to it**; the levels are
a guess and will want Jack's ear.

## The insides, to build later (the plan the exterior already has)

The terminal's levels: the apron and arrivals level at the ground (y 0.74), the departures and gate level at 6.6 m in the hall
and 5.6 m in the concourse and pier (the bridges arrive at it). Door openings already in the outside (`DOORS` in layout.js):
seven departures doors on the upper kerb at s −90…90, four arrivals doors below them, the covered bridge from the car park
at s 0, two bus-gate doors on the apron face at s ±300, and a jet-bridge rotunda at every contact gate.

1. **Departures kerb → check-in hall** (upper level, n 535–600): five check-in islands running front to back at s −80, −40,
   0, 40, 80 (desks and screen walls already stand behind the glass), self-service kiosks along the front, a ticket office at
   each end, toilets and lifts in the corners, the car-park bridge landing in the middle.
2. **Security** (n 520–535, the screen wall is already there): a dozen lanes across the hall's airside side, a family lane,
   a staff channel at the east end.
3. **The marketplace** (the concourse's middle, s −115…115, n 478–520): shops and cafés round a seating island, the
   departures boards, the way into the pier.
4. **The gates**: the concourse wings (gates 1–4 west, 9–12 east) and the pier (5–8) with lounges along the glass (benches
   already stand there), a desk and a bridge door at each gate; the rotunda at the pier's end as a lounge under the dome;
   the bus gates (13–16) down a stair at s ±300 to the apron level.
5. **Arrivals** (ground level): the bridges' passengers come back along a separate upper corridor and down to immigration
   and baggage reclaim in the hall (n 545–575: four belts, the first fittings stand there), then customs and the arrivals hall
   with its four doors to the kerb.
6. **Behind the scenes** (apron level under the concourse): the baggage hall, the ramp offices, the airline lounges above.
7. **The tower cab** (a 12-sided room 8.6 m across, consoles already in place) can be a place to stand and watch.

## Costs (measured)

In headless Chrome on this laptop (Windows, ANGLE/Direct3D 11), while about eleven other helpers were running, so the GPU
and CPU were shared: the frame times are an upper bound, not a promise.

| view | triangles | draw calls | frame |
|---|---|---|---|
| the whole field from the air | 0.39 M | 272 | ~6–10 ms |
| the busy apron close up | 0.42–0.47 M | 190–220 | ~6–8 ms |
| night, everything lit | 0.38 M | 270 | ~7 ms |

Budgets the check holds: 3.0 M triangles / 450 draw calls for the overview, 3.5 M / 450 close up. Simulating a day: 1–2.5 s
on this busy machine (Node and the browser alike; most of it is the ground-movement look-ahead), once per date or wind
change: the page stalls for that long when the date or the wind changes. Memory for a day's record:
a few MB of typed arrays. Building the airport (geometry and canvases): about 2 s.

## The checks

`window.CITY_AIRPORT.check()` in the preview (button **Check**) runs, for seeds 1, 2 and 3: no two aircraft overlap on the
ground (every 2 s, footprints of fuselage, wing and tailplane); no wheel off the pavement (both main gears and the nose gear
against runways, taxiways with their fillets, aprons); never two aircraft on one runway (on its pavement, or below 60 m over
it, every second); every arrival reaches a stand (or holds for one, under 45 min); landings touch down in the touchdown
zone (150–914 m past the threshold) on a 2.7–3.3° glide; take-offs rotate with at least 500 m of runway left (300 m on the
GA runway); the timetable matches what happened; the statistical and animated stand occupancy agree (every 5 min); nothing
stuck; 12-hour text only; deterministic. Plus the fit (inside the district, clear of the roads and water, the access road
meets Airport Road), every stand reachable from every runway exit, and the two budgets. The same operations checks were run
in Node over 24 seed-and-date pairs and seven wind schedules (fixed 14, fixed 32, the auto sea breeze, a change at 3 pm, a
change at 9:10 am).

## Changes needed elsewhere

- **The map** (`assets/city/city-map.json`, through `tools/city-map.py`): replace `runway-1` with the main runway's line
  `[[-962, -3955], [762, -2145]]` ("Runway 14R/32L") and `runway-2` with `[[-400, -3800], [634, -2714]]` ("Runway
  14L/32R", a parallel GA runway, not a crossing one); move the `airport-terminal` site to `[-506, -2664]`.
- **The landmarks kit** (`assets/city/landmarks.js`): in `build(id, level)`, first line:
  `if (AIRPORT_IDS.includes(id)) return buildAirportLandmark(id, level);` with
  `import { buildLandmark as buildAirportLandmark, LANDMARK_IDS as AIRPORT_IDS } from './airport.js';` at the top (the
  returned object has the same fields: `group, tris, draws, footprint, collision, height, dispose`, already placed in the
  world). Its `PLACEMENTS` for the three ids should move to the new places (terminal centre (−506, −2664), tower (−241,
  −2364), hangars (−899, −3367)), or a page that shows both kits will draw the old ones too.
- **Section s08** (the lots round the district): nothing inside the fence; the access road joins Airport Road at
  (−830, −1990), the cargo and fuel farm's yards come within 30 m of Airport Road at x −250 … 60, the GA road joins Center
  Boulevard at about (935, −2926). Approach paths pass low over Riverside Works (north-west, runway 14R) and over Airport
  Road and the Northgate lots south-east of it (runway 32L): tall buildings there would be under the 3° glide (about 15 m
  over the threshold, 70 m one kilometre out).
- **The game** (later): `buildAirport` adds one group; call `update(dt, camera)` each frame and `setTime` with the game clock
  (`MIDTOWN.clock`). Its shaders work with or without a logarithmic depth buffer.

## Credits

No model, texture or sound was downloaded for this round. Every aircraft, building, vehicle, livery, sign and light is made
in code. It reuses textures already in the repository, all CC0: the streets kit's `asphalt_02.jpg` and `leafy_grass.jpg`,
the landmarks kit's `concrete_*.jpg` and `corrugated_*.jpg` (see `assets/city/CREDITS.md`, heading "Airport").

## Weak points (honest)

1. **I cannot watch it move or hear it.** The motion was judged from frame sequences (four-frame take-off and landing
   series), from the recorded numbers (speeds along the roll, the height every second on final, the touchdown points, the
   runway left at rotation) and from the checks; nobody has watched a whole day run in real time, and the sound is unheard.
2. **The aircraft are good from 30 m and fair closer.** No cockpit interiors (the cockpit view is a frame drawn over the
   picture), no door outlines in the geometry (painted), wings without visible ailerons or panel lines, simple gear doors.
   The liveries are painted at 2048 px per type, so titles are soft up close.
3. **The terminal's roof is one surface** without skylights, gutters or structure on top; the concourse and pier are long
   and plain from above; the landside has few people-scale things (no benches, bins, signs on poles, buses at the kerb).
4. **Ground vehicles drive straight lines** to and from the service road and do not avoid each other or the taxiing
   aircraft (they are drawn only round stands within 1.5 km).
5. **The wind** is only a choice of runway direction; there is no crosswind, gusts or weather.
6. **Holding for a stand** happens now and then in the peaks (none on seed 1, up to about 10–20 minutes on some seeds)
   because there are 16 passenger stands; the cargo stands are the overflow. A real airport this busy would add stands. The
   ground times are 55–105 minutes for the narrow-bodies (40–80 regional, 35–70 turboprop) so the apron is not empty
   between banks; peak occupancy is about 12 of the 16 passenger stands.
7. **The approach paths** start 22 km out on the bearing of the origin city; there are no holding stacks, and aircraft that
   come from the "wrong" side fly a wide curve over the airport at 1,000–1,500 m.
8. **The surroundings in the preview** (grey and sand boxes, roads, water) are only a sketch to place the field; the real
   lots are section s08's.
9. **Statistical layer**: beyond 9 km only parked aircraft are drawn; an aircraft on a long final 10 km out with the camera
   on the other side of the city is simply not drawn (it is a few pixels at that range).
